#!/usr/bin/env python3
"""Fetch a song's 30 s preview, cover art and metadata into tracks/<slug>/.

    python3 fetch_track.py "Kit Chan 我愛你" --genre Lounge --country Taiwan --year 2002

Search + preview come from the Deezer API. Cover art comes from Apple (iTunes lookup by the
album's UPC barcode -> mzstatic 1000x1000); if that fails, you're asked to drop a cover.jpg in the folder.
Writes track.json — open it and fix anything wrong (streaming services often list the
reissue year, not the original release year).
"""
import argparse, json, os, re, sys, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (music-globe-video-tool)"}
ROOT = os.path.dirname(os.path.abspath(__file__))


def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    return data if binary else json.loads(data.decode("utf-8"))


def norm(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode() or s
    return re.sub(r"[^0-9a-z]+", "", s.lower()) or s


def clean_title(t):
    t = re.sub(r"\s*[\(\[][^\)\]]*(remaster|version|mono|stereo|edit|mix|bonus|deluxe|single|電影|歌曲)[^\)\]]*[\)\]]", "", t, flags=re.I)
    t = re.sub(r"\s+-\s+.*(remaster|version|mono|stereo|edit|mix).*$", "", t, flags=re.I)
    return t.strip() or t


def slugify(s):
    import hashlib, unicodedata
    a = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    a = re.sub(r"[^A-Za-z0-9]+", "-", a).strip("-").lower()[:60]
    if len(a) < 3:   # e.g. all-CJK names -> short hash
        a = (a + "-" if a else "") + hashlib.md5(s.encode()).hexdigest()[:8]
    return a


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("query", help="search text, e.g. 'artist title'")
    ap.add_argument("--pick", type=int, default=None, help="index of result to use (default: ask / 0)")
    ap.add_argument("--genre"); ap.add_argument("--country"); ap.add_argument("--year")
    ap.add_argument("--label")
    ap.add_argument("--artist", help="expected artist: picks the first result by this artist, skipping live/karaoke/cover versions")
    ap.add_argument("--album", help="preferred album title (substring)")
    ap.add_argument("--title", help="expected song title: the result's title must contain it")
    ap.add_argument("--blurb", help="optional one-line poetic caption")
    a = ap.parse_args()

    res = get("https://api.deezer.com/search?" + urllib.parse.urlencode({"q": a.query, "limit": 25}))
    hits = [h for h in res.get("data", []) if h.get("preview")]
    if not hits:
        print("NO_MATCH no results with a preview"); sys.exit(2)
    for i, h in enumerate(hits[:10]):
        print(f"[{i}] {h['title']} — {h['artist']['name']}  ({h['album']['title']})")
    pick = a.pick
    if pick is None and a.artist:
        want = norm(a.artist)
        bad = re.compile(r"\b(live|karaoke|instrumental|cover|tribute|remix|re-?recorded|orgel|8-bit|lullaby|demo|vivo|ao vivo|en vivo|concert|unplugged|in concert|soundtrack version|film version)\b", re.I)
        cands = [i for i, h in enumerate(hits)
                 if (want in norm(h["artist"]["name"]) or norm(h["artist"]["name"]) in want)
                 and not bad.search(h["title"] + " " + h["album"]["title"])
                 and (not a.title or norm(a.title) in norm(h["title"]) or norm(h["title"]) in norm(a.title))]
        if a.title:   # an exact title beats one that merely contains it ("Un día" vs "Un día punk")
            exact = [i for i in cands if norm(clean_title(hits[i]["title"])) == norm(a.title)]
            starts = [i for i in cands if norm(clean_title(hits[i]["title"])).startswith(norm(a.title))]
            # a title that only *contains* the wanted one must not be much longer
            # ("The Monkey Is A Spy (Sinsemilla)" is a different song from "Sinsemilla")
            loose = [i for i in cands if len(norm(a.title)) * 2 >= len(norm(clean_title(hits[i]["title"])))]
            cands = exact or starts or loose
        if a.album:
            pref = [i for i in cands if norm(a.album) in norm(hits[i]["album"]["title"])]
            cands = pref or cands
        if not cands:
            print("NO_MATCH no result by", a.artist); sys.exit(2)
        pick = cands[0]
    if pick is None:
        pick = 0
        if sys.stdin.isatty():
            s = input("Pick result [0]: ").strip()
            pick = int(s) if s else 0
    h = hits[pick]
    # refuse duplicates of songs already on the map
    key = norm(h["artist"]["name"]) + "|" + norm(clean_title(h["title"]))
    tdir = os.path.join(ROOT, "tracks")
    for d in (os.listdir(tdir) if os.path.isdir(tdir) else []):
        p = os.path.join(tdir, d, "track.json")
        if os.path.exists(p):
            t = json.load(open(p, encoding="utf-8"))
            if norm(t.get("artist", "")) + "|" + norm(clean_title(t.get("title", ""))) == key and d != slugify(f"{h['artist']['name']}-{h['title']}"):
                print("DUPLICATE already on the map as", d); sys.exit(3)

    album = get(f"https://api.deezer.com/album/{h['album']['id']}")
    year = a.year or (album.get("release_date") or "")[:4]
    genres = [g["name"] for g in album.get("genres", {}).get("data", [])]

    slug = slugify(f"{h['artist']['name']}-{clean_title(h['title'])}")
    out = os.path.join(ROOT, "tracks", slug)
    os.makedirs(out, exist_ok=True)

    # preview audio
    if h.get("preview"):
        with open(os.path.join(out, "audio.mp3"), "wb") as f:
            f.write(get(h["preview"], binary=True))
        print("✓ audio.mp3 (30 s preview)")
    else:
        print("! no preview available — put your own audio file in the folder as audio.mp3")

    # cover via iTunes UPC lookup
    cp = os.path.join(out, "cover.jpg")
    if os.path.exists(cp) and os.path.getsize(cp) < 1000:   # leftover from an interrupted download
        os.remove(cp)
    cover_ok = os.path.exists(cp)
    if cover_ok:
        print("✓ cover.jpg already present, keeping it")
    upc = album.get("upc")
    isrc = None
    try:
        isrc = get(f"https://api.deezer.com/track/{h['id']}").get("isrc")
    except Exception:
        pass
    queries = []
    for store in ("us", "jp", "gb", "fr", "de", "br", "tw", "kr", "mx"):
        if upc:
            queries.append(f"upc={upc}&entity=album&country={store}")
        if isrc:
            queries.append(f"isrc={isrc}&country={store}")
    for q in ([] if cover_ok else queries):
        try:
            lk = get(f"https://itunes.apple.com/lookup?{q}")
        except Exception:
            continue
        art = next((r.get("artworkUrl100") for r in lk.get("results", []) if r.get("artworkUrl100")), None)
        if art:
            art = re.sub(r"/\d+x\d+bb\.(jpg|png)$", "/1000x1000bb.jpg", art)
            try:
                data = get(art, binary=True)
            except Exception:
                continue
            if len(data) < 1000:
                continue
            with open(cp, "wb") as f:
                f.write(data)
            cover_ok = True
            print("✓ cover.jpg (1000x1000, Apple)")
            break
    if not cover_ok and h["album"].get("cover_xl"):
        try:  # Deezer's image CDN (needs cdn-images.dzcdn.net reachable)
            data = get(h["album"]["cover_xl"], binary=True)
            if len(data) < 1000:
                raise ValueError("empty cover")
            with open(cp, "wb") as f:
                f.write(data)
            cover_ok = True
            print("✓ cover.jpg (1000x1000, Deezer)")
        except Exception:
            try: os.remove(os.path.join(out, "cover.jpg"))
            except OSError: pass
    if not cover_ok:
        print("! couldn't fetch cover automatically — save a square image as", os.path.join(out, "cover.jpg"))

    meta_path = os.path.join(out, "track.json")
    meta = {}
    if os.path.exists(meta_path):
        meta = json.load(open(meta_path, encoding="utf-8"))
    meta.update({
        "title": meta.get("title") or clean_title(h["title"]),
        "artist": meta.get("artist") or h["artist"]["name"],
        "label": a.label or meta.get("label") or album.get("label") or "",
        "year": a.year or meta.get("year") or year,
        "genre": a.genre or meta.get("genre") or (genres[0] if genres else "Pop"),
        "country": a.country or meta.get("country") or "FILL ME IN",
        "audio": "audio.mp3",
        "audio_start": meta.get("audio_start", 0.0),
        "cover": "cover.jpg",
        "gems": meta.get("gems"),
        "blurb": a.blurb or meta.get("blurb", ""),
        "deezer_url": h.get("link", ""),
        "video_url": meta.get("video_url", ""),
        "_deezer_genres": genres,
        "_deezer_release_date": album.get("release_date"),
    })
    json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("✓ track.json →", meta_path)
    print("SLUG=" + slug)
    if not cover_ok or not os.path.exists(os.path.join(out, "audio.mp3")):
        sys.exit(4)
    if meta["country"] == "FILL ME IN":
        print("! set \"country\" in track.json (and double-check year/genre) before rendering")


if __name__ == "__main__":
    main()

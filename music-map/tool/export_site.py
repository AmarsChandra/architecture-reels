#!/usr/bin/env python3
"""Export the music map website data into site/ (index.html lives there already).

    python3 export_site.py

Writes site/data/songs.json, the world map (8 PNG chunks + overview.jpg) and site/covers/*.jpg.
Uses the same world seed and tile picking as render.py, so a song's coordinates on the site
match the coordinates in its video caption.
"""
import datetime, json, os, random
import numpy as np
from PIL import Image
import render as R

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, "site")


def main():
    cfg = json.load(open(os.path.join(ROOT, "config.json"), encoding="utf-8"))
    color, kind, centers = R.build_world(cfg)
    os.makedirs(os.path.join(SITE, "data"), exist_ok=True)
    os.makedirs(os.path.join(SITE, "covers"), exist_ok=True)

    # world: terrain class per tile, 0 sea 1 grass 2 sand 3 rock, stored x80 so PNG gamma can't blur it
    CH = 2000
    for j in range(R.WH // CH):
        for i in range(R.WW // CH):
            blk = (kind[j * CH:(j + 1) * CH, i * CH:(i + 1) * CH] * 80).astype(np.uint8)
            Image.fromarray(blk, "L").save(os.path.join(SITE, "data", f"world_{i}_{j}.png"), optimize=True)
    Image.fromarray(color).resize((2000, 1000), Image.BOX).save(
        os.path.join(SITE, "data", "overview.jpg"), quality=86)

    songs = []
    tdir = os.path.join(ROOT, "tracks")
    for slug in sorted(os.listdir(tdir)):
        p = os.path.join(tdir, slug, "track.json")
        if not os.path.exists(p):
            continue
        t = json.load(open(p, encoding="utf-8"))
        cov = os.path.join(tdir, slug, t.get("cover", "cover.jpg"))
        if not os.path.exists(cov) or t.get("country") in (None, "", "FILL ME IN"):
            print("skip (missing cover/country):", slug); continue
        if t.get("target"):
            x, y = int(t["target"][0]), int(t["target"][1])
        else:
            x, y = R.pick_target(kind, centers, t["genre"], t["title"] + t["artist"])
        gems = t.get("gems") or random.Random(R.stable_int(t["title"])).randint(6, 42)
        Image.open(cov).convert("RGB").resize((480, 480), Image.LANCZOS).save(
            os.path.join(SITE, "covers", slug + ".jpg"), quality=84)
        mtime = os.path.getmtime(p)
        songs.append(dict(id=slug, title=t["title"], artist=t["artist"], label=t.get("label", ""),
                          year=str(t["year"]), genre=t["genre"], country=t["country"], x=x, y=y, gems=gems,
                          blurb=t.get("blurb", ""), deezer=t.get("deezer_url", ""), video=t.get("video_url", ""),
                          added=datetime.date.fromtimestamp(mtime).isoformat()))
    songs.sort(key=lambda s: s["added"], reverse=True)
    data = dict(brand=cfg.get("brand", "music map"), domain=cfg.get("domain", ""),
                world=dict(w=R.WW, h=R.WH, chunk=CH, colors=cfg["colors"]),
                genres=[dict(name=g, x=round(c[0]), y=round(c[1])) for g, c in centers.items()],
                songs=songs)
    json.dump(data, open(os.path.join(SITE, "data", "songs.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"exported {len(songs)} songs → {SITE}")


if __name__ == "__main__":
    main()

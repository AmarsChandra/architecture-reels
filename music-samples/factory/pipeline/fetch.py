#!/usr/bin/env python3
"""Fetch audio + cover for one track from every source that works, into <outdir>/<role>_*.

usage: fetch.py "<artist>" "<title>" <outdir> <role>      (role = sample | song)

Writes, when available:
  <role>_sc.wav        full track from SoundCloud (only if uploader matches artist and it isn't DRM-protected)
  <role>_apple.m4a     30 s official preview (AAC ~256 kbps)    <role>_cover.jpg  3000x3000 cover (Apple)
  <role>_deezer.mp3    30 s official preview (128 kbps), a second excerpt for cross-checks
  <role>_sources.json  what was found (titles, durations, ISRC, URLs) so the choice is auditable
TikTok official sounds (60 s) are still fetched separately via the video page (see WORKFLOW.md section 5).
"""
import json, time, subprocess, sys, urllib.parse, urllib.request, os, re

def get_json(url, tries=4):
    for i in range(tries):           # the iTunes API rate-limits (~20/min) with empty or 403 replies
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                return json.loads(r.read())
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(15 * (i + 1))

def download(url, path):
    with urllib.request.urlopen(url, timeout=60) as r, open(path, 'wb') as f:
        f.write(r.read())

import unicodedata
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower())   # fold accents: JAŸ-Z -> jayz, Beyoncé -> beyonce

HARMLESS = re.compile(r'\s*[\(\[-]\s*(album version|single version|original version|explicit( version)?|clean( version)?|'
                      r'remaster(ed)?( \d{4})?( version)?|\d{4} remaster(ed)?|mono|stereo|feat\.?[^\)\]]*|with [^\)\]]*)\s*[\)\]]?', re.I)
BAD = ('remix', 'mix', 'club', 'dub', 'rework', 'live', 'edit', 'cover', 'instrumental', 'karaoke', 'sped up', 'slowed',
       'unreleased', 'version', 'demo', 'leak', 'extended', 'snippet', 'acapella', 'a cappella', 'reverb', 'flip', 'mashup',
       'acoustic', 'medley', 'tribute', 'originally performed')

def clean(title): return HARMLESS.sub('', title).strip()

def match(want_artist, want_title, artist, title):
    c = clean(title).lower()
    bad = any(w in c and w not in want_title.lower() for w in BAD)
    return norm(want_artist) in norm(artist) and norm(want_title) in norm(title) and not bad

def live_album(want_title, album):   # live albums carry studio titles (Tom Tom Club's 'Genius of Live')
    return bool(re.search(r'\blive\b|in concert|unplugged', album or '', re.I)) and 'live' not in want_title.lower()

def rank(want_title, title):   # 0 = exact title after removing harmless tags, 1 = contains it
    return 0 if norm(clean(title)) == norm(want_title) else 1

def apple(artist, title, out, role, rep):
    hits = []
    for q in (f'{artist} {title}', title):                                  # artist+title, then title alone
        hits += get_json(f'https://itunes.apple.com/search?term={urllib.parse.quote(q)}&entity=song&limit=25')['results']
    for r in sorted(hits, key=lambda r: rank(title, r['trackName'])):
        if match(artist, title, r['artistName'], r['trackName']) and not live_album(title, r.get('collectionName')):
            download(r['previewUrl'], f'{out}/{role}_apple.m4a')
            download(r['artworkUrl100'].replace('100x100bb', '3000x3000bb'), f'{out}/{role}_cover.jpg')
            rep['apple'] = {k: r.get(k) for k in ('trackName', 'artistName', 'collectionName', 'releaseDate', 'trackTimeMillis', 'previewUrl')}
            return

def deezer(artist, title, out, role, rep):
    hits = []
    for q in (f'artist:"{artist}" track:"{title}"', f'{artist} {title}'):   # strict query, then plain
        hits += get_json(f'https://api.deezer.com/search?q={urllib.parse.quote(q)}&limit=10')['data']
    for r in sorted(hits, key=lambda r: rank(title, r['title'])):
        if match(artist, title, r['artist']['name'], r['title']) and not live_album(title, r['album']['title']):
            download(r['preview'], f'{out}/{role}_deezer.mp3')
            d = get_json(f'https://api.deezer.com/track/{r["id"]}')
            rep['deezer'] = {'title': r['title'], 'artist': r['artist']['name'], 'duration': r['duration'], 'isrc': d.get('isrc'),
                             'bpm': d.get('bpm') or None, 'album': r['album']['title'], 'cover_xl': r['album'].get('cover_xl')}
            return

def soundcloud(artist, title, out, role, rep):
    lines = subprocess.run(['yt-dlp', '--flat-playlist', '--print', '%(url)s\t%(uploader)s\t%(title)s\t%(duration)s\t%(thumbnails.-1.url)s',
                            f'scsearch8:{artist} {title}'], capture_output=True, text=True, timeout=120).stdout.splitlines()
    tried = []
    for ln in lines:
        url, up, t, dur, art = (ln.split('\t') + ['', '', '', ''])[:5]
        if not match(artist, title, up, t):
            continue
        ref = (rep.get('deezer') or {}).get('duration') or ((rep.get('apple') or {}).get('trackTimeMillis') or 0) / 1000
        try:
            if ref and abs(float(dur) - ref) > 6:                   # a different upload (unreleased/extended/fan edit)
                tried.append({'url': url, 'uploader': up, 'title': t, 'duration': dur, 'artwork': art if art.startswith('https://i1.sndcdn.com/') else '', 'result': f'length {dur} vs {ref:.0f}'}); continue
        except ValueError:
            pass
        p = subprocess.run(['yt-dlp', '-q', '--no-progress', '-f', 'bestaudio[format_id!*=preview]', '-x', '--audio-format', 'wav', '-o', f'{out}/{role}_sc.%(ext)s', url],
                           capture_output=True, text=True, timeout=300)
        ok = p.returncode == 0 and os.path.exists(f'{out}/{role}_sc.wav')
        tried.append({'url': url, 'uploader': up, 'title': t, 'duration': dur, 'artwork': art if art.startswith('https://i1.sndcdn.com/') else '',
                      'result': 'ok' if ok else ('drm' if 'DRM' in p.stderr else 'preview-only' if 'format is not available' in p.stderr else p.stderr.strip()[-120:])})
        if ok:
            break
    rep['soundcloud'] = tried

if __name__ == '__main__':
    artist, title, out, role = sys.argv[1:5]
    os.makedirs(out, exist_ok=True)
    rep = {}
    for fn in (deezer, apple, soundcloud):   # store results first: their length vets SoundCloud uploads
        try:
            fn(artist, title, out, role, rep)
        except Exception as e:
            rep[fn.__name__ + '_error'] = repr(e)
    if not (os.path.exists(f'{out}/{role}_cover.jpg') and os.path.getsize(f'{out}/{role}_cover.jpg') > 1000):       # cover fallback: SoundCloud artwork (served even for DRM tracks)
        for x in rep.get('soundcloud', []):
            if not x.get('artwork'): continue
            download(x['artwork'], f'{out}/{role}_cover_src')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/{role}_cover_src', f'{out}/{role}_cover.jpg'], check=True)
            os.remove(f'{out}/{role}_cover_src'); rep['cover'] = 'soundcloud:' + x['artwork']; break
    cx = (rep.get('deezer') or {}).get('cover_xl') or ''
    if not (os.path.exists(f'{out}/{role}_cover.jpg') and os.path.getsize(f'{out}/{role}_cover.jpg') > 1000) and cx.startswith('https://'):   # last fallback: Deezer album art (1000x1000)
        download(cx, f'{out}/{role}_cover.jpg'); rep['cover'] = 'deezer:' + cx
    json.dump(rep, open(f'{out}/{role}_sources.json', 'w'), indent=1)
    sc = [x for x in rep.get('soundcloud', []) if x['result'] == 'ok']
    print(f"{role}: soundcloud={'FULL' if sc else 'no (' + ','.join(x['result'] for x in rep.get('soundcloud', [])) + ')'}"
          f"  apple={'yes' if 'apple' in rep else 'no'}  deezer={'yes' if 'deezer' in rep else 'no'}")

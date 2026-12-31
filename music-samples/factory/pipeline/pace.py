# pace.py <episode dir> : apply the faster pacing to an existing episode (episode.json + clips.json), no re-analysis
# intro 4.5 s, sample clip 5 s (stretch/proc = 5 / speed), side by side 8 s, in the song 6 s, recap 5.5 s
import sys, json, os
E = sys.argv[1]; LIGHT = '--light' in sys.argv   # --light: only intro / in-the-song / recap (older chop-map episodes)
INTRO, S_LEN, AB, INSONG, RECAP = 4.5, 5.0, 8.0, 6.0, 5.5
cp, ep_p = f'{E}/clips.json', f'{E}/episode.json'
clips = json.load(open(cp)); ep = json.load(open(ep_p))
c = {x['name']: x for x in clips}
sc = ep['scenes']
if LIGHT:
    for s in sc:
        if s.get('type') == 'card' and s.get('audio') == 'intro': s['dur'] = INTRO
        elif s.get('type') == 'card' and s.get('track') == 'song': s['dur'] = INSONG
        elif s.get('type') != 'card' and s.get('audio') == 'outro': s['dur'] = RECAP
else:
    sp = c['sample_src']['dur'] / c['stretch']['dur']          # speed factor recovered from the existing draft
    new = {'intro': INTRO, 'sample_src': S_LEN, 'stretch': round(S_LEN / sp, 2), 'proc': round(S_LEN / sp, 2), 'ab': AB, 'drop': INSONG}
    for s in sc:
        a = s.get('audio')
        if a == 'outro': s['dur'] = INSONG if s.get('type') == 'card' else RECAP
        elif a in new: s['dur'] = new[a]
        for p in s.get('panels', []):
            if p.get('peaks') == 'sample_src' and 'len' in p: p['len'] = S_LEN
for x in clips:                                              # each clip = the longest scene that plays it
    used = [s['dur'] for s in sc if s.get('audio') == x['name']]
    if used: x['dur'] = max(used)
json.dump(clips, open(cp, 'w'), indent=1, ensure_ascii=False)
json.dump(ep, open(ep_p, 'w'), indent=1, ensure_ascii=False)
print(E, 'paced:', ' '.join(f"{s.get('audio')}={s['dur']}" for s in sc), '| total', round(sum(s['dur'] for s in sc), 1), 's')

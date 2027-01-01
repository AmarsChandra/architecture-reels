#!/usr/bin/env python3
"""One-command draft episode: stems -> tempo -> speed/pitch search (+ controls) -> locate -> analysis/clips/episode/caption.

usage: auto.py <episode_dir>      reads <episode_dir>/meta.json:
  {"song":   {"title", "artist", "year", "audio": "raw/<file>", "cover": "raw/<file>.jpg", "color": "#c4512a"},
   "sample": {"title", "artist", "year", "audio": "raw/<file>", "cover": "raw/<file>.jpg", "color": "#2f5f8f"},
   "speed_hint": optional float, "pitch_range": optional [lo, hi]}
Writes raw/{song,sample}.wav, stems/, analysis.json (with evidence + controls), clips.json, episode.json, caption.txt,
public/img/{song,sample}_cover.jpg. Prints a report: read it before rendering. Nothing is claimed that the
controls don't support: if the best transform doesn't beat the controls clearly, it says so and stops.
"""
import os, sys, json, shutil, subprocess, numpy as np, librosa
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scan import SR, HOP, cqt, prep, transform, slide

poss = lambda n: n + ("'" if (n.startswith('The ') and n.endswith('s')) or n in ('Fugees', 'Beastie Boys', 'Black Eyed Peas', 'Digable Planets', 'Souls of Mischief', 'Boom Clap Bachelors') else "'s")   # The Moments' / Etta James's
E = os.path.abspath(sys.argv[1]); M = json.load(open(f'{E}/meta.json')); fps = SR / HOP

def sh(*a): subprocess.run(a, check=True)

# ---------------------------------------------------------------- 1. audio + stems
os.makedirs(f'{E}/public/img', exist_ok=True)
for who in ('song', 'sample'):
    src = f"{E}/{M[who]['audio']}"
    if not os.path.exists(f'{E}/raw/{who}.wav'):
        sh('ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '2', '-ar', '44100', f'{E}/raw/{who}.wav')
    if M[who].get('cover'): shutil.copy(f"{E}/{M[who]['cover']}", f'{E}/public/img/{who}_cover.jpg')
if not all(os.path.exists(f'{E}/stems/{w}/drums.wav') for w in ('song', 'sample')):
    tmp = f'{E}/stems/_demucs'
    sh('demucs', '-n', 'htdemucs', '-o', tmp, f'{E}/raw/sample.wav', f'{E}/raw/song.wav')
    for w in ('sample', 'song'):
        os.makedirs(f'{E}/stems/{w}', exist_ok=True)
        for f in os.listdir(f'{tmp}/htdemucs/{w}'): shutil.move(f'{tmp}/htdemucs/{w}/{f}', f'{E}/stems/{w}/{f}')
    shutil.rmtree(tmp)

def stem(who, names):
    ys = [librosa.load(f'{E}/stems/{who}/{n}.wav', sr=SR)[0] for n in names]; n = min(map(len, ys)); return sum(y[:n] for y in ys)

# ---------------------------------------------------------------- 2. tempo (comb fit on the drum stem)
def tempo(who):
    y = stem(who, ['drums']);
    if np.abs(y).mean() < 1e-3: y = librosa.load(f'{E}/raw/{who}.wav', sr=SR)[0]
    o = librosa.onset.onset_strength(y=y, sr=SR, hop_length=128); f = SR / 128
    def score(b):
        P = f * 60 / b; n = int(len(o) / P) - 1
        return max(np.mean(o[np.round(ph + np.arange(n) * P).astype(int)]) for ph in np.arange(0, P, 1.0))
    coarse = max(np.arange(70, 180, 0.5), key=score)
    return float(max(np.arange(coarse - 0.6, coarse + 0.6, 0.05), key=score))
ts, tg = tempo('sample'), tempo('song')

# ---------------------------------------------------------------- 3. speed / pitch search
# Producers lift a short section, so score by the best-matching 4 s pieces of the sample, not the whole excerpt.
Cs = {k: cqt(stem('sample', v)) for k, v in (('vocals', ['vocals']), ('mix', ['vocals', 'other', 'bass']))}
Xg = {k: prep(cqt(stem('song', v))) for k, v in (('vocals', ['vocals']), ('music', ['other']), ('mixg', ['other', 'bass', 'vocals']))}
PIECE, HOPP = 4.0, 1.0
def pieces(sp, p, ks, kg, dec=1):
    """best song match for every sample piece: [(score, sample_t, song_t)]"""
    Xs = prep(transform(Cs[ks], sp, p))[:, ::dec]; X = Xg[kg][:, ::dec]; f = fps / dec; w = int(PIECE * f); out = []
    for a in np.arange(0, Xs.shape[1] / f - PIECE, HOPP):
        P = Xs[:, int(a * f):int(a * f) + w]
        if np.abs(P).sum() == 0 or P.shape[1] >= X.shape[1]: continue
        sc = slide(P, X); g = int(sc.argmax()); out.append((float(sc[g]), a * sp, g / f))
    return out
def score(sp, p, ks, kg, dec=1):
    v = sorted((x[0] for x in pieces(sp, p, ks, kg, dec)), reverse=True); return float(np.mean(v[:3])) if v else 0.0
base = M.get('speed_hint') or tg / ts
# speeds must agree with the measured tempo ratio (x0.5, x1, x2). The 2/3 and 3/2 factors were dropped: they kept winning
# by hairline leads that no second source ever confirmed (see WORKFLOW.md, speed audit).
cands = sorted({round(base * k, 4) for k in (0.5, 1, 2) if 0.6 <= base * k <= 1.7}) or [round(base, 4)]
lo, hi = M.get('pitch_range', [-7, 7])
FX = M.get('fixed')   # {speed, pitch, evidence, map:{sample_t0, song_t0}}: settings measured by hand; skips the search
best = (-1,)
for ks, kg in (() if FX else (('vocals', 'vocals'), ('mix', 'music'), ('mix', 'mixg'))):
    for sp in cands:
        for p in np.arange(lo, hi + 0.01, 1.0):
            sc = score(sp, p, ks, kg, dec=2)
            if sc > best[0]: best = (sc, sp, p, ks, kg)
if FX:
    SP, P, KS, KG = float(FX['speed']), float(FX['pitch']), 'mix', 'mixg'; S_best = score(SP, P, KS, KG)
else:
    _, SP, p0, KS, KG = best
    fine = [(score(SP, p, KS, KG), p) for p in np.arange(p0 - 1, p0 + 1.01, 1 / 6)]
    S_best, P = max(fine)
    sp_fine = [(score(s, P, KS, KG), s) for s in np.arange(SP * 0.98, SP * 1.021, SP * 0.005)]
    S_best2, SP2 = max(sp_fine)
    if S_best2 > S_best + 0.01: SP, S_best = SP2, S_best2       # only move off the tempo ratio on clear evidence
if not FX:   # loops match at half/double speed too: if the pitch is exactly the varispeed pitch of 2x or 0.5x, prefer that
    for alt in (SP * 2, SP / 2):
        if 0.5 <= alt <= 2.0 and abs(P - 12 * np.log2(alt)) < 0.35:
            sa = score(alt, P, KS, KG)
            print(f'octave-speed check: {alt:.4f} scores {sa:.3f} vs {S_best:.3f}')
            if sa >= S_best - 0.03: SP, S_best = alt, max(sa, S_best) if sa >= S_best else sa
if not FX and abs(SP - 1) < 0.06 and abs(P) < 0.5:   # used as is: if no change scores as well as the best, say so
    s10 = score(1.0, 0.0, KS, KG)
    if s10 >= S_best - 0.01: print(f'as-is check: 1.0/0 st scores {s10:.3f} vs {S_best:.3f} -> same speed, same key'); SP, P, S_best = 1.0, 0.0, max(s10, S_best)
linked = 12 * np.log2(SP)
mode = 'varispeed' if abs(P - linked) < 0.35 else 'stretch+pitch'
controls = {'pitch 0': score(SP, 0.0, KS, KG) if abs(P) > 0.5 else None,
            'speed 1.0, pitch 0': score(1.0, 0.0, KS, KG) if abs(SP - 1) > 0.03 else None,
            f'pitch {P + 2:+.1f}': score(SP, P + 2, KS, KG), f'pitch {P - 2:+.1f}': score(SP, P - 2, KS, KG)}
ctrl_max = max(v for v in controls.values() if v is not None)
margin = S_best - ctrl_max

# ---------------------------------------------------------------- 4. locate: the best piece gives both positions
pc = sorted(pieces(SP, P, KS, KG), reverse=True)
_, s0, g0 = pc[0]; hits = pc
if FX and FX.get('map'): s0, g0 = FX['map']['sample_t0'], FX['map']['song_t0']
good = [x for x in pc if x[0] >= S_best * 0.85]
dur_s = librosa.get_duration(path=f'{E}/raw/sample.wav'); dur_g = librosa.get_duration(path=f'{E}/raw/song.wav')
s0 = float(max(0.0, min(s0, dur_s - 7.6))); g0 = float(max(0.0, min(g0, dur_g - 10.1)))

# ---------------------------------------------------------------- 5. report + files
pct = round(SP * 100)
rep = f"""tempo   sample {ts:.2f}  song {tg:.2f}  ratio {tg / ts:.4f}
best    speed {SP:.4f} ({pct}%)  pitch {P:+.2f} st  linked {linked:+.2f}  -> {mode}   [{KS} vs song {KG}]  score {S_best:.3f}
control {', '.join(f'{k}: {v:.3f}' for k, v in controls.items() if v is not None)}   margin {margin:+.3f}
locate  sample {s0:.2f}s -> song {g0:.2f}s  ({len(good)} strong pieces of {len(hits)})"""
print(rep)
if FX: print('FIXED settings from meta.json:', FX.get('evidence', ''))
elif margin < 0.04:
    print('WEAK: the best transform does not clearly beat the controls. Check sources/sections before going on.'); sys.exit(2)

A = {'sample': {**{k: M['sample'][k] for k in ('title', 'artist', 'year')}, 'bpm': round(ts, 2), 'audio': 'raw/sample.wav'},
     'song': {**{k: M['song'][k] for k in ('title', 'artist', 'year')}, 'bpm': round(tg, 2), 'audio': 'raw/song.wav'},
     'varispeed': round(SP, 4), 'pitch_st': round(float(P), 2), 'mode': mode,
     'evidence': {'tempo': f'drum-stem comb fit {ts:.2f} -> {tg:.2f} BPM', 'search': rep.splitlines()[1], 'controls': rep.splitlines()[2], **({'fixed': FX.get('evidence', '')} if FX else {})},
     'map': {'sample_t0': round(s0, 3), 'song_t0': round(g0, 3)}}
json.dump(A, open(f'{E}/analysis.json', 'w'), indent=1)
proc_kind = 'sample_vari' if mode == 'varispeed' else 'sample_proc'
clips = [{'name': 'intro', 'kind': 'song', 't0': round(g0, 2), 'dur': 10.0},
         {'name': 'sample_src', 'kind': 'sample', 't0': round(s0, 2), 'dur': 7.5},
         {'name': 'stretch', 'kind': 'sample_stretch', 't0': round(s0, 2), 'dur': round(7.5 / SP, 2)},
         {'name': 'proc', 'kind': proc_kind, 't0': round(s0, 2), 'dur': round(7.5 / SP, 2)},
         {'name': 'ab', 'kind': 'ab', 't0': round(s0, 2), 'dur': 8.0, 'seg': round(4 * 60 / tg, 3)},
         {'name': 'outro', 'kind': 'song', 't0': round(max(0.0, min(g0 + 16, dur_g - 10.1)), 2), 'dur': 10.0}]
json.dump(clips, open(f'{E}/clips.json', 'w'), indent=1)
st = f'{P:+.1f} st'.replace('-', '−')
up = 'up' if SP > 1 else 'down'; pdir = 'up' if P > 0 else 'down'
same_key = abs(P) < 0.25
tempo_ok = abs(tg / ts / SP - 1) < 0.03   # the BPM numbers only tell the story when the beat itself was sped up/down
verb, slowed = ('Speed it up', 'SPED UP') if SP > 1 else ('Slow it down', 'SLOWED')
if abs(SP - 1) <= 0.02: slowed = 'SAME SPEED'
bpm_s = f'{ts:.0f} BPM' if tempo_ok else ''; bpm_g = f'{tg:.0f} BPM' if tempo_ok else ''
scenes = [
 {'type': 'card', 'track': 'song', 'audio': 'intro', 'dur': 10.0, 'step': 'THE SONG'},
 {'type': 'card', 'track': 'sample', 'audio': 'sample_src', 'dur': 7.5, 'step': 'THE SAMPLE'},
 {'theme': 'sample', 'step': 'STEP 1', 'audio': 'stretch', 'dur': round(7.5 / SP, 2), 'thumb': 'sample', 'title': verb if abs(SP - 1) > 0.02 else 'Same speed',
  'panels': [{'label': M['sample']['artist'].upper(), 'tag': 'ORIGINAL', 'color': 'sample', 'peaks': 'sample_src', 'len': 7.5, 'range': bpm_s, 'playhead': False},
             {'label': M['sample']['artist'].upper(), 'tag': slowed if abs(SP - 1) > 0.02 else 'SAME SPEED', 'color': 'song', 'peaks': 'stretch', 'range': bpm_g}],
  'stats': [['SPEED', f'{pct}%', 'song']] + ([['TEMPO', f'{ts:.0f} → {tg:.0f}']] if tempo_ok else []), 'fader': 0.3},
 {'theme': 'sample', 'step': 'STEP 2', 'audio': 'proc', 'dur': round(7.5 / SP, 2), 'thumb': 'sample',
  'title': 'Same key' if same_key else f'Pitch it {pdir}',
  'panels': [{'label': M['sample']['artist'].upper(), 'tag': slowed, 'color': 'sample', 'peaks': 'stretch', 'range': f'{pct}%', 'playhead': False},
             {'label': M['sample']['artist'].upper(), 'tag': f'AS {M["song"]["artist"].upper()} USES IT' if len(M['sample']['artist'] + M['song']['artist']) <= 22 else 'AS USED', 'color': 'song', 'peaks': 'proc', 'range': st}],
  'stats': [['SPEED', f'{pct}%'], ['PITCH', 'same key' if same_key else st, 'song']], 'fader': 0.6},
 {'theme': 'song', 'step': 'STEP 3', 'audio': 'ab', 'dur': 8.0, 'thumb': 'song', 'title': 'Side by side',
  'panels': [{'label': M['sample']['artist'].upper(), 'tag': 'PROCESSED', 'color': 'sample', 'peaks': 'proc', 'range': ''},
             {'label': M['song']['artist'].upper(), 'tag': M['song']['title'].upper(), 'color': 'song', 'peaks': 'intro', 'range': ''}],
  'fader': [[round(4 * 60 / tg * k, 3), k % 2] for k in range(0, 9)]},
 {'type': 'card', 'track': 'song', 'audio': 'outro', 'dur': 10.0, 'step': 'IN THE SONG'},
 {'theme': 'song', 'step': 'RECAP', 'audio': 'outro', 'dur': 9.0, 'thumb': 'sample', 'title': f'{pct}% · ' + ('same key' if same_key else st),
  'panels': [{'label': M['sample']['artist'].upper(), 'tag': M['sample']['title'].upper(), 'color': 'sample', 'peaks': 'sample_src', 'len': 7.5, 'range': bpm_s, 'playhead': False},
             {'label': M['song']['artist'].upper(), 'tag': M['song']['title'].upper(), 'color': 'song', 'peaks': 'outro', 'range': bpm_g}],
  'stats': [['SPEED', f'{pct}%', 'song'], ['PITCH', 'same key' if same_key else st, 'song']], 'cta': 'Which beat should I take apart next?', 'fader': [[0, 1], [4, 0.5]]},
]
if M.get('speed_unverified'):
    scenes = [x for x in scenes if x.get('step') != 'STEP 1']
    for x in scenes:
        if 'stats' in x: x['stats'] = [k for k in x['stats'] if k[0] != 'SPEED']
        for pn in x.get('panels', []):
            if pn.get('range', '').endswith('%') or pn.get('range', '').endswith('BPM'): pn['range'] = ''
            if pn.get('tag') in ('SLOWED', 'SPED UP'): pn['tag'] = 'ORIGINAL'
        if x.get('step') == 'RECAP': x['title'] = st
    k = 1
    for x in scenes:
        if str(x.get('step', '')).startswith('STEP'): x['step'] = f'STEP {k}'; k += 1
ep = {'fps': 30, 'tracks': {w: {'title': M[w]['title'], 'artist': M[w]['artist'], 'meta': f"{M[w]['year']}" + (f" · {round(ts if w == 'sample' else tg)} BPM" if tempo_ok else ''),
                               'cover': f'img/{w}_cover.jpg', 'color': M[w].get('color', '#2f5f8f' if w == 'sample' else '#c4512a')} for w in ('song', 'sample')},
      'scenes': scenes}
json.dump(ep, open(f'{E}/episode.json', 'w'), indent=1, ensure_ascii=False)
speed_txt = '' if M.get('speed_unverified') else f"{pct}% speed" + (f" ({ts:.0f} → {tg:.0f} BPM)" if tempo_ok else '') + ', '
open(f'{E}/caption.txt', 'w').write(
    f"{poss(M['song']['artist'])} {M['song']['title']} is built on {poss(M['sample']['artist'])} {M['sample']['title']} 👀 "
    + speed_txt + f"{st if not same_key else 'same key'}. Which beat should I take apart next? 👇\n\n"
    f"#{M['song']['artist'].replace(' ', '').lower()} #samplebreakdown #producer #beatmaking\n")
subprocess.run([sys.executable, '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pace.py'), E], check=True)   # house pacing (intro 4.5 s ...)
print('wrote analysis.json, clips.json, episode.json, caption.txt')

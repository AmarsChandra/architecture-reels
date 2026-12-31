"""Score + SFX synthesized from the timeline, mixed with narration -> mix.wav"""
import json, sys, numpy as np, soundfile as sf
from scipy import signal

build = sys.argv[1]
TL = json.load(open(f"{build}/timeline.json"))
SR = 48000
DUR = TL["duration"] + 0.6
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

# shot start times (mirror main.js)
shots = []
for li, L in enumerate(TL["lines"]):
    for sh in L["shots"]:
        st = L["words"][sh["w"]]["start"] - 0.06 if "w" in sh else (0 if li == 0 else L["start"] - 0.08)
        shots.append((sh["s"], st))
S = {name: st for name, st in shots}
line = lambda i: TL["lines"][i]

def lp(x, fc, order=2): b, a = signal.butter(order, fc / (SR / 2)); return signal.lfilter(b, a, x)
def hp(x, fc, order=2): b, a = signal.butter(order, fc / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def bp(x, lo, hi): b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]; buf[i:i + len(x)] += x * gain
def env_exp(n, tau): return np.exp(-np.arange(n) / (tau * SR))
def noise(sec): return rng.standard_normal(int(sec * SR))

def boom(sec=2.5, f0=90, f1=32):
    n = int(sec * SR); tt = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-tt * 6); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env_exp(n, .55)
    x += lp(noise(sec), 400) * env_exp(n, .08) * .6
    return x / np.abs(x).max()
def hit(sec=1.2):  # short cinematic hit
    n = int(sec * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(60 + 80 * np.exp(-tt * 25)) / SR) * env_exp(n, .25)
    x += bp(noise(sec), 200, 3000) * env_exp(n, .03) * .5
    return x / np.abs(x).max()
def whoosh(sec=1.4, lo=300, hi=3000):
    n = int(sec * SR); x = noise(sec); out = np.zeros(n); blk = 2048
    for i in range(0, n, blk):
        k = i / n; fc = lo + (hi - lo) * np.sin(np.pi * k) ** 2
        seg = x[max(0, i - 512): i + blk]; y = bp(seg, fc * .6, fc * 1.4)[-(min(blk, n - i)):]
        out[i:i + len(y)] = y
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    return out * e / (np.abs(out * e).max() + 1e-9)
def riser(sec=2.0):
    n = int(sec * SR); tt = np.arange(n) / SR; k = tt / sec
    x = hp(noise(sec), 800) * k ** 2 * .5 + np.sin(2 * np.pi * np.cumsum(200 + 900 * k ** 2) / SR) * k ** 3 * .3
    return x / np.abs(x).max()
def heartbeat(sec, bpm=70):
    n = int(sec * SR); out = np.zeros(n)
    th = lambda: (lambda m: np.sin(2 * np.pi * 52 * np.arange(m) / SR) * env_exp(m, .06))(int(.35 * SR))
    for b in np.arange(0, sec, 60 / bpm):
        place(out, th(), b, 1.0); place(out, th(), b + .22, .7)
    return lp(out, 150)
def click(): x = hp(noise(.03), 2000) * env_exp(int(.03 * SR), .005); return x / np.abs(x).max()
def growl(sec):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = lp(noise(sec), 300) * (1 + .8 * np.sin(2 * np.pi * 28 * tt)) * np.sin(np.pi * np.linspace(0, 1, n))
    return x / np.abs(x).max()
def rumble(sec):
    x = lp(np.cumsum(noise(sec)) * .02, 120, 4); x = x - lp(x, 20); e = np.sin(np.pi * np.linspace(0, 1, len(x))) ** .5
    return x * e / np.abs(x * e).max()
def pluck(f, sec=2.5, bright=1.0):  # music-box / piano-ish
    n = int(sec * SR); tt = np.arange(n) / SR; x = np.zeros(n)
    for h, a in [(1, 1), (2, .45 * bright), (3, .2 * bright), (4.2, .08 * bright)]:
        x += a * np.sin(2 * np.pi * f * h * tt * (1 + .0008 * h)) * np.exp(-tt * (1.6 + h * .9))
    x *= np.minimum(1, tt / .004)
    return x

# ---------- SCORE ----------
music = np.zeros(N)
# drone: D2 + A2 + soft F3, slow beating, lowpassed
dr = np.zeros(N)
for f, a in [(73.42, 1), (73.42 * 1.004, .7), (110, .5), (146.83, .25), (174.61, .12)]:
    dr += a * signal.sawtooth(2 * np.pi * f * t_all + rng.uniform(0, 6))
dr = lp(dr, 380, 2) * (0.75 + 0.25 * np.sin(2 * np.pi * t_all / 9.0))
dr += lp(noise(DUR), 900) * .08
music += dr / np.abs(dr).max() * .55
# sparse eerie music-box melody in D minor (2 octaves up) every ~1.9s
mel = [587.33, 698.46, 659.25, 440.0, 587.33, 523.25, 466.16, 440.0]
t0, k = 5.5, 0
while t0 < S["worst"] - 1:
    place(music, pluck(mel[k % len(mel)], 3.0, .6), t0, .35); k += 1; t0 += 1.9 if k % 4 else 3.0
# after "this is real": lower, darker pulses
for tt in np.arange(S["worst"] + 1.2, S["hotel"] - .2, 2.4):
    place(music, pluck(146.83, 3, .3) + pluck(220, 3, .3) * .5, tt, .45)
# ironic hotel music box in D major, bright
for j, f in enumerate([587.33, 739.99, 880.0, 739.99, 587.33, 739.99, 880.0, 1174.66]):
    place(music, pluck(f, 1.5, 1.0), S["hotel"] + j * .27, .3)
# envelope: silence the bed during the "worst part" drop + fade in/out
menv = np.ones(N)
def ramp(a, b, v0, v1):
    i, j = int(a * SR), int(b * SR); menv[i:j] = np.linspace(v0, v1, j - i)
ramp(0, 1.0, 0, 1)
w = S["worst"]
ramp(w - 0.05, w + 0.02, 1, 0); menv[int((w + .02) * SR): int((w + 1.3) * SR)] = 0; ramp(w + 1.3, w + 2.5, 0, 1)
ramp(S["hotel"] - .05, S["hotel"] + .1, 1, .35); ramp(S["search"], S["search"] + .5, .35, 1)
ramp(DUR - 1.2, DUR, 1, 0)
music *= menv

# ---------- SFX ----------
sfx = np.zeros(N)
# --- globe spin: prize-wheel ratchet locked to the globe's rotation + falling whir
spin_d = S["globeChile"]
def tick(f=2600):
    n = int(.022 * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * tt) * np.exp(-tt / .004) + bp(noise(.022), 1500, 6000) * np.exp(-tt / .002) * .6
    return x / np.abs(x).max()
ang = lambda p: 540 * (1 - (1 - p) ** 3)   # same easing as the globe (degrees turned)
nxt = 10.0
for i in range(int(spin_d * 1000)):
    p = i / (spin_d * 1000)
    if ang(p) >= nxt:
        vel = 3 * (1 - p) ** 2
        place(sfx, tick(2200 + 900 * vel), i / 1000, .32); nxt += 10
n = int(spin_d * SR); tt = np.arange(n) / SR; vel = 3 * (1 - tt / spin_d) ** 2 / 3
whir = np.zeros(n); xn = noise(spin_d)
for k in range(0, n, 2048):
    fc = 250 + 1600 * vel[k]; seg = xn[max(0, k - 512):k + 2048]
    y = bp(seg, fc * .7, fc * 1.3)[-(min(2048, n - k)):]; whir[k:k + len(y)] = y
whir *= vel * np.minimum(1, tt / .25); whir /= np.abs(whir).max() + 1e-9
place(sfx, whir, 0, .22)
place(sfx, boom(3.0), S["globeChile"], 1.0)
place(sfx, whoosh(.6, 400, 4000), S["village"] - .25, .35)
for name in ["kid7", "uncle", "corridor", "teen", "adult", "realMap", "count25", "basement", "search"]:
    place(sfx, whoosh(.5, 500, 5000), S[name] - .2, .25)
place(sfx, hit(), S["uncleBlink"], .8)
place(sfx, rumble(2.6), S["corridor"], .5)
place(sfx, hit(), S["point"], 1.0)
place(sfx, heartbeat(S["teen"] - S["point"] + .3, 92), S["point"], .9)
place(sfx, hit(1.0) * .6, S["noSchool"], .6); place(sfx, hit(1.0) * .6, S["noMoney"], .6); place(sfx, hit(1.0) * .6, S["noBday"], .6)
place(sfx, lp(noise(.5), 1500) * np.sin(np.pi * np.linspace(0, 1, int(.5 * SR))) * .5, S["noBday"] + .5, .5)
for name in ["wire", "dog", "cam"]: place(sfx, hit(.8), S[name], .6)
place(sfx, growl(1.2), S["dog"] + .1, .8)
for b in range(4): place(sfx, np.sin(2 * np.pi * 1800 * np.arange(int(.08 * SR)) / SR) * env_exp(int(.08 * SR), .03), S["cam"] + .25 + b * .5, .15)
place(sfx, rumble(3.4), S["truck"], 1.0)
place(sfx, rumble(4.0) * .8, S["underground"], 1.0)
place(sfx, boom(2.0, 70, 30), S["uncleShh"] + .05, .6)
for i in range(10): place(sfx, click() * .5, S["kitchen"] + (i + 1) * (S["womanSide"] - .25 - S["kitchen"]) * .75 / 11, .5)
place(sfx, whoosh(.9, 1500, 7000), S["hands"] + .3, .2)
place(sfx, riser(1.8), S["worst"] - 1.8, .55)
place(sfx, boom(3.5, 100, 28), S["worst"], 1.0)
place(sfx, hit(), S["realMap"], .8)
for i in range(25): place(sfx, click() * .35, S["count25"] + 1.6 * (1 - (1 - i / 25) ** (1 / 3)), .5)
place(sfx, boom(2.0, 80, 30), S["basement"], .6)
for i in range(16): place(sfx, click(), S["search"] + .2 + i * 1.0 / 16, .35)
sfx = lp(sfx, 9000)

# ---------- MIX ----------
nar, nsr = sf.read(f"{build}/narration.wav")
nar = signal.resample_poly(nar, SR, nsr)
nar_full = np.zeros(N); nar_full[:len(nar)] = nar[:N]
# duck music under voice (smoothed envelope)
venv = lp(np.abs(nar_full), 6, 1); venv = venv / (venv.max() + 1e-9)
duck = 1 - .45 * np.clip(venv * 4, 0, 1)
mix = nar_full / np.abs(nar_full).max() * 0.9 + music * duck * 0.17 + sfx * 0.32
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
sf.write(f"{build}/mix.wav", np.stack([mix, mix], 1).astype(np.float32), SR)
print("mix", DUR)

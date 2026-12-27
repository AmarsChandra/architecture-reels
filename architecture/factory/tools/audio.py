"""Procedural music bed + SFX, ducked under the voiceover. Usage: audio.py buildings/<slug>
Reads vo.wav + meta.json (duration, sfx cues). Writes mix.wav (-14 LUFS).
Swap in a licensed track by putting music.wav in the project folder."""
import json,sys,os,subprocess,numpy as np,soundfile as sf
p=sys.argv[1];SR=48000;meta=json.load(open(f"{p}/meta.json"));dur=meta["duration"];n=int(dur*SR)
rs=np.random.default_rng(4)
def env(L,a=0.005,d=0.3):
    t=np.arange(L)/SR;return np.minimum(1,t/a)*np.exp(-t/d)
def note(f,L,d=0.6,h=(1,.35,.12)):
    t=np.arange(L)/SR;return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*env(L,0.01,d)
def lowpass(x,a=0.15):
    y=np.zeros_like(x);acc=0.0
    for i in range(0,len(x)):acc+=a*(x[i]-acc);y[i]=acc
    return y
mfile=f"{p}/music.wav"
if os.path.exists(mfile):
    m,sr=sf.read(mfile,always_2d=True);m=m.mean(1)
    if sr!=SR:m=np.interp(np.arange(0,len(m),sr/SR),np.arange(len(m)),m)
    m=np.tile(m,int(np.ceil(n/len(m))))[:n]
else:
    bpm=104;beat=60/bpm
    hz=lambda mi:440*2**((mi-69)/12)
    prog=[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,65]]   # Cmaj7 Am7 Fmaj7 G7
    bars=int(dur/(4*beat))+2;mus=np.zeros(int((bars*4*beat+3)*SR))   # room for the last bar's tails
    for b in range(bars):
        ch=prog[b%4];t0=b*4*beat
        for k in range(8):                      # plucky 8th-note arps
            i=int((t0+k*beat/2)*SR);L=int(SR*0.5);f=hz(ch[[0,2,1,3,2,1,3,2][k]]+12)
            mus[i:i+L]+=0.10*note(f,L,0.18,(1,.5,.2))
        for c in ch:                            # soft pad
            i=int(t0*SR);L=int(4*beat*SR);mus[i:i+L]+=0.035*note(hz(c),L,2.2,(1,.2))
        i=int(t0*SR);L=int(4*beat*SR);mus[i:i+L]+=0.16*note(hz(ch[0]-24),L,1.2,(1,.3))   # bass
        for k in range(4):                      # kick + hat
            i=int((t0+k*beat)*SR);L=int(SR*0.25);t=np.arange(L)/SR
            mus[i:i+L]+=0.35*np.sin(2*np.pi*(50+90*np.exp(-t*30))*t)*np.exp(-t*14)
            j=int((t0+k*beat+beat/2)*SR);Lh=int(SR*0.05)
            mus[j:j+Lh]+=0.05*rs.standard_normal(Lh)*np.exp(-np.arange(Lh)/SR*90)
    m=mus[:n]
m=m/ (np.abs(m).max()+1e-9)*0.5
fade=int(SR*1.2);m[-fade:]*=np.linspace(1,0,fade);m[:int(SR*0.3)]*=np.linspace(0,1,int(SR*0.3))
# SFX
fx=np.zeros(n+SR)
for c in meta.get("sfx",[]):
    i=max(0,int(c["t"]*SR))
    if c["type"]=="whoosh":
        L=int(SR*0.35);x=rs.standard_normal(L);x=lowpass(x,0.08)*np.sin(np.linspace(0,np.pi,L))**2;fx[i:i+L]+=0.5*x/np.abs(x).max()
    elif c["type"]=="pop":
        L=int(SR*0.12);t=np.arange(L)/SR;fx[i:i+L]+=0.35*np.sin(2*np.pi*(500+900*t*8)*t)*np.exp(-t*40)
    elif c["type"]=="ding":
        L=int(SR*0.8);fx[i:i+L]+=0.22*note(1320,L,0.35,(1,.4,.1))
    elif c["type"]=="thud":
        L=int(SR*0.4);t=np.arange(L)/SR;fx[i:i+L]+=0.6*np.sin(2*np.pi*(45+60*np.exp(-t*20))*t)*np.exp(-t*9)
fx=fx[:n]
sf.write(f"{p}/music.tmp.wav",m.astype(np.float32),SR);sf.write(f"{p}/sfx.tmp.wav",fx.astype(np.float32),SR)
fc=("[1:a]volume=0.55[m];[m][0:a]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[md];"
    "[0:a]asplit=2[v][vsc];[2:a]volume=0.5[fx];[v][md][fx]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=9[out]")
fc=fc.replace("[0:a]asplit=2[v][vsc];","").replace("[m][0:a]","[m][vs]")
fc="[0:a]asplit=2[v][vs];"+fc
subprocess.run(["ffmpeg","-v","error","-y","-i",f"{p}/vo.wav","-i",f"{p}/music.tmp.wav","-i",f"{p}/sfx.tmp.wav","-filter_complex",fc,"-map","[out]","-ar","48000",f"{p}/mix.wav"],check=True)
for f in ("music.tmp.wav","sfx.tmp.wav"):os.remove(f"{p}/{f}")
print("wrote",f"{p}/mix.wav")

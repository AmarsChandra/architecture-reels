"""TTS per sentence -> vo.wav + timing.json (sentence times) + words.json (word times via whisper).
Usage: voice.py buildings/<slug> [voice] [speed]"""
import json,sys,os,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
p=sys.argv[1];voice=sys.argv[2] if len(sys.argv)>2 else "am_michael";speed=float(sys.argv[3]) if len(sys.argv)>3 else 1.25
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))
k=Kokoro(f"{R}/factory/assets/tts/kokoro-v1.0.onnx",f"{R}/factory/assets/tts/voices-v1.0.bin")
s=json.load(open(f"{p}/script.json"))["sentences"]
GAP,LEAD,TAIL=0.12,0.0,0.7
out=[np.zeros(int(24000*LEAD),np.float32)];timing=[];t=LEAD
for i,x in enumerate(s):
    a,sr=k.create(x.get("say",x["text"]),voice=voice,speed=speed,lang="en-us")
    e=np.abs(a)>0.01;idx=np.where(e)[0];a=a[max(0,idx[0]-240):idx[-1]+480]
    timing.append({"i":i,"t0":round(t,3),"t1":round(t+len(a)/sr,3),"text":x["text"]})
    out+= [a,np.zeros(int(sr*GAP),np.float32)];t+=len(a)/sr+GAP
out.append(np.zeros(int(24000*TAIL),np.float32))
a=np.concatenate(out);sf.write(f"{p}/vo_raw.wav",a,24000)
subprocess.run(["ffmpeg","-v","error","-y","-i",f"{p}/vo_raw.wav","-af","loudnorm=I=-15:TP=-1.5:LRA=7","-ar","48000",f"{p}/vo.wav"],check=True)
dur=len(a)/24000;json.dump({"duration":round(dur,3),"sentences":timing},open(f"{p}/timing.json","w"),indent=1)
# word timings
from faster_whisper import WhisperModel
m=WhisperModel("small.en",device="cpu",compute_type="int8")
segs,_=m.transcribe(a.astype(np.float32) if sr==16000 else np.interp(np.arange(0,len(a),1.5),np.arange(len(a)),a).astype(np.float32),word_timestamps=True)
words=[{"s":round(w.start,3),"e":round(w.end,3),"w":w.word.strip()} for sg in segs for w in sg.words]
json.dump(words,open(f"{p}/words.json","w"))
nw=sum(len(x["text"].split()) for x in s)
print(f"duration {dur:.1f}s, {nw/ (timing[-1]['t1']-LEAD)*60:.0f} wpm, whisper heard {len(words)} of {nw} words")

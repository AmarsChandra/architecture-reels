"""words.json -> captions.ass (1-3 word chunks, centred, Poppins Bold, pop-in). Usage: captions.py projects/<slug>"""
import json,sys,re
p=sys.argv[1];W0=json.load(open(f"{p}/words.json"))
# Spelling comes from the script, timing from Whisper (fixes misheard names like "Tyne" -> "time").
# Where Whisper wrote digits for spoken numbers ("ninety" -> "90"), keep the digits: they read better.
import difflib
# Whisper splits tokens like "440" ",000", "1" ".2", "90" "-meter": glue fragments back onto the previous word.
M=[]
for w in W0:
    if M and re.match(r"[-.,]\w",w["w"]) and re.search(r"\w$",M[-1]["w"]):
        M[-1]={**M[-1],"e":w["e"],"w":M[-1]["w"]+w["w"]}
    else: M.append(dict(w))
W0=M
norm=lambda s:re.sub(r"[^a-z0-9]","",s.lower())
S=[t for x in json.load(open(f"{p}/script.json"))["sentences"] for t in x["text"].split()]
a=[norm(t) for t in S];b=[norm(w["w"]) for w in W0];W=[]
for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
    if op=="equal": W+=[{"s":W0[j1+k]["s"],"e":W0[j1+k]["e"],"w":S[i1+k]} for k in range(i2-i1)]
    elif op=="replace":
        if any(re.search(r"\d",W0[j]["w"]) for j in range(j1,j2)): W+=W0[j1:j2]
        else:
            t0,t1=W0[j1]["s"],W0[j2-1]["e"];n=i2-i1
            W+=[{"s":t0+(t1-t0)*k/n,"e":t0+(t1-t0)*(k+1)/n,"w":S[i1+k]} for k in range(n)]
    elif op=="delete":
        t=W[-1]["e"] if W else 0.0
        W+=[{"s":t,"e":t+0.05,"w":S[i1+k]} for k in range(i2-i1)]
chunks=[];cur=[]
for i,w in enumerate(W):
    cur.append(w);txt=w["w"]
    brk=len(cur)>=3 or re.search(r"[.,!?;:]$",txt) or (i+1<len(W) and W[i+1]["s"]-w["e"]>0.35)
    if len(cur)==2 and len(" ".join(x["w"] for x in cur))>16: brk=True
    if brk: chunks.append(cur);cur=[]
if cur: chunks.append(cur)
def ts(t):h=int(t//3600);m=int(t%3600//60);s=t%60;return f"{h}:{m:02d}:{s:05.2f}"
clean=lambda s:re.sub(r"(?!(?<=\d)[,.](?=\d))[^\w'’?%≈·\- ]","",s).strip()
ev=[]
for k,c in enumerate(chunks):
    a=c[0]["s"];b=chunks[k+1][0]["s"] if k+1<len(chunks) else c[-1]["e"]+0.3
    b=min(b,c[-1]["e"]+0.45)
    t=clean(" ".join(x["w"] for x in c))
    if not t: continue
    t=t[0].upper()+t[1:]
    ev.append(f"Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\fscx82\\fscy82\\t(0,90,\\fscx100\\fscy100)}}{t}")
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Poppins,50,&H00FFFFFF,&H00FFFFFF,&H70000000,&H64000000,-1,0,0,0,100,100,0.5,0,1,2.4,2.5,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
open(f"{p}/captions.ass","w").write(hdr+"\n".join(ev)+"\n");print(len(ev),"caption chunks")

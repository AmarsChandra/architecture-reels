"""words.json -> captions.ass (1-3 word chunks, centred, Poppins Bold, pop-in). Usage: captions.py buildings/<slug>"""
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
# --- number words -> digits ("five hundred and eight" -> "508"); keeps small lone numbers and ordinals as words ---
_U={w:i for i,w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split())}
_T={w:10*(i+2) for i,w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split())}
_M={"hundred":100,"thousand":1000,"million":1000000}
_ORD=set("first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth thirtieth fortieth fiftieth sixtieth seventieth eightieth ninetieth hundredth thousandth".split())
def _core(t): return re.sub(r"[^a-z\-]","",t.lower())
def _isnum(t): return all(p in _U or p in _T or p in _M for p in _core(t).split("-")) and _core(t)!=""
def _val(toks):
    total=cur=0
    for t in toks:
        for p in _core(t).split("-"):
            if p in _U: cur+=_U[p]
            elif p in _T: cur+=_T[p]
            elif p=="hundred": cur=max(cur,1)*100
            else: total+=max(cur,1)*_M[p]; cur=0
    return total+cur
def numwords(items,get,make):
    """items: list of tokens; get(item)->text; make(first_item,last_item,text)->new item"""
    out=[];i=0
    while i<len(items):
        # "600" "and" "one" -> 601 (Whisper mixing digits and words)
        if re.fullmatch(r"\d+00",get(items[i])) and i+2<len(items) and _core(get(items[i+1]))=="and" and _isnum(get(items[i+2])):
            j=i+2
            while j<len(items) and _isnum(get(items[j])) and not re.search(r"[.,!?;:]$",get(items[j-1])) : j+=1
            v=int(get(items[i]))+_val([get(x) for x in items[i+2:j]]); tail=re.search(r"[^\w]*$",get(items[j-1])).group(0)
            out.append(make(items[i],items[j-1],f"{v:,}"+tail)); i=j; continue
        if _isnum(get(items[i])) and _core(get(items[i])) not in _M:
            j=i+1
            while j<len(items) and not re.search(r"[.,!?;:]$",get(items[j-1])) and (_isnum(get(items[j])) or (_core(get(items[j]))=="and" and j+1<len(items) and _isnum(get(items[j+1])) and _core(get(items[j-1])) in ("hundred","thousand","million"))): j+=1
            while j>i+1 and _core(get(items[j-1]))=="and": j-=1
            seq=items[i:j];v=_val([get(x) for x in seq if _core(get(x))!="and"])
            if j<len(items) and _core(get(seq[-1])) in _M and re.fullmatch(r"\d{1,3}(,\d{3})*[.,!?;:]?",get(items[j])):
                v+=int(re.sub(r"\D","",get(items[j])));seq=items[i:j+1];j+=1   # "one million," + "56,006"
            nxt=_core(get(items[j])) if j<len(items) else ""
            if (len(seq)>1 or v>=10) and nxt not in _ORD and not any(_core(get(x)).split("-")[-1] in _ORD for x in seq):
                tail=re.search(r"[^\w]*$",get(seq[-1])).group(0)
                out.append(make(seq[0],seq[-1],f"{v:,}"+tail));i=j;continue
        out.append(items[i]);i+=1
    return out
W=numwords(W,lambda w:w["w"],lambda a,b,t:{"s":a["s"],"e":b["e"],"w":t})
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

"""Automated QA on videos/<slug>.mp4: duration, black frames, loudness, facts check, contact sheet. Usage: qa.py <slug>"""
import sys,subprocess,os,json,re
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))));slug=sys.argv[1];p=f"{R}/buildings/{slug}";v=f"{R}/videos/{slug}.mp4"
ok=True
def chk(cond,msg):
    global ok;print(("PASS " if cond else "FAIL ")+msg);ok&=bool(cond)
d=float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",v],capture_output=True,text=True).stdout)
chk(55<=d<=92,f"duration {d:.1f}s in 55-92s")
bd=subprocess.run(["ffmpeg","-hide_banner","-i",v,"-vf","blackdetect=d=0.2:pix_th=0.08","-an","-f","null","-"],capture_output=True,text=True).stderr
chk("black_start" not in bd,"no black segments")
lo=subprocess.run(["ffmpeg","-hide_banner","-i",v,"-af","ebur128=peak=true","-vn","-f","null","-"],capture_output=True,text=True).stderr
I=float(re.findall(r"I:\s+(-?[\d.]+) LUFS",lo)[-1]);pk=float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS",lo)[-1])
chk(-17<=I<=-12,f"loudness {I} LUFS in -17..-12");chk(pk<=-1.0,f"true peak {pk} dBFS <= -1")
facts=re.sub(r"(?<=\d),(?=\d{3})","",json.dumps(json.load(open(f"{p}/facts.json"),),ensure_ascii=False))
# glue Whisper fragments ("440" ",000", "20" ".5") back together, then keep decimals: 20.5 stays 20.5, not 205
ws=[];
for w in json.load(open(f"{p}/words.json")):
    t=w["w"]
    if ws and re.match(r"[.,]\d",t) and re.search(r"\d$",ws[-1]): ws[-1]+=t
    else: ws.append(t)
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
ws=numwords(ws,lambda t:t,lambda a,b,t:t)
nums=sorted({re.sub(r"[^\d.]","",t.replace(",","")).strip(".") for t in ws if re.search(r"\d",t)})
missing=[n for n in nums if n not in facts]
chk(not missing,f"every spoken number is in facts.json {nums}"+(f" missing {missing}" if missing else ""))
# retention proxy: on-screen motion (top performers of the reference account: ~5.2 mean, ~2% dead seconds)
import cv2,numpy as np
c=cv2.VideoCapture(v);fps=c.get(5) or 30;prev=None;ph=None;dd=[]
while True:
    ok_,fr=c.read()
    if not ok_:break
    g=cv2.cvtColor(cv2.resize(fr,(128,128)),cv2.COLOR_BGR2GRAY).astype(np.float32)
    hs=cv2.calcHist([cv2.cvtColor(cv2.resize(fr,(96,96)),cv2.COLOR_BGR2HSV)],[0,1],None,[16,16],[0,180,0,256]);cv2.normalize(hs,hs)
    if prev is not None: dd.append(0 if cv2.compareHist(ph,hs,cv2.HISTCMP_BHATTACHARYYA)>0.35 else float(np.mean(np.abs(g-prev))))
    prev=g;ph=hs
dd=np.array(dd);sec=np.array([dd[int(k*fps):int((k+1)*fps)].mean() for k in range(int(len(dd)/fps))])
chk(sec.mean()>=4.0,f"mean motion {sec.mean():.2f} >= 4.0");chk((sec<0.6).mean()<=0.06,f"dead seconds {(sec<0.6).mean()*100:.1f}% <= 6%");chk(sec[:3].mean()>=4.0,f"hook motion (first 3s) {sec[:3].mean():.2f} >= 4.0")
cf=f"{p}/clipped.json"
if os.path.exists(cf):
    secs=sorted({int(x) for x in json.load(open(cf))})
    chk(len(secs)<=3,f"labels clipped at frame edge in {len(secs)} s (<=3)"+(f": {secs}" if secs else ""))
sheet=f"{p}/qa_sheet.jpg"
subprocess.run(["ffmpeg","-v","error","-y","-i",v,"-vf",f"fps={30/d:.4f},scale=300:300,tile=6x5","-frames:v","1",sheet])
print("contact sheet:",sheet);sys.exit(0 if ok else 1)

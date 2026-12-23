"""Automated QA on out/<slug>.mp4: duration, black frames, loudness, facts check, contact sheet. Usage: qa.py <slug>"""
import sys,subprocess,os,json,re
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));slug=sys.argv[1];p=f"{R}/projects/{slug}";v=f"{R}/out/{slug}.mp4"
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

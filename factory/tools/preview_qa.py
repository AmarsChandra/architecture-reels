"""Motion stats for a preview render, overall and per sentence. Usage: preview_qa.py <slug> <preview.mp4>
Targets (from the reference account's top videos): mean >= 4.0 (aim 5), dead seconds <= 6%, first 3 s >= 4.0."""
import cv2,sys,json,os,numpy as np
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))));slug,v=sys.argv[1],sys.argv[2]
c=cv2.VideoCapture(v);fps=c.get(5) or 30;prev=None;ph=None;dd=[]
while True:
    ok,fr=c.read()
    if not ok:break
    g=cv2.cvtColor(cv2.resize(fr,(128,128)),cv2.COLOR_BGR2GRAY).astype(np.float32)
    hs=cv2.calcHist([cv2.cvtColor(cv2.resize(fr,(96,96)),cv2.COLOR_BGR2HSV)],[0,1],None,[16,16],[0,180,0,256]);cv2.normalize(hs,hs)
    if prev is not None: dd.append(0 if cv2.compareHist(ph,hs,cv2.HISTCMP_BHATTACHARYYA)>0.35 else float(np.mean(np.abs(g-prev))))
    prev=g;ph=hs
dd=np.array(dd);sec=np.array([dd[int(k*fps):int((k+1)*fps)].mean() for k in range(int(len(dd)/fps))])
print(f"mean motion {sec.mean():.2f} | dead {100*(sec<0.6).mean():.1f}% | first3s {sec[:3].mean():.2f}  (preview has no captions; final adds ~0.4)")
for x in json.load(open(f"{R}/buildings/{slug}/timing.json"))["sentences"]:
    a,b=int(x["t0"]),max(int(x["t0"])+1,int(x["t1"]));seg=sec[a:b]
    flag="  <-- low" if len(seg) and seg.mean()<2.5 else ""
    print(f"S{x['i']:<2} {x['t0']:5.1f}s motion {seg.mean() if len(seg) else 0:5.2f}  {x['text'][:60]}{flag}")

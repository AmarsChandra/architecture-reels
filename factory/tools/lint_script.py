"""Check a script.json against the format rules. Usage: lint_script.py buildings/<slug>"""
import json,sys,re
p=sys.argv[1];s=json.load(open(f"{p}/script.json"));sent=[x["text"] for x in s["sentences"]]
txt=" ".join(sent).lower();w=len(txt.split());errs=[];warn=[]
if not 220<=w<=320: errs.append(f"word count {w} outside 220-320")
if len(sent[0].split())>20: errs.append("hook longer than 20 words")
prob=len(re.findall(r"\b(trouble is|small problem|but |however|there's a catch|the catch)",txt))
if prob<3: errs.append(f"only {prob} problem beats (need >=3)")
for k in ["now the fun part","grand finale"]:
    if k not in txt: warn.append(f"missing beat '{k}'")
if "gus" not in txt: warn.append("no mascot gag")
if s["slug"].replace("-"," ") not in sent[-1].lower()+sent[-2].lower(): warn.append("reveal should name the building in the last 2 sentences")
for x in s["sentences"]:
    if not x.get("visual"): errs.append(f"no visual for: {x['text'][:40]}")
banned=["being the clever one you are","congratulations","you've just designed","timmy","take it up a notch","to top it all off","no problem for you"]
for b in banned:
    if b in txt: errs.append(f"uses another creator's signature phrase: '{b}'")
print(f"{w} words, {prob} problem beats, ~{w/215*60:.0f}s at 215 wpm")
for e in warn: print("WARN",e)
for e in errs: print("ERROR",e)
sys.exit(1 if errs else 0)

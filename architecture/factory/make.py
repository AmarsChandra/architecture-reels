#!/usr/bin/env python3
"""Run the whole factory for one project folder that already has facts.json, script.json and scene.js.
  python3 factory/make.py habitat-67 [--voice am_michael --speed 1.25 --handle @you] [--from voice|render|audio|assemble]"""
import sys,subprocess,os
R=os.path.dirname(os.path.dirname(os.path.realpath(__file__)));a=sys.argv[1:];slug=a[0];p=f"buildings/{slug}"
opt=lambda k,d:a[a.index("--"+k)+1] if "--"+k in a else d
start=opt("from","lint");stages=["lint","voice","captions","render","audio","assemble","qa"]
env=dict(os.environ,HF_HUB_OFFLINE="1")
cmds={"lint":["python3","-I","factory/tools/lint_script.py",p],
 "voice":["python3","-I","factory/tools/voice.py",p,opt("voice","am_michael"),opt("speed","1.25")],
 "captions":["python3","-I","factory/tools/captions.py",p],
 "render":["node","factory/tools/render.js",slug],
 "audio":["python3","-I","factory/tools/audio.py",p],
 "assemble":["python3","-I","factory/tools/assemble.py",slug]+(["--handle",opt("handle","")] if "--handle" in a else []),
 "qa":["python3","-I","factory/tools/qa.py",slug]}
for s in stages[stages.index(start):]:
    print(f"== {s}",flush=True);subprocess.run(cmds[s],cwd=R,env=env,check=True)

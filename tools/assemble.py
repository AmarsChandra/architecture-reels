"""Mux video + mix + burned captions (+ optional watermark) -> out/<slug>.mp4. Usage: assemble.py <slug> [--handle @name]"""
import sys,subprocess,os,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));slug=sys.argv[1];p=f"{R}/projects/{slug}"
handle=sys.argv[sys.argv.index("--handle")+1] if "--handle" in sys.argv else None
vf=f"ass={p}/captions.ass:fontsdir={R}/assets/fonts"
if handle: vf+=f",drawtext=fontfile={R}/assets/fonts/Poppins-Bold.ttf:text='{handle}':x=24:y=h-52:fontsize=28:fontcolor=white@0.6:shadowcolor=black@0.35:shadowx=1:shadowy=1"
os.makedirs(f"{R}/out",exist_ok=True);out=f"{R}/out/{slug}.mp4"
subprocess.run(["ffmpeg","-v","error","-y","-i",f"{p}/video.mp4","-i",f"{p}/mix.wav","-vf",vf,"-c:v","libx264","-preset","slow","-crf","19","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart","-shortest",out],check=True)
s=json.load(open(f"{p}/script.json"))
tags="#architecture #design #3danimation #engineering #learnontiktok"
open(f"{R}/out/{slug}.post.txt","w").write(f"{s['title']} {tags}\n")
print("wrote",out)

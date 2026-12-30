"""Mux video + mix + burned captions (+ optional watermark) -> videos/<slug>.mp4. Usage: assemble.py <slug> [--handle @name]"""
import sys,subprocess,os,json
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))));slug=sys.argv[1];p=f"{R}/buildings/{slug}"
handle=sys.argv[sys.argv.index("--handle")+1] if "--handle" in sys.argv else None
vf=f"ass={p}/captions.ass:fontsdir={R}/factory/assets/fonts"
if handle: vf+=f",drawtext=fontfile={R}/factory/assets/fonts/Poppins-Bold.ttf:text='{handle}':x=24:y=h-52:fontsize=28:fontcolor=white@0.6:shadowcolor=black@0.35:shadowx=1:shadowy=1"
os.makedirs(f"{R}/videos",exist_ok=True);out=f"{R}/videos/{slug}.mp4";tmp=f"{R}/videos/.{slug}.tmp.mp4"
# Never replace a good video with a broken one: the rendered video must cover the voiceover before we touch out/.
dur=lambda f:float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout.strip() or 0)
need=json.load(open(f"{p}/timing.json"))["duration"]
if dur(f"{p}/video.mp4")<need-1: sys.exit(f"video.mp4 is {dur(f'{p}/video.mp4'):.1f}s but the voiceover is {need:.1f}s: re-run --from render")
subprocess.run(["ffmpeg","-v","error","-y","-i",f"{p}/video.mp4","-i",f"{p}/mix.wav","-vf",vf,"-c:v","libx264","-preset","slow","-crf","19","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart","-shortest",tmp],check=True)
if dur(tmp)<need-1: os.remove(tmp); sys.exit("assembled video came out short; out/ left untouched")
# GitHub refuses files over 100 MB: re-encode busy scenes at a higher CRF until the file fits.
for crf in ("23","26","29"):
    if os.path.getsize(tmp)<=90_000_000: break
    t2=tmp+".small.mp4"
    subprocess.run(["ffmpeg","-v","error","-y","-i",tmp,"-c:v","libx264","-preset","slow","-crf",crf,"-pix_fmt","yuv420p","-c:a","copy","-movflags","+faststart",t2],check=True)
    os.replace(t2,tmp)
os.replace(tmp,out)
s=json.load(open(f"{p}/script.json"))
tags="#architecture #design #3danimation #engineering #learnontiktok"
open(f"{R}/videos/{slug}.caption.txt","w").write(f"{s['title']} {tags}\n")
print("wrote",out)

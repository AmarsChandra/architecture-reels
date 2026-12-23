"""Serial final-render queue. Append lines '<slug> <from-stage>' to queue.txt; this processes them one at a time.
To re-run a job that already ran, append a tag so the line is new: 'slug render #2'.
Usage: render_queue.py  (exits after 90 idle minutes). Log: queue.log, finished slugs: queue.done"""
import subprocess,time,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));Q=f"{R}/queue.txt";DONE=f"{R}/queue.done";LOG=f"{R}/queue.log"
idle=0
while idle<5400:
    done=set(open(DONE).read().split("\n")) if os.path.exists(DONE) else set()
    todo=[l.strip() for l in (open(Q).read().split("\n") if os.path.exists(Q) else []) if l.strip() and l.strip() not in done]
    if not todo: time.sleep(20);idle+=20;continue
    idle=0;job=todo[0];slug,stage=(job.split()+["render"])[:2]
    with open(LOG,"a") as log:
        log.write(f"\n=== {time.strftime('%H:%M:%S')} start {job}\n");log.flush()
        r=subprocess.run(["python3","make.py",slug,"--from",stage],cwd=R,stdout=log,stderr=subprocess.STDOUT)
        log.write(f"=== {time.strftime('%H:%M:%S')} end {job} exit={r.returncode}\n")
    open(DONE,"a").write(job+"\n")

"""Final-render queue. Append lines '<slug> <from-stage>' to queue.txt; each worker takes the next unclaimed job.
Run several workers to render in parallel (one render uses ~1.2 cores, so about cores-1 workers):
    for i in 1 2 3; do setsid nohup python3 factory/tools/render_queue.py > /dev/null 2>&1 & done
Workers claim a job by creating a lock file in queue.locks/, so they never take the same one.
To re-run a job that already ran, append a tag so the line is new: 'slug render #2'.
Each worker exits after 90 idle minutes. Log: queue.log, finished jobs: queue.done"""
import subprocess, time, os, hashlib
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))
Q, DONE, LOG, LOCKS = (f"{R}/{n}" for n in ("queue.txt", "queue.done", "queue.log", "queue.locks"))
os.makedirs(LOCKS, exist_ok=True)

def claim(job):
    try:
        fd = os.open(f"{LOCKS}/{hashlib.md5(job.encode()).hexdigest()}", os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(fd, f"{os.getpid()} {job}\n".encode()); os.close(fd); return True
    except FileExistsError:
        return False

idle = 0
while idle < 5400:
    done = set(open(DONE).read().split("\n")) if os.path.exists(DONE) else set()
    lines = open(Q).read().split("\n") if os.path.exists(Q) else []
    job = next((l.strip() for l in lines if l.strip() and l.strip() not in done and claim(l.strip())), None)
    if not job: time.sleep(20); idle += 20; continue
    idle = 0; slug, stage = (job.split() + ["render"])[:2]
    out = f"{R}/buildings/{slug}/make.log"
    with open(LOG, "a") as log: log.write(f"=== {time.strftime('%H:%M:%S')} start {job} (pid {os.getpid()}, log {out})\n")
    with open(out, "w") as f:
        r = subprocess.run(["python3", "factory/make.py", slug, "--from", stage], cwd=R, stdout=f, stderr=subprocess.STDOUT)
    qa = [l for l in open(out).read().split("\n") if l.startswith(("PASS", "FAIL"))]
    with open(LOG, "a") as log:
        log.write("\n".join(f"  [{slug}] {l}" for l in qa) + "\n" if qa else "")
        log.write(f"=== {time.strftime('%H:%M:%S')} end {job} exit={r.returncode}\n")
    open(DONE, "a").write(job + "\n")

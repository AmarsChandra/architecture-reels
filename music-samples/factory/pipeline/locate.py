"""At a fixed varispeed r, map every 2s window of the sample to its best spot in the song.
usage: python locate.py sample.wav song.wav r"""
import sys, numpy as np, librosa
sys.path.insert(0, __file__.rsplit('/',1)[0]); from match import feat, SR, HOP
ys,_=librosa.load(sys.argv[1],sr=SR); yg,_=librosa.load(sys.argv[2],sr=SR); r=float(sys.argv[3])
Fs=feat(librosa.resample(ys,orig_sr=SR,target_sr=SR/r,res_type="soxr_hq")); Fg=feat(yg)
win=int(2.0*SR/HOP); L=Fg.shape[1]; n=L-win
for s0 in range(0,Fs.shape[1]-win,win//2):
    D=Fs[:,s0:s0+win].T@Fg; sc=np.zeros(n)
    for k in range(win): sc+=D[k,k:k+n]
    sc/=win; top=[]
    for g in np.argsort(sc)[::-1]:
        if all(abs(g-t)>win for t in top): top.append(g)
        if len(top)==3: break
    print(f"sample {s0*HOP/SR*r:5.1f}s ->", "  ".join(f"{g*HOP/SR:6.1f}s({sc[g]:.2f})" for g in top))

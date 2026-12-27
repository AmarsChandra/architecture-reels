"""Fine alignment of a varispeed sample segment inside a song (by CQT-spectrogram correlation).
usage: align.py sample_stem.wav s0 s1 song_stem.wav g_guess r_min r_max"""
import sys, numpy as np, librosa
SR=22050; HOP=128
def spec(y):
    C=np.abs(librosa.cqt(y,sr=SR,hop_length=HOP,fmin=librosa.note_to_hz('C3'),n_bins=60))
    C=np.log1p(10*C); C-=C.mean(1,keepdims=True); return C
a=sys.argv; s0,s1,g=float(a[2]),float(a[3]),float(a[5]); rmin,rmax=float(a[6]),float(a[7])
ys,_=librosa.load(a[1],sr=SR,offset=s0,duration=s1-s0)
yg,_=librosa.load(a[4],sr=SR,offset=g-3,duration=(s1-s0)/rmin+6)
G=spec(yg); best=(-9,0,0)
for r in np.arange(rmin,rmax+1e-9,0.0025):
    S=spec(librosa.resample(ys,orig_sr=SR,target_sr=SR/r,res_type="soxr_hq")); n=S.shape[1]
    sc=[(S*G[:,k:k+n]).sum()/ (np.linalg.norm(S)*np.linalg.norm(G[:,k:k+n])+1e-9) for k in range(G.shape[1]-n)]
    k=int(np.argmax(sc))
    if sc[k]>best[0]: best=(sc[k],r,g-3+k*HOP/SR)
    print(f"r={r:.4f} score={sc[k]:.3f} start={g-3+k*HOP/SR:.3f}",flush=True)
print("BEST score=%.3f r=%.4f song_start=%.3f"%best)

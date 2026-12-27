"""2-D scan of (speed, pitch) for how a sample was processed, over short windows of a song region.
usage: scan.py sample.wav song.wav t0 t1 [win_s]
Prints the best (speed, pitch) over short windows of the song region; pitch is measured independently of speed."""
import sys, numpy as np, librosa
SR=22050; HOP=256; BPO=36; NB=BPO*5; FMIN=librosa.note_to_hz('C2')
def cqt(y):
    C=np.abs(librosa.cqt(y,sr=SR,hop_length=HOP,n_bins=NB,bins_per_octave=BPO,fmin=FMIN)); return np.log1p(30*C/(C.max()+1e-9))
def prep(C):
    e=C.sum(0); loud=e>np.percentile(e,95)*0.15; X=C-C.mean(0,keepdims=True); X/=np.linalg.norm(X,axis=0,keepdims=True)+1e-9; X[:,~loud]=0; return X
def transform(C,speed,p):
    n=C.shape[1]; m=int(round(n/speed)); idx=np.linspace(0,n-1,m); i0=np.floor(idx).astype(int); i1=np.minimum(i0+1,n-1); f=idx-i0
    T=C[:,i0]*(1-f)+C[:,i1]*f; k=int(round(p*BPO/12)); out=np.zeros_like(T)
    if k>=0: out[k:]=T[:NB-k]
    else: out[:k]=T[-k:]
    return out
def slide(P,S):
    w=P.shape[1]; D=P.T@S; n=S.shape[1]-w; sc=np.zeros(n)
    for k in range(w): sc+=D[k,k:k+n]
    return sc/w
if __name__ == "__main__":
    ys=librosa.load(sys.argv[1],sr=SR)[0]; yg=librosa.load(sys.argv[2],sr=SR)[0]
    t0,t1=float(sys.argv[3]),float(sys.argv[4]); W=float(sys.argv[5]) if len(sys.argv)>5 else 1.0
    Cs=cqt(ys); Xg=prep(cqt(yg)); fr=lambda t:int(t*SR/HOP)
    wins=[(fr(t),fr(t+W)) for t in np.arange(t0,t1-W+1e-6,W/2)]
    speeds=np.round(np.arange(1.00,1.51,0.02),3); pitches=np.round(np.arange(-1,8.01,1/3),2)
    M=np.zeros((len(speeds),len(pitches)))
    for i,s in enumerate(speeds):
        for j,p in enumerate(pitches):
            Xs=prep(transform(Cs,s,p)); v=sorted(slide(Xg[:,a:b],Xs).max() for a,b in wins); M[i,j]=np.mean(v[len(v)//3:])
    np.save(sys.argv[2]+'.scan.npy',M)
    i,j=np.unravel_index(M.argmax(),M.shape); print(f"BEST speed {speeds[i]} pitch {pitches[j]:+.2f}  score {M[i,j]:.3f}   linked would be {12*np.log2(speeds[i]):+.2f}")
    print("median", round(float(np.median(M)),3))
    print("best pitch per speed:"); [print(f"  {s:.2f}: pitch {pitches[M[k].argmax()]:+.2f}  {M[k].max():.3f}") for k,s in enumerate(speeds)]

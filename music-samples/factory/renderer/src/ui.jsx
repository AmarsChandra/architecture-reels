import React from 'react';
import {AbsoluteFill, Img, staticFile, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';

export const {fontFamily: SANS} = loadInter('normal', {weights: ['400', '500', '600', '700', '800', '900']});
export const {fontFamily: MONO} = loadMono('normal', {weights: ['500', '700']});

export const T = {
  bg: '#08111c', panel: 'rgba(22,32,46,0.82)', line: '#223047', dim: '#2a3648',
  text: '#f2f5f8', grey: '#8f9bb0', faint: '#4a576b',
  a1: '#ffb23f',   // amber: captions, played waveform
  a2: '#ff6b8b',   // coral: hook accents
  hi: '#ff3b5c',   // lyric highlight
  sticker: '#ff3b3b',
  lanes: ['#ffb23f', '#7aa2ff', '#ff6b8b'],
};
export const W = 1080, H = 1920, PAD = 64, CW = W - PAD * 2;

export const useAnim = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (delaySec = 0, cfg = {damping: 200}) => spring({frame: frame - delaySec * fps, fps, config: cfg});
  const fadeUp = (delaySec = 0, dist = 24) => {
    const p = sp(delaySec);
    return {opacity: p, transform: `translateY(${(1 - p) * dist}px)`};
  };
  return {frame, fps, t: frame / fps, sp, fadeUp};
};

export const Glow = ({cover}) => (
  <AbsoluteFill style={{background: T.bg, overflow: 'hidden'}}>
    {cover && <Img src={staticFile(cover.replace('img/', 'img/glow/'))} style={{position: 'absolute', left: -200, top: 250, width: 1480, height: 1100,
      objectFit: 'cover', opacity: 0.32}} />}
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(8,17,28,0.65) 0%, rgba(8,17,28,0.2) 40%, rgba(8,17,28,0.85) 80%, #08111c 100%)'}} />
  </AbsoluteFill>
);

export const Chrome = ({nScenes, idx, progress, chapter, brand, footerRight}) => (
  <AbsoluteFill>
    <div style={{position: 'absolute', top: 170, left: PAD, width: CW, display: 'flex', gap: 8}}>
      {Array.from({length: nScenes}).map((_, i) => (
        <div key={i} style={{flex: 1, height: 6, borderRadius: 3, background: T.dim, overflow: 'hidden'}}>
          <div style={{height: '100%', background: T.a1, width: `${i < idx ? 100 : i === idx ? progress * 100 : 0}%`}} />
        </div>
      ))}
    </div>
    <div style={{position: 'absolute', top: 196, left: PAD, width: CW, display: 'flex', justifyContent: 'space-between',
      fontFamily: MONO, fontSize: 20, letterSpacing: 2, color: T.grey, fontWeight: 500}}>
      <span>{brand}</span><span style={{color: T.a1}}>{chapter}</span>
    </div>
    <div style={{position: 'absolute', top: 1490, left: PAD, width: CW, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: T.faint, fontWeight: 500, borderTop: `1px solid ${T.line}`, paddingTop: 18}}>
      <span style={{display: 'flex', alignItems: 'center', gap: 12}}>
        <span style={{width: 26, height: 26, borderRadius: 13, border: `2px solid ${T.a1}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center'}}>
          <span style={{width: 8, height: 8, borderRadius: 4, background: T.a1}} /></span>
        {brand}
      </span>
      <span>{footerRight}</span>
    </div>
  </AbsoluteFill>
);

export const Title = ({title, sub, right, top = 250, size = 76}) => {
  const {fadeUp} = useAnim();
  return (
    <div style={{position: 'absolute', top, left: PAD, width: CW, ...fadeUp(0, 16)}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: size, color: T.text, letterSpacing: -1.5, lineHeight: 1.05}}>{title}</div>
        {right && <div style={{fontFamily: MONO, fontSize: 22, color: T.a1, fontWeight: 700}}>{right}</div>}
      </div>
      {sub && <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 32, color: T.grey, marginTop: 8}}>{sub}</div>}
    </div>
  );
};

export const TrackTitle = ({track, top = 250}) => {
  const {fadeUp} = useAnim();
  return (
    <div style={{position: 'absolute', top, left: PAD, width: CW, ...fadeUp(0, 16)}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 76, color: T.text, letterSpacing: -1.5}}>{track.title}</div>
        <div style={{fontFamily: MONO, fontSize: 22, color: T.a1, fontWeight: 700}}>{track.bpm}</div>
      </div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 34, color: T.text, marginTop: 4}}>{track.artist}</div>
      <div style={{fontFamily: MONO, fontSize: 22, color: T.grey, marginTop: 6, letterSpacing: 1}}>{track.meta}</div>
    </div>
  );
};

export const Caption = ({title, body, top = 1040, delay = 0.25, color = T.a1}) => {
  const {fadeUp} = useAnim();
  return (
    <div style={{position: 'absolute', top, left: PAD, width: CW - 60}}>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 50, color, letterSpacing: -0.8, ...fadeUp(delay)}}>{title}</div>
      {body && <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 32, color: T.grey, lineHeight: 1.35, marginTop: 12, ...fadeUp(delay + 0.15)}}>{body}</div>}
    </div>
  );
};

export const Waveform = ({peaks, progress = 0, width = CW, height = 110, color = T.a1, idle = '#3a475c', gap = 2, playhead = false, active = true}) => {
  const n = peaks.length, bw = width / n - gap;
  return (
    <div style={{position: 'relative', width, height, display: 'flex', alignItems: 'center', gap}}>
      {peaks.map((p, i) => {
        const played = i / n <= progress;
        return <div key={i} style={{width: bw, height: Math.max(3, Math.pow(p, 0.8) * height), borderRadius: bw / 2,
          background: played && active ? color : idle, opacity: active ? 1 : 0.55}} />;
      })}
      {playhead && <div style={{position: 'absolute', left: progress * width, top: -8, bottom: -8, width: 3, background: '#fff', borderRadius: 2, boxShadow: '0 0 12px rgba(255,255,255,0.6)'}} />}
    </div>
  );
};

export const WaveBlock = ({peaks, progress, label, range, top = 1270}) => (
  <div style={{position: 'absolute', top, left: PAD, width: CW}}>
    <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 20, color: T.grey, letterSpacing: 2, marginBottom: 14}}>
      <span style={{color: T.a1}}>{label}</span><span>{range}</span>
    </div>
    <Waveform peaks={peaks} progress={progress} height={120} />
  </div>
);

export const Vinyl = ({size, cover, angle}) => (
  <div style={{width: size, height: size, borderRadius: '50%', position: 'relative', transform: `rotate(${angle}deg)`,
    background: `repeating-radial-gradient(circle at 50% 50%, #0b0b0d 0px, #0b0b0d 3px, #1b1c20 4px, #0b0b0d 5px)`,
    boxShadow: '0 20px 60px rgba(0,0,0,0.6), inset 0 0 0 2px #000'}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 30deg, rgba(255,255,255,0.0), rgba(255,255,255,0.10), rgba(255,255,255,0.0) 25%, rgba(255,255,255,0.0) 50%, rgba(255,255,255,0.08) 62%, rgba(255,255,255,0) 75%)'}} />
    <Img src={staticFile(cover)} style={{position: 'absolute', left: size * 0.33, top: size * 0.33, width: size * 0.34, height: size * 0.34, borderRadius: '50%', objectFit: 'cover'}} />
    <div style={{position: 'absolute', left: size / 2 - 7, top: size / 2 - 7, width: 14, height: 14, borderRadius: 7, background: T.bg}} />
  </div>
);

export const CoverVinyl = ({cover, top = 470, size = 540, slide = 250}) => {
  const {sp, frame} = useAnim();
  const out = sp(0.15, {damping: 18, mass: 0.9});
  return (
    <div style={{position: 'absolute', top, left: PAD, width: CW, height: size}}>
      <div style={{position: 'absolute', left: out * slide + 20, top: 10}}>
        <Vinyl size={size - 20} cover={cover} angle={frame * 4.5} />
      </div>
      <Img src={staticFile(cover)} style={{position: 'absolute', left: 0, top: 0, width: size, height: size, objectFit: 'cover',
        borderRadius: 10, boxShadow: '0 24px 60px rgba(0,0,0,0.55)'}} />
    </div>
  );
};

export const Sticker = ({lines, x, y, delay = 0.6}) => {
  const {sp} = useAnim();
  const p = sp(delay, {damping: 9, stiffness: 160});
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 210, height: 210, borderRadius: '50%', background: T.sticker,
      transform: `scale(${p}) rotate(${(1 - p) * -40 + 12}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      boxShadow: '0 12px 36px rgba(255,59,59,0.45)', border: '4px solid rgba(255,255,255,0.9)'}}>
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 68, color: '#fff', lineHeight: 1}}>{lines[0]}</div>
      <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 22, color: '#fff', letterSpacing: 3, marginTop: 4}}>{lines[1]}</div>
    </div>
  );
};

export const Chip = ({children, i, delay = 0}) => {
  const {fadeUp} = useAnim();
  return <span style={{display: 'inline-block', fontFamily: MONO, fontSize: 24, fontWeight: 500, color: T.a1, border: `2px solid ${T.a1}55`,
    background: 'rgba(255,178,63,0.08)', borderRadius: 30, padding: '10px 22px', margin: 8, ...fadeUp(delay + i * 0.12, 12)}}>{children}</span>;
};

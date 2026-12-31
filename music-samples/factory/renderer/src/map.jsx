// "Map" template: the Forensic layout in the music-map look (light grey, Arvo slab serif, white label boxes,
// gold-bordered covers, a little globe instead of the vinyl). Same scene JSON as Forensic.
// "Forensic" template: in-depth breakdowns. Two stacked waveform panels (source vs processed / record vs song),
// region boxes on whole-record minimaps, exact numbers (speed, pitch, if-linked), glide sliders, crossfader.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, spring, interpolate} from 'remotion';
import {loadFont as loadArvo} from '@remotion/google-fonts/Arvo';
const {fontFamily: ARVO} = loadArvo('normal', {weights: ['400', '700']});
const SERIF = ARVO, SANS = ARVO, MONO = ARVO;

// warm paper palette, flat colours only (no glows, no blends)
const BG = '#EEEEEE', INK = '#111111', SOFT = '#8A8A8A', DIM = '#D2D2D2', PAPER = '#FFFFFF';
const GOLD = '#E9B93A', OCEAN = '#86C3DF', GRASS = '#56803F', RED = '#E2573B';
const BOX = {background: PAPER, border: `2px solid ${INK}`, borderRadius: 10};
const X = 64, CW = 1080 - 2 * X;
// spacing scale: S = label -> its content, GAP = between blocks. Everything stacks with these two values.
const S = 16, GAP = 64, WAVE_H = 150, LABEL_H = 36, TOP = 196, FOOTER = 1450;
const fmt = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r.toFixed(2).padStart(5, '0')}`; };
const lerpKeys = (keys, t) => {           // [[t,v],...] -> v(t)
  if (!keys) return 0; if (typeof keys === 'number') return keys;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return interpolate(t, [keys[i - 1][0], keys[i][0]], [keys[i - 1][1], keys[i][1]]);
  return keys[keys.length - 1][1];
};
const tl = (ep) => { let f = 0; return ep.scenes.map(s => { const from = f, n = Math.round(s.dur * ep.fps); f += n; return {s, from, n}; }); };

const Wave = ({peaks, progress, color, height, playhead = true, dimAfter = true, regions = [], len = 1, boxColor}) => {
  const n = peaks.length, bw = CW / n;
  return (
    <div style={{position: 'relative', width: CW, height}}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center'}}>
        {peaks.map((v, i) => <div key={i} style={{width: Math.max(1, bw - 1.5), marginRight: 1.5, height: Math.max(3, Math.pow(v, 0.75) * height * 0.92), borderRadius: 1,
          background: color, opacity: dimAfter && i / n > progress ? 0.28 : 0.95}} />)}
      </div>
      {regions.map((r, i) => (
        <div key={i} style={{position: 'absolute', left: (r.a / len) * CW, width: Math.max(6, ((r.b - r.a) / len) * CW), top: -6, bottom: -6,
          border: `${r.strong ? 4 : 2}px solid ${boxColor}`, borderRadius: 8, background: r.strong ? `${boxColor}22` : 'transparent', opacity: r.strong ? 1 : 0.55}}>
          {r.label && <div style={{position: 'absolute', top: '100%', marginTop: 12, ...(r.a / len > 0.55 ? {right: 0} : {left: 0}), whiteSpace: 'nowrap', fontFamily: MONO, fontSize: 21, color: r.strong ? boxColor : SOFT}}>{r.label}</div>}
        </div>
      ))}
      {playhead && <div style={{position: 'absolute', left: progress * CW - 1.5, top: -10, bottom: -10, width: 3, background: INK}} />}
    </div>
  );
};

const Panel = ({p, t, dur, peaks, colors}) => {
  const c = colors[p.color];
  const pk = peaks[p.peaks]?.peaks ?? new Array(160).fill(0.3);
  const progress = p.play ? Math.min(1, (p.play.t0 + t * (p.play.rate ?? 1)) / (p.len ?? dur)) : Math.min(1, t / dur);
  return (
    <div style={{width: CW, paddingBottom: (p.regions ?? []).some(r => r.label) ? LABEL_H : 0}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: S}}>
        <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 26, color: c, letterSpacing: 1, textTransform: 'uppercase'}}>{p.label}<span style={{color: SOFT}}>  /  </span>{p.tag}</span>
        <span style={{fontFamily: MONO, fontSize: 24, color: SOFT}}>{p.range}</span>
      </div>
      <Wave peaks={pk} progress={progress} color={c} height={WAVE_H} regions={p.regions ?? []} len={p.len ?? dur} boxColor={colors[p.boxColor ?? p.color]} playhead={p.playhead !== false} />
    </div>
  );
};

const Sliders = ({sl, t, color}) => (
  <div style={{width: CW}}>
    {sl.rows.map(([name, a, b, unit, dec], i) => {
      const v = interpolate(t, [0.3, 0.3 + sl.ramp], [a, b], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      const lo = Math.min(a, b), hi = Math.max(a, b), pos = (v - lo) / (hi - lo || 1);
      const fill = a > b ? 1 - pos : pos;
      return (
        <div key={name} style={{marginBottom: 26}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 22, color: SOFT}}>
            <span>{name}</span><span style={{fontFamily: SERIF, fontSize: 52, color: INK}}>{(v > 0 && unit.includes('st') ? '+' : '') + v.toFixed(dec)}{unit}</span>
          </div>
          <div style={{position: 'relative', height: 6, background: DIM, borderRadius: 3, marginTop: 8}}>
            <div style={{position: 'absolute', left: 0, width: `${(a > b ? pos : pos) * 100}%`, height: 6, background: color, borderRadius: 3}} />
            <div style={{position: 'absolute', left: `calc(${pos * 100}% - 11px)`, top: -8, width: 22, height: 22, borderRadius: 11, background: color}} />
          </div>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 18, color: SOFT, marginTop: 8}}>
            <span>{lo.toFixed(dec)}{unit}</span><span>{hi.toFixed(dec)}{unit}</span>
          </div>
        </div>
      );
    })}
  </div>
);

const Stats = ({stats, local, fps}) => (
  <div style={{width: CW, display: 'grid', gridTemplateColumns: `repeat(${stats.length}, 1fr)`}}>
    {stats.map(([k, v, hl], i) => {
      const p = spring({frame: local - 8 - i * 5, fps, config: {damping: 200}});
      return (
        <div key={k} style={{opacity: p, transform: `translateY(${(1 - p) * 12}px)`}}>
          <div style={{fontFamily: SANS, fontSize: 26, color: SOFT}}>{k.charAt(0) + k.slice(1).toLowerCase()}</div>
          <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 64, lineHeight: 1, color: hl ?? INK, marginTop: S}}>{v}</div>
        </div>
      );
    })}
  </div>
);

const Globe = ({size, angle}) => (    // spinning map globe: a pixel world texture scrolling behind a round mask
  <div style={{width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: `2px solid ${INK}`, background: OCEAN,
    backgroundImage: `url(${staticFile('img/globe.png')})`, backgroundSize: `${size * 2}px ${size}px`, backgroundRepeat: 'repeat-x',
    backgroundPositionX: `${-(angle / 360) * size * 2}px`, imageRendering: 'pixelated'}} />
);

const Record = ({size, angle, cover}) => {   // flat vinyl: ink disc, groove rings, cover as the centre label, spinning at 33 1/3 rpm
  const rings = [0.94, 0.86, 0.78, 0.70, 0.62, 0.54];
  return (
    <div style={{position: 'relative', width: size, height: size, borderRadius: '50%', background: INK, border: `2px solid ${INK}`, transform: `rotate(${angle}deg)`}}>
      {rings.map((r) => <div key={r} style={{position: 'absolute', left: size * (1 - r) / 2, top: size * (1 - r) / 2, width: size * r, height: size * r,
        borderRadius: '50%', border: `${Math.max(1, size / 320)}px solid #3A3A3A`, boxSizing: 'border-box'}} />)}
      <Img src={staticFile(cover)} style={{position: 'absolute', left: size * 0.31, top: size * 0.31, width: size * 0.38, height: size * 0.38,
        borderRadius: '50%', objectFit: 'cover', border: `${Math.max(2, size / 140)}px solid ${GOLD}`, boxSizing: 'border-box'}} />
      <div style={{position: 'absolute', left: size * 0.485, top: size * 0.485, width: size * 0.03, height: size * 0.03, borderRadius: '50%', background: BG}} />
    </div>
  );
};
const RPM = 200;   // degrees per second (33 1/3 rpm)

const Card = ({s, ep, t, local, fps, peaks, colors, frame}) => {
  const tr = ep.tracks[s.track], c = colors[s.track];
  const p = spring({frame: local, fps, config: {damping: 18}});
  const out = spring({frame: local - 6, fps, config: {damping: 16}});
  const pk = peaks[s.audio]?.peaks ?? new Array(160).fill(0.3);
  return (<>
    <div style={{width: CW, opacity: p}}>
      <div style={{...BOX, display: 'inline-block', padding: '22px 34px', textAlign: 'center'}}>
        <div style={{fontFamily: SERIF, fontSize: tr.title.length > 18 ? 62 : 84, lineHeight: 1.05, color: c}}>{tr.title}</div>
        <div style={{fontFamily: SANS, fontSize: 44, lineHeight: 1.2, color: SOFT, marginTop: 6}}>by <span style={{fontWeight: 700, color: INK}}>{tr.artist}</span></div>
        <div style={{fontFamily: SANS, fontSize: 44, lineHeight: 1.2, color: SOFT}}>Year <span style={{fontWeight: 700, color: INK}}>{String(tr.meta).split(' · ')[0]}</span></div>
      </div>
    </div>
    <div style={{position: 'relative', width: CW, height: 520}}>
      <div style={{position: 'absolute', left: 60 + out * 360, top: 20}}><Record size={480} angle={frame * RPM / fps} cover={tr.cover} /></div>
      <Img src={staticFile(tr.cover)} style={{position: 'absolute', left: 0, top: 0, width: 520, height: 520, objectFit: 'cover', boxSizing: 'border-box',
        border: `5px solid ${GOLD}`, transform: `translateX(${(1 - p) * -40}px)`, opacity: p}} />
    </div>
    <Wave peaks={pk} progress={Math.min(1, t / s.dur)} color={c} height={WAVE_H} />
  </>);
};

export const OUTRO_S = 4;   // outro: highlighted lines, big spinning record, wordmark
const Outro = ({local, fps, cover}) => {
  const g = spring({frame: local, fps, config: {damping: 14}});
  const l1 = spring({frame: local - 6, fps, config: {damping: 200}}), l2 = spring({frame: local - 12, fps, config: {damping: 200}});
  const w = spring({frame: local - 20, fps, config: {damping: 200}});
  const line = (txt, p) => <div style={{opacity: p, transform: `translateY(${(1 - p) * 14}px)`}}>
    <span style={{background: PAPER, padding: '4px 12px', fontFamily: ARVO, fontSize: 52, lineHeight: 1.65, color: INK}}>{txt}</span></div>;
  return (
    <AbsoluteFill style={{background: BG, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 72, paddingBottom: 140}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
        {line('Find the songs behind your songs', l1)}{line('Follow for more!', l2)}
      </div>
      <div style={{transform: `scale(${0.6 + 0.4 * g})`, opacity: Math.min(1, g * 1.5)}}>
        <Record size={620} angle={local * RPM / fps} cover={cover} /></div>
      <div style={{fontFamily: ARVO, fontWeight: 700, fontSize: 72, lineHeight: 1, color: SOFT, opacity: w}}>Sample Surgeon</div>
    </AbsoluteFill>
  );
};

export const MapEpisode = ({ep, peaks}) => {
  const frame = useCurrentFrame(), fps = ep.fps, T = tl(ep);
  const end = T.length ? T[T.length - 1].from + T[T.length - 1].n : 0;
  const outroAudio = <Sequence from={end} durationInFrames={OUTRO_S * fps}><Audio src={staticFile('clips/sample_src.wav')}
    volume={(f) => interpolate(f, [0, OUTRO_S * fps], [1, 0], {extrapolateRight: 'clamp'})} /></Sequence>;
  if (frame >= end) return <><Outro local={frame - end} fps={fps} cover={ep.tracks.song.cover} />{outroAudio}</>;
  let i = T.findIndex(x => frame >= x.from && frame < x.from + x.n); if (i < 0) i = T.length - 1;
  const {s, from} = T[i], local = frame - from, t = local / fps;
  const colors = {sample: GRASS, song: RED};
  const theme = colors[s.theme ?? s.track ?? 'sample'];
  const fade = spring({frame: local, fps, config: {damping: 200}, durationInFrames: 10});
  const fader = lerpKeys(s.fader ?? (s.theme === 'song' || s.track === 'song' ? 1 : 0), t);
  return (
    <AbsoluteFill style={{background: BG}}>
      <div style={{position: 'absolute', top: TOP, left: X, width: CW, display: 'flex', flexDirection: 'column', gap: GAP}}>
        {/* header: step + counter, progress rule */}
        <div>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 24, lineHeight: 1, color: SOFT, letterSpacing: 2}}>
            <span>{s.step}</span><span>{String(i + 1).padStart(2, '0')} / {String(T.length).padStart(2, '0')}</span>
          </div>
          <div style={{marginTop: S, width: CW, height: 2, background: DIM}}>
            <div style={{width: `${((i + t / s.dur) / T.length) * 100}%`, height: 2, background: theme}} /></div>
        </div>
        {s.type === 'card' ? <Card s={s} ep={ep} t={t} local={local} fps={fps} peaks={peaks} colors={colors} frame={frame} /> : (<>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: GAP, opacity: fade}}>
            <div style={{...BOX, padding: '18px 30px', fontFamily: SERIF, fontSize: 84, lineHeight: 1.05, color: theme}}>{s.title}</div>
            {s.thumb && <Img src={staticFile(ep.tracks[s.thumb].cover)} style={{flex: 'none', width: 150, height: 150, objectFit: 'cover',
              boxSizing: 'border-box', border: `4px solid ${GOLD}`}} />}
          </div>
          {(s.panels ?? []).map((p, k) => <Panel key={k} p={p} t={t} dur={s.dur} peaks={peaks} colors={colors} />)}
          {s.sliders && <Sliders sl={s.sliders} t={t} color={theme} />}
          {s.stats && <Stats stats={s.stats.map(([a, b, h]) => [a, b, h ? colors[h] : undefined])} local={local} fps={fps} />}
          {s.cta && <div><span style={{background: PAPER, padding: '6px 14px', fontFamily: SERIF, fontSize: 46, color: INK, lineHeight: 1.6, boxDecorationBreak: 'clone'}}>{s.cta}</span></div>}
        </>)}
      </div>
      {/* footer: crossfader, fixed position */}
      <div style={{position: 'absolute', top: FOOTER, left: X, width: CW, display: 'flex', alignItems: 'center', gap: 22}}>
        <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, color: colors.sample, opacity: 0.35 + 0.65 * (1 - fader), textTransform: 'uppercase', letterSpacing: 2}}>{ep.tracks.sample.artist}</span>
        <div style={{flex: 1, position: 'relative', height: 4, background: DIM, borderRadius: 2}}>
          {[0, 0.25, 0.5, 0.75, 1].map(v => <div key={v} style={{position: 'absolute', left: `${v * 100}%`, top: -8, width: 2, height: 20, background: DIM}} />)}
          <div style={{position: 'absolute', left: `calc(${fader * 100}% - 13px)`, top: -11, width: 26, height: 26, borderRadius: 13,
            background: fader < 0.5 ? colors.sample : colors.song}} />
        </div>
        <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, color: colors.song, opacity: 0.35 + 0.65 * fader, textTransform: 'uppercase', letterSpacing: 2}}>{ep.tracks.song.artist}</span>
      </div>
      {T.map(({s: sc, from: f0, n}, k) => sc.audio && <Sequence key={k} from={f0} durationInFrames={n}><Audio src={staticFile(`clips/${sc.audio}.wav`)} /></Sequence>)}
      {outroAudio}
    </AbsoluteFill>
  );
};

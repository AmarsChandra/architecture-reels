// "Card" template: one fixed layout for the whole video.
// Header + counter / track card (title, artist, meta, cover + vinyl) / step label /
// ONE headline + ONE line / waveform / track switcher. Only the text and the card change.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, spring, interpolate} from 'remotion';
import {SANS, MONO} from './ui';

export const C = {
  bg: '#f4efe4', ink: '#17181c', soft: '#5d6068', rule: '#d9d1c2',
  ac: '#2741c7',            // accent (ink blue)
  acSoft: 'rgba(39,65,199,0.22)',
  hl: '#2741c7',
};
const X = 72, CW = 1080 - 2 * X;

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// timeline helpers --------------------------------------------------------------------------
export const timeline = (ep) => {
  let f = 0;
  return ep.scenes.map((s) => { const from = f, n = Math.round(s.dur * ep.fps); f += n; return {s, from, n}; });
};
const current = (tl, frame) => {
  let i = tl.findIndex(x => frame >= x.from && frame < x.from + x.n);
  if (i < 0) i = tl.length - 1;
  return i;
};

// pieces ------------------------------------------------------------------------------------
const Header = ({brand, idx, total}) => (
  <div style={{position: 'absolute', top: 214, left: X, width: CW}}>
    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 4, height: 30}}>
          {[10, 22, 14, 28, 18, 24, 12].map((h, i) => <div key={i} style={{width: 4, height: h, borderRadius: 2, background: C.ac}} />)}
        </div>
        <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, color: C.ink, letterSpacing: 0.5}}>{brand}</span>
      </div>
      <span style={{fontFamily: MONO, fontSize: 26, color: C.soft}}>{String(idx).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
    </div>
    <div style={{height: 2, background: C.rule, marginTop: 26}} />
  </div>
);

const Vinyl = ({size, angle, label}) => (
  <div style={{width: size, height: size, borderRadius: '50%', position: 'relative', transform: `rotate(${angle}deg)`,
    background: 'repeating-radial-gradient(circle at 50% 50%, #101114 0px, #101114 2.5px, #1d1e23 3.5px, #101114 4.5px)',
    boxShadow: '0 18px 40px rgba(0,0,0,0.28)'}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 40deg, rgba(255,255,255,0), rgba(255,255,255,0.09), rgba(255,255,255,0) 22%, rgba(255,255,255,0) 50%, rgba(255,255,255,0.07) 63%, rgba(255,255,255,0) 76%)'}} />
    <div style={{position: 'absolute', left: size * 0.31, top: size * 0.31, width: size * 0.38, height: size * 0.38, borderRadius: '50%', background: C.ac,
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
      <div style={{position: 'absolute', inset: 10, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.45)'}} />
      <span style={{fontFamily: MONO, fontSize: 17, color: '#fff', letterSpacing: 2, marginBottom: 30}}>SIDE A</span>
      <span style={{fontFamily: MONO, fontSize: 17, color: '#fff', letterSpacing: 2}}>{label}</span>
      <div style={{position: 'absolute', width: 14, height: 14, borderRadius: 7, background: C.bg}} />
    </div>
  </div>
);

const TrackCard = ({track, meta, sinceChange, frame, fps}) => {
  const p = spring({frame: sinceChange, fps, config: {damping: 18, mass: 0.8}});
  const out = spring({frame: sinceChange - 6, fps, config: {damping: 16}});
  return (
    <>
      <div style={{position: 'absolute', top: 318, left: X, width: CW}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 92, color: C.ac, letterSpacing: -2.5, lineHeight: 1.05,
          opacity: p, transform: `translateY(${(1 - p) * 18}px)`, whiteSpace: 'nowrap'}}>{track.title}</div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6, opacity: p}}>
          <span style={{fontFamily: SANS, fontWeight: 700, fontSize: 42, color: C.ink}}>{track.artist}</span>
          <span style={{fontFamily: MONO, fontSize: 30, color: C.soft}}>{meta}</span>
        </div>
      </div>
      <div style={{position: 'absolute', top: 560, left: X + 20, width: CW, height: 500}}>
        <div style={{position: 'absolute', left: 150 + out * 260, top: 14}}><Vinyl size={472} angle={frame * 3.2} label={track.year} /></div>
        <Img src={staticFile(track.cover)} style={{position: 'absolute', left: 0, top: 0, width: 500, height: 500, objectFit: 'cover',
          boxShadow: '0 22px 44px rgba(0,0,0,0.25)', opacity: interpolate(p, [0, 1], [0.2, 1]), transform: `translateX(${(1 - p) * -30}px)`}} />
      </div>
    </>
  );
};

const Words = ({words, t}) => (
  <span>{words.map(([w, at, hl], i) => {
    const on = t >= at - 0.05;
    return <span key={i} style={{color: on ? (hl ? '#fff' : C.ink) : '#b3ada2', background: hl && on ? C.hl : 'transparent',
      padding: hl ? '0 8px' : 0, borderRadius: 6, marginRight: 10, display: 'inline-block'}}>{w}</span>;
  })}</span>
);

const TextBlock = ({s, local, fps}) => {
  const p = spring({frame: local, fps, config: {damping: 200}, durationInFrames: 12});
  const t = local / fps;
  return (
    <div style={{position: 'absolute', top: 1118, left: X, width: CW, opacity: p, transform: `translateY(${(1 - p) * 14}px)`}}>
      <div style={{fontFamily: MONO, fontSize: 28, color: C.ac, letterSpacing: 2}}>{s.step}</div>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 54, color: C.ink, letterSpacing: -1, marginTop: 18, lineHeight: 1.12}}>{s.head}</div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 36, color: s.words ? C.ink : C.soft, marginTop: 16, lineHeight: 1.35}}>
        {s.words ? <Words words={s.words} t={t} /> : s.sub}
      </div>
    </div>
  );
};

const Wave = ({peaks, progress, left, right}) => {
  const n = peaks.length, w = CW, bw = w / n;
  return (
    <div style={{position: 'absolute', top: 1400, left: X, width: CW}}>
      <div style={{position: 'relative', height: 150, display: 'flex', alignItems: 'center'}}>
        {peaks.map((v, i) => <div key={i} style={{width: bw - 2, marginRight: 2, height: Math.max(4, Math.pow(v, 0.8) * 150), borderRadius: 2,
          background: i / n <= progress ? C.ac : C.acSoft}} />)}
        <div style={{position: 'absolute', left: progress * w - 1.5, top: -14, bottom: -6, width: 3, background: C.ink}} />
        <div style={{position: 'absolute', left: progress * w - 10, top: -22, width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderTop: `14px solid ${C.ink}`}} />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 24, color: C.soft, marginTop: 12}}>
        <span>{left}</span><span>{right}</span>
      </div>
    </div>
  );
};

const Switcher = ({tabs, active, bars, bar}) => (
  <div style={{position: 'absolute', top: 1612, left: X, width: CW}}>
    {bars ? (
      <div style={{display: 'flex', gap: 10, marginBottom: 18}}>
        {Array.from({length: bars}).map((_, i) => (
          <div key={i} style={{flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 22, padding: '8px 0', borderRadius: 6,
            background: i === bar ? C.ac : '#e6dfd1', color: i === bar ? '#fff' : C.soft}}>BAR {i + 1}</div>
        ))}
      </div>
    ) : <div style={{height: 2, background: C.rule, marginBottom: 18}} />}
    <div style={{display: 'flex', gap: 20}}>
      {tabs.map((t, i) => (
        <div key={t} style={{flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 26, letterSpacing: 1, paddingBottom: 12,
          color: i === active ? C.ac : C.soft, borderBottom: `${i === active ? 5 : 2}px solid ${i === active ? C.ac : C.rule}`}}>{t}</div>
      ))}
    </div>
  </div>
);

// main --------------------------------------------------------------------------------------
export const CardEpisode = ({ep, peaks}) => {
  const frame = useCurrentFrame(), fps = ep.fps;
  const tl = timeline(ep);
  const i = current(tl, frame), {s, from, n} = tl[i];
  const local = frame - from, t = local / fps;
  // when did the visible track last change?
  let j = i; while (j > 0 && tl[j - 1].s.track === s.track) j--;
  const sinceChange = frame - tl[j].from;
  const track = ep.tracks[s.track];
  const pk = peaks[s.audio]?.peaks ?? new Array(160).fill(0.3);
  const tabsKeys = Object.keys(ep.tracks);
  // which track is audible right now (for switcher)
  let active = tabsKeys.indexOf(s.hear ?? s.track), bar = null;
  if (s.seg) {
    const k = Math.floor(t / s.seg);
    if (s.mode === 'ab') active = k % 2 === 0 ? tabsKeys.indexOf('sample') : tabsKeys.indexOf('song');
    if (s.mode === 'build') { bar = Math.min(k, 2); active = bar === 2 ? tabsKeys.indexOf('song') : tabsKeys.indexOf('sample'); }
  }
  const clock = s.clock ? fmt(s.clock[0] + t * (s.clock[1] ?? 1)) : '';
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0.55), rgba(255,255,255,0) 60%)'}} />
      <Header brand={ep.brand} idx={i + 1} total={tl.length} />
      <TrackCard track={track} meta={s.meta ?? track.meta} sinceChange={sinceChange} frame={frame} fps={fps} />
      <TextBlock key={i} s={s} local={local} fps={fps} />
      <Wave peaks={pk} progress={Math.min(1, t / s.dur)} left={clock} right={s.clockEnd ?? ''} />
      <Switcher tabs={tabsKeys.map(k => ep.tracks[k].tab)} active={active} bars={s.mode === 'build' ? 3 : 0} bar={bar} />
      {tl.map(({s: sc, from: f0, n: nn}, k) => sc.audio &&
        <Sequence key={k} from={f0} durationInFrames={nn}><Audio src={staticFile(`clips/${sc.audio}.wav`)} /></Sequence>)}
    </AbsoluteFill>
  );
};

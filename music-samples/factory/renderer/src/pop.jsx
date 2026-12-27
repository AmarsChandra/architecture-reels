// "Pop" template: art-inspired, flat colour only (no gradients, no blur).
//   warhol  : track card, cover repeated 2x2 as silkscreen tiles (pre-rendered by pipeline/pop_art.py)
//   step    : Mondrian grid, step number block, title, two waveforms, stat blocks
//   chops   : Mondrian chop map, each chop a block coloured by the sample line it came from
//   rebuild : Mondrian, rebuilt half vs real half
//   rothko  : recap as stacked colour fields
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, spring} from 'remotion';
import {loadFont as loadCond} from '@remotion/google-fonts/BarlowCondensed';
import {SANS} from './ui';
const {fontFamily: COND} = loadCond('normal', {weights: ['600', '700', '800']});

export const P = {red: '#d7261e', blue: '#1e3c8c', yellow: '#f5c800', black: '#111111', white: '#f4f1e8'};
const L = 16;                      // Mondrian line width
const CW = 974;                    // content width; x 990..1080 is a decorative column (under TikTok's buttons)
const ink = (bg) => (bg === P.yellow || bg === P.white ? P.black : P.white);
const col = (c) => P[c] ?? c;

const Box = ({x, y, w, h, bg = P.white, children, style}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: col(bg), overflow: 'hidden', ...style}}>{children}</div>
);

// bars waveform: played part in colour, rest in black at low opacity
const Bars = ({peaks, progress, color, w, h, n = 96}) => {
  const step = peaks.length / n, bw = w / n;
  return (
    <div style={{display: 'flex', alignItems: 'center', width: w, height: h}}>
      {Array.from({length: n}, (_, i) => {
        const v = Math.max(...peaks.slice(Math.floor(i * step), Math.floor((i + 1) * step) || 1));
        return <div key={i} style={{width: bw - 3, marginRight: 3, height: Math.max(4, Math.pow(v, 0.8) * h), background: i / n <= progress ? color : P.black, opacity: i / n <= progress ? 1 : 0.18}} />;
      })}
    </div>
  );
};

// grid shell: black ground, top progress line, decorative column, bottom cell
const Shell = ({children, idx, n, t, dur, deco, bottom = 1402}) => {
  const prog = (idx + t / dur) / n;
  return (
    <AbsoluteFill style={{background: P.white}}>
      <Box x={0} y={216} w={1080} h={bottom + L - 216} bg={P.black} />
      <Box x={0} y={0} w={CW} h={216} />
      <Box x={CW + L} y={0} w={1080 - CW - L} h={216} bg={deco[0]} />
      <Box x={0} y={216} w={prog * 1080} h={L} bg={P.yellow} />
      {children}
      <Box x={0} y={bottom + L} w={CW} h={1920 - bottom - L} />
      <Box x={CW} y={bottom + L} w={L} h={1920 - bottom - L} bg={P.black} />
      <Box x={CW + L} y={bottom + L} w={1080 - CW - L} h={1920 - bottom - L} bg={deco[deco.length - 1]} />
    </AbsoluteFill>
  );
};

const pop = (local, fps, delay = 0) => spring({frame: local - delay, fps, config: {damping: 14, mass: 0.6}});

const Title = ({text, y, h, x = 0, w = CW, size = 112, color = P.black, bg = P.white}) => (
  <Box x={x} y={y} w={w} h={h} bg={bg}>
    <div style={{position: 'absolute', left: 44, bottom: 22, right: 30, fontFamily: COND, fontWeight: 800, fontSize: size, lineHeight: 0.9, color, textTransform: 'uppercase'}}>{text}</div>
  </Box>
);

const Stat = ({x, y, w, h, s, local, fps, i}) => {
  const p = pop(local, fps, 6 + i * 5), bg = col(s.fill ?? 'white');
  return (
    <Box x={x} y={y} w={w} h={h} bg={bg}>
      <div style={{position: 'absolute', left: 36, top: 26, fontFamily: COND, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: ink(bg), opacity: 0.85}}>{s.k}</div>
      <div style={{position: 'absolute', left: 32, bottom: 18, fontFamily: COND, fontWeight: 800, fontSize: s.v.length > 6 ? 88 : 118, lineHeight: 1, color: ink(bg),
        transform: `scale(${0.6 + 0.4 * p})`, transformOrigin: 'left bottom', opacity: p}}>{s.v}</div>
    </Box>
  );
};

const NowPlaying = ({ep, fader, y}) => {
  const on = fader < 0.5 ? 'sample' : 'song';
  const half = (CW - L) / 2;
  return (<>
    {['sample', 'song'].map((k, i) => {
      const active = k === on, bg = active ? col(ep.tracks[k].color) : P.white;
      return (
        <Box key={k} x={i * (half + L)} y={y} w={half} h={120} bg={bg}>
          <div style={{position: 'absolute', left: 36, top: 0, bottom: 0, display: 'flex', alignItems: 'center', gap: 18, fontFamily: COND, fontWeight: 800, fontSize: 52,
            color: active ? ink(bg) : P.black, opacity: active ? 1 : 0.35, textTransform: 'uppercase'}}>
            {active && <div style={{width: 22, height: 22, background: ink(bg)}} />}{ep.tracks[k].artist}
          </div>
        </Box>
      );
    })}
  </>);
};

const keyAt = (keys, t) => {           // fader: number or [[t, v], ...] (step function, no easing needed)
  if (typeof keys === 'number') return keys;
  let v = keys[0][1]; for (const [kt, kv] of keys) if (t >= kt) v = kv; return v;
};

// ---------------------------------------------------------------- scenes
const Warhol = ({s, ep, t, local, fps, peaks}) => {
  const tr = ep.tracks[s.track], c = col(tr.color);
  const tw = (CW - L) / 2, th = 360, y0 = 232;
  const name = tr.cover.split('/').pop().replace('.jpg', '');
  const order = s.track === 'song' ? [0, 1, 2, 3] : [2, 3, 0, 1];
  const lyric = s.lyrics ? [...s.lyrics].reverse().find(([lt]) => t >= lt) : null;
  const pk = peaks[s.audio]?.peaks ?? [];
  return (<>
    {order.map((k, i) => {
      const p = pop(local, fps, i * 4);
      return (
        <Box key={i} x={(i % 2) * (tw + L)} y={y0 + Math.floor(i / 2) * (th + L)} w={tw} h={th} bg={P.black}>
          <Img src={staticFile(`img/pop/${name}_${k}.png`)} style={{width: tw, height: th, objectFit: 'cover', transform: `scale(${1.25 - 0.25 * p})`, opacity: p}} />
        </Box>
      );
    })}
    <Title text={tr.title} y={y0 + 2 * th + 2 * L} h={190} w={600} bg={c} color={ink(c)} size={tr.title.length > 9 ? 100 : 140} />
    <Box x={600 + L} y={y0 + 2 * th + 2 * L} w={CW - 600 - L} h={190}>
      <div style={{position: 'absolute', left: 32, top: 30, fontFamily: COND, fontWeight: 800, fontSize: 52, color: P.black, textTransform: 'uppercase', lineHeight: 1}}>{tr.artist}</div>
      <div style={{position: 'absolute', left: 32, bottom: 30, fontFamily: COND, fontWeight: 700, fontSize: 36, color: P.black, opacity: 0.6}}>{tr.year} · {tr.bpm} BPM</div>
    </Box>
    <Box x={0} y={y0 + 2 * th + 3 * L + 190} w={CW} h={1402 - (y0 + 2 * th + 3 * L + 190)}>
      {lyric ? <div style={{position: 'absolute', left: 44, top: 26, fontFamily: COND, fontWeight: 800, fontSize: 72, color: P.black, textTransform: 'uppercase'}}>
        “{lyric[1]}”</div>
        : <div style={{position: 'absolute', left: 44, top: 30, right: 40, fontFamily: SANS, fontWeight: 700, fontSize: 46, color: P.black, lineHeight: 1.15}}>{s.note}</div>}
      <div style={{position: 'absolute', left: 44, bottom: 26}}><Bars peaks={pk} progress={t / s.dur} color={c} w={CW - 88} h={56} /></div>
    </Box>
  </>);
};

const Step = ({s, ep, t, local, fps, peaks, fader}) => {
  const nc = col(s.numFill ?? 'red');
  const waves = s.waves ?? [];
  const rows = [[448, 260], [724, 260]];
  const stats = s.stats ?? [], sw = (CW - L * (stats.length - 1)) / Math.max(1, stats.length);
  return (<>
    <Box x={0} y={232} w={200} h={200} bg={nc}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: COND, fontWeight: 800, fontSize: 170, color: ink(nc)}}>{s.num}</div>
    </Box>
    <Title text={s.title} x={200 + L} w={CW - 200 - L} y={232} h={200} />
    {waves.map((wv, i) => {
      const c = col(ep.tracks[wv.track].color), pk = peaks[wv.peaks]?.peaks ?? [];
      const prog = wv.playhead === false ? 1 : Math.min(1, t / (wv.len ?? s.dur));
      return (
        <Box key={i} x={0} y={rows[i][0]} w={CW} h={rows[i][1]}>
          <div style={{position: 'absolute', left: 44, top: 26, display: 'flex', gap: 14, alignItems: 'center'}}>
            <div style={{width: 26, height: 26, background: c}} />
            <span style={{fontFamily: COND, fontWeight: 800, fontSize: 44, color: P.black, textTransform: 'uppercase'}}>{wv.label}</span>
          </div>
          <div style={{position: 'absolute', left: 44, bottom: 30}}><Bars peaks={pk} progress={prog} color={c} w={CW - 88} h={140} /></div>
        </Box>
      );
    })}
    {stats.map((st, i) => <Stat key={i} x={i * (sw + L)} y={1000} w={sw} h={250} s={st} local={local} fps={fps} i={i} />)}
    <NowPlaying ep={ep} fader={fader} y={1266} />
  </>);
};

const LINE_COL = ['red', 'blue', 'yellow', 'black'];
const Chops = ({s, ep, t, local, fps, fader}) => {
  const hook = s.hook, intro = s.intro, x0 = 0, W = CW;
  const hLen = hook[hook.length - 1].b - hook[0].a;
  const play = t * (s.rate ?? 1);
  // song-time blocks with gaps of L between them
  const totalW = W - L * (intro.length - 1), iLen = intro[intro.length - 1].t1 - intro[0].t;
  let xi = x0;
  return (<>
    <Box x={0} y={232} w={200} h={200} bg={col(s.numFill ?? 'yellow')}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: COND, fontWeight: 800, fontSize: 170, color: ink(col(s.numFill ?? 'yellow'))}}>{s.num}</div>
    </Box>
    <Title text={s.title} x={200 + L} w={CW - 200 - L} y={232} h={200} />
    {/* row label cells */}
    <Box x={0} y={448} w={CW} h={70}><div style={{position: 'absolute', left: 44, top: 14, fontFamily: COND, fontWeight: 800, fontSize: 40, color: P.black}}>{s.hookLabel}</div></Box>
    {(() => { let xh = 0; const tw = W - L * (hook.length - 1); return hook.map((hk, i) => {
      const w = tw * (hk.b - hk.a) / hLen, bg = col(LINE_COL[hk.line]), x = xh; xh += w + L;
      return (
        <Box key={i} x={x} y={534} w={w} h={200} bg={bg}>
          <div style={{position: 'absolute', left: 22, bottom: 18, fontFamily: COND, fontWeight: 800, fontSize: 58, color: ink(bg), lineHeight: 0.95}}>{hk.word}</div>
          <div style={{position: 'absolute', left: 22, top: 16, right: 10, fontFamily: COND, fontWeight: 700, fontSize: 28, color: ink(bg), opacity: 0.8}}>{hk.text}</div>
        </Box>);
    }); })()}
    <Box x={0} y={750} w={CW} h={70}><div style={{position: 'absolute', left: 44, top: 14, fontFamily: COND, fontWeight: 800, fontSize: 40, color: P.black}}>{s.introLabel}</div></Box>
    {intro.map((ch, i) => {
      const w = totalW * (ch.t1 - ch.t) / iLen, x = xi; xi += w + L;
      const on = play >= ch.t, now = on && play < ch.t1, bg = on ? col(LINE_COL[ch.line]) : P.white;
      return (
        <Box key={i} x={x} y={836 + (now ? -14 : 0)} w={w} h={300 + (now ? 14 : 0)} bg={bg}>
          {on && <div style={{position: 'absolute', left: 14, bottom: 16, fontFamily: COND, fontWeight: 800, fontSize: w > 110 ? 52 : 38, color: ink(bg), writingMode: w < 110 ? 'vertical-rl' : 'horizontal-tb'}}>{ch.word}</div>}
          <div style={{position: 'absolute', left: 14, top: 12, fontFamily: COND, fontWeight: 700, fontSize: 30, color: on ? ink(bg) : P.black, opacity: on ? 0.8 : 0.3}}>{i + 1}</div>
        </Box>);
    })}
    {(s.stats ?? []).map((st, i, a) => { const sw = (CW - L * (a.length - 1)) / a.length; return <Stat key={i} x={i * (sw + L)} y={1152} w={sw} h={234} s={st} local={local} fps={fps} i={i} />; })}
  </>);
};

const Rebuild = ({s, ep, t, local, fps, peaks, fader}) => {
  const pk = peaks[s.audio]?.peaks ?? [], cut = s.cut / s.dur, half = (CW - L) / 2;
  const prog = t / s.dur, inReal = t >= s.cut;
  const cS = col(ep.tracks.sample.color), cG = col(ep.tracks.song.color);
  return (<>
    <Box x={0} y={232} w={200} h={200} bg={col(s.numFill ?? 'blue')}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: COND, fontWeight: 800, fontSize: 170, color: ink(col(s.numFill ?? 'blue'))}}>{s.num}</div>
    </Box>
    <Title text={s.title} x={200 + L} w={CW - 200 - L} y={232} h={200} />
    {[[s.labels[0], cS, false], [s.labels[1], cG, true]].map(([lab, c, real], i) => {
      const active = real === inReal, bg = active ? c : P.white;
      return (
        <Box key={i} x={i * (half + L)} y={448} w={half} h={330} bg={bg}>
          <div style={{position: 'absolute', left: 36, top: 26, fontFamily: COND, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: active ? ink(bg) : P.black, opacity: active ? 0.85 : 0.35}}>{real ? 'THEN' : 'FIRST'}</div>
          <div style={{position: 'absolute', left: 32, bottom: 24, right: 24, fontFamily: COND, fontWeight: 800, fontSize: 84, lineHeight: 0.92, color: active ? ink(bg) : P.black, opacity: active ? 1 : 0.35, textTransform: 'uppercase'}}>{lab}</div>
        </Box>);
    })}
    <Box x={0} y={794} w={CW} h={300}>
      <div style={{position: 'absolute', left: 44, top: 40}}><Bars peaks={pk} progress={prog} color={inReal ? cG : cS} w={CW - 88} h={180} /></div>
      <div style={{position: 'absolute', left: 44 + cut * (CW - 88) - 4, top: 24, width: 8, bottom: 24, background: P.black}} />
    </Box>
    <Box x={0} y={1110} w={CW} h={140}>
      <div style={{position: 'absolute', left: 44, top: 0, bottom: 0, display: 'flex', alignItems: 'center', fontFamily: SANS, fontWeight: 700, fontSize: 42, color: P.black}}>{s.note}</div>
    </Box>
    <NowPlaying ep={ep} fader={fader} y={1266} />
  </>);
};

const ROTHKO = {ground: '#4a1414', fields: ['#e1622b', '#a3201f', '#1e0a0a'], text: '#f3e6d0'};
const Rothko = ({s, t, local, fps}) => {
  const ys = [[200, 380], [610, 380], [1020, 420]];
  return (
    <AbsoluteFill style={{background: ROTHKO.ground}}>
      {s.fields.map((f, i) => {
        const p = pop(local, fps, i * 7), [y, h] = ys[i];
        return (
          <div key={i} style={{position: 'absolute', left: 70, width: 870, top: y, height: h, background: ROTHKO.fields[i], borderRadius: 14, opacity: p,
            transform: `scaleY(${0.9 + 0.1 * p})`}}>
            <div style={{position: 'absolute', left: 50, top: 34, fontFamily: COND, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: ROTHKO.text, opacity: 0.85}}>{f.k}</div>
            <div style={{position: 'absolute', left: 44, bottom: i === 2 ? 120 : 30, fontFamily: COND, fontWeight: 800, fontSize: 200, lineHeight: 1, color: ROTHKO.text}}>{f.v}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 120, top: 1020 + 420 - 100, fontFamily: SANS, fontWeight: 700, fontSize: 44, color: ROTHKO.text, opacity: pop(local, fps, 30)}}>{s.cta}</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- episode
const tl = (ep) => { let f = 0; return ep.scenes.map(s => { const from = f, n = Math.round(s.dur * ep.fps); f += n; return {s, from, n}; }); };
const DECOS = [[P.white, P.yellow, P.white, P.blue, P.white, P.red, P.white], [P.red, P.white, P.blue, P.white, P.yellow, P.white, P.black]];

const ROWS = {   // row bands per scene type, so the decorative column lines up with the main grid
  warhol: [[232, 360], [608, 360], [984, 190], [1190, 212]],
  step: [[232, 200], [448, 260], [724, 260], [1000, 250], [1266, 120]],
  chops: [[232, 200], [448, 286], [750, 386], [1152, 234]],
  rebuild: [[232, 200], [448, 330], [794, 300], [1110, 140], [1266, 120]],
};
const Deco = ({idx, type}) => {   // the narrow right column: Mondrian blocks
  const d = DECOS[idx % 2], rows = ROWS[type] ?? ROWS.step;
  return rows.map(([y, h], i) => <Box key={i} x={CW + L} y={y} w={1080 - CW - L} h={h} bg={d[i + 1]} />);
};

export const PopEpisode = ({ep, peaks}) => {
  const frame = useCurrentFrame(), fps = ep.fps, T = tl(ep);
  let i = T.findIndex(x => frame >= x.from && frame < x.from + x.n); if (i < 0) i = T.length - 1;
  const {s, from} = T[i], local = frame - from, t = local / fps;
  const fader = keyAt(s.fader ?? (s.track === 'sample' ? 0 : 1), t);
  const props = {s, ep, t, local, fps, peaks, fader};
  const deco = DECOS[i % 2];
  return (
    <AbsoluteFill style={{background: P.white}}>
      {s.type === 'rothko' ? <Rothko {...props} /> : (
        <Shell idx={i} n={T.length} t={t} dur={s.dur} deco={[deco[0], deco[6]]}>
          <Deco idx={i} type={s.type} />
          {s.type === 'warhol' && <Warhol {...props} />}
          {s.type === 'step' && <Step {...props} />}
          {s.type === 'chops' && <Chops {...props} />}
          {s.type === 'rebuild' && <Rebuild {...props} />}
        </Shell>
      )}
      {T.map(({s: sc, from: f0, n}, k) => sc.audio && <Sequence key={k} from={f0} durationInFrames={n}><Audio src={staticFile(`clips/${sc.audio}.wav`)} /></Sequence>)}
    </AbsoluteFill>
  );
};

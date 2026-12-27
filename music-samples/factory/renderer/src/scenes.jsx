import React from 'react';
import {Img, staticFile, interpolate} from 'remotion';
import {T, PAD, CW, SANS, MONO, useAnim, Title, TrackTitle, Caption, Waveform, WaveBlock, CoverVinyl, Sticker, Chip, Vinyl} from './ui';

const prog = (t, dur) => Math.min(1, t / dur);

/* 1. HOOK ---------------------------------------------------------------- */
export const Hook = ({s, ep, peaks}) => {
  const {t, fadeUp, sp} = useAnim();
  const zoom = interpolate(t, [0, s.dur], [1.0, 1.08]);
  const turned = sp(s.turnAt, {damping: 14});
  return (<>
    <div style={{position: 'absolute', top: 245, left: PAD, width: CW, ...fadeUp(0, 30)}}>
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 70, color: T.text, letterSpacing: -1.5, lineHeight: 1}}>{s.line1}</div>
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 138, color: T.a2, letterSpacing: -4, lineHeight: 1.0, marginTop: 4}}>{s.line2}</div>
    </div>
    <div style={{position: 'absolute', top: 495, left: PAD, width: CW, height: 460, borderRadius: 28, overflow: 'hidden',
      border: '3px solid rgba(255,255,255,0.85)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)', ...fadeUp(0.1, 40)}}>
      <Img src={staticFile(s.media)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})`}} />
    </div>
    <Sticker lines={s.sticker} x={PAD + CW - 230} y={445} delay={0.7} />
    <div style={{position: 'absolute', top: 840, left: PAD + CW - 300, width: 290, padding: 14, paddingBottom: 46, background: '#f4f1ea',
      transform: `rotate(${6 - turned * 2}deg) scale(${0.9 + 0.1 * sp(0.4)})`, boxShadow: '0 20px 50px rgba(0,0,0,0.5)', opacity: sp(0.4)}}>
      <Img src={staticFile(ep.tracks.song.cover)} style={{width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block'}} />
    </div>
    <div style={{position: 'absolute', top: 985, left: PAD, width: CW - 320, opacity: turned, transform: `translateY(${(1 - turned) * 30}px)`}}>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 36, color: T.text}}>…and turned it into</div>
      <div style={{fontFamily: SANS, fontWeight: 900, fontSize: 74, color: T.a1, letterSpacing: -2, lineHeight: 0.98, marginTop: 6}}>{s.into}</div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 32, color: T.text, marginTop: 10}}>{s.by}</div>
    </div>
    <WaveBlock peaks={peaks} progress={prog(t, s.dur)} label={s.waveLabel} range={s.range} top={1310} />
  </>);
};

/* 2. TRACK INTRO (sample / song) ----------------------------------------- */
export const Track = ({s, ep, peaks}) => {
  const {t} = useAnim();
  const tr = ep.tracks[s.track];
  return (<>
    <TrackTitle track={tr} />
    <CoverVinyl cover={tr.cover} top={480} size={520} />
    <Caption title={s.caption} body={s.body} top={1045} />
    <WaveBlock peaks={peaks} progress={prog(t, s.dur)} label={s.waveLabel} range={s.range} top={1290} />
  </>);
};

/* 3. SPEED + PITCH --------------------------------------------------------- */
const Tabs = ({step}) => {
  const items = ['1  Original', '2  Speed 123%', '3  Pitch +3.6 st'];
  return (
    <div style={{display: 'flex', gap: 14}}>
      {items.map((x, i) => {
        const on = i + 1 <= step, cur = i + 1 === step;
        return <div key={i} style={{flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 22, fontWeight: 700, padding: '14px 0', borderRadius: 30,
          color: cur ? '#1a1206' : on ? T.a1 : T.grey, background: cur ? T.a1 : 'transparent', border: `2px solid ${on ? T.a1 : T.dim}`}}>{x}</div>;
      })}
    </div>
  );
};
export const SpeedPitch = ({s, peaks, origPeaks}) => {
  const {t, sp, fadeUp} = useAnim();
  const squeeze = 1 - (1 - 1 / 1.23) * sp(0.3, {damping: 16});
  const knob = s.pitchLevel ? sp(0.5, {damping: 12}) : 0;
  const panelW = CW, waveW = CW - 150;
  return (<>
    <Title title={s.title} sub={s.sub} />
    <div style={{position: 'absolute', top: 430, left: PAD, width: CW, ...fadeUp(0.05)}}><Tabs step={s.step} /></div>
    <div style={{position: 'absolute', top: 520, left: PAD, width: panelW, height: 430, borderRadius: 24, background: T.panel, border: `1px solid ${T.line}`, ...fadeUp(0.1)}}>
      <div style={{position: 'absolute', top: 22, left: 28, fontFamily: MONO, fontSize: 19, color: T.grey, letterSpacing: 2}}>LOOP LENGTH</div>
      <div style={{position: 'absolute', top: 22, right: 32, fontFamily: MONO, fontSize: 19, color: T.grey, letterSpacing: 2}}>PITCH</div>
      {/* ghost of original length */}
      <div style={{position: 'absolute', top: 120, left: 28, opacity: 0.35}}><Waveform peaks={origPeaks} width={waveW} height={220} idle="#56637a" /></div>
      {/* squeezed loop */}
      <div style={{position: 'absolute', top: 120, left: 28}}><Waveform peaks={peaks} width={waveW * squeeze} height={220} progress={prog(t, s.dur)} playhead gap={1.5} /></div>
      <div style={{position: 'absolute', top: 370, left: 28, width: waveW, fontFamily: MONO, fontSize: 18, color: T.grey}}>
        <span style={{position: 'absolute', left: waveW * squeeze - 60}}>{(8.13 / 1.23).toFixed(1)} s</span>
        <span style={{position: 'absolute', left: waveW - 60, opacity: 0.6}}>8.1 s</span>
      </div>
      <div style={{position: 'absolute', top: 70, left: 28 + waveW * squeeze, width: waveW * (1 - squeeze), borderTop: `2px dashed ${T.a1}`, opacity: 1 - squeeze === 0 ? 0 : 1}}>
        <span style={{position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: '#1b2433', padding: '0 10px', fontFamily: MONO, fontSize: 18, color: T.a1}}>◂ shorter</span>
      </div>
      {/* pitch slider */}
      <div style={{position: 'absolute', right: 52, top: 80, width: 8, height: 310, borderRadius: 4, background: T.dim}}>
        {[0, 1, 2, 3, 4].map(i => <div key={i} style={{position: 'absolute', left: -16, top: i * 77, width: 14, height: 2, background: T.faint}} />)}
        <div style={{position: 'absolute', bottom: 0, width: 8, height: 310 * (0.12 + knob * 0.6), background: s.pitchLevel ? T.a1 : T.faint, borderRadius: 4}} />
        <div style={{position: 'absolute', left: -14, bottom: 310 * (0.12 + knob * 0.6) - 18, width: 36, height: 36, borderRadius: 18, background: s.pitchLevel ? T.a1 : '#cfd6e2', boxShadow: '0 0 20px rgba(255,178,63,0.5)'}} />
      </div>
    </div>
    <div style={{position: 'absolute', top: 980, left: PAD, width: CW, display: 'flex', gap: 20, ...fadeUp(0.2)}}>
      {[['SPEED', s.speed, true], ['PITCH', s.pitch, !!s.pitchLevel]].map(([k, v, on]) => (
        <div key={k} style={{flex: 1, height: 130, borderRadius: 20, background: T.panel, border: `1px solid ${T.line}`, padding: '16px 26px'}}>
          <div style={{fontFamily: MONO, fontSize: 18, color: T.grey, letterSpacing: 2}}>{k}</div>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 64, color: on ? T.a1 : T.text, marginTop: 2}}>{v}</div>
        </div>
      ))}
    </div>
    <Caption title={s.caption} body={s.body} top={1160} />
  </>);
};

/* 4. STACK (sample -> +drums -> record) ------------------------------------ */
export const Stack = ({s, lanePeaks}) => {
  const {t, fadeUp} = useAnim();
  const seg = Math.min(2, Math.floor(t / s.seg));
  const activeSet = [[0], [0, 1], [2]][seg];
  return (<>
    <Title title={s.title} sub={s.sub} />
    <div style={{position: 'absolute', top: 440, left: PAD, width: CW, borderRadius: 24, background: T.panel, border: `1px solid ${T.line}`, padding: '26px 28px', ...fadeUp(0.1)}}>
      {s.lanes.map((name, i) => {
        const on = activeSet.includes(i), used = i <= seg;
        return (
          <div key={i} style={{marginBottom: i < 2 ? 26 : 0, opacity: used ? 1 : 0.35}}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: on ? T.lanes[i] : T.grey, marginBottom: 10}}>
              <span>{name}</span><span>{on ? '● PLAYING' : used ? 'MUTED' : ''}</span>
            </div>
            <Waveform peaks={lanePeaks[i]} width={CW - 56} progress={prog(t, s.dur)} color={T.lanes[i]} active={on} playhead={on} gap={1.5} height={140} />
          </div>
        );
      })}
    </div>
    <div style={{position: 'absolute', top: 1060, left: PAD, width: CW, display: 'flex', gap: 12}}>
      {['BAR 1', 'BAR 2', 'BAR 3'].map((b, i) => (
        <div key={b} style={{flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 20, fontWeight: 700, padding: '10px 0', borderRadius: 12,
          color: i === seg ? '#1a1206' : T.grey, background: i === seg ? T.lanes[Math.min(i, 2)] : 'transparent', border: `2px solid ${i <= seg ? T.lanes[Math.min(i, 2)] : T.dim}`}}>{b}</div>
      ))}
    </div>
    <Caption title={s.caption} body={s.body} top={1160} delay={0.2} />
  </>);
};

/* 5. A/B ----------------------------------------------------------------- */
export const AB = ({s, ep, lanePeaks}) => {
  const {t, fadeUp, frame} = useAnim();
  const k = Math.floor(t / s.seg) % 2;
  const since = t - Math.floor(t / s.seg) * s.seg;
  const pop = 1 + 0.04 * Math.max(0, 1 - since * 6);
  const cover = k === 0 ? ep.tracks.sample.cover : ep.tracks.song.cover;
  return (<>
    <Title title={s.title} sub={s.sub} />
    <div style={{position: 'absolute', top: 430, left: PAD, width: CW, display: 'flex', borderRadius: 40, border: `2px solid ${T.dim}`, padding: 6, ...fadeUp(0.05)}}>
      {s.labels.map((l, i) => (
        <div key={i} style={{flex: 1, textAlign: 'center', padding: '16px 0', borderRadius: 34, fontFamily: SANS, fontWeight: 700, fontSize: 28,
          background: k === i ? T.lanes[i * 2] : 'transparent', color: k === i ? '#140d05' : T.grey}}>{l}</div>
      ))}
    </div>
    <div style={{position: 'absolute', top: 545, left: (1080 - 480) / 2 - 40, width: 480, height: 480, transform: `scale(${pop})`}}>
      <div style={{position: 'absolute', left: 150, top: 15}}><Vinyl size={450} cover={cover} angle={frame * 4.5} /></div>
      <Img src={staticFile(cover)} style={{position: 'absolute', left: -60, top: 0, width: 480, height: 480, objectFit: 'cover', borderRadius: 10, boxShadow: '0 20px 50px rgba(0,0,0,0.5)'}} />
    </div>
    <Caption title={s.caption} body={s.body} top={1070} delay={0.2} />
    <div style={{position: 'absolute', top: 1290, left: PAD, width: CW}}>
      {[0, 1].map(i => (
        <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12}}>
          <span style={{width: 90, fontFamily: MONO, fontSize: 18, color: k === i ? T.lanes[i * 2] : T.faint, letterSpacing: 2}}>{i ? 'SONG' : 'SAMPLE'}</span>
          <Waveform peaks={lanePeaks[i]} width={CW - 106} height={70} progress={prog(t, s.dur)} color={T.lanes[i * 2]} active={k === i} gap={1.5} playhead={k === i} />
        </div>
      ))}
    </div>
  </>);
};

/* 6. LYRIC (karaoke highlight) -------------------------------------------- */
export const Lyric = ({s, ep}) => {
  const {t, fadeUp} = useAnim();
  const tr = ep.tracks[s.track];
  return (<>
    <TrackTitle track={tr} />
    <CoverVinyl cover={tr.cover} top={480} size={450} slide={230} />
    <Caption title={s.caption} body={null} top={985} delay={0.15} />
    <div style={{position: 'absolute', top: 1072, left: PAD, width: CW, fontFamily: MONO, fontSize: 20, color: T.hi, letterSpacing: 2, ...fadeUp(0.25)}}>{s.tag}</div>
    <div style={{position: 'absolute', top: 1115, left: PAD, width: CW - 40, fontFamily: SANS, fontWeight: 700, fontSize: s.words.length > 10 ? 50 : 60, lineHeight: 1.32, ...fadeUp(0.3)}}>
      {s.words.map(([w, at, hl], i) => {
        const on = t >= at - 0.05;
        return <span key={i} style={{color: on ? T.text : '#55627a', background: hl && on ? T.hi : 'transparent', borderRadius: 10,
          padding: hl ? '0 10px' : 0, marginRight: 14, display: 'inline-block', transform: hl && on ? `scale(${1 + 0.06 * Math.max(0, 1 - (t - at) * 5)})` : 'none'}}>{w}</span>;
      })}
    </div>
    {s.body && <div style={{position: 'absolute', top: 1360, left: PAD, width: CW - 60, fontFamily: SANS, fontWeight: 500, fontSize: 30, color: T.grey, lineHeight: 1.35, ...fadeUp(1.0)}}>{s.body}</div>}
  </>);
};

/* 7. RECAP ---------------------------------------------------------------- */
export const Recap = ({s, ep}) => {
  const {fadeUp, sp} = useAnim();
  const {sample, song} = ep.tracks;
  return (<>
    <Title title="Recap" />
    <div style={{position: 'absolute', top: 420, left: PAD, width: CW, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34}}>
      <Img src={staticFile(sample.cover)} style={{width: 360, height: 360, objectFit: 'cover', borderRadius: 12, ...fadeUp(0.05)}} />
      <div style={{width: 76, height: 76, borderRadius: 38, background: T.a1, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${sp(0.3, {damping: 10})})`}}>
        <div style={{width: 0, height: 0, borderLeft: '26px solid #140d05', borderTop: '16px solid transparent', borderBottom: '16px solid transparent', marginLeft: 6}} /></div>
      <Img src={staticFile(song.cover)} style={{width: 360, height: 360, objectFit: 'cover', borderRadius: 12, ...fadeUp(0.15)}} />
    </div>
    <div style={{position: 'absolute', top: 840, left: PAD, width: CW, textAlign: 'center'}}>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, color: T.a1, ...fadeUp(0.3)}}>{sample.artist} – {sample.title}</div>
      <div style={{fontFamily: MONO, fontSize: 22, color: T.grey, margin: '6px 0', ...fadeUp(0.4)}}>into</div>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 44, color: T.text, ...fadeUp(0.5)}}>{song.artist} – {song.title}</div>
      <div style={{marginTop: 22, padding: '0 20px'}}>{s.chips.map((c, i) => <Chip key={c} i={i} delay={0.7}>{c}</Chip>)}</div>
      <div style={{fontFamily: MONO, fontSize: 20, color: T.grey, letterSpacing: 3, marginTop: 26, ...fadeUp(1.6)}}>PRODUCED BY</div>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 50, color: T.a1, ...fadeUp(1.7)}}>{s.producer}</div>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 34, color: T.text, marginTop: 26, ...fadeUp(2.2)}}>{s.cta}</div>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, color: T.a2, marginTop: 8, ...fadeUp(2.4)}}>{s.cta2}</div>
    </div>
  </>);
};

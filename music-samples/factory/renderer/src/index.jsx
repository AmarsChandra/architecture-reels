import React from 'react';
import {registerRoot, Composition, Sequence, Audio, AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Glow, Chrome} from './ui';
import {Hook, Track, SpeedPitch, Stack, AB, Lyric, Recap} from './scenes';
import {CardEpisode} from './card';
import {ForensicEpisode} from './forensic';
import {MapEpisode, OUTRO_S} from './map';
import {PopEpisode} from './pop';

const sceneFrames = (ep) => ep.scenes.map(s => Math.round(s.dur * ep.fps));

const SceneBody = ({s, ep, peaks}) => {
  const P = (n) => peaks[n]?.peaks ?? new Array(160).fill(0.2);
  switch (s.type) {
    case 'hook': return <Hook s={s} ep={ep} peaks={P(s.audio)} />;
    case 'track': return <Track s={s} ep={ep} peaks={P(s.audio)} />;
    case 'speedpitch': return <SpeedPitch s={s} peaks={P(s.audio)} origPeaks={P('sample_orig')} />;
    case 'stack': return <Stack s={s} lanePeaks={[P('sample_vari'), P('vis_drums'), P('vis_song')]} />;
    case 'ab': return <AB s={s} ep={ep} lanePeaks={[P('sample_vari'), P('vis_song')]} />;
    case 'lyric': return <Lyric s={s} ep={ep} />;
    case 'recap': return <Recap s={s} ep={ep} />;
    default: return null;
  }
};

const SceneFrame = ({s, ep, idx, peaks, nFrames}) => {
  const f = useCurrentFrame();
  const glowCover = s.track ? ep.tracks[s.track].cover : (s.type === 'hook' ? s.media : ep.tracks.sample.cover);
  return (
    <AbsoluteFill>
      <Glow cover={glowCover} />
      <Chrome nScenes={ep.scenes.length} idx={idx} progress={f / nFrames} chapter={s.chapter} brand={ep.brand} footerRight={ep.footerRight} />
      <SceneBody s={s} ep={ep} peaks={peaks} />
      {s.audio && <Audio src={staticFile(`clips/${s.audio}.wav`)} />}
    </AbsoluteFill>
  );
};

const Episode = ({ep, peaks}) => {
  const fr = sceneFrames(ep);
  let start = 0;
  return (
    <AbsoluteFill style={{background: '#08111c'}}>
      {ep.scenes.map((s, i) => {
        const from = start; start += fr[i];
        return <Sequence key={i} from={from} durationInFrames={fr[i]}><SceneFrame s={s} ep={ep} idx={i} peaks={peaks} nFrames={fr[i]} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};

const Root = () => (<>
  <Composition id="Pop" component={PopEpisode} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{ep: {fps: 30, scenes: [], tracks: {}}, peaks: {}}}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.max(1, sceneFrames(props.ep).reduce((a, b) => a + b, 0)), fps: props.ep.fps})} />
  <Composition id="Map" component={MapEpisode} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{ep: {fps: 30, scenes: [], tracks: {}}, peaks: {}}}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.max(1, sceneFrames(props.ep).reduce((a, b) => a + b, 0) + OUTRO_S * props.ep.fps), fps: props.ep.fps})} />
  <Composition id="Forensic" component={ForensicEpisode} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{ep: {fps: 30, scenes: [], tracks: {}}, peaks: {}}}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.max(1, sceneFrames(props.ep).reduce((a, b) => a + b, 0)), fps: props.ep.fps})} />
  <Composition id="Card" component={CardEpisode} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{ep: {fps: 30, scenes: [], tracks: {}}, peaks: {}}}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.max(1, sceneFrames(props.ep).reduce((a, b) => a + b, 0)), fps: props.ep.fps})} />
  <Composition id="Episode" component={Episode} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{ep: {fps: 30, scenes: [], tracks: {}}, peaks: {}}}
    calculateMetadata={async ({props}) => ({durationInFrames: Math.max(1, sceneFrames(props.ep).reduce((a, b) => a + b, 0)), fps: props.ep.fps})} />
</>);
registerRoot(Root);

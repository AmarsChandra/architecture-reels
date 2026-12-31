// Timeline engine: resolves a storyboard (phrases -> times) and renders any
// frame as a pure function of t. Exposes window.renderAt(t), window.cues().

let S, WORDS, SHOTS, CHUNKS, INTRO_T, DUR, NORM;

const norm = w => w.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, '');

function findPhrase(phrase, from = 0) {
  const toks = phrase.split(/\s+/).map(norm).filter(Boolean);
  for (let i = from; i <= NORM.length - toks.length; i++) {
    let ok = true; for (let k = 0; k < toks.length; k++) if (NORM[i + k] !== toks[k]) { ok = false; break; }
    if (ok) return i;
  }
  for (let i = 0; i <= NORM.length - toks.length; i++) { // fallback: anywhere
    let ok = true; for (let k = 0; k < toks.length; k++) if (NORM[i + k] !== toks[k]) { ok = false; break; }
    if (ok) { console.log('WARN phrase found before cursor: ' + phrase); return i; }
  }
  throw new Error('Phrase not found in script: "' + phrase + '"');
}

// spec: number (abs seconds) | "phrase" | "phrase+0.3" | "phrase$" (end of phrase) | {p, off, end}
function resolveAt(spec, from = 0) {
  if (spec === undefined || spec === null) return { t: null, idx: from };
  if (typeof spec === 'number') return { t: spec, idx: from };
  let p = spec, off = 0, end = false;
  if (typeof spec === 'object') { p = spec.p; off = spec.off || 0; end = !!spec.end; }
  else { const m = spec.match(/^(.*?)(\$)?([+-]\d*\.?\d+)?(\$)?$/); p = m[1]; off = m[3] ? +m[3] : 0; end = !!(m[2] || m[4]); }
  const i = findPhrase(p, from);
  const n = p.split(/\s+/).filter(Boolean).length;
  const t = end ? WORDS[i + n - 1].end : WORDS[i].start;
  return { t: t + off, idx: i };
}

function setup(story, words) {
  S = story; WORDS = words.words; DUR = story.duration || (words.duration + (story.tail ?? 1.2));
  if (S.endCard) { // subscribe end card, appended after the last spoken word
    S.endCard.t0 = WORDS[WORDS.length - 1].end + (S.endCard.delay ?? .6);
    DUR = S.endCard.t0 + (S.endCard.dur ?? 1.8);
  }
  NORM = WORDS.map(w => norm(w.w));
  // ---- intro
  if (S.intro) {
    INTRO_T = { land: resolveAt(S.intro.land).t, title: resolveAt(S.intro.title).t };
    INTRO_T.end = resolveAt(S.intro.end).t;
  }
  // ---- shots
  let cursor = 0;
  SHOTS = S.shots.map((sh, k) => {
    const r = resolveAt(sh.at, cursor); cursor = r.idx;
    return { ...sh, t0: r.t, idx: r.idx, k };
  });
  SHOTS.forEach((sh, k) => {
    sh.t1 = k + 1 < SHOTS.length ? SHOTS[k + 1].t0 : DUR;
    const R = spec => resolveAt(spec, sh.idx).t;
    sh.actors = (sh.actors || []).map(a => {
      const base = { ...(S.cast[a.id] || {}), ...a };
      const keys = (a.keys || []).map(kf => ({ ...kf, t: kf.at === undefined ? sh.t0 : (typeof kf.at === 'number' && kf.rel !== false ? sh.t0 + kf.at : R(kf.at)) }));
      keys.sort((x, y) => x.t - y.t);
      return { ...base, keys };
    });
    sh.ovs = (sh.overlays || []).map(o => {
      const t0 = o.at === undefined ? sh.t0 : (typeof o.at === 'number' ? sh.t0 + o.at : R(o.at));
      const t1 = o.until === undefined ? sh.t1 - .05 : (typeof o.until === 'number' ? t0 + o.until : R(o.until));
      return { ...o, t0, t1 };
    });
    sh.camKeys = (sh.camKeys || []).map(c => ({ ...c, t: typeof c.at === 'number' ? sh.t0 + c.at : R(c.at) }));
    sh.shakeT = (sh.shakes || []).map(x => ({ ...x, t: typeof x.at === 'number' ? sh.t0 + x.at : R(x.at) }));
    sh.sfxT = (sh.sfx || []).map(x => ({ ...x, t: (typeof x.at === 'number' ? sh.t0 + x.at : R(x.at)) + (x.off || 0) }));
    sh.R = R;
  });
  const capWords = WORDS.map((w, i) => ({ ...w, nocap: S.intro && w.start >= INTRO_T.title - .05 && w.start < INTRO_T.end - .05 && false }));
  // red emphasis: phrases (first occurrence after optional cursor) -> flagged words
  for (const spec of (S.captions?.red || [])) {
    const ph = typeof spec === 'string' ? spec : spec.p;
    const toks = ph.split(/\s+/).filter(Boolean).length;
    let from = 0;
    do {
      let i; try { i = findPhrase(ph, from); } catch (e) { console.log('WARN red phrase not found: ' + ph); break; }
      if (i < from) break;
      for (let k = 0; k < toks; k++) capWords[i + k].red = true;
      from = i + toks;
    } while (spec.all);
  }
  for (const ph of (S.captions?.skip || [])) { const i = findPhrase(ph, 0); for (let k = 0; k < ph.split(/\s+/).length; k++) capWords[i + k].nocap = true; }
  CHUNKS = buildCaptionChunks(capWords);
  // captions that start before the title cut never spill onto the title card (Whisper can stretch "are..." across the pause)
  if (typeof INTRO_T !== "undefined" && INTRO_T && isFinite(INTRO_T.title)) for (const c of CHUNKS) if (c.t0 < INTRO_T.title) c.t1 = Math.min(c.t1, INTRO_T.title - .05);
  window.DURATION = DUR;
  SHOTS.forEach(sh => { sh.autoCapY = pickCaptionY(sh); });
}

// ---- caption placement: keep captions off characters' faces
// Screen-space face boxes (eyes -> chin, mouth included) for every visible actor in a shot at time t.
function faceRects(sh, t) {
  const cam = camAt(sh, t), out = [];
  for (const a of sh.actors) {
    const st = actorState(a, t);
    if ((st.opacity ?? 1) < .3 || st.hidden || st.custom) continue;
    const s = st.s ?? 1, r = 112 * s * cam.s;
    const hy = (st.pose === 'seated' ? -380 : -390) + (st.headDY || 0);
    const rad = (st.rot || 0) * Math.PI / 180;
    // head centre in actor space -> world (rotate+scale about feet) -> screen (camera)
    const wx = st.x - Math.sin(rad) * hy * s, wy = st.y + Math.cos(rad) * hy * s;   // head centre rotated about the feet
    const sx = (wx - cam.ox) * cam.s + cam.ox + cam.x, sy = (wy - cam.oy) * cam.s + cam.oy + cam.y;
    if (Math.abs(st.rot || 0) > 45) { out.push({ x0: sx - r * .9, x1: sx + r * .9, y0: sy - r * .9, y1: sy + r * .9 }); continue; }
    out.push({ x0: sx - r * .95, x1: sx + r * .95, y0: sy - r * .45, y1: sy + r * .85 });
  }
  return out;
}

const CAP_CANDIDATES = [1290, 1420, 1530, 1170, 1640, 1050, 1750, 930, 1830];
function pickCaptionY(sh) {
  if (sh.capY !== undefined) return sh.capY;
  const half = 62, xL = 90, xR = 990;           // caption band (tall enough for stroke + pop)
  const samples = [];
  for (let t = sh.t0 + .05; t < sh.t1; t += .2) samples.push(faceRects(sh, t));
  let best = CAP_CANDIDATES[0], bestCost = Infinity;
  CAP_CANDIDATES.forEach((y, rank) => {
    let cost = 0;
    for (const rects of samples) for (const f of rects) {
      const ox = Math.max(0, Math.min(xR, f.x1) - Math.max(xL, f.x0));
      const oy = Math.max(0, Math.min(y + half, f.y1) - Math.max(y - half, f.y0));
      cost += ox * oy;
    }
    cost = cost / Math.max(1, samples.length) + rank * 400;   // prefer the usual spot when it's (nearly) clear
    if (cost < bestCost) { bestCost = cost; best = y; }
  });
  return best;
}

// ---- actor state at time t
const NUMERIC = ['x', 'y', 's', 'rot', 'opacity', 'sx', 'sy', 'headRot', 'look', 'lookY', 'bucketRot', 'swordRot', 'thin', 'headDY'];
function actorState(a, t) {
  const st = { ...a };
  delete st.keys;
  for (const k of a.keys) {
    if (t < k.t) {
      // numeric tween in progress? handled by look-ahead below
      continue;
    }
    for (const [p, v] of Object.entries(k)) {
      if (['at', 't', 'dur', 'ease', 'fx', 'rel'].includes(p)) continue;
      if (NUMERIC.includes(p)) continue;
      st[p] = v;
    }
  }
  // numeric tweens: each key moves prop from previous value to v over [t, t+dur]
  for (const p of NUMERIC) {
    let v = a[p];
    for (const k of a.keys) {
      if (k[p] === undefined) continue;
      const dur = k.dur ?? .4;
      if (t >= k.t + dur) { v = k[p]; continue; }
      if (t >= k.t) { const e = (typeof k.ease === 'string' ? Ease[k.ease] : k.ease) || Ease.inOut; v = lerp(v ?? (p === 's' || p === 'sx' || p === 'sy' || p === 'opacity' ? 1 : 0), k[p], e((t - k.t) / dur)); }
      break;
    }
    if (v !== undefined) st[p] = v;
  }
  // effects
  let dx = 0, dy = 0, drot = 0, dsx = 1, dsy = 1;
  for (const k of a.keys) {
    if (!k.fx) continue;
    const d = k.dur ?? .4, lt = t - k.t; if (lt < 0 || lt > d) continue; const q = lt / d;
    if (k.fx === 'hop') dy -= Math.sin(q * Math.PI) * (k.amp ?? 70);
    if (k.fx === 'shake') dx += Math.sin(lt * 70) * (k.amp ?? 14) * (1 - q);
    if (k.fx === 'shiver') dx += Math.sin(lt * 90) * (k.amp ?? 5);
    if (k.fx === 'squash') { dsy = 1 - Math.sin(q * Math.PI) * .12; dsx = 1 + Math.sin(q * Math.PI) * .1; }
    if (k.fx === 'spin') drot += q * 360 * (k.turns ?? 1);
    if (k.fx === 'tilt') drot += Math.sin(q * Math.PI) * (k.amp ?? 12);
    if (k.fx === 'nod') st.headRot = (st.headRot || 0) + Math.sin(q * Math.PI * 4) * 6;
  }
  if (st.shiver) dx += Math.sin(t * 90) * st.shiver;
  st.x = (st.x ?? 540) + dx; st.y = (st.y ?? 1650) + dy; st.rot = (st.rot || 0) + drot;
  st.sx = (st.sx ?? 1) * dsx; st.sy = (st.sy ?? 1) * dsy;
  st.t = t;
  return st;
}

function camAt(sh, t) {
  const c = sh.cam || {};
  const k = Ease.inOut(clamp((t - sh.t0) / Math.max(.01, sh.t1 - sh.t0)));
  let s = lerp(c.s0 ?? 1, c.s1 ?? 1.06, k), x = lerp(c.x0 ?? 0, c.x1 ?? 0, k), y = lerp(c.y0 ?? 0, c.y1 ?? 0, k);
  let ox = c.ox ?? 540, oy = c.oy ?? 1100;
  for (const ck of sh.camKeys) {
    const d = ck.dur ?? .35; if (t < ck.t) break;
    const q = (typeof ck.ease === 'string' ? Ease[ck.ease] : Ease.inOut)(clamp((t - ck.t) / d));
    if (ck.s !== undefined) s = lerp(s, ck.s, q); if (ck.x !== undefined) x = lerp(x, ck.x, q); if (ck.y !== undefined) y = lerp(y, ck.y, q);
  }
  // cut punch
  if ((sh.trans || 'cut') === 'cut' && sh.k > 0 && !sh.noPunch) s *= 1 + .05 * (1 - Ease.out(clamp((t - sh.t0) / .3)));
  for (const sk of sh.shakeT) { const d = sk.dur ?? .35, lt = t - sk.t; if (lt >= 0 && lt < d) { const a = (sk.amp ?? 18) * (1 - lt / d); x += Math.sin(lt * 80) * a; y += Math.cos(lt * 67) * a * .7; } }
  return { s, x, y, ox, oy };
}

function renderShotSvg(sh, t) {
  const cam = camAt(sh, t);
  let s = '';
  const bgFn = BG[sh.bg];
  if (!bgFn) throw new Error('Unknown bg ' + sh.bg);
  s += bgFn(t, { ...(sh.bgo || {}), px: -cam.x * .3 });
  if (sh.back) s += sh.back(t, t - sh.t0, sh);
  const states = sh.actors.map(a => actorState(a, t)).filter(a => (a.opacity ?? 1) > 0 && !a.hidden);
  states.sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y));
  for (const st of states) s += st.custom ? st.custom(st, t) : CharSvg(st);
  if (sh.front) s += sh.front(t, t - sh.t0, sh);
  for (const p of sh.particles || []) s += particles(t, p.kind, p.n, p.seed || 3, p);
  const inner = g(s, `translate(${cam.ox + cam.x},${cam.oy + cam.y}) scale(${cam.s}) translate(${-cam.ox},${-cam.oy})`);
  return inner;
}

function shotAt(t) { let k = 0; for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].t0) k = i; return SHOTS[k]; }

function renderAt(t) {
  let svg = '', ov = '';
  const inIntro = S.intro && t < INTRO_T.title;
  if (inIntro) {
    svg = renderIntro(t, S, INTRO_T);
  } else {
    const sh = shotAt(t);
    const tr = sh.trans || 'cut', td = sh.transDur ?? .28;
    const prev = SHOTS[sh.k - 1];
    if (tr === 'whip' && prev && t < sh.t0 + td) {
      const q = Ease.inOut(clamp((t - sh.t0) / td));
      const dir = sh.dir ?? 1;
      const blur = Math.sin(q * Math.PI) * 40;
      svg = `<defs><filter id="wb" x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation="${blur.toFixed(1)} 0"/></filter></defs>`
        + g(g(renderShotSvg(prev, t), `translate(${-q * W * dir},0)`) + g(renderShotSvg(sh, t), `translate(${(1 - q) * W * dir},0)`), '', blur > .5 ? 'filter="url(#wb)"' : '');
    } else if (tr === 'fade' && prev && t < sh.t0 + td) {
      const q = clamp((t - sh.t0) / td);
      svg = renderShotSvg(prev, t) + g(renderShotSvg(sh, t), '', `opacity="${q}"`);
    } else {
      svg = renderShotSvg(sh, t);
    }
    if (tr === 'flash' && t < sh.t0 + .25) ov += OVERLAY.flash({ t0: sh.t0, dur: .25 }, t);
    if (!(S.endCard && t >= S.endCard.t0)) for (const o of sh.ovs) ov += (OVERLAY[o.type] || (() => ''))(o, t);
    // overlays that should persist across shot boundary (e.g. title) are put on the shot itself
  }
  const ec = S.endCard, inEnd = ec && t >= ec.t0;
  if (inEnd) ov += OVERLAY.endcard({ ...ec }, t);
  const k = inEnd ? clamp((t - ec.t0) / .2) : 0;
  document.getElementById('scene').style.filter = k > 0 ? `blur(${(k * 10).toFixed(1)}px) brightness(${(1 - k * .35).toFixed(2)})` : '';
  if (!inEnd && !(S.hideCaptions && S.hideCaptions(t))) ov += captionHtml(CHUNKS, t, { red: S.captions?.red || [], y: inIntro ? undefined : shotAt(t).autoCapY });
  if (S.globalOverlays) for (const o of S.globalOverlays) ov += OVERLAY[o.type]({ ...o, t0: resolveAt(o.at).t, t1: o.until !== undefined ? resolveAt(o.until).t : DUR }, t);
  document.getElementById('scene').innerHTML = `<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
  document.getElementById('ov').innerHTML = ov;
  // film grain + vignette
  const R = rng(Math.floor(t * 30) + 1);
  document.getElementById('grain').style.backgroundPosition = `${Math.floor(R() * 512)}px ${Math.floor(R() * 512)}px`;
}

// SFX / music cue list for the audio mixer
function cues() {
  const sfx = [], music = [];
  if (S.intro) {
    wheelTicks(INTRO_T, S.intro.turns || 3.4).forEach(t => sfx.push({ t, name: 'wheel_tick', gain_db: -4 }));
    sfx.push({ t: INTRO_T.land, name: 'ding', gain_db: -4 });
    sfx.push({ t: INTRO_T.title - .02, name: 'reveal_hit', gain_db: 0 });
    music.push({ t: 0, stem: 'drumroll', offset: 0, gain_db: -2 });
    music.push({ t: INTRO_T.title, stem: null });
  }
  for (const sh of SHOTS) {
    const tr = sh.trans || 'cut';
    if (sh.k > 0 && sh.autoSfx !== false) {
      if (tr === 'whip') sfx.push({ t: sh.t0 - .08, name: 'whoosh', gain_db: -3 });
      else if (tr === 'cut') sfx.push({ t: sh.t0 - .05, name: 'whoosh_fast', gain_db: -12 });
      else if (tr === 'flash') sfx.push({ t: sh.t0, name: 'boom', gain_db: -6 });
    }
    for (const o of sh.ovs) {
      if (o.sfx === false) continue;
      if (['location', 'poster', 'label'].includes(o.type)) sfx.push({ t: o.t0, name: 'pop', gain_db: -2 });
      if (o.type === 'bubble') sfx.push({ t: o.t0, name: 'pop_hi', gain_db: -4 });
      if (o.type === 'day') { sfx.push({ t: o.t0, name: 'pop', gain_db: -4 }); sfx.push({ t: o.t0 + (o.countDur ?? 1.2), name: 'ding', gain_db: -8 }); }
      if (o.type === 'search') { sfx.push({ t: o.t0, name: 'pop', gain_db: -4 }); sfx.push({ t: o.t0 + .25, name: 'typing', gain_db: -2 }); }
    }
    for (const x of sh.sfxT) sfx.push({ t: x.t, name: x.name, gain_db: x.gain ?? 0 });
    if (sh.music !== undefined) music.push({ t: sh.t0, stem: sh.music, gain_db: sh.musicGain ?? 0 });
  }
  if (S.endCard) {
    const e = S.endCard.t0, tap = e + (S.endCard.tapAt ?? .85);
    sfx.push({ t: e - .05, name: 'whoosh_fast', gain_db: -4 }, { t: e + .12, name: 'pop', gain_db: -2 }, { t: e + .18, name: 'little_bell', gain_db: 0 },
             { t: tap, name: 'pop_hi', gain_db: -2 }, { t: tap + .03, name: 'little_bell', gain_db: -1 }, { t: tap + .05, name: 'sparkle', gain_db: -8 });
  }
  return { flavor: S.musicFlavor || 'generic', bpm: S.musicBpm || 112, sfx: sfx.filter(x => x.t >= 0).sort((a, b) => a.t - b.t), music, duration: DUR, intro: INTRO_T || null };
}

window.setup = setup; window.renderAt = renderAt; window.cues = cues;

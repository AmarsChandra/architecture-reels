initGeo();
const TLD = window.TL;
// ---- shots ----
const SHOTS = [];
TLD.lines.forEach((L, li) => L.shots.forEach((sh, k) => {
  let start = sh.w != null ? L.words[sh.w].start - 0.06 : (li === 0 ? 0 : L.start - 0.08);
  SHOTS.push({ name: sh.s, start });
}));
const END = TLD.duration + 0.4;
SHOTS.forEach((s, i) => s.end = i + 1 < SHOTS.length ? SHOTS[i + 1].start : END);
// ---- caption chunks ----
const CH = [];
TLD.lines.forEach(L => {
  let cur = null;
  L.words.forEach((w, wi) => {
    if (!w.cap) return;
    const nxt = L.words[wi + 1];
    const nextIsTail = nxt && nxt.cap && /[.,?!"”]$/.test(nxt.cap) && ((cur ? cur.words.join(' ') + ' ' : '') + w.cap + ' ' + nxt.cap).length <= 26;
    if (!cur) cur = { words: [], start: w.start };
    cur.words.push(w.cap); cur.end = w.end;
    const txt = cur.words.join(' ');
    const FN = /^(the|a|an|to|his|her|at|in|of|and|your|you|from|with|into|over|for|by|was|has|its|it's|you've|nobody|there's|he|she|they|one|i'm)$/i;
    const punct = /[.,?!:"”]$/.test(w.cap);
    if (punct || ((txt.length > 13 || cur.words.length >= 3) && !FN.test(w.cap) && !nextIsTail) || txt.length > 24) { CH.push(cur); cur = null; }
  });
  if (cur) CH.push(cur);
});
CH.forEach((c, i) => { const nx = CH[i + 1]; c.until = nx && nx.start - c.end < 0.6 ? nx.start : c.end + 0.25; c.text = c.words.join(' ').replace(/["“”]/g, '').replace(/[.,:]$/, ''); });
const grainCanvas = document.createElement('canvas'); grainCanvas.width = grainCanvas.height = 256;
{ const cx = grainCanvas.getContext('2d'), im = cx.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } cx.putImageData(im, 0, 0); }
const GRAIN = grainCanvas.toDataURL();
const stage = document.getElementById('stage'), cap = document.getElementById('cap');
window.SHOTS = SHOTS; window.END = END;
window.renderFrame = function (t, opts = {}) {
  _id = 0;
  const sh = SHOTS.find(s => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const u = t - sh.start, d = sh.end - sh.start;
  const r = SCENES[sh.name](u, d) || {};
  const c = Object.assign({ z0: 1, z1: 1.06, cx: 540, cy: 960, x0: 0, x1: 0, y0: 0, y1: 0 }, r.cam || {});
  const p = r.cam && r.cam.track ? 1 : ease(u / d) * .6 + (u / d) * .4;
  const z = r.cam && r.cam.track ? c.z0 : lerp(c.z0, c.z1, p);
  // punch-in on cut
  const punch = 1 + 0.035 * Math.max(0, 1 - u / 0.18);
  const sx = r.shake ? (Math.sin(t * 61) + Math.sin(t * 37)) * r.shake * .5 : 0, sy = r.shake ? (Math.cos(t * 53) + Math.sin(t * 29)) * r.shake * .5 : 0;
  const tx = lerp(c.x0, c.x1, p) + sx, ty = lerp(c.y0, c.y1, p) + sy;
  const cam = `translate(${540 + tx},${960 + ty}) scale(${z * punch}) translate(${-c.cx},${-c.cy})`;
  stage.innerHTML = `<defs><filter id="bb3" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter><filter id="bb5" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter><filter id="bb8" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="8"/></filter></defs><g transform="${cam}">${r.svg}</g>` + vignette(.82) +
    `<image href="${GRAIN}" x="${-(Math.floor(t * 30) * 37 % 256)}" y="${-(Math.floor(t * 30) * 91 % 256)}" width="1400" height="2200" preserveAspectRatio="none" opacity=".07" style="mix-blend-mode:overlay"/>`;
  const ch = opts.noCap ? null : CH.find(c => t >= c.start - 0.03 && t < c.until);
  cap.textContent = ch ? ch.text : '';
  cap.style.transform = ch ? `scale(${1 + 0.08 * Math.max(0, 1 - (t - ch.start) / 0.12)})` : '';
  return sh.name;
};

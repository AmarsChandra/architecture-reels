// Flevopolder helpers. canvasTex / rnd / uvBox / meshBox / instBoxes / withFollow / placeHud / headPivot / setRod
// copied from earlier project libs (not imported). mudTex / waterTex / furrowTex / brickTex / pitchTex / prismGeo are new or adapted.
import * as THREE from 'three';

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
export function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function concreteTex(seed = 4, base = 200) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base},${base - 2},${base - 6})`; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 1600; n++) { const k = r(); g.fillStyle = k > 0.5 ? 'rgba(80,80,80,0.12)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
  });
}

export function uvBox(w, h, d, tw = 2.4, th = 1.2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
  return geo;
}
export function meshBox(parent, geo, material, [x, y, z], cast = true) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// follow shots + post-camera hooks; camera.up is reset to +Y before every follow shot (a shot may tilt it)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.post = [];
  dir.apply = t => {
    dir.cam.up.set(0, 1, 0);
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look, up } = s.fn(t, u);
      if (up) dir.cam.up.set(...up);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    dir.post.forEach(f => f(t, dir.cam));
    return i;
  };
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// HUD: keep a sprite at a fixed screen spot. sx in [-1,1] across the width; sy where +-1.78 is the top/bottom edge.
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(spr, cam, sx, sy, frac, k = 1, d = 3) {
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  spr.position.copy(cam.position).addScaledVector(_f, d).addScaledVector(_r, sx * half).addScaledVector(_u, sy * half);
  const b = spr.userData.baseScale, h = frac * 2 * half * Math.max(0.001, k);
  spr.scale.set(h * b.x / b.y, h, 1);
  spr.visible = k > 0.001;
}

// the Gus head pivot (head, beak, eyes move together)
export function headPivot(gus) {
  const piv = new THREE.Group(); piv.position.set(0.55, 1.0, 0); gus.add(piv);
  const move = [];
  gus.children.forEach(c => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (g.type === 'ConeGeometry' || (g.type === 'SphereGeometry' && (g.parameters.radius === 0.27 || g.parameters.radius === 0.06))) move.push(c);
  });
  move.forEach(c => { gus.remove(c); c.position.sub(piv.position); piv.add(c); });
  return piv;
}

// point a unit-height rod (geometry translated so base is at y=0) from A to B; keeps the rod's own x/z thickness
const _UPV = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
export function setRod(m, A, B, k = 1) {
  _dv.subVectors(B, A); const len = _dv.length();
  if (len < 1e-4 || k < 1e-3) { m.visible = false; return; }
  m.visible = true; m.position.copy(A); m.quaternion.setFromUnitVectors(_UPV, _dv.multiplyScalar(1 / len)); m.scale.set(m.userData.r ?? 1, len * k, m.userData.r2 ?? m.userData.r ?? 1);
}

// wet seabed mud with shiny puddles
export function mudTex(seed = 9) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a6a52'; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 320; n++) { const x = r() * w, y = r() * h; g.fillStyle = r() > 0.5 ? 'rgba(55,44,32,0.2)' : 'rgba(150,136,110,0.2)'; g.beginPath(); g.ellipse(x, y, 4 + r() * 16, 2 + r() * 7, r() * 3, 0, 6.3); g.fill(); }
    for (let n = 0; n < 26; n++) { const x = r() * w, y = r() * h; g.fillStyle = 'rgba(150,180,190,0.55)'; g.beginPath(); g.ellipse(x, y, 6 + r() * 18, 3 + r() * 6, r() * 3, 0, 6.3); g.fill(); }
    for (let n = 0; n < 60; n++) { g.fillStyle = 'rgba(235,225,205,0.7)'; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5, 1, r() * 3, 0, 6.3); g.fill(); } // shells
  });
}
// open water: ripples
export function waterTex(seed = 2, base = '#4f8fa8', strong = 0.14) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 160; n++) {
      const x = r() * w, y = r() * h, l = 12 + r() * 36;
      g.strokeStyle = r() > 0.5 ? `rgba(215,238,245,${strong + r() * strong})` : `rgba(20,55,70,${strong + r() * strong})`; g.lineWidth = 2 + r() * 2;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 3, x + dx + l, y + dy); g.stroke(); }
    }
  });
}
// plough furrows (white base, tinted per instance)
export function furrowTex(seed = 4) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, 0, 3, h); }
    for (let n = 0; n < 220; n++) { g.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.25)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
  });
}
// grass with mowing stripes
export function grassTex(seed = 6) {
  const r = rnd(seed);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#86b860'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, y, w, 16); }
    for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(40,80,30,0.18)' : 'rgba(210,235,160,0.18)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 4); }
  });
}
// brick with tall windows (pumping station)
export function brickTex(seed = 3) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8f5a44'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = ((y / 8) % 2) * 9; x < w; x += 18) { const k = 0.92 + r() * 0.14; g.fillStyle = `rgb(${143 * k | 0},${90 * k | 0},${68 * k | 0})`; g.fillRect(x, y, 17, 7); }
    g.fillStyle = '#e8e0cc'; g.fillRect(84, 40, 88, 190);
    g.fillStyle = '#3a4650'; for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) g.fillRect(90 + i * 28, 46 + j * 30, 22, 24);
  });
}
// windows on towers
export function towerTex(seed = 8, base = '#d9dde2') {
  const r = rnd(seed);
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 20) { const k = r(); g.fillStyle = k > 0.8 ? '#f6e9c0' : k > 0.4 ? '#5d7890' : '#6f8aa2'; g.fillRect(x, y, 14, 10); }
  });
}
// football pitch: grass stripes + white lines
export function pitchTex() {
  return canvasTex(256, 166, (g, w, h) => {
    for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#4fa548' : '#5cb653'; g.fillRect(x, 0, 32, h); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 24, 0, 6.3); g.stroke();
    g.strokeRect(6, h / 2 - 40, 40, 80); g.strokeRect(w - 46, h / 2 - 40, 40, 80);
  });
}
// a word on a plank
export function signTex(text, bg = '#f4efe2', fg = '#c0392b') {
  return canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a4630'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = fg; g.font = '800 58px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3);
  });
}
// striped gauge post texture (1 tile = 1 m)
export function gaugeTex() {
  return canvasTex(32, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 32) { g.fillStyle = (y / 32) % 2 ? '#f4f1ea' : '#d9532c'; g.fillRect(0, y, w, 32); }
    g.fillStyle = '#222'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, y % 32 === 0 ? w : w * 0.4, 2);
  });
}
// soil cross-section
export function soilTex(seed = 7) {
  const r = rnd(seed);
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6f5a42'); gr.addColorStop(0.35, '#8a7558'); gr.addColorStop(1, '#a39072');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 300; n++) { g.fillStyle = r() > 0.5 ? 'rgba(60,46,30,0.15)' : 'rgba(200,185,150,0.15)'; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 12, 2 + r() * 4, 0, 0, 6.3); g.fill(); }
  });
}
// triangular prism (gable roof): triangle (w, h) in x/y, extruded d along z, base y=0, centred
export function prismGeo(w, h, d) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}

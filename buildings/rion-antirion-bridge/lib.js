// Rion-Antirion helpers: follow shots, live label, merged vertex-coloured boxes (copied from confederation-bridge/lib.js),
// truck, tug, ferry (same source), plus textures for the section view, barge, pylon parts.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look} (copied from louvre-pyramid/lib.js) ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// ---------- text sprite whose text can change (counters) (copied from louvre-pyramid/lib.js) ----------
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// ---------- merged, vertex-coloured boxes: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, ry?, rz?}] ----------
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed();
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    if (b.q) g.applyQuaternion(b.q);
    g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    cc.set(b.c); for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
export function colorMesh(parent, list, material) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// a beam box between two points a,b (centre-line), cross-section w x h
export function beam(a, b, w, h, c) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
  return { s: [len, h, w], p: A.clone().add(B).multiplyScalar(0.5).toArray(), c, q };
}

// ---------- props ----------
// Truck along local +x (cab at +x), roof at y ~ 4
export function truck(parent, color = 0xf2c14e) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [11, 3.4, 2.5], p: [-1.6, 2.4, 0], c: 0xf4f1ea }, { s: [11.2, 0.4, 2.6], p: [-1.6, 4.2, 0], c: color },
    { s: [2.8, 2.8, 2.4], p: [5.4, 1.9, 0], c: color }, { s: [0.1, 1.1, 2.1], p: [6.8, 2.5, 0], c: 0x2d3a46 },
    { s: [14, 0.5, 2.2], p: [-0.5, 0.6, 0], c: 0x333333 },
  ]);
  for (const x of [5, 0.5, -1.2, -5.5]) for (const z of [1.1, -1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w);
  }
  return g;
}

// Small tugboat along +x
export function tug(parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [11, 2.2, 4.4], p: [0, 0.3, 0], c: color }, { s: [3.1, 2.2, 3.1], p: [5.2, 0.3, 0], c: color, ry: Math.PI / 4 },
    { s: [4, 2.6, 3.4], p: [0.8, 2.6, 0], c: 0xf4f1ea }, { s: [4.1, 0.7, 3.5], p: [0.8, 3.2, 0], c: 0x2d3a46 },
    { s: [1, 2.4, 1], p: [-0.6, 4.4, 0], c: 0x3a3f47 }, { s: [11.2, 0.5, 4.6], p: [0, -0.4, 0], c: 0x222222 },
  ]);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-12, -0.75, 0); g.add(wake);
  return g;
}


// Car ferry along local +x (bow at +L/2), waterline y=0
export function ferry(parent, L = 56) {
  const g = new THREE.Group(); parent.add(g);
  const W = 13, L2 = L / 2;
  const list = [
    { s: [L * 0.9, 2.2, W], p: [-L * 0.03, -1.1, 0], c: 0x2f3a4a },
    { s: [L * 0.9, 4, W], p: [-L * 0.03, 2, 0], c: 0xf4f1ea },
    { s: [W * 0.7, 6, W * 0.7], p: [L2 - L * 0.1, 0.9, 0], c: 0xf4f1ea, ry: Math.PI / 4 },
    { s: [L * 0.9, 0.5, W + 0.2], p: [-L * 0.03, 1.2, 0], c: 0x2a5d8f },
    { s: [L * 0.6, 4, W - 1.5], p: [-L * 0.08, 6, 0], c: 0xf4f1ea },
    { s: [L * 0.61, 1, W - 1.4], p: [-L * 0.08, 6.6, 0], c: 0x2d3a46 },
    { s: [L * 0.3, 3, W - 3], p: [0, 9.5, 0], c: 0xf4f1ea },
    { s: [L * 0.31, 0.8, W - 2.9], p: [0, 10.3, 0], c: 0x2d3a46 },
    { s: [3, 5, 3], p: [-L * 0.2, 11, 0], c: 0xe86a5c },
  ];
  for (let i = 0; i < 5; i++) list.push({ s: [5, 1.6, 2], p: [-L * 0.3 + i * 6, 4.8, 0], c: [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][i] });
  colorMesh(g, list);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.2, W * 1.4), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.8 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-L * 0.9, 0.08, 0); g.add(wake);
  return g;
}


// Canvas texture helper
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  return t;
}
// layered soft-sediment section (wavy bands + specks)
export function soilTexture(seed = 3, rep = [8, 1]) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(1024, 1024, (g, w, h) => {
    const cols = ['#9b7b58', '#8a6b4c', '#a8896a', '#7c5f44', '#b0926e', '#8f7253', '#6f5640', '#9a7e60'];
    let y = 0, i = 0;
    while (y < h) {
      const bh = 40 + r() * 90, a1 = r() * 30, f1 = 1 + Math.floor(r() * 3);
      g.fillStyle = cols[i++ % cols.length]; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 * f1 + i) * a1);
      g.lineTo(w, h); g.closePath(); g.fill(); y += bh;
    }
    for (let k = 0; k < 9000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(60,40,25,0.55)' : 'rgba(230,210,180,0.5)'; const d = 1.5 + r() * 4; g.fillRect(r() * w, r() * h, d, d * (0.5 + r())); }
    for (let k = 0; k < 260; k++) { g.fillStyle = 'rgba(90,70,50,0.7)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); g.fill(); }
  }, rep);
}
// translucent water section: gradient + bubbles/streaks
export function waterFaceTexture(rep = [8, 1]) {
  let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7cc4e4'); gr.addColorStop(1, '#2d6f9c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 120; k++) { g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 60, y + (r() - 0.5) * 6); g.stroke(); }
  }, rep);
}
// gravel speckle for the gravel bed slab
export function gravelTexture(rep = [6, 1]) {
  let s = 19; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const v = 120 + Math.floor(r() * 110); g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 5, 1.5 + r() * 4, r() * 3, 0, 7); g.fill(); }
  }, rep);
}

// Flat work barge along x, deck top at y = 2.5; optional material (for the cutaway)
export function barge(parent, L = 50, W = 24, material = null) {
  const g = new THREE.Group(); parent.add(g);
  const m = colorMesh(g, [
    { s: [L, 4, W], p: [0, 0.5, 0], c: 0x5b6470 }, { s: [L + 0.2, 0.8, W + 0.2], p: [0, -1.2, 0], c: 0x8a3b32 },
    { s: [8, 6, 8], p: [-L / 2 + 6, 5.5, -W / 2 + 5], c: 0xf4f1ea }, { s: [8.1, 1.4, 8.1], p: [-L / 2 + 6, 7, -W / 2 + 5], c: 0x2d3a46 },
    { s: [4, 1, W - 2], p: [L / 2 - 3, 3, 0], c: 0xf2b632 },
  ], material);
  return g;
}

// Sutong Bridge helpers. withFollow / colorGeo / beam / textures adapted from rion-antirion-bridge/lib.js,
// bandCheck adapted from mackinac-bridge/lib.js (copied, not imported). Ships, deck section and tower are new.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// ---------- text sprite whose text can change (counters) ----------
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

// ---------- merged, vertex-coloured boxes: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, rx?, ry?, rz?, q?}] or {geo, c} ----------
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    let g;
    if (b.geo) { g = b.geo.index ? b.geo.toNonIndexed() : b.geo.clone(); g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); }
    else g = new THREE.BoxGeometry(...b.s).toNonIndexed();
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    if (b.q) g.applyQuaternion(b.q);
    if (b.p) g.translate(...b.p);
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
// re-aim an existing kit.rod between two points
const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
export function setRod(m, a, b, k = 1) {
  _A.set(...a); _B.set(...b); const len = _A.distanceTo(_B);
  m.position.copy(_A); m.quaternion.setFromUnitVectors(_Y, _B.sub(_A).normalize());
  m.scale.set(1, Math.max(1e-3, len * k), 1); m.visible = k > 0.001 && len > 0.01;
}

// ---------- streamlined steel box deck cross-section (z across, y up), extruded along x ----------
export function deckShape() {
  const s = new THREE.Shape();
  s.moveTo(-20.5, -1.4); s.lineTo(-17, 0); s.lineTo(17, 0); s.lineTo(20.5, -1.4); s.lineTo(14, -4); s.lineTo(-14, -4); s.closePath();
  return s;
}
// deck segment geometry of length L along x, centred, top of steel at y=0
export function deckSegGeo(L, steel = 0xe9e6df, under = 0xc9c5bd) {
  const ex = new THREE.ExtrudeGeometry(deckShape(), { depth: L, bevelEnabled: false });
  ex.translate(0, 0, -L / 2); ex.rotateY(Math.PI / 2);          // extrusion now along x; shape (x,y) -> (z,y)
  const list = [{ geo: ex, c: steel }];
  list.push({ s: [L, 0.2, 30], p: [0, 0.1, 0], c: 0x4a4f55 });                         // asphalt
  for (const z of [-15.6, 15.6]) list.push({ s: [L, 1.2, 0.5], p: [0, 0.7, z], c: 0xf1efe9 });   // barriers
  list.push({ s: [L, 0.9, 1.2], p: [0, 0.55, 0], c: 0xd8d4cc });                       // median
  for (const z of [-11, -7, 7, 11]) for (let x = -L / 2 + 2; x < L / 2; x += 8) list.push({ s: [4, 0.05, 0.25], p: [x, 0.22, z], c: 0xf4f1ea });
  for (const z of [-19, 19]) list.push({ s: [L, 0.25, 0.25], p: [0, -1.1, z], c: under }); // nose strip
  return colorGeo(list);
}

// ---------- ships (bow along local +x, waterline y = 0) ----------
export function containerShip(parent, L = 150, seed = 1, houseH = 30) {
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = new THREE.Group(); parent.add(g);
  const W = 24, cols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xf4f1ea, 0x9b7fd1, 0xd9823b, 0x3d6f9e];
  const list = [
    { s: [L * 0.84, 10, W], p: [-L * 0.04, 1, 0], c: 0x2c3440 },
    { s: [L * 0.84 + 0.2, 3, W + 0.2], p: [-L * 0.04, -2.6, 0], c: 0xa8392e },
    { s: [W * 0.72, 10, W * 0.72], p: [L * 0.38, 1, 0], c: 0x2c3440, ry: Math.PI / 4 },
    { s: [L * 0.84, 0.6, W + 0.3], p: [-L * 0.04, 6.1, 0], c: 0xf4f1ea },
    // stern house
    { s: [11, houseH, W - 4], p: [-L * 0.4, 6 + houseH / 2, 0], c: 0xf4f1ea },
    { s: [11.2, 1.4, W - 3.8], p: [-L * 0.4, 6 + houseH - 2.5, 0], c: 0x2d3a46 },
    { s: [3, 1, W + 6], p: [-L * 0.4 + 2, 6 + houseH - 1.2, 0], c: 0xf4f1ea },
    { s: [4, 7, 4], p: [-L * 0.46, 6 + houseH * 0.75, 0], c: 0xe86a5c },
  ];
  for (let x = -L * 0.32; x < L * 0.34; x += 13) {
    const tiers = 2 + Math.floor(r() * 3);
    for (let ti = 0; ti < tiers; ti++) for (let zc = -3.5; zc <= 3.5; zc++) {
      if (ti === tiers - 1 && r() < 0.25) continue;
      list.push({ s: [12.2, 2.5, 2.35], p: [x, 6.4 + 1.3 + ti * 2.6, zc * 2.5], c: cols[Math.floor(r() * cols.length)] });
    }
  }
  colorMesh(g, list);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.1, W * 1.6), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.75 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-L * 0.95, 0.12, 0); g.add(wake);
  g.userData.L = L; g.userData.H = 6 + houseH + 7;
  return g;
}
// sand barge pushed by a small tug, bow +x
export function sandBarge(parent, seed = 2) {
  const g = new THREE.Group(); parent.add(g);
  const list = [
    { s: [60, 4, 14], p: [0, 0, 0], c: 0x5b6470 }, { s: [60.2, 1, 14.2], p: [0, -1.2, 0], c: 0x8a3b32 },
    { s: [50, 3, 11], p: [0, 3, 0], c: 0xc9a86a }, { s: [36, 2.4, 8], p: [0, 5.2, 0], c: 0xd4b57a },
    { s: [14, 4, 10], p: [-38, 0, 0], c: [0xe86a5c, 0xf2b632, 0x4f8fd6][seed % 3] }, { s: [6, 5, 7], p: [-40, 4, 0], c: 0xf4f1ea }, { s: [6.2, 1, 7.2], p: [-40, 5.6, 0], c: 0x2d3a46 },
  ];
  colorMesh(g, list);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(50, 16), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.75 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-70, 0.12, 0); g.add(wake);
  g.userData.L = 90; g.userData.H = 8;
  return g;
}
// flat work barge along x, deck top at y = 2.5
export function workBarge(parent, L = 50, W = 24) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [L, 4, W], p: [0, 0.5, 0], c: 0x5b6470 }, { s: [L + 0.2, 0.8, W + 0.2], p: [0, -1.2, 0], c: 0x8a3b32 },
    { s: [8, 6, 8], p: [-L / 2 + 6, 5.5, -W / 2 + 5], c: 0xf4f1ea }, { s: [8.1, 1.4, 8.1], p: [-L / 2 + 6, 7, -W / 2 + 5], c: 0x2d3a46 },
    { s: [4, 1, W - 2], p: [L / 2 - 3, 3, 0], c: 0xf2b632 },
  ]);
  return g;
}

// ---------- canvas textures ----------
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  return t;
}
// layered soft-silt section: wavy bands + specks (grey-brown river silt, no rock)
export function siltTexture(seed = 3, rep = [8, 1]) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(1024, 1024, (g, w, h) => {
    const cols = ['#9a8a70', '#8b7b62', '#a9997c', '#7f725e', '#b3a385', '#918266', '#857862', '#a19176'];
    let y = 0, i = 0;
    while (y < h) {
      const bh = 30 + r() * 70, a1 = r() * 22, f1 = 1 + Math.floor(r() * 3);
      g.fillStyle = cols[i++ % cols.length]; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 * f1 + i) * a1);
      g.lineTo(w, h); g.closePath(); g.fill(); y += bh;
    }
    for (let k = 0; k < 9000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(60,50,35,0.5)' : 'rgba(235,225,200,0.45)'; const d = 1.5 + r() * 3.5; g.fillRect(r() * w, r() * h, d, d * (0.5 + r())); }
    for (let k = 0; k < 220; k++) { g.fillStyle = 'rgba(95,82,62,0.6)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 8, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
  }, rep);
}
// murky river water section: gradient + streaks
export function waterFaceTexture(rep = [8, 1]) {
  let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8cc0c9'); gr.addColorStop(1, '#4f8a96');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.25})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 120; k++) { g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 60, y + (r() - 0.5) * 6); g.stroke(); }
  }, rep);
}

// ---------- caption-band check: warns when an overlay sprite crosses 42-58% of frame height ----------
export function bandCheck(scene, camera, tag = '') {
  const seen = new Set(), v = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), p0 = new THREE.Vector3();
  return t => {
    camera.updateMatrixWorld();
    r.setFromMatrixColumn(camera.matrixWorld, 0); u.setFromMatrixColumn(camera.matrixWorld, 1);
    scene.traverseVisible(o => {
      if (!o.isSprite || o.renderOrder !== 10) return;
      o.updateMatrixWorld(); p0.setFromMatrixPosition(o.matrixWorld);
      const w = o.scale.x / 2, h = o.scale.y / 2, c = o.center; let minY = 9, maxY = -9, behind = false, minX = 9, maxX = -9;
      for (const [sx, sy] of [[-c.x * 2, -c.y * 2], [2 - c.x * 2, -c.y * 2], [-c.x * 2, 2 - c.y * 2], [2 - c.x * 2, 2 - c.y * 2]]) {
        v.copy(p0).addScaledVector(r, sx * w).addScaledVector(u, sy * h).project(camera); if (v.z > 1) behind = true;
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      }
      if (behind || maxX < -1 || minX > 1) return;
      const top = (1 - maxY) / 2, bot = (1 - minY) / 2;
      if (bot > 0.42 && top < 0.58) { const k = (o.userData.name || '?') + '@' + Math.floor(t * 2) / 2; if (!seen.has(k)) { seen.add(k); console.error(`BAND ${tag} ${o.userData.name || '?'} t=${t.toFixed(1)} ${(top * 100).toFixed(0)}-${(bot * 100).toFixed(0)}%`); } }
    });
  };
}

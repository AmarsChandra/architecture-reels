// Great Pyramid helpers: instanced parts, textured stepped courses, hauling teams, barges,
// follow shots, an updatable text sprite and caption-band guards.
import * as THREE from 'three';

// ---------- layout (metres). Pyramid centre at the origin, north = -z, east (Nile) = +x.
export const PH = 146.6, PA = 115.15;          // original height, half base (230.3 m sides)
export const NC = 40, HC = PH / NC;            // drawn courses (each ~3 real courses), course height
export const RAMP = { n: 12, x1: 380, w: 20 }; // ramp: reaches the top of course n, foot at x1
export const HARB = { x0: 520, x1: 600, z0: 25, z1: 95 };
export const CANAL = { x0: 600, x1: 690, z0: 50, z1: 70 };
export const NILE = { x0: 690, x1: 830 };
export const WY = 0.25;                        // water level

export const courseHalf = k => Math.max(0.5, PA * (1 - (k + 1) / NC) + 0.4);

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// limestone block texture: one tile = 3.2 m wide x 2.44 m tall (2 rows of 2 blocks, running bond)
export function blockTexture(rng, base = [217, 196, 155], seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#8f7a55'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 2; row++) for (let b = -1; b < 3; b++) {
    const x = b * 128 + (row ? 64 : 0), y = row * 128, v = (r() - 0.5) * 26;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v * 0.8 | 0})`;
    g.fillRect(x + 3, y + 3, 122, 122);
    for (let s = 0; s < 14; s++) { g.fillStyle = `rgba(120,95,60,${0.08 + r() * 0.12})`; g.fillRect(x + 6 + r() * 110, y + 6 + r() * 110, 3 + r() * 8, 2 + r() * 5); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
// box course (w x h x w), base at y=0, UVs scaled so the texture tile keeps its real size
export function courseGeo(w, h, tw = 3.2, th = 2.44) {
  const g = new THREE.BoxGeometry(w, h, w); const uv = g.attributes.uv;
  const sc = [[w / tw, h / th], [w / tw, h / th], [w / tw, w / tw], [w / tw, w / tw], [w / tw, h / th], [w / tw, h / th]];
  for (let i = 0; i < 24; i++) { const [su, sv] = sc[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
  g.translate(0, h / 2, 0); return g;
}

// triangular prism ramp: vertical back at xTop (height h), sloping down to xFoot, width w in z
export function rampGeo(xTop, xFoot, h, w) {
  const z0 = -w / 2, z1 = w / 2;
  const A = [xTop, 0], B = [xFoot, 0], C = [xTop, h];
  const P = (p, z) => [p[0], p[1], z];
  const tri = (a, b, c) => [...a, ...b, ...c];
  const pos = [
    ...tri(P(A, z1), P(B, z1), P(C, z1)), ...tri(P(A, z0), P(C, z0), P(B, z0)),
    ...tri(P(B, z0), P(C, z0), P(C, z1)), ...tri(P(B, z0), P(C, z1), P(B, z1)),
    ...tri(P(A, z0), P(A, z1), P(C, z1)), ...tri(P(A, z0), P(C, z1), P(C, z0)),
  ];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// box oriented from A to B
export function segBox(parent, A, B, w, h, material) {
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + 0.05), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.lookAt(B); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- props ----------
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const lean = Math.sin(seed * 12.9) * 0.12;
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 7, 6), fm(kit, 0x8a6a4a)); tr.position.y = 3.5; tr.rotation.z = lean; tr.castShadow = true; g.add(tr);
  const top = new THREE.Group(); top.position.set(-Math.sin(lean) * 7, 7 * Math.cos(lean), 0); g.add(top);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 7 * Math.PI * 2 + seed; top.add(piv);
    const lf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.7), fm(kit, k % 2 ? 0x5f9a45 : 0x6fae52)); lf.position.x = 1.6; lf.rotation.z = -0.35; lf.castShadow = true; piv.add(lf);
  }
  g.userData.top = top; return g;
}

// sledge with a block; local forward = +x, sledge centred at the origin
export function sledge(kit, parent, blockMat, withBlock = true) {
  const g = new THREE.Group(); parent.add(g);
  const wood = fm(kit, 0x8a6240);
  for (const z of [-0.6, 0.6]) { kit.box(g, [3.6, 0.28, 0.26], 0, [0, 0, z], { material: wood }); const tip = kit.box(g, [0.6, 0.28, 0.26], 0, [2.0, 0.12, z], { material: wood }); tip.rotation.z = 0.5; }
  for (const x of [-1.3, -0.4, 0.5, 1.4]) kit.box(g, [0.22, 0.14, 1.6], 0, [x, 0.28, 0], { material: wood });
  let block = null;
  if (withBlock) { block = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 1.4), blockMat); block.position.y = 0.42 + 0.65; block.castShadow = block.receiveShadow = true; g.add(block); }
  g.userData.block = block; return g;
}

// hauling team: outer group (position + yaw), inner group (pitch). Two rope lines of `per` people ahead of a sledge.
export function makeTeam(kit, parent, blockMat, per = 8) {
  const g = new THREE.Group(); parent.add(g);
  const inner = new THREE.Group(); g.add(inner);
  const sl = sledge(kit, inner, blockMat);
  const ropeMat = fm(kit, 0xc9a36a);
  const people = [];
  for (const z of [-0.9, 0.9]) {
    kit.rod(inner, [1.9, 0.5, z * 0.6], [2.4 + per * 1.15, 1.0, z], 0.05, 0, { material: ropeMat });
    for (let j = 0; j < per; j++) { const p = kit.person(inner, [2.6 + j * 1.15, 0, z]); p.rotation.z = -0.28; p.userData.ph = j * 0.7 + (z > 0 ? 1.3 : 0); people.push(p); }
  }
  g.userData = { inner, sledge: sl, people };
  return g;
}
export function animTeam(team, t, speed = 1) {
  for (const p of team.userData.people) { p.position.y = Math.abs(Math.sin(t * 6 * speed + p.userData.ph)) * 0.14; p.rotation.z = -0.28 + Math.sin(t * 6 * speed + p.userData.ph) * 0.06; }
}

// Nile barge with white casing blocks: local forward = +x
export function barge(kit, parent, blockMat, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const hull = fm(kit, 0x9a6b3f), hull2 = fm(kit, 0x7a522f);
  kit.box(g, [15, 1.2, 4.2], 0, [0, -0.6, 0], { material: hull });
  const bow = kit.box(g, [3, 0.8, 3.2], 0, [8.2, 0.1, 0], { material: hull2 }); bow.rotation.z = 0.35;
  const st = kit.box(g, [3, 0.8, 3.2], 0, [-8.2, 0.1, 0], { material: hull2 }); st.rotation.z = -0.35;
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 1.5), blockMat); b.position.set(-3.6 + k * 2.4, 1.2, (k % 2 ? 0.7 : -0.7)); b.castShadow = true; g.add(b); }
  kit.rod(g, [1.5, 0.6, 0], [1.5, 10, 0], 0.12, 0, { material: hull2 });
  const sail = kit.box(g, [0.1, 6.5, 4.8], 0, [1.6, 3.4, 0], { material: fm(kit, 0xf3ead6) }); sail.rotation.y = 0.4;
  const rowers = [], oars = [];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const p = kit.person(g, [-5.5 + k * 2.6, 0, s * 1.4], 0.9); rowers.push(p);
    const o = kit.rod(g, [0, 0, 0], [0, 0, 4.0], 0.06, 0, { material: hull2 }); o.position.set(-5.5 + k * 2.6, 1.1, s * 1.7); o.userData.s = s; oars.push(o);
  }
  g.userData = { rowers, oars, sail, seed };
  return g;
}
export function animBarge(b, t) {
  const { oars, seed } = b.userData;
  oars.forEach((o, i) => { const a = Math.sin(t * 3 + seed); o.rotation.set(0.5 * o.userData.s, a * 0.6, 0); if (o.userData.s < 0) o.rotation.y += Math.PI; });
  b.rotation.x = Math.sin(t * 1.3 + seed) * 0.02;
}

// ---------- paths ----------
export function alongPath(pts, d) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = Math.min(Math.max(d, 0), total);
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return { p: pts[i].clone().lerp(pts[i + 1], x / seg[i]), dir: pts[i + 1].clone().sub(pts[i]).normalize() }; x -= seg[i]; }
  return { p: pts[pts.length - 1].clone(), dir: pts[pts.length - 1].clone().sub(pts[pts.length - 2]).normalize() };
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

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

// keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// sand with ripples and pebbles (tile = `tile` metres)
export function sandTexture(rng, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#e1c893'; g.fillRect(0, 0, 512, 512);
  for (let n = 0; n < 900; n++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(160,120,70,${0.12 + r() * 0.2})` : `rgba(255,245,220,${0.15 + r() * 0.25})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 10, 2 + r() * 5); }
  g.lineWidth = 5;
  for (let n = 0; n < 34; n++) { const y = r() * 512, x = r() * 512, w = 60 + r() * 160; g.strokeStyle = `rgba(170,130,80,${0.22 + r() * 0.2})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 8 - r() * 10, x + w, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function waterTexture(rng, seed = 2) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#6fb3d2'; g.fillRect(0, 0, 256, 256);
  for (let n = 0; n < 160; n++) { g.fillStyle = `rgba(235,250,255,${0.25 + r() * 0.35})`; g.fillRect(r() * 256, r() * 256, 8 + r() * 26, 2 + r() * 2); }
  for (let n = 0; n < 80; n++) { g.fillStyle = `rgba(40,110,150,${0.2 + r() * 0.2})`; g.fillRect(r() * 256, r() * 256, 6 + r() * 20, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

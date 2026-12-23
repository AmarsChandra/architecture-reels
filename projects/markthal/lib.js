// Markthal helpers: follow-camera shots (copied from turning-torso/lib.js), the horseshoe-arch geometry with a
// "bend" parameter, instanced rods (copied from morpheus-hotel/lib.js), stall, cube house, cyclist, mural texture.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// ---------------- arch profile (x-y plane), long axis = z ----------------
// outer: 70 m wide, 40 m tall; inner (the hall): 42 m wide, 34 m tall (= the cable-net size)
export const A = { L: 120, oRx: 35, oHs: 14, oRy: 26, iRx: 21, iHs: 12, iRy: 22, a: 0.12, flatL: 124, flatT: 8 };
function contour(rx, hs, ry, s) {
  const a = A.a;
  if (s <= a) return [-rx, hs * s / a];
  if (s >= 1 - a) return [rx, hs * (1 - s) / a];
  const th = Math.PI - Math.PI * (s - a) / (1 - 2 * a);
  return [rx * Math.cos(th), hs + ry * Math.sin(th)];
}
export const outerFinal = s => contour(A.oRx, A.oHs, A.oRy, s);
export const innerFinal = s => contour(A.iRx, A.iHs, A.iRy, s);
// bent profile for k in 0..1 (0 = flat slab lying on the ground, 1 = horseshoe)
export function outerAt(s, k) { const f = outerFinal(s); return [(-0.5 + s) * A.flatL * (1 - k) + f[0] * k, A.flatT * (1 - k) + f[1] * k]; }
export function innerAt(s, k) { const f = innerFinal(s); return [(-0.5 + s) * A.flatL * (1 - k) + f[0] * k, f[1] * k]; }
// inner half width at height y (final shape)
export function innerHalf(y) { if (y <= A.iHs) return A.iRx; const q = (y - A.iHs) / A.iRy; return q >= 1 ? 0 : A.iRx * Math.sqrt(1 - q * q); }
// outward normal of a 2D contour fn at s
export function normal2(fn, s, k) {
  const e = 0.002, p = fn(Math.max(0, s - e), k), q = fn(Math.min(1, s + e), k);
  const tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1;
  return [-ty / l, tx / l];     // outward for the outer contour (left wall going up -> -x)
}

// Flat-shaded arch mesh whose bend can be updated: returns {mesh, set(k)}
export function archMesh(material, N = 72) {
  const tris = (N - 1) * 8 + 4;
  const pos = new Float32Array(tris * 9);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true;
  let last = -1;
  const set = k => {
    if (Math.abs(k - last) < 1e-4) return; last = k;
    const O = [], I = [];
    for (let i = 0; i < N; i++) { const s = i / (N - 1); O.push(outerAt(s, k)); I.push(innerAt(s, k)); }
    let n = 0; const z0 = -A.L / 2, z1 = A.L / 2;
    const tri = (a, b, c) => { for (const p of [a, b, c]) { pos[n++] = p[0]; pos[n++] = p[1]; pos[n++] = p[2]; } };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    for (let i = 0; i < N - 1; i++) {
      const o0 = O[i], o1 = O[i + 1], i0 = I[i], i1 = I[i + 1];
      quad([o0[0], o0[1], z1], [o0[0], o0[1], z0], [o1[0], o1[1], z0], [o1[0], o1[1], z1]);     // outer
      quad([i0[0], i0[1], z0], [i0[0], i0[1], z1], [i1[0], i1[1], z1], [i1[0], i1[1], z0]);     // inner
      quad([o0[0], o0[1], z1], [o1[0], o1[1], z1], [i1[0], i1[1], z1], [i0[0], i0[1], z1]);     // cap +z
      quad([o1[0], o1[1], z0], [o0[0], o0[1], z0], [i0[0], i0[1], z0], [i1[0], i1[1], z0]);     // cap -z
    }
    const a0 = O[0], b0 = I[0], a1 = O[N - 1], b1 = I[N - 1];
    quad([a0[0], a0[1], z0], [a0[0], a0[1], z1], [b0[0], b0[1], z1], [b0[0], b0[1], z0]);
    quad([a1[0], a1[1], z1], [a1[0], a1[1], z0], [b1[0], b1[1], z0], [b1[0], b1[1], z1]);
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  set(1);
  return { mesh, set };
}

// ---------------- instanced rods ----------------
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function rodGeo(r, seg = 6) { const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0); return g; }
export function setRodInst(mesh, i, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length();
  _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, _d.normalize());
  _o.scale.set(k > 0.001 ? 1 : 0.0001, Math.max(1e-3, len * k), k > 0.001 ? 1 : 0.0001); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// ---------------- props ----------------
const AWN = [0xe8402f, 0x4f8fd6, 0x6cc3a0, 0xf2c14e, 0xff6b3d, 0x9b7fd1, 0xffffff];
const PRODUCE = [0xff6b3d, 0xe8402f, 0x8fd14f, 0xf2c14e, 0xffa53a, 0x9b4fd1, 0x6faa55];
// Market stall facing +x (counter along z). Returns {g, awning, goods}
export function stall(kit, parent, [x, z], n, fish = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  kit.box(g, [2.4, 1.0, 4.6], 0x9a6b45, [0, 0, 0]);
  const goods = new THREE.Group(); g.add(goods);
  for (let k = 0; k < 3; k++) {
    const c = fish ? 0xbfd6e2 : PRODUCE[(n * 3 + k) % PRODUCE.length];
    kit.box(goods, [1.1, 0.35, 1.3], 0x6b4a2e, [0.5, 1.0, -1.5 + k * 1.5]);
    if (fish) {
      for (let f = 0; f < 3; f++) { const m = kit.box(goods, [0.9, 0.18, 0.25], 0x8fa2b0, [0.5, 1.4, -1.9 + k * 1.5 + f * 0.4]); m.rotation.y = 0.3; }
    } else {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(c)); b.position.set(0.5, 1.55, -1.5 + k * 1.5); b.scale.set(1.2, 0.7, 1.4); b.castShadow = true; goods.add(b);
    }
  }
  for (const dz of [-2.2, 2.2]) kit.box(g, [0.15, 2.8, 0.15], 0x444444, [-1.1, 0, dz]);
  const awning = new THREE.Group(); awning.position.set(-1.1, 2.8, 0); g.add(awning);
  const ac = fish ? 0x4f8fd6 : AWN[n % AWN.length];
  const aw = kit.box(awning, [3.4, 0.14, 5.0], ac, [1.6, 0, 0]); aw.rotation.z = -0.32;
  const stripe = kit.box(awning, [3.42, 0.16, 1.0], 0xffffff, [1.6, 0, 0]); stripe.rotation.z = -0.32;
  if (!fish) stripe.material = kit.mat(0xffffff);
  return { g, awning, goods };
}

// Piet Blom style cube house: a cube tilted onto its corner on a hexagonal pylon
export function cubeHouse(kit, parent, [x, z], s = 7.5) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const py = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 6.5, 6), kit.mat(0xd9d4cb)); py.position.y = 3.25; py.castShadow = py.receiveShadow = true; g.add(py);
  const c = new THREE.Group(); c.position.y = 6.5 + s * Math.sqrt(3) / 2; g.add(c);
  const inner = new THREE.Group(); c.add(inner);
  inner.rotation.set(-Math.atan(1 / Math.SQRT2), 0, Math.PI / 4, 'XYZ');
  const geo = new THREE.BoxGeometry(s, s, s);
  const mats = [0xf2c14e, 0xf2c14e, 0xe9e2d4, 0xe9e2d4, 0xf2c14e, 0xf2c14e].map(cc => kit.mat(cc));
  const m = new THREE.Mesh(geo, mats); m.castShadow = m.receiveShadow = true; inner.add(m);
  // a window on two faces
  for (const [p, r] of [[[0, 0, s / 2 + 0.02], [0, 0, 0]], [[s / 2 + 0.02, 0, 0], [0, Math.PI / 2, 0]]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.45, s * 0.45), kit.mat(0x2d3a46)); w.position.set(...p); w.rotation.set(...r); inner.add(w);
  }
  return g;
}

// simple cyclist: rider + two wheels, facing +X (copied from gateshead-millennium-bridge/lib.js)
export function cyclist(kit, parent, color = 0xe8402f) {
  const g = new THREE.Group(); parent.add(g);
  const wm = kit.mat(0x222222);
  for (const dx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 14), wm); w.position.set(dx, 0.35, 0); g.add(w); }
  kit.rod(g, [-0.55, 0.35, 0], [0.4, 0.9, 0], 0.05, color);
  kit.rod(g, [0.55, 0.35, 0], [0.3, 1.0, 0], 0.05, color);
  const p = kit.person(g, [-0.1, 0.55, 0], 0.85); p.rotation.z = -0.35;
  return g;
}

// "Horn of Plenty" style mural: big fruit and vegetables on a blue ground. u = along the hall, v = across the vault
export function muralTexture(seed = 5) {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2c6fb0'); gr.addColorStop(0.5, '#7cc0e8'); gr.addColorStop(1, '#2c6fb0');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const circ = (x, y, rr, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); };
  const leaf = (x, y, l, a, col = '#3f9a3c') => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, l, l * 0.38, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
  const items = [];
  for (let i = 0; i < 46; i++) items.push({ x: r() * W, y: r() * H, s: 70 + r() * 120, k: Math.floor(r() * 7), a: r() * 6.28 });
  for (const it of items) {
    const { x, y, s, k, a } = it;
    g.save(); g.translate(x, y); g.rotate(a);
    if (k === 0) { circ(0, 0, s, '#ff8a1f'); circ(-s * 0.3, -s * 0.3, s * 0.3, '#ffb35c'); leaf(s * 0.6, -s * 0.8, s * 0.4, 0.6); }               // orange
    else if (k === 1) { circ(0, 0, s, '#e0262d'); circ(-s * 0.35, -s * 0.3, s * 0.25, '#ff6b6b'); g.fillStyle = '#5a3a1a'; g.fillRect(-4, -s * 1.25, 8, s * 0.4); } // apple
    else if (k === 2) { g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(-s * 0.35, -s); g.lineTo(s * 0.35, -s); g.lineTo(0, s * 1.2); g.fill(); leaf(-s * 0.2, -s * 1.15, s * 0.4, -0.8); leaf(s * 0.2, -s * 1.15, s * 0.4, 0.8); } // carrot
    else if (k === 3) { for (let q = 0; q < 9; q++) circ((q % 3 - 1) * s * 0.42 + (Math.floor(q / 3) % 2) * s * 0.2, Math.floor(q / 3) * s * 0.42 - s * 0.4, s * 0.25, '#7b2fa8'); leaf(0, -s * 0.85, s * 0.45, 0); } // grapes
    else if (k === 4) { g.fillStyle = '#f7d335'; g.beginPath(); g.ellipse(0, 0, s * 1.2, s * 0.4, 0, Math.PI * 0.05, Math.PI * 0.95); g.ellipse(0, -s * 0.1, s * 1.1, s * 0.22, 0, Math.PI * 0.95, Math.PI * 0.05, true); g.fill(); } // banana
    else if (k === 5) { g.fillStyle = '#e8402f'; g.beginPath(); g.moveTo(-s * 0.7, -s * 0.5); g.quadraticCurveTo(0, -s * 0.9, s * 0.7, -s * 0.5); g.lineTo(0, s * 0.9); g.fill(); leaf(-s * 0.3, -s * 0.7, s * 0.35, -0.5, '#2f8a3a'); leaf(s * 0.3, -s * 0.7, s * 0.35, 0.5, '#2f8a3a'); for (let q = 0; q < 6; q++) circ((q % 3 - 1) * s * 0.3, (Math.floor(q / 3)) * s * 0.35 - s * 0.15, s * 0.05, '#ffe08a'); } // strawberry
    else { g.fillStyle = '#c7d6de'; g.beginPath(); g.ellipse(0, 0, s * 1.1, s * 0.42, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(s * 0.9, 0); g.lineTo(s * 1.5, -s * 0.4); g.lineTo(s * 1.5, s * 0.4); g.fill(); circ(-s * 0.7, -s * 0.08, s * 0.1, '#1d2b36'); } // fish
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

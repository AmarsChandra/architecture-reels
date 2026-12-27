// Chek Lap Kok helpers: follow-camera shots (copied from copenhill/lib.js), flight paths, airliner,
// apartment tower, low-poly terrain, checkerboard texture, dredger, marshaller, satellite, suspension bridge.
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

// Polyline path sampled by arc length. at(s) -> {p, yaw, pitch, roll}
export function makePath(pts) {
  const P = pts.map(p => new THREE.Vector3(...p)), L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const len = L[L.length - 1];
  const pos = s => {
    s = Math.min(len, Math.max(0, s));
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const k = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
    return P[i - 1].clone().lerp(P[i], k);
  };
  const heading = s => { const a = pos(s - 2), b = pos(s + 2); return Math.atan2(b.z - a.z, b.x - a.x); };
  return {
    len, pos,
    at(s) {
      const p = pos(s), a = pos(s - 3), b = pos(s + 3), d = b.clone().sub(a);
      const yaw = Math.atan2(d.z, d.x), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      let dh = heading(s + 6) - heading(s - 6); dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      return { p, yaw, pitch, roll: Math.max(-0.7, Math.min(0.7, dh * 4)) };
    },
  };
}
// Place a +x-facing model on a path sample (heading yaw = atan2(dz, dx)).
export function pose(o, { p, yaw, pitch, roll }) {
  o.position.copy(p); o.rotation.set(-roll, -yaw, pitch, 'YZX');
}

// Airliner, ~36 m long, nose +x. Neutral livery (no brand).
export function jet(kit, parent, stripe = 0x3a7bd5) {
  const g = new THREE.Group();
  const white = kit.mat(0xf5f6f8);
  const add = (geo, m, [x, y, z], rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(2, 2, 28, 12), white, [0, 0, 0], Math.PI / 2);
  const nose = add(new THREE.SphereGeometry(2, 12, 8), white, [14, 0, 0]); nose.scale.set(2.4, 1, 1);
  add(new THREE.ConeGeometry(2, 8, 12), white, [-18, 0.3, 0], Math.PI / 2 + Math.PI);
  kit.box(g, [0.4, 0.8, 3.6], 0x22303c, [17.3, 0.4, 0], { center: true });
  for (const z of [2.0, -2.0]) kit.box(g, [22, 0.35, 0.2], 0x22303c, [0, 0.7, z], { center: true });
  kit.box(g, [26, 0.6, 4.1], stripe, [-1, -0.6, 0], { center: true });
  for (const sgn of [1, -1]) {
    const w = kit.box(g, [6, 0.45, 16], 0xdfe3e8, [-1.5, -0.8, sgn * 9.5], { center: true }); w.rotation.y = sgn * 0.4;
    add(new THREE.CylinderGeometry(1.1, 1.0, 4.2, 10), kit.mat(0xb7bec6), [2.5, -2.0, sgn * 6.5], Math.PI / 2);
    const st = kit.box(g, [4, 0.3, 6], 0xdfe3e8, [-17, 0.9, sgn * 3.5], { center: true }); st.rotation.y = sgn * 0.35;
  }
  const fin = kit.box(g, [5.5, 7.5, 0.4], stripe, [-17.5, 4.3, 0], { center: true }); fin.rotation.z = -0.4;
  // landing gear (hidden in flight via g.userData.gear)
  const gear = new THREE.Group(); g.add(gear);
  for (const [x, z] of [[11, 0], [-2, 2.2], [-2, -2.2]]) { kit.box(gear, [0.3, 2, 0.3], 0x444444, [x, -3.6, z]); kit.box(gear, [1.1, 0.9, 0.6], 0x1d1d1d, [x, -3.6, z]); }
  g.userData.gear = gear;
  parent.add(g); return g;
}

// Hong Kong style apartment tower: slab with window bands, rooftop tank, antenna, laundry poles.
export function tower(kit, parent, [x, z], w, d, h, color, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  kit.box(g, [w, h, d], color, [0, 0, 0]);
  for (let y = 3; y < h - 1; y += 3) kit.box(g, [w + 0.3, 1.1, d + 0.3], 0x5f7f99, [0, y, 0], { roughness: 0.4 });
  for (let k = 0; k < 3; k++) if (r() < 0.7) kit.box(g, [0.8, h * 0.9, 0.5], [0xe86a5c, 0xf2c14e, 0x6cc3a0, 0x4f8fd6][Math.floor(r() * 4)], [(k - 1) * w * 0.3, 0, d / 2 + 0.3]);  // balcony colour stripes
  kit.box(g, [w * 0.35, 3, d * 0.35], 0xb9c3cb, [w * 0.18, h, 0]);
  kit.box(g, [3, 2.2, 3], 0x8fa3b4, [-w * 0.25, h, d * 0.15]);
  if (r() < 0.6) kit.rod(g, [w * 0.3, h + 3, -d * 0.2], [w * 0.3, h + 9, -d * 0.2], 0.15, 0xd0d0d0);
  parent.add(g); return g;
}

// Low-poly terrain mesh from height fn hf(x, z) (local), vertex-coloured by height.
export function terrain(THREE, parent, [w, d], [sx, sz], hf, { low = 0x9fbf73, high = 0x5f8f4a, rock = 0xa39a87, top = 120, pos = [0, 0, 0] } = {}) {
  const geo = new THREE.PlaneGeometry(w, d, sx, sz); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, base = new Float32Array(p.count), col = new Float32Array(p.count * 3);
  const cL = new THREE.Color(low), cH = new THREE.Color(high), cR = new THREE.Color(rock), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = hf(p.getX(i), p.getZ(i)); base[i] = y; p.setY(i, y);
    const k = Math.min(1, Math.max(0, y / top));
    c.copy(cL).lerp(cH, Math.min(1, k * 1.6)); if (k > 0.75) c.lerp(cR, (k - 0.75) * 3);
    if (y < 1.5) c.set(0xe0d2a8);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.castShadow = m.receiveShadow = true; m.position.set(...pos); parent.add(m);
  m.userData.base = base;
  // morph heights: f(baseY, x, z) -> y
  m.userData.morph = f => { for (let i = 0; i < p.count; i++) p.setY(i, f(base[i], p.getX(i), p.getZ(i))); p.needsUpdate = true; geo.computeVertexNormals(); };
  return m;
}
export const bump = (x, z, cx, cz, h, r) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

// Orange/white checkerboard panel (canvas texture)
export function checker(THREE, parent, [w, h], n = 8) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#f2701d'; g.fillRect(i * 256 / n, j * 256 / n, 256 / n, 256 / n); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.castShadow = false; m.receiveShadow = true; parent.add(m); return m;
}

// Trailing suction hopper dredger (~70 m), bow +x. Returns {g, jet} where jet is the sand-spray group.
export function dredger(kit, parent, hull = 0xc8463a) {
  const g = new THREE.Group();
  kit.box(g, [64, 5, 13], hull, [0, -2.5, 0]);
  kit.box(g, [64.4, 1.2, 13.4], 0x2b2f33, [0, -3.0, 0]);
  const bow = kit.box(g, [10, 5, 9.2], hull, [33, -2.5, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [38, 1.6, 10], 0x6b5b45, [2, 2.0, 0]);                  // hopper (sand)
  kit.box(g, [10, 9, 11], 0xf4f1ea, [-24, 2.5, 0]);                  // bridge house
  kit.box(g, [10.4, 1.4, 11.4], 0x2d3a46, [-24, 8.5, 0]);
  kit.box(g, [2, 6, 2], 0xf2b632, [-28, 11, 0]);                     // funnel
  for (const x of [-10, 2, 14]) kit.box(g, [1, 7, 1], 0xf2b632, [x, 2, 6]);   // gantries
  kit.rod(g, [20, 1, 6.8], [-6, -9, 8.5], 0.7, 0x555b61);            // drag-arm pipe
  const jet = new THREE.Group(); jet.position.set(34, 3, 0); g.add(jet);
  const sandM = kit.mat(0xe6c98a, { roughness: 1 });
  for (let k = 0; k < 18; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), sandM); s.castShadow = false; jet.add(s); }
  parent.add(g); return { g, jet };
}
// animate the rainbow spray: parabola forward along +x (local to jet group)
export function spray(jet, t, on = 1) {
  jet.children.forEach((s, k) => {
    const u = ((t * 0.9 + k / jet.children.length) % 1);
    s.position.set(u * 55, Math.sin(u * Math.PI) * 22 - u * 6, Math.sin(k * 7.3) * 1.5);
    s.scale.setScalar((0.6 + u * 1.2) * on); s.visible = on > 0.01;
  });
}

// Ground marshaller with two orange paddles; .wave(t, mode) animates arms (mode 0 = come ahead, 1 = stop/cross)
export function marshaller(kit, parent) {
  const g = new THREE.Group();
  kit.person(g, [0, 0, 0], 1.15);
  kit.box(g, [0.75, 0.6, 0.55], 0xf2d21b, [0, 0.95, 0]);          // hi-vis vest
  const arms = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0, 1.55, 0.35 * s); g.add(piv);
    kit.box(piv, [0.14, 0.8, 0.14], 0x161616, [0, 0, 0]);
    const pad = kit.box(piv, [0.12, 0.5, 0.5], 0xff6a1a, [0, 0.8, 0], { emissive: 0xff5a00, emissiveIntensity: 0.4 });
    arms.push({ piv, s });
  }
  g.userData.wave = (t, mode = 0) => arms.forEach(({ piv, s }) => {
    if (mode === 0) { piv.rotation.x = s * (0.4 + 0.5 * (0.5 + 0.5 * Math.sin(t * 7))); piv.rotation.z = 0.5 * Math.sin(t * 7); }
    else { piv.rotation.x = -s * 0.5; piv.rotation.z = 0; }
  });
  parent.add(g); return g;
}

// Radar satellite with solar wings; returns group
export function satellite(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [4, 4, 6], 0xd9b45a, [0, -2, 0], { metalness: 0.5, roughness: 0.4 });
  for (const s of [1, -1]) {
    kit.rod(g, [0, 0, s * 3], [0, 0, s * 5], 0.2, 0x9aa1a8);
    const p = kit.box(g, [5, 0.25, 12], 0x2a4f8f, [0, -0.1, s * 11.5], { metalness: 0.3, roughness: 0.3 });
    for (let k = -2; k <= 2; k++) kit.box(g, [5.1, 0.3, 0.15], 0xc9d3dd, [0, -0.1, s * 11.5 + k * 2.4]);
  }
  kit.box(g, [9, 0.4, 3], 0xeeeeee, [0, -4.2, 0]);                  // radar antenna panel
  parent.add(g); return g;
}

// Double-deck suspension bridge along x, deck at y = deckY, main span between towers at x = +-half.
export function suspension(kit, THREE, parent, { half = 150, side = 110, deckY = 22, towerH = 70, w = 16 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = 2 * (half + side);
  kit.box(g, [L, 2.2, w], 0xd7d9db, [0, deckY, 0]);                 // upper road deck
  kit.box(g, [L, 0.6, w - 2], 0x3d4249, [0, deckY + 2.2, 0]);        // asphalt
  kit.box(g, [L, 1.5, w], 0xb8bcc0, [0, deckY - 6, 0]);              // lower deck (rail)
  for (let x = -L / 2; x <= L / 2; x += 8) for (const s of [1, -1]) kit.box(g, [0.5, 6, 0.5], 0x9aa1a8, [x, deckY - 6, s * (w / 2 - 0.3)]);
  for (const tx of [-half, half]) {
    for (const s of [1, -1]) kit.box(g, [4, towerH, 3.5], 0xe8e4dc, [tx, 0, s * (w / 2 + 1)]);
    for (const y of [deckY - 8, towerH * 0.62, towerH - 3]) kit.box(g, [3.6, 3, w + 6], 0xe8e4dc, [tx, y, 0]);
  }
  const cab = kit.mat(0xc94b3a);
  for (const s of [1, -1]) {
    const z = s * (w / 2 + 1), pts = [];
    const sag = x => (Math.abs(x) <= half ? deckY + 5 + (towerH - deckY - 5) * (x / half) ** 2 : deckY + 4 + (towerH - deckY - 4) * ((L / 2 - Math.abs(x)) / side));
    for (let x = -L / 2; x <= L / 2 + 0.1; x += 10) pts.push(new THREE.Vector3(x, sag(x), z));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.9, 6), cab); tube.castShadow = true; g.add(tube);
    for (let x = -L / 2 + 10; x < L / 2; x += 10) kit.rod(g, [x, deckY + 2, z], [x, sag(x), z], 0.18, 0xc94b3a);
  }
  return g;
}

// Mohenjo-daro helpers. withFollow / screenPlace / inst / instBoxes copied from hwaseong-fortress/lib.js;
// villager and oxCart adapted from hwaseong-fortress/lib.js. Textures, kiln, reed boat are new.
import * as THREE from 'three';

export function withFollow(dir, post = () => {}) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
    }
    dir.cam.updateMatrixWorld();
    post(t, dir.cam);
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Overlay sprite in camera space: ox, oy in units of the half frame WIDTH (frame top is oy = 16/9).
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function screenPlace(o, cam, ox, oy, frac, k = 1) {
  const D = 10;
  cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const half = D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  o.position.copy(cam.position).addScaledVector(_f, D).addScaledVector(_r, ox * half).addScaledVector(_u, oy * half);
  const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y);
  const h = Math.max(1e-4, frac * 2 * half * k);
  o.scale.set(h * a, h, 1);
  o.visible = k > 0.001;
}

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], ry?, c?}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Indus townsperson in a light wrap; faces +X. userData.walk(t, on), arms, legs, body, head
export function villager(kit, parent, cloth = 0xf1ede2, seed = 0, { skin = 0x9a6a45, hair = 0x1d1a18, shawl = null, bun = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.78, 0.17], skin, [0, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.46, 0.42, 0.52], cloth, [0, 0.62, 0]);             // wrap skirt
  kit.box(body, [0.4, 0.5, 0.48], shawl ?? cloth, [0, 1.02, 0]);       // torso
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(skin)); head.position.y = 1.68; head.castShadow = true; body.add(head);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hr.position.copy(head.position); body.add(hr);
  if (bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(hair)); b.position.set(-0.15, 1.78, 0); body.add(b); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.42, 0.28 * s); body.add(piv); kit.box(piv, [0.13, 0.55, 0.13], skin, [0, -0.55, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = 0;
  };
  return g;
}

// clay pot (water jar)
export function pot(kit, parent, s = 1, color = 0xb4643a) {
  const g = new THREE.Group(); parent.add(g);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 10, 8), kit.mat(color)); b.scale.y = 0.9; b.position.y = 0.2 * s; b.castShadow = true; g.add(b);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 0.14 * s, 10), kit.mat(color)); n.position.y = 0.42 * s; g.add(n);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.2 * s, 0.018 * s, 5, 16), kit.mat(0x2a1a12)); band.rotation.x = Math.PI / 2; band.position.y = 0.24 * s; g.add(band);
  return g;
}

// Bullock cart (bed toward +X). userData.roll(t, on)
export function oxCart(kit, parent, load = 0xb06a45) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.4, 0.15, 1.4], 0x7a5434, [0, 0.8, 0]);
  for (const s of [1, -1]) kit.box(g, [2.4, 0.3, 0.08], 0x6a4428, [0, 0.95, s * 0.66]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) kit.box(g, [0.6, 0.18, 0.3], load, [-0.7 + i * 0.65, 0.95 + j * 0.2, (j ? 0.18 : -0.18)]);
  const wheels = [];
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 12), kit.mat(0x5a3a22)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, s * 0.82); w.castShadow = true; g.add(w); wheels.push(w);
    kit.box(w, [1.0, 0.18, 0.1], 0x2e1e12, [0, 0, 0], { center: true }); }
  for (const s of [1, -1]) kit.box(g, [2.0, 0.08, 0.08], 0x6a4428, [2.1, 0.9, s * 0.4]);
  const ox = new THREE.Group(); ox.position.set(3.5, 0, 0); g.add(ox);
  kit.box(ox, [1.9, 0.95, 0.8], 0xd9cdb5, [0, 0.8, 0]);
  kit.box(ox, [0.4, 0.35, 0.6], 0xcfc2a8, [0.3, 1.75, 0]);              // zebu hump
  kit.box(ox, [0.55, 0.55, 0.55], 0xc9bba0, [1.15, 1.25, 0]);
  for (const s of [1, -1]) { const h = kit.box(ox, [0.08, 0.45, 0.08], 0x3a3028, [1.2, 1.5, s * 0.3]); h.rotation.x = s * 0.5; }
  const legs = [];
  for (const [dx, dz] of [[0.7, 0.28], [0.7, -0.28], [-0.7, 0.28], [-0.7, -0.28]]) { const p = new THREE.Group(); p.position.set(dx, 0.8, dz); ox.add(p); kit.box(p, [0.18, 0.8, 0.18], 0xb8aa90, [0, -0.8, 0]); legs.push(p); }
  g.userData = { roll(t, on = true) { wheels.forEach(w => (w.rotation.y = on ? -t * 2.5 : 0)); legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * 0.4 : 0)); } };
  return g;
}

// reed boat with a rower (bow toward +X)
export function reedBoat(kit, parent, cloth = 0xe9e0cc, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 6, 10, 1), kit.mat(0xc8a85e)); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.75); hull.position.y = 0.3; hull.castShadow = true; g.add(hull);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 8), kit.mat(0xb8984e)); e.rotation.z = -s * Math.PI / 2 - s * 0.5; e.position.set(s * 3.4, 0.8, 0); g.add(e); }
  const v = villager(kit, g, cloth, seed); v.position.set(-1.2, 0.5, 0);
  const oar = kit.box(g, [0.08, 3.2, 0.08], 0x6a4428, [0, -1.6, 0], {}); const op = new THREE.Group(); op.position.set(-0.8, 1.7, 0.4); g.add(op); op.add(oar);
  g.userData = { row(t) { op.rotation.z = Math.sin(t * 2.2 + seed) * 0.5; op.rotation.x = -0.5; v.userData.arms.forEach(a => (a.rotation.z = 0.9 + Math.sin(t * 2.2 + seed) * 0.4)); } };
  return g;
}

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const RNG = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// fired bricks, stretcher bond (tile ~ 2 m wide x 1 m high: 8 courses)
export function brickTexture(seed = 8, base = [178, 98, 62], mortar = '#cdb893') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 128);
  const R = RNG(seed);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
    const v = (R() - 0.5) * 40, x = k * 64 + (r % 2) * 32 + 2, y = r * 16 + 2;
    g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.7},${base[2] + v * 0.5})`; g.fillRect(x, y, 60, 12);
    g.fillStyle = 'rgba(255,230,200,0.18)'; g.fillRect(x, y, 60, 2);
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x, y + 10, 60, 2);
  }
  return mkTex(c);
}
// dusty ground with pebbles and tufts
export function groundTexture(seed = 3, base = '#cdb48c') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const R = RNG(seed);
  for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${150 + R() * 60},${120 + R() * 50},${80 + R() * 40},${0.25 + R() * 0.3})`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 22, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(80,60,40,0.75)' : 'rgba(250,238,210,0.8)'; g.fillRect(R() * 256, R() * 256, 1.5 + R() * 3, 1.5 + R() * 3); }
  for (let k = 0; k < 60; k++) { g.strokeStyle = 'rgba(110,130,60,0.6)'; g.lineWidth = 1.5; const x = R() * 256, y = R() * 256; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y - 4 - R() * 6); g.stroke(); } }
  return mkTex(c);
}
// paving bricks on edge (herringbone-ish blocks)
export function pavingTexture(seed = 4) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b89a74'; g.fillRect(0, 0, 128, 128);
  const R = RNG(seed);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) {
    const v = (R() - 0.5) * 34, vert = (r + k) % 2;
    g.fillStyle = `rgb(${172 + v},${112 + v * 0.7},${78 + v * 0.5})`;
    if (vert) { g.fillRect(k * 32 + 2, r * 16 + 1, 12, 14); g.fillRect(k * 32 + 17, r * 16 + 1, 12, 14); } else g.fillRect(k * 32 + 2, r * 16 + 2, 28, 12);
  }
  return mkTex(c);
}
// river water with ripples (scroll .offset to animate)
export function waterTexture(seed = 6, base = '#5f9fb8', al = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const R = RNG(seed);
  for (let k = 0; k < 260; k++) { g.strokeStyle = R() < 0.6 ? `rgba(220,240,250,${0.55 * al})` : `rgba(40,80,100,${0.35 * al})`; g.lineWidth = 1.5 + R() * 2; const x = R() * 256, y = R() * 256, w = 8 + R() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke(); }
  return mkTex(c);
}
// muddy brown flood/sludge water
export function mudWaterTexture(seed = 9) { return waterTexture(seed, '#8f7550', 0.75); }

// Moray helpers. withFollow / screenPlace / toScreen / inst / instBoxes / folk / grassTexture copied from
// kuelap-fortress/lib.js. Fieldstone, earth and strata textures and the llama are new.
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
export function toScreen(p, cam) { const v = p.clone().project(cam); return [v.x, v.y]; }

export function inst(parent, geo, material, n, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], rx?, ry?, rz?, c?}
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

// Iron Age islander in a wool tunic; faces +X. userData.walk(t, on), arms, legs, body, head
export function folk(kit, parent, tunic = 0x8a6a48, seed = 0, { skin = 0xc98d62, hair = 0x4a3020, legsC = 0x5a4a3a } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], legsC, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.78, 0.48], tunic, [0, 0.62, 0]);
  kit.box(body, [0.46, 0.08, 0.52], 0x5a3e26, [0, 0.82, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], tunic, [0, -0.6, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = 0; body.position.x = 0;
  };
  return g;
}
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
export function grassTexture(seed = 3, base = '#7fa25a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${60 + R() * 60},${110 + R() * 50},${40 + R() * 30},${0.2 + R() * 0.25})`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 20, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { g.strokeStyle = `rgba(${40 + R() * 90},${90 + R() * 80},${30 + R() * 40},0.7)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  return mkTex(c);
}
const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// Inca field-stone terrace wall: irregular rounded stones in rough courses (tile w x h px)
export function fieldstoneTexture(seed = 5, w = 256, h = 128, tone = [150, 132, 108]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#4a3e32'; g.fillRect(0, 0, w, h);
  const R = seeded(seed); const rows = 6, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -R() * 20;
    while (x < w) { const bw = 14 + R() * 26, v = (R() - 0.5) * 40, bh = rh * (0.75 + R() * 0.25);
      for (const dx of [0, w]) { const cx = x - dx + bw / 2, cy = r * rh + rh / 2;
        g.fillStyle = `rgb(${tone[0] + v},${tone[1] + v},${tone[2] + v - R() * 10})`; g.beginPath(); g.ellipse(cx, cy, bw / 2 - 1, bh / 2 - 1, (R() - 0.5) * 0.3, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,245,225,0.16)'; g.beginPath(); g.ellipse(cx - 1, cy - bh * 0.18, bw / 2 - 4, bh / 4, 0, 0, 7); g.fill(); }
      x += bw; }
  }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,120,60,${0.1 + R() * 0.2})`; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 5, 0, 7); g.fill(); }
  return mkTex(c);
}
// bare reddish-brown earth with pebbles
export function earthTexture(seed = 21, base = [150, 108, 74]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let k = 0; k < 400; k++) { const v = (R() - 0.5) * 50; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.6)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 3 + R() * 14, 2 + R() * 7, R() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 300; k++) { const v = 120 + R() * 80; g.fillStyle = `rgb(${v},${v - 10},${v - 25})`; g.beginPath(); g.arc(R() * 256, R() * 256, 0.8 + R() * 1.8, 0, 7); g.fill(); }
  return mkTex(c);
}
// ploughed field stripes
export function furrowTexture(seed = 31) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#8a6440'; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = 'rgba(60,40,22,0.6)'; g.fillRect(0, y, 256, 5); g.fillStyle = 'rgba(190,150,100,0.35)'; g.fillRect(0, y + 8, 256, 3); }
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${90 + R() * 80},${60 + R() * 60},${30 + R() * 30},0.5)`; g.fillRect(R() * 256, R() * 256, 2, 2); }
  return mkTex(c);
}
// gravel (front face of the strata block)
export function gravelTexture(seed = 41, base = [128, 120, 108], n = 900, rmax = 6) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base.map(v => v - 50)})`; g.fillRect(0, 0, 256, 128); const R = seeded(seed);
  for (let k = 0; k < n; k++) { const v = (R() - 0.5) * 60; g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; g.beginPath(); g.ellipse(R() * 256, R() * 128, 1 + R() * rmax, 1 + R() * rmax * 0.7, R() * 3, 0, 7); g.fill(); }
  return mkTex(c);
}
// porous rock with dark pores
export function porousTexture(seed = 51) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b8ae98'; g.fillRect(0, 0, 256, 128); const R = seeded(seed);
  for (let k = 0; k < 140; k++) { const v = (R() - 0.5) * 30; g.fillStyle = `rgba(${170 + v},${160 + v},${140 + v},0.7)`; g.beginPath(); g.ellipse(R() * 256, R() * 128, 6 + R() * 20, 3 + R() * 8, R() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(50,42,34,${0.5 + R() * 0.4})`; g.beginPath(); g.ellipse(R() * 256, R() * 128, 1 + R() * 3.5, 1 + R() * 2.5, R() * 3, 0, 7); g.fill(); }
  return mkTex(c);
}
// low-poly llama, faces +X; userData.walk(t)
export function llama(kit, parent, color = 0xf2ead8, seed = 0) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.5, 0.75, 0.65], color, [0, 1.35, 0]);
  kit.box(g, [0.32, 1.0, 0.32], color, [0.7, 2.05, 0]);
  kit.box(g, [0.5, 0.32, 0.32], color, [0.85, 2.6, 0]);
  for (const s of [1, -1]) kit.box(g, [0.08, 0.28, 0.08], 0x3a2a20, [0.68, 2.85, 0.1 * s]);
  kit.box(g, [0.3, 0.3, 0.2], color, [-0.8, 1.55, 0]);
  const legs = [];
  for (const [x, z] of [[0.55, 0.22], [0.55, -0.22], [-0.55, 0.22], [-0.55, -0.22]]) { const p = new THREE.Group(); p.position.set(x, 1.05, z); g.add(p); kit.box(p, [0.16, 1.05, 0.16], color, [0, -0.52, 0]); legs.push(p); }
  g.userData.walk = (t, sp = 6) => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + seed + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.4));
  return g;
}

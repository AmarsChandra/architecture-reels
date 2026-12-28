// Shali helpers. withFollow / screenPlace / toScreen / inst / instBoxes / folk copied from kuelap-fortress/lib.js.
// Sand, kershef, rock and salt textures, the palm and the camel are new.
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
const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// wind-rippled sand: strong light/dark ripple bands (gives the hook close detail)
export function sandTexture(seed = 3, base = [222, 190, 140], ripples = true) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let k = 0; k < 90; k++) { const v = (R() - 0.5) * 26; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`; g.beginPath(); g.arc(R() * 256, R() * 256, 8 + R() * 30, 0, 7); g.fill(); }
  if (ripples) for (let y = 0; y < 256; y += 8) { g.strokeStyle = 'rgba(150,105,60,0.55)'; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x / 256 * Math.PI * 2 * 2 + y * 0.3) * 3); g.stroke();
    g.strokeStyle = 'rgba(255,240,210,0.6)'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + 3 + Math.sin(x / 256 * Math.PI * 2 * 2 + y * 0.3) * 3); g.stroke(); }
  for (let k = 0; k < 900; k++) { const v = R() * 90; g.fillStyle = `rgba(${120 + v},${90 + v},${60 + v * 0.6},0.6)`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  return mkTex(c);
}
// kershef: lumpy salt-mud blocks set in mud, white salt specks. win = draw a dark window near the top
export function kershefTexture(seed = 5, { win = false, tone = [196, 172, 136] } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${tone[0] - 50},${tone[1] - 50},${tone[2] - 45})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let r = 0; r < 11; r++) { let x = -R() * 20; const y = r * 23.3;
    while (x < 256) { const bw = 18 + R() * 26, v = (R() - 0.5) * 34;
      g.fillStyle = `rgb(${tone[0] + v},${tone[1] + v},${tone[2] + v})`; g.beginPath(); g.ellipse(x + bw / 2, y + 11.5, bw / 2 - 1.5, 10 - R() * 2, (R() - 0.5) * 0.2, 0, 7); g.fill(); x += bw; } }
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,255,250,${0.35 + R() * 0.5})`; g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2); }
  if (win) { const wx = 70 + R() * 80; g.fillStyle = '#2a1f17'; g.fillRect(wx, 46, 34, 44); g.fillStyle = '#6a4a2a'; g.fillRect(wx - 6, 40, 46, 7); g.fillStyle = '#2a1f17'; g.fillRect(wx + 70 > 220 ? wx - 60 : wx + 70, 150, 22, 28); }
  return mkTex(c);
}
export function rockTexture(seed = 17, base = [168, 146, 112]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let k = 0; k < 260; k++) { const v = (R() - 0.5) * 50; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.7)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 18, 2 + R() * 8, R() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 40; k++) { g.strokeStyle = 'rgba(70,55,40,0.5)'; g.lineWidth = 1.5; g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 30; y += R() * 20; g.lineTo(x, y); } g.stroke(); }
  return mkTex(c);
}
// palm: trunk group (+x lean) with drooping fronds. Instanced builder: returns {trunks, fronds, dates} set via place(list)
export function palms(parent, kit, list, dm) {
  const N = list.length, NF = 8;
  const trunks = inst(parent, new THREE.CylinderGeometry(0.22, 0.34, 1, 6).translate(0, 0.5, 0), kit.mat(0x8a6a48), N);
  const fg = new THREE.BoxGeometry(1, 0.06, 0.5); fg.translate(0.5, 0, 0);
  const fronds = inst(parent, fg, new THREE.MeshStandardMaterial({ roughness: 0.9 }), N * NF);
  const col = new THREE.Color(), greens = [0x5b8a3a, 0x6f9a42, 0x4e7d36, 0x7aa64c];
  list.forEach(([x, y, z, h, v], i) => {
    const lean = (v - 0.5) * 0.25;
    dm.position.set(x, y, z); dm.rotation.set(0, v * 6, lean); dm.scale.set(1, h, 1); dm.updateMatrix(); trunks.setMatrixAt(i, dm.matrix);
    const tx = x - Math.sin(lean) * h * Math.cos(v * 6) * 0, ty = y + h * Math.cos(lean), tz = z;
    for (let f = 0; f < NF; f++) { const a = f / NF * Math.PI * 2 + v * 3, L = 3.2 + ((f * 7 + i) % 3) * 0.5;
      dm.position.set(tx - Math.sin(lean) * h, ty, tz); dm.rotation.set(0, a, -0.35 - ((f + i) % 3) * 0.15); dm.scale.set(L, 1, 1); dm.updateMatrix(); fronds.setMatrixAt(i * NF + f, dm.matrix);
      fronds.setColorAt(i * NF + f, col.setHex(greens[(f + i) % 4])); }
  });
  trunks.instanceMatrix.needsUpdate = true; fronds.instanceMatrix.needsUpdate = true; fronds.instanceColor.needsUpdate = true;
  return { trunks, fronds };
}
// camel facing +x, ~2.1 m at the hump. userData.walk(t)
export function camel(kit, parent, color = 0xc49a62) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  kit.box(body, [2.0, 0.9, 0.8], color, [0, 1.35, 0]);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), kit.mat(color)); hump.scale.set(1.2, 0.9, 0.8); hump.position.set(-0.1, 2.1, 0); hump.castShadow = true; body.add(hump);
  const neck = kit.box(body, [0.32, 1.1, 0.32], color, [1.15, 1.45, 0]); neck.rotation.z = -0.6;
  kit.box(body, [0.7, 0.32, 0.32], color, [1.65, 2.25, 0]);
  kit.box(body, [0.6, 0.18, 0.95], 0xb0402e, [-0.1, 1.9, 0]);   // saddle blanket
  const legs = [];
  for (const [dx, dz] of [[0.75, 0.28], [0.75, -0.28], [-0.75, 0.28], [-0.75, -0.28]]) { const piv = new THREE.Group(); piv.position.set(dx, 1.0, dz); body.add(piv); kit.box(piv, [0.18, 1.0, 0.18], color, [0, -1.0, 0]); legs.push(piv); }
  g.userData.walk = (t, sp = 4) => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4)); body.position.y = Math.abs(Math.sin(t * sp)) * 0.06; };
  return g;
}

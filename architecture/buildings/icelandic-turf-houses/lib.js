// Glaumbaer helpers. withFollow / screenPlace / toScreen / inst / instBoxes / folk copied from bahla-fort/lib.js.
// Turf, meadow, plank and rock textures, box UV scaling, sheep and horse are new.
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
// herringbone turf wall: tilted block rows (alternating lean) with thin strengur bands between. One tile = 2 m x 2 m
export function turfWallTexture(seed = 3, fresh = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = seeded(seed);
  g.fillStyle = fresh ? '#5a4a2e' : '#4a3c28'; g.fillRect(0, 0, 256, 256);
  const rows = 5, rh = 256 / rows, sh = rh * 0.2;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rh, lean = r % 2 ? 1 : -1;
    for (let x = -40; x < 300; x += 22) {
      const v = (R() - 0.5) * 30, gr = fresh ? 30 : 0;
      g.fillStyle = `rgb(${96 + v},${80 + v + gr},${50 + v * 0.6})`;
      g.beginPath(); g.moveTo(x, y0 + sh + 2); g.lineTo(x + 18, y0 + sh + 2); g.lineTo(x + 18 + lean * 18, y0 + rh - 2); g.lineTo(x + lean * 18, y0 + rh - 2); g.closePath(); g.fill();
      g.fillStyle = `rgba(${70 + v},${110 + v + gr},${50},0.85)`;   // grassy edge of each block
      g.beginPath(); g.moveTo(x, y0 + sh + 2); g.lineTo(x + 18, y0 + sh + 2); g.lineTo(x + 18 + lean * 4, y0 + sh + 7); g.lineTo(x + lean * 4, y0 + sh + 7); g.closePath(); g.fill();
    }
    // strengur band
    for (let x = 0; x < 256; x += 64) { const v = (R() - 0.5) * 24; g.fillStyle = `rgb(${88 + v},${104 + v},${56 + v * 0.5})`; g.fillRect(x, y0 + 1, 62, sh - 1); }
  }
  for (let k = 0; k < 900; k++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(40,30,18,0.5)' : 'rgba(150,170,90,0.45)'; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  return mkTex(c);
}
// grassy roof / meadow: mottled greens with blade strokes; tone shifts yellower for hay
export function grassTexture(seed = 5, base = [92, 128, 58], strokes = 1400) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = seeded(seed);
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 120; k++) { const v = (R() - 0.5) * 40; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v * 0.5},0.5)`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 24, 0, 7); g.fill(); }
  for (let k = 0; k < strokes; k++) { const v = R(); g.strokeStyle = v < 0.35 ? 'rgba(40,62,26,0.7)' : v < 0.8 ? 'rgba(150,180,90,0.6)' : 'rgba(190,180,110,0.6)'; g.lineWidth = 1.3; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 5, y - 4 - R() * 7); g.stroke(); }
  return mkTex(c);
}
// soil side of a cut turf block: brown with pale root threads, green top band
export function sodTexture(seed = 9) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = seeded(seed);
  g.fillStyle = '#5b4228'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#5f8a3a'; g.fillRect(0, 0, 128, 22);
  for (let k = 0; k < 200; k++) { g.fillStyle = 'rgba(140,190,80,0.7)'; g.fillRect(R() * 128, R() * 24, 1.5, 3); }
  for (let k = 0; k < 60; k++) { g.strokeStyle = 'rgba(214,190,140,0.75)'; g.lineWidth = 1; g.beginPath(); let x = R() * 128, y = 20 + R() * 10; g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (R() - 0.5) * 12; y += 6 + R() * 10; g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k < 300; k++) { const v = R() * 40; g.fillStyle = `rgba(${60 + v},${44 + v},${26 + v},0.6)`; g.fillRect(R() * 128, 22 + R() * 106, 2, 2); }
  return mkTex(c);
}
// weathered vertical planks with dark seams
export function plankTexture(seed = 13, base = [120, 104, 86]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = seeded(seed);
  for (let x = 0; x < 256; x += 21) { const v = (R() - 0.5) * 26; g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; g.fillRect(x, 0, 21, 256);
    for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(60,50,40,0.25)'; g.lineWidth = 1; g.beginPath(); const xx = x + 2 + R() * 17; g.moveTo(xx, 0); g.lineTo(xx + (R() - 0.5) * 4, 256); g.stroke(); }
    g.fillStyle = 'rgba(40,32,26,0.85)'; g.fillRect(x, 0, 2, 256); }
  return mkTex(c);
}
export function rockTexture(seed = 17, base = [120, 118, 112]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = seeded(seed);
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 260; k++) { const v = (R() - 0.5) * 50; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.7)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 18, 2 + R() * 8, R() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 400; k++) { g.fillStyle = 'rgba(30,30,30,0.5)'; g.fillRect(R() * 256, R() * 256, 2, 2); }
  return mkTex(c);
}
// scale a BoxGeometry's UVs so a texture tile covers `tile` metres on every face
export function boxUV(w, h, d, tile = 2) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return geo;
}
// sheep facing +x, userData.graze(t)
export function sheep(kit, parent, wool = 0xeeeae0, face = 0x2a2420) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(wool)); body.scale.set(1.3, 0.85, 0.85); body.position.y = 0.75; body.castShadow = true; g.add(body);
  const head = new THREE.Group(); head.position.set(0.62, 0.9, 0); g.add(head);
  kit.box(head, [0.36, 0.26, 0.24], face, [0.12, -0.13, 0]);
  const legs = []; for (const [x, z] of [[0.35, 0.18], [0.35, -0.18], [-0.35, 0.18], [-0.35, -0.18]]) { const l = kit.box(g, [0.1, 0.45, 0.1], face, [x, 0, z]); legs.push(l); }
  g.userData.graze = (t, s = 0) => { head.rotation.z = -0.6 + 0.25 * Math.sin(t * 2 + s); };
  return g;
}
// small stocky horse facing +x, userData.walk(t)
export function horse(kit, parent, coat = 0x8a5a36, mane = 0x2a1e16) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.6, 0.7, 0.6], coat, [0, 0.85, 0]);
  const neck = kit.box(g, [0.35, 0.8, 0.34], coat, [0.85, 1.25, 0]); neck.rotation.z = -0.5;
  kit.box(g, [0.6, 0.3, 0.3], coat, [1.2, 1.6, 0]).rotation.z = -0.4;
  kit.box(g, [0.5, 0.18, 0.12], mane, [0.85, 1.6, 0]).rotation.z = -0.9;
  kit.box(g, [0.12, 0.6, 0.12], mane, [-0.85, 0.75, 0]).rotation.z = 0.3;
  const legs = []; for (const [x, z] of [[0.6, 0.2], [0.6, -0.2], [-0.6, 0.2], [-0.6, -0.2]]) { const piv = new THREE.Group(); piv.position.set(x, 0.85, z); g.add(piv); kit.box(piv, [0.16, 0.85, 0.16], coat, [0, -0.85, 0]); legs.push(piv); }
  g.userData.walk = (t, on = true, sp = 5) => legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * sp + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35 : 0));
  return g;
}

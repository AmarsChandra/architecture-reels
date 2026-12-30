// Dogtrot house helpers. instBoxes / puffs / folk / withFollow / placeHud copied from queenslander-house/lib.js;
// log, stone, grass, dirt, shingle textures and the dog builder are new.
import * as THREE from 'three';

export function instBoxes(parent, material, list, cast = true, geo = new THREE.BoxGeometry(1, 1, 1)) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export function puffs(parent, n, color = 0x9a9a9a, { geo = new THREE.IcosahedronGeometry(0.5, 0), opacity = 1 } = {}) {
  const mt = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  const m = new THREE.InstancedMesh(geo, mt, n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
  const o = new THREE.Object3D();
  m.userData.update = (t, fn) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const r = fn(i, t); if (!r) continue;
      o.position.set(r[0], r[1], r[2]); o.rotation.set(i * 1.7 + t * 0.6, i * 0.9 + t * 0.4, 0); o.scale.setScalar(Math.max(0.001, r[3])); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

export function folk(kit, parent, tunic = 0x8a6a48, seed = 0, { skin = 0xa8704a, hair = 0x1e1610, legsC = 0x6a5038 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], skin, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.78, 0.48], tunic, [0, 0.62, 0]);
  kit.box(body, [0.46, 0.08, 0.52], 0x5a3e26, [0, 0.82, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(hair)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], tunic, [0, -0.3, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  return g;
}

// Follow shots: fn(t, u) -> {pos, look}; fov + punches honoured (from catalhoyuk/lib.js)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    dir.cam.updateMatrixWorld();
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

// Screen-anchored overlay: nx, ny in units of the horizontal half-width at distance `dist`
const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
export function placeHud(cam, sprite, nx, ny, hFrac, k = 1, dist = 20) {
  cam.updateMatrixWorld(); cam.getWorldDirection(_f);
  _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
  sprite.position.copy(cam.position).addScaledVector(_f, dist).addScaledVector(_r, nx * th).addScaledVector(_u, ny * th);
  const b = sprite.userData.hudBase || (sprite.userData.hudBase = sprite.scale.clone().divideScalar(sprite.scale.y));
  const s = Math.max(0.001, hFrac * 2 * th * k);
  sprite.scale.copy(b).multiplyScalar(s); sprite.visible = k > 0.001;
}

// ---------- dogtrot textures + builders (new) ----------
const mkTex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// hewn log bark: grain runs along u (the log length). 1 tile = 2 m along, full circumference across.
export function logTex(seed = 3, base = [138, 98, 62]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 64);
  for (let y = 0; y < 64; y++) { const v = 0.82 + 0.3 * Math.sin(y / 64 * Math.PI * 2 * 3 + r() * 0.4); g.fillStyle = `rgba(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0},0.55)`; g.fillRect(0, y, 256, 1); }
  for (let k = 0; k < 260; k++) { const d = r() < 0.5; g.fillStyle = d ? `rgba(60,38,20,${0.25 + r() * 0.35})` : `rgba(200,160,110,${0.2 + r() * 0.3})`; g.fillRect(r() * 256, r() * 64, 10 + r() * 40, 1 + r() * 1.5); }
  for (let k = 0; k < 6; k++) { const x = r() * 256, y = r() * 64; g.fillStyle = 'rgba(50,30,15,0.7)'; g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 2.5, 0, 0, 7); g.fill(); }
  return mkTex(c);
}
// chinking/daub between logs is just the wall core colour; stone chimney
export function stoneTex(seed = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#7a7268'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) { let x = -r() * 30; const y = row * 32;
    while (x < 256) { const w = 34 + r() * 36; const v = 140 + r() * 60 | 0; g.fillStyle = `rgb(${v},${v - 8 | 0},${v - 22 | 0})`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 6, 26, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 6, y + 5, w - 14, 4); x += w; } }
  return mkTex(c);
}
// wooden shakes (roof): rows along u, staggered
export function shakeTex(seed = 9, base = [120, 96, 74]) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 8; row++) { const y = row * 16; let x = (row % 2) * 8 - 8;
    while (x < 128) { const w = 10 + r() * 10; const v = 0.75 + r() * 0.45; g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`; g.fillRect(x + 1, y + 1, w - 2, 15); x += w; }
    g.fillStyle = 'rgba(30,20,10,0.55)'; g.fillRect(0, y + 14, 128, 2); }
  return mkTex(c);
}
export function grassTex(seed = 7, base = '#86ad55') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) { const d = r(); g.fillStyle = d < 0.5 ? `rgba(55,90,30,${0.3 + r() * 0.4})` : d < 0.98 ? `rgba(170,200,100,${0.3 + r() * 0.4})` : '#f2e08a'; g.fillRect(r() * 256, r() * 256, 2, 2 + r() * 3); }
  return mkTex(c);
}
export function dirtTex(seed = 8) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = '#b39468'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 3000; k++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(120,90,55,${0.3 + r() * 0.4})` : `rgba(215,190,150,${0.3 + r() * 0.4})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 2, 2); }
  return mkTex(c);
}
// horizontal boards (enclosure / modern siding)
export function boardTex(base = '#d9c7a4', seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = R0(seed);
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 8; k++) { const y = k * 16; g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y + 14, 128, 2); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y, 128, 2); }
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(90,60,30,${0.05 + r() * 0.08})`; g.fillRect(r() * 128, r() * 128, 8 + r() * 20, 1); }
  return mkTex(c);
}

// Friendly farm dog: faces +x. userData: { trot(t, k), wag(t), legs, tail, head, jaw }
export function dog(kit, parent, coat = 0xc08a4a, { patch = 0xf3e6d0, ear = 0x6a4426, scale = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const m = c => kit.mat(c, { roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 0.34), m(coat)); torso.position.y = 0.55; torso.castShadow = true; body.add(torso);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), m(patch)); chest.position.set(0.3, 0.5, 0); body.add(chest);
  const head = new THREE.Group(); head.position.set(0.5, 0.8, 0); body.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.28), m(coat)); skull.castShadow = true; head.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.18), m(patch)); snout.position.set(0.22, -0.06, 0); head.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.08), m(0x1a1410)); nose.position.set(0.33, -0.02, 0); head.add(nose);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.07), m(0xe86a7a)); tongue.position.set(0.27, -0.15, 0); tongue.rotation.z = -0.5; head.add(tongue);
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), m(0x1a1410)); e.position.set(0.15, 0.05, 0.09 * s); head.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 4, 3), kit.mat(0xffffff)); hl.position.set(0.18, 0.065, 0.1 * s); head.add(hl);
    const ea = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.05), m(ear)); ea.position.set(-0.04, 0.06, 0.16 * s); ea.rotation.x = 0.25 * s; head.add(ea); }
  const legs = [];
  for (const [x, z] of [[0.3, 0.11], [0.3, -0.11], [-0.32, 0.11], [-0.32, -0.11]]) { const p = new THREE.Group(); p.position.set(x, 0.45, z); body.add(p);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), m(x > 0 ? patch : coat)); l.position.y = -0.225; l.castShadow = true; p.add(l); legs.push(p); }
  const tail = new THREE.Group(); tail.position.set(-0.42, 0.66, 0); body.add(tail);
  const tm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), m(coat)); tm.position.y = 0.15; tail.add(tm); tail.rotation.z = 0.6;
  g.scale.setScalar(scale);
  g.userData = { body, head, legs, tail, tongue };
  g.userData.wag = (t, sp = 18) => { tail.rotation.x = Math.sin(t * sp) * 0.6; };
  g.userData.trot = (t, k = 1, sp = 12) => { legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55)); body.position.y = k * Math.abs(Math.sin(t * sp)) * 0.04; body.rotation.z = 0; head.rotation.z = k * Math.sin(t * sp * 2) * 0.05; };
  // lying down: legs folded forward, body lowered
  g.userData.lie = (k = 1) => { body.position.y = -0.36 * k; legs.forEach((l, i) => (l.rotation.z = (i < 2 ? 1.4 : 1.2) * k)); };
  return g;
}

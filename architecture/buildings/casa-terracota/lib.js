// Casa Terracota helpers. withFollow / screenPlace / toScreen / inst / villager copied from musgum-mud-huts/lib.js (originally kuelap/moray).
// Clay textures, ellipsoid surface frames, pot profile and fish lamp are new.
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

const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// dry floodplain earth with grass speckles
export function plainTexture(seed = 11) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c9a77a'; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let k = 0; k < 160; k++) { const v = (R() - 0.5) * 40; g.fillStyle = `rgba(${200 + v},${165 + v},${118 + v},0.5)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 6 + R() * 22, 3 + R() * 10, R() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 900; k++) { g.strokeStyle = `rgba(${120 + R() * 60},${120 + R() * 50},${60 + R() * 30},0.55)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 2 - R() * 4); g.stroke(); }
  for (let k = 0; k < 500; k++) { const v = 50 + R() * 140; g.fillStyle = `rgb(${v + 40},${v + 20},${v})`; g.beginPath(); g.arc(R() * 256, R() * 256, 0.8 + R() * 2.6, 0, 7); g.fill(); }
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(90,70,40,${0.2 + R() * 0.25})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 12, 2 + R() * 5, R() * 3, 0, 7); g.fill(); }
  return mkTex(c);
}
// smooth mud plaster with faint hand-smoothing strokes
export function mudTexture(seed = 3, base = [176, 128, 86]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let k = 0; k < 260; k++) { const v = (R() - 0.5) * 26; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.45)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 8 + R() * 26, 2 + R() * 5, (R() - 0.5) * 0.5, 0, 7); g.fill(); }
  for (let k = 0; k < 200; k++) { const v = 60 + R() * 40; g.fillStyle = `rgba(${v + 50},${v + 25},${v},0.5)`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  for (let k = 0; k < 900; k++) { const v = (R() - 0.5) * 90; g.strokeStyle = `rgba(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6},0.55)`; g.lineWidth = 1 + R() * 2.5; const x = R() * 256, y = R() * 256, l = 6 + R() * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (R() - 0.5) * 6, x + l, y + (R() - 0.5) * 4); g.stroke(); }
  for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(70,40,20,0.35)'; g.fillRect(0, y, 256, 3); g.fillStyle = 'rgba(255,230,190,0.25)'; g.fillRect(0, y + 3, 256, 2); }
  return mkTex(c);
}

// villager in a long tunic; faces +X. userData.walk(t, on), arms, legs, body, head
export function villager(kit, parent, cloth = 0xd9c7a0, seed = 0, { skin = 0x6b4630, wrap = null, legsC = 0x3a2e26 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.16, 0.74, 0.16], legsC, [0, -0.76, 0]); kit.box(piv, [0.24, 0.08, 0.16], 0x2a201a, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.88, 0.46], cloth, [0, 0.52, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.6, 0); body.add(headG);
  kit.box(body, [0.14, 0.12, 0.14], skin, [0, 1.38, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  if (wrap != null) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.16, 10), kit.mat(wrap)); w.position.y = 0.1; headG.add(w); }
  else { const h = new THREE.Mesh(new THREE.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), kit.mat(0x1a1410)); h.position.y = 0.01; headG.add(h); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.3, 0.28 * s); body.add(piv); kit.box(piv, [0.13, 0.58, 0.13], cloth, [0, -0.58, 0]); kit.box(piv, [0.11, 0.12, 0.11], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  return g;
}

// point + outward normal on an ellipsoid lobe {x,y,z,rx,ry,rz} at azimuth th, elevation ph
export function lobeFrame(L, th, ph, off = 0) {
  const c = Math.cos(ph), s = Math.sin(ph);
  const p = new THREE.Vector3(L.x + L.rx * c * Math.cos(th), L.y + L.ry * s, L.z + L.rz * c * Math.sin(th));
  const n = new THREE.Vector3(c * Math.cos(th) / L.rx, s / L.ry, c * Math.sin(th) / L.rz).normalize();
  p.addScaledVector(n, off);
  return { p, n };
}
// classic pot silhouette for a lathe, height h, max radius r
export function potProfile(h = 1, r = 0.5) {
  const P = [[0, 0], [0.55, 0], [0.8, 0.12], [1.0, 0.38], [0.95, 0.6], [0.7, 0.8], [0.5, 0.9], [0.55, 0.97], [0.62, 1.0], [0.5, 1.0]];
  return P.map(([x, y]) => new THREE.Vector2(x * r, y * h));
}
// tin-can fish lamp, nose along +X
export function fishLamp(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const tin = kit.mat(0xb9c2c8, { metalness: 0.6, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), tin); body.scale.set(1.5, 0.8, 0.45); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.4, 4), tin); tail.rotation.z = Math.PI / 2; tail.position.x = -0.62; tail.scale.z = 0.3; g.add(tail);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), kit.mat(0x222222)); e.position.set(0.32, 0.06, 0.14 * s); g.add(e); }
  for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.27 - k * 0.02, 0.018, 4, 12), kit.mat(0x8a5a3a, { metalness: 0.5 })); r.rotation.y = Math.PI / 2; r.position.x = 0.2 - k * 0.15; g.add(r); }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a })); glow.position.y = -0.2; g.add(glow);
  return g;
}

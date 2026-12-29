// Uyuni salt hotels helpers. withFollow / screenPlace / toScreen / inst / villager copied from casa-terracota/lib.js (originally musgum/kuelap/moray).
// Salt crust and layered-salt textures are new.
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

const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// white salt crust with polygon (hexagon) ridges, tileable
export function crustTexture(seed = 5) {
  const N = 512, c = document.createElement('canvas'); c.width = N; c.height = N; const g = c.getContext('2d'); const R = seeded(seed);
  g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 400; k++) { const v = 225 + R() * 25; g.fillStyle = `rgba(${v - 6},${v - 3},${v},0.35)`; g.beginPath(); g.ellipse(R() * N, R() * N, 4 + R() * 20, 3 + R() * 10, R() * 3, 0, 7); g.fill(); }
  // hex grid with jitter; 4 columns x 4 rows per tile (tileable because jitter is periodic)
  const cols = 4, rows = 4, w = N / cols, h = N / rows; const J = []; for (let i = 0; i <= cols * 2 + 2; i++) { J.push([]); for (let j = 0; j <= rows * 2 + 2; j++) J[i].push([(R() - 0.5) * 18, (R() - 0.5) * 18]); }
  const jit = (i, j) => J[((i % (cols * 2)) + cols * 2) % (cols * 2)][((j % (rows * 2)) + rows * 2) % (rows * 2)];
  const pt = (i, j) => { const x = i * w / 2, y = j * h / 2 + ((i % 2) ? h / 4 : 0); const d = jit(i, j); return [x + d[0], y + d[1]]; };
  g.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? 'rgba(255,255,255,0.95)' : 'rgba(150,160,175,0.55)'; g.lineWidth = pass ? 3 : 7;
    for (let i = -1; i <= cols * 2 + 1; i++) for (let j = -1; j <= rows * 2 + 1; j++) {
      if ((i + j) % 2) continue;
      const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1);
      for (const q of [b, d]) { g.beginPath(); g.moveTo(a[0] + (pass ? -1 : 1.5), a[1] + (pass ? -1.5 : 2)); g.lineTo(q[0] + (pass ? -1 : 1.5), q[1] + (pass ? -1.5 : 2)); g.stroke(); }
    }
  }
  for (let k = 0; k < 2500; k++) { const v = 200 + R() * 55; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(R() * N, R() * N, 1.5, 1.5); }
  return mkTex(c);
}
// salt block face: off-white with faint grey/beige strata lines (rainy-season layers)
export function blockTexture(seed = 9) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); const R = seeded(seed);
  g.fillStyle = '#efece4'; g.fillRect(0, 0, 128, 128);
  for (let y = 4; y < 128; y += 6 + R() * 10) { g.fillStyle = `rgba(${150 + R() * 40},${140 + R() * 40},${125 + R() * 30},${0.25 + R() * 0.35})`; g.fillRect(0, y, 128, 1 + R() * 3); }
  for (let k = 0; k < 500; k++) { const v = 215 + R() * 40; g.fillStyle = `rgba(${v},${v},${v},0.7)`; g.fillRect(R() * 128, R() * 128, 1.2, 1.2); }
  g.strokeStyle = 'rgba(120,110,100,0.35)'; g.lineWidth = 3; g.strokeRect(1, 1, 126, 126);
  return mkTex(c);
}
// thick layered salt seen in a cut face (strata)
export function strataTexture(seed = 13) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const R = seeded(seed);
  g.fillStyle = '#ebe7dc'; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 4 + R() * 14) { const v = R(); g.fillStyle = v < 0.3 ? 'rgba(120,105,90,0.45)' : v < 0.6 ? 'rgba(200,190,175,0.6)' : 'rgba(255,255,255,0.7)'; g.fillRect(0, y, 64, 1 + R() * 5); }
  return mkTex(c);
}

// Hwaseong helpers. withFollow / screenPlace / inst / instBoxes copied from hadrians-wall/lib.js;
// villager adapted from hanok-ondol/lib.js. Hip roof, pavilion, ox cart, geojunggi crane, kite, book, textures are new.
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

// Joseon worker in white/hemp clothes; faces +X. userData.walk(t, on), arms, legs, body
export function villager(kit, parent, jacket = 0xf1ede2, seed = 0, { hat = false, pants = 0xdcd6c8, band = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.18, 0.78, 0.18], pants, [0, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.55, 0.5], jacket, [0, 0.78, 0]);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0xd9a77a)); head.position.y = 1.52; head.castShadow = true; body.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(0x1d1a18)); hair.position.copy(head.position); body.add(hair);
  if (band) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10), kit.mat(0xffffff)); b.position.y = 1.58; body.add(b); }
  if (hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 14), kit.mat(0x161616)); brim.position.y = 1.62; body.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10), kit.mat(0x161616)); crown.position.y = 1.75; body.add(crown);
  }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.28, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.55, 0.14], jacket, [0, -0.55, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05; body.rotation.z = 0;
  };
  // leaning haul pose: arms forward, body tilted, legs stepping slowly
  g.userData.haul = (t, sp = 4) => {
    legs.forEach((l, i) => (l.rotation.z = Math.sin(t * sp + seed + i * Math.PI) * 0.45));
    arms.forEach(a => { a.rotation.z = 1.25; a.rotation.x = 0; });
    body.rotation.z = -0.35; body.position.y = 0;
  };
  return g;
}

// Korean hip roof: a 4-sided frustum scaled to a rectangle with a ridge, plus slightly upturned corners.
export function hipRoof(kit, parent, [w, d], h, color, y = 0, over = 1.2) {
  const g = new THREE.Group(); g.position.y = y; parent.add(g);
  const geo = new THREE.CylinderGeometry(0.5 * Math.SQRT2 * 0.35, 0.5 * Math.SQRT2, 1, 4, 1); geo.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(geo, kit.mat(color)); m.scale.set(w + over * 2, h, d + over * 2); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
  kit.box(g, [(w + over * 2) * 0.36, 0.35, 0.4], 0xe9e4da, [0, h - 0.05, 0]);   // white ridge
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const c = kit.box(g, [0.5, 0.25, 0.5], color, [sx * (w / 2 + over), 0.1, sz * (d / 2 + over)]); c.rotation.set(sz * 0.3, 0, -sx * 0.3);
  }
  return g;
}
// two-storey gate pavilion: wooden posts, red columns, green-ish beams, double roof
export function pavilion(kit, parent, [w, d], floors = 2, roofC = 0x3d4148) {
  const g = new THREE.Group(); parent.add(g);
  let y = 0;
  for (let f = 0; f < floors; f++) {
    const fw = w * (1 - f * 0.18), fd = d * (1 - f * 0.18), fh = f ? 3.0 : 3.6;
    kit.box(g, [fw, 0.3, fd], 0x8a6a4a, [0, y, 0]);
    const nx = Math.max(2, Math.round(fw / 2.6)), nz = Math.max(2, Math.round(fd / 2.6));
    for (let i = 0; i <= nx; i++) for (const sz of [1, -1]) kit.box(g, [0.35, fh, 0.35], 0xa2352a, [-fw / 2 + i * fw / nx, y + 0.3, sz * fd / 2]);
    for (let j = 1; j < nz; j++) for (const sx of [1, -1]) kit.box(g, [0.35, fh, 0.35], 0xa2352a, [sx * fw / 2, y + 0.3, -fd / 2 + j * fd / nz]);
    kit.box(g, [fw + 0.3, 0.6, fd + 0.3], 0x3f7a6a, [0, y + 0.3 + fh - 0.6, 0]);
    hipRoof(kit, g, [fw, fd], f === floors - 1 ? 2.6 : 1.4, roofC, y + 0.3 + fh, 1.3);
    y += 0.3 + fh + (f === floors - 1 ? 2.6 : 1.1);
  }
  g.userData.h = y;
  return g;
}

// Ox cart (bed toward +X). userData.roll(t, on)
export function oxCart(kit, parent, load = 0xb9b2a4) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 0.15, 1.5], 0x7a5434, [0, 0.8, 0]);
  for (const s of [1, -1]) kit.box(g, [2.6, 0.35, 0.08], 0x6a4428, [0, 0.95, s * 0.7]);
  const stone = kit.box(g, [1.6, 0.9, 1.1], load, [-0.2, 0.95, 0]);
  const wheels = [];
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 12), kit.mat(0x4a3220)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.62, s * 0.86); w.castShadow = true; g.add(w); wheels.push(w);
    kit.box(w, [1.0, 0.16, 0.1], 0x2e1e12, [0, 0, 0], { center: true }); }
  for (const s of [1, -1]) kit.box(g, [2.0, 0.08, 0.08], 0x6a4428, [2.2, 0.9, s * 0.4]);
  const ox = new THREE.Group(); ox.position.set(3.6, 0, 0); g.add(ox);
  kit.box(ox, [1.9, 0.95, 0.8], 0x8a5a32, [0, 0.8, 0]);
  kit.box(ox, [0.55, 0.55, 0.55], 0x7a4a28, [1.15, 1.25, 0]);
  for (const s of [1, -1]) { const h = kit.box(ox, [0.08, 0.35, 0.08], 0xeadfc8, [1.2, 1.5, s * 0.3]); h.rotation.x = s * 0.5; }
  const legs = [];
  for (const [dx, dz] of [[0.7, 0.28], [0.7, -0.28], [-0.7, 0.28], [-0.7, -0.28]]) { const p = new THREE.Group(); p.position.set(dx, 0.8, dz); ox.add(p); kit.box(p, [0.18, 0.8, 0.18], 0x6a4020, [0, -0.8, 0]); legs.push(p); }
  g.userData = { stone, roll(t, on = true) { wheels.forEach(w => (w.rotation.y = on ? -t * 2.5 : 0)); legs.forEach((l, i) => (l.rotation.z = on ? Math.sin(t * 6 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * 0.4 : 0)); } };
  return g;
}

// Geojunggi-style crane: wooden gantry with pulley blocks and two side winches. userData.set(liftY, t)
export function geojunggi(kit, parent, H = 9, span = 5) {
  const g = new THREE.Group(); parent.add(g);
  const wood = 0x9a7048, dark = 0x6a4a2c;
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const p = kit.box(g, [0.35, H + 0.6, 0.35], wood, [sx * span / 2, 0, sz * 1.4]); p.rotation.z = -sx * 0.06; p.rotation.x = sz * 0.06; }
  kit.box(g, [span + 0.8, 0.5, 0.5], dark, [0, H, 1.2]); kit.box(g, [span + 0.8, 0.5, 0.5], dark, [0, H, -1.2]);
  kit.box(g, [0.5, 0.5, 3.2], dark, [0, H + 0.4, 0]);
  for (const sx of [1, -1]) kit.box(g, [0.25, 0.25, 3.2], wood, [sx * span / 2, 1.0, 0]);
  const wheels = [];
  const pul = (x, y, z, r = 0.45) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 14), kit.mat(0xc49a5a)); w.rotation.x = Math.PI / 2; w.position.set(x, y, z); w.castShadow = true; g.add(w);
    kit.box(w, [r * 1.8, 0.2, 0.08], 0x5a3a20, [0, 0, 0], { center: true }); wheels.push(w); return w; };
  pul(-0.5, H - 0.4, 0); pul(0.5, H - 0.4, 0);
  const lowBlock = new THREE.Group(); g.add(lowBlock);
  const lw = []; for (const x of [-0.35, 0.35]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 14), kit.mat(0xc49a5a)); w.rotation.x = Math.PI / 2; w.position.set(x, 0, 0); lowBlock.add(w); lw.push(w); }
  kit.box(lowBlock, [1.2, 0.2, 0.4], dark, [0, -0.55, 0]);
  // winch drums on both sides with spoke handles
  const drums = [];
  for (const sx of [1, -1]) {
    const d = new THREE.Group(); d.position.set(sx * (span / 2 + 0.9), 1.4, 0); g.add(d);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.6, 12), kit.mat(0xb08654)); cyl.rotation.x = Math.PI / 2; cyl.castShadow = true; d.add(cyl);
    for (let k = 0; k < 4; k++) { const sp = kit.box(d, [0.12, 2.2, 0.12], dark, [0, 0, 1.0], { center: true }); sp.rotation.z = k * Math.PI / 4; }
    for (const sz of [1, -1]) kit.box(g, [0.3, 1.6, 0.3], wood, [sx * (span / 2 + 0.9), 0, sz * 1.5]);
    drums.push(d);
  }
  const ropes = [];
  const ropeMat = kit.mat(0xd8c49a);
  const rope = () => { const geo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6); geo.translate(0, 0.5, 0); const m = new THREE.Mesh(geo, ropeMat); g.add(m); ropes.push(m); return m; };
  const setRope = (m, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); m.position.copy(A); m.scale.set(1, Math.max(0.01, A.distanceTo(B)), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  const rp = [rope(), rope(), rope(), rope(), rope(), rope()];
  g.userData = {
    drums, lowBlock, wheels,
    set(y, t, spin = true) {
      lowBlock.position.set(0, y, 0);
      setRope(rp[0], [-0.85, y, 0], [-0.85, H - 0.4, 0]); setRope(rp[1], [0.85, y, 0], [0.85, H - 0.4, 0]);
      setRope(rp[2], [-0.15, y, 0], [-0.15, H - 0.4, 0]); setRope(rp[3], [0.15, y, 0], [0.15, H - 0.4, 0]);
      setRope(rp[4], [-0.95, H - 0.4, 0], [-(span / 2 + 0.9), 1.75, 0]); setRope(rp[5], [0.95, H - 0.4, 0], [span / 2 + 0.9, 1.75, 0]);
      const a = spin ? t * 3 : 0;
      drums.forEach((d, i) => (d.rotation.z = i ? a : -a)); wheels.forEach((w, i) => (w.rotation.y = (i % 2 ? 1 : -1) * a * 1.6)); lw.forEach(w => (w.rotation.y = a * 2));
    },
  };
  return g;
}

// Rectangular Korean shield kite with a centre hole. Canvas texture with colour bands.
export function kite(kit, parent, colA = '#d8453a', colB = '#2f5fa8', seed = 1) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#f6efe0'; x.fillRect(0, 0, 128, 160);
  x.fillStyle = colA; x.beginPath(); x.arc(64, 28, 22, 0, 7); x.fill();
  x.fillStyle = colB; x.fillRect(0, 120, 128, 40);
  x.fillStyle = colA; x.fillRect(0, 0, 10, 160); x.fillRect(118, 0, 10, 160);
  x.clearRect(0, 0, 0, 0);
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(64, 80, 22, 0, 7); x.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
  m.castShadow = true; parent.add(m);
  return m;
}

// Big open book: two page blocks and one turning page. userData.flip(k 0..1), page textures from canvases
export function book(kit, parent, W = 6, Dp = 8, texs = []) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [W * 2 + 0.6, 0.4, Dp + 0.6], 0x5a2e22, [0, 0, 0]);          // cover
  const mk = (tex) => new THREE.MeshStandardMaterial({ map: tex || null, color: 0xffffff, roughness: 0.95 });
  const left = new THREE.Mesh(new THREE.BoxGeometry(W, 0.5, Dp), [mk(), mk(), mk(texs[0]), mk(), mk(), mk()]); left.position.set(-W / 2 - 0.05, 0.65, 0); left.castShadow = left.receiveShadow = true; g.add(left);
  const right = new THREE.Mesh(new THREE.BoxGeometry(W, 0.5, Dp), [mk(), mk(), mk(texs[1]), mk(), mk(), mk()]); right.position.set(W / 2 + 0.05, 0.65, 0); right.castShadow = right.receiveShadow = true; g.add(right);
  const piv = new THREE.Group(); piv.position.set(0, 0.92, 0); g.add(piv);
  const pgGeo = new THREE.PlaneGeometry(W, Dp); pgGeo.rotateX(-Math.PI / 2); pgGeo.translate(W / 2, 0, 0);
  const front = new THREE.MeshStandardMaterial({ map: texs[2] || null, roughness: 0.95, side: THREE.FrontSide });
  const back = new THREE.MeshStandardMaterial({ map: texs[3] || null, roughness: 0.95, side: THREE.BackSide });
  const p1 = new THREE.Mesh(pgGeo, front), p2 = new THREE.Mesh(pgGeo, back); piv.add(p1, p2);
  g.userData = { left, right, piv, front, back, setPages(a, b) { left.material[2].map = a; right.material[2].map = b; left.material[2].needsUpdate = right.material[2].needsUpdate = true; } };
  g.userData.flip = k => { piv.rotation.z = k * Math.PI; piv.visible = k > 0.001 && k < 0.999; };
  return g;
}

// ---------- canvas textures ----------
const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
export function grassTexture(seed = 3, base = '#86a95c') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${60 + R() * 60},${110 + R() * 50},${40 + R() * 30},${0.2 + R() * 0.25})`; g.beginPath(); g.arc(R() * 256, R() * 256, 6 + R() * 20, 0, 7); g.fill(); }
  for (let k = 0; k < 1400; k++) { g.strokeStyle = `rgba(${40 + R() * 90},${90 + R() * 80},${30 + R() * 40},0.7)`; g.lineWidth = 1; const x = R() * 256, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - 3 - R() * 5); g.stroke(); }
  return mkTex(c);
}
// irregular big granite blocks in rough courses (tile ~ 3 m wide x 3 m high)
export function graniteTexture(seed = 5) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#6e675c'; g.fillRect(0, 0, 256, 256);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let y = 0;
  while (y < 256) {
    const h = 34 + R() * 26; let x = -R() * 60;
    while (x < 256) {
      const w = 44 + R() * 60, v = (R() - 0.5) * 36;
      for (const dx of [0, 256]) {
        g.fillStyle = `rgb(${190 + v},${182 + v},${166 + v})`; g.fillRect(x + dx + 2.5, y + 2.5, w - 5, Math.min(h, 256 - y) - 5);
        g.fillStyle = 'rgba(255,250,235,0.2)'; g.fillRect(x + dx + 2.5, y + 2.5, w - 5, 3);
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + dx + 2.5, y + h - 8, w - 5, 4);
      }
      x += w;
    }
    y += h;
  }
  return mkTex(c);
}
// small grey fired bricks (tile ~ 1 m)
export function brickTexture(seed = 8) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#7a766e'; g.fillRect(0, 0, 128, 128);
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const v = (R() - 0.5) * 22; g.fillStyle = `rgb(${168 + v},${166 + v},${160 + v})`; g.fillRect(k * 32 + (r % 2) * 16 + 1.5, r * 16 + 1.5, 29, 13); }
  return mkTex(c);
}
// dark grey roof tiles
export function tileTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#3a3e44'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = '#4c5158'; g.fillRect(x + 2, 0, 9, 128); }
  for (let y = 0; y < 128; y += 32) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, 128, 3); }
  return mkTex(c);
}
// book page: 'crane' | 'gate' | 'names' | 'coins' | 'arches' | 'wall'
export function pageTexture(kind) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f1e6cc'; g.fillRect(0, 0, 384, 512);
  g.strokeStyle = '#8a2a20'; g.lineWidth = 6; g.strokeRect(18, 18, 348, 476);
  g.strokeStyle = '#2a2420'; g.fillStyle = '#2a2420'; g.lineWidth = 6; g.lineCap = 'round';
  const L = (a, b, c2, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); };
  if (kind === 'crane') {
    L(90, 440, 110, 120); L(294, 440, 274, 120); L(90, 120, 294, 120); L(100, 380, 284, 380);
    for (const x of [160, 224]) { g.beginPath(); g.arc(x, 150, 22, 0, 7); g.stroke(); }
    L(150, 172, 150, 300); L(234, 172, 234, 300); g.strokeRect(140, 300, 104, 70);
    for (const x of [60, 324]) { g.beginPath(); g.arc(x, 400, 26, 0, 7); g.stroke(); L(x - 30, 400, x + 30, 400); L(x, 370, x, 430); }
  } else if (kind === 'gate') {
    g.strokeRect(70, 300, 244, 150); g.beginPath(); g.arc(192, 450, 50, Math.PI, 0); g.stroke();
    g.strokeRect(110, 220, 164, 80); L(70, 220, 192, 150); L(314, 220, 192, 150); L(110, 150, 274, 150);
    g.beginPath(); g.arc(192, 470, 150, Math.PI * 1.05, Math.PI * 1.95, false); g.stroke();
  } else if (kind === 'names') {
    for (let r = 0; r < 14; r++) { const y = 60 + r * 30; for (let k = 0; k < 3; k++) { g.fillRect(50 + k * 105, y, 40 + ((r * 7 + k * 3) % 5) * 9, 9); } g.fillStyle = '#8a2a20'; g.beginPath(); g.arc(330, y + 4, 7, 0, 7); g.fill(); g.fillStyle = '#2a2420'; }
  } else if (kind === 'coins') {
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const x = 90 + k * 102, y = 120 + r * 130; g.beginPath(); g.arc(x, y, 36, 0, 7); g.stroke(); g.strokeRect(x - 10, y - 10, 20, 20); }
  } else if (kind === 'arches') {
    L(40, 300, 344, 300); for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(62 + k * 43, 380, 18, Math.PI, 0); g.stroke(); }
    L(40, 380, 344, 380); g.strokeRect(150, 220, 84, 80); L(130, 220, 192, 180); L(254, 220, 192, 180);
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(40, 430 + k * 14); for (let x = 40; x < 344; x += 20) g.lineTo(x + 10, 430 + k * 14 + (x % 40 ? 4 : -4)); g.stroke(); }
  } else {
    for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) g.strokeRect(50 + k * 72 + (r % 2) * 30, 140 + r * 40, 66, 36);
    for (let k = 0; k < 6; k++) g.strokeRect(50 + k * 48, 100, 30, 34);
  }
  return mkTex(c);
}

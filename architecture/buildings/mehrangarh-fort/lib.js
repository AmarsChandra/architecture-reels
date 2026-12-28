// Mehrangarh helpers. withFollow / screenPlace / toScreen / inst / instBoxes / folk copied from kuelap-fortress/lib.js;
// elephant adapted from golconda-fort/lib.js; jaliTexture adapted from hawa-mahal/lib.js. Rock, sandstone,
// house-facade textures, rickshaw and roller skates are new.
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

// Person in a kurta with optional turban; faces +X. userData.walk(t, on), arms, legs, body, head
export function folk(kit, parent, top = 0xe8dcc0, seed = 0, { skin = 0xb57c55, turban = null, legsC = 0xece4d2 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.78, 0.11 * s); body.add(piv); kit.box(piv, [0.17, 0.74, 0.17], legsC, [0, -0.76, 0]); kit.box(piv, [0.24, 0.1, 0.18], 0x4a3626, [0.03, -0.78, 0]); legs.push(piv); }
  kit.box(body, [0.42, 0.86, 0.48], top, [0, 0.56, 0]);
  const headG = new THREE.Group(); headG.position.set(0, 1.58, 0); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(skin)); head.castShadow = true; headG.add(head);
  if (turban != null) { const tb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(turban)); tb.position.y = 0.04; tb.scale.y = 0.95; headG.add(tb); }
  else { const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), kit.mat(0x2a1c14)); hairM.position.set(-0.02, 0.02, 0); hairM.rotation.z = 0.35; headG.add(hairM); }
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), kit.mat(0x1a1a1a)); e.position.set(0.145, 0.03, 0.06 * s); headG.add(e); }
  const arms = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 1.32, 0.28 * s); body.add(piv); kit.box(piv, [0.14, 0.6, 0.14], top, [0, -0.6, 0]); kit.box(piv, [0.12, 0.12, 0.12], skin, [0, -0.66, 0]); arms.push(piv); }
  g.userData = { body, arms, legs, head: headG };
  g.userData.walk = (t, on = true, sp = 7) => {
    const k = on ? 1 : 0;
    legs.forEach((l, i) => (l.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI) * 0.5));
    arms.forEach((a, i) => { a.rotation.z = k * Math.sin(t * sp + seed + i * Math.PI + Math.PI) * 0.45; a.rotation.x = 0; });
    body.position.y = k * Math.abs(Math.sin(t * sp + seed)) * 0.05;
  };
  return g;
}

// Elephant facing +Z (from golconda-fort). userData.walk(t, on, sp), ears for flapping
export function elephant(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const skin = kit.mat(0x8f8a90), dark = kit.mat(0x6f6a70), ivory = kit.mat(0xf3ead6), cloth = kit.mat(0xd8453a), cloth2 = kit.mat(0xf2b632);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), skin); body.scale.set(1.25, 1.15, 1.9); body.position.y = 2.15; body.castShadow = true; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 2.7, 1.85); g.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), skin); hd.castShadow = true; head.add(hd);
  const ears = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(0.7 * s, 0.1, -0.2); head.add(piv);
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 1.0), dark); ear.position.set(0.1 * s, 0, -0.4); ear.castShadow = true; piv.add(ear); piv.userData.s = s; ears.push(piv);
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 8), ivory); tusk.position.set(0.3 * s, -0.6, 0.75); tusk.rotation.x = 1.9; head.add(tusk);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), kit.mat(0x111111)); eye.position.set(0.55 * s, 0.2, 0.55); head.add(eye);
  }
  const trunk = []; let prev = head;
  for (let k = 0; k < 6; k++) {
    const seg = new THREE.Group(); seg.position.set(0, k === 0 ? -0.3 : -0.38, k === 0 ? 0.7 : 0); prev.add(seg);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.26 - k * 0.03, 0.28 - k * 0.03, 0.42, 8), skin); m.position.y = -0.19; m.castShadow = true; seg.add(m);
    trunk.push(seg); prev = seg;
  }
  const legs = [];
  for (const [x, z] of [[0.7, 1.1], [-0.7, 1.1], [0.7, -1.1], [-0.7, -1.1]]) {
    const l = new THREE.Group(); l.position.set(x, 1.7, z); g.add(l);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 1.7, 10), skin); m.position.y = -0.85; m.castShadow = true; l.add(m);
    legs.push(l);
  }
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.0), cloth); blanket.position.set(0, 3.25, -0.1); g.add(blanket);
  for (const s of [1, -1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 2.0), cloth); side.position.set(1.3 * s, 2.8, -0.1); g.add(side); const tr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 2.05), cloth2); tr.position.set(1.32 * s, 2.32, -0.1); g.add(tr); }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), dark); tail.position.set(0, 2.0, -2.0); tail.rotation.x = 0.3; g.add(tail);
  g.userData = {
    head, trunk, legs, ears, body,
    walk(t, on = true, sp = 5, amp = 0.35) {
      legs.forEach((l, k) => (l.rotation.x = on ? Math.sin(t * sp + (k === 0 || k === 3 ? 0 : Math.PI)) * amp : 0));
      trunk.forEach((s, k) => (s.rotation.x = 0.12 + Math.sin(t * 2.2 - k * 0.5) * 0.12));
      ears.forEach(e => (e.rotation.y = e.userData.s * (0.2 + 0.25 * Math.sin(t * 3))));
      body.position.y = 2.15 + (on ? Math.abs(Math.sin(t * sp)) * 0.08 * amp / 0.35 : 0);
    },
  };
  return g;
}

// Three-wheeler (no markings); faces +X
export function rickshaw(kit, parent, body = 0x2e9e5b, roof = 0xf2c14e) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.6, 1.0, 1.4], body, [0, 0.35, 0]);
  kit.box(g, [2.2, 0.9, 1.45], roof, [-0.2, 1.3, 0]);
  kit.box(g, [2.4, 0.15, 1.5], 0x1d1d1d, [-0.2, 2.2, 0]);
  const wheels = [];
  for (const [dx, dz] of [[1.0, 0], [-0.9, 0.6], [-0.9, -0.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w); wheels.push(w);
  }
  return g;
}

// Pair of roller skates for Gus (local pigeon coords, feet at y~0, legs at z = +-0.15)
export function skates(kit, gus) {
  const g = new THREE.Group(); gus.add(g); const wheels = [];
  for (const s of [1, -1]) {
    kit.box(g, [0.5, 0.12, 0.16], 0xd8453a, [0.08, -0.06, 0.15 * s]);
    kit.box(g, [0.18, 0.16, 0.17], 0xf6f2e8, [0.02, 0.04, 0.15 * s]);
    for (const dx of [-0.12, 0.26]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), kit.mat(0xf2b632)); w.rotation.x = Math.PI / 2; w.position.set(dx, -0.14, 0.15 * s); g.add(w); wheels.push(w); }
  }
  g.position.y = 0.21; g.userData.wheels = wheels; return g;
}

const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

// Red-brown sandstone cliff: horizontal strata + cracks
export function rockTexture(seed = 17, base = [176, 112, 78]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let y = 0; y < 256; y += 6 + R() * 10) { const v = (R() - 0.5) * 40; g.fillStyle = `rgba(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6},0.8)`; g.fillRect(0, y, 256, 3 + R() * 7); }
  for (let k = 0; k < 220; k++) { const v = (R() - 0.5) * 50; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.6)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 4 + R() * 16, 2 + R() * 5, 0, 0, 7); g.fill(); }
  for (let k = 0; k < 50; k++) { g.strokeStyle = 'rgba(70,40,28,0.55)'; g.lineWidth = 1.5; g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 14; y += 6 + R() * 16; g.lineTo(x, y); } g.stroke(); }
  return mkTex(c);
}
// Coursed sandstone blocks in the same hue as the rock
export function sandstoneTexture(seed = 5, w = 256, h = 256, rows = 10, tone = [182, 116, 80]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#7a4a34'; g.fillRect(0, 0, w, h);
  const R = seeded(seed); const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -R() * 30; const y = r * rh;
    while (x < w) { const bw = 26 + R() * 40, v = (R() - 0.5) * 30;
      for (const dx of [0, w]) { g.fillStyle = `rgb(${tone[0] + v},${tone[1] + v * 0.8},${tone[2] + v * 0.6})`; g.fillRect(x - dx + 1.5, y + 1.5, bw - 3, rh - 3); g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(x - dx + 1.5, y + 1.5, bw - 3, 2); }
      x += bw; }
  }
  return mkTex(c);
}
// White-based house facade (tinted per instance): windows, door, ledge
export function houseTexture(seed = 3) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); const R = seeded(seed);
  g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 80; k++) { g.fillStyle = `rgba(0,0,0,${0.03 + R() * 0.05})`; g.fillRect(R() * 128, R() * 128, 4 + R() * 14, 3 + R() * 10); }
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 60, 128, 5);
  g.fillStyle = '#3a2a24';
  for (const [x, y] of [[14, 20], [54, 20], [94, 20], [14, 78], [94, 78]]) { g.fillRect(x, y, 20, 26); }
  g.fillRect(52, 84, 24, 44);
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 0, 128, 6);
  return mkTex(c);
}
// Pierced lattice (alpha holes) for jali screens: white stone with star/hex openings
export function jaliTexture(transparentHoles = true, cells = 8) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = transparentHoles ? '#000000' : '#3a2620';
  if (transparentHoles) g.globalCompositeOperation = 'destination-out';
  const cs = 256 / cells;
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const cx = x * cs + cs / 2, cy = y * cs + cs / 2, r = cs * 0.36;
    g.beginPath(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, rr = k % 2 ? r * 0.55 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
    g.beginPath(); g.arc(x * cs, y * cs, cs * 0.1, 0, 7); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function groundTexture(seed = 3, base = [196, 170, 130]) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256); const R = seeded(seed);
  for (let k = 0; k < 900; k++) { const v = (R() - 0.5) * 40; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.7)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 1 + R() * 5, 1 + R() * 3, R() * 3, 0, 7); g.fill(); }
  return mkTex(c);
}

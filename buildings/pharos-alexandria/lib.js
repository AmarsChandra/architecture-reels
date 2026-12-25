// Pharos of Alexandria helpers: materials, textures, animated sea, particles, ships, donkeys, houses,
// follow shots, HUD labels pinned to the frame, live (changing) labels, caption-band guard.
import * as THREE from 'three';

// ---------- flat-shaded cached materials
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- ashlar stone texture (running bond)
export function stoneTexture(rng, base, seed = 3, mortar = '#8a7c66') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let b = -1; b < 5; b++) {
    const x = b * 64 + (row % 2 ? 32 : 0), y = row * 32, v = (r() - 0.5) * 34;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`; g.fillRect(x + 2, y + 2, 60, 28);
    for (let s = 0; s < 4; s++) { g.fillStyle = `rgba(110,95,75,${0.08 + r() * 0.12})`; g.fillRect(x + 4 + r() * 50, y + 4 + r() * 20, 3 + r() * 7, 2 + r() * 4); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// ---------- animated low-poly sea patch (follows a centre point; heights from world coords)
export const waveH = (x, z, t) => Math.sin(0.16 * x + 2.6 * t) * 0.5 + Math.sin(0.21 * z - 0.09 * x + 3.1 * t) * 0.42 + Math.sin(0.31 * (x + z) + 4.0 * t) * 0.3 + Math.sin(0.47 * x - 0.35 * z + 5.2 * t) * 0.16;
export function seaPatch(parent, size = 360, seg = 100, color = 0x2f8fb5) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const nonIdx = geo.toNonIndexed();
  const pos = nonIdx.attributes.position, n = pos.count;
  const col = new Float32Array(n * 3); nonIdx.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const base = Float32Array.from(pos.array);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.4, metalness: 0.05, flatShading: true });
  const mesh = new THREE.Mesh(nonIdx, m); mesh.receiveShadow = true; parent.add(mesh);
  const cDeep = new THREE.Color(color), cFoam = new THREE.Color(0xf2f8fb), cMid = new THREE.Color(color).lerp(new THREE.Color(0x9fe0e6), 0.4);
  const cell = size / seg;
  mesh.userData.update = (t, cx, cz, level, amp) => {
    const ox = Math.round(cx / cell) * cell, oz = Math.round(cz / cell) * cell;
    mesh.position.set(ox, 0, oz);
    const a = pos.array;
    for (let i = 0; i < n; i++) {
      const x = base[i * 3] + ox, z = base[i * 3 + 2] + oz;
      const h = waveH(x, z, t) * amp;
      a[i * 3 + 1] = level + h;
      const hn = h / Math.max(amp, 0.01), f = Math.min(1, Math.max(0, (hn - 0.75) * 1.8));
      let A = cDeep, B = cMid, k = Math.min(1, Math.max(0, hn * 0.8 + 0.3));
      if (f > 0) { A = cMid; B = cFoam; k = f; }
      col[i * 3] = A.r + (B.r - A.r) * k; col[i * 3 + 1] = A.g + (B.g - A.g) * k; col[i * 3 + 2] = A.b + (B.b - A.b) * k;
    }
    pos.needsUpdate = true; nonIdx.attributes.color.needsUpdate = true; nonIdx.computeVertexNormals();
  };
  return mesh;
}

// ---------- deterministic particle bursts (one InstancedMesh). gravity < 0 = falls, > 0 = rises (smoke, bubbles)
export function particles(kit, parent, rngF, max = 900, color = 0xffffff, { gravity = -4.9, opacity = 1, geo = null } = {}) {
  const g = geo || new THREE.IcosahedronGeometry(0.35, 0);
  const mat = kit.mat(color, { unique: true, roughness: 0.7, transparent: opacity < 1, opacity }); mat.flatShading = true;
  const im = new THREE.InstancedMesh(g, mat, max); im.castShadow = false; im.count = 0; im.frustumCulled = false; parent.add(im);
  const bursts = [], d = new THREE.Object3D();
  // b = {t0, p:[x,y,z], dir:[x,y,z], n, speed, spread, life, size, floor, grow}
  im.userData.add = b => { const r = rngF(bursts.length * 31 + 7); b.parts = []; for (let i = 0; i < b.n; i++) b.parts.push({ dx: r() - 0.5, dy: r(), dz: r() - 0.5, s: 0.4 + r() * 0.9, dl: r() * (b.stagger ?? 0.25), sp: 0.6 + r() * 0.6 }); bursts.push(b); };
  im.userData.update = t => {
    let k = 0;
    for (const b of bursts) {
      const life = b.life ?? 1.6;
      if (t < b.t0 || t > b.t0 + life + (b.stagger ?? 0.25)) continue;
      for (const q of b.parts) {
        const dt = t - b.t0 - q.dl; if (dt < 0 || dt > life || k >= max) continue;
        const sp = b.speed * q.sp, sd = b.spread ?? 0.6;
        const vx = b.dir[0] * sp + q.dx * sd * sp, vy = b.dir[1] * sp + q.dy * sd * sp * 0.6, vz = b.dir[2] * sp + q.dz * sd * sp;
        const y = b.p[1] + vy * dt + 0.5 * gravity * dt * dt; if (y < (b.floor ?? -3)) continue;
        d.position.set(b.p[0] + vx * dt, y, b.p[2] + vz * dt);
        const s = (b.size ?? 1) * q.s * (b.grow ? (0.5 + 1.5 * dt / life) : (1 - 0.6 * dt / life)); d.scale.setScalar(Math.max(0.05, s)); d.rotation.set(dt * 3 + q.dx, dt * 2, 0); d.updateMatrix();
        im.setMatrixAt(k++, d.matrix);
      }
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.visible = k > 0;
  };
  return im;
}

// ---------- flickering fire (local origin at the base). Returns group with .update(t, k)
export function fire(kit, parent, size = 1) {
  const g = new THREE.Group(); parent.add(g);
  const cols = [[0xff5a1f, 0xff3a00], [0xff9a2a, 0xff7a00], [0xffe07a, 0xffc040]];
  const flames = [];
  for (let i = 0; i < 9; i++) {
    const [c, e] = cols[i % 3];
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 6), kit.mat(c, { unique: true, emissive: e, emissiveIntensity: 1.6, roughness: 1 }));
    const a = i * 2.4, r = (i % 3 === 2 ? 0.15 : 0.55) * (i < 3 ? 1 : 0.7);
    m.position.set(Math.cos(a) * r, 0.8, Math.sin(a) * r); m.castShadow = false; g.add(m); flames.push({ m, ph: i * 1.7, base: i % 3 === 2 ? 0.7 : 1.0 });
  }
  const logs = [];
  for (let i = 0; i < 5; i++) { const l = kit.rod(g, [Math.cos(i * 1.26) * 1.1, 0.15, Math.sin(i * 1.26) * 1.1], [-Math.cos(i * 1.26) * 0.3, 0.5, -Math.sin(i * 1.26) * 0.3], 0.16, 0, { material: fm(kit, 0x5a3a22) }); logs.push(l); }
  // additive glow sprite
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(0.4, 'rgba(255,150,60,0.5)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.y = 1.0; glow.scale.setScalar(6); g.add(glow);
  g.scale.setScalar(size);
  g.userData = { glow, flames };
  g.userData.update = (t, k = 1) => {
    flames.forEach(f => { const s = f.base * k * (0.75 + 0.35 * Math.sin(t * 13 + f.ph) + 0.15 * Math.sin(t * 29 + f.ph * 2)); f.m.scale.set(Math.max(0.01, k), Math.max(0.01, s * 1.3), Math.max(0.01, k)); f.m.position.y = 0.8 * s; f.m.rotation.y = t * 2 + f.ph; });
    glow.scale.setScalar(Math.max(0.01, 6 * k * (0.9 + 0.1 * Math.sin(t * 17))));
  };
  return g;
}

// ---------- Greek merchant ship (local forward = +x)
export function merchantShip(kit, parent, hullC = 0x6b4426, sailC = 0xf2e6c8) {
  const g = new THREE.Group(); parent.add(g);
  const hull = fm(kit, hullC), dark = fm(kit, 0x3e2614), sail = fm(kit, sailC), stripe = fm(kit, 0xb8442e), deck = fm(kit, 0xb48a5c);
  kit.box(g, [20, 2.8, 6], 0, [0, -1.6, 0], { material: hull });
  const bow = kit.box(g, [5, 2.4, 4.4], 0, [11, -1.0, 0], { material: hull }); bow.rotation.z = 0.35;
  const stern = kit.box(g, [5, 2.4, 4.6], 0, [-11, -0.6, 0], { material: hull }); stern.rotation.z = -0.5;
  kit.rod(g, [-13, 0.8, 0], [-15.5, 4.8, 0], 0.3, 0, { material: dark });      // curled stern post
  kit.box(g, [20.2, 0.5, 6.1], 0, [0, 0.9, 0], { material: stripe });
  kit.box(g, [19, 0.2, 5.6], 0, [0, 1.0, 0], { material: deck });
  kit.box(g, [4, 1.8, 4.2], 0, [-7, 1.1, 0], { material: fm(kit, 0x8a5a36) });   // deckhouse
  kit.rod(g, [0, 1, 0], [0, 15, 0], 0.32, 0, { material: dark });
  kit.rod(g, [0, 13.6, -6.5], [0, 13.6, 6.5], 0.18, 0, { material: dark });       // yard
  const sl = kit.box(g, [0.25, 9.5, 12.5], 0, [0.35, 4.2, 0], { material: sail });
  kit.box(g, [0.27, 1.2, 12.5], 0, [0.36, 8.0, 0], { material: stripe });
  for (const s of [1, -1]) kit.rod(g, [-10, 0.8, 2.8 * s], [-12.5, -2.2, 3.4 * s], 0.22, 0, { material: dark }); // steering oars
  const crew = []; for (let k = 0; k < 4; k++) crew.push(kit.person(g, [-3 + k * 3.2, 1.1, (k % 2 ? 1.6 : -1.6)], 0.95));
  g.userData = { sail: sl, crew };
  return g;
}

// ---------- small harbour boat with rowers (local forward = +x)
export function rowBoat(kit, parent, n = 3) {
  const g = new THREE.Group(); parent.add(g);
  const wood = fm(kit, 0x8a5a36), dark = fm(kit, 0x5e3b22);
  kit.box(g, [7, 0.9, 2.2], 0, [0, -0.4, 0], { material: wood });
  const bow = kit.box(g, [1.8, 0.8, 1.6], 0, [3.9, -0.2, 0], { material: wood }); bow.rotation.z = 0.35;
  const oars = [], rowers = [];
  for (let k = 0; k < n; k++) {
    const x = -2 + k * 1.8; rowers.push(kit.person(g, [x, 0.1, 0], 0.85));
    for (const s of [-1, 1]) { const o = new THREE.Group(); o.position.set(x + 0.2, 0.7, s * 1.05); g.add(o); kit.rod(o, [0, 0, 0], [0, 0, 3.2 * s], 0.05, 0, { material: dark }); o.userData.s = s; oars.push(o); }
  }
  g.userData = { oars, rowers };
  return g;
}
export function animRow(b, t) {
  b.userData.oars.forEach(o => { const a = Math.sin(t * 4.2), s = o.userData.s; o.rotation.set(s * (0.35 + 0.15 * Math.cos(t * 4.2)), a * 0.5, 0); });
  b.userData.rowers.forEach(p => (p.rotation.z = Math.sin(t * 4.2 + 0.3) * 0.25));
}

// ---------- pack donkey with fuel bundles (local forward = +x). .walk(t)
export function donkey(kit, parent, rngF) {
  const g = new THREE.Group(); parent.add(g);
  const fur = fm(kit, 0x8c7b6b), dark = fm(kit, 0x4a3e34), wood = fm(kit, 0x7a5232), rope = fm(kit, 0xd8c79a);
  kit.box(g, [1.7, 0.8, 0.7], 0, [0, 0.9, 0], { material: fur });
  const neck = kit.box(g, [0.45, 0.8, 0.4], 0, [0.85, 1.35, 0], { material: fur }); neck.rotation.z = -0.5;
  kit.box(g, [0.75, 0.4, 0.38], 0, [1.25, 1.85, 0], { material: fur });
  for (const s of [1, -1]) { const e = kit.box(g, [0.1, 0.45, 0.1], 0, [1.05, 2.1, 0.12 * s], { material: dark }); e.rotation.x = 0.3 * s; }
  const legs = [];
  for (const [x, z] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) { const p = new THREE.Group(); p.position.set(x, 0.95, z); g.add(p); kit.box(p, [0.16, 0.95, 0.16], 0, [0, -0.95, 0], { material: dark }); legs.push(p); }
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.3, 7), wood); b.rotation.z = Math.PI / 2; b.position.set(-0.05, 1.35, 0.5 * s); b.castShadow = true; g.add(b); kit.box(g, [0.1, 0.62, 0.64], 0, [-0.05, 1.04, 0.5 * s], { material: rope }); }
  const ph = rngF() * 6;
  g.userData.walk = t => { legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 7 + ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45)); g.children[0].position.y = 0.9 + Math.abs(Math.sin(t * 7 + ph)) * 0.05; };
  return g;
}

// ---------- low Hellenistic house (flat roof)
export function house(kit, parent, [x, z], w, d, h, wallC, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], 0, [0, 0, 0], { material: fm(kit, wallC) });
  kit.box(g, [w + 0.6, 0.5, d + 0.6], 0, [0, h, 0], { material: fm(kit, 0xd9c7a2) });
  kit.box(g, [1.2, 1.9, 0.2], 0, [w * 0.2, 0, d / 2 + 0.05], { material: fm(kit, 0x4a3a2a) });
  return g;
}
export function palm(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  kit.rod(g, [0, 0, 0], [0.4, 7, 0], 0.22, 0, { material: fm(kit, 0x8a6a4a), shadow: true });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const l = kit.box(g, [3.2, 0.12, 0.8], 0, [0.4 + Math.cos(a) * 1.4, 6.8, Math.sin(a) * 1.4], { material: fm(kit, 0x5f9a45) }); l.rotation.y = -a; l.rotation.z = -0.35; }
  return g;
}

// ---------- follow shots: fn(t,u) -> {pos, look}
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

// ---------- text sprite whose text can change (counters)
export function liveLabel(parent, [x, y, z], worldH = 4, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)', maxChars = 10 } = {}) {
  const c = document.createElement('canvas'), px = 160; c.width = Math.ceil(px * 0.72 * maxChars) + 80; c.height = px * 1.5;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// keep a world-anchored sprite (bubble) out of the caption band (NDC y in [lo, hi])
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

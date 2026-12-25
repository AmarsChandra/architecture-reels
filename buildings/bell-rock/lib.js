// Bell Rock helpers: tower profile, dovetailed course geometry, animated sea, spray, boats,
// follow shots, HUD labels, caption-band guard.
import * as THREE from 'three';

// ---------- tower dimensions (metres). Tower centre at the origin.
export const MH = 30.5;           // masonry height (100 ft)
export const NC = 30;             // drawn courses
export const CH = MH / NC;        // course height
export const SOLID = 9;           // solid courses (~9 m)
export const R0 = 6.4, R1 = 2.3;  // base radius (42 ft dia), top radius (15 ft dia)
export const radiusAt = y => R1 + (R0 - R1) * Math.pow(Math.max(0, 1 - y / MH), 2.0);

// ---------- materials
const M = {};
export const fm = (kit, c, o = {}) => { const k = c + JSON.stringify(o); if (!M[k]) { M[k] = kit.mat(c, { unique: true, ...o }); M[k].flatShading = true; } return M[k]; };

// ---------- dovetailed course: ring of `n` sector blocks with a tab on one end and a notch on the other.
// Returns shape (XY plane, extruded along +Z, rotate -PI/2 about X to stand up).
export function dovetailShape(r0, r1, a0, a1) {
  const rm = (r0 + r1) / 2, w1 = (r1 - r0) * 0.14, w2 = (r1 - r0) * 0.26, dt = (a1 - a0) * 0.22;
  const P = (r, a) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  const s = new THREE.Shape(), arc = (r, from, to, steps = 6) => { for (let i = 0; i <= steps; i++) { const p = P(r, from + (to - from) * i / steps); s.lineTo(p.x, p.y); } };
  const p0 = P(r0, a0); s.moveTo(p0.x, p0.y);
  arc(r0, a0, a1);
  for (const [r, a] of [[rm - w1, a1], [rm - w2, a1 + dt], [rm + w2, a1 + dt], [rm + w1, a1], [r1, a1]]) { const p = P(r, a); s.lineTo(p.x, p.y); }
  arc(r1, a1, a0);
  for (const [r, a] of [[rm + w1, a0], [rm + w2, a0 + dt], [rm - w2, a0 + dt], [rm - w1, a0], [r0, a0]]) { const p = P(r, a); s.lineTo(p.x, p.y); }
  return s;
}
export function dovetailGeo(r0, r1, a0, a1, h) {
  const g = new THREE.ExtrudeGeometry(dovetailShape(r0, r1, a0, a1), { depth: h * 0.97, bevelEnabled: false, curveSegments: 2 });
  g.rotateX(-Math.PI / 2); // extrusion now along +Y
  g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c);
  g.translate(-c.x, 0, -c.z); g.scale(0.965, 1, 0.965); g.translate(c.x, 0, c.z);
  g.computeVertexNormals(); return g;
}
// a full ring course: outer ring of n dovetailed blocks + inner ring + centre stone (if solid)
export function courseBlocks(r, h, solid, nOuter = 12) {
  const list = [];
  const rIn = solid ? r * 0.55 : r * 0.62;
  const off = Math.random ? 0 : 0;
  for (let i = 0; i < nOuter; i++) { const a0 = i / nOuter * Math.PI * 2, a1 = (i + 1) / nOuter * Math.PI * 2; list.push({ geo: dovetailGeo(rIn, r, a0, a1, h), mid: (a0 + a1) / 2, ring: 0 }); }
  if (solid) {
    const nIn = 6, rc = r * 0.2;
    for (let i = 0; i < nIn; i++) { const a0 = i / nIn * Math.PI * 2 + 0.3, a1 = (i + 1) / nIn * Math.PI * 2 + 0.3; list.push({ geo: dovetailGeo(rc, rIn - 0.04, a0, a1, h), mid: (a0 + a1) / 2, ring: 1 }); }
    const c = new THREE.CylinderGeometry(rc - 0.04, rc - 0.04, h * 0.97, 8); c.translate(0, h * 0.485, 0); list.push({ geo: c, mid: 0, ring: 2 });
  }
  return list;
}

// ---------- stone texture for the tower shell (running bond of ashlar blocks)
export function stoneTexture(rng, base, seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = '#6d6259'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) for (let b = -1; b < 5; b++) {
    const x = b * 64 + (row % 2 ? 32 : 0), y = row * 64, v = (r() - 0.5) * 30;
    g.fillStyle = `rgb(${base[0] + v | 0},${base[1] + v | 0},${base[2] + v | 0})`; g.fillRect(x + 2, y + 2, 60, 60);
    for (let s = 0; s < 6; s++) { g.fillStyle = `rgba(90,80,70,${0.08 + r() * 0.1})`; g.fillRect(x + 4 + r() * 50, y + 4 + r() * 50, 3 + r() * 6, 2 + r() * 4); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// ---------- animated low-poly sea patch (follows a centre point; heights from world coords)
export function seaPatch(parent, size = 420, seg = 105, color = 0x3f86ad) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const nonIdx = geo.toNonIndexed(); // flat shading friendly
  const pos = nonIdx.attributes.position, n = pos.count;
  const col = new Float32Array(n * 3); nonIdx.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const base = Float32Array.from(pos.array);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.45, metalness: 0.05, flatShading: true });
  const mesh = new THREE.Mesh(nonIdx, m); mesh.receiveShadow = true; parent.add(mesh);
  const cDeep = new THREE.Color(color), cFoam = new THREE.Color(0xf2f8fb), cMid = new THREE.Color(color).lerp(new THREE.Color(0x9fd3e6), 0.35);
  const cell = size / seg;
  mesh.userData.update = (t, cx, cz, level, amp, extra = null) => {
    const ox = Math.round(cx / cell) * cell, oz = Math.round(cz / cell) * cell;
    mesh.position.set(ox, 0, oz);
    const a = pos.array;
    for (let i = 0; i < n; i++) {
      const x = base[i * 3] + ox, z = base[i * 3 + 2] + oz;
      let h = waveH(x, z, t) * amp;
      if (extra) h += extra(x, z, t);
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
export const waveH = (x, z, t) => Math.sin(0.16 * x + 2.6 * t) * 0.5 + Math.sin(0.21 * z - 0.09 * x + 3.1 * t) * 0.42 + Math.sin(0.31 * (x + z) + 4.0 * t) * 0.3 + Math.sin(0.47 * x - 0.35 * z + 5.2 * t) * 0.16;

// ---------- spray: deterministic particle bursts drawn with one InstancedMesh
export function spray(kit, parent, rngF, max = 900) {
  const geo = new THREE.IcosahedronGeometry(0.35, 0);
  const mat = kit.mat(0xffffff, { unique: true, roughness: 0.6 }); mat.flatShading = true;
  const im = new THREE.InstancedMesh(geo, mat, max); im.castShadow = false; im.count = 0; parent.add(im);
  const bursts = [], d = new THREE.Object3D();
  // b = {t0, p:[x,y,z], dir:[x,y,z], n, speed, spread, life, size}
  im.userData.add = b => { const r = rngF(bursts.length * 31 + 7); b.parts = []; for (let i = 0; i < b.n; i++) b.parts.push({ dx: r() - 0.5, dy: r(), dz: r() - 0.5, s: 0.4 + r() * 0.9, dl: r() * 0.25, sp: 0.6 + r() * 0.6 }); bursts.push(b); };
  im.userData.update = t => {
    let k = 0;
    for (const b of bursts) {
      const life = b.life ?? 1.6;
      for (const q of b.parts) {
        const dt = t - b.t0 - q.dl; if (dt < 0 || dt > life || k >= max) continue;
        const sp = b.speed * q.sp, sd = b.spread ?? 0.6;
        const vx = b.dir[0] * sp + q.dx * sd * sp, vy = b.dir[1] * sp + q.dy * sd * sp * 0.6, vz = b.dir[2] * sp + q.dz * sd * sp;
        const y = b.p[1] + vy * dt - 4.9 * dt * dt; if (y < (b.floor ?? -3)) continue;
        d.position.set(b.p[0] + vx * dt, y, b.p[2] + vz * dt);
        const s = (b.size ?? 1) * q.s * (1 - 0.6 * dt / life); d.scale.setScalar(Math.max(0.05, s)); d.rotation.set(dt * 3 + q.dx, dt * 2, 0); d.updateMatrix();
        im.setMatrixAt(k++, d.matrix);
      }
    }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.visible = k > 0;
  };
  return im;
}

// ---------- rowing boat (local forward = +x)
export function rowBoat(kit, parent, n = 3) {
  const g = new THREE.Group(); parent.add(g);
  const wood = fm(kit, 0x8a5a36), dark = fm(kit, 0x5e3b22);
  kit.box(g, [6.2, 0.8, 1.9], 0, [0, -0.3, 0], { material: wood });
  const bow = kit.box(g, [1.6, 0.7, 1.4], 0, [3.5, -0.2, 0], { material: wood }); bow.rotation.z = 0.35;
  kit.box(g, [6.3, 0.12, 2.0], 0, [0, 0.45, 0], { material: dark });
  const oars = [], rowers = [];
  for (let k = 0; k < n; k++) {
    const x = -1.6 + k * 1.6; rowers.push(kit.person(g, [x, 0.1, 0], 0.85));
    for (const s of [-1, 1]) { const o = new THREE.Group(); o.position.set(x + 0.2, 0.8, s * 0.95); g.add(o); kit.rod(o, [0, 0, 0], [0, 0, 3.2 * s], 0.05, 0, { material: dark }); o.userData.s = s; oars.push(o); }
  }
  g.userData = { oars, rowers };
  return g;
}
export function animRow(b, t) {
  b.userData.oars.forEach(o => { const a = Math.sin(t * 4.2), s = o.userData.s; o.rotation.set(s * (0.35 + 0.15 * Math.cos(t * 4.2)), a * 0.5, 0); });
  b.userData.rowers.forEach((p, i) => (p.rotation.z = Math.sin(t * 4.2 + 0.3) * 0.25));
}

// ---------- sailing ship (local forward = +x)
export function ship(kit, parent, hullC = 0x3b2a20) {
  const g = new THREE.Group(); parent.add(g);
  const hull = fm(kit, hullC), deck = fm(kit, 0xb48a5c), sail = fm(kit, 0xf4ecda), mast = fm(kit, 0x6b4a2e), stripe = fm(kit, 0xe9d9b0);
  kit.box(g, [24, 3.2, 6.4], 0, [0, -1.6, 0], { material: hull });
  kit.box(g, [24.2, 0.5, 6.5], 0, [0, 0.6, 0], { material: stripe });
  const bow = kit.box(g, [6, 2.6, 4.6], 0, [13, -0.8, 0], { material: hull }); bow.rotation.z = 0.32;
  kit.box(g, [5, 2.2, 6.4], 0, [-10, 1, 0], { material: hull });
  kit.box(g, [23, 0.2, 6], 0, [0, 1.0, 0], { material: deck });
  kit.rod(g, [17, 1.5, 0], [24, 5, 0], 0.15, 0, { material: mast });
  const sails = [];
  for (const [x, h] of [[5, 20], [-4, 17]]) {
    kit.rod(g, [x, 0.8, 0], [x, h, 0], 0.32, 0, { material: mast });
    for (const [y, w, hh] of [[h * 0.35, 9, 5.5], [h * 0.68, 7, 4.5]]) { const s = kit.box(g, [0.25, hh, w], 0, [x + 0.4, y, 0], { material: sail }); sails.push(s); }
  }
  const jib = kit.box(g, [0.2, 6, 5], 0, [14, 7, 0], { material: sail }); jib.rotation.x = 0; jib.rotation.y = Math.PI / 2; jib.scale.set(1, 1, 0.6);
  const crew = []; for (let k = 0; k < 4; k++) crew.push(kit.person(g, [-6 + k * 4, 1.1, (k % 2 ? 1.5 : -1.5)], 0.95));
  g.userData = { sails, crew };
  return g;
}

// ---------- simple gabled house (sandstone town)
export function house(kit, parent, [x, z], w, d, h, wallC, roofC, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  kit.box(g, [w, h, d], 0, [0, 0, 0], { material: fm(kit, wallC) });
  const roofG = new THREE.CylinderGeometry(0.01, d * 0.62, w, 3, 1); roofG.rotateZ(Math.PI / 2);
  const roof = new THREE.Mesh(roofG, fm(kit, roofC)); roof.scale.set(1, 0.7, 1); roof.position.y = h + d * 0.2; roof.rotation.x = Math.PI / 6 * 0; roof.castShadow = true; g.add(roof);
  kit.box(g, [0.8, 1.6, 0.8], 0, [w * 0.3, h + d * 0.25, 0], { material: fm(kit, 0x7a6a5e) });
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

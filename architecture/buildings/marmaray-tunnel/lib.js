// Marmaray helpers. withFollow, bandGuard, liveLabel, colorGeo/colorMesh, ship, ferry, trainCar, tbm and speckleTex
// are copied from channel-tunnel/lib.js (which adapted them from oresund-bridge / louvre-pyramid). Own additions at the end:
// fish, particle field, immersed tube segment, catamaran rig, wooden wreck, dome + minaret.
import * as THREE from 'three';

// ---------- follow shots + hooks that run after the camera is placed ----------
export function withFollow(dir) {
  const base = dir.apply.bind(dir), after = [];
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      // keep punch zoom working on follow shots (base already set fov)
    }
    dir.cam.updateMatrixWorld(); dir.cam.updateProjectionMatrix();
    after.forEach(f => f(t));
    return i;
  };
  dir.follow = (t0, fn) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  dir.after = f => after.push(f);
  return dir;
}

// ---------- keep overlay sprites out of the caption band (NDC y in [-band, band]) ----------
// Runs after the camera is set. Restores its own shift each frame so nothing accumulates.
export function bandGuard(camera, sprites, band = 0.2) {
  const f = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3(), wp = new THREE.Vector3();
  return () => {
    camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const s of sprites) {
      const U = s.userData;
      if (U._bgShift && s.position.equals(U._bgShift)) s.position.copy(U._bgBase);
      if (!s.visible) continue;
      U._bgBase = s.position.clone();
      s.updateMatrixWorld(); wp.setFromMatrixPosition(s.matrixWorld);
      v.copy(wp).sub(camera.position); const d = v.dot(f); if (d <= 0.5) continue;
      const half = d * tanH;                       // world half-height of the frame at depth d
      const ws = new THREE.Vector3().setFromMatrixScale(s.matrixWorld);
      const y = v.dot(up) / half, cy = s.center.y, h = ws.y / half;
      const lo = y - cy * h, hi = y + (1 - cy) * h;
      if (hi < -band || lo > band) continue;
      const mid = (lo + hi) / 2;
      const dy = mid >= 0 ? (band + 0.02 - lo) : (-band - 0.02 - hi);
      const off = up.clone().multiplyScalar(dy * half);
      if (s.parent && !s.parent.isScene) {
        const pinv = new THREE.Matrix4().copy(s.parent.matrixWorld).invert();
        s.position.copy(wp.clone().add(off).applyMatrix4(pinv));
      } else s.position.add(off);
      U._bgShift = s.position.clone();
    }
  };
}

// ---------- text sprite whose text can change (counters) (copied from louvre-pyramid/lib.js) ----------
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

// ---------- merged, vertex-coloured boxes: [{s:[w,h,d], p:[x,y,z] (centre), c:hex, rx?, ry?, rz?}] ----------
const _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function colorGeo(list) {
  const pos = [], nor = [], col = [], cc = new THREE.Color();
  for (const b of list) {
    const g = (b.geo ? b.geo.clone() : new THREE.BoxGeometry(...b.s)).toNonIndexed();
    if (b.rx || b.ry || b.rz) { _e.set(b.rx || 0, b.ry || 0, b.rz || 0); g.applyMatrix4(_m.makeRotationFromEuler(_e)); }
    if (b.q) g.applyQuaternion(b.q);
    g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    cc.set(b.c); for (let i = 0; i < g.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
export const vcMat = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.roughness ?? 0.85, metalness: 0, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, emissive: opts.emissive ?? 0, side: opts.side ?? THREE.FrontSide });
export function colorMesh(parent, list, material) {
  const m = new THREE.Mesh(colorGeo(list), material || vcMat()); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---------- props ----------
// Container ship along local +x (bow at +L/2). Waterline at y=0. (adapted from oresund-bridge/lib.js)
export function ship(parent, { L = 60, W = 11, hull = 0x2f3a4a, bottom = 0xb5453a, seed = 1, stack = 3, house = 0xf4f1ea } = {}) {
  const g = new THREE.Group(); parent.add(g);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const C = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xf4f1ea, 0x9b7fd1, 0xd9823b, 0x3f7d6e];
  const L2 = L / 2, list = [];
  list.push({ s: [L * 0.86, 2.2, W], p: [-L * 0.07, -1.1, 0], c: bottom });
  list.push({ s: [L * 0.86, 3.6, W], p: [-L * 0.07, 1.8, 0], c: hull });
  list.push({ s: [W * 0.72, 5.8, W * 0.72], p: [L2 - L * 0.14, 0.7, 0], c: hull, ry: Math.PI / 4 });
  for (let x = -L2 + 13; x < L2 - 9; x += 6.4) for (let zz = -1; zz <= 1; zz++) {
    const h = 1 + Math.floor(r() * stack);
    for (let k = 0; k < h; k++) list.push({ s: [6, 2.5, W / 3 - 0.4], p: [x, 3.75 + 1.25 + k * 2.55, zz * W / 3], c: C[Math.floor(r() * C.length)] });
  }
  list.push({ s: [6, 13, W - 1.5], p: [-L2 + 6, 3.6 + 6.5, 0], c: house });
  list.push({ s: [3.3, 0.9, W - 1.4], p: [-L2 + 6, 3.6 + 10.2, 0], c: 0x2d3a46 });
  list.push({ s: [3, 5, 3], p: [-L2 + 3, 3.6 + 14, 0], c: 0xe86a5c });
  colorMesh(g, list);
  wakeOf(g, L, W);
  return g;
}
// Cross-channel ferry along +x
export function ferry(parent, stripe = 0x2f5fa8) {
  const g = new THREE.Group(); parent.add(g);
  const L = 56, W = 12, list = [];
  list.push({ s: [L * 0.85, 2.4, W], p: [-L * 0.06, -0.9, 0], c: 0x2d3a46 });
  list.push({ s: [L * 0.85, 3.4, W], p: [-L * 0.06, 2.0, 0], c: 0xf6f6f2 });
  list.push({ s: [W * 0.72, 5.6, W * 0.72], p: [L / 2 - L * 0.13, 0.9, 0], c: 0xf6f6f2, ry: Math.PI / 4 });
  list.push({ s: [L * 0.85 + 0.1, 0.8, W + 0.1], p: [-L * 0.06, 2.2, 0], c: stripe });
  list.push({ s: [L * 0.6, 3.2, W - 1.6], p: [-L * 0.1, 5.3, 0], c: 0xf6f6f2 });
  list.push({ s: [L * 0.6 + 0.1, 0.8, W - 1.5], p: [-L * 0.1, 5.6, 0], c: 0x2d3a46 });
  list.push({ s: [L * 0.3, 2.6, W - 3], p: [-L * 0.06, 8.2, 0], c: 0xf6f6f2 });
  list.push({ s: [L * 0.3 + 0.1, 0.7, W - 2.9], p: [-L * 0.06, 8.6, 0], c: 0x2d3a46 });
  list.push({ s: [3.4, 4, 3.4], p: [-L * 0.2, 11, 0], c: stripe });
  colorMesh(g, list);
  wakeOf(g, L, W);
  return g;
}
function wakeOf(g, L, W) {
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.4, W * 1.3), new THREE.MeshBasicMaterial({ color: 0xeaf6fb, transparent: true, opacity: 0.75 }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-L * 0.75, 0.05, 0); g.add(wake);
}

// Train car along local +x, wheels on y=0. Length 12. Optional open window band (for the Gus shot).
export function trainCar(parent, { front = false, livery = 0xf2c14e, body = 0xf4f4f0, dark = 0x26323e, open = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = 12, list = [];
  list.push({ s: [L - 0.4, 0.5, 2.3], p: [0, 0.45, 0], c: 0x2a2a2a });                // bogies
  list.push({ s: [L, 1.1, 2.8], p: [0, 1.25, 0], c: body });                         // lower body
  list.push({ s: [L + 0.02, 0.35, 2.82], p: [0, 1.45, 0], c: livery });
  if (open) {
    list.push({ s: [L, 0.7, 2.8], p: [0, 3.15, 0], c: body });                       // roof band
    for (let x = -L / 2 + 0.3; x <= L / 2 - 0.2; x += 2.3) list.push({ s: [0.45, 1.3, 2.8], p: [x, 2.45, 0], c: body }); // pillars
    list.push({ s: [L - 0.4, 0.1, 2.5], p: [0, 1.82, 0], c: 0x6b6f78 });            // floor inside
    for (let x = -L / 2 + 1.4; x < L / 2 - 1; x += 2.3) list.push({ s: [0.7, 0.9, 0.9], p: [x, 2.2, -0.7], c: 0x2f5fa8 }); // seats
  } else {
    list.push({ s: [L, 2.0, 2.8], p: [0, 2.8, 0], c: body });
    list.push({ s: [L - 1, 0.65, 2.84], p: [0, 2.55, 0], c: dark });                // windows
  }
  list.push({ s: [L, 0.3, 2.5], p: [0, 3.65, 0], c: 0xd8d8d2 });                    // roof
  if (front) {
    list.push({ s: [3.2, 1.6, 2.6], p: [L / 2 + 1.4, 1.6, 0], c: body });
    list.push({ s: [2.0, 0.9, 2.2], p: [L / 2 + 1.0, 2.75, 0], c: body });
    list.push({ s: [1.6, 0.6, 2.25], p: [L / 2 + 1.1, 2.6, 0], c: dark });
    list.push({ s: [2.2, 0.5, 2.62], p: [L / 2 + 2.0, 1.0, 0], c: livery });
  }
  colorMesh(g, list);
  return g;
}

// Tunnel boring machine along +x (cutter face at +x, local origin on the axis at the face). Radius R.
export function tbm(parent, R = 3.8, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  const shieldMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2 });
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.98, 11, 20), shieldMat);
  shield.rotation.z = Math.PI / 2; shield.position.x = -5.9; shield.castShadow = true; g.add(shield);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.0, R * 1.0, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x3f4347, roughness: 0.6 }));
  ring.rotation.z = Math.PI / 2; ring.position.x = -0.6; g.add(ring);
  const head = new THREE.Group(); head.position.x = 0; g.add(head);
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.96, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0x6b7178, roughness: 0.5, metalness: 0.3 }));
  disk.rotation.z = Math.PI / 2; head.add(disk);
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0xe86a5c, roughness: 0.5 });
  for (let k = 0; k < 6; k++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.5, R * 1.9, 0.55), spokeMat);
    sp.position.x = 0.35; sp.rotation.x = k * Math.PI / 6; head.add(sp);
  }
  const cutM = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.4, metalness: 0.5 });
  for (let k = 0; k < 18; k++) {
    const a = k * 2.4, rr = R * (0.25 + 0.7 * ((k * 7) % 18) / 18);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 6), cutM); c.rotation.z = -Math.PI / 2;
    c.position.set(0.55, Math.cos(a) * rr, Math.sin(a) * rr); head.add(c);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 10), cutM); nose.rotation.z = -Math.PI / 2; nose.position.x = 0.7; head.add(nose);
  // back-up gantries
  colorMesh(g, [
    { s: [9, R * 0.9, R * 1.2], p: [-16.5, -R * 0.4, 0], c: 0x5d6470 }, { s: [9, R * 0.9, R * 1.2], p: [-26, -R * 0.4, 0], c: 0x6b7280 },
    { s: [1.2, 0.8, 1.2], p: [-13, R * 0.25, 0], c: 0xe86a5c }, { s: [1.2, 0.8, 1.2], p: [-23, R * 0.25, 0], c: 0xe86a5c },
  ]);
  g.userData.head = head;
  return g;
}

// ---------- procedural speckle/band textures (world-UV, repeat every `period` units) ----------
export function speckleTex({ base, specks = [], bands = [], seed = 1, size = 512, period = 24 }) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (const b of bands) for (let k = 0; k < b.n; k++) {
    const y = r() * size, h = b.h * (0.5 + r());
    g.fillStyle = b.color; g.globalAlpha = b.alpha ?? 0.5; g.fillRect(0, y, size, h); if (y + h > size) g.fillRect(0, y - size, size, h);
  }
  g.globalAlpha = 1;
  for (const sp of specks) for (let k = 0; k < sp.n; k++) {
    const x = r() * size, y = r() * size, rx = sp.r0 + r() * (sp.r1 - sp.r0), ry = rx * (sp.flat ?? (0.5 + r() * 0.6));
    g.fillStyle = sp.color; g.globalAlpha = sp.alpha ?? 1;
    for (const [dx, dy] of [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, r() * 0.6 - 0.3, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / period, 1 / period); t.anisotropy = 4;
  return t;
}

// ================= Marmaray additions =================
// Low-poly fish along local +x
export function fish(parent, color = 0xf2c14e, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), m); body.scale.set(1.6, 0.8, 0.45); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 4), m); tail.rotation.z = Math.PI / 2; tail.position.x = -1.15; tail.scale.z = 0.3; g.add(tail);
  g.userData.tail = tail; g.scale.setScalar(s); return g;
}

// Drifting particle field (marine snow / soil specks), world-fixed but always filling a box around the camera.
// update(t, cam, vel(y) -> [vx, vy, vz]) places each point at cam + wrap(base + v*t - cam).
export function particleField(parent, n, [sx, sy, sz], { color = 0xffffff, size = 0.5, opacity = 0.75, seed = 3 } = {}) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base = new Float32Array(n * 3), pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { base[i * 3] = r() * sx; base[i * 3 + 1] = r() * sy; base[i * 3 + 2] = r() * sz; ph[i] = r() * 6.28; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.PointsMaterial({ color, size, map: tex, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; parent.add(pts);
  const wrap = (v, w) => ((v % w) + w) % w - w / 2;
  pts.userData.update = (t, cam, vel) => {
    for (let i = 0; i < n; i++) {
      const by = base[i * 3 + 1];
      const y = cam.y + wrap(by - cam.y, sy) + Math.sin(t * 0.9 + ph[i] * 2) * 0.3;
      const [vx, vy, vz] = vel(y, i);
      pos[i * 3] = cam.x + wrap(base[i * 3] + vx * t + Math.sin(t * 0.7 + ph[i]) * 0.4 - cam.x, sx);
      pos[i * 3 + 1] = y + vy * 0;
      pos[i * 3 + 2] = cam.z + wrap(base[i * 3 + 2] + vz * t - cam.z, sz);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// Immersed tube element along local x, length L, origin at centre of the base. Concrete box with two bores,
// end bulkheads, steel shell skirt, stripe and pull lugs. Returns group with userData.{shell, concrete, bulk}.
export function tubeElement(parent, L, { W = 15.3, H = 8.6 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const list = [];
  list.push({ s: [L, 0.9, W], p: [0, 0.45, 0], c: 0x6d757d });                           // steel base plate
  list.push({ s: [L, H - 1.6, 1.3], p: [0, 0.9 + (H - 1.6) / 2, W / 2 - 0.65], c: 0xcfcac0 }); // side walls
  list.push({ s: [L, H - 1.6, 1.3], p: [0, 0.9 + (H - 1.6) / 2, -W / 2 + 0.65], c: 0xcfcac0 });
  list.push({ s: [L, H - 1.6, 0.9], p: [0, 0.9 + (H - 1.6) / 2, 0], c: 0xc4bfb4 });          // central wall
  list.push({ s: [L, 0.7, W], p: [0, H - 0.35, 0], c: 0xd8d3c8 });                           // roof
  for (let x = -L / 2 + 3; x < L / 2 - 1; x += 6) list.push({ s: [0.5, H + 0.1, W + 0.12], p: [x, H / 2, 0], c: 0xb9b3a7 }); // pour joints
  list.push({ s: [L + 0.04, 0.5, W + 0.1], p: [0, 2.4, 0], c: 0xe8402f });                  // stripe
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) list.push({ s: [1.2, 1.4, 1.2], p: [sx * (L / 2 - 4), H + 0.7, sz * (W / 2 - 2)], c: 0xf2b632 });
  const body = colorMesh(g, list);
  const bulkMat = new THREE.MeshStandardMaterial({ color: 0x7d8a96, roughness: 0.7 });
  const bulk = [];
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, H - 0.2, W - 0.2), bulkMat); b.position.set(sx * (L / 2 - 0.2), H / 2, 0); g.add(b); bulk.push(b);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.4, H + 0.3, W + 0.3), new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.9 }));
    ring.position.set(sx * (L / 2 + 0.05), H / 2, 0); ring.scale.set(1, 1, 1); g.add(ring);
  }
  g.userData = { body, bulk, L, W, H };
  return g;
}

// Twin-hull catamaran immersion rig (pontoons along x), origin at waterline centre.
export function catamaran(parent, L = 70, span = 26) {
  const g = new THREE.Group(); parent.add(g);
  const list = [];
  for (const sz of [-1, 1]) {
    list.push({ s: [L, 4, 7], p: [0, -1, sz * span / 2], c: 0xf2b632 });
    list.push({ s: [L, 0.6, 7.2], p: [0, 1.2, sz * span / 2], c: 0x3a3f47 });
    list.push({ s: [8, 6, 6], p: [-L / 2 + 6, 4, sz * span / 2], c: 0xf4f1ea });
    list.push({ s: [7, 1.2, 6.2], p: [-L / 2 + 6, 6.3, sz * span / 2], c: 0x2d3a46 });
  }
  for (const x of [-L / 2 + 14, 0, L / 2 - 10]) {
    list.push({ s: [3, 9, 3], p: [x, 5, -span / 2], c: 0xe86a5c }); list.push({ s: [3, 9, 3], p: [x, 5, span / 2], c: 0xe86a5c });
    list.push({ s: [3, 2.4, span + 3], p: [x, 10.4, 0], c: 0xe86a5c });
    list.push({ s: [2, 2, 2], p: [x, 9, 0], c: 0x3a3f47 });
  }
  colorMesh(g, list);
  return g;
}

// Wooden shipwreck outline (keel + ribs), along local x
export function wreck(parent, L = 12, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const list = [{ s: [L, 0.35, 0.5], p: [0, 0.2, 0], c: 0x5b3a22 }];
  const n = Math.round(L / 1.1);
  for (let i = 0; i <= n; i++) {
    const x = -L / 2 + (i / n) * L, w = (L / 4.2) * Math.sin(Math.PI * (0.08 + 0.84 * i / n));
    for (const sz of [-1, 1]) list.push({ s: [0.28, 0.25, w], p: [x, 0.35, sz * w / 2], c: 0x7a5232, ry: 0, rx: sz * 0.25 });
  }
  for (const sz of [-1, 1]) list.push({ s: [L * 0.8, 0.22, 0.3], p: [0, 0.55, sz * L / 9], c: 0x6b4529 });
  colorMesh(g, list);
  g.scale.setScalar(s); return g;
}

// Dome building with minarets (city context)
export function domeMosque(parent, s = 1, minarets = 4) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color: 0xece4d6, roughness: 0.85 }), dm = new THREE.MeshStandardMaterial({ color: 0x8d9aa5, roughness: 0.6 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), m); base.position.y = 6; g.add(base);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(10, 11, 4, 16), m); drum.position.y = 14; g.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dm); dome.position.y = 16; g.add(dome);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), dm); h.position.set(dx * 12, 12, dz * 12); g.add(h); }
  const corners = [[1, 1], [-1, 1], [1, -1], [-1, -1]].slice(0, minarets);
  for (const [dx, dz] of corners) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 34, 8), m); t.position.set(dx * 19, 17, dz * 19); g.add(t);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.2, 6, 8), dm); c.position.set(dx * 19, 37, dz * 19); g.add(c);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.8, 8), m); b.position.set(dx * 19, 26, dz * 19); g.add(b);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(s); return g;
}

// Seikan Tunnel helpers. Follow shots, band guard, live label, merged boxes, ferry and speckle textures
// are copied from channel-tunnel/lib.js (itself adapted from oresund-bridge/louvre-pyramid).
// New here: bullet-train car, freight wagons, drill jumbo, canvas sign.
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

// ---------- new props (Seikan) ----------
// Bullet-train car along local +x, wheels on y=0, real metres (L=25). Hokkaido-style livery:
// white lower body, green upper body, purple stripe. `front` adds a long nose at +x.
export function bulletCar(parent, { front = false, back = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = 25, W = 3.3, list = [];
  list.push({ s: [L - 1, 0.7, 2.6], p: [0, 0.55, 0], c: 0x2a2d31 });                 // bogies / skirt
  list.push({ s: [L, 1.5, W], p: [0, 1.65, 0], c: 0xf6f6f2 });                        // white lower
  list.push({ s: [L + 0.02, 0.28, W + 0.02], p: [0, 2.3, 0], c: 0xb04fa8 });          // purple stripe
  list.push({ s: [L, 1.35, W], p: [0, 3.1, 0], c: 0x1f8a5b });                        // green upper
  list.push({ s: [L - 2, 0.55, W + 0.04], p: [0, 3.0, 0], c: 0x1d2730 });             // window band
  list.push({ s: [L, 0.35, W - 0.5], p: [0, 3.9, 0], c: 0xe8ece9 });                  // roof
  for (let x = -L / 2 + 3; x < L / 2 - 2; x += 4.6) list.push({ s: [0.12, 1.2, W + 0.05], p: [x, 3.05, 0], c: 0xf6f6f2 }); // window pillars
  colorMesh(g, list);
  const nose = (dir) => {
    const n = new THREE.Mesh(new THREE.ConeGeometry(1.65, 11, 10, 1), new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.4 }));
    n.rotation.z = -dir * Math.PI / 2; n.scale.set(1, 1, 1.0); n.position.set(dir * (L / 2 + 5.5), 2.0, 0); n.castShadow = true; g.add(n);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.2, 8, 10, 1), new THREE.MeshStandardMaterial({ color: 0x1f8a5b, roughness: 0.4 }));
    top.rotation.z = -dir * Math.PI / 2; top.position.set(dir * (L / 2 + 4), 2.9, 0); g.add(top);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 2.4), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    lamp.position.set(dir * (L / 2 + 3.2), 2.0, 0); g.add(lamp);
  };
  if (front) nose(1);
  if (back) nose(-1);
  return g;
}
// Freight: locomotive (red) or container wagon, along +x, L=20, wheels on y=0
export function freightCar(parent, { loco = false, seed = 1 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const L = 20, list = [];
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  list.push({ s: [L - 1, 0.7, 2.4], p: [0, 0.5, 0], c: 0x2a2d31 });
  if (loco) {
    list.push({ s: [L, 2.9, 2.9], p: [0, 2.3, 0], c: 0xc8352e });
    list.push({ s: [L + 0.02, 0.3, 2.92], p: [0, 1.4, 0], c: 0xf2f2ee });
    list.push({ s: [0.2, 0.9, 2.4], p: [L / 2 + 0.05, 3.0, 0], c: 0x1d2730 });
    list.push({ s: [0.2, 0.9, 2.4], p: [-L / 2 - 0.05, 3.0, 0], c: 0x1d2730 });
    list.push({ s: [L - 2, 0.3, 2.4], p: [0, 3.9, 0], c: 0x6b6f73 });
  } else {
    const C = [0xb5563a, 0x6d5a8a, 0x3f7d6e, 0xd9823b, 0x4f6fa8, 0x8a8f96];
    list.push({ s: [L, 0.4, 2.5], p: [0, 1.0, 0], c: 0x3a3d42 });
    for (const x of [-6.4, 0, 6.4]) list.push({ s: [6.1, 2.5, 2.45], p: [x, 2.45, 0], c: C[Math.floor(r() * C.length)] });
  }
  colorMesh(g, list);
  if (loco) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 2.0), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); lamp.position.set(L / 2 + 0.15, 1.9, 0); g.add(lamp); }
  return g;
}
// Drill jumbo along +x (booms point +x). Returns group with userData.bits (meshes) for jiggle.
export function drillJumbo(parent) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [
    { s: [7, 1.6, 3.2], p: [0, 1.4, 0], c: 0xf2b632 }, { s: [2.4, 2.0, 2.8], p: [-2.2, 3.1, 0], c: 0xf2b632 },
    { s: [1.6, 1.0, 2.6], p: [-2.2, 3.4, 0], c: 0x1d2730 }, { s: [7.2, 0.5, 3.4], p: [0, 0.4, 0], c: 0x2a2d31 },
  ]);
  const bits = [], booms = [];
  for (const [y, z] of [[3.2, -1.1], [3.2, 1.1], [1.8, 0]]) {
    const b = new THREE.Group(); b.position.set(3.4, y, z); g.add(b); booms.push(b);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0xe86a5c })); arm.position.x = 2.6; b.add(arm);
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 0.5, roughness: 0.4 }));
    bit.rotation.z = Math.PI / 2; bit.position.x = 6.2; b.add(bit); bits.push(bit);
  }
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  for (const z of [-1.2, 1.2]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.6), lampM); l.position.set(3.6, 2.3, z); g.add(l); }
  g.userData = { bits, booms };
  return g;
}
// Flat sign board with text (a mesh, not an overlay sprite)
export function signBoard(parent, text, [x, y, z], w = 6, { bg = '#1f8a5b', fg = '#ffffff', ry = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = '800 110px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * c.height / c.width), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}

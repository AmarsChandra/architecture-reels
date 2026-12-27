// Lærdal Tunnel helpers. withFollow, bandGuard, colorGeo/colorMesh/vcMat and speckleTex are copied from
// gotthard-base-tunnel/lib.js (itself adapted from seikan-tunnel). New here: road car with lamps, jet fan pair,
// drill jumbo, dump truck, ferry.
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

// ---------- new props ----------
const basic = c => new THREE.MeshBasicMaterial({ color: c });
// Low-poly car along +x (length ~4.2), with headlights and red tail lights (MeshBasic so they glow in the dark tube)
export function roadCar(parent, color = 0xe86a5c) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [4.2, 0.9, 1.8], p: [0, 0.8, 0], c: color }, { s: [2.3, 0.75, 1.6], p: [-0.2, 1.62, 0], c: color },
    { s: [2.35, 0.5, 1.64], p: [-0.2, 1.7, 0], c: 0x2d3a46 },
    { s: [0.9, 0.76, 1.9], p: [1.3, 0.38, 0], c: 0x222222 }, { s: [0.9, 0.76, 1.9], p: [-1.3, 0.38, 0], c: 0x222222 }]);
  for (const z of [-0.6, 0.6]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.4), basic(0xfff6d0)); h.position.set(2.12, 0.95, z); g.add(h);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.45), basic(0xff2a1a)); r.position.set(-2.12, 0.98, z); g.add(r);
  }
  return g;
}
// Pair of jet fans hanging under a roof, axis along x. userData.blades = [groups] spin around x.
export function jetFans(parent, gap = 2.6, r = 0.7, len = 3.2) {
  const g = new THREE.Group(); parent.add(g); const blades = [];
  const shell = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.5, roughness: 0.35 });
  for (const z of [-gap / 2, gap / 2]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20, 1, true), shell); c.material.side = THREE.DoubleSide; c.rotation.z = Math.PI / 2; c.position.z = z; g.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 20), new THREE.MeshStandardMaterial({ color: 0xf2b632 })); ring.rotation.y = Math.PI / 2; ring.position.set(len / 2, 0, z); g.add(ring);
    const ring2 = ring.clone(); ring2.position.x = -len / 2; g.add(ring2);
    const b = new THREE.Group(); b.position.set(len * 0.3, 0, z); g.add(b);
    for (let k = 0; k < 6; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.05, r * 0.9, 0.28), new THREE.MeshStandardMaterial({ color: 0x2a2d31 })); bl.position.y = r * 0.45; const p = new THREE.Group(); p.rotation.x = k * Math.PI / 3; bl.rotation.y = 0.5; p.add(bl); b.add(p); }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(r * 0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe86a5c })); b.add(hub);
    blades.push(b);
    const hang = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), shell); hang.position.set(0, r + 0.3, z); g.add(hang);
  }
  g.userData.blades = blades; return g;
}
// Drill jumbo (unbranded), facing +x; userData.booms = [{arm, drill}] to animate; front of booms at about x = 6
export function jumbo(parent) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [6, 1.4, 2.6], p: [-1, 1.1, 0], c: 0xf2b632 }, { s: [2.2, 1.6, 2.4], p: [-3.2, 2.5, 0], c: 0xf2b632 },
    { s: [2.0, 1.2, 2.2], p: [-3.2, 2.5, 0.02], c: 0x2d3a46 }, { s: [6.4, 0.3, 2.8], p: [-1, 3.4, 0], c: 0x3a3f47 },
    { s: [1.3, 1.1, 0.6], p: [-2.8, 0.55, 1.3], c: 0x222222 }, { s: [1.3, 1.1, 0.6], p: [-2.8, 0.55, -1.3], c: 0x222222 },
    { s: [1.3, 1.1, 0.6], p: [1, 0.55, 1.3], c: 0x222222 }, { s: [1.3, 1.1, 0.6], p: [1, 0.55, -1.3], c: 0x222222 }]);
  const booms = [];
  for (const [y, z] of [[2.2, -1.1], [2.2, 1.1], [3.6, 0]]) {
    const arm = new THREE.Group(); arm.position.set(1.8, y, z); g.add(arm);
    colorMesh(arm, [{ s: [4.2, 0.35, 0.35], p: [2.1, 0, 0], c: 0xe86a5c }]);
    const drill = new THREE.Group(); drill.position.x = 4.2; arm.add(drill);
    colorMesh(drill, [{ s: [2.6, 0.22, 0.22], p: [1.3, 0, 0], c: 0x8e959c }, { s: [0.6, 0.4, 0.4], p: [0.2, 0, 0], c: 0x3a3f47 }]);
    booms.push({ arm, drill });
  }
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 1.6), basic(0xfff3c4)); lamp.position.set(2.05, 3.0, 0); g.add(lamp);
  g.userData.booms = booms; return g;
}
// Dump truck along +x, length ~7; userData.bed holds the rock load
export function dumpTruck(parent) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [2, 2.0, 2.4], p: [2.6, 1.6, 0], c: 0xf2c14e }, { s: [1.95, 0.8, 2.42], p: [2.75, 2.1, 0], c: 0x2d3a46 },
    { s: [7, 0.4, 2.2], p: [0, 0.8, 0], c: 0x3a3f47 }, { s: [4.6, 1.5, 2.5], p: [-1, 1.75, 0], c: 0xd9823b },
    { s: [1.1, 1.1, 2.6], p: [2.4, 0.55, 0], c: 0x222222 }, { s: [1.1, 1.1, 2.6], p: [-0.6, 0.55, 0], c: 0x222222 }, { s: [1.1, 1.1, 2.6], p: [-2.4, 0.55, 0], c: 0x222222 }]);
  const load = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), new THREE.MeshStandardMaterial({ color: 0x8a8378, flatShading: true }));
  load.scale.set(1.6, 0.6, 0.85); load.position.set(-1, 2.6, 0); g.add(load);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.5), basic(0xfff6d0)); h.position.set(3.62, 1.2, 0.8); g.add(h); const h2 = h.clone(); h2.position.z = -0.8; g.add(h2);
  return g;
}
// Car ferry along +x, length ~30
export function ferry(parent) {
  const g = new THREE.Group(); parent.add(g);
  colorMesh(g, [{ s: [30, 2.4, 9], p: [0, 0.4, 0], c: 0xf4f4f0 }, { s: [30.2, 0.8, 9.2], p: [0, -0.4, 0], c: 0x2f5fa8 },
    { s: [27, 0.2, 7.4], p: [0, 1.7, 0], c: 0x6b6f73 }, { s: [8, 3.2, 3], p: [2, 3.4, 3.6], c: 0xf4f4f0 }, { s: [8.1, 0.9, 3.1], p: [2, 4.0, 3.6], c: 0x2d3a46 },
    { s: [1.4, 2.2, 1.4], p: [3.5, 6.0, 3.6], c: 0xe86a5c }]);
  return g;
}

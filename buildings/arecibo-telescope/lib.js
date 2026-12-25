// Arecibo Telescope helpers: geometry constants, karst terrain, dish, platform, spelter-socket model,
// follow shots and a caption-band guard for labels. 1 unit = 1 m. Dish centre at the origin, rim at y = 0.
import * as THREE from 'three';

export const R = 265;                                   // spherical reflector radius of curvature
export const RIM = 152.5;                               // 305 m aperture
export const TH = Math.asin(RIM / R);                   // cap half-angle
export const RC = R * Math.cos(TH);                     // sphere centre height (rim at y = 0)
export const DEPTH = R - RC;                            // ~49 m deep
export const dishY = r => RC - Math.sqrt(R * R - r * r);
export const PY = 100;                                  // platform height (~150 m above the dish bottom)
export const TR = 236;                                  // tower radius
export const TT = 128;                                  // tower top
export const PR = 40;                                   // platform corner radius
export const ANG = [0, 1, 2].map(k => Math.PI / 2 + k * Math.PI * 2 / 3);
export const towerXZ = k => [Math.cos(ANG[k]) * TR, Math.sin(ANG[k]) * TR];
export const cornerXZ = k => [Math.cos(ANG[k]) * PR, Math.sin(ANG[k]) * PR];
export const ARM_R = R / 2;                              // feed arm arc radius
export const ARM_Y0 = RC - 14;                           // arm arc centre height (kept clear of the platform truss)

const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRod(m, A, B) {
  m.position.copy(A); _d.copy(B).sub(A); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(m.scale.x, Math.max(len, 1e-3), m.scale.z);
}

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

// Keeps overlay sprites out of the caption band (42–58 % of frame height) after the camera is placed.
// Each guarded sprite's position is re-derived every frame from userData.anchor.
export function bandGuard(dir, sprites) {
  const base = dir.apply.bind(dir);
  const up = new THREE.Vector3(), fwd = new THREE.Vector3(), v = new THREE.Vector3();
  dir.apply = t => {
    const i = base(t), cam = dir.cam;
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    up.setFromMatrixColumn(cam.matrixWorld, 1); cam.getWorldDirection(fwd);
    const tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    for (const s of sprites) {
      if (s.userData.screenY != null) {                 // screen-locked overlay (titles)
        const dd = s.userData.dist || 60;
        s.userData.anchor = cam.position.clone().addScaledVector(fwd, dd).addScaledVector(up, s.userData.screenY * dd * tn);
      }
      const a = s.userData.anchor; if (!a) continue;
      s.position.copy(a);
      if (!s.visible) continue;
      v.copy(a).sub(cam.position); const d = v.dot(fwd); if (d <= 1) continue;
      const half = d * tn;                                // world half-height of the frame at depth d
      const y = v.dot(up) / half;                         // NDC y of the anchor
      const h = s.scale.y / half;                         // sprite height in NDC
      const bot = y - s.center.y * h, top = bot + h;
      const B0 = -0.16 - 0.03, B1 = 0.16 + 0.03;
      if (top <= B0 || bot >= B1) continue;
      const goUp = (bot + top) / 2 >= 0 ? (B1 - bot) <= (top - B0) + 0.25 : (B1 - bot) + 0.25 < (top - B0);
      const dy = goUp ? B1 - bot : B0 - top;
      s.position.addScaledVector(up, dy * half);
    }
    return i;
  };
  return dir;
}

// Simple value-noise hash
export const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Perforated-aluminium panel grid texture
export function panelTexture(THREEref = THREE) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#cfd6dc'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    g.fillStyle = (i + j) % 2 ? '#c4ccd3' : '#d8dee3'; g.fillRect(i * 32 + 2, j * 64 + 2, 28, 60);
  }
  g.strokeStyle = '#6f7a84'; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); }
  for (let j = 0; j <= 2; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(128, j * 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Steel-rope texture (diagonal lay lines)
export function ropeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#6c757e'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#3d444b'; g.lineWidth = 5;
  for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Karst hills (mogotes) + instanced jungle trees. avoid = [[x, z, r], ...]
export function karst(kit, parent, { seed = 7, avoid = [], treeAvoid = avoid, dense = [], n = 120, span = 1300 } = {}) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const hills = [];
  const hillMats = [0x5f9a48, 0x6aa650, 0x568f41].map(c => kit.mat(c, { roughness: 0.95 }));
  for (let a = 0; a < 2000 && hills.length < n; a++) {
    const x = (r() * 2 - 1) * span, z = (r() * 2 - 1) * span, rad = 34 + r() * 40, sy = 0.9 + r() * 0.7;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar + rad)) continue;
    if (hills.some(h => Math.hypot(x - h.x, z - h.z) < (rad + h.rad) * 0.72)) continue;
    const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hillMats[hills.length % 3]);
    m.scale.y = sy; m.position.set(x, -2, z); m.castShadow = m.receiveShadow = true; parent.add(m);
    hills.push({ x, z, rad, sy, m });
  }
  // trees: on hills and on the flats between them
  const pts = [];
  for (const h of hills) for (let k = 0; k < 26; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * h.rad * 0.92;
    pts.push([h.x + Math.cos(a) * d, -2 + h.sy * Math.sqrt(Math.max(0, h.rad * h.rad - d * d)), h.z + Math.sin(a) * d, 0.9 + r() * 0.9]);
  }
  for (let k = 0; k < 5200; k++) {
    const x = (r() * 2 - 1) * span, z = (r() * 2 - 1) * span;
    if (treeAvoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    pts.push([x, 0, z, 0.8 + r() * 0.8]);
  }
  for (const [cx, cz, cr, cnt] of dense) for (let k = 0; k < cnt; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * cr;
    pts.push([cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d, 0.8 + r() * 0.7]);
  }
  const crownG = new THREE.IcosahedronGeometry(3.4, 0), trunkG = new THREE.CylinderGeometry(0.4, 0.6, 4, 5);
  const crowns = new THREE.InstancedMesh(crownG, kit.mat(0x4f8f3e), pts.length);
  const crowns2 = new THREE.InstancedMesh(crownG, kit.mat(0x6caf4f), pts.length);
  const trunks = new THREE.InstancedMesh(trunkG, kit.mat(0x7a5a3e), pts.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  let n1 = 0, n2 = 0;
  pts.forEach(([x, y, z, sc], i) => {
    Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.3);
    M.compose(P.set(x, y + 2 * sc, z), Q, S.set(sc, sc, sc)); trunks.setMatrixAt(i, M);
    M.compose(P.set(x, y + 5.6 * sc, z), Q, S.set(sc, sc * 0.9, sc));
    if (i % 2) crowns.setMatrixAt(n1++, M); else crowns2.setMatrixAt(n2++, M);
  });
  crowns.count = n1; crowns2.count = n2;
  [crowns, crowns2, trunks].forEach(m => { m.castShadow = true; m.receiveShadow = true; parent.add(m); });
  return { hills, trees: pts };
}

// Spherical-cap band of the dish between radii fractions f0..f1 of the half-angle (0 = bottom, 1 = rim)
export function dishBand(parent, material, f0, f1, rad = R, segs = 96) {
  const t0 = Math.PI - TH * f1, len = TH * (f1 - f0);
  const g = new THREE.SphereGeometry(rad, segs, Math.max(2, Math.round(16 * (f1 - f0))), 0, Math.PI * 2, t0, len);
  const m = new THREE.Mesh(g, material); m.position.y = RC; m.receiveShadow = true; m.castShadow = false;
  parent.add(m); return m;
}

// Lattice tower: tapered concrete pylon with window slots
export function tower(kit, parent, h) {
  const g = new THREE.Group(); parent.add(g);
  const c = 0xd7d2c8, dark = 0x9a958c;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 8, h, 4, 1), kit.mat(c)); body.rotation.y = Math.PI / 4; body.position.y = h / 2;
  body.castShadow = body.receiveShadow = true; g.add(body);
  for (let y = 10; y < h - 6; y += 12) kit.box(g, [12 - y / h * 6, 1.2, 12 - y / h * 6], dark, [0, y, 0]);
  kit.box(g, [11, 3, 11], 0xbfb9ae, [0, h - 1, 0]);
  return g;
}

// Suspended platform: triangular truss (local origin = platform centre)
export function platform(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const steel = 0x5d6670, light = 0x8d97a0;
  const cs = [0, 1, 2].map(k => new THREE.Vector3(Math.cos(ANG[k]) * PR, 0, Math.sin(ANG[k]) * PR));
  for (const dy of [0, -9]) for (let k = 0; k < 3; k++) {
    const a = cs[k].clone().setY(dy), b = cs[(k + 1) % 3].clone().setY(dy);
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 2.6), kit.mat(dy ? light : steel));
    m.castShadow = true; g.add(m); setRod(m, a, b); m.scale.y = a.distanceTo(b); m.geometry.translate(0, 0.5, 0);
  }
  for (let k = 0; k < 3; k++) {                                     // diagonal web members
    const a = cs[k], b = cs[(k + 1) % 3];
    for (let f = 0; f < 6; f++) {
      const p = a.clone().lerp(b, f / 6), q = a.clone().lerp(b, (f + 1) / 6);
      const m = kit.rod(g, [p.x, 0, p.z], [q.x, -9, q.z], 0.5, 0x7c868f, { shadow: true });
    }
    kit.box(g, [6, 11, 6], 0x4a525a, [cs[k].x, -10, cs[k].z]);       // corner nodes
    kit.rod(g, [cs[k].x, -4.5, cs[k].z], [0, -4.5, 0], 0.9, steel, { shadow: true });
  }
  kit.box(g, [16, 6, 16], 0x6d7780, [0, -12, 0]);                    // turntable housing
  return { group: g, corners: cs };
}

// Azimuth arm (bow-shaped truss) + carriage house + Gregorian dome. Group origin = (0, ARM_Y0, 0)
export const armPoint = phi => new THREE.Vector3(Math.sin(phi) * ARM_R, -Math.cos(phi) * ARM_R, 0);
export function azimuthArm(kit, parent) {
  const g = new THREE.Group(); g.position.y = ARM_Y0; parent.add(g);
  const steel = 0x6c757e, N = 14, PH = 0.36;
  for (let k = 0; k < N; k++) {
    const a = armPoint(-PH + 2 * PH * k / N), b = armPoint(-PH + 2 * PH * (k + 1) / N);
    for (const dz of [-3.2, 3.2]) {
      kit.rod(g, [a.x, a.y + 5, dz], [b.x, b.y + 5, dz], 0.7, steel, { shadow: true });
      kit.rod(g, [a.x, a.y - 1, dz], [b.x, b.y - 1, dz], 0.6, steel, { shadow: true });
      kit.rod(g, [a.x, a.y - 1, dz], [b.x, b.y + 5, dz], 0.35, 0x8d97a0);
    }
    kit.rod(g, [a.x, a.y - 1, -3.2], [a.x, a.y - 1, 3.2], 0.35, 0x8d97a0);
  }
  // hanger from the platform turntable down to the middle of the arm
  kit.rod(g, [0, PY - 12 - ARM_Y0, 0], [0, -ARM_R + 5, 0], 1.6, 0x4a525a, { shadow: true });
  const mk = () => { const h = new THREE.Group(); g.add(h); return h; };
  // carriage house (line feed)
  const carriage = mk();
  kit.box(carriage, [9, 6, 9], 0xe9e5dc, [0, -7, 0]);
  kit.box(carriage, [9.4, 1.2, 9.4], 0xe86a5c, [0, -2.2, 0]);
  const feed = kit.rod(carriage, [0, -7, 0], [0, -30, 0], 0.9, 0xd9d4cb, { shadow: true });
  // Gregorian dome
  const dome = mk();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(12, 20, 14), kit.mat(0xf4f2ec, { roughness: 0.6 }));
  shell.position.y = -13; shell.castShadow = true; dome.add(shell);
  kit.box(dome, [6, 4, 6], 0x9aa3ab, [0, -2.5, 0]);
  for (let k = 0; k < 6; k++) {                                       // panel seams
    const s = new THREE.Mesh(new THREE.TorusGeometry(12.05, 0.18, 4, 40), kit.mat(0xb8bec4)); s.rotation.y = k * Math.PI / 6; s.position.y = -13; dome.add(s);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(12.1, 0.3, 4, 40), kit.mat(0xb8bec4)); ring.rotation.x = Math.PI / 2; ring.position.y = -13; dome.add(ring);
  const place = (h, phi) => { const p = armPoint(phi); h.position.copy(p); h.rotation.z = phi; };
  return { group: g, carriage, dome, place, PH };
}

// Open spelter socket (cutaway) with zinc cone, splayed wires and cable. Axis along +x; returns parts.
export function spelterSocket(kit, parent, ropeTex, { len = 16, rWide = 5, rNarrow = 2.2, cableR = 1.6, cableLen = 70 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const steel = kit.mat(0x5a636c, { roughness: 0.5, metalness: 0.3, unique: true });
  steel.side = THREE.DoubleSide;
  // basket: half-shell cone (cut open towards +z so the inside is visible)
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(rNarrow + 0.8, rWide + 0.8, len, 24, 1, true, Math.PI, Math.PI), steel);
  basket.rotation.z = Math.PI / 2; basket.castShadow = true; g.add(basket);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(rWide + 0.8, rWide + 0.8, 1.2, 24, 1, false, Math.PI, Math.PI), steel);
  back.rotation.z = Math.PI / 2; back.position.x = -len / 2 - 0.6; g.add(back);
  // clevis ears + pin (towards -x, the tower)
  for (const dz of [-2.6, 2.6]) kit.box(g, [9, 7, 1.4], 0x4c545c, [-len / 2 - 5, -3.5, dz]);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 8, 16), kit.mat(0xb8bec4)); pin.rotation.x = Math.PI / 2; pin.position.x = -len / 2 - 7; g.add(pin);
  // plug = zinc cone + wires + cable (moves as one when it creeps out)
  const plug = new THREE.Group(); g.add(plug);
  const zincMat = kit.mat(0xd9e0e6, { roughness: 0.35, metalness: 0.2, transparent: true, opacity: 0.55, unique: true });
  const zinc = new THREE.Mesh(new THREE.CylinderGeometry(rNarrow, rWide, len - 0.4, 24), zincMat); zinc.rotation.z = Math.PI / 2; plug.add(zinc);
  const wireMat = kit.mat(0xffb03a, { emissive: 0xff8a1a, emissiveIntensity: 0.35 });
  const wires = [];
  for (let k = 0; k < 19; k++) {
    const a = k * 2.4, rr = k === 0 ? 0 : (k < 7 ? 0.5 : 0.95);
    const y0 = Math.cos(a) * rr * rNarrow * 0.55, z0 = Math.sin(a) * rr * rNarrow * 0.55;
    const y1 = Math.cos(a) * rr * rWide * 0.8, z1 = Math.sin(a) * rr * rWide * 0.8;
    wires.push(kit.rod(plug, [len / 2 + 1, y0, z0], [-len / 2 + 0.6, y1, z1], 0.22, 0, { material: wireMat }));
  }
  const ropeMat = new THREE.MeshStandardMaterial({ map: ropeTex, roughness: 0.6, metalness: 0.2 });
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(cableR, cableR, cableLen, 16), ropeMat);
  cable.rotation.z = Math.PI / 2; cable.position.x = len / 2 + cableLen / 2; cable.castShadow = true; plug.add(cable);
  return { group: g, plug, zinc, wires, cable, len };
}

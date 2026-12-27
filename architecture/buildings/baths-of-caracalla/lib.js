// Baths of Caracalla helpers: ring-sector solids, instanced boxes, fires, carts, Rome filler, counters,
// plus screen-space utilities (caption-band avoidance, screen-anchored titles, camera clip check).
import * as THREE from 'three';

// Ring sector solid. Angle b measured from +z toward +x: point = (r sin b, y, r cos b).
export function sectorGeo(r0, r1, b0, b1, y0, y1, n = 24, ends = true) {
  const pos = [];
  const P = (r, b, y) => [r * Math.sin(b), y, r * Math.cos(b)];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < n; i++) {
    const ba = b0 + (b1 - b0) * i / n, bb = b0 + (b1 - b0) * (i + 1) / n;
    quad(P(r1, ba, y0), P(r1, bb, y0), P(r1, bb, y1), P(r1, ba, y1));
    if (r0 > 0) quad(P(r0, ba, y0), P(r0, ba, y1), P(r0, bb, y1), P(r0, bb, y0));
    quad(P(r0, ba, y1), P(r1, ba, y1), P(r1, bb, y1), P(r0, bb, y1));
    quad(P(r0, ba, y0), P(r0, bb, y0), P(r1, bb, y0), P(r1, ba, y0));
  }
  if (ends) {
    quad(P(r0, b0, y0), P(r1, b0, y0), P(r1, b0, y1), P(r0, b0, y1));
    quad(P(r0, b1, y0), P(r0, b1, y1), P(r1, b1, y1), P(r1, b1, y0));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, c?:color}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit hip roof: base 1 x 1 at y=0, height 1
export function hipGeo(topZ = 0.12, topX = 0.5) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * topZ); p.setX(i, p.getX(i) * topX); }
  g.computeVertexNormals(); return g;
}

// Rome filler: ochre blocks with terracotta roofs, skipping where skip(x,z) is true.
export function romeBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 26, seed = 1, skip = () => false, minH = 10, maxH = 22 }) {
  const r = rng(seed), A = [], Rf = [], Wn = [];
  const ochres = [0xe7c08e, 0xdca77a, 0xf0d6a8, 0xd9906a, 0xeab98a, 0xf3e2c0, 0xcf8f62];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.92) continue;
    const w = cell * (0.72 + r() * 0.16), d = cell * (0.72 + r() * 0.16), h = minH + r() * (maxH - minH);
    A.push({ p: [cx, h / 2, cz], s: [w, h, d], c: ochres[Math.floor(r() * ochres.length)] });
    Rf.push({ p: [cx, h, cz], s: [w + 0.8, 3 + r() * 1.5, d + 0.8] });
    for (let f = 3; f < h - 2; f += 3.6) Wn.push({ p: [cx, f, cz], s: [w + 0.12, 0.9, d + 0.12] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xffffff, { unique: true }), A);
  instBoxes(g, kit.mat(0xb8573a), Rf, true, hipGeo());
  instBoxes(g, kit.mat(0x6b4a3a), Wn, false);
  g.userData.list = A;
  return g;
}

// flickering fire: returns group with .flick(t, k)
export function fire(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const cones = [];
  const cols = [0xff5a1e, 0xff9a2e, 0xffd25a];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.45 - i * 0.05, 1.4 - i * 0.12, 6), kit.mat(cols[i % 3], { emissive: cols[i % 3], emissiveIntensity: 1.2 }));
    const a = i * 1.3; m.position.set(Math.cos(a) * 0.3 * (i > 0), 0.6, Math.sin(a) * 0.3 * (i > 0)); g.add(m); cones.push(m);
  }
  g.scale.setScalar(s);
  g.userData.flick = (t, k = 1) => {
    g.visible = k > 0.01;
    cones.forEach((m, i) => { const f = 0.75 + 0.35 * Math.sin(t * (13 + i * 3) + i * 2); m.scale.set(k, k * f, k); m.position.y = 0.6 * k * f; });
  };
  return g;
}

// log pile: returns group of instanced logs; .setFill(k) shows first k fraction
export function logPile(kit, parent, [x, y, z], n = 30, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const logs = [], geo = new THREE.CylinderGeometry(0.22, 0.22, 2.2, 7); geo.rotateX(Math.PI / 2);
  const m = kit.mat(0x8a5a36);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(Math.sqrt(i * 2)), col = i - (row * (row + 1)) / 2;
    const L = new THREE.Mesh(geo, m); L.castShadow = true;
    logs.push(L); g.add(L);
  }
  // pyramid: bottom row widest
  let i = 0; const rows = []; for (let w = 7; w > 0 && i < n; w--) { for (let c = 0; c < w && i < n; c++, i++) rows.push([c - (w - 1) / 2, 7 - w]); }
  logs.forEach((L, k) => { const [c, rw] = rows[k] || [0, 0]; L.position.set(c * 0.46, 0.22 + rw * 0.4, 0); });
  g.userData.setFill = k => { const top = Math.round(n * k); logs.forEach((L, j) => (L.visible = j < top)); };
  return g;
}

export function oxCart(kit, parent, load = 0x8a5a36) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4, 0.4, 2], 0x8a5a3a, [0, 0.9, 0]);
  kit.box(g, [3.6, 0.9, 1.8], load, [0, 1.3, 0]);
  const wheels = [];
  for (const z of [-1.1, 1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 10), kit.mat(0x5a3d26)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.75, z); w.castShadow = true; g.add(w); wheels.push(w);
  }
  kit.box(g, [2.6, 0.2, 0.2], 0x5a3d26, [3.2, 0.9, 0]);
  const ox = new THREE.Group(); ox.position.set(5.2, 0, 0); g.add(ox);
  kit.box(ox, [2.4, 1.1, 1.1], 0xe8dcc6, [0, 0.8, 0]);
  kit.box(ox, [0.8, 0.7, 0.7], 0xe8dcc6, [1.5, 1.3, 0]);
  const legs = [];
  for (const [x, z] of [[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]]) legs.push(kit.box(ox, [0.25, 0.8, 0.25], 0xd6c8ae, [x, 0, z]));
  kit.person(g, [4.4, 0, 1.6], 1);
  g.userData.roll = t => { wheels.forEach(w => (w.rotation.y = t * 3)); legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 8 + (i % 2) * Math.PI) * 0.35)); };
  return g;
}

// label sprite whose text can change (same look as kit.label). Fixed canvas width -> fixed size.
export function dynLabel(parent, worldH, template, { color = '#ffffff', stroke = 'rgba(0,0,0,0.55)' } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 160;
  g.font = `800 ${px}px "Poppins"`; const w = Math.ceil(g.measureText(template).width) + 80;
  c.width = w; c.height = px * 1.5;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(worldH * w / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone(); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, w, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(text, w / 2, c.height / 2);
    g.fillStyle = color; g.fillText(text, w / 2, c.height / 2); tex.needsUpdate = true;
  };
  s.userData.set(template); return s;
}

// ---------- screen-space utilities (call after the Director has placed the camera) ----------
const _v = new THREE.Vector3();
function camAxes(cam) {
  cam.updateMatrixWorld();
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const f = new THREE.Vector3(); cam.getWorldDirection(f); return { r, u, f };
}
// put a sprite at a fixed screen spot: fy = fraction from top of frame for the sprite centre, hFrac = height as fraction of frame
export function screenAnchor(cam, s, fy, hFrac, dist = 20, fx = 0.5) {
  const { r, u, f } = camAxes(cam);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const b = s.userData.baseScale || (s.userData.baseScale = s.scale.clone());
  const k = (2 * half * hFrac) / b.y;
  s.userData.anchorK = k;
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(u, (1 - 2 * fy) * half).addScaledVector(r, (2 * fx - 1) * half);
}
// Move overlay sprites out of the caption band (fraction lo..hi of frame height from the top).
// Positions are restored by restoreBand() at the start of the next frame.
const _bandMoved = new Set();
export function restoreBand() { for (const o of _bandMoved) { o.position.copy(o.userData._bandP); } _bandMoved.clear(); }
export function avoidBand(scene, cam, lo = 0.40, hi = 0.60) {
  const { r, u, f } = camAxes(cam);
  const yLo = 1 - 2 * hi, yHi = 1 - 2 * lo;      // NDC band
  scene.traverseVisible(o => {
    if (!o.isSprite || o.renderOrder !== 10) return;
    o.updateMatrixWorld();
    const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    _v.copy(wp).sub(cam.position); const d = _v.dot(f); if (d <= cam.near) return;
    const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const ws = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
    const y = _v.dot(u) / half, x = _v.dot(r) / half, h = ws.y / half, w = ws.x / half;
    if (Math.abs(x) > 1 + w) return;
    const B = y - o.center.y * h, T = y + (1 - o.center.y) * h;
    if (T < yLo || B > yHi) return;
    // choose the side with room: up (bottom at yHi) or down (top at yLo), staying inside the 0.92 frame margin
    const upShift = yHi - B, dnShift = yLo - T;
    const upOk = T + upShift <= 0.92, dnOk = B + dnShift >= -0.92;
    let s = (y >= (yLo + yHi) / 2) ? (upOk ? upShift : dnShift) : (dnOk ? dnShift : upShift);
    if (!o.userData._bandP) o.userData._bandP = new THREE.Vector3();
    o.userData._bandP.copy(o.position); _bandMoved.add(o);
    const off = u.clone().multiplyScalar(s * half);
    if (o.parent && o.parent.type !== 'Scene') { const pinv = new THREE.Matrix4().copy(o.parent.matrixWorld).invert(); o.position.copy(wp.add(off).applyMatrix4(pinv)); }
    else o.position.add(off);
    o.updateMatrixWorld();
  });
}

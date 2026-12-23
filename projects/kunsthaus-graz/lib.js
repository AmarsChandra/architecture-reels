// Kunsthaus Graz helpers: follow shots (pattern from copenhill/walt-disney lib.js), instanced boxes,
// the bubble surface function (with its "white box" twin for the morph), tram, clock tower, seam texture.
import * as THREE from 'three';

// Adds shots with fn(t, u) -> {pos, look} (punch FOV still applies).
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

// Instanced boxes from [{p:[x,y,z], s:[w,h,d], r:rotY, c:color}] (y = bottom)
const unitBox = (() => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); return g; })();
export function instBoxes(parent, material, list, cast = true, geo = unitBox) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
// 4-sided hip roof (pyramid) with base 1x1, height 1, y = bottom
export const roofGeo = (() => { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); return g; })();

// ---------- the bubble ----------
// Bubble centre and size (metres). ~60 m across, ~23 m tall, flat underside resting on a glass ground floor.
export const BC = { x: 26, z: 0, cy: 12, RX: 30, RY: 11, RZ: 21, floor: 5 };
const noise = (az, el) => 0.05 * Math.sin(2 * az + 1) * Math.cos(2 * el) + 0.035 * Math.sin(3 * az - 0.6) * Math.cos(el) + 0.03 * Math.cos(az) * Math.sin(2 * el + 0.5);
export function blobPoint(az, el) {
  const n = 1 + noise(az, el);
  const x = BC.x + BC.RX * Math.cos(el) * Math.cos(az) * n;
  let y = BC.cy + BC.RY * Math.sin(el) * n;
  const z = BC.z + BC.RZ * Math.cos(el) * Math.sin(az) * n;
  if (y < BC.floor) y = BC.floor + (y - BC.floor) * 0.08;
  return new THREE.Vector3(x, Math.max(y, BC.floor - 0.6), z);
}
// same direction, projected onto a plain box (the "naive" museum)
export function boxPoint(az, el, hx = 27, hy = 11.5, hz = 18) {
  const d = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  const k = Math.min(hx / Math.max(1e-4, Math.abs(d.x)), hy / Math.max(1e-4, Math.abs(d.y)), hz / Math.max(1e-4, Math.abs(d.z)));
  return new THREE.Vector3(BC.x + d.x * k, 11.5 + d.y * k, BC.z + d.z * k);
}
export function blobNormal(az, el) {
  const e = 0.01, p = blobPoint(az, el);
  const a = blobPoint(az + e, el).sub(p), b = blobPoint(az, el + e).sub(p);
  return b.cross(a).normalize();
}
// Morphable surface: returns {mesh, set(k)} where k=0 box, k=1 bubble
export function morphSurface(material, nu = 96, nv = 48) {
  const A = [], B = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const az = (i / nu) * Math.PI * 2, el = -Math.PI / 2 + (j / nv) * Math.PI;
    const p = blobPoint(az, el), q = boxPoint(az, el);
    A.push(q.x, q.y, q.z); B.push(p.x, p.y, p.z); uv.push(i / nu, j / nv);
  }
  const row = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * row + i, b = a + 1, c = a + row, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  const pos = new THREE.Float32BufferAttribute(B.slice(), 3);
  g.setAttribute('position', pos); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.castShadow = mesh.receiveShadow = true;
  let last = -1;
  return {
    mesh,
    set(k) {
      if (Math.abs(k - last) < 1e-4) return; last = k;
      const arr = pos.array;
      for (let n = 0; n < arr.length; n++) arr[n] = A[n] + (B[n] - A[n]) * k;
      pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    },
  };
}

export function seamTexture(base, line, cols, rows) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = line; g.lineWidth = 3;
  for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * 512 / rows); g.lineTo(1024, r * 512 / rows); g.stroke(); }
  for (let k = 0; k <= cols; k++) { g.beginPath(); g.moveTo(k * 1024 / cols, 0); g.lineTo(k * 1024 / cols, 512); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Graz-style tram (green/white), ~27 m long, local +x = forward
export function tram(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const win = kit.mat(0x2d3a46, { roughness: 0.3, unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  for (let s = 0; s < 3; s++) {
    const x = (s - 1) * 9;
    kit.box(g, [8.6, 3.0, 2.5], 0xf4f4ef, [x, 0.4, 0]);
    kit.box(g, [8.62, 0.7, 2.52], 0x2f8f4e, [x, 0.4, 0]);
    kit.box(g, [8.62, 0.35, 2.52], 0x2f8f4e, [x, 3.1, 0]);
    kit.box(g, [7.6, 1.1, 2.56], 0, [x, 1.6, 0], { material: win });
  }
  kit.box(g, [0.3, 1.2, 2.2], 0x2d3a46, [13.4, 1.6, 0], { material: win });
  kit.box(g, [3, 0.5, 0.15], 0x333333, [0, 3.45, 0]);
  g.userData.win = win; return g;
}

export function clockTower(kit, parent, [x, y, z]) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [9, 4, 9], 0xd9cdb5, [0, 0, 0]);
  kit.box(g, [7, 15, 7], 0xf1e6cc, [0, 4, 0]);
  kit.box(g, [9.6, 1.2, 9.6], 0x7a5434, [0, 15.5, 0]);              // wooden gallery
  for (let k = -4; k <= 4; k += 2) for (const s of [-1, 1]) { kit.box(g, [0.25, 1.6, 0.25], 0x6a4a2e, [k, 16.7, s * 4.7]); kit.box(g, [0.25, 1.6, 0.25], 0x6a4a2e, [s * 4.7, 16.7, k]); }
  kit.box(g, [7.4, 3.6, 7.4], 0xf1e6cc, [0, 16.7, 0]);
  const roof = new THREE.Mesh(roofGeo, kit.mat(0x6b4a3a)); roof.scale.set(9, 7, 9); roof.position.y = 20.3; roof.castShadow = true; g.add(roof);
  const hands = [];
  for (const [nx, nz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]]) {
    const face = new THREE.Group(); face.position.set(nx * 3.6, 12.6, nz * 3.6); face.rotation.y = ry; g.add(face);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 20), kit.mat(0xffffff)); disc.position.z = 0.05; face.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.6, 24), kit.mat(0x2a2a2a)); ring.position.z = 0.06; face.add(ring);
    for (const [len, w] of [[2.0, 0.28], [1.3, 0.38]]) {
      const piv = new THREE.Group(); piv.position.z = 0.12; face.add(piv);
      const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.08), kit.mat(0x1a1a1a)); h.position.y = len / 2; piv.add(h);
      hands.push({ piv, fast: len > 1.5 });
    }
  }
  g.userData.hands = hands; return g;
}

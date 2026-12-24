// Hanging Temple helpers: faceted cliff with an overhang, scree, far ridge, hip roofs, halls, railings,
// instanced boxes and an updatable text sprite.
import * as THREE from 'three';

const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// ---------- cliff: vertical face in the x/y plane at z ~ 0, facing +z ----------
// temple zone (|x| < 24, 42 < y < 70) is kept nearly flat; overhang bulges out above it.
export function overhangZ(x, y) {
  const py = y < 68 ? 0 : y < 77 ? sm((y - 68) / 9) : 1 - 0.65 * sm((y - 77) / 28);
  const px = 1 - sm((Math.abs(x) - 30) / 35);
  return 12.5 * py * px;
}
export function cliffZ(x, y) {
  let n = 1.5 * Math.sin(x * 0.11 + y * 0.07) + 1.1 * Math.sin(x * 0.23 - y * 0.19 + 1.3) + 0.7 * Math.sin(x * 0.53 + y * 0.41 + 0.4)
        + 0.5 * Math.sin(x * 0.9 - y * 0.7 + 2.1);
  const flat = (1 - sm((Math.abs(x) - 22) / 6)) * sm((y - 40) / 4) * (1 - sm((y - 68) / 3));
  n *= 1 - 0.85 * flat;
  const far = sm((Math.abs(x) - 50) / 60) * (7 * Math.sin(x * 0.021 + 0.6) + 4 * Math.sin(x * 0.047 + y * 0.02));
  return n - 0.6 * flat + overhangZ(x, y) + far;
}
export function buildCliff(parent, { w = 560, h = 150, y0 = -4 } = {}) {
  const sx = Math.round(w / 3.2), sy = Math.round(h / 2.6);
  const g = new THREE.PlaneGeometry(w, h, sx, sy);
  const p = g.attributes.position, col = [];
  const cA = new THREE.Color(0xb9a68a), cB = new THREE.Color(0x968f86), cC = new THREE.Color(0xa7876d), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + y0 + h / 2;
    p.setXYZ(i, x, y, cliffZ(x, y));
    const s = Math.sin(y * 0.33 + Math.sin(x * 0.05) * 2), r = Math.sin(x * 1.7 + y * 2.3);
    c.copy(cA).lerp(cB, 0.5 + 0.5 * s).lerp(cC, Math.max(0, r) * 0.35);
    if (overhangZ(x, y) > 1 && y < 80) c.multiplyScalar(0.92);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const geo = g.toNonIndexed(); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m);
  return { mesh: m, mat };
}
// sloped scree at the foot of the cliff: y = screeY(z)
export const screeY = z => 20 * Math.pow(Math.max(0, 1 - z / 28), 1.3);
export function buildScree(parent, w = 560) {
  const g = new THREE.PlaneGeometry(w, 30, Math.round(w / 4), 12);
  const p = g.attributes.position, col = [], c = new THREE.Color(), a = new THREE.Color(0xa59a88), b = new THREE.Color(0x8f8b7f);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), v = p.getY(i), z = (v + 15) / 30 * 30 - 1.5;
    const y = screeY(z) + 0.9 * Math.sin(x * 0.31 + z * 0.5) + 0.5 * Math.sin(x * 0.9 - z) - (z > 27 ? 0.5 : 0);
    p.setXYZ(i, x, y, z);
    c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.7 + z * 1.3)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const geo = g.toNonIndexed(); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide }));
  m.receiveShadow = true; parent.add(m); return m;
}
// far ridge across the valley
export function buildRidge(parent, z0 = 175, depth = 200, w = 1400) {
  const g = new THREE.PlaneGeometry(w, depth, 120, 20); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color(), a = new THREE.Color(0x8fae6e), b = new THREE.Color(0xa99c80);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + z0 + depth / 2, k = Math.max(0, (z - z0) / depth);
    const y = Math.pow(k, 0.8) * (70 + 30 * Math.sin(x * 0.009 + 1) + 18 * Math.sin(x * 0.031)) + 3 * Math.sin(x * 0.2 + z * 0.13);
    p.setXYZ(i, x, Math.max(0, y), z);
    c.copy(a).lerp(b, Math.min(1, k * 1.4 + 0.2 * Math.sin(x * 0.05))); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const geo = g.toNonIndexed(); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  m.receiveShadow = true; parent.add(m); return m;
}

// ---------- instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- hip roof: base w x d at y=0, ridge along x at height h, eaves overhang o
export function hipRoofGeo(w, d, h, o = 0.9) {
  const W = w / 2 + o, D = d / 2 + o, r = Math.max(0.3, W - D * 0.9);
  const v = [[-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D], [-r, h, 0], [r, h, 0]];
  const f = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [2, 1, 5], [0, 3, 4], [0, 1, 2], [0, 2, 3]];
  const pos = []; f.forEach(t => t.forEach(k => pos.push(...v[k])));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
const mesh = (parent, geo, mat, [x, y, z]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const bx = (parent, [w, h, d], mat, [x, y, z]) => mesh(parent, new THREE.BoxGeometry(w, h, d), mat, [x, y + h / 2, z]);

// a hall: x0..x1, floor y, z0 (cliff side) .. z1 (front), wall height h. roof: 'hip' | 'skirt' | null
export function hall(parent, M, { x0, x1, y, z0, z1, h, roof = null, roofH = 3.2 }) {
  const g = new THREE.Group(); parent.add(g);
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  bx(g, [w, h, d], M.wall, [cx, y, cz]);
  const n = Math.max(2, Math.round(w / 2.3) + 1);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.2 + (w - 0.4) * i / (n - 1);
    bx(g, [0.32, h, 0.32], M.column, [x, y, z1 + 0.12]);
    if (i < n - 1) {
      const xm = x + (w - 0.4) / (n - 1) / 2;
      bx(g, [(w - 0.4) / (n - 1) - 0.75, h * 0.42, 0.08], M.lattice, [xm, y + h * 0.28, z1 + 0.05]);
      bx(g, [(w - 0.4) / (n - 1) - 0.6, 0.12, 0.12], M.column, [xm, y + h * 0.72, z1 + 0.1]);
    }
  }
  bx(g, [w + 0.3, 0.45, 0.45], M.column, [cx, y + h - 0.45, z1 + 0.12]);           // lintel
  bx(g, [w + 0.4, 0.3, 0.6], M.bracket, [cx, y + h - 0.05, z1 + 0.2]);               // bracket band
  if (roof === 'hip') {
    const r = mesh(g, hipRoofGeo(w, d, roofH), M.roof, [cx, y + h + 0.2, cz]);
    bx(g, [w * 0.55, 0.35, 0.35], M.ridge, [cx, y + h + 0.2 + roofH - 0.1, cz]);
    for (const s of [-1, 1]) { const c = mesh(g, new THREE.ConeGeometry(0.22, 0.9, 5), M.ridge, [cx + s * w * 0.28, y + h + roofH + 0.55, cz]); c.rotation.z = -s * 0.5; }
    g.userData.roofTop = y + h + 0.2 + roofH;
  } else if (roof === 'skirt') {
    const sk = bx(g, [w + 1.2, 0.2, 2.0], M.roof, [cx, y + h + 0.05, z1 + 0.6]); sk.rotation.x = 0.42;
  }
  return g;
}
// railing along x at z (posts + rails) between x0..x1 at deck height y
export function railX(list, x0, x1, y, z, step = 1.1) {
  for (let x = x0; x <= x1 + 1e-6; x += step) list.posts.push({ p: [x, y + 0.55, z], s: [0.12, 1.1, 0.12] });
  list.rails.push({ p: [(x0 + x1) / 2, y + 1.1, z], s: [x1 - x0, 0.12, 0.14] });
  list.rails.push({ p: [(x0 + x1) / 2, y + 0.55, z], s: [x1 - x0, 0.07, 0.08] });
}

// ---------- updatable text sprite (counter) ----------
export function textSprite(parent, maxText, [x, y, z], worldH = 4) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 160;
  g.font = `800 ${px}px "Poppins"`; c.width = Math.ceil(g.measureText(maxText).width) + 100; c.height = px * 1.5;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.scale.set(worldH * c.width / c.height, worldH, 1); s.renderOrder = 10; s.userData.baseScale = s.scale.clone();
  s.position.set(x, y, z); parent.add(s);
  let last = null;
  s.userData.set = text => {
    if (text === last) return; last = text;
    g.clearRect(0, 0, c.width, c.height); g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(text, c.width / 2, c.height / 2);
    g.fillStyle = '#ffffff'; g.fillText(text, c.width / 2, c.height / 2); tex.needsUpdate = true;
  };
  return s;
}

// Meteora helpers: faceted rock pillars with domed tops, houses, a Byzantine church, a winch tower,
// a rope net, ladders, a ridge backdrop and an updatable text sprite.
import * as THREE from 'three';

// ---------- rock pillar ----------
// th = 0 points to +z (x = sin th, z = cos th). r(th, y) is the face radius for 0 <= y <= H.
export function makePillar(parent, { x = 0, z = 0, R0 = 20, H = 100, taper = 0.06, seed = 1, capH = 4, nTh = 44 }) {
  const r = (th, y) => R0 * (1 + taper * (1 - y / H)) * (1 + 0.05 * Math.sin(3 * th + seed) + 0.035 * Math.sin(5 * th + seed * 2.1 + y * 0.025)
    + 0.02 * Math.sin(11 * th + y * 0.08 + seed) + 0.012 * Math.sin(23 * th + y * 0.21) + 0.012 * Math.sin(y * 0.37 + th * 2 + seed));
  const nY = Math.max(8, Math.round(H / 3.2)), nCap = 6;
  const pos = [], col = [], rows = [];
  const cTan = new THREE.Color(0xb3a084), cGrey = new THREE.Color(0x8e8981), cDark = new THREE.Color(0x5f5a55), cTop = new THREE.Color(0x8f9474), c = new THREE.Color();
  const yBot = -3;
  for (let j = 0; j <= nY + nCap; j++) {
    const row = [];
    for (let i = 0; i <= nTh; i++) {
      const th = (i / nTh) * Math.PI * 2;
      let y, rr;
      if (j <= nY) { y = yBot + (H - yBot) * j / nY; rr = r(th, Math.max(0, y)); }
      else { const a = ((j - nY) / nCap) * Math.PI / 2; y = H + capH * Math.sin(a); rr = r(th, H) * Math.cos(a) + (j === nY + nCap ? 0 : 0); }
      const streak = 0.5 + 0.5 * Math.sin(th * 17 + seed + Math.sin(th * 5) * 2), band = 0.5 + 0.5 * Math.sin(y * 0.21 + th * 3);
      c.copy(cTan).lerp(cGrey, streak * 0.8).lerp(cDark, Math.pow(Math.max(0, Math.sin(th * 29 + seed * 3 + y * 0.01)), 3) * 0.85 * (0.4 + 0.6 * band)).multiplyScalar(0.9 + 0.12 * Math.sin(y * 0.9 + th * 7));
      if (j > nY - 1) c.lerp(cTop, j > nY ? 0.75 : 0.3);
      if (y < 3) c.lerp(cGrey, 0.3);
      row.push([Math.sin(th) * rr, y, Math.cos(th) * rr, c.r, c.g, c.b]);
    }
    rows.push(row);
  }
  const push = v => { pos.push(v[0], v[1], v[2]); col.push(v[3], v[4], v[5]); };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nTh; i++) {
    const a = rows[j][i], b = rows[j][i + 1], cc = rows[j + 1][i + 1], d = rows[j + 1][i];
    push(a); push(b); push(cc); push(a); push(cc); push(d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; parent.add(m);
  const P = { mesh: m, x, z, H, R0, capH, r,
    // world point on the face at angle th, height y, pushed out by off
    at(th, y, off = 0) { const rr = r(th, y) + off; return new THREE.Vector3(x + Math.sin(th) * rr, y, z + Math.cos(th) * rr); },
    // summit height at a local offset (dx, dz) from the axis
    topY(dx, dz) { const th = Math.atan2(dx, dz), f = Math.min(1, Math.hypot(dx, dz) / r(th, H)); return H + capH * Math.sqrt(Math.max(0, 1 - f * f)); },
    // radius at any height (cap included) for clipping checks
    radiusAt(th, y) { if (y <= H) return r(th, Math.max(0, y)); if (y >= H + capH) return -1; return r(th, H) * Math.cos(Math.asin((y - H) / capH)); },
  };
  return P;
}

// ---------- far ridge (backdrop) ----------
export function buildRidge(parent, z0 = -330, depth = 260, w = 1800, hMax = 210) {
  const g = new THREE.PlaneGeometry(w, depth, 140, 24); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color(), a = new THREE.Color(0x8aa06c), b = new THREE.Color(0x8c8a80);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), zz = p.getZ(i) + z0 - depth / 2, k = Math.max(0, (z0 - zz) / depth);
    const y = Math.pow(k, 0.7) * (hMax * (0.7 + 0.3 * Math.sin(x * 0.006 + 1)) + 35 * Math.sin(x * 0.023)) + 4 * Math.sin(x * 0.2 + zz * 0.13);
    p.setXYZ(i, x, Math.max(0, y), zz);
    c.copy(a).lerp(b, Math.min(1, k * 1.3 + 0.2 * Math.sin(x * 0.05))); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const geo = g.toNonIndexed(); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  m.receiveShadow = true; parent.add(m); return m;
}

// ---------- simple shapes ----------
const msh = (parent, geo, mat, [x, y, z]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
export const bx = (parent, [w, h, d], mat, [x, y, z]) => msh(parent, new THREE.BoxGeometry(w, h, d), mat, [x, y + h / 2, z]);
// four-sided pyramid roof over a w x d footprint
export function pyrRoof(parent, w, d, h, mat, [x, y, z]) {
  const m = msh(parent, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), mat, [x, y + h / 2, z]);
  m.rotation.y = Math.PI / 4; m.scale.set(w * 1.08, h, d * 1.08); return m;
}
// gable roof along x over w x d
export function gableRoof(parent, w, d, h, mat, [x, y, z]) {
  const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.4, 0); s.lineTo(d / 2 + 0.4, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.6, bevelEnabled: false }); geo.translate(0, 0, -(w + 0.6) / 2); geo.rotateY(Math.PI / 2);
  return msh(parent, geo, mat, [x, y, z]);
}

// a village house
export function house(parent, M, [x, z], w, d, h, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; parent.add(g);
  bx(g, [w, h, d], M.wall, [0, 0, 0]);
  gableRoof(g, w, d, Math.min(w, d) * 0.45, M.tile, [0, h, 0]);
  bx(g, [0.9, 1.3, 0.1], M.door, [w * 0.2, 0, d / 2 + 0.02]);
  for (const s of [-1, 1]) bx(g, [0.8, 0.8, 0.1], M.win, [s * w * 0.3 - w * 0.05, h * 0.5, d / 2 + 0.02]);
  return g;
}

// Byzantine church: cross-in-square with a domed drum, red tiles. Returns group with .parts (for snap-in)
export function church(parent, M, [x, y, z], s = 1, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(s); parent.add(g);
  const parts = [];
  const part = () => { const p = new THREE.Group(); g.add(p); parts.push(p); return p; };
  const a = part(); bx(a, [10, 4.5, 7], M.stone, [0, -1.5, 0]); bx(a, [10.4, 0.5, 7.4], M.brick, [0, 2.8, 0]);
  const b = part(); bx(b, [4.4, 5.5, 9.4], M.stone, [0, -1.5, 0]); bx(b, [12.6, 5.5, 4.4], M.stone, [0, -1.5, 0]);
  const c = part(); gableRoof(c, 12.6, 4.4, 1.8, M.tile, [0, 4, 0]); const r2 = gableRoof(c, 9.4, 4.4, 1.8, M.tile, [0, 4, 0]); r2.rotation.y = Math.PI / 2 + Math.PI / 2;
  const d = part(); msh(d, new THREE.CylinderGeometry(1.9, 1.9, 2.6, 12), M.stone, [0, 5.6, 0]); msh(d, new THREE.CylinderGeometry(2.05, 2.05, 0.3, 12), M.brick, [0, 6.95, 0]);
  const e = part(); const dome = msh(e, new THREE.SphereGeometry(2.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.tile, [0, 7.0, 0]);
  msh(e, new THREE.BoxGeometry(0.15, 1.1, 0.15), M.metal, [0, 9.5, 0]); msh(e, new THREE.BoxGeometry(0.6, 0.15, 0.15), M.metal, [0, 9.7, 0]);
  const f = part(); msh(f, new THREE.CylinderGeometry(2.2, 2.2, 4, 10, 1, false, 0, Math.PI), M.stone, [6.3, 0.5, 0]).rotation.y = 0;
  for (let i = 0; i < 4; i++) bx(f, [0.15, 1.5, 0.6], M.win, [-5.05, 0.6, -2.4 + i * 1.6]);
  g.userData.parts = parts; return g;
}

// ---------- rope net (bag) with optional load ----------
export function ropeNet(parent, M, size = 2.4) {
  const g = new THREE.Group(); parent.add(g);
  const geo = new THREE.IcosahedronGeometry(size, 1); geo.scale(1, 0.85, 1); geo.translate(0, -size * 0.7, 0);
  const bag = new THREE.Mesh(geo, M.netFill); bag.castShadow = true; g.add(bag);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0x3b2a18 }));
  wire.scale.setScalar(1.02); g.add(wire);
  // gathered top + hook ring
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), M.rope); knot.position.y = 0.2; g.add(knot);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, p = new THREE.Vector3(Math.cos(a) * size * 0.75, -size * 0.35, Math.sin(a) * size * 0.75);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5), M.rope);
    const top = new THREE.Vector3(0, 0.2, 0), len = top.distanceTo(p);
    s.position.copy(top).lerp(p, 0.5); s.scale.y = len; s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().sub(top).normalize()); g.add(s);
  }
  g.userData.size = size; return g;
}

// ladder of length L along +y, width w
export function ladder(parent, M, L = 6, w = 1.0) {
  const g = new THREE.Group(); parent.add(g);
  for (const s of [-1, 1]) bx(g, [0.14, L, 0.14], M.wood, [s * w / 2, 0, 0]);
  for (let y = 0.5; y < L; y += 0.6) bx(g, [w, 0.09, 0.1], M.wood, [0, y, 0]);
  return g;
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

// Pont du Gard helpers: valley terrain, arched tiers (extruded with arch holes + masonry texture),
// wedge voussoirs, and props (ox cart, boat, elephant, treadwheel crane, Roman houses, temple).
import * as THREE from 'three';

// ---------- layout (metres). Bridge runs along x, river flows along z, +z = downstream (camera side).
export const TIERS = [
  // x range, bottom, top, thickness, crown height, list of opening [x0,x1]
  { x0: -71, x1: 71, y0: -4, top: 22, th: 6, crown: 19.5,
    open: [[-67, -52], [-47.5, -28.5], [-24, 0.5], [5, 24], [28.5, 45.5], [50, 66]] },
  { x0: -111, x1: 131, y0: 20, top: 42, th: 4, crown: 39.5, open: null },
  { x0: -190, x1: 266, y0: 40, top: 47.2, th: 3, crown: 46.2, open: null },
];
// middle tier: piers above the lower piers plus outer ones (11 openings)
{
  const pc = [-111, -91, -71, -49.75, -26.25, 2.75, 26.25, 47.75, 69, 90, 110.5, 131], pw = 4.2, o = [];
  for (let i = 0; i < pc.length - 1; i++) o.push([pc[i] + (i === 0 ? 2.5 : pw / 2), pc[i + 1] - (i === pc.length - 2 ? 2.5 : pw / 2)]);
  TIERS[1].open = o;
}
// upper tier: 47 small arches along 456 m
{
  const n = 47, L = TIERS[2].x1 - TIERS[2].x0, pitch = L / n, o = [];
  for (let i = 0; i < n; i++) { const c = TIERS[2].x0 + pitch * (i + 0.5); o.push([c - 2.6, c + 2.6]); }
  TIERS[2].open = o;
}
export const TOP = 49;            // walkway / cover level (m)
export const CH = { floor: 47.2, w: 1.2, wall: 0.9 };   // water channel

// valley cross-profile (u = x along the bridge)
const PROF = [[-700, 62], [-260, 56], [-190, 44.5], [-150, 43.5], [-125, 42.5], [-111, 38], [-90, 30], [-71, 19], [-62, 8], [-56, 0], [-30, 0],
  [-28, -2], [6, -2], [8, 0], [56, 0], [62, 6], [71, 18], [100, 29], [131, 38], [150, 42.5], [200, 43.5], [266, 44.5], [330, 56], [700, 62]];
const interp = (P, u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, ya] = P[i - 1], [b, yb] = P[i]; return ya + (yb - ya) * (u - a) / (b - a); } return P[P.length - 1][1]; };
export function shiftZ(z) { const k = Math.min(1, Math.max(0, (Math.abs(z) - 30) / 90)); return 22 * Math.sin(z / 150) * k; }
export function H(x, z) {
  const u = x - shiftZ(z);
  let h = interp(PROF, u);
  const away = Math.min(1, Math.max(0, (Math.abs(u) - 58) / 25));
  const nz = 0.3 + 0.7 * Math.min(1, Math.max(0, (Math.abs(z) - 25) / 60));
  h += away * nz * (Math.sin(x * 0.031 + z * 0.017) * 2.2 + Math.sin(z * 0.045 - x * 0.013) * 1.6 + Math.sin(x * 0.11 + z * 0.09) * 0.7);
  if (h > -1 && h < 0.5 && away === 0) h += Math.sin(x * 0.3) * Math.sin(z * 0.21) * 0.15;
  return h;
}

export function terrain(parent, [w, d], seg, Hf, colorFn, [ox, oz] = [0, 0]) {
  const g = new THREE.PlaneGeometry(w, d, seg[0], seg[1]); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ox, z = p.getZ(i) + oz; const y = Hf(x, z); p.setY(i, y); }
  const ng = g.toNonIndexed(); const q = ng.attributes.position;
  for (let i = 0; i < q.count; i += 3) {
    const ys = [q.getY(i), q.getY(i + 1), q.getY(i + 2)], xs = [q.getX(i), q.getX(i + 1), q.getX(i + 2)], zs = [q.getZ(i), q.getZ(i + 1), q.getZ(i + 2)];
    const slope = (Math.max(...ys) - Math.min(...ys)) / 5;
    colorFn(c, (ys[0] + ys[1] + ys[2]) / 3, slope, (xs[0] + xs[1] + xs[2]) / 3 + ox, (zs[0] + zs[1] + zs[2]) / 3 + oz);
    const hsh = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1; c.multiplyScalar(0.8 + hsh * 0.34);
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  }
  ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ng.computeVertexNormals();
  const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.position.set(ox, 0, oz); m.receiveShadow = true; m.castShadow = true; parent.add(m); return m;
}

// masonry texture: 8 m x 4 m of honey limestone blocks
export function masonryTexture(seed = 1, base = [214, 190, 140]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#7d6a4c'; g.fillRect(0, 0, 512, 256);
  const rows = 5, rh = 256 / rows;
  for (let j = 0; j < rows; j++) {
    let x = -(j % 2) * 50 - r() * 30;
    while (x < 512) {
      const bw = 70 + r() * 70, v = 0.86 + r() * 0.2;
      g.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`;
      g.fillRect(x + 2, j * rh + 2, bw - 4, rh - 4);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 2, j * rh + 2, bw - 4, 5);
      x += bw;
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 8, 1 / 4); t.anisotropy = 4;
  return t;
}

// one tier: rectangle [x0,x1]x[y0,top] with semicircular-headed openings, extruded th along z (centred)
export function tierGeo(T) {
  const s = new THREE.Shape();
  s.moveTo(T.x0, T.y0); s.lineTo(T.x1, T.y0); s.lineTo(T.x1, T.top); s.lineTo(T.x0, T.top); s.lineTo(T.x0, T.y0);
  for (const [a, b] of T.open) {
    const r = (b - a) / 2, xc = (a + b) / 2, ys = T.crown - r, yb = T.y0 + 0.05;
    const h = new THREE.Path(); h.moveTo(a, yb); h.lineTo(a, ys); h.absarc(xc, ys, r, Math.PI, 0, true); h.lineTo(b, yb); h.lineTo(a, yb);
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: T.th, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -T.th / 2); g.computeVertexNormals(); return g;
}

// wedge voussoir (annular sector) in XY, extruded along z (centred)
export function voussoirGeo(r0, r1, a0, a1, depth) {
  const s = new THREE.Shape();
  s.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); s.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1);
  s.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1); s.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); s.lineTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return g;
}

// label sprite whose text can change (same look as kit.label)
export function dynLabel(parent, worldH, template) {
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
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(text, w / 2, c.height / 2);
    g.fillStyle = '#ffffff'; g.fillText(text, w / 2, c.height / 2); tex.needsUpdate = true;
  };
  s.userData.set(template); return s;
}

// ---------- props ----------
export function oxCart(kit, parent, load = 0xd8c08c, blockSize = null) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [4.4, 0.4, 2.2], 0x8a5a3a, [0, 0.9, 0]);
  const cargo = blockSize ? kit.box(g, blockSize, load, [0, 1.3, 0]) : kit.box(g, [3.6, 0.9, 1.8], load, [0, 1.3, 0]);
  const wheels = [];
  for (const z of [-1.2, 1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.22, 10), kit.mat(0x5a3d26)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.8, z); w.castShadow = true; g.add(w); wheels.push(w);
  }
  kit.box(g, [2.6, 0.2, 0.2], 0x5a3d26, [3.4, 0.9, 0]);
  const oxen = [];
  for (const dz of [-0.7, 0.7]) {
    const ox = new THREE.Group(); ox.position.set(5.6, 0, dz); g.add(ox);
    kit.box(ox, [2.4, 1.1, 1.0], 0xe8dcc6, [0, 0.8, 0]);
    kit.box(ox, [0.8, 0.7, 0.65], 0xe8dcc6, [1.5, 1.3, 0]);
    kit.box(ox, [0.12, 0.12, 1.0], 0xf3ead6, [1.6, 1.75, 0]);
    const legs = [];
    for (const [x, z] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) legs.push(kit.box(ox, [0.25, 0.8, 0.25], 0xd6c8ae, [x, 0, z]));
    ox.userData.legs = legs; oxen.push(ox);
  }
  kit.person(g, [4.6, 0, 1.8], 1);
  g.userData.cargo = cargo;
  g.userData.roll = t => { wheels.forEach(w => (w.rotation.y = -t * 2.5)); oxen.forEach((o, n) => o.userData.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 6 + k * Math.PI + n) * 0.35))); };
  return g;
}

export function boat(kit, parent, hull = 0x9a6a3c) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 1.2, 3], hull, [0, -0.5, 0]);
  kit.box(g, [2, 1.8, 1.2], hull, [4.6, -0.4, 0]);
  kit.box(g, [3.5, 1.6, 2.4], 0xd8c08c, [-0.5, 0.7, 0]);   // stone cargo
  kit.person(g, [-3.4, 0.7, 0], 1);
  const pole = kit.box(g, [0.15, 6, 0.15], 0x5a3d26, [-3.6, 0.7, 0.6]); pole.rotation.z = 0.4;
  g.userData.pole = pole;
  return g;
}

export function elephant(kit, parent) {
  const g = new THREE.Group(); parent.add(g); const C = 0x8f9196, D = 0x7d7f84;
  kit.box(g, [4.2, 2.6, 2.4], C, [0, 1.7, 0]);
  const head = new THREE.Group(); head.position.set(2.4, 3.3, 0); g.add(head);
  kit.box(head, [1.6, 1.8, 1.7], C, [0.4, -0.9, 0]);
  const ears = [];
  for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0.2, 0, 0.85 * s); head.add(piv); kit.box(piv, [1.3, 1.9, 0.15], D, [-0.5, -1.0, 0.1 * s]); ears.push(piv); }
  const trunk = [];
  let par = head;
  for (let k = 0; k < 5; k++) { const piv = new THREE.Group(); piv.position.set(k === 0 ? 1.15 : 0, k === 0 ? -1.3 : -0.5, 0); par.add(piv); kit.box(piv, [0.42 - k * 0.04, 0.55, 0.42 - k * 0.04], C, [0, -0.55, 0]); trunk.push(piv); par = piv; }
  for (const s of [1, -1]) { const tk = kit.box(head, [0.9, 0.14, 0.14], 0xf6f0e0, [1.4, -1.6, 0.45 * s]); tk.rotation.z = -0.4; }
  for (const s of [1, -1]) { const e = kit.box(head, [0.1, 0.15, 0.15], 0x111111, [1.2, -0.5, 0.75 * s]); e.castShadow = false; }
  const legs = [];
  for (const [x, z] of [[1.4, 0.75], [1.4, -0.75], [-1.4, 0.75], [-1.4, -0.75]]) legs.push(kit.box(g, [0.85, 1.3, 0.85], C, [x, 0, z]));
  kit.box(g, [0.15, 1.2, 0.15], D, [-2.2, 1.6, 0]).rotation.z = 0.3;
  g.userData.anim = t => { ears.forEach((e, n) => (e.rotation.y = Math.sin(t * 3 + n) * 0.35 * (n ? -1 : 1))); trunk.forEach((p, k) => (p.rotation.z = Math.sin(t * 2.2 - k * 0.5) * 0.22)); };
  return g;
}

// human-powered treadwheel crane. Returns group with .set(t, hookWorldPos)
export function treadCrane(kit, parent, [x, z], boomTip = [0, 15, -6]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); const W = 0x8a6a4a;
  // base frame
  kit.box(g, [7, 0.5, 4.4], W, [0, 0, 0]);
  for (const sz of [-2, 2]) { kit.rod(g, [-2.5, 0.5, sz], [0, 4.2, sz], 0.18, W, { shadow: true }); kit.rod(g, [2.5, 0.5, sz], [0, 4.2, sz], 0.18, W, { shadow: true }); }
  // wheel
  const wheel = new THREE.Group(); wheel.position.set(0, 4.2, 0); g.add(wheel);
  for (const sz of [-1.1, 1.1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.16, 6, 28), kit.mat(W)); ring.position.z = sz; ring.castShadow = true; wheel.add(ring); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; for (const sz of [-1.1, 1.1]) kit.rod(wheel, [0, 0, sz], [Math.cos(a) * 3.6, Math.sin(a) * 3.6, sz], 0.08, W); }
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; kit.rod(wheel, [Math.cos(a) * 3.55, Math.sin(a) * 3.55, -1.1], [Math.cos(a) * 3.55, Math.sin(a) * 3.55, 1.1], 0.09, 0x6f533a); }
  const walkers = [kit.person(g, [-0.5, 0.6, -0.4], 1), kit.person(g, [0.6, 0.6, 0.4], 1)];
  // boom: two legs from base to tip
  const tip = new THREE.Vector3(...boomTip);
  for (const sz of [-1.6, 1.6]) kit.rod(g, [0, 0.5, sz], [tip.x, tip.y, tip.z], 0.22, W, { shadow: true });
  kit.rod(g, [0, 4.2, 0], [tip.x, tip.y, tip.z], 0.05, 0x333333);
  const rope = kit.rod(g, [0, 0, 0], [0, -1, 0], 0.06, 0x333333);
  g.userData.set = (t, hookY) => {
    wheel.rotation.z = t * 1.6;
    walkers.forEach((w, n) => { w.position.y = 0.6 + Math.abs(Math.sin(t * 7 + n)) * 0.12; w.rotation.z = 0.15; });
    rope.position.copy(tip); rope.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI); rope.scale.y = Math.max(0.05, tip.y - hookY);
  };
  g.userData.tipWorld = () => tip.clone().add(g.position);
  return g;
}

// Roman house: cream walls + terracotta hip roof
export function house(kit, parent, [x, z], w, d, h, rot = 0, wall = 0xeee2c8) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
  kit.box(g, [w, h, d], wall, [0, 0, 0]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.71, 1, 4, 1), kit.mat(0xc0603e)); roof.rotation.y = Math.PI / 4;
  roof.scale.set((w + 0.8), Math.min(w, d) * 0.35, (d + 0.8)); roof.position.y = h + Math.min(w, d) * 0.175; roof.castShadow = true; g.add(roof);
  kit.box(g, [1.1, 2.0, 0.1], 0x5a3d26, [0, 0, d / 2 + 0.02]);
  for (const sx of [-w / 3, w / 3]) kit.box(g, [0.9, 0.9, 0.1], 0x3d3328, [sx, h * 0.55, d / 2 + 0.02]);
  return g;
}

// Maison-Carrée-like temple facing +z
export function temple(kit, parent, [x, z]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); const S = 0xf1e6cc;
  kit.box(g, [16, 3, 30], 0xe0d2b2, [0, 0, 0]);
  kit.box(g, [6, 1.5, 4], 0xe0d2b2, [0, 0, 16]);
  kit.box(g, [12, 9, 16], S, [0, 3, -5]);
  for (let i = 0; i < 6; i++) for (const zz of [12, 8, 4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 9, 10), kit.mat(S)); c.position.set(-6.2 + i * 2.48, 7.5, zz); c.castShadow = true; g.add(c); }
  kit.box(g, [14, 1.2, 30], S, [0, 12, -1]);
  const s = new THREE.Shape(); s.moveTo(-7, 0); s.lineTo(7, 0); s.lineTo(0, 3.4); s.lineTo(-7, 0);
  const pg = new THREE.ExtrudeGeometry(s, { depth: 30, bevelEnabled: false }); pg.translate(0, 0, -15);
  const ped = new THREE.Mesh(pg, kit.mat(0xc0603e)); ped.position.set(0, 13.2, -1); ped.castShadow = true; g.add(ped);
  return g;
}

// instanced low-poly trees: pts = [{x,y,z,s,tall}]
export function forest(parent, pts, seed = 1) {
  const trunkG = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5); trunkG.translate(0, 0.8, 0);
  const crownG = new THREE.IcosahedronGeometry(1.3, 0); crownG.translate(0, 2.4, 0);
  const tm = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.9 }), pts.length);
  const cm = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), pts.length);
  const d = new THREE.Object3D(), col = new THREE.Color(); let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const greens = [0x4f8a3c, 0x5f9a45, 0x3f7a35, 0x6faa55, 0x557f3a];
  pts.forEach((p, i) => {
    d.position.set(p.x, p.y, p.z); d.rotation.set(0, rnd() * 6.28, 0);
    d.scale.set(p.s * (p.tall ? 0.65 : 1), p.s * (p.tall ? 1.9 : 1), p.s * (p.tall ? 0.65 : 1)); d.updateMatrix();
    tm.setMatrixAt(i, d.matrix); cm.setMatrixAt(i, d.matrix); cm.setColorAt(i, col.set(greens[(rnd() * greens.length) | 0]));
  });
  for (const m of [tm, cm]) { m.castShadow = true; m.receiveShadow = true; parent.add(m); }
  return cm;
}

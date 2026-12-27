// Colosseum helpers: ellipse maths, ring/extrusion geometry, instanced parts with per-instance growth,
// painted numerals, a dynamic counter label, and small Roman props (boats, ox carts, lions, the Colossus).
import * as THREE from 'three';

// ---------- layout (metres). Ellipse centre at the origin, long axis along x, +z = south (camera side).
export const A = 94, B = 78;              // outer facade semi-axes (~188 x 156 m)
export const AA = 41, AB = 24;            // arena semi-axes
export const STOREY = [0, 10.5, 22, 33.5, 48];   // storey levels (attic top ~48 m)
export const NB = 80;                     // bays / arches

// points equally spaced by arc length around an ellipse: {x,z,rot,nx,nz}
export function arcSamples(a, b, n, offset = 0.5) {
  const M = 4000, cum = [0], pts = [];
  for (let i = 1; i <= M; i++) {
    const t0 = (i - 1) / M * Math.PI * 2, t1 = i / M * Math.PI * 2;
    cum.push(cum[i - 1] + Math.hypot(a * (Math.cos(t1) - Math.cos(t0)), b * (Math.sin(t1) - Math.sin(t0))));
  }
  const L = cum[M]; let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (k + offset) / n * L; while (cum[j + 1] < s) j++;
    const th = (j + (s - cum[j]) / (cum[j + 1] - cum[j])) / M * Math.PI * 2;
    const x = a * Math.cos(th), z = b * Math.sin(th);
    let nx = Math.cos(th) / a, nz = Math.sin(th) / b; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    pts.push({ x, z, th, nx, nz, rot: Math.atan2(nx, nz) });
  }
  return { pts, L };
}

function ellipsePath(path, a, b, seg, rev = false) {
  for (let i = 0; i <= seg; i++) {
    const t = (rev ? -1 : 1) * i / seg * Math.PI * 2;
    const x = a * Math.cos(t), y = b * Math.sin(t);
    i === 0 ? path.moveTo(x, y) : path.lineTo(x, y);
  }
}
// solid elliptical ring from y=0 to y=h (outer ao,bo / inner ai,bi)
export function ringGeo(ao, bo, ai, bi, h, seg = 160) {
  const s = new THREE.Shape(); ellipsePath(s, ao, bo, seg);
  if (ai > 0) { const hole = new THREE.Path(); ellipsePath(hole, ai, bi, seg, true); s.holes.push(hole); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g;
}
// flat ellipse disk, horizontal
export function diskGeo(a, b, seg = 96) { const g = new THREE.CircleGeometry(1, seg); g.rotateX(-Math.PI / 2); g.scale(a, 1, b); return g; }
// big flat ground rectangle with an elliptical hole
export function groundGeo(W, D, a, b) {
  const s = new THREE.Shape(); s.moveTo(-W / 2, -D / 2); s.lineTo(W / 2, -D / 2); s.lineTo(W / 2, D / 2); s.lineTo(-W / 2, D / 2); s.lineTo(-W / 2, -D / 2);
  const h = new THREE.Path(); ellipsePath(h, a, b, 128, true); s.holes.push(h);
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g;
}

// Instanced boxes that can each grow from their base. entries: {x,y0,z,w,h,d,r, ...}
export class InstSet {
  constructor(parent, material, list, { cast = true, geo = null, color = null } = {}) {
    this.list = list; this.m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
    this.m.castShadow = cast; this.m.receiveShadow = true; this.d = new THREE.Object3D(); parent.add(this.m);
    if (color) { const c = new THREE.Color(); list.forEach((e, i) => this.m.setColorAt(i, c.set(color(e, i)))); }
    this.apply(() => 1);
  }
  // fn(e,i) -> k (0..1 growth) or {k, dx,dy,dz, ry, rx, rz, s}
  apply(fn) {
    const d = this.d;
    this.list.forEach((e, i) => {
      let o = fn(e, i); if (typeof o === 'number') o = { k: o };
      const k = Math.max(1e-4, o.k ?? 1), s = o.s ?? 1;
      d.position.set(e.x + (o.dx || 0), e.y0 + e.h * k * s / 2 + (o.dy || 0), e.z + (o.dz || 0));
      d.rotation.set(o.rx || 0, (e.r || 0) + (o.ry || 0), o.rz || 0);
      d.scale.set(e.w * s * (o.kw ?? 1), e.h * k * s, e.d * s * (o.kw ?? 1)); d.updateMatrix(); this.m.setMatrixAt(i, d.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}

// flat painted text (not an overlay): plane facing +z in local space
export function textPlane(parent, text, worldH, color = '#b8322a') {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 64;
  g.font = `800 ${px}px "Poppins"`; const w = Math.ceil(g.measureText(text).width) + 20;
  c.width = w; c.height = px * 1.3; g.font = `800 ${px}px "Poppins"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.fillText(text, w / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(worldH * w / c.height, worldH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  parent.add(m); return m;
}
export function roman(n) {
  const v = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = '';
  for (const [k, r] of v) while (n >= k) { s += r; n -= k; }
  return s;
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

// ---------- props ----------
export function boat(kit, parent, hull = 0xd9a63a) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [12, 1.4, 3.6], hull, [0, -0.5, 0]);
  kit.box(g, [3, 2.2, 1.4], hull, [6.4, -0.3, 0]);                 // raised prow
  kit.box(g, [5, 0.2, 3.2], 0xb8322a, [-1, 2.6, 0]);              // canopy
  for (const x of [-3.2, 1.2]) for (const z of [-1.3, 1.3]) kit.box(g, [0.25, 2.0, 0.25], 0xf2e6c8, [x, 0.6, z]);
  kit.person(g, [-1, 0.9, 0], 1); kit.person(g, [0.4, 0.9, 0.4], 1);
  const oars = [];
  for (let k = 0; k < 5; k++) for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(-4 + k * 2, 0.7, 1.8 * s); g.add(piv);
    const o = kit.box(piv, [0.18, 0.18, 4.2], 0x8a6a4a, [0, 0, 2.1 * s], { center: true }); o.castShadow = false;
    piv.userData.s = s; oars.push(piv);
  }
  g.userData.row = t => oars.forEach((p, i) => { const ph = t * 4.5; p.rotation.y = Math.sin(ph) * 0.45 * p.userData.s; p.rotation.x = (Math.cos(ph) * 0.25 - 0.2) * p.userData.s; });
  return g;
}

export function oxCart(kit, parent, load = 0xd8cdb4) {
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
  for (const [x, z] of [[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]]) kit.box(ox, [0.25, 0.8, 0.25], 0xd6c8ae, [x, 0, z]);
  kit.person(g, [4.4, 0, 1.6], 1);
  g.userData.roll = t => wheels.forEach(w => (w.rotation.y = t * 3));
  return g;
}

export function lion(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [2.2, 0.9, 0.9], 0xd4a04a, [0, 0.7, 0]);
  kit.box(g, [1.0, 1.1, 1.2], 0x9a5a22, [1.2, 1.0, 0]);           // mane
  kit.box(g, [0.6, 0.55, 0.6], 0xd4a04a, [1.75, 1.15, 0]);         // face
  const legs = [];
  for (const [x, z] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) legs.push(kit.box(g, [0.25, 0.7, 0.25], 0xc8943e, [x, 0, z]));
  kit.box(g, [0.9, 0.15, 0.15], 0xd4a04a, [-1.5, 1.0, 0]);
  g.scale.setScalar(s);
  g.userData.walk = t => legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 10 + (i % 2) * Math.PI) * 0.5));
  return g;
}

export function colossus(kit, parent, [x, z], h = 30) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const br = { metalness: 0.55, roughness: 0.45 };
  kit.box(g, [10, 6, 10], 0xd9cfbf, [0, 0, 0]);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, h * 0.62, 10), kit.mat(0xb7894a, br)); body.position.y = 6 + h * 0.31; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10), kit.mat(0xb7894a, br)); head.position.y = 6 + h * 0.62 + 2.2; head.castShadow = true; g.add(head);
  const hy = 6 + h * 0.62 + 2.6;
  for (let i = 0; i < 7; i++) { const f = (i - 3) * 0.32; kit.rod(g, [0, hy, 0], [0, hy + 5.5 * Math.cos(f), 5.5 * Math.sin(f)], 0.35, 0xd6a84e, { ...br, shadow: true }); }
  kit.rod(g, [0, 6 + h * 0.55, 2.6], [0, 6 + h * 0.95, 5], 0.8, 0xb7894a, { ...br, shadow: true });   // raised arm
  return g;
}

// Louvre Pyramid helpers: instanced parts, mansard palace wings, the glass pyramid (diamond grid + cable net),
// triangular pools, Paris filler, follow shots and an updatable text sprite.
import * as THREE from 'three';

// ---------- layout constants (metres). Pyramid centre at the origin, Seine to +z (south), Tuileries to -x (west).
export const PA = 17.7, PH = 21.6;              // pyramid half-base (35.4 m base), height
export const CZ = 70;                           // courtyard inner faces of the north/south wings at z = ±CZ
export const EX = 75;                           // inner face of the east (Sully) wing
export const WX = -150;                         // west ends of the U
export const HALL = { x0: -52, x1: 74, z0: -68, z1: 68, y: -12 };   // underground hall pit (Hall Napoléon)
export const CAR = { x: -195, z: 0, h: 20, y: -9 };                 // Carrousel pit (inverted pyramid)
export const SEINE = { z0: 132, z1: 232 };

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// unit mansard (gable ends): base 1 x 1 at y=0, top narrowed in z to `top`, height 1, centred in x/z
export function mansardGeo(top = 0.42, taperX = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * top); if (taperX) p.setX(i, p.getX(i) * taperX); }
  g.computeVertexNormals(); return g;
}

// vertical prism over a polygon in plan [[x,z],...] from y0 to y1
export function prismGeo(pts, y0, y1) {
  const pos = [], n = pts.length;
  const cx = pts.reduce((a, p) => a + p[0], 0) / n, cz = pts.reduce((a, p) => a + p[1], 0) / n;
  for (let i = 0; i < n; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n];
    pos.push(cx, y1, cz, bx, y1, bz, ax, y1, az);                       // top fan
    pos.push(cx, y0, cz, ax, y0, az, bx, y0, bz);                       // bottom fan
    pos.push(ax, y0, az, ax, y1, az, bx, y1, bz, ax, y0, az, bx, y1, bz, bx, y0, bz); // side
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals(); return g;
}
export function inset(pts, d) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return [x - dx / l * d, z - dz / l * d]; });
}

// box oriented from A to B
export function segBox(parent, A, B, w, h, material) {
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + 0.05), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().sub(A).normalize());
  m.castShadow = true; parent.add(m); return m;
}

// ---------- palace wings ----------
// wing = {x0,x1,z0,z1, h, faces:[+1/-1 ...] (which long faces get windows), pav:[positions along the axis], pavH}
export function buildPalace(parent, kit, wings) {
  const L = { body: [], pil: [], win: [], frame: [], corn: [], roof: [], pavRoof: [], dorm: [], dormRoof: [], plinth: [] };
  const BAY = 4.4;
  for (const w of wings) {
    const alongX = (w.x1 - w.x0) >= (w.z1 - w.z0);
    const len = alongX ? w.x1 - w.x0 : w.z1 - w.z0, dep = alongX ? w.z1 - w.z0 : w.x1 - w.x0;
    const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2, H = w.h ?? 18, r = alongX ? 0 : Math.PI / 2;
    // local (u along axis, v across) -> world
    const W = (u, y, v) => alongX ? [cx + u, y, cz + v] : [cx + v, y, cz + u];
    L.body.push({ p: W(0, H / 2, 0), s: [len, H, dep], r });
    L.plinth.push({ p: W(0, 0.6, 0), s: [len + 0.4, 1.2, dep + 0.4], r });
    L.corn.push({ p: W(0, H + 0.4, 0), s: [len + 0.6, 0.8, dep + 1.4], r });
    L.corn.push({ p: W(0, H * 0.5, 0), s: [len + 0.2, 0.35, dep + 0.5], r });
    L.roof.push({ p: W(0, H + 0.8, 0), s: [len, 8, dep], r });
    const pav = w.pav || [];
    const nb = Math.floor(len / BAY);
    for (const side of [-1, 1]) {
      if (!(w.faces || [-1, 1]).includes(side)) continue;
      const v = side * (dep / 2);
      for (let b = 0; b < nb; b++) {
        const u = -len / 2 + (b + 0.5) * (len / nb);
        if (pav.some(pu => Math.abs(pu - u) < 13)) continue;
        for (const [y, hh] of [[3.6, 4.4], [10.2, 3.8], [14.9, 2.4]]) {
          const ww = y < 5 ? 2.4 : 2.0;
          L.frame.push({ p: W(u, y, v + side * 0.12), s: alongX ? [ww + 0.6, hh + 0.6, 0.3] : [0.3, hh + 0.6, ww + 0.6] });
          L.win.push({ p: W(u, y, v + side * 0.22), s: alongX ? [ww, hh, 0.3] : [0.3, hh, ww] });
        }
        const up = u + len / nb / 2;
        if (b < nb - 1) L.pil.push({ p: W(up, H / 2, v + side * 0.3), s: alongX ? [0.8, H, 0.6] : [0.6, H, 0.8] });
        if (b % 2 === 0) {
          L.dorm.push({ p: W(u, H + 2.6, v - side * 1.6), s: alongX ? [1.8, 2.6, 1.8] : [1.8, 2.6, 1.8] });
          L.dormRoof.push({ p: W(u, H + 3.9, v - side * 1.6), s: alongX ? [2.4, 0.5, 2.2] : [2.2, 0.5, 2.4] });
        }
      }
    }
    // pavilions: taller, deeper blocks with steep truncated roofs
    for (const pu of pav) {
      const PH_ = w.pavH ?? H + 5, pd = dep + 5, pl = 24;
      L.body.push({ p: W(pu, PH_ / 2, 0), s: alongX ? [pl, PH_, pd] : [pl, PH_, pd], r });
      L.corn.push({ p: W(pu, PH_ + 0.4, 0), s: [pl + 1, 0.8, pd + 1], r });
      L.pavRoof.push({ p: W(pu, PH_ + 0.8, 0), s: [pl, w.pavRoof ?? 12, pd], r });
      for (const side of [-1, 1]) for (let k = -2; k <= 2; k++) for (const [y, hh] of [[4, 5], [11, 4.2], [17, 3]]) {
        if (y > PH_ - 2) continue;
        const v = side * pd / 2, u = pu + k * 4.4;
        L.frame.push({ p: W(u, y, v + side * 0.12), s: alongX ? [2.6, hh + 0.6, 0.3] : [0.3, hh + 0.6, 2.6] });
        L.win.push({ p: W(u, y, v + side * 0.22), s: alongX ? [2.0, hh, 0.3] : [0.3, hh, 2.0] });
      }
      for (const side of [-1, 1]) for (const k of [-1, 1]) L.pil.push({ p: W(pu + k * 11, PH_ / 2, side * (pd / 2 + 0.3)), s: alongX ? [1.6, PH_, 0.8] : [0.8, PH_, 1.6] });
    }
  }
  const g = new THREE.Group(); parent.add(g);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const mats = { stone: M(0xeadfc4), pil: M(0xf3ead6), win: M(0x34495c, { roughness: 0.3 }), frame: M(0xfbf6ea), roof: M(0x5a6878, { roughness: 0.7 }), dorm: M(0xf3ead6), plinth: M(0xd2c5a8) };
  instBoxes(g, mats.stone, L.body);
  instBoxes(g, mats.plinth, L.plinth);
  instBoxes(g, mats.pil, L.pil);
  instBoxes(g, mats.frame, L.frame, false);
  instBoxes(g, mats.win, L.win, false);
  instBoxes(g, mats.pil, L.corn);
  instBoxes(g, mats.roof, L.roof, true, mansardGeo(0.42));
  instBoxes(g, mats.roof, L.pavRoof, true, mansardGeo(0.35, 0.35));
  instBoxes(g, mats.dorm, L.dorm);
  instBoxes(g, mats.roof, L.dormRoof);
  return { group: g, mats };
}

// Haussmann-ish filler: cream blocks with slate mansards + chimneys, skipping cells where skip(x,z) is true
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], R = [], C = [], Wn = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.9) continue;
    const w = cell * (0.72 + r() * 0.12), d = cell * (0.72 + r() * 0.12), h = 15 + r() * 7;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let k = 0; k < 3; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 4.5, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.2, 0.8] });
    for (let y = 4; y < h - 2; y += 3.3) { Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.3, d * 0.82] }); }
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe9dcc2, { unique: true }), A);
  instBoxes(g, kit.mat(0x6a7584, { unique: true }), R, true, mansardGeo(0.5, 0.8));
  instBoxes(g, kit.mat(0xc98d6e, { unique: true }), C);
  instBoxes(g, kit.mat(0x8396a8, { unique: true }), Wn, false);
  return g;
}

// ---------- the pyramid ----------
// face k: base corners A,B (counter-clockwise seen from outside), apex C. Points P(s,a) = A + s(B-A) + t(C-A), a = 1-s-t.
export function pyramidFaces(a, h) {
  const c = [[-a, 0, -a], [a, 0, -a], [a, 0, a], [-a, 0, a]].map(v => new THREE.Vector3(...v)), C = new THREE.Vector3(0, h, 0);
  return [[c[1], c[0]], [c[2], c[1]], [c[3], c[2]], [c[0], c[3]]].map(([A, B]) => ({ A, B, C }));     // N, E, S, W
}
const fp = (f, s, al) => { const t = 1 - s - al; return f.A.clone().multiplyScalar(al).add(f.B.clone().multiplyScalar(s)).add(f.C.clone().multiplyScalar(t)); };
// Glass panes as one geometry per pyramid, ordered bottom row first so drawRange reveals them in sequence.
export function buildPyramid(parent, kit, { a = PA, h = PH, n = 18, mullion = 0.12, glassColor = 0xd6ecf6, net = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const faces = pyramidFaces(a, h);
  const panes = [];                // {tri:[v...], row}
  faces.forEach((f, fi) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (i + j > n - 1) continue;
      const p00 = fp(f, i / n, j / n), p10 = fp(f, (i + 1) / n, j / n), p01 = fp(f, i / n, (j + 1) / n);
      const row = n - 1 - (i + j);   // 0 = apex region... we want bottom first: base edge is t=0 -> i+j = n-1
      if (i + j === n - 1) panes.push({ v: [p00, p10, p01], row: 0, fi, i });
      else { const p11 = fp(f, (i + 1) / n, (j + 1) / n); panes.push({ v: [p00, p10, p11, p00, p11, p01], row: n - 1 - (i + j) - 0, fi, i }); }
    }
  });
  // bottom (base) rows first: base triangles have i+j=n-1 (row 0); rhombi with i+j=n-2 next, etc.
  panes.forEach(p => (p.order = p.v.length === 3 ? 0 : (n - 1) - (p.row) ));
  panes.sort((p, q) => q.order - p.order || p.fi - q.fi || p.i - q.i);
  // recompute: base triangles row 0 should come first -> sort ascending by height of centroid
  panes.forEach(p => (p.cy = p.v.reduce((s, v) => s + v.y, 0) / p.v.length));
  panes.sort((p, q) => p.cy - q.cy || p.fi - q.fi);
  const pos = [], cum = [0];
  panes.forEach(p => { p.v.forEach(v => pos.push(v.x, v.y, v.z)); cum.push(cum[cum.length - 1] + p.v.length); });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  const glassMat = new THREE.MeshStandardMaterial({ color: glassColor, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.25, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(geo, glassMat); glass.renderOrder = 2; g.add(glass);
  const flashMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 0.9, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  const flash = new THREE.Mesh(geo.clone(), flashMat); flash.renderOrder = 3; flash.visible = false; g.add(flash);
  // mullions: both line families on every face + thicker edges
  const mulMat = kit.mat(0x7f8891, { unique: true, roughness: 0.4, metalness: 0.5 });
  const mulls = new THREE.Group(); g.add(mulls);
  faces.forEach(f => {
    for (let i = 1; i < n; i++) {
      segBox(mulls, fp(f, i / n, 1 - i / n), fp(f, i / n, 0), mullion, mullion, mulMat);
      segBox(mulls, fp(f, 1 - i / n, i / n), fp(f, 0, i / n), mullion, mullion, mulMat);
    }
    segBox(mulls, f.A, f.C, mullion * 2.4, mullion * 2.4, mulMat);
    segBox(mulls, f.A, f.B, mullion * 2.4, mullion * 2.4, mulMat);
  });
  mulls.children.forEach(m => (m.castShadow = false));
  // inner steel lace: struts on every 2nd grid line offset inward, posts at nodes, cables on an inner layer
  const netParts = [];
  let netG = null;
  if (net) {
    netG = new THREE.Group(); g.add(netG);
    const strutMat = kit.mat(0x9aa3ab, { unique: true, metalness: 0.6, roughness: 0.35 });
    const cabMat = kit.mat(0x9aa3ab, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0 });
    const nodeMat = kit.mat(0xdfe4e8, { unique: true, metalness: 0.7, roughness: 0.25, emissive: 0xffe9a8, emissiveIntensity: 0 });
    const nodes = [];
    faces.forEach((f, fi) => {
      const nrm = f.B.clone().sub(f.A).cross(f.C.clone().sub(f.A)).normalize();
      const inward = nrm.clone().multiplyScalar(nrm.dot(f.A.clone().setY(0).normalize().setY(0.6)) > 0 ? -1 : 1);
      const off = (p, d) => p.clone().addScaledVector(inward, d);
      for (let i = 2; i < n; i += 2) {
        const A1 = off(fp(f, i / n, 1 - i / n), 0.45), B1 = off(fp(f, i / n, 0), 0.45);
        const A2 = off(fp(f, 1 - i / n, i / n), 0.45), B2 = off(fp(f, 0, i / n), 0.45);
        netParts.push({ m: kit.rod(netG, A1.toArray(), B1.toArray(), 0.09, 0, { material: strutMat }), k: i / n, kind: 0 });
        netParts.push({ m: kit.rod(netG, A2.toArray(), B2.toArray(), 0.09, 0, { material: strutMat }), k: i / n, kind: 0 });
        netParts.push({ m: kit.rod(netG, off(fp(f, i / n, 1 - i / n), 1.6).toArray(), off(fp(f, i / n, 0), 1.6).toArray(), 0.04, 0, { material: cabMat }), k: i / n, kind: 1 });
        netParts.push({ m: kit.rod(netG, off(fp(f, 1 - i / n, i / n), 1.6).toArray(), off(fp(f, 0, i / n), 1.6).toArray(), 0.04, 0, { material: cabMat }), k: i / n, kind: 1 });
      }
      for (let i = 2; i < n; i += 2) for (let j = 2; j < n; j += 2) {
        if (i + j > n - 2) continue;
        const p = fp(f, i / n, j / n);
        netParts.push({ m: kit.rod(netG, off(p, 0.45).toArray(), off(p, 1.6).toArray(), 0.05, 0, { material: strutMat }), k: (i + j) / n, kind: 2 });
        nodes.push({ p: off(p, 0.45).toArray(), s: [0.32, 0.32, 0.32] });
      }
    });
    const nodeMesh = instBoxes(netG, nodeMat, nodes, false, new THREE.IcosahedronGeometry(1, 0));
    netG.userData = { cabMat, nodeMat, nodeMesh };
  }
  return { group: g, glass, glassMat, flash, flashMat, cum, nPanes: panes.length, mulls, mulMat, netG, netParts, faces };
}
export const facePoint = fp;

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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

// ---------- text sprite whose text can change (counters) ----------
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

// position along a polyline (array of Vector3) at distance d (wraps)
export function alongPath(pts, d) {
  let total = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); seg.push(l); total += l; }
  let x = ((d % total) + total) % total;
  for (let i = 0; i < seg.length; i++) { if (x <= seg[i]) return pts[i].clone().lerp(pts[i + 1], x / seg[i]); x -= seg[i]; }
  return pts[pts.length - 1].clone();
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

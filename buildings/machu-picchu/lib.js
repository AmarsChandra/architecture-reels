// Machu Picchu helpers: ridge heightfield (saddle town, Huayna Picchu, Machu Picchu mountain, Urubamba ring),
// instanced parts, Inca houses, terraces, llamas, train/bus, text sprite.
// World: ridge crest along x (z = 0). Town plateau x -75..70, |z| < 20 at y = 0. Agricultural terraces on +z slope.
// Huayna Picchu peak at (165, 0), Machu Picchu mountain at (-260, -30). Urubamba river ring r ~ 260 around the origin.
import * as THREE from 'three';

const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const NT = 16, TD = 4.2, TH = 3.02, TZ0 = 20;        // terraces: count, depth, height, first back edge
export const tx0 = k => -62 + k * 0.7, tx1 = k => (k <= 5 ? 56 : 58 - k * 1.0);
export const tTop = k => -k * TH;
export const RIVER_R = 262, TRAIN_R = 287;

const noise = (x, z) => 2.2 * Math.sin(x * 0.043 + z * 0.031) + 1.4 * Math.sin(x * 0.11 - z * 0.083 + 1.3) + 0.8 * Math.sin(z * 0.19 + x * 0.05);
function drop(d) { if (d < 20) return 0; if (d < 95) return 0.72 * (d - 20); return 54 + 1.5 * (d - 95); }
export function heightAt(x, z) {
  let c = 0;
  if (x > 75) c = -(x - 75) * 0.9; else if (x < -80) c = (-80 - x) * 0.6;
  let ridge = c - drop(Math.abs(z));
  const calm = z > 0 && x > -72 && x < 66 && z < 104 ? 0 : 1;          // no bumps under the terraces
  if (Math.abs(z) > 22 || x < -80 || x > 75) ridge += calm * noise(x, z) * sm((Math.abs(z) - 20) / 10 + 0.001 + (x < -80 || x > 75 ? 1 : 0));
  // cut face at the east end of the sectioned terraces (so the layered cutaway is visible)
  if (x > 53.9 && z > 21 && z < 48) ridge -= 7 * sm((x - 54) / 1.9) * sm((48 - z) / 6) * sm((z - 21) / 2);
  const rHP = Math.hypot(x - 165, z), hp = 118 - 2.5 * rHP + 4 * Math.sin(x * 0.2 + z * 0.3);
  const rMP = Math.hypot(x + 260, z + 30), mp = 210 - 1.25 * rMP + 6 * Math.sin(x * 0.07 - z * 0.05);
  const r = Math.hypot(x, z);
  const floor = Math.abs(r - RIVER_R) < 16 ? -128 : -116 + 0.6 * Math.sin(x * 0.05 + z * 0.04);
  const outer = r > 318 ? -116 + (r - 318) * 1.25 + 14 * Math.sin(Math.atan2(z, x) * 7) + noise(x, z) * 3 : -1e9;
  return Math.max(ridge, hp, mp, floor, outer);
}

export function buildTerrain(parent) {
  const axis = () => { const a = []; for (let v = -470; v < -120; v += 9) a.push(v); for (let v = -120; v < 120; v += 2) a.push(v); for (let v = 120; v <= 470; v += 9) a.push(v); return a; };
  const xs = axis(), zs = axis();
  const H = zs.map(z => xs.map(x => heightAt(x, z)));
  const pos = [], col = [];
  const cLawn = new THREE.Color(0x9fcf76), cForest = new THREE.Color(0x4f8f48), cForest2 = new THREE.Color(0x3f7a3e), cRock = new THREE.Color(0x8d8a7c),
    cFloor = new THREE.Color(0x77a456), cBank = new THREE.Color(0xb7a785), cCut = new THREE.Color(0x8a6a4a), c = new THREE.Color();
  const tri = (a, b, d) => {
    pos.push(...a, ...b, ...d);
    const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, z = (a[2] + b[2] + d[2]) / 3;
    const ys = [a[1], b[1], d[1]], span = Math.max(...ys) - Math.min(...ys);
    const ext = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[0] - d[0]), Math.abs(a[2] - b[2]), Math.abs(a[2] - d[2])) || 1;
    const slope = span / ext;
    if (Math.abs(z) < 20.5 && x > -78 && x < 72) c.copy(cLawn);
        else if (y < -126) c.copy(cBank);
    else if (y < -114 && slope < 0.3) c.copy(cFloor);
    else if (slope > 1.9 || y > 95) c.copy(cRock);
    else c.copy(cForest).lerp(cForest2, 0.5 + 0.5 * Math.sin(x * 0.07 + z * 0.05));
    const hsh = Math.sin(x * 12.9898 + z * 78.233 + y * 3.7) * 43758.5453; c.multiplyScalar(0.9 + 0.2 * (hsh - Math.floor(hsh)));
    for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
  };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const p00 = [xs[i], H[j][i], zs[j]], p10 = [xs[i + 1], H[j][i + 1], zs[j]], p01 = [xs[i], H[j + 1][i], zs[j + 1]], p11 = [xs[i + 1], H[j + 1][i + 1], zs[j + 1]];
    tri(p00, p01, p10); tri(p10, p01, p11);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, transparent: true, opacity: 1 }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  return m;
}

// instanced boxes / any geometry: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY, rx?, rz?, c?:color}
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); m.userData.list = list; return m;
}
// re-pose instances: f(o, i, d:Object3D) -> sets d / returns false to hide
export function reinst(m, f) {
  const d = new THREE.Object3D();
  m.userData.list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s);
    if (f(o, i, d) === false) d.scale.set(0, 0, 0);
    d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
}

// gable roof prism: unit footprint 1 x 1 (x along ridge), height 1, base at y = 0
export function gableGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2);
  g.computeVertexNormals(); return g;
}
// trapezoid (wider at the bottom) in the xy-plane, extruded by depth along z, centred
export function trapGeo(wb, wt, h, depth) {
  const s = new THREE.Shape(); s.moveTo(-wb / 2, 0); s.lineTo(wb / 2, 0); s.lineTo(wt / 2, h); s.lineTo(-wt / 2, h); s.lineTo(-wb / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); g.computeVertexNormals(); return g;
}

// Inca house: stone walls, steep thatched gable roof, trapezoid door. Returns group (origin at ground centre)
const GABLE = gableGeo();
export function incaHouse(parent, M, [x, y, z], rotY = 0, w = 5.4, d = 4, h = 2.6) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.stone); wall.position.y = h / 2; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const roof = new THREE.Mesh(GABLE, M.thatch); roof.scale.set(w + 0.8, 2.6, d + 0.8); roof.position.y = h; roof.castShadow = true; g.add(roof);
  const door = new THREE.Mesh(M.doorGeo, M.dark); door.position.set(-w * 0.18, 0, d / 2 + 0.02); g.add(door);
  for (const s of [-1, 1]) { const n = new THREE.Mesh(M.nicheGeo, M.dark); n.position.set(s * w / 2 + s * 0.02, 1.0, 0); n.rotation.y = Math.PI / 2; g.add(n); }
  return g;
}

// llama (~1.8 m)
export function llama(parent, color = 0xf2ebdd) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true });
  const add = (geo, p, r = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.z = r; o.castShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.3, 0.6, 0.55), [0, 1.05, 0]);
  add(new THREE.BoxGeometry(0.28, 0.9, 0.28), [0.55, 1.65, 0], -0.12);
  add(new THREE.BoxGeometry(0.45, 0.26, 0.26), [0.72, 2.1, 0]);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.22, 0.06), [0.58, 2.32, 0.08 * s]);
  const legs = [];
  for (const [dx, dz] of [[0.5, 0.2], [0.5, -0.2], [-0.5, 0.2], [-0.5, -0.2]]) { const l = add(new THREE.BoxGeometry(0.14, 0.8, 0.14), [dx, 0.4, dz]); legs.push(l); }
  g.userData.legs = legs; return g;
}

// tube helper (drape along points), returns mesh with geometry draw-range growth via .userData.grow(k)
export function tube(parent, pts, radius, material, seg = 200) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, seg, radius, 6, false);
  const m = new THREE.Mesh(geo, material); parent.add(m);
  const n = geo.index.count;
  m.userData.grow = k => { geo.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, k)) * n / 6 / 6) * 36); m.visible = k > 0.001; };
  m.userData.curve = curve; return m;
}

// box oriented from A to B (Vector3), width w, height h
export function segBox(parent, A, B, w, h, material) {
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, len + 0.05), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.lookAt(B); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

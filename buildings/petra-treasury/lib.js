// Petra Treasury helpers: rock massif heightfield (plaza + facade recess + winding Siq + Wadi Musa valley),
// the Treasury facade, camels, a cart, instanced boxes.
// World: facade recess x -14.5..14.5, z -6..3 (cliff front line z = 3), facing +z. Plaza z 3..31.
// The Siq runs from the plaza (z ~ 28) to the valley at z ~ 332 along x = sx(z). Plateau ~80 m.
import * as THREE from 'three';

const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export const SIQ_Z0 = 26, SIQ_Z1 = 332;
export const sx = z => (z < 28 ? 0 : 12 * Math.sin((z - 28) / 40) - 5 * Math.sin((z - 28) / 17));
export const sw = z => 3.4 + 3.6 * (0.5 + 0.5 * Math.sin((z - 28) / 22 - 1.2));
export const pathPt = (z, y = 0) => new THREE.Vector3(sx(z), y, z);
export function pathDir(z) { const d = new THREE.Vector3(sx(z + 0.5) - sx(z - 0.5), 0, 1); return d.normalize(); }
// unit vector pointing to the -x ("left" looking down-canyon towards +z) wall
export function pathSide(z) { const d = pathDir(z); return new THREE.Vector3(-d.z, 0, d.x); }

export const topH = (x, z) => 78 + 6 * Math.sin(x * 0.031 + z * 0.017) + 4 * Math.sin(x * 0.071 - z * 0.043 + 2);
export function heightAt(x, z) {
  const dEll = (Math.sqrt((x / 24) ** 2 + ((z - 14) / 17) ** 2) - 1) * 17;
  const hPl = Math.max(dEll / 0.3, (3 - z) / 0.02);
  const hRec = Math.max((Math.abs(x) - 14.5) / 0.02, (-6 - z) / 0.02, (z - 3.5) / 0.02);
  const hSiq = z < SIQ_Z0 ? 1e4 : Math.max((Math.abs(x - sx(z)) - sw(z) / 2) / 0.12, (SIQ_Z0 - z) / 0.1);
  const hVal = Math.max((SIQ_Z1 - z) / 0.04, (Math.abs(x) - 70) / 0.25);
  let h = Math.min(hPl, hRec, hSiq, hVal);
  if (h <= 0) return 0;
  const n = 2.6 * Math.sin(x * 0.37 + z * 0.21) + 1.6 * Math.sin(x * 0.9 - z * 0.6 + 1) + 1.1 * Math.sin(z * 1.3 + x * 0.2);
  h += n * sm(h / 4);
  return Math.max(0, Math.min(h, topH(x, z)));
}

export function buildTerrain(parent) {
  const xs = [];
  for (let x = -170; x < -40; x += 4) xs.push(x);
  for (let x = -40; x < 40; x += 0.8) xs.push(x);
  for (let x = 40; x <= 170; x += 4) xs.push(x);
  const zs = []; for (let z = -90; z <= 560; z += 2) zs.push(z);
  const H = zs.map(z => xs.map(x => heightAt(x, z)));
  const pos = [], col = [];
  const cFloor = new THREE.Color(0xdcb68e), cA = new THREE.Color(0xb0604c), cB = new THREE.Color(0xeab585), cC = new THREE.Color(0x8c4c46),
    cTop = new THREE.Color(0xd8ac88), c = new THREE.Color();
  const tri = (a, b, d) => {
    pos.push(...a, ...b, ...d);
    const y = (a[1] + b[1] + d[1]) / 3, x = (a[0] + b[0] + d[0]) / 3, z = (a[2] + b[2] + d[2]) / 3;
    const top = topH(x, z);
    if (y < 0.25) c.copy(cFloor).multiplyScalar(0.96 + 0.04 * Math.sin(x * 3 + z * 2));
    else {
      const s = Math.sin(y * 0.45 + 1.2 * Math.sin(x * 0.05 + z * 0.03)), r = Math.sin(x * 1.7 + z * 1.1 + y * 0.9);
      c.copy(cA).lerp(cB, 0.5 + 0.5 * s).lerp(cC, Math.max(0, r) * 0.4);
      if (y > top - 1.5) c.lerp(cTop, 0.6);
      const hsh = Math.sin(x * 12.9898 + z * 78.233 + y * 37.719) * 43758.5453; c.multiplyScalar(0.86 + 0.28 * (hsh - Math.floor(hsh)));
    }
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
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  return m;
}

// ---------- small mesh helpers ----------
const mesh = (parent, geo, mat, [x, y, z]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const bx = (parent, [w, h, d], mat, [x, y, z]) => mesh(parent, new THREE.BoxGeometry(w, h, d), mat, [x, y + h / 2, z]);
const cyl = (parent, r0, r1, h, mat, [x, y, z], seg = 10) => mesh(parent, new THREE.CylinderGeometry(r0, r1, h, seg), mat, [x, y + h / 2, z]);
// triangular prism: points [[x,y],...] in the x/y plane, extruded along z from z0 by depth
function prism(parent, pts, depth, mat, z0) {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  return mesh(parent, g, mat, [0, 0, z0]);
}
function statue(parent, mat, [x, y, z], h = 3.2) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  cyl(g, 0.32 * h / 3.2, 0.5 * h / 3.2, h * 0.62, mat, [0, 0, 0], 8);
  mesh(g, new THREE.SphereGeometry(0.3 * h / 3.2, 10, 8), mat, [0, h * 0.75, 0]);
  const arm = bx(g, [0.18, h * 0.42, 0.18], mat, [0.42 * h / 3.2, h * 0.25, 0]); arm.rotation.z = 0.5;
  return g;
}

// The Treasury facade. Returns {group, urn: Vector3 (centre of the urn), lines: [[x0,y0,x1,y1],...] outline for the chalk beat}
export function buildFacade(parent) {
  const g = new THREE.Group(); parent.add(g);
  const st = new THREE.MeshStandardMaterial({ color: 0xe6a98c, roughness: 0.9, flatShading: true });
  const sh = new THREE.MeshStandardMaterial({ color: 0xd08e74, roughness: 0.92, flatShading: true });
  const dk = new THREE.MeshStandardMaterial({ color: 0x3a2420, roughness: 1 });
  const lines = [];
  bx(g, [29, 46, 2.5], sh, [0, 0, -4.75]);                               // back wall of the recess
  // lower storey
  bx(g, [25.5, 1.2, 6.4], st, [0, 0, 0]);                                // podium
  bx(g, [24, 0.5, 1], sh, [0, 1.2, 2.6]);
  const colX = [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5];
  colX.forEach(x => {
    bx(g, [1.9, 0.5, 1.9], st, [x, 1.2, 1.4]);
    cyl(g, 0.72, 0.8, 11.0, st, [x, 1.7, 1.4], 12);
    cyl(g, 1.15, 0.78, 1.3, st, [x, 12.7, 1.4], 8);
    lines.push([x - 0.8, 1.2, x - 0.8, 12.7], [x + 0.8, 1.2, x + 0.8, 12.7]);
  });
  bx(g, [26, 2.2, 4.4], st, [0, 14, 0.9]);                               // entablature
  bx(g, [26.2, 0.3, 4.6], sh, [0, 15.1, 0.9]);
  lines.push([-13, 14, 13, 14], [-13, 16.2, 13, 16.2], [-13, 14, -13, 16.2], [13, 14, 13, 16.2]);
  prism(g, [[-8.75, 16.2], [8.75, 16.2], [0, 20.2]], 4, st, -1.1);      // pediment
  lines.push([-8.75, 16.2, 0, 20.2], [0, 20.2, 8.75, 16.2]);
  bx(g, [3.6, 7, 0.3], dk, [0, 1.2, -3.4]);                              // doorway
  bx(g, [4.4, 0.6, 0.5], st, [0, 8.2, -3.3]);
  lines.push([-1.8, 1.2, -1.8, 8.2], [1.8, 1.2, 1.8, 8.2], [-1.8, 8.2, 1.8, 8.2]);
  for (const s of [-1, 1]) { bx(g, [2.0, 4.2, 0.3], dk, [s * 8.4, 1.2, -3.4]); statue(g, st, [s * 8.4, 1.2, -1.6], 4.2); }
  bx(g, [25, 3.3, 3.5], sh, [0, 16.2, -2.25]);                           // attic
  // upper storey: tholos with urn, flanking half-pavilions with broken pediment
  const tz = -2.5;
  cyl(g, 3.6, 3.6, 11.5, sh, [0, 19.5, tz], 16);
  for (let a = -70; a <= 70; a += 35) {
    const r = a * Math.PI / 180, x = 4.3 * Math.sin(r), z = tz + 4.3 * Math.cos(r);
    cyl(g, 0.42, 0.46, 9.6, st, [x, 19.9, z], 10); cyl(g, 0.7, 0.45, 0.9, st, [x, 29.4, z], 8);
  }
  cyl(g, 4.9, 4.9, 1.4, st, [0, 30.2, tz], 16);
  mesh(g, new THREE.ConeGeometry(5.1, 4.2, 14), st, [0, 31.6 + 2.1, tz]);
  cyl(g, 0.9, 1.1, 0.8, st, [0, 35.7, tz], 10);
  const urnBody = mesh(g, new THREE.SphereGeometry(1.4, 14, 10), st, [0, 37.6, tz]); urnBody.scale.set(1, 1.1, 1);
  mesh(g, new THREE.ConeGeometry(0.65, 1.1, 10), st, [0, 39.5, tz]);
  lines.push([-3.6, 19.5, -3.6, 30.2], [3.6, 19.5, 3.6, 30.2], [-4.9, 30.2, 4.9, 30.2], [-5.1, 31.6, 0, 35.7], [0, 35.7, 5.1, 31.6]);
  for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI * 2, a1 = (k + 1) / 8 * Math.PI * 2; lines.push([1.5 * Math.sin(a0), 37.6 + 1.5 * Math.cos(a0), 1.5 * Math.sin(a1), 37.6 + 1.5 * Math.cos(a1)]); }
  for (const s of [-1, 1]) {
    bx(g, [4.8, 11.5, 3.2], sh, [s * 10.6, 19.5, -3.2]);
    for (const x of [8.6, 12.6]) { cyl(g, 0.48, 0.52, 9.6, st, [s * x, 19.9, -0.9], 10); cyl(g, 0.78, 0.5, 0.9, st, [s * x, 29.4, -0.9], 8); }
    bx(g, [5.8, 1.4, 4], st, [s * 10.6, 30.2, -2.0]);
    const xi = s * 8.0, xo = s * 13.4;
    prism(g, s > 0 ? [[xi, 31.6], [xo, 31.6], [xi, 35.0]] : [[xo, 31.6], [xi, 31.6], [xi, 35.0]], 3.6, st, -3.8);
    statue(g, st, [s * 10.6, 20.2, -1.2], 4.4);
    lines.push([s * 8.2, 19.5, s * 8.2, 31.6], [s * 13.1, 19.5, s * 13.1, 31.6], [s * 8.0, 31.6, s * 13.4, 31.6], [s * 8.0, 35.0, s * 13.4, 31.6]);
  }
  bx(g, [26, 1.2, 3], st, [0, 19.0, -1.5]);
  return { group: g, urn: new THREE.Vector3(0, 37.6, tz), lines, stoneMat: st };
}

// ---------- camel (walk with .userData.walk(t)) ----------
export function camel(parent, color = 0xc99a62, rider = false) {
  const g = new THREE.Group(); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  const body = mesh(g, new THREE.SphereGeometry(1, 10, 8), m, [0, 2.15, 0]); body.scale.set(1.55, 0.72, 0.68);
  const hump = mesh(g, new THREE.SphereGeometry(0.62, 10, 8), m, [-0.1, 2.75, 0]); hump.scale.set(1.2, 0.95, 0.9);
  const neck = mesh(g, new THREE.CylinderGeometry(0.2, 0.28, 1.5, 8), m, [1.65, 2.75, 0]); neck.rotation.z = -0.75;
  const head = mesh(g, new THREE.BoxGeometry(0.85, 0.38, 0.36), m, [2.25, 3.35, 0]); head.rotation.z = -0.15;
  const legs = [];
  for (const [x, z, ph] of [[0.95, 0.32, 0], [0.95, -0.32, Math.PI], [-0.95, 0.32, Math.PI], [-0.95, -0.32, 0]]) {
    const p = new THREE.Group(); p.position.set(x, 1.9, z); g.add(p);
    const l = mesh(p, new THREE.CylinderGeometry(0.12, 0.1, 1.9, 6), m, [0, -0.95, 0]); p.userData.ph = ph; legs.push(p);
  }
  if (rider) {
    const rm = new THREE.MeshStandardMaterial({ color: 0x2a2a2a });
    mesh(g, new THREE.CylinderGeometry(0.2, 0.28, 0.9, 8), rm, [0.2, 3.35, 0]);
    mesh(g, new THREE.SphereGeometry(0.18, 10, 8), rm, [0.2, 4.0, 0]);
  }
  g.userData.walk = t => { legs.forEach(p => (p.rotation.z = Math.sin(t * 5 + p.userData.ph) * 0.38)); body.position.y = 2.15 + Math.abs(Math.sin(t * 5)) * 0.06; };
  return g;
}

// wooden cart carrying a stone block
export function cart(parent) {
  const g = new THREE.Group(); parent.add(g);
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.95 });
  const stone = new THREE.MeshStandardMaterial({ color: 0xdfa184, roughness: 0.9, flatShading: true });
  bx(g, [3.0, 0.3, 4.2], wood, [0, 0.8, 0]);
  for (const x of [-1.6, 1.6]) for (const z of [-1.4, 1.4]) { const w = mesh(g, new THREE.CylinderGeometry(0.6, 0.6, 0.25, 12), wood, [x, 0.6, z]); w.rotation.z = Math.PI / 2; }
  const block = bx(g, [3.9, 2.4, 3.0], stone, [0, 1.1, 0]);
  return { group: g, block };
}

// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

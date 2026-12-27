// Great Wall helpers: terrain (desert west, plains, Badaling-style ridge east), instancing, props.
// World: main ridge crest runs along x with z = zc(x); flat pass (Badaling) around x = 0 at y = 30.
// Desert x < -470, plains -470..-300, mountains x > -300. South valley (z ~ -108) has a road + village.
import * as THREE from 'three';

export const sm = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const PASS_Y = 30, SITE_X = -620;
const mtn = x => sm((x + 330) / 90);
export const zc = x => 42 * Math.sin(x / 68) * sm(Math.abs(x) / 45) * sm((x + 330) / 70);
export const hc = x => (PASS_Y + 40 * sm((Math.abs(x) - 22) / 95) + 9 * Math.sin(x / 27 + 0.6) * sm((Math.abs(x) - 30) / 40)) * mtn(x);
const n2 = (x, z) => 1.2 * Math.sin(x * 0.043 + z * 0.031) + 0.8 * Math.sin(x * 0.11 - z * 0.083 + 1.3) + 0.5 * Math.sin(z * 0.19 + x * 0.05);
export function heightAt(x, z) {
  const d0 = Math.abs(z - zc(x));
  const flatW = 3 + 11 * (1 - sm((Math.abs(x) - 22) / 14));
  const d = Math.max(0, d0 - flatW);
  const ridge = hc(x) - 1.05 * d - 0.006 * d * d + (d > 0 ? n2(x, z) * sm(d / 8) * mtn(x) : 0);
  const m2 = sm((x + 380) / 120);
  const r2 = (78 - 0.9 * Math.abs(z - 210 - 25 * Math.sin(x / 95))) * m2 + n2(z, x) * 2;
  const r3 = (68 - 0.85 * Math.abs(z + 212 + 18 * Math.sin(x / 80 + 1))) * m2 + n2(x, -z) * 2;
  // desert dunes (calmer along the z = 0 work corridor)
  const des = 1 - sm((x + 470) / 60);
  const dune = des * (1.8 * Math.sin(x * 0.05 + z * 0.03) + 1.1 * Math.sin(z * 0.09 - x * 0.021) + 0.6 * Math.sin(x * 0.17 + z * 0.11)) * (0.25 + 0.75 * sm(Math.abs(z) / 40)) * sm((Math.hypot(x - SITE_X, z) - 16) / 30);
  const floor = dune + (1 - des) * 0.4 * n2(x, z);
  return Math.max(floor, ridge, r2, r3);
}

export function buildTerrain(parent) {
  const axisX = []; for (let v = -980; v < -360; v += 8) axisX.push(v); for (let v = -360; v < 360; v += 4) axisX.push(v); for (let v = 360; v <= 760; v += 8) axisX.push(v);
  const axisZ = []; for (let v = -560; v < -150; v += 8) axisZ.push(v); for (let v = -150; v < 150; v += 4) axisZ.push(v); for (let v = 150; v <= 560; v += 8) axisZ.push(v);
  const xs = axisX, zs = axisZ;
  const H = zs.map(z => xs.map(x => heightAt(x, z)));
  const pos = [], col = [];
  const cSand = new THREE.Color(0xe6c88f), cSand2 = new THREE.Color(0xd9b677), cGrass = new THREE.Color(0xaccb79), cScrub = new THREE.Color(0x6f9a4e),
    cScrub2 = new THREE.Color(0x587f42), cRock = new THREE.Color(0x9a958a), cPass = new THREE.Color(0xc8bfa8), cFloor = new THREE.Color(0x9fbf72), c = new THREE.Color();
  const tri = (a, b, d) => {
    pos.push(...a, ...b, ...d);
    const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, z = (a[2] + b[2] + d[2]) / 3;
    const ys = [a[1], b[1], d[1]], span = Math.max(...ys) - Math.min(...ys);
    const ext = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[0] - d[0]), Math.abs(a[2] - b[2]), Math.abs(a[2] - d[2])) || 1;
    const slope = span / ext;
    if (x < -470) c.copy(cSand).lerp(cSand2, 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.03));
    else if (x < -300 && y < 3) c.copy(cGrass).lerp(cSand, sm((-x - 400) / 70) * 0.6);
    else if (Math.abs(x) < 26 && Math.abs(z - zc(x)) < 16 && slope < 0.2) c.copy(cPass);
    else if (y < 2.5 && slope < 0.3) c.copy(cFloor);
    else if (slope > 1.25 || y > 80) c.copy(cRock);
    else c.copy(cScrub).lerp(cScrub2, 0.5 + 0.5 * Math.sin(x * 0.07 + z * 0.05));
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
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  return m;
}

// instanced boxes / any geometry: list of {p:[x,y,z], s:[w,h,d], r?:rotY, rx?, rz?, c?:color}
export function inst(parent, material, list, geo = null, cast = true) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, col.set(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); m.userData.list = list; return m;
}
export function reinst(m, f) {
  const d = new THREE.Object3D();
  m.userData.list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s);
    if (f(o, i, d) === false) d.scale.set(0, 0, 0);
    d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
}

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
const add = (g, geo, m, p, r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; g.add(o); return o; };

// gable roof prism, unit footprint, ridge along x
export function gableGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.rotateY(Math.PI / 2);
  g.computeVertexNormals(); return g;
}
const GABLE = gableGeo();
export function house(parent, [x, y, z], rotY = 0, w = 7, d = 5) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  add(g, new THREE.BoxGeometry(w, 3, d), std(0xd9cfbd), [0, 1.2, 0]);
  const r = add(g, GABLE, std(0x5d6670), [0, 2.7, 0]); r.scale.set(w + 1, 2, d + 1.2);
  add(g, new THREE.BoxGeometry(1, 1.8, 0.1), std(0x7a3b2c), [-w * 0.2, 0.9, d / 2 + 0.02]);
  return g;
}

// hand cart loaded with bricks, pulled by a person. Returns group with userData.wheels, puller
export function cart(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  const wood = std(0x8a6a4a), brick = std(0x9c8a78);
  add(g, new THREE.BoxGeometry(3.2, 0.25, 1.8), wood, [0, 0.9, 0]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) add(g, new THREE.BoxGeometry(0.9, 0.35, 0.8), brick, [-1 + i * 1.0, 1.2 + j * 0.37, (j % 2 ? 0.2 : -0.2)]);
  add(g, new THREE.BoxGeometry(2.2, 0.12, 0.12), wood, [2.6, 0.95, 0.6]); add(g, new THREE.BoxGeometry(2.2, 0.12, 0.12), wood, [2.6, 0.95, -0.6]);
  const wheels = [];
  for (const s of [1, -1]) { const w = add(g, new THREE.CylinderGeometry(0.7, 0.7, 0.15, 10), wood, [0, 0.7, s * 1.0], [Math.PI / 2, 0, 0]); wheels.push(w); }
  const p = kit.person(g, [3.5, 0, 0], 1.05);
  g.userData = { wheels, puller: p }; return g;
}

// Ming watchtower: stone base, brick body, arched windows, crenellated roof, beacon brazier. Origin at ground centre.
export function watchtower(parent, M, h, w = 11) {
  const g = new THREE.Group(); parent.add(g);
  add(g, new THREE.BoxGeometry(w + 0.6, 2.6, w + 0.6), M.stone, [0, 0.3, 0]);
  add(g, new THREE.BoxGeometry(w, h + 1, w), M.brick, [0, (h + 1) / 2 - 1, 0]);
  add(g, new THREE.BoxGeometry(w + 0.4, 0.4, w + 0.4), M.cap, [0, h, 0]);
  const win = new THREE.BoxGeometry(1.1, 1.8, 0.2);
  for (let s = 0; s < 4; s++) for (let k = -1; k <= 1; k++) {
    const a = s * Math.PI / 2, o = add(g, win, M.dark, [0, 0, 0]);
    o.position.set(Math.sin(a) * (w / 2 + 0.02) + Math.cos(a) * k * 3, h - 3.6, Math.cos(a) * (w / 2 + 0.02) - Math.sin(a) * k * 3); o.rotation.y = a;
  }
  const mer = new THREE.BoxGeometry(1.1, 1.3, 0.6);
  for (let s = 0; s < 4; s++) for (let k = -2; k <= 2; k++) {
    const a = s * Math.PI / 2, o = add(g, mer, M.brick, [0, 0, 0]);
    o.position.set(Math.sin(a) * (w / 2 - 0.1) + Math.cos(a) * k * 2.2, h + 0.85, Math.cos(a) * (w / 2 - 0.1) - Math.sin(a) * k * 2.2); o.rotation.y = a;
  }
  add(g, new THREE.CylinderGeometry(1.0, 0.7, 0.9, 8), M.dark, [0, h + 0.65, 0]);   // beacon brazier
  g.userData.top = h + 1.1;
  return g;
}

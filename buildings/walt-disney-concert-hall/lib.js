// Walt Disney Concert Hall helpers: follow shots (pattern from copenhill/lib.js), curved steel "sails",
// panel/stone canvas textures, instanced boxes, palm tree, fighter jet, Delft vase.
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

// A curved sail: u across (0..1), v up (0..1). Local +z = outward. Leans out and curls over at the top.
export function sailFn({ w, h, lean = 0.25, bulge = 3, curl = 0.15, twist = 0 }) {
  return (u, v) => {
    const x = (u - 0.5) * w * (1 - 0.18 * v) + twist * (u - 0.5) * v * w * 0.3;
    const z = bulge * Math.sin(Math.PI * u) * (0.5 + 0.5 * v) + lean * h * v * v + curl * h * Math.pow(Math.max(0, v - 0.6) / 0.4, 2) * (0.4 + Math.sin(Math.PI * u));
    const y = v * h * (1 - 0.12 * Math.pow(Math.abs(u - 0.5) * 2, 2)) - curl * h * 0.25 * Math.pow(Math.max(0, v - 0.75) / 0.25, 2);
    return new THREE.Vector3(x, y, z);
  };
}
export function surfaceGeo(fn, nu, nv) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = fn(i / nu, j / nv); pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv); }
  const row = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * row + i, b = a + 1, c = a + row, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Canvas textures: steel panel seams / stone blocks
export function seamTexture(base, line, cols, rows, stagger = false) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = line; g.lineWidth = 3;
  const cw = 512 / cols, rh = 512 / rows;
  for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * rh); g.lineTo(512, r * rh); g.stroke(); }
  for (let r = 0; r < rows; r++) for (let k = 0; k <= cols; k++) {
    const x = k * cw + (stagger && r % 2 ? cw / 2 : 0);
    g.beginPath(); g.moveTo(x, r * rh); g.lineTo(x, (r + 1) * rh); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function palm(kit, parent, [x, y, z], h = 14, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.rod(g, [0, 0, 0], [Math.sin(seed) * 0.8, h, Math.cos(seed) * 0.8], 0.28, 0x8a6a4a, { shadow: true });
  const top = new THREE.Group(); top.position.set(Math.sin(seed) * 0.8, h, Math.cos(seed) * 0.8); g.add(top);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 7 * Math.PI * 2 + seed; top.add(piv);
    const leaf = kit.box(piv, [4.2, 0.12, 0.9], 0x5f9e4a, [2.1, 0, 0], { center: true }); leaf.rotation.z = -0.45;
  }
  g.userData.top = top; return g;
}

export function jet(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const c = 0x7f8a96;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 14, 10), kit.mat(c)); body.rotation.z = Math.PI / 2; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 10), kit.mat(c)); nose.rotation.z = -Math.PI / 2; nose.position.x = 9; g.add(nose);
  const sh = new THREE.Shape(); sh.moveTo(3, 0); sh.lineTo(-5, 6.5); sh.lineTo(-6, 6.5); sh.lineTo(-6, -6.5); sh.lineTo(-5, -6.5); sh.closePath();
  const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }), kit.mat(c)); wing.rotation.x = Math.PI / 2; g.add(wing);
  const fin = kit.box(g, [3, 3.4, 0.2], c, [-5.2, 0.6, 0]);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), kit.mat(0x2d3a46, { roughness: 0.3 })); canopy.scale.set(2.2, 0.8, 0.9); canopy.position.set(4, 0.9, 0); g.add(canopy);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3, 8), kit.mat(0xffa040, { emissive: 0xff7a20, emissiveIntensity: 1.5 })); flame.rotation.z = Math.PI / 2; flame.position.x = -8.4; g.add(flame);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function vaseGeo() {
  const pts = [[0, 0], [0.5, 0], [0.7, 0.4], [0.75, 1.0], [0.45, 1.6], [0.3, 1.9], [0.42, 2.2]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 14);
}
export function delftTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#f5f7fb'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#2a4f9e'; g.lineWidth = 7;
  for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(20 + k * 45, 128, 26, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 10; for (const y of [30, 226]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

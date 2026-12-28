// Dom Luís I Bridge helpers: geometry constants, iron members, water chop, follow shots, textures, props.
// 1 unit = 2 m. The bridge runs along X: Porto (Ribeira) at -X, Vila Nova de Gaia at +X.
// The Douro runs along Z: upstream (Maria Pia arch) at -Z, the sea at +Z.
import * as THREE from 'three';

export const XA = 43;            // arch hinges at x = ±XA (172 m span = 86 u)
export const HY = 0.8;           // hinge height
export const TOP_R = 22.5;       // top chord rise (45 m arch)
export const BOT_R = 19;         // bottom chord rise (crescent arch, deepest at the crown)
export const LDY = 5.5;          // lower deck road surface
export const LDX = 46;           // lower deck ends (abutments on the quays)
export const UDY = 27;           // upper deck road surface
export const UDX = 100;          // upper deck ends on the cliff tops
export const RIVER = 42;         // river half width
export const QY = 1.5;           // quay top
export const NP = 24;            // arch panels
export const nodeX = k => -XA + (k * 2 * XA) / NP;
export const topY = x => HY + TOP_R * (1 - (x / XA) ** 2);
export const botY = x => HY + BOT_R * (1 - (x / XA) ** 2);
export const ribZ = x => 4.3 - 1.3 * (1 - (x / XA) ** 2);     // ribs lean in toward the crown
// ground height (both banks symmetric): river, quay, steep slope, cliff top
export const ground = x => {
  const a = Math.abs(x);
  if (a < RIVER) return -3;
  if (a < 52) return QY;
  if (a > 100) return UDY - 0.5;
  const u = (a - 52) / 48; return QY + (UDY - 0.5 - QY) * (u * u * (3 - 2 * u));
};

// shared unit box along +Y: a member between two points
const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, 0.5, 0);
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function seg(parent, A, B, w, material) {
  const m = new THREE.Mesh(unitBox, material); m.castShadow = true; m.receiveShadow = true;
  const a = A.isVector3 ? A.clone() : new THREE.Vector3(...A), b = B.isVector3 ? B.clone() : new THREE.Vector3(...B);
  m.position.copy(a); _d.copy(b).sub(a); const len = _d.length();
  m.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(w, len, w); m.userData.len = len; m.userData.w = w; parent.add(m); return m;
}
export const growSeg = (m, k) => { m.visible = k > 0.001; m.scale.y = Math.max(1e-3, m.userData.len * Math.min(1, k)); };

// animated choppy water patch (flat-shaded facets catch the light => on-screen motion)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.6) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 16);
      a[i + 1] = e * amp * (Math.sin(x * 0.27 + t * 2.1) * 0.5 + Math.sin(z * 0.33 - t * 2.7 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.55 + t * 3.5) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: dir.follow(t0, (t, u) => ({pos, look}), fov)
export function withFollow(dir) {
  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s.t0 + 6;
      const u = Math.min(1, Math.max(0, (t - s.t0) / (t1 - s.t0)));
      const { pos, look } = s.fn(t, u);
      dir.cam.position.set(...pos); dir.cam.lookAt(new THREE.Vector3(...look));
      let fov = s.fov ?? 50;
      for (const p of dir.punches) { const d = t - p.t; if (d >= 0 && d < 0.9) fov -= (p.amount ?? 5) * Math.sin(Math.min(1, d / 0.12) * Math.PI / 2) * (d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.78)); }
      if (dir.cam.fov !== fov) { dir.cam.fov = fov; dir.cam.updateProjectionMatrix(); }
    }
    return i;
  };
  dir.follow = (t0, fn, fov) => dir.add({ t0, fn, fov, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0 });
  return dir;
}

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
// house facade: light wall (tinted per instance), 2 columns x 3 floors of tall windows, balconies, a door
export function facadeTexture() {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 70, w, 4);
    for (let f = 0; f < 3; f++) for (let c = 0; c < 2; c++) {
      const x = 18 + c * 58, y = 22 + f * 62;
      g.fillStyle = '#f6f6f6'; g.fillRect(x - 5, y - 5, 42, 54);
      g.fillStyle = '#2f3b48'; g.fillRect(x, y, 32, 44);
      g.fillStyle = '#5b6f82'; g.fillRect(x + 3, y + 3, 12, 38); g.fillRect(x + 17, y + 3, 12, 38);
      if (f > 0) { g.fillStyle = '#3a3a3a'; g.fillRect(x - 6, y + 40, 44, 5); for (let k = 0; k < 6; k++) g.fillRect(x - 5 + k * 8, y + 30, 2, 12); }
    }
    g.fillStyle = '#5a3b2a'; g.fillRect(48, h - 52, 32, 52);
  });
}
// wine-lodge wall: whitewashed with a few small dark doors
export function lodgeTexture() {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#f4efe4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9b89a'; g.fillRect(0, h - 8, w, 8);
    for (let k = 0; k < 4; k++) { g.fillStyle = '#4a3324'; g.fillRect(20 + k * 62, 26, 20, 30); g.fillStyle = '#2f3b48'; g.fillRect(48 + k * 62, 16, 10, 12); }
  });
}
// upper deck surface: tram tracks in the middle, walkways at the edges (v across the deck)
export function upperDeckTexture() {
  const t = canvasTex(256, 256, (g, w, h) => {
    const Z = z => (z + 3.2) / 6.4 * h;
    g.fillStyle = '#7d7f80'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cfc7b6'; g.fillRect(0, Z(-3.2), w, Z(-2.0) - Z(-3.2)); g.fillRect(0, Z(2.0), w, Z(3.2) - Z(2.0));
    g.fillStyle = '#8c7a66'; g.fillRect(0, Z(-1.8), w, Z(1.8) - Z(-1.8));
    g.fillStyle = '#5b4a3c'; for (let x = 0; x < w; x += 16) g.fillRect(x, Z(-1.7), 8, Z(1.7) - Z(-1.7));
    g.fillStyle = '#d9dde0'; for (const zc of [-1.0, 1.0]) for (const o of [-0.38, 0.38]) g.fillRect(0, Z(zc + o) - 2, w, 4);
  });
  t.wrapS = THREE.RepeatWrapping; return t;
}
// lower deck: two-lane road with footways
export function lowerDeckTexture() {
  const t = canvasTex(256, 256, (g, w, h) => {
    const Z = z => (z + 2.8) / 5.6 * h;
    g.fillStyle = '#55595e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d6cfbf'; g.fillRect(0, Z(-2.8), w, Z(-2.0) - Z(-2.8)); g.fillRect(0, Z(2.0), w, Z(2.8) - Z(2.0));
    g.fillStyle = '#f2c14e'; g.fillRect(0, Z(0) - 3, w, 6);
    g.fillStyle = '#f4f4f0'; for (let x = 0; x < w; x += 64) { g.fillRect(x, Z(-1.0) - 2, 30, 4); g.fillRect(x, Z(1.0) - 2, 30, 4); }
  });
  t.wrapS = THREE.RepeatWrapping; return t;
}
// cobbles for quays and cliff-top streets
export function cobbleTexture() {
  const t = canvasTex(128, 128, (g, w, h) => {
    let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#b9ad98'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { const v = 175 + Math.floor(r() * 40); g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.fillRect(x + 1, y + 1, 14, 14); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- props ----------
export function miniCar(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.9, 0.55, 0.9], color, [0, 0.12, 0]);
  kit.box(g, [1.0, 0.42, 0.82], 0x2d3a46, [-0.12, 0.66, 0]);
  parent.add(g); return g;
}
export function bus(kit, parent, color = 0xe8eef2) {
  const g = new THREE.Group();
  kit.box(g, [5.6, 1.5, 1.1], color, [0, 0.15, 0]);
  kit.box(g, [5.62, 0.5, 1.12], 0x2d3a46, [0, 0.95, 0]);
  kit.box(g, [5.64, 0.18, 1.14], 0x3f86c8, [0, 0.3, 0]);
  parent.add(g); return g;
}
export function cyclist(kit, parent, color) {
  const g = new THREE.Group();
  kit.box(g, [1.0, 0.08, 0.06], 0x2a2a2a, [0, 0.45, 0]);
  for (const x of [-0.42, 0.42]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 4, 10), kit.mat(0x222222)); w.position.set(x, 0.3, 0); g.add(w); }
  const p = kit.person(g, [0, 0.35, 0], 0.62); p.children[0].material = kit.mat(color);
  parent.add(g); return g;
}
// light-rail vehicle along +X, two linked cars (~15 u)
export function tram(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const riders = [];
  for (let c = 0; c < 2; c++) {
    const x = -c * 7.6;
    kit.box(g, [7.3, 0.9, 2.2], 0xf1f3f4, [x, 0.4, 0]); kit.box(g, [7.3, 0.5, 2.2], 0xf1f3f4, [x, 2.25, 0]);
    kit.box(g, [7.32, 0.95, 2.22], 0xa9cbe0, [x, 1.3, 0], { transparent: true, opacity: 0.3 });
    kit.box(g, [7.34, 0.22, 2.24], 0x6f8fa8, [x, 0.75, 0]);
    kit.box(g, [6.2, 0.3, 1.4], 0x9aa3ab, [x, 2.7, 0]);
    for (let k = 0; k < 5; k++) riders.push(kit.person(g, [x - 2.8 + k * 1.4, 0.9, k % 2 ? 0.55 : -0.55], 0.62));
  }
  kit.rod(g, [0, 3.0, 0], [-1.6, 4.0, 0], 0.05, 0x333333);
  g.userData.riders = riders;
  return g;
}
// rabelo boat: flat wooden hull, a square sail, a tall steering oar; along +Z
export function rabelo(kit, parent, sailColor = 0xf2ead8) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [1.8, 0.7, 7], 0x6b4a2e, [0, -0.5, 0]);
  kit.box(g, [1.4, 0.5, 1.6], 0x8a6a4a, [0, 0.2, 2.6]);
  for (let k = 0; k < 4; k++) kit.box(g, [1.3, 0.8, 1.1], 0x7a5230, [0, 0.2, -1.6 + k * 1.15]);
  kit.rod(g, [0, 0, 0.8], [0, 6, 0.8], 0.07, 0x4a3524);
  const sm = kit.mat(sailColor, { unique: true }); sm.side = THREE.DoubleSide;
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.2), sm); sail.position.set(0, 3.8, 0.85); sail.castShadow = true; g.add(sail);
  kit.box(g, [0.15, 0.15, 3.4], 0x4a3524, [0, 5.4, 0.8]).rotation.y = Math.PI / 2;
  kit.rod(g, [0, 1.6, -3.6], [0, 0, -6], 0.08, 0x4a3524);
  g.userData.sail = sail;
  return g;
}
// river tour boat along +Z
export function tourBoat(kit, parent, color = 0xffffff) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [3, 1.0, 10], color, [0, -0.7, 0]);
  kit.box(g, [2.6, 1.2, 6.5], 0xf2ead8, [0, 0.3, -0.5]);
  kit.box(g, [2.62, 0.5, 6.4], 0x2d3a46, [0, 0.75, -0.5]);
  kit.box(g, [2.8, 0.12, 7.2], 0x3f6f9f, [0, 1.55, -0.5]);
  for (let k = 0; k < 6; k++) kit.person(g, [k % 2 ? 0.6 : -0.6, 1.6, -3 + k * 1.1], 0.55);
  const wake = kit.box(g, [2.6, 0.05, 9], 0xe8f4fa, [0, -0.5, -9]); wake.castShadow = false;
  return g;
}
// steam locomotive + 2 coaches along +X (for the upstream railway arch)
export function steamTrain(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [5, 0.5, 1.6], 0x333333, [0, 0.3, 0]);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.4, 10), kit.mat(0x22262a)); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.8, 1.5, 0); boiler.castShadow = true; g.add(boiler);
  kit.box(g, [1.5, 2.0, 1.7], 0x22262a, [-1.6, 0.8, 0]); kit.box(g, [0.45, 1.0, 0.45], 0x22262a, [2.1, 2.1, 0]);
  for (let c = 0; c < 2; c++) { kit.box(g, [5, 1.8, 1.7], 0x7a2a22, [-5.6 - c * 5.4, 0.6, 0]); kit.box(g, [5.1, 0.25, 1.8], 0x3a3a3a, [-5.6 - c * 5.4, 2.4, 0]); }
  return g;
}
export function umbrella(kit, parent, [x, y, z], color) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.rod(g, [0, 0, 0], [0, 2.4, 0], 0.05, 0x444444);
  const c = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.7, 8), kit.mat(color)); c.position.y = 2.5; c.castShadow = true; g.add(c);
  kit.box(g, [1.1, 0.08, 1.1], 0xf4f1ea, [0, 0.8, 0]);
  return g;
}

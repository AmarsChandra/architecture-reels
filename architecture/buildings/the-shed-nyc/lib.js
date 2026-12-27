// The Shed helpers: follow-camera shots (pattern from copenhill/lib.js), windowed towers,
// the movable shell (frame + ETFE pillows + bogies), locomotive, market stall.
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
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

// Window-grid texture shared by all towers; UVs are scaled per box so windows keep a real size (~3.5 m bays).
function windowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#5d7488'; g.fillRect(8, 14, 48, 34);
  g.fillStyle = '#7f97ab'; g.fillRect(8, 14, 22, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
let WT = null;
export const windowMap = () => (WT = WT || windowTexture());
export function scaleUV(geo, w, h, d) {
  const uv = geo.attributes.uv, sc = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const k = f * 4 + v; uv.setXY(k, uv.getX(k) * sc[f][0] / 3.6, uv.getY(k) * sc[f][1] / 3.6); }
  uv.needsUpdate = true;
}
const towerMats = new Map();
export function tower(kit, parent, [x, z], [w, h, d], color) {
  WT = WT || windowTexture();
  if (!towerMats.has(color)) towerMats.set(color, new THREE.MeshStandardMaterial({ color, map: WT, roughness: 0.8 }));
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const sc = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];   // px nx py ny pz nz
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const k = f * 4 + v; uv.setXY(k, uv.getX(k) * sc[f][0] / 3.6, uv.getY(k) * sc[f][1] / 3.6);
  }
  const m = new THREE.Mesh(geo, towerMats.get(color)); m.castShadow = m.receiveShadow = true;
  m.position.set(x, h / 2, z); parent.add(m);
  kit.box(parent, [w + 0.6, 1.0, d + 0.6], 0x9aa2aa, [x, h, z]);   // roof parapet
  return m;
}

// Shell dimensions (m): length along x, width along z, height.
export const SH = { L: 38, W: 41, H: 37, R: 0.9 };

// The movable shell. Local origin = centre of its footprint at ground level; open on the -x end (faces the fixed building).
// Returns {group, pillows:[{m, base}], wheels:[mesh], frameMat, pillowMat}
export function shell(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const { L, W, H } = SH, hx = L / 2, hz = W / 2;
  const steel = kit.mat(0xe9edf0, { roughness: 0.5, metalness: 0.2 });
  const dark = kit.mat(0x5b6168, { roughness: 0.6, metalness: 0.3 });
  const NX = 6, NY = 6, NZ = 6;
  const xs = [...Array(NX + 1)].map((_, i) => -hx + i * L / NX);
  const Y0 = 3.4, ys = [...Array(NY + 1)].map((_, i) => Y0 + i * (H - Y0) / NY);
  const zs = [...Array(NZ + 1)].map((_, i) => -hz + i * W / NZ);
  // portal ribs
  for (const x of xs) {
    for (const z of [-hz, hz]) kit.box(g, [0.9, H - Y0, 0.9], 0, [x, Y0, z], { material: steel });
    kit.box(g, [0.9, 0.9, W + 0.9], 0, [x, H - 0.45, 0], { material: steel });
  }
  // horizontal girts on the long walls + roof purlins + east wall frame
  for (const y of ys.slice(1, -1)) for (const z of [-hz, hz]) kit.box(g, [L, 0.45, 0.45], 0, [0, y, z], { material: steel });
  for (const z of zs.slice(1, -1)) kit.box(g, [L, 0.45, 0.45], 0, [0, H - 0.4, z], { material: steel });
  for (const z of zs.slice(1, -1)) kit.box(g, [0.5, H - Y0, 0.5], 0, [hx, Y0, z], { material: steel });
  for (const y of ys.slice(1, -1)) kit.box(g, [0.45, 0.45, W], 0, [hx, y, 0], { material: steel });
  // diagonal bracing (the Shed's diagrid look) on the long walls
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j += 2) for (const z of [-hz - 0.2, hz + 0.2]) {
    kit.rod(g, [xs[i], ys[j], z], [xs[i + 1], ys[j + 1], z], 0.16, 0, { material: steel });
    kit.rod(g, [xs[i + 1], ys[j + 1], z], [xs[i], ys[Math.min(NY, j + 2)], z], 0.16, 0, { material: steel });
  }
  // sill beams along the bottom + bogies (3 per side: 2 single-axle, 1 double-axle) riding the rails
  const wheels = [];
  for (const z of [-hz, hz]) {
    kit.box(g, [L + 1, 1.4, 1.6], 0, [0, 2.0, z], { material: dark });
    kit.box(g, [0.9, 1.6, W], 0, [hx, 1.8, 0], { material: dark });
    [[-hx + 3, 1], [0, 2], [hx - 3, 1]].forEach(([bx, n]) => {
      kit.box(g, [n === 2 ? 5.4 : 2.8, 0.6, 1.9], 0xf2b632, [bx, 1.6, z]);                       // bogie housing
      for (let a = 0; a < n; a++) {
        const wx = bx + (n === 2 ? (a - 0.5) * 2.4 : 0);
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(SH.R, SH.R, 0.55, 18), dark);
        wh.rotation.x = Math.PI / 2; wh.position.set(wx, SH.R, z); wh.castShadow = true; g.add(wh);
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.6), kit.mat(0xd9dde1));
        spoke.position.z = 0; wh.add(spoke);
        const spoke2 = spoke.clone(); spoke2.rotation.y = Math.PI / 2; wh.add(spoke2);
        wheels.push(wh);
      }
    });
  }
  // ETFE pillows: flattened spheres in every bay (walls, roof, end wall)
  const pillowMat = kit.mat(0xd9e4ea, { unique: true, roughness: 0.3, metalness: 0.1, emissive: 0x9fbfd6, emissiveIntensity: 0.12 });
  const pgeo = new THREE.SphereGeometry(1, 14, 8);
  const pillows = [];
  const add = (pos, sx, sy, axis) => {
    const m = new THREE.Mesh(pgeo, pillowMat); m.castShadow = true; m.receiveShadow = true;
    m.position.set(...pos); const base = new THREE.Vector3(sx, sy, 0.45);
    if (axis === 'x') m.rotation.y = Math.PI / 2; if (axis === 'y') m.rotation.x = Math.PI / 2;
    m.scale.set(sx, sy, 0.45); g.add(m); pillows.push({ m, base, axis }); return m;
  };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (const z of [-hz, hz])
    add([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, z], L / NX / 2 - 0.3, (ys[1] - ys[0]) / 2 - 0.25, 'z');
  for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++)
    add([(xs[i] + xs[i + 1]) / 2, H - 0.3, (zs[k] + zs[k + 1]) / 2], L / NX / 2 - 0.3, W / NZ / 2 - 0.3, 'y');
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++)
    add([hx, (ys[j] + ys[j + 1]) / 2, (zs[k] + zs[k + 1]) / 2], W / NZ / 2 - 0.3, (ys[1] - ys[0]) / 2 - 0.25, 'x');
  return { group: g, pillows, wheels, pillowMat, steel };
}

// Diesel locomotive (~17 m), faces -x (its nose at local x = -8.5)
export function locomotive(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [17, 0.9, 3.0], 0x2b2f33, [0, 1.0, 0]);
  kit.box(g, [12, 3.2, 2.8], 0xd8463a, [1.8, 1.9, 0]);
  kit.box(g, [4, 3.8, 3.0], 0xd8463a, [-6.2, 1.9, 0]);
  kit.box(g, [0.15, 1.2, 2.4], 0x2d3a46, [-8.25, 4.0, 0]);
  kit.box(g, [12.1, 0.5, 2.9], 0xf2c14e, [1.8, 2.6, 0]);
  kit.box(g, [1.2, 1.0, 1.2], 0x3a3f47, [4, 5.1, 0]);                   // exhaust stack
  const wheels = [];
  for (const x of [-6, -3.8, 3.8, 6]) for (const z of [1.3, -1.3]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 12), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.6, z); w.castShadow = true; g.add(w); wheels.push(w);
  }
  parent.add(g); g.userData.wheels = wheels; return g;
}

// Little market stall with a striped canopy
export function stall(kit, parent, [x, z], color) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  kit.box(g, [3, 1.0, 1.6], 0xb08a62, [0, 0, 0]);
  for (const [dx, dz] of [[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]]) kit.box(g, [0.12, 2.4, 0.12], 0x5d4a3a, [dx, 0, dz]);
  kit.box(g, [3.4, 0.25, 2.0], color, [0, 2.4, 0]);
  kit.box(g, [3.4, 0.5, 0.08], 0xffffff, [0, 2.15, 1.0]);
  parent.add(g); return g;
}

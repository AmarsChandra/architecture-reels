// Lloyd's Building helpers: follow-camera shots, instancing, City office filler, live text label,
// service tower (stair drum, toilet pods, pipes, lift rails) and the blue maintenance crane.
import * as THREE from 'three';

// ---------- layout (metres). Main block centred on the origin, Leadenhall Street to the north (-z).
export const BX = 28, BZ = 18;            // main block half-extents (56 x 36 m)
export const AX = 12, AZ = 7;             // atrium half-extents
export const NFL = 12, FH = 5;            // 12 storeys of 5 m -> 60 m atrium
export const TOPY = NFL * FH;
export const STREET_Z = -56;              // Leadenhall Street centreline
export const LIME_X = 66;                 // Lime Street centreline
// the lumpy plot (x, z) and the six tower spots: neat first, then squeezed into the corners
export const PLOT = [[-52, -46], [-8, -47], [42, -45], [55, -22], [51, 14], [44, 40], [6, 44], [-26, 37], [-50, 30], [-56, 2]];
export const TOWERS = [
  { neat: [-14, -25], fin: [-40, -33], ry: 0.35, h: 70, lifts: 3 },
  { neat: [14, -25], fin: [36, -34], ry: -0.5, h: 76, lifts: 3 },
  { neat: [36, 0], fin: [44, -4], ry: 0.15, h: 66, lifts: 3 },
  { neat: [14, 25], fin: [34, 30], ry: 0.6, h: 62, lifts: 0 },
  { neat: [-14, 25], fin: [-30, 28], ry: -0.4, h: 58, lifts: 3 },
  { neat: [-36, 0], fin: [-46, 8], ry: 0.25, h: 64, lifts: 0 },
];

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from copenhill/lib.js)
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

const _o = new THREE.Object3D();
// instanced boxes: list of {p:[x,y,z] centre, s:[w,h,d], r?:rotY}  (adapted from centre-pompidou/lib.js)
export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  list.forEach((o, i) => { _o.position.set(...o.p); _o.rotation.set(0, o.r || 0, 0); _o.scale.set(...o.s); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// point-in-polygon (x, z)
export function inPoly(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// City office filler: stone/brick blocks with window bands and roof boxes, skipping a test fn
export function officeBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 26, seed = 1, minH = 14, maxH = 46, skip = () => false }) {
  const r = rng(seed), A = [], B2 = [], Wn = [], Rf = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.93) continue;
    const w = cell * (0.72 + r() * 0.16), d = cell * (0.72 + r() * 0.16), h = minH + Math.pow(r(), 1.8) * (maxH - minH);
    (r() < 0.55 ? A : B2).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 3.5; y < h - 1.5; y += 3.6) Wn.push({ p: [cx, y, cz], s: [w + 0.16, 1.4, d + 0.16] });
    Rf.push({ p: [cx - w * 0.15 + r() * w * 0.3, h + 1.2, cz], s: [w * 0.35, 2.4, d * 0.4] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xe4d9c4, { unique: true }), A);
  instBoxes(g, kit.mat(0xc9a48a, { unique: true }), B2);
  instBoxes(g, kit.mat(0x7f97ab, { unique: true, roughness: 0.4 }), Wn, false);
  instBoxes(g, kit.mat(0xb8bcc0, { unique: true }), Rf);
  return g;
}

// ---------- text sprite whose text can change (counters)  (copied from centre-pompidou/lib.js)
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

// ---------- service tower. Local frame: the tower stands at the origin, faces +x (away from block = -x side attaches).
// Returns {group, pods:[mesh], pipes:[mesh], lifts:[{car, rider, x, z, ph}], top, drum}
export function serviceTower(kit, M, h, nLifts, seed = 1) {
  const g = new THREE.Group();
  // stair drum + lift frame
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, h, 16), M.steel); drum.position.set(-1, h / 2, 0); drum.castShadow = drum.receiveShadow = true; g.add(drum);
  for (let y = 2; y < h; y += 2.5) { const band = new THREE.Mesh(new THREE.CylinderGeometry(3.48, 3.48, 0.35, 16), M.dark); band.position.set(-1, y, 0); g.add(band); }
  kit.box(g, [3, h + 3, 3], 0, [-1, 0, -4.4], { material: M.steel });         // plant shaft
  kit.box(g, [3.6, 4, 3.6], 0, [-1, h + 3, -4.4], { material: M.plant });       // roof plant box
  // toilet pods stacked on the outer face, one per floor, alternating sides
  const pods = [];
  for (let L = 0; L < Math.floor(h / FH) - 1; L++) {
    const pod = new THREE.Group();
    kit.box(pod, [3.6, 3.4, 3.4], 0, [0, 0, 0], { material: M.pod });
    kit.box(pod, [3.7, 0.4, 3.5], 0, [0, 3.0, 0], { material: M.dark });
    for (const dz of [-0.9, 0.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 10), M.porthole); w.rotation.z = Math.PI / 2; w.position.set(1.85, 1.8, dz); pod.add(w); }
    pod.position.set(3.4, L * FH + 1.2, (L % 2 ? 1 : -1) * 1.8 + 3.0);
    pod.userData.home = pod.position.clone(); pod.userData.L = L; g.add(pod); pods.push(pod);
  }
  // pipes and ducts
  const pipes = [];
  [[1.6, -2.6, 0.45], [2.4, -2.0, 0.35], [1.0, 3.6, 0.6], [5.6, 6.0, 0.3]].forEach(([x, z, r]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h - 2, 8), M.pipe); p.position.set(x, (h - 2) / 2, z); p.castShadow = true; g.add(p); pipes.push(p);
  });
  // diagonal bracing on the drum
  for (let y = 0; y < h - 6; y += 6) kit.rod(g, [-4.6, y, 1.4], [-4.6, y + 6, -1.4], 0.15, 0, { material: M.dark });
  // glass lifts on the -z face (rails + cars)
  const lifts = [];
  for (let k = 0; k < nLifts; k++) {
    const x = -2.6 + k * 2.9, z = -7.6;
    kit.rod(g, [x - 1.2, 0, z + 1.4], [x - 1.2, h - 2, z + 1.4], 0.12, 0, { material: M.dark });
    kit.rod(g, [x + 1.2, 0, z + 1.4], [x + 1.2, h - 2, z + 1.4], 0.12, 0, { material: M.dark });
    const car = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3, 2.4), M.liftGlass); glass.position.y = 1.5; car.add(glass);
    kit.box(car, [2.6, 0.3, 2.5], 0, [0, 0, 0], { material: M.dark });
    kit.box(car, [2.6, 0.3, 2.5], 0, [0, 2.9, 0], { material: M.dark });
    const rider = kit.person(car, [0.2, 0.3, 0.2], 0.95);
    car.position.set(x, 0, z); g.add(car);
    lifts.push({ car, rider, ph: seed * 1.7 + k * 2.3, h });
  }
  return { group: g, pods, pipes, lifts, drum };
}

// blue maintenance crane: mast + slewing jib + cable + hook. Returns {group, jib, set(angle, reach, drop)}
export function blueCrane(kit, M) {
  const g = new THREE.Group();
  kit.box(g, [1.2, 7, 1.2], 0, [0, 0, 0], { material: M.crane });
  const jib = new THREE.Group(); jib.position.y = 7; g.add(jib);
  kit.box(jib, [14, 0.9, 0.9], 0, [5, 0, 0], { material: M.crane });
  kit.box(jib, [2.2, 1.6, 1.6], 0, [-2.2, -0.3, 0], { material: M.crane });
  kit.rod(jib, [0, 2.4, 0], [11, 0.4, 0], 0.08, 0x2a2f36);
  kit.rod(jib, [0, 0, 0], [0, 2.4, 0], 0.15, 0, { material: M.crane });
  const trolley = kit.box(jib, [1, 0.6, 1.2], 0x2a2f36, [8, -0.7, 0]);
  const cable = kit.rod(jib, [0, 0, 0], [0, -1, 0], 0.06, 0x222222);
  const hook = kit.box(jib, [0.6, 0.6, 0.6], 0x222222, [0, 0, 0], { center: true });
  return {
    group: g, jib,
    set(angle, reach, drop) {
      jib.rotation.y = angle; trolley.position.x = reach;
      cable.position.set(reach, -0.7, 0); cable.scale.y = Math.max(0.05, drop); cable.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
      hook.position.set(reach, -0.7 - drop, 0);
    },
  };
}

// red double-decker bus (~11 m), faces +x
export function bus(kit, parent) {
  const g = new THREE.Group();
  kit.box(g, [11, 2.1, 2.5], 0xd8282a, [0, 0.45, 0]);
  kit.box(g, [11, 1.9, 2.5], 0xd8282a, [0, 2.75, 0]);
  kit.box(g, [10.4, 0.9, 2.56], 0x2d3a46, [0, 1.5, 0]);
  kit.box(g, [10.4, 0.9, 2.56], 0x2d3a46, [0, 3.5, 0]);
  kit.box(g, [11.05, 0.15, 2.55], 0xf2f2f2, [0, 2.6, 0]);
  for (const x of [3.6, -3.4]) for (const z of [1.2, -1.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x1d1d1d));
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w);
  }
  parent.add(g); return g;
}

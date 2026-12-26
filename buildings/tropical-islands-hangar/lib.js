// Tropical Islands (airship hangar) helpers: follow-camera shots, airship, truss arch, palm, pine,
// deck chair, lattice tower lying down, snow field.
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

// Hall geometry (metres). Long axis = x. Central barrel x in [-XC, XC], quarter-sphere gates beyond.
export const H = { R: 105, CY: 2, XC: 72, AX: [-70, -35, 0, 35, 70] };
// true if a point is inside the hall envelope (with margin m)
export function insideHall(x, y, z, m = 0) {
  const ax = Math.abs(x), dy = y - H.CY, R = H.R + m;
  if (y < 0) return false;
  if (ax <= H.XC) return dy * dy + z * z < R * R;
  const dx = ax - H.XC; return dx * dx + dy * dy + z * z < R * R;
}

// Cargo airship (~240 m). Nose toward +x. Returns {group, bays, frame, ribs}
export function airship(kit, parent, L = 240, Rad = 32) {
  const g = new THREE.Group(); parent.add(g);
  const half = L / 2, r = x => Rad * Math.sqrt(Math.max(0, 1 - Math.pow(x / half, 2))) * (x < 0 ? 1 - 0.12 * Math.pow(-x / half, 3) : 1);
  const NB = 20, bays = [], ribs = [];
  const skin = kit.mat(0xe4e8ee, { roughness: 0.6, unique: true });
  const skin2 = kit.mat(0xd3d9e1, { roughness: 0.6, unique: true });
  const ribM = kit.mat(0x6a7480);
  for (let b = 0; b < NB; b++) {
    const x0 = -half + b * L / NB, x1 = x0 + L / NB, pts = [];
    for (let k = 0; k <= 3; k++) { const x = x0 + (x1 - x0) * k / 3; pts.push(new THREE.Vector2(Math.max(0.01, r(x)), x)); }
    const geo = new THREE.LatheGeometry(pts, 28); geo.rotateZ(-Math.PI / 2);
    const m = new THREE.Mesh(geo, b % 2 ? skin : skin2); m.castShadow = true; m.receiveShadow = true; g.add(m); bays.push(m);
  }
  const frame = new THREE.Group(); g.add(frame);
  for (let b = 1; b < NB; b++) {
    const x = -half + b * L / NB, rr = r(x) - 0.4;
    const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.55, 5, 28), ribM); t.rotation.y = Math.PI / 2; t.position.x = x; frame.add(t); ribs.push(t);
  }
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2, pts = [];
    for (let s = 0; s <= 24; s++) { const x = -half + 2 + (L - 4) * s / 24, rr = r(x) - 0.5; pts.push(new THREE.Vector3(x, Math.sin(a) * rr, Math.cos(a) * rr)); }
    frame.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.45, 5), ribM));
  }
  // fins + gondola + red nose band
  const finM = kit.mat(0xc9ced6), fins = [];
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Group(); f.rotation.x = k * Math.PI / 4 + Math.PI / 4 + k * Math.PI / 4; f.position.x = -half + 20; g.add(f); fins.push(f);
    const fr = r(-half + 20); kit.box(f, [22, 13, 1.2], 0, [-2, fr + 4.5, 0], { material: finM }); kit.box(f, [10, fr + 2, 1.2], 0, [-2, 0, 0], { material: finM });
  }
  kit.box(g, [44, 7, 9], 0x56606b, [8, -Rad - 5, 0]);
  kit.box(g, [44.2, 2, 9.2], 0x8fb8d6, [8, -Rad - 3.2, 0]);
  const band = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(r(half - 22) + 0.15, half - 22), new THREE.Vector2(r(half - 16) + 0.15, half - 16)], 28).rotateZ(-Math.PI / 2), kit.mat(0xe8402f));
  g.add(band); bays.push(band);
  return { group: g, bays, frame, ribs, r, fins };
}

// Steel truss arch spanning z in [-R, R] in the plane x = 0 (group positioned by caller). Returns group.
export function trussArch(kit, parent, R, depth = 4, color = 0x7d858e) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { metalness: 0.3, roughness: 0.6 });
  for (const [rr, dx] of [[R + 1, 1.2], [R + 1, -1.2], [R - depth + 1, 1.2], [R - depth + 1, -1.2]]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.7, 6, 72, Math.PI), m); t.rotation.y = Math.PI / 2; t.position.x = dx; t.castShadow = true; g.add(t);
  }
  const N = 40;
  for (let k = 0; k < N; k++) {
    const a0 = k / N * Math.PI, a1 = (k + 1) / N * Math.PI;
    const p = (a, rr, dx) => [dx, Math.sin(a) * rr, -Math.cos(a) * rr];
    for (const dx of [1.2, -1.2]) kit.rod(g, p(a0, R + 1, dx), p(a1, R - depth + 1, dx), 0.35, 0, { material: m });
    kit.rod(g, p(a0, R + 1, 1.2), p(a0, R + 1, -1.2), 0.3, 0, { material: m });
  }
  return g;
}

// Palm tree (~s * 12 m)
export function palm(kit, parent, [x, y, z], s = 1, seed = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const lean = 0.12 + 0.1 * Math.sin(seed * 3.1), dir = seed * 1.7;
  const trunkM = kit.mat(0x9a7650), leafM = kit.mat(0x3f9a4a), leafM2 = kit.mat(0x58b257);
  let px = 0, py = 0, pz = 0;
  for (let k = 0; k < 5; k++) {
    const nx = px + Math.cos(dir) * lean * 2.4, nz = pz + Math.sin(dir) * lean * 2.4, ny = py + 2.4;
    kit.rod(g, [px, py, pz], [nx, ny, nz], 0.45 - k * 0.05, 0, { material: trunkM, shadow: true });
    px = nx; py = ny; pz = nz;
  }
  const crown = new THREE.Group(); crown.position.set(px, py, pz); g.add(crown);
  for (let k = 0; k < 7; k++) {
    const f = new THREE.Group(); f.rotation.y = k / 7 * Math.PI * 2 + seed; crown.add(f);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.15, 1.3), k % 2 ? leafM : leafM2); leaf.position.x = 2.6; leaf.rotation.z = -0.45; leaf.castShadow = true; f.add(leaf);
  }
  g.scale.setScalar(s); g.userData.crown = crown; return g;
}

// Snow-capped pine (~s * 10 m)
export function pine(kit, parent, [x, y, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), kit.mat(0x6b5038)); tr.position.y = 1; g.add(tr);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 7), kit.mat(0x2f5d43)); c1.position.y = 4.5; c1.castShadow = true; g.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 7), kit.mat(0xf4f7fa)); c2.position.y = 7.2; g.add(c2);
  g.scale.setScalar(s); return g;
}

// Deck chair with umbrella; faces +z. ~2 m long
export function deckChair(kit, parent, [x, y, z], color = 0xe8402f, umbrella = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  kit.box(g, [0.9, 0.12, 1.3], color, [0, 0.35, 0.3]);
  const back = kit.box(g, [0.9, 0.12, 1.0], color, [0, 0.75, -0.55], { center: true }); back.rotation.x = 0.9;
  for (const [dx, dz] of [[0.4, 0.8], [-0.4, 0.8], [0.4, -0.3], [-0.4, -0.3]]) kit.box(g, [0.08, 0.35, 0.08], 0xf4f1ea, [dx, 0, dz]);
  if (umbrella) {
    kit.rod(g, [0.9, 0, -0.2], [0.9, 2.6, -0.2], 0.05, 0xf4f1ea);
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.6, 8), kit.mat(color === 0xe8402f ? 0xf2c14e : 0xe8402f)); u.position.set(0.9, 2.7, -0.2); u.castShadow = true; g.add(u);
  }
  return g;
}

// Lattice tower (generic, ~len m), built lying along +x from its base at the origin.
export function latticeTower(kit, parent, len = 300, base = 90, color = 0x8a5a3c) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(color, { roughness: 0.7 });
  const w = s => base * Math.pow(1 - s, 2.2) * 0.5 + 2.5;   // half-width at fraction s of the height
  const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const NS = 16;
  for (let k = 0; k < NS; k++) {
    const s0 = k / NS, s1 = (k + 1) / NS;
    for (const [a, b] of legs) kit.rod(g, [s0 * len, w(s0) * a, w(s0) * b], [s1 * len, w(s1) * a, w(s1) * b], k < 4 ? 1.6 : 0.9, 0, { material: m, shadow: true });
    // cross braces on the four faces
    for (const [a, b, c, d] of [[1, 1, 1, -1], [-1, 1, -1, -1], [1, 1, -1, 1], [1, -1, -1, -1]]) {
      kit.rod(g, [s0 * len, w(s0) * a, w(s0) * b], [s1 * len, w(s1) * c, w(s1) * d], 0.4, 0, { material: m });
    }
  }
  for (const s of [0.19, 0.38, 0.84]) { const ww = w(s) * 2 + 2; kit.box(g, [2, ww, ww], 0, [s * len, -ww / 2, 0], { material: kit.mat(0x5a4a3c, { transparent: true, opacity: 0.55 }) }); }
  { const a = new THREE.Mesh(new THREE.TorusGeometry(base * 0.33, 1.2, 5, 16, Math.PI), m); a.rotation.y = Math.PI / 2; a.rotation.x = Math.PI / 2; a.position.x = len * 0.06; g.add(a); }
  kit.box(g, [14, 4, 4], 0, [len + 5, -2, 0], { material: m });
  return g;
}

// Snow: Points re-positioned every frame inside a box that follows the camera; hidden inside `hide(x,y,z)`.
export function snowField(scene, n = 5000, box = [170, 110, 170], size = 0.75, seed = 9) {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const base = new Float32Array(n * 4); for (let i = 0; i < n; i++) { base[i * 4] = r(); base[i * 4 + 1] = r(); base[i * 4 + 2] = r(); base[i * 4 + 3] = 0.6 + r() * 0.8; }
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cg = cv.getContext('2d');
  const gr = cg.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  cg.fillStyle = gr; cg.fillRect(0, 0, 32, 32); const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size, map: tex, alphaTest: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const wrap = v => v - Math.floor(v);
  pts.userData.update = (t, c, hide, speed = 1) => {
    const [bx, by, bz] = box;
    for (let i = 0; i < n; i++) {
      const v = base[i * 4 + 3] * speed;
      const x = c.x + (wrap(base[i * 4] + Math.sin(t * 0.7 + i) * 0.004 + t * 0.012 * v - c.x / bx) - 0.5) * bx;
      const y = c.y + (wrap(base[i * 4 + 1] - t * 0.055 * v - c.y / by) - 0.5) * by;
      const z = c.z + (wrap(base[i * 4 + 2] + t * 0.006 - c.z / bz) - 0.5) * bz;
      if (y < 0 || (hide && hide(x, y, z))) { pos[i * 3] = 0; pos[i * 3 + 1] = -500; pos[i * 3 + 2] = 0; continue; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

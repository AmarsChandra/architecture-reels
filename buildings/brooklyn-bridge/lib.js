// Brooklyn Bridge helpers: layout constants, cable curve, tower/arch geometry, water, boats, carriages,
// elephants, follow shots and a guard that keeps overlays out of the caption band.
// 1 unit = 2 m. The bridge runs along X: Manhattan at -X, Brooklyn at +X. The East River flows along Z.
import * as THREE from 'three';

export const XT = 121.5;          // tower centres at x = ±XT (1,595.5 ft main span ≈ 486 m)
export const XA = 262;            // anchorage river faces at x = ±XA
export const SHORE = 150;         // shorelines at x = ±SHORE
export const TH = 41;             // tower masonry top (≈ 82 m)
export const SAD = 42.2;          // cable saddle height on the tower top
export const DY = 20.5;           // roadway (≈ 41 m = 135 ft above the water)
export const DW = 6.5;            // deck half width (85 ft ≈ 26 m)
export const CZ = [-6.8, -2.2, 2.2, 6.8];   // the four main cables
export const LAND = 1.5;          // land / bulkhead top
export const MID = DY + 0.9;      // cable low point at mid-span

export function cableY(x) {
  const ax = Math.abs(x);
  if (ax <= XT) return MID + (SAD - MID) * (ax / XT) ** 2;
  const u = Math.min(1, (ax - XT) / (XA - XT));
  return SAD + (DY + 1.2 - SAD) * u - 4.5 * 4 * u * (1 - u);
}

// ---------- tower: granite block with two pointed (Gothic) arches, built in the (z, y) plane and extruded along x
export function towerGeo(y0 = -8) {
  const s = new THREE.Shape();
  s.moveTo(-11.2, y0); s.lineTo(11.2, y0); s.lineTo(10.4, TH); s.lineTo(-10.4, TH); s.lineTo(-11.2, y0);
  for (const zc of [-4.6, 4.6]) {
    const h = new THREE.Path(), w = 3.0;
    h.moveTo(zc - w, DY - 0.6); h.lineTo(zc + w, DY - 0.6); h.lineTo(zc + w, 31);
    h.quadraticCurveTo(zc + w, 34.2, zc, 36); h.quadraticCurveTo(zc - w, 34.2, zc - w, 31); h.lineTo(zc - w, DY - 0.6);
    s.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -4.5); g.rotateY(Math.PI / 2); g.computeVertexNormals();
  return g;
}

// one bay of the naive stone viaduct: 20 wide, round arch, extruded 12 deep (z)
export function archGeo() {
  const s = new THREE.Shape();
  s.moveTo(-10, -4); s.lineTo(10, -4); s.lineTo(10, 10); s.lineTo(-10, 10); s.lineTo(-10, -4);
  const h = new THREE.Path(); h.moveTo(-7, -4); h.lineTo(7, -4); h.lineTo(7, 2); h.absarc(0, 2, 7, 0, Math.PI, false); h.lineTo(-7, -4);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -6); g.computeVertexNormals();
  return g;
}

// water plane with a rectangular notch (world x0..x1, z0..z1) for the riverbed cutaway
export function waterWithNotch(parent, material, [x0, x1, z0, z1], y = -0.6) {
  const s = new THREE.Shape(); s.moveTo(-3000, -3000); s.lineTo(3000, -3000); s.lineTo(3000, 3000); s.lineTo(-3000, 3000); s.lineTo(-3000, -3000);
  const h = new THREE.Path(); h.moveTo(x0, -z0); h.lineTo(x0, -z1); h.lineTo(x1, -z1); h.lineTo(x1, -z0); h.lineTo(x0, -z0); s.holes.push(h);
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
}
let _rip = null;
export function rippleTexture() {        // (adapted from golden-gate-bridge/lib.js)
  if (_rip) return _rip;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#eef3f6'; g.fillRect(0, 0, 256, 256);
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 150; n++) {
    const x = r() * 256, y = r() * 256, w = 10 + r() * 30, light = r() > 0.45;
    g.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(150,175,190,0.55)'; g.lineWidth = 2 + r() * 3; g.lineCap = 'round';
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - 4, x + dx + w, y + dy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 40, 1 / 40); t.anisotropy = 4;
  _rip = t; return t;
}
// animated choppy water patch (adapted from golden-gate-bridge/lib.js)
export function chop(parent, color, size = 200, segs = 56) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs); geo.rotateX(-Math.PI / 2);
  const g = geo.toNonIndexed(); const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.1, flatShading: true }));
  m.receiveShadow = true; parent.add(m);
  m.userData.update = (t, amp = 0.5) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i] + m.position.x, z = base[i + 2] + m.position.z;
      const e = Math.min(1, (size / 2 - Math.max(Math.abs(base[i]), Math.abs(base[i + 2]))) / 14);
      a[i + 1] = e * amp * (Math.sin(x * 0.21 + t * 2.3) * 0.55 + Math.sin(z * 0.33 - t * 3.1 + x * 0.07) * 0.5 + Math.sin((x + z) * 0.5 + t * 3.7) * 0.25);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}

// Follow shots: fn(t, u) -> {pos, look} (copied from golden-gate-bridge/lib.js)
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

// instanced rods (unit cylinder along +y), updated per instance
export function rodInst(parent, n, radius, material, seg = 6) {
  const g = new THREE.CylinderGeometry(radius, radius, 1, seg); g.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(g, material, n); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; parent.add(m); return m;
}
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function setRodInst(mesh, i, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length();
  _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, _d.normalize());
  const on = k > 0.001; _o.scale.set(on ? 1 : 1e-4, Math.max(1e-3, len * k), on ? 1 : 1e-4); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// ---------- boats & vehicles ----------
// three-masted sailing ship, sails along local +x; masts up to ~18 u (36 m)
export function tallShip(kit, parent, hull = 0x5a3d2b) {
  const g = new THREE.Group();
  kit.box(g, [22, 2.6, 5], hull, [0, -1.6, 0]);
  kit.box(g, [22.1, 0.4, 5.1], 0xf1e9d6, [0, 0.4, 0]);
  const bow = kit.box(g, [4, 2.6, 3.54], hull, [11, -1.6, 0]); bow.rotation.y = Math.PI / 4;
  kit.box(g, [5, 1.4, 4.4], 0x7a5a40, [-8, 1, 0]);
  kit.rod(g, [12, 1, 0], [19, 4, 0], 0.15, 0x3b2a1e);
  const sailM = kit.mat(0xfbf6e8, { roughness: 0.95 });
  [[-6, 15], [0, 18], [6, 16]].forEach(([x, h]) => {
    kit.rod(g, [x, 0.5, 0], [x, h, 0], 0.22, 0x3b2a1e, { shadow: true });
    for (let k = 0; k < 3; k++) {
      const y = 3.5 + k * (h - 5) / 3, w = 7 - k * 1.5, sh = (h - 5) / 3 - 0.4;
      const s = kit.box(g, [0.25, sh, w], 0, [x + 0.3, y, 0], { material: sailM }); s.scale.x = 1;
      kit.rod(g, [x + 0.2, y + sh, -w / 2 - 0.4], [x + 0.2, y + sh, w / 2 + 0.4], 0.1, 0x3b2a1e);
    }
    kit.rod(g, [x, h, 0], [x === 6 ? 19 : x + 6, x === 6 ? 4 : 1, 0], 0.04, 0x333333);
  });
  const flag = kit.box(g, [1.6, 0.8, 0.08], 0xe8402f, [0.8, 18.2, 0]);
  g.userData.flag = flag;
  parent.add(g); return g;
}
// 1870s side-wheel ferry along local +x, with passengers
export function ferry(kit, parent, people = 14) {
  const g = new THREE.Group();
  kit.box(g, [18, 1.8, 6], 0xf4f1ea, [0, -1.2, 0]);
  kit.box(g, [18.2, 0.4, 6.2], 0x2f4f6f, [0, -0.9, 0]);
  kit.box(g, [13, 2.0, 5.2], 0xf4f1ea, [0, 0.6, 0]);
  kit.box(g, [13.1, 0.6, 5.3], 0x8a5a3c, [0, 2.4, 0]);
  for (const s of [-1, 1]) kit.box(g, [4.6, 3.2, 1.2], 0xc8643c, [0, -0.6, s * 3.4]);
  kit.box(g, [1.2, 4.2, 1.2], 0x2b2b2b, [-1, 3, 0]);
  const pax = [];
  for (let n = 0; n < people; n++) pax.push(kit.person(g, [-5.5 + (n % 7) * 1.8, 3.0, n < 7 ? -1.6 : 1.6], 0.5));
  g.userData.pax = pax;
  parent.add(g); return g;
}
// horse and carriage along local +x (~3.5 u long)
export function carriage(kit, parent, color = 0x3a3f47) {
  const g = new THREE.Group();
  kit.box(g, [1.6, 0.55, 0.5], 0x7a5236, [1.6, 0.75, 0]);
  kit.box(g, [0.5, 0.65, 0.3], 0x7a5236, [2.45, 1.05, 0]).rotation.z = -0.5;
  for (const [dx, dz] of [[1.0, 0.16], [1.0, -0.16], [2.2, 0.16], [2.2, -0.16]]) kit.box(g, [0.14, 0.75, 0.14], 0x5d3d26, [dx, 0, dz]);
  kit.box(g, [1.8, 1.1, 1.1], color, [-0.6, 0.55, 0]);
  kit.box(g, [1.9, 0.12, 1.2], 0x1e1e1e, [-0.6, 1.65, 0]);
  for (const [dx, dz] of [[0, 0.6], [0, -0.6], [-1.2, 0.6], [-1.2, -0.6]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 10), kit.mat(0x2a2a2a)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.4, dz); g.add(w);
  }
  parent.add(g); return g;
}
// circus elephant along local +x (~1.5 u = 3 m tall). userData.walk(t) swings legs and trunk
export function elephant(kit, parent, s = 1) {
  const g = new THREE.Group(), C = 0x8f8a86, M = kit.mat(C);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), M); body.scale.set(1.05, 0.72, 0.62); body.position.y = 1.25; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), M); head.position.set(1.05, 1.55, 0); head.castShadow = true; g.add(head);
  for (const z of [-0.45, 0.45]) { const e = kit.box(g, [0.1, 0.75, 0.6], C, [0.85, 1.25, z]); e.rotation.y = z > 0 ? -0.4 : 0.4; }
  const trunkP = new THREE.Group(); trunkP.position.set(1.4, 1.45, 0); g.add(trunkP);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.1, 8), M); tr.position.y = -0.55; trunkP.add(tr);
  const blanket = kit.box(g, [0.9, 0.08, 1.3], 0xe8402f, [0, 1.92, 0]);
  const legs = [];
  for (const [x, z] of [[0.6, 0.32], [0.6, -0.32], [-0.6, 0.32], [-0.6, -0.32]]) {
    const p = new THREE.Group(); p.position.set(x, 1.0, z); g.add(p);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 8), M); l.position.y = -0.5; l.castShadow = true; p.add(l); legs.push(p);
  }
  kit.rod(g, [-1.0, 1.3, 0], [-1.25, 0.7, 0], 0.04, 0x6d6864);
  g.scale.setScalar(s);
  g.userData.walk = (t, ph = 0) => {
    legs.forEach((p, i) => (p.rotation.z = Math.sin(t * 4 + ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.35));
    trunkP.rotation.z = Math.sin(t * 2.2 + ph) * 0.3 - 0.15;
    body.position.y = 1.25 + Math.abs(Math.sin(t * 4 + ph)) * 0.05;
  };
  g.userData.blanket = blanket;
  parent.add(g); return g;
}

// ---------- overlays ----------
// Push an overlay sprite vertically out of the caption band (NDC y in [lo, hi]) toward whichever side still fits.
export function bandGuard(cam, s, lo = -0.2, hi = 0.2) {
  const wp = new THREE.Vector3(); s.getWorldPosition(wp);
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const v = wp.clone().sub(cam.position), d = v.dot(f); if (d <= cam.near) return;
  const half = d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const y = v.dot(up), h = s.scale.y, bot = y - s.center.y * h, top = bot + h;
  const bLo = lo * half, bHi = hi * half;
  if (top < bLo || bot > bHi) return;
  const dyUp = bHi - bot + 0.03 * half, dyDn = bLo - top - 0.03 * half;
  const fitsUp = top + dyUp < 0.92 * half, fitsDn = bot + dyDn > -0.92 * half;
  let dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}
// Place a sprite at a fixed screen spot: ndc (x, y), height = frac of frame height, `dist` in front of the camera
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

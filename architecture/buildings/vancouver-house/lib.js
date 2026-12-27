// Vancouver House helpers: follow-camera shots, plan-extruded plates, the bridge frame,
// an instanced downtown filler and a few props (chandelier, ramp, triangular pavilions).
import * as THREE from 'three';

// Adds support for shots with fn(t, u) -> {pos:[x,y,z], look:[x,y,z]} (punch FOV still applies).
// (copied from turning-torso/lib.js)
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

// Extruded plate from plan points [[x,z],...]; base at y=0, height h, optional uniform inset scale about origin.
export function plateGeo(pts, h, s = 1) {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], n) => (n ? sh.lineTo(x * s, -z * s) : sh.moveTo(x * s, -z * s)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}
// shrink a polygon toward its centroid by `d` metres (approx, fine for convex plans)
export function inset(pts, d) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return [x - dx / l * d, z - dz / l * d]; });
}

// bridge frame: local x = along the bridge (s), local z = across (positive = away from the bridge)
export const TH = -0.625;
export const W = (s, y, z) => [s * Math.cos(TH) + z * Math.sin(TH), y, -s * Math.sin(TH) + z * Math.cos(TH)];
export const L = (x, z) => [x * Math.cos(TH) - z * Math.sin(TH), x * Math.sin(TH) + z * Math.cos(TH)];   // world -> local (s, z)

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Downtown filler on the world street grid; `skip(s, z)` (local bridge coords) rejects a cell.
export function downtown(scene, kit, rng, { x0, z0, x1, z1, cell = 22, skip, hFn }) {
  const r = rng(404), A = [], B = [], G = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2, [s, lz] = L(cx, cz);
    if (skip(s, lz) || r() > 0.82) continue;
    const w = cell * (0.55 + r() * 0.3), d = cell * (0.55 + r() * 0.3);
    const h = hFn(Math.hypot(cx, cz), r(), s, lz);
    const list = r() > 0.5 ? A : B;
    list.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    if (h > 30) for (let y = 4; y < h - 2; y += 6) G.push({ p: [cx, y, cz], s: [w + 0.3, 1.4, d + 0.3] });   // glass bands
  }
  const g = new THREE.Group(); scene.add(g);
  instBoxes(g, kit.mat(0xc3c9d0), A); instBoxes(g, kit.mat(0xb4bcc6), B); instBoxes(g, kit.mat(0x8fb3cf, { roughness: 0.4 }), G, false);
  return g;
}

// sloped deck between polyline points [[s, z, y], ...] in the bridge frame group
export function deckPath(parent, kit, pts, width, color, thick = 1.6) {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [s0, z0, y0] = pts[i], [s1, z1, y1] = pts[i + 1];
    const len = Math.hypot(s1 - s0, z1 - z0, y1 - y0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len + 0.4, thick, width), kit.mat(color));
    m.position.set((s0 + s1) / 2, (y0 + y1) / 2 - thick / 2, (z0 + z1) / 2);
    m.rotation.order = 'YZX';
    m.rotation.y = -Math.atan2(z1 - z0, s1 - s0);
    m.rotation.z = Math.atan2(y1 - y0, Math.hypot(s1 - s0, z1 - z0));
    m.castShadow = m.receiveShadow = true; parent.add(m); segs.push(m);
  }
  return segs;
}
// point at arc-length fraction u along a polyline [[s,z,y],...]; returns {p:[s,z,y], a: heading angle (rotation.y)}
export function alongPath(pts, u) {
  const lens = []; let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); lens.push(l); tot += l; }
  let d = ((u % 1) + 1) % 1 * tot, i = 0;
  while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
  const k = d / lens[i], a = pts[i], b = pts[i + 1];
  return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], a: -Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

// Spinning chandelier (simplified): returns {group, spin} — spin is the rotating part
export function chandelier(parent, kit, [x, y, z]) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const gold = kit.mat(0xd9b45a, { metalness: 0.6, roughness: 0.35 });
  const crystal = kit.mat(0xf4fbff, { roughness: 0.15, emissive: 0xfff2cc, emissiveIntensity: 0.35 });
  kit.rod(g, [0, 0, 0], [0, -3, 0], 0.12, 0, { material: gold });
  const spin = new THREE.Group(); spin.position.y = -3; g.add(spin);
  kit.rod(spin, [0, 0, 0], [0, -3.6, 0], 0.2, 0, { material: gold });
  const oct = new THREE.OctahedronGeometry(0.28);
  for (const [r, yy, n] of [[2.4, -1.2, 16], [1.7, -2.2, 12], [1.0, -3.0, 8]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 32), gold); ring.rotation.x = Math.PI / 2; ring.position.y = yy; spin.add(ring);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      kit.rod(spin, [0, -0.2, 0], [Math.cos(a) * r, yy, Math.sin(a) * r], 0.04, 0, { material: gold });
      const c = new THREE.Mesh(oct, crystal); c.position.set(Math.cos(a) * r, yy - 0.45, Math.sin(a) * r); c.scale.y = 1.6; spin.add(c);
    }
  }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), crystal); bulb.position.y = -3.8; spin.add(bulb);
  return { group: g, spin };
}

// a small triangular pavilion: plan pts in local frame, height h. Returns group whose base is at y=0.
export function trianglePavilion(parent, kit, pts, h, color) {
  const g = new THREE.Group(); parent.add(g);
  const cx = pts.reduce((a, p) => a + p[0], 0) / 3, cz = pts.reduce((a, p) => a + p[1], 0) / 3;
  const rel = pts.map(([x, z]) => [x - cx, z - cz]);
  g.position.set(cx, 0, cz);
  const body = new THREE.Mesh(plateGeo(rel, h * 0.42), kit.mat(0x8fb8d6, { roughness: 0.3 })); body.castShadow = body.receiveShadow = true; g.add(body);
  const top = new THREE.Mesh(plateGeo(rel, h * 0.58), kit.mat(color)); top.position.y = h * 0.42; top.castShadow = top.receiveShadow = true; g.add(top);
  for (let y = h * 0.55; y < h; y += 1.4) { const b = new THREE.Mesh(plateGeo(rel, 0.35, 1.015), kit.mat(0x6f7d88)); b.position.y = y; g.add(b); }
  return g;
}

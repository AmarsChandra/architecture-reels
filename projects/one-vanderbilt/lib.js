// One Vanderbilt helpers: follow-camera shots, plate geometry, morphing tapered volumes,
// instanced boxes, and props (yellow cab, subway / commuter trains, concrete mixer, Grand Central, Chrysler).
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

// Extruded plate from plan points [[x,z],...]; base at y=0, height h. (copied from turning-torso/lib.js)
export function plateGeo(pts, h) {
  const sh = new THREE.Shape();
  pts.forEach(([x, z], n) => (n ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  return g;
}

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// A box whose bottom rectangle and top rectangle can differ (a tapered volume).
// rect = [x0, z0, x1, z1]. setFrustum(mesh, y0, y1, bottomRect, topRect) rewrites the vertices.
export function frustumMesh(material) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.userData.base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function setFrustum(m, y0, y1, b, t) {
  const g = m.geometry, src = g.userData.base, pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const sx = src[i * 3], sy = src[i * 3 + 1], sz = src[i * 3 + 2], r = sy > 0 ? t : b;
    pos.setXYZ(i, sx < 0 ? r[0] : r[2], sy > 0 ? y1 : y0, sz < 0 ? r[1] : r[3]);
  }
  pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
export const lerpRect = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// Yellow cab (kit.car + roof sign)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  if (color === 0xf5c518) kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);  // checker stripe
  return g;
}

// A train of n cars along local +x, origin at the front. Returns group; length = n * (L + gap)
export function train(kit, parent, n, { L = 14, color = 0xc9ced4, stripe = 0x2e9b4f, h = 3.6, w = 3 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  for (let i = 0; i < n; i++) {
    const x = -i * (L + 0.8) - L / 2;
    kit.box(g, [L, h, w], color, [x, 0.5, 0], { roughness: 0.4, metalness: 0.3 });
    kit.box(g, [L - 1.2, 1.0, w + 0.06], 0x2a3440, [x, 0.5 + h * 0.52, 0], { roughness: 0.2 });
    kit.box(g, [L + 0.02, 0.35, w + 0.08], stripe, [x, 0.5 + h * 0.25, 0]);
    for (const dx of [-L * 0.32, L * 0.32]) kit.box(g, [2.2, 0.5, w * 0.8], 0x222222, [x + dx, 0, 0]);
  }
  kit.box(g, [0.3, 1.0, 1.6], 0xfff2b0, [0.05, 0.5 + h * 0.5, 0], { emissive: 0xfff2b0, emissiveIntensity: 1.2 });
  g.userData.len = n * (L + 0.8);
  return g;
}

// Concrete mixer truck facing +x; returns {g, drum}
export function mixer(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [9, 0.8, 2.5], 0x444a50, [0, 0.6, 0]);
  kit.box(g, [2.4, 2.4, 2.5], 0xe86a5c, [3.6, 1.2, 0]);
  kit.box(g, [0.2, 1.0, 2.2], 0x2a3440, [4.85, 2.4, 0]);
  const drum = new THREE.Group(); drum.position.set(-1.2, 3.2, 0); drum.rotation.z = 0.25; g.add(drum);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 5.6, 10), kit.mat(0xf2f0ea)); body.rotation.z = Math.PI / 2; body.castShadow = true; drum.add(body);
  for (let k = 0; k < 4; k++) { const s = kit.box(drum, [5.4, 0.25, 0.4], 0xe86a5c, [0, 0, 0], { center: true }); s.position.set(0, Math.cos(k * 1.57) * 1.4, Math.sin(k * 1.57) * 1.4); s.rotation.x = k * 1.57; }
  for (const x of [-3, -1.6, 3.4]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); }
  return { g, drum };
}

// Simplified Beaux-Arts Grand Central Terminal. South facade faces +z. Footprint [x0,z0,x1,z1].
export function grandCentral(kit, parent, [x0, z0, x1, z1]) {
  const g = new THREE.Group(); parent.add(g);
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const stone = 0xe8dcc0, stoneD = 0xd6c8a8, copper = 0x7fb59e, win = 0x34506a;
  const meshes = [];
  const B = (s, c, p, o) => { const m = kit.box(g, s, c, p, o); meshes.push(m); return m; };
  B([W, 24, D], stone, [cx, 0, cz]);                            // main block
  B([W + 1.6, 1.6, D + 1.6], stoneD, [cx, 24, cz]);             // cornice
  B([W - 4, 3.5, D - 4], stone, [cx, 25.6, cz]);                // attic
  B([W - 24, 8, D - 14], copper, [cx, 25.6, cz]);               // concourse roof
  B([W - 26, 1.2, D - 16], 0x6aa08a, [cx, 33.6, cz]);
  // south facade: three great arched windows between paired columns
  const fz = z1 + 0.1;
  for (let k = -1; k <= 1; k++) {
    const x = cx + k * 20;
    B([12, 15, 0.6], win, [x, 4, fz], { roughness: 0.3 });
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.6, 16, 1, false, 0, Math.PI), kit.mat(win, { roughness: 0.3 }));
    arch.rotation.order = 'ZYX'; arch.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    arch.position.set(x, 19, fz); g.add(arch);
    for (let m = 0; m < 4; m++) B([1.2, 1.2, 0.8], 0xb9c7cf, [x - 4.5 + m * 3, 4 + m * 0, fz + 0.2], {});      // mullion feet
  }
  for (const dx of [-30, -27, -10, -13, 10, 13, 27, 30]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 20, 10), kit.mat(stoneD)); c.position.set(cx + dx, 12, fz + 1.4); c.castShadow = true; g.add(c); meshes.push(c);
  }
  B([W - 10, 1.2, 2.4], stoneD, [cx, 22, fz + 1.2]);            // entablature over columns
  // clock + sculpture group on top centre
  B([14, 6, 3], stoneD, [cx, 25.6, fz - 1.5]);
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.6, 20), kit.mat(0xf4e7b8, { emissive: 0xd9a441, emissiveIntensity: 0.3 }));
  clock.rotation.x = Math.PI / 2; clock.position.set(cx, 20.5, fz + 0.5); g.add(clock);
  const eagle = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.5, 6), kit.mat(0x6aa08a)); eagle.position.set(cx, 33.8, fz - 1.5); g.add(eagle);
  // west facade (on Vanderbilt Ave) windows
  for (let k = 0; k < 6; k++) B([0.6, 10, 5], win, [x0 - 0.1, 7, z0 + 6 + k * (D - 12) / 5], { roughness: 0.3 });
  for (let k = 0; k < 9; k++) B([0.6, 2.4, 3], win, [x0 - 0.1, 19, z0 + 4 + k * (D - 8) / 8], { roughness: 0.3 });
  // south facade upper windows row
  for (let k = 0; k < 12; k++) if (Math.abs(k - 5.5) > 1.2) B([3, 2.4, 0.5], win, [x0 + 6 + k * (W - 12) / 11, 19.5, fz], { roughness: 0.3 });
  return { g, meshes };
}

// Chrysler Building: setback shaft + stacked arched crown + needle. Base centre [x, z].
export function chrysler(kit, parent, [x, z], s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const brick = 0xe9e6df, dark = 0x3d4652, steel = 0xcfd6dc;
  const meshes = [];
  const B = (sz, c, p, o) => { const m = kit.box(g, sz, c, p, o); meshes.push(m); return m; };
  const tiers = [[40, 30, 0, 26], [32, 26, 26, 58], [26, 22, 84, 46], [20, 20, 130, 14]];
  tiers.forEach(([w, d, y, h]) => {
    B([w, h, d], brick, [0, y * s, 0], {});
    for (let yy = y + 2; yy < y + h - 1; yy += 3.2) B([w + 0.2, 1.2, d + 0.2], dark, [0, yy * s, 0], { roughness: 0.4 });
  });
  const steelM = kit.mat(steel, { metalness: 0.75, roughness: 0.25, emissive: 0x404850, emissiveIntensity: 0.3 });
  for (let k = 0; k < 7; k++) {                                  // sunburst crown: shrinking stacked arches
    const r = 10 - k * 1.35, y = 144 + k * 4.2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, 4.2, 4, 1), steelM); c.rotation.y = Math.PI / 4; c.position.y = y * s + 2.1; c.castShadow = true; g.add(c); meshes.push(c);
    for (let q = 0; q < 4; q++) {
      const a = q * Math.PI / 2;
      const tri = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 3), kit.mat(0x2a3440)); tri.position.set(Math.sin(a) * r * 0.66, y * s + 2.0, Math.cos(a) * r * 0.66); tri.rotation.y = a; g.add(tri);
    }
  }
  const needle = new THREE.Mesh(new THREE.ConeGeometry(1.4, 32, 8), steelM); needle.position.y = 173 * s + 16; g.add(needle); meshes.push(needle);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3, 6), steelM); e.rotation.set(Math.PI / 2 * b * 0.6, 0, -Math.PI / 2 * a * 0.6); e.position.set(a * 10, 130 * s + 15, b * 10); g.add(e); }   // eagle gargoyles (abstract)
  return { g, meshes, top: 205 * s };
}

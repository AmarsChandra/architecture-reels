// Steinway Tower helpers: instanced boxes (static + dynamic), yellow cab, concrete mixer, grand piano,
// Steinway Hall, simple Billionaires' Row neighbours. (instBoxes / cab / mixer adapted from one-vanderbilt/lib.js)
import * as THREE from 'three';

// instanced boxes: list of {p:[x,y,z] (centre), s:[w,h,d], r:rotY}
export function instBoxes(parent, material, list, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

// Dynamic instanced boxes: set(i, x, y, z, sx, sy, sz) each frame, then done().
export function dynBoxes(parent, material, n, cast = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, n);
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false;
  const M = new THREE.Matrix4();
  m.userData.set = (i, x, y, z, sx, sy, sz) => {
    if (sx <= 0 || sy <= 0 || sz <= 0) { sx = sy = sz = 0; }
    M.set(sx, 0, 0, x, 0, sy, 0, y, 0, 0, sz, z, 0, 0, 0, 1); m.setMatrixAt(i, M);
  };
  m.userData.hide = i => { M.set(0, 0, 0, 0, 0, 0, 0, -9999, 0, 0, 0, 0, 0, 0, 0, 1); m.setMatrixAt(i, M); };
  m.userData.done = () => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  parent.add(m); return m;
}

// Yellow cab (kit.car + roof sign)
export function cab(kit, parent, color = 0xf5c518) {
  const g = kit.car(parent, [0, 0, 0], color);
  kit.box(g, [0.9, 0.35, 0.5], 0xffffff, [-0.2, 1.62, 0]);
  if (color === 0xf5c518) kit.box(g, [4.22, 0.18, 1.82], 0x222222, [0, 0.7, 0]);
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

// Low-poly grand piano, keyboard facing +x. Returns group with .lid
export function piano(kit, parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const black = kit.mat(0x15161a, { roughness: 0.25, metalness: 0.2 });
  const body = new THREE.Shape();
  [[0, -0.75], [0.9, -0.75], [0.9, 0.75], [-0.4, 0.75], [-1.5, 0.35], [-1.7, -0.2], [-1.2, -0.75]].forEach(([x, z], n) => (n ? body.lineTo(x, z) : body.moveTo(x, z)));
  const geo = new THREE.ExtrudeGeometry(body, { depth: 0.35, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, 1.05, 0);
  const b = new THREE.Mesh(geo, black); b.castShadow = true; g.add(b);
  const lidG = new THREE.ExtrudeGeometry(body, { depth: 0.04, bevelEnabled: false }); lidG.rotateX(Math.PI / 2);
  const lidPiv = new THREE.Group(); lidPiv.position.set(0, 1.07, 0.75); g.add(lidPiv);
  const lid = new THREE.Mesh(lidG, black); lid.position.set(0, 0, -0.75); lid.castShadow = true; lidPiv.add(lid); lidPiv.rotation.x = -0.7;
  kit.box(g, [0.35, 0.08, 1.4], 0xf6f3ea, [1.05, 0.82, 0]);                  // keys
  kit.box(g, [0.36, 0.04, 1.38], 0x111111, [1.08, 0.9, 0]);
  for (const [x, z] of [[0.75, -0.6], [0.75, 0.6], [-1.3, -0.1]]) kit.box(g, [0.16, 0.72, 0.16], 0x15161a, [x, 0, z]);
  g.scale.setScalar(s); g.userData.lid = lidPiv; return g;
}

// Simplified Steinway Hall (Warren & Wetmore, 1925): limestone base with arched windows, setback tower, pyramid roof.
// Footprint [x0, z0, x1, z1], south facade at z1 (on 57th St).
export function steinwayHall(kit, parent, [x0, z0, x1, z1]) {
  const g = new THREE.Group(); parent.add(g);
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const stone = 0xe9e1cf, stoneD = 0xd5cab2, win = 0x3b5266, copper = 0x77a892;
  const meshes = [];
  const B = (s, c, p, o) => { const m = kit.box(g, s, c, p, o); meshes.push(m); return m; };
  B([W, 18, D], stone, [cx, 0, cz]);                                            // base block
  B([W + 0.8, 1.2, D + 0.8], stoneD, [cx, 17, cz]);                             // cornice
  B([W - 10, 32, D - 8], stone, [cx, 18, cz - 3]);                              // tower shaft
  B([W - 9, 1.2, D - 7], stoneD, [cx, 49.5, cz - 3]);
  const roof = new THREE.Mesh(new THREE.ConeGeometry((W - 10) * 0.72, 14, 4), kit.mat(copper)); roof.rotation.y = Math.PI / 4; roof.position.set(cx, 50.7 + 7, cz - 3); roof.castShadow = true; g.add(roof); meshes.push(roof);
  const fz = z1 + 0.05;
  // three tall arched windows at street level
  for (let k = -1; k <= 1; k++) {
    const x = cx + k * 9;
    B([5.6, 8, 0.5], win, [x, 2, fz], { roughness: 0.3 });
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.5, 14, 1, false, 0, Math.PI), kit.mat(win, { roughness: 0.3 }));
    arch.rotation.order = 'ZYX'; arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); arch.position.set(x, 10, fz); g.add(arch);
  }
  for (const dx of [-13.5, -4.5, 4.5, 13.5]) B([1.4, 15, 1.2], stoneD, [cx + dx, 0, fz + 0.5]);   // pilasters
  // window grid on base + tower
  for (let k = 0; k < 7; k++) B([2.2, 2.6, 0.4], win, [x0 + 3 + k * (W - 6) / 6, 13.5, fz], { roughness: 0.3 });
  const tz = cz - 3 + (D - 8) / 2 + 0.05;
  for (let y = 21; y < 48; y += 4) for (let k = 0; k < 5; k++) B([1.8, 2.4, 0.4], win, [cx - (W - 10) / 2 + 2.5 + k * (W - 15) / 4, y, tz], { roughness: 0.3 });
  // gold sign band
  B([14, 1.2, 0.3], 0xd9a441, [cx, 15.4, fz + 0.2], { emissive: 0xd9a441, emissiveIntensity: 0.25 });
  return { g, meshes, top: 64.7 };
}

// A plain supertall neighbour with window bands. Base centre [x, z].
export function tallTower(kit, parent, [x, z], [w, d], h, { color = 0xbfc6ce, band = 0x6f8ea8, steps = [] } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const tiers = steps.length ? steps : [[1, h]];
  let y = 0;
  tiers.forEach(([k, top]) => {
    const hh = top - y; kit.box(g, [w * k, hh, d * k], color, [0, y, 0]);
    for (let yy = y + 3; yy < top - 1; yy += 9) kit.box(g, [w * k + 0.3, 2.2, d * k + 0.3], band, [0, yy, 0], { roughness: 0.35 });
    y = top;
  });
  return g;
}

// Palm Jumeirah helpers: follow shots, caption-band guard, screen-pinned labels (copied from angkor-wat/lib.js),
// instancing, island shapes, dredgers, dump trucks, vibro-compaction rigs, a satellite and instanced palms.
import * as THREE from 'three';

// ---------- follow shots: fn(t,u) -> {pos, look} (copied from angkor-wat/lib.js) ----------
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

// Push an overlay sprite vertically out of the caption band (NDC y in [lo, hi]) (copied from angkor-wat/lib.js)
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
  const dy = Math.abs(dyUp) <= Math.abs(dyDn) ? (fitsUp ? dyUp : dyDn) : (fitsDn ? dyDn : dyUp);
  s.position.addScaledVector(up, dy);
}

// Place a sprite at a fixed screen spot: ndc (x, y) of its centre, height = frac of frame height (copied from angkor-wat/lib.js)
export function hud(cam, s, nx, ny, frac, dist = 30) {
  const f = new THREE.Vector3(); cam.getWorldDirection(f);
  const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const half = dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  s.position.copy(cam.position).addScaledVector(f, dist).addScaledVector(r, nx * half).addScaledVector(u, ny * half);
  const b = s.userData.baseScale; const k = frac * 2 * half / b.y;
  s.scale.set(b.x * k, b.y * k, 1);
}

// instanced mesh from {p:[x,y,z], s:[sx,sy,sz], r?:rotY, rx?, rz?, c?:color}
export function inst(parent, geo, material, list, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => {
    d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (o.c != null) m.setColorAt(i, new THREE.Color(o.c));
  });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}

export const flatMat = (kit, c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.flatShading = true; return m; };

// Island strip: flat base at u=0, rounded tip at u=L, width W, top at y=top, cliff down `depth`.
export function stripGeo(L, W, depth = 14, top = 2, roundStart = false) {
  const r = W / 2, s = new THREE.Shape();
  if (roundStart) { s.moveTo(r, -r); } else s.moveTo(0, -r);
  s.lineTo(L - r, -r); s.absarc(L - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  if (roundStart) { s.lineTo(r, r); s.absarc(r, 0, r, Math.PI / 2, Math.PI * 1.5, false); } else { s.lineTo(0, r); s.closePath(); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(Math.PI / 2); g.translate(0, top, 0); g.computeVertexNormals(); return g;
}

// Trailing suction hopper dredger, ~36 m, bow toward local +x. userData: nozzle (local), pipe, load
export function dredger(kit, parent, hullColor = 0xd8473a) {
  const g = new THREE.Group(); parent.add(g);
  const hull = flatMat(kit, hullColor), white = flatMat(kit, 0xf4f1ea), dark = flatMat(kit, 0x3b4148), deck = flatMat(kit, 0x7d858c);
  kit.box(g, [34, 3.2, 9], 0, [0, -1.4, 0], { material: hull });
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 3.2, 3, 1), hull); bow.rotation.y = Math.PI / 6; bow.scale.set(1.2, 1, 1); bow.position.set(17, 0.2, 0); bow.castShadow = true; g.add(bow);
  kit.box(g, [34.4, 0.6, 9.2], 0, [0, 1.6, 0], { material: white });
  kit.box(g, [16, 1.2, 7], 0, [1, 1.6, 0], { material: deck });                        // hopper rim
  const load = kit.box(g, [15, 0.6, 6], 0, [1, 2.2, 0], { material: flatMat(kit, 0xe8d6a8) });
  kit.box(g, [7, 5, 8], 0, [-12.5, 1.8, 0], { material: white });                        // bridge
  kit.box(g, [7.4, 1.0, 8.4], 0, [-12.5, 5.6, 0], { material: dark });                    // windows
  kit.box(g, [5, 0.6, 9.6], 0, [-12.5, 6.8, 0], { material: white });
  kit.box(g, [1.6, 3.5, 1.6], 0, [-15, 6.8, 0], { material: hull });                     // funnel
  // bow jet (rainbow nozzle)
  kit.box(g, [3, 2.2, 2.2], 0, [14, 1.9, 0], { material: dark });
  const noz = kit.rod(g, [14.5, 3.4, 0], [18.5, 5.4, 0], 0.55, 0x3b4148);
  // drag arm on the side, angled into the water
  const pipe = kit.rod(g, [2, 1.8, 4.9], [-14, -9, 5.2], 0.6, 0x5b6168);
  for (let k = -1; k <= 1; k += 2) kit.box(g, [0.2, 0.5, 9.4], 0, [k * 6, 1.4, 0], { material: dark });
  g.userData = { nozzle: new THREE.Vector3(18.6, 5.5, 0), pipe, load, noz };
  return g;
}

// Dump truck facing local +x; bed pivots at the rear (local -x). userData.bed (rotation.z), load
export function dumpTruck(kit, parent, color = 0xf2b632) {
  const g = new THREE.Group(); parent.add(g);
  const c = flatMat(kit, color), dark = flatMat(kit, 0x2d3238), glass = flatMat(kit, 0x5f7d96);
  kit.box(g, [9, 0.6, 2.8], 0, [0, 0.9, 0], { material: dark });
  kit.box(g, [2.6, 2.4, 2.7], 0, [3.4, 1.2, 0], { material: c });
  kit.box(g, [0.2, 1.0, 2.3], 0, [4.72, 2.4, 0], { material: glass });
  for (const x of [3.2, -1.6, -3.2]) for (const z of [-1.3, 1.3]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.5, 10), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.65, z); g.add(w);
  }
  const piv = new THREE.Group(); piv.position.set(-4.4, 1.5, 0); g.add(piv);
  kit.box(piv, [6.2, 0.3, 2.8], 0, [3.1, 0, 0], { material: c });
  kit.box(piv, [6.2, 1.6, 0.25], 0, [3.1, 0, 1.3], { material: c });
  kit.box(piv, [6.2, 1.6, 0.25], 0, [3.1, 0, -1.3], { material: c });
  kit.box(piv, [0.25, 1.9, 2.8], 0, [6.1, 0, 0], { material: c });
  const load = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), flatMat(kit, 0xe0a35e));
  load.scale.set(2.9, 1.3, 1.25); load.position.set(3.1, 0.6, 0); piv.add(load);
  g.userData = { bed: piv, load };
  return g;
}

// Vibro-compaction rig: crawler + mast + crane jib; userData.probe group slides down (probe tip at local y=0)
export function rig(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const yel = flatMat(kit, 0xf2b632), dark = flatMat(kit, 0x2d3238), steel = flatMat(kit, 0x9aa1a8);
  kit.box(g, [7, 1.2, 1.4], 0, [0, 0, -2], { material: dark });
  kit.box(g, [7, 1.2, 1.4], 0, [0, 0, 2], { material: dark });
  kit.box(g, [5.6, 1.6, 4.4], 0, [-0.6, 1.2, 0], { material: yel });
  kit.box(g, [2, 2.2, 2], 0, [-1.4, 2.8, 1.0], { material: yel });
  kit.box(g, [0.1, 1.0, 1.6], 0, [-0.38, 3.5, 1.0], { material: flatMat(kit, 0x5f7d96) });
  // lattice jib up to the hanging point above the probe
  kit.rod(g, [1.2, 2.6, 0], [4.2, 24, 0], 0.32, 0, { material: yel });
  kit.rod(g, [1.2, 2.6, 0.8], [4.2, 24, 0.4], 0.12, 0, { material: yel });
  kit.rod(g, [-1.6, 3, 0], [4.2, 24, 0], 0.1, 0x333333);
  kit.box(g, [1.2, 1.0, 1.2], 0, [4.2, 23.6, 0], { material: dark });
  const probe = new THREE.Group(); probe.position.set(4.2, 0, 0); g.add(probe);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 14, 8), steel); tube.position.y = 7; tube.castShadow = true; probe.add(tube);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 8), dark); head.position.y = 14.6; head.castShadow = true; probe.add(head);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 8), steel); tip.rotation.x = Math.PI; tip.position.y = -0.5; probe.add(tip);
  const cable = kit.rod(g, [4.2, 15.3, 0], [4.2, 23.6, 0], 0.06, 0x222222);
  g.userData = { probe, cable, top: 15.3 };
  return g;
}

export function satellite(kit, parent) {
  const g = new THREE.Group(); parent.add(g);
  const gold = flatMat(kit, 0xe0b04a, { metalness: 0.4, roughness: 0.5 }), panel = flatMat(kit, 0x2e4f8a, { emissive: 0x1a2c55, emissiveIntensity: 0.6 });
  kit.box(g, [3, 3, 3], 0, [0, -1.5, 0], { material: gold });
  for (const s of [-1, 1]) { kit.box(g, [8, 0.15, 2.6], 0, [s * 6, 0, 0], { material: panel }); kit.rod(g, [s * 1.5, 0, 0], [s * 2.2, 0, 0], 0.15, 0x999999); }
  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 12, 1, true), flatMat(kit, 0xf4f1ea)); dish.position.y = -3.4; g.add(dish);
  return g;
}

// instanced palms: list of [x, y, z, h, rot]; returns {trunks, leaves, group}
export function palms(kit, parent, list) {
  const group = new THREE.Group(); parent.add(group);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const leafGeo = new THREE.BoxGeometry(3.0, 0.12, 0.8); leafGeo.translate(1.5, 0, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, flatMat(kit, 0x9a7b58), Math.max(1, list.length));
  const leaves = new THREE.InstancedMesh(leafGeo, flatMat(kit, 0x5f9e47), Math.max(1, list.length * 6));
  const o = new THREE.Object3D(), m = new THREE.Matrix4(), r = new THREE.Matrix4();
  list.forEach(([x, y, z, h, rot], i) => {
    o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let j = 0; j < 6; j++) {
      m.makeTranslation(x, y + h, z); r.makeRotationY(rot + j / 6 * Math.PI * 2); m.multiply(r); r.makeRotationZ(-0.35 - (j % 2) * 0.25); m.multiply(r);
      leaves.setMatrixAt(i * 6 + j, m);
    }
  });
  for (const q of [trunks, leaves]) { q.castShadow = true; q.receiveShadow = true; group.add(q); }
  return { trunks, leaves, group };
}

// unit rod instancing (copied from morpheus-hotel/lib.js)
const _o = new THREE.Object3D(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function rodGeo(r, seg = 6) { const g = new THREE.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0); return g; }
export function setRodInst(mesh, i, a, b, k = 1) {
  _d.copy(b).sub(a); const len = _d.length();
  _o.position.copy(a); _o.quaternion.setFromUnitVectors(_up, _d.normalize());
  _o.scale.set(k > 0.001 ? 1 : 0.0001, Math.max(1e-3, len * k), k > 0.001 ? 1 : 0.0001); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// The Interlace helpers: follow-camera shots (copied from turning-torso/lib.js), box merging,
// instanced palms (copied from morpheus-hotel/lib.js), wind arrows and the hexagonal stacking layout.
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

// Merge a list of boxes [{s:[w,h,d], p:[x,y,z]}] (p = centre) into one geometry.
export function mergeBoxes(list) {
  const pos = [], nor = [];
  for (const b of list) {
    const g = new THREE.BoxGeometry(...b.s).toNonIndexed(); g.translate(...b.p);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

// Instanced palms: list of [x, z, height, rot]
export function palms(parent, kit, list) {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const leafGeo = new THREE.BoxGeometry(4.2, 0.14, 1.1); leafGeo.translate(2.1, 0, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, kit.mat(0x9a7b58), list.length);
  const leaves = new THREE.InstancedMesh(leafGeo, kit.mat(0x5f9e47), list.length * 7);
  const o = new THREE.Object3D(), m = new THREE.Matrix4(), r = new THREE.Matrix4();
  list.forEach(([x, z, h, rot], i) => {
    o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
    for (let j = 0; j < 7; j++) {
      m.makeTranslation(x, h, z); r.makeRotationY(rot + j / 7 * Math.PI * 2); m.multiply(r); r.makeRotationZ(-0.35 - (j % 2) * 0.25); m.multiply(r);
      leaves.setMatrixAt(i * 7 + j, m);
    }
  });
  for (const q of [trunks, leaves]) { q.castShadow = true; q.receiveShadow = true; parent.add(q); }
  return { trunks, leaves };
}

// Wind arrow pointing +x (length ~ 7 m)
export function arrow(kit, parent, color = 0xffffff, s = 1) {
  const g = new THREE.Group();
  const m = kit.mat(color, { unique: true, transparent: true, emissive: color, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5, 8), m); shaft.rotation.z = Math.PI / 2; shaft.position.x = -1;
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.2, 10), m); head.rotation.z = -Math.PI / 2; head.position.x = 2.6;
  g.add(shaft, head); g.scale.setScalar(s); g.userData.mat = m; parent.add(g); return g;
}

// ---------------- the hexagonal stacking layout ----------------
// Flat-top honeycomb with vertex spacing E. 8 courtyards (cells); blocks sit on cell edges.
export const E = 50, BL = 70, BW = 16, FL = 3.2, H = 6 * FL;
export function layout() {
  const cells = [[0, 0], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [2, -1]];
  const cc = cells.map(([q, r]) => [1.5 * E * q - 25, Math.sqrt(3) * E * (r + q / 2)]);
  const vkey = (x, z) => `${Math.round(x)},${Math.round(z)}`;
  const verts = new Map(), edges = new Map();
  cc.forEach(([cx, cz], ci) => {
    const vs = [];
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, x = cx + E * Math.cos(a), z = cz + E * Math.sin(a); const kk = vkey(x, z); if (!verts.has(kk)) verts.set(kk, { x, z, edges: [] }); vs.push(kk); }
    for (let k = 0; k < 6; k++) {
      const a = vs[k], b = vs[(k + 1) % 6], ek = [a, b].sort().join('|');
      if (!edges.has(ek)) edges.set(ek, { a, b, cells: [] });
      edges.get(ek).cells.push(ci);
    }
  });
  let list = [...edges.values()];
  // open up outer edges (permeable courtyards) until 31 remain: drop outer edges facing the prevailing wind sides
  const outer = list.filter(e => e.cells.length === 1);
  const mid = e => [(verts.get(e.a).x + verts.get(e.b).x) / 2, (verts.get(e.a).z + verts.get(e.b).z) / 2];
  outer.sort((p, q) => mid(p)[0] - mid(q)[0]);       // west-most first
  const drop = new Set();
  let i = 0, j = outer.length - 1;
  while (list.length - drop.size > 31) { drop.add(i % 2 ? outer[j--] : outer[i]); i++; if (i % 2 === 0) i++; if (drop.size >= outer.length) break; }
  list = list.filter(e => !drop.has(e));
  while (list.length > 31) list.pop();
  // levels: three peaks of four blocks (24 storeys), lower towards the edges
  const peaks = [[cc[0][0] + E, cc[0][1]], [cc[3][0] - E * 0.5, cc[3][1] + E * 0.866], [cc[7][0] - E * 0.5, cc[7][1] - E * 0.866]];
  const blocks = list.map(e => {
    const A = verts.get(e.a), B = verts.get(e.b), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
    const dist = Math.min(...peaks.map(([px, pz]) => Math.hypot(mx - px, mz - pz)));
    return { e, A, B, mx, mz, yaw: Math.atan2(-(B.z - A.z), B.x - A.x), want: Math.max(0, 3 - Math.floor(dist / (E * 0.9))), cells: e.cells, outer: e.cells.length === 1 };
  });
  const used = new Map();   // vertex key -> Set of levels
  const u = k => used.get(k) || used.set(k, new Set()).get(k);
  [...blocks].sort((p, q) => q.want - p.want).forEach(b => {
    let best = -1;
    for (const d of [0, -1, 1, -2, 2, -3, 3]) { const L = b.want + d; if (L < 0 || L > 3) continue; if (!u(b.e.a).has(L) && !u(b.e.b).has(L)) { best = L; break; } }
    if (best < 0) best = 0;
    b.L = best; u(b.e.a).add(best); u(b.e.b).add(best);
  });
  const vlist = [...verts.entries()].filter(([k]) => used.has(k)).map(([k, v]) => ({ k, x: v.x, z: v.z, top: Math.max(...used.get(k)) }));
  return { blocks, verts: vlist, cells: cc };
}

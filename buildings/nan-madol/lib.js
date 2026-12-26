// Nan Madol helpers: instanced hexagonal basalt columns, log-cabin (header/stretcher) walls,
// outrigger canoes, log rafts, palms, coral heads. Layout in metres, island to the north (-z).
import * as THREE from 'three';

export const REEF_Y = -0.45;                       // top of the shallow reef flat
export const H = [0, 0, -10];                      // demo islet (naive heap, then first real islet)
export const NV = [140, 0, -38];                   // Nandauwas (royal mortuary islet)
export const Q = [-150, 0, -272];                  // basalt quarry cliff on the main island shore
export const BASALT = [0x2b2e33, 0x52575e];        // dark..light basalt instance colours

// one shared flat-shaded material per wall family (instance colours carry the variation)
const colMats = new Map();
export function colMat(key = 'basalt', emissive = 0x000000) {
  if (!colMats.has(key)) colMats.set(key, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.02, flatShading: true, emissive, emissiveIntensity: 0 }));
  return colMats.get(key);
}
const hexGeo = new Map();
export function hexGeometry(d) {
  const k = d.toFixed(2);
  if (!hexGeo.has(k)) hexGeo.set(k, new THREE.CylinderGeometry(d / 2, d / 2, 1, 6));
  return hexGeo.get(k);
}

const _o = new THREE.Object3D(), _q = new THREE.Quaternion(), _qs = new THREE.Quaternion(), _c = new THREE.Color();
const AX = { x: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), z: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), y: new THREE.Quaternion() };
const UP = new THREE.Vector3(0, 1, 0);

// Build an InstancedMesh of hex prisms. items: [{x,y,z,len,ax:'x'|'z'|'y',spin,shade}]
export function columnsMesh(parent, items, d, material, rnd) {
  const m = new THREE.InstancedMesh(hexGeometry(d), material, Math.max(1, items.length));
  items.forEach((it, i) => {
    _qs.setFromAxisAngle(UP, it.spin ?? rnd() * Math.PI);
    _q.copy(AX[it.ax]).multiply(_qs);
    _o.position.set(it.x, it.y, it.z); _o.quaternion.copy(_q); _o.scale.set(it.r ?? 1, it.len, it.r ?? 1); _o.updateMatrix();
    m.setMatrixAt(i, _o.matrix);
    _c.setHex(BASALT[0]).lerp(_c.clone().setHex(BASALT[1]), it.shade ?? rnd());
    m.setColorAt(i, _c);
  });
  m.count = items.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  parent.add(m); return m;
}

/**
 * Rectangular log-cabin wall. Even courses = stretchers (columns lying along the wall on both faces),
 * odd courses = headers (columns laid across the wall, spaced apart). Coral-rubble core between faces.
 * opts: {cx, cz, ax, az (outer half sizes), th (thickness), H (max height at corners), sag (lower mid-sides by), d, L, base}
 * Returns {group, mesh, total, topAt(n), setK(k)}: setK(0..1) shows the wall rising course by course.
 */
export function crissWall(parent, THREEkit, opts, rnd) {
  const { cx = 0, cz = 0, ax, az, th = 2.4, H: HH = 3, sag = 0, d = 0.7, L = 4.2, base = REEF_Y, gate = null } = opts;
  const g = new THREE.Group(); g.position.set(cx, 0, cz); parent.add(g);
  const items = [], ch = d * 0.9;
  const sides = [ // start corner, dir, length, outward normal
    { p: [-ax, -az], t: [1, 0], len: 2 * ax, n: [0, -1], a: 'x' },
    { p: [ax, -az], t: [0, 1], len: 2 * az, n: [1, 0], a: 'z' },
    { p: [ax, az], t: [-1, 0], len: 2 * ax, n: [0, 1], a: 'x' },
    { p: [-ax, az], t: [0, -1], len: 2 * az, n: [-1, 0], a: 'z' },
  ];
  const hAt = u => HH - sag * (1 - Math.pow(Math.abs(2 * u - 1), 2.2));   // corners rise (u=0/1), mid sags
  const inGate = (s, u) => gate && gate.side === s && Math.abs(u - 0.5) * sides[s].len < gate.w / 2;
  for (let c = 0; ; c++) {
    const y = base + c * ch + d / 2;
    if (y > HH + base) break;
    sides.forEach((S, si) => {
      const P = (s, off) => [S.p[0] + S.t[0] * s + S.n[0] * off, S.p[1] + S.t[1] * s + S.n[1] * off];
      if (c % 2 === 0) {                                       // stretchers on outer and inner face
        for (const off of [-d / 2, -(th - d / 2)]) {
          let s = (c / 2) % 2 ? 0.9 : 0.1;
          while (s < S.len - 0.4) {
            const l = Math.min(L * (0.75 + rnd() * 0.5), S.len - s - 0.1); if (l < 1.2) break;
            const u = (s + l / 2) / S.len;
            if (y + d / 2 <= hAt(u) + base + 0.05 && !inGate(si, u)) { const [x, z] = P(s + l / 2, off); items.push({ x, y, z, len: l, ax: S.a }); }
            s += l + 0.12;
          }
        }
      } else {                                                 // headers across the wall
        for (let s = 0.5 + (c % 4 === 1 ? 0 : 0.6); s < S.len - 0.3; s += 1.25 + rnd() * 0.3) {
          const u = s / S.len; if (y + d / 2 > hAt(u) + base + 0.05 || inGate(si, u)) continue;
          const [x, z] = P(s, -th / 2); items.push({ x, y, z, len: th + 0.5 + rnd() * 0.4, ax: S.a === 'x' ? 'z' : 'x' });
        }
      }
    });
  }
  items.sort((a, b) => a.y - b.y || Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  const mesh = columnsMesh(g, items, d, opts.material || colMat(), rnd);
  // coral rubble core between the two faces (reads through the header gaps)
  const coreMat = THREEkit.mat(0x8f8576, { roughness: 1 });
  const core = new THREE.Group(); g.add(core);
  sides.forEach(S => {
    const len = S.len - th * 0.2, w = th - d * 1.6;
    const mx = S.p[0] + S.t[0] * S.len / 2 + S.n[0] * -th / 2, mz = S.p[1] + S.t[1] * S.len / 2 + S.n[1] * -th / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(S.a === 'x' ? len : w, 1, S.a === 'x' ? w : len), coreMat);
    b.geometry.translate(0, 0.5, 0); b.position.set(mx, base, mz); b.receiveShadow = true; core.add(b);
  });
  const total = items.length;
  const topAt = n => (n <= 0 ? base : items[Math.min(total, n) - 1].y + d / 2);
  const setK = k => {
    const n = Math.round(total * Math.min(1, Math.max(0, k)));
    mesh.count = n; mesh.visible = n > 0;
    const top = Math.max(0.01, topAt(n) - base - d * 0.5);
    core.visible = n > 0; core.children.forEach(b => (b.scale.y = top));
  };
  return { group: g, mesh, total, items, topAt, setK, top: base + HH };
}

// Outrigger canoe with paddlers. Local +x = forward.
export function canoe(parent, kit, { crew = 2, color = 0x8a5a3a } = {}) {
  const g = new THREE.Group(); parent.add(g);
  kit.box(g, [6.5, 0.55, 0.8], color, [0, -0.35, 0]);
  kit.box(g, [1.2, 0.4, 0.6], color, [3.5, -0.2, 0]).rotation.z = 0.35;
  kit.box(g, [4.6, 0.25, 0.3], 0x6b4a32, [0, -0.45, 2.1]);           // float
  for (const x of [-1.3, 1.3]) kit.box(g, [0.15, 0.12, 2.2], 0x6b4a32, [x, -0.05, 1.05]);
  const people = [];
  for (let i = 0; i < crew; i++) { const p = kit.person(g, [-1.8 + i * 1.8, -0.2, 0], 0.95); people.push(p); }
  g.userData.people = people;
  return g;
}

// Log raft (optionally with a column on board). Local +x = forward.
export function raft(parent, kit, rnd) {
  const g = new THREE.Group(); parent.add(g);
  const m = kit.mat(0x9b7650);
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 8, 8), m);
    c.rotation.z = Math.PI / 2; c.position.set(0, -0.35, -1.7 + i * 0.57); c.castShadow = c.receiveShadow = true; g.add(c);
  }
  for (const x of [-3, 3]) kit.box(g, [0.25, 0.2, 4.2], 0x6b4a32, [x, -0.15, 0]);
  const crew = [kit.person(g, [-3.3, -0.1, 1.6]), kit.person(g, [3.3, -0.1, -1.6]), kit.person(g, [3.2, -0.1, 1.5])];
  const poles = crew.map((p, i) => { const r = kit.rod(g, [p.position.x + 0.2, -1.2, p.position.z], [p.position.x - 0.6, 2.6, p.position.z], 0.05, 0x5a3e28); return r; });
  g.userData = { crew, poles };
  return g;
}

// Simple low-poly palm. lean in radians.
export function palm(parent, kit, [x, y, z], s = 1, lean = 0.2, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; parent.add(g);
  const tm = kit.mat(0x8a6f52), lm = kit.mat(0x5f9e4a);
  let px = 0, py = 0;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 1.6 * s, 6), tm);
    const a = lean * (i + 1) / 4; px += Math.sin(a) * 1.6 * s * 0.5; py += Math.cos(a) * 1.6 * s * 0.5;
    seg.position.set(px, py, 0); seg.rotation.z = -a; seg.castShadow = true; g.add(seg);
    px += Math.sin(a) * 1.6 * s * 0.5; py += Math.cos(a) * 1.6 * s * 0.5;
  }
  const crown = new THREE.Group(); crown.position.set(px, py, 0); g.add(crown);
  for (let k = 0; k < 7; k++) {
    const piv = new THREE.Group(); piv.rotation.y = k / 7 * Math.PI * 2; crown.add(piv);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.6 * s, 0.06, 0.55 * s), lm); leaf.position.x = 1.2 * s; leaf.rotation.z = -0.45; leaf.castShadow = true; piv.add(leaf);
  }
  g.userData.crown = crown;
  return g;
}

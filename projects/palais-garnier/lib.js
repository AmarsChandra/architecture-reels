// Palais Garnier helpers: instanced parts, Paris filler, horse carriage, the opera house massing,
// the grand staircase set, Apollo, follow shots.
import * as THREE from 'three';

// ---------- layout (metres). Opera centred at origin, main front facing +z, avenue runs to +z ----------
export const PIT = { x0: -60, x1: 60, z0: -82, z1: 70, y: -18 };
export const TANK = { x0: -40, x1: 40, z0: -52, z1: 38, y: -18, top: -1, water: -8 };
export const OLD = { x: 200, z: -330, streetZ: -300 };        // old opera (rue Le Peletier stand-in)
export const STUDIO = { x: -430, z: 260 };                    // competition models
export const HALL = { x: 520, z: 250 };                       // grand staircase set
export const EMP = { x: -68, z: 0 };                          // emperor's pavilion (west)
export const ABO = { x: 68, z: 0 };                           // subscribers' pavilion (east)
export const APOLLO = [0, 63.2, -6];                          // feet of Apollo on the stage gable apex

export function instBoxes(parent, material, list, cast = true, geo = null) {
  const m = new THREE.InstancedMesh(geo || new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
  const d = new THREE.Object3D();
  list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(o.rx || 0, o.r || 0, o.rz || 0); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.count = list.length; m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
}
export function mansardGeo(top = 0.42, taperX = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) { p.setZ(i, p.getZ(i) * top); if (taperX) p.setX(i, p.getX(i) * taperX); }
  g.computeVertexNormals(); return g;
}
// gable (triangular prism) along z: base 1x1 at y=0, ridge at y=1
export function gableGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); g.computeVertexNormals(); return g;
}

// Haussmann filler: cream blocks with slate mansards, chimneys, window bands and balcony lines
export function parisBlocks(parent, kit, rng, { x0, z0, x1, z1, cell = 30, seed = 1, skip = () => false }) {
  const r = rng(seed), A = [], R = [], C = [], Wn = [], B = [];
  for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
    const cx = x + cell / 2, cz = z + cell / 2;
    if (skip(cx, cz) || r() > 0.93) continue;
    const w = cell * (0.74 + r() * 0.1), d = cell * (0.74 + r() * 0.1), h = 16 + r() * 6;
    A.push({ p: [cx, h / 2, cz], s: [w, h, d] });
    R.push({ p: [cx, h, cz], s: [w, 4.5, d] });
    for (let k = 0; k < 3; k++) C.push({ p: [cx - w / 3 + r() * w * 0.66, h + 4.5, cz - d / 3 + r() * d * 0.66], s: [1.2, 2.2, 0.8] });
    for (let y = 4.5; y < h - 2; y += 3.3) Wn.push({ p: [cx, y, cz], s: [w + 0.15, 1.5, d * 0.84] });
    for (const y of [7.6, h - 1.2]) B.push({ p: [cx, y, cz], s: [w + 0.7, 0.35, d + 0.7] });
  }
  const g = new THREE.Group(); parent.add(g);
  instBoxes(g, kit.mat(0xeadcc0, { unique: true }), A);
  instBoxes(g, kit.mat(0x6a7584, { unique: true }), R, true, mansardGeo(0.5, 0.8));
  instBoxes(g, kit.mat(0xc98d6e, { unique: true }), C);
  instBoxes(g, kit.mat(0x7f93a6, { unique: true }), Wn, false);
  instBoxes(g, kit.mat(0x3a3f47, { unique: true }), B, false);
  return g;
}

// ---------- horse-drawn carriage, faces +x. g.userData.gallop(t, speed) ----------
export function carriage(parent, kit, { body = 0x1f3b33, horses = 2, gold = false } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const trim = gold ? 0xd9a93a : 0x2a2a2a;
  const cab = new THREE.Group(); g.add(cab);
  kit.box(cab, [3.4, 1.7, 1.9], body, [0, 1.0, 0]);
  kit.box(cab, [3.6, 0.25, 2.1], trim, [0, 2.7, 0], { metalness: gold ? 0.5 : 0, roughness: 0.5 });
  kit.box(cab, [1.3, 0.9, 1.95], 0x9fc0d6, [0.2, 1.75, 0], { roughness: 0.25 });
  kit.box(cab, [1.0, 0.5, 1.7], 0x3a2a20, [2.1, 1.3, 0]);               // driver's box
  const driver = kit.person(cab, [2.1, 1.5, 0], 0.85);
  for (const [dx, rr] of [[-1.1, 0.75], [1.2, 0.55]]) for (const s of [1, -1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.18, 14), kit.mat(0x8a2b22));
    w.rotation.x = Math.PI / 2; w.position.set(dx, rr, s * 1.05); w.castShadow = true; cab.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 8), kit.mat(trim)); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); cab.add(hub);
  }
  for (const s of [1, -1]) kit.box(cab, [0.25, 0.4, 0.25], 0xffd56a, [1.8, 2.1, s * 0.95], { emissive: 0xffb43a, emissiveIntensity: 0.6 });
  const legs = [], hs = [];
  for (let k = 0; k < horses; k++) {
    const h = new THREE.Group(); h.position.set(5.0 + Math.floor(k / 2) * 3.2, 0, horses > 1 ? (k % 2 ? -0.65 : 0.65) : 0); g.add(h);
    const col = [0x5a3a28, 0x3b2a20, 0x6b4a33, 0x2f2520][k % 4];
    kit.box(h, [2.3, 1.0, 0.75], col, [0, 1.35, 0]);
    const neck = kit.box(h, [0.5, 1.2, 0.45], col, [1.1, 1.7, 0]); neck.rotation.z = -0.55;
    kit.box(h, [0.9, 0.45, 0.4], col, [1.6, 2.35, 0]);
    kit.box(h, [0.2, 0.9, 0.12], 0x1a1a1a, [-1.25, 1.35, 0]).rotation.z = 0.4;
    for (const [lx, lz] of [[0.85, 0.25], [0.85, -0.25], [-0.85, 0.25], [-0.85, -0.25]]) {
      const piv = new THREE.Group(); piv.position.set(lx, 1.0, lz); h.add(piv);
      const l = kit.box(piv, [0.18, 1.0, 0.18], col, [0, -1.0, 0]); legs.push({ piv, ph: (lx > 0 ? 0 : Math.PI) + (lz > 0 ? 0.6 : 0) + k });
    }
    hs.push(h);
  }
  kit.rod(g, [2.4, 1.2, 0], [5.0 + Math.floor((horses - 1) / 2) * 3.2, 1.3, 0], 0.06, 0x2a2a2a);
  g.userData.gallop = (t, speed = 1) => {
    legs.forEach(L => (L.piv.rotation.z = Math.sin(t * 14 + L.ph) * 0.6 * speed));
    hs.forEach((h, i) => (h.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.25 * speed));
    cab.position.y = Math.abs(Math.sin(t * 7 + 1)) * 0.08 * speed;
  };
  g.userData.driver = driver;
  return g;
}

// ---------- the opera house ----------
export function buildGarnier(parent, kit) {
  const g = new THREE.Group(); parent.add(g);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const mats = {
    stone: M(0xeadcc0), stone2: M(0xdccaa6), dark: M(0x3e4652, { roughness: 0.5 }), col: M(0xf3e8d2), green: M(0x6fae98, { roughness: 0.55, metalness: 0.15 }),
    gold: M(0xe0b23c, { metalness: 0.65, roughness: 0.32, emissive: 0x4a3000, emissiveIntensity: 0.5 }), red: M(0xb5534a), win: M(0x34495c, { roughness: 0.3 }),
  };
  const L = { stone: [], stone2: [], dark: [], col: [], green: [], gold: [], red: [], win: [] };
  const B = (k, p, s, extra = {}) => L[k].push({ p, s, ...extra });
  // front block (facade + grand foyer): x ±36, z 40..72
  B('stone', [0, 16, 56], [72, 32, 32]);
  B('stone2', [0, 0.9, 74.5], [62, 1.8, 6]);                       // steps
  for (let k = 0; k < 4; k++) B('stone2', [0, 0.25 + k * 0.45, 79 - k * 1.2], [62, 0.5 + k * 0.9, 1.2]);
  // ground arcade: 7 arches
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 9;
    B('dark', [x, 4.5, 72.1], [5.6, 9, 0.4]);
    B('stone2', [x - 3.9, 5, 72.6], [1.6, 10, 1.4]);
    if (i === 6) B('stone2', [x + 3.9, 5, 72.6], [1.6, 10, 1.4]);
    B('gold', [x, 13.2, 72.5], [1.6, 1.6, 0.4]);                     // busts in oculi
  }
  B('stone2', [0, 10.2, 72.8], [66, 1.0, 1.8]);                    // cornice over arcade
  // loggia: paired columns + dark windows
  for (let i = 0; i < 8; i++) for (const d of [-0.9, 0.9]) {
    const x = (i - 3.5) * 9 + d;
    B('col', [x, 18.2, 73.0], [1.1, 14, 1.1], { cyl: true });
  }
  for (let i = 0; i < 7; i++) B('win', [(i - 3) * 9, 17.6, 72.15], [4.6, 9.4, 0.3]);
  B('stone2', [0, 25.6, 73.0], [68, 1.4, 2.4]);                    // entablature
  B('stone', [0, 28.6, 72.6], [64, 4.6, 1.2]);                     // attic
  for (let i = 0; i < 9; i++) B('gold', [(i - 4) * 7.4, 28.6, 73.3], [3.4, 1.2, 0.3]);  // gilded masks band
  // corner pavilions + gilded groups
  for (const s of [-1, 1]) {
    B('stone', [s * 41, 17, 58], [10, 34, 30]);
    B('dark', [s * 41, 6, 73.1], [4.2, 9, 0.4]);
    B('stone2', [s * 41, 33.8, 58], [11, 1.2, 31]);
    B('gold', [s * 41, 37.6, 72], [5, 6, 3], { r: 0.4 });            // gilded sculpture group
    B('gold', [s * 35.5, 32.4, 72], [1.6, 2.4, 1.6]);
  }
  // auditorium drum + dome (built as meshes below)
  // side wings
  for (const s of [-1, 1]) {
    B('stone', [s * 42, 13, -2], [20, 26, 84]);
    B('stone2', [s * 42, 26.4, -2], [21, 1.0, 85]);
    B('green', [s * 42, 27, -2], [20, 4, 84], { mans: true });
    for (let z = -38; z <= 34; z += 6) for (const y of [5, 12.5, 19.5]) B('win', [s * 52.05, y, z], [0.3, y < 8 ? 4.4 : 3.6, 2.4]);
    for (let z = -41; z <= 37; z += 6) B('stone2', [s * 52.3, 13, z], [0.5, 26, 0.9]);
  }
  // stage house + gable
  B('stone', [0, 24, -26], [64, 48, 44]);
  B('stone2', [0, 48.5, -26], [65, 1.2, 45]);
  for (let x = -27; x <= 27; x += 6) for (const s of [-1, 1]) B('win', [x, 40, s === 1 ? -3.85 : -48.15], [2.2, 4, 0.3]);
  // back block
  B('stone', [0, 14, -64], [92, 28, 34]);
  B('stone2', [0, 28.4, -64], [93, 1.0, 35]);
  for (let x = -42; x <= 42; x += 6) for (const y of [6, 14, 21]) B('win', [x, y, -81.05], [2.4, 3.6, 0.3]);
  // build instanced
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  for (const k of Object.keys(L)) {
    const plain = L[k].filter(o => !o.cyl && !o.mans), cyl = L[k].filter(o => o.cyl), mans = L[k].filter(o => o.mans);
    if (plain.length) instBoxes(g, mats[k], plain, k !== 'win' && k !== 'dark');
    if (cyl.length) instBoxes(g, mats[k], cyl.map(o => ({ ...o, p: [o.p[0], o.p[1], o.p[2]] })), true, cylGeo);
    if (mans.length) instBoxes(g, mats[k], mans.map(o => ({ ...o, p: [o.p[0], o.p[1] - 2, o.p[2]] })), true, mansardGeo(0.3));
  }
  // drum + dome + lantern
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(25, 26, 36, 40), mats.stone); drum.position.set(0, 18, 18); drum.castShadow = drum.receiveShadow = true; g.add(drum);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(26.6, 26.6, 1.6, 40), mats.stone2); ring.position.set(0, 35.6, 18); g.add(ring);
  const domeGeo = new THREE.SphereGeometry(25, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const dome = new THREE.Mesh(domeGeo, mats.green); dome.scale.y = 0.42; dome.position.set(0, 36, 18); dome.castShadow = dome.receiveShadow = true; g.add(dome);
  for (let i = 0; i < 16; i++) {                                    // gold ribs
    const a = i / 16 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 8; k++) { const th = k / 8 * Math.PI / 2; pts.push(new THREE.Vector3(Math.sin(a) * 25.2 * Math.cos(th), 36 + 25.2 * 0.42 * Math.sin(th), 18 + Math.cos(a) * 25.2 * Math.cos(th))); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.28, 5), mats.gold); g.add(tube);
  }
  for (let i = 0; i < 20; i++) { const pv = new THREE.Group(); pv.position.set(0, 30, 18); pv.rotation.y = i / 20 * Math.PI * 2; g.add(pv); const o = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.6, 12), mats.dark); o.rotation.x = Math.PI / 2; o.position.z = 25.4; pv.add(o); const f = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.25, 5, 12), mats.gold); f.position.z = 25.6; pv.add(f); }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 3, 16), mats.gold); lantern.position.set(0, 47.8, 18); g.add(lantern);
  // the imperial crown on the lantern (animated later)
  const crown = new THREE.Group(); crown.position.set(0, 49.3, 18); g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.0, 1.4, 16, 1, true), mats.gold); band.position.y = 0.7; band.material.side = THREE.DoubleSide; crown.add(band);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 6), mats.gold); sp.position.set(Math.sin(a) * 2.1, 2.1, Math.cos(a) * 2.1); crown.add(sp);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M(0xd8323a, { emissive: 0x6a0000, emissiveIntensity: 0.6 })); gem.position.set(Math.sin(a) * 2.25, 0.7, Math.cos(a) * 2.25); crown.add(gem); }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), mats.gold); orb.position.y = 2.6; crown.add(orb);
  crown.children.forEach(c => (c.castShadow = true));
  // stage gable roof (green) + stone pediment + Pegasus groups
  const gab = new THREE.Mesh(gableGeo(), mats.green); gab.scale.set(64, 14, 44); gab.position.set(0, 49, -26); gab.castShadow = gab.receiveShadow = true; g.add(gab);
  const ped = new THREE.Mesh(gableGeo(), mats.stone2); ped.scale.set(66, 14.6, 1.4); ped.position.set(0, 48.8, -4.4); ped.castShadow = true; g.add(ped);
  for (const s of [-1, 1]) {                                     // Pegasus groups at gable ends
    const pg = new THREE.Group(); pg.position.set(s * 31, 49.2, -4.6); g.add(pg);
    kit.box(pg, [3.6, 2.2, 1.6], 0, [0, 1.4, 0], { material: mats.gold });
    kit.box(pg, [1, 2.6, 1], 0, [s * 1.6, 3.2, 0], { material: mats.gold });
    const w = kit.box(pg, [0.3, 3, 2.2], 0, [-s * 0.4, 3.4, 0], { material: mats.gold }); w.rotation.z = s * 0.6;
  }
  // emperor's pavilion (west) and subscribers' pavilion (east)
  const pav = {};
  for (const [key, P] of [['emp', EMP], ['abo', ABO]]) {
    const pg = new THREE.Group(); pg.position.set(P.x, 0, P.z); g.add(pg);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(14, 14.5, 20, 32), mats.stone); c.position.y = 10; c.castShadow = c.receiveShadow = true; pg.add(c);
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 1.2, 32), mats.stone2); cr.position.y = 20.4; pg.add(cr);
    const d = new THREE.Mesh(new THREE.SphereGeometry(13, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats.green); d.scale.y = 0.5; d.position.y = 21; d.castShadow = true; pg.add(d);
    const lt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 2.4, 10), mats.gold); lt.position.y = 28.4; pg.add(lt);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const col = new THREE.Mesh(cylGeo, mats.col); col.scale.set(1, 12, 1); col.position.set(Math.sin(a) * 14.6, 12, Math.cos(a) * 14.6); col.castShadow = true; pg.add(col);
      const wv = kit.box(pg, [2.6, 5, 0.3], 0, [Math.sin(a + 0.26) * 14.35, 9.5, Math.cos(a + 0.26) * 14.35], { material: mats.win }); wv.rotation.y = a + 0.26; }
    pav[key] = pg;
  }
  // emperor's double ramp: two ramps rising from the west to a portal platform
  const ramp = new THREE.Group(); g.add(ramp);
  const rampMat = mats.stone2, PX = EMP.x - 16;
  const plat = kit.box(ramp, [8, 7, 16], 0, [PX, 0, 0], { material: mats.stone });
  const portal = kit.box(ramp, [0.6, 6, 7], 0, [PX + 2.1, 7, 0], { material: mats.dark });
  const ramps = [];
  for (const s of [1, -1]) {
    const len = 38, rise = 7, ang = Math.atan2(rise, len);
    const r = new THREE.Group(); r.position.set(PX - 4, 0, s * 12); ramp.add(r);
    const slab = kit.box(r, [Math.hypot(len, rise), 0.8, 7], 0, [0, 0, 0], { material: rampMat, center: true });
    slab.position.set(-Math.hypot(len, rise) / 2 * Math.cos(ang), rise / 2, 0); slab.rotation.z = ang;
    for (const e of [-1, 1]) { const rail = kit.box(r, [Math.hypot(len, rise), 1.1, 0.4], 0, [0, 0, 0], { material: mats.col, center: true }); rail.position.set(slab.position.x, slab.position.y + 0.9, e * 3.4); rail.rotation.z = ang; }
    for (let k = 1; k < 5; k++) { const x = -len * k / 5; kit.box(r, [1.2, rise * (1 - k / 5), 1.2], 0, [x, 0, 0], { material: mats.stone }); }
    ramps.push({ g: r, s, len, rise });
  }
  // lamp posts along the ramps
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const x = PX - 4 - 38 * (k + 0.5) / 4, y = 7 * (1 - (k + 0.5) / 4) + 1;
    kit.rod(ramp, [x, y, s * 15.6], [x, y + 4, s * 15.6], 0.12, 0x2b2b2b);
    kit.box(ramp, [0.7, 0.9, 0.7], 0xffe39a, [x, y + 4, s * 15.6], { emissive: 0xffc04a, emissiveIntensity: 0.8 });
  }
  return { group: g, mats, crown, dome, pav, ramp, ramps, PX, portal };
}

// path of the emperor's carriage up the north ramp (s=+1) into the portal
export function rampPath(PX) {
  return [
    new THREE.Vector3(PX - 80, 0, 32), new THREE.Vector3(PX - 46, 0, 12), new THREE.Vector3(PX - 42, 0, 12),
    new THREE.Vector3(PX - 4, 7, 12), new THREE.Vector3(PX - 1, 7.2, 4), new THREE.Vector3(PX + 3, 7.2, 0), new THREE.Vector3(PX + 10, 7.2, 0),
  ];
}

// ---------- Apollo raising his lyre (gold) ----------
export function apollo(parent, kit, mat) {
  const g = new THREE.Group(); parent.add(g);
  const add = (geo, p, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.castShadow = true; g.add(m); return m; };
  add(new THREE.CylinderGeometry(1.6, 1.8, 1.2, 10), [0, 0.6, 0]);                 // plinth
  add(new THREE.CylinderGeometry(0.55, 0.7, 3.2, 10), [0, 2.8, 0]);               // robe/body
  add(new THREE.CylinderGeometry(0.45, 0.55, 1.6, 10), [0, 5.0, 0]);              // chest
  add(new THREE.SphereGeometry(0.5, 12, 10), [0, 6.2, 0]);                         // head
  add(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 6), [0.5, 6.6, 0], [0, 0, -0.2]);  // arms up
  add(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 6), [-0.5, 6.6, 0], [0, 0, 0.2]);
  const lyre = new THREE.Group(); lyre.position.set(0, 7.5, 0); g.add(lyre);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.18, 6, 16, Math.PI), mat); arc.rotation.z = Math.PI; arc.position.y = 1.2; lyre.add(arc);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 6), mat); h.position.set(s * 1.1, 2.2, 0); lyre.add(h); const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat); c.position.set(s * 1.1, 3.35, 0); lyre.add(c); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 6), mat); bar.rotation.z = Math.PI / 2; bar.position.y = 3.1; lyre.add(bar);
  for (let i = -2; i <= 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 4), mat); s.position.set(i * 0.3, 1.6 + 0.6, 0); lyre.add(s); }
  // cloak flying
  const cl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.15), mat); cl.position.set(-0.8, 4.2, -0.4); cl.rotation.z = 0.5; g.add(cl);
  return { group: g, lyreTop: new THREE.Vector3(0, 10.9, 0) };
}

// ---------- follow shots: fn(t,u) -> {pos, look} ----------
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
  dir.follow = (t0, fn, extra = {}) => dir.add({ t0, fn, orbit: { center: [0, 0, 0], radius: 1, height: 1, a0: 0, a1: 0 }, push: 0, drift: 0, ...extra });
  return dir;
}

// position + heading along a polyline at distance d (clamped)
export function alongPath(pts, d) {
  let x = Math.max(0, d);
  for (let i = 0; i < pts.length - 1; i++) {
    const l = pts[i].distanceTo(pts[i + 1]);
    if (x <= l || i === pts.length - 2) { const k = Math.min(1, x / l); return { p: pts[i].clone().lerp(pts[i + 1], k), dir: pts[i + 1].clone().sub(pts[i]).normalize() }; }
    x -= l;
  }
}
export const pathLen = pts => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);

// Peterhof fountains — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the sea lies to +z. Lower Park on the shore (y = 0, z 0..200). A natural ridge 16 m high rises at z < 0
// with the palace on its edge; the plateau behind runs inland (-z) to the spring hills. The Grand Cascade
// sits on the ridge face at x = 0, the sea canal runs from its basin straight to the sea along x = 0.
import { instBoxes, instGeo, forest, withFollow, placeHud, local, headPivot, wedgeGeo, jetSystem, arcSystem } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xc8553d, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const RH = 16, RZ = -22;                       // ridge height and where its top edge is

  // ---------------- materials ----------------
  const grassM = kit.mat(0x9ccf7a, { unique: true }), grass2M = kit.mat(0x8fc46e, { unique: true });
  const earthM = kit.mat(0xb59d72, { unique: true, transparent: true, opacity: 1 });
  const slopeM = kit.mat(0x93c66f, { unique: true, transparent: true, opacity: 1 });
  const plateauTopM = kit.mat(0x9ccf7a, { unique: true, transparent: true, opacity: 1 });
  const crownM = kit.mat(0x6faa55, { unique: true }), crown2M = kit.mat(0x5f9a4a, { unique: true }), trunkM = kit.mat(0x8a6a4a);
  const sandM = kit.mat(0xe3d3ad, { unique: true }), pathM = kit.mat(0xe8dcc0, { unique: true });
  const stoneM = kit.mat(0xd8d2c4, { unique: true }), stoneDarkM = kit.mat(0xa9a293);
  const goldM = kit.mat(0xe8b53a, { metalness: 0.65, roughness: 0.3 });
  const waterM = kit.mat(0x6fb3d2, { unique: true, roughness: 0.3, metalness: 0.1 });
  const sheetM = kit.mat(0xbfe6f7, { unique: true, roughness: 0.2, transparent: true, opacity: 0.8, emissive: 0x6aa8c8, emissiveIntensity: 0.3 });

  // ---------------- ground, sea, far shore ----------------
  kit.plane(scene, [3000, 3000], 0xd9cfb8, [0, -0.02, 0]);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(340, 200), grassM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.01, 100); m.receiveShadow = true; scene.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 12), sandM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.015, 202); scene.add(m); }
  const sea = kit.water(scene, [3000, 1300], [0, 0.03, 858]);
  // St Petersburg skyline far across the bay (fogged)
  kit.city(scene, [-700, 620, 700, 760], { seed: 9, minH: 6, maxH: 40, cell: 22, fill: 0.7 });
  // ships on the bay
  const ships = [];
  for (const [x, z, s] of [[-160, 300, 1], [120, 380, 1.3], [-40, 470, 1.6]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [14 * s, 2.4 * s, 4 * s], 0x37474f, [0, 0, 0]); kit.box(g, [5 * s, 3 * s, 3 * s], 0xf3f1ea, [-2 * s, 2.4 * s, 0]);
    kit.box(g, [1, 3 * s, 1], 0xc8553d, [-2 * s, 5.4 * s, 0]); ships.push({ g, x, v: 1.5 + s });
  }

  // ---------------- the ridge and the plateau ----------------
  const plateau = new THREE.Group(); scene.add(plateau);
  kit.box(plateau, [1400, RH, 1300], 0, [0, 0, RZ - 650], { material: earthM });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1300), plateauTopM); m.rotation.x = -Math.PI / 2; m.position.set(0, RH + 0.02, RZ - 650); m.receiveShadow = true; plateau.add(m); }
  { const m = new THREE.Mesh(wedgeGeo(1400, RH, -RZ), slopeM); m.position.set(0, 0, RZ); m.receiveShadow = true; m.castShadow = true; plateau.add(m); }
  const ridgeMats = [earthM, slopeM, plateauTopM];

  // ---------------- the palace on the ridge edge ----------------
  const palace = new THREE.Group(); palace.position.set(0, RH, -40); scene.add(palace);
  const yel = kit.mat(0xf0c75e), white = kit.mat(0xf6f2e8), roofG = kit.mat(0x8a9a8c), winM = kit.mat(0x3c4a57);
  kit.box(palace, [150, 13, 16], 0, [0, 0, 0], { material: yel });
  kit.box(palace, [34, 17, 20], 0, [0, 0, 0], { material: yel });
  kit.box(palace, [152, 1.2, 17], 0, [0, 13, 0], { material: white });
  kit.box(palace, [148, 3, 14], 0, [0, 13.6, 0], { material: roofG });
  kit.box(palace, [35, 1.2, 21], 0, [0, 17, 0], { material: white });
  kit.box(palace, [32, 4, 18], 0, [0, 17.6, 0], { material: roofG });
  { const w = [], pil = [];
    for (let x = -72; x <= 72; x += 3.6) { for (const y of [2.4, 7.2]) w.push({ p: [x, y + 1.6, 8.05], s: [1.4, 2.6, 0.12] }); pil.push({ p: [x - 1.8, 6.5, 8.1], s: [0.5, 13, 0.3] }); }
    instBoxes(palace, winM, w, false); instBoxes(palace, white, pil, false); }
  for (const sx of [-1, 1]) {   // gilded domes on the end pavilions
    kit.box(palace, [14, 15, 18], 0, [sx * 78, 0, 0], { material: yel });
    const d = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), goldM); d.position.set(sx * 78, 15, 0); d.castShadow = true; palace.add(d);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 8), goldM); c.position.set(sx * 78, 21.2, 0); palace.add(c);
  }
  { const d = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), goldM); d.position.set(0, 21.6, 0); palace.add(d); }
  // terrace in front of the palace (balustrade)
  { const b = []; for (let x = -70; x <= 70; x += 1.4) if (Math.abs(x) > 9) b.push({ p: [x, RH + 0.6, RZ + 0.6], s: [0.35, 1.2, 0.35] }); instBoxes(scene, white, b, false); }

  // ---------------- town on the plateau, road and cars ----------------
  for (const [x0, x1] of [[-420, -170], [170, 420]]) { const g = new THREE.Group(); g.position.y = RH; scene.add(g); kit.city(g, [x0, -170, x1, -30], { seed: 4 + x0, minH: 6, maxH: 18, cell: 16, fill: 0.75 }); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 9), kit.mat(0x8f8a80)); m.rotation.x = -Math.PI / 2; m.position.set(0, RH + 0.04, -165); scene.add(m); }
  const cars = [];
  for (let k = 0; k < 14; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(scene, [0, RH, -165 + dirn * 2.2], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][k % 6], dirn > 0 ? 0 : Math.PI); cars.push({ c, x0: -600 + k * 90, dirn }); }

  // ---------------- upper garden ponds (reservoirs) ----------------
  const ponds = [];
  for (const [x, z, w, d] of [[-34, -100, 26, 16], [34, -100, 26, 16], [0, -128, 36, 12]]) {
    const rim = [{ p: [x, RH, z - d / 2], s: [w + 1.2, 1.2, 0.6] }, { p: [x, RH, z + d / 2], s: [w + 1.2, 1.2, 0.6] }, { p: [x - w / 2, RH, z], s: [0.6, 1.2, d] }, { p: [x + w / 2, RH, z], s: [0.6, 1.2, d] }];
    instBoxes(scene, stoneM, rim.map(o => ({ p: [o.p[0], o.p[1] + 0.6, o.p[2]], s: o.s })));
    kit.box(scene, [w, 0.05, d], 0x5d5548, [x, RH + 0.03, z]);
    const wb = kit.box(scene, [w - 0.1, 1, d - 0.1], 0, [x, RH, z], { material: waterM, center: false });
    wb.geometry.translate(0, 0.5, 0); wb.position.y = RH + 0.02; ponds.push(wb);
  }
  { const pt = []; for (let x = -60; x <= 60; x += 12) for (const z of [-75, -150]) pt.push({ p: [x, RH, z], s: 1.1 });
    forest(scene, kit, pt, crownM, trunkM); }

  // ---------------- forest and spring hills inland ----------------
  const CAN = [[-40, -478], [-34, -420], [-22, -350], [-14, -280], [-8, -215], [-4, -170], [0, -134]];   // supply canal polyline (x, z)
  const nearCanal = (x, z) => { for (let i = 0; i < CAN.length - 1; i++) { const [ax, az] = CAN[i], [bx, bz] = CAN[i + 1]; const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz; const k = clamp(((x - ax) * vx + (z - az) * vz) / L); if (Math.hypot(x - ax - vx * k, z - az - vz * k) < 9) return true; } return false; };
  { const r = rng(21), L = [], L2 = [];
    for (let i = 0; i < 1100; i++) { const x = -260 + r() * 520, z = -185 - r() * 300; if (nearCanal(x, z) || Math.abs(z + 165) < 10) continue; (r() > 0.5 ? L : L2).push({ p: [x, RH, z], s: 1.4 + r() * 1.4, sy: 1 + r() * 0.6 }); }
    forest(scene, kit, L, crownM, trunkM); forest(scene, kit, L2, crown2M, trunkM); }
  const hillM = kit.mat(0x86b862);
  for (const [x, z, r, h] of [[-120, -560, 70, 34], [10, -600, 90, 44], [140, -560, 70, 30], [-260, -620, 90, 40], [260, -640, 90, 38], [-60, -680, 80, 50]]) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillM); m.scale.set(r, h, r * 0.8); m.position.set(x, RH - 2, z); m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  // spring pond at the hill foot, small spring ponds, bubbling springs
  const springPonds = [[-40, -486, 9], [-70, -505, 5], [-12, -510, 6], [-95, -480, 4]];
  springPonds.forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), waterM); m.rotation.x = -Math.PI / 2; m.position.set(x, RH + 0.06, z); scene.add(m); });
  { const r = rng(5), L = []; for (let i = 0; i < 140; i++) { const x = -150 + r() * 300, z = -470 - r() * 80; if (springPonds.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 2) || nearCanal(x, z)) continue; L.push({ p: [x, RH, z], s: 1.3 + r() }); } forest(scene, kit, L, crown2M, trunkM); }

  // supply canal: segments that grow from the springs toward the palace
  const canalSegs = [];
  { let acc = 0; for (let i = 0; i < CAN.length - 1; i++) { const [ax, az] = CAN[i], [bx, bz] = CAN[i + 1]; const L = Math.hypot(bx - ax, bz - az); canalSegs.push({ a: [ax, az], b: [bx, bz], L, s0: acc }); acc += L; } canalSegs.total = acc; }
  canalSegs.forEach(s => {
    const g = new THREE.Group(); g.position.set(s.a[0], RH, s.a[1]); g.rotation.y = Math.atan2(-(s.b[1] - s.a[1]), s.b[0] - s.a[0]); scene.add(g);
    kit.box(g, [s.L + 1, 0.2, 6], 0x7d6d55, [s.L / 2, 0.02, 0]);
    const bank = []; for (const sz of [-1, 1]) bank.push({ p: [s.L / 2, 0.3, sz * 3.3], s: [s.L + 1, 0.6, 0.8] }); instBoxes(g, stoneDarkM, bank);
    const w = kit.box(g, [1, 0.35, 5], 0, [0, 0.1, 0], { material: waterM }); w.geometry.translate(0.5, 0, 0); w.position.x = 0;
    s.water = w; s.g = g;
  });

  // ---------------- lower park: alleys, trees, parterre fountains ----------------
  { const L = []; for (const x of [-14, 14, -40, 40, -70, 70, -100, 100, -140, 140]) for (let z = 36; z <= 192; z += 7) if (!(Math.abs(x - 125) < 12 && z < 75)) L.push({ p: [x + (z % 2), 0, z], s: 1.25, sy: 1.25 });
    for (let x = -160; x <= 160; x += 8) for (const z of [8, 14]) if (Math.abs(x) > 26) L.push({ p: [x, 0, z], s: 1.3, sy: 1.2 });
    forest(scene, kit, L, crownM, trunkM); }
  for (const x of [-27, 27, -55, 55, -85, 85, -120, 120]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 190), pathM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, 100); scene.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(330, 5), pathM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, 31); scene.add(m); }
  // statues and vases dotted in the park (gilded)
  const statue = (parent, x, y, z, s = 1, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    kit.box(g, [1.0 * s, 1.0 * s, 1.0 * s], 0, [0, 0, 0], { material: stoneM });
    const p = kit.person(g, [0, 1.0 * s, 0], 1.05 * s); p.children.forEach(c => c.material = goldM);
    const arm = kit.rod(g, [0, 2.2 * s, 0], [0.55 * s, 2.9 * s, 0.2 * s], 0.08 * s, 0, { material: goldM });
    return g;
  };
  const parterre = [[-55, 60], [55, 60], [-55, 130], [55, 130], [-100, 95], [100, 95], [-100, 165], [100, 165]];
  parterre.forEach(([x, z]) => {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.6, 0.7, 20), stoneM); rim.position.set(x, 0.35, z); rim.castShadow = rim.receiveShadow = true; scene.add(rim);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.1, 20), waterM); w.position.set(x, 0.66, z); scene.add(w);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 1.4, 10), goldM); n.position.set(x, 0.7, z); scene.add(n);
    statue(scene, x + 8, 0, z - 6, 1, -0.6); statue(scene, x - 8, 0, z + 6, 1, 2.4);
  });
  // people in the park
  const people = [];
  { const r = rng(17);
    for (let i = 0; i < 90; i++) { const x = [-27, 27, -55, 55, -85, 85][i % 6] + (r() - 0.5) * 3, z = 20 + r() * 170; const p = local(kit, scene, [x, 0, z], CLOTH[i % CLOTH.length]); people.push({ p, x, z, v: (r() > 0.5 ? 1 : -1) * (0.8 + r() * 0.6), ph: r() * 10 }); }
    for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 300, z = 30 + (r() - 0.5) * 3; const p = local(kit, scene, [x, 0, z], CLOTH[(i + 3) % CLOTH.length]); people.push({ p, x, z, v: 0, ph: r() * 10, alongX: (r() > 0.5 ? 1 : -1) * (0.7 + r() * 0.5) }); }
    for (let i = 0; i < 30; i++) { const x = (r() > 0.5 ? 1 : -1) * (20 + r() * 4), z = 2 + r() * 26; const p = local(kit, scene, [x, 0, z], CLOTH[(i + 5) % CLOTH.length]); people.push({ p, x, z, v: 0, ph: r() * 10 }); }
  }

  // ---------------- the Grand Cascade (built in S8) ----------------
  const cascade = new THREE.Group(); scene.add(cascade);
  const NS = 7, SD = -RZ / NS, SH = RH / NS;
  const steps = [];
  for (const sx of [-1, 1]) for (let i = 0; i < NS; i++) {
    const h = RH - i * SH, z0 = RZ + i * SD;
    const g = new THREE.Group(); g.position.set(sx * 14.5, 0, z0 + SD / 2); cascade.add(g);
    kit.box(g, [11, h, SD], 0, [0, 0, 0], { material: stoneM });
    kit.box(g, [9.4, 0.12, SD - 0.4], 0, [0, h, 0.1], { material: sheetM });                   // water on the tread
    const sheet = kit.box(g, [9.4, SH, 0.15], 0, [0, h - SH, SD / 2 + 0.08], { material: sheetM });  // water falling off the edge
    steps.push({ g, i, sx, h, z0, sheet });
    statue(g, sx * 6.2, h, 0, 1.15, sx > 0 ? -1.2 : 1.2);
    statue(g, -sx * 6.0, h, 0, 1.0, sx > 0 ? -1.9 : 1.9);
  }
  // centre: broad water steps above the grotto
  const centre = [];
  for (let i = 0; i < 3; i++) { const h = RH - i * 3.3, z0 = RZ + i * 5.3; const g = new THREE.Group(); g.position.set(0, 0, z0 + 2.65); cascade.add(g); kit.box(g, [18, h, 5.3], 0, [0, 0, 0], { material: stoneM }); kit.box(g, [16, 0.12, 4.9], 0, [0, h, 0.1], { material: sheetM }); kit.box(g, [16, 3.3, 0.15], 0, [0, h - 3.3, 2.72], { material: sheetM }); centre.push(g); }
  // grotto with dark arches
  const grotto = new THREE.Group(); grotto.position.set(0, 0, -3); cascade.add(grotto);
  kit.box(grotto, [18, 6.4, 6], 0, [0, 0, 0], { material: stoneM });
  kit.box(grotto, [18.6, 0.6, 6.4], 0, [0, 6.4, 0], { material: white });
  { const dm = kit.mat(0x2a2622); for (let k = -2; k <= 2; k++) { kit.box(grotto, [2.2, 3.4, 0.1], 0, [k * 3.5, 0.6, 3.02], { material: dm }); const a = new THREE.Mesh(new THREE.CircleGeometry(1.1, 12, 0, Math.PI), dm); a.position.set(k * 3.5, 4.0, 3.03); grotto.add(a); } }
  for (let k = -3; k <= 3; k++) statue(grotto, k * 2.6, 7.0, 1.5, 0.8, 0);
  // central basin
  const basin = new THREE.Group(); scene.add(basin);
  instBoxes(basin, stoneM, [{ p: [0, 0.4, 28], s: [38, 0.8, 1.0] }, { p: [-18.5, 0.4, 14], s: [1, 0.8, 28] }, { p: [18.5, 0.4, 14], s: [1, 0.8, 28] }]);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(36, 28), waterM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.45, 14); scene.add(m); basin.userData.water = m; }
  // the gilded strongman and the lion
  const samson = new THREE.Group(); samson.position.set(0, 0, 14); cascade.add(samson);
  { const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8f8778)); rock.scale.set(4, 3.2, 3.4); rock.position.y = 1.2; rock.castShadow = true; samson.add(rock);
    kit.box(samson, [3.4, 0.6, 3.4], 0, [0, 3.6, 0], { material: stoneM });
    const man = kit.person(samson, [-0.6, 4.2, -0.4], 2.6); man.children.forEach(c => c.material = goldM); man.rotation.z = -0.12;
    for (const sz of [-1, 1]) kit.rod(samson, [-0.4, 7.6, -0.4 + sz * 0.45], [0.9, 6.6, 0.9 + sz * 0.5], 0.22, 0, { material: goldM });
    const lion = new THREE.Group(); lion.position.set(0.8, 4.2, 1.0); samson.add(lion);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), goldM); body.scale.set(1.6, 0.9, 0.9); body.position.set(-0.8, 0.8, 0.4); lion.add(body);
    const mane = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), goldM); mane.position.set(0.4, 1.6, 0.9); lion.add(mane);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 1.0), goldM); jaw.position.set(0.6, 2.4, 1.4); jaw.rotation.x = -0.5; lion.add(jaw);
    const jaw2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), goldM); jaw2.position.set(0.6, 1.4, 1.6); jaw2.rotation.x = 0.5; lion.add(jaw2); }
  const MOUTH = V3(0.8 + 0.6, 4.2 + 1.9, 14 + 1.0 + 1.6);

  // ---------------- sea canal ----------------
  const CZ0 = 28.5, CZ1 = 202;
  { instBoxes(scene, stoneM, [{ p: [-6.5, 0.4, (CZ0 + CZ1) / 2], s: [1, 0.8, CZ1 - CZ0] }, { p: [6.5, 0.4, (CZ0 + CZ1) / 2], s: [1, 0.8, CZ1 - CZ0] }]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(12, CZ1 - CZ0), kit.mat(0x8c7d63)); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.03, (CZ0 + CZ1) / 2); scene.add(m); }
  const canalWater = kit.box(scene, [12, 0.4, 1], 0, [0, 0.06, 0], { material: waterM }); canalWater.geometry.translate(0, 0, 0.5); canalWater.position.z = CZ0;
  const canalBowls = [];
  for (const sx of [-1, 1]) for (let k = 0; k < 11; k++) { const z = 36 + k * 15; const b = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.9, 0.9, 12), stoneM); b.position.set(sx * 9.5, 0.45, z); b.castShadow = true; scene.add(b); canalBowls.push([sx * 9.5, z]); }

  // ---------------- trick fountain path (S14) ----------------
  const TX = 125, TZa = 24, TZb = 70, TSTEP = 47;
  { const r = rng(8), L = []; for (let z = TZa; z < TZb; z += 0.7) for (let x = -1.8; x <= 1.8; x += 0.7) L.push({ p: [TX + x + (r() - 0.5) * 0.2, 0.06, z + (r() - 0.5) * 0.2], s: [0.55, 0.12, 0.5], r: r() }); instBoxes(scene, kit.mat(0xb9b2a4), L, false); }
  const trapStone = kit.box(scene, [0.75, 0.16, 0.7], 0xf1ead8, [TX + 0.2, 0.04, TSTEP]);
  { const L = []; for (let z = TZa; z < TZb; z += 1.4) for (const sx of [-1, 1]) L.push({ p: [TX + sx * 2.6, 0.12, z], s: [0.3, 0.24, 0.3] }); instBoxes(scene, kit.mat(0x6b6458), L, false); }
  { const L = []; for (let z = TZa; z < TZb; z += 6) for (const sx of [-1]) L.push({ p: [TX + sx * 6, 0, z], s: 1.2, sy: 1.2 }); forest(scene, kit, L, crownM, trunkM); }
  const victim = local(kit, scene, [TX, 0, TZa], 0x2f6fb3, 1.1);
  const vHat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 10), kit.mat(0xf2c14e)); vHat.position.y = 1.72; victim.add(vHat);
  const laughers = [[TX + 4.2, 52], [TX + 4.5, 54], [TX - 4.3, 40]].map(([x, z], i) => local(kit, scene, [x, 0, z], CLOTH[i + 2], 1.05));

  // ---------------- the pressure diagram set (S3, S7) ----------------
  const DG = new THREE.Group(); DG.position.set(-520, 0, 120); scene.add(DG);
  { const g1 = [], g2 = []; for (let x = -70; x < 70; x += 2.5) for (let z = -70; z < 70; z += 2.5) (((x + z) / 2.5) % 2 ? g1 : g2).push({ p: [x, 0.03, z], s: [2.5, 0.05, 2.5] }); instBoxes(DG, kit.mat(0xece4d2), g1, false); instBoxes(DG, kit.mat(0xcdbf9f), g2, false);
    const r = rng(2), L = []; for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = 42 + r() * 28; L.push({ p: [Math.cos(a) * d, 0, Math.sin(a) * d], s: 1.5 + r() }); } forest(DG, kit, L, crownM, trunkM); }
  const TKH = 14;                                     // tank bottom height
  kit.box(DG, [1, TKH, 1], 0, [-13.5, 0, -1.5], { material: stoneDarkM }); kit.box(DG, [1, TKH, 1], 0, [-10.5, 0, -1.5], { material: stoneDarkM });
  kit.box(DG, [1, TKH, 1], 0, [-13.5, 0, 1.5], { material: stoneDarkM }); kit.box(DG, [1, TKH, 1], 0, [-10.5, 0, 1.5], { material: stoneDarkM });
  const tankGlass = kit.box(DG, [5, 7, 5], 0, [-12, TKH, 0], { material: kit.mat(0xcfe6f2, { transparent: true, opacity: 0.35, roughness: 0.1 }) });
  const tankWater = kit.box(DG, [4.6, 1, 4.6], 0, [-12, TKH + 0.1, 0], { material: waterM }); tankWater.geometry.translate(0, 0.5, 0); tankWater.position.y = TKH + 0.1;
  const pipeM = kit.mat(0x5a6670);
  kit.rod(DG, [-12, TKH, 0], [-12, 0.6, 0], 0.45, 0, { material: pipeM }); kit.rod(DG, [-12, 0.6, 0], [12, 0.6, 0], 0.45, 0, { material: pipeM }); kit.rod(DG, [12, 0.6, 0], [12, 2.2, 0], 0.45, 0, { material: pipeM });
  { const n = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 10), goldM); n.rotation.x = Math.PI; n.position.set(12, 2.6, 0); DG.add(n); }
  const dash = new THREE.Group(); DG.add(dash);
  for (let x = -9; x < 16; x += 1.6) kit.box(dash, [0.9, 0.18, 0.18], 0xff7a5c, [x, 0, 0], { center: true });
  const flowM = kit.mat(0xeaf7ff, { emissive: 0x8cc4e0, emissiveIntensity: 0.5 });
  const flowBalls = []; for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), flowM); DG.add(b); flowBalls.push(b); }
  const PIPE = [[-12, TKH, 0], [-12, 0.6, 0], [12, 0.6, 0], [12, 2.6, 0]];
  const along = (pts, f) => { const L = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(...pts[i + 1].map((v, k) => v - pts[i][k])); L.push(l); tot += l; } let d = f * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const k = d / L[i]; return pts[i].map((v, j) => v + (pts[i + 1][j] - v) * k); } d -= L[i]; } return pts[pts.length - 1]; };

  // ---------------- x-ray pipe inside the ridge (S6) ----------------
  const XR = new THREE.Group(); scene.add(XR);
  const XX = -125, XPIPE = [[XX, RH - 1.5, -100], [XX, RH - 1.5, RZ - 4], [XX, 0.0, 2], [XX, 0.0, 22], [XX, 1.4, 22]];
  for (let i = 0; i < XPIPE.length - 1; i++) kit.rod(XR, XPIPE[i], XPIPE[i + 1], 1.3, 0, { material: kit.mat(0x2f5f86) });
  const xPond = kit.box(XR, [10, 1.4, 14], 0, [XX, RH - 1.4, -104], { material: waterM });
  const arrows = [];
  for (let k = 0; k < 7; k++) { const f = 0.25 + k * 0.11; const p = along(XPIPE, f); const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 8), kit.mat(0xff7a5c, { emissive: 0xff5a3a, emissiveIntensity: 0.3 })); c.position.set(p[0], p[1] + 2.4, p[2]); XR.add(c); arrows.push({ c, f }); }
  const xBalls = []; for (let k = 0; k < 18; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6), flowM); XR.add(b); xBalls.push(b); }

  // ---------------- jets ----------------
  const jets = [], J = (x, y, z, h, s, grp, extra = {}) => { const j = { x, y, z, h, s, grp, ph: (x * 0.37 + z * 0.61) % 1, k: 0, ...extra }; jets.push(j); return j; };
  steps.forEach(st => { for (const ox of [-3, 3]) J(st.sx * 14.5 + ox, st.h + 0.1, st.z0 + SD / 2, 3.2, 0.9, 'cascade', { step: st.i }); });
  for (let k = -2; k <= 2; k++) J(k * 3.5, 0.45, 4.5, 4.5, 1, 'cascade', { step: 7 });
  for (let k = 0; k < 10; k++) { const x = -16 + k * 3.55; if (Math.abs(x) < 3) continue; J(x, 0.45, 25.8, 5.5, 1.0, 'cascade', { step: 7 }); }
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) J(sx * 16.5, 0.45, 5 + k * 6, 5, 1.0, 'cascade', { step: 7 });
  const samJet = J(MOUTH.x, MOUTH.y, MOUTH.z, 20, 2.6, 'samson', { spread: 2.2, ds: 1.6, rate: 0.7 });
  canalBowls.forEach(([x, z]) => J(x, 0.9, z, 3.4, 0.9, 'canal'));
  parterre.forEach(([x, z]) => J(x, 1.4, z, 7, 1.3, 'parterre', { spread: 1.6 }));
  const nozzle = J(55, 1.4, 60, 7, 1.3, 'dribble', { spread: 0.6 });        // S2's dry nozzle (shares the first-east parterre spot)
  jets.find(j => j.grp === 'parterre' && j.x === 55 && j.z === 60).dup = true;
  springPonds.forEach(([x, z, r]) => { for (let k = 0; k < 3; k++) J(x + (k - 1) * r * 0.4, RH + 0.05, z + (k % 2) * r * 0.3, 0.9, 0.7, 'spring', { spread: 0.4, rate: 1.6 }); });
  const JS = jetSystem(scene, jets, 8);
  // arcs: cascade step spill + side jets into the basin + trick path
  const arcs = [];
  steps.forEach(st => { for (let k = -2; k <= 2; k++) arcs.push({ a: [st.sx * 14.5 + k * 2, st.h, st.z0 + SD - 0.1], b: [st.sx * 14.5 + k * 2, Math.max(0.4, st.h - SH), st.z0 + SD + 0.9], h: 0.25, ph: (k + 7 * st.i) * 0.13 % 1, grp: 'cascade', step: st.i, rate: 1.4 }); });
  for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) arcs.push({ a: [sx * 18, 0.9, 6 + k * 4.5], b: [sx * 6, 0.5, 9 + k * 3.5], h: 3.5, ph: k * 0.21, grp: 'cascade', step: 7, rate: 0.8 });
  const trick = []; for (let z = TZa + 12; z < TZb - 6; z += 1.4) for (const sx of [-1, 1]) { const a = { a: [TX + sx * 2.6, 0.2, z], b: [TX - sx * 2.6, 0.2, z + 0.4], h: 2.6, ph: (z * 0.17 + (sx > 0 ? 0.5 : 0)) % 1, grp: 'trick', rate: 1.3 }; arcs.push(a); trick.push(a); }
  const AS = arcSystem(scene, arcs, 6, 0.16);

  // ---------------- snow (S13) ----------------
  const snowN = 900, snow = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), snowN); snow.frustumCulled = false; scene.add(snow);
  const snowSeed = (() => { const r = rng(44); return Array.from({ length: snowN }, () => [r(), r(), r(), r()]); })();
  const _o = new THREE.Object3D();

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const whistle = new THREE.Group(); head.add(whistle); whistle.position.set(0.5, 0.12, 0);
  { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), kit.mat(0xd8d8d8, { metalness: 0.7, roughness: 0.3 })); w.rotation.z = Math.PI / 2; whistle.add(w);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0xd8d8d8, { metalness: 0.7, roughness: 0.3 })); b.position.set(0.12, -0.04, 0); whistle.add(b); }
  const wings = gus.children.filter(c => c.userData.side);
  const GUS11 = V3(4.5, 0.8, 28), GS11 = 1.3;
  const GUSF = V3(-9, 0.8, 28), GSF = 1.35;

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = '#ffd34a', ORG = '#ff7a5c';
  const wn = {
    hundred: wAt(/^hundred/i, 0), pumps: wAt(/^pump/i, 0), m16: wAt(/^(16|sixteen)/i, 1), push: wAt(/^push/i, 2), pump2: wAt(/^pump/i, 2),
    higher: wAt(/^higher/i, 3), ends: wAt(/^ends/i, 3), km20: wAt(/^(20|twenty)/i, 4), springs: wAt(/^springs/i, 4), canal: wAt(/^canal/i, 5), ponds5: wAt(/^ponds/i, 5),
    drop: wAt(/^drop/i, 6), harder: wAt(/^harder/i, 6), pond7: wAt(/^pond/i, 7), counts: wAt(/^counts/i, 7), staircase: wAt(/^staircase/i, 8),
    f64: wAt(/^(64|sixty)/i, 9), gilded: wAt(/^gilded/i, 9), jaws: wAt(/^jaws/i, 10), m20: wAt(/^(20|twenty)/i, 10), refereeing: wAt(/^refer/i, 11), draw: wAt(/^draw/i, 11),
    sea12: wAt(/^sea/i, 12), freeze: wAt(/^freeze/i, 13), spring13: wAt(/^spring/i, 13), pebble: wAt(/^pebble/i, 14), soak: wAt(/^soak/i, 14),
    y1721: wAt(/^(1721|seventeen)/i, 15), gravity: wAt(/^gravity/i, 15),
  };
  H(lbl('100+ FOUNTAINS'), wn.hundred ?? 0.9, T0(1), 0, Y1, 0.085);
  H(lbl('NO PUMPS', { color: ORG }), wn.pumps ?? 2.6, T0(1), 0, Y2, 0.1);
  H(lbl('16 m', { color: YEL }), wn.m16 ?? T0(1) + 2.2, T0(2), 0, Y1, 0.12);
  H(lbl('PUSH?'), wn.push ?? T0(2) + 2, T0(3), 0, Y1, 0.1);
  H(lbl('NO PUMP', { color: ORG }), wn.pump2 ?? T0(2) + 3.5, T0(3), 0, Y2, 0.1);
  H(lbl('START HIGH', { color: YEL }), wn.higher ?? T0(3) + 2.2, T0(4), 0, Y1, 0.09);
  H(lbl('= PRESSURE'), wn.ends ?? T0(3) + 3.2, T0(4), 0, Y2, 0.085);
  H(lbl('~20 km', { color: YEL }), wn.km20 ?? T0(4) + 1.5, T0(5), 0, Y1, 0.12);
  H(lbl('SPRINGS + PONDS'), wn.springs ?? T0(4) + 2.8, T0(5), 0, Y2, 0.07);
  H(lbl('DOWNHILL CANAL', { color: YEL }), wn.canal ?? T0(5) + 0.6, T0(6), 0, Y1, 0.075);
  H(lbl('UPPER PONDS'), wn.ponds5 ?? T0(5) + 3.2, T0(6), 0, Y2, 0.08);
  H(lbl('PIPES DOWN'), wn.drop ?? T0(6) + 1, T0(7), 0, Y1, 0.085);
  H(lbl('PRESSURE', { color: YEL }), wn.harder ?? T0(6) + 2.8, T0(7), 0, Y2, 0.1);
  H(lbl('POND LEVEL', { color: ORG }), wn.pond7 ?? T0(7) + 2, T0(8), 0, Y1, 0.09);
  H(lbl('= MAX HEIGHT', { color: YEL }), wn.counts ?? T0(7) + 3.6, T0(8), 0, Y2, 0.08);
  H(lbl('WATER STAIRCASE', { color: YEL }), wn.staircase ?? T0(8) + 2.6, T0(9), 0, Y1, 0.075);
  H(lbl('64 FOUNTAINS', { color: YEL }), wn.f64 ?? T0(9) + 0.3, T0(10), 0, Y1, 0.085);
  H(lbl('GILDED STATUES'), wn.gilded ?? T0(9) + 1.6, T0(10), 0, Y2, 0.07);
  H(lbl('20 m', { color: YEL }), wn.m20 ?? T0(10) + 3.5, T0(11), 0, Y1, 0.13);
  const tweetL = H(lbl('TWEET!'), (wn.refereeing ?? T0(11) + 1) + 0.3, (wn.draw ?? T0(11) + 3.6) - 0.1, 0, Y1, 0.1);
  H(lbl('DRAW!', { color: YEL }), wn.draw ?? T0(11) + 3.6, T0(12), 0, Y1, 0.13);
  H(lbl('TO THE SEA', { color: YEL }), wn.sea12 ?? T0(12) + 3, T0(13), 0, Y1, 0.09);
  H(lbl('WINTER: OFF', { color: ORG }), wn.freeze ?? T0(13) + 1.2, (wn.spring13 ?? T0(13) + 3) - 0.05, 0, Y1, 0.09);
  H(lbl('SPRING: ON', { color: YEL }), wn.spring13 ?? T0(13) + 3, T0(14), 0, Y1, 0.09);
  H(lbl('TRICK FOUNTAIN'), T0(14) + 0.5, (wn.pebble ?? T0(14) + 2.3), 0, Y1, 0.075);
  H(lbl('WRONG STONE!', { color: ORG }), wn.pebble ?? T0(14) + 2.3, T0(15), 0, Y1, 0.085);
  H(lbl('1721', { color: YEL }), wn.y1721 ?? T0(15) + 1, T0(16), 0, Y1, 0.12);
  H(lbl('GRAVITY ONLY'), wn.gravity ?? T0(15) + 3, T0(16), 0, Y2, 0.085);
  H(lbl('PETERHOF'), T0(16) + 0.3, END + 1, 0, 1.24, 0.13);
  H(lbl('Fountains · since 1721', { color: '#ffe9c2' }), T0(16) + 0.8, T0(17), 0, 0.96, 0.06);
  const nextB = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.5, END + 1, 0.26, -0.56, 0.12);

  // ---------------- timeline ----------------
  const cGrass = new THREE.Color(0x9ccf7a), cGrass2 = new THREE.Color(0x8fc46e), cCrown = new THREE.Color(0x6faa55), cCrown2 = new THREE.Color(0x5f9a4a), cSnow = new THREE.Color(0xf4f6f8), cWater = new THREE.Color(0x6fb3d2), cIce = new THREE.Color(0xdbeef6);
  const stepT = (wn.pebble ?? T0(14) + 2.3) - 0.1;
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    camera.near = 0.3;
    // palace pops in S1
    const pal = t < T0(1) ? 0 : prog(t, T0(1) + 0.4, 1.0, ease.back);
    palace.visible = pal > 0.01; palace.scale.set(1, Math.max(0.01, pal), 1);
    // ridge x-ray (S6)
    const xr = t >= T0(6) && t < T0(7) ? prog(t, T0(6), 0.5) : 0;
    ridgeMats.forEach(m => { m.opacity = 1 - 0.72 * xr; m.depthWrite = xr < 0.05; });
    XR.visible = xr > 0.01;
    // supply canal (S5) — grows from the springs to the upper ponds; full afterwards
    const cg = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, (wn.ponds5 ?? T0(5) + 3.2) - T0(5) - 0.2, ease.linear);
    const cHead = cg * canalSegs.total;
    canalSegs.forEach(s => { const f = clamp((cHead - s.s0) / s.L); s.water.visible = f > 0.001; s.water.scale.x = Math.max(0.01, f * s.L); });
    const pf = t < T0(5) ? 0.02 : t < T0(6) ? Math.max(0.02, prog(t, (wn.ponds5 ?? T0(5) + 3.2) - 0.3, 1.0, ease.out)) : 1;
    ponds.forEach(p => { p.scale.y = 0.02 + 0.6 * pf; p.visible = true; });
    // the cascade rises (S8)
    const cb = t < T0(8) ? 0 : 1;
    cascade.visible = basin.visible = cb > 0;
    basin.userData.water.visible = cb > 0;
    steps.forEach(st => { const k = t < T0(8) ? 0 : prog(t, T0(8) + 0.3 + (NS - 1 - st.i) * 0.22, 0.6, ease.back); st.g.visible = k > 0.01; st.g.scale.set(1, Math.max(0.01, k), 1); });
    centre.forEach((g, i) => { const k = t < T0(8) ? 0 : prog(t, T0(8) + 0.5 + i * 0.25, 0.6, ease.back); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    { const k = t < T0(8) ? 0 : prog(t, T0(8) + 1.4, 0.6, ease.back); grotto.visible = k > 0.01; grotto.scale.set(1, Math.max(0.01, k), 1); }
    samson.visible = t >= T0(8) + 2.0; samson.scale.setScalar(t < T0(8) ? 0.01 : Math.max(0.01, prog(t, T0(8) + 2.0, 0.6, ease.back)));
    // winter (S13)
    const wint = t >= T0(13) && t < T0(14) ? Math.min(prog(t, T0(13) + 0.2, 0.9), 1 - prog(t, (wn.spring13 ?? T0(13) + 3) - 0.2, 0.8)) : 0;
    grassM.color.copy(cGrass).lerp(cSnow, wint); grass2M.color.copy(cGrass2).lerp(cSnow, wint); crownM.color.copy(cCrown).lerp(cSnow, wint * 0.85); crown2M.color.copy(cCrown2).lerp(cSnow, wint * 0.85);
    waterM.color.copy(cWater).lerp(cIce, wint);
    snow.visible = wint > 0.02;
    if (snow.visible) { const c = camera.position; snowSeed.forEach(([a, b, cc, d], i) => { const y = ((b * 30 - (t * (3 + d * 2))) % 30 + 30) % 30; _o.position.set(c.x - 30 + a * 60 + Math.sin(t + d * 9) * 1.5, c.y - 18 + y, c.z - 40 + cc * 50); _o.scale.setScalar(0.6 + d * 0.8); _o.updateMatrix(); snow.setMatrixAt(i, _o.matrix); }); snow.instanceMatrix.needsUpdate = true; }
    // jets
    const allOn = t >= T0(9) ? 1 - wint : 0;
    jets.forEach(j => {
      let k = 0;
      if (j.grp === 'cascade') k = t < T0(8) ? 0 : t < T0(9) ? (j.step < 7 ? prog(t, T0(8) + 2.2 + (NS - 1 - j.step) * 0.12, 0.5, ease.out) * 0.6 : 0) : prog(t, T0(9) - 0.1 + (j.step / 7) * 0.4, 0.4, ease.out) * (1 - wint);
      else if (j.grp === 'samson') k = t < T0(10) ? 0 : prog(t, T0(10) + 0.6, 1.8, ease.out) * (1 - wint);
      else if (j.grp === 'canal') k = t < T0(12) ? 0 : clamp((canalWater.position.z + canalWater.scale.z - j.z + 4) / 8) * (1 - wint);
      else if (j.grp === 'parterre') k = j.dup && t < T0(9) ? 0 : allOn;
      else if (j.grp === 'dribble') k = t >= T0(2) && t < T0(3) ? 0.05 + 0.04 * Math.sin(t * 9) : 0;
      else if (j.grp === 'spring') k = 1;
      j.k = k;
    });
    JS.update(t);
    arcs.forEach(a => {
      if (a.grp === 'cascade') a.k = t < T0(8) ? 0 : t < T0(9) ? (a.step < 7 ? prog(t, T0(8) + 2.2 + (NS - 1 - a.step) * 0.12, 0.5) : 0) : 1 - wint;
      else if (a.grp === 'trick') a.k = t >= stepT && t < T0(15) ? prog(t, stepT, 0.25, ease.out) : 0;
    });
    AS.update(t);
    steps.forEach(st => { st.sheet.visible = t >= T0(8) + 2.2 && wint < 0.5; });
    // sea canal water front (S12 onward)
    const cw = t < T0(12) ? 0 : prog(t, T0(12) + 0.3, 3.4, ease.inOut);
    canalWater.visible = cw > 0.002; canalWater.scale.z = Math.max(0.01, cw * (CZ1 - CZ0));
    // diagram: tank level, flow along the pipe, jet height = tank level
    const dS3 = t >= T0(3) && t < T0(4), dS7 = t >= T0(7) && t < T0(8);
    DG.visible = dS3 || dS7;
    if (DG.visible) {
      const lev = dS3 ? 5.5 : 5.5 - 3 * prog(t, T0(7) + 2.6, 1.4);         // water depth in the tank
      tankWater.scale.y = lev; const top = TKH + 0.1 + lev;
      const flow = dS3 ? prog(t, T0(3) + 0.3, 1.4, ease.out) : 1;
      flowBalls.forEach((b, i) => { const f = ((t * 0.5 + i / flowBalls.length) % 1); b.visible = f < flow; const p = along(PIPE, f); b.position.set(...p); });
      dGet.k = 1; dGet.jet.h = Math.max(0.5, top - 2.6 - 0.8) * flow; dGet.jet.k = 1;
      dash.visible = dS7 && t > T0(7) + 0.6; dash.position.set(0, top, 0);
    } else dGet.jet.k = 0;
    // x-ray balls
    if (XR.visible) { xBalls.forEach((b, i) => { const f = (t * 0.35 + i / xBalls.length) % 1; b.position.set(...along(XPIPE, f)); }); arrows.forEach(a => { const k = prog(t, T0(6) + 0.8 + a.f * 3, 0.5, ease.back); a.c.scale.set(0.6 + a.f * 1.2, (0.6 + a.f * 1.6) * Math.max(0.01, k), 0.6 + a.f * 1.2); }); }
    // people walking
    people.forEach(o => { o.p.visible = !(t >= T0(16) && Math.abs(o.p.position.x) < 30 && o.p.position.z < 48 && o.p.position.z > 26); if (o.alongX) { o.p.position.x = ((o.x + t * o.alongX + 160) % 320 + 320) % 320 - 160; } else if (o.v) { o.p.position.z = 20 + ((o.z - 20 + t * o.v) % 170 + 170) % 170; } o.p.position.y = Math.abs(Math.sin(t * 6 + o.ph)) * 0.06; });
    cars.forEach(o => { o.c.position.x = ((o.x0 + t * 14 * o.dirn + 700) % 1400 + 1400) % 1400 - 700; });
    ships.forEach(o => { o.g.position.x = o.x + t * o.v; o.g.rotation.z = 0.02 * Math.sin(t * 1.3 + o.x); });
    // trick fountain victim (S14)
    {
      const lt = t - T0(14); victim.visible = t >= T0(14) - 0.01 && t < T0(15);
      const walkZ = TSTEP - 7 + Math.min(7, (t - T0(14)) * ((7) / Math.max(0.5, stepT - T0(14))));
      if (t < stepT) { victim.position.set(TX + 0.2, Math.abs(Math.sin(t * 7)) * 0.08, walkZ); victim.rotation.set(0, 0, 0); }
      else { const k = prog(t, stepT, 0.35, ease.out), k2 = prog(t, stepT + 0.35, 1.6, ease.inOut); victim.position.set(TX + 0.2 + 0.4 * Math.sin((t - stepT) * 25) * (1 - k2), 0.5 * Math.sin(Math.PI * k) , TSTEP - 3.5 * k2); victim.rotation.set(-0.25 * (1 - k2), 0, 0.15 * Math.sin((t - stepT) * 30) * (1 - k2)); }
      trapStone.position.y = t >= stepT && t < T0(15) ? -0.06 : 0.04;
      laughers.forEach((p, i) => { p.position.y = t >= stepT ? Math.abs(Math.sin(t * 9 + i)) * 0.18 : 0; });
    }

    // Gus: referee gag (S11) and the ending (S17)
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); whistle.visible = false;
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.z = 1; });
    const fold = () => wings.forEach(w => { w.rotation.x = w.userData.side * 0.55; w.scale.z = 0.38; });
    if (t >= T0(11) && t < T0(12)) {
      gOn = true; gus.scale.setScalar(GS11); whistle.visible = true;
      const lt = t - T0(11), dT = (wn.draw ?? T0(11) + 3.6) - T0(11);
      gus.position.copy(GUS11); gus.rotation.y = -0.45;              // three-quarter toward the camera
      if (lt < dT) {
        // looking back and forth between strongman and lion, alternately raising a wing ("break!")
        head.rotation.y = 0.9 * Math.sin(lt * 3.4);
        const side = Math.sin(lt * 3.4) > 0 ? 1 : -1;
        wings.forEach(w => { if (w.userData.side === side) { w.rotation.x = w.userData.side * (1.3 + 0.2 * Math.sin(lt * 14)); w.scale.z = 1; } else { w.rotation.x = w.userData.side * 0.55; w.scale.z = 0.38; } });
        gus.position.y += Math.abs(Math.sin(lt * 6.8)) * 0.12;
        whistle.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(lt * 10)));
      } else {
        // "draw": both wings sweep out flat, head proud
        const k = prog(t, T0(11) + dT, 0.3, ease.back);
        wings.forEach(w => { w.rotation.x = w.userData.side * lerp(0.55, 1.55, k) + w.userData.side * 0.12 * Math.sin((t - T0(11) - dT) * 16) * (1 - k * 0.5); w.scale.z = lerp(0.38, 1, k); });
        head.rotation.z = 0.25 * k; head.rotation.y = 0.2 * Math.sin(t * 3);
        gus.position.y += 0.25 * Math.sin(Math.PI * clamp((t - T0(11) - dT) / 0.4));
      }
    } else if (t >= T0(17) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(17), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      const a = lerp(0.42, 0.12, clamp((t - T0(17)) / (END - T0(17)))), faceAng = Math.atan2(-Math.cos(a), Math.sin(a));
      gus.rotation.y = faceAng + 0.5;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });
  // the diagram's own jet (separate small system)
  const dGet = { k: 0, jet: { x: DG.position.x + 12, y: 3.0, z: DG.position.z, h: 6, s: 3.2, ph: 0.3, k: 0, spread: 1.8, ds: 1.4 } };
  const DJ = jetSystem(scene, [dGet.jet], 10);
  on(t => DJ.update(t));

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const D = DG.position;
  dir
    // S0 hook: fast sideways sweep across the tree alleys of the lower park, people and basins flashing past
    .follow(0, (t, u) => { const x = lerp(162, -78, u), z = 27 + 2 * Math.sin(u * 4); return { pos: [x, 2.6 + 1.2 * u, z], look: [x - 16, 1.8, z + 26] }; })
    // S1 the ridge and palace: sweep low along the tree row, rising to reveal the ridge
    .follow(T0(1), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(95, 25, u), lerp(2.4, 15, k), lerp(19, 46, k)], look: [lerp(40, 0, u), lerp(4, 16, k), lerp(-10, -30, k)] }; })
    // S2 close on a dry nozzle, fast orbit
    .follow(T0(2), (t, u) => { const a = lerp(-1.6, 1.0, u), d = lerp(9, 5.5, u); return { pos: [55 + Math.sin(a) * d, lerp(3.6, 2.3, u), 60 + Math.cos(a) * d], look: [55, 1.6, 60] }; })
    // S3 the diagram: fast arc around the set, trees passing behind
    .follow(T0(3), (t, u) => { const a = lerp(-1.25, 0.85, u), d = lerp(39, 34, u); return { pos: [D.x + Math.sin(a) * d, lerp(5, 9, u), D.z + Math.cos(a) * d], look: [D.x, 9, D.z] }; })
    // S4 inland: low over the forest canopy toward the spring hills
    .follow(T0(4), (t, u) => { const z = lerp(-150, -430, ease.inOut(u)); return { pos: [lerp(-6, -30, u), RH + 8 + 2 * Math.sin(u * 3), z], look: [-40, RH + 3, z - 60] }; })
    // S5 chase the head of the canal from the springs to the upper garden
    .follow(T0(5), (t, u) => { const h = clamp(prog(t, T0(5) + 0.2, (wn.ponds5 ?? T0(5) + 3.2) - T0(5) - 0.2, ease.linear)), d = h * canalSegs.total; let px = 0, pz = -134; for (const s of canalSegs) { if (d >= s.s0 && d <= s.s0 + s.L) { const f = (d - s.s0) / s.L; px = lerp(s.a[0], s.b[0], f); pz = lerp(s.a[1], s.b[1], f); } } if (d <= 0) { px = CAN[0][0]; pz = CAN[0][1]; } return { pos: [px + 16, RH + 9, pz - 26], look: [px, RH + 1, pz + 14] }; })
    // S6 x-ray of the ridge: fast lateral track alongside the pipe
    .follow(T0(6), (t, u) => { const z = lerp(50, -62, u); return { pos: [XX + 22, lerp(9, 16, u), z], look: [XX, lerp(4, 10, u), z - 14] }; })
    // S7 diagram again, opposite arc, dashed pond line
    .follow(T0(7), (t, u) => { const a = lerp(1.35, -0.9, u), d = lerp(39, 35, u); return { pos: [D.x + Math.sin(a) * d, lerp(8, 11, u), D.z + Math.cos(a) * d], look: [D.x, 11, D.z] }; })
    // S8 + S9 the cascade rises and starts splashing: low orbit in front, rising past statues
    .add({ t0: T0(8), orbit: { center: [0, 6, 4], radius: 40, radius2: 27, height: 2, height2: 9, a0: -1.15, a1: 0.25, lookY: 2 }, push: 0, drift: 0, fov: 52 })
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(34, -6, u), lerp(4, 12, k), lerp(22, 15, k)], look: [lerp(14, -4, u), lerp(8, 10, k), lerp(-10, -14, k)] }; })
    // S10 tilt up the central jet from the lion's mouth
    .follow(T0(10), (t, u) => { const a = lerp(0.8, -0.5, u), d = lerp(12, 15, u); const top = MOUTH.y + 20 * clamp(prog(t, T0(10) + 0.6, 1.8, ease.out)); return { pos: [MOUTH.x + Math.sin(a) * d, lerp(3, 12, u), MOUTH.z + Math.cos(a) * d], look: [MOUTH.x, lerp(MOUTH.y + 1, top - 4, ease.inOut(u)), MOUTH.z] }; }, { fov: 56 })
    // S11 Gus refereeing on the basin rim, camera arcing around him, strongman and jets behind
    .follow(T0(11), (t, u) => { const a = lerp(1.0, -0.15, u), d = lerp(7.4, 6.0, u); return { pos: [GUS11.x + Math.sin(a) * d, lerp(3.0, 2.6, u), GUS11.z + Math.cos(a) * d], look: [GUS11.x - 0.6 * Math.sin(a), lerp(2.6, 2.3, u), GUS11.z - 2.5] }; }, { fov: 50 })
    // S12 chase the water front down the sea canal, low beside the tree row
    .follow(T0(12), (t, u) => { const zf = CZ0 + (canalWater.visible ? canalWater.scale.z : 0); return { pos: [10.5, 2.8, zf - 9], look: [1, 0.5, zf + 16] }; })
    // S13 winter: fast low orbit around the parterre fountain
    .add({ t0: T0(13), orbit: { center: [-55, 2, 60], radius: 13, radius2: 10, height: 5, height2: 3.5, a0: 0.0, a1: 3.0, lookY: 1 }, push: 0, drift: 0 })
    // S14 trick fountain path: track along with the walker, then swing round
    .follow(T0(14), (t, u) => { const vz = victim.position.z; const a = lerp(0.9, 0.2, u); return { pos: [TX + Math.sin(a) * 7, lerp(2.4, 3.2, u), vz - Math.cos(a) * 7 + 1], look: [TX, 1.2, vz + 1] }; })
    // S15 sweeping flight over the whole garden
    .follow(T0(15), (t, u) => ({ pos: [lerp(-90, 60, u), lerp(22, 30, u), lerp(120, 85, u)], look: [lerp(-20, 15, u), 4, lerp(10, -8, u)] }))
    // S16 golden hour hero: rise from the sea canal toward the cascade and palace
    .add({ t0: T0(16), from: { pos: [-22, 4, 92], look: [0, 12, 0] }, to: { pos: [14, 22, 58], look: [0, 18, -30] }, ease: ease.linear, push: 0.05, drift: 0.3 })
    // S17 Gus on the basin rim, camera gliding alongside
    .follow(T0(17), (t, u) => {
      const d = 12.5, a = lerp(0.42, 0.12, clamp((t - T0(17)) / (END - T0(17)))), cy = GUSF.y + 0.75 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.163 * d, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.163 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  dir.punch([wn.hundred, wn.pumps, wn.m16, wn.pump2, wn.higher, wn.km20, wn.ponds5, wn.harder, wn.counts, wn.staircase, wn.f64, wn.m20, wn.draw, wn.sea12, wn.freeze, wn.spring13, wn.pebble, wn.y1721, wn.gravity, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.5, type: 'thud' }, { t: T0(8) + 0.4, type: 'thud' }, { t: T0(8) + 1.0, type: 'thud' }, { t: T0(10) + 0.6, type: 'ding' }, { t: wn.draw ?? T0(11) + 3.6, type: 'ding' }, { t: stepT, type: 'thud' });

  scene.updateMatrixWorld(true);
  const occ = [];
  scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.parent === palace) occ.push(o); });
  if (!kit.isClear(occ, [GUSF.x + 3, 4, GUSF.z + 12], [GUSF.x, 1.5, GUSF.z], 1.0)) console.error('peterhof: blocked final view');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

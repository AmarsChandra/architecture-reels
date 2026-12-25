// Versailles: the fountain problem and the Machine de Marly. One block per script sentence (T0(i) = start of sentence i).
import { instBoxes, buildPalace, makeJet, setJet, makeSpray, basin, figure, waterwheel, withFollow, liveLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;

  // ======================= VERSAILLES: palace + garden (garden front faces +z) =======================
  kit.plane(scene, [3000, 3000], 0xa9cf86, [0, -0.05, 0]);
  kit.plane(scene, [380, 58], 0xe9dfc8, [0, 0.01, 31]);                       // terrace gravel
  kit.plane(scene, [380, 120], 0xe2d6bb, [0, 0.005, -95]);                    // forecourt
  // town of Versailles behind the palace + avenue with carriages
  const town = new THREE.Group(); scene.add(town);
  {
    const r = rng(21), A = [], R = [], Wn = [];
    for (let x = -420; x < 420; x += 26) for (let z = -470; z < -170; z += 26) {
      if (Math.abs(x) < 30 || r() > 0.85) continue;
      const w = 18 + r() * 5, d = 18 + r() * 5, h = 10 + r() * 7;
      A.push({ p: [x, h / 2, z], s: [w, h, d] }); R.push({ p: [x, h + 1.6, z], s: [w * 0.92, 3.2, d * 0.7] });
      for (let y = 3; y < h - 1; y += 3.2) Wn.push({ p: [x, y, z], s: [w + 0.15, 1.2, d * 0.7] });
    }
    instBoxes(town, M(0xeadbc0), A); instBoxes(town, M(0x6b7684), R); instBoxes(town, M(0x7d92a6), Wn, false);
  }
  kit.plane(scene, [40, 400], 0xd6cdb8, [0, 0.02, -330]);                     // avenue de Paris
  kit.plane(scene, [900, 14], 0xd6cdb8, [0, 0.02, -150]);
  const carriages = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3.2, 1.8, 1.8], [0x2b3f93, 0x7a2a2a, 0x234d34, 0x1c1c22][n % 4], [0, 0.9, 0]);
    kit.box(g, [3.4, 0.25, 2.0], 0xd9b04c, [0, 2.7, 0]);
    for (const [dx, dz] of [[1.1, 1], [-1.1, 1], [1.1, -1], [-1.1, -1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.15, 10), kit.mat(0x3a2a1a)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.75, dz); g.add(w); }
    for (const dz of [-0.5, 0.5]) { kit.box(g, [2.0, 1.0, 0.5], 0x6b4a32, [3.4, 1.1, dz]); kit.box(g, [0.5, 0.6, 0.4], 0x6b4a32, [4.5, 1.7, dz]); }
    carriages.push({ g, v: (n % 2 ? -1 : 1) * (7 + n), x0: n * 120, z: n % 2 ? -153 : -147 });
  }
  on(t => carriages.forEach(c => { c.g.position.set(-450 + (((c.x0 + c.v * t) % 900) + 900) % 900, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));

  const palace = buildPalace(scene, kit, [
    { x0: -48, x1: 48, z0: -36, z1: 4, h: 24 },                // central block (Hall of Mirrors is up here)
    { x0: -178, x1: -48, z0: -28, z1: -6, h: 21 },             // north wing
    { x0: 48, x1: 178, z0: -28, z1: -6, h: 21 },               // south wing
    { x0: -40, x1: -20, z0: -120, z1: -36, h: 21 },            // courtyard wings
    { x0: 20, x1: 40, z0: -120, z1: -36, h: 21 },
    { x0: -70, x1: -40, z0: -130, z1: -96, h: 19 }, { x0: 40, x1: 70, z0: -130, z1: -96, h: 19 },
  ]);
  for (let x = -40; x <= 40; x += 1.6) kit.box(scene, [0.18, 3.2, 0.18], 0x2a2a2a, [x, 0, -132]);
  kit.box(scene, [80, 0.25, 0.3], 0xd9b04c, [0, 3.1, -132]);

  // ---- garden groups that pop in during S1 (each group: {g, z}) ----
  const gardenGroups = [];
  const gg = z => { const g = new THREE.Group(); scene.add(g); gardenGroups.push({ g, z }); return g; };
  const stoneM = M(0xeadfc6), bronzeM = M(0x4a4436, { metalness: 0.4, roughness: 0.5 }), goldM = M(0xe0b445, { metalness: 0.5, roughness: 0.35 }), hedgeM = M(0x3f7a3a), lawnM = M(0x8cc46a), whiteM = M(0xf4f1ea);
  const fountains = [];
  const allJets = [];
  const addF = (kind, z, jets) => { const f = { kind, z, jets }; fountains.push(f); allJets.push(...jets); return f; };

  // parterre d'eau: two long pools by the palace
  const poolG = gg(26);
  const pools = [];
  for (const sx of [-1, 1]) {
    const cx = sx * 24, cz = 26;
    kit.box(poolG, [32, 0.9, 1.2], 0xeadfc6, [cx, 0, cz - 8]); kit.box(poolG, [32, 0.9, 1.2], 0xeadfc6, [cx, 0, cz + 8]);
    kit.box(poolG, [1.2, 0.9, 17], 0xeadfc6, [cx - 16, 0, cz]); kit.box(poolG, [1.2, 0.9, 17], 0xeadfc6, [cx + 16, 0, cz]);
    const w = kit.plane(poolG, [31, 15], P.water, [cx, 0.6, cz]); w.material = kit.mat(0x6fb3d2, { roughness: 0.25, metalness: 0.1 });
    for (let k = -3; k <= 3; k += 2) for (const dz of [-8]) { kit.box(poolG, [0.8, 1.4, 0.8], 0x4a4436, [cx + k * 4.4, 0.9, cz + dz]); kit.box(poolG, [0.5, 0.5, 0.5], 0x4a4436, [cx + k * 4.4, 2.3, cz + dz]); }
    pools.push(addF('pool', 26, [-8, 0, 8].map(dx => makeJet(poolG, [cx + dx, 0.6, cz], dx === 0 ? 12 : 9, 1.6))));
  }
  // Latona fountain (tiered)
  const latG = gg(80);
  basin(latG, kit, [0, 0, 80], 15);
  for (const [r, h, y] of [[9, 1.4, 0.8], [6, 1.6, 2.2], [3.4, 1.8, 3.8]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.4, h, 32), stoneM); c.position.set(0, y + h / 2, 80); c.castShadow = c.receiveShadow = true; latG.add(c); }
  const latTop = 5.6;
  kit.box(latG, [1.6, 2.0, 1.6], 0xf4f1ea, [0, latTop, 80]); const latHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), whiteM); latHead.position.set(0, latTop + 2.5, 80); latG.add(latHead);
  const latJets = [];
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; latJets.push(makeJet(latG, [Math.cos(a) * 11.5, 0.9, 80 + Math.sin(a) * 11.5], 6.5, 1.1)); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2; latJets.push(makeJet(latG, [Math.cos(a) * 7.2, 2.2, 80 + Math.sin(a) * 7.2], 5, 1.0)); kit.box(latG, [0.9, 0.7, 0.9], 0xd9b04c, [Math.cos(a) * 8.1, 2.2, 80 + Math.sin(a) * 8.1], { metalness: 0.5, roughness: 0.35 }); }
  addF('latona', 80, latJets);
  // parterres with hedge embroidery
  const partG = gg(70);
  {
    const lawn = [], hedge = [], cone = [], r = rng(4);
    for (const sx of [-1, 1]) for (const [cx, cz, w, d] of [[44, 78, 34, 46], [44, 128, 34, 40], [120, 36, 70, 40], [190, 36, 60, 40], [120, 84, 70, 40]]) {
      if (sx < 0 && cx === 120 && cz === 36) continue;
      const x = sx * cx;
      lawn.push({ p: [x, 0.15, cz], s: [w, 0.3, d] });
      hedge.push({ p: [x, 0.5, cz - d / 2], s: [w, 1, 0.8] }, { p: [x, 0.5, cz + d / 2], s: [w, 1, 0.8] }, { p: [x - w / 2, 0.5, cz], s: [0.8, 1, d] }, { p: [x + w / 2, 0.5, cz], s: [0.8, 1, d] });
      for (let k = 0; k < 10; k++) hedge.push({ p: [x + (r() - 0.5) * (w - 8), 0.45, cz + (r() - 0.5) * (d - 8)], s: [2 + r() * 6, 0.9, 0.7], r: r() * 3 });
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cone.push({ p: [x + dx * (w / 2 - 1.5), 2.2, cz + dz * (d / 2 - 1.5)], s: [1.3, 4.4, 1.3] });
    }
    instBoxes(partG, lawnM, lawn); instBoxes(partG, hedgeM, hedge); instBoxes(partG, hedgeM, cone, true, new THREE.ConeGeometry(0.5, 1, 8));
  }
  // tapis vert + statues
  const tapisG = gg(150);
  kit.plane(tapisG, [26, 100], 0x8cc46a, [0, 0.06, 148]);
  for (let z = 104; z <= 194; z += 11) for (const sx of [-1, 1]) { kit.box(tapisG, [1.4, 1.6, 1.4], 0xeadfc6, [sx * 17, 0, z]); kit.box(tapisG, [0.7, 2.2, 0.7], 0xf4f1ea, [sx * 17, 1.6, z]); const h = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), whiteM); h.position.set(sx * 17, 4.1, z); tapisG.add(h); }
  // bosquets
  const bosG = gg(170);
  {
    const r = rng(8), tr = [], cr = [];
    for (const sx of [-1, 1]) for (let x = 30; x < 170; x += 5) for (let z = 102; z < 250; z += 5) {
      if (Math.abs(x - 95) < 4 || Math.abs(z - 175) < 4) continue;
      if (r() < 0.12) continue;
      const X = sx * x + (r() - 0.5) * 2, Z = z + (r() - 0.5) * 2, s = 2.2 + r() * 1.4;
      tr.push({ p: [X, 1.2, Z], s: [0.5, 2.4, 0.5] }); cr.push({ p: [X, 2.4 + s * 1.1, Z], s: [s * 1.3, s * 1.6, s * 1.3] });
    }
    instBoxes(bosG, M(0x8a6a4a), tr); instBoxes(bosG, M(0x5e9a4c), cr, true, new THREE.IcosahedronGeometry(1, 0));
  }
  // Apollo basin + chariot + Grand Canal
  const apoG = gg(215);
  basin(apoG, kit, [0, 0, 215], 18, { sx: 1.5 });
  {
    const c = new THREE.Group(); c.position.set(0, 0.9, 215); apoG.add(c);
    for (let k = 0; k < 4; k++) { kit.box(c, [1.1, 1.6, 3.2], 0xe0b445, [-2.4 + k * 1.6, 0, 4], { metalness: 0.5, roughness: 0.35 }); kit.box(c, [0.9, 1.4, 1.0], 0xe0b445, [-2.4 + k * 1.6, 1.4, 5.8], { metalness: 0.5, roughness: 0.35 }); }
    kit.box(c, [4.4, 2.2, 3.2], 0xe0b445, [0, 0, -0.5], { metalness: 0.5, roughness: 0.35 });
    kit.box(c, [1, 2.6, 1], 0xe0b445, [0, 2.2, -0.5], { metalness: 0.5, roughness: 0.35 });
  }
  const apoJets = [makeJet(apoG, [0, 0.9, 211], 26, 2.6)];
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; apoJets.push(makeJet(apoG, [Math.cos(a) * 20, 0.9, 215 + Math.sin(a) * 13], 10, 1.4)); }
  addF('apollo', 215, apoJets);
  const canalG = gg(260);
  kit.box(canalG, [64, 0.6, 700], 0xeadfc6, [0, -0.5, 600]);
  const canalW = kit.plane(canalG, [60, 700], P.water, [0, 0.12, 600]); canalW.material = kit.mat(0x6fb3d2, { roughness: 0.25, metalness: 0.1 });
  for (const sx of [-1, 1]) for (let z = 255; z < 950; z += 12) kit.tree(canalG, [sx * 40, 0, z], 2.4);
  const gondolas = [];
  for (let n = 0; n < 5; n++) { const g = new THREE.Group(); canalG.add(g); kit.box(g, [2.2, 0.8, 9], [0x2b3f93, 0xd9b04c, 0x7a2a2a][n % 3], [0, 0, 0]); kit.box(g, [1.6, 1.4, 2.6], 0xf4f1ea, [0, 0.8, 0]); gondolas.push({ g, x: [-14, 10, -4, 18, -20][n], z0: 280 + n * 120, v: [4, -3, 5, -4, 3][n] }); }
  on(t => gondolas.forEach(b => { b.g.position.set(b.x, 0.2, 270 + (((b.z0 - 270 + b.v * t) % 600) + 600) % 600); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // ---- water avenue on the north side: twin rows of small fountains ----
  const AX = -85, allee = new THREE.Group(); scene.add(allee); gardenGroups.push({ g: allee, z: 40 });
  kit.plane(allee, [6, 100], 0xe9dfc8, [AX, 0.03, 60]);
  kit.plane(allee, [6, 100], 0x8cc46a, [AX - 6.5, 0.04, 60]); kit.plane(allee, [6, 100], 0x8cc46a, [AX + 6.5, 0.04, 60]);
  const alJets = [];
  for (let k = 0; k < 15; k++) for (const sx of [-1, 1]) {
    const z = 24 + k * 5.5, x = AX + sx * 3.5;
    basin(allee, kit, [x, 0, z], 1.4, { rim: 0xeadfc6 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.4, 8), bronzeM); ped.position.set(x, 1.3, z); ped.castShadow = true; allee.add(ped);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.4, 0.4, 12), goldM); bowl.position.set(x, 2.1, z); allee.add(bowl);
    const j = makeJet(allee, [x, 2.2, z], 3.2, 0.8); j.z = z; j.x = x; alJets.push(j);
  }
  for (const sx of [-1, 1]) for (let z = 24; z <= 104; z += 5.5) kit.box(allee, [1.2, 1.4, 4.2], 0x3f7a3a, [AX + sx * 8.5, 0, z]);
  allJets.push(...alJets);

  // ---- extra jets (the king keeps adding fountains) ----
  const extraG = new THREE.Group(); scene.add(extraG);
  const extraJets = [];
  {
    const r = rng(1600);
    const spots = [];
    for (const sx of [-1, 1]) for (let x = 64; x <= 210; x += 11) for (let z = 20; z <= 100; z += 11) spots.push([sx * x, z]);
    for (const sx of [-1, 1]) for (let x = 36; x <= 160; x += 18) for (let z = 108; z <= 240; z += 18) spots.push([sx * x, z]);
    spots.filter(([x, z]) => !(x < -60 && x > -110 && z < 110)).forEach(([x, z]) => {
      const X = x + (r() - 0.5) * 4, Z = z + (r() - 0.5) * 4;
      const d = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.5, 12), stoneM); d.position.set(X, 0.25, Z); extraG.add(d);
      const j = makeJet(extraG, [X, 0.5, Z], 6 + r() * 5, 1.4); j.disc = d; j.rank = r(); extraJets.push(j);
    });
  }
  allJets.push(...extraJets);
  const lbl1600 = liveLabel(scene, [0, 62, 95], 14, { maxChars: 10 }); lbl1600.visible = false;

  // ---- people: king, courtiers, fountain keepers ----
  const king = figure(scene, kit, [-4, 0, 14], { coat: 0x2b3f93, wig: 0x3b2516, scale: 1.25, hat: true, gold: true });
  const coats = [0x8a4b6c, 0xb5523b, 0x3f6e8c, 0xd0a05a, 0x6a8a4a, 0x9b7fd1, 0xe8e0d0];
  const courtiers = [];
  { const r = rng(33);
    for (let n = 0; n < 34; n++) { const p = figure(scene, kit, [0, 0, 0], { coat: coats[n % coats.length], wig: [0x5a3d26, 0xe8e0cc, 0x2a1d12][n % 3] });
      courtiers.push({ p, x0: -40 + r() * 80, z0: 3 + r() * 7, v: (r() - 0.5) * 2.4, ph: r() * 6 }); } }
  const followers = [];
  for (let n = 0; n < 6; n++) followers.push(figure(scene, kit, [0, 0, 0], { coat: coats[(n + 2) % coats.length], wig: 0xe8e0cc }));
  const keepers = [], whistles = [];
  for (const z of [32, 46, 62, 78, 94]) { const k = figure(scene, kit, [AX - 5.4, 0, z], { coat: 0x4c6b4a, wig: 0x6b4a32, hat: true }); keepers.push(k);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), goldM); w.rotation.z = Math.PI / 2; w.position.set(0.32, 1.62, 0); k.add(w); whistles.push(w); }
  const sadC = figure(scene, kit, [35, 0, 22], { coat: 0xb5523b, wig: 0xe8e0cc }); sadC.rotation.y = -2.2;
  const kingBubble = kit.bubble(scene, 'Fountains!', [0, 0, 0], 1.6);
  const dryBubble = kit.bubble(scene, 'Dry?!', [0, 0, 0], 1.6);
  const tweets = keepers.map(k => kit.bubble(scene, 'TWEET!', [k.position.x, 2.6, k.position.z], 1.3));
  const gusQ = kit.bubble(scene, '…?', [0, 0, 0], 0.9);
  [kingBubble, dryBubble, gusQ, ...tweets].forEach(b => (b.visible = false));

  // ======================= RESERVOIR ZONE (ponds, ditches, pump, reservoir) =======================
  const RZ = new THREE.Group(); scene.add(RZ);
  const RX = -250, RZz = -60;
  for (const [w, d, x, z] of [[54, 2, RX, RZz - 20], [54, 2, RX, RZz + 20], [2, 40, RX - 27, RZz], [2, 40, RX + 27, RZz]]) kit.box(RZ, [w, 9, d], 0xdcc9a4, [x, 0, z]);
  const resWater = kit.box(RZ, [52, 1, 38], 0, [RX, 0, RZz], { material: M(0x6fb3d2, { roughness: 0.25 }) });
  const pondW = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 40), M(0x6fb3d2, { roughness: 0.25 })); pondW.position.set(-420, 0.1, 40); RZ.add(pondW);
  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 0.15, 40), M(0x8b7a5c)); pondRim.scale.set(1, 1, 0.7); pondRim.position.set(-420, 0.02, 40); RZ.add(pondRim);
  const ditches = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI * (1.05 + k * 0.14), len = 130;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 6).translate(0.5, 0, 0), M(0x5aa6cc, { emissive: 0x2a6a8a, emissiveIntensity: 0.4 }));
    const sx = -420 + Math.cos(a) * 44, sz = 40 - Math.sin(a) * 30;
    m.position.set(sx + Math.cos(a) * len, 0.2, sz - Math.sin(a) * len);
    m.rotation.y = Math.atan2(-(sz - m.position.z), sx - m.position.x);       // local +x points to the pond
    m.userData.len = len; RZ.add(m); ditches.push(m);
  }
  { const F = []; for (let x = -720; x < -300; x += 40) for (let z = -260; z < 260; z += 40) { if (Math.hypot(x + 420, z - 40) < 70) continue; F.push({ p: [x + 20, 0.02, z + 20], s: [38, 0.06, 38] }); }
    instBoxes(RZ, M(0xc9cf86), F.filter((_, i) => i % 3 === 0), false); instBoxes(RZ, M(0xb9d48e), F.filter((_, i) => i % 3 === 1), false); instBoxes(RZ, M(0xd8c98a), F.filter((_, i) => i % 3 === 2), false); }
  const pumpH = new THREE.Group(); pumpH.position.set(-330, 0, -40); RZ.add(pumpH);
  kit.box(pumpH, [12, 7, 10], 0xeadbc0, [0, 0, 0]); kit.box(pumpH, [13, 1.5, 11], 0x6b7684, [0, 7, 0]);
  const beam = kit.box(pumpH, [14, 0.8, 0.8], 0x6b4a32, [0, 10, 0], { center: true }); kit.box(pumpH, [0.8, 2.4, 0.8], 0x6b4a32, [0, 8.5, 0]);
  kit.rod(RZ, [-324, 9.5, -40], [RX - 27, 9.5, RZz], 0.6, 0x3e4247);
  kit.rod(RZ, [-336, 1, -40], [-400, 1, 18], 0.6, 0x3e4247);
  const horse = new THREE.Group(); pumpH.add(horse); kit.box(horse, [2.4, 1.2, 0.8], 0x6b4a32, [0, 1.1, 0]); kit.box(horse, [0.6, 1.0, 0.6], 0x6b4a32, [1.4, 1.8, 0]);
  for (const [dx, dz] of [[0.9, 0.25], [-0.9, 0.25], [0.9, -0.25], [-0.9, -0.25]]) kit.box(horse, [0.2, 1.1, 0.2], 0x5a3a22, [dx, 0, dz]);
  const cloud = new THREE.Group(); cloud.position.set(-440, 80, 0); RZ.add(cloud);
  { const r = rng(3); for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + r() * 6, 1), M(0x9aa3ad)); m.position.set((r() - 0.5) * 70, (r() - 0.5) * 8, (r() - 0.5) * 40); cloud.add(m); } }
  const rainN = 260, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 3, 0.15), M(0xbfd8ea), rainN); RZ.add(rain);
  const rainSeed = Array.from({ length: rainN }, (_, i) => { const r = rng(100 + i); return [(r() - 0.5) * 80, r(), (r() - 0.5) * 50]; });
  const lblRes = kit.label(scene, 'RESERVOIR', [RX, 30, RZz], 11); lblRes.visible = false;

  // ======================= MARLY (the Seine, 14 wheels, pumps up the hill, aqueduct) =======================
  const MX = 1500, mar = new THREE.Group(); mar.position.set(MX, 0, 0); scene.add(mar);
  const yS = z => clamp((30 - z) / 310) * 110;                  // hillside height (schematic; real lift 162 m)
  const L_ = Math.hypot(310, 110), slopeA = Math.atan2(110, 310);
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(900, L_), M(0x9cc77a)); slope.rotation.x = -Math.PI / 2 + slopeA; slope.position.set(0, 55, 30 - 155); slope.receiveShadow = true; mar.add(slope);
  kit.plane(mar, [900, 500], 0x9cc77a, [0, 110, -530]);
  kit.plane(mar, [900, 15], 0xd6cdb8, [0, 0.05, 36]);
  kit.water(mar, [900, 120], [0, -1.5, 102]);
  kit.plane(mar, [900, 400], 0xa9cf86, [0, -0.2, 360]);
  kit.box(mar, [900, 2, 1], 0xcdbf9f, [0, -2, 42.5]);
  const foamN = 120, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 0.05, 0.4), M(0xe8f4fa), foamN); mar.add(foam);
  const foamSeed = Array.from({ length: foamN }, (_, i) => { const r = rng(500 + i); return [r() * 900, 46 + r() * 110, 0.6 + r() * 0.8]; });
  const wheels = [], levers = [];
  const WZ = 52, wx = k => -91 + k * 14;
  for (let k = 0; k < 14; k++) {
    const w = waterwheel(mar, kit, [wx(k), 4.2, WZ], 5.8, 2.6); wheels.push(w);
    const lev = new THREE.Group(); lev.position.set(wx(k), 15.5, WZ); mar.add(lev); kit.box(lev, [1, 0.8, 10], 0x6b4a32, [0, 0, 0], { center: true }); levers.push(lev);
    kit.box(mar, [0.9, 0.9, 0.9], 0x3e4247, [wx(k), 14.6, WZ]);
  }
  for (let k = 0; k <= 14; k++) for (const z of [WZ - 3, WZ + 3]) kit.box(mar, [1, 15, 1], 0x7a5638, [-98 + k * 14, -2, z]);
  for (const z of [WZ - 3, WZ + 3]) kit.box(mar, [198, 1, 1.2], 0x7a5638, [0, 13, z]);
  kit.box(mar, [198, 0.6, 2.4], 0x8a6240, [0, 13.6, WZ]);
  kit.box(mar, [26, 1, 20], 0xd6cdb8, [-118, -1, 52]);
  const house = new THREE.Group(); house.position.set(-114, 0, 52); mar.add(house);
  kit.box(house, [8, 9.6, 8], 0xf0e4cc, [0, 0, 0]);
  { const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3.2, 4), kit.mat(0x9b5a3c)); roof.rotation.y = Math.PI / 4; roof.position.y = 11.2; roof.castShadow = true; house.add(roof); }
  for (let f = 0; f < 3; f++) for (const dx of [-2, 2]) kit.box(house, [1.3, 1.6, 0.2], 0x4b6178, [dx, 1.3 + f * 3.1, 4.05]);
  { const r = rng(55), A = [], R = []; for (let x = -420; x < 420; x += 16) { if (x > -135 && x < 110) continue; const h = 6 + r() * 5; A.push({ p: [x, h / 2, 22], s: [11, h, 9] }); R.push({ p: [x, h + 1.4, 22], s: [11.4, 2.8, 6] }); }
    instBoxes(mar, M(0xf0e4cc), A); instBoxes(mar, M(0x9b5a3c), R); }
  const barges = [];
  for (let n = 0; n < 5; n++) { const g = new THREE.Group(); mar.add(g); kit.box(g, [16, 1.8, 5], 0x6b4a32, [0, -1.8, 0]); kit.box(g, [6, 2, 4], 0xd8c9a0, [-3, 0, 0]); barges.push({ g, z: [80, 120, 140, 95, 130][n], v: [4, -5, 3, -4, 5][n], x0: n * 180 }); }
  const basins = [];
  for (const [z, w] of [[-90, 40], [-185, 40]]) {
    const y = yS(z), g = new THREE.Group(); g.position.set(0, y, z); mar.add(g);
    kit.box(g, [w, 3.5, 2], 0xdcc9a4, [0, -1, -7]); kit.box(g, [w, 3.5, 2], 0xdcc9a4, [0, -1, 7]); kit.box(g, [2, 3.5, 16], 0xdcc9a4, [-w / 2, -1, 0]); kit.box(g, [2, 3.5, 16], 0xdcc9a4, [w / 2, -1, 0]);
    const wtr = kit.box(g, [w - 2, 1, 12], 0, [0, -1, 0], { material: M(0x6fb3d2, { roughness: 0.25 }) });
    kit.box(g, [12, 8, 8], 0xeadbc0, [w / 2 + 10, -1, 0]); kit.box(g, [13, 1.2, 9], 0x6b7684, [w / 2 + 10, 7, 0]);
    basins.push({ g, wtr, z });
  }
  const stages = [[40, -90], [-90, -185], [-185, -282]];
  const pipeMat = M(0x3e4247, { metalness: 0.5, roughness: 0.5 }), rodMat = M(0x7a5638);
  const chains = [], pulses = [];
  const pulseGeo = new THREE.SphereGeometry(0.75, 10, 8), pulseMat = M(0x8fd0f0, { emissive: 0x4fb0e0, emissiveIntensity: 0.6 });
  stages.forEach(([za, zb], si) => {
    for (const x of [-12, -4, 4, 12]) {
      const A = V3(x, yS(za) + 1.2, za), B = V3(x, yS(zb) + 1.2, zb);
      kit.rod(mar, A.toArray(), B.toArray(), 0.45, 0, { material: pipeMat });
      for (let p = 0; p < 4; p++) { const s = new THREE.Mesh(pulseGeo, pulseMat); mar.add(s); pulses.push({ s, A, B, ph: p / 4 + x * 0.01, si }); }
    }
    for (const x of [-22, 22]) {
      const segs = [], n = Math.floor(V3(0, yS(za), za).distanceTo(V3(0, yS(zb), zb)) / 7);
      for (let k = 0; k < n; k++) {
        const a = V3(x, lerp(yS(za), yS(zb), (k + 0.1) / n) + 2.4, lerp(za, zb, (k + 0.1) / n)), b = V3(x, lerp(yS(za), yS(zb), (k + 0.9) / n) + 2.4, lerp(za, zb, (k + 0.9) / n));
        const m = kit.rod(mar, a.toArray(), b.toArray(), 0.35, 0, { material: rodMat }); m.userData.base = m.position.clone(); segs.push(m);
        kit.box(mar, [0.5, 2.4, 0.5], 0x6b4a32, [x, lerp(yS(za), yS(zb), k / n), lerp(za, zb, k / n)]);
        kit.box(mar, [3, 0.5, 0.5], 0x6b4a32, [x, lerp(yS(za), yS(zb), k / n) + 2.2, lerp(za, zb, k / n)]);
      }
      chains.push({ segs, dir: V3(0, yS(zb) - yS(za), zb - za).normalize(), si });
    }
  });
  { const r = rng(77), tr = [], cr = []; for (let n = 0; n < 420; n++) { const x = (r() - 0.5) * 820, z = 30 - r() * 330; if (Math.abs(x) < 40 || (Math.abs(x - 120) < 30 && z < -250) || z > 15) continue; const y = yS(z), s = 2 + r() * 1.6; tr.push({ p: [x, y + 1.2, z], s: [0.5, 2.4, 0.5] }); cr.push({ p: [x, y + 2.4 + s, z], s: [s * 1.3, s * 1.6, s * 1.3] }); }
    instBoxes(mar, M(0x8a6a4a), tr); instBoxes(mar, M(0x5e9a4c), cr, true, new THREE.IcosahedronGeometry(1, 0)); }
  const TOPY = 110, AQZ = -300, AQH = 20;
  kit.box(mar, [12, 26, 12], 0xeadbc0, [0, TOPY, -288]); kit.box(mar, [13, 1.5, 13], 0xdcc9a4, [0, TOPY + 26, -288]);
  const arches = [], archGeo = new THREE.TorusGeometry(3.4, 0.9, 6, 12, Math.PI), stoneA = M(0xeadbc0);
  const AQX0 = -150, span = 300 / 36;
  for (let k = 0; k < 36; k++) {
    const g = new THREE.Group(); g.position.set(AQX0 + (k + 0.5) * span, TOPY, AQZ); mar.add(g);
    kit.box(g, [1.9, AQH - 4, 3.4], 0xeadbc0, [-span / 2 + 0.95, 0, 0]);
    const a = new THREE.Mesh(archGeo, stoneA); a.position.set(0, AQH - 7.6, 0); a.scale.set(1.12, 1.6, 1.9); a.castShadow = true; g.add(a);
    kit.box(g, [span, 4, 3.4], 0xeadbc0, [0, AQH - 4, 0]);
    kit.box(g, [span, 0.6, 1.6], 0x6fb3d2, [0, AQH + 0.05, 0], { roughness: 0.25, emissive: 0x2a6a8a, emissiveIntensity: 0.3 });
    arches.push(g);
  }
  const aqFlow = [];
  for (let k = 0; k < 30; k++) aqFlow.push(kit.box(mar, [2.5, 0.3, 1.2], 0xe8f4fa, [0, TOPY + AQH + 0.4, AQZ]));
  const DX = -135;
  const dim = kit.rod(mar, [DX, -1.5, 30], [DX, TOPY + AQH, 30], 0.6, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimTop = kit.box(mar, [10, 0.8, 0.8], 0xff6b3d, [DX, TOPY + AQH, 30], { center: true }), dimBot = kit.box(mar, [10, 0.8, 0.8], 0xff6b3d, [DX, -1.5, 30], { center: true });
  const dimTopLine = kit.rod(mar, [DX, TOPY + AQH, 30], [-40, TOPY + AQH, AQZ], 0.25, 0xff6b3d);
  const lbl162 = kit.label(mar, '162 m', [DX - 18, 95, 30], 22); lbl162.visible = false;
  const lblWheels = liveLabel(mar, [0, 24, WZ], 6, { maxChars: 9 }); lblWheels.visible = false;
  const lblPumps = kit.label(mar, '≈ 250 PUMPS', [0, yS(-150) + 14, -150], 10); lblPumps.visible = false;
  const lblArches = liveLabel(mar, [0, TOPY + AQH + 10, AQZ], 9, { maxChars: 10 }); lblArches.visible = false;
  const clank = kit.bubble(mar, 'CLANK!', [-10, 13, WZ + 4], 2.4), squeak = kit.bubble(mar, 'SQUEAK!', [12, 17, WZ + 4], 2.4), roar = kit.bubble(mar, 'BANG!', [-24, 17, WZ + 4], 2.2);
  [clank, squeak, roar].forEach(b => (b.visible = false));

  // ======================= HALL OF MIRRORS (separate set, along x) =======================
  const HX = -1500, hall = new THREE.Group(); hall.position.set(HX, 0, 0); scene.add(hall);
  const HL = 73, HW = 10.5, HH = 13;
  const floor = [], floor2 = [];
  for (let x = -HL / 2; x < HL / 2; x += 1.5) for (let z = -HW / 2; z < HW / 2; z += 1.5) ((Math.round(x / 1.5) + Math.round(z / 1.5)) % 2 ? floor : floor2).push({ p: [x + 0.75, 0.05, z + 0.75], s: [1.48, 0.1, 1.48] });
  instBoxes(hall, M(0xa8743f), floor, false); instBoxes(hall, M(0x8a5a2e), floor2, false);
  const wallM = M(0xf0e2c4), marbleM = M(0x9b4a3c, { roughness: 0.4 }), giltM = M(0xe0b445, { metalness: 0.6, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.3 });
  kit.box(hall, [HL, 0.4, HW + 1], 0, [0, HH - 1.2, 0], { material: M(0xe8c87a, { emissive: 0x6a5020, emissiveIntensity: 0.45 }) });
  for (let k = 0; k < 9; k++) kit.box(hall, [5, 0.2, 6], 0, [-HL / 2 + (k + 0.5) * HL / 9, HH - 1.35, 0], { material: M(0x8fb0d0, { emissive: 0x405870, emissiveIntensity: 0.4 }) });
  for (const sz of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(HL, HH - 2, 0.4), wallM); w.position.set(0, (HH - 2) / 2, sz * (HW / 2 + 0.2)); hall.add(w); kit.box(hall, [HL, 0.8, 1.0], 0xe0b445, [0, HH - 2.8, sz * (HW / 2 - 0.2)], { metalness: 0.6, roughness: 0.3 }); }
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, HH, HW), wallM); w.position.set(sx * HL / 2, HH / 2, 0); hall.add(w); }
  const panes = [], paneM = M(0xeef6fc, { metalness: 0.2, roughness: 0.1, emissive: 0xa8c4dc, emissiveIntensity: 0.7 });
  const winM = M(0xcfe8f8, { emissive: 0xbfe0f8, emissiveIntensity: 0.9 });
  const archX = k => -HL / 2 + (k + 0.5) * (HL / 17);
  for (let k = 0; k < 17; k++) {
    const x = archX(k);
    kit.box(hall, [2.8, 7.6, 0.2], 0, [x, 0.8, HW / 2 - 0.05], { material: winM });
    for (let c = 0; c < 3; c++) for (let rr = 0; rr < 7; rr++) { const m = kit.box(hall, [0.9, 1.05, 0.12], 0, [x + (c - 1) * 0.95, 0.9 + rr * 1.1, -HW / 2 + 0.08], { material: paneM }); m.userData.k = k * 21 + c * 7 + rr; panes.push(m); }
    kit.box(hall, [3.2, 0.3, 0.3], 0xe0b445, [x, 8.65, -HW / 2 + 0.15], { metalness: 0.6, roughness: 0.3 });
    if (k < 16) for (const sz of [-1, 1]) { const xp = x + HL / 34; kit.box(hall, [1.0, 9.2, 0.4], 0, [xp, 0, sz * (HW / 2 - 0.1)], { material: marbleM }); kit.box(hall, [1.2, 0.7, 0.5], 0, [xp, 9.2, sz * (HW / 2 - 0.1)], { material: giltM }); }
  }
  const chand = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); g.position.set(-HL / 2 + (k + 0.5) * HL / 8, HH - 2.2, 0); hall.add(g);
    kit.rod(g, [0, 0, 0], [0, -2.6, 0], 0.04, 0x8a7a50);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 20), giltM); ring.rotation.x = Math.PI / 2; ring.position.y = -2.8; g.add(ring);
    for (let c = 0; c < 10; c++) { const a = c / 10 * Math.PI * 2; const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), M(0xfff2c0, { emissive: 0xffd27a, emissiveIntensity: 1.2 })); s.position.set(Math.cos(a) * 0.9, -2.6, Math.sin(a) * 0.9); g.add(s); }
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 8), M(0xf4ecd0, { emissive: 0xfff0c0, emissiveIntensity: 0.6 })); body.position.y = -3.3; body.rotation.x = Math.PI; g.add(body);
    chand.push(g);
  }
  for (let k = 0; k < 16; k++) { const x = archX(k) + HL / 34; for (const sz of [-1, 1]) { kit.box(hall, [0.6, 1.2, 0.6], 0, [x, 0, sz * (HW / 2 - 1.0)], { material: giltM }); kit.box(hall, [0.3, 1.0, 0.3], 0, [x, 1.2, sz * (HW / 2 - 1.0)], { material: giltM }); } }
  const hallPeople = [];
  for (let n = 0; n < 14; n++) hallPeople.push({ p: figure(hall, kit, [0, 0, 0], { coat: coats[n % coats.length], wig: [0x5a3d26, 0xe8e0cc][n % 2] }), x0: -30 + n * 4.7, z: n % 2 ? 2.2 : -1.5, v: (n % 3 ? 1 : -1) * (0.9 + (n % 4) * 0.2) });
  hall.traverse(o => { if (o.isMesh || o.isInstancedMesh) { o.castShadow = false; o.receiveShadow = false; } });
  const lbl357 = liveLabel(hall, [0, 9.6, -3.2], 1.5, { maxChars: 11 }); lbl357.visible = false;

  // ======================= fountain levels + spray =======================
  const spray = makeSpray(scene, [...pools.flatMap(f => f.jets), ...latJets, ...apoJets, ...alJets], 6);
  const kingZ = t => 20 + Math.max(0, t - T0(13)) * 3.2;
  const gusJet = alJets.find(j => j.x > AX && Math.abs(j.z - 40.5) < 1);
  const KEEPER_GUS = keepers[0];
  const flick = (t, ph) => 0.7 + 0.3 * Math.sin(t * 31 + ph * 7) * Math.sin(t * 13 + ph);
  function mainLevel(z, t, ph) {
    if (t < T0(1)) return 0;
    if (t < T0(2)) return prog(t, T0(1) + 0.4 + (z / 260) * 2.6, 0.5);
    if (t < T0(4)) return (1 - prog(t, T0(2) + 0.1, 2.0)) * flick(t, ph);
    if (t < T0(5)) return 0;
    if (t < T0(6)) return prog(t, T0(5), 0.4) * (t > T1(5) - 1.7 ? (1 - prog(t, T1(5) - 1.7, 1.5)) * flick(t, ph) : 1);
    if (t < T0(18)) return 0;
    if (t < T0(19)) return prog(t, T0(18) + 0.5 + (z / 260) * 3.4, 0.45, ease.out);
    return 1;
  }
  on(t => {
    fountains.forEach(f => f.jets.forEach(j => setJet(j, mainLevel(f.z, t, j.ph), t)));
    extraJets.forEach(j => {
      let L = 0;
      if (t >= T0(5) && t < T0(6)) L = prog(t, T0(5) + 0.3 + j.rank * 3.4, 0.35) * (t > T1(5) - 1.7 ? (1 - prog(t, T1(5) - 1.7, 1.5)) * flick(t, j.ph) : 1);
      else if (t >= T0(18)) L = mainLevel(j.g.position.z, t, j.ph);
      setJet(j, L, t);
      j.disc.visible = (t >= T0(5) + 0.3 + j.rank * 3.4 && t < T0(6)) || t >= T0(18);
    });
    const kz = kingZ(t);
    alJets.forEach(j => {
      let L = mainLevel(j.z, t, j.ph);
      if (t >= T0(13) && t < T0(16)) { const d = j.z - kz; L = prog(-d, -9, 2.5) * (1 - prog(-d, 3, 1.2)); }
      if (j === gusJet && t >= T0(15) && t < T0(16)) L = 1 - prog(t, T0(15) + 2.5, 0.5, ease.in);
      setJet(j, L, t);
    });
    spray(t);
    lbl1600.visible = t >= T0(5) + 0.3 && t < T0(6);
    if (lbl1600.visible) { const n = Math.round(1600 * prog(t, T0(5) + 0.3, 3.6, ease.linear)); lbl1600.userData.set(`${n.toLocaleString('en-US')} JETS`); kit.popScale(lbl1600, 1); }
  });

  // ======================= timeline =======================
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); };
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const inMarly = t => t >= T0(6) && t < T0(13);
  const tmp = new THREE.Object3D();
  on(t => {
    if (inMarly(t)) focusSun(MX, -100);
    else if (t >= T0(4) && t < T0(5)) focusSun(-330, 0);
    else if (t >= T0(16) && t < T0(18)) focusSun(HX, 0);
    else focusSun(0, 90);
    scene.fog.far = inMarly(t) ? 1500 : 900;
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    gardenGroups.forEach(({ g, z }) => { const k = t < T0(1) ? 0 : prog(t, T0(1) + 0.1 + (z / 260) * 2.6, 0.6, ease.back); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });

    courtiers.forEach((c, n) => {
      const x = c.x0 + Math.sin(t * 0.4 + c.ph) * 10 + c.v * t, z = c.z0 + Math.cos(t * 0.3 + c.ph) * 3;
      c.p.position.set(((x + 60) % 120 + 120) % 120 - 60, 0, z); c.p.rotation.y = Math.atan2(-Math.cos(t * 0.4 + c.ph) * 4, Math.cos(t * 0.4 + c.ph) * 4 + c.v) || 0; c.p.userData.walk(t + n, true);
      c.p.visible = t < T0(4) || (t >= T0(18) && t < T0(19) + 1.5);
    });
    if (t < T0(13)) { king.position.set(-4, 0, 14); king.rotation.y = -Math.PI / 2 + Math.sin(t * 1.4) * 0.5; king.userData.walk(t, false); king.visible = t < T0(4); }
    else if (t < T0(16)) { king.visible = true; king.position.set(AX, 0, kingZ(t)); king.rotation.y = -Math.PI / 2; king.userData.walk(t, true); }
    else { king.visible = t >= T0(18) && t < T0(19); king.position.set(0, 0, 10 + prog(t, T0(18), 4) * 4); king.rotation.y = -Math.PI / 2; king.userData.walk(t, t < T0(18) + 4); }
    followers.forEach((f, n) => { f.visible = t >= T0(13) && t < T0(16); f.position.set(AX + (n % 2 ? 1.3 : -1.3), 0, kingZ(t) - 2.5 - Math.floor(n / 2) * 2); f.rotation.y = -Math.PI / 2; f.userData.walk(t + n, true); });
    kingBubble.position.set(-4, 3.2, 14); vis(kingBubble, t, 0.6, T0(1)); if (kingBubble.visible) pop(kingBubble, t, 0.6);
    dryBubble.position.set(35, 3.3, 22); sadC.visible = t < T0(4); vis(dryBubble, t, T0(3) + 0.3, T0(4)); if (dryBubble.visible) pop(dryBubble, t, T0(3) + 0.3);
    const kz = kingZ(t);
    keepers.forEach((k, n) => {
      k.visible = t >= T0(13) && t < T0(16); k.rotation.y = k.position.z > kz ? -0.6 : 0.6;
      const ahead = k.position.z - kz;
      let blow = t >= T0(13) && t < T0(15) && ahead > 2 && ahead < 14;
      if (k === KEEPER_GUS && t >= T0(15) + 2.2 && t < T0(16)) blow = true;
      if (t >= T0(15) && k !== KEEPER_GUS) blow = false;
      tweets[n].visible = blow; if (blow) kit.popScale(tweets[n], 0.85 + 0.15 * Math.abs(Math.sin(t * 14)));
    });

    // reservoir zone (S4)
    const s4 = t >= T0(4) - 0.1 && t < T0(5) + 0.2;
    cloud.visible = s4; rain.visible = s4;
    if (s4) { rainSeed.forEach(([x, ph, z], i) => { const y = 72 - (((t * 1.6 + ph) % 1) * 72); tmp.position.set(-430 + x, y, 20 + z); tmp.updateMatrix(); rain.setMatrixAt(i, tmp.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    ditches.forEach((m, k) => { const g = t < T0(4) ? 0 : prog(t, T0(4) + 0.6 + k * 0.15, 1.2, ease.out); m.scale.x = Math.max(0.01, g * m.userData.len); m.visible = g > 0.01; });
    const pf = t < T0(4) ? 0.25 : 0.25 + 0.75 * prog(t, T0(4) + 0.8, 1.6, ease.out); pondW.scale.set(44 * pf, 1, 30 * pf);
    beam.rotation.z = Math.sin(t * 5) * 0.25; horse.position.set(Math.cos(t * 1.5) * 9, 0, Math.sin(t * 1.5) * 9); horse.rotation.y = -t * 1.5;
    const lvl = t < T0(4) ? 0.1 : t < T0(5) ? 0.1 + 0.85 * prog(t, T0(4) + 2.0, 2.2) : 0.95 * (1 - prog(t, T0(5) + 1, 4));
    resWater.scale.y = Math.max(0.05, lvl * 8.6);
    vis(lblRes, t, T0(4) + 2.6, T0(5)); if (lblRes.visible) pop(lblRes, t, T0(4) + 2.6);

    // Marly
    const wheelOn = k => (k === 0 ? T0(8) + 0.4 : T0(9) + 0.15 + (k - 1) * 0.24);
    wheels.forEach((w, k) => { const st = wheelOn(k); const spin = t < st ? 0 : (t - st) * 0.9 - 0.45 * (1 - Math.exp(-(t - st) * 2)); w.rot.rotation.z = -spin;
      const shake = t >= T0(12) && t < T0(13) ? Math.sin(t * 47 + k) * 0.12 : 0; w.g.position.y = 4.2 + shake; levers[k].rotation.x = t < st ? 0 : Math.sin((t - st) * 1.8 + k) * 0.22; levers[k].position.y = 15.5 + shake * 0.5; });
    const nOn = wheels.filter((_, k) => t >= wheelOn(k)).length;
    const pumpOn = t >= T0(8) + 0.4;
    chains.forEach((c, ci) => c.segs.forEach(m => { m.position.copy(m.userData.base).addScaledVector(c.dir, pumpOn ? Math.sin(t * 3.6 + ci) * 1.2 : 0); }));
    pulses.forEach(p => { const startS = T0(10) + p.si * 1.2; const show = t >= startS && inMarly(t); p.s.visible = show; if (show) { const u = ((t - startS) * 0.5 + p.ph) % 1; p.s.position.copy(p.A).lerp(p.B, u); } });
    basins.forEach((b, i) => { const k = t < T0(10) ? 0.15 : prog(t, T0(10) + 0.9 + i * 1.3, 1.2); b.wtr.scale.y = Math.max(0.1, k * 2.6); });
    foamSeed.forEach(([x0, z, sp], i) => { tmp.position.set(-450 + (((x0 + t * 9 * sp * (t > T0(8) ? 1.6 : 1)) % 900) + 900) % 900, -1.4, z); tmp.updateMatrix(); foam.setMatrixAt(i, tmp.matrix); }); foam.instanceMatrix.needsUpdate = true;
    barges.forEach(b => { b.g.position.set(-450 + (((b.x0 + b.v * t) % 900) + 900) % 900, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    const arcOn = k => T0(11) + 0.2 + k * (D(11) * 0.75 / 36);
    arches.forEach((g, k) => { const kk = t < T0(11) ? 1 : prog(t, arcOn(k), 0.4, ease.back); g.scale.set(1, Math.max(0.01, kk), 1); g.visible = kk > 0.01; });
    const nArch = t < T0(11) ? 36 : arches.filter((_, k) => t >= arcOn(k)).length;
    aqFlow.forEach((m, k) => { const u = ((t * 0.12 + k / 30) % 1); m.position.x = AQX0 + u * 300; m.visible = t >= T0(11) + 1.2 && u * 36 < nArch; });
    const dk = prog(t, T0(7) + 0.4, 1.4, ease.out), dimOn = t >= T0(7) && t < T0(8);
    kit.growRod(dim, dimOn ? dk : 0); dimTop.visible = dimBot.visible = dimOn && dk > 0.98; kit.growRod(dimTopLine, dimOn && dk > 0.98 ? 1 : 0);
    const a162 = at(/^162/) ?? T0(7) + 1.8;
    vis(lbl162, t, a162 - 0.1, T0(8)); if (lbl162.visible) pop(lbl162, t, a162 - 0.1);
    lblWheels.visible = t >= T0(9) + 0.6 && t < T0(10);
    if (lblWheels.visible) { lblWheels.userData.set(`× ${nOn}`); lblWheels.position.set(wx(Math.max(0, nOn - 1)), 20, WZ); kit.popScale(lblWheels, 1 + 0.12 * Math.max(0, 1 - ((t - wheelOn(nOn - 1)) / 0.2))); }
    const a250 = at(/^250/) ?? T0(10) + 0.6;
    vis(lblPumps, t, a250 - 0.1, a250 + 2.2); if (lblPumps.visible) pop(lblPumps, t, a250 - 0.1);
    lblArches.visible = t >= T0(11) + 0.3 && t < T0(12);
    if (lblArches.visible) { lblArches.userData.set(`${nArch} ARCHES`); lblArches.position.set(AQX0 + Math.max(1, nArch) * span - 20, TOPY + AQH + 14, AQZ); kit.popScale(lblArches, 1); }
    [[clank, 0.3], [squeak, 1.1], [roar, 2.0]].forEach(([b, d]) => { vis(b, t, T0(12) + d, T0(13)); if (b.visible) pop(b, t, T0(12) + d, 0.3); });

    // Hall of Mirrors (S16-S17)
    const hallOn = t >= T0(16) - 0.1 && t < T0(18);
    hall.visible = hallOn;
    const paneT = k => T0(16) + 0.2 + (k / 357) * (D(16) + D(17) * 0.65);
    let nPane = 0;
    panes.forEach(m => { const ta = paneT(m.userData.k); const k = t < ta ? 0 : prog(t, ta, 0.25, ease.back); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); if (t >= ta) nPane++; });
    chand.forEach((g, k) => { g.rotation.z = Math.sin(t * 1.3 + k) * 0.03; g.rotation.y = t * 0.2; });
    hallPeople.forEach(h => { const x = -32 + (((h.x0 + 32 + h.v * t) % 64) + 64) % 64; h.p.position.set(x, 0, h.z); h.p.rotation.y = h.v > 0 ? 0 : Math.PI; h.p.userData.walk(t + h.x0, true); });
    lbl357.visible = hallOn && t >= T0(17) + 0.2;
    if (lbl357.visible) { lbl357.userData.set(`${nPane} MIRRORS`); lbl357.position.set(lerp(-34, 16, clamp((t - T0(16)) / (T0(18) - T0(16)))) + 7, 7.4, -3.4); kit.popScale(lbl357, 1); }

    // Gus
    let gOn = false;
    if (t >= T0(2) && t < T0(4)) {
      gOn = true; const k = prog(t, T0(2), 1.0, ease.out);
      gus.position.set(lerp(40, 30, k), lerp(10, 0.9, k), lerp(44, 34.2, k)); gus.rotation.y = Math.PI * 0.75 + (k > 0.98 ? Math.sin(t * 3) * 0.3 : 0); gus.userData.flap(t, k < 0.98); gus.rotation.z = 0;
    } else if (t >= T0(15) && t < T0(16)) {
      gOn = true; const k = prog(t, T0(15), 1.1, ease.out), J = gusJet.g.position;
      gus.position.set(J.x + lerp(9, 0.85, k), lerp(9, 2.3, k), J.z + lerp(6, 0, k)); gus.rotation.y = Math.PI;
      const drink = t > T0(15) + 1.3 && t < T0(15) + 2.6; gus.rotation.z = drink ? -0.35 - 0.1 * Math.sin(t * 12) : 0; gus.userData.flap(t, k < 0.98);
      if (t > T0(15) + 3.0) gus.rotation.y = Math.PI + Math.sin(t * 6) * 0.3;
    } else if (t >= T0(20) - 0.5) {
      gOn = true; const k = prog(t, T0(20) - 0.5, 1.2, ease.out);
      gus.position.set(lerp(-14, 0, k), lerp(22, latTop + 3.05, k), 80 + lerp(16, 0, k)); gus.rotation.y = -Math.PI / 2 + 0.4 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98); gus.rotation.z = 0;
    }
    gus.visible = gOn;
    if (t >= T0(15) && t < T0(16)) { const J = gusJet.g.position; gusQ.position.set(J.x + 1.2, 4.3, J.z); }
    vis(gusQ, t, T0(15) + 3.0, T0(16)); if (gusQ.visible) pop(gusQ, t, T0(15) + 3.0);
  });

  // titles
  const title = kit.label(scene, 'VERSAILLES', [0, 92, 30], 30); title.visible = false;
  const sub = kit.label(scene, 'Fountains fed by the Seine', [0, 68, 30], 14); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0.6, latTop + 4.4, 80.3], 1.1); next.visible = false;
  on(t => {
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);
    vis(next, t, T0(20) + 0.8, 1e9); if (next.visible) pop(next, t, T0(20) + 0.8);
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  const MM = (x, y, z) => [MX + x, y, z], HH_ = (x, y, z) => [HX + x, y, z];
  const J = gusJet.g.position;
  dir.add({ t0: 0, from: { pos: [40, 2.4, 24], look: [14, 2.2, 8] }, to: { pos: [-15, 2.0, 21], look: [-4, 1.6, 13] }, ease: ease.linear, push: 0, drift: 0.4 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 110], radius: 230, radius2: 175, height: 115, height2: 72, a0: 0.55, a1: -0.15, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [50, 9, 58], look: [27, 1, 28] }, to: { pos: [34, 4, 41], look: [27, 1, 29] }, push: 0, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [-480, 26, 110], look: [-420, 2, 30] }, to: { pos: [-352, 16, 0], look: [-280, 5, -55] }, push: 0, drift: 0.3 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 90], radius: 120, radius2: 100, height: 115, height2: 90, a0: -0.7, a1: -0.15, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), from: { pos: MM(30, 2.5, 115), look: MM(0, 1, 70) }, to: { pos: MM(-70, 38, 300), look: MM(-50, 62, -120) }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(8), from: { pos: MM(-138, 6, 84), look: MM(-102, 5, 52) }, to: { pos: MM(70, 10, 86), look: MM(92, 6, 52) }, push: 0, drift: 0.05 })
    .add({ t0: T0(10), from: { pos: MM(-30, 12, 30), look: MM(2, yS(-70), -70) }, to: { pos: MM(-34, yS(-160) + 14, -160), look: MM(4, yS(-260), -260) }, push: 0, drift: 0.05 })
    .add({ t0: T0(11), from: { pos: MM(-200, TOPY + 30, -230), look: MM(-110, TOPY + 15, AQZ) }, to: { pos: MM(60, TOPY + 34, -222), look: MM(130, TOPY + 14, AQZ) }, push: 0, drift: 0.05 })
    .add({ t0: T0(12), from: { pos: MM(-22, 3.5, 82), look: MM(-6, 7, 52) }, to: { pos: MM(20, 7, 76), look: MM(8, 9, 52) }, push: 0, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [AX - 6.6, 2.1, 37.5], look: [AX - 5.4, 1.7, 32] }, to: { pos: [AX - 6.9, 2.0, 36], look: [AX - 5.2, 1.7, 31] }, push: 0, drift: 0.2 })
    .follow(T0(14), (t, u) => { const kz = kingZ(t); return { pos: [AX + 0.4 + Math.sin(u * Math.PI) * 1.6, 3.4 + u * 0.8, kz + 13 - u * 6], look: [AX, 1.4, kz + 1] }; })
    .add({ t0: T0(15), from: { pos: [J.x + 3.8, 3.9, J.z + 5.4], look: [J.x - 0.6, 2.4, J.z - 2] }, to: { pos: [J.x + 1.7, 2.8, J.z + 3.0], look: [J.x - 0.4, 2.5, J.z - 1.5] }, push: 0, drift: 0.3 })
    .add({ t0: T0(16), from: { pos: HH_(-34, 3.6, 3.6), look: HH_(-20, 4.6, -5.2) }, to: { pos: HH_(16, 4.0, 3.4), look: HH_(30, 4.8, -5.2) }, push: 0, drift: 0 })
    .add({ t0: T0(18), from: { pos: [7, 3.6, 4], look: [0, 2.6, 50] }, to: { pos: [4, 8, 56], look: [0, 3, 170] }, push: 0, drift: 0.1 })
    .add({ t0: T0(19), from: { pos: [-150, 75, 340], look: [0, 22, 30] }, to: { pos: [-70, 55, 250], look: [0, 22, 30] }, push: 0, drift: 0.2 })
    .add({ t0: T0(20), from: { pos: [5.5, 10.8, 89], look: [0, 8.0, 80] }, to: { pos: [3.5, 10.2, 86.5], look: [0, 8.1, 80] }, push: 0, drift: 0.4 });
  const a162w = at(/^162/), a250w = at(/^250/);
  dir.punch([T0(2), T0(6), T0(13), T0(16), at(/^1,?600/) ?? at(/^1$/), a162w, at(/^14/), a250w, at(/^36/), at(/^357/), T0(15) + 2.5, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 0.6, T0(3) + 0.3, T0(4) + 2.6, a162w ?? T0(7) + 1.8, T0(9) + 0.2, a250w ?? T0(10) + 0.6, T0(11) + 0.3, T0(12) + 0.3, T0(12) + 1.1, T0(12) + 2.0, T0(15) + 3.0, T0(17) + 0.2, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.4, type: 'thud' }, { t: T0(14) + 0.3, type: 'ding' }, { t: T0(15) + 2.4, type: 'ding' }, { t: T0(18) + 0.5, type: 'ding' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; [palace.group, allee].forEach(g => g.traverse(o => (o.isMesh || o.isInstancedMesh) && occ.push(o)));
  [[[J.x + 2.0, 2.9, J.z + 3.4], [J.x + 0.8, 2.6, J.z], 'S15'], [[33, 2.6, 43], [24, 1.6, 34], 'S2'], [[-22, 3.4, 28], [-4, 2, 14], 'S0']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b, 0.5)) console.error('blocked shot', n); });
  console.error(`versailles: ${allJets.length} jets, ${extraJets.length} extra, ${panes.length} panes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

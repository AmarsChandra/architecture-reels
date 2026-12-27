// Gasometer City, Vienna — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Four brick gas holders in a row along x (A, B, C, D). C is the demo drum for the naive/twist beats.
import { withFollow, sector, brickShell } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const TAU = Math.PI * 2;

  const DX = [-120, -40, 40, 120];        // drum centres (A, B, C, D)
  const CX = DX[2];
  const R = 30, HW = 60;                  // shell radius, wall height (dome peak at 70)

  // ---------------- world ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [900, 16], 0x6d6f73, [0, 0.0, 66]);                  // street
  kit.plane(scene, [900, 6], 0xbdb6a8, [0, 0.02, 55]);                  // tram bed
  for (const z of [53.8, 56.2]) kit.box(scene, [900, 0.15, 0.3], 0x8e959c, [0, 0, z]);
  kit.plane(scene, [900, 8], 0xd9d2c4, [0, 0.03, 48]);                  // sidewalk
  kit.city(scene, [-460, 150, 460, 460], { seed: 21, minH: 10, maxH: 45, cell: 26, fill: 0.85 });
  kit.city(scene, [-460, -460, 460, -150], { seed: 22, minH: 10, maxH: 55, cell: 26, fill: 0.8 });
  kit.city(scene, [-460, -140, -200, 20], { seed: 23, minH: 8, maxH: 40, cell: 24, fill: 0.8 });
  kit.city(scene, [200, -140, 460, 20], { seed: 24, minH: 8, maxH: 40, cell: 24, fill: 0.8 });
  const rT = rng(5);
  for (let x = -190; x < 190; x += 11) kit.tree(scene, [x + rT() * 3, 0, 41 + rT() * 2], 1.3 + rT() * 0.4);
  for (let n = 0; n < 40; n++) kit.tree(scene, [-180 + rT() * 360, 0, -60 - rT() * 40], 1.2 + rT() * 0.6);

  // elevated motorway behind the drums
  const HZ = -130;
  kit.box(scene, [900, 1.4, 18], 0x9a9ea3, [0, 9, HZ]);
  for (let x = -440; x <= 440; x += 30) kit.box(scene, [2, 9, 6], 0xb4b8bc, [x, 0, HZ]);
  for (const z of [HZ - 9, HZ + 9]) kit.box(scene, [900, 1.1, 0.4], 0xd9dbde, [0, 10.4, z]);
  const hwCars = [];
  for (let n = 0; n < 44; n++) hwCars.push({ c: kit.car(scene, [0, 10.4, 0], P.cars[n % 7], 0), lane: n % 4, x0: n * 37 });
  // street traffic + tram
  const stCars = [];
  for (let n = 0; n < 26; n++) stCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % 7], 0), lane: n % 2, x0: n * 41 });
  const tram = new THREE.Group(); scene.add(tram);
  for (let k = 0; k < 3; k++) {
    kit.box(tram, [13, 3.0, 2.6], 0xd8342c, [k * 13.6, 0.4, 0]);
    kit.box(tram, [12.4, 1.0, 2.7], 0x2d3a46, [k * 13.6, 2.0, 0]);
    kit.box(tram, [13, 0.3, 2.6], 0xf4f1ea, [k * 13.6, 3.4, 0]);
  }
  const walkers = kit.crowd(scene, 70, [-200, 45, 200, 51], 0, 3);

  // ---------------- the four drums ----------------
  const winMats = DX.map(() => kit.mat(0x2f3b45, { unique: true, roughness: 0.3, emissive: 0xffc36a, emissiveIntensity: 0 }));
  const shells = DX.map((x, i) => brickShell(kit, scene, x, { R, H: HW, winMat: winMats[i] }));
  const domeMat = kit.mat(0x6f7f86, { roughness: 0.6, metalness: 0.2 });
  const domes = DX.map(x => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const d = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 6, 0, TAU, 0, Math.asin(R / 50)), domeMat);
    d.position.y = HW + 10 - 50; d.castShadow = d.receiveShadow = true; d.material.flatShading = true; g.add(d);
    kit.box(g, [3, 2.5, 3], 0x56646b, [0, HW + 9.8, 0]);
    return g;
  });
  const linerMat = new THREE.MeshStandardMaterial({ color: 0x2e2824, roughness: 1, side: THREE.DoubleSide });
  const liners = DX.map(x => { const m = new THREE.Mesh(new THREE.CylinderGeometry(29.1, 29.1, HW, 24, 1, true, Math.PI / 2, Math.PI), linerMat); m.position.set(x, HW / 2, 0); scene.add(m); return m; });
  const floorsIn = DX.map(x => kit.box(scene, [1, 0.3, 1], 0x3a3532, [x, 0.05, 0]));
  floorsIn.forEach(f => { f.geometry = new THREE.CylinderGeometry(29.2, 29.2, 0.3, 48); });

  // ---------------- S2-S3: the old gas holder (bell in a water tank) ----------------
  const bellG = new THREE.Group(); bellG.position.set(CX, 0, 0); scene.add(bellG);
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.9 });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(29.0, 29.0, 14, 48), waterMat); water.position.y = 7; bellG.add(water);
  const ironMat = kit.mat(0x4b5560, { roughness: 0.55, metalness: 0.35 });
  const rib = kit.mat(0x343b43, { roughness: 0.5 });
  const lifts = [27.6, 26.2, 24.8].map((r, k) => {
    const g = new THREE.Group(); bellG.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 16, 36, 1, k < 2), ironMat); c.position.y = 8; c.castShadow = true; g.add(c);
    for (let j = 0; j < 18; j++) { const a = j / 18 * TAU; kit.box(g, [0.5, 16, 0.5], 0, [Math.sin(a) * (r + 0.2), 0, Math.cos(a) * (r + 0.2)], { material: rib }); }
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.35, r + 0.35, 0.9, 36, 1, true), rib); band.position.y = 15.6; g.add(band);
    if (k === 2) { const cr = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 4, 0, TAU, 0, Math.asin(r / 40)), ironMat); cr.position.y = 16 - Math.sqrt(40 * 40 - r * r); g.add(cr); }
    return g;
  });
  const gasPipe = kit.rod(scene, [CX - 60, 1.5, 12], [CX - 24, 1.5, 12], 1.0, 0xf2b632, { emissive: 0xffa400, emissiveIntensity: 0.2, unique: true });
  const lblBell = kit.label(scene, 'IRON BELL', [CX, 64, -6], 5.5); lblBell.visible = false;
  const lblWater = kit.label(scene, 'WATER', [CX + 16, 3.5, 8], 4); lblWater.visible = false;

  // dust specks in the empty drum
  const dust = [], rD = rng(9);
  const dustMat = kit.mat(0xd8c9a8, { emissive: 0xd8c9a8, emissiveIntensity: 0.6 });
  for (let n = 0; n < 70; n++) { const a = rD() * Math.PI, r = rD() * 27; dust.push({ m: kit.box(scene, [0.35, 0.35, 0.35], 0, [0, 0, 0], { material: dustMat }), x: CX + Math.cos(a) * r, z: -Math.sin(a) * r * 0.9 + 6, y: rD() * 55, s: 0.6 + rD() }); }
  dust.forEach(d => (d.m.visible = false));

  // ---------------- S4-S7: naive solid floors (half floors in section) ----------------
  const NF = 15, SH = 3.8;
  const innerMat = kit.mat(0xcfc6b6, { unique: true }), rimMat = kit.mat(0xcfc6b6, { unique: true });
  const naive = [];
  for (let k = 0; k < NF; k++) {
    const g = new THREE.Group(); g.position.set(CX, k * SH, 0); scene.add(g);
    const inner = sector(g, innerMat, 0, 20, 0, Math.PI, SH - 0.6);
    const rim = sector(g, rimMat, 20, 28.9, 0, Math.PI, SH - 0.6);
    kit.box(g, [57.8, 0.6, 0.2], 0x8d867b, [0, SH - 0.6, 0.05]);
    g.visible = false; naive.push({ g, inner, rim });
  }
  const ghostMat = kit.mat(0xf4f1ea, { emissive: 0xf4f1ea, emissiveIntensity: 0.25 });
  const sadPeople = [-7, -2, 3].map((x, n) => { const p = kit.person(scene, [CX + x, 10 * SH, 0.7], 2.0); p.traverse(o => o.isMesh && (o.material = ghostMat)); return p; });
  sadPeople.forEach(p => (p.visible = false));
  const lights = kit.bubble(scene, 'Lights?', [CX - 1, 10 * SH + 4.6, 1], 4.2); lights.visible = false;
  const rod30 = kit.rod(scene, [CX, 4 * SH + 1.6, 1.0], [CX + 28.6, 4 * SH + 1.6, 1.0], 0.5, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4, unique: true });
  const lbl30 = kit.label(scene, '30 m', [CX + 14, 4 * SH - 2.6, 1.2], 5); lbl30.visible = false;

  // ---------------- inner buildings ----------------
  const slabMat = kit.mat(0xeee8dc), glassMats = DX.map(() => kit.mat(0x5d7f99, { unique: true, roughness: 0.3, emissive: 0xff9a2a, emissiveIntensity: 0 }));
  const greenMat = kit.mat(P.garden);
  const ST = 3.5, Y0 = 12;
  // ring of homes: list of floor groups
  function ring(cx, i, rInFn, n = 11) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const g = new THREE.Group(); g.position.set(cx, Y0 + k * ST, 0); scene.add(g);
      const rIn = rInFn(k);
      sector(g, slabMat, rIn, 27, 0, TAU, 2.6);
      sector(g, glassMats[i], rIn + 0.35, 26.6, 0, TAU, 0.9, 2.6);
      if (k === n - 1) sector(g, slabMat, rIn, 27, 0, TAU, 0.6, 3.5);
      g.visible = false; out.push(g);
    }
    return out;
  }
  function podium(cx, i, h = 11) {
    const g = new THREE.Group(); g.position.set(cx, 0, 0); scene.add(g);
    sector(g, kit.mat(0x8f8a84), 0, 26, 0, TAU, h);
    const shopMat = kit.mat(0x2d2a28, { unique: true, emissive: 0xffb45a, emissiveIntensity: 0 });
    sector(g, shopMat, 0, 26.15, 0, TAU, 3.4, 0.8);
    sector(g, shopMat, 0, 26.15, 0, TAU, 2.6, 6.2);
    g.visible = false; return { g, shopMat };
  }
  const pods = DX.map((x, i) => podium(x, i, i === 3 ? 32 : 11.4));
  // courtyard (on the podium roof) with trees + people
  function courtyard(cx, r, y, nTrees, nPeople, seed) {
    const g = new THREE.Group(); g.position.set(cx, y, 0); scene.add(g);
    sector(g, greenMat, 0, r, 0, TAU, 0.3);
    const rr = rng(seed), ppl = [];
    for (let n = 0; n < nTrees; n++) { const a = rr() * TAU, d = 2 + rr() * (r - 4); kit.tree(g, [Math.cos(a) * d, 0.3, Math.sin(a) * d], 1.1 + rr() * 0.5); }
    for (let n = 0; n < nPeople; n++) ppl.push({ p: kit.person(g, [0, 0.3, 0], 1.1), a0: rr() * TAU, r: 3 + rr() * (r - 5), v: (rr() - 0.5) * 0.5 });
    g.visible = false; return { g, ppl };
  }
  // C: ring around a courtyard
  const ringC = ring(CX, 2, () => 17);
  const yardC = courtyard(CX, 17, Y0, 9, 14, 31);
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(18, 15.5, 60, 40, 1, true), shaftMat); shaft.position.set(CX, Y0 + 30, 0); scene.add(shaft);
  const roofPeople = [];
  for (let n = 0; n < 10; n++) { const a = n / 10 * TAU + 0.3; roofPeople.push(kit.person(scene, [CX + Math.cos(a) * 22, Y0 + 10 * ST + 4.1, Math.sin(a) * 22], 1.1)); }
  roofPeople.forEach(p => (p.visible = false));
  // S9: identical donuts in A, B, D
  const tmpRings = [0, 1, 3].map(i => ({ i, floors: ring(DX[i], i, () => 17) }));
  // A: nine slim towers with light slots
  const towersA = [];
  for (let k = 0; k < 13; k++) {
    const g = new THREE.Group(); g.position.set(DX[0], Y0 + k * ST, 0); scene.add(g);
    for (let j = 0; j < 9; j++) {
      const a0 = j / 9 * TAU + 0.07, a1 = (j + 1) / 9 * TAU - 0.07;
      sector(g, slabMat, 11, 27, a0, a1, 2.6); sector(g, glassMats[0], 11.35, 26.6, a0 + 0.01, a1 - 0.01, 0.9, 2.6);
      if (k === 12) sector(g, slabMat, 11, 27, a0, a1, 0.6, 3.5);
    }
    g.visible = false; towersA.push(g);
  }
  const yardA = courtyard(DX[0], 11, Y0, 4, 8, 41);
  const slotMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const slots = [];
  for (let j = 0; j < 9; j++) {
    const a = j / 9 * TAU, m = new THREE.Mesh(new THREE.PlaneGeometry(16, 46), slotMat);
    m.position.set(DX[0] + Math.cos(a) * 19, Y0 + 23, -Math.sin(a) * 19); m.rotation.y = a; scene.add(m); slots.push(m);
  }
  // D: star of three wings above three garden courtyards at 32 m
  const wingsD = [];
  const WA = [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 + 2 * TAU / 3];
  for (let k = 0; k < 7; k++) {
    const g = new THREE.Group(); g.position.set(DX[3], 32.3 + k * ST, 0); scene.add(g);
    for (const a of WA) {
      const w = new THREE.Group(); w.rotation.y = a; g.add(w);
      kit.box(w, [26, 2.6, 9], 0, [12, 0, 0], { material: slabMat });
      kit.box(w, [25.6, 0.9, 8.6], 0, [12, 2.6, 0], { material: glassMats[3] });
      if (k === 6) kit.box(w, [26, 0.6, 9], 0, [12, 3.5, 0], { material: slabMat });
    }
    g.visible = false; wingsD.push(g);
  }
  const yardD = courtyard(DX[3], 26, 32, 0, 14, 51);
  for (const a of WA) for (let n = 0; n < 3; n++) { const aa = -(a + TAU / 6) + (n - 1) * 0.32, d = 12 + n * 3.5; kit.tree(yardD.g, [Math.cos(aa) * d, 0.3, Math.sin(aa) * d], 1.4); }
  // B: ring with a conical courtyard + the shield outside
  const ringB = ring(DX[1], 1, k => 8.5 + k * 0.75);
  const yardB = courtyard(DX[1], 8.5, Y0, 3, 4, 61);
  const shield = [];
  for (let k = 0; k < 22; k++) {
    const g = new THREE.Group(); const f = k / 21;
    g.position.set(DX[1] - 4 * f, k * 3.3, -40.5 + 4.5 * Math.pow(f, 1.6)); g.rotation.y = 0.18 * f; scene.add(g);
    kit.box(g, [34, 2.4, 9], 0, [0, 0, 0], { material: slabMat });
    kit.box(g, [33.6, 0.9, 8.6], 0, [0, 2.4, 0], { material: glassMats[1] });
    if (k === 21) kit.box(g, [34, 0.6, 9], 0, [0, 3.3, 0], { material: slabMat });
    g.visible = false; shield.push(g);
  }
  // entrance + clerk at the foot of the shield (Gus gag)
  const GZ = -46.5, GX = DX[1];
  const desk = kit.box(scene, [3.2, 1.1, 1.0], 0xf4f1ea, [GX, 0, GZ]);
  kit.box(scene, [8, 0.3, 4], 0x56646b, [GX + 1, 3.6, GZ + 0.8]);
  const clerk = kit.person(scene, [GX - 1.6, 0, GZ - 1.6], 1.15);
  const form = kit.box(scene, [0.7, 0.05, 0.9], 0xffffff, [GX + 0.9, 1.1, GZ]);

  // shoppers around C's podium (front gallery) + in the bridges
  const shoppers = [];
  for (let n = 0; n < 22; n++) shoppers.push({ p: kit.person(scene, [0, 0, 0], 1.0), a0: n / 22 * Math.PI + 0.1, v: (n % 2 ? 1 : -1) * (0.05 + (n % 5) * 0.012) });
  shoppers.forEach(s => (s.p.visible = false));
  const glassBr = kit.mat(0xa9d3ea, { unique: true, transparent: true, opacity: 0.45, roughness: 0.2 });
  const bridges = [0, 1, 2].map(k => {
    const x0 = DX[k] + 26, x1 = DX[k + 1] - 26, g = new THREE.Group(); g.position.set(x0, 0, 0); scene.add(g);
    const L = x1 - x0;
    kit.box(g, [L, 0.5, 5], 0xd9d4cb, [L / 2, 7.5, 0]);
    kit.box(g, [L, 3.4, 5], 0, [L / 2, 8.0, 0], { material: glassBr });
    kit.box(g, [L, 0.4, 5.2], 0x8e959c, [L / 2, 11.4, 0]);
    for (let x = 0; x <= L; x += 4) kit.box(g, [0.25, 3.8, 5.2], 0x8e959c, [x, 7.8, 0]);
    const ppl = []; for (let n = 0; n < 6; n++) ppl.push({ p: kit.person(g, [0, 8.0, 0], 1.0), x0: n / 6 * L, v: (n % 2 ? 1 : -1) * 2.2, z: n % 2 ? 1.2 : -1.2 });
    g.visible = false; return { g, L, ppl };
  });
  const lblBridges = kit.label(scene, 'SKY BRIDGES', [0, 1.5, 12], 6); lblBridges.visible = false;

  // labels
  const lbl70 = kit.label(scene, '70 m', [CX + 27, 14, 28], 5.5); lbl70.visible = false;
  const lbl60 = kit.label(scene, '60 m', [CX, 79, 0], 6); lbl60.visible = false;
  const rodV = kit.rod(scene, [CX + 19.5, 0, 26.5], [CX + 19.5, 70, 26.5], 0.45, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4, unique: true });
  const rodH = kit.rod(scene, [CX - 30, 73, 0], [CX + 30, 73, 0], 0.45, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4, unique: true });
  const lbl9 = kit.label(scene, '9 TOWERS', [DX[0], 66, 0], 7); lbl9.visible = false;
  const lbl3 = kit.label(scene, '3 GARDENS · 32 m', [DX[3], 64, -10], 6.5); lbl3.visible = false;
  const lbl22 = kit.label(scene, '22 FLOORS', [DX[1] - 6, 82, -36], 7); lbl22.visible = false;
  const lblShield = kit.label(scene, 'THE SHIELD', [DX[1] - 6, 82, -36], 7); lblShield.visible = false;
  const lbl600 = kit.label(scene, '600+ HOMES', [CX, 72, 0], 6.5); lbl600.visible = false;
  const gloomy = kit.bubble(scene, 'Gloomy…', [CX - 10, 3.0, 30], 5.5); gloomy.visible = false;
  const title = kit.label(scene, 'GASOMETER CITY', [0, 100, 0], 7.5); title.visible = false;
  const sub = kit.label(scene, 'Vienna · Simmering', [0, 86, 0], 4); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gusBub = kit.bubble(scene, 'Major: bread', [0, 0, 0], 1.0); gusBub.visible = false;
  const clerkBub = kit.bubble(scene, 'Bread?!', [GX - 1.6, 4.5, GZ - 1.6], 1.0); clerkBub.visible = false;
  const crumbs = []; for (let n = 0; n < 10; n++) crumbs.push(kit.box(scene, [0.12, 0.08, 0.12], 0xd9a85b, [0, 0, 0]));
  crumbs.forEach(c => (c.visible = false));
  const gusTop = kit.pigeon(scene, 3.4); gusTop.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); nextB.visible = false;
  const GT = new THREE.Vector3(CX + 2, HW, 30.2);   // Gus perch on the cornice of C

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const grow = (list, t, a, dur, yScale = true) => list.forEach((g, k) => {
    const kk = prog(t, a + k / list.length * dur, 0.35, ease.out); g.visible = kk > 0.001;
    if (yScale) g.scale.set(1, Math.max(0.001, kk), 1);
  });
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  const tw = (re, i) => { const w = W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05); return w ? w.s : null; };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // traffic
    hwCars.forEach(o => { const dirn = o.lane < 2 ? 1 : -1, x = -450 + (((o.x0 + t * 26 * dirn) % 900) + 900) % 900; o.c.position.set(x, 10.4, HZ + [-6, -2.5, 2.5, 6][o.lane]); o.c.rotation.y = dirn > 0 ? 0 : Math.PI; });
    stCars.forEach(o => { const dirn = o.lane ? 1 : -1, x = -450 + (((o.x0 + t * 14 * dirn) % 900) + 900) % 900; o.c.position.set(x, 0, o.lane ? 63 : 69); o.c.rotation.y = dirn > 0 ? 0 : Math.PI; });
    tram.position.set(-260 + ((t * 9) % 520), 0, 55);
    walkers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -200 + (((x0 + 200) + t * (n % 2 ? 1.4 : -1.4) + 4000) % 400); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });

    // section cuts + domes + liners
    const cutC = t >= T0(2) && t < T0(19);
    const cutO = t >= T0(9) && t < T0(19);
    shells.forEach((s, i) => s.setCut(i === 2 ? cutC : cutO));
    domes.forEach((d, i) => (d.visible = !(i === 2 ? cutC : cutO)));
    const buildAt = [T0(10), T0(12), T0(8), T0(11)];
    liners.forEach((l, i) => (l.visible = i === 2 ? t >= T0(3) + 0.4 && t < T0(8) + 0.3 : t >= T0(9) && t < buildAt[i]));
    floorsIn.forEach((f, i) => (f.visible = i === 2 ? cutC : cutO));

    // S1 dimension rods
    const r70 = prog(t, T0(1) + 0.1, 0.9, ease.out), r60 = prog(t, T0(1) + 1.2, 0.8, ease.out), s1 = t >= T0(1) && t < T0(2);
    kit.growRod(rodV, s1 ? r70 : 0);
    rodH.visible = s1 && r60 > 0.001; rodH.scale.y = Math.max(1e-3, rodH.userData.len * r60);
    showLbl(lbl70, t, T0(1) + 0.4, T0(2));
    showLbl(lbl60, t, (at(/^60/) ?? T0(1) + 1.6), T0(2));

    // S2-S3 bell
    const bellOn = t >= T0(2) && t < T0(4);
    bellG.visible = bellOn;
    if (bellOn) {
      const e = t < T0(3) ? 0.5 - 0.48 * Math.cos((t - T0(2)) / D(2) * TAU * 1.5 - 0.2) : (0.5 - 0.48 * Math.cos(1.5 * TAU - 0.2)) * (1 - prog(t, T0(3), 0.8));
      const out = prog(t, T0(3) + 0.5, D(3) + 0.2, ease.inOut);
      lifts.forEach((g, k) => { g.position.y = e * 13.5 * (k + 1) + out * (110 + k * 6); g.visible = out < 0.99; });
      water.scale.y = Math.max(0.01, 1 - prog(t, T0(3) + 1.5, 2.0)); water.position.y = 7 * water.scale.y;
    }
    gasPipe.visible = bellOn && t < T0(3) + 1; gasPipe.material.emissiveIntensity = 0.3 + 0.7 * Math.max(0, Math.sin(t * 5));
    showLbl(lblBell, t, T0(2) + 0.4, T0(3));
    showLbl(lblWater, t, T0(2) + 1.4, T0(3));
    dust.forEach((d, n) => { d.m.visible = t >= T0(3) + 1.8 && t < T0(4) + 0.5; d.m.position.set(d.x + Math.sin(t * 0.7 + n) * 1.5, (d.y + t * d.s * 1.6) % 56 + 1, d.z); d.m.rotation.set(t * d.s, t, 0); });

    // S4-S7 naive floors
    naive.forEach((f, k) => {
      const a = T0(4) + 0.2 + k * (D(4) - 0.5) / NF;
      const kk = prog(t, a, 0.3, ease.out);
      f.g.visible = t >= a && t < T0(8) + 1.4;
      f.g.position.y = k * SH + (1 - kk) * 14;
      const drop = prog(t, T0(7) + 0.1 + (NF - k) * 0.02, 0.7, ease.in);
      f.inner.position.y = -drop * 60; f.inner.visible = drop < 0.98;
      f.rim.scale.set(1, Math.max(0.001, 1 - prog(t, T0(8) + 0.2 + k * 0.06, 0.4)), 1);
    });
    const dk = prog(t, T0(6), 0.8);
    innerMat.color.setHex(0xcfc6b6).lerp(new THREE.Color(0x1d232b), dk);
    rimMat.color.setHex(0xcfc6b6).lerp(new THREE.Color(0xffd98c), dk);
    rimMat.emissive.setHex(0xffb347); rimMat.emissiveIntensity = 0.35 * dk;
    sadPeople.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(7) + 0.3; p.rotation.y = Math.sin(t * 3 + n) * 0.6; p.position.x = CX + [-7, -2, 3][n] + Math.sin(t * 2.2 + n * 2) * 1.5; });
    showLbl(lights, t, T0(6) + 1.6, T0(7));
    const w30 = tw(/thirty|30/i, 6) ?? T0(6) + 1;
    rod30.visible = t >= w30 && t < T0(7); kit.growRod(rod30, rod30.visible ? prog(t, w30, 0.5, ease.out) : 0);
    showLbl(lbl30, t, w30 + 0.2, T0(7));

    // S8 ring around courtyard (C)
    grow(ringC, t, T0(8) + 0.3, 2.2);
    pods[2].g.visible = t >= T0(7) + 0.3;
    yardC.g.visible = t >= T0(8) + 0.4; if (yardC.g.visible) kit.popScale(yardC.g, prog(t, T0(8) + 0.4, 0.5, ease.back));
    yardC.ppl.forEach(o => { const a = o.a0 + t * o.v; o.p.position.set(Math.cos(a) * o.r * 0.8, 0.3, Math.sin(a) * o.r * 0.8); });
    shaftMat.opacity = 0.13 * prog(t, T0(8) + 1.6, 0.8) * (1 - prog(t, T1(9), 0.4)) + 0.15 * (t >= T0(16) && t < T0(17) ? 1 : 0);
    roofPeople.forEach((p, n) => { p.visible = t >= T0(16); p.position.y = Y0 + 10 * ST + 4.1 + Math.abs(Math.sin(t * 6 + n)) * 0.1; });

    // S9 identical donuts appear in A, B, D, then melt away
    tmpRings.forEach((o, j) => {
      const a = T0(9) + 0.3 + j * 0.25, gone = prog(t, T1(9) - 0.9, 0.6, ease.in);
      o.floors.forEach((g, k) => { const kk = prog(t, a + k * 0.06, 0.3, ease.out) * (1 - gone); g.visible = kk > 0.002 && t < T0(10) + 0.4; g.scale.set(1, Math.max(0.001, kk), 1); });
      pods[o.i].g.visible = t >= a;
    });

    // S10 A towers + light slots
    grow(towersA, t, T0(10) + 0.2, 2.0);
    yardA.g.visible = t >= T0(10) + 0.3;
    yardA.ppl.forEach(o => { const a = o.a0 + t * o.v; o.p.position.set(Math.cos(a) * o.r * 0.7, 0.3, Math.sin(a) * o.r * 0.7); });
    slotMat.opacity = 0.5 * prog(t, T0(10) + 2.0, 0.6) * (t < T0(11) + 0.2 ? 1 : 0.0);
    showLbl(lbl9, t, (tw(/nine/i, 10) ?? T0(10) + 0.8), T0(11));

    // S11 D star + gardens
    grow(wingsD, t, T0(11) + 0.8, 1.6);
    yardD.g.visible = t >= T0(11) + 0.2; if (yardD.g.visible) kit.popScale(yardD.g, Math.max(0.02, prog(t, T0(11) + 0.2, 0.5, ease.back)));
    yardD.ppl.forEach(o => { const a = o.a0 + t * o.v; o.p.position.set(Math.cos(a) * o.r * 0.6, 0.3, Math.sin(a) * o.r * 0.6); });
    showLbl(lbl3, t, (tw(/three/i, 11) ?? T0(11) + 1) , T0(12));

    // S12 B ring + shield
    grow(ringB, t, T0(12) - 0.2, 1.2);
    yardB.g.visible = t >= T0(12);
    grow(shield, t, T0(12) + 0.3, 2.6);
    const w22 = tw(/twenty|22/i, 12) ?? T0(12) + 0.8;
    showLbl(lbl22, t, w22, w22 + 1.8);
    showLbl(lblShield, t, w22 + 1.8, T0(13));

    // S13-S14 gloomy podium -> shops light up
    const shopK = t >= T0(14) + 0.1 ? clamp((t - T0(14) - 0.1) * 3) * (0.8 + 0.2 * Math.sin(t * 9)) : 0;
    pods.forEach((p, i) => (p.shopMat.emissiveIntensity = 1.3 * shopK * (i === 2 ? 1 : prog(t, T0(14) + 0.3 + i * 0.2, 0.3))));
    showLbl(gloomy, t, T0(13) + 0.8, T0(14) + 0.1);
    shoppers.forEach((s, n) => { s.p.visible = t >= T0(14) + 0.2 && t < T0(16); const a = s.a0 + t * s.v; s.p.position.set(CX + Math.cos(a) * 27.8, 0.15, Math.sin(a) * 27.8); s.p.rotation.y = -a; });

    // S15 bridges
    bridges.forEach((b, k) => {
      const kk = prog(t, T0(15) + 0.2 + k * 0.35, 0.8, ease.out);
      b.g.visible = kk > 0.001; b.g.scale.set(Math.max(0.001, kk), 1, 1);
      b.ppl.forEach(o => { o.p.visible = t >= T0(15) + 1.0; o.p.position.set(((o.x0 + t * o.v) % b.L + b.L) % b.L, 8.0, o.z); o.p.scale.set(1 / Math.max(0.05, kk), 1, 1); });
    });
    showLbl(lblBridges, t, T0(15) + 1.0, T0(16));

    // S17 homes: windows light up
    const lit = prog(t, T0(17) + 0.3, 1.2);
    winMats.forEach((m, i) => (m.emissiveIntensity = 1.1 * prog(t, T0(17) + 0.3 + i * 0.25, 0.8)));
    glassMats.forEach((m, i) => (m.emissiveIntensity = 0.55 * prog(t, T0(17) + 0.5 + i * 0.25, 0.8)));
    showLbl(lbl600, t, (tw(/six|600/i, 17) ?? T0(17) + 0.4), T0(18));

    // S18 Gus gag at the shield entrance
    const g0 = T0(18);
    const inGag = t >= g0 && t < T0(19);
    gus.visible = inGag; desk.visible = form.visible = clerk.visible = true;
    if (inGag) {
      const k = prog(t, g0, 1.3, ease.out);
      gus.position.set(GX + lerp(-14, -0.4, k), lerp(9, 1.1, k), GZ + lerp(-10, -0.1, k));
      gus.rotation.y = lerp(-0.9, 0.15, k) + (k > 0.98 ? Math.sin(t * 7) * 0.3 : 0); if (k > 0.98) gus.position.y += Math.abs(Math.sin(t * 5)) * 0.25;
      gus.userData.flap(t, k < 0.98);
      const peck = t > g0 + 2.6 ? Math.max(0, Math.sin((t - g0) * 12)) : 0; gus.rotation.z = -0.35 * peck;
      gusBub.position.set(gus.position.x, 4.5, gus.position.z - 0.4);
    }
    const wBread = tw(/bread/i, 18) ?? g0 + 2.4;
    showLbl(gusBub, t, g0 + 1.2, g0 + 2.6);
    showLbl(clerkBub, t, g0 + 2.6, T0(19));
    clerk.rotation.z = t > g0 + 2.4 && inGag ? Math.sin((t - g0) * 14) * 0.08 : 0;
    crumbs.forEach((c, n) => { const tt = t - (g0 + 2.6); c.visible = inGag && tt > 0; if (c.visible) { const a = n * 2.4; c.position.set(GX + 0.2 + Math.cos(a) * tt * 0.9, Math.max(1.12, 1.12 + 2 * tt - 6 * tt * tt), GZ + Math.sin(a) * tt * 0.6); } });

    // S20 title (tracks the hero camera's look point)
    showLbl(title, t, T0(20) + 0.2, T0(21));
    showLbl(sub, t, T0(20) + 0.7, T0(21));

    // S20-S21 Gus on the cornice of C
    gusTop.visible = t >= T0(20) + 1.0;
    if (gusTop.visible) {
      const k = prog(t, T0(20) + 1.0, 1.8, ease.out);
      gusTop.position.set(GT.x + lerp(-40, 0, k), GT.y + lerp(25, 0, k), GT.z + lerp(30, 0, k));
      gusTop.rotation.y = lerp(0.9, -0.7, k) + (k > 0.98 ? Math.sin(t * 2.2) * 0.25 : 0);
      gusTop.userData.flap(t, k < 0.98 || (t > T0(21) + 0.05 && t < T0(21) + 1.1) || (t > T0(21) + 1.5 && t < T0(21) + 2.0)); if (k > 0.98) gusTop.position.y += Math.abs(Math.sin(t * 6)) * 0.35;
    }
    showLbl(nextB, t, T0(21) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const x = lerp(-215, 20, u); return { pos: [x, 7 + 7 * u, 62], look: [x + 70, 24, 0] }; })                                                       // S0 hook
    .add({ t0: T0(1), from: { pos: [CX + 88, 14, 96], look: [CX, 34, 0] }, to: { pos: [CX + 50, 36, 108], look: [CX, 40, 0] } })                                             // S1 70 x 60
    .add({ t0: T0(2), from: { pos: [CX - 80, 22, 96], look: [CX, 28, 0] }, to: { pos: [CX + 62, 44, 90], look: [CX, 30, 0] } })                                             // S2 bell
    .add({ t0: T0(3), from: { pos: [CX + 115, 24, 112], look: [CX + 10, 40, -4] }, to: { pos: [CX - 30, 62, 126], look: [CX, 58, -4] } })                                            // S3 empty
    .add({ t0: T0(4), from: { pos: [CX - 70, 118, 100], look: [CX, 22, -8] }, to: { pos: [CX - 30, 92, 96], look: [CX, 26, -8] } })                                           // S4-5 floors
    .add({ t0: T0(6), from: { pos: [CX + 72, 48, 112], look: [CX + 4, 28, -3] }, to: { pos: [CX - 16, 32, 80], look: [CX + 3, 28, -3] }, push: 0.05 })                         // S6 dark
    .add({ t0: T0(7), from: { pos: [CX + 48, 108, 62], look: [CX, 18, -24] }, to: { pos: [CX - 30, 118, 46], look: [CX, 20, -24] }, push: 0.05 })                           // S7-8 courtyard
    .follow(T0(9), (t, u) => { const x = lerp(-165, 120, u); return { pos: [x, 96, 142], look: [x + 18, 18, 0] }; })                                                       // S9 all four
    .add({ t0: T0(10), orbit: { center: [DX[0], 0, 0], radius: 100, radius2: 82, height: 96, height2: 84, a0: 0.95, a1: -0.25, lookY: 24 }, push: 0 })                       // S10 A
    .add({ t0: T0(11), orbit: { center: [DX[3], 0, 0], radius: 92, radius2: 76, height: 112, height2: 104, a0: -0.95, a1: -0.3, lookY: 30 }, push: 0 })                        // S11 D
    .add({ t0: T0(12), from: { pos: [DX[1] + 66, 7, -116], look: [DX[1], 40, -38] }, to: { pos: [DX[1] - 46, 20, -114], look: [DX[1], 46, -38] } })                          // S12 shield
    .add({ t0: T0(13), from: { pos: [CX - 42, 12, 96], look: [CX, 14, 0] }, to: { pos: [CX + 22, 16, 86], look: [CX + 2, 15, 0] } })                                           // S13-14 shops
    .follow(T0(15), (t, u) => { const x = lerp(-120, 80, u); return { pos: [x, 30, 96], look: [x + 22, 22, 0] }; })                                                          // S15 bridges
    .add({ t0: T0(16), from: { pos: [CX + 100, 84, 120], look: [CX, 30, 0] }, to: { pos: [CX + 20, 60, 102], look: [CX, 34, -6] } })                        // S16-17 homes
    .follow(T0(18), (t, u) => { const th = lerp(0.05, -1.25, u), d = lerp(8.5, 5.5, u); return { pos: [GX + Math.cos(th) * d, 1.8, GZ + Math.sin(th) * d], look: [GX - 0.4, 3.6, GZ] }; })   // S18 Gus gag
    .add({ t0: T0(19), from: { pos: [-170, 22, 118], look: [-90, 34, 0] }, to: { pos: [90, 42, 122], look: [30, 44, 0] } })                                               // S19-20 hero
    .follow(T0(21), (t, u) => {                                                                                                                                         // S21 Gus CTA
      const d = lerp(25, 16, u), a = lerp(1.45, 0.3, u);
      const pos = [GT.x + Math.sin(a) * d, GT.y + 2.2 + 0.2 * d, GT.z + Math.cos(a) * d];
      return { pos, look: [GT.x, GT.y + 2.2 + 0.26 * d, GT.z] };
    });
  dir.punch([at(/^70/), at(/^60/), tw(/thirty|30/i, 6), tw(/nine/i, 10), tw(/^32/, 11), tw(/twenty|22/i, 12), tw(/six|600/i, 17), T0(5), T0(7), T0(14), T0(20) + 0.2]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(2) + 0.4, T0(6) + 1.6, T0(10) + 0.8, T0(11) + 1, T0(12) + 0.8, T0(15) + 1.0, T0(17) + 0.4, T0(18) + 1.5, T0(20) + 0.2, T0(21) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 0.5, type: 'thud' }, { t: T0(8) + 1.6, type: 'ding' }, { t: T0(14) + 0.1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // title + subtitle ride in front of the hero camera (upper third, clear of the caption band)
  const camFwd = new THREE.Vector3(), camUp = new THREE.Vector3(), camRight = new THREE.Vector3();
  const placeHud = t => {
    if (!title.visible && !sub.visible && !nextB.visible) return;
    dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(camFwd); camUp.setFromMatrixColumn(camera.matrixWorld, 1);
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    nextB.position.set(gusTop.position.x, GT.y + 2.7, gusTop.position.z).addScaledVector(camRight, 1.9);
    title.position.copy(camera.position).addScaledVector(camFwd, 60).addScaledVector(camUp, 17);
    sub.position.copy(camera.position).addScaledVector(camFwd, 60).addScaledVector(camUp, 9.5);
  };
  return { director: dir, update: t => { updaters.forEach(f => f(t)); placeHud(t); }, sfx };
}

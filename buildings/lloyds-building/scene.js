// Lloyd's Building — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { BX, BZ, AX, AZ, NFL, FH, TOPY, STREET_Z, LIME_X, PLOT, TOWERS, withFollow, instBoxes, inPoly, officeBlocks, liveLabel, serviceTower, blueCrane, bus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- materials ----------------
  const M = {
    steel: kit.mat(0xd5dade, { unique: true, metalness: 0.25, roughness: 0.42 }),
    dark: kit.mat(0x4a5058, { unique: true }),
    plant: kit.mat(0xa9b0b7, { unique: true }),
    pod: kit.mat(0xe3e7ea, { unique: true, metalness: 0.2, roughness: 0.4 }),
    podRust: kit.mat(0xa4643a, { unique: true }),
    podNew: kit.mat(0xffffff, { unique: true, emissive: 0x9fd8ff, emissiveIntensity: 0.6 }),
    pipe: kit.mat(0xbfc6cd, { unique: true, metalness: 0.2, roughness: 0.4 }),
    porthole: kit.mat(0x5d7e98, { unique: true, roughness: 0.3 }),
    liftGlass: kit.mat(0x7cc8ee, { unique: true, transparent: true, opacity: 0.5, roughness: 0.2, emissive: 0x2a6f99, emissiveIntensity: 0.25 }),
    crane: kit.mat(0x2f6fd6, { unique: true }),
    glass: kit.mat(0x9cc3dd, { unique: true, transparent: true, opacity: 0.55, roughness: 0.25 }),
    slab: kit.mat(0xe8e4dc, { unique: true }),
    fill: kit.mat(0xdcd6cb, { unique: true }),
    core: kit.mat(0xb9b2a6, { unique: true }),
    fin: kit.mat(0xc8ced4, { unique: true, metalness: 0.2, roughness: 0.4 }),
    rail: kit.mat(0xcfe6f2, { unique: true, transparent: true, opacity: 0.5 }),
  };
  const PIPE0 = new THREE.Color(0xbfc6cd), RUST = new THREE.Color(0xa4643a);

  // ---------------- world: the City around the plot ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  const plotShape = new THREE.Shape(PLOT.map(([x, z]) => new THREE.Vector2(x, -z)));
  const plotMesh = new THREE.Mesh(new THREE.ShapeGeometry(plotShape), kit.mat(0xd3cab8));
  plotMesh.rotation.x = -Math.PI / 2; plotMesh.position.y = 0.02; plotMesh.receiveShadow = true; scene.add(plotMesh);
  kit.box(scene, [1200, 0.1, 12], 0x5d6268, [0, 0, STREET_Z]);                  // Leadenhall Street
  kit.box(scene, [10, 0.1, 1200], 0x5d6268, [LIME_X, 0, 0]);                    // Lime Street
  const dashes = []; for (let x = -300; x < 300; x += 8) dashes.push({ p: [x, 0.12, STREET_Z], s: [3.5, 0.04, 0.3] });
  for (let z = -300; z < 300; z += 8) dashes.push({ p: [LIME_X, 0.12, z], s: [0.3, 0.04, 3.5] });
  instBoxes(scene, kit.mat(0xf4f1ea), dashes, false);
  const nearPlot = (x, z, m) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, -m], [m, -m], [-m, m]].some(([a, b]) => inPoly(PLOT, x + a, z + b));
  officeBlocks(scene, kit, rng, { x0: -280, z0: -260, x1: 280, z1: 260, cell: 26, seed: 21, skip: (x, z) => nearPlot(x, z, 15) || Math.abs(z - STREET_Z) < 19 || Math.abs(x - LIME_X) < 18 });
  kit.city(scene, [-760, -760, 760, -280], { seed: 4, minH: 20, maxH: 120, cell: 34 });
  kit.city(scene, [-760, 280, 760, 760], { seed: 5, minH: 20, maxH: 90, cell: 34 });
  kit.city(scene, [-760, -280, -280, 280], { seed: 6, minH: 20, maxH: 100, cell: 34 });
  kit.city(scene, [280, -280, 760, 280], { seed: 8, minH: 20, maxH: 110, cell: 34 });
  const rT = rng(9);
  for (let i = 0; i < 26; i++) kit.tree(scene, [-200 + i * 16 + rT() * 4, 0, STREET_Z - 8.5], 0.9 + rT() * 0.3);

  // traffic + pavement walkers
  const traffic = [];
  for (let n = 0; n < 14; n++) {
    const isBus = n % 4 === 0, dirn = n % 2 ? 1 : -1;
    const g = isBus ? bus(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    traffic.push({ g, street: n < 10 ? 'L' : 'M', dirn, x0: n * 47, v: (isBus ? 7 : 10) + (n % 3) * 2 });
  }
  on(t => traffic.forEach(c => {
    const s = (((c.x0 + c.v * t) % 600) + 600) % 600 - 300;
    if (c.street === 'L') { c.g.position.set(s * c.dirn, 0, STREET_Z + c.dirn * 2.6); c.g.rotation.y = c.dirn > 0 ? 0 : Math.PI; }
    else { c.g.position.set(LIME_X + c.dirn * 2.4, 0, s * c.dirn); c.g.rotation.y = c.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: STREET_Z + (n % 2 ? 7.2 : -7.2) + (n % 3) * 0.5, v: (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.2), x0: n * 9 });
  on(t => walkers.forEach((w, n) => { const x = (((w.x0 + w.v * t) % 240) + 240) % 240 - 120; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z); }));

  // ---------------- the main block, floor by floor ----------------
  const block = new THREE.Group(); scene.add(block);
  kit.box(block, [2 * BX, 0.3, 2 * BZ], 0, [0, 0, 0], { material: M.slab });
  const ring = (g, y, th, mat) => {
    kit.box(g, [2 * BX, th, BZ - AZ], 0, [0, y, -(BZ + AZ) / 2], { material: mat });
    kit.box(g, [2 * BX, th, BZ - AZ], 0, [0, y, (BZ + AZ) / 2], { material: mat });
    kit.box(g, [BX - AX, th, 2 * AZ], 0, [-(BX + AX) / 2, y, 0], { material: mat });
    kit.box(g, [BX - AX, th, 2 * AZ], 0, [(BX + AX) / 2, y, 0], { material: mat });
  };
  const levels = [], fills = [], ceilings = [];
  for (let L = 0; L < NFL; L++) {
    const g = new THREE.Group(); block.add(g); levels.push(g);
    const y0 = L * FH, gh = FH - 0.6;
    kit.box(g, [2 * BX, gh, 0.2], 0, [0, y0, -BZ], { material: M.glass });
    kit.box(g, [2 * BX, gh, 0.2], 0, [0, y0, BZ], { material: M.glass });
    kit.box(g, [0.2, gh, 2 * BZ], 0, [-BX, y0, 0], { material: M.glass });
    kit.box(g, [0.2, gh, 2 * BZ], 0, [BX, y0, 0], { material: M.glass });
    const cg = new THREE.Group(); g.add(cg); ceilings.push(cg);
    ring(cg, (L + 1) * FH - 0.6, 0.6, M.slab);
    const fins = [];
    for (let x = -BX; x <= BX + 0.01; x += 4) for (const z of [-BZ - 0.35, BZ + 0.35]) fins.push({ p: [x, y0 + FH / 2, z], s: [0.35, FH, 0.5] });
    for (let z = -BZ; z <= BZ + 0.01; z += 4) for (const x of [-BX - 0.35, BX + 0.35]) fins.push({ p: [x, y0 + FH / 2, z], s: [0.5, FH, 0.35] });
    instBoxes(g, M.fin, fins, false);
    if (L > 0) {                                   // gallery rails round the atrium
      kit.box(g, [2 * AX, 1, 0.12], 0, [0, y0, -AZ], { material: M.rail });
      kit.box(g, [2 * AX, 1, 0.12], 0, [0, y0, AZ], { material: M.rail });
      kit.box(g, [0.12, 1, 2 * AZ], 0, [-AX, y0, 0], { material: M.rail });
      kit.box(g, [0.12, 1, 2 * AZ], 0, [AX, y0, 0], { material: M.rail });
    }
    fills.push(kit.box(g, [2 * AX, 0.6, 2 * AZ], 0, [0, (L + 1) * FH - 0.6, 0], { material: M.fill }));
  }
  kit.box(block, [2 * BX + 1, 1.4, 0.4], 0, [0, TOPY, -BZ], { material: M.fin });
  kit.box(block, [2 * BX + 1, 1.4, 0.4], 0, [0, TOPY, BZ], { material: M.fin });
  const cover = kit.box(block, [2 * AX + 0.4, 0.7, 2 * AZ + 0.4], 0, [0, TOPY - 0.6, 0], { material: M.slab });   // flat lid before the vault

  // naive core: six slices that later become the six towers
  const coreGeo = new THREE.BoxGeometry(3.3, TOPY + 4, 3.9); coreGeo.translate(0, (TOPY + 4) / 2, 0);
  const coreP = [];
  [[-3.4, -2], [0, -2], [3.4, -2], [3.4, 2], [0, 2], [-3.4, 2]].forEach(([x, z]) => {
    const m = new THREE.Mesh(coreGeo, M.core); m.castShadow = m.receiveShadow = true;
    m.position.set(x, 0, z); scene.add(m); coreP.push(m); m.userData.home = m.position.clone();
  });

  // atrium contents: escalators, gallery people, the 60 m dimension line
  const atrium = new THREE.Group(); scene.add(atrium);
  const escal = [];
  for (let k = 0; k < 4; k++) {
    const s = k % 2 ? -1 : 1, a = V3(-8 * s, k * FH + 0.3, (k % 2 ? 2.6 : -2.6)), b = V3(8 * s, (k + 1) * FH + 0.3, a.z);
    const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
    const e = kit.box(atrium, [len, 0.6, 1.6], 0, [mid.x, mid.y, mid.z], { material: M.fin, center: true });
    e.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
    kit.box(atrium, [len, 0.9, 0.12], 0, [mid.x, mid.y + 0.6, mid.z + 0.8], { material: M.rail, center: true }).rotation.z = e.rotation.z;
    const riders = [0, 1, 2].map(() => kit.person(atrium, [0, 0, 0], 0.95));
    escal.push({ a, b, riders });
  }
  on(t => escal.forEach((e, k) => e.riders.forEach((p, n) => { const u = ((t * 0.12 + n / 3 + k * 0.17) % 1); p.position.copy(e.a.clone().lerp(e.b, u)).add(V3(0, 0.3, 0)); })));
  const galleryPeople = [];
  const rG = rng(33);
  for (let L = 1; L < 7; L++) for (let n = 0; n < 4; n++) {
    const side = n % 2 ? 1 : -1, x = -AX + 2 + rG() * (2 * AX - 4);
    galleryPeople.push(kit.person(atrium, [x, L * FH, side * (AZ + 1.2)], 1));
  }
  const dim60 = kit.rod(atrium, [AX - 2, 0.3, 0], [AX - 2, TOPY - 1, 0], 0.22, 0, { material: kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 }) });
  const lbl60 = kit.label(scene, '60 m', [AX - 5, 30, 0], 3.4);

  // traders: crowd the empty plot (S0), then the floor plate
  const traders = kit.crowd(scene, 46, [-24, -14, 24, 14], 0.3, 12);
  const rTr = rng(44);
  traders.forEach(p => { p.userData.v = [(rTr() - 0.5) * 3.2, (rTr() - 0.5) * 3.2]; p.userData.p0 = [p.position.x, p.position.z]; });
  const bubMove = kit.bubble(scene, 'Move!', [0, 0, 0], 3.4);
  const bubOuch = kit.bubble(scene, 'Ouch!', [0, 0, 0], 3.4);
  // pulsing brief outline + GROW/SHRINK
  const brief = new THREE.Group(); scene.add(brief);
  const bm = kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.5 });
  [[[-26, 0.4, -16], [26, 0.4, -16]], [[26, 0.4, -16], [26, 0.4, 16]], [[26, 0.4, 16], [-26, 0.4, 16]], [[-26, 0.4, 16], [-26, 0.4, -16]]].forEach(([a, b]) => kit.rod(brief, a, b, 0.4, 0, { material: bm }));
  const lblGrow = liveLabel(scene, [0, 12, -6], 6, { maxChars: 7 });

  // ---------------- six service towers + blue cranes ----------------
  const towers = TOWERS.map((T, i) => {
    const st = serviceTower(kit, M, T.h, T.lifts, i + 1);
    scene.add(st.group);
    const outA = ([x, z]) => Math.atan2(-z, x);   // local +x points away from the block
    const cr = blueCrane(kit, M); cr.group.position.set(-1, T.h, 0); st.group.add(cr.group); cr.group.visible = false;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 2.6, 18), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.9 }));
    ring.position.set(-1, 0, 0); ring.visible = false; st.group.add(ring);
    return { ...st, T, cr, ring, aNeat: outA(T.neat) + T.ry * 0.3, aFin: outA(T.fin) + T.ry };
  });
  const allLifts = towers.flatMap(tw => tw.lifts.map(l => ({ ...l, tw })));
  allLifts.forEach(l => { l.top = l.car.children.find(c => c.geometry && c.geometry.parameters.height === 0.3 && c.position.y > 2); l.top.material = kit.mat(0x4a5058, { unique: true, emissive: 0x7fd3ff, emissiveIntensity: 0 }); });

  // plot outline that draws itself (S7)
  const outline = [];
  const om = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  PLOT.forEach(([x, z], i) => { const [x2, z2] = PLOT[(i + 1) % PLOT.length]; outline.push(kit.rod(scene, [x, 0.6, z], [x2, 0.6, z2], 0.9, 0, { material: om })); });
  const lblPlot = kit.label(scene, 'MEDIEVAL PLOT', [0, 8, -62], 9);

  // barrel vault (S10)
  const vault = new THREE.Group(); vault.position.set(0, TOPY, 0); scene.add(vault);
  const ribs = [];
  for (let x = -AX; x <= AX + 0.01; x += 2) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(AZ, 0.2, 6, 18, Math.PI), M.fin); r.rotation.y = Math.PI / 2; r.position.x = x; r.castShadow = true; vault.add(r); ribs.push(r);
  }
  const vGlassMat = kit.mat(0xbfe2f5, { unique: true, transparent: true, opacity: 0.45, roughness: 0.15 });
  const vGlass = new THREE.Mesh(new THREE.CylinderGeometry(AZ, AZ, 2 * AX, 18, 1, true, 0, Math.PI), vGlassMat);
  vGlass.rotation.z = Math.PI / 2; vault.add(vGlass);
  for (const s of [-1, 1]) { const end = new THREE.Mesh(new THREE.CircleGeometry(AZ, 18, 0, Math.PI), vGlassMat); end.rotation.y = Math.PI / 2 * s; end.position.x = s * AX; vault.add(end); }
  const lblCP = kit.label(scene, 'CRYSTAL PALACE STYLE', [0, TOPY + 13, 0], 2.4);

  // warning + crane swap (S11-S13), lifts counter (S15), Gus (S16, S20)
  const warn = kit.label(scene, '!', [0, 0, 0], 5, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl12 = liveLabel(scene, [0, 0, 0], 3.2, { maxChars: 13 });
  const gus = kit.pigeon(scene, 1.15);
  const bubWings = kit.bubble(scene, 'Wings? Nah.', [0, 0, 0], 1.3);
  const bubDark = kit.bubble(scene, 'Lights?', [0, 0, 0], 2.2);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4);

  // triple glazing section (S17): two extra outer panes + flowing air on the north face, levels 1-3
  const section = new THREE.Group(); scene.add(section);
  const paneMat = kit.mat(0xa6d2ea, { unique: true, transparent: true, opacity: 0.35, roughness: 0.2 });
  for (const dz of [0.7, 1.4]) for (let L = 1; L < 4; L++) kit.box(section, [24, FH - 0.6, 0.15], 0, [0, L * FH, -BZ - dz], { material: paneMat });
  const lights = [];
  for (let L = 1; L < 4; L++) for (let x = -10; x <= 10; x += 5) lights.push(kit.box(section, [3, 0.25, 0.8], 0, [x, (L + 1) * FH - 0.9, -11], { material: kit.mat(0xfff4cc, { unique: true, emissive: 0xffe9a0, emissiveIntensity: 1.2 }) }));
  const airMat = kit.mat(0x58d0ff, { unique: true, emissive: 0x58d0ff, emissiveIntensity: 0.9 });
  const air = [];
  for (let n = 0; n < 72; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), airMat); section.add(m); air.push({ m, L: 1 + (n % 3), x: -10 + ((n * 7) % 21), ph: (n * 0.137) % 1 }); }
  const lblGlass = kit.label(scene, 'TRIPLE GLASS', [0, 13.9, -BZ - 2], 1.9);

  // 1928 arch + steel (S18)
  const AXz = -47.5, AXx = -14;
  const arch = new THREE.Group(); arch.position.set(AXx, 0, AXz); scene.add(arch);
  const stone = kit.mat(0xd9ccb0, { unique: true });
  for (const s of [-1, 1]) { kit.box(arch, [3, 10, 3], 0, [s * 6, 0, 0], { material: stone }); kit.box(arch, [3.6, 1, 3.6], 0, [s * 6, 10, 0], { material: stone }); }
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1.2, 8, 16, Math.PI), stone); archTop.position.y = 10.6; archTop.castShadow = true; arch.add(archTop);
  kit.box(arch, [16, 3, 3.4], 0, [0, 15.2, 0], { material: stone });
  kit.box(arch, [17, 0.8, 3.8], 0, [0, 18.2, 0], { material: stone });
  const lbl1928 = kit.label(scene, '1928', [AXx, 23, AXz], 3.6);
  const lblSteel = kit.label(scene, '30,000 m² STEEL', [-30, 52, -40], 4.6);

  // titles
  const title = kit.label(scene, "LLOYD'S BUILDING", [0, TOPY + 34, 0], 10);
  const sub = kit.label(scene, 'London · 1986', [0, TOPY + 21, 0], 5.5);

  const overlays = [lbl60, bubMove, bubOuch, lblGrow, lblPlot, lblCP, warn, lbl12, bubWings, bubDark, bubNext, lblGlass, lbl1928, lblSteel, title, sub];
  overlays.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const SW = 1, SWAP = towers[SW];           // tower whose pod gets swapped and where Gus rides
  const swapPod = SWAP.pods[SWAP.pods.length - 2];
  const gusLift = SWAP.lifts[1];
  const towerPose = (tw, t) => {
    const k = prog(t, T0(8) + 0.2, D(8) * 0.75, ease.inOut);
    const [nx, nz] = tw.T.neat, [fx, fz] = tw.T.fin;
    tw.group.position.set(lerp(nx, fx, k), 0, lerp(nz, fz, k));
    tw.group.rotation.y = lerp(tw.aNeat, tw.aFin, k);
  };
  const wpos = (o, local) => { o.updateWorldMatrix(true, false); return o.localToWorld(local.clone()); };
  // final tower world poses (for cameras)
  const FIN = towers.map(tw => { const [x, z] = tw.T.fin; const a = tw.aFin; return { x, z, h: tw.T.h, out: V3(Math.cos(a), 0, -Math.sin(a)), side: V3(-Math.sin(a), 0, -Math.cos(a)) }; });

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    const dark = t >= T0(9) && t < T0(10) + 0.6 ? prog(t, T0(9) + 0.2, 1.0) * (1 - prog(t, T0(10) + 1.0, 1.2)) : 0;
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.72 * dark);

    // S0 traders on the empty plot + pulsing brief
    const blockOn = t >= T0(1);
    brief.visible = t < T0(1) + 0.6;
    const pulse = 1 + 0.28 * Math.sin((t - 0.4) * 2.4);
    brief.scale.set(pulse, 1, pulse);
    lblGrow.visible = t >= 0.5 && t < T0(1);
    if (lblGrow.visible) { lblGrow.userData.set(Math.cos((t - 0.4) * 2.4) > 0 ? 'GROW' : 'SHRINK'); pop(lblGrow, t, 0.5); }
    const coreR = t < T0(5) ? 5.5 : 0;
    traders.forEach((p, n) => {
      const [vx, vz] = p.userData.v, [x0, z0] = p.userData.p0;
      // bounce inside the floor plate, and off the core while it exists
      let x = x0 + vx * t, z = z0 + vz * t;
      const fx = ((x + 24) % 96 + 96) % 96, fz = ((z + 14) % 56 + 56) % 56;
      x = -24 + (fx < 48 ? fx : 96 - fx); z = -14 + (fz < 28 ? fz : 56 - fz);
      if (coreR && blockOn && Math.abs(x) < coreR + 1 && Math.abs(z) < coreR) { x = Math.sign(x || 1) * (coreR + 1 + Math.abs(Math.sin(t * 3 + n)) * 0.6); }
      p.position.set(x, 0.3 + Math.abs(Math.sin(t * 7 + n)) * 0.15, z);
    });

    // S1 floors drop into place; S3 cutaway; S5 atrium opens
    const cut = t >= T0(3) && t < T0(4);
    levels.forEach((g, L) => {
      const ta = T0(1) + 0.3 + L * 0.28, k = prog(t, ta, 0.45, ease.out);
      g.visible = blockOn && t >= ta && !(cut && L > 0);
      g.position.y = (1 - k) * 18;
    });
    ceilings[0].visible = !cut; arch.visible = t >= T0(5);
    block.visible = blockOn;
    const openK = prog(t, T0(5) + 1.2, 1.6, ease.inOut);
    fills.forEach((f, L) => { f.visible = openK < 0.999 && !(cut && L === 0); f.scale.set(Math.max(0.01, 1 - openK), 1, Math.max(0.01, 1 - openK)); });
    atrium.visible = t >= T0(5) + 2;
    cover.visible = blockOn && (t < T0(10) + 1.2) && levels[NFL - 1].visible;
    cover.position.x = prog(t, T0(10) + 0.2, 1.0, ease.in) * 30;

    // core: grows with the tower, cut short in the x-ray, lifts out (S4), flies to the towers (S5)
    coreP.forEach((m, i) => {
      const grow = prog(t, T0(1) + 0.3, NFL * 0.28 + 0.4, ease.linear);
      m.visible = blockOn && t < T0(5) + 1.6;
      let sy = Math.max(0.01, grow); if (cut) sy = (1.6 * FH) / (TOPY + 4);
      const up = prog(t, T0(4) + 0.1, D(4) + 0.4, ease.out) * 30;
      const fly = prog(t, T0(5) + 0.1, 1.4, ease.inOut);
      const [nx, nz] = TOWERS[i].neat, h = m.userData.home;
      m.position.set(lerp(h.x, nx, fly), up * (1 - fly) + Math.sin(fly * Math.PI) * 14, lerp(h.z, nz, fly));
      const sh = 1 - 0.7 * fly; m.scale.set(sh, sy * (1 - 0.5 * fly), sh);
      m.rotation.y = fly * 2;
    });

    // towers
    towers.forEach((tw, i) => {
      const g0 = T0(5) + 1.1 + i * 0.12, k = prog(t, g0, 1.2, ease.out);
      tw.group.visible = t >= g0;
      tw.group.scale.set(1, Math.max(0.01, k), 1);
      towerPose(tw, t);
      // cranes on from S12
      const ct = T0(12) + 0.15 + (i === SW ? 0 : 0.25 + i * 0.1);
      tw.cr.group.visible = t >= ct;
      if (tw.cr.group.visible) { const kk = prog(t, ct, 0.45, ease.back); tw.cr.group.scale.setScalar(Math.max(0.01, kk)); }
      if (i !== SW) tw.cr.set(0.6 + i + Math.sin(t * 0.4 + i) * 0.8, 7, 4 + Math.sin(t * 0.9 + i) * 2);
      // rust (S11) -> fresh after the swap
      // steel shine ring (S18)
      const rk = clamp((t - (T0(18) + D(18) * 0.45 + i * 0.12)) / (D(18) * 0.45));
      tw.ring.visible = rk > 0 && rk < 1; tw.ring.position.y = rk * tw.T.h;
    });
    const rust = prog(t, T0(11) + 0.3, 1.4) * (1 - prog(t, T0(13) + D(13) * 0.8, 0.6));
    M.pipe.color.copy(PIPE0).lerp(RUST, rust);

    // crane swap on tower SW (S13)
    {
      const cr = SWAP.cr, hp = swapPod.userData.home;
      const lx = hp.x + 1, lz = hp.z, ang = Math.atan2(-lz, lx), reach = Math.hypot(lx, lz);
      const jibY = SWAP.T.h + 7 - 0.7, podTop = 3.4;
      const u = clamp((t - T0(13)) / D(13));
      const a0 = 2.2, sw = ease.inOut(clamp(u / 0.2)), dropK = ease.inOut(clamp((u - 0.2) / 0.15)), lift = ease.inOut(clamp((u - 0.35) / 0.2)), lower = ease.inOut(clamp((u - 0.65) / 0.25));
      const angle = t < T0(13) ? a0 + Math.sin(t) * 0.2 : lerp(a0, ang, sw);
      const restDrop = 4, podDrop = jibY - (hp.y + podTop) - 0.4, upDrop = 3.5;
      let drop = t < T0(13) ? restDrop : lerp(restDrop, podDrop, dropK);
      if (u > 0.35) drop = lerp(podDrop, upDrop, lift);
      if (u > 0.65) drop = lerp(upDrop, podDrop, lower);
      cr.set(angle, t < T0(13) ? 7 : lerp(7, reach, sw), drop);
      const carried = t >= T0(13) && u > 0.35 && u < 0.9;
      swapPod.position.copy(hp); if (carried || (u >= 0.9 && t < T1(13) + 0.1)) swapPod.position.y = jibY - drop - podTop - 0.4;
      if (u >= 0.9 || t >= T1(13)) swapPod.position.copy(hp);
      swapPod.rotation.y = carried ? Math.sin(t * 3) * 0.08 : 0;
      const fresh = t >= T0(13) + D(13) * 0.62 && t < T0(13) + D(13) * 1.25;
      const rusty = t >= T0(11) && t < T0(13) + D(13) * 0.62;
      swapPod.children[0].material = fresh ? M.podNew : rusty ? M.podRust : M.pod;
      if (t >= T0(11) && t < T0(12)) swapPod.position.x = hp.x + Math.sin(t * 30) * 0.12;
    }
    const wp = wpos(SWAP.group, swapPod.userData.home.clone().add(V3(2.6, 6.5, 0)));
    warn.position.copy(wp); show(warn, t, T0(11) + 0.6, T0(12) + 0.2);

    // lifts: always running; light up one by one in S15
    allLifts.forEach((l, n) => {
      let y = (l.h - 7) * 0.5 * (1 - Math.cos(t * 0.55 + l.ph));
      if (l === gusLift && t >= T0(16) - 0.2 && t < T0(17)) y = lerp(6, l.h - 18, prog(t, T0(16) - 0.2, D(16) + 0.2, ease.inOut));
      if (l.tw === towers[0] && t >= T0(14) && t < T0(16)) { const u = clamp((t - T0(14)) / (T0(16) - T0(14))), k = towers[0].lifts.indexOf(towers[0].lifts.find(q => q.car === l.car)); y = lerp(14, 46, ease.inOut(u)) - 3 + (k - 1) * 7 + 5 * Math.sin(t * 1.6 + k * 2.1); }
      l.car.position.y = y;
      l.rider.visible = !(l === gusLift && t >= T0(16) - 0.3 && t < T0(17));
      const lit = t >= T0(15) + 0.4 + n * 0.16 && t < T0(17);
      l.top.material.emissiveIntensity = lit ? 1.2 : 0;
    });
    const nLit = clamp(Math.floor((t - T0(15) - 0.4) / 0.16) + 1, 0, 12);
    lbl12.visible = t >= T0(15) + 0.4 && t < T0(16);
    if (lbl12.visible) { lbl12.userData.set(nLit >= 12 ? '12 GLASS LIFTS' : `${nLit}`); pop(lbl12, t, T0(15) + 0.4); }
    const f1 = FIN[0]; lbl12.position.set(f1.x + f1.side.x * 6 + f1.out.x * 4, 34, f1.z + f1.side.z * 6 + f1.out.z * 4);

    // Gus: in the glass lift (S16), on the crane at the end (S19-S20)
    gus.visible = false;
    if (t >= T0(16) - 0.2 && t < T0(17)) {
      gus.visible = true;
      const p = wpos(gusLift.car, V3(0, 0.3, 0));
      gus.position.copy(p); gus.rotation.y = SWAP.group.rotation.y + Math.PI * 0.5 + Math.sin(t * 2.2) * 0.25; gus.userData.flap(t, false);
      bubWings.position.copy(p).add(V3(0, 2.4, 0)); show(bubWings, t, T0(16) + 1.6, T0(17));
    } else bubWings.visible = false;
    const jibTip = () => wpos(SWAP.cr.jib, V3(9.5, 0.45, 0));
    if (t >= T0(19) + 0.8) {
      gus.visible = true;
      const tip = jibTip(), k = prog(t, T0(19) + 0.8, 1.8, ease.out);
      gus.position.set(tip.x + lerp(-30, 0, k), tip.y + lerp(22, 0, k), tip.z + lerp(-30, 0, k));
      gus.rotation.y = SWAP.cr.jib.rotation.y + SWAP.group.rotation.y + Math.PI / 2 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0);
      gus.userData.flap(t, k < 0.98);
      bubNext.position.copy(tip).add(V3(0.6, 2.6, 0)); show(bubNext, t, T0(20) + 0.5, 1e9);
    } else bubNext.visible = false;

    // atrium beats
    kit.growRod(dim60, t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.3, 1.4, ease.out) : 0);
    show(lbl60, t, T0(6) + 1.2, T0(7));
    galleryPeople.forEach((p, n) => { p.position.y = Math.floor(n / 4 + 1) * FH + Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    bubDark.position.set(5, 3.4, 1); show(bubDark, t, T0(9) + 1.0, T0(10));

    // x-ray bubbles (S3)
    bubMove.position.set(-7.5, 3.2, -6.5); show(bubMove, t, T0(3) + 0.8, T0(4));
    bubOuch.position.set(7.5, 3.2, 6.5); show(bubOuch, t, T0(3) + 2.0, T0(4));

    // plot outline draws (S7), label
    outline.forEach((r, i) => kit.growRod(r, t >= T0(7) && t < T0(9) ? prog(t, T0(7) + 0.3 + i * 0.2, 0.35) : 0));
    show(lblPlot, t, T0(7) + 1.0, T0(8));

    // vault (S10)
    ribs.forEach((r, i) => { const k = prog(t, T0(10) + 0.6 + i * 0.12, 0.4, ease.back); r.visible = t >= T0(10) + 0.6 + i * 0.12; r.scale.setScalar(Math.max(0.01, k)); });
    vGlassMat.opacity = 0.45 * prog(t, T0(10) + 2.0, 0.8); vault.children.filter(c => c.material === vGlassMat).forEach(c => (c.visible = t >= T0(10) + 2.0));
    show(lblCP, t, T0(10) + 2.2, T0(11));

    // triple glazing (S17)
    section.visible = t >= T0(17) && t < T0(18);
    if (section.visible) air.forEach(a => {
      const u = ((t - T0(17)) * 0.32 + a.ph) % 1, y0 = a.L * FH, top = (a.L + 1) * FH - 1.2, zi = -11, zc = -BZ - 0.35;
      let p;
      if (u < 0.25) p = V3(a.x, lerp(y0 + 0.8, top, u / 0.25), zi + 2);
      else if (u < 0.5) p = V3(a.x, top, lerp(zi + 2, zc, (u - 0.25) / 0.25));
      else p = V3(a.x, lerp(top, y0 + 0.4, (u - 0.5) / 0.5), zc - ((u * 7) % 1 < 0.5 ? 0 : 0.7));
      a.m.position.copy(p);
    });
    show(lblGlass, t, T0(17) + 0.8, T0(18));

    // arch + steel (S18)
    show(lbl1928, t, T0(18) + 1.4, T0(18) + D(18) * 0.5);
    show(lblSteel, t, T0(18) + D(18) * 0.55, T0(19));

    show(title, t, T0(19) + 0.5, T0(20) + 0.2);
    show(sub, t, T0(19) + 1.0, T0(20) + 0.2);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const F = FIN, f1 = F[0], f2 = F[SW], PY = swapPod.userData.home.y + 2;
  const at = (f, o, y, s = 0) => [f.x + f.out.x * o + f.side.x * s, y, f.z + f.out.z * o + f.side.z * s];
  dir.follow(0, (t, u) => ({ pos: [lerp(-78, -12, u), lerp(3.4, 11, u), lerp(-61, -44, u)], look: [lerp(-36, 0, u), lerp(2.5, 3, u), lerp(-46, -6, u)] }))                     // S0 down Leadenhall St to the traders
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 120, radius2: 78, height: 62, height2: 66, a0: Math.PI - 0.7, a1: Math.PI + 0.5, lookY: 26 }, ease: ease.linear, push: 0 })    // S1 tower rises
    .add({ t0: T0(2), from: { pos: [-30, 50, -50], look: [-12, 40, -4] }, to: { pos: [6, 46, -50], look: [16, 36, -4] }, ease: ease.linear, push: 0, drift: 0 })                              // S2 push in
    .add({ t0: T0(3), from: { pos: [-38, 30, -40], look: [0, 1, -2] }, to: { pos: [-12, 16, -32], look: [2, 1, 0] }, drift: 0.4 })                                                // S3 cutaway
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 118, radius2: 132, height: 62, height2: 88, a0: Math.PI - 0.5, a1: Math.PI + 0.55, lookY: 32 }, push: 0 })  // S4-5 core out, towers up
    .follow(T0(6), (t, u) => ({ pos: [lerp(-8, 3, u), lerp(2.2, 9, u), lerp(-4.5, 3, u)], look: [lerp(8, 2, u), lerp(20, 30, u), lerp(2, -1, u)] }))                                // S6 atrium looking up
    .add({ t0: T0(7), from: { pos: [30, 215, -150], look: [0, 0, -12] }, to: { pos: [-10, 150, -105], look: [0, 0, -6] }, drift: 0.5 })                               // S7 plot from above
    .add({ t0: T0(8), from: { pos: [95, 78, -100], look: [20, 14, -18] }, to: { pos: [30, 66, -108], look: [0, 16, -14] }, drift: 0.3 })                               // S8 towers squeeze in
    .follow(T0(9), (t, u) => ({ pos: [lerp(-10, -6, u), lerp(9, 11, u), lerp(4.5, -2, u)], look: [lerp(8, 10, u), lerp(7, 5, u), lerp(-3, 2, u)] }))                     // S9 dark atrium
    .add({ t0: T0(10), orbit: { center: [0, TOPY, 0], radius: 44, radius2: 34, height: 20, height2: 11, a0: Math.PI - 1.0, a1: Math.PI - 0.1, lookY: 3 }, push: 0 })    // S10 vault
    .add({ t0: T0(11), from: { pos: at(f2, 24, PY - 4, -8), look: at(f2, 2, PY - 2, 0) }, to: { pos: at(f2, 15, PY + 2, 3), look: at(f2, 2, PY, 0) }, push: 0.04 })                 // S11 rusty pipes
    .add({ t0: T0(12), from: { pos: at(f2, 26, f2.h + 2, -14), look: at(f2, 2, f2.h - 2, 0) }, to: { pos: at(f2, 20, f2.h + 12, 10), look: at(f2, 2, f2.h - 1, 0) } })   // S12-13 crane swap
    .follow(T0(14), (t, u) => ({ pos: at(f1, 12, lerp(14, 46, ease.inOut(u)), 30), look: at(f1, 0, lerp(18, 42, ease.inOut(u)), 6) }))                                // S14-15 glass lifts
    .follow(T0(16), (t, u) => { const p = wpos(gusLift.car, V3(0, 1.4, 0)); const s = f2.side, o = f2.out; return { pos: [p.x + s.x * 7 + o.x * 3, p.y + 2, p.z + s.z * 7 + o.z * 3], look: [p.x, p.y + 0.8, p.z] }; })   // S16 Gus rides
    .add({ t0: T0(17), from: { pos: [-15, 11, -33], look: [-4, 10, -18] }, to: { pos: [9, 10, -29], look: [4, 10.5, -18] }, ease: ease.linear, push: 0, drift: 0.15 })                              // S17 triple glass
    .follow(T0(18), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-8, -14, k), lerp(5, 58, k), lerp(-66, -82, k)], look: [lerp(-14, -34, k), lerp(9, 44, k), lerp(-47, -32, k)] }; })   // S18 arch -> steel
    .follow(T0(19), (t, u) => {                                                                                                                                           // S19-20 golden hero -> Gus
      const a = lerp(Math.PI - 1.1, Math.PI + 0.1, u), r = lerp(150, 16, ease.inOut(u)), tip = wpos(SWAP.cr.jib, V3(9.5, 0.45, 0));
      const look = V3(0, 40, 0).lerp(tip, ease.inOut(clamp((u - 0.35) / 0.65)));
      const c = V3(0, 0, 0).lerp(tip, ease.inOut(clamp((u - 0.35) / 0.65)));
      return { pos: [c.x + Math.sin(a) * r, lerp(70, tip.y + 4, ease.inOut(u)), c.z + Math.cos(a) * r], look: look.toArray() };
    });
  const W = words || [];
  const word = (re, after = 0) => (W.find(w => re.test(w.w) && w.s >= after) || {}).s;
  dir.punch([T0(2), T0(4), T0(12), T0(14), word(/sixty/i), word(/twelve/i), word(/eighty/i), word(/thirty/i), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(3) + 0.8, T0(6) + 1.2, T0(7) + 1.0, T0(10) + 2.2, T0(11) + 0.6, T0(15) + 0.4, T0(16) + 1.6, T0(17) + 0.8, T0(18) + 1.4, T0(18) + D(18) * 0.55, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 2.2, type: 'thud' }, { t: T0(13) + D(13) * 0.9, type: 'thud' }, { t: T0(12) + 0.15, type: 'ding' }, { t: T0(10) + 1.9, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: key shots must see their subject
  const occ = []; [block, ...towers.map(t => t.group)].forEach(g => g.traverse(x => x.isMesh && x.material !== M.glass && x.material !== M.rail && occ.push(x)));
  const check = (name, tt, target) => { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.5)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  check('S11 pipes', T0(11) + 1, at(f2, 2, 48, 0));
  check('S13 crane', T0(13) + 1, at(f2, 2, f2.h, 0));
  check('S15 lifts', T0(15) + 1, at(f1, 0, 30, 7.6));
  console.error(`lloyds: ${towers.length} towers, ${allLifts.length} lifts`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

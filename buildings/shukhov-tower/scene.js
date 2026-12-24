// Shukhov Radio Tower (Moscow) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, SEC_H, RADII, TWIST, makeSection, heavyTower, tram, winch, barGeo, setSeg, radiusAt } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: a Moscow block around the radio yard ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(66, 48), kit.mat(0xcfc6b4)); yard.rotation.x = -Math.PI / 2; yard.position.y = 0.02; yard.receiveShadow = true; scene.add(yard);
  const found = new THREE.Mesh(new THREE.TorusGeometry(20, 1.2, 6, 48), kit.mat(P.concrete)); found.rotation.x = Math.PI / 2; found.position.y = 0.3; scene.add(found);
  // roads: A along x at z = 90 (trams), B along z at x = -95 (cars)
  kit.box(scene, [3000, 0.1, 16], 0x6b6e72, [0, 0, 90]);
  for (const z of [86, 94]) for (const dz of [-0.7, 0.7]) kit.box(scene, [3000, 0.12, 0.2], 0x3d3f42, [0, 0.02, z + dz]);
  kit.box(scene, [14, 0.1, 3000], 0x6b6e72, [-95, 0, 0]);
  kit.city(scene, [-430, 100, 430, 430], { seed: 21, minH: 10, maxH: 38, cell: 22, fill: 0.85 });
  kit.city(scene, [-430, -430, -105, 80], { seed: 22, minH: 10, maxH: 34, cell: 22, fill: 0.85 });
  kit.city(scene, [78, -430, 430, 80], { seed: 23, minH: 10, maxH: 34, cell: 22, fill: 0.85 });
  kit.city(scene, [-85, -430, 78, -82], { seed: 24, minH: 10, maxH: 30, cell: 22, fill: 0.8 });
  // radio station building (brick) and trees
  kit.box(scene, [34, 12, 14], 0xa65a45, [44, 0, -58]);
  kit.box(scene, [35, 1, 15], 0x7d3f30, [44, 12, -58]);
  for (let x = 30; x <= 58; x += 4.5) kit.box(scene, [2, 3, 14.2], 0x3a4a58, [x, 5, -58]);
  const rT = rng(9);
  for (let i = 0; i < 40; i++) { const a = rT() * Math.PI * 2, r = 50 + rT() * 12; if (Math.abs(Math.sin(a)) > 0.75 && Math.sin(a) > 0) continue; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 1 + rT() * 0.6); }
  for (let x = -300; x < 300; x += 14) kit.tree(scene, [x, 0, 103], 1.1);

  // traffic: trams on road A, cars on road B
  const trams = [0, 1, 2, 3].map(n => ({ g: tram(kit, scene), z: n % 2 ? 94 : 86, v: n % 2 ? -11 : 10, x0: [300, 380, 620, 700][n] }));
  on(t => trams.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), x: n % 2 ? -92 : -98, v: n % 2 ? 12 : -10, z0: n * 80 });
  on(t => cars.forEach(c => { const z = -400 + (((c.z0 + c.v * t) % 800) + 800) % 800; c.g.position.set(c.x, 0, z); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // people walking along the pavement and in the yard
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: 99 + (n % 3) * 1.2, v: (n % 2 ? 1 : -1) * (1.3 + (n % 4) * 0.25), x0: n * 23 });
  on(t => walkers.forEach(w => { w.p.position.set(-200 + (((w.x0 + w.v * t) % 400) + 400) % 400, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); }));
  const yardFolk = kit.crowd(scene, 26, [-40, 30, 40, 62], 0, 5);
  on(t => yardFolk.forEach((p, n) => { const a = t * 0.12 * (n % 2 ? 1 : -1) + n; p.position.set(Math.cos(a) * (38 + (n % 5) * 3.5), 0, Math.sin(a) * (38 + (n % 5) * 3.5)); }));

  // ---------------- the steel piles (S0 small pile, S3 comparison) ----------------
  const SP = V(18, 0, 58), BP = V(-20, 0, 58);
  const smallPile = new THREE.Group(); smallPile.position.copy(SP); scene.add(smallPile);
  for (let i = 0; i < 7; i++) { const b = kit.box(smallPile, [9, 0.45, 0.45], 0x7d858d, [0, (i % 3) * 0.45, (i - 3) * 0.6]); b.rotation.y = (i % 2 ? 0.08 : -0.05); }
  const bigBeams = [], rB = rng(73);
  for (let L = 0; L < 9; L++) for (let k = 0; k < 15 - L; k++) {
    const b = kit.box(scene, [22 - L * 2, 1.6, 1.6], 0x6e4d3c, [BP.x, 0, BP.z + (k - (14 - L) / 2) * 1.0]); b.userData.y0 = L * 1.6; b.rotation.y = (rB() - 0.5) * 0.06; b.visible = false; bigBeams.push(b);
  }
  const lblNone = kit.label(scene, 'STEEL: ALMOST NONE', [SP.x - 2, 6, SP.z], 4.2); lblNone.visible = false;
  const lbl7300 = kit.label(scene, '7,300 t', [BP.x, 19, BP.z], 6); lbl7300.visible = false;
  const lbl240 = kit.label(scene, '240 t', [SP.x, 7, SP.z], 6); lbl240.visible = false;

  // ---------------- heavy "copy the Eiffel Tower" tower ----------------
  const heavy = heavyTower(scene, kit); heavy.visible = false;

  // ---------------- the Shukhov tower: six hyperboloid sections ----------------
  const barMat = kit.mat(0xffffff, { unique: true, roughness: 0.6, metalness: 0.2 });
  const ringMat = kit.mat(0x6f777f, { unique: true, roughness: 0.6, metalness: 0.2 });
  const secs = [];
  for (let j = 0; j < 6; j++) {
    const s = makeSection(scene, { rb: RADII[j], rt: RADII[j + 1], mat: barMat, ringMat, w: 0.5 - j * 0.04 });
    s.group.position.y = j * SEC_H; s.group.visible = false; secs.push(s);
  }
  const sec0 = secs[0];
  // twist markers on the top ring of section 0 (show the ring turning)
  const tabs = new THREE.Group(); tabs.position.y = SEC_H; sec0.group.add(tabs);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const b = kit.box(tabs, [1.6, 1.6, 1.6], P.accent, [Math.cos(a) * RADII[1], -0.8, Math.sin(a) * RADII[1]]); b.material = kit.mat(P.accent, { emissive: P.accent, emissiveIntensity: 0.3 }); }
  const lblTwist = kit.label(scene, 'TWIST', [0, SEC_H + 7, 0], 4.5); lblTwist.visible = false;
  const lblHyp = kit.label(scene, 'HYPERBOLOID', [0, SEC_H + 9, 0], 5.5); lblHyp.visible = false;
  // mast to the 160 m tip
  const mastM = kit.mat(0x6f777f);
  const mast = new THREE.Group(); mast.position.y = 6 * SEC_H; scene.add(mast);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, m = new THREE.Mesh(barGeo, mastM); setSeg(m, V(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4), V(Math.cos(a) * 0.4, 10, Math.sin(a) * 0.4), 0.35); mast.add(m); }
  const mastRing = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.2, 4, 20), mastM); mastRing.rotation.x = Math.PI / 2; mastRing.position.y = 5; mast.add(mastRing);
  mast.visible = false;

  // ---------------- wind: solid tube + streaks ----------------
  const tubeMat = kit.mat(0xb9bfc5, { unique: true, transparent: true });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(RADII[1] + 0.3, RADII[0] + 0.3, SEC_H, 40, 1, true), tubeMat);
  tube.geometry.translate(0, SEC_H / 2, 0); tube.castShadow = true; tube.material.side = THREE.DoubleSide; scene.add(tube); tube.visible = false;
  const streaks = [], rW = rng(31);
  const streakM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6, unique: true });
  for (let n = 0; n < 46; n++) { const m = kit.box(scene, [10, 0.5, 0.5], 0, [0, 0, 0], { material: streakM, center: true }); m.castShadow = false; streaks.push({ m, y: 1.5 + rW() * 22, z: (rW() - 0.5) * 34, x0: rW() * 160, v: 38 + rW() * 14 }); m.visible = false; }
  const lblWind = kit.label(scene, 'WIND →', [-30, 29, 0], 6); lblWind.visible = false;

  // ---------------- S11-S12: dimension, ghost 350 m sketch ----------------
  const dim = new THREE.Mesh(barGeo, kit.mat(P.accent, { emissive: P.accent, emissiveIntensity: 0.4 })); setSeg(dim, V(0, 0, 0), V(0, SEC_H, 0), 0.5); dim.position.set(RADII[0] + 4, 0, 6); scene.add(dim); dim.visible = false;
  const lbl25 = kit.label(scene, '25 m', [RADII[0] + 12, SEC_H / 2, 6], 7); lbl25.visible = false;
  const ghostMat = kit.mat(0x7fb6ff, { unique: true, transparent: true, opacity: 0.35, emissive: 0x3b7bd6, emissiveIntensity: 0.4 });
  ghostMat.depthWrite = false;
  const ghost = new THREE.Group(); scene.add(ghost); const GS = 350 / (9 * SEC_H); ghost.scale.setScalar(GS); ghost.visible = false;
  for (let j = 0; j < 9; j++) { const s = makeSection(ghost, { rb: RADII[j], rt: RADII[j + 1], mat: ghostMat, ringMat: ghostMat, w: 0.5, rings: [0, 1] }); s.group.position.y = j * SEC_H; s.A.castShadow = s.B.castShadow = false; }
  const lbl350 = kit.label(scene, '350 m · 9 SECTIONS', [0, 372, 0], 7); lbl350.visible = false;
  const lblSix = kit.label(scene, 'ONLY 6', [0, 190, 0], 40); lblSix.visible = false;

  // ---------------- S13: the crane you don't have ----------------
  const cr = kit.crane(scene, [62, 34], 165, 60); cr.group.visible = false;
  const lblNoCrane = kit.label(scene, 'NO CRANES', [30, 122, 30], 12, { color: '#ff5a3c', stroke: '#ffffff' });
  const lblNoScaf = kit.label(scene, 'NO SCAFFOLDING', [30, 94, 30], 12, { color: '#ff5a3c', stroke: '#ffffff' });
  lblNoCrane.visible = lblNoScaf.visible = false;

  // ---------------- S14-S17: telescopic lift with five wooden winches ----------------
  const LIFT0 = T0(15) + 0.2, LIFT1 = T1(17) - 0.15, SLOT = (LIFT1 - LIFT0) / 5;
  const liftK = (j, t) => (j < 1 ? 1 : prog(t, LIFT0 + (j - 1) * SLOT, SLOT * 0.82, ease.inOut));
  const winchAng = [0, 1, 2, 3, 4].map(k => 0.35 + k * Math.PI * 2 / 5);
  const winches = winchAng.map(() => winch(kit, scene));
  const winchPads = winchAng.map(() => kit.box(scene, [3.2, 0.3, 2.4], 0x8a8f96, [0, 0, 0], { center: true }));
  const cableM = kit.mat(0x2b2b2b);
  const cables = winchAng.map(() => { const m = new THREE.Mesh(barGeo, cableM); scene.add(m); return m; });
  const lblWinch = kit.label(scene, '5 WOODEN WINCHES', [0, 0, 0], 3.4); lblWinch.visible = false;
  const lblTele = kit.label(scene, 'LIKE A TELESCOPE', [0, 0, 0], 5.5); lblTele.visible = false;
  // which section is lifting at time t (1..5), and which is the highest one already placed
  const lifting = t => { for (let j = 1; j <= 5; j++) if (liftK(j, t) < 1) return j; return 6; };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const gusBub = kit.bubble(scene, 'I built this!', [0, 0, 0], 2.6); gusBub.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextBub.visible = false;

  // ---------------- S19: rust and swapped bars ----------------
  const rust = new THREE.Color(0xb5542a), steel = new THREE.Color(0x7d858d), fresh = new THREE.Color(0xb8c4cc);
  const rR = rng(19), rustBars = [];
  for (let j = 0; j < 3; j++) for (const fam of ['A', 'B']) for (let i = 0; i < secs[j].n; i++) if (rR() < 0.42) rustBars.push({ j, fam, i, d: rR(), swap: rR() < 0.35 });
  const lblSwap = kit.label(scene, 'SWAP OR SAVE?', [0, 0, 0], 4.2); lblSwap.visible = false;

  // ---------------- titles ----------------
  const title = kit.label(scene, 'SHUKHOV TOWER', [0, 188, 0], 24); title.visible = false;
  const lbl160 = kit.label(scene, '160 m', [0, 176, 0], 20); lbl160.visible = false;

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const secTopY = j => (j + 1) * SEC_H;

  // S12 camera: climb the 350 m ghost, then drop back to the real six sections (shared with the label)
  const s12cam = (t, u) => {
    const u1 = clamp(u / 0.6), k1 = ease.inOut(u1), a = lerp(0.4, 1.5, u1) + 0.5 * clamp((u - 0.6) / 0.4);
    let r = lerp(55, 95, k1), y = lerp(15, 330, k1), ly = lerp(60, 345, k1);
    const k2 = ease.inOut(clamp((u - 0.58) / 0.22));
    r = lerp(r, 120, k2); y = lerp(y, 150, k2); ly = lerp(ly, 150, k2);
    return { pos: [Math.cos(a) * r, y, Math.sin(a) * r], look: [0, ly, 0] };
  };
  const u12 = t => clamp((t - T0(12)) / (T0(13) - T0(12)));

  // ---------------- timeline ----------------
  let lastRustState = -1;
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // S0-S3 piles
    smallPile.visible = t < T0(4) + 0.9;
    showPop(lblNone, t, 1.4, T0(1));
    const pileOn = t >= T0(3) && t < T0(4);
    bigBeams.forEach((b, n) => { const ta = T0(3) + 0.3 + n * 0.022; b.visible = pileOn && t > ta; b.position.y = b.userData.y0 + 30 * (1 - prog(t, ta, 0.3, ease.in)); });
    showPop(lbl7300, t, T0(3) + 1.2, T0(4));
    showPop(lbl240, t, T0(3) + 3.0, T0(4));

    // S1-S4 heavy tower rises, creaks, sinks
    heavy.visible = t >= T0(1) && t < T0(4) + 1.6;
    if (heavy.visible) {
      const rise = prog(t, T0(1) + 0.15, 1.8, ease.out), sink = prog(t, T0(4), 1.4, ease.in);
      heavy.scale.y = Math.max(0.001, rise); heavy.position.y = -150 * sink;
      const creak = t >= T0(2) + 0.3 && t < T0(3) ? Math.sin(t * 30) * 0.012 * (1 - prog(t, T0(2) + 0.3, 0.9)) : 0;
      heavy.rotation.z = creak;
    }

    // Shukhov sections
    const stackOn = t >= T0(11);
    secs.forEach((s, j) => { s.group.visible = j === 0 ? t >= T0(4) + 0.5 : stackOn; });
    // S4-S7: section 0 assembly. bars fly in from the pile, twist, second family grows, rings pop
    if (t < T0(11)) {
      const fly = i => prog(t, T0(4) + 0.6 + (i / sec0.n) * 1.6, 0.8, ease.out);
      for (let i = 0; i < sec0.n; i++) {
        const k = fly(i), th = i / sec0.n * Math.PI * 2;
        const fin = V(RADII[0] * Math.cos(th), 0, RADII[0] * Math.sin(th));
        sec0.offA[i] = k >= 1 ? null : SP.clone().sub(fin).multiplyScalar(1 - k).add(V(0, Math.sin(k * Math.PI) * 12, 0));
      }
      const phi = TWIST * prog(t, T0(6) + 0.4, D(6) - 0.5, ease.inOut);
      const kB = prog(t, T0(7) + 0.2, 1.6, ease.out);
      sec0.update(phi, 1, kB);
      tabs.rotation.y = -phi;
      // ring radii follow the twist
      sec0.rings.forEach(r => { const s = r.userData.s; const r0 = radiusAt(RADII[0], RADII[1], TWIST, s), rn = radiusAt(RADII[0], RADII[1], phi, s); r.scale.set(rn / r0, rn / r0, 1); r.visible = s === 0 || s === 1 || t > T0(7) + 1.2 + s; });
    } else if (sec0.offA.some(x => x)) { sec0.offA.fill(null); }
    tabs.visible = t >= T0(5) && t < T0(8);
    showPop(lblTwist, t, T0(6) + 0.5, T0(7));
    showPop(lblHyp, t, T0(7) + 0.4, T0(8));

    // S8-S10 wind
    const solid = t >= T0(8) && t < T0(10) + 0.4;
    tube.visible = solid;
    if (solid) { const f = prog(t, T0(9) + 0.1, 0.8); tubeMat.opacity = 1 - f; tubeMat.depthWrite = f < 0.5; tube.rotation.z = Math.sin((t - T0(8)) * 9) * 0.035 * (1 - f); }
    const windOn = t >= T0(8) && t < T0(11);
    streaks.forEach(s => {
      s.m.visible = windOn; if (!windOn) return;
      let x = -80 + ((s.x0 + s.v * (t - T0(8))) % 160);
      if (t < T0(10)) { const r = radiusAt(RADII[0], RADII[1], TWIST, s.y / SEC_H) + 3.5; const edge = -Math.sqrt(Math.max(0, r * r - s.z * s.z)); if (Math.abs(s.z) < r && x > edge) { x = edge; s.m.visible = false; } }
      s.m.position.set(x, s.y, s.z);
    });
    showPop(lblWind, t, T0(8) + 0.2, T0(9));

    // S11 stack: sections drop into place; S14+ telescopic lift
    for (let j = 1; j < 6; j++) {
      const s = secs[j];
      if (t < T0(14)) { const ta = T0(11) + 0.3 + (j - 1) * 0.55; s.group.position.y = j * SEC_H + 45 * (1 - prog(t, ta, 0.45, ease.in)); s.group.visible = stackOn && t >= ta - 0.05; }
      else s.group.position.y = lerp(0.3, j * SEC_H, liftK(j, t));
    }
    vis(dim, t, T0(11) + 0.2, T0(12)); showPop(lbl25, t, T0(11) + 0.5, T0(12));
    // S12 ghost sketch
    const gOn = t >= T0(12) + 0.2 && t < T0(13);
    ghost.visible = gOn; ghostMat.opacity = 0.35 * prog(t, T0(12) + 0.2, 0.6) * (1 - prog(t, T0(12) + D(12) * 0.62, 0.6));
    lbl350.position.set(0, s12cam(t, u12(t)).look[1] + 14, 0); showPop(lbl350, t, T0(12) + D(12) * 0.25, T0(12) + D(12) * 0.6);
    showPop(lblSix, t, T0(12) + D(12) * 0.65, T0(13));
    // S13 crane
    cr.group.visible = t >= T0(13) && t < T0(14);
    if (cr.group.visible) { const up = prog(t, T0(13), 0.8, ease.out), fall = prog(t, T0(13) + D(13) * 0.55, 1.2, ease.in); cr.group.scale.y = Math.max(0.01, up); cr.group.rotation.z = fall * 1.2; cr.aim(30, 100, 0); }
    showPop(lblNoCrane, t, T0(13) + 0.9, T0(14));
    showPop(lblNoScaf, t, T0(13) + 2.0, T0(14));

    // winches on the highest placed ring, cables to the rising section
    const L = lifting(t), wOn = t >= T0(14) && t < T0(18);
    const jTop = Math.min(L, 5), baseY = jTop * SEC_H, rr = RADII[jTop] + 2.2;
    winches.forEach((w, k) => {
      w.visible = winchPads[k].visible = wOn; if (!wOn) { cables[k].visible = false; return; }
      const a = winchAng[k];
      w.position.set(Math.cos(a) * rr, baseY + 0.3, Math.sin(a) * rr); w.rotation.y = -a + Math.PI / 2;
      winchPads[k].position.set(Math.cos(a) * rr, baseY + 0.15, Math.sin(a) * rr); winchPads[k].rotation.y = -a + Math.PI / 2;
      const ys = L <= 5 ? secs[L].group.position.y : baseY;
      w.userData.drum.rotation.z = -ys * 0.9;
      cables[k].visible = L <= 5 && baseY - ys > 0.3;
      if (cables[k].visible) setSeg(cables[k], V(Math.cos(a) * rr, baseY + 1.9, Math.sin(a) * rr), V(Math.cos(a) * RADII[L], ys, Math.sin(a) * RADII[L]), 0.12);
    });
    const wa = winchAng[0];
    lblWinch.position.set(Math.cos(wa) * (rr + 1), baseY + 6, Math.sin(wa) * (rr + 1)); showPop(lblWinch, t, T0(16) + 0.4, T0(17));
    lblTele.position.set(0, secs[Math.min(L, 5)].group.position.y + SEC_H + 6, 0); showPop(lblTele, t, T0(15) + D(15) * 0.55, T0(16));

    // S18 mast
    mast.visible = t >= T0(18); mast.scale.y = Math.max(0.01, prog(t, T0(18) + 0.2, 0.8, ease.back));

    // S19 rust: bars rust, then some slide out and come back new
    const rk = t >= T0(19) && t < T0(20) ? 1 : 0;
    if (rk || lastRustState) {
      for (const b of rustBars) {
        const s = secs[b.j], m = b.fam === 'A' ? s.A : s.B, off = b.fam === 'A' ? s.offA : s.offB;
        let col = steel, o = null;
        if (rk) {
          const rr2 = prog(t, T0(19) + 0.3 + b.d * 1.6, 0.6);
          col = steel.clone().lerp(rust, rr2);
          if (b.swap) {
            const t2 = T0(19) + D(19) * 0.45 + b.d * 0.8, out = prog(t, t2, 0.5, ease.inOut), back = prog(t, t2 + 0.9, 0.6, ease.out);
            const th = b.i / s.n * Math.PI * 2; o = V(Math.cos(th), 0, Math.sin(th)).multiplyScalar(6 * (out - back)).add(V(0, 4 * (out - back), 0));
            if (back > 0) col = fresh;
          }
        }
        m.setColorAt(b.i, col); off[b.i] = o;
      }
      secs.slice(0, 3).forEach(s => { s.A.instanceColor.needsUpdate = s.B.instanceColor.needsUpdate = true; s.update(); });
      lastRustState = rk;
    }
    lblSwap.position.set(0, 40, 0); showPop(lblSwap, t, T0(19) + D(19) * 0.5, T0(20));

    // Gus: lands on the heavy tower (S2), rides a lift (S17), lands on top (S21)
    let gusOn = false;
    if (t >= T0(2) - 0.2 && t < T0(3)) {
      gusOn = true; const k = prog(t, T0(2) - 0.2, 0.9, ease.out);
      gus.position.set(lerp(40, 14, k), 31 + lerp(14, 0, k), lerp(50, 24.5, k)); gus.rotation.y = -0.6; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const j = Math.min(lifting(t), 5), s = secs[j], a = 0.9;
      const k = prog(t, T0(17), 0.8, ease.out), y = s.group.position.y + SEC_H + 0.55, r = RADII[j + 1];
      gus.position.set(Math.cos(a) * r + lerp(14, 0, k), y + lerp(10, 0, k), Math.sin(a) * r + lerp(10, 0, k)); gus.rotation.y = -a; gus.userData.flap(t, k < 0.98);
      gusBub.position.set(gus.position.x + 0.5, gus.position.y + 2.2, gus.position.z + 0.3);
    } else if (t >= T0(21)) {
      gusOn = true; const k = prog(t, T0(21), 0.6, ease.out), a = 0.9, r = RADII[6];
      gus.position.set(Math.cos(a) * r + lerp(20, 0, k), 6 * SEC_H + 0.55 + lerp(12, 0, k), Math.sin(a) * r + lerp(16, 0, k)); gus.rotation.y = -a + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      nextBub.position.set(gus.position.x + 0.5, gus.position.y + 2.2, gus.position.z + 0.3);
    }
    gus.visible = gusOn;
    showPop(gusBub, t, T0(17) + 1.2, T0(18));
    showPop(nextBub, t, T0(21) + 0.9, 1e9);

    // titles
    showPop(title, t, T0(20) + 1.6, T0(21));
    showPop(lbl160, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const gusA = 0.9;
  dir.add({ t0: 0, from: { pos: [-88, 2.2, 99.5], look: [-40, 3, 84] }, to: { pos: [4, 6, 97], look: [SP.x, 3, SP.z] }, ease: ease.linear, push: 0, drift: 0.25 })                                     // S0 street, tram, tiny pile
    .add({ t0: T0(1), from: { pos: [70, 6, 110], look: [0, 40, 0] }, to: { pos: [95, 50, 120], look: [0, 60, 0] } })                                                                                 // S1 heavy tower rises
    .add({ t0: T0(2), from: { pos: [40, 42, 62], look: [14, 32, 24] }, to: { pos: [24, 35, 40], look: [14, 32, 24] }, push: 0.05, drift: 0.3 })                                                      // S2 Gus lands
    .add({ t0: T0(3), from: { pos: [-26, 16, 100], look: [-6, 6, 58] }, to: { pos: [20, 19, 100], look: [0, 6, 58] }, drift: 0.2 })                                                                   // S3 piles
    .add({ t0: T0(4), from: { pos: [60, 30, 85], look: [5, 10, 20] }, to: { pos: [34, 7, 36], look: [0, 12, 0] }, drift: 0.35 })                                                                     // S4-S5 bars fly in
    .add({ t0: T0(6), from: { pos: [12, 34, 30], look: [0, 18, 0] }, to: { pos: [26, 22, 26], look: [0, 14, 0] }, push: 0.05, drift: 0.5 })                                                         // S6 twist
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 48, radius2: 38, height: 8, height2: 26, a0: 0.2, a1: 1.7, lookY: 16 }, push: 0 })                                                        // S7 hyperboloid
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 66, radius2: 34, height: 10, height2: 8, a0: -0.7, a1: 0.9, lookY: 13 }, push: 0, drift: 0 })                                               // S8-S10 wind
    .add({ t0: T0(11), from: { pos: [60, 8, 70], look: [0, 18, 0] }, to: { pos: [150, 120, 190], look: [0, 80, 0] }, drift: 0.3 })                                                                   // S11 stack
    .add({ t0: T0(13), from: { pos: [120, 50, 140], look: [30, 100, 10] }, to: { pos: [72, 95, 82], look: [30, 105, 10] }, drift: 0.6 })                                                           // S13 no crane
    .add({ t0: T0(14), from: { pos: [34, 2.5, 30], look: [0, 28, 0] }, to: { pos: [26, 3, 20], look: [0, 50, 0] }, ease: ease.linear, push: 0, drift: 0.6 });                                    // S14-S15 inside, looking up
  // S12 ghost sketch: climb the 350 m ghost, then drop back to the real six sections
  dir.follow(T0(12), (t, u) => s12cam(t, u));
  // S16-S17 one continuous follow: close on a winch, then onto Gus riding the rising section
  const camWinch = (t, u) => {
    const j = Math.min(lifting(t), 5), y = j * SEC_H, a = winchAng[0] + lerp(-0.35, 0.25, u), r = RADII[j] + 2.2;
    return { pos: V(Math.cos(a) * (r + 13), y + lerp(7, 3.5, u), Math.sin(a) * (r + 13)), look: V(Math.cos(winchAng[0]) * r * 0.6, y + 1, Math.sin(winchAng[0]) * r * 0.6) };
  };
  const camGus = (t, u) => {
    const j = Math.min(lifting(t), 5), y = secs[j].group.position.y + SEC_H, r = RADII[j + 1], a = gusA + lerp(0.5, 0.15, u);
    return { pos: V(Math.cos(a) * (r + lerp(12, 7, u)), y + lerp(5, 2.5, u), Math.sin(a) * (r + lerp(12, 7, u))), look: V(Math.cos(gusA) * r, y + 1, Math.sin(gusA) * r) };
  };
  dir.follow(T0(16), t => {
    const A = camWinch(t, clamp((t - T0(16)) / D(16))), B = camGus(t, clamp((t - T0(17)) / (T0(18) - T0(17))));
    const k = prog(t, T0(17) - 0.35, 0.7, ease.inOut);
    return { pos: A.pos.lerp(B.pos, k).toArray(), look: A.look.lerp(B.look, k).toArray() };
  });
  dir.add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 70, radius2: 175, height: 8, height2: 120, a0: -0.6, a1: 1.6, lookY: 70 }, push: 0 });                                               // S18 full tower, spiral climb
  dir.follow(T0(19), (t, u) => { const a = lerp(0.3, 1.3, u), r = lerp(34, 27, u), y = lerp(30, 44, u); return { pos: [Math.cos(a) * r, y, Math.sin(a) * r], look: [0, y - 4, 0] }; });             // S19 rust
  // S20: spiral up the lattice in golden light, then pull back to the title
  dir.follow(T0(20), (t, u) => {
    const k = ease.inOut(u), a = lerp(0.2, 1.5, u), r = lerp(30, 250, k), y = lerp(6, 70, k);
    return { pos: [Math.cos(a) * r, y, Math.sin(a) * r], look: [0, lerp(40, 110, k), 0] };
  });
  // S21: orbit close around Gus on the top ring
  const GP = V(Math.cos(gusA) * RADII[6], 6 * SEC_H + 1, Math.sin(gusA) * RADII[6]);
  dir.follow(T0(21), (t, u) => { const a = gusA + lerp(-0.5, 0.9, u), r = lerp(10, 6.5, u); return { pos: [GP.x + Math.cos(a) * r, GP.y + lerp(4, 2.2, u), GP.z + Math.sin(a) * r], look: [GP.x, GP.y + 1, GP.z] }; });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5), T0(9), T0(14), at(/^7/), at(/^240/), at(/^25/), at(/^350/), at(/^160/), T0(17) + 1.2, T0(20) + 1.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(3) + 1.2, T0(3) + 3.0, T0(6) + 0.5, T0(7) + 0.4, T0(11) + 0.5, T0(12) + 0.6, T0(12) + D(12) * 0.65, T0(13) + 0.9, T0(13) + 2.0, T0(16) + 0.4, T0(17) + 1.2, T0(19) + D(19) * 0.5, T0(20) + 1.6, T0(21) + 0.9]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  for (let j = 1; j < 6; j++) sfx.push({ t: T0(11) + 0.3 + (j - 1) * 0.55 + 0.45, type: 'thud' }, { t: LIFT0 + (j - 1) * SLOT + SLOT * 0.82, type: 'thud' });
  sfx.push({ t: T0(9), type: 'ding' }, { t: T0(18) + 0.9, type: 'ding' });

  // framing checks for the close shots
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) occ.push(o); });
  [[[4, 6, 96], [SP.x, 3, SP.z], 'S0'], [[24, 35, 40], [14, 32, 24], 'S2']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b)) console.error('blocked shot', n); });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

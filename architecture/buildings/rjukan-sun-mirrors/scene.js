// Rjukan sun mirrors (Solspeilet) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Valley runs along x. North = -z (sunny slope with the mirrors), south = +z (ridge that blocks the winter sun).
import { MIR, H, terrain, forest, house, heliostat, bisector, reflectHit, beam, patch, cabin, helicopter, turbine, withFollow, bandGuard } from './lib.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- world ----------------
  const ground = terrain(THREE, kit, scene);
  forest(kit, scene, rng(9), 1500);
  const SQ = V3(0, 0, 6);                                                   // market square (Torget)
  kit.box(scene, [900, 0.12, 9], 0x55585c, [0, 0, -12]);                    // main street
  kit.box(scene, [900, 0.1, 15], 0x7fb2cf, [0, 0, 34], { roughness: 0.3 }); // river (Måna)
  kit.box(scene, [50, 0.16, 26], 0xcdbfa8, [SQ.x, 0, SQ.z]);                // square paving
  for (let k = 0; k < 8; k++) kit.tree(scene, [-23 + (k % 4) * 15.3, 0, k < 4 ? -6 : 19], 1.1);

  // static town, baked into a few merged meshes
  const bakeG = new THREE.Group();
  const rH = rng(21), cols = [0xf3efe6, 0xe8c66a, 0xb5523b, 0xd9a066, 0x9fb8c8, 0xf3efe6, 0xc9d3c2];
  const liftSlots = [];
  for (const [zr, rot] of [[-26, 0], [-44, 0], [4, 0], [21, 0]]) {
    for (let x = -330; x <= 330; x += 14) {
      const xx = x + (rH() - 0.5) * 3;
      if (Math.abs(xx) < 32 && zr > -40) continue;                        // the square + town hall
      if (Math.abs(xx + 170) < 16 && zr < -20) continue;                   // cable-car base
      const w = 8 + rH() * 2.5, d = 7 + rH() * 2, h = rH() < 0.18 ? 13 + rH() * 4 : 5.5 + rH() * 5;
      const c = cols[Math.floor(rH() * cols.length)], rc = rH() < 0.5 ? 0x4a4f55 : 0x6a4a3e;
      if (zr === -26 && xx > 95 && xx < 230) { liftSlots.push({ x: xx, z: zr, w, d, h, c, rc }); continue; }
      house(kit, bakeG, [xx, zr + (rH() - 0.5) * 2], [w, d, h], c, rc, rot);
    }
  }
  // town hall on the north side of the square + the old works at the west end
  house(kit, bakeG, [0, -32], [26, 12, 14], 0xe9e2d4, 0x3f4a52);
  kit.box(bakeG, [5, 26, 5], 0xe9e2d4, [0, 0, -32]);
  kit.box(bakeG, [70, 22, 28], 0x9a8f86, [-380, 0, -30]);
  kit.box(bakeG, [4, 46, 4], 0x7d736b, [-360, 0, -20]);
  bakeG.updateMatrixWorld(true);
  {
    const byMat = new Map();
    bakeG.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.clearGroups(); g.applyMatrix4(o.matrixWorld);
      if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(g);
    });
    for (const [m, gs] of byMat) { const mm = new THREE.Mesh(mergeGeometries(gs), m); mm.castShadow = mm.receiveShadow = true; scene.add(mm); }
  }
  // houses that try to move uphill (S2-S3)
  const lifters = liftSlots.map((s, n) => {
    const g = house(kit, scene, [s.x, s.z], [s.w, s.d, s.h], s.c, s.rc);
    const zt = -150 - (n % 3) * 9;
    return { g, home: V3(s.x, 0, s.z), up: V3(s.x + (rH() - 0.5) * 6, H(s.x, zt), zt), n };
  });

  // traffic + people
  const cars = [];
  for (let n = 0; n < 18; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], dirn > 0 ? 0 : Math.PI), x0: n * 43, v: dirn * (9 + (n % 4) * 2), z: dirn > 0 ? -10 : -14 }); }
  on(t => cars.forEach(c => { c.g.position.set(-380 + (((c.x0 + c.v * t) % 760) + 760) % 760, 0.06, c.z); }));
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 19.7, v: (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.25), z: n % 2 ? -16.8 : -7.2 });
  on(t => walkers.forEach((w, n) => { w.p.position.set(-200 + (((w.x0 + w.v * t) % 400) + 400) % 400, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); }));
  const sqCrowd = [], rC = rng(33);
  for (let n = 0; n < 34; n++) {
    const a = rC() * Math.PI * 2, r0 = 16 + rC() * 7, r1 = rC() * 8;
    sqCrowd.push({ p: kit.person(scene, [0, 0, 0]), a, r0, r1, ph: rC() * 6 });
  }

  // ---------------- cable car (Krossobanen, 1928) ----------------
  const CX = -170, CA = V3(CX, 11, -62), zTop = -178, CB = V3(CX, H(CX, zTop) + 11, zTop);
  kit.box(scene, [12, 9, 10], 0x8a3b30, [CX, 0, -60]);
  kit.box(scene, [24, 1, 18], 0x8c8680, [CX, CB.y - 12, zTop - 4]);
  kit.box(scene, [12, 9, 8], 0x8a3b30, [CX, CB.y - 11.5, zTop - 10]);
  for (const dx of [2.6, -2.6]) kit.rod(scene, [CA.x + dx, CA.y, CA.z], [CB.x + dx, CB.y, CB.z], 0.12, 0x333333);
  const pyl = CA.clone().lerp(CB, 0.5); kit.box(scene, [1.6, pyl.y - H(CX, pyl.z) + 1, 1.6], 0x6c7176, [CX, H(CX, pyl.z) - 1, pyl.z]);
  kit.box(scene, [7, 0.8, 0.8], 0x6c7176, [CX, pyl.y + 0.2, pyl.z]);
  const cab1 = cabin(kit, scene, 0xd8432f), cab2 = cabin(kit, scene, 0xe8b23a);
  const cabAt = (cab, dx, p) => { cab.position.copy(CA.clone().lerp(CB, p)).add(V3(dx, 0, 0)); };
  const topCrowd = []; for (let n = 0; n < 12; n++) topCrowd.push(kit.person(scene, [CX + (n % 2 ? 1 : -1) * (5 + (n % 5) * 1.1), CB.y - 11, zTop - 4 + (n % 6) * 1.3]));
  const queue = [];
  for (let n = 0; n < 22; n++) queue.push(kit.person(scene, [CX + 8 + n * 1.3, 0, -54 + (n % 2) * 0.8]));

  // ---------------- mirrors ----------------
  const SLOTS = [MIR.x - 14, MIR.x - 2, MIR.x + 10];
  const mirrors = SLOTS.map(x => heliostat(kit, scene, [x, MIR.y, MIR.z]));
  kit.box(scene, [70, 1.2, 26], 0x6f6b64, [MIR.x + 4, MIR.y - 1.2, MIR.z]);            // ledge
  const tech = kit.person(scene, [SLOTS[1] + 3.6, MIR.y, MIR.z + 2.5]);
  // power plant: solar panels, wind turbine, battery box
  const power = new THREE.Group(); scene.add(power);
  for (let k = 0; k < 6; k++) { const pnl = kit.box(power, [4, 0.15, 2.4], 0x1f3e6e, [32 + (k % 3) * 5, MIR.y + 1.6, MIR.z - 4 + Math.floor(k / 3) * 4.5], { roughness: 0.3, metalness: 0.4 }); pnl.rotation.x = 0.7; kit.box(power, [0.2, 1.4, 0.2], 0x555555, [32 + (k % 3) * 5, MIR.y, MIR.z - 4 + Math.floor(k / 3) * 4.5]); }
  const turb = turbine(kit, power, [48, MIR.y, MIR.z - 8], 10);
  kit.box(power, [3, 2.4, 1.8], 0xd9d9d4, [47, MIR.y, MIR.z + 3]);
  const led = kit.box(power, [0.5, 0.5, 0.1], 0x40ff60, [47, MIR.y + 1.7, MIR.z + 3.95], { unique: true, emissive: 0x40ff60, emissiveIntensity: 1 });
  // the 1913 idea mirror (simple sketch panel)
  const idea = new THREE.Group(); scene.add(idea);
  kit.box(idea, [6, 6, 0.3], 0xf6f1e4, [0, 0, 0], { center: true });
  const ideaGlassMat = kit.mat(0xd7ecff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.1 });
  kit.box(idea, [5.2, 5.2, 0.4], 0, [0, 0, 0.05], { center: true, material: ideaGlassMat });
  idea.position.set(MIR.x, MIR.y + 7, MIR.z + 2);

  // light: beams, patch, spot light
  const beams = mirrors.map(() => beam(scene, 2.2, 10));
  const glow = patch(scene, 13, 16); glow.position.set(SQ.x, 0.3, SQ.z);
  const spot = new THREE.SpotLight(0xfff0c8, 0, 0, 0.055, 0.5, 0); spot.castShadow = false; scene.add(spot, spot.target);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(45, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })); scene.add(sunDisc);

  // helicopters
  const helis = [0, 1, 2].map(k => { const h = helicopter(kit, scene, [0xf2b632, 0xe8402f, 0x4f8fd6][k]); const sling = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.08, 0x222222);
    const pnl = new THREE.Group(); scene.add(pnl); kit.box(pnl, [4.5, 4.5, 0.25], 0x50565c, [0, 0, 0], { center: true }); kit.box(pnl, [4.2, 4.2, 0.3], 0xcfe6f7, [0, 0, 0.02], { center: true, metalness: 0.6, roughness: 0.1 });
    return { ...h, sling, pnl }; });

  // snow
  const NSN = 1600, snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(NSN * 3), snowBase = [], rS = rng(77);
  for (let i = 0; i < NSN; i++) snowBase.push([rS() * 90, rS() * 40, rS() * 70]);
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45, transparent: true, opacity: 0.95 }));
  snow.frustumCulled = false; scene.add(snow);
  const flakes = mirrors.map(() => kit.box(scene, [3.8, 0.4, 1.6], 0xffffff, [0, 0, 0], { center: true }));

  // dimension rods
  const dimMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.6 });
  const dimV = kit.rod(scene, [SQ.x + 40, 0, SQ.z - 20], [SQ.x + 40, MIR.y + 6, SQ.z - 20], 0.9, 0, { material: dimMat });
  const dimH = kit.rod(scene, [SQ.x + 40, MIR.y + 6, SQ.z - 20], [MIR.x + 10, MIR.y + 6, MIR.z + 8], 0.6, 0, { material: dimMat });

  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;

  // ---------------- overlays ----------------
  const ovl = [];
  const L = (text, p, h, opts) => { const s = kit.label(scene, text, p, h, opts); s.visible = false; s.userData.home = s.position.clone(); ovl.push(s); return s; };
  const Bb = (text, p, h) => { const s = kit.bubble(scene, text, p, h); s.visible = false; s.userData.home = s.position.clone(); ovl.push(s); return s; };
  const lblHook = L('NO SUN · 6 MONTHS', [-10, 30, -40], 5.5);
  const lblSteep = L('TOO STEEP', [165, 105, -100], 10, { color: '#ff5a3c', stroke: '#ffffff' });
  const lbl1928 = L('1928', [0, 0, 0], 4.2);
  const bubDark = Bb('Still dark…', [CX + 14, 3.2, -54], 2.6);
  const lbl1913 = L('1913 IDEA', [MIR.x, MIR.y + 15, MIR.z + 2], 4);
  const lbl2013 = L('2013', [MIR.x + 30, MIR.y + 40, MIR.z + 30], 9);
  const lbl450 = L('450 m', [SQ.x + 52, 110, SQ.z - 20], 16);
  const lbl17 = L('17 m² EACH', [SLOTS[1], MIR.y + 13.5, MIR.z + 1], 2.6);
  const lblHelio = L('HELIOSTAT', [SLOTS[1], MIR.y + 10.4, MIR.z], 1.5);
  const lblPower = L('SOLAR + WIND', [42, MIR.y + 11, MIR.z - 2], 2.6);
  const lblWind = L('WIND MODE', [SLOTS[1], MIR.y + 14, MIR.z], 3.2);
  const lblNight = L('NIGHT MODE', [SLOTS[1], MIR.y + 14, MIR.z], 3.2);
  const lbl80 = L('≈ 80% OF FULL SUN', [SQ.x, 13, SQ.z - 6], 3.4);
  const bubGus = Bb('MINE!', [0, 0, 0], 1.6);
  const title = L('RJUKAN SUN MIRRORS', [MIR.x, MIR.y + 36, MIR.z], 11);
  const sub = L('Norway · 2013', [MIR.x, MIR.y + 22, MIR.z], 6.5); sub.userData.prefer = -1; title.userData.prefer = 1;
  const bubNext = Bb('Next?', [0, 0, 0], 1.4);

  // ---------------- sun model ----------------
  const E0 = Math.atan(0.163);
  const sunDir = new THREE.Vector3();
  const setSun = (az, el) => sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const mc = mirrors.map(m => m.center());
  const hitOn = (k, off = 0) => V3(SQ.x + (k - 1) * off, 0.3, SQ.z);
  const nightBg = new THREE.Color('#1b2540'), dayFog = scene.fog.color.clone(), stormBg = new THREE.Color('#aab4bf');
  let dayBg = null;

  // ---------------- timeline ----------------
  on(t => {
    ovl.forEach(s => s.position.copy(s.userData.home));
    const golden = prog(t, T0(20) - 0.3, 1.6);
    if (dayBg && !scene.background.isTexture) scene.background = dayBg;
    setGolden(golden);
    dayBg = scene.background;
    // --- sun path ---
    let az = 0.05, el = E0;
    if (t < T0(2)) { el = lerp(0.42, E0, prog(t, T0(1) - 0.6, D(1) + 0.4, ease.inOut)); az = lerp(-0.25, 0.05, prog(t, 0, T1(1), ease.inOut)); }
    if (t >= T0(11) && t < T0(12)) az = lerp(-0.08, 0.24, prog(t, T0(11), D(11), ease.inOut));
    if (t >= T0(12) && t < T0(14)) az = lerp(0.5, -0.5, prog(t, T0(12), T1(13) - T0(12), ease.inOut));
    if (t >= T0(14) && t < T0(15)) az = -0.5 + 0.55 * prog(t, T0(14), D(14));
    if (t >= T0(20)) { az = 0.35; el = E0 * 0.85; }
    setSun(az, el);
    const tgt = V3(0, 0, -60);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(sunDir, 700);
    Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 340, bottom: -340, near: 10, far: 1500 }); sun.shadow.camera.updateProjectionMatrix();
    sunDisc.position.copy(tgt).addScaledVector(sunDir, 1900);
    // --- weather / night ---
    const night = t >= T0(16) + D(16) * 0.5 && t < T0(17) + 0.5 ? prog(t, T0(16) + D(16) * 0.5, 0.5) * (1 - prog(t, T0(17), 0.5)) : 0;
    const storm = t >= T0(15) && t < T0(17) ? prog(t, T0(15), 0.4) : 0;
    if (night < 0.01 && storm < 0.01 && golden < 1e-3) scene.fog.color.copy(dayFog);
    if (night > 0.01) { scene.background = nightBg; scene.fog.color.copy(dayFog).lerp(nightBg, night); }
    else if (storm > 0.01) { scene.background = stormBg; scene.fog.color.copy(dayFog).lerp(stormBg, storm); }
    scene.fog.near = lerp(260, 30, storm); scene.fog.far = lerp(900, 260, storm);
    sun.intensity = lerp(2.6, 0.05, night) * (1 - 0.5 * storm);
    hemi.intensity = golden > 0 ? 1.5 - 0.5 * golden : (t < T0(17) ? 1.15 : 1.35) * (1 - 0.75 * night);
    sunDisc.visible = night < 0.5 && storm < 0.5;

    // --- S2-S3 houses uphill and back ---
    lifters.forEach(l => {
      const a = prog(t, T0(2) + 0.3 + l.n * 0.12, D(2) * 0.75, ease.inOut);
      const b = prog(t, T0(3) + 0.5 + (l.n % 4) * 0.1, 1.6, ease.in);
      const p = l.home.clone().lerp(l.up, a); p.y += Math.sin(a * Math.PI) * 25;
      const q = l.up.clone().lerp(l.home, b);
      const pos = b > 0 ? q : p;
      l.g.position.copy(pos);
      l.g.rotation.set(b > 0 ? Math.sin(b * Math.PI) * 0.9 * (l.n % 2 ? 1 : -1) : -0.5 * a * (1 - b), Math.sin(t * 2 + l.n) * 0.15 * a * (1 - b), b > 0 ? b * Math.PI * 2 * (l.n % 2 ? 1 : -1) * (b < 1) : 0);
      if (b >= 1) l.g.rotation.set(0, 0, 0);
    });
    vis(lblSteep, t, T0(3) + 0.4, T0(4)); if (lblSteep.visible) pop(lblSteep, t, T0(3) + 0.4);

    // --- cable car ---
    let p1, p2;
    if (t < T0(4)) { p1 = 0.02 + 0.03 * Math.sin(t); p2 = 0.95; }
    else if (t < T0(5)) { const k = prog(t, T0(4) - 0.2, D(4) + 0.4, ease.linear); p1 = lerp(0.02, 0.97, k); p2 = 1 - p1; }
    else { const k = ((t - T0(5)) / 7) % 2; p1 = 0.97 - 0.95 * (k < 1 ? k : 2 - k); p2 = 1 - p1; }
    cabAt(cab1, 2.6, p1); cabAt(cab2, -2.6, p2);
    cab1.rotation.z = Math.sin(t * 2.2) * 0.04; cab2.rotation.z = Math.sin(t * 2.0 + 1) * 0.04;
    lbl1928.position.copy(cab1.position).add(V3(0, 6, 0));
    vis(lbl1928, t, T0(4) + 1.2, T0(5)); if (lbl1928.visible) pop(lbl1928, t, T0(4) + 1.2);
    topCrowd.forEach((p, n) => { p.position.y = CB.y - 11 + Math.abs(Math.sin(t * 5 + n)) * 0.3; p.rotation.y = t + n; });
    queue.forEach((p, n) => { p.position.x = CX + 8 + n * 1.3 + Math.sin(t * 3 + n) * 0.25; p.position.y = Math.abs(Math.sin(t * 6 + n * 0.7)) * 0.12; });
    vis(bubDark, t, T0(6) + 1.6, T0(7)); if (bubDark.visible) pop(bubDark, t, T0(6) + 1.6);

    // --- the idea (S7-S8) ---
    vis(idea, t, T0(7), T0(9));
    if (idea.visible) { kit.popScale(idea, prog(t, T0(7), 0.4, ease.back)); idea.lookAt(idea.position.clone().add(bisector(sunDir, idea.position, SQ))); }
    ideaGlassMat.emissiveIntensity = 0.2 + 2.5 * Math.max(0, Math.sin(clamp((t - T0(7) - 0.1) / 0.5) * Math.PI));
    vis(lbl1913, t, at(/1913/, T0(8), T0(8) + 1.2), T0(9)); if (lbl1913.visible) pop(lbl1913, t, at(/1913/, T0(8), T0(8) + 1.2));

    // --- helicopters (S9) ---
    const installT = k => T0(9) + 2.9 + k * 0.55;
    helis.forEach((h, k) => {
      const ta = T0(9) - 0.2 + k * 0.55, s = clamp((t - ta) / (installT(k) - ta));
      const P0 = V3(150 + k * 18, 40 + k * 8, 30 + k * 12), P1 = V3(95, 175, -90), P2 = V3(SLOTS[k], MIR.y + 17.5, MIR.z + 1);
      const e = ease.inOut(s), A = P0.clone().lerp(P1, e), B = P1.clone().lerp(P2, e);
      let pos = A.lerp(B, e);
      if (t > installT(k)) pos = P2.clone().add(V3(20, 30, 40).multiplyScalar(ease.in(clamp((t - installT(k)) / 2.5))));
      const on9 = t >= T0(9) - 0.2 && t < T0(10);
      h.group.visible = on9; h.sling.visible = on9 && t < installT(k); h.pnl.visible = on9 && t < installT(k);
      h.group.position.copy(pos); h.group.rotation.set(0, Math.PI * 0.75, -0.12); h.spin(t);
      h.sling.position.copy(pos); h.sling.scale.y = 11;
      h.pnl.position.copy(pos).add(V3(0, -11.5, 0)); h.pnl.rotation.set(Math.sin(t * 3 + k) * 0.1, t * 0.6, 0);
    });
    // --- mirrors ---
    const mOn = k => t >= installT(k);
    mirrors.forEach((m, k) => {
      m.group.visible = mOn(k);
      if (t >= installT(k) && t < installT(k) + 0.5) kit.popScale(m.group, prog(t, installT(k), 0.45, ease.back)); else m.group.scale.setScalar(1);
      // aiming logic per phase
      let n = bisector(sunDir, mc[k], hitOn(k, 3));
      if (t >= T0(11) && t < T0(12)) { setSun(0.05, E0); n = bisector(sunDir, mc[k], hitOn(k, 3)); setSun(lerp(-0.08, 0.24, prog(t, T0(11), D(11), ease.inOut)), E0); }
      const wind = prog(t, T0(16) + 0.1, 0.9, ease.inOut), nightTilt = prog(t, T0(16) + D(16) * 0.5, 0.8, ease.inOut), back = prog(t, T0(17) + 0.1, 1.0, ease.inOut);
      if (t >= T0(15) && t < T0(17) + 1.2) {
        const flat = V3(0, 1, 0.08).normalize(), steep = V3(0, -0.45, 0.89).normalize();
        let nn = n.clone();
        if (t < T0(16)) nn.applyAxisAngle(V3(0, 1, 0), Math.sin(t * 17 + k) * 0.06);
        nn.lerp(flat, wind).normalize(); nn.lerp(steep, nightTilt).normalize();
        if (t >= T0(17)) nn = steep.clone().lerp(n, back).normalize();
        n = nn;
      }
      m.aim(n);
      m.glassMat.emissiveIntensity = 0.25 + 1.5 * Math.max(0, Math.sin(clamp((t - installT(k)) / 0.6) * Math.PI));
      // snow on panel: builds in storm, slides off at night tilt
      const fl = flakes[k];
      const build = prog(t, T0(15) + 0.3, 2.5), slide = prog(t, T0(16) + D(16) * 0.5 + 0.7 + k * 0.2, 1.1, ease.in);
      fl.visible = mOn(k) && t >= T0(15) && t < T0(17) && slide < 1;
      if (fl.visible) {
        m.pitch.updateMatrixWorld();
        const lp = V3(0, 1.4 - slide * 6, 0.35); fl.position.copy(m.pitch.localToWorld(lp)); fl.position.y -= slide * slide * 6;
        fl.quaternion.copy(m.pitch.getWorldQuaternion(new THREE.Quaternion())); fl.scale.set(1, Math.max(0.05, build), 1);
      }
    });
    // beams + patch + spot
    let active = 0, pc = V3(0, 0, 0);
    const beamOp = [0, 0, 0];
    mirrors.forEach((m, k) => {
      let op = 0, hit = hitOn(k, 3);
      if (t >= T0(8) && t < T0(9)) op = 0;
      if (mOn(k) && t >= T0(10) && t < T0(15)) op = 0.13;
      if (t >= T0(11) && t < T0(12)) hit = reflectHit(sunDir, m.normal, mc[k]);
      if (t >= T0(17)) op = 0.17 * prog(t, T0(17) + 0.6 + k * 0.55, 0.4);
      if (t >= T0(20)) op = 0.2;
      if (t >= T0(15) && t < T0(17)) op = 0;
      beamOp[k] = op; beams[k].userData.set(mc[k], hit, op);
      if (op > 0.01) { active += op * 1.8; pc.add(hit.clone().multiplyScalar(op)); }
    });
    // the idea beam (S8)
    if (t >= T0(8) && t < T0(9)) {
      const g = prog(t, at(/bounce/i, T0(8), T0(8) + 2) - 0.1, 0.7, ease.out);
      const a = idea.position.clone(), b = a.clone().lerp(SQ.clone().setY(0.3), g);
      beams[1].userData.set(a, b, 0.2 * (g > 0)); if (g > 0.95) { active = 0.3; pc = SQ.clone().setY(0.3).multiplyScalar(0.3); }
    }
    if (active > 0.01) { pc.multiplyScalar(1 / active); glow.position.copy(pc).setY(0.3); spot.target.position.copy(pc); }
    const patchK = clamp(active / 0.6);
    glow.visible = active > 0.01; glow.material.opacity = 0.08 + 0.12 * patchK;
    spot.position.copy(t >= T0(8) && t < T0(9) ? idea.position : mc[1]); spot.intensity = 0.9 * patchK;
    spot.angle = 0.04 + 0.02 * patchK;

    // power
    turb.rotor.rotation.z = -t * (t >= T0(15) && t < T0(17) ? 14 : 5);
    led.material.emissiveIntensity = 0.3 + 1.2 * (0.5 + 0.5 * Math.sin(t * 9));
    vis(lblPower, t, T0(14) + 0.4, T0(15)); if (lblPower.visible) pop(lblPower, t, T0(14) + 0.4);
    // snow particles
    snow.visible = storm > 0.01;
    if (snow.visible) {
      const ox = MIR.x - 45, oy = MIR.y - 10, oz = MIR.z - 15;
      snowBase.forEach(([x, y, z], i) => {
        snowPos[i * 3] = ox + (((x - 34 * t) % 90) + 90) % 90;
        snowPos[i * 3 + 1] = oy + (((y - 9 * t + Math.sin(t * 3 + i) * 0.8) % 40) + 40) % 40;
        snowPos[i * 3 + 2] = oz + (((z + 6 * t) % 70) + 70) % 70;
      });
      snowGeo.attributes.position.needsUpdate = true;
    }
    vis(lblWind, t, T0(16) + 0.4, T0(16) + D(16) * 0.5); if (lblWind.visible) pop(lblWind, t, T0(16) + 0.4);
    vis(lblNight, t, T0(16) + D(16) * 0.5 + 0.2, T0(17)); if (lblNight.visible) pop(lblNight, t, T0(16) + D(16) * 0.5 + 0.2);

    // labels for mirror beats
    vis(lbl2013, t, at(/2013/, T0(9), T0(9) + 1.2), T0(10)); if (lbl2013.visible) pop(lbl2013, t, at(/2013/, T0(9), T0(9) + 1.2));
    const dimK = prog(t, T0(10) + 0.2, 1.3, ease.out);
    kit.growRod(dimV, t >= T0(10) && t < T0(11) ? dimK : 0); kit.growRod(dimH, t >= T0(10) && t < at(/^17/, T0(10), T0(10) + 3) - 0.1 ? prog(t, T0(10) + 1.3, 0.7, ease.out) : 0);
    vis(lbl450, t, at(/450/, T0(10), T0(10) + 1.2), at(/^17/, T0(10), T0(10) + 3) - 0.1); if (lbl450.visible) pop(lbl450, t, at(/450/, T0(10), T0(10) + 1.2));
    vis(lbl17, t, at(/^17/, T0(10), T0(10) + 3), T0(11)); if (lbl17.visible) pop(lbl17, t, at(/^17/, T0(10), T0(10) + 3));
    tech.visible = t >= T0(10) && t < T0(14);
    vis(lblHelio, t, at(/heliostat/i, T0(13), T0(13) + 0.8), T0(14)); if (lblHelio.visible) pop(lblHelio, t, at(/heliostat/i, T0(13), T0(13) + 0.8));
    vis(lblHook, t, 1.0, T0(1)); if (lblHook.visible) pop(lblHook, t, 1.0);

    // square crowd: mill around, step into the light from S18
    const inK = prog(t, T0(18) + 0.3, 2.2, ease.inOut), shoo = t >= T0(19) ? prog(t, T0(19) + 2.2, 0.8) : 0;
    sqCrowd.forEach((c, n) => {
      const r = Math.max(t >= T0(19) ? 7 : 0, lerp(c.r0, Math.max(4.5, c.r1), inK)) + shoo * (n % 3 === 0 ? 5 : 2);
      const a = c.a + t * 0.08 * (n % 2 ? 1 : -1);
      c.p.position.set(SQ.x + Math.cos(a) * r * 0.9, Math.abs(Math.sin(t * 7 + c.ph)) * 0.12, SQ.z + Math.sin(a) * r);
      c.p.visible = t >= T0(17) || t < T0(2);
    });
    vis(lbl80, t, at(/^80/, T0(18), T0(18) + 3) - 0.2, T0(19)); if (lbl80.visible) pop(lbl80, t, at(/^80/, T0(18), T0(18) + 3) - 0.2);

    // Gus: swoops into the patch (S19) and guards it; still there at the end
    gus.visible = t >= T0(19) - 0.1;
    if (gus.visible) {
      const k = prog(t, T0(19) - 0.1, 1.5, ease.out);
      gus.position.set(SQ.x + lerp(-40, 0, k), lerp(30, 0.3, k), SQ.z + lerp(35, 0, k));
      const guard = t > T0(19) + 2.0 && t < T1(19) + 0.3;
      gus.rotation.y = k < 0.98 ? -0.7 : -0.7 + Math.sin(t * 3) * 0.9;
      gus.userData.flap(t, k < 0.98 || (guard && Math.sin(t * 4) > -0.2));
    }
    bubGus.position.copy(gus.position).add(V3(0.6, 2.6, 0)); vis(bubGus, t, T0(19) + 2.2, T0(20)); if (bubGus.visible) pop(bubGus, t, T0(19) + 2.2);
    bubNext.position.copy(gus.position).add(V3(0.6, 2.5, 0)); vis(bubNext, t, T0(21) + 0.6, 1e9); if (bubNext.visible) pop(bubNext, t, T0(21) + 0.6);
    vis(title, t, T0(20) + 0.5, T0(21) + 0.2); if (title.visible) pop(title, t, T0(20) + 0.5);
    vis(sub, t, T0(20) + 1.0, T0(21) + 0.2); if (sub.visible) pop(sub, t, T0(20) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const m1 = mirrors[1].center();
  const cab1Pos = p => CA.clone().lerp(CB, p).add(V3(2.6, 0, 0));
  dir.add({ t0: 0, from: { pos: [-185, 4.5, -14], look: [-140, 12, -34] }, to: { pos: [-45, 6, -13], look: [10, 30, -56] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [330, 120, 150], look: [-30, 80, -100] }, to: { pos: [250, 95, 95], look: [-60, 90, -120] }, drift: 0.12 })
    ;
  const liftC = () => lifters.reduce((a, l) => a.add(l.g.position), V3(0, 0, 0)).multiplyScalar(1 / lifters.length);
  dir.follow(T0(2), (t, u) => { const c = liftC(); return { pos: [c.x + 75 - 25 * u, c.y + 22, c.z + 95 - 20 * u], look: [c.x - 5, c.y + 4, c.z - 8] }; });
  dir.follow(T0(4), (t, u) => { const k = prog(t, T0(4) - 0.2, D(4) + 0.4, ease.linear), c = cab1Pos(lerp(0.02, 0.97, k)); return { pos: [c.x + 16 - 4 * u, c.y + 20 - 4 * u, c.z - 8 + 2 * u], look: [c.x - 2, c.y - 10, c.z + 14] }; });
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(CX + 22, -168, k), lerp(CB.y + 2, 14, k), lerp(zTop + 18, -30, k)], look: [lerp(CX, CX + 16, k), lerp(CB.y - 10, 2, k), lerp(zTop, -54, k)] }; });
  dir.follow(T0(7), (t, u) => { const tb = at(/bounce/i, T0(8), T0(8) + 2) - 0.3, k = ease.inOut(clamp((t - tb) / (T1(8) - tb))), w = (t - T0(7)) * 0.22;
    const sw = ease.out(clamp((t - T0(7)) / 1.3)), pA = V3(lerp(MIR.x + 90, MIR.x + 24, sw) - 22 * w, lerp(MIR.y + 45, MIR.y + 12, sw) - 3 * w, lerp(MIR.z + 110, MIR.z + 30, sw) - 6 * w), pB = V3(40, 105, -20);
    const p = pA.lerp(pB, k), l = idea.position.clone().lerp(SQ, k);
    return { pos: p.toArray(), look: l.toArray() }; });
  dir.follow(T0(9), (t, u) => { const h = helis[0].group.position, l = h.clone().lerp(V3(MIR.x, MIR.y + 4, MIR.z), clamp((u - 0.45) * 1.4)); return { pos: [h.x + 26 - 6 * u, h.y + 7, h.z + 30 - 6 * u], look: [l.x, l.y - 4, l.z] }; });
  dir.add({ t0: T0(10), from: { pos: [300, 110, -10], look: [10, 100, -80] }, to: { pos: [SLOTS[1] + 9, MIR.y + 8, MIR.z + 13], look: [m1.x, m1.y + 1, m1.z] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(12), orbit: { center: [m1.x, m1.y - 1, m1.z], radius: 12, radius2: 8, height: 9, height2: 3, a0: 2.8, a1: 0.4, lookY: 0.5 }, push: 0, ease: ease.linear })
    .add({ t0: T0(14), from: { pos: [64, MIR.y + 7, MIR.z + 22], look: [44, MIR.y + 2, MIR.z - 3] }, to: { pos: [34, MIR.y + 4.5, MIR.z + 12], look: [44, MIR.y + 3, MIR.z - 5] }, push: 0, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [-10, MIR.y + 8, MIR.z + 24], look: [SLOTS[1], MIR.y + 5, MIR.z] }, to: { pos: [44, MIR.y + 9, MIR.z + 20], look: [SLOTS[1], MIR.y + 5, MIR.z] }, push: 0.15, drift: 0.1 })
    .add({ t0: T0(17), from: { pos: [MIR.x - 2, MIR.y + 52, MIR.z - 18], look: [MIR.x - 4, MIR.y, MIR.z + 30] }, to: { pos: [8, 60, -45], look: [0, 0, 6] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(18), orbit: { center: [SQ.x, 0, SQ.z], radius: 36, radius2: 22, height: 12, height2: 6, a0: 0.7, a1: -0.5, lookY: 2.5 }, push: 0 });
  dir.follow(T0(19), (t, u) => { const g = gus.position, a = 0.9 - 1.6 * u, r = lerp(14, 8, u); return { pos: [g.x + Math.sin(a) * r, Math.max(3.5, g.y + 5 - 1.5 * u), g.z + Math.cos(a) * r], look: [g.x, g.y + 1.2, g.z] }; });
  dir.follow(T0(20), (t, u) => {
    if (t < T0(21)) { const k = clamp((t - T0(20)) / D(20)); return { pos: [lerp(150, 70, k), lerp(258, 232, k), lerp(-40, -112, k)], look: [MIR.x, MIR.y + 18, MIR.z] }; }
    return { pos: [85, 238, -100], look: [MIR.x, MIR.y + 18, MIR.z] };
  });
  dir.follow(T0(21), (t, u) => { const g = gus.position, a = -0.9 + 1.8 * u; return { pos: [g.x + Math.sin(a) * lerp(6, 13, u), g.y + lerp(2.5, 10, u), g.z + Math.cos(a) * lerp(7, 13, u)], look: [g.x, g.y + 1.6 + u, g.z] }; });
  dir.follow(T0(11), (t, u) => { const g = glow.position; return { pos: [g.x * 0.6 + 10 - 30 * u, 105 - 12 * u, 120 - 20 * u], look: [g.x * 0.8, 0, g.z - 15] }; });
  dir.post.push(bandGuard(camera, ovl, 0.2));

  dir.punch([T0(5), T0(7), T0(12), at(/1928/), at(/1913/), at(/2013/), at(/450/), at(/^17/, T0(10)), at(/^80/), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(3) + 0.4, T0(4) + 1.2, at(/1913/, T0(8), T0(8) + 1.2), at(/2013/, T0(9), T0(9) + 1.2), at(/450/, T0(10), T0(10) + 1), T0(14) + 0.4, T0(16) + 0.4, T0(19) + 2.2, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 2.1, type: 'thud' }, { t: T0(7) + 0.1, type: 'ding' }, { t: T0(17) + 0.6, type: 'ding' }, { t: T0(17) + 1.7, type: 'ding' });
  [0, 1, 2].forEach(k => sfx.push({ t: T0(9) + 2.9 + k * 0.55, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

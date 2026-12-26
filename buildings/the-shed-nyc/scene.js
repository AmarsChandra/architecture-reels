// The Shed (New York) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, tower, windowMap, scaleUV, SH, shell, locomotive, stall } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;

  // ---------------- world: a tight Manhattan block ----------------
  // Site: fixed building west (x < -3), plaza east (x -3..38), z -21..21. Avenue north (z 27..39), side street east (x 44..54).
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.02, 0]);
  const asphalt = 0x5d6166;
  kit.plane(scene, [1600, 12], asphalt, [0, 0.02, 33]);                       // avenue
  for (let x = -790; x < 800; x += 10) kit.box(scene, [4.5, 0.04, 0.35], 0xf4f2ec, [x, 0.03, 33]);
  kit.plane(scene, [10, 1600], asphalt, [49, 0.025, 0]);                      // side street
  for (let z = -790; z < 800; z += 10) kit.box(scene, [0.35, 0.04, 4.5], 0xf4f2ec, [49, 0.035, z]);
  kit.plane(scene, [1600, 5], 0xcfc8ba, [0, 0.03, 24.5]);                     // sidewalks
  kit.plane(scene, [1600, 5], 0xcfc8ba, [0, 0.03, 41.5]);
  // plaza paving with a tile grid (detail for low shots)
  kit.plane(scene, [44, 44], 0xd9d2c4, [17, 0.04, 0]);
  for (let x = -4; x <= 38; x += 3) kit.box(scene, [0.12, 0.03, 42], 0xbdb5a6, [x, 0.04, 0]);
  for (let z = -21; z <= 21; z += 3) kit.box(scene, [42, 0.03, 0.12], 0xbdb5a6, [17, 0.04, z]);
  // the two rails + track beds
  for (const z of [-SH.W / 2, SH.W / 2]) {
    kit.box(scene, [80, 0.06, 2.2], 0x8d8a84, [-2, 0.02, z]);
    kit.box(scene, [80, 0.22, 0.32], 0x6d737a, [-2, 0.05, z], { metalness: 0.6, roughness: 0.4 });
  }

  // neighbouring towers with window grids (close context), plain city further out
  const rt = rng(19), towerCols = [0xc9ced6, 0xb7c0ca, 0xd8d2c8, 0xa9b6c3];
  const blocked = (x, z, w, d) => (Math.abs(x - 0) < 70 + w / 2 && Math.abs(z) < 24 + d / 2) || Math.abs(z - 33) < 10 + d / 2 || Math.abs(x - 49) < 7 + w / 2
    || (Math.abs(x) < 70 && Math.abs(z + 125) < 50);
  for (let x = -260; x < 260; x += 26) for (let z = -260; z < 260; z += 26) {
    const w = 14 + rt() * 9, d = 14 + rt() * 9, cx = x + 13 + (rt() - 0.5) * 4, cz = z + 13 + (rt() - 0.5) * 4;
    if (blocked(cx, cz, w, d)) continue;
    const dist = Math.hypot(cx, cz), low = cx > 36 && cx < 210 && cz > -90 && cz < 210;
    const h = low ? 7 + rt() * 9 : 20 + Math.pow(rt(), 1.6) * (dist < 120 ? 140 : 90);
    tower(kit, scene, [cx, cz], [w, h, d], towerCols[Math.floor(rt() * 4)]);
  }
  kit.city(scene, [-700, -700, 700, -270], { seed: 4, minH: 15, maxH: 90, cell: 30 });
  kit.city(scene, [-700, 270, 700, 700], { seed: 5, minH: 15, maxH: 90, cell: 30 });
  kit.city(scene, [-700, -270, -270, 270], { seed: 6, minH: 15, maxH: 90, cell: 30 });
  kit.city(scene, [270, -270, 700, 270], { seed: 8, minH: 15, maxH: 90, cell: 30 });
  // tall neighbour tower right next door (west) and one across the avenue
  tower(kit, scene, [-92, 2], [36, 210, 36], 0x9fb2c4);
  tower(kit, scene, [-20, 62], [30, 150, 22], 0xb7c0ca);
  // the little park south (vignette area)
  kit.plane(scene, [130, 90], P.grass, [0, 0.03, -125]);
  const rTr = rng(5);
  for (let i = 0; i < 26; i++) { const a = rTr() * Math.PI * 2; kit.tree(scene, [Math.cos(a) * (42 + rTr() * 16), 0, -125 + Math.sin(a) * (28 + rTr() * 10)], 1.1 + rTr() * 0.5); }
  for (let i = 0; i < 12; i++) kit.tree(scene, [-30 + i * 10 + rTr() * 2, 0, 44.5], 0.8);

  // ---------------- the fixed base building ----------------
  const fixed = new THREE.Group(); scene.add(fixed);
  tower(kit, fixed, [-22, 0], [36, 33, 34], 0xc4c9cf);                 // part the shell nests over
  tower(kit, fixed, [-50, 0], [17, 58, 38], 0xbfc6ce);                  // taller west block

  // ---------------- the movable shell ----------------
  const SP = 38, XN = -22;                                                // travel, nested centre x
  const sh = shell(kit, scene);
  sh.pillowMat.side = THREE.DoubleSide;
  const shellParts = []; sh.group.traverse(o => o.isMesh && shellParts.push(o));
  // hanging hall lights (inside the shell, turn on when it closes over the plaza)
  const lightMats = [0xff5a7a, 0x5ac8ff, 0xffd24a, 0x9b7fff].map(c => kit.mat(c, { unique: true, emissive: c, emissiveIntensity: 0 }));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) kit.box(sh.group, [2.2, 0.8, 2.2], 0, [-12 + i * 8, 30, -10 + k * 10], { material: lightMats[(i + k) % 4] });

  function off(t) {
    if (t < T0(7) + 0.2) return 0;
    if (t < T0(8)) return prog(t, T0(7) + 0.2, D(7) - 0.1, ease.inOut);
    if (t < T0(9)) return 1;
    if (t < T0(10)) return lerp(1, 0.6, prog(t, T0(9), D(9) + 0.1, ease.linear));
    if (t < T0(12)) return 0.6;
    if (t < T0(13)) return lerp(0.6, 0.3, prog(t, T0(12) + 0.2, D(12) - 0.1, ease.inOut));
    if (t < T0(16)) return lerp(0.3, 1, prog(t, T0(13), D(13) + 0.3, ease.inOut));
    if (t < T0(17)) return lerp(1, 0.2, prog(t, T0(16), D(16)));
    if (t < T0(18)) return lerp(0.2, 1, prog(t, T0(17), D(17) + 0.1, ease.inOut));
    if (t < T0(19)) return lerp(1, 0, prog(t, T0(18), D(18) + 0.1, ease.inOut));
    return lerp(0, 1, prog(t, T0(19), D(19) + 0.6, ease.inOut));
  }
  const shellX = t => XN + off(t) * SP;

  // ---------------- naive box (two halves so it can split) ----------------
  const naiveMat = new THREE.MeshStandardMaterial({ color: 0xc4c8cc, map: windowMap(), transparent: true, roughness: 0.85 });
  const halfW = kit.box(scene, [39.5, 37, 42], 0, [-21.25, 0, 0], { material: naiveMat });
  const halfE = kit.box(scene, [39.5, 37, 42], 0, [18.25, 0, 0], { material: naiveMat });
  [halfW, halfE].forEach(m => scaleUV(m.geometry, 39.5, 37, 42));
  const lonely = kit.person(scene, [10, 0, 12], 1.4);
  const hello = kit.bubble(scene, 'Hello?', [10.4, 3.4, 12], 2.6);

  // ---------------- people, traffic ----------------
  const rp = rng(31);
  const crowd = [];
  for (let n = 0; n < 90; n++) {
    const px = 1 + rp() * 32, pz = -17 + rp() * 34;
    const side = pz > 0 ? 24 : -25, sx = px + (rp() - 0.5) * 30;
    crowd.push({ p: kit.person(scene, [px, 0, pz]), px, pz, sx, sz: side + (rp() - 0.5) * 2, ph: rp() * 6, v: 0.6 + rp() * 0.6 });
  }
  const walkers = [];
  for (let n = 0; n < 50; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: (n % 2 ? 23.4 : 25.6) + (n % 4 > 1 ? 17 : 0), x0: rp() * 300, v: (n % 3 ? 1 : -1) * (1.2 + rp() * 0.6) });
  const traffic = [];
  for (let n = 0; n < 30; n++) {
    const lane = n % 3; const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    traffic.push({ c, lane, x0: (n * 53) % 600, v: [13, -11, 12][lane] + (n % 4) });
  }
  on(t => {
    traffic.forEach(o => {
      const s = (((o.x0 + o.v * t) % 600) + 600) % 600 - 300;
      if (o.lane === 2) { o.c.position.set(49 + (o.v > 0 ? 2.2 : -2.2), 0, s); o.c.rotation.y = -Math.PI / 2; }
      else { o.c.position.set(s, 0, o.lane === 0 ? 30.2 : 35.8); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }
    });
    const hideW = (t >= T0(9) && t < T0(10)) || (t >= T0(11) && t < T0(13));
    walkers.forEach((w, n) => { const x = (((w.x0 + w.v * t) % 300) + 300) % 300 - 150; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z); w.p.visible = !(hideW && w.z < 30); });
  });

  // demo car (the "family car") and the locomotive
  const fcar = kit.car(scene, [0, 0, 25.5], 0x4f8fd6, Math.PI); fcar.visible = false;
  const loco = locomotive(kit, scene); loco.visible = false;
  const puffs = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), kit.mat(0x4a4d52, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); puffs.push(m); }
  const scaleGuy = kit.person(scene, [0, 0, 23.2], 1); scaleGuy.visible = false;

  // footprint outlines (S7)
  const outlineMat = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const rect = (x0, x1) => { const g = new THREE.Group(); scene.add(g); const z = 21.6, w = x1 - x0;
    kit.box(g, [w, 0.15, 0.8], 0, [(x0 + x1) / 2, 0.08, z], { material: outlineMat }); kit.box(g, [w, 0.15, 0.8], 0, [(x0 + x1) / 2, 0.08, -z], { material: outlineMat });
    kit.box(g, [0.8, 0.15, 2 * z], 0, [x0, 0.08, 0], { material: outlineMat }); kit.box(g, [0.8, 0.15, 2 * z], 0, [x1, 0.08, 0], { material: outlineMat }); g.visible = false; return g; };
  const fpA = rect(-41.5, -3), fpB = rect(-3, 35.5);

  // hall interior (S13): stage at the east end
  const hall = new THREE.Group(); scene.add(hall); hall.visible = false;
  kit.box(hall, [7, 1.4, 26], 0x3a3f47, [30, 0, 0]);
  const stageMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffb347, emissiveIntensity: 0.9 });
  kit.box(hall, [6, 0.1, 24], 0, [30, 1.42, 0], { material: stageMat });
  const performers = [0, 1, 2].map(k => kit.person(hall, [30, 1.45, -6 + k * 6], 1.2));

  // market stalls (S18)
  const stalls = [];
  for (let n = 0; n < 8; n++) stalls.push(stall(kit, scene, [4 + (n % 4) * 8.5, n < 4 ? -9 : 9], P.cars[n % 6]));
  stalls.forEach(s => (s.visible = false));

  // vignette in the park (S16): people carry one giant pillow; a crane strains with a glass sheet
  const VX = 0, VZ = -125;
  const carry = new THREE.Group(); scene.add(carry); carry.visible = false;
  const bigPillow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), sh.pillowMat); bigPillow.scale.set(10.5, 1.5, 3.2); bigPillow.position.y = 3.1; bigPillow.castShadow = true; carry.add(bigPillow);
  const carriers = []; for (let n = 0; n < 8; n++) carriers.push(kit.person(carry, [-8 + (n >> 1) * 5.2, 0, n % 2 ? 1.6 : -1.6], 1));
  const glass = kit.box(scene, [21, 0.5, 6.4], 0x8fb8d6, [VX + 6, 0, VZ - 14], { roughness: 0.2, metalness: 0.2, unique: true, transparent: true, opacity: 0.85 }); glass.visible = false;
  const vcrane = kit.crane(scene, [VX + 30, VZ - 28], 30, 30); vcrane.group.visible = false;

  // Gus + nest on the shell roof
  const NEST = V3(12.67, SH.H + 0.4, 14);
  const nest = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.45, 8, 16), kit.mat(0x8a6a4a)); nest.rotation.x = Math.PI / 2; nest.position.copy(NEST); nest.castShadow = true; sh.group.add(nest);
  const twigs = []; for (let k = 0; k < 7; k++) { const tw = kit.box(sh.group, [2.4, 0.12, 0.12], 0x6d523a, [NEST.x, NEST.y + 0.2, NEST.z]); tw.rotation.y = k * 0.9; twigs.push(tw); }
  const brief = kit.box(sh.group, [0.7, 0.5, 0.25], 0x5d3a22, [NEST.x - 1.6, NEST.y + 0.1, NEST.z + 0.6]);
  const gus = kit.pigeon(sh.group, 1.6); gus.position.set(NEST.x, NEST.y, NEST.z); gus.visible = false;

  // ---------------- labels ----------------
  const lblX2 = kit.label(scene, '2× FOOTPRINT', [0, 0, 0], 6);
  const lbl120 = kit.label(scene, '120 FT', [0, 0, 0], 6);
  const lbl4000 = kit.label(scene, '4,000 TONS', [0, 0, 0], 6);
  const lbl6ft = kit.label(scene, '6 FT WHEELS', [0, 0, 0], 1.1);
  const lbl180 = kit.label(scene, '180 HP', [0, 0, 0], 2.2);
  const lbl5 = kit.label(scene, '5 MIN', [0, 0, 0], 3);
  const lblETFE = kit.label(scene, 'ETFE', [0, 0, 0], 3.2);
  const lbl70 = kit.label(scene, '70 FT', [VX, 8.5, VZ], 3.2);
  const dim120 = kit.rod(scene, [0, 0, 0], [0, SH.H, 0], 0.35, 0, { material: outlineMat });
  const title = kit.label(scene, 'THE SHED', [0, 0, 0], 10);
  const sub = kit.label(scene, 'New York', [0, 0, 0], 5);
  const commute = kit.bubble(scene, 'Off to work!', [0, 0, 0], 1.5);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);
  const overlays = [hello, lblX2, lbl120, lbl4000, lbl6ft, lbl180, lbl5, lblETFE, lbl70, title, sub, commute, nextB];
  overlays.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const showPop = (o, t, a, b, dur = 0.4) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, dur, ease.back)); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const presence = t => {
    if (t < T0(1)) return 1;
    if (t < T0(6)) return 1 - prog(t, T0(1) + 0.3, 1.4, ease.out);
    if (t < T0(16)) return prog(t, T0(6) + 0.1, 2.6, ease.inOut);
    if (t < T0(18)) return 0;
    return prog(t, T0(18) + 0.4, 3.2, ease.inOut);
  };
  const gusWorld = t => V3(shellX(t) + NEST.x, NEST.y, NEST.z);

  // ---------------- timeline ----------------
  on(t => {
    const inVign = t >= T0(16) && t < T0(17);
    focusSun(inVign ? VX : 0, inVign ? VZ : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // naive box: slam (S1), x-ray (S3), split (S4), gone (S5)
    const naiveOn = t >= T0(1) && t < T0(5) + 0.6;
    halfW.visible = halfE.visible = naiveOn;
    const rise = prog(t, T0(1) + 0.15, 0.9, ease.back);
    const sink = prog(t, T0(5), 0.6, ease.in);
    halfW.scale.y = Math.max(0.001, rise * (1 - sink)); halfE.scale.y = Math.max(0.001, rise * (1 - sink));
    const split = prog(t, T0(4) + 0.1, 0.6, ease.out);
    halfW.position.x = -21.25 - 3 * split; halfE.position.x = 18.25 + 6 * split;
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.5) : 0;
    naiveMat.opacity = 1 - 0.72 * xr; naiveMat.depthWrite = xr < 0.5;
    lonely.visible = t >= T0(3) && t < T0(4);
    lonely.rotation.y = Math.sin(t * 2.5) * 0.8;
    showPop(hello, t, T0(3) + 0.9, T0(4));

    // fixed building + shell assemble (S5)
    const fixedK = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, 1.0, ease.out);
    fixed.visible = fixedK > 0.001; fixed.scale.y = Math.max(0.001, fixedK);
    const sx = shellX(t);
    sh.group.position.x = sx;
    sh.group.visible = t >= T0(5) + 0.6;
    const asm = prog(t, T0(5) + 0.6, 1.6, ease.out);
    sh.group.scale.set(1, Math.max(0.001, t < T0(6) ? asm : 1), 1);
    sh.wheels.forEach(w => (w.rotation.y = -(sx - XN) / SH.R));
    // pillows: deflated in S14, inflate in a ripple during S15
    const infT = at(/inflat/i, T0(15), T0(15) + 2.6);
    sh.pillows.forEach((p, n) => {
      let th = 0.45;
      const TH = 0.75;
      if (t >= T0(14) && t < T0(16)) {
        const d = (p.m.position.x + 19) / 38 + (p.m.position.y / 37) * 0.6;
        th = t < infT ? 0.04 : lerp(0.04, TH, prog(t, infT + d * 1.6, 0.5, ease.back));
      }
      p.m.scale.z = th;
      const sag = th >= 0.45 ? 1 : 1 - (0.45 - th) / 0.41 * 0.14;
      p.m.scale.x = p.base.x * sag; p.m.scale.y = p.base.y * sag;
    });
    const hallOn = t >= T0(13) && t < T0(14);
    const closed = clamp((off(t) - 0.75) / 0.25);
    lightMats.forEach((m, n) => (m.emissiveIntensity = hallOn || t >= T0(19) ? closed * (0.6 + 0.9 * Math.max(0, Math.sin(t * 4 + n * 1.6))) : 0));
    hall.visible = hallOn && off(t) > 0.96; if (hall.visible) hall.scale.y = Math.max(0.01, prog(t, T0(13) + D(13) * 0.85, 0.5, ease.back));
    performers.forEach((p, k) => (p.position.y = 1.45 + Math.abs(Math.sin(t * 6 + k)) * 0.5));

    // crowd on the plaza
    const pr = presence(t);
    crowd.forEach((c, n) => {
      const wx = c.px + Math.sin(t * c.v + c.ph) * 1.8, wz = c.pz + Math.cos(t * c.v * 0.8 + c.ph) * 1.4;
      const k = pr;
      let x = lerp(c.sx, wx, k), z = lerp(c.sz, wz, k);
      c.p.visible = !(t >= T0(16) && t < T0(18)) && !(t >= T0(1) + 1.7 && t < T0(6));
      if (hall.visible && x > 25.5) x = 25.5;
      c.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, z);
    });

    // S7 footprint outlines
    fpA.visible = t >= T0(7) && t < T0(8); fpB.visible = fpA.visible && off(t) > 0.02;
    if (fpB.visible) { const k = off(t); fpB.scale.x = Math.max(0.01, k); fpB.position.x = -3 * (1 - k); }
    lblX2.position.set(16, 50, 0); showPop(lblX2, t, T0(7) + D(7) * 0.6, T0(8));

    // S8 labels
    const ex = sx + SH.L / 2;
    dim120.position.set(ex + 3, 0, SH.W / 2 + 3); dim120.visible = t >= T0(8) && t < T0(9);
    if (dim120.visible) kit.growRod(dim120, prog(t, T0(8) + 0.3, 1.0, ease.out));
    lbl120.position.set(ex + 3, SH.H + 13, SH.W / 2 + 3); showPop(lbl120, t, at(/^120/, T0(8), T0(8) + 1.2), at(/^4/, T0(8) + 1.5, T0(8) + 2.8));
    lbl4000.position.set(sx + 4, SH.H + 12, 6); showPop(lbl4000, t, at(/^4/, T0(8) + 1.5, T0(8) + 2.8), T0(9));

    // S9 wheels: a worker walks beside them
    const bx = sx + SH.L / 2 - 3;
    scaleGuy.visible = t >= T0(9) && t < T0(10); scaleGuy.position.set(bx - 4.2 - (t - T0(9)) * 0.3, 0, 22.4); scaleGuy.rotation.y = Math.PI;
    lbl6ft.position.set(bx, 3.6, SH.W / 2 + 0.6); showPop(lbl6ft, t, T0(9) + D(9) * 0.6, T0(10));

    // S10 locomotive shoves, shell does not care
    loco.visible = t >= T0(10) && t < T0(11);
    const lx = ex + 9.1 + 0.15 * Math.sin(t * 40) * (loco.visible ? 1 : 0);
    loco.position.set(lx, 0, 4); loco.rotation.z = 0.01 * Math.sin(t * 33);
    loco.userData.wheels.forEach(w => (w.rotation.y = t * 25));
    puffs.forEach((m, n) => { const u = ((t - T0(10)) * 0.9 + n / puffs.length) % 1; m.visible = loco.visible; m.position.set(lx + 4 + u * 3, 5.6 + u * 9, 4 - u * 2); m.scale.setScalar(0.8 + u * 2.6); m.material.opacity = 0.8 * (1 - u); });

    // S12 the family car keeps pace with the shell
    fcar.visible = t >= T0(11) && t < T0(13);
    fcar.position.set(ex - 14, 0, 25.4); fcar.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'CylinderGeometry') ch.rotation.y = -(sx - XN) / 0.38; });
    lbl180.position.set(ex - 14, 7.2, 25.4); showPop(lbl180, t, at(/^180/, T0(12), T0(12) + 2.5), T0(13));

    // S13 hall closes over the crowd, "5 MIN"
    lbl5.position.set(ex - 4, 31, -5); showPop(lbl5, t, at(/^five|^5/i, T0(13), T0(13) + 1.4), T0(14));

    // S15 ETFE label
    lblETFE.position.set(sx - 14, 23, -SH.W / 2 - 4.5); showPop(lblETFE, t, at(/ETFE|E-T|ET/i, T0(15), T0(15) + 2.4), T0(16));

    // S16 carry vignette
    carry.visible = glass.visible = vcrane.group.visible = inVign;
    if (inVign) {
      const u = t - T0(16); carry.position.set(VX - 14 + u * 3.2, 0, VZ + 4);
      carriers.forEach((c, n) => (c.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.15));
      bigPillow.position.y = 3.1 + Math.sin(t * 3) * 0.15;
      const lift = Math.max(0, Math.sin(u * 3)) * 0.4;           // crane strains, glass barely lifts
      glass.position.y = lift; glass.rotation.z = 0.02 * Math.sin(u * 9);
      vcrane.aim(VX + 6, glass.position.y + 0.5, VZ - 14);
      lbl70.position.set(carry.position.x, 8.2, VZ + 4);
    }
    showPop(lbl70, t, at(/^70|^seventy/i, T0(16), T0(16) + 3.2), T0(17));

    // Gus in his nest (S17, S19-S20)
    gus.visible = (t >= T0(17) && t < T0(18)) || t >= T0(19);
    const gw = gusWorld(t);
    gus.rotation.y = t < T0(18) ? Math.atan2(-Math.cos(1.05), Math.sin(1.05)) + 0.5 + Math.sin(t * 3) * 0.2 : gusYaw;
    gus.userData.flap(t, t >= T0(17) + 2.6 && t < T0(17) + 3.2);
    commute.position.set(gw.x + 0.6, gw.y + 3.2, gw.z); showPop(commute, t, T0(17) + 0.7, T0(18));

    // S18 stalls pop back onto the plaza
    stalls.forEach((s, n) => { const a = T0(18) + 1.6 + n * 0.25; s.visible = t >= a && t < T0(19) + 1e9 && t >= T0(18); if (s.visible) kit.popScale(s, prog(t, a, 0.45, ease.back)); });
    stalls.forEach(s => { if (t >= T0(19)) s.visible = false; });

    // S19-S20 titles + Next?
    title.position.set(sx + 6, SH.H + 25, 0); sub.position.set(sx + 6, SH.H + 8, 0);
    showPop(title, t, T0(19) + 0.5, T0(20)); showPop(sub, t, T0(19) + 1.0, T0(20));
    { const a = 0.75; nextB.position.set(gw.x + Math.cos(a) * 1.7, gw.y + 0.9, gw.z - Math.sin(a) * 1.7); } showPop(nextB, t, T0(20) + 0.4, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const sx = t => shellX(t), exw = t => shellX(t) + SH.L / 2;
  // final shot geometry: Gus seen from the north-east, looking down onto the roof, Gus low in frame
  const gusYaw = 0.0;
  const nextOff = V3(1.2, 0.2, 2.2);
  const finalCam = (t, u) => {
    const g = gusWorld(t), k = ease.out(u);
    const r = lerp(15.5, 11, k), a = lerp(0.9, 0.6, u), h = lerp(7.2, 5.0, k);
    const pos = V3(g.x + Math.sin(a) * r, g.y + h, g.z + Math.cos(a) * r);
    const toG = g.clone().add(V3(0, 1, 0)).sub(pos).normalize();
    const hd = V3(toG.x, 0, toG.z).normalize(), el = Math.asin(toG.y) + 0.25;
    const look = pos.clone().add(hd.multiplyScalar(Math.cos(el) * 10)).add(V3(0, Math.sin(el) * 10, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  };

  dir.follow(0, (t, u) => { const k = ease.inOut(u); return { pos: [lerp(110, 22, u), lerp(2.4, 26, k), lerp(33, 40, k)], look: [lerp(60, 2, u), lerp(4, 0, k), lerp(24, 0, k)] }; })                    // S0 race down the avenue
    .add({ t0: T0(1), from: { pos: [78, 6, 70], look: [0, 12, 0] }, to: { pos: [62, 30, 86], look: [-4, 18, 0] }, drift: 0.3 })                        // S1 box slams up
    .add({ t0: T0(2), from: { pos: [66, 3.2, 40], look: [10, 10, 0] }, to: { pos: [13, 7, 38], look: [7, 12, 8] }, ease: k => 1 - Math.pow(1 - k, 4), push: 0.05, drift: 0.25 })  // S2-3 push, x-ray
    .add({ t0: T0(4), from: { pos: [96, 22, 92], look: [-6, 14, 0] }, to: { pos: [50, 48, 100], look: [-14, 18, 0] }, drift: 0.35 })                  // S4-5 split, shell forms
    .add({ t0: T0(6), from: { pos: [34, 1.8, 40], look: [6, 4, 4] }, to: { pos: [22, 2.6, 28], look: [-12, 8, -2] }, push: 0.05, drift: 0.25 })          // S6 crowd floods the plaza
    .add({ t0: T0(7), from: { pos: [70, 62, 82], look: [2, 0, 0] }, to: { pos: [86, 48, 40], look: [8, 4, 0] }, drift: 0.2 })                          // S7 roll out, footprint x2
    .add({ t0: T0(8), orbit: { center: [16, 0, 0], radius: 96, radius2: 74, height: 24, height2: 40, a0: 1.25, a1: 0.45, lookY: 24 }, push: 0 })      // S8 120 ft / 4000 t
    .follow(T0(9), (t, u) => { const b = exw(t) - 3; const px = b + lerp(16, -10, u); return { pos: [px, 1.4 + u * 0.6, 27.2], look: [px - 8, 2.4, 20.5] }; })      // S9 wheels on the rail
    .add({ t0: T0(10), from: { pos: [56, 4, 30], look: [30, 4, 4] }, to: { pos: [46, 8, 22], look: [24, 6, 2] }, push: 0.06, drift: 0.3 })            // S10 locomotive
    .follow(T0(11), (t, u) => {                                                                                                                       // S11-12 wheel -> family car
      const b = exw(t) - 3, k = ease.inOut(clamp(u * 1.4));
      return { pos: [b + lerp(4, 2, k), lerp(1.3, 6.5, k), lerp(24, 40, k)], look: [b + lerp(-1, -12, k), lerp(1.2, 3.5, k), lerp(20.5, 24, k)] };
    })
    .follow(T0(13), (t, u) => { const e = exw(t); return { pos: [lerp(-0.5, -2, u), 4.6 + u * 1.2, 13 - u * 3], look: [30, 15 - u * 4, -5] }; })    // S13 inside: hall closes
    .follow(T0(14), (t, u) => {                                                                                                                       // S14-15 up the skin, pillows inflate
      const k = ease.out(clamp(u * 2.2)), x = sx(t);
      return { pos: [x + lerp(34, 12, u), lerp(3, 20, k), -SH.W / 2 - lerp(4, 6, k)], look: [x + lerp(8, -14, u), lerp(10, 18, k), -SH.W / 2 + 1] };
    })
    .add({ t0: T0(16), from: { pos: [VX + 6, 9, VZ + 32], look: [VX - 6, 2, VZ] }, to: { pos: [VX + 26, 9, VZ + 24], look: [VX + 6, 3, VZ - 2] }, push: 0.05, drift: 0.2 })   // S16 carry vs crane
    .follow(T0(17), (t, u) => { const g = gusWorld(t), a = 0.6 + u * 0.9; return { pos: [g.x + Math.sin(a) * 9, g.y + 4.2 - u, g.z + Math.cos(a) * 9], look: [g.x, g.y + 1.0, g.z] }; })  // S17 Gus commutes
    .add({ t0: T0(18), from: { pos: [70, 30, 70], look: [10, 4, 0] }, to: { pos: [46, 16, 52], look: [6, 4, 0] }, drift: 0.3 })                      // S18 plaza returns
    .add({ t0: T0(19), from: { pos: [88, 22, 84], look: [8, 26, 0] }, to: { pos: [76, 28, 70], look: [10, 28, 0] }, ease: ease.inOut, drift: 0.3, push: 0.05 })  // S19 golden hero
    .follow(T0(20), finalCam);                                                                                                                         // S20 in on Gus

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(11), T0(14), at(/^120/, T0(8)), at(/^4/, T0(8) + 1.5), at(/^180/, T0(12)), at(/^70/, T0(16)), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // visibility checks for close shots (logged)
  const check = (name, tt, target) => { const st = sh.group.position.x; sh.group.position.x = shellX(tt); sh.group.visible = true; dir.apply(tt); scene.updateMatrixWorld(true);
    const occ = shellParts.filter(m => !gus.getObjectById(m.id) && m !== nest && !twigs.includes(m));
    if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); sh.group.position.x = st; };
  for (const tt of [T0(17) + 0.3, T1(17) - 0.2, T0(20) + 0.1, T1(20)]) { const g = gusWorld(tt); check('gus', tt, [g.x, g.y + 1, g.z]); }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.4, type: 'thud' }, { t: T0(11), type: 'ding' }, { t: T0(19) + 0.5, type: 'ding' });
  [T0(3) + 0.9, T0(7) + D(7) * 0.6, at(/^120/, T0(8)), at(/^4/, T0(8) + 1.5), T0(9) + D(9) * 0.6, at(/^180/, T0(12)), at(/^five|^5/i, T0(13)), at(/^70/, T0(16)), T0(17) + 0.7, T0(20) + 0.4]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  console.error(`the-shed: ${sh.pillows.length} pillows, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

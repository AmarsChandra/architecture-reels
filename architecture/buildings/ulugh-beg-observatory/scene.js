// Ulugh Beg Observatory (Samarkand) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HH, R, CZ, CY, AMAX, BZ, BR, TW, TZS, TZN, arcLocal, arcWorld, trenchFloor, hillH, hillMesh,
  instBoxes, instGeo, withFollow, liveLabel, placeHud, local, hat, headPivot, HOUSE, poplarList, poplars, dome, stall, pigeonLoft } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const DEG = THREE.MathUtils.degToRad;
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xd8362f, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const SAND = new THREE.Color(0xd9b98a), MARBLE = new THREE.Color(0xf4f1ea), BRASS = new THREE.Color(0xc99a2e);

  // ---------------- ground, hill, roads ----------------
  kit.plane(scene, [2400, 2400], 0xd8c7a3, [0, -0.02, 0]);
  const hill = hillMesh(true); scene.add(hill);
  kit.plane(scene, [9, 560], 0x6f6a64, [0, 0.03, 390]);                                   // main road to the hill
  for (const sx of [-1, 1]) kit.plane(scene, [4, 560], 0xcdb895, [sx * 6.5, 0.05, 390]);  // pavements
  { const d = []; for (let z = 115; z < 670; z += 7) d.push({ p: [0, 0.06, z], s: [0.25, 0.02, 3] }); instBoxes(scene, kit.mat(0xf2efe6), d, false); }
  kit.plane(scene, [560, 9], 0x6f6a64, [-310, 0.03, 140]);                                 // cross street
  kit.plane(scene, [560, 9], 0x6f6a64, [310, 0.03, 140]);

  // ---------------- Samarkand city ----------------
  const rc = rng(1420), houses = [[], [], []], parapets = [], wins = [], poplarL = [];
  const addHouse = (x, z, w, d, h) => {
    houses[Math.floor(rc() * 3)].push({ p: [x, h / 2, z], s: [w, h, d] });
    parapets.push({ p: [x, h + 0.25, z], s: [w + 0.3, 0.5, d + 0.3] });
  };
  for (const sx of [-1, 1]) for (let z = 122; z < 660;) {                                   // road frontage
    const w = 7 + rc() * 6, d = 8 + rc() * 4, h = 4.5 + rc() * 5.5, x = sx * (8.6 + d / 2);
    addHouse(x, z + w / 2, w, d, h);
    for (let k = 0; k < Math.floor(w / 2.6); k++) {
      const zz = z + 1.4 + k * 2.6;
      wins.push({ p: [sx * 8.55, 2.0, zz], s: [0.12, 1.4, 1.0] });
      if (h > 7) wins.push({ p: [sx * 8.55, 5.4, zz], s: [0.12, 1.2, 1.0] });
    }
    z += w + 0.5;
  }
  for (let x = -440; x < 440; x += 17) for (let z = -440; z < 440; z += 17) {
    if (Math.hypot(x, z - BZ) < 122 || (Math.abs(x) < 30 && z > 100) || Math.abs(z - 140) < 9) continue;
    if (rc() > 0.78) continue;
    const w = 9 + rc() * 6, d = 9 + rc() * 6, h = 4 + rc() * 8;
    addHouse(x + rc() * 3, z + rc() * 3, w, d, h);
    if (rc() < 0.35) poplarList(poplarL, x + 9, z + 8, 0.8 + rc() * 0.6);
  }
  houses.forEach((l, i) => instBoxes(scene, kit.mat([0xe2cba4, 0xd4b48c, 0xead7b4][i]), l));
  instBoxes(scene, kit.mat(0xf1e4c8), parapets);
  instBoxes(scene, kit.mat(0x3b3029), wins, false);
  for (const sx of [-1, 1]) for (let z = 124; z < 660; z += 8.5) poplarList(poplarL, sx * 4.9, z + (sx > 0 ? 4 : 0), 0.9 + rc() * 0.35);
  for (let k = 0; k < 70; k++) { const a = k / 70 * Math.PI * 2, r = 118 + rc() * 14; poplarList(poplarL, Math.sin(a) * r, BZ + Math.cos(a) * r, 0.9 + rc() * 0.5); }
  poplars(kit, scene, poplarL);
  [[-48, 175, 1.2], [52, 230, 1.0], [-70, -150, 1.4], [150, 40, 1.1], [-160, 60, 1.0]].forEach(([x, z, s]) => dome(kit, scene, [x, z], s));
  const AWN = [0xd8362f, 0x2f6fb3, 0xf2c14e, 0x3a9a6a, 0xe8762e];
  for (const sx of [-1, 1]) for (let z = 150; z < 420; z += 11 + Math.floor(rc() * 8)) stall(kit, scene, sx * 7.4, z, AWN[Math.floor(rc() * 5)], Math.PI / 2 * sx);

  // traffic + pedestrians
  const cars = [], rV = rng(31);
  for (let n = 0; n < 26; n++) {
    const toward = n % 2 === 0, c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ c, x: toward ? 2.2 : -2.2, v: toward ? 9 + rV() * 5 : -(6 + rV() * 4), z0: rV() * 540 });
  }
  const peds = [];
  for (let n = 0; n < 80; n++) {
    const sx = n % 2 ? 1 : -1, p = local(kit, scene, [0, 0, 0], CLOTH[n % CLOTH.length]);
    if (n % 3 === 0) hat(kit, p, n % 2 ? 0x1d1d1d : 0xffffff);
    peds.push({ p, x: sx * (5.6 + (n % 3) * 0.7), v: (n % 4 < 2 ? 1 : -1) * (1.1 + (n % 5) * 0.25), z0: rV() * 540, ph: rV() * 6 });
  }
  on(t => {
    cars.forEach(o => { const z = 120 + (((o.z0 + o.v * t) % 540) + 540) % 540; o.c.position.set(o.x, 0, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    peds.forEach(o => { const z = 120 + (((o.z0 + o.v * t) % 540) + 540) % 540; o.p.position.set(o.x, Math.abs(Math.sin(t * 8 + o.ph)) * 0.08, z); });
  });

  // pigeon loft on a rooftop at the foot of the hill (Gus's "home")
  const LOFT = V3(95, 7, -41);
  kit.box(scene, [12, 7, 10], 0xead7b4, [LOFT.x, 0, LOFT.z]); kit.box(scene, [12.3, 0.4, 10.3], 0xf1e4c8, [LOFT.x, 7, LOFT.z]);
  pigeonLoft(kit, scene, [LOFT.x, 7.4, LOFT.z], -0.4);
  const loftBirds = [0, 1, 2].map(k => { const b = kit.pigeon(scene, 0.5); b.position.set(LOFT.x - 1.5 + k * 1.4, 11.6, LOFT.z + 0.4); return b; });

  // ---------------- hilltop paving, slope rocks, clouds (texture for motion) ----------------
  { const pv = [], sl = [], rp = rng(44), Rp = 49;
    const seg = (x0, x1, z, along) => { if (x1 - x0 > 0.3) pv.push(along ? { p: [(x0 + x1) / 2, HH + 0.03, z], s: [x1 - x0, 0.03, 0.13] } : { p: [z, HH + 0.03, (x0 + x1) / 2], s: [0.13, 0.03, x1 - x0] }); };
    for (let v = -Rp + 1.25; v < Rp; v += 2.5) {
      const hw = Math.sqrt(Math.max(0, Rp * Rp - v * v));
      // lines of constant z (run along x), split around the trench
      const z = BZ + v;
      if (z > TZN - 0.2 && z < TZS + 0.2) { seg(-hw, -TW - 0.1, z, true); seg(TW + 0.1, hw, z, true); } else seg(-hw, hw, z, true);
      // lines of constant x (run along z), skipped inside the trench strip
      if (Math.abs(v) > TW + 0.1) seg(BZ - hw, BZ + hw, v, false);
      else { seg(BZ - hw, TZN - 0.1, v, false); seg(TZS + 0.1, BZ + hw, v, false); }
    }
    instBoxes(scene, kit.mat(0xb9a074), pv, false);
    for (let k = 0; k < 700; k++) { const a = rp() * Math.PI * 2, r = Math.sqrt(rp()) * (Rp - 2), x = Math.round(Math.sin(a) * r / 2.5) * 2.5, z = BZ + Math.round(Math.cos(a) * r / 2.5) * 2.5 + 1.25; if (Math.abs(x) < 3 && z > TZN - 1 && z < TZS + 1) continue; sl.push({ p: [x + 1.25, HH + 0.02, z], s: [2.3, 0.02, 2.3], c: rp() }); }
    instBoxes(scene, kit.mat(0xe8d6ae), sl.filter(o => o.c < 0.5), false); instBoxes(scene, kit.mat(0xcdb68a), sl.filter(o => o.c >= 0.5), false);
    const rocks = [], shrubs = [];
    for (let k = 0; k < 520; k++) { const a = rp() * Math.PI * 2, r = 53 + rp() * 60, x = Math.sin(a) * r, z = BZ + Math.cos(a) * r; (rp() < 0.55 ? rocks : shrubs).push({ p: [x, hillH(x, z) + 0.2, z], s: [0.8 + rp() * 1.6, 0.5 + rp() * 0.9, 0.8 + rp() * 1.6], r: rp() * 6 }); }
    instGeo(scene, new THREE.IcosahedronGeometry(0.8, 0), kit.mat(0xa8957a), rocks);
    instGeo(scene, new THREE.IcosahedronGeometry(0.9, 0), kit.mat(0x7f9f4e), shrubs);
  }
  const clouds = new THREE.Group(); scene.add(clouds);
  { const rcl = rng(9), cm = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 }), cg = new THREE.IcosahedronGeometry(1, 1);
    for (let k = 0; k < 34; k++) { const g = new THREE.Group(); g.position.set(-500 + rcl() * 1000, 95 + rcl() * 80, -500 + rcl() * 1000); clouds.add(g);
      for (let j = 0; j < 4 + Math.floor(rcl() * 3); j++) { const m = new THREE.Mesh(cg, cm); m.position.set((j - 2) * 9 + rcl() * 4, rcl() * 4, rcl() * 8); m.scale.set(9 + rcl() * 6, 5 + rcl() * 3, 7 + rcl() * 4); g.add(m); } } }
  on(t => { clouds.position.x = t * 4; clouds.visible = !(t >= T0(12) - 0.1 && t < T0(13) + 0.3); });

  // ---------------- hilltop people ----------------
  const hillPeople = [];
  for (let n = 0; n < 10; n++) { const p = local(kit, scene, [0, 0, 0], CLOTH[(n + 3) % 8]); hat(kit, p, 0xffffff); hillPeople.push({ p, a0: n * 0.63, r: 28 + (n % 4) * 4.5, v: (n % 2 ? 1 : -1) * 0.03 }); }
  on(t => hillPeople.forEach(o => { const a = o.a0 + o.v * t; o.p.position.set(Math.sin(a) * o.r, HH + Math.abs(Math.sin(t * 7 + o.a0)) * 0.06, BZ + Math.cos(a) * o.r); o.p.visible = t >= T0(9) && t < T0(12) || t >= T0(15); }));

  // ---------------- the arc (centre-relative group; small = hand-held brass quadrant) ----------------
  const arcG = new THREE.Group(); scene.add(arcG);
  const railMat = kit.mat(0xd9b98a, { unique: true, roughness: 0.7 });
  const NSEG = 55, segLen = R * DEG(1) * 1.03;
  const railLo = [], railHi = [], tickLo = [], tickHi = [];
  const XA = V3(1, 0, 0);
  const basisQ = a => { const N = V3(0, Math.cos(a), Math.sin(a)), Z = new THREE.Vector3().crossVectors(XA, N); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(XA, N, Z)); };
  for (let k = 0; k < NSEG; k++) {
    const a = DEG(k + 0.5), q = basisQ(a), hi = k >= 44;
    for (const sx of [-1, 1]) { const p = arcLocal(a, R + 0.5); (hi ? railHi : railLo).push({ p: [sx * 0.405, p.y, p.z], s: [0.3, 1.0, segLen], q }); }
  }
  for (let k = 0; k <= NSEG; k++) {
    const a = DEG(k), q = basisQ(a), major = k % 5 === 0, p = arcLocal(a, R - 0.012);
    for (const sx of [-1, 1]) (k >= 45 ? tickHi : tickLo).push({ p: [sx * 0.405, p.y, p.z], s: [major ? 0.32 : 0.24, 0.04, major ? 0.11 : 0.06], q });
  }
  const railsLo = instBoxes(arcG, railMat, railLo), railsHi = instBoxes(arcG, railMat, railHi);
  const tickMat = kit.mat(0x3a2a1a);
  const ticksLo = instBoxes(arcG, tickMat, tickLo, false), ticksHi = instBoxes(arcG, tickMat, tickHi, false);
  // brass plate + plumb line (only while hand-held)
  const plateShape = new THREE.Shape(); plateShape.moveTo(0, 0);
  for (let k = 0; k <= 24; k++) { const a = AMAX * k / 24; plateShape.lineTo(R * Math.sin(a), -R * Math.cos(a)); }
  plateShape.lineTo(0, 0);
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: 0.4, bevelEnabled: false }); plateGeo.translate(0, 0, -0.2); plateGeo.rotateY(Math.PI / 2);
  const plateMat = kit.mat(0xc99a2e, { unique: true, metalness: 0.5, roughness: 0.45, transparent: true });
  const plate = new THREE.Mesh(plateGeo, plateMat); plate.castShadow = true; arcG.add(plate);
  const plumb = kit.rod(arcG, [0.5, 0, 0], [0.5, -R * 0.85, -R * 0.05], 0.25, 0x222222);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), kit.mat(0x333333)); bob.position.set(0.5, -R * 0.85, -R * 0.05); arcG.add(bob);
  // radius line for the 40 m label
  const goldMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const radLine = kit.rod(arcG, [0, 0, 0], arcLocal(DEG(22), R - 0.1).toArray(), 0.35, 0, { material: goldMat });
  const pivotBall = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), goldMat); arcG.add(pivotBall);
  // temporary timber props while the arc stands free (local y = -40 is the hilltop when raised 11 m)
  const posts = new THREE.Group(); arcG.add(posts);
  for (let k = 14; k <= 55; k += 4) {
    const a = DEG(k), p = arcLocal(a, R + 1.0);
    for (const sx of [-1, 1]) kit.rod(posts, [sx * 0.4, p.y, p.z], [sx * 1.6, -40, p.z + 0.6], 0.18, 0x8a6a4a, { shadow: true });
    kit.rod(posts, [-1.0, -40 + (p.y + 40) * 0.5, p.z], [1.0, -40 + (p.y + 40) * 0.5, p.z], 0.12, 0x8a6a4a);
  }

  // masonry support under the above-ground end + steps + marble lining (world space)
  const support = new THREE.Group(); scene.add(support);
  for (let k = 40; k < 56; k++) { const p = arcWorld(DEG(k), R + 1.0); if (p.y > HH) kit.box(support, [1.4, p.y - HH + 0.2, segLen * 1.02], 0xcdb48c, [0, HH - 0.1, p.z]); }
  const steps = []; for (let z = TZN + 0.3; z < TZS - 0.3; z += 0.6) for (const sx of [-1, 1]) { const f = trenchFloor(z); steps.push({ p: [sx * 1.15, f + 0.12, z], s: [0.75, 0.5, 0.62] }); }
  const stepMesh = instBoxes(scene, kit.mat(0xcfc3ad), steps);
  const marble = [];
  for (let z = TZN; z < TZS - 0.01; z += 1.45) for (const sx of [-1, 1]) {
    const f = Math.min(trenchFloor(z), trenchFloor(z + 1.45)), h = HH + 0.05 - f;
    const geo = new THREE.BoxGeometry(0.12, h, 1.42); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, kit.mat(0xf4f1ea)); m.position.set(sx * (TW - 0.06), f, z + 0.72); m.receiveShadow = true; scene.add(m);
    marble.push({ m, z });
  }
  // soil filling the trench (dug out / refilled / dug again)
  const lids = [];
  for (let z = TZS - 1.45, i = 0; z > TZN - 1.4; z -= 1.45, i++) {
    const z0 = Math.max(TZN, z), f = Math.min(trenchFloor(z0), trenchFloor(z0 + 1.45)) - 0.3, h = HH + 0.04 - f;
    const geo = new THREE.BoxGeometry(2 * TW + 0.08, h, z0 + 1.45 - z0 + 0.02); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, kit.mat(0xd6c094)); m.position.set(0, f, z0 + 0.725); m.receiveShadow = true; scene.add(m);
    lids.push({ m, i, z: z0 + 0.725 });
  }
  const NL = lids.length;
  const lidK = (i, t) => {
    if (t < T0(6)) return 1;
    if (t < T0(13)) return 1 - prog(t, T0(6) + 0.2 + i * 0.07, 1.3, ease.inOut);
    if (t < T0(14)) return prog(t, T0(13) + 1.4 + (NL - i) * 0.04, 1.0, ease.out);
    if (t < T0(15)) return 1 - prog(t, T0(14) + 0.5 + i * 0.17, 0.8, ease.inOut);
    return 0;
  };

  // diggers (S6), carver (S9), archaeologist (S14)
  const diggers = [0, 1, 2, 3, 4].map(n => { const p = local(kit, scene, [0, 0, 0], CLOTH[n]); hat(kit, p, 0xffffff); const sh = kit.rod(p, [0.3, 1.1, 0.2], [0.3, -0.2, 0.9], 0.04, 0x6b4d33); return { p, sh, z: 8 - n * 5.5, sx: n % 2 ? 1 : -1 }; });
  const clods = []; for (let k = 0; k < 24; k++) { const m = kit.box(scene, [0.5, 0.4, 0.5], 0xb39a74, [0, 0, 0], { center: true }); clods.push({ m, ph: k / 24, sx: k % 2 ? 1 : -1, z: 9 - (k % 12) * 2.3 }); }
  const carver = local(kit, scene, [0, 0, 0], 0xffffff); hat(kit, carver, 0x2f6fb3);
  const chisel = kit.box(carver, [0.08, 0.5, 0.08], 0x555555, [0.35, 0.9, -0.2]);
  const arch = local(kit, scene, [0, 0, 0], 0x8a6a4a); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12), kit.mat(0xe8d9a8)); h.position.y = 1.62; arch.add(h); hat(kit, arch, 0xe8d9a8); }
  const archShovel = kit.rod(arch, [0.35, 1.2, 0.1], [0.2, -0.1, -0.9], 0.05, 0x6b4d33);
  const measurer = local(kit, scene, [1.6, HH, 3.6], 0xd8362f); hat(kit, measurer, 0xffffff);
  const astro = local(kit, scene, [6.7, HH, 28.2], 0x2f6fb3); hat(kit, astro, 0xffffff); astro.rotation.y = 0.3;
  const astroArm = kit.rod(astro, [0, 1.25, 0.15], [-0.6, 1.7, 0.05], 0.07, 0x161616);

  // ---------------- the round building (3 storeys, 46 m across) ----------------
  const storeys = [];
  const NSEGB = 56, segW = 2 * Math.PI * BR / NSEGB * 1.04;
  const nicheShape = new THREE.Shape(); nicheShape.moveTo(-0.75, 0); nicheShape.lineTo(0.75, 0); nicheShape.lineTo(0.75, 5.2); nicheShape.absarc(0, 5.2, 0.75, 0, Math.PI, false); nicheShape.lineTo(-0.75, 0);
  const nicheGeo = new THREE.ExtrudeGeometry(nicheShape, { depth: 0.3, bevelEnabled: false });
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); g.position.set(0, HH + 10 * k, BZ); scene.add(g);
    const wall = [], niche = [], frame = [];
    for (let i = 0; i < NSEGB; i++) {
      const th = i / NSEGB * Math.PI * 2;
      if (k === 0 && Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) < 0.07) continue;   // south doorway
      wall.push({ p: [Math.sin(th) * BR, 5, Math.cos(th) * BR], s: [segW, 10, 1.4], r: th });
      niche.push({ p: [Math.sin(th) * (BR + 0.6), 1.6, Math.cos(th) * (BR + 0.6)], r: th });
      frame.push({ p: [Math.sin(th) * (BR + 0.66), 1.2, Math.cos(th) * (BR + 0.66)], s: [2.0, 0.35, 0.2], r: th });
    }
    instBoxes(g, kit.mat(0xdcc29a), wall);
    instGeo(g, nicheGeo, kit.mat(k === 1 ? 0x2a6fb5 : 0x24508f), niche, false);
    instBoxes(g, kit.mat(0xf2e6cc), frame, false);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.75, BR + 0.75, 1.0, NSEGB, 1, true), kit.mat(0x2cb5c0, { roughness: 0.5 })); band.position.y = 9.3; band.material.side = THREE.DoubleSide; g.add(band);
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.78, BR + 0.78, 0.3, NSEGB, 1, true), kit.mat(0xf2c14e)); band2.position.y = 8.6; g.add(band2);
    if (k > 0) { const fl = new THREE.Mesh(new THREE.RingGeometry(17.5, BR - 0.5, 48), kit.mat(0xcdb48c)); fl.material.side = THREE.DoubleSide; fl.rotation.x = -Math.PI / 2; fl.position.y = 0.05; fl.receiveShadow = true; g.add(fl); }
    if (k === 2) { const par = []; for (let i = 0; i < NSEGB; i += 2) { const th = i / NSEGB * Math.PI * 2; par.push({ p: [Math.sin(th) * BR, 10.6, Math.cos(th) * BR], s: [1.6, 1.2, 1.5], r: th }); } instBoxes(g, kit.mat(0xdcc29a), par); }
    if (k === 0) { kit.box(g, [7, 9.6, 1.6], 0x2cb5c0, [0, 0, BR + 0.9]); kit.box(g, [3.6, 7, 1.8], 0x1d3557, [0, 0, BR + 0.95]); }
    storeys.push(g);
  }
  const diaRod = kit.rod(scene, [-BR - 0.8, HH + 31, BZ], [BR + 0.8, HH + 31, BZ], 0.4, 0, { material: goldMat });
  // dust puffs for the crumble
  const dustMat = kit.mat(0xe6d6b4, { unique: true, transparent: true, opacity: 0.7 }); dustMat.depthWrite = false;
  const dust = []; { const r = rng(77); for (let k = 0; k < 26; k++) { const th = r() * Math.PI * 2, m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustMat); m.castShadow = false; scene.add(m); dust.push({ m, x: Math.sin(th) * (BR + r() * 4), z: BZ + Math.cos(th) * (BR + r() * 4), d: r() * 1.4, s: 1.4 + r() * 2 }); } }
  // grass tufts that cover the forgotten hilltop
  const tufts = []; { const r = rng(5); for (let k = 0; k < 160; k++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 47, x = Math.sin(a) * rr; if (Math.abs(x) < 2.4) continue; tufts.push({ p: [x, HH + 0.2, BZ + Math.cos(a) * rr], s: [1, 0.6 + r() * 0.6, 1], r: r() * 6 }); } }
  const tuftGeo = new THREE.IcosahedronGeometry(0.7, 0);
  const tuftMesh = instGeo(scene, tuftGeo, kit.mat(0x8fb35a), tufts, false);

  // meridian line + star (S7), sun spot (S11), night sky (S12)
  const merMat = kit.mat(0x46d1ff, { unique: true, emissive: 0x2ab8ff, emissiveIntensity: 1.2 });
  const meridian = kit.rod(scene, [0, HH + 0.35, 70], [0, HH + 0.35, -95], 0.3, 0, { material: merMat });
  const star = new THREE.Group(); scene.add(star);
  star.add(new THREE.Mesh(new THREE.SphereGeometry(4.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff3a0, fog: false })));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(10, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.3, fog: false })); star.add(glow);
  const starAt = ph => V3(70 * Math.cos(ph), HH + 52 + 38 * Math.sin(ph), BZ - 120 * Math.sin(ph) * 0.6 - 30);
  const trail = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.5, fog: false })); scene.add(m); trail.push(m); }
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 20), new THREE.MeshBasicMaterial({ color: 0xfff6c8 })); scene.add(spot);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.4, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1, 12, 1, true), beamMat); beam.geometry.translate(0, 0.5, 0); scene.add(beam);
  const nightMat = new THREE.MeshBasicMaterial({ color: 0x0b1636, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const night = new THREE.Mesh(new THREE.SphereGeometry(950, 24, 12), nightMat); scene.add(night); night.renderOrder = -1;
  const NSTAR = 1018, sp = [], rS = rng(1018);
  for (let k = 0; k < NSTAR; k++) { const a = rS() * Math.PI * 2, e = Math.asin(0.08 + 0.92 * rS()); sp.push(Math.cos(e) * Math.cos(a) * 800, Math.sin(e) * 800, Math.cos(e) * Math.sin(a) * 800); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: Math.max(2, stage.renderer.domElement.width / 260), sizeAttenuation: false, fog: false, transparent: true }));
  scene.add(stars);

  // ---------------- Gus ----------------
  const GS = 1.6;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const GUS8 = V3(3.1, HH, 3.2);
  const needle = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.12, 0, { material: kit.mat(0xff4a2e, { unique: true, emissive: 0xff2a00, emissiveIntensity: 0.6 }) });
  const PLINTH = V3(-7, HH, 27);
  kit.box(scene, [2.6, 1.0, 2.6], 0xcdb48c, [PLINTH.x, HH, PLINTH.z]); kit.box(scene, [2.9, 0.18, 2.9], 0xf2e6cc, [PLINTH.x, HH + 1.0, PLINTH.z]);
  const GUSF = V3(PLINTH.x, HH + 1.18, PLINTH.z), GSF = 2.0;

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72, YB = -0.95;            // ~21 %, ~30 %, ~77 % of the frame height
  const wNum = {
    40: wAt(/^(40|forty)/i, 3), 70: wAt(/^(70|seventy)/i, 4), 11: wAt(/^(11|eleven)/i, 6), 51: wAt(/^(51|fifty)/i, 9), 46: wAt(/^(46|forty)/i, 10),
    365: wAt(/^(365|three)/i, 11), six: wAt(/^six/i, 11), ten: wAt(/^(10|ten)/i, 11), under: wAt(/^under/i, 11), thou: wAt(/^thousand/i, 12), y1908: wAt(/^(1908|nineteen)/i, 14), home: wAt(/^home/i, 8), marble: wAt(/^marble/i, 14),
  };
  H(lbl('SAMARKAND · 1400s'), 0.35, T0(1), 0, Y1, 0.085);
  H(lbl('NO TELESCOPE', { color: '#ffd34a' }), 2.6, T0(1), 0, Y2, 0.075);
  H(lbl('BRASS QUADRANT'), T0(1) + 0.5, T0(2), 0, Y1, 0.08);
  H(lbl('1° = TINY', { color: '#ff7a5c' }), T0(2) + 1.4, T0(3), 0, Y1, 0.1);
  H(lbl('BIGGER = FINER'), T0(3) + 0.4, T0(4), 0, Y1, 0.085);
  H(lbl('40 m RADIUS', { color: '#ffd34a' }), wNum[40] ?? T0(3) + 3.4, T0(4), 0, Y2, 0.09);
  H(lbl('1° = 70 cm', { color: '#ffd34a' }), wNum[70] ?? T0(4) + 1.6, T0(5), 0, Y1, 0.1);
  H(lbl('SAGS + SHIFTS', { color: '#ff7a5c' }), T0(5) + 1.6, T0(6), 0, Y1, 0.09);
  H(lbl('!', { color: '#ff4a2e', stroke: '#ffffff' }), T0(5) + 1.0, T0(6), 0.62, Y2 - 0.05, 0.16);
  H(lbl('11 m DEEP', { color: '#ffd34a' }), wNum[11] ?? T0(6) + 1.2, T0(7), 0, Y1, 0.1);
  H(lbl('SOLID ROCK'), T0(6) + 3.4, T0(7), 0, YB, 0.07);
  H(lbl('NORTH ⇄ SOUTH', { color: '#46d1ff' }), T0(7) + 0.5, T0(8), 0, Y1, 0.085);
  const hPeak = H(lbl('HIGHEST POINT', { color: '#fff3a0' }), T0(7) + 2.25, T0(8), 0, Y2, 0.075);
  H(lbl('PIGEON COMPASS'), T0(8) + 0.4, T0(9), 0, Y1, 0.085);
  H(lbl('→ HOME', { color: '#ff7a5c' }), wNum.home ?? T0(8) + 3.2, T0(9), 0, Y2, 0.1);
  H(lbl('MARBLE', { color: '#ffffff' }), T0(9) + 0.5, T0(10), 0, Y1, 0.09);
  H(lbl('51 cm APART', { color: '#ffd34a' }), wNum[51] ?? T0(9) + 2.0, T0(10), 0, Y2, 0.085);
  H(lbl('3 FLOORS'), T0(10) + 2.2, T0(11), 0, Y1, 0.09);
  H(lbl('46 m ACROSS', { color: '#ffd34a' }), wNum[46] ?? T0(10) + 4.0, T0(11), 0, Y2, 0.085);
  const yearL = H(liveLabel(scene, 1, { color: '#ffd34a', maxChars: 17 }), T0(11) + 1.4, T0(12), 0, Y1, 0.075);
  H(lbl('UNDER 1 MIN OFF'), wNum.under ?? T0(11) + 4.6, T0(12), 0, Y2, 0.07);
  const starL = H(liveLabel(scene, 1, { color: '#ffffff', maxChars: 12 }), T0(12) + 0.6, T0(13), 0, Y1, 0.09);
  H(lbl('LOST', { color: '#ff7a5c' }), T0(13) + 1.6, T0(14), 0, Y1, 0.12);
  H(lbl('FOUND · 1908', { color: '#ffd34a' }), wNum.y1908 ?? T0(14) + 0.6, T0(15), 0, Y1, 0.09);
  H(lbl('ULUGH BEG'), T0(15) + 0.4, END + 1, 0, 1.24, 0.12);
  H(lbl('OBSERVATORY'), T0(15) + 0.6, END + 1, 0, 0.98, 0.1);
  H(lbl('Samarkand · 1420s', { color: '#ffe9c2' }), T0(15) + 1.1, T0(16), 0, 0.72, 0.065);
  const nextB = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(16) + 0.5, END + 1, 0.3, -0.44, 0.13);
  const wN = kit.label(scene, 'N', [0, HH + 4.5, -30], 4, { color: '#46d1ff' }); const wS = kit.label(scene, 'S', [0, HH + 3.5, 46], 3.4, { color: '#46d1ff' });
  const wHome = kit.label(scene, 'HOME', [LOFT.x, 17.5, LOFT.z], 6, { color: '#ff7a5c' });
  const wN8 = kit.label(scene, 'N', [0, HH + 3.2, -18], 2.6, { color: '#46d1ff' });

  // ---------------- state helpers ----------------
  const SC0 = 0.008, HAND = V3(6.05, HH + 1.78, 28.0), RAISED = V3(0, CY + 11, CZ);
  const growU = t => prog(t, T0(3) + 0.5, 2.6, ease.inOut);
  const arcState = t => {
    const u = growU(t), sc = SC0 * Math.pow(1 / SC0, u), f = (sc - SC0) / (1 - SC0);
    const sink = prog(t, T0(6) + 2.2, 2.0, ease.inOut);
    const pos = HAND.clone().lerp(RAISED, f).add(V3(0, -11 * sink, 0));
    return { u, sc, pos, sink };
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(15) - 0.2, 1.4);
    setGolden(gk);
    const nk = t < T0(13) ? prog(t, T0(12) - 0.1, 0.9) : 1 - prog(t, T0(13), 0.5);
    const nightK = t >= T0(12) - 0.1 && t < T0(13) + 0.5 ? nk : 0;
    nightMat.opacity = 0.9 * nightK; night.visible = nightK > 0.001; night.position.copy(camera.position);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.55 * nightK); sun.intensity = 2.6 * (1 - 0.7 * nightK);
    if (gk === 0) scene.fog.color.set(P.skyHorizon).lerp(new THREE.Color(0x1a2540), nightK);
    stars.visible = nightK > 0.05; stars.material.opacity = nightK; stars.position.copy(camera.position);
    starGeo.setDrawRange(0, Math.floor(NSTAR * prog(t, T0(12) + 0.4, 3.0, ease.inOut)));
    camera.near = t >= T0(1) && t < T0(4) ? 0.02 : 0.3;

    // arc: hand-held brass -> giant -> free-standing -> sunk in its trench; sandstone -> marble in S9
    const st = arcState(t);
    arcG.scale.setScalar(st.sc); arcG.position.copy(st.pos);
    const wob = t >= T0(5) && t < T0(6) + 2.2 ? prog(t, T0(5) + 0.6, 0.8) : 0;
    arcG.rotation.set(Math.sin(t * 2.3) * 0.012 * wob, 0, Math.sin(t * 7.5) * 0.035 * wob);
    if (wob > 0) arcG.position.y -= 0.9 * wob * (0.5 + 0.5 * Math.sin(t * 3.1));
    const mk = t < T0(9) ? 0 : t < T0(13) ? prog(t, T0(9) + 0.4, 3.2) : 1;
    railMat.color.copy(BRASS).lerp(SAND, clamp(st.u * 1.5)).lerp(MARBLE, mk); railMat.metalness = 0.5 * (1 - clamp(st.u * 1.5));
    plate.visible = st.u < 0.6; plateMat.opacity = 1 - clamp(st.u / 0.6); plumb.visible = bob.visible = st.u < 0.3;
    const radK = prog(t, T0(3) + 2.8, 0.8, ease.out);
    radLine.visible = pivotBall.visible = t >= T0(3) + 2.8 && t < T0(4);
    if (radLine.visible) kit.growRod(radLine, radK);
    posts.visible = st.u > 0.9 && st.sink < 0.02;
    const lost = t >= T0(13) + 0.4 && t < T0(15);
    railsHi.visible = ticksHi.visible = !lost; support.visible = st.sink > 0.98 && !lost;
    stepMesh.visible = t >= T0(9);
    marble.forEach(o => { const ta = T0(9) + 0.3 + (TZS - o.z) / (TZS - TZN) * 3.0; o.m.visible = t >= ta; if (o.m.visible) o.m.scale.y = Math.max(0.01, prog(t, ta, 0.4, ease.out)); });
    lids.forEach(o => { const k = lidK(o.i, t); o.m.visible = k > 0.005; o.m.scale.y = Math.max(0.005, k); });

    // diggers + flying soil (S6)
    const dig = t >= T0(6) && t < T0(7);
    diggers.forEach((d, n) => { d.p.visible = dig; if (dig) { d.p.position.set(d.sx * 2.6, HH, d.z); d.p.rotation.y = d.sx > 0 ? Math.PI : 0; d.p.rotation.z = d.sx * 0.25 * Math.max(0, Math.sin(t * 7 + n)); } });
    clods.forEach(c => { const ph = ((t - T0(6)) * 0.9 + c.ph) % 1; c.m.visible = dig && t < T0(6) + 3.4; if (c.m.visible) { c.m.position.set(c.sx * lerp(0.5, 9, ph), HH - 2 + 9 * Math.sin(ph * Math.PI), c.z); c.m.rotation.set(ph * 6, ph * 4, 0); } });
    // carver (S9)
    carver.visible = t >= T0(9) && t < T0(10);
    if (carver.visible) { const z = lerp(2, -6, (t - T0(9)) / D(9)); carver.position.set(1.15, trenchFloor(z) + 0.4, z); carver.rotation.y = Math.PI; chisel.position.y = 0.9 + Math.abs(Math.sin(t * 13)) * 0.25; }
    measurer.visible = t >= T0(4) && t < T0(5);
    astro.visible = t < T0(3) + 0.6; astroArm.visible = astro.visible;

    // archaeologist (S14)
    arch.visible = t >= T0(14) && t < T0(15);
    if (arch.visible) { const z = lerp(TZS - 0.5, TZS - 1.45 * 4.5, prog(t, T0(14) + 0.3, D(14) - 0.6, ease.linear)); arch.position.set(2.5, HH, z); arch.rotation.y = Math.PI * 0.95; archShovel.rotation.x = 0.4 * Math.max(0, Math.sin(t * 6.5)); }

    // building rises (S10), crumbles (S13), restored (S15)
    storeys.forEach((g, k) => {
      let s = 0;
      if (t >= T0(10) && t < T0(13)) s = prog(t, T0(10) + 0.3 + k * 0.95, 1.0, ease.out);
      else if (t >= T0(13) && t < T0(15)) s = 1 - prog(t, T0(13) + 0.2 + (2 - k) * 0.55, 0.9, ease.in);
      else if (t >= T0(15)) s = 1;
      g.visible = s > 0.005; g.scale.set(1, Math.max(0.005, s), 1);
      g.rotation.z = t >= T0(13) && t < T0(15) ? 0.03 * (1 - s) * (k - 1) : 0;
    });
    diaRod.visible = t >= T0(10) + 3.6 && t < T0(11); if (diaRod.visible) kit.growRod(diaRod, prog(t, T0(10) + 3.6, 0.7, ease.out));
    dust.forEach(o => { const k = (t - T0(13) - 0.3 - o.d) / 1.8; o.m.visible = k > 0 && k < 1 && t < T0(14); if (o.m.visible) { o.m.position.set(o.x, HH + 1 + k * 8, o.z); o.m.scale.setScalar(o.s * (0.4 + k)); } });
    dustMat.opacity = 0.45;
    const tk = t < T0(13) ? 0 : prog(t, T0(13) + 2.0, 1.0, ease.back);
    tuftMesh.visible = tk > 0.01; tuftMesh.scale.set(1, Math.max(0.01, tk), 1); tuftMesh.position.y = (HH + 0.2) * (1 - Math.max(0.01, tk));

    // meridian + star (S7)
    const s7 = t >= T0(7) && t < T0(8);
    meridian.visible = s7; if (s7) kit.growRod(meridian, prog(t, T0(7) + 0.2, 1.2, ease.out));
    wN.visible = wS.visible = s7 && t > T0(7) + 0.9;
    const ph = lerp(0.18, 0.86, clamp((t - T0(7) - 0.3) / (D(7) - 0.3))) * Math.PI;
    star.visible = s7; if (s7) { star.position.copy(starAt(ph)); const pk = Math.max(0, 1 - Math.abs(ph - Math.PI / 2) * 4); glow.scale.setScalar(1 + 1.4 * pk + 0.1 * Math.sin(t * 9)); }
    trail.forEach((m, k) => { const p2 = ph - (k + 1) * 0.035; m.visible = s7 && p2 > 0.18 * Math.PI; if (m.visible) { m.position.copy(starAt(p2)); m.scale.setScalar(1 - k / 20); } });
    // sun spot gliding down the marble scale (S11)
    const s11 = t >= T0(11) && t < T0(12);
    spot.visible = beam.visible = s11;
    if (s11) {
      const a = DEG(lerp(10, 42, prog(t, T0(11) + 0.3, D(11) - 0.4, ease.inOut))), p = arcWorld(a, R - 0.06);
      spot.position.copy(p); spot.quaternion.copy(basisQ(a)); spot.scale.set(1, 1, 1);
      beam.position.copy(p); beam.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0, Math.cos(a), Math.sin(a))); beam.scale.set(1, 46, 1);
    }

    // Gus: compass gag (S8) and the ending (S16)
    let gOn = false; gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); needle.visible = false;
    if (t >= T0(8) && t < T0(9)) {
      gOn = true; gus.scale.setScalar(GS);
      const land = prog(t, T0(8), 0.9, ease.out);
      gus.position.copy(GUS8).add(V3(-6 * (1 - land), 5 * (1 - land), 6 * (1 - land)));
      gus.userData.flap(t, land < 0.98);
      const loftAng = Math.atan2(-(LOFT.z - GUS8.z), LOFT.x - GUS8.x);
      const s = clamp((t - T0(8) - 1.0) / 2.2);                       // needle swing: north -> wild -> locks on home
      let ang = s <= 0 ? Math.PI / 2 : lerp(Math.PI / 2, loftAng, ease.out(s)) + Math.sin(s * 22) * 0.9 * (1 - s);
      if (t < T0(8) + 1.0) ang = Math.PI / 2 * clamp((t - T0(8) - 0.4) / 0.4);
      head.rotation.y = ang;
      gus.position.y += s >= 1 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0;
      if (s > 0.85) {
        needle.visible = true;
        const hp = gus.localToWorld(V3(0.9, 1.2, 0)); gus.updateMatrixWorld(true);
        const hw = head.localToWorld(V3(0.5, 0.2, 0)), dirL = LOFT.clone().add(V3(0, 2.5, 0)).sub(hw);
        const len = dirL.length() * prog(t, T0(8) + 1.0 + 2.2 * 0.85, 0.8, ease.out);
        needle.position.copy(hw); needle.quaternion.setFromUnitVectors(V3(0, 1, 0), dirL.clone().normalize()); needle.scale.set(1, Math.max(0.01, len), 1);
      }
    } else if (t >= T0(16) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(16), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(0, 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      const c = camera.position, faceAng = Math.atan2(-(c.z - GUSF.z), c.x - GUSF.x);
      gus.rotation.y = faceAng + 0.55;
      head.rotation.y = -0.35 + 0.25 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.05 * (land >= 0.98);
    }
    gus.visible = gOn;
    wHome.visible = t >= (wNum.home ?? T0(8) + 3.2) - 0.3 && t < T0(9);
    wN8.visible = t >= T0(8) && t < T0(9);
    loftBirds.forEach((b, k) => { b.rotation.y = Math.sin(t * 1.5 + k) * 0.6; b.position.y = 11.6 + Math.abs(Math.sin(t * 4 + k)) * 0.15; });

    // live counters
    if (t >= T0(11)) {
      const u = clamp((t - (wNum[365] ?? T0(11) + 1.4)) / 1.2);
      let txt = `${Math.round(365 * ease.out(u))} d`;
      if (t >= (wNum.six ?? T0(11) + 3.0)) txt = '365 d 6 h';
      if (t >= (wNum.ten ?? T0(11) + 3.8)) txt = '365 d 6 h 10 min';
      yearL.userData.set(txt);
    }
    if (t >= T0(12)) { const n = Math.round(1018 * ease.out(clamp((t - T0(12) - 0.6) / 2.4))); starL.userData.set(`${n.toLocaleString('en-US')} STARS`); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const on = t >= h.a && t < h.b;
    if (!on) { h.s.visible = false; return; }
    const k = ease.back(clamp((t - h.a) / 0.35));
    placeHud(h.s, cam, h.sx, h.sy, h.frac, k);
  }));
  dir
    // S0 hook: low, fast run up the street between poplars, stalls and traffic, then rise to the empty hilltop
    .follow(0, (t, u) => {
      const k = clamp(u / 0.72), r = clamp((u - 0.72) / 0.28);
      const z = lerp(345, 168, k) - 52 * ease.in(r);
      const y = 2.3 + (HH + 18) * ease.inOut(r), x = -1.2 + 0.8 * Math.sin(u * 7);
      const look = [lerp(0.5, 0, r), lerp(2.6, HH + 2, ease.inOut(r)), lerp(z - 40, 20, ease.inOut(r))];
      return { pos: [x, y, z], look };
    })
    // S1 the hand-held brass quadrant, fast close orbit over the paving
    .follow(T0(1), (t, u) => {
      const a = lerp(-2.2, -0.85, u), r = lerp(1.1, 0.8, u), c = HAND.clone().add(V3(0, -0.2, -0.12));
      return { pos: [c.x + Math.sin(a) * r, c.y + 0.5 - 0.15 * u, c.z + Math.cos(a) * r], look: c.toArray() };
    })
    // S2 macro: swing around the crammed scale
    .follow(T0(2), (t, u) => {
      const a = DEG(lerp(6, 48, u)); arcG.updateMatrixWorld(true);
      const p = arcG.localToWorld(arcLocal(a, R)), w = lerp(0.5, 2.9, u);
      return { pos: [p.x + Math.sin(w) * 0.22, p.y + 0.2, p.z + Math.cos(w) * 0.22], look: p.toArray() };
    })
    // S3 it grows: camera swings back as the arc balloons
    .follow(T0(3), (t, u) => {
      const st = arcState(t), c = st.pos.clone().add(arcLocal(DEG(28), R * 0.75).multiplyScalar(st.sc));
      const dist = 1.5 * R * st.sc + 0.8, a = 0.4 + 1.7 * u;
      return { pos: [c.x + Math.sin(a) * dist, c.y + 0.4 * dist + 0.3, c.z + Math.cos(a) * dist], look: c.toArray() };
    })
    // S4 track along the giant scale, ticks sliding past
    .follow(T0(4), (t, u) => {
      const a = DEG(lerp(4, 26, u)), p = RAISED.clone().add(arcLocal(a, R)), l = RAISED.clone().add(arcLocal(a + DEG(5), R));
      return { pos: [p.x + 2.4, p.y + 1.6, p.z + 1.2], look: [l.x, l.y - 0.2, l.z] };
    })
    // S5 the free-standing arc sags and shifts: orbit around it
    .add({ t0: T0(5), orbit: { center: [0, HH + 6, -4], radius: 24, radius2: 16, height: 1, height2: 8, a0: 0.35, a1: 1.7, lookY: 2 }, push: 0, drift: 0 })
    // S6 dig the trench, sink the arc
    .add({ t0: T0(6), orbit: { center: [0, HH - 3, 0], radius: 22, radius2: 14, height: 25, height2: 17, a0: 0.15, a1: 1.25, lookY: 0 }, push: 0, drift: 0 })
    // S7 run along the meridian line while a star peaks over it
    .follow(T0(7), (t, u) => {
      const z = lerp(52, -8, u), y = HH + 1.6 + 1.2 * u;
      return { pos: [2.4 - 0.8 * u, y, z], look: [0, y + 13, z - 46] };
    })
    // S8 Gus and his "compass": orbit round him with the loft in view
    .follow(T0(8), (t, u) => {
      const a = lerp(-0.9, 0.25, u), d = lerp(6.8, 6.2, u), c = GUS8.clone().add(V3(0.6, 0, 0));
      return { pos: [c.x + Math.sin(a) * d, HH + 2.4, c.z + Math.cos(a) * d], look: [GUS8.x + lerp(0.8, 2.0, u), HH + 1.1, GUS8.z - lerp(0.5, 1.4, u)] };
    })
    // S9 marble lining and carved degrees: fast dolly low over the trench
    .follow(T0(9), (t, u) => {
      const z = lerp(17, -9, u);
      return { pos: [3.3 - 0.6 * u, HH + 2.8, z], look: [0, trenchFloor(z - 7) + 0.5, z - 9] };
    })
    // S10 the round building rises ring by ring
    .add({ t0: T0(10), orbit: { center: [0, HH, BZ], radius: 72, radius2: 52, height: 42, height2: 26, a0: 0.25, a1: 1.75, lookY: 10 }, push: 0, drift: 0 })
    // S11 inside: chase the sun's spot down the marble scale
    .follow(T0(11), (t, u) => {
      const k = ease.inOut(u), sp2 = spot.position;
      return { pos: [lerp(6, -4, k), HH + lerp(22, 14, k), lerp(11, -13, k)], look: [sp2.x, sp2.y, sp2.z] };
    })
    // S12 night: stars fill the sky above the drum
    .add({ t0: T0(12), orbit: { center: [0, HH, BZ], radius: 60, radius2: 44, height: 3, height2: 8, a0: 2.0, a1: 3.3, lookY: 26 }, push: 0, drift: 0 })
    // S13 it crumbles and grass takes the hill
    .add({ t0: T0(13), orbit: { center: [0, HH, BZ], radius: 70, radius2: 52, height: 34, height2: 22, a0: 3.5, a1: 4.8, lookY: 6 }, push: 0, drift: 0 })
    // S14 the archaeologist digs it out
    .follow(T0(14), (t, u) => {
      const z = lerp(TZS - 0.5, TZS - 1.45 * 4.5, u), a = lerp(-0.1, 1.5, u), c = V3(1.2, HH, z - 1.5);
      return { pos: [c.x + Math.sin(a) * 7.5, HH + 6.0 - 1.2 * u, c.z + Math.cos(a) * 7.5], look: [0.4, HH - 3.5, z - 2.5] };
    })
    // S15 golden hour hero: crane up from the slope to the hill
    .add({ t0: T0(15), from: { pos: [56, HH - 4, 86], look: [0, HH + 12, BZ] }, to: { pos: [30, HH + 22, 52], look: [0, HH + 14, BZ] }, ease: ease.linear, push: 0.1, drift: 0.6 })
    // S16 Gus on his plinth, camera gliding alongside
    .follow(T0(16), (t, u) => {
      const d = 30, a = lerp(-0.62, -0.02, u), cy = GUSF.y + 0.75 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.163 * d, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.163 * d, GUSF.z] };
    }, { fov: 34 });
  // fovs for follow shots
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2) + 1.4, T0(3) + 0.3, wNum[40], wNum[70], T0(5) + 1.0, wNum[11], T0(7) + 2.25, wNum.home, wNum[51], wNum[46], wNum[365], wNum.thou, T0(13) + 1.6, wNum.y1908, T0(15) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(3) + 3.1, type: 'thud' }, { t: T0(6) + 4.2, type: 'thud' }, { t: T0(7) + 2.25, type: 'ding' }, { t: (wNum.home ?? T0(8) + 3.2), type: 'ding' }, { t: T0(13) + 0.6, type: 'thud' }, { t: T0(13) + 1.2, type: 'thud' }, { t: (wNum.marble ?? T0(14) + 3), type: 'ding' });
  for (let k = 0; k < 5; k++) sfx.push({ t: T0(10) + 0.5 + k * 0.95, type: 'thud' });

  // framing checks for close shots
  scene.updateMatrixWorld(true);
  const occ = [hill];
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 1.0)) console.error(`ulugh-beg: blocked view in ${name}`); };
  chk('gus8', [GUS8.x - 2.5 + Math.sin(-0.2) * 8, HH + 2.4, GUS8.z + Math.cos(-0.2) * 8], [GUS8.x, HH + 1, GUS8.z]);
  chk('gusF', [GUSF.x + Math.sin(-0.3) * 28, GUSF.y + 6, GUSF.z + Math.cos(-0.3) * 28], GUSF.toArray());
  chk('trench', [3.6, HH + 3.4, 15], [0, HH - 3, 3]);
  chk('hero', [50, HH - 1, 82], [0, HH + 12, BZ]);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

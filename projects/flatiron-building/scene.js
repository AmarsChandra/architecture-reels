// Flatiron Building — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, metres. The lot is the triangle Fifth Ave (x = 0, west side),
// 22nd St (z = 0, south side) and Broadway (diagonal, east side); the prow points north at 23rd St (z = -58).
import { instBoxes, instRods, oldCar, carriage, streetcar, prism, grow, edges } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  renderer.localClippingEnabled = true;
  const labels = [];
  const L = (...a) => { const s = kit.label(...a); s.visible = false; labels.push(s); return s; };
  const B = (...a) => { const s = kit.bubble(...a); s.visible = false; labels.push(s); return s; };

  // ---------------- the lot ----------------
  const LOT = [[0, 0], [27, 0], [2, -58], [0, -58]];
  const INC = [10.72, -10.54], INR = 10.54;                     // incentre + inradius: scaling about it = uniform offset
  const offset = d => grow(LOT, INC, (INR + d) / INR);
  const E = edges(LOT);                                         // 0: 22nd St, 1: Broadway, 2: tip, 3: Fifth Ave
  const FH = 3.7, NF = 22, HT = NF * FH;                        // 22 floors, ~81 m + crown
  const TIP = new THREE.Vector3(1, 0, -58), C = new THREE.Vector3(9, 0, -24);
  const BD = E[1].d, BN = E[1].n;                               // Broadway direction (south-east) and outward normal
  const bwy = (s, off) => [2 + BD[0] * s + BN[0] * off, -58 + BD[1] * s + BN[1] * off];
  const bwyEdgeX = z => 2 + (z + 58) * (25 / 58);

  // ---------------- streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;
  kit.plane(scene, [2600, 2600], WALK, [0, 0, 0]);
  const strip = (cx, cz, len, wid, rotY, color, y) => { const m = kit.box(scene, [len, 0.06, wid], color, [cx, y, cz]); m.rotation.y = rotY; m.castShadow = false; return m; };
  strip(-12, 0, 18, 2600, 0, ASPH, 0.02);                       // Fifth Ave (x -21..-3)
  strip(0, 10, 2600, 14, 0, ASPH, 0.025);                       // 22nd St
  strip(0, -70, 2600, 16, 0, ASPH, 0.03);                       // 23rd St
  for (const z of [-170, 110, 200]) strip(0, z, 2600, 12, 0, ASPH, 0.028);
  for (const x of [-120, 140]) strip(x, 0, 16, 2600, 0, ASPH, 0.021);
  { const [x, z] = bwy(0, 12); strip(x, z, 1400, 14, E[1].rotY, ASPH, 0.035); }
  for (let s = -300; s < 400; s += 8) { const [x, z] = bwy(s, 12); const m = strip(x, z, 3.5, 0.25, E[1].rotY, 0xf2c14e, 0.08); }
  const zebra = [];
  for (let k = 0; k < 8; k++) {
    zebra.push({ p: [-20 + k * 2.2, 0.07, -60.5], s: [1.1, 0.02, 3.5] }, { p: [-20 + k * 2.2, 0.07, 1.7], s: [1.1, 0.02, 3.0] });
    zebra.push({ p: [-1.2, 0.07, 4.5 + k * 1.6], s: [2.4, 0.02, 0.9] }, { p: [-1.2, 0.07, -76 + k * 1.8], s: [2.4, 0.02, 0.9] });
  }
  instBoxes(scene, kit.mat(0xffffff), zebra, false);
  // lamp posts along the sidewalks
  const lamps = [];
  for (let z = -54; z < 0; z += 12) lamps.push({ p: [-2.4, 2.5, z], s: [0.2, 5, 0.2] });
  for (let s = 6; s < 60; s += 12) { const [x, z] = bwy(s, 3.6); lamps.push({ p: [x, 2.5, z], s: [0.2, 5, 0.2] }); }
  instBoxes(scene, kit.mat(0x2d3238), lamps);

  // ---------------- Madison Square park (north-east of the prow) ----------------
  kit.box(scene, [180, 0.3, 170], P.grass, [112, 0, -172]).castShadow = false;
  const rT = rng(23);
  for (let i = 0; i < 70; i++) kit.tree(scene, [30 + rT() * 165, 0.3, -95 + -rT() * 160], 1.6 + rT() * 1.2);
  kit.box(scene, [3, 0.32, 160], 0xd9cfb8, [70, 0.02, -172]).castShadow = false;
  kit.box(scene, [170, 0.32, 3], 0xd9cfb8, [112, 0.02, -150]).castShadow = false;

  // ---------------- filler Manhattan, 1902-ish (mostly 5-10 storeys) ----------------
  const cityA = [], cityB = [], cityG = [], cityC = [], rC = rng(1902);
  const nearB = (x, z, pad) => { const dx = x - 2, dz = z + 58; const s = dx * BD[0] + dz * BD[1]; const off = dx * BN[0] + dz * BN[1]; return Math.abs(off - 12) < 7 + pad; };
  const inStreet = (x, z, w, d) => Math.abs(x + 12) < 9 + w / 2 + 3 || Math.abs(z - 10) < 7 + d / 2 + 3 || Math.abs(z + 70) < 8 + d / 2 + 3 ||
    [-170, 110, 200].some(zz => Math.abs(z - zz) < 6 + d / 2 + 2) || [-120, 140].some(xx => Math.abs(x - xx) < 8 + w / 2 + 2) || nearB(x, z, Math.max(w, d) / 2 + 3);
  for (let x = -330; x < 340; x += 24) for (let z = -400; z < 340; z += 24) {
    const w = 16 + rC() * 6, d = 16 + rC() * 6, cx = x + rC() * 4, cz = z + rC() * 4;
    if (inStreet(cx, cz, w, d)) continue;
    if (cx > 18 && cx < 206 && cz < -80 && cz > -262) continue;              // park
    if (cx > -14 && cx < 44 && cz > -72 && cz < 14) continue;                 // the lot
    if (cx > -60 && cx < 50 && cz > 14 && cz < 72) continue;                  // open corner south of 22nd (S5 camera)
    if (cx > -40 && cx < 30 && cz < -76 && cz > -130) continue;               // plaza north of 23rd (camera paths)
    const dist = Math.hypot(cx - C.x, cz - C.z);
    let h = dist < 160 ? 14 + Math.pow(rC(), 1.6) * 24 : 16 + Math.pow(rC(), 2) * 50;
    if (cx < -20 && cx > -60 && cz < 0 && cz > -140) h = Math.min(h, 26);    // Fifth Ave west side: low, keeps hero views open
    (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w, h, d] });
    for (let y = 3; y < h - 2; y += 3.4) cityG.push({ p: [cx, y, cz], s: [w + 0.3, 1.3, d + 0.3] });
    cityC.push({ p: [cx, h + 0.4, cz], s: [w + 0.8, 0.8, d + 0.8] });
  }
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  instBoxes(cityGrp, kit.mat(0xd8c7a8), cityA); instBoxes(cityGrp, kit.mat(0xb9a38a), cityB);
  instBoxes(cityGrp, kit.mat(0x4f6478, { roughness: 0.35 }), cityG, false); instBoxes(cityGrp, kit.mat(0x8c7a66), cityC, false);
  const rW = rng(77);
  [...cityA, ...cityB].filter(() => rW() < 0.12).forEach(o => {
    const top = o.p[1] + o.s[1] / 2;
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 10), kit.mat(0x8a6a4a)); tw.position.set(o.p[0] + 3, top + 3.5, o.p[2]); tw.castShadow = true; cityGrp.add(tw);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.4, 10), kit.mat(0x6b5240)); cone.position.set(o.p[0] + 3, top + 5.7, o.p[2]); cityGrp.add(cone);
    kit.box(cityGrp, [2.4, 2, 2.4], 0x444444, [o.p[0] + 3, top, o.p[2]]);
  });

  // ---------------- traffic ----------------
  const cars = [], rCar = rng(29), carCols = [0x1f3a5a, 0x2b2b2b, 0x7a2a2a, 0x2f5a3a, 0xd9cfb8, 0x5a3c24];
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const vehicle = () => { const r = rCar(); if (r < 0.45) return oldCar(kit, scene, carCols[Math.floor(rCar() * carCols.length)]); return carriage(kit, scene, carCols[Math.floor(rCar() * carCols.length)]); };
  for (let n = 0; n < 24; n++) cars.push({ g: vehicle(), kind: 'z', lane: [-18, -14.5, -10, -6][n % 4], dir: n % 4 < 2 ? 1 : -1, v: 7 + rCar() * 4, ph: n * 31, a: -260, b: 260 });
  for (let n = 0; n < 12; n++) cars.push({ g: vehicle(), kind: 'x', lane: n % 2 ? 7 : 13, dir: n % 2 ? -1 : 1, v: 6 + rCar() * 3, ph: n * 47, a: -260, b: 260 });
  for (let n = 0; n < 14; n++) cars.push({ g: vehicle(), kind: 'x', lane: n % 2 ? -74 : -66, dir: n % 2 ? -1 : 1, v: 6 + rCar() * 3, ph: n * 39, a: -260, b: 260 });
  for (let n = 0; n < 16; n++) cars.push({ g: vehicle(), kind: 'b', lane: n % 2 ? 8 : 16, dir: n % 2 ? -1 : 1, v: 6 + rCar() * 4, ph: n * 41, a: -260, b: 300 });
  for (let n = 0; n < 2; n++) cars.push({ g: streetcar(kit, scene), kind: 'b', lane: 12, dir: n ? -1 : 1, v: 5, ph: n * 250, a: -260, b: 300 });
  on(t => cars.forEach(c => {
    const s = wrap(c.ph + c.dir * c.v * t, c.a, c.b);
    if (c.kind === 'z') { c.g.position.set(c.lane, 0, s); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else if (c.kind === 'x') { c.g.position.set(s, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
    else { const [x, z] = bwy(s, c.lane); c.g.position.set(x, 0, z); c.g.rotation.y = E[1].rotY + (c.dir > 0 ? 0 : Math.PI); }
    if (c.g.userData.trot) c.g.userData.trot(t + c.ph);
  }));

  // ---------------- people ----------------
  const hatGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.32, 10), brimGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.04, 12);
  const addHat = (p, color = 0x1a1a1a) => { const h = new THREE.Group(); const a = new THREE.Mesh(hatGeo, kit.mat(color)); a.position.y = 0.18; const b = new THREE.Mesh(brimGeo, kit.mat(color)); h.add(a, b); h.position.y = 1.66; p.add(h); return h; };
  const recolor = (p, col) => p.children.forEach(m => m.isMesh && (m.material = kit.mat(col)));
  const walkers = [], rP = rng(55);
  const paths = [
    { f: s => [-1.6, s], a: -57, b: -1 }, { f: s => [-23.5, s], a: -200, b: 120 },
    { f: s => [s, 1.8], a: 0, b: 26 }, { f: s => [s, 18.5], a: -80, b: 120 },
    { f: s => bwy(s, 2.2), a: 1, b: 62 }, { f: s => [s, -60.2], a: -20, b: 40 }, { f: s => [s, -80], a: -120, b: 120 },
    { f: s => [70.5, s], a: -250, b: -95 }, { f: s => [s, -150.5], a: 30, b: 190 },
  ];
  for (let n = 0; n < 110; n++) {
    const pa = paths[n % paths.length], p = kit.person(scene, [0, 0, 0]);
    if (rP() < 0.5) addHat(p); if (rP() < 0.25) recolor(p, [0x4a3b2e, 0x2f3d55, 0x5a2b2b][n % 3]);
    walkers.push({ p, pa, v: (rP() < 0.5 ? -1 : 1) * (1.0 + rP() * 0.6), ph: rP() * 400, off: (rP() - 0.5) * 1.2 });
  }
  on(t => walkers.forEach((w, n) => {
    const s = wrap(w.ph + w.v * t, w.pa.a, w.pa.b), [x, z] = w.pa.f(s);
    w.p.position.set(x + w.off * 0.5, Math.abs(Math.sin(t * 8 + n)) * 0.08, z + w.off * 0.5); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
  }));

  // ---------------- S0: empty lot, fence, outline, tip width ----------------
  const lot = new THREE.Group(); scene.add(lot);
  lot.add(prism(LOT, 0.15, kit.mat(0xa58a68)));
  const fence = [];
  E.forEach((e, i) => { if (i === 2) return; for (let s = 1; s < e.len - 1; s += 2.2) fence.push({ p: [e.a[0] + e.d[0] * s + e.n[0] * 0.4, 1.1, e.a[1] + e.d[1] * s + e.n[1] * 0.4], s: [1.9, 2.2, 0.12], r: e.rotY }); });
  instBoxes(lot, kit.mat(0x355f40), fence);
  const lotWorkers = kit.crowd(lot, 8, [6, -14, 16, -4], 0.15, 4);
  for (let k = 0; k < 6; k++) kit.box(lot, [3, 1.2, 3], 0x8d7a60, [4 + (k % 2) * 10, 0.1, -6 - Math.floor(k / 2) * 14]);
  const glowMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.8 });
  const outline = new THREE.Group(); scene.add(outline);
  const OL = offset(0.6);
  for (let i = 0; i < OL.length; i++) { const a = OL[i], b = OL[(i + 1) % OL.length]; kit.rod(outline, [a[0], 0.5, a[1]], [b[0], 0.5, b[1]], 0.35, 0, { material: glowMat }); }
  const dimBar = kit.rod(scene, [-0.6, 3, -59.2], [2.6, 3, -59.2], 0.18, 0, { material: glowMat });
  const lbl6 = L(scene, '≈ 6 FT', [1, 6.5, -59.5], 3.4);

  // ---------------- naive square tower (S1-S4) ----------------
  const sq = new THREE.Group(); scene.add(sq); sq.position.set(9.5, 0, -10.5);
  kit.box(sq, [17, 55, 17], 0xd9cfbe, [0, 0, 0]);
  const sqWin = [];
  for (let y = 3; y < 54; y += 3.6) for (const [dx, dz, w, d] of [[0, 8.55, 15, 0.1], [0, -8.55, 15, 0.1], [8.55, 0, 0.1, 15], [-8.55, 0, 0.1, 15]]) sqWin.push({ p: [dx, y, dz], s: [w, 1.5, d] });
  instBoxes(sq, kit.mat(0x4f6478, { roughness: 0.3 }), sqWin, false);
  kit.box(sq, [18, 1, 18], 0xb7a890, [0, 55, 0]);
  sq.visible = false;
  const client = kit.person(scene, [2, 0.15, -53], 1.5); addHat(client); recolor(client, 0x3b2a20); client.rotation.y = -0.5;
  const bubClient = B(scene, 'Every inch!', [2, 4.6, -53], 2.0);

  // ---------------- massing prism (S4-S5) ----------------
  const massMat = kit.mat(0xeadfcb, { unique: true, transparent: true });
  const massWinMat = kit.mat(0x4f6478, { unique: true, roughness: 0.3, transparent: true });
  const mass = new THREE.Group(); scene.add(mass);
  mass.add(prism(LOT, HT, massMat));
  const winList = (f0, f1, y0, depth = 0.22, pad = 0.09) => {
    const out = [];
    E.forEach((e, i) => {
      const n = i === 2 ? 1 : Math.floor(e.len / 2.9), ww = i === 2 ? 0.9 : Math.min(1.6, e.len / n * 0.55);
      for (let f = f0; f < f1; f++) for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        out.push({ p: [e.a[0] + (e.b[0] - e.a[0]) * u + e.n[0] * pad, (f - f0) * FH + 1.8 + y0, e.a[1] + (e.b[1] - e.a[1]) * u + e.n[1] * pad], s: [ww, 1.9, depth], r: e.rotY });
      }
    });
    return out;
  };
  instBoxes(mass, massWinMat, winList(0, NF, 0), false);
  mass.visible = false;
  const lbl22 = L(scene, '22 FLOORS', [C.x, HT + 9, C.z], 7);

  // ---------------- steel skeleton: 36 columns, floor beams, braces ----------------
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);
  const steelMat = kit.mat(0xc2452f, { unique: true, emissive: 0x7a1d10, emissiveIntensity: 0.35 }); steelMat.clippingPlanes = [clip];
  const braceMat = kit.mat(0xe8812f, { unique: true, emissive: 0x8a4410, emissiveIntensity: 0.35 }); braceMat.clippingPlanes = [clip];
  const skel = new THREE.Group(); scene.add(skel);
  const SK = offset(-0.4), SE = edges(SK), per = SE.reduce((a, e) => a + e.len, 0);
  const cols = [], colPts = [];
  for (let k = 0; k < 36; k++) {
    let s = (k / 36) * per; let e = SE[0], i = 0; while (s > SE[i].len) { s -= SE[i].len; i++; } e = SE[i];
    const x = e.a[0] + e.d[0] * s, z = e.a[1] + e.d[1] * s; colPts.push([x, z]); cols.push([[x, 0, z], [x, HT + 1, z]]);
  }
  instRods(skel, steelMat, cols, 0.75);
  const beams = [], braces = [];
  for (let f = 1; f <= NF; f++) for (let k = 0; k < 36; k++) { const a = colPts[k], b = colPts[(k + 1) % 36]; beams.push([[a[0], f * FH, a[1]], [b[0], f * FH, b[1]]]); }
  for (let f = 0; f < NF; f += 1) for (let k = (f % 2); k < 36; k += 3) { const a = colPts[k], b = colPts[(k + 1) % 36]; braces.push([[a[0], f * FH, a[1]], [b[0], (f + 1) * FH, b[1]]], [[b[0], f * FH, b[1]], [a[0], (f + 1) * FH, a[1]]]); }
  instRods(skel, steelMat, beams, 0.45);
  instRods(skel, braceMat, braces, 0.22);
  skel.visible = false;
  const lbl36 = L(scene, '36 COLUMNS', [C.x, HT + 7, C.z], 6.5);
  const lblWind = L(scene, '4× WIND', [6, HT - 8, -96], 7);
  const lblWeek = L(scene, '1 FLOOR / WEEK', [C.x, 0, C.z], 6);
  const topWorkers = []; for (let k = 0; k < 5; k++) topWorkers.push(kit.person(scene, [0, 0, 0], 1.2));
  const crn = kit.crane(scene, [40, -30], HT + 22, 46); crn.group.visible = false;

  // ---------------- wind: streaks + arrows ----------------
  const windMat = kit.mat(0xeaf8ff, { unique: true, transparent: true, opacity: 0.85, emissive: 0xbfe8ff, emissiveIntensity: 0.9 });
  const arrowMat = kit.mat(0x5cc8ff, { unique: true, emissive: 0x2a8fd6, emissiveIntensity: 0.6 });
  const streaks = [], rS = rng(91);
  for (let n = 0; n < 70; n++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 10), windMat); scene.add(m); m.visible = false;
    streaks.push({ m, x0: -18 + rS() * 44, u: rS(), ph: rS() * 300, v: 38 + rS() * 18 });
  }
  const arrows = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    kit.rod(g, [0, 0, -10], [0, 0, 3], 1.2, 0, { material: arrowMat });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3, 5.5, 12), arrowMat); cone.rotation.x = Math.PI / 2; cone.position.z = 5; g.add(cone);
    arrows.push(g);
  }
  // mode: [yLo, yHi, zFrom, zTo]
  function windAt(t, mode, k = 1) {
    streaks.forEach(st => {
      if (!mode) { st.m.visible = false; return; }
      const [y0, y1, za, zb] = mode;
      const z = za + wrap(st.ph + st.v * t, 0, zb - za);
      let x = st.x0, ry = 0;
      if (z > -60) {
        if (x < 1) x = Math.min(x, -2.5 - (1 - x) * 0.3);
        else { const ex = bwyEdgeX(z) + 2.5 + (x - 1) * 0.3; if (x < ex) { x = ex; ry = 0.407; } }
      }
      st.m.position.set(x, lerp(y0, y1, st.u), z); st.m.rotation.y = ry; st.m.visible = k > 0.5;
    });
  }

  // ---------------- skin: limestone base, terracotta shaft, crown ----------------
  const stoneMat = kit.mat(0xece4d2), terraMat = kit.mat(0xe2cca2), crownMat = kit.mat(0xd8bf90), corniceMat = kit.mat(0xf1e9d6);
  const skinWin = kit.mat(0x3e5166, { roughness: 0.3 });
  const SKIN = offset(0.0);
  const section = (f0, f1, mat) => {
    const g = new THREE.Group(); g.position.y = f0 * FH; scene.add(g);
    g.add(prism(SKIN, (f1 - f0) * FH, mat));
    instBoxes(g, skinWin, winList(f0, f1, 0, 0.24, 0.08), false);
    g.visible = false; return g;
  };
  const base = section(0, 3, stoneMat), shaft = section(3, 19, terraMat), crown = section(19, NF, crownMat);
  for (const [g, y, d, h] of [[base, 3 * FH - 0.6, 0.7, 1.0], [shaft, 16 * FH - 0.6, 0.6, 1.0], [crown, 3 * FH - 1.0, 1.6, 2.0], [crown, 1.0 * FH, 0.8, 0.6]]) {
    const m = prism(offset(d), h, corniceMat); m.position.y = y; g.add(m);
  }
  // pilasters on the base + crown, rustication stripes on the shaft
  const pil = [];
  E.forEach((e, i) => { if (i === 2) return; const n = Math.floor(e.len / 5.8); for (let k = 0; k <= n; k++) { const u = k / n; pil.push({ p: [e.a[0] + (e.b[0] - e.a[0]) * u + e.n[0] * 0.25, 2 * FH * 0.75, e.a[1] + (e.b[1] - e.a[1]) * u + e.n[1] * 0.25], s: [0.7, 3 * FH * 0.75 * 2 - 0.2, 0.5], r: e.rotY }); } });
  instBoxes(base, stoneMat, pil);
  const stripes = [];
  for (let f = 0; f < 16; f++) E.forEach((e, i) => { const len = e.len; stripes.push({ p: [(e.a[0] + e.b[0]) / 2 + e.n[0] * 0.05, f * FH + 0.4, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.05], s: [len, 0.35, 0.1], r: e.rotY }); });
  instBoxes(shaft, kit.mat(0xc9b083), stripes, false);
  const lblBase = L(scene, 'LIMESTONE BASE', [-9, 6, -38], 5);
  const lblShaft = L(scene, 'TERRACOTTA SHAFT', [-9, 42, -38], 5);
  const lblCrown = L(scene, 'CROWN', [-9, HT + 10, -38], 5);

  // ---------------- bay windows (oriels) on the long faces ----------------
  const oriels = [], orielMat = kit.mat(0xf6ead0), orielWin = kit.mat(0x3e5166, { roughness: 0.25 });
  for (const ei of [3, 1]) {
    const e = E[ei];
    for (const u of [0.16, 0.34, 0.52, 0.7]) {
      const piv = new THREE.Group(); scene.add(piv);
      piv.position.set(e.a[0] + (e.b[0] - e.a[0]) * u, 4 * FH, e.a[1] + (e.b[1] - e.a[1]) * u); piv.rotation.y = e.rotY;
      const lz = [-e.d[1], e.d[0]], sgn = lz[0] * e.n[0] + lz[1] * e.n[1] > 0 ? 1 : -1;
      const inner = new THREE.Group(); piv.add(inner);
      kit.box(inner, [3.8, 8 * FH, 1.8], 0, [0, 0, sgn * 0.9], { material: orielMat });
      for (let f = 0; f < 8; f++) kit.box(inner, [3.2, 2.0, 1.86], 0, [0, f * FH + 0.9, sgn * 0.9], { material: orielWin });
      piv.visible = false; oriels.push({ piv, inner });
    }
  }
  const lblBay = L(scene, 'BAY WINDOWS', [-10, 52, -14], 5);

  // ---------------- 23rd St gawkers, cop, flying hats ----------------
  const gawkers = [], hats = [];
  for (let k = 0; k < 9; k++) { const p = kit.person(scene, [-3 + k * 1.1, 0, -60.6 - (k % 3) * 0.9], 1); p.rotation.y = Math.PI / 2; recolor(p, [0x2f3d55, 0x4a3b2e, 0x5a2b2b][k % 3]); hats.push({ h: addHat(p, 0x222222), p }); gawkers.push(p); }
  const cop = kit.person(scene, [9.5, 0, -61], 1.2); recolor(cop, 0x223a7a); addHat(cop, 0x172552); cop.visible = false;
  const bubCop = B(scene, 'Move along!', [9.5, 3.6, -61], 2.0);
  gawkers.forEach(p => (p.visible = false));

  // ---------------- S5 doubters, S10 fashionable critics ----------------
  const doubters = [];
  for (let k = 0; k < 10; k++) { const p = kit.person(scene, [-24 + (k % 5) * 2.2, 0, 38 + Math.floor(k / 5) * 2], 1); p.rotation.y = Math.PI / 2; if (k % 2) addHat(p); doubters.push(p); }
  const bubFall = B(scene, "It'll fall!", [-20, 3.8, 38], 2.2);
  const lblFolly = L(scene, "BURNHAM'S FOLLY?", [6, HT + 12, -22], 7);
  const swells = [];
  for (let k = 0; k < 6; k++) { const p = kit.person(scene, [-5.5 + (k % 2) * 1.6, 0, -46 + k * 1.8], 1); p.rotation.y = 0; addHat(p, k % 2 ? 0x1a1a1a : 0x6b3a5a); recolor(p, [0x6b3a5a, 0x2f3d55, 0x3b2a20][k % 3]); swells.push(p); }
  const bubCage = B(scene, 'A birdcage?!', [-5, 3.8, -42], 2.0);
  [...doubters, ...swells].forEach(p => (p.visible = false));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const GUSLAND = new THREE.Vector3(1.2, HT + 1.2, -56.2);
  const bubGus = B(scene, 'Whoa!', [0, 0, 0], 3.4);
  const bubNext = B(scene, 'Next?', [GUSLAND.x + 1, GUSLAND.y + 3.6, GUSLAND.z], 2.6);

  // ---------------- cowcatcher ----------------
  const cow = new THREE.Group(); scene.add(cow); cow.position.set(0, 0, 0);
  const COW = [[-0.3, -50], [5.8, -50], [1.6, -61], [-0.3, -61]];
  cow.add(prism(COW, 4.6, kit.mat(0xece4d2)));
  { const m = prism(grow(COW, [1.6, -56], 1.12), 0.5, kit.mat(0x2f6b45)); m.position.y = 4.6; cow.add(m); }
  { const m = prism(grow(COW, [1.6, -56], 1.06), 0.6, kit.mat(0x2f6b45)); m.position.y = 3.2; cow.add(m); }
  const cowWin = []; edges(COW).forEach((e, i) => { if (i === 0) return; const n = Math.max(1, Math.floor(e.len / 2.6)); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; cowWin.push({ p: [e.a[0] + (e.b[0] - e.a[0]) * u + e.n[0] * 0.1, 1.7, e.a[1] + (e.b[1] - e.a[1]) * u + e.n[1] * 0.1], s: [Math.min(1.8, e.len / n * 0.7), 2.4, 0.2], r: e.rotY }); } });
  instBoxes(cow, kit.mat(0xffd98a, { emissive: 0xffb84a, emissiveIntensity: 0.5 }), cowWin, false);
  cow.visible = false;
  const lblCow = L(scene, 'COWCATCHER', [1.5, 11, -60], 3.4);

  // ---------------- titles ----------------
  const title = L(scene, 'FLATIRON BUILDING', [C.x - 2, HT + 34, C.z - 20], 13);
  const sub = L(scene, 'New York · 1902', [C.x - 2, HT + 13, C.z - 20], 5.5);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const growY = (g, k) => { g.visible = k > 0.002; g.scale.y = Math.max(0.002, k); };
  sun.target.position.set(C.x, 0, C.z); sun.position.set(C.x + 120, 200, C.z + 140);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    clip.constant = 1e5;

    // S0-S3 lot
    const lotOn = t < T0(4) + 0.4;
    lot.visible = lotOn;
    lotWorkers.forEach((p, n) => (p.position.x = 6 + ((n * 3 + t * 1.5) % 10)));
    outline.visible = t < T0(1) || (t >= T0(3) && t < T0(4) + 0.6);
    glowMat.emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(t * 5));
    dimBar.visible = t >= 3.4 && t < T0(1); if (dimBar.visible) kit.growRod(dimBar, prog(t, 3.4, 0.4));
    show(lbl6, t, at(/six/i, 3, 3.9) - 0.1, T0(1));

    // S1 square tower rises; S4 sinks
    const sqUp = prog(t, T0(1) + 0.2, 1.8, ease.out), sqDown = prog(t, T0(4), 0.7, ease.in);
    growY(sq, t >= T0(1) && t < T0(4) + 0.7 ? sqUp * (1 - sqDown) : 0);
    client.visible = t >= T0(2) - 0.1 && t < T0(4);
    client.position.y = 0.15 + (t >= T0(3) ? Math.abs(Math.sin((t - T0(3)) * 9)) * 0.5 : 0);
    show(bubClient, t, T0(3) + 0.4, T0(4));

    // S4 massing extrudes, S5 wobble, S6-S7 x-ray
    const ext = prog(t, T0(4) + 0.5, D(4) * 0.7, ease.inOut);
    growY(mass, t >= T0(4) + 0.5 && t < T0(8) ? ext : 0);
    mass.rotation.z = t >= T0(5) && t < T0(6) ? Math.sin((t - T0(5)) * 7) * 0.012 * (1 - prog(t, T1(5) - 1, 1)) : 0;
    show(lbl22, t, at(/^22/, T0(4), T0(4) + 2.4), T0(5));
    const xr = prog(t, T0(7) - 0.1, 0.7);
    massMat.opacity = 1 - 0.85 * xr; massMat.depthWrite = xr < 0.4; massWinMat.opacity = 1 - 0.95 * xr;

    // skeleton: S7 grows, S8 stands in the wind, S9 climbs floor by floor, S10 bare
    skel.visible = t >= T0(7) + 0.2 && t < T1(12) - 0.4;
    if (t >= T0(7) && t < T0(8)) clip.constant = prog(t, T0(7) + 0.4, 2.4, ease.out) * (HT + 2);
    let topH = HT;
    if (t >= T0(9) && t < T0(10)) { const wk = Math.floor(lerp(7, NF + 0.99, prog(t, T0(9) + 0.2, D(9) - 0.5, ease.linear))); topH = Math.min(NF, wk) * FH; clip.constant = topH + 0.5; }
    show(lbl36, t, at(/^36/, T0(7), T0(7) + 3), T0(8));
    crn.group.visible = t >= T0(9) && t < T0(10);
    if (crn.group.visible) { const k = (t * 1.3) % 1; crn.aim(lerp(28, 14, k), topH + 3 + Math.sin(k * Math.PI) * 4, lerp(-34, -20, k)); }
    topWorkers.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(10); p.position.set(4 + n * 3 + Math.sin(t * 2 + n) * 0.8, topH, -6 - n * 5); });
    lblWeek.position.set(C.x + 4, topH + 9, C.z); show(lblWeek, t, at(/^one$/i, T0(9), T0(9) + 3) - 0.1, T0(10));

    // wind
    let mode = null;
    if (t >= T0(5) && t < T0(6)) mode = [6, 84, -170, 60];
    else if (t >= T0(8) && t < T0(9)) mode = [4, 86, -170, 60];
    else if (t >= T0(14) && t < T0(16)) mode = [0.8, 9, -130, 30];
    else if (t >= T0(16) && t < T0(17)) mode = [HT - 6, HT + 10, -140, 10];
    windAt(t, mode);
    arrows.forEach((g, n) => { g.visible = t >= T0(8) && t < T0(9); g.position.set(-4 + n * 9, 18 + n * 22, -90 + Math.sin(t * 6 + n) * 4 + prog(t, T0(8), 0.6) * 12); });
    show(lblWind, t, at(/four/i, T0(8), T0(8) + 1.7) - 0.1, T0(9));

    // S5 doubters, S10 critics
    doubters.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(6); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.25; });
    show(bubFall, t, T0(5) + 0.5, T0(6)); show(lblFolly, t, at(/folly/i, T0(5), T0(5) + 1.7) - 0.1, T0(6));
    swells.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(11); p.rotation.y = Math.sin(t * 3 + n) * 0.4; });
    show(bubCage, t, T0(10) + 0.6, T0(11));

    // S12 skin wraps, bottom to top
    const tb = T0(12) + 0.3;
    growY(base, t >= tb ? prog(t, tb, 0.9, ease.out) : 0);
    growY(shaft, t >= tb + 0.8 ? prog(t, tb + 0.8, 1.6, ease.inOut) : 0);
    growY(crown, t >= tb + 2.5 ? prog(t, tb + 2.5, 0.8, ease.out) : 0);
    show(lblBase, t, tb + 0.2, T0(13)); show(lblShaft, t, tb + 1.4, T0(13)); show(lblCrown, t, tb + 3.0, T0(13));

    // S13 oriels pop out, row by row
    oriels.forEach((o, n) => { const k = t >= T0(13) ? prog(t, T0(13) + 0.3 + n * 0.28, 0.5, ease.back) : 0; o.piv.visible = k > 0.01; o.inner.scale.set(1, Math.max(0.01, Math.min(1, k * 1.2)), Math.max(0.01, k)); });
    show(lblBay, t, T0(13) + 0.6, T0(14));

    // S14-S15 gawkers, flying hats, cop
    const gOn = t >= T0(14) && t < T0(17);
    gawkers.forEach(p => (p.visible = gOn)); cop.visible = gOn;
    const tHat = T0(15) + 1.6;
    hats.forEach((h, n) => {
      const k = t - tHat - n * 0.12;
      if (k > 0) { h.h.position.set(k * (2 + n % 3), 1.66 + k * 6 - k * k * 1.2, k * 5); h.h.rotation.set(k * 6, 0, k * 4); }
      else { h.h.position.set(0, 1.66, 0); h.h.rotation.set(0, 0, 0); }
    });
    cop.position.x = 9.5 - prog(t, tHat + 1.0, 1.5) * 3; cop.rotation.y = Math.PI / 2 + Math.sin(t * 8) * 0.3;
    bubCop.position.set(cop.position.x, 3.6, -61); show(bubCop, t, tHat + 1.2, T0(16));
    gawkers.forEach((p, n) => { if (t > tHat + 1.6) p.position.x = -3 + n * 1.1 - prog(t, tHat + 1.6 + n * 0.05, 1.4) * 9; else p.position.x = -3 + n * 1.1; });

    // S16 Gus tries to land and gets blown away; S19 sits on the prow
    let gOnB = false;
    const tl = T0(16) + 1.5, tb2 = T0(16) + 2.4;
    if (t >= T0(16) && t < T0(17)) {
      gOnB = true;
      if (t < tb2) {
        const k = prog(t, T0(16), tl - T0(16), ease.out);
        gus.position.set(lerp(-26, GUSLAND.x, k), lerp(GUSLAND.y + 14, GUSLAND.y + 0.4, k), lerp(-92, GUSLAND.z - 0.6, k));
        gus.rotation.set(0, -Math.PI / 2 + 0.3, 0); gus.userData.flap(t, true);
      } else {
        const k = t - tb2;
        gus.position.set(GUSLAND.x + k * 9, GUSLAND.y - k * 5, GUSLAND.z + k * 20);
        gus.rotation.set(k * 5, -Math.PI / 2, k * 3); gus.userData.flap(t, true);
      }
    } else if (t >= T0(19) - 0.2) {
      gOnB = true; const k = prog(t, T0(19) - 0.2, 1.0, ease.out);
      gus.position.set(GUSLAND.x - 1 + lerp(-18, 0, k), GUSLAND.y + lerp(10, 0, k), GUSLAND.z + lerp(-14, 0, k));
      gus.rotation.set(0, Math.PI * 0.5 + 0.6 + Math.sin(t * 2) * 0.2, 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOnB;
    bubGus.position.set(gus.position.x + 1.5, gus.position.y + 3.4, gus.position.z); show(bubGus, t, tb2 + 0.1, T0(17));
    show(bubNext, t, T0(19) + 0.8, 1e9);

    // S17 cowcatcher grows
    const cg = t >= T0(17) ? prog(t, T0(17) + 0.4, 1.4, ease.out) : 0;
    growY(cow, cg);
    show(lblCow, t, at(/cow/i, T0(17), T0(17) + 4) - 0.1, T0(18));

    // S18 titles
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const tp = TIP;
  dir.add({ t0: 0, from: { pos: [-14, 4, 62], look: [-8, 2, 22] }, to: { pos: [-17, 24, -88], look: [5, 0, -44] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [72, 42, -112], look: [10, 22, -22] }, to: { pos: [48, 30, -76], look: [10, 26, -16] } })
    .add({ t0: T0(2), from: { pos: [-12, 5, -78], look: [2, 3, -52] }, to: { pos: [9, 4.5, -70], look: [3, 3, -50] }, push: 0.1 })
    .add({ t0: T0(4), orbit: { center: [C.x, 0, C.z], radius: 118, radius2: 140, height: 48, height2: 105, a0: 2.55, a1: 3.35, lookY: 34 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-34, 3.5, 58], look: [6, 28, -26] }, to: { pos: [-28, 5, 50], look: [6, 32, -30] }, push: 0.05, fov: 60 })
    .add({ t0: T0(6), orbit: { center: [C.x, 0, C.z], radius: 150, radius2: 122, height: 62, height2: 50, a0: 1.6, a1: 2.45, lookY: 44 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-48, 62, -178], look: [6, 40, -40] }, to: { pos: [-30, 50, -148], look: [6, 42, -40] } })
    .add({ t0: T0(9), from: { pos: [66, 34, 34], look: [10, 30, -24] }, to: { pos: [58, 82, 26], look: [10, 72, -24] }, push: 0.05 })
    .add({ t0: T0(10), from: { pos: [-17, 3.2, -68], look: [-3, 9, -36] }, to: { pos: [-14, 4.5, -60], look: [-1, 16, -30] }, fov: 60 })
    .add({ t0: T0(11), from: { pos: [-20, 5, -66], look: [0, 5, -40] }, to: { pos: [-100, 52, -128], look: [6, 44, -28] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [-34, 22, -104], look: [0, 30, -32] }, to: { pos: [-26, 34, -92], look: [0, 32, -26] } })
    .add({ t0: T0(14), from: { pos: [-34, 34, -112], look: [1, 22, -58] }, to: { pos: [-8, 3.6, -82], look: [3, 3.5, -58] }, ease: ease.inOut, push: 0.04, drift: 0.2 })
    .add({ t0: T0(16), from: { pos: [-20, HT + 10, -92], look: [1, HT, -58] }, to: { pos: [-10, HT + 6, -82], look: [8, HT - 6, -44] }, push: 0.04 })
    .add({ t0: T0(17), from: { pos: [-15, 5, -80], look: [1, 3.5, -57] }, to: { pos: [10, 4, -76], look: [2, 4, -56] }, push: 0.06 })
    .add({ t0: T0(18), from: { pos: [30, 16, -205], look: [4, 56, -48] }, to: { pos: [14, 36, -158], look: [4, 58, -46] }, ease: ease.inOut, push: 0.05 })
    .add({ t0: T0(19), orbit: { center: [GUSLAND.x, GUSLAND.y, GUSLAND.z], radius: 16, radius2: 11, height: 3, height2: 8, a0: 3.7, a1: 2.7, lookY: 1 }, push: 0 });
  dir.punch([T0(2), T0(6), T0(11), T0(14), at(/six/i, 3, 3.9), at(/^22/, T0(4), null), at(/^36/, T0(7), null), at(/four/i, T0(8), null), at(/^one$/i, T0(9), null), T0(16) + 2.4, T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing check: are shot endpoints blocked by the city?
  scene.updateMatrixWorld(true);
  const occ = []; cityGrp.traverse(o => o.isMesh && occ.push(o));
  dir.shots.forEach((s, i) => {
    if (s.orbit) return;
    for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 1)) console.error(`shot ${i} blocked: ${e.pos} -> ${e.look}`);
  });

  // labels always on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/six/i, 3, 3.9), T0(3) + 0.4, T0(4) + 2.4, T0(7) + 3, T0(12) + 0.5, T0(12) + 1.7, T0(12) + 3.3, T0(13) + 0.6, T0(17) + 1, T0(18) + 0.5, T0(19) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.8, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(11), type: 'ding' }, { t: T0(16) + 2.4, type: 'pop' }, { t: T0(15) + 1.6, type: 'whoosh' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Shanghai Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit ≈ 1 m on the ground; tower heights compressed ~0.475 (632 m -> 300 units).
// Shanghai Tower at the origin, Jin Mao to the west, SWFC to the north-west, the Huangpu river at x ≈ -400..-560.
import { withFollow, towerSkin, skinPt, planR, TWIST, glassTexture, instBoxes, jinMao, swfc, pearl, mixer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  scene.fog.near = 420; scene.fog.far = 1500;
  renderer.localClippingEnabled = true;

  const TH = 300, R0 = 24, ZH = 30, NZ = 9;
  const FINAL = { round: 1, taper: 1, twist: 1 };
  const sc = f => 1 - 0.4 * f;
  const drumR = k => R0 * 0.74 * sc((k + 1) * ZH / TH);
  const P = (a, y, s = 1) => { const [x, z] = skinPt(a, y / TH, FINAL, R0 * s); return [x, z]; };   // final skin point
  const lobeA = (j, y) => j * 2 * Math.PI / 3 + TWIST * (y / TH);                                    // world angle of lobe j at height y
  const polar = (b, r, y) => [Math.cos(b) * r, y, -Math.sin(b) * r];

  // ---------------- ground, river, roads ----------------
  const ASPH = 0x5f6368, WALK = 0xd8d2c6;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  pl(scene, -400, -1400, 1400, 1400, 0.0, WALK);
  pl(scene, -1400, -1400, -560, 1400, 0.0, WALK);
  const RX = [[-232, -218], [78, 92], [298, 312]], RZ = [[-172, -158], [62, 78], [262, 278]];
  for (const [a, b] of RX) pl(scene, a, -1400, b, 1400, 0.03, ASPH);
  for (const [a, b] of RZ) pl(scene, -400, a, 1400, b, 0.04, ASPH);
  const dash = [];
  for (let x = -396; x < 1000; x += 8) dash.push({ p: [x, 0.07, 70], s: [4, 0.02, 0.3] });
  for (let z = -900; z < 900; z += 8) dash.push({ p: [85, 0.07, z], s: [0.3, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  // Lujiazui core: lawn + plazas
  pl(scene, -200, -150, 70, 58, 0.02, 0x9ccf7a);
  pl(scene, -55, -55, 55, 55, 0.05, 0xcfc8ba);
  pl(scene, -135, -20, -65, 45, 0.05, 0xcfc8ba);
  pl(scene, -95, -130, -30, -60, 0.05, 0xcfc8ba);
  const lot = pl(scene, -34, -34, 34, 34, 0.08, 0xa88a64);
  const rT = rng(21), trees = [];
  for (let n = 0; n < 90; n++) { const x = -195 + rT() * 260, z = -145 + rT() * 200; if (Math.hypot(x, z) < 60 || Math.hypot(x + 100, z - 12) < 40 || Math.hypot(x + 62, z + 95) < 40) continue; trees.push(kit.tree(scene, [x, 0, z], 1.6 + rT() * 0.8)); }
  for (let x = -390; x < 700; x += 14) for (const z of [57, 83]) trees.push(kit.tree(scene, [x + (z > 70 ? 7 : 0), 0, z], 1.5));

  // ---------------- city (instanced) ----------------
  const rC = rng(632), A = [], B = [], G = [];
  const edges = (v, lo, hi) => [lo, ...v.flat(), hi];
  const ex = edges(RX, -390, 900), ez = edges(RZ, -900, 900);
  for (let i = 0; i < ex.length - 1; i += 2) for (let j = 0; j < ez.length - 1; j += 2) {
    const bx0 = ex[i] + 4, bx1 = ex[i + 1] - 4, bz0 = ez[j] + 4, bz1 = ez[j + 1] - 4;
    for (let x = bx0; x < bx1 - 10;) {
      const w = Math.min(bx1 - x, 16 + rC() * 18); const cx = x + w / 2; x += w + 6;
      for (let z = bz0; z < bz1 - 10;) {
        const d = Math.min(bz1 - z, 16 + rC() * 18); const cz = z + d / 2; z += d + 6;
        if (cx > -210 && cx < 76 && cz > -156 && cz < 60) continue;            // Lujiazui core
        if (cx < -300 && Math.abs(cz - 60) < 60) continue;                     // pearl tower park
        const dist = Math.hypot(cx, cz), low = cz > 58 && cx > -280 && cx < 380 && cz < 460;   // low-rise south of Century Ave (camera side)
        let h = 12 + Math.pow(rC(), 2.0) * (dist < 400 ? 60 : 35);
        if (dist < 420 && rC() > 0.86) h += 40 + rC() * 60;
        if (low) h = 7 + rC() * 7;
        (rC() > 0.5 ? A : B).push({ p: [cx, h / 2, cz], s: [w - 1, h, d - 1] });
        if (h > 18 && dist < 600) for (let y = 4; y < h - 2; y += 4.5) G.push({ p: [cx, y, cz], s: [w - 0.6, 1.4, d - 0.6] });
      }
    }
  }
  // the Bund across the river
  for (let z = -700; z < 700; z += 22) { const h = 14 + rC() * 14; A.push({ p: [-590, h / 2, z], s: [20, h, 18] }); for (let y = 4; y < h - 2; y += 4) G.push({ p: [-590, y, z], s: [20.4, 1.2, 18.4] }); }
  for (let x = -1300; x < -620; x += 26) for (let z = -800; z < 800; z += 26) { if (rC() > 0.7) continue; const h = 10 + Math.pow(rC(), 2) * 50; B.push({ p: [x, h / 2, z], s: [18, h, 18] }); }
  const cityG = new THREE.Group(); scene.add(cityG);
  instBoxes(cityG, kit.mat(0xd7d0c4), A); instBoxes(cityG, kit.mat(0xb9c0c6), B); instBoxes(cityG, kit.mat(0x7d9cae, { roughness: 0.35 }), G, false);
  // the neighbours
  const JM = [-100, 12], SW = [-62, -95];
  jinMao(kit, scene, JM, 200);
  swfc(kit, scene, SW, 233);
  pearl(kit, scene, [-340, 60], 222);

  // ---------------- traffic, boats, people ----------------
  const CC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47];
  const vehicles = [];
  [[64.5, 1, 15], [67.5, 1, 12], [72.5, -1, 13], [75.5, -1, 16]].forEach(([z, d, v], li) => { for (let n = 0; n < 16; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n + li * 2) % 7]), ax: 'x', c: z, d, v: v + (n % 3), o: n * 70 + li * 23, L: 1100, x0: -400 }); });
  [[81.5, 1, 13], [88.5, -1, 14]].forEach(([x, d, v], li) => { for (let n = 0; n < 12; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n * 3 + li) % 7]), ax: 'z', c: x, d, v, o: n * 90 + li * 31, L: 1100, x0: -550 }); });
  const boats = [];
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [6, 2.2, 22], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]); kit.box(g, [5, 3, 8], 0xf4f1ea, [0, 1.6, 3]); boats.push({ g, x: -440 - (n % 3) * 40, v: n % 2 ? 9 : -8, o: n * 230 }); }
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 60; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'x', c: n % 2 ? 59.5 : 80.5, x0: -390 + rW() * 600, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.6) });
  for (let n = 0; n < 34; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'p', a0: rW() * 6.28, v: 0.04 + rW() * 0.04, r: 36 + rW() * 14 });

  // ---------------- the tower ----------------
  const towerG = new THREE.Group(); scene.add(towerG);
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);
  const skinMat = mk(0xffffff, { roughness: 0.25, metalness: 0.3, transparent: true, emissive: 0xffb36b, emissiveIntensity: 0 });
  skinMat.map = glassTexture('#b6d6ea', '#7fa9c6', '#eef4f8'); skinMat.clippingPlanes = [clipPlane];
  const skin = towerSkin(skinMat, TH, R0); towerG.add(skin);
  const form = { round: 0, taper: 0, twist: 0 }; skin.userData.set(form);
  const roofSh = new THREE.Shape(); for (let j = 0; j <= 96; j++) { const [x, z] = P(j / 96 * Math.PI * 2, TH, 0.995); j ? roofSh.lineTo(x, -z) : roofSh.moveTo(x, -z); }
  const roofGeo = new THREE.ShapeGeometry(roofSh, 4); roofGeo.rotateX(-Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, kit.mat(0xcfd6dc, { roughness: 0.6 })); roof.position.y = TH + 0.15; roof.receiveShadow = true; towerG.add(roof);
  // nine stacked drums (zones) + mechanical floors
  const drums = [], drumMats = [];
  for (let k = 0; k < NZ; k++) {
    const m = mk(0xffffff, { roughness: 0.45, metalness: 0.1, transparent: true, emissive: 0xffd27a, emissiveIntensity: 0 });
    m.map = glassTexture('#d9cfb8', '#b8ae98', '#f5efe2', 10, 6); drumMats.push(m);
    const g = new THREE.Group(); towerG.add(g);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(drumR(k), drumR(k), ZH - 2.2, 40, 1, true), m); cyl.position.y = k * ZH + 1.2 + (ZH - 2.2) / 2; cyl.castShadow = true; g.add(cyl);
    const mech = new THREE.Mesh(new THREE.CylinderGeometry(drumR(k) + 0.4, drumR(k) + 0.4, 2.2, 40), mk(0x5d666f, { transparent: true })); mech.position.y = (k + 1) * ZH - 1.1; g.add(mech);
    g.visible = false; drums.push({ g, m, mech });
  }
  // atrium floors in the gap, with trees, benches and people
  const atria = [];
  for (let k = 1; k < NZ; k++) {
    const y = k * ZH, g = new THREE.Group(); towerG.add(g);
    const sh = new THREE.Shape(); for (let j = 0; j <= 96; j++) { const [x, z] = P(j / 96 * Math.PI * 2, y, 0.985); j ? sh.lineTo(x, -z) : sh.moveTo(x, -z); }
    const hole = new THREE.Path(); hole.absarc(0, 0, drumR(k) - 0.2, 0, Math.PI * 2, false); sh.holes.push(hole);
    const geo = new THREE.ShapeGeometry(sh, 4); geo.rotateX(-Math.PI / 2);
    const slab = new THREE.Mesh(geo, kit.mat(0xe6e1d8)); slab.position.y = y + 0.05; slab.receiveShadow = true; g.add(slab);
    const plants = [], folks = [];
    for (const j of [1, 2]) {
      const b = lobeA(j, y), rS = planR(j * 2 * Math.PI / 3, 1) * R0 * sc(y / TH), rc = (drumR(k) + rS) / 2;
      for (const da of [-0.2, -0.07, 0.06]) { const [x, , z] = polar(b + da, rc + (da > -0.1 ? 1.5 : 0), y); plants.push(kit.tree(g, [x, y, z], 1.3)); }
      for (const da of [-0.34, 0.3]) { const [x, , z] = polar(b + da, rc - 1.6, y); const bn = kit.box(g, [2.6, 0.5, 0.9], 0x8a6a4a, [x, y + 0.45, z]); bn.rotation.y = b + da; kit.box(g, [0.3, 0.45, 0.8], 0x4a4f55, [x, y, z]).rotation.y = b + da; }
      for (let n = 0; n < 4; n++) folks.push({ p: kit.person(g, [0, 0, 0]), b, rc, y, ph: n * 1.7 + j });
    }
    g.visible = false; atria.push({ g, y, k, plants, folks });
  }
  // rings + radial struts at the mechanical floors
  const ringMat = mk(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.2, roughness: 0.5 });
  const rings = [];
  for (let k = 1; k <= NZ; k++) {
    const y = k * ZH, pts = [];
    for (let j = 0; j < 64; j++) { const [x, z] = P(j / 64 * Math.PI * 2, y, 0.975); pts.push(new THREE.Vector3(x, y, z)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 128, 0.45, 6, true), ringMat); towerG.add(tube);
    const struts = [];
    for (let s = 0; s < 12; s++) {
      const a = s / 12 * Math.PI * 2, [x, z] = P(a, y, 0.975), len = Math.hypot(x, z), ux = x / len, uz = z / len, r0 = drumR(Math.min(k, NZ - 1)) * (k === NZ ? 1 : 1);
      const rod = kit.rod(towerG, [ux * r0, y, uz * r0], [x, y, z], 0.28, 0, { material: ringMat });
      const col = kit.box(towerG, [1.3, 1.0, 1.3], 0xffd84a, [x * 0.93, y - 0.5, z * 0.93], { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
      struts.push({ rod, col, x, z, ux, uz });
    }
    tube.visible = false; struts.forEach(s => (s.rod.visible = s.col.visible = false));
    rings.push({ tube, struts, y, k });
  }
  // elevator shaft + car
  const elev = new THREE.Group(); towerG.add(elev); elev.visible = false;
  const shaftM = mk(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.7 });
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) kit.rod(elev, [x, 0, z], [x, 266, z], 0.14, 0, { material: shaftM });
  const car = new THREE.Group(); elev.add(car);
  kit.box(car, [2.8, 3.2, 2.8], 0, [0, 0, 0], { material: mk(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }) });
  kit.box(car, [2.9, 1.1, 1.0], 0x2a3440, [0, 1.6, 1.0]);
  const trail = kit.box(car, [1.1, 14, 1.1], 0, [0, -14, 0], { material: mk(0xfff2c8, { emissive: 0xffe08a, emissiveIntensity: 1, transparent: true, opacity: 0.45 }) }); trail.castShadow = false;
  const deck = kit.box(elev, [10, 0.6, 10], 0, [0, 263, 0], { material: mk(0x9dff8a, { emissive: 0x6cff4a, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }) });
  const CAR_Y0 = 2, CAR_Y1 = 264;

  // ---------------- underground cut-away (S3-S4): section plane at z = 0 ----------------
  const ug = new THREE.Group(); scene.add(ug); ug.visible = false;
  const layers = [];
  const EB = (y0, y1, c) => { const m = kit.box(ug, [300, y1 - y0, 140], c, [0, y0, -70]); layers.push(m); return m; };
  EB(-4, -0.2, 0x9c7b57); EB(-14, -4, 0x958a7a); EB(-26, -14, 0x8a8172); EB(-40, -26, 0x9a8f7c); EB(-58, -40, 0xb49a72); EB(-90, -58, 0x7a6f66);
  const rP = rng(12), specks = [];
  for (let n = 0; n < 160; n++) { const y = -5 - rP() * 82, s = 0.5 + rP() * 1.4; specks.push({ p: [-140 + rP() * 280, y, 0.2], s: [s * 1.6, s * 0.7, 0.4] }); }
  instBoxes(ug, kit.mat(0x6c6358), specks, false);
  const piles = [];
  for (const z of [3, 11, 19]) for (let k = 0; k < 13; k++) { const x = -21 + k * 3.5; if (Math.hypot(x, z) > 24) continue; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 10), kit.mat(0xd6d2ca)); m.geometry.translate(0, -0.5, 0); m.position.set(x, -3.5, z); m.castShadow = true; ug.add(m); piles.push({ m, x, z }); }
  const mat0 = kit.box(ug, [52, 3.4, 26], 0xb9b4aa, [0, -3.6, 13]);
  const pileDim = kit.rod(ug, [34, -3.5, 12], [34, -44.5, 12], 0.4, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.6 }) });

  // ---------------- foundation pour (S5) ----------------
  const pour = new THREE.Group(); scene.add(pour); pour.visible = false;
  const heads = []; for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) heads.push({ p: [i * 1.9, 0.6, j * 1.9], s: [0.9, 1.2, 0.9] });
  const headMesh = instBoxes(pour, kit.mat(0xd6d2ca), heads);
  const concrete = kit.box(pour, [62, 1, 62], 0xb9b4aa, [0, 0.1, 0]);
  const rebar = []; for (let i = -14; i <= 14; i += 4) { rebar.push(kit.rod(pour, [i * 2, 1.7, -30], [i * 2, 1.7, 30], 0.18, 0x8a4a32)); rebar.push(kit.rod(pour, [-30, 1.8, i * 2], [30, 1.8, i * 2], 0.18, 0x8a4a32)); }
  const trucks = []; for (let n = 0; n < 10; n++) trucks.push({ g: mixer(kit, pour, CC[n % 7]), o: n / 10 });
  const booms = []; for (let n = 0; n < 4; n++) { const a = n * Math.PI / 2 + 0.4; booms.push(kit.rod(pour, [Math.cos(a) * 38, 9, Math.sin(a) * 38], [Math.cos(a) * 8, 3, Math.sin(a) * 8], 0.5, 0x0, { material: mk(0xf2b632) })); }
  const crew = kit.crowd(pour, 16, [-28, -28, 28, 28], 2.2, 5);
  const clock = new THREE.Group(); pour.add(clock); clock.position.set(-18, 16, 18);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.6, 32), kit.mat(0xffffff)); face.rotation.x = Math.PI / 2; clock.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(6, 0.5, 8, 32), kit.mat(0x2a3036)); clock.add(rim);
  const hand = new THREE.Group(); clock.add(hand); kit.box(hand, [0.6, 4.6, 0.3], 0xe8402f, [0, 0, 0.5]);
  const hand2 = new THREE.Group(); clock.add(hand2); kit.box(hand2, [0.8, 3.0, 0.3], 0x2a3036, [0, 0, 0.6]);

  // ---------------- wind streaks ----------------
  const NWS = 120, windMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.5, 0.5), mk(0xffffff, { transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.5 }), NWS);
  windMesh.castShadow = false; windMesh.frustumCulled = false; scene.add(windMesh);
  const rWs = rng(33), wind = []; for (let n = 0; n < NWS; n++) wind.push([rWs(), 140 + rWs() * 150, -40 + rWs() * 80, 10 + rWs() * 16]);
  const _o = new THREE.Object3D();

  // ---------------- Gus + characters ----------------
  const gus = kit.pigeon(towerG, 1.3); gus.visible = false;
  const GZ = atria[1];                                    // zone-3 atrium floor (y = 60)
  const gb = lobeA(1, GZ.y), gRS = planR(2 * Math.PI / 3, 1) * R0 * sc(GZ.y / TH), gRC = (drumR(2) + gRS) / 2;
  const gusSpot = polar(gb + 0.3, gRC - 1.6, GZ.y + 0.95);           // on a bench
  const owner = kit.person(towerG, polar(gb + 0.38, gRC - 0.2, GZ.y)); owner.visible = false;
  const crownA = lobeA(1, TH), crownP = polar(crownA, R0 * sc(1) * 0.55, TH);

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}, parent = scene) => { const s = kit.label(parent, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const bub = (txt, p, h, parent = scene) => { const b = kit.bubble(parent, txt, p, h); b.visible = false; b.material.depthTest = false; return b; };
  const lblJM = lab('JIN MAO · 421 m', [JM[0], 70, JM[1]], 9);
  const lblSW = lab('SWFC · 492 m', [SW[0], 120, SW[1]], 10);
  const lblSite = lab('YOUR SITE', [0, 12, 0], 7, { color: '#ffd84a' });
  const lbl632 = lab('632 m', [0, TH + 26, 0], 30);
  const lblClay = lab('SOFT CLAY', [-55, -20, 2], 8, { color: '#ffd9a8' });
  const warn = lab('!', [32, 14, 10], 14, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl980 = lab('980 PILES', [0, -24, 26], 7.5, { color: '#ffffff' });
  const lbl86 = lab('86 m', [42, -26, 12], 6.5, { color: '#ffd84a' });
  const lbl6 = lab('6 m THICK', [30, 9, 30], 6, { color: '#ffffff' });
  const lbl63 = lab('63 HOURS', [-18, 26, 18], 7, { color: '#ffd84a' });
  const whoa = bub('Whoa!', [-14, 250, 24], 12);
  const lbl120 = lab('120°', [0, TH + 30, 0], 30, { color: '#ffd84a' });
  const lbl24 = lab('−24% WIND LOAD', [0, 120, 40], 16, { color: '#9dff8a' });
  const lbl9 = lab('9 ZONES', [-70, TH - 30, 0], 26, { color: '#ffd84a' });
  const zoneNums = []; for (let k = 0; k < NZ; k++) zoneNums.push(lab(String(k + 1), [-(drumR(k) + 14), k * ZH + ZH / 2, 8], 14, { color: '#ffd84a' }, towerG));
  const lbl1215 = lab('12–15 FLOORS EACH', [0, -16, 30], 14);
  const lbl10 = lab('10 m+', [0, 0, 0], 6, { color: '#ffd84a' }, towerG);
  const gapB = lobeA(2, 150), gRS2 = planR(4 * Math.PI / 3, 1) * R0 * sc(0.5);
  const gapDim = kit.rod(towerG, polar(gapB, drumR(4), 150), polar(gapB, gRS2, 150), 0.5, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.7 }) }); gapDim.visible = false;
  lbl10.position.set(...polar(gapB, (drumR(4) + gRS2) / 2 + 2, 157));
  const lblTrees = lab('SKY GARDEN', [0, 0, 0], 2.6, { color: '#9dff8a' }, towerG); lblTrees.position.set(...polar(gb + 0.04, gRC, GZ.y + 9));
  const lblWind = lab('WIND', [-70, 150, 30], 14, { color: '#cfe8ff' });
  const lblHeat = lab('HEAT', [60, 175, 30], 14, { color: '#ffb36b' });
  const lblSlide = lab('SLIDING STRUTS', [0, 0, 0], 7, { color: '#ffd84a' });
  const hey = bub('Hey!', [0, 0, 0], 2.2, towerG); hey.position.set(...polar(gb + 0.38, gRC - 0.2, GZ.y + 2.6));
  const myPh = bub('My penthouse.', [0, 0, 0], 1.6, towerG);
  const lbl55 = lab('55 s', [0, 0, 0], 12, { color: '#ffd84a' }, towerG);
  const lblDeck = lab('OBSERVATION DECK', [0, 284, 0], 9, { color: '#9dff8a' }, towerG);
  const title = lab('SHANGHAI TOWER', [30, TH + 4, 30], 24);
  const sub = lab('Shanghai · 2015', [30, TH - 20, 30], 11);
  const next = bub('Next?', [crownP[0] + 0.8, TH + 2.6, crownP[2]], 2.2, towerG);

  // ---------------- key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t632 = at(/^632|^six/i, T0(1) + 1.5, T0(1) + 3.4);
  const tSink = at(/^sink/i, T0(3), T0(3) + 1.6);
  const t980 = at(/^980|^nine/i, T0(4), T0(4) + 0.5), t86 = at(/^86|^eighty/i, T0(4), T0(4) + 2.5);
  const tPour = at(/^pour/i, T0(5), T0(5) + 0.3), t6 = at(/^six/i, T0(5), T0(5) + 1.2), t63 = at(/^63|^sixty/i, T0(5), T0(5) + 3.4);
  const tSlam = at(/^slam/i, T0(6), T0(6) + 1.5), tShove = at(/^shove/i, T0(6), T0(6) + 3.5);
  const tRound = at(/^round/i, T0(8), T0(8) + 0.1), tTaper = at(/^taper/i, T0(8), T0(8) + 1.3), tTwist = at(/^twist/i, T0(8), T0(8) + 2.3), t120 = at(/^120|^hundred/i, T0(8), T0(8) + 3);
  const tSlides = at(/^slides/i, T0(9), T0(9) + 0.5), tDrops = at(/^drops/i, T0(9), T0(9) + 2.5), t24 = at(/^24|^twenty/i, T0(9), T0(9) + 3.1);
  const t9 = at(/^nine/i, T0(11), T0(11) + 0.9), t12 = at(/^12|^twelve/i, T0(11), T0(11) + 1.8), tLobby = at(/^lobby/i, T0(11), T0(11) + 4.5);
  const tWrap = at(/^wrap/i, T0(12), T0(12) + 0.2), t10 = at(/^10|^ten/i, T0(12), T0(12) + 2.7);
  const tTrees = at(/^trees/i, T0(13), T0(13) + 2.9);
  const tWindW = at(/^wind/i, T0(14), T0(14) + 2.0), tHeat = at(/^heat/i, T0(14), T0(14) + 2.4);
  const tRings = at(/^rings/i, T0(16), T0(16) + 0.8), tBraced = at(/^braced/i, T0(16), T0(16) + 2.4), tSlide = at(/^slide/i, T0(16), T0(16) + 3.9);
  const tDecl = at(/^declares/i, T0(17), T0(17) + 2.9);
  const tElev = at(/^elevators/i, T0(18), T0(18) + 1.4), t55 = at(/^55|^fifty/i, T0(18), T0(18) + 4.5);
  const growK = t => prog(t, T0(1) + 0.4, t632 - T0(1) - 0.2, ease.out);
  const wrapY = t => lerp(-2, TH + 4, prog(t, tWrap - 0.1, T1(12) - tWrap - 0.3, ease.inOut));
  const carY = t => lerp(CAR_Y0, CAR_Y1, prog(t, tElev, t55 + 0.4 - tElev, ease.inOut));
  // Gus flight in S17: from outside the skin into the zone-3 atrium (towerG coords)
  const gusOut = polar(gb + 0.7, gRS + 26, GZ.y + 16);
  const gusPos = t => { const k = prog(t, T0(17) + 0.1, 2.0, ease.out); return [lerp(gusOut[0], gusSpot[0], k), lerp(gusOut[1], gusSpot[1], k) + Math.sin(k * Math.PI) * 3, lerp(gusOut[2], gusSpot[2], k), k]; };
  const swayA = t => t < T0(6) ? 0 : t < T0(7) ? 0.016 * prog(t, tSlam - 0.3, 0.6) : t < T0(9) ? 0.008 : t < tDrops ? 0.007 : t < T0(10) ? lerp(0.007, 0.0025, prog(t, tDrops, 0.6)) : 0;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    skinMat.emissiveIntensity = 0.22 * prog(t, T0(19), 1.4);

    // traffic, boats, people, pour trucks
    vehicles.forEach(c => {
      const s = c.x0 + (((c.o + c.v * c.d * t) % c.L) + c.L) % c.L;
      if (c.ax === 'x') { c.g.position.set(s, 0, c.c); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.c, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    boats.forEach(b => { const z = -700 + (((b.o + b.v * t) % 1400) + 1400) % 1400; b.g.position.set(b.x, 0, z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    walkers.forEach(w => {
      if (w.ax === 'x') { const L = 700, s = -390 + (((w.x0 + 390 + w.v * t) % L) + L) % L; w.p.position.set(s, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.c); }
      else { const a = w.a0 + w.v * t * (w.r > 43 ? 1 : -1); w.p.position.set(Math.cos(a) * w.r, Math.abs(Math.sin(t * 8 + w.a0)) * 0.1, Math.sin(a) * w.r); }
    });

    const ugHide = !(t >= T0(3) && t < T0(5));
    trees.forEach(o => (o.visible = ugHide)); vehicles.forEach(c => (c.g.visible = ugHide)); walkers.forEach(w => (w.p.visible = ugHide));
    // hook labels
    show(lblJM, t, 0.9, T0(1)); show(lblSW, t, 2.0, T0(1)); show(lblSite, t, 3.9, T0(1) + 0.3);

    // tower form + visibility
    const inUG = t >= T0(3) && t < T0(5), inPour = t >= T0(5) && t < T0(6);
    towerG.visible = t >= T0(1) && !inPour;
    lot.visible = t < T0(6);
    form.round = prog(t, tRound, 0.9); form.taper = prog(t, tTaper, 0.8); form.twist = prog(t, tTwist, 1.5);
    skin.userData.set(form);
    roof.visible = form.twist > 0.999 && t >= T0(19);
    skin.scale.y = Math.max(0.01, t < T0(2) ? growK(t) : 1);
    show(lbl632, t, t632, T0(2));
    // sinking (S3), lifted back (S4)
    const sink = t >= T0(3) && t < T0(4) ? prog(t, tSink - 0.4, 1.4, ease.inOut) : t >= T0(4) && t < T0(5) ? 1 - prog(t, T0(4), 0.7) : 0;
    towerG.position.y = -16 * sink + (t >= T0(2) && t < T0(3) ? Math.sin(t * 40) * 0.25 : 0);
    towerG.rotation.x = 0.025 * sink;
    const A = swayA(t); towerG.rotation.z = A * Math.sin(2.6 * t) + (t >= T0(2) && t < T0(3) ? Math.sin(t * 33) * 0.002 : 0);

    // cut-away
    ug.visible = inUG;
    layers.forEach((m, n) => { if (n >= 1 && n <= 3) m.scale.y = 1 + (t < T0(4) ? 0.04 * Math.sin(t * 9 + n) * prog(t, T0(3), 0.5) : 0); });
    show(lblClay, t, T0(3) + 0.3, T0(4)); show(warn, t, tSink + 0.2, T0(4));
    warn.position.set(32, 14 - 16 * sink + 18, 10);
    piles.forEach((p, n) => { const k = prog(t, t980 - 0.4 + (Math.abs(p.x) / 21) * 0.6 + p.z * 0.02, 1.6, ease.out); p.m.scale.y = Math.max(0.01, 41 * k); p.m.visible = t >= T0(4); });
    mat0.visible = t >= T0(4); mat0.scale.x = Math.max(0.01, prog(t, T0(4) + 0.2, 0.5));
    pileDim.visible = t >= t86 - 0.2; pileDim.scale.y = Math.max(0.01, pileDim.userData.len * prog(t, t86 - 0.2, 0.5, ease.out));
    show(lbl980, t, t980, T0(5)); show(lbl86, t, t86, T0(5));

    // pour (S5)
    pour.visible = inPour;
    if (inPour) {
      const ck = prog(t, tPour + 0.2, T1(5) - tPour - 0.4, ease.inOut);
      concrete.scale.y = Math.max(0.01, 3.4 * ck); headMesh.visible = ck < 0.4;
      rebar.forEach(r => (r.visible = ck < 0.55));
      trucks.forEach((tr, n) => {
        const u = ((tr.o + (t - T0(5)) * 0.07) % 1 + 1) % 1, a = u * Math.PI * 2, rx = 46, rz = 46;
        tr.g.position.set(Math.cos(a) * rx, 0, Math.sin(a) * rz); tr.g.rotation.y = -a - Math.PI / 2; tr.g.userData.drum.rotation.x = t * 6 + n;
      });
      booms.forEach((b, n) => { b.material.emissiveIntensity = 0.3 + 0.3 * Math.sin(t * 8 + n); b.rotation.y = 0; });
      crew.forEach((p, n) => { p.position.y = 0.2 + 3.4 * ck + Math.abs(Math.sin(t * 7 + n)) * 0.12; p.position.x += Math.sin(t * 2 + n) * 0.03; });
      hand.rotation.z = -(t - T0(5)) * 9; hand2.rotation.z = -(t - T0(5)) * 0.75;
    }
    show(lbl6, t, t6, T0(6)); show(lbl63, t, t63, T0(6)); lbl63.position.set(-18, 26, 18);

    // wind (S6 flat faces, S9 round)
    const windOn = (t >= T0(6) && t < T0(7)) || (t >= T0(9) && t < T0(10));
    windMesh.visible = windOn;
    if (windOn) {
      const round = t >= T0(9);
      wind.forEach(([a, y, z, len], i) => {
        let x = -170 + (((a * 340 + t * 80) % 340) + 340) % 340, zz = z, yy = y, L = len;
        const R = R0 * (round ? 0.95 : 0.9) * sc(y / TH);
        if (!round) {
          if (Math.abs(z) < R && x > -R - len / 2 && x < R) { // smash into the face: pile up, splash sideways
            const pen = x + R + len / 2; x = -R - len / 2 + Math.min(pen, 2) * 0.2; L = Math.max(1, len - pen * 0.5); zz = z + Math.sign(z || 1) * pen * 0.35; yy = y + Math.sin(i + t * 9) * pen * 0.15;
          }
          if (x >= R) yy = y + Math.sin(t * 7 + i) * 6;
        } else if (Math.abs(x) < R + 10) zz = z + Math.sign(z || 1) * Math.max(0, R + 3 - Math.abs(z)) * Math.cos((x / (R + 10)) * Math.PI / 2);
        _o.position.set(x, yy, zz); _o.rotation.set(0, 0, 0); _o.scale.set(L, 1, 1); _o.updateMatrix(); windMesh.setMatrixAt(i, _o.matrix);
      });
      windMesh.instanceMatrix.needsUpdate = true;
    }
    show(whoa, t, tShove - 0.3, T0(7));
    show(lbl120, t, t120, T0(9));
    show(lbl24, t, t24, T0(10));

    // x-ray, drums, skin wrap
    const drumsOn = t >= T0(11);
    drums.forEach((d, k) => { d.g.visible = drumsOn; });
    let skinOp = 1, clipY = 1e5;
    if (t >= T0(11) && t < T0(12)) skinOp = 1 - 0.88 * prog(t, T0(11), 0.5);
    else if (t >= T0(12) && t < T0(19)) { skinOp = 0.5; clipY = t < T1(12) ? wrapY(t) : 1e5; }
    if (t >= T0(13) && t < T0(14)) skinOp = 0.3;
    if (t >= T0(17) && t < T0(18)) skinOp = 0.28;
    if (t >= T0(18) && t < T0(19)) skinOp = 0.1;
    if (t >= T0(19)) skinOp = lerp(0.5, 1, prog(t, T0(19), 0.8));
    if (t >= T0(12) && t < T0(12) + 0.05) clipY = -2;
    clipPlane.constant = clipY;
    skinMat.opacity = skinOp; skinMat.depthWrite = skinOp > 0.95; skinMat.side = skinOp < 0.95 ? THREE.DoubleSide : THREE.FrontSide;
    // S11: zones light up one by one
    drumMats.forEach((m, k) => {
      const ton = t9 - 0.1 + k * 0.33;
      const glow = t >= T0(11) && t < T0(12) ? (t >= ton ? 0.25 + 0.6 * Math.max(0, 1 - (t - ton) / 0.6) : 0) : 0;
      m.emissiveIntensity = glow + (t >= T0(19) ? 0.2 : 0);
      m.opacity = t >= T0(18) && t < T0(19) ? 0.3 : 1; m.depthWrite = m.opacity > 0.95;
    });
    drums.forEach(d => { d.mech.material.opacity = t >= T0(18) && t < T0(19) ? 0.3 : 1; });
    zoneNums.forEach((s, k) => { s.visible = t >= t9 - 0.1 + k * 0.33 && t < T0(12); if (s.visible) pop(s, t, t9 - 0.1 + k * 0.33); });
    show(lbl9, t, t9, T0(12)); show(lbl1215, t, t12, T0(12)); lbl1215.position.set(0, 25, 60);
    // atria appear as the skin wraps past them
    atria.forEach(a => {
      a.g.visible = t >= T0(12) && (t >= T1(12) || wrapY(t) > a.y) && !(t >= T0(18) && t < T0(19));
      a.folks.forEach((f, n) => { const b = f.b + Math.sin(t * 0.9 + f.ph) * 0.25; const [x, , z] = polar(b, f.rc + Math.sin(f.ph) * 1.2, a.y); f.p.position.set(x, a.y + Math.abs(Math.sin(t * 8 + f.ph)) * 0.08, z); });
      a.plants.forEach((p, n) => { const k = a === GZ ? prog(t, tTrees - 0.3 + n * 0.08, 0.5, ease.back) : 1; p.scale.setScalar(Math.max(0.01, (1.1 + (n % 4) * 0.15) * k)); p.rotation.z = Math.sin(t * 1.5 + n) * 0.03; });
    });
    show(lbl10, t, t10, T0(13)); gapDim.visible = t >= t10 - 0.2 && t < T0(13);
    if (gapDim.visible) gapDim.scale.y = Math.max(0.01, gapDim.userData.len * prog(t, t10 - 0.2, 0.4, ease.out));
    show(lblTrees, t, tTrees, T0(14));

    // S14 skin flex, S15-S16 rings and struts
    const flex = t >= T0(14) && t < T0(16) ? 0.016 * (t < T0(15) ? 1 : 1 - prog(t, T0(15), 0.6)) : t >= T0(16) && t < T0(17) ? 0.006 : 0;
    skin.scale.set(1 + flex * Math.sin(t * 9), 1, 1 + flex * Math.cos(t * 7.3));
    show(lblWind, t, tWindW, T0(15)); show(lblHeat, t, tHeat, T0(15));
    const ringsOn = t >= T0(15);
    rings.forEach((r, n) => {
      const k = prog(t, Math.min(tRings, T0(15) + 0.25) - 0.3 + n * 0.08, 0.5, ease.back);
      r.tube.visible = ringsOn && k > 0.01 && t < T0(18); r.tube.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
      r.struts.forEach((s, m) => {
        const ks = prog(t, tBraced - 0.3 + n * 0.05 + m * 0.02, 0.5, ease.out), vis = t >= tBraced - 0.3 && ks > 0.01 && t < T0(18);
        kit.growRod(s.rod, ks); s.rod.visible = vis && t >= T0(16);
        const sl = t >= tSlide - 0.2 && t < T0(19) ? Math.sin(t * 6 + m + n) * 0.8 : 0;
        s.col.visible = vis && t >= T0(16); s.col.position.set(s.x * 0.93 + s.ux * sl, r.y - 0.5, s.z * 0.93 + s.uz * sl);
      });
    });
    ringMat.emissiveIntensity = t >= T0(15) && t < T0(17) ? 0.3 + 0.5 * Math.max(0, Math.sin(t * 5)) : 0.15;
    show(lblSlide, t, tSlide - 0.1, T0(17)); lblSlide.position.set(...polar(0.6, R0 * 1.3, 150 + 14));

    // Gus (S17) and at the crown (S20)
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const [x, y, z, k] = gusPos(t); gus.position.set(x, y, z); gus.rotation.y = gb + Math.PI / 2 + 0.6; gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.rotation.y = gb + Math.PI * 0.95 + Math.sin(t * 3) * 0.2;
    } else if (t >= T0(20) - 0.2) {
      gOn = true; const k = prog(t, T0(20) - 0.2, 1.3, ease.out);
      gus.position.set(crownP[0] + lerp(-30, 0, k), TH + lerp(26, 0, k), crownP[2] + lerp(30, 0, k)); gus.rotation.y = 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    owner.visible = t >= T0(17) && t < T0(18); owner.rotation.y = gb;
    show(hey, t, T0(17) + 2.2, tDecl - 0.1);
    myPh.position.set(gusSpot[0], gusSpot[1] + 2.2, gusSpot[2]); show(myPh, t, tDecl - 0.1, T0(18));

    // S18 elevator
    elev.visible = t >= T0(18) && t < T0(19);
    const cy = carY(t); car.position.y = cy; trail.visible = t > tElev && t < t55 + 0.3;
    deck.material.emissiveIntensity = t >= t55 ? 0.5 + 0.5 * Math.sin(t * 10) : 0.2;
    show(lbl55, t, t55, T0(19)); lbl55.position.set(-16, cy + 8, 8);
    show(lblDeck, t, t55 - 0.3, T0(19));

    // finale
    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));
    show(next, t, T0(20) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const cornerA = -Math.PI / 4, [cx0, cz0] = skinPt(cornerA, 190 / TH, { round: 0, taper: 0, twist: 0 }, R0);
  const insideCam = (b0, b1, r, y, u) => { const b = lerp(b0, b1, u); return polar(b, r, y); };
  // S0 hook: low along Century Avenue, past Jin Mao, swinging to the empty site
  dir.follow(0, (t, u) => {
    const k = ease.inOut(u);
    const pos = [lerp(-250, -40, u), lerp(5, 14, k), lerp(70, 84, k)];
    const l0 = [JM[0] + 20, 90, JM[1]], l1 = [SW[0], 110, SW[1]], l2 = [0, 4, 0];
    const a = clamp(u * 2), b = clamp(u * 2 - 1);
    const look = [0, 1, 2].map(i => lerp(lerp(l0[i], l1[i], ease.inOut(a)), l2[i], ease.inOut(b)));
    return { pos, look };
  })
    .add({ t0: T0(1), from: { pos: [70, 14, 150], look: [0, 40, 0] }, to: { pos: [170, 120, 320], look: [-25, 150, -10] }, push: 0, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [60, 50, 80], look: [0, 8, 0] }, to: { pos: [38, 7, 52], look: [0, 3, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(3), from: { pos: [75, -28, 115], look: [0, -14, 0] }, to: { pos: [-30, -22, 100], look: [0, -18, 0] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(5), from: { pos: [95, 70, 110], look: [0, 0, 0] }, to: { pos: [42, 26, 58], look: [-4, 2, 0] }, drift: 0.4 })
    .add({ t0: T0(6), from: { pos: [-150, 170, 170], look: [0, 200, 0] }, to: { pos: [-95, 230, 115], look: [0, 225, 0] }, drift: 0.2 })
    .follow(T0(7), (t, u) => {
      const k = ease.inOut(clamp((u - 0.12) / 0.88));
      const near = [cx0 + 16, 192, cz0 + 20], nearL = [cx0, 188, cz0];
      const a = lerp(0.75, 1.9, k), r = lerp(0, 300, k);
      const far = [Math.cos(a) * r * 0.7, 190, Math.sin(a) * r * 0.7 + 60];
      const pos = [lerp(near[0], far[0], k) + u * 3, lerp(near[1], far[1], k), lerp(near[2], far[2], k)];
      const look = [lerp(nearL[0], 0, k), lerp(nearL[1], 165, k), lerp(nearL[2], 0, k)];
      return { pos, look };
    })
    .add({ t0: T0(9), from: { pos: [-170, 150, 160], look: [0, 190, 0] }, to: { pos: [-105, 215, 120], look: [0, 210, 0] }, drift: 0.25 })
    .add({ t0: T0(10), from: { pos: [34, 95, 44], look: [0, 125, 0] }, to: { pos: [30, 150, 38], look: [0, 200, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(11), from: { pos: [150, 150, 300], look: [0, 140, 0] }, to: { pos: [-60, 150, 320], look: [0, 140, 0] }, push: 0.04, drift: 0 })
    .follow(T0(12), (t, u) => {
      const y = clamp(wrapY(t), 10, TH), a = lerp(0.9, 2.0, u);
      return { pos: [Math.cos(a) * 110, y + 25, Math.sin(a) * 110], look: [0, y - 5, 0] };
    })
    .follow(T0(13), (t, u) => {
      const y = GZ.y, pos = insideCam(gb - 0.62, gb - 0.22, gRC + 0.6, y + lerp(9, 6.5, u), ease.linear(u));
      const look = polar(gb + lerp(0.0, 0.2, u), gRC, y + 1.5);
      return { pos, look };
    })
    .add({ t0: T0(14), from: { pos: [52, 118, 62], look: [0, 136, 0] }, to: { pos: [34, 158, 40], look: [0, 150, 0] }, drift: 0.6 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 62, radius2: 46, height: 172, height2: 160, a0: 0.4, a1: -0.7, lookY: 150 }, push: 0 })
    .follow(T0(17), (t, u) => {
      const [x, y, z, k] = gusPos(Math.min(t, T0(17) + 1.9));
      const ob = gb + 0.75;
      const pos = [x + Math.cos(ob) * lerp(18, 7, k), y + lerp(5, 2.2, k), z - Math.sin(ob) * lerp(18, 7, k)];
      return { pos, look: [x, y + 0.8, z] };
    })
    .follow(T0(18), (t, u) => {
      const cy = carY(t), a = lerp(0.6, 1.5, u);
      return { pos: [Math.cos(a) * 52, cy + 12, Math.sin(a) * 52], look: [0, cy + 4, 0] };
    })
    .follow(T0(19), (t) => {
      const u = clamp((t - T0(19)) / (timing.duration - T0(19)));
      const k = ease.inOut(clamp(u / 0.62)), k2 = ease.out(clamp((u - 0.62) / 0.38));
      const oa = -1.1 + 0.9 * clamp((u - 0.62) / 0.38), orr = lerp(30, 13, k2);
      const p0 = [300, 70, 470], p1 = [120, 230, 230], p2 = [crownP[0] + Math.cos(oa) * orr, TH + lerp(16, 6.5, k2), crownP[2] + Math.sin(oa) * orr];
      const l0 = [-60, 160, -40], l1 = [0, 230, 0], l2 = [crownP[0], TH + 2.2, crownP[2]];
      const m = (a, b, c) => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], k), c[i], k2));
      return { pos: m(p0, p1, p2), look: m(l0, l1, l2) };
    });

  // punch-zooms on punchlines and numbers
  dir.punch([1.4, T0(2), t632, t980, t86, t63, tSlam, T0(7), t120, t24, T0(10), t9, t10, T0(15), tSlide, tDecl, t55, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.9, 2.0, 3.9, t632, T0(3) + 0.3, t980, t86, t6, t63, tShove - 0.3, t120, t24, t9, t12, t10, tTrees, tWindW, tHeat, tSlide - 0.1, T0(17) + 2.2, tDecl - 0.1, t55, T0(19) + 0.6, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tSink + 0.6, type: 'thud' }, { t: t980 + 0.8, type: 'thud' }, { t: t980 + 1.2, type: 'thud' }, { t: T1(12) - 0.3, type: 'ding' }, { t: tRings, type: 'ding' }, { t: t55 + 0.4, type: 'ding' }, { t: T0(17) + 2.1, type: 'thud' });

  // visibility check for the atrium and Gus close shots (final form, skin hidden as glass is see-through)
  {
    skin.userData.set(FINAL); drums.forEach(d => (d.g.visible = true)); atria.forEach(a => (a.g.visible = true)); scene.updateMatrixWorld(true);
    const occ = []; drums.forEach(d => d.g.traverse(x => x.isMesh && occ.push(x))); atria.forEach(a => a.g.traverse(x => x.isMesh && occ.push(x)));
    const occ2 = occ.filter(x => !atria.some(a => a.plants.some(p => p === x.parent)));
    let b1 = 0, b2 = 0;
    for (let u = 0; u <= 1; u += 0.25) { const p = insideCam(gb - 0.42, gb - 0.25, gRC + 0.4, GZ.y + 4, u); if (!kit.isClear(occ2, p, polar(gb + 0.04, gRC, GZ.y + 1.5), 0.5)) b1++; }
    for (let u = 0; u <= 1; u += 0.1) { const [x, y, z, k] = gusPos(T0(17) + 0.1 + u * 1.9); const ob = gb + 0.75; const pos = [x + Math.cos(ob) * lerp(18, 7, k), y + lerp(5, 2.2, k), z - Math.sin(ob) * lerp(18, 7, k)]; if (!kit.isClear(occ, pos, [x, y + 0.8, z], 0.5)) b2++; }
    console.error(`shanghai: atrium cam blocked ${b1}/5, gus cam blocked ${b2}/11`);
    skin.userData.set({ round: 0, taper: 0, twist: 0 }); drums.forEach(d => (d.g.visible = false)); atria.forEach(a => (a.g.visible = false));
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

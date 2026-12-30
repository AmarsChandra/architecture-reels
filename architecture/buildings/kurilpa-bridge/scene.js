// Kurilpa Bridge (Brisbane River, Brisbane): a footbridge held up by tensegrity, masts that lean every which way,
// floating spars held only by cables, a shade canopy and LED lights. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, waterTex, windowTex, concreteTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, boat, setRod, segDist } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG_CAM = false;

  // sentence indices
  const SN = { hook: 0, beam: 1, span: 2, twist: 3, push: 4, balance: 5, masts: 6, topple: 7, cables: 8, spars: 9, gag1: 10, gag2: 11, canopy: 12, night: 13, finale: 14, reveal: 15, follow: 16 };

  // ---------------- constants ----------------
  const DECK = 10, LY = 3, HW = 3.25;               // deck height, land height, deck half-width
  const BX0 = -235, BX1 = 235;                      // bridge ends
  const NB = -170, SB = 160;                        // north (city) bank, south bank
  const PIERS = [-121, -64, 64, 109];
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 8); rodGeo.translate(0, 0.5, 0);
  const rodGeo4 = new THREE.CylinderGeometry(1, 1, 1, 5); rodGeo4.translate(0, 0.5, 0);
  const mkRod = (parent, r, material, cast = false, geo = rodGeo) => { const m = new THREE.Mesh(geo, material); m.scale.set(r, 1, r); m.userData.r = r; m.castShadow = cast; parent.add(m); m.visible = false; return m; };
  const setR = (m, A, B, k = 1) => { setRod(m, A, B, k); m.scale.x = m.scale.z = m.userData.r; };

  // ---------------- materials ----------------
  const wTex = waterTex(2); wTex.repeat.set(300, 300);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0x9fb8a0, roughness: 0.35, metalness: 0.1 });
  const conTex = concreteTex(4, 222);
  const conMat = new THREE.MeshStandardMaterial({ map: conTex, color: 0xd9d4ca, roughness: 0.9 });
  const winMats = [windowTex([200, 196, 186], 3), windowTex([150, 170, 190], 5), windowTex([214, 204, 186], 8), windowTex([120, 145, 170], 9), windowTex([186, 200, 206], 11)]
    .map(tx => new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, metalness: 0.1 }));
  const mastMats = [0, 1, 2, 3].map(() => new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.4, metalness: 0.35 }));
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x5d6873, roughness: 0.5, metalness: 0.4 });
  const thinMat = new THREE.MeshStandardMaterial({ color: 0x77828c, roughness: 0.5, metalness: 0.4 });
  const sparMat = new THREE.MeshStandardMaterial({ color: 0xf3f5f7, roughness: 0.4, metalness: 0.35 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xb7b2a8, roughness: 0.9 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.7, emissive: 0x000000 });
  const PANEL_GLOW = new THREE.Color(0x6a655c); panelMat.emissive.copy(PANEL_GLOW);
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x2c4a7a, roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide });
  const lightStripMat = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, emissive: 0x000000, roughness: 0.5 });

  // ---------------- river, banks ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x8fbf6a, roughness: 1 });
  const paveMat = new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.95 });
  // north bank (city)
  meshBox(scene, new THREE.BoxGeometry(1400, LY + 4, 4000), paveMat, [NB - 700, (LY - 4) / 2, 0], false);
  kit.box(scene, [3, LY + 4.2, 4000], 0x9a958c, [NB - 1.5, -4, 0]);
  kit.box(scene, [14, 0.12, 4000], 0x8fbf6a, [NB - 9, LY, 0]);                 // riverside lawn strip
  // south bank (parkland, then low cultural buildings)
  meshBox(scene, new THREE.BoxGeometry(1400, LY + 4, 4000), grassMat, [SB + 700, (LY - 4) / 2, 0], false);
  kit.box(scene, [3, LY + 4.2, 4000], 0x9a958c, [SB + 1.5, -4, 0]);
  kit.box(scene, [6, 0.1, 4000], 0xd9cdb2, [SB + 8, LY, 0]);                   // riverside path
  const occB = [];                                                                // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]
  occB.push([-3000, -50, -3000, NB, LY + 0.8, 3000, 0, 1e9], [SB, -50, -3000, 3000, LY + 0.8, 3000, 0, 1e9]);
  const rT = rng(31);
  for (let z = -700; z < 700; z += 12) { if (Math.abs(z) < 16) continue; kit.tree(scene, [NB - 6 - rT() * 6, LY, z + rT() * 4], 1.3 + rT() * 0.6); }
  const parkTrees = [];
  for (let n = 0; n < 160; n++) {
    const x = SB + 14 + rT() * 110, z = -260 + rT() * 520;
    if (Math.abs(z) < 12 || (Math.abs(x - 190) < 14 && Math.abs(z - 18) < 12) || (Math.abs(x - 205) < 12 && Math.abs(z - 52) < 12)) continue;
    parkTrees.push(kit.tree(scene, [x, LY, z], 1.2 + rT() * 0.9));
  }
  // city: a street canyon along the bridge axis (the hook), plus filler
  const towers = [];
  const rC = rng(77);
  for (const sd of [-1, 1]) {
    let x = NB - 18;
    while (x > -560) {
      const w = 18 + rC() * 14, d = 18 + rC() * 16, far = (NB - x) / 400;
      const h = 30 + rC() * 70 + far * 80 * rC();
      const cx = x - w / 2, cz = sd * (13 + d / 2);
      meshBox(scene, uvBox(w, h, d, 6, 7), winMats[Math.floor(rC() * winMats.length)], [cx, LY + h / 2, cz], true);
      if (rC() < 0.4) kit.box(scene, [w * 0.5, 3, d * 0.5], 0x9a9ea4, [cx, LY + h, cz]);
      towers.push([cx - w / 2, -10, cz - d / 2, cx + w / 2, LY + h + 3, cz + d / 2]);
      x -= w + 4 + rC() * 4;
    }
  }
  for (let x = NB - 30; x > -760; x -= 30) for (let z = -700; z < 700; z += 30) {
    if (Math.abs(z) < 60 && x > -580) continue;
    if (rC() > 0.8) continue;
    const far = (NB - x) / 500, w = 16 + rC() * 9, d = 16 + rC() * 9, h = 20 + Math.pow(rC(), 1.6) * (60 + far * 170);
    meshBox(scene, uvBox(w, h, d, 6, 7), winMats[Math.floor(rC() * winMats.length)], [x - 15, LY + h / 2, z + 15], false);
    towers.push([x - 15 - w / 2, -10, z + 15 - d / 2, x - 15 + w / 2, LY + h + 3, z + 15 + d / 2]);
  }
  towers.forEach(b => occB.push([...b, 0, 1e9]));
  // street with cars in the canyon
  kit.box(scene, [600, 0.08, 14], 0x5d6168, [NB - 300, LY, 0]);
  for (let x = NB - 10; x > -560; x -= 8) kit.box(scene, [3, 0.1, 0.25], 0xf2efe6, [x, LY + 0.05, 0]);
  const cars = [];
  for (let n = 0; n < 22; n++) { const sd = n % 2 ? 1 : -1; const c = kit.car(scene, [0, LY, sd * 3.2], style.PALETTE.cars[n % 7], sd > 0 ? 0 : Math.PI); cars.push({ c, sd, x0: n * 31, v: 11 + (n % 4) }); }
  on(t => cars.forEach(o => { o.c.position.x = -560 + (((o.x0 + o.sd * o.v * t) % 380) + 380) % 380; }));
  const sidewalk = kit.crowd(scene, 40, [-540, -10, NB - 8, -8], LY, 5).concat(kit.crowd(scene, 40, [-540, 8, NB - 8, 10], LY, 6));
  on(t => sidewalk.forEach((p, n) => { p.position.x += Math.sin(t * 0.7 + n) * 0.01; p.position.y = LY + Math.abs(Math.sin(t * 7 + n)) * 0.05; }));
  // south bank low buildings (galleries etc.)
  const rS = rng(12);
  for (let n = 0; n < 18; n++) {
    const x = SB + 140 + (n % 6) * 46 + rS() * 10, z = -220 + Math.floor(n / 6) * 150 + rS() * 30;
    const w = 30 + rS() * 16, d = 30 + rS() * 20, h = 12 + rS() * 18;
    meshBox(scene, uvBox(w, h, d, 8, 6), winMats[n % 2 ? 0 : 2], [x, LY + h / 2, z], true);
  }
  kit.city(scene, [SB + 420, -800, SB + 900, 800], { seed: 9, minH: 10, maxH: 70, cell: 40, fill: 0.6 });

  // ferries along the river (z direction)
  const ferries = [];
  [[-95, 26, 1, 0], [30, 22, -1, 400], [88, 24, 1, 900], [-30, 20, -1, 1300]].forEach(([x, len, d, z0], n) => {
    const b = boat(kit, scene, len, 0xffffff, 0xf4f1ea, [0x2f6fb0, 0xe2523c, 0x2a8a6a, 0x2f6fb0][n]); b.position.y = 0.4; ferries.push({ b, x, d, z0, v: 9 });
  });
  const hookFerry = boat(kit, scene, 26, 0xffffff, 0xf4f1ea, 0x2f6fb0); hookFerry.position.y = 0.4;
  const spanFerry = boat(kit, scene, 26, 0xffffff, 0xf4f1ea, 0xe2523c); spanFerry.position.y = 0.4; spanFerry.visible = false;

  // ---------------- naive beam (S1-S2) ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  const beamGrp = new THREE.Group(); naive.add(beamGrp);
  meshBox(beamGrp, uvBox(NB - 4 - (SB + 4) + 0, 5, 11, 8, 8), new THREE.MeshStandardMaterial({ map: conTex, color: 0xb5b0a7 }), [(NB + SB) / 2, DECK - 2.5, 0]);
  beamGrp.children[0].geometry = uvBox(SB - NB + 8, 5, 11, 8, 8);
  const beamPeople = [];
  for (let n = 0; n < 14; n++) beamPeople.push(kit.person(beamGrp, [-150 + n * 22, DECK, (n % 2 ? 1.8 : -1.8)]));
  const naivePiers = [-130, -90, -50, -15, 15, 50, 90, 130].map(x => { const p = meshBox(naive, uvBox(6, DECK - 5, 9, 4, 4), new THREE.MeshStandardMaterial({ map: conTex, color: 0xa9a49b }), [x, (DECK - 5) / 2 - 1, 0]); p.userData.x0 = x; return p; });
  const dimGrp = new THREE.Group(); scene.add(dimGrp); dimGrp.visible = false;
  const dimBar = mkRod(dimGrp, 0.35, kit.mat(0xffd34a, { emissive: 0x806010 }), false);
  const dimEnds = [mkRod(dimGrp, 0.35, kit.mat(0xffd34a, { emissive: 0x806010 })), mkRod(dimGrp, 0.35, kit.mat(0xffd34a, { emissive: 0x806010 }))];

  // ---------------- the real bridge ----------------
  const bridge = new THREE.Group(); scene.add(bridge);
  meshBox(bridge, uvBox(BX1 - BX0, 0.9, HW * 2, 8, 2), deckMat, [0, DECK - 0.45, 0]);
  kit.box(bridge, [BX1 - BX0, 0.04, 2.2], 0x8e8a82, [0, DECK + 0.005, 0.8]);      // bike lane tint
  const lightStrips = [];
  for (const s of [-1, 1]) {
    kit.box(bridge, [BX1 - BX0, 0.07, 0.07], 0x9aa2a8, [0, DECK + 1.1, s * (HW - 0.1)]);
    lightStrips.push(meshBox(bridge, new THREE.BoxGeometry(BX1 - BX0, 0.12, 0.12), lightStripMat, [0, DECK + 0.1, s * (HW - 0.05)], false));
  }
  const posts = [];
  for (let x = BX0 + 1; x < BX1; x += 2.5) for (const s of [-1, 1]) posts.push({ p: [x, DECK + 0.55, s * (HW - 0.1)], s: [0.06, 1.1, 0.06] });
  instBoxes(bridge, kit.mat(0x9aa2a8), posts, false);
  // landing terraces at both ends
  for (const [x0, x1] of [[BX0 - 4, NB + 6], [SB - 4, BX1 + 4]]) {
    const xs = Math.min(x0, x1), xe = Math.max(x0, x1);
    // supports along the land part
    for (let x = xs + 8; x < xe - 4; x += 18) meshBox(bridge, new THREE.BoxGeometry(1.4, DECK - LY - 0.9, 1.4), conMat, [x, LY + (DECK - LY - 0.9) / 2, 0]);
  }
  occB.push([BX0, DECK - 1.0, -HW - 0.3, BX1, DECK + 1.3, HW + 0.3, T0(SN.masts), 1e9]);
  // piers with crossheads
  const pierHeads = [];
  PIERS.forEach(px => {
    meshBox(bridge, uvBox(2.6, DECK + 2, 2.6, 3, 3), conMat, [px, (DECK - 2.6) / 2 - 1.2, 0]);
    pierHeads.push(meshBox(bridge, new THREE.BoxGeometry(2.4, 1.2, 10), conMat, [px, DECK - 1.5, 0]));
    occB.push([px - 2.2, -10, -5.6, px + 2.2, DECK - 0.4, 5.6, T0(SN.masts), 1e9]);
  });

  // masts: 5 per pier = 20, leaning every which way, no two touching
  const rM = rng(5);
  const masts = [];          // {A,B,L,side,cl,m}
  const minSeg = (a, b, c, d) => { let m = 1e9; for (let k = 0; k <= 12; k++) { const p = a.clone().lerp(b, k / 12); m = Math.min(m, segDist(p, c, d)); } for (let k = 0; k <= 12; k++) { const p = c.clone().lerp(d, k / 12); m = Math.min(m, segDist(p, a, b)); } return m; };
  PIERS.forEach((px, cl) => {
    const list = [];
    for (let j = 0; j < 5; j++) {
      const side = (j + cl) % 2 ? 1 : -1;
      let best = null;
      for (let tries = 0; tries < 200; tries++) {
        const A = V3(px + (j - 2) * 1.6 + (rM() - 0.5) * 0.6, DECK - 0.9, side * (4.0 + rM() * 0.6));
        const dir = V3((rM() - 0.5) * 1.1, 1, side * (0.18 + rM() * 0.24)).normalize();
        let L = 17 + rM() * 10;
        if (cl === 2 && j === 2) L = 30.5;
        if (cl !== 2 && j === 2) L = 26 + rM() * 2;
        const B = A.clone().addScaledVector(dir, L);
        if (Math.abs(B.z) > 15.5) continue;
        if (list.every(o => minSeg(A, B, o.A, o.B) > 1.6)) { best = { A, B, L, side, cl }; break; }
      }
      if (best) list.push(best);
    }
    masts.push(...list);
  });
  masts.forEach((o, n) => { o.m = mkRod(bridge, 0.42, mastMats[o.cl], true); o.n = n; setR(o.m, o.A, o.B); });
  const tallest = masts.reduce((a, b) => (b.B.y > a.B.y ? b : a));
  console.error(`kurilpa: ${masts.length} masts, tallest top y=${tallest.B.y.toFixed(1)} (${(tallest.B.y - DECK).toFixed(1)} m above deck, length ${tallest.L.toFixed(1)})`);

  // spars: 16 horizontal struts beyond the deck edges, held only by cables
  const spars = [];
  PIERS.forEach((px, cl) => {
    for (const side of [-1, 1]) for (const dxs of [-1, 1]) {
      for (let tries = 0; tries < 300; tries++) {
        const c = V3(px + dxs * (7 + rM() * 5), DECK + 1.5 + rM() * 4, side * (9 + rM() * 3));
        const dir = V3(1, (rM() - 0.5) * 0.25, side * (rM() - 0.5) * 0.5).normalize();
        const A = c.clone().addScaledVector(dir, -4.5), B = c.clone().addScaledVector(dir, 4.5);
        if (masts.every(m => minSeg(A, B, m.A, m.B) > 1.8) && spars.every(s => minSeg(A, B, s.A, s.B) > 1.8)) { spars.push({ A, B, c, side, cl }); break; }
      }
    }
  });
  spars.forEach(s => { s.m = mkRod(bridge, 0.28, sparMat, true); setR(s.m, s.A, s.B); });
  console.error(`kurilpa: ${spars.length} spars`);

  // main cables: 4 per mast = 80, from mast top to the deck edge on its own side
  const mains = [];
  masts.forEach(o => {
    for (let k = 0; k < 4; k++) {
      const P = V3(o.B.x + (k - 1.5) * 6.5, DECK + 0.1, o.side * (HW - 0.05));
      mains.push({ A: o.B.clone(), B: P, m: mkRod(bridge, 0.075, cableMat), cl: o.cl });
    }
  });
  // thin tensegrity cables: 63 per cluster = 252
  const thins = [];
  PIERS.forEach((px, cl) => {
    const nodes = [];
    masts.filter(o => o.cl === cl).forEach(o => { nodes.push({ p: o.B, id: 'm' + o.n }); nodes.push({ p: o.A.clone().lerp(o.B, 0.55), id: 'm' + o.n }); nodes.push({ p: o.A.clone().lerp(o.B, 0.3), id: 'm' + o.n }); });
    spars.filter(s => s.cl === cl).forEach((s, i) => { nodes.push({ p: s.A, id: 's' + cl + i }); nodes.push({ p: s.B, id: 's' + cl + i }); });
    for (const side of [-1, 1]) for (const dx of [-15, -9, -4, 4, 9, 15]) nodes.push({ p: V3(px + dx, DECK + 0.1, side * (HW - 0.05)), id: 'd', deck: true });
    const pairs = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      if (a.id === b.id || (a.deck && b.deck)) continue;
      const d = a.p.distanceTo(b.p); if (d > 24 || d < 2) continue;
      // never cross the walkway low down
      let bad = false; for (let k = 0; k <= 10; k++) { const p = a.p.clone().lerp(b.p, k / 10); if (Math.abs(p.z) < HW - 0.2 && p.y < DECK + 7) bad = true; }
      if (bad) continue;
      // don't run through a mast or spar
      if (masts.some(o => !a.id.startsWith('m' + o.n) && 'm' + o.n !== b.id && 'm' + o.n !== a.id && minSeg(a.p, b.p, o.A, o.B) < 0.6)) continue;
      pairs.push([d + (a.id[0] === 's' || b.id[0] === 's' ? -6 : 0), a.p, b.p]);
    }
    pairs.sort((x, y) => x[0] - y[0]);
    pairs.slice(0, 63).forEach(([, A, B]) => thins.push({ A, B, m: mkRod(bridge, 0.04, thinMat, false, rodGeo4), cl }));
  });
  mains.forEach(c => setR(c.m, c.A, c.B)); thins.forEach(c => setR(c.m, c.A, c.B));
  console.error(`kurilpa: ${mains.length} main cables, ${thins.length} thin cables`);

  // canopy of shade panels (84 of them dark blue = solar)
  const panels = [];
  const rP = rng(44);
  for (let x = BX0 + 2; x < BX1 - 1; x += 2.7) {
    const p = { x, y: DECK + 4.4 + rP() * 0.5, z: (rP() - 0.5) * 1.0, w: 2.5, d: 3.4 + rP() * 1.0, rx: (rP() - 0.5) * 0.4, rz: (rP() - 0.5) * 0.22 };
    panels.push(p);
  }
  const solarIdx = new Set(); { const step = panels.length / 84; for (let k = 0; k < 84; k++) solarIdx.add(Math.floor(k * step + step / 2)); }
  const panelIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), panelMat, panels.length);
  const solarIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), solarMat, solarIdx.size);
  panelIM.castShadow = solarIM.castShadow = true; panelIM.receiveShadow = solarIM.receiveShadow = true;
  panelIM.frustumCulled = solarIM.frustumCulled = false; bridge.add(panelIM, solarIM);
  const strutIM = new THREE.InstancedMesh(rodGeo4, kit.mat(0xd8dde2), panels.length * 2); strutIM.frustumCulled = false; bridge.add(strutIM);
  const _o = new THREE.Object3D(), _m4 = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), UPV = V3(0, 1, 0);
  let lastCanopyKey = '';
  const panelDrop = (p, t) => t < T0(SN.canopy) ? 0 : prog(t, T0(SN.canopy) + 0.25 + clamp((p.x + 60) / 130) * 3.2, 0.55, ease.out);
  function setCanopy(t) {
    let a = 0, b = 0;
    panels.forEach((p, i) => {
      const k = panelDrop(p, t), sol = solarIdx.has(i), idx = sol ? b++ : -1;
      if (k < 0.001) { panelIM.setMatrixAt(i, ZERO); if (sol) solarIM.setMatrixAt(idx, ZERO); strutIM.setMatrixAt(i * 2, ZERO); strutIM.setMatrixAt(i * 2 + 1, ZERO); return; }
      _o.position.set(p.x, p.y + (1 - k) * 14, p.z); _o.rotation.set(p.rx + (1 - k) * 0.9, 0, p.rz); _o.scale.set(p.w, 0.07, p.d); _o.updateMatrix(); panelIM.setMatrixAt(i, _o.matrix);
      if (sol) { _o.translateY(0.06); _o.scale.set(p.w * 0.9, 0.05, p.d * 0.9); _o.updateMatrix(); solarIM.setMatrixAt(idx, _o.matrix); }
      for (const s of [-1, 1]) {
        const A = V3(p.x + 0.4 * s, DECK + 1.1, s * (HW - 0.12)), B = V3(p.x - 0.3 * s, p.y + (1 - k) * 14 - 0.1, s * 1.55 + p.z);
        const dv = B.clone().sub(A), len = dv.length();
        _o.position.copy(A); _o.quaternion.setFromUnitVectors(UPV, dv.normalize()); _o.scale.set(0.05, len, 0.05); _o.updateMatrix();
        strutIM.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), _o.matrix); _o.quaternion.identity(); _o.rotation.set(0, 0, 0);
      }
    });
    panelIM.instanceMatrix.needsUpdate = solarIM.instanceMatrix.needsUpdate = strutIM.instanceMatrix.needsUpdate = true;
  }

  // people on the deck: walkers and cyclists
  const deckPeople = [];
  const rW = rng(23);
  for (let n = 0; n < 40; n++) {
    const bike = n % 3 === 0, g = new THREE.Group(); bridge.add(g);
    const p = kit.person(g, [0, bike ? 0.55 : 0, 0], bike ? 0.95 : 1);
    if (bike) {
      for (const dx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 14), kit.mat(0x222222)); w.position.set(dx, 0.35, 0); g.add(w); }
      kit.box(g, [1.1, 0.08, 0.08], [0xe2523c, 0x2f6fb0, 0xf2b632][n % 3], [0, 0.55, 0]);
      p.children[0].material = kit.mat([0xe2523c, 0x2f6fb0, 0x2a8a6a, 0xf2b632][n % 4]);
    } else p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a][n % 5]);
    const d = n % 2 ? 1 : -1;
    deckPeople.push({ g, bike, d, z: bike ? (d > 0 ? 1.4 : 0.4) : (d > 0 ? -1.2 : -2.3) + rW() * 0.4, x0: rW() * 470, v: bike ? 5.5 + rW() * 1.5 : 1.3 + rW() * 0.4, ph: rW() * 6 });
  }

  // ---------------- tensegrity prism helper ----------------
  // returns {b:[3], t:[3]} for a 3-strut prism; twist 150 deg
  const prismPts = (cx, y0, cz, r, h, rot) => {
    const b = [], t = [];
    for (let i = 0; i < 3; i++) { const a = rot + i * 2 * Math.PI / 3, a2 = a + 5 * Math.PI / 6; b.push(V3(cx + r * Math.cos(a), y0, cz + r * Math.sin(a))); t.push(V3(cx + r * Math.cos(a2), y0 + h, cz + r * Math.sin(a2))); }
    return { b, t };
  };
  const prismCables = [[0, 'b', 1, 'b'], [1, 'b', 2, 'b'], [2, 'b', 0, 'b'], [0, 't', 1, 't'], [1, 't', 2, 't'], [2, 't', 0, 't'], [0, 'b', 1, 't'], [1, 'b', 2, 't'], [2, 'b', 0, 't']];

  // ---------------- sculpture tower (S3) ----------------
  const SC = V3(205, LY, 52);
  const sculpt = new THREE.Group(); scene.add(sculpt); sculpt.visible = false;
  kit.box(sculpt, [7, 0.6, 7], 0xbdb6a8, [SC.x, LY, SC.z]);
  const sLevels = [];
  for (let n = 0; n < 6; n++) {
    const r = 2.4 - n * 0.12, P = prismPts(SC.x, LY + 0.6 + n * 3.6, SC.z, r, 5.0, n * 0.9);
    const struts = [0, 1, 2].map(i => ({ A: P.b[i], B: P.t[i], m: mkRod(sculpt, 0.13, kit.mat(0xdfe5ea, { metalness: 0.4, roughness: 0.4 }), true) }));
    const cabs = prismCables.map(([i, a, j, b]) => ({ A: P[a][i], B: P[b][j], m: mkRod(sculpt, 0.035, kit.mat(0x3a4048), false, rodGeo4) }));
    sLevels.push({ struts, cabs });
  }
  const SC_TOP = LY + 0.6 + 5 * 3.6 + 5;

  // ---------------- demo model on a picnic table (S4-S5, S10-S11) ----------------
  const TB = V3(190, LY, 18), TY = LY + 0.78;
  const table = new THREE.Group(); scene.add(table);
  kit.box(table, [3.4, 0.1, 1.9], 0x9a7a55, [TB.x, TY - 0.1, TB.z]);
  for (const [dx, dz] of [[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]]) kit.box(table, [0.12, TY - LY - 0.1, 0.12], 0x7a5e40, [TB.x + dx, LY, TB.z + dz]);
  for (const s of [-1, 1]) kit.box(table, [3.4, 0.08, 0.4], 0x9a7a55, [TB.x, LY + 0.42, TB.z + s * 1.35]);
  occB.push([TB.x - 1.9, -10, TB.z - 1.8, TB.x + 1.9, TY + 0.2, TB.z + 1.8, 0, 1e9]);
  const MC = V3(TB.x - 0.55, TY, TB.z - 0.35), MR = 0.62, MH = 1.45;
  const MP = prismPts(MC.x, TY, MC.z, MR, MH, 0.4);
  const strutM = new THREE.MeshStandardMaterial({ color: 0xe2523c, roughness: 0.5 });
  const mStruts = [0, 1, 2].map(i => mkRod(table, 0.045, strutM, true));
  const bandM = new THREE.MeshStandardMaterial({ color: 0xffe9a0, roughness: 0.6, emissive: 0x000000 });
  const mCabs = prismCables.map(() => mkRod(table, 0.018, bandM, false, rodGeo4));
  // arrows (push = red, pointing out along struts; pull = blue)
  const arrowGeo = new THREE.ConeGeometry(0.09, 0.22, 10);
  const pushArrows = [], pullArrows = [];
  for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(arrowGeo, kit.mat(0xff5a3c, { emissive: 0x801808 })); table.add(a); a.visible = false; pushArrows.push(a); }
  for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(arrowGeo, kit.mat(0x58c8ff, { emissive: 0x104870 })); table.add(a); a.visible = false; pullArrows.push(a); }
  // the model's current vertex positions given rise k (1 = standing) and a removed strut (attached to Gus)
  const mv = { b: MP.b.map(v => v.clone()), t: MP.t.map(v => v.clone()) };
  function modelPose(k, held) {
    for (let i = 0; i < 3; i++) {
      const b = MP.b[i], v0 = MP.t[i].clone().sub(b), L = v0.length(), hv = V3(v0.x, 0, v0.z).normalize();
      const th0 = Math.acos(v0.y / L), kk = clamp(k + (i - 1) * 0.04), th = lerp(Math.PI / 2 - 0.05, th0, kk);
      mv.b[i].copy(b); mv.t[i].copy(b).addScaledVector(hv, L * Math.sin(th)).addScaledVector(UPV, L * Math.cos(th));
      if (k < 0.999) mv.b[i].addScaledVector(hv, -0.25 * (1 - kk));
    }
    for (let i = 0; i < 3; i++) if (held && held.i === i) setR(mStruts[i], held.A, held.B); else setR(mStruts[i], mv.b[i], mv.t[i]);
    prismCables.forEach(([i, a, j, b], n) => {
      if (held && (held.i === i || held.i === j)) { mCabs[n].visible = false; return; }
      setR(mCabs[n], mv[a][i], mv[b][j]);
    });
  }
  modelPose(1, null);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const noteGrp = new THREE.Group(); scene.add(noteGrp);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', RED = '#ff7a66';
  const wn = {
    light: wAt(/^weightless/i, 0, T0(0) + 3.6),
    fat: wAt(/^fat/i, 1, T0(1) + 1.4), n128: wAt(/^(128|one)/i, 2, T0(2) + 3.6),
    tens: wAt(/^tens/i, 3, T1(3) - 0.9),
    push: wAt(/^push/i, 4, T0(4) + 1.0), pull: wAt(/^pull/i, 4, T0(4) + 2.4),
    bal: wAt(/^balanc/i, 5, T0(5) + 0.1), touch: wAt(/^touch/i, 5, T0(5) + 1.6),
    n20: wAt(/^(20|twenty)/i, 6, T0(6) + 1.4), n30: wAt(/^(30|thirty)/i, 6, T0(6) + 2.8),
    topple: wAt(/^topple/i, 7, T0(7) + 2.0),
    n80: wAt(/^(80|eighty)/i, 8, T0(8) + 0.8), n252: wAt(/^(252|two)/i, 8, T0(8) + 3.0),
    spars: wAt(/^spars/i, 9, T0(9) + 2.0), only: wAt(/^only/i, 9, T1(9) - 1.2),
    flop: wAt(/^flop/i, 10, T1(10) - 0.7), springs: wAt(/^spring/i, 11, T0(11) + 1.1), sky: wAt(/^sky/i, 11, T1(11) - 0.5),
    shade: wAt(/^shade/i, 12, T0(12) + 1.3),
    led: wAt(/^LED/i, 13, T0(13) + 0.8), n84: wAt(/^(84|eighty)/i, 13, T0(13) + 3.6),
    n470: wAt(/^(470|four)/i, 14, T0(14) + 1.3), largest: wAt(/^largest/i, 14, T0(14) + 4.0), n2009: wAt(/^(2009|two)/i, 14, T1(14) - 1.0),
  };
  if (wn.n2009 < wn.largest) wn.n2009 = T1(14) - 1.0;
  H(lbl('LIGHT AS A FEATHER?', '#ffe9c2'), wn.light - 0.3, T0(1), 0, YA, 0.085);
  H(lbl('HEAVY BEAM'), wn.fat - 0.2, T0(2), 0, YA, 0.12);
  H(lbl('128 M CLEAR SPAN', YEL), wn.n128 - 0.1, T0(3), 0, YA, 0.1);
  H(lbl('TENSEGRITY', YEL), wn.tens - 0.1, T0(4), 0, YA, 0.13);
  H(lbl('STICKS PUSH', RED), wn.push - 0.2, T0(5), 0, YA, 0.11);
  H(lbl('CABLES PULL', BLU), wn.pull - 0.2, T0(5), 0, YB, 0.11);
  H(lbl('NO STICK TOUCHES', YEL), wn.touch - 0.2, T0(6), 0, YA, 0.1);
  H(lbl('20 MASTS', YEL), wn.n20 - 0.1, T0(7), 0, YA, 0.13);
  H(lbl('UP TO 30 M', '#ffe9c2'), wn.n30 - 0.1, T0(7), 0, YB, 0.11);
  H(lbl('TOPPLE!', ORG), wn.topple - 0.2, T0(8), 0, YA, 0.13);
  H(lbl('80 MAIN CABLES', YEL), wn.n80 - 0.1, T0(9), 0, YA, 0.11);
  H(lbl('+ 252 THIN ONES', BLU), wn.n252 - 0.1, T0(9), 0, YB, 0.1);
  H(lbl('FLOATING SPAR', YEL), wn.spars - 0.2, T0(10), 0, YA, 0.11);
  H(lbl('FLOP!', ORG), wn.flop - 0.1, T0(11), 0, YA, 0.14);
  H(kit.bubble(scene, 'Nobody saw that.', [0, 0, 0], 1), wn.sky - 0.3, T0(12), -0.05, 0.55, 0.09);
  H(lbl('SHADE CANOPY', GRN), wn.shade - 0.2, T0(13), 0, YA, 0.12);
  H(lbl('LED LIGHTS', '#ffb3f0'), wn.led - 0.1, T0(14), 0, YA, 0.12);
  H(lbl('84 SOLAR PANELS', YEL), wn.n84 - 0.1, T0(14), 0, YB, 0.1);
  H(lbl('≈ 470 M LONG', YEL), wn.n470 - 0.1, wn.n2009 - 0.15, 0, YA, 0.12);
  H(lbl("WORLD'S LARGEST", '#ffe9c2'), wn.largest - 0.2, T0(15), 0, YB, 0.1);
  H(lbl('OPENED 2009', YEL), wn.n2009 - 0.1, T0(15), 0, YA, 0.12);
  H(lbl('KURILPA BRIDGE'), T0(15) + 0.3, END + 1, 0, 1.3, 0.12);
  H(lbl('Brisbane', '#ffe9c2'), T0(15) + 0.8, T0(16), 0, 0.84, 0.085);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(16) + 0.6, END + 1, 0.6, -0.5, 0.11);

  // ---------------- night helpers ----------------
  const nightTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1230'); gr.addColorStop(1, '#2a2d55'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  let saved = null;
  function setNight(on, t) {
    if (on) {
      if (!saved) saved = { bg: scene.background, fog: scene.fog.color.clone(), hemi: hemi.intensity, sun: sun.intensity };
      scene.background = nightTex; scene.fog.color.set(0x1b2040); hemi.intensity = 0.32; sun.intensity = 0.15;
      mastMats.forEach((m, i) => { m.emissive.setHSL(((t * 0.45 + i * 0.22) % 1), 0.85, 0.5); m.emissiveIntensity = 0.9; });
      sparMat.emissive.setHSL((t * 0.45 + 0.6) % 1, 0.8, 0.5); sparMat.emissiveIntensity = 0.8;
      panelMat.emissive.set(0xffc98a); panelMat.emissiveIntensity = 0.35;
      lightStripMat.emissive.set(0xfff0c0); lightStripMat.emissiveIntensity = 1.5;
      thinMat.emissive.set(0x5a4a80); cableMat.emissive.set(0x4a3a70);
    } else if (saved) {
      scene.background = saved.bg; scene.fog.color.copy(saved.fog); hemi.intensity = saved.hemi; sun.intensity = saved.sun; saved = null;
      mastMats.forEach(m => m.emissive.set(0)); sparMat.emissive.set(0); panelMat.emissive.copy(PANEL_GLOW); lightStripMat.emissive.set(0); thinMat.emissive.set(0); cableMat.emissive.set(0);
    }
  }

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); sun.target.updateMatrixWorld(); };
  const mastK = (o, t) => t < T0(SN.masts) ? 0 : prog(t, T0(SN.masts) + 0.2 + ((o.A.x - BX0) / (BX1 - BX0)) * 2.6 + (o.n % 5) * 0.08, 0.5, ease.back);
  const GG = T0(SN.gag1), GD = D(SN.gag1), G2 = T0(SN.gag2), G2D = D(SN.gag2);
  const canX = t => lerp(-62, -30, ease.cruise(clamp((t - T0(SN.canopy)) / (T0(SN.night) - T0(SN.canopy)))));
  const GF = V3(-22, DECK, 0.9);                          // Gus final spot on the deck
  const gusHome = V3(TB.x - 0.5, TY, TB.z + 0.6);       // gag: Gus on the table, model to his -z side
  let lastCab = '';
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    const night = t >= T0(SN.night) && t < T0(SN.finale);
    setNight(night, t);
    // sun target follows the action
    if (gold === 0) {
      if (t < T0(1)) focusSun(-260, 0);
      else if ((t >= T0(3) && t < T0(6)) || (t >= GG && t < T0(12))) focusSun(TB.x - 10, TB.z);
      else if (t >= T0(12) && t < T0(13)) focusSun(-20, 0);
      else focusSun(0, 0);
    } else focusSun(-20, 0);
    scene.fog.near = 300; scene.fog.far = 1300;
    wTex.offset.set(t * 0.02, t * 0.04);

    // ferries
    ferries.forEach(o => { o.b.position.set(o.x, 0.4, -700 + (((o.z0 + o.d * o.v * t) % 1400) + 1400) % 1400); o.b.rotation.y = o.d > 0 ? -Math.PI / 2 : Math.PI / 2; o.b.visible = !(t >= T0(1) && t < T0(3)); });
    hookFerry.visible = t < T0(1); hookFerry.position.set(-40, 0.4, lerp(-70, -10, t / T0(1))); hookFerry.rotation.y = -Math.PI / 2;
    spanFerry.visible = t >= T0(1) && t < T0(3);
    spanFerry.position.set(0, 0.4, t < T0(2) ? -150 : lerp(-120, -30, clamp((t - T0(2)) / D(2)))); spanFerry.rotation.y = -Math.PI / 2;

    // naive beam
    naive.visible = t >= T0(1) && t < T0(3);
    if (naive.visible) {
      beamGrp.position.y = t < T0(2) ? 40 * (1 - prog(t, T0(1) + 0.15, 0.6, ease.in)) : 0;
      const slide = prog(t, T0(2) + 0.6, 1.6, ease.inOut);
      naivePiers.forEach(p => { const x0 = p.userData.x0; let x = x0; if (Math.abs(x0) < 60) x = Math.sign(x0) * lerp(Math.abs(x0), 64, slide); p.position.x = x; });
      beamPeople.forEach((p, n) => { p.position.x = -150 + n * 22 + ((t * 1.4 * (n % 2 ? 1 : -1)) % 20); p.position.y = DECK + Math.abs(Math.sin(t * 7 + n)) * 0.05; });
    }
    dimGrp.visible = t >= wn.n128 - 0.3 && t < T0(3);
    if (dimGrp.visible) {
      const k = prog(t, wn.n128 - 0.3, 0.6, ease.out), Y = DECK + 7;
      setR(dimBar, V3(-64 * k, Y, -6), V3(64 * k + 0.01, Y, -6)); dimBar.position.x = -64 * k; dimBar.quaternion.setFromUnitVectors(UPV, V3(1, 0, 0)); dimBar.scale.set(0.35, 128 * k + 0.01, 0.35);
      dimEnds.forEach((m, i) => { const x = (i ? 64 : -64) * k; m.position.set(x, Y - 3, -6); m.quaternion.identity(); m.scale.set(0.35, 6, 0.35); m.visible = true; });
    }

    // real bridge
    bridge.visible = t >= T0(SN.masts) || t < 0;
    if (bridge.visible) {
      masts.forEach(o => {
        let B = o.B;
        if (t >= T0(SN.topple) && t < T0(SN.cables) + 1.0) {
          // the wobble: masts sway; the tallest one tips toward the river until the cables catch it
          const isT = o === tallest, k = prog(t, T0(SN.topple) + 0.3, D(SN.topple) * 0.8, ease.in), back = prog(t, T0(SN.cables) + 0.1, 0.8, ease.back);
          const ang = (isT ? 0.42 * k * (1 - back) + 0.05 * Math.sin(t * 9) * (1 - back) : 0.035 * Math.sin(t * 6 + o.n) * (1 - back));
          const ax = V3(1, 0, 0), dv = o.B.clone().sub(o.A).applyAxisAngle(ax, -ang * o.side);
          B = o.A.clone().add(dv);
        }
        setR(o.m, o.A, B, mastK(o, t));
      });
      const cabKey = t < T0(SN.cables) ? 'none' : t < T0(SN.cables) + D(SN.cables) * 0.95 ? 'grow' + t : 'all';
      if (cabKey !== lastCab) {
        lastCab = cabKey;
        const c0 = T0(SN.cables);
        mains.forEach((c, n) => setR(c.m, c.A, c.B, t < c0 ? 0 : prog(t, c0 + 0.25 + (n % 20) * 0.06 + c.cl * 0.18, 0.7, ease.out)));
        thins.forEach((c, n) => setR(c.m, c.A, c.B, t < c0 ? 0 : prog(t, wn.n252 - 0.6 + (n % 63) * 0.022 + c.cl * 0.12, 0.45, ease.out)));
      }
      spars.forEach(s => {
        const k = t < T0(SN.cables) ? 0 : prog(t, T0(SN.cables) + 0.4 + s.cl * 0.25, 0.6, ease.back);
        if (k < 0.001) { s.m.visible = false; return; }
        const bob = t >= T0(SN.spars) && t < T0(SN.gag1) ? 0.06 * Math.sin(t * 2.5 + s.c.x) : 0;
        setR(s.m, s.A.clone().lerp(s.c, 1 - k).add(V3(0, bob, 0)), s.B.clone().lerp(s.c, 1 - k).add(V3(0, bob, 0)));
      });
      const ck = t < T0(SN.canopy) ? 'off' : t < T0(SN.canopy) + 5 ? 'c' + t : 'on';
      if (ck !== lastCanopyKey) { lastCanopyKey = ck; setCanopy(t); }
      panelIM.visible = solarIM.visible = strutIM.visible = t >= T0(SN.canopy);
      deckPeople.forEach(o => {
        const x = BX0 + 2 + (((o.x0 + o.d * o.v * t) % 466) + 466) % 466;
        o.g.position.set(x, DECK + (o.bike ? 0 : Math.abs(Math.sin(t * 6 + o.ph)) * 0.05), o.z);
        o.g.rotation.y = o.d > 0 ? 0 : Math.PI;
        o.g.visible = !(t >= T0(SN.follow) - 0.05 && x > GF.x - 13 && x < GF.x + 14) && !(t >= T0(SN.topple) && t < T0(SN.cables) && x > 30 && x < 60) && !(t >= T0(SN.canopy) && t < T0(SN.night) && Math.abs(x - canX(t) - 2) < 6);
      });
    }

    // sculpture tower
    sculpt.visible = t >= T0(SN.twist) && t < T0(SN.push);
    if (sculpt.visible) sLevels.forEach((L, n) => {
      const a = T0(SN.twist) + 0.1 + n * 0.42;
      L.struts.forEach((s, i) => setR(s.m, s.A, s.B, prog(t, a + i * 0.08, 0.4, ease.out)));
      L.cabs.forEach((c, i) => setR(c.m, c.A, c.B, prog(t, a + 0.35 + i * 0.03, 0.3, ease.out)));
    });

    // demo model
    let held = null, mk = 1;
    if (t >= T0(SN.balance) && t < T0(SN.masts)) mk = t < wn.bal ? 0 : prog(t, wn.bal, 0.9, ease.back);
    if (t >= T0(SN.push) && t < T0(SN.balance)) mk = 1;
    // Gus gag
    let gOn = false;
    if (t >= GG && t < T0(SN.canopy)) {
      gOn = true; gus.scale.setScalar(0.8); fold();
      const u = t - GG;
      const hopIn = prog(t, GG, 0.9, ease.out), lean = Math.min(prog(t, GG + 0.9, 0.35), 1 - prog(t, GG + 1.35, 0.3));
      const back = prog(t, GG + 1.4, 1.0, ease.inOut);
      let px = gusHome.x + 1.9 * (1 - hopIn), pz = gusHome.z + 0.25 * back;
      let face = Math.atan2(-(MC.z - pz), (MC.x - px));             // face the model
      let headTilt = 0, headYaw = 0, pitch = -0.28 * lean;
      // the strut in his beak
      const s0 = 0, A0 = MP.b[s0], B0 = MP.t[s0], mid0 = A0.clone().lerp(B0, 0.5), half = B0.clone().sub(A0).multiplyScalar(0.5);
      let grabbed = t >= GG + 1.3, strutMid = mid0.clone(), strutHalf = half.clone();
      if (t < G2) {
        mk = 1 - prog(t, GG + 1.75, 0.55, ease.in);
        if (mk < 0.02) mk = 0.03 * Math.abs(Math.sin((t - GG - 2.3) * 9)) * Math.exp(-(t - GG - 2.3) * 3);
        if (grabbed) {
          const k = prog(t, GG + 1.4, 1.0, ease.inOut);
          const beak = V3(px, TY, pz).add(V3(Math.cos(face), 0, -Math.sin(face)).multiplyScalar(0.8)).add(V3(0, 0.9, 0));
          strutMid = mid0.clone().lerp(beak, k); strutHalf = half.clone().lerp(V3(Math.sin(face), 0, Math.cos(face)).multiplyScalar(half.length()), k);
          held = { i: s0, A: strutMid.clone().sub(strutHalf), B: strutMid.clone().add(strutHalf) };
          headTilt = 0.25 * Math.sin(Math.max(0, t - GG - 2.6) * 2.4) * (t > GG + 2.6 ? 1 : 0);
        }
      } else {
        const u2 = t - G2;
        const put = prog(t, G2 + 0.05, 0.8, ease.inOut);                 // walk the strut back into place
        pz = gusHome.z + 0.25 * (1 - put);
        const beak = V3(px, TY, pz).add(V3(Math.cos(face), 0, -Math.sin(face)).multiplyScalar(0.8)).add(V3(0, 0.9, 0));
        const flatMid = beak.clone(), flatHalf = V3(Math.sin(face), 0, Math.cos(face)).multiplyScalar(half.length());
        mk = u2 < 0.85 ? 0.02 : prog(t, G2 + 0.85, 0.7, ease.back);
        if (u2 < 0.85) { held = { i: s0, A: flatMid.clone().sub(flatHalf).lerp(A0, put), B: flatMid.clone().add(flatHalf).lerp(B0, put) }; pitch = -0.2 * put; }
        const step = prog(t, G2 + 1.3, 0.5, ease.out);
        px += 0.55 * step; pz += 0.15 * step;
        face = lerp(face, face + 1.2, step);
        headTilt = 0.55 * prog(t, wn.sky - 0.5, 0.4, ease.out);   // gazes up at the sky
        headYaw = 0.1 * Math.sin(t * 3) * step;
      }
      const hop = t < GG + 0.9 ? Math.abs(Math.sin(u * 3 * Math.PI / 0.9 * 0.5 * 2)) * 0.18 * (1 - hopIn) : 0;
      gus.position.set(px, TY + hop, pz);
      gus.rotation.set(0, face, pitch);
      head.rotation.set(0, headYaw, headTilt);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(2.2 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.025 * (landK >= 0.98);
    }
    gus.visible = gOn;
    table.visible = (t >= T0(SN.push) && t < T0(SN.masts)) || (t >= GG && t < T0(SN.canopy)) || (t >= T0(SN.masts) && t < GG);
    if (table.visible) {
      modelPose(mk, held);
      // push / pull arrows (S4)
      const arrOn = t >= wn.push - 0.2 && t < T0(SN.balance);
      const pk = 0.5 + 0.5 * Math.sin(t * 8);
      for (let i = 0; i < 3; i++) for (const e of [0, 1]) {
        const a = pushArrows[i * 2 + e]; a.visible = arrOn;
        if (!arrOn) continue;
        const A = mv.b[i], B = mv.t[i], dv = B.clone().sub(A).normalize().multiplyScalar(e ? 1 : -1), P = (e ? B : A).clone().addScaledVector(dv, 0.14 + 0.06 * pk);
        a.position.copy(P); a.quaternion.setFromUnitVectors(UPV, dv);
      }
      const pullOn = t >= wn.pull - 0.2 && t < T0(SN.balance);
      [[0, 'b', 1, 'b'], [0, 't', 1, 't'], [1, 'b', 2, 't']].forEach(([i, a, j, b], n) => {
        for (const e of [0, 1]) {
          const ar = pullArrows[n * 2 + e]; ar.visible = pullOn; if (!pullOn) continue;
          const P0 = mv[a][i], P1 = mv[b][j], mid = P0.clone().lerp(P1, 0.5), dv = P1.clone().sub(P0).normalize().multiplyScalar(e ? -1 : 1);
          ar.position.copy(mid).addScaledVector(dv, -0.2 - 0.05 * pk).add(V3(0, 0.12, 0)); ar.quaternion.setFromUnitVectors(UPV, dv); ar.scale.setScalar(0.8);
        }
      });
      bandM.emissive.setRGB(pullOn ? 0.1 * pk : 0, pullOn ? 0.3 * pk : 0, pullOn ? 0.45 * pk : 0);
      strutM.emissive.setRGB(arrOn && !pullOn ? 0.35 * pk : 0, 0, 0);
    }
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.18, -0.06, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = finalA(t); return [Math.cos(a), Math.sin(a)]; };   // camera sits at +x of Gus, slightly off axis
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const sp = spars.filter(s => s.cl === 0 && s.side === -1).sort((a, b) => a.c.x - b.c.x)[0] || spars[0];
  const tl = tallest;
  const tlMid = tl.A.clone().lerp(tl.B, 0.6);

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.007 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.006 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-470, 70, -2], [-380, 46, 3], [-290, 26, -3], [-215, 14, 2], [-178, 9, 0]]);
  const hookLook = cat([[-380, 40, 0], [-290, 22, 0], [-200, 12, 0], [-140, 8, -10], [-60, 6, -20]]);
  const fly14 = cat([[-165, 22, -32], [-100, 22, -36], [-20, 24, -38], [70, 30, -44], [130, 52, -80]]);
  const look14 = cat([[-150, 14, 0], [-60, 14, 0], [30, 14, 0], [100, 16, 0], [-10, 16, 0]]);
  dir
    // S0 hook: dive down the city street between towers toward the river
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 72 })
    // S1 the heavy beam slams onto its chunky piers: low beside a pier
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-30, -16, k), lerp(6.5, 8.5, k), lerp(-17, -13.5, k)], look: [lerp(-4, 4, k), lerp(8, 9, k), 0] }; }, { fov: 64 })
    // S2 ride in behind a ferry; the middle piers slide apart
    .follow(T0(2), (t, u) => { const z = spanFerry.position.z; return { pos: [lerp(9, 5, u), lerp(12, 14, u), z - 17], look: [0, lerp(7, 9, u), z + 50] }; }, { fov: 64 })
    // S3 climb up beside the growing tensegrity sculpture
    .follow(T0(3), (t, u) => { const a = lerp(-0.9, 0.3, u), R = lerp(8.5, 7, u), y = lerp(LY + 3, SC_TOP - 2, ease.cruise(u)); return { pos: [SC.x + Math.sin(a) * R, y, SC.z + Math.cos(a) * R], look: [SC.x, y + 1.5, SC.z] }; }, { fov: 60 })
    // S4-S5 orbit the straw-and-band model on the picnic table
    .follow(T0(4), (t, u) => { const a = lerp(1.0, 3.3, u), R = lerp(3.0, 2.4, u); return { pos: [MC.x + Math.sin(a) * R, TY + lerp(1.05, 0.8, u), MC.z + Math.cos(a) * R], look: [MC.x, TY + 0.72, MC.z] }; }, { fov: 52 })
    // S6 fly along the river side while the masts pop up, climbing at the end
    .follow(T0(6), (t, u) => { const k = ease.cruise(u), x = lerp(-175, 95, k); return { pos: [x, lerp(14, 34, k * k), lerp(-40, -36, k)], look: [x + 26, lerp(16, 26, k), 0] }; }, { fov: 64 })
    // S7 on the deck, looking up at the tallest mast as it tips
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(tl.A.x - 20, tl.A.x - 12, k), DECK + 2.8, lerp(-0.4 * tl.side, 0.6 * tl.side, k)], look: [tlMid.x, lerp(tlMid.y - 4, tlMid.y + 2, k), tlMid.z] }; }, { fov: 66 })
    // S8 orbit a mast cluster as the cables draw in
    .follow(T0(8), (t, u) => { const a = lerp(-0.55, 0.45, u), R = lerp(44, 36, u); return { pos: [-64 + Math.sin(a) * R, DECK + lerp(16, 10, u), -Math.cos(a) * R], look: [-64, DECK + 9, 0] }; }, { fov: 64 })
    // S9 slide past a floating spar, outboard
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [sp.c.x + lerp(-6, 3, k), sp.c.y + lerp(1.6, 0.4, k), sp.c.z - lerp(6, 5, k) * (sp.side < 0 ? 1 : -1)], look: [sp.c.x + lerp(-1, 1, k), sp.c.y + 0.5, sp.c.z] }; }, { fov: 60 })
    // S10-S11 Gus and the model, low at table height
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(1.25, 1.75, k), R = lerp(4.6, 3.7, k), c = V3(TB.x - 0.3, TY + 0.7, TB.z + 0.6); return { pos: [c.x + Math.sin(a) * R, TY + lerp(1.0, 1.2, k), c.z + Math.cos(a) * R], look: c.toArray() }; }, { fov: 50 })
    // S11 swing round to the other side as the model springs back up
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(2.0, 2.55, k), R = lerp(4.0, 3.2, k), c = V3(TB.x - 0.35, TY + 0.75, TB.z + 0.2); return { pos: [c.x + Math.sin(a) * R, TY + lerp(0.55, 0.8, k), c.z + Math.cos(a) * R], look: c.toArray() }; }, { fov: 50 })
    // S12 walk the deck as the shade panels drop in overhead
    .follow(T0(12), (t, u) => { const x = canX(t); return { pos: [x, DECK + 2.75, lerp(-0.4, 0.4, u)], look: [x + 20, DECK + 4.6, 0.5] }; }, { fov: 70 })
    // S13 night: arc around a cluster
    .follow(T0(13), (t, u) => { const a = lerp(2.2, 3.6, u), R = lerp(30, 24, u); return { pos: [64 + Math.sin(a) * R, DECK + lerp(15, 6, u), -Math.cos(a) * R], look: [64, DECK + 10, 0] }; }, { fov: 66 })
    // S14 the long fly-along, then rise to the skyline
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: fly14.getPoint(k).toArray(), look: look14.getPoint(k).toArray() }; }, { fov: 62 })
    // S15 golden hour hero orbit around the city-side cluster
    .follow(T0(15), (t, u) => { const a = lerp(0.55, 1.05, u), R = lerp(40, 32, u); return { pos: [-64 - Math.sin(a) * R, lerp(9, 17, u), -Math.cos(a) * R], look: [-72, DECK + 11, 0] }; }, { fov: 62 })
    // S16 Gus on the deck, camera gliding toward him
    .follow(T0(16), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(16)) / (END - T0(16)))), cy = GF.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.n128, wn.tens, wn.n20, wn.n30, wn.topple, wn.n80, wn.n252, wn.flop, wn.n84, wn.n470, wn.n2009, T0(15) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.75, type: 'thud' }, { t: GG + 2.3, type: 'thud' }, { t: G2 + 1.0, type: 'ding' }, { t: T0(15) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const segObs = () => {
    const out = [];
    masts.forEach(o => out.push([o.A, o.B, 0.42 + 0.9, T0(SN.masts)]));
    spars.forEach(s => out.push([s.A, s.B, 0.28 + 0.8, T0(SN.cables)]));
    mains.forEach(c => out.push([c.A, c.B, 0.6, T0(SN.cables)]));
    thins.forEach(c => out.push([c.A, c.B, 0.5, T0(SN.cables)]));
    sLevels.forEach(L => L.struts.concat(L.cabs).forEach(s => out.push([s.A, s.B, 0.6, T0(SN.twist), T0(SN.push)])));
    return out;
  };
  const SO = segObs();
  const blocked = (p, t) => {
    if (p.y < 1.2) return 'water';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    for (const [A, B, r, t0, t1] of SO) if (t >= t0 && t < (t1 ?? 1e9) && segDist(p, A, B) < r) return 'rod';
    if (t >= T0(SN.canopy) && Math.abs(p.x) < 236 && Math.abs(p.z) < 2.6 && p.y > DECK + 3.4 && p.y < DECK + 5.6) return 'canopy';
    if (t >= T0(1) && t < T0(3) && Math.abs(p.x) < 175 && Math.abs(p.z) < 6.5 && p.y < DECK + 0.5 && p.y > DECK - 5.5) return 'beam';
    if (t >= T0(1) && t < T0(3) && naivePiers.some(q => Math.abs(p.x - q.position.x) < 4.5 && Math.abs(p.z) < 6 && p.y < DECK)) return 'pier';
    if (t >= T0(SN.masts)) for (const o of deckPeople) if (o.g.visible && Math.abs(p.x - o.g.position.x) < 1.2 && Math.abs(p.z - o.g.position.z) < 0.8 && p.y < DECK + 2.6) return 'person';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.03; t < END; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`kurilpa: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`kurilpa: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = (m, f) => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      console.error(`kurilpa: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% headX=${(((h.x0 + h.x1) / 2 + 1) / 2 * 100).toFixed(0)}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}%`);
      camera.fov = lf; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

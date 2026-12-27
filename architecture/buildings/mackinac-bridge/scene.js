// Mackinac Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { XT, XA, SHORE, TH, DY, DB, DW, LZ, cableY, rippleTexture, sea, chop, withFollow, setRod, roadTexture, gratingTexture, miniCar, ferry, gull, floeGeo, halfFloeGeo, tug, bandCheck } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 380; scene.fog.far = 1700;
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  const L = (name, text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; l.userData.name = name; return l; };
  const B = (name, text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; b.userData.name = name; return b; };
  const IVORY = 0xebe4cf, GREEN = 0x4d7a52;

  // ---------------- world ----------------
  const seaMesh = sea(scene, P.water);
  const chopM = chop(scene, 0x67acd0, 170, 52); chopM.position.y = -0.45;
  const land = new THREE.Group(); scene.add(land);
  for (const s of [-1, 1]) {
    kit.box(land, [900, 3, 2400], 0xb9c98f, [s * (SHORE + 450), -1.5, 0]);
    kit.box(land, [12, 2.2, 2400], 0xe0d3ae, [s * (SHORE + 4), -1.2, 0]);           // beach
  }
  const rT = rng(4);
  for (let n = 0; n < 260; n++) { const s = n % 2 ? 1 : -1, x = s * (SHORE + 30 + rT() * 260), z = -500 + rT() * 1000; if (Math.abs(z - 90) < 14 || Math.abs(z) < 10) continue; kit.tree(land, [x, 1.5, z], 1.6 + rT() * 1.4); }
  const town1 = kit.city(land, [-SHORE - 320, 110, -SHORE - 30, 330], { seed: 21, minH: 3, maxH: 14, cell: 16, fill: 0.7 }); town1.position.y = 1.5;
  const town2 = kit.city(land, [SHORE + 30, -260, SHORE + 300, -60], { seed: 22, minH: 3, maxH: 12, cell: 16, fill: 0.7 }); town2.position.y = 1.5;
  const town3 = kit.city(land, [-SHORE - 300, 40, -SHORE - 60, 76], { seed: 23, minH: 3, maxH: 9, cell: 12, fill: 0.8 }); town3.position.y = 1.5;

  // ferry dock + queue (S1)
  const QZ = 90;
  kit.box(scene, [44, 2.1, 9], 0x8a6a4a, [-SHORE + 18, -0.6, QZ]);
  kit.box(scene, [12, 6, 10], 0xe9e2d4, [-SHORE - 14, 1.5, QZ - 14]);
  kit.box(scene, [12.4, 1.2, 10.4], 0x9b4a36, [-SHORE - 14, 7.5, QZ - 14]);
  kit.box(scene, [360, 0.12, 6], 0x6a6e74, [-SHORE - 180, 1.5, QZ]);                   // road to the dock
  const queue = [];
  for (let n = 0; n < 90; n++) { const c = miniCar(kit, scene, P.cars[n % 7]); c.scale.setScalar(1.3); queue.push({ c, x0: -SHORE - 6 - Math.floor(n / 2) * 2.5, z: QZ + (n % 2 ? 1.3 : -1.3) }); }
  const waiting = []; for (let n = 0; n < 26; n++) waiting.push(kit.person(scene, [-SHORE - 8 - n * 3.1 - rT() * 2, 1.6, QZ + (n % 2 ? 3.4 : -3.4)], 0.65));
  const dockFerry = ferry(kit, scene, P.cars); dockFerry.position.set(-SHORE + 54, 0, QZ); dockFerry.rotation.y = Math.PI;

  // ferry in the straits (S0-S3), gulls
  const fer = ferry(kit, scene, P.cars);
  const tStall = () => T0(3) + 0.6;
  const ferryX = t => -420 + 6.5 * Math.min(t, tStall()) + (t > tStall() ? 6.5 * 0.8 * (1 - Math.exp(-(t - tStall()) / 0.8)) : 0);
  const ferryAt = t => V3(ferryX(t), 0.25 * Math.sin(t * 2.2), QZ);
  const gulls = []; for (let n = 0; n < 14; n++) { const g = gull(kit, scene); gulls.push({ ...g, r: 7 + (n % 5) * 2.2, h: 4 + (n % 4) * 1.5, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 }); }

  // ice floes: a wrapped field around a moving centre
  const iceMat = kit.mat(0xf3f8fb, { roughness: 0.6 }), iceMat2 = kit.mat(0xdbe9f1, { roughness: 0.6 });
  const rI = rng(9), FW = 150;
  const floes = [];
  for (let n = 0; n < 170; n++) { const m = new THREE.Mesh(floeGeo(1.8 + rI() * 4.5, 0.7, 6 + Math.floor(rI() * 3), rI), n % 3 ? iceMat : iceMat2); m.castShadow = m.receiveShadow = true; scene.add(m); floes.push({ m, x0: rI() * FW, z0: rI() * FW, rot: rI() * 6, jam: false }); }
  for (let n = 0; n < 110; n++) { const m = new THREE.Mesh(floeGeo(3 + rI() * 4, 0.8, 6 + Math.floor(rI() * 3), rI), n % 3 ? iceMat : iceMat2); m.castShadow = m.receiveShadow = true; scene.add(m); floes.push({ m, x0: rI() * 70, z0: rI() * 60, rot: rI() * 6, jam: true, d: rI() }); }
  const wrap = (v, w) => ((v % w) + w) % w - w / 2;

  // ---------------- the bridge ----------------
  const towerMat = kit.mat(IVORY, { unique: true, roughness: 0.75 });
  const steelMat = kit.mat(GREEN, { unique: true, roughness: 0.7 });
  const plateMat = kit.mat(0x5f6b74, { unique: true, roughness: 0.6, emissive: 0xff3020, emissiveIntensity: 0 });
  const cableMat = kit.mat(0xd9d2bf, { unique: true, roughness: 0.6 });
  const armourMat = kit.mat(0x3b3f44, { roughness: 0.5, metalness: 0.3 });
  const concMat = kit.mat(0xcfc9bd);
  const towers = [], piers = [];
  for (const tx of [-XT, XT]) {
    // pier: stadium shape (rounded noses face the ice), steel armour at the waterline
    const pg = new THREE.Group(); pg.position.set(tx, 0, 0); scene.add(pg);
    kit.box(pg, [9, 4.6, 2 * LZ], 0, [0, -1.1, 0], { material: concMat });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 4.6, 20), concMat); c.position.set(0, 1.2, s * LZ); c.castShadow = c.receiveShadow = true; pg.add(c); }
    kit.box(pg, [9.3, 1.8, 2 * LZ], 0, [0, -0.9, 0], { material: armourMat });
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 1.8, 20), armourMat); c.position.set(0, 0, s * LZ); pg.add(c); }
    piers.push(pg);
    // tower: two tapering legs, struts, X bracing
    const g = new THREE.Group(); g.position.set(tx, 3.5, 0); scene.add(g);
    const H = TH - 3.5;
    for (const s of [-1, 1]) {
      kit.box(g, [3.2, H * 0.45, 2.6], 0, [0, 0, s * LZ], { material: towerMat });
      kit.box(g, [2.7, H * 0.35, 2.2], 0, [0, H * 0.45, s * LZ], { material: towerMat });
      kit.box(g, [2.3, H * 0.2, 1.9], 0, [0, H * 0.8, s * LZ], { material: towerMat });
      kit.box(g, [2.8, 1.2, 2.6], 0, [0, H - 0.2, s * LZ], { material: towerMat });          // saddle cap
      for (const dx of [-0.8, 0.8]) kit.box(g, [0.25, H * 0.95, 0.3], 0xd6cdb4, [dx, 0.5, s * (LZ + 1.25)]);
    }
    for (const y of [DY - 3.5 + 6.5, 30, 41, H - 1.5]) kit.box(g, [1.8, 1.6, 2 * LZ], 0, [0, y, 0], { material: towerMat });
    for (const [y0, y1] of [[DY - 3.5 + 8.1, 30], [31.6, 41], [42.6, H - 1.5]]) for (const s of [-1, 1]) kit.rod(g, [0, y0, s * LZ], [0, y1, -s * LZ], 0.32, 0, { material: towerMat });
    towers.push({ g, x: tx });
  }
  // anchorages + approach viaducts
  const approach = new THREE.Group(); scene.add(approach);
  for (const s of [-1, 1]) {
    kit.box(approach, [22, DY + 3, 16], 0, [s * (XA + 8), -0.6, 0], { material: concMat });
    for (let x = XA + 30; x < SHORE; x += 30) { const y = lerp(DY, 4, (x - XA) / (SHORE - XA)); kit.box(approach, [3, y - 1.6, 5], 0, [s * x, -0.6, 0], { material: concMat }); }
    const len = SHORE - XA - 18, mid = (SHORE + XA + 18) / 2;
    const ap = kit.box(approach, [len, 1.6, DW], 0, [s * mid, 0, 0], { material: steelMat }); ap.position.y = (DY + 4) / 2 - 1.2; ap.rotation.z = -s * Math.atan((DY - 4) / len);
    const rd = kit.box(approach, [len, 0.2, DW - 1], 0x5e6268, [s * mid, 0, 0]); rd.position.y = (DY + 4) / 2 - 0.3; rd.rotation.z = ap.rotation.z;
  }

  // deck segments: road, grating, truss (scaled in depth), solid side plates
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.85 });
  const grTex = gratingTexture(); grTex.repeat.set(4, 1);
  const grateMat = new THREE.MeshStandardMaterial({ map: grTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
  const SEG = 8, segs = [];
  const TOPY = DY - 0.35, TD = TOPY - DB;
  for (let x = -XA; x < XA - 0.1; x += SEG) {
    const g = new THREE.Group(); g.position.set(x + SEG / 2, 0, 0); scene.add(g);
    for (const s of [-1, 1]) {
      kit.box(g, [SEG + 0.04, 0.22, 1.25], 0, [0, DY - 0.22, s * 1.95], { material: roadMat });
      kit.box(g, [SEG + 0.04, 0.6, 0.15], 0xe9e5dc, [0, DY, s * 2.75]);
    }
    const inner = [-1, 1].map(s => kit.box(g, [SEG + 0.04, 0.22, 1.12], 0x5e6268, [0, DY - 0.22, s * 0.68]));
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(SEG + 0.04, 2.6), grateMat); gr.rotation.x = -Math.PI / 2; gr.position.set(0, DY - 0.05, 0); g.add(gr);
    kit.box(g, [SEG + 0.04, 0.15, 0.1], 0x3b4046, [0, DY - 0.2, -1.31]); kit.box(g, [SEG + 0.04, 0.15, 0.1], 0x3b4046, [0, DY - 0.2, 1.31]);
    const truss = new THREE.Group(); truss.position.y = TOPY; g.add(truss);
    const plates = [];
    for (const s of [-1, 1]) {
      const z = s * DW / 2;
      kit.box(truss, [SEG + 0.04, 0.4, 0.4], 0, [0, -0.2, z], { material: steelMat });
      kit.box(truss, [SEG + 0.04, 0.4, 0.4], 0, [0, -TD, z], { material: steelMat });
      kit.box(truss, [0.3, TD, 0.3], 0, [-SEG / 2, -TD, z], { material: steelMat });
      const dg = (Math.round(x / SEG) % 2) ? 1 : -1;
      kit.rod(truss, [-SEG / 2 * dg, -TD, z], [SEG / 2 * dg, 0, z], 0.16, 0, { material: steelMat });
      kit.rod(truss, [0, -TD, z], [0, -0.2, z], 0.12, 0, { material: steelMat });
      plates.push(kit.box(truss, [SEG + 0.06, TD, 0.12], 0, [0, -TD, z + s * 0.25], { material: plateMat }));
    }
    for (const s of [-1, 1]) kit.rod(truss, [-SEG / 2, -TD + 0.1, s * DW / 2], [SEG / 2, -TD + 0.1, -s * DW / 2], 0.12, 0, { material: steelMat });
    kit.box(truss, [0.3, 0.3, DW], 0, [-SEG / 2, -TD, 0], { material: steelMat });
    const xc = x + SEG / 2;
    segs.push({ g, xc, truss, plates, inner, gr, appear: Math.abs(xc) > XT ? 0.25 + (XA - Math.abs(xc)) / 183 * 0.4 : 0.05 + (XT - Math.abs(xc)) / XT * 0.0 + Math.abs(Math.abs(xc) - XT) / XT * 0.7 });
  }
  // main cables + suspenders
  const cables = [];
  for (const s of [-1, 1]) for (let x = -XA - 8; x < XA + 8 - 0.1; x += 4) {
    const cy = xx => Math.abs(xx) > XA ? lerp(DY + 1, DY + 1, 0) : cableY(xx);
    const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.42, 0, { material: cableMat }); setRod(m, V3(x, cy(x), s * LZ), V3(x + 4, cy(x + 4), s * LZ)); m.visible = false; cables.push(m);
  }
  const sus = [];
  for (const s of [-1, 1]) for (let x = -XA + 4; x < XA - 2; x += 6) {
    if (Math.abs(Math.abs(x) - XT) < 3) continue;
    const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x9f9a8a); m.castShadow = false; sus.push({ m, x, s });
  }
  const deckCars = [];
  for (let n = 0; n < 70; n++) { const c = miniCar(kit, scene, P.cars[n % 7]); c.scale.setScalar(1.15); const lane = [-1.95, -0.68, 0.68, 1.95][n % 4]; deckCars.push({ c, lane, x0: (n * 37.3) % 1200, v: lane > 0 ? 12 + (n % 3) * 1.5 : -(12 + (n % 3) * 1.5) }); }
  // wind streaks (horizontal) and updraft streaks (through the grating)
  const wind = [], rW = rng(12);
  const windMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  for (let n = 0; n < 170; n++) { const m = kit.box(scene, [0.24, 0.24, 1], 0, [0, 0, 0], { material: windMat, center: true }); m.castShadow = false; wind.push({ m, x: rW() * 150 - 75, y: DB - 1 + rW() * (DY - DB + 3), o: rW() * 200, v: 55 + rW() * 25, len: 6 + rW() * 7 }); }
  const updraft = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [0.1, 1, 0.1], 0, [0, 0, 0], { material: windMat, center: true }); m.castShadow = false; updraft.push({ m, x: rW() * 40, z: (rW() - 0.5) * 2.4, o: rW() * 12, len: 1.4 + rW() * 1.6 }); }
  const arrows = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5.5, 3), kit.mat(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.5 })); m.rotation.x = Math.PI / 2; scene.add(m); return { m, s }; });

  // concept: dashed span line (S4)
  const dashes = [];
  for (let k = 0; k < 36; k++) { const x = -XT + (k + 0.5) * (2 * XT / 36); const m = kit.box(scene, [6, 0.9, 0.9], 0xffffff, [x, DY, 0], { emissive: 0xffffff, emissiveIntensity: 0.4 }); m.castShadow = false; dashes.push(m); }
  const dim12 = kit.rod(scene, [0, DB, -DW / 2 - 1.4], [0, TOPY, -DW / 2 - 1.4], 0.12, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });

  // ---------------- section diorama (S11-S13): a cut through the straits, seen from outside ----------------
  const SZ0 = -1100, WY = 25, CY = 12, RY = 4, BASE = -26, HX = 48, DZ = 34;
  const sec = new THREE.Group(); sec.position.set(0, 0, SZ0); scene.add(sec);
  const rockMat = kit.mat(0x6d6a70, { roughness: 0.95 }), clayMat = kit.mat(0xa58a66, { roughness: 0.95 }), clay2 = kit.mat(0x8f7656, { roughness: 0.95 });
  kit.box(sec, [2 * HX, RY - BASE, DZ], 0, [0, BASE, -DZ / 2], { material: rockMat });
  const CW = 7.4;   // slot half-width for the caisson
  kit.box(sec, [HX - CW, CY - RY, DZ], 0, [-(HX + CW) / 2, RY, -DZ / 2], { material: clayMat });
  kit.box(sec, [HX - CW, CY - RY, DZ], 0, [(HX + CW) / 2, RY, -DZ / 2], { material: clayMat });
  kit.box(sec, [2 * CW, CY - RY, DZ - CW], 0, [0, RY, -DZ / 2 - CW / 2], { material: clayMat });
  const plug = kit.box(sec, [2 * CW - 0.02, 1, CW], 0, [0, 0, -CW / 2], { material: clayMat }); plug.geometry.translate(0, 0.5, 0);
  const rP = rng(31);
  for (let n = 0; n < 140; n++) { const y = n < 90 ? RY + 0.4 + rP() * (CY - RY - 0.8) : BASE + 0.5 + rP() * (RY - BASE - 1); const x = (rP() - 0.5) * 2 * (HX - 1); if (Math.abs(x) < CW + 0.6 && y > RY) continue; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + rP() * 0.7, 0), n < 90 ? kit.mat(0x7d6a52) : kit.mat(0x58555a)); m.position.set(x, y, 0.05); m.scale.z = 0.4; sec.add(m); }
  for (let n = 0; n < 9; n++) kit.box(sec, [6 + rP() * 10, 0.2, 0.3], 0x4a474d, [(rP() - 0.5) * 80, BASE + 4 + rP() * 24, 0.1]);   // rock strata lines
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x4f9cc4, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.3 });
  const wbox = new THREE.Mesh(new THREE.BoxGeometry(2 * HX, WY - CY, DZ), waterMat); wbox.position.set(0, (WY + CY) / 2, -DZ / 2); wbox.renderOrder = 2; sec.add(wbox);
  const wtop = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX, DZ), new THREE.MeshStandardMaterial({ color: 0x6fb3d2, map: rippleTexture().clone(), roughness: 0.3 })); wtop.material.map.repeat.set(3, 1); wtop.material.map.needsUpdate = true; wtop.rotation.x = -Math.PI / 2; wtop.position.set(0, WY, -DZ / 2); sec.add(wtop);
  kit.box(sec, [2 * HX + 0.6, 0.5, 0.5], 0x2e4f63, [0, WY - 0.25, 0.1]);   // waterline edge
  // caisson: back half of a steel cylinder, concrete fill rising inside
  const CR = 7, CH = 26;
  const cais = new THREE.Group(); sec.add(cais);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, CH, 28, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x7f8a93, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }));
  shell.position.y = CH / 2; shell.castShadow = true; cais.add(shell);
  for (let k = 1; k < 7; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(CR, 0.22, 4, 24, Math.PI), kit.mat(0x5d666e)); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI; r.position.y = k * CH / 7; cais.add(r); }
  const cut = kit.box(cais, [2 * CR + 0.4, CH, 0.25], 0x56616a, [0, 0, -0.15]); cut.visible = false;
  const fillGeo = new THREE.CylinderGeometry(CR - 0.5, CR - 0.5, 1, 28, 1, false, Math.PI / 2, Math.PI); fillGeo.translate(0, 0.5, 0);
  const fillM = new THREE.Mesh(fillGeo, kit.mat(0xd9d4cb)); cais.add(fillM);
  const tugB = tug(kit, sec);
  const barge = new THREE.Group(); sec.add(barge);
  kit.box(barge, [12, 1.6, 6], 0x6b5a48, [0, -0.8, 0]); const bcr = kit.crane(barge, [3, 0], 11, 12); bcr.group.scale.setScalar(0.9);
  const chute = kit.rod(sec, [0, 0, 0], [0, 1, 0], 0.4, 0x7d848b);
  const crew = [0, 1, 2].map(n => kit.person(barge, [-3 + n * 1.6, 0, 1.4 - n * 0.9], 0.8));
  const fish = []; for (let n = 0; n < 26; n++) { const f = new THREE.Group(); kit.box(f, [2.0, 0.8, 0.35], n % 2 ? 0xd9a441 : 0x9fb3c2, [0, 0, 0], { center: true }); const tl = kit.box(f, [0.5, 0.8, 0.08], n % 2 ? 0xc48a2c : 0x7f93a2, [-1.15, 0, 0], { center: true }); tl.rotation.y = 0.6; sec.add(f); fish.push({ f, y: CY + 1.5 + (n * 0.83) % (WY - CY - 3), z: -1.5 - (n % 4) * 2.5, v: (n % 2 ? 1 : -1) * (2 + (n % 3)), o: n * 13 }); }
  const bubbles = []; for (let n = 0; n < 90; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), kit.mat(0xe6f3fa)); sec.add(m); bubbles.push({ m, x: (rP() - 0.5) * 12, z: -0.6 - rP() * 2, o: rP() * 20 }); }
  const dim60 = kit.rod(sec, [-12, RY, 0.4], [-12, WY, 0.4], 0.25, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const ticks = [RY, WY].map(y => kit.box(sec, [3, 0.3, 0.3], 0xffffff, [-12, y - 0.15, 0.4], { emissive: 0xffffff, emissiveIntensity: 0.6 }));
  sec.visible = false;

  // ---------------- ice on the piers (S14-S17) ----------------
  const crackFloes = [], rC = rng(55);
  const mkCrack = (px, zStart, t0, v, r, off) => {
    const a = new THREE.Mesh(halfFloeGeo(r, 0.8, rC), iceMat), b = new THREE.Mesh(halfFloeGeo(r, 0.8, rC), iceMat2);
    a.rotation.y = Math.PI / 2; b.rotation.y = -Math.PI / 2; [a, b].forEach(m => { m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false; });
    const cf = { a, b, px: px + off, zStart, t0, v, r, zHit: -LZ - 4.6 - r * 0.8 }; cf.tHit = t0 + (cf.zHit - zStart) / v; crackFloes.push(cf); return cf;
  };
  // S15: a parade of floes into the south pier nose
  for (let k = 0; k < 6; k++) mkCrack(-XT, -70, T0(15) - 2.5 + k * 1.05, 16, 4 + rC() * 3, (rC() - 0.5) * 2);
  // S14: one floe already approaching
  mkCrack(-XT, -50, T0(14) - 1.6, 14, 5.5, 0.5);
  // Gus's surfboard (S17), north pier
  const gusFloe = mkCrack(XT, -46, T0(17) - 0.4, 14, 5, 0);
  // ice sheet pushing on the pier (S16): ridge blocks that pile up
  const ridge = [], rR = rng(77);
  for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2 + rR() * 3, 0.8 + rR() * 0.6, 1.6 + rR() * 2.4), n % 3 ? iceMat : iceMat2); m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false; ridge.push({ m, x: (rR() - 0.5) * 44, row: Math.floor(rR() * 5), ry: rR() * 6, tilt: (rR() - 0.5) * 1.6 }); }
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(60, 0.8, 60), iceMat); sheet.receiveShadow = true; scene.add(sheet); sheet.visible = false;

  // ---------------- Gus + labels ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const bubGus = B('bubGus', 'Too easy!', [0, 0, 0], 2.2);
  const bubNext = B('bubNext', 'Next?', [0, 0, 0], 0.9);
  const lbl1158 = L('lbl1158', '1,158 m', [0, DY + 34, 0], 22);
  const lbl12 = L('lbl12', '12 m', [0, DY + 4.5, -DW / 2 - 1.6], 2.4);
  const lblGrate = L('lblGrate', 'OPEN GRATING', [0, DY + 3.5, 0], 1.6);
  const lbl10 = L('lbl10', '10 m', [0, DY + 8, 0], 9);
  const lblRock = L('lblRock', 'BEDROCK', [16, RY - 12, SZ0 + 1], 4.2);
  const lbl60 = L('lbl60', '60+ m', [-16, WY + 6, SZ0 + 1], 4.5);
  const lbl5 = L('lbl5', '5× LAB ICE', [-XT + 3, 12.5, -LZ], 4.5);
  const lbl168 = L('lbl168', '168 m', [XT, TH + 7, 0], 9);
  const title = L('title', 'MACKINAC BRIDGE', [0, TH + 34, 0], 30);
  const sub = L('sub', 'Straits of Mackinac · Michigan', [0, TH + 14, 0], 11);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showL = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const towerK = t => t < T0(4) ? 0 : lerp(0.18, 1, prog(t, T0(4), 1.8, ease.out));
  const segK = (sg, t) => t < T0(5) ? 0 : prog(t, T0(5) + sg.appear, 0.35, ease.out);
  // lateral deck offset: naive solid deck bows hard (S5), real deck drifts (S9) then returns (S10)
  const swayAmp = t => {
    if (t >= T0(5) && t < T0(6) + 0.6) return 6.5 * prog(t, T0(5) + 1.2, 2.2, ease.inOut) * (1 - prog(t, T0(6), 0.6));
    if (t >= T0(9) && t < T0(10)) return 4.5 * prog(t, T0(9) + 0.4, 2.2, ease.inOut);
    if (t >= T0(10) && t < T0(11)) return 4.5 * (1 - prog(t, T0(10) + 0.2, D(10) - 0.3, ease.inOut));
    return 0;
  };
  const sway = (x, t) => { const ax = Math.abs(x); const shape = ax < XT ? Math.cos(Math.PI * x / (2 * XT)) : 0; const wob = t >= T0(5) && t < T0(6) + 0.6 ? 1 + 0.2 * Math.sin(t * 9) : 1; return swayAmp(t) * shape * wob; };
  const trussDepth = t => t < T0(6) ? 0.42 : t < T0(7) ? 0.42 : lerp(0.42, 1, prog(t, T0(7) + 0.2, 1.3, ease.out));
  const plateK = t => t < T0(6) + 0.1 ? 1 : 1 - prog(t, T0(6) + 0.1, 0.7, ease.in);
  const grateAt = sg => T0(8) + 0.4 + clamp((sg.xc + 120) / 160) * 1.6;
  const crackPos = (cf, t) => {
    if (t < cf.tHit) return { split: 0, z: cf.zStart + cf.v * (t - cf.t0), s: 0 };
    const d = t - cf.tHit; return { split: 1, z: cf.zHit + cf.v * 0.55 * d, s: Math.min(1, d / 0.8) };
  };
  const placeCrack = (cf, t, on) => {
    cf.a.visible = cf.b.visible = on && t >= cf.t0; if (!cf.a.visible) return;
    const p = crackPos(cf, t), spread = p.split ? (4.6 + cf.r * 0.5) * ease.out(p.s) : 0, bob = 0.05 * Math.sin(t * 2 + cf.r);
    cf.a.position.set(cf.px - spread - 0.05, bob, p.z); cf.b.position.set(cf.px + spread + 0.05, bob, p.z);
    cf.a.rotation.y = Math.PI / 2 + 0.5 * ease.out(p.s); cf.b.rotation.y = -Math.PI / 2 - 0.5 * ease.out(p.s);
    cf.a.rotation.z = cf.b.rotation.z = p.split ? 0.25 * Math.sin(Math.min(1, p.s) * Math.PI) : 0;
  };
  const gusP = t => {
    const p = crackPos(gusFloe, t);
    if (t < gusFloe.tHit) return V3(XT + 0.3, 0.9 + 0.1 * Math.sin(t * 3), p.z - 0.4);
    const k = prog(t, gusFloe.tHit, 0.9, ease.out);
    return V3(XT + lerp(0.3, -2.5, k), 0.9 + lerp(0, 3.2, k) + 2.2 * Math.sin(k * Math.PI), lerp(gusFloe.zHit - 0.4, -LZ - 1.5, k));
  };
  const gusTop = V3(XT, TH + 0.4, LZ);
  // final shot camera (moves toward and around Gus); shared with the Next? bubble placement
  const finalCam = u => { const a = lerp(-0.5, 0.9, u), r = lerp(9.5, 7, u), c = gusTop; const camY = c.y + 0.9 + 0.5 * r; const th = Math.atan((camY - c.y - 0.9) / r) - 0.22; return { pos: [c.x + Math.sin(a) * r, camY, c.z + Math.cos(a) * r], look: [c.x, camY - r * Math.tan(th), c.z] }; };
  const finalU = t => clamp((t - T0(20)) / (timing.duration - T0(20)));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const inSec = t >= T0(11) && t < T0(14);
    const fp = ferryAt(t);
    const fx = t < T0(4) ? (t >= T0(1) && t < T0(2) ? -SHORE - 40 : fp.x) : inSec ? 0 : t >= T0(14) && t < T0(17) ? -XT : t >= T0(17) && t < T0(18) ? XT : t >= T0(9) && t < T0(11) ? 0 : t >= T0(18) ? 60 : -60;
    focusSun(fx, inSec ? SZ0 : t < T0(4) ? QZ : 0);
    seaMesh.visible = land.visible = !inSec;
    sec.visible = inSec;
    rippleTexture().offset.set(t * 0.02, -t * 0.05);

    // ferry + gulls + dock
    fer.visible = t < T0(4); fer.position.copy(fp);
    const stalled = clamp((t - tStall()) / 1.2);
    fer.rotation.z = 0.04 * Math.sin(t * 1.7) + 0.03 * stalled * Math.sin(t * 5); fer.rotation.x = 0.05 * Math.sin(t * 2.3 + 1);
    dockFerry.position.y = 0.15 * Math.sin(t * 1.3);
    gulls.forEach(g => {
      g.g.visible = t < T0(4) && !(t >= T0(1) && t < T0(2)); if (!g.g.visible) return;
      const a = t * g.w + g.ph;
      g.g.position.set(fp.x + 2 + Math.cos(a) * g.r, g.h + Math.sin(t * 2 + g.ph) * 0.8, fp.z + Math.sin(a) * g.r);
      g.g.rotation.y = -a - Math.sign(g.w) * Math.PI / 2; g.wings.forEach(w => (w.rotation.x = Math.sin(t * 13 + g.ph) * 0.7 * w.userData.s));
    });
    queue.forEach((q, n) => { const creep = (t * 0.9) % 2.5; q.c.position.set(q.x0 + creep, 1.6, q.z); q.c.visible = t >= T0(1) - 0.1 && t < T0(2); });
    waiting.forEach((p, n) => { p.position.y = 1.6 + Math.abs(Math.sin(t * 6 + n)) * 0.12; p.rotation.y = Math.sin(t + n) * 0.8; });

    // chop patch follows the action
    const chopAt = t < T0(1) || (t >= T0(2) && t < T0(4)) ? [fp.x + 6, QZ] : t >= T0(1) && t < T0(2) ? [-SHORE + 60, QZ + 10] : t >= T0(14) && t < T0(17) ? [-XT, -20] : t >= T0(17) && t < T0(18) ? [XT, -20] : null;
    chopM.visible = !!chopAt && !inSec; if (chopM.visible) { chopM.position.x = chopAt[0]; chopM.position.z = chopAt[1]; chopM.userData.update(t, t < T0(1) ? 1.4 : 0.7); }

    // ice field
    const iceC = t < T0(4) && !(t >= T0(1) && t < T0(2)) ? [fp.x, QZ] : t >= T0(4) && t < T0(5) ? [-XT + 20, 10] : t >= T0(14) && t < T0(18) && !(t >= T0(16) && t < T0(17)) ? [t < T0(17) ? -XT : XT, -10] : null;
    const jamK = t >= T0(2) && t < T0(4) ? prog(t, T0(2) + 0.3, 2.4, ease.out) : 0;
    floes.forEach(f => {
      if (!iceC) { f.m.visible = false; return; }
      if (f.jam) {
        const k = clamp(jamK * 1.6 - f.d * 0.6); f.m.visible = k > 0.01; if (!f.m.visible) return;
        let x = iceC[0] - 35 + f.x0, z = iceC[1] - 30 + f.z0; f.m.scale.setScalar(Math.max(0.01, k));
        const dx = x - fp.x, dz = z - QZ; if (Math.abs(dx) < 15 && Math.abs(dz) < 5.5) z = QZ + Math.sign(dz || 1) * (5.5 + Math.abs(dz) * 0.2);
        f.m.position.set(x, -0.15 + 0.05 * Math.sin(t + f.rot), z); f.m.rotation.y = f.rot; return;
      }
      f.m.visible = true; f.m.scale.setScalar(1);
      let x = iceC[0] + wrap(f.x0 - iceC[0], FW), z = iceC[1] + wrap(f.z0 + t * 1.6 - iceC[1], FW);
      if (t < T0(4)) { const dx = x - fp.x, dz = z - QZ; if (Math.abs(dx) < 15 && Math.abs(dz) < 6) z = QZ + Math.sign(dz || 1) * 6; }
      else { const px = iceC[0] > 0 ? XT : -XT; if (Math.abs(x - px) < 10 && Math.abs(z) < LZ + 9) x = px + Math.sign(x - px || 1) * 10; }
      f.m.position.set(x, -0.2 + 0.06 * Math.sin(t * 1.5 + f.rot), z); f.m.rotation.y = f.rot + t * 0.05;
    });

    // towers + piers
    const tk = towerK(t);
    towers.forEach(tw => { tw.g.visible = tk > 0.01; tw.g.scale.y = Math.max(0.01, tk); });
    piers.forEach(p => { p.visible = t >= T0(4); p.position.y = lerp(-6, 0, prog(t, T0(4), 0.5, ease.out)); });
    dashes.forEach((m, n) => { m.visible = t >= T0(4) + 1.2 + n * 0.03 && t < T0(5); });
    showL(lbl1158, t, T0(4) + 2.4, T0(5));

    // deck
    const dep = trussDepth(t), pk = plateK(t);
    plateMat.emissiveIntensity = t >= T0(5) && t < T0(6) ? 0.35 * prog(t, T0(5) + 1.2, 1.5) * (0.6 + 0.4 * Math.sin(t * 10)) : 0;
    segs.forEach(sg => {
      const k = segK(sg, t); sg.g.visible = k > 0.01; if (!sg.g.visible) return;
      sg.g.scale.set(Math.max(0.01, k), 1, 1);
      sg.g.position.z = sway(sg.xc, t);
      sg.truss.scale.y = dep;
      sg.plates.forEach(p => { p.visible = pk > 0.01; p.scale.set(1, Math.max(0.01, pk), 1); });
      const gOn = t >= grateAt(sg);
      sg.gr.visible = gOn; sg.inner.forEach(m => (m.visible = !gOn));
    });
    cables.forEach(m => (m.visible = t >= T0(5)));
    approach.visible = t >= T0(5);
    sus.forEach(s => {
      s.m.visible = t >= T0(5) + 0.4; if (!s.m.visible) return;
      setRod(s.m, V3(s.x, DY + 0.3, s.s * DW / 2 + sway(s.x, t)), V3(s.x, cableY(s.x), s.s * LZ));
    });
    deckCars.forEach(c => {
      c.c.visible = t >= T0(8) && !inSec; if (!c.c.visible) return;
      const x = -600 + (((c.x0 + c.v * t) % 1200) + 1200) % 1200;
      const onSusp = Math.abs(x) < XA - 2;
      c.c.position.set(x, onSusp ? DY - 0.1 : lerp(DY, 4, clamp((Math.abs(x) - XA - 18) / (SHORE - XA - 18))) + 0.1, c.lane + (onSusp ? sway(x, t) : 0));
      c.c.rotation.y = c.v > 0 ? 0 : Math.PI;
    });
    // wind
    const windOn = t >= T0(5) && t < T0(8);
    const wx0 = t < T0(6) ? -40 : -60;
    wind.forEach(w => {
      w.m.visible = windOn; if (!windOn) return;
      const x = wx0 + w.x, zz = -70 + ((w.o + t * w.v) % 140);
      w.m.scale.z = w.len;
      const solid = t < T0(6) + 0.4 && w.y > DB + TD * (1 - dep) - 0.5 && w.y < DY + 0.8;
      if (solid) {
        const wall = -DW / 2 - 0.4 + sway(x, t);
        if (zz + w.len / 2 > wall) { const over = zz + w.len / 2 - wall, k = 1 - over / 5; if (k <= 0) { w.m.visible = false; return; } w.m.scale.z = w.len * k; w.m.position.set(x, w.y, wall - w.len * k / 2); return; }
      }
      w.m.position.set(x, w.y, zz);
    });
    updraft.forEach(u => {
      const uOn = t >= T0(8) + 0.6 && t < T0(9); u.m.visible = uOn; if (!uOn) return;
      const y = DB - 2 + ((u.o + t * 7) % 12); u.m.scale.y = u.len; u.m.position.set(-80 + u.x, y, u.z * 0.9);
    });
    arrows.forEach(a => { const on = t >= T0(9) + 0.6 && t < T0(11); a.m.visible = on; if (on) { const sw = sway(a.s * 50, t); a.m.position.set(a.s * 50, DY + 3, sw + DW / 2 + 5); a.m.scale.setScalar(0.8 + 0.3 * Math.sin(t * 6)); } });
    kit.growRod(dim12, t >= T0(7) + 1.2 && t < T0(8) ? prog(t, T0(7) + 1.2, 0.5) : 0);
    dim12.position.set(-36, DB, -DW / 2 - 1.4);
    showL(lbl12, t, T0(7) + 1.6, T0(8)); lbl12.position.set(-36, DY + 3.2, -DW / 2 - 1.4);
    showL(lblGrate, t, T0(8) + 1.4, T0(9)); lblGrate.position.set(-62, DY + 3.2, 0);
    showL(lbl10, t, T0(9) + 1.6, T0(10)); lbl10.position.set(10, DY + 30, sway(0, t));

    // section diorama
    if (inSec) {
      const tw = prog(t, T0(12) - 0.3, 2.2, ease.inOut);                 // tow in
      const sink = prog(t, T0(13) + 0.3, 2.6, ease.inOut);
      const floatY = WY - 8, bot = lerp(floatY, RY, sink);
      cais.position.set(lerp(36, 0, tw), bot + 0.05 * Math.sin(t * 2) * (1 - sink), 0);
      cut.visible = false;
      plug.visible = bot > RY + 0.05; plug.scale.y = Math.max(0.01, Math.min(CY, bot) - RY); plug.position.y = RY;
      const fillTop = prog(t, T0(13) + 2.9, D(13) - 3.1, ease.inOut) * (WY + 1 - RY);
      fillM.visible = fillTop > 0.05; fillM.scale.y = Math.max(0.01, fillTop);
      tugB.position.set(cais.position.x - CR - 6, WY + 0.6, -4); tugB.visible = t < T0(13) + 1.0; tugB.rotation.y = Math.PI;
      barge.position.set(CR + 8, WY + 0.6, -6); barge.visible = t >= T0(13) + 1.5;
      bcr.aim(CR + 8 + 2, WY + 3, -6);
      chute.visible = fillTop > 0.05 && fillTop < WY + 0.9 - RY; setRod(chute, V3(CR + 5, WY + 4, -5), V3(1, RY + fillTop + 0.5, -3));
      crew.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1));
      fish.forEach(f => { const x = -HX + 3 + (((f.o + f.v * t) % (2 * HX - 6)) + (2 * HX - 6)) % (2 * HX - 6); f.f.position.set(x, f.y + 0.4 * Math.sin(t * 2 + f.o), f.z); f.f.rotation.y = f.v > 0 ? 0 : Math.PI; f.f.visible = !(Math.abs(x - cais.position.x) < CR + 1 && f.y > bot); });
      bubbles.forEach(b => { const y = CY + ((b.o + t * 5) % (WY - CY)); b.m.position.set(cais.position.x + b.x, y, b.z); b.m.visible = t >= T0(13) && y > bot; });
      lbl60.position.y = (t < T0(13) + 2.9 ? bot + 6 : RY + 6 + fillTop * 0.9) - 7.5;
      kit.growRod(dim60, t >= T0(13) + 2.4 ? prog(t, T0(13) + 2.4, 0.6) : 0); ticks.forEach(m => (m.visible = t >= T0(13) + 2.4));
    }
    showL(lblRock, t, T0(11) + 1.6, T0(12));
    showL(lbl60, t, T0(13) + 3.0, T0(14));

    // ice on piers
    crackFloes.forEach(cf => placeCrack(cf, t, cf === gusFloe ? (t >= T0(17) - 0.4 && t < T0(18)) : (t >= T0(14) && t < T0(16))));
    const sheetOn = t >= T0(16) && t < T0(17);
    const push = prog(t, T0(16), 2.0, ease.out);
    sheet.visible = sheetOn; sheet.position.set(-XT, -0.2, -LZ - 4.6 - 30 - lerp(14, 0, push));
    ridge.forEach(r => {
      r.m.visible = sheetOn; if (!sheetOn) return;
      const pile = prog(t, T0(16) + 0.8 + r.row * 0.25, 1.0, ease.out);
      const zf = -LZ - 4.6 - lerp(14, 0, push) - r.row * 1.2;
      const nearPier = Math.abs(r.x) < 6;
      const hgt = pile * (nearPier ? 2.5 : 1.0) * (1 + r.row * 0.4);
      r.m.position.set(-XT + r.x + (nearPier ? Math.sign(r.x || 1) * 2 * pile : 0), 0.1 + hgt + 0.3 * Math.sin(t * 6 + r.ry) * pile * 0.2, zf - 0.6 - Math.abs(r.x) * 0.04);
      r.m.rotation.set(r.tilt * pile, r.ry, r.tilt * 0.6 * pile);
    });
    showL(lbl5, t, T0(16) + 1.6, T0(17));

    // Gus
    let gOn = false;
    if (t >= T0(17) - 0.4 && t < T0(18)) {
      gOn = true; const p = gusP(t); gus.position.copy(p);
      const flying = t >= gusFloe.tHit && t < gusFloe.tHit + 0.9;
      gus.rotation.set(t < gusFloe.tHit ? 0.08 * Math.sin(t * 4) : 0, -Math.PI / 2 + (t < gusFloe.tHit ? 0.2 * Math.sin(t * 2.5) : 0.4), t < gusFloe.tHit ? 0.12 * Math.sin(t * 3.1) : 0);
      gus.userData.flap(t, flying);
      gus.scale.setScalar(1.0);
    } else if (t >= T0(20) - 0.1) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 0.7, ease.out);
      gus.scale.setScalar(1.5);
      gus.position.set(gusTop.x + lerp(-6, 0, k), gusTop.y + lerp(5, 0, k), gusTop.z + lerp(5, 0, k));
      gus.rotation.set(0, 0.5 + Math.sin(t * 2.4) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    { const p = gus.position; bubGus.position.set(p.x - 1.2, p.y + 3.4, p.z - 0.5); showL(bubGus, t, gusFloe.tHit + 0.7, T0(18)); }
    { const fc = finalCam(finalU(t)); const rx = fc.pos[2] - fc.look[2], rz = fc.look[0] - fc.pos[0], rl = Math.hypot(rx, rz); bubNext.position.set(gusTop.x + rx / rl * 1.6, gusTop.y + 1.1, gusTop.z + rz / rl * 1.6); } showL(bubNext, t, T0(20) + 0.5, 1e9);

    // finale
    showL(lbl168, t, T0(18) + 1.4, T0(19));
    showL(title, t, T0(19) + 0.6, T0(20));
    showL(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.25 }));
  dir.follow(0, (t, u) => { const f = ferryAt(t), a = lerp(-2.5, -0.4, 1 - (1 - u) * (1 - u)), r = lerp(21, 15, u); return { pos: [f.x + 2 + Math.cos(a) * r, 4.5 + 1.0 * u, f.z + Math.sin(a) * r], look: [f.x + 2, 1.5, f.z] }; })
    .follow(T0(1), (t, u) => { const x = lerp(-SHORE - 150, -SHORE - 30, u); return { pos: [x, 6 + 2 * u, QZ + 11], look: [x + 30, 2, QZ - 2] }; })
    .follow(T0(2), (t, u) => { const f = ferryAt(t), a = lerp(0.6, 1.9, u), r = lerp(30, 22, u); return { pos: [f.x + Math.cos(a) * r, lerp(14, 9, u), f.z + Math.sin(a) * r], look: [f.x, 1, f.z] }; })
    .add({ t0: T0(4), from: { pos: [-XT - 26, 6, 22], look: [-XT + 6, 10, 0] }, to: { pos: [-XT - 46, 34, 34], look: [60, 22, 0] }, drift: 0.15, push: 0 })
    .add({ t0: T0(5), from: { pos: [-100, DY + 9, -19], look: [-50, DY - 2, 1] }, to: { pos: [-22, DY + 6, -16], look: [30, DY - 2, 3] }, drift: 0.2, push: 0.03 })
    .follow(T0(6), (t, u) => { const x = lerp(-70, -20, u); return { pos: [x, DB - 4.5 + 2 * u, -12 + 4 * u], look: [x + 14, DB + 1, 0] }; })
    .follow(T0(8), (t, u) => { const x = lerp(-100, -70, u); return { pos: [x, DY + 5.5 - 1.5 * u, 5.5 - 1.5 * u], look: [x + 12, DY - 1, 0] }; })
    .follow(T0(9), (t, u) => { const x = lerp(-125, -45, u); return { pos: [x, DY + 30 - 6 * u, 50], look: [x + 95, DY, 4] }; })
    .follow(T0(10), (t, u) => { const x = lerp(-50, 20, u); return { pos: [x, DY + 6, 22], look: [x + 30, DY + 1, sway(x + 30, t)] }; })
    .follow(T0(11), (t, u) => { const x = lerp(-12, 8, u); return { pos: [x, lerp(WY + 12, RY + 8, u), SZ0 + 36 - 4 * u], look: [x + 4, lerp(WY - 2, RY - 2, u), SZ0 - 6] }; })
    .follow(T0(12), (t, u) => { const cx = cais.position.x, bot = cais.position.y, ft = fillM.visible ? fillM.scale.y : 0; const fy = t < T0(13) + 2.9 ? bot + 6 : RY + 6 + ft * 0.9; const up = 12 * ease.in(clamp((u - 0.72) / 0.28)); return { pos: [cx + lerp(16, -10, u), fy + 5 + up, SZ0 + 30 - 6 * u], look: [cx, fy - 1 + up * 0.6, SZ0 - 4] }; })
    .follow(T0(14), (t, u) => { const a = lerp(-2.7, -0.9, u), r = lerp(30, 22, u); return { pos: [-XT + Math.cos(a) * r, lerp(9, 6, u), -LZ + Math.sin(a) * r], look: [-XT, 1, -LZ - 8] }; })
    .follow(T0(16), (t, u) => { const a = lerp(-2.6, -2.0, u), r = lerp(34, 27, u); return { pos: [-XT + Math.cos(a) * r, lerp(14, 9, u), -LZ + Math.sin(a) * r], look: [-XT, 4, -LZ - 6] }; })
    .follow(T0(17), (t, u) => { const g = gusP(t); return { pos: [g.x + lerp(9, 7, u), lerp(4, 6.5, u), g.z - lerp(9, 6, u)], look: [g.x, g.y + 1, g.z + 1] }; })
    .follow(T0(18), (t, u) => { const x = lerp(XT - 120, XT - 45, u); return { pos: [x, DY + 3.2 - 0.6 * u, 0.0], look: [x + 30, DY + lerp(2, 16, u), 0] }; })
    .add({ t0: T0(19), from: { pos: [-290, 22, 205], look: [-60, 40, 0] }, to: { pos: [-40, 50, 165], look: [90, 44, 0] }, drift: 0.15, push: 0 })
    .follow(T0(20), t => finalCam(finalU(t)));

  // QA: report overlays in the caption band
  const bc = bandCheck(THREE, scene, camera, 'mackinac');
  { const base = dir.apply.bind(dir); dir.apply = t => { const i = base(t); bc(t); return i; }; }

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([at(/^(8|eight)$/i, 0), T0(2), at(/1,?158|^eleven$/i, T0(4)), T0(6), at(/^(12|twelve)$/i, T0(7)), at(/^(10|ten)$/i, T0(9)), T0(12), at(/^(60|sixty)$/i, T0(13)), T0(14), at(/^(5|five)$/i, T0(16)), at(/168|^one$/i, T0(18)), T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(4) + 2.4, T0(7) + 1.6, T0(8) + 1.4, T0(9) + 1.6, T0(11) + 1.6, T0(13) + 3.0, T0(16) + 1.6, T0(18) + 1.4, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  crackFloes.filter(cf => cf.tHit > T0(14) && cf.tHit < T0(16)).forEach(cf => sfx.push({ t: cf.tHit, type: 'thud' }));
  sfx.push({ t: gusFloe.tHit, type: 'thud' }, { t: gusFloe.tHit + 0.7, type: 'pop' }, { t: T0(13) + 0.3 + 2.6, type: 'thud' }, { t: T0(4) + 2.0, type: 'ding' }, { t: T0(16) + 2.0, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`mackinac: ${segs.length} deck segments, ${sus.length} suspenders, ${crackFloes.length} crack floes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

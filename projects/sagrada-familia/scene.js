// Sagrada Família — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, liveLabel, instBoxes, texBoxGeo, eixampleTexture, stoneWallTexture, towerTexture, eixampleBlock,
  spindleGeo, finial, treeColumn, vintageTram, catenaryPts } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (i, re) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : null; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V3(0, 1, 0);
  const setRod = (m, A, B) => { const d = B.clone().sub(A), L = d.length(); m.position.copy(A); if (L > 1e-4) m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.y = Math.max(0.001, L); };

  // ---------------- city: Eixample grid ----------------
  const PITCH = 133.3, ST = 66.65;                       // block pitch; street centre lines at ±ST + k*PITCH
  const HILL = { x: -640, z: 40, r: 240, h: 177 };       // Montjuïc stand-in (artistically closer than in reality)
  const WS = { x: -PITCH, z: -3 * PITCH };               // block used as Gaudí's model workshop (chain model)
  kit.plane(scene, [4000, 4000], 0x9d9a94, [0, -0.05, 0]);  // asphalt
  // pavement islands with chamfered corners
  const octShape = new THREE.Shape(); { const h = 56.5, c = 20; octShape.moveTo(-h + c, -h); octShape.lineTo(h - c, -h); octShape.lineTo(h, -h + c); octShape.lineTo(h, h - c); octShape.lineTo(h - c, h); octShape.lineTo(-h + c, h); octShape.lineTo(-h, h - c); octShape.lineTo(-h, -h + c); octShape.lineTo(-h + c, -h); }
  const octGeo = new THREE.ExtrudeGeometry(octShape, { depth: 0.3, bevelEnabled: false }); octGeo.rotateX(-Math.PI / 2);
  const isles = [], blocks = [], rB = rng(11);
  for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
    const cx = gx * PITCH, cz = gz * PITCH;
    if (Math.hypot(cx - HILL.x, cz - HILL.z) < HILL.r + 40) continue;
    isles.push({ p: [cx, 0, cz], s: [1, 1, 1], c: gx === 0 && gz === 0 ? 0xd9c7a2 : (cx === WS.x && cz === WS.z ? 0xcfc6b6 : 0xd8d2c6) });
    if ((gx === 0 && gz === 0) || (cx === WS.x && cz === WS.z)) continue;
    eixampleBlock(blocks, [cx, cz], rB);
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.95 }), isles, false, octGeo);
  // group block buildings by size so the window texture tiles in metres
  const facTex = eixampleTexture(), byKey = new Map();
  blocks.forEach(b => { const k = b.s.map(v => v.toFixed(1)).join(','); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(b); });
  const facMat = new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.9 });
  for (const [k, list] of byKey) {
    const [w, h, d] = list[0].s; const geo = texBoxGeo(w, h, d, 4, 3.4);
    const uv = geo.attributes.uv; for (const f of [2, 3]) for (let q = 0; q < 4; q++) uv.setXY(f * 4 + q, 0.03, 0.97);
    instBoxes(scene, facMat, list.map(b => ({ ...b, s: [1, 1, 1] })), true, geo);
  }
  // street trees (instanced)
  const trunks = [], crowns = [], rT = rng(5);
  for (let k = -4; k <= 3; k++) for (const side of [-8.5, 8.5]) for (let s = -560; s <= 560; s += 13) {
    const off = rT() * 2;
    const c1 = ST + k * PITCH + side;
    if (Math.abs(((s + 66.65) % PITCH + PITCH) % PITCH - 66.65) > 48) continue;  // not in intersections
    for (const [x, z] of [[c1, s + off], [s + off, c1]]) {
      if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 20) continue;
      if (Math.abs(x) < 82 && Math.abs(z) < 82) continue;            // keep the site's streets clear for close shots
      trunks.push({ p: [x, 1.6, z], s: [0.5, 3.2, 0.5] });
      crowns.push({ p: [x, 5.2, z], s: [3.2 + rT(), 3 + rT(), 3.2 + rT()], r: rT() * 3 });
    }
  }
  instBoxes(scene, kit.mat(P.trunk), trunks, false);
  instBoxes(scene, kit.mat(0x6f9e4f), crowns, true, new THREE.IcosahedronGeometry(0.6, 0));

  // Montjuïc hill with trees and a castle
  const hillPts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; hillPts.push(new THREE.Vector2(Math.max(0.1, HILL.r * (1 - k) * (0.55 + 0.45 * (1 - k)) + 30 * (1 - k)), HILL.h * Math.sin(k * Math.PI / 2))); }
  hillPts[hillPts.length - 1].x = 26;
  const hill = new THREE.Mesh(new THREE.LatheGeometry(hillPts, 18), kit.mat(0x8fbf6a)); hill.position.set(HILL.x, 0, HILL.z); hill.receiveShadow = true; scene.add(hill);
  const hillTrees = [], rH = rng(9);
  for (let n = 0; n < 160; n++) { const a = rH() * Math.PI * 2, rr = 30 + rH() * (HILL.r - 40); const k = 1 - rr / HILL.r; const y = HILL.h * Math.sin(Math.min(1, k * 1.15) * Math.PI / 2) * 0.92; hillTrees.push({ p: [HILL.x + Math.cos(a) * rr, y + 3, HILL.z + Math.sin(a) * rr], s: [9, 9, 9], r: rH() * 3 }); }
  instBoxes(scene, kit.mat(0x5e9447), hillTrees, false, new THREE.IcosahedronGeometry(0.6, 0));
  kit.box(scene, [34, 3, 34], 0xcbb48a, [HILL.x, HILL.h - 2, HILL.z]);

  // ---------------- traffic + people ----------------
  const cars = [], rC = rng(21);
  const lanes = [{ ax: 'z', c: ST }, { ax: 'z', c: -ST }, { ax: 'x', c: ST }, { ax: 'x', c: -ST }, { ax: 'x', c: ST + PITCH }, { ax: 'z', c: ST + PITCH }];
  lanes.forEach((L, li) => { for (let n = 0; n < 9; n++) {
    const dirn = n % 2 ? 1 : -1, g = kit.car(scene, [0, 0, 0], P.cars[(n + li) % P.cars.length], 0);
    cars.push({ g, L, off: dirn * 3.6, v: dirn * (11 + rC() * 5), s0: -420 + rC() * 840 });
  } });
  on(t => cars.forEach(c => {
    const s = -420 + ((((c.s0 + c.v * t) + 420) % 840) + 840) % 840;
    if (c.L.ax === 'z') { c.g.position.set(s, 0, c.L.c + c.off); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    else { c.g.position.set(c.L.c + c.off, 0, s); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const walkers = [], rP = rng(31);
  for (let n = 0; n < 70; n++) { const p = kit.person(scene, [0, 0.3, 0]); walkers.push({ p, z: n % 2 ? 52 + rP() * 3 : -52 - rP() * 3, x0: rP() * 110, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.6), ph: rP() * 6 }); }
  on(t => walkers.forEach(w => { w.p.position.set(-55 + (((w.x0 + w.v * t) % 110) + 110) % 110, 0.3 + Math.abs(Math.sin(t * 8 + w.ph)) * 0.1, w.z); }));

  // ---------------- materials ----------------
  const wallTex = stoneWallTexture();
  const stoneMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const towerMat = new THREE.MeshStandardMaterial({ map: towerTexture(), roughness: 0.85 });
  const plainStone = kit.mat(0xd6c39e);
  const roofMat = kit.mat(0xb9a47e);

  // ---------------- site: crypt + scaffold + crane ----------------
  const crypt = new THREE.Group(); scene.add(crypt);
  for (let k = 0; k < 9; k++) { const a = Math.PI + k * Math.PI / 8; kit.box(crypt, [8, 5, 1.6], 0xcdb68e, [Math.cos(a) * 18, 0, -18 - Math.sin(a) * 18]).rotation.y = -a + Math.PI / 2; }
  kit.box(crypt, [36, 5, 1.6], 0xcdb68e, [0, 0, -18]);
  const scaff = new THREE.Group(); crypt.add(scaff);
  for (let x = -16; x <= 16; x += 4) { kit.rod(scaff, [x, 0, -15], [x, 12, -15], 0.12, 0x8a8f96); if (x < 16) for (const y of [4, 8, 12]) kit.rod(scaff, [x, y, -15], [x + 4, y, -15], 0.1, 0x8a8f96); }
  const siteWorkers = kit.crowd(scene, 10, [-14, -12, 14, 8], 0, 4);
  const cr = kit.crane(scene, [30, -30], 122, 50);
  const youLbl = kit.label(scene, 'YOU, AGE 31', [30, 20, 45], 15); youLbl.visible = false;

  // ---------------- naive Gothic church ----------------
  const goth = new THREE.Group(); scene.add(goth);
  const GW = 20, GL0 = -30, GL1 = 35, GH = 28;
  const gothWallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9, transparent: true });
  const gothRoofMat = kit.mat(0x7c6f66, { unique: true, transparent: true });
  const gWalls = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * GW, 0, (GL0 + GL1) / 2); goth.add(piv);
    const m = new THREE.Mesh(texBoxGeo(1.6, GH, GL1 - GL0, 6, 8), gothWallMat); m.castShadow = m.receiveShadow = true; piv.add(m); piv.userData.s = s; gWalls.push(piv); }
  for (const z of [GL0, GL1]) { const m = new THREE.Mesh(texBoxGeo(2 * GW, GH, 1.6, 6, 8), gothWallMat); m.position.z = z; m.castShadow = true; goth.add(m); }
  const roofShape = new THREE.Shape(); roofShape.moveTo(-GW - 1.5, 0); roofShape.lineTo(GW + 1.5, 0); roofShape.lineTo(0, 18); roofShape.lineTo(-GW - 1.5, 0);
  const gRoofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: GL1 - GL0, bevelEnabled: false });
  const gRoof = new THREE.Mesh(gRoofGeo, gothRoofMat); gRoof.position.set(0, GH, GL0); gRoof.castShadow = true; goth.add(gRoof);
  const spire = new THREE.Group(); spire.position.set(0, 0, GL1 + 5); goth.add(spire);
  spire.add(Object.assign(new THREE.Mesh(texBoxGeo(11, 50, 11, 6, 8), gothWallMat), { castShadow: true }));
  const spCone = new THREE.Mesh(new THREE.ConeGeometry(6.5, 30, 8), gothRoofMat); spCone.position.y = 65; spCone.castShadow = true; spire.add(spCone);
  const SPIRE_TIP = V3(0, 80, GL1 + 5);
  // flying buttresses
  const butts = [];
  for (const s of [-1, 1]) for (let z = GL0 + 5; z <= GL1 - 4; z += 9.5) {
    const g = new THREE.Group(); g.position.set(s * (GW + 10), 0, z); goth.add(g);
    kit.box(g, [3, 22, 3.4], 0xc7b288, [0, 0, 0]);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(1.8, 6, 6), kit.mat(0xc7b288)); pin.position.y = 25; g.add(pin);
    kit.rod(g, [0, 20, 0], [-s * 9.2, GH - 3, 0], 0.8, 0xc7b288, { shadow: true });
    kit.rod(g, [0, 14, 0], [-s * 9.2, GH - 10, 0], 0.7, 0xc7b288, { shadow: true });
    g.userData.s = s; butts.push(g);
  }
  const crutchLbl = kit.label(scene, 'CRUTCHES?', [GW + 10, 36, 8], 5.5, { color: '#ffd84a' }); crutchLbl.visible = false;
  const pushL = kit.label(scene, '<< PUSH', [-GW - 6, 14, 14], 4, { color: '#ff6b3d' }), pushR = kit.label(scene, 'PUSH >>', [GW + 6, 24, 14], 4, { color: '#ff6b3d' });
  pushL.visible = pushR.visible = false;

  // ---------------- chain model workshop ----------------
  const ws = new THREE.Group(); ws.position.set(WS.x, 0, WS.z); scene.add(ws);
  kit.box(ws, [60, 0.4, 44], 0xbfb3a0, [0, 0, 0]);
  kit.box(ws, [60, 18, 1], 0xd9cdb8, [0, 0, -22]); kit.box(ws, [1, 18, 44], 0xd9cdb8, [-30, 0, 0]);
  for (const x of [-12, 12]) for (const z of [-7.5, 7.5]) kit.box(ws, [0.7, 16, 0.7], 0x6e5a44, [x, 0, z]);
  const posts = ws.children.slice(-4);
  const model = new THREE.Group(); model.position.y = 16; ws.add(model);
  kit.box(model, [26, 0.6, 16], 0x8a6a4a, [0, 0, 0], { center: true });
  const chainMat = kit.mat(0x4a4d52, { unique: true, metalness: 0.4, roughness: 0.5 });
  const chains = [];
  const chainDefs = [];
  for (const z of [-5.5, -2.75, 0, 2.75, 5.5]) chainDefs.push({ a: [-11, -0.3, z], b: [11, -0.3, z], sag: 11 - Math.abs(z) * 0.5 });
  for (const x of [-7, 7]) chainDefs.push({ a: [x, -0.3, -7], b: [x, -0.3, 7], sag: 6.5 });
  for (const x of [-3.5, 3.5]) chainDefs.push({ a: [x, -0.3, -7], b: [x, -0.3, 7], sag: 8 });
  chainDefs.forEach((cd, ci) => {
    const segs = []; for (let i = 0; i < 14; i++) segs.push(kit.rod(model, [0, 0, 0], [0, -1, 0], 0.16, 0, { material: chainMat }));
    const bags = []; for (const i of [3, 7, 11]) { const bag = kit.box(model, [0.9, 1.1, 0.9], 0xc9a46a, [0, 0, 0], { center: true }); bag.userData.i = i; bags.push(bag); }
    chains.push({ cd, segs, bags });
  });
  const flipLbl = kit.label(scene, 'FLIP IT', [WS.x, 30, WS.z], 5); flipLbl.visible = false;
  const archLbl = kit.label(scene, 'SELF-SUPPORTING ARCHES', [WS.x, 26, WS.z], 3.6); archLbl.visible = false;

  // ---------------- interior: forest of columns + hyperboloid openings ----------------
  const inside = new THREE.Group(); scene.add(inside);
  const IH = 40, colMat = kit.mat(0xe6dccb), colRows = [-15, -6, 6, 15], colZs = [-10, 0, 10, 20, 30];
  const columns = [];
  colRows.forEach((x, a) => colZs.forEach((z, b) => columns.push(treeColumn(kit, inside, [x, z], IH, colMat, { seed: (a + b) * 0.3, trunkR: 0.95, spread: 5.2 }))));
  const shell = new THREE.Group(); inside.add(shell);
  const inWallMat = new THREE.MeshStandardMaterial({ map: stoneWallTexture('#b9a888'), roughness: 0.95 });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(texBoxGeo(1, IH, 62, 6, 8), inWallMat); m.position.set(s * 22.5, 0, 12); m.receiveShadow = m.castShadow = true; shell.add(m); }
  for (const z of [-19, 43]) { const m = new THREE.Mesh(texBoxGeo(46, IH, 1, 6, 8), inWallMat); m.position.z = z; m.castShadow = true; shell.add(m); }
  const ceil = kit.box(shell, [46, 1.2, 63], 0xcfc2a8, [0, IH, 12]);
  kit.box(shell, [45, 0.2, 61], 0xc9bba0, [0, 0.05, 12]);
  const holes = [];
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.0, depthWrite: false, fog: false });
  for (const x of [-10.5, 0, 10.5]) for (const z of [-5, 5, 15, 25, 35]) {
    const g = new THREE.Group(); g.position.set(x, IH - 0.65, z); shell.add(g);
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.6, 3.2, 14, 1, true), kit.mat(0xf3ead6, { roughness: 0.6 })); fun.material.side = THREE.DoubleSide; fun.position.y = -1.6; g.add(fun);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8 })); disc.rotation.x = Math.PI / 2; disc.position.y = 0.0; g.add(disc);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 4.2, IH - 1, 14, 1, true), beamMat); beam.position.y = -(IH - 1) / 2; g.add(beam);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 18), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.y = -(IH - 0.65) + 0.2; g.add(pool);
    holes.push(g);
  }
  const inPeople = kit.crowd(inside, 26, [-18, -14, 18, 38], 0.25, 12);
  const gloomB = kit.bubble(scene, 'So gloomy…', [0, 0, 0], 2.2); gloomB.visible = false;
  const lightLbl = kit.label(scene, 'DAYLIGHT FUNNELS', [0, 30, 12], 3.4, { color: '#ffe9a6' }); lightLbl.visible = false;

  // ---------------- the real temple ----------------
  const temple = new THREE.Group(); scene.add(temple);
  const mk = (geo, mtl, [x, y, z]) => { const m = new THREE.Mesh(geo, mtl); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; temple.add(m); return m; };
  const nave = mk(texBoxGeo(44, 44, 30, 6, 8), stoneMat, [0, 0, 28]);
  const transN = mk(texBoxGeo(32, 44, 30, 6, 8), stoneMat, [16, 0, 0]);
  const transP = mk(texBoxGeo(32, 44, 30, 6, 8), stoneMat, [-16, 0, 0]);
  const crossing = mk(texBoxGeo(44, 46, 30, 6, 8), stoneMat, [0, 0, 0]);
  const apseGeo = new THREE.CylinderGeometry(21, 21, 40, 14, 1, false, Math.PI / 2, Math.PI); apseGeo.translate(0, 20, 0);
  const apse = mk(apseGeo, stoneMat, [0, 0, -15]);
  // roof ridges + pinnacles
  const ridgeShape = new THREE.Shape(); ridgeShape.moveTo(-22, 0); ridgeShape.lineTo(22, 0); ridgeShape.lineTo(0, 14); ridgeShape.lineTo(-22, 0);
  const naveRoof = new THREE.Mesh(new THREE.ExtrudeGeometry(ridgeShape, { depth: 30, bevelEnabled: false }), roofMat); naveRoof.position.set(0, 44, 13); naveRoof.castShadow = true; temple.add(naveRoof);
  const tRoofShape = new THREE.Shape(); tRoofShape.moveTo(-15, 0); tRoofShape.lineTo(15, 0); tRoofShape.lineTo(0, 11); tRoofShape.lineTo(-15, 0);
  const tRoof = new THREE.Mesh(new THREE.ExtrudeGeometry(tRoofShape, { depth: 64, bevelEnabled: false }), roofMat); tRoof.rotation.y = Math.PI / 2; tRoof.position.set(-32, 44, 0); tRoof.castShadow = true; temple.add(tRoof);
  const pins = [];
  for (let z = 15; z <= 42; z += 4.5) for (const s of [-1, 1]) pins.push({ p: [s * 22, 47, z], s: [1.2, 6, 1.2] });
  for (let x = -30; x <= 30; x += 5) for (const s of [-1, 1]) if (Math.abs(x) > 22) pins.push({ p: [x, 47, s * 15], s: [1.2, 6, 1.2] });
  const pinMesh = instBoxes(temple, kit.mat(0xe2c27a), pins, false, new THREE.ConeGeometry(1, 1, 6));
  const bodyParts = [nave, transN, transP, crossing, apse, naveRoof, tRoof, pinMesh];
  // 18 towers
  const towers = [];
  const addTower = (x, z, h, r, kind, fin) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); temple.add(g);
    const m = new THREE.Mesh(spindleGeo(h, r, 12), towerMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const f = new THREE.Group(); f.position.y = h - 1; g.add(f); fin(f);
    towers.push({ g, f, h, r, kind, x, z }); return towers[towers.length - 1];
  };
  const apostleFin = f => finial(kit, f, 1.0);
  for (const [z, h] of [[-15, 98], [-5, 107], [5, 107], [15, 98]]) addTower(34, z, h, 4.6, 'nativity', apostleFin);
  for (const [z, h] of [[-15, 98], [-5, 107], [5, 107], [15, 98]]) addTower(-34, z, h, 4.6, 'passion', f => finial(kit, f, 1.0, [0xf0f0f0, 0xd8352a, 0xf2c14e]));
  for (const [x, h] of [[-19, 100], [-7.5, 112], [7.5, 112], [19, 100]]) addTower(x, 45, h, 4.8, 'glory', f => finial(kit, f, 1.0, [0xf2c14e, 0xffffff, 0xd8352a]));
  for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) addTower(x, z, 128, 6.2, 'evangelist', f => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 0), kit.mat(0xf6f2ea)); b.position.y = 3; f.add(b); });
  const mary = addTower(0, -24, 133, 6.6, 'mary', f => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), kit.mat(0xfffbe8, { emissive: 0xfff2c2, emissiveIntensity: 0.6 })); s.position.y = 5; f.add(s); });
  const jesus = addTower(0, 0, 152, 9.5, 'jesus', f => {
    const cm = kit.mat(0xf6f7fa, { roughness: 0.35, metalness: 0.2 }), gm = kit.mat(0x9fc6e6, { roughness: 0.2, emissive: 0x6fa8d8, emissiveIntensity: 0.35 });
    kit.box(f, [2.6, 21.5, 2.6], 0, [0, 0, 0], { material: cm });
    kit.box(f, [12, 2.6, 2.6], 0, [0, 14, 0], { material: gm }); kit.box(f, [2.6, 2.6, 12], 0, [0, 14, 0], { material: gm });
  });
  const TOP = 172.5;            // jesus tower: spindle top at 151 + 21.5 cross
  const glory = towers.filter(t => t.kind === 'glory'), nat = towers.filter(t => t.kind === 'nativity');
  // construction drum of tensioned stone panels (Jesus tower, before completion)
  const drum = new THREE.Group(); scene.add(drum);
  const RING = 14, RR = 8.9, PH = 4, BASE = 46, NR = 11;
  const panelMat = kit.mat(0xf0e0bd, { unique: true, transparent: true });
  const panelGeo = new THREE.BoxGeometry(3.85, PH - 0.15, 1.1);
  const slot = (ring, k) => { const a = (k + (ring % 2) * 0.5) * Math.PI * 2 / RING; return { a, p: V3(Math.cos(a) * RR, BASE + ring * PH + PH / 2, Math.sin(a) * RR), ry: -a - Math.PI / 2 }; };
  const panels = [];
  for (let ring = 0; ring <= NR; ring++) for (let k = 0; k < RING; k++) {
    const m = new THREE.Mesh(panelGeo, panelMat); const s = slot(ring, k); m.position.copy(s.p); m.rotation.y = s.ry; m.castShadow = true; drum.add(m); panels.push({ m, ring, k });
  }
  const cableMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
  const cables = []; for (let k = 0; k < RING; k++) { const a = k * Math.PI * 2 / RING; cables.push(kit.rod(drum, [Math.cos(a) * RR, BASE, Math.sin(a) * RR], [Math.cos(a) * RR, BASE + (NR + 1) * PH + 3, Math.sin(a) * RR], 0.22, 0, { material: cableMat })); }
  const liftPanel = new THREE.Mesh(panelGeo, kit.mat(0xe7d3ab)); liftPanel.castShadow = true; scene.add(liftPanel);
  const legoLbl = kit.label(scene, 'STONE + STEEL', [0, BASE + (NR + 1) * PH + 10, 0], 5); legoLbl.visible = false;
  const halfLbl = kit.label(scene, '½ THE WEIGHT', [0, BASE + (NR + 1) * PH + 21, 0], 5, { color: '#ffd84a' }); halfLbl.visible = false;
  const mason = kit.person(scene, [0, 0, 0], 1.2); mason.visible = false;
  const shoo = kit.bubble(scene, 'Shoo!', [0, 0, 0], 2.4); shoo.visible = false;
  const gusB = kit.bubble(scene, 'Nope.', [0, 0, 0], 2.0); gusB.visible = false;

  // ---------------- 1926: donations, tram; 1936: workshop fire ----------------
  const jar = new THREE.Group(); jar.position.set(8, 0, 50); scene.add(jar);
  kit.box(jar, [3.4, 1.2, 3.4], 0x6b4a33, [0, 0, 0]);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 4, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide })); glass.position.y = 3.2; jar.add(glass);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1, 16), kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.4 })); fill.position.y = 1.2; jar.add(fill);
  const coins = []; for (let n = 0; n < 18; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 12), kit.mat(0xf2c14e, { metalness: 0.5, roughness: 0.4 })); c.rotation.x = Math.PI / 2; jar.add(c); coins.push(c); }
  const donors = []; for (let n = 0; n < 6; n++) donors.push(kit.person(scene, [0, 0.3, 0]));
  const donLbl = kit.label(scene, 'DONATIONS', [8, 7.0, 50], 1.1); donLbl.visible = false;
  const tram = vintageTram(kit, scene); tram.visible = false;
  const yr26 = kit.label(scene, '1926', [0, 0, 0], 4.5, { color: '#ffd84a', depthTest: false }); yr26.visible = false;
  // workshop shed on site
  const SH = { x: 42, z: -46 };
  const shed = new THREE.Group(); shed.position.set(SH.x, 0, SH.z); scene.add(shed);
  kit.box(shed, [22, 0.3, 14], 0x9c8f7c, [0, 0, 0]);
  kit.box(shed, [22, 9, 0.6], 0xb79f80, [0, 0, -7]); kit.box(shed, [0.6, 9, 14], 0xb79f80, [-11, 0, 0]);
  kit.box(shed, [23, 0.6, 15], 0x7a5a44, [0, 9, 0]);
  for (const x of [-6, 2]) kit.box(shed, [6, 1.1, 3], 0x8a6a4a, [x, 0, -2]);
  const plaster = [], frags = [], rF = rng(41);
  for (const [x, z] of [[-7.5, -2], [-4.5, -2], [0.5, -2], [3.5, -2]]) {
    const g = new THREE.Group(); g.position.set(x, 1.1, z); shed.add(g);
    const m = new THREE.Mesh(spindleGeo(4.2, 0.6, 8), kit.mat(0xf8f6f0)); m.castShadow = true; g.add(m);
    kit.box(g, [1.6, 1.2, 1.2], 0xf8f6f0, [0.4, 0, 0.6]);
    plaster.push(g);
    for (let n = 0; n < 12; n++) {
      const f = kit.box(shed, [0.35 + rF() * 0.3, 0.3 + rF() * 0.4, 0.3 + rF() * 0.3], 0xf8f6f0, [0, 0, 0], { center: true });
      const home = V3(x + (rF() - 0.5) * 1.2, 1.3 + rF() * 3.5, z + (rF() - 0.5) * 1.2);
      const vel = V3((rF() - 0.5) * 9, 5 + rF() * 6, (rF() - 0.2) * 9);
      f.visible = false; frags.push({ f, home, vel, spin: rF() * 10 });
    }
  }
  const flames = [], smoke = [];
  const flameMats = [new THREE.MeshBasicMaterial({ color: 0xff7a1f }), new THREE.MeshBasicMaterial({ color: 0xffc23a })];
  for (let n = 0; n < 14; n++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3, 6), flameMats[n % 2]); f.position.set(-9 + n * 1.35, 1.2, -4.5 + (n % 3) * 2.6); f.visible = false; shed.add(f); flames.push(f); }
  for (let n = 0; n < 10; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), kit.mat(0x5a5a5e, { unique: true, transparent: true, opacity: 0.6 })); s.visible = false; shed.add(s); smoke.push(s); }
  const glueWorkers = kit.crowd(shed, 4, [-8, 1, 4, 4], 0.3, 15);
  const yr36 = kit.label(scene, '1936', [SH.x, 15, SH.z], 4.5, { color: '#ffd84a', depthTest: false }); yr36.visible = false;

  // ---------------- finale overlays ----------------
  const cnt = liveLabel(scene, [0, 190, 0], 80, { maxChars: 3 }); cnt.visible = false;
  const hLbl = liveLabel(scene, [0, 0, 0], 32, { maxChars: 7, color: '#ffd84a' }); hLbl.visible = false;
  const lineMat = kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.5 });
  const hLine = kit.rod(scene, [0, TOP, 0], [HILL.x + 10, TOP, HILL.z], 0.9, 0, { material: lineMat }); hLine.visible = false;
  const mjLbl = kit.label(scene, 'MONTJUÏC', [HILL.x, HILL.h + 26, HILL.z], 18); mjLbl.visible = false;
  const tLbl = kit.label(scene, '172.5 m', [0, TOP + 12, 0], 9, { color: '#ffd84a' }); tLbl.visible = false;
  const title = kit.label(scene, 'SAGRADA FAMÍLIA', [0, 208, 0], 22); title.visible = false;
  const sub = kit.label(scene, 'Barcelona · Gaudí', [0, 163, 0], 11); sub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextB.visible = false;
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b, d) => { vis(o, t, a, b); if (o.visible) pop(o, t, a, d); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const setChain = (ch, sagK, flipK) => {
    const pts = catenaryPts(ch.cd.a, ch.cd.b, ch.cd.sag * sagK, 14);
    ch.segs.forEach((m, i) => setRod(m, pts[i], pts[i + 1]));
    ch.bags.forEach(b => { const p = pts[b.userData.i]; b.position.set(p.x, p.y - 0.9 * (1 - flipK) - 0.2, p.z); b.visible = flipK < 0.5; });
  };
  const tramX = t => lerp(-20, 60, prog(t, T0(12), D(12) + 0.3, ease.linear));
  const PSTAGE = V3(46, 0.2, -18);
  const craneXZ = [30, -30];
  const polar = p => ({ a: Math.atan2(p.z - craneXZ[1], p.x - craneXZ[0]), r: Math.hypot(p.x - craneXZ[0], p.z - craneXZ[1]) });
  // panel lift path: u 0..1 -> world position of panel centre
  const liftPos = (u, dst) => {
    const top = BASE + (NR + 1) * PH + 10;
    const A = polar(PSTAGE), B = polar(dst);
    let da = B.a - A.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    if (u < 0.4) { const k = ease.inOut(u / 0.4); return V3(PSTAGE.x, lerp(PSTAGE.y + 2, top, k), PSTAGE.z); }
    if (u < 0.8) { const k = ease.inOut((u - 0.4) / 0.4); const a = A.a + da * k, r = lerp(A.r, B.r, k); return V3(craneXZ[0] + Math.cos(a) * r, top, craneXZ[1] + Math.sin(a) * r); }
    const k = ease.inOut((u - 0.8) / 0.2); return V3(dst.x, lerp(top, dst.y, k), dst.z);
  };
  // lift schedule (ring NR = the ring being built)
  const lifts = [];
  { const n = 3, d = D(16) / n; for (let q = 0; q < n; q++) lifts.push({ t0: T0(16) + q * d, dur: d * 0.95, k: 10 + q }); }
  lifts.push({ t0: T0(17) - 0.1, dur: D(17) * 0.75, k: 13, gus: true });
  const builtAt = k => { const L = lifts.find(l => l.k === k); return L ? L.t0 + L.dur : -1; };

  // ---------------- timeline ----------------
  on(t => {
    // sun follows the action; golden hour at the end
    const fx = t >= T0(4) && t < T0(7) ? WS.x : 0, fz = t >= T0(4) && t < T0(7) ? WS.z : 0;
    focusSun(t >= T0(19) && t < T0(20) ? -300 : fx, fz);
    const gk = prog(t, T0(20) - 0.3, 1.6); setGolden(gk);
    const gloom = t >= T0(8) && t < T0(10) ? 1 : t >= T0(10) && t < T0(11) ? 1 - prog(t, T0(10) + 0.3, 1.2) : 0;
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.62 * gloom);
    sun.intensity = 2.6 * (1 - 0.5 * gloom);
    if (t >= T0(19) && t < T0(20)) { scene.fog.near = 500; scene.fog.far = 2400; } else if (t >= T0(20)) { scene.fog.near = 360; scene.fog.far = 1400; } else { scene.fog.near = 260; scene.fog.far = 900; }

    // S0 crypt + crane + label; S0-S1 workers
    const era0 = t < T0(1) + 0.2;
    crypt.visible = t < T0(15);
    siteWorkers.forEach((p, n) => { p.visible = t < T0(1); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.15; });
    showPop(youLbl, t, 1.9, T0(1));

    // Gothic church S1-S7
    const gothOn = t >= T0(1) && t < T0(8);
    goth.visible = gothOn;
    if (gothOn) {
      const rise = prog(t, T0(1) + 0.15, 2.0, ease.out);
      goth.scale.y = Math.max(0.001, rise);
      // S3: walls bow outward, then buttresses pop in and straighten them
      const bow = t >= T0(3) && t < T0(4) ? Math.sin(clamp((t - T0(3)) / 1.6) * Math.PI / 2) * (1 - prog(t, T0(3) + 3.0, 1.0)) : 0;
      gWalls.forEach(w => (w.rotation.z = -w.userData.s * 0.11 * bow * (1 + 0.15 * Math.sin(t * 9))));
      const fade = prog(t, T0(7) + 0.3, 1.6);
      gothWallMat.opacity = 1 - 0.85 * fade; gothRoofMat.opacity = 1 - 0.95 * fade;
      gothWallMat.depthWrite = gothRoofMat.depthWrite = fade < 0.4;
      gRoof.visible = spCone.visible = fade < 0.95;
      butts.forEach((b, n) => {
        const ta = T0(3) + 2.2 + (n % 6) * 0.12;
        b.visible = t >= ta; if (!b.visible) return;
        const k = prog(t, ta, 0.45, ease.back); b.scale.set(1, Math.max(0.01, k), 1);
        const fall = prog(t, T0(7) + 0.4 + (n % 6) * 0.15, 1.1, ease.in);
        b.rotation.z = b.userData.s * fall * 1.45; b.position.y = -fall * 2;
        b.visible = fall < 0.98;
      });
    }
    vis(pushL, t, T0(3) + 0.3, T0(3) + 2.6); vis(pushR, t, T0(3) + 0.3, T0(3) + 2.6);
    if (pushL.visible) { pop(pushL, t, T0(3) + 0.3); pop(pushR, t, T0(3) + 0.3); }
    showPop(crutchLbl, t, (at(3, /crutch/i) ?? T0(3) + 4) - 0.1, T0(4));

    // chain model S4-S6
    const wsOn = t >= T0(4) - 0.05 && t < T0(7);
    ws.visible = wsOn;
    if (wsOn) {
      const sag = prog(t, T0(5) + 0.2, 1.6, ease.out) + 0.012 * Math.sin(t * 3) * (t > T0(5) + 1.8);
      const flip = prog(t, T0(6) + 0.15, 1.8, ease.inOut);
      chains.forEach((ch, i) => setChain(ch, Math.max(0.02, sag), flip));
      model.rotation.x = Math.PI * flip; model.position.y = lerp(16, 0.7, flip);
      chainMat.color.setHex(flip > 0.6 ? 0xd9c39b : 0x4a4d52);
      chains.forEach(ch => ch.segs.forEach(m => m.scale.set(1 + 2.4 * clamp((flip - 0.6) / 0.4), m.scale.y, 1 + 2.4 * clamp((flip - 0.6) / 0.4))));
      posts.forEach(p => (p.visible = flip < 0.05));
    }
    showPop(flipLbl, t, T0(6) + 0.1, T0(6) + 1.9);
    showPop(archLbl, t, T0(6) + 2.0, T0(7));

    // interior forest S7-S10
    const inOn = t >= T0(7) && t < T0(11);
    inside.visible = inOn; shell.visible = t >= T0(8);
    columns.forEach((c, n) => c.userData.grow(t < T0(7) ? 0 : prog(t, T0(7) + 0.8 + (n % 5) * 0.12 + Math.floor(n / 5) * 0.1, 2.2, ease.out)));
    const open = t >= T0(10) ? prog(t, T0(10) + 0.25, 1.4, ease.out) : 0;
    holes.forEach((h, n) => { const k = prog(t, T0(10) + 0.2 + n * 0.09, 0.5, ease.back); h.children[1].visible = k > 0.02; h.children[1].scale.setScalar(Math.max(0.01, k)); h.children[0].scale.set(1, Math.max(0.01, 0.3 + 0.7 * k), 1); h.children[2].visible = h.children[3].visible = k > 0.05; });
    beamMat.opacity = 0.16 * open * (0.85 + 0.15 * Math.sin(t * 3)); poolMat.opacity = 0.55 * open;
    inPeople.forEach((p, n) => { p.position.z = -14 + (((n * 7.3 + t * (0.9 + (n % 3) * 0.3)) % 52) + 52) % 52; });
    gloomB.position.set(inPeople[3].position.x, 2.4, inPeople[3].position.z);
    showPop(gloomB, t, T0(8) + 0.4, T0(10));
    showPop(lightLbl, t, T0(10) + 1.3, T0(11));

    // temple states
    const era = t < T0(11) ? 0 : t < T0(15) ? 1 : t < T0(18) ? 2 : 3;
    temple.visible = era > 0;
    if (era === 1) {
      const grow = prog(t, T0(11), D(11) + D(12), ease.linear);
      const sc = { nave: 0.12, transN: 0.75, transP: 0.1, crossing: 0.15, apse: 0.6 };
      nave.scale.y = sc.nave; transN.scale.y = sc.transN; transP.scale.y = sc.transP; crossing.scale.y = sc.crossing; apse.scale.y = sc.apse;
      naveRoof.visible = tRoof.visible = pinMesh.visible = false;
      towers.forEach(tw => { tw.g.visible = tw.kind === 'nativity'; tw.f.visible = false; });
      nat.forEach((tw, n) => (tw.g.scale.y = [0.42, 0.62, 0.55, 0.35][n] + (n === 1 ? 0.12 * grow : 0.04 * grow)));
    } else if (era >= 2) {
      [nave, transN, transP, crossing, apse].forEach(m => (m.scale.y = 1));
      naveRoof.visible = tRoof.visible = pinMesh.visible = true;
      towers.forEach((tw, n) => {
        tw.g.visible = true; tw.f.visible = true; tw.g.scale.y = 1;
        if (era === 2) { if (tw.kind === 'glory') tw.g.visible = false; if (tw === jesus) tw.g.visible = false; if (tw.kind === 'evangelist') { tw.g.scale.y = 0.62; tw.f.visible = false; } }
        if (era === 3) {
          const order = towers.indexOf(tw), ta = T0(18) + 0.25 + order * 0.16;
          if (tw === jesus) {
            const k = prog(t, at(18, /^172|hundred/i) ?? T0(18) + 3.2, 1.8, ease.out); tw.g.visible = true;
            tw.g.scale.y = Math.max(0.01, lerp(0.42, 1, k)); tw.f.visible = k > 0.85;
          } else { const k = t < ta ? 0 : prog(t, ta, 0.5, ease.back); tw.g.visible = k > 0.01; tw.g.scale.y = Math.max(0.01, k); tw.f.visible = k > 0.6; }
        }
      });
    }
    // crane: S0-S1, S11-S12 (crawling, frozen at the tram), S15-S17 (panels)
    cr.group.visible = (t < T0(1)) || (t >= T0(11) && t < T0(13)) || (t >= T0(15) && t < T0(18));
    if (t < T0(1)) cr.aim(10 + Math.sin(t * 0.6) * 6, 8, -10);
    else if (t < T0(13)) { const tt = Math.min(t, T0(12) + 0.6); cr.aim(33 + Math.sin(tt * 0.35) * 3, 40 + Math.sin(tt * 0.5) * 4, -5 + tt * 0.02); }

    // donations S11
    jar.visible = t >= T0(11) - 0.05 && t < T0(12);
    donors.forEach((p, n) => { p.visible = jar.visible; p.position.set(8 - 3.0 - n * 1.5, 0.3, 50 - 0.5 + (n % 2) * 1.4); });
    coins.forEach((c, n) => {
      const td = T0(11) + 0.2 + n * 0.22; const k = prog(t, td, 0.5, ease.in);
      c.visible = t >= td; c.position.set(Math.sin(n * 2.1) * 0.6, lerp(6.5, 1.3 + 0.12 * n * 0.18 + 0.6, k), Math.cos(n * 2.1) * 0.6);
      c.rotation.z = t * 6 + n;
    });
    const fl = 0.3 + 1.6 * prog(t, T0(11), D(11), ease.linear); fill.scale.y = fl; fill.position.y = 1.2 + fl / 2;
    showPop(donLbl, t, T0(11) + 0.3, T0(12));
    // tram S12
    tram.visible = t >= T0(12) - 0.05 && t < T0(13);
    tram.position.set(tramX(t), 0, 64);
    yr26.position.set(tram.position.x, 9, 64); showPop(yr26, t, T0(12) + 0.5, T0(13));
    // fire S13, rebuild S14
    shed.visible = t >= T0(13) - 0.05 && t < T0(15);
    const fireOn = t >= T0(13) + 0.4 && t < T0(14);
    flames.forEach((f, n) => { f.visible = fireOn; const s = prog(t, T0(13) + 0.4 + n * 0.05, 0.5, ease.out) * (0.75 + 0.35 * Math.sin(t * 17 + n * 2.3)); f.scale.set(1, Math.max(0.01, s * (1 + 0.6 * Math.sin(t * 11 + n))), 1); });
    smoke.forEach((s, n) => { s.visible = fireOn; const u = ((t * 0.6 + n / 10) % 1); s.position.set(-8 + n * 1.7, 2 + u * 14, -2 + Math.sin(n) * 2); s.scale.setScalar(0.6 + u * 1.6); s.material.opacity = 0.6 * (1 - u); });
    const tb = at(13, /smash/i) ?? T0(13) + 1.6, tr = T0(14) + 0.4;
    plaster.forEach(g => (g.visible = t < tb || t >= tr + 1.6));
    frags.forEach(fr => {
      fr.f.visible = t >= tb && t < tr + 1.6 && shed.visible;
      if (!fr.f.visible) return;
      let p;
      if (t < tr) { const d = Math.min(t - tb, 1.4); p = fr.home.clone().addScaledVector(fr.vel, d); p.y = Math.max(0.4, fr.home.y + fr.vel.y * d - 9 * d * d); }
      else { const out = fr.home.clone().addScaledVector(fr.vel, 1.4); out.y = 0.4; const k = prog(t, tr, 1.5, ease.inOut); p = out.lerp(fr.home, k); p.y += Math.sin(k * Math.PI) * 3; }
      fr.f.position.copy(p); fr.f.rotation.set(t * fr.spin * (t < tr + 1.5 ? 1 : 0), fr.spin, 0);
    });
    glueWorkers.forEach((p, n) => { p.visible = t >= T0(14); p.position.y = 0.3 + Math.abs(Math.sin(t * 7 + n)) * 0.2; });
    showPop(yr36, t, T0(13) + 0.3, T0(14));

    // tower construction S15-S17
    drum.visible = t >= T0(15) && t < T0(18) + 0.2;
    panels.forEach(pn => { pn.m.visible = pn.ring < NR || pn.k < 10 || (builtAt(pn.k) > 0 && t >= builtAt(pn.k)); });
    const xr = t >= T0(16) && t < T0(17) ? prog(t, T0(16) + 0.2, 0.5) * (1 - prog(t, T0(16) + D(16) * 0.75, 0.6)) : 0;
    panelMat.opacity = 1 - 0.55 * xr; panelMat.depthWrite = xr < 0.4;
    cableMat.emissiveIntensity = 0.3 + 1.2 * xr;
    cables.forEach(c => (c.visible = drum.visible));
    let lp = null, gusRide = false;
    if (t >= T0(15) && t < T0(18)) {
      const L = lifts.find(l => t >= l.t0 && t < l.t0 + l.dur) || null;
      if (L) { const s = slot(NR, L.k); lp = liftPos(prog(t, L.t0, L.dur, ease.linear), s.p); liftPanel.rotation.y = lerp(0, s.ry, clamp((t - L.t0) / L.dur * 1.5)); gusRide = !!L.gus; }
      else { const nextL = lifts.find(l => l.t0 > t); lp = nextL ? PSTAGE.clone().setY(PSTAGE.y + PH / 2) : null; liftPanel.rotation.y = 0; }
    }
    liftPanel.visible = !!lp; if (lp) { liftPanel.position.copy(lp); cr.aim(lp.x, lp.y + PH / 2 + 0.4, lp.z); }
    else if (t >= T0(15) && t < T0(18)) { cr.aim(10, BASE + (NR + 1) * PH + 6, 8); }
    showPop(legoLbl, t, (at(16, /lego/i) ?? T0(16) + 3) - 0.6, T0(17));
    showPop(halfLbl, t, (at(16, /half/i) ?? T0(16) + 4) - 0.1, T0(17));
    const gSlot = slot(NR, 13), gTop = BASE + (NR + 1) * PH;
    mason.visible = t >= T0(17) && t < T0(18); mason.position.set(gSlot.p.x * 0.55, gTop, gSlot.p.z * 0.55);
    shoo.position.set(mason.position.x, gTop + 2.6, mason.position.z); showPop(shoo, t, T0(17) + D(17) * 0.72, T0(18));
    gusB.position.set(gSlot.p.x, gTop + 7.6, gSlot.p.z); showPop(gusB, t, T0(17) + D(17) * 0.9, T0(18));

    // finale
    const n18 = towers.filter((tw, n) => tw !== jesus && t >= T0(18) + 0.25 + n * 0.16).length + (t >= (at(18, /^172|hundred/i) ?? T0(18) + 3.2) ? 1 : 0);
    cnt.userData.set(String(Math.max(1, Math.min(18, n18)))); showPop(cnt, t, T0(18) + 0.25, (at(18, /^172|hundred/i) ?? T0(18) + 3.2));
    const jk = prog(t, at(18, /^172|hundred/i) ?? T0(18) + 3.2, 1.8, ease.out);
    hLbl.position.set(0, lerp(0.42, 1, jk) * 152 + 24, 0); hLbl.userData.set(`${(172.5 * (0.42 + 0.58 * jk)).toFixed(jk >= 1 ? 1 : 0)} m`);
    showPop(hLbl, t, (at(18, /^172|hundred/i) ?? T0(18) + 3.2), T0(19));
    hLine.visible = t >= T0(19) && t < T0(20); kit.growRod(hLine, hLine.visible ? prog(t, T0(19) + 0.3, D(19) * 0.75, ease.inOut) : 0);
    tLbl.visible = false; showPop(mjLbl, t, T0(19) + D(19) * 0.5, T0(20));
    showPop(title, t, T0(20) + 0.5, T0(20) + 2.8); showPop(sub, t, T0(20) + 1.0, T0(20) + 2.8);
    const crossTop = V3(0, TOP + 0.2, 0);
    nextB.position.set(0.6, TOP + 2.6, 0.6); showPop(nextB, t, T0(21) + 0.7, 1e9);

    // Gus: Gothic spire (S2), crane ride (S17), cross top (S21)
    let gOn = false;
    if (t >= T0(2) - 0.3 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.3, 1.0, ease.out);
      gus.position.set(SPIRE_TIP.x + lerp(28, 0.3, k), SPIRE_TIP.y + lerp(14, 0, k) - 0.4, SPIRE_TIP.z + lerp(20, 0, k)); gus.rotation.y = -2.3; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) - 0.1 && t < T0(18)) {
      gOn = true;
      if (gusRide && lp) { gus.position.set(lp.x, lp.y + PH / 2, lp.z); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.2; gus.userData.flap(t, false); }
      else { gus.position.set(gSlot.p.x, gTop, gSlot.p.z); gus.rotation.y = -1.2 + Math.sin(t * 3) * 0.3; gus.userData.flap(t, false); }
    } else if (t >= T0(21) - 0.2) {
      gOn = true; const k = prog(t, T0(21) - 0.2, 1.1, ease.out);
      gus.position.set(crossTop.x + lerp(-25, 0, k), crossTop.y + lerp(16, 0, k), crossTop.z + lerp(25, 0, k)); gus.rotation.y = -0.8 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
  });

  // labels always draw on top of geometry (coordinator rule)
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- framing checks ----------------
  scene.updateMatrixWorld(true);
  const occ = []; [goth].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  if (!kit.isClear(occ, [14, 84, 52], SPIRE_TIP.toArray(), 1)) console.error('spire shot blocked');
  const occT = []; temple.traverse(x => x.isMesh && occT.push(x)); drum.traverse(x => x.isMesh && occT.push(x));

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0: low fast fly down the Eixample street (x = ST) towards the site
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), z = lerp(420, 78, k), x = ST + lerp(1, -4, k), y = lerp(6, 17, k);
    const look = [lerp(ST, 12, ease.inOut(u)), lerp(6, 10, k), z - lerp(60, 80, k)];
    return { pos: [x, y, z], look };
  });
  dir.add({ t0: T0(1), orbit: { center: [0, 0, 5], radius: 128, radius2: 100, height: 40, height2: 58, a0: 0.85, a1: 0.15, lookY: 34 }, push: 0, drift: 0 });
  dir.add({ t0: T0(2) - 0.3, from: { pos: [16, 86, 58], look: SPIRE_TIP.toArray() }, to: { pos: [7, 81, 47], look: [0, 79, 35] }, push: 0.05 });
  dir.add({ t0: T0(3), from: { pos: [34, 36, 108], look: [0, 18, 4] }, to: { pos: [-24, 32, 98], look: [0, 18, 4] }, drift: 0.1, push: 0.1 });
  dir.add({ t0: T0(4), from: { pos: [WS.x - 22, 7, WS.z + 18], look: [WS.x, 11, WS.z] }, to: { pos: [WS.x + 16, 5, WS.z + 15], look: [WS.x, 11, WS.z] }, drift: 0.2, push: 0.08 });
  dir.add({ t0: T0(6), orbit: { center: [WS.x, 0, WS.z], radius: 40, radius2: 28, height: 20, height2: 14, a0: 0.9, a1: -0.4, lookY: 7 }, push: 0, drift: 0 });
  dir.add({ t0: T0(7), orbit: { center: [0, 0, 5], radius: 92, radius2: 64, height: 46, height2: 30, a0: -0.9, a1: -0.1, lookY: 18 }, push: 0, drift: 0 });
  dir.add({ t0: T0(8), from: { pos: [1, 3, 39], look: [0, 16, 0] }, to: { pos: [-1, 5, 24], look: [2, 30, -6] }, push: 0, drift: 0.12 });
  dir.add({ t0: T0(10), from: { pos: [-3, 3, 30], look: [2, 34, 14] }, to: { pos: [3, 9, 12], look: [-1, 40, 0] }, push: 0, drift: 0.3 });
  dir.add({ t0: T0(11), from: { pos: [18, 7.5, 60], look: [6, 3.5, 49] }, to: { pos: [13, 5.2, 56], look: [6, 3.8, 49] }, push: 0.06, drift: 0.35 });
  dir.follow(T0(12), (t, u) => { const x = tramX(t); return { pos: [x - 16 + u * 6, 4.5 + u * 2, 84 - u * 4], look: [x + 8, 9 + u * 4, 36] }; });
  dir.add({ t0: T0(13), from: { pos: [SH.x + 24, 9, SH.z + 20], look: [SH.x - 2, 3, SH.z - 2] }, to: { pos: [SH.x + 13, 5, SH.z + 11], look: [SH.x - 2, 2.5, SH.z - 2] }, drift: 0.3, push: 0.05 });
  dir.add({ t0: T0(15), orbit: { center: [0, BASE + (NR + 1) * PH, 0], radius: 30, radius2: 22, height: -7, height2: -3, a0: -0.4, a1: -1.9, lookY: 1 }, push: 0, drift: 0 });
  dir.follow(T0(17), (t, u) => {
    const L = lifts[lifts.length - 1]; const p = liftPos(prog(t, L.t0, L.dur, ease.linear), slot(NR, 13).p);
    const g = t < L.t0 + L.dur ? p.clone().setY(p.y + PH / 2) : V3(slot(NR, 13).p.x, BASE + (NR + 1) * PH, slot(NR, 13).p.z);
    const a = 0.4 + u * 1.1;
    return { pos: [g.x + Math.sin(a) * 9, g.y + 3.5, g.z + Math.cos(a) * 9], look: [g.x, g.y + 1, g.z] };
  });
  dir.add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 300, radius2: 250, height: 60, height2: 130, a0: 0.6, a1: -0.25, lookY: 95 }, push: 0, drift: 0 });
  dir.follow(T0(19), (t, u) => {
    const k = ease.cruise(u);
    const pos = [lerp(45, HILL.x + 42, k), lerp(176, 175, k), lerp(-1, HILL.z + 48, k) + Math.sin(k * Math.PI) * 45];
    const look = [HILL.x, 172, HILL.z];
    return { pos, look };
  });
  dir.follow(T0(20), (t, u) => {
    const k = ease.inOut(clamp(u * 1.05)), a = lerp(0.55, -0.6, k), r = lerp(230, 22, k), y = lerp(40, TOP + 6, k);
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, lerp(125, TOP - 1, k), 0] };
  });

  // punch-zooms on punchlines and numbers
  dir.punch([0.16, T0(2), T0(4), at(3, /crutch/i), T0(9), at(13, /^10|^ten/i), T0(15), at(16, /half/i), at(18, /^18|eighteen/i), at(18, /^172|hundred/i), T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(1) + 0.2, at(3, /crutch/i), T0(6) + 0.1, T0(10) + 0.3, T0(11) + 0.3, T0(12) + 0.5, T0(13) + 0.3, at(16, /half/i), T0(18) + 0.3, T0(20) + 0.5, T0(21) + 0.7]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  lifts.forEach(l => sfx.push({ t: l.t0 + l.dur - 0.05, type: 'thud' }));
  sfx.push({ t: T0(9), type: 'ding' }, { t: at(13, /smash/i) ?? T0(13) + 1.6, type: 'thud' }, { t: T0(14) + 1.8, type: 'ding' });

  console.error(`sagrada: ${blocks.length} city buildings, ${towers.length} towers, ${panels.length} panels`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

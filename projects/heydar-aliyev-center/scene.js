// Heydar Aliyev Center — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { X0, CLIFF_Z, LOW_Y, heightAt, shellPoint, shellGrid, surfaceGeo, panelGeo, spaceFrame, rodMesh, nodeMesh, countBelow, glassWall, liveLabel, truck, trophy, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (...a) => new THREE.Vector3(...a);
  scene.fog.near = 380; scene.fog.far = 1200;
  renderer.localClippingEnabled = true;
  const W_ = words || [];
  const at = (re, after = 0) => (W_.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: hilltop, cliff, lower city, Caspian ----------------
  const LAND = 0xdcd2bc, LOW = 0xcfc5ae;
  kit.water(scene, [4000, 4000], [0, LOW_Y - 0.7, 0]);
  kit.box(scene, [1000, 40, 520], LAND, [0, -40, CLIFF_Z - 260]);                 // hill plateau, top y = 0, edge at z = 40
  kit.box(scene, [1000, 6, 560], LOW, [0, LOW_Y - 6, CLIFF_Z + 280]);            // lower city level
  kit.plane(scene, [300, 170], 0xece8df, [0, 0.03, -25]);                        // plaza paving
  kit.plane(scene, [160, 130], P.grass, [-250, 0.04, -60]); kit.plane(scene, [160, 130], P.grass, [250, 0.04, -60]);
  // city below: blocks with a boulevard (x ~ 0) and a cross street (z ~ 175)
  const cityG = new THREE.Group(); cityG.position.y = LOW_Y; scene.add(cityG);
  const cg = kit.city(cityG, [-420, 190, 420, 560], { seed: 11, minH: 10, maxH: 46, cell: 24, fill: 0.8 });
  cg.children.slice().forEach(m => { if (Math.abs(m.position.x) < 26) cg.remove(m); });
  kit.city(cityG, [-420, 60, -150, 170], { seed: 12, minH: 8, maxH: 30, cell: 24, fill: 0.7 });
  kit.city(cityG, [150, 60, 420, 170], { seed: 13, minH: 8, maxH: 30, cell: 24, fill: 0.7 });
  kit.plane(scene, [18, 420], 0x5d6168, [0, LOW_Y + 0.05, 370]);               // boulevard
  kit.plane(scene, [840, 14], 0x5d6168, [0, LOW_Y + 0.05, 178]);               // cross street
  for (let z = 170; z < 560; z += 10) for (const s of [-1, 1]) kit.box(scene, [0.5, 0.15, 3], 0xffffff, [s * 0.1, LOW_Y + 0.06, z]).castShadow = false;
  const rTr = rng(4);
  for (let z = 192; z < 560; z += 9) for (const s of [-1, 1]) kit.tree(scene, [s * (12 + rTr() * 2), LOW_Y, z], 1.4 + rTr() * 0.5);
  for (let x = -400; x < 400; x += 11) if (Math.abs(x) > 16) kit.tree(scene, [x, LOW_Y, 188 + rTr() * 2], 1.3);
  const cars = [];
  for (let n = 0; n < 26; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], n % 2 ? Math.PI / 2 : -Math.PI / 2), x: n % 2 ? -4.5 : 4.5, ph: n * 23, v: n % 2 ? -22 : 19 });
  on(t => cars.forEach(c => { const z = 170 + (((c.ph * 5 + c.v * t) % 390) + 390) % 390; c.c.position.set(c.x, LOW_Y, z); }));
  const cross = [];
  for (let n = 0; n < 18; n++) cross.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % 7], n % 2 ? Math.PI : 0), z: n % 2 ? 174.5 : 181.5, ph: n * 51, v: n % 2 ? -17 : 20 });
  on(t => cross.forEach(c => { const x = -400 + (((c.ph * 3 + c.v * t) % 800) + 800) % 800; c.c.position.set(x, LOW_Y, c.z); }));
  const walkersLow = [];
  for (let n = 0; n < 40; n++) walkersLow.push({ p: kit.person(scene, [0, 0, 0], 1.1), x: (n % 2 ? -1 : 1) * (15 + (n % 3)), ph: n * 13, v: n % 3 ? 1.4 : -1.2 });
  on(t => walkersLow.forEach(w => { const z = 190 + (((w.ph + w.v * t) % 350) + 350) % 350; w.p.position.set(w.x, LOW_Y + Math.abs(Math.sin(t * 7 + w.ph)) * 0.1, z); }));
  // Soviet slab blocks on the hilltop around the site
  const slabs = [[-210, -150, 0], [-160, -210, 0.1], [-260, -40, 1.57], [210, -150, 0], [160, -215, -0.1], [270, -50, 1.57], [-60, -250, 0], [60, -255, 0], [-300, 20, 1.57], [300, 10, 1.57]];
  slabs.forEach(([x, z, r]) => {
    const gq = new THREE.Group(); gq.position.set(x, 0, z); gq.rotation.y = r; scene.add(gq);
    kit.box(gq, [60, 30, 14], 0xb9b4aa, [0, 0, 0]);
    for (let k = 1; k < 9; k++) kit.box(gq, [58, 1.1, 14.3], 0x6f7f8c, [0, k * 3.3, 0]);
  });
  kit.city(scene, [-420, -440, 420, -280], { seed: 14, minH: 12, maxH: 40, cell: 26, fill: 0.75 });
  for (let n = 0; n < 60; n++) { const a = rTr() * Math.PI * 2, r = 135 + rTr() * 30; kit.tree(scene, [Math.cos(a) * r * 1.1, 0, Math.min(30, -30 + Math.sin(a) * r * 0.6)], 1.6); }

  // ---------------- S0 labels ----------------
  const siteLbl = kit.label(scene, 'YOUR SITE', [0, 48, -5], 18); siteLbl.visible = false;
  const progLbls = [['AUDITORIUM', -55, '#ffd84a'], ['MUSEUM', 0, '#7fd3ff'], ['LIBRARY', 55, '#b6ff7a']].map(([s, x, c]) => { const l = kit.label(scene, s, [x, 26, 0], 13, { color: c }); l.visible = false; return l; });

  // ---------------- S1-S4: three Soviet-style boxes, cliff, trucks ----------------
  const boxDefs = [{ x: -55, z: -8, s: [56, 24, 44] }, { x: 5, z: 2, s: [40, 30, 36] }, { x: 62, z: 50, s: [40, 18, 36] }];
  const boxes = boxDefs.map(d => {
    const gq = new THREE.Group(); gq.position.set(d.x, 0, d.z); scene.add(gq);
    kit.box(gq, d.s, 0xa9a49a, [0, 0, 0]);
    for (let y = 3; y < d.s[1] - 1; y += 3.4) kit.box(gq, [d.s[0] + 0.3, 1.2, d.s[2] + 0.3], 0x5d6b78, [0, y, 0]);
    gq.visible = false; return gq;
  });
  const lblDig = kit.label(scene, 'DIG, DIG, DIG', [98, LOW_Y + 17, 92], 5.5); lblDig.visible = false;
  const pit = kit.box(scene, [44, 0.2, 30], 0x8a6a4a, [62, 0.02, 42]); pit.visible = false;
  const pile = new THREE.Mesh(new THREE.ConeGeometry(14, 10, 9), kit.mat(0x8a6a4a)); pile.position.set(128, LOW_Y + 5, 112); pile.castShadow = true; scene.add(pile); pile.visible = false;
  const trucks = []; for (let n = 0; n < 8; n++) trucks.push(truck(kit, scene, [0xf2b632, 0xe86a5c, 0xf2b632, 0x4f8fd6][n % 4]));
  const TA = V3(64, LOW_Y, 72), TB = V3(112, LOW_Y, 104);
  const crew = kit.crowd(scene, 8, [50, 64, 80, 80], LOW_Y, 9);

  // ---------------- S4+: terraces stepping down to the city ----------------
  const NT = 8, TD = 110 / NT, terr = [];
  for (let k = 0; k < NT; k++) {
    const top = -2 * (k + 1), z0 = CLIFF_Z + k * TD;
    const gq = new THREE.Group(); gq.position.set(0, LOW_Y, z0 + TD / 2); scene.add(gq);
    kit.box(gq, [300, top - LOW_Y, TD], 0xe9e3d6, [0, 0, 0]);
    for (const x of [-95, -30, 35, 100]) kit.box(gq, [34, 0.4, TD - 4], P.grass, [x, top - LOW_Y, 0]);
    gq.userData.h = top - LOW_Y; gq.visible = false; terr.push(gq);
  }
  const terrTrees = []; for (let k = 0; k < NT; k++) for (const x of [-95, -30, 35, 100]) terrTrees.push(kit.tree(scene, [x + (k % 2 ? 8 : -8), -2 * (k + 1), CLIFF_Z + k * TD + TD / 2], 1.4));
  terrTrees.forEach(o => (o.visible = false));
  const stairWalk = []; for (let n = 0; n < 40; n++) stairWalk.push({ p: kit.person(scene, [0, 0, 0], 1.15), x: -140 + ((n * 37) % 280), ph: (n * 0.173) % 1, v: 0.035 + (n % 4) * 0.008, dir: n % 3 ? 1 : -1 });

  // ---------------- the shell ----------------
  const grid = shellGrid(72, 30);
  const shellG = new THREE.Group(); scene.add(shellG);
  const clip = new THREE.Plane(V3(0, 0, -1), 1e5);
  const cm = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.side = THREE.DoubleSide; m.clippingPlanes = [clip]; return m; };
  const smoothMat = cm(0xf7f6f2, { roughness: 0.45, transparent: true });
  const smooth = new THREE.Mesh(surfaceGeo(grid, 0.32), smoothMat); smooth.castShadow = smooth.receiveShadow = true; shellG.add(smooth);
  const subMat = cm(0x8a8f96, { roughness: 0.8 });
  const sub = new THREE.Mesh(surfaceGeo(grid, 0.02), subMat); sub.castShadow = sub.receiveShadow = true; shellG.add(sub);
  const innerSkin = new THREE.Mesh(surfaceGeo(grid, -5.4), cm(0xfbfaf7, { roughness: 0.6 })); innerSkin.receiveShadow = true; shellG.add(innerSkin); innerSkin.visible = false;
  const panelMat = cm(0xffffff, { roughness: 0.45 }); panelMat.vertexColors = true;
  const LOWROWS = 3;
  const okP = (i, j) => heightAt(grid.P[i][j].x) > 0.8 || heightAt(grid.P[i + 1][j].x) > 0.8;
  const roof = panelGeo(grid, (i, j) => okP(i, j) && j >= LOWROWS, (i, j) => j * 1000 + Math.abs(i - 36) * 7 + (i % 3), 0.04);
  const low = panelGeo(grid, (i, j) => okP(i, j) && j < LOWROWS, (i, j) => i + j * 0.3, 0.04);
  const roofM = new THREE.Mesh(roof.geo, panelMat), lowM = new THREE.Mesh(low.geo, panelMat);
  [roofM, lowM].forEach(m => { m.castShadow = m.receiveShadow = true; shellG.add(m); });
  const nRoof = roof.list.length, nLow = low.list.length;
  const roofCol = roof.geo.attributes.color, lowCol = low.geo.attributes.color;
  const pr = rng(13000), hue = roof.list.map(() => new THREE.Color().setHSL(pr(), 0.55, 0.62));
  const WHITE = new THREE.Color(0xffffff), GREYC = new THREE.Color(0xc9c3b8), tmpC = new THREE.Color();
  const glassMat = cm(0x4f6f88, { roughness: 0.15, metalness: 0.3, emissive: 0x2a4f70, emissiveIntensity: 0 });
  const mullMat = cm(0xd8dde2);
  const gw = glassWall(shellG, kit, 72, glassMat, mullMat);
  // seam ribbons (follow the flow, along s)
  const seamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, clippingPlanes: [clip] });
  const seamPos = [], seamCol = [], seamS = [];
  for (let i = 4; i < grid.NX; i += 4) {
    if (heightAt(grid.P[i][0].x) < 3) continue;
    for (let j = 0; j < grid.NS; j++) {
      const a = grid.P[i][j].clone().addScaledVector(grid.N[i][j], 0.4), b = grid.P[i][j + 1].clone().addScaledVector(grid.N[i][j + 1], 0.4);
      const w = V3(0.75, 0, 0);
      const q = [a.clone().sub(w), a.clone().add(w), b.clone().add(w), b.clone().sub(w)];
      for (const k of [0, 1, 2, 0, 2, 3]) { seamPos.push(q[k].x, q[k].y, q[k].z); seamCol.push(1, 0.6, 0.2); seamS.push((k === 2 || k === 3 ? j + 1 : j) / grid.NS + i * 0.004); }
    }
  }
  const seamGeo = new THREE.BufferGeometry(); seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamPos, 3)); seamGeo.setAttribute('color', new THREE.Float32BufferAttribute(seamCol, 3));
  const seams = new THREE.Mesh(seamGeo, seamMat); seams.renderOrder = 2; shellG.add(seams); seams.visible = false;
  // plaza tiles that will lift (S5)
  const tileN = 26 * 10, tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(2.7, 0.25, 2.7), kit.mat(0xf4f1ea), tileN);
  tiles.receiveShadow = true; tiles.castShadow = true; scene.add(tiles);
  const tileXZ = []; for (let a = 0; a < 26; a++) for (let b = 0; b < 10; b++) tileXZ.push([-39 + a * 3, 30 + b * 3]);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), PV = V3(0, 0, 0), SC = V3(1, 1, 1), E = new THREE.Euler();

  // ---------------- S7 program blocks, S8 question marks ----------------
  const progBlocks = [[-44, -4, [40, 26, 34], 0xffd84a, 'AUDITORIUM'], [44, -4, [36, 16, 30], 0x7fd3ff, 'MUSEUM'], [0, 8, [30, 8, 28], 0xb6ff7a, 'LIBRARY']].map(([x, z, s, c, n]) => {
    const m = kit.box(scene, s, c, [x, 0.1, z], { unique: true, emissive: c, emissiveIntensity: 0.25 }); m.visible = false;
    const l = kit.label(scene, n, [x, s[1] + 18, z + 10], 6.5); l.visible = false; return { m, l };
  });
  const qms = [[-42, 66, -6], [46, 44, -6], [2, 28, 12]].map(p => { const l = kit.label(scene, '?', p, 10, { color: '#ffd84a' }); l.visible = false; return l; });

  // ---------------- S10-S12: concrete cores, space frame, columns ----------------
  const cores = [[-44, -8, 10, 34], [-14, -6, 8, 22], [20, -8, 8, 18], [46, -6, 10, 26]].map(([x, z, w, h]) => { const m = kit.box(scene, [w, h, w], 0xa7a299, [x, 0, z], { unique: true }); m.userData.h = h; m.visible = false; return m; });
  const SF = spaceFrame(36, 14);
  const frameMat = kit.mat(0x9aa4ad, { unique: true, metalness: 0.35, roughness: 0.5 }); frameMat.clippingPlanes = [clip];
  const nodeMat = kit.mat(0xe8402f, { unique: true }); nodeMat.clippingPlanes = [clip];
  const frame = rodMesh(scene, SF.members, 0.22, frameMat); frame.count = 0;
  const nodes = nodeMesh(scene, SF.nodes, 0.6, nodeMat); nodes.count = 0;
  const memY = SF.members.map(m => m.y), nodY = SF.nodes.map(n => n.y), frameMaxY = memY[memY.length - 1] + 1;
  const lblFrame = kit.label(scene, 'STEEL SPACE FRAME', [0, 70, -5], 8); lblFrame.visible = false;
  const lblCore = kit.label(scene, 'CONCRETE CORES', [0, 44, 10], 7); lblCore.visible = false;
  // close node for S11
  let nodeFocus = SF.nodes[0].p;
  { let best = -1e9; for (const n of SF.nodes) { const p = n.p, sc = -Math.abs(p.x + 20) - Math.abs(p.y - 30) * 0.6 + (p.z > 8 ? 6 : -20); if (sc > best) { best = sc; nodeFocus = p; } } }
  const lblCount = liveLabel(scene, [0, 0, 0], 3.2, { maxChars: 15 }); lblCount.visible = false;
  const cols = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 22, 10), kit.mat(0xb6b0a5)); c.position.set(-70 + a * 9, 11, -18 + b * 9); c.castShadow = true; scene.add(c); c.visible = false; cols.push(c); }
  const lblNoCol = kit.label(scene, 'NO COLUMNS', [-52, 13, -14], 3, { color: '#ffd84a' }); lblNoCol.visible = false;
  const hallPeople = kit.crowd(scene, 26, [-80, -24, -20, 10], 0.05, 21);

  // ---------------- S13-S16 labels, flying panels ----------------
  const lblPanels = liveLabel(scene, [0, 0, 0], 6, { maxChars: 14 }); lblPanels.visible = false;
  const lblUnique = kit.label(scene, 'EVERY ONE UNIQUE', [0, 0, 0], 3.4, { color: '#ffd84a' }); lblUnique.visible = false;
  const lblLow = kit.label(scene, '3,150 CONCRETE', [0, 0, 0], 2.4); lblLow.visible = false;
  const lblSeam = kit.label(scene, 'SEAMS FOLLOW THE FLOW', [0, 0, 0], 4.2, { color: '#ffd84a' }); lblSeam.visible = false;
  const flyN = 40, fly = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.25, 2.6), kit.mat(0xffffff), flyN); scene.add(fly); fly.visible = false;
  for (let n = 0; n < flyN; n++) fly.setColorAt(n, hue[(n * 37) % hue.length]);
  const crane = kit.crane(scene, [-112, 30], 78, 60); crane.group.visible = false;
  const plazaPeople = []; for (let n = 0; n < 50; n++) plazaPeople.push({ p: kit.person(scene, [0, 0, 0], 1.15), x0: -120 + (n * 47) % 240, z: 40 + (n * 13) % 14, v: (n % 2 ? 1 : -1) * (1 + (n % 3) * 0.4) });

  const backPeople = []; for (let n = 0; n < 24; n++) backPeople.push({ p: kit.person(scene, [0, 0, 0], 1.15), x0: -90 + (n * 41) % 180, z: -74 - (n % 4) * 2.5, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.4) });
  on(t => backPeople.forEach(w => { w.p.visible = t >= T0(4); const x = -100 + (((w.x0 + 100) + w.v * t * 1.5) % 200 + 200) % 200; w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.x0)) * 0.1, w.z); }));
  const topPeople = []; for (let n = 0; n < 30; n++) topPeople.push({ p: kit.person(scene, [0, 0, 0], 1.15), x0: -120 + (n * 37) % 240, z: 34 + (n % 5) * 4, v: (n % 2 ? 1 : -1) * (1.3 + (n % 3) * 0.3) });
  on(t => topPeople.forEach(w => { w.p.visible = t < T0(4); const x = -120 + (((w.x0 + 120) + w.v * t * 1.5) % 240 + 240) % 240; w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.x0)) * 0.1, w.z); }));

  // ---------------- S17 Gus ----------------
  const GX = -38;
  const gus = kit.pigeon(scene, 2.4); gus.visible = false; gus.rotation.order = 'YXZ';
  const gusBub1 = kit.bubble(scene, 'Flat spot?', [0, 0, 0], 2.6), gusBub2 = kit.bubble(scene, 'Wheee!', [0, 0, 0], 2.6), gusBub3 = kit.bubble(scene, 'Nope.', [0, 0, 0], 2.4);
  [gusBub1, gusBub2, gusBub3].forEach(b => (b.visible = false));
  const lblZero = kit.label(scene, '0 FLAT SPOTS', [0, 0, 0], 3.2, { color: '#ffd84a' }); lblZero.visible = false;
  const gusS = t => {                       // s along the shell for Gus, or <0 once on the plaza
    const a = T0(17) + 1.0, b = a + 1.3, c = b + 2.0;
    if (t < b) return 0.66;
    const k = clamp((t - b) / (c - b)); return 0.66 - 0.66 * k * k - 0.15 * Math.max(0, (t - c) / 1.2);
  };

  // ---------------- S18 interior: auditorium in oak ----------------
  const aud = new THREE.Group(); scene.add(aud); aud.visible = false;
  const oak = kit.mat(0xb98652, { roughness: 0.6 }), seatM = kit.mat(0xb33a3a);
  for (let r = 0; r < 11; r++) { kit.box(aud, [36, 0.6 + r * 0.7, 2.4], 0xa6743f, [-44, 0, -14 - r * 2.4 + 12], { material: oak }); kit.box(aud, [34, 0.9, 1.1], 0, [-44, 0.6 + r * 0.7, -14 - r * 2.4 + 12.4], { material: seatM }); }
  kit.box(aud, [30, 1.2, 8], 0, [-44, 0, 6], { material: oak });
  for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) { const m = kit.box(aud, [0.7, 18, 2.6], 0, [-44 + sx * 19, 0, -20 + k * 2.2], { material: oak }); m.rotation.y = (k % 2 ? 0.45 : -0.45); }
  for (let k = 0; k < 16; k++) { const m = kit.box(aud, [2.6, 20, 0.7], 0, [-62 + k * 2.4, 0, -22], { material: oak }); m.rotation.y = (k % 2 ? 0.45 : -0.45); }
  const audCrowd = []; for (let r = 0; r < 9; r++) for (let k = 0; k < 9; k++) { if ((r * 7 + k * 3) % 4 === 0) continue; audCrowd.push(kit.person(aud, [-58 + k * 3.4, 0.6 + r * 0.7 + 0.5, -14 - r * 2.4 + 12.4], 0.9)); }
  const lblOak = kit.label(scene, 'PLEATED OAK', [-44, 17, 0], 3, { color: '#ffd84a' }); lblOak.visible = false;
  const lblFlow = kit.label(scene, 'FLOOR FLOWS INTO WALL', [-20, 16, 0], 3); lblFlow.visible = false;
  const inside = kit.crowd(scene, 30, [-10, -20, 70, 6], 0.05, 33);

  // ---------------- S19-S21 finale ----------------
  const tro = trophy(kit, scene); tro.position.set(30, 0, 70); tro.scale.setScalar(1.6); tro.visible = false;
  const lblDOY = kit.label(scene, 'DESIGN OF THE YEAR', [30, 26, 70], 6, { color: '#ffd84a' }); lblDOY.visible = false;
  const title = kit.label(scene, 'HEYDAR ALIYEV CENTER', [0, 84, 0], 17); const sub2 = kit.label(scene, 'Baku · 2012', [0, 70, 0], 10);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6);
  [title, sub2, nextB].forEach(o => (o.visible = false));
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10 && o.material) o.material.depthTest = false; });
  const crest = shellPoint(-42, 0.72);
  [title, sub2].forEach(o => (o.userData.aspect = o.scale.x / o.scale.y));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wAud = at(/auditorium/i) ?? 1.0, wMus = at(/museum/i) ?? 1.8, wLib = at(/library/i) ?? 2.6;
  const w30 = at(/30/, T0(11)) ?? T0(11) + 2.2, w13 = at(/13/, T0(14)) ?? T0(14) + 1.0, w3150 = at(/3/, T0(15)) ?? T0(15) + 0.6;

  // ---------------- timeline ----------------
  on(t => {
    focusSun(t >= T0(2) && t < T0(4) ? 60 : 0, t >= T0(2) && t < T0(4) ? 60 : 0);
    setGolden(prog(t, T0(19) - 0.2, 1.6));
    clip.constant = t >= T0(18) && t < T0(19) ? 6 : 1e5;

    // S0 labels
    showPop(siteLbl, t, 0.5, T0(1));
    [wAud, wMus, wLib].forEach((w, n) => showPop(progLbls[n], t, w, T0(1) + 0.4));

    // S1-S4 boxes
    boxes.forEach((b, n) => {
      const a = T0(1) + 0.4 + n * 0.45, k = prog(t, a, 0.55, ease.in), sink = prog(t, T0(4) + 0.1, 1.1, ease.in);
      b.visible = t >= a && sink < 1;
      b.position.y = lerp(80, 0, k) - 40 * sink;
      if (t > a + 0.55 && t < a + 0.9) b.position.y += Math.sin((t - a - 0.55) * 40) * 0.4 * (1 - (t - a - 0.55) / 0.35);
    });
    // S3 digging
    const digOn = t >= T0(2) && t < T0(4) + 0.4;
    pit.visible = digOn; pile.visible = digOn;
    if (digOn) { const k = prog(t, T0(3), D(3) + 0.4, ease.out); pile.scale.set(0.4 + 0.8 * k, 0.4 + 1.0 * k, 0.4 + 0.8 * k); pile.position.y = LOW_Y + 5 * (0.4 + k); }
    trucks.forEach((tr, n) => {
      tr.visible = digOn; if (!digOn) return;
      const u = ((t - T0(2)) * 0.32 + n / 8) % 1, go = u < 0.5, k = ease.inOut(go ? u * 2 : 2 - u * 2);
      tr.position.copy(TA).lerp(TB, k).add(V3(go ? -2.5 : 2.5, 0, go ? 3.5 : -3.5)); tr.rotation.y = Math.atan2(-(TB.z - TA.z), TB.x - TA.x) + (go ? 0 : Math.PI);
      tr.userData.load.visible = go; tr.userData.bed.rotation.z = !go && u < 0.6 ? Math.sin((u - 0.5) * 10 * Math.PI) * 0.5 : 0;
    });
    crew.forEach((p, n) => { p.visible = digOn; p.position.x = 50 + ((n * 5 + t * 2) % 30); });
    showPop(lblDig, t, T0(3) + 1.2, T0(4));

    // S4 terraces rise
    terr.forEach((g, n) => { const a = T0(4) + 0.4 + n * 0.18, k = prog(t, a, 0.6, ease.back); g.visible = t >= a; g.scale.y = Math.max(0.001, k); });
    terrTrees.forEach((o, n) => { const a = T0(4) + 1.2 + (n % 8) * 0.1; o.visible = t >= a; if (o.visible) kit.popScale(o, prog(t, a, 0.4, ease.back)); });
    stairWalk.forEach(w => {
      w.p.visible = t >= T0(4) + 1.6;
      const u = ((w.ph + t * w.v) % 1 + 1) % 1, uu = w.dir > 0 ? u : 1 - u;
      const z = CLIFF_Z + uu * 110, k = Math.min(NT - 1, Math.floor((z - CLIFF_Z) / TD));
      w.p.position.set(w.x + Math.sin(u * 20) * 0.6, -2 * (k + 1) + Math.abs(Math.sin(t * 7 + w.ph * 20)) * 0.1, z);
    });

    // S5-S6 tiles jiggle then the shell rises out of the plaza
    const rise = prog(t, T0(6) + 0.1, 2.6, ease.inOut);
    shellG.visible = t >= T0(6);
    shellG.scale.y = Math.max(0.01, rise);
    tiles.visible = t >= T0(4) && rise < 0.35;
    if (tiles.visible) {
      tileXZ.forEach(([x, z], n) => {
        const j = t >= T0(5) ? Math.max(0, Math.sin(t * 14 + n * 1.7)) * 1.3 * prog(t, T0(5), 0.3) : 0;
        const lift = t >= T0(6) ? rise * 6 * Math.max(0, 1 - (z - 30) / 30) : 0;
        E.set(j * 0.3 * Math.sin(n), 0, j * 0.3 * Math.cos(n)); Q.setFromEuler(E);
        PV.set(x, 0.15 + j + lift, z); M4.compose(PV, Q, SC); tiles.setMatrixAt(n, M4);
      });
      tiles.instanceMatrix.needsUpdate = true;
    }

    // shell look by phase
    const ghost = t >= T0(9) && t < T0(19);
    const smoothOp = t < T0(7) ? 1 : t < T0(8) ? 1 - 0.65 * prog(t, T0(7), 0.4) : t < T0(9) ? 1 : t < T0(13) ? 1 - 0.88 * prog(t, T0(9) + 0.1, 0.6) : 0.12;
    smooth.visible = t < T0(16) + 1.0; smoothMat.opacity = t >= T0(13) ? 0.12 * (1 - prog(t, T0(14), 0.5)) : smoothOp; smoothMat.depthWrite = smoothMat.opacity > 0.9;
    if (t >= T0(14) + 0.5) smooth.visible = false;
    sub.visible = t >= T0(13); innerSkin.visible = t >= T0(17);
    // wobble S8
    if (t >= T0(8) && t < T0(9)) { const w = Math.sin((t - T0(8)) * 11) * 0.05 * (1 - prog(t, T1(8) - 0.5, 0.5)); shellG.scale.set(1 + w, Math.max(0.01, rise) * (1 - w), 1 + w * 0.5); }
    else shellG.scale.set(1, Math.max(0.01, rise), 1);
    // program blocks S7
    progBlocks.forEach((b, n) => { const a = T0(7) + 0.3 + n * 0.35; b.m.visible = t >= a && t < T0(8); b.l.visible = b.m.visible; if (b.m.visible) { kit.popScale(b.m, prog(t, a, 0.4, ease.back)); pop(b.l, t, a + 0.1); } });
    qms.forEach((q, n) => showPop(q, t, T0(8) + 0.5 + n * 0.3, T0(9) + 0.3));

    // S10 cores + frame
    cores.forEach((c, n) => { const a = T0(10) + 0.1 + n * 0.2, k = prog(t, a, 0.7, ease.out); c.visible = t >= a && t < T0(12); c.scale.y = Math.max(0.001, k); c.position.y = c.userData.h * k / 2; });
    const fk = t < T0(10) ? -1 : prog(t, T0(10) + 0.8, D(10) + 0.4, ease.linear);
    const fy = lerp(-1, frameMaxY, Math.max(0, fk));
    const frameOn = t >= T0(10) + 0.8 && t < T0(17);
    frame.visible = nodes.visible = frameOn;
    frame.count = frameOn ? countBelow(memY, fy) : 0; nodes.count = frameOn ? countBelow(nodY, fy) : 0;
    showPop(lblCore, t, T0(10) + 0.4, T0(10) + 2.0); showPop(lblFrame, t, T0(10) + 2.0, T0(11));
    // S11 counter
    vis(lblCount, t, T0(11) + 0.3, T0(12));
    if (lblCount.visible) { const k = prog(t, T0(11) + 0.3, Math.max(0.6, w30 - T0(11) - 0.1), ease.out); lblCount.userData.set(Math.round(29838 * k).toLocaleString('en-US') + ' MEMBERS'); pop(lblCount, t, T0(11) + 0.3); lblCount.position.copy(nodeFocus).add(V3(0, 4.2, 5)); }
    // S12 columns vanish, glass glows
    const colOn = t >= T0(12) && t < T0(13);
    cols.forEach((c, n) => { c.visible = colOn; const k = prog(t, T0(12) + 1.0 + n * 0.08, 0.6, ease.in); c.position.y = 11 - 23 * k; });
    showPop(lblNoCol, t, T0(12) + 2.4, T0(13));
    glassMat.emissiveIntensity = t >= T0(12) && t < T0(13) ? 0.8 * prog(t, T0(12) + 2.0, 0.8) * (0.7 + 0.3 * Math.sin(t * 6)) : 0;
    hallPeople.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(13); p.position.x = -80 + ((n * 7 + t * (1 + (n % 3) * 0.5)) % 60); });

    // S13-S16 panels
    const rk = t < T0(13) ? 0 : prog(t, T0(13) + 0.3, D(13) + D(14) - 0.5, ease.inOut);
    roofM.visible = t >= T0(13); roof.geo.setDrawRange(0, Math.floor(nRoof * rk) * 6);
    const lk = t < T0(15) ? 0 : prog(t, T0(15) + 0.2, D(15) - 0.6, ease.inOut);
    lowM.visible = t >= T0(15); low.geo.setDrawRange(0, Math.floor(nLow * lk) * 6);
    if (t >= T0(19)) { roof.geo.setDrawRange(0, Infinity); low.geo.setDrawRange(0, Infinity); }
    const whiten = prog(t, T0(16) + 0.3, 2.6);
    if (t >= T0(13)) {
      const cA = roofCol.array;
      for (let n = 0; n < nRoof; n++) { tmpC.copy(hue[n]).lerp(WHITE, whiten); for (let v = 0; v < 6; v++) { const o = (n * 6 + v) * 3; cA[o] = tmpC.r; cA[o + 1] = tmpC.g; cA[o + 2] = tmpC.b; } }
      roofCol.needsUpdate = true;
      const lA = lowCol.array; tmpC.copy(GREYC).lerp(WHITE, whiten * 0.8);
      for (let n = 0; n < nLow * 6; n++) { lA[n * 3] = tmpC.r; lA[n * 3 + 1] = tmpC.g; lA[n * 3 + 2] = tmpC.b; }
      lowCol.needsUpdate = true;
    }
    // counter label + flying panels
    const roofEdge = roof.list[Math.max(0, Math.min(nRoof - 1, Math.floor(nRoof * rk)))];
    const edgeP = grid.P[roofEdge.i][roofEdge.j];
    vis(lblPanels, t, T0(13) + 0.3, T0(15));
    if (lblPanels.visible) { lblPanels.userData.set(Math.round(13000 * clamp((t - T0(13) - 0.3) / Math.max(0.5, w13 + 0.6 - T0(13) - 0.3))).toLocaleString('en-US') + ' PANELS'); pop(lblPanels, t, T0(13) + 0.3); lblPanels.position.set(-30, 64, -34); }
    lblUnique.position.set(-32, 48, -38); showPop(lblUnique, t, T0(14) + 2.4, T0(15));
    fly.visible = t >= T0(13) && t < T0(15);
    if (fly.visible) {
      for (let n = 0; n < flyN; n++) {
        const u = ((t - T0(13)) * 0.9 + n / flyN) % 1, idx = Math.max(0, Math.min(nRoof - 1, Math.floor(nRoof * rk) + (n % 12) * 3));
        const L = roof.list[idx], tgt = grid.P[L.i][L.j];
        PV.set(lerp(-112, tgt.x, ease.inOut(u)), lerp(78, tgt.y + 1, u) + Math.sin(u * Math.PI) * 10, lerp(30, tgt.z, ease.inOut(u)));
        E.set(t * 2 + n, n, t + n * 0.5); Q.setFromEuler(E); M4.compose(PV, Q, SC.set(1, 1, 1)); fly.setMatrixAt(n, M4);
      }
      fly.instanceMatrix.needsUpdate = true;
    }
    crane.group.visible = t >= T0(13) && t < T0(16);
    if (crane.group.visible) crane.aim(edgeP.x, edgeP.y + 6 + Math.sin(t * 3) * 2, edgeP.z);
    lblLow.position.set(lerp(-30, 30, prog(t, T0(15), D(15), ease.linear)), 8, -70); showPop(lblLow, t, w3150, T0(16));
    // seams S16
    seams.visible = t >= T0(16) && t < T0(17);
    if (seams.visible) {
      const ph = (t - T0(16)) * 0.45, cA = seamGeo.attributes.color.array;
      for (let n = 0; n < seamS.length; n++) { const d = Math.abs(((seamS[n] - ph) % 0.5 + 0.5) % 0.5 - 0.25); const k = Math.max(0, 1 - d * 10); cA[n * 3] = 1; cA[n * 3 + 1] = 0.45 + 0.4 * k; cA[n * 3 + 2] = 0.1 + 0.5 * k; }
      seamGeo.attributes.color.needsUpdate = true;
      seamMat.opacity = 0.95 * prog(t, T0(16), 0.4) * (1 - prog(t, T1(16) - 0.4, 0.4));
    }
    lblSeam.position.set(-6, 38, 44); showPop(lblSeam, t, T0(16) + 1.6, T0(17));

    plazaPeople.forEach(w => { w.p.visible = t >= T0(4); const x = -130 + (((w.x0 + 130) + w.v * t * 1.5) % 260 + 260) % 260; w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.x0)) * 0.1, w.z); });

    // S17 Gus
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      const s = gusS(t), fly1 = prog(t, T0(17), 1.0, ease.out);
      let p, slope = 0;
      if (s >= 0) {
        p = shellPoint(GX, s); const p2 = shellPoint(GX, Math.max(0, s - 0.02));
        slope = Math.atan2(p.y - p2.y, Math.hypot(p2.z - p.z, 0.001));
        p.y *= 1; p.y += 0.25;
      } else { const f = shellPoint(GX, 0); p = V3(GX, 0.15, f.z + s * 40); }
      if (fly1 < 1) p = p.clone().add(V3(lerp(-16, 0, fly1), lerp(18, 0, fly1), lerp(-10, 0, fly1)));
      gus.position.copy(p);
      const tumble = s < 0 ? Math.min(1, -s * 4) : 0;
      gus.rotation.set(0, Math.PI / 2, -slope - tumble * Math.sin(t * 9) * 0.3);
      gus.userData.flap(t, fly1 < 0.98 || (s < 0.66 && s > 0.0));
    } else if (t >= T0(20) + 1.2) {
      gOn = true; const k = prog(t, T0(20) + 1.2, 1.6, ease.out);
      gus.position.copy(crest).add(V3(lerp(-30, 0, k), lerp(24, 0.3, k), lerp(20, 0, k)));
      gus.rotation.set(0, -Math.PI / 2 + (k > 0.98 ? Math.sin(t * 2) * 0.3 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const gp = gus.position;
    gusBub1.position.copy(gp).add(V3(0, 3.8, 0)); showPop(gusBub1, t, T0(17) + 1.0, T0(17) + 2.3);
    gusBub2.position.copy(gp).add(V3(0, 3.8, 0)); showPop(gusBub2, t, T0(17) + 2.4, T0(17) + 4.0);
    gusBub3.position.copy(gp).add(V3(0, 3.6, 0)); showPop(gusBub3, t, T0(17) + 4.1, T0(18));
    lblZero.position.copy(gp).add(V3(0, 8.5, 0)); showPop(lblZero, t, T0(17) + 1.7, T0(17) + 3.6);

    // S18 interior
    aud.visible = t >= T0(18) && t < T0(19);
    audCrowd.forEach((p, n) => (p.position.y = p.userData.y0 ?? (p.userData.y0 = p.position.y), p.position.y = p.userData.y0 + Math.abs(Math.sin(t * 6 + n)) * 0.12));
    inside.forEach((p, n) => { p.visible = aud.visible; p.position.x = -10 + ((n * 11 + t * (1.2 + (n % 3) * 0.4)) % 80); });
    showPop(lblFlow, t, T0(18) + 0.6, T0(18) + 2.4); showPop(lblOak, t, T0(18) + 2.4, T0(19));

    // S19-S21 finale
    tro.visible = t >= T0(19) && t < T0(20); if (tro.visible) { kit.popScale(tro, prog(t, T0(19) + 0.5, 0.6, ease.back)); tro.rotation.y = t * 1.5; }
    showPop(lblDOY, t, T0(19) + 1.2, T0(20));
    if (t >= T0(20)) {                       // title rides above the crest, sized to the camera distance so it stays in frame
      const u = clamp((t - T0(20)) / (timing.duration - T0(20))), d = lerp(V3(120, 30, 210).distanceTo(crest), 16, ease.inOut(u));
      title.userData.baseScale.set(title.userData.aspect * 0.08 * d, 0.08 * d, 1); sub2.userData.baseScale.set(sub2.userData.aspect * 0.05 * d, 0.05 * d, 1);
      title.position.copy(crest).add(V3(0, 0.17 * d, 0)); sub2.position.copy(crest).add(V3(0, 0.11 * d, 0));
    }
    showPop(title, t, T0(20) + 0.4, T0(21) + 0.2); showPop(sub2, t, T0(20) + 0.9, T0(21) + 0.2);
    nextB.position.copy(crest).add(V3(0.5, 4.2, 0)); showPop(nextB, t, T0(21) + 0.3, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.3 }));
  const nf = nodeFocus;
  const L = (x, s, off = 0) => { const p = shellPoint(x, s); return [p.x, p.y + off, p.z]; };
  dir.add({ t0: 0, from: { pos: [9, LOW_Y + 4, 330], look: [0, LOW_Y + 6, 200] }, to: { pos: [6, 16, 150], look: [0, 10, 0] }, ease: ease.linear, push: 0, drift: 0.15 })      // S0 boulevard -> site
    .add({ t0: T0(1), from: { pos: [-100, 6, 52], look: [-50, 14, 0] }, to: { pos: [40, 10, 88], look: [30, 12, 30] }, ease: ease.linear, push: 0, drift: 0.25 })                               // S1 boxes drop
    .add({ t0: T0(2), from: { pos: [22, 2, 104], look: [86, LOW_Y + 2, 80] }, to: { pos: [44, 0, 112], look: [104, LOW_Y + 2, 88] }, drift: 0.35 })                            // S2-S3 cliff, trucks
    .add({ t0: T0(4), orbit: { center: [0, -8, 110], radius: 75, radius2: 55, height: 16, height2: 12, a0: 0.9, a1: 0.1, lookY: 0 }, push: 0 })                                  // S4 terraces
    .add({ t0: T0(5), from: { pos: [34, 2.2, 64], look: [-4, 0.5, 38] }, to: { pos: [62, 40, 150], look: [0, 18, 0] }, ease: ease.cruise, push: 0, drift: 0.9 })                  // S5-S6 tiles -> wave rises
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 120, radius2: 100, height: 60, height2: 46, a0: -0.5, a1: 0.25, lookY: 12 }, push: 0 })                               // S7 x-ray
    .add({ t0: T0(8), from: { pos: [-110, 18, 90], look: [-20, 26, 0] }, to: { pos: [-80, 30, 70], look: [-10, 30, -4] }, drift: 0.4 })                                      // S8-S9 wobble, fade
    .add({ t0: T0(10), orbit: { center: [0, 0, -4], radius: 85, radius2: 62, height: 30, height2: 44, a0: 0.6, a1: -0.3, lookY: 16 }, push: 0 })                               // S10 cores + frame
    .add({ t0: T0(11), from: { pos: [nf.x + 14, nf.y + 3, nf.z + 16], look: [nf.x, nf.y, nf.z] }, to: { pos: [nf.x - 6, nf.y + 6, nf.z + 12], look: [nf.x - 3, nf.y + 1, nf.z] }, push: 0.1, drift: 0.3 }) // S11 nodes
    .add({ t0: T0(12), from: { pos: [-8, 4, 16], look: [-60, 10, -18] }, to: { pos: [-22, 6, 6], look: [-60, 12, -28] }, drift: 0.3 })                                        // S12 inside, columns vanish
    .add({ t0: T0(13), from: { pos: [40, 34, -110], look: [-30, 24, -20] }, to: { pos: [-20, 50, -84], look: [-40, 36, -6] }, ease: ease.inOut, push: 0.05, drift: 0.25 })       // S13-S14 panels fly in
    .add({ t0: T0(15), from: { pos: [-62, 3, -80], look: [-40, 3, -58] }, to: { pos: [30, 4.5, -80], look: [34, 3, -56] }, ease: ease.linear, push: 0, drift: 0.15 })               // S15 low concrete panels
    .add({ t0: T0(16), from: { pos: [40, 14, 90], look: [0, 30, 0] }, to: { pos: [-40, 26, 84], look: [-20, 36, 0] }, ease: ease.linear, push: 0.05, drift: 0.2 });            // S16 seams
  dir.follow(T0(17), (t, u) => { const g = gus.position, a = Math.PI + 0.9 - u * 0.7, r = 13 - u * 3;                                                                                    // S17 follow Gus
    return { pos: [g.x + Math.sin(a) * r, Math.max(g.y + 4, 2.5), g.z + Math.cos(a) * r], look: [g.x, g.y + 1.2, g.z] }; });
  dir.add({ t0: T0(18), from: { pos: [-4, 10, 44], look: [-40, 7, -4] }, to: { pos: [-32, 6, 24], look: [-48, 7, -12] }, ease: ease.inOut, push: 0.05, drift: 0.25 })    // S18 interior cutaway
    .add({ t0: T0(19), orbit: { center: [10, 0, 30], radius: 120, radius2: 90, height: 34, height2: 22, a0: 0.8, a1: 0.0, lookY: 16 }, push: 0 })                              // S19 golden + trophy
    .add({ t0: T0(20), from: { pos: [120, 30, 210], look: [0, 30, 0] }, to: { pos: [crest.x + 9, crest.y + 4, crest.z + 12], look: [crest.x, crest.y + 2, crest.z] }, ease: ease.inOut, push: 0, drift: 0.35 }); // S20-S21 reveal -> Gus

  dir.punch([T0(2), T0(5), T0(8), T0(9), T0(13), w30, w13, w3150, T0(17) + 2.4, T0(19) + 1.2, T0(20) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, wAud, wMus, wLib, T0(3) + 1.2, T0(7) + 0.3, T0(7) + 0.65, T0(7) + 1.0, T0(8) + 0.5, T0(10) + 0.4, T0(10) + 2.0, T0(12) + 2.4, T0(14) + 2.4, w3150, T0(16) + 1.6, T0(17) + 1.0, T0(17) + 2.4, T0(17) + 4.1, T0(18) + 0.6, T0(18) + 2.4, T0(19) + 1.2, T0(20) + 0.4, T0(21) + 0.3]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  boxDefs.forEach((d, n) => sfx.push({ t: T0(1) + 0.95 + n * 0.45, type: 'thud' }));
  sfx.push({ t: T0(2), type: 'ding' }, { t: T0(9), type: 'ding' }, { t: T0(13), type: 'ding' }, { t: T0(19) + 0.6, type: 'ding' }, { t: T0(17) + 4.0, type: 'thud' });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = [smooth];
  const chk = (a, b, n) => { if (!kit.isClear(occ, a, b, 1.0)) console.error('blocked shot', n); };
  chk([crest.x + 9, crest.y + 4, crest.z + 12], [crest.x, crest.y + 2, crest.z], 'S21end');
  chk([-62, 3, -80], [-40, 3, -64], 'S15');
  console.error(`heydar: ${nRoof} roof panels, ${nLow} low panels, ${SF.members.length} members, node focus ${nf.toArray().map(v => v.toFixed(1))}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

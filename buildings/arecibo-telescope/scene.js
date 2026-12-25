// Arecibo Telescope — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R, RIM, TH, RC, DEPTH, dishY, PY, TR, TT, PR, ANG, towerXZ, ARM_R, ARM_Y0, setRod, withFollow, bandGuard, panelTexture, ropeTexture, karst, dishBand, tower, platform, azimuthArm, armPoint, spelterSocket } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const updaters = [], sfx = [], guarded = [];
  const on = f => updaters.push(f);
  const L = (text, anchor, h, opts) => { const s = kit.label(scene, text, anchor, h, opts); s.userData.anchor = V3(...anchor); s.visible = false; guarded.push(s); return s; };
  const BUB = (text, anchor, h) => { const s = kit.bubble(scene, text, anchor, h); s.userData.anchor = V3(...anchor); s.visible = false; guarded.push(s); return s; };

  // ---------------- sites ----------------
  const NS = V3(-760, 0, 160);            // naive steerable-dish site
  const LAB = V3(820, 0, -820);           // forensics bench

  // ---------------- terrain ----------------
  const groundMat = kit.mat(0x8fbf64, { roughness: 0.95 });
  const gr = new THREE.Mesh(new THREE.RingGeometry(RIM + 2, 3200, 96, 1), groundMat); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  // sinkhole: earth bowl under the dish
  const earthMat = kit.mat(0x8a7a5a, { roughness: 1 }); earthMat.side = THREE.DoubleSide;
  dishBand(scene, earthMat, 0, 1.0, R + 1.2, 48);
  const lipMat = kit.mat(0x7aa85a, { roughness: 1 }); lipMat.side = THREE.DoubleSide;
  const lip = new THREE.Mesh(new THREE.RingGeometry(RIM - 2, RIM + 6, 96, 1), lipMat); lip.rotation.x = -Math.PI / 2; lip.position.y = 0.05; scene.add(lip);
  // rim road
  const road = new THREE.Mesh(new THREE.RingGeometry(168, 178, 120, 1), kit.mat(0x6b6f74)); road.rotation.x = -Math.PI / 2; road.position.y = 0.1; road.receiveShadow = true; scene.add(road);
  const corridor = []; for (let z = 330; z <= 900; z += 35) corridor.push([Math.sin(z / 120) * 30, z, 46]);
  const camClear = [[40, 356], [270, 640], [235, 560], [195, 470], [160, 390], [30, 280], [330, 520], [150, 300], [60, 316], [-300, 330], [-180, 220],
    [NS.x + 150, NS.z + 280], [NS.x + 250, NS.z + 220], [NS.x + 480, NS.z + 240], [NS.x + 440, NS.z + 300], [NS.x + 400, NS.z + 360], [NS.x + 360, NS.z + 410], [NS.x + 330, NS.z + 450],
    [LAB.x + 70, LAB.z + 70], [LAB.x + 10, LAB.z + 48]].map(([x, z]) => [x, z, 45]);
  const terr = karst(kit, scene, { seed: 1963, n: 280, span: 1150,
    avoid: [[0, 0, 345], [NS.x, NS.z, 300], [LAB.x, LAB.z, 140], ...corridor, ...camClear],
    dense: corridor.map(([x, z]) => [x, z, 60, 45]),
    treeAvoid: [[0, 0, 186], [NS.x, NS.z, 250], [LAB.x, LAB.z, 110]] });

  // trees growing inside the empty sinkhole (cleared when the dish goes in)
  const holeTrees = [], rH = rng(4);
  for (let k = 0; k < 70; k++) {
    const a = rH() * Math.PI * 2, d = 10 + Math.sqrt(rH()) * (RIM - 16);
    const tr = kit.tree(scene, [Math.cos(a) * d, dishY(d) + 0.5, Math.sin(a) * d], 2.6 + rH() * 1.6); holeTrees.push({ tr, d });
  }

  // ---------------- the dish (bands, reveal from the bottom out) ----------------
  const ptex = panelTexture();
  const bands = [], NB = 12;
  for (let b = 0; b < NB; b++) {
    const tex = ptex.clone(); tex.needsUpdate = true; tex.repeat.set(220, Math.max(1, Math.round(14 / NB * (b + 1) * 1.2)));
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide });
    const mesh = dishBand(scene, m, b / NB, (b + 1) / NB, R, 128); mesh.visible = false; bands.push(mesh);
  }
  // cable-net rim wall (backing) around the dish edge
  const rimWall = new THREE.Mesh(new THREE.CylinderGeometry(RIM + 1, RIM + 1, 3, 96, 1, true), kit.mat(0x9aa3ab)); rimWall.position.y = 1.5; rimWall.material.side = THREE.DoubleSide; scene.add(rimWall); rimWall.visible = false;

  // panel patch close-up (S7)
  const PP = V3(0, dishY(96), 96), Cc = V3(0, RC, 0), nrm = Cc.clone().sub(PP).normalize();
  const patch = new THREE.Group(); patch.position.copy(PP).addScaledVector(nrm, 0.25); patch.quaternion.setFromUnitVectors(V3(0, 1, 0), nrm); scene.add(patch);
  const netMat = kit.mat(0x3c434a);
  const netBase = kit.box(patch, [26, 0.12, 20], 0x56606a, [0, 0, 0]);
  for (let i = -13; i <= 13; i += 2) kit.box(patch, [0.15, 0.25, 20], 0, [i, 0.05, 0], { material: netMat });
  const pMat = new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: 0.45, metalness: 0.35 });
  const pTex = panelTexture(); pTex.repeat.set(1, 1);
  const pMat2 = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.45, metalness: 0.35 });
  const panels = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) {
    const b = kit.box(patch, [1.9, 0.12, 1.9], 0, [-11.5 + i * 2.1, 0.2, -8.4 + j * 2.1], { material: (i + j) % 3 ? pMat : pMat2 });
    b.userData.k = (i * 9 + j) ; b.userData.y0 = b.position.y; panels.push(b);
  }
  panels.sort((a, b) => (a.position.x + a.position.z * 0.3) - (b.position.x + b.position.z * 0.3));
  const workers = [];
  for (let n = 0; n < 5; n++) { const w = kit.person(patch, [-8 + n * 4, 0.3, -3 + (n % 2) * 6], 1.1); workers.push(w); }
  const carry = kit.box(patch, [1.9, 0.12, 1.9], 0, [0, 0, 0], { material: pMat });
  patch.visible = false;

  // ---------------- towers + cables ----------------
  const towers = [], tops = [];
  for (let k = 0; k < 3; k++) {
    const [x, z] = towerXZ(k);
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    tower(kit, g, TT - 12);
    const top = new THREE.Group(); top.position.set(x, TT - 12, z); scene.add(top);
    kit.box(top, [9, 12, 9], 0xcfc9bd, [0, 0, 0]); kit.box(top, [11, 1.4, 11], 0x9a958c, [0, 10.6, 0]);
    towers.push(g); tops.push(top);
    kit.box(scene, [26, 2, 26], 0xbdb6a8, [x, 0, z]);                          // footing
  }
  const ropeMat = kit.mat(0x2f353b, { roughness: 0.6 }), auxMat = kit.mat(0x3d454d, { roughness: 0.6 });
  const mainCables = [], backstays = [], auxCables = [];
  for (let k = 0; k < 3; k++) {
    const [x, z] = towerXZ(k), out = V3(x, 0, z).normalize();
    for (const o of [-2.2, 0, 2.2]) mainCables.push({ k, o, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: ropeMat }) });
    for (const s of [-1, 1]) {
      const side = V3(-out.z, 0, out.x).multiplyScalar(s * 40);
      const a = V3(x, 0, z).addScaledVector(out, 95).add(side);
      backstays.push({ k, a, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: ropeMat }) });
      kit.box(scene, [8, 3, 8], 0xbdb6a8, [a.x, 0, a.z]);
    }
    for (const s of [-1, 1]) auxCables.push({ k, s, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.35, 0, { material: auxMat }) });
  }

  const crews = [0, 1, 2].map(k => { const [x, z] = towerXZ(k); const o = V3(x, 0, z).normalize(); return kit.crowd(scene, 12, [x + o.x * 18 - 14, z + o.z * 18 - 14, x + o.x * 18 + 14, z + o.z * 18 + 14], 0, 40 + k); });
  const trucks = [0, 1, 2].map(k => kit.car(scene, [0, 0, 0], P.cars[k + 2]));

  // ---------------- platform rig (platform + azimuth arm) ----------------
  const rig = new THREE.Group(); scene.add(rig);
  const plat = platform(kit, rig); plat.group.position.y = PY;
  const arm = azimuthArm(kit, rig);
  const domeMirrors = new THREE.Group(); arm.dome.add(domeMirrors);
  const mirMat = kit.mat(0xfff3c4, { emissive: 0xffd36b, emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.6 });
  const m1 = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.6, 24), mirMat); m1.position.y = -18; m1.rotation.z = 0.35; domeMirrors.add(m1);
  const m2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.5, 20), mirMat); m2.position.set(3, -8, 0); m2.rotation.z = -0.5; domeMirrors.add(m2);
  const shell = arm.dome.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry');
  shell.material = kit.mat(0xf4f2ec, { roughness: 0.6, unique: true, transparent: true });
  rig.visible = false;
  const cornerWorld = k => { const c = plat.corners[k]; return V3(c.x, PY - 5 + rig.position.y, c.z); };
  const towerTop = k => { const tp = tops[k]; return V3(tp.position.x, tp.position.y + 11, tp.position.z); };

  // focus rays (S8)
  const rayMat = kit.mat(0xffd24a, { emissive: 0xffb300, emissiveIntensity: 0.9 });
  const rays = [];
  const F = V3(0, RC - R / 2, 0);
  for (const x of [-120, -80, -40, 40, 80, 120]) {
    const hit = V3(x, dishY(Math.abs(x)), 8);
    rays.push({ a: kit.rod(scene, [x, 260, 8], [hit.x, hit.y, hit.z], 1.1, 0, { material: rayMat }), b: kit.rod(scene, [hit.x, hit.y, hit.z], [F.x, F.y, F.z], 1.1, 0, { material: rayMat }) });
  }
  rays.forEach(r => { r.a.visible = r.b.visible = false; });
  const focusGlow = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), kit.mat(0xfff1a8, { emissive: 0xffd24a, emissiveIntensity: 1.5, unique: true })); focusGlow.position.copy(F); focusGlow.visible = false; scene.add(focusGlow);

  // beam (S12, S14) from the dish to the receiver
  const beamMat = kit.mat(0xfff1a8, { emissive: 0xffd24a, emissiveIntensity: 1.0, transparent: true, opacity: 0.35, unique: true }); beamMat.depthWrite = false;
  const beamGeo = new THREE.CylinderGeometry(0.6, 14, 1, 20, 1, true); beamGeo.translate(0, 0.5, 0);
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.visible = false; scene.add(beam);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(16, 24), kit.mat(0xffe27a, { emissive: 0xffc21a, emissiveIntensity: 1.2, transparent: true, opacity: 0.7, unique: true })); spot.visible = false; scene.add(spot);

  // signal rings (Gus gag)
  const rings = [];
  for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.25, 6, 32), kit.mat(0x9fe3ff, { emissive: 0x5fd0ff, emissiveIntensity: 1.2, transparent: true, unique: true })); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); rings.push(m); }

  // ---------------- life: cars on the rim road, visitors, surveyors ----------------
  const cars = [];
  for (let n = 0; n < 12; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), a0: n * 0.52, v: (n % 2 ? 1 : -1) * (0.05 + (n % 3) * 0.012), r: n % 2 ? 171 : 175 });
  const surveyors = kit.crowd(scene, 14, [-30, 180, 30, 196], 0, 21);
  const tripod = kit.rod(scene, [6, 0, 186], [6, 1.6, 186], 0.08, 0x333333);
  const visitors = kit.crowd(scene, 40, [14, 262, 60, 286], 0, 9);
  const ringOutline = new THREE.Mesh(new THREE.TorusGeometry(RIM, 1.4, 8, 128), kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.8 })); ringOutline.rotation.x = Math.PI / 2; ringOutline.position.y = 2; scene.add(ringOutline);
  const dimRod = kit.rod(scene, [-RIM, 4, 0], [RIM, 4, 0], 1.0, 0, { material: kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }) });

  // ---------------- naive steerable dish ----------------
  const naive = new THREE.Group(); naive.position.copy(NS); scene.add(naive);
  kit.box(naive, [380, 1, 380], 0xcfc6b2, [0, 0, 0]);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(150, 1.6, 6, 80), kit.mat(0x5d6670)); rail.rotation.x = Math.PI / 2; rail.position.y = 1.5; naive.add(rail);
  const mount = new THREE.Group(); naive.add(mount);
  const legs = [];
  const PIV = 175;
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sx * 168, 0, 0); mount.add(leg); legs.push(leg);
    for (const dz of [-40, 40]) kit.rod(leg, [0, 0, dz], [0, PIV, 0], 2.6, 0x8e959c, { shadow: true });
    for (let y = 20; y < PIV; y += 24) { const w = 40 * (1 - y / PIV); kit.rod(leg, [0, y, -w], [0, y, w], 1.0, 0x9aa1a8); kit.rod(leg, [0, y, -w], [0, y + 24, w * (1 - 24 / PIV)], 0.6, 0x9aa1a8); }
    kit.box(leg, [10, 8, 90], 0x6d7780, [0, 0, 0]);
  }
  const nDish = new THREE.Group(); nDish.position.y = PIV; mount.add(nDish);
  const NR = 300, NTH = Math.asin(152 / NR), petals = [];
  const nMat = new THREE.MeshStandardMaterial({ map: (() => { const t = panelTexture(); t.repeat.set(14, 6); return t; })(), roughness: 0.5, metalness: 0.25, side: THREE.DoubleSide });
  for (let k = 0; k < 16; k++) {
    const piv = new THREE.Group(); nDish.add(piv);
    const g = new THREE.SphereGeometry(NR, 6, 10, k * Math.PI / 8, Math.PI / 8, Math.PI - NTH, NTH);
    const m = new THREE.Mesh(g, nMat); m.position.y = NR - 6; m.castShadow = true; piv.add(m);
    const phi = k * Math.PI / 8 + Math.PI / 16, dir = V3(-Math.cos(phi), 0, Math.sin(phi));
    const rib = kit.rod(piv, [0, -4, 0], [dir.x * 150, NR - 6 - Math.sqrt(NR * NR - 150 * 150) - 2, dir.z * 150], 1.2, 0x5d6670, { shadow: true });
    piv.userData.axis = V3(0, 1, 0).cross(dir).normalize(); petals.push(piv);
  }
  kit.rod(nDish, [0, -6, 0], [0, 110, 0], 2, 0x8e959c, { shadow: true });
  kit.box(nDish, [12, 10, 12], 0xe9e5dc, [0, 110, 0]);
  kit.box(nDish, [40, 14, 40], 0x5d6670, [0, -18, 0]);
  const naiveCrowd = kit.crowd(naive, 40, [-120, 140, 120, 175], 0.5, 31);
  const naiveCars = []; for (let n = 0; n < 6; n++) naiveCars.push(kit.car(naive, [0, 0.5, 0], P.cars[n], 0));
  // the 76 m dish for comparison (a quarter of the size)
  const small = new THREE.Group(); small.position.set(NS.x + 260, 0, NS.z - 40); small.scale.setScalar(0.25); scene.add(small);
  kit.box(small, [380, 4, 380], 0xcfc6b2, [0, 0, 0]);
  for (const sx of [-1, 1]) kit.rod(small, [sx * 168, 0, 0], [sx * 168, PIV, 0], 8, 0x8e959c, { shadow: true });
  const sDish = new THREE.Group(); sDish.position.y = PIV; small.add(sDish);
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(NR, 6, 10, k * Math.PI / 8, Math.PI / 8, Math.PI - NTH, NTH), nMat); m.position.y = NR - 6; m.castShadow = true; sDish.add(m); }
  const dust = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xd8cbb0, { transparent: true, roughness: 1, unique: true })); m.visible = false; scene.add(m); dust.push({ m, a: n * 2.39, r: 0.4 + (n % 4) * 0.25 }); }

  // ---------------- forensics bench ----------------
  const lab = new THREE.Group(); lab.position.copy(LAB); scene.add(lab);
  kit.box(lab, [200, 2, 120], 0xe4e7ea, [0, 0, 0]);
  for (let x = -90; x <= 90; x += 10) kit.box(lab, [0.4, 0.1, 120], 0xc8ccd0, [x, 2, 0]);
  const rtex = ropeTexture(); rtex.repeat.set(1, 18);
  const aux = spelterSocket(kit, lab, rtex); aux.group.position.set(-20, 26, 12);
  const mainS = spelterSocket(kit, lab, rtex, { len: 18, rWide: 6, rNarrow: 2.8, cableR: 2.1, cableLen: 26 }); mainS.group.position.set(-20, 12, -12);
  // main cable outer piece (breaks away)
  const outer = new THREE.Group(); lab.add(outer);
  const outerCable = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 60, 16), new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.6, metalness: 0.2 }));
  outerCable.rotation.z = Math.PI / 2; outerCable.position.x = 30; outerCable.castShadow = true; outer.add(outerCable);
  const frayMat = kit.mat(0xffb03a, { emissive: 0xff8a1a, emissiveIntensity: 0.35 });
  const frayA = new THREE.Group(), frayB = new THREE.Group(); mainS.plug.add(frayA); outer.add(frayB);
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4, rr = 1.4;
    kit.rod(frayA, [9 + 26, Math.cos(a) * rr * 0.6, Math.sin(a) * rr * 0.6], [9 + 26 + 3 + (k % 3), Math.cos(a) * rr * 2, Math.sin(a) * rr * 2], 0.2, 0, { material: frayMat });
    kit.rod(frayB, [0, Math.cos(a) * rr * 0.6, Math.sin(a) * rr * 0.6], [-3 - (k % 3), Math.cos(a) * rr * 2, Math.sin(a) * rr * 2], 0.2, 0, { material: frayMat });
  }
  frayA.visible = frayB.visible = false;
  // stands
  for (const [x, y, z] of [[-30, 26, 12], [-30, 12, -12]]) kit.box(lab, [6, y - 6, 6], 0x9aa3ab, [x, 1, z]);
  for (const [x, z] of [[-30, 12], [-30, -12]]) kit.box(lab, [3, 30, 40], 0x8d939a, [x - 8, 1, 0]);
  const tech = kit.crowd(lab, 3, [10, 30, 40, 40], 1, 5);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3.0); gus.visible = false;

  // ---------------- labels ----------------
  const l305 = L('305 m', [0, 34, 0], 22);
  const l76 = L('76 m', [NS.x + 260, 85, NS.z - 40], 22);
  const l305b = L('305 m', [NS.x, 360, NS.z], 40);
  const lSink = L('LIMESTONE SINKHOLE', [0, 70, 0], 24);
  const lPanels = L('38,778 PANELS', [0, 0, 0], 3.2);
  const lFocus = L('FOCUS', [0, F.y + 22, 8], 16);
  const l900 = L('900 t', [0, 0, 0], 16);
  const l150 = L('150 m', [0, 0, 0], 16);
  const l1963 = L('1963', [0, 175, 0], 34);
  const lArm = L('AZIMUTH ARM', [0, 0, 0], 9);
  const l1997 = L('1997', [0, 0, 0], 12);
  const coo = BUB('COO!', [0, 0, 0], 6);
  const lZinc = L('ZINC', [LAB.x - 20, 42, LAB.z + 12], 9);
  const lWires = L('STEEL WIRES', [LAB.x - 8, 12, LAB.z + 16], 7);
  const lCreep = L('SLIP…', [LAB.x - 10, 40, LAB.z + 12], 7);
  const lSnap = L('SNAP!', [LAB.x + 20, 2, LAB.z - 12], 8, { color: '#ff4a2e', stroke: '#ffffff' });
  const lDate = L('DEC 1, 2020', [0, 190, 0], 26);
  const title = L('ARECIBO TELESCOPE', [0, 182, 0], 6); title.userData.screenY = 0.7;
  const sub = L('Puerto Rico · 1963', [0, 146, 0], 3.4); sub.userData.screenY = 0.38;
  const next = BUB('Next?', [0, 0, 0], 9);
  const dimV = kit.rod(scene, [26, dishY(0), -20], [26, PY, -20], 0.8, 0, { material: kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }) }); dimV.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { const v = t >= a && t < b; if (v) pop(o, t, a); else o.visible = false; };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const ARM_ROT = 1.3, DOME_PHI = -0.24;
  const armRotAt = t => lerp(-0.2, ARM_ROT, prog(t, T0(14), D(14) + 0.2, ease.inOut)) + (t >= T0(13) && t < T0(14) ? 0.05 * (t - T0(13)) : 0);
  const carPhiAt = t => lerp(0.26, -0.05, prog(t, T0(14) + 0.3, D(14) - 0.3, ease.inOut)) + 0.12 * Math.sin(Math.max(0, t - T0(14)) * 1.6) * (t < T1(14) ? 1 : 0);

  // world-space dome point helper (after arm is posed)
  const domeWorld = () => { scene.updateMatrixWorld(true); return arm.dome.localToWorld(V3(0, -13, 0)); };

  // ---------------- timeline ----------------
  on(t => {
    const inNaive = t >= T0(1) && t < T0(4);
    const inLab = t >= T0(17) && t < T0(19);
    focusSun(inNaive ? NS.x + 100 : inLab ? LAB.x : 0, inNaive ? NS.z + 100 : inLab ? LAB.z : 0);
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const reset = t >= T0(20);                     // reveal shows the intact telescope

    // S0 surveyors + outline
    const outlineK = prog(t, 0.6, 2.4, ease.out);
    ringOutline.visible = t < T0(1); ringOutline.scale.setScalar(Math.max(0.01, outlineK));
    dimRod.visible = t >= 1.6 && t < T0(1); if (dimRod.visible) dimRod.scale.y = dimRod.userData.len * prog(t, 1.6, 1.0, ease.out);
    show(l305, t, 2.2, T0(1));
    surveyors.forEach((p, n) => { p.visible = t < T0(6); p.position.x = -30 + ((n * 4.3 + t * (1.2 + n % 3 * 0.4)) % 60); });
    tripod.visible = t < T0(6);

    // cars around the rim + visitors
    cars.forEach(c => { const a = c.a0 + c.v * t; c.c.position.set(Math.cos(a) * c.r, 0.2, Math.sin(a) * c.r); c.c.rotation.y = -a + (c.v > 0 ? -Math.PI / 2 : Math.PI / 2); c.c.visible = t >= T0(6); });
    visitors.forEach((p, n) => { p.visible = t >= T0(11); p.position.y = t >= T0(12) && t < T0(13) ? Math.abs(Math.sin(t * 8 + n)) * 0.6 : 0; });

    // naive steerable dish
    naive.visible = small.visible = t >= T0(1) && t < T0(4) + 0.1;
    const rise = prog(t, T0(1), 1.3, ease.out);
    mount.scale.y = Math.max(0.02, rise);
    const tilt = 0.45 * Math.sin(prog(t, T0(1) + 1.1, 2.6, ease.inOut) * Math.PI * 0.8);
    const sag = prog(t, T0(3) + 2.6, 2.4, ease.in);
    nDish.rotation.x = tilt + 0.5 * sag; nDish.position.y = PIV - 70 * sag;
    petals.forEach((pv, k) => pv.quaternion.setFromAxisAngle(pv.userData.axis, -sag * (0.5 + 0.6 * ((k * 7) % 5) / 4)));
    legs.forEach((lg, n) => { lg.rotation.z = (n ? -1 : 1) * 0.35 * sag; });
    sDish.rotation.x = 0.4 * Math.sin((t - T0(2)) * 0.9);
    naiveCrowd.forEach((p, n) => { p.position.x = -120 + ((n * 6 + t * (2 + n % 4) * (sag > 0.1 ? 4 : 1)) % 240); });
    naiveCars.forEach((c, n) => { const a = n * 1.05 + t * 0.12; c.position.set(Math.cos(a) * 185, 0.5, Math.sin(a) * 185); c.rotation.y = -a - Math.PI / 2; });
    show(l76, t, T0(3) + 0.4, T0(4));
    show(l305b, t, T0(3) + 1.2, T0(4));
    const crumpleT = T0(3) + 3.4;
    const crash = t >= crumpleT && t < T0(4) + 0.1;
    // sinkhole site trees
    holeTrees.forEach(h => { const tt = T0(6) + 0.3 + (h.d / RIM) * 3.2; h.tr.visible = t < tt; });

    // dish bands
    bands.forEach((b, k) => { const tt = T0(6) + 0.3 + k * 0.27; b.visible = t >= tt; if (b.visible) b.position.y = RC - 6 * (1 - prog(t, tt, 0.4, ease.out)); });
    rimWall.visible = t >= T0(6) + 3.5;
    show(lSink, t, T0(6) + 0.2, T0(6) + 2.6);

    // S7 panel patch
    patch.visible = t >= T0(7) - 0.05 && t < T0(8);
    panels.forEach((b, n) => { const tt = T0(7) + 0.2 + n * (D(7) * 0.8 / panels.length); const k = prog(t, tt, 0.25, ease.out); b.visible = t >= tt; b.position.y = b.userData.y0 + 3 * (1 - k); });
    workers.forEach((w, n) => { w.position.x = -10 + ((n * 5 + (t - T0(7)) * (1.5 + n * 0.3)) % 20); });
    { const k = ((t - T0(7)) * 0.6) % 1; carry.position.set(lerp(-12, 12, k), 1.8 + Math.sin(k * Math.PI) * 1.2, 4); carry.rotation.y = k * 3; }
    lPanels.userData.anchor.copy(PP).addScaledVector(nrm, 12);
    show(lPanels, t, T0(7) + 0.4, T0(8));

    // S8 rays to the focus
    rays.forEach((r, n) => {
      const on8 = t >= T0(8) && t < T0(9) + 0.1, ta = T0(8) + 0.2 + n * 0.12;
      kit.growRod(r.a, on8 ? prog(t, ta, 0.6, ease.out) : 0);
      kit.growRod(r.b, on8 ? prog(t, ta + 0.6, 0.6, ease.out) : 0);
    });
    focusGlow.visible = t >= T0(8) + 1.4 && t < T0(9) + 0.1; focusGlow.scale.setScalar(1 + 0.35 * Math.sin(t * 9));
    show(lFocus, t, T0(8) + 1.6, T0(9));

    // towers rise, cables draw
    towers.forEach((g, k) => { const tt = T0(9) + 0.1 + k * 0.5; g.visible = t >= tt; g.scale.y = Math.max(0.01, prog(t, tt, 1.8, ease.out)); });
    // collapse (S19): tower tops break off and fall outward
    const fall = !reset && t >= T0(19) + 0.5 ? prog(t, T0(19) + 0.5, 2.2, ease.in) : 0;
    tops.forEach((tp, k) => {
      const [x, z] = towerXZ(k); const tt = T0(9) + 0.1 + k * 0.5 + 1.8; tp.visible = t >= tt - 0.2;
      const brk = !reset && t >= T0(19) + 0.8 + k * 0.15 ? prog(t, T0(19) + 0.8 + k * 0.15, 1.6, ease.in) : 0;
      const out = V3(x, 0, z).normalize();
      tp.position.set(x + out.x * 30 * brk, TT - 12 - 60 * brk * brk, z + out.z * 30 * brk);
      tp.rotation.set(out.z * 1.4 * brk, 0, -out.x * 1.4 * brk);
    });

    crews.forEach((cr, k) => cr.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(12); p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.3; }));
    trucks.forEach((c, k) => { const [x, z] = towerXZ(k); const o = V3(x, 0, z).normalize(); const u = ((t - T0(9)) * 0.25 + k * 0.3) % 1; c.visible = t >= T0(9) && t < T0(12); c.position.set(x + o.x * 30 + o.z * lerp(-40, 40, u), 0.2, z + o.z * 30 - o.x * lerp(-40, 40, u)); c.rotation.y = Math.atan2(o.x, o.z) + Math.PI / 2; });
    // rig (platform + arm): lift (S11), steering (S13-15), fall (S19)
    rig.visible = t >= T0(11);
    const lift = prog(t, T0(11) + 0.2, 2.6, ease.inOut);
    rig.position.y = t < T1(11) ? lerp(-85, 0, lift) : 0;
    rig.position.y -= (PY + 30) * fall; rig.rotation.z = 0.25 * fall; rig.rotation.x = -0.1 * fall;
    arm.group.rotation.y = t >= T0(20) ? ARM_ROT + 0.1 * (t - T0(20)) : armRotAt(t);
    arm.place(arm.carriage, t >= T0(15) ? 0.22 : carPhiAt(t));
    const domeIn = prog(t, T0(15) + 0.3, 1.4, ease.out);
    arm.dome.visible = t >= T0(15) + 0.3;
    arm.place(arm.dome, DOME_PHI); arm.dome.position.y += 45 * (1 - domeIn);
    const xr = t >= T0(15) && t < T0(16) ? prog(t, T0(15) + 2.0, 0.5) : 0;
    shell.material.opacity = 1 - 0.75 * xr; shell.material.depthWrite = xr < 0.5; domeMirrors.visible = xr > 0.2;

    // cables follow the corners
    const cabK = prog(t, T0(10) + 0.6, 2.4, ease.out);
    const cabOn = t >= T0(10) + 0.6;
    mainCables.forEach((c, n) => {
      const snapped = !reset && t >= T0(19) + 0.35 && c.k === 0;
      c.m.visible = cabOn && !snapped && !(fall > 0.85);
      if (!c.m.visible) return;
      const A = towerTop(c.k), side = V3(-A.z, 0, A.x).normalize().multiplyScalar(c.o);
      A.add(side);
      const Bt = t < T0(11) ? V3(plat.corners[c.k].x, PY - 5, plat.corners[c.k].z) : cornerWorld(c.k);
      if (fall > 0) Bt.y = PY - 5 - (PY + 30) * fall;
      const B = A.clone().lerp(Bt.add(side.multiplyScalar(0.3)), t < T1(10) ? cabK : 1);
      setRod(c.m, A, B);
    });
    backstays.forEach(c => { c.m.visible = cabOn && !(fall > 0.5); if (c.m.visible) { const A = towerTop(c.k); setRod(c.m, A, A.clone().lerp(c.a, cabK)); } });
    auxCables.forEach(c => {
      c.m.visible = t >= T0(15) && !(fall > 0.85) && !(!reset && t >= T0(19) && c.k === 0);
      if (!c.m.visible) return;
      const A = towerTop(c.k); A.y -= 4; const B = cornerWorld((c.k + (c.s > 0 ? 1 : 2)) % 3); if (fall > 0) B.y = PY - 5 - (PY + 30) * fall;
      setRod(c.m, A, A.clone().lerp(B, 0.5 + 0.5 * prog(t, T0(15) + 1.0, 1.2, ease.out)));
    });

    // S11 labels
    dimV.visible = t >= T0(11) + 2.4 && t < T0(12); if (dimV.visible) kit.growRod(dimV, prog(t, T0(11) + 2.4, 0.6, ease.out));
    l900.userData.anchor.set(0, PY + rig.position.y + 22, 0); show(l900, t, T0(11) + 0.8, T0(12));
    l150.userData.anchor.set(26, 30, -20); show(l150, t, T0(11) + 2.8, T0(12));

    // S12 beam + S14 pointing beam
    const beamOn = (t >= T0(12) && t < T0(13)) || (t >= T0(14) && t < T0(15));
    beam.visible = spot.visible = beamOn;
    if (beamOn) {
      scene.updateMatrixWorld(true);
      const feedTip = arm.carriage.localToWorld(V3(0, -30, 0));
      const C = V3(0, RC, 0), dir = feedTip.clone().sub(C).normalize(), hit = C.clone().addScaledVector(dir, R - 0.5);
      setRod(beam, hit, feedTip); beam.scale.x = beam.scale.z = 1;
      beamMat.opacity = 0.25 + 0.15 * Math.sin(t * 10);
      spot.position.copy(hit).addScaledVector(dir, -0.6); spot.lookAt(C);
    }
    show(l1963, t, T0(12) + 0.3, T0(13));
    const armEnd = (() => { scene.updateMatrixWorld(true); return arm.group.localToWorld(armPoint(arm.PH)); })();
    lArm.userData.anchor.copy(armEnd).add(V3(0, 16, 0)); show(lArm, t, T0(14) + 0.5, T0(15));
    const dw = domeWorld();
    l1997.userData.anchor.copy(dw).add(V3(0, 30, 0)); show(l1997, t, T0(15) + 0.6, T0(16));

    // Gus gag (S16): lands on the dome, coos; signal rings rise from the dish
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16), 1.5, ease.out);
      const land = dw.clone().add(V3(4.5, 9.6, 6.2));
      gus.position.set(land.x + lerp(40, 0, k), land.y + lerp(22, 0, k), land.z + lerp(30, 0, k));
      gus.rotation.set(0, 0.9 + (k > 0.98 ? Math.sin(t * 3) * 0.3 : 0), 0);
      gus.userData.flap(t, k < 0.98);
      // head-bob coo
      gus.rotation.z = k > 0.98 ? 0.18 * Math.max(0, Math.sin((t - T0(16)) * 14)) : 0;
    } else if (t >= T0(21) - 0.2) {
      gusOn = true; const k = prog(t, T0(21) - 0.2, 1.6, ease.out);
      const c0 = cornerWorld(0); const land = V3(c0.x, c0.y + 10.5, c0.z);
      gus.position.set(land.x + lerp(-50, 0, k), land.y + lerp(30, 0, k), land.z + lerp(60, 0, k));
      gus.rotation.set(0, -0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    coo.userData.anchor.copy(dw).add(V3(7, 16, 7)); show(coo, t, T0(16) + 1.9, T0(17));
    rings.forEach((m, n) => {
      const on16 = t >= T0(16) + 1.6 && t < T0(17);
      const u = ((t - T0(16)) * 0.55 + n / rings.length) % 1;
      m.visible = on16; if (!on16) return;
      m.position.set(dw.x * (1 - u), lerp(dishY(0) + 4, dw.y - 14, u), dw.z * (1 - u)); m.scale.setScalar(lerp(40, 6, u)); m.material.opacity = Math.sin(u * Math.PI);
    });
    const c2 = cornerWorld(0); next.userData.anchor.set(c2.x + 1, c2.y + 17, c2.z); show(next, t, T0(21) + 1.3, 1e9);

    // forensics bench (S17-S18)
    const fx = t - T0(18);
    const creep = t >= T0(18) ? prog(t, T0(18) + 0.3, 1.8, ease.inOut) * 4 : 0;
    const pull = t >= T0(18) + 2.1 ? prog(t, T0(18) + 2.1, 0.9, ease.in) : 0;
    aux.plug.position.set(creep + 60 * pull, -14 * pull * pull, 0); aux.plug.rotation.z = -0.6 * pull;
    const snap = t >= T0(18) + 3.0 ? prog(t, T0(18) + 3.0, 1.2, ease.out) : 0;
    outer.position.set(-20 + 9 + 26 + 0.3 + 30 * snap, 12 - 10 * snap * snap, -12); outer.rotation.z = -0.5 * snap;
    frayA.visible = frayB.visible = snap > 0;
    show(lWires, t, T0(17) + 1.3, T0(18) - 0.4);
    show(lZinc, t, T0(17) + 3.0, T0(18) - 0.4);
    show(lCreep, t, T0(18) + 0.4, T0(18) + 2.6);
    show(lSnap, t, T0(18) + 3.0, T0(19));
    lSnap.userData.anchor.set(LAB.x + 32, 2, LAB.z - 12);
    rtex.offset.y = t * 0.6;
    tech.forEach((p, n) => { p.position.x = 10 + ((n * 9 + t * 1.5) % 30); });

    // collapse dust + date label
    show(lDate, t, T0(19) + 0.3, T0(20));
    const dustT = !reset && t >= T0(19) + 2.4 ? t - (T0(19) + 2.4) : -1;
    const crumpleDust = crash ? t - crumpleT : -1;
    dust.forEach((d, n) => {
      if (dustT >= 0) { d.m.visible = true; const s = 10 + dustT * 22 * d.r; d.m.scale.setScalar(s); d.m.position.set(Math.cos(d.a) * 40 * d.r * (1 + dustT), dishY(30) + s * 0.4, Math.sin(d.a) * 40 * d.r * (1 + dustT)); d.m.material.opacity = Math.max(0, 0.75 - dustT * 0.2); }
      else if (crumpleDust >= 0) { d.m.visible = true; const s = 8 + crumpleDust * 25 * d.r; d.m.scale.setScalar(s); d.m.position.set(NS.x + Math.cos(d.a) * 120 * d.r, s * 0.4, NS.z + Math.sin(d.a) * 120 * d.r); d.m.material.opacity = Math.max(0, 0.7 - crumpleDust * 0.25); }
      else d.m.visible = false;
    });

    // reveal titles
    show(title, t, T0(20) + 0.6, T0(21));
    show(sub, t, T0(20) + 1.1, T0(21));
  });

  // ---------------- camera ----------------
  const dir = bandGuard(withFollow(new Director(camera)), guarded);
  const [t0x, t0z] = towerXZ(0);
  // S0 hook: skim the jungle treetops along the valley into the empty sinkhole
  dir.follow(0, (t, u) => {
    const z = lerp(760, 250, ease.out(u) * 0.35 + u * 0.65), x = Math.sin(z / 120) * 30;
    return { pos: [x, 21 + 30 * u * u, z], look: [0, -10, lerp(z - 220, 0, u)] };
  });
  dir.add({ t0: T0(1), from: { pos: [NS.x + 150, 14, NS.z + 280], look: [NS.x, 110, NS.z] }, to: { pos: [NS.x + 250, 70, NS.z + 220], look: [NS.x, 150, NS.z] }, drift: 0.3 })
    .add({ t0: T0(2), from: { pos: [NS.x + 480, 19, NS.z + 240], look: [NS.x + 140, 90, NS.z - 40] }, to: { pos: [NS.x + 330, 22, NS.z + 450], look: [NS.x + 120, 100, NS.z - 40] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(4), from: { pos: [270, 34, 640], look: [60, 0, 120] }, to: { pos: [120, 26, 290], look: [0, -25, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 250, radius2: 210, height: 80, height2: 55, a0: 0.9, a1: -0.4, lookY: -28 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [PP.x + 24, PP.y + 14, PP.z + 4], look: [PP.x, PP.y, PP.z] }, to: { pos: [PP.x - 10, PP.y + 9, PP.z + 14], look: [PP.x + 2, PP.y + 1, PP.z] }, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 150, radius2: 115, height: 22, height2: 60, a0: 0.75, a1: -0.35, lookY: 45 }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(9), from: { pos: [t0x + 45, 6, t0z + 8], look: [t0x, 12, t0z] }, to: { pos: [t0x + 50, 85, t0z + 100], look: [0, 80, 0] }, ease: ease.linear, drift: 0.45 })
    .add({ t0: T0(11), from: { pos: [190, 20, 170], look: [0, 10, 0] }, to: { pos: [140, 90, 130], look: [0, 70, 0] }, drift: 0.25 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 205, radius2: 165, height: 70, height2: 40, a0: 0.2, a1: 1.6, lookY: 45 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [70, 66, 80], look: [0, 80, 0] }, to: { pos: [40, 72, 70], look: [0, 82, 0] }, drift: 0.5 });
  scene.updateMatrixWorld(true);
  // dome close-ups: pose the arm at its S15+ state to find the dome's world position
  arm.group.rotation.y = ARM_ROT; arm.place(arm.dome, DOME_PHI); arm.dome.position.y += 0; scene.updateMatrixWorld(true);
  const DW = arm.dome.localToWorld(V3(0, -13, 0));
  const out = V3(DW.x, 0, DW.z).normalize(), side = V3(-out.z, 0, out.x);
  const cam = (o, s, h) => DW.clone().addScaledVector(out, o).addScaledVector(side, s).add(V3(0, h, 0)).toArray();
  dir.add({ t0: T0(15), from: { pos: cam(60, 40, 10), look: [DW.x, DW.y + 5, DW.z] }, to: { pos: cam(40, 18, 2), look: [DW.x, DW.y + 2, DW.z] }, drift: 0.3 })
    .add({ t0: T0(16), from: { pos: cam(34, 26, 12), look: [DW.x, DW.y + 8, DW.z] }, to: { pos: cam(22, 14, 8), look: [DW.x + 3, DW.y + 10, DW.z + 4] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(17), from: { pos: [LAB.x + 80, 30, LAB.z + 40], look: [LAB.x + 20, 24, LAB.z] }, to: { pos: [LAB.x - 6, 40, LAB.z + 38], look: [LAB.x - 18, 22, LAB.z] }, ease: ease.linear, push: 0.05, drift: 0.5 })
    .add({ t0: T0(18), from: { pos: [LAB.x - 2, 46, LAB.z + 46], look: [LAB.x - 6, 20, LAB.z] }, to: { pos: [LAB.x + 40, 30, LAB.z + 50], look: [LAB.x + 14, 14, LAB.z - 6] }, ease: ease.linear, push: 0.05, drift: 0.5 })
    .add({ t0: T0(19), from: { pos: [t0x + 60, 26, t0z + 80], look: [0, 60, 0] }, to: { pos: [t0x + 30, 34, t0z + 40], look: [0, 30, 0] }, drift: 0.2 })
    .add({ t0: T0(20), orbit: { center: [0, 0, 0], radius: 175, radius2: 118, height: 120, height2: 104, a0: 0.55, a1: -0.8, lookY: 78 }, ease: ease.linear, push: 0, drift: 0 });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(9), T0(13), at(/305/), at(/^76/), at(/^39/), at(/^900/), at(/^150/), at(/1963/), at(/1997/), at(/2020/), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.2, T0(3) + 0.4, T0(3) + 1.2, T0(6) + 0.2, T0(7) + 0.4, T0(11) + 0.8, T0(11) + 2.8, T0(12) + 0.3, T0(14) + 0.5, T0(15) + 0.6, T0(16) + 1.9, T0(17) + 1.3, T0(17) + 3.0, T0(18) + 0.4, T0(19) + 0.3, T0(20) + 0.6, T0(21) + 1.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: crumpleT0(), type: 'thud' }, { t: T0(8) + 1.4, type: 'ding' }, { t: T0(18) + 2.1, type: 'thud' }, { t: T0(18) + 3.0, type: 'thud' }, { t: T0(19) + 2.4, type: 'thud' });
  function crumpleT0() { return T0(3) + 3.4; }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`arecibo: ${terr.hills.length} hills, ${terr.trees.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

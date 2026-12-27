// Golden Gate Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { XT, XA, SF_SHORE, MARIN_SHORE, TH, DY, DB, DW, LZ, CZ, cableY, height, terrain, seaWithHole, rippleTexture, chop, withFollow, setRod, roadTexture, stripeTexture, miniCar, ferry, warship, sailboat } from './lib.js';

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
  Object.assign(sun.shadow.camera, { left: -240, right: 240, top: 240, bottom: -240, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  const labels = [];
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; labels.push(l); return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; labels.push(b); return b; };

  // ---------------- world ----------------
  terrain(kit, scene);
  const SX = -XT;                                     // south tower x
  const RING = 14;                                    // cofferdam (fender) radius
  const seaMesh = seaWithHole(kit, scene, P.water, SX, 0, RING - 0.3);
  const inGeo = new THREE.ShapeGeometry(new THREE.Shape().absarc(SX, 0, RING - 0.2, 0, Math.PI * 2, false), 40); inGeo.rotateX(-Math.PI / 2);
  const inWater = new THREE.Mesh(inGeo, seaMesh.material); inWater.position.set(0, -0.6, 0); inWater.receiveShadow = true; scene.add(inWater);
  const pitFloor = new THREE.Mesh(new THREE.CircleGeometry(RING, 40), kit.mat(0x6b5d4c)); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.set(SX, -14, 0); pitFloor.receiveShadow = true; scene.add(pitFloor);
  const sea = chop(scene, 0x67acd0, 170, 52); sea.position.y = -0.45;

  // San Francisco: Presidio bluff, city beyond, Fort Point under the south anchorage
  const city = kit.city(scene, [-980, -320, -560, 420], { seed: 37, minH: 6, maxH: 40, cell: 20, fill: 0.85 });
  city.position.y = 25.5;
  const city2 = kit.city(scene, [-1000, 420, -380, 700], { seed: 12, minH: 8, maxH: 70, cell: 22, fill: 0.8 });
  city2.position.y = 25.5;
  const rT = rng(4);
  for (let n = 0; n < 130; n++) { const x = -540 + rT() * 120, z = -260 + rT() * 520; if (Math.abs(z) < 14) continue; kit.tree(scene, [x, height(x, z) - 0.2, z], 1.6 + rT() * 1.2); }
  for (let n = 0; n < 70; n++) { const x = MARIN_SHORE + 30 + rT() * 160, z = 40 + rT() * 260; kit.tree(scene, [x, height(x, z) - 0.2, z], 1.4 + rT()); }
  const fort = new THREE.Group(); fort.position.set(-345, 2.8, -22); scene.add(fort);
  for (const [w, d, x, z] of [[22, 3, 0, -9.5], [22, 3, 0, 9.5], [3, 22, -9.5, 0], [3, 22, 9.5, 0]]) kit.box(fort, [w, 7, d], 0xb5654a, [x, 0, z]);
  kit.box(fort, [16, 0.3, 16], 0xd8c7a6, [0, 0, 0]);
  // ferry slip + queue of cars waiting on the SF shore
  kit.box(scene, [26, 1.2, 8], 0x8a6a4a, [SF_SHORE - 2, 1.2, 150]);
  kit.box(scene, [10, 6, 12], 0xe9e2d4, [SF_SHORE - 22, 2.8, 162]);
  kit.box(scene, [10.4, 1.2, 12.4], 0xc8643c, [SF_SHORE - 22, 8.8, 162]);
  const queue = [];
  for (let n = 0; n < 34; n++) { const c = miniCar(kit, scene, P.cars[n % 7]); c.scale.setScalar(1.25); queue.push({ c, x0: SF_SHORE - 16 - Math.floor(n / 2) * 2.4, z: 150 + (n % 2 ? 1.1 : -1.1) }); }
  const waiting = []; for (let n = 0; n < 16; n++) waiting.push(kit.person(scene, [SF_SHORE - 10 - (n % 8) * 1.3, 2.9, 145 - Math.floor(n / 8) * 1.4 + rT()], 0.6));

  // boats
  const fer = ferry(kit, scene);
  const sails = [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0].map((c, n) => ({ g: sailboat(kit, scene, c), z: 60 + n * 34, v: (n % 2 ? -1 : 1) * (3 + n * 0.5), x0: n * 120 }));
  const cargo = new THREE.Group(); scene.add(cargo);
  kit.box(cargo, [9, 4, 40], 0x2f4f6f, [0, -2.5, 0]); kit.box(cargo, [8, 4, 6], 0xf4f1ea, [0, 1.5, -15]);
  for (let n = 0; n < 6; n++) kit.box(cargo, [8, 3, 4], P.cars[n % 7], [0, 1.5, -8 + n * 4.4]);
  const ship = warship(kit, scene); ship.rotation.y = -Math.PI / 2;

  // seagulls around the ferry (S0-S1)
  const gulls = [];
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.3, 0.38, 0.42], 0xffffff, [0, 0, 0], { center: true });
    kit.box(g, [0.35, 0.12, 0.2], 0xf2b632, [0.75, 0, 0], { center: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.2; g.add(pv); kit.box(pv, [0.55, 0.06, 1.5], 0xe9edf0, [0, 0, s * 0.75], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wings, r: 6 + (n % 5) * 2.2, h: 5 + (n % 4) * 1.6, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });
  }

  // fog banks (S0 and S18)
  const fogMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, roughness: 1, flatShading: true });
  const fogs = [], rF = rng(77);
  for (let n = 0; n < 34; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), fogMat); const s = 10 + rF() * 16; m.scale.set(s * 1.6, s * 0.55, s); scene.add(m); fogs.push({ m, a: rF(), b: rF(), c: rF() }); }

  // ---------------- naive piers (S1-S4) ----------------
  const piers = [];
  for (let x = SF_SHORE + 8, n = 0; x < MARIN_SHORE; x += 34, n++) {
    const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    kit.box(g, [5, 9, 7], 0xcfc8bb, [0, -3, 0]);
    kit.box(g, [34.2, 1.6, 9], 0xb8bec4, [17, 6, 0]);
    kit.box(g, [34.2, 0.6, 0.3], 0xe9e5dc, [17, 7.6, 4.3]);
    piers.push({ g, n });
  }
  const xLbl = L('X', [-120, 16, 0], 16, { color: '#ff4a2e', stroke: '#ffffff' });
  const honk = B('HONK!', [0, 0, 0], 4);

  // ---------------- the bridge ----------------
  const steelMat = kit.mat(0xb5673f, { unique: true, roughness: 0.7 });
  const cableMat = kit.mat(0xa85e3c, { unique: true, roughness: 0.6 });
  const SB = (parent, size, pos) => kit.box(parent, size, 0, pos, { material: steelMat });
  const towers = [];
  for (const tx of [-XT, XT]) {
    const g = new THREE.Group(); g.position.set(tx, 2, 0); scene.add(g);
    const tiers = [[0, 20, 4.4, 3.0], [20, 43, 3.8, 2.6], [43, 61, 3.2, 2.3], [61, TH - 2, 2.7, 2.0]];
    for (const s of [-1, 1]) for (const [y0, y1, wx, wz] of tiers) {
      SB(g, [wx, y1 - y0, wz], [0, y0, s * LZ]);
      for (const dx of [-0.28, 0.28]) SB(g, [0.4, y1 - y0 - 1.2, 0.35], [dx * wx, y0 + 0.6, s * (LZ + wz / 2)]);          // art deco fluting
      for (const sx of [-1, 1]) SB(g, [0.3, y1 - y0 - 1.6, 0.5], [sx * wx / 2, y0 + 0.8, s * LZ]);
      SB(g, [wx + 0.5, 0.7, wz + 0.5], [0, y1 - 0.7, s * LZ]);                                                             // setback ledge
    }
    for (const s of [-1, 1]) SB(g, [2.5, 1.4, 2.2], [0, TH - 2, s * LZ]);                                                   // cable saddles
    for (const [y0, h] of [[12, 3.5], [41, 3.2], [58, 3.0], [TH - 5.5, 3.5]]) {
      SB(g, [2.6, h, 2 * LZ], [0, y0, 0]);
      for (let k = -2; k <= 2; k++) SB(g, [2.8, h * 0.55, 0.5], [0, y0 + h * 0.22, k * 2.1]);                             // stepped deco panels
    }
    for (const s of [-1, 1]) kit.rod(g, [0, 2, s * LZ], [0, 12, -s * LZ], 0.45, 0, { material: steelMat });                // below-deck X bracing
    // pier block
    if (tx > 0) kit.box(scene, [12, 6, 20], P.concrete, [tx, -4, 0]);
    const crHold = new THREE.Group(); g.add(crHold); crHold.scale.setScalar(0.28);
    const cr = kit.crane(crHold, [0, 0], 8, 26); crHold.visible = false;
    towers.push({ g, x: tx, crHold, cr });
  }
  const towerTop = V3(SX, TH, LZ);

  // cofferdam (fender ring), concrete fill, pump + hose (S6-S7)
  const fender = new THREE.Group(); fender.position.set(SX, 0, 0); scene.add(fender);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; const m = kit.box(fender, [3.4, 17.5, 2.2], 0xd2ccc0, [Math.cos(a) * RING, -15, Math.sin(a) * RING]); m.rotation.y = -a + Math.PI / 2; }
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(RING - 1.1, RING - 1.1, 1, 28), kit.mat(P.concrete)); fill.castShadow = fill.receiveShadow = true; fill.position.set(SX, -14, 0); scene.add(fill);
  const hose = kit.rod(scene, [SX + 4, -10, 4], [SX + 9, 4, 10], 0.35, 0x2b2b2b);
  const hose2 = kit.rod(scene, [SX + 9, 4, 10], [SX + 17, 2.5, 17], 0.35, 0x2b2b2b);
  const spray = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 4), kit.mat(0xe6f3fa)); scene.add(m); spray.push(m); }
  const chute = kit.rod(scene, [SX + 10, 12, 16], [SX + 2, 2, 2], 0.5, 0x7d848b);
  // trestle from the SF shore out to the tower site (S5-S11)
  const trestle = new THREE.Group(); scene.add(trestle);
  for (let x = SF_SHORE; x < SX - 8; x += 6) for (const dz of [-1.6, 1.6]) kit.rod(trestle, [x, -4, 16 + dz], [x, 4, 16 + dz], 0.35, 0x6b5a48);
  kit.box(trestle, [SF_SHORE * -1 + SX - 6, 0.6, 4.4], 0x8a6a4a, [(SF_SHORE + SX - 8) / 2, 4, 16]);
  const trestleCar = miniCar(kit, trestle, 0xf2b632); trestleCar.scale.setScalar(1.4);
  const streaks = []; const rS = rng(31);
  for (let n = 0; n < 70; n++) { const m = kit.box(scene, [0.35, 0.08, 4 + rS() * 5], 0xf2f8fb, [0, 0, 0]); m.castShadow = false; streaks.push({ m, x: SX - 70 + rS() * 140, o: rS() * 200, y: -0.25 + rS() * 0.15, v: 22 + rS() * 10 }); }

  // concept: dashed jump line + dimensions (S4)
  const dashes = [];
  for (let k = 0; k < 44; k++) { const x = -XT + (k + 0.5) * (2 * XT / 44); const m = kit.box(scene, [5, 0.8, 0.8], 0xffffff, [x, DY, 0], { emissive: 0xffffff, emissiveIntensity: 0.4 }); m.castShadow = false; dashes.push(m); }
  const dim220 = kit.rod(scene, [-120, 0, 8], [-120, DY, 8], 0.35, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const lbl4200 = L('4,200 FT', [-20, DY + 26, 0], 30);
  const lbl220 = L('220 FT', [-120, 10, 22], 13);
  const lbl1100 = L('1,100 FT', [(SF_SHORE + SX) / 2 + 8, 13, 16], 6.5);
  const lblKnots = L('7.5 KNOTS', [SX + 6, 7, 6], 4.2);
  const lbl746 = L('746 FT', [SX, TH + 9, LZ], 7);

  // cables, catwalks, spinning wheels (S9-S10)
  const cables = [], catwalks = [];
  for (const s of [-1, 1]) for (let x = -XA; x < XA - 0.1; x += 4) {
    const A = V3(x, cableY(x), s * CZ), Bp = V3(x + 4, cableY(x + 4), s * CZ);
    const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: cableMat }); setRod(m, A, Bp); m.visible = false; cables.push(m);
    const c = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x9aa1a8); setRod(c, A.clone().setY(A.y - 1.6), Bp.clone().setY(Bp.y - 1.6)); c.visible = false; catwalks.push(c);
  }
  const anchorages = [-XA, XA].map(x => kit.box(scene, [16, 28, 22], P.concrete, [x + Math.sign(x) * 6, 0, 0]));
  const wheels = [];
  for (let n = 0; n < 4; n++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.28, 6, 14), kit.mat(0xf2b632, { emissive: 0xf2a400, emissiveIntensity: 0.4 })); scene.add(w); wheels.push({ w, s: n % 2 ? 1 : -1, ph: n * 0.37 }); }
  const lblWires = L('27,572 WIRES', [-165, 52, 0], 2.6);

  // globe + wire wrapping it (S11)
  const G = V3(40, 64, -170), GR = 15;
  const globe = new THREE.Group(); globe.position.copy(G); scene.add(globe);
  globe.add(new THREE.Mesh(new THREE.IcosahedronGeometry(GR, 2), new THREE.MeshStandardMaterial({ color: 0x4f8fd6, flatShading: true, roughness: 0.6 })));
  const rG = rng(8);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(GR * 0.32, 0), kit.mat(0x7fb860)); const d = V3(rG() - 0.5, (rG() - 0.5) * 1.4, rG() - 0.5).normalize(); m.position.copy(d.multiplyScalar(GR * 0.82)); m.scale.set(1, 0.6, 1.3); m.lookAt(0, 0, 0); globe.add(m); }
  const wrapPts = []; const TURNS = 3.25;
  for (let k = 0; k <= 400; k++) { const u = k / 400, a = u * TURNS * Math.PI * 2 + 1.2, phi = lerp(0.75, -0.75, u); wrapPts.push(V3(G.x + Math.cos(a) * Math.cos(phi) * (GR + 0.5), G.y + Math.sin(phi) * (GR + 0.5), G.z + Math.sin(a) * Math.cos(phi) * (GR + 0.5))); }
  const wrapGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wrapPts), 600, 0.42, 6, false);
  const wrap = new THREE.Mesh(wrapGeo, kit.mat(0xf2b632, { emissive: 0xf29a00, emissiveIntensity: 0.6 })); scene.add(wrap);
  const wireIn = kit.rod(scene, [0, cableY(0), -CZ], wrapPts[0].toArray(), 0.42, 0, { material: wrap.material });
  const lbl80k = L('80,000 MILES', [G.x, G.y + GR + 6, G.z], 5.5);
  const lbl3x = L('3× AROUND EARTH', [G.x, G.y - GR - 5.5, G.z], 4);

  // deck: segments (sway), suspenders, bracing, approach piers (S12+)
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.85 });
  const segs = [], SEG = 8;
  for (let x = -460; x < 372; x += SEG) {
    const g = new THREE.Group(); g.position.set(x + SEG / 2, 0, 0); scene.add(g);
    kit.box(g, [SEG + 0.05, 0.5, DW], 0, [0, DY - 0.5, 0], { material: roadMat });
    for (const s of [-1, 1]) {
      SB(g, [SEG + 0.05, 0.45, 0.45], [0, DY - 0.7, s * (DW / 2 - 0.2)]);
      SB(g, [SEG + 0.05, 0.45, 0.45], [0, DB, s * (DW / 2 - 0.2)]);
      const d = kit.rod(g, [-SEG / 2, DB + 0.2, s * (DW / 2 - 0.2)], [SEG / 2, DY - 0.7, s * (DW / 2 - 0.2)], 0.18, 0, { material: steelMat });
      kit.box(g, [SEG + 0.05, 0.7, 0.12], 0xe9e5dc, [0, DY, s * (DW / 2 - 0.1)]);
      if (x % 16 === 0) SB(g, [0.3, DY - DB - 0.5, 0.3], [-SEG / 2, DB, s * (DW / 2 - 0.2)]);
    }
    const brace = [-1, 1].map(s => kit.rod(g, [-SEG / 2, DB + 0.05, s * 4.6], [SEG / 2, DB + 0.05, -s * 4.6], 0.16, 0x7a2f1e));
    const xc = x + SEG / 2;
    const dT = Math.min(Math.abs(xc + XT), Math.abs(xc - XT));
    segs.push({ g, xc, brace, appear: Math.abs(xc) > XA ? 0.1 : 0.15 + dT / 230 * 0.85 });
  }
  const appPiers = [];
  for (let x = -452; x < -XA - 8; x += 24) { const h0 = height(x, 0); appPiers.push(kit.box(scene, [3, DB - h0, 7], P.concrete, [x, h0, 0])); }
  const sus = [];
  for (const s of [-1, 1]) for (let x = -XA + 5; x < XA - 2; x += 5) {
    if (Math.abs(Math.abs(x) - XT) < 3) continue;
    const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.09, 0x6a3a2a); m.castShadow = false; sus.push({ m, x, s });
  }
  const deckCars = [];
  for (let n = 0; n < 46; n++) { const c = miniCar(kit, scene, P.cars[n % 7]); c.scale.setScalar(1.25); const lane = [-3.2, -1.2, 1.2, 3.2][n % 4]; deckCars.push({ c, lane, x0: (n * 47.3) % 820, v: lane > 0 ? 14 + (n % 3) * 2 : -(14 + (n % 3) * 2) }); }
  const wind = []; const rW = rng(12);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [0.18, 0.18, 9 + rW() * 8], 0xffffff, [0, 0, 0], { emissive: 0xffffff, emissiveIntensity: 0.5 }); m.castShadow = false; wind.push({ m, x: -110 + rW() * 180, y: 12 + rW() * 34, o: rW() * 300, v: 70 + rW() * 30 }); }
  const rain = []; const rR = rng(13);
  for (let n = 0; n < 150; n++) { const m = kit.box(scene, [0.07, 2.4, 0.07], 0xd8e2ea, [0, 0, 0]); m.castShadow = false; rain.push({ m, x: -110 + rR() * 110, z: -10 + rR() * 40, o: rR() * 60 }); }
  const arrows = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 3), kit.mat(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.5 })); m.rotation.x = s * Math.PI / 2; scene.add(m); return { m, s }; });
  const lbl27 = L('27 FT', [0, DY + 16, 0], 8);
  const lbl35 = L('+35% STABLE', [-50, DB - 6, 6], 3.6);

  // workers + safety net (S15-S17)
  const NX = -112, NY = 18.4;
  const netGeo = new THREE.PlaneGeometry(56, 18, 40, 12); netGeo.rotateX(-Math.PI / 2);
  const netBase = netGeo.attributes.position.array.slice();
  const net = new THREE.Group(); net.position.set(NX, NY, 0); scene.add(net);
  net.add(new THREE.Mesh(netGeo, new THREE.MeshBasicMaterial({ color: 0x3a3a3a, wireframe: true })));
  const netFill = new THREE.Mesh(netGeo, new THREE.MeshStandardMaterial({ color: 0xc9b98f, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); net.add(netFill);
  for (const s of [-1, 1]) kit.box(net, [56, 0.3, 0.3], 0x555555, [0, 0, s * 9]);
  const workers = [];
  for (let n = 0; n < 7; n++) {
    const p = kit.person(scene, [0, 0, 0], 0.8); kit.box(p, [0.55, 0.22, 0.55], 0xf2c14e, [0, 1.66, 0]);
    workers.push({ p, x: -134 + n * 4.2 + (n === 3 ? 0 : 0), z: n % 2 ? 4.3 : 3.2 });
  }
  const faller = workers[3]; faller.x = -118;
  const impacts = [];
  const tFall = () => T0(16) + 1.1, tWorkerHit = () => T0(16) + 1.75, tGusHit = () => T0(17) + 1.05;
  const lbl19 = L('19 SAVED', [-118, NY + 3.2, 9], 1.5);
  const lblClub = L('HALFWAY TO HELL CLUB', [-118, NY - 2.6, 9], 1.1);
  const netDip = (x, z, t) => { let y = 0; for (const im of impacts) { const d = t - im.t; if (d < 0) continue; const r2 = (x - im.x) ** 2 + (z - im.z) ** 2; y -= im.a * Math.exp(-r2 / 30) * Math.exp(-d * 1.6) * Math.cos(d * 8); } return y; };
  const hop = (t, t1) => { const d = t - t1; return d < 0 ? 0 : 2.4 * Math.exp(-d * 1.8) * Math.abs(Math.sin(d * 5.2)); };

  // Gus
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const bubGus = B('Am I a member?', [0, 0, 0], 1.6);
  const bubNext = B('Next?', [0, 0, 0], 1.7);

  // finale: stripes -> International Orange; titles
  const stripes = stripeTexture();
  const title = L('GOLDEN GATE BRIDGE', [SX + 75, TH + 30, 0], 24);
  const sub = L('San Francisco · 1937', [SX + 75, TH + 7, 0], 11);
  const lblOrange = L('INTERNATIONAL ORANGE', [SX, TH + 14, 0], 6);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showL = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wheelP = (w, t) => { const x = lerp(-290, 290, 0.5 - 0.5 * Math.cos((t - T0(9)) * 0.3 + w.ph * 6 + 2.2)); return V3(x, cableY(x) + 1.3, w.s * CZ); };
  const towerK = t => t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.9, 1.6, ease.out) : t >= T0(8) && t < T0(9) ? lerp(0.04, 1, prog(t, T0(8), D(8) - 0.5, ease.inOut)) : t >= T0(9) ? 1 : 0;
  const swayAmp = t => t < T0(12) ? 0 : t < T0(13) ? 1.3 * prog(t, T0(12), D(12)) : t < T0(14) ? 2.8 : t < T0(14) + 3 ? lerp(2.2, 0.5, prog(t, T0(14), 3)) : 0.35;
  const sway = (x, t) => Math.abs(x) >= XT ? 0 : swayAmp(t) * Math.sin((t - T0(12)) * 2.1) * Math.cos(Math.PI * x / (2 * XT));
  const ferryAt = t => V3(-300 + 8.5 * t, 0.25 * Math.sin(t * 2.2), 150 - 1.6 * t);
  const shipZ = t => t < T0(4) ? lerp(-140, -40, prog(t, T0(2), T0(3) + 1.4 - T0(2), ease.out)) : lerp(-40, 120, prog(t, T0(4) + 1.2, D(4), ease.inOut));
  const SHIP_X = -100;
  const gusP = t => {
    const t1 = tGusHit();
    if (t < t1) { const k = prog(t, T0(17) - 0.05, t1 - T0(17) + 0.05, ease.in); return V3(lerp(-86, -104, k), lerp(38, NY, k), lerp(26, 6.5, k)); }
    return V3(-104, NY + netDip(-104 - NX, 6.5, t) + hop(t, t1), 6.5);
  };
  let curMap = 'none';
  const setSteel = (mode, glow) => {
    if (mode !== curMap) {
      curMap = mode;
      for (const m of [steelMat, cableMat]) {
        m.map = mode === 'stripes' ? stripes : null;
        m.color.setHex(mode === 'stripes' ? 0xffffff : mode === 'orange' ? 0xd2452a : (m === steelMat ? 0xb5673f : 0xa85e3c));
        m.needsUpdate = true;
      }
    }
    const e = mode === 'orange' ? glow : 0; steelMat.emissive.setHex(0xff5a2a); steelMat.emissiveIntensity = e; cableMat.emissive.setHex(0xff5a2a); cableMat.emissiveIntensity = e;
  };

  // ---------------- timeline ----------------
  on(t => {
    // light, sky
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    const storm = t >= T0(14) && t < T0(15) ? 1 : 0;
    hemi.intensity = storm ? 0.95 : 1.5 - 0.5 * gk; sun.intensity = storm ? 1.1 : 2.6;
    const fx = t < T0(1) ? ferryAt(t).x : t < T0(4) ? -120 : t < T0(9) ? SX : t < T0(11) ? -120 : t < T0(12) ? 40 : t < T0(15) ? -40 : t < T0(18) ? -112 : SX;
    focusSun(fx, t < T0(1) ? 150 : t >= T0(11) && t < T0(12) ? -150 : 0);

    // ferry, queue, boats, cargo, sea patch
    const rip = rippleTexture(); rip.offset.set(t * 0.05, -t * 0.11 - (t >= T0(5) && t < T0(6) ? (t - T0(5)) * 0.25 : 0));
    const fp = ferryAt(t); fer.position.copy(fp); fer.rotation.z = 0.05 * Math.sin(t * 1.7); fer.rotation.x = 0.06 * Math.sin(t * 2.3 + 1); fer.rotation.y = 0.12;
    queue.forEach((q, n) => { const creep = Math.max(0, Math.sin(t * 0.9 + n * 0.3)) * 0.6; q.c.position.set(q.x0 + creep + t * 0.4, height(q.x0, q.z) + 0.05, q.z); });
    waiting.forEach((p, n) => { p.position.y = 2.9 + Math.abs(Math.sin(t * 6 + n)) * 0.1; p.rotation.y = Math.sin(t + n) * 0.6; });
    sails.forEach(b => { const x = -300 + (((b.x0 + b.v * t) % 560) + 560) % 560; b.g.position.set(x, Math.sin(t * 1.8 + b.z) * 0.15, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.x = Math.sin(t * 1.3 + b.z) * 0.08; });
    cargo.visible = t >= T0(5); cargo.position.set(-40, 0.1 * Math.sin(t), -420 + (((t - T0(5)) * 13) % 840));
    const seaAt = t < T0(1) ? [fp.x + 10, fp.z - 10] : t < T0(2) ? [lerp(-330, -170, (t - T0(1)) / (T0(2) - T0(1))) + 40, 30] : t < T0(4) ? [SHIP_X, shipZ(t) + 10] : t < T0(5) ? [SX - 50, 60] : t < T0(6) ? [SX, 0] : t >= T0(8) && t < T0(9) ? [SX + 20, 30] : t >= T0(9) && t < T0(11) ? [wheelP(wheels[1], t).x, 25] : t >= T0(11) && t < T0(12) ? [G.x, G.z - 40] : t >= T0(12) && t < T0(13) ? [-50, 40] : t >= T0(18) && t < T0(19) ? [SX + 40, 30] : t >= T0(19) && t < T0(20) ? [SX - 40, 110] : null;
    sea.visible = !!seaAt; if (seaAt) { sea.position.x = seaAt[0]; sea.position.z = seaAt[1]; sea.userData.update(t, t < T0(1) ? 1.4 : 1.0, t >= T0(5) && t < T0(6) ? 3 : 0); }

    gulls.forEach(g => {
      g.g.visible = t < T0(2); if (!g.g.visible) return;
      const a = t * g.w + g.ph, c = ferryAt(t);
      g.g.position.set(c.x + 4 + Math.cos(a) * g.r, g.h + Math.sin(t * 2 + g.ph) * 0.8, c.z + Math.sin(a) * g.r);
      g.g.rotation.y = -a - Math.sign(g.w) * Math.PI / 2; g.wings.forEach(w => (w.rotation.x = Math.sin(t * 13 + g.ph) * 0.7 * w.userData.s));
    });
    // fog
    const fogOn = t < T0(1) || (t >= T0(18) && t < T0(19));
    fogs.forEach((f, n) => {
      f.m.visible = fogOn; if (!fogOn) return;
      if (t < T0(1)) f.m.position.set(fp.x - 90 + f.a * 220 + t * 14, 2 + f.b * 12, fp.z + 55 + f.c * 120);
      else { const z = -160 + ((f.c * 320 + (t - T0(18)) * 26) % 320); f.m.position.set(SX - 110 + f.a * 220, 8 + f.b * 45, z); }
    });
    fogMat.opacity = t < T0(1) ? 0.4 : 0.5 * prog(t, T0(18) + 3.0, 1.2);

    // S1-S4 naive piers
    piers.forEach(p => {
      const ap = T0(1) + 0.2 + p.n * 0.17, sink = prog(t, T0(4) + 0.1, 1.2, ease.in);
      p.g.visible = t >= ap && t < T0(4) + 1.4;
      if (p.g.visible) { const k = prog(t, ap, 0.45, ease.back); p.g.position.y = lerp(-14, 0, k) - 16 * sink; }
    });
    showL(xLbl, t, T0(3) + 1.6, T0(4));
    // warship
    ship.visible = t >= T0(2) - 0.05 && t < T0(5);
    ship.position.set(SHIP_X, 0.15 * Math.sin(t * 1.5), shipZ(t)); ship.rotation.z = 0.03 * Math.sin(t * 1.2);
    honk.position.set(SHIP_X + 1, 8, shipZ(t) + 10); showL(honk, t, T0(3) + 0.3, T0(4));

    // towers
    towers.forEach(tw => {
      const k = towerK(t);
      tw.g.visible = k > 0.01; tw.g.scale.y = Math.max(0.01, k);
      tw.crHold.visible = t >= T0(8) && t < T0(9) + 0.05;
      if (tw.crHold.visible) { tw.crHold.position.y = (TH - 2) * 1; tw.crHold.scale.y = 0.28 / Math.max(0.05, k); tw.crHold.rotation.y = t * 0.8; }
    });
    showL(lbl746, t, T0(8) + 2.2, T0(9));
    // concept dashes + dims
    dashes.forEach((m, n) => { const a = T0(4) + 1.4 + n * 0.025; m.visible = t >= a && t < T0(5); });
    kit.growRod(dim220, t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 2.6, 0.6) : 0);
    showL(lbl4200, t, T0(4) + 2.1, T0(5));
    showL(lbl220, t, T0(4) + 3.1, T0(5));

    // S5 site, trestle, current streaks
    trestle.visible = t >= T0(5) && t < T0(12);
    trestleCar.position.set(lerp(SF_SHORE - 2, SX - 12, ((t * 0.12) % 1)), 4.3, 16);
    streaks.forEach(s => { s.m.visible = t >= T0(5) && t < T0(6); if (s.m.visible) s.m.position.set(s.x, s.y, -70 + ((s.o + t * s.v) % 140)); if (Math.hypot(s.x - SX, s.m.position.z) < RING + 1) s.m.visible = false; });
    showL(lbl1100, t, T0(5) + 0.5, T0(5) + 2.9);
    showL(lblKnots, t, T0(5) + 3.1, T0(6));

    // S6-S7 cofferdam
    const rise = prog(t, T0(6) - 0.15, 0.6, ease.out);
    fender.visible = t >= T0(6); fender.position.y = lerp(-18, 0.5, rise);     // walls top at y≈+3
    const drain = prog(t, T0(7) + 0.2, 1.8, ease.inOut);
    inWater.visible = drain < 0.98 || t < T0(7); inWater.position.y = lerp(-0.6, -13.6, t >= T0(7) ? drain : 0);
    const pour = prog(t, T0(7) + 2.0, D(7) - 2.0, ease.inOut);
    const fillTop = t >= T0(8) ? 2 : t >= T0(7) ? lerp(-14, 2, pour) : -14;
    fill.visible = t >= T0(7) + 2.0; fill.scale.y = Math.max(0.01, fillTop + 14); fill.position.y = -14 + (fillTop + 14) / 2;
    const pumping = t >= T0(7) && t < T0(7) + 2.1;
    hose.visible = hose2.visible = pumping;
    spray.forEach((m, n) => { m.visible = pumping; if (!pumping) return; const u = ((t * 1.6 + n / spray.length) % 1); m.position.set(SX + 17 + u * 10, 2.5 + 5 * u - 9 * u * u, 17 + u * 10); });
    chute.visible = t >= T0(7) + 2.0 && t < T0(8);
    towers[0].g.position.y = 2;

    // S9-S11 cables
    const thick = t < T0(10) ? 0.3 : lerp(0.3, 1, prog(t, T0(10) + 0.3, D(10) - 0.5, ease.inOut));
    cables.forEach(m => { m.visible = t >= T0(9); m.scale.x = m.scale.z = thick; });
    catwalks.forEach(m => (m.visible = t >= T0(9) && t < T0(12)));
    wheels.forEach(w => {
      w.w.visible = t >= T0(9) && t < T0(11);
      w.w.position.copy(wheelP(w, t)); w.w.rotation.y = Math.PI / 2; w.w.rotation.x = t * 9;
    });
    showL(lblWires, t, T0(10) + 2.0, T0(11)); { const w = wheelP(wheels[1], t); lblWires.position.set(w.x + 4, w.y + 1.8, w.z); }
    // globe
    globe.visible = wrap.visible = t >= T0(11) && t < T0(12); globe.rotation.y = t * 1.2;
    kit.growRod(wireIn, t >= T0(11) && t < T0(12) ? prog(t, T0(11), 0.6, ease.out) : 0);
    wrapGeo.setDrawRange(0, Math.floor(prog(t, T0(11) + 0.5, D(11) - 0.9, ease.inOut) * wrapGeo.index.count / 3) * 3);
    showL(lbl80k, t, T0(11) + 0.4, T0(12));
    showL(lbl3x, t, T0(11) + 2.2, T0(12));

    // S12+ deck
    segs.forEach(sg => {
      const a = T0(12) + sg.appear;
      sg.g.visible = t >= a; if (!sg.g.visible) return;
      const k = prog(t, a, 0.35, ease.out); sg.g.scale.set(Math.max(0.01, k), 1, 1);
      sg.g.position.z = sway(sg.xc, t);
      sg.brace.forEach((r, n) => kit.growRod(r, t >= T0(14) ? clamp(prog(t, T0(14) + 0.6 + Math.abs(sg.xc + 60) / 140, 0.5)) : 0));
    });
    appPiers.forEach(m => (m.visible = t >= T0(12)));
    sus.forEach(s => {
      s.m.visible = t >= T0(12) + segs[Math.min(segs.length - 1, Math.max(0, Math.floor((s.x + 460) / SEG)))].appear + 0.2;
      if (s.m.visible) setRod(s.m, V3(s.x, DY + 0.2, s.s * (DW / 2 - 0.2) + sway(s.x, t)), V3(s.x, cableY(s.x), s.s * CZ));
    });
    deckCars.forEach(c => {
      c.c.visible = t >= T0(12) + 1.3; if (!c.c.visible) return;
      const x = -440 + (((c.x0 + c.v * t) % 800) + 800) % 800;
      c.c.position.set(x, DY, c.lane + sway(x, t)); c.c.rotation.y = c.v > 0 ? 0 : Math.PI;
    });
    wind.forEach(w => { w.m.visible = t >= T0(12) && t < T0(15); if (w.m.visible) w.m.position.set(w.x, w.y, -90 + ((w.o + t * w.v) % 180)); });
    rain.forEach(r => { r.m.visible = storm > 0; if (r.m.visible) r.m.position.set(r.x, 50 - ((r.o + t * 40) % 50), r.z); });
    arrows.forEach(a => { const on = t >= T0(13) + 0.3 && t < T0(14); a.m.visible = on; if (on) { const sw = sway(0, t); a.m.position.set(0, DY + 3, sw + a.s * (DW / 2 + 4)); a.m.scale.setScalar(0.7 + 0.5 * Math.max(0, a.s * Math.sin((t - T0(12)) * 2.1))); } });
    showL(lbl27, t, T0(13) + 1.2, T0(14));
    lbl27.position.z = sway(0, t);
    showL(lbl35, t, T0(14) + 3.6, T0(15));

    // S15-S17 workers, net, Gus
    impacts.length = 0; impacts.push({ x: faller.x - NX, z: 6.8, t: tWorkerHit(), a: 2.4 }, { x: -104 - NX, z: 6.5, t: tGusHit(), a: 1.4 });
    const netOn = t >= T0(15) && t < T0(18);
    net.visible = netOn;
    if (netOn) { const a = netGeo.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 1] = netBase[i + 1] + netDip(netBase[i], netBase[i + 2], t) * Math.min(1, (9 - Math.abs(netBase[i + 2])) / 3) * Math.min(1, (28 - Math.abs(netBase[i])) / 6); netGeo.attributes.position.needsUpdate = true; }
    workers.forEach((w, n) => {
      w.p.visible = t >= T0(15) && t < T0(18);
      if (!w.p.visible) return;
      if (w === faller && t >= tFall()) {
        const k = clamp((t - tFall()) / (tWorkerHit() - tFall()));
        if (k < 1) { w.p.position.set(w.x, lerp(DY, NY, k * k) + 1.2 * Math.sin(k * Math.PI) * (1 - k), lerp(w.z, 6.8, k)); w.p.rotation.z = k * 1.4; }
        else { w.p.position.set(w.x, NY + netDip(w.x - NX, 6.8, t) + hop(t, tWorkerHit()), 6.8); w.p.rotation.z = 1.4 - 0.3 * Math.sin((t - tWorkerHit()) * 5); }
      } else { w.p.position.set(w.x + Math.sin(t * 0.8 + n) * 0.5, DY + Math.abs(Math.sin(t * 7 + n * 1.3)) * 0.12, w.z); w.p.rotation.z = 0; w.p.rotation.y = Math.sin(t * 2 + n); }
    });
    showL(lbl19, t, T0(16) + 3.3, T0(17));
    showL(lblClub, t, T0(16) + 4.1, T0(17));
    let gusOn = false;
    if (t >= T0(17) - 0.05 && t < T0(18)) { gusOn = true; gus.position.copy(gusP(t)); gus.rotation.set(0, 2.3, t < tGusHit() ? -0.5 : 0); gus.userData.flap(t, t < tGusHit() - 0.15 || hop(t, tGusHit()) > 0.4); }
    else if (t >= T0(20) - 0.05) {
      gusOn = true; const k = prog(t, T0(20) - 0.05, 0.9, ease.out);
      gus.position.set(towerTop.x + lerp(-14, 0, k), TH + 1.4 + lerp(9, 0, k), towerTop.z + lerp(10, 0, k)); gus.rotation.set(0, -0.6 + Math.sin(t * 2.5) * 0.25 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    const gp = gus.position; bubGus.position.set(gp.x - 0.4, gp.y + 2.2, gp.z); showL(bubGus, t, T0(17) + 1.7, T0(18));
    bubNext.position.set(towerTop.x - 0.3, TH + 4.2, towerTop.z); showL(bubNext, t, T0(20) + 0.7, 1e9);

    // S18 colour
    const mode = t < T0(18) + 0.4 ? 'primer' : t < T0(18) + 2.9 ? 'stripes' : 'orange';
    setSteel(mode, mode === 'orange' ? 0.35 * Math.max(0, 1 - (t - T0(18) - 2.9) / 1.4) + 0.06 : 0);
    if (mode === 'stripes') stripes.offset.y = t * 0.6;
    showL(lblOrange, t, T0(18) + 3.2, T0(19));
    // S19-S20 titles
    showL(title, t, T0(19) + 0.7, T0(20));
    showL(sub, t, T0(19) + 1.3, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.15, drift: 0.3 }));
  dir.follow(0, (t, u) => { const f = ferryAt(t), a = lerp(-2.7, -0.35, u), r = lerp(15, 11.5, u); return { pos: [f.x + Math.cos(a) * r, 3 + 1.5 * u, f.z + Math.sin(a) * r], look: [f.x + 3, 2.6, f.z] }; })
    .follow(T0(1), (t, u) => { const x = lerp(-335, -175, u); return { pos: [x, 9 + 2 * u, 17 - 3 * u], look: [x + 40, 4, -2] }; })
    .follow(T0(2), (t, u) => { const z = shipZ(t); return { pos: [SHIP_X + lerp(26, 19, u), lerp(7, 11, u), z - lerp(12, 2, u)], look: [SHIP_X - 4, 4, z + lerp(18, 34, u)] }; })
    .add({ t0: T0(4), from: { pos: [-330, 14, 70], look: [-150, 32, 0] }, to: { pos: [-268, 30, 100], look: [-100, 34, 0] }, drift: 0.4, push: 0.1 })
    .add({ t0: T0(5), from: { pos: [SX + 26, 6, 34], look: [SX - 10, 1, 4] }, to: { pos: [SX - 6, 9, 40], look: [SX - 30, 2, 6] }, drift: 0.85 })
    .add({ t0: T0(6), orbit: { center: [SX, -4, 0], radius: 28, radius2: 21, height: 25, height2: 17, a0: 0.4, a1: 3.0, lookY: 0 }, push: 0 })
    .follow(T0(8), (t, u) => { const top = 2 + (TH - 2) * towerK(t), a = lerp(0.35, 1.25, u); return { pos: [SX + Math.sin(a) * 30, Math.max(4, top - 3), Math.cos(a) * 30], look: [SX, top + 3, 0] }; })
    .follow(T0(9), (t, u) => { const w = wheelP(wheels[1], t), a = lerp(-1.6, 0.9, u), r = lerp(12, 9, u); return { pos: [w.x + Math.sin(a) * r, w.y + 5, w.z + Math.cos(a) * r], look: [w.x + 3, w.y - 1, w.z] }; })
    .add({ t0: T0(11), orbit: { center: G.toArray(), radius: 54, radius2: 46, height: 2, height2: 12, a0: Math.PI + 0.9, a1: Math.PI - 0.15, lookY: -2 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [-82, 12, 42], look: [-30, 23, 0] }, to: { pos: [-30, 15, 36], look: [30, 24, 0] }, drift: 0.5 })
    .add({ t0: T0(13), from: { pos: [-62, 62, 58], look: [0, DY, 0] }, to: { pos: [28, 58, 52], look: [8, DY, 0] }, drift: 0.15, push: 0.08 })
    .add({ t0: T0(14), from: { pos: [-112, 10, 22], look: [-68, DB, 0] }, to: { pos: [-60, 12, 20], look: [-10, DB, 0] }, drift: 0.15, push: 0 })
    .add({ t0: T0(15), from: { pos: [-131, 28, 17], look: [-120, 22.5, 4] }, to: { pos: [-113, 22.5, 18], look: [-118, 19, 6.5] }, drift: 0.2, push: 0.05 })
    .follow(T0(17), (t, u) => { const g = gusP(t); return { pos: [g.x + lerp(6, 3.5, u), lerp(23, 21, u), g.z + lerp(9, 6.5, u)], look: [lerp(g.x, -104, 0.5), g.y + 0.6, g.z] }; })
    .add({ t0: T0(18), orbit: { center: [SX, 34, 0], radius: 110, radius2: 92, height: -14, height2: 2, a0: 1.05, a1: 0.35, lookY: 6 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [SX - 120, 30, 170], look: [SX + 10, 50, 0] }, to: { pos: [SX + 30, 52, 190], look: [SX + 70, 52, 0] }, ease: ease.inOut, drift: 0.2, push: 0 })
    .follow(T0(20), (t, u) => { const c = towerTop, a = 0.4 + 2.2 * u, r = lerp(9, 6.5, u); return { pos: [c.x + Math.sin(a) * r, TH + 5 - 0.6 * u, c.z + Math.cos(a) * r], look: [c.x, TH + 2.6, c.z] }; });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([T0(2), at(/^4$/, T0(4)), at(/^220/, T0(4)), at(/^1$/, T0(5)), at(/^746/, T0(8)), T0(9), at(/^27$/, T0(10)), at(/^80$/, T0(11)), at(/^27/, T0(13)), at(/^35/, T0(14)), at(/^19$/, T0(16)), T0(19) + 0.7]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.3, T0(4) + 2.1, T0(4) + 3.1, T0(5) + 0.5, T0(5) + 3.1, T0(8) + 2.2, T0(10) + 2.0, T0(11) + 0.4, T0(11) + 2.2, T0(13) + 1.2, T0(14) + 3.6, T0(16) + 3.3, T0(16) + 4.1, T0(17) + 1.7, T0(18) + 3.2, T0(19) + 0.7, T0(20) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.6, type: 'thud' }, { t: T0(6) + 0.6, type: 'thud' }, { t: tWorkerHit(), type: 'thud' }, { t: tGusHit(), type: 'thud' }, { t: T1(8) - 0.4, type: 'ding' }, { t: T0(18) + 2.9, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`golden gate: ${segs.length} deck segments, ${sus.length} suspenders, ${cables.length} cable segs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

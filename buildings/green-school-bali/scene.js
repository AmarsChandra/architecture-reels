// Green School Bali (Heart of School) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, bambooTexture, thatchTexture, culmGeo, culm, spiralRoofGeo, spiralEdgeGeo, palm, scooter, baliHouse } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- materials ----------------
  const bTex = bambooTexture(), gTex = bambooTexture('#9bb44f', '#56702c'), thTex = thatchTexture();
  const bambooMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.6 });
  const growMat = new THREE.MeshStandardMaterial({ map: bambooTexture('#a9c94e', '#4f6a2a'), roughness: 0.55 });
  const groveMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.7 });
  const treatedMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.5, color: 0xf3ecd8 });
  const jointMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.6, transparent: true });
  const thatchMat = new THREE.MeshStandardMaterial({ map: thTex, roughness: 0.95, side: THREE.DoubleSide });
  const stoneMat = kit.mat(0x8d8a84), mudMat = kit.mat(0x6e5234);
  const deckMat = kit.mat(0xc9a46a, { unique: true, emissive: 0xffc35a, emissiveIntensity: 0 });

  // ---------------- world: jungle valley, river, rice terraces, village, road ----------------
  kit.plane(scene, [3000, 3000], 0x7fae5a, [0, 0, 0]);
  kit.water(scene, [3000, 40], [0, -2.4, -175]);
  for (let k = 0; k < 5; k++) kit.box(scene, [260, 0.6, 12], [0x9ccf7a, 0x8cc36a][k % 2], [0, -0.6 - k * 0.35, -98 - k * 13]); // terraces
  kit.plane(scene, [3000, 9], 0x5d6166, [0, 0.03, 112]);                                              // village road
  for (let x = -600; x < 600; x += 10) kit.box(scene, [4, 0.03, 0.3], 0xf4f2ec, [x, 0.04, 112]);
  kit.plane(scene, [70, 4], 0xb8956a, [-115, 0.02, 0]);                                              // grove footpath
  kit.plane(scene, [60, 4], 0xb8956a, [-55, 0.02, 0]);
  kit.plane(scene, [90, 70], 0xbf9e72, [110, 0.02, 40]);                                             // workshop yard
  const site = new THREE.Mesh(new THREE.CircleGeometry(40, 40), kit.mat(0xb8956a)); site.rotation.x = -Math.PI / 2; site.position.set(0, 0.025, 2); site.receiveShadow = true; scene.add(site);
  const rv = rng(31);
  for (let n = 0; n < 34; n++) baliHouse(kit, scene, [180 + (n % 6) * 26 + rv() * 6, 70 + Math.floor(n / 6) * 22 - 120 + rv() * 5], rv() * 0.3, 0.9 + rv() * 0.3);
  for (let n = 0; n < 12; n++) baliHouse(kit, scene, [-260 + n * 34, 132 + rv() * 6], 0, 1);
  const rT = rng(5);
  const freeOf = (x, z) => !(Math.hypot(x, z - 2) < 46 || (x > 60 && x < 160 && z > -70 && z < 80) || (x < -60 && x > -245 && Math.abs(z) < 70) || Math.abs(z - 112) < 8);
  for (let i = 0; i < 260; i++) { const x = -320 + rT() * 640, z = -80 + rT() * 260; if (!freeOf(x, z)) continue; (rT() < 0.4 ? palm(kit, scene, [x, 0, z], 0.9 + rT() * 0.5, i) : kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.6)); }
  // road traffic
  const traffic = [];
  for (let n = 0; n < 14; n++) {
    const sc = n % 4 === 3 ? kit.car(scene, [0, 0, 0], P.cars[n % 7]) : scooter(kit, scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff][n % 4]);
    traffic.push({ g: sc, v: (n % 2 ? 1 : -1) * (7 + (n % 3) * 2), x0: n * 63, z: 112 + (n % 2 ? -2 : 2) });
  }
  on(t => traffic.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));

  // ---------------- bamboo grove (instanced, swaying) ----------------
  const GROVE = [];
  const rg = rng(77);
  const addClump = (cx, cz, n) => { for (let k = 0; k < n; k++) { const a = rg() * 6.28, rr = rg() * 1.1; GROVE.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr, h: 9 + rg() * 8, lean: 0.04 + rg() * 0.16, la: Math.atan2(Math.sin(a), Math.cos(a)) + (rg() - 0.5) * 0.6, ph: rg() * 6 }); } };
  for (let i = 0; i < 130; i++) { const x = -240 + rg() * 155, z = -62 + rg() * 124; if (Math.abs(z) < 6.5) continue; addClump(x, z, 5 + Math.floor(rg() * 6)); }
  for (let x = -240; x < -88; x += 5.5 + rg() * 3) for (const sz of [1, -1]) addClump(x + rg() * 2, sz * (4.6 + rg() * 2.2), 4 + Math.floor(rg() * 4));
  const gH = 14, gGeo = culmGeo(gH, 0.13, 6);
  const groveMesh = new THREE.InstancedMesh(gGeo, groveMat, GROVE.length); groveMesh.castShadow = true; groveMesh.receiveShadow = true; scene.add(groveMesh);
  const leafMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x6fa24a), GROVE.length); leafMesh.castShadow = true; scene.add(leafMesh);
  const dm = new THREE.Object3D(), up = V3(0, 1, 0);
  const setGrove = t => {
    GROVE.forEach((c, n) => {
      const sw = Math.sin(t * 1.3 + c.ph) * 0.035 + Math.sin(t * 0.7 + c.x * 0.05) * 0.02;
      dm.position.set(c.x, 0, c.z); dm.rotation.set(Math.sin(c.la) * (c.lean + sw), 0, -Math.cos(c.la) * (c.lean + sw), 'XYZ');
      dm.scale.set(1, c.h / gH, 1); dm.updateMatrix(); groveMesh.setMatrixAt(n, dm.matrix);
      const tip = up.clone().applyEuler(dm.rotation).multiplyScalar(c.h);
      dm.position.set(c.x + tip.x, tip.y, c.z + tip.z); dm.rotation.set(c.ph, c.ph * 2, 0); dm.scale.set(1.6, 1.1, 1.6); dm.updateMatrix(); leafMesh.setMatrixAt(n, dm.matrix);
    });
    groveMesh.instanceMatrix.needsUpdate = true; leafMesh.instanceMatrix.needsUpdate = true;
  };
  setGrove(0);
  on(t => { if (t < T0(2) + 0.1) setGrove(t); });
  // kids walking the grove path + a scooter
  const pathKids = []; for (let n = 0; n < 10; n++) pathKids.push({ p: kit.person(scene, [0, 0, 0], 0.72 + (n % 3) * 0.06), x0: -230 + n * 13, z: (n % 2 ? 1 : -1) * (0.6 + (n % 3) * 0.3), v: 1.2 + (n % 4) * 0.2 });
  const pathScoot = scooter(kit, scene, 0xe86a5c);
  on(t => {
    pathKids.forEach((k, n) => { k.p.position.set(k.x0 + k.v * t, Math.abs(Math.sin(t * 8 + n)) * 0.06, k.z); });
    pathScoot.position.set(-214 + t * 10.5, 0, -1.1);
  });

  // ---------------- S1: culms that shoot up ----------------
  const GR = V3(-74, 0, 24);
  const growers = [];
  for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(); g.position.set(GR.x + (k % 3) * 1.1 - 1.1 + (k > 2 ? 0.5 : 0), 0, GR.z + (k > 2 ? -1.1 : 0)); scene.add(g);
    const h = 11 + k * 0.8;
    const m = new THREE.Mesh(culmGeo(h, 0.22), growMat); m.castShadow = true; g.add(m);
    const sheath = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 8), kit.mat(0x8a6a3a)); sheath.position.y = h + 0.4; g.add(sheath);
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), kit.mat(0x6fa24a)); lf.position.y = h + 0.6; g.add(lf);
    growers.push({ g, h, lf, d: k * 0.18 });
  }
  const worker1 = kit.person(scene, [GR.x + 2.2, 0, GR.z + 1.6], 1);
  kit.box(scene, [0.8, 0.05, 0.6], 0xd9c184, [GR.x + 2.2, 1.78, GR.z + 1.6]);       // worker hat
  const lblGrow = kit.label(scene, '≈ 1 m A DAY', [GR.x + 0.5, 13.4, GR.z], 1.2); lblGrow.visible = false;

  // ---------------- workshop yard: naive nailed shed (S2-S5) ----------------
  const SH = V3(92, 0, 40);
  const shed = new THREE.Group(); shed.position.copy(SH); scene.add(shed);
  const shedParts = [];
  const sp = (a, b, r = 0.11) => { const m = culm(shed, a, b, r, bambooMat); m.userData.final = m.position.clone(); shedParts.push(m); return m; };
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2], [0, -2], [0, 2]]) sp([x, 0, z], [x, 3, z]);
  for (const z of [-2, 2]) sp([-3.3, 3, z], [3.3, 3, z]);
  for (const x of [-3, 3]) sp([x, 3, -2.3], [x, 3, 2.3]);
  for (const x of [-3, -1.5, 0, 1.5, 3]) { sp([x, 3, -2.2], [x, 4.6, 0]); sp([x, 3, 2.2], [x, 4.6, 0]); }
  sp([-3.3, 4.6, 0], [3.3, 4.6, 0]);
  const nails = [];
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2], [0, 2], [0, -2]]) { const n = kit.box(shed, [0.06, 0.06, 0.35], 0x9aa1a8, [x, 2.97, z + (z > 0 ? 0.25 : -0.25)]); n.visible = false; nails.push(n); }
  const hammerGuy = kit.person(scene, [SH.x + 3.6, 0, SH.z + 2.8], 1);
  const hamPiv = new THREE.Group(); hamPiv.position.set(SH.x + 3.45, 1.35, SH.z + 2.7); scene.add(hamPiv);
  kit.box(hamPiv, [0.06, 0.06, 0.6], 0x7a5a3a, [0, 0, 0.3]); kit.box(hamPiv, [0.2, 0.14, 0.14], 0x555b61, [0, -0.07, 0.6]);
  const ladder = new THREE.Group(); scene.add(ladder); ladder.position.set(SH.x + 3.5, 0, SH.z + 2.5);
  // beetles on the shed (S5)
  const BEET = 90, beetMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), kit.mat(0x2b1d12, { roughness: 0.3 }), BEET);
  beetMesh.castShadow = true; shed.add(beetMesh); beetMesh.visible = false;
  const postXZ = [[-3, -2], [3, -2], [-3, 2], [3, 2], [0, -2], [0, 2]];

  // ---------------- S4: the split pole demo ----------------
  const SP = V3(110, 0, 62);
  for (const x of [-1.6, 1.6]) { kit.box(scene, [0.12, 0.85, 0.9], 0x7a5a3a, [SP.x + x, 0, SP.z]); }
  const splitG = new THREE.Group(); splitG.position.set(SP.x, 0.85 + 0.3, SP.z); scene.add(splitG);
  const halves = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.y = -0.3; splitG.add(piv);
    const geo = new THREE.CylinderGeometry(0.3, 0.3, 4.6, 16, 1, true, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 4.6 / 0.45);
    const mat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.6, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat); m.rotation.z = Math.PI / 2; m.position.y = 0.3; m.castShadow = true; piv.add(m);
    for (const x of [-1.8, -0.9, 0.9, 1.8]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.29, 16, s > 0 ? 0 : Math.PI, Math.PI), kit.mat(0xd9c184)); d.material.side = THREE.DoubleSide; d.rotation.y = Math.PI / 2; d.position.set(x, 0.3, 0); piv.add(d); }
    halves.push({ piv, s });
  }
  const crack = kit.box(splitG, [4.4, 0.03, 0.05], 0xff3b2e, [0, 0.3, 0], { unique: true, emissive: 0xff2010, emissiveIntensity: 1.2 }); crack.visible = false;
  const bigNail = new THREE.Group(); splitG.add(bigNail);
  kit.box(bigNail, [0.05, 0.6, 0.05], 0x9aa1a8, [0, 0, 0]); kit.box(bigNail, [0.18, 0.04, 0.18], 0x9aa1a8, [0, 0.6, 0]);
  const splitHam = new THREE.Group(); splitG.add(splitHam);
  kit.box(splitHam, [0.08, 0.9, 0.08], 0x7a5a3a, [0, 0, 0]); kit.box(splitHam, [0.36, 0.2, 0.2], 0x555b61, [0, 0.9, 0]);
  const lblSplit = kit.label(scene, 'CRACK!', [SP.x - 0.2, 2.75, SP.z], 0.55, { color: '#ff5a3d', stroke: '#ffffff' }); lblSplit.visible = false;

  // ---------------- S6-S7: boron salt tank ----------------
  const TK = V3(132, 0, 30);
  kit.box(scene, [13, 1.3, 0.3], 0xbfbab0, [TK.x, 0, TK.z - 1.45]); kit.box(scene, [13, 1.3, 0.3], 0xbfbab0, [TK.x, 0, TK.z + 1.45]);
  kit.box(scene, [0.3, 1.3, 3.2], 0xbfbab0, [TK.x - 6.5, 0, TK.z]); kit.box(scene, [0.3, 1.3, 3.2], 0xbfbab0, [TK.x + 6.5, 0, TK.z]);
  const liquid = kit.box(scene, [12.8, 0.05, 2.6], 0x6fc6e0, [TK.x, 1.05, TK.z], { unique: true, roughness: 0.2, transparent: true, opacity: 0.6 });
  const tankPoles = [];
  for (let k = 0; k < 7; k++) { const m = culm(scene, [TK.x - 6, 0, TK.z - 0.95 + k * 0.32], [TK.x + 6, 0, TK.z - 0.95 + k * 0.32], 0.13, bambooMat); tankPoles.push({ m, y0: 2.6 + (k % 2) * 0.3, z: TK.z - 0.95 + k * 0.32 }); }
  const tankWorkers = [kit.person(scene, [TK.x - 7.2, 0, TK.z + 0.6]), kit.person(scene, [TK.x + 7.2, 0, TK.z - 0.4]), kit.person(scene, [TK.x + 2, 0, TK.z - 2.6])];
  const bubbles = []; const rb = rng(9);
  for (let n = 0; n < 90; n++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09 + rb() * 0.08, 8, 6), kit.mat(0xe8f8ff, { roughness: 0.1 })); scene.add(b); bubbles.push({ b, x: TK.x - 6 + rb() * 12, z: TK.z - 1.2 + rb() * 2.4, ph: rb(), v: 0.8 + rb() }); }
  const lblBoron = kit.label(scene, 'BORON SALT', [TK.x - 1.0, 4.4, TK.z], 1.0); lblBoron.visible = false;
  const lblWeeks = kit.label(scene, '≈ 2 WEEKS', [TK.x + 1.5, 4.4, TK.z], 1.0); lblWeeks.visible = false;

  // ---------------- S8: drying rack + Gus ----------------
  const RK = V3(134, 0, 48);
  for (const x of [-2.4, 2.4]) { culm(scene, [RK.x + x, 0, RK.z - 0.8], [RK.x + x, 1.7, RK.z], 0.07, bambooMat); culm(scene, [RK.x + x, 0, RK.z + 0.8], [RK.x + x, 1.7, RK.z], 0.07, bambooMat); }
  for (let k = 0; k < 5; k++) culm(scene, [RK.x - 3.2, 1.72, RK.z - 0.5 + k * 0.25], [RK.x + 3.2, 1.72, RK.z - 0.5 + k * 0.25], 0.11, treatedMat);
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const GUSP = V3(RK.x + 0.3, 1.83, RK.z + 0.5);
  const bleh = kit.bubble(scene, 'Bleh! Salty!', [0, 0, 0], 0.55); bleh.visible = false;

  // ---------------- S9-S11: pavilion (rain, footings, alang-alang roof) ----------------
  const PV = V3(88, 0, -40);
  const mud = new THREE.Mesh(new THREE.CircleGeometry(9, 32), mudMat); mud.rotation.x = -Math.PI / 2; mud.position.set(PV.x, 0.04, PV.z); mud.receiveShadow = true; scene.add(mud);
  const pvPoles = [], footings = [], rots = [];
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + 0.3, x = PV.x + Math.cos(a) * 3, z = PV.z + Math.sin(a) * 3;
    const g = new THREE.Group(); g.position.set(x, -0.3, z); scene.add(g);
    const m = new THREE.Mesh(culmGeo(5.3, 0.17), bambooMat); m.castShadow = true; g.add(m);
    const rot = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.19, 1, 10), kit.mat(0x3b3a26, { roughness: 1 })); rot.geometry.translate(0, 0.5, 0); g.add(rot); rots.push(rot);
    pvPoles.push(g);
    const f = new THREE.Group(); f.position.set(x, -0.8, z); scene.add(f);
    kit.box(f, [0.9, 0.5, 0.9], 0x8d8a84, [0, 0, 0]); kit.box(f, [0.6, 0.3, 0.6], 0xcfcac0, [0, 0.5, 0]);
    footings.push(f);
  }
  const ringBeam = new THREE.Group(); scene.add(ringBeam);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3, b = a + Math.PI / 3; culm(ringBeam, [Math.cos(a) * 3, 0, Math.sin(a) * 3], [Math.cos(b) * 3, 0, Math.sin(b) * 3], 0.12, bambooMat); }
  const RR = 6.6, RH = 4.2;
  const roof = new THREE.Group(); scene.add(roof);
  const roofCone = new THREE.Mesh(new THREE.ConeGeometry(RR, RH, 28, 1, true), thatchMat); roofCone.position.y = RH / 2; roofCone.castShadow = true; roof.add(roofCone);
  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.6, 20, 1, true), thatchMat); roofCap.position.y = RH - 0.4; roofCap.castShadow = true; roof.add(roofCap);
  const eaveRing = new THREE.Mesh(new THREE.TorusGeometry(RR - 0.1, 0.12, 6, 40), kit.mat(0x8f733e)); eaveRing.rotation.x = Math.PI / 2; roof.add(eaveRing);
  const lblAlang = kit.label(scene, 'ALANG-ALANG GRASS', [PV.x, 13.4, PV.z], 1.6); lblAlang.visible = false;
  const lblFoot = kit.label(scene, 'STONE + CONCRETE', [PV.x + 1.2, 6.9, PV.z + 2.5], 0.85); lblFoot.visible = false;
  const lblRot = kit.label(scene, 'ROT', [PV.x + 2.2, 0.0, PV.z + 3.2], 0.5, { color: '#c6ff7a' }); lblRot.visible = false;
  const pvWorker = kit.person(scene, [PV.x - 4.4, 0, PV.z - 2.6]);
  // rain
  const NR = 900, rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.6, 0.025), new THREE.MeshBasicMaterial({ color: 0xdde9f4, transparent: true, opacity: 0.75, fog: false }), NR);
  rainMesh.castShadow = false; scene.add(rainMesh); rainMesh.visible = false;
  const RD = []; const rr = rng(21); for (let n = 0; n < NR; n++) RD.push({ x: (rr() - 0.5) * 22, z: (rr() - 0.5) * 22, ph: rr(), v: 0.9 + rr() * 0.3 });
  const ripples = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 4, 20), kit.mat(0xa58a66, { unique: true, transparent: true })); m.rotation.x = Math.PI / 2; m.castShadow = false; scene.add(m); ripples.push({ m, x: PV.x + (rr() - 0.5) * 14, z: PV.z + (rr() - 0.5) * 14, ph: rr() }); }
  // a couple of other finished campus pavilions nearby (context)
  const pavilion = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; kit.box(g, [0.7, 0.45, 0.7], 0x8d8a84, [Math.cos(a) * 3, 0, Math.sin(a) * 3]); const m = new THREE.Mesh(culmGeo(4.8, 0.17), bambooMat); m.position.set(Math.cos(a) * 3, 0.45, Math.sin(a) * 3); m.castShadow = true; g.add(m); }
    const c = new THREE.Mesh(new THREE.ConeGeometry(RR, RH, 28, 1, true), thatchMat); c.position.y = 5.25 + RH / 2; c.castShadow = true; g.add(c);
    kit.box(g, [6, 0.25, 6], 0xc9a46a, [0, 0.45, 0]);
    return g;
  };
  [[60, -20, 1], [70, -62, 0.9], [-46, -36, 1.1], [44, 46, 0.9], [-48, 40, 1]].forEach(([x, z, s]) => pavilion(x, z, s));

  // ---------------- main building: Heart of School ----------------
  const LOBES = [
    { c: V3(-17, 0, 0), R: 12.5, H: 19.5, hc: 13.5, turns: 1.5 },
    { c: V3(0, 0, 6), R: 13.5, H: 23.5, hc: 16, turns: 1.8 },
    { c: V3(17, 0, -1), R: 11.5, H: 17.5, hc: 12, turns: 1.4 },
  ];
  const LV = [1.0, 4.6, 8.2], B0 = 0.5;
  const main = new THREE.Group(); scene.add(main);
  const mainCulms = [];      // {m, final, delay}
  const mfoot = [];
  const addCulm = (a, b, r, mat = bambooMat) => { const m = culm(main, a, b, r, mat); m.userData.final = m.position.clone(); mainCulms.push(m); return m; };
  const footing = (x, z, s = 1) => { const f = kit.box(main, [1.1 * s, B0, 1.1 * s], 0, [x, 0, z], { material: stoneMat }); mfoot.push(f); return f; };
  let lonePole = null, joint = null;
  LOBES.forEach((L, li) => {
    // central twisted cluster
    footing(L.c.x, L.c.z, 2.2);
    for (let k = 0; k < 9; k++) {
      const a = k * Math.PI * 2 / 8, r = k === 8 ? 0 : 0.5, tw = 0.7;
      const m = addCulm([L.c.x + Math.cos(a) * r, B0, L.c.z + Math.sin(a) * r], [L.c.x + Math.cos(a + tw) * r * 0.75, B0 + L.hc, L.c.z + Math.sin(a + tw) * r * 0.75], 0.15);
      if (li === 1 && k === 8) lonePole = m;
    }
    // perimeter bundles (skip the ones inside a neighbouring lobe)
    const Rp = 0.86 * L.R, n = Math.round(2 * Math.PI * Rp / 6.2);
    for (let q = 0; q < n; q++) {
      const a = q * Math.PI * 2 / n + li * 0.2 + Math.PI / 2;
      const x = L.c.x + Math.cos(a) * Rp, z = L.c.z + Math.sin(a) * Rp;
      if (LOBES.some((O, oi) => oi !== li && Math.hypot(x - O.c.x, z - O.c.z) < O.R * 0.9)) continue;
      footing(x, z);
      const isJoint = li === 1 && q === 0;   // front bundle of the middle lobe (a = pi/2 -> +z)
      for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
        const jm = isJoint && dx > 0;
        addCulm([x + dx, B0, z + dz], [x + dx * 0.6, 9.8, z + dz * 0.6], 0.13, jm ? jointMat : bambooMat);
      }
      if (isJoint) joint = V3(x, 0, z);
    }
  });
  // order culms: lone pole first, then by distance from the middle lobe
  const CM = LOBES[1].c;
  const sorted = mainCulms.filter(m => m !== lonePole).sort((a, b) => a.userData.final.distanceTo(CM) - b.userData.final.distanceTo(CM));
  const rf = rng(12);
  sorted.forEach((m, n) => { m.userData.delay = n / sorted.length; const a = rf() * 6.28; m.userData.from = V3(Math.cos(a) * 40, 30 + rf() * 20, Math.sin(a) * 40); });
  lonePole.userData.delay = -1; lonePole.userData.from = V3(0, 0, 0);
  // floors (decks) + railings
  const floors = [];
  LOBES.forEach((L, li) => LV.forEach((y, l) => {
    const r = L.R * [1, 0.93, 0.7][l];
    const f = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 36), deckMat); f.position.set(L.c.x, y - 0.15 + li * 0.005, L.c.z); f.castShadow = f.receiveShadow = true; main.add(f); floors.push(f);
    if (l > 0) { const rail = new THREE.Mesh(new THREE.TorusGeometry(r - 0.2, 0.06, 4, 48), bambooMat); rail.rotation.x = Math.PI / 2; rail.position.y = 1.0 - 0.15; f.add(rail); }
  }));
  // spiral roofs
  const edgeMat = kit.mat(0x5a3f22);
  const spires = LOBES.map((L, li) => {
    const geo = spiralRoofGeo({ R0: L.R + 2.2, y0: 9.6, H: L.H, turns: L.turns });
    const g = new THREE.Group(); g.position.copy(L.c); g.rotation.y = li * 2.1; main.add(g);
    const m = new THREE.Mesh(geo, thatchMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const eg = spiralEdgeGeo(geo); const e = new THREE.Mesh(eg, edgeMat); e.castShadow = true; g.add(e);
    const tip = new THREE.Group(); tip.position.y = L.H; g.add(tip);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const c = culm(tip, [Math.cos(a) * 0.15, -1.2, Math.sin(a) * 0.15], [Math.cos(a + 0.8) * 0.05, 1.6, Math.sin(a + 0.8) * 0.05], 0.06, bambooMat); }
    return { g, m, geo, eg, tip, L };
  });
  // walls that get "skipped" (S17) + breeze streaks + students at desks
  const wallMat = kit.mat(0xf1ebdf, { unique: true });
  const walls = LOBES.map(L => { const w = new THREE.Mesh(new THREE.CylinderGeometry(L.R - 0.1, L.R - 0.1, 3.4, 40, 1, true), wallMat); w.material.side = THREE.DoubleSide; w.position.set(L.c.x, LV[0], L.c.z); w.geometry.translate(0, 1.7, 0); w.castShadow = true; main.add(w); return w; });
  const kids = [], desks = new THREE.Group(); main.add(desks);
  LOBES.forEach((L, li) => [0, 1].forEach(l => {
    const ring = L.R * (l ? 0.62 : 0.55), n = l ? 8 : 10;
    for (let q = 0; q < n; q++) {
      const a = q * Math.PI * 2 / n + li + l, x = L.c.x + Math.cos(a) * ring, z = L.c.z + Math.sin(a) * ring;
      if (LOBES.some((O, oi) => oi !== li && Math.hypot(x - O.c.x, z - O.c.z) < O.R)) continue;
      const d = kit.box(desks, [1.3, 0.7, 0.7], 0xb7864a, [x, LV[l], z]); d.rotation.y = -a;
      const k = kit.person(main, [x - Math.cos(a) * 0.8, LV[l], z - Math.sin(a) * 0.8], 0.72); kids.push(k);
    }
  }));
  const NB = 110, breeze = [];
  const breezeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, fog: false });
  for (let n = 0; n < NB; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.09, 0.09), breezeMat); m.castShadow = false; scene.add(m); breeze.push({ m, y: 1.5 + (n % 9) * 0.9, z: -10 + ((n * 7) % 30), ph: (n * 0.137) % 1, v: 11 + (n % 5) }); }
  // joint detail (S14-S15)
  const JY = LV[1] - 0.45, J = joint;
  const jointG = new THREE.Group(); main.add(jointG);
  const beam = culm(jointG, [J.x - 4.2, JY, J.z + 0.42], [J.x + 0.42, JY, J.z + 0.42], 0.14, jointMat);
  const mortarMat = kit.mat(0x8f9398, { roughness: 1 });
  const plugs = [];
  const plug = (pos, axis, len, r) => { const g = new THREE.CylinderGeometry(r, r, len, 12); const m = new THREE.Mesh(g, mortarMat); m.position.copy(pos); if (axis === 'x') m.rotation.z = Math.PI / 2; jointG.add(m); plugs.push(m); return m; };
  plug(V3(J.x + 0.2, JY, J.z + 0.42), 'x', 0.42, 0.12);                 // beam end internode
  plug(V3(J.x + 0.17 * 0.97, JY, J.z + 0.17 * 0.97), 'y', 0.45, 0.11);  // column culm (front)
  plug(V3(J.x + 0.17 * 0.97, JY, J.z - 0.17 * 0.97), 'y', 0.45, 0.11);  // column culm (back)
  const rod = new THREE.Group(); jointG.add(rod);
  const rodM = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 8), kit.mat(0x6d747c, { metalness: 0.6, roughness: 0.35 })); rodM.rotation.x = Math.PI / 2; rod.add(rodM);
  const nuts = [-0.62, 0.66].map(z => { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 6), kit.mat(0x4d535a, { metalness: 0.6 })); n.rotation.x = Math.PI / 2; n.position.z = z; rod.add(n); return n; });
  const ROD0 = V3(J.x + 0.17, JY, J.z + 0.02);
  const lblRod = kit.label(scene, 'STEEL ROD', [J.x + 0.15, JY + 0.62, J.z + 0.5], 0.17); lblRod.visible = false;
  const lblMortar = kit.label(scene, 'MORTAR', [J.x + 0.2, JY - 0.6, J.z + 0.5], 0.17); lblMortar.visible = false;

  const lbl16 = kit.label(scene, '16 m', [CM.x + 4.6, 18.6, CM.z + 2], 4.2); lbl16.visible = false;
  const dimRod = kit.rod(scene, [CM.x + 2.6, B0, CM.z + 1.5], [CM.x + 2.6, B0 + 16, CM.z + 1.5], 0.09, 0xff6b3d); dimRod.visible = false;
  const lblSpires = kit.label(scene, '3 SPIRES', [0, 37, 2], 4.4); lblSpires.visible = false;
  const lblWalls = kit.label(scene, 'NO WALLS · NO A/C', [LOBES[0].c.x + 2, 9.4, LOBES[0].c.z + 6], 1.25); lblWalls.visible = false;
  const lbl2000 = kit.label(scene, '2,000+ m²', [0, 39, 2], 6.5); lbl2000.visible = false;
  const title = kit.label(scene, 'GREEN SCHOOL', [0, 44, 2], 8.5); title.visible = false;
  const sub = kit.label(scene, 'Heart of School · Bali', [0, 37.2, 2], 4.6); sub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); nextB.visible = false;
  const campusKids = kit.crowd(scene, 40, [-30, 22, 30, 34], 0, 4);

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const stationAt = t => t < T0(2) ? [-150, 0] : t < T0(9) ? [112, 44] : t < T0(12) ? [PV.x, PV.z] : [0, 2];

  // ---------------- timeline ----------------
  on(t => {
    const [sx, sz] = stationAt(t); focusSun(sx, sz);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S1 growth
    growers.forEach(g => { const k = t < T0(1) ? 0.04 : prog(t, T0(1) + 0.15 + g.d, D(1) - 0.6, ease.out); g.g.scale.y = Math.max(0.04, k); g.lf.visible = k > 0.85; });
    showPop(lblGrow, t, at(/meter/i, T0(1), T0(1) + 2) - 0.1, T0(2));

    // S2 shed: poles drop in, nails bang
    shedParts.forEach((m, n) => { const ta = T0(2) + 0.1 + n * 0.09; const k = t < T0(2) ? 1 : prog(t, ta, 0.4, ease.out); m.position.copy(m.userData.final); m.position.y += (1 - k) * 8; m.visible = t >= T0(2) ? t >= ta : false; });
    nails.forEach((n, i) => { n.visible = t >= T0(2) + 1.8 + i * 0.25; });
    const hk = t - (T0(2) + 1.6); hamPiv.rotation.x = hk > 0 && t < T0(5) ? -0.4 - 0.9 * Math.abs(Math.sin(hk * 7)) : -0.4;
    // S5 beetles + slump
    beetMesh.visible = t >= T0(5) && t < T0(6);
    if (beetMesh.visible) {
      for (let b = 0; b < BEET; b++) {
        const [px, pz] = postXZ[b % 6], ph = (b * 0.618) % 1, a = b * 2.4;
        const k = clamp((t - T0(5) - ph * 1.2) * 0.5);
        const y = ((ph * 3 + (t - T0(5)) * (0.35 + (b % 5) * 0.08)) % 3);
        dm.position.set(px + Math.cos(a + t * 0.8) * 0.15, y, pz + Math.sin(a + t * 0.8) * 0.15);
        dm.rotation.set(0, a, 0); dm.scale.setScalar(k < 0.01 ? 0.001 : 1.2); dm.scale.y = 0.7; dm.updateMatrix(); beetMesh.setMatrixAt(b, dm.matrix);
      }
      beetMesh.instanceMatrix.needsUpdate = true;
    }
    const slump = prog(t, T0(5) + 1.6, 2.0, ease.in) * (t < T0(6) ? 1 : 1);
    shed.rotation.z = -0.22 * slump; shed.rotation.x = 0.08 * slump; shed.position.y = -0.25 * slump;

    // S4 split
    const nk = prog(t, T0(4) + 0.2, 0.5, ease.in), sk = prog(t, T0(4) + 1.0, 0.7, ease.back);
    bigNail.position.set(0, 0.32 + 0.9 * (1 - nk) - 0.15 * sk, 0); bigNail.visible = t >= T0(4) - 0.05 && t < T0(5);
    splitHam.position.set(0.05, 1.2 + 0.4 * Math.abs(Math.cos((t - T0(4)) * 8)), 0.0); splitHam.rotation.z = 0.2; splitHam.visible = t >= T0(4) && t < T0(4) + 1.0;
    halves.forEach(h => (h.piv.rotation.x = h.s * 0.95 * sk));
    crack.visible = t >= T0(4) + 0.9 && t < T0(5);
    crack.material.emissiveIntensity = 1 + Math.sin(t * 18) * 0.6;
    showPop(lblSplit, t, T0(4) + 1.0, T0(5));

    // S6-S7 tank
    tankPoles.forEach((p, k) => { const d = prog(t, T0(6) + 0.2 + k * 0.12, 1.4, ease.inOut), u = prog(t, T1(7) - 0.9, 0.8); const y = lerp(p.y0, 0.92, d) + (u * 1.9); p.m.position.y = y; p.m.material = u > 0.1 ? treatedMat : bambooMat; });
    bubbles.forEach(b => { const ph = ((t * b.v + b.ph) % 1); b.b.visible = t >= T0(6) + 0.8 && t < T0(8); b.b.position.set(b.x + Math.sin(t * 3 + b.ph * 9) * 0.05, 0.3 + ph * 0.8, b.z); });
    liquid.material.opacity = 0.55 + Math.sin(t * 5) * 0.05;
    tankWorkers.forEach((w, n) => (w.position.y = Math.abs(Math.sin(t * 4 + n)) * 0.05));
    showPop(lblBoron, t, at(/boron/i, T0(7), T0(7) + 0.8) - 0.1, at(/weeks?/i, T0(7), T0(7) + 2.5) - 0.25);
    showPop(lblWeeks, t, at(/weeks?/i, T0(7), T0(7) + 2.5) - 0.2, T0(8));

    // S8 Gus: fly in, peck, recoil
    gus.visible = (t >= T0(8) && t < T0(9)) || t >= T0(19) + 0.4;
    if (t >= T0(8) && t < T0(9)) {
      const k = prog(t, T0(8), 1.2, ease.out), tp = t - (T0(8) + 1.3), rec = prog(t, T0(8) + 2.6, 0.5, ease.out);
      gus.position.set(GUSP.x + lerp(-5, 0, k) + rec * 0.35, GUSP.y + lerp(4, 0, k) + Math.sin(rec * Math.PI) * 0.5, GUSP.z + lerp(3, 0, k));
      gus.rotation.set(0, Math.PI * 0.15, tp > 0 && tp < 1.3 ? -0.5 * Math.max(0, Math.sin(tp * 10)) : rec * 0.35);
      gus.userData.flap(t, k < 0.98 || (rec > 0.02 && rec < 0.98));
    }
    bleh.position.set(GUSP.x - 0.05, GUSP.y + 0.85, GUSP.z); showPop(bleh, t, at(/salty/i, T0(8), T0(8) + 2.8) - 0.3, T0(9));

    // S9-S11 pavilion
    const lift = prog(t, T0(10) + 0.4, 1.4, ease.back);
    footings.forEach((f, k) => { f.position.y = lerp(-0.85, 0, prog(t, T0(10) + 0.3 + k * 0.08, 1.2, ease.back)); });
    pvPoles.forEach(g => (g.position.y = lerp(-0.3, 0.8, lift)));
    rots.forEach(r => { const k = prog(t, T0(9) + 0.6, D(9) - 0.8, ease.out); r.scale.y = Math.max(0.01, 1.3 * k); r.visible = t >= T0(9) && t < T0(10) + 0.9; });
    showPop(lblRot, t, at(/rots/i, T0(9), T0(9) + 2.4) - 0.1, T0(10));
    lblRot.position.y = 2.3;
    showPop(lblFoot, t, at(/stone/i, T0(10), T0(10) + 2.2) - 0.1, T0(11));
    ringBeam.visible = t >= T0(10) + 1.2; ringBeam.position.set(PV.x, 0.8 + 5.3, PV.z); kit.popScale(ringBeam, prog(t, T0(10) + 1.2, 0.5, ease.back));
    const rd = prog(t, T0(11) + 0.3, 1.1, ease.in); const roofY = 0.8 + 5.3;
    roof.visible = t >= T0(11) + 0.3; roof.position.set(PV.x, roofY + 16 * (1 - rd) + (rd >= 1 ? Math.max(0, Math.sin((t - T0(11) - 1.4) * 9) * 0.25 * (1 - prog(t, T0(11) + 1.4, 0.6))) : 0), PV.z);
    showPop(lblAlang, t, T0(11) + 1.1, T0(11) + 3.6);
    const rainOn = t >= T0(9) && t < T0(12);
    rainMesh.visible = rainOn;
    if (rainOn) {
      const roofDown = t >= T0(11) + 1.4;
      RD.forEach((d, n) => {
        const yTop = 16, y = yTop - (((t * 16 * d.v + d.ph * yTop) % yTop));
        const r = Math.hypot(d.x, d.z), surf = roofY + RH * (1 - r / RR);
        const blocked = roofDown && r < RR && y < surf;
        dm.position.set(PV.x + d.x, y, PV.z + d.z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(blocked ? 0.001 : 1); dm.updateMatrix(); rainMesh.setMatrixAt(n, dm.matrix);
      });
      rainMesh.instanceMatrix.needsUpdate = true;
    }
    ripples.forEach(r => { const k = ((t * 1.3 + r.ph) % 1); r.m.visible = rainOn; r.m.position.set(r.x, 0.08, r.z); r.m.scale.setScalar(0.1 + k * 0.6); r.m.material.opacity = 1 - k; });
    pvWorker.visible = t >= T0(10) && t < T0(12);

    // S12-S13 main: lone pole, culms fly in, footings, floors
    mainCulms.forEach(m => {
      const f = m.userData.final;
      if (m === lonePole) { m.visible = t >= T0(12); m.position.copy(f); return; }
      const ta = T0(13) + 0.1 + m.userData.delay * D(13) * 0.62;
      const k = prog(t, ta, 0.75, ease.out);
      m.visible = t >= ta; m.position.copy(f).addScaledVector(m.userData.from, 1 - k);
    });
    mfoot.forEach((f, n) => { const ta = T0(13) + (n / mfoot.length) * D(13) * 0.5; f.visible = t >= T0(12) && (n === 0 || t >= ta); });
    floors.forEach((f, n) => { const ta = T0(13) + D(13) * 0.62 + (n % 3) * 0.25 + Math.floor(n / 3) * 0.12; f.visible = t >= ta; if (f.visible) f.scale.set(Math.max(0.01, prog(t, ta, 0.5, ease.back)), 1, Math.max(0.01, prog(t, ta, 0.5, ease.back))); });
    vis(dimRod, t, at(/^16|sixteen/i, T0(13), T0(13) + 4.2) - 0.6, T0(14)); if (dimRod.visible) kit.growRod(dimRod, prog(t, at(/^16|sixteen/i, T0(13), T0(13) + 4.2) - 0.6, 0.6, ease.out));
    showPop(lbl16, t, at(/^16|sixteen/i, T0(13), T0(13) + 4.2) - 0.05, T0(14));

    // S14-S15 joint x-ray
    jointG.visible = t >= T0(13) + D(13) * 0.62;
    const xr = t >= T0(14) && t < T0(16) ? prog(t, T0(14) + 0.5, 0.6) * (1 - prog(t, T1(15) - 0.3, 0.3)) : 0;
    jointMat.opacity = 1 - 0.72 * xr; jointMat.depthWrite = xr < 0.3;
    const rk = prog(t, T0(15) + 0.3, 1.2, ease.out);
    rod.visible = t >= T0(15) + 0.3; rod.position.copy(ROD0); rod.position.z += (1 - rk) * 1.6;
    nuts.forEach((n, i) => (n.visible = rk > 0.98 && t >= T0(15) + 1.6 + i * 0.25));
    const mk = prog(t, at(/mortar/i, T0(15), T0(15) + 3) - 0.1, 1.4, ease.out);
    plugs.forEach((p, i) => { p.visible = t >= T0(15) && mk > 0.01 && (xr > 0.2 || t >= T1(15)); const q = clamp(mk * 1.3 - i * 0.15); p.scale.set(1, Math.max(0.01, q), 1); if (i === 0) p.scale.set(1, Math.max(0.01, q), 1); });
    showPop(lblRod, t, at(/bolt/i, T0(15), T0(15) + 1) + 0.2, T0(16));
    showPop(lblMortar, t, at(/mortar/i, T0(15), T0(15) + 3) - 0.1, T0(16));

    // S16 spirals corkscrew up
    spires.forEach((s, i) => {
      const k = t < T0(16) ? 0 : prog(t, T0(16) + 0.15 + i * 0.45, 2.4, ease.out);
      s.g.visible = k > 0.001;
      s.geo.setDrawRange(0, Math.floor(k * s.geo.userData.N) * 6); s.eg.setDrawRange(0, Math.floor(k * s.eg.userData.TS) * 36);
      s.g.rotation.y = i * 2.1 - (1 - k) * 3.2; s.g.scale.set(1, lerp(0.25, 1, k), 1);
      s.tip.visible = k > 0.97;
    });
    showPop(lblSpires, t, at(/spires/i, T0(16), T0(16) + 1.8) - 0.1, T0(17));

    // S17 walls drop away, breeze flows, kids at desks
    walls.forEach((w, i) => { const k = prog(t, T0(17) + 0.5 + i * 0.12, 0.7, ease.in); w.visible = t >= T0(17) - 0.01 && k < 0.999 && t < T0(18); w.scale.y = Math.max(0.01, 1 - k); });
    desks.visible = t >= T0(17); kids.forEach((k, n) => { k.visible = t >= T0(17); k.rotation.y = Math.sin(t * 2 + n) * 0.3; });
    const bOn = t >= T0(17) + 0.9 && t < T0(19);
    breeze.forEach((b, n) => { b.m.visible = bOn; const x = -52 + ((t * b.v / 104 + b.ph) % 1) * 104; b.m.position.set(x, b.y + Math.sin(x * 0.12 + n) * 0.5, b.z + Math.sin(x * 0.07 + n * 2) * 0.8); });
    breezeMat.opacity = 0.75 * (1 - prog(t, T0(18) + 1, 1));
    showPop(lblWalls, t, at(/walls/i, T0(17), T0(17) + 1.5) + 0.1, T0(18));

    // S18 floors glow
    deckMat.emissiveIntensity = t >= T0(18) && t < T0(19) ? 0.35 + 0.35 * Math.sin((t - T0(18)) * 6) : 0;
    showPop(lbl2000, t, at(/^2|thousand/i, T0(18), T0(18) + 0.9) - 0.05, T0(19));
    campusKids.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -30 + (((x0 + 30) + t * (1.1 + (n % 4) * 0.25)) % 60); p.visible = t >= T0(12); });

    // S19-S20 titles + Gus on the tallest spire tip
    showPop(title, t, T0(19) + 0.5, T0(20));
    showPop(sub, t, T0(19) + 1.0, T0(20));
    const tipW = V3(CM.x, LOBES[1].H + 1.62, CM.z);
    if (t >= T0(19) + 0.4) {
      const k = prog(t, T0(19) + 0.4, 2.2, ease.out);
      gus.position.set(tipW.x + lerp(-40, 0, k), tipW.y + lerp(22, 0, k), tipW.z + lerp(30, 0, k)); gus.rotation.set(0, 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.scale.setScalar(0.8); gus.userData.flap(t, k < 0.98);
    } else gus.scale.setScalar(0.55);
    nextB.position.set(tipW.x + 0.3, tipW.y + 1.4, tipW.z); showPop(nextB, t, T0(20) + 0.7, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const lp = lonePole.userData.final;
  dir
    // S0 hook: fast low run down the grove path
    .follow(0, (t, u) => { const x = lerp(-226, -128, ease.linear(u)); return { pos: [x, 2.0 + 0.4 * Math.sin(u * 5), 0.4 * Math.sin(u * 7)], look: [x + 14, 3.2 + 2.5 * u, -1.2 + 2.4 * u] }; })
    // S1 growth: tilt up with the shooting culms
    .follow(T0(1), (t, u) => ({ pos: [GR.x + lerp(3.6, 5.2, u), lerp(1.0, 4.6, u), GR.z + lerp(5.6, 7.8, u)], look: [GR.x, lerp(1.2, 10.2, ease.inOut(u)), GR.z] }))
    // S2-S3 shed, ending close on a nail
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(-1.5, 0.75, k), r = lerp(7.2, 2.6, k), c = [lerp(SH.x, SH.x + 3, k), lerp(SH.z, SH.z + 2, k)];
      return { pos: [c[0] + Math.sin(a) * r, lerp(3.8, 3.3, k), c[1] + Math.cos(a) * r], look: [c[0], lerp(2.2, 2.95, k), c[1]] }; })
    // S4 split pole
    .add({ t0: T0(4), orbit: { center: [SP.x + 0.6, 0, SP.z], radius: 4.6, radius2: 3.1, height: 2.4, height2: 1.9, a0: 0.4, a1: 1.45, lookY: 1.15 }, push: 0, drift: 0 })
    // S5 beetles, shed sags
    .add({ t0: T0(5), orbit: { center: [SH.x, 0, SH.z], radius: 6.5, radius2: 8.0, height: 2.4, height2: 4.0, a0: 1.3, a1: -0.7, lookY: 1.8 }, push: 0 })
    // S6-S7 tank
    .follow(T0(6), (t, u) => { const k = ease.linear(u); return { pos: [TK.x + lerp(-12, 6, k), lerp(3.2, 2.6, k), TK.z + lerp(3.0, 3.0, k)], look: [TK.x + lerp(-6.5, 9, k), 1.4, TK.z] }; })
    // S8 Gus
    .add({ t0: T0(8), orbit: { center: [GUSP.x, GUSP.y - 0.6, GUSP.z], radius: 4.2, radius2: 2.3, height: 1.8, height2: 1.1, a0: 1.2, a1: -0.1, lookY: 0.95 }, push: 0, drift: 0 })
    // S9 rain, rot at the base
    .add({ t0: T0(9), from: { pos: [PV.x + 7.5, 1.6, PV.z + 8.5], look: [PV.x + 2.4, 1.1, PV.z + 1.8] }, to: { pos: [PV.x + 4.6, 0.9, PV.z + 5.3], look: [PV.x + 2.2, 0.7, PV.z + 1.6] }, push: 0, drift: 0.3 })
    // S10 footings
    .add({ t0: T0(10), orbit: { center: [PV.x, 0, PV.z], radius: 11, radius2: 8.5, height: 2.4, height2: 3.6, a0: 0.2, a1: 1.1, lookY: 1.6 }, push: 0 })
    // S11 roof drops, then under the eaves
    .follow(T0(11), (t, u) => { const k = ease.inOut(clamp((u - 0.42) / 0.58)); const a = 0.9 + u * 0.8; const r = lerp(17, 4.2, k);
      const r2 = lerp(17, 9.0, k); return { pos: [PV.x + Math.sin(a) * r2, lerp(8.5, 2.6, k), PV.z + Math.cos(a) * r2], look: [PV.x, lerp(5.5, 4.0, k), PV.z] }; })
    // S12 spin up the lone pole
    .add({ t0: T0(12), orbit: { center: [lp.x, 0, lp.z], radius: 3.2, radius2: 4.5, height: 1.5, height2: 12, a0: 0, a1: 2.6, lookY: 6 }, push: 0, drift: 0 })
    // S13 culms fly in and bundle
    .add({ t0: T0(13), orbit: { center: [CM.x, 0, CM.z], radius: 22, radius2: 31, height: 6, height2: 13, a0: 0.6, a1: -0.2, lookY: 8 }, push: 0 })
    // S14-S15 joint close-up
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(0.95, -0.7, k), r = lerp(4.6, 2.3, k); return { pos: [J.x + 0.12 + Math.sin(a) * r, JY + lerp(0.5, 0.0, k), J.z + 0.25 + Math.cos(a) * r], look: [J.x + lerp(0.3, 0.12, k), JY, J.z + 0.25] }; })
    // S16 spirals
    .add({ t0: T0(16), orbit: { center: [0, 0, 2], radius: 52, radius2: 62, height: 16, height2: 30, a0: -0.7, a1: 0.35, lookY: 13 }, push: 0 })
    // S17 inside, breeze
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), C1 = LOBES[0].c; return { pos: [C1.x + lerp(-26, -4, k), lerp(2.9, 2.3, k), C1.z + lerp(15, 8.5, k)], look: [C1.x + lerp(0, 12, k), 2.4, C1.z + lerp(0, 2, k)] }; })
    // S18 orbit full building
    .add({ t0: T0(18), orbit: { center: [0, 0, 2], radius: 62, radius2: 54, height: 22, height2: 18, a0: 0.35, a1: -0.75, lookY: 14 }, push: 0 })
    // S19-S20 golden hero -> Gus on the tip
    .follow(T0(19), (t, u) => {
      const tip = [CM.x, LOBES[1].H + 1.6, CM.z];
      const k1 = ease.inOut(clamp(u / 0.5)), k2 = ease.inOut(clamp((u - 0.5) / 0.5));
      const a = lerp(-1.0, 0.15, u);
      const p1 = [Math.sin(a) * lerp(80, 62, k1), lerp(12, 18, k1), 2 + Math.cos(a) * lerp(80, 62, k1)];
      const p2 = [tip[0] + 2.4, tip[1] + 0.9, tip[2] + 3.2];
      const pos = p1.map((v, i) => lerp(v, p2[i], k2));
      const look = [lerp(0, tip[0], k2), lerp(20, tip[1] + 0.6, k2), lerp(2, tip[2], k2)];
      return { pos, look };
    });
  const punchAt = [T0(3), T0(6), T0(12), T0(14), at(/meter/i, T0(1)), at(/weeks?/i, T0(7)), at(/^16|sixteen/i, T0(13)), at(/^2|thousand/i, T0(18)), at(/spires/i, T0(16)), T0(19) + 0.5];
  dir.punch(punchAt.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(2) + 1.8 + i * 0.25, type: 'thud' });
  sfx.push({ t: T0(4) + 0.7, type: 'thud' }, { t: T0(4) + 1.0, type: 'pop' }, { t: T0(11) + 1.4, type: 'thud' }, { t: T0(10) + 0.5, type: 'thud' });
  [lblGrow, lblBoron, lblWeeks, lbl16, lblSpires, lbl2000].forEach(() => {});
  [at(/meter/i, T0(1)), at(/boron/i, T0(7)), at(/weeks?/i, T0(7)), at(/salty/i, T0(8)), at(/stone/i, T0(10)), at(/^16|sixteen/i, T0(13)), at(/spires/i, T0(16)), at(/walls/i, T0(17)), at(/^2|thousand/i, T0(18)), T0(19) + 0.5, T0(20) + 0.7]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6), type: 'ding' }, { t: T0(14), type: 'ding' }, { t: T0(15) + 1.5, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: close shots must not be blocked
  scene.updateMatrixWorld(true);
  const occ = []; main.traverse(o => o.isMesh && o.material !== jointMat && o.material !== wallMat && !plugs.includes(o) && occ.push(o));
  const jc = [J.x + 0.75, JY + 0.05, J.z + 2.25];
  if (!kit.isClear(occ, jc, [J.x + 0.12, JY, J.z + 0.25], 0.4)) console.error('green-school: joint shot blocked');
  console.error(`green-school: ${GROVE.length} grove culms, ${mainCulms.length} building culms, ${floors.length} floors`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

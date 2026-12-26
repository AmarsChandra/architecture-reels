// Qeswachaka grass rope bridge (Apurímac gorge, Peru) — scene + shot list. One block per sentence (T0(i) = sentence start).
import { H, XC, RIM, terrain, strand, helixBundle, villager, llama, hut } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;

  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110 }); sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = 180; scene.fog.far = 820;

  // ---------------- world: the Apurímac gorge ----------------
  const ter = terrain(scene);
  const WATER_Y = 0.3;
  kit.water(scene, [160, 360], [0, WATER_Y, 0]);
  const PONCHO = [0xd6403a, 0xe0794a, 0xc2316b, 0x7a3fa0, 0x2f7fb8, 0xe3b23c];

  // river foam
  const foamN = 520, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.08, 0.35), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.6 }), foamN);
  foam.frustumCulled = false; scene.add(foam);
  const rF = rng(12), foamD = []; for (let i = 0; i < foamN; i++) foamD.push([(rF() - 0.5) * 8, rF() * 300, 4 + rF() * 5, rF() * 6]);
  const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _e = new THREE.Euler();

  // boulders on the gorge walls and in the river
  const rB = rng(8);
  for (let i = 0; i < 160; i++) {
    const z = -150 + rB() * 300, side = rB() < 0.5 ? -1 : 1, ax = 3.5 + rB() * 10;
    if (Math.abs(z) < 3) continue;
    const x = XC(z) + side * ax, r = 0.5 + rB() * 1.6;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat(rB() > 0.5 ? 0x857867 : 0x6f665b));
    m.position.set(x, H(x, z) + r * 0.3, z); m.rotation.set(rB() * 3, rB() * 3, 0); m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // huts, road, car, llamas
  const solids = [];   // AABBs the camera must stay out of
  const hutPos = [[-29, 15, 0.3], [-35, 22, -0.2], [-41, 7, 0.9], [29, -15, 0.2], [33, 11, -0.5], [-30, -22, 0.4]];
  hutPos.forEach(([x, z, r]) => { const g = hut(kit, scene, [x, H(x, z) + 0.3, z], r); solids.push(new THREE.Box3().setFromObject(g)); });
  const road = new THREE.Group(); scene.add(road);
  for (let z = -160; z < 160; z += 4) { const y = Math.max(H(36, z), H(39, z), H(42, z)); kit.box(road, [6.5, 0.25, 4.3], 0xa58f72, [39, y - 0.05, z + 2]); }
  const truck = kit.car(scene, [39, 0, 0], 0x4f8fd6, Math.PI / 2);
  const truck2 = kit.car(scene, [40.5, 0, 0], 0xe86a5c, -Math.PI / 2);
  const llamas = [[-24, -9, 0.4], [-27, -13, 2.2], [24, -7, 1.2], [-37, -4, -0.8], [26, 22, 2.8]].map(([x, z, r], i) => { const g = llama(kit, scene, [x, H(x, z), z], r, i % 2 ? 0x7a5a3c : 0xeee3cf); g.userData.b = [x, z, r]; return g; });

  // ichu grass tufts (instanced, they sway)
  const tuftGeo = new THREE.ConeGeometry(0.32, 0.95, 5); tuftGeo.translate(0, 0.45, 0);
  const tuftMat = kit.mat(0xd9bf6a);
  const tufts = [], rG = rng(31);
  const okTuft = (x, z) => {
    const y = H(x, z); if (y < RIM - 0.6 || y > 40) return false;
    if (Math.abs(H(x + 0.6, z) - y) > 0.5 || Math.abs(H(x, z + 0.6) - y) > 0.5) return false;
    if (Math.abs(z) < 4 && Math.abs(x) < 23) return false;                   // abutments
    if (x > 34 && x < 44) return false;                                     // road
    if (hutPos.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 4)) return false;
    return true;
  };
  for (let i = 0; tufts.length < 3600 && i < 30000; i++) { const x = (rG() - 0.5) * 120, z = (rG() - 0.5) * 230; if (okTuft(x, z)) tufts.push([x, H(x, z) - 0.05, z, rG() * 6, 0.7 + rG() * 0.7]); }
  for (let i = 0; i < 4000 && tufts.length < 4500; i++) { const x = -52 + rG() * 24, z = -40 + rG() * 18; if (okTuft(x, z)) tufts.push([x, H(x, z) - 0.05, z, rG() * 6, 0.8 + rG() * 0.8]); }
  const tuftIM = new THREE.InstancedMesh(tuftGeo, tuftMat, tufts.length); tuftIM.castShadow = false; tuftIM.receiveShadow = true; tuftIM.frustumCulled = false; scene.add(tuftIM);

  // villagers waiting at the edge (hook) + the four communities (later)
  const waiting = [];
  for (let i = 0; i < 7; i++) { const x = -16.4 - (i % 3) * 1.1, z = -3 + i * 1.3; const p = villager(kit, scene, [x, H(x, z), z], PONCHO[i % 6]); p.userData.base = p.position.clone(); p.rotation.y = Math.PI / 2; waiting.push(p); }
  for (let i = 0; i < 5; i++) { const x = 16.4 + (i % 2) * 1.2, z = -3 + i * 1.5; const p = villager(kit, scene, [x, H(x, z), z], PONCHO[(i + 3) % 6]); p.userData.base = p.position.clone(); p.rotation.y = -Math.PI / 2; waiting.push(p); }
  const community = [];
  const rC = rng(44);
  [[-27, -6, 0], [-25, 8, 1], [25, -9, 2], [26, 6, 3]].forEach(([cx, cz, c]) => {
    for (let i = 0; i < 9; i++) { const x = cx + (rC() - 0.5) * 6, z = cz + (rC() - 0.5) * 6; const p = villager(kit, scene, [x, H(x, z), z], PONCHO[c]); p.rotation.y = cx < 0 ? Math.PI / 2 : -Math.PI / 2; p.userData.base = p.position.clone(); p.userData.ph = rC() * 6; community.push(p); }
  });

  // ---------------- bridge geometry ----------------
  const A_X = 15.5, Y0 = 15.9, ANC = 18.6, SAG = 1.8;
  const Yf = u => Y0 - SAG * 4 * u * (1 - u), Xu = u => -A_X + 2 * A_X * u;
  const FLOOR_Z = [-0.45, -0.15, 0.15, 0.45], RAIL_Z = [-0.65, 0.65];
  const US = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const goldMat = kit.mat(0xd3b061, { unique: true });
  const railMat = kit.mat(0xc49f52, { unique: true });
  const netMat = kit.mat(0xb8944c, { unique: true });
  // main (new) bridge: group pivots at anchor height so scale.y changes the sag
  const bridge = new THREE.Group(); bridge.position.y = Y0; scene.add(bridge);
  const cablePts = (z, dy) => [[-ANC, 16.1 - Y0 + dy * 0.4, z * 0.8], ...US.map(u => [Xu(u), Yf(u) - Y0 + dy, z]), [ANC, 16.1 - Y0 + dy * 0.4, z * 0.8]];
  const floorC = FLOOR_Z.map(z => strand(bridge, cablePts(z, 0), 0.085, goldMat, 40));
  const railC = RAIL_Z.map(z => strand(bridge, cablePts(z, 1.0), 0.07, railMat, 40));
  const cables = [...floorC, ...railC];
  const netting = [];
  for (const s of [-1, 1]) for (let x = -15; x <= 15.01; x += 0.5) {
    const u = (x + A_X) / (2 * A_X);
    const r = kit.rod(bridge, [x, Yf(u) - Y0 + 1.0, s * 0.65], [x + 0.25, Yf(u) - Y0, s * 0.45], 0.022, 0, { material: netMat });
    r.userData.ord = u; netting.push(r);
  }
  const worldOnBridge = (u, z, dy) => bridge.localToWorld(V(Xu(u), Yf(u) - Y0 + dy, z));

  // old (last year's) bridge, built as two halves that pivot at the abutments
  const oldMat = kit.mat(0x8f846c, { unique: true });
  const oldHalves = [-1, 1].map(side => {
    const piv = new THREE.Group(); piv.position.set(side * A_X, Y0, 0); scene.add(piv);
    const uu = side < 0 ? [0, 0.1, 0.2, 0.3, 0.4, 0.5] : [0.5, 0.6, 0.7, 0.8, 0.9, 1];
    for (const z of FLOOR_Z) strand(piv, uu.map(u => [Xu(u) - side * A_X, Yf(u) - Y0, z]), 0.08, oldMat, 14);
    for (const z of RAIL_Z) strand(piv, uu.map(u => [Xu(u) - side * A_X, Yf(u) - Y0 + 1, z]), 0.065, oldMat, 14);
    for (const s of [-1, 1]) for (let x = side < 0 ? -15 : 0.5; x <= (side < 0 ? 0 : 15.01); x += 0.5) { const u = (x + A_X) / (2 * A_X); kit.rod(piv, [x - side * A_X, Yf(u) - Y0 + 1, s * 0.65], [x - side * A_X + 0.25, Yf(u) - Y0, s * 0.45], 0.022, 0, { material: oldMat }); }
    piv.visible = false; return piv;
  });

  // stone abutments + anchor beams (rise in S13)
  const abut = [-1, 1].map(side => {
    const g = new THREE.Group(); g.position.set(side * 16.8, 0, 0); scene.add(g);
    const stoneC = [0x9b9184, 0x8c8376, 0xa69d8e];
    for (let L = 0; L < 7; L++) for (let k = 0; k < 4; k++) {
      const len = 3.6 - (L % 2) * 0.4;
      kit.box(g, [len, 0.48, 0.82], stoneC[(L + k) % 3], [-side * 0.4 + (L % 2) * 0.2 * side, 12.6 + L * 0.5, -1.23 + k * 0.82]);
    }
    kit.box(g, [0.7, 0.6, 2.9], 0x7f776b, [side * (ANC - 16.8), 15.95, 0]);    // anchor beam
    g.userData.box = new THREE.Box3(V(side > 0 ? 14.6 : -19.2, 0, -1.7), V(side > 0 ? 19.2 : -14.6, 16.6, 1.7));
    return g;
  });
  abut.forEach(g => solids.push(g.userData.box));
  // tie rocks used before the abutments exist (S11-S12)
  const tieRocks = [-1, 1].map(side => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), kit.mat(0x857867)); m.position.set(side * ANC, H(side * ANC, 0) + 0.5, 0); m.castShadow = true; scene.add(m); return m; });
  // haul crew (S13)
  const haul = [];
  for (let i = 0; i < 8; i++) { const x = -20 - i * 1.0, z = (i % 2 ? 0.55 : -0.55); const p = villager(kit, scene, [x, H(x, z), z], PONCHO[i % 6]); p.rotation.y = -Math.PI / 2; p.userData.base = p.position.clone(); haul.push(p); }
  const haulRope = kit.rod(scene, [-ANC, 16.0, 0], [-28.5, H(-28.5, 0) + 1.0, 0], 0.07, 0, { material: goldMat });

  // naive stone arch + timber centering (S2-S4)
  const AR = 13.75, ACY = 1.75, NV = 22, AA = Math.asin(11 / AR);
  const archG = new THREE.Group(); scene.add(archG);
  const vous = [];
  for (let i = 0; i < NV; i++) {
    const a = -AA + (2 * AA) * (i + 0.5) / NV;
    const m = kit.box(archG, [1.0, 1.4, 1.8], [0xa39a8b, 0x958c7e][i % 2], [0, 0, 0], { center: true });
    m.position.set(Math.sin(a) * (AR + 0.7), ACY + Math.cos(a) * (AR + 0.7), 0); m.rotation.z = -a;
    m.userData = { home: m.position.clone(), rz: -a, ord: Math.min(i, NV - 1 - i) / (NV / 2) }; vous.push(m);
  }
  const frameMat = kit.mat(0xa27b4e, { unique: true, emissive: 0xff2a00, emissiveIntensity: 0 });
  const frame = new THREE.Group(); scene.add(frame);
  for (let x = -10; x <= 10.01; x += 1.25) for (const z of [-0.6, 0.6]) {
    const top = ACY + Math.sqrt(AR * AR - x * x) - 0.05;
    const r = kit.rod(frame, [x, H(x, z) - 0.3, z], [x, top, z], 0.13, 0, { material: frameMat, shadow: true }); r.userData.x = x;
  }
  for (let i = 0; i < 16; i++) {
    const a0 = -AA + 2 * AA * i / 16, a1 = -AA + 2 * AA * (i + 1) / 16;
    for (const z of [-0.6, 0.6]) kit.rod(frame, [Math.sin(a0) * AR, ACY + Math.cos(a0) * AR, z], [Math.sin(a1) * AR, ACY + Math.cos(a1) * AR, z], 0.12, 0, { material: frameMat });
  }
  for (let x = -8.75; x <= 8.8; x += 2.5) kit.rod(frame, [x, 4, -0.6], [x + 1.25, 9, 0.6], 0.08, 0, { material: frameMat });

  // single cord (S8)
  const cordMat = kit.mat(0xd8bb6c, { unique: true });
  const cordG = new THREE.Group(); cordG.position.y = 15.3; scene.add(cordG);
  const cord = strand(cordG, [[-15.4, 0, 0], [-7, -0.25, 0], [0, -0.35, 0], [7, -0.25, 0], [15.4, 0, 0]], 0.03, cordMat, 30);
  const cordBits = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 15.4, 15.3, 0); scene.add(piv); kit.rod(piv, [0, 0, 0], [-s * 6, 0, 0], 0.03, 0, { material: cordMat }); piv.visible = false; return piv; });
  const tester = villager(kit, scene, [-16, RIM, 0], PONCHO[1]); tester.visible = false;

  // cord makers (S7)
  const makers = [], makerCords = [];
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 1.6, z = 10 + (i % 2) * 0.5, y = H(x, z);
    const p = villager(kit, scene, [x, y, z], PONCHO[(i + 2) % 6]); p.rotation.y = -Math.PI / 2 + 0.3; p.userData.base = p.position.clone(); makers.push(p);
    const pile = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 6), tuftMat); pile.position.set(x - 0.7, y + 0.4, z - 0.6); pile.castShadow = true; scene.add(pile);
    makerCords.push(strand(scene, [[x + 0.15, y + 1.0, z + 0.35], [x + 0.4, y + 0.5, z + 1.6], [x + 0.2, y + 0.06, z + 3.4], [x - 0.3, y + 0.06, z + 5.5], [x + 0.3, y + 0.06, z + 7.5]], 0.03, cordMat, 20));
  }

  // twist demo: 30 cords -> rope, 3 ropes -> cable (S9-S10)
  const DX = -31, DZ = -9, DY = H(DX, DZ) + 1.25;
  const demo = new THREE.Group(); demo.position.set(DX, DY, DZ); scene.add(demo);
  const cords30 = helixBundle(demo, { n: 30, len: 6, radii: i => (i < 6 ? 0.06 : i < 16 ? 0.12 : 0.18), k: 1.8, tubeR: 0.026, material: cordMat });
  const ropes3 = helixBundle(demo, { n: 3, len: 6, radii: () => 0.2, k: 1.4, tubeR: 0.19, material: goldMat });
  const holders = [-1, 1].map(s => { const p = villager(kit, scene, [DX + s * 3.4, H(DX + s * 3.4, DZ), DZ], PONCHO[s > 0 ? 4 : 0]); p.rotation.y = s > 0 ? Math.PI : 0; return p; });

  // Gus
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;
  const GU = 0.25, GZ = 0.65;
  const looseStrand = kit.rod(bridge, [Xu(GU) + 0.5, Yf(GU) - Y0 + 1.0, GZ], [Xu(GU) + 0.62, Yf(GU) - Y0 + 1.42, GZ], 0.02, 0, { material: railMat });
  looseStrand.visible = false;
  const GU2 = 0.4;

  // dimension line (S1)
  const dimG = new THREE.Group(); scene.add(dimG);
  const DMX = XC(6), DMZ = 6;
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff4a1a, emissiveIntensity: 0.5 });
  const dimRod = kit.rod(dimG, [DMX, WATER_Y, DMZ], [DMX, RIM, DMZ], 0.16, 0, { material: dimMat });
  const ticks = [WATER_Y, RIM].map(y => kit.rod(dimG, [DMX - 1, y, DMZ], [DMX + 1, y, DMZ], 0.09, 0, { material: dimMat }));

  // ---------------- labels ----------------
  const L = (txt, o = {}) => kit.label(scene, txt, [0, 0, 0], 1, { depthTest: false, ...o });
  const lbl15 = L('≈ 15 m DROP'), lblNoWood = L('NO TIMBER', { color: '#ffd2c2' }), lblGrass = L('GRASS?!');
  const lblRope = L('30 CORDS → 1 ROPE'), lblCable = L('3 ROPES → 1 CABLE'), lbl90 = L('= 90 CORDS THICK');
  const lblFloor = L('4 FLOOR CABLES'), lblRails = L('2 HANDRAILS'), lblAnchor = L('STONE ANCHORS');
  const lbl30 = L('≈ 30 m LONG'), days = ['DAY 1', 'DAY 2', 'DAY 3'].map(t => L(t)), lblComm = L('4 COMMUNITIES');
  const lblHer = L('LIVING HERITAGE'), lbl500 = L('500+ YEARS');
  const title = L('QESWACHAKA BRIDGE'), sub = L('Apurímac gorge · Peru');
  const warn = kit.label(scene, '!', [0, 0, 0], 1.4, { color: '#ff4a2e', stroke: '#ffffff' });
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 0.9);
  const tight = kit.bubble(scene, 'Too tight!', [0, 0, 0], 0.42);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.45);
  const hudList = [lbl15, lblNoWood, lblGrass, lblRope, lblCable, lbl90, lblFloor, lblRails, lblAnchor, lbl30, ...days, lblComm, lblHer, lbl500, title, sub];
  [...hudList, warn, whoa, tight, nextB].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  // screen-anchored label: x,y in NDC (-1..1), h = fraction of frame height. Keep |y| >= 0.5 to stay clear of the caption band.
  const hud = (s, t, t0, x, y, h) => {
    if (!s.visible) return;
    camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const Dd = 6, half = Dd * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    s.position.copy(camera.position).addScaledVector(_f, Dd).addScaledVector(_r, x * half).addScaledVector(_u, y * half);
    const b = s.userData.baseScale, k = t < t0 ? 0 : prog(t, t0, 0.45, ease.back), sc = (h * 2 * half) / b.y * Math.max(0.001, k);
    s.scale.set(b.x * sc, b.y * sc, 1);
  };
  const showHud = (s, t, a, b, y, h = 0.085) => { vis(s, t, a, b); hud(s, t, a, 0, y, h); };
  const TOP = 0.74, BOT = -0.72;

  // key times
  const tTimber = at(/^here/i, T0(4) + 1.5) ?? T0(4) + 3.2;
  const t30a = at(/^30/, T0(10)) ?? T0(10) + 0.6, t3r = at(/^three/i, T0(10) + 1) ?? T0(10) + 2.2, t90 = at(/^90/, T0(10)) ?? T0(10) + 3.6;
  const tFour = at(/^four/i, T0(11)) ?? T0(11) + 1.5, tTwo = at(/^two/i, T0(11)) ?? T0(11) + 2.6;
  const t30b = at(/^30/, T0(15)) ?? T0(15) + 4.6, tFour17 = at(/^4$|^four/i, T0(17)) ?? T0(17) + 2.8, tThree17 = at(/^three/i, T0(17) + 3) ?? T0(17) + 6.2;
  const t500 = at(/^500/, T0(18)) ?? T0(18) + 4.4, t15 = at(/^15/, T0(1)) ?? T0(1) + 2.2;
  const tCut = T0(17) + 1.0, tGrow0 = T0(17) + 2.4;

  // ---------------- timeline ----------------
  let dir;
  on(t => {
    dir.apply(t);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // river foam
    for (let i = 0; i < foamN; i++) {
      const [dx, z0, v, ph] = foamD[i];
      const z = -150 + (((z0 - t * v) % 300) + 300) % 300;
      _p.set(XC(z) + dx + Math.sin(t * 1.3 + ph) * 0.4, WATER_Y + 0.05, z); _q.setFromAxisAngle(V(0, 1, 0), ph + Math.sin(t + ph) * 0.3);
      _M.compose(_p, _q, _s); foam.setMatrixAt(i, _M);
    }
    foam.instanceMatrix.needsUpdate = true;

    // grass sway (gust in S5-S6)
    const gust = 0.12 + 0.35 * (prog(t, T0(5) - 0.2, 0.5) * (1 - prog(t, T0(7), 0.6)));
    for (let i = 0; i < tufts.length; i++) {
      const [x, y, z, ph, sc] = tufts[i];
      _e.set(Math.sin(t * 2.1 + ph + x * 0.2) * gust * 0.5, ph, Math.sin(t * 2.7 + ph + z * 0.15) * gust);
      _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sc, sc * (0.9 + 0.2 * Math.sin(ph * 3)), sc); _M.compose(_p, _q, _s); tuftIM.setMatrixAt(i, _M);
    }
    _s.set(1, 1, 1); tuftIM.instanceMatrix.needsUpdate = true;

    // traffic + llamas
    const tz = -150 + ((t * 9) % 300); truck.position.set(38, H(38, tz) + 0.1, tz);
    const tz2 = 150 - ((t * 7 + 120) % 300); truck2.position.set(40.5, H(40.5, tz2) + 0.1, tz2);
    llamas.forEach((g, i) => { const [x, z, r] = g.userData.b; const xx = x + Math.sin(t * 0.25 + i) * 1.5, zz = z + Math.cos(t * 0.2 + i) * 1.2; g.position.set(xx, H(xx, zz), zz); g.rotation.y = r + Math.sin(t * 0.25 + i) * 0.4; });

    // S0: villagers waiting at the edge, bobbing
    waiting.forEach((p, i) => { const b = p.userData.base; p.visible = t < T0(2); p.position.set(b.x, b.y + Math.abs(Math.sin(t * 7 + i)) * 0.18, b.z); });
    // the four communities gather from S13 on
    community.forEach((p, i) => { const b = p.userData.base, ph = p.userData.ph; p.visible = t >= T0(13) && t < T0(19); p.position.set(b.x + Math.sin(t * 0.7 + ph) * 1.2, b.y + Math.abs(Math.sin(t * 6 + ph)) * 0.12, b.z + Math.cos(t * 0.6 + ph) * 0.8); });

    // S1 dimension line
    const dk = prog(t, T0(1) + 0.4, 1.2, ease.out);
    dimG.visible = t >= T0(1) && t < T0(2);
    dimRod.scale.y = Math.max(0.01, dimRod.userData.len * dk); ticks[1].visible = dk > 0.98;
    showHud(lbl15, t, t15 - 0.2, T0(2), TOP);

    // S2-S4 the stone arch on a timber frame, then no timber -> collapse
    const archOn = t >= T0(2) && t < T0(5);
    archG.visible = archOn; frame.visible = archOn;
    const fall = Math.max(0, t - tTimber);
    frame.rotation.z = t >= T0(3) && t < tTimber ? Math.sin((t - T0(3)) * 9) * 0.006 : 0;
    frameMat.emissiveIntensity = t >= T0(4) && t < tTimber ? 0.25 + 0.25 * Math.sin((t - T0(4)) * 10) : 0;
    frame.children.forEach((r, i) => {
      if (r.userData.base === undefined) r.userData.base = r.position.clone();
      const g = prog(t, T0(2) - 0.1, 0.6, ease.out);
      const k = clamp(fall * 2.2 - (i % 9) * 0.06);
      r.visible = archOn && k < 1 && g > 0.01;
      const len = r.userData.len; r.scale.y = Math.max(0.01, len * g * (1 - k));
    });
    vous.forEach((m, i) => {
      const ta = T0(2) + 0.25 + m.userData.ord * (D(2) - 0.6);
      const h = m.userData.home;
      m.visible = archOn && t >= ta;
      if (t < tTimber + 0.25) { m.position.set(h.x, h.y + 10 * (1 - prog(t, ta, 0.35, ease.in)), h.z); m.rotation.set(0, 0, m.userData.rz); }
      else { const f = Math.max(0, t - tTimber - 0.25 - Math.abs(i - NV / 2) * 0.03); m.position.set(h.x * (1 - f * 0.05), Math.max(WATER_Y + 0.3, h.y - f * f * 9), h.z + f * (i % 2 ? 2 : -2)); m.rotation.set(f * (i % 3 - 1), 0, m.userData.rz + f * (i % 2 ? 1.5 : -1.5)); }
    });
    showHud(lblNoWood, t, tTimber - 0.1, T0(5), TOP);
    showHud(lblGrass, t, T0(6) + 0.6, T0(7), TOP, 0.11);

    // S7 cord makers
    makers.forEach((p, i) => { const b = p.userData.base; p.visible = t >= T0(6) && t < T0(9); p.position.set(b.x, b.y + Math.abs(Math.sin(t * 5 + i)) * 0.12, b.z); p.rotation.z = Math.sin(t * 5 + i) * 0.06; });
    makerCords.forEach((c, i) => { c.group.visible = t >= T0(7) && t < T0(9); c.grow(prog(t, T0(7) + 0.3 + i * 0.25, D(7) - 1.4, ease.inOut)); });

    // S8 a single cord: sags, snaps
    const cordOn = t >= T0(8) && t < T0(9);
    const tSnap = T0(8) + 2.3;
    tester.visible = cordOn;
    const step = prog(t, T0(8) + 0.4, 1.4, ease.inOut), back = prog(t, tSnap + 0.1, 0.6, ease.out);
    tester.position.set(lerp(-16.4, -14.2, step) - 1.0 * back * step, RIM + (step > 0.6 && t < tSnap ? -0.6 * (step - 0.6) : 0) + 0.15 * Math.abs(Math.sin(t * 8)), 0);
    if (tester.position.x < -15) tester.position.y = H(tester.position.x, 0) + 0.1 * Math.abs(Math.sin(t * 8));
    cordG.visible = cordOn && t < tSnap;
    cordG.scale.y = 1 + 5 * step;
    cordBits.forEach((b, s) => { b.visible = cordOn && t >= tSnap; const f = Math.max(0, t - tSnap); b.rotation.z = (s ? -1 : 1) * Math.min(1.25, f * f * 6) + Math.sin(f * 7) * 0.1 * Math.exp(-f); });
    whoa.position.set(-15.6, RIM + 2.4, 0.3); vis(whoa, t, tSnap + 0.1, T0(9)); if (whoa.visible) pop(whoa, t, tSnap + 0.1);

    // S9-S10 twist demo
    const demoOn = t >= T0(9) && t < T0(11);
    demo.visible = demoOn; holders.forEach(h => (h.visible = demoOn));
    const c1 = prog(t, T0(9) + 0.1, t3r - T0(9) - 0.5, ease.inOut);
    cords30.visible = t < t3r - 0.2; ropes3.visible = !cords30.visible;
    const sp1 = lerp(3.2, 1, c1); cords30.scale.set(1, sp1, sp1); cords30.rotation.x = t * 2.4;
    const c2 = prog(t, t3r - 0.2, t90 - t3r + 0.4, ease.inOut);
    const sp2 = lerp(2.2, 1, c2); ropes3.scale.set(1, sp2, sp2); ropes3.rotation.x = -t * 2.0;
    showHud(lblRope, t, t30a + 0.1, t3r - 0.1, TOP);
    showHud(lblCable, t, t3r, T0(11), TOP);
    showHud(lbl90, t, t90, T0(11), BOT);

    // S11-S13 cables across the gorge, slip, abutments, haul tight
    const cabGrow = prog(t, T0(11) + 0.1, D(11) - 0.5, ease.inOut);
    const slip = t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.5, 1.0, ease.inOut) : 0;
    const tighten = prog(t, T0(13) + 1.6, D(13) - 2.0, ease.inOut);
    const sy = t < T0(13) ? 2.2 + 0.6 * slip : lerp(2.2, 1.0, tighten);
    const newOn = t >= T0(11) && !(t >= T0(17) && t < tGrow0);
    bridge.visible = newOn;
    bridge.scale.y = sy;
    bridge.position.x = t < T0(13) ? 0.8 * slip : 0;
    const regrow = t >= T0(17) ? prog(t, tGrow0, 2.2, ease.inOut) : 1;
    cables.forEach((c, i) => c.grow(t < T0(17) ? clamp(cabGrow * 1.06 - (i % 3) * 0.03) : regrow));
    const netK = t < T0(17) ? prog(t, T0(14) + 0.4, D(14) + D(15) - 1.4, ease.linear) : prog(t, tGrow0 + 2.3, T1(17) - tGrow0 - 2.4, ease.linear);
    netting.forEach(r => (r.visible = netK > r.userData.ord));
    bridge.rotation.x = t >= T0(15) ? Math.sin(t * 1.6) * 0.035 : 0;
    showHud(lblFloor, t, tFour, T0(12), TOP);
    showHud(lblRails, t, tTwo, T0(12), BOT);
    tieRocks.forEach((m, s) => { m.visible = t >= T0(11) && t < T0(13) + 1.0; m.position.x = (s ? 1 : -1) * ANC + (s ? 0 : 1.2 * slip) + (slip > 0 && slip < 1 ? Math.sin(t * 40) * 0.05 : 0); });
    warn.position.set(-ANC + 1.2 * slip, H(-ANC, 0) + 2.6, 0); vis(warn, t, T0(12) + 0.6, T0(13)); if (warn.visible) pop(warn, t, T0(12) + 0.6);
    const rise = prog(t, T0(13) + 0.1, 1.4, ease.out);
    abut.forEach(g => { g.visible = t >= T0(13); g.position.y = -4.5 * (1 - rise); });
    const haulOn = t >= T0(13) && t < T0(14);
    haul.forEach((p, i) => { const b = p.userData.base, pull = haulOn ? Math.abs(Math.sin((t - T0(13)) * 3.2)) : 0; p.visible = haulOn; p.position.set(b.x - pull * 0.35 - tighten * 0.8, H(b.x, b.z) + 0.05, b.z); p.rotation.z = -0.18 - pull * 0.12; });
    haulRope.visible = haulOn;
    showHud(lblAnchor, t, T0(13) + 0.5, T0(14), TOP);

    // S15 length
    showHud(lbl30, t, t30b, T0(16), TOP);

    // S16 Gus tugs a strand
    looseStrand.visible = t >= T0(16) && t < T0(17);
    const gp16 = worldOnBridge(GU, GZ, 1.0 + 0.04);
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16), 1.1, ease.out);
      const tug = t > T0(16) + 1.3 ? Math.abs(Math.sin((t - T0(16) - 1.3) * 5.5)) : 0;
      gus.position.set(gp16.x + lerp(-3, 0, k) - tug * 0.16, gp16.y + lerp(3, 0, k), gp16.z + lerp(4, 0, k));
      gus.rotation.set(0, 0.0, tug * 0.35);
      gus.userData.flap(t, k < 0.98 || (tug > 0.5 && t > T0(16) + 2.6));
      looseStrand.rotation.z = -tug * 0.08;
    }
    tight.position.set(gp16.x - 0.1, gp16.y + 1.25, gp16.z); vis(tight, t, T0(16) + 3.3, T0(17)); if (tight.visible) pop(tight, t, T0(16) + 3.3);

    // S17 last year's bridge greys, is cut loose and falls; new one woven in three days
    const oldOn = t >= T0(17) && t < tCut + 1.6;
    const grey = prog(t, T0(17), 0.7);
    oldMat.color.setHex(0xd3b061).lerp(new THREE.Color(0x7d7562), grey);
    oldHalves.forEach((h, s) => {
      h.visible = oldOn;
      const sw = prog(t, tCut, 0.7, ease.in), drop = Math.max(0, t - tCut - 0.7);
      h.rotation.z = (s ? 1 : -1) * 0.85 * sw;
      h.position.set((s ? 1 : -1) * (A_X - drop * 2.5), Y0 - drop * drop * 7, drop * 3);
      h.scale.setScalar(Math.max(0.01, 1 - drop * 0.6));
    });
    days.forEach((d, i) => { const a = tGrow0 + i * (T1(17) - tGrow0) / 3; showHud(d, t, a, i < 2 ? tGrow0 + (i + 1) * (T1(17) - tGrow0) / 3 : T0(18), TOP, 0.095); });
    showHud(lblComm, t, tFour17, T0(18), BOT);

    // S18 crowd crossing, heritage
    showHud(lblHer, t, T0(18) + 0.3, T0(19), TOP);
    showHud(lbl500, t, t500, T0(19), BOT);

    // S19-S20 titles, Gus perches
    showHud(title, t, T0(19) + 0.6, T0(20), TOP, 0.085);
    showHud(sub, t, T0(19) + 1.1, T0(20), 0.47, 0.055);
    const gp2 = worldOnBridge(GU2, GZ, 1.0 + 0.04);
    if (t >= T0(19) + 1.2) {
      gusOn = true; const k = prog(t, T0(19) + 1.2, 1.8, ease.out);
      gus.position.set(gp2.x + lerp(-8, 0, k), gp2.y + lerp(6, 0, k), gp2.z + lerp(8, 0, k));
      gus.rotation.set(0, k < 0.98 ? -0.3 : 0.5 + Math.sin(t * 2) * 0.25, 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nextB.position.set(gp2.x - 0.05, gp2.y + 1.0, gp2.z); vis(nextB, t, T0(20) + 0.3, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 0.3);
  });
  // crossing crowd lives in the bridge group so it sways with it
  const crossers = [];
  for (let i = 0; i < 10; i++) { const p = villager(kit, bridge, [0, 0, 0], PONCHO[i % 6]); p.userData = { o: i / 10, v: i % 2 ? 1 : -1, z: i % 2 ? 0.2 : -0.2 }; p.visible = false; crossers.push(p); }
  on(t => crossers.forEach((p, i) => {
    p.visible = t >= T0(18) && t < T0(19) + 1.0;
    const u = 0.04 + 0.92 * ((((p.userData.o + (t - T0(18)) * 0.06 * p.userData.v) % 1) + 1) % 1);
    p.position.set(Xu(u), Yf(u) - Y0 + 0.05 + Math.abs(Math.sin(t * 8 + i)) * 0.06, p.userData.z); p.rotation.y = p.userData.v > 0 ? 0 : Math.PI;
  }));

  // ---------------- camera ----------------
  dir = new Director(camera);
  const g16 = [Xu(GU), Yf(GU) + 1.0, GZ], g2 = [Xu(GU2), Yf(GU2) + 1.0, GZ];
  const dy = DY;
  dir.add({ t0: 0, from: { pos: [XC(95), 3.6, 95], look: [XC(60), 3, 60] }, to: { pos: [-5.5, 18.5, 15], look: [-16.5, 16, 1] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [XC(52) + 0.6, 1.8, 52], look: [DMX, 5, DMZ] }, to: { pos: [2.6, 4.6, 17], look: [DMX, 8, DMZ] }, ease: ease.linear, push: 0, drift: -0.06 })
    .add({ t0: T0(2), orbit: { center: [0, 9, 0], radius: 34, radius2: 26, height: 10, height2: 7, a0: 0.75, a1: 0.25, lookY: 2 }, push: 0 })
    .add({ t0: T0(3), from: { pos: [6, 10, 18], look: [0, 10, 0] }, to: { pos: [-3, 7, 15], look: [-1, 8, 0] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(5), from: { pos: [-29, H(-29, -33) + 1.3, -33], look: [-40, H(-40, -29), -29] }, to: { pos: [-44, H(-44, -34) + 1.6, -34], look: [-52, H(-52, -29), -29] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(7), orbit: { center: [-21, H(-21, 11) + 0.6, 11.5], radius: 7.5, radius2: 5.5, height: 3.4, height2: 2.4, a0: 1.6, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-22, 19.6, 11], look: [-8, 14.2, 0] }, to: { pos: [-17.5, 18, 6], look: [-11.5, 14.8, 0] }, push: 0.04, drift: 0.45 })
    .add({ t0: T0(9), from: { pos: [DX - 2.6, dy + 1.2, DZ + 4.3], look: [DX - 0.5, dy, DZ] }, to: { pos: [DX + 2.2, dy + 0.6, DZ + 3.2], look: [DX + 0.5, dy, DZ] }, push: 0, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [-23, 19.2, 14], look: [3, 12.5, 0] }, to: { pos: [-11, 19.6, 9], look: [9, 13, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(12), from: { pos: [-21.5, 18.8, 7.5], look: [-17.5, 15.8, 0] }, to: { pos: [-20, 17.8, 5.5], look: [-17.2, 15.8, 0] }, push: 0.03, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [-31, 19.5, 8], look: [-20, 15.5, 0] }, to: { pos: [-22, 18, 6.5], look: [-14, 15.2, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(14), from: { pos: [-24, 18.9, 3.4], look: [-12, 15.6, 0] }, to: { pos: [10, 16.6, 2.6], look: [22, 15.6, 0] }, ease: ease.linear, push: 0, drift: 0.04 })
    .add({ t0: T0(16), from: { pos: [g16[0] + 3.0, g16[1] + 1.3, g16[2] + 3.2], look: [g16[0] + 0.2, g16[1] + 0.35, g16[2]] }, to: { pos: [g16[0] + 1.7, g16[1] + 0.7, g16[2] + 2.1], look: [g16[0] + 0.2, g16[1] + 0.35, g16[2]] }, push: 0, drift: 0.3 })
    .add({ t0: T0(17), orbit: { center: [0, 12.5, 0], radius: 17, radius2: 12.5, height: 4.0, height2: 2.6, a0: 0.5, a1: -0.55, lookY: 2.2 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 14.5, 0], radius: 15, radius2: 11, height: 2.8, height2: 1.6, a0: 0.95, a1: 0.25, lookY: 0 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-40, 30, 58], look: [0, 15, 0] }, to: { pos: [g2[0] + 2.2, g2[1] + 0.8, g2[2] + 2.5], look: [g2[0], g2[1] - 0.25, g2[2]] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // punches on punchlines and numbers
  dir.punch([T0(3), T0(5), T0(9), T0(12), t15, t30a, t90, tFour, t30b, tThree17, t500, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t15, tTimber, T0(6) + 0.6, t30a, t3r, t90, tFour, tTwo, T0(12) + 0.6, t30b, T0(16) + 3.3, tGrow0, tFour17, t500, T0(19) + 0.6, T0(20) + 0.3].forEach(t => t != null && sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tTimber + 0.6, type: 'thud' }, { t: tSnap0(), type: 'thud' }, { t: T0(13) + 0.3, type: 'thud' }, { t: T1(13) - 0.4, type: 'ding' }, { t: tCut + 0.9, type: 'thud' }, { t: T1(17) - 0.3, type: 'ding' });
  function tSnap0() { return T0(8) + 2.3; }

  // ---------------- camera safety check: never inside terrain, water, solids or the bridge ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) {
      update(t); dir.apply(t); scene.updateMatrixWorld(true);
      const p = camera.position;
      let why = '';
      if (p.y < H(p.x, p.z) + 0.8) why = `terrain (${(p.y - H(p.x, p.z)).toFixed(2)})`;
      else if (p.y < WATER_Y + 0.8) why = 'water';
      else if (solids.some(b => b.clone().expandByScalar(0.4).containsPoint(p) && (b !== abut[0].userData.box && b !== abut[1].userData.box || abut[0].visible))) why = 'solid';
      else if (bridge.visible) { for (const c of cables) for (const q of c.points) { const w = bridge.localToWorld(q.clone()); if (w.distanceTo(p) < 0.45) why = 'bridge'; } }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('CAMERA CLIP ' + bad.join(' '));
  }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

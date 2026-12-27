// Puente de la Mujer (Buenos Aires) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { QY, DY, HW, PZ, TL, AL, DW, MAST_TOP, withFollow, bandGuard, hud, setRod, instBoxes, instCyl, instIco, warehouse, tower, portCrane, tallShip, motorboat, note, camAudit } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, i, d = 0) => { const lo = T0(i) - 0.05, hi = T1(i) + 0.05; const w = W.find(w => w.s >= lo && w.s <= hi && re.test(w.w)); return w ? w.s : T0(i) + d; };

  // ---------------- timeline ----------------
  const LOCK = T0(14) + 2.9;
  const openK = t => {                         // 0 closed .. 1 = turned 90 deg along the dock
    if (t < T0(4)) return 0;
    if (t < T0(5)) return 0.42 * Math.sin(Math.PI * prog(t, T0(4) + 0.9, 2.8, ease.inOut));
    if (t < T0(6)) return 0;
    if (t < T0(10)) return prog(t, T0(6) + 0.3, 3.2, ease.inOut);
    if (t < T0(11)) return 1 - prog(t, T0(10) + 0.6, 3.4, ease.inOut);
    if (t < T0(14)) return prog(t, T0(11) + 0.5, 3.8, ease.inOut);
    if (t < T0(15)) return 1 - prog(t, T0(14) + 0.1, 2.7, ease.inOut);
    return 0;
  };
  const SAG = 0.036;                            // droop angle of the long arm (rad)
  const sagK = t => {
    if (t < T0(7) + 0.4) return 0;
    if (t < T0(9)) return prog(t, T0(7) + 0.4, 1.6, ease.out) + 0.06 * Math.sin((t - T0(7)) * 5) * (t > T0(8) ? 1 : 0);
    if (t < T0(10)) return 1 - prog(t, T0(9) + 1.4, 1.4, ease.inOut);
    if (t < T0(11)) return 0.12 * Math.sin((t - T0(10)) * 4.5) * Math.exp(-(t - T0(10)) * 0.9) * (t < T0(10) + 0.3 ? 0 : 1);
    return 0;
  };
  const LEAF_UP = 80 * Math.PI / 180;
  const leafA = t => {
    if (t < T0(1) + 1.3) return 0;
    if (t < T0(3)) return LEAF_UP * prog(t, T0(1) + 1.3, 2.4, ease.inOut);
    return LEAF_UP * (1 - 0.65 * prog(t, T0(3) + 0.15, 1.3, ease.inOut) + 0.65 * prog(t, T0(3) + 1.8, 1.5, ease.inOut));
  };

  // ---------------- world: dock along X, bridge along Z ----------------
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 2 * HW + 1), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const landBox = (x0, x1, z0, z1, c = 0xd3cab8, y0 = -12, y1 = QY, opts = {}) => kit.box(scene, [x1 - x0, y1 - y0, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2], opts);
  landBox(-1500, 1500, HW, 1500);
  landBox(-1500, -12, -1500, -HW); landBox(12, 1500, -1500, -HW); landBox(-12, 12, -1500, -HW - 16);
  const xrayMat = kit.mat(0xd3cab8, { unique: true, transparent: true, opacity: 1 });
  const xrayQuay = landBox(-12, 12, -HW - 16, -HW, 0, -12, QY, { material: xrayMat });
  // quay walls + coping
  const wallX = kit.mat(0x7d6a5a, { unique: true, transparent: true, opacity: 1 });
  for (const s of [-1, 1]) for (const [x0, x1] of (s > 0 ? [[-1500, 1500]] : [[-1500, -12], [12, 1500], [-12, 12]])) {
    const mid = s < 0 && x0 === -12;
    kit.box(scene, [x1 - x0, QY + 1.5, 0.6], 0x7d6a5a, [(x0 + x1) / 2, -1.5, s * (HW + 0.2)], mid ? { material: wallX } : {});
    kit.box(scene, [x1 - x0, 0.2, 1.0], 0xe6dccb, [(x0 + x1) / 2, QY, s * (HW + 0.4)], mid ? { material: wallX } : {});
  }
  // naive bascule pit under the south quay (x-ray in S3)
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [12, 0.6, 12], 0x6f757b, [0, -11, -HW - 7]);
  for (const s of [-1, 1]) kit.box(pit, [0.5, 13, 12], 0x8a9096, [s * 6, -11, -HW - 7]);
  kit.box(pit, [12, 13, 0.5], 0x8a9096, [0, -11, -HW - 13]);
  kit.box(pit, [11.4, 0.1, 11.4], 0x3f7f9c, [0, -10, -HW - 7], { roughness: 0.2 });
  // promenade props: bollards, lamps, trees (instanced)
  const bollards = [], posts = [], heads = [], trunks = [], crowns = [];
  for (const s of [-1, 1]) for (let x = -522; x <= 522; x += 6) {
    if (Math.abs(x) < 6) continue;
    bollards.push([0.35, 0.8, x, QY, s * (HW + 0.9)]);
    const clearCab = s > 0 && x > -4 && x < 34;   // keep the control-cabin shot (S12) free of trees and lamps
    if ((x / 6) % 2 === 0 && !clearCab) { posts.push([0.12, 5.5, x + 3, QY, s * (HW + 5)]); heads.push([1.0, 0.3, 0.5, x + 3, QY + 5.4, s * (HW + 4.7), 0]); }
    if ((x / 6) % 3 === 0 && Math.abs(x) > 10 && !clearCab) { const sc = 0.95 + ((x * 13) & 3) * 0.1; trunks.push([0.25 * sc, 1.8 * sc, x + 1, QY, s * (HW + 10)]); crowns.push([1.4 * sc, x + 1, QY + 2.6 * sc, s * (HW + 10)]); }
  }
  instCyl(kit, scene, bollards, 0x2d3236, { rTop: 0.8 });
  instCyl(kit, scene, posts, 0x2d3236, { shadow: false });
  instBoxes(kit, scene, heads, 0xfff1c9, { shadow: false });
  instCyl(kit, scene, trunks, P.trunk, { rTop: 0.7 });
  instIco(kit, scene, crowns, P.tree);
  // red-brick warehouses on both quays, glass towers behind
  const win = { frame: [], glass: [] }, bands = [];
  const rW = rng(11);
  for (const s of [-1, 1]) {
    let x = -560;
    while (x < 560) {
      const w = 34 + Math.floor(rW() * 3) * 6, h = 16 + Math.floor(rW() * 3) * 3.6, d = 18;
      if (!(Math.abs(x + w / 2) < 26)) warehouse(kit, scene, [x + w / 2, s * (HW + 18 + d / 2)], [w, h, d], -s, Math.floor(rW() * 100), win);
      x += w + 5;
    }
  }
  const rT = rng(23);
  for (let x = -520; x < 520; x += 36 + rT() * 20) {
    tower(kit, scene, [x, -HW - 95 - rT() * 60], [18 + rT() * 10, 18 + rT() * 10, 70 + Math.pow(rT(), 1.5) * 110], Math.floor(rT() * 10), bands);
    if (rT() > 0.45) tower(kit, scene, [x + 12, HW + 110 + rT() * 60], [16 + rT() * 8, 16 + rT() * 8, 40 + rT() * 60], Math.floor(rT() * 10), bands);
  }
  instBoxes(kit, scene, win.frame, 0xefe4cf, { shadow: false });
  instBoxes(kit, scene, win.glass, 0x34495a, { shadow: false });
  instBoxes(kit, scene, bands, 0xdfe6ec, { shadow: false });
  kit.city(scene, [-700, 190, 700, 600], { seed: 5, minH: 15, maxH: 60, cell: 30, fill: 0.7 }).position.y = QY;
  kit.city(scene, [-700, -600, 700, -230], { seed: 6, minH: 20, maxH: 90, cell: 30, fill: 0.7 }).position.y = QY;
  // old dockside cranes (boom over the water)
  const craneCols = [0xc0392b, 0xd88a2b, 0x2f6f9e];
  [[-235, 1], [-150, 1], [-75, 1], [150, 1], [215, 1], [-195, -1], [-110, -1], [170, -1], [240, -1]].forEach(([x, s], n) => {
    const c = portCrane(kit, scene, [x, s * (HW + 4)], craneCols[n % 3], 0.5 + (n % 3) * 0.12); c.rotation.y = s > 0 ? Math.PI : 0;
  });
  // roads behind the warehouses with cars
  const cars = [];
  for (const s of [-1, 1]) {
    kit.box(scene, [3000, 0.05, 12], 0x4d5157, [0, QY, s * (HW + 47)]);
    for (let k = 0; k < 12; k++) {
      const dirc = k % 2 ? 1 : -1, m = kit.car(scene, [0, QY, 0], P.cars[(k * 3 + (s > 0 ? 1 : 0)) % P.cars.length], dirc > 0 ? 0 : Math.PI);
      cars.push({ m, x0: k * 53 + (s > 0 ? 17 : 0), v: dirc * (11 + (k % 3)), z: s * (HW + 47) + dirc * 2.5 });
    }
  }
  on(t => cars.forEach(c => { c.m.position.set(-320 + ((c.x0 + c.v * t) % 640 + 640) % 640, QY, c.z); }));
  // ripples
  const RN = 420, rR = rng(5), rip = [];
  const ripIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xe6f3fa), RN); ripIM.castShadow = false; scene.add(ripIM);
  for (let n = 0; n < RN; n++) rip.push({ x0: rR() * 600, z: -HW + 1 + rR() * (2 * HW - 2), v: 0.6 + rR() * 1.4, w: 1.4 + rR() * 2 });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sc = new THREE.Vector3(), _pp = new THREE.Vector3();
  on(t => { rip.forEach((r, n) => { _pp.set(-300 + ((r.x0 + r.v * t) % 600), 0.03, r.z); _sc.set(r.w, 0.05, 0.3); ripIM.setMatrixAt(n, _m.compose(_pp, _q, _sc)); }); ripIM.instanceMatrix.needsUpdate = true; });
  // promenade walkers
  const walkers = [];
  for (let n = 0; n < 110; n++) {
    const s = n % 2 ? 1 : -1, lane = [HW + 2.6, HW + 3.6, HW + 7.2, HW + 8.2][n % 4];
    walkers.push({ p: kit.person(scene, [0, QY, 0]), x0: (n * 47) % 640, v: (n % 3 ? 1 : -1) * (1.2 + (n % 5) * 0.15), z: s * lane });
  }
  on(t => walkers.forEach(w => { const x = -320 + ((w.x0 + w.v * t) % 640 + 640) % 640; const hide = Math.abs(x) < 9; w.p.visible = !hide; w.p.position.set(x, QY + Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, w.z); }));

  // ---------------- naive drawbridge leaf (S1-S3) ----------------
  const leaf = new THREE.Group(); leaf.position.set(0, QY - 0.4, -HW - 3); scene.add(leaf);
  const LL = 112;
  kit.box(leaf, [8, 1.2, LL], 0x8a9096, [0, 0, LL / 2], { center: true });
  kit.box(leaf, [7.6, 0.08, LL - 0.4], 0x9c7b55, [0, 0.64, LL / 2], { center: true });
  for (const s of [-1, 1]) kit.box(leaf, [0.3, 1.0, LL], 0xff6b3d, [s * 3.9, 1.1, LL / 2], { center: true });
  for (let z = 3; z < LL; z += 6) for (const s of [-1, 1]) kit.box(leaf, [0.1, 1.0, 0.1], 0x3a3f47, [s * 3.9, 1.1, z], { center: true });
  const leafCWMat = kit.mat(0x5d656c, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0 });
  kit.box(leaf, [10, 3.4, 6], 0, [0, -1.6, -5.5], { center: true, material: leafCWMat });
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 9, 12), kit.mat(0x3a3f47)); hinge.rotation.z = Math.PI / 2; leaf.add(hinge);

  // ---------------- the swing bridge ----------------
  const whiteSteel = kit.mat(0xf1f1ec, { unique: true, roughness: 0.55, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const deckMat = kit.mat(0xe6e6e0, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const tailMat = kit.mat(0x7d858c, { unique: true, emissive: 0xffa21a, emissiveIntensity: 0 });
  const swing = new THREE.Group(); swing.position.set(0, 0, PZ); scene.add(swing);
  const arm = new THREE.Group(); arm.position.set(0, DY, 0); swing.add(arm);
  const zc = (AL - TL) / 2, LEN = AL + TL;
  const deckBody = kit.box(arm, [DW, 1.4, LEN], 0, [0, -0.7, zc], { center: true, material: deckMat }); deckBody.name = 'deck';
  kit.box(arm, [DW + 0.2, 0.35, LEN + 0.1], 0, [0, -1.25, zc], { center: true, material: whiteSteel });
  kit.box(arm, [0.9, 0.9, LEN], 0, [0, 0.45, zc], { center: true, material: whiteSteel });          // central spine
  for (const s of [-1, 1]) kit.box(arm, [0.1, 0.1, LEN], 0x3a3f47, [s * 3.0, 1.12, zc], { center: true });
  const railPosts = [];
  for (let z = -TL + 0.5; z < AL; z += 1.5) for (const s of [-1, 1]) railPosts.push([0.08, 1.1, 0.08, s * 3.0, 0, z, 0]);
  instBoxes(kit, arm, railPosts, 0x3a3f47, { shadow: false });
  for (const s of [-1, 1]) for (let z = -TL + 2; z < AL; z += 6) kit.box(arm, [0.05, 0.05, 6], 0x9aa1a7, [s * 3.0, 0.55, z + 1], { center: true });
  // planks (wood -> recycled plastic in S15), flip with a wave
  const planks = [];
  for (let z = -TL + 0.45; z < AL - 0.3; z += 0.9) for (const s of [-1, 1]) planks.push({ x: s * 1.75, z });
  const plankIM = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.1, 0.78), kit.mat(0xffffff), planks.length);
  plankIM.receiveShadow = true; arm.add(plankIM);
  const WOOD = new THREE.Color(0xa8743f), WOOD2 = new THREE.Color(0x96652f), PLAS = new THREE.Color(0x6f777e), PLAS2 = new THREE.Color(0x7b838a);
  planks.forEach((p, i) => plankIM.setColorAt(i, i % 4 < 2 ? WOOD : WOOD2));
  const tail = kit.box(arm, [DW, 1.6, TL - 5], 0, [0, -2.2, -(TL + 5) / 2], { center: true, material: tailMat }); tail.name = 'tail';
  // mast (leans ~39 deg toward the long arm)
  const mastGeo = new THREE.CylinderGeometry(0.42, 1.55, 1, 14); mastGeo.translate(0, 0.5, 0);
  const mast = new THREE.Mesh(mastGeo, whiteSteel); mast.castShadow = true; arm.add(mast); mast.name = 'mast';
  const MB = V3(0, 0, 0), MT = V3(MAST_TOP[0], MAST_TOP[1] - DY, MAST_TOP[2]);
  const mastFoot = kit.box(arm, [2.6, 2.2, 3.6], 0, [0, 0, 0.6], { material: whiteSteel });
  // cables: two segments each so they can vibrate
  const NC = 12, cables = [];
  for (let k = 0; k < NC; k++) {
    const f = 0.3 + 0.7 * k / (NC - 1);
    const M = MB.clone().lerp(MT, f), D = V3(0, 0.9, 12 + k * (80 - 12) / (NC - 1));
    const a = kit.rod(arm, [0, 0, 0], [0, 1, 0], 0.075, 0xe9ecef), b = kit.rod(arm, [0, 0, 0], [0, 1, 0], 0.075, 0xe9ecef);
    const dirv = D.clone().sub(M).normalize(), nrm = new THREE.Vector3().crossVectors(dirv, V3(1, 0, 0)).normalize();
    cables.push({ M, D, a, b, nrm, touch: 1e9 });
  }
  // pivot cone (white concrete) + turntable, x-ray in S11
  const coneMat = kit.mat(0xf4f2ec, { unique: true, transparent: true, opacity: 1, emissive: 0xffc94a, emissiveIntensity: 0 });
  const coneH = DY - 1.6 + 2;
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.5, coneH, 28), coneMat); cone.position.set(0, -2 + coneH / 2, PZ); cone.castShadow = cone.receiveShadow = true; scene.add(cone); cone.name = 'cone';
  const ringTop = kit.box(scene, [1, 1, 1], 0x3a3f47, [0, 0, 0]); ringTop.visible = false;
  // gear ring turns with the bridge; motors with pinions sit still in the cone
  const gear = new THREE.Group(); gear.position.set(0, DY - 2.3, 0); swing.add(gear);
  const gearMat = kit.mat(0xffb02e, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0xff8a00, emissiveIntensity: 0.25 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.28, 8, 36), gearMat); ring.rotation.x = Math.PI / 2; gear.add(ring);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; const tth = kit.box(gear, [0.4, 0.4, 0.3], 0, [Math.cos(a) * 2.65, -0.2, Math.sin(a) * 2.65], { material: gearMat }); tth.rotation.y = -a; }
  const motors = [];
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + Math.PI / 4, g = new THREE.Group(); g.position.set(Math.cos(a) * 3.3, DY - 3.0, PZ + Math.sin(a) * 3.3); scene.add(g);
    kit.box(g, [0.9, 1.0, 0.9], 0x2f63b8, [0, -0.3, 0]);
    const pin = new THREE.Group(); pin.position.y = 0.75; g.add(pin);
    for (let j = 0; j < 6; j++) { const b = kit.box(pin, [0.9, 0.3, 0.16], 0xe8402f, [0, 0, 0], { center: true }); b.rotation.y = j * Math.PI / 6; }
    motors.push({ g, pin });
  }
  // fixed approach spans
  const fixedMat = kit.mat(0xe6e6e0);
  const fixedPlankMat = kit.mat(0xa8743f, { unique: true });
  const fixed = new THREE.Group(); scene.add(fixed);
  for (const [z0, z1] of [[-75, -50.2], [52.7, 85]]) {
    const zm = (z0 + z1) / 2, L = z1 - z0;
    kit.box(fixed, [DW, 1.4, L], 0, [0, DY - 0.7, zm], { center: true, material: fixedMat });
    kit.box(fixed, [DW - 0.4, 0.1, L], 0, [0, DY + 0.03, zm], { center: true, material: fixedPlankMat });
    kit.box(fixed, [0.9, 0.9, L], 0, [0, DY + 0.45, zm], { center: true, material: whiteSteel });
    for (const s of [-1, 1]) { kit.box(fixed, [0.1, 0.1, L], 0x3a3f47, [s * 3.0, DY + 1.12, zm], { center: true }); for (let z = z0 + 0.5; z < z1; z += 1.5) kit.box(fixed, [0.08, 1.1, 0.08], 0x3a3f47, [s * 3.0, DY, z]); }
  }
  for (const z of [-52.2, 54.2]) { const pr = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, DY + 1, 14), kit.mat(0xf4f2ec)); pr.position.set(0, (DY - 1.4) / 2 - 0.5, z); pr.castShadow = true; fixed.add(pr); }
  const lockMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa000, emissiveIntensity: 0 });
  const locks = [-50.1, 52.6].map(z => kit.box(fixed, [DW + 0.3, 0.3, 0.4], 0, [0, DY - 1.0, z], { material: lockMat }));
  // computer control cabin (east end of the north approach)
  const cabin = new THREE.Group(); cabin.position.set(8.5, QY, 62); scene.add(cabin);
  kit.box(cabin, [3.6, 3.2, 4.4], 0xf1f1ec, [0, 0, 0]);
  kit.box(cabin, [3.8, 0.3, 4.6], 0x3a3f47, [0, 3.2, 0]);
  kit.box(cabin, [0.1, 1.6, 3.8], 0x2d3a46, [1.85, 1.2, 0]);
  const screenMat = kit.mat(0x103020, { unique: true, emissive: 0x2bff88, emissiveIntensity: 0.4 });
  const screens = [-0.95, 0.95].map(z => kit.box(cabin, [0.12, 0.9, 1.4], 0, [1.95, 1.55, z], { material: screenMat }));
  kit.box(cabin, [0.5, 0.9, 3.6], 0xd9d4cb, [2.2, 0, 0]);
  const beacon = kit.box(cabin, [0.5, 0.5, 0.5], 0, [1.2, 3.5, 1.6], { material: kit.mat(0x552200, { unique: true, emissive: 0xffa000, emissiveIntensity: 0 }) });

  // crossing walkers (queue at the approach ends until the deck locks)
  const crossers = [];
  for (let n = 0; n < 26; n++) {
    const north = n % 2 === 0, k = Math.floor(n / 2);
    crossers.push({ p: kit.person(scene, [0, DY, 0]), dir: north ? -1 : 1, q: north ? 56.2 + k * 1.3 : -56.2 - k * 1.3, x: (k % 2 ? 1.4 : 2.0) * (north ? -1 : 1) * (k % 3 === 2 ? -1 : 1), v: 1.5 + (n % 4) * 0.15, spread: -72 + ((n * 61) % 152) });
  }
  on(t => crossers.forEach((c, n) => {
    let z;
    if (t < LOCK) z = c.q;
    else if (t < T0(15)) z = c.q + c.dir * c.v * 1.6 * (t - LOCK);
    else z = -74 + (((c.spread + c.dir * c.v * (t - T0(15))) + 74) % 158 + 158) % 158;
    const y = t < T0(4) ? QY : DY;
    c.p.position.set(c.x, y + (t >= LOCK ? Math.abs(Math.sin(t * 7 + n)) * 0.06 : 0), z);
  }));

  // boats
  const shipA = tallShip(kit, scene, 0x2d3a46), shipB = tallShip(kit, scene, 0x7a2f3a);
  const boatA = motorboat(kit, scene), boatB = motorboat(kit, scene, 0xf4f1ea, 0xe8402f), boatC = motorboat(kit, scene, 0x24476b, 0xf4f1ea), boatD = motorboat(kit, scene, 0xf4f1ea, 0x2f6f5e);
  const runs = [
    { b: shipA, a: 0, e: T0(4), x0: -118, v: -7, z: 20, ry: Math.PI },
    { b: boatA, a: 0, e: T0(1), x0: -150, v: 9, z: 40, ry: 0 },
    { b: shipB, a: T0(6), e: T0(8), x0: 47, v: -7, z: 14, ry: Math.PI },
    { b: boatB, a: T0(11), e: T0(13), x0: 60, v: -9, z: 26, ry: Math.PI },
    { b: boatC, a: T0(12) - 0.5, e: T0(14), x0: 30, v: -10, z: 4, ry: Math.PI },
    { b: boatD, a: T0(15), e: 1e9, x0: 14, v: 5.5, z: 16, ry: 0 },
    { b: boatA, a: T0(16), e: 1e9, x0: 120, v: -5, z: -12, ry: Math.PI },
  ];
  on(t => {
    [shipA, shipB, boatA, boatB, boatC, boatD].forEach(b => (b.visible = false));
    runs.forEach((r, n) => { if (t >= r.a && t < r.e) { r.b.visible = true; r.b.position.set(r.x0 + r.v * (t - r.a), Math.sin(t * 2 + n) * 0.06, r.z); r.b.rotation.set(Math.sin(t * 1.7 + n) * 0.015, r.ry, 0); } });
  });

  // gulls wheeling behind the finale + walkers passing behind Gus
  const gulls = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.28, 0.3], 0xf4f4f0, [0, 0, 0], { center: true });
    kit.box(g, [0.3, 0.2, 0.2], 0xf2b632, [0.55, 0.02, 0], { center: true });
    const wings = [-1, 1].map(sd => { const pv = new THREE.Group(); g.add(pv); kit.box(pv, [0.5, 0.06, 1.3], 0xdfe3e6, [0, 0, sd * 0.65], { center: true }); pv.userData.sd = sd; return pv; });
    g.scale.setScalar(1.6); g.visible = false; gulls.push({ g, wings, ph: n * 1.7, r: 9 + (n % 4) * 4, cx: 16 + (n % 3) * 9, cy: 9 + (n % 5) * 2.2, v: 0.5 + (n % 3) * 0.12 });
  }
  on(t => gulls.forEach((b, n) => {
    b.g.visible = t >= T0(16);
    if (!b.g.visible) return;
    const a = b.ph + b.v * (t - T0(16)) * (n % 2 ? 1 : -1);
    b.g.position.set(b.cx + Math.cos(a) * b.r * 0.6, b.cy + Math.sin(a * 2) * 1.2, -7 + Math.sin(a) * b.r);
    b.g.rotation.y = -a * (n % 2 ? 1 : -1) + (n % 2 ? Math.PI : 0);
    b.wings.forEach(w => (w.rotation.x = w.userData.sd * Math.sin(t * 9 + n) * 0.7));
  }));
  const passers = [[-1.2, 1, 0.6], [1.8, -1, 1.5], [-1.4, -1, 2.3], [2.0, 1, 3.1], [-1.0, 1, 3.8]].map(([x, d, dt], n) => ({ p: kit.person(scene, [0, DY, 0]), x, d, tc: T0(17) + dt, v: 1.6 }));
  on(t => passers.forEach((w, n) => { w.p.visible = t >= T0(16); w.p.position.set(w.x, DY + Math.abs(Math.sin(t * 7 + n)) * 0.06, -7 + w.d * w.v * (t - w.tc)); }));

  // Gus + notes + bubble
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const notes = []; for (let k = 0; k < 6; k++) { const n = note(kit, scene); n.visible = false; notes.push(n); }
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bubNext.visible = false;
  const GUS_L = V3(-3.0, 1.16, 25);     // arm-local perch on the west railing for the finale

  // ---------------- HUD labels ----------------
  const huds = [];
  const H = (text, t0, t1, ny, frac = 0.085, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; huds.push({ s, t0, t1, nx: 0, ny, frac }); return s; };
  const TOP = 0.64, BOT = -0.62, RED = { color: '#ff4a2e', stroke: '#ffffff' };
  H('≈ 100 m', at(/^100/, 2, 1.6), T1(2) + 0.1, TOP, 0.1);
  H('DEEP PIT', at(/pit/i, 3, 2.6), T1(3) + 0.1, TOP);
  H('COUNTERWEIGHT', at(/counterweight/i, 3, 1.4), T1(3) + 0.1, BOT, 0.075);
  H('SWING IT!', at(/swing/i, 4, 2.5), T1(4) + 0.1, TOP);
  H('ONE PIVOT', at(/pivot/i, 5, 1.2), T1(5) + 0.1, TOP);
  H('90°', at(/^90/, 6, 0.8), T1(6) + 0.1, TOP, 0.11);
  H('DROOP!', at(/droop/i, 7, 2.8), T1(7) + 0.1, TOP, 0.1, RED);
  H('STEEL MAST', at(/mast/i, 8, 2.0), T1(8) + 0.1, TOP);
  H('CABLES', T0(9) + 0.4, T0(10), TOP);
  H('HEAVY TAIL', at(/tail/i, 10, 1.0), T1(10) + 0.1, BOT, 0.075);
  H('BALANCED', at(/balances/i, 10, 1.8) + 0.2, T1(10) + 0.1, TOP);
  H('MOTORS', at(/motors/i, 11, 1.2), T1(11) + 0.1, BOT, 0.075);
  H('≈ 2 MIN', at(/^two/i, 11, 3.6), T1(11) + 0.1, TOP, 0.1);
  H('COMPUTER CONTROL', at(/computer/i, 12, 0.6), T1(12) + 0.1, TOP, 0.075);
  H('LOCKED', LOCK, T1(14) + 0.1, TOP);
  H('RECYCLED PLASTIC', at(/recycled/i, 15, 2.8), T1(15) + 0.1, TOP, 0.075);
  H('PUENTE DE LA MUJER', T0(16) + 0.5, T0(17), 0.76, 0.085);
  H('Buenos Aires', T0(16) + 1.0, T0(17), 0.47, 0.06);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(1, 1, 1), tmpP = new THREE.Vector3();
  const armToWorld = v => { swing.updateMatrixWorld(true); return v.clone().applyMatrix4(arm.matrixWorld); };
  let gusWorld = V3(0, 0, 0), lastK = 0;

  // ---------------- timeline update ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    // naive leaf + pit
    const naive = t >= T0(1) && t < T0(4) + 0.4;
    leaf.visible = naive; leaf.rotation.x = -leafA(t);
    if (naive) { const sIn = t < T0(1) + 0.6 ? prog(t, T0(1), 0.6, ease.back) : 1, sOut = t > T0(4) ? 1 - prog(t, T0(4), 0.4, ease.in) : 1; leaf.scale.set(1, 1, Math.max(0.001, sIn * sOut)); }
    leafCWMat.emissiveIntensity = t >= T0(3) && t < T0(4) ? 0.5 + 0.4 * Math.sin(t * 7) : 0;
    const xs = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.4) : 0;
    xrayMat.opacity = 1 - 0.85 * xs; xrayMat.depthWrite = xs < 0.5; wallX.opacity = 1 - 0.85 * xs; wallX.depthWrite = xs < 0.5;
    waterMat.opacity = 1 - 0.45 * xs; waterMat.depthWrite = xs < 0.5;
    pit.visible = t < T0(4) + 0.4;

    // swing bridge
    const k = openK(t), bridgeOn = t >= T0(4);
    swing.visible = bridgeOn; fixed.visible = bridgeOn;
    const sIn = prog(t, T0(4), 0.6, ease.back);
    swing.scale.set(1, 1, Math.max(0.001, t < T0(4) + 0.6 ? sIn : 1));
    fixed.scale.set(1, Math.max(0.001, t < T0(4) + 0.6 ? sIn : 1), 1);
    swing.rotation.y = -Math.PI / 2 * k;
    arm.rotation.x = SAG * sagK(t);
    deckMat.emissiveIntensity = t >= T0(7) && t < T0(8) ? 0.25 * Math.max(0, Math.sin((t - T0(7)) * 7)) : 0;
    // cone rises in S5
    const cK = t < T0(5) ? 0 : prog(t, T0(5) + 0.3, 0.9, ease.back);
    cone.visible = cK > 0.001; cone.scale.set(1, Math.max(0.001, cK), 1); cone.position.y = -2 + coneH * cK / 2;
    coneMat.emissiveIntensity = t >= T0(5) && t < T0(6) ? 0.35 * Math.max(0, Math.sin((t - T0(5) - 1.2) * 5)) : 0;
    const xc = t >= T0(11) && t < T0(12) ? prog(t, T0(11), 0.4) : 0;
    coneMat.opacity = 1 - 0.6 * xc; coneMat.depthWrite = xc < 0.5;
    gear.visible = xc > 0.2; motors.forEach(m => (m.g.visible = gear.visible));
    const dk = k - lastK; lastK = k;
    motors.forEach((m, i) => { m.pin.rotation.y += dk * 60 + (gear.visible ? 0.02 : 0); });
    // mast + cables
    const mK = t < T0(8) ? 0 : prog(t, T0(8) + 0.5, 1.8, ease.out);
    mast.visible = mastFoot.visible = mK > 0.001;
    setRod(mast, MB, MB.clone().lerp(MT, Math.max(0.001, mK)));
    const cK2 = t < T0(9) ? 0 : prog(t, T0(9) + 0.1, 1.5, ease.out);
    cables.forEach((c, n) => {
      const g = clamp(cK2 * 1.6 - n * 0.05), vis = g > 0.001;
      c.a.visible = c.b.visible = vis; if (!vis) return;
      const E = c.M.clone().lerp(c.D, g), mid = c.M.clone().lerp(E, 0.5);
      const dt = t - c.touch; if (dt > 0 && dt < 3) mid.addScaledVector(c.nrm, 0.9 * Math.exp(-dt * 1.6) * Math.sin(dt * 34));
      setRod(c.a, c.M, mid); setRod(c.b, mid, E);
    });
    whiteSteel.emissiveIntensity = t >= T0(9) && t < T0(9) + 2.2 ? 0.12 * Math.max(0, Math.sin((t - T0(9)) * 6)) : 0;
    tailMat.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.45 * Math.max(0, Math.sin((t - T0(10)) * 5)) : 0;
    // planks: wood -> recycled plastic wave (S15), flip as they change
    const wave0 = T0(15) + 0.3;
    planks.forEach((p, i) => {
      const tf = wave0 + (AL - p.z) / 26, f = t < T0(15) ? 0 : prog(t, tf, 0.4, ease.inOut);
      tmpQ.setFromEuler(tmpE.set(Math.PI * f, 0, 0)); tmpP.set(p.x, 0.04 + Math.sin(Math.PI * f) * 0.5, p.z);
      plankIM.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
      plankIM.setColorAt(i, f < 0.5 ? (i % 4 < 2 ? WOOD : WOOD2) : (i % 4 < 2 ? PLAS : PLAS2));
    });
    plankIM.instanceMatrix.needsUpdate = true; plankIM.instanceColor.needsUpdate = true;
    fixedPlankMat.color.copy(t < wave0 + 0.6 ? WOOD : PLAS);
    // locks + cabin
    lockMat.emissiveIntensity = t >= LOCK && t < LOCK + 1.6 ? 1.2 * (Math.sin((t - LOCK) * 14) > 0 ? 1 : 0.2) : 0;
    screenMat.emissiveIntensity = t >= T0(12) && t < T0(13) ? (Math.sin(t * 10) > 0 ? 1.4 : 0.3) : 0.4;
    beacon.material.emissiveIntensity = (t >= T0(11) && t < T0(15)) ? (Math.sin(t * 8) > 0 ? 1.5 : 0.1) : 0;

    // Gus: S13 plucks the cables (bridge open), S17 perched on the railing
    gus.visible = false; notes.forEach(n => (n.visible = false));
    cables.forEach(c => (c.touch = 1e9));
    if (t >= T0(13) && t < T0(14)) {
      gus.visible = true;
      const tA = T0(13) + 0.45, step = 0.31;
      cables.forEach((c, n) => (c.touch = tA + n * step));
      const fpos = clamp((t - tA) / step, -1.2, NC - 1);
      const mids = cables.map(c => c.M.clone().lerp(c.D, 0.5).add(V3(1.1, 0.2, 0)));
      let L;
      if (fpos < 0) L = mids[0].clone().add(V3(2.5, -2.5, -6).multiplyScalar(-fpos / 1.2));
      else { const i0 = Math.floor(fpos), i1 = Math.min(NC - 1, i0 + 1), fr = fpos - i0; L = mids[i0].clone().lerp(mids[i1], ease.inOut(fr)); L.y += Math.sin(fr * Math.PI) * 0.6; }
      gusWorld = armToWorld(L);
      gus.position.copy(gusWorld).add(V3(0, -0.6, 0));
      gus.rotation.set(0, Math.PI - 0.25, -0.25);
      gus.userData.flap(t, true);
      cables.forEach((c, n) => {
        const dt = t - c.touch, nn = notes[n % notes.length];
        if (dt > 0 && dt < 1.4) {
          nn.visible = true; const pw = armToWorld(c.M.clone().lerp(c.D, 0.5).add(V3(1.6, 0, 0)));
          nn.position.copy(pw).add(V3(0, 1.0 + dt * 2.0, 0.5 + dt * 0.4));
          nn.rotation.z = Math.sin(dt * 6) * 0.3;
          nn.scale.setScalar(Math.max(0.001, 0.9 * ease.back(clamp(dt / 0.3)) * (1 - clamp((dt - 1.0) / 0.4))));
        }
      });
      if (t > tA + (NC - 1) * step + 0.4) { const dt = t - (tA + (NC - 1) * step + 0.4); gus.rotation.z = -0.25 + Math.sin(dt * 10) * 0.2; }
    } else if (t >= T0(17) - 0.05) {
      gus.visible = true;
      gusWorld = armToWorld(GUS_L);
      const tt = t - T0(17);
      gus.position.copy(gusWorld);
      gus.position.y += Math.abs(Math.sin(tt * 4.2)) * 0.05;
      gus.rotation.set(0, -Math.PI / 2 - 0.55 + Math.sin(tt * 1.6) * 0.08, Math.sin(tt * 6.5) * 0.04);
      gus.userData.flap(t, false);
      gus.children.forEach(ch => { if (ch.isGroup && ch.userData.side) ch.rotation.x = ch.userData.side * (0.15 + 0.2 * Math.max(0, Math.sin(tt * 5))); });
    }
    bubNext.visible = t >= T0(17) + 0.5;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: rush low along the north quay, under crane portals, past lamps, walkers and a tall ship, to the empty crossing
  dir.follow(0, (t, u) => {
    const e = 0.55 * u + 0.45 * ease.out(u);
    const x = lerp(-300, -22, e);
    return { pos: [x, QY + 2.3 + 3.5 * ease.in(u), HW + 4 + 3 * ease.in(u)], look: [lerp(x + 40, 0, ease.in(u)), QY + 2.2, lerp(HW + 1, HW + 2, u)] };
  })
    // S1 naive leaf spans then tips up
    .add({ t0: T0(1), from: { pos: [62, 16, -8], look: [0, 6, -26] }, to: { pos: [72, 34, 22], look: [0, 32, -38] }, push: 0.05, drift: 0.2 })
    // S2 climb the raised leaf (100 m wall)
    .follow(T0(2), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(18, 26, e), lerp(8, 74, e), lerp(-28, -18, e)], look: [0, lerp(22, 96, e), lerp(-48, -40, e)] }; })
    // S3 x-ray: counterweight into the pit
    .add({ t0: T0(3), from: { pos: [36, 8, -HW + 32], look: [0, -3, -HW - 6] }, to: { pos: [11, 1.0, -HW + 11], look: [0, -5, -HW - 6] }, push: 0.03, drift: 0.7 })
    // S4 twist: the deck swings like a gate
    .add({ t0: T0(4), orbit: { center: [0, 2, -5], radius: 75, radius2: 60, height: 42, height2: 32, a0: 0.75, a1: 0.35, lookY: 0 }, push: 0 })
    // S5 low at the waterline: the cone rises
    .add({ t0: T0(5), from: { pos: [24, 4.0, PZ + 20], look: [0, 1.8, PZ] }, to: { pos: [13, 3.4, PZ + 12], look: [0, 2.0, PZ] }, push: 0, drift: 0.6 })
    // S6 wide: turns 90 deg, tall ship sails through
    .add({ t0: T0(6), from: { pos: [62, 42, 72], look: [-12, 0, 2] }, to: { pos: [48, 30, 58], look: [-16, 2, -4] }, push: 0, drift: 0.22 })
    // S7 along the drooping arm (open, along -x)
    .add({ t0: T0(7), from: { pos: [-24, 5.5, PZ + 9], look: [-60, 1.5, PZ] }, to: { pos: [-36, 4.5, PZ + 8], look: [-75, 0.8, PZ] }, push: 0, drift: 0.08 })
    // S8 mast grows from the pivot
    .add({ t0: T0(8), from: { pos: [16, 4, PZ + 20], look: [-8, 6, PZ] }, to: { pos: [12, 9, PZ + 26], look: [-20, 20, PZ] }, push: 0, drift: 0.2 })
    // S9-S10 orbit the pivot: cables tighten, tail balances, bridge swings shut
    .add({ t0: T0(9), orbit: { center: [0, 8, PZ], radius: 62, radius2: 44, height: 14, height2: 12, a0: 0.25, a1: 1.35, lookY: 6 }, push: 0 })
    // S11 x-ray in the cone: motors spin, bridge opens
    .add({ t0: T0(11), from: { pos: [12, 1.1, PZ + 10.5], look: [0, 1.2, PZ] }, to: { pos: [9, 1.5, PZ + 8], look: [0, 1.4, PZ] }, push: 0, drift: 0.4 })
    // S12 the control cabin, bridge open behind, boat passes
    .add({ t0: T0(12), from: { pos: [21, QY + 3.0, 67], look: [2, QY + 1, 46] }, to: { pos: [17.5, QY + 2.6, 64], look: [0, QY + 1, 42] }, push: 0, drift: 0.2 })
    // S13 Gus plucks the cables
    .follow(T0(13), (t, u) => { const g = gusWorld; return { pos: [g.x + 3.2 - 1.2 * u, g.y + 0.9, g.z + 7.6 - 1.2 * u], look: [g.x - 1.2, g.y + 0.1, g.z] }; })
    // S14 aerial: bridge closes and locks, walkers set off
    .add({ t0: T0(14), from: { pos: [58, 38, -82], look: [-6, 0, -4] }, to: { pos: [44, 26, -66], look: [-4, 2, 4] }, push: 0, drift: 0.2 })
    // S15 low along the deck edge: planks flip to recycled plastic
    .follow(T0(15), (t, u) => { const z = lerp(PZ + 74, PZ + 36, u); return { pos: [4.3, DY + 1.3, z], look: [0.6, DY + 0.4, z - 22] }; })
    // S16 golden-hour hero orbit
    .add({ t0: T0(16), from: { pos: [118, 40, 30], look: [0, 10, 0] }, to: { pos: [96, 32, 42], look: [0, 12, 4] }, push: 0, drift: 0.2 })
    // S17 finale: push in on Gus on the railing (low third, side / three-quarter view)
    .follow(T0(17), (t, u) => {
      const G = armToWorld(GUS_L), C = G.clone().add(V3(0, 0.75, 0));
      const d = lerp(9.4, 7.4, ease.cruise(u)), a = lerp(0.38, -0.12, ease.cruise(u));
      const hc = 0.45, ang = Math.atan2(-hc, d) + 0.2066, hl = hc + d * Math.tan(ang);
      const pos = V3(C.x - Math.cos(a) * d, C.y + hc, C.z + Math.sin(a) * d);
      return { pos: pos.toArray(), look: [C.x, C.y + hl, C.z] };
    }, { noPunch: true });
  dir.punch([T0(2), at(/^100/, 2), T0(4), at(/^90/, 6), T0(7), T0(8), at(/^two/i, 11), T0(13) + 0.5, T0(16) + 0.5].map(t => ({ t, amount: 6 })));

  // overlays follow the camera: run after the Director has placed it
  const base = dir.apply.bind(dir);
  const _v = new THREE.Vector3();
  dir.apply = t => {
    const i = base(t); camera.updateMatrixWorld();
    huds.forEach(h => { h.s.visible = t >= h.t0 && t < h.t1; if (h.s.visible) hud(camera, h.s, h.nx, h.ny, h.frac * Math.max(0.001, prog(t, h.t0, 0.35, ease.back)), 30); });
    if (bubNext.visible) {
      // beside Gus's head (in front of the beak), kept below the caption band
      const head = gus.localToWorld(V3(0.75, 1.25, 0)); _v.copy(head).project(camera);
      const dist = head.distanceTo(camera.position) * 0.9;
      const frac = 0.075 * Math.max(0.001, prog(t, T0(17) + 0.5, 0.4, ease.back));
      hud(camera, bubNext, _v.x + 0.07, Math.min(_v.y - 0.02, -0.19 - 2 * 0.075), frac, dist);
    }
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(1) + 3.6, type: 'thud' }, { t: T0(5) + 1.0, type: 'thud' }, { t: LOCK, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T0(17) + 0.5, type: 'pop' });
  for (let n = 0; n < NC; n++) sfx.push({ t: T0(13) + 0.45 + n * 0.31, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera audit + clear-view check (kit.isClear) — logged, not fatal
  const upd = t => updaters.forEach(f => f(t));
  const dyn = [swing, leaf, gus, ...notes, ...gulls.map(b => b.g), ...passers.map(w => w.p), shipA, shipB, boatA, boatB, boatC, boatD, ...walkers.map(w => w.p), ...crossers.map(c => c.p), ...cars.map(c => c.m), ...motors.map(m => m.g), cone];
  const hits = camAudit(THREE, scene, camera, dir, upd, DUR, dyn, 0.2);
  const solid = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== water && !(o.geometry && o.geometry.type === 'PlaneGeometry')) solid.push(o); });
  const blocked = [], f = new THREE.Vector3();
  for (let t = 0; t < DUR; t += 0.4) {
    upd(t); dir.apply(t); scene.updateMatrixWorld(true); camera.getWorldDirection(f);
    const c = camera.position, to = c.clone().addScaledVector(f, 6);
    if (!kit.isClear(solid.filter(o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }), c.toArray(), to.toArray(), 0)) blocked.push(t.toFixed(1));
  }
  console.error(`puente: camera audit ${hits.length} hits ${hits.slice(0, 30).join(' | ')} || view blocked within 6 m at: ${blocked.join(',')}`);
  return { director: dir, update: upd, sfx };
}

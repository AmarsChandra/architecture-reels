// Villa Girasole: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): a hill near Verona. Plateau (y = G) of radius 48 around the origin, slopes down to y = 0 at r = 160.
// South is +z (village, road, distant city). Vineyard rows run along x.
// Fixed round base (drum) radius R, height HB, centred at the origin. The L-shaped house sits in group `rot`
// (rotation.y = psi(t)); wing A runs along local +x, wing B along local +z, corner square around the tower.
import { withFollow, screenPlace, toScreen, inst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, sun } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W_ = words || [];
  const atIn = (re, i) => (W_.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.5) => atIn(re, i) ?? (T0(i) + d);
  scene.fog.near = 260; scene.fog.far = 1100;
  const _o = new THREE.Object3D(), _c = new THREE.Color();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // ---------------- terrain ----------------
  const G = 14, RP = 48, RS = 160;
  const hR = r => (r <= RP ? G : r >= RS ? 0 : G * (1 - smooth((r - RP) / (RS - RP))));
  const hXZ = (x, z) => hR(Math.hypot(x, z));
  const grass = kit.mat(0x9cc46f, { roughness: 0.95 }), soil = kit.mat(0xc6a676, { roughness: 1 });
  kit.box(scene, [3000, 2, 3000], 0, [0, -2.02, 0], { material: soil });
  { const pts = []; for (let r = RP - 0.5; r <= RS + 6; r += 4) pts.push(new THREE.Vector2(r, hR(r) - 0.02)); pts.push(new THREE.Vector2(RS + 6, -0.05));
    const g = new THREE.LatheGeometry(pts.reverse(), 72); const m = new THREE.Mesh(g, soil); m.receiveShadow = true; scene.add(m); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(RP, RP, 1, 72), grass); m.position.y = G - 0.5; m.receiveShadow = true; scene.add(m); }

  // vineyard rows (instanced hedges + posts)
  const rV = rng(5), vineL = [];
  const inVillage = (x, z) => x > -150 && x < 150 && z > 168 && z < 340;
  for (let z = -300; z <= 330; z += 2.6) for (let x = -300; x <= 300; x += 6.2) {
    const r = Math.hypot(x, z); if (r < RP + 4 || r > 330 || inVillage(x, z)) continue;
    vineL.push([x + rV() * 0.4, z, 5.4 + rV() * 0.4, 1.35 + rV() * 0.35]);
  }
  const vines = inst(scene, unit, kit.mat(0xffffff), vineL.length);
  vineL.forEach(([x, z, l, h], i) => { _o.position.set(x, hXZ(x, z) + h / 2, z); _o.rotation.set(0, 0, 0); _o.scale.set(l, h, 0.62); _o.updateMatrix(); vines.setMatrixAt(i, _o.matrix); _c.setHex([0x4f7f33, 0x5b8c3a, 0x46752e, 0x679842][i % 4]); vines.setColorAt(i, _c); });
  vines.instanceColor.needsUpdate = true;
  const postL = vineL.filter((v, i) => i % 2 === 0);
  const posts = inst(scene, unit, kit.mat(0x7a5a3c), postL.length);
  postL.forEach(([x, z, l, h], i) => { _o.position.set(x + l / 2 + 0.3, hXZ(x, z) + 0.9, z); _o.scale.set(0.12, 1.8, 0.12); _o.updateMatrix(); posts.setMatrixAt(i, _o.matrix); });

  // cypresses along the hill road and the plateau rim, scattered olive trees
  const rT = rng(9), cyL = [];
    for (let z = -320; z < 170; z += 9) cyL.push([-66 + rT(), z, 0.9 + rT() * 0.5], [-54 + rT(), z + 4, 0.9 + rT() * 0.5]);
  for (let x = -300; x < 300; x += 11) cyL.push([x, 176 - 6, 1 + rT() * 0.4]);
  const cyF = cyL.filter(([x, z]) => Math.hypot(x, z) > RP || Math.hypot(x, z) > RP - 0.5);
  const cyp = inst(scene, new THREE.ConeGeometry(1.3, 11, 7), kit.mat(0x2f5a34), cyF.length);
  cyF.forEach(([x, z, s], i) => { _o.position.set(x, hXZ(x, z) + 5.2 * s, z); _o.rotation.set(0, rT() * 3, 0); _o.scale.set(s, s, s); _o.updateMatrix(); cyp.setMatrixAt(i, _o.matrix); });
  for (let n = 0; n < 30; n++) { const a = rT() * 6.28, r = 170 + rT() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r; if (inVillage(x, z)) continue; kit.tree(scene, [x, hXZ(x, z), z], 1.6 + rT()); }
  // hill road (gravel strip) from the plateau down to the village road
  const gravel = kit.mat(0xe0d3b6);
  for (let z = -2; z < 176; z += 6) { const x = -60; const m = kit.box(scene, [5, 0.2, 6.4], 0, [x, hXZ(x, z) - 0.05, z], { material: gravel }); m.rotation.x = -Math.atan2(hXZ(x, z + 3) - hXZ(x, z - 3), 6); }

  // village (south), road, distant city, far hills
  const rH = rng(17), houseL = [];
  for (let x = -130; x < 130; x += 13) for (let z = 192; z < 330; z += 14) if (rH() < 0.75 && !(Math.abs(x) < 14 && z < 230)) houseL.push([x + rH() * 3, z + rH() * 3, 7 + rH() * 4, 8 + rH() * 4, 5 + rH() * 6]);
  const hw = inst(scene, unit, kit.mat(0xffffff), houseL.length), hroof = inst(scene, new THREE.ConeGeometry(0.75, 1, 4), kit.mat(0xc8643c), houseL.length);
  houseL.forEach(([x, z, w, d, h], i) => {
    _o.rotation.set(0, 0, 0); _o.position.set(x, h / 2, z); _o.scale.set(w, h, d); _o.updateMatrix(); hw.setMatrixAt(i, _o.matrix); _c.setHex([0xf1e4c6, 0xe9cf9e, 0xf4ecdc, 0xe3b98c][i % 4]); hw.setColorAt(i, _c);
    _o.rotation.set(0, Math.PI / 4, 0); _o.position.set(x, h + 1.6, z); _o.scale.set(w * 1.05, 3.2, d * 1.05); _o.updateMatrix(); hroof.setMatrixAt(i, _o.matrix);
  });
  hw.instanceColor.needsUpdate = true;
  kit.box(scene, [6, 30, 6], 0xeadbbd, [0, 0, 214]); { const c = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7, 4), kit.mat(0xb85a35)); c.position.set(0, 33.5, 214); c.rotation.y = Math.PI / 4; scene.add(c); }
  const asphalt = kit.mat(0x4a4f55);
  kit.box(scene, [1400, 0.12, 9], 0, [0, 0, 180], { material: asphalt });
  const traffic = [];
  for (let n = 0; n < 14; n++) { const d = n % 2 ? 1 : -1; traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], d > 0 ? 0 : Math.PI), z: 180 + d * 2.2, v: d * (12 + (n % 3) * 2), x0: n * 53 }); }
  kit.city(scene, [-420, 430, 420, 640], { seed: 4, minH: 6, maxH: 26, cell: 22, fill: 0.85 });
  for (const [x, z, s] of [[-500, -700, 260], [-100, -760, 320], [350, -720, 280], [700, -500, 240], [-750, -350, 220]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0x8fae8a)); m.scale.set(s, s * 0.32, s * 0.7); m.position.set(x, -s * 0.06, z); scene.add(m); }
  // tractor working the rows (hook)
  const tractor = new THREE.Group(); scene.add(tractor);
  kit.box(tractor, [3.2, 1.2, 1.6], 0xd8452f, [0, 0.7, 0]); kit.box(tractor, [1.3, 1.3, 1.4], 0x2d3a46, [-0.7, 1.9, 0]);
  const twheels = [];
  for (const [dx, r] of [[-1, 0.8], [1.1, 0.5]]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.4, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, r, s * 0.95); w.castShadow = true; tractor.add(w); twheels.push(w); }
  const farmers = [];
  for (let n = 0; n < 6; n++) farmers.push(kit.person(scene, [0, 0, 0]));
  const walkers = [];
  for (let n = 0; n < 18; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 23, z: 186 + (n % 2) * 1.2 - 0.6 + (n % 3 === 0 ? 0 : 0), v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.3) });

  // ---------------- sunflower field (ring on the plateau) ----------------
  const rS = rng(31), sfL = [];
  for (let r = 25.5; r < 45.5; r += 1.25) { const n = Math.floor(2 * Math.PI * r / 1.3); for (let k = 0; k < n; k++) { const a = (k + rS() * 0.6) / n * Math.PI * 2; if (Math.abs(Math.cos(a) * r + 60) < 3.5 && Math.sin(a) > 0) continue; sfL.push({ x: Math.cos(a) * (r + rS() * 0.5), z: Math.sin(a) * (r + rS() * 0.5), h: 1.7 + rS() * 0.7, ph: rS() * 6.28 }); } }
  const sfStem = inst(scene, new THREE.CylinderGeometry(0.05, 0.07, 1, 5), kit.mat(0x4f8a35), sfL.length);
  const petalGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12); petalGeo.rotateX(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10); discGeo.rotateX(Math.PI / 2); discGeo.translate(0, 0, 0.03);
  const sfPet = inst(scene, petalGeo, kit.mat(0xf6c21c, { emissive: 0x6a4a00, emissiveIntensity: 0.25 }), sfL.length);
  const sfDisc = inst(scene, discGeo, kit.mat(0x5a3518), sfL.length);
  sfL.forEach((f, i) => { _o.rotation.set(0, 0, 0); _o.position.set(f.x, G + f.h / 2, f.z); _o.scale.set(1, f.h, 1); _o.updateMatrix(); sfStem.setMatrixAt(i, _o.matrix); });
  const _q = new THREE.Quaternion(), _e = new THREE.Euler();
  let sfLastYaw = null;
  const setSunflowers = (yaw, t) => {
    sfL.forEach((f, i) => {
      const sw = Math.sin(t * 1.7 + f.ph) * 0.12;
      _o.position.set(f.x + Math.sin(t * 1.7 + f.ph) * 0.08, G + f.h, f.z);
      _o.rotation.set(-0.35 + sw * 0.5, yaw + sw, 0, 'YXZ'); _o.scale.setScalar(1); _o.updateMatrix();
      sfPet.setMatrixAt(i, _o.matrix); sfDisc.setMatrixAt(i, _o.matrix);
    });
    sfPet.instanceMatrix.needsUpdate = sfDisc.instanceMatrix.needsUpdate = true;
  };

  // ---------------- the fixed round base (drum) ----------------
  const R = 22, HB = 6, TOPY = G + HB, LIFT = 1.2;
  const drumG = new THREE.Group(); drumG.position.y = G; scene.add(drumG);
  const drumM = kit.mat(0xe4dccb);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, HB, 72), drumM); m.position.y = HB / 2; m.castShadow = m.receiveShadow = true; drumG.add(m); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.4, 72), kit.mat(0xcfc6b2)); m.position.y = HB - 0.2; m.castShadow = true; drumG.add(m); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.2, R - 0.2, 0.06, 72), kit.mat(0xd6cdb9)); m.position.y = HB + 0.03; m.receiveShadow = true; drumG.add(m); }
  const NP = 40;
  const pil = inst(drumG, unit, kit.mat(0xf2ecdf), NP), dwin = inst(drumG, unit, kit.mat(0x34475a), NP);
  for (let k = 0; k < NP; k++) {
    const a = k / NP * Math.PI * 2;
    _o.position.set(Math.cos(a) * (R + 0.25), HB / 2 - 0.2, Math.sin(a) * (R + 0.25)); _o.rotation.set(0, -a, 0); _o.scale.set(0.6, HB - 0.4, 0.9); _o.updateMatrix(); pil.setMatrixAt(k, _o.matrix);
    const b = a + Math.PI / NP; _o.position.set(Math.cos(b) * (R + 0.05), HB / 2, Math.sin(b) * (R + 0.05)); _o.rotation.set(0, -b, 0); _o.scale.set(0.2, 2.6, 1.6); _o.updateMatrix(); dwin.setMatrixAt(k, _o.matrix);
  }
  // terrace railing on the drum rim
  const RR = R - 0.35, NR = 110;
  const rposts = inst(drumG, unit, kit.mat(0x3a3f47), NR);
  for (let k = 0; k < NR; k++) { const a = k / NR * Math.PI * 2; _o.position.set(Math.cos(a) * RR, HB + 0.52, Math.sin(a) * RR); _o.rotation.set(0, 0, 0); _o.scale.set(0.07, 1.04, 0.07); _o.updateMatrix(); rposts.setMatrixAt(k, _o.matrix); }
  { const m = new THREE.Mesh(new THREE.TorusGeometry(RR, 0.06, 6, 120), kit.mat(0x3a3f47)); m.rotation.x = Math.PI / 2; m.position.y = HB + 1.05; drumG.add(m); }
  // rails (three circular tracks) on the drum top
  const RAILS = [6, 13, 19.5];
  const railMat = kit.mat(0x9aa3ab, { metalness: 0.6, roughness: 0.35, emissive: 0xffb347, emissiveIntensity: 0 });
  const rails = RAILS.map(r => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 6, 96), railMat); m.rotation.x = Math.PI / 2; m.position.y = HB + 0.12; drumG.add(m); return m; });
  // 44 m dimension line
  const dimM = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.7 });
  const dim44 = kit.box(scene, [1, 0.35, 0.35], 0, [0, 0, 0], { material: dimM, center: true });
  const dim44e = [0, 1].map(() => kit.box(scene, [0.35, 2.4, 0.35], 0, [0, 0, 0], { material: dimM, center: true }));

  // ---------------- the tower ----------------
  const TH = 42.35, TR = 3.6;
  const towerG = new THREE.Group(); scene.add(towerG);
  const towM = kit.mat(0xf0ebe0);
  const tcols = inst(towerG, unit, towM, 8);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; _o.position.set(Math.cos(a) * TR, TH / 2, Math.sin(a) * TR); _o.rotation.set(0, -a, 0); _o.scale.set(0.5, TH, 0.7); _o.updateMatrix(); tcols.setMatrixAt(k, _o.matrix); }
  const rings = inst(towerG, new THREE.TorusGeometry(TR, 0.22, 5, 32), towM, 12);
  for (let k = 0; k < 12; k++) { _o.position.set(0, 3.5 * (k + 1), 0); _o.rotation.set(Math.PI / 2, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); rings.setMatrixAt(k, _o.matrix); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, TH, 8), kit.mat(0xb9b1a2)); m.position.y = TH / 2; towerG.add(m); }
  const NSTEP = Math.floor((TH - 2) / 0.24);
  const steps = inst(towerG, unit, kit.mat(0xc9653c), NSTEP);
  for (let k = 0; k < NSTEP; k++) { const a = k * (Math.PI * 2 / 18); _o.position.set(Math.cos(a) * 1.75, 0.3 + k * 0.24, Math.sin(a) * 1.75); _o.rotation.set(0, -a, 0); _o.scale.set(2.9, 0.12, 0.62); _o.updateMatrix(); steps.setMatrixAt(k, _o.matrix); }
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.5, 32), towM); m.position.y = TH - 2.2; m.castShadow = true; towerG.add(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.6, 16), kit.mat(0x8fb8d6, { roughness: 0.2, metalness: 0.3 })); c.position.y = TH - 0.7; towerG.add(c);
    const k = new THREE.Mesh(new THREE.ConeGeometry(3, 2.2, 16), kit.mat(0x6d7b86)); k.position.y = TH + 1.7; k.castShadow = true; towerG.add(k);
    const rr = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.06, 5, 48), kit.mat(0x3a3f47)); rr.rotation.x = Math.PI / 2; rr.position.y = TH - 0.95; towerG.add(rr);
    const tp = inst(towerG, unit, kit.mat(0x3a3f47), 36);
    for (let n = 0; n < 36; n++) { const a = n / 36 * Math.PI * 2; _o.position.set(Math.cos(a) * 4.4, TH - 1.45, Math.sin(a) * 4.4); _o.rotation.set(0, 0, 0); _o.scale.set(0.06, 1, 0.06); _o.updateMatrix(); tp.setMatrixAt(n, _o.matrix); } }
  towerG.position.y = G;

  // ---------------- the L-shaped house (rotating) ----------------
  const rot = new THREE.Group(); scene.add(rot);
  const FL = TOPY + LIFT, ST = 3.8, HH = 2 * ST, PAR = 0.8, HW = 4.5, WE = 20;
  const cladMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xb4aea3, roughness: 0.9 });
  const houseMats = [cladMat, glassMat, frameMat];
  // faces: origin (x,z), direction u, outward normal n, length L, isEnd
  const faces = [
    { o: [-HW, -HW], u: [1, 0], n: [0, -1], L: WE + HW, end: false },
    { o: [HW, HW], u: [1, 0], n: [0, 1], L: WE - HW, end: false },
    { o: [WE, -HW], u: [0, 1], n: [1, 0], L: 2 * HW, end: true },
    { o: [-HW, -HW], u: [0, 1], n: [-1, 0], L: WE + HW, end: false },
    { o: [HW, HW], u: [0, 1], n: [1, 0], L: WE - HW, end: false },
    { o: [-HW, WE], u: [1, 0], n: [0, 1], L: 2 * HW, end: true },
  ];
  const clad = [], glassL = [], colL = [];
  faces.forEach((f, fi) => {
    const nb = Math.max(2, Math.round(f.L / 2.5)), bw = f.L / nb;
    for (let b = 0; b < nb; b++) {
      const s0 = (b + 0.5) * bw, cx = f.o[0] + f.u[0] * s0 + f.n[0] * 0.08, cz = f.o[1] + f.u[1] * s0 + f.n[1] * 0.08;
      for (let st = 0; st < 2; st++) {
        const y0 = st * ST;
        if (f.end) { clad.push({ x: cx, z: cz, y: y0 + 0.3, w: bw, h: 0.6, f }); glassL.push({ x: cx, z: cz, y: y0 + 0.6 + 1.5, w: bw - 0.25, h: 3.0, f, fi, st }); }
        else { clad.push({ x: cx, z: cz, y: y0 + 0.6, w: bw, h: 1.2, f }); clad.push({ x: cx, z: cz, y: y0 + 3.45, w: bw, h: 0.7, f }); glassL.push({ x: cx, z: cz, y: y0 + 2.15, w: bw - 0.3, h: 1.9, f, fi, st }); }
      }
      clad.push({ x: cx, z: cz, y: HH + PAR / 2, w: bw, h: PAR, f });
      if (!f.end) colL.push({ x: f.o[0] + f.u[0] * b * bw + f.n[0] * -0.25, z: f.o[1] + f.u[1] * b * bw + f.n[1] * -0.25 });
    }
  });
  clad.forEach((c, i) => { c.k0 = i; });
  const cladI = inst(rot, unit, cladMat, clad.length), glassI = inst(rot, unit, glassMat, glassL.length), colI = inst(rot, unit, frameMat, colL.length);
  const C_CLAD = new THREE.Color(0xe6e2d6), C_LIT = new THREE.Color(0xffd98a), C_DARK = new THREE.Color(0x3e5466), C_SKY = new THREE.Color(0x8fb4cc);
  for (let i = 0; i < clad.length; i++) cladI.setColorAt(i, C_CLAD);
  for (let i = 0; i < glassL.length; i++) glassI.setColorAt(i, C_SKY);
  colL.forEach((c, i) => { _o.position.set(c.x, FL + HH / 2, c.z); _o.rotation.set(0, 0, 0); _o.scale.set(0.4, HH, 0.4); _o.updateMatrix(); colI.setMatrixAt(i, _o.matrix); });
  // slabs (frame): floor, middle, roof for wing A and wing B
  const slabs = [];
  for (const y of [FL, FL + ST, FL + HH]) {
    slabs.push(kit.box(rot, [WE + HW, 0.35, 2 * HW], 0, [(WE - HW) / 2, y - 0.17, 0], { material: frameMat }));
    slabs.push(kit.box(rot, [2 * HW, 0.35, WE - HW], 0, [0, y - 0.17, (WE + HW) / 2], { material: frameMat }));
  }
  // interior props near the wing A end (window view, S15)
  const deco = new THREE.Group(); rot.add(deco);
  kit.box(deco, [1.6, 0.8, 1], 0x8a6a4a, [16.5, FL + ST, 2]);
  { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x5f9a48)); p.position.set(18.9, FL + ST + 0.9, 3.9); deco.add(p); kit.box(deco, [0.5, 0.6, 0.5], 0xc9653c, [18.9, FL + ST, 3.9]); }
  const insider = kit.person(deco, [18.6, FL + ST, 2.4]);
  // panel state: k = 1 in place, 0 = flown off
  const putClad = (mesh, list, i, k, color) => {
    const c = list[i], f = c.f, off = (1 - k) * 7;
    if (k <= 0.001) { _o.position.set(0, -80, 0); _o.scale.set(0.001, 0.001, 0.001); _o.rotation.set(0, 0, 0); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix); return; }
    _o.position.set(c.x + f.n[0] * off, FL + c.y + (1 - k) * 3, c.z + f.n[1] * off);
    _o.rotation.set(0, f.u[0] !== 0 ? 0 : Math.PI / 2, (1 - k) * 1.2);
    _o.scale.set(c.w * (0.4 + 0.6 * k), c.h, 0.16); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
  };
  let xr = -1;
  const setXray = a => {
    if (a === xr) return; xr = a;
    for (const m of houseMats) { m.transparent = a < 1; m.opacity = a; m.depthWrite = a >= 1; m.needsUpdate = true; }
  };

  // trolleys (15) under the house, 2 of them motorised
  const TROL = [];
  [[6, [-20, 45, 110]], [13, [-12, 0, 12, 78, 90, 102]], [19.5, [-9, 0, 9, 81, 90, 99]]].forEach(([r, angs]) => angs.forEach(a => TROL.push({ r, a: a * Math.PI / 180, motor: r === 19.5 && (a === 0 || a === 90) })));
  const trolG = new THREE.Group(); rot.add(trolG);
  const trolleys = TROL.map(tr => {
    const g = new THREE.Group(); trolG.add(g);
    g.position.set(Math.cos(tr.a) * tr.r, TOPY + 0.12, Math.sin(tr.a) * tr.r); g.rotation.y = -tr.a; // local x = radial, local z = tangent
    kit.box(g, [1.3, 0.42, 1.9], tr.motor ? 0xe0a028 : 0x4a525a, [0, 0.42, 0]);
    kit.box(g, [1.0, 0.36, 1.6], 0x6b747c, [0, 0.84, 0]);
    const wh = [];
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.62, 0.62]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12), kit.mat(0x2a2d31)); w.rotation.z = Math.PI / 2; w.position.set(sx, 0.3, sz); w.castShadow = true; g.add(w);
      const sp = kit.box(w, [0.18, 0.06, 0.5], 0xd9d4cb, [0, 0, 0], { center: true }); sp.rotation.y = 0; wh.push(w); }
    let motor = null;
    if (tr.motor) { motor = new THREE.Group(); g.add(motor); kit.box(motor, [0.7, 0.5, 0.8], 0xc23b2c, [-0.2, 0.62, 0.2]); kit.box(motor, [0.12, 0.5, 0.12], 0x222222, [-0.35, 1.0, 0.5]); }
    g.userData = { wh, tr };
    return g;
  });
  const puffL = [];
  for (let n = 0; n < 24; n++) puffL.push({ ph: n / 24 });
  const puffs = inst(scene, new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0.7, depthWrite: false }), puffL.length * 2, false);
  // terrace people (sit in the shade, S14+)
  const terrace = [];
  for (let n = 0; n < 9; n++) { const a = 2.2 + n * 0.32; const p = kit.person(scene, [Math.cos(a) * 21.1, TOPY, Math.sin(a) * 21.1]); terrace.push({ p, a }); }
  const chairs = terrace.map(({ a }, n) => kit.box(scene, [0.7, 0.5, 0.7], [0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 3], [Math.cos(a + 0.05) * 20.9, TOPY, Math.sin(a + 0.05) * 20.9]));

  // ---------------- naive house (S1-S5) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const nMat = kit.mat(0xe6e2d6, { roughness: 0.5, metalness: 0.2 });
  const nA = new THREE.Group(), nBp = new THREE.Group(), nB = new THREE.Group(); naive.add(nA, nBp); nBp.position.set(-12.25, 0, 12.25); nBp.add(nB); nB.position.set(0, 0, -12.25);
  kit.box(nA, [WE + HW, HH + PAR, 2 * HW], 0, [(WE - HW) / 2, 0, 0], { material: nMat });
  kit.box(nB, [WE - HW, HH + PAR, 2 * HW], 0, [0, 0, 0], { material: nMat });
  const nWin = [], nWinLit = kit.mat(0xffd98a, { emissive: 0xffb347, emissiveIntensity: 0.5 }), nWinDark = kit.mat(0x34475a);
  for (const [grp, x0, x1, ox] of [[nA, -HW, WE, 0], [nB, -(WE - HW) / 2, (WE - HW) / 2, 0]]) {
    for (let x = x0 + 1.3; x < x1 - 0.8; x += 2.5) for (let st = 0; st < 2; st++) for (const s of [-1, 1]) {
      const m = kit.box(grp, [1.9, 1.8, 0.12], 0, [x, st * ST + 1.3, s * (HW + 0.04)], { material: s > 0 ? nWinLit : nWinDark });
      m.userData.wx = grp === nA ? x : x - 12.25 + 0; m.userData.south = s > 0; nWin.push(m);
    }
  }

  // ---------------- props: sparks, weight, clock, sun disc, dust ----------------
  const sparkL = []; for (let n = 0; n < 140; n++) sparkL.push({ a: n * 2.4, v: 3 + (n % 5), u: 2 + (n % 4), ph: (n % 7) / 7 });
  const sparks = inst(scene, new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: 0xffc23a }), sparkL.length, false);
  const weight = new THREE.Group(); scene.add(weight);
  { const b = kit.box(weight, [8, 4.5, 7], 0x3d4248, [0, 0, 0]); const tb = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.35, 8, 20, Math.PI), kit.mat(0x3d4248)); tb.position.y = 4.5; weight.add(tb); kit.box(weight, [8.1, 0.6, 7.1], 0xf2c14e, [0, 3.2, 0]); }
  const dustL = []; for (let n = 0; n < 40; n++) dustL.push({ a: n / 40 * 6.28, v: 2 + (n % 4) });
  const dust = inst(scene, new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xd9cdb5, transparent: true, opacity: 0.6, depthWrite: false }), dustL.length, false);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false }));
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(52, 32), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.35, fog: false, depthWrite: false }));
  scene.add(sunDisc, sunHalo);
  // clock sprite (S10)
  const clockC = document.createElement('canvas'); clockC.width = clockC.height = 256;
  const clockTex = new THREE.CanvasTexture(clockC); clockTex.colorSpace = THREE.SRGBColorSpace;
  const clock = new THREE.Sprite(new THREE.SpriteMaterial({ map: clockTex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  clock.renderOrder = 11; scene.add(clock);
  let clockLast = -1;
  const drawClock = a => {
    if (Math.abs(a - clockLast) < 1e-3) return; clockLast = a;
    const g = clockC.getContext('2d'); g.clearRect(0, 0, 256, 256);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1b1b1b'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 110, 0, 6.283); g.fill(); g.stroke();
    g.fillStyle = '#ff6b3d'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 96, -Math.PI / 2, -Math.PI / 2 + (a % (Math.PI * 2)) / 12 * 1.0 * 12 / 12 * (1)); g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#1b1b1b'; for (let k = 0; k < 12; k++) { const b = k / 12 * 6.283; g.fillRect(128 + Math.sin(b) * 88 - 4, 128 - Math.cos(b) * 88 - 4, 8, 8); }
    g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a / 12) * 55, 128 - Math.cos(a / 12) * 55); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * 85, 128 - Math.cos(a) * 85); g.stroke();
    clockTex.needsUpdate = true;
  };
  clock.scale.set(1, 1, 1); clock.userData.aspect = 1;

  // ---------------- Gus + beetle ----------------
  const gus = kit.pigeon(scene, 1);
  const beetle = new THREE.Group(); scene.add(beetle);
  const legs = [];
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), kit.mat(0x1f5c3a, { roughness: 0.3, metalness: 0.4 })); b.scale.set(1.25, 0.55, 0.85); b.position.y = 0.42; b.castShadow = true; beetle.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), kit.mat(0x14241a)); h.position.set(0.66, 0.36, 0); beetle.add(h);
    kit.box(beetle, [1.2, 0.03, 0.03], 0x0e1a12, [0.05, 0.69, 0]);
    for (const s of [-1, 1]) { const an = kit.box(beetle, [0.5, 0.03, 0.03], 0x14241a, [0.95, 0.5, s * 0.1]); an.rotation.set(0, -s * 0.5, 0.5); }
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(0.35 - k * 0.35, 0.3, s * 0.3); beetle.add(piv); const l = kit.box(piv, [0.05, 0.05, 0.42], 0x14241a, [0, -0.08, s * 0.2], { center: true }); l.rotation.x = s * 0.7; legs.push({ piv, k, s }); } }

  // ---------------- labels / bubbles ----------------
  const Lb = {
    south: kit.label(scene, 'FACING SOUTH', [0, 0, 0], 1),
    shade: kit.label(scene, 'HALF IN SHADE', [0, 0, 0], 1, { color: '#bfe0ff' }),
    spin: kit.label(scene, 'SPIN IT?', [0, 0, 0], 1, { color: '#ffd07a' }),
    m44: kit.label(scene, '44 M', [0, 0, 0], 1),
    m42: kit.label(scene, '42 M', [0, 0, 0], 1),
    stuck: kit.label(scene, 'STUCK!', [0, 0, 0], 1, { color: '#ff8a7a' }),
    rails: kit.label(scene, '3 RAILS', [0, 0, 0], 1),
    trol: kit.label(scene, '15 TROLLEYS', [0, 0, 0], 1),
    mms: kit.label(scene, '4 MM / SECOND', [0, 0, 0], 1),
    h920: kit.label(scene, '9 H 20 MIN', [0, 0, 0], 1),
    t1500: kit.label(scene, '≈ 1,500 T', [0, 0, 0], 1),
    frame: kit.label(scene, 'CONCRETE FRAME', [0, 0, 0], 1),
    metal: kit.label(scene, 'THIN METAL SKIN', [0, 0, 0], 1, { color: '#d6e6f2' }),
    sunL: kit.label(scene, 'MORE SUN', [0, 0, 0], 1, { color: '#ffd07a' }),
    shadeL: kit.label(scene, 'SHADE', [0, 0, 0], 1, { color: '#bfe0ff' }),
    sunflower: kit.label(scene, 'GIRASOLE = SUNFLOWER', [0, 0, 0], 1, { color: '#ffd84a' }),
    title: kit.label(scene, 'VILLA GIRASOLE', [0, 0, 0], 1),
    sub: kit.label(scene, 'Verona, Italy', [0, 0, 0], 1, { weight: 700 }),
  };
  const Bb = { whee: kit.bubble(scene, 'WHEEE?', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  Object.values(Lb).concat(Object.values(Bb)).forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  // house rotation psi(t): cumulative keyed turns [t0, dur, delta, ease]
  const turns = [
    [T0(9), D(9), 0.08, ease.linear],
    [T0(10) + 0.3, D(10) - 0.5, Math.PI * 2, ease.inOut],
    [T0(11), D(11) + D(12), 0.1, ease.linear],
    [T0(13) + 1.0, D(13) - 1.1, 0.95, ease.inOut],
    [T0(14) + 0.3, D(14) - 0.4, -1.7, ease.inOut],
    [T0(15), D(15), 1.5, ease.linear],
    [T0(16), D(16), 0.06, ease.linear],
    [T0(17), D(17), 0.9, ease.inOut],
    [T0(18), timing.duration - T0(18) + 1, 0.35, ease.linear],
  ];
  const psi = t => turns.reduce((s, [a, d, v, e]) => s + v * (t <= a ? 0 : e(clamp((t - a) / d))), 0) - 0.35;
  const foldT = T0(5) + 0.2, dropT = T0(5) + 1.9, dropDur = 0.7;
  const liftT = T0(8) + 2.4;
  const weightT = wt(/fifteen|1,500|1500/i, 11, 1.2) - 0.5;
  const cladOff = T0(12) + 0.25, cladOn0 = T0(12) + 1.6, cladOn1 = T1(12) - 0.2;
  const gT = T0(16), landT = gT + 1.0;
  const sunDefault = V3(120, 200, 140);
  // S2 sun path: east -> south -> west
  const sunArc = k => { const a = lerp(-0.25, Math.PI + 0.35, k); return V3(Math.cos(a) * 260, 60 + Math.sin(a) * 150, Math.sin(a) * 200 + 40); };
  const SUN13 = V3(-210, 120, 150);
  const _hd = V3();
  const SPK = [V3(8, 0, -4.8), V3(16, 0, -4.8), V3(20.3, 0, 1), V3(4.8, 0, 12), V3(1, 0, 20.3), V3(-4.8, 0, 8), V3(12, 0, -4.8), V3(-4.8, 0, -2)];
  const GLOW = V3(1, 0, 0);
  on(t => {
    // golden hour + sun position (set every frame: renders may jump in time)
    const gk = t >= T0(18) ? prog(t, T0(18) - 0.2, 1.2) : 0;
    setGolden(gk);
    let sp = sunDefault;
    if (t >= T0(2) && t < T0(3)) sp = sunArc(prog(t, T0(2) + 0.2, D(2) - 0.3, ease.inOut));
    else if (t >= T0(13) && t < T0(15)) sp = SUN13;
    else if (gk > 0) sp = V3(120 + 120 * gk, 200 - 140 * gk, 140);
    sun.position.copy(sp);
    // traffic, walkers, tractor, farmers
    traffic.forEach(o => { const x = -300 + (((o.x0 + o.v * t) % 600) + 600) % 600; o.c.position.set(x, 0, o.z); });
    walkers.forEach((w, n) => { const u = (((w.x0 + w.v * t) % 240) + 240) % 240; w.p.position.set(-120 + u, Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z + (n % 4 < 2 ? -6.5 : 6.5)); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    { const x = -70 + 9 * t, z = -150.8; tractor.position.set(x, hXZ(x, z), z); twheels.forEach(w => (w.rotation.y = t * 6)); }
    farmers.forEach((p, n) => { const x = -40 + n * 9 + Math.sin(t * 0.8 + n) * 1.5, z = -120.9 - (n % 3) * 2.6 - (n % 2 ? 26 : 0); p.position.set(x, hXZ(x, z) + Math.abs(Math.sin(t * 5 + n)) * 0.05, z); p.rotation.y = Math.sin(t + n); });
    // ---- naive house
    const nOn = t >= T0(1) && t < dropT + 0.01;
    naive.visible = nOn;
    if (nOn) {
      const up = pk(t, T0(1) + 0.15, 0.55);
      const hover = t >= T0(4) ? prog(t, T0(4) + 0.1, 1.2, ease.inOut) : 0;
      const yy = lerp(G, TOPY + 9, hover);
      naive.position.set(0, yy, 0); naive.scale.set(1, Math.max(0.01, up), 1);
      naive.rotation.y = t >= T0(3) ? prog(t, T0(3) + 0.9, D(3) - 1.0, ease.inOut) * Math.PI * 2 : 0;
      nBp.rotation.y = -Math.PI / 2 * prog(t, foldT, 1.4, ease.inOut);
      // windows go dark as the sun swings west (S2)
      const dk = t >= T0(2) ? prog(t, T0(2) + 1.0, D(2) - 1.2, ease.linear) : 0;
      nWin.forEach(m => { if (m.userData.south) m.material = (dk > 0 && m.userData.wx > lerp(22, -2, dk)) ? nWinDark : nWinLit; });
    }
    // ---- drum + 44 m line
    const dk4 = t < T0(4) ? 0 : prog(t, T0(4) + 0.2, 1.4, ease.out);
    drumG.visible = t >= T0(4);
    drumG.scale.y = Math.max(0.01, dk4);
    const d44 = t >= wt(/forty/i, 4, 2.2) - 0.3 && t < T0(5);
    dim44.visible = d44; dim44e.forEach(m => (m.visible = d44));
    if (d44) { const k = prog(t, wt(/forty/i, 4, 2.2) - 0.3, 0.7, ease.out); dim44.scale.set(2 * R * k + 0.01, 1, 1); dim44.position.set(0, TOPY + 0.6, R + 1.5); dim44e[0].position.set(-R * k, TOPY + 0.6, R + 1.5); dim44e[1].position.set(R * k, TOPY + 0.6, R + 1.5); }
    // ---- tower
    towerG.visible = t >= T0(6);
    towerG.scale.y = t >= T0(6) ? Math.max(0.01, prog(t, T0(6) + 0.2, 2.0, ease.out)) : 0.01;
    // ---- the L house
    const hOn = t >= dropT;
    rot.visible = hOn;
    let ry = 0;
    if (t < T0(8)) ry = -LIFT;
    else ry = -LIFT + LIFT * prog(t, liftT, 0.6, ease.back);
    let drop = t < dropT + dropDur ? (1 - ease.in(clamp((t - dropT) / dropDur))) * 9 : 0;
    let jit = 0;
    if (t >= T0(7) && t < T0(8)) { const g7 = t - T0(7); jit = g7 > 1.2 ? Math.sin(t * 47) * 0.012 + Math.sin(t * 31) * 0.01 : 0; }
    // weight squash
    let squash = 0; if (t >= weightT + 0.55 && t < T0(12)) { const s = t - weightT - 0.55; squash = Math.exp(-s * 4) * Math.cos(s * 18) * 0.35; }
    rot.position.y = ry + drop - squash * 0.4;
    rot.rotation.y = (t >= T0(9) ? psi(t) : psi(T0(9))) + jit;
    trolG.visible = t >= T0(8) + 1.0;
    trolleys.forEach((g, n) => { const k = pk(t, T0(8) + 1.0 + n * 0.08, 0.35); g.scale.set(Math.max(0.01, k), Math.max(0.01, k * (1 - squash)), Math.max(0.01, k)); g.position.y = TOPY + 0.12 - rot.position.y + (rot.position.y - (ry - squash * 0.4)) * 0; g.userData.wh.forEach(w => (w.rotation.x = 0, w.rotation.y = (rot.rotation.y * g.userData.tr.r) / 0.3)); });
    // cladding/glass state
    const showClad = i => {
      if (t < cladOff) return 1;
      if (t < T0(13) && t >= cladOff) {
        const off = 1 - prog(t, cladOff + (i % 7) * 0.05, 0.45, ease.in);
        if (t < cladOn0) return off;
        const st = cladOn0 + ((i * 37) % clad.length) / clad.length * (cladOn1 - cladOn0 - 0.5);
        return t < st ? 0 : prog(t, st, 0.5, ease.out);
      }
      return 1;
    };
    clad.forEach((c, i) => putClad(cladI, clad, i, showClad(i)));
    const lightDir = sun.position.clone().normalize();
    glassL.forEach((c, i) => {
      let k = showClad(i * 2);
      if (t >= T0(15) && t < T0(16) && c.fi === 2 && c.st === 1) k = 0;
      putClad(glassI, glassL, i, k);
      const nx = c.f.n[0], nz = c.f.n[1], a = rot.rotation.y;
      const wx = nx * Math.cos(a) + nz * Math.sin(a), wz = -nx * Math.sin(a) + nz * Math.cos(a);
      const lit = (t >= T0(13) && t < T0(15)) ? wx * GLOW.x + wz * GLOW.z : wx * lightDir.x + wz * lightDir.z;
      const gk = t >= T0(13) && t < T0(14) ? lerp(0.25, 1, prog(t, T0(13) + 1.0, D(13) - 1.1)) : t >= T0(14) && t < T0(15) ? lerp(1, 0.15, prog(t, T0(14) + 0.3, D(14) - 0.4)) : 1;
      glassI.setColorAt(i, _c.copy(C_DARK).lerp(C_LIT, smooth((lit + 0.1) / 0.5) * gk));
    });
    cladI.instanceMatrix.needsUpdate = glassI.instanceMatrix.needsUpdate = true; glassI.instanceColor.needsUpdate = true;
    // x-ray (S8)
    const xOn = t >= T0(8) && t < T0(9);
    setXray(xOn ? lerp(1, 0.22, prog(t, T0(8), 0.4)) * (t > T1(8) - 0.3 ? 1 : 1) : 1);
    if (xOn && t > T1(8) - 0.35) setXray(1);
    railMat.emissiveIntensity = xOn ? 0.8 : 0;
    rails.forEach((m, n) => { const k = xOn ? prog(t, T0(8) + 0.4 + n * 0.25, 0.6, ease.out) : 1; m.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); m.visible = t >= T0(8); });
    deco.visible = t >= T0(15) - 0.01 && t < T0(16);
    insider.rotation.y = Math.sin(t * 1.3) * 0.5;
    // ---- sparks (S7 grinding)
    const spOn = t >= T0(7) + 1.2 && t < T0(8);
    sparks.visible = spOn;
    if (spOn) {
      sparkL.forEach((q, n) => { const s = ((t * 1.6 + q.ph) % 1); const base = SPK[n % SPK.length]; const a = rot.rotation.y; const bx = base.x * Math.cos(a) + base.z * Math.sin(a), bz = -base.x * Math.sin(a) + base.z * Math.cos(a);
        _o.position.set(bx + Math.cos(q.a) * q.v * s, TOPY + 0.3 + q.u * s - 4.9 * s * s * 1.5, bz + Math.sin(q.a) * q.v * s); _o.rotation.set(s * 5, n, 0); _o.scale.setScalar(Math.max(0.05, 1 - s)); _o.updateMatrix(); sparks.setMatrixAt(n, _o.matrix); });
      sparks.instanceMatrix.needsUpdate = true;
    }
    // ---- exhaust puffs on the 2 motor trolleys (S9-S10)
    const puOn = t >= T0(9) && t < T0(11);
    puffs.visible = puOn;
    if (puOn) {
      const motors = trolleys.filter(g => g.userData.tr.motor);
      motors.forEach((g, m) => { g.updateMatrixWorld(); puffL.forEach((q, n) => { const s = (t * 0.9 + q.ph) % 1; _hd.set(-0.35, 1.25, 0.5); g.localToWorld(_hd); _o.position.set(_hd.x + s * 0.6, _hd.y + s * 2.2, _hd.z + Math.sin(n) * s * 0.5); _o.rotation.set(0, 0, 0); _o.scale.setScalar(0.4 + s * 1.6); _o.updateMatrix(); puffs.setMatrixAt(m * puffL.length + n, _o.matrix); }); });
      puffs.instanceMatrix.needsUpdate = true; puffs.material.opacity = 0.55;
    }
    // ---- weight (S11)
    const wOn = t >= weightT && t < T0(12) + 0.3;
    weight.visible = wOn;
    if (wOn) { const k = clamp((t - weightT) / 0.55); const a = rot.rotation.y; const lx = 12, lz = 0; const wx = lx * Math.cos(a) + lz * Math.sin(a), wz = -lx * Math.sin(a) + lz * Math.cos(a);
      const lift = t > T0(12) ? prog(t, T0(12), 0.3, ease.in) * 40 : 0;
      weight.position.set(wx, FL + HH + PAR + rot.position.y + (1 - k * k) * 40 + lift, wz); weight.rotation.y = a; }
    const dOn = t >= weightT + 0.55 && t < weightT + 1.8;
    dust.visible = dOn;
    if (dOn) { const s = t - weightT - 0.55; dustL.forEach((q, n) => { _o.position.set(Math.cos(q.a) * (10 + q.v * s * 3), TOPY + 0.6 + s * 0.8, Math.sin(q.a) * (10 + q.v * s * 3)); _o.scale.setScalar(1 + s * 2); _o.updateMatrix(); dust.setMatrixAt(n, _o.matrix); }); dust.instanceMatrix.needsUpdate = true; dust.material.opacity = 0.6 * (1 - s / 1.25); }
    // ---- terrace people
    terrace.forEach(({ p, a }, n) => { p.visible = t >= T0(13) && !(t >= T0(19) - 0.01 && Math.abs(Math.atan2(Math.sin(a - PA), Math.cos(a - PA))) < 0.7); p.position.y = TOPY + Math.abs(Math.sin(t * 2 + n)) * 0.04; p.rotation.y = Math.sin(t * 0.7 + n) * 0.6; });
    chairs.forEach((c, n) => (c.visible = terrace[n].p.visible));
    // ---- sunflowers: heads follow the house's main facing (S17+), otherwise face the sun
    if (t >= T0(16)) { setSunflowers(rot.rotation.y + SF_OFF, t); sfLastYaw = null; }
    else { const y = Math.atan2(sunDefault.x, sunDefault.z); if (sfLastYaw !== y || true) { setSunflowers(y, t); sfLastYaw = y; } }
    // ---- Gus + beetle
    gus.visible = false; beetle.visible = false;
    if (t >= gT && t < T0(17)) {
      gus.visible = beetle.visible = true;
      rot.updateMatrixWorld();
      const perch = V3(13, FL + HH + PAR - rot.position.y + rot.position.y, -HW + 0.25);
      const k = ease.out(clamp((t - gT - 0.1) / 0.9));
      const p = perch.clone().add(V3(lerp(-6, 0, k), lerp(5, 0, k) + (k >= 1 ? Math.abs(Math.sin(t * 3)) * 0.03 : 0), lerp(-5, 0, k)));
      rot.localToWorld(p); gus.position.copy(p);
      gus.scale.setScalar(1.1);
      const watch = t > landT + 1.6 ? clamp((t - landT - 1.6) / 1.2) : 0;
      gus.rotation.set(0, rot.rotation.y + Math.PI + lerp(0, 0.6, watch) * 0 + (t > landT + 0.3 && t < landT + 1.6 ? Math.sin(t * 7) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 1 || (t > landT + 0.2 && t < landT + 1.3 && Math.sin(t * 10) > 0));
      // beetle walks along the parapet in local -x, from the end of the wing past Gus
      const bx = lerp(WE - 0.6, 3, clamp((t - landT) / (T1(16) - landT + 1.2)));
      const bp = V3(bx, FL + HH + PAR - rot.position.y + rot.position.y, -HW + 0.25); rot.localToWorld(bp); beetle.position.copy(bp);
      beetle.rotation.set(0, rot.rotation.y + Math.PI, 0); beetle.scale.setScalar(1.15);
      legs.forEach(({ piv, k: kk, s }) => (piv.rotation.y = Math.sin(t * 14 + kk * 2 + (s > 0 ? Math.PI : 0)) * 0.5));
    }
    if (t >= T0(19)) {
      gus.visible = true;
      const k = prog(t, T0(19), 0.7, ease.out);
      const P0 = PERCH;
      gus.scale.setScalar(GUS_F);
      gus.position.set(P0.x + TANG.x * lerp(-3, 0, k), P0.y + lerp(2.5, 0, k) + (k >= 1 ? Math.abs(Math.sin(t * 3.1)) * 0.02 : 0), P0.z + TANG.z * lerp(-3, 0, k));
      gus.rotation.set(0, Math.atan2(-TANG.z, TANG.x) + (k >= 1 ? Math.sin(t * 2.2) * 0.12 : 0), 0);
      const burst = k >= 0.98 && t > T0(19) + 0.9 && ((t - T0(19) - 0.9) % 0.9) < 0.4;
      gus.userData.flap(t, k < 0.98 || burst);
    }
  });

  // final perch on the drum railing, on the side away from the L, sunflowers + vineyards behind
  const psiF = psi(T0(19) + 1.5);
  const lc = -psiF + Math.PI / 4 + Math.PI; // world angle (x = cos, z = sin) opposite the L
  const PA = lc;
  const RAD = V3(Math.cos(PA), 0, Math.sin(PA)), TANG = V3(-Math.sin(PA), 0, Math.cos(PA));
  const PERCH = V3(Math.cos(PA) * RR, TOPY + 1.1, Math.sin(PA) * RR);
  const GUS_F = 0.54;
  const GLOW_ROT = -0.9;
  const SF_OFF = 0.25 - psi(T0(17));
  const DEBUG_GUS = true;

  // ---------------- overlays in camera space ----------------
  const TOP = 0.74, BOT = -0.74;
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const post = (t, cam) => {
    // sun disc: placed along the light direction from the camera
    const sdOn = (t >= T0(2) && t < T0(3)) || (t >= T0(13) && t < T0(15));
    sunDisc.visible = sunHalo.visible = sdOn;
    if (sdOn) { const d = sun.position.clone().normalize(); sunDisc.position.copy(cam.position).addScaledVector(d, 700); sunHalo.position.copy(sunDisc.position).addScaledVector(d, 5); sunDisc.lookAt(cam.position); sunHalo.lookAt(cam.position); }
    shown(Lb.south, t, T0(1) + 1.0, T0(2), 0, TOP, 0.075, cam);
    shown(Lb.shade, t, wt(/half/i, 2, 2.4), T0(3), 0, TOP, 0.075, cam);
    shown(Lb.spin, t, T0(3) + 0.9, T0(4), 0, TOP, 0.085, cam);
    shown(Lb.m44, t, wt(/forty/i, 4, 2.2), T0(5), 0, TOP, 0.095, cam);
    shown(Lb.m42, t, wt(/forty/i, 6, 1.5), T0(7), 0, TOP, 0.095, cam);
    shown(Lb.stuck, t, T0(7) + 1.4, T0(8), 0, TOP, 0.09, cam);
    shown(Lb.rails, t, wt(/three/i, 8, 1.2), T0(9), 0, TOP, 0.08, cam);
    shown(Lb.trol, t, wt(/fifteen/i, 8, 2.6), T0(9), 0, BOT, 0.075, cam);
    shown(Lb.mms, t, wt(/four/i, 9, 2.2), T0(10), 0, TOP, 0.08, cam);
    shown(Lb.h920, t, wt(/nine/i, 10, 1.0), T0(11), 0, BOT, 0.085, cam);
    shown(Lb.t1500, t, wt(/fifteen|1,500|1500/i, 11, 1.2), T0(12), 0, TOP, 0.09, cam);
    shown(Lb.frame, t, wt(/concrete/i, 12, 1.4), T0(13), 0, TOP, 0.075, cam);
    shown(Lb.metal, t, wt(/metal/i, 12, 2.6), T0(13), 0, BOT, 0.075, cam);
    shown(Lb.sunL, t, wt(/sun/i, 13, 2.0), T0(14), 0, TOP, 0.085, cam);
    shown(Lb.shadeL, t, wt(/shade/i, 14, 2.4) - 0.3, T0(15), 0, TOP, 0.085, cam);
    shown(Lb.sunflower, t, wt(/sunflower/i, 17, 2.4), T0(18), 0, TOP, 0.07, cam);
    shown(Lb.title, t, T0(18) + 0.4, T0(19), 0, 0.78, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 0.9, T0(19), 0, 0.56, 0.062, cam);
    // clock (S10)
    if (t >= T0(10) && t < T0(11)) { drawClock(psi(t) * 12 * 0 + (t - T0(10)) * 6.0); screenPlace(clock, cam, 0, 0.6, 0.26, pk(t, T0(10) + 0.2)); } else clock.visible = false;
    if (t >= landT + 0.25 && t < T0(17)) {
      gus.updateMatrixWorld(); gus.localToWorld(_hd.set(0.7, 1.4, 0));
      const [hx, hy] = toScreen(_hd, cam);
      screenPlace(Bb.whee, cam, clamp(hx + 0.06, -0.8, 0.5), clamp(hy + 0.06, 0.2, 0.62), 0.08, pk(t, landT + 0.25));
    } else Bb.whee.visible = false;
    if (t >= T0(19) + 0.5) {
      gus.updateMatrixWorld(); gus.localToWorld(_hd.set(0.75, 1.25, 0));
      const [hx, hy] = toScreen(_hd, cam);
      screenPlace(Bb.next, cam, clamp(hx + 0.1, -0.8, 0.55), Math.min(hy - 0.04, -0.33), 0.07, pk(t, T0(19) + 0.5));
    } else Bb.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const toW = (lx, ly, lz, a) => [lx * Math.cos(a) + lz * Math.sin(a), ly, -lx * Math.sin(a) + lz * Math.cos(a)];
  const path = (p0, p1, l0, l1, e = ease.cruise) => (t, u) => { const k = e(u); return { pos: [0, 1, 2].map(j => lerp(p0[j], p1[j], k)), look: [0, 1, 2].map(j => lerp(l0[j], l1[j], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = ease.cruise(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  // S0 hook: fast low run across the vine rows up the hill
  dir.follow(0, (t, u) => {
    const z = lerp(-300, -62, ease.linear(u)), x = -8 + Math.sin(t * 1.3) * 1.2;
    const y = Math.max(hXZ(x, z), hXZ(x, z + 8)) + 4.4 + Math.sin(t * 2.3) * 0.3;
    return { pos: [x, y, z], look: [x + 3, hXZ(x, z + 30) + lerp(-2, 6, smooth(u)), z + 30] };
  });
  // S1-S2 naive house on the hilltop, wide and turning
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(clamp((t - T0(1)) / (T0(3) - T0(1)))); const a = lerp(0.35, -0.45, k), r = lerp(60, 50, k); return { pos: [Math.sin(a) * r, G + lerp(20, 13, k), Math.cos(a) * r], look: [0, G + 4, 0] }; });
  dir.follow(T0(3), orbitF(0, G, 0, 36, 30, 9, 13, 1.0, 1.9, 4));
  // S4 drum rises: low, from the south-east
  dir.follow(T0(4), path([46, G + 7, 38], [36, G + 11, 34], [0, G + 6, 0], [0, G + 7, 0]));
  // S5 fold + drop: high wide
  dir.follow(T0(5), path([-52, G + 42, 50], [-40, G + 30, 52], [0, G + 10, 4], [0, G + 6, 4]));
  // S6 tower grows: tilt up from the terrace edge
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, -0.5, k); return { pos: [Math.sin(a) * 40, G + lerp(14, 30, k), Math.cos(a) * 40], look: [0, G + lerp(14, 32, k), 0] }; });
  // S7-S8 grinding, then x-ray view from above
  dir.follow(T0(7), (t, u) => {
    const k = ease.cruise(clamp((t - T0(7)) / (T0(9) - T0(7))));
    const a = lerp(-1.3, -0.4, k), r = lerp(32, 38, k);
    return { pos: [Math.sin(a) * r, TOPY + lerp(4, 30, smooth(k * 1.6)), Math.cos(a) * r], look: [lerp(8, 4, k), TOPY + lerp(1.5, 0, k), lerp(4, 6, k)] };
  });
  // S9 close on a motor trolley (follows the house)
  dir.follow(T0(9), (t, u) => { rot.updateMatrixWorld(); const a = rot.rotation.y; const p = toW(lerp(27, 24.6, u), 0, lerp(-11, -2.2, u), a), l = toW(19.5, 0, lerp(-1.5, 0, u), a); return { pos: [p[0], TOPY + lerp(3.2, 1.5, u), p[2]], look: [l[0], TOPY + 0.6, l[2]] }; });
  // S10 time-lapse sweep, wide
  dir.follow(T0(10), orbitF(0, G, 0, 82, 70, 46, 38, -0.3, 0.3, 10));
  // S11-S12 weight slam, then skeleton + cladding
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(clamp((t - T0(11)) / (T0(13) - T0(11)))); const a = lerp(2.2, 3.0, k), r = lerp(52, 40, k); return { pos: [Math.sin(a) * r, G + lerp(26, 18, k), Math.cos(a) * r], look: [0, FL + 3, 0] }; });
  // S13-S14 choose sun or shade: wide from the south-west, sun on the left
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(clamp((t - T0(13)) / (T0(15) - T0(13)))); const a = lerp(0.15, 0.7, k), r = lerp(62, 52, k); return { pos: [Math.sin(a) * r, G + lerp(14, 10, k), Math.cos(a) * r], look: [-4, G + 8, 0] }; });
  // S15 window view from inside wing A (turns with the house)
  dir.follow(T0(15), (t, u) => { rot.updateMatrixWorld(); const a = rot.rotation.y; const p = toW(lerp(15.6, 17.8, u), 0, -2.25, a), l = toW(40, 0, lerp(-4, 0, u), a); return { pos: [p[0], FL + ST + 1.7 + rot.position.y, p[2]], look: [l[0], FL + ST - 1.2, l[2]] }; });
  // S16 Gus gag: side-on at roof level, outside the south face of wing A
  dir.follow(T0(16), (t, u) => { rot.updateMatrixWorld(); const a = rot.rotation.y; const p = toW(lerp(9.5, 11.5, u), 0, lerp(-11.5, -9.5, u), a), l = toW(lerp(13, 12, u), 0, -HW, a); return { pos: [p[0], FL + HH + PAR + lerp(2.6, 2.0, u), p[2]], look: [l[0], FL + HH + PAR + 0.6, l[2]] }; });
  // S17 low in the sunflowers looking up at the house
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 0.75, k), r = lerp(53, 45, k); return { pos: [Math.sin(a) * r, hR(r) + lerp(5.5, 6.5, k), Math.cos(a) * r], look: [0, G + lerp(8, 12, k), 0] }; });
  // S18 golden hero
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 0.35, k), r = lerp(100, 86, k); return { pos: [Math.sin(a) * r, G + lerp(12, 20, k), Math.cos(a) * r], look: [0, G + 18, 0] }; });
  // S19 final: push toward Gus on the railing, looking outward over sunflowers + vineyards
  dir.follow(T0(19), (t, u) => {
    const g = PERCH.clone(); g.y += 0.55;
    const d = lerp(5.2, 3.9, ease.linear(u)), side = lerp(1.0, 0.62, u), h = lerp(1.45, 1.1, u);
    const back = RAD.clone().multiplyScalar(-Math.cos(side)).addScaledVector(TANG, Math.sin(side));
    const pos = g.clone().addScaledVector(back, d); pos.y += h;
    const pitch = Math.atan2(h, d) - 0.2;
    const look = pos.clone().addScaledVector(back, -12); look.y -= 12 * Math.tan(pitch);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  { const sh = dir.shots.find(x => Math.abs(x.t0 - T0(13)) < 1e-6); const { pos, look } = sh.fn(T0(13) + D(13) / 2, 0.25);
    const f = V3(look[0] - pos[0], 0, look[2] - pos[2]).normalize().applyAxisAngle(V3(0, 1, 0), 0.38); SUN13.set(f.x * 300, Math.tan(0.3) * 300, f.z * 300); }
  { const sh = dir.shots.find(x => Math.abs(x.t0 - T0(13)) < 1e-6); const { pos } = sh.fn(T0(13) + 1, 0.3); GLOW.set(pos[0], 0, pos[2]).normalize().applyAxisAngle(V3(0, 1, 0), GLOW_ROT); }
  dir.punch([wt(/south/i, 1, 2.2), wt(/shade/i, 2, 3.2), wt(/neither/i, 3, 2), wt(/forty/i, 4, 2.2), wt(/forty/i, 6, 1.5), wt(/move/i, 7, 3.4), wt(/fifteen/i, 8, 2.6), wt(/four/i, 9, 2.2), wt(/nine/i, 10, 1), wt(/fifteen|1,500|1500/i, 11, 1.2), wt(/metal/i, 12, 2.6), wt(/sun/i, 13, 2.0), wt(/beetle/i, 16, 3), wt(/sunflower/i, 17, 2.4), T0(18) + 0.4].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.0, wt(/half/i, 2, 2.4), T0(3) + 0.9, wt(/forty/i, 4, 2.2), wt(/forty/i, 6, 1.5), T0(7) + 1.4, wt(/three/i, 8, 1.2), wt(/fifteen/i, 8, 2.6), wt(/four/i, 9, 2.2), wt(/nine/i, 10, 1.0), wt(/fifteen|1,500|1500/i, 11, 1.2), wt(/concrete/i, 12, 1.4), wt(/metal/i, 12, 2.6), wt(/sun/i, 13, 2.0), wt(/shade/i, 14, 2.4) - 0.3, landT + 0.25, wt(/sunflower/i, 17, 2.4), T0(18) + 0.4, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 15; n++) sfx.push({ t: T0(8) + 1.0 + n * 0.08, type: 'pop' });
  sfx.push({ t: T0(1) + 0.4, type: 'thud' }, { t: T0(4) + 1.4, type: 'thud' }, { t: dropT + dropDur, type: 'thud' }, { t: weightT + 0.55, type: 'thud' }, { t: liftT + 0.5, type: 'ding' }, { t: cladOn1, type: 'ding' }, { t: landT, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder >= 10) o.material.depthTest = false; });

  // ---------------- camera clipping check ----------------
  const bad = [], _l = V3();
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position, r = Math.hypot(c.x, c.z);
    rot.updateMatrixWorld(); _l.copy(c); rot.worldToLocal(_l);
    const inHouse = rot.visible && _l.y > FL - 1 + rot.position.y && _l.y < FL + HH + PAR + 0.3 && ((_l.x > -HW - 0.3 && _l.x < WE + 0.3 && Math.abs(_l.z) < HW + 0.3) || (Math.abs(_l.x) < HW + 0.3 && _l.z > -HW && _l.z < WE + 0.3));
    const allowed = t >= T0(15) && t < T0(16);
    if ((inHouse && !allowed) || (drumG.visible && r < R + 0.5 && c.y < TOPY + 0.3) || c.y < hXZ(c.x, c.z) + 0.8 || (towerG.visible && r < TR + 1)) bad.push(t.toFixed(1));
  }
  if (DEBUG_GUS) for (let t = T0(19) + 0.8; t < timing.duration; t += 0.6) { updaters.forEach(f => f(t)); dir.apply(t); camera.updateMatrixWorld(); gus.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gus); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = 0; k < 8; k++) { const v = V3(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } console.error(`gus t=${t.toFixed(1)} w=${((x1 - x0) / 2 * 100).toFixed(0)}% cy=${((1 - (y0 + y1) / 2) / 2 * 100).toFixed(0)}% x=${x0.toFixed(2)}..${x1.toFixed(2)} y=${y0.toFixed(2)}..${y1.toFixed(2)}`); }
  if (bad.length) console.error('villa-girasole: CAMERA INSIDE GEOMETRY at', bad.join(','));
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

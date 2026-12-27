// Citicorp Center — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, y = up, 1 unit = 1 m. The tower is centred on the origin, 48 m square.
// Lexington Avenue runs north-south (along z) at x 46..66. The corner lot (the church's new building)
// is the north-west corner of the block, x -44..-12, z -44..-12, under the cantilevered corner.
import { withFollow, instBoxes, cab, skyTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const ASPH = 0x5f6368, WALK = 0xd6d2ca, PLAZA = 0xcfc8bb, ALU = 0xdfe3e8, GLASS = 0x6f8fae, BRACE = 0xe8402f;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);

  // ---------------- overlays: every label/bubble goes through L() so it can be kept out of the caption band ----------------
  const overlays = [];
  const L = (parent, text, pos, h, opts) => { const s = kit.label(parent, text, pos, h, opts); s.visible = false; overlays.push(s); return s; };
  const B = (parent, text, pos, h) => { const s = kit.bubble(parent, text, pos, h); s.visible = false; overlays.push(s); return s; };

  // ---------------- streets + Midtown grid ----------------
  pl(scene, -1300, -1300, 1300, 1300, 0.0, WALK);
  const AVE = [], STR = [];                       // avenue x-starts (20 m wide), street z-starts (14 m wide)
  for (let k = -7; k <= 7; k++) AVE.push(46 + 112 * k);
  for (let k = -8; k <= 8; k++) STR.push(46 + 106 * k);
  for (const x of AVE) pl(scene, x, -1300, x + 20, 1300, 0.04, ASPH);
  for (const z of STR) pl(scene, -1300, z, 1300, z + 14, 0.045, ASPH);
  const dash = [];
  for (const x of AVE.filter(x => Math.abs(x) < 700)) for (const dx of [5, 10, 15]) for (let z = -700; z < 700; z += 9) dash.push({ p: [x + dx, 0.06, z], s: [0.22, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  const xw = [];
  for (const z of [46, 60, -46, -60]) for (let x = 47; x < 66; x += 1.8) xw.push({ p: [x, 0.07, z + (z > 0 ? 2 : -2) * Math.sign(z) * 0], s: [1, 0.02, 3] });
  instBoxes(scene, kit.mat(0xffffff), xw, false);

  // filler towers with window bands (instanced)
  const cityA = [], cityB = [], cityG = [], rC = rng(1977);
  for (let i = 0; i < AVE.length - 1; i++) for (let j = 0; j < STR.length - 1; j++) {
    const x0 = AVE[i] + 20 + 2, x1 = AVE[i + 1] - 2, z0 = STR[j] + 14 + 2, z1 = STR[j + 1] - 2;
    if (x0 < 0 && x1 > 0 && z0 < 0 && z1 > 0) continue;                          // our block
    const cxB = (x0 + x1) / 2, czB = (z0 + z1) / 2, dist = Math.hypot(cxB, czB);
    if (dist > 1150) continue;
    const nx = 2 + (rC() < 0.5 ? 1 : 0), nz = 2;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      if (rC() < 0.12) continue;
      const bx0 = lerp(x0, x1, a / nx) + 0.8, bx1 = lerp(x0, x1, (a + 1) / nx) - 0.8;
      const bz0 = lerp(z0, z1, b / nz) + 0.8, bz1 = lerp(z0, z1, (b + 1) / nz) - 0.8;
      const h = 22 + Math.pow(rC(), 1.8) * (dist < 320 ? 105 : 190);
      const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, w = bx1 - bx0, d = bz1 - bz0;
      (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w, h, d] });
      if (dist < 700) for (let y = 4; y < h - 2; y += 4) cityG.push({ p: [cx, y, cz], s: [w + 0.4, 1.5, d + 0.4] });
    }
  }
  const cityGMat = kit.mat(0x7f9fba, { roughness: 0.35, unique: true, emissive: 0xffc77a, emissiveIntensity: 0 });

  // our block: sidewalk + plaza
  kit.box(scene, [92, 0.25, 92], PLAZA, [0, 0, 0]);
  const pv = [];
  for (let x = -44; x <= 44; x += 4) pv.push({ p: [x, 0.27, 0], s: [0.12, 0.02, 90] });
  instBoxes(scene, kit.mat(0xbdb5a6), pv, false);
  const rT = rng(8);
  for (let n = 0; n < 14; n++) kit.tree(scene, [rT() < 0.5 ? 40 : -4 + rT() * 40, 0.25, 30 + rT() * 12], 1.1);
  for (let z = -400; z < 400; z += 18) { kit.tree(scene, [44, 0, z + 5], 0.9); kit.tree(scene, [68, 0, z + 11], 0.9); }

  // ---------------- traffic + people ----------------
  const cars = [], rCar = rng(7);
  const lanes = [[49.5, -1], [53.5, -1], [58.5, -1], [62.5, -1]];          // Lexington runs one way (south to north = -z)
  for (let n = 0; n < 44; n++) {
    const [x, dr] = lanes[n % 4];
    const g = rCar() < 0.6 ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    g.rotation.y = Math.PI / 2;
    cars.push({ g, x, dr, z0: rCar() * 800, v: 10 + rCar() * 7 });
  }
  const xCars = [];
  for (let n = 0; n < 16; n++) {
    const z = n % 2 ? 49.5 : 56.5, zN = n % 2 ? -56.5 : -49.5, row = n < 8 ? z : zN;
    const dr = n % 2 ? 1 : -1;
    const g = cab(kit, scene, n % 3 ? 0xf5c518 : P.cars[n % P.cars.length]); g.rotation.y = dr > 0 ? 0 : Math.PI;
    xCars.push({ g, z: row, dr, x0: n * 61, v: 8 + (n % 4) * 1.5 });
  }
  const walkers = [], rW = rng(11);
  for (let n = 0; n < 110; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), off: rW() * 4, s0: rW() * 400, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.6) });
  const perimeter = s => {                                // walk around the block on the sidewalk, 400 m loop
    const q = ((s % 400) + 400) % 400;
    if (q < 100) return [-50 + q, 50]; if (q < 200) return [50, 50 - (q - 100)]; if (q < 300) return [50 - (q - 200), -50]; return [-50, -50 + (q - 300)];
  };
  const plazaCrowd = [], rP = rng(21);
  for (let n = 0; n < 46; n++) plazaCrowd.push({ p: kit.person(scene, [0, 0.25, 0]), r: 8 + rP() * 30, a: rP() * 6.28, v: (rP() < 0.5 ? -1 : 1) * (0.05 + rP() * 0.05) });

  // ---------------- the tower ----------------
  const W2 = 24, STILT = 35, SH = 208, CROWN = 36, OFF = 1.1;
  const tw = new THREE.Group(); scene.add(tw);                 // pivot at the ground (sway)
  const body = new THREE.Group(); tw.add(body);                 // the office block (lifted onto the stilts)
  const shellMat = kit.mat(ALU, { unique: true, transparent: true });
  const bandMat = kit.mat(GLASS, { unique: true, transparent: true, roughness: 0.3, emissive: 0xffc77a, emissiveIntensity: 0 });
  const crownMat = kit.mat(0xe9ecef, { unique: true, transparent: true });
  const shaft = kit.box(body, [2 * W2, SH, 2 * W2], 0, [0, 0, 0], { material: shellMat });
  const bands = [];
  for (let y = 2.2; y < SH - 1; y += 3.8) bands.push(kit.box(body, [2 * W2 + 0.3, 1.7, 2 * W2 + 0.3], 0, [0, y, 0], { material: bandMat }));
  const crownShape = new THREE.Shape(); crownShape.moveTo(W2, 0); crownShape.lineTo(-W2, 0); crownShape.lineTo(W2, CROWN); crownShape.closePath();
  const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 2 * W2, bevelEnabled: false }); crownGeo.translate(0, 0, -W2); crownGeo.rotateY(Math.PI / 2);
  const crown = new THREE.Mesh(crownGeo, crownMat); crown.position.y = SH; crown.castShadow = crown.receiveShadow = true; body.add(crown);
  kit.box(body, [2 * W2 + 0.6, 0.8, 2 * W2 + 0.6], 0xb9bec5, [0, SH - 0.4, 0]);   // roof rim
  // inside floors (seen in x-ray)
  const insideFloors = new THREE.Group(); body.add(insideFloors); insideFloors.visible = false;
  for (let y = 15; y < SH; y += 15) kit.box(insideFloors, [2 * W2 - 2, 0.4, 2 * W2 - 2], 0x7b8088, [0, y, 0]);
  kit.box(insideFloors, [12, SH, 12], 0x9aa0a8, [0, 0, 0]);

  // the four columns: start at the corners (full height), end at the middle of each side (stilts)
  const CC = W2 - 3.65;
  const colMat = kit.mat(0xbfc4cb, { unique: true, emissive: 0xff3b1f, emissiveIntensity: 0 });
  const colGeo = new THREE.BoxGeometry(7.3, 1, 7.3); colGeo.translate(0, 0.5, 0);
  const cols = [[CC + 0.9, -CC - 0.9, CC, 0], [CC + 0.9, CC + 0.9, 0, CC], [-CC - 0.9, CC + 0.9, -CC, 0], [-CC - 0.9, -CC - 0.9, 0, -CC]].map(([x0, z0, x1, z1]) => {
    const m = new THREE.Mesh(colGeo, colMat); m.castShadow = m.receiveShadow = true; tw.add(m);
    return { m, a: V3(x0, 0, z0), b: V3(x1, 0, z1) };
  });
  const core = kit.box(tw, [14, STILT, 14], 0xb3b8bf, [0, 0, 0]); core.visible = false;

  // chevrons (inverted, V-shaped) on each face, plus the face mast
  const TIERS = 6, TH = SH / TIERS;
  const FACES = [
    { n: 'E', pt: (s, y) => [W2 + OFF, y, s], nrm: V3(1, 0, 0), col: 0 },
    { n: 'S', pt: (s, y) => [-s, y, W2 + OFF], nrm: V3(0, 0, 1), col: 1 },
    { n: 'W', pt: (s, y) => [-(W2 + OFF), y, -s], nrm: V3(-1, 0, 0), col: 2 },
    { n: 'N', pt: (s, y) => [s, y, -(W2 + OFF)], nrm: V3(0, 0, -1), col: 3 },
  ];
  const braceMat = kit.mat(BRACE, { unique: true, emissive: BRACE, emissiveIntensity: 0.2 });
  const braces = [];
  FACES.forEach((f, fi) => {
    braces.push({ m: kit.rod(body, f.pt(0, 0), f.pt(0, SH), 0.7, 0, { material: braceMat }), fi, k: -1 });
    for (let k = 0; k < TIERS; k++) for (const s of [-1, 1])
      braces.push({ m: kit.rod(body, f.pt(s * (W2 - 0.6), (k + 1) * TH), f.pt(0, k * TH), 0.75, 0, { material: braceMat }), fi, k });
  });
  braces.forEach(b => (b.m.visible = false));

  // bolted joints (east face): splice plates + bolts at the middle of each diagonal; weld plates cover them later
  const fE = FACES[0], joints = [];
  const plateMat = kit.mat(0x6d7379, { unique: true }), boltMat = kit.mat(0x2f3338, { unique: true, metalness: 0.4, roughness: 0.4 });
  const weldMat = kit.mat(0x7d838a, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0 });
  const boltGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.5, 8); boltGeo.rotateX(Math.PI / 2);
  for (let k = 0; k < TIERS; k++) for (const s of [-1, 1]) {
    const A = V3(...fE.pt(s * (W2 - 0.6), (k + 1) * TH)), Bp = V3(...fE.pt(0, k * TH));
    const mid = A.clone().lerp(Bp, 0.5), along = Bp.clone().sub(A).normalize(), n = fE.nrm.clone(), side = along.clone().cross(n);
    const g = new THREE.Group(); g.position.copy(mid);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, along, n)); body.add(g);
    kit.box(g, [2.6, 3.4, 0.3], 0, [0, -1.7, 0.85], { material: plateMat });
    const bolts = [];
    for (const bx of [-0.75, 0.75]) for (const by of [-1.2, -0.4, 0.4, 1.2]) { const b = new THREE.Mesh(boltGeo, boltMat); b.position.set(bx, by, 1.15); g.add(b); bolts.push(b); }
    const weld = kit.box(g, [3.2, 4.2, 0.35], 0, [0, -2.1, 1.5], { material: weldMat }); weld.visible = false;
    // scaffold + welder for the night shift
    const scaf = new THREE.Group(); g.add(scaf); scaf.visible = false;
    joints.push({ g, k, s, mid, along, bolts, weld, scaf });
  }
  const jointGroup = joints.map(j => j.g); jointGroup.forEach(g => (g.visible = false));
  // welders on small cradles hanging off the east face next to six joints (world-ish local body coords)
  const NIGHT_J = [2, 3, 4, 5, 6, 7];
  const cradles = NIGHT_J.map(ji => {
    const j = joints[ji], g = new THREE.Group(); body.add(g);
    g.position.set(W2 + OFF + 2.2, j.mid.y - 3.2, j.mid.z + (j.s > 0 ? -2.6 : 2.6));
    kit.box(g, [2.2, 0.3, 4.4], 0x55606b, [0, 0, 0]);
    kit.box(g, [0.12, 1.1, 4.4], 0xf2b632, [1.05, 0.3, 0]);
    kit.rod(g, [0, 0.3, -2.1], [-1.2, 30, -2.1], 0.05, 0x333333); kit.rod(g, [0, 0.3, 2.1], [-1.2, 30, 2.1], 0.05, 0x333333);
    const w = kit.person(g, [0.2, 0.3, 0], 1.2); kit.box(w, [0.55, 0.45, 0.45], 0x2d3a46, [0, 1.35, 0]);   // welding mask
    g.visible = false; return { g, j, w };
  });
  // sparks (one instanced mesh, animated every frame)
  const NSP = 22 * NIGHT_J.length;
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: 0xffd27a }), NSP);
  sparks.frustumCulled = false; body.add(sparks); sparks.visible = false;
  const spk = []; const rS = rng(33);
  for (let n = 0; n < NSP; n++) spk.push({ c: n % NIGHT_J.length, ph: rS(), vx: 1.5 + rS() * 3, vy: 1 + rS() * 3, vz: (rS() - 0.5) * 6 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.9 });
  const glows = NIGHT_J.map(ji => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), glowMat); body.add(m); m.visible = false; return m; });

  // load pulses (S9): yellow dots running down the chevrons to the stilts
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffe14d });
  const pulseGeo = new THREE.SphereGeometry(1.1, 10, 8);
  const pulses = [], rPu = rng(9);
  for (let n = 0; n < 56; n++) {
    const f = FACES[n % 4], k = Math.floor(rPu() * TIERS), s = rPu() < 0.5 ? -1 : 1;
    const c = cols[f.col].b;
    const pts = [V3(...f.pt(s * (W2 - 0.6), (k + 1) * TH)), V3(...f.pt(0, k * TH)), V3(...f.pt(0, 0)), V3(c.x * 1.06, -STILT, c.z * 1.06)];
    const seg = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const m = new THREE.Mesh(pulseGeo, pulseMat); body.add(m); m.visible = false;
    pulses.push({ m, pts, seg, ph: rPu(), sp: 0.45 + rPu() * 0.2 });
  }
  const along = (p, u) => { const d = u * p.seg[p.seg.length - 1]; let i = 1; while (i < p.seg.length - 1 && p.seg[i] < d) i++; const k = (d - p.seg[i - 1]) / (p.seg[i] - p.seg[i - 1]); return p.pts[i - 1].clone().lerp(p.pts[i], clamp(k)); };

  // falling load arrows at the cantilevered NW corner (S7)
  const arrowMat = kit.mat(0xff3b1f, { unique: true, emissive: 0xff3b1f, emissiveIntensity: 0.6, transparent: true });
  const arrows = [];
  for (let n = 0; n < 10; n++) {
    const g = new THREE.Group(); body.add(g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.4, 10), arrowMat); c.rotation.x = Math.PI; g.add(c);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 5, 8), arrowMat); r.position.y = 4.6; g.add(r);
    g.visible = false; arrows.push({ g, ph: n / 10, dx: n % 2 ? 0 : 6, dz: n % 2 ? 6 : 0 });
  }

  // ---------------- the tuned mass damper on the roof (inside the crown) ----------------
  const damp = new THREE.Group(); damp.position.y = SH; body.add(damp); damp.visible = false;
  kit.box(damp, [2 * W2 - 1, 0.4, 2 * W2 - 1], 0x9aa0a6, [0, 0, 0]);
  kit.box(damp, [14, 0.6, 14], 0x6b7178, [0, 0.4, 0]);                              // bed plate
  const oil = kit.box(damp, [12, 0.18, 12], 0, [0, 1.0, 0], { material: kit.mat(0xd9a441, { unique: true, emissive: 0xffb02e, emissiveIntensity: 0.3, roughness: 0.15 }) });
  const block = new THREE.Group(); damp.add(block); block.position.y = 1.2;
  kit.box(block, [8.8, 2.4, 8.8], 0xc9c2b4, [0, 0, 0]);
  kit.box(block, [9.0, 0.3, 9.0], 0xb2aa9b, [0, 0.8, 0]);
  const pistons = [];
  for (const sx of [-1, 1]) {
    kit.box(damp, [1.6, 3.2, 3.2], 0x4e555c, [sx * 12.5, 0.4, 0]);                 // anchor
    pistons.push({ sx, cyl: kit.box(damp, [1, 1, 1], 0xf2b632, [0, 2.2, 0], { center: true }), rod: kit.box(damp, [1, 1, 1], 0xdcdfe3, [0, 2.2, 0], { center: true }) });
  }
  const lampMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 1.2 });
  for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) { kit.box(damp, [0.4, 3, 0.4], 0x555b61, [x, 0.4, z]); kit.box(damp, [0.9, 0.6, 0.9], 0, [x, 3.4, z], { material: lampMat }); }
  for (let n = 0; n < 5; n++) kit.box(damp, [0.7, 0.7, 30], 0x8d949b, [-18 + n * 1.2, 0.4, 0]);   // pipes
  kit.box(damp, [6, 3, 4], 0x7a8189, [16, 0.4, -14]); kit.box(damp, [4, 2.4, 6], 0x7a8189, [-16, 0.4, 14]);
  const techs = [kit.person(damp, [-6, 0.4, 7], 1), kit.person(damp, [5, 0.4, -7.5], 1)];

  // ---------------- the corner lot: the planned building (ghost) and the real new building ----------------
  const CX = -28, CZ = -28;
  const ghostMat = kit.mat(0xff6b3d, { unique: true, transparent: true, opacity: 0.4, emissive: 0xff6b3d, emissiveIntensity: 0.3 });
  const ghost = new THREE.Group(); ghost.position.set(CX, 0, CZ); scene.add(ghost);
  kit.box(ghost, [32, 18, 32], 0, [0, 0, 0], { material: ghostMat });
  const roofShape = new THREE.Shape(); roofShape.moveTo(-16, 0); roofShape.lineTo(16, 0); roofShape.lineTo(-16, 10); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 32, bevelEnabled: false }); roofGeo.translate(0, 0, -16);
  const gRoof = new THREE.Mesh(roofGeo, ghostMat); gRoof.position.y = 18; ghost.add(gRoof);
  const corner = new THREE.Group(); corner.position.set(CX, 0, CZ); scene.add(corner); corner.visible = false;
  kit.box(corner, [32, 18, 32], 0xcfc5b6, [0, 0, 0]);
  kit.box(corner, [32.3, 3, 32.3], 0x6f8fae, [0, 8, 0], { roughness: 0.3 });
  const cRoof = new THREE.Mesh(roofGeo, kit.mat(0xbdb2a2)); cRoof.position.y = 18; cRoof.castShadow = true; corner.add(cRoof);
  const xMat = kit.mat(0xff2a12, { unique: true, emissive: 0xff2a12, emissiveIntensity: 0.8 });
  const bigX = new THREE.Group(); bigX.position.set(CX - 8, 30, CZ - 8); scene.add(bigX); bigX.visible = false;
  for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 26, 3), xMat); b.rotation.z = s * Math.PI / 4; bigX.add(b); }
  const dimMat = kit.mat(0xffffff, { unique: true });
  const dim72 = new THREE.Group(); scene.add(dim72); dim72.visible = false;
  kit.rod(dim72, [-3.6, STILT - 2, -W2 - 1], [-W2, STILT - 2, -W2 - 1], 0.35, 0, { material: dimMat });
  for (const x of [-3.6, -W2]) kit.rod(dim72, [x, STILT - 4, -W2 - 1], [x, STILT, -W2 - 1], 0.35, 0, { material: dimMat });
  const dim9 = new THREE.Group(); scene.add(dim9); dim9.visible = false;
  kit.rod(dim9, [-W2 - 6, 0.3, W2 + 6], [-W2 - 6, STILT, W2 + 6], 0.5, 0, { material: dimMat });
  for (const y of [0.3, STILT]) kit.rod(dim9, [-W2 - 8, y, W2 + 8], [-W2 - 4, y, W2 + 4], 0.5, 0, { material: dimMat });

  // ---------------- wind / rain streaks + storm clouds ----------------
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const streaks = [], rWd = rng(44);
  for (let n = 0; n < 90; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(16, 0.35, 0.35), windMat); scene.add(m); m.visible = false; streaks.push({ m, u: rWd(), y: 30 + rWd() * 250, o: (rWd() - 0.5) * 150, sp: 0.5 + rWd() * 0.4 }); }
  const arrowsW = new THREE.Group(); scene.add(arrowsW); arrowsW.visible = false;   // three big wind arrows
  const wArrMat = kit.mat(0x4fb3ff, { unique: true, emissive: 0x4fb3ff, emissiveIntensity: 0.5 });
  const wArr = [0, 1, 2].map(n => {
    const g = new THREE.Group(); arrowsW.add(g);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(34, 3, 3), wArrMat); sh.position.x = -17; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(5, 10, 12), wArrMat); hd.rotation.z = -Math.PI / 2; hd.position.x = 4; g.add(hd);
    return { g, y: 90 + n * 70 };
  });
  const clouds = [], rCl = rng(55), cloudMat = kit.mat(0x5d6470, { unique: true });
  for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cloudMat); m.scale.set(30 + rCl() * 30, 9 + rCl() * 6, 22 + rCl() * 20); scene.add(m); m.visible = false; clouds.push({ m, x0: -400 + rCl() * 800, z: -300 + rCl() * 400, y: 300 + rCl() * 70, v: 14 + rCl() * 8 }); }

  // ---------------- the student (S13) ----------------
  const STU = V3(-49, 0, 52);
  const student = kit.person(scene, [STU.x, 0, STU.z], 1); student.rotation.y = -0.8;
  kit.box(student, [0.5, 0.6, 0.15], 0x3d6fb5, [0, 0.7, -0.3]);                  // backpack-ish notebook
  const qBub = B(scene, 'Corner winds?', [STU.x + 0.3, 2.35, STU.z], 1.5);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const coo = B(scene, 'COO!', [0, 0, 0], 1.6), shh = B(scene, 'Shh!', [0, 0, 0], 1.6), nxt = B(scene, 'Next?', [0, 0, 0], 5);

  // ---------------- hurricane map (far away, its own little world) ----------------
  const MX = 3200, MZ = 0;
  const map = new THREE.Group(); map.position.set(MX, 0, MZ); scene.add(map);
  kit.water(map, [1600, 1600], [0, -0.5, 0]);
  const shapeFrom = pts => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
  const landGeo = new THREE.ExtrudeGeometry([
    shapeFrom([[-800, -800], [800, -800], [800, -70], [420, -60], [200, -48], [60, -28], [8, -8], [-4, 12], [-12, 60], [-32, 96], [-48, 120], [-58, 170], [-80, 240], [-104, 300], [-128, 345], [-170, 420], [-230, 560], [-300, 800], [-800, 800]]),
    shapeFrom([[6, -10], [180, -40], [186, -30], [12, 2]]),
  ], { depth: 2, bevelEnabled: false });
  landGeo.rotateX(-Math.PI / 2);
  const land = new THREE.Mesh(landGeo, kit.mat(0x9ccf7a)); land.receiveShadow = true; map.add(land);
  const nyc = new THREE.Group(); nyc.position.set(0, 2, 0); map.add(nyc);
  const rM = rng(3);
  for (let n = 0; n < 40; n++) kit.box(nyc, [2.5, 2 + rM() * 9, 2.5], P.building, [-8 + rM() * 14, 0, -10 + rM() * 18]);
  kit.box(nyc, [3, 20, 3], 0xe9ecef, [0, 0, 0]);
  const pin = kit.box(nyc, [1.6, 1.6, 1.6], 0xff3b1f, [0, 24, 0], { emissive: 0xff3b1f, emissiveIntensity: 0.6 });
  const lblNY = L(map, 'NEW YORK', [0, 60, -10], 30);
  const lblHalf = L(map, 'REPAIRS: HALF DONE', [0, 60, -10], 26, { color: '#ffd2c4', stroke: '#c2341c' });
  const storm = new THREE.Group(); map.add(storm);
  const spiral = new THREE.Group(); storm.add(spiral);
  const puffMat = kit.mat(0xffffff, { unique: true });
  for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 18; i++) {
    const a = arm * Math.PI / 2 + i * 0.32, r = 10 + i * 4.2;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat);
    m.scale.set(9 - i * 0.25, 3.5, 6 - i * 0.15); m.position.set(Math.cos(a) * r, 18 + (i % 3), Math.sin(a) * r); m.rotation.y = -a; m.castShadow = true; spiral.add(m);
  }
  const eyeWall = new THREE.Mesh(new THREE.TorusGeometry(9, 3.5, 8, 20), puffMat); eyeWall.rotation.x = Math.PI / 2; eyeWall.position.y = 19; spiral.add(eyeWall);
  const stormPath = u => {                      // map-local x,z: heads north from off Cape Hatteras, then swings out to sea
    const a = [40, 380], b = [55, 110], c = [130, 50], d = [420, 40];
    const k = ease.inOut(u); const q = (p0, p1, p2, p3, s) => { const m = 1 - s; return m * m * m * p0 + 3 * m * m * s * p1 + 3 * m * s * s * p2 + s * s * s * p3; };
    return [q(a[0], b[0], c[0], d[0], k), q(a[1], b[1], c[1], d[1], k)];
  };

  // ---------------- titles + labels ----------------
  if (!camera.parent) scene.add(camera);
  const lblCorner = L(scene, 'THEIR CORNER', [CX, 40, CZ], 7);
  const lbl9 = L(scene, '9 STORIES', [-W2 - 6, STILT + 12, W2 + 6], 13);
  const lbl72 = L(scene, '72 FT', [-14, STILT - 10, -W2 - 1.5], 8);
  const lblQ = L(scene, '?', [-W2 - 4, STILT - 6, -W2 - 4], 24, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblCols = L(scene, '4 COLUMNS', [W2 + 10, STILT + 12, 0], 13);
  const whoa = B(scene, 'Whoa!', [W2, SH + STILT + 10, W2], 9);
  const lbl400 = L(body, '400 t', [0, SH + 7.5, 0], 3.2);
  const lbl160 = L(body, '+160%', [0, 0, 0], 2.2, { color: '#ffd2c4', stroke: '#c2341c' });
  const lblBolted = L(body, 'BOLTED', [0, 0, 0], 1.5);
  const lbl16 = L(scene, '1 IN 16 YEARS', [0, SH + STILT + 12, 0], 20, { color: '#ffd2c4', stroke: '#c2341c' });
  const lblPower = L(body, 'POWER OFF', [0, SH + 9, 0], 4.5, { color: '#ffd2c4', stroke: '#c2341c' });
  const lblNight = L(scene, 'NIGHT SHIFT', [0, 0, 0], 4);
  const title = L(camera, 'CITICORP CENTER', [0, 3.0, -10], 1.1);
  const sub = L(camera, 'New York · 1977', [0, 1.6, -10], 0.55);

  // ---------------- sky / night ----------------
  let savedBg = null, savedFog = null, myBg = null;
  const nightTop = new THREE.Color('#0b1430'), nightHor = new THREE.Color('#2a3558'), stormTop = new THREE.Color('#6d7682'), stormHor = new THREE.Color('#a7adb5');
  const dayTop = new THREE.Color(P.sky), dayHor = new THREE.Color(P.skyHorizon);
  let lastNK = -1, lastKind = '';
  function setDark(k, kind) {
    if (k <= 0.001) {
      if (savedBg) { if (myBg) myBg.dispose(); myBg = null; scene.background = savedBg; scene.fog.color.copy(savedFog); savedBg = null; hemi.intensity = 1.5; sun.intensity = 2.6; }
      lastNK = 0; return;
    }
    if (Math.abs(k - lastNK) < 0.01 && kind === lastKind) return;
    lastNK = k; lastKind = kind;
    if (!savedBg) { savedBg = scene.background; savedFog = scene.fog.color.clone(); }
    const top = dayTop.clone().lerp(kind === 'night' ? nightTop : stormTop, k), hor = dayHor.clone().lerp(kind === 'night' ? nightHor : stormHor, k);
    if (myBg) myBg.dispose(); myBg = skyTex('#' + top.getHexString(), '#' + hor.getHexString()); scene.background = myBg;
    scene.fog.color.copy(hor);
    hemi.intensity = 1.5 - (kind === 'night' ? 1.05 : 0.6) * k; sun.intensity = 2.6 * (1 - (kind === 'night' ? 0.85 : 0.6) * k);
  }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? T1(a) + 0.12 : T0(b));
  const tmpM = new THREE.Object3D();

  // ---------------- timeline ----------------
  on(t => {
    overlays.forEach(o => { if (o.userData.bandBase) { o.position.copy(o.userData.bandBase); o.userData.bandBase = null; } });
    const onMap = inS(t, 18, 19);
    focusSun(onMap ? MX : 0, onMap ? MZ : 0);
    setGolden(prog(t, T0(19) - 0.2, 1.6));
    const nightK = inS(t, 16, 18) ? (t < T0(17) ? 1 - prog(t, T1(16) - 1.6, 1.4) : 1) : 0;
    const stormK = inS(t, 15, 16) ? prog(t, T0(15) + 0.3, 1.2) : 0;
    if (nightK > 0) setDark(nightK, 'night'); else setDark(stormK * 0.85, 'storm');
    bandMat.emissiveIntensity = 0.9 * nightK; cityGMat.emissiveIntensity = 0.7 * nightK;

    // traffic + people (always alive)
    cars.forEach(c => { const z = 400 - ((c.z0 + c.v * t) % 800); c.g.position.set(c.x, 0, z); });
    xCars.forEach(c => { const x = -480 + (((c.x0 + c.v * t * c.dr) % 960) + 960) % 960; c.g.position.set(x, 0, c.z); });
    walkers.forEach((w, n) => { const [x, z] = perimeter(w.s0 + w.v * t); const o = w.off; w.p.position.set(x + (x > 0 ? o - 2 : 2 - o) * (Math.abs(x) >= 50 ? 1 : 0), Math.abs(Math.sin(t * 8 + n)) * 0.1, z + (z > 0 ? o - 2 : 2 - o) * (Math.abs(z) >= 50 ? 1 : 0)); });

    // tower: rise (S1), lift onto mid-side columns (S4-S5)
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.05, 1.0, ease.back);
    const lift = prog(t, T0(5) + 0.1, D(5) * 0.7, ease.inOut);
    const hop = inS(t, 4) ? Math.sin(prog(t, T0(4), D(4) + 0.1, ease.linear) * Math.PI) * 4 : 0;
    const shake = inS(t, 3) ? Math.sin(t * 40) * 0.25 * (1 - prog(t, T0(3) + 1.6, 0.6)) : 0;
    body.visible = rise > 0.001; body.scale.y = Math.max(0.001, rise);
    body.position.set(shake, STILT * lift + hop, 0);
    const colK = prog(t, T0(5) + 0.1, D(5) * 0.6, ease.inOut);
    cols.forEach(c => {
      c.m.visible = body.visible;
      const p = c.a.clone().lerp(c.b, colK); c.m.position.set(p.x + shake, 0, p.z);
      c.m.scale.set(1, Math.max(0.01, lerp((SH + CROWN * 0.2) * rise, STILT, colK)), 1);
    });
    colMat.emissiveIntensity = inS(t, 2, 4) ? 0.55 + 0.45 * Math.sin(t * 12) : inS(t, 5) && colK < 1 ? 0.4 : 0;
    core.visible = t >= T0(5) + 0.2; core.scale.y = Math.max(0.01, colK);
    plazaCrowd.forEach(c => { c.p.visible = t >= T0(5) + D(5) * 0.7; const a = c.a + c.v * t; c.p.position.set(Math.cos(a) * c.r, 0.25, Math.sin(a) * c.r); });

    // ghost corner building (S0-S5), crush flash (S3), real corner building rises (S6)
    ghost.visible = t < T0(6) + 0.6;
    ghostMat.opacity = 0.35 + 0.15 * Math.sin(t * 6);
    const crush = inS(t, 3, 4) ? prog(t, T0(3) + 1.0, 0.5, ease.out) : 0;
    ghost.scale.y = Math.max(0.05, 1 - 0.6 * crush);
    showPop(bigX, t, T0(3) + 1.0, T0(4));
    const cUp = prog(t, T0(6) + 0.3, 1.4, ease.out);
    corner.visible = t >= T0(6) + 0.3; corner.scale.y = Math.max(0.01, cUp);
    showPop(lblCorner, t, T0(0) + 2.3, T0(1));

    // S5 dims/labels, S6 cantilever
    dim9.visible = t >= T0(5) + D(5) * 0.7 && t < T0(6);
    showPop(lbl9, t, T0(5) + D(5) * 0.72, T0(6));
    showPop(lblCols, t, T0(5) + 0.9, T0(5) + D(5) * 0.68);
    dim72.visible = t >= T0(6) + 1.6 && t < T0(7);
    showPop(lbl72, t, T0(6) + 1.6, T0(7));

    // x-ray (S7) + load arrows
    const xr = inS(t, 7) ? prog(t, T0(7), 0.4) : 0;
    shellMat.opacity = 1 - 0.75 * xr; shellMat.depthWrite = xr < 0.5; bandMat.opacity = 1 - 0.8 * xr; bandMat.depthWrite = xr < 0.5;
    insideFloors.visible = xr > 0.3;
    arrows.forEach(a => {
      a.g.visible = xr > 0.5;
      if (!a.g.visible) return;
      const u = ((t - T0(7)) * 0.55 + a.ph) % 1;
      a.g.position.set(-W2 + 4 + a.dx, lerp(SH - 10, 2, u), -W2 + 4 + a.dz);
    });
    arrowMat.opacity = 0.9;
    showPop(lblQ, t, T0(7) + 1.4, T0(8));

    // chevrons: drawn in S9, stay through S17 (joint beats), hidden for the reveal
    const bOn = t >= T0(9) && t < T0(18);
    braces.forEach((b, n) => {
      if (!bOn) { b.m.visible = false; return; }
      const order = b.k < 0 ? 0 : b.k + 1, d0 = T0(9) + 0.15 + (TIERS - order + 1) * 0.28 * (D(9) / 5.4) * 0.9 + b.fi * 0.05;
      kit.growRod(b.m, t < T0(10) ? prog(t, d0, 0.5, ease.out) : 1);
    });
    braceMat.emissiveIntensity = inS(t, 9) ? 0.2 + 0.5 * Math.max(0, Math.sin((t - T0(9)) * 6)) : 0.2;
    pulses.forEach(p => {
      p.m.visible = inS(t, 9) && t > T0(9) + 1.6;
      if (p.m.visible) p.m.position.copy(along(p, ((t - T0(9)) * p.sp + p.ph) % 1));
    });

    // joints (east face) visible with the chevrons
    joints.forEach((j, n) => {
      j.g.visible = bOn;
      const rattle = inS(t, 14) ? 1 : inS(t, 13) ? prog(t, T0(13) + D(13) * 0.6, 1) : 0;
      j.bolts.forEach((b, m) => { b.position.z = 1.15 + rattle * 0.3 * Math.sin(t * 38 + m * 1.7 + n); b.rotation.z = rattle * Math.sin(t * 23 + m) * 0.8; b.rotation.x = rattle * Math.sin(t * 29 + m) * 0.25; });
      const wi = NIGHT_J.indexOf(n);
      const wStart = wi < 0 ? T0(16) + 4.0 : T0(16) + 0.6 + wi * 0.45;
      j.weld.visible = t >= wStart && t < T0(18);
      if (j.weld.visible) kit.popScale(j.weld, prog(t, wStart, 0.6, ease.out));
    });
    weldMat.emissiveIntensity = inS(t, 16, 18) ? 0.9 : 0;

    // night shift: cradles, welders, sparks
    const nightOn = inS(t, 16, 18) && t < T1(17) + 0.2;
    const leave = inS(t, 16) ? prog(t, T1(16) - 1.4, 1.2) : 0;
    cradles.forEach((c, i) => { c.g.visible = nightOn; c.g.position.y = c.j.mid.y - 3.2 + leave * 40; c.w.rotation.y = Math.sin(t * 3 + i) * 0.3; });
    sparks.visible = nightOn && leave < 0.3;
    if (sparks.visible) {
      spk.forEach((s, n) => {
        const c = cradles[s.c].j, tau = ((t * 1.7 + s.ph) % 1) * 0.7;
        const flick = Math.sin(t * 50 + n) > -0.2 ? 1 : 0.001;
        tmpM.position.set(W2 + OFF + 1.6 + s.vx * tau, c.mid.y - 1.2 + s.vy * tau - 9.8 * tau * tau, c.mid.z + s.vz * tau);
        tmpM.scale.setScalar(flick * (1 - tau)); tmpM.updateMatrix(); sparks.setMatrixAt(n, tmpM.matrix);
      });
      sparks.instanceMatrix.needsUpdate = true;
    }
    glows.forEach((g, i) => { const c = cradles[i].j; g.visible = sparks.visible; g.position.set(W2 + OFF + 1.6, c.mid.y - 1.2, c.mid.z); g.scale.setScalar(0.8 + 0.5 * Math.abs(Math.sin(t * 31 + i))); });
    { const c = cradles[2].j; lblNight.position.set(W2 + OFF + 4, c.mid.y + STILT + 7, c.mid.z); }
    showPop(lblNight, t, T0(16) + 1.0, T1(16) - 1.5);

    // sway + damper
    let sway = 0, damperOn = true;
    if (inS(t, 10)) sway = 0.0075 * Math.sin((t - T0(10)) * 2.8) * prog(t, T0(10), 0.6);
    else if (inS(t, 11, 13)) sway = 0.006 * Math.sin((t - T0(11)) * 2.8) * (1 - 0.6 * prog(t, T0(12) + 1, 3));
    else if (inS(t, 15)) { damperOn = t < T0(15) + 1.2; sway = (0.004 + 0.012 * prog(t, T0(15) + 1.2, 2.5)) * Math.sin((t - T0(15)) * 2.6); }
    else if (inS(t, 13)) sway = 0.002 * Math.sin(t * 2.8);
    tw.rotation.z = sway;
    const cut = inS(t, 12) || inS(t, 15);
    crown.visible = !cut; damp.visible = cut || inS(t, 11);
    const slide = damperOn ? -sway / 0.0075 * 2.2 : 0.4;
    block.position.x = slide;
    pistons.forEach(p => {
      const xA = p.sx * 11.7, xB = slide + p.sx * 4.4, mid = (xA + xB) / 2, len = Math.abs(xA - xB);
      p.cyl.position.set(lerp(xA, mid, 0.5), 2.2, 0); p.cyl.scale.set(len * 0.5, 1.1, 1.1);
      p.rod.position.set(lerp(mid, xB, 0.5), 2.2, 0); p.rod.scale.set(len * 0.5, 0.45, 0.45);
    });
    oil.material.emissiveIntensity = damperOn ? 0.3 + 0.25 * Math.sin(t * 9) : 0.02;
    lampMat.emissiveIntensity = damperOn ? 1.2 : 0;
    techs.forEach((p, i) => { p.position.x = (i ? 5 : -6) + Math.sin(t * 0.9 + i) * 2; });
    showPop(lbl400, t, at(/^400/, T0(12), T0(12) + 1.4) - 0.1, T0(13));
    showPop(lblPower, t, T0(15) + 1.1, T0(15) + 3.0);
    showPop(lbl16, t, at(/^16/, T0(15), T0(15) + 4) - 0.9, T0(16));
    showPop(whoa, t, T0(10) + 1.2, T0(11));

    // wind streaks: perpendicular (S10), swinging to diagonal (S13), stormy (S15)
    const windOn = inS(t, 10) || inS(t, 13) || inS(t, 14) || inS(t, 15);
    let wa = 0;                                   // wind direction angle (0 = blowing +x, from the west)
    if (inS(t, 13)) wa = -Math.PI / 4 * prog(t, T0(13) + 1.8, 1.6);
    if (inS(t, 14)) wa = -Math.PI / 4;
    if (inS(t, 15)) wa = -Math.PI / 4;
    const dx = Math.cos(wa), dz = Math.sin(wa);
    streaks.forEach((s, n) => {
      s.m.visible = windOn;
      if (!windOn) return;
      const u = ((t * s.sp + s.u) % 1) * 2 - 1;     // -1..1 along the wind
      const al = u * 220, side = s.o;
      s.m.position.set(dx * al - dz * side, s.y + (inS(t, 15) ? -u * 30 : 0), dz * al + dx * side);
      s.m.rotation.set(0, -wa, inS(t, 15) ? -0.15 : 0);
      if (inS(t, 14) && n < 30) { const q = ((t * 0.9 * s.sp + s.u) % 1) * 2 - 1; s.m.position.set(JW.x + 2 + (n % 4) * 0.8 + dx * q * 40, JW.y - 6 + (n % 7) * 2.2, JW.z + dz * q * 40 + ((n * 7) % 11) - 5); s.m.scale.set(0.5, 0.5, 0.5); } else s.m.scale.set(1, 1, 1);
    });
    arrowsW.visible = inS(t, 13) && t > T0(13) + 1.0;
    const wk = clamp(-wa / (Math.PI / 4));
    wArr.forEach((a, n) => { const r = 14 + 3 * Math.sin(t * 5 + n); a.g.position.set(-W2 - dx * r, a.y, lerp(0, W2, wk) - dz * r); a.g.rotation.y = -wa; });
    clouds.forEach(c => { c.m.visible = inS(t, 15); c.m.position.set(c.x0 + c.v * (t - T0(15)), c.y, c.z); });

    // the student's question (S13)
    showPop(qBub, t, T0(13) + 0.3, T0(13) + 2.6);
    student.position.y = Math.abs(Math.sin(t * 6)) * 0.05;

    // joint close-up labels (S14)
    const jC = joints[2];
    lbl160.position.set(jC.mid.x + 2.5, jC.mid.y + 3.4, jC.mid.z - 1.5);
    lblBolted.position.set(jC.mid.x + 2.5, jC.mid.y - 4.2, jC.mid.z - 1.2);
    showPop(lbl160, t, at(/160/, T0(14), T0(14) + 1.5) - 0.1, T0(15));
    showPop(lblBolted, t, at(/^bolted/i, T0(14), T0(14) + 4) - 0.1, T0(15));

    // Gus: lookout at night (S17), on the crown at the end (S19-S20)
    const jG = cradles[2], gp = V3(W2 + OFF + 3.0, jG.j.mid.y - 3.2 + 0.45 + STILT, jG.j.mid.z + (jG.j.s > 0 ? -2.6 : 2.6) + 1.2);
    let gusOn = false;
    if (inS(t, 17)) {
      gusOn = true; const k = prog(t, T0(17), 1.1, ease.out);
      gus.position.set(gp.x + lerp(14, 0, k), gp.y + lerp(8, 0, k), gp.z + lerp(10, 0, k)); gus.rotation.y = -Math.PI / 4;
      gus.userData.flap(t, k < 0.98);
      const cooing = t > T0(17) + 1.3 && t < T0(17) + 3.0;
      if (cooing) { gus.rotation.z = Math.sin(t * 30) * 0.12; gus.position.y += Math.abs(Math.sin(t * 15)) * 0.25; } else gus.rotation.z = 0;
    } else if (t >= T0(19) + 0.4) {
      gusOn = true; const k = prog(t, T0(19) + 0.4, 1.8, ease.out);
      const top = V3(0, STILT + SH + CROWN / 2 + 0.6, 0);
      gus.position.set(top.x + lerp(-40, 0, k), top.y + lerp(30, 0, k), top.z + lerp(30, 0, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.rotation.z = 0;
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    coo.position.set(gp.x + 0.2, gp.y + 2.3, gp.z); shh.position.set(gp.x - 0.6, gp.y + 2.6, gp.z - 2.8);
    showPop(coo, t, T0(17) + 1.3, T0(17) + 3.0); showPop(shh, t, T0(17) + 3.2, T0(18));
    const tp = V3(0, STILT + SH + CROWN / 2 + 0.6, 0); nxt.position.set(tp.x + 1.2, tp.y + 3, tp.z);
    showPop(nxt, t, T0(20) + 0.6, 1e9);

    // hurricane map (S18)
    if (onMap) {
      const u = clamp((t - T0(18)) / (D(18) + 0.12));
      const [sx, sz] = stormPath(u); storm.position.set(sx, 0, sz);
      spiral.rotation.y = t * 3.0; storm.scale.setScalar(1 - 0.25 * prog(t, T0(18) + D(18) * 0.6, 1.5));
      pin.position.y = 24 + Math.abs(Math.sin(t * 6)) * 3;
    }
    showPop(lblNY, t, T0(18) + 0.2, T0(18) + D(18) * 0.45);
    showPop(lblHalf, t, T0(18) + D(18) * 0.47, T0(19));

    // reveal titles
    showPop(title, t, T0(19) + 0.6, T0(20) + 0.4); showPop(sub, t, T0(19) + 1.1, T0(20) + 0.4);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const top = STILT + SH + CROWN;
  const J = joints[2], JW = V3(J.mid.x, J.mid.y + STILT, J.mid.z);
  const GP = () => V3(W2 + OFF + 3.0, cradles[2].j.mid.y - 3.2 + STILT, cradles[2].j.mid.z + (cradles[2].j.s > 0 ? -2.6 : 2.6) + 1.2);
  const gpc = GP();
  dir
    // S0 hook: low and fast up Lexington, then bank toward the corner lot
    .add({ t0: 0, from: { pos: [56, 5, 300], look: [54, 7, 200] }, to: { pos: [82, 30, 60], look: [CX, 12, CZ] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S1 tower slams up
    .add({ t0: T0(1), from: { pos: [190, 25, 210], look: [0, 70, 0] }, to: { pos: [150, 70, 160], look: [0, 120, 0] }, drift: 0.25 })
    // S2-S3 push to the NW corner + crush
    .add({ t0: T0(2), from: { pos: [-140, 55, -120], look: [-24, 25, -24] }, to: { pos: [-82, 22, -72], look: [-28, 14, -28] }, push: 0.05, drift: 0.3 })
    // S4-S5 lift: orbit
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 210, radius2: 150, height: 40, height2: 70, a0: -0.6, a1: -1.9, lookY: 70 }, push: 0, drift: 0 })
    // S6 under the cantilever, looking up at the corner as the new building rises
    .add({ t0: T0(6), from: { pos: [-125, 9, -95], look: [-22, 22, -22] }, to: { pos: [-100, 14, -62], look: [-18, 26, -18] }, push: 0, drift: 0.3 })
    // S7 x-ray of the corner, arrows falling
    .add({ t0: T0(7), from: { pos: [-170, 190, -120], look: [-20, 150, -20] }, to: { pos: [-120, 60, -110], look: [-20, 50, -20] }, push: 0, drift: 0.2 })
    // S8-S9 chevrons draw: orbit up the east/south faces
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 95, radius2: 150, height: 70, height2: 170, a0: 1.25, a1: 0.45, lookY: 110 }, push: 0, drift: 0 })
    // S10 wind sway
    .add({ t0: T0(10), from: { pos: [150, 170, 170], look: [0, 200, 0] }, to: { pos: [110, 240, 140], look: [0, 220, 0] }, drift: 0.3 })
    // S11 fly up the facade to the crown
    .follow(T0(11), (t, u) => { const k = ease.inOut(u); return { pos: [62 - 12 * k, lerp(120, top + 18, k), 50 - 10 * k], look: [0, lerp(170, top - 20, k), 0] }; })
    // S12 the damper: orbit close
    .add({ t0: T0(12), orbit: { center: [0, STILT + SH, 0], radius: 36, radius2: 24, height: 17, height2: 10, a0: 0.5, a1: -0.7, lookY: 1.5 }, push: 0, drift: 0 })
    // S13 the student at street level, then pull out to the tower with the diagonal wind
    .follow(T0(13), (t, u) => {
      const k = ease.inOut(clamp((u - 0.28) / 0.72));
      const p0 = [STU.x + 8, 2.6, STU.z + 9], l0 = [STU.x, 1.9, STU.z];
      const p1 = [-260, 150, 230], l1 = [-10, 150, 0];
      const d = (1 - clamp(u / 0.28)) * 3;
      return { pos: [lerp(p0[0] + d, p1[0], k), lerp(p0[1], p1[1], k), lerp(p0[2] + d, p1[2], k)], look: [lerp(l0[0], l1[0], k), lerp(l0[1], l1[1], k), lerp(l0[2], l1[2], k)] };
    })
    // S14 close on a bolted joint
    .add({ t0: T0(14), from: { pos: [JW.x + 20, JW.y + 10, JW.z + 16], look: [JW.x, JW.y + 1, JW.z] }, to: { pos: [JW.x + 7, JW.y - 3, JW.z - 9], look: [JW.x, JW.y - 1, JW.z] }, push: 0, drift: 0.5 })
    // S15 power out: damper close, pull out to the leaning tower in the storm
    .follow(T0(15), (t, u) => {
      const k = ease.inOut(u);
      const a = lerp(0.6, 0.95, k), r = lerp(34, 230, k), h = lerp(STILT + SH + 14, 230, k);
      return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, lerp(STILT + SH, 170, k), 0] };
    })
    // S16 night shift: close on sparks, pull out along the east face
    .add({ t0: T0(16), from: { pos: [gpc.x + 16, gpc.y + 6, gpc.z + 14], look: [gpc.x - 3, gpc.y, gpc.z] }, to: { pos: [W2 + 120, 150, 95], look: [W2, 115, 0] }, push: 0, drift: 0.15 })
    // S17 Gus on the cradle
    .add({ t0: T0(17), from: { pos: [gpc.x + 9, gpc.y + 3.5, gpc.z + 7], look: [gpc.x, gpc.y + 1.2, gpc.z - 0.8] }, to: { pos: [gpc.x + 5.5, gpc.y + 2.2, gpc.z + 3], look: [gpc.x, gpc.y + 1.2, gpc.z - 0.8] }, push: 0, drift: 0.3 })
    // S18 hurricane on the map, camera follows the storm/NYC midpoint
    .follow(T0(18), (t, u) => {
      const [sx, sz] = stormPath(clamp(u)); const cx = MX + sx * 0.5, cz = MZ + sz * 0.5;
      return { pos: [cx - 40 + 60 * u, 300 - 40 * u, cz + 170], look: [cx, 0, cz - 10] };
    })
    // S19-S20 golden reveal, then sweep in to Gus on the crown
    .follow(T0(19), (t, u) => {
      const k1 = ease.inOut(clamp((t - T0(19)) / (T0(20) - T0(19)))), k2 = ease.inOut(clamp((t - T0(20)) / (T1(20) + 0.8 - T0(20))));
      const a = lerp(-2.3, -1.35, k1) + k2 * 0.9, r = lerp(lerp(235, 175, k1), 24, k2), h = lerp(lerp(25, 120, k1), top + 3, k2);
      const ly = lerp(lerp(125, 185, k1), top - 12, k2);
      return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, ly, 0] };
    });
  // drop filler towers that would block a shot: sample the camera every 0.05 s and cast a ray toward the subject
  {
    const ray = new THREE.Ray(), fwd = new THREE.Vector3(), hit = new THREE.Vector3(), boxes = [];
    const all = [...cityA.map(o => ({ o, L: cityA })), ...cityB.map(o => ({ o, L: cityB }))];
    all.forEach(e => { const [x, y, z] = e.o.p, [w, h, d] = e.o.s; e.b = new THREE.Box3(V3(x - w / 2 - 3, 0, z - d / 2 - 3), V3(x + w / 2 + 3, h + 3, z + d / 2 + 3)); });
    const kill = new Set();
    for (let t = 0; t < timing.duration; t += 0.05) {
      if (inS(t, 18, 19) || t < T0(1) || (inS(t, 13) && t < T0(13) + D(13) * 0.3)) continue;
      dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
      const cp = camera.position, len = Math.min(480, cp.distanceTo(V3(0, cp.y, 0)) + 40);
      for (const [ox, oy] of [[0, 0], [0.25, 0.15], [-0.25, 0.15], [0.25, -0.2], [-0.25, -0.2]]) {
        const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        ray.set(cp, fwd.clone().addScaledVector(r, ox).addScaledVector(u, oy).normalize());
        all.forEach((e, i) => { if (kill.has(i)) return; if (e.b.containsPoint(cp)) { kill.add(i); return; } const q = ray.intersectBox(e.b, hit); if (q && q.distanceTo(cp) < len) kill.add(i); });
      }
      if (t >= T0(19) || (t >= T0(1) && t < T0(8))) for (const ty of [8, 30]) {      // keep the stilts visible in wide shots
        const tgt = V3(0, ty, 0), l2 = cp.distanceTo(tgt); ray.set(cp, tgt.clone().sub(cp).normalize());
        all.forEach((e, i) => { if (kill.has(i)) return; const q = ray.intersectBox(e.b, hit); if (q && q.distanceTo(cp) < l2 - 30) kill.add(i); });
      }
    }
    const keepA = [], keepB = [];
    all.forEach((e, i) => { if (!kill.has(i)) (e.L === cityA ? keepA : keepB).push(e.o); });
    const keptG = cityG.filter(g => [...keepA, ...keepB].some(o => Math.abs(o.p[0] - g.p[0]) < 0.01 && Math.abs(o.p[2] - g.p[2]) < 0.01));
    instBoxes(scene, kit.mat(0xc9c6bf), keepA); instBoxes(scene, kit.mat(0xb7bcc3), keepB); instBoxes(scene, cityGMat, keptG, false);
    console.error(`citicorp: culled ${kill.size} of ${all.length} filler towers`);
  }
  dir.punch([T0(2), T0(4), T0(8), at(/^four/i, T0(5), null), at(/^72/, T0(6), null), at(/^400/, T0(12), null), at(/1978/, T0(13), null), at(/160/, T0(14), null),
    at(/^16/, T0(15), null), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // keep every overlay out of the caption band (42-58% of frame height) after the camera moves
  const BAND = 0.19, _up = new THREE.Vector3(), _f = new THREE.Vector3(), _wp = new THREE.Vector3(), _s = new THREE.Vector3();
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const baseApply = dir.apply.bind(dir);
  dir.apply = t => {
    const i = baseApply(t);
    camera.updateMatrixWorld(); _up.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    for (const o of overlays) {
      if (!shown(o)) continue;
      o.updateMatrixWorld(); _wp.setFromMatrixPosition(o.matrixWorld);
      const d = _wp.clone().sub(camera.position).dot(_f); if (d <= camera.near) continue;
      const half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      _s.setFromMatrixScale(o.matrixWorld);
      const yc = _wp.clone().sub(camera.position).dot(_up) / half, h = _s.y / half;
      const bot = yc - o.center.y * h, tp = yc + (1 - o.center.y) * h;
      if (!(tp > -BAND && bot < BAND)) continue;
      const upS = BAND - bot, dnS = -BAND - tp;
      const s = (tp + upS <= 0.9 && (Math.abs(upS) <= Math.abs(dnS) || bot + dnS < -0.9)) ? upS : dnS;
      const wpNew = _wp.clone().addScaledVector(_up, s * half);
      o.userData.bandBase = o.position.clone();
      if (o.parent) o.position.copy(o.parent.worldToLocal(wpNew)); else o.position.copy(wpNew);
      o.updateMatrixWorld();
    }
    return i;
  };

  // labels and bubbles draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 2.3, T0(5) + 0.9, T0(6) + 1.6, T0(7) + 1.4, at(/^400/, T0(12), T0(12) + 1.4), at(/160/, T0(14), T0(14) + 1.5), T0(17) + 1.3, T0(17) + 3.2, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.9, type: 'thud' }, { t: T0(3) + 1.0, type: 'thud' }, { t: T0(5) + D(5) * 0.7, type: 'thud' }, { t: T0(9) + 1.6, type: 'ding' }, { t: T0(15) + 1.1, type: 'thud' }, { t: T0(18) + D(18) * 0.6, type: 'ding' });

  console.error(`citicorp: ${braces.length} braces, ${joints.length} joints, ${cityA.length + cityB.length} city blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

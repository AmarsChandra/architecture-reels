// Wembley Stadium — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { BOWL, bowlPt, seatY, roofY, ARCH, archLocal, archWorld, buildArch, withFollow, hud, rodMesh, setRod, bus, jack } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const DEG = Math.PI / 180;

  // ---------------- world: ground, roads, city ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [400, 360], 0xd2cdc2, [0, 0.0, 0]);                          // stadium plaza
  kit.plane(scene, [26, 520], 0xe9e1d0, [0, 0.03, 380]);                        // the walkway to the stadium
  // ring road
  const RR = { a: 178, b: 158 };
  const ringPt = (th, off = 0) => { const c = Math.cos(th), s = Math.sin(th); return V3((RR.a + off) * Math.sign(c) * Math.sqrt(Math.abs(c)), 0, (RR.b + off) * Math.sign(s) * Math.sqrt(Math.abs(s))); };
  for (let i = 0; i < 160; i++) {
    const a = ringPt(i / 160 * Math.PI * 2), b = ringPt((i + 1) / 160 * Math.PI * 2);
    const m = kit.box(scene, [a.distanceTo(b) + 0.6, 0.06, 16], 0x6c6f73, [(a.x + b.x) / 2, 0.02, (a.z + b.z) / 2]);
    m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = false;
  }
  // city around the site (keep the walkway corridor and the site clear)
  const cityG = new THREE.Group(); scene.add(cityG);
  const rC = rng(31);
  for (let x = -720; x < 720; x += 26) for (let z = -720; z < 720; z += 26) {
    const cx = x + 13, cz = z + 13;
    const e = Math.pow(Math.abs(cx) / 245, 4) + Math.pow(Math.abs(cz) / 225, 4);
    if (e < 1 || (Math.abs(cx) < 30 && cz > 0) || rC() > 0.72) continue;
    const h = 8 + Math.pow(rC(), 2.4) * (Math.hypot(cx, cz) > 450 ? 70 : 30);
    kit.box(cityG, [26 * (0.5 + rC() * 0.35), h, 26 * (0.5 + rC() * 0.35)], rC() > 0.5 ? P.building : P.buildingAlt, [cx, 0, cz]);
  }
  // trees + lamp posts along the walkway
  const lamps = [];
  for (let z = 140; z < 620; z += 18) for (const s of [-1, 1]) {
    kit.tree(scene, [s * 17, 0, z + 6], 1.6);
    lamps.push(kit.box(scene, [0.4, 7, 0.4], 0x4a4f55, [s * 13.5, 0, z]));
    kit.box(scene, [1.6, 0.4, 0.6], 0xfff1c9, [s * 13, 7, z]);
  }
  const rT = rng(9);
  for (let i = 0; i < 120; i++) { const a = rT() * Math.PI * 2, p = ringPt(a, 22 + rT() * 10); if (Math.abs(p.x) > 30 || p.z < 0) kit.tree(scene, [p.x, 0, p.z], 1.4 + rT()); }

  // ---------------- the bowl ----------------
  const ROWS = 36, SEG = 120;
  const seatGeo = new THREE.BoxGeometry(1, 1, 1);
  const seats = new THREE.InstancedMesh(seatGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), ROWS * SEG);
  seats.castShadow = true; seats.receiveShadow = true;
  const o3 = new THREE.Object3D(), col = new THREE.Color();
  let n = 0;
  for (let r = 0; r < ROWS; r++) {
    const s0 = r / ROWS, s1 = (r + 1) / ROWS, sm = (s0 + s1) / 2, y = seatY(sm);
    const tierFront = r === 0 || r === 12 || r === 24;
    for (let k = 0; k < SEG; k++) {
      const a0 = k / SEG * Math.PI * 2, a1 = (k + 1) / SEG * Math.PI * 2;
      const A = bowlPt(sm, a0), B = bowlPt(sm, a1), C = bowlPt(s0, (a0 + a1) / 2), Dd = bowlPt(s1, (a0 + a1) / 2);
      o3.position.set((A.x + B.x) / 2, y - 2.2, (A.z + B.z) / 2);
      o3.rotation.set(0, -Math.atan2(B.z - A.z, B.x - A.x), 0);
      o3.scale.set(A.distanceTo(B) + 0.3, 4.4, C.distanceTo(Dd) + 0.25);
      o3.updateMatrix(); seats.setMatrixAt(n, o3.matrix);
      seats.setColorAt(n, col.set(tierFront ? 0xf4f1ea : (r % 2 ? 0xc8333a : 0xb02a33)));
      n++;
    }
  }
  scene.add(seats);
  // outer wall with glass bands
  const wall = new THREE.Group(); scene.add(wall);
  for (let k = 0; k < SEG; k++) {
    const a0 = k / SEG * Math.PI * 2, a1 = (k + 1) / SEG * Math.PI * 2;
    const A = bowlPt(1.02, a0), B = bowlPt(1.02, a1), len = A.distanceTo(B) + 0.4, ry = -Math.atan2(B.z - A.z, B.x - A.x);
    const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
    const w1 = kit.box(wall, [len, BOWL.roofOutH - 1, 2], 0xe6e8ea, [mx, 0, mz]); w1.rotation.y = ry;
    for (const y of [10, 24, 38]) { const g = kit.box(wall, [len + 0.1, 5, 2.2], 0x7fa3bf, [mx, y, mz], { roughness: 0.3 }); g.rotation.y = ry; }
    if (k % 2 === 0) { const f = kit.box(wall, [0.8, BOWL.roofOutH - 1, 2.6], 0xbfc4c9, [A.x, 0, A.z]); f.rotation.y = ry; }
  }
  // pitch with mowing stripes
  const pitchMat = kit.mat(0x6fbf55, { unique: true });
  const pitchMat2 = kit.mat(0x5fae4a, { unique: true });
  kit.box(scene, [124, 0.3, 84], 0x6aa84f, [0, 0, 0]);
  for (let i = 0; i < 14; i++) kit.box(scene, [105 / 14, 0.1, 68], 0, [-52.5 + (i + 0.5) * 105 / 14, 0.3, 0], { material: i % 2 ? pitchMat : pitchMat2 });
  const lineMat = kit.mat(0xffffff);
  [[105, 0.4, 0, -34], [105, 0.4, 0, 34], [0.4, 68, -52.5, 0], [0.4, 68, 52.5, 0], [0.4, 68, 0, 0]].forEach(([w, d, x, z]) => kit.box(scene, [w, 0.05, d], 0, [x, 0.4, z], { material: lineMat }));
  // grass tufts (droop in the shade, perk up in the sun)
  const TUFTS = 700, tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 1, 4), kit.mat(0x5fb04a, { unique: true }), TUFTS);
  const tuftBase = [], rG = rng(4);
  for (let i = 0; i < TUFTS; i++) tuftBase.push([-30 + rG() * 60, -10 + rG() * 30, 0.6 + rG() * 0.6, rG() * 6]);
  scene.add(tufts);
  const setTufts = (k, t) => {
    tuftBase.forEach(([x, z, h, ph], i) => {
      o3.position.set(x, 0.4 + h * lerp(0.2, 1, k) / 2, z);
      o3.rotation.set(lerp(1.0, 0, k) + Math.sin(t * 2 + ph) * 0.12, ph, 0);
      o3.scale.set(1, h * lerp(0.3, 1, k), 1); o3.updateMatrix(); tufts.setMatrixAt(i, o3.matrix);
    });
    tufts.instanceMatrix.needsUpdate = true;
  };
  // players / people on the pitch (generic)
  const players = [];
  for (let i = 0; i < 16; i++) players.push({ p: kit.person(scene, [0, 0.35, 0], 1.3), x0: -45 + (i * 37) % 90, z0: -28 + (i * 23) % 56, ph: i * 1.7 });

  // ---------------- the roof ----------------
  const roof = new THREE.Group(); scene.add(roof);
  const roofMat = kit.mat(0xf4f3ef, { unique: true });
  const slideMat = kit.mat(0xe9eef2, { unique: true });
  const RSEG = 64;
  const quad = (A, B, C, Dd) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...A.toArray(), ...B.toArray(), ...C.toArray(), ...Dd.toArray()], 3));
    g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals(); return g;
  };
  const SL0 = BOWL.roofIn, SL1 = 0.7, SLOFF = 0.3;      // sliding band (inner part of the south roof) and how far it slides
  const isSouth = a => Math.sin(a) > 0.35;
  const sliders = [], roofPanels = [];
  for (let k = 0; k < RSEG; k++) {
    const a0 = k / RSEG * Math.PI * 2 + 0.006, a1 = (k + 1) / RSEG * Math.PI * 2 - 0.006, am = (a0 + a1) / 2;
    const P4 = (s0, s1, dy = 0) => [bowlPt(s0, a0, roofY(s0) + dy), bowlPt(s0, a1, roofY(s0) + dy), bowlPt(s1, a0, roofY(s1) + dy), bowlPt(s1, a1, roofY(s1) + dy)];
    if (isSouth(am)) {
      const outer = new THREE.Mesh(quad(...P4(SL1, 1.04)), roofMat); outer.material.side = THREE.DoubleSide; outer.castShadow = outer.receiveShadow = true; roof.add(outer); roofPanels.push(outer);
      const m = new THREE.Mesh(quad(...P4(SL0, SL1, 1.6)), slideMat); m.material.side = THREE.DoubleSide; m.castShadow = true; roof.add(m);
      const off = bowlPt(SL0 + SLOFF, am, roofY(SL0 + SLOFF)).sub(bowlPt(SL0, am, roofY(SL0)));
      sliders.push({ m, off, am, k });
      // rails
      const r0 = bowlPt(SL0, am, roofY(SL0) + 0.9), r1 = bowlPt(1.0, am, roofY(1.0) + 0.9);
      const rail = kit.rod(roof, r0.toArray(), r1.toArray(), 0.3, 0x8e959c);
      rail.castShadow = false;
    } else {
      const m = new THREE.Mesh(quad(...P4(SL0, 1.04)), roofMat); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; roof.add(m); roofPanels.push(m);
    }
    // rafter under each seam
    const r0 = bowlPt(SL0, a0, roofY(SL0) - 1.2), r1 = bowlPt(1.02, a0, roofY(1.02) - 1.2);
    kit.rod(roof, r0.toArray(), r1.toArray(), 0.5, 0x9aa1a8);
  }
  slideMat.side = THREE.DoubleSide; roofMat.side = THREE.DoubleSide;
  // inner edge truss ring
  for (let k = 0; k < RSEG; k++) {
    const A = bowlPt(SL0, k / RSEG * Math.PI * 2, roofY(SL0) - 0.5), B = bowlPt(SL0, (k + 1) / RSEG * Math.PI * 2, roofY(SL0) - 0.5);
    kit.rod(roof, A.toArray(), B.toArray(), 0.9, 0xbfc4c9);
  }

  // naive columns
  const COLS = 16, columns = [];
  for (let k = 0; k < COLS; k++) {
    const a = (k + 0.5) / COLS * Math.PI * 2, p = bowlPt(SL0 + 0.02, a);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 1, 10), kit.mat(0x9aa1a8));
    c.castShadow = true; c.position.set(p.x, 0, p.z); c.userData = { a, base: seatY(SL0 + 0.02) - 1, top: roofY(SL0) }; scene.add(c); columns.push(c);
  }
  const setCol = (c, k) => { const h = (c.userData.top - c.userData.base) * Math.max(0.001, k); c.scale.y = h; c.position.y = c.userData.base + h / 2; c.visible = k > 0.002; };

  // ---------------- the arch ----------------
  const arch = buildArch(THREE, kit, scene);
  arch.group.rotation.x = ARCH.lean;
  // support cables: arch -> north roof inner edge, arch -> south roof inner edge
  const cableMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.25 });
  const cablesN = [], cablesS = [];
  for (let i = 0; i < 15; i++) {
    const u = -0.8 + 1.6 * i / 14, A = archWorld(u, ARCH.lean, V3(0, -ARCH.R, 0));
    const thN = Math.atan2(-1, 0), pN = bowlPt(SL0, 0, 0);
    // north edge point under the same x
    const tgtN = innerEdgeAt(A.x, -1), tgtS = innerEdgeAt(A.x, 1);
    cablesN.push(kit.rod(scene, A.toArray(), tgtN.toArray(), 0.35, 0, { material: cableMat }));
    if (i % 2 === 0) cablesS.push(kit.rod(scene, A.toArray(), tgtS.toArray(), 0.3, 0, { material: cableMat }));
  }
  function innerEdgeAt(x, side) {        // point on the roof inner edge with given x, north (-1) or south (+1)
    let best = null, bd = 1e9;
    for (let k = 0; k < 720; k++) { const a = k / 720 * Math.PI * 2; if (Math.sign(Math.sin(a)) !== side) continue; const p = bowlPt(SL0, a, roofY(SL0)); const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  const allCables = [...cablesN, ...cablesS];
  allCables.forEach(c => (c.visible = false));
  const northGlow = kit.mat(0xffd36b, { unique: true, emissive: 0xffb000, emissiveIntensity: 0 });

  // dimension lines (S6)
  const dimMat = kit.mat(0xffd23f, { unique: true, emissive: 0xffc000, emissiveIntensity: 0.6 });
  const dimSpan = kit.rod(scene, [-ARCH.L, 62, 0], [ARCH.L, 62, 0], 1.3, 0, { material: dimMat });
  const top = archWorld(0, ARCH.lean, V3(0, ARCH.R, 0));
  const dimH = kit.rod(scene, [top.x, 0, top.z], [top.x, top.y, top.z], 1.3, 0, { material: dimMat });
  const ticks = [[-ARCH.L, 0, 0], [ARCH.L, 0, 0]].map(p => kit.box(scene, [1.6, 66, 1.6], 0, p, { material: dimMat }));
  [dimSpan, dimH, ...ticks].forEach(o => (o.visible = false));

  // ---------------- construction props ----------------
  const LAY = 64 * DEG;                                   // pose of the arch while it is being built
  // trestles under the lying arch
  const trestles = [];
  for (const u of [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]) {
    const p = archWorld(u, LAY, V3(0, -ARCH.R, 0));
    const tr = new THREE.Group(); tr.position.set(p.x, 0, p.z); scene.add(tr);
    for (const a of [-2, 2]) for (const b of [-2, 2]) kit.box(tr, [0.6, p.y, 0.6], 0xf2b632, [a, 0, b]);
    for (let y = 6; y < p.y; y += 8) kit.box(tr, [4.6, 0.4, 4.6], 0xd99a1e, [0, y, 0]);
    tr.visible = false; trestles.push(tr);
  }
  // welders on a platform near the east end
  const WU = 0.86, wp = archWorld(WU, LAY, V3(0, -ARCH.R, 0));
  const weld = new THREE.Group(); scene.add(weld); weld.visible = false;
  kit.box(weld, [16, 0.6, 8], 0x8e959c, [wp.x, wp.y - 3.2, wp.z]);
  for (const a of [-7, 7]) for (const b of [-3.5, 3.5]) kit.box(weld, [0.5, wp.y - 3.2, 0.5], 0x8e959c, [wp.x + a, 0, wp.z + b]);
  const welders = [];
  for (let i = 0; i < 5; i++) { const p = kit.person(weld, [wp.x - 6 + i * 3, wp.y - 2.6, wp.z + (i % 2 ? 2.4 : -2.4)], 1.2); kit.box(p, [0.5, 0.2, 0.5], 0xff8a00, [0, 1.65, 0]); welders.push(p); }
  const sparkMat = kit.mat(0xffd36b, { unique: true, emissive: 0xffa000, emissiveIntensity: 2.5 });
  const sparks = []; for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), sparkMat); weld.add(s); sparks.push(s); }
  const trucks = []; for (let i = 0; i < 3; i++) trucks.push(bus(kit, scene, [0xf2b632, 0x6cc3a0, 0x4f8fd6][i]));
  const site = kit.crowd(scene, 26, [100, 20, 160, 60], 0, 21); site.forEach(p => kit.box(p, [0.5, 0.2, 0.5], 0xff8a00, [0, 1.65, 0]));
  // strand jacks: pullers to the north, restrainers to the south
  const jacksN = [-100, -50, 0, 50, 100].map(x => jack(kit, scene, [x, -192]));
  const jacksS = [-60, 0, 60].map(x => jack(kit, scene, [x === 0 ? -110 : x * 1.6, 196]));
  const jackCableMat = kit.mat(0x2d3a46, { unique: true });
  const jackCables = [...[-0.6, -0.3, 0, 0.3, 0.6].map((u, i) => ({ u, j: jacksN[i], m: rodMesh(scene, jackCableMat, 0.35) })), ...[-0.4, 0, 0.4].map((u, i) => ({ u, j: jacksS[i], m: rodMesh(scene, jackCableMat, 0.3) }))];
  const jackAll = [...jacksN, ...jacksS];
  jackAll.forEach(j => (j.visible = false)); jackCables.forEach(c => (c.m.visible = false));
  const vGuide = kit.rod(scene, [0, 0, 0], [0, ARCH.H + 6, 0], 0.6, 0xffffff, { unique: true, transparent: true, opacity: 0.7 });
  vGuide.visible = false;

  // crane holding a lone arch section in the sky (S9)
  const SEC = new THREE.Group(); scene.add(SEC); SEC.visible = false;
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(ARCH.R, 0.32, 6, 18), kit.mat(0xf1f1ee)); r.rotation.y = Math.PI / 2; r.position.x = -10 + i * 4; SEC.add(r); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; kit.rod(SEC, [-10, Math.cos(a) * ARCH.R, Math.sin(a) * ARCH.R], [10, Math.cos(a + 0.8) * ARCH.R, Math.sin(a + 0.8) * ARCH.R], 0.28, 0xf1f1ee); }
  const SECP = V3(-40, 110, -40);
  const skyCrane = kit.crane(scene, [-40 + 46, -40], 128, 56); skyCrane.group.visible = false;
  const dangler = kit.person(scene, [0, 0, 0], 1.3); kit.box(dangler, [0.5, 0.2, 0.5], 0xff8a00, [0, 1.65, 0]); dangler.visible = false;
  const rope = rodMesh(scene, kit.mat(0x3a3f47), 0.07); rope.visible = false;
  const nope = kit.bubble(scene, 'Nope!', [0, 0, 0], 3.2); nope.visible = false;

  // shade overlay for the grass beat
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(124, 84), new THREE.MeshBasicMaterial({ color: 0x0d1420, transparent: true, opacity: 0, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.set(0, 0.55, 0); scene.add(shade);
  const mower = kit.person(scene, [0, 0.35, 0], 1.3); const mowBox = kit.box(scene, [1.4, 0.8, 1.0], 0xe86a5c, [0, 0.35, 0]);

  // crowds and traffic
  const crowd = [];
  const rCr = rng(17);
  for (let i = 0; i < 260; i++) crowd.push({ p: kit.person(scene, [0, 0, 0]), x: -11 + rCr() * 22, z0: rCr() * 330, v: 1.6 + rCr() * 0.8, ph: rCr() * 6 });
  const plazaCrowd = kit.crowd(scene, 160, [-120, 118, 120, 150], 0, 23);
  const traffic = [];
  for (let i = 0; i < 26; i++) {
    const isBus = i % 5 === 0, g = isBus ? bus(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]);
    traffic.push({ g, a0: i / 26 * Math.PI * 2, v: (i % 2 ? 1 : -1) * (0.028 + (i % 3) * 0.004), off: i % 2 ? 4 : -4 });
  }

  // old twin towers (S19)
  const towers = new THREE.Group(); scene.add(towers); towers.visible = false;
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 26, 0, 190); towers.add(g);
    kit.box(g, [12, 30, 12], 0xf4f1ea, [0, 0, 0]);
    for (let y = 4; y < 28; y += 6) kit.box(g, [12.4, 2, 12.4], 0xdcd6ca, [0, y, 0]);
    const d = new THREE.Mesh(new THREE.SphereGeometry(6.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf4f1ea)); d.position.y = 30; d.castShadow = true; g.add(d);
    kit.box(g, [0.4, 10, 0.4], 0x8e959c, [0, 36, 0]);
  }
  const dust = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4, 0), kit.mat(0xe6dcc8, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); dust.push({ m, x: (i % 2 ? 1 : -1) * 26 + (rCr() - 0.5) * 18, z: 190 + (rCr() - 0.5) * 18, ph: rCr() }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 2.0); zzz.visible = false;
  const huh = kit.bubble(scene, 'Huh?!', [0, 0, 0], 2.2); huh.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const cantSee = kit.bubble(scene, "Can't see!", [0, 0, 0], 2.0); cantSee.visible = false;

  // ---------------- overlays (HUD, kept out of the caption band) ----------------
  const mk = (txt, h, o) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const L90 = mk('90,000 SEATS', 3.0), L315 = mk('315 m LONG', 2.8), L133 = mk('133 m TALL', 2.8), L41 = mk('41 STEEL RINGS', 2.8),
    LN = mk('NORTH ROOF: ALL', 2.4), LS = mk('SOUTH ROOF: ~60%', 2.4), LJ = mk('STRAND JACKS', 2.8), L22 = mk('22° LEAN', 3.0, { color: '#ffd23f' }),
    LAC = mk('4 OF 11 ACRES SLIDE', 2.4), LSH = mk('SHADE = SAD GRASS', 2.4), LOLD = mk('THE OLD TWIN TOWERS', 2.4),
    title = mk('WEMBLEY STADIUM', 2.9), sub = mk('London · 2007', 1.8), LNO = mk('NO COLUMNS', 3.0, { color: '#ffd23f' });

  // red "blocked view" wedge on the seats behind a column (S3)
  const CK = 4;                                         // column used for the seat-view beat (south-east side)
  const cA = columns[CK].userData.a;
  const wedgeGeo = new THREE.BufferGeometry(); {
    const pts = [], idx = []; const steps = 8;
    for (let i = 0; i <= steps; i++) { const s = SL0 + 0.03 + (0.98 - SL0 - 0.03) * i / steps, w = 0.004 + 0.07 * i / steps;
      for (const d of [-w, w]) { const p = bowlPt(s, cA + d, seatY(s) + 0.4); pts.push(p.x, p.y, p.z); } }
    for (let i = 0; i < steps; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    wedgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); wedgeGeo.setIndex(idx); wedgeGeo.computeVertexNormals();
  }
  const wedge = new THREE.Mesh(wedgeGeo, new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(wedge);
  const fans = []; for (let i = 0; i < 14; i++) { const s = SL0 + 0.08 + (i % 7) * 0.05, d = (Math.floor(i / 7) - 0.5) * 0.035 + (i % 3 - 1) * 0.008; const p = bowlPt(s, cA + d, seatY(s)); fans.push(kit.person(scene, [p.x, p.y, p.z], 1.1)); }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showHud = (s, t, a, b, nx, ny, d = 30) => { s.visible = t >= a && t < b; if (s.visible) { hud(s, camera, nx, ny, d); pop(s, t, a); } };
  const sliderK = t => {                                  // 0 closed, 1 slid back
    if (t < T0(17)) return 0;
    return 1;
  };
  const panelK = (sl, t) => { const t0 = T0(17) + 0.2 + (Math.abs(sl.am - Math.PI / 2) * 0.9); return prog(t, t0, 1.6, ease.inOut); };
  const GUS_SL = sliders.reduce((b, s) => (Math.abs(s.am - Math.PI * 0.62) < Math.abs(b.am - Math.PI * 0.62) ? s : b), sliders[0]);
  const gusPanelPos = k => bowlPt((SL0 + SL1) / 2, GUS_SL.am, roofY((SL0 + SL1) / 2) + 1.7).addScaledVector(GUS_SL.off, k);
  const archPose = t => {                                 // pivot angle of the arch over time
    if (t < T0(9) || t >= T0(15)) return ARCH.lean;
    if (t < T0(12)) return LAY;
    if (t < T0(13)) { const u = clamp((t - T0(12) - 0.3) / (D(12) - 0.2)), st = 4, f = u * st, i = Math.floor(f), fr = f - i; const k = Math.min(1, (i + ease.inOut(clamp(fr * 1.6))) / st); return lerp(LAY, 18 * DEG, k); }
    if (t < T0(14)) return lerp(18 * DEG, 0, prog(t, T0(13), D(13) + 0.1, ease.inOut));
    return lerp(0, ARCH.lean, prog(t, T0(14) + 0.3, D(14) * 0.6, ease.inOut)) + Math.sin(clamp((t - T0(14) - 0.3 - D(14) * 0.6) * 2.2) * Math.PI) * -1.2 * DEG;
  };

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const construction = t >= T0(9) && t < T0(15);

    // traffic + crowds
    traffic.forEach(c => { const a = c.a0 + c.v * t, p = ringPt(a, c.off), q = ringPt(a + 0.01 * Math.sign(c.v), c.off); c.g.position.copy(p); c.g.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); });
    crowd.forEach(c => { const z = 150 + ((c.z0 - c.v * t * 6) % 330 + 330) % 330; c.p.position.set(c.x + Math.sin(t * 1.3 + c.ph) * 0.4, Math.abs(Math.sin(t * 8 + c.ph)) * 0.12, z); });
    plazaCrowd.forEach((p, i) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -120 + ((x0 + 120 + t * (1.5 + (i % 5) * 0.4) * (i % 2 ? 1 : -1)) % 240 + 240) % 240; });
    players.forEach(pl => { pl.p.position.set(pl.x0 + Math.sin(t * 0.7 + pl.ph) * 8, 0.35 + Math.abs(Math.sin(t * 9 + pl.ph)) * 0.15, pl.z0 + Math.cos(t * 0.6 + pl.ph) * 6); pl.p.visible = !construction; });

    // columns: rise (S1), drop (S4)
    const colUp = prog(t, T0(1) + 0.1, 1.2, ease.out), colDown = prog(t, T0(4) + 0.05, 0.6, ease.in);
    columns.forEach((c, i) => setCol(c, t < T0(1) ? 0 : clamp(prog(t, T0(1) + 0.1 + i * 0.03, 1.0, ease.out) - colDown)));
    // roof: drops on (S1), hidden during construction
    roof.visible = t >= T0(1) + 0.9 && !construction;
    roof.position.y = t < T0(4) ? lerp(70, 0, prog(t, T0(1) + 0.9, 1.0, ease.out)) : (t < T0(5) ? -2.5 * Math.sin(prog(t, T0(4) + 0.3, 0.5) * Math.PI) : 0);
    // the arch: grows (S5), stays; poses during construction
    const g = t < T0(5) ? 0 : prog(t, T0(5) + 0.2, 2.2, ease.inOut);
    arch.grow(construction ? 1 : g);
    arch.group.rotation.x = archPose(t);
    // ring flash (S7)
    arch.rings.forEach((m, i) => { const tt = T0(7) + 0.3 + (i / 40) * (D(7) - 0.6); m.material.emissiveIntensity = t >= T0(7) && t < T0(8) ? 1.4 * Math.max(0, 1 - Math.abs(t - tt) / 0.35) + 0.15 * (t > tt) : 0; });
    // cables (S8 on)
    const cg = prog(t, T0(8) + 0.2, 1.4, ease.out);
    cablesN.forEach((c, i) => kit.growRod(c, construction || t < T0(8) ? 0 : clamp(cg * 1.3 - i * 0.02)));
    cablesS.forEach((c, i) => kit.growRod(c, construction || t < T0(8) ? 0 : clamp(prog(t, T0(8) + 1.6, 1.4, ease.out) * 1.3 - i * 0.03)));
    cableMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? 0.3 + 0.9 * Math.abs(Math.sin((t - T0(8)) * 4)) : 0.25;
    roofPanels.forEach(m => { const north = m.geometry.attributes.position.getZ(0) < 0; m.material = roofMat; if (t >= T0(8) && t < T0(9)) { if (north && t > T0(8) + 0.9) m.material = northGlow; } });
    northGlow.emissiveIntensity = 0.35 + 0.25 * Math.sin(t * 6);
    // dimension lines (S6)
    const dOn = t >= T0(6) && t < T0(7);
    dimSpan.visible = ticks[0].visible = ticks[1].visible = dOn; if (dOn) kit.growRod(dimSpan, prog(t, T0(6) + 0.3, 1.0, ease.out));
    dimH.visible = dOn && t > at(/133/, T0(6)) - 0.3; if (dimH.visible) kit.growRod(dimH, prog(t, at(/133/, T0(6)) - 0.3, 0.9, ease.out));

    // seat-view beat (S3)
    wedge.material.opacity = t >= T0(3) && t < T0(4) ? 0.45 * prog(t, T0(3) + 0.4, 0.6) : 0;
    fans.forEach((p, i) => { p.visible = t >= T0(2) && t < T0(4) + 0.5; const y0 = p.userData.y0 ?? (p.userData.y0 = p.position.y); p.position.y = y0 + Math.abs(Math.sin(t * 5 + i)) * 0.25; });
    { const p = bowlPt(SL0 + 0.18, cA - 0.012, seatY(SL0 + 0.18) + 3.2); cantSee.position.copy(p); }
    cantSee.visible = t >= T0(3) + 1.0 && t < T0(4); if (cantSee.visible) pop(cantSee, t, T0(3) + 1.0);

    // construction (S9-S14)
    SEC.visible = skyCrane.group.visible = dangler.visible = rope.visible = t >= T0(9) && t < T0(10);
    if (SEC.visible) {
      const sw = Math.sin(t * 1.6) * 0.06; SEC.position.copy(SECP).add(V3(0, Math.sin(t * 1.1) * 0.6, 0)); SEC.rotation.set(0, 0.3 + sw, sw * 0.5);
      skyCrane.aim(SEC.position.x, SEC.position.y + ARCH.R + 0.3, SEC.position.z);
      const hang = SEC.position.clone().add(V3(4, -ARCH.R, 0)), dp = hang.clone().add(V3(Math.sin(t * 2.2) * 2.2, -9, Math.cos(t * 1.7) * 1.4));
      setRod(rope, hang, dp.clone().add(V3(0, 1.7, 0))); dangler.position.copy(dp); dangler.rotation.z = Math.sin(t * 2.2) * 0.25;
      nope.position.copy(dp).add(V3(1.2, 3.4, 0));
    }
    nope.visible = t >= T0(9) + 1.4 && t < T0(10); if (nope.visible) pop(nope, t, T0(9) + 1.4);
    trestles.forEach(tr => (tr.visible = t >= T0(10) && t < T0(12) + 0.4));
    weld.visible = t >= T0(10) && t < T0(12);
    if (weld.visible) sparks.forEach((s, i) => { const ph = ((t * 3 + i * 0.137) % 1); const wx = wp.x - 6 + (i % 5) * 3; s.position.set(wx + Math.sin(i * 7.1) * ph * 2.5, wp.y - 1.8 + ph * 2.2 - ph * ph * 4, wp.z + (i % 2 ? 1.4 : -1.4) + Math.cos(i * 3.3) * ph * 2); s.visible = ph < 0.8; });
    welders.forEach((p, i) => (p.rotation.y = Math.sin(t * 3 + i) * 0.4));
    trucks.forEach((b, i) => { b.visible = t >= T0(10) && t < T0(12); b.position.set(lerp(60, 190, ((t * 0.08 + i * 0.33) % 1)), 0, 70 + i * 9); });
    site.forEach((p, i) => { p.visible = t >= T0(10) && t < T0(15); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.9 + i) * 3; });
    const jOn = t >= T0(12) && t < T0(15);
    jackAll.forEach(j => (j.visible = jOn));
    jackCables.forEach(c => { c.m.visible = jOn; if (jOn) setRod(c.m, archWorld(c.u, arch.group.rotation.x, V3(0, ARCH.R, 0)), V3(c.j.position.x, 8.5, c.j.position.z)); });
    vGuide.visible = t >= T0(13) && t < T0(15);

    // grass, shade and sliding roof (S15-S18)
    const shadeK = t < T0(15) ? 0 : (t < T0(17) ? prog(t, T0(15) + 0.2, 1.0) : 1 - prog(t, T0(17) + 1.4, 1.8));
    shade.material.opacity = 0.42 * shadeK;
    const sad = shadeK;
    pitchMat.color.setHex(0x6fbf55).lerp(new THREE.Color(0xb3a65a), sad); pitchMat2.color.setHex(0x5fae4a).lerp(new THREE.Color(0xa0934e), sad);
    tufts.visible = t >= T0(15) && t < T0(18);
    if (tufts.visible) setTufts(1 - sad, t);
    sliders.forEach(sl => { const k = t < T0(17) ? 0 : panelK(sl, t); sl.m.position.copy(sl.off).multiplyScalar(k); });
    mower.visible = mowBox.visible = t >= T0(15) && t < T0(18);
    { const x = -28 + ((t * 2.2) % 56); mower.position.set(x, 0.35, 6); mowBox.position.set(x + 1.6, 0.35, 6); }

    // twin towers sink (S19)
    towers.visible = t >= T0(19) && t < T0(20);
    const sink = prog(t, T0(19) + 1.2, 2.2, ease.in);
    towers.children.forEach((tw, i) => { tw.position.y = -46 * sink; tw.rotation.z = (i ? 1 : -1) * 0.05 * sink; });
    dust.forEach((d, i) => { d.m.visible = towers.visible && t > T0(19) + 1.3; if (d.m.visible) { const k = clamp((t - T0(19) - 1.3 - d.ph * 0.6) / 2.6); d.m.position.set(d.x + (d.x > 0 ? 1 : -1) * k * 8, 2 + k * 14 + d.ph * 6, d.z + Math.sin(i) * k * 8); d.m.scale.setScalar(0.5 + k * 2.2); d.m.material.opacity = 0.85 * (1 - k); } });

    // Gus
    let gOn = false;
    const c4 = columns[2], c4top = V3(c4.position.x, roofY(SL0) + 0.3, c4.position.z);
    if (t >= T0(2) - 0.3 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.3, 0.9, ease.out);
      gus.position.set(c4top.x + lerp(-22, 0, k), c4top.y + lerp(16, 0, k), c4top.z + lerp(14, 0, k)); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(18) && t < T0(19)) {
      gOn = true; const kk = prog(t, T0(18) + 1.0, D(18) - 1.6, ease.inOut);
      gus.position.copy(gusPanelPos(kk)); gus.rotation.set(0, -1.2 + (t > T0(18) + D(18) - 0.6 ? Math.sin(t * 14) * 0.25 : 0), t > T0(18) + D(18) - 0.6 ? 0 : 0.5); gus.userData.flap(t, false);
      if (t > T0(18) + D(18) - 0.6) gus.position.y += Math.abs(Math.sin(t * 12)) * 0.4;
    } else if (t >= T0(21) - 0.2) {
      gOn = true; const p = archWorld(0, ARCH.lean, V3(0, ARCH.R + 0.25, 0)); const k = prog(t, T0(21) - 0.2, 1.3, ease.out);
      gus.position.set(p.x + lerp(-30, 0, k), p.y + lerp(22, 0, k), p.z + lerp(30, 0, k)); gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    // slider under Gus during S18 moves with him (keeps the gag in sync)
    if (t >= T0(18) && t < T0(19)) GUS_SL.m.position.copy(GUS_SL.off).multiplyScalar(prog(t, T0(18) + 1.0, D(18) - 1.6, ease.inOut));
    if (t >= T0(18) && t < T0(19)) sliders.forEach(sl => { if (sl !== GUS_SL) sl.m.position.copy(sl.off).multiplyScalar(prog(t, T0(18) + 1.0, D(18) - 1.6, ease.inOut)); });
    zzz.visible = t >= T0(18) + 0.4 && t < T0(18) + D(18) - 0.7; zzz.position.copy(gus.position).add(V3(0.5, 2.8, 0)); if (zzz.visible) pop(zzz, t, T0(18) + 0.4);
    huh.visible = t >= T0(18) + D(18) - 0.6 && t < T0(19); huh.position.copy(gus.position).add(V3(0.5, 2.8, 0)); if (huh.visible) pop(huh, t, T0(18) + D(18) - 0.6);
    next.visible = t >= T0(21) + 1.0; next.position.copy(gus.position).add(V3(0.4, 2.9, 0)); if (next.visible) pop(next, t, T0(21) + 1.0);

    // HUD labels (top band ny >= 0.6 or bottom band ny <= -0.6; captions live in the middle)
    showHud(L90, t, at(/90/) ?? 0.6, T0(1), 0, 0.74);
    showHud(LNO, t, T0(4) + 0.15, T0(5) + 1.5, 0, 0.74);
    showHud(L315, t, at(/315/, T0(6)) ?? T0(6) + 1, T0(7), 0, -0.74);
    showHud(L133, t, at(/133/, T0(6)) ?? T0(6) + 3, T0(7), 0, 0.74);
    showHud(L41, t, at(/41/, T0(7)) ?? T0(7) + 1, T0(8), 0, 0.74);
    showHud(LN, t, T0(8) + 0.9, T0(9), 0, 0.76);
    showHud(LS, t, at(/60/, T0(8)) ?? T0(8) + 2.6, T0(9), 0, -0.74);
    showHud(LJ, t, T0(12) + 0.3, T0(13), 0, 0.74);
    showHud(L22, t, at(/22/, T0(14)) ?? T0(14) + 2, T0(15), 0, 0.74);
    showHud(LSH, t, T0(15) + 1.2, T0(16), 0, 0.74);
    showHud(LAC, t, at(/11/, T0(17)) ?? T0(17) + 1, T0(18), 0, 0.76);
    showHud(LOLD, t, T0(19) + 0.6, T0(19) + 3.0, 0, 0.74);
    showHud(title, t, T0(20) + 0.5, 1e9, 0, 0.78);
    showHud(sub, t, T0(20) + 1.0, 1e9, 0, 0.44);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const gTop = (() => { const c = columns[2]; return V3(c.position.x, roofY(SL0), c.position.z); })();
  const colP = bowlPt(SL0 + 0.02, cA), seatCam = s => bowlPt(s, cA, seatY(s) + 1.6);
  const crown = archWorld(0, ARCH.lean, V3(0, ARCH.R, 0));
  const gusEnd = archWorld(0, ARCH.lean, V3(0, ARCH.R + 0.25, 0));
  const wLook = archWorld(0.55, LAY);
  dir
    // S0 hook: low through the crowd on the walkway towards the bowl
    .add({ t0: 0, from: { pos: [7, 3.2, 360], look: [-2, 6, 250] }, to: { pos: [-5, 9, 215], look: [0, 28, 0] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S1 columns rise, roof drops on
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 255, radius2: 190, height: 115, height2: 80, a0: 1.05, a1: 0.15, lookY: 25 }, push: 0 })
    // S2 Gus lands on the roof above a column
    .add({ t0: T0(2) - 0.3, from: { pos: [gTop.x - 26, gTop.y + 12, gTop.z + 22], look: [gTop.x, gTop.y + 1, gTop.z] }, to: { pos: [gTop.x - 12, gTop.y + 5, gTop.z + 12], look: [gTop.x, gTop.y + 1.5, gTop.z] }, push: 0, drift: 0.4 })
    // S3 seat view behind a column
    .follow(T0(3), (t, u) => { const p = seatCam(lerp(0.66, 0.58, u)); const side = V3(-Math.sin(cA), 0, Math.cos(cA)).multiplyScalar(lerp(-5, 5, u)); return { pos: p.clone().add(side).toArray(), look: [0, 4, 0] }; })
    // S4-S5 columns drop, the arch sweeps up
    .add({ t0: T0(4), from: { pos: [175, 85, 200], look: [0, 30, -15] }, to: { pos: [45, 78, 120], look: [-10, 85, -40] }, ease: ease.linear, push: 0, drift: 0.45 })
    // S6 dimensions: high from the south
    .add({ t0: T0(6), from: { pos: [-130, 225, 380], look: [0, 50, -20] }, to: { pos: [110, 190, 330], look: [0, 60, -20] }, push: 0, drift: 0 })
    // S7 fly along the tube
    .follow(T0(7), (t, u) => { const uu = lerp(-0.92, 0.25, u); const p = archWorld(uu, ARCH.lean, V3(0, 9, 13)); const l = archWorld(uu + 0.12, ARCH.lean); return { pos: p.toArray(), look: l.toArray() }; })
    // S8 cables: high orbit
    .add({ t0: T0(8), orbit: { center: [0, 0, -10], radius: 310, radius2: 270, height: 190, height2: 165, a0: 0.25, a1: 0.85, lookY: 50 }, push: 0 })
    // S9 the lone section in the sky
    .add({ t0: T0(9), orbit: { center: SECP.toArray(), radius: 30, radius2: 22, height: 2, height2: -3, a0: 0.9, a1: 0.1, lookY: -5 }, push: 0 })
    // S10-S11 the arch lying low; end close on the welders
    .add({ t0: T0(10), from: { pos: [wp.x + 70, 30, wp.z + 95], look: [wLook.x, wLook.y, wLook.z] }, to: { pos: [wp.x + 13, wp.y + 2, wp.z + 16], look: [wp.x - 4, wp.y - 1, wp.z] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S12 jacks haul it up (from the north-west, near the jacks)
    .add({ t0: T0(12), from: { pos: [-150, 14, -160], look: [-40, 6, -192] }, to: { pos: [-165, 34, -178], look: [-10, 32, -50] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S13-S14 side profile: past vertical, then the lean
    .add({ t0: T0(13), from: { pos: [255, 115, 70], look: [0, 60, -15] }, to: { pos: [270, 125, -5], look: [0, 60, -25] }, push: 0, drift: 0 })
    // S15 low over the shaded grass
    .add({ t0: T0(15), from: { pos: [-34, 2.4, 22], look: [0, 0.5, 4] }, to: { pos: [8, 3.2, 26], look: [30, 0.5, 2] }, push: 0, drift: 0.1 })
    // S16-S17 the sliding roof panels, then the sun on the pitch
    .add({ t0: T0(16), from: { pos: [55, 78, 130], look: [5, 52, 55] }, to: { pos: [-25, 110, 165], look: [0, 5, 0] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S18 Gus naps on a sliding panel
    .follow(T0(18), (t, u) => { const kk = prog(t, T0(18) + 1.0, D(18) - 1.6, ease.inOut), p = gusPanelPos(kk); const a = lerp(0.2, -2.2, u), r = lerp(12, 8, u); return { pos: [p.x + Math.cos(a) * r, p.y + 3.0, p.z + Math.sin(a) * r], look: [p.x, p.y + 0.6, p.z] }; })
    // S19 the old towers sink, the arch stands behind
    .add({ t0: T0(19), from: { pos: [45, 5, 300], look: [0, 40, 150] }, to: { pos: [-30, 16, 240], look: [0, 55, 120] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S20-S21 golden reveal, ending on Gus at the crown
    .follow(T0(20), (t, u) => {
      const k = prog(t, T0(20), D(20) + 0.9, ease.inOut), a = 0.95 + 0.12 * (t - T0(20));
      const end = gusEnd.clone().add(V3(Math.sin(-a) * 19.5, 2, Math.cos(-a) * 19.5)), endL = gusEnd.clone().add(V3(0, 6.3, 0));
      const p = V3(-330, 70, 330).lerp(end, k), l = V3(0, 60, -20).lerp(endL, k);
      return { pos: p.toArray(), look: l.toArray() };
    });

  // close-shot sight-line checks (warn only; fixed by hand if one fires)
  scene.updateMatrixWorld(true);
  const occ = []; [roof, arch.group].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const checks = [['gus-column', [gTop.x - 12, gTop.y + 5, gTop.z + 12], [gTop.x, gTop.y + 1.5, gTop.z]], ['finale', [gusEnd.x - 11, gusEnd.y + 2, gusEnd.z + 16], [gusEnd.x, gusEnd.y + 1.5, gusEnd.z]]];
  checks.forEach(([nm, a, b]) => { if (!kit.isClear(occ.filter(m => m.visible), a, b, 3)) console.error('wembley: blocked view for', nm); });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(4), T0(10), T0(13), T0(16), at(/90/), at(/315/, T0(6)), at(/133/, T0(6)), at(/41/, T0(7)), at(/60/, T0(8)), at(/22/, T0(14)), at(/11/, T0(17)), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/90/), T0(4) + 0.15, at(/315/, T0(6)), at(/133/, T0(6)), at(/41/, T0(7)), at(/60/, T0(8)), T0(12) + 0.3, at(/22/, T0(14)), at(/11/, T0(17)), T0(20) + 0.5, T0(21) + 1.0, T0(9) + 1.4, T0(3) + 1.0].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.9, type: 'thud' }, { t: T0(14) + 0.3 + D(14) * 0.6, type: 'thud' }, { t: T0(13) + D(13), type: 'ding' }, { t: T0(19) + 1.4, type: 'thud' }, { t: T0(18) + D(18) - 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`wembley: ${sliders.length} sliding panels, ${allCables.length} cables`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

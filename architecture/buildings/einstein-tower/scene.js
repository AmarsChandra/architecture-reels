// Einstein Tower (Potsdam) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Tower centre at the origin on the flat hilltop (y = 0); the lab runs west (-x) under a grassy mound,
// the entrance porch faces east (+x). The tower is a lathe that morphs from a plain cylinder to Mendelsohn's curves.
import { withFollow, placeHud, checkLabels, terrain, inst } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i)) || {}).s;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 300; scene.fog.far = 1100;
  camera.far = 5000; camera.updateProjectionMatrix();

  // ======================= hill, park, city =======================
  const H = (x, z) => { const r = Math.hypot(x, z); return -14 * sm((r - 60) / 120) + 0.25 * Math.sin(x * 0.09) * Math.sin(z * 0.07) * sm((r - 30) / 30); };
  const ROADZ = 112;
  const ter = terrain(scene, [-900, -900, 900, 900], 6, H, (c, y, st, x, z) => {
    if (Math.abs(z - ROADZ) < 4 && Math.abs(x) < 400) c.set(0x5b5f66);
    else if (Math.hypot(x, z) < 34 && Math.hypot(x, z) > 30) c.set(0xd8cdb4);           // gravel ring path
    else if (Math.abs(z) < 2 && x > 14 && x < 60) c.set(0xd8cdb4);                      // path to the entrance
    else if (Math.hypot(x, z) > 190) c.set(0x9fb07a);
    else c.set(0x8cbd62);
  });
  const outdoor = [ter];
  // pines (trunk + 2 cones), dense around the clearing and along the hook path
  const rP = rng(5), trunks = [], cones = [];
  const addPine = (x, z, s) => {
    const y = H(x, z);
    trunks.push({ p: [x, y + 2.2 * s, z], s: [0.5 * s, 4.4 * s, 0.5 * s], c: 0x7a5a3e });
    cones.push({ p: [x, y + 6.2 * s, z], s: [3.6 * s, 6.5 * s, 3.6 * s], c: [0x3e6b3a, 0x4a7a43, 0x37603a][Math.floor(rP() * 3)] });
    cones.push({ p: [x, y + 9.2 * s, z], s: [2.5 * s, 4.6 * s, 2.5 * s], c: [0x4a7a43, 0x3e6b3a][Math.floor(rP() * 2)] });
  };
  // hook corridor: a low, fast flight up the wooded slope to the clearing
  const hookA = V3(132, 0, 168), hookB = V3(15, 0, 19), hookLen = hookA.distanceTo(hookB);
  const hookDir = hookB.clone().sub(hookA).normalize(), hookSide = V3(-hookDir.z, 0, hookDir.x);
  const hookAt = k => hookA.clone().lerp(hookB, k).addScaledVector(hookSide, Math.sin(k * 9) * 2.2);
  const hookLat = (x, z) => { const ap = V3(x, 0, z).sub(hookA), k = clamp(ap.dot(hookDir) / hookLen); return { k, d: V3(x, 0, z).distanceTo(hookAt(k)) }; };
  for (let n = 0; n < 3000 && trunks.length < 640; n++) {
    const x = -260 + rP() * 520, z = -260 + rP() * 520, r = Math.hypot(x, z);
    if (r < 38 || (Math.abs(z - ROADZ) < 9) || (Math.abs(z) < 7 && x > 0 && x < 70)) continue;
    if (hookLat(x, z).d < 5) continue;
    if (r > 120 && rP() > 0.55) continue;
    addPine(x, z, 0.8 + rP() * 0.5);
  }
  // dense pines + undergrowth lining the hook corridor (close to the camera = motion)
  const bushes = [];
  for (let k = 0; k < 0.93; k += 0.012) for (const sd of [-1, 1]) {
    const p = hookAt(k), q = p.clone().addScaledVector(hookSide, sd * (4.2 + rP() * 7));
    if (Math.abs(q.z - ROADZ) > 6 && Math.hypot(q.x, q.z) > 36) addPine(q.x, q.z, 0.7 + rP() * 0.4);
    for (let b = 0; b < 2; b++) {
      const kk = k + rP() * 0.012, pb = hookAt(kk).addScaledVector(hookSide, sd * (1.9 + rP() * 4)), sc = 0.5 + rP() * 0.9;
      if (Math.abs(pb.z - ROADZ) < 5 || Math.hypot(pb.x, pb.z) < 30) continue;
      bushes.push({ p: [pb.x, H(pb.x, pb.z) + sc * 0.3, pb.z], s: [sc * 1.5, sc, sc * 1.3], r: rP() * 6, c: [0x4f7d3a, 0x5f8f42, 0x41703a, 0x6f9a48, 0x86b84a][Math.floor(rP() * 5)] });
    }
  }
  outdoor.push(inst(scene, kit.mat(0xffffff, { flatShading: true }), bushes, new THREE.IcosahedronGeometry(1, 0)));
  // grass tufts, flowers and stones on the hilltop (detail for low shots)
  const tufts = [];
  for (let n = 0; n < 2600; n++) { const a = rP() * 6.28, r = 9 + Math.sqrt(rP()) * 75, x = Math.cos(a) * r * 1.1, z = Math.sin(a) * r; if (Math.abs(r - 32) < 2.5 || (Math.abs(z) < 2.5 && x > 12)) continue; const sc = 0.25 + rP() * 0.35; tufts.push({ p: [x, H(x, z) + sc * 0.4, z], s: [sc, sc * 1.6, sc], r: rP() * 6, c: [0x5f9a45, 0x6faa4f, 0x4f8a3e, 0xf2e6a0, 0xffffff, 0x8a8278][n % 9 < 6 ? n % 3 : 3 + (n % 3)] }); }
  outdoor.push(inst(scene, kit.mat(0xffffff, { flatShading: true }), tufts, new THREE.ConeGeometry(0.5, 1, 5), false));
  // drifting clouds
  const clouds = [], rCl = rng(15);
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g); outdoor.push(g);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + rCl() * 22, 1), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 40 - 80, rCl() * 10, rCl() * 30); g.add(m); } g.scale.set(1, 0.38, 1);
    clouds.push({ g, a: rCl() * 6.28, r: 650 + rCl() * 300, y: 230 + rCl() * 90, v: 0.012 + rCl() * 0.01 });
  }
  on(t => clouds.forEach(c => { const a = c.a + c.v * t; c.g.position.set(Math.cos(a) * c.r, c.y, Math.sin(a) * c.r); c.g.rotation.y = -a; }));
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), cone = new THREE.ConeGeometry(0.5, 1, 7);
  outdoor.push(inst(scene, kit.mat(0xffffff), trunks, cyl), inst(scene, kit.mat(0xffffff), cones, cone));
  // neighbouring observatory buildings: brick with grey domes
  const nb = new THREE.Group(); scene.add(nb); outdoor.push(nb);
  [[62, -42, 0.3], [-58, -60, -0.4], [70, 44, 0.9], [-70, 38, 0.2]].forEach(([x, z, r], n) => {
    const g = new THREE.Group(); g.position.set(x, H(x, z) - 0.3, z); g.rotation.y = r; nb.add(g);
    kit.box(g, [18, 8, 12], n % 2 ? 0xa4553a : 0xb36446, [0, 0, 0]);
    kit.box(g, [18.6, 0.6, 12.6], 0x7d3e2b, [0, 8, 0]);
    for (let w = -7; w <= 7; w += 3.5) for (const zz of [6.05, -6.05]) kit.box(g, [1.4, 2.4, 0.15], 0x2d3a46, [w, 3.2, zz]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2, 16), kit.mat(0xb36446)); drum.position.set(n % 2 ? 4 : -4, 9.6, 0); g.add(drum);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(3.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9aa3ab, { metalness: 0.4, roughness: 0.4 })); dm.position.set(n % 2 ? 4 : -4, 10.6, 0); dm.castShadow = true; g.add(dm);
  });
  // distant town below the hill
  const rT = rng(31), blocks = [], roofs = [];
  for (let x = -760; x <= 760; x += 22) for (let z = -760; z <= 760; z += 22) {
    const r = Math.hypot(x, z); if (r < 215 || rT() > 0.6) continue;
    const w = 10 + rT() * 8, d = 10 + rT() * 8, h = 8 + rT() * 12;
    blocks.push({ p: [x, -14 + h / 2, z], s: [w, h, d], c: [0xf2e6cf, 0xe8d5b0, 0xd9c7a8, 0xf5efe4, 0xcfd3d6][Math.floor(rT() * 5)] });
    roofs.push({ p: [x, -14 + h + 1.5, z], s: [w + 1, 3, d + 1], c: [0x9a4a3a, 0x7a4a3a, 0x6b5a50][Math.floor(rT() * 3)] });
  }
  outdoor.push(inst(scene, kit.mat(0xffffff), blocks), inst(scene, kit.mat(0xffffff), roofs, new THREE.ConeGeometry(0.72, 1, 4)));
  // cars on the road below
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), x0: n * 70, v: n % 2 ? 12 : -10, z: ROADZ + (n % 2 ? 1.7 : -1.7) });
  on(t => cars.forEach(o => { const x = -350 + ((((o.x0 + o.v * t) % 700) + 700) % 700); o.c.position.set(x, H(x, o.z), o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; o.c.visible = !isInterior(t) && !inS(t, 1); }));
  // walkers on the ring path and the entrance path
  const walkers = [];
  for (let n = 0; n < 14; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), a0: n / 14 * 6.28, v: (n % 2 ? 1 : -1) * (0.05 + (n % 3) * 0.01) });
  on(t => walkers.forEach((w, n) => {
    w.p.visible = !isInterior(t) && !inS(t, 1);
    if (n < 11) { const a = w.a0 + w.v * t; w.p.position.set(Math.cos(a) * 32, 0, Math.sin(a) * 32); }
    else { const x = 16 + (((n * 13 + t * 1.3) % 40)); w.p.position.set(x, H(x, 0), (n - 12) * 0.9); }
  }));
  // benches + lamp posts around the ring
  for (let n = 0; n < 10; n++) { const a = n / 10 * 6.28 + 0.3, x = Math.cos(a) * 36, z = Math.sin(a) * 36; const b = kit.box(scene, [2.2, 0.5, 0.7], 0x8a6a4a, [x, 0, z]); b.rotation.y = -a + Math.PI / 2; outdoor.push(b); outdoor.push(kit.rod(scene, [x * 1.06, 0, z * 1.06], [x * 1.06, 4, z * 1.06], 0.08, 0x3a3f47)); }

  // ======================= the tower: lathe that morphs straight -> curvy =======================
  const SX = 1.3, TOPY = 17.0;
  const cps = [[0, 5.6], [1.4, 5.45], [3.2, 4.5], [5.2, 4.95], [7.4, 4.65], [10, 3.85], [12.8, 3.45], [14.5, 3.9], [15.8, 3.75], [16.7, 3.1], [17.0, 2.7]];
  const rB = y => { y = clamp(y, 0, TOPY); let i = 0; while (i < cps.length - 2 && cps[i + 1][0] < y) i++; const [y0, r0] = cps[i], [y1, r1] = cps[i + 1]; return lerp(r0, r1, sm((y - y0) / (y1 - y0))); };
  const rA = () => 3.6;
  const K = 46, profA = [], profB = [];
  for (let i = 0; i < K; i++) { const y = TOPY * i / (K - 1); profA.push(new THREE.Vector2(rA(y), y)); profB.push(new THREE.Vector2(rB(y), y)); }
  profA.push(new THREE.Vector2(0.001, TOPY)); profB.push(new THREE.Vector2(0.001, TOPY + 0.1));
  const gA = new THREE.LatheGeometry(profA, 48), gB = new THREE.LatheGeometry(profB, 48);
  gA.computeVertexNormals(); gB.computeVertexNormals();
  gA.morphAttributes.position = [gB.attributes.position]; gA.morphAttributes.normal = [gB.attributes.normal];
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xefe7d3, roughness: 0.8 });
  const towerG = new THREE.Group(); scene.add(towerG);
  const shell = new THREE.Mesh(gA, shellMat); shell.scale.set(SX, 1, 1); shell.castShadow = shell.receiveShadow = true; towerG.add(shell);
  shell.morphTargetInfluences = [0];
  // drum + dome (two halves that open like a clam) + coelostat mirrors
  const domeG = new THREE.Group(); domeG.position.y = TOPY - 0.1; towerG.add(domeG);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.9, 0.9, 24), kit.mat(0xe6dfcc)); drum.position.y = 0.45; drum.castShadow = true; domeG.add(drum);
  const domeMat = kit.mat(0xb8c0c8, { metalness: 0.5, roughness: 0.35 });
  const halves = [0, 1].map(k => {
    const piv = new THREE.Group(); piv.position.set(0, 0.9, k ? -2.6 : 2.6); domeG.add(piv);
    const m = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 10, k ? Math.PI : 0, Math.PI, 0, Math.PI / 2), domeMat);
    m.position.z = k ? 2.6 : -2.6; m.castShadow = true; piv.add(m); return piv;
  });
  const mirrors = [[-0.9, 1.6], [1.0, 1.9]].map(([x, y]) => {
    const g = new THREE.Group(); g.position.set(x, 0.9 + y * 0.5, 0); domeG.add(g);
    kit.box(g, [0.25, 1.0, 0.25], 0x3a3f47, [0, -1.0, 0]);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, metalness: 0.9, roughness: 0.08, emissive: 0x9fd0ff, emissiveIntensity: 0.35 }));
    g.add(m); return g;
  });
  // windows (deep, rounded, with a render lid), only on the curvy shell
  const winG = new THREE.Group(); towerG.add(winG);
  const winGeo = new THREE.CapsuleGeometry(0.42, 1.3, 4, 10); winGeo.rotateZ(Math.PI / 2);
  const lidGeo = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const wins = [];
  for (const y of [4.9, 8.4, 11.6]) for (const a of [Math.PI / 2, -Math.PI / 2, 0.55, -0.55, Math.PI - 0.6, Math.PI + 0.6]) {
    const r = rB(y), p = V3(Math.cos(a) * r * SX, y, Math.sin(a) * r);
    const g = new THREE.Group(); g.position.copy(p); g.lookAt(V3(Math.cos(a) * r * SX * 2, y, Math.sin(a) * r * 2)); winG.add(g);
    const w = new THREE.Mesh(winGeo, kit.mat(0x26323d, { roughness: 0.3 })); w.scale.set(y > 11 ? 0.7 : 1, 1, 0.22); g.add(w);
    const lid = new THREE.Mesh(lidGeo, shellMat); lid.scale.set(1.25, 0.32, 0.55); lid.position.set(0, 0.42, 0.12); lid.castShadow = true; g.add(lid);
    wins.push(g);
  }
  // entrance porch (east): rounded snout, canopy, door, steps
  const porch = new THREE.Group(); porch.position.set(6.4, 0, 0); towerG.add(porch);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat); snout.scale.set(3.8, 3.6, 3.1); snout.castShadow = snout.receiveShadow = true; porch.add(snout);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8), shellMat); canopy.scale.set(1.6, 0.35, 2.4); canopy.position.set(3.5, 3.0, 0); canopy.castShadow = true; porch.add(canopy);
  kit.box(porch, [0.4, 2.4, 1.6], 0x3b2f28, [3.55, 0.3, 0]);
  for (let k = 0; k < 3; k++) kit.box(porch, [1.0, 0.3, 3.2 - k * 0.3], 0xd8d2c4, [4.2 + k * 0.9, 0, 0]).scale.y = (3 - k) / 1;
  // lab wing (west) + grassy mound
  const wing = new THREE.Group(); wing.position.set(-5, 0, 0); scene.add(wing);
  const wingBody = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 7, 6, 16), shellMat); wingBody.rotation.z = Math.PI / 2; wingBody.scale.set(1, 1, 1.15); wingBody.position.set(-4.5, 0.6, 0); wingBody.castShadow = true; wing.add(wingBody);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7fb85a, { roughness: 1 })); mound.scale.set(12, 3.6, 6.5); mound.position.set(-15, 0, 0); mound.castShadow = mound.receiveShadow = true; wing.add(mound);
  for (let k = 0; k < 6; k++) { const s = kit.box(wing, [0.9, 0.5, 0.9], 0xd8d2c4, [-9 - k * 2.6, 3.2 - Math.abs(k - 2.5) * 0.25, 0]); s.rotation.y = 0.4; }   // skylights

  // ======================= inside: wooden telescope tower, stairs, lens, beam =======================
  const inner = new THREE.Group(); scene.add(inner);
  const WOOD = 0xa8743f;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.box(inner, [0.25, 15.5, 0.25], WOOD, [x, 0, z]);
  for (let y = 1.5; y < 15.5; y += 2.4) {
    for (const [a, b] of [[[-1, y, -1], [1, y + 2.4, -1]], [[1, y, 1], [-1, y + 2.4, 1]], [[1, y, -1], [1, y + 2.4, 1]], [[-1, y, 1], [-1, y + 2.4, -1]]]) inner.add(kit.rod(inner, a, b, 0.07, WOOD, { shadow: true }));
    kit.box(inner, [2.3, 0.15, 2.3], 0x8d5f33, [0, y, 0]);
  }
  kit.box(inner, [3, 0.6, 3], 0x9a9590, [0, -0.3, 0]);                       // own foundation
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0xbfefff, emissive: 0x7fd8ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }));
  lens.position.set(0, 15.6, 0); inner.add(lens);
  const tubeT = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 14, 16, 1, true), kit.mat(0x3a3f47, { roughness: 0.5 })); tubeT.position.y = 8; inner.add(tubeT);
  tubeT.material.side = THREE.DoubleSide;
  // spiral stairs between the wooden tower and the shell
  const steps = [];
  for (let n = 0; n < 72; n++) { const a = n * 0.36, y = n * 0.205; steps.push({ p: [Math.cos(a) * 2.45 * 1.15, y, Math.sin(a) * 2.45], s: [1.2, 0.12, 0.5], r: -a }); }
  const stairs = inst(scene, kit.mat(0xcfc8b8), steps);
  const climbers = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0], 0.9));
  // golden beam: vertical (down the tower), horizontal (along the lab), and the rainbow fan
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc040, emissiveIntensity: 1.4, transparent: true, opacity: 0.85, depthWrite: false });
  const bvGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 10); bvGeo.translate(0, -0.5, 0);
  const beamV = new THREE.Mesh(bvGeo, beamMat); beamV.position.set(0, TOPY + 1.6, 0); scene.add(beamV);
  const BEAMY = 0.8, GRX = -19;
  const bhGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 10); bhGeo.rotateZ(Math.PI / 2); bhGeo.translate(-0.5, 0, 0);
  const beamH = new THREE.Mesh(bhGeo, beamMat); beamH.position.set(0, BEAMY, 0); scene.add(beamH);
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })); scene.add(flash);

  // ======================= the lab interior (closed room, shown alone) =======================
  const lab = new THREE.Group(); scene.add(lab);
  const LX0 = -24, LX1 = 1.2, LZ = 4, LY0 = -1.4, LY1 = 3.0;
  const wallM = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.9, side: THREE.DoubleSide });
  const nos = m => { m.castShadow = false; m.receiveShadow = true; return m; };
  nos(kit.box(lab, [LX1 - LX0, 0.2, 2 * LZ], 0, [(LX0 + LX1) / 2, LY0 - 0.2, 0], { material: kit.mat(0x6d665e) }));
  nos(kit.box(lab, [LX1 - LX0, 0.2, 2 * LZ], 0, [(LX0 + LX1) / 2, LY1, 0], { material: wallM }));
  nos(kit.box(lab, [LX1 - LX0, LY1 - LY0, 0.2], 0, [(LX0 + LX1) / 2, LY0, -LZ], { material: wallM }));
  nos(kit.box(lab, [LX1 - LX0, LY1 - LY0, 0.2], 0, [(LX0 + LX1) / 2, LY0, LZ], { material: wallM }));
  nos(kit.box(lab, [0.2, LY1 - LY0, 2 * LZ], 0, [LX0, LY0, 0], { material: wallM }));
  nos(kit.box(lab, [0.2, LY1 - LY0, 2 * LZ], 0, [LX1, LY0, 0], { material: wallM }));
  const tiles = [];
  for (let x = LX0 + 0.5; x < LX1; x += 1) for (let z = -LZ + 0.5; z < LZ; z += 1) tiles.push({ p: [x, LY0 + 0.01, z], s: [0.96, 0.02, 0.96], c: ((Math.floor(x) + Math.floor(z)) & 1) ? 0x8a8278 : 0x9d958a });
  nos(inst(lab, kit.mat(0xffffff), tiles, null, false));
  for (let x = LX0 + 2; x < LX1; x += 4) { kit.box(lab, [1.6, 0.12, 0.5], 0xfff3c4, [x, LY1 - 0.2, 0], { emissive: 0xffe39a, emissiveIntensity: 1 }); }
  for (const z of [-LZ + 0.25, LZ - 0.25]) nos(kit.rod(lab, [LX0, LY1 - 0.45, z], [LX1, LY1 - 0.45, z], 0.07, 0x8e959c));
  // turning mirror under the tower, beam support posts, grating box
  const beamDown = kit.rod(lab, [0, LY1, 0], [0, BEAMY, 0], 0.2, 0, { material: beamMat });
  const turnM = new THREE.Group(); turnM.position.set(0, BEAMY, 0); lab.add(turnM);
  const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, metalness: 0.9, roughness: 0.08 })); tm.rotation.z = Math.PI / 4; tm.rotation.x = Math.PI / 2; tm.rotation.set(0, 0, Math.PI / 4 + Math.PI / 2); turnM.add(tm);
  kit.box(lab, [0.2, BEAMY - LY0 - 0.3, 0.2], 0x3a3f47, [0, LY0, 0]);
  for (let x = -3; x > GRX; x -= 4) { kit.box(lab, [0.15, BEAMY - LY0 - 0.25, 0.15], 0x3a3f47, [x, LY0, 0]); kit.box(lab, [0.4, 0.12, 0.4], 0x3a3f47, [x, BEAMY - 0.3, 0]); }
  kit.box(lab, [1.1, 1.0, 1.0], 0x2f3a46, [GRX, BEAMY - 0.5, 0]);
  // rainbow screen on the back wall + bench in front of it
  const BANDS = [0x7b3fd6, 0x3f5ee0, 0x2fb7e8, 0x3ec95a, 0xf2e23a, 0xf59a2c, 0xe8402f];
  const BX0 = -22.6, BW = 1.0, SCZ = -LZ + 0.13;
  const bandMeshes = BANDS.map((c, i) => kit.box(lab, [BW, 2.2, 0.05], c, [BX0 + (i + 0.5) * BW, 0.35, SCZ], { emissive: c, emissiveIntensity: 0.55 }));
  const dark = [];
  for (let n = 0; n < 9; n++) dark.push({ m: kit.box(lab, [0.07, 2.2, 0.06], 0x111111, [0, 0.35, SCZ + 0.02]), x0: BX0 + 0.25 + n * 0.78 + (n % 3) * 0.06 });
  const bench = kit.box(lab, [8.4, 0.12, 1.3], 0xb08a5a, [BX0 + 3.5, -0.12, SCZ + 0.85]);
  for (const x of [BX0 + 0.2, BX0 + 6.8]) kit.box(lab, [0.12, 1.15, 1.1], 0x6b5a50, [x, LY0, SCZ + 0.85]);
  const fanMeshes = BANDS.map((c, i) => {
    const g = new THREE.BufferGeometry();
    const a = V3(GRX, BEAMY, -0.5), b = V3(BX0 + i * BW, 1.2, SCZ + 0.05), d = V3(BX0 + (i + 1) * BW, 1.2, SCZ + 0.05);
    g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z], 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); lab.add(m); return m;
  });
  // other lab furniture + a scientist with a notebook
  for (let x = -6; x > -16; x -= 4.5) { kit.box(lab, [2.2, 0.9, 1.0], 0x8a6a4a, [x, LY0, LZ - 0.8]); kit.box(lab, [0.6, 0.5, 0.5], 0x3a3f47, [x - 0.5, LY0 + 0.9, LZ - 0.8]); kit.box(lab, [0.4, 0.7, 0.4], 0x4f8fd6, [x + 0.5, LY0 + 0.9, LZ - 0.8]); }
  const sci = kit.person(lab, [-12, LY0, -1.6]);
  const sci2 = kit.person(lab, [-9, LY0, 2.6]);
  const labGus = kit.pigeon(lab, 0.55); labGus.traverse(o => { if (o.isMesh) o.material = o.material.clone(); });
  const gusBase = []; labGus.traverse(o => { if (o.isMesh) gusBase.push({ m: o.material, c: o.material.color.clone() }); });

  // ======================= naive version: telescope on a pole =======================
  const pole = new THREE.Group(); scene.add(pole);
  kit.box(pole, [0.5, 11, 0.5], 0x8e959c, [0, 0, 0]);
  kit.box(pole, [2.2, 0.4, 2.2], 0x6b6f75, [0, 0, 0]);
  const scope = new THREE.Group(); scope.position.y = 11; pole.add(scope);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 4.6, 16), kit.mat(0xe8e2d4)); tube.rotation.z = Math.PI / 2; scope.add(tube);
  const lensN = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0x9fd0ff, emissive: 0x7fbfff, emissiveIntensity: 0.6 })); lensN.rotation.z = Math.PI / 2; lensN.position.x = 2.3; scope.add(lensN);
  const poleSci = kit.person(scene, [1.6, 0, 1.2]);
  const ladder = kit.box(pole, [0.6, 10, 0.08], 0x6b5a50, [0, 0, 0.4]);
  const winds = [], rW = rng(8);
  for (let n = 0; n < 40; n++) winds.push({ m: kit.box(scene, [3 + rW() * 3, 0.08, 0.08], 0xffffff, [0, 0, 0], { center: true, emissive: 0xffffff, emissiveIntensity: 0.6 }), y: 3 + rW() * 15, z: -6 + rW() * 12, ph: rW() });

  // ======================= sky beam (hook + finale), sun disc =======================
  const SUNDIR = V3(0.35, 1, 0.55).normalize();
  const skyGeo = new THREE.CylinderGeometry(2.4, 3.2, 1, 16, 1, true); skyGeo.translate(0, 0.5, 0);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const skyBeam = new THREE.Mesh(skyGeo, skyMat); skyBeam.quaternion.setFromUnitVectors(V3(0, 1, 0), SUNDIR); skyBeam.scale.set(1, 400, 1); scene.add(skyBeam);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0.8, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.06; scene.add(glow);
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.08; scene.add(m); return m; });
  const stakes = [];
  for (let n = 0; n < 12; n++) { const a = n / 12 * 6.28; stakes.push(kit.box(scene, [0.15, 1.0, 0.15], n % 2 ? 0xe86a5c : 0xffffff, [Math.cos(a) * 6.5 * 1.15, 0, Math.sin(a) * 6.5])); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(22, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff0b0, fog: false })); scene.add(sunDisc);

  // ======================= space: the Sun bends its own light (S1) =======================
  const space = new THREE.Group(); space.position.set(0, 3000, 0); scene.add(space);
  const bigSun = new THREE.Mesh(new THREE.IcosahedronGeometry(30, 3), new THREE.MeshBasicMaterial({ color: 0xffd25a, fog: false })); space.add(bigSun);
  const corona = [1.15, 1.32, 1.55].map((s, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 * s, 2), new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.25 - i * 0.06, fog: false, depthWrite: false })); space.add(m); return m; });
  const NR = 160, rayList = [];
  for (let i = 0; i < NR; i++) rayList.push({ p: [0, 0, 0], s: [1, 1, 1], c: 0xffffff });
  const ray = inst(space, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), rayList, new THREE.BoxGeometry(1.6, 0.9, 0.9), false);
  const stars = [], rS = rng(77);
  for (let n = 0; n < 260; n++) { const a = rS() * 6.28, b = (rS() - 0.5) * 3, r = 260 + rS() * 300; stars.push({ p: [Math.cos(a) * r, Math.sin(b) * r * 0.6, Math.sin(a) * r], s: [1.4, 1.4, 1.4], c: 0xffffff }); }
  for (let n = 0; n < 700; n++) { const z = -140 + rS() * 165; if (Math.abs(z) < 8) continue; const sc = 0.35 + rS() * 0.6; stars.push({ p: [-70 + rS() * 340, (rS() - 0.5) * 150, z], s: [sc, sc, sc], c: rS() > 0.8 ? 0xffd9a0 : 0xffffff }); }
  inst(space, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), stars, new THREE.OctahedronGeometry(1, 0), false);
  const rayX = s => 34 + s, rayCol = new THREE.Color(), cY = new THREE.Color(0xfff07a), cR = new THREE.Color(0xff3020);
  const _o = new THREE.Object3D();
  function rayUpdate(t) {
    const shift = prog(t, T0(1) + 0.8, D(1) - 1.2);
    for (let i = 0; i < NR; i++) {
      const s = i * 1.4, f = i / NR, lam = lerp(7, lerp(7, 20, f), shift);
      const ph = 2 * Math.PI * (s / lam) - t * 9;
      _o.position.set(rayX(s), Math.sin(ph) * 3.2, 0);
      const dy = Math.cos(ph) * 3.2 * 2 * Math.PI / lam; _o.rotation.set(0, 0, Math.atan(dy / 1.4) * 0.9);
      _o.scale.set(1, 1, 1); _o.updateMatrix(); ray.setMatrixAt(i, _o.matrix);
      rayCol.copy(cY).lerp(cR, clamp(f * 1.3 * shift + 0.0)); ray.setColorAt(i, rayCol);
    }
    ray.instanceMatrix.needsUpdate = true; if (ray.instanceColor) ray.instanceColor.needsUpdate = true;
    bigSun.rotation.y = t * 0.3; corona.forEach((m, i) => m.scale.setScalar(1 + 0.04 * Math.sin(t * 4 + i)));
  }

  // ======================= heat shimmer (S8) =======================
  const shimmer = [], rH = rng(19);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.2 + rH() * 1.5, 0.06, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff9a50, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = Math.PI / 2; scene.add(m); shimmer.push({ m, x: -6 - rH() * 16, z: (rH() - 0.5) * 6, ph: rH() }); }

  // ======================= construction: toothpaste tube, formwork, concrete, brick, render =======================
  const squeeze = new THREE.Group(); scene.add(squeeze);
  const tubeBody = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.6, 9, 20), kit.mat(0xf4f6f8)); tubeBody.position.y = 6; squeeze.add(tubeBody);
  const tubeBand = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, 2.2, 20), kit.mat(0x4f8fd6)); tubeBand.position.y = 4; squeeze.add(tubeBand);
  const tubeCrimp = kit.box(squeeze, [12, 1.0, 1.4], 0xdfe3e6, [0, 10.4, 0]);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.0, 2.2, 16), kit.mat(0xdfe3e6)); nozzle.position.y = 0.4; squeeze.add(nozzle);
  const RN = 34, RH = TOPY / RN;
  const ringGeo = i => { const y0 = i * RH, y1 = y0 + RH; const g = new THREE.CylinderGeometry(rB(y1), rB(y0), RH, 32, 1, true); g.translate(0, y0 + RH / 2, 0); return g; };
  const mkRings = (colFn, grow = 1) => { const g = new THREE.Group(); g.scale.set(SX * grow, 1, grow); scene.add(g); const list = []; for (let i = 0; i < RN; i++) { const m = new THREE.Mesh(ringGeo(i), kit.mat(colFn(i), { roughness: 0.9 })); m.material.side = THREE.DoubleSide; m.castShadow = true; m.receiveShadow = true; g.add(m); list.push(m); } return { g, list }; };
  const conc = mkRings(i => (i % 2 ? 0xa9a6a0 : 0xb4b1ab));
  const brick = mkRings(i => (i % 2 ? 0xb5573b : 0xa44c33), 1.0);
  const rend = mkRings(() => 0xefe7d3, 1.012);
  const planks = [], rPl = rng(23);
  for (let tier = 0; tier < 4; tier++) for (let n = 0; n < 26; n++) {
    const a = n / 26 * 6.28, y = 1.9 + tier * 4.1, r = rB(y) + 0.45;
    const m = kit.box(scene, [1.05, 4.0, 0.14], [0xc89a5c, 0xb8894e, 0xd4a868][(n + tier) % 3], [0, 0, 0], { center: true });
    const p0 = V3(Math.cos(a) * r * SX, y, Math.sin(a) * r);
    planks.push({ m, p0, a, tier, ph: rPl(), vx: Math.cos(a) * (2 + rPl() * 3), vz: Math.sin(a) * (2 + rPl() * 3), spin: (rPl() - 0.5) * 8, slope: (rB(y + 1) - rB(y - 1)) / 2 });
  }
  const craneC = kit.crane(scene, [6, -18], 30, 22);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.7, 2, 12), kit.mat(0x6b6f75)); scene.add(bucket);
  const stream = new THREE.Mesh(bvGeo, kit.mat(0x9a978f)); scene.add(stream);
  const sacks = [];
  for (let n = 0; n < 8; n++) { const m = kit.box(scene, [1.2, 0.5, 0.8], 0xe8e2d4, [9 + (n % 4) * 1.4, 0, 6 + Math.floor(n / 4) * 1.1], { unique: true }); sacks.push(m); }
  // brick layers (S14) little workers
  const masons = [0, 1, 2, 3].map(() => kit.person(scene, [0, 0, 0]));
  // cracks + damp + scaffold (S15)
  const cracks = [], rCk = rng(57);
  for (let n = 0; n < 46; n++) {
    const y = 1 + rCk() * 15, a = rCk() * 6.28, r = rB(y) * 1.03;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r * SX, y, Math.sin(a) * r); g.lookAt(V3(Math.cos(a) * r * SX * 3, y, Math.sin(a) * r * 3)); scene.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.09, 0.05), kit.mat(0x3a2f28)); m.rotation.z = (rCk() - 0.5) * 2.4; m.geometry.translate(0.5, 0, 0); g.add(m);
    cracks.push({ g, m, len: 1.2 + rCk() * 2.2, ph: rCk() });
  }
  const damps = [], rDp = rng(61);
  for (let n = 0; n < 16; n++) {
    const y = 0.8 + rDp() * 4.5, a = rDp() * 6.28, r = rB(y) * 1.008;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0x8c8a6a, roughness: 1, transparent: true, opacity: 0.75 }));
    m.position.set(Math.cos(a) * r * SX, y, Math.sin(a) * r); m.lookAt(V3(Math.cos(a) * r * SX * 3, y, Math.sin(a) * r * 3)); m.scale.set(1.2 + rDp(), 0.8 + rDp() * 0.8, 0.05); scene.add(m);
    damps.push({ m, ph: rDp(), s: m.scale.clone() });
  }
  const scaff = new THREE.Group(); scene.add(scaff);
  const SR = 7.0;
  for (let n = 0; n < 18; n++) { const a = n / 18 * 6.28; scaff.add(kit.rod(scaff, [Math.cos(a) * SR * 1.25, 0, Math.sin(a) * SR], [Math.cos(a) * SR * 1.25, 19, Math.sin(a) * SR], 0.07, 0x8e959c)); }
  for (let y = 2; y < 19; y += 2.2) for (let n = 0; n < 18; n++) {
    const a = n / 18 * 6.28, b = (n + 1) / 18 * 6.28;
    scaff.add(kit.rod(scaff, [Math.cos(a) * SR * 1.25, y, Math.sin(a) * SR], [Math.cos(b) * SR * 1.25, y, Math.sin(b) * SR], 0.06, 0x8e959c));
    if ((n + Math.round(y)) % 3 === 0) { const p = kit.box(scaff, [1.8, 0.1, 0.8], 0xc89a5c, [Math.cos(a + 0.17) * (SR - 0.4) * 1.25, y, Math.sin(a + 0.17) * (SR - 0.4)]); p.rotation.y = -(a + 0.17) + Math.PI / 2; }
  }
  const fixers = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0], 0.95));

  // ======================= finale people + end Gus =======================
  const crowdF = [];
  for (let n = 0; n < 6; n++) crowdF.push(kit.person(scene, [15 + (n % 3) * 1.9, 0, -7 + Math.floor(n / 3) * 2.2 + (n % 2) * 0.5]));
  const gusEnd = kit.pigeon(scene, 0.62);
  const GEND = V3(14.2, 0, 2.2);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';
  const greyBub = kit.bubble(scene, 'Grey it is!', [0, 0, 0], 1); greyBub.name = 'grey';

  // ======================= HUD labels =======================
  const hud = [];
  const HUDL = (text, sx, sy, frac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx, sy, frac, a, b }); return s; };
  const RED = { color: '#ff4a2e', stroke: '#ffffff' };
  HUDL('TEST EINSTEIN', 0, 1.0, 0.1, (wordIn(0, /^test/i) ?? 2.6) - 0.05, T1(0) + 0.05);
  HUDL('→ RED', 0, 1.0, 0.13, (wordIn(1, /^red/i) ?? T0(1) + 2.5) - 0.1, T1(1) + 0.05, RED);
  HUDL('WOBBLE!', 0, 1.0, 0.13, (wordIn(3, /^wobble/i) ?? T0(3) + 2.6) - 0.1, T1(3) + 0.05, RED);
  HUDL('2 MIRRORS', 0, 1.0, 0.12, (wordIn(4, /^two/i) ?? T0(4) + 2.0) - 0.05, T1(4) + 0.05);
  HUDL('60 cm LENS', 0, 1.0, 0.12, (wordIn(5, /^sixty/i) ?? T0(5) + 2.4) - 0.05, T1(5) + 0.05);
  HUDL('NO CONTACT', 0, 1.0, 0.12, T0(6) + 1.0, T0(7) + 0.05);
  HUDL('SHIMMER', 0, 1.0, 0.12, (wordIn(8, /^shimmer/i) ?? T0(8) + 2.0) - 0.1, T0(8) + D(8) * 0.75, RED);
  HUDL('STEADY & COOL', 0, 1.0, 0.1, T0(8) + D(8) * 0.75, T1(8) + 0.05);
  HUDL('SPECTRUM', 0, 1.0, 0.12, (wordIn(9, /^colou?rs/i) ?? T1(9) - 0.8) - 0.1, T1(9) + 0.05);
  HUDL('SHIFT → RED?', 0, 1.0, 0.11, (wordIn(10, /^red/i) ?? T0(10) + 2.2) - 0.2, T1(10) + 0.05);
  HUDL('TOO HARD', 0, 1.0, 0.12, (wordIn(13, /^impossible/i) ?? T0(13) + 1.0) - 0.05, T1(13) + 0.05, RED);
  HUDL('BRICK + RENDER', 0, 1.0, 0.1, (wordIn(14, /^plastered/i) ?? T0(14) + 2.2) - 0.1, T1(14) + 0.05);
  HUDL('1999', 0, 1.0, 0.12, (wordIn(15, /^nineteen/i) ?? T0(15) + 3.8) - 0.05, T1(15) + 0.05);
  HUDL('2023', 0, 0.45, 0.12, (wordIn(15, /^twenty/i) ?? T0(15) + 5.0) - 0.05, T1(15) + 0.05);
  HUDL('1924', 0, 1.0, 0.13, (wordIn(17, /^nineteen/i) ?? T0(17) + 3.0) - 0.05, T1(17) + 0.05);
  HUDL('EINSTEIN TOWER', 0, 1.05, 0.085, T0(18) + 0.4, T0(19));
  HUDL('Potsdam · Germany', 0, 0.68, 0.062, T0(18) + 0.9, T0(19));

  // ======================= timeline =======================
  let interior = false, spaceOn = false, dayBg = null; const dayFog = new THREE.Color(), NAVY = new THREE.Color(0x0b1424);
  function setSpace(onS) {
    if (onS === spaceOn) return; spaceOn = onS;
    if (onS) { dayBg = scene.background; dayFog.copy(scene.fog.color); scene.background = NAVY; scene.fog.near = 4000; scene.fog.far = 6000; }
    else { scene.background = dayBg; scene.fog.color.copy(dayFog); scene.fog.near = 300; scene.fog.far = 1100; }
  }
  const setGhost = (m, x) => { const tr = x > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.8 * x; m.depthWrite = x < 0.5; };
  const isInterior = t => inS(t, 9, 10) || inS(t, 16);
  const _c = new THREE.Color(), GREY = new THREE.Color(0xb3b0aa), CREAM = new THREE.Color(0xefe7d3);
  on(t => {
    interior = isInterior(t);
    const sp = inS(t, 1);
    if (!sp) setSpace(false);
    if (!sp && !interior) setGolden(prog(t, T0(18) - 0.2, 1.5));
    setSpace(sp);
    space.visible = sp; if (sp) rayUpdate(t);
    lab.visible = interior;
    const outside = !interior && !sp;
    outdoor.forEach(o => (o.visible = outside));
    // --- hook: sky beam onto the empty clearing
    const hookOn = inS(t, 0);
    skyBeam.visible = hookOn || inS(t, 17); glow.visible = hookOn; rings.forEach(r => (r.visible = hookOn)); stakes.forEach(s => (s.visible = hookOn || inS(t, 2, 3)));
    if (hookOn) {
      const k = prog(t, 0.0, 0.6, ease.out);
      skyBeam.position.set(0, 0, 0); skyBeam.scale.set(lerp(0.4, 1.2, k) * (1 + 0.08 * Math.sin(t * 18)), 400, lerp(0.4, 1.2, k) * (1 + 0.08 * Math.sin(t * 18)));
      glow.scale.setScalar(lerp(1, 4.5, k) * (1 + 0.1 * Math.sin(t * 12)));
      rings.forEach((r, i) => { const ph = (t * 0.9 + i / 3) % 1; r.scale.setScalar(2 + ph * 12); r.material.opacity = 0.8 * (1 - ph); });
    }
    if (inS(t, 17)) { const tg = V3(0, TOPY + 2, 0); skyBeam.position.copy(tg); const k = prog(t, T0(17) + 0.6, 0.5); skyBeam.scale.set(0.5 * k + 0.001, 400, 0.5 * k + 0.001); }
    // sun disc in the sky (moves across in S3 and S17)
    sunDisc.visible = outside;
    let sa = 0.9;
    if (inS(t, 2, 3)) sa = lerp(0.3, 1.5, prog(t, T0(2), T1(3) - T0(2), ease.linear));
    if (inS(t, 17)) sa = lerp(0.2, 2.6, prog(t, T0(17) + 2.5, D(17) - 2.5, ease.inOut));
    const sunP = V3(Math.cos(sa) * 520, 220 + Math.sin(sa) * 240, -380);
    sunDisc.position.copy(sunP);
    // --- naive pole telescope
    const poleOn = inS(t, 2, 3);
    pole.visible = poleOn; poleSci.visible = poleOn;
    if (poleOn) {
      pole.scale.y = prog(t, T0(2) + 0.1, 0.6, ease.back) + 0.001;
      const dirS = sunP.clone().sub(V3(0, 11, 0)).normalize();
      const wob = inS(t, 3) ? prog(t, T0(3) + 1.0, 1.2) : 0;
      scope.rotation.set(0, -Math.atan2(dirS.z, dirS.x) + Math.sin(t * 9) * 0.25 * wob, Math.asin(dirS.y) + Math.sin(t * 13) * 0.2 * wob);
      pole.rotation.z = Math.sin(t * 7) * 0.05 * wob; pole.rotation.x = Math.cos(t * 6) * 0.04 * wob;
      poleSci.rotation.y = Math.sin(t * 2) * 0.5; poleSci.position.x = 1.6 + Math.sin(t * 3) * 0.3 * wob;
    }
    winds.forEach(w => { w.m.visible = (inS(t, 3) && t > T0(3) + 1.0) || inS(t, 7); if (!w.m.visible) return; const ph = (t * 0.8 + w.ph) % 1; w.m.position.set(lerp(-30, 30, ph), w.y, w.z + (inS(t, 7) ? 6 : 0)); });
    // --- tower: rises in S4; curvy from S11
    const towerOn = t >= T0(4) && !inS(t, 12, 14) || (inS(t, 14) && t > T1(14) - 0.6);
    towerG.visible = towerOn && outside;
    towerG.scale.y = inS(t, 4) ? prog(t, T0(4), 0.7, ease.out) + 0.001 : 1;
    const curvy = t < T0(11) ? 0 : prog(t, T0(11) + 0.4, D(11) - 0.8, ease.inOut);
    shell.morphTargetInfluences[0] = curvy;
    winG.visible = curvy > 0.85; wins.forEach((w, i) => kit.popScale(w, inS(t, 11) ? prog(t, T1(11) - 0.9 + (i % 6) * 0.05, 0.4, ease.back) : 1));
    porch.visible = curvy > 0.3; porch.scale.setScalar(inS(t, 11) ? prog(t, T0(11) + 1.2, 1.0, ease.back) + 0.001 : 1);
    // dome drop and open
    domeG.position.y = TOPY - 0.1 + (inS(t, 4) ? (1 - prog(t, T0(4) + 0.6, 0.6, ease.out)) * 12 : 0);
    let open = 0;
    if (inS(t, 4)) open = prog(t, T0(4) + 1.4, 0.7);
    else if (inS(t, 5)) open = 1 - prog(t, T1(5) - 0.6, 0.5);
    else if (inS(t, 17)) open = prog(t, T0(17) + 0.2, 0.7);
    else if (t >= T0(18)) open = 0.35;
    halves[0].rotation.x = open * 1.0; halves[1].rotation.x = -open * 1.0;
    mirrors.forEach((m, i) => { m.visible = open > 0.05; m.rotation.set(0.6 + Math.sin(t * 1.3 + i) * 0.25, t * 0.4 * (i ? -1 : 1), 0.4 * (i ? -1 : 1)); });
    // ghost shell for x-ray beats, lift for the twist
    const ghost = inS(t, 5) ? prog(t, T0(5) + 0.1, 0.5) : inS(t, 7) ? 1 : inS(t, 6) ? 1 - prog(t, T0(6), 0.3) : 0;
    setGhost(shellMat, ghost); drum.visible = ghost < 0.5 || inS(t, 5);
    const lift = inS(t, 6) ? prog(t, T0(6) + 0.3, 1.3, ease.inOut) * 26 : 0;
    towerG.position.set(inS(t, 7) ? Math.sin(t * 31) * 0.12 : 0, lift, 0);
    inner.visible = outside && t >= T0(5) && t < T0(8);
    stairs.visible = inner.visible && (inS(t, 6, 7));
    climbers.forEach((c, n) => { c.visible = inS(t, 7) && outside; const s = ((t - T0(7)) * 4 + n * 22) % 70; const a = s * 0.36; c.position.set(Math.cos(a) * 2.45 * 1.15, s * 0.205 + 0.06, Math.sin(a) * 2.45); c.position.y += Math.abs(Math.sin(t * 9 + n)) * 0.15; c.rotation.y = -a; });
    lens.material.emissiveIntensity = inS(t, 5) && beamLen(t) > TOPY + 1.6 - 15.6 ? 1.6 : 0.4;
    // beam down the tower
    beamV.visible = (inS(t, 5) || inS(t, 7)) && outside;
    beamV.scale.y = Math.max(0.01, beamLen(t));
    // --- lab wing + mound (S8 on)
    const wingOn = t >= T0(8);
    wing.visible = wingOn && outside;
    if (inS(t, 8)) { const k = prog(t, T0(8) + D(8) * 0.45, 1.2, ease.back); wingBody.scale.set(1, Math.max(0.01, k), 1.15); mound.scale.set(12, Math.max(0.01, 3.6 * prog(t, T0(8) + D(8) * 0.55, 1.2, ease.out)), 6.5); }
    else { wingBody.scale.set(1, 1, 1.15); mound.scale.set(12, 3.6, 6.5); }
    shimmer.forEach((s, n) => { s.m.visible = inS(t, 8) && t < T0(8) + D(8) * 0.7 && outside; if (!s.m.visible) return; const ph = (t * 0.7 + s.ph) % 1; s.m.position.set(s.x, 0.5 + ph * 9, s.z); s.m.scale.set(1 + Math.sin(t * 7 + n) * 0.2, 1, 1 + Math.cos(t * 6 + n) * 0.2); s.m.material.opacity = 0.6 * Math.sin(ph * Math.PI); });
    // --- lab interior: horizontal beam, fan, dark lines, Gus
    const hK = inS(t, 9) ? prog(t, T0(9) + 0.9, 1.7, ease.inOut) : 1;
    beamH.visible = interior; beamH.scale.x = Math.max(0.01, -GRX * hK);
    const fanK = inS(t, 9) ? prog(t, T0(9) + 2.6, 0.7, ease.out) : 1;
    fanMeshes.forEach(m => { m.visible = interior && fanK > 0.02; m.material.opacity = 0.45 * fanK; });
    bandMeshes.forEach((m, i) => { m.visible = interior && fanK > 0.02; m.scale.y = Math.max(0.01, fanK); m.material.emissiveIntensity = 0.45 + 0.15 * Math.sin(t * 5 + i); });
    flash.visible = interior && inS(t, 9) && hK > 0 && hK < 1; flash.position.set(GRX * hK, BEAMY, 0); flash.scale.setScalar(1 + 0.3 * Math.sin(t * 30));
    beamV.visible = beamV.visible || (interior && false);
    const shiftK = inS(t, 10) ? prog(t, T0(10) + 0.8, D(10) - 1.0, ease.inOut) : inS(t, 16) ? 1 : 0;
    dark.forEach((d, n) => { d.m.visible = interior && (inS(t, 10) || inS(t, 16)); d.m.position.x = d.x0 + shiftK * 0.22 + Math.sin(t * 3 + n) * 0.01; });
    sci.position.x = -12 + Math.sin(t * 0.8) * 1.5; sci.rotation.y = Math.sin(t * 1.1);
    sci2.rotation.y = Math.sin(t * 0.9 + 1) * 0.6;
    // Gus gag: hop along the bench through the colours, then step out grey
    labGus.visible = inS(t, 16);
    if (inS(t, 16)) {
      const u = (t - T0(16));
      const walk = clamp((u - 0.3) / (D(16) - 1.6));
      const xs = lerp(BX0 - 0.6, BX0 + 7 * BW + 0.9, walk);
      const hop = Math.abs(Math.sin(u * 7)) * 0.18 * (walk > 0 && walk < 1 ? 1 : 0);
      labGus.position.set(xs, 0.0 + hop, SCZ + 0.75);
      const bi = Math.floor((xs - BX0) / BW);
      const inBand = bi >= 0 && bi < 7;
      gusBase.forEach(g => { if (inBand) g.m.color.copy(g.c).lerp(_c.set(BANDS[bi]), 0.75); else g.m.color.copy(g.c); g.m.emissive.set(inBand ? BANDS[bi] : 0x000000); g.m.emissiveIntensity = inBand ? 0.25 : 0; });
      // pause + admire in each band: turn to camera (+z) briefly
      const local = inBand ? ((xs - BX0) / BW) % 1 : 0;
      const look = inBand ? Math.sin(local * Math.PI) : 0;
      const nod = walk >= 1 ? Math.max(0, Math.sin((u - (D(16) - 1.3)) * 9)) * 0.25 : 0;
      labGus.rotation.set(0, lerp(0, -1.1, look) + (walk >= 1 ? -0.9 : 0), -nod);
      labGus.userData.flap(t, false);
    } else gusBase.forEach(g => { g.m.color.copy(g.c); g.m.emissiveIntensity = 0; });
    // --- squeeze tube (S11)
    squeeze.visible = inS(t, 11) && outside;
    if (squeeze.visible) { const k = prog(t, T0(11) + 0.3, D(11) - 0.5, ease.inOut); squeeze.position.set(0, TOPY + 3.2 + (1 - k) * 4, 0); tubeBody.scale.set(1 + 0.15 * k, 1 - 0.55 * k, 1 + 0.15 * k); tubeBody.position.y = 1.5 + 4.5 * (1 - 0.55 * k); tubeBand.position.y = 1.5 + 2.2 * (1 - 0.55 * k); tubeCrimp.position.y = 1.5 + 9.0 * (1 - 0.55 * k); tubeCrimp.rotation.y = 0.3 + 0.1 * Math.sin(t * 3); }
    // --- concrete + formwork (S12-S13)
    const s12 = inS(t, 12, 13);
    conc.g.visible = s12 && outside;
    const fill = inS(t, 12) ? prog(t, T0(12) + 0.4, D(12) + 1.5, ease.linear) : prog(T0(13) - 0.001, T0(12) + 0.4, D(12) + 1.5, ease.linear);
    conc.list.forEach((m, i) => (m.visible = i / RN < fill * 0.7));
    planks.forEach((p, n) => {
      p.m.visible = s12 && outside; if (!p.m.visible) return;
      const kin = prog(t, T0(12) + 0.05 + p.tier * 0.12 + p.ph * 0.2, 0.35, ease.back);
      const ft = t - (T0(13) + 0.5 + (3 - p.tier) * 0.25 + p.ph * 0.5);
      const pos = p.p0.clone(); if (kin < 1) pos.y += (1 - kin) * 6;
      p.m.position.copy(pos); p.m.rotation.set(0, -p.a + Math.PI / 2, 0); p.m.rotateX(-Math.atan(p.slope));
      if (inS(t, 13) && ft > 0) { const g = Math.min(ft, 1.6); p.m.position.add(V3(p.vx * g, -Math.min(p.p0.y - 0.2, 9 * g * g), p.vz * g)); p.m.rotateX(p.spin * g * 0.3); p.m.rotateZ(p.spin * g * 0.2); }
      if (inS(t, 13) && ft < 0 && ft > -0.6) p.m.rotateZ(Math.sin(t * 40 + n) * 0.06);
    });
    craneC.group.visible = s12 && outside; bucket.visible = craneC.group.visible;
    const bp = V3(lerp(-3, 1.5, Math.sin(t * 0.8) * 0.5 + 0.5), TOPY + 7, inS(t, 13) ? 4 + prog(t, T0(13) + 0.3, 1) * 8 : 0);
    if (bucket.visible) { craneC.aim(bp.x, bp.y + 1.1, bp.z); bucket.position.copy(bp); bucket.rotation.z = inS(t, 13) ? Math.sin(t * 4) * 0.4 : 0.2; }
    stream.visible = inS(t, 12) && outside; stream.position.copy(bp).add(V3(0, -1, 0)); stream.scale.set(1.6 + Math.sin(t * 20) * 0.1, Math.max(0.01, bp.y - 1 - fill * 0.7 * TOPY), 1.6);
    sacks.forEach((m, n) => { m.visible = s12 && outside; const k = inS(t, 13) ? prog(t, T0(13) + 1.4 + n * 0.12, 0.3) : 0; m.scale.set(1 + 0.3 * k, Math.max(0.08, 1 - 0.85 * k), 1 + 0.2 * k); });
    // --- brick + render (S14)
    const s14 = inS(t, 14) && outside;
    brick.g.visible = s14; rend.g.visible = s14;
    const bk = prog(t, T0(14) + 0.1, D(14) * 0.5, ease.linear), rk = prog(t, T0(14) + D(14) * 0.5, D(14) * 0.42, ease.linear);
    brick.list.forEach((m, i) => { const k = clamp((bk * RN - i) * 1.0); m.visible = k > 0; m.scale.y = 1; });
    rend.list.forEach((m, i) => (m.visible = i / RN < rk));
    masons.forEach((m, n) => { m.visible = s14; const a = n * 1.6 + t * 0.6; const y = Math.min(bk, 1) * TOPY * 0.9; const r = rB(y) * 1.0 + 0.9; m.position.set(Math.cos(a) * r * SX, n % 2 ? 0 : 0, Math.sin(a) * r); m.position.y = 0; });
    // --- cracks, damp, scaffold (S15)
    const s15 = inS(t, 15) && outside;
    cracks.forEach(c => { const k = s15 ? prog(t, T0(15) + 0.2 + c.ph * 1.6, 0.6, ease.out) * (1 - prog(t, T0(15) + D(15) * 0.62 + c.ph * 0.8, 0.5)) : 0; c.g.visible = k > 0.01; c.m.scale.x = c.len * Math.max(0.01, k); });
    damps.forEach(d => { const k = s15 ? prog(t, T0(15) + 0.8 + d.ph, 0.8) * (1 - prog(t, T0(15) + D(15) * 0.62 + d.ph * 0.5, 0.5)) : 0; d.m.visible = k > 0.01; d.m.scale.set(d.s.x * k, d.s.y * k, 0.05); });
    scaff.visible = s15; scaff.scale.y = s15 ? Math.max(0.01, prog(t, T0(15) + D(15) * 0.35, 1.0, ease.out)) : 1;
    fixers.forEach((f, n) => { f.visible = s15 && t > T0(15) + D(15) * 0.5; const a = 0.4 + n * 0.5 + Math.sin(t + n) * 0.2; const y = 2 + n * 4.4; f.position.set(Math.cos(a) * (SR - 0.4) * 1.25, y + 0.05, Math.sin(a) * (SR - 0.4)); f.rotation.y = -a; });
    // --- finale crowd + end Gus
    crowdF.forEach((p, n) => { p.visible = t >= T0(17) && outside; p.rotation.y = Math.PI / 2 + Math.sin(t * 2 + n) * 0.4; p.position.y = inS(t, 17) && t > T0(17) + 1.2 ? Math.abs(Math.sin(t * 8 + n)) * 0.35 : 0; });
    gusEnd.visible = t >= T0(19) - 0.05;
    if (gusEnd.visible) {
      gusEnd.position.copy(GEND); const bob = (t * 1.7) % 1; gusEnd.position.y = (bob < 0.15 ? Math.sin(bob / 0.15 * Math.PI) * 0.1 : 0);
      gusEnd.userData.flap(t, false);
    }
  });
  function beamLen(t) {
    if (inS(t, 5)) return (TOPY + 1.6 - BEAMY) * prog(t, T0(5) + 0.4, D(5) * 0.7, ease.inOut);
    return TOPY + 1.6 - BEAMY;
  }

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  // S0 hook: fast rise between pines to the clearing where sunlight slams down
  dir.follow(0, (t, u) => {
    const k = u < 0.8 ? 0.9 * u / 0.8 : 0.9 + 0.1 * ease.out((u - 0.8) / 0.2);
    const p = hookAt(k), rise = sm((u - 0.72) / 0.28);
    const pos = V3(p.x + Math.sin(t * 2.3) * 0.3, H(p.x, p.z) + 2.0 + rise * 15 + Math.sin(t * 4.1) * 0.12, p.z);
    const la = hookAt(Math.min(1, k + 0.12)), lk = V3(la.x, H(la.x, la.z) + 2.5, la.z).lerp(V3(0, 5, 0), rise);
    return { pos: pos.toArray(), look: lk.toArray() };
  });
  // S1 space: fly alongside the stretching ray
  dir.follow(T0(1), (t, u) => {
    const x = lerp(-10, 150, ease.cruise(u));
    return { pos: [x - 22, 3000 + lerp(16, 8, u), lerp(62, 46, u)], look: [x + 18, 3000, 0] };
  });
  // S2-S3 telescope on a pole: orbit close to the head
  dir.follow(T0(2), (t, u) => {
    const k = clamp((t - T0(2)) / (T1(3) - T0(2))), a = lerp(0.2, 3.9, k), d = lerp(13, 8.5, k);
    return { pos: [Math.cos(a) * d, lerp(3, 12.5, sm(k * 1.5)), Math.sin(a) * d], look: [0, lerp(7, 11, k), 0] };
  });
  // S4 tower rises, dome drops and opens
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 24, radius2: 13, height: 6, height2: 21, a0: 0.4, a1: 2.4, lookY: 14 }, push: 0, drift: 0 });
  // S5 follow the beam down the ghost tower
  dir.follow(T0(5), (t, u) => {
    const y = TOPY + 1.6 - beamLen(t), a = lerp(0.5, 2.1, u);
    return { pos: [Math.sin(a) * 16, y + 4, Math.cos(a) * 16], look: [0, y, 0] };
  });
  // S6-S7 shell lifts off; orbit close to the wooden tower and the climbers
  dir.follow(T0(6), (t, u) => {
    const k = clamp((t - T0(6)) / (T1(7) - T0(6))), a = lerp(-0.3, 1.8, k), d = lerp(15, 9.5, k), y = lerp(13, 6, k);
    return { pos: [Math.sin(a) * d * 1.1, y, Math.cos(a) * d], look: [0, lerp(10, 6, k), 0] };
  });
  // S8 shimmer, then the lab sinks under its mound (west side)
  dir.add({ t0: T0(8), orbit: { center: [-11, 0, 0], radius: 26, radius2: 17, height: 9, height2: 4, a0: 0.2, a1: -1.3, lookY: 3 }, push: 0, drift: 0 });
  // S9 inside the lab: chase the beam front along the bench line
  dir.follow(T0(9), (t, u) => {
    const hK = prog(t, T0(9) + 0.9, 1.7, ease.inOut), fx = GRX * hK;
    if (u < 0.58) return { pos: [Math.min(-1.5 - 2 * u, fx + 5), 1.9, 3.1], look: [fx - 1, BEAMY, -0.6] };
    const k = sm((u - 0.58) / 0.42);
    return { pos: [lerp(GRX + 5, -14.5, k), lerp(1.9, 2.0, k), lerp(3.1, 3.4, k)], look: [lerp(GRX - 1, -19.5, k), lerp(BEAMY, 0.9, k), lerp(-0.6, -3.2, k)] };
  });
  // S10 close on the spectrum
  dir.add({ t0: T0(10), from: { pos: [-21.5, 1.6, -0.6], look: [-19.5, 0.5, SCZ] }, to: { pos: [-17.2, 1.0, -1.9], look: [-17.8, 0.5, SCZ] }, push: 0.04, drift: 0.15 });
  // S11 the tube squeezes the curvy shell
  dir.add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 30, radius2: 21, height: 18, height2: 8, a0: -0.2, a1: 2.0, lookY: 11 }, push: 0, drift: 0 });
  // S12-S13 formwork + concrete, then it all falls apart
  dir.follow(T0(12), (t, u) => {
    const k = clamp((t - T0(12)) / (T1(13) - T0(12))), a = lerp(0.1, 2.7, k), d = lerp(18, 25, k);
    return { pos: [Math.cos(a) * d * 1.1, lerp(14, 8, k), Math.sin(a) * d], look: [0, lerp(8, 5, k), 0] };
  });
  // S14 rise with the brick and render courses
  dir.follow(T0(14), (t, u) => {
    const y = lerp(3, 15, ease.cruise(u)), a = lerp(2.7, 0.9, u);
    return { pos: [Math.cos(a) * 25, y + 4, Math.sin(a) * 22], look: [0, y - 1, 0] };
  });
  // S15 cracks, damp, scaffold
  dir.add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 17, radius2: 26, height: 5, height2: 13, a0: -0.5, a1: 0.9, lookY: 7 }, push: 0, drift: 0 });
  // S16 Gus on the bench
  dir.follow(T0(16), (t, u) => {
    const gx = labGus.position.x;
    return { pos: [gx + lerp(1.6, 0.6, u), 0.75, SCZ + 3.4], look: [gx + 0.2, 0.25, SCZ + 0.5] };
  });
  // S17 the dome opens and sunlight pours in; crowd cheers
  dir.add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 25, radius2: 17, height: 2, height2: 4, a0: 1.9, a1: 0.5, lookY: 12 }, push: 0, drift: 0 });
  // S18 golden hero orbit
  dir.add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 46, radius2: 33, height: 8, height2: 14, a0: 2.3, a1: 0.6, lookY: 13 }, push: 0, drift: 0 });
  // S19 Gus in front of the entrance, camera glides in alongside
  dir.follow(T0(19), (t, u) => {
    const a = lerp(1.6, 0.3, u), d = lerp(7.2, 6.9, u), c = GEND.clone().add(V3(0, 0.6, 0));
    const pos = V3(c.x + Math.cos(a) * d, c.y + 1.7, c.z + Math.sin(a) * d);
    const look = c.clone().add(V3(-0.2, 1.45, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wordIn(0, /^test/i), wordIn(1, /^red/i), wordIn(3, /^wobble/i), wordIn(4, /^two/i), wordIn(5, /^sixty/i), T0(6) + 1.0, wordIn(8, /^mound/i), T0(9) + 2.6, wordIn(10, /^red/i), T0(11) + 0.5, wordIn(13, /^impossible/i), wordIn(15, /^nineteen/i), wordIn(15, /^twenty/i), T1(16) - 1.2, wordIn(17, /^nineteen/i), T0(18) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sun follows the camera, HUD overlays, bubbles, Gus faces the camera
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 30), g = prog(t, T0(18) - 0.2, 1.5);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(120 + 100 * g, 200 - 130 * g, 140));
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.4, ease.back) : 0));
    if (gusEnd.visible) {
      const toCam = cam.position.clone().sub(gusEnd.position); gusEnd.rotation.set(0, Math.atan2(-toCam.z, toCam.x) + 0.38 + Math.sin(t * 1.5) * 0.06, 0);
    }
    if (inS(t, 16) && t > T1(16) - 1.3) {
      _h.set(0.7 * 0.55, 1.3 * 0.55, 0).add(labGus.getWorldPosition(V3(0, 0, 0))).project(cam);
      placeHud(greyBub, cam, _h.x * 0.5625 + 0.05, Math.max(_h.y + 0.05, 0.3), 0.11, prog(t, T1(16) - 1.3, 0.4, ease.back));
    } else greyBub.visible = false;
    if (t >= T0(19) + 0.35) {
      _h.set(0.75 * 0.62, 1.2 * 0.62, 0).add(gusEnd.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.12, -0.41, 0.09, prog(t, T0(19) + 0.35, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const update = t => updaters.forEach(f => f(t));
  if (DEBUG) {
    const ASPECT = 9 / 16, realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / ASPECT));
    for (let t = T0(19); t < END; t += 0.1) {
      update(t); dir.apply(t);
      if (Math.abs(t - T0(19) - 0.1) < 0.05 || t + 0.1 >= END) {
        const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        gusEnd.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gusEnd); const c = [];
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) c.push(V3(x, y, z).project(camera));
        const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
        console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}% centre ${((yt + yb) * 50).toFixed(0)}%`);
        camera.fov = lf; camera.updateProjectionMatrix();
      }
    }
    checkLabels(scene, camera, update, dir, 0, END, 0.2);
  }

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: 0.3, type: 'thud' }, { t: T0(4) + 1.2, type: 'thud' }, { t: T0(9) + 2.6, type: 'ding' }, { t: T0(13) + 1.0, type: 'thud' }, { t: T1(16) - 1.3, type: 'pop' }, { t: T0(17) + 0.6, type: 'ding' }, { t: T0(18) + 0.4, type: 'ding' }, { t: T0(19) + 0.35, type: 'pop' });
  return { director: dir, update, sfx };
}

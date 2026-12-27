// Ain Dubai — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Axes: wheel plane = XY, axle along Z, wheel centre above the origin. The island is north (z > -90);
// the channel is z in [-430, -90]; the mainland skyline is south (z < -430).
import { withFollow, placeHud, toScreen, bandGuard, setRod, unitRod, instRods, instMesh, canvasTex, facadeTex, block, tug, barge, speedboat, bicycle, palm } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const between = (t, a, b) => t >= a && t < b;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, fb, after = 0) => { const w = W.find(x => x.s >= after && re.test(x.w)); return w ? w.s : fb; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAU = Math.PI * 2;

  // big scale: push fog back, widen the shadow box
  scene.fog.near = 650; scene.fog.far = 2600;
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 10, far: 1200 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 1.0;

  // ---------------- constants ----------------
  const WY = -1.5;                         // sea surface
  const HUBY = 130, R = 112, RC = 119;     // hub height, rim radius, cabin-centre radius (top of cabins ~ 250 m)
  const NC = 48, NCAB = 192, SEG = 8;
  const FL = 8;                            // hub flange offset along the axle

  // ---------------- sea, island, mainland ----------------
  const waterTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(41);
    for (let n = 0; n < 140; n++) { g.strokeStyle = r() < 0.5 ? 'rgba(20,70,110,0.45)' : 'rgba(255,255,255,1)'; g.lineWidth = 3 + r() * 5; const x = r() * w, y = r() * h, l = 20 + r() * 45; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); }
  }, [140, 140]);
  const waterMat = kit.mat(0x3fa6c9, { unique: true, roughness: 0.35, metalness: 0.1 }); waterMat.map = waterTex;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = WY; water.receiveShadow = true; scene.add(water);
  on(t => waterTex.offset.set(t * 0.03, t * 0.01));

  const paveTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e9dfca'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#dccfb4' : '#f1e8d6'; g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
  }, [160, 160]);
  const paveMat = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9 });
  const island = new THREE.Mesh(new THREE.CylinderGeometry(360, 366, 8, 72), [new THREE.MeshStandardMaterial({ color: 0xcdbf9f, roughness: 0.9 }), paveMat, paveMat]);
  island.position.set(40, -4, 270); island.receiveShadow = true; scene.add(island);
  const beachRing = new THREE.Mesh(new THREE.RingGeometry(350, 362, 72), kit.mat(0xf0e2bf)); beachRing.rotation.x = -Math.PI / 2; beachRing.position.set(40, 0.05, 270); scene.add(beachRing);
  // plaza around the wheel + promenade road
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(95, 48), kit.mat(0xd7d2c8)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.08, -5); plaza.receiveShadow = true; scene.add(plaza);
  kit.box(scene, [900, 0.12, 12], 0x6d7278, [40, 0, 115]);
  for (let x = -380; x <= 460; x += 8) kit.box(scene, [3.5, 0.14, 0.4], 0xffffff, [x, 0.02, 115]);
  // mainland + beach
  kit.box(scene, [5000, 4, 1600], 0xd9cfb8, [0, -4, -1240]);
  kit.box(scene, [5000, 0.2, 40], 0xf2e4c0, [0, 0, -455]);
  kit.box(scene, [5000, 0.2, 14], 0x6d7278, [0, 0, -490]);

  // skyline (towers with window textures)
  const texA = facadeTex({ seed: 3, floors: 8 }), texB = facadeTex({ seed: 9, wall: '#c9d3dc', glass: '#3e6587', floors: 8 }), texC = facadeTex({ seed: 5, wall: '#efe7d6', glass: '#5b88a8', bays: 3, floors: 8 });
  const rC = rng(77);
  for (let x = -900; x <= 900; x += 46) for (let z = -520; z >= -900; z -= 60) {
    if (rC() < 0.25) continue;
    const near = z > -600 ? 1 : 0.8, h = (60 + Math.pow(rC(), 1.4) * 200) * near, w = 22 + rC() * 14;
    block(scene, kit, [w, h, w], [x + rC() * 10, 0, z + rC() * 10], [texA, texB, texC][Math.floor(rC() * 3)]);
  }
  // island low-rise (keep clear around the wheel)
  const rI = rng(12);
  for (let x = -260; x <= 360; x += 40) for (let z = 150; z <= 520; z += 44) {
    if (rI() < 0.3 || Math.hypot(x - 40, z - 270) > 330) continue;
    const h = 18 + rI() * 34;
    block(scene, kit, [26, h, 30], [x, 0, z], [texA, texC][Math.floor(rI() * 2)], { story: 12 });
  }
  for (const [x, z] of [[-220, 40], [-260, 90], [230, 30], [280, 70], [190, 80]]) block(scene, kit, [30, 22 + rI() * 15, 30], [x, 0, z], texC, { story: 12 });

  // palms on the promenade and plaza
  const rP = rng(5);
  for (let x = -300; x <= 380; x += 13) { if (Math.abs(x) < 16) continue; const z = -78 + Math.max(0, Math.abs(x - 40) - 280) * 0.8; palm(kit, scene, [x, 0, z + rP() * 2], 8 + rP() * 4, x); }
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; palm(kit, scene, [Math.cos(a) * 92, 0, -5 + Math.sin(a) * 92], 9 + rP() * 3, k); }
  for (let x = -300; x <= 380; x += 20) palm(kit, scene, [x + 6, 0, 104], 8 + rP() * 3, x * 0.7);

  // bridge to the mainland (x = 300) with traffic
  const BX = 300;
  kit.box(scene, [22, 1.8, 400], 0xd6d0c4, [BX, 8, -250]);
  kit.box(scene, [22.4, 1.2, 400], 0x5b6168, [BX, 9.6, -250]);
  for (let z = -420; z <= -90; z += 55) kit.box(scene, [16, 10, 5], 0xc9c2b4, [BX, WY - 1, z]);
  const bridgeCars = [];
  for (let n = 0; n < 18; n++) { const c = kit.car(scene, [BX + (n % 2 ? 4 : -4), 10.2, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI / 2 : -Math.PI / 2); bridgeCars.push({ c, z0: n * 23, dir: n % 2 ? -1 : 1 }); }
  on(t => bridgeCars.forEach(b => { b.c.position.z = -440 + (((b.z0 + b.dir * t * 16) % 400) + 400) % 400; }));
  const roadCars = [];
  for (let n = 0; n < 22; n++) { const c = kit.car(scene, [0, 0.1, 115 + (n % 2 ? 3 : -3)], P.cars[(n + 3) % P.cars.length], n % 2 ? Math.PI : 0); roadCars.push({ c, x0: n * 41, dir: n % 2 ? -1 : 1 }); }
  const mainCars = [];
  for (let n = 0; n < 30; n++) { const c = kit.car(scene, [0, 0.1, -490 + (n % 2 ? 3 : -3)], P.cars[(n + 1) % P.cars.length], n % 2 ? Math.PI : 0); mainCars.push({ c, x0: n * 60, dir: n % 2 ? -1 : 1 }); }
  on(t => { roadCars.forEach(b => { b.c.position.x = -380 + (((b.x0 + b.dir * t * 13) % 840) + 840) % 840; }); mainCars.forEach(b => { b.c.position.x = -900 + (((b.x0 + b.dir * t * 15) % 1800) + 1800) % 1800; }); });

  // people on the promenade and plaza
  const walkers = [];
  for (let n = 0; n < 90; n++) { const p = kit.person(scene, [0, 0, -84 + (n % 6) * 1.3]); walkers.push({ p, x0: (n * 37) % 500, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) }); }
  on(t => walkers.forEach((w, n) => { w.p.position.x = -250 + (((w.x0 + w.v * t) % 500) + 500) % 500; w.p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.08; }));
  const plazaCrowd = kit.crowd(scene, 70, [-60, -70, 60, -30], 0, 4);
  on(t => plazaCrowd.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; }));

  // boats in the channel (lanes along x)
  const boats = [];
  [[-140, 16, 0], [-200, -12, 1], [-260, 20, 2], [-330, -15, 3], [-380, 14, 4], [-170, -18, 5], [-300, 11, 6]].forEach(([z, v, n]) => {
    const g = n % 3 === 1 ? tug(kit, scene, [0xe86a5c, 0x4f8fd6][n % 2]) : speedboat(kit, scene, 0xffffff, [0x2f6fb0, 0xe8402f, 0x2f9c6a][n % 3]);
    boats.push({ g, z, v, x0: n * 150 });
  });
  on(t => boats.forEach(b => { const x = -700 + (((b.x0 + b.v * t) % 1400) + 1400) % 1400; b.g.position.set(x, WY + 1.2 + Math.sin(t * 2 + b.x0) * 0.15, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // ---------------- hook props: marker buoys lining a fast lane, racing speedboats, the 250 m pole ----------------
  const HX = -40;                                     // hook lane runs along z at x = HX
  const buoys = [];
  const buoyGeo = new THREE.SphereGeometry(1.1, 10, 8);
  for (let z = -440; z <= -95; z += 9) for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g);
    const b = new THREE.Mesh(buoyGeo, kit.mat((buoys.length >> 1) % 2 ? 0xffffff : 0xe8402f)); b.castShadow = true; g.add(b);
    kit.box(g, [0.25, 2.6, 0.25], 0x333333, [0, 0.6, 0]); kit.box(g, [0.9, 0.9, 0.9], (buoys.length >> 1) % 2 ? 0xe8402f : 0xf2b632, [0, 3.0, 0]);
    g.position.set(HX + s * 9, WY + 0.3, z); buoys.push(g);
  }
  const racers = [speedboat(kit, scene, 0xffffff, 0xe8402f), speedboat(kit, scene, 0xf2c14e, 0x2d3a46), speedboat(kit, scene, 0xffffff, 0x2f6fb0)];
  const poleTex = canvasTex(16, 256, (g) => { for (let j = 0; j < 16; j++) { g.fillStyle = j % 2 ? '#ffffff' : '#e8402f'; g.fillRect(0, j * 16, 16, 16); } }, [1, 1]);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ map: poleTex, roughness: 0.6 }));
  pole.castShadow = true; scene.add(pole);

  // ---------------- the wheel ----------------
  const white = kit.mat(0xf4f4f0, { unique: true, roughness: 0.5 });
  const steelM = kit.mat(0xb9c0c6, { unique: true, roughness: 0.45, metalness: 0.2 });
  const wheel = new THREE.Group(); wheel.position.set(0, HUBY, 0); scene.add(wheel);    // spins about z
  // rim: 8 truss sections (two outer tubes + inner tube + bracing)
  const rimSegs = [], segMats = [];
  const arcOuter = new THREE.TorusGeometry(R, 1.1, 6, 24, TAU / SEG + 0.003), arcInner = new THREE.TorusGeometry(R - 6, 0.9, 6, 24, TAU / SEG + 0.003);
  for (let k = 0; k < SEG; k++) {
    const g = new THREE.Group(); g.rotation.z = k * TAU / SEG; wheel.add(g);
    const m = kit.mat(0xf4f4f0, { unique: true, roughness: 0.5, emissive: 0xff5a1f, emissiveIntensity: 0 }); segMats.push(m);
    for (const z of [-2.6, 2.6]) { const a = new THREE.Mesh(arcOuter, m); a.position.z = z; a.castShadow = true; g.add(a); }
    const inn = new THREE.Mesh(arcInner, m); inn.castShadow = true; g.add(inn);
    const br = instRods(g, 36, 0.4, m, 5, true);
    for (let q = 0; q < 12; q++) {
      const a0 = (q / 12) * TAU / SEG, a1 = ((q + 0.5) / 12) * TAU / SEG;
      const o = s => V3(Math.cos(a0) * R, Math.sin(a0) * R, s * 2.6), i1 = V3(Math.cos(a1) * (R - 6), Math.sin(a1) * (R - 6), 0);
      br.userData.set(q * 3, o(-1), i1); br.userData.set(q * 3 + 1, o(1), i1); br.userData.set(q * 3 + 2, o(-1), o(1));
    }
    rimSegs.push(g);
  }
  // classic girders (naive wheel): chunky radial beams + chords
  const girders = new THREE.Group(); wheel.add(girders);
  const girM = kit.mat(0x8f969e, { unique: true, roughness: 0.6 });
  const girList = [];
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU;
    for (const z of [-5, 5]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), girM); m.castShadow = true;
      m.position.set(Math.cos(a) * (R / 2 + 3), Math.sin(a) * (R / 2 + 3), z * 0.6); m.rotation.z = a; m.scale.set(R - 10, 2.6, 2.6); girders.add(m); girList.push(m);
    }
    const b = Math.PI / 16, rr = R * 0.55, c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), girM); c.castShadow = true;
    c.position.set(Math.cos(a + b) * rr * Math.cos(b), Math.sin(a + b) * rr * Math.cos(b), 0); c.rotation.z = a + b + Math.PI / 2; c.scale.set(2 * rr * Math.sin(b), 2.2, 2.2); girders.add(c); girList.push(c);
  }
  // 192 spoke cables: 96 per hub flange, interleaved like a bicycle wheel
  const cableM = kit.mat(0x30363c, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0, roughness: 0.4 });
  const cables = instRods(wheel, NCAB, 0.32, cableM, 5);
  const cabA = k => k / NCAB * TAU;
  const cabEnds = k => { const s = k % 2 ? 1 : -1, a = cabA(k); return [V3(Math.cos(a) * 9.5, Math.sin(a) * 9.5, s * FL), V3(Math.cos(a) * (R - 6.5), Math.sin(a) * (R - 6.5), s * 0.8)]; };
  let lastCab = -1, lastHide = -2;
  const setCables = (k, hide = -1) => {
    const key = Math.round(k * 200); if (key === lastCab && hide === lastHide) return; lastCab = key; lastHide = hide;
    for (let i = 0; i < NCAB; i++) { const [A, B] = cabEnds(i); cables.userData.set(i, A, B, i === hide ? 0 : clamp(k * 1.5 - (i % 24) * 0.02)); }
  };
  // capsule brackets
  const brackets = instRods(wheel, NC, 0.5, white, 6, true);
  // temporary yellow spokes (construction)
  const tempM = kit.mat(P.crane, { unique: true });
  const temps = [];
  for (let k = 0; k < SEG; k++) {
    const a = (k + 0.5) * TAU / SEG, g = new THREE.Group(); wheel.add(g);
    for (const s of [-1, 1]) { const m = unitRod(g, 1.6, tempM, 6); setRod(m, V3(0, 0, s * 9), V3(Math.cos(a) * (R - 5), Math.sin(a) * (R - 5), s * 2)); }
    for (let q = 1; q < 6; q++) { const f = q / 6, m = unitRod(g, 0.7, tempM, 5); setRod(m, V3(Math.cos(a) * (R - 5) * f, Math.sin(a) * (R - 5) * f, -9 * (1 - f) - 2 * f), V3(Math.cos(a) * (R - 5) * (f + 0.08), Math.sin(a) * (R - 5) * (f + 0.08), 9 * (1 - f) + 2 * f)); }
    g.userData.a = a; temps.push(g);
  }

  // hub + spindle (static, carried by barge and cranes during construction)
  const hubAsm = new THREE.Group(); scene.add(hubAsm);
  const spin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 44, 18), steelM); spin.rotation.x = Math.PI / 2; spin.castShadow = true; hubAsm.add(spin);
  const hubC = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 18, 24), white); hubC.rotation.x = Math.PI / 2; hubC.castShadow = true; hubAsm.add(hubC);
  for (const z of [-FL, FL]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 1.4, 28), steelM); f.rotation.x = Math.PI / 2; f.position.z = z; f.castShadow = true; hubAsm.add(f); }
  for (const z of [-21, 21]) { const f = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 3), white); f.position.z = z; f.castShadow = true; hubAsm.add(f); }
  { const anc = instMesh(hubAsm, new THREE.BoxGeometry(1, 1, 1), kit.mat(0x2f353b), 192 + 96, false); let n = 0;
    for (const z of [-FL, FL]) for (let k = 0; k < 96; k++) { const a = k / 96 * TAU; anc.userData.put(n++, Math.cos(a) * 10.2, Math.sin(a) * 10.2, z + Math.sign(z) * 0.9, 0.7, 0.7, 0.9); }
    for (let k = 0; k < 96; k++) { const a = k / 96 * TAU, z = (k % 4 - 1.5) * 3.6; anc.userData.put(n++, Math.cos(a) * 7.05, Math.sin(a) * 7.05, z, 0.35, 0.35, 2.2); } }

  // four legs = two leg pairs (one pair each side of the rim)
  const legs = new THREE.Group(); scene.add(legs);
  const legM = kit.mat(0xf1f1ec, { unique: true, roughness: 0.5 });
  for (const sz of [-1, 1]) {
    const apex = V3(0, HUBY, sz * 21);
    for (const sx of [-1, 1]) {
      const foot = V3(sx * 72, 0, sz * 58);
      const g = new THREE.CylinderGeometry(2.2, 3.6, 1, 10); g.translate(0, 0.5, 0);
      const m = new THREE.Mesh(g, legM); m.castShadow = true; legs.add(m); setRod(m, foot, apex);
      kit.box(legs, [12, 3, 12], 0xcfc8b8, [foot.x, 0, foot.z]);
    }
    const t1 = unitRod(legs, 1.1, legM, 8); setRod(t1, V3(-72 * 0.55, HUBY * 0.45, sz * (58 * 0.55 + 21 * 0.45)), V3(72 * 0.55, HUBY * 0.45, sz * (58 * 0.55 + 21 * 0.45)));
  }

  // 48 cabins: instanced glass shells, frames, floors, roof fairings, riders. Kept level.
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false, emissive: 0x2a8fd0, emissiveIntensity: 0 });
  const shells = instMesh(scene, new THREE.SphereGeometry(1, 18, 12), glassM, NC, false);
  const rings = instMesh(scene, new THREE.TorusGeometry(1, 0.07, 6, 20), kit.mat(0xf6f6f2), NC * 2);
  const floors = instMesh(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xdcdcdc), NC);
  const roofs = instMesh(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xe9e9e4), NC);
  const riderB = instMesh(scene, new THREE.CylinderGeometry(0.22, 0.3, 1.25, 7), kit.mat(P.person), NC * 3, false);
  const riderH = instMesh(scene, new THREE.SphereGeometry(0.2, 8, 6), kit.mat(P.person), NC * 3, false);
  const ringQ = new THREE.Quaternion();

  // wheel spin θ(t): piecewise-constant speed, integrated in closed form
  const SPD = [[0, 0.05], [T0(3), 0.035], [T0(6), 0], [T0(11), 0.03], [T0(12), 0.045], [T0(14) + 2.6, 0], [T0(16), 0.04], [T0(18), 0.055]];
  const theta = t => { let a = 0; for (let i = 0; i < SPD.length; i++) { const s0 = SPD[i][0], s1 = SPD[i + 1] ? SPD[i + 1][0] : 1e9; if (t <= s0) break; a += SPD[i][1] * (Math.min(t, s1) - s0); } return a; };
  const capAng = (i, t) => i / NC * TAU + theta(t);
  const capWorld = (i, t) => { const a = capAng(i, t); return V3(RC * Math.cos(a), HUBY + RC * Math.sin(a), 0); };
  const idxNear = (deg, t) => { let best = 0, bd = 1e9; for (let i = 0; i < NC; i++) { let d = ((capAng(i, t) - deg * Math.PI / 180) % TAU + TAU) % TAU; d = Math.min(d, TAU - d); if (d < bd) { bd = d; best = i; } } return best; };
  for (let i = 0; i < NC; i++) { const a = i / NC * TAU; brackets.userData.set(i, V3(Math.cos(a) * (R + 1), Math.sin(a) * (R + 1), 0), V3(Math.cos(a) * (RC - 2.2), Math.sin(a) * (RC - 2.2), 0), 1); }
  const putCabin = (i, p, k) => {
    const s = Math.max(0.0001, k);
    shells.userData.put(i, p.x, p.y, p.z, 2.5 * s, 2.3 * s, 4.6 * s);
    for (const [q, z] of [[0, -2.6], [1, 2.6]]) { const m = new THREE.Matrix4().compose(V3(p.x, p.y, p.z + z * s), ringQ, V3(2.3 * s, 2.15 * s, 2.3 * s)); rings.setMatrixAt(i * 2 + q, m); }
    rings.instanceMatrix.needsUpdate = true;
    floors.userData.put(i, p.x, p.y - 1.45 * s, p.z, 3.8 * s, 0.25 * s, 7.6 * s);
    roofs.userData.put(i, p.x, p.y + 2.2 * s, p.z, 1.0 * s, 0.4 * s, 3.2 * s);
    for (let n = 0; n < 3; n++) { const x = p.x + (n - 1) * 0.6 * s, z = p.z + (-2 + n * 1.9) * s, y = p.y - 1.33 * s; riderB.userData.put(i * 3 + n, x, y + 0.5 * s, z, 0.75 * s); riderH.userData.put(i * 3 + n, x, y + 1.15 * s, z, 0.75 * s); }
  };

  // ---------------- construction props ----------------
  // hub barge + tug, yard quay on the mainland side
  const hubBarge = barge(kit, scene, 64, 54);
  const pushTug = tug(kit, hubBarge, 0xe86a5c); pushTug.position.set(-42, 0, 0);
  const yard = new THREE.Group(); scene.add(yard);
  kit.box(yard, [200, 3, 40], 0xbdb6a8, [-190, -1.5, -455]);
  const yardWorkers = kit.crowd(yard, 18, [-215, -448, -165, -440], 1.5, 8);
  const yardTrucks = []; for (let n = 0; n < 4; n++) yardTrucks.push(kit.car(yard, [-230 + n * 18, 1.5, -444], 0xf2b632, 0));
  const BARGE = t => {   // barge pose: waits at the yard (S6), crosses the channel (S7), holds at the quay (S8)
    const a = V3(-190, WY + 2.4, -405), b = V3(0, WY + 2.4, -122);
    const k = prog(t, T0(7) - 0.3, D(7) + 0.4, ease.inOut);
    return a.clone().lerp(b, k).add(V3(0, Math.sin(t * 1.6) * 0.2, 0));
  };
  // two giant cranes on the quay: a ring crane (west) and a crawler crane (east)
  const cranes = new THREE.Group(); scene.add(cranes);
  const yel = kit.mat(P.crane, { unique: true });
  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(26, 2.4, 6, 40), kit.mat(0x5b6168)); ringBase.rotation.x = Math.PI / 2; ringBase.position.set(-58, 2.4, -60); cranes.add(ringBase);
  kit.box(cranes, [24, 14, 16], 0xd9d4cb, [-58, 0, -32]);
  kit.box(cranes, [34, 7, 10], 0x3a3f47, [56, 0, -66]); kit.box(cranes, [34, 7, 10], 0x3a3f47, [56, 0, -42]); kit.box(cranes, [20, 10, 18], yel.color.getHex(), [56, 7, -54]);
  const booms = [];
  for (const [bx, bz] of [[-58, -60], [56, -54]]) {
    const g = new THREE.Group(); cranes.add(g);
    const chords = [0, 1, 2, 3].map(() => unitRod(g, 0.9, yel, 6));
    const lace = instRods(g, 40, 0.35, yel, 4);
    const cab = [0, 1].map(() => unitRod(g, 0.25, kit.mat(0x222222), 4, false));
    booms.push({ g, base: V3(bx, 8, bz), chords, lace, cab });
  }
  const setBoom = (b, tip, hook) => {
    const base = b.base, dir = tip.clone().sub(base), side = new THREE.Vector3(0, 1, 0).cross(dir).normalize().multiplyScalar(2.6), up = side.clone().cross(dir).normalize().multiplyScalar(2.6);
    const off = [side.clone().add(up), side.clone().sub(up), side.clone().negate().add(up), side.clone().negate().sub(up)];
    b.chords.forEach((c, i) => setRod(c, base.clone().add(off[i].clone().multiplyScalar(1.6)), tip.clone().add(off[i].clone().multiplyScalar(0.4))));
    for (let q = 0; q < 40; q++) { const f0 = q / 40, f1 = (q + 1) / 40, i0 = q % 4, i1 = (q + 1) % 4;
      const p0 = base.clone().lerp(tip, f0).add(off[i0].clone().multiplyScalar(lerp(1.6, 0.4, f0))), p1 = base.clone().lerp(tip, f1).add(off[i1].clone().multiplyScalar(lerp(1.6, 0.4, f1)));
      b.lace.userData.set(q, p0, p1); }
    b.cab.forEach((c, i) => setRod(c, tip.clone().add(V3(i ? 1.5 : -1.5, 0, 0)), hook.clone().add(V3(i ? 1.5 : -1.5, 0, 0))));
  };
  const liftT = { a: T0(8) + 0.25, b: T0(8) + D(8) * 0.55, c: T1(8) - 0.15 };
  const HUBPOS = t => {
    const apex = V3(0, HUBY, 0);
    if (t < T0(6) || t >= liftT.c) return apex;
    const bp = BARGE(t).add(V3(0, 11.5, 0));
    if (t < liftT.a) return bp;
    const up = V3(0, HUBY + 22, -122);
    if (t < liftT.b) return bp.lerp(up, ease.inOut(clamp((t - liftT.a) / (liftT.b - liftT.a))));
    const k = ease.inOut(clamp((t - liftT.b) / (liftT.c - liftT.b)));
    return up.clone().lerp(V3(0, HUBY + 22, 0), k).lerp(apex, clamp(k * 1.6 - 0.6));
  };

  // sand storm streaks (S14) and the sun disc (S13)
  const sandM = new THREE.MeshBasicMaterial({ color: 0xe3c48d, transparent: true, opacity: 0.85 });
  const sand = instMesh(scene, new THREE.BoxGeometry(1, 1, 1), sandM, 260, false);
  const rS = rng(33), sandP = Array.from({ length: 260 }, () => [rS(), rS(), rS(), 0.6 + rS()]);
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.35, 'rgba(255,214,120,0.95)'); gr.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, fog: false }));
  sunDisc.scale.set(90, 90, 1); scene.add(sunDisc);

  // promenade bicycle (S3)
  const bike = bicycle(kit, scene, 1.15);
  const BIKE = t => V3(-70 + (t - T0(3)) * 6.5, 0, -88);

  // Gus + the cable he strums (a 16-piece copy of one spoke that can vibrate)
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const gagM = kit.mat(0x30363c, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0 });
  const gagRods = Array.from({ length: 16 }, () => unitRod(scene, 0.34, gagM, 5, false));
  const gagT = T0(15);
  // pick the spoke (front flange) whose rim end sits lower-left (~ -150°) during the gag
  let gagK = 1, bestD = 1e9;
  for (let k = 1; k < NCAB; k += 2) { let d = ((cabA(k) + theta(gagT) - (-150 * Math.PI / 180)) % TAU + TAU) % TAU; d = Math.min(d, TAU - d); if (d < bestD) { bestD = d; gagK = k; } }
  const gagEnds = t => { const [A, B] = cabEnds(gagK); const r = theta(t); const rot = v => V3(v.x * Math.cos(r) - v.y * Math.sin(r), v.x * Math.sin(r) + v.y * Math.cos(r) + HUBY, v.z); return [rot(A), rot(B)]; };
  const strumT = at(/^strum/i, T0(15) + 2.2);
  const gagPt = (t, f) => {   // point at fraction f along the vibrating cable
    const [A, B] = gagEnds(t), p = A.clone().lerp(B, f);
    const amp = t >= strumT ? 1.6 * Math.exp(-(t - strumT) * 1.3) * Math.sin((t - strumT) * 38) : 0;
    const dip = t >= gagT + 1.0 ? 0.5 * Math.exp(-(t - gagT - 1.0) * 3) : 0;   // little dip as Gus lands
    return p.add(V3(0, -Math.sin(Math.PI * f) * (amp + dip), Math.sin(Math.PI * f) * amp * 0.6));
  };
  const GUSF = 0.8;
  const notes = ['\u266A', '\u266B', '\u266A'].map(s => kit.label(scene, s, [0, 0, 0], 3.2, { color: '#ffffff', stroke: '#1d2a36' }));
  notes.forEach(n => (n.visible = false));
  const twang = kit.bubble(scene, 'TWANG!', [0, 0, 0], 3.2); twang.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2); next.visible = false;
  next.center.set(0.1, 0.1);
  const warn = kit.label(scene, '!', [0, 0, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  // the cabin Gus rides at the end (lower right during the last sentence)
  const endI = idxNear(-35, T0(18) + D(18) * 0.5);
  const endRoof = t => capWorld(endI, t).add(V3(0, 2.4, 0.8));

  // ---------------- HUD labels (screen-fixed, above or below the caption band) ----------------
  const hud = [];
  const H = (text, a, b, sy, frac = 0.09, sx = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const red = { color: '#ff5a3c' };
  H('250 m', at(/^250/, 2.8), T0(1), 0.74, 0.12);
  H('MAN-MADE ISLAND', at(/island/i, 4.6) - 0.3, T0(1), -0.62, 0.075);
  H('CLASSIC WHEEL', T0(1) + 0.9, T0(2), 0.74, 0.09);
  H('TOO HEAVY', T0(2) + 0.7, T0(3), 0.74, 0.11, 0, red);
  H('LIKE A BIKE WHEEL', T0(3) + 1.3, T0(4), 0.74, 0.085);
  H('192 CABLES', at(/^192/, T0(4) + 1.2), T0(5), 0.74, 0.11);
  H('2,400 km OF WIRE', at(/^2$|^2,?400/, T0(5) + 2.0), T0(6), 0.74, 0.09);
  H('HUB + AXLE', T0(6) + 0.4, at(/^1$|^1,?800/, T0(6) + 2.3) - 0.05, 0.74, 0.09);
  H('1,800 t', at(/^1$|^1,?800/, T0(6) + 2.3), T0(7), 0.74, 0.12);
  H('BY BARGE', T0(7) + 1.2, T0(8), 0.74, 0.09);
  H('TWO GIANT CRANES', T0(8) + 0.6, T0(9), 0.74, 0.085);
  H('8 SECTIONS', at(/^eight/i, T0(9) + 1.9, T0(9)), T0(10), 0.74, 0.1);
  H('TEMPORARY SPOKES', T0(9) + 2.9, T0(10), -0.62, 0.075);
  H('CABLES TAKE THE LOAD', T0(10) + 0.5, T0(11), 0.74, 0.08);
  H('48 CABINS', at(/^48/, T0(11) + 1.2), T0(12), 0.74, 0.11);
  H('40 PEOPLE EACH', at(/^40/, T0(11) + 3.4, T0(11) + 2), T0(12), -0.62, 0.075);
  H('38 MIN PER TURN', at(/^38/, T0(12) + 1.1), T0(13), 0.74, 0.095);
  H('UNEVEN HEAT', T0(13) + 1.2, T0(14), 0.74, 0.1, 0, red);
  H('PAINT IT ALL WHITE', at(/^white/i, T0(14) + 0.9) - 0.2, at(/sandstorm/i, T0(14) + 3.4) - 0.15, 0.74, 0.085);
  H('SANDSTORM = STOP', at(/sandstorm/i, T0(14) + 3.4) - 0.15, T0(15), 0.74, 0.09, 0, red);
  H('1,750 PEOPLE', at(/^1$|^1,?750/, T0(16) + 2.5, T0(16)), T0(17), 0.74, 0.11);
  H('PER TURN', at(/^1$|^1,?750/, T0(16) + 2.5, T0(16)) + 0.3, T0(17), -0.62, 0.075);
  H('AIN DUBAI', T0(17) + 0.4, T0(18), 0.78, 0.14);
  H('Dubai', T0(17) + 0.9, T0(18), 0.4, 0.07);

  // ---------------- timeline ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 160 + 120 * golden, 260 - 150 * golden, z + 200); };
  let golden = 0;

  on(t => {
    golden = prog(t, T0(17) - 0.2, 1.4);
    setGolden(golden);
    const f = t < T0(6) ? [0, -40] : t < T0(8) ? [BARGE(t).x, BARGE(t).z] : t < T0(9) ? [0, -60] : [0, -20];
    focusSun(f[0], f[1]);

    // ---- hook ----
    const hook = t < T0(1);
    buoys.forEach((b, n) => { b.visible = hook; b.position.y = WY + 0.3 + Math.sin(t * 2.4 + n) * 0.3; b.rotation.z = Math.sin(t * 1.7 + n) * 0.15; });
    racers.forEach((r, n) => { r.visible = hook; r.position.set(HX + [-5.5, 5.5, -5.5][n], WY + 1.2 + Math.sin(t * 3 + n) * 0.2, -405 + t * (44 + n * 6) + n * 40); r.rotation.y = -Math.PI / 2; });
    const ph = prog(t, 0.8, 2.0, ease.out);
    pole.visible = t < T0(1) + 0.2; pole.scale.set(1, Math.max(0.01, 252 * ph), 1);
    pole.material.map.repeat.set(1, Math.max(0.05, 252 * ph / 160));

    // ---- wheel structure visibility ----
    const built = t >= T0(1);
    const constr = t >= T0(6) && t < T0(11);
    const grow = prog(t, T0(1) + 0.1, 1.3, ease.out);
    legs.visible = built;
    legs.scale.set(1, Math.max(0.001, t < T0(2) ? grow : 1), 1);
    wheel.visible = built && !(t >= T0(6) && t < T0(9));
    wheel.rotation.z = theta(t);
    // classic girders (S1..S3)
    const heavy = prog(t, T0(2) + 0.3, 1.4, ease.out), gone = prog(t, T0(3) + 1.0, 0.8, ease.in);
    girders.visible = built && t < T0(3) + 1.8;
    girList.forEach(g => { g.scale.y = g.scale.z = Math.max(0.01, (g.scale.x > 30 ? 2.6 : 2.2) * (1 + 1.3 * heavy) * (1 - gone)); });
    girM.color.setHex(heavy > 0.5 && t < T0(3) ? 0x7a6a64 : 0x8f969e);
    const sag = t >= T0(2) && t < T0(3) + 0.8 ? heavy * (1 - gone) : 0;
    wheel.position.y = HUBY - 5 * sag + (sag > 0 ? Math.sin(t * 21) * 0.6 * sag : 0);
    wheel.scale.set(1 + 0.04 * sag, Math.max(0.001, t < T0(2) ? grow : 1 - 0.06 * sag), 1);
    hubAsm.scale.set(1, 1, 1);
    // rim segments: always present before construction, built one by one in S9
    rimSegs.forEach((g, k) => {
      if (between(t, T0(9), T0(10))) { const tk = T0(9) + 0.3 + k * 0.42; const kk = prog(t, tk, 0.5, ease.out); g.visible = kk > 0.001; g.position.set(0, 0, 0); g.scale.setScalar(Math.max(0.001, lerp(1.25, 1, kk))); g.position.y = 30 * (1 - kk); }
      else { g.visible = true; g.scale.setScalar(1); g.position.set(0, 0, 0); }
    });
    // heat (S13) and paint (S14)
    const heatOn = between(t, T0(13), T0(15));
    rimSegs.forEach((g, k) => {
      const dark = heatOn && k % 2 === 0 && t < T0(14) + 0.2 + k * 0.18;
      const m = segMats[k];
      m.color.setHex(dark ? 0x4f565e : 0xf4f4f0);
      m.emissiveIntensity = dark ? 0.35 + 0.35 * Math.sin(t * 7 + k) : 0;
      const warp = heatOn ? prog(t, T0(13) + 0.8, 1.2) * (1 - prog(t, T0(14) + 0.8, 1.2)) : 0;
      g.rotation.z = k * TAU / SEG + (k % 2 ? 1 : -1) * 0.012 * warp * Math.sin(t * 3);
      if (!between(t, T0(9), T0(10))) { const s = 1 + (k % 2 ? 0.025 : -0.02) * warp; g.scale.set(s, s, 1); }
    });
    // spoke cables: present S3..S5, hidden in construction, grow in S10, then stay
    let cabK = 0;
    if (t >= T0(4) && t < T0(6)) cabK = prog(t, T0(4) + 0.2, 1.8, ease.out);
    else if (t >= T0(10)) cabK = prog(t, T0(10) + 0.2, 2.0, ease.out);
    if (t < T0(4)) cabK = 0;
    setCables(cabK, between(t, T0(15), T0(16)) ? gagK : -1);
    cables.visible = cabK > 0.001;
    cableM.emissiveIntensity = (t >= T0(4) && t < T0(5)) ? 0.8 * Math.max(0, Math.sin(clamp((t - T0(4) - 1.6) / 1.0) * Math.PI))
      : (t >= T0(10) && t < T0(11)) ? 1.1 * Math.max(0, Math.sin(clamp((t - T0(10) - 2.0) / 1.2) * Math.PI)) : 0;
    // temporary spokes: appear with their sections (S9), lift away in S10
    temps.forEach((g, k) => {
      const tin = T0(9) + 0.3 + k * 0.42, tout = T0(10) + 2.0 + k * 0.12;
      g.visible = t >= tin && t < tout + 1.2 && t < T0(11);
      const kk = prog(t, tin + 0.15, 0.45, ease.back);
      const out = prog(t, tout, 1.0, ease.in);
      g.scale.setScalar(Math.max(0.001, kk));
      g.position.set(Math.cos(g.userData.a) * 40 * out, Math.sin(g.userData.a) * 40 * out, 30 * out);
    });
    // hub assembly + legs during construction
    hubAsm.position.copy(HUBPOS(t)); hubAsm.position.y += (t < T0(6) || t >= T0(9)) ? wheel.position.y - HUBY : 0;
    hubAsm.visible = built && (t >= T0(2) || grow > 0.6);
    hubBarge.visible = t >= T0(6) && t < T0(9);
    if (hubBarge.visible) { hubBarge.position.copy(BARGE(t)); hubBarge.rotation.y = 0.45 * (1 - prog(t, T0(7) - 0.3, D(7) + 0.4)) - 0.0; }
    yard.visible = t >= T0(6) && t < T0(8);
    yardWorkers.forEach((p, n) => { p.position.y = 1.5 + Math.abs(Math.sin(t * 7 + n)) * 0.2; p.position.x = -215 + ((n * 7 + t * 1.5) % 50); });
    yardTrucks.forEach((c, n) => { c.position.x = -230 + ((n * 30 + t * 6) % 110); });
    cranes.visible = t >= T0(8) - 0.2 && t < T0(10);
    if (cranes.visible) {
      const hp = HUBPOS(t);
      setBoom(booms[0], hp.clone().add(V3(-6, 40, 0)), hp.clone().add(V3(-6, 6, 0)));
      setBoom(booms[1], hp.clone().add(V3(6, 40, 0)), hp.clone().add(V3(6, 6, 0)));
    }

    // ---- cabins ----
    const capsOn = t >= T0(11) || (t >= T0(1) && t < T0(6) && false);
    [shells, rings, floors, roofs, riderB, riderH].forEach(m => (m.visible = capsOn));
    if (capsOn) {
      for (let i = 0; i < NC; i++) {
        const p = capWorld(i, t); p.y += wheel.position.y - HUBY;
        const tk = T0(11) + 0.4 + ((i * 7) % NC) * 0.05;
        putCabin(i, p, prog(t, tk, 0.4, ease.back));
      }
      brackets.visible = true;
    } else brackets.visible = false;
    glassM.emissiveIntensity = between(t, T0(14) + 0.8, T0(15)) ? 0.55 * prog(t, T0(14) + 0.8, 0.6) : 0;

    // ---- sun disc + sand ----
    sunDisc.visible = between(t, T0(13), T0(15));
    sunDisc.position.set(-60, 300, 260); sunDisc.material.opacity = between(t, T0(14) + 2.0, T0(15)) ? 0.4 : 1;
    const stormK = between(t, T0(14) + 2.4, T0(15)) ? prog(t, T0(14) + 2.4, 0.6) : 0;
    sand.visible = stormK > 0;
    if (sand.visible) {
      const c = camera.position;
      sandP.forEach(([a, b, cc, sp], n) => {
        const x = -260 + (((a * 520 + t * 90 * sp) % 520) + 520) % 520;
        sand.userData.put(n, x * 0.6 - 30, 2 + b * 110, -170 + cc * 70, 7 * sp * stormK, 0.8, 0.8);
      });
    }

    // ---- bicycle ----
    bike.visible = between(t, T0(3) - 0.1, T0(4));
    { const p = BIKE(t); bike.position.copy(p); bike.userData.wheels.forEach(w => (w.rotation.z = -(t - T0(3)) * 6.5 / (0.33 * 1.15))); }

    // ---- warning ----
    warn.visible = between(t, T0(2) + 0.9, T0(3)); warn.position.set(0, wheel.position.y + 24, 6); if (warn.visible) pop(warn, t, T0(2) + 0.9);

    // ---- Gus gag (S15) ----
    const gagOn = between(t, T0(15), T0(16));
    gagRods.forEach((m, q) => { m.visible = gagOn; if (gagOn) setRod(m, gagPt(t, q / 16), gagPt(t, (q + 1) / 16)); });
    gagM.emissiveIntensity = gagOn && t > strumT ? 0.9 * Math.exp(-(t - strumT) * 1.2) : 0;
    let gOn = false;
    if (gagOn) {
      gOn = true;
      const perch = gagPt(t, GUSF).add(V3(0, -0.12, 0));
      const kL = prog(t, T0(15), 1.1, ease.out);
      if (kL < 1) { gus.position.copy(perch.clone().add(V3(lerp(26, 0, kL), lerp(10, 0, kL), lerp(14, 0, kL)))); gus.userData.flap(t, true); gus.rotation.set(0, Math.PI * 0.85, 0); }
      else {
        gus.position.copy(perch); gus.rotation.set(0, Math.PI * 0.5 + 0.35 + (t > strumT - 0.4 && t < strumT + 0.2 ? -0.3 : 0), 0);
        gus.userData.flap(t, between(t, strumT - 0.25, strumT + 0.1));
        if (t > strumT) gus.position.y += Math.abs(Math.sin((t - strumT) * 19)) * 0.18 * Math.exp(-(t - strumT) * 1.4);
      }
    }
    notes.forEach((n, q) => {
      const tq = strumT + 0.1 + q * 0.35; n.visible = gagOn && t >= tq;
      if (n.visible) { n.position.copy(gus.position.clone().add(V3(-3.2 - q * 1.5, 1.6 + q * 0.9 + (t - tq) * 1.2, 0.6))); pop(n, t, tq); }
    });
    twang.visible = gagOn && t >= strumT + 0.05; if (twang.visible) { twang.position.copy(gus.position.clone().add(V3(1.2, 2.2, 0.4))); pop(twang, t, strumT + 0.05); }
    // ---- Gus on the cabin roof (S18) ----
    if (t >= T0(18) - 0.02) {
      gOn = true; gus.position.copy(endRoof(t)); gus.rotation.set(0, 0.25 + Math.sin(t * 2.0) * 0.12, 0); gus.userData.flap(t, false);
      gus.position.y += Math.abs(Math.sin(t * 2.6)) * 0.05;
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const hubP = () => V3(0, HUBY, 0);
  // S0 hook: race low down the buoy lane beside the speedboats, then tilt up the growing pole
  dir.follow(0, (t, u) => {
    const k = clamp(t / T1(0));
    const z = lerp(-430, -170, ease.cruise(k)), y = lerp(2.2, 30, ease.in(k));
    const sway = Math.sin(t * 2.2) * 2.5;
    const lookY = lerp(4, 62, ease.inOut(clamp((t - 2.2) / 3.4)));
    return { pos: [HX + sway, y, z], look: [lerp(HX + 6, 0, k), lookY, lerp(z + 60, 0, ease.inOut(clamp((t - 2.0) / 3.0)))] };
  });
  // S1 classic wheel rises: swing in from over the channel
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, -0.35, k); return { pos: [Math.sin(a) * lerp(300, 240, k), lerp(30, 55, k), -Math.cos(a) * lerp(300, 240, k)], look: [0, lerp(70, 105, k), 0] }; });
  // S2 too heavy: low at the leg feet, looking up at the sagging girders
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(120, 70, k), lerp(14, 30, k), lerp(-120, -95, k)], look: [lerp(30, 0, k), lerp(70, 105, k), 0] }; });
  // S3 bicycle on the promenade, tilt up to the wheel as the girders vanish
  dir.follow(T0(3), (t, u) => { const b = BIKE(t), k = ease.inOut(clamp((u - 0.25) / 0.75)); return { pos: [b.x - 4.5 - 4 * k, 1.6 + 6 * k, b.z - 3.2 - 6 * k], look: [lerp(b.x + 1.5, 0, k), lerp(1.0, 105, k), lerp(b.z, 0, k)] }; });
  // S4 cables shoot from the hub: island side, hub height, skyline behind
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(0.55, 0.15, k), r = lerp(150, 120, k); return { pos: [Math.sin(a) * r, HUBY + lerp(-25, -5, k), Math.cos(a) * r], look: [0, HUBY - 10, 0] }; });
  // S5 fly out along the spokes toward the rim
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u), a = -0.35 + theta(t); const p = r => V3(Math.cos(a) * r, HUBY + Math.sin(a) * r, 16); const c = p(lerp(18, 80, k)); const l = p(lerp(70, 140, k)); return { pos: [c.x, c.y + 5, c.z], look: [l.x, l.y - 8, 0] }; });
  // S6-S7 hub on its barge at the yard, then ride along across the channel
  dir.follow(T0(6), (t, u) => { const b = BARGE(t), q = t < T0(7) ? (t - T0(6)) / D(6) : 1 + (t - T0(7)) / D(7); const a = q < 1 ? lerp(-2.25, -1.25, q) : lerp(-1.25, -0.6, q - 1), r = q < 1 ? lerp(34, 40, q) : lerp(40, 60, q - 1); return { pos: [b.x + Math.sin(a) * r, q < 1 ? lerp(6, 12, q) : lerp(12, 16, q - 1), b.z + Math.cos(a) * r], look: [b.x, 9, b.z] }; });
  // S8 the tandem lift: from the quay looking up as the hub climbs
  dir.follow(T0(8), (t, u) => { const h = HUBPOS(t), k = ease.cruise(u); return { pos: [lerp(-150, -205, k), lerp(45, 105, k), lerp(-250, -225, k)], look: [h.x * 0.5, h.y * 0.62, h.z * 0.6 - 30] }; });
  // S9-S10 the rim goes up in sections, then the cables take over: slow orbit from the island side
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(1.3, -0.1, k), r = lerp(215, 175, k); return { pos: [Math.sin(a) * r, lerp(40, 85, k), Math.cos(a) * r], look: [0, HUBY - 25, 0] }; });
  // S11 cabins pop on: close along the lower-right rim, channel and skyline behind
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(150, 105, k), lerp(28, 55, k), lerp(70, 55, k)], look: [lerp(80, 40, k), lerp(55, 70, k), -20] }; });
  // S12 ride with a cabin over the top, looking out at the coast
  const rideI = idxNear(145, T0(12) + D(12) * 0.5);
  dir.follow(T0(12), (t, u) => { const c = capWorld(rideI, t), a = -1.1 + 2.0 * u; return { pos: [c.x + 6 + Math.sin(a) * 9, c.y + 3 + 3 * u, c.z + 13 + Math.cos(a) * 4], look: [c.x - 90 + 60 * u, c.y - 60, c.z - 160] }; });
  // S13-S14 heat and paint: from the channel side, sun overhead, then the sandstorm
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(-0.55, -0.15, k), r = lerp(230, 190, k); return { pos: [Math.sin(a) * r, lerp(30, 50, k), -Math.cos(a) * r], look: [0, lerp(130, 115, k), 0] }; });
  // S15 Gus on a spoke cable: island side, skyline behind
  dir.follow(T0(15), (t, u) => { const g = gagPt(t, GUSF), a = lerp(0.55, 0.15, ease.cruise(u)), r = lerp(13, 8, ease.cruise(u)); return { pos: [g.x + Math.sin(a) * r, g.y + 2.4 - 1.2 * u, g.z + Math.cos(a) * r], look: [g.x - 1.5, g.y + 1.2, g.z] }; });
  // S16 grand finale: low over the water, boats in front, full wheel turning
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(0.5, -0.1, k), r = lerp(330, 290, k); return { pos: [Math.sin(a) * r, lerp(12, 40, k), -Math.cos(a) * r], look: [0, lerp(115, 125, k), 0] }; });
  // S17 golden hour hero shot
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-0.25, -0.6, k), r = lerp(260, 330, k); return { pos: [Math.sin(a) * r, lerp(20, 45, k), -Math.cos(a) * r], look: [0, lerp(118, 128, k), 0] }; });
  // S18 push toward Gus on his cabin roof (Gus low in frame, skyline behind)
  dir.follow(T0(18), (t, u) => {
    const g = endRoof(t).add(V3(0, 0.9, 0)), k = ease.cruise(u), d = lerp(12, 8, k), a = lerp(0.75, 0.1, k);
    const pos = V3(g.x + Math.sin(a) * d, g.y + 0.6, g.z + Math.cos(a) * d);
    return { pos: pos.toArray(), look: [g.x - 0.12 * d, g.y + 0.23 * d, g.z] };
  });

  // post-camera overlays: HUD labels, Gus bubbles kept out of the caption band
  dir.post.push((t, cam) => {
    hud.forEach(h => { if (t >= h.a && t < h.b) placeHud(h.s, cam, h.sx, h.sy, h.frac, prog(t, h.a, 0.4, ease.back)); else h.s.visible = false; });
    if (t >= T0(18) + 0.5) {
      gus.updateMatrixWorld(); const head = V3(); gus.localToWorld(head.set(0.75, 1.35, 0));
      const [hx, hy] = toScreen(head, cam);
      placeHud(next, cam, hx + 0.1, Math.min(hy - 0.02, -0.38), 0.09, prog(t, T0(18) + 0.5, 0.4, ease.back));
    } else next.visible = false;
    [twang, warn, ...notes].forEach(b => bandGuard(cam, b));
  });

  // punch-zooms on punchlines and numbers
  dir.punch([at(/^250/, null), T0(2), T0(3), at(/^192/, null), at(/^2$|^2,?400/, null), at(/^1$|^1,?800/, null), T0(9), at(/^48/, null), at(/^38/, null), strumT, at(/^1$|^1,?750/, null, T0(16)), T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.3, type: 'thud' }, { t: T0(2) + 1.4, type: 'thud' }, { t: liftT.c, type: 'thud' }, { t: T0(10) + 2.4, type: 'ding' }, { t: strumT, type: 'ding' }, { t: T0(14) + 2.6, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`ain-dubai: gag cable ${gagK}, end cabin ${endI}, ride ${rideI}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

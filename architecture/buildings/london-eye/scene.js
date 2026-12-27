// London Eye — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Axes: river runs along X; the South Bank (site) is z > 0, water is z < 0, the north bank starts at z = -240.
import { withFollow, placeHud, bandGuard, setRod, canvasTex, liveLabel, tourBoat, tug, barge, bicycle, capsule } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const between = (t, a, b) => t >= a && t < b;
  const updaters = [], sfx = [], posts = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, fb) => { const w = W.find(x => re.test(x.w)); return w ? w.s : fb; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- constants ----------------
  const WY = -2.5;                       // river surface
  const R = 60, RC = 65;                 // rim radius, capsule-centre radius
  const HUBY = 70, WZ = -6;              // hub height, wheel plane z (just over the water)
  const PIVY = HUBY - R;                 // lift hinge at the bottom of the rim
  const TAU = Math.PI * 2;

  // ---------------- world ----------------
  const waterTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(41);
    for (let n = 0; n < 110; n++) { g.strokeStyle = r() < 0.5 ? 'rgba(30,80,120,0.35)' : 'rgba(255,255,255,0.95)'; g.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h, l = 18 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); }
  }, [90, 90]);
  const waterMat = kit.mat(0x5d9fc0, { unique: true, roughness: 0.35, metalness: 0.1 }); waterMat.map = waterTex;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = WY; water.receiveShadow = true; scene.add(water);
  on(t => { waterTex.offset.set(t * 0.05, t * 0.012); });

  kit.box(scene, [3000, 4, 1500], 0xd9d2c2, [0, -4, 750]);          // South Bank
  kit.box(scene, [3000, 4, 1500], 0xd9d2c2, [0, -4, -990]);         // north bank
  kit.box(scene, [3000, 0.12, 12], 0xc9c2b4, [0, 0, 6]);            // promenade paving
  kit.box(scene, [3000, 0.12, 60], P.grass, [0, 0, 44]);             // Jubilee-style gardens behind
  kit.box(scene, [3000, 0.12, 14], 0x6d7278, [0, 0, 170]);           // road
  kit.box(scene, [3000, 1.1, 0.4], 0x3a3f47, [0, 0, 0.4]);           // river railing
  for (let x = -600; x <= 600; x += 16) { kit.rod(scene, [x, 0, 1], [x, 5, 1], 0.12, 0x2f3438); kit.box(scene, [0.6, 0.6, 0.6], 0xfff2c4, [x, 5, 1]); }
  const rT = rng(5);
  for (let x = -600; x <= 600; x += 13) { if (Math.abs(x) < 50) continue; kit.tree(scene, [x + rT() * 4, 0, 12 + rT() * 3], 1.6 + rT() * 0.6); }
  for (let n = 0; n < 50; n++) { const x = -200 + rT() * 400, z = 25 + rT() * 40; if (Math.abs(x) < 36 && z < 66) continue; kit.tree(scene, [x, 0, z], 1.4 + rT()); }
  kit.city(scene, [-700, 190, 700, 620], { seed: 21, minH: 10, maxH: 60, cell: 26, fill: 0.75 });
  kit.city(scene, [-700, -760, 700, -262], { seed: 11, minH: 12, maxH: 85, cell: 24, fill: 0.85 });
  for (let x = -600; x <= 600; x += 15) kit.tree(scene, [x, 0, -250], 1.5);

  // bridge downstream-ish at x = -320 with traffic
  const BX = -320;
  kit.box(scene, [22, 1.6, 262], 0x9aa38f, [BX, 6.5, -120]);
  kit.box(scene, [22.4, 1.0, 262], 0x2f6b4f, [BX, 8.1, -120]);
  for (let z = -210; z <= -30; z += 45) { kit.box(scene, [20, 9, 6], 0xb9b3a5, [BX, WY - 1, z]); }
  const bridgeCars = [];
  for (let n = 0; n < 14; n++) { const c = kit.car(scene, [BX + (n % 2 ? 4 : -4), 8.6, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI / 2 : -Math.PI / 2); bridgeCars.push({ c, z0: n * 19, dir: n % 2 ? -1 : 1 }); }
  on(t => bridgeCars.forEach(b => { b.c.position.z = -250 + (((b.z0 + b.dir * t * 11) % 250) + 250) % 250; }));
  const roadCars = [];
  for (let n = 0; n < 16; n++) { const c = kit.car(scene, [0, 0.1, 170 + (n % 2 ? 3 : -3)], P.cars[(n + 3) % P.cars.length], n % 2 ? Math.PI : 0); roadCars.push({ c, x0: n * 50, dir: n % 2 ? -1 : 1 }); }
  on(t => roadCars.forEach(b => { b.c.position.x = -400 + (((b.x0 + b.dir * t * 12) % 800) + 800) % 800; }));

  // promenade walkers
  const walkers = [];
  for (let n = 0; n < 70; n++) { const p = kit.person(scene, [0, 0, 2.5 + (n % 5) * 1.2]); walkers.push({ p, x0: (n * 37) % 400, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) }); }
  on(t => walkers.forEach((w, n) => { w.p.position.x = -200 + (((w.x0 + w.v * t) % 400) + 400) % 400; w.p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.08; }));

  // river traffic
  const boats = [];
  const lanes = [[-45, 7, tourBoat, 0], [-72, -6, tug, 1], [-110, 8, tourBoat, 2], [-150, -7, tourBoat, 3], [-190, 5, tug, 4], [-130, 6, tug, 5]];
  lanes.forEach(([z, v, mk, n]) => { const g = mk === tug ? tug(kit, scene, [0xe86a5c, 0x4f8fd6][n % 2]) : tourBoat(kit, scene, 0xffffff, [0x2f6fb0, 0xe8402f, 0x2f9c6a][n % 3]); boats.push({ g, z, v, x0: n * 130 }); });
  on(t => boats.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.position.y = Math.sin(t * 2 + b.x0) * 0.15; }));

  // hook props: a fast tour boat right by the camera, a line of no-go buoys, a waiting crowd on the empty site
  const hookBoat = tourBoat(kit, scene, 0xffffff, 0xe8402f);
  const stopBoat = tourBoat(kit, scene, 0xffffff, 0x2f9c6a); stopBoat.visible = false;
  const buoys = [];
  for (let x = -207; x <= 90; x += 9) { const g = new THREE.Group(); scene.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), kit.mat(buoys.length % 2 ? 0xffffff : 0xe8402f)); b.castShadow = true; g.add(b); kit.rod(g, [0, 0.8, 0], [0, 3.2, 0], 0.12, 0x333333); g.position.set(x, WY, -14); buoys.push(g); }
  const siteCrowd = kit.crowd(scene, 46, [-34, 16, 34, 34], 0, 3);
  const siteSign = new THREE.Group(); scene.add(siteSign);
  kit.box(siteSign, [70, 2.2, 0.4], 0xf2b632, [0, 0, 36]); kit.box(siteSign, [70, 0.6, 0.45], 0x222222, [0, 1.2, 36]);

  // ---------------- the wheel ----------------
  const tower = new THREE.Group(); scene.add(tower);               // tips about the bank edge in S5
  const wheelPivot = new THREE.Group(); wheelPivot.position.set(0, PIVY, WZ); tower.add(wheelPivot);   // lift hinge
  const wheel = new THREE.Group(); wheel.position.set(0, R, 0); wheelPivot.add(wheel);              // spins about z
  const white = kit.mat(0xf3f3ef, { unique: true, roughness: 0.55 });
  const steelM = kit.mat(0xb9c0c6, { unique: true, roughness: 0.5 });
  // rim: 16 truss segments (two tubes + cross bars)
  const SEG = 16, rimSegs = [];
  const arcGeo = new THREE.TorusGeometry(R, 0.75, 6, 10, TAU / SEG + 0.004);
  for (let k = 0; k < SEG; k++) {
    const g = new THREE.Group(); g.rotation.z = k * TAU / SEG; wheel.add(g);
    for (const z of [-1.4, 1.4]) { const m = new THREE.Mesh(arcGeo, white); m.position.z = z; m.castShadow = true; g.add(m); }
    for (let q = 0; q < 3; q++) { const a = (q + 0.5) / 3 * TAU / SEG; kit.rod(g, [Math.cos(a) * R, Math.sin(a) * R, -1.4], [Math.cos(a) * (R - 2.2), Math.sin(a) * (R - 2.2), 1.4], 0.22, 0, { material: white }); kit.rod(g, [Math.cos(a) * (R - 2.2), Math.sin(a) * (R - 2.2), -1.4], [Math.cos(a) * R, Math.sin(a) * R, 1.4], 0.22, 0, { material: white }); }
    const inner = new THREE.Mesh(new THREE.TorusGeometry(R - 2.2, 0.45, 5, 10, TAU / SEG + 0.004), white); g.add(inner);
    rimSegs.push(g);
  }
  // hub
  const hub = new THREE.Group(); wheel.add(hub);
  const hubC = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 13, 16), steelM); hubC.rotation.x = Math.PI / 2; hubC.castShadow = true; hub.add(hubC);
  for (const z of [-5.5, 5.5]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.8, 20), white); f.rotation.x = Math.PI / 2; f.position.z = z; hub.add(f); }
  // classic girders (naive wheel) — chunky radial beams + chords
  const girders = new THREE.Group(); wheel.add(girders);
  const girM = kit.mat(0x9b6b4a, { unique: true, roughness: 0.7 });
  const girList = [];
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU, m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), girM); m.castShadow = true;
    m.position.set(Math.cos(a) * (R / 2 + 1.5), Math.sin(a) * (R / 2 + 1.5), 0); m.rotation.z = a; m.scale.set(R - 5, 1.2, 1.2); girders.add(m); girList.push(m);
    const b = Math.PI / 16, c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), girM); c.castShadow = true;
    const rr = R * 0.55; c.position.set(Math.cos(a + b) * rr * Math.cos(b), Math.sin(a + b) * rr * Math.cos(b), 0); c.rotation.z = a + b + Math.PI / 2; c.scale.set(2 * rr * Math.sin(b), 1, 1); c.userData.chord = true; girders.add(c); girList.push(c);
  }
  // 64 tensioned spoke cables (32 per hub flange, interleaved like a bicycle wheel)
  const spokeM = kit.mat(0x30363c, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0 });
  const spokes = [];
  for (let k = 0; k < 64; k++) {
    const side = k % 2 ? 1 : -1, a = k / 64 * TAU;
    spokes.push(kit.rod(wheel, [Math.cos(a) * 4.2, Math.sin(a) * 4.2, side * 5.5], [Math.cos(a) * (R - 2.3), Math.sin(a) * (R - 2.3), side * 0.6], 0.16, 0, { material: spokeM }));
  }
  // capsule brackets (rotate with the wheel)
  const NC = 32, brackets = [];
  for (let k = 0; k < NC; k++) { const a = k / NC * TAU; brackets.push(kit.rod(wheel, [Math.cos(a) * (R + 0.6), Math.sin(a) * (R + 0.6), 0], [Math.cos(a) * (RC - 2.2), Math.sin(a) * (RC - 2.2), 0], 0.35, 0, { material: white })); }

  // the 32 capsules: numbered 1–33 with no 13, kept level (they don't rotate with the wheel)
  const caps = new THREE.Group(); caps.position.set(0, R, 0); wheelPivot.add(caps);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false });
  const frameM = kit.mat(0xf6f6f2, { unique: true, roughness: 0.4 });

  // wheel spin angle θ(t): piecewise-constant speed, integrated in closed form
  const SPD = [[0, 0.05], [T0(5), 0.03], [T0(11), 0], [T0(14), 0.06], [T0(15), 0.09], [T0(16), 0.02], [T0(17), 0.035], [T0(18), 0.05]];
  const theta = t => { let a = 0; for (let i = 0; i < SPD.length; i++) { const s0 = SPD[i][0], s1 = SPD[i + 1] ? SPD[i + 1][0] : 1e9; if (t <= s0) break; a += SPD[i][1] * (Math.min(t, s1) - s0); } return a; };
  const capAng = (i, t) => i / NC * TAU + theta(t);
  const capWorld = (i, t) => { const a = capAng(i, t); return V3(RC * Math.cos(a), HUBY + RC * Math.sin(a), WZ); };   // valid once upright & untipped
  const idxNear = (deg, t) => { let best = 0, bd = 1e9; for (let i = 0; i < NC; i++) { let d = ((capAng(i, t) - deg * Math.PI / 180) % TAU + TAU) % TAU; d = Math.min(d, TAU - d); if (d < bd) { bd = d; best = i; } } return best; };
  // number the capsules so "12" sits upper-left (seen from the river) during the Gus gag; "14" follows it
  const j12 = idxNear(20, T0(17) + 1.6);
  const NUMS = []; for (let n = 1; n <= 33; n++) if (n !== 13) NUMS.push(n);
  const numOf = i => NUMS[(((i - j12 + 11) % NC) + NC) % NC];
  const capList = [];
  for (let i = 0; i < NC; i++) {
    const tex = canvasTex(160, 100, (g, w, h) => { g.fillStyle = '#1d2a36'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 18); g.fill(); g.fillStyle = '#fff'; g.font = '800 70px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(numOf(i)), w / 2, h / 2 + 4); });
    capList.push(capsule(kit, caps, glassM, frameM, tex));
  }
  const jNext = (j12 + 1) % NC;   // numbered 14

  // A-frame on the bank (morphs from the "classic" upright frame to the leaning cantilever frame)
  const frame = new THREE.Group(); tower.add(frame);
  const legM = kit.mat(0xf3f3ef, { unique: true, roughness: 0.5 });
  const legs = [kit.rod(frame, [0, 0, 0], [0, 1, 0], 1.5, 0, { material: legM, shadow: true }), kit.rod(frame, [0, 0, 0], [0, 1, 0], 1.5, 0, { material: legM, shadow: true })];
  const tie = kit.rod(frame, [0, 0, 0], [0, 1, 0], 0.8, 0, { material: legM, shadow: true });
  const spindle = kit.rod(frame, [0, 0, 0], [0, 1, 0], 1.6, 0, { material: steelM, shadow: true });
  const feet = [kit.box(frame, [8, 2.5, 8], 0xbdb6a8, [0, 0, 0]), kit.box(frame, [8, 2.5, 8], 0xbdb6a8, [0, 0, 0])];
  const frameAt = m => {
    const apex = V3(0, HUBY, lerp(7, 5, m));
    const fp = [V3(-34, 0, 7), V3(34, 0, 7)].map((p, s) => p.lerp(V3(s ? 26 : -26, 0, 52), m));
    legs.forEach((l, s) => setRod(l, fp[s], apex));
    feet.forEach((f, s) => f.position.set(fp[s].x, -0.3, fp[s].z));
    setRod(tie, fp[0].clone().lerp(apex, 0.42), fp[1].clone().lerp(apex, 0.42));
    setRod(spindle, apex, V3(0, HUBY, lerp(-19, -12, m)));
    return apex;
  };
  // classic second frame standing in the river
  const riverFrame = new THREE.Group(); tower.add(riverFrame);
  const rfz = -19;
  kit.rod(riverFrame, [-34, WY - 1, rfz], [0, HUBY, rfz], 1.5, 0, { material: legM, shadow: true });
  kit.rod(riverFrame, [34, WY - 1, rfz], [0, HUBY, rfz], 1.5, 0, { material: legM, shadow: true });
  kit.rod(riverFrame, [-34 * 0.58, HUBY * 0.42 + WY * 0.58, rfz], [34 * 0.58, HUBY * 0.42 + WY * 0.58, rfz], 0.8, 0, { material: legM });
  const splashes = [];
  for (const x of [-34, 34]) for (let q = 0; q < 2; q++) { const s = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.4, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); s.rotation.x = -Math.PI / 2; s.position.set(x, WY + 0.05, rfz); scene.add(s); splashes.push({ s, q }); }

  // backstays: frame head -> second foundation behind
  const anchor = kit.box(scene, [26, 3.5, 10], 0xa9a294, [0, -0.5, 122]);
  const anchorBolts = []; for (let k = 0; k < 6; k++) anchorBolts.push(kit.box(scene, [1.4, 1.4, 1.4], 0x555b61, [-10 + k * 4, 3, 120]));
  const stayM = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.25 });
  const stays = [];
  for (let k = 0; k < 6; k++) { const s = k < 3 ? -1 : 1, q = k % 3; stays.push(kit.rod(tower, [s * (1 + q * 1.6), HUBY - 3 - q * 3, 7 + q * 2], [-10 + k * 4, 3.5, 120], 0.35, 0, { material: stayM })); }

  // cracks for the "too heavy" beat
  const crackM = new THREE.MeshBasicMaterial({ color: 0x2a2520 });
  const cracks = [];
  for (const s of [-1, 1]) for (let q = 0; q < 5; q++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.35), crackM); c.rotation.x = -Math.PI / 2; c.rotation.z = q * 1.25 + s; c.position.set(s * 26, 0.15, 52); scene.add(c); cracks.push({ c, q }); }

  // ---------------- construction props ----------------
  // piled platforms in the river under the flat rim
  const platforms = new THREE.Group(); scene.add(platforms);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + 0.2, x = Math.cos(a) * R, z = WZ - R + Math.sin(a) * R;
    kit.box(platforms, [12, 1.2, 12], 0x8d9399, [x, PIVY - 2.2, z]);
    for (const [dx, dz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) kit.box(platforms, [1, PIVY - WY - 2.2, 1], 0x6d7278, [x + dx, WY, z + dz]);
  }
  kit.box(platforms, [14, 1.2, 14], 0x8d9399, [0, PIVY - 2.2, WZ - R]);
  for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) kit.box(platforms, [1, PIVY - WY - 2.2, 1], 0x6d7278, [dx, WY, WZ - R + dz]);
  const platWorkers = []; for (let n = 0; n < 16; n++) { const a = n / 16 * TAU + 0.2; platWorkers.push(kit.person(platforms, [Math.cos(a) * (R - 6), PIVY - 1, WZ - R + Math.sin(a) * (R - 6)], 1)); }
  // barges bringing rim segments up the river
  const barges = [];
  for (let n = 0; n < 3; n++) {
    const g = barge(kit, scene, 44); const seg = new THREE.Group(); g.add(seg);
    const ia = new THREE.Group(); seg.add(ia);
    for (const z of [-1.4, 1.4]) { const m = new THREE.Mesh(arcGeo, white); m.position.z = z; m.castShadow = true; ia.add(m); }
    ia.rotation.z = -(Math.PI / 2 + Math.PI / SEG);
    ia.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(ia), cc = bb.getCenter(new THREE.Vector3());
    ia.position.set(-cc.x, -cc.y, 0);
    seg.rotation.x = -Math.PI / 2; seg.position.set(0, 1.6, 0);
    const tg = tug(kit, g, 0xe86a5c); tg.position.set(-28, 0, 0);
    barges.push({ g, x0: -230 + n * 70, z: -70 - n * 26 });
  }
  // temporary lifting frame with strand-jack cables
  const liftFrame = new THREE.Group(); scene.add(liftFrame);
  const yel = kit.mat(P.crane, { unique: true });
  const LT = V3(0, 96, 16);
  kit.rod(liftFrame, [-24, 0, 28], LT.toArray(), 1.2, 0, { material: yel, shadow: true });
  kit.rod(liftFrame, [24, 0, 28], LT.toArray(), 1.2, 0, { material: yel, shadow: true });
  kit.rod(liftFrame, [-14, 40, 23], [14, 40, 23], 0.7, 0, { material: yel });
  kit.box(liftFrame, [6, 4, 6], 0x3a3f47, [0, 94, 16]);
  const jackCables = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.3, 0x222222));
  const jackPts = [-1, 1].map(s => { const o = new THREE.Object3D(); o.position.set(s * 22, R * 0.92, 0); wheel.add(o); return o; });

  // boarding pier (bottom of the wheel, river side)
  const pier = new THREE.Group(); scene.add(pier);
  const PIERY = HUBY - RC - 1.35;
  kit.box(pier, [70, PIERY - WY + 1, 8.5], 0xcfcac0, [0, WY - 1, WZ - 8.6]);
  kit.box(pier, [70, 1.1, 0.25], 0x3a3f47, [0, PIERY, WZ - 12.7]);
  kit.box(pier, [6, PIERY + 0.2, 12], 0xcfcac0, [38, -0.2, WZ - 2]);
  const queue = []; for (let n = 0; n < 18; n++) queue.push(kit.person(pier, [0, PIERY, 0]));
  // bicycle on the promenade
  const bike = bicycle(kit, scene, 2.2);

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const where = kit.bubble(scene, 'Where\u2019s 13?', [0, 0, 0], 2.6); where.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  const hey = kit.bubble(scene, 'Move it!', [0, 0, 0], 5); hey.visible = false;
  const warnRiver = kit.label(scene, '!', [0, 0, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' }); warnRiver.visible = false;

  // ---------------- HUD labels (screen-fixed, always above or below the caption band) ----------------
  const hud = [];
  const H = (text, a, b, sy, frac = 0.09, sx = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  H('NO SUPPORTS IN THE RIVER', 0.9, T0(1), 0.74, 0.085);
  H('BOAT LANE', T0(3) + 0.6, T0(4), 0.74, 0.09);
  H('ONE SIDE ONLY', T0(4) + 1.6, T0(5), 0.74, 0.09);
  H('TIPPING!', T0(5) + 0.6, T0(6), 0.74, 0.1, 0, { color: '#ff5a3c' });
  H('BACKSTAY CABLES', T0(7) + 0.9, T0(8), 0.74, 0.085);
  H('TOO HEAVY', T0(8) + 1.6, T0(9), 0.74, 0.1, 0, { color: '#ff5a3c' });
  H('64 CABLES', at(/^64/, T0(10) + 2.2), T0(11), 0.74, 0.1);
  H('LIKE A BIKE WHEEL', T0(10) + 0.6, at(/^64/, T0(10) + 2.2) - 0.05, 0.74, 0.085);
  H('BUILT FLAT', T0(12) + 0.8, T0(13), 0.74, 0.09);
  H('32 CAPSULES', at(/^32/, T0(14) + 1.2), T0(15), 0.74, 0.1);
  H('ALWAYS LEVEL', T0(14) + 3.6, T0(15), 0.4, 0.075);
  H('CLEAR VIEW', T0(15) + 0.6, T0(16), 0.74, 0.09);
  H('26 cm/s', at(/^26/, T0(16) + 0.6), T0(17), 0.74, 0.1);
  H('NO STOPPING', T0(16) + 2.4, T0(17), 0.4, 0.075);
  H('2000', at(/^2000/, T0(18) + 0.6), T0(18) + 2.2, 0.74, 0.1);
  H('135 m', at(/^135/, T0(18) + 2.3), T0(19), 0.74, 0.11);
  H('LONDON EYE', T0(19) + 0.3, T0(20), 0.78, 0.13);
  H('London \u00b7 2000', T0(19) + 0.8, T0(20), 0.45, 0.065);
  const angLbl = liveLabel(scene, 1, { maxChars: 5 }); angLbl.visible = false;
  const stepLbl = liveLabel(scene, 1, { maxChars: 12 }); stepLbl.visible = false;
  const liftT = { a: T0(13) + 0.2, b65: T0(13) + D(13) * 0.5, p1: T0(13) + D(13) * 0.7, up: T0(13) + D(13) * 0.95 };
  const liftK = t => {   // 0 = flat, 1 = upright (65° = 0.722)
    if (t < T0(12) || t >= T1(13) + 0.2) return 1;
    if (t < liftT.a) return 0;
    if (t < liftT.b65) return (65 / 90) * ease.inOut(clamp((t - liftT.a) / (liftT.b65 - liftT.a)));
    if (t < liftT.p1) return 65 / 90;
    return lerp(65 / 90, 1, ease.inOut(clamp((t - liftT.p1) / (liftT.up - liftT.p1))));
  };

  // ---------------- timeline ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const BIKE = t => V3(-48 + (t - T0(9)) * 5.5, 0, 4.5);

  on(t => {
    setGolden(prog(t, T0(18), 1.8));
    focusSun(t >= T0(6) && t < T0(8) ? 0 : 0, t >= T0(6) && t < T0(8) ? 60 : -20);

    // ---- hook ----
    hookBoat.visible = t < T0(1);
    hookBoat.position.set(-150 + t * 14, Math.sin(t * 2) * 0.15, -30);
    buoys.forEach((b, n) => { b.visible = t < T0(4); b.position.y = WY + Math.sin(t * 2.4 + n) * 0.35; b.rotation.z = Math.sin(t * 1.7 + n) * 0.15; });
    siteCrowd.forEach((p, n) => { p.visible = t < T0(2); p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.25; });
    siteSign.visible = t < T0(1) + 0.5;

    // ---- tower visibility / growth ----
    const built = t >= T0(1);
    const grow = prog(t, T0(1) + 0.1, 1.6, ease.out);
    const construction = t >= T0(11) && t < T1(13) + 0.2;
    tower.visible = built;
    tower.scale.set(1, Math.max(0.001, built ? grow : 0), 1);
    // morph classic -> cantilever frame (S4)
    const m = prog(t, T0(4) + 0.6, 1.8);
    frameAt(m);
    frame.visible = !construction;
    // river frame falls and sinks in S4
    const fall = prog(t, T0(4) + 0.1, 1.1, ease.in);
    riverFrame.visible = built && t < T0(4) + 1.6;
    riverFrame.position.set(0, -26 * fall, -8 * fall); riverFrame.rotation.x = -0.5 * fall;
    splashes.forEach(({ s, q }) => { const ph = ((t * 0.7 + q * 0.5) % 1); s.visible = built && t < T0(4) + 0.4; s.scale.setScalar(1 + ph * 2.5); s.material.opacity = 0.8 * (1 - ph); });
    // tip (S5) and recovery (S7)
    const tipIn = prog(t, T0(5) + 0.3, 1.2, ease.inOut), tipOut = prog(t, T0(7) + 1.2, 1.8, ease.inOut);
    const tip = (0.075 + 0.02 * Math.sin(t * 9)) * tipIn * (1 - tipOut);
    tower.rotation.x = t >= T0(5) && t < T0(8) ? -tip : 0;
    // backstays grow in S7
    const stayK = prog(t, T0(7) + 0.3, 1.6, ease.out);
    stays.forEach((s, k) => { kit.growRod(s, t >= T0(7) && !construction ? clamp(stayK * 1.25 - k * 0.04) : 0); });
    stayM.emissiveIntensity = 0.25 + 1.2 * Math.max(0, Math.sin(clamp((t - (T0(7) + 2.2)) / 0.7) * Math.PI));
    anchor.visible = anchorBolts[0].visible = t >= T0(6);
    anchorBolts.forEach(b => (b.visible = t >= T0(6)));
    if (between(t, T0(6), T0(7) + 0.3)) anchor.scale.y = Math.max(0.01, prog(t, T0(6), 0.6, ease.back)); else anchor.scale.y = 1;

    // ---- heavy girders (S1..S9) ----
    const heavy = prog(t, T0(8) + 0.3, 1.4, ease.out);
    const gone = prog(t, T0(9) + 0.15, 0.6, ease.in);
    girders.visible = built && t < T0(9) + 0.8;
    girList.forEach(g => { const th = (g.userData.chord ? 1 : 1.2) * (1 + 1.6 * heavy) * (1 - gone); g.scale.y = g.scale.z = Math.max(0.01, th); });
    girM.color.setHex(heavy > 0.5 && t < T0(9) ? 0x8a5a3c : 0x9b6b4a);
    const sag = t >= T0(8) && t < T0(9) + 0.6 ? heavy * (1 - gone) : 0;
    tower.position.y = -1.6 * sag + (sag > 0 ? Math.sin(t * 23) * 0.15 * sag : 0);
    cracks.forEach(({ c, q }) => { const k = t >= T0(8) && t < T0(10) ? prog(t, T0(8) + 0.8 + q * 0.12, 0.5, ease.out) : 0; c.visible = k > 0; c.scale.set(Math.max(0.01, 9 * k), 1, 1); });
    // ---- spokes (S10 on) ----
    const spk = prog(t, T0(10) + 0.4, 2.2, ease.out);
    spokes.forEach((s, k) => kit.growRod(s, t >= T0(10) ? clamp(spk * 1.6 - (k % 16) * 0.04) : 0));
    spokeM.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.7 * Math.max(0, Math.sin(clamp((t - T0(10) - 2.6) / 1.2) * Math.PI)) : 0;
    hub.scale.setScalar(t < T0(9) ? 0.85 : 1);

    // ---- wheel spin + construction ----
    wheel.rotation.z = theta(t);
    wheel.visible = built && !(t >= T0(11) && t < T0(12));
    const L = liftK(t);
    wheelPivot.rotation.x = -(Math.PI / 2) * (1 - L);
    platforms.visible = t >= T0(12) && t < T1(13) + 0.2;
    platWorkers.forEach((p, n) => { p.position.y = PIVY - 1 + Math.abs(Math.sin(t * 6 + n)) * 0.2; });
    // rim segments drop onto the platforms one by one in S12; hub first, spokes at the end
    rimSegs.forEach((g, k) => {
      if (t >= T0(12) && t < T0(13)) { const tk = T0(12) + 0.3 + k * (D(12) * 0.6 / SEG); const kk = prog(t, tk, 0.45, ease.out); g.visible = kk > 0; g.position.z = 9 * (1 - kk); }
      else { g.visible = true; g.position.z = 0; }
    });
    if (t >= T0(12) && t < T0(13)) { const sk = prog(t, T0(12) + D(12) * 0.68, D(12) * 0.3, ease.out); spokes.forEach((s, k) => kit.growRod(s, clamp(sk * 1.5 - (k % 16) * 0.03))); }
    barges.forEach((b, n) => { b.g.visible = t >= T0(11) - 0.05 && t < T0(12) + D(12) * 0.5; b.g.position.set(b.x0 + (t - T0(11)) * 9, Math.sin(t * 1.8 + n) * 0.15, b.z); });
    liftFrame.visible = t >= T0(12) + D(12) * 0.5 && t < T1(13) + 0.2;
    jackCables.forEach((c, s) => {
      c.visible = liftFrame.visible && t >= T0(13) - 0.4;
      if (c.visible) { scene.updateMatrixWorld(); const p = new THREE.Vector3(); jackPts[s].getWorldPosition(p); setRod(c, V3(s ? 2 : -2, 94, 16), p); }
    });
    // ---- capsules (S14 on) ----
    const capsOn = t >= T0(14);
    caps.visible = capsOn;
    capList.forEach((c, i) => {
      const a = capAng(i, t), tk = T0(14) + 0.5 + ((i * 7) % NC) * 0.075;
      c.position.set(RC * Math.cos(a), RC * Math.sin(a), 0);
      const k = capsOn ? prog(t, tk, 0.45, ease.back) : 0; c.visible = k > 0.001; c.scale.setScalar(Math.max(0.001, k));
      c.rotation.z = 0;
    });
    brackets.forEach((b, i) => { const tk = T0(14) + 0.5 + ((i * 7) % NC) * 0.075; kit.growRod(b, capsOn ? prog(t, tk - 0.15, 0.3) : 0); });
    pier.visible = t >= T0(14);
    // boarding queue: people walk with the bottom capsule and step in
    const bi = idxNear(270, T0(16) + D(16) * 0.5);
    queue.forEach((p, n) => {
      p.visible = t >= T0(14);
      const cp = capWorld(bi, t);
      const tIn = T0(16) + 0.8 + n * 0.22;
      if (n < 8 && t >= T0(16) - 0.5 && t < T0(17)) {
        const k = prog(t, tIn, 0.6);
        p.position.set(cp.x - 2.5 + (n % 4) * 1.3, PIERY + Math.abs(Math.sin(t * 9 + n)) * 0.12, lerp(WZ - 11.5 - (n >> 2) * 1.2, WZ - 6, k));
        p.visible = k < 0.98;
      } else p.position.set(-30 + ((n * 7 + t * 1.2) % 60), PIERY, WZ - 10.5 - (n % 3) * 0.9);
    });

    // ---- S2/S3: boat heads for the river leg and has to stop ----
    warnRiver.position.set(34, 26, rfz); warnRiver.visible = between(t, T0(2) + 0.1, T0(3) + 0.5); if (warnRiver.visible) pop(warnRiver, t, T0(2) + 0.1);
    stopBoat.visible = t >= T0(2) - 0.2 && t < T0(4) + 2;
    { const k = prog(t, T0(2) - 0.2, D(2) + D(3) * 0.75, ease.out); stopBoat.position.set(lerp(150, 52, k), Math.sin(t * 3) * 0.2 + (k > 0.97 ? Math.sin(t * 14) * 0.12 : 0), rfz); stopBoat.rotation.y = Math.PI + (k > 0.97 ? Math.sin(t * 6) * 0.03 : 0); }
    hey.position.set(60, 8, rfz); hey.visible = between(t, T0(3) + 1.6, T0(4)); if (hey.visible) pop(hey, t, T0(3) + 1.6);

    // ---- bicycle ----
    bike.visible = t >= T0(9) - 0.1 && t < T0(11);
    { const p = BIKE(t); bike.position.copy(p); bike.userData.wheels.forEach(w => (w.rotation.z = -(t - T0(9)) * 5.5 / 0.77)); }

    // ---- Gus ----
    let gusOn = false;
    const c12 = capWorld(j12, t), c14 = capWorld(jNext, t), roof = c12.clone().add(V3(0, 2.25, -0.6));
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true;
      const u = (t - T0(17)) / D(17), mid = c12.clone().lerp(c14, 0.5).add(V3(0, 4.5, -7));
      if (u < 0.45) { const k = ease.out(clamp(u / 0.3)); gus.position.copy(mid.clone().add(V3(lerp(-22, 0, k) + Math.sin(t * 3) * 0.6 * k, lerp(12, 0, k) + Math.sin(t * 5) * 0.4, 0))); gus.rotation.y = Math.PI / 2 + Math.sin(t * 4) * 0.7; gus.userData.flap(t, true); }
      else { const k = ease.inOut(clamp((u - 0.45) / 0.3)); gus.position.copy(mid.clone().lerp(roof, k)); gus.rotation.y = Math.PI / 2 + 0.3; gus.userData.flap(t, k < 0.98); }
      where.position.copy(mid.clone().add(V3(1.2, 2.6, 0))); where.visible = u > 0.15 && u < 0.6; if (where.visible) pop(where, t, T0(17) + 0.15 * D(17));
    } else where.visible = false;
    if (t >= T0(20) - 0.05) { gusOn = true; gus.position.copy(roof); gus.rotation.y = Math.PI / 2 + 0.35 + Math.sin(t * 2.2) * 0.25; gus.userData.flap(t, false); }
    gus.visible = gusOn;
    next.position.copy(roof.clone().add(V3(0.8, 3.2, -0.5))); next.visible = t >= T0(20) + 0.5; if (next.visible) pop(next, t, T0(20) + 0.5);
  });
  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: skim the river past the boat and buoys toward the empty site
  dir.follow(0, (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-185, -30, k), lerp(1.4, 8, k), lerp(-22, -36, k)], look: [lerp(-150, 0, k), lerp(0.5, 8, k), lerp(-12, 10, k)] }; });
  // S1 classic wheel rises
  dir.add({ t0: T0(1), orbit: { center: [0, 35, WZ], radius: 150, radius2: 125, height: -20, height2: 5, a0: Math.PI + 0.95, a1: Math.PI + 0.45, lookY: 8 }, push: 0, drift: 0 });
  // S2-S3 the river leg + the stopped boat
  dir.add({ t0: T0(2), from: { pos: [48, 4, -48], look: [34, 7, rfz] }, to: { pos: [96, 13, -62], look: [52, 7, rfz] }, drift: 0.25, push: 0.05 });
  // S4 side view: river frame goes, land frame leans back
  dir.add({ t0: T0(4), from: { pos: [92, 14, -58], look: [0, 30, 4] }, to: { pos: [96, 40, 30], look: [0, 38, 16] }, drift: 0.35 });
  // S5 tipping, low and close
  dir.add({ t0: T0(5), from: { pos: [135, 14, -75], look: [0, 42, 0] }, to: { pos: [112, 24, -52], look: [0, 46, 0] }, drift: 0.2 });
  // S6-S7 anchor close-up pulling back along the backstays
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(22, 85, k), lerp(5, 46, k), lerp(140, 175, k)], look: [lerp(0, 0, k), lerp(3, 42, k), lerp(120, 30, k)] }; });
  // S8 heavy: crack at the foot, then the overloaded wheel
  dir.follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-40, -100, k), lerp(4, 34, k), lerp(72, 100, k)], look: [lerp(-26, 0, k), lerp(3, 48, k), lerp(52, WZ, k)] }; });
  // S9-S10 ride along with the cyclist, tilt up to the spoked wheel
  dir.follow(T0(9), (t, u) => { const b = BIKE(t), k = ease.inOut(clamp(u * 1.3)); return { pos: [b.x - 7, 2.2 + 3 * k, 9.5 + 2 * k], look: [lerp(b.x + 1, 0, k), lerp(1.4, HUBY - 6, k), lerp(b.z, WZ, k)] }; });
  // S11 barges
  dir.follow(T0(11), (t, u) => { const b = barges[1].g.position; return { pos: [b.x - 30 + 12 * u, 9 - 2 * u, b.z - 26], look: [b.x + 8, 1, b.z] }; });
  // S12 flat rim on the platforms
  dir.add({ t0: T0(12), orbit: { center: [0, PIVY, WZ - R], radius: 120, radius2: 95, height: 70, height2: 48, a0: Math.PI + 0.9, a1: Math.PI + 0.1, lookY: 0 }, push: 0, drift: 0 });
  // S13 the lift, side view
  dir.add({ t0: T0(13), from: { pos: [170, 24, -95], look: [0, 40, -35] }, to: { pos: [150, 40, -55], look: [0, 55, -15] }, drift: 0.2, push: 0.06 });
  // S14 capsules pop on, close along the rim
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(84, 52, k), lerp(20, 40, k), lerp(-58, -66, k)], look: [lerp(48, 22, k), lerp(30, 56, k), WZ] }; });
  // S15 ride with a capsule, looking out over the city
  const rideI = idxNear(150, T0(15) + D(15) * 0.5);
  dir.follow(T0(15), (t, u) => { const c = capWorld(rideI, t); const o = V3(Math.cos(capAng(rideI, t)), Math.sin(capAng(rideI, t)), 0).multiplyScalar(6); const a = -0.9 + 1.6 * u; return { pos: [c.x + o.x * 0.5 + Math.sin(a) * 12, c.y + o.y * 0.5 + 3.5, c.z + Math.cos(a) * 12], look: [c.x - Math.sin(a) * 40, c.y - 8, c.z - Math.cos(a) * 40] }; });
  // S16 boarding at the bottom
  const boardI = idxNear(270, T0(16) + D(16) * 0.5);
  dir.follow(T0(16), (t, u) => { const c = capWorld(boardI, t); return { pos: [c.x + 12 - 22 * u, PIERY + 3.2, WZ - 19 + 4 * u], look: [c.x + 2 - 3 * u, PIERY + 2, WZ - 7] }; });
  // S17 Gus vs capsule numbers
  dir.follow(T0(17), (t, u) => { const a = capWorld(j12, t), b = capWorld(jNext, t), m = a.lerp(b, 0.5), q = -0.75 + 1.3 * u, r = 26 - 4 * u; return { pos: [m.x + Math.sin(q) * r, m.y + 2, m.z - Math.cos(q) * r], look: [m.x, m.y + 1.5, m.z] }; });
  // S18-S19 golden hour reveal from the water
  dir.follow(T0(18), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-55, -175, k), lerp(4, 38, k), lerp(-70, -215, k)], look: [lerp(-5, 0, k), lerp(38, 72, k), WZ] }; });
  // S20 Gus riding on the roof of capsule 12
  dir.follow(T0(20), (t, u) => { const c = capWorld(j12, t).add(V3(0, 2.25, -0.6)), a = -0.9 + 1.8 * u; return { pos: [c.x + Math.sin(a) * 7.5, c.y + 2.2 - u, c.z - Math.cos(a) * 7.5], look: [c.x, c.y + 1.2, c.z] }; });

  // post-camera overlays: HUD labels, live counters, caption-band guard for world bubbles
  dir.post.push((t, cam) => {
    hud.forEach(h => { if (t >= h.a && t < h.b) placeHud(h.s, cam, h.sx, h.sy, h.frac, prog(t, h.a, 0.4, ease.back)); else h.s.visible = false; });
    const inLift = t >= T0(13) && t < T0(14);
    if (inLift) {
      const deg = Math.round(liftK(t) * 90); angLbl.userData.set(`${deg}\u00b0`);
      placeHud(angLbl, cam, 0, 0.74, 0.11, prog(t, T0(13), 0.4, ease.back));
      const txt = t < liftT.a + 1.6 ? '1999' : t < liftT.b65 ? '2\u00b0 PER HOUR' : t < liftT.p1 ? 'WAIT 1 WEEK' : t < liftT.up ? 'FINAL LIFT' : 'UPRIGHT!';
      stepLbl.userData.set(txt); placeHud(stepLbl, cam, 0, 0.4, 0.075, 1);
    } else { angLbl.visible = false; stepLbl.visible = false; }
    [where, next, hey, warnRiver].forEach(b => bandGuard(cam, b));
  });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(6), T0(9), at(/^64/, null), at(/1999/, null), at(/^65/, null), at(/^32/, null), at(/^26/, null), at(/^13/, null), at(/^135/, null), T0(19) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < 1e8 && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.1, type: 'thud' }, { t: T0(7) + 2.2, type: 'ding' }, { t: T0(8) + 1.0, type: 'thud' }, { t: T0(10) + 2.6, type: 'ding' }, { t: liftT.up, type: 'thud' }, { t: T0(17) + 0.15 * D(17), type: 'pop' });

  // framing checks: the Gus and boarding cameras must see their subjects
  scene.updateMatrixWorld(true);
  const occ = []; [wheel, frame].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  for (const tt of [T0(17) + 0.5, T0(17) + D(17) * 0.8]) {
    dir.apply(tt); const a = capWorld(j12, tt);
    if (!kit.isClear(occ, camera.position.toArray(), [a.x, a.y + 2, a.z], 3)) console.error(`london-eye: Gus shot blocked at ${tt.toFixed(1)}`);
  }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`london-eye: capsule 12 = index ${j12}, ride ${rideI}, board ${boardI}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

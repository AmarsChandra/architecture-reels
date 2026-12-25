// Bell Rock Lighthouse — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { MH, NC, CH, SOLID, R0, R1, radiusAt, fm, courseBlocks, stoneTexture, seaPatch, spray, rowBoat, animRow, ship, house,
  withFollow, liveLabel, bandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (renderer) renderer.localClippingEnabled = true;
  scene.fog.near = 380; scene.fog.far = 1500;
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? (S[a + 1] ? T0(a + 1) : 1e9) : (S[b] ? T0(b) : 1e9));

  const BASE = 0.5;                       // reef pad height = tower base
  const topOf = n => BASE + n * CH;       // top of course n-1
  const BH = V(17, 0, -9);                // beacon house
  const SHIP = V(125, 0, 70);             // the Smeaton at anchor
  const AY = V(1400, 0, 0);               // Arbroath yard (quay edge at AY.x)

  // ---------------- sky: low-poly clouds ----------------
  const cloudMat = kit.mat(0xffffff, { unique: true, roughness: 1 }); cloudMat.flatShading = true; cloudMat.fog = false;
  const rCl = rng(77);
  for (let n = 0; n < 50; n++) {
    const g = new THREE.Group(), a = rCl() * Math.PI * 2, d = 600 + rCl() * 900; g.position.set(Math.cos(a) * d, 180 + rCl() * 200, Math.sin(a) * d); scene.add(g);
    for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); m.scale.set(35 + rCl() * 35, 14 + rCl() * 10, 26 + rCl() * 26); m.position.set((q - 1.5) * 40, rCl() * 10, rCl() * 20); g.add(m); }
  }

  // ---------------- sea ----------------
  const farSea = kit.water(scene, [6000, 6000], [0, -1.6, 0]); farSea.material = new THREE.MeshStandardMaterial({ color: 0x3f86ad, roughness: 0.5 });
  const sea = seaPatch(scene, 360, 110, 0x3a83ac);
  // reef breaker term: extra chop where the water meets the reef ellipse
  const reefE = (x, z) => Math.sqrt((x / 44) ** 2 + (z / 22) ** 2);
  const reefChop = (x, z, t) => { const e = reefE(x, z); const w = Math.exp(-((e - 1.05) ** 2) / 0.02); return w * (0.55 + 0.45 * Math.sin(t * 3.1 + x * 0.3 + z * 0.2)) * 0.9; };
  const seaL = t => {
    if (t < T0(1)) return 0.45;
    if (t < T0(4)) return -0.9;
    if (t < T0(5)) { const u = (t - T0(4)) / D(4); return u < 0.45 ? lerp(1.2, -0.9, ease.inOut(u / 0.45)) : u < 0.7 ? -0.9 : lerp(-0.9, 1.0, ease.inOut((u - 0.7) / 0.3)); }
    if (t < T0(6)) return -0.8;
    if (t < T0(8)) return 0.9;
    if (t < T0(9)) return -0.6;
    if (t < T0(10)) return 0.2;
    if (t < T0(12)) return -0.9;
    if (t < T0(14)) return 0.2;
    if (t < T0(15)) return lerp(0.6, 1.3, prog(t, T0(14), D(14)));
    if (t < T0(17)) return 0.3;
    return 0.8;
  };
  const seaA = t => (t >= T0(3) && t < T0(4)) ? 1.0 : (t < T0(1) ? 0.85 : 0.7);

  // ---------------- the reef ----------------
  const reef = new THREE.Group(); scene.add(reef);
  const rR = rng(19), rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMats = [fm(kit, 0x8c4f3c), fm(kit, 0x7a4535), fm(kit, 0x9a5c44), fm(kit, 0x5b6b2e)];
  for (let n = 0; n < 170; n++) {
    const a = rR() * Math.PI * 2, rr = Math.sqrt(rR());
    const x = Math.cos(a) * 44 * rr, z = Math.sin(a) * 22 * rr;
    const m = new THREE.Mesh(rockGeo, rockMats[rR() < 0.22 ? 3 : Math.floor(rR() * 3)]);
    const s = 3 + rR() * 5; m.scale.set(s * (1 + rR()), 0.4 + rR() * 0.5 * (1 - rr * 0.6), s); m.rotation.y = rR() * 3;
    m.position.set(x, -0.15 + (1 - rr) * 0.45, z); m.castShadow = false; m.receiveShadow = true; reef.add(m);
  }
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 10.5, 1.2, 12), fm(kit, 0x8a4d3a)); pad.position.y = BASE - 0.6; pad.receiveShadow = true; reef.add(pad);

  // ---------------- spray ----------------
  const spr = spray(kit, scene, s => rng(s), 1100);
  const burst = (t0, p, dir, n = 40, speed = 9, o = {}) => spr.userData.add({ t0, p, dir, n, speed, ...o });

  // ---------------- gulls ----------------
  const gulls = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g);
    const body = kit.box(g, [0.9, 0.25, 0.25], 0, [0, 0, 0], { material: fm(kit, 0xf4f4f0), center: true });
    const wings = [];
    for (const s of [1, -1]) { const p = new THREE.Group(); g.add(p); const w = kit.box(p, [0.5, 0.06, 1.1], 0, [0, 0, 0.55 * s], { material: fm(kit, 0xdfe3e6), center: true }); p.userData.s = s; wings.push(p); }
    gulls.push({ g, wings, r: 26 + (n % 5) * 9, h: 14 + (n % 4) * 7, w: 0.35 + (n % 3) * 0.1, ph: n * 0.9 });
  }

  // ---------------- ships and boats ----------------
  const hookShip = ship(kit, scene, 0x2f3b4a);
  const smeaton = ship(kit, scene, 0x4a2e20); smeaton.position.copy(SHIP); smeaton.rotation.y = 2.3;
  const boats = []; for (let n = 0; n < 3; n++) boats.push(rowBoat(kit, scene, 3));
  const boatPath = (k) => { const A = V(SHIP.x - 14, 0, SHIP.z - 10), B = V(30, 0, 12); return { p: A.clone().lerp(B, k), yaw: Math.atan2(-(B.z - A.z), B.x - A.x) + Math.PI }; };

  // ---------------- naive brick tower (S1–S3) ----------------
  const BRN = 16, BRK = 12, BRR = 3.6, BRH = 0.95;
  const brickMats = [fm(kit, 0xb5563c), fm(kit, 0xa04a34), fm(kit, 0xc2654a)];
  const bricks = [], rB = rng(5);
  for (let c = 0; c < BRN; c++) for (let k = 0; k < BRK; k++) {
    const a = (k + (c % 2) * 0.5) / BRK * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.86, BRH * 0.94, 1.1), brickMats[(c + k) % 3]); m.castShadow = m.receiveShadow = true;
    const p0 = V(Math.cos(a) * BRR, BASE + c * BRH + BRH / 2, Math.sin(a) * BRR);
    m.position.copy(p0); m.rotation.y = -a + Math.PI / 2; scene.add(m);
    bricks.push({ m, c, a, p0, ry: m.rotation.y, v: V(10 + rB() * 10, 4 + rB() * 8, (rB() - 0.5) * 12), sp: V(rB() * 6, rB() * 6, rB() * 6), dl: (BRN - c) * 0.025 + rB() * 0.15 });
  }
  const brickCap = kit.box(scene, [BRR * 2.2, 0.4, BRR * 2.2], 0, [0, BASE + BRN * BRH, 0], { material: fm(kit, 0x7b8188) });

  // ---------------- breaker waves (moving crests) ----------------
  const crestMat = fm(kit, 0x5aa2c8), foamMat = fm(kit, 0xf3f8fa);
  const breaker = new THREE.Group(); scene.add(breaker);
  { const cg = new THREE.CylinderGeometry(2.6, 2.6, 46, 7, 1, false, 0, Math.PI); cg.rotateX(Math.PI / 2); cg.rotateZ(Math.PI / 2);
    const c = new THREE.Mesh(cg, crestMat); c.scale.set(1.0, 1, 1); breaker.add(c);
    const rF = rng(3); for (let n = 0; n < 26; n++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + rF() * 0.6, 0), foamMat); f.position.set(0.6 + rF() * 1.2, 2.2 + rF() * 0.6, -22 + n * 1.75); breaker.add(f); } }
  breaker.rotation.y = 0;
  // {t0, dur, x0, x1, z, h, yaw}
  const waves = [];
  const wave = (t0, dur, x0, x1, h = 1, z = 0, yaw = 0) => waves.push({ t0, dur, x0, x1, h, z, yaw });

  // ---------------- the real tower ----------------
  const granite = stoneTexture(rng, [176, 168, 160], 4), sandst = stoneTexture(rng, [200, 168, 132], 5);
  const cutPlane = new THREE.Plane(V(0, 0, -1), 0.0);
  const shellMats = [];
  const shell = [];
  for (let k = 1; k < NC; k++) {
    const rb = radiusAt(k * CH), rt = radiusAt((k + 1) * CH);
    const tex = (k < 12 ? granite : sandst).clone(); tex.needsUpdate = true; tex.repeat.set(Math.round(2 * Math.PI * rb / 6), 0.25); tex.offset.set(k * 0.37, (k % 4) * 0.25);
    const mtl = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, side: THREE.DoubleSide }); shellMats.push(mtl);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, CH * 0.985, 30, 1), mtl); m.position.y = BASE + k * CH + CH / 2; m.castShadow = m.receiveShadow = true; scene.add(m); shell.push({ m, k });
  }
  // course 0: dovetailed ring, assembled block by block (S10–S11)
  const c0 = courseBlocks(R0, CH, true, 12);
  const gMats = [fm(kit, 0xc9c0b6), fm(kit, 0x9d8f86), fm(kit, 0xb7a89a)];
  const c0m = c0.map((b, i) => { const m = new THREE.Mesh(b.geo, gMats[i % 3]); m.castShadow = m.receiveShadow = true; m.position.y = BASE; scene.add(m); return { m, ...b, i }; });
  const pins = [];
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * Math.PI * 2, r = R0 * 0.78; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 6), fm(kit, 0x8a6240)); p.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r); p.castShadow = true; scene.add(p); pins.push(p); }
  // cutaway face (S13): solid lower part, rooms above
  const prof = new THREE.Shape(); const NP = 24;
  prof.moveTo(-radiusAt(0), 0);
  for (let i = 1; i <= NP; i++) { const y = i / NP * MH; prof.lineTo(-radiusAt(y), y); }
  for (let i = NP; i >= 0; i--) { const y = i / NP * MH; prof.lineTo(radiusAt(y), y); }
  for (let y = SOLID + 0.6; y < MH - 1; y += 3.6) { const h = new THREE.Path(), r = Math.min(radiusAt(y + 3) - 0.9, 2.2); h.moveTo(-r, y); h.lineTo(r, y); h.lineTo(r, y + 3.0); h.lineTo(-r, y + 3.0); h.lineTo(-r, y); prof.holes.push(h); }
  const topClip = new THREE.Plane(V(0, -1, 0), 10);
  const secMat = new THREE.MeshStandardMaterial({ color: 0xe8843f, roughness: 0.9, clippingPlanes: [topClip] });
  const solidCut = new THREE.Plane(V(0, -1, 0), BASE + SOLID), aboveCut = new THREE.Plane(V(0, 1, 0), -(BASE + SOLID));
  secMat.clippingPlanes = [topClip, solidCut];
  const secMat2 = new THREE.MeshStandardMaterial({ color: 0xcfb08c, roughness: 0.9, clippingPlanes: [topClip, aboveCut] });
  const secGeo = new THREE.ExtrudeGeometry(prof, { depth: 0.12, bevelEnabled: false });
  const section = new THREE.Group(); scene.add(section); section.visible = false;
  for (const m of [secMat, secMat2]) { const sm = new THREE.Mesh(secGeo, m); sm.position.set(0, BASE, -0.06); section.add(sm); }
  { const ln = new THREE.Mesh(new THREE.BoxGeometry(radiusAt(SOLID) * 2 + 0.3, 0.18, 0.3), fm(kit, 0x2b2b2b)); ln.position.set(0, BASE + SOLID, 0.05); section.add(ln); }
  const solidBand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), fm(kit, 0xffffff)); solidBand.visible = false;
  // mortar disc + footprints (S15)
  const GUSC = 14; const gusTop = topOf(GUSC);
  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(radiusAt(GUSC * CH) - 0.05, radiusAt(GUSC * CH) - 0.05, 0.12, 30), fm(kit, 0x9a9690)); mortar.position.y = gusTop + 0.06; mortar.receiveShadow = true; scene.add(mortar);
  const prints = [];
  for (const [px, pz, ry] of [[0.6, 0.5, 0.2], [1.3, 1.1, -0.1], [-0.2, -0.1, 0.4]]) {
    const g = new THREE.Group(); g.position.set(px, gusTop + 0.125, pz); g.rotation.y = ry; scene.add(g);
    for (const a of [-0.5, 0, 0.5]) { const toe = kit.box(g, [0.42, 0.02, 0.08], 0, [0, 0, 0], { material: fm(kit, 0x45423e), center: true }); toe.rotation.y = a; toe.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); }
    kit.box(g, [0.25, 0.02, 0.07], 0, [-0.12, 0, 0], { material: fm(kit, 0x45423e), center: true });
    g.scale.setScalar(1.3); prints.push(g);
  }
  // lantern
  const lantern = new THREE.Group(); lantern.position.y = BASE + MH; scene.add(lantern);
  kit.box(lantern, [0.1, 0.1, 0.1], 0, [0, 0, 0]);
  { const gal = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 2.5, 0.5, 24), fm(kit, 0x4a4f55)); gal.position.y = 0.25; gal.castShadow = true; lantern.add(gal);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; kit.rod(lantern, [Math.cos(a) * 3.15, 0.5, Math.sin(a) * 3.15], [Math.cos(a) * 3.15, 1.6, Math.sin(a) * 3.15], 0.05, 0, { material: fm(kit, 0x2f3338) }); }
    const rail = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.07, 6, 32), fm(kit, 0x2f3338)); rail.rotation.x = Math.PI / 2; rail.position.y = 1.6; lantern.add(rail);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.0, 16), fm(kit, 0xe9e4da)); base.position.y = 1.0; lantern.add(base);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 2.4, 16), new THREE.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffd76a, emissiveIntensity: 0.6, roughness: 0.2, transparent: true, opacity: 0.85 })); glass.position.y = 2.7; lantern.add(glass);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; kit.rod(lantern, [Math.cos(a) * 1.78, 1.5, Math.sin(a) * 1.78], [Math.cos(a) * 1.78, 3.9, Math.sin(a) * 1.78], 0.06, 0, { material: fm(kit, 0x2f3338) }); }
    const dome = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.6, 16), fm(kit, 0x2d5a4a)); dome.position.y = 4.7; dome.castShadow = true; lantern.add(dome);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), fm(kit, 0x2f3338)); ball.position.y = 5.7; lantern.add(ball); }
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Group(); beam.position.y = 2.7; lantern.add(beam);
  for (const s of [1, -1]) { const cg = new THREE.ConeGeometry(4.5, 70, 18, 1, true); cg.translate(0, -35, 0); cg.rotateZ(s * Math.PI / 2); const m = new THREE.Mesh(cg, beamMat); beam.add(m); }
  const keepers = [kit.person(lantern, [2.7, 0.5, 0.8], 1.0), kit.person(lantern, [-1.0, 0.5, 2.6], 1.0)];

  // ---------------- beacon house on legs (S7+) ----------------
  const bh = new THREE.Group(); bh.position.copy(BH); scene.add(bh);
  const timber = fm(kit, 0x7a5636), timberD = fm(kit, 0x5a3e26);
  const legs = [], LEGH = 11;
  for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 3.5], [0, 0]]) legs.push(kit.rod(bh, [x * 1.35, 0, z * 1.35], [x, LEGH, z], 0.32, 0, { material: timber, shadow: true }));
  const braces = [];
  for (const [a, b] of [[[-4.7, 0.5, -4.7], [3.5, 8, -3.5]], [[4.7, 0.5, -4.7], [-3.5, 8, -3.5]], [[-4.7, 0.5, 4.7], [3.5, 8, 3.5]], [[4.7, 0.5, 4.7], [-3.5, 8, 3.5]], [[-4.7, 0.5, -4.7], [-3.5, 8, 3.5]], [[4.7, 0.5, 4.7], [3.5, 8, -3.5]]]) braces.push(kit.rod(bh, a, b, 0.16, 0, { material: timberD, shadow: true }));
  const cabin = new THREE.Group(); cabin.position.y = LEGH; bh.add(cabin);
  kit.box(cabin, [9, 0.4, 9], 0, [0, 0, 0], { material: timberD });
  kit.box(cabin, [7, 3.4, 7], 0, [0, 0.4, 0], { material: fm(kit, 0x9b7650) });
  for (const [x, z] of [[0, 3.52], [3.52, 0]]) kit.box(cabin, [x ? 0.1 : 1.4, 1.0, z ? 0.1 : 1.4], 0, [x, 2.0, z], { material: fm(kit, 0xf2d28a, { emissive: 0xf2b84a, emissiveIntensity: 0.3 }) });
  { const rg = new THREE.ConeGeometry(5.6, 2.6, 4); rg.rotateY(Math.PI / 4); const roof = new THREE.Mesh(rg, fm(kit, 0x4a3a2e)); roof.position.y = 5.1; roof.castShadow = true; cabin.add(roof); }
  for (let i = 0; i < 12; i++) { const x = -4.4 + (i % 6) * 1.76, z = i < 6 ? -4.4 : 4.4; kit.rod(cabin, [x, 0.4, z], [x, 1.4, z], 0.05, 0, { material: timberD }); }
  const deckers = [kit.person(cabin, [-2.5, 0.4, 4.0], 1), kit.person(cabin, [2.0, 0.4, 4.1], 1), kit.person(cabin, [4.0, 0.4, 1.5], 1)];
  const bunks = []; // little window glow handled by material
  const bridge = new THREE.Group(); scene.add(bridge);
  { const A = V(BH.x - 4.5, BH.y + LEGH + 0.2, BH.z + 2), B = V(radiusAt(LEGH - 0.5) * 0.85, BASE + LEGH - 0.5, -2.5);
    const len = A.distanceTo(B), m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.25, 1.4), timberD); m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(B); m.rotateY(Math.PI / 2); m.castShadow = true; bridge.add(m); }

  // ---------------- workers on the reef ----------------
  const reefCrew = [];
  for (const [x, z] of [[8, 6], [-6, 7], [5, -7], [-8, -3], [9, -2], [-3, 9]]) reefCrew.push(kit.person(scene, [x, BASE, z], 1));
  const mason = kit.person(scene, [-9, BASE, 9.5], 1.05);
  const hammer = kit.box(scene, [0.15, 0.9, 0.15], 0, [0, 0, 0], { material: fm(kit, 0x3b3b3b) });
  const masonBlock = kit.box(scene, [1.8, 0.9, 1.2], 0, [-7.4, BASE, 9.5], { material: gMats[0] });

  // ---------------- Arbroath yard ----------------
  const yard = new THREE.Group(); yard.position.copy(AY); scene.add(yard);
  kit.box(yard, [700, 2.2, 900], 0, [350, -1.4, 0], { material: fm(kit, 0xb8b08f) });
  kit.box(yard, [2.4, 2.6, 900], 0, [0.6, -1.8, 0], { material: fm(kit, 0x8a6a55) });  // quay wall
  const rH = rng(41), townC = [0xb0634a, 0xc27b5c, 0xa8574a, 0xd0a184], roofC = [0x4b4f58, 0x5a4a44, 0x3f4650];
  for (let n = 0; n < 60; n++) { const x = 70 + (n % 10) * 16 + rH() * 4, z = -140 + Math.floor(n / 10) * 48 + rH() * 8; house(kit, yard, [x, z], 10 + rH() * 4, 7 + rH() * 2, 6 + rH() * 5, townC[n % 4], roofC[n % 3], (rH() - 0.5) * 0.2); }
  { const abbey = new THREE.Group(); abbey.position.set(120, 0, 120); yard.add(abbey);
    kit.box(abbey, [10, 24, 10], 0, [0, 0, 0], { material: fm(kit, 0xa8574a) }); kit.box(abbey, [34, 14, 12], 0, [22, 0, 0], { material: fm(kit, 0xb0634a) });
    const ow = new THREE.Mesh(new THREE.TorusGeometry(3, 0.6, 6, 16), fm(kit, 0x8a4535)); ow.position.set(5.2, 18, 0); ow.rotation.y = Math.PI / 2; abbey.add(ow); }
  const platform = kit.box(yard, [26, 0.6, 26], 0, [22, 0.8, 0], { material: fm(kit, 0x9e8d72) });
  const yardC = courseBlocks(4.6, 1.0, false, 12);
  const sMats = [fm(kit, 0xcba684), fm(kit, 0xbf9876), fm(kit, 0xd6b391)];
  const yardBlocks = yardC.map((b, i) => { const m = new THREE.Mesh(b.geo, sMats[i % 3]); m.castShadow = m.receiveShadow = true; m.position.set(22, 1.4, 0); yard.add(m); return { m, ...b }; });
  const yardMasons = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; yardMasons.push(kit.person(yard, [22 + Math.cos(a) * 7.2, 1.1, Math.sin(a) * 7.2], 1)); }
  const rS = rng(9);
  for (let n = 0; n < 26; n++) kit.box(yard, [1.8, 0.9, 1.1], 0, [42 + (n % 5) * 2.2, 0.8 + Math.floor(n / 10) * 0.9, -12 + (Math.floor(n / 5) % 2) * 1.4 + (rS() - 0.5) * 0.3], { material: sMats[n % 3] });
  for (let n = 0; n < 20; n++) kit.box(yard, [1.8, 0.9, 1.1], 0, [42 + (n % 4) * 2.2, 0.8 + Math.floor(n / 8) * 0.9, 12 + (Math.floor(n / 4) % 2) * 1.4], { material: gMats[n % 3] });
  const cart = new THREE.Group(); yard.add(cart);
  kit.box(cart, [4, 0.3, 2], 0, [0, 1.0, 0], { material: timber });
  kit.box(cart, [1.8, 0.9, 1.1], 0, [0, 1.3, 0], { material: sMats[0] });
  for (const z of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 10), timberD); w.rotation.x = Math.PI / 2; w.position.set(0, 0.8, z); cart.add(w); }
  const horse = new THREE.Group(); horse.position.x = 4.2; cart.add(horse);
  kit.box(horse, [2.6, 1.1, 0.9], 0, [0, 1.2, 0], { material: fm(kit, 0x6b4a32) }); const hh = kit.box(horse, [1.2, 0.6, 0.5], 0, [1.6, 2.2, 0], { material: fm(kit, 0x6b4a32) }); hh.rotation.z = -0.6;
  const hLegs = []; for (const [x, z] of [[-1, -0.3], [-1, 0.3], [1, -0.3], [1, 0.3]]) hLegs.push(kit.box(horse, [0.25, 1.2, 0.25], 0, [x, 0, z], { material: fm(kit, 0x5a3c28) }));
  const sloop = ship(kit, scene, 0x3a4c5a); sloop.position.set(AY.x - 10, 0, -6); sloop.rotation.y = Math.PI / 2; sloop.scale.setScalar(0.7);
  const derrick = kit.rod(yard, [3, 0, -6], [-6, 14, -6], 0.25, 0, { material: timberD });
  const dCable = kit.rod(yard, [-6, 14, -6], [-6, 4, -6], 0.05, 0, { material: fm(kit, 0x333333) });
  const dBlock = kit.box(yard, [1.8, 0.9, 1.1], 0, [-6, 3, -6], { material: sMats[1] });

  // ---------------- balance crane (S16) ----------------
  const crane = new THREE.Group(); scene.add(crane);
  const iron = fm(kit, 0x2f3338), ironR = fm(kit, 0xb5452e);
  kit.box(crane, [0.5, 7, 0.5], 0, [0, 0, 0], { material: iron });
  const arm = new THREE.Group(); arm.position.y = 7; crane.add(arm);
  kit.box(arm, [16, 0.45, 0.45], 0, [1, 0, 0], { material: ironR, center: true });
  kit.rod(arm, [-7, 0, 0], [0, 2.2, 0], 0.08, 0, { material: iron }); kit.rod(arm, [9, 0, 0], [0, 2.2, 0], 0.08, 0, { material: iron });
  kit.box(arm, [1.6, 1.6, 1.6], 0, [-6.6, -1.8, 0], { material: fm(kit, 0x55595e) });
  const cCable = kit.rod(arm, [8.6, 0, 0], [8.6, -1, 0], 0.06, 0, { material: iron });
  const cBlock = kit.box(arm, [1.8, 0.9, 1.1], 0, [8.6, -3, 0], { material: sMats[0], center: true });
  const topCrew = [kit.person(scene, [0, 0, 0], 1), kit.person(scene, [0, 0, 0], 1), kit.person(scene, [0, 0, 0], 1)];

  // dimension rod (S17)
  const lineMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb400, emissiveIntensity: 0.5 });
  const hRod = kit.rod(scene, [-10, BASE, 6], [-10, BASE + MH + 5, 6], 0.18, 0, { material: lineMat }); hRod.visible = false;

  // ---------------- Gus + bubbles ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const bubSoak = kit.bubble(scene, 'Soaked!', [0, 0, 0], 1.3); bubSoak.visible = false;
  const bubOi = kit.bubble(scene, 'Oi!', [0, 0, 0], 1.1); bubOi.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); bubNext.visible = false;
  const masonTop = kit.person(scene, [-radiusAt(GUSC * CH) + 1.0, gusTop, -1.2], 1.0);

  // ---------------- HUD labels (pinned to the frame, clear of the caption band at 42–58 % height) ----------------
  const HUD = [];
  const hud = (o, fx, fy, frac) => { HUD.push({ o, fx, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const L = (txt, fy, frac, opt = {}) => hud(kit.label(scene, txt, [0, 0, 0], 4, opt), 0, fy, frac);
  const TOP = 0.72, BOT = -0.68;
  const lblSea = L('NORTH SEA · 18 km OUT', TOP, 0.07);
  const lblGone = L('WASHED AWAY', BOT, 0.08, { color: '#ffd2c8' });
  const lblTide = hud(liveLabel(scene, [0, 0, 0], 4, { maxChars: 14 }), 0, TOP, 0.075);
  const lblRow = L('ROW OUT EVERY TIDE', BOT, 0.07);
  const lbl15 = L('15 BUNKS ON STILTS', TOP, 0.075);
  const lblYard = L('ARBROATH YARD', TOP, 0.08), lblFit = L('TEST-FITTED ASHORE', BOT, 0.07);
  const lblDove = L('DOVETAILED', TOP, 0.09), lblPins = L('+ OAK PINS', BOT, 0.075);
  const lbl13 = L('≈ 13 m WIDE BASE', TOP, 0.075), lbl9 = L('9 m SOLID STONE', BOT, 0.075, { color: '#ffe0b0' });
  const lblCrane = L('BALANCE CRANE', TOP, 0.08);
  const lbl35 = L('35 m', TOP, 0.11), lbl1810 = L('FINISHED 1810', BOT, 0.08);
  const lblSt = L('ROBERT STEVENSON', 0.8, 0.065), lblRe = L('+ JOHN RENNIE, CHIEF ENGINEER', 0.45, 0.05), lblDeb = L('CREDIT: STILL DEBATED', BOT, 0.06, { color: '#ffe0b0' });
  const title = L('BELL ROCK LIGHTHOUSE', 0.74, 0.07), sub = L('OFF ARBROATH, SCOTLAND · 1810', -0.7, 0.05);
  const showHud = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.45, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };

  // ---------------- events: waves + spray ----------------
  // S0: breakers over the submerged reef
  for (let k = 0; k < 9; k++) { const tt = 0.1 + k * 0.55; burst(tt, [-44 + (k % 3) * 5, 1.0, -14 + (k * 7) % 22], [-0.3, 1.3, 0], 60, 10, { spread: 0.9, life: 1.5, size: 1.8 }); }
  // S3: the storm wave hits the brick tower
  const tHit = T0(3) + 0.9;
  wave(T0(2) + 0.1, tHit - T0(2) - 0.1, -60, -3.5, 1.3);
  burst(tHit, [-3.5, 3, 0], [0.6, 1.2, 0], 120, 11, { spread: 1.0, life: 1.8, size: 1.5 });
  burst(tHit + 0.3, [-3, 8, 0], [0.8, 1.0, 0], 80, 9, { spread: 1.1, life: 1.6, size: 1.3 });
  // S7: waves under the beacon house
  wave(T0(7) + 0.2, 3.6, BH.x - 50, BH.x + 40, 0.8, BH.z);
  burst(T0(7) + 2.0, [BH.x - 4, 1.5, BH.z], [0.4, 1, 0], 50, 8, { spread: 1, life: 1.4 });
  // S8: mason gets splashed
  const tSoak = T0(8) + 0.7;
  burst(tSoak, [-14, 0.6, 10], [0.6, 1.0, 0], 90, 10, { spread: 0.8, life: 1.5, size: 1.1 });
  // S11: wave hits the finished course, nothing moves
  const tLock = T0(11) + 3.6;
  wave(tLock - 1.4, 1.4, -40, -R0 - 1, 0.9);
  burst(tLock, [-R0, 1.2, 0], [0.4, 1.2, 0], 110, 10, { spread: 1.1, life: 1.6, size: 1.3 });
  // S14: surges run up the flared base (particles along the profile)
  const surges = [T0(14) + 0.1, T0(14) + 1.0, T0(14) + 1.8];
  surges.forEach((s, n) => burst(s + 0.5, [-radiusAt(2) - 0.5, 2.5, 2 * (n - 1)], [-0.4, 1.4, 0.3 * (n - 1)], 70, 11, { spread: 0.7, life: 1.7, size: 1.2 }));
  // S17–S20: regular breakers on the reef for life
  for (let tt = T0(16); tt < timing.duration + 1; tt += 0.9) { const a = tt * 2.3; burst(tt, [Math.cos(a) * 40, 0.8, Math.sin(a) * 19], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 30, 8, { spread: 0.9, life: 1.4, size: 1.3 }); }
  for (let tt = T0(19); tt < timing.duration + 1; tt += 1.6) burst(tt, [-radiusAt(1) - 0.4, 1.5, (tt % 3) - 1.5], [-0.3, 1.3, 0], 60, 10, { spread: 0.8, life: 1.6, size: 1.3 });
  // surge "sheet" climbing the base: a translucent ring
  const surgeMat = new THREE.MeshStandardMaterial({ color: 0xe8f6fb, transparent: true, opacity: 0.85, roughness: 0.4, side: THREE.DoubleSide }); surgeMat.flatShading = true;
  const surge = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, Math.PI * 0.75, Math.PI * 1.1), surgeMat); scene.add(surge); surge.visible = false;

  // ---------------- helpers ----------------
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const nCourses = t => {           // shell courses shown (excluding course 0)
    if (t < T0(12)) return 0;
    if (t < T0(13)) return 1;
    if (t < T0(14)) return Math.round(lerp(1, 12, prog(t, T0(13) + 0.1, 2.3, ease.inOut)));
    if (t < T0(16)) return GUSC - 1;
    if (t < T0(17)) return Math.round(lerp(GUSC - 1, NC - 1, prog(t, T0(16) + 0.3, D(16) - 0.4, ease.inOut)));
    return NC - 1;
  };
  const gusPos = (t) => {
    // returns null if hidden; [pos, rotY, flapping]
    if (t >= T0(15) && t < T0(16)) {
      const k = prog(t, T0(15), 1.3, ease.out), lift = prog(t, T0(15) + 2.5, 1.2, ease.in);
      const p = V(lerp(-12, 0.4, k) + lift * 8, gusTop + 0.12 + lerp(8, 0, k) + lift * 7, lerp(9, 0.4, k) + lift * 6);
      return [p, -0.9, k < 0.98 || lift > 0];
    }
    if (t >= T0(20) - 0.2) {
      const k = prog(t, T0(20) - 0.2, 1.4, ease.out), y = BASE + MH + 5.85;
      return [V(lerp(-14, 0, k), y + lerp(9, 0, k), lerp(10, 0.1, k)), 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), k < 0.98];
    }
    return null;
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    const atYard = inS(t, 9);
    focusSun(atYard ? AY.x + 20 : 0, 0, gk);

    // sea follows the camera
    const cp = camera.position;
    sea.userData.update(t, cp.x, cp.z, seaL(t), seaA(t), atYard ? null : reefChop);
    farSea.position.y = seaL(t) - 1.4;
    spr.userData.update(t);

    // gulls
    gulls.forEach((gl, n) => { const a = t * gl.w + gl.ph; gl.g.position.set(Math.cos(a) * gl.r, gl.h + Math.sin(t * 1.3 + n) * 1.5, Math.sin(a) * gl.r * 0.7); gl.g.rotation.y = -a - Math.PI / 2; gl.wings.forEach(w => (w.rotation.x = Math.sin(t * 9 + n) * 0.6 * w.userData.s)); gl.g.visible = !atYard; });

    // ships
    hookShip.visible = t < T0(1) || t >= T0(17);
    if (t < T0(1)) { hookShip.position.set(-128 + t * 7, Math.sin(t * 1.4) * 0.3, -6); hookShip.rotation.set(Math.sin(t * 1.1) * 0.04, 0, Math.sin(t * 0.9) * 0.03); }
    else { hookShip.position.set(-160 + (t - T0(17)) * 5, Math.sin(t * 1.4) * 0.3, -140); hookShip.rotation.set(Math.sin(t * 1.1) * 0.04, 0, 0); }
    smeaton.visible = t >= T0(4) && t < T0(17);
    smeaton.position.y = Math.sin(t * 1.2) * 0.25; smeaton.rotation.x = Math.sin(t * 1.0) * 0.03;
    boats.forEach((b, n) => {
      b.visible = (t >= T0(5) && t < T0(6)) || (t >= T0(10) && t < T0(12));
      const k = ((t - T0(5)) * 0.07 + n / 3 + 0.08) % 1, { p, yaw } = boatPath(k);
      b.position.set(p.x, seaL(t) + 0.2 + Math.sin(t * 2 + n) * 0.15, p.z); b.rotation.y = yaw; b.rotation.z = Math.sin(t * 1.7 + n) * 0.04; animRow(b, t);
    });

    // naive brick tower: rises (S1), plucked + topples (S3)
    const brOn = t >= T0(1) && t < T0(4);
    const nBr = BRN * prog(t, T0(1) + 0.15, D(1) - 0.3, ease.inOut);
    bricks.forEach(b => {
      b.m.visible = brOn && b.c < nBr;
      if (!b.m.visible) return;
      const drop = clamp(nBr - b.c); const y = b.p0.y + (1 - ease.out(drop)) * 6;
      const dt = t - tHit - b.dl;
      if (dt > 0) { b.m.position.set(b.p0.x + b.v.x * dt, b.p0.y + b.v.y * dt - 9.8 * dt * dt / 2, b.p0.z + b.v.z * dt); b.m.rotation.set(b.sp.x * dt, b.ry + b.sp.y * dt, b.sp.z * dt); if (b.m.position.y < seaL(t) - 2) b.m.visible = false; }
      else { const wob = t > T0(2) ? Math.sin(t * 22) * 0.03 * (b.c / BRN) * prog(t, T0(2), 0.8) : 0; b.m.position.set(b.p0.x + wob * b.c, y, b.p0.z); b.m.rotation.set(0, b.ry, 0); }
    });
    brickCap.visible = brOn && nBr >= BRN - 0.01 && t < tHit + 0.1;

    // breaker crests
    const w = waves.find(wv => t >= wv.t0 && t < wv.t0 + wv.dur + 0.3);
    breaker.visible = !!w;
    if (w) { const k = clamp((t - w.t0) / w.dur); breaker.position.set(lerp(w.x0, w.x1, k), seaL(t) - 0.6, w.z); breaker.scale.set(1, w.h * (0.6 + 0.6 * Math.sin(k * Math.PI * 0.8)) * (t > w.t0 + w.dur ? 1 - (t - w.t0 - w.dur) / 0.3 : 1), 1); }

    // reef crew + mason
    reefCrew.forEach((p, n) => { p.visible = inS(t, 5) || inS(t, 10, 12); p.position.y = BASE + Math.abs(Math.sin(t * 6 + n)) * 0.12; p.rotation.z = Math.sin(t * 6 + n) * 0.2; });
    const mOn = inS(t, 8);
    mason.visible = hammer.visible = masonBlock.visible = mOn;
    const soakK = prog(t, tSoak + 0.25, 0.25);
    mason.rotation.z = mOn ? (t < tSoak + 0.25 ? Math.sin(t * 9) * 0.25 : 0.35 * soakK) : 0;
    hammer.position.set(-8.4, BASE + 1.4 + (t < tSoak + 0.25 ? Math.abs(Math.sin(t * 9)) * 0.6 : 1.2 * soakK), 9.5);
    pop(bubSoak, t, tSoak + 0.5, T0(9)); bubSoak.position.set(-9.2, BASE + 2.4, 9.5);

    // beacon house: legs grow, cabin drops on (S7)
    const bhOn = t >= T0(6) && t < T0(17);
    bh.visible = bhOn;
    const legK = t < T0(8) ? prog(t, T0(6) + 0.05, 2.2, ease.out) : 1;
    legs.forEach(l => kit.growRod(l, legK)); braces.forEach((b, n) => kit.growRod(b, clamp(legK * 1.4 - 0.4 - n * 0.04)));
    const cabK = t < T0(8) ? prog(t, T0(6) + 2.1, 0.8, ease.back) : 1;
    cabin.visible = cabK > 0.01; cabin.position.y = LEGH + (1 - clamp(cabK)) * 8; cabin.scale.setScalar(Math.max(0.01, 0.6 + 0.4 * cabK));
    deckers.forEach((p, n) => { p.visible = t >= T0(7) + 2.3; p.position.y = 0.4 + Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    bridge.visible = t >= T0(14) && t < T0(17);

    // Arbroath yard
    yardBlocks.forEach((b, i) => { const k = prog(t, T0(9) + 0.4 + i * 0.2, 0.5, ease.out); const dx = Math.cos(b.mid) * 3 * (1 - k), dz = -Math.sin(b.mid) * 3 * (1 - k); b.m.position.set(22 + dx, 1.4 + 2.5 * (1 - k), dz); b.m.visible = atYard && k > 0; });
    yardMasons.forEach((p, n) => { p.position.y = 1.1 + Math.abs(Math.sin(t * 7 + n)) * 0.15; p.rotation.z = Math.sin(t * 7 + n) * 0.2; });
    cart.position.set(60 + ((t - T0(9)) * 4.5), 0.8, 24 - 3); cart.rotation.y = Math.PI;
    hLegs.forEach((l, n) => (l.rotation.z = Math.sin(t * 8 + n * 1.6) * 0.4));
    const dk = ((t - T0(9)) * 0.35) % 1; dBlock.position.y = 3 + 9 * Math.sin(dk * Math.PI); dCable.scale.y = Math.max(0.1, 14 - dBlock.position.y - 0.5);
    dCable.position.set(-6, 14, -6); dCable.quaternion.setFromAxisAngle(V(1, 0, 0), Math.PI);
    sloop.position.y = Math.sin(t * 1.3) * 0.2;

    // course 0: dovetailed blocks slide in (S10–S11) and stay
    const c0On = t >= T0(10);
    c0m.forEach((b, i) => {
      b.m.visible = c0On;
      if (!c0On) return;
      let k;
      if (t < T0(11)) k = (i === 0 || i === 1) ? 0.45 + 0.12 * Math.sin(t * 6 + i * 2) : 0;   // two hover in "here's the twist"
      else k = prog(t, T0(11) + 0.1 + (i < 2 ? 0 : 0.25 + (i - 2) * 0.12), 0.55, ease.out);
      if (t < T0(11) && k === 0) { b.m.visible = false; return; }
      const dx = Math.cos(b.mid) * 1.6 * (1 - k), dz = -Math.sin(b.mid) * 1.6 * (1 - k);
      b.m.position.set(dx, BASE + 4.5 * (1 - k) * (b.ring === 0 ? 1 : 1.3), dz);
      b.m.rotation.y = (1 - k) * 0.3 + (t < T0(11) ? Math.sin(t * 5 + b.i) * 0.25 : 0);
    });
    pins.forEach((p, i) => { const tp = T0(11) + 2.3 + i * 0.07; p.visible = t >= tp && t < T0(12) + 0.5; p.position.y = BASE + CH * 0.75 + 4 * (1 - prog(t, tp, 0.3, ease.in)); });

    // shell courses
    const nc = nCourses(t);
    shell.forEach(s => (s.m.visible = s.k <= nc));
    const curTop = topOf(nc + 1);
    // cutaway in S13 (after the base has grown)
    const cutOn = t >= T0(13) + 2.6 && t < T0(14);
    shellMats.forEach(m => (m.clippingPlanes = cutOn ? [cutPlane] : []));
    section.visible = cutOn; topClip.constant = curTop;
    c0m.forEach(b => { if (cutOn) b.m.material.clippingPlanes = [cutPlane]; else b.m.material.clippingPlanes = []; });
    // surge sheet climbing the base (S14)
    const sk = surges.map(s => clamp((t - s) / 1.2)).find(k => k > 0 && k < 1);
    surge.visible = inS(t, 14) && sk != null;
    if (surge.visible) { const y = BASE + 0.2 + 9 * Math.sin(sk * Math.PI) * 0.9; const r = radiusAt(Math.max(0, y - BASE)) + 0.25; surge.position.y = (BASE + y) / 2; surge.scale.set(r + 0.3, Math.max(0.2, y - BASE), r + 0.3); }

    // mortar + Gus footprints (S15)
    mortar.visible = inS(t, 15);
    prints.forEach((p, n) => { p.visible = inS(t, 15) && t > T0(15) + 1.1 + n * 0.25; });
    masonTop.visible = inS(t, 15);
    masonTop.rotation.z = Math.sin(t * 8) * 0.15;
    pop(bubOi, t, T0(15) + 2.0, T0(16)); bubOi.position.set(masonTop.position.x, gusTop + 2.3, masonTop.position.z);

    // balance crane rides the top (S16)
    crane.visible = inS(t, 16);
    crane.position.y = curTop;
    arm.rotation.y = t * 1.3; const lift = (Math.sin(t * 2.2) * 0.5 + 0.5); cBlock.position.y = -2 - lift * 9; cCable.scale.y = Math.max(0.1, 2 + lift * 9 - 0.5);
    topCrew.forEach((p, n) => { p.visible = inS(t, 16); const a = n * 2.1 + 0.5; const r = radiusAt(curTop - BASE) * 0.6; p.position.set(Math.cos(a) * r, curTop, Math.sin(a) * r); p.rotation.z = Math.sin(t * 6 + n) * 0.2; });

    // lantern + beam
    lantern.visible = t >= T0(17);
    beam.rotation.y = t * 1.1; beamMat.opacity = 0.12 + 0.18 * gk;
    hRod.visible = inS(t, 17); if (hRod.visible) kit.growRod(hRod, prog(t, T0(17) + 0.2, 2.0, ease.out));
    keepers.forEach((p, n) => (p.visible = inS(t, 18)));

    // Gus
    const gp = gusPos(t);
    gus.visible = !!gp;
    if (gp) { gus.position.copy(gp[0]); gus.rotation.y = gp[1]; gus.userData.flap(t, gp[2]); }
    pop(bubNext, t, T0(20) + 1.0, 1e9); bubNext.position.set(0.6, BASE + MH + 7.6, 0.2);

    // HUD
    showHud(lblSea, t, 0.5, T0(1));
    showHud(lblGone, t, tHit + 0.5, T0(4));
    showHud(lblTide, t, T0(4) + 0.5, T0(5)); if (lblTide.visible) lblTide.userData.set(seaL(t) < -0.6 ? 'LOW TIDE: ≈ 2 h' : seaL(t) < 0.5 ? 'TIDE TURNING' : 'HIGH TIDE');
    showHud(lblRow, t, T0(5) + 0.6, T0(6));
    showHud(lbl15, t, T0(7) + 2.6, T0(8));
    showHud(lblYard, t, T0(9) + 0.3, T0(10)); showHud(lblFit, t, T0(9) + 2.4, T0(10));
    showHud(lblDove, t, T0(11) + 0.8, T0(12)); showHud(lblPins, t, T0(11) + 2.4, T0(12));
    showHud(lbl13, t, T0(13) + 1.0, T0(14)); showHud(lbl9, t, T0(13) + 3.0, T0(14));
    showHud(lblCrane, t, T0(16) + 0.8, T0(17));
    showHud(lbl35, t, T0(17) + 0.4, T0(18)); showHud(lbl1810, t, T0(17) + 2.2, T0(18));
    showHud(lblSt, t, T0(18) + 0.2, T0(19)); showHud(lblRe, t, T0(18) + 1.2, T0(19)); showHud(lblDeb, t, T0(18) + 3.6, T0(19));
    showHud(title, t, T0(19) + 0.6, T0(20)); showHud(sub, t, T0(19) + 1.2, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.18, drift: 0.4 }));
  // S0: low fast skim over the swell, past a sailing ship, toward the breakers
  dir.follow(0, (t, u) => { const sx = -128 + t * 7; return { pos: [sx - 30 + 64 * u, 3.4 + Math.sin(t * 1.3) * 0.3, 4.5 - 1 * u], look: [sx + lerp(4, 60, u), lerp(4, 1.5, u), lerp(-6, -4, u)] }; });
  // S1: brick tower rises
  dir.add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 28, radius2: 19, height: 6, height2: 13, a0: 1.3, a1: -0.3, lookY: 8 }, push: 0 });
  // S2–S3: storm wave plucks it apart
  dir.add({ t0: T0(2), from: { pos: [11, 4, 16], look: [0, 8, 0] }, to: { pos: [26, 9, 24], look: [2, 6, 0] }, drift: 0.6, push: 0.1 });
  // S4: tide drops, reef appears, tide returns
  dir.add({ t0: T0(4), from: { pos: [-40, 8, 26], look: [-12, 0, 5] }, to: { pos: [-17, 5, 11], look: [-2, 0, 1] }, drift: 1.0 });
  // S5: follow a rowing boat from the ship to the rock
  dir.follow(T0(5), (t, u) => { const b = boats[0].position, a = lerp(1.1, -0.5, u); return { pos: [b.x + Math.sin(a) * 11, 3.6, b.z + Math.cos(a) * 11], look: [b.x - 4, 0.6, b.z - 1] }; });
  // S6–S7: beacon house on legs
  dir.add({ t0: T0(6), from: { pos: [BH.x + 20, 3.5, BH.z + 17], look: [BH.x, 6, BH.z] }, to: { pos: [BH.x + 14, 14, BH.z + 15], look: [BH.x, 11, BH.z] }, drift: 0.7, push: 0.12 });
  // S8: mason gets splashed
  dir.add({ t0: T0(8), from: { pos: [-1, 2.6, 18], look: [-8.5, 1.3, 9.5] }, to: { pos: [-4, 2.2, 14.5], look: [-8.5, 1.5, 9.5] }, drift: 0.8, push: 0.1 });
  // S9: Arbroath yard
  dir.add({ t0: T0(9), from: { pos: [AY.x - 12, 6, -18], look: [AY.x + 4, 4, -6] }, to: { pos: [AY.x + 8, 9, 16], look: [AY.x + 22, 1.5, 0] }, drift: 0.2, push: 0 });
  // S10–S11: two blocks, then the ring locks
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(clamp((t - T0(11) - 0.3) / 2.6)), a = lerp(1.05, -0.35, ease.cruise(u)), r = lerp(10, 14, k) + (t < T0(11) ? 7 * (1 - (t - T0(10)) / D(10)) : 0); const c = [lerp(4.5, 0.5, k), lerp(-2.2, -0.5, k)]; return { pos: [c[0] + Math.sin(a) * r, lerp(4.5, 10.5, k), c[1] + Math.cos(a) * r], look: [c[0], BASE + lerp(1.5, 0.2, k), c[1]] }; });
  // S12–S13: low orbit around the flared base, ends square to the cut
  dir.add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 24, radius2: 21, height: 4, height2: 8, a0: -2.1, a1: 0.12, lookY: 6 }, push: 0, drift: 0 });
  // S14: waves surge up the curve
  dir.add({ t0: T0(14), from: { pos: [-20, 3, 13], look: [-4, 4, 0] }, to: { pos: [-15, 6, 9], look: [-3, 6, 0] }, drift: 0.8, push: 0.2 });
  // S15: Gus on the fresh mortar
  dir.add({ t0: T0(15), from: { pos: [4, gusTop + 5.5, 11], look: [0, gusTop + 0.5, 0] }, to: { pos: [2.5, gusTop + 3.4, 6.5], look: [0.3, gusTop + 0.4, 0.3] }, drift: 0.9, push: 0.1 });
  // S16: crane climbs with the tower
  dir.follow(T0(16), (t, u) => { const y = topOf(nCourses(t) + 1), a = 0.4 + u * 2.2; return { pos: [Math.sin(a) * 26, y + 6, Math.cos(a) * 26], look: [0, y + 1, 0] }; });
  // S17: climb the finished tower
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = 0.3 + u * 0.8, r = lerp(30, 16, k); return { pos: [Math.sin(a) * r, lerp(3, 38, k), Math.cos(a) * r], look: [0, lerp(10, 33, k), 0] }; });
  // S18: around the gallery
  dir.add({ t0: T0(18), orbit: { center: [0, BASE + MH, 0], radius: 11, radius2: 8.5, height: 4, height2: 2.5, a0: -1.1, a1: 1.3, lookY: 2 }, push: 0 });
  // S19: golden-hour hero
  dir.add({ t0: T0(19), from: { pos: [-54, 4, 40], look: [0, 15, 0] }, to: { pos: [-24, 8, 18], look: [0, 19, 0] }, drift: 0.9, push: 0.15 });
  // S20: Gus lands on the lantern
  dir.add({ t0: T0(20), from: { pos: [9, BASE + MH + 7, 11], look: [0, BASE + MH + 5, 0] }, to: { pos: [5, BASE + MH + 7.5, 7], look: [0, BASE + MH + 5.8, 0] }, drift: 1.0, push: 0.1 });

  // HUD placement + caption-band guard for bubbles (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fx, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, want = frac * 2 * half * o.userData.k;
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    [bubSoak, bubOi, bubNext].forEach(b => { if (b.visible) bandGuard(camera, b); });
    return i;
  };

  // punch-zooms on the punchlines and the numbers
  const W = words || [];
  const at = (re, a) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(10), T0(12), at(/^18/, 0), at(/two/i, T0(4)), at(/^15/, T0(7)), at(/^13/, T0(13)), at(/nine/i, T0(13)), at(/^35/, T0(17)), at(/^1810/, T0(17)), T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(4) + 0.5, T0(5) + 0.6, T0(7) + 2.6, T0(9) + 0.3, T0(9) + 2.4, T0(11) + 0.8, T0(11) + 2.4, T0(13) + 1.0, T0(13) + 3.0, T0(15) + 2.0, T0(16) + 0.8, T0(17) + 0.4, T0(17) + 2.2, T0(18) + 0.2, T0(18) + 3.6, T0(19) + 0.6, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHit, type: 'thud' }, { t: tSoak, type: 'thud' }, { t: T0(7) + 1.6, type: 'thud' }, { t: T0(11) + 1.5, type: 'thud' }, { t: tLock, type: 'ding' }, { t: T0(15) + 1.1, type: 'thud' }, { t: T0(17) + 2.0, type: 'ding' });

  // framing checks: key close shots must not be blocked
  scene.updateMatrixWorld(true);
  const occ = []; [reef, bh].forEach(g => g.traverse(o => { if (o.isMesh) occ.push(o); }));
  [[[-1, 2.6, 18], [-8.5, 1.3, 9.5]], [[-4, 2.2, 14.5], [-8.5, 1.5, 9.5]], [[10, 4.5, 7], [4.5, 1.5, -2.2]]].forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 1)) console.error(`bell-rock: shot check ${n} blocked`); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`bell-rock: ${bricks.length} bricks, ${c0m.length} course-0 blocks, end ${timing.duration.toFixed(1)} s`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

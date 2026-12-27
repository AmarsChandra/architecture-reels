// Taipei 101 — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit ≈ 1 m on the street (tower height compressed ~0.6 for framing).
// The tower stands at the origin; Xinyi Road runs along x at z = 70; a cross road at x = -80; the fault at x = -200.
// Everything that belongs to the tower (shell, columns, damper room, elevator, Gus at the end) lives in towerG,
// which sways about its base (rotation.z).
import { withFollow, segGeo, glassTexture, instBoxes, scooter, palm, ruyi, coin } from './lib.js';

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
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });

  // ---------------- streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd8d2c6;
  const pl = (parent, x0, z0, x1, z1, y, c) => kit.plane(parent, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(scene, -1400, -1400, 1400, 1400, 0.0, WALK);
  const SX = [[-330, -318], [-206, -194], [-90, -70], [64, 76], [184, 196], [304, 316]];      // roads along z (x bands)
  const SZ = [[-330, -318], [-206, -194], [-84, -72], [60, 80], [184, 196], [304, 316]];      // roads along x (z bands)
  for (const [a, b] of SX) pl(scene, a, -1400, b, 1400, 0.03, ASPH);
  for (const [a, b] of SZ) pl(scene, -1400, a, 1400, b, 0.04, ASPH);
  const dash = [];
  for (let x = -900; x < 900; x += 8) dash.push({ p: [x, 0.07, 70], s: [4, 0.02, 0.3] });
  for (let z = -900; z < 900; z += 8) dash.push({ p: [-80, 0.07, z], s: [0.3, 0.02, 4] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  // plaza around the tower + empty lot
  pl(scene, -66, -66, 58, 56, 0.05, 0xcfc8ba);
  const lot = pl(scene, -30, -30, 30, 30, 0.08, 0xa88a64);

  // ---------------- filler Taipei (instanced) ----------------
  const rC = rng(101), A = [], B = [], G = [];
  const edges = v => [-900, ...v.flat(), 900];
  const ex = edges(SX), ez = edges(SZ);
  for (let i = 0; i < ex.length - 1; i += 2) for (let j = 0; j < ez.length - 1; j += 2) {
    const bx0 = ex[i] + 3, bx1 = ex[i + 1] - 3, bz0 = ez[j] + 3, bz1 = ez[j + 1] - 3;
    for (let x = bx0; x < bx1 - 8;) {
      const w = Math.min(bx1 - x, 14 + rC() * 20); const cx = x + w / 2; x += w + 2;
      for (let z = bz0; z < bz1 - 8;) {
        const d = Math.min(bz1 - z, 14 + rC() * 20); const cz = z + d / 2; z += d + 2;
        if (cx > -70 && cx < 64 && cz > -72 && cz < 60) continue;           // tower block
        const dist = Math.hypot(cx, cz);
        let h = 10 + Math.pow(rC(), 2.0) * (dist < 260 ? 70 : 45);
        if (dist < 300 && rC() > 0.9) h += 50 + rC() * 50;                   // a few Xinyi towers
        (rC() > 0.5 ? A : B).push({ p: [cx, h / 2, cz], s: [w - 1, h, d - 1] });
        if (h > 18) for (let y = 4; y < h - 2; y += 4) G.push({ p: [cx, y, cz], s: [w - 0.6, 1.3, d - 0.6] });
      }
    }
  }
  const cityG = new THREE.Group(); scene.add(cityG);
  const cityMeshes = [instBoxes(cityG, kit.mat(0xd7d0c4), A), instBoxes(cityG, kit.mat(0xb9c0c6), B), instBoxes(cityG, kit.mat(0x7d9cae, { roughness: 0.35 }), G, false)];
  // the mall podium east of the tower
  const mall = kit.box(scene, [32, 26, 100], 0xc9cfd3, [46, 0, -10]);
  for (let y = 5; y < 26; y += 6) kit.box(scene, [32.4, 1.2, 100.4], 0x6f9aa8, [46, y, -10], { roughness: 0.35 });
  // mountains to the east / south-east (Elephant Mountain and friends)
  const rM = rng(9);
  for (let n = 0; n < 9; n++) {
    const r = 120 + rM() * 120, m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), kit.mat(n % 2 ? 0x6f9f62 : 0x7fae6e));
    m.scale.y = 0.55 + rM() * 0.25; m.position.set(520 + n * 70 + rM() * 60, -r * 0.2, -420 + n * 120 + rM() * 60); scene.add(m);
  }

  // ---------------- palms, traffic, people ----------------
  const palms = [];
  for (let x = -520; x < 60; x += 16) for (const z of [57, 83]) palms.push({ ...palm(kit, scene, [x + (z > 70 ? 8 : 0), z], 8 + ((x / 16) % 3 + 3) % 3), ph: x * 0.13 + z });
  for (let z = -300; z < 300; z += 18) if (Math.abs(z - 70) > 20) for (const x of [-93, -67]) palms.push({ ...palm(kit, scene, [x, z], 8), ph: z * 0.11 + x });
  const SC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47];
  const vehicles = [];
  [[62.2, 1, 11], [64.4, 1, 10], [75.6, -1, 10.5], [77.8, -1, 11.5]].forEach(([z, d, v], li) => { for (let n = 0; n < 34; n++) vehicles.push({ g: scooter(kit, scene, SC[(n + li) % 7]), ax: 'x', c: z + (n % 2) * 0.6, d, v: v + (n % 3), o: n * 31 + li * 13 + (n % 4) * 5, L: 1100 }); });
  [[67.3, 1, 14], [72.7, -1, 13]].forEach(([z, d, v], li) => { for (let n = 0; n < 10; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], SC[(n * 2 + li) % 7]), ax: 'x', c: z, d, v, o: n * 108 + li * 40, L: 1100 }); });
  [[-84, 1, 10], [-76, -1, 11]].forEach(([x, d, v], li) => { for (let n = 0; n < 16; n++) vehicles.push({ g: n % 4 ? scooter(kit, scene, SC[(n + 3) % 7]) : kit.car(scene, [0, 0, 0], SC[n % 7]), ax: 'z', c: x, d, v, o: n * 66 + li * 23, L: 1100 }); });
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'x', c: n % 2 ? 55.5 : 84.5, x0: -500 + rW() * 700, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.6), r0: -500, r1: 200 });
  for (let n = 0; n < 30; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ax: 'p', c: 0, x0: rW() * 6.28, v: 0.04 + rW() * 0.04, r: 34 + rW() * 18 });

  // ---------------- rain (instanced streaks) ----------------
  const NR = 420, rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 2.2, 0.06), mk(0xdfefff, { transparent: true, opacity: 0.55, emissive: 0xbfdfff, emissiveIntensity: 0.4 }), NR);
  rainMesh.castShadow = false; rainMesh.frustumCulled = false; scene.add(rainMesh);
  const rR = rng(5), rain = []; for (let n = 0; n < NR; n++) rain.push([rR(), rR(), rR()]);
  const _o = new THREE.Object3D();
  const setRain = (t, box, on) => {
    rainMesh.visible = on; if (!on) return;
    const [x0, y0, z0, x1, y1, z1] = box;
    rain.forEach(([a, b, c], i) => { const y = y1 - (((b * (y1 - y0) + t * 38) % (y1 - y0)) + (y1 - y0)) % (y1 - y0); let px = x0 + a * (x1 - x0) + (y1 - y) * 0.25, pz = z0 + c * (z1 - z0); if (Math.abs(px) < 16 && Math.abs(pz) < 16) pz += 34; _o.position.set(px, y, pz); _o.rotation.set(0, 0, 0.25); _o.updateMatrix(); rainMesh.setMatrixAt(i, _o.matrix); });
    rainMesh.instanceMatrix.needsUpdate = true;
  };

  // ---------------- the tower ----------------
  const towerG = new THREE.Group(); scene.add(towerG);
  const glassTex = glassTexture();
  const glass = mk(0xffffff, { roughness: 0.3, metalness: 0.25, transparent: true, opacity: 1, emissive: 0xffc06b, emissiveIntensity: 0 });
  glass.map = glassTex; glass.needsUpdate = true;
  const M = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  // naive straight shaft (notch morphs in S8)
  const NAIVE_H = 270;
  const naive = M(segGeo(20, 20, 0, NAIVE_H, 0), glass); towerG.add(naive);
  let naiveK = 0;
  const setNotch = k => { if (Math.abs(k - naiveK) < 0.015 && !(k === 1 && naiveK !== 1)) return; naiveK = k; naive.geometry.dispose(); naive.geometry = segGeo(20, 20, 0, NAIVE_H, k); };
  // final form: tapered base, eight flared segments, top tiers, spire
  const finalG = new THREE.Group(); towerG.add(finalG);
  const baseM = M(segGeo(27, 20, 0, 60, 1), glass); finalG.add(baseM);
  const SEGY = i => 60 + i * 24;
  const segs = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group(); finalG.add(g);
    g.add(M(segGeo(17, 21.5, SEGY(i), SEGY(i) + 24, 1), glass));
    const lip = M(segGeo(21.9, 21.9, SEGY(i) + 23.2, SEGY(i) + 24, 1), mk(0xd9e6df, { roughness: 0.5 })); g.add(lip);
    segs.push(g);
  }
  const topG = new THREE.Group(); finalG.add(topG);
  topG.add(M(segGeo(13, 13, 252, 261, 1), glass), M(segGeo(9, 8, 261, 268, 1), glass));
  const spireMat = mk(0xe8edf0, { metalness: 0.5, roughness: 0.3 });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 50, 8), spireMat); spire.position.y = 268 + 25; topG.add(spire);
  const SPIRE_TOP = 318;
  const towerMeshes = []; towerG.traverse(o => o.isMesh && towerMeshes.push(o));

  // mega columns + core + outriggers (x-ray in S5)
  const frame = new THREE.Group(); towerG.add(frame); frame.visible = false;
  const COLS = [[-7, 17.5], [7, 17.5], [17.5, 7], [17.5, -7], [7, -17.5], [-7, -17.5], [-17.5, -7], [-17.5, 7]];
  const steelM = mk(0xc65a32, { roughness: 0.5, metalness: 0.3 }), concM = mk(0x9a9c9e, { roughness: 0.8 });
  const cols = COLS.map(([x, z]) => { const s = kit.box(frame, [3, 1, 3], 0, [x, 0, z], { material: steelM }); const c = kit.box(frame, [3.25, 1, 3.25], 0, [x, 0, z], { material: concM }); return { s, c }; });
  const core = []; for (const x of [-6, -2, 2, 6]) for (const z of [-6, -2, 2, 6]) if (Math.abs(x) === 6 || Math.abs(z) === 6) core.push(kit.box(frame, [1, 1, 1], 0x7c8590, [x, 0, z]));
  const OUTY = [60, 108, 156, 204, 248];
  const outMat = mk(0xffd04a, { emissive: 0xffb020, emissiveIntensity: 0.35 });
  const outs = [];
  OUTY.forEach((y, li) => COLS.forEach(([x, z]) => { const cx = Math.sign(x) * (Math.abs(x) > 10 ? 6 : 2), cz = Math.sign(z) * (Math.abs(z) > 10 ? 6 : 2); outs.push({ m: kit.rod(frame, [x, y - 4, z], [cx, y + 2, cz], 0.45, 0, { material: outMat }), li }); outs.push({ m: kit.rod(frame, [x, y + 2, z], [cx, y - 4, cz], 0.45, 0, { material: outMat }), li }); }));

  // ---------------- damper room (floors ~87-92) ----------------
  const RY = 228, RH = 22, RW = 13;
  const room = new THREE.Group(); towerG.add(room);
  const walls = new THREE.Group(); room.add(walls);
  const wallM = mk(0x3f4a52, { roughness: 0.7 }), floorM = mk(0x8c8273, { roughness: 0.8 });
  kit.box(walls, [RW * 2, 0.6, RW * 2], 0, [0, RY - 0.6, 0], { material: floorM });
  kit.box(walls, [RW * 2, 0.6, RW * 2], 0, [0, RY + RH, 0], { material: wallM });
  for (const s of [-1, 1]) {
    kit.box(walls, [RW * 2, 3, 0.5], 0, [0, RY, s * RW], { material: wallM }); kit.box(walls, [0.5, 3, RW * 2], 0, [s * RW, RY, 0], { material: wallM });
    kit.box(walls, [RW * 2, 4, 0.5], 0, [0, RY + RH - 4, s * RW], { material: wallM }); kit.box(walls, [0.5, 4, RW * 2], 0, [s * RW, RY + RH - 4, 0], { material: wallM });
    for (let k = -RW; k <= RW; k += 4.33) { kit.box(walls, [0.4, RH, 0.6], 0x2a3036, [k, RY, s * RW]); kit.box(walls, [0.6, RH, 0.4], 0x2a3036, [s * RW, RY, k]); }
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.12, 6, 40), kit.mat(0xd9d4cb)); rail.rotation.x = Math.PI / 2; rail.position.y = RY + 1.1; walls.add(rail);
  for (let a = 0; a < 16; a++) kit.box(walls, [0.12, 1.1, 0.12], 0xd9d4cb, [Math.cos(a / 16 * 6.283) * 7.5, RY, Math.sin(a / 16 * 6.283) * 7.5]);
  // pit under the ball with eight hydraulic dampers
  const pistons = [];
  for (let a = 0; a < 8; a++) pistons.push(kit.rod(walls, [Math.cos(a * 0.785) * 3.2, RY - 0.4, Math.sin(a * 0.785) * 3.2], [Math.cos(a * 0.785) * 1.2, RY + 5.6, Math.sin(a * 0.785) * 1.2], 0.18, 0x9aa0a6));
  const BALL_Y = RY + 9, BALL_R = 2.7;
  const ballMat = mk(0xe0ad38, { metalness: 0.75, roughness: 0.28, emissive: 0x6a4400, emissiveIntensity: 0.25 });
  const ball = new THREE.Group(); room.add(ball);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 18), ballMat); sphere.castShadow = true; ball.add(sphere);
  for (let k = -3; k <= 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(BALL_R * BALL_R - (k * 0.42) ** 2) + 0.02, 0.05, 4, 32), kit.mat(0x9a7420)); r.rotation.x = Math.PI / 2; r.position.y = k * 0.42; ball.add(r); }
  const cables = [[-2, -2], [2, -2], [2, 2], [-2, 2], [0, -2.6], [0, 2.6], [-2.6, 0], [2.6, 0]].map(([x, z]) => ({ m: kit.rod(room, [0, 0, 0], [0, 1, 0], 0.16, 0x30353b), x, z }));
  const tourists = [];
  for (let n = 0; n < 10; n++) { const a = n / 10 * 6.283 + 0.3, r = 9 + (n % 3) * 1.1; const p = kit.person(walls, [Math.cos(a) * r, RY, Math.sin(a) * r]); p.rotation.y = -a; if (n % 2) kit.box(p, [0.35, 0.55, 0.08], 0x222222, [0.25, 1.65, 0.25]); tourists.push({ p, a }); }
  const ballOff = { x: 0, y: 0 };
  const setBall = (dx, drop = 0) => {
    ball.position.set(dx, BALL_Y + dx * dx * 0.02 + drop, 0);
    cables.forEach(c => { const A = new THREE.Vector3(c.x * 1.6, RY + RH, c.z * 1.6), Bv = new THREE.Vector3(dx + c.x * 0.6, BALL_Y + BALL_R * 0.7 + drop, c.z * 0.6); const m = c.m; m.position.copy(A); const d = Bv.clone().sub(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); m.scale.set(1, d.length(), 1); });
  };

  // ---------------- elevator (S17) ----------------
  const elev = new THREE.Group(); towerG.add(elev); elev.visible = false;
  for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]]) kit.rod(elev, [x, 0, z], [x, 232, z], 0.12, 0, { material: mk(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }) });
  const car = new THREE.Group(); elev.add(car);
  kit.box(car, [3, 3.4, 3], 0, [0, 0, 0], { material: mk(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.55 }) });
  kit.box(car, [3.1, 1.2, 1.2], 0x2a3440, [0, 1.6, 0.95]);
  const flame = kit.box(car, [1.2, 6, 1.2], 0, [0, -6, 0], { material: mk(0xfff2c8, { emissive: 0xffe08a, emissiveIntensity: 1, transparent: true, opacity: 0.5 }) }); flame.castShadow = false;
  const CAR_Y0 = 2, CAR_Y1 = 226;

  // ---------------- ruyi + coins (S15) ----------------
  const gold = mk(0xe0ad38, { metalness: 0.6, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.3 });
  const charms = [];
  for (let r = 0; r < 4; r++) {
    const a = r * Math.PI / 2;
    const rp = new THREE.Group(); rp.rotation.y = a; finalG.add(rp);
    const ru = ruyi(kit, rp, gold); ru.position.set(0, 52, 21.2); charms.push({ o: ru, k: r });
    const c1 = coin(kit, rp, gold, 4); c1.position.set(-13, 30, 24.2); c1.rotation.x = -0.11; charms.push({ o: c1, k: r + 0.5 });
    const c2 = coin(kit, rp, gold, 4); c2.position.set(13, 30, 24.2); c2.rotation.x = -0.11; charms.push({ o: c2, k: r + 0.7 });
  }

  // ---------------- wind streaks (S6-S9) ----------------
  const NWS = 160, windMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.9, 0.9), mk(0xffffff, { transparent: true, opacity: 0.7, emissive: 0xffffff, emissiveIntensity: 0.5 }), NWS);
  windMesh.castShadow = false; windMesh.frustumCulled = false; scene.add(windMesh);
  const rWs = rng(33), wind = []; for (let n = 0; n < NWS; n++) wind.push([rWs(), 110 + rWs() * 180, -45 + rWs() * 90, 18 + rWs() * 26]);

  // ---------------- fault crack (S3) ----------------
  const crackM = mk(0xff3a2a, { emissive: 0xff2010, emissiveIntensity: 0.9 });
  const crack = [];
  for (let z = -420, n = 0; z < 420; z += 7, n++) { const x = -200 + Math.sin(n * 1.9) * 2.2; const nx = -200 + Math.sin((n + 1) * 1.9) * 2.2; const m = kit.rod(scene, [x, 0.25, z], [nx, 0.25, z + 7], 2.6, 0, { material: crackM }); m.visible = false; crack.push({ m, z }); }
  const faultWall = kit.box(scene, [1.2, 1, 840], 0, [-200, 0, 0], { material: mk(0xff4a3a, { transparent: true, opacity: 0.35, emissive: 0xff2010, emissiveIntensity: 0.6 }) }); faultWall.castShadow = false; faultWall.visible = false;
  const dimLine = kit.rod(scene, [-200, 3, 90], [0, 3, 90], 0.6, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.6 }) }); dimLine.visible = false;

  // ---------------- underground section (S4) ----------------
  const ZC = 30;
  const ug = new THREE.Group(); scene.add(ug); ug.visible = false;
  const earthMeshes = [];
  const EB = (x0, x1, y0, y1, z0, z1, c) => { const m = kit.box(ug, [x1 - x0, y1 - y0, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2]); earthMeshes.push(m); return m; };
  EB(-200, 200, -54, -0.3, -200, ZC, 0xb48f66);
  EB(-200, 200, -140, -54, -200, ZC, 0x8d8176);
  EB(-200, 200, -2.4, -0.15, ZC, 260, 0x9c7b57);                                 // ceiling (street crust)
  EB(-200, 200, -54.3, -53.7, ZC, ZC + 0.3, 0x6f655c);
  const rP = rng(12);
  for (let n = 0; n < 140; n++) { const y = -4 - rP() * 120, s = 0.6 + rP() * 1.8; kit.box(ug, [s * 1.6, s, 0.8], y < -54 ? 0x6f6860 : 0x9a7650, [-110 + rP() * 220, y, ZC + 0.1]); }
  const capM = kit.box(ug, [58, 4, 8], 0xb9b4aa, [0, -6.4, ZC - 3.6]);
  const piles = [];
  for (let k = 0; k < 13; k++) { const x = -24 + k * 4; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 10), kit.mat(0xd6d2ca)); m.geometry.translate(0, -0.5, 0); m.position.set(x, -6.4, ZC + 0.3); m.castShadow = true; ug.add(m); piles.push(m); }
  const pileDim = kit.rod(ug, [32, -6.4, ZC + 1], [32, -86.4, ZC + 1], 0.35, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.6 }) });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(towerG, 1.2); gus.visible = false;
  const GUS_TOP = [5.5, 268, 4.5];

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}, parent = scene) => { const s = kit.label(parent, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const lbl508 = lab('508 m', [0, 232, 24], 24);
  const lbl200 = lab('200 m', [-100, 16, 90], 22, { color: '#ffd84a' });
  const lblFault = lab('FAULT LINE', [-200, 22, 10], 18, { color: '#ffb3a8' });
  const lbl380 = lab('380 PILES', [0, -16, ZC + 2], 8.5, {}, ug);
  const lbl80 = lab('80 m', [40, -46, ZC + 2], 8, { color: '#ffd84a' }, ug);
  const lblCols = lab('8 MEGA COLUMNS', [0, 120, 0], 17, {}, towerG);
  const lblConc = lab('+ CONCRETE', [0, 98, 0], 13, { color: '#dfe3e6' }, towerG);
  const coffee = kit.bubble(towerG, 'My coffee!', [-14, 236, 22], 14); coffee.visible = false; coffee.material.depthTest = false;
  const lblSway = lab('−25% SWAY', [8, 176, 24], 5, { color: '#9dff8a' });
  const lblStill = lab('STILL ROCKING', [0, 300, 0], 16, { color: '#ffd9d2' });
  const lbl660 = lab('660 t', [0, BALL_Y + 7.5, 0], 3.6, { color: '#ffd84a' }, towerG);
  const lbl1m = lab('1 m', [0, BALL_Y + 6, 0], 2.4, { color: '#ffd84a' }, towerG);
  const lbl2015 = lab('TYPHOON 2015', [0, BALL_Y + 8.4, 0], 2.0, { color: '#ffffff' }, towerG);
  const segNums = segs.map((g, i) => lab(String(i + 1), [-31, SEGY(i) + 12, 0], 14, { color: '#ffd84a' }, towerG));
  const lbl8x8 = lab('8 × 8 FLOORS', [0, 300, 0], 22, { color: '#ffd84a' }, towerG);
  const lblWealth = lab('8 = WEALTH', [0, 140, 0], 20, { color: '#9dff8a' }, towerG);
  const lblRuyi = lab('RUYI = GOOD LUCK', [0, 74, 30], 7.5, { color: '#ffd84a' }, towerG);
  const whee = kit.bubble(towerG, 'WHEEE!', [0, 0, 0], 1.6); whee.visible = false; whee.material.depthTest = false;
  const floorLbls = []; for (let f = 5; f <= 89; f += 4) floorLbls.push({ f, s: lab(`${f}F`, [0, 0, 0], 4.2, { color: f === 89 ? '#ffd84a' : '#ffffff' }, towerG) });
  const lbl37 = lab('37 s', [0, CAR_Y1 + 13, 0], 9, { color: '#ffd84a' }, towerG);
  const ears = kit.bubble(towerG, 'Ears OK!', [0, 0, 0], 3.4); ears.visible = false; ears.material.depthTest = false;
  const title = lab('TAIPEI 101', [0, 286, 40], 36);
  const sub = lab('Taipei · 2004', [0, 256, 40], 15);
  const next = kit.bubble(towerG, 'Next?', [GUS_TOP[0] + 0.5, GUS_TOP[1] + 2.4, GUS_TOP[2]], 1.5); next.visible = false; next.material.depthTest = false;

  // ---------------- key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t508 = at(/^eight/i, T0(1) + 1.5, T0(1) + 3.5), tFault = at(/^fault/i, T0(3), T0(3) + 0.1), tTwoH = at(/^two/i, T0(3), T0(3) + 1.2);
  const t380 = at(/^three/i, T0(4), T0(4) + 0.4), t80 = at(/^eighty/i, T0(4) + 1.5, T0(4) + 2.3);
  const tCols = at(/^eight/i, T0(5), T0(5) + 1.3), tSide = at(/^two/i, T0(5), T0(5) + 3.1), tConc = at(/^concrete/i, T0(5), T0(5) + 4.9);
  const tShake = at(/^shake/i, T0(6), T0(6) + 3.8), tNotch = at(/^notch/i, T0(7), T0(8) + 0.1), tSteps = at(/^steps/i, T0(8), T0(8) + 1.5);
  const tDrops = at(/^drops/i, T0(8), T0(8) + 2.7), tQuarter = at(/^quarter/i, T0(8), T0(8) + 3.7);
  const tHang = at(/^hang/i, T0(11), T0(11) + 0.1), t660 = at(/^sixty/i, T0(11), T0(11) + 1.2), tLeans = at(/^leans/i, T0(11), T0(11) + 4.1), tSwings = at(/^swings/i, T0(11), T0(11) + 5.6);
  const tOne = at(/^one/i, T0(12), T0(12) + 1.4), t2015 = at(/2015|twenty/i, T0(12), T0(12) + 3.2);
  const tWealth = at(/^wealth/i, T0(14), T0(14) + 6), tPagoda = at(/^pagoda/i, T0(14), T0(14) + 3);
  const tRuyi = at(/^ru/i, T0(15), T0(15) + 0.5), tLuck = at(/^luck/i, T0(15), T0(15) + 1.8);
  const tGus = at(/^Gus/, T0(16) - 0.4, T0(16)), tBallW = at(/^ball/i, T0(16), T0(16) + 1.7), tRide = at(/^ride/i, T0(16), T0(16) + 5);
  const tElev = at(/^elevators/i, T0(17), T0(17) + 1.4), t89 = at(/^eighty/i, T0(17), T0(17) + 3.1), t37 = at(/^thirty/i, T0(17), T0(17) + 4.2), tEars = at(/^ears/i, T0(17), T0(17) + 7.4);
  const S5y = t => lerp(25, 170, ease.inOut(clamp((t - T0(5)) / (T0(6) - T0(5)))));
  const growK = t => prog(t, T0(1) + 0.1, t508 - T0(1) + 0.2, ease.out);
  const segDrop = i => T0(14) + 0.25 + i * 0.6;
  const carK = t => prog(t, tElev, t37 + 0.5 - tElev, ease.inOut);
  // sway: [amplitude rad, ball swing]
  const W = 2.6;
  const swayA = t => {
    if (t < T0(6)) return 0;
    if (t < tDrops) return 0.03;
    if (t < T0(10)) return lerp(0.03, 0.019, prog(t, tDrops, 0.8));
    if (t < T0(13)) return t < T0(12) ? 0.017 : 0.02;
    if (t < T0(16)) return 0.004;
    if (t < T0(17)) return 0.012;
    return 0.002;
  };
  const ballSwing = t => {
    if (t >= T0(11) && t < T0(13)) return t < T0(12) ? 2.3 * prog(t, tHang + 0.8, 1.2) : 3.4;
    if (t >= T0(16) && t < T0(17)) return 3.0;
    return 0.6;
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(18) - 0.2, 1.4);
    setGolden(gk);
    glass.emissiveIntensity = 0.25 * prog(t, T0(18), 1.4);
    // storm flash (S12)
    if (t < T0(18) - 0.5) { const f = t >= T0(12) && t < T0(13) ? Math.max(0, Math.sin((t - T0(12)) * 3.3) ** 16) * 1.6 : 0; hemi.intensity = 1.5 + f; }

    // traffic, palms, people
    vehicles.forEach(c => {
      const s = -c.L / 2 + (((c.o + c.v * c.d * t) % c.L) + c.L) % c.L;
      if (c.ax === 'x') { c.g.position.set(s, 0, c.c); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.c, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    const gust = t < T0(1) ? 1 : (t >= T0(6) && t < T0(10)) || (t >= T0(12) && t < T0(13)) ? 0.8 : 0.25;
    palms.forEach(p => { p.crown.rotation.z = (0.25 + 0.25 * Math.sin(t * 7 + p.ph)) * gust; p.crown.rotation.x = 0.12 * Math.sin(t * 5.3 + p.ph) * gust; p.g.rotation.z = 0.05 * gust * Math.sin(t * 3 + p.ph); });
    walkers.forEach(w => {
      if (w.ax === 'x') { const L = w.r1 - w.r0, s = w.r0 + (((w.x0 - w.r0 + w.v * t) % L) + L) % L; w.p.position.set(s, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.c); }
      else { const a = w.x0 + w.v * t * (w.r > 42 ? 1 : -1); w.p.position.set(Math.cos(a) * w.r - 4, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, Math.sin(a) * w.r - 6); w.p.visible = t >= T0(1); }
    });
    // rain: hook (along the boulevard) and the storm (around the top)
    if (t < T0(1)) setRain(t, [-460, 0, 40, -60, 40, 100], true);
    else if (t >= T0(12) && t < T0(13)) setRain(t, [-40, 200, -40, 40, 280, 40], true);
    else setRain(t, [0, 0, 0, 1, 1, 1], false);

    // earthquake shake (S3)
    const quake = t >= tFault && t < T0(4) ? 0.7 * Math.sin(prog(t, tFault, T0(4) - tFault, ease.linear) * Math.PI) : 0;
    cityG.position.set(Math.sin(t * 43) * quake, 0, Math.cos(t * 37) * quake * 0.6);
    crack.forEach(c => { c.m.visible = t >= tFault - 0.1 + (c.z + 420) / 840 * 1.2 && t < T0(4); });
    faultWall.visible = t >= tFault && t < T0(4); faultWall.scale.y = Math.max(0.01, 45 * prog(t, tFault + 0.3, 0.8, ease.out));
    dimLine.visible = t >= tTwoH - 0.2 && t < T0(4); if (dimLine.visible) dimLine.scale.y = Math.max(0.01, dimLine.userData.len * prog(t, tTwoH - 0.2, 0.5, ease.out));
    show(lbl200, t, tTwoH, T0(4)); show(lblFault, t, tFault + 0.4, T0(4));

    // underground section (S4)
    ug.visible = t >= T0(4) && t < T0(5);
    piles.forEach((m, k) => { const kk = prog(t, t380 - 0.3 + Math.abs(k - 6) * 0.12, 2.2, ease.out); m.scale.y = Math.max(0.01, 80 * kk); });
    pileDim.visible = t >= t80 - 0.2; pileDim.scale.y = Math.max(0.01, pileDim.userData.len * prog(t, t80 - 0.2, 0.6, ease.out));
    show(lbl380, t, t380, T0(5)); show(lbl80, t, t80, T0(5));

    // tower sway
    const A = swayA(t);
    towerG.rotation.z = A * Math.sin(W * t);
    const showTower = t >= T0(1) - 0.01 && !(t >= T0(4) && t < T0(5));
    towerG.visible = showTower; lot.visible = t < T0(1) + 1.2;
    // naive shaft growth (S1) then notch (S8); replaced by the final form in S14
    const gk1 = growK(t);
    naive.visible = t < T0(14) + 0.15;
    naive.scale.y = Math.max(0.01, gk1); naive.position.y = 0;
    setNotch(prog(t, tNotch, tSteps + 0.2 - tNotch, ease.inOut));
    finalG.visible = t >= T0(14) + 0.15;
    segs.forEach((g, i) => { const k = prog(t, segDrop(i), 0.4, ease.out); g.visible = t >= segDrop(i); g.position.y = 60 * (1 - k); });
    topG.visible = t >= segDrop(8); topG.position.y = 40 * (1 - prog(t, segDrop(8), 0.4, ease.out));
    baseM.scale.y = Math.max(0.01, prog(t, T0(14) + 0.15, 0.4, ease.out));
    segNums.forEach((s, i) => { s.visible = t >= segDrop(i) + 0.2 && t < T0(15); if (s.visible) pop(s, t, segDrop(i) + 0.2); });
    show(lbl8x8, t, segDrop(7) + 0.4, tWealth - 0.3);
    show(lblWealth, t, tWealth - 0.2, T0(15));

    // x-ray: S5 (columns), S10-S11 (damper), S17 (elevator)
    const xr = (t >= T0(5) && t < T0(6)) ? 1 : (t >= T0(10) + 0.5 && t < T0(12)) ? prog(t, T0(10) + 0.5, 0.5) : (t >= T0(17) && t < T0(18)) ? 1 : 0;
    glass.opacity = 1 - 0.82 * xr; glass.depthWrite = xr < 0.05;
    frame.visible = t >= T0(5) && t < T0(6);
    cols.forEach((c, n) => { const k = prog(t, tCols - 0.3 + n * 0.08, 0.9, ease.out); c.s.scale.y = Math.max(0.01, 252 * k); c.s.visible = k > 0.001;
      const kc = prog(t, tConc - 0.6 + n * 0.05, 1.3, ease.out); c.c.scale.y = Math.max(0.01, 160 * kc); c.c.visible = kc > 0.001; });
    core.forEach(m => { const k = prog(t, T0(5) + 0.1, 1.0, ease.out); m.scale.y = Math.max(0.01, 252 * k); });
    outs.forEach(o => { const k = prog(t, tSide - 0.2 + o.li * 0.18, 0.4, ease.out); kit.growRod(o.m, k); });
    show(lblCols, t, tCols, T0(6)); show(lblConc, t, tConc - 0.1, T0(6));
    { const y = S5y(t); lblCols.position.set(0, y + 26, 0); lblConc.position.set(0, y + 12, 0); }

    // wind streaks (S6-S9)
    const windOn = t >= T0(6) && t < T0(10);
    windMesh.visible = windOn;
    if (windOn) { wind.forEach(([a, y, z, len], i) => { let x = -160 + (((a * 320 + t * 70) % 320) + 320) % 320; let zz = z; if (Math.abs(z) < 24 && Math.abs(x) < 26) zz = z + Math.sign(z || 1) * (26 - Math.abs(x)) * 0.6; _o.position.set(x, y, zz); _o.rotation.set(0, 0, 0); _o.scale.set(len, 1, 1); _o.updateMatrix(); windMesh.setMatrixAt(i, _o.matrix); }); windMesh.instanceMatrix.needsUpdate = true; }
    show(coffee, t, tShake, T0(7));
    show(lblSway, t, tQuarter - 0.2, T0(9));
    show(lblStill, t, T0(9) + 0.25, T0(10));

    // damper room + ball
    room.visible = t >= T0(10) + 0.5 && t < T0(13) || t >= T0(16) - 0.05 && t < T0(17);
    walls.visible = !(t < T0(12));                                   // x-ray in S10-S11: only the ball shows
    const sw = ballSwing(t);
    const dx = -sw * Math.sin(W * t);                                   // opposite to the tower lean
    const drop = t < T0(12) ? 26 * (1 - prog(t, tHang - 0.2, 1.0, ease.out)) : 0;
    setBall(dx, drop);
    tourists.forEach((q, n) => { q.p.position.y = RY + Math.abs(Math.sin(t * 6 + n)) * (t >= T0(16) ? 0.25 : 0.05); });
    show(lbl660, t, t660, T0(12)); lbl660.position.set(dx, BALL_Y + 7.5 + drop, 0);
    show(lbl1m, t, tOne, T0(13)); lbl1m.position.set(dx, BALL_Y + 5.2, 0);
    show(lbl2015, t, t2015, T0(13)); lbl2015.position.set(dx, BALL_Y + 7.4, 0);

    // ruyi + coins (S15)
    charms.forEach(c => { const k = t < T0(15) ? 0 : prog(t, tRuyi - 0.1 + c.k * 0.3, 0.5, ease.back); c.o.visible = k > 0.001; c.o.scale.setScalar(Math.max(0.001, k)); });
    show(lblRuyi, t, tLuck - 0.2, T0(16));

    // Gus: rides the damper ball (S16), then sits on the roof by the spire (S19)
    if (t >= tGus - 0.4 && t < T0(17)) {
      gus.visible = true;
      const top = new THREE.Vector3(dx, BALL_Y + BALL_R - 0.05, 0);
      const k = prog(t, tGus - 0.4, tBallW - tGus + 0.4, ease.inOut);
      if (k < 1) { gus.position.set(lerp(-11, top.x, k), lerp(RY + 14, top.y, k) + Math.sin(k * Math.PI) * 2, lerp(9, top.z, k)); gus.rotation.set(0, 0.7, 0); gus.userData.flap(t, true); }
      else { gus.position.copy(top); gus.rotation.set(0, Math.PI / 2 * 0 + 0.0, -dx * 0.12); gus.userData.flap(t, Math.sin(t * 4) > 0.4); }
      whee.position.set(gus.position.x + 0.4, gus.position.y + 2.2, gus.position.z); show(whee, t, tBallW + 0.4, T0(17));
    } else if (t >= T0(18) + 0.3) {
      gus.visible = true; const k = prog(t, T0(18) + 0.3, 1.6, ease.out);
      gus.position.set(GUS_TOP[0] + lerp(-40, 0, k), GUS_TOP[1] + lerp(30, 0, k) + (t > T0(19) ? Math.abs(Math.sin((t - T0(19)) * 5)) * 0.4 : 0), GUS_TOP[2] + lerp(30, 0, k));
      gus.rotation.set(0, 0.6 + Math.sin(t * 3) * 0.4 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98 || (t > T0(19) && Math.sin((t - T0(19)) * 5) > 0.3));
    } else gus.visible = false;
    whee.visible = whee.visible && gus.visible && t < T0(17);

    // elevator (S17)
    elev.visible = t >= T0(17) && t < T0(18);
    const ck = carK(t), cy = lerp(CAR_Y0, CAR_Y1, ck);
    car.position.y = cy; flame.visible = ck > 0.02 && ck < 0.98; flame.scale.y = 0.4 + 1.6 * Math.sin(ck * Math.PI);
    const fl = Math.round(5 + 84 * ck);
    let cur = floorLbls[0]; floorLbls.forEach(q => { if (q.f <= fl) cur = q; });
    floorLbls.forEach(q => { q.s.visible = elev.visible && q === cur && t >= tElev - 0.3; q.s.position.set(-5.5, cy + 3.6, 2); });
    show(lbl37, t, t37 + 0.1, T0(18)); lbl37.position.set(-12, CAR_Y1 + 8, 4);
    ears.position.set(2.2, cy + 2.4, 2); show(ears, t, tEars - 1.3, T0(18));

    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
    show(next, t, T0(19) + 0.5, 1e9);
    show(lbl508, t, t508, T0(2));
    towerG.updateMatrixWorld(true);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const mv = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  const fl = (t0, fn) => dir.follow(t0, fn);
  const TL = p => towerG.localToWorld(new THREE.Vector3(...p)).toArray();      // tower-local -> world
  const shake = (t, a) => [Math.sin(t * 47) * a, Math.cos(t * 39) * a, Math.sin(t * 31) * a];

  // S0 hook: low and fast down Xinyi Road in the rain, scooters streaming, palms whipping, toward the empty lot
  fl(0, (t, u) => { const x = lerp(-470, -150, ease.cruise(u)); return { pos: [x, 3.4 + 4 * u, 69 - 4 * u], look: [x + 60, 4 + 8 * u, 68 - 4 * u] }; });
  // S1 the glass stick shoots up; camera climbs with its top
  fl(T0(1), (t, u) => { const h = Math.max(20, NAIVE_H * growK(t)), a = 0.15 + 0.45 * u, R = 175 - 30 * u; return { pos: [Math.sin(a) * R, Math.max(105, h * 0.62 + 40), Math.cos(a) * R], look: [0, h * 0.62, 0] }; });
  // S2 push down the shaft to the base; S3 pull back and up as the fault cracks open (with shake)
  fl(T0(2), (t, u) => {
    if (t < T0(3)) { const k = prog(t, T0(2), D(2) + 0.12, ease.in); return { pos: [lerp(70, 40, k), lerp(220, 14, k), lerp(110, 70, k)], look: [lerp(0, -10, k), lerp(200, 8, k), 0] }; }
    const k = prog(t, T0(3), D(3) + 0.12, ease.inOut), s = shake(t, t >= tFault ? 1.4 * (1 - 0.5 * k) : 0);
    return { pos: [lerp(24, -40, k) + s[0], lerp(16, 330, ease.out(k)) + s[1], lerp(64, 170, k)], look: [lerp(-30, -105, k), lerp(8, 0, k) + s[2], lerp(30, 0, k)] };
  });
  // S4 underground section: piles drive down; camera sinks with the tips
  fl(T0(4), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-34, 18, u), lerp(-14, -50, k), lerp(92, 82, u)], look: [lerp(-4, 4, u), lerp(-20, -52, k), ZC] }; });
  // S5 x-ray: rise around the tower as the mega columns climb
  fl(T0(5), (t, u) => { const a = lerp(0.35, 1.25, u), R = lerp(75, 110, u), y = lerp(25, 170, ease.inOut(u)); return { pos: [Math.sin(a) * R, y, Math.cos(a) * R], look: [0, y + lerp(30, 10, u), 0] }; });
  // S6 typhoon wind hits the top, the tower sways
  mv(T0(6), [-95, 205, 140], [0, 225, 0], [-60, 230, 120], [0, 235, 0], { drift: 0.12, push: 0.06 });
  // S7-S8 close on a corner as it steps in
  fl(T0(7), (t, u) => { const a = lerp(0.62, 0.95, u), R = lerp(34, 46, u), y = lerp(150, 175, u); return { pos: [Math.sin(a) * R + 2, y + 4, Math.cos(a) * R + 2], look: [18, y + 6 * u, 18] }; });
  // S9 from below: the top still rocks
  mv(T0(9), [70, 150, 95], [0, 250, 0], [60, 175, 85], [0, 262, 0], { ease: ease.linear, drift: 0.1, push: 0 });
  // S10 fly toward the top; S11 x-ray close: the ball drops in and swings opposite the lean
  fl(T0(10), (t, u) => {
    if (t < T0(11)) { const k = prog(t, T0(10), D(10) + 0.12, ease.in); return { pos: [lerp(110, 52, k), lerp(270, 244, k), lerp(130, 60, k)], look: [0, lerp(250, 238, k), 0] }; }
    const k = prog(t, T0(11), D(11) + 0.12, ease.linear), a = lerp(0.72, 0.18, k);
    return { pos: [Math.sin(a) * lerp(34, 26, k), lerp(244, 240, k), Math.cos(a) * lerp(34, 26, k)], look: [0, 238, 0] };
  });
  // S12 inside the damper room with the tourists, storm outside (camera rides with the tower)
  fl(T0(12), (t, u) => { const a = lerp(2.4, 1.6, u), R = lerp(12.3, 11, u); return { pos: TL([Math.cos(a) * R, RY + lerp(3.2, 4.4, u), Math.sin(a) * R]), look: TL([0, BALL_Y - 3, 0]) }; });
  // S13 fast fly up the notched shaft; S14 the eight segments stack up (camera tracks the stack)
  fl(T0(13), (t, u) => {
    if (t < T0(14)) { const k = prog(t, T0(13), D(13) + 0.12, ease.linear), y = lerp(40, 200, k); return { pos: [44, y, 50], look: [0, y + 20, 0] }; }
    const k = prog(t, T0(14), D(14) + 0.12, ease.linear);
    const top = 60 + 24 * clamp((t - T0(14) - 0.25) / 0.6 + 1, 1, 9);
    const a = lerp(0.35, -0.35, k), R = lerp(170, 300, ease.inOut(k));
    return { pos: [Math.sin(a) * R, lerp(top * 0.75, 190, ease.inOut(k)), Math.cos(a) * R], look: [0, lerp(top * 0.62, 160, ease.inOut(k)), 0] };
  });
  // S15 orbit the base as the ruyi and coins pop on
  fl(T0(15), (t, u) => { const a = lerp(-0.55, 0.45, u), R = lerp(72, 60, u); return { pos: [Math.sin(a) * R, lerp(30, 52, u), Math.cos(a) * R], look: [0, lerp(40, 50, u), 0] }; });
  // S16 Gus rides the damper ball (camera inside, riding with the tower)
  fl(T0(16), (t, u) => { const a = lerp(1.2, 2.3, u), R = lerp(10.5, 8, u); return { pos: TL([Math.cos(a) * R, BALL_Y + lerp(3.4, 2.2, u), Math.sin(a) * R]), look: TL([ball.position.x * 0.6, BALL_Y + BALL_R, 0]) }; });
  // S17 x-ray: chase the elevator car up the core
  fl(T0(17), (t, u) => { const cy = lerp(CAR_Y0, CAR_Y1, carK(t)), a = lerp(0.2, 0.7, u); return { pos: [Math.sin(a) * 27, cy + 5, Math.cos(a) * 27], look: [0, cy + 1.5, 0] }; });
  // S18 golden-hour hero over the city with the mountains behind
  mv(T0(18), [-330, 120, 360], [0, 160, 0], [-250, 150, 330], [0, 170, 0], { ease: ease.inOut, push: 0.08, drift: 0.28 });
  // S19 Gus on the roof by the spire; orbit keeps moving to the end
  fl(T0(19), (t, u) => { const a = lerp(-0.6, 2.2, u), R = lerp(14, 8, u); return { pos: [GUS_TOP[0] + Math.sin(a) * R, GUS_TOP[1] + lerp(7, 2.4, u), GUS_TOP[2] + Math.cos(a) * R], look: [GUS_TOP[0], GUS_TOP[1] + 1.5, GUS_TOP[2]] }; });

  for (const s0 of [T0(12), T0(16)]) dir.shots.find(x => x.t0 === s0).fov = 62;

  // ---------------- visibility checks ----------------
  scene.updateMatrixWorld(true);
  const occ = [...cityMeshes, mall];
  const check = (name, a, b, n = 10) => {
    let bad = 0;
    for (let k = 0; k <= n; k++) { const t = lerp(a, b, k / n); const i = dir.shots.findIndex((x, j) => x.t0 <= t && (!dir.shots[j + 1] || dir.shots[j + 1].t0 > t)); const s = dir.shots[i];
      if (!s.fn) continue; const t1 = dir.shots[i + 1]?.t0 ?? s.t0 + 6; const { pos, look } = s.fn(t, clamp((t - s.t0) / (t1 - s.t0))); if (!kit.isClear(occ, pos, look, 2)) bad++; }
    console.error(`ov: ${name} blocked ${bad}/${n + 1}`);
  };
  check('hook', 0.01, T0(1) - 0.05); check('S1', T0(1), T0(2) - 0.05); check('S2-3', T0(2), T0(4) - 0.05);
  check('S5', T0(5), T0(6) - 0.05); check('S7-8', T0(7), T0(9) - 0.05); check('S10-11', T0(10), T0(12) - 0.05);
  check('S13-14', T0(13), T0(15) - 0.05); check('S15', T0(15), T0(16) - 0.05); check('S17', T0(17), T0(18) - 0.05); check('S19', T0(19), T0(19) + 1.5);

  // ---------------- punches + sfx ----------------
  dir.punch([t508, T0(2), tFault, tTwoH, t380, t80, tCols, tShake, T0(7), tQuarter, T0(10), t660, tOne, segDrop(7) + 0.4, tWealth, tLuck, tBallW + 0.4, t37, T0(18) + 0.6].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let i = 0; i < 9; i++) sfx.push({ t: segDrop(i) + 0.35, type: 'thud' });
  sfx.push({ t: tFault, type: 'thud' }, { t: t380 + 0.4, type: 'thud' }, { t: tHang + 0.8, type: 'thud' }, { t: tOne, type: 'thud' });
  [t508, tTwoH, t380, t80, tCols, tConc, tShake, tQuarter, t660, tOne, t2015, tWealth, tLuck, tBallW + 0.4, t37, tEars - 1.3, T0(18) + 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tSteps, type: 'ding' }, { t: t37 + 0.1, type: 'ding' });

  console.error(`ov: ${vehicles.length} vehicles, ${palms.length} palms, city ${A.length + B.length} blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

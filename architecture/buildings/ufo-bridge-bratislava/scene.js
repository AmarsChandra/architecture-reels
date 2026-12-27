// Most SNP "UFO Bridge" (Bratislava) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { GY, RIVER, DY, PX, XM0, XN, XS, AX, PHL, LEAN, LEGZ, chop, withFollow, rodMesh, setRod, beam, barge, cruiser, cyclist, hudLabel, rippleTexture, gull } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.add(camera);                                    // HUD labels ride on the camera
  scene.fog.near = 380; scene.fog.far = 1500;
  sun.target.position.set(20, 0, 0); sun.position.set(140, 200, 160);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;

  // ---------------- world ----------------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, map: rippleTexture(75) }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.3; sea.receiveShadow = true; scene.add(sea);
  const wave = chop(scene, 0x67acd0, 300, 64); wave.position.y = -0.1; wave.material.map = rippleTexture(7.5); wave.material.color.set(P.water);
  const stone = 0xcfc6b4;
  kit.box(scene, [1400, 26, 3000], P.ground, [-RIVER - 700, GY - 26, 0]);      // north bank (old town)
  kit.box(scene, [1400, 26, 3000], P.grass, [RIVER + 700, GY - 26, 0]);        // south bank (Petržalka)
  kit.box(scene, [3, 1.2, 3000], stone, [-RIVER - 1.5, GY, 0]);
  kit.box(scene, [3, 1.2, 3000], stone, [RIVER + 1.5, GY, 0]);
  kit.box(scene, [14, 0.2, 3000], 0x7d8389, [-RIVER - 22, GY, 0]);             // embankment roads
  kit.box(scene, [14, 0.2, 3000], 0x7d8389, [RIVER + 24, GY, 0]);
  // old town: two blocks of city either side of the bridge approach, castle hill, cathedral
  const oldTown = new THREE.Group(); scene.add(oldTown);
  kit.city(oldTown, [-560, -420, -190, -24], { seed: 31, minH: 8, maxH: 26, cell: 17, fill: 0.85 });
  kit.city(oldTown, [-560, 30, -200, 420], { seed: 32, minH: 8, maxH: 24, cell: 17, fill: 0.85 });
  oldTown.position.y = GY;
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(45, 85, 34, 9), kit.mat(0x8fbf64)); hill.position.set(-290, GY + 17, -150); hill.castShadow = hill.receiveShadow = true; scene.add(hill);
  const castle = new THREE.Group(); castle.position.set(-290, GY + 34, -150); scene.add(castle);
  kit.box(castle, [44, 20, 30], 0xf4f1ea, [0, 0, 0]);
  kit.box(castle, [44.4, 1.2, 30.4], 0xe0d8c8, [0, 13, 0]);
  for (const [x, z] of [[-22, -15], [22, -15], [-22, 15], [22, 15]]) {
    kit.box(castle, [9, 27, 9], 0xf4f1ea, [x, 0, z]);
    const r = new THREE.Mesh(new THREE.ConeGeometry(6.8, 9, 4), kit.mat(0xc0574a)); r.rotation.y = Math.PI / 4; r.position.set(x, 31.5, z); r.castShadow = true; castle.add(r);
  }
  const cath = new THREE.Group(); cath.position.set(-215, GY, 58); scene.add(cath);
  kit.box(cath, [44, 18, 18], 0xe3dccd, [0, 0, 0]);
  const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 12, 8, 4), kit.mat(0x8a8f96)); cr.rotation.y = Math.PI / 4; cr.position.set(0, 22, 0); cath.add(cr);
  kit.box(cath, [11, 42, 11], 0xe3dccd, [-26, 0, 0]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(6.5, 26, 8), kit.mat(0x6fae8f)); spire.position.set(-26, 55, 0); spire.castShadow = true; cath.add(spire);
  // Petržalka: park by the river, panel blocks behind
  const rT = rng(9);
  for (let n = 0; n < 150; n++) { const x = RIVER + 36 + rT() * 150, z = -420 + rT() * 840; if (Math.abs(z) < 24 || (Math.abs(x - AX) < 16 && Math.abs(z) < 16)) continue; kit.tree(scene, [x, GY, z], 2.2 + rT() * 1.6); }
  for (let n = 0; n < 40; n++) { const x = -RIVER - 36 - rT() * 8, z = -400 + rT() * 800; if (Math.abs(z) < 24) continue; kit.tree(scene, [x, GY, z], 1.8 + rT()); }
  const panel = new THREE.Group(); panel.position.y = GY; scene.add(panel);
  for (let x = 360; x < 700; x += 46) for (let z = -480; z < 480; z += 60) {
    if (rT() < 0.25) continue;
    const h = 24 + Math.floor(rT() * 4) * 9, rot = rT() < 0.5;
    const b = kit.box(panel, rot ? [14, h, 40] : [40, h, 14], rT() < 0.5 ? 0xe9e2d4 : 0xd9d4cb, [x, 0, z]);
    for (let f = 3; f < h; f += 3) kit.box(panel, rot ? [14.3, 0.5, 40.3] : [40.3, 0.5, 14.3], 0x9aa6b2, [x, f, z]);
  }
  // embankment traffic + walkers
  const roadCars = [];
  for (let n = 0; n < 26; n++) {
    const north = n % 2 === 0, dirn = n % 4 < 2 ? 1 : -1;
    const c = kit.car(scene, [0, GY + 0.1, 0], P.cars[n % P.cars.length], dirn > 0 ? -Math.PI / 2 : Math.PI / 2);
    roadCars.push({ c, x: (north ? -RIVER - 22 : RIVER + 24) + (dirn > 0 ? 3 : -3), v: dirn * (11 + (n % 5) * 1.5), z0: n * 47 });
  }
  const strollers = [];
  for (let n = 0; n < 50; n++) strollers.push({ p: kit.person(scene, [0, GY + 0.1, 0]), x: -RIVER - 6 - (n % 4) * 1.6, z0: n * 17, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3) });

  // ---------------- river traffic: barge, cruise boat, ice floes ----------------
  const bg = barge(kit, scene);
  const cb = cruiser(kit, scene); cb.rotation.y = Math.PI;
  const keys = [[0, -205], [4.4, -160], [T0(2), -120], [T0(4), -66], [T0(4) + 1.2, -48], [T0(5) + 1.5, -48], [T0(6), 26], [T0(8) - 0.01, 60],
    [T0(8), -170], [T0(9), -110], [T0(9) + 1.4, -42], [T0(11), -42], [T0(14), 40], [T1(15), 150], [T0(20), 300]];
  const bargeZ = t => { for (let k = 1; k < keys.length; k++) if (t < keys[k][0]) { const [ta, za] = keys[k - 1], [tb, zb] = keys[k]; return lerp(za, zb, clamp((t - ta) / (tb - ta))); } return keys.at(-1)[1] + (t - keys.at(-1)[0]) * 6; };
  const floeGeo = new THREE.IcosahedronGeometry(1, 0), floeMat = kit.mat(0xf2f7fa, { roughness: 0.6 });
  const floes = [], rF = rng(77);
  for (let n = 0; n < 380; n++) {
    const m = new THREE.Mesh(floeGeo, floeMat); const s = 2.0 + rF() * 4.5;
    m.scale.set(s * (0.8 + rF() * 0.5), 0.45, s); m.castShadow = false; m.receiveShadow = true; scene.add(m);
    floes.push({ m, x: -RIVER + 10 + rF() * (2 * RIVER - 20), z0: rF() * 700, v: 1.6 + rF() * 1.4, ry: rF() * 6, k: n });
  }

  const gulls = [];
  for (let n = 0; n < 16; n++) gulls.push({ g: gull(kit, scene), r: 7 + (n % 5) * 2.2, h: 5 + (n % 4) * 1.6, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });

  // ---------------- naive piers (S2-S5) ----------------
  const piers = [];
  for (const x of [-100, -50, 0, 50, 100]) {
    const g = new THREE.Group(); g.position.x = x; scene.add(g);
    kit.box(g, [7, DY - 0.8 + 2, 22], P.concrete, [0, -2, 0]);
    const nose = kit.box(g, [5, DY + 1.2, 5], P.concrete, [0, -2, -11]); nose.rotation.y = Math.PI / 4;
    kit.box(g, [9, 1.2, 24], 0xbdb6aa, [0, DY - 2, 0]);
    piers.push(g);
  }

  // ---------------- the deck: steel box girder, roads on top, walk/bike level below ----------------
  const NSEG = 40, segL = (XS - XN) / NSEG, segs = [];
  const asph = kit.mat(0x4e545b), steel = kit.mat(0xb9c0c6), steelD = kit.mat(0x8e959c), white = kit.mat(0xf4f4f0), rail = kit.mat(0x5e656c);
  const bx = (g, s, m, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(...s), m); o.position.set(...p); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (let k = 0; k < NSEG; k++) {
    const g = new THREE.Group(); scene.add(g);
    const L = segL + 0.06;
    bx(g, [L, 0.9, 21], steel, [0, -0.45, 0]);                       // road slab
    bx(g, [L, 0.06, 7.2], asph, [0, 0.03, -4.9]); bx(g, [L, 0.06, 7.2], asph, [0, 0.03, 4.9]);
    bx(g, [L, 0.5, 1.4], white, [0, 0.25, 0]);                       // central median (cable plane)
    for (const z of [-4.9, 4.9]) bx(g, [segL * 0.45, 0.07, 0.18], white, [0, 0.05, z]);
    for (const z of [-10.4, 10.4]) bx(g, [L, 1.1, 0.15], rail, [0, 0.55, z]);
    bx(g, [L, 3.8, 11], steelD, [0, -2.7, 0]);                       // box girder
    for (const s of [-1, 1]) {
      bx(g, [L, 0.3, 4.6], kit.mat(0xa59a8a), [0, -4.45, s * 8.1]);  // lower walkway
      bx(g, [L, 1.1, 0.12], rail, [0, -3.75, s * 10.4]);
      bx(g, [0.4, 3.6, 0.3], steelD, [0, -2.5, s * 10.2]);           // hanger strut
    }
    g.userData.x = XN + (k + 0.5) * segL; segs.push(g);
  }
  kit.box(scene, [8, DY - GY, 22], P.concrete, [XN - 4, GY, 0]);    // abutments
  kit.box(scene, [8, DY - GY, 22], P.concrete, [XS + 4, GY, 0]);
  kit.box(scene, [70, 1, 21], 0x8e959c, [XN - 43, DY - 1, 0]);       // north approach
  for (const x of [-250, -270, -290]) kit.box(scene, [3, DY - GY - 1, 10], P.concrete, [x, GY, 0]);
  const SAG = 13.5;
  const sagShape = x => (x > XM0 && x < PX ? Math.sin(Math.PI * (x - XM0) / (PX - XM0)) : 0);
  const sagK = t => prog(t, T0(6) + 0.25, 2.2, ease.inOut) * (1 - prog(t, T0(8) + 0.7, 1.6, ease.inOut));
  const deckY = (x, t) => DY - SAG * sagK(t) * sagShape(x);

  // dimension line for "303 m"
  const dimMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const dim = rodMesh(scene, 0.6, dimMat), dimEnds = [rodMesh(scene, 0.6, dimMat), rodMesh(scene, 0.6, dimMat)];

  // ---------------- mid-river tower (S8-S10) ----------------
  const tmpTower = new THREE.Group(); scene.add(tmpTower);
  const tMat = kit.mat(0xd5d9dd);
  for (const z of [-13.5, 13.5]) beam(tmpTower, [0, -1, z], [0, 80, z * 0.25], 3.4, 4, tMat);
  beam(tmpTower, [0, 74, -4.5], [0, 74, 4.5], 2.5, 2.5, tMat).rotation.z = Math.PI / 2;
  kit.box(tmpTower, [12, 3, 34], P.concrete, [0, -1.5, 0]);
  const cabMat = kit.mat(0x2e3640);
  const tmpCables = [-120, -80, -40, 40, 80, 120].map(dx => ({ m: rodMesh(scene, 0.45, cabMat), dx }));

  // ---------------- the real pylon: leaning A-frame on the south bank ----------------
  const pyl = new THREE.Group(); pyl.position.set(PX, GY, 0); scene.add(pyl);
  const pMat = kit.mat(0xdfe2e4, { unique: true, transparent: true, opacity: 1 });
  const bandMat = kit.mat(0xa9b0b6, { unique: true, transparent: true, opacity: 1 });
  const legA = [[0, 0, LEGZ], [0, PHL, 2.2]], legB = [[0, 0, -LEGZ], [0, PHL, -2.2]];
  const legs = [beam(pyl, ...legA, 4.2, 5.2, pMat), beam(pyl, ...legB, 4.2, 5.2, pMat)];
  for (const [A, B] of [legA, legB]) for (let k = 1; k < 12; k++) {          // panel bands for detail
    const u = k / 12, p = V3(...A).lerp(V3(...B), u), q = V3(...A).lerp(V3(...B), u + 0.012);
    beam(pyl, p.toArray(), q.toArray(), 4.6, 5.6, bandMat);
  }
  beam(pyl, [0, PHL - 22, -5.6], [0, PHL - 22, 5.6], 2.6, 3, pMat);          // strut
  beam(pyl, [0, 0.5, -LEGZ], [0, 0.5, LEGZ], 3, 4, pMat);                   // base tie
  kit.box(pyl, [3.2, 16, 3.4], 0xb9c0c6, [0, PHL - 16, 0]);                  // stay anchorage head
  kit.box(pyl, [14, 3, 36], P.concrete, [0, -2.5, 0]);
  // front stays (single plane on the deck centreline) and backstays to the anchor pit
  const FRONT = [[PHL - 2, PX - 285], [PHL - 3.5, PX - 279], [PHL - 6, PX - 193], [PHL - 7.5, PX - 187], [PHL - 10, PX - 98], [PHL - 11.5, PX - 92]];
  const BACK = [[PHL - 2, AX - 2], [PHL - 4, AX], [PHL - 6, AX + 2], [PHL - 8, AX + 4]];
  const stayMat = kit.mat(0x2e3640, { unique: true, emissive: 0x000000 });
  const fStays = FRONT.map(([h, x]) => ({ m: rodMesh(scene, 0.5, stayMat), h, x }));
  const bStays = BACK.map(([h, x]) => ({ m: rodMesh(scene, 0.5, stayMat), h, x }));
  // deck clamps where stays land
  for (const [, x] of FRONT) kit.box(scene, [3, 1.2, 1.6], 0x5e656c, [x, DY, 0]);
  // anchor pit + block + lid
  const pit = kit.box(scene, [16, 0.3, 12], 0x3a3530, [AX + 1, GY, 0]);
  const anchor = kit.box(scene, [13, 9, 9], 0xbab3a6, [AX + 1, 0, 0], { center: true });
  const lid = kit.box(scene, [16.4, 0.5, 12.4], P.grass, [AX + 1, GY, 0]);
  // force arrows
  const arrow = (color) => {
    const g = new THREE.Group(); scene.add(g); const m = kit.mat(color, { unique: true, emissive: color, emissiveIntensity: 0.35 });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 18, 10), m); sh.rotation.z = Math.PI / 2; sh.position.x = 9; g.add(sh);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(3, 7, 12), m); tip.rotation.z = -Math.PI / 2; tip.position.x = 21; g.add(tip);
    g.visible = false; return g;
  };
  const arRed = arrow(0xff4a2e), arBlue = arrow(0x2f8fe0);

  // ---------------- the UFO saucer ----------------
  const ufo = new THREE.Group(); scene.add(ufo);
  const prof = [[0, -3.4], [5, -3.6], [11, -2.6], [15.2, -0.8], [16, 0.2], [15.4, 1.4], [12, 2.6], [0, 2.8]].map(([r, y]) => new THREE.Vector2(r, y));
  const disc = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), kit.mat(0xe9ecef, { metalness: 0.3, roughness: 0.4 })); disc.castShadow = disc.receiveShadow = true; ufo.add(disc);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(15.75, 15.85, 1.3, 24, 1, true), kit.mat(0x2d3a46, { roughness: 0.2 })); glass.position.y = 0.0; ufo.add(glass);
  const winGlow = kit.mat(0xffd27a, { unique: true, emissive: 0xffb84a, emissiveIntensity: 0 });
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 3), winGlow); w.position.set(Math.cos(a) * 15.9, 0, Math.sin(a) * 15.9); w.rotation.y = -a; ufo.add(w); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.12, 6, 40), kit.mat(0x5e656c)); ring.rotation.x = Math.PI / 2; ring.position.y = 3.8; ufo.add(ring);
  kit.box(ufo, [4, 2.4, 4], 0xdfe2e4, [0, 2.8, 0]);                         // lift head house
  const deckPeople = []; for (let n = 0; n < 9; n++) { const a = n / 9 * Math.PI * 2; deckPeople.push(kit.person(ufo, [Math.cos(a) * 8.5, 2.8, Math.sin(a) * 8.5])); }
  ufo.visible = false;

  // lift cabin inside leg A + stairs in leg B (x-ray finale)
  const cabin = kit.box(pyl, [2.4, 2.8, 2.4], 0xffc94a, [0, 0, 0], { center: true, unique: true, emissive: 0xffa400, emissiveIntensity: 0.6 }); cabin.visible = false;
  const stepMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.0 });
  const steps = [];
  for (let k = 0; k < 44; k++) { const u = (k + 0.5) / 44, p = V3(...legB[0]).lerp(V3(...legB[1]), u); const s = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 1.2), stepMat); s.position.copy(p); s.position.x += (k % 2 ? 0.7 : -0.7); s.rotation.y = (k % 2 ? 0.5 : -0.5); s.visible = false; pyl.add(s); steps.push(s); }

  // ---------------- traffic on the finished bridge ----------------
  const LANES = [-6.6, -3.2, 3.2, 6.6];
  const bCars = [];
  for (let n = 0; n < 34; n++) {
    const z = LANES[n % 4], dirn = z < 0 ? 1 : -1;
    const c = kit.car(scene, [0, DY, z], P.cars[(n * 3) % P.cars.length], dirn > 0 ? 0 : Math.PI); c.visible = false;
    bCars.push({ c, z, v: dirn * (13 + (n % 5) * 1.6), x0: n * 41 });
  }
  const lowers = [];
  for (let n = 0; n < 34; n++) {
    const s = n % 2 ? 1 : -1, bike = n % 3 !== 0;
    const o = bike ? cyclist(kit, scene) : kit.person(scene, [0, 0, 0]);
    const v = (n % 4 < 2 ? 1 : -1) * (bike ? 5 + (n % 3) : 1.4);
    o.rotation.y = v > 0 ? 0 : Math.PI; o.visible = false;
    lowers.push({ o, z: s * (bike ? 7.2 : 9.0), v, x0: n * 9.3 });
  }

  // Gus
  const gus = kit.pigeon(scene, 2.4); gus.visible = false;

  // ---------------- HUD labels (top/bottom bands only; captions own the middle) ----------------
  const H = (text, h, y, o) => hudLabel(kit, camera, text, h, y, o);
  const RED = { color: '#ff4a2e', stroke: '#ffffff' };
  const lblNo = H('NO PIERS IN THE RIVER', 0.62, 3.2);
  const lblBlocked = H('BLOCKED!', 0.9, 3.1, RED);
  const lbl303 = H('303 m SPAN', 0.95, 3.1);
  const lblPier = H('STILL A PIER!', 0.9, 3.1, RED);
  const lblAnchor = H('ANCHOR BLOCK', 0.7, -3.2);
  const lblPlane = H('1 PYLON · 1 CABLE PLANE', 0.62, 3.2);
  const lblLanes = H('4 CAR LANES', 0.75, 3.15);
  const lblBikes = H('WALK + BIKE LEVEL', 0.7, -3.2);
  const lbl85 = H('≈ 85 m PYLON', 0.85, 3.1);
  const lbl32 = H('32 m WIDE', 0.9, 3.1);
  const lbl45 = H('LIFT: 45 s', 0.85, 3.1);
  const lbl430 = H('430 STAIRS', 0.85, -3.15);
  const title = H('MOST SNP · UFO BRIDGE', 0.72, 3.35);
  const sub = H('Bratislava · 1972', 0.5, 2.45);

  // ---------------- helpers ----------------
  const popIn = (o, t, a, b, dur = 0.4) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, dur, ease.back)); };
  const pylonRot = t => {
    if (t < T0(12)) return 0;
    if (t < T0(13)) return 0.1 * prog(t, T0(12) + 0.3, 1.2, ease.inOut) + Math.sin(t * 14) * 0.006 * prog(t, T0(12) + 1.2, 0.3);
    return lerp(0.1, LEAN, prog(t, T0(13) + 0.2, 1.6, ease.inOut));
  };
  const pW = (lx, ly, lz) => pyl.localToWorld(V3(lx, ly, lz));
  const topWorld = () => pW(0, PHL, 0);
  const tTop = PHL;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    winGlow.emissiveIntensity = 1.4 * prog(t, T0(20), 1.5);
    // water patch follows the camera along the river
    wave.position.z = Math.round((camera.position.z + 0) / 10) * 10; wave.position.x = 0; wave.userData.update(t);
    // embankment life
    roadCars.forEach(r => { const z = -500 + (((r.z0 + r.v * t) % 1000) + 1000) % 1000; r.c.position.set(r.x, GY + 0.1, z); });
    strollers.forEach(s => { const z = -400 + (((s.z0 + s.v * t) % 800) + 800) % 800; s.p.position.set(s.x, GY + 0.1 + Math.abs(Math.sin(t * 8 + s.z0)) * 0.08, z); });
    // river traffic
    const bz = bargeZ(t); bg.position.set(0, 0, bz); bg.position.y = Math.sin(t * 1.7) * 0.12;
    gulls.forEach(G => { const a = G.ph + t * G.w, gOn = t < T0(2); G.g.visible = gOn; G.g.position.set(Math.cos(a) * G.r, G.h + Math.sin(t * 1.3 + G.ph) * 0.8, bz + Math.sin(a) * G.r * 1.6); G.g.rotation.y = -a + (G.w > 0 ? -Math.PI / 2 : Math.PI / 2); G.g.userData.wings.forEach(w => (w.rotation.x = Math.sin(t * 13 + G.ph) * 0.7 * w.userData.s)); G.g.scale.setScalar(1.6); });
    cb.position.set(-75, Math.sin(t * 1.4) * 0.1, 260 - (((t * 7) % 640)));
    // piers rise S2, sink S5
    const pierK = prog(t, T0(2) + 0.1, 0.9, ease.back) * (1 - prog(t, T0(5) + 0.2, 1.3, ease.in));
    piers.forEach((g, n) => { g.visible = pierK > 0.01; g.scale.y = Math.max(0.01, clamp(pierK * 1.4 - n * 0.08, 0.01, 1.1)); });
    // ice floes; pile up in front of the piers (S3-S5)
    const jam = t >= T0(3) - 1 && t < T0(5) + 1.2;
    floes.forEach(f => {
      let z = -350 + (((f.z0 + f.v * t) % 700) + 700) % 700, y = 0.12 + Math.sin(t * 2 + f.k) * 0.08, tilt = 0;
      if (jam && z > -60 && z < 20 && Math.abs(f.x) < 120) { const zz = -13 - (f.k % 6) * 3.4; z = Math.min(z, zz); if (z === zz) { y += (f.k % 3) * 0.35; tilt = 0.25 * ((f.k % 3) - 1); } }
      if (t >= T0(9) - 0.5 && t < T0(11) && Math.abs(f.x) < 18 && z > -30 && z < 0) z = -18 - (f.k % 4) * 3;
      f.m.position.set(f.x, y, z); f.m.rotation.set(tilt, f.ry + t * 0.05, 0);
    });
    // deck: drops in during S2, sags S6, lifted S8
    segs.forEach((g, k) => {
      const x = g.userData.x, ta = T0(2) + 0.7 + k * 0.035, a = prog(t, ta, 0.45, ease.out);
      g.visible = t >= ta;
      const y = deckY(x, t), dx = 0.5;
      g.position.set(x, y + (1 - a) * 30, 0);
      g.rotation.z = Math.atan2(deckY(x + dx, t) - deckY(x - dx, t), 2 * dx);
    });
    // dimension line (S5)
    const dk = prog(t, T0(5) + 1.6, 1.4, ease.out), dOn = t >= T0(5) + 1.6 && t < T0(6);
    setRod(dim, V3(XM0, DY + 8, 0), V3(PX, DY + 8, 0), dOn ? dk : 0);
    dimEnds.forEach((m, n) => setRod(m, V3(n ? PX : XM0, DY + 2, 0), V3(n ? PX : XM0, DY + 14, 0), dOn ? 1 : 0));
    // mid-river tower (S8-S10) slides to the bank in S10
    const tOn = t >= T0(8) && t < T0(11);
    tmpTower.visible = tOn;
    const TX = lerp(0, PX, prog(t, T0(10) + 0.05, 0.8, ease.inOut));
    tmpTower.position.x = TX; tmpTower.scale.y = Math.max(0.01, prog(t, T0(8) + 0.05, 0.8, ease.out));
    const ck = prog(t, T0(8) + 0.6, 1.0, ease.out);
    tmpCables.forEach(c => setRod(c.m, V3(TX, 76 * tmpTower.scale.y, 0), V3(c.dx, deckY(c.dx, t) + 0.3, 0), tOn ? ck : 0));
    // pylon
    pyl.visible = t >= T0(11);
    pyl.rotation.z = pylonRot(t); pyl.updateMatrixWorld(true);
    const fk = t => prog(t, T0(11) + 0.4, 2.6, ease.linear);
    fStays.forEach((s, n) => { const kk = clamp(fk(t) * 1.6 - (FRONT.length - 1 - n) * 0.1); setRod(s.m, pW(0, s.h, 0), V3(s.x, DY + 0.4, 0), t >= T0(11) ? ease.out(kk) : 0); });
    const bk = prog(t, T0(13) + 0.9, 1.3, ease.out);
    bStays.forEach((s, n) => setRod(s.m, pW(0, s.h, 0), V3(s.x, GY - 1, 0), t >= T0(13) ? clamp(bk * 1.3 - n * 0.08) : 0));
    // anchor block drops into its pit, lid closes
    const ad = prog(t, T0(13) + 2.1, 0.7, ease.in);
    anchor.visible = t >= T0(13) + 1.9 && t < T0(14) + 0.5; anchor.position.y = lerp(GY + 45, GY - 3, ad);
    pit.visible = t >= T0(12) && t < T0(14) + 0.5;
    lid.visible = t >= T0(13) + 3.0; lid.position.x = AX + 1 + 18 * (1 - prog(t, T0(13) + 3.0, 0.6, ease.out));
    // force arrows
    const tp = topWorld();
    arRed.visible = t >= T0(12) + 0.4 && t < T0(14) + 1.6; arRed.position.set(tp.x - 8, tp.y + 6, 0); arRed.rotation.y = Math.PI;
    if (arRed.visible) kit.popScale(arRed, prog(t, T0(12) + 0.4, 0.4, ease.back));
    arBlue.visible = t >= T0(13) + 1.4 && t < T0(14) + 1.6; arBlue.position.set(tp.x + 8, tp.y + 6, 0); arBlue.rotation.y = 0;
    if (arBlue.visible) kit.popScale(arBlue, prog(t, T0(13) + 1.4, 0.4, ease.back));
    // traffic on the bridge from S14
    bCars.forEach(b => { const x = XN + 4 + ((((b.x0 + b.v * t) % (XS - XN - 8)) + (XS - XN - 8)) % (XS - XN - 8)); b.c.position.set(x, DY + 0.05, b.z); b.c.visible = t >= T0(14) + 0.3; });
    lowers.forEach(l => { const x = -110 + (((l.x0 + l.v * t) % 150) + 150) % 150; l.o.position.set(x, DY - 4.3 + (l.o.isGroup && l.o.children.length > 2 ? 0 : Math.abs(Math.sin(t * 7 + l.x0)) * 0.06), l.z); l.o.visible = t >= T0(15); });
    // UFO lands (S17)
    const uk = prog(t, T0(17) + 0.3, 2.0, ease.out);
    ufo.visible = t >= T0(17) + 0.3; ufo.position.set(tp.x, tp.y + 3.4 + (1 - uk) * 70, tp.z); ufo.rotation.y = (1 - uk) * 3 + t * 0.02;
    deckPeople.forEach((p, n) => { p.visible = t >= T0(18); const a = n / 9 * Math.PI * 2 + t * 0.12; p.position.set(Math.cos(a) * 8.5, 2.8, Math.sin(a) * 8.5); });
    // x-ray legs: lift cabin + stairs (S19)
    const xr = t >= T0(19) && t < T0(20) ? prog(t, T0(19) + 0.2, 0.5) : 0;
    pMat.opacity = 1 - 0.72 * xr; pMat.depthWrite = xr < 0.5; bandMat.opacity = 1 - 0.8 * xr; bandMat.depthWrite = xr < 0.5;
    cabin.visible = xr > 0.3;
    const lu = prog(t, T0(19) + 0.6, 4.0, ease.inOut); cabin.position.copy(V3(...legA[0]).lerp(V3(...legA[1]), 0.04 + 0.86 * lu)); cabin.position.y += 1.4;
    const s430 = at(/^430/, T0(19)) ?? T0(19) + 5.5;
    steps.forEach((s, k) => { s.visible = xr > 0.3; });
    stepMat.emissiveIntensity = t >= s430 - 0.6 && t < T0(20) ? 1.3 * prog(t, s430 - 0.6, 0.8) : 0;
    steps.forEach((s, k) => { s.visible = xr > 0.3 && (t < s430 - 0.6 || k / 44 < prog(t, s430 - 0.6, 1.4, ease.out)); });
    // Gus: gag on a stay (S18), then on top of the saucer (S20-S21)
    gus.visible = false;
    const sg = fStays[5], gA = pW(0, sg.h, 0), gB = V3(sg.x, DY + 0.5, 0);
    if (t >= T0(18) && t < T0(19)) {
      gus.visible = true;
      const t0 = T0(18), uLand = 0.16;
      const pLand = gA.clone().lerp(gB, uLand), slope = Math.atan2(gA.y - gB.y, gA.x - gB.x);
      if (t < t0 + 1.4) {
        const k = prog(t, t0, 1.4, ease.out); gus.position.copy(pLand.clone().add(V3(-18 * (1 - k), 14 * (1 - k), 22 * (1 - k)))); gus.rotation.set(0, 0.3, 0); gus.userData.flap(t, k < 0.97);
      } else if (t < t0 + 2.1) {
        gus.position.copy(pLand); gus.rotation.set(0, Math.PI, -0.0 + Math.sin(t * 9) * 0.12); gus.userData.flap(t, false);
      } else {
        const k = prog(t, t0 + 2.1, 2.2, ease.in), u = lerp(uLand, 1, k);
        gus.position.copy(gA.clone().lerp(gB, u)); gus.position.y += 0.3; gus.rotation.set(0, Math.PI, slope * (k < 1 ? 1 : 0) - (k >= 1 ? 0 : 0)); gus.userData.flap(t, k < 1);
        if (k >= 1) { gus.rotation.set(0, Math.PI * 0.6, 0); gus.position.y += Math.abs(Math.sin((t - t0) * 6)) * 0.4 * Math.max(0, 1 - (t - t0 - 4.3)); }
      }
    } else if (t >= T0(20) + 0.6) {
      gus.visible = true;
      const k = prog(t, T0(20) + 0.6, 2.0, ease.out), u = ufo.position;
      gus.position.set(u.x - 3 + lerp(-50, 0, k), u.y + 2.8 + lerp(30, 0, k), u.z + 5 + lerp(30, 0, k)); gus.rotation.set(0, 0.5 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    // HUD labels
    popIn(lblNo, t, 1.0, T1(0) + 0.1);
    popIn(lblBlocked, t, T0(4) + 0.9, T0(5));
    popIn(lbl303, t, at(/^303/, T0(5)) ?? T0(5) + 2.8, T0(6));
    popIn(lblPier, t, T0(9) + 1.3, T0(10));
    popIn(lblAnchor, t, T0(13) + 2.6, T0(14));
    popIn(lblPlane, t, T0(14) + 1.2, T0(15));
    popIn(lblLanes, t, T0(15) + 0.4, T0(16));
    popIn(lblBikes, t, T0(15) + 2.0, T0(16));
    const t85 = at(/^85/, T0(17)) ?? T0(17) + 0.8, t32 = at(/^32/, T0(17)) ?? T0(17) + 5;
    popIn(lbl85, t, t85, t32 - 0.05);
    popIn(lbl32, t, t32, T0(18));
    const t45 = at(/^45/, T0(19)) ?? T0(19) + 3.6;
    popIn(lbl45, t, t45, T0(20));
    popIn(lbl430, t, s430, T0(20));
    popIn(title, t, T0(20) + 0.5, 1e9);
    popIn(sub, t, T0(20) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // pylon world points at the final lean (for framing)
  pyl.rotation.z = LEAN; pyl.updateMatrixWorld(true);
  const TOP = topWorld(), UFO = TOP.clone().add(V3(0, 3.4, 0));
  pyl.rotation.z = 0; pyl.updateMatrixWorld(true);
  // S0 hook: skim low over the icy Danube past the barge
  dir.add({ t0: 0, from: { pos: [-13, 4, -262], look: [2, 3, -222] }, to: { pos: [-11, 7, -160], look: [4, 4, -120] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S1 alongside the barge through the floes
    .add({ t0: T0(1), from: { pos: [13, 5, -185], look: [0, 2, -160] }, to: { pos: [12, 6, -105], look: [-2, 2.5, -125] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S2 piers pop up, flat deck drops on
    .add({ t0: T0(2), from: { pos: [85, 24, 85], look: [-10, 8, 0] }, to: { pos: [20, 30, 62], look: [-45, 10, 0] }, ease: ease.linear, drift: 0.2 })
    // S3-S4 upstream: barge and ice jam against the piers
    .add({ t0: T0(3), from: { pos: [70, 7, -52], look: [30, 3, -14] }, to: { pos: [-35, 8, -50], look: [-65, 3, -14] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S5 piers sink, one long span
    .add({ t0: T0(5), from: { pos: [-120, 40, 150], look: [-60, 6, 0] }, to: { pos: [60, 45, 165], look: [30, 6, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S6-S7 the deck sags toward the water
    .add({ t0: T0(6), from: { pos: [-90, 9, 80], look: [-50, 6, 0] }, to: { pos: [35, 9, 70], look: [40, 5, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S8 tower rises mid-river, cables lift the deck
    .add({ t0: T0(8), from: { pos: [105, 26, 130], look: [0, 30, 0] }, to: { pos: [70, 48, 98], look: [0, 34, 0] }, drift: 0.25 })
    // S9 barge stuck at the tower
    .add({ t0: T0(9), from: { pos: [42, 12, -112], look: [0, 10, -20] }, to: { pos: [24, 14, -80], look: [0, 12, -15] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S10 twist: the tower slides to the south bank
    .add({ t0: T0(10), from: { pos: [10, 75, 215], look: [70, 30, 0] }, to: { pos: [60, 62, 190], look: [110, 32, 0] }, ease: ease.linear, push: 0 })
    // S11 at the pylon: stays fan out across the river
    .add({ t0: T0(11), from: { pos: [205, 28, 70], look: [60, 34, 0] }, to: { pos: [182, 50, 48], look: [20, 30, 0] }, ease: ease.linear, push: 0, drift: 0.15 })
    // S12-S13 side view: tilt to the river, lean back, backstays into the anchor
    .add({ t0: T0(12), from: { pos: [108, 38, 135], look: [160, 60, 0] }, to: { pos: [258, 30, 100], look: [196, 46, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S14 orbit: balanced bridge, traffic, barge passes under
    .add({ t0: T0(14), from: { pos: [-125, DY + 9, 13], look: [-60, DY + 16, 0] }, to: { pos: [40, DY + 11, 13], look: [110, DY + 30, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S15 the lower level: walkers and bikes under the road
    .add({ t0: T0(15), from: { pos: [-75, DY + 5, 16], look: [-50, DY + 0.5, 3] }, to: { pos: [-35, DY - 1.5, 14.5], look: [-8, DY - 4.0, 7] }, ease: ease.cruise, push: 0, drift: 0.05 })
    // S16-S17 climb the leaning pylon, saucer lands on top
    .add({ t0: T0(16), from: { pos: [PX - 14, 12, 30], look: [PX + 2, 34, 8] }, to: { pos: [TOP.x - 58, TOP.y + 14, 62], look: [TOP.x - 2, TOP.y + 2, 0] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S18 follow Gus down the stay
    .follow(T0(18), (t) => {
      const g = gus.visible ? gus.position : V3(PX - 30, 60, 0), k = clamp((t - T0(18) - 2.1) / 2.2);
      return { pos: [g.x + 10 - 2 * k, g.y + 4.5, g.z + 17], look: [g.x - 3, g.y + 0.5, g.z] };
    })
    // S19 x-ray orbit: lift in one leg, stairs in the other
    .add({ t0: T0(19), orbit: { center: [PX + 9, GY, 0], radius: 72, radius2: 58, height: 40, height2: 70, a0: 0.25, a1: 1.05, lookY: 48 }, push: 0 })
    // S20-S21 golden hour hero sweep into Gus on the saucer
    .add({ t0: T0(20), from: { pos: [-60, 45, 300], look: [60, 40, 0] }, to: { pos: [UFO.x - 16, UFO.y + 7, 16], look: [UFO.x - 3, UFO.y + 4, 3] }, ease: ease.inOut, push: 0, drift: 0.25 });

  dir.punch([T0(3), at(/^303/, T0(5)), T0(7), T0(10), T0(12) + 0.4, at(/^85/, T0(17)), at(/^32/, T0(17)), at(/^45/, T0(19)), at(/^430/, T0(19)), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(2) + 0.2, at(/^303/, T0(5)), T0(14) + 1.2, T0(15) + 0.4, at(/^85/, T0(17)), at(/^32/, T0(17)), at(/^45/, T0(19)), at(/^430/, T0(19)), T0(20) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.9, type: 'thud' }, { t: T0(9) + 1.3, type: 'thud' }, { t: T0(13) + 2.8, type: 'thud' }, { t: T0(14) + 0.2, type: 'ding' }, { t: T0(17) + 2.2, type: 'thud' }, { t: T0(18) + 4.3, type: 'thud' });

  // labels draw on top of everything
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: Gus on the stay and on the saucer must be visible from the follow/hero cameras
  {
    pyl.rotation.z = LEAN; pyl.updateMatrixWorld(true); ufo.position.copy(UFO); ufo.visible = true; ufo.updateMatrixWorld(true);
    const occ = []; [pyl, ufo, ...segs].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
    const sg = fStays[5], gA = pW(0, sg.h, 0), gB = V3(sg.x, DY + 0.5, 0);
    const bad = [];
    for (const u of [0.16, 0.4, 0.7, 0.95]) { const g = gA.clone().lerp(gB, u); if (!kit.isClear(occ, [g.x + 10, g.y + 4.5, g.z + 17], [g.x, g.y + 1, g.z], 0.5)) bad.push('stay u=' + u); }
    const gg = UFO.clone().add(V3(-3, 2.8, 5));
    if (!kit.isClear(occ, [UFO.x - 16, UFO.y + 7, 16], [gg.x, gg.y + 1, gg.z], 0.5)) bad.push('saucer');
    if (bad.length) console.error('ufo-bridge: blocked views: ' + bad.join(', '));
    ufo.visible = false; pyl.rotation.z = 0; pyl.updateMatrixWorld(true);
  }
  console.error(`ufo-bridge: ${segs.length} deck segments, ${fStays.length} front + ${bStays.length} back stays, top at y=${TOP.y.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

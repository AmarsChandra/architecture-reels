// The Sphere (Las Vegas) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { CY, thetaAtY, sphereBand, setRod, paintSpace, paintExo, dotTexture, skyTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: desert, lot, the Strip ----------------
  kit.plane(scene, [4000, 4000], 0xe2c79c, [0, -0.05, 0]);                 // desert
  kit.plane(scene, [300, 200], 0xd3cdc2, [0, 0, -5]);                       // the lot
  kit.box(scene, [1400, 0.12, 6], 0xd9d4cb, [0, 0, 97]);                    // sidewalk
  kit.box(scene, [1400, 0.1, 24], 0x4a4d52, [0, 0, 112]);                   // Las Vegas Blvd
  kit.box(scene, [1400, 0.12, 6], 0xd9d4cb, [0, 0, 127]);
  kit.box(scene, [1400, 0.3, 2.5], 0xc8b98f, [0, 0, 112]);                  // median
  for (let x = -600; x < 600; x += 12) for (const z of [106, 118]) kit.box(scene, [5, 0.14, 0.3], 0xf2f2f2, [x, 0, z]);
  for (let x = -330; x <= 330; x += 30) { kit.tree(scene, [x, 0.3, 112], 1.5); kit.tree(scene, [x + 15, 0, 92], 1.3); }

  // casino towers across the Strip (own materials so they can glow at night)
  const glowMats = [0xffc46b, 0xff5fa8, 0x6bd8ff].map(c => kit.mat(0xa9b8c8, { unique: true, emissive: c, emissiveIntensity: 0, roughness: 0.4 }));
  const rTw = rng(23);
  for (let n = 0; n < 15; n++) {
    const x = -350 + n * 50 + rTw() * 10, z = 165 + rTw() * 70, w = 28 + rTw() * 16, d = 22 + rTw() * 14, h = 60 + Math.pow(rTw(), 1.5) * 120;
    kit.box(scene, [w, h, d], rTw() > 0.5 ? 0xd9d3c4 : 0xc6ccd4, [x, 0, z]);
    const gm = glowMats[n % 3];
    for (let y = 8; y < h - 4; y += 9) kit.box(scene, [w + 0.4, 2.2, d + 0.4], 0, [x, y, z], { material: gm });
  }
  kit.city(scene, [-600, 260, 600, 560], { seed: 31, minH: 20, maxH: 110, cell: 40, fill: 0.7 });
  kit.city(scene, [-600, -560, 600, -170], { seed: 32, minH: 8, maxH: 40, cell: 36, fill: 0.45 });
  kit.city(scene, [-600, -170, -170, 80], { seed: 33, minH: 10, maxH: 50, cell: 36, fill: 0.6 });
  kit.city(scene, [170, -170, 600, 80], { seed: 34, minH: 10, maxH: 60, cell: 36, fill: 0.6 });

  // traffic
  const cars = [];
  for (let n = 0; n < 40; n++) {
    const lane = n % 4, dirn = lane < 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, [104, 108.5, 115.5, 120][lane]], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI);
    cars.push({ c, x0: (n * 97) % 800, v: dirn * (13 + (n % 5) * 1.6) });
  }
  on(t => cars.forEach(k => (k.c.position.x = -400 + (((k.x0 + k.v * t) % 800) + 800) % 800)));

  // sidewalk crowd
  const walkers = kit.crowd(scene, 130, [-220, 94, 220, 100.5], 0.1, 4).map((p, n) => ({ p, x0: p.position.x, v: (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.2) }));
  on(t => walkers.forEach((w, n) => { w.p.position.x = -220 + (((w.x0 + 220 + w.v * t) % 440) + 440) % 440; w.p.position.y = 0.1 + Math.abs(Math.sin(t * 8 + n)) * 0.08; }));
  const boss = kit.person(scene, [-80, 0.1, 94.5], 1.05);
  const bossBubble = kit.bubble(scene, 'Blow my mind!', [-80, 2.2, 94.5], 1.6); bossBubble.visible = false;

  // ---------------- interior: stage, seating bowl, crowd ----------------
  const SP = V3(-50, 0, 0);                       // seats are arcs around the stage
  const NT = 12, ARC = 1.08, rOf = i => 16 + i * 4;
  const interior = new THREE.Group(); scene.add(interior);
  kit.box(interior, [16, 2, 30], 0x2e3138, [-58, 0, 0]);
  const performer = kit.person(interior, [-55, 2, 0], 1.4);
  const stageLights = [];
  for (let k = 0; k < 5; k++) stageLights.push(kit.box(interior, [1, 0.6, 1], 0xffffff, [-60, 2, -12 + k * 6], { unique: true, emissive: 0xffd27a, emissiveIntensity: 1 }));
  const tierMat = kit.mat(0x8a90a0), tierTop = kit.mat(0xc8414b);
  const tiers = [];
  const GUS_TIER = 6, GUS_A = 0.25, BEAM_TIER = 7, BEAM_A = 0.2;
  const six = [];
  for (let i = 0; i < NT; i++) {
    const r = rOf(i), tg = new THREE.Group(); interior.add(tg);
    const body = new THREE.Group(); tg.add(body);
    const ns = 8 + i, segs = [];
    for (let s = 0; s < ns; s++) {
      const a = -ARC + (s + 0.5) * (2 * ARC / ns), w = r * 2 * ARC / ns * 1.04;
      const g = new THREE.Group(); g.position.set(SP.x + r * Math.cos(a), 0, r * Math.sin(a)); g.rotation.y = -a; body.add(g);
      const m = kit.box(g, [4, 1, w], 0, [0, -1, 0], { material: tierMat }); m.castShadow = false;
      const g2 = new THREE.Group(); g2.position.copy(g.position); g2.rotation.y = -a; tg.add(g2);
      kit.box(g2, [1.1, 0.5, w], 0, [-1.3, 0, 0], { material: tierTop }).castShadow = false;
      segs.push({ g, a });
    }
    const people = [];
    for (let a = -ARC + 0.04; a < ARC; a += 3.4 / r) {
      if (i === GUS_TIER && Math.abs(a - GUS_A) < 0.07) continue;
      if (i === BEAM_TIER && Math.abs(a - BEAM_A) < 0.11) continue;
      const p = kit.person(tg, [SP.x + (r + 0.6) * Math.cos(a), 0, (r + 0.6) * Math.sin(a)], 1.15); people.push(p);
    }
    if (i === BEAM_TIER) for (let k = 0; k < 6; k++) {
      const a = BEAM_A - 0.075 + k * 0.03, p = kit.person(tg, [SP.x + (r + 0.6) * Math.cos(a), 0, (r + 0.6) * Math.sin(a)], 1.15);
      people.push(p); six.push(p);
    }
    tiers.push({ i, r, tg, body, segs, people });
  }
  const rake = { normal: 1.0, steep: 2.9 };
  const tierY = (i, k) => i * lerp(rake.normal, rake.steep, k);
  const seatPos = (i, a, k) => V3(SP.x + (rOf(i) + 0.6) * Math.cos(a), tierY(i, k), (rOf(i) + 0.6) * Math.sin(a));
  const sixMat = kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const personMat = kit.mat(P.person);

  // box arena (the naive version)
  const arena = new THREE.Group(); scene.add(arena);
  const wallC = 0xd9d4cb;
  [[[2, 40, 120], [-71, 0, 0]], [[2, 40, 120], [23, 0, 0]], [[96, 40, 2], [-24, 0, -60]], [[96, 40, 2], [-24, 0, 60]], [[96, 1.5, 122], [-24, 38.5, 0]]]
    .forEach(([s, p]) => { const m = kit.box(arena, s, wallC, p); m.castShadow = false; });
  for (let x = -66; x <= 18; x += 12) kit.box(arena, [6, 4, 2.4], 0x8fb8d6, [x, 30, 60.4]).castShadow = false;
  kit.box(arena, [14, 22, 2.6], 0x4a4d52, [-24, 0, 60.4]).castShadow = false;
  const spaceCanvas = document.createElement('canvas'); spaceCanvas.width = 512; spaceCanvas.height = 256;
  const spaceG = spaceCanvas.getContext('2d'), spaceTex = new THREE.CanvasTexture(spaceCanvas); spaceTex.colorSpace = THREE.SRGBColorSpace;
  const flatScreen = new THREE.Mesh(new THREE.PlaneGeometry(24, 13.5), new THREE.MeshBasicMaterial({ map: spaceTex, fog: false }));
  flatScreen.rotation.y = Math.PI / 2; flatScreen.position.set(-69.8, 14, 0); scene.add(flatScreen);
  const backRow = seatPos(11, 0.02, 0);
  // fans queueing into the box arena
  const fans = kit.crowd(scene, 46, [-40, 64, -8, 92], 0.05, 12).map((p, n) => ({ p, x0: p.position.x, z0: p.position.z, v: 1.5 + (n % 4) * 0.3 }));
  const huh = kit.bubble(scene, 'Is that it?', [backRow.x - 0.4, backRow.y + 2.3, backRow.z + 0.6], 1.3); huh.visible = false;

  // ---------------- the inner screen: a ball of LEDs around the crowd ----------------
  const RIN = 66, thMaxIn = thetaAtY(RIN, 8), NB = 8;
  const GAP0 = Math.PI / 2 - 0.95, GAPL = 1.9;            // cut-away facing +z (exterior shots look in through here)
  const screenMat = new THREE.MeshBasicMaterial({ map: spaceTex, side: THREE.BackSide, fog: false, transparent: false });
  const shellMat = kit.mat(0x2a2e38, { unique: true }); shellMat.side = THREE.DoubleSide;
  const bands = [];
  for (let b = 0; b < NB; b++) {
    const th1 = thMaxIn * (1 - b / NB), th0 = thMaxIn * (1 - (b + 1) / NB), g = new THREE.Group(); scene.add(g);
    const back = new THREE.Mesh(sphereBand(RIN, GAP0 + GAPL, Math.PI * 2 - GAPL, th0, th1 - th0, 80, 4), screenMat);
    const front = new THREE.Mesh(sphereBand(RIN, GAP0, GAPL, th0, th1 - th0, 30, 4), screenMat);
    const shell = new THREE.Mesh(sphereBand(RIN + 4, GAP0 + GAPL, Math.PI * 2 - GAPL, th0, th1 - th0, 80, 4), shellMat);
    g.add(back, front, shell); bands.push({ g, front, b });
  }
  // the hidden speaker drivers (x-ray beat)
  const NPTS = 7000, pPos = new Float32Array(NPTS * 3), pCol = new Float32Array(NPTS * 3), pDir = [];
  for (let n = 0, k = 0; k < NPTS; n++) {
    const y = 1 - (n + 0.5) / 9000 * 2, rr = Math.sqrt(1 - y * y), ph = n * 2.39996;
    const th = Math.acos(y); if (th > thMaxIn) break;
    pPos.set([Math.cos(ph) * rr * 68.5, CY + y * 68.5, Math.sin(ph) * rr * 68.5], k * 3); pDir.push(V3(Math.cos(ph) * rr, y, Math.sin(ph) * rr)); k++;
  }
  const NP = pDir.length;
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos.subarray(0, NP * 3), 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol.subarray(0, NP * 3), 3));
  const drivers = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 1.5, vertexColors: true, fog: false })); scene.add(drivers);
  const cabinets = new THREE.Group(); scene.add(cabinets);
  // dangling speakers (the problem)
  const hangPts = [[-14, 38, -14], [-6, 44, 8], [4, 36, 20], [-20, 32, 24], [0, 48, -26], [-26, 42, 2]];
  const hangers = hangPts.map(([x, y, z]) => {
    const g = new THREE.Group(); scene.add(g);
    const top = CY + Math.sqrt(RIN * RIN - x * x - z * z) - 0.5;
    kit.box(g, [3, 5, 3], 0x1b1d22, [0, -5, 0]); kit.box(g, [3.1, 0.6, 3.1], 0xe8402f, [0, -1.2, 0]);
    kit.rod(g, [0, 0, 0], [0, top - y, 0], 0.12, 0x222222);
    g.position.set(x, y, z); g.userData.y = y; return g;
  });
  const warnSpk = kit.label(scene, '!', [-8, 55, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' }); warnSpk.visible = false;
  // beam of sound
  const beamGeo = new THREE.ConeGeometry(1, 1, 24, 1, true); beamGeo.translate(0, -0.5, 0);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  scene.add(beam); beam.visible = false;
  const beamSrc = V3(0.45, 0.72, 0.52).normalize().multiplyScalar(RIN - 1).add(V3(0, CY, 0));
  const beamSpot = kit.box(scene, [3.5, 0.15, 7], 0, [0, 0, 0], { material: sixMat }); beamSpot.visible = false;

  // ---------------- roof frame: ribs, tension ring, compression ring ----------------
  const RF = 70, NR = 16, NSEG = 8, thRing = Math.asin(10 / RF);
  const frame = new THREE.Group(); scene.add(frame);
  const steelMat = kit.mat(0x8e959c, { unique: true }), ringMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.2 });
  const ribPts = (j, sag) => {
    const ph = j / NR * Math.PI * 2, out = [];
    for (let s = 0; s <= NSEG; s++) {
      const th = lerp(Math.PI / 2, thRing, s / NSEG), w = Math.pow(s / NSEG, 2);
      out.push(V3(Math.cos(ph) * Math.sin(th) * RF, CY + Math.cos(th) * RF - sag * w, Math.sin(ph) * Math.sin(th) * RF));
    }
    return out;
  };
  const ribs = [];
  for (let j = 0; j < NR; j++) {
    const segs = []; for (let s = 0; s < NSEG; s++) segs.push(kit.rod(frame, [0, 0, 0], [0, 1, 0], 0.7, 0, { material: steelMat }));
    ribs.push(segs);
    const ph = j / NR * Math.PI * 2;
    kit.rod(frame, [Math.cos(ph) * RF, 0, Math.sin(ph) * RF], [Math.cos(ph) * RF, CY, Math.sin(ph) * RF], 0.9, 0, { material: steelMat });
  }
  const hoopS = [3, 6];                                    // hoops through rib nodes
  const hoops = hoopS.map(() => { const a = []; for (let j = 0; j < NR; j++) a.push(kit.rod(frame, [0, 0, 0], [0, 1, 0], 0.45, 0, { material: steelMat })); return a; });
  const tRing = new THREE.Mesh(new THREE.TorusGeometry(RF, 1.2, 6, 64), steelMat); tRing.rotation.x = Math.PI / 2; tRing.position.y = CY; frame.add(tRing);
  const setFrame = sag => {
    const pts = ribs.map((_, j) => ribPts(j, sag));
    ribs.forEach((segs, j) => segs.forEach((m, s) => setRod(m, pts[j][s], pts[j][s + 1])));
    hoops.forEach((a, h) => a.forEach((m, j) => setRod(m, pts[j][hoopS[h]], pts[(j + 1) % NR][hoopS[h]])));
  };
  const cRing = new THREE.Mesh(new THREE.TorusGeometry(10, 1.5, 8, 32), ringMat); cRing.rotation.x = Math.PI / 2; scene.add(cRing); cRing.castShadow = true;
  const ringTop = V3(0, CY + Math.cos(thRing) * RF, 0), ringStage = V3(75, 1.5, 60);
  const cr = kit.crane(scene, [105, 40], 150, 120); cr.group.visible = false;
  const warnRoof = kit.label(scene, '!', [0, ringTop.y + 6, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warnRoof.visible = false;
  const lbl170 = kit.label(scene, '170 t', [0, 0, 0], 17); lbl170.visible = false;

  // ---------------- the outside: grey dome, steel diagrid, LED exosphere ----------------
  const RX = 78.5;
  const dome = new THREE.Mesh(sphereBand(72, 0, Math.PI * 2, 0, thetaAtY(72, 0), 96, 48), kit.mat(0xb9bec6, { unique: true }));
  dome.castShadow = dome.receiveShadow = true; scene.add(dome);
  const ico = new THREE.IcosahedronGeometry(75.5, 2), ip = ico.attributes.position, edgeSet = new Map();
  const kv = (x, y, z) => `${Math.round(x * 10)},${Math.round(y * 10)},${Math.round(z * 10)}`;
  for (let f = 0; f < ip.count; f += 3) for (let e = 0; e < 3; e++) {
    const a = f + e, b = f + (e + 1) % 3;
    const A = V3(ip.getX(a), ip.getY(a) + CY, ip.getZ(a)), B = V3(ip.getX(b), ip.getY(b) + CY, ip.getZ(b));
    const key = [kv(A.x, A.y, A.z), kv(B.x, B.y, B.z)].sort().join('|');
    if (!edgeSet.has(key) && Math.min(A.y, B.y) > -1) edgeSet.set(key, [A, B]);
  }
  const grid = [...edgeSet.values()].map(([A, B]) => { const m = kit.rod(scene, A.toArray(), B.toArray(), 0.45, 0, { material: steelMat }); m.userData.ymin = Math.min(A.y, B.y); return m; });
  const exoCanvas = document.createElement('canvas'); exoCanvas.width = 384; exoCanvas.height = 192;
  const exoG = exoCanvas.getContext('2d'), exoTex = new THREE.CanvasTexture(exoCanvas);
  exoTex.colorSpace = THREE.SRGBColorSpace; exoTex.magFilter = THREE.NearestFilter; exoTex.minFilter = THREE.LinearFilter; exoTex.generateMipmaps = false;
  const dots = dotTexture(); dots.repeat.set(384, 192);
  const exoMat = new THREE.MeshBasicMaterial({ map: exoTex, alphaMap: dots, transparent: true, fog: false });
  const exo = new THREE.Mesh(sphereBand(RX, 0, Math.PI * 2, 0, thetaAtY(RX, 0), 128, 64), exoMat); scene.add(exo);
  const glow = new THREE.PointLight(0xffd8d0, 0, 0, 0); glow.position.set(0, 60, 140); scene.add(glow);
  const EYE_PHI = 1.12, EYE_TH = 1.32;

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lbl160 = L("160,000 ft²", [6, 40, -4], 7), lbl16k = L('16K PICTURE', [8, 34, 10], 5);
  const lbl167 = L('167,000 DRIVERS', [8, 48, -12], 6);
  const lbl6 = L('6 SEATS', [0, 0, 0], 3.2);
  const lblFloor = kit.bubble(scene, "Where's the show?", [0, 0, 0], 3.2); lblFloor.visible = false;
  const lbl17600 = L('17,600 SEATS', [-14, 42, 0], 9);
  const lbl10k = L('10,000 RUMBLE SEATS', [0, 0, 0], 0.9);
  const lblPucks = L('1.2 MILLION LED PUCKS', [0, 125, 30], 12);
  const lblSkel = L('STEEL SKELETON', [0, 0, 0], 4.5, { depthTest: false });
  const lbl366 = L('366 FT', [-26, 54, 80], 10, { depthTest: false });
  const title = L('THE SPHERE', [0, 150, 0], 26), sub = L('Las Vegas · 2023', [0, 133, 0], 10);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const whoa = kit.bubble(scene, 'WHOA!', [0, 0, 0], 1.2); whoa.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4); next.visible = false;
  // pick a clear close-up camera for the Gus shot (steep bowl pose)
  tiers.forEach(T => { T.tg.position.y = tierY(T.i, 1); T.body.scale.y = tierY(T.i, 1) + 1; });
  scene.updateMatrixWorld(true);
  const occ = []; interior.traverse(o => o.isMesh && occ.push(o));
  const G = seatPos(GUS_TIER, GUS_A, 1);
  const gusCams = [[-10, 6.5, 5], [-9, 6, -3], [-8, 7, 8], [-12, 8, 0]].map(([dx, dy, dz]) => [G.x + dx, G.y + dy, G.z + dz]);
  const gcam = gusCams.find(c => [0.6, 1.6].every(dy => kit.isClear(occ, c, [G.x, G.y + dy, G.z], 0.6)));
  if (!gcam) throw new Error('no clear camera for Gus');
  const gNear = [G.x + (gcam[0] - G.x) * 0.45, G.y + (gcam[1] - G.y) * 0.5, G.z + (gcam[2] - G.z) * 0.45];
  if (!kit.isClear(occ, gNear, [G.x, G.y + 1, G.z], 0.6)) console.error('gus near cam blocked');

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.3) => at(re, T0(i)) ?? T0(i) + d;

  const daySky = scene.background, dayFog = scene.fog.color.clone(), daySun = sun.color.clone();
  const nightSky = skyTex('#070b26', '#3b2a5c'), nightFog = new THREE.Color('#2a2346');
  let lastN = -1;
  const setNight = k => {
    if (Math.abs(k - lastN) < 1e-3) return; lastN = k;
    if (k <= 0) scene.background = daySky; else scene.background = nightSky;
    scene.fog.color.copy(dayFog).lerp(nightFog, k);
    sun.color.copy(daySun).lerp(new THREE.Color(0x8fa4ff), k); sun.intensity = lerp(2.6, 0.35, k);
    hemi.intensity = lerp(1.5, 0.4, k);
    glowMats.forEach(m => (m.emissiveIntensity = 1.6 * k));
    glow.intensity = 1.1 * k;
  };
  let lastSpace = -1, lastExo = -1;

  // ---------------- timeline ----------------
  on(t => {
    const night = prog(t, T0(18), 0.6, ease.out); setNight(night);
    // S0 boss
    showPop(bossBubble, t, 0.35, T0(1)); boss.visible = t < T0(1) + 0.5;

    // interior + arena
    const inAll = t >= T0(1) && t < T0(16);
    interior.visible = inAll;
    const rise = prog(t, T0(1) + 0.2, 1.8, ease.out), sink = prog(t, T0(4), 0.8, ease.in);
    arena.visible = t >= T0(1) && t < T0(4) + 0.8; arena.scale.y = Math.max(0.001, rise * (1 - sink));
    flatScreen.visible = t >= T0(1) + 1.2 && t < T0(4) + 0.4;
    const steep = prog(t, T0(12) + 0.2, 2.4, ease.inOut);
    const rumble = t >= T0(13) && t < T0(14) ? 1 : 0;
    tiers.forEach(T => {
      const y = tierY(T.i, steep) * (t < T0(1) + 0.2 ? 0 : 1) * Math.max(0.001, rise);
      T.tg.position.y = y; T.body.scale.y = y + 1;
      T.people.forEach((p, n) => { p.position.y = rumble ? Math.abs(Math.sin(t * 40 + n * 1.7)) * 0.12 : 0; });
    });
    performer.position.y = 2 + Math.abs(Math.sin(t * 6)) * 0.4; performer.rotation.y = Math.sin(t * 3);
    stageLights.forEach((m, n) => (m.material.emissiveIntensity = 0.4 + Math.max(0, Math.sin(t * 5 + n)) * 2));
    fans.forEach((f, n) => { f.p.visible = t >= T0(1) && t < T0(4); const u = (((f.z0 - 62) / 38 + (t * f.v) / 38) % 1); f.p.position.set(lerp(f.x0, -24 + (f.x0 + 24) * 0.25, u), Math.abs(Math.sin(t * 8 + n)) * 0.08, 100 - u * 38); });
    showPop(huh, t, T0(3) + 0.4, T0(4));

    // inner screen
    const intShot = (t >= T0(5) && t < T0(10)) || (t >= T0(13) && t < T0(14));
    bands.forEach(B => {
      const ta = T0(4) + 0.5 + B.b * 0.4;
      B.g.visible = t >= ta && t < T0(14);
      if (B.g.visible) { const k = prog(t, ta, 0.5, ease.back); B.g.scale.set(lerp(0.85, 1, k), lerp(0.6, 1, k), lerp(0.85, 1, k)); B.g.position.y = CY * (1 - B.g.scale.y); }
      B.front.visible = intShot;
    });
    const scrOn = flatScreen.visible || bands.some(B => B.g.visible);
    if (scrOn && Math.abs(t - lastSpace) > 1e-4) { paintSpace(spaceG, 512, 256, t); spaceTex.needsUpdate = true; lastSpace = t; }
    // x-ray: screen fades, drivers glow (S7-S8)
    const xr = t >= T0(7) && t < T0(9) ? prog(t, T0(7) + 0.2, 0.6) : 0;
    if (screenMat.transparent !== xr > 0) { screenMat.transparent = xr > 0; screenMat.needsUpdate = true; } screenMat.opacity = 1 - 0.82 * xr; screenMat.depthWrite = xr < 0.5;
    drivers.visible = xr > 0.05;
    if (drivers.visible) {
      const c = pGeo.attributes.color, src = V3(-0.9, 0.2, 0);
      for (let n = 0; n < NP; n++) { const d = pDir[n].distanceTo(src), b = 0.25 + 0.75 * Math.max(0, Math.sin(d * 9 - t * 9)); c.setXYZ(n, b, b * 0.75, b * 0.3 + 0.1); }
      c.needsUpdate = true;
    }
    // dangling speakers (S6)
    hangers.forEach((g, n) => { g.visible = t >= T0(6) && t < T0(7) + 0.3; g.position.y = g.userData.y + 6 * (1 - prog(t, T0(6) + n * 0.15, 0.6, ease.back)); g.rotation.z = Math.sin(t * 2.5 + n) * 0.1; });
    showPop(warnSpk, t, T0(6) + 1.6, T0(7));

    // S9 beam of sound: sweeps, then locks on six seats
    const bOn = t >= T0(9) && t < T0(10);
    beam.visible = bOn; beamSpot.visible = bOn && t > T0(9) + 2.4;
    if (bOn) {
      const lock = prog(t, T0(9) + 0.6, 1.8, ease.inOut);
      const sweepA = lerp(-0.8 + Math.sin((t - T0(9)) * 3) * 0.3, BEAM_A, lock), sweepI = lerp(4 + Math.sin((t - T0(9)) * 2) * 3, BEAM_TIER, lock);
      const tgt = seatPos(Math.round(sweepI), sweepA, 0).add(V3(0, 1.2, 0));
      const dir = tgt.clone().sub(beamSrc), len = dir.length();
      beam.position.copy(beamSrc); beam.quaternion.setFromUnitVectors(V3(0, -1, 0), dir.normalize());
      beam.scale.set(lerp(9, 3.6, lock), len, lerp(9, 3.6, lock));
      const sp = seatPos(BEAM_TIER, BEAM_A, 0); beamSpot.position.set(sp.x, sp.y + 0.05, sp.z); beamSpot.rotation.y = -BEAM_A;
    }
    const lit = bOn && t > T0(9) + 2.4;
    six.forEach(p => p.children.forEach(m => (m.material = lit ? sixMat : personMat)));
    const sp6 = seatPos(BEAM_TIER, BEAM_A, 0); lbl6.position.set(sp6.x, sp6.y + 4.5, sp6.z);
    showPop(lbl6, t, T0(9) + 2.6, T0(10));

    // S10 flat seating complaint
    const fr = seatPos(3, 0.55, 0); lblFloor.position.set(fr.x, fr.y + 2.6, fr.z);
    showPop(lblFloor, t, T0(10) + 1.0, T0(11));
    showPop(lbl17600, t, wt(/^17/, 12), T0(13));
    // labels inside
    showPop(lbl160, t, wt(/^160/, 5), T0(6)); showPop(lbl16k, t, wt(/^16$/, 5, 3.6), T0(6));
    showPop(lbl167, t, wt(/^167/, 8), T0(9));

    // S13 Gus on a rumble seat
    lbl10k.position.set(G.x + 2.5, G.y + 4.2, G.z - 2.5); showPop(lbl10k, t, T0(13) + 0.1, T0(14));
    let gOn = false;
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; const k = prog(t, T0(13), 1.2, ease.out), tl = T0(13) + 2.3;
      gus.position.set(G.x + lerp(-6, 0, k), G.y + lerp(7, 0, k), G.z + lerp(3, 0, k));
      gus.rotation.set(0, Math.PI * 0.9, 0);
      if (t < tl && k >= 0.99) gus.position.y += Math.abs(Math.sin(t * 38)) * 0.08;   // the seat starts buzzing
      if (t >= tl) { const u = t - tl; gus.position.y += Math.max(0, 6 * u - 5.5 * u * u) + Math.abs(Math.sin(t * 38)) * 0.1; gus.rotation.z = Math.min(u, 1.1) * 5; gus.rotation.x = Math.sin(u * 7) * 0.5; }
      gus.userData.flap(t, k < 0.99 || t >= tl);
      whoa.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z);
    }
    showPop(whoa, t, T0(13) + 2.4, T0(14));

    // S14-S15 roof frame
    frame.visible = t >= T0(14) && t < T0(16);
    const sagIn = prog(t, T0(14) + 0.2, 1.2, ease.out), place = T0(15) + D(15) * 0.62, fix = prog(t, place, 0.5, ease.back);
    if (frame.visible) setFrame(10 * sagIn * (1 - fix) + (t < place ? Math.sin(t * 4) * 0.8 * sagIn : 0));
    showPop(warnRoof, t, T0(14) + 0.8, T0(15));
    cr.group.visible = t >= T0(15) && t < T0(16);
    cRing.visible = t >= T0(15) && t < T0(16) + 0.01;
    if (cRing.visible) {
      const u = prog(t, T0(15) + 0.1, place - T0(15) - 0.1, ease.linear), hi = ringTop.y + 14;
      const p = u < 0.45 ? ringStage.clone().lerp(V3(ringStage.x, hi, ringStage.z), ease.inOut(u / 0.45))
        : u < 0.85 ? V3(ringStage.x, hi, ringStage.z).lerp(V3(0, hi, 0), ease.inOut((u - 0.45) / 0.4))
        : V3(0, hi, 0).lerp(ringTop, ease.inOut((u - 0.85) / 0.15));
      cRing.position.copy(p); cRing.rotation.z = (1 - u) * Math.sin(t * 1.5) * 0.3;
      cr.aim(p.x, p.y + 1.6, p.z);
      lbl170.position.set(p.x + 14, p.y + 9, p.z + 4);
    }
    showPop(lbl170, t, wt(/^170/, 15), T0(16));

    // S16+ exterior
    dome.visible = t >= T0(16);
    grid.forEach(m => { const ta = T0(17) + 0.1 + (m.userData.ymin / 112) * 1.4; m.visible = t >= ta; if (m.visible) kit.growRod(m, prog(t, ta, 0.4, ease.out)); });
    exo.visible = t >= T0(17) + 0.8;
    if (exo.visible) {
      const eye = t >= T0(18);
      const front = lerp(thetaAtY(RX, 0), 0, prog(t, T0(17) + 0.8, 2.8, ease.inOut));
      const gz = t < T0(19) ? [Math.sin((t - T0(18)) * 1.3) * 0.35, Math.sin((t - T0(18)) * 0.9) * 0.12] : [0.05 * Math.sin(t), -0.12];
      const bl = Math.max(Math.sin(clamp((t - (T0(18) + 3.0)) / 0.35) * Math.PI), Math.sin(clamp((t - (T0(19) + 1.8)) / 0.35) * Math.PI));
      const stepT = Math.round(t * 30) / 30;
      if (stepT !== lastExo) { paintExo(exoG, 384, 192, t, { front, eye, eyePhi: EYE_PHI, eyeTheta: EYE_TH, gaze: gz, blink: bl }); exoTex.needsUpdate = true; lastExo = stepT; }
    }
    showPop(lblSkel, t, T0(17) + 0.3, T0(17) + 1.4); lblSkel.position.set(26, 40, 86);
    showPop(lblPucks, t, wt(/^1$/, 17, 2.4), T0(18));
    showPop(lbl366, t, wt(/^366/, 18), T0(19));
    showPop(title, t, T0(19) + 0.5, 1e9); showPop(sub, t, T0(19) + 1.0, 1e9);

    // Gus lands on top of the Sphere (S19-S20)
    if (t >= T0(19) + 0.4) {
      gOn = true; const k = prog(t, T0(19) + 0.4, 1.8, ease.out);
      gus.position.set(lerp(-40, 0.5, k), CY + RX - 0.2 + lerp(30, 0, k), lerp(30, 1, k));
      gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      gus.scale.setScalar(1.8);
    } else gus.scale.setScalar(1.0);
    gus.visible = gOn;
    next.position.set(1.6, CY + RX + 2.6, 1.4); showPop(next, t, T0(20) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const top = CY + RX;
  dir.add({ t0: 0, from: { pos: [-118, 2.0, 89], look: [-92, 1.6, 101] }, to: { pos: [-44, 3.2, 88], look: [-10, 3, 108] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [14, 3, 104], look: [-24, 12, 50] }, to: { pos: [-4, 9, 90], look: [-24, 18, 40] }, drift: 0.35 })
    .add({ t0: T0(2), from: { pos: [14, 13.5, 24], look: [-60, 12, 0] }, to: { pos: [backRow.x + 4.2, backRow.y + 2.2, backRow.z + 1.4], look: [-69, 14, 0] }, ease: ease.out, push: 0, drift: 0.05 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 210, radius2: 160, height: 70, height2: 48, a0: 0.45, a1: -0.25, lookY: 28 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-55, 6, 9], look: [0, 16, 0] }, to: { pos: [-44, 10, -6], look: [0, 26, 0] }, drift: 0.3 })
    .add({ t0: T0(6), from: { pos: [-56, 10, 14], look: [-4, 32, 0] }, to: { pos: [-44, 16, 6], look: [-4, 36, 0] }, drift: 0.3 })
    .add({ t0: T0(7), from: { pos: [-52, 12, 4], look: [0, 32, -14] }, to: { pos: [-38, 20, 2], look: [4, 40, -16] }, drift: 0.2 })
    .add({ t0: T0(9), from: { pos: [-34, 26, 44], look: [-8, 10, 6] }, to: { pos: [-24, 18, 28], look: [-6, 12, 7] }, drift: 0.25 })
    .add({ t0: T0(10), from: { pos: [0, 22, 140], look: [-22, 18, 0] }, to: { pos: [-26, 14, 104], look: [-26, 20, 0] } })
    .add({ t0: T0(11), from: { pos: [-60, 34, 95], look: [-8, 14, 0] }, to: { pos: [-48, 46, 66], look: [-6, 20, 0] }, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: gcam, look: [G.x, G.y + 1, G.z] }, to: { pos: gNear, look: [G.x, G.y + 1.4, G.z] }, ease: ease.out, push: 0, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [135, 62, 150], look: [0, 62, 0] }, to: { pos: [100, 85, 112], look: [0, 74, 0] } })
    .add({ t0: T0(15), from: { pos: [150, 40, 142], look: [40, 55, 25] }, to: { pos: [62, 128, 84], look: [0, 100, 0] }, push: 0.04 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 150, radius2: 104, height: 3.5, height2: 72, a0: 0.55, a1: -0.15, lookY: 48 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [-115, 4, 150], look: [0, 54, 0] }, to: { pos: [-48, 7, 150], look: [0, 57, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(19), from: { pos: [-175, 65, 215], look: [0, 75, 0] }, to: { pos: [-95, 105, 125], look: [0, 95, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(20), from: { pos: [7, top + 3, 8.5], look: [0.5, top + 1.4, 1] }, to: { pos: [4.2, top + 2, 5], look: [0.5, top + 1.6, 1] }, push: 0, drift: 0.35 });
  dir.punch([T0(2), T0(7), T0(11), T0(13) + 2.3, T0(14), at(/^160/, T0(5)), at(/^16$/, T0(5)), at(/^167/, T0(8)), at(/^six/i, T0(9)), at(/^17/, T0(12)),
    at(/^10/, T0(13)), at(/^170/, T0(15)), at(/^1$/, T0(17)), at(/^366/, T0(18)), at(/eyeball/i, T0(18)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.7, T0(3) + 0.4, wt(/^160/, 5), wt(/^167/, 8), T0(9) + 2.6, wt(/^17/, 12), T0(13) + 0.1, wt(/^170/, 15), wt(/^1$/, 17, 2.4), wt(/^366/, 18), T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.8, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(11), type: 'ding' }, { t: T0(13) + 2.3, type: 'pop' }, { t: T0(15) + D(15) * 0.62, type: 'thud' }, { t: T0(18) + 0.1, type: 'ding' });

  console.error(`sphere: ${NP} drivers, ${grid.length} grid rods, ${tiers.reduce((a, T) => a + T.people.length, 0)} seated, gus cam ${gcam.map(v => v.toFixed(1))}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

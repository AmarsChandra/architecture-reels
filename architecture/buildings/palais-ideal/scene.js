// Palais Idéal du Facteur Cheval, Hauterives — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { instBoxes, withFollow, hudPlace, aimAt, along, stoneTex, grassTex, fieldTex, gravelTex, walker, horseCart } from './lib.js';

const DEBUG_GUS = false, DEBUG_CLEAR = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  stage.renderer.localClippingEnabled = true;
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 600 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const rnd = rng(1879);

  // ---------------- key word times ----------------
  const wPalace0 = wAt(/palace/i, 0, 3.3);
  const wBlocks = wAt(/blocks/i, 1, 2.2), wFortune = wAt(/fortune/i, 2, 2.1), wLittle = wAt(/little/i, 2, 3.8);
  const w1879 = wAt(/1879|eighteen/i, 3, 0.4), wTrip = wAt(/trip/i, 3, 1.8), wStrange = wAt(/strange/i, 3, 2.8), wSculpt = wAt(/sculpture/i, 3, 3.9);
  const wTwist = wAt(/twist/i, 4, 0.3), wFree = wAt(/free/i, 4, 1.9), wCollect = wAt(/collect/i, 4, 2.9);
  const wPockets = wAt(/pockets/i, 5, 0.4), wBaskets = wAt(/baskets/i, 5, 1.4), wBarrow = wAt(/wheelbarrow/i, 5, 2.7);
  const wLetters = wAt(/letters/i, 6, 1.3), wNight = wAt(/night/i, 6, 2.9), wLamp = wAt(/lamplight/i, 6, 3.4);
  const wTowers7 = wAt(/towers/i, 7, 1.5), wRoll = wAt(/roll/i, 7, 2.6);
  const wFix = wAt(/fix/i, 8, 0.2), wIron = wAt(/iron/i, 8, 1.2), wWire = wAt(/wire/i, 8, 2.2), wSkel = wAt(/skeleton/i, 8, 2.8);
  const wLime = wAt(/lime/i, 9, 0.8), wPress = wAt(/press/i, 9, 2.0), wCoat = wAt(/coat/i, 9, 3.1);
  const w4000 = wAt(/^4|four/i, 10, 1.4), wBags = wAt(/bags/i, 10, 2.1);
  const wRules = wAt(/rules/i, 11, 2.0), wTowers11 = wAt(/towers/i, 11, 2.7), wArches = wAt(/arches/i, 11, 3.6), wAnimals = wAt(/animals/i, 11, 4.3);
  const wCarves = wAt(/carves/i, 12, 0.3), wSayings = wAt(/sayings/i, 12, 0.8), wNotes = wAt(/notes/i, 12, 2.3);
  const wGus = wAt(/gus/i, 13, 0.1), wThree = wAt(/three/i, 13, 2.0), wIdea = wAt(/idea/i, 13, 3.6);
  const w33 = wAt(/^33|thirty/i, 14, 1.3), w93 = wAt(/^93|ninety/i, 14, 2.6);
  const w26 = wAt(/^26|twenty/i, 15, 1.1), w12 = wAt(/^12|twelve/i, 15, 3.4);
  const wMind = wAt(/mind/i, 16, 1.2), wHideous = wAt(/hideous/i, 16, 3.3);
  const wFinale = wAt(/finale/i, 17, 0.5), w1969 = wAt(/1969|nineteen/i, 17, 1.3), wMonument = wAt(/monument/i, 17, 4.0);

  // ---------------- textures / materials ----------------
  const STONE = new THREE.MeshStandardMaterial({ map: stoneTex(rnd, [2, 2]), roughness: 0.95 });
  const STONE2 = new THREE.MeshStandardMaterial({ map: stoneTex(rnd, [1, 1], '#c4ae86'), roughness: 0.95 });
  const DARK = kit.mat(0x4a3a2a);
  const GOLD = new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xffb020, emissiveIntensity: 0.8, roughness: 0.4, metalness: 0.3 });

  // ---------------- countryside ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: grassTex(rnd, [300, 300]), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  // fields: striped patches
  const FCOL = [['#d9c36a', '#c4a94e'], ['#8fb456', '#76a044'], ['#c99a5a', '#b5854a'], ['#a9c76a', '#93b45a'], ['#e0cf86', '#cdb86a']];
  const fieldMats = FCOL.map(([a, b]) => new THREE.MeshStandardMaterial({ map: fieldTex(a, b, [6, 6]), roughness: 1 }));
  const hedges = [];
  for (let n = 0; n < 70; n++) {
    const x = -260 + (n % 10) * 46 + rnd() * 10, z = -170 + Math.floor(n / 10) * 46 + rnd() * 10;
    if (x > -40 && x < 40 && z > -30 && z < 40) continue; if (Math.abs(z - 21) < 6) continue; if (x > 35 && x < 150 && z > -70 && z < 70) continue;
    const w = 30 + rnd() * 10, d = 30 + rnd() * 10, m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fieldMats[n % 5]);
    m.rotation.set(-Math.PI / 2, 0, (rnd() - 0.5) * 0.5); m.position.set(x, 0.0, z); m.receiveShadow = true; scene.add(m);
    hedges.push({ p: [x, 0.6, z + d / 2 + 0.8], s: [w, 1.2, 1.2], ry: m.rotation.z });
  }
  instBoxes(scene, kit.mat(0x5f8f3e), hedges);
  // lane (east-west) with verges, fence posts, poplars, wildflowers
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(800, 5), new THREE.MeshStandardMaterial({ map: gravelTex(rnd, [160, 1]), roughness: 1 }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.005, 21); lane.receiveShadow = true; scene.add(lane);
  const posts = []; for (let x = -300; x < 300; x += 2.6) { if (Math.abs(x) < 24) continue; for (const z of [18.2, 23.8]) posts.push({ p: [x, 0.5, z], s: [0.16, 1.0, 0.16] }); }
  instBoxes(scene, kit.mat(0x8a6a48), posts);
  const rails = []; for (const z of [18.2, 23.8]) for (const [a, b] of [[-300, -24], [24, 300]]) rails.push({ p: [(a + b) / 2, 0.85, z], s: [b - a, 0.08, 0.06] });
  instBoxes(scene, kit.mat(0x9a7a58), rails, false);
  const tufts = [], flowers = [];
  for (let n = 0; n < 2600; n++) { const x = -300 + rnd() * 600, side = rnd() < 0.5 ? -1 : 1, z = 21 + side * (2.6 + rnd() * 2.6); if (Math.abs(x) < 22 && side < 0) continue;
    if (n % 3) tufts.push({ p: [x, 0.18, z], s: [0.35 + rnd() * 0.3, 0.36 + rnd() * 0.4, 0.35], ry: rnd() * 3 }); else flowers.push({ p: [x, 0.32, z], s: [0.16, 0.16, 0.16], c: [0xf2c94c, 0xffffff, 0xe86a8a, 0x9a7ad6, 0xff8a3a][n % 5] }); }
  instBoxes(scene, kit.mat(0x5e9a3c), tufts, false, new THREE.ConeGeometry(0.5, 1, 4));
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff }), flowers, false);
  const poplar = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2, 6), kit.mat(0x7a5a3a)); tr.position.y = 1; g.add(tr); const c = new THREE.Mesh(new THREE.ConeGeometry(1.3, h, 7), kit.mat(0x4f8a3a)); c.position.y = 1.4 + h / 2; c.castShadow = true; g.add(c); return g; };
  const poplars = []; for (let x = -290; x < 290; x += 11) { if (Math.abs(x) < 34) continue; poplars.push(poplar(x + rnd() * 2, 25.6 + rnd(), 9 + rnd() * 4)); }
  // dense poplar avenue on the lane (hook); the stretch in front of the garden only shows in S0
  const hookTrees = [];
  { const tg = new THREE.CylinderGeometry(0.16, 0.24, 2, 6), cg = new THREE.ConeGeometry(1.05, 1, 7), L = [[[], []], [[], []]];
    for (let x = -130; x < 30; x += 3.8) for (const z of [17.2, 24.8]) { const h = 7.5 + rnd() * 3, xx = x + (z > 20 ? 1.9 : 0); if (xx > -32 && z < 20) continue; const near = xx > -36 ? 1 : 0;
      L[near][0].push({ p: [xx, 1, z], s: [1, 1, 1] }); L[near][1].push({ p: [xx, 1.4 + h / 2, z], s: [1, h, 1], c: [0x3f7a32, 0x4f8a3a, 0x356a2a][Math.round(x) & 1 ? 0 : z > 20 ? 1 : 2] }); }
    L.forEach(([tl, cl], near) => { const a = instBoxes(scene, kit.mat(0x6a4a2a), tl, true, tg), b = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), cl, true, cg); if (near) hookTrees.push(a, b); }); }
  for (let n = 0; n < 60; n++) { const a = rnd() * 6.283, r = 60 + rnd() * 200, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 21) < 7) continue; kit.tree(scene, [x, 0, z], 2 + rnd() * 1.5); }
  // stream with plane trees, far south
  kit.water(scene, [900, 7], [0, 0.02, -92]);
  for (let x = -280; x < 280; x += 16) poplar(x, -97, 10 + (x % 3));
  // distant hills
  for (let n = 0; n < 16; n++) { const a = n / 16 * 6.283, r = 420 + (n % 3) * 50; const m = new THREE.Mesh(new THREE.SphereGeometry(90 + (n % 4) * 25, 10, 6), kit.mat([0x8aa860, 0x7f9e58, 0x9ab26a][n % 3])); m.scale.y = 0.35; m.position.set(Math.cos(a) * r, -8, Math.sin(a) * r); scene.add(m); }
  // village (Hauterives) to the east: ochre houses with tile roofs
  const HC = [0xe8d2a8, 0xf0dcb8, 0xd9b98a, 0xe6c79c, 0xf2e4c8];
  const vhouse = (x, z, ry, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
    kit.box(g, [8, 5.5, 6], HC[Math.abs(Math.round(x + z)) % 5], [0, 0, 0]); const r = new THREE.Mesh(new THREE.ConeGeometry(5.9, 2.6, 4), kit.mat(0xc8643c)); r.rotation.y = Math.PI / 4; r.scale.set(1.0, 1, 0.75); r.position.y = 6.8; r.castShadow = true; g.add(r);
    for (const wx of [-2.2, 2.2]) kit.box(g, [1.1, 1.3, 0.1], 0x6a4a2e, [wx, 3.2, 3.02]); kit.box(g, [1.2, 2.2, 0.1], 0x5a3a22, [0, 0, 3.02]); return g; };
  for (let n = 0; n < 38; n++) { const x = 48 + (n % 7) * 13 + rnd() * 4, z = -60 + Math.floor(n / 7) * 22 + rnd() * 4; if (Math.abs(z - 21) < 7) continue; vhouse(x, z, (rnd() - 0.5) * 0.4 + (n % 2) * Math.PI, 0.9 + rnd() * 0.3); }
  for (let n = 0; n < 8; n++) vhouse(-90 - n * 26, 34 + (n % 2) * 8, Math.PI, 0.9);
  // neighbours' cottage next to the garden (letters)
  vhouse(34, 6, -Math.PI / 2, 0.9);

  // ---------------- the postman's garden ----------------
  const garden = new THREE.Mesh(new THREE.PlaneGeometry(52, 29), new THREE.MeshStandardMaterial({ map: gravelTex(rnd, [10, 6]), roughness: 1 }));
  garden.rotation.x = -Math.PI / 2; garden.position.set(-4, 0.01, 0.5); garden.receiveShadow = true; scene.add(garden);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(50, 7), new THREE.MeshStandardMaterial({ map: grassTex(rnd, [10, 2]), roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(-4, 0.015, 11); lawn.receiveShadow = true; scene.add(lawn);
  const gwall = []; { const H = 1.1, T = 0.5; const WL = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0); gwall.push({ p: [(x0 + x1) / 2, H / 2, (z0 + z1) / 2], s: [len + T, H, T], ry: -Math.atan2(z1 - z0, x1 - x0) }); };
    WL(-30, 15, -2, 15); WL(2, 15, 22, 15); WL(22, 15, 22, -14); WL(22, -14, -30, -14); WL(-30, -14, -30, 15); }
  const wallMesh = instBoxes(scene, STONE2, gwall);
  for (const x of [-2.2, 2.2]) kit.box(scene, [0.7, 1.6, 0.7], 0xb8a27a, [x, 0, 15]);
  // Cheval's house
  { const g = new THREE.Group(); g.position.set(-23, 0, -7); scene.add(g); kit.box(g, [9, 6.5, 7], 0xead2a4, [0, 0, 0]); const r = new THREE.Mesh(new THREE.ConeGeometry(6.6, 2.8, 4), kit.mat(0xb8583a)); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.78); r.position.y = 7.9; r.castShadow = true; g.add(r);
    for (const [wx, wy] of [[-2.5, 1.2], [2.5, 1.2], [-2.5, 4], [2.5, 4], [0, 4]]) kit.box(g, [1.2, 1.4, 0.1], 0x4a6a8a, [wx, wy, 3.52]); kit.box(g, [1.3, 2.4, 0.1], 0x6a4426, [0, 0, 3.52]); }
  kit.tree(scene, [16, 0, -9], 2.2); kit.tree(scene, [-27, 0, 10], 2.0); kit.tree(scene, [18, 0, 10], 1.8);

  // ---------------- the palace (parts revealed by order k) ----------------
  const palace = new THREE.Group(); scene.add(palace);
  const parts = []; const palaceMeshes = [];
  const part = (x, y, z, k, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; palace.add(g); parts.push({ g, k }); return g; };
  const sm = (parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; parent.add(m); palaceMeshes.push(m); return m; };
  const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 12, 9), CYL = new THREE.CylinderGeometry(1, 1, 1, 10), CONE = new THREE.ConeGeometry(1, 1, 8), HSPH = new THREE.SphereGeometry(1, 12, 8, 0, 6.283, 0, Math.PI / 2);
  const ARCH = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(-0.5, 1); s.absarc(0, 1, 0.5, Math.PI, 0, true); s.lineTo(0.5, 0); s.lineTo(-0.5, 0); return new THREE.ShapeGeometry(s, 10); })();
  const PEB = new THREE.IcosahedronGeometry(1, 0), PEBC = [0xd8c49a, 0xa88f66, 0xe9dcc0, 0x8f7c5e, 0xc7a46e, 0xb9b2a2, 0xf0e6cc];
  const pebbles = (parent, list) => instBoxes(parent, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), list, true, PEB);
  // base: five sections along x (front face at z = 5)
  const SECX = [-10.4, -5.2, 0, 5.2, 10.4];
  SECX.forEach((x, i) => {
    const g = part(x, 0, 0, 0.02 + i * 0.05);
    sm(g, BOX, STONE, 0, 3.75, 0, 5.25, 7.5, 10);
    sm(g, BOX, STONE2, 0, 7.65, 0, 5.4, 0.3, 10.4);
    // arched niches + bulgy columns on the front
    for (const dx of [-1.3, 1.3]) { const a = new THREE.Mesh(ARCH, DARK); a.position.set(dx, 0.4, 5.02); a.scale.set(1.5, 2.2, 1); g.add(a); }
    for (const dx of [-2.6, 0, 2.6]) { const c = new THREE.Group(); c.position.set(dx, 0, 5.15); g.add(c); for (let k = 0; k < 6; k++) sm(c, SPH, STONE2, 0, 0.5 + k * 1.05, 0, 0.42 - (k % 2) * 0.08, 0.6, 0.42 - (k % 2) * 0.08); }
    // upper row of small arches
    for (const dx of [-1.3, 1.3]) { const a = new THREE.Mesh(ARCH, DARK); a.position.set(dx, 4.6, 5.02); a.scale.set(0.9, 1.1, 1); g.add(a); }
    // balustrade posts on the terrace
    for (let k = 0; k < 6; k++) sm(g, CYL, STONE2, -2.3 + k * 0.92, 8.15, 4.8, 0.12, 0.7, 0.12);
    // pebble studs on the front face
    const L = []; for (let n = 0; n < 70; n++) { const r = 0.08 + rnd() * 0.14; L.push({ p: [-2.6 + rnd() * 5.2, 0.3 + rnd() * 7, 5.05], s: [r, r, r * 0.7], c: PEBC[n % 7], ry: rnd() * 3 }); } pebbles(g, L);
  });
  // carved sayings (S12): dark grooves on the second section's front
  const carved = []; { const g = parts[1].g;
    [[4.45, 1.0], [4.05, 0.8], [3.65, 0.95]].forEach(([y, len], li) => { let x = -2.25; const xe = -2.25 + len * 4.5; let wi = 0;
      while (x < xe) { const w = 0.22 + rnd() * 0.45; if (x + w > -0.5 && x < 0.5) { x = 0.55; continue; } const m = new THREE.Mesh(BOX, kit.mat(0x3a2a1a)); m.position.set(x, y, 5.04); m.scale.set(w, 0.12, 0.05); m.userData.x0 = x; m.userData.w = w; m.userData.o = li * 0.55 + (wi++) * 0.07; m.visible = false; g.add(m); carved.push(m); x += w + 0.15; } }); }
  // demo tower (S8-S9 skeleton then coat): at (-8, 3)
  const DT = V3(-8, 0, 3.4), TH = 11;
  const tr = y => (y < 9.5 ? 1.35 - 0.06 * y + 0.18 * Math.sin(y * 1.4) : 0.65);
  const coatPlane = new THREE.Plane(V3(0, -1, 0), 100);
  const COAT = new THREE.MeshStandardMaterial({ map: stoneTex(rnd, [2, 3], '#a9a294'), roughness: 0.95, clippingPlanes: [coatPlane] });
  const demo = new THREE.Group(); demo.position.copy(DT); scene.add(demo);
  const lathePts = []; for (let k = 0; k <= 20; k++) { const y = k / 20 * 9.5; lathePts.push(new THREE.Vector2(tr(y), y)); }
  const coatT = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 14), COAT); coatT.castShadow = true; demo.add(coatT); palaceMeshes.push(coatT);
  const coatTop = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 9), COAT); coatTop.position.y = 9.9; demo.add(coatTop);
  const coatSpire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 8), COAT); coatSpire.position.y = TH - 0.6; demo.add(coatSpire);
  const RODM = kit.mat(0x5a4a44, { metalness: 0.4, roughness: 0.6 });
  const skel = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, pts = []; for (let k = 0; k <= 14; k++) { const y = k / 14 * 10.6; const r = y < 9.5 ? tr(y) + 0.06 : lerp(0.75, 0.05, (y - 9.5) / 1.1); pts.push(V3(Math.cos(a) * r, y, Math.sin(a) * r)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.06, 5), RODM); m.userData.N = 30; demo.add(m); skel.push(m); }
  const wire = (() => { const pts = []; for (let k = 0; k <= 240; k++) { const y = k / 240 * 9.6, a = k / 240 * 6.283 * 14; pts.push(V3(Math.cos(a) * (tr(y) + 0.08), y, Math.sin(a) * (tr(y) + 0.08))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, 0.03, 4), kit.mat(0x8a8a8a, { metalness: 0.5 })); m.userData.N = 480; demo.add(m); return m; })();
  const towerPeb = []; for (let n = 0; n < 260; n++) { const y = 0.2 + rnd() * 9.4, a = rnd() * 6.283, r = tr(y) + 0.02, s = 0.1 + rnd() * 0.13; towerPeb.push({ y, p: [Math.cos(a) * r, y, Math.sin(a) * r], s: [s, s, s * 0.6], ry: -a, c: PEBC[n % 7] }); }
  const towerPebM = pebbles(demo, towerPeb); const _d = new THREE.Object3D();
  // demo elephant (rod frame then coat)
  const DE = V3(-11.6, 0, 9.6);
  const eleph = new THREE.Group(); eleph.position.copy(DE); eleph.rotation.y = -0.55; scene.add(eleph);
  const eFrame = new THREE.Group(), eCoat = new THREE.Group(); eleph.add(eFrame); eleph.add(eCoat);
  for (const x of [-0.7, 0, 0.7]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 5, 16), RODM); r.rotation.y = Math.PI / 2; r.position.set(x, 1.9, 0); eFrame.add(r); }
  for (const [x, z] of [[0.7, 0.45], [0.7, -0.45], [-0.7, 0.45], [-0.7, -0.45]]) kit.rod(eFrame, [x, 0, z], [x, 1.5, z], 0.05, 0x5a4a44);
  kit.rod(eFrame, [-1.0, 1.9, 0], [1.4, 2.2, 0], 0.05, 0x5a4a44);
  { const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 5, 14), RODM); r.rotation.y = Math.PI / 2; r.position.set(1.45, 2.3, 0); eFrame.add(r); }
  const trunkPts = [V3(1.9, 2.2, 0), V3(2.3, 1.6, 0), V3(2.35, 0.8, 0), V3(2.6, 0.35, 0)];
  eFrame.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 12, 0.05, 5), RODM));
  { const add = (geo, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(geo, COAT); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; eCoat.add(m); palaceMeshes.push(m); return m; };
    add(SPH, 0, 1.95, 0, 1.25, 0.9, 0.85); add(SPH, 1.5, 2.35, 0, 0.62, 0.62, 0.58);
    for (const [x, z] of [[0.7, 0.45], [0.7, -0.45], [-0.7, 0.45], [-0.7, -0.45]]) add(CYL, x, 0.65, z, 0.26, 1.3, 0.26);
    for (const s of [1, -1]) add(SPH, 1.3, 2.4, 0.62 * s, 0.12, 0.55, 0.45);
    const tk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts.map(p => p.clone())), 12, 0.17, 7), COAT); tk.castShadow = true; eCoat.add(tk);
    for (const s of [1, -1]) { const t = new THREE.Mesh(CONE, kit.mat(0xf3ecd8)); t.position.set(2.0, 1.85, 0.25 * s); t.scale.set(0.07, 0.6, 0.07); t.rotation.z = -2.2; eCoat.add(t); }
    for (const s of [1, -1]) { const e = new THREE.Mesh(SPH, kit.mat(0x2a2218)); e.position.set(1.95, 2.55, 0.32 * s); e.scale.setScalar(0.07); eCoat.add(e); } }
  // the tall tower at the east end (tops out at 12 m)
  { const g = part(10.2, 0, -0.5, 0.3);
    sm(g, BOX, STONE, 0, 5.2, 0, 5.4, 10.4, 6.0);
    for (const [dx, dz] of [[-2.2, 2.5], [2.2, 2.5], [-2.2, -2.5], [2.2, -2.5]]) { sm(g, CYL, STONE2, dx, 10.9, dz, 0.6, 1.0, 0.6); sm(g, SPH, STONE2, dx, 11.55, dz, 0.45, 0.45, 0.45); }
    sm(g, HSPH, STONE2, 0, 10.4, 0, 1.6, 1.6, 1.6);
    for (const dx of [-1.4, 1.4]) { const a = new THREE.Mesh(ARCH, DARK); a.position.set(dx, 8.0, 3.02); a.scale.set(0.9, 1.1, 1); g.add(a); }
    const L = []; for (let n = 0; n < 80; n++) { const r = 0.08 + rnd() * 0.14; L.push({ p: [-2.6 + rnd() * 5.2, 7.8 + rnd() * 2.5, 3.04], s: [r, r, r * 0.7], c: PEBC[n % 7] }); } pebbles(g, L); }
  // three giant figures on the front (stylised)
  for (let i = 0; i < 3; i++) { const g = part(-0.2 + (i - 1) * 2.4, 0, 5.6, 0.42 + i * 0.03);
    sm(g, CYL, STONE2, 0, 3.2, 0, 0.62, 6.4, 0.5); sm(g, SPH, STONE2, 0, 6.9, 0, 0.55, 0.62, 0.5); sm(g, BOX, STONE2, 0, 0.3, 0, 1.6, 0.6, 1.1);
    for (const s of [1, -1]) sm(g, CYL, STONE2, 0.72 * s, 4.0, 0, 0.2, 3.0, 0.2); }
  // roof pinnacles, domes, palms, animals on the terrace
  [[-12.2, -3, 2.6], [-6, -3.5, 2.1], [-3.5, 2.5, 1.6], [1.8, -2, 2.4], [4.5, 2.6, 1.8], [6.5, -3.5, 2.2], [-11.5, 3.2, 1.7], [0.6, 3.6, 1.4]].forEach(([x, z, h], i) => {
    const g = part(x, 7.8, z, 0.5 + i * 0.045); sm(g, CYL, STONE2, 0, h * 0.4, 0, 0.32, h * 0.8, 0.32); sm(g, SPH, STONE2, 0, h * 0.85, 0, 0.42, 0.5, 0.42); sm(g, CONE, STONE2, 0, h * 0.85 + 0.6, 0, 0.18, 0.9, 0.18); });
  [[-8.5, -1.5, 1.6], [3.5, -0.5, 1.9], [-1.5, -2.5, 1.3]].forEach(([x, z, r], i) => { const g = part(x, 7.8, z, 0.62 + i * 0.1); sm(g, HSPH, STONE, 0, 0, 0, r, r * 1.1, r); sm(g, CONE, STONE2, 0, r * 1.1 + 0.4, 0, 0.15, 0.8, 0.15); });
  const palm = (x, y, z, h, k) => { const g = part(x, y, z, k); sm(g, CYL, STONE2, 0, h / 2, 0, 0.18, h, 0.18); for (let n = 0; n < 6; n++) { const a = n * 1.05, l = new THREE.Mesh(CONE, STONE2); l.scale.set(0.25, 1.8, 0.1); l.position.set(Math.cos(a) * 0.75, h - 0.1, Math.sin(a) * 0.75); l.rotation.set(Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4); l.castShadow = true; g.add(l); } };
  palm(-13.6, 0, 6.2, 5.5, 0.35); palm(13.6, 0, 5.8, 4.8, 0.38); palm(-7.5, 7.8, 4.0, 3.2, 0.7); palm(7.8, 7.8, 3.8, 2.8, 0.78);
  const bird = (x, y, z, k, ry) => { const g = part(x, y, z, k, ry); sm(g, SPH, STONE2, 0, 0.75, 0, 0.6, 0.45, 0.4); sm(g, SPH, STONE2, 0.55, 1.25, 0, 0.25, 0.25, 0.25); sm(g, CONE, STONE2, 0.95, 1.2, 0, 0.08, 0.6, 0.08).rotation.z = -Math.PI / 2; sm(g, CYL, STONE2, 0, 0.2, 0, 0.08, 0.4, 0.08); };
  bird(-4.5, 7.8, 4.2, 0.55, 0.3); bird(9.0, 10.4, 2.8, 0.82, -0.5); bird(-13.0, 7.8, 4.0, 0.66, 0.8);
  const deer = (x, y, z, k, ry) => { const g = part(x, y, z, k, ry); sm(g, BOX, STONE2, 0, 1.0, 0, 1.2, 0.5, 0.4); for (const [dx, dz] of [[0.45, 0.13], [0.45, -0.13], [-0.45, 0.13], [-0.45, -0.13]]) sm(g, CYL, STONE2, dx, 0.4, dz, 0.07, 0.8, 0.07); sm(g, BOX, STONE2, 0.7, 1.45, 0, 0.2, 0.6, 0.22).rotation.z = -0.3; sm(g, BOX, STONE2, 0.92, 1.75, 0, 0.35, 0.18, 0.18); for (const s of [1, -1]) sm(g, CYL, STONE2, 0.8, 2.1, 0.1 * s, 0.03, 0.55, 0.03).rotation.x = 0.4 * s; };
  deer(5.5, 7.8, 4.2, 0.74, -0.6); deer(12.0, 0, 8.0, 0.46, -0.5);
  // staircase up the west end
  { const g = part(-14.0, 0, 1.5, 0.48); for (let k = 0; k < 10; k++) sm(g, BOX, STONE2, -0.2 - k * 0.0, k * 0.39 + 0.2, 3.2 - k * 0.75, 1.6, 0.4 + k * 0.78, 0.75).position.y = (0.4 + k * 0.78) / 2; }
  // wall carving demo spot on parts[1] is filled above
  const palaceReveal = K => parts.forEach(({ g, k }) => { const s = clamp((K - k) / 0.05); g.visible = s > 0.001; if (g.visible) g.scale.setScalar(Math.max(0.001, ease.back(s))); });

  // ---------------- props & people ----------------
  const PJ = 0x2f4a7a; // postman's blue
  const pman = walker(kit, scene, [0, 0, 0], { jacket: PJ, pants: 0x2a2f3a, hat: 'kepi', hatC: 0x23355a, satchel: true, tache: true });
  // thought cloud with a golden dream palace (S0)
  const dream = new THREE.Group(); scene.add(dream);
  { const CL = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.35 }); [[0, 0, 0, 1.2], [1.1, 0.2, 0, 0.9], [-1.1, 0.15, 0, 0.95], [0.5, 0.7, 0, 0.9], [-0.5, 0.65, 0, 0.85]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(SPH, CL); m.position.set(x, y, z); m.scale.set(r, r * 0.75, r * 0.6); dream.add(m); });
    for (const [y, r] of [[-1.15, 0.22], [-1.6, 0.14]]) { const m = new THREE.Mesh(SPH, CL); m.position.set(-0.3, y, 0.1); m.scale.setScalar(r); dream.add(m); }
    const mini = new THREE.Group(); mini.position.set(0, 0.25, 0.75); dream.add(mini); dream.userData.mini = mini;
    const box = (w, h, x, y) => { const m = new THREE.Mesh(BOX, GOLD); m.scale.set(w, h, 0.3); m.position.set(x, y, 0); mini.add(m); };
    box(1.8, 0.55, 0, -0.1); box(0.42, 1.0, 0.75, 0.25); for (const x of [-0.6, -0.15, 0.3]) { const c = new THREE.Mesh(CONE, GOLD); c.scale.set(0.12, 0.45, 0.12); c.position.set(x, 0.42, 0); mini.add(c); } { const d = new THREE.Mesh(HSPH, GOLD); d.scale.setScalar(0.22); d.position.set(0.75, 0.75, 0); mini.add(d); } }
  // S1-S2: cart of cut blocks + plain box palace
  const cart = horseCart(kit, scene, [8, 0, 11.5]); cart.rotation.y = Math.PI;
  const cartBlocks = instBoxes(scene, kit.mat(0xe8e2d4), [{ p: [0, 0, 0], s: [1, 1, 1] }]); cartBlocks.visible = false;
  const blocks = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) for (let z = 0; z < 3; z++) blocks.push({ to: V3(-4 + x * 2, 0.75 + y * 1.5, -2 + z * 2), n: blocks.length });
  const blockM = new THREE.InstancedMesh(BOX, kit.mat(0xeee8da), blocks.length); blockM.castShadow = blockM.receiveShadow = true; blockM.frustumCulled = false; scene.add(blockM);
  const pile0 = []; for (let n = 0; n < 9; n++) pile0.push({ p: [9.2 + (n % 3) * 0.75 - 0.75, 1.45 + Math.floor(n / 3) * 0.55, 11.5 + ((n * 7) % 3) * 0.45 - 0.45], s: [0.7, 0.5, 0.42] });
  const cartLoad = instBoxes(scene, kit.mat(0xeee8da), pile0);
  const coins = []; for (let n = 0; n < 3; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 12), GOLD); scene.add(c); coins.push(c); }
  // S3: the strange stone
  const odd = new THREE.Group(); scene.add(odd);
  { const OM = kit.mat(0xc9a46a, { emissive: 0x6a4a10, emissiveIntensity: 0.25 }); [[0, 0.16, 0, 0.2], [0.15, 0.28, 0.05, 0.13], [-0.12, 0.3, -0.04, 0.12], [0.05, 0.42, -0.02, 0.1], [0.2, 0.12, -0.1, 0.1]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(PEB, OM); m.position.set(x, y, z); m.scale.setScalar(r); m.castShadow = true; odd.add(m); }); }
  const sparkle = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), GOLD); scene.add(m); sparkle.push(m); }
  // S4: the round through the fields, stones glinting along it
  const ROUND = [[-22, 0, 21], [-60, 0, 21], [-80, 0, 36], [-110, 0, 64], [-150, 0, 58], [-178, 0, 22], [-170, 0, -20], [-140, 0, -52], [-100, 0, -62], [-62, 0, -44], [-42, 0, -20]];
  { const L = []; for (let i = 2; i < ROUND.length; i++) { const a = ROUND[i - 1], b = ROUND[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]); L.push({ p: [(a[0] + b[0]) / 2, 0.02, (a[2] + b[2]) / 2], s: [len + 3, 0.04, 3.2], ry: -Math.atan2(b[2] - a[2], b[0] - a[0]) }); } instBoxes(scene, kit.mat(0xd6c093), L, false); }
  const glints = []; for (let n = 0; n < 46; n++) { const f = 0.04 + n / 46 * 0.94, p = along(ROUND, f); const g = new THREE.Group(); g.position.set(p[0] + (rnd() - 0.5) * 3, 0, p[2] + (rnd() - 0.5) * 3); scene.add(g);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), GOLD); m.position.y = 0.8; g.add(m); g.userData.f = f; glints.push(g); }
  const roundWalker = walker(kit, scene, [0, 0, 0], { jacket: PJ, hat: 'kepi', hatC: 0x23355a }); roundWalker.scale.setScalar(2.2);
  const carts = [horseCart(kit, scene, [0, 0, 19.8]), horseCart(kit, scene, [0, 0, 22.2], { horseC: 0xd8d0c0, cartC: 0x6a5a3a })];
  // S5: pockets, basket, wheelbarrow
  const pockets = []; for (const s of [1, -1]) { const m = new THREE.Mesh(SPH, kit.mat(0x2a3f6a)); m.position.set(0.05, 0.62, 0.26 * s); m.scale.set(0.18, 0.16, 0.12); pman.userData.body.add(m); pockets.push(m); }
  const basket = new THREE.Group(); pman.userData.arms[0].add(basket); basket.position.set(0.0, -0.62, 0.12);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.3, 10), kit.mat(0xb88a4a)); basket.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 4, 12, Math.PI), kit.mat(0x9a6a3a)); h.position.y = 0.1; basket.add(h);
    for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(PEB, kit.mat(PEBC[n])); m.position.set((n % 3 - 1) * 0.12, 0.14, (n < 3 ? 1 : -1) * 0.08); m.scale.setScalar(0.09); basket.add(m); } }
  const barrow = new THREE.Group(); scene.add(barrow);
  { kit.box(barrow, [1.1, 0.45, 0.75], 0x7a5a3a, [0, 0.45, 0]); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 12), kit.mat(0x3a2a1a)); w.rotation.x = Math.PI / 2; w.position.set(0.75, 0.28, 0); barrow.add(w); barrow.userData.wheel = w;
    for (const s of [1, -1]) kit.rod(barrow, [-0.4, 0.5, 0.3 * s], [-1.2, 0.85, 0.32 * s], 0.035, 0x5a4024);
    for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(PEB, kit.mat(PEBC[n % 7])); m.position.set(-0.4 + (n % 5) * 0.2, 0.75 + Math.floor(n / 5) * 0.12, ((n * 3) % 5 - 2) * 0.12); m.scale.setScalar(0.12 + (n % 3) * 0.03); m.castShadow = true; barrow.add(m); } }
  // S6: lamp post, letters satchel post, foundation stones; night sky
  const lamp = new THREE.Group(); lamp.position.set(-2.5, 0, 9.5); scene.add(lamp);
  kit.box(lamp, [0.12, 2.4, 0.12], 0x3a2a1a, [0, 0, 0]); kit.box(lamp, [0.6, 0.08, 0.08], 0x3a2a1a, [0.25, 2.35, 0]);
  const lampGlass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb040, emissiveIntensity: 0 })); lampGlass.position.set(0.5, 2.1, 0); lamp.add(lampGlass);
  const lampLight = new THREE.PointLight(0xffb060, 0, 28, 1.6); lampLight.position.set(0.5, 2.0, 0.3); lamp.add(lampLight);
  const found = []; for (let n = 0; n < 34; n++) { const s = 0.22 + rnd() * 0.12; found.push({ p: [-7 + n * 0.32, 0.2 + (n % 2) * 0.12, 6.3 + (rnd() - 0.5) * 0.3], s: [s, s * 0.8, s], c: PEBC[n % 7], ry: rnd() * 3 }); }
  const foundM = pebbles(scene, found);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false })); moon.position.set(-60, 70, -120); scene.add(moon);
  const starPos = []; for (let n = 0; n < 500; n++) { const a = rnd() * 6.283, e = 0.15 + rnd() * 1.2; starPos.push(Math.cos(a) * Math.cos(e) * 600, Math.sin(e) * 600, Math.sin(a) * Math.cos(e) * 600); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); scene.add(stars);
  const trowel = new THREE.Group(); pman.userData.arms[1].add(trowel); trowel.position.set(0.1, -0.62, 0); kit.box(trowel, [0.28, 0.02, 0.16], 0x9a9a9a, [0.18, 0, 0]); kit.box(trowel, [0.12, 0.05, 0.05], 0x6a4a2a, [0, 0, 0]);
  // S7: wobbling pebble stack
  const stackP = V3(4.5, 0, 9.0);
  const stack = []; for (let n = 0; n < 6; n++) { const r = 0.34 - n * 0.025; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), kit.mat(PEBC[n % 7])); m.scale.set(r, r * 0.85, r); m.castShadow = true; scene.add(m); stack.push({ m, r }); }
  // S10: sacks of lime and cement
  const SK = V3(-19, 0, 6.5);
  const sacks = []; { let n = 0; for (let L = 0; L < 5; L++) { const cols = 6 - L; for (let c = 0; c < cols; c++) for (let d = 0; d < 3 - (L > 2 ? 1 : 0); d++) { sacks.push({ p: V3(SK.x + (c - (cols - 1) / 2) * 1.0, 0.25 + L * 0.48, SK.z + (d - 1) * 0.7 + L * 0.05), n: n++, ry: (rnd() - 0.5) * 0.3 }); } } }
  { const ord = sacks.map((_, i) => i).sort((a, b) => ((a * 37) % 17) - ((b * 37) % 17) || a - b); ord.forEach((i, j) => (sacks[i].o = j)); sacks.sort((a, b) => a.p.y - b.p.y); }
  const sackM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 0.46, 0.64), kit.mat(0xf0ebe0), sacks.length); sackM.castShadow = true; sackM.frustumCulled = false; scene.add(sackM);
  const sackBand = new THREE.InstancedMesh(new THREE.BoxGeometry(0.94, 0.12, 0.66), kit.mat(0x6a8ab8), sacks.length); sackBand.frustumCulled = false; scene.add(sackBand);
  // S13: Gus + pebbles
  const GS = 0.8;
  const gusRig = new THREE.Group(); scene.add(gusRig);
  const gus = kit.pigeon(gusRig, GS); gus.position.y = -0.6 * GS;
  const gagPeb = [5.2, 6.6, 8.0].map(x => { const m = new THREE.Mesh(PEB, kit.mat(0xb59a70)); m.position.set(x, 0.13, 11.0); m.scale.set(0.2, 0.15, 0.2); m.castShadow = true; scene.add(m); return m; });
  const dizzy = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), GOLD); scene.add(m); dizzy.push(m); }
  // S15: measuring tapes
  const TAPE = kit.mat(0xffd23a, { emissive: 0x806000, emissiveIntensity: 0.4 });
  const tapeL = kit.rod(scene, [-13, 0.25, 6.6], [13, 0.25, 6.6], 0.14, 0xffd23a, { material: TAPE });
  const tapeH = kit.rod(scene, [13.6, 0, 2.6], [13.6, 12, 2.6], 0.14, 0xffd23a, { material: TAPE });
  const ticks = []; for (let k = 0; k <= 26; k += 2) { const m = kit.box(scene, [0.06, 0.5, 0.3], 0x333333, [-13 + k, 0.1, 6.6]); ticks.push({ m, k: k / 26 }); }
  // S16-17: villagers, officials, seal, visitors
  const VJ = [0x8a5a3a, 0x5a7a4a, 0xa84a3a, 0x6a6a8a, 0xb89a5a, 0x4a6a7a, 0x9a6a8a];
  const villagers = []; for (let n = 0; n < 12; n++) { const v = walker(kit, scene, [-9 + n * 1.45 + (n % 2) * 0.3, 0, 17.2 + (n % 3) * 0.7], { jacket: VJ[n % 7], hat: n % 3 ? 'cap' : 'none', hatC: 0x3a3028, skirt: n % 4 === 1 }); v.userData.n = n; villagers.push(v); }
  const officials = [0, 1].map(n => walker(kit, scene, [6.5 + n * 1.4, 0, 18.6], { jacket: 0x1e1e24, pants: 0x18181c, hat: 'top', hatC: 0x111111 }));
  const seal = new THREE.Group(); scene.add(seal);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.35, 32), GOLD); d.castShadow = true; seal.add(d); const r = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 6, 32), kit.mat(0xc89a20, { metalness: 0.4 })); r.rotation.x = Math.PI / 2; r.position.y = 0.2; seal.add(r);
    for (let n = 0; n < 12; n++) { const a = n / 12 * 6.283, m = new THREE.Mesh(BOX, kit.mat(0xc89a20)); m.scale.set(0.5, 0.12, 0.2); m.position.set(Math.cos(a) * 1.15, 0.22, Math.sin(a) * 1.15); m.rotation.y = -a; seal.add(m); } }
  const dust = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(SPH, kit.mat(0xe8dcc0, { transparent: true, opacity: 0.8 })); scene.add(m); dust.push(m); }
  const visitors = []; for (let n = 0; n < 10; n++) { const v = walker(kit, scene, [0, 0, 0], { jacket: VJ[(n + 3) % 7], hat: n % 2 ? 'cap' : 'none', skirt: n % 3 === 0 }); v.userData.n = n; visitors.push(v); }

  // ---------------- overlays ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.85, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const Y = '#ffd24a';
  H('DREAM: A PALACE', wPalace0 - 0.3, T0(1), 1.2, 1.0, 0, { color: Y });
  H('CUT BLOCKS', wBlocks - 0.2, T0(2), 1.2, 1.0);
  H('COSTS A FORTUNE', wFortune - 0.2, T0(3), 1.2, 0.95, 0, { color: '#ffb0a0' });
  H('POSTMAN PAY: TINY', wLittle - 0.1, T0(3), 0.85, 0.85);
  H('1879', w1879, T0(4), 1.2, 1.4, 0, { color: Y });
  H('STRANGE STONE', wStrange - 0.1, T0(4), 0.85, 0.95);
  H('FREE QUARRY', wFree - 0.2, T0(5), 1.2, 1.2, 0, { color: Y });
  H('POCKETS', wPockets - 0.1, wBaskets - 0.1, 1.2, 1.1);
  H('BASKETS', wBaskets - 0.1, wBarrow - 0.1, 1.2, 1.1);
  H('WHEELBARROW', wBarrow - 0.1, T0(6), 1.2, 1.1, 0, { color: Y });
  H('DAY: LETTERS', wLetters - 0.1, T0(7), 1.2, 1.0);
  H('NIGHT: BUILDING', wNight - 0.1, T0(7), 0.85, 1.0, 0, { color: Y });
  H('THEY ROLL OFF', wRoll - 0.15, T0(8), 1.2, 1.0, 0, { color: '#ffb0a0' });
  H('IRON + WIRE', wIron, T0(9), 1.2, 1.1, 0, { color: Y });
  H('LIME + CEMENT', wLime - 0.1, T0(10), 1.2, 1.1);
  H('+ STONES', wPress - 0.1, T0(10), 0.85, 1.0, 0, { color: Y });
  H('4,000 BAGS', w4000 - 0.05, T0(11), 1.2, 1.4, 0, { color: Y });
  H('LIME + CEMENT', wBags + 0.2, T0(11), 0.85, 0.9);
  H('NO RULES!', wRules - 0.2, T0(12), 1.2, 1.3, 0, { color: Y });
  H('CARVED SAYINGS', wSayings - 0.2, T0(13), 1.2, 1.0, 0, { color: Y });
  H('33 YEARS', w33 - 0.05, T0(15), 1.2, 1.4, 0, { color: Y });
  H('93,000 HOURS', w93 - 0.05, T0(15), 0.85, 1.0);
  H('26 M LONG', w26 - 0.05, T0(16), 1.2, 1.2, 0, { color: Y });
  H('12 M HIGH', w12 - 0.05, T0(16), 0.85, 1.0);
  H('1969', w1969, T0(18), 1.2, 1.5, 0, { color: Y });
  H('HISTORIC MONUMENT', wMonument - 0.4, T0(18), 0.85, 0.85);
  H('PALAIS IDÉAL', T0(18) + 0.5, T0(19), 1.2, 1.3);
  H('Hauterives · France', T0(18) + 1.0, T0(19), 0.85, 0.8, 0, { color: Y });
  const bMad = kit.bubble(scene, 'Madness!', [0, 0, 0], 0.8), bHid = kit.bubble(scene, 'Hideous!', [0, 0, 0], 0.8);
  const bGus = kit.bubble(scene, 'Any second now...', [0, 0, 0], 0.55), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5);
  [bMad, bHid, bGus, bNext].forEach(b => (b.visible = false));

  // ---------------- sky: night (S6) and golden hour ----------------
  let nightOn = false;
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0c1430'); gr.addColorStop(0.6, '#24305a'); gr.addColorStop(1, '#3a4470'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const duskTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5a6aa0'); gr.addColorStop(0.6, '#e8a080'); gr.addColorStop(1, '#f6c89a'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const sky = (t, si) => {
    const nk = si === 6 ? clamp((t - (wNight - 1.1)) / 0.9) : 0;
    const g = prog(t, T0(18) - 0.2, 1.6);
    if (nk > 0) {
      if (!nightOn) { nightOn = true; }
      scene.background = nk < 0.5 ? duskTex : nightTex;
      scene.fog.color.set(nk < 0.5 ? 0xe8b890 : 0x2a3460);
      sun.intensity = lerp(2.6, 0.35, nk); sun.color.set(nk < 0.5 ? 0xffb070 : 0x8090d0); hemi.intensity = lerp(1.5, 0.45, nk);
      lampLight.intensity = 14 * nk; lampGlass.material.emissiveIntensity = 2.5 * nk; stars.material.opacity = clamp(nk * 2 - 1); moon.visible = nk > 0.5;
    } else {
      if (nightOn) { nightOn = false; scene.background = duskTex; setGolden(0.5); }
      sun.intensity = 2.6; hemi.intensity = 1.5; lampLight.intensity = 0; lampGlass.material.emissiveIntensity = 0; stars.material.opacity = 0; moon.visible = false;
      setGolden(g);
      if (si === 14 || si === 15) { // the years fly by: the sun swings across the sky
        const a = clamp((t - T0(14)) / (T0(15) - T0(14) + 0.6)) * 6.283 * 2;
        if (si === 14) sun.position.set(Math.cos(a) * 220, 160 + Math.sin(a) * 40, 140 + Math.sin(a) * 90);
        else sun.position.set(120, 200, 140);
      } else if (g === 0) sun.position.set(120, 200, 140);
    }
  };

  // ---------------- timeline ----------------
  let curSi = 0;
  const pmAt = (x, z, ry) => { pman.position.set(x, 0, z); pman.rotation.set(0, ry, 0); };
  const gusAt = (x, y, z, ry, rz = 0) => { gusRig.position.set(x, y + 0.6 * GS, z); gusRig.rotation.set(0, ry, rz); };
  const pmX0 = t => -68.5 + 1.25 * t;              // S0 walk along the lane
  const pmX3 = t => -50 + 1.25 * (t - T0(3));      // S3 walk to the stone
  const STONE3 = -47.3;
  const tripT = wTrip + 0.05;
  const pmX5 = t => -21 + 1.3 * (t - T0(5));       // S5
  on(t => {
    const si = sidx(t); curSi = si;
    sky(t, si);
    hookTrees.forEach(m => (m.visible = si === 0));
    poplars.forEach((p, n) => (p.rotation.z = Math.sin(t * 1.3 + n) * 0.015));
    // carts on the lane
    carts.forEach((c, n) => { const x = n ? 60 - ((t * 3.2) % 400) : -260 + ((t * 3.0 + 120) % 400); c.position.x = x; c.rotation.y = n ? Math.PI : 0; c.userData.trot(t + n); });
    // palace growth
    const K = si < 11 ? 0 : si === 11 ? lerp(0, 0.6, prog(t, T0(11) + 0.3, D11 - 0.6, ease.inOut)) : si < 14 ? 0.6 : si === 14 ? lerp(0.6, 1.0, prog(t, T0(14) + 0.2, T0(15) - T0(14) - 0.5, ease.inOut)) : 1;
    palaceReveal(K);
    // demo tower + elephant (from S8 on)
    demo.visible = si >= 8; eleph.visible = si >= 8;
    const rodK = si === 8 ? prog(t, wIron - 0.2, 1.8, ease.out) : si > 8 ? 1 : 0;
    const wireK = si === 8 ? prog(t, wWire - 0.2, 1.6, ease.inOut) : si > 8 ? 1 : 0;
    const coatH = si < 9 ? -1 : si === 9 ? lerp(-0.5, 11.5, prog(t, wLime - 0.3, 1.9, ease.inOut)) : 100;
    skel.forEach(m => { m.visible = rodK > 0 && coatH < 11; m.geometry.setDrawRange(0, Math.floor(rodK * m.userData.N) * 5 * 6); });
    wire.visible = wireK > 0 && coatH < 11; wire.geometry.setDrawRange(0, Math.floor(wireK * wire.userData.N) * 4 * 6);
    eFrame.visible = rodK > 0 && coatH < 3.2; eFrame.scale.setScalar(Math.max(0.001, rodK));
    coatPlane.constant = coatH; eCoat.visible = coatH > 0; coatT.visible = coatTop.visible = coatSpire.visible = coatH > 0;
    const pk = si === 9 ? (t - wPress + 0.1) * 9 : si > 9 ? 99 : -1;
    towerPeb.forEach((b, i) => { const k = clamp((pk - b.y) / 1.2); _d.position.set(...b.p); _d.position.multiplyScalar(1 + (1 - ease.back(k)) * 0.4); _d.rotation.set(0, b.ry, 0); _d.scale.set(...b.s).multiplyScalar(k < 0.01 ? 0.001 : 1); _d.updateMatrix(); towerPebM.setMatrixAt(i, _d.matrix); });
    towerPebM.instanceMatrix.needsUpdate = true; towerPebM.visible = pk > 0;
    // carved sayings
    carved.forEach(m => { const k = si === 12 ? clamp((t - wCarves - m.userData.o * 0.9) / 0.25) : si > 12 ? 1 : 0; m.visible = k > 0; m.scale.x = Math.max(0.001, m.userData.w * k); m.position.x = m.userData.x0 + m.userData.w * k / 2; });
    // dream cloud
    dream.visible = si === 0 && t > wPalace0 - 0.6; if (dream.visible) { const k = popK(t, wPalace0 - 0.6, 0.45); dream.scale.setScalar(Math.max(0.001, k)); dream.position.set(pmX0(t) + 0.2, 3.9, 21); dream.rotation.y = Math.PI / 2 + Math.sin(t * 2) * 0.12; dream.userData.mini.rotation.y = Math.sin(t * 3) * 0.3; }
    // S1-2 cut blocks & box palace
    const inS12 = si === 1 || si === 2;
    cart.visible = inS12; cartLoad.visible = inS12 && t < wBlocks + 1.6; cart.userData.trot(t, false);
    blockM.visible = inS12;
    if (inS12) {
      const collapse = prog(t, wLittle + 0.15, 0.7, ease.in);
      blocks.forEach((b, i) => { const a = wBlocks - 0.6 + i * 0.045, k = prog(t, a, 0.45, ease.out);
        const from = V3(9, 1.6, 11.5), p = from.clone().lerp(b.to, k); p.y += Math.sin(k * Math.PI) * 3.5;
        const fall = clamp(collapse * 1.6 - (b.to.y / 4.5) * 0.4 - (i % 5) * 0.05);
        p.y = lerp(p.y, -1.2, fall); p.x += fall * (b.to.x * 0.4); p.z += fall * (b.to.z * 0.4 + 1.5);
        _d.position.copy(p); _d.rotation.set(fall * 1.5, 0, fall * (i % 2 ? 1 : -1)); _d.scale.set(1.95, 1.45, 1.95).multiplyScalar(k < 0.01 || fall > 0.98 ? 0.001 : 1); _d.updateMatrix(); blockM.setMatrixAt(i, _d.matrix); });
      blockM.instanceMatrix.needsUpdate = true;
    }
    coins.forEach((c, n) => { c.visible = si === 2; if (c.visible) { const f = prog(t, wLittle + 0.1 + n * 0.08, 0.5, ease.in); c.position.set(-2.6 + 0.45 + n * 0.05, lerp(1.25, 0.03, f), 11.8 + n * 0.08); c.rotation.set(f * 4 + n, 0, f * 3); } });
    // odd stone
    odd.visible = si === 3; sparkle.forEach(s => (s.visible = false));
    // glints S4
    const gf = si === 4 ? lerp(0.0, 0.85, clamp((t - T0(4) + 0.4) / (T0(5) - T0(4)))) : 0;
    glints.forEach(g => { g.visible = si === 4; if (g.visible) { const k = clamp((gf + 0.18 - g.userData.f) / 0.05); g.scale.setScalar(Math.max(0.001, ease.back(k))); g.children[0].rotation.y = t * 3 + g.userData.f * 20; } });
    roundWalker.visible = si === 4; if (si === 4) { const p = along(ROUND, gf * 0.9 + 0.02), p2 = along(ROUND, gf * 0.9 + 0.025); roundWalker.position.set(p[0], 0, p[2]); roundWalker.rotation.y = -Math.atan2(p2[2] - p[2], p2[0] - p[0]); roundWalker.userData.walk(t, true); }
    // S5 props
    pockets.forEach(m => { m.visible = si === 5 && t < wBaskets - 0.1; if (m.visible) m.scale.set(0.18, 0.16, 0.12).multiplyScalar(0.4 + 0.9 * popK(t, wPockets - 0.1, 0.4)); });
    basket.visible = si === 5 && t >= wBaskets - 0.1 && t < wBarrow - 0.1; if (basket.visible) basket.scale.setScalar(Math.max(0.001, popK(t, wBaskets - 0.1, 0.35)));
    barrow.visible = si === 5 && t >= wBarrow - 0.15;
    trowel.visible = si === 6 && t > wNight - 0.6;
    lamp.visible = si === 6 || si === 7;
    foundM.visible = si >= 6 && si < 11;
    // pebble stack S7
    stack.forEach(({ m, r }, n) => { m.visible = si === 7; if (!m.visible) return; let y = 0, bx = 0; for (let j = 0; j < n; j++) y += stack[j].r * 1.7; y += r * 0.85;
      const wob = prog(t, wTowers7 - 0.5, 1.2) * Math.sin(t * 9) * 0.06 * n, fall = prog(t, wRoll - 0.35, 0.8, ease.in);
      const dirn = n % 2 ? 1 : -1; m.position.set(stackP.x + wob * y + fall * dirn * (0.6 + n * 0.5), lerp(y, r * 0.85, fall), stackP.z + fall * (n * 0.25 - 0.6)); m.rotation.set(0, 0, -fall * dirn * 4); });
    // sacks S10
    sackM.visible = sackBand.visible = si >= 10 && si < 11;
    if (si === 10) sacks.forEach((s, i) => { const a = T0(10) + 0.15 + (s.p.y < 0.5 ? s.o * 0.4 / sacks.length : 0) + i * (D10 - 1.1) / sacks.length, k = prog(t, a, 0.5, ease.in);
      const p = s.p.clone(); p.y += (1 - k) * 16; p.x += (1 - k) * Math.sin(i) * 2; const sq = k >= 1 ? 1 - 0.25 * Math.max(0, 1 - (t - a - 0.5) * 6) : 1;
      _d.position.copy(p); _d.rotation.set((1 - k) * 2 * Math.sin(i), s.ry, (1 - k) * Math.cos(i)); _d.scale.set(1, sq, 1).multiplyScalar(t < a ? 0.001 : 1); _d.updateMatrix(); sackM.setMatrixAt(i, _d.matrix); sackBand.setMatrixAt(i, _d.matrix); });
    sackM.instanceMatrix.needsUpdate = sackBand.instanceMatrix.needsUpdate = true;
    // tapes S15
    tapeL.visible = si === 15 && t > w26 - 0.4; if (tapeL.visible) kit.growRod(tapeL, prog(t, w26 - 0.4, 0.8, ease.out));
    tapeH.visible = si === 15 && t > w12 - 0.5; if (tapeH.visible) kit.growRod(tapeH, prog(t, w12 - 0.5, 0.8, ease.out));
    ticks.forEach(o => (o.m.visible = tapeL.visible && prog(t, w26 - 0.4, 0.8, ease.out) >= o.k));
    // villagers / officials S16-17
    villagers.forEach(v => { const n = v.userData.n; v.visible = si === 16 || si === 17; if (!v.visible) return;
      if (si === 16) { v.position.set(-9 + n * 1.45 + (n % 2) * 0.3, 0, 17.2 + (n % 3) * 0.7); v.rotation.y = Math.PI / 2 + Math.sin(n) * 0.2; v.userData.walk(t, false); v.userData.head.rotation.y = Math.sin(t * 7 + n) * 0.5; v.userData.body.rotation.y = 0; v.userData.head.position.x = Math.sin(t * 7 + n) * 0.03; }
      else { const k = clamp((t - (w1969 + 0.4) - n * 0.12) / 2.8); const x0 = -9 + n * 1.45, p0 = V3(x0, 0, 17.2 + (n % 3) * 0.7);
        const jump = t > w1969 && t < w1969 + 0.9 ? Math.abs(Math.sin((t - w1969) * 9 + n)) * 0.35 : 0;
        const p = k < 0.4 ? p0.clone().lerp(V3((n % 3 - 1) * 0.6, 0, 16.0), k / 0.4) : V3((n % 3 - 1) * 0.6, 0, 16.0).lerp(V3(x0 * 0.9, 0, 9 - (n % 3)), (k - 0.4) / 0.6);
        v.position.set(p.x, jump, p.z); v.rotation.y = k > 0 && k < 1 ? Math.PI / 2 : Math.PI / 2; v.userData.walk(t + n, k > 0 && k < 1); v.userData.head.rotation.y = 0; } });
    officials.forEach((o, n) => { o.visible = si === 16 || (si === 17 && t < w1969 + 0.6); o.rotation.y = Math.PI / 2 - 0.3; o.userData.walk(t, false); o.userData.arms[0].rotation.x = si === 16 && t > wHideous - 0.4 ? -0.6 - 0.3 * Math.sin(t * 6) : 0; o.userData.head.rotation.y = Math.sin(t * 2 + n) * 0.2; });
    seal.visible = si === 17 && t > w1969 - 0.6; if (seal.visible) { const k = prog(t, w1969 - 0.6, 0.6, ease.in); seal.position.set(0, lerp(16, 0.2, k), 10.8); seal.rotation.set(0, (1 - k) * 4, 0); const sq = Math.max(0, 1 - (t - w1969) * 4); seal.scale.set(1 + 0.12 * sq * (t > w1969 ? 1 : 0), 1, 1 + 0.12 * sq * (t > w1969 ? 1 : 0)); }
    dust.forEach((d, n) => { d.visible = si === 17 && t > w1969 && t < w1969 + 1.4; if (d.visible) { const k = (t - w1969) / 1.4, a = n / 16 * 6.283; d.position.set(Math.cos(a) * (2.2 + k * 3), 0.3 + k * 0.6, 10.8 + Math.sin(a) * (2.2 + k * 3)); d.scale.setScalar(0.4 + k * 0.6); d.material.opacity = 0.8 * (1 - k); } });
    // visitors in the garden for the reveal and outro
    visitors.forEach(v => { const n = v.userData.n; v.visible = si >= 18; if (!v.visible) return; const a = n / 10 * 6.283 + t * 0.12 * (n % 2 ? 1 : -1); v.position.set(-2 + Math.cos(a) * (9 + (n % 3) * 2), 0, 9.5 + Math.sin(a) * 2.2); v.rotation.y = -(a + Math.PI / 2) * (n % 2 ? 1 : -1); v.userData.walk(t + n, true, 7); });

    // ---------- the postman ----------
    pman.visible = si <= 3 || si === 5 || si === 6 || si === 8 || si === 9;
    pman.userData.body.rotation.set(0, 0, 0); pman.userData.arms.forEach(a => a.rotation.set(0, 0, 0));
    if (si === 0) { pmAt(pmX0(t), 21, 0); pman.userData.walk(t, true); }
    else if (si === 1 || si === 2) { pmAt(-2.6, 11.8, -0.4); pman.userData.walk(t, false); pman.userData.head.rotation.y = 0;
      if (si === 2) { pman.userData.arms[1].rotation.z = 1.3 * prog(t, T0(2) + 0.6, 0.4); pman.userData.arms[1].rotation.x = 0; pman.userData.body.rotation.z = 0; } }
    else if (si === 3) {
      const tt = Math.min(t, tripT); pmAt(pmX3(tt) + (t > tripT ? 0.45 * prog(t, tripT, 0.4, ease.out) : 0), 21.1, 0); pman.userData.walk(t, t < tripT);
      const pitch = t < tripT ? 0 : Math.sin(clamp((t - tripT) / 0.6) * Math.PI) * -0.75;
      const bend = prog(t, tripT + 0.7, 0.4) * (1 - prog(t, tripT + 1.3, 0.4));
      pman.userData.body.rotation.z = pitch - bend * 0.9;
      const lift = prog(t, tripT + 1.4, 0.5, ease.out); pman.userData.arms[0].rotation.z = t > tripT ? 0.9 + lift * 1.9 : pman.userData.arms[0].rotation.z; pman.userData.arms[0].rotation.x = -lift * 0.4;
      odd.updateMatrixWorld(); if (t < tripT + 1.0) { odd.position.set(STONE3 + (t > tripT ? prog(t, tripT, 0.3) * 0.25 : 0), 0, 21.15); odd.rotation.set(0, 0, 0); }
      else { pman.updateMatrixWorld(); const hand = V3(0, -0.6, 0); pman.userData.arms[0].localToWorld(hand); odd.position.copy(hand).add(V3(0, -0.15, 0)); odd.rotation.y = t * 2; }
      if (t > tripT + 1.6) sparkle.forEach((s, n) => { s.visible = true; const a = n / 10 * 6.283 + t * 2.5; s.position.copy(odd.position).add(V3(Math.cos(a) * 0.55, 0.25 + Math.sin(t * 4 + n) * 0.2, Math.sin(a) * 0.55)); s.rotation.y = t * 5; });
    }
    else if (si === 5) { pmAt(pmX5(t), 20.6, 0); pman.userData.walk(t, true);
      if (basket.visible) pman.userData.arms[0].rotation.z = -0.25;
      if (barrow.visible) { pman.userData.arms.forEach(a => (a.rotation.z = 0.55)); barrow.position.set(pman.position.x + 1.25, 0, 20.6); barrow.rotation.z = 0.06; barrow.userData.wheel.rotation.y = 0; barrow.position.y = Math.abs(Math.sin(t * 9)) * 0.03; } }
    else if (si === 6) { const k = prog(t, T0(6), wNight - 0.8 - T0(6), ease.inOut); pmAt(lerp(0.5, -3.5, k), lerp(14.0, 7.2, k), k < 1 ? 2.1 : Math.PI / 2);
      pman.userData.walk(t, k > 0 && k < 1); if (k >= 1) { pman.userData.body.rotation.z = -0.5 - Math.sin(t * 5) * 0.12; pman.userData.arms[1].rotation.z = 0.9 + Math.sin(t * 5) * 0.4; } }
    else if (si === 8 || si === 9) { pmAt(-4.8, 5.8, Math.PI - 0.6); pman.userData.walk(t, false); pman.userData.arms[1].rotation.z = 0.8 + Math.sin(t * 6) * 0.5; pman.userData.body.rotation.z = -0.15; }

    // ---------- Gus ----------
    gusRig.visible = false; dizzy.forEach(d => (d.visible = false));
    gagPeb.forEach(p => (p.visible = si === 13));
    if (si === 13) {
      gusRig.visible = true; const t0 = T0(13) + 0.15, trips = [t0 + 0.35, t0 + 1.35, t0 + 2.35]; let x = 3.9, rz = 0, y = 0, walking = true, flapOn = false;
      // march to each pebble, somersault over it
      const step = (t1, x0, x1) => lerp(x0, x1, clamp((t - t1) / 0.6));
      if (t < trips[0]) x = step(t0 - 0.25, 3.9, 4.9);
      else { let done = 0; for (let i = 0; i < 3; i++) if (t >= trips[i]) done = i;
        const ts = trips[done], k = clamp((t - ts) / 0.55), px = [5.2, 6.6, 8.0][done];
        if (done < 2 || k < 1) { x = lerp(px - 0.35, px + 0.75, k); rz = -k * Math.PI * (done === 2 ? 1 : 2); y = Math.sin(k * Math.PI) * 0.7; walking = false; flapOn = k > 0 && k < 1; }
        if (done < 2 && k >= 1) { x = lerp(px + 0.75, [5.2, 6.6, 8.0][done + 1] - 0.35, clamp((t - ts - 0.55) / 0.42)); rz = 0; y = 0; walking = true; }
        if (done === 2 && k >= 1) { x = 8.0 + 0.75; rz = -Math.PI; y = -0.1 + Math.abs(Math.sin((t - ts) * 3)) * 0.04 * Math.max(0, 1.5 - (t - ts)); walking = false; } }
      gusAt(x, y, 11.0, 0, rz); gus.userData.flap(t, flapOn);
      if (walking) { gusRig.position.y += Math.abs(Math.sin(t * 14)) * 0.05; gusRig.rotation.z = Math.sin(t * 14) * 0.06; }
      if (t > trips[2] + 0.6) dizzy.forEach((d, n) => { d.visible = true; const a = n / 4 * 6.283 + t * 5; d.position.set(8.75 + Math.cos(a) * 0.45, 0.85 + Math.sin(t * 6 + n) * 0.05, 11.0 + Math.sin(a) * 0.45); d.rotation.y = t * 6; });
    }
    else if (si === 19) {
      gusRig.visible = true; const k = prog(t, T0(19) - 0.05, 0.5, ease.out);
      const aCam = lerp(-0.32, 0.32, clamp((t - T0(19)) / (END - T0(19))));
      gusAt(GF.x - (1 - k) * 2.5, GF.y + Math.sin(k * Math.PI) * 0.6, GF.z, Math.atan2(-Math.cos(aCam), Math.sin(aCam)) + 0.3 + Math.sin(t * 2.0) * 0.06);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.children.forEach(c => { if (c.userData.side) { c.rotation.x = 1.35 * c.userData.side; c.rotation.z = 0.15; } });
    }
  });
  const D10 = T0(11) - T0(10), D11 = T0(12) - T0(11);
  const GF = V3(3.6, 1.1, 15);

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bMad, curSi === 16 && t > wMind - 0.3 ? popK(t, wMind - 0.3, 0.3) : 0); bMad.position.set(-4.2, 2.3, 17.4);
    kit.popScale(bHid, curSi === 16 && t > wHideous - 0.2 ? popK(t, wHideous - 0.2, 0.3) : 0); bHid.position.set(6.8, 2.5, 18.6);
    kit.popScale(bGus, curSi === 13 && t > wIdea - 0.3 ? popK(t, wIdea - 0.3, 0.3) : 0); bGus.position.set(8.6, 1.25, 11.0);
    kit.popScale(bNext, curSi === 19 && t > T0(19) + 0.5 ? popK(t, T0(19) + 0.5, 0.3) : 0);
    if (curSi === 19) {
      bNext.position.copy(gusRig.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.05);
      if (DEBUG_GUS) {
        gus.updateMatrixWorld(true);
        const bc = new THREE.Vector3(0, 0.75, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.47, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const xs = []; gus.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).project(cam); xs.push(v.x * cam.aspect); } });
        // project() here uses the logical (horizontal) fov with the real aspect: convert y to the real frame
        const A = cam.aspect, fy = y => y * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / A);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y * A) / 2 * 100).toFixed(1)}% headY=${((1 - hd.y * A) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y * A) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // S0 hook: fast low run down the lane toward the postman, fence posts and poplars whipping past
  dir.follow(0, (t, u) => { const k = ease.cruise(clamp(t / T0(1))); const px = pmX0(t); const cx = lerp(26, px + 5.4, k);
    const sway = Math.sin(t * 3.1) * 1.9 * (1 - k * 0.8), bob = Math.sin(t * 5.1) * 0.25 * (1 - k);
    return { pos: [cx, lerp(1.0, 2.0, k) + bob, 21.4 + sway], look: [px, lerp(1.4, 2.9, k), 21 + sway * 2.5 * (1 - k)] }; });
  // S1-S2: blocks fly off the cart into a plain box palace, then it all falls apart
  dir.follow(T0(1), (t, u) => { const a = lerp(0.35, -0.25, u), R = lerp(24, 14, ease.inOut(u)); return { pos: [Math.sin(a) * R + 1, lerp(9, 4.5, u), Math.cos(a) * R + 4], look: [lerp(1, -1.5, u), lerp(2.5, 1.6, u), lerp(1, 7, u)] }; });
  // S3: low tracking beside the feet, rising to the stone held up
  dir.follow(T0(3), (t, u) => { const px = pmX3(Math.min(t, tripT)); const k = prog(t, tripT + 1.2, 1.2); return { pos: [px + lerp(2.8, 2.6, u), lerp(0.45, 1.4, k), lerp(23.0, 23.3, u)], look: [px + 0.2, lerp(0.5, 1.9, k), 21] }; });
  // S4: high over the round, gliding along it
  dir.follow(T0(4), (t, u) => { const p = along(ROUND, lerp(0.0, 0.62, u)), q = along(ROUND, lerp(0.14, 0.78, u)); return { pos: [p[0] + 26, lerp(46, 38, u), p[2] + 34], look: [q[0], 0, q[2]] }; });
  // S5: alongside the postman as his loads grow
  dir.follow(T0(5), (t, u) => { const px = pmX5(t); return { pos: [px + lerp(4.2, 1.5, u), lerp(1.4, 1.8, u), lerp(23.2, 23.4, u)], look: [px + 0.5, 0.9, 20.6] }; });
  // S6: the garden from day into night, circling the lamp
  dir.follow(T0(6), (t, u) => { const a = lerp(0.9, -0.2, u), R = lerp(10, 7, u); return { pos: [-2.5 + Math.sin(a) * R, lerp(4.5, 2.6, u), 8.5 + Math.cos(a) * R], look: [-2.5, 1.4, 7.5] }; });
  // S7: close on the wobbling pebble stack
  dir.follow(T0(7), (t, u) => { const a = lerp(-0.6, 0.5, u); return { pos: [stackP.x + Math.sin(a) * 3.0, lerp(1.2, 0.8, u), stackP.z + Math.cos(a) * 3.0], look: [stackP.x, 0.8, stackP.z] }; });
  // S8-S9: orbit the skeleton as rods, wire, coat and stones go on
  dir.follow(T0(8), (t, u) => { const a = lerp(0.2, 1.9, u), R = lerp(10, 12.5, u); return { pos: [-9.5 + Math.sin(a) * R, lerp(2.5, 7.5, ease.inOut(u)), 6.2 + Math.cos(a) * R], look: [-9.5, lerp(3.0, 5.2, u), 6.2] }; });
  // S10: sacks raining onto the pile
  dir.follow(T0(10), (t, u) => { const a = lerp(-0.5, 0.4, u); return { pos: [SK.x + Math.sin(a) * 6.5, lerp(3.4, 4.4, u), SK.z + Math.cos(a) * 6.5], look: [SK.x, lerp(1.2, 0.8, u), SK.z] }; });
  // S11: rising orbit as the palace sprouts
  dir.follow(T0(11), (t, u) => { const a = lerp(-0.9, 0.5, u), R = lerp(26, 33, u); return { pos: [Math.sin(a) * R, lerp(4, 16, ease.inOut(u)), Math.cos(a) * R + 3], look: [0, lerp(4, 6, u), 0] }; });
  // S12: slide along the carved wall
  dir.follow(T0(12), (t, u) => ({ pos: [lerp(-8.4, -3.6, u), lerp(3.6, 4.4, u), 10.8], look: [lerp(-6.0, -4.6, u), 3.7, 5] }));
  // S13: Gus gag, low side tracking
  dir.follow(T0(13), (t, u) => { const x = lerp(5.0, 8.0, ease.inOut(u)); return { pos: [x - 0.8, 1.1, 14.6], look: [x + 0.2, 0.75, 11.0] }; });
  // S14-S15: the palace through the years, then the tapes
  dir.follow(T0(14), (t, u) => { if (t < T0(15)) { const v = clamp((t - T0(14)) / (T0(15) - T0(14))); const a = lerp(0.9, 0.2, v), R = 40; return { pos: [Math.sin(a) * R, lerp(14, 10, v), Math.cos(a) * R], look: [0, 5, 0] }; }
    const v = clamp((t - T0(15)) / (T0(16) - T0(15))); const a = lerp(0.2, -0.3, ease.inOut(v)), R = lerp(38, 31, v); return { pos: [Math.sin(a) * R, lerp(9, 5, v), Math.cos(a) * R + 2], look: [lerp(-1, 2, v), lerp(5, 6, v), 1] }; });
  // S16: the doubters at the garden wall
  dir.follow(T0(16), (t, u) => ({ pos: [lerp(-6, 3, u), lerp(2.0, 2.4, u), 11.0], look: [lerp(-3, 4.5, u), 1.7, 18] }));
  // S17: the seal lands, the crowd pours in
  dir.follow(T0(17), (t, u) => { const a = lerp(0.5, -0.3, u), R = lerp(20, 26, u); return { pos: [Math.sin(a) * R, lerp(9, 12, u), 10.8 + Math.cos(a) * R], look: [0, lerp(1, 3, u), lerp(10, 6, u)] }; });
  // S18: golden-hour hero orbit
  dir.follow(T0(18), (t, u) => { const a = lerp(-0.75, 0.15, u), R = lerp(36, 30, u); return { pos: [Math.sin(a) * R, lerp(12, 6, u), Math.cos(a) * R], look: [0, 5.5, 0] }; });
  // S19: Gus on the garden wall, camera gliding alongside at constant distance (no push)
  const gc = V3(GF.x, GF.y + 0.6 * GS, GF.z);
  dir.follow(T0(19), (t, u) => { const a = lerp(-0.32, 0.32, u), d = 5.2;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.4, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.6) }; });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  if (DEBUG_CLEAR) {
    const blockers = [...palaceMeshes, wallMesh];
    dir.shots.forEach((s, i) => { for (const u of [0.05, 0.5, 0.95]) { const t = s.t0 + u * ((dir.shots[i + 1] ? dir.shots[i + 1].t0 : END) - s.t0); updaters.forEach(f => f(t)); const { pos, look } = s.fn(t, u); if (!kit.isClear(blockers, pos, look, 2)) console.error(`[clear] shot ${i} blocked at u=${u}`); } });
  }

  const punches = [wPalace0, wBlocks, wFortune, w1879, tripT, wFree, wBarrow, wNight, wRoll, wIron, wLime, w4000, wRules, wSayings, wThree, w33, w93, w26, w12, wHideous, w1969, T0(18) + 0.5];
  dir.punch(punches.map(t => ({ t, amount: 5 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: tripT, type: 'thud' }, { t: wLittle + 0.6, type: 'thud' }, { t: wRoll, type: 'thud' }, { t: w1969, type: 'thud' }, { t: w1969 + 0.05, type: 'ding' }, { t: T0(18) + 0.5, type: 'ding' }, { t: T0(19) + 0.5, type: 'pop' }, { t: wIdea - 0.3, type: 'pop' });
  [0.35, 1.35, 2.35].forEach(d => sfx.push({ t: T0(13) + 0.15 + d + 0.1, type: 'thud' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(10) + 0.65 + k * 0.45, type: 'thud' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Shibam (Wadi Hadhramaut, Yemen) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { fm, mergeGeos, vcMat, boxG, towerGeo, palmGeos, particles, animal, hud, bandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, a = 0) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], post = [], sfx = [];
  const on = f => updaters.push(f);
  scene.add(camera);                                   // HUD labels ride on the camera

  // ---------------- palette ----------------
  const SAND = 0xdcbf92, MUDS = [0xa87a4f, 0x9c6f46, 0xb08356], LIME = [0xf3eee4, 0xe8e1d2];
  const mudA = fm(kit, 0xa87a4f), mudB = fm(kit, 0x996c44), limeA = fm(kit, 0xf4efe6), limeB = fm(kit, 0xe7e0d0);
  const crackM = fm(kit, 0x3a2618), wetM = fm(kit, 0x6e4a2e), freshM = fm(kit, 0x7c5434), timber = fm(kit, 0x6b4a2e), stoneM = fm(kit, 0x9a948a), stoneM2 = fm(kit, 0x857f76);
  const winM = fm(kit, 0x3a2a1e), roofWhite = fm(kit, 0xfbfaf6);
  const floodM = kit.mat(0x6a8a86, { unique: true, roughness: 0.2, metalness: 0.2 });

  // ---------------- key dimensions ----------------
  const PH = 5;                       // height of the raised spur (city plinth)
  const SH = 3.6, NS = 8, HT = SH * NS;   // hero tower: 8 storeys = 28.8 m walls
  const NL = 34, LH = HT / 32;        // 32 wall courses + 2 parapet courses (to ~30.6 m)
  const HX = 0, HZ = 26;              // hero tower position inside the city
  const CELL = 11.5;

  // ---------------- ground, valley, cliffs, palms ----------------
  kit.plane(scene, [3000, 3000], SAND, [0, 0, 0]);
  const bed = kit.plane(scene, [3000, 34], 0xc9ab80, [0, 0.03, 90]);                        // dry riverbed (wadi)
  const rP = rng(9);
  {
    const L = [];
    for (let n = 0; n < 260; n++) L.push({ g: boxG(0.4 + rP() * 0.9, 0.25 + rP() * 0.3, 0.4 + rP() * 0.8, -300 + rP() * 600, 0.1, 74 + rP() * 32, rP() * 3), c: [0xb7a58a, 0x9d8f7a, 0xcbb89a][n % 3] });
    const m = new THREE.Mesh(mergeGeos(L), vcMat()); m.receiveShadow = true; scene.add(m);
    // escarpment cliffs of the wadi (flat-topped, strata bands)
    const C = [];
    for (const zc of [-430, 520]) for (let x = -1100; x < 1100; x += 150 + rP() * 60) {
      const h = 80 + rP() * 40, w = 220 + rP() * 80, d = 160, z = zc + (rP() - 0.5) * 60;
      const g = new THREE.CylinderGeometry(w * 0.42, w * 0.62, h, 7, 1); g.scale(1, 1, 0.6); g.rotateY(rP() * 3); g.translate(x, h / 2, z);
      C.push({ g, c: [0xc8a27a, 0xcfab84, 0xbf9870][Math.floor(rP() * 3)] });
    }
    const cm = new THREE.Mesh(mergeGeos(C), vcMat()); cm.receiveShadow = true; scene.add(cm);
    // palm groves on the valley floor
    const PL = [];
    for (let n = 0; n < 150; n++) { const x = -260 + rP() * 520, z = 112 + rP() * 90; PL.push(...palmGeos(x, z, 1, rP)); }
    for (let n = 0; n < 50; n++) { const x = rP() < 0.5 ? -150 - rP() * 120 : 80 + rP() * 150, z = -40 + rP() * 70; PL.push(...palmGeos(x, z, 1, rP)); }
    for (const [x, z] of [[-40, 104], [-28, 108], [-12, 106], [-55, 100], [-70, 108]]) PL.push(...palmGeos(x, z, 1.1, rP));   // near the flood camera
    const pm = new THREE.Mesh(mergeGeos(PL), vcMat()); pm.castShadow = true; pm.receiveShadow = true; scene.add(pm);
  }

  // ---------------- the brick yard (hook) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  kit.plane(yard, [80, 34], 0xd3b283, [-78, 0.02, 60]);
  {
    const geo = new THREE.BoxGeometry(0.42, 0.16, 0.26), r = rng(31), xs = [];
    for (let z = 47; z < 74; z += 1.1) for (let x = -116; x < -42; x += 0.62) if (r() > 0.08) xs.push([x + (r() - 0.5) * 0.08, z + (r() - 0.5) * 0.1, r()]);
    const im = new THREE.InstancedMesh(geo, fm(kit, 0xa2754a), xs.length), o = new THREE.Object3D(), c = new THREE.Color();
    xs.forEach(([x, z, q], i) => { o.position.set(x, 0.08, z); o.rotation.y = (q - 0.5) * 0.15; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(MUDS[Math.floor(q * 3)])); });
    im.castShadow = im.receiveShadow = true; yard.add(im);
    // stacks of dried bricks + mud pit with straw
    for (let k = 0; k < 6; k++) for (let l = 0; l < 5; l++) kit.box(yard, [1.8, 0.32, 1.1], 0, [-108 + k * 12, l * 0.33, 44 + (k % 2) * 0.6], { material: k % 2 ? mudA : mudB });
    kit.box(yard, [10, 0.12, 6], 0, [-40, 0, 64], { material: wetM });
    for (let n = 0; n < 60; n++) { const s = kit.box(yard, [0.9, 0.05, 0.06], 0xe8c860, [-44.5 + r() * 9, 0.12, 61.5 + r() * 5]); s.rotation.y = r() * 3; }
  }
  const yardWorkers = []; { const r = rng(4); for (let n = 0; n < 10; n++) yardWorkers.push(kit.person(yard, [-110 + n * 7.5 + r() * 2, 0, 48 + ((n * 7) % 24) + 0.55], 1)); }
  const moulds = yardWorkers.map((p, n) => kit.box(yard, [0.5, 0.2, 0.3], 0, [p.position.x + 0.5, 0.1, p.position.z], { material: timber }));

  // ---------------- city group (rises on its spur) ----------------
  const city = new THREE.Group(); scene.add(city);
  const plinth = kit.box(city, [100, PH + 0.2, 90], 0, [0, -PH - 0.1, -4], { material: fm(kit, 0x9c8366) });
  { const r = rng(12); for (let n = 0; n < 70; n++) { const sd = n % 4, a = r(); const x = sd < 2 ? -50 + a * 100 : (sd === 2 ? -50.3 : 50.3), z = sd < 2 ? (sd ? -49.3 : 41.3) : -49 + a * 90; kit.box(city, [sd < 2 ? 2 + r() * 3 : 0.8, 0.9 + r() * 1.4, sd < 2 ? 0.8 : 2 + r() * 3], 0, [x, -PH + r() * (PH - 1.5), z], { material: r() < 0.5 ? stoneM : stoneM2 }); } }

  // stone foundation course under the hero tower
  const hero = new THREE.Group(); hero.position.set(HX, 0, HZ); city.add(hero);
  const found = new THREE.Group(); hero.add(found);
  { const r = rng(5); for (let s = 0; s < 4; s++) for (let k = -3; k <= 3; k++) { const a = s * Math.PI / 2, o = k * 1.7 + (r() - 0.5) * 0.4, hw = 6.05;
    const b = kit.box(found, [1.55, 1.0 + r() * 0.3, 0.7], 0, [Math.sin(a) * hw + Math.cos(a) * o, -1.4, Math.cos(a) * hw - Math.sin(a) * o], { material: r() < 0.5 ? stoneM : stoneM2 }); b.rotation.y = a; } }
  found.visible = false;

  // ---------------- hero tower: courses of mud brick (rebuilt each frame from taper params) ----------------
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const mk = (parent, mat) => { const m = new THREE.Mesh(unit, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const body = new THREE.Group(); hero.add(body);
  const layers = [];
  for (let i = 0; i < NL; i++) layers.push({ i, y: i * LH, F: mk(body, mudA), B: mk(body, mudA), L: mk(body, mudA), R: mk(body, mudA) });
  const floors = []; for (let s = 1; s <= NS; s++) floors.push(mk(body, s === NS ? limeA : timber));
  const wins = []; for (let s = 1; s < NS; s++) for (let f = 0; f < 4; f++) for (let w = 0; w < 2; w++) wins.push({ s, f, w, m: mk(body, winM) });
  const cracks = []; { const r = rng(8); for (let n = 0; n < 9; n++) { const m = mk(body, crackM); m.userData = { x: -4 + r() * 8, y: 0.3 + r() * 2.6, a: (r() - 0.5) * 1.6, l: 0.8 + r() * 1.6 }; cracks.push(m); } }
  const drips = []; { const r = rng(14); for (let n = 0; n < 14; n++) { const m = mk(body, wetM); m.userData = { x: -4.6 + r() * 9.2, y0: 4 + r() * 22, l: 3 + r() * 6, dl: r() * 1.2, w: 0.25 + r() * 0.35 }; drips.push(m); } }
  const patches = []; { const r = rng(15); for (let n = 0; n < 16; n++) { const m = mk(body, freshM); m.userData = { x: -4.4 + r() * 8.8, y: 0.6 + r() * 11, w: 1 + r() * 1.4, h: 0.7 + r() * 0.9, dl: n * 0.17 }; patches.push(m); } }
  const footprints = [];

  // building-site foreground for the S1–S7 orbits: scaffold poles, brick carriers, circling birds
  const site = new THREE.Group(); hero.add(site); site.visible = false;
  const poleM = fm(kit, 0x7a5532);
  { const r = rng(44); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2, R0 = 7.6 + r() * 0.8, h = 9 + r() * 9;
      const x = Math.sin(a) * R0, z = Math.cos(a) * R0; if (z > 6.5 && Math.abs(x) < 4) continue;
      kit.box(site, [0.3, h, 0.3], 0, [x, 0, z], { material: poleM });
      for (let y = 3; y < h; y += 3.2) { const l = kit.box(site, [2.6, 0.18, 0.18], 0, [x, y, z], { material: poleM }); l.rotation.y = a + Math.PI / 2; } } }
  const carriers = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); site.add(g); kit.person(g, [0, 0, 0], 1); kit.box(g, [0.9, 0.35, 0.55], 0, [0, 1.75, 0], { material: n % 2 ? mudA : mudB }); carriers.push(g); }
  const birdG = new THREE.Group(); scene.add(birdG); birdG.visible = false;
  const birds = []; { const r = rng(61); for (let n = 0; n < 14; n++) { const b = new THREE.Group(); birdG.add(b); kit.box(b, [0.7, 0.25, 0.3], 0, [0, 0, 0], { material: fm(kit, 0x3a3434), center: true });
      const wl = new THREE.Group(), wr = new THREE.Group(); b.add(wl, wr); kit.box(wl, [0.4, 0.06, 0.9], 0, [0, 0, 0.45], { material: fm(kit, 0x3a3434), center: true }); kit.box(wr, [0.4, 0.06, 0.9], 0, [0, 0, -0.45], { material: fm(kit, 0x3a3434), center: true });
      birds.push({ b, wl, wr, R: 11 + r() * 5, y: 6 + r() * 16, ph: r() * 6.28, sp: 0.9 + r() * 0.5 }); } }

  // taper model: k = 0 straight, 1 tapered
  const hwAt = (y, k) => lerp(5.3, lerp(5.6, 4.6, clamp(y / HT)), k);
  const thAt = (y, k) => lerp(0.9, lerp(1.9, 0.45, clamp(y / HT)), k);
  const faceZ = (y, k) => hwAt(y, k) + 0.03;

  // interior: goats + grain sacks on the ground floor, family upstairs
  const inside = new THREE.Group(); hero.add(inside);
  const goats = [0, 1, 2].map(n => { const g = animal(kit, inside, 'goat', n); g.position.set(-2.5 + n * 2.2, 0, 1 - n * 0.9); g.rotation.y = n * 1.3; return g; });
  for (let n = 0; n < 6; n++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.9, 7), fm(kit, 0xd9c08a)); s.position.set(2.2 + (n % 3) * 0.8, 0.45 + Math.floor(n / 3) * 0.85, -2 + (n % 2) * 0.6); s.castShadow = true; inside.add(s); }
  for (let n = 0; n < 4; n++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 7), fm(kit, 0xc9a870)); s.position.set(-2.5 + n * 1.4, SH + 0.55, -1.8); inside.add(s); }
  const family = [[5, -1.6, 1.0, 1], [5, 1.4, 0.4, 1], [6, 0.2, -0.8, 0.75], [7, -1, 0.8, 1]].map(([s, x, z, sc]) => kit.person(inside, [x, (s - 1) * SH + 0.18, z], sc));
  for (const s of [5, 6, 7]) kit.box(inside, [3.2, 0.08, 2.2], 0, [0, (s - 1) * SH + 0.18, -1.2], { material: fm(kit, [0xa8382c, 0x3f6fa8, 0xd9a23a][s % 3]) });
  inside.visible = false;

  // re-mudding crew on ropes
  const crew = [-3, 0, 3].map((x, n) => ({ p: kit.person(hero, [x, 0, 0], 1), rope: kit.rod(hero, [x, HT + 1.5, 0], [x, HT + 1.6, 0], 0.05, 0x5a4632), x, n }));
  const groundCrew = [kit.person(hero, [-6.5, 0, 7.5], 1), kit.person(hero, [6, 0, 8], 1)];
  const basket = kit.box(hero, [1, 0.6, 1], 0, [-5.5, 0, 7.8], { material: fm(kit, 0x8a6a3a) });
  [...crew.flatMap(c => [c.p, c.rope]), ...groundCrew, basket].forEach(o => (o.visible = false));

  // plasterer on the roof (Gus gag)
  const plasterer = kit.person(hero, [2.4, HT + 0.2, -2.2], 1); plasterer.visible = false;
  const trowel = kit.box(hero, [0.6, 0.06, 0.35], 0, [1.9, HT + 0.95, -1.6], { material: stoneM }); trowel.visible = false;

  // ---------------- the city of towers ----------------
  const towers = [];
  {
    const r = rng(1532), mat = vcMat();
    for (let i = -3; i <= 3; i++) for (let j = 0; j <= 5; j++) {
      if (i === 0 && j === 0) continue;
      const x = i * CELL + (r() - 0.5) * 0.8, z = HZ - j * CELL + (r() - 0.5) * 0.8;
      const brid = (j === 0 && Math.abs(i) === 1) || (j === 1 && (i === -1 || i === 1 || i === 2));
      const special = (j === 0 && Math.abs(i) <= 2) || (j === 1 && Math.abs(i) <= 2);
      let n = special ? 7 + (r() < 0.5 ? 1 : 0) : 5 + Math.floor(r() * 3.5);
      let hw0 = 4.7 + r() * 0.5;
      if (brid) { n = 6; hw0 = 4.1; }
      const m = new THREE.Mesh(towerGeo(hw0, n, 3.5, r, MUDS[Math.floor(r() * 3)], LIME[Math.floor(r() * 2)]), mat);
      m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = (r() - 0.5) * 0.04; city.add(m);
      towers.push({ m, x, z, n, hw0, H: n * 3.5, d: Math.hypot(x, z - HZ), rr: r() });
    }
  }
  const maxD = Math.max(...towers.map(t => t.d));
  const towerAt = (i, j) => towers.find(t => Math.abs(t.x - i * CELL) < 1 && Math.abs(t.z - (HZ - j * CELL)) < 1);

  // city wall with bastions
  const WX = 44, WZF = 35.5, WZB = -45, WH = 8;
  const wallParts = [];
  const wallSeg = (x0, z0, x1, z1) => {
    const L = [], len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    L.push({ g: boxG(len, WH, 2.2, cx, WH / 2, cz, a), c: 0xa57a52 });
    const n = Math.floor(len / 1.6);
    for (let k = 0; k < n; k += 2) { const u = (k + 0.5) / n - 0.5; L.push({ g: boxG(0.8, 0.9, 2.2, cx + Math.cos(-a) * u * len * 0 + (x1 - x0) * u, WH + 0.45, cz + (z1 - z0) * u, a), c: 0xb58a60 }); }
    const m = new THREE.Mesh(mergeGeos(L), vcMat()); m.castShadow = m.receiveShadow = true; city.add(m); wallParts.push(m); return m;
  };
  const bastion = (x, z) => { const m = new THREE.Mesh(mergeGeos([{ g: boxG(5, 11, 5, x, 5.5, z), c: 0x9e7350 }, { g: boxG(5.6, 0.6, 5.6, x, 11.3, z), c: 0xb58a60 }, { g: boxG(0.6, 1.0, 0.2, x, 8.5, z + 2.55), c: 0x3a2a1e }]), vcMat()); m.castShadow = m.receiveShadow = true; city.add(m); wallParts.push(m); return m; };
  const frontMid = wallSeg(-10, WZF, 10, WZF);
  wallSeg(-WX, WZF, -26, WZF); wallSeg(-20, WZF, -10, WZF); wallSeg(10, WZF, WX, WZF);
  wallSeg(-WX, WZB, WX, WZB); wallSeg(-WX, WZB, -WX, WZF); wallSeg(WX, WZB, WX, WZF);
  for (const x of [-WX, -31, -14, 14, 29, WX]) { bastion(x, WZF); bastion(x, WZB); }
  for (let z = WZB + 16; z < WZF - 4; z += 16) { bastion(-WX, z); bastion(WX, z); }
  // gate (between -26 and -20)
  const gate = new THREE.Mesh(mergeGeos([{ g: boxG(1.5, 10, 3, -26.5, 5, WZF), c: 0x9e7350 }, { g: boxG(1.5, 10, 3, -19.5, 5, WZF), c: 0x9e7350 }, { g: boxG(8.5, 2.5, 3, -23, 8.75, WZF), c: 0xa57a52 }, { g: boxG(4.6, 7.4, 0.3, -23, 3.7, WZF - 0.6), c: 0x5a3a22 }]), vcMat());
  gate.castShadow = true; city.add(gate); wallParts.push(gate);

  // rooftop bridges (plank + rails), pivoting from tower A toward B
  const bridges = [];
  const mkBridge = (A, B, y) => {
    const g = new THREE.Group(); city.add(g);
    const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz);
    g.position.set(A.x, y, A.z); g.rotation.y = Math.atan2(-dz, dx);
    const inner = new THREE.Group(); g.add(inner);
    kit.box(inner, [1, 0.4, 1.6], 0, [0.5, -0.2, 0], { material: fm(kit, 0xc07a3a) });
    kit.box(inner, [1, 0.14, 0.14], 0, [0.5, 1.0, 0.75], { material: fm(kit, 0x7a4a22) }); kit.box(inner, [1, 0.14, 0.14], 0, [0.5, 1.0, -0.75], { material: fm(kit, 0x7a4a22) });
    const walker = kit.person(g, [0, 0.22, 0], 0.9);
    bridges.push({ g, inner, len, walker, y }); g.visible = false; return g;
  };
  const tE = towerAt(1, 0), tW = towerAt(-1, 0), tW1 = towerAt(-1, 1), tE1 = towerAt(1, 1), tE2 = towerAt(2, 1);
  mkBridge({ x: HX, z: HZ }, tE, 18.6);
  mkBridge(tW, tW1, 17.8);
  mkBridge(tE1, tE2, 18.2);

  // people + pickups outside the walls
  const road = kit.plane(scene, [3000, 7], 0xc2a57c, [0, 0.04, 60]);
  const cars = [0, 1, 2, 3].map(n => ({ c: kit.car(scene, [0, 0, 0], [0xffffff, 0x4f8fd6, 0xe86a5c, 0xf2c14e][n]), v: n % 2 ? -9 : 8, x0: n * 140, z: n % 2 ? 58.2 : 61.8 }));
  const walkers = []; { const r = rng(21); for (let n = 0; n < 26; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 0.95 + r() * 0.1), x0: -120 + r() * 240, z: 40 + r() * 14, v: (r() < 0.5 ? -1 : 1) * (1 + r() * 0.8) }); }
  const donkeys = [0, 1, 2].map(n => ({ a: animal(kit, scene, 'goat', n), x0: -60 + n * 40 }));
  donkeys.forEach(d => d.a.scale.setScalar(2.2));

  // raiders on camels across the wadi
  const raiders = []; for (let n = 0; n < 10; n++) raiders.push({ a: animal(kit, scene, 'camel', n), dx: (n % 5) * 5.5 + (n > 4 ? 2.5 : 0), dz: (n > 4 ? 4 : 0) + (n % 2) * 1.5 });
  const dustTrail = particles(kit, scene, s => rng(s), 400, 0xd9bf94, { gravity: 1.2 });
  for (let k = 0; k < 6; k++) dustTrail.userData.add({ t0: T0(12) - 0.4 + k * 0.25, p: [70 - k * 5, 0.4, 168], dir: [0.4, 0.6, 0], speed: 4, n: 30, life: 1.2, size: 0.8, grow: true, spread: 1.2 });

  // ---------------- water: wadi flood + great flood ----------------
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1, 1, 1), floodM); flood.rotation.x = -Math.PI / 2; flood.receiveShadow = true; scene.add(flood); flood.visible = false;
  const big = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), floodM); big.rotation.x = -Math.PI / 2; scene.add(big); big.visible = false;
  // foam blobs racing downstream
  const foamGeo = new THREE.IcosahedronGeometry(0.5, 0), foamN = 500;
  const foam = new THREE.InstancedMesh(foamGeo, fm(kit, 0xe6d6b8), foamN); foam.frustumCulled = false; scene.add(foam);
  const fR = rng(77), foamP = []; for (let n = 0; n < foamN; n++) foamP.push({ x: fR() * 400, z: fR(), s: 0.4 + fR() * 1.1, v: 14 + fR() * 10 });
  const fo = new THREE.Object3D();
  const setFoam = (t, y, z0, z1, k) => {
    foam.visible = k > 0.01; if (!foam.visible) return;
    foamP.forEach((q, n) => { const x = -200 + ((q.x + t * q.v) % 400); fo.position.set(x, y + 0.1 + Math.sin(t * 4 + n) * 0.1, lerp(z0, z1, q.z)); fo.scale.set(q.s * 3.2 * k, q.s * 0.4 * k, q.s * 1.5 * k); fo.rotation.y = n; fo.updateMatrix(); foam.setMatrixAt(n, fo.matrix); });
    foam.count = foamN; foam.instanceMatrix.needsUpdate = true;
  };

  // rain
  const rainN = 700, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), kit.mat(0xdfe9f2, { unique: true, transparent: true, opacity: 0.75 }), rainN);
  rain.frustumCulled = false; scene.add(rain); rain.visible = false;
  const rR = rng(3), rainP = []; for (let n = 0; n < rainN; n++) rainP.push([-18 + rR() * 36, rR() * 46, 12 + rR() * 40, 0.8 + rR() * 0.4]);
  const ro = new THREE.Object3D();

  // dust + debris bursts
  const dust = particles(kit, scene, s => rng(s + 100), 900, 0xc9a77c, { gravity: -2 });
  const bits = particles(kit, scene, s => rng(s + 300), 300, 0x8a6040, { gravity: -9.8, geo: new THREE.BoxGeometry(0.35, 0.2, 0.25) });
  for (let k = 0; k < 4; k++) dust.userData.add({ t0: T0(3) + 1.2 + k * 0.6, p: [HX + (k - 1.5) * 2.5, 0.3, HZ + 5.8], dir: [0, 0.5, 1], speed: 3, n: 40, life: 1.4, size: 0.45, grow: true, spread: 1.4, floor: 0 });
  for (let k = 0; k < 4; k++) bits.userData.add({ t0: T0(3) + 1.0 + k * 0.6, p: [HX + (k - 1.5) * 2.5, 1.2, HZ + 5.8], dir: [0, 0.5, 1], speed: 3, n: 20, life: 1.2, spread: 1.6, floor: 0 });
  // collapse dust in 1532 flood
  towers.forEach((tw, n) => { if (n % 3 === 0) dust.userData.add({ t0: T0(17) + 1.2 + tw.rr * 0.8, p: [tw.x, PH + 6, tw.z], dir: [0, 1, 0], speed: 4, n: 18, life: 1.6, size: 2.2, grow: true, spread: 1.6 }); });

  // Gus
  const gus = kit.pigeon(scene, 1.15); gus.visible = false;
  const fpGeo = new THREE.BoxGeometry(0.42, 0.03, 0.1), fpM = fm(kit, 0x5e554a);
  const hopN = 9, hopPts = []; for (let k = 0; k < hopN; k++) hopPts.push([-3.4 + k * 0.85, (k % 2 ? 0.9 : -0.9) + 0.4]);
  hopPts.forEach(([x, z]) => { for (const s of [-1, 1]) { const g = new THREE.Group(); for (const a of [-0.5, 0, 0.5]) { const m = new THREE.Mesh(fpGeo, fpM); m.rotation.y = a; m.position.x = 0.15; g.add(m); } g.position.set(x, HT + 0.2, z + s * 0.18); hero.add(g); g.visible = false; footprints.push(g); } });
  const myRoof = kit.bubble(scene, 'My roof!', [0, 0, 0], 2.0); myRoof.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); next.visible = false;

  // height bar
  const barM = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const BX = HX - 6.6, BZ = HZ + 6.6;
  const bar = kit.rod(city, [BX, 0, BZ], [BX, HT + 1.8, BZ], 0.28, 0, { material: barM });
  const ticks = []; for (let s = 0; s <= NS; s++) ticks.push(kit.box(city, [1.6, 0.18, 0.18], 0, [BX, s * SH, BZ], { material: barM }));
  const capTick = kit.box(city, [2.4, 0.25, 0.25], 0, [BX, HT + 1.8, BZ], { material: barM });

  // ---------------- HUD labels (kept out of the 42–58 % caption band) ----------------
  const L_TOP = 0.68, L_LOW = -0.62;
  const hThick = hud(kit, camera, 'THICK BASE', L_LOW, 0.263), hThin = hud(kit, camera, 'THIN TOP', L_TOP, 0.263);
  const hStone = hud(kit, camera, 'STONE FOUNDATION', L_LOW, 0.21);
  const hLime = hud(kit, camera, 'LIME PLASTER', L_TOP, 0.263, { color: '#ffffff' });
  const hMud = hud(kit, camera, 'FRESH MUD', L_LOW, 0.263);
  const h500 = hud(kit, camera, '≈ 500 TOWERS', L_TOP, 0.28);
  const hStore = hud(kit, camera, 'GRAIN + GOATS', L_LOW, 0.228), hFam = hud(kit, camera, 'FAMILIES', L_TOP, 0.245);
  const h1532 = hud(kit, camera, 'FLOOD · 1532', L_TOP, 0.298, { color: '#ffd9a8' });
  const h30 = hud(kit, camera, '30 m +', L_TOP, 0.315, { color: '#ffb48a' }), hYears = hud(kit, camera, '≈ 500 YEARS OLD', L_LOW, 0.245);
  const hUnesco = hud(kit, camera, 'UNESCO · 1982', L_TOP, 0.28);
  const title = hud(kit, camera, 'SHIBAM', 0.72, 0.3), sub = hud(kit, camera, 'Wadi Hadhramaut · Yemen', 0.34, 0.14);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    { const sOn = t >= T0(1) && t < T0(8); site.visible = sOn; birdG.visible = t >= T0(4) && t < T0(8);
      carriers.forEach((g, n) => { const a = n / carriers.length * Math.PI * 2 - t * 0.35, R0 = 10.5 + (n % 2) * 1.2; g.position.set(Math.sin(a) * R0, Math.abs(Math.sin(t * 8 + n)) * 0.1, Math.cos(a) * R0); g.rotation.y = a; });
      if (birdG.visible) birds.forEach((q, n) => { const a = q.ph + t * q.sp; q.b.position.set(HX + Math.sin(a) * q.R, city.position.y + q.y + Math.sin(t * 2 + n) * 1.2, HZ + Math.cos(a) * q.R); q.b.rotation.y = a + Math.PI; const f = Math.sin(t * 18 + n) * 0.7; q.wl.rotation.x = f; q.wr.rotation.x = -f; }); }
    const gold = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gold);
    const raining = t >= T0(8) - 0.2 && t < T0(11);
    hemi.intensity = (1.5 - 0.5 * gold) * (raining ? 0.75 : 1); sun.intensity = raining ? 1.3 : 2.6;
    focusSun(t < T0(1) ? -60 : 0, t < T0(1) ? 60 : 20);

    // yard workers bob (moulding bricks)
    yardWorkers.forEach((p, n) => { p.rotation.z = Math.sin(t * 5 + n) * 0.25; p.position.y = -Math.abs(Math.sin(t * 5 + n)) * 0.25; moulds[n].position.y = 0.1 + Math.max(0, Math.sin(t * 5 + n + 1)) * 0.5; });

    // city spur rises (S7)
    const lift = prog(t, T0(7) + 0.3, 2.0, ease.inOut);
    city.position.y = lift * PH;
    found.visible = t >= T0(7);
    found.children.forEach(b => (b.position.y = lerp(-1.4, 0.55, prog(t, T0(7) + 0.1, 0.9, ease.out)) - (b.geometry.parameters.height / 2)));

    // ---- hero tower courses
    const vis = t >= T0(1);
    body.visible = vis;
    const tk = prog(t, T0(5) + 0.3, 1.6);
    const cr = prog(t, T0(3) + 0.6, 2.4) * (1 - prog(t, T0(4), 0.5));
    const cutFront = (t >= T0(5) + 0.25 && t < T0(6)) || inS(t, 14);
    const limeK = t >= T0(10) ? prog(t, T0(10) + 0.3, 2.2) : 0;
    const limeY = HT + 2 - limeK * (HT * 0.5 + 2);
    body.rotation.z = 0.02 * cr * Math.sin(t * 2);
    for (const Lr of layers) {
      const ti = T0(1) + 0.1 + (Lr.i / NL) * D(1) * 0.85;
      const drop = vis ? 4 * (1 - prog(t, ti, 0.3, ease.out)) : 0;
      const on_ = vis && t >= ti;
      const y = Lr.y, hw = hwAt(y, tk), th = thAt(y, tk);
      let yy = y + LH / 2 + drop;
      if (Lr.i >= 3) yy -= cr * 0.9; else yy -= cr * 0.3 * (Lr.i + 1) / 3;
      const sq = Lr.i < 3 ? 1 - 0.3 * cr : 1;
      const jit = Lr.i < 3 ? Math.sin(t * 31 + Lr.i * 2) * 0.07 * cr : 0;
      const lime = y >= limeY;
      const mat = lime ? (Lr.i % 2 ? limeB : limeA) : (Lr.i < 3 && cr > 0.3 ? wetM : (Lr.i % 2 ? mudB : mudA));
      for (const [m, kind] of [[Lr.F, 'F'], [Lr.B, 'B'], [Lr.L, 'L'], [Lr.R, 'R']]) {
        m.visible = on_ && !(kind === 'F' && cutFront);
        if (!m.visible) continue;
        m.material = mat;
        if (kind === 'F' || kind === 'B') { m.scale.set(2 * hw, LH * sq, th); m.position.set(jit, yy, (kind === 'F' ? 1 : -1) * (hw - th / 2)); }
        else { m.scale.set(th, LH * sq, 2 * hw - 2 * th); m.position.set((kind === 'R' ? 1 : -1) * (hw - th / 2) + jit, yy, 0); }
      }
    }
    floors.forEach((m, s) => { const y = (s + 1) * SH, hw = hwAt(y, tk) - thAt(y, tk) + 0.05; const ti = T0(1) + 0.1 + ((y / LH) / NL) * D(1) * 0.85; m.visible = vis && t >= ti; m.scale.set(2 * hw, 0.35, 2 * hw); m.position.set(0, y - 0.17 - cr * 0.9, 0); m.material = s === NS - 1 ? (inS(t, 16) || t >= T0(16) ? roofWhite : limeY <= HT ? limeA : mudA) : timber; });
    wins.forEach(w => {
      const yc = (w.s) * SH + SH * 0.5, hw = hwAt(yc, tk), a = w.f * Math.PI / 2, o = (w.w - 0.5) * hw * 0.9;
      const ti = T0(1) + 0.1 + ((yc / LH) / NL) * D(1) * 0.85;
      w.m.visible = vis && t >= ti + 0.2 && !(w.f === 0 && cutFront);
      const nx = Math.sin(a), nz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a), r = hw + 0.04;
      w.m.scale.set(0.8, 1.2, 0.12); w.m.rotation.y = a; w.m.position.set(nx * r + tx * o, yc - cr * 0.9, nz * r + tz * o);
    });
    cracks.forEach((m, n) => { const u = m.userData, k = clamp(cr * 1.6 - n * 0.08); m.visible = k > 0.02; if (!m.visible) return; m.scale.set(0.12, u.l * k, 0.1); m.rotation.set(0, 0, u.a); m.position.set(u.x, u.y, faceZ(u.y, tk) + 0.02); });
    // rain drips (S8-S10): mud running down, gone from the limed upper part in S10
    drips.forEach(m => { const u = m.userData, k = prog(t, T0(8) + u.dl, 1.4); m.visible = raining && k > 0.02 && !(u.y0 > limeY - 1); if (!m.visible) return; const l = u.l * k; m.scale.set(u.w, l, 0.08); m.position.set(u.x, u.y0 - l / 2, faceZ(u.y0 - l / 2, tk) + 0.02); });
    // fresh mud patches (S11): pop on, again and again
    patches.forEach(m => { const u = m.userData, cyc = 2.7, tt = t - T0(11) - u.dl; const on2 = t >= T0(11) && t < T0(13); m.visible = on2 && tt > 0; if (!m.visible) return; const ph = (tt % cyc) / cyc, k = ease.back(clamp(ph * 5)); m.scale.set(u.w * Math.max(0.01, k), u.h * Math.max(0.01, k), 0.1); m.position.set(u.x, u.y, faceZ(u.y, 1) + 0.03); });
    // crew on ropes
    const crewOn = t >= T0(11) - 0.05 && t < T0(13);
    crew.forEach(c => { c.p.visible = c.rope.visible = crewOn; if (!crewOn) return; const y = 3 + c.n * 2.6 + Math.sin(t * 2 + c.n) * 0.6, z = faceZ(y, 1) + 0.45; c.p.position.set(c.x + Math.sin(t * 6 + c.n) * 0.15, y, z); c.p.rotation.x = -0.25 + Math.sin(t * 8 + c.n) * 0.12; c.rope.position.set(c.x, y + 1.6, faceZ(HT, 1) + 0.3); c.rope.quaternion.identity(); c.rope.userData.len = HT + 1.2 - y - 1.6; kit.growRod(c.rope, 1); });
    groundCrew.forEach((p, n) => { p.visible = crewOn; p.rotation.z = Math.sin(t * 6 + n) * 0.3; }); basket.visible = crewOn;

    // interior x-ray (S14)
    inside.visible = inS(t, 14);
    goats.forEach((g, n) => { g.userData.walk(t, 4); g.rotation.y = n * 1.3 + Math.sin(t * 0.8 + n) * 0.5; });
    family.forEach((p, n) => (p.rotation.z = Math.sin(t * 3 + n) * 0.12));
    frontMid.visible = !inS(t, 14);

    // ---- city towers pop (S13) / collapse + rebuild (S17)
    towers.forEach(tw => {
      const tp = T0(13) + 0.25 + (tw.d / maxD) * 2.4 + tw.rr * 0.25;
      let s = t < tp ? 0 : ease.back(clamp((t - tp) / 0.45));
      const col = prog(t, T0(17) + 0.9 + tw.rr * 0.7, 0.5, ease.in), reb = prog(t, T0(17) + 3.6 + (tw.d / maxD) * 2.4, 0.45, ease.back);
      if (t >= T0(17)) s = 1 - 0.85 * col * (1 - reb) + 0 * reb;
      tw.m.visible = s > 0.01; tw.m.scale.set(1, Math.max(0.01, s), 1);
    });
    const heroCol = prog(t, T0(17) + 1.2, 0.55, ease.in) * (1 - prog(t, T0(17) + 3.6, 0.5, ease.back));
    body.scale.y = Math.max(0.05, 1 - 0.8 * heroCol);
    const wk = prog(t, T0(13) + 2.4, 1.2, ease.out);
    wallParts.forEach((m, n) => { m.visible = wk > 0.01 && (m !== frontMid || !inS(t, 14)); m.scale.y = Math.max(0.01, wk); });

    // bridges (S15+)
    bridges.forEach((b, n) => { const k = prog(t, T0(15) + 0.3 + n * 0.5, 0.9, ease.out); b.g.visible = k > 0.01 && t < T0(17); b.inner.scale.x = Math.max(0.01, b.len * k); const u = clamp((t - T0(15) - 1.4 - n * 0.4) / 2.6); b.walker.visible = b.g.visible && u > 0 && u < 1; b.walker.position.x = lerp(3.5, b.len - 3.5, u); b.walker.position.y = 0.11 + Math.abs(Math.sin(t * 9 + n)) * 0.08; });

    // ---- floods
    // S6-S7: wadi floods and spreads toward the tower, recedes by S9
    const fk = prog(t, T0(6) + 0.3, 2.4) * (1 - prog(t, T0(8) + 0.5, 1.5));
    flood.visible = fk > 0.01;
    if (flood.visible) { const z0 = lerp(73, 22, prog(t, T0(6) + 0.8, 3.0)), z1 = 108; flood.scale.y = z1 - z0; flood.position.set(0, lerp(-0.5, 1.4, fk), (z0 + z1) / 2); }
    const bk = prog(t, T0(17) + 0.3, 1.1) * (1 - prog(t, T0(17) + 3.0, 1.4));
    big.visible = bk > 0.01; big.position.y = lerp(-1, PH + 2.6, bk);
    if (big.visible) setFoam(t, big.position.y, -60, 140, bk); else setFoam(t, flood.position.y, flood.position.z - flood.scale.y / 2, flood.position.z + flood.scale.y / 2, flood.visible ? fk : 0);
    bed.visible = true;

    // rain
    rain.visible = raining;
    if (raining) { rainP.forEach(([x, y, z, sp], n) => { ro.position.set(HX + x, ((y - t * 26 * sp) % 46 + 46) % 46 + PH, z); ro.updateMatrix(); rain.setMatrixAt(n, ro.matrix); }); rain.instanceMatrix.needsUpdate = true; }

    // outside life
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.visible = t >= T0(12); });
    walkers.forEach((w, n) => { w.p.visible = t >= T0(13); const x = w.x0 + w.v * t; w.p.position.set(((x + 140) % 280 + 280) % 280 - 140, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z); });
    donkeys.forEach((d, n) => { d.a.visible = t >= T0(13); d.a.userData.walk(t, 6); d.a.position.set(-130 + ((d.x0 + t * 2.2) % 260), 0, 47 + n * 2); });
    raiders.forEach((r, n) => { r.a.visible = t >= T0(12) - 0.3 && t < T0(14); r.a.userData.walk(t, 11); r.a.position.set(62 - (t - T0(12)) * 13 + r.dx, 0, 166 + r.dz); r.a.rotation.y = Math.PI; });

    dust.userData.update(t); bits.userData.update(t); dustTrail.userData.update(t);

    // ---- Gus gag (S16) + finale (S21)
    const RY = PH + HT + 0.2;
    plasterer.visible = trowel.visible = inS(t, 16);
    trowel.rotation.y = Math.sin(t * 6) * 0.6;
    let gOn = false;
    if (inS(t, 16)) {
      gOn = true; const land = T0(16) + 0.9;
      if (t < land) { const k = prog(t, T0(16), 0.9, ease.out); gus.position.set(HX + lerp(-16, hopPts[0][0], k), RY + lerp(9, 0, k), HZ + lerp(10, hopPts[0][1], k)); gus.userData.flap(t, true); gus.rotation.y = -0.4; }
      else {
        const hp = 0.36, f = (t - land) / hp, k = Math.min(hopN - 1, Math.floor(f)), u = clamp(f - k);
        const a = hopPts[k], b = hopPts[Math.min(hopN - 1, k + 1)], uu = k >= hopN - 1 ? 0 : u;
        gus.position.set(HX + lerp(a[0], b[0], uu), RY + Math.sin(uu * Math.PI) * 0.6, HZ + lerp(a[1], b[1], uu));
        gus.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0] || 1); gus.userData.flap(t, false);
      }
    }
    footprints.forEach((fp, n) => { const k = Math.floor(n / 2), ta = T0(16) + 0.9 + k * 0.36; fp.visible = t >= ta && t < T0(17); });
    if (t >= T0(21) - 0.2) {
      gOn = true; const k = prog(t, T0(21) - 0.2, 1.0, ease.out);
      gus.position.set(HX + lerp(14, -3.5, k), RY + 1.8 + lerp(10, 0, k), HZ + lerp(12, 3.8, k)); gus.rotation.y = 0.7 + (k > 0.98 ? Math.sin(t * 3) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    myRoof.position.set(HX + 2.6, RY + 2.4, HZ - 2.2); show(myRoof, t, T0(16) + 2.0, T0(17));
    next.position.set(HX - 1.6, RY + 1.0, HZ + 3.8); show(next, t, T0(21) + 0.9, 1e9);

    // height bar (S18)
    const hb = prog(t, T0(18) + 0.3, 1.6, ease.out), barOn = inS(t, 18, 19);
    bar.visible = barOn; if (barOn) kit.growRod(bar, Math.max(0.001, hb));
    ticks.forEach((m, s) => (m.visible = barOn && hb * (HT + 1.8) >= s * SH));
    capTick.visible = barOn && hb > 0.99;

    // HUD
    show(hThick, t, T0(5) + 0.5, T0(5) + 2.4); show(hThin, t, T0(5) + 2.4, T0(6));
    show(hStone, t, T0(7) + 0.6, T0(8));
    show(hLime, t, T0(10) + 0.5, T0(11)); show(hMud, t, T0(11) + 0.4, T0(12));
    show(h500, t, (at(/^500/, T0(13)) ?? T0(13) + 2) - 0.1, T0(14));
    show(hStore, t, T0(14) + 0.5, T0(15)); show(hFam, t, T0(14) + 2.6, T0(15));
    show(h1532, t, (at(/1532/) ?? T0(17) + 1.5) - 0.1, T0(18));
    show(h30, t, (at(/^30/, T0(18)) ?? T0(18) + 2) - 0.1, T0(19)); show(hYears, t, (at(/^500/, T0(18)) ?? T0(18) + 4) - 0.1, T0(19));
    show(hUnesco, t, T0(19) + 0.4, T0(20));
    show(title, t, T0(20) + 0.5, 1e9); show(sub, t, T0(20) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const base = dir.apply.bind(dir);
  dir.apply = t => { const i = base(t); camera.updateMatrixWorld(); post.forEach(f => f(t)); return i; };
  post.push(() => { if (myRoof.visible) bandGuard(camera, myRoof); if (next.visible) bandGuard(camera, next, -0.2, 0.9); });
  const Y = PH, RT = PH + HT;
  dir.add({ t0: 0, from: { pos: [-118, 1.5, 63], look: [-96, 0.4, 57] }, to: { pos: [-62, 2.2, 61], look: [-36, 1, 52] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [24, 3, 54], look: [0, 3, 26] }, to: { pos: [26, 26, 50], look: [0, 20, 26] }, push: 0.1 })
    .add({ t0: T0(2), from: { pos: [13, 3.2, 41], look: [3, 2, 31.5] }, to: { pos: [-9, 1.8, 38], look: [-2.5, 1.6, 31.5] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 26], radius: 19, radius2: 15, height: 3, height2: 19, a0: 1.45, a1: -1.25, lookY: 11 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-112, 2.2, 100], look: [-62, 1.2, 86] }, to: { pos: [-12, 3.2, 60], look: [0, 6, 30] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 26], radius: 18, radius2: 15.5, height: 2.5, height2: 9, a0: 1.75, a1: -0.95, lookY: 7 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [12, Y + 1.5, 40], look: [0, Y + 6, 31] }, to: { pos: [9, Y + 31, 43], look: [0, Y + 24, 30] }, ease: ease.linear, push: 0.05, drift: 0.8 })
    .add({ t0: T0(11), from: { pos: [-17, Y + 3.5, 41], look: [-3, Y + 5.5, 31] }, to: { pos: [11, Y + 3, 39], look: [3, Y + 6, 31] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [86, 4.5, 186], look: [70, 2.2, 168] }, to: { pos: [66, 3.5, 184], look: [56, 2.2, 168] }, ease: ease.linear, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 0, -4], radius: 105, radius2: 80, height: 40, height2: 30, a0: 0.75, a1: -0.35, lookY: 14 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [5, Y + 2.5, 43], look: [0, Y + 2.5, 26] }, to: { pos: [5, Y + 22, 44], look: [0, Y + 21, 26] }, ease: ease.inOut, push: 0.05, drift: 0.12 })
    .add({ t0: T0(15), from: { pos: [12, Y + 33, 54], look: [6.4, Y + 19, 28] }, to: { pos: [5, Y + 21.5, 40], look: [6.4, Y + 19, 27] }, drift: 0.45 })
    .add({ t0: T0(16), from: { pos: [-9, RT + 9, 40], look: [0, RT + 0.3, 26] }, to: { pos: [5, RT + 5, 36], look: [0.5, RT + 0.3, 26] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(17), orbit: { center: [0, 0, -4], radius: 86, radius2: 70, height: 50, height2: 36, a0: 0.9, a1: -0.2, lookY: 4 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [16, Y + 10, 50], look: [BX, Y + 13, BZ] }, to: { pos: [-12, Y + 31, 50], look: [BX, Y + 26, BZ] }, push: 0.08, drift: 0.3 })
    .add({ t0: T0(19), orbit: { center: [0, 0, -4], radius: 125, radius2: 105, height: 95, height2: 75, a0: -0.5, a1: 0.35, lookY: 0 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-85, 45, 120], look: [0, 18, -4] }, to: { pos: [-6, RT + 4.5, 40], look: [-3, RT + 6.3, 29] }, ease: ease.inOut, push: 0, drift: 0.3 });

  const nums = [at(/^500/, T0(13)), at(/1532/), at(/^30/, T0(18)), at(/^500/, T0(18)), at(/1982/)];
  dir.punch([T0(2), T0(4), T0(9), T0(12), ...nums, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(5) + 0.5, T0(5) + 2.4, T0(7) + 0.6, T0(10) + 0.5, T0(11) + 0.4, T0(14) + 0.5, T0(14) + 2.6, T0(16) + 2.0, T0(19) + 0.4, T0(20) + 0.5, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  nums.filter(x => x != null).forEach(t => sfx.push({ t, type: 'ding' }));
  sfx.push({ t: T0(3) + 1.0, type: 'thud' }, { t: T0(17) + 1.2, type: 'thud' }, { t: T0(13) + 2.4, type: 'thud' });

  // labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: check a few close shots aren't blocked (needs full city visible)
  {
    towers.forEach(tw => (tw.m.visible = true)); wallParts.forEach(m => (m.visible = true)); city.position.y = PH; scene.updateMatrixWorld(true);
    const occ = []; [...towers.map(tw => tw.m), ...wallParts].forEach(m => occ.push(m));
    const checks = [['bridges', [9, Y + 27, 50], [6.4, Y + 19, 31]], ['gus', [-9, RT + 9, 40], [0, RT + 0.3, 26]], ['bar', [20, Y + 12, 60], [BX, Y + 14, BZ]], ['final', [-6, RT + 4.5, 40], [-3, RT + 2, 29]]];
    checks.forEach(([n, a, b]) => { if (!kit.isClear(occ, a, b, 1)) console.error('shibam: shot blocked:', n); });
    city.position.y = 0;
  }
  console.error(`shibam: ${towers.length} towers, ${layers.length} courses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

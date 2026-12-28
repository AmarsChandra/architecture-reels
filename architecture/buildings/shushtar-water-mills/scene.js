// Shushtar historical hydraulic system — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { CLIFF_H, RIVER, WEIR_X, CANAL, MILL, palm, fall, hud, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const hudPop = (s, t, a, b, nx, ny, h) => { if (t < a || t >= b) { s.visible = false; return; } hud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); };
  const R = rng(1315);
  const occluders = [], solids = [];
  const ROCK = 0xc89a68, ROCK2 = 0xb68656, ROCK3 = 0xd6ab78, SAND = 0xe2c79a;
  const H = CLIFF_H;

  // ---------------- cliff / plateau ----------------
  const solid = (w, h, d, c, x, y, z) => { const m = kit.box(scene, [w, h, d], c, [x, y, z]); occluders.push(m); solids.push(new THREE.Box3().setFromObject(m)); return m; };
  solid(720, H, 600, ROCK, -340, 0, -300);                   // west of the mill zone
  solid(600, H, 600, ROCK, 400, 0, -300);                    // east of the mill zone
  const MX = (MILL.x0 + MILL.x1) / 2, MW = MILL.x1 - MILL.x0, MD = MILL.depth;
  solid(MW, H, 600 - MD, ROCK, MX, 0, -300 - MD / 2);       // behind the mill rooms
  solid(MW, MILL.y0, MD, ROCK, MX, 0, -MD / 2);              // below the rooms
  solid(MW, H - MILL.y1, MD, ROCK, MX, MILL.y1, -MD / 2);    // above the rooms
  // pillars between the rooms
  const edges = [MILL.x0]; MILL.xs.forEach(x => edges.push(x - MILL.w / 2, x + MILL.w / 2)); edges.push(MILL.x1);
  for (let k = 0; k < edges.length; k += 2) { const a = edges[k], b = edges[k + 1]; solid(b - a, MILL.y1 - MILL.y0, MD, ROCK2, (a + b) / 2, MILL.y0, -MD / 2); }
  // strata + chunky rock detail on the face
  for (let n = 0; n < 220; n++) {
    const x = -320 + R() * 640, y = 1 + R() * (H - 3), w = 4 + R() * 16, h = 0.6 + R() * 2.2;
    if (x + w / 2 > MILL.x0 - 2 && x - w / 2 < MILL.x1 + 2 && y > MILL.y0 - 3 && y < H) continue;
    kit.box(scene, [w, h, 0.6 + R() * 1.4], [ROCK2, ROCK3, 0xa97a4e][n % 3], [x, y, 0.2]);
  }
  for (let x = -330; x < 330; x += 3 + R() * 5) {            // ragged cliff lip
    if (x > CANAL.x1 + 2 && x < CANAL.x1 + 4) continue;
    kit.box(scene, [3 + R() * 4, 0.6 + R() * 1.4, 2 + R() * 2], [ROCK3, ROCK2][Math.floor(R() * 2)], [x, H - 0.3, -1 - R() * 2]);
  }

  // ---------------- river + banks ----------------
  const waterUp = kit.water(scene, [530, 120], [WEIR_X - 265, 0, 55]);
  const waterDn = kit.water(scene, [880, 120], [WEIR_X + 440, 0, 55]);
  kit.plane(scene, [1600, 900], 0xd8c393, [0, 0.6, RIVER.z1 + 450]);       // far bank
  kit.box(scene, [1600, 1.6, 6], 0xcdb487, [0, -1, RIVER.z1 + 1]);
  const strips = [[-700, 2], [118, 700]];                                       // sand strip at the cliff foot (gap at the mills)
  strips.forEach(([a, b]) => kit.box(scene, [b - a, 1.4, 11], SAND, [(a + b) / 2, -0.8, 5.5]));
  const palms = [];
  for (let x = -330; x < 330; x += 6 + R() * 6) {
    if (x > 0 && x < 120) continue; if (Math.abs(x + 110) < 14) continue;
    palms.push(palm(kit, scene, [x, 0.6, 3.5 + R() * 6.5], 0.85 + R() * 0.35, x));
  }
  for (let n = 0; n < 70; n++) palms.push(palm(kit, scene, [-320 + R() * 640, 0.6, RIVER.z1 + 8 + R() * 30], 0.9 + R() * 0.3, n + 50));
  // reeds in the shallows (whip past the hook camera)
  const reedM = kit.mat(0x7aa24a), reedGeo = new THREE.ConeGeometry(0.25, 3.2, 5);
  const reeds = [];
  for (let n = 0; n < 90; n++) {
    const x = -200 + R() * 220, z = 14 + R() * 6;
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(reedGeo, reedM); m.position.set(x + (R() - 0.5) * 1.2, 1.1 + R() * 0.6, z + (R() - 0.5) * 1.2); m.rotation.z = (R() - 0.5) * 0.4; m.castShadow = true; scene.add(m); reeds.push(m); }
  }
  // far bank: road, cars, houses
  kit.box(scene, [1600, 0.2, 8], 0x8b8579, [0, 0.6, RIVER.z1 + 48]);
  const cars = [];
  for (let n = 0; n < 12; n++) cars.push({ c: kit.car(scene, [0, 0.7, 0], style.PALETTE.cars[n % 7]), x0: n * 65, v: n % 2 ? 11 : -9, z: RIVER.z1 + 46 + (n % 2) * 4 });
  for (let n = 0; n < 60; n++) { const w = 6 + R() * 8; kit.box(scene, [w, 4 + R() * 6, 6 + R() * 6], [0xe7d4b0, 0xd9bf94, 0xc9a77c][n % 3], [-340 + R() * 680, 0.6, RIVER.z1 + 62 + R() * 120]); }
  // boats
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6, 1.0, 2.2], [0x8a5a3a, 0xd9d0bd, 0x5f7d8c][n % 3], [0, -0.4, 0]);
    kit.person(g, [-1.5, 0.5, 0], 1); kit.box(g, [0.15, 5, 0.15], 0x6b5030, [0.6, 0.5, 0]);
    const sail = kit.box(g, [0.1, 3.6, 2.6], 0xf4efe3, [0.6, 1.6, 0]); sail.rotation.y = Math.PI / 2;
    boats.push({ g, z: 30 + n * 11, v: 3 + (n % 3), x0: n * 60 });
  }

  // ---------------- town on the plateau ----------------
  const town = new THREE.Group(); scene.add(town);
  const TOWN_C = [0xe5cfa5, 0xd6b98b, 0xcaa77b, 0xeadbbd, 0xbf9a6c];
  for (let gx = -120; gx < 260; gx += 11) for (let gz = -32; gz > -230; gz -= 11) {
    if (R() < 0.18) continue; if ((gx + 120) % 66 < 5 || (gz + 32) % -55 > -4) continue;   // lanes
    const w = 6 + R() * 4, d = 6 + R() * 4, h = 3.5 + R() * 6;
    const b = kit.box(town, [w, h, d], TOWN_C[Math.floor(R() * 5)], [gx + R() * 2, H, gz - R() * 2]);
    occluders.push(b);
    if (R() < 0.25) kit.box(town, [w + 0.4, 0.5, d + 0.4], 0xa67c52, [b.position.x, H + h, b.position.z]);
    if (R() < 0.12) { const dm = new THREE.Mesh(new THREE.SphereGeometry(2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8fb3b0)); dm.position.set(b.position.x, H + h, b.position.z); dm.castShadow = true; town.add(dm); }
  }
  const townsfolk = kit.crowd(scene, 40, [-110, -28, 250, -26], H, 21);
  townsfolk.forEach(p => (p.userData.x0 = p.position.x));

  // ---------------- fields + the lone garden ----------------
  const fieldM = kit.mat(0xc6a46a, { unique: true });
  const field = new THREE.Mesh(new THREE.PlaneGeometry(240, 190), fieldM); field.rotation.x = -Math.PI / 2; field.position.set(-260, H + 0.05, -125); field.receiveShadow = true; scene.add(field);
  const furrowM = kit.mat(0xa98652, { unique: true });
  for (let z = -34; z > -218; z -= 6) { const m = kit.box(scene, [236, 0.25, 0.9], 0, [-260, H, z], { material: furrowM }); m.castShadow = false; }
  const farmers = kit.crowd(scene, 14, [-300, -40, -160, -80], H, 33);
  const garden = new THREE.Group(); scene.add(garden);
  kit.box(garden, [16, 0.3, 6], 0x86c26a, [-110, H, -4]);
  for (let k = 0; k < 4; k++) kit.tree(garden, [-116 + k * 4, H + 0.3, -4], 0.8);
  const thirsty = kit.bubble(scene, 'Water?', [-131, H + 3.2, -40], 4.2);
  farmers.push(...kit.crowd(scene, 5, [-140, -44, -124, -36], H, 34));
  const ditches = [];
  for (let k = 0; k < 7; k++) { const m = kit.box(scene, [1.2, 0.3, 160], 0x6fb3d2, [-360 + k * 34, H + 0.05, -110], { unique: true }); m.visible = false; ditches.push(m); }

  // ---------------- the naive bucket wheel ----------------
  const NX = -110, NY = 15, NZ = 9, NR = 13.5;
  const noria = new THREE.Group(); noria.position.set(NX, NY, NZ); scene.add(noria);
  const wheel = new THREE.Group(); noria.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(NR, 0.45, 6, 32), kit.mat(0x7a5634)); rim.castShadow = true; wheel.add(rim);
  const rim2 = rim.clone(); rim2.position.z = 2.4; wheel.add(rim2);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; for (const z of [0, 2.4]) kit.rod(wheel, [0, 0, z], [Math.cos(a) * NR, Math.sin(a) * NR, z], 0.22, 0x8a6440); }
  const buckets = [];
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; const b = kit.box(wheel, [1.4, 1.1, 2.4], 0x5e4128, [Math.cos(a) * NR, Math.sin(a) * NR, 1.2], { center: true }); buckets.push(b); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 4, 10), kit.mat(0x5e4128)); hub.rotation.x = Math.PI / 2; hub.position.z = 1.2; noria.add(hub);
  kit.box(noria, [2, NY + 1.5, 1.6], 0x9b7a55, [0, -NY - 1, -1.4]); kit.box(noria, [2, NY + 1.5, 1.6], 0x9b7a55, [0, -NY - 1, 3.8]);
  const trough = kit.box(noria, [2.2, 0.6, 12], 0x7a5634, [-2, NR - 1.2, -6]);
  const noriaDrip = fall(scene, [NX - 2, NY + NR - 1.5, NZ - 2], 0.5, 1.0, 4, 0.2);

  // ---------------- Band-e Kaisar (weir + bridge) ----------------
  const weir = new THREE.Group(); weir.position.set(WEIR_X, 0, 0); scene.add(weir);
  const WSEG = 14, WLEN = 116, wparts = [];
  for (let k = 0; k < WSEG; k++) {
    const z = -2 + (k + 0.5) * WLEN / WSEG, seg = new THREE.Group(); seg.position.z = z; weir.add(seg);
    kit.box(seg, [9, 5, WLEN / WSEG + 0.05], 0xbfa27a, [0, -1, 0]);                        // weir body (crest at y 4)
    kit.box(seg, [3, 5, 2.6], 0xd0b48a, [0, 4, -WLEN / WSEG / 2 + 1.3]);                   // bridge pier
    kit.box(seg, [3.6, 1.4, 2.6], 0xc6a87e, [0, 2.8, -WLEN / WSEG / 2 + 1.3]);             // cutwater
    kit.box(seg, [3, 1.2, WLEN / WSEG - 2.4], 0xd0b48a, [0, 8.2, 1.3]);                     // arch crown
    kit.box(seg, [3, 0.8, 1.4], 0xc4a67c, [0, 7.4, -WLEN / WSEG / 2 + 3.2]);              // arch haunch
    kit.box(seg, [3, 0.8, 1.4], 0xc4a67c, [0, 7.4, WLEN / WSEG / 2 - 0.6]);
    kit.box(seg, [5, 1.0, WLEN / WSEG + 0.05], 0xdcc39a, [0, 9.4, 0]);                      // deck
    kit.box(seg, [0.4, 1.0, WLEN / WSEG], 0xc9ad84, [2.3, 10.4, 0]); kit.box(seg, [0.4, 1.0, WLEN / WSEG], 0xc9ad84, [-2.3, 10.4, 0]);
    seg.traverse(o => o.isMesh && occluders.push(o));
    wparts.push(seg);
  }
  // carts + walkers on the deck, workers hauling stone
  const deckFolk = [];
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); weir.add(g);
    if (n % 3 === 0) { kit.box(g, [1.6, 1.0, 2.6], 0x8a5a3a, [0, 0.7, 0]); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 10), kit.mat(0x4a3420)); w.rotation.z = Math.PI / 2; w.position.set(s * 0.9, 0.6, 0); g.add(w); } kit.box(g, [0.8, 1.2, 1.8], 0x6b4b33, [0, 0, 2.4]); kit.person(g, [0, 0, -2], 1); }
    else { kit.person(g, [0, 0, 0], 1); if (n % 3 === 1) kit.box(g, [0.8, 0.5, 0.8], 0xd8c4a0, [0, 1.9, 0]); }
    deckFolk.push({ g, z0: n * 9.7, v: n % 2 ? 2.2 : -1.8, x: (n % 2 ? 1 : -1) * 1.1 });
  }
  const workers = [];
  for (let n = 0; n < 8; n++) { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1); kit.box(g, [1.0, 0.6, 0.8], 0xd8c4a0, [0, 1.95, 0]); workers.push(g); }
  // spill over the crest (falls rotated so they pour toward +x)
  const spillG = new THREE.Group(); spillG.position.set(WEIR_X + 4.6, 0, 0); spillG.rotation.y = Math.PI / 2; scene.add(spillG);
  const spills = []; for (let k = 0; k < 9; k++) spills.push(fall(spillG, [-(6 + k * 12.5), 4.1, 0], 0, 9, 20 + k, 1.6));
  // gauge pole upstream
  const gauge = new THREE.Group(); gauge.position.set(WEIR_X - 14, 0, 26); scene.add(gauge);
  kit.box(gauge, [0.8, 9, 0.8], 0xf4efe3, [0, -1, 0]);
  for (let y = 0; y < 8; y += 1) kit.box(gauge, [1.4, 0.18, 0.9], y % 2 ? 0x333333 : 0xe8402f, [0, y, 0]);
  const gaugeMark = kit.box(gauge, [2.4, 0.4, 1.2], 0xffc94a, [0, 0, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 0.6 });

  // ---------------- Gargar canal on the clifftop ----------------
  const CW = CANAL.z1 - CANAL.z0, CZ = (CANAL.z0 + CANAL.z1) / 2, CX0 = -700;
  const canal = new THREE.Group(); canal.position.set(CX0, 0, 0); scene.add(canal);
  const CL = CANAL.x1 - CX0;
  const canalWater = kit.box(canal, [CL, 0.3, CW - 1.6], 0x6fb3d2, [CL / 2, H + 0.2, CZ], { roughness: 0.35 });
  const wallN = kit.box(canal, [CL, 1.4, 0.8], 0xb08d62, [CL / 2, H, CANAL.z0]);
  const wallS = kit.box(canal, [CL, 1.4, 0.8], 0xb08d62, [CL / 2, H, CANAL.z1]);
  canalWater.castShadow = false;
  const ripples = [];
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [2.4, 0.12, 0.3], 0xd9f0fa, [0, H + 0.42, CZ - 4 + R() * 8], { unique: false }); m.castShadow = false; m.userData.x0 = -420 + R() * 520; ripples.push(m); }
  const mizan = new THREE.Group(); mizan.position.set(-250, H, CZ); scene.add(mizan);
  kit.box(mizan, [4, 4, CW + 3], 0xd0b48a, [0, 0, 0]);
  for (let k = -1; k <= 1; k++) kit.box(mizan, [4.4, 3, 2], 0x4a3a2a, [0, 0.4, k * 3.6]);
  kit.box(mizan, [5, 1, CW + 4], 0xdcc39a, [0, 4, 0]);
  // barrage + three tunnel mouths
  const barrage = kit.box(scene, [3, 3.2, CW + 2], 0xcfb088, [CANAL.x1 - 1.5, H, CZ]);
  const tunnelX = [40, 60, 80], tunnels = [], swirls = [];
  tunnelX.forEach(x => {
    const m = kit.box(scene, [3.4, 2.2, 0.5], 0x1e1612, [x, H - 0.2, CANAL.z1 - 0.5]); tunnels.push(m);
    const s = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 4, 16, Math.PI * 1.5), kit.mat(0xeaf7fc)); s.rotation.x = -Math.PI / 2; s.position.set(x, H + 0.45, CANAL.z1 - 2.4); scene.add(s); swirls.push(s);
  });

  // ---------------- the mills ----------------
  const plaster = 0x8e6d4c;
  const mills = MILL.xs.map((x, i) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [MILL.w - 0.2, MILL.y1 - MILL.y0, 0.3], plaster, [x, MILL.y0, -MD + 0.2]);
    kit.box(g, [MILL.w - 0.2, 0.2, MD - 0.3], 0x7d6045, [x, MILL.y0, -MD / 2]);
    const wh = new THREE.Group(); wh.position.set(x, MILL.y0 + 0.7, -6.2); g.add(wh);
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.0, 8), kit.mat(0x4a3420)); wh.add(hubM);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, p = kit.box(wh, [1.8, 0.7, 0.25], 0x8a6440, [Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15], { center: true }); p.rotation.y = -a; }
    kit.rod(g, [x, MILL.y0 + 0.7, -6.2], [x, MILL.y0 + 2.9, -6.2], 0.16, 0x4a3420);
    // stone floor on legs, millstones, hopper, tray
    kit.box(g, [4.6, 0.4, 4.4], 0x9c7b55, [x, MILL.y0 + 2.2, -5.4]);
    for (const [dx, dz] of [[-2, -7.3], [2, -7.3], [-2, -3.6], [2, -3.6]]) kit.box(g, [0.4, 2.2, 0.4], 0x6b4b33, [x + dx, MILL.y0, dz]);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.45, 14), kit.mat(0x9a948a)); base.position.set(x, MILL.y0 + 2.82, -6.2); base.castShadow = true; g.add(base);
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.5, 14), kit.mat(0xb3ada2)); stone.position.set(x, MILL.y0 + 3.3, -6.2); stone.castShadow = true; g.add(stone);
    const notch = kit.box(g, [0.5, 0.52, 0.3], 0x6e6a62, [0, 0, 0], { center: true }); stone.add(notch); notch.position.set(1.3, 0, 0);
    const hop = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.7, 4), kit.mat(0x8a6440)); hop.rotation.x = Math.PI; hop.rotation.y = Math.PI / 4; hop.position.set(x, MILL.y0 + 5.0, -6.2); hop.castShadow = true; g.add(hop);
    kit.rod(g, [x - 0.8, MILL.y0 + 5.8, -6.2], [x - 0.8, MILL.y1, -6.2], 0.06, 0x333333); kit.rod(g, [x + 0.8, MILL.y0 + 5.8, -6.2], [x + 0.8, MILL.y1, -6.2], 0.06, 0x333333);
    kit.box(g, [2.4, 0.25, 1.4], 0x6b4b33, [x, MILL.y0 + 2.4, -3.8]);
    const pile = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.7, 10), kit.mat(0xfbf7ee)); pile.position.set(x, MILL.y0 + 2.65 + 0.35, -3.8); g.add(pile);
    const miller = kit.person(g, [x + 3.2, MILL.y0 + 0.2, -3.2], 1);
    const sacks = []; for (let k = 0; k < 3; k++) sacks.push(kit.box(g, [0.9, 1.1, 0.7], 0xe9dfc8, [x - 3.4, MILL.y0 + 0.2 + (k === 2 ? 1.1 : 0), -2.6 - (k % 2) * 1.0]));
    // water: slot down the outer face (canal -> room), jet inside the room, outlet fall to the river
    kit.box(scene, [1.8, H - MILL.y1, 0.4], 0x3b2c22, [x - 2.6, MILL.y1, 0.15]);
    const slot = fall(scene, [x - 2.6, H + 0.2, 0.2], MILL.y1, 1.3, 40 + i, 0.4);
    const jet = fall(scene, [x - 0.4, MILL.y1, -8.9], MILL.y0 + 0.9, 0.9, 50 + i, 0.4);
    const outlet = fall(scene, [x - 0.6, MILL.y0 - 0.3, 0.3], 0, 2.6, 60 + i, 2.2);
    return { x, g, wh, stone, pile, miller, sacks, slot, jet, outlet };
  });
  const heroMill = mills[2], HX = heroMill.x;
  const millLight = new THREE.PointLight(0xffd9a0, 0, 0, 1.6); millLight.position.set(HX + 1, MILL.y1 - 1.2, -2.5); scene.add(millLight);
  const fillLights = mills.filter(m => m !== heroMill).map(m => { const l = new THREE.PointLight(0xffd9a0, 0, 0, 1.6); l.position.set(m.x, MILL.y1 - 1.5, -2); scene.add(l); return l; });
  // big spillway cascades from the cliff top (finale)
  const cascades = [fall(scene, [8, H + 0.2, 0.3], 0, 4.5, 80, 2.6), fall(scene, [112, H + 0.2, 0.3], 0, 4.5, 81, 2.6), fall(scene, [104, MILL.y0 + 4, 0.3], 0, 2.4, 82, 1.8)];
  const foamPool = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + R() * 0.8, 0), kit.mat(0xf4fbff)); m.position.set(MILL.x0 - 14 + R() * (MW + 28), 0.1, 2 + R() * 6); m.userData.ph = R(); scene.add(m); foamPool.push(m); }
  // ledge for Gus's final shot
  const LEDGE = new THREE.Vector3(52.5, MILL.y0, 2.2);
  kit.box(scene, [5.4, 0.7, 4.8], ROCK3, [LEDGE.x, LEDGE.y - 0.7, LEDGE.z - 1.6]);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const grain = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), kit.mat(0xe0b040)); grain.scale.set(1, 0.7, 0.7); scene.add(grain); grain.visible = false;
  const puff = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0xffffff)); scene.add(m); m.visible = false; puff.push(m); }
  const speck = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 })); scene.add(speck); speck.visible = false;
  const gusBubble = kit.bubble(scene, "That's it?", [0, 0, 0], 1.1); gusBubble.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 1.3); nextBubble.visible = false;

  // ---------------- HUD labels ----------------
  const L = (txt, col) => { const s = kit.label(scene, txt, [0, 0, 0], 1, col ? { color: col } : {}); s.visible = false; return s; };
  const lblRaise = L('RAISE THE RIVER'), lblKaisar = L('BAND-E KAISAR'), lblCent = L('~3RD CENTURY AD', '#ffe2a8');
  const lbl500 = L('~500 m'), lblLegend = L('LEGEND?', '#ffe2a8'), lblLevel = L('+3-4 m'), lblPath = L('PATH?', '#ffb39a');
  const lblGargar = L('GARGAR CANAL'), lblMizan = L('BAND-E MIZAN', '#ffe2a8'), lblTunnels = L('3 TUNNELS'), lblMills = L('MILLS');
  const lbl13 = L('13 STRUCTURES'), lblWH = L('WORLD HERITAGE 2009', '#ffe2a8');
  const title = L('SHUSHTAR'), sub = L('WATER MILLS - IRAN', '#ffe2a8');

  // ---------------- timeline ----------------
  const ZERO = new THREE.Vector3();
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const g = prog(t, T0(17) - 0.3, 1.6);
    sun.target.position.set(30, 0, 0); sun.position.set(150 + 120 * g, 200 - 140 * g, 140);

    // ambient life
    palms.forEach(p => p.userData.sway(t));
    boats.forEach(b => { b.g.position.set(-250 + (((b.x0 + b.v * t) % 520) + 520) % 520, 0, b.z); });
    cars.forEach(c => { const x = -320 + (((c.x0 + c.v * t) % 640) + 640) % 640; c.c.position.set(x, 0.7, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    townsfolk.forEach((p, n) => { p.position.x = -110 + (((p.userData.x0 + 110) + t * (1.2 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 360 + 360) % 360; p.position.y = H + Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    farmers.forEach((p, n) => { p.position.y = H + Math.abs(Math.sin(t * 6 + n)) * 0.15; });

    // S1-S2 noria turns
    wheel.rotation.z = -t * 0.45;
    noriaDrip.userData.update(t, t < T0(8) ? 1 : 0);
    garden.visible = true;
    vis(thirsty, t, T0(2) + 1.0, T0(3)); if (thirsty.visible) pop(thirsty, t, T0(2) + 1.0);

    // river level: rises in S3, weir holds it in S4+
    const rise = prog(t, T0(3) + 0.3, 2.2, ease.inOut);
    const built = prog(t, T0(4) + 0.3, D(4) - 0.6, ease.linear);
    const upY = 4 * rise, dnY = t < T0(4) ? 3 * rise : 3 * (1 - prog(t, T0(4) + 0.6 + (D(4) - 0.6) * 0.8, 0.8));
    waterUp.position.y = upY; waterDn.position.y = dnY;
    reeds.forEach(m => (m.visible = true));

    // S4 weir rises segment by segment
    wparts.forEach((s, k) => { const kk = clamp(built * WSEG - k); s.visible = t >= T0(4) && kk > 0; s.scale.y = Math.max(0.01, ease.out(kk)); });
    deckFolk.forEach(d => { d.g.visible = t >= T0(5) - 0.05; const z = ((d.z0 + d.v * (t - T0(5))) % WLEN + WLEN) % WLEN; d.g.position.set(d.x, 9.9, z - 2); d.g.rotation.y = d.v > 0 ? 0 : Math.PI; });
    workers.forEach((w, n) => { w.visible = t >= T0(6) - 0.05 && t < T0(8); const z = 4 + ((n * 7 + (t - T0(6)) * 1.6) % 40); w.position.set(WEIR_X + 3.3, 4, z); w.position.y = 4 + Math.abs(Math.sin(t * 7 + n)) * 0.12; });
    spills.forEach(s => s.userData.update(t, t >= T0(4) + D(4) * 0.8 ? prog(t, T0(4) + D(4) * 0.8, 0.8) : 0));
    gauge.visible = t >= T0(3) && t < T0(9);
    gaugeMark.position.y = upY;

    // S9 canal grows, fields green up
    const dig = prog(t, T0(9) + 0.2, D(9) - 0.4, ease.inOut);
    canal.visible = t >= T0(9);
    canal.scale.x = Math.max(0.001, lerp(0.35, 1, dig));
    const front = CX0 + CL * canal.scale.x;
    ripples.forEach(m => { const x = -420 + (((m.userData.x0 + 420) + t * 6) % 528); m.position.x = x; m.visible = canal.visible && x < front - 2 && (t < T0(11) || x < CANAL.x1 - 4); });
    mizan.visible = t >= T0(9);
    const green = prog(t, T0(9) + D(9) * 0.6, D(9) * 0.5 + D(10));
    fieldM.color.setHex(0xc6a46a).lerp(new THREE.Color(0x8cc265), green); furrowM.color.setHex(0xa98652).lerp(new THREE.Color(0x6f9e4c), green);
    ditches.forEach((m, k) => { m.visible = t >= T0(9) + D(9) * 0.6 + k * 0.15; if (m.visible) m.scale.z = Math.max(0.01, prog(t, T0(9) + D(9) * 0.6 + k * 0.15, 0.8)); });

    // S11 barrage drops, swirls
    barrage.visible = t >= T0(11); barrage.position.y = H + 14 * (1 - prog(t, T0(11) + 0.3, 0.7, ease.in));
    const sw = t >= T0(11) + 1.0;
    swirls.forEach((s, k) => { s.visible = sw; s.rotation.z = t * 5 + k; kit.popScale(s, sw ? prog(t, T0(11) + 1.0 + k * 0.2, 0.4, ease.back) : 0); });
    tunnels.forEach(m => (m.visible = t >= T0(9)));

    // S12-S15 water through the mills
    mills.forEach((m, i) => {
      const flow = prog(t, T0(11) + 1.6 + i * 0.12, 1.2, ease.out);
      m.slot.userData.update(t, flow);
      const inRoom = prog(t, T0(12) + 0.6 + i * 0.15, 0.8, ease.out);
      m.jet.userData.update(t, inRoom);
      const spin = Math.max(0, t - (T0(12) + 1.2));
      m.wh.rotation.y = spin * 6 + i; m.stone.rotation.y = spin * 6 + i;
      m.outlet.userData.update(t, prog(t, T0(12) + 1.6 + i * 0.2, 1.0, ease.out));
      const pk = m === heroMill ? (t >= T0(14) && t < T0(15) ? 0 : prog(t, T0(13) + 0.8, 2.6, ease.out)) : 0.6;
      m.pile.scale.setScalar(Math.max(0.01, 0.3 + pk)); m.pile.visible = !(m === heroMill && t >= T0(14) && t < T0(15));
      m.miller.position.x = m.x + 3.2 + Math.sin(t * 1.3 + i) * 0.6;
    });
    millLight.intensity = t >= T0(12) ? 22 : 0;
    fillLights.forEach(l => (l.intensity = t >= T0(12) ? 14 : 0));
    cascades.forEach((c, k) => c.userData.update(t, prog(t, T0(15) + 0.2 + k * 0.4, 1.4, ease.out)));
    foamPool.forEach((m, k) => { m.visible = t >= T0(12) + 2; const u = (m.userData.ph + t * 0.7) % 1; m.scale.setScalar(Math.max(0.01, 0.5 + 0.7 * Math.sin(u * Math.PI))); m.position.y = 0.1 + 0.3 * Math.sin(u * Math.PI); });

    // ---- Gus ----
    let gusOn = false;
    grain.visible = false; speck.visible = false; puff.forEach(p => (p.visible = false));
    if (t >= T0(14) && t < T0(15)) {
      gusOn = true; gus.scale.setScalar(0.8);
      const ty = MILL.y0, a = T0(14), d = D(14);
      const rimP = new THREE.Vector3(HX + 0.95, ty + 5.85, -6.2), trayP = new THREE.Vector3(HX + 1.3, ty + 2.4, -3.6), startP = new THREE.Vector3(HX + 3.2, ty + 2.4, -3.8);
      const k1 = prog(t, a + 0.15, 0.8, ease.inOut);                 // hop up to the hopper rim
      const k2 = prog(t, a + d * 0.48, 0.7, ease.inOut);             // flutter down to the tray
      const p = startP.clone().lerp(rimP, k1).lerp(trayP, k2);
      p.y += Math.sin(k1 * Math.PI) * 1.2 + Math.sin(k2 * Math.PI) * 0.8;
      gus.position.copy(p);
      gus.rotation.y = k2 > 0.5 ? Math.PI * 0.62 : Math.PI;
      gus.rotation.z = k2 > 0.99 ? -0.25 - 0.08 * Math.sin(t * 6) : 0;   // leans in to stare at the speck
      gus.userData.flap(t, (k1 > 0.02 && k1 < 0.98) || (k2 > 0.02 && k2 < 0.98));
      // grain: in beak, dropped into the hopper
      const drop = a + 1.05;
      if (t < drop) { grain.visible = true; grain.position.set(p.x - 0.82 * 0.8, p.y + 1.17 * 0.8, p.z); }
      else if (t < drop + 0.5) { grain.visible = true; const u = (t - drop) / 0.5; grain.position.set(HX + 0.2, rimP.y + 0.9 - 2.0 * u * u, -6.2); }
      // tiny puff + speck in the tray
      const pf = a + d * 0.36;
      puff.forEach((m, k) => { const u = clamp((t - pf) / 0.6); m.visible = u > 0 && u < 1; m.position.set(HX + Math.cos(k) * 0.35 * u, ty + 2.7 + u * 0.5, -3.8 + Math.sin(k) * 0.35 * u); m.scale.setScalar(1 - u); });
      speck.visible = t >= pf; speck.position.set(HX, ty + 2.56, -3.75);
    } else if (t >= T0(17) + 0.4) {
      gusOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(17) + 0.4, Math.min(2.0, D(17) - 0.5), ease.out);
      gus.position.set(LEDGE.x + lerp(14, 0, k), LEDGE.y + lerp(10, 0, k), LEDGE.z + lerp(8, 0, k));
      gus.rotation.set(0, lerp(Math.PI * 1.1, -0.45, k) + (k > 0.98 ? Math.sin(t * 2.2) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gusOn;
    vis(gusBubble, t, T0(14) + D(14) * 0.66, T0(15));
    if (gusBubble.visible) { gusBubble.position.set(HX + 1.9, MILL.y0 + 3.75, -3.3); pop(gusBubble, t, T0(14) + D(14) * 0.66); }
    vis(nextBubble, t, T0(18) + 0.4, 1e9);
    if (nextBubble.visible) {
      camera.updateMatrixWorld(); const rgt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      nextBubble.position.set(LEDGE.x, LEDGE.y + 1.25, LEDGE.z).addScaledVector(rgt, 1.7); pop(nextBubble, t, T0(18) + 0.4);
    }

    // ---- HUD labels (upper part of the frame, clear of the caption band) ----
    hudPop(lblRaise, t, T0(3) + 0.5, T0(4), 0, 1.05, 0.085);
    hudPop(lblKaisar, t, T0(4) + 0.4, T0(5), 0, 1.15, 0.085);
    hudPop(lblCent, t, (at(/third/i, T0(4)) ?? T0(4) + 1.5), T0(5), 0, 0.68, 0.065);
    hudPop(lbl500, t, (at(/five/i, T0(5)) ?? T0(5) + 1.5), T0(6), 0, 1.05, 0.1);
    hudPop(lblLegend, t, T0(6) + 0.4, T0(7), 0, 1.05, 0.085);
    hudPop(lblLevel, t, (at(/metres|meters/i, T0(7)) ?? T0(7) + 2) - 0.6, T0(8), 0, 1.05, 0.1);
    hudPop(lblPath, t, T0(8) + 1.4, T0(9), 0, 1.05, 0.1);
    hudPop(lblGargar, t, (at(/gargar|gar/i, T0(9)) ?? T0(9) + 1.2), T0(10), 0, 1.15, 0.085);
    hudPop(lblMizan, t, (at(/mizan|mee/i, T0(9)) ?? T0(9) + 3), T0(10), 0, 0.68, 0.065);
    hudPop(lblTunnels, t, (at(/three/i, T0(11)) ?? T0(11) + 2.5), T0(12), 0, 1.05, 0.1);
    hudPop(lblMills, t, (at(/mills/i, T0(12)) ?? T0(12) + 2.5), T0(13), 0, 1.05, 0.085);
    hudPop(lbl13, t, (at(/thirteen|13/i, T0(16)) ?? T0(16) + 0.4), T0(17), 0, 1.15, 0.085);
    hudPop(lblWH, t, (at(/heritage/i, T0(16)) ?? T0(16) + 3), T0(17), 0, 0.68, 0.065);
    hudPop(title, t, T0(17) + 0.6, T0(18), 0, 1.2, 0.15);
    hudPop(sub, t, T0(17) + 1.1, T0(18), 0, 0.78, 0.07);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const sm = ease.smooth;
  // S0 hook: fast low run along the river, palms and reeds whipping past, rising to the cliff town
  dir.follow(0, (t, u) => { const x = lerp(-205, -30, u); return { pos: [x, 3.2 + 3.5 * u * u, 23.5 - 2 * u], look: [x + 34, 7 + 18 * u * u, 4 - 6 * u] }; }, 55);
  // S1-S2 crane up the bucket wheel to the clifftop: one tiny garden, a huge dry plain
  dir.follow(T0(1), (t, u) => {
    const k = clamp((t - T0(1)) / (T0(3) - T0(1)));
    const a = sm(clamp(k * 1.25));
    return { pos: [NX + lerp(22, 2, a), lerp(6, H + 13, a), NZ + lerp(26, -2, a)], look: [NX + lerp(-2, -24, a), lerp(14, H + 2, a), lerp(NZ, -40, a)] };
  }, 52);
  // S3 low on the water looking at the cliff as the river rises
  dir.follow(T0(3), (t, u) => { const x = lerp(-50, -150, u); return { pos: [x, 5 + 2 * u, 19], look: [x - 16, 8 + 3 * u, 1] }; }, 55);
  // S4 weir builds across: from downstream, sweeping along it
  dir.follow(T0(4), (t, u) => { const f = clamp(prog(t, T0(4) + 0.3, D(4) - 0.6, ease.linear)) * WLEN; return { pos: [WEIR_X + lerp(16, 7, u), lerp(5, 8, u), Math.max(7, f - 11)], look: [WEIR_X - 1, 4.5, Math.max(f + 3, 14)] }; }, 55);
  // S5-S6 over the bridge deck with carts, then down along the arches with the workers
  dir.follow(T0(5), (t, u) => {
    const k = clamp((t - T0(5)) / (T0(7) - T0(5)));
    const a = sm(k);
    const z = lerp(135, 6, k);
    return { pos: [WEIR_X + lerp(16, 12, a), lerp(17, 6.5, a), z], look: [WEIR_X + lerp(0, 2, a), lerp(10, 5.5, a), z - 22] };
  }, 54);
  // S7 spill over the crest, gauge behind
  dir.follow(T0(7), (t, u) => { const z = lerp(62, 8, u); return { pos: [WEIR_X + 11, 5.5, z], look: [WEIR_X - 4, 3.5, z - 12] }; }, 55);
  // S8 high over the town on its rock
  dir.follow(T0(8), (t, u) => { const x = lerp(-110, 110, u); return { pos: [x, H + 26, -10], look: [x + 30, H, -70] }; }, 55);
  // S9 chase the canal's water front along the clifftop
  dir.follow(T0(9), (t, u) => {
    const dig = prog(t, T0(9) + 0.2, D(9) - 0.4, ease.inOut), f = CX0 + CL * lerp(0.35, 1, dig);
    return { pos: [f - 38, H + 16, CZ + 26], look: [f + 6, H + 1, CZ - 8] };
  }, 55);
  // S10 track along the canal at the cliff edge, looking down the drop
  dir.follow(T0(10), (t, u) => { const x = lerp(-150, -40, u); return { pos: [x, H + 5 + 3 * u, 9], look: [x + 26, H - 6 - 6 * u, -10] }; }, 58);
  // S11 the barrage drops in, water swirls into three tunnels
  dir.add({ t0: T0(11), from: { pos: [132, H + 9, 4], look: [106, H, CZ] }, to: { pos: [74, H + 6, 2], look: [52, H, CZ - 1] }, push: 0.05, drift: 0.1, fov: 55 });
  // S12 tilt down the face: channels into the mills
  dir.follow(T0(12), (t, u) => { const e = sm(u); return { pos: [lerp(96, 50, e), lerp(H + 4, MILL.y0 + 4, e), lerp(16, 14, e)], look: [lerp(80, 56, e), lerp(H - 4, MILL.y0 + 1, e), -4] }; }, 55);
  // S13 inside the hero mill
  dir.add({ t0: T0(13), from: { pos: [HX + 6.5, MILL.y0 + 6, 6.5], look: [HX - 0.3, MILL.y0 + 2.2, -5.6] }, to: { pos: [HX - 2.2, MILL.y0 + 3.8, 2.4], look: [HX + 0.2, MILL.y0 + 2.2, -6] }, push: 0, drift: 0.2, fov: 52 });
  // S14 Gus gag (close, from the front-right)
  dir.add({ t0: T0(14), from: { pos: [HX + 6, MILL.y0 + 5.2, 5.0], look: [HX + 0.6, MILL.y0 + 3.6, -5.0] }, to: { pos: [HX + 2.4, MILL.y0 + 3.7, 1.0], look: [HX + 1.0, MILL.y0 + 2.8, -3.8] }, push: 0, drift: 0.12, fov: 50 });
  // S15 waterfalls: rise from the river up the face
  dir.follow(T0(15), (t, u) => { const e = lerp(u, sm(u), 0.5); return { pos: [lerp(-5, 115, e), lerp(4, 13, e), 22], look: [lerp(15, 125, e), lerp(9, 14, e), 0] }; }, 58);
  // S16 aerial pull over the whole system
  dir.follow(T0(16), (t, u) => { const x = lerp(-175, 95, u); return { pos: [x, H + 13 + 6 * u, 12], look: [x + 30, H - 2, -24] }; }, 58);
  // S17 golden reveal: the cliff of mills and falls
  dir.follow(T0(17), (t, u) => { const x = lerp(140, 70, u); return { pos: [x, 17 + 3 * u, 36], look: [x - 22, 15, 0] }; }, 55);
  // S18 Gus on the ledge between the falls, camera easing in alongside him
  const GB = LEDGE.clone(); GB.y += 0.9;
  dir.follow(T0(18), (t, u) => {
    const a = lerp(0.55, 0.38, u), d = lerp(18, 15.5, u);
    const look = [GB.x, GB.y + 3.6, GB.z];
    return { pos: [GB.x + Math.sin(a) * d, look[1] + 0.6, GB.z + Math.cos(a) * d], look };
  }, 40);

  dir.punch([T0(3), at(/third/i, T0(4)), at(/five/i, T0(5)), T0(8), T0(11), at(/three/i, T0(11)), at(/speck/i, T0(14)), T0(15), at(/thirteen|13/i, T0(16)), at(/two|2009/i, T0(16) + 2), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 1.0, T0(3) + 0.5, T0(4) + 0.4, at(/five/i, T0(5)), T0(6) + 0.4, T0(8) + 1.4, T0(9) + 1.2, at(/three/i, T0(11)), T0(14) + D(14) * 0.66, T0(16) + 0.4, T0(17) + 0.6, T0(18) + 0.4]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) - 0.3, type: 'thud' }, { t: T0(11) + 1.0, type: 'thud' }, { t: T0(3) + 0.1, type: 'ding' }, { t: T0(14) + D(14) * 0.36, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera sanity: never inside rock
  const bad = [];
  for (let t = 0; t < END; t += 0.25) {
    dir.apply(t); const p = camera.position;
    for (const b of solids) if (b.containsPoint(p)) { bad.push(`${t.toFixed(2)}`); break; }
  }
  if (bad.length) console.error('shushtar: camera inside rock at ' + bad.join(', '));
  console.error(`shushtar: ${palms.length} palms, ${mills.length} mills, ${occluders.length} occluders`);
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}

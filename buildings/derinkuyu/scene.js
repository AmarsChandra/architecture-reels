// Derinkuyu Underground City — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a cutaway diorama. The ground surface is y = 0; the cut face is the plane z = 0 (camera side is +z).
// The village sits on top (z < 0); the city is carved into a 7 m deep face layer (z in [-7, 0]) so every room
// is open toward the camera like a dollhouse. x runs west (-) to east (+); the tunnel to the second city runs east.
import { instBoxes, withFollow, hudPlace, liveLabel, HUD_D, STONE, stoneHouse, fairyChimney, sheep, donkeyCart, digger, thermometer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R = rng(1963);

  // ---------------- constants ----------------
  const FD = 7;                                  // face layer depth
  const yF = L => -8 - 7 * L;                    // floor of level L
  const RH = 3.4;                                // room height
  const NLEV = 12;
  const X0 = -150, X1 = 380, YB = -112;          // diorama extents
  const BAND = [0xead6b0, 0xdcc195, 0xe6cfa5, 0xd4b68a];
  const bandOf = y => (y > -9.5 ? 0 : Math.floor((-9.5 - y) / 14) + 1);
  const bandCol = y => BAND[bandOf(y) % BAND.length];
  const FRESH = new THREE.Color(0xfbf1dc), OLD = new THREE.Color(0x9c744b);

  // ---------------- city layout (holes in the face layer) ----------------
  const holes = [];   // {x0,x1,y0,y1,kind,L,carve:[t,dur], mesh...}
  const hole = (x0, x1, y0, h, kind, L, extra = {}) => { const o = { x0, x1, y0, y1: y0 + h, kind, L, ...extra }; holes.push(o); return o; };
  // level 0 (hand-made): door corridor, stables, rooms, and the east room below the modern house
  const y0 = yF(0);
  const door = hole(-44, -36, y0, 1.5, 'door', 0);
  const stable = hole(-36, -22, y0, 3.8, 'stable', 0);
  hole(-22, -19, y0, 2.0, 'corr', 0);
  const digRoom = hole(-19, -7, y0, RH, 'room', 0);
  hole(-7, -4, y0, 2.0, 'corr', 0);
  hole(-4, 8, y0, RH, 'room', 0);
  hole(8, 12, y0, 2.0, 'corr', 0);
  hole(12, 22, y0, RH, 'room', 0);
  hole(22, 30, y0, 2.0, 'corr', 0);
  const eastRoom = hole(30, 42, y0, RH, 'room', 0);
  // levels 1..11 (procedural)
  const levelRooms = [[...holes.filter(h => h.kind === 'room' || h.kind === 'stable')]];
  for (let L = 1; L < NLEV; L++) {
    const list = []; let x = -42 + R() * 4;
    while (x < 34) {
      const w = L === NLEV - 1 && list.length === 1 ? 18 : 7 + R() * 6;
      const x1 = Math.min(42, x + w);
      if (x1 - x < 5) break;
      list.push(hole(x, x1, yF(L), L === NLEV - 1 && list.length === 1 ? 4.4 : RH, 'room', L));
      const gap = 3 + R() * 2.5;
      if (x1 + gap < 40 && R() < 0.75) hole(x1, x1 + gap, yF(L), 2.0, 'corr', L);
      x = x1 + gap;
    }
    levelRooms.push(list);
  }
  // modern house basement + hidden passage (S19)
  const basement = hole(18, 26.4, -3.6, 3.0, 'basement', -1);
  const wallSlot = hole(26.4, 27.2, -3.6, 2.4, 'wall', -1);
  const passage = hole(27.2, 40, -3.6, 2.2, 'passage', -1);
  const drop = hole(38.6, 40, -4.6, 1.2, 'passage', -1);
  // tunnel to the second underground city (S18), on level 3
  const L3 = levelRooms[3], tx0 = Math.max(...L3.map(h => h.x1));
  const CX = 300;                      // second city west edge
  const tunnel = hole(tx0, CX, yF(3), 2.2, 'tunnel', 3);
  const city2 = [];
  for (let L = 0; L < 7; L++) {
    let x = CX + (L === 3 ? 0 : R() * 4);
    while (x < CX + 50) { const x1 = Math.min(CX + 56, x + 7 + R() * 6); city2.push(hole(x, x1, yF(L), RH, 'room2', L)); x = x1 + 3 + R() * 3; }
  }

  // ---------------- rock: back block, face layer slices, speckles ----------------
  const rock = new THREE.Group(); scene.add(rock);
  kit.box(rock, [X1 - X0, -YB, 260], 0xd9bd92, [(X0 + X1) / 2, YB, -FD - 130]);
  kit.plane(scene, [X1 - X0, 260], 0xe3cfa8, [(X0 + X1) / 2, 0.02, -130]);           // surface
  kit.plane(scene, [3000, 3000], 0xb9a079, [0, YB, 0]);                               // table under the diorama
  kit.plane(scene, [3000, 1400], 0xd9c49c, [0, -0.05, -900]);                         // far plateau
  const ys = new Set([0, YB]); holes.forEach(h => { ys.add(h.y0); ys.add(h.y1); });
  for (let k = 0; k < 10; k++) ys.add(-9.5 - 14 * k);
  const yl = [...ys].filter(y => y <= 0 && y >= YB).sort((a, b) => b - a);
  const sliceLists = BAND.map(() => []);
  for (let i = 0; i < yl.length - 1; i++) {
    const ya = yl[i], yb = yl[i + 1], ym = (ya + yb) / 2;
    const act = holes.filter(h => h.y0 <= yb + 1e-6 && h.y1 >= ya - 1e-6).sort((a, b) => a.x0 - b.x0);
    let x = X0;
    const push = (a, b) => b - a > 0.01 && sliceLists[bandOf(ym) % BAND.length].push({ p: [(a + b) / 2, ym, -FD / 2], s: [b - a, ya - yb, FD] });
    for (const h of act) { if (h.x0 > x) push(x, h.x0); x = Math.max(x, h.x1); }
    push(x, X1);
  }
  const faceMeshes = sliceLists.map((l, k) => instBoxes(rock, kit.mat(BAND[k]), l, true));
  const inHole = (x, y, m = 0.4) => holes.some(h => x > h.x0 - m && x < h.x1 + m && y > h.y0 - m && y < h.y1 + m);
  const speck = [], speck2 = [];
  for (let n = 0; n < 2600; n++) {
    const x = X0 + 2 + R() * (X1 - X0 - 4), y = -0.6 - R() * (-YB - 2), s = 0.3 + R() * 1.1;
    if (inHole(x, y, s)) continue;
    (R() < 0.5 ? speck : speck2).push({ p: [x, y, 0.02], s: [s * (1 + R()), s * 0.6, 0.08] });
  }
  instBoxes(rock, kit.mat(0xc9a878), speck, false); instBoxes(rock, kit.mat(0xf2e2c2), speck2, false);
  // groundwater seam
  kit.box(rock, [X1 - X0, 4.5, 0.12], P.water, [(X0 + X1) / 2, -92, 0.03], { roughness: 0.3 });

  // ---------------- room interiors + plugs ----------------
  const interior = new THREE.Group(); scene.add(interior);
  holes.forEach(h => {
    if (h.kind === 'wall') return;
    const w = h.x1 - h.x0, hh = h.y1 - h.y0, cx = (h.x0 + h.x1) / 2;
    h.mat = kit.mat(0xc29d70, { unique: true });
    h.back = kit.box(interior, [w, hh, 0.2], 0, [cx, h.y0, -FD + 0.1], { material: h.mat });
    h.floor = kit.box(interior, [w, 0.12, FD], 0, [cx, h.y0, -FD / 2], { material: h.mat });
    if (h.kind === 'room' || h.kind === 'room2' || h.kind === 'stable') {         // oil lamp niche
      h.lamp = kit.box(interior, [0.4, 0.4, 0.3], 0xffc361, [h.x0 + w * (0.3 + R() * 0.4), h.y0 + hh * 0.62, -FD + 0.3], { emissive: 0xffa21f, emissiveIntensity: 1.2 });
    }
    if (['room', 'stable', 'corr', 'door', 'tunnel', 'passage'].includes(h.kind)) {
      const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0.5, 0.5, 0);
      h.plug = new THREE.Mesh(g, kit.mat(bandCol((h.y0 + h.y1) / 2))); h.plug.castShadow = h.plug.receiveShadow = true;
      h.plug.position.set(h.x0, h.y0, -FD / 2); h.plug.scale.set(w, hh, FD + 0.02); rock.add(h.plug);
    }
  });
  // carve schedule
  const ramps = [];
  door.carve = stable.carve = null;
  holes.forEach(h => {
    if (h.kind === 'tunnel' || h.kind === 'passage' || !h.plug) return;
    if (h === door) h.carve = [T0(5) + 0.4, 1.4];
    else if (h === stable) h.carve = [T0(5) + 1.6, D(5) - 1.6];
    else if (h.L === 0 && h.x1 <= -7 + 1e-6) h.carve = [T0(6) + 0.1, D(6) * 0.55];
    else h.carve = [T0(7) + 0.15 + h.L * (D(7) - 0.9) / NLEV + (h.x0 + 42) / 84 * 0.12, 0.42];
  });
  digRoom.hardenAt = wordAt(/^harden/i, T0(6)) ?? T0(6) + 3;
  tunnel.carve = [T0(18) + 0.3, D(18) - 1.6];
  passage.carve = drop.carve = null;

  // ramps between levels (and the entrance ramp from the surface)
  const rampMat = kit.mat(0x6e5038);
  const mkRamp = (a, b, L, th = 1.25) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const g = new THREE.BoxGeometry(1, th, 0.1); g.translate(0.5, 0, 0);
    const m = new THREE.Mesh(g, rampMat); m.position.set(a[0], a[1], 0.07); m.rotation.z = Math.atan2(dy, dx);
    m.userData = { len, L }; m.scale.x = len; rock.add(m); ramps.push(m); return m;
  };
  const entryRamp = mkRamp([-58, 0.6], [-43.6, y0 + 0.75], -1, 1.6);
  for (let L = 0; L < NLEV - 1; L++) {
    const A = levelRooms[L].filter(h => h.kind === 'room'), Bl = levelRooms[L + 1];
    const a = A[Math.floor(R() * A.length)]; if (!a) continue;
    const xa = lerp(a.x0 + 1, a.x1 - 1, R());
    const b = Bl.slice().sort((p, q) => Math.abs((p.x0 + p.x1) / 2 - xa - 7) - Math.abs((q.x0 + q.x1) / 2 - xa - 7))[0];
    const xb = clamp(xa + 7, b.x0 + 0.8, b.x1 - 0.8);
    mkRamp([xa, yF(L) + 0.9], [xb === xa ? xa + 4 : xb, yF(L + 1) + 0.9], L + 1);
  }

  // ---------------- air shafts ----------------
  const shaftMat = kit.mat(0x3b4a57, { transparent: true, opacity: 0.55, unique: true });
  const WELLX = 46;
  const shaftDefs = [[-30, yF(5)], [-14, yF(9) + 1], [0.5, yF(11)], [14, yF(7)], [33, yF(10)], [-22, yF(4)], [-47, yF(8)], [WELLX, -89]];
  const shafts = shaftDefs.map(([x, yb], i) => {
    const g = new THREE.BoxGeometry(1.3, 1, 0.1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, shaftMat); m.position.set(x, 0, 0.09); m.userData.len = -yb; rock.add(m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.8, 10), kit.mat(0xb59a74)); cap.position.set(x, 0.4, -1.6); cap.castShadow = true; scene.add(cap);
    const hole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.82, 10), kit.mat(0x3a2b20)); hole2.position.set(x, 0.41, -1.6); scene.add(hole2);
    return { m, cap, hole2, x, yb, i };
  });
  // air particles streaming down
  const airN = shafts.length * 22;
  const air = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), new THREE.MeshBasicMaterial({ color: 0xd8f4ff }), airN);
  air.frustumCulled = false; scene.add(air); air.visible = false;
  const _o = new THREE.Object3D();
  // well: windlass, rope, bucket, water
  const well = new THREE.Group(); scene.add(well);
  for (const s of [-1, 1]) kit.box(well, [0.3, 2.6, 0.3], 0x8a6a4a, [WELLX + 1.6 * s, 0.8, -0.4]);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 3.4, 8), kit.mat(0x6b4f36)); axle.rotation.z = Math.PI / 2; axle.position.set(WELLX, 3.1, -0.4); well.add(axle);
  const rope = kit.rod(scene, [WELLX, 3.1, 0.25], [WELLX, 2.1, 0.25], 0.06, 0xe2cf9f);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 10), kit.mat(0x7a5638)); bucket.castShadow = true; scene.add(bucket);
  const waterPool = kit.box(scene, [1.3, 1.6, 0.14], 0x4fa3cf, [WELLX, -90.2, 0.12], { roughness: 0.2, emissive: 0x2a7fb0, emissiveIntensity: 0.3 });
  const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 6, 20), new THREE.MeshBasicMaterial({ color: 0xe8f7ff, transparent: true })); ripple.position.set(WELLX, -88.6, 0.3); scene.add(ripple);

  // ---------------- people, sheep, haze ----------------
  const dwellers = [];
  holes.forEach(h => {
    if (!['room', 'room2'].includes(h.kind)) return;
    const n = 1 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) dwellers.push({ p: kit.person(interior, [0, h.y0 + 0.06, -2 - R() * 3.5]), h, ph: R() * 6.28, sp: 0.35 + R() * 0.5 });
  });
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0x8b8f93, transparent: true, opacity: 0, depthWrite: false });
  holes.filter(h => h.kind === 'room' || h.kind === 'stable').forEach(h => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(h.x1 - h.x0 - 0.2, h.y1 - h.y0 - 0.2, FD - 0.6), hazeMat);
    m.position.set((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, -FD / 2); m.renderOrder = 2; interior.add(m); h.haze = m;
  });
  const diggers = [0, 1, 2].map(k => digger(kit, scene, [0, y0 + 0.06, -1.6 - k * 1.6], k * 2.1));
  diggers.forEach(d => (d.rotation.y = Math.PI));
  const chips = []; for (let n = 0; n < 28; n++) { const c = kit.box(scene, [0.22, 0.22, 0.22], 0xf3e6cc, [0, 0, 0], { center: true }); c.castShadow = false; chips.push({ c, a: R(), b: R(), d: R() }); }
  const flock = []; for (let n = 0; n < 6; n++) flock.push(sheep(kit, scene, 1));

  // ---------------- surface: village, fortress, fairy chimneys ----------------
  const village = new THREE.Group(); scene.add(village);
  const houses = [];
  for (let k = 0; k < 13; k++) {
    const x = -70 + k * 11 + R() * 2;
    if (x > 12 && x < 32) continue;      // leave room for the modern house
    houses.push(stoneHouse(kit, village, [x, -30 - R() * 2], 7 + R() * 2, 6, 3.6 + R() * 3.5, STONE[k % 4], Math.PI));
    houses.push(stoneHouse(kit, village, [x + 4, -52 - R() * 3], 7 + R() * 2, 6, 3.6 + R() * 4, STONE[(k + 2) % 4], 0));
  }
  for (let k = 0; k < 10; k++) houses.push(stoneHouse(kit, village, [-80 + k * 14, -72 - R() * 10], 8, 7, 4 + R() * 4, STONE[k % 4], 0));
  const trees = []; for (let k = 0; k < 22; k++) trees.push(kit.tree(village, [-90 + R() * 160, 0, -18 - R() * 70], 0.8 + R() * 0.5));
  for (let k = 0; k < 40; k++) { const x = -150 + R() * 520, z = -110 - R() * 140; if (Math.hypot(x + 60, z + 140) < 48) continue; fairyChimney(kit, scene, [x, z], 10 + R() * 12, 2.6 + R() * 1.6); }
  for (let k = 0; k < 14; k++) fairyChimney(kit, scene, [CX - 20 + R() * 90, -16 - R() * 60], 9 + R() * 10, 2.4 + R() * 1.4);
  const villagers = []; for (let n = 0; n < 34; n++) villagers.push({ p: kit.person(village, [0, 0, -38 - R() * 6]), x0: -80 + R() * 120, v: (R() < 0.5 ? -1 : 1) * (1 + R() * 0.8), z: -37.5 - R() * 7 });
  const streetSheep = []; for (let n = 0; n < 12; n++) { const s = sheep(kit, village, 1); streetSheep.push({ s, ox: (n % 4) * 1.4 + R(), oz: Math.floor(n / 4) * 1.3 + R() * 0.5 }); }
  const cart = donkeyCart(kit, village); cart.position.set(0, 0, -40);
  // hill + fortress
  const hill = new THREE.Mesh(new THREE.ConeGeometry(42, 14, 11), kit.mat(0xd7bd92)); hill.position.set(-60, 7, -140); hill.receiveShadow = hill.castShadow = true; scene.add(hill);
  const fort = new THREE.Group(); fort.position.set(-60, 9, -140); scene.add(fort);
  const FC = 0xc8b08a;
  for (const [w, d, x, z] of [[26, 1.6, 0, 12], [26, 1.6, 0, -12], [1.6, 26, 12, 0], [1.6, 26, -12, 0]]) kit.box(fort, [w, 7, d], FC, [x, 0, z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { kit.box(fort, [4.5, 10, 4.5], 0xbfa47c, [12 * sx, 0, 12 * sz]); for (let q = 0; q < 3; q++) kit.box(fort, [1, 1, 1], 0xbfa47c, [12 * sx + (q - 1) * 1.6, 10, 12 * sz + 2]); }
  kit.box(fort, [9, 13, 9], 0xd6c09a, [0, 0, 0]);
  kit.box(fort, [27, 7, 27], 0xc2a780, [0, -7, 0]);
  for (let q = 0; q < 8; q++) kit.box(fort, [1.2, 1.2, 1.2], 0xd6c09a, [-3.6 + (q % 4) * 2.4, 13, q < 4 ? -4 : 4]);
  const flag = kit.box(fort, [3, 1.8, 0.1], P.accent, [1.5, 15, 0]); kit.box(fort, [0.15, 4, 0.15], 0x5a3a28, [0, 13, 0]);
  fort.visible = false;
  for (const [ax, az, rot] of [[0, 12.9, 0], [0, -12.9, 0], [12.9, 0, 1], [-12.9, 0, 1]]) for (let q = -4; q <= 4; q++) { const b = kit.box(fort, [0.5, 1.4, 0.3], 0x4a3628, [ax + (rot ? 0 : q * 2.4), 3.2 + (q % 2) * 1.6, az + (rot ? q * 2.4 : 0)]); if (rot) b.rotation.y = Math.PI / 2; }
  for (let q = 0; q < 6; q++) for (const sx of [-1, 1]) kit.box(fort, [0.8, 0.9, 0.8], FC, [-10 + q * 4, 7, 12.6 * sx]);
  const guards = []; for (let n = 0; n < 10; n++) guards.push(kit.person(fort, [0, 7, 0], 1));
  const rampFolk = []; for (let n = 0; n < 6; n++) rampFolk.push(kit.person(scene, [0, 0, 0.7]));
  const arrow = new THREE.Group(); scene.add(arrow); arrow.position.set(-60, 52, -140);
  const arrowMat = kit.mat(0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.35 });
  const ah = new THREE.Mesh(new THREE.ConeGeometry(5, 8, 4), arrowMat); ah.rotation.x = Math.PI; arrow.add(ah);
  kit.box(arrow, [3, 10, 3], 0, [0, 4, 0], { material: arrowMat });
  arrow.visible = false;

  // modern house + car + road (S19 onwards)
  const modern = new THREE.Group(); scene.add(modern);
  kit.box(modern, [10, 6, 8], 0xf4efe6, [22, 0, -5.5]);
  kit.box(modern, [10.6, 0.5, 8.6], 0xb2593f, [22, 6, -5.5]);
  for (const x of [19, 25]) kit.box(modern, [1.4, 1.4, 0.2], 0x3d4a57, [x, 3.2, -1.4]);
  const road = kit.box(scene, [300, 0.06, 6], 0x6c6a66, [10, 0.02, -15]);
  const cars = [0, 1, 2, 3].map(k => kit.car(scene, [0, 0.05, -15 + (k % 2 ? 1.5 : -1.5)], P.cars[k + 1], k % 2 ? Math.PI : 0));
  const parked = kit.car(scene, [31, 0.05, -6], P.cars[0], Math.PI / 2);
  const hammerMan = digger(kit, scene, [23.5, -3.55, -2.5], 0); hammerMan.rotation.y = 0;
  const wallBits = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) wallBits.push({ m: kit.box(scene, [0.8, 0.8, 2.2], 0xd9bd92, [26.8, -3.6 + a * 0.8, -1.2 - b * 2.3]), a, b });
  modern.visible = false;

  // ---------------- props for later beats ----------------
  // depth ruler
  const RX = 54;
  const ruler = kit.rod(scene, [RX, 0, 1], [RX, -85, 1], 0.35, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.3 });
  const ticks = []; for (let k = 0; k <= 8; k++) ticks.push(kit.box(scene, [2.6, 0.4, 0.4], 0xffffff, [RX, -k * 10.625, 1], { center: true }));
  const rulerEnd = kit.box(scene, [5, 0.6, 0.6], 0xff6b3d, [RX, -85, 1], { center: true });
  // 25-storey ghost tower
  const tower = new THREE.Group(); scene.add(tower);
  const glassM = kit.mat(0x9cc9e8, { transparent: true, opacity: 0.75, unique: true }), slabM = kit.mat(0xf6f6f6);
  const storeys = []; for (let k = 0; k < 25; k++) { const g = new THREE.Group(); g.position.set(72, -85 + k * 3.4, 6); tower.add(g); kit.box(g, [12, 3.0, 12], 0, [0, 0.2, 0], { material: glassM }); kit.box(g, [12.4, 0.35, 12.4], 0, [0, 0, 0], { material: slabM }); storeys.push(g); }
  kit.box(tower, [16, 0.6, 16], 0x8e959c, [72, -85.6, 6]);
  tower.visible = false;
  // thermometers
  const thermoTop = thermometer(kit, scene, [6, 0, -1.2], 4.5);
  const L1room = levelRooms[1].find(h => h.x0 < 6 && h.x1 > 6) || levelRooms[1][0];
  const thermoLow = thermometer(kit, scene, [clamp(6, L1room.x0 + 1, L1room.x1 - 1), L1room.y0 + 0.1, -2.5], 2.6);
  thermoTop.visible = thermoLow.visible = false;
  const snow = kit.box(scene, [120, 0.12, 60], 0xffffff, [0, 0.04, -30], { transparent: true, unique: true }); snow.visible = false;
  // rolling stone door
  const WR = 0.65, wheelY = y0 + WR, WOPEN = -35.2, WSHUT = -40.2;
  const wheel = new THREE.Group(); scene.add(wheel);
  const wd = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR, 0.4, 18), kit.mat(0x9c8f84)); wd.rotation.x = Math.PI / 2; wd.castShadow = true; wheel.add(wd);
  const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.44, 10), kit.mat(0x3a2f27)); wh.rotation.x = Math.PI / 2; wheel.add(wh);
  for (let k = 0; k < 6; k++) { const n = kit.box(wheel, [0.12, 0.12, 0.42], 0x7d7268, [Math.cos(k) * 0.42, Math.sin(k) * 0.42, 0], { center: true }); }
  wheel.position.set(WOPEN, wheelY, -1.0);
  const pushers = [0, 1].map(k => kit.person(scene, [-33.6 + k * 1.2, y0 + 0.06, -1.4 - k * 1.2]));
  // tunnel lamp walkers
  const lampers = []; for (let n = 0; n < 7; n++) { const p = kit.person(scene, [0, yF(3) + 0.06, -2 - (n % 3) * 1.4]); const l = kit.box(p, [0.25, 0.3, 0.25], 0xffd27a, [0.35, 1.0, 0.2], { emissive: 0xffb02e, emissiveIntensity: 2 }); lampers.push({ p, d: 2.5 + n * 2.3 }); }
  // lamps along the tunnel back wall
  for (let x = tx0 + 6; x < CX - 2; x += 9) kit.box(interior, [0.35, 0.35, 0.3], 0xffc361, [x, yF(3) + 1.5, -FD + 0.35], { emissive: 0xffa21f, emissiveIntensity: 1.4 });
  // Gus
  const gus = kit.pigeon(scene, 0.42); gus.visible = false;

  // ---------------- HUD overlays (camera-locked; titles above/below the caption band) ----------------
  const hud = [];
  const TOP = 0.62, BOTTOM = -0.64;
  const fit = (s, maxW = 9.2) => { if (s.scale.x > maxW) { s.scale.multiplyScalar(maxW / s.scale.x); s.userData.baseScale = s.scale.clone(); } return s; };
  const H = (text, h, oy, a, b, opts = {}) => { const s = fit(kit.label(scene, text, [0, 0, 0], h, opts)); s.visible = false; const e = { s, ox: opts.ox ?? 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HB = (text, h, ox, oy, a, b) => { const s = fit(kit.bubble(scene, text, [0, 0, 0], h), 8); s.visible = false; const e = { s, ox, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HL = (h, oy, a, b, maxChars = 10) => { const s = liveLabel(scene, [0, 0, 0], h, { maxChars }); s.visible = false; const e = { s, ox: 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const wM = wordAt(/^metre/i, T0(16)) ?? T0(16) + 2.4, w500 = wordAt(/^500|^five/i, T0(16)) ?? T0(16) + 3.6, wRoll = wordAt(/^rolls/i, T0(16)) ?? T0(16) + 5.4;
  const wKnock = wordAt(/^knocked/i, T0(19)) ?? T0(19) + 2.6, wSixty = wordAt(/1963|^nineteen/i, T0(19)) ?? T0(19) + 1.0;
  const w85 = wordAt(/^85|^eighty/i, T0(7)) ?? T0(7) + 2.2, w50 = wordAt(/^50|^fifty/i, T0(11)) ?? T0(11) + 1.0;
  const wWell = wordAt(/^well/i, T0(12)) ?? T1(12) - 0.6, wKm = wordAt(/^eight/i, T0(18)) ?? T0(18) + 2.0;
  H('!', 2.4, TOP, T0(2) + 0.1, T0(3), { color: '#ff4a2e', stroke: '#ffffff' });
  H('EASY TO SPOT', 1.3, BOTTOM, T0(3) + 0.3, T0(4));
  H('DIG DOWN', 1.4, TOP, T0(5) + 0.5, T0(6));
  H('TUFF', 1.6, TOP, T0(6) + 0.3, T0(7));
  H('HARDENS IN AIR', 1.15, BOTTOM, digRoom.hardenAt, T0(7));
  const depthL = HL(1.4, BOTTOM, T0(7) + 0.2, T0(8), 6);
  H('25 STOREYS', 1.4, TOP, T0(8) + 0.4, T0(9));
  H('85 m', 1.3, BOTTOM, T0(8) + 0.1, T0(9));
  HB('So stuffy…', 1.9, -0.2, 0.3, T0(9) + 1.2, T0(10));
  H('50+ AIR SHAFTS', 1.25, TOP, w50 - 0.1, T0(12));
  H('AIR SHAFT', 1.3, TOP, T0(12) + 0.3, T0(13));
  H('= WELL', 1.3, BOTTOM, wWell, T0(13));
  const seasonL = HL(1.3, TOP, T0(13) + 0.2, T0(14), 8);
  H('DOWN HERE: SAME', 1.1, BOTTOM, T0(13) + 1.0, T0(14));
  H('STABLES UP TOP', 1.2, TOP, T0(14) + 1.2, T0(15));
  H('≈ 1 m ACROSS', 1.25, TOP, wM, T0(17));
  H('UP TO 500 kg', 1.25, BOTTOM, w500, T0(17));
  HB('Knock knock?', 1.9, -0.25, 0.3, T0(17) + 1.9, T0(18));
  H('≈ 8 km TUNNEL', 1.25, TOP, wKm - 0.1, T0(19));
  H('KAYMAKLI', 1.3, BOTTOM, T1(18) - 0.9, T0(19));
  H('1963', 1.6, TOP, wSixty, T0(20));
  H('DERINKUYU', 1.75, 0.68, T0(20) + 0.6, T0(21) + 0.4, { color: '#fff6e0' });
  H('Cappadocia, Turkey', 1.0, -0.66, T0(20) + 1.1, T0(21) + 0.4, { color: '#fff6e0' });
  HB('Next?', 1.8, -0.15, 0.3, T0(21) + 0.5, 1e9);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const focusSun = (x, z) => { sun.target.position.set(x, -40, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const fx = t >= T0(18) && t < T0(19) ? clamp(tx0 + (CX - tx0) * prog(t, T0(18) + 0.3, D(18) - 1.6, ease.inOut), 0, CX + 20) : 0;
    focusSun(fx, -20);

    // HUD
    hud.forEach(e => { e.s.visible = t >= e.a && t < e.b; if (e.s.visible) kit.popScale(e.s, popK(t, e.a)); });

    // carving: plugs shrink from the west edge
    holes.forEach(h => {
      if (!h.plug) return;
      let k = 0;
      if (h.carve) k = prog(t, h.carve[0], h.carve[1], h.kind === 'tunnel' ? ease.inOut : ease.linear);
      if (h === passage || h === drop) k = t >= wKnock + 0.25 ? 1 : 0;
      const w = h.x1 - h.x0;
      h.plug.visible = k < 0.999; h.plug.position.x = h.x0 + k * w; h.plug.scale.x = Math.max(0.001, (1 - k) * w);
      h.k = k;
      // fresh-cut tuff is pale, darkens as it hardens in the air
      const tEnd = h.carve ? h.carve[0] + h.carve[1] : -1e9;
      const hk = h === digRoom ? prog(t, h.hardenAt, 1.8) : prog(t, tEnd, 1.2);
      h.mat.color.copy(FRESH).lerp(OLD, h.carve && h !== tunnel ? hk : 1);
    });
    // entrance ramp + inter-level ramps grow with their levels
    ramps.forEach(m => {
      const L = m.userData.L;
      const k = L < 0 ? prog(t, T0(5) + 0.2, 1.0, ease.out) : prog(t, T0(7) + 0.15 + L * (D(7) - 0.9) / NLEV, 0.4, ease.out);
      m.scale.x = Math.max(0.001, m.userData.len * k); m.visible = k > 0.001;
    });

    // dwellers wander once their room is open
    dwellers.forEach(d => {
      const h = d.h, open = h.kind === 'room2' || (h.k ?? 0) > 0.95;
      d.p.visible = open && (h.kind !== 'room2' || t >= T0(18));
      if (!d.p.visible) return;
      const half = (h.x1 - h.x0) / 2 - 0.8;
      d.p.position.x = (h.x0 + h.x1) / 2 + Math.sin(t * d.sp + d.ph) * half;
      d.p.position.y = h.y0 + 0.06 + Math.abs(Math.sin(t * 7 + d.ph)) * 0.08;
    });

    // diggers at the carving front (S5 stable, S6 dig room)
    const front = t < T0(6) ? stable : digRoom;
    const dOn = t >= T0(5) + 1.0 && t < T0(7);
    diggers.forEach((d, n) => {
      d.visible = dOn;
      if (!dOn) return;
      const fx = front.x0 + (front.k ?? 0) * (front.x1 - front.x0);
      d.position.x = Math.max(front.x0 + 0.6, fx - 0.9 - n * 0.5); d.userData.swing(t);
    });
    chips.forEach(({ c, a, b, d }) => {
      c.visible = dOn;
      if (!dOn) return;
      const fx = front.x0 + (front.k ?? 0) * (front.x1 - front.x0);
      const u = ((t * 1.6 + a) % 1);
      c.position.set(fx - u * (1.5 + b * 2), front.y0 + 1.2 + b * 1.8 + u * 2.2 - u * u * 4.2, -1 - d * 5);
      c.rotation.set(t * 5 + a * 9, t * 4 + b, 0);
    });

    // haze builds in S9, shafts clear it in S11
    hazeMat.opacity = 0.62 * prog(t, T0(9) + 0.2, 2.2) * (1 - prog(t, w50 + 0.4, 2.4));
    hazeMat.visible = hazeMat.opacity > 0.01;

    // shafts drill down (S10-S11), caps pop on the surface
    shafts.forEach(s => {
      const k = prog(t, T0(10) + 0.4 + s.i * 0.18, 2.4, ease.out);
      s.m.scale.y = Math.max(0.001, s.m.userData.len * k); s.m.visible = k > 0.001;
      const ck = popK(t, T0(10) + 0.1 + s.i * 0.08, 0.4); s.cap.visible = s.hole2.visible = ck > 0.001;
      s.cap.scale.setScalar(Math.max(0.001, ck)); s.hole2.scale.setScalar(Math.max(0.001, ck));
    });
    air.visible = t >= T0(11) + 0.6 && t < T0(13);
    if (air.visible) {
      let n = 0;
      shafts.forEach(s => { for (let q = 0; q < 22; q++, n++) { const L = s.m.userData.len * clamp(prog(t, T0(10) + 0.4 + s.i * 0.18, 2.4, ease.out)); const y = -(((q / 22) * L + (t - T0(11)) * 11) % Math.max(1, L)); _o.position.set(s.x + Math.sin(q * 2.3 + t * 3) * 0.3, y, 0.35); _o.rotation.set(t * 2 + q, q, 0); _o.scale.setScalar(1); _o.updateMatrix(); air.setMatrixAt(n, _o.matrix); } });
      air.instanceMatrix.needsUpdate = true;
    }
    // well bucket (S12)
    const wellOn = t >= T0(11) - 0.5;
    well.visible = wellOn; rope.visible = wellOn; bucket.visible = wellOn;
    const bk = prog(t, T0(12) + 0.15, wWell - T0(12) + 0.25, ease.inOut);
    const by = t < T0(12) ? 1.6 : t < T0(13) ? lerp(1.6, -88.4, bk) : lerp(-88.4, 1.6, prog(t, T0(13), 2.5));
    bucket.position.set(WELLX, by, 0.25); bucket.rotation.y = t * 0.8;
    rope.position.set(WELLX, 3.1, 0.25); rope.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI); rope.scale.y = Math.max(0.01, 3.1 - by - 0.35);
    axle.rotation.x = by * 0.9;
    const rk = t >= T0(12) + 0.15 + (wWell - T0(12) + 0.25) ? ((t - (T0(12) + 0.4 + wWell - T0(12))) * 1.2) % 1 : -1;
    ripple.visible = rk >= 0 && t < T0(13); ripple.scale.setScalar(0.6 + rk * 2.5); ripple.material.opacity = 1 - rk; ripple.rotation.x = Math.PI / 2;

    // thermometers + seasons (S13)
    const thOn = t >= T0(13) && t < T0(14);
    thermoTop.visible = thermoLow.visible = thOn;
    const season = Math.floor((t - T0(13)) / 0.95) % 2;     // 0 summer, 1 winter
    const sk = thOn ? (season ? 1 - prog((t - T0(13)) % 0.95, 0, 0.35) : prog((t - T0(13)) % 0.95, 0, 0.35)) : 0;
    thermoTop.userData.set(0.12 + 0.85 * (season ? 1 - sk : sk));
    thermoLow.userData.set(0.5 + Math.sin(t * 3) * 0.015);
    snow.visible = thOn && season === 1; snow.material.opacity = 0.9;
    seasonL.s.userData.set(season ? 'WINTER' : 'SUMMER');

    // sheep: walk down the entrance ramp into the stables (S14), then live there
    const rA = new THREE.Vector3(-58, 0.6, 0.7), rB = new THREE.Vector3(-43.6, y0 + 0.1, 0.7);
    flock.forEach((s, n) => {
      const ta = T0(14) + 0.2 + n * 0.45, k = prog(t, ta, 2.6, ease.linear);
      s.visible = t >= T0(14) - 0.2 && t < T0(15) + 0.1 || t >= T0(16) && t < T0(19);
      if (t >= T0(16)) { s.position.set(-34 + n * 1.9, y0 + 0.06, -2 - (n % 3) * 1.6); s.rotation.y = n % 2 ? 0 : Math.PI; s.userData.walk(t, false); return; }
      if (k < 0.6) { const p = rA.clone().lerp(rB, k / 0.6); s.position.copy(p); s.position.y += 0.05; s.rotation.set(0, Math.PI, 0); s.rotation.z = 0; s.rotation.y = 0; s.rotation.z = Math.atan2(rB.y - rA.y, rB.x - rA.x); }
      else { s.rotation.z = 0; s.position.set(lerp(-43.6, -33 + n * 1.6, (k - 0.6) / 0.4), y0 + 0.06, lerp(0.7, -2 - (n % 3) * 1.4, (k - 0.6) / 0.4)); s.rotation.y = 0; }
      if (t < ta) { s.position.copy(rA).add(new THREE.Vector3(-3 - n * 1.6, -0.6, 0)); s.position.y = 0.05; s.rotation.z = 0; }
      s.userData.walk(t, k < 1);
    });

    // rolling stone door (S16), Gus knocking (S17)
    const wk = prog(t, wRoll - 0.1, 1.5, ease.inOut);
    const wx = lerp(WOPEN, WSHUT, wk);
    wheel.position.x = wx; wheel.rotation.z = (WOPEN - wx) / WR;
    pushers.forEach((p, n) => { p.visible = t >= T0(15) && t < T0(19); p.position.x = Math.max(wx + WR + 0.35 + n * 0.9, -35.5 + n); });
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17), 1.3, ease.out);
      const p = new THREE.Vector3(lerp(-52, WSHUT - WR - 0.55, k), lerp(-1.2, y0 + 0.02, k), lerp(2.5, -1.0, k));
      gus.scale.setScalar(0.42); gus.position.copy(p); gus.rotation.set(0, 0, 0); gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.rotation.z = -Math.max(0, Math.sin((t - T0(17)) * 14)) * 0.45;
    } else if (t >= T0(20) + 0.4) {
      gOn = true; const c = shafts[2].cap.position, k = prog(t, T0(20) + 0.4, 1.4, ease.out);
      gus.scale.setScalar(0.75); gus.position.set(c.x + lerp(-14, 0.2, k), 0.85 + lerp(12, 0, k), c.z + lerp(10, 0.9, k)); gus.rotation.set(0, -0.4 + Math.sin(t * 2) * 0.2 * (k > 0.97), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;

    // tunnel walkers follow the dig front (S18)
    const front2 = tunnel.x0 + (tunnel.k ?? 0) * (tunnel.x1 - tunnel.x0);
    lampers.forEach(l => { l.p.visible = t >= T0(18) && t < T0(19); l.p.position.x = Math.max(tunnel.x0 + 1, front2 - l.d); l.p.position.y = yF(3) + 0.06 + Math.abs(Math.sin(t * 8 + l.d)) * 0.1; });

    // modern era (S19 on): house, cars, the wall that breaks
    const modernOn = t >= T0(19);
    modern.visible = modernOn; road.visible = modernOn; parked.visible = modernOn;
    cars.forEach((c, k) => { c.visible = modernOn; const v = (k % 2 ? -1 : 1) * (9 + k); c.position.x = -60 + (((k * 55 + v * t) % 160) + 160) % 160; });
    hammerMan.visible = t >= T0(19) - 0.2 && t < T0(20); hammerMan.userData.swing(t * 1.3);
    wallBits.forEach(({ m, a, b }) => {
      const k = clamp((t - wKnock - 0.2) / 1.2);
      m.visible = t < wKnock + 1.4;
      m.position.set(26.8 + k * (2 + b) , -3.2 + a * 0.8 + k * 1.5 - k * k * 4.5 + 0.4, -1.2 - b * 2.3);
      m.position.y = Math.max(-3.2, m.position.y); m.rotation.set(k * (a + 1) * 2, 0, k * (b + 1));
    });

    // village life (S0-S4)
    const vOn = t < T0(5) + 0.5 || t >= T0(19);
    villagers.forEach((v, n) => { v.p.visible = vOn; const x = -80 + (((v.x0 + 80 + v.v * t) % 120) + 120) % 120; v.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, v.z); });
    streetSheep.forEach(({ s, ox, oz }, n) => { s.visible = t < T0(5); s.position.set(-24 + ox + Math.sin(t * 0.7) * 0.5, 0, -46 + oz + ((t * 2.4) % 14)); s.rotation.y = -Math.PI / 2; s.userData.walk(t); });
    cart.visible = t < T0(5); cart.position.set(-50 + t * 3.2, 0, -41.5); cart.userData.walk(t);

    // fortress: rises (S1), arrow (S3), sinks (S4)
    fort.visible = t >= T0(1) && t < T0(5);
    const fr = prog(t, T0(1) + 0.15, 1.8, ease.out), fs = prog(t, T0(4) + 0.05, 0.75, ease.in);
    fort.scale.y = Math.max(0.001, fr); fort.position.y = 9 - fs * 30;
    flag.rotation.y = Math.sin(t * 5) * 0.3;
    guards.forEach((g, n) => { const u = ((n / 10 + t * 0.06) % 1) * 4, side = Math.floor(u), f = (u % 1) * 22 - 11; const xz = [[f, 12], [12, -f], [-f, -12], [-12, f]][side]; g.position.set(xz[0], 7, xz[1]); g.scale.y = 1 / Math.max(0.05, fort.scale.y); });
    rampFolk.forEach((p, n) => { const k = ((t - T0(5)) * 0.22 + n / 6) % 1; p.visible = t >= T0(5) + 0.9 && t < T0(6) + 0.5; p.position.set(lerp(-62, -42, k), lerp(0.6, y0 + 0.75, clamp((lerp(-62, -42, k) + 58) / 14.4)), 0.7 + (n % 2) * 0.5); if (lerp(-62, -42, k) < -58) p.position.y = 0; });
    arrow.visible = t >= T0(3) + 0.2 && t < T0(4) + 0.3;
    if (arrow.visible) { const k = popK(t, T0(3) + 0.2, 0.5); arrow.scale.setScalar(Math.max(0.001, k)); arrow.position.y = 28 + Math.abs(Math.sin(t * 6)) * 4; arrow.rotation.y = t * 2; }

    // depth ruler (S7-S8) and tower (S8)
    const rk2 = prog(t, T0(7) + 0.2, w85 - T0(7) + 0.4, ease.inOut);
    const rOn = t >= T0(7) && t < T0(9);
    ruler.visible = rOn; kit.growRod(ruler, rOn ? Math.max(0.002, rk2) : 0);
    ticks.forEach((m, k) => (m.visible = rOn && rk2 * 8 >= k - 0.01));
    rulerEnd.visible = rOn && rk2 > 0.99;
    depthL.s.userData.set(`${Math.round(85 * rk2)} m`);
    tower.visible = t >= T0(8) && t < T0(9);
    storeys.forEach((g, k) => { const s = popK(t, T0(8) + 0.1 + k * 0.05, 0.3); g.visible = s > 0.001; g.scale.set(1, Math.max(0.001, s), 1); });
  });

  // ---------------- camera ----------------
  const hudPost = (t, cam) => hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy, e.D));
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.22 }), hudPost);
  const yS = (stable.y0 + stable.y1) / 2;
  // S0 hook: skim low down the village street, sheep crossing, villagers close by
  dir.add({ t0: 0, from: { pos: [-56, 2.6, -36.5], look: [-38, 1.6, -45] }, to: { pos: [-14, 3.2, -37.5], look: [4, 1.4, -46] }, ease: ease.linear, push: 0, drift: 0.25 })
  // S1 fortress rises on the hill
    .add({ t0: T0(1), from: { pos: [14, 9, -40], look: [-56, 17, -140] }, to: { pos: [-40, 9.5, -42], look: [-62, 17, -140] }, ease: ease.linear, push: 0.1, drift: 0 })
  // S2-S4 close on fortress, pull out wide, it sinks
    .add({ t0: T0(2), orbit: { center: [-60, 14, -140], radius: 27, radius2: 32, height: 6, height2: 10, a0: 1.1, a1: -1.4, lookY: 6 }, ease: ease.linear, push: 0, drift: 0 })
  // S5 over the edge and down the cut face: dig down
    .add({ t0: T0(5), from: { pos: [-74, 1.5, 11], look: [-56, -2, -3] }, to: { pos: [-26, -4.5, 12], look: [-35, -6.5, -3] }, ease: ease.linear, push: 0.05, drift: 0 })
  // S6 close on the diggers
    .add({ t0: T0(6), from: { pos: [-24, -5.0, 8], look: [-16, -6.6, -3] }, to: { pos: [-5, -6.0, 5.5], look: [-11, -6.8, -3] }, push: 0, drift: 0.25 })
  // S7 tilt down the levels as they appear
    .add({ t0: T0(7), from: { pos: [-6, -4, 42], look: [4, -14, 0] }, to: { pos: [22, -60, 62], look: [10, -66, 0] }, ease: ease.inOut, push: 0.05, drift: 0.25 })
  // S8 tower beside the cutaway
    .add({ t0: T0(8), from: { pos: [140, -8, 105], look: [44, -40, 0] }, to: { pos: [70, -66, 70], look: [52, -48, 0] }, ease: ease.linear, push: 0.05, drift: 0.3 })
  // S9 crowded rooms, haze
    .add({ t0: T0(9), from: { pos: [-32, -38, 15], look: [-24, -44, -3] }, to: { pos: [20, -45, 13], look: [28, -48, -3] }, push: 0, drift: 0.15 })
  // S10-S11 caps pop on the surface, then descend with the shafts
    .add({ t0: T0(10), from: { pos: [4, 7, 15], look: [8, -1, -2] }, to: { pos: [14, -56, 44], look: [10, -46, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
  // S12 follow the bucket down the well
  dir.follow(T0(12), (t, u) => { const y = bucket.position.y; return { pos: [WELLX + 6.5 + Math.sin(u * 3) * 1.5, y + 2.6, 9 - u * 2], look: [WELLX, y - 1.2, 0] }; });
  // S13 two thermometers: surface vs underground
  dir.add({ t0: T0(13), from: { pos: [34, 1, 27], look: [9, -3.5, -2] }, to: { pos: [-14, -3, 22], look: [3, -4.5, -2] }, ease: ease.linear, push: 0.05, drift: 0.2 })
  // S14 sheep down the entrance ramp into the stables
    .add({ t0: T0(14), from: { pos: [-64, 3, 15], look: [-52, -2, 0] }, to: { pos: [-38, -4.5, 12], look: [-36, -6.5, -2] }, push: 0, drift: 0.15 });
  // S15-S16 dive along level 0 to the door, then watch the wheel roll shut
  dir.follow(T0(15), t => {
    const k = prog(t, T0(15), 2.4, ease.inOut), d = prog(t, T0(15) + 1.9, 1.8, ease.inOut);
    const x = lerp(44, -26, k);
    const p = [lerp(x, -36.8 + Math.sin((t - T0(16)) * 0.5) * 1.2, d), lerp(y0 + 2.2, y0 + 2.4, d), lerp(6.5, 7.2 - (t - T0(16)) * 0.15, d)];
    const l = [lerp(x - 9, -37.6, d), lerp(y0 + 0.8, y0 + 0.7, d), lerp(-3, -1.5, d)];
    return { pos: p, look: l };
  });
  // S17 Gus
  dir.add({ t0: T0(17), from: { pos: [-50, y0 + 2.6, 6.5], look: [-42, y0 + 0.6, -1] }, to: { pos: [-38.6, y0 + 1.1, 3.0], look: [-40.9, y0 + 0.5, -1] }, ease: ease.linear, push: 0, drift: 0.45 });
  // S18 race along the tunnel to the second city
  dir.follow(T0(18), (t, u) => {
    const fx = tunnel.x0 + (tunnel.k ?? 0) * (tunnel.x1 - tunnel.x0), e = prog(t, T1(18) - 1.6, 1.4, ease.inOut);
    return { pos: [lerp(fx - 8, CX + 20, e), lerp(yF(3) + 2.6, -20, e), lerp(15, 58, e)], look: [lerp(fx - 5, CX + 26, e), lerp(yF(3) + 0.6, -26, e), lerp(-3, 0, e)] };
  });
  // S19 the 1963 wall
  dir.add({ t0: T0(19), from: { pos: [8, 3, 15], look: [22, -1.5, -3] }, to: { pos: [31, -1.6, 6.5], look: [27, -2.6, -3] }, ease: ease.linear, push: 0, drift: 0.3 });
  // S20-S21 golden reveal: wide cutaway, then sweep up to Gus on a shaft cap
  dir.follow(T0(20), t => {
    const c = shafts[2].cap.position;
    const a = prog(t, T0(20), 3.4, ease.inOut), b = prog(t, T0(21) - 0.9, T1(21) - T0(21) + 0.7, ease.inOut);
    const ang = lerp(-0.55, 0.25, a) + b * 0.5;
    const r0 = lerp(175, 140, a);
    const wide = [Math.sin(ang) * r0, lerp(-14, 6, a), Math.cos(ang) * r0], wl = [0, lerp(-46, -36, a), 0];
    const close = [c.x + 2.4 + Math.sin(t * 0.8) * 0.4, 1.9, c.z + 4.2], cl = [c.x + 0.2, 1.2, c.z + 0.6];
    return { pos: wide.map((v, i) => lerp(v, close[i], b)), look: wl.map((v, i) => lerp(v, cl[i], b)) };
  });
  const occ = [...faceMeshes, ...houses.flatMap(h => h.children)];
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from || s.to.look[1] < 0) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); if (!kit.isClear(occ, p, l, 2)) console.error(`derinkuyu: shot ${i} blocked at u=${u}`); } });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(10), w85, T0(8) + 0.4, w50, wWell, w500, T0(15), wKm, wSixty, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.6, type: 'thud' }, { t: wRoll + 1.35, type: 'thud' }, { t: wKnock + 0.2, type: 'thud' }, { t: w85 + 0.2, type: 'ding' }, { t: wWell + 0.1, type: 'ding' });
  for (let k = 0; k < 4; k++) sfx.push({ t: T0(17) + 1.4 + k * 0.45, type: 'pop' });

  console.error(`derinkuyu: ${holes.length} holes, ${dwellers.length} dwellers, ${sliceLists.reduce((a, l) => a + l.length, 0)} face slices`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

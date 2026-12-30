// Bonneville fish ladder: getting salmon past a dam. River-rush hook with a salmon run, the dam rises (1938), naive steep chute
// (fish washed back), staircase of pools (~1 ft per step), rest-then-hop, ~60 ft total rise, entrance easy to miss beside the
// spillway, attraction water, fish file in, underwater openings + vertical slots, counting window (since 1938), Gus's
// arrivals card "MR SALMON" and every fish turns, well over a million fish, golden reveal, Gus on the ladder wall.
// One block per script sentence (T0(i) = sentence start). World: river flows to +x, dam at x = 0, ladder on the +z bank.
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, rnd, speckTex, instYXZ, withFollow, placeHud, headPivot, softWaterTex, streakTex, fishGeometry, cardTex, counterTex, formworkTex, plankTex, worldMat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const between = (t, a, b) => t >= a && t < b;
  const hash = (n, s) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

  const SN = { hook: 0, run: 1, dam: 2, chute: 3, fast: 4, stairs: 5, foot: 6, rest: 7, rise: 8, miss: 9, twist: 10, find: 11, slots: 12, window: 13, count: 14, gag1: 15, gag2: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- word times ----------------
  const wn = {
    salmon0: wAt(/^salmon/i, 0, 2.0), spawn: wAt(/^spawn/i, 1, T1(1) - 0.6),
    n1938: wAt(/^(1938|nineteen)/i, 2, T0(2) + 0.6), concrete: wAt(/^concrete/i, 2, T1(2) - 1.4),
    steep: wAt(/^steep/i, 3, T0(3) + 1.6), chuteW: wAt(/^(chute|shoot)/i, 3, T0(3) + 1.9),
    fast: wAt(/^fast/i, 4, T0(4) + 2.0), washed: wAt(/^washed/i, 4, T1(4) - 0.6),
    stairs: wAt(/^staircase/i, 5, T1(5) - 1.2),
    foot: wAt(/^foot/i, 6, T0(6) + 1.3), spill: wAt(/^spilling/i, 6, T1(6) - 1.0),
    rests: wAt(/^rests/i, 7, T0(7) + 0.5), bursts: wAt(/^bursts/i, 7, T0(7) + 2.0),
    sixty: wAt(/^(60|sixty)/i, 8, T0(8) + 1.8), lake: wAt(/^lake/i, 8, T1(8) - 0.8),
    miss: wAt(/^miss/i, 9, T0(9) + 1.8), spillway: wAt(/^spillway/i, 9, T1(9) - 0.7),
    strongest: wAt(/^strongest/i, 10, T0(10) + 1.6), attraction: wAt(/^attraction/i, 10, T0(10) + 3.2),
    find: wAt(/^find/i, 11, T0(11) + 0.6), file: wAt(/^file/i, 11, T1(11) - 1.2),
    jump: wAt(/^jump/i, 12, T0(12) + 0.8), openings: wAt(/^openings/i, 12, T0(12) + 2.4), slotsW: wAt(/^slots/i, 12, T1(12) - 1.3),
    windowW: wAt(/^window/i, 13, T1(13) - 0.5),
    counting: wAt(/^counting/i, 14, T0(14) + 0.6), c1938: wAt(/^(1938|nineteen)/i, 14, T1(14) - 1.2),
    card: wAt(/^card/i, 15, T0(15) + 2.3), mister: wAt(/^(mr|mister)/i, 15, T1(15) - 0.9),
    turns: wAt(/^turns/i, 16, T0(16) + 1.5), him: wAt(/^him/i, 16, T1(16) - 0.4),
    million: wAt(/^million/i, 17, T0(17) + 2.6),
  };

  // ---------------- layout constants (metres) ----------------
  const PL = 4, DY = 0.45, NP = 40, RES = 18, DAMH = 21, WT = 0.5;
  const WL = k => DY * k;                           // water level of pool k (k = 0 entrance at river level, 39 = top)
  const FLOOR = k => WL(k) - 1.8;
  const CREST = k => WL(k + 1) - 0.15;              // weir between pool k and k+1
  const LANE = [{ z0: 35.5, z1: 42.0, zi0: 36.0, zi1: 41.5, zc: 38.75 }, { z0: 42.0, z1: 48.5, zi0: 42.5, zi1: 48.0, zc: 45.25 }];
  const laneOf = k => (k < 20 ? 0 : 1);
  const poolX = k => (k < 20 ? [8 + PL * k, 12 + PL * k] : [88 - PL * (k - 19), 88 - PL * (k - 20)]);
  const CUT = [4, 5, 6, 7];                         // cutaway pools (river wall removable)
  const KW = 33;                                    // counting-window pool
  const [WX0, WX1] = poolX(KW);
  const RF = FLOOR(KW) - 0.1, RH = 3.05, DT = RF + 0.8;   // counting room floor, height, desk top
  const ROOM = { x0: 30.5, x1: 37.5, z0: 48.5, z1: 55.5 };
  const GS = 0.4, GS2 = 0.5;
  const GEND = V3(66, WL(25) + 0.7, 42.25);        // Gus's final perch: top of the upper lane's river wall, pool 25

  const ENT = V3(10, 0, 35.5);                      // entrance notch (pool 0, river wall)
  const occB = [];                                  // camera no-go boxes [x0,y0,z0,x1,y1,z1, visFn?, name?]

  // ---------------- materials ----------------
  const tex = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; };
  const concT = speckTex(21, '#ffffff', 700, 0.05, 128);
  const formT = formworkTex(21);
  const concMat = worldMat(formT, 4.8, { color: 0xd9d3c7 });
  const concDark = worldMat(formT, 4.8, { color: 0xa3a69d });
  const waterT = softWaterTex(7, 0.15); waterT.repeat.set(120, 32);
  const riverMat = new THREE.MeshStandardMaterial({ map: waterT, color: 0x6aa7bb, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.74 });
  const resT = softWaterTex(8, 0.14); resT.repeat.set(120, 34);
  const resMat = new THREE.MeshStandardMaterial({ map: resT, color: 0x6aa7bb, roughness: 0.35, metalness: 0.05 });
  const poolT = softWaterTex(9, 0.15); poolT.repeat.set(1.2, 1.2);
  const poolMat = new THREE.MeshStandardMaterial({ map: poolT, color: 0x66aab4, roughness: 0.3, transparent: true, opacity: 0.6, depthWrite: false });
  const spillT = streakTex(4, 0.2);
  const spillMat = new THREE.MeshStandardMaterial({ map: spillT, color: 0xeaf6f8, roughness: 0.3, transparent: true, opacity: 0.88 });
  const chuteT = streakTex(5, 0.32); chuteT.repeat.set(2, 3);
  const chuteWMat = new THREE.MeshStandardMaterial({ map: chuteT, color: 0xdff0f4, roughness: 0.3, transparent: true, opacity: 0.92 });
  const damSpillT = streakTex(6, 0.2); damSpillT.repeat.set(14, 2);
  const damSpillMat = new THREE.MeshStandardMaterial({ map: damSpillT, color: 0xe8f4f6, roughness: 0.3 });
  const volMat = new THREE.MeshStandardMaterial({ color: 0x3f8f9c, roughness: 0.2, transparent: true, opacity: 0.38, depthWrite: false });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xf2f8f9, roughness: 0.6, transparent: true, opacity: 0.75, depthWrite: false });
  const fishMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, flatShading: true });

  // ---------------- terrain: river, banks, gorge ----------------
  const riverBed = new THREE.Mesh(new THREE.PlaneGeometry(1400, 420), new THREE.MeshStandardMaterial({ color: 0x46646a, roughness: 1 }));
  riverBed.rotation.x = -Math.PI / 2; riverBed.position.set(0, -3, -60); scene.add(riverBed);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(705, 186), riverMat);
  river.rotation.x = -Math.PI / 2; river.position.set(-5 + 705 / 2, 0, (35.5 - 150) / 2); river.receiveShadow = true; scene.add(river);
  const reservoir = new THREE.Mesh(new THREE.PlaneGeometry(700, 200), resMat);
  reservoir.rotation.x = -Math.PI / 2; reservoir.position.set(-5 - 350, 0, (49.5 - 150) / 2); reservoir.receiveShadow = true; scene.add(reservoir);
  const grassT = speckTex(11, '#8fae6a', 1800, 0.05); grassT.repeat.set(160, 60);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassT, roughness: 1 });
  const landBox = (x0, x1, z0, z1, y1, mat = grassMat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 + 3, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y1 - 3) / 2, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); occB.push([x0, -5, z0, x1, y1 + 0.4, z1, null, 'land']); return m; };
  landBox(5, 700, 48.5, 130, 1);
  landBox(88.5, 700, 35.5, 48.5, 1);
  landBox(5, 7.5, 35.5, 42, 1);
  landBox(-700, -5, 49.5, 200, 20.5);
  landBox(-700, 700, -175, -150, 1.5);
  // near-bank promenade + road
  const roadT = speckTex(12, '#8c8a86', 900, 0.05); roadT.repeat.set(160, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(695, 7), new THREE.MeshStandardMaterial({ map: roadT, roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(5 + 695 / 2, 1.02, 62); road.receiveShadow = true; scene.add(road);
  for (let x = 12; x < 700; x += 9) kit.box(scene, [4, 0.03, 0.25], 0xf4f1e6, [x, 1.03, 62]);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(95, 3), new THREE.MeshStandardMaterial({ color: 0xcfc7b6, roughness: 1 }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(8 + 95 / 2, 1.02, 51); walk.receiveShadow = true; scene.add(walk);
  // gorge: basalt cliffs on the far bank, forested ridges behind the near bank
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x77695c, roughness: 1, flatShading: true });
  const cliffMat2 = new THREE.MeshStandardMaterial({ color: 0x6a5f55, roughness: 1, flatShading: true });
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x5f8a55, roughness: 1, flatShading: true });
  const ridgeMat2 = new THREE.MeshStandardMaterial({ color: 0x6e9660, roughness: 1, flatShading: true });
  const rC = rng(91);
  for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 2 ? cliffMat : cliffMat2); m.scale.set(60 + rC() * 50, 70 + rC() * 80, 34 + rC() * 20); m.position.set(-700 + n * 66 + rC() * 20, -8, -205 - rC() * 30); scene.add(m);
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), ridgeMat); cap.scale.set(m.scale.x * 0.8, m.scale.y * 0.25, m.scale.z * 0.8); cap.position.set(m.position.x, m.position.y + m.scale.y * 0.86, m.position.z - 6); scene.add(cap); }
  for (let n = 0; n < 20; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 2 ? ridgeMat : ridgeMat2); m.scale.set(70 + rC() * 60, 50 + rC() * 70, 40 + rC() * 20); m.position.set(-700 + n * 72 + rC() * 20, -6, 175 + rC() * 40); scene.add(m); }
  // clouds (soft low-poly puffs) drifting across the gorge sky
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false });
  const clouds = [], rCl = rng(77);
  for (let n = 0; n < 34; n++) { const g = new THREE.Group(); const m = 3 + Math.floor(rCl() * 3); for (let k = 0; k < m; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); b.scale.set(9 + rCl() * 8, 5 + rCl() * 4, 7 + rCl() * 5); b.position.set((k - m / 2) * 9 + rCl() * 4, rCl() * 3, rCl() * 6); g.add(b); } g.position.set(-500 + rCl() * 1100, 85 + rCl() * 70, -330 + rCl() * 640); g.rotation.y = rCl() * 3; scene.add(g); clouds.push({ g, x0: g.position.x }); }
  // trees
  const rT = rng(5);
  const treeAt = (x, z, s, y = 1) => { kit.tree(scene, [x, y, z], s); occB.push([x - 1.4 * s, -1, z - 1.4 * s, x + 1.4 * s, y + 3.6 * s, z + 1.4 * s, null, 'tree']); };
  for (let n = 0; n < 90; n++) treeAt(10 + rT() * 640, 76 + rT() * 40, 1.8 + rT() * 1.6);
  for (let n = 0; n < 130; n++) treeAt(96 + rT() * 520, 38.5 + rT() * 9, 1.6 + rT() * 1.4);
  for (let n = 0; n < 40; n++) treeAt(-600 + rT() * 590, 58 + rT() * 70, 1.8 + rT() * 1.4, 20.5);
  for (let n = 0; n < 50; n++) treeAt(-650 + rT() * 1300, -158 - rT() * 14, 1.6 + rT() * 1.2, 1.5);
  // bank boulders (hook parallax)
  const rB = rng(17), rockL = [];
  for (let n = 0; n < 320; n++) { const x = 92 + rB() * 520, s = 0.6 + rB() * 1.4; rockL.push({ p: [x, 0.15 + s * 0.2, 34.2 + rB() * 3.0], s: [s * 1.3, s, s], ry: rB() * 3, c: rB() > 0.5 ? 0x7c776f : 0x8e877c }); }
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), rockL, true, new THREE.IcosahedronGeometry(0.8, 0));
  // cars on the road, visitors on the promenade
  const cars = [];
  for (let n = 0; n < 7; n++) { const c = kit.car(scene, [0, 1, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47][n]); cars.push({ c, x0: 40 + n * 85, dir: n % 2 ? 1 : -1, v: 9 + (n % 3) * 2 }); }
  const visitors = [];
  for (let n = 0; n < 9; n++) { const p = kit.person(scene, [0, 1, 0]); p.children[0].material = kit.mat([0x4f6f8f, 0x8a5a4a, 0x6f8a5a, 0xc0705a, 0x5a5a6a][n % 5]); visitors.push({ p, x0: [12, 20, 44, 52, 60, 68, 76, 84, 92][n], ph: n * 1.7 }); }

  // ---------------- dam: blocks rise in sequence along the river ----------------
  const damG = new THREE.Group(); scene.add(damG);
  const damParts = [];   // {g, d} d = delay
  const riseGroup = (d) => { const g = new THREE.Group(); damG.add(g); damParts.push({ g, d }); return g; };
  const bx = (g, mat, x0, x1, y0, y1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x5e6a72, roughness: 0.7, metalness: 0.3 });
  // spillway bays (z -110..-8): pier, gate, sloped spill face
  const SPZ0 = -110, SPZ1 = -8, NBAY = 9, BAYW = (SPZ1 - SPZ0) / NBAY;
  const SPL = Math.hypot(15, 19), SPA = Math.atan2(19, 15);
  for (let b = 0; b < NBAY; b++) {
    const z0 = SPZ0 + b * BAYW, z1 = z0 + BAYW, g = riseGroup(0.12 * b);
    bx(g, concMat, -5, 5, -3, 17, z0, z1);
    bx(g, concMat, -5, 6, -3, 25, z0, z0 + 1.6);                 // pier
    bx(g, steelMat, -1.0, 0.2, 17, 22, z0 + 1.6, z1);             // gate (partly open below)
    bx(g, concMat, -5, 6, 23.6, 25, z0, z1);                      // deck
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(SPL, 2.4, BAYW), concMat); ramp.position.set(5 + 7.5 + Math.sin(SPA) * 1.0, 9.5 - Math.cos(SPA) * 1.0, (z0 + z1) / 2); ramp.rotation.z = -SPA; ramp.castShadow = ramp.receiveShadow = true; g.add(ramp);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SPL, BAYW - 1.6), damSpillMat); sheet.rotation.x = -Math.PI / 2; const sg = new THREE.Group(); sg.position.set(5 + 7.5 + 0.06, 9.5 + 0.12, (z0 + 1.6 + z1) / 2); sg.rotation.z = -SPA; sg.add(sheet); g.add(sg); sg.userData.spill = true;
  }
  occB.push([-5, -5, SPZ0, 6, 25.5, SPZ1, () => damG.visible, 'dam']);
  occB.push([5, -5, SPZ0, 21, 19.5, SPZ1, () => damG.visible, 'spillface', p => p.y < 19 - (p.x - 5) * 19 / 15 + 1.0]);
  // powerhouse (z -8..30)
  const ph = riseGroup(1.2);
  const PHZ = 18;
  bx(ph, concMat, -5, 5, -3, DAMH, SPZ1, PHZ);
  bx(ph, concMat, 5, 24, -3, 14, SPZ1, PHZ);
  bx(ph, new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.9 }), 5, 24.4, 14, 15, SPZ1, PHZ);
  for (let z = SPZ1 + 2; z < PHZ - 1; z += 3.2) bx(ph, new THREE.MeshStandardMaterial({ color: 0x4a5c66, roughness: 0.4 }), 24.0, 24.15, 6, 12, z, z + 1.8);
  for (let z = SPZ1 + 3; z < PHZ - 1; z += 6.5) bx(ph, steelMat, 17, 19, 15, 17.5, z, z + 3.5);
  occB.push([-5, -5, SPZ1, 24.8, 22, PHZ, () => damG.visible, 'powerhouse']);
  // abutment on the ladder bank (with the exit-channel notch z 42..48.5)
  const ab = riseGroup(1.4);
  bx(ab, concMat, -5, 5, -3, DAMH, PHZ, 42);
  bx(ab, concMat, -5, 5, -3, DAMH, 48.5, 130);
  bx(ab, concMat, -5, 5, -3, RES - 1.8, 42, 48.5);
  occB.push([-5, -5, PHZ, 5, DAMH + 0.4, 130, () => damG.visible, 'abutment']);
  const damK = t => t < T0(SN.dam) ? 0 : 1;
  const damPartK = (t, d) => prog(t, wn.n1938 - 0.3 + d * 0.9, 1.3, ease.out);
  const RY = t => t < T0(SN.dam) ? 0 : lerp(0, RES, prog(t, wn.concrete - 0.6, 2.8, ease.inOut));
  // spill foam particles at the spillway toe + powerhouse boil
  const NFM = 170, foamIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), foamMat, NFM); foamIM.frustumCulled = false; scene.add(foamIM);
  const foamP = Array.from({ length: NFM }, (_, n) => ({ x: n < 130 ? 21 + hash(n, 1) * 26 : 24.5 + hash(n, 1) * 9, z: n < 130 ? SPZ0 + 2 + hash(n, 2) * (SPZ1 - SPZ0 - 4) : SPZ1 + 1 + hash(n, 2) * 24, s: 0.8 + hash(n, 3) * 1.6, ph: hash(n, 4) * 6 }));

  // ---------------- the naive chute (S3-S4) ----------------
  const chuteG = new THREE.Group(); scene.add(chuteG);
  const CH = { top: V3(5, RES + 0.6, 0), bot: V3(32, 0, 0) };
  const CHL = Math.hypot(CH.bot.x - CH.top.x, CH.top.y - CH.bot.y), CHA = Math.atan2(CH.top.y - CH.bot.y, CH.bot.x - CH.top.x);
  { const pv = new THREE.Group(); pv.position.set((CH.top.x + CH.bot.x) / 2, (CH.top.y + CH.bot.y) / 2, LANE[0].zc); pv.rotation.z = -CHA; chuteG.add(pv);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(CHL + 1, 0.6, 6.5), concMat); fl.position.y = -0.35; fl.castShadow = fl.receiveShadow = true; pv.add(fl);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(CHL + 1, 1.4, 0.4), concMat); w.position.set(0, 0.5, s * 3.05); w.castShadow = true; pv.add(w); }
    const wsh = new THREE.Mesh(new THREE.PlaneGeometry(CHL + 1, 5.7), chuteWMat); wsh.rotation.x = -Math.PI / 2; wsh.position.y = 0.1; pv.add(wsh);
    // support piers under the chute
    for (let k = 1; k < 6; k++) { const x = lerp(CH.top.x, CH.bot.x, k / 6), y = lerp(CH.top.y, CH.bot.y, k / 6); bx(chuteG, concDark, x - 0.5, x + 0.5, -3, y - 0.6, LANE[0].zc - 2.5, LANE[0].zc + 2.5); } }
  const chuteAt = (s, lat = 0, up = 0.35) => { const d = V3(CH.top.x - CH.bot.x, CH.top.y - CH.bot.y, 0).normalize(); const nrm = V3(d.y, -d.x, 0); return V3(lerp(CH.bot.x, CH.top.x, s), lerp(CH.bot.y, CH.top.y, s), LANE[0].zc + lat).addScaledVector(nrm, up); };
  occB.push([4, -5, 35, 33, RES + 2.5, 42.5, () => chuteG.visible, 'chute', p => p.y < lerp(RES + 1.8, 1.4, clamp((p.x - 5) / 27))]);
  const chuteK = t => (t < T0(SN.chute) || t >= T0(SN.stairs) + 0.6) ? 0 : prog(t, wn.steep - 0.5, 0.9, ease.out) * (1 - prog(t, T0(SN.stairs) - 0.05, 0.6, ease.in));

  // ---------------- the ladder (instanced, pops in pool by pool) ----------------
  const ladG = new THREE.Group(); scene.add(ladG);
  const conc = [], pools = [], sheets = [], foams = [];   // instance lists, each item has .k (pool) for the pop
  const B = (k, x0, x1, y0, y1, z0, z1, c) => conc.push({ k, p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], s: [x1 - x0, Math.max(0.01, y1 - y0), z1 - z0], c: c ?? 0xdcd6ca });
  const special = new THREE.Group(); ladG.add(special);       // cut walls, special weir, window walls
  const spB = (k, x0, x1, y0, y1, z0, z1, mat = concMat) => { const m = bx(special, mat, x0, x1, y0, y1, z0, z1); m.userData.k = k; return m; };
  const cutWalls = [];
  for (let k = 0; k < NP; k++) {
    const [xa, xb] = poolX(k), L = LANE[laneOf(k)], top = WL(k) + 0.7;
    B(k, xa, xb, -3, FLOOR(k), L.z0, L.z1, 0xb5b1a6);                         // fill + floor
    // river-side wall
    let rTop = top, lTop = top;
    if (k === 20) rTop = CREST(19);
    if (k === 19) lTop = CREST(19);
    if (k === 0) { B(k, xa, 9, FLOOR(k), top, L.z0, L.z0 + WT); B(k, 11, xb, FLOOR(k), top, L.z0, L.z0 + WT); B(k, 9, 11, 0.35, top, L.z0, L.z0 + WT); }
    else if (CUT.includes(k)) { cutWalls.push(spB(k, xa, xb, FLOOR(k), rTop, L.z0, L.z0 + WT)); }
    else B(k, xa, xb, FLOOR(k), rTop, L.z0, L.z0 + WT);
    // land-side wall (window pool: glass between)
    if (k === KW) { spB(k, xa, xb, FLOOR(k), RF + 0.25, L.z1 - WT, L.z1); spB(k, xa, xb, WL(k) + 0.45, lTop, L.z1 - WT, L.z1); }
    else B(k, xa, xb, FLOOR(k), lTop, L.z1 - WT, L.z1);
    // weir to the next pool upstream
    if (k < 19) {
      if (k === 5) { /* special weir with orifice + slot, built below */ }
      else B(k, xb - 0.18, xb + 0.18, FLOOR(k), CREST(k), L.zi0, L.zi1);
    } else if (k >= 20) B(k, xa - 0.18, xa + 0.18, FLOOR(k), CREST(k), L.zi0, L.zi1);
    // end walls
    if (k === 0) B(k, 7.5, 8, FLOOR(k), top, L.z0, L.z1);
    if (k === 19 || k === 20) B(k, 88, 88.5, -3, top, L.z0, L.z1);
    // water surface
    const sx0 = xa + 0.18, sx1 = xb - 0.18;
    pools.push({ k, p: [(sx0 + sx1) / 2, WL(k), L.zc], s: [sx1 - sx0, 1, L.zi1 - L.zi0] });
    // spill sheet + foam where the upstream pool pours into this one
    const drop = CREST(k) + 0.08 - WL(k), run = 0.7, ang = Math.atan2(drop, run), len = Math.hypot(drop, run);
    if (k < 19) { sheets.push({ k, p: [xb - run / 2, WL(k) + drop / 2, L.zc], s: [len, 0.05, L.zi1 - L.zi0 - 0.1], rz: -ang }); foams.push({ k, p: [xb - 1.0, WL(k) + 0.02, L.zc], s: [1.1, 0.04, L.zi1 - L.zi0 - 0.3] }); }
    else if (k === 19) { sheets.push({ k, p: [86, WL(k) + drop / 2, 42 - run / 2], s: [len, 0.05, 3.6], rz: ang, ry: Math.PI / 2 }); foams.push({ k, p: [86, WL(k) + 0.02, 40.9], s: [3.6, 0.04, 1.0] }); }
    else { sheets.push({ k, p: [xa + run / 2, WL(k) + drop / 2, L.zc], s: [len, 0.05, L.zi1 - L.zi0 - 0.1], rz: ang }); foams.push({ k, p: [xa + 1.0, WL(k) + 0.02, L.zc], s: [1.1, 0.04, L.zi1 - L.zi0 - 0.3] }); }
  }
  // exit channel through the abutment (pool "40" at reservoir level)
  B(39, -5, 8, -3, RES - 1.8, 42, 48.5, 0xb5b1a6);
  B(39, -5, 8, RES - 1.8, RES + 0.7, 42, 42.5); B(39, -5, 8, RES - 1.8, RES + 0.7, 48, 48.5);
  B(39, 7.82, 8.18, RES - 1.8, CREST(39), 42.5, 48);
  pools.push({ k: 39, p: [1.5, RES, 45.25], s: [13, 1, 5.5] });
  // special weir between pools 5 and 6: square underwater opening + vertical slot
  { const xw = poolX(5)[1], L = LANE[0], f = FLOOR(5), c = CREST(5);
    const O = { y0: FLOOR(6) + 0.15, y1: FLOOR(6) + 1.05, z0: 37.6, z1: 38.6 }, SL = { z0: 40.35, z1: 40.85 };
    spB(5, xw - 0.18, xw + 0.18, f, O.y0, L.zi0, SL.z0); spB(5, xw - 0.18, xw + 0.18, O.y1, c, L.zi0, SL.z0);
    spB(5, xw - 0.18, xw + 0.18, O.y0, O.y1, L.zi0, O.z0); spB(5, xw - 0.18, xw + 0.18, O.y0, O.y1, O.z1, SL.z0);
    spB(5, xw - 0.18, xw + 0.18, f, c, SL.z1, L.zi1);
    // glow frames for the reveal
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0 });
    const ring = (y0, y1, z0, z1) => { const g = new THREE.Group(); const t = 0.07; for (const [a, b2, c2, d] of [[y0, y0 + t, z0, z1], [y1 - t, y1, z0, z1], [y0, y1, z0, z0 + t], [y0, y1, z1 - t, z1]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, b2 - a, d - c2), glowMat); m.position.set(xw, (a + b2) / 2, (c2 + d) / 2); g.add(m); } special.add(g); return g; };
    ring(O.y0, O.y1, O.z0, O.z1); ring(f + 0.05, c, SL.z0, SL.z1);
    special.userData.glow = glowMat; special.userData.O = O; special.userData.SL = SL; special.userData.xw = xw;
  }
  // counting room: support tower + room shell (open interior), glass in the ladder wall
  const roomG = new THREE.Group(); ladG.add(roomG);
  const roomMat = worldMat(formT, 3.0, { color: 0xe2ddd2 });
  const roomIn = new THREE.MeshStandardMaterial({ color: 0xcfc9bb, roughness: 0.95 });
  bx(roomG, concMat, ROOM.x0, ROOM.x1, 1, RF, ROOM.z0, ROOM.z1);                                  // tower
  bx(roomG, worldMat(plankTex(22), 2.5, { color: 0xffffff }), ROOM.x0, ROOM.x1, RF, RF + 0.08, ROOM.z0, ROOM.z1);  // floor
  bx(roomG, roomMat, ROOM.x0, ROOM.x1, RF + RH, RF + RH + 0.3, ROOM.z0 - 0.1, ROOM.z1 + 0.1);     // roof
  bx(roomG, roomMat, ROOM.x0, ROOM.x1, RF, RF + RH, ROOM.z1 - 0.25, ROOM.z1);                     // back wall
  bx(roomG, roomMat, ROOM.x0, ROOM.x0 + 0.25, RF, RF + RH, ROOM.z0, ROOM.z1);                     // side walls
  bx(roomG, roomMat, ROOM.x1 - 0.25, ROOM.x1, RF, RF + RH, ROOM.z0, ROOM.z1);
  bx(roomG, roomMat, ROOM.x0, ROOM.x1, WL(32) + 0.6, RF + RH, ROOM.z0, ROOM.z0 + 0.15);           // strip above the glass
  // inner faces (lighter) + exterior windows
  for (const z of [ROOM.z1 - 0.26]) bx(roomG, roomIn, ROOM.x0 + 0.3, ROOM.x1 - 0.3, RF + 0.1, RF + RH - 0.05, z - 0.01, z);
  const winMatX = new THREE.MeshStandardMaterial({ color: 0x46606e, roughness: 0.3 });
  bx(roomG, winMatX, ROOM.x0 + 1.5, ROOM.x1 - 1.5, RF + 1.0, RF + 2.3, ROOM.z1, ROOM.z1 + 0.06);
  bx(roomG, new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: 0.9 }), 36.2, 37.2, 1, 3.3, ROOM.z1, ROOM.z1 + 0.06);  // tower door
  const glass = new THREE.Mesh(new THREE.BoxGeometry(WX1 - WX0 - 0.1, WL(KW) + 0.45 - (RF + 0.25), 0.1), new THREE.MeshStandardMaterial({ color: 0xbfe6ee, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }));
  glass.position.set((WX0 + WX1) / 2, (RF + 0.25 + WL(KW) + 0.45) / 2, 48.25); roomG.add(glass);
  // desk, stool, counter, display, lamp
  const desk = bx(roomG, new THREE.MeshStandardMaterial({ color: 0x9a7a58, roughness: 0.9 }), 30.8, 37.2, DT - 0.08, DT, 48.65, 49.65);
  for (const x of [31.0, 37.0]) bx(roomG, new THREE.MeshStandardMaterial({ color: 0x6a5a4a }), x - 0.06, x + 0.06, RF, DT - 0.08, 49.0, 49.12);
  const counter = kit.person(roomG, [31.9, RF - 0.42, 50.25]); counter.children[0].material = kit.mat(0x3f6f8f);
  bx(roomG, new THREE.MeshStandardMaterial({ color: 0x444444 }), 31.65, 32.15, RF, RF + 0.48, 50.05, 50.5);   // stool
  // room props: filing cabinets, a plant, a bar chart board, a wall clock, a second stool
  bx(roomG, new THREE.MeshStandardMaterial({ color: 0x7f8c96, roughness: 0.6 }), 30.8, 31.5, RF, RF + 1.3, 53.2, 55.2);
  bx(roomG, new THREE.MeshStandardMaterial({ color: 0x8f9ca6, roughness: 0.6 }), 36.5, 37.2, RF, RF + 1.0, 52.4, 53.6);
  { const pot = bx(roomG, new THREE.MeshStandardMaterial({ color: 0xc07050 }), 36.55, 37.05, RF, RF + 0.45, 54.3, 54.8); const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0x5a9a4a, flatShading: true })); pl.position.set(36.8, RF + 0.85, 54.55); roomG.add(pl); }
  { const bd = bx(roomG, new THREE.MeshStandardMaterial({ color: 0xf6f4ee }), 30.76, 30.82, RF + 1.2, RF + 2.4, 50.6, 52.6); [0.35, 0.6, 0.45, 0.8, 0.95].forEach((h, i) => bx(roomG, new THREE.MeshStandardMaterial({ color: [0x4f8fd6, 0x6cc3a0, 0xf2c14e, 0xe86a5c, 0x4f8fd6][i] }), 30.83, 30.86, RF + 1.35, RF + 1.35 + h, 50.85 + i * 0.35, 51.1 + i * 0.35)); }
  { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0xffffff })); ck.rotation.z = Math.PI / 2; ck.position.set(37.2, RF + 2.4, 51.2); roomG.add(ck); }


  const clicker = new THREE.Group(); clicker.position.set(32.15, DT + 0.12, 49.45); roomG.add(clicker);
  kit.box(clicker, [0.16, 0.08, 0.12], 0xc8ccd0, [0, 0, 0]);
  const clickBtn = kit.box(clicker, [0.05, 0.05, 0.05], 0xd04a3a, [0.02, 0.08, 0]);
  const cTex = counterTex(); cTex.userData.set(0);
  const disp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.12), [0, 0, 0, 0, 1, 0].map(i => i ? new THREE.MeshBasicMaterial({ map: cTex }) : new THREE.MeshStandardMaterial({ color: 0x2a3034 })));
  disp.position.set(32.9, DT + 0.24, 49.3); disp.rotation.y = -0.2; roomG.add(disp);
  const roomLight = new THREE.PointLight(0xfff0d8, 0, 12, 1.2); roomLight.position.set(34, RF + 2.6, 52); roomG.add(roomLight);
  const lampM = bx(roomG, new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff0d0, emissiveIntensity: 0.8 }), 32.5, 35.5, RF + RH - 0.08, RF + RH - 0.02, 51.5, 52.0);
  occB.push([ROOM.x0 - 0.3, -5, ROOM.z0, ROOM.x1 + 0.3, RF + RH + 0.6, ROOM.z1 + 0.3, null, 'room', p => !(p.x > ROOM.x0 + 0.5 && p.x < ROOM.x1 - 0.5 && p.z > ROOM.z0 + 0.4 && p.z < ROOM.z1 - 0.5 && p.y > RF + 0.4 && p.y < RF + RH - 0.3)]);
  // water volumes (only for the cutaway and the window)
  const vols = new THREE.Group(); ladG.add(vols);
  for (const k of [...CUT, KW]) { const [xa, xb] = poolX(k), L = LANE[laneOf(k)]; const m = new THREE.Mesh(new THREE.BoxGeometry(xb - xa - 0.36, WL(k) - 0.03 - FLOOR(k), L.zi1 - L.zi0), volMat); m.position.set((xa + xb) / 2, (WL(k) - 0.03 + FLOOR(k)) / 2, L.zc); m.userData.k = k; m.renderOrder = 2; vols.add(m); }
  // instanced meshes
  const concIM = instYXZ(ladG, worldMat(formT, 4.8), conc, true);
  const poolIM = instYXZ(ladG, poolMat, pools, false, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  poolIM.renderOrder = 3;
  const sheetIM = instYXZ(ladG, spillMat, sheets, false);
  const lfoamIM = instYXZ(ladG, new THREE.MeshStandardMaterial({ color: 0xf2f8f9, roughness: 0.6, transparent: true, opacity: 0.4, depthWrite: false }), foams, false);
  // pop-in: rewrite instance matrices with a per-pool scale
  const _d = new THREE.Object3D(); _d.rotation.order = 'YXZ';
  const popSet = (im, list, fk, ground = false) => { list.forEach((o, i) => { const k = fk(o.k); _d.position.set(o.p[0], ground ? lerp(-3, o.p[1], Math.min(1, k)) : o.p[1], o.p[2]); _d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); _d.scale.set(o.s[0] * (ground ? 1 : k) + 1e-4, o.s[1] * Math.max(1e-3, k), o.s[2] * (ground ? 1 : k) + 1e-4); _d.updateMatrix(); im.setMatrixAt(i, _d.matrix); }); im.instanceMatrix.needsUpdate = true; };
  const poolPop = (t, k) => t < T0(SN.stairs) ? 0 : prog(t, T0(SN.stairs) + 0.35 + (39 - k) * 0.06, 0.45, ease.back);
  let popDone = -1;
  // ladder no-go volumes (inside a lane below its wall top, and the walls themselves)
  for (let k = 0; k < NP; k++) { const [xa, xb] = poolX(k), L = LANE[laneOf(k)]; occB.push([xa - 0.2, -5, L.z0 - 0.2, xb + 0.2, WL(k) + 0.9, L.z1 + 0.2, () => ladG.visible, 'ladder' + k, CUT.includes(k) ? (p => !(cutOn && p.z < L.z0 + WT + 0.3 && p.y > FLOOR(k) + 0.2)) : null]); }
  occB.push([-5, -5, 42, 8.2, RES + 0.9, 48.5, () => ladG.visible, 'exit']);
  let cutOn = false;

  // ---------------- fish (one instanced mesh for every salmon) ----------------
  const fishGeo = fishGeometry(mergeGeometries);
  const NFI = 300;
  const fishIM = new THREE.InstancedMesh(fishGeo, fishMat, NFI); fishIM.frustumCulled = false; fishIM.castShadow = false; scene.add(fishIM);
  const _fo = new THREE.Object3D(); _fo.rotation.order = 'YZX';
  let fi = 0;
  const putFish = (p, yaw, pitch = 0, roll = 0, s = 1) => { if (fi >= NFI) return; _fo.position.copy(p); _fo.rotation.set(roll, yaw, pitch); _fo.scale.setScalar(s); _fo.updateMatrix(); fishIM.setMatrixAt(fi++, _fo.matrix); };
  const yawOf = (dx, dz) => Math.atan2(-dz, dx);
  const tint = [0xffffff, 0xf6d2c6, 0xdfe8f0, 0xffc8b8];
  for (let i = 0; i < NFI; i++) fishIM.setColorAt(i, new THREE.Color(tint[i % 4]));
  // river school (hook)
  const NRS = 70, rs = Array.from({ length: NRS }, (_, n) => ({ A: 150 + hash(n, 11) * 190, z: 14 + hash(n, 12) * 19.5, y: -0.06 - hash(n, 13) * 0.14, ph: hash(n, 14) * 6, jump: n % 4 === 0, v: 7.5 + hash(n, 15) * 1.5 }));
  // millers below the dam (S2-S11)
  const NMI = 40, mi = Array.from({ length: NMI }, (_, n) => ({ cx: 24 + hash(n, 21) * 22, cz: -95 + hash(n, 22) * 110, r: 2 + hash(n, 23) * 5, w: (hash(n, 24) > 0.5 ? 1 : -1) * (0.5 + hash(n, 25) * 0.4), ph: hash(n, 26) * 6, y: -0.08 - hash(n, 27) * 0.14, go: n * 0.075 }));
  const millPos = (o, t) => { const a = o.w * t + o.ph; return [V3(o.cx + Math.cos(a) * o.r, o.y, o.cz + Math.sin(a) * o.r), yawOf(-Math.sin(a) * o.w, Math.cos(a) * o.w)]; };
  // ladder climbers
  const NLF = 100, lf = Array.from({ length: NLF }, (_, n) => ({ q0: n * 41.5 / NLF + hash(n, 31) * 0.3, lat: hash(n, 32), ph: hash(n, 33) * 6, v: 0.5 + hash(n, 34) * 0.12 }));
  const restPos = (k, u, lat) => {
    if (k >= 40) return V3(lerp(7.4, -4, u), RES - 0.3, 43.2 + lat * 4.1);
    const [xa, xb] = poolX(k), L = LANE[laneOf(k)], y = WL(k) - 0.3;
    if (k === 19) return V3(lerp(84.6, 87.4, lat), y, lerp(36.8, 40.9, u));
    if (k === 20) return V3(lerp(84.6, 87.4, lat), y, lerp(43.1, 44.2, u)).add(V3(-1.5 * u, 0, 0));
    if (k < 19) return V3(lerp(xa + 0.6, xb - 0.9, u), y, L.zi0 + 0.6 + lat * (L.zi1 - L.zi0 - 1.2));
    return V3(lerp(xb - 0.6, xa + 0.9, u), y, L.zi0 + 0.6 + lat * (L.zi1 - L.zi0 - 1.2));
  };
  const climb = (q, lat, t, ph, hopH = 0.9) => {
    const k = Math.floor(q), f = q - k;
    if (k >= 40) { const p = restPos(40, clamp((q - 40) / 1.6), lat); return { p, yaw: Math.PI, pitch: 0, k }; }
    if (f < 0.74) { const u = f / 0.74, p = restPos(k, u, lat); const p2 = restPos(k, Math.min(1, u + 0.02), lat); p.y += 0.04 * Math.sin(t * 3 + ph); return { p, yaw: yawOf(p2.x - p.x + 1e-4 * (k < 20 ? 1 : -1), p2.z - p.z) + 0.15 * Math.sin(t * 8 + ph), pitch: 0, k }; }
    const v = (f - 0.74) / 0.26, a = restPos(k, 1, lat), b = restPos(k + 1, 0, lat);
    const p = a.clone().lerp(b, v); p.y += hopH * Math.sin(Math.PI * v);
    return { p, yaw: yawOf(b.x - a.x, b.z - a.z), pitch: 1.1 * Math.cos(Math.PI * v) * (hopH > 0.3 ? 1 : 0.2), k };
  };
  // window fish in pool KW
  const NWF = 14, wf = Array.from({ length: NWF }, (_, n) => ({ w: 0.55 + hash(n, 41) * 0.35, ph: hash(n, 42) * 6, y: RF + 0.55 + hash(n, 43) * 1.2, ax: 1.1 + hash(n, 44) * 0.6, az: 0.35 + hash(n, 45) * 0.4, cz: 46.2 + hash(n, 46) * 0.9 }));
  const wfPos = (o, t) => { const a = o.w * t + o.ph; return [V3((WX0 + WX1) / 2 + Math.cos(a) * o.ax, o.y + 0.05 * Math.sin(t * 2 + o.ph), o.cz + Math.sin(a) * o.az), yawOf(-Math.sin(a) * o.ax, Math.cos(a) * o.az)]; };

  // ---------------- attraction jet + entrance marker ----------------
  const NJ = 150, jetIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 0.28), new THREE.MeshBasicMaterial({ color: 0xf4fbfc, transparent: true, opacity: 0.95, depthWrite: false }), NJ); jetIM.frustumCulled = false; scene.add(jetIM);
  const jetP = Array.from({ length: NJ }, (_, n) => ({ a: hash(n, 51), b: hash(n, 52), ph: hash(n, 53) }));
  const jetPlume = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: 0xeef8fa, transparent: true, opacity: 0.5, depthWrite: false })); jetPlume.rotation.x = -Math.PI / 2; scene.add(jetPlume);
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.9, depthWrite: false })); ringM.rotation.x = -Math.PI / 2; ringM.position.set(ENT.x, 0.25, ENT.z - 1.2); scene.add(ringM);

  // ---------------- measuring bars ----------------
  const yel = new THREE.MeshBasicMaterial({ color: 0xffd34a });
  const stepBar = new THREE.Group(); scene.add(stepBar);
  { const x = poolX(25)[0]; const y0 = WL(25) + 0.7, y1 = WL(26) + 0.7;
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, y1 - y0, 0.14), yel); r.position.set(x, (y0 + y1) / 2, 41.85); stepBar.add(r);
    for (const y of [y0, y1]) { const tk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.14), yel); tk.position.set(x + (y === y0 ? 0.55 : -0.55), y, 41.85); stepBar.add(tk); } }
  const riseBar = new THREE.Group(); riseBar.position.set(6.2, 0, 34.6); scene.add(riseBar);
  const riseRod = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1, 0.35).translate(0, 0.5, 0), yel); riseBar.add(riseRod);
  const riseTicks = []; for (const y of [0, RES]) { const tk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.35), yel); tk.position.y = y; riseBar.add(tk); riseTicks.push(tk); }

  // ---------------- Gus + his arrivals card ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const legsG = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
  const cardG = new THREE.Group(); cardG.position.set(0.95, 1.35, 0); gus.add(cardG);
  { const tx = cardTex('MR SALMON');
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: tx })); f.rotation.y = Math.PI / 2; f.position.x = 0.02; cardG.add(f);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: tx })); b.rotation.y = -Math.PI / 2; b.position.x = -0.02; cardG.add(b);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), kit.mat(0x8a6a48)); stick.position.set(0, -0.6, 0); cardG.add(stick); }
  const GG = V3(34.3, DT, 49.15);   // Gus's spot on the desk

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('LET THE SALMON PASS', GRN), 0.35, T0(1), 0, YA, 0.12);
  Hh(lbl('UPSTREAM TO SPAWN', BLU), T0(1) + 0.4, T0(2), 0, YA, 0.12);
  Hh(lbl('1938', YEL), wn.n1938 - 0.1, T0(3), 0, YA, 0.14);
  Hh(lbl('WALL OF CONCRETE', WRM), wn.concrete - 0.1, T0(3), 0, YB, 0.11);
  Hh(lbl('STEEP CHUTE?', WRM), wn.chuteW - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('TOO FAST!', ORG), wn.fast - 0.1, T0(5), 0, YA, 0.13);
  Hh(lbl('WASHED BACK', ORG), wn.washed - 0.1, T0(5), 0, YB, 0.11);
  Hh(lbl('STAIRCASE OF POOLS', GRN), wn.stairs - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('≈ 1 FT PER STEP', YEL), wn.foot - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('WATER SPILLS DOWN', BLU), wn.spill - 0.1, T0(7), 0, YB, 0.11);
  Hh(lbl('REST...', BLU), wn.rests - 0.1, T0(8), 0, YA, 0.13);
  Hh(lbl('HOP!', YEL), wn.bursts - 0.05, T0(8), 0, YB, 0.13);
  Hh(lbl('≈ 60 FT UP', YEL), wn.sixty - 0.1, T0(9), 0, YA, 0.13);
  Hh(lbl('EASY TO MISS', ORG), wn.miss - 0.1, T0(10), 0, YA, 0.13);
  Hh(lbl('FOLLOW THE FLOW', BLU), wn.strongest - 0.1, T0(11), 0, YA, 0.12);
  Hh(lbl('ATTRACTION WATER', WRM), wn.attraction - 0.1, T0(11), 0, YB, 0.11);
  Hh(lbl('FOUND IT!', GRN), wn.find - 0.1, T0(12), 0, YA, 0.13);
  Hh(lbl('NO JUMP NEEDED', GRN), wn.jump - 0.1, wn.openings - 0.15, 0, YA, 0.12);
  Hh(lbl('UNDERWATER OPENINGS', YEL), wn.openings - 0.1, T0(13), 0, YA, 0.11);
  Hh(lbl('+ SLOTS', YEL), wn.slotsW - 0.1, T0(13), 0, YB, 0.12);
  Hh(lbl('VIEWING WINDOW', WRM), wn.windowW - 0.25, T0(14), 0, YA, 0.12);
  Hh(lbl('COUNTED SINCE 1938', YEL), wn.c1938 - 0.1, T0(15), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'All of you?!', [0, 0, 0], 1), wn.him - 0.15, T0(17), -0.25, 0.7, 0.1);
  Hh(lbl('WELL OVER 1,000,000', YEL), wn.million - 0.15, T0(18), 0, YA, 0.11);
  Hh(lbl('IN A BIG YEAR', GRN), wn.million + 0.4, T0(18), 0, YB, 0.11);
  Hh(lbl('BONNEVILLE FISH LADDER'), T0(18) + 0.3, END + 1, 0, 1.3, 0.085);
  Hh(lbl('Columbia River · Oregon & Washington', WRM), T0(18) + 0.8, T0(19), 0, 0.88, 0.065);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- per-frame update: world ----------------
  const focusSun = (x, y, z, o = [90, 160, 110]) => { sun.target.position.set(x, y, z); sun.position.set(x + o[0], y + o[1], z + o[2]); sun.target.updateMatrixWorld(); };
  const roomShot = t => between(t, T0(SN.count), T0(SN.finale));
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = 1300;
    if (t < T0(SN.dam)) focusSun(220, 0, 20); else focusSun(40, 0, 20, t >= T0(SN.reveal) ? [150, 90, 140] : [90, 160, 110]);
    // water textures drift slowly (low contrast)
    clouds.forEach(o => { o.g.position.x = o.x0 + t * 1.5; });
    waterT.offset.set(-t * 0.02, 0); resT.offset.set(-t * 0.004, 0); poolT.offset.set(t * 0.05, t * 0.02);
    spillT.offset.set(0, t * 1.6); chuteT.offset.set(0, t * 3.2); damSpillT.offset.set(0, t * 1.1);
    // dam rises
    damG.visible = t >= T0(SN.dam);
    damParts.forEach(o => { const k = damPartK(t, o.d); o.g.visible = damG.visible && k > 0.005; o.g.scale.y = Math.max(0.005, k); o.g.position.y = -3 + 3 * Math.max(0.005, k); });
    const spillOn = t >= T0(SN.chute);
    damG.traverse(o => { if (o.userData.spill) o.visible = spillOn; });
    reservoir.position.y = RY(t);
    // foam
    foamIM.visible = spillOn;
    if (spillOn) { foamP.forEach((o, n) => { const s = o.s * (0.75 + 0.25 * Math.sin(t * 2.2 + o.ph)); _d.position.set(o.x + 0.6 * Math.sin(t * 0.9 + o.ph), 0.05, o.z + 0.5 * Math.cos(t * 0.7 + o.ph)); _d.rotation.set(0, o.ph + t * 0.3, 0); _d.scale.set(s, s * 0.25, s); _d.updateMatrix(); foamIM.setMatrixAt(n, _d.matrix); }); foamIM.instanceMatrix.needsUpdate = true; }
    // chute
    const ck = chuteK(t); chuteG.visible = ck > 0.01; chuteG.position.set(0, (1 - ck) * 26, 0); chuteG.scale.setScalar(1);
    // ladder pop
    ladG.visible = t >= T0(SN.stairs) + 0.3;
    if (ladG.visible) {
      const inPop = t < T0(SN.stairs) + 0.35 + 39 * 0.06 + 0.5;
      if (inPop || popDone < 0) { const fk = k => poolPop(t, k); popSet(concIM, conc, fk, true); popSet(poolIM, pools, fk); popSet(sheetIM, sheets, fk); popSet(lfoamIM, foams, fk); popDone = inPop ? -1 : 1; }
      special.children.forEach(m => { if (m.userData.k != null) { const k = poolPop(t, m.userData.k); m.visible = k > 0.3; } });
      roomG.visible = poolPop(t, KW) > 0.5;
    }
    // cutaway (S12) and water volumes
    cutOn = between(t, T0(SN.slots), T0(SN.window));
    cutWalls.forEach(m => { m.visible = !cutOn && ladG.visible && poolPop(t, m.userData.k) > 0.3; });
    vols.visible = cutOn || roomShot(t);
    vols.children.forEach(m => { m.visible = m.userData.k === KW ? roomShot(t) : cutOn; });
    const glow = prog(t, wn.openings - 0.2, 0.4) * (0.65 + 0.35 * Math.sin(t * 6));
    special.userData.glow.opacity = cutOn ? glow : 0;
    // room
    roomLight.intensity = roomShot(t) ? 9 : 0;
    // tally display
    const cnt = t < T0(SN.count) ? 41230 : 41230 + Math.floor(Math.max(0, t - T0(SN.count)) * 2.2);
    cTex.userData.set(cnt);
    clickBtn.position.y = 0.08 - (Math.sin(t * 13) > 0.6 ? 0.03 : 0);
    counter.rotation.y = 0.15 * Math.sin(t * 0.8);
    // context
    cars.forEach(o => { const x = ((o.x0 + o.dir * o.v * t) % 620 + 620) % 620 + 30; o.c.position.set(x, 1, 62 + (o.dir > 0 ? 1.8 : -1.8)); o.c.rotation.y = o.dir > 0 ? 0 : Math.PI; });
    visitors.forEach((o, n) => { const x = o.x0 + 3 * Math.sin(t * 0.25 + o.ph); o.p.position.set(x, 1, 50.6 + (n % 3) * 0.6); o.p.rotation.y = Math.cos(t * 0.25 + o.ph) > 0 ? -Math.PI / 2 : Math.PI / 2; o.p.position.y = 1 + Math.abs(Math.sin(t * 4 + o.ph)) * 0.04; });
    // bars + markers
    stepBar.visible = between(t, wn.foot - 0.3, T0(SN.rest));
    stepBar.scale.y = 1;
    const rk = prog(t, wn.sixty - 0.6, 1.0, ease.out);
    riseBar.visible = between(t, T0(SN.rise), T0(SN.miss)) && rk > 0.01;
    riseRod.scale.y = Math.max(0.01, RES * rk); riseTicks[1].position.y = RES * rk;
    ringM.visible = between(t, wn.miss - 0.3, T0(SN.twist));
    ringM.scale.setScalar(1 + 0.12 * Math.sin(t * 7));
  });

  // ---------------- per-frame update: fish ----------------
  on(t => {
    fi = 0;
    // river school: before the dam, everywhere downstream
    if (t < T0(SN.dam) + 0.1) rs.forEach((o, n) => {
      const x = o.A - o.v * t;
      let y = o.y, pitch = 0;
      if (o.jump) { const j = Math.max(0, Math.sin(t * 2.3 + o.ph)); y = o.y + 1.6 * Math.pow(j, 3); pitch = 0.6 * Math.cos(t * 2.3 + o.ph) * (j > 0.05 ? 1 : 0); }
      putFish(V3(x, y, o.z + 0.4 * Math.sin(t * 1.3 + o.ph)), Math.PI + 0.12 * Math.sin(t * 9 + o.ph), pitch, 0, 1.1);
    });
    // hook leapers: salmon arcing out of the water just ahead of the rushing camera
    if (t < T0(SN.run) + 0.2) for (let n = 0; n < 16; n++) {
      const te = 0.02 + n * 0.2, u = (t - te) / 0.95; if (u < 0 || u > 1) continue;
      const xc = lerp(340, 120, ease.cruise(clamp(te / T0(1)))) - 26 - (n % 3) * 6;
      const p = V3(xc - u * 3.5, -0.2 + 1.9 * Math.sin(Math.PI * u), [26.5, 28.2, 24.5][n % 3] + (n % 2 ? 1 : -1) * u * 1.2);
      putFish(p, Math.PI + (n % 2 ? -0.35 : 0.35), 1.0 * Math.cos(Math.PI * u), 0.3 * Math.sin(t * 6), 1.5);
    }
    // millers below the dam (S2 .. S11), then filing into the entrance

    if (between(t, T0(SN.dam), T0(SN.slots))) mi.forEach((o, n) => {
      const [mp, my] = millPos(o, t);
      if (t < T0(SN.miss)) { const d = mp.clone(); d.x = 27 + (d.x - 24) * 0.9; d.z = -20 + (d.z + 40) * 0.45; putFish(d, my, 0, 0, 1.2); return; }
      const ts = wn.find - 0.4 + o.go;
      if (t < ts) { putFish(mp, my + (t > wn.attraction ? 0.3 * Math.sin(t * 3 + n) : 0), 0, 0, 1.45); return; }

      const [p0] = millPos(o, ts), u = clamp((t - ts) / 2.8), c1 = V3(32, -0.1, 26), e = V3(ENT.x, -0.1, ENT.z - 0.8);
      const q = u < 1 ? p0.clone().multiplyScalar((1 - u) ** 2).add(c1.clone().multiplyScalar(2 * u * (1 - u))).add(e.clone().multiplyScalar(u * u)) : e.clone().add(V3(0, 0, (t - ts - 2.8) * 3));
      const du = Math.min(1, u + 0.02), q2 = p0.clone().multiplyScalar((1 - du) ** 2).add(c1.clone().multiplyScalar(2 * du * (1 - du))).add(e.clone().multiplyScalar(du * du));
      if (u >= 1 && q.z > ENT.z + 1.5) return;
      putFish(q, u < 1 ? yawOf(q2.x - q.x, q2.z - q.z) + 0.15 * Math.sin(t * 9 + n) : yawOf(0, 1), 0, 0, 1.45);
    });
    // chute fish: try, stall, get washed back
    if (chuteG.visible && t < T0(SN.stairs)) for (let n = 0; n < 7; n++) {
      const u = (t * 0.55 + n * 0.143) % 1, lat = (n - 3) * 0.7;
      let s, roll = 0, yaw = Math.PI, pitch = CHA;
      if (u < 0.55) s = 0.17 * ease.out(u / 0.55) * (0.7 + 0.3 * hash(n, 61));
      else { const v = (u - 0.55) / 0.45; s = 0.17 * (1 - v) * (0.7 + 0.3 * hash(n, 61)); roll = v * 7; yaw = Math.PI * (1 - Math.min(1, v * 2)); pitch = -CHA * 0.5; }
      const p = chuteAt(s, lat, 0.4);
      if (s < 0.015) { p.x = CH.bot.x + 1.0 + (1 - u) * 2.0; p.y = -0.25; }
      putFish(p, yaw, pitch, roll, 1.15);
    }
    // ladder climbers
    if (ladG.visible && !between(t, T0(SN.slots), T0(SN.window))) {
      const room = roomShot(t), heroOn = between(t, T0(SN.rest), T0(SN.rise));
      lf.forEach((o, n) => {
        let q = (o.q0 + o.v * (t - T0(SN.stairs))) % 41.6;
        const c = climb(q, o.lat, t, o.ph);
        if (poolPop(t, Math.min(39, c.k)) < 0.9) return;
        if (room && c.k >= KW - 1 && c.k <= KW + 1) return;
        if (t >= T0(SN.follow) && c.k >= 23 && c.k <= 27) return;
        if (heroOn && (c.k === 26 || c.k === 27)) return;
        putFish(c.p, c.yaw, c.pitch, 0, t >= T0(SN.finale) && t < T0(SN.reveal) ? 1.35 : 1);
      });
    }
    // hero salmon (S7): rests in pool 26, bursts over the weir into pool 27 (upper lane, swimming toward -x)
    if (between(t, T0(SN.rest), T0(SN.rise))) {
      const hop = prog(t, wn.bursts - 0.15, 0.75, ease.inOut);
      const a = V3(poolX(26)[0] + 1.1, WL(26) - 0.3, 45.3), b = V3(poolX(27)[1] - 1.3, WL(27) - 0.28, 45.3);
      const p = a.clone().lerp(b, hop); p.y += 1.25 * Math.sin(Math.PI * hop);
      if (hop <= 0) { p.x += 0.12 * Math.sin(t * 1.6); p.y += 0.03 * Math.sin(t * 3); }
      if (hop >= 1) p.x -= (t - wn.bursts - 0.6) * 0.8;
      putFish(p, Math.PI + 0.1 * Math.sin(t * (hop > 0 ? 14 : 4)), hop > 0 && hop < 1 ? 1.1 * Math.cos(Math.PI * hop) : 0, 0, 1.3);
      // a few companions resting in pools 26 / 27
      for (let n = 0; n < 5; n++) { const kk = 26 + (n % 2), pp = V3(poolX(kk)[1] - 1.0 - n * 0.45, WL(kk) - 0.32, 43.3 + n * 0.95); pp.x += 0.2 * Math.sin(t * 1.3 + n); putFish(pp, Math.PI + 0.2 * Math.sin(t * 2 + n), 0, 0, 1.15); }
    }
    // cutaway fish (S12): one hesitates below the crest, then fish slip through the opening and the slot
    if (between(t, T0(SN.slots), T0(SN.window))) {
      const U = special.userData, xw = U.xw, O = U.O, SL = U.SL;
      const hes = V3(xw - 1.0 + 0.1 * Math.sin(t * 2), WL(5) - 0.45, 39.4); putFish(hes, 0.25 * Math.sin(t * 1.7), 0.15 * Math.sin(t * 2.5), 0, 1.1);
      for (let n = 0; n < 6; n++) {
        const st = wn.openings - 0.2 + n * 0.55, u = clamp((t - st) / 1.6); if (t < st - 0.01) { const p = V3(xw - 2.8 + n * 0.25, (n % 2 ? (O.y0 + O.y1) / 2 : WL(5) - 1.0) - 0.1, n % 2 ? (O.z0 + O.z1) / 2 : (SL.z0 + SL.z1) / 2); p.x += 0.15 * Math.sin(t * 2 + n); putFish(p, 0.1 * Math.sin(t * 3 + n), 0, 0, 1.05); continue; }
        const slot = n % 2 === 0, z = slot ? (SL.z0 + SL.z1) / 2 : (O.z0 + O.z1) / 2, y = slot ? FLOOR(6) + 0.9 + (n % 3) * 0.2 : (O.y0 + O.y1) / 2;
        const p = V3(lerp(xw - 2.6, xw + 2.4, u), lerp(y - 0.1, y + 0.05, u), z);
        if (u >= 1) { p.x = xw + 2.4 + (t - st - 1.6) * 1.2; if (p.x > poolX(6)[1] - 0.8) continue; }
        putFish(p, 0.15 * Math.sin(t * 10 + n), 0, slot ? Math.PI / 2 * 0.0 : 0, 1.05);
      }
    }
    // window fish (S13-S16) + every fish turns to Gus (S16)
    if (roomShot(t) || between(t, T0(SN.window), T0(SN.count))) {
      const turnK = prog(t, wn.turns - 0.3, 0.6, ease.inOut), tf = wn.turns - 0.3;
      wf.forEach((o, n) => {
        const [p, y] = wfPos(o, Math.min(t, tf + 0.6 * turnK));
        const face = yawOf(GG.x - p.x, 4) ;
        const tgt = V3(lerp(p.x, GG.x + (n - 7) * 0.3, 0.35), p.y, 47.55 - (n % 3) * 0.35);
        const pp = p.clone().lerp(tgt, turnK);
        let yaw = y; if (turnK > 0) { let d = face - y; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw = y + d * turnK; }
        putFish(pp, yaw + (turnK < 1 ? 0.15 * Math.sin(t * 8 + n) : 0.04 * Math.sin(t * 5 + n)), 0, 0, 1.0);
      });
    }
    for (let i = fi; i < NFI; i++) { _fo.position.set(0, -50, 0); _fo.scale.setScalar(1e-4); _fo.updateMatrix(); fishIM.setMatrixAt(i, _fo.matrix); }
    fishIM.instanceMatrix.needsUpdate = true;
  });

  // ---------------- Gus (gag + ending) ----------------
  const fA = t => lerp(-0.30, -0.66, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  const finalFace = t => { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); };
  on(t => {
    let gOn = false;
    gus.scale.setScalar(GS); cardG.visible = false;
    wings.forEach(c => c.scale.set(1, 1, 1));
    head.rotation.set(0, 0, 0);
    if (between(t, T0(SN.gag1), T0(SN.finale))) {
      gOn = true; gus.scale.setScalar(GS2);
      const hopK = prog(t, T0(SN.gag1) + 0.15, 1.1, ease.inOut);
      const p = V3(lerp(37.0, GG.x, hopK), GG.y + 0.55 * Math.abs(Math.sin(hopK * Math.PI * 3)) * (1 - hopK * 0.3), GG.z);
      if (hopK >= 1) p.y = GG.y;
      gus.position.copy(p);
      gus.rotation.set(0, hopK < 1 ? Math.PI : lerp(Math.PI, Math.PI / 2, prog(t, T0(SN.gag1) + 1.2, 0.4)), 0);
      fold();
      legsG.forEach((l, i) => { l.rotation.z = hopK > 0 && hopK < 1 ? 0.4 * Math.sin(t * 12 + i * Math.PI) : 0; });
      // raise the card
      const raise = prog(t, wn.card - 0.4, 0.45, ease.back);
      cardG.visible = raise > 0.02; cardG.scale.setScalar(Math.max(0.02, raise)); cardG.position.set(0.95, 1.3 + 0.55 * raise, 0);
      cardG.rotation.set(0.05 * Math.sin(t * 3), 0, 0);
      if (raise > 0.5) wings.forEach(c => { c.rotation.x = c.userData.side * (0.75 - 0.5 * raise); c.scale.set(1, 1, 0.7); });
      head.rotation.set(0, 0.25 * Math.sin(t * 1.5), 0.05 * Math.sin(t * 4));
      // every fish turns to look: Gus leans back
      const lean = prog(t, wn.turns - 0.1, 0.4, ease.out);
      if (lean > 0) { gus.rotation.z = 0.28 * lean; head.rotation.set(0, -0.3 * lean, 0.25 * lean); gus.position.x += 0.0; cardG.rotation.x = 0.1 * Math.sin(t * 25) * lean; }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GEND).add(V3(0.7 * (1 - landK), 0.25 * Math.sin(landK * Math.PI) + 0.4 * (1 - landK), -0.6 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      legsG.forEach(l => { l.rotation.z = 0; });
      if (landK < 0.98) gus.userData.flap(t, true); else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : (roomShot(t) ? 0.85 : 1), hk = t < T0(1) ? 3.2 : 2.6; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.007 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.005 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.13 * Math.sin(t * 2.6) + 0.03 * Math.sin(t * 7.3)); cam.updateMatrixWorld(); });
  // attraction jet particles (S10-S11), placed after the camera so they can be skipped cheaply
  dir.post.push((t, cam) => {
    const jk = prog(t, wn.attraction - 0.5, 0.8);
    const jOn = between(t, wn.attraction - 0.5, T0(SN.slots));
    jetIM.visible = jOn; jetPlume.visible = jOn;
    if (!jOn) return;
    jetPlume.position.set(ENT.x + 2.5 * jk, 0.03, ENT.z - 4.5 * jk); jetPlume.scale.set(3 + 5 * jk, 4 + 4.5 * jk, 1); jetPlume.material.opacity = 0.55 * jk;
    jetP.forEach((o, n) => {
      const p = (o.ph + t * 0.9) % 1, z = ENT.z - 0.2 - 12 * p * jk, x = ENT.x + (o.a - 0.5) * 2 * (0.8 + 3 * p) + 7 * p * p * jk;
      const s = Math.min(1, p / 0.08, (1 - p) / 0.25) * jk;
      _d.position.set(x, 0.07 + 0.05 * Math.sin(t * 6 + n), z); _d.rotation.set(0, Math.atan2(12, 14 * p) - 0.2, 0); _d.scale.set(1.4 + 1.6 * (1 - p), 1, Math.max(0.01, s)); _d.updateMatrix(); jetIM.setMatrixAt(n, _d.matrix);
    });
    jetIM.instanceMatrix.needsUpdate = true;
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const c = ease.cruise;
  dir
    // S0 hook: rush low up the river among leaping salmon, boulders and trees racing by
    .follow(T0(0), (t, u) => { const k = c(u), x = lerp(340, 110, k); return { pos: [x, lerp(2.4, 2.8, k), 32.6 + 0.25 * Math.sin(t * 1.5)], look: [x - 10, lerp(1.2, 1.5, k), 35.0 + 0.8 * Math.sin(t * 1.1)] }; }, { fov: 74 })
    // S1 track alongside the school, the forested bank behind
    .follow(T0(1), (t, u) => { const k = c(u), x = lerp(225, 150, k); return { pos: [x, lerp(1.4, 2.0, k), 22], look: [x - 5, 0, 33] }; }, { fov: 62 })
    // S2 the dam rises across the gorge, the lake fills
    .follow(T0(2), (t, u) => { const k = c(u), a = lerp(-0.95, 0.1, k), R = lerp(56, 42, k); return { pos: [Math.cos(a) * R, lerp(7, 16, k), -40 + Math.sin(a) * R], look: [0, lerp(7, 10, k), -40] }; }, { fov: 66 })
    // S3-S4 the steep chute appears, then close on fish being washed back
    .follow(T0(3), (t, u) => { const k = c(u); return { pos: [lerp(58, 36, k), lerp(15, 3.0, k), lerp(0, 29, k)], look: [lerp(15, 29, k), lerp(10, 2.0, k), 39] }; }, { fov: 64 })
    // S5 high over the bank: the staircase pops in pool by pool
    .follow(T0(5), (t, u) => { const k = c(u); return { pos: [lerp(96, 52, k), lerp(38, 50, k), lerp(-24, -6, k)], look: [lerp(56, 42, k), 4, 42] }; }, { fov: 64 })
    // S6 side view of the steps, step bar
    .follow(T0(6), (t, u) => { const k = c(u); return { pos: [lerp(82, 64, k), WL(26) + lerp(5.0, 2.8, k), lerp(36, 39, k)], look: [lerp(63, 61, k), WL(26) + 0.2, 45] }; }, { fov: 58 })
    // S7 in the lane above the water: a salmon rests, then bursts over the weir toward us
    .follow(T0(7), (t, u) => { const k = c(u); return { pos: [lerp(53.0, 57.2, k), WL(27) + lerp(2.2, 1.75, k), lerp(43.4, 45.8, k)], look: [lerp(63, 61.5, k), WL(26) + 0.3, 45.3] }; }, { fov: 58 })
    // S8 rise up the whole staircase to the lake behind the dam
    .follow(T0(8), (t, u) => { const k = c(u); return { pos: [lerp(46, 52, k), lerp(2.0, 36, k), lerp(26, -8, k)], look: [lerp(30, 12, k), lerp(4, 16, k), 42] }; }, { fov: 64 })
    // S9 over the dam toe: roaring spillway, tiny entrance
    .follow(T0(9), (t, u) => { const k = c(u), a = lerp(-1.05, -0.3, k), R = lerp(72, 48, k); return { pos: [20 + Math.cos(a) * R, lerp(36, 21, k), -30 + Math.sin(a) * R], look: [lerp(22, 16, k), 0, lerp(-32, -8, k)] }; }, { fov: 66 })
    // S10-S11 at the entrance: attraction water, fish turn and file in
    .follow(T0(10), (t, u) => { const k = c(u); return { pos: [lerp(62, 30, k), lerp(30, 14, k), lerp(8, 24, k)], look: [lerp(16, 15, k), 0, lerp(30, 32, k)] }; }, { fov: 62 })
    // S12 cutaway: openings and slots in the weir
    .follow(T0(12), (t, u) => { const k = c(u); return { pos: [lerp(23.5, 38.5, k), lerp(2.8, 2.3, k), lerp(30.6, 29.6, k)], look: [lerp(28, 35, k), 1.5, 39] }; }, { fov: 52 })
    // S13 outside the counting room by the top of the ladder
    .follow(T0(13), (t, u) => { const k = c(u); return { pos: [lerp(58, 38, k), lerp(27, 17, k), lerp(78, 62, k)], look: [lerp(35, 34, k), lerp(15, 14, k), 50] }; }, { fov: 58 })
    // S14 inside: the counter, fish gliding past the glass
    .follow(T0(14), (t, u) => { const k = c(u); return { pos: [lerp(35.8, 33.4, k), RF + lerp(1.75, 1.35, k), lerp(53.6, 51.6, k)], look: [lerp(31.4, 33.0, k), RF + 1.1, 48.4] }; }, { fov: 64 })
    // S15-S16 Gus and his card, every fish turns
    .follow(T0(15), (t, u) => { const k = c(u); return { pos: [lerp(36.8, 35.6, k), DT + lerp(0.95, 0.65, k), lerp(52.2, 50.9, k)], look: [lerp(34.4, 34.1, k), DT + 0.5, 48.6] };
 }, { fov: 56 })
    // S17 along the whole staircase, a stream of fish
    .follow(T0(17), (t, u) => { const k = c(u); return { pos: [lerp(140, 84, k), lerp(26, 36, k), lerp(22, 2, k)], look: [lerp(56, 38, k), 6, 42] }; }, { fov: 64 })
    // S18 golden sweep along the ladder to the dam
    .follow(T0(18), (t, u) => { const k = c(u); return { pos: [lerp(124, 50, k), lerp(9, 21, k), lerp(26, 14, k)], look: [lerp(76, 10, k), lerp(8, 11, k), lerp(44, 34, k)] }; }, { fov: 64 })
    // S19 Gus on the ladder wall, camera gliding alongside
    .follow(T0(19), (t, u) => {
      const d = lerp(3.6, 3.3, clamp((t - T0(19)) / (END - T0(19)))), cy = GEND.y + 0.78;
      const [dx, dz] = camDirF(t);
      return { pos: [GEND.x + dx * d, cy, GEND.z + dz * d], look: [GEND.x, cy, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.n1938, wn.fast, wn.stairs, wn.foot, wn.bursts, wn.sixty, wn.miss, wn.attraction, wn.find, wn.openings, wn.c1938, wn.him, wn.million, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.concrete, type: 'thud' }, { t: wn.n1938, type: 'ding' }, { t: wn.sixty, type: 'ding' }, { t: wn.him, type: 'ding' }, { t: wn.million, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.x > -5 && p.z < 35.5 && p.z > -150 && p.y < 0.35) return 'river';
    if (p.x < -5 && p.z < 49.5 && p.y < reservoir.position.y + 0.35) return 'lake';
    for (const b of occB) { if (b[6] && !b[6]()) continue; if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5] && (!b[8] || b[8](p))) return b[7] || 'box'; }
    if (gus.visible && p.distanceTo(gus.position) < 0.6) return 'gus';
    return null;
  };
  // the counting room is only ever entered on purpose (S14-S16); flag it anywhere else
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const p = camera.position, inRoom = p.x > ROOM.x0 && p.x < ROOM.x1 && p.z > ROOM.z0 && p.z < ROOM.z1 && p.y > RF && p.y < RF + RH;
    const why = blocked(p, t) || (inRoom && !roomShot(t) ? 'room-outside-shot' : null);
    if (why) { nBlk++; if (nBlk < 40) console.error(`bonneville-fish-ladder: camera blocked (${why}) at t=${t.toFixed(2)} pos=${p.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`bonneville-fish-ladder: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf0 = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf0 / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legsG.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`bonneville-fish-ladder: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf0; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Mapungubwe Interpretation Centre: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: main tile vault V0 at the origin (door facing +z), three smaller vaults behind/beside it.
// Tile yard (presses, stacks, soil piles) east at x 20..44, z 6..22. Dirt road comes in from the far east along z = 34.
// Hook run starts far east at x ~ 300, z ~ 62. The hilltop ruins (mesa) sit far west at (-190, -150).
import { withFollow, screenPlace, toScreen, flow, truck, baobab, elephant, vault, thermometer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- ground ----------------
  kit.plane(scene, [3000, 3000], 0xd5b983, [0, -0.05, 0]);
  const pad = new THREE.Mesh(new THREE.CircleGeometry(30, 40), kit.mat(0xb97a4e)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.01; pad.receiveShadow = true; scene.add(pad);
  kit.plane(scene, [900, 9], 0xb88f60, [470, 0.02, 34]);                 // dirt road
  for (let x = 24; x < 900; x += 7) kit.box(scene, [3.5, 0.03, 0.25], 0xa07a50, [x, 0.02, 32.2 + ((x / 7) % 2) * 3.6], { castShadow: false });
  kit.plane(scene, [26, 14], 0xc09a6a, [26, 0.025, 36]);                 // car park
  kit.box(scene, [3, 0.25, 24], 0xc9b49a, [0, 0, 19]);                      // entrance path to the door

  const rG = rng(41);
  // grass tufts (instanced), dense along the hook corridor
  const tuftGeo = new THREE.ConeGeometry(0.35, 1.0, 5); tuftGeo.translate(0, 0.5, 0);
  const tuftCols = [0x7d8a3a, 0x9c9a48, 0x6e7a34, 0xb0a052];
  const tuftPos = [];
  for (let n = 0; n < 5000; n++) { const x = -260 + rG() * 600, z = -260 + rG() * 520; if (Math.hypot(x, z) < 34 || Math.abs(z - 34) < 6 && x > 18) continue; tuftPos.push([x, z, 0.7 + rG() * 1.1]); }
  for (let n = 0; n < 3500; n++) { const x = 30 + rG() * 300, z = 52 + rG() * 22; if (Math.abs(z - 62) < 1.3) continue; tuftPos.push([x, z, 0.8 + rG() * 1.3]); }
  { const tm = new THREE.InstancedMesh(tuftGeo, kit.mat(0xffffff), tuftPos.length); const M = new THREE.Matrix4(), C = new THREE.Color();
    tuftPos.forEach(([x, z, s], i) => { M.makeScale(s, s * (0.8 + rG() * 0.8), s); M.setPosition(x, 0, z); tm.setMatrixAt(i, M); tm.setColorAt(i, C.set(tuftCols[(rG() * 4) | 0])); });
    tm.castShadow = true; tm.receiveShadow = true; scene.add(tm); }
  // mopane trees + baobabs
  const mopane = kit.mat(0x8fa046);
  const tree = (x, z, s) => { const tr = kit.tree(scene, [x, 0, z], s); tr.children[1].material = mopane; return tr; };
  for (let n = 0; n < 260; n++) { const x = -300 + rG() * 640, z = -280 + rG() * 560; if (Math.hypot(x, z) < 40 || (Math.abs(z - 62) < 5 && x > 20) || (Math.abs(z - 34) < 7 && x > 15)) continue; tree(x, z, 1.4 + rG() * 1.2); }
  for (let x = 40; x < 320; x += 9 + rG() * 6) { tree(x, 62 + (rG() < 0.5 ? -1 : 1) * (4 + rG() * 4), 1.6 + rG() * 0.8); }
  const baobabs = [[-40, -60, 1.6], [60, -50, 1.4], [-70, 30, 1.5], [120, 80, 1.8], [200, 46, 2.0], [250, 80, 1.7], [90, 44, 1.3], [-28, 44, 1.2], [44, -26, 1.1], [160, 82, 1.6]];
  baobabs.forEach(([x, z, s]) => baobab(kit, scene, x, z, s));

  // sandstone outcrops (kopjes)
  const rockM = [0xa8704a, 0x9a6544, 0xb88358, 0x8c5a3e].map(c => { const m = kit.mat(c); m.flatShading = true; return m; });
  const kopje = (x, z, n, s, seed) => { const r = rng(seed); for (let k = 0; k < n; k++) { const a = r() * 6.283, d = r() * s * 1.6, sz = s * (0.5 + r() * 0.7); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockM[(r() * 4) | 0]); m.position.set(x + Math.cos(a) * d, sz * 0.55 + (k > n * 0.6 ? s * 0.6 : 0), z + Math.sin(a) * d); m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 0.75; m.castShadow = m.receiveShadow = true; scene.add(m); } };
  [[-34, -40, 14, 5, 1], [30, -40, 12, 4.5, 2], [58, -12, 9, 4, 3], [-52, 8, 10, 4, 4], [-14, -56, 12, 6, 5], [130, 42, 7, 3.5, 6], [210, 84, 8, 3.5, 7], [80, 82, 6, 3, 8], [-60, -30, 8, 4, 9], [260, 42, 7, 4, 10]].forEach(a => kopje(...a));
  // Gus's final perch boulder
  const perch = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 0), rockM[2]); perch.scale.set(1.2, 0.7, 1.0); perch.position.set(7.5, 0.55, 13.2); perch.castShadow = perch.receiveShadow = true; scene.add(perch);
  const PERCH_TOP = 0.55 + 1.3 * 0.7 * 0.8;

  // the hill with ancient ruins, far west
  const HX = -190, HZ = -150;
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(34, 48, 26, 12), rockM[0]); m.position.set(HX, 13, HZ); m.castShadow = m.receiveShadow = true; scene.add(m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(33, 34, 1.2, 12), kit.mat(0xb39a64)); cap.position.set(HX, 26.4, HZ); cap.receiveShadow = true; scene.add(cap);
    const r = rng(77);
    for (let k = 0; k < 26; k++) { const a = r() * 6.283, d = 12 + r() * 19, L = 3 + r() * 6; const w = kit.box(scene, [L, 2.4 + r() * 1.4, 1.2], 0x6f5a44, [HX + Math.cos(a) * d, 27, HZ + Math.sin(a) * d]); w.rotation.y = r() * 3; }
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.7, 5, 12), kit.mat(0x6f5a44)); ring.rotation.x = Math.PI / 2; ring.position.set(HX + Math.cos(a) * 14, 27.4, HZ + Math.sin(a) * 14); ring.castShadow = true; scene.add(ring); }
    for (let k = 0; k < 10; k++) { const an = r() * 6.283, d = 6 + r() * 24; tree(HX + Math.cos(an) * d, HZ + Math.sin(an) * d, 1.3 + r()).position.y = 27; }
    for (let k = 0; k < 18; k++) { const an = r() * 6.283, d = 4 + r() * 27, sz = 0.6 + r() * 1.2; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockM[k % 4]); m.position.set(HX + Math.cos(an) * d, 27 + sz * 0.4, HZ + Math.sin(an) * d); m.castShadow = true; scene.add(m); }
    kopje(HX + 40, HZ + 30, 10, 6, 21); kopje(HX - 30, HZ + 44, 8, 5, 22); }

  // ---------------- naive box ----------------
  const boxG = new THREE.Group(); scene.add(boxG);
  const boxM = kit.mat(0xa9adb2, { unique: true, emissive: 0xff3000, emissiveIntensity: 0 });
  const boxParts = [];
  for (let k = 0; k < 4; k++) boxParts.push(kit.box(boxG, [22, 2, 16], 0, [0, k * 2, 0], { material: boxM }));
  boxParts.push(kit.box(boxG, [22.6, 0.6, 16.6], 0x7d8389, [0, 8, 0]));
  const cols = [];
  for (let x = -11; x <= 11.01; x += 5.5) for (const z of [8.1, -8.1]) cols.push(kit.box(boxG, [0.45, 8.6, 0.45], 0x5c636b, [x, 0, z]));
  const shimM = new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const shimmer = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 5), shimM); m.position.set(-10 + k * 1.8, 11, (k % 2 ? 1 : -1) * 4); boxG.add(m); shimmer.push(m); }
  const thermo = thermometer(kit, scene, -15, 13, 9);

  // trucks
  const trucks = [0xf6f2e8, 0xd9a441, 0x6c8fb5].map(c => truck(kit, scene, c));
  trucks.forEach(tk => tk.g.rotation.y = Math.PI);
  const steelLoad = new THREE.Group(); trucks[2].g.add(steelLoad);
  for (let k = 0; k < 7; k++) kit.rod(steelLoad, [-4.2, 1.1 + (k % 3) * 0.18, -0.8 + k * 0.26], [1.6, 1.1 + (k % 3) * 0.18, -0.8 + k * 0.26], 0.07, 0x8a3e2a);
  const dustM = new THREE.MeshStandardMaterial({ color: 0xd8b98a, transparent: true, opacity: 0.55, depthWrite: false, roughness: 1 });
  const dust = trucks.map(() => { const a = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustM); scene.add(m); a.push(m); } return a; });

  // ---------------- tile yard ----------------
  const yard = new THREE.Group(); scene.add(yard);
  const soilM = kit.mat(0xa8613c); soilM.flatShading = true;
  const soilPiles = [[36, 4, 3.4], [43, 9, 2.8], [30, 2, 2.4]].map(([x, z, s]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(s, s * 0.6, 9), soilM); m.position.set(x, s * 0.3, z); m.castShadow = m.receiveShadow = true; yard.add(m); return m; });
  const rY = rng(9);
  const diggers = [];
  for (let k = 0; k < 5; k++) { const a = k * 1.2, x = 36 + Math.cos(a) * 5.4, z = 4 + Math.sin(a) * 5.4; const p = kit.person(yard, [x, 0, z]); p.rotation.y = -a + Math.PI; const sh = new THREE.Group(); sh.position.set(0, 1.0, 0.3); p.add(sh); kit.rod(sh, [0, 0, 0], [0, -0.9, 0.7], 0.04, 0x6b4a2a); kit.box(sh, [0.35, 0.04, 0.4], 0x8e959c, [0, -0.95, 0.75]); diggers.push({ p, sh, ph: k * 1.3 }); }
  const clods = []; for (let k = 0; k < 14; k++) { const m = kit.box(yard, [0.3, 0.3, 0.3], 0xa8613c, [0, 0, 0]); clods.push({ m, k, d: diggers[k % 5] }); }
  // presses: frame + lever
  const presses = [];
  const pressAt = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); yard.add(g);
    kit.box(g, [1.6, 0.9, 1.0], 0x4f6a7a, [0, 0, 0]);
    kit.box(g, [0.2, 1.8, 0.2], 0x3a4a55, [-0.6, 0.9, 0]); kit.box(g, [0.2, 1.8, 0.2], 0x3a4a55, [0.6, 0.9, 0]);
    kit.box(g, [1.5, 0.25, 0.4], 0x3a4a55, [0, 2.6, 0]);
    const lev = new THREE.Group(); lev.position.set(0.7, 2.7, 0); g.add(lev);
    kit.rod(lev, [0, 0, 0], [2.4, 0.4, 0], 0.07, 0xd84b2e);
    const plate = kit.box(g, [0.8, 0.2, 0.6], 0x8e959c, [0, 1.6, 0]);
    const tile = kit.box(g, [0.62, 0.07, 0.34], 0xb9784c, [0, 0.92, 0], { unique: true });
    const worker = kit.person(g, [2.9, 0, 0]); worker.rotation.y = Math.PI;
    const stack = kit.box(g, [0.7, 1, 0.4], 0xb47548, [-1.6, 0, 0], { unique: true });
    presses.push({ g, lev, plate, tile, worker, stack, ph: presses.length * 0.37 });
  };
  for (let k = 0; k < 5; k++) pressAt(24 + k * 4.6, 16);
  for (let k = 0; k < 4; k++) pressAt(26 + k * 4.6, 21);
  // tile stacks (pallets) that grow
  const stacks = [];
  const stackM = [0xb9784c, 0xa86b44, 0xc48a5c].map(c => kit.mat(c));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.0), stackM[(i + j) % 3]); s.geometry.translate(0, 0.5, 0); s.position.set(22 + i * 3.4, 0.15, 7 + j * 2.0); s.castShadow = s.receiveShadow = true; yard.add(s); kit.box(yard, [1.6, 0.15, 1.2], 0x7a5a3a, [22 + i * 3.4, 0, 7 + j * 2.0]); stacks.push({ s, i, j }); }
  const cementBag = kit.box(yard, [0.9, 0.5, 0.6], 0xeeeeea, [30.5, 0, 4.0]);

  // ---------------- the vaults ----------------
  const V0 = vault(kit, scene, { cx: 0, cz: 0, a: 9, b: 7, h: 5.6, door: 2.2, seed: 1 });
  const V1 = vault(kit, scene, { cx: -16.5, cz: -5, a: 6.2, b: 5, h: 4.3, door: 1.6, seed: 2, rotY: 0.5 });
  const V2 = vault(kit, scene, { cx: 14, cz: -9, a: 5.6, b: 4.6, h: 3.9, door: 1.5, seed: 3, rotY: -0.5 });
  const V3v = vault(kit, scene, { cx: -3, cz: -18, a: 6.8, b: 4.6, h: 4.4, door: 1.6, seed: 4, rotY: 0.1 });
  const VA = [V0, V1, V2, V3v];
  const darkIn = kit.mat(0x2a1d16);
  VA.forEach(v => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.98, 20, 0, Math.PI), darkIn); });
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 0.12, 30), kit.mat(0x6a4a36)); m.scale.z = 6.6 / 8.6; m.position.y = 0.06; scene.add(m); }
  const ramps = [kit.box(scene, [2.4, 0.5, 9], 0xc9b49a, [-9.5, 0, -2.5]), kit.box(scene, [2.4, 0.5, 8], 0xc9b49a, [8.8, 0, -4.6]), kit.box(scene, [2.2, 0.45, 7], 0xc9b49a, [-2, 0, -9.5])];
  ramps[0].rotation.y = 1.1; ramps[1].rotation.y = -1.0;
  scene.updateMatrixWorld(true);
  // builders on the vaults (S8-S12)
  const builders = [];
  const rB = rng(55);
  VA.forEach((v, vi) => { const n = vi === 0 ? 6 : 5; for (let k = 0; k < n; k++) { const th0 = (k / n) * 6.283 + 0.4, p = kit.person(scene, [0, 0, 0], 0.95); builders.push({ p, v, vi, th0, ph: rB() * 6 }); } });
  // interior visitors (S15)
  const inside = []; for (let k = 0; k < 10; k++) inside.push({ p: kit.person(scene, [-5 + (k % 5) * 2.4, 0.12, -2 + Math.floor(k / 5) * 3]), ph: k });
  // site visitors + game-drive cars (late beats)
  const visitors = [], rV = rng(12);
  for (let n = 0; n < 26; n++) visitors.push({ p: kit.person(scene, [0, 0, 0]), z0: rV() * 18, x: (rV() - 0.5) * 2.2, v: 0.9 + rV() * 0.6, ph: rV() * 6 });
  const strollers = []; for (let n = 0; n < 10; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 3.7, z: 4.5 + (n % 3) * 1.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.2), ph: n });
  const parked = []; for (let k = 0; k < 5; k++) parked.push(kit.car(scene, [16 + k * 4.6, 0, 38.5], style.PALETTE.cars[k], Math.PI / 2));
  const roadCars = []; for (let k = 0; k < 4; k++) roadCars.push({ c: kit.car(scene, [0, 0, 35.6], style.PALETTE.cars[(k + 2) % 7], Math.PI), x0: k * 70 });
  // elephants
  const herd = [];
  [[150, 70, 1.0, 0], [160, 74, 0.85, 1], [172, 69, 1.1, 2], [182, 73, 0.55, 3], [-46, -14, 1.0, 4], [-52, -20, 0.6, 5]].forEach(([x, z, s, k]) => { const e = elephant(kit, scene, s); e.g.position.set(x, 0, z); e.g.rotation.y = Math.PI * (k < 4 ? 1 : 0.2); herd.push({ ...e, x, z, k }); });

  // flows
  const meridians = [];
  for (let k = 0; k < 18; k++) { const th0 = k / 18 * 6.283; if (Math.abs(th0 - Math.PI / 2) < 0.35) continue; const p = []; for (let q = 0; q <= 8; q++) p.push(V0.surf(1.5 - q * 1.48 / 8, th0, 0.35)); p.push(p[p.length - 1].clone().setY(0.05)); meridians.push(p); }
  const compFlow = flow(scene, meridians, { per: 7, r: 0.2, color: 0xff6a2a, speed: 0.55 });
  const sunPaths = []; for (let k = 0; k < 22; k++) { const th0 = k / 22 * 6.283, phi = 0.35 + (k % 4) * 0.25, e = V0.surf(phi, th0, 0.6); sunPaths.push([e.clone().add(V3(14, 18, 10)), e.clone().add(V3(5, 6, 3.5)), e]); }
  const sunFlow = flow(scene, sunPaths, { per: 4, r: 0.28, color: 0xff4a1e, speed: 0.6 });
  const coolPaths = []; for (let k = 0; k < 6; k++) { const y = 1.2 + (k % 3) * 0.9, z = -3 + k; coolPaths.push([V3(-6.5, y, z), V3(-2, y + 0.4, z + 0.6), V3(2, y, z - 0.4), V3(6.5, y + 0.3, z)]); }
  const coolFlow = flow(scene, coolPaths, { per: 8, r: 0.22, color: 0x58b8ff, speed: 0.35 });

  // rebar grid that flies away (S10)
  const rebar = new THREE.Group(); scene.add(rebar);
  for (let k = -4; k <= 4; k++) { kit.rod(rebar, [k * 2, 0, -7.5], [k * 2, 0, 7.5], 0.09, 0x8a3e2a); }
  for (let k = -3; k <= 3; k++) { kit.rod(rebar, [-9, 0.1, k * 2.1], [9, 0.1, k * 2.1], 0.09, 0x8a3e2a); }
  // confetti (S16)
  const confN = 160, conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.04, 0.14), kit.mat(0xffffff), confN); conf.frustumCulled = false; scene.add(conf);
  { const C = new THREE.Color(), cc = [0xf2c14e, 0xe86a5c, 0x4f8fd6, 0x6cc3a0, 0xffffff]; for (let i = 0; i < confN; i++) conf.setColorAt(i, C.set(cc[i % 5])); }
  const confSeed = []; { const r = rng(5); for (let i = 0; i < confN; i++) confSeed.push([(r() - 0.5) * 16, (r() - 0.5) * 10 + 14, r() * 6, r() * 6]); }

  // Gus gag props: a press table close to the main vault
  const GT = V3(15, 0, 11);
  kit.box(scene, [2.6, 0.9, 1.5], 0x6b5a48, [GT.x, 0, GT.z]);
  const heroTile = new THREE.Group(); scene.add(heroTile);
  kit.box(heroTile, [1.4, 0.12, 0.8], 0xb06e44, [0, 0, 0]);
  const prints = [];
  for (let k = 0; k < 3; k++) { const fp = new THREE.Group(); fp.position.set(-0.45 + k * 0.42, 0.125, (k % 2 ? 0.12 : -0.12)); heroTile.add(fp); for (const a of [-0.5, 0, 0.5]) { const b = kit.box(fp, [0.16, 0.015, 0.035], 0x4a2c1c, [0, 0, 0], { castShadow: false }); b.position.set(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08); b.rotation.y = -a; } fp.visible = false; prints.push(fp); }
  const gagWorker = kit.person(scene, [GT.x + 2.0, 0, GT.z + 0.4]);
  const TILE_HOME = V3(GT.x - 0.2, 0.96, GT.z);
  const TILE_ROOF = V0.surf(1.05, 0.55, 0.32);

  // Gus
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const GUS_END = V3(perch.position.x, PERCH_TOP, perch.position.z);

  // ---------------- overlays ----------------
  const lab = (txt, h = 4, o = {}) => { const s = kit.label(scene, txt, [0, -999, 0], h, o); s.visible = false; return s; };
  const bub = (txt) => { const s = kit.bubble(scene, txt, [0, -999, 0], 3); s.visible = false; return s; };
  const Lb = {
    deg: lab('45°C', 4, { color: '#ffb08a' }), ruins: lab('ANCIENT RUINS'), mix: lab('SOIL + A LITTLE CEMENT'), pct: lab('95% LOCAL SOIL', 4, { color: '#ffe0b0' }),
    trucks: lab('MORE TRUCKS?', 4, { color: '#ffb0a0' }), mortar: lab('FAST-SETTING MORTAR'), layers: lab('THIN LAYERS'),
    comp: lab('ALL COMPRESSION', 4, { color: '#ffc49a' }), nosteel: lab('NO STEEL', 4, { color: '#c8ffd0' }), jobs: lab('LOCAL JOBS', 4, { color: '#ffe48a' }),
    stone: lab('LOCAL STONE'), heat: lab('HEAT SOAKED UP', 4, { color: '#ffb08a' }), cool: lab('COOL INSIDE', 4, { color: '#bfe6ff' }),
    award: lab('WORLD BUILDING AWARD', 4, { color: '#ffd84a' }),
    title: lab('MAPUNGUBWE', 4), sub: lab('Interpretation Centre, South Africa', 4, { weight: 700 }),
  };
  const counts = []; for (let n = 25; n <= 200; n += 25) counts.push(lab(n + ',000', 4, { color: n === 200 ? '#ffd84a' : '#ffffff' }));
  const Bb = { hm: bub('Hmm…'), mine: bub('My tile!'), next: bub('Next?') };

  // ---------------- helpers / state ----------------
  const pk = (t, t0, d = 0.4) => prog(t, t0, d, ease.back);
  const setTr = (m, on, op) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } m.opacity = op; m.depthWrite = op > 0.6; };
  const ROAD_Z = 34;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(t >= T0(17) - 0.2 ? prog(t, T0(17) - 0.2, 1.4) : 0);

    // elephants walk
    herd.forEach(e => { const v = e.k < 4 ? -2.2 : 0.8; const d = v * t; e.g.position.x = e.x + Math.cos(e.g.rotation.y) * d * (e.k < 4 ? -1 : 1); e.g.position.z = e.z - Math.sin(e.g.rotation.y) * d * (e.k < 4 ? -1 : 1); e.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 4 + i * Math.PI * (i % 3 ? 1 : 0) + e.k) * 0.35)); e.trunk.rotation.z = Math.sin(t * 2 + e.k) * 0.3; e.g.position.y = Math.abs(Math.sin(t * 4 + e.k)) * 0.06; });

    // naive box: assembles S1, bakes S2, sinks at end of S3
    const sink = prog(t, T0(3) + 1.5, 1.2, ease.in);
    boxG.visible = t >= T0(1) && t < T0(4);
    boxParts.forEach((m, k) => { const p = prog(t, T0(1) + 1.0 + k * 0.4, 0.45, ease.out); m.visible = p > 0.01; m.position.y = (k < 4 ? k * 2 + 1 : 8.3) + (1 - p) * 14; });
    cols.forEach((c, k) => { const p = pk(t, T0(1) + 0.6 + k * 0.04); c.scale.y = Math.max(0.01, p); c.visible = p > 0.01; });
    boxG.position.y = -sink * 10;
    const bake = t >= T0(2) ? prog(t, T0(2) + 0.6, 2.0) : 0;
    boxM.emissiveIntensity = bake * (0.6 + 0.25 * Math.sin(t * 9)); boxM.color.set(0xa9adb2).lerp(new THREE.Color(0xd83a1a), bake * 0.8);
    shimM.opacity = 0.35 * bake; shimmer.forEach((m, k) => { const u = (t * 0.7 + k * 0.23) % 1; m.position.y = 9 + u * 7; m.rotation.y = Math.sin(t * 3 + k) * 0.6; m.scale.y = 0.6 + Math.sin(t * 6 + k) * 0.3; });
    thermo.g.visible = inS(t, 2);
    thermo.setLevel(0.25 + 0.72 * prog(t, T0(2) + 0.8, Math.max(0.5, wt(/forty|45/i, 2) - T0(2) - 0.6), ease.out) + 0.01 * Math.sin(t * 12));

    // trucks: S1 convoy to the site, S2 crawling in dust, S7 the steel truck returns and backs off
    trucks.forEach((tk, k) => {
      let x = 900, vis = false;
      if (t < T0(3)) { x = 40 + k * 14 + Math.max(0, 260 - (t - T0(1) + 1.2) * 70) + (inS(t, 2) ? 60 + (t - T0(2)) * 6 + k * 12 : 0); vis = t >= T0(1) - 0.05; if (inS(t, 2)) x = 70 + k * 16 + (t - T0(2)) * -5; }
      if (inS(t, 7) && k === 2) { const a = T0(7); x = t < a + 1.8 ? lerp(140, 44, prog(t, a, 1.8, ease.out)) : lerp(44, 120, prog(t, a + 2.2, 1.6, ease.in)); vis = true; }
      tk.g.visible = vis; tk.g.position.set(x, 0, ROAD_Z - 1.6); tk.wheels.forEach(w => (w.rotation.y = t * 8));
      dust[k].forEach((m, q) => { const u = (t * 0.9 + q / 8) % 1; m.visible = vis && (t < T0(3)); m.position.set(x + 5 + u * 14, 0.8 + u * 2.5, ROAD_Z - 1.6 + Math.sin(q * 2.1) * 1.4); m.scale.setScalar(0.6 + u * 2.2); });
    });
    steelLoad.visible = true;
    roadCars.forEach(c => { c.c.position.x = wrap(c.x0 + 300 - t * 12, 20, 320); c.c.visible = t >= T0(14); });

    // yard: diggers, clods, presses, stacks
    yard.visible = t >= T0(4) - 0.05;
    diggers.forEach(d => { const s = Math.sin(t * 5 + d.ph); d.sh.rotation.x = 0.6 * s; d.p.position.y = Math.abs(s) * 0.05; d.p.rotation.z = 0.12 * s; });
    clods.forEach(c => { const u = ((t * 1.1 + c.k * 0.27) % 1); const p = c.d.p.position; const a = c.k * 0.9; c.m.position.set(p.x + Math.cos(a) * u * 2.2, 0.4 + Math.sin(u * Math.PI) * 2.0, p.z + Math.sin(a) * u * 2.2); c.m.rotation.set(t * 4, t * 3, 0); });
    presses.forEach(pr => { const u = ((t * 0.7 + pr.ph) % 1); const down = u < 0.4 ? Math.sin(u / 0.4 * Math.PI) : 0; pr.lev.rotation.z = 0.5 - down * 0.9; pr.plate.position.y = 1.6 - down * 0.55; const out = u > 0.45 ? prog(u, 0.45, 0.4) : 0; pr.tile.position.set(-out * 1.6, 0.92 + Math.sin(out * Math.PI) * 0.5 + out * pr.stack.scale.y * 0.95, 0); pr.worker.position.y = down * 0.12; pr.worker.rotation.z = -down * 0.15; });
    const stackH = t < T0(6) ? 0.6 : t < T0(11) ? lerp(0.6, 1.4, prog(t, T0(6), D(6))) : lerp(1.4, 3.4, prog(t, T0(11) + 0.2, D(11) - 0.2, ease.inOut));
    stacks.forEach(s => { const pop = inS(t, 11) ? 1 + 0.15 * Math.max(0, Math.sin((t - T0(11)) * 9 - (s.i + s.j) * 0.6)) : 1; s.s.scale.y = Math.max(0.05, stackH * (0.75 + ((s.i * 7 + s.j * 3) % 5) * 0.08) * pop); });
    presses.forEach(pr => (pr.stack.scale.y = Math.max(0.1, stackH * 0.9)));
    cementBag.rotation.z = inS(t, 5) ? -0.8 * prog(t, wt(/cement/i, 5), 0.5) : 0;

    // vaults: V0 grows S8-S9, layers S9; V1-V3 in S12; stones S14 on
    const b0 = t < T0(8) ? 0 : t < T0(9) ? 0.42 * prog(t, T0(8) + 0.3, D(8) - 0.3, ease.linear) : 0.42 + 0.58 * prog(t, T0(9), D(9) * 0.55, ease.linear);
    V0.build(b0, 0); V0.build(prog(t, T0(9) + D(9) * 0.35, D(9) * 0.5, ease.linear), 1); V0.build(prog(t, T0(9) + D(9) * 0.6, D(9) * 0.4, ease.linear), 2);
    [V1, V2, V3v].forEach((v, k) => { const s0 = T0(12) + 0.2 + k * 0.35; v.build(prog(t, s0, D(12) * 0.6, ease.linear), 0); v.build(prog(t, s0 + 0.7, D(12) * 0.6, ease.linear), 1); v.build(prog(t, s0 + 1.3, D(12) * 0.55, ease.linear), 2); });
    VA.forEach((v, k) => v.clad(prog(t, T0(14) + 0.3 + k * 0.4, D(14) * 0.6, ease.linear)));
    // x-ray: S10 (compression) and S15 (thermal)
    const xr = inS(t, 10) ? prog(t, T0(10) + 0.1, 0.5) : inS(t, 15) ? prog(t, T0(15) + 0.1, 0.5) : 0;
    V0.mats.forEach(m => setTr(m, xr > 0, 1 - 0.7 * xr));
    compFlow.userData.set(t, inS(t, 10) ? prog(t, T0(10) + 0.4, 0.6) : 0);
    sunFlow.userData.set(t, inS(t, 15) ? prog(t, T0(15) + 0.3, 0.5) : 0);
    coolFlow.userData.set(t, inS(t, 15) ? prog(t, T0(15) + 1.0, 0.6) : 0);
    inside.forEach(p => { p.p.visible = inS(t, 15) || t >= T0(16); p.p.position.y = 0.12 + Math.abs(Math.sin(t * 5 + p.ph)) * 0.05; p.p.rotation.y = t * 0.5 + p.ph; });
    // rebar
    const ts = wt(/steel/i, 10);
    rebar.visible = inS(t, 10) && t < ts + 1.4;
    { const dn = prog(t, T0(10) + 0.2, 0.7, ease.out), up = prog(t, ts, 1.2, ease.in); rebar.position.set(up * 14, lerp(18, 7.2, dn) + up * 16, 0); rebar.rotation.z = up * 0.9; rebar.scale.setScalar(Math.max(0.01, 1 - up * 0.6)); }
    // builders
    builders.forEach(b => {
      const s0 = b.vi === 0 ? T0(8) : T0(12);
      const vis = b.vi === 0 ? (t >= T0(8) && t < T0(11)) : inS(t, 12);
      b.p.visible = vis;
      if (!vis) return;
      const prg = b.vi === 0 ? b0 : prog(t, T0(12) + 0.2 + (b.vi - 1) * 0.35, D(12) * 0.6, ease.linear);
      const phi = Math.min(1.25, 0.1 + prg * 1.2) * (0.7 + (b.th0 % 1) * 0.3);
      const p = b.v.surf(phi, b.th0 + Math.sin(t * 0.6 + b.ph) * 0.08, 0.15);
      b.p.position.copy(p); b.p.position.y += Math.abs(Math.sin(t * 6 + b.ph)) * 0.06;
      b.p.rotation.set(0, -b.th0, Math.sin(t * 5 + b.ph) * 0.15);
    });
    // visitors walk up the entrance path (S16 on)
    visitors.forEach((v, k) => { v.p.visible = t >= T0(16); v.p.position.set(v.x, 0.25 + Math.abs(Math.sin(t * 7 + v.ph)) * 0.07, 30 - wrap(v.z0 + v.v * t, 0, 22)); });
    strollers.forEach(w => { w.p.visible = t >= T0(17); w.p.position.set(wrap(w.x0 + w.v * t, 10, 26), 0.12 + Math.abs(Math.sin(t * 7 + w.ph)) * 0.07, w.z - 1.5); });
    // confetti
    conf.visible = inS(t, 16);
    if (conf.visible) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); const dt = t - T0(16); for (let i = 0; i < confN; i++) { const [x, y, ph, sp] = confSeed[i]; const yy = y - ((dt * (2 + sp * 0.3)) % 14); e.set(t * 3 + ph, t * 2 + ph, 0); q.setFromEuler(e); M.compose(V3(x + Math.sin(t * 2 + ph) * 0.6, Math.max(0.05, yy), 12 + (i % 7) * 0.8), q, V3(2.2, 2.2, 2.2)); conf.setMatrixAt(i, M); } conf.instanceMatrix.needsUpdate = true; }

    // Gus gag (S13)
    let gp = null, flap = false, rotY = 0, gs = 0.55;
    const a = T0(13);
    let tileP = TILE_HOME.clone(), tileR = 0;
    if (inS(t, 13)) {
      const land = V3(GT.x - 0.65, 1.02, GT.z);
      if (t < a + 0.7) { const k = prog(t, a, 0.7, ease.out); gp = V3(lerp(GT.x - 7, land.x, k), lerp(5, land.y, k), lerp(GT.z + 4, land.z, k)); flap = true; rotY = 0; }
      else if (t < a + 2.0) { const u = (t - a - 0.7) / 0.43, k = Math.floor(u), f = u - k; gp = V3(land.x + 0.42 * (Math.min(2, k) + (k < 2 ? ease.inOut(f) : 0)), land.y + (k < 2 ? Math.sin(f * Math.PI) * 0.35 : 0), land.z); rotY = 0; flap = k < 2 && f > 0.2 && f < 0.8; }
      else if (t < a + 2.6) { const k = prog(t, a + 2.0, 0.6, ease.out); gp = V3(lerp(land.x + 0.84, GT.x + 1.05, k), 0.92 + Math.sin(k * Math.PI) * 0.5, lerp(land.z, GT.z + 0.45, k)); flap = k < 0.95; rotY = -0.4; }
      else { gp = V3(GT.x + 1.05, 0.92, GT.z + 0.45); rotY = -0.4 - 0.9 * prog(t, a + 2.6, 0.6) + Math.sin(t * 10) * (t > a + 3.0 ? 0.08 : 0); }
      prints.forEach((p, k) => (p.visible = t > a + 0.7 + k * 0.43));
      const lift = prog(t, a + 2.5, 1.5, ease.inOut);
      tileP = TILE_HOME.clone().lerp(TILE_ROOF, lift); tileP.y += Math.sin(lift * Math.PI) * 4; tileR = lift * Math.PI * 2;
      gagWorker.rotation.y = -prog(t, a + 2.2, 0.4) * 1.2; gagWorker.position.y = Math.abs(Math.sin(t * 6)) * 0.05;
    } else prints.forEach((p, k) => (p.visible = t >= T0(14)));
    if (t >= T0(14)) tileP = TILE_ROOF.clone();
    heroTile.position.copy(tileP); heroTile.rotation.set(0, 0, tileR);
    heroTile.visible = t >= T0(4) && (t < T0(14) || false);
    if (t >= T0(18) - 0.01) { gp = GUS_END.clone(); const bob = Math.max(0, Math.sin(t * 7)); gp.x += Math.cos(gusEndRot) * bob * 0.1; gp.z -= Math.sin(gusEndRot) * bob * 0.1; flap = false; rotY = gusEndRot + Math.sin(t * 2.3) * 0.18; gs = GS; }
    gus.visible = !!gp;
    gagWorker.visible = t < T0(14);
    if (gp) { gus.position.copy(gp); gus.rotation.y = rotY; gus.scale.setScalar(gs); gus.userData.flap(t, flap); }
    if (t >= T0(18) - 0.01) gus.children.forEach(o => { if (o.userData.side) o.rotation.x = 1.25 * o.userData.side; });
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), an = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(an) * r, cy + lerp(h0, h1, k), cz + Math.cos(an) * r], look: [cx, cy + ly, cz] }; };
  const GS = 1.0;
  let gusEndRot = 0;
  const GUS_NDC = 0.48, GUS_D0 = 7.6, GUS_D1 = 7.2, END_A0 = 1.0, END_A1 = 0.25;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * GS;
    const an = lerp(END_A0, END_A1, u), d = lerp(GUS_D0, GUS_D1, u);
    const back = V3(Math.sin(an), 0, Math.cos(an));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.3 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  // Gus faces a front three-quarter view: turned 0.8 rad off the camera direction
  { const b = V3(Math.sin(0.5), 0, Math.cos(0.5)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), 0.85); gusEndRot = Math.atan2(-f.z, f.x); }
  // check that the final camera sees Gus unobstructed (scene meshes only, Gus excluded)
  { const blockers = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { let p = o, g = false; while (p) { if (p === gus) g = true; p = p.parent; } if (!g && o !== perch) blockers.push(o); } });
    for (const u of [0, 0.5, 1]) { const c = finalCam(0, u); if (!kit.isClear(blockers, c.pos, GUS_END.toArray(), 0.8)) console.error('final shot blocked at u=' + u); } }

  // post: screen-space labels and bubbles
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = false;
  const BAND_LO = -0.18, BAND_HI = 0.18;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, frac = 0.07, pd = 0.4) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam_);
    if (z > 1) { b.visible = false; return; }
    const hh = frac * 2;
    if (y > BAND_LO - hh && y < BAND_HI) y = BAND_HI + 0.02;
    y = clamp(y, -0.92, 0.9 - hh); x = clamp(x, -0.85, 0.5);
    screenPlace(b, cam_, x, y, frac, pk(t, t0, pd));
  };
  const top = (o, t, t0, t1, frac = 0.075, oy = 0.76) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, 0, oy, frac, pk(t, t0)); };
  const post = (t, cam) => {
    cam_ = cam;
    top(Lb.deg, t, wt(/forty|45/i, 2), T0(3), 0.1);
    top(Lb.ruins, t, wt(/ruins/i, 3), T0(4));
    top(Lb.mix, t, wt(/cement/i, 5), T0(6), 0.06);
    top(Lb.pct, t, T0(6) + 0.1, T0(7));
    top(Lb.trucks, t, wt(/steel/i, 7), T0(8));
    top(Lb.mortar, t, wt(/gypsum|mortar/i, 8), T0(9), 0.065);
    top(Lb.layers, t, T0(9) + 0.5, T0(10));
    top(Lb.nosteel, t, wt(/steel/i, 10), T0(11));
    top(Lb.comp, t, T0(10) + 0.9, T0(11), 0.065, -0.72);
    const c0 = T0(11) + 0.2, c1 = wt(/200|thousand/i, 11, 2.0);
    counts.forEach((c, k) => { const ta = c0 + (c1 - c0) * k / 7; top(c, t, ta, k === 7 ? T0(12) : c0 + (c1 - c0) * (k + 1) / 7, k === 7 ? 0.11 : 0.09); });
    top(Lb.jobs, t, wt(/train/i, 12), T0(13));
    top(Lb.stone, t, wt(/stone/i, 14), T0(15));
    top(Lb.heat, t, T0(15) + 0.6, T0(16), 0.07);
    top(Lb.cool, t, wt(/cool/i, 15), T0(16), 0.07, -0.72);
    top(Lb.award, t, wt(/award/i, 16, 1.5), T0(17), 0.07);
    top(Lb.title, t, T0(17) + 0.5, T0(18), 0.1, 0.74); top(Lb.sub, t, T0(17) + 1.0, T0(18), 0.055, 0.5);
    // gag bubbles
    const a = T0(13);
    bubbleAt(Bb.hm, t, a + 0.9, a + 2.0, headW().add(V3(0, 0.3, 0)), 0.09, 0.15);
    bubbleAt(Bb.mine, t, a + 3.0, T0(14), headW().add(V3(0, 0.3, 0)), 0.1, 0.15);
    if (t >= T0(18) + 0.6) {
      const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(Bb.next, cam, hx + 0.14, Math.min(ty - 0.02, -0.39), 0.1, pk(t, T0(18) + 0.6));
    } else Bb.next.visible = false;
    if (DEBUG && t >= T0(18)) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      const hp = toScreen(headTopW(), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% top=${((1 - y1) * 50).toFixed(1)}% headTop=${((1 - hp[1]) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}% x=${((x0 + 1) * 50).toFixed(0)}-${((x1 + 1) * 50).toFixed(0)}%`);
    }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.12 }), post);
  // S0 hook: fast low run through the bush, past elephants and baobabs, rising onto the empty site
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), x = lerp(300, 46, 1 - Math.pow(1 - u, 1.4)), y = lerp(1.4, 9, Math.pow(k, 3)), z = lerp(62, 40, Math.pow(k, 2));
    const lk = V3(x - 22, 1.6, 62).lerp(V3(0, 2, 0), Math.pow(k, 2.0));
    return { pos: [x, y, z], look: lk.toArray() };
  });
  // S1 convoy + box assembly
  dir.follow(T0(1), (t, u) => { const k = K(u); return { pos: [lerp(70, 34, k), lerp(5, 14, k), lerp(46, 34, k)], look: [lerp(56, 2, k), lerp(2, 4, k), lerp(33, 0, k)] }; });
  // S2 baking box + thermometer (one shot)
  dir.follow(T0(2), lin([16, 12, 26], [-6, 6.5, 26], [0, 6, 0], [-15, 7.5, 13]));
  // S3 hilltop ruins
  dir.follow(T0(3), (t, u) => { const k = K(u), an = lerp(1.25, 0.15, k), r = lerp(50, 26, k); return { pos: [HX + Math.sin(an) * r, 27 + lerp(16, 9, k), HZ + Math.cos(an) * r], look: [HX + Math.sin(an - 0.5) * 6, 27 + lerp(-2, 1.2, k), HZ + Math.cos(an - 0.5) * 6] }; });
  // S4-S5 soil, diggers, then the presses
  dir.follow(T0(4), (t, u) => {
    if (t < T0(5)) { const k = K((t - T0(4)) / D(4)); return { pos: [lerp(35, 40.5, k), lerp(2.4, 3.4, k), lerp(-6.5, -3.5, k)], look: [36, lerp(1.0, 1.6, k), 2] }; }
    const k = K((t - T0(5)) / (T0(6) - T0(5))); return { pos: [lerp(24, 31, k), lerp(3.2, 4.2, k), lerp(11, 11.5, k)], look: [lerp(26, 33, k), 1.3, 16] };
  });
  // S6 stacks: dolly along the pallets
  dir.follow(T0(6), lin([18, 3.5, 3], [32, 6, 2], [24, 0.8, 9], [36, 1.2, 10]));
  // S7 steel truck tries to come back
  dir.follow(T0(7), lin([60, 4, 44], [46, 6, 46], [56, 2, 33], [40, 2, 32]));
  // S8 the first course of tiles, close to the base
  dir.follow(T0(8), (t, u) => { const k = K(u), an = lerp(0.2, 1.1, k); return { pos: [Math.sin(an) * 13, lerp(2.0, 3.6, k), Math.cos(an) * 11], look: [Math.sin(an) * 6, 1.2, Math.cos(an) * 4] }; });
  // S9-S10 orbit while layers grow, then x-ray with compression
  dir.follow(T0(9), (t, u) => {
    if (t < T0(10)) { const k = K((t - T0(9)) / D(9)); return { pos: [Math.sin(lerp(-0.6, 0.0, k)) * 20, lerp(9, 7, k), Math.cos(lerp(-0.6, 0.0, k)) * 20], look: [0, 3, 0] }; }
    const k = K((t - T0(10)) / (T0(11) - T0(10))), an = lerp(0.1, 0.8, k); return { pos: [Math.sin(an) * lerp(19, 17, k), lerp(11, 9, k), Math.cos(an) * lerp(19, 17, k)], look: [0, 4, 0] };
  });
  // S11 counter: fast low dolly over the growing stacks
  dir.follow(T0(11), lin([16, 9, 17], [36, 11, 19], [24, 2, 8], [42, 2.5, 7], ease.linear));
  // S12 workers on the new vaults
  dir.follow(T0(12), orbitF(-4, 0, -9, 30, 24, 14, 10, 2.4, 1.5, 2));
  // S13 Gus gag: close on the press table, then tracking the flying tile toward the roof
  dir.follow(T0(13), (t, u) => {
    const a = T0(13), k = prog(t, a + 2.4, 1.7, ease.inOut), d = (t - a) * 0.12;
    const p0 = V3(GT.x + 0.6 - d, 2.2, GT.z + 3.8), l0 = V3(GT.x - 0.1, 1.0, GT.z);
    const p1 = V3(GT.x + 5, 3.8, GT.z + 9), l1 = V3(11, 2.2, 8);
    return { pos: p0.lerp(p1, k).toArray(), look: l0.lerp(l1, k).toArray() };
  });
  // S14 stone cladding: orbit with outcrops behind
  dir.follow(T0(14), orbitF(-2, 0, -6, 40, 30, 12, 8, -0.3, 0.45, 2));
  // S15 thermal x-ray: close, low
  dir.follow(T0(15), lin([-12, 4, 15], [-4, 3.2, 13], [0, 2.4, 0], [2, 2.2, -1]));
  // S16 award: visitors walking up, confetti
  dir.follow(T0(16), lin([5, 2.2, 31], [3.5, 3.4, 24], [0, 3.5, 6], [0, 4, 0]));
  // S17 golden reveal orbit
  dir.follow(T0(17), orbitF(-3, 0, -7, 62, 46, 24, 13, 0.9, 0.2, 3));
  dir.follow(T0(18), finalCam);

  dir.punch([wt(/bakes/i, 2), wt(/forty|45/i, 2), wt(/ruins/i, 3), T0(4) + 0.1, wt(/ninety|95/i, 6), wt(/steel/i, 7), wt(/steel/i, 10), wt(/200|thousand/i, 11), wt(/footprint/i, 13), wt(/stone/i, 14), wt(/award/i, 16), T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/forty|45/i, 2), wt(/ruins/i, 3), wt(/cement/i, 5), T0(6) + 0.1, wt(/steel/i, 7), wt(/gypsum|mortar/i, 8), T0(9) + 0.5, wt(/steel/i, 10), wt(/train/i, 12), T0(13) + 0.9, T0(13) + 3.0, wt(/stone/i, 14), T0(15) + 0.6, wt(/award/i, 16), T0(17) + 0.5, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 8; k++) sfx.push({ t: T0(11) + 0.2 + (wt(/200|thousand/i, 11, 2.0) - T0(11) - 0.2) * k / 7, type: 'pop' });
  for (let k = 0; k < 3; k++) sfx.push({ t: T0(13) + 0.7 + k * 0.43, type: 'pop' });
  sfx.push({ t: T0(1) + 1.4, type: 'thud' }, { t: T0(1) + 2.6, type: 'thud' }, { t: T0(3) + 2.4, type: 'thud' }, { t: T0(13) + 4.0, type: 'ding' }, { t: wt(/award/i, 16), type: 'ding' }, { t: wt(/200|thousand/i, 11), type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

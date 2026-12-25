// Maunsell Sea Forts — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { fm, waveH, seaPatch, spray, withFollow, placeHud, bandGuard, movRod, setRod, NAVY, navyFort, ARMY, armyTower, tug, barge, cargoShip, workBoat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const atW = (re, i, fb) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : fb; };
  if (renderer) renderer.localClippingEnabled = true;
  scene.fog.near = 320; scene.fog.far = 1500;
  const rad = d => d * Math.PI / 180;

  // ---------------- layout ----------------
  const SHORE = -150;                         // land for z < SHORE
  const DK = V(0, -9, -197);                  // dry dock floor centre (Gravesend-style yard)
  const N = V(-40, 0, 90);                    // first navy fort site
  const A = V(230, 0, 230);                   // army fort cluster centre
  const { PH, TH } = NAVY;
  const { HB, HH } = ARMY, ROOF = HB + HH + 1.4;

  const mats = {
    pontoon: fm(kit, 0xbdb6a8), pontoonDark: fm(kit, 0x9e978a), tower: fm(kit, 0xd6d0c4), window: fm(kit, 0x34414d),
    steel: fm(kit, 0x8e959c), steelDark: fm(kit, 0x5d646b), lamp: fm(kit, 0xfff2b0, { emissive: 0xffe07a, emissiveIntensity: 0.6 }),
  };
  // army tower materials are unique so they can rust over time
  const amats = {
    leg: kit.mat(0xcfc8bb, { unique: true }), brace: kit.mat(0x7d858c, { unique: true }), house: kit.mat(0x9aa1a7, { unique: true }),
    steel: kit.mat(0x8e959c, { unique: true }), steelDark: kit.mat(0x5d646b, { unique: true }), window: mats.window, lamp: mats.lamp,
  };
  Object.values(amats).forEach(m => (m.flatShading = true));
  const rustPairs = [[amats.leg, 0xcfc8bb, 0xa89a86], [amats.brace, 0x7d858c, 0x9a5a36], [amats.house, 0x9aa1a7, 0x9c7458], [amats.steel, 0x8e959c, 0xa0613d], [amats.steelDark, 0x5d646b, 0x6e4430]];

  // ---------------- sky ----------------
  const cloudMat = kit.mat(0xffffff, { unique: true, roughness: 1 }); cloudMat.flatShading = true; cloudMat.fog = false;
  const rCl = rng(42);
  for (let n = 0; n < 46; n++) {
    const g = new THREE.Group(), a = rCl() * Math.PI * 2, d = 650 + rCl() * 800; g.position.set(Math.cos(a) * d, 170 + rCl() * 180, Math.sin(a) * d); scene.add(g);
    for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); m.scale.set(35 + rCl() * 35, 12 + rCl() * 10, 26 + rCl() * 26); m.position.set((q - 1.5) * 40, rCl() * 10, rCl() * 20); g.add(m); }
  }

  // ---------------- sea (clipped at the shore so the dry dock stays dry) ----------------
  const clipShore = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -SHORE)];
  const farSea = kit.water(scene, [7000, 7000], [0, -1.4, 0]);
  farSea.material = new THREE.MeshStandardMaterial({ color: 0x2f78a3, roughness: 0.5, clippingPlanes: clipShore });
  const sea = seaPatch(scene, 400, 104, 0x2c74a0); sea.material.clippingPlanes = clipShore;
  const tHit = T0(2) + 80 / 45;               // the big wave reaches the naive wall
  const ridge = (x, z, t) => {
    if (t < T0(2) - 0.3 || t >= T0(4)) return 0;
    const xw = N.x - 80 + (t - T0(2)) * 45, dz = Math.abs(z - N.z);
    return 2.4 * Math.exp(-((x - xw) ** 2) / 70) * Math.exp(-(dz * dz) / 9000);
  };
  const seaA = t => (t < T0(1) ? 1.4 : t < T0(4) ? 1.15 : 0.95);
  const surf = (x, z, t) => waveH(x, z, t) * seaA(t) + ridge(x, z, t);
  const fx = spray(kit, scene, rng, 1100);

  // ---------------- land, dry dock, yard, town ----------------
  const landM = fm(kit, 0xb9b19f), quayM = fm(kit, 0xa59d8b);
  kit.box(scene, [1480, 14, 1400], 0, [-760, -12, SHORE - 700], { material: landM });
  kit.box(scene, [1480, 14, 1400], 0, [760, -12, SHORE - 700], { material: landM });
  kit.box(scene, [40, 14, 1305], 0, [0, -12, -245 - 652.5], { material: landM });
  kit.box(scene, [40, 3, 95], 0, [0, -12, -197.5], { material: quayM });            // dock floor, top at -9
  for (const s of [-1, 1]) for (let z = -240; z < -150; z += 10) kit.box(scene, [0.6, 0.6, 0.6], 0, [s * 21.5, 2, z], { material: fm(kit, 0x333333) }); // bollards
  const gate = kit.box(scene, [40, 12, 1.5], 0, [0, -10, SHORE - 0.75], { material: fm(kit, 0x5d646b) });
  const dockWater = new THREE.Mesh(new THREE.PlaneGeometry(40, 95), new THREE.MeshStandardMaterial({ color: 0x3a83ac, roughness: 0.4, flatShading: true }));
  dockWater.rotation.x = -Math.PI / 2; dockWater.position.set(0, -9, -197.5); dockWater.visible = false; scene.add(dockWater);
  const road = kit.plane(scene, [900, 10], 0x6b6e72, [0, 2.02, -268]);
  const town = kit.city(scene, [-460, -640, 460, -300], { seed: 9, minH: 6, maxH: 34, cell: 22, fill: 0.75 }); town.position.y = 2;
  const rT = rng(5);
  for (let i = 0; i < 70; i++) { const x = -300 + rT() * 600, z = -290 + rT() * -20; if (Math.abs(x) > 30) kit.tree(scene, [x, 2, z], 1.2 + rT()); }
  for (const [x, z, w, d, h] of [[-75, -262, 22, 30, 10], [78, -262, 26, 24, 12], [-80, -185, 18, 20, 8], [84, -190, 20, 24, 9]]) {
    kit.box(scene, [w, h, d], 0, [x, 2, z], { material: fm(kit, 0xc9b49a) });
    const roof = kit.box(scene, [w + 1, 1, d + 1], 0, [x, 2 + h, z], { material: fm(kit, 0x7d6a55) });
  }
  // stacks of steel + timber in the yard
  for (let i = 0; i < 8; i++) kit.box(scene, [6, 1.2, 2], 0, [-34 - (i % 2) * 7, 2 + Math.floor(i / 2) * 1.2, -170], { material: fm(kit, i % 2 ? 0x8e959c : 0x8a6a4a) });
  const CR = [-28, -238], crane = kit.crane(scene, CR, 52, 50);
  const yardCrowd = [...kit.crowd(scene, 26, [-70, -255, -25, -158], 2, 3), ...kit.crowd(scene, 26, [25, -255, 70, -158], 2, 4)];
  const pitCrowd = [...kit.crowd(scene, 10, [-18, -240, -12, -160], -9, 6), ...kit.crowd(scene, 10, [12, -240, 18, -160], -9, 8)];
  const trucks = [];
  for (let n = 0; n < 7; n++) trucks.push({ c: kit.car(scene, [0, 2, 0], style.PALETTE.cars[n % 7], 0), x0: n * 130, v: n % 2 ? 11 : -9, z: n % 2 ? -266 : -270 });

  // ---------------- ships and boats ----------------
  const ships = [
    { g: cargoShip(kit, scene, 0x3a3f47), x0: -112, z: 85, v: -12 },
    { g: cargoShip(kit, scene, 0x7b2f2a), x0: 400, z: 420, v: -10 },
    { g: cargoShip(kit, scene, 0x2d4f6b), x0: -300, z: 540, v: 9 },
  ];
  const buoys = [];
  for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); const c = n % 2 ? 0x2f9e5a : 0xe8402f;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 2.4, 10), fm(kit, c)); b.position.y = 0.6; b.castShadow = true; g.add(b);
    const tp = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), fm(kit, c)); tp.position.y = 2.6; g.add(tp);
    kit.box(g, [1.9, 0.3, 1.9], 0, [0, -0.2, 0], { material: fm(kit, 0xf4f1ea) });
    buoys.push({ g, x: -160 + n * 15, z: n % 2 ? 64 : 67.5 }); }
  const wb = workBoat(kit, scene, 3);
  const NB = V(N.x + 9, 0, N.z - 7);

  // ---------------- naive wall (S1-S3) ----------------
  const wallBlocks = [], rW = rng(12);
  for (let row = 0; row < 3; row++) for (let c = 0; c < 6; c++) {
    const b = kit.box(scene, [1.9, 1.2, 1.3], 0, [0, 0, 0], { material: fm(kit, 0xc9c2b4), center: true });
    const home = V(N.x - 5.4 + c * 2.0 + (row % 2) * 0.6, -0.6 + row * 1.25, N.z);
    wallBlocks.push({ b, home, tIn: T0(1) + 0.3 + (row * 6 + c) * (D(1) * 0.75 / 18), v: V(10 + rW() * 10, 4 + rW() * 7, (rW() - 0.5) * 10), w: V(rW() * 6, rW() * 6, rW() * 6) });
  }

  // ---------------- hook ghosts: translucent tower silhouettes rising out of the sea ----------------
  const ghostM = kit.mat(0xff8a3d, { unique: true, transparent: true, opacity: 0.45, emissive: 0xff6b1d, emissiveIntensity: 0.35 }); ghostM.depthWrite = false;
  const ghostTower = (parent, kind) => {
    const g = new THREE.Group(); parent.add(g);
    if (kind === 'navy') { for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 18, 12), ghostM); c.position.set(0, 9, s * 13); g.add(c); } kit.box(g, [17, 5, 42], 0, [0, 18, 0], { material: ghostM }); }
    else { for (const [x, z] of [[-3.8, -3.8], [3.8, -3.8], [3.8, 3.8], [-3.8, 3.8]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 16, 8), ghostM); l.position.set(x, 7, z); g.add(l); } kit.box(g, [12, 7, 12], 0, [0, 15, 0], { material: ghostM }); }
    g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    return g;
  };
  const hookGhosts = [[-70, 205, 'navy', 0.4], [30, 175, 'army', 0.9], [-150, 175, 'army', 1.3], [60, 250, 'army', 1.7], [-10, 300, 'navy', 2.1]].map(([x, z, k, t0]) => { const g = ghostTower(scene, k); g.position.set(x, 0, z); g.rotation.y = x * 0.01; return { g, t0 }; });

  // ---------------- the navy fort (built in the dock) + 3 sisters ----------------
  const fort = navyFort(kit, scene, mats);
  const { pontoon, towers, deck } = fort.userData;
  const ribs = fort.children.filter(o => o.isMesh && o.material === mats.pontoonDark);
  const rebarM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.25 });
  const rebar = [];
  for (let x = -9; x <= 9; x += 3) rebar.push({ r: kit.rod(scene, [x, -8.7, DK.z - 25], [x, -8.7, DK.z + 25], 0.12, 0, { material: rebarM }), d: Math.abs(x) * 0.02 });
  for (let z = -24; z <= 24; z += 3) rebar.push({ r: kit.rod(scene, [-10, -8.7 + 0.15, DK.z + z], [10, -8.7 + 0.15, DK.z + z], 0.12, 0, { material: rebarM }), d: 0.2 + Math.abs(z) * 0.01 });
  const cages = [];
  for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cages.push(kit.rod(scene, [Math.cos(a) * 3.3, -9 + PH, DK.z + s * NAVY.TZ + Math.sin(a) * 3.3], [Math.cos(a) * 3.3, -9 + PH + TH, DK.z + s * NAVY.TZ + Math.sin(a) * 3.3], 0.1, 0, { material: rebarM })); }
  for (const s of [-1, 1]) for (let y = 2; y < TH; y += 3) { const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.09, 4, 18), rebarM); ring.rotation.x = Math.PI / 2; ring.position.set(0, -9 + PH + y, DK.z + s * NAVY.TZ); scene.add(ring); cages.push(ring); ring.userData.y = y; }
  const tugs = [tug(kit, scene, 0x2d3a46), tug(kit, scene, 0x7b2f2a)];
  const towM = kit.mat(0x222222, { unique: true });
  const towLines = [movRod(scene, towM, 0.12), movRod(scene, towM, 0.12)];
  const sisters = [[-190, 40, 0.6], [-150, 265, -0.3], [45, 310, 0.2]].map(([x, z, r]) => { const g = navyFort(kit, scene, mats); g.position.set(x, -12, z); g.rotation.y = r; g.visible = false; return g; });
  const pulseM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8 });
  const pulses = [N, ...sisters.map(g => g.position)].map(p => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.6, 4, 40), pulseM); m.rotation.x = Math.PI / 2; m.position.set(p.x, 0.8, p.z); m.visible = false; scene.add(m); return m; });

  // ---------------- army cluster ----------------
  const angG = [-90, -18, 54, 126, 198].map(rad), RG = 26;
  const posC = A.clone();
  const posG = angG.map(a => V(A.x + Math.cos(a) * RG, 0, A.z + Math.sin(a) * RG));
  const posL = V(A.x + Math.cos(rad(72)) * 52, 0, A.z + Math.sin(rad(72)) * 52);
  const ctrl = armyTower(kit, scene, amats, 'control'); ctrl.position.copy(posC);
  const guns = posG.map((p, i) => { const g = armyTower(kit, scene, amats, 'gun'); g.position.copy(p); g.rotation.y = -angG[i]; return g; });
  const light = armyTower(kit, scene, amats, 'light'); light.position.copy(posL); light.rotation.y = -rad(72);
  const armyAll = [ctrl, ...guns, light];
  const walkM = fm(kit, 0x6d747b), railM = fm(kit, 0x4a5056);
  const mkWalk = (a, b) => {
    const g = new THREE.Group(); g.position.set(a.x, ROOF - 0.5, a.z); g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); scene.add(g);
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    kit.box(g, [L, 0.5, 1.8], 0, [L / 2, 0, 0], { material: walkM });
    for (const s of [-1, 1]) kit.box(g, [L, 0.12, 0.12], 0, [L / 2, 1.0, s * 0.9], { material: railM });
    for (let x = 2; x < L; x += 3) for (const s of [-1, 1]) kit.box(g, [0.1, 1.0, 0.1], 0, [x, 0.4, s * 0.9], { material: railM });
    for (let x = 8; x < L - 7; x += 6) { const tr = kit.box(g, [0.3, 1.6, 0.3], 0, [x, -1.6, 0], { material: railM }); }
    g.userData.L = L; return g;
  };
  const walks = posG.map(p => mkWalk(posC, p));
  const walkL = mkWalk(posG[2], posL);
  const armyGhosts = [...posG, posL].map(p => { const g = ghostTower(scene, 'army'); g.position.copy(p); g.visible = false; return g; });
  const walkers = []; for (let n = 0; n < 8; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1.0), w: walks[n % 5], v: (n % 2 ? 1 : -1) * (1.4 + (n % 3) * 0.4), o: n * 3.7 });
  // barges + tug for the searchlight tower
  const outL = V(Math.cos(rad(72)), 0, Math.sin(rad(72)));
  const perpL = V(-outL.z, 0, outL.x);
  const barges = [barge(kit, scene, 30, 6), barge(kit, scene, 30, 6)];
  const tugL = tug(kit, scene, 0x2d4f6b);
  const towL = movRod(scene, towM, 0.12);
  // volunteers' boat + new brace + radio mast (S19) on gun tower G0 (shore side)
  const G0 = guns[0];
  const vBoat = workBoat(kit, scene, 3);
  const galvM = kit.mat(0xe9eef2, { unique: true, metalness: 0.4, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0.15 });
  const L4 = ARMY.LEG;
  // G0 is rotated by -angG[0] = +90deg: its local +x face is the world -z (shore) side
  const newBrace = kit.rod(G0, [L4, -1, L4], [L4, 6.5, -L4], 0.26, 0, { material: galvM });
  const newBrace2 = kit.rod(G0, [L4, -1, -L4], [L4, 6.5, L4], 0.26, 0, { material: galvM });
  const oldBraces = G0.userData.braces.filter(b => { const p = b.position, d = new THREE.Vector3(0, 1, 0).applyQuaternion(b.quaternion); return Math.abs(p.x - L4) < 0.01 && Math.abs(d.x) < 0.01 && p.y < 0; });
  const mast = new THREE.Group(); G0.userData.house.add(mast); mast.position.set(3, HH + 1.4, 3);
  kit.rod(mast, [0, 0, 0], [0, 14, 0], 0.12, 0, { material: fm(kit, 0x3a3f47) });
  for (let y = 4; y < 14; y += 3) kit.box(mast, [3 - y * 0.12, 0.12, 0.12], 0, [0, y, 0], { material: fm(kit, 0x3a3f47) });
  const mastLamp = kit.box(mast, [0.5, 0.5, 0.5], 0, [0, 14, 0], { material: kit.mat(0xff3b2e, { unique: true, emissive: 0xff3b2e, emissiveIntensity: 1 }) });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const gusPts = [];
  { const dirC = posC.clone().sub(posG[0]).normalize(); const a = posG[0].clone().addScaledVector(dirC, 5), b = posC.clone().addScaledVector(dirC, -5);
    gusPts.push(a, b);
    const a0 = Math.atan2(b.z - posC.z, b.x - posC.x);
    for (let k = 1; k <= 24; k++) { const an = a0 + k / 24 * Math.PI * 2; gusPts.push(V(posC.x + Math.cos(an) * 5, 0, posC.z + Math.sin(an) * 5)); }
    gusPts.push(a.clone()); }
  const gusLen = [0]; for (let i = 1; i < gusPts.length; i++) gusLen.push(gusLen[i - 1] + gusPts[i].distanceTo(gusPts[i - 1]));
  const gusAt = s => { s = clamp(s, 0, gusLen.at(-1)); let i = 1; while (i < gusLen.length - 1 && gusLen[i] < s) i++; const k = (s - gusLen[i - 1]) / Math.max(1e-6, gusLen[i] - gusLen[i - 1]); const p = gusPts[i - 1].clone().lerp(gusPts[i], k); const d = gusPts[i].clone().sub(gusPts[i - 1]); return { p, h: Math.atan2(d.z, d.x) }; };
  const trail = []; for (let s = 1.5; s < gusLen.at(-1) - 1; s += 2.2) { const { p } = gusAt(s); const m = kit.box(scene, [0.55, 0.08, 0.55], 0, [p.x, ROOF + 0.02, p.z], { material: fm(kit, 0xffffff) }); m.visible = false; trail.push({ m, s }); }
  const tG0 = T0(17) + 0.15, tG1 = T0(18) - 0.55;
  const gusS = t => gusLen.at(-1) * ease.inOut(clamp((t - tG0) / (tG1 - tG0)));
  const bHuh = kit.bubble(scene, 'Wait... again?', [0, 0, 0], 2.6); bHuh.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); bNext.visible = false;
  const gusLand = V(A.x + 4.6, ROOF, A.z - 4.6);

  // ---------------- HUD labels (fixed screen spots, clear of the caption band) ----------------
  const hud = [];
  const H = (text, t0, t1, sy = 0.68, frac = 0.075, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ spr: s, t0, t1, sx: 0, sy, frac }); return s; };
  const w50 = atW(/^50|fifty/i, 6, T0(6) + 2.2), w18 = atW(/^18|eighteen/i, 6, T0(6) + 5), w4500 = atW(/^4|four/i, 7, T0(7) + 2.2);
  const w30 = atW(/^30|thirty/i, 10, T0(10) + 1.2), w1942 = atW(/^1942|nineteen/i, 11, T0(11) + 1.6);
  const w7 = atW(/^seven/i, 14, T0(14)), w4 = atW(/^four/i, 14, T0(14) + 2.0), w15 = atW(/^15|fifteen/i, 16, T0(16) + 1.4);
  const w80 = atW(/^80|eighty/i, 18, T0(18) + 1.5), w7b = atW(/^seven/i, 18, T0(18) + 4.3);
  H('OPEN SEA', 0.9, T0(1), 0.70, 0.08);
  H('WASHED AWAY', tHit + 0.25, T0(4), 0.70, 0.08, { color: '#ff5a3c', stroke: '#ffffff' });
  H('BUILD IT ON LAND', T0(4) + 0.6, T0(5), 0.70, 0.075);
  H('PONTOON ≈ 50 M', w50 - 0.05, T0(7), 0.70, 0.07);
  H('TOWERS 18 M TALL', w18 - 0.05, T0(7), 0.36, 0.065);
  H('≈ 4,500 T', w4500 - 0.05, T0(8), 0.70, 0.09);
  H('30°', w30 - 0.05, T0(11), 0.70, 0.11, { color: '#ffd23c' });
  H('4 NAVY FORTS', T0(11) + 0.1, T0(12), 0.70, 0.075);
  H('1942', w1942 - 0.05, T0(12), 0.36, 0.07);
  H('7 TOWERS', w7 - 0.05, T0(15), 0.70, 0.075);
  H('4 LEGS EACH', w4 - 0.05, T0(15), 0.36, 0.065);
  H('≈ 15 KM TO LAND', w15 - 0.05, T0(17), 0.70, 0.075);
  H('80+ YEARS', w80 - 0.05, T0(19), 0.70, 0.08);
  H('RED SANDS: ALL 7 STANDING', w7b - 0.05, T0(19), 0.36, 0.055);
  H('MAUNSELL SEA FORTS', T0(20) + 0.5, T0(21) + 0.5, 0.74, 0.085, { color: '#fff4dc' });
  H('Thames Estuary · 1942–43', T0(20) + 1.0, T0(21) + 0.5, 0.40, 0.05);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);
  const bob = (g, x, z, t, k = 0.6, base = 0) => { g.position.y = base + surf(x, z, t) * k; g.rotation.z = Math.sin(t * 1.7 + x) * 0.03; g.rotation.x = Math.sin(t * 1.3 + z) * 0.03; };

  // navy fort state
  const P0 = V(0, 0, DK.z), P1 = V(0, 0, -60), P2 = V(N.x, 0, N.z);
  const bez = k => { const a = P0.clone().lerp(P1, k), b = P1.clone().lerp(P2, k); return a.lerp(b, k); };
  const bezT = k => { const a = P1.clone().sub(P0).lerp(P2.clone().sub(P1), k); return a; };
  const tTow0 = T0(9) + 0.15, tTow1 = T0(9) + D(9) * 0.78;
  const dockWL = t => t < T0(8) ? -9 : lerp(-9, 0, prog(t, T0(8) + 0.05, 1.3, ease.inOut));
  const finalRy = Math.atan2(bezT(1).x, bezT(1).z);
  const fortState = t => {
    if (t < tTow0) return { p: V(0, Math.max(-9, dockWL(t) - 3.5), DK.z), ry: 0, rz: 0 };
    if (t < T0(10)) { const k = prog(t, tTow0, tTow1 - tTow0, ease.inOut), p = bez(k), d = bezT(k); p.y = -3.5 - 1.6 * prog(t, tTow1, T0(10) - tTow1); return { p, ry: Math.atan2(d.x, d.z), rz: 0, k }; }
    const tEnd = T0(10) + D(10) * 0.9, u = clamp((t - T0(10)) / (tEnd - T0(10)));
    const y = lerp(-5.1, -12, ease.inOut(u));
    let tilt = 0; if (t < w30) tilt = ease.out(clamp((t - T0(10)) / (w30 - T0(10)))); else tilt = 1 - ease.inOut(clamp((t - w30) / (tEnd - w30)));
    return { p: V(N.x, y, N.z), ry: finalRy, rz: rad(30) * tilt };
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    fx.userData.update(t);

    // ships + trucks + crowds
    ships.forEach((s, n) => { const x = -700 + ((((s.x0 + s.v * t) + 700) % 1400) + 1400) % 1400; s.g.position.x = x; s.g.position.z = s.z; s.g.rotation.y = s.v > 0 ? 0 : Math.PI; bob(s.g, x, s.z, t, 0.25); });
    trucks.forEach(tr => { const x = -400 + ((((tr.x0 + tr.v * t) + 400) % 800) + 800) % 800; tr.c.position.set(x, 2, tr.z); tr.c.rotation.y = tr.v > 0 ? 0 : Math.PI; });
    yardCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const sgn = x0 < 0 ? -1 : 1; p.position.x = sgn * (25 + ((Math.abs(x0) - 25 + t * (1.2 + (n % 4) * 0.4)) % 45)); p.position.y = 2 + Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    pitCrowd.forEach((p, n) => { const z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z); p.position.z = -240 + ((z0 + 240 + t * (1.5 + (n % 3) * 0.5)) % 80); p.visible = t >= T0(4) && t < T0(8) + 0.4; });

    buoys.forEach(b => { b.g.position.set(b.x, 0, b.z); b.g.visible = t < T0(4); bob(b.g, b.x, b.z, t, 0.8, 0); b.g.rotation.z = Math.sin(t * 2.1 + b.x) * 0.15; });
    // hook ghosts
    hookGhosts.forEach(({ g, t0 }) => { const k = prog(t, t0, 0.9, ease.out), out = prog(t, T0(1) + 0.6, 0.6); g.visible = k > 0.01 && out < 0.99; g.position.y = lerp(-26, 0, k) - 26 * out; });

    // work boat + naive wall
    wb.visible = t < T0(4); wb.position.x = NB.x + Math.sin(t * 0.4) * 1.5; wb.position.z = NB.z; wb.rotation.y = 0.2; bob(wb, NB.x, NB.z, t, 0.7, 0.2);
    wb.userData.crew.forEach((p, n) => (p.rotation.z = Math.sin(t * 6 + n) * 0.25));
    wallBlocks.forEach(({ b, home, tIn, v, w }, n) => {
      if (t < tIn || t >= T0(4)) { b.visible = false; return; }
      b.visible = true;
      const dt = t - (tHit + (n % 6) * 0.03);
      if (dt < 0) { const k = prog(t, tIn, 0.35, ease.back); b.position.copy(home); b.position.y += (1 - k) * 4; b.scale.setScalar(Math.max(0.01, k)); b.rotation.set(0, 0, 0); }
      else { b.position.set(home.x + v.x * dt, home.y + v.y * dt - 9.8 * dt * dt * 0.5, home.z + v.z * dt); b.rotation.set(w.x * dt, w.y * dt, w.z * dt); b.visible = b.position.y > -3; }
    });

    // dry dock: rebar, pontoon, towers, deck
    rebar.forEach(({ r, d }) => kit.growRod(r, t >= T0(5) - 0.05 && t < T0(7) + 0.3 ? prog(t, T0(5) + d, 0.6, ease.out) : 0));
    cages.forEach((c, n) => {
      const k = t >= T0(5) && t < T0(7) + 0.3 ? prog(t, T0(5) + 0.4 + (n % 12) * 0.03, 0.8, ease.out) : 0;
      if (c.userData.len) kit.growRod(c, k); else { c.visible = k > 0 && k * TH >= c.userData.y; }
    });
    const fs = fortState(t);
    fort.position.copy(fs.p); fort.rotation.set(0, fs.ry, fs.rz);
    const kp = t < T0(6) ? 0 : prog(t, T0(6) + 0.25, 1.3, ease.out);
    fort.visible = t >= T0(6);
    pontoon.scale.y = Math.max(0.01, kp); pontoon.position.y = PH * kp / 2; ribs.forEach(r => (r.visible = kp > 0.97));
    const kt = prog(t, w18 - 1.6, 1.7, ease.out);
    towers.forEach(tg => { tg.scale.y = Math.max(0.01, kt); tg.visible = kt > 0.01; });
    const tDeck0 = T0(7) + 0.15, tDeckL = tDeck0 + 1.7;
    deck.visible = t >= tDeck0; deck.position.y = PH + TH + 30 * (1 - prog(t, tDeck0, 1.7, ease.inOut));
    if (t >= tDeckL && t < tDeckL + 0.5) fort.position.y += Math.sin((t - tDeckL) * 40) * 0.15 * (1 - (t - tDeckL) / 0.5);
    // crane: swing idly, then carry the deck
    if (t >= tDeck0 - 0.3 && t < T0(8)) { const dp = deck.getWorldPosition(new THREE.Vector3()); crane.aim(dp.x, dp.y + 1.2, dp.z); }
    else { const a = t * 0.5; crane.aim(CR[0] + Math.cos(a) * 32, 22 + Math.sin(t * 1.3) * 4, CR[1] + Math.sin(a) * 32); }
    // flooding + gate
    gate.position.y = -10 + 6 - 6 - 14 * prog(t, T0(8), 0.6, ease.in) + 0;
    dockWater.visible = t >= T0(8); dockWater.position.y = dockWL(t) + (t > T0(8) ? Math.sin(t * 5) * 0.08 : 0);
    // tugs + tow lines
    const towOn = t >= T0(8) && t < T0(10);
    tugs.forEach((g, i) => {
      g.visible = towOn;
      if (!towOn) return;
      const k = fs.k ?? 0, ahead = clamp(k + 0.11 + i * 0.03, 0, 1.2);
      let p = ahead <= 1 ? bez(ahead) : bez(1).add(bezT(1).normalize().multiplyScalar((ahead - 1) * 260));
      const d = bezT(Math.min(1, ahead)).normalize(); const side = V(d.z, 0, -d.x).multiplyScalar(i ? 5 : -5);
      if (t < tTow0) p = V(0, 0, SHORE + 30 + i * 10).add(V(i ? 5 : -5, 0, 0));
      p.add(side); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(-d.z, d.x); bob(g, p.x, p.z, t, 0.5, 0.3);
      const bow = fort.localToWorld(V(i ? 4 : -4, PH + 0.3, NAVY.PL / 2)), stern = g.localToWorld(V(-6, 1.3, 0));
      setRod(towLines[i], [bow.x, bow.y, bow.z], [stern.x, stern.y, stern.z]);
    });
    towLines.forEach(l => { if (!towOn) l.visible = false; });

    // four navy forts (S11)
    sisters.forEach((g, i) => { const t0 = T0(11) + 0.4 + i * 0.55; g.visible = t >= t0; g.position.y = lerp(-3.5, -12, prog(t, t0, 0.9, ease.inOut)); });
    pulses.forEach((m, i) => { const t0 = T0(11) + (i ? 0.4 + (i - 1) * 0.55 : 0.1); const ph = ((t - t0) % 1.4) / 1.4; m.visible = inS(t, 11) && t >= t0; m.scale.setScalar(6 + ph * 34); m.material.opacity = 0.8 * (1 - ph); });

    // army cluster: ctrl appears at S12, guns rise in S14, light tower barged in S15
    const tRise = i => T0(14) + 0.15 + i * 0.28;
    ctrl.visible = t >= T0(12) - 0.05;
    ctrl.position.y = -30 * (1 - prog(t, T0(12) - 0.05, 0.8, ease.out));
    guns.forEach((g, i) => { g.visible = t >= tRise(i); g.position.y = -32 * (1 - prog(t, tRise(i), 0.9, ease.out)); });
    walks.forEach((w, i) => { const k = prog(t, tRise(i) + 0.7, 0.8, ease.out); w.visible = k > 0.01; w.scale.x = Math.max(0.01, k); });
    armyGhosts.forEach((g, i) => { const t0 = T0(12) + 0.7 + i * 0.18, t1 = i < 5 ? tRise(i) + 0.1 : T0(15) + 0.2; g.visible = t >= t0 && t < t1; if (g.visible) kit.popScale(g, prog(t, t0, 0.4, ease.back)); });
    walkers.forEach(w => { const L = w.w.userData.L, s = 7 + ((((w.o + w.v * t) % (L - 14)) + (L - 14)) % (L - 14)); const p = w.w.localToWorld(V(s, 0.5, w.v > 0 ? -0.4 : 0.4)); w.p.position.copy(p); w.p.rotation.y = w.w.rotation.y; w.p.visible = w.w.visible && w.w.scale.x > 0.98 && t < T0(17); });
    // S15: searchlight tower towed between two barges, lowered, bridged
    const tB0 = T0(15) - 0.1, tB1 = T0(15) + D(15) * 0.5, tB2 = T0(15) + D(15) * 0.72;
    const kb = prog(t, tB0, tB1 - tB0, ease.out), low = prog(t, tB1, tB2 - tB1, ease.inOut), sep = prog(t, tB2 - 0.1, 0.9, ease.out);
    const lp = posL.clone().addScaledVector(outL, 80 * (1 - kb));
    light.visible = t >= tB0; light.position.set(lp.x, 6 * (1 - low), lp.z);
    const bOn = t >= tB0 && t < T0(16);
    barges.forEach((b, i) => { b.visible = bOn; const s = i ? 1 : -1; const p = lp.clone().addScaledVector(perpL, s * (8.8 + 10 * sep)).addScaledVector(outL, -6 * sep); b.position.set(p.x, 0, p.z); b.rotation.y = Math.atan2(-outL.z, outL.x); bob(b, p.x, p.z, t, 0.4, 0.4); });
    tugL.visible = bOn; { const p = lp.clone().addScaledVector(outL, -34).addScaledVector(perpL, 2); if (t > tB1) p.addScaledVector(outL, -30 * prog(t, tB1, 2, ease.in)); tugL.position.set(p.x, 0, p.z); tugL.rotation.y = Math.atan2(outL.z, -outL.x); bob(tugL, p.x, p.z, t, 0.5, 0.3); const st = tugL.localToWorld(V(-6, 1.3, 0)); setRod(towL, [lp.x + outL.x * -6, 1.5, lp.z + outL.z * -6], [st.x, st.y, st.z]); towL.visible = bOn && t < tB1 + 0.3; }
    { const k = prog(t, tB2 + 0.2, 0.9, ease.out); walkL.visible = k > 0.01; walkL.scale.x = Math.max(0.01, k); }

    // rust creeps in from S18
    const rk = prog(t, T0(18) - 0.2, 2.0);
    rustPairs.forEach(([m, a, b]) => m.color.setHex(a).lerp(new THREE.Color(b), rk));
    // S19 volunteers patch the bracing; pirate radio mast
    const vOn = t >= T0(19) - 0.05 && t < T0(20);
    vBoat.visible = vOn; { const p = V(posG[0].x + 9, 0, posG[0].z - 8); vBoat.position.set(p.x, 0, p.z); vBoat.rotation.y = 0; bob(vBoat, p.x, p.z, t, 0.4, 0.3); vBoat.userData.crew.forEach((c, n) => (c.rotation.z = Math.sin(t * 9 + n * 2) * 0.35)); }
    const kn = vOn ? prog(t, T0(19) + 0.5, 1.6, ease.out) : (t >= T0(20) ? 1 : 0);
    kit.growRod(newBrace, kn); kit.growRod(newBrace2, clamp(kn * 1.4 - 0.4));
    oldBraces.forEach(b => (b.visible = t < T0(18)));
    const km = prog(t, T0(19) + D(19) * 0.55, 1.0, ease.out); mast.visible = km > 0.01; mast.scale.y = Math.max(0.01, km);
    mastLamp.material.emissiveIntensity = 0.3 + 1.5 * (Math.sin(t * 8) > 0 ? 1 : 0);

    // Gus: S17 walkway loop, S21 lands on control tower roof
    gus.visible = false;
    if (t >= T0(17) && t < T0(18)) {
      gus.visible = true; const s = gusS(t), { p, h } = gusAt(s);
      const walking = t > tG0 && t < tG1;
      gus.position.set(p.x, ROOF + (walking ? Math.abs(Math.sin(t * 22)) * 0.25 : 0), p.z); gus.rotation.set(0, -h + (t >= tG1 ? Math.sin(t * 6) * 0.4 : 0), walking ? Math.sin(t * 22) * 0.12 : 0); gus.userData.flap(t, false);
      trail.forEach(d => (d.m.visible = d.s <= s));
    } else trail.forEach(d => (d.m.visible = false));
    if (t >= T0(21) - 0.2) {
      gus.visible = true; const k = prog(t, T0(21) - 0.2, 1.3, ease.out);
      gus.position.set(gusLand.x + lerp(-30, 0, k), gusLand.y + lerp(22, 0, k), gusLand.z + lerp(-26, 0, k)); gus.rotation.set(0, 2.4 + (k > 0.98 ? Math.sin(t * 2.5) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    bHuh.position.set(gus.position.x - 1, gus.position.y + 3.4, gus.position.z); vis(bHuh, t, tG1 - 0.05, T0(18)); if (bHuh.visible) pop(bHuh, t, tG1 - 0.05);
    bNext.position.set(gusLand.x - 0.6, gusLand.y + 3.6, gusLand.z); vis(bNext, t, T0(21) + 1.05, 1e9); if (bNext.visible) pop(bNext, t, T0(21) + 1.05);
  });

  // spray bursts
  fx.userData.add({ t0: tHit, p: [N.x - 2, 0.5, N.z], dir: [0.6, 1, 0], n: 140, speed: 10, spread: 1.1, life: 1.8, size: 1.3 });
  fx.userData.add({ t0: tHit + 0.15, p: [N.x + 3, 0.5, N.z + 1], dir: [0.5, 1, 0.1], n: 100, speed: 8, spread: 1.0, life: 1.6, size: 1.1 });
  fx.userData.add({ t0: T0(8) + 0.05, p: [0, -2, SHORE - 2], dir: [0, 0.7, -1], n: 160, speed: 11, spread: 0.9, life: 1.6, size: 1.2, floor: -10, stagger: 0.8 });
  for (let k = 0; k < 6; k++) fx.userData.add({ t0: T0(10) + 0.3 + k * 0.45, p: [N.x + (k % 2 ? 9 : -9), 0.3, N.z + (k - 3) * 6], dir: [k % 2 ? 0.3 : -0.3, 1, 0], n: 50, speed: 6, spread: 1.0, life: 1.3, size: 0.9 });
  for (let k = 0; k < 10; k++) fx.userData.add({ t0: 0.2 + k * 0.48, p: [-118 - 12 * (0.2 + k * 0.48) - 30, 0.4, 85 + (k % 2 ? 5 : -5)], dir: [-0.6, 0.8, k % 2 ? 0.5 : -0.5], n: 26, speed: 6, spread: 0.8, life: 1.2, size: 0.8 });
  fx.userData.add({ t0: T0(15) + D(15) * 0.5, p: [posL.x, 0.4, posL.z], dir: [0, 1, 0], n: 90, speed: 7, spread: 1.3, life: 1.4, size: 1.0 });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const add = (a, b) => [a.x + b[0], (a.y || 0) + b[1], a.z + b[2]];
  // S0-S1: hook skim over the waves into the wall site
  const hP0 = [-178, 2.3, 73.5], hP1 = add(N, [-40, 5.5, -32]);
  const th1 = Math.atan2(-40, -32), th2 = -3.1;
  dir.follow(0, (t) => {
    if (t < T0(1)) {
      const k = t / T0(1), x = lerp(hP0[0], hP1[0], k), z = lerp(hP0[2], hP1[2], k);
      const sw = ease.inOut(clamp((t - 1.5) / 2.4));
      const l = V(x + 40, 3.5, 82).lerp(V(N.x, 4, N.z + 32), sw);
      return { pos: [x, lerp(hP0[1], hP1[1], k) + Math.sin(t * 2.2) * 0.4, z], look: [l.x, l.y, l.z] };
    }
    const u = clamp((t - T0(1)) / (T0(2) - T0(1))), k = ease.cruise(u), th = lerp(th1, th2, k), r = lerp(50, 24, k);
    const lk = V(N.x, 4, N.z + 32).lerp(V(N.x, 1.5, N.z), ease.out(clamp(u / 0.45)));
    return { pos: [N.x + Math.sin(th) * r, lerp(5.5, 6.5, k), N.z + Math.cos(th) * r], look: [lk.x, lk.y, lk.z] };
  });
  // S2-S3: push in as the wave arrives
  dir.add({ t0: T0(2), from: { pos: add(N, [-32, 9, -24]), look: add(N, [-4, 1.5, 0]) }, to: { pos: add(N, [-6, 3.5, -12]), look: add(N, [3, 2, 2]) }, push: 0.05, drift: 0.6 });
  // S4: fly from the sea into the yard
  dir.add({ t0: T0(4), from: { pos: [-95, 9, -163], look: [-30, 0, -205] }, to: { pos: [45, 7, -172], look: [70, -2, -215] }, push: 0, drift: 0.2 });
  // S5-S6: orbit the dock as the pontoon and towers go up
  dir.add({ t0: T0(5), orbit: { center: [DK.x, -6, DK.z], radius: 40, radius2: 36, height: 16, height2: 26, a0: 1.7, a1: 3.9, lookY: 8 }, push: 0 });
  // S7: low in the dock looking up as the deck comes down
  dir.add({ t0: T0(7), from: { pos: [-17, -7, -153], look: [0, 16, -200] }, to: { pos: [15, -4, -166], look: [0, 20, -197] }, push: 0, drift: 0.35 });
  // S8-S9: flood, float, tow out (follow the fort)
  dir.follow(T0(8), (t, u) => {
    const fs = fortState(t), p = fs.p, k = ease.cruise(u);
    const off = V(lerp(24, 42, k), lerp(14, 18, k), lerp(22, -8, k));
    const whip = 1.1 * (1 - ease.out(clamp((t - T0(8)) / 1.3))); off.applyAxisAngle(V(0, 1, 0), whip);
    return { pos: [p.x + off.x, p.y + 3.5 + off.y, p.z + off.z], look: (() => { const L = V(p.x - 2, p.y + 12, p.z + 10).lerp(V(0, -4, SHORE - 14), 1 - ease.inOut(clamp((t - T0(9) + 0.1) / 0.9))); return [L.x, L.y, L.z]; })() };
  });
  // S10: close orbit as it tips and settles
  dir.add({ t0: T0(10), orbit: { center: [N.x, 2, N.z], radius: 66, radius2: 52, height: 9, height2: 13, a0: 2.62, a1: 3.12, lookY: 7 }, push: 0 });
  // S11: wide sweep over four forts
  dir.add({ t0: T0(11), orbit: { center: [-80, 0, 170], radius: 190, radius2: 150, height: 70, height2: 45, a0: Math.PI + 0.9, a1: Math.PI - 0.3, lookY: 0 }, push: 0 });
  // S12: army site, lone tower + ghosts
  dir.add({ t0: T0(12), from: { pos: add(A, [-62, 12, -40]), look: add(A, [0, 14, 0]) }, to: { pos: add(A, [-26, 18, -30]), look: add(A, [4, 15, 4]) }, push: 0.05, drift: 0.5 });
  // S13: low pass right between the control tower's legs
  const dl = V(Math.cos(rad(18)), 0, Math.sin(rad(18)));
  dir.follow(T0(13), (t, u) => {
    const s = lerp(-32, 14, u);
    return { pos: [A.x + dl.x * s + 1.2, lerp(3, 5, u) + Math.sin(t * 2) * 0.2, A.z + dl.z * s - 1.2], look: [A.x + dl.x * (s + 30), 13, A.z + dl.z * (s + 30)] };
  });
  // S14: rising orbit as six towers come up and walkways reach out
  dir.add({ t0: T0(14), orbit: { center: [A.x, 0, A.z], radius: 78, radius2: 98, height: 22, height2: 52, a0: Math.PI + 0.5, a1: Math.PI - 0.35, lookY: 12 }, push: 0 });
  // S15: follow the searchlight tower in between its barges
  dir.follow(T0(15), (t, u) => {
    const k = ease.cruise(u), lp = posL.clone().addScaledVector(outL, 80 * (1 - prog(t, T0(15) - 0.1, D(15) * 0.5 + 0.1, ease.out)));
    const side = perpL.clone().multiplyScalar(-1);
    const c = lp.clone().lerp(posG[2], 0.35 * k);
    return { pos: [c.x + side.x * lerp(64, 56, k) + outL.x * 16, lerp(20, 30, k), c.z + side.z * lerp(64, 56, k) + outL.z * 16], look: [c.x, lerp(10, 14, k), c.z] };
  });
  // S16: big pull back toward the far-off coast
  dir.follow(T0(16), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [lerp(A.x - 20, A.x + 70, k), lerp(30, 190, k), lerp(A.z + 48, A.z + 260, k)], look: [lerp(A.x, A.x - 10, k), 0, lerp(A.z, A.z - 120, k)] };
  });
  // S17: Gus follow
  dir.follow(T0(17), (t, u) => {
    const { p } = gusAt(gusS(t - 0.25)), q = gusAt(gusS(t)).p, k = ease.cruise(u);
    return { pos: [p.x - lerp(12, 8, k), ROOF + lerp(13, 11, k), p.z - lerp(15, 12, k)], look: [q.x, ROOF + 1, q.z] };
  });
  // S18: orbit the weathered cluster
  dir.add({ t0: T0(18), orbit: { center: [A.x, 0, A.z], radius: 100, radius2: 70, height: 42, height2: 22, a0: Math.PI + 1.2, a1: Math.PI - 0.4, lookY: 12 }, push: 0 });
  // S19: crawl up the legs of G0 past the volunteers to the radio mast
  const g0 = posG[0];
  dir.follow(T0(19), (t, u) => {
    const k = ease.cruise(u);
    return { pos: [g0.x + lerp(-15, 9, k), lerp(2.2, 27, ease.inOut(u)), g0.z - lerp(17, 22, k)], look: [g0.x + lerp(-1, 2, k), lerp(4, 27, ease.inOut(u)), g0.z - 3] };
  });
  // S20-S21: golden reveal sweeping in to Gus on the control tower roof
  dir.follow(T0(20), (t, u) => {
    const k = ease.inOut(u);
    const from = V(A.x + 120, 40, A.z + 70), to = V(gusLand.x + 13, ROOF + 6.5, gusLand.z - 13);
    const p = from.clone().lerp(to, k); p.y += Math.sin(k * Math.PI) * 18;
    const l = V(lerp(A.x - 120, gusLand.x, k), lerp(10, ROOF + 1.6, k), lerp(A.z - 60, gusLand.z, k));
    return { pos: [p.x, p.y, p.z], look: [l.x, l.y, l.z] };
  });

  // per-frame camera-dependent work: sea patch, sun, HUD labels, band guard
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const hl = Math.hypot(fwd.x, fwd.z) || 1, fxx = fwd.x / hl, fzz = fwd.z / hl;
    const ahead = clamp(cam.position.y * 1.1 + 110, 110, 200);
    sea.userData.update(t, cam.position.x + fxx * ahead, cam.position.z + fzz * ahead, 0, seaA(t), ridge);
    const lx = cam.position.x + fxx * 80, lz = cam.position.z + fzz * 80, g = prog(t, T0(20) - 0.3, 1.6);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.4, ease.back));
    });
    [bHuh, bNext].forEach(b => { if (b.visible) { b.updateMatrixWorld(); bandGuard(cam, b, -0.24, 0.24); } });
  });

  // ---------------- framing checks (logged) ----------------
  scene.updateMatrixWorld(true);
  const occ = []; armyAll.forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  { // Gus shot: camera must see Gus along his loop (towers at final pose)
    const save = armyAll.map(o => [o.visible, o.position.y]); armyAll.forEach(o => { o.visible = true; o.position.y = 0; }); scene.updateMatrixWorld(true);
    let bad = 0; for (let s = 0; s <= gusLen.at(-1); s += 3) { const p = gusAt(s).p, q = gusAt(Math.max(0, s - 4)).p; if (!kit.isClear(occ, [q.x - 10, ROOF + 12, q.z - 13], [p.x, ROOF + 1, p.z], 0.6)) bad++; }
    if (!kit.isClear(occ, [gusLand.x + 13, ROOF + 6.5, gusLand.z - 13], [gusLand.x, ROOF + 1, gusLand.z], 0.6)) bad += 100;
    armyAll.forEach((o, i) => { o.visible = save[i][0]; o.position.y = save[i][1]; });
    console.error(`maunsell: gus-shot blocked samples ${bad}`);
  }

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), tHit, T0(5), w50, w18, w4500, T0(8), w30, w1942, T0(12), w7, w15, w80, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: tHit, type: 'thud' }, { t: T0(7) + 1.85, type: 'thud' }, { t: T0(8) + 0.1, type: 'thud' }, { t: T0(15) + D(15) * 0.72, type: 'thud' });
  sfx.push({ t: T0(10) + D(10) * 0.9, type: 'ding' }, { t: tG1, type: 'pop' }, { t: T0(21) + 1.05, type: 'pop' }, { t: T0(19) + 2.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Bloukrans Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X (deck top y = DY = 0), gorge along Z, river 216 m below.
import { DY, FLOOR, XS, YC, YS, XE, RIM, height, roadY, xc, terrain, forest, TREE_TOP, mountains, truck, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 700; scene.fog.far = 3200;
  camera.far = 6000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 10, far: 1200 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const UP = new THREE.Vector3(0, 1, 0);
  const setRod = (m, A, B) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.y = Math.max(1e-3, L); m.userData.len = L; };

  // word times
  const w216 = at(/^216|two/i) ?? 2.6, w272 = at(/^272/i, T0(11)) ?? T0(11) + 3.4, w451 = at(/^451/i, T0(17)) ?? T0(17) + 5;
  const wBelow = at(/^below/i, T0(6) + 2.2) ?? T0(6) + 3.2, wLock = at(/^lock/i, T0(13)) ?? T0(13) + 3.6, wRefund = at(/refund/i, T0(16)) ?? T0(16) + 3.4;
  const wBungee = at(/bungee/i, T0(18)) ?? T0(18) + 2.6;

  // ---------------- world: plateau, gorge, river, forest, mountains, road ----------------
  const ground = terrain(scene);
  mountains(scene, 4);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(14, 4000, 1, 240), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; riv.position.set(0, FLOOR + 0.4, 0); scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + xc(-p.getY(i))); }
  const flecks = [];
  for (let n = 0; n < 120; n++) { const m = kit.box(scene, [1.6, 0.15, 0.8], 0xeaf6fb, [0, FLOOR + 0.5, 0]); m.castShadow = false; flecks.push({ m, z0: (n * 37) % 600 - 300, dx: ((n * 13) % 9 - 4) * 1.2 }); }
  on(t => flecks.forEach(f => { const z = -300 + (((f.z0 + 300) + t * 9) % 600); f.m.position.set(xc(z) + f.dx, FLOOR + 0.5, z); }));

  // road on both rims
  const roadMat = kit.mat(0x5b6066), lineMat = kit.mat(0xf2f0e6);
  for (const s of [-1, 1]) for (let a = XE - 1; a < 1400; a += 6) {
    const x0 = s * a, x1 = s * (a + 6), y0 = roadY(x0), y1 = roadY(x1);
    const m = kit.box(scene, [6.2, 1.2, 15], 0, [(x0 + x1) / 2, (y0 + y1) / 2 - 1.2, 0], { material: roadMat }); m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    if ((a / 6) % 2 < 1) kit.box(scene, [3, 0.05, 0.3], 0, [(x0 + x1) / 2, (y0 + y1) / 2, 0], { material: lineMat });
  }
  // forest
  const trees = [], rt = rng(7), TG = new Map();
  const clearZone = (x, z) => (Math.abs(z) < 17 && Math.abs(x) > RIM - 30) || (Math.abs(z) < 13 && Math.abs(x) > 118 && Math.abs(x) < 275) || (Math.abs(x) > 236 && Math.abs(x) < 262 && Math.abs(z) < 30);
  const addTree = (jx, jz, s) => {
    if (clearZone(jx, jz)) return;
    const y = height(jx, jz), gx = (height(jx + 2, jz) - height(jx - 2, jz)) / 4, gz = (height(jx, jz + 2) - height(jx, jz - 2)) / 4;
    if (Math.hypot(gx, gz) > 1.45 || y < FLOOR + 3) return;
    trees.push([jx, y, jz, s]);
    const k = Math.floor(jx / 12) + ',' + Math.floor(jz / 12); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(trees[trees.length - 1]);
  };
  for (let x = -480; x < 480; x += 8.5) for (let z = -640; z < 640; z += 8.5) {
    const jx = x + rt() * 7, jz = z + rt() * 7, s = 3.4 + rt() * 2.0;
    if (rt() > 0.8) continue;
    addTree(jx, jz, s);
  }
  for (let x = -1300; x < 1300; x += 20) for (let z = -1300; z < 1300; z += 20) {
    if (Math.abs(x) < 480 && Math.abs(z) < 640) continue;
    const jx = x + rt() * 16, jz = z + rt() * 16, s = 3.6 + rt() * 2.2;
    if (rt() > 0.55) continue;
    addTree(jx, jz, s);
  }
  forest(scene, trees);

  // ---------------- arch geometry ----------------
  const yI = x => YS + (YC - YS) * (1 - (x / XS) ** 2);
  const thk = x => 4 + 3 * Math.abs(x) / XS;
  const aw = x => 9 + 4 * Math.abs(x) / XS;
  const archTop = x => yI(x) + thk(x);
  const NSEG = 16, XG = 4, L = (XS - XG) / NSEG;
  const segGeo = new THREE.BoxGeometry(1, 1, 1);
  function placeSeg(m, xa, xb, off = [0, 0]) {
    const A = new THREE.Vector2(xa, yI(xa)), B = new THREE.Vector2(xb, yI(xb)), xm = (xa + xb) / 2, th = thk(xm);
    const len = A.distanceTo(B), ang = Math.atan2(B.y - A.y, B.x - A.x); let nx = -Math.sin(ang), ny = Math.cos(ang); if (ny < 0) { nx = -nx; ny = -ny; }
    m.scale.set(len + 0.12, th, aw(xm)); m.position.set((A.x + B.x) / 2 + nx * th / 2 - off[0], (A.y + B.y) / 2 + ny * th / 2 - off[1], 0); m.rotation.z = ang;
    return m;
  }
  const concMat = kit.mat(P.concrete, { unique: true });
  const segs = [];
  for (const s of [-1, 1]) for (let i = 0; i < NSEG; i++) {
    const xa = s * (XS - i * L), xb = s * (XS - (i + 1) * L);
    const m = placeSeg(new THREE.Mesh(segGeo, concMat), xa, xb); m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false;
    segs.push({ m, i, s, xa, xb, tip: xb });
  }
  const wetMat = kit.mat(0x7d7a74, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 });
  const closer = placeSeg(new THREE.Mesh(segGeo, wetMat), -XG - 0.3, XG + 0.3); closer.castShadow = true; scene.add(closer); closer.visible = false;
  closer.userData.base = closer.scale.clone();
  const allArch = segs.map(s => s.m).concat([closer]);

  // ghost arch (S4, S6)
  const ghostMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.62 });
  const ghost = segs.map(sg => { const m = sg.m.clone(); m.material = ghostMat; m.castShadow = false; m.visible = false; scene.add(m); return { m, sg }; });
  const ghostC = closer.clone(); ghostC.material = ghostMat; ghostC.visible = false; scene.add(ghostC);
  // failing half (S5): pivots on the west springing
  const failG = new THREE.Group(); failG.position.set(-XS, YS, 0); scene.add(failG); failG.visible = false;
  const failSegs = segs.filter(s => s.s < 0 && s.i < 11).map(sg => { const m = placeSeg(new THREE.Mesh(segGeo, concMat), sg.xa, sg.xb, [-XS, YS]); m.castShadow = true; failG.add(m); return { m, i: sg.i, p0: m.position.clone(), r0: m.rotation.z }; });
  // thrust arrows (S4) and travelling compression chevrons (S15)
  const arrowMat = kit.mat(P.cable, { emissive: P.cable, emissiveIntensity: 0.45 });
  const arrows = [-1, 1].map(s => {
    const g = new THREE.Group(); scene.add(g);
    const dir = new THREE.Vector3(s, -(YC - YS) * 2 / XS, 0).normalize();
    const tip = new THREE.Vector3(s * (XS + 4), YS - 3, 10);
    kit.rod(g, tip.clone().addScaledVector(dir, -34).toArray(), tip.clone().addScaledVector(dir, -6).toArray(), 2.0, 0, { material: arrowMat });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(5, 10, 10), arrowMat); cone.position.copy(tip.clone().addScaledVector(dir, -3)); cone.quaternion.setFromUnitVectors(UP, dir); g.add(cone);
    g.visible = false; return g;
  });
  const chevrons = [];
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 8), arrowMat); scene.add(c); c.visible = false; chevrons.push({ c, s, k }); }

  // ---------------- naive piers (S1-S3) ----------------
  const pierMat = kit.mat(0xcfc8bc);
  const piers = [-180, -135, -90, -45, 0, 45, 90, 135, 180].map((x, n) => {
    const yb = Math.min(height(x, -4), height(x, 4), height(x, 0)) - 2, h = (DY - 3) - yb;
    const g = new THREE.Group(); g.position.set(x, yb, 0); scene.add(g);
    const m = kit.box(g, [9, 1, 9], 0, [0, 0, 0], { material: pierMat }); m.scale.y = h; m.position.y = h / 2;
    const cap = kit.box(g, [12, 3, 14], 0, [0, h - 3, 0], { material: pierMat });
    g.visible = false; return { g, m, cap, h, x, n };
  });
  const boulders = [];
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 + (n % 3) * 0.9, 0), kit.mat(0x857c70)); m.castShadow = true; scene.add(m); m.visible = false; boulders.push({ m, x0: -100 + (n % 3) * 4, z: -14 + n * 3.4, d: n * 0.22 }); }
  const lblSteep = kit.label(scene, 'TOO STEEP', [0, 0, 0], 16, { color: '#ffd84a' }); lblSteep.visible = false;

  // ---------------- scaffold towers (S6) ----------------
  const scafMat = kit.mat(0xb8bec4, { metalness: 0.3, roughness: 0.6 });
  const scaf = [-55, 0, 55].map((x, n) => {
    const yb = height(x, 0) - 1, top = yI(x) - 1, H = top - yb, g = new THREE.Group(); g.position.set(x, yb, 0); scene.add(g);
    const lv = [], step = 9, Wd = 7;
    for (let y = 0; y < H - 0.1; y += step) {
      const y1 = Math.min(H, y + step), parts = [];
      for (const [a, b] of [[-Wd, -Wd], [Wd, -Wd], [Wd, Wd], [-Wd, Wd]]) parts.push(kit.rod(g, [a, y, b], [a, y1, b], 0.45, 0, { material: scafMat }));
      for (const [a0, b0, a1, b1] of [[-Wd, -Wd, Wd, -Wd], [Wd, -Wd, Wd, Wd], [Wd, Wd, -Wd, Wd], [-Wd, Wd, -Wd, -Wd]]) { parts.push(kit.rod(g, [a0, y1, b0], [a1, y1, b1], 0.35, 0, { material: scafMat })); parts.push(kit.rod(g, [a0, y, b0], [a1, y1, b1], 0.3, 0, { material: scafMat })); }
      lv.push({ y, parts });
    }
    g.visible = false; return { g, lv, H, n, x };
  });

  // ---------------- construction kit: masts, backstays, stays, travellers ----------------
  const XM = 150, MT = 42, steel = kit.mat(0x9aa3ab, { metalness: 0.4, roughness: 0.5 });
  const masts = [-1, 1].map(s => {
    const yb = Math.min(height(s * XM, -6), height(s * XM, 6)) - 1, H = MT - yb, g = new THREE.Group(); g.position.set(s * XM, yb, 0); scene.add(g);
    for (const z of [-6, 6]) kit.box(g, [3, H, 3], 0, [0, 0, z], { material: steel });
    for (let y = 16; y < H; y += 18) kit.box(g, [2, 1.2, 12], 0, [0, y, 0], { material: steel });
    kit.box(g, [5, 3, 15], P.crane, [0, H - 2, 0]);
    g.visible = false; return { g, s, H };
  });
  const anchors = [-1, 1].map(s => { const yb = roadY(s * 262); const g = new THREE.Group(); scene.add(g); for (const z of [-20, 20]) kit.box(g, [10, 4, 7], 0x8b8f93, [s * 262, yb - 1.5, z]); g.visible = false; return g; });
  const backstays = [];
  for (const s of [-1, 1]) for (const z of [-6, 6]) backstays.push({ m: kit.rod(scene, [s * XM, MT, z], [s * 262, roadY(s * 262) + 1, z * 3.3], 0.55, 0x3d444b), s });
  const stayMat = kit.mat(P.cable, { emissive: P.cable, emissiveIntensity: 0.25 });
  const stays = [];
  for (const s of [-1, 1]) for (let k = 0; k < NSEG / 2; k++) for (const z of [-4.5, 4.5]) {
    const ix = 2 * k + 1, x = s * (XS - (ix + 1) * L), A = [s * XM, MT - 1 - k * 0.9, z * 1.25], B = [x, archTop(x) + 0.3, z];
    stays.push({ m: kit.rod(scene, A, B, 0.5, 0, { material: stayMat }), s, k, z, ix, A, B });
  }
  const travMat = kit.mat(0xff8a2b);
  const travellers = [-1, 1].map(s => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1, 14], 0, [0, 0, 0], { material: travMat, center: true });
    for (const z of [-6.5, 6.5]) kit.box(g, [9, 5, 0.8], 0, [0, 2.5, z], { material: travMat, center: true });
    kit.box(g, [1, 9, 14], 0x5b6066, [s * 4.5, 0, 0], { center: true });
    const crew = []; for (let k = 0; k < 4; k++) crew.push(kit.person(g, [-3 + k * 2, 0.5, -3 + (k % 2) * 6], 1.1));
    g.visible = false; return { g, s, crew }; });
  // rim cranes, site trucks
  const cranes = [-1, 1].map(s => kit.crane(scene, [s * 250, -30], 55, 42));
  cranes.forEach((c, n) => { c.group.position.y = height(c.group.position.x, -30) - 0.5; c.group.visible = false; });
  const siteTrucks = [];
  for (let n = 0; n < 4; n++) { const g = truck(kit, scene, [0xf2c14e, 0xe86a5c, 0x4f8fd6, 0x6cc3a0][n]); g.visible = false; siteTrucks.push({ g, s: n < 2 ? -1 : 1, x0: n * 40 }); }

  // hook: queue of cars waiting at the end of the road
  const queue = [];
  for (let n = 0; n < 7; n++) { const x = -240 - n * 8.5; const c = n === 3 ? truck(kit, scene, 0x4f8fd6) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0); c.position.set(x, roadY(x), -3.6); queue.push(c); }
  const barrier = new THREE.Group(); scene.add(barrier);
  for (let k = 0; k < 6; k++) kit.box(barrier, [0.8, 1.3, 2.4], k % 2 ? 0xffffff : 0xe8402f, [-232, roadY(-232) - 0.1, -6 + k * 2.4]);
  const dim216 = kit.rod(scene, [0, FLOOR + 0.5, 0], [0, DY, 0], 0.9, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 }); dim216.visible = false;
  const lbl216 = kit.label(scene, '216 m', [14, -70, 0], 26); lbl216.visible = false;
  const dim272 = kit.rod(scene, [-XS, YS - 14, 12], [XS, YS - 14, 12], 0.9, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 }); dim272.visible = false;
  const ends272 = [-1, 1].map(s => { const m = kit.box(scene, [1.6, 14, 1.6], 0xffd84a, [s * XS, YS - 21, 12], { emissive: 0xffb400, emissiveIntensity: 0.6 }); m.visible = false; return m; });
  const lbl272 = kit.label(scene, '272 m', [0, YS - 34, 12], 22); lbl272.visible = false;
  const lblComp = kit.label(scene, 'PURE SQUEEZE', [0, 0, 0], 12, { color: '#ffd84a' }); lblComp.visible = false;

  // ---------------- superstructure (S17+) ----------------
  const deckMat = kit.mat(0xe6e1d8);
  const colX = [0, -17, 17, -34, 34, -51, 51, -68, 68, -85, 85, -102, 102, -119, 119];
  const cols = colX.map(x => { const y0 = archTop(x) - 0.5, h = (DY - 3) - y0; const m = kit.box(scene, [3.2, 1, 11], 0, [x, y0, 0], { material: deckMat }); m.scale.y = Math.max(0.01, h); m.position.y = y0 + m.scale.y / 2; return { m, h, y0, d: Math.abs(x) / 120 }; });
  for (const s of [-1, 1]) for (const a of [144, 168, 192, 214]) { const x = s * a, y0 = Math.min(height(x, -5), height(x, 5)) - 1, h = (DY - 3) - y0; const m = kit.box(scene, [4, 1, 11], 0, [x, y0, 0], { material: deckMat }); m.scale.y = h; m.position.y = y0 + h / 2; cols.push({ m, h, y0, d: 1 + (a - 140) / 100 }); }
  cols.forEach(c => (c.m.visible = false));
  const deckGeo = new THREE.BoxGeometry(1, 1, 1); deckGeo.translate(0.5, 0, 0);
  const deckParts = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * XE, 0, 0); g.scale.x = -s; scene.add(g);
    const slab = new THREE.Mesh(deckGeo, deckMat); slab.scale.set(XE, 3, 16); slab.position.y = DY - 1.5; slab.castShadow = slab.receiveShadow = true; g.add(slab);
    const road = new THREE.Mesh(deckGeo, roadMat); road.scale.set(XE, 0.1, 13); road.position.y = DY + 0.02; g.add(road);
    for (const z of [-7.8, 7.8]) { const p = new THREE.Mesh(deckGeo, deckMat); p.scale.set(XE, 1.1, 0.4); p.position.set(0, DY + 0.55, z); p.castShadow = true; g.add(p); }
    g.visible = false; deckParts.push(g);
  }
  const lbl451 = kit.label(scene, '451 m', [0, 30, 0], 20); lbl451.visible = false;
  // traffic
  const traffic = [];
  for (let n = 0; n < 22; n++) { const g = n % 3 === 1 ? truck(kit, scene, P.cars[(n * 3) % 7]) : kit.car(scene, [0, 0, 0], P.cars[(n * 2) % P.cars.length], 0); g.visible = false; traffic.push({ g, x0: n * 37 + (n % 2) * 11, v: n % 2 ? -22 : 22 }); }
  // bungee jumper + onlookers
  const JX = 24;
  const jumper = kit.person(scene, [JX, 0, 9.5], 2.4); jumper.visible = false; jumper.children[0].material = kit.mat(0xff6b3d); jumper.children[1].material = kit.mat(0xffd84a);
  const cord = kit.rod(scene, [JX, DY - 0.5, 8.4], [JX, -20, 9.5], 0.25, 0x2a2f36); cord.visible = false;
  const onlook = [16, 19, 29, 32].map((x, n) => { const p = kit.person(scene, [x, DY, 6.8], 1.3); p.visible = false; return p; });

  // Gus
  const gus = kit.pigeon(scene, 2.6); gus.visible = false;
  const bubRefund = kit.bubble(scene, 'Refund?!', [0, 0, 0], 1.9); bubRefund.visible = false;
  const gusF = kit.pigeon(scene, 1.1); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  // titles
  const title = kit.label(scene, 'BLOUKRANS BRIDGE', [0, 80, 0], 30); title.visible = false;
  const sub = kit.label(scene, 'Tsitsikamma · South Africa', [0, 20, 0], 19); sub.visible = false;

  // Gus's cable: the long west stay on the camera side
  const gStay = stays.find(st => st.s < 0 && st.k === NSEG / 2 - 1 && st.z > 0);
  const gF = 0.3, gA = new THREE.Vector3(...gStay.A), gB = new THREE.Vector3(...gStay.B), gP = gA.clone().lerp(gB, gF);

  // ---------------- timeline ----------------
  const nbAt = t => {
    const k = [[T0(8) + 0.4, 0], [T1(8), 6], [T1(9), 10], [T1(10), 13.5], [T0(11) + 3.3, 16]];
    if (t < k[0][0]) return 0;
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
    return 16;
  };
  const focusSun = (x, z) => { sun.target.position.set(x, -60, z); sun.position.set(x + 160, sun.position.y, z + 180); };
  const wetC = new THREE.Color(0x7d7a74), dryC = new THREE.Color(P.concrete);
  on(t => {
    const fx = t < T0(1) ? -200 : (t >= T0(16) && t < T0(17)) ? -100 : (t >= T0(20)) ? -30 : 0;
    focusSun(fx, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0 hook: waiting queue + 216 m
    queue.forEach((c, n) => { c.visible = t < T0(1); c.position.y = roadY(c.position.x) + Math.abs(Math.sin(t * 9 + n)) * 0.06; });
    barrier.visible = t < T0(17);
    dim216.visible = t > 1.9 && t < T0(1); if (dim216.visible) kit.growRod(dim216, prog(t, 1.9, 0.9, ease.out));
    vis(lbl216, t, w216 - 0.1, T0(1)); if (lbl216.visible) pop(lbl216, t, w216 - 0.1);

    // S1-S3 piers grow from the floor, wobble, sink in S4
    piers.forEach(p => {
      const ta = T0(1) + 0.2 + p.n * 0.22, k = prog(t, ta, 1.1, ease.out);
      p.g.visible = t >= ta && t < T0(4) + 0.9;
      if (!p.g.visible) return;
      const hh = Math.max(0.01, p.h * k); p.m.scale.y = hh; p.m.position.y = hh / 2; p.cap.position.y = hh - 3; p.cap.visible = k > 0.95;
      const wob = t >= T0(3) ? Math.sin(t * 5 + p.n) * 0.035 * prog(t, T0(3) + 0.5, 1.2) : 0;
      p.g.rotation.z = wob; p.g.rotation.x = wob * 0.6;
      p.g.position.y = p.g.userData.y0 ?? (p.g.userData.y0 = p.g.position.y);
      if (t >= T0(4)) p.g.position.y = p.g.userData.y0 - 220 * prog(t, T0(4), 0.9, ease.in);
    });
    boulders.forEach(b => { const tt = t - (T0(3) + 0.8 + b.d); b.m.visible = t >= T0(3) && t < T0(4) && tt > 0; if (!b.m.visible) return; const x = b.x0 + tt * 14 + tt * tt * 6; b.m.position.set(x, height(x, b.z) + 2.6 + Math.abs(Math.sin(tt * 6)) * 2.5, b.z); b.m.rotation.set(tt * 4, tt * 3, 0); });
    lblSteep.position.set(-62, -70, 20); vis(lblSteep, t, T0(3) + 1.6, T0(4)); if (lblSteep.visible) pop(lblSteep, t, T0(3) + 1.6);

    // S4 ghost arch, S6 again
    const gOn = (t >= T0(4) && t < T0(5)) || (t >= T0(6) && t < T0(8));
    const gk = t < T0(5) ? prog(t, T0(4) + 0.6, 1.8, ease.out) : 1;
    ghost.forEach(g => (g.m.visible = gOn && g.sg.i / NSEG < gk));
    ghostC.visible = gOn && gk > 0.99;
    ghostMat.opacity = t >= T0(7) ? 0.62 * (1 - prog(t, T0(7), 0.6)) : 0.62;
    arrows.forEach(a => { vis(a, t, T0(4) + 2.4, T0(5)); if (a.visible) pop(a, t, T0(4) + 2.4); });

    // S5 failing half: grows, sags, falls apart
    failG.visible = t >= T0(5) && t < T0(6);
    if (failG.visible) {
      const nb = prog(t, T0(5) + 0.05, 0.9, ease.linear) * 11, sag = prog(t, T0(5) + 1.0, 0.9, ease.in);
      failG.rotation.z = -0.75 * sag;
      failSegs.forEach(f => {
        f.m.visible = nb > f.i; const tt = t - (T0(5) + 1.55 + (10 - f.i) * 0.05);
        f.m.position.copy(f.p0); f.m.rotation.z = f.r0;
        if (tt > 0) { f.m.position.y -= 40 * tt * tt; f.m.position.x += tt * 4; f.m.rotation.z += tt * (f.i % 2 ? 1.5 : -1.2); }
      });
    }

    // S6 scaffold towers rise from the river, then buckle and topple
    scaf.forEach(sc => {
      sc.g.visible = t >= T0(6) && t < T0(7);
      if (!sc.g.visible) return;
      const k = prog(t, T0(6) + 0.2 + sc.n * 0.25, 1.9, ease.out);
      sc.lv.forEach(l => l.parts.forEach(m => (m.visible = l.y < sc.H * k)));
      const tt = Math.max(0, t - (wBelow + 0.15 + sc.n * 0.2));
      sc.g.rotation.z = (sc.n === 1 ? 1 : (sc.n === 0 ? -1 : 1)) * Math.min(1.5, 0.25 * tt * tt * 3 + (tt > 0 ? Math.sin(t * 20) * 0.01 : 0));
      sc.g.rotation.x = Math.min(0.8, 0.12 * tt * tt * 3) * (sc.n === 1 ? -1 : 0.5);
    });

    // S7-S13 cantilever construction
    const building = t >= T0(7);
    masts.forEach(m => { m.g.visible = building && t < T0(15) + 3.2; if (!m.g.visible) return; const up = prog(t, T0(7) + 0.05, 0.7, ease.back), dn = prog(t, T0(15) + 2.2, 1.0, ease.in); m.g.scale.y = Math.max(0.01, up * (1 - dn)); });
    anchors.forEach(a => (a.visible = building && t < T0(17)));
    backstays.forEach(b => { b.m.visible = building && t < T0(15) + 2.2; if (b.m.visible) kit.growRod(b.m, prog(t, T0(7) + 0.5, 0.5) * (1 - prog(t, T0(15) + 1.6, 0.6))); });
    cranes.forEach((c, n) => { c.group.visible = building && t < T0(17) + 1; c.top.rotation.y = Math.sin(t * 0.5 + n * 2) * 1.2; });
    siteTrucks.forEach((tr, n) => { tr.g.visible = building && t < T0(17); if (!tr.g.visible) return; const x = tr.s * (330 + ((tr.x0 + t * 14) % 120)) ; const xx = tr.s < 0 ? -230 - ((tr.x0 + t * 14) % 150) : 230 + ((tr.x0 + t * 14) % 150); tr.g.position.set(xx, roadY(xx), tr.s < 0 ? 3.6 : -3.6); tr.g.rotation.y = tr.s < 0 ? Math.PI : 0; });
    const nb = nbAt(t);
    segs.forEach(sg => {
      sg.m.visible = building && nb > sg.i;
      if (sg.m.visible) { const k = ease.out(clamp((nb - sg.i) / 0.7)); sg.m.scale.y = thk((sg.xa + sg.xb) / 2) * (0.3 + 0.7 * k); }
    });
    travellers.forEach(tv => {
      tv.g.visible = t >= T0(8) && t < T0(13) + 0.8;
      if (!tv.g.visible) return;
      const x = tv.s * (XS - Math.max(0.6, Math.min(nb, 15.9)) * L), y = archTop(x);
      tv.g.position.set(x - tv.s * 2.5, y + 0.5, 0); tv.g.rotation.z = Math.atan(-(YC - YS) * 2 * x / (XS * XS));
      tv.crew.forEach((p, n) => (p.position.y = 0.5 + Math.abs(Math.sin(t * 6 + n)) * 0.2));
    });
    stays.forEach(st => {
      const tOn = st.tOn ?? (st.tOn = null);
      const built = building && nb >= st.ix + 0.6;
      let k = built ? clamp((nb - st.ix - 0.6) / 0.5) : 0;
      const isG = st === gStay;
      const off = isG ? T0(16) + 1.3 : T0(15) + 0.4 + (st.k * 0.17 + (st.s > 0 ? 0.08 : 0)) % 1.5;
      if (t >= off && !isG) k *= 1 - prog(t, off, 0.5, ease.in);
      st.m.visible = k > 0.001 && t < T0(17);
      if (isG && t >= off && t < T0(17)) {   // Gus's cable unhooks and swings down from the mast
        const sw = prog(t, off, 1.6, ease.in), d0 = gB.clone().sub(gA).normalize(), ang = Math.atan2(d0.y, d0.x);
        const a = lerp(ang, -Math.PI / 2 - 0.2, sw), Lg = gStay.m.userData.len0 ?? (gStay.m.userData.len0 = gA.distanceTo(gB));
        setRod(st.m, st.A, [gA.x + Math.cos(a) * Lg, gA.y + Math.sin(a) * Lg, gA.z]); st.m.visible = true;
      } else if (st.m.visible) { if (isG && st.m.userData.len0) setRod(st.m, st.A, st.B); kit.growRod(st.m, k); }
    });
    // S12-13 closing piece
    closer.visible = t >= T0(13) + 0.5;
    if (closer.visible) {
      const k = prog(t, T0(13) + 0.5, 1.4, ease.out); closer.scale.set(closer.userData.base.x, closer.userData.base.y * Math.max(0.05, k), closer.userData.base.z);
      wetMat.color.copy(wetC).lerp(dryC, prog(t, T0(13) + 2.2, 1.8));
      wetMat.emissiveIntensity = t >= wLock - 0.1 && t < wLock + 1.2 ? 0.9 * (1 - prog(t, wLock - 0.1, 1.3)) : 0;
    }
    // S11 dimension
    const d272 = t >= T0(11) + 0.4 && t < T0(12);
    dim272.visible = d272; if (d272) kit.growRod(dim272, prog(t, T0(11) + 0.4, 1.0, ease.out));
    ends272.forEach(e => vis(e, t, T0(11) + 0.4, T0(12)));
    vis(lbl272, t, w272 - 0.1, T0(12)); if (lbl272.visible) pop(lbl272, t, w272 - 0.1);
    // S15 compression chevrons
    chevrons.forEach(cv => {
      cv.c.visible = t >= T0(15) + 1.6 && t < T0(16);
      if (!cv.c.visible) return;
      const f = ((cv.k / 6) + (t - T0(15)) * 0.35) % 1, x = cv.s * (8 + f * (XS - 16)), y = archTop(x) + 4;
      cv.c.position.set(x, y, 10); const dx = cv.s, dy = (YC - YS) * 2 * Math.abs(x) / (XS * XS) * -1; cv.c.quaternion.setFromUnitVectors(UP, new THREE.Vector3(dx, dy, 0).normalize());
      kit.popScale(cv.c, prog(t, T0(15) + 1.6 + cv.k * 0.05, 0.3, ease.back));
    });
    lblComp.position.set(-62, 2, 6); vis(lblComp, t, T0(15) + 2.0, T0(16)); if (lblComp.visible) pop(lblComp, t, T0(15) + 2.0);

    // S16 Gus on his cable
    gus.visible = t >= T0(16) && t < T0(17);
    if (gus.visible) {
      const off = T0(16) + 1.3, fly = t >= off;
      gus.position.set(gP.x, gP.y + 0.4 + (fly ? Math.sin((t - off) * 4) * 0.35 + 0.3 * prog(t, off, 0.5) : 0), gP.z);
      gus.rotation.y = -0.5 + Math.sin(t * 3) * 0.12; gus.rotation.z = fly ? 0.1 : -0.12;
      gus.userData.flap(t, fly);
      bubRefund.position.set(gP.x + 1.6, gP.y + 4.6, gP.z + 0.6);
    }
    vis(bubRefund, t, wRefund - 0.5, T0(17)); if (bubRefund.visible) pop(bubRefund, t, wRefund - 0.5);

    // S17 columns + deck
    cols.forEach(c => { const ta = T0(17) + 0.2 + c.d * 1.4; c.m.visible = t >= ta; if (!c.m.visible) return; const hh = Math.max(0.01, c.h * prog(t, ta, 0.8, ease.out)); c.m.scale.y = hh; c.m.position.y = c.y0 + hh / 2; });
    deckParts.forEach(g => { g.visible = t >= T0(17) + 2.0; if (g.visible) g.scale.x = -Math.sign(g.position.x) * Math.max(0.01, prog(t, T0(17) + 2.0, 2.6, ease.inOut)); });
    lbl451.position.set(0, 26, 0); vis(lbl451, t, w451 - 0.1, T0(18)); if (lbl451.visible) pop(lbl451, t, w451 - 0.1);

    // S18+ traffic
    traffic.forEach(c => { const on2 = t >= T0(17) + 4.8; c.g.visible = on2; if (!on2) return; const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, roadY(x), c.v > 0 ? -3.4 : 3.4); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    // bungee
    const jOn = t >= T0(18) && t < T0(19);
    jumper.visible = cord.visible = jOn; onlook.forEach(p => (p.visible = t >= T0(18)));
    if (jOn) {
      const tj = t - (wBungee - 0.5);
      let y = DY + 1.0, flip = 0;
      if (tj > 0) { y = tj < 1.6 ? DY - 70 * (tj / 1.6) ** 2 : DY - 58 - 12 * Math.cos((tj - 1.6) * 3.4) * Math.exp(-(tj - 1.6) * 0.7); flip = Math.min(Math.PI, tj * 4); }
      jumper.position.set(JX, y + (flip > 1.5 ? 3.6 : 0), 9.5 + (tj > 0 ? Math.min(3, tj * 4) : 0)); jumper.rotation.x = flip;
      if (tj > 0) setRod(cord, [JX, DY - 0.5, 8.4], [JX, y + 0.2, jumper.position.z]); else cord.visible = false;
    }

    // titles
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);

    // S20 Gus on the parapet
    gusF.visible = t >= T0(20) - 0.05;
    if (gusF.visible) { const k = prog(t, T0(20) - 0.05, 0.6, ease.out); gusF.position.set(-30 + lerp(-3, 0, k), DY + 1.1 + lerp(3, 0, k), 7.8); gusF.rotation.y = -1.15 + Math.sin(t * 2.5) * 0.15; gusF.userData.flap(t, k < 0.97); }
    bubNext.position.set(-29.0, DY + 2.05, 7.8); vis(bubNext, t, T0(20) + 0.5, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 0.5);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tipX = (t, s) => s * (XS - Math.min(nbAt(t), 16) * L);
  dir.follow(0, (t, u) => {
    const tt = t;
    if (tt < 2.3) { const k = tt / 2.3, x = lerp(-470, -246, k); return { pos: [x, roadY(x) + lerp(7, 11, k), lerp(5, 3, k)], look: [x + 70, roadY(x) + 2 - 6 * k, -1] }; }
    const k = ease.out(clamp((tt - 2.3) / (T0(1) - 2.3)));
    return { pos: [lerp(-246, -40, k), lerp(14, -8, k * k), lerp(3, 200, k)], look: [lerp(-176, 0, k), lerp(-2, -115, k), lerp(-1, 0, k)] };
  });
  dir.add({ t0: T0(1), from: { pos: [xc(200), -184, 200], look: [0, -150, 0] }, to: { pos: [xc(85), -165, 85], look: [0, -105, 0] }, push: 0, drift: 0.06 })
    .add({ t0: T0(2), from: { pos: [85, -95, 135], look: [-85, -118, 0] }, to: { pos: [20, -108, 62], look: [-90, -105, 0] }, drift: 0.35, push: 0 })
    .add({ t0: T0(4), from: { pos: [70, -50, 260], look: [0, -36, 0] }, to: { pos: [-45, -45, 215], look: [0, -34, 0] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(5), from: { pos: [15, -100, 115], look: [-80, -55, 0] }, to: { pos: [5, -110, 95], look: [-80, -75, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(6), from: { pos: [xc(150) + 2, -160, 150], look: [0, -110, 0] }, to: { pos: [xc(80), -140, 80], look: [0, -150, 0] }, push: 0, drift: 0.32 })
    .add({ t0: T0(7), from: { pos: [40, -32, 140], look: [-120, -30, 0] }, to: { pos: [-40, -58, 62], look: [-105, -42, 0] }, push: 0, drift: 0.3 });
  dir.follow(T0(9), (t, u) => { const x = tipX(t, -1), y = archTop(x); return { pos: [x + 20 - 6 * u, y + 11 - 3 * u, 30 - 6 * u], look: [x - 4, y - 1, 0] }; });
  dir.follow(T0(10), (t, u) => { const a = lerp(0.3, 1.6, u), r = 34 - 6 * u; return { pos: [Math.sin(a) * r, 100 - 12 * u, Math.cos(a) * r], look: [0, FLOOR + 60, 0] }; });
  dir.add({ t0: T0(11), orbit: { center: [0, -60, 0], radius: 235, radius2: 205, height: -35, height2: -30, a0: -0.18, a1: 0.14, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, -7, 0], radius: 34, radius2: 22, height: 12, height2: 5, a0: 0.75, a1: -0.85, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(14), from: { pos: [-128, 32, 46], look: [-92, -18, 0] }, to: { pos: [-96, 8, 58], look: [-48, -32, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(16), from: { pos: [gP.x + 8, gP.y + 2.4, gP.z + 9], look: [gP.x, gP.y + 3.6, gP.z] }, to: { pos: [gP.x + 6, gP.y + 2.4, gP.z + 7.5], look: [gP.x, gP.y + 3.9, gP.z] }, push: 0, drift: 0.25 })
    .add({ t0: T0(17), from: { pos: [-95, -28, 110], look: [-25, -30, 0] }, to: { pos: [55, -16, 96], look: [25, -24, 0] }, ease: ease.inOut, push: 0, drift: 0.1 });
  dir.follow(T0(18), (t, u) => { const jy = jumper.visible ? jumper.position.y : 0; return { pos: [lerp(-12, 6, u), 6 + Math.min(0, jy) * 0.45, 30 - 3 * u], look: [JX, jy + 6, 9] }; });
  dir.add({ t0: T0(19), from: { pos: [40, -140, 440], look: [0, -62, 0] }, to: { pos: [-10, -82, 330], look: [0, -46, 0] }, push: 0, drift: 0.16 })
    .add({ t0: T0(20), orbit: { center: [-30, 1.7, 7.8], radius: 8.6, radius2: 6.9, height: 1.8, height2: 1.75, a0: 0.8, a1: -0.75, lookY: 1.8 }, push: 0, drift: 0 });
  dir.punch([w216, T0(2), T0(5), T0(7), w272, T0(12), wLock, T0(14), wRefund, w451, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w216, T0(3) + 1.6, w272, T0(15) + 2.0, wRefund - 0.5, w451, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.4, type: 'thud' }, { t: T0(5) + 1.9, type: 'thud' }, { t: wBelow + 0.9, type: 'thud' }, { t: T0(16) + 1.3, type: 'thud' });
  sfx.push({ t: T0(7) + 0.1, type: 'ding' }, { t: wLock, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity: never inside rock, forest, arch or deck ----------------
  {
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) {
      dir.apply(t); const c = camera.position, h = height(c.x, c.z); let why = '';
      if (c.y < h + 3) why = 'terrain';
      for (let i = -1; i <= 1 && !why; i++) for (let j = -1; j <= 1 && !why; j++) for (const tr of TG.get((Math.floor(c.x / 12) + i) + ',' + (Math.floor(c.z / 12) + j)) || []) {
        const r = 1.4 * 1.15 * tr[3] + 1.5; if (Math.hypot(c.x - tr[0], c.z - tr[2]) < r && c.y < tr[1] + TREE_TOP * tr[3] + 2) { why = 'tree'; break; }
      }
      if (!why && t >= T0(8) && Math.abs(c.x) < XS && Math.abs(c.z) < aw(c.x) / 2 + 2 && c.y > yI(c.x) - 2 && c.y < archTop(c.x) + 2) why = 'arch';
      if (!why && t >= T0(17) + 2 && Math.abs(c.x) < XE && Math.abs(c.z) < 10 && c.y > -4 && c.y < 2.5) why = 'deck';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('bloukrans: camera inside geometry at ' + bad.join(' '));
    for (let t = 0.2; t < timing.duration; t += 0.5) { dir.apply(t); const d = new THREE.Vector3(); camera.getWorldDirection(d); const tgt = camera.position.clone().addScaledVector(d, 30); if (!kit.isClear([ground], camera.position.toArray(), tgt.toArray(), 0)) console.error(`bloukrans: view blocked by terrain within 30 m at ${t.toFixed(1)}`); }
  }
  console.error(`bloukrans: ${trees.length} trees, ${segs.length} arch segs, ${stays.length} stays`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

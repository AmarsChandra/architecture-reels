// Salginatobel Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X (deck top y = DY), gorge along Z, gorge floor 90 m below.
import { DY, XS, YS, YC, XE, FLOOR, height, roadY, xc, terrain, conifers, peaks, chalet, truck, withFollow } from './lib.js';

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
  scene.fog.near = 380; scene.fog.far = 1700;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- world: gorge, river, forest, peaks, road, village ----------------
  const ground = terrain(scene);
  peaks(scene, 5);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(9, 2400, 1, 160), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; riv.position.set(0, FLOOR + 0.5, 0); scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + xc(-p.getY(i))); }
  // white-water flecks drifting down the river (motion at the bottom of the gorge)
  const flecks = [];
  for (let n = 0; n < 90; n++) { const m = kit.box(scene, [0.9, 0.12, 0.5], 0xeaf6fb, [0, FLOOR + 0.55, 0]); m.castShadow = false; flecks.push({ m, z0: (n * 37) % 400 - 200, dx: ((n * 13) % 7 - 3) * 0.9 }); }
  on(t => flecks.forEach(f => { const z = -200 + (((f.z0 + 200) + t * 6) % 400); f.m.position.set(xc(z) + f.dx, FLOOR + 0.55, z); }));

  const ROAD_W = 4.4;
  // road along z = 0 on both rims (deck in between)
  const roadMat = kit.mat(0x5b6066);
  for (const s of [-1, 1]) for (let a = XE; a < 760; a += 4) {
    const x0 = s * a, x1 = s * (a + 4), y0 = roadY(x0) - 0.05, y1 = roadY(x1) - 0.05;
    const m = kit.box(scene, [4.3, 0.8, ROAD_W], 0, [(x0 + x1) / 2, (y0 + y1) / 2 - 0.8, 0], { material: roadMat });
    m.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  }
  // village of Schuders on the east rim, Schiers road on the west
  const rv = rng(21), houses = [];
  for (let x = 150; x < 420; x += 24) for (const zs of [-1, 1]) for (let k = 0; k < 3; k++) {
    if (rv() > 0.62) continue;
    const z = zs * (22 + k * 26 + rv() * 8), xx = x + rv() * 8;
    houses.push(chalet(kit, scene, [xx, height(xx, z) + 0.6, z], 8 + rv() * 4, 7 + rv() * 3, (rv() - 0.5) * 0.4));
  }
  const blocked = (x, z) => Math.abs(z) < 9 && Math.abs(x) > 40 || (x > 140 && x < 430 && Math.abs(z) < 110 && Math.abs(z) > 12) ||
    (x > -106 && x < -70 && z > 14 && z < 124) || (x > -300 && x < -170 && z > -6 && z < 34) || (x > 44 && x < 70 && z > -16 && z < 2) || (x > -115 && x < -40 && z > -6 && z < 42) || (Math.abs(x) < 70 && Math.abs(z) < 6);
  const trees = [], rt = rng(7);
  for (let x = -700; x < 700; x += 6) for (let z = -700; z < 700; z += 6) {
    const jx = x + rt() * 5, jz = z + rt() * 5;
    if (blocked(jx, jz)) continue;
    const y = height(jx, jz), sl = Math.abs(height(jx + 2, jz) - height(jx - 2, jz)) + Math.abs(height(jx, jz + 2) - height(jx, jz - 2));
    if (sl > 3.2 || y > 140) continue;
    const inG = Math.abs(jx - xc(jz)) < 60;
    if (rt() > (inG ? 0.5 : 0.3)) continue;
    trees.push([jx, y, jz, 1.5 + rt() * 1.3]);
  }
  conifers(scene, trees);

  // waiting people / car at the rims (hook)
  const waitCar = kit.car(scene, [-74, roadY(-74), -1.1], P.cars[1], 0);
  const crowdE = kit.crowd(scene, 22, [70, -8, 86, -3.5], 0, 4).concat(kit.crowd(scene, 14, [70, 3.5, 84, 8], 0, 5));
  crowdE.forEach(p => { p.position.y = height(p.position.x, p.position.z); p.userData.y0 = p.position.y; });
  const crowdW = kit.crowd(scene, 10, [-84, 3.5, -70, 8], 0, 6);
  crowdW.forEach(p => { p.position.y = height(p.position.x, p.position.z); p.userData.y0 = p.position.y; });

  // ---------------- naive version: heavy stone viaduct ----------------
  const stone = new THREE.Group(); scene.add(stone);
  const stoneMats = [0xc9b393, 0xbba585, 0xd4c09f].map(c => kit.mat(c));
  const stoneBlocks = [];
  const piers = [-44, -22, 0, 22, 44];
  piers.forEach((px, pi) => {
    const yb = height(px, 0) - 2, top = DY - 2.5, rows = Math.ceil((top - yb) / 3.5);
    for (let r = 0; r < rows; r++) {
      const y = yb + r * 3.5, w = 8 + 6 * Math.max(0, 1 - r / 6);
      const m = kit.box(stone, [w, 3.4, 9], 0, [px, y, 0], { material: stoneMats[(r + pi) % 3] });
      stoneBlocks.push({ m, y, order: r * 3.5 / 90 });
    }
  });
  for (let k = 0; k < piers.length - 1; k++) {   // round arches between piers
    const cx = (piers[k] + piers[k + 1]) / 2, R = 7.5, yc = DY - 2.5 - R;
    for (let s = 0; s < 7; s++) {
      const a = Math.PI * (s + 0.5) / 7, m = kit.box(stone, [3.6, 2.2, 9], 0, [cx - Math.cos(a) * R, yc + Math.sin(a) * R, 0], { material: stoneMats[s % 3], center: true });
      m.rotation.z = a - Math.PI / 2; stoneBlocks.push({ m, y: m.position.y, order: 0.86 + s * 0.01 });
    }
  }
  for (let x = -XE; x < XE; x += 6) { const m = kit.box(stone, [6, 2.4, 9.4], 0, [x + 3, DY - 2.4, 0], { material: stoneMats[Math.abs(Math.round(x / 6)) % 3] }); stoneBlocks.push({ m, y: m.position.y, order: 0.95 }); }
  for (const px of [-58, 58]) { const yb = height(px, 0) - 1; for (let y = yb; y < DY - 2.5; y += 3.5) { const m = kit.box(stone, [8, 3.4, 9], 0, [px, y, 0], { material: stoneMats[1] }); stoneBlocks.push({ m, y, order: (y - yb) / 90 }); } }
  stoneBlocks.forEach(b => (b.m.userData.y0 = b.m.position.y));
  const lblCost = kit.label(scene, '$$$', [0, 14, 0], 9, { color: '#ffd84a' }); lblCost.visible = false;

  // trucks hauling stone up the Schiers road (west)
  const trucks = [];
  for (let n = 0; n < 4; n++) {
    const tr = truck(kit, scene, [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0][n]);
    for (let k = 0; k < 3; k++) kit.box(tr.bed, [1.5, 1.2, 1.8], 0, [-2 + k * 1.8, 0.3, 0], { material: stoneMats[(k + n) % 3] });
    kit.box(tr.bed, [1.5, 1.1, 1.6], 0, [-1.1, 1.5, 0], { material: stoneMats[n % 3] });
    trucks.push({ ...tr, x0: -262 + n * 17 });
  }
  const lblCost2 = kit.label(scene, '$$$$$$', [0, 0, 0], 3.2, { color: '#ffd84a' }); lblCost2.visible = false;

  // ---------------- the concrete arch (two halves pivoting on the springing hinges) ----------------
  const NSEG = 30;
  const yI = x => YS + (YC - YS) * (1 - (x / XS) ** 2);
  const slope = x => (YC - YS) * (-2 * x / (XS * XS));
  const archW = x => 3.8 + 2.2 * Math.abs(x) / XS;
  const concMat = kit.mat(P.concrete, { unique: true, transparent: true });
  const segGeo = new THREE.BoxGeometry(1, 1, 1);
  const halves = [], segs = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * XS, YS, 0); scene.add(g); halves.push(g);
    for (let i = 0; i < NSEG; i++) {
      const xa = s * XS * (1 - i / NSEG), xb = s * XS * (1 - (i + 1) / NSEG);
      const m = new THREE.Mesh(segGeo, concMat); m.castShadow = m.receiveShadow = true; g.add(m);
      segs.push({ m, xa, xb, xm: (xa + xb) / 2, i, side: s, half: g });
    }
  }
  const thUni = 1.1, thFin = x => 0.22 + 0.22 * Math.abs(x) / XS;
  function layoutArch(k) {   // k: 0 = uniform thick slab, 1 = final slim slab
    segs.forEach(sg => {
      const th = lerp(thUni, thFin(sg.xm), k), A = new THREE.Vector2(sg.xa, yI(sg.xa)), B = new THREE.Vector2(sg.xb, yI(sg.xb));
      const len = A.distanceTo(B), ang = Math.atan2(B.y - A.y, B.x - A.x), nx = -Math.sin(ang), ny = Math.cos(ang);
      const sgn = ny < 0 ? -1 : 1;
      sg.m.scale.set(len + 0.06, th, archW(sg.xm));
      sg.m.position.set((A.x + B.x) / 2 + sgn * nx * th / 2 - sg.side * XS, (A.y + B.y) / 2 + sgn * ny * th / 2 - YS, 0);
      sg.m.rotation.z = ang;
    });
  }
  layoutArch(0);
  const archTop = (x, k = 1) => yI(x) + lerp(thUni, thFin(x), k);

  // hinges (pins along Z)
  const hingeMat = kit.mat(0xff7a2e, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0 });
  const hinges = [[-XS, YS], [0, YC + 0.1], [XS, YS]].map(([x, y]) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 6.8, 14), hingeMat); h.rotation.x = Math.PI / 2; h.position.set(x, y, 0); h.visible = false; scene.add(h); return h; });
  const lblHinge = kit.label(scene, '3 HINGES', [0, 7, 0], 3.2); lblHinge.visible = false;

  // thrust arrows into the rock
  const arrows = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); scene.add(g);
    const dir = new THREE.Vector3(s, -Math.abs(slope(XS)), 0).normalize();   // outward + down along the arch tangent
    const tip = new THREE.Vector3(s * XS, YS, 4.2), tail = tip.clone().addScaledVector(dir, -11);
    kit.rod(g, tail.toArray(), tip.clone().addScaledVector(dir, -1.6).toArray(), 0.45, P.cable, { emissive: P.cable, emissiveIntensity: 0.3 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 10), kit.mat(P.cable, { emissive: P.cable, emissiveIntensity: 0.3 }));
    cone.position.copy(tip.clone().addScaledVector(dir, -0.8)); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(cone);
    g.visible = false; arrows.push(g);
  }

  // cracks (red zigzags on the arch face)
  const cracks = [];
  for (const [x0, s] of [[-30, 1], [-14, -1], [12, 1], [28, -1]]) {
    const g = new THREE.Group(); scene.add(g);
    let px = x0, py = yI(x0) + 0.1;
    for (let k = 0; k < 5; k++) { const nx = px + (k % 2 ? 0.7 : -0.7), ny = py + 0.26; kit.rod(g, [px, py, archW(x0) / 2 + 0.1], [nx, ny, archW(x0) / 2 + 0.1], 0.16, 0xd4241b, { emissive: 0xd4241b, emissiveIntensity: 0.6 }); px = nx; py = ny; }
    g.visible = false; cracks.push(g);
  }
  // snow
  const flakes = [], rs = rng(9);
  for (let n = 0; n < 260; n++) { const m = kit.box(scene, [0.18, 0.18, 0.18], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; flakes.push({ m, x: -32 + rs() * 64, y0: rs() * 30, z: -6 + rs() * 34, v: 2 + rs() * 1.5 }); m.visible = false; }

  // measuring bars (same thickness everywhere)
  const bars = [-36, -18, 0, 18, 36].map(x => { const b = kit.box(scene, [0.25, thUni + 0.8, 0.25], 0xffd84a, [x, yI(x) - 0.4, archW(x) / 2 + 0.3], { emissive: 0xffb400, emissiveIntensity: 0.4 }); b.visible = false; return b; });
  const lblSame = kit.label(scene, 'SAME EVERYWHERE?', [0, 5, 0], 2.2); lblSame.visible = false;
  const lbl20 = kit.label(scene, '20 cm', [0, 0.55, 1.9], 0.7); lbl20.visible = false;

  // ---------------- superstructure: deck, hollow-box walls, cross walls, approach columns ----------------
  const sup = new THREE.Group(); scene.add(sup);
  const deckMat = kit.mat(0xe3ded5, { unique: true, transparent: true });
  const wallMat = kit.mat(P.concrete, { unique: true, transparent: true });
  const deck = kit.box(sup, [2 * XE, 0.6, 4.6], 0, [0, DY - 0.6, 0], { material: deckMat });
  const parapets = [-2.15, 2.15].map(z => kit.box(sup, [2 * XE, 1.0, 0.3], 0, [0, DY, z], { material: deckMat }));
  const walls = [];
  const wallGeo = new THREE.BoxGeometry(1, 1, 0.24); wallGeo.translate(0, 0.5, 0);
  const XB = 28;
  for (let x = -XB; x < XB - 0.01; x += 1.4) {
    const xm = x + 0.7, y0 = archTop(xm) - 0.05, h = (DY - 0.6) - y0 + 0.05;
    for (const z of [-1.78, 1.78]) { const m = new THREE.Mesh(wallGeo, wallMat); m.position.set(xm, y0, z); m.scale.set(1.45, Math.max(0.01, h), 1); m.castShadow = m.receiveShadow = true; sup.add(m); walls.push({ m, h, xm }); }
  }
  const cols = [];
  const colGeo = new THREE.BoxGeometry(0.45, 1, 3.8); colGeo.translate(0, 0.5, 0);
  for (const s of [-1, 1]) {
    for (const a of [31.5, 35.5, 39.5, 43.2]) { const x = s * a, y0 = archTop(x) - 0.1, h = DY - 0.6 - y0; const m = new THREE.Mesh(colGeo, wallMat); m.position.set(x, y0, 0); m.scale.y = h; m.castShadow = m.receiveShadow = true; sup.add(m); cols.push({ m, h }); }
    for (const a of [48.5, 53, 57.5, 62]) { const x = s * a, y0 = height(x, 0) - 1.5, h = DY - 0.6 - y0; const m = new THREE.Mesh(colGeo, wallMat); m.position.set(x, y0, 0); m.scale.y = h; m.castShadow = m.receiveShadow = true; sup.add(m); cols.push({ m, h }); }
  }
  // inside of the box (x-ray): a darker floor band so the hollow reads
  const lblBox = kit.label(scene, 'HOLLOW BOX', [-14, 9, 0], 3.2); lblBox.visible = false;

  // ---------------- construction: falling wet concrete, timber centring, pour ----------------
  const blobs = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (n % 3) * 0.3, 0), kit.mat(0x8c8780)); m.castShadow = true; scene.add(m); m.visible = false; blobs.push({ m, t: n * 0.17, vx: 4 + (n % 4) * 1.6, z: (n % 5 - 2) * 0.9 }); }
  const ghostMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.25 });
  const ghost = new THREE.Group(); scene.add(ghost);
  segs.forEach(sg => { const m = sg.m.clone(); m.material = ghostMat; m.castShadow = false; m.position.add(sg.half.position); ghost.add(m); });
  ghost.visible = false;

  const timberMat = kit.mat(0xb77d46);
  const struts = [];
  const bases = [];
  for (const s of [-1, 1]) for (const a of [38, 25, 12]) bases.push([s * a, height(s * a, 0) - 0.5]);
  const soffit = [];
  for (let x = -42; x <= 42.01; x += 3) soffit.push([x, yI(x) - 0.35]);
  for (const z of [-1.5, 1.5]) {
    soffit.forEach(([x, y]) => {
      const near = bases.map(b => [b, Math.hypot(b[0] - x, b[1] - y)]).sort((a, b) => a[1] - b[1]).slice(0, 2);
      near.forEach(([b]) => struts.push({ m: kit.rod(scene, [b[0], b[1], z], [x, y, z], 0.2, 0, { material: timberMat, shadow: true }), y0: b[1], x }));
    });
    for (let k = 0; k < soffit.length - 1; k++) { const [xa, ya] = soffit[k], [xb, yb] = soffit[k + 1]; struts.push({ m: kit.rod(scene, [xa, ya, z], [xb, yb, z], 0.3, 0, { material: timberMat, shadow: true }), y0: ya, x: xa }); }
  }
  for (let k = 0; k < soffit.length; k += 2) { const [x, y] = soffit[k]; struts.push({ m: kit.rod(scene, [x, y, -1.6], [x, y, 1.6], 0.16, 0, { material: timberMat }), y0: y, x }); }
  // horizontal ties between fans
  for (const yy of [-30, -50]) for (const z of [-1.5, 1.5]) { struts.push({ m: kit.rod(scene, [-(yy === -30 ? 36 : 22), yy, z], [(yy === -30 ? 36 : 22), yy, z], 0.18, 0, { material: timberMat }), y0: yy, x: 0 }); }
  struts.forEach((st, n) => { st.m.userData.p0 = st.m.position.clone(); st.m.userData.q0 = st.m.quaternion.clone(); st.m.visible = false; st.grow = clamp((st.y0 - FLOOR) / 80); st.drop = ((n * 0.6180339) % 1); });
  const lblTimber = kit.label(scene, 'TIMBER ARCH FIRST', [0, 9, 0], 3.4); lblTimber.visible = false;
  const workers = kit.crowd(scene, 10, [-70, -8, -60, -4], 0, 12).concat(kit.crowd(scene, 8, [60, 4, 70, 8], 0, 13));
  workers.forEach(p => (p.position.y = height(p.position.x, p.position.z)));

  // Gus gag: truck carting off the timber with his nest on top (east road)
  const gTruck = truck(kit, scene, 0xf2c14e);
  for (let k = 0; k < 4; k++) { const b = kit.rod(gTruck.bed, [-3.4, 0.3 + k * 0.35, -0.8 + (k % 2) * 0.5], [2.0, 0.3 + k * 0.35, -0.8 + (k % 2) * 0.5], 0.18, 0, { material: timberMat }); b.castShadow = true; }
  for (let k = 0; k < 3; k++) kit.rod(gTruck.bed, [-3.4, 0.4 + k * 0.35, 0.6], [2.0, 0.4 + k * 0.35, 0.6], 0.18, 0, { material: timberMat });
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 6, 12), kit.mat(0x8a6a3a)); nest.rotation.x = Math.PI / 2; nest.position.set(-0.6, 1.75, 0); gTruck.bed.add(nest);
  for (const dz of [-0.12, 0.15]) { const egg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0xf6f1e6)); egg.scale.y = 1.3; egg.position.set(-0.6 + dz, 1.85, dz); gTruck.bed.add(egg); }
  gTruck.g.visible = false;
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const bubHouse = kit.bubble(scene, 'My house!', [0, 0, 0], 1.6); bubHouse.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4); bubNext.visible = false;

  // cladding panels (put on, then peeled off) on the arch faces and box walls
  const panels = [];
  const cladMat = kit.mat(0xb79f80);
  for (let x = -40; x <= 40; x += 4) for (const s of [-1, 1]) {
    const yb = yI(x), top = Math.abs(x) < XB ? DY - 0.6 : archTop(x) + 0.3, h = top - yb + 0.3;
    const z = s * (Math.max(archW(x) / 2, 1.9) + 0.25);
    const piv = new THREE.Group(); piv.position.set(x, yb - 0.2, z); scene.add(piv);
    const m = kit.box(piv, [3.9, h, 0.35], 0, [0, 0, 0], { material: cladMat }); piv.visible = false;
    panels.push({ piv, s, d: ((x + 40) / 80) * 0.5 + (s > 0 ? 0 : 0.2) + ((Math.abs(x) * 7) % 5) * 0.05 });
  }
  const lblBare = kit.label(scene, 'BARE CONCRETE', [0, 8.5, 0], 3.2); lblBare.visible = false;

  // traffic across the finished bridge
  const traffic = [];
  for (let n = 0; n < 4; n++) traffic.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 2) % P.cars.length], 0), x0: n * 70, v: n % 2 ? -11 : 11 });
  const walkers = [];
  for (let n = 0; n < 6; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 23, v: n % 2 ? 1.3 : -1.2, z: n % 2 ? 1.6 : -1.6 });

  // 19 competition entries on a long table (west rim)
  const TB = { z0: 26, z1: 116, x: -95 };
  const ty = Math.max(...[0, 0.25, 0.5, 0.75, 1].map(k => height(TB.x, lerp(TB.z0, TB.z1, k)))) + 0.2;
  kit.box(scene, [5, 1.0, TB.z1 - TB.z0 + 4], 0x8a6a4a, [TB.x, ty, (TB.z0 + TB.z1) / 2]);
  for (const z of [TB.z0, (TB.z0 + TB.z1) / 2, TB.z1]) kit.box(scene, [0.5, ty - height(TB.x, z) + 0.3, 0.5], 0x5d4636, [TB.x, height(TB.x, z) - 0.3, z]);
  const models = [], WIN = 13, rmod = rng(19);
  for (let n = 0; n < 19; n++) {
    const g = new THREE.Group(); g.position.set(TB.x, ty + 1.0, lerp(TB.z0 + 2, TB.z1 - 2, n / 18)); g.rotation.y = Math.PI / 2; g.userData.baseScale = new THREE.Vector3(1.35, 1.35, 1.35); scene.add(g);
    const kind = n === WIN ? 9 : Math.floor(rmod() * 3);
    kit.box(g, [3.6, 0.25, 1.4], 0x9c9488, [0, 0, 0]);
    if (kind === 9) {           // Maillart's: slim concrete arch + deck
      for (let k = 0; k < 10; k++) { const a = Math.PI * (k + 0.5) / 10; const m = kit.box(g, [0.38, 0.1, 0.6], P.concrete, [-Math.cos(a) * 1.5, 0.25 + Math.sin(a) * 0.9, 0], { center: true }); m.rotation.z = a - Math.PI / 2; }
      kit.box(g, [3.4, 0.1, 0.7], P.concrete, [0, 1.15, 0]);
    } else if (kind === 0) {    // stone viaduct
      for (const x of [-1.2, 0, 1.2]) kit.box(g, [0.5, 1.1, 0.8], 0xc9b393, [x, 0.12, 0]);
      kit.box(g, [3.4, 0.25, 0.8], 0xc9b393, [0, 1.2, 0]);
    } else if (kind === 1) {    // steel truss
      kit.box(g, [3.4, 0.12, 0.7], 0x8e959c, [0, 1.0, 0]); kit.box(g, [3.4, 0.12, 0.7], 0x8e959c, [0, 1.6, 0]);
      for (let k = 0; k < 6; k++) { const m = kit.box(g, [0.08, 0.75, 0.6], 0x8e959c, [-1.5 + k * 0.6, 1.0, 0]); m.rotation.z = k % 2 ? 0.6 : -0.6; }
      for (const x of [-1.4, 1.4]) kit.box(g, [0.3, 1.0, 0.6], 0x8e959c, [x, 0.12, 0]);
    } else {                    // heavy concrete arch
      for (let k = 0; k < 8; k++) { const a = Math.PI * (k + 0.5) / 8; const m = kit.box(g, [0.6, 0.35, 0.7], 0xb4bcc6, [-Math.cos(a) * 1.4, 0.2 + Math.sin(a) * 0.8, 0], { center: true }); m.rotation.z = a - Math.PI / 2; }
      kit.box(g, [3.4, 0.3, 0.8], 0xb4bcc6, [0, 1.1, 0]);
    }
    g.visible = false; models.push(g);
  }
  const lbl19 = kit.label(scene, '19 ENTRIES', [TB.x, ty + 10.5, models[WIN].position.z], 2.6); lbl19.visible = false;
  const lblCheap = kit.label(scene, 'CHEAPEST', [TB.x, ty + 5.0, models[WIN].position.z], 2.2, { color: '#ffd84a' }); lblCheap.visible = false;
  // bronze plaque at the west bridge end
  const PLQ = [-71, roadY(-71), 5.2];
  const plqPost = kit.box(scene, [0.4, 2.4, 0.4], 0x5d6470, [PLQ[0], PLQ[1] - 0.2, PLQ[2]]);
  const plaque = kit.box(scene, [2.2, 1.5, 0.2], 0xb5803a, [PLQ[0], PLQ[1] + 1.6, PLQ[2]], { metalness: 0.5, roughness: 0.4 });
  const lblMon = kit.label(scene, 'WORLD MONUMENT · 1991', [PLQ[0] + 2, PLQ[1] + 5.2, PLQ[2]], 2.0); lblMon.visible = false;

  // titles
  const title = kit.label(scene, 'SALGINATOBEL BRIDGE', [0, 28, 0], 8.5); title.visible = false;
  const sub = kit.label(scene, 'Schiers · Robert Maillart · 1930', [0, 16, 0], 4.2); sub.visible = false;
  const lbl90 = kit.label(scene, '90 m', [6, -40, 0], 9); lbl90.visible = false;
  const dim90 = kit.rod(scene, [0, FLOOR, 0], [0, DY, 0], 0.35, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.5 }); dim90.visible = false;

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const archShown = (sg, t) => {
    // visibility of each arch segment by phase
    if (t < T0(4)) return false;
    if (t < T0(12)) { const k = prog(t, T0(4) + 0.3, 1.6, ease.out); return sg.i / NSEG < k; }
    if (t < T0(13)) { const k = 1 - prog(t, T0(12) + 0.1, 0.7, ease.inOut); return sg.i / NSEG < k; }
    if (t < T0(15)) return false;
    const k = prog(t, T0(15) + 0.2, 2.0, ease.linear); return sg.i / NSEG < k;
  };

  // ---------------- timeline ----------------
  const wetC = new THREE.Color(0x8f8a82), dryC = new THREE.Color(P.concrete), coldC = new THREE.Color(0xa9c4dc), hotC = new THREE.Color(0xe8b48c);
  on(t => {
    const fx = (t >= T0(3) && t < T0(4)) ? -170 : (t >= T0(18) && t < T0(19)) ? -110 : (t >= T0(16) && t < T0(17)) ? 60 : 0;
    focusSun(fx, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // hook: people bob, car idles, 90 m dimension
    crowdE.concat(crowdW).forEach((p, n) => { p.visible = t < T0(4); p.position.y = p.userData.y0 + Math.abs(Math.sin(t * 7 + n)) * 0.25; });
    waitCar.visible = t < T0(4); waitCar.position.x = -74 + Math.sin(t * 9) * 0.03;
    dim90.visible = t > 1.8 && t < T0(1); if (dim90.visible) kit.growRod(dim90, prog(t, 1.8, 0.8, ease.out));
    vis(lbl90, t, at(/^90|ninety/i) ?? 3.0, T0(1)); if (lbl90.visible) pop(lbl90, t, at(/^90|ninety/i) ?? 3.0);

    // S1-S4 stone viaduct stacks up, then sinks away
    const sink = prog(t, T0(4) + 0.1, 1.4, ease.in);
    stone.visible = t >= T0(1) && t < T0(4) + 1.6;
    stoneBlocks.forEach(b => { const ta = T0(1) + 0.15 + b.order * 2.3; const k = prog(t, ta, 0.35, ease.out); b.m.visible = t > ta; b.m.position.y = b.m.userData.y0 + 14 * (1 - k) - sink * 110; });
    vis(lblCost, t, T0(2), T0(3)); if (lblCost.visible) pop(lblCost, t, T0(2));
    trucks.forEach((tr, n) => { const x = tr.x0 + (t - T0(3)) * 8.5; tr.g.visible = t >= T0(3) - 0.05 && t < T0(4); const y0 = roadY(x), y1 = roadY(x + 4); tr.g.position.set(x, y0 - 0.05, -1.1); tr.g.rotation.z = Math.atan2(y1 - y0, 4) + Math.sin(t * 13 + n) * 0.01; });
    const lead = trucks[trucks.length - 1].g.position;
    lblCost2.position.set(lead.x - 1, lead.y + 6.5, lead.z); vis(lblCost2, t, T0(3) + 0.5, T0(4)); if (lblCost2.visible) pop(lblCost2, t, T0(3) + 0.5);

    // concrete arch: grows (S4), flexes + cracks (S5), hinges (S7), slims (S10), rewinds (S12), poured (S15)
    segs.forEach(sg => (sg.m.visible = archShown(sg, t)));
    arrows.forEach(a => { vis(a, t, T0(4) + 1.9, T0(5)); if (a.visible) pop(a, t, T0(4) + 1.9); });
    let tint = null;
    if (t >= T0(5) && t < T0(6)) { const u = (t - T0(5)) / D(5); tint = u < 0.45 ? coldC : hotC; }
    const pourK = t >= T0(15) && t < T0(16) ? prog(t, T0(15) + 2.2, 1.6) : 1;
    concMat.color.copy(tint || (t >= T0(15) && t < T0(16) ? wetC.clone().lerp(dryC, pourK) : dryC));
    const flex = t >= T0(5) && t < T0(6) ? Math.sin((t - T0(5)) * 2.4) * 0.006 : t >= T0(7) && t < T0(8) ? Math.sin((t - T0(7) - 1.2) * 3.2) * 0.012 * prog(t, T0(7) + 1.2, 0.5) : 0;
    halves[0].rotation.z = flex; halves[1].rotation.z = -flex;
    const slim = prog(t, T0(10) + 0.4, 2.2, ease.inOut);
    layoutArch(t >= T0(12) ? 1 : slim);
    cracks.forEach((c, n) => { vis(c, t, T0(5) + 3.2 + n * 0.25, T0(6)); if (c.visible) pop(c, t, T0(5) + 3.2 + n * 0.25, 0.25); });
    flakes.forEach(f => { f.m.visible = t >= T0(5) && t < T0(5) + D(5) * 0.5; if (f.m.visible) { const y = 12 - ((f.y0 + (t - T0(5)) * f.v) % 30); f.m.position.set(f.x + Math.sin(t * 2 + f.y0) * 0.6, y, f.z); } });
    const hg = t >= T0(6) && t < T0(9);
    hinges.forEach((h, n) => { h.visible = hg; if (hg) pop(h, t, T0(7) + 0.1 + n * 0.25, 0.4); });
    hingeMat.emissiveIntensity = hg ? 0.5 + 0.6 * Math.max(0, Math.sin((t - T0(7)) * 4)) : 0;
    vis(lblHinge, t, T0(7) + 0.4, T0(8)); if (lblHinge.visible) pop(lblHinge, t, T0(7) + 0.4);
    bars.forEach((b, n) => { vis(b, t, T0(9) + 0.2 + n * 0.12, T0(10) + 0.4); if (b.visible) pop(b, t, T0(9) + 0.2 + n * 0.12, 0.3); });
    vis(lblSame, t, T0(9) + 0.5, T0(10)); if (lblSame.visible) pop(lblSame, t, T0(9) + 0.5);
    vis(lbl20, t, (at(/^20$|twenty/i, T0(10)) ?? T0(10) + 3.2) - 0.1, T0(11)); if (lbl20.visible) pop(lbl20, t, (at(/^20$|twenty/i, T0(10)) ?? T0(10) + 3.2) - 0.1);

    // S11 box walls rise, deck lands; x-ray; S12 vanish; S15 poured again
    const supOn = (t >= T0(11) && t < T0(12) + 0.5) || t >= T0(15) + 2.0;
    sup.visible = supOn;
    const wallK = t < T0(12) + 0.5 ? prog(t, T0(11) + 0.2, 1.6, ease.out) : prog(t, T0(15) + 2.0, 1.4, ease.out);
    const vanish = t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.4) : 0;
    walls.forEach(w => (w.m.scale.y = Math.max(0.01, w.h * clamp(wallK * 1.4 - Math.abs(w.xm) / XB * 0.4))));
    cols.forEach(c => (c.m.scale.y = Math.max(0.01, c.h * wallK)));
    deck.position.y = DY - 0.6 + 10 * (1 - prog(t < T0(12) + 0.5 ? t : t, t < T0(12) + 0.5 ? T0(11) + 0.6 : T0(15) + 2.6, 0.8, ease.out));
    parapets.forEach(p => (p.position.y = deck.position.y + 0.6));
    const xr = 0; const hl = t >= T0(11) + 1.6 && t < T0(12) ? prog(t, T0(11) + 1.6, 0.4) : 0;
    wallMat.color.copy(dryC).lerp(new THREE.Color(0xf2a35e), hl);
    wallMat.opacity = 1 - 0.65 * xr - vanish; deckMat.opacity = 1 - 0.55 * xr - vanish; wallMat.depthWrite = xr < 0.5; deckMat.depthWrite = xr < 0.5;
    concMat.opacity = 1;
    vis(lblBox, t, T0(11) + 2.3, T0(12)); if (lblBox.visible) pop(lblBox, t, T0(11) + 2.3);

    // S12 wet concrete splats down into the gorge, ghost of the arch
    ghost.visible = t >= T0(12) + 0.6 && t < T0(13);
    blobs.forEach(b => { const tt = t - (T0(12) + 0.6 + b.t); b.m.visible = t >= T0(12) && t < T0(13) && tt > 0; if (b.m.visible) { b.m.position.set(-XE + 2 + b.vx * tt, DY + 1 + 3 * tt - 4.9 * tt * tt, b.z); b.m.rotation.set(tt * 3, tt * 2, 0); } });

    // S13 timber centring grows bottom-up; S15 struck after the pour
    struts.forEach(st => {
      const ta = T0(13) + 0.2 + st.grow * D(13) * 0.45;
      const gone = T0(15) + 3.0 + st.drop * 1.6;
      st.m.visible = t >= ta && t < gone + 1.4;
      if (!st.m.visible) return;
      if (t < gone) { st.m.position.copy(st.m.userData.p0); st.m.quaternion.copy(st.m.userData.q0); kit.growRod(st.m, prog(t, ta, 0.6, ease.out)); }
      else { const tt = t - gone; st.m.position.copy(st.m.userData.p0); st.m.position.y -= 4.9 * tt * tt * 3; st.m.rotateZ(0.02); }
    });
    vis(lblTimber, t, T0(13) + 2.2, T0(14)); if (lblTimber.visible) pop(lblTimber, t, T0(13) + 2.2);
    workers.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(17); p.position.x += 0; p.rotation.y = Math.sin(t * 2 + n); });

    // S16 Gus watches his nest get carted away
    gTruck.g.visible = t >= T0(16) && t < T0(17);
    const gx = 70 + Math.max(0, t - T0(16) - 0.6) * 5.5;
    gTruck.g.position.set(gx, roadY(gx) - 0.05, 1.1); gTruck.g.rotation.z = Math.atan2(roadY(gx + 4) - roadY(gx), 4);
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; gus.position.set(63.5, DY + 1.0, -2.15); gus.rotation.y = 0.15 + Math.sin(t * 5) * 0.1; gus.userData.flap(t, false);
      gus.scale.setScalar(1.3 * (1 + 0.04 * Math.sin(t * 18) * (t > T0(16) + 2.5)));
    } else if (t >= T0(20)) {
      const k = prog(t, T0(20) - 0.1, 0.9, ease.out);
      gusOn = true; gus.position.set(-8 + lerp(-6, 0, k), DY + 1.0 + lerp(6, 0, k), -2.15); gus.rotation.y = -0.6 + Math.sin(t * 2) * 0.15; gus.userData.flap(t, k < 0.98); gus.scale.setScalar(1.3);
    }
    gus.visible = gusOn;
    bubHouse.position.set(63.8, DY + 3.6, -2.15); vis(bubHouse, t, (at(/house/i, T0(16)) ?? T0(16) + 3.4) - 0.3, T0(17)); if (bubHouse.visible) pop(bubHouse, t, (at(/house/i, T0(16)) ?? T0(16) + 3.4) - 0.3);
    bubNext.position.set(-7.8, DY + 3.4, -2.15); vis(bubNext, t, T0(20) + 0.7, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 0.7);

    // S17 cladding goes on, then peels off; bare concrete
    panels.forEach(p => {
      const ton = T0(17) + 0.1 + p.d * 0.5, toff = T0(17) + 1.9 + p.d * 2.2;
      p.piv.visible = t >= ton && t < toff + 1.6 && t < T0(18);
      if (!p.piv.visible) return;
      kit.popScale(p.piv, prog(t, ton, 0.3, ease.back));
      const tt = Math.max(0, t - toff);
      p.piv.rotation.x = p.s * Math.min(1.4, tt * 2.0);
      p.piv.position.y = yI(p.piv.position.x) - 0.2 - 4.9 * tt * tt * 1.5;
    });
    vis(lblBare, t, T0(17) + 3.4, T0(18)); if (lblBare.visible) pop(lblBare, t, T0(17) + 3.4);

    // traffic and walkers once the bridge is finished
    traffic.forEach(c => { const on2 = t >= T0(17) && t < T0(20); c.g.visible = on2; if (!on2) return; const x = -160 + (((c.x0 + c.v * (t - T0(17))) % 320) + 320) % 320; c.g.position.set(x, roadY(x), c.v > 0 ? -0.9 : 0.9); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { const on2 = t >= T0(17); w.p.visible = on2; if (!on2) return; const x = -60 + (((w.x0 + w.v * t) % 120) + 120) % 120; w.p.position.set(x, DY, w.z); });

    // S18 the 19 entries + the plaque
    models.forEach((g, n) => { const ta = T0(18) + 0.1 + n * 0.07; g.visible = t >= ta && t < T0(19); if (g.visible) { kit.popScale(g, prog(t, ta, 0.35, ease.back)); g.position.y = ty + 1.0 + (n === WIN ? 1.2 * prog(t, T0(18) + 1.2, 0.6, ease.back) : 0); g.rotation.y = Math.PI / 2 + (n === WIN ? (t - T0(18)) * 1.2 : 0); } });
    vis(lbl19, t, (at(/^19|nineteen/i, T0(18)) ?? T0(18) + 1.1) - 0.1, T0(18) + 2.4); if (lbl19.visible) pop(lbl19, t, (at(/^19|nineteen/i, T0(18)) ?? T0(18) + 1.1) - 0.1);
    vis(lblCheap, t, T0(18) + 0.6, T0(18) + 2.4); if (lblCheap.visible) pop(lblCheap, t, T0(18) + 0.6);
    const tm = (at(/monument/i, T0(18)) ?? T0(18) + 5) - 1.3;
    vis(lblMon, t, tm, T0(19)); if (lblMon.visible) pop(lblMon, t, tm);
    plaque.visible = plqPost.visible = t >= T0(18) - 0.01 && t < T0(19);
    plaque.material.emissive?.setHex(t >= tm && t < T0(19) ? 0x553311 : 0x000000);

    // titles
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const Ry = x => roadY(x);
  dir.follow(0, (t, u) => { const x = lerp(-98, -8, u), y = 9 - 34 * ease.in(clamp((u - 0.45) / 0.55)) ** 0.8, z = lerp(12, 34, u);
    return { pos: [x, y, z], look: [lerp(-62, 10, u), lerp(-1, -55, ease.in(u)), lerp(-1, -6, u)] }; });
  dir    .add({ t0: T0(1), from: { pos: [-6, -52, 95], look: [0, -40, 0] }, to: { pos: [-20, -15, 70], look: [0, -20, 0] }, push: 0.08 })
    .add({ t0: T0(3), from: { pos: [-262, Ry(-262) + 7, 19], look: [-240, Ry(-240) + 1.5, -1] }, to: { pos: [-220, Ry(-220) + 8, 21], look: [-214, Ry(-214) + 2, -1] }, push: 0, drift: 0.1 })
    .add({ t0: T0(4), from: { pos: [55, -4, 72], look: [0, -9, 0] }, to: { pos: [-14, -9, 40], look: [-34, -12, 0] }, drift: 0.2 })
    .add({ t0: T0(5), orbit: { center: [16, -7, 0], radius: 24, radius2: 16, height: 3, height2: 0, a0: 0.6, a1: -0.35, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [6, 3.8, 9], look: [0, -0.8, 0] }, to: { pos: [-16, 2, 58], look: [0, -7, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(8), from: { pos: [-37, -17, 12], look: [-24, -9, 0] }, to: { pos: [-8, -7, 13], look: [12, -4, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(10), from: { pos: [9, -0.3, 7.5], look: [2.5, -0.5, 0] }, to: { pos: [-3.5, -0.45, 4.6], look: [-0.8, -0.5, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(11), from: { pos: [32, -15, 24], look: [18, -4, 0] }, to: { pos: [6, -9, 17], look: [-14, -4, 0] }, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [-92, 14, 3], look: [-30, -14, 0] }, to: { pos: [-76, 10, 2.5], look: [-20, -40, 0] }, push: 0.05 })
    .add({ t0: T0(13), from: { pos: [4, -74, 48], look: [0, -55, 0] }, to: { pos: [30, -16, 58], look: [0, -14, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [-33, -24, 0], look: [-6, -9, 0] }, to: { pos: [-26, -12, 46], look: [0, -8, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(16), from: { pos: [54, DY + 3.6, -8], look: [66, DY + 1.6, -1] }, to: { pos: [56.5, DY + 3.0, -7], look: [72, DY + 1.8, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(17), from: { pos: [34, -14, 34], look: [0, -6, 0] }, to: { pos: [-24, -6, 26], look: [0, -3, 0] }, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [-77, ty + 5.5, models[WIN].position.z + 6], look: [-95, ty + 6, models[WIN].position.z] }, to: { pos: [-82, PLQ[1] + 4.5, 21], look: [-71, PLQ[1] + 2.8, PLQ[2]] }, ease: ease.inOut, push: 0, drift: 0.05 })
    .add({ t0: T0(19), from: { pos: [2, -40, 175], look: [0, -8, 0] }, to: { pos: [-6, -8, 120], look: [0, 2, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(20), from: { pos: [-15.5, 4, 6], look: [-8, DY + 1.4, -2] }, to: { pos: [-11.5, 2.9, 3.2], look: [-8, DY + 1.6, -2] }, push: 0, drift: 0.35 });
  dir.punch([at(/^90|ninety/i), T0(2), at(/fortune/i), T0(6), T0(8), at(/^20$|twenty/i, T0(10)), at(/^19|nineteen/i, T0(18)), at(/monument/i, T0(18)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^90|ninety/i) ?? 3, T0(2), T0(7) + 0.4, T0(9) + 0.5, T0(11) + 2.3, T0(13) + 2.2, T0(17) + 3.4, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.9, type: 'thud' }, { t: T0(5) + 3.2, type: 'thud' }, { t: T0(12) + 1.4, type: 'thud' }, { t: T0(15) + 3.0, type: 'thud' }, { t: T0(16) + 3.2, type: 'pop' });
  sfx.push({ t: T0(7) + 0.1, type: 'ding' }, { t: T0(18) + 0.6, type: 'ding' }, { t: (at(/monument/i, T0(18)) ?? T0(18) + 5) - 1.3, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera-under-terrain check over the whole timeline
  { const bad = []; for (let t = 0; t < timing.duration; t += 0.1) { dir.apply(t); const c = camera.position, h = height(c.x, c.z); if (c.y < h + 1.2) bad.push(`${t.toFixed(1)}(${(c.y - h).toFixed(1)})`); } if (bad.length) console.error('salgina: camera below terrain at ' + bad.join(' ')); }
  // framing check: close shots must not be blocked by terrain
  const chk = [[[-60, 7, 20], [-40, -10, 0]], [[-8, -25, 34], [6, -55, -6]], [[5, 0.6, 8], [0, -0.5, 0]], [[-44, -19, 11], [-26, -9, 0]], [[28, -78, 42], [0, -58, 0]], [[-40, -27, 0], [-8, -10, 0]], [[-14, -45, 175], [0, -10, 0]], [[54, DY + 3.6, -8], [63.5, DY + 1.5, -2.15]], [[-92, 14, 3], [-30, -14, 0]]];
  chk.forEach(([a, b], n) => { if (!kit.isClear([ground], a, b, 1)) console.error(`salgina: shot check ${n} blocked by terrain`); });
  console.error(`salgina: ${segs.length} arch segs, ${struts.length} timber members, ${trees.length} trees, ${panels.length} panels`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

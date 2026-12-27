// Aiguille du Midi (Chamonix) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World scale is compressed vertically and horizontally (about 5 m per unit on the mountain); people, cabins and
// the summit structures are at roughly 1 unit = 1 m so they stay readable.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, makePath } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i)) || {}).s;
  scene.fog.near = 650; scene.fog.far = 2400;
  camera.far = 4000; camera.updateProjectionMatrix();

  // ======================= terrain =======================
  // valley (z > 160) -> forest slope -> ledge (Plan de l'Aiguille) -> glacier bowl -> north face -> summit massif
  function base(z) {
    if (z >= 160) return 0;
    if (z >= -140) return 232 * sm((160 - z) / 300);
    if (z >= -240) return 232 + 6 * ((-140 - z) / 100);
    if (z >= -430) { const u = (-240 - z) / 190; return 238 + 62 * u * u; }
    if (z >= -560) { const u = (-430 - z) / 130; return 300 + 130 * Math.pow(u, 1.6); }
    return 430 - 60 * clamp((-560 - z) / 250);
  }
  function H(x, z) {
    let h = base(z);
    if (z > 470) h += 280 * sm((z - 470) / 320);                       // far side of the valley
    const ax = Math.abs(x), high = sm((-260 - z) / 200);
    h += 45 * clamp((ax - 60) / 160) * (0.6 + 0.4 * Math.sin(x * 0.021 + 1.3)) * high;   // ribs and couloirs
    h += 130 * sm((ax - 220) / 320) * sm((-380 - z) / 220);              // neighbouring ridges
    h -= 165 * sm((-x - 28) / 110) * sm((-z - 555) / 45) * (1 - sm((ax - 260) / 200));   // the drop under the glass box
    h += 2.2 * Math.sin(x * 0.07 + z * 0.05) + 1.6 * Math.sin(x * 0.13 - z * 0.11);
    if (Math.abs(z - 372) < 10) h -= 3 * (1 - Math.abs(z - 372) / 10);  // river bed
    return h;
  }
  const ter = terrain(scene, [-760, -1050, 760, 820], 10, H, (c, y, st, x, z) => {
    const patch = Math.sin(x * 0.083 + 1.1) * Math.sin(z * 0.067 - 0.4) > 0.72 && st > 0.35;
    if (z > 150 && y < 25 && z < 470) c.set(0x93c26e);
    else if (y < 205 && st < 1.6) c.set(z > 150 ? 0x86b462 : 0x5f8a49);
    else if (st > 1.25 || patch) c.set(0x7d8087);
    else if (st > 0.85) c.set(0xb4bac2);
    else c.set(0xeef3f8);
  });
  kit.water(scene, [1500, 12], [0, -1.2, 372]);

  // ======================= granite crags (needle, north pinnacle, neighbouring aiguilles) =======================
  function crag(rFn, y0, y1, seg, hs, seed, snowy = 0.55, unique = false) {
    const h = y1 - y0, g0 = new THREE.CylinderGeometry(1, 1, h, seg, hs), p = g0.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = clamp((y + h / 2) / h);
      if (Math.hypot(x, z) < 1e-4) continue;
      const a = Math.atan2(z, x);
      const n = 1 + 0.16 * Math.sin(a * 3 + v * 9 + seed) + 0.1 * Math.sin(a * 7 - v * 17 + seed * 2.3) + 0.06 * Math.sin(a * 13 + v * 31);
      const R = rFn(v) * n;
      p.setXYZ(i, Math.cos(a) * R, y + 2.2 * Math.sin(a * 5 + seed + v * 11), Math.sin(a) * R);
    }
    const g = g0.toNonIndexed(), q = g.attributes.position, col = [], c = new THREE.Color();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i < q.count; i += 3) {
      A.fromBufferAttribute(q, i); B.fromBufferAttribute(q, i + 1); C.fromBufferAttribute(q, i + 2);
      N.subVectors(C, B).cross(A.clone().sub(B)).normalize();
      const hsh = Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1;
      if (N.y > snowy) c.set(0xeef2f6); else c.set(hsh > 0.7 ? 0x6f6964 : 0x8a837b);
      c.multiplyScalar(0.82 + hsh * 0.3);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    m.castShadow = m.receiveShadow = true; m.position.y = (y0 + y1) / 2; return m;
  }
  const SPX = 0, SPZ = -640, TOPY = 556;
  const spireR = y => 11 + 59 * Math.pow(clamp((TOPY - y) / 256), 1.5);
  const spire = crag(v => 11 + 59 * Math.pow(1 - v, 1.5), 300, TOPY, 11, 14, 1.7);
  spire.position.x = SPX; spire.position.z = SPZ; scene.add(spire);
  const spMat = spire.material;
  const tip = crag(v => 12 * (1 - v) + 0.6, TOPY - 1, TOPY + 17, 7, 3, 3.3, 0.7); tip.position.set(SPX, TOPY + 8, SPZ); scene.add(tip);
  const north = crag(v => 9 + 13 * (1 - v), 420, 512, 8, 5, 4.1); north.position.x = 6; north.position.z = -606; scene.add(north);
  const crags = [[-180, -610, 520, 40], [-310, -720, 548, 50], [175, -640, 505, 38], [300, -575, 528, 44], [430, -760, 565, 55], [-460, -660, 540, 48], [95, -760, 500, 36]];
  crags.forEach(([x, z, top, r], n) => { const y0 = H(x, z) - 40; const m = crag(v => 4 + r * Math.pow(1 - v, 1.4), y0, top, 9, 8, 2 + n * 1.3); m.position.x = x; m.position.z = z; scene.add(m); });
  // Mont Blanc dome far behind
  const dome = new THREE.Mesh(new THREE.SphereGeometry(520, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf2f5f9, { roughness: 1 }));
  dome.scale.set(1.3, 0.9, 1); dome.position.set(-520, 150, -1450); scene.add(dome);

  // rock outcrops on the snowfields + crevasses on the glacier bowl
  const rR = rng(41), rocks = [], crev = [];
  for (let n = 0; n < 900 && rocks.length < 340; n++) {
    const x = -520 + rR() * 1040, z = -150 - rR() * 700, y = H(x, z);
    if (y < 245 || Math.hypot(x - SPX, z - SPZ) < 80 || (Math.abs(x) < 40 && z > -600 && z < -190)) continue;
    const s = 2.5 + rR() * 8; rocks.push({ p: [x, y + s * 0.2, z], s: [s, s * (0.6 + rR() * 0.6), s], r: rR() * 6, c: rR() > 0.5 ? 0x6f6964 : 0x857e76 });
  }
  inst(scene, kit.mat(0xffffff, { roughness: 0.95 }), rocks, new THREE.DodecahedronGeometry(0.6, 0));
  for (let n = 0; n < 70; n++) {
    const x = -300 + rR() * 600, z = -270 - rR() * 150;
    if (Math.abs(x) < 30 || Math.abs(x - 60) < 12 || Math.abs(x + 70) < 40) continue;
    crev.push({ p: [x, H(x, z) - 0.2, z], s: [14 + rR() * 22, 1.6, 1.1], r: (rR() - 0.5) * 0.3, c: 0x5d86a8 });
  }
  inst(scene, kit.mat(0xffffff, { roughness: 0.6 }), crev);

  // forest on the lower slope + valley trees
  const treeGeo = new THREE.ConeGeometry(0.5, 1, 6); treeGeo.translate(0, 0.5, 0);
  const rTr = rng(8), trees = [];
  for (let n = 0; n < 9000 && trees.length < 2600; n++) {
    const x = -560 + rTr() * 1120, z = -135 + rTr() * 600, y = H(x, z);
    if (z > 160 && (z < 470 && (Math.abs(x) < 300 || rTr() > 0.12))) continue;
    if (y > 200 || Math.abs(x) < 16 || (x < -35 && x > -105 && z < 175) || Math.abs(x - 60) < 9) continue;
    const s = 0.8 + rTr() * 0.6;
    trees.push({ p: [x, y - 0.5, z], s: [3.6 * s, 10 * s, 3.6 * s], c: [0x3f6b3a, 0x4a7a40, 0x355e33][n % 3] });
  }
  inst(scene, kit.mat(0xffffff), trees, treeGeo);

  // clouds drifting around the massif
  const clouds = [], rC = rng(5);
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + rC() * 12, 0), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 16 - 40, rC() * 8, rC() * 14); m.castShadow = true; g.add(m); }
    clouds.push({ g, x0: -700 + rC() * 1400, y: 330 + rC() * 120, z: -260 - rC() * 650, v: 4 + rC() * 4 });
  }
  on(t => clouds.forEach(c => { const x = -800 + (((c.x0 + 800) + c.v * t) % 1600); c.g.position.set(x, c.y, c.z); c.g.visible = Math.abs(x) > 140 || c.z < -760; }));

  // ======================= Chamonix (valley town) =======================
  const roofGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; })();
  const rT = rng(74), bodies = [], roofs = [], balc = [];
  for (let x = -296; x <= 296; x += 16) for (let z = 200; z <= 456; z += 16) {
    if (Math.abs(z - 300) < 13 || Math.abs(z - 372) < 15 || ((x % 96) + 96) % 96 < 13 || ((x % 96) + 96) % 96 > 83) continue;
    if (Math.abs(x) < 34 && z < 226) continue;
    if (rT() > 0.82) continue;
    const w = 8 + rT() * 4, d = 8 + rT() * 3, h = 6 + rT() * 6, px = x + (rT() - 0.5) * 3, pz = z + (rT() - 0.5) * 3, r = rT() < 0.5 ? 0 : Math.PI / 2;
    const y0 = H(px, pz) - 0.6;
    bodies.push({ p: [px, y0 + h / 2, pz], s: [w, h, d], r, c: [0xf2e6cf, 0xe8d5b0, 0xd9b98c, 0xf5efe4, 0xc99a6b, 0xe9dccb][Math.floor(rT() * 6)] });
    roofs.push({ p: [px, y0 + h, pz], s: [w + 1.6, w * 0.8, d + 1.6], r, c: [0x5a4a42, 0x6b5a50, 0x4c4f55, 0x7a4a3a][Math.floor(rT() * 4)] });
    balc.push({ p: [px, y0 + h * 0.55, pz], s: r ? [d + 1.2, 0.5, w + 1.2] : [w + 1.2, 0.5, d + 1.2], r: 0, c: 0x8a6a4a });
  }
  inst(scene, kit.mat(0xffffff), bodies); inst(scene, kit.mat(0xffffff), roofs, roofGeo); inst(scene, kit.mat(0xffffff), balc);
  // church
  kit.box(scene, [14, 12, 24], 0xf1ebe0, [-58, 0, 336]); kit.box(scene, [6.5, 26, 6.5], 0xf1ebe0, [-58, 0, 322]);
  const spireC = new THREE.Mesh(new THREE.ConeGeometry(4.6, 12, 4), kit.mat(0x4c4f55)); spireC.position.set(-58, 32, 322); spireC.rotation.y = Math.PI / 4; scene.add(spireC);
  kit.box(scene, [600, 0.25, 18], 0x9a9ea3, [0, 0.05, 300]);   // main street
  const townPeople = [];
  for (let n = 0; n < 110; n++) { const p = kit.person(scene, [0, 0, 0]); townPeople.push({ p, x0: -280 + ((n * 53) % 560), z: 300 + (n % 2 ? 7.5 : -7.5) + ((n * 7) % 3 - 1) * 0.6, v: (n % 3 ? 1 : -1) * (1.1 + (n % 5) * 0.25) }); }
  const cars = [];
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), x0: n * 41, lane: n % 2 ? 2.6 : -2.6, v: n % 2 ? -11 : 12 });
  on(t => {
    townPeople.forEach((q, n) => { const x = -290 + ((((q.x0 + 290) + q.v * t) % 580) + 580) % 580; q.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.12, q.z); q.p.visible = t < T0(3) + 2; });
    cars.forEach(q => { const x = -300 + ((((q.x0 + 300) + q.v * t) % 600) + 600) % 600; q.c.position.set(x, 0.2, 300 + q.lane); q.c.rotation.y = q.v > 0 ? 0 : Math.PI; });
  });

  // ======================= cable car parts =======================
  const steel = kit.mat(0x9aa2aa, { metalness: 0.35, roughness: 0.55 });
  const ropeMat = kit.mat(0x2b2f33, { roughness: 0.5 });
  function tower(parent, x, y, z, h) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.rod(g, [sx * 3.4, -3, sz * 3.4], [sx * 1.2, h, sz * 1.2], 0.38, 0, { material: steel, shadow: true });
    for (let k = 1; k < 6; k++) {
      const yy = h * k / 6, w = lerp(6.8, 2.4, k / 6);
      kit.box(g, [w, 0.4, 0.4], 0, [0, yy, w / 2], { material: steel }); kit.box(g, [w, 0.4, 0.4], 0, [0, yy, -w / 2], { material: steel });
      kit.box(g, [0.4, 0.4, w], 0, [w / 2, yy, 0], { material: steel }); kit.box(g, [0.4, 0.4, w], 0, [-w / 2, yy, 0], { material: steel });
    }
    kit.box(g, [10, 1.4, 2.4], 0, [0, h - 0.7, 0], { material: steel });
    return g;
  }
  function ropes(pts, parent) { const out = []; for (let i = 0; i < pts.length - 1; i++) out.push(kit.rod(parent, pts[i].toArray(), pts[i + 1].toArray(), 0.4, 0, { material: ropeMat })); return out; }
  function cabin(color) {
    const g = new THREE.Group();
    kit.box(g, [1.6, 1.2, 3.8], 0x555b61, [0, -1.1, 0]);
    kit.rod(g, [0, -0.8, 0], [0, -5.6, 0], 0.25, 0x555b61);
    kit.box(g, [4.6, 0.7, 6.6], 0x3b3f45, [0, -6.2, 0]);
    kit.box(g, [4.3, 3.9, 6.3], color, [0, -10, 0]);
    kit.box(g, [4.4, 1.5, 6.4], 0x23384a, [0, -8.3, 0]);
    scene.add(g); return g;
  }
  const RO = 3;   // half gap between the two track ropes

  // valley station + mid station (Plan de l'Aiguille)
  const valley = new THREE.Group(); scene.add(valley);
  kit.box(valley, [28, 14, 20], 0xd7d1c6, [0, -0.5, 178]); kit.box(valley, [30, 1.2, 22], 0x4c4f55, [0, 13.5, 178]);
  kit.box(valley, [22, 4, 0.4], 0x23384a, [0, 6, 167.8]);
  const crowdV = kit.crowd(valley, 40, [-26, 150, 26, 162], 0, 21);
  const Hl = Math.max(H(-15, -196), H(15, -196), H(0, -182), H(0, -210)) - 1;
  const mid = new THREE.Group(); scene.add(mid);
  kit.box(mid, [32, 20, 28], 0xd2ccc1, [0, Hl, -196]); kit.box(mid, [34, 1.4, 30], 0x4c4f55, [0, Hl + 20, -196]);
  kit.box(mid, [26, 5, 0.4], 0x23384a, [0, Hl + 9, -181.8]); kit.box(mid, [26, 5, 0.4], 0x23384a, [0, Hl + 9, -210.2]);
  const A1 = V3(0, 12, 168), B1 = V3(0, Hl + 15, -182);
  // first stage towers: on the line or 26 above the ground, then raise until the cabins clear the slope
  const tz = [100, 30, -40, -110];
  const tops = tz.map(z => V3(0, Math.max(lerp(A1.y, B1.y, (A1.z - z) / (A1.z - B1.z)), H(0, z) + 26), z));
  const line1 = [A1, ...tops, B1];
  for (let it = 0; it < 6; it++) for (let i = 0; i < line1.length - 1; i++) for (let u = 0.1; u < 1; u += 0.1) {
    const q = line1[i].clone().lerp(line1[i + 1], u), cl = q.y - Math.max(H(-RO, q.z), H(RO, q.z));
    if (cl < 17) { if (i > 0) line1[i].y += 17 - cl; if (i + 1 < line1.length - 1) line1[i + 1].y += 17 - cl; }
  }
  const towers1 = new THREE.Group(); scene.add(towers1);
  const tw1 = line1.slice(1, -1).map(p => tower(towers1, 0, H(0, p.z) - 1, p.z, p.y - H(0, p.z) + 1.4));
  const rope1 = new THREE.Group(); scene.add(rope1);
  const path1 = [RO, -RO].map(dx => { const pts = line1.map(p => p.clone().setX(dx)); ropes(pts, rope1); return makePath(pts.map(p => p.toArray())); });
  const cab1 = [cabin(0xe04a35), cabin(0xf2b632)];

  // second stage: one span, no towers. SA = mid station back, SB = top station front
  const SAy = Hl + 16, SBp = V3(6, 524, -597), SAG = 24;
  const spanPt = (u, dx = 0) => V3(dx + 6 * u, lerp(SAy, SBp.y, u) - SAG * 4 * u * (1 - u), lerp(-210, SBp.z, u));
  const NSEG = 36, span = new THREE.Group(); scene.add(span);
  const spanRods = [RO, -RO].map(dx => { const pts = []; for (let i = 0; i <= NSEG; i++) pts.push(spanPt(i / NSEG, dx)); return ropes(pts, span); });
  let minClear = 1e9;
  for (let u = 0.02; u < 0.98; u += 0.01) { const p = spanPt(u); minClear = Math.min(minClear, p.y - 11 - Math.max(H(p.x - 4, p.z), H(p.x + 4, p.z))); }
  const cab2 = [cabin(0xe04a35), cabin(0xf2b632)];
  const anchor = kit.box(scene, [10, 12, 9], 0xbab3a8, [6, 511, -601]);

  // top station on the north pinnacle, terrace + mast on the summit
  const topSt = new THREE.Group(); topSt.position.set(6, 512, -610); scene.add(topSt);
  const stMat = kit.mat(0xd8d2c7, { unique: true });
  kit.box(topSt, [24, 18, 28], 0, [0, 0, 0], { material: stMat });
  kit.box(topSt, [12, 7, 0.6], 0x1c2228, [0, 8.5, 13.9]);
  kit.box(topSt, [24, 1, 0.5], 0x8e959c, [0, 18.5, 13.8]); kit.box(topSt, [0.5, 1, 28], 0x8e959c, [11.8, 18.5, 0]);
  kit.box(topSt, [20, 3, 0.4], 0x23384a, [0, 4, 14.1]);
  const icicles = new THREE.Group(); topSt.add(icicles);
  for (let k = 0; k < 14; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.4, 5), kit.mat(0xdff3ff, { roughness: 0.2 })); c.rotation.x = Math.PI; c.position.set(-11 + k * 1.7, -1.3, 14.2); icicles.add(c); }
  const stTourists = []; for (let k = 0; k < 6; k++) stTourists.push(kit.person(topSt, [-8 + k * 2.6, 18, 4 + (k % 2) * 3]));
  const flag = new THREE.Group(); flag.position.set(-10, 18, -10); topSt.add(flag);
  kit.rod(flag, [0, 0, 0], [0, 9, 0], 0.15, 0x8e959c); const flagCloth = kit.box(flag, [4, 2.2, 0.1], 0xe04a35, [2, 6.6, 0]);
  const terrace = new THREE.Group(); terrace.position.set(SPX, TOPY, SPZ); scene.add(terrace);
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(17, 15, 1.4, 18), kit.mat(0xbdb6ab)); slab.position.y = 0.5; slab.castShadow = slab.receiveShadow = true; terrace.add(slab);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.2) continue; kit.box(terrace, [0.18, 1.2, 0.18], 0x6d747b, [Math.cos(a) * 16.6, 1.2, Math.sin(a) * 16.6]); }
  const railTop = new THREE.Mesh(new THREE.TorusGeometry(16.6, 0.12, 4, 48), kit.mat(0x6d747b)); railTop.rotation.x = Math.PI / 2; railTop.position.y = 2.4; terrace.add(railTop);
  const mast = new THREE.Group(); terrace.add(mast);
  for (let k = 0; k < 8; k++) kit.box(mast, [2.4 - k * 0.15, 5.5, 2.4 - k * 0.15], k % 2 ? 0xe04a35 : 0xf4f1ea, [3, 1.2 + k * 5.5, 4]);
  for (const [y, s] of [[14, 1], [26, 0.8], [36, 0.6]]) kit.box(mast, [5 * s, 0.6, 5 * s], 0x8e959c, [3, y, 4]);
  const windsock = kit.box(mast, [0.8, 0.8, 4], 0xff8a2b, [3, 40, 6]);
  const hutE = kit.box(terrace, [9, 5, 7], 0xd8d2c7, [5, 1.2, -6]);
  const hutW = kit.box(terrace, [6, 4.6, 7], 0xd8d2c7, [-11, 1.2, 0]);
  const terTourists = []; for (let k = 0; k < 7; k++) { const a = 0.4 + k * 0.55; terTourists.push(kit.person(terrace, [Math.cos(a) * 11, 1.2, Math.sin(a) * 11])); }

  // glass box on the west edge, steel C-frame bolted to the granite
  const box = new THREE.Group(); scene.add(box);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const BX = 2.7, BY = 3.8, BZ = 3.1;
  const gx = new THREE.Mesh(new THREE.BoxGeometry(BX, BY, BZ), glassM); gx.position.y = BY / 2; box.add(gx);
  const edgeM = kit.mat(0x3a3f45, { metalness: 0.4 });
  for (const [sx, sy, sz, px, py, pz] of [[BX, 0.12, 0.12, 0, 0, BZ / 2], [BX, 0.12, 0.12, 0, 0, -BZ / 2], [BX, 0.12, 0.12, 0, BY, BZ / 2], [BX, 0.12, 0.12, 0, BY, -BZ / 2], [0.12, BY, 0.12, -BX / 2, BY / 2, BZ / 2], [0.12, BY, 0.12, -BX / 2, BY / 2, -BZ / 2], [0.12, 0.12, BZ, -BX / 2, 0, 0], [0.12, 0.12, BZ, -BX / 2, BY, 0]])
    kit.box(box, [sx, sy, sz], 0, [px, py, pz], { material: edgeM, center: true });
  const panes = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, BY - 0.2, BZ - 0.2), new THREE.MeshStandardMaterial({ color: 0x9fd6ee, transparent: true, opacity: 0.55, roughness: 0.05, depthWrite: false })); m.position.set(-BX / 2, BY / 2, 0); box.add(m); return m; });
  const boxPeople = [kit.person(box, [0, 0.05, 0.6]), kit.person(box, [0.3, 0.05, -0.7], 0.85)];
  const BOX_IN = SPX - 12.2, BOX_OUT = SPX - 18.4, BOXY = TOPY + 1.2;
  const cframe = new THREE.Group(); scene.add(cframe);
  for (const dz of [-1.35, 1.35]) {
    kit.rod(cframe, [SPX - 12.6, TOPY - 9, SPZ + dz], [SPX - 12.6, TOPY + 1.2, SPZ + dz], 0.16, 0, { material: edgeM, shadow: true });
    kit.rod(cframe, [SPX - 12.6, TOPY - 8.6, SPZ + dz], [SPX - 19.8, TOPY + 1.0, SPZ + dz], 0.13, 0, { material: edgeM, shadow: true });
    kit.rod(cframe, [SPX - 12.6, TOPY + 1.0, SPZ + dz], [SPX - 19.8, TOPY + 1.0, SPZ + dz], 0.13, 0, { material: edgeM, shadow: true });
  }
  const bolts = [];
  for (let k = 0; k < 6; k++) bolts.push(kit.rod(scene, [SPX - 13.4, TOPY - 8 + (k % 3) * 2.6, SPZ + (k < 3 ? -2.2 : 2.2)], [SPX - 9.5, TOPY - 8 + (k % 3) * 2.6, SPZ + (k < 3 ? -2.2 : 2.2)], 0.22, 0xffc94a, { emissive: 0xffa400, emissiveIntensity: 0.5 }));

  // ======================= rejected ideas: road + rack railway =======================
  const roadPts = [];
  { const legs = 9, xa = -95, xb = -45; let x = -70, z = 168;
    roadPts.push([x, z]); x = xa;
    for (let i = 0; i < legs; i++) { const z1 = 160 - (i + 1) * 33; const xt = i % 2 ? xa : xb; roadPts.push([i % 2 ? xb : xa, 160 - i * 33]); roadPts.push([xt, z1]); }
    roadPts.push([-70, -150]); roadPts.push([-70, -428]); }
  const roadPath = makePath(roadPts.map(([x, z]) => [x, H(x, z) + 1.3, z]));
  const RS = 3, roadN = Math.floor(roadPath.L / RS);
  const roadMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x4a4e54), roadN); roadMesh.receiveShadow = true; scene.add(roadMesh);
  const _o = new THREE.Object3D();
  for (let i = 0; i < roadN; i++) { const a = roadPath.at(i * RS), b = roadPath.at(i * RS + RS); _o.position.copy(a).lerp(b, 0.5); _o.lookAt(b); _o.scale.set(12, 0.5, RS + 0.6); _o.updateMatrix(); roadMesh.setMatrixAt(i, _o.matrix); }
  const RX = 60, railPath = makePath([[RX, H(RX, 168) + 1.2, 168], ...Array.from({ length: 60 }, (_, k) => { const z = 160 - k * 10; return [RX, H(RX, z) + 1.2, z]; }), [RX, H(RX, -428) + 1.2, -428]]);
  const RN = Math.floor(railPath.L / 2.5);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x6b5240), RN), rails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x8e959c, { metalness: 0.5 }), RN * 2);
  for (let i = 0; i < RN; i++) {
    const a = railPath.at(i * 2.5), b = railPath.at(i * 2.5 + 2.5);
    _o.position.copy(a); _o.lookAt(b); _o.scale.set(5, 0.4, 0.8); _o.updateMatrix(); sleepers.setMatrixAt(i, _o.matrix);
    for (const s of [-1.5, 1.5]) { _o.position.copy(a).lerp(b, 0.5); _o.position.x += s; _o.position.y += 0.4; _o.lookAt(b.clone().setX(b.x + s).setY(b.y + 0.4)); _o.scale.set(0.3, 0.35, 2.7); _o.updateMatrix(); rails.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), _o.matrix); }
  }
  scene.add(sleepers, rails);
  const train = new THREE.Group(); scene.add(train);
  for (let k = 0; k < 2; k++) { kit.box(train, [4.4, 4.2, 9], k ? 0xf2b632 : 0xe04a35, [0, 0.6, -k * 9.8]); kit.box(train, [4.5, 1.4, 8.4], 0x23384a, [0, 2.6, -k * 9.8]); }
  const roadCar = kit.car(scene, [0, 0, 0], 0x4f8fd6);

  // ======================= the tower that can't stand (S5) =======================
  const iceT = new THREE.Group(); scene.add(iceT);
  const ITP = V3(-52, H(-52, -540), -540);
  iceT.position.copy(ITP); tower(iceT, 0, 0, 0, 30);
  const chunks = [];
  for (let k = 0; k < 14; k++) chunks.push(kit.box(scene, [1.6, 1.4, 1.6], k % 3 ? 0xeef3f8 : 0x8a837b, [0, 0, 0], { center: true }));

  // ======================= summit construction (S10) + galleries and lift (S11-S12) =======================
  const works = new THREE.Group(); scene.add(works);
  const huts = [kit.box(works, [6, 3.6, 5], 0x8a6a4a, [SPX + 4, TOPY + 0.6, SPZ + 3]), kit.box(works, [5, 3.2, 4.4], 0x7a5a3a, [SPX - 6, TOPY + 0.6, SPZ - 4])];
  const workers = [];
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, r = 7 + (k % 3) * 2.5, g = new THREE.Group();
    kit.person(g, [0, 0, 0]); const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), kit.mat(0xffc94a)); helmet.position.y = 1.62; g.add(helmet);
    g.position.set(SPX + Math.cos(a) * r, TOPY + 1.2, SPZ + Math.sin(a) * r); works.add(g); workers.push(g);
  }
  const basket = new THREE.Group(); scene.add(basket);
  kit.rod(basket, [0, 0, 0], [0, -4, 0], 0.15, 0x333333); kit.box(basket, [3, 2.2, 3], 0x8a6a4a, [0, -6.2, 0]);
  const climber = kit.person(scene, [SPX, TOPY + 16.6, SPZ], 1.6);
  const tunnelMat = kit.mat(0xffa24a, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0.9 });
  const galleries = [
    [[6, 520, -622], [2, 520, -634]], [[2, 520, -634], [-8, 520, -640]], [[2, 520, -634], [6, 521, -648]], [[-8, 520, -640], [-6, 527, -650]],
    [[6, 528, -622], [0, 528, -636]], [[0, 528, -636], [-9, 529, -638]], [[0, 528, -636], [5, 536, -648]], [[-9, 529, -638], [-3, 540, -648]],
  ].map(([a, b]) => kit.rod(scene, a, b, 1.3, 0, { material: tunnelMat }));
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, emissive: 0xffc94a, emissiveIntensity: 0.6, depthWrite: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 42, 10), shaftMat); shaft.position.set(2, 514 + 21, -634); scene.add(shaft);
  const lift = kit.box(scene, [2.6, 3.2, 2.6], 0xe04a35, [2, 514, -634], { emissive: 0xe04a35, emissiveIntensity: 0.4 });
  const dimRod = kit.rod(scene, [9, 514, -634], [9, 556, -634], 0.35, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dimTicks = [514, 556].map(y => kit.box(scene, [3, 0.4, 0.4], 0xffffff, [9, y, -634], { center: true, emissive: 0xffffff, emissiveIntensity: 0.6 }));

  // ======================= Gus =======================
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const GUS_RAIL = V3(17.6, 531.0, -600);
  const GF = V3(SPX + 11.6, TOPY + 2.55, SPZ + 11.8);   // final perch on the terrace rail

  // ======================= blowing snow around the camera =======================
  const SN = 700, rS = rng(99), sb = [];
  for (let i = 0; i < SN; i++) sb.push([rS() * 70, rS() * 70, rS() * 70, 0.6 + rS() * 0.8]);
  const snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }), SN);
  snow.frustumCulled = false; snow.castShadow = false; scene.add(snow);
  const wrap = (v, c, C) => c - C / 2 + ((((v - c + C / 2) % C) + C) % C);
  function snowUpdate(t, cam) {
    const storm = t >= T0(14) && t < T0(15);
    const level = cam.position.y < 190 ? 0 : storm || t >= T0(15) ? 1 : 0.8;
    const n = Math.floor(SN * level); snow.count = n; if (!n) return;
    const wv = storm ? V3(70, -4, 10) : V3(20, -4, 7), len = storm ? 5 : 1.8, C = 70;
    for (let i = 0; i < n; i++) {
      const b = sb[i];
      _o.position.set(wrap(b[0] + wv.x * t * b[3], cam.position.x, C), wrap(b[1] + wv.y * t * b[3], cam.position.y, C), wrap(b[2] + wv.z * t * b[3], cam.position.z, C));
      const near = clamp((_o.position.distanceTo(cam.position) - 3) / 3);
      _o.lookAt(_o.position.clone().add(wv)); _o.scale.set(near + 1e-3, near + 1e-3, len * b[3] * near + 1e-3); _o.updateMatrix(); snow.setMatrixAt(i, _o.matrix);
    }
    snow.instanceMatrix.needsUpdate = true;
  }

  // ======================= labels =======================
  const labels = [], hud = [];
  const L = (text, pos, h, a, b, opts = {}) => { const s = kit.label(scene, text, pos, h, opts); s.userData.home = V3(...pos); s.visible = false; s.name = text; labels.push({ s, a, b, pos: opts.pos }); return s; };
  const HUDL = (text, sx, sy, frac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx, sy, frac, a, b }); return s; };
  const red = { color: '#ff4a2e', stroke: '#ffffff' };
  const w3842 = wordIn(0, /^3/) ?? T0(0) + 4.2;
  L('3,842 m', [SPX, TOPY + 48, SPZ], 36, w3842, T1(0) + 0.12);
  L('≈ 1,000 m', [0, 40, 232], 9, (wordIn(1, /^1/) ?? T0(1) + 1.5) - 0.1, T1(1) + 0.12);
  L('DEAD END', [0, 352, -438], 20, T0(2) + 2.6, T1(2) + 0.12, red);
  L('2,300 m', [0, Hl + 30, -196], 8, (wordIn(4, /^2/) ?? T0(4) + 2) - 0.1, T1(4) + 0.12);
  L('NO FOOTING', [ITP.x, ITP.y + 27, ITP.z + 6], 6, T0(5) + 1.2, T0(5) + 3.0, red);
  const lblKm = L('≈ 2.9 km', [0, 0, 0], 3.2, (wordIn(7, /^3/) ?? T0(7) + 1.4) - 0.1, T0(8));
  L('0 TOWERS', [3, 440, -400], 16, T0(8) + 0.4, T1(8) + 0.12);
  L('30 WORKERS', [SPX, TOPY + 12, SPZ], 4.5, (wordIn(10, /^30/) ?? T0(10) + 0.8) - 0.1, T1(10) + 0.12);
  L('42 m', [16, 548, -634], 6, (wordIn(12, /^42/) ?? T0(12) + 2.5) - 0.1, T1(12) + 0.12);
  const huff = kit.bubble(scene, 'huff... puff...', [0, 0, 0], 2.2); huff.visible = false; huff.name = 'huff';
  L('1,000 m DROP', [SPX - 22, TOPY + 6.5, SPZ], 2.6, (wordIn(15, /^1/) ?? T0(15) + 2.5) - 0.1, T1(15) + 0.12);
  L('3 × 12 mm', [SPX - 19, TOPY + 6.8, SPZ - 1], 1.3, (wordIn(16, /^12/) ?? T0(16) + 1) - 0.1, T1(16) + 0.12);
  HUDL('THIN AIR', -0.45, 0.82, 0.085, T0(14) + 0.1, T1(14) + 0.12);
  HUDL('DEEP COLD', 0.45, 0.82, 0.085, (wordIn(14, /cold/i) ?? T0(14) + 1) - 0.1, T1(14) + 0.12);
  HUDL('HOWLING WIND', 0, 0.45, 0.085, (wordIn(14, /wind/i) ?? T0(14) + 1.8) - 0.1, T1(14) + 0.12);
  HUDL('AIGUILLE DU MIDI', 0, 0.80, 0.085, T0(18) + 0.5, T0(19));
  HUDL('Chamonix · 3,842 m', 0, 0.50, 0.06, T0(18) + 1.0, T0(19));
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.visible = false; next.name = 'next';

  // ======================= helpers =======================
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showIf = (o, c) => { o.visible = c; };
  const cab1Pos = (t, k) => { const n = (t - (T0(3) + 1.3)) / (T1(4) - 0.3 - T0(3) - 1.3); let s = n <= 1 ? clamp(n) : 1 - Math.abs((((n - 1) / 3) + 1) % 2 - 1); if (k) s = 1 - s; const p = path1[k]; return p.at(ease.smooth(clamp(s)) * p.L); };
  function spanU(t) {
    if (t < T0(7)) return 0.02;
    if (t < T1(8)) return lerp(0.03, 0.8, (t - T0(7)) / (T1(8) - T0(7)));
    if (t < T0(13)) return lerp(0.8, 0.84, (t - T1(8)) / (T0(13) - T1(8)));
    if (t < T0(13) + 2.8) return lerp(0.84, 1.0, ease.out((t - T0(13)) / 2.8)) * 0.985;
    if (t < T0(17)) return 0.985;
    return 0.985 - 0.5 * (1 - Math.cos((t - T0(17)) * 0.25)) * 0.48;
  }
  const cabOn = (c, p, on) => { c.visible = on; c.position.copy(p); };

  // ======================= timeline =======================
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.6));
    labels.forEach(l => { l.s.position.copy(l.s.userData.home); const v = t >= l.a && t < l.b; l.s.visible = v; if (v) pop(l.s, t, l.a); });

    // S2: road + rack railway, both stop at the face
    const rejOn = t >= T0(2) && t < T0(3);
    const kr = prog(t, T0(2) + 0.1, D(2) * 0.62, ease.out);
    roadMesh.visible = rejOn; roadMesh.count = Math.max(1, Math.floor(roadN * kr));
    roadCar.visible = rejOn; { const s = Math.max(0, kr * roadPath.L - 6), a = roadPath.at(s), b = roadPath.at(s + 3); roadCar.position.copy(a); roadCar.lookAt(b); roadCar.rotateY(-Math.PI / 2); }
    sleepers.visible = rails.visible = rejOn;
    const kt = prog(t, T0(2) + 0.2, D(2) * 0.62, ease.out), shake = t > T0(2) + 0.2 + D(2) * 0.62 ? Math.sin(t * 40) * 0.08 * (1 - prog(t, T0(2) + D(2) * 0.62 + 0.2, 1.2)) : 0;
    train.visible = rejOn; { const s = Math.max(0, kt * railPath.L - 7), a = railPath.at(s), b = railPath.at(s + 4); train.position.copy(a); train.lookAt(b); train.rotation.z += shake; }
    sleepers.count = Math.max(1, Math.floor(RN * prog(t, T0(2), D(2) * 0.4))); rails.count = sleepers.count * 2;

    // S3-S4: first stage
    const st1 = t >= T0(3);
    valley.visible = mid.visible = st1; if (st1 && t < T0(3) + 1) { const k = prog(t, T0(3), 0.5, ease.back); valley.scale.set(1, Math.max(0.01, k), 1); mid.scale.set(1, Math.max(0.01, k), 1); } else { valley.scale.set(1, 1, 1); mid.scale.set(1, 1, 1); }
    mid.position.y = st1 && t < T0(3) + 1 ? Hl * (1 - mid.scale.y) : 0;
    crowdV.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; });
    towers1.visible = st1;
    tw1.forEach((g, n) => { const k = prog(t, T0(3) + 0.15 + n * 0.22, 0.45, ease.back); g.scale.set(1, Math.max(0.01, k), 1); g.visible = st1 && k > 0.01; });
    rope1.visible = t >= T0(3) + 1.0;
    rope1.children.forEach((r, n) => kit.growRod(r, clamp((t - T0(3) - 1.0) * 4 - (n % 5) * 0.4)));
    cab1.forEach((c, k) => cabOn(c, cab1Pos(t, k), t >= T0(3) + 1.2 && t < T0(5) || (t >= T0(17) && t < END + 1)));

    // S5: the tower slides off the ice face
    const itOn = t >= T0(5) && t < T0(6);
    iceT.visible = itOn; if (itOn) {
      const k = prog(t, T0(5) + 0.2, 0.45, ease.back); iceT.scale.set(1, Math.max(0.01, k), 1);
      const f = prog(t, T0(5) + 1.5, 2.0, ease.in);
      iceT.rotation.set(f * 1.25, 0, f * 0.3); iceT.position.set(ITP.x - f * 6, ITP.y - f * 26, ITP.z + f * 30);
    }
    chunks.forEach((c, n) => { const ta = T0(5) + 1.5 + n * 0.08, k = clamp((t - ta) / 1.8); c.visible = itOn && t > ta; c.position.set(ITP.x - 6 + (n % 5) * 3, ITP.y + 2 - 60 * k * k, ITP.z + 4 + k * (20 + n * 2)); c.rotation.set(t * 3 + n, t * 2, 0); });

    // S6-S8: the span
    const spOn = t >= T0(6) + 0.2;
    span.visible = spOn;
    const ks = prog(t, T0(6) + 0.2, D(6) * 0.8, ease.inOut);
    spanRods.forEach(rods => rods.forEach((r, i) => kit.growRod(r, clamp(ks * NSEG - i))));
    anchor.visible = t >= T0(6) && t < T0(10) + 1.4;
    const u = spanU(t);
    cabOn(cab2[0], spanPt(u, RO), t >= T0(7));
    cabOn(cab2[1], spanPt(1 - u, -RO), t >= T0(7));
    if (t >= T0(7)) { const p = spanPt(u, RO); lblKm.userData.home.set(p.x + 3, p.y + 3.5, p.z); lblKm.position.copy(lblKm.userData.home); }

    // S9-S10: bare needle -> builders arrive
    climber.visible = t >= T0(9) && t < T0(10) + 0.8; climber.rotation.z = Math.sin(t * 3) * 0.12;
    const tipK = 1 - prog(t, T0(10) + 0.6, 0.6, ease.in);
    tip.visible = tipK > 0.01; tip.scale.set(1, Math.max(0.01, tipK), 1); tip.position.y = TOPY - 1 + 9 * tipK;
    const built = t >= T0(10) + 0.9;
    works.visible = t >= T0(10) && t < T0(11);
    workers.forEach((w, n) => { pop(w, t, T0(10) + 0.2 + n * 0.08, 0.3); w.position.y = TOPY + 1.2 + Math.abs(Math.sin(t * 6 + n)) * 0.25; w.rotation.y = t * (n % 2 ? 1.5 : -1.2) + n; });
    huts.forEach((h, n) => pop(h, t, T0(10) + 0.4 + n * 0.3, 0.4));
    basket.visible = t >= T0(10) && t < T0(11);
    if (basket.visible) basket.position.copy(spanPt(0.86 + 0.14 * (((t - T0(10)) / 1.5) % 1), 0));
    terrace.visible = built; if (built) { const k = prog(t, T0(10) + 0.9, 0.5, ease.back); terrace.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); }
    mast.scale.y = Math.max(0.01, prog(t, T0(10) + 1.4, 0.9, ease.out));
    topSt.visible = t >= T0(10) + 1.1; topSt.scale.set(1, Math.max(0.01, prog(t, T0(10) + 1.1, 0.8, ease.back)), 1);
    hutE.visible = hutW.visible = built;
    terTourists.forEach((p, n) => { p.visible = t >= T0(13); p.position.y = 1.2 + Math.abs(Math.sin(t * 5 + n)) * 0.08; });
    stTourists.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(15); });

    // S11-S12: cutaway from outside
    const cx = t >= T0(11) && t < T0(13) ? prog(t, T0(11), 0.5) : 0;
    if (spMat.transparent !== cx > 0) { spMat.needsUpdate = true; stMat.needsUpdate = true; }
    spMat.transparent = cx > 0; spMat.opacity = 1 - 0.72 * cx; spMat.depthWrite = cx < 0.5;
    stMat.transparent = cx > 0; stMat.opacity = 1 - 0.7 * cx; stMat.depthWrite = cx < 0.5;
    const kg = prog(t, T0(11) + 0.4, D(11) * 0.8, ease.out);
    galleries.forEach((g, n) => kit.growRod(g, cx > 0.3 ? clamp(kg * 3 - (n % 4) * 0.6) : 0));
    tunnelMat.emissiveIntensity = 0.7 + 0.4 * Math.sin(t * 6);
    const shOn = t >= T0(12) && t < T0(13);
    shaft.visible = shOn; shaft.scale.y = Math.max(0.01, prog(t, T0(12) + 0.2, 0.6, ease.out)); shaft.position.y = 514 + 21 * shaft.scale.y;
    lift.visible = shOn; lift.position.y = 514 + 38.5 * prog(t, T0(12) + 0.8, D(12) - 1.0, ease.inOut);
    kit.growRod(dimRod, shOn ? prog(t, T0(12) + 1.2, 0.8, ease.out) : 0); dimTicks.forEach(d => (d.visible = shOn && t > T0(12) + 1.2));

    // S13: Gus races the cabin, lands gasping on the station roof rail
    let gOn = false;
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; const c = spanPt(u, RO), k = prog(t, T0(13) + 2.2, 0.8, ease.inOut);
      const fly = c.clone().add(V3(6.5, -6 + Math.sin(t * 9) * 0.6, 3));
      gus.position.copy(fly.lerp(GUS_RAIL, k)); gus.rotation.set(0, Math.PI / 2 + 0.2 - k * 1.2, 0);
      const land = t > T0(13) + 3.0; gus.userData.flap(t * (land ? 0 : 1.4), !land);
      const heave = land ? 1 + 0.09 * Math.sin(t * 16) : 1; gus.scale.set(1.3, 1.3 * heave, 1.3);
    } else if (t >= T0(19)) {
      gOn = true; gus.position.copy(GF); gus.rotation.set(0, 0.67 + Math.sin(t * 2.2) * 0.06, 0); gus.userData.flap(t, false); gus.scale.setScalar(1.3);
    } else gus.scale.setScalar(1.3);
    gus.visible = gOn;
    const hOn = t >= T0(13) + 3.1 && t < T0(14);
    huff.visible = hOn; if (hOn) { huff.position.copy(GUS_RAIL).add(V3(0.6, 2.4, 0.8)); pop(huff, t, T0(13) + 3.1); }

    // S14: wind, cold
    const storm = t >= T0(14) && t < T0(15);
    flagCloth.rotation.y = Math.sin(t * (storm ? 22 : 5)) * (storm ? 0.5 : 0.2);
    windsock.rotation.y = Math.sin(t * (storm ? 15 : 3)) * 0.4; icicles.visible = t >= T0(14) + 0.6;
    icicles.children.forEach((c, n) => { const k = prog(t, T0(14) + 0.6 + n * 0.06, 0.3, ease.back); c.scale.set(1, Math.max(0.01, k), 1); });

    // S15-S17: glass box
    const bOn = t >= T0(15);
    box.visible = cframe.visible = bOn;
    const slide = prog(t, T0(15) + 0.5, 1.6, ease.out);
    box.position.set(lerp(BOX_IN, BOX_OUT, slide), BOXY, SPZ);
    const ex = prog(t, T0(16) + 0.2, 0.9, ease.out) * (1 - prog(t, T0(16) + 2.8, 0.8, ease.inOut));
    panes.forEach((p, k) => { p.position.x = -BX / 2 - k * ex * 1.1; p.visible = t >= T0(16) && t < T0(17); });
    cframe.scale.set(1, 1, 1);
    bolts.forEach((b, n) => kit.growRod(b, t >= T0(16) ? prog(t, T0(16) + 1.2 + n * 0.15, 0.4, ease.out) : (bOn ? 1 : 0)));
    boxPeople.forEach((p, n) => { const k = prog(t, T0(17) + 0.3 + n * 0.5, 1.4, ease.inOut); p.visible = t >= T0(17); p.position.x = lerp(6, n ? 0.3 : -0.2, k); p.position.y = 0.05 + Math.abs(Math.sin(t * 8 + n)) * 0.08 * (k < 1); });
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  const top = V3(SPX, TOPY + 10, SPZ);
  // S0 hook: skim the rooftops and forest, then rise to the needle
  const hook = new THREE.CatmullRomCurve3([V3(70, 22, 430), V3(52, 24, 340), V3(40, 30, 240), V3(34, 66, 130), V3(34, 150, 20), V3(40, 256, -100), V3(48, 318, -250), V3(56, 410, -370), V3(62, 462, -440)]);
  dir.follow(0, (t, u) => {
    const k = 0.55 * u + 0.45 * u * u;
    const pos = hook.getPointAt(clamp(k)), ahead = hook.getPointAt(clamp(k + 0.08)).add(V3(-6, -16, 0));
    return { pos: pos.toArray(), look: ahead.lerp(top, sm((u - 0.3) / 0.55)).toArray() };
  });
  // S1 town street
  dir.add({ t0: T0(1), from: { pos: [-4, 6, 352], look: [0, 40, 180] }, to: { pos: [4, 12, 316], look: [0, 70, 120] }, push: 0.05, drift: 0.12 });
  // S2 road + rail up to the wall
  dir.add({ t0: T0(2), from: { pos: [8, 140, 250], look: [0, 175, -60] }, to: { pos: [0, 312, -225], look: [0, 330, -440] }, ease: ease.linear, push: 0, drift: 0.1 });
  // S3-S4 towers pop, follow the cabin up to the mid station
  dir.follow(T0(3), t => {
    const c = cab1Pos(t, 0), k = sm((t - T0(3)) / 1.6);
    const wide = V3(70, 40, 230), near = c.clone().add(V3(42, 4, 18));
    const pos = wide.lerp(near, k), look = V3(0, 120, 0).lerp(c.clone().add(V3(0, -6, -24)), k);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S5 tower on the ice
  dir.add({ t0: T0(5), from: { pos: [ITP.x + 62, ITP.y + 22, ITP.z + 58], look: [ITP.x, ITP.y + 10, ITP.z] }, to: { pos: [ITP.x + 44, ITP.y + 8, ITP.z + 52], look: [ITP.x - 3, ITP.y - 4, ITP.z + 14] }, push: 0.05 });
  // S6 rope leaps the gap; camera rides behind the growing tip
  dir.follow(T0(6), t => {
    const k = prog(t, T0(6) + 0.2, D(6) * 0.8, ease.inOut), tipU = Math.max(0.05, k);
    const pos = spanPt(Math.max(0, tipU - 0.22)).add(V3(34, 30, 40)), look = spanPt(tipU).lerp(top, 0.25 * k);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S7-S8 ride alongside the cabin, then pull wide to see the whole span
  dir.follow(T0(7), t => {
    const c = spanPt(spanU(t), RO), k = sm((t - T0(8) + 0.4) / 3.2);
    const near = c.clone().add(V3(26, 3, 14)), far = V3(300, 420, -300);
    const pos = near.lerp(far, k), look = c.clone().add(V3(0, -2, -12)).lerp(V3(0, 390, -410), k);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S9-S10 orbit the bare needle; builders arrive
  dir.add({ t0: T0(9), orbit: { center: [SPX, TOPY - 6, SPZ], radius: 36, radius2: 44, height: -34, height2: 16, a0: 0.45, a1: -1.25, lookY: 10 }, push: 0, drift: 0 });
  // S11-S12 cutaway, camera outside
  dir.add({ t0: T0(11), orbit: { center: [2, 512, -632], radius: 92, radius2: 78, height: 30, height2: 18, a0: 1.05, a1: 1.75, lookY: 22 }, push: 0, drift: 0 });
  // S13 Gus races the cabin
  dir.follow(T0(13), (t, uu) => {
    const c = spanPt(spanU(t), RO), k = sm(uu * 1.25 - 0.35);
    const pos = c.clone().add(V3(22, 2, 22)).lerp(V3(23.5, 533.5, -594), k), look = c.clone().add(V3(3, -6, 0)).lerp(GUS_RAIL.clone().add(V3(-4, 0, -2)), k);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S14 wind on the station
  dir.add({ t0: T0(14), from: { pos: [56, 548, -566], look: [6, 530, -612] }, to: { pos: [38, 540, -580], look: [4, 532, -618] }, push: 0.04 });
  // S15 the box slides out over the drop
  dir.add({ t0: T0(15), from: { pos: [SPX - 44, TOPY + 17, SPZ + 26], look: [SPX - 18, TOPY + 0, SPZ] }, to: { pos: [SPX - 31, TOPY + 9, SPZ + 14], look: [SPX - 18, TOPY + 0.5, SPZ] }, push: 0.05 });
  // S16-S17 glass layers, then from below as tourists step in
  dir.follow(T0(16), t => {
    const k1 = clamp((t - T0(16)) / (T0(17) - T0(16))), k2 = clamp((t - T0(17)) / (T0(18) - T0(17)));
    const P0 = V3(SPX - 33, TOPY + 7, SPZ + 15), P1 = V3(SPX - 28, TOPY + 3, SPZ - 7), P2 = V3(SPX - 27, TOPY - 3.5, SPZ + 9);
    const pos = t < T0(17) ? P0.lerp(P1, k1) : P1.clone().lerp(P2, ease.smooth(k2) * 0.8 + k2 * 0.2);
    const look = V3(SPX - 18, TOPY + 2.2, SPZ).lerp(V3(SPX - 17, TOPY + 2.5, SPZ), k2);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S18 golden hero orbit
  dir.add({ t0: T0(18), orbit: { center: [SPX, 470, SPZ + 40], radius: 250, radius2: 185, height: 110, height2: 85, a0: 0.75, a1: 0.05, lookY: 62 }, push: 0, drift: 0 });
  // S19 push toward Gus on the rail, Gus held at ~72% of the frame height
  const gOut = V3(0.62, 0.0, 0.78).normalize();
  dir.follow(T0(19), (t, uu) => {
    const d = lerp(18, 14.5, uu), a = 0.5 * (uu - 0.5);
    const out = gOut.clone().applyAxisAngle(V3(0, 1, 0), a);
    const gc = GF.clone().add(V3(0, 0.95, 0));
    const pos = gc.clone().addScaledVector(out, d).add(V3(0, d * 0.16, 0));
    const look = gc.clone().add(V3(0, 0.215 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  // punches on the punchlines and the numbers (not in the last shot)
  dir.punch([wordIn(0, /^3/), wordIn(1, /^1/), T0(2) + 2.6, wordIn(4, /^2/), T0(6), wordIn(7, /^3/), wordIn(10, /^30/), wordIn(12, /^42/), T0(13) + 3.0, wordIn(15, /^1/), wordIn(16, /^12/), T0(18) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: snow, sun follows the camera, labels out of the caption band, HUD overlays, Gus's bubble
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    snowUpdate(t, cam);
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 110), g = prog(t, T0(18) - 0.2, 1.6);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(150 + 60 * g, 260 - 150 * g, 170));
    labels.forEach(l => { if (l.s.visible) avoidBand(cam, l.s, 0.40, 0.60); });
    if (huff.visible) avoidBand(cam, huff, 0.40, 0.60);
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.4, ease.back) : 0));
    if (t >= T0(19) + 0.35) {
      // bubble just right of Gus's head, bottom edge at ~71% of the frame height
      _h.set(0.68 * 1.3, 1.3 * 1.3, 0).applyEuler(gus.rotation).add(gus.position).project(cam);
      placeHud(next, cam, _h.x + 0.08, Math.min(_h.y + 0.02, -0.42), 0.10, prog(t, T0(19) + 0.35, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position.array; if (a.some(Number.isNaN)) console.error('NANGEO', o.type, o.name, o.parent && o.parent.type); if (o.isInstancedMesh && o.instanceMatrix.array.some(Number.isNaN)) console.error('NANINST', o.count); if ([o.position.x, o.position.y, o.position.z, o.quaternion.x, o.scale.x, o.scale.y].some(Number.isNaN)) console.error('NANXF', o.type, o.userData.len, o.parent && o.parent.type); });
  // all overlays draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------- self checks (logged to stderr) ----------
  const update = t => updaters.forEach(f => f(t));
  console.error(`aiguille: span min cabin clearance ${minClear.toFixed(1)}, first-stage line ${line1.map(p => p.y.toFixed(0)).join('/')}`);
  const bad = [];
  for (let t = 0; t < END; t += 0.1) {
    update(t); dir.apply(t); const p = camera.position;
    if (p.y < H(p.x, p.z) + 5) bad.push(`terrain@${t.toFixed(1)}`);
    if (p.y > 300 && p.y < TOPY + 20 && Math.hypot(p.x - SPX, p.z - SPZ) < spireR(Math.min(p.y, TOPY)) * 1.3 + 3) bad.push(`spire@${t.toFixed(1)}`);
    if (Math.abs(p.x - 6) < 16 && p.y > 505 && p.y < 534 && p.z > -628 && p.z < -592) bad.push(`station@${t.toFixed(1)}`);
    if (t > T0(19)) { gus.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gus); const c = [];
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) c.push(V3(x, y, z).project(camera));
      const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
      if (Math.abs(t - T0(19) - 0.1) < 0.05 || t + 0.1 >= END) console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}%`); }
  }
  console.error(bad.length ? `CLIPCHECK ${bad.length}: ${bad.slice(0, 40).join(' ')}` : 'CLIPCHECK ok');
  checkLabels(scene, camera, update, dir, 0, END, 0.2);

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  labels.forEach(l => sfx.push({ t: l.a, type: 'pop' }));
  sfx.push({ t: T0(2) + 2.6, type: 'thud' }, { t: T0(5) + 1.5, type: 'thud' }, { t: T0(6) + 0.2 + D(6) * 0.8, type: 'ding' }, { t: T0(13) + 3.1, type: 'pop' }, { t: T0(16) + 1.2, type: 'thud' }, { t: T0(18) + 0.5, type: 'ding' }, { t: T0(19) + 0.35, type: 'pop' });
  return { director: dir, update, sfx };
}

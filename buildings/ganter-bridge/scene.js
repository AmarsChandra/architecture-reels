// Ganter Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Deck top y = 0. Valley along Z, bridge along X. North (Brig) = -X, south (creeping slope) = +X.
import { HALF, MAIN, R, PYL, PIERS, center, frame, roadPoint, ROAD_DIR, ABUT, height, sm, terrain, conifers, peaks, chalet, trapWall, withFollow } from './lib.js';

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
  scene.fog.near = 420; scene.fog.far = 1900;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const V3 = (a) => new THREE.Vector3(...a);

  // ---------------- world: valley, stream, forest, peaks, pass road, hamlets ----------------
  terrain(scene);
  peaks(scene, 7);
  const FLOOR = -140;
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(8, 2600, 1, 200), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = -p.getY(i); const xc0 = 12 * Math.sin(z / 150) * sm(0, 150, Math.abs(z)); p.setX(i, p.getX(i) + xc0); p.setZ(i, height(xc0, z) + 0.6); } riv.geometry.computeVertexNormals(); }
  const flecks = [];
  for (let n = 0; n < 80; n++) { const m = kit.box(scene, [0.9, 0.12, 0.5], 0xeaf6fb, [0, 0, 0]); m.castShadow = false; flecks.push({ m, z0: (n * 37) % 500 - 250, dx: ((n * 13) % 7 - 3) * 0.8 }); }
  on(t => flecks.forEach(f => { const z = -250 + (((f.z0 + 250) + t * 7) % 500); const xc0 = 12 * Math.sin(z / 150) * sm(0, 150, Math.abs(z)); f.m.position.set(xc0 + f.dx, height(xc0, z) + 0.75, z); }));

  // pass road beyond both abutments
  const roadMat = kit.mat(0x5b6066), lineMat = kit.mat(0xf4f1ea);
  const rdRot = -Math.atan2(ROAD_DIR[1], ROAD_DIR[0]);
  for (const sd of [-1, 1]) for (let u = 0; u < 400; u += 4) {
    const [x, z] = roadPoint(sd, u + 2), y = Math.max(height(x, z), -0.4);
    const m = kit.box(scene, [4.4, 0.6, 8.4], 0, [x, y - 0.5, z], { material: roadMat }); m.rotation.y = rdRot;
    if ((u / 4) % 2 === 0) { const l = kit.box(scene, [2.2, 0.62, 0.25], 0, [x, y - 0.5, z], { material: lineMat }); l.rotation.y = rdRot; }
  }
  const rv = rng(21);
  for (const sd of [-1, 1]) for (let u = 70; u < 380; u += 34) for (const side of [-1, 1]) {
    if (rv() > 0.55) continue;
    const [x0, z0] = roadPoint(sd, u), off = side * (20 + rv() * 26);
    const x = x0 + off * -ROAD_DIR[1] * sd, z = z0 + off * ROAD_DIR[0] * sd;
    chalet(kit, scene, [x, height(x, z) + 0.8, z], 8 + rv() * 4, 7 + rv() * 3, rdRot + (rv() - 0.5) * 0.5);
  }
  // distance to the (final, curved) bridge line, sampled
  const linePts = []; for (let s = -HALF; s <= HALF; s += 4) linePts.push(center(s, 1));
  const nearLine = (x, z, r) => linePts.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
  const nearRoad = (x, z, r) => { for (const sd of [-1, 1]) { const ax = sd * ABUT[0], az = sd * ABUT[1], dx = sd * ROAD_DIR[0], dz = sd * ROAD_DIR[1]; const u = (x - ax) * dx + (z - az) * dz; if (u > -8 && u < 420 && Math.abs(-(x - ax) * dz + (z - az) * dx) < r) return true; } return false; };
  const trees = [], rt = rng(9);
  for (let x = -720; x < 720; x += 6) for (let z = -720; z < 720; z += 6) {
    const jx = x + rt() * 5, jz = z + rt() * 5;
    if (nearLine(jx, jz, 13) || PIERS.some(ps => { const [px, pz] = center(ps, 1); return (px - jx) ** 2 + (pz - jz) ** 2 < 24 * 24; }) || nearRoad(jx, jz, 9) || (Math.abs(jz) < 12 && Math.abs(jx) > 240)) continue;
    const y = height(jx, jz), sl = Math.abs(height(jx + 2, jz) - height(jx - 2, jz)) + Math.abs(height(jx, jz + 2) - height(jx, jz - 2));
    if (sl > 3.4 || y > 150) continue;
    if (rt() > (nearRoad(jx, jz, 30) ? 0.6 : 0.32)) continue;
    trees.push([jx, y, jz, 1.5 + rt() * 1.4]);
  }
  conifers(scene, trees);

  // hook: cars queue on the north road and stop at the valley edge; people at the edge
  const roadXZ = u => roadPoint(-1, u);
  const roadY = (x, z) => Math.max(height(x, z), -0.4) + 0.1;
  const carRot = -Math.atan2(ROAD_DIR[1], ROAD_DIR[0]);           // driving toward the bridge (north road, u decreasing)
  const nrm = [-ROAD_DIR[1], ROAD_DIR[0]];
  const waitCars = [5, 12, 19, 26, 33].map((u, n) => ({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], carRot), u, lane: -2.1 }));
  const barrier = new THREE.Group(); scene.add(barrier);
  for (let k = 0; k < 5; k++) kit.box(barrier, [0.5, 0.9, 1.6], k % 2 ? 0xffffff : 0xe8402f, [0, 0, (k - 2) * 1.6]);
  { const [x, z] = roadXZ(1.2); barrier.position.set(x, roadY(x, z), z); barrier.rotation.y = rdRot; }
  const edgeCrowd = [];
  for (let n = 0; n < 12; n++) { const u = 0.5 + (n % 4) * 1.3, l = -6 - Math.floor(n / 4) * 1.5 - (n % 3) * 0.4; const [x0, z0] = roadXZ(u); const x = x0 + nrm[0] * l * -1, z = z0 + nrm[1] * l * -1; edgeCrowd.push(kit.person(scene, [x, roadY(x, z), z])); }

  // ---------------- the bridge (segments along the centre line) ----------------
  const NSEG = 170, SEGL = 2 * HALF / NSEG;
  const SUP = [-HALF, ...PIERS, HALF];
  const depth = s => {
    let d = 3.0;
    for (const p of [-MAIN, MAIN]) d += 6.2 * Math.max(0, 1 - Math.abs(s - p) / 62) ** 2;
    for (const p of PIERS.filter(p => Math.abs(p) !== MAIN)) d += 1.6 * Math.max(0, 1 - Math.abs(s - p) / 24) ** 2;
    return d;
  };
  const concrete = kit.mat(0xd9d4cb), girderMat = kit.mat(0xcbc4b8), asphalt = kit.mat(0x5b6066);
  const wallMat = kit.mat(0xe4dfd6, { unique: true, transparent: true, opacity: 1 });
  const bridge = new THREE.Group(); scene.add(bridge);
  const segs = [];
  const SAILL = 75;
  for (let i = 0; i < NSEG; i++) {
    const s0 = -HALF + i * SEGL, s1 = s0 + SEGL, s = (s0 + s1) / 2, d = depth(s);
    const g = new THREE.Group(); bridge.add(g);
    const meshes = [];
    meshes.push(kit.box(g, [SEGL + 0.06, 0.6, 10], 0, [0, -0.6, 0], { material: concrete }));
    meshes.push(kit.box(g, [SEGL + 0.06, 0.08, 8.6], 0, [0, -0.02, 0], { material: asphalt }));
    meshes.push(kit.box(g, [SEGL + 0.06, d - 0.6, 6.4], 0, [0, -d, 0], { material: girderMat }));
    const walls = [];
    let sailT = null;
    for (const tp of [-MAIN, MAIN]) if (Math.max(Math.abs(s0 - tp), Math.abs(s1 - tp)) < SAILL + SEGL) sailT = tp;
    for (const sd of [-1, 1]) {
      if (sailT !== null) {
        const h0 = PYL * Math.max(0, 1 - Math.abs(s0 - sailT) / SAILL), h1 = PYL * Math.max(0, 1 - Math.abs(s1 - sailT) / SAILL);
        if (h0 + h1 > 0.05) {
          const w = new THREE.Mesh(trapWall(SEGL + 0.04, Math.max(h0, 0.9), Math.max(h1, 0.9), 0.7), wallMat); w.castShadow = w.receiveShadow = true;
          w.position.set(0, 0, sd * 4.75); g.add(w); walls.push(w); continue;
        }
      }
      meshes.push(kit.box(g, [SEGL + 0.04, 1.0, 0.3], 0xe9e5dc, [0, 0, sd * 4.85]));
    }
    // growth source: nearest support
    let k = 0; for (let j = 0; j < SUP.length; j++) if (Math.abs(s - SUP[j]) < Math.abs(s - SUP[k])) k = j;
    const left = k > 0 ? SUP[k] - SUP[k - 1] : 1e9, right = k < SUP.length - 1 ? SUP[k + 1] - SUP[k] : 1e9;
    const half = (s < SUP[k] ? left : right) / 2;
    segs.push({ g, s, s0, s1, d, meshes, walls, src: SUP[k], frac: Math.abs(s - SUP[k]) / half, dip: 0 });
  }
  // pylons at the two towers (straight main span: same in both states)
  const pylons = [];
  for (const tp of [-MAIN, MAIN]) {
    const g = new THREE.Group(); g.position.set(tp, 0, 0); scene.add(g);
    for (const sd of [-1, 1]) kit.box(g, [3.2, PYL, 1.1], 0, [0, 0, sd * 4.75], { material: concrete });
    kit.box(g, [3.2, 3.2, 10.6], 0, [0, PYL - 3.2, 0], { material: concrete });
    pylons.push(g);
  }
  // piers (tapered, top at deck underside) + footings, bearings, anchors
  const pierGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0);
  { const p = pierGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.5) { p.setX(i, p.getX(i) * 1.35); p.setZ(i, p.getZ(i) * 1.25); } pierGeo.computeVertexNormals(); }
  const pierMat = kit.mat(0xd2ccc1);
  const piers = PIERS.map((ps, n) => {
    const g = new THREE.Group(); g.rotation.order = 'YXZ'; scene.add(g);
    const m = new THREE.Mesh(pierGeo, pierMat); m.castShadow = m.receiveShadow = true; g.add(m);
    const thick = Math.abs(ps) === MAIN ? 7 : 4.5;
    const foot = kit.box(scene, [thick + 8, 2.5, 16], 0xbfb8ab, [0, 0, 0], { center: true });
    const bear = n >= 3 ? kit.box(scene, [thick + 3, 1.3, 13.5], 0xf2a33a, [0, 0, 0], { center: true, unique: true, emissive: 0xff8a00, emissiveIntensity: 0 }) : null;
    return { s: ps, g, m, thick, foot, bear, n, h: 1, base: new THREE.Vector3() };
  });
  const anchorMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const anchors = [];
  piers.slice(0, 3).forEach(pr => {
    const f = frame(pr.s, 1), [x, z] = center(pr.s, 1), gy = height(x, z);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ox = a * (pr.thick / 2 + 3) * f.dx + b * 7 * f.nx, oz = a * (pr.thick / 2 + 3) * f.dz + b * 7 * f.nz;
      const ex = x + ox * 2.6, ez = z + oz * 2.6;
      anchors.push(kit.rod(scene, [x + ox, gy + 1.2, z + oz], [ex, height(ex, ez) - 1, ez], 0.9, 0, { material: anchorMat }));
    }
  });
  anchors.forEach(a => (a.visible = false));

  // naive stays: steel cable fans (straight bridge only)
  const cableMat = kit.mat(P.steel, { unique: true, metalness: 0.3, roughness: 0.5, emissive: 0x000000 });
  const cables = [];
  for (const tp of [-MAIN, MAIN]) for (const sd of [-1, 1]) for (const dir of [-1, 1]) for (let j = 0; j < 7; j++) {
    cables.push(kit.rod(scene, [tp, PYL - 0.6 - j * 0.65, sd * 4.75], [tp + dir * (12 + j * 9.4), 0.9, sd * 4.75], 0.2, 0, { material: cableMat }));
  }

  // ---------------- props for the beats ----------------
  // snow (S2-S3)
  const FLAKES = 700, snow = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), FLAKES);
  snow.frustumCulled = false; scene.add(snow);
  const fl = []; { const r = rng(31); for (let n = 0; n < FLAKES; n++) fl.push([r() * 70, r() * 40, r() * 50, r() * 6]); }
  const _M = new THREE.Matrix4();
  // labels
  const lblRust = kit.label(scene, 'CORROSION', [MAIN + 8, PYL + 7, 4.75], 3.2, { color: '#ffb199' });
  const lblSails = kit.label(scene, 'CONCRETE SAILS', [MAIN + 10, PYL + 11, 0], 5);
  const lblMiss = [1].map(sd => kit.label(scene, '✗', [sd * HALF - 4, 30, 0], 30, { color: '#ff4a2e', stroke: '#ffffff' }));
  const lblR = (() => { const [x, z] = center(165, 1); return kit.label(scene, 'R = 200 m', [x, 60, z], 38); })();
  const lblMain = kit.label(scene, '174 m', [0, 33, 0], 9);
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dim174 = [kit.rod(scene, [-MAIN, 27, 0], [MAIN, 27, 0], 0.35, 0, { material: dimMat }), kit.rod(scene, [-MAIN, 23, 0], [-MAIN, 31, 0], 0.35, 0, { material: dimMat }), kit.rod(scene, [MAIN, 23, 0], [MAIN, 31, 0], 0.35, 0, { material: dimMat })];
  const lblLock = kit.label(scene, 'LOCKED IN ROCK', [0, 0, 0], 6);
  const lblSlide = kit.label(scene, 'SLIDING BEARINGS', [0, 0, 0], 6);
  const lbl105 = kit.label(scene, '105 mm', [0, 0, 0], 15, { color: '#ffd27a' });
  const lbl150 = kit.label(scene, '150 m', [0, 0, 0], 14);
  const bubShoo = kit.bubble(scene, 'Shoo!', [0, 0, 0], 3.0);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  [lblRust, lblSails, ...lblMiss, lblR, lblMain, ...dim174, lblLock, lblSlide, lbl105, lbl150, bubShoo, bubNext].forEach(o => (o.visible = false));
  // titles ride with the camera (top of frame, clear of the caption band)
  scene.add(camera);
  const title = kit.label(camera, 'GANTER BRIDGE', [0, 3.05, -10], 1.35);
  const sub = kit.label(camera, 'Ried-Brig · Switzerland · 1980', [0, 2.05, -10], 0.62);
  title.visible = sub.visible = false;

  // creep arrows + sliding boulders on the south slope (S9-S10)
  const arrowGeo = new THREE.ConeGeometry(2.6, 7, 8).rotateZ(Math.PI / 2);     // points -X (downhill on the south side)
  const arrowMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.45 });
  const arrows = [];
  for (const x of [120, 150, 180, 210, 240]) for (const z of [-30, 10, 70, 110]) { if (nearLine(x, z, 16)) continue; const m = new THREE.Mesh(arrowGeo, arrowMat); m.castShadow = true; scene.add(m); arrows.push({ m, x, z }); }
  const boulders = [];
  { const r = rng(12); for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6 + r() * 1.6, 0), kit.mat(0x8a8276)); m.castShadow = true; scene.add(m); boulders.push({ m, x: 150 + r() * 90, z: 20 + r() * 80, ph: r() }); } }

  // surveyors + laser lines (S12)
  const surv = new THREE.Group(); scene.add(surv);
  const laserMat = kit.mat(0xff3b2e, { unique: true, emissive: 0xff3b2e, emissiveIntensity: 1 });
  const lasers = [];
  const tripods = [[-12, 62], [6, 74], [24, 60]].map(([x, z], n) => {
    const y = height(x, z);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; kit.rod(surv, [x + Math.cos(a) * 0.7, y, z + Math.sin(a) * 0.7], [x, y + 1.5, z], 0.05, 0x333333); }
    kit.box(surv, [0.5, 0.35, 0.35], 0xf2c14e, [x, y + 1.5, z]);
    kit.person(surv, [x - 0.9, y, z + 0.6]);
    return [x, y + 1.7, z];
  });
  const survTargets = [3, 4, 2];
  surv.visible = false;

  // tiny people at the foot of P3 (scale beat S13)
  const p3 = center(-MAIN, 1), p3y = height(p3[0], p3[1]);
  const footCrowd = kit.crowd(scene, 9, [p3[0] + 8, 10, p3[0] + 22, 22], 0, 5);
  footCrowd.forEach(p => { p.position.y = height(p.position.x, p.position.z); p.visible = false; });
  const dim150 = [kit.rod(scene, [p3[0] - 7, p3y + 1, 14], [p3[0] - 7, PYL, 14], 0.5, 0, { material: dimMat }), kit.rod(scene, [p3[0] - 10, p3y + 1, 14], [p3[0] - 4, p3y + 1, 14], 0.5, 0, { material: dimMat }), kit.rod(scene, [p3[0] - 10, PYL, 14], [p3[0] - 4, PYL, 14], 0.5, 0, { material: dimMat })];
  dim150.forEach(o => (o.visible = false));

  // form travellers at the growing tips + crew + Gus
  const travellers = [];
  for (let j = 0; j < SUP.length; j++) for (const dir of [-1, 1]) {
    if ((j === 0 && dir < 0) || (j === SUP.length - 1 && dir > 0)) continue;
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6, 0.5, 11], 0xf2b632, [0, 4.2, 0]);
    for (const sd of [-1, 1]) { kit.box(g, [0.5, 4.2, 0.5], 0xf2b632, [-2.5, 0, sd * 5.2]); kit.box(g, [0.5, 4.2, 0.5], 0xf2b632, [2.5, 0, sd * 5.2]); }
    kit.box(g, [6, 0.4, 11], 0x7d848b, [0, -5.2, 0]);
    g.visible = false; travellers.push({ g, src: SUP[j], dir, half: (dir > 0 ? SUP[j + 1] - SUP[j] : SUP[j] - SUP[j - 1]) / 2 });
  }
  const crew = [0, 1, 2, 3].map(n => kit.person(scene, [0, 0, 0], 1.05));
  crew.forEach(p => (p.visible = false));
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;

  // traffic on the finished deck
  const traffic = [];
  for (let n = 0; n < 10; n++) traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % 7], 0), s0: n * 67.8, dir: n % 2 ? 1 : -1, v: 15 + (n % 3) * 2 });
  const bus = new THREE.Group(); scene.add(bus);
  kit.box(bus, [11, 2.6, 2.5], 0xf2c14e, [0, 0.6, 0]); kit.box(bus, [11.05, 0.9, 2.55], 0x2d3a46, [0, 2.0, 0]); kit.box(bus, [11.06, 0.25, 2.56], 0xe8402f, [0, 1.15, 0]);
  for (const dx of [-3.6, 3.4]) for (const dz of [1.2, -1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); bus.add(w); }
  bus.visible = false;

  // ---------------- state per frame ----------------
  const bendK = t => prog(t, T0(7) + 0.3, 2.6);
  const growth = t => {
    if (t < T0(13) || t >= T0(17) + 1.5) return 1;
    if (t < T0(14)) return 0;
    if (t < T0(15)) return 0.12 * prog(t, T0(14), D(14) + 0.1, ease.out);
    if (t < T0(16)) return 0.12 + 0.6 * prog(t, T0(15), D(15), ease.linear);
    if (t < T0(17)) return 0.72;
    return 0.72 + 0.28 * prog(t, T0(17), 1.4, ease.inOut);
  };
  const gusArm = s => s > 0 && s < MAIN;      // P4's arm toward mid-span
  const dipAt = (t, s, g) => {
    if (!gusArm(s) || t < T0(16) || t >= T0(17) + 0.3) return 0;
    const k = prog(t, T0(16) + 0.9, 0.5, ease.back) * (1 - prog(t, T0(17) - 0.4, 0.6));
    return -2.4 * k * Math.pow(clamp((MAIN - s) / (MAIN * g)), 2);
  };
  const deckPoint = (s, t) => { const k = bendK(t), f = frame(s, k); return { ...f, y: 0 }; };

  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const bridgeOn = t >= T0(1);
    const k = bendK(t), g = growth(t), building = g < 1;
    // naive build in S1
    const buildK = t < T0(2) ? prog(t, T0(1) + 0.6, 1.6, ease.out) : 1;
    segs.forEach((sg, i) => {
      const f = frame(sg.s, k);
      let show = bridgeOn && (t >= T0(2) || prog(t, T0(1) + 0.6 + (1 - Math.abs(sg.s) / HALF) * 1.3, 0.25) > 0.01);
      if (building) show = show && sg.frac <= g + 1e-6;
      sg.g.visible = show;
      if (!show) return;
      const drop = t < T0(2) ? 30 * (1 - prog(t, T0(1) + 0.6 + (1 - Math.abs(sg.s) / HALF) * 1.3, 0.35, ease.out)) : 0;
      sg.g.position.set(f.x, drop + dipAt(t, sg.s, g), f.z); sg.g.rotation.y = f.rotY;
      const wallsOn = t >= T0(5) + 0.3;
      const wk = t < T0(6) ? prog(t, T0(5) + 0.3 + Math.abs(Math.abs(sg.s) - MAIN) / SAILL * 0.9, 0.7, ease.out) : 1;
      sg.walls.forEach(w => { w.visible = wallsOn && wk > 0.01; w.scale.y = Math.max(0.01, wk); });
    });
    const xr = t >= T0(5) && t < T0(6) ? 1 - prog(t, T0(5) + 2.6, 1.4) : 0;
    wallMat.opacity = 1 - 0.6 * xr; wallMat.transparent = xr > 0.01; wallMat.depthWrite = xr < 0.3;
    // pylons
    pylons.forEach(p => { p.visible = bridgeOn && (!building || g > 0.02); p.scale.y = Math.max(0.01, t < T0(2) ? prog(t, T0(1) + 2.0, 0.8, ease.out) : building ? prog(t, T0(14) + 0.2, 0.8, ease.out) : 1); });
    // cables: grow in S1, rust in S3, hidden once the walls are solid
    const cg = prog(t, T0(1) + 2.6, 1.5, ease.out);
    cables.forEach((c, n) => { kit.growRod(c, t >= T0(1) && t < T0(6) ? clamp(cg * 1.3 - (n % 7) * 0.04) : 0); });
    const rust = prog(t, T0(3) + 0.4, 2.8) * (1 - prog(t, T0(5) + 0.4, 1.0));
    cableMat.color.setHex(P.steel).lerp(new THREE.Color(0xa0461f), rust);
    cableMat.emissive.setHex(0xff3b1f); cableMat.emissiveIntensity = rust * (0.25 + 0.25 * Math.sin(t * 9));
    // piers
    piers.forEach(pr => {
      const f = frame(pr.s, k);
      const tilt = pr.n >= 3 ? -0.05 * prog(t, T0(10) + 0.6, 2.4) * (1 - prog(t, T0(11) + 0.4, 1.4)) : 0;
      const top = -depth(pr.s) + 0.3, gy = height(f.x, f.z);
      const h = Math.max(0.01, top - gy + 1.5);
      const rise = t < T0(2) ? prog(t, T0(1), 1.2, ease.out) : 1;
      pr.g.visible = bridgeOn && top - gy > 1;
      pr.g.position.set(f.x, top - (1 - rise) * h, f.z); pr.g.rotation.y = f.rotY; pr.g.rotation.z = tilt;
      pr.m.scale.set(pr.thick, h, 10);
      // feet: creep slides the footing downhill under the bearing in S11
      const creep = pr.n >= 3 ? (t >= T0(10) ? 2.2 * prog(t, T0(11) + 0.6, 2.2) + (t >= T0(11) ? 0.6 * Math.sin((t - T0(11)) * 3) : 0) : 0) : 0;
      const bx = f.x + Math.sin(tilt) * h * f.dx, bz = f.z + Math.sin(tilt) * h * f.dz;
      pr.foot.visible = pr.g.visible; pr.foot.rotation.y = f.rotY;
      pr.foot.position.set(bx - creep * f.dx * (t >= T0(11) ? 1 : 0), gy - 0.6, bz - creep * f.dz * (t >= T0(11) ? 1 : 0));
      if (pr.bear) {
        pr.bear.visible = pr.g.visible && t >= T0(11); pr.bear.rotation.y = f.rotY;
        pr.bear.position.set(bx, gy + 1.2, bz);
        pr.bear.material.emissiveIntensity = t >= T0(11) && t < T0(13) ? 0.35 + 0.35 * Math.sin(t * 6) : 0;
      }
    });
    const an = prog(t, T0(11) + 0.3, 1.2, ease.out);
    anchors.forEach(a => kit.growRod(a, t >= T0(11) ? an : 0));
    anchorMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 6);

    // snow
    snow.visible = t >= T0(2) && t < T0(4);
    if (snow.visible) fl.forEach(([x, y, z, ph], n) => {
      const yy = ((y - t * 7) % 40 + 40) % 40;
      _M.makeTranslation(40 + x + Math.sin(t * 1.3 + ph) * 1.5, yy - 6, -12 + z + Math.cos(t + ph) * 1.2); snow.setMatrixAt(n, _M);
    });
    snow.instanceMatrix.needsUpdate = true;
    vis(lblRust, t, T0(3) + 1.0, T0(4)); if (lblRust.visible) pop(lblRust, t, T0(3) + 1.0);
    vis(lblSails, t, T0(5) + 2.2, T0(6)); if (lblSails.visible) pop(lblSails, t, T0(5) + 2.2);
    lblMiss.forEach(l => { vis(l, t, T0(6) + 0.8, T0(7) + 0.3); if (l.visible) pop(l, t, T0(6) + 0.8); });
    vis(lblR, t, T0(7) + 2.6, T0(8)); if (lblR.visible) pop(lblR, t, T0(7) + 2.6);
    vis(lblMain, t, at(/174/, T0(8)) ?? T0(8) + 1, T0(9)); if (lblMain.visible) pop(lblMain, t, at(/174/, T0(8)) ?? T0(8) + 1);
    const dg = prog(t, T0(8) + 0.4, 0.8, ease.out);
    dim174.forEach((o, n) => { o.visible = t >= T0(8) && t < T0(9); if (n === 0) kit.growRod(o, o.visible ? dg : 0); });

    // creep arrows + boulders
    arrows.forEach(a => { a.m.visible = t >= T0(9) && t < T0(11); const x = a.x - ((t * 9 + a.z) % 18); a.m.position.set(x, height(x, a.z) + 4, a.z); });
    boulders.forEach(b => { const x = b.x - (t >= T0(9) ? (t - T0(9)) * 5 : 0) - b.ph * 5; b.m.position.set(x, height(x, b.z) + 1.4, b.z); b.m.rotation.z = (t - T0(9)) * 2 + b.ph; });

    // S11 labels
    const pf3 = piers[2].foot.position, pf4 = piers[3].foot.position;
    lblLock.position.set(pf3.x, pf3.y + 21, pf3.z + 6); lblSlide.position.set(pf4.x, pf4.y + 21, pf4.z + 6);
    vis(lblLock, t, T0(11) + 0.6, T0(12)); if (lblLock.visible) pop(lblLock, t, T0(11) + 0.6);
    vis(lblSlide, t, T0(11) + 2.4, T0(12)); if (lblSlide.visible) pop(lblSlide, t, T0(11) + 2.4);
    // S12 surveyors
    surv.visible = t >= T0(12) && t < T0(13);
    if (surv.visible && !lasers.length) tripods.forEach((tp, n) => { const pf = piers[survTargets[n]].foot.position; lasers.push(kit.rod(scene, tp, [pf.x, pf.y + 3, pf.z], 0.12, 0, { material: laserMat })); });
    lasers.forEach((l, n) => kit.growRod(l, surv.visible ? prog(t, T0(12) + 0.3 + n * 0.25, 0.5) : 0));
    laserMat.emissiveIntensity = 0.8 + 0.6 * Math.sin(t * 14);
    lbl105.position.set(pf4.x - 4, pf4.y + 56, pf4.z + 8);
    const t105 = at(/^105/, T0(12)) ?? T0(12) + 2.5;
    vis(lbl105, t, t105, T0(13)); if (lbl105.visible) pop(lbl105, t, t105);
    // S13 tower
    footCrowd.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(14); p.position.x += 0; p.position.y = height(p.position.x, p.position.z) + Math.abs(Math.sin(t * 8 + n)) * 0.15; });
    const t150 = at(/^150/, T0(13)) ?? T0(13) + 2;
    dim150.forEach((o, n) => { o.visible = t >= T0(13) && t < T0(14); if (n === 0) kit.growRod(o, o.visible ? prog(t, T0(13) + 0.4, 1.2, ease.out) : 0); });
    lbl150.position.set(p3[0] - 16, lerp(p3y + 12, -5, clamp((t - T0(13)) / D(13))) + 17, 14);
    vis(lbl150, t, t150, T0(14)); if (lbl150.visible) pop(lbl150, t, t150);

    // travellers at the growing tips
    travellers.forEach(tr => {
      tr.g.visible = building && g > 0.02 && t >= T0(14);
      if (!tr.g.visible) return;
      const s = tr.src + tr.dir * g * tr.half, f = frame(s, k);
      tr.g.position.set(f.x, dipAt(t, s, g) + 0.0, f.z); tr.g.rotation.y = f.rotY;
    });
    // crew + Gus on P4's arm
    const sTip = MAIN - g * MAIN;
    crew.forEach((p, n) => {
      p.visible = t >= T0(15) && t < T0(17) + 1.5;
      const s = sTip + 9 + n * 2.2, f = frame(s, 1); const lat = (n % 2 ? 1.6 : -1.6);
      p.position.set(f.x + f.nx * lat, dipAt(t, s, g) + 0.05 + (t > T0(16) + 1.6 ? Math.abs(Math.sin(t * 10 + n)) * 0.12 : 0), f.z + f.nz * lat);
      p.rotation.y = Math.PI / 2;
    });
    bubShoo.position.set(sTip + 12, 4.6 + dipAt(t, sTip + 12, g), 1);
    vis(bubShoo, t, T0(16) + 1.9, T0(17)); if (bubShoo.visible) pop(bubShoo, t, T0(16) + 1.9);
    let gusOn = false;
    if (t >= T0(16) - 0.1 && t < T0(17)) {
      gusOn = true; const kk = prog(t, T0(16) - 0.1, 1.0, ease.out);
      const tipS = MAIN - 0.72 * MAIN;
      gus.position.set(tipS + 0.5 + lerp(-18, 0, kk), dipAt(t, tipS + 0.5, 0.72) + lerp(12, 0, kk) + 4.72, lerp(10, 0, kk));
      gus.rotation.y = Math.PI + Math.sin(t * 3) * 0.2 * (kk > 0.98); gus.userData.flap(t, kk < 0.98);
    } else if (t >= T0(19) - 0.2) {
      gusOn = true; const kk = prog(t, T0(19) - 0.2, 1.0, ease.out);
      gus.position.set(MAIN + lerp(-22, 0, kk), PYL + lerp(14, 0, kk), lerp(16, 1, kk));
      gus.rotation.y = 0.6 + Math.sin(t * 2.5) * 0.25 * (kk > 0.98); gus.userData.flap(t, kk < 0.98);
    }
    gus.visible = gusOn;
    bubNext.position.set(MAIN + 0.5, PYL + 2.8, 1);
    vis(bubNext, t, T0(19) + 0.9, 1e9); if (bubNext.visible) pop(bubNext, t, T0(19) + 0.9);

    // hook cars, barrier, edge crowd
    const done = t >= T0(17) + 1.4;
    waitCars.forEach((w, n) => {
      w.c.visible = !done;
      const u = w.u + 42 * (1 - prog(t, 0, 2.8 + n * 0.25, ease.out));
      const [x0, z0] = roadXZ(u), x = x0 + nrm[0] * w.lane, z = z0 + nrm[1] * w.lane;
      w.c.position.set(x, roadY(x, z), z);
    });
    barrier.visible = !done;
    edgeCrowd.forEach((p, n) => { p.visible = !done; p.position.y = roadY(p.position.x, p.position.z) + Math.abs(Math.sin(t * 7 + n)) * 0.12; });

    // traffic (curved deck, finished)
    const trOn = (t >= T0(7) + 2.9 && t < T0(13)) || done;
    traffic.forEach(c => {
      c.c.visible = trOn;
      if (!trOn) return;
      const s = -HALF + 6 + ((c.s0 + c.dir * c.v * t) % (2 * HALF - 12) + (2 * HALF - 12)) % (2 * HALF - 12);
      const f = frame(s, k), lat = c.dir > 0 ? -2.1 : 2.1;
      c.c.position.set(f.x + f.nx * lat, 0.05, f.z + f.nz * lat); c.c.rotation.y = f.rotY + (c.dir > 0 ? 0 : Math.PI);
    });
    bus.visible = t >= T0(17);
    if (bus.visible) { const s = busS(t), f = frame(s, 1); bus.position.set(f.x - f.nx * 2.1, 0.05, f.z - f.nz * 2.1); bus.rotation.y = f.rotY; }

    vis(title, t, T0(18) + 0.6, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.6);
    vis(sub, t, T0(18) + 1.1, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.1);
  });
  const busS = t => -232 + (t - T0(17)) * 17;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // hook: along the north road past the waiting cars, then out over the drop along the future bridge line
  const hookP = q => {
    if (q < 0) { const [x, z] = roadXZ(-q); return [x, roadY(x, z), z]; }
    const [x, z] = center(-HALF + q, 1); return [x, 0, z];
  };
  dir.follow(0, (t, u) => {
    const q = lerp(-62, 120, ease.inOut(clamp(u)) * 0.6 + 0.4 * u);
    const p = hookP(q), side = 7 * (1 - sm(-15, 30, q));
    const pos = [p[0] - nrm[0] * side, Math.max(p[1], 0) + 3.2 + 9 * sm(-10, 140, q), p[2] - nrm[1] * side];
    const a = hookP(q + 45), lk = sm(-35, 120, q);
    const look = [lerp(a[0], 120, lk), lerp(a[1] + 1.2, -45, lk), lerp(a[2], 40, lk)];
    return { pos, look };
  });
  const pf = n => { const [x, z] = center(PIERS[n], 1); return [x, height(x, z), z]; };
  const P5 = pf(4), P3 = pf(2), P4 = pf(3);
  dir
    .add({ t0: T0(1), from: { pos: [185, 24, 150], look: [40, -40, 0] }, to: { pos: [130, 30, 100], look: [55, -12, 0] } })
    .add({ t0: T0(2), from: { pos: [60, 9, 26], look: [MAIN, 9, 4.75] }, to: { pos: [72, 14, 15], look: [MAIN + 4, 10, 4.75] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [160, 5, 22], look: [118, 6, 4.75] }, to: { pos: [108, 26, 40], look: [60, 6, 0] }, push: 0.05, drift: 0.4 })
    .add({ t0: T0(6), from: { pos: [400, 95, 175], look: [300, -6, 55] }, to: { pos: [370, 70, 140], look: [300, -6, 50] }, push: 0.08, drift: 0.3 })
    .add({ t0: T0(7), orbit: { center: [0, -30, 0], radius: 360, radius2: 320, height: 250, height2: 180, a0: 0.15, a1: -0.6, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(8), from: { pos: [-125, 9, 24], look: [-60, 8, 0] }, to: { pos: [45, 11, 24], look: [110, 8, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(9), from: { pos: [P5[0] - 75, P5[1] + 40, P5[2] + 72], look: [P5[0] - 10, P5[1] + 10, P5[2]] }, to: { pos: [P5[0] - 26, P5[1] + 15, P5[2] + 34], look: [P5[0], P5[1] + 8, P5[2]] }, push: 0.1, drift: 0.5 })
    .add({ t0: T0(11), from: { pos: [P3[0] + 6, -96, 62], look: [P3[0], P3[1] + 6, 0] }, to: { pos: [P4[0] - 6, -96, 62], look: [P4[0], P4[1] + 6, 0] }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(12), from: { pos: [-10, -124, 100], look: [60, -105, 10] }, to: { pos: [18, -120, 84], look: [P4[0], -95, 0] }, drift: 0.12 })
    .add({ t0: T0(13), from: { pos: [P3[0] + 30, P3[1] + 14, 44], look: [P3[0], P3[1] + 12, 0] }, to: { pos: [P3[0] + 36, -40, 58], look: [P3[0], -5, 0] }, ease: ease.linear, push: 0, drift: 0.4 })
    .add({ t0: T0(14), from: { pos: [MAIN + 45, -2, 26], look: [MAIN, -18, 0] }, to: { pos: [MAIN + 20, 18, 46], look: [MAIN, -6, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(15), from: { pos: [MAIN + 22, 30, 78], look: [MAIN - 8, -6, 0] }, to: { pos: [MAIN + 4, 20, 56], look: [MAIN - 22, -4, 0] }, drift: 0.3 })
    .add({ t0: T0(16), from: { pos: [MAIN * 0.28 - 14, 13, 13], look: [MAIN * 0.28 + 7, 1.2, 0] }, to: { pos: [MAIN * 0.28 - 6, 10, 9], look: [MAIN * 0.28 + 7, 1.5, 0] }, push: 0, drift: 0.2 })
    .follow(T0(17), (t, u) => {
      const s = busS(t), f = frame(s - 18, 1), a = frame(s + 12, 1);
      return { pos: [f.x - f.nx * 1.0, 6.5 - 2.5 * u, f.z - f.nz * 1.0], look: [a.x - a.nx * 2.1, 2.2, a.z - a.nz * 2.1] };
    })
    .add({ t0: T0(18), from: { pos: [-190, 22, 285], look: [0, -30, 0] }, to: { pos: [-70, 30, 300], look: [30, -15, 0] }, push: 0.06, drift: 0.12 })
    .add({ t0: T0(19), orbit: { center: [MAIN, PYL + 1, 0], radius: 17, radius2: 14, height: 4, height2: 3, a0: 1.0, a1: 2.2, lookY: 0.5 }, push: 0, drift: 0 });
  dir.punch([T0(2), T0(4), T0(9), at(/^200/), at(/^174/), at(/^2006|^two/, T0(12)), at(/^105/), at(/^150/), T0(14), T0(16) + 1.0, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 1.0, T0(5) + 2.2, T0(6) + 0.8, T0(7) + 2.6, T0(11) + 0.6, T0(11) + 2.4, T0(18) + 0.6, T0(16) + 1.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(17) + 1.4, type: 'ding' }, { t: T0(16) + 0.9, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- self-check: camera never inside terrain or bridge parts ----------------
  {
    const upd = t => updaters.forEach(f => f(t));
    const solids = []; [bridge, ...pylons, ...piers.map(p => p.g)].forEach(o => o.traverse(x => x.isMesh && solids.push(x)));
    piers.forEach(p => solids.push(p.foot));
    const bad = [], box = new THREE.Box3();
    for (let t = 0; t < timing.duration; t += 0.1) {
      upd(t); dir.apply(t); scene.updateMatrixWorld(true);
      const c = camera.position, gy = height(c.x, c.z);
      if (c.y < gy + 2.5) bad.push(`t=${t.toFixed(1)} terrain ${(c.y - gy).toFixed(1)}`);
      for (const m of solids) {
        let vis = true; for (let o = m; o; o = o.parent) if (!o.visible) { vis = false; break; }
        if (!vis) continue;
        box.setFromObject(m).expandByScalar(0.8);
        if (box.containsPoint(c)) { bad.push(`t=${t.toFixed(1)} inside mesh at ${m.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(0))}`); break; }
      }
    }
    console.error('ganter self-check: ' + (bad.length ? bad.slice(0, 40).join(' | ') : 'camera clear'));
    upd(0);
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

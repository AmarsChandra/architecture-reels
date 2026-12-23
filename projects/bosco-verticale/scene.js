// Bosco Verticale (Milan) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, bird, gardener, fan, palm, tram } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // ---------------- world: Porta Nuova, Milan ----------------
  kit.box(scene, [1700, 1.0, 1700], P.ground, [0, -1.0, 0]);
  kit.plane(scene, [1700, 18], 0x5d6166, [0, 0.03, 62]);                       // Via de Castillia-ish avenue (south)
  for (let x = -840; x < 850; x += 12) kit.box(scene, [5, 0.04, 0.35], 0xf4f2ec, [x, 0.05, 62]);
  for (const z of [60.6, 63.4]) kit.box(scene, [1700, 0.12, 0.25], 0x8e959c, [0, 0.04, z]);   // tram rails
  kit.plane(scene, [16, 1700], 0x5d6166, [-96, 0.02, 0]);                      // cross street (west)
  kit.plane(scene, [6, 1700], 0xcfc6b4, [-85, 0.025, 0]);
  kit.plane(scene, [1700, 5], 0xcfc6b4, [0, 0.025, 73.5]);                     // far sidewalk
  const plot = kit.plane(scene, [170, 120], 0xbfa27a, [10, 0.02, -8]);         // empty plot (dirt) -> park
  const parkMat = kit.mat(0x8cc46c, { unique: true });
  const park = kit.plane(scene, [170, 120], 0, [10, 0.035, -8]); park.material = parkMat; park.visible = false;
  kit.plane(scene, [60, 14], 0xd9d4cb, [0, 0.04, 30]);                          // plaza in front of tower A
  // Milan blocks around the site (warm plaster + grey)
  const rc = rng(31);
  const blockCols = [0xe3cba6, 0xd9b48f, 0xc9ced4, 0xe8dcc6, 0xcfa98a, 0xb4bcc6];
  const occCity = [];
  const block = (x0, z0, x1, z1, cell, hMin, hMax) => {
    for (let x = x0; x < x1; x += cell) for (let z = z0; z < z1; z += cell) {
      if (rc() > 0.85) continue;
      const w = cell * (0.62 + rc() * 0.3), d = cell * (0.62 + rc() * 0.3), h = hMin + Math.pow(rc(), 2) * (hMax - hMin);
      const b = kit.box(scene, [w, h, d], blockCols[Math.floor(rc() * blockCols.length)], [x + cell / 2, 0, z + cell / 2]);
      if (rc() > 0.5) kit.box(scene, [w + 0.5, 1.0, d + 0.5], 0xa65d45, [x + cell / 2, h, z + cell / 2]);
      occCity.push(b);
    }
  };
  block(-700, 80, 700, 400, 22, 10, 30);          // south of avenue (close to street: the hook flies past)
  block(-700, -700, -110, 80, 24, 12, 36);        // west of cross street
  block(110, -700, 700, 52, 24, 12, 34);          // east
  block(-110, -700, 110, -80, 24, 14, 40);        // north
  // Porta Nuova skyline: a curved glass tower with a spire + two others
  const glassC = kit.mat(0x8fb8d6, { roughness: 0.25, metalness: 0.3 });
  const uc = new THREE.Mesh(new THREE.CylinderGeometry(22, 26, 150, 24, 1, false, 0, Math.PI), glassC); uc.position.set(-190, 75, -170); uc.castShadow = true; scene.add(uc);
  kit.rod(scene, [-190, 150, -170], [-190, 230, -170], 1.2, 0xd9d4cb);
  kit.box(scene, [34, 140, 24], 0x9ab0c2, [210, 0, -190], { roughness: 0.3, metalness: 0.2 });
  kit.box(scene, [40, 90, 30], 0xbfc6cc, [-60, 0, -220]);
  // street trees along the avenue
  const rT = rng(5);
  for (let x = -700; x < 700; x += 14) { if (Math.abs(x + 96) < 12) continue; kit.tree(scene, [x + rT() * 4, 0, 53.5], 1.1 + rT() * 0.4); kit.tree(scene, [x + 7 + rT() * 4, 0, 71], 1.0 + rT() * 0.4); }

  // traffic: cars both directions, an orange tram
  const cars = [];
  for (let n = 0; n < 34; n++) {
    const dirn = n % 2 ? 1 : -1, lane = dirn > 0 ? (n % 4 === 1 ? 66.5 : 69) : (n % 4 === 0 ? 57.5 : 55);
    cars.push({ g: kit.car(scene, [0, 0, lane], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), dirn, x0: n * 47, v: 12 + (n % 5) * 1.6, lane });
  }
  const carX = (c, t) => { const L = 1400; return -700 + (((c.x0 + c.dirn * c.v * t) % L) + L) % L; };
  on(t => cars.forEach(c => c.g.position.x = carX(c, t)));
  const trams = [0, 1].map(n => ({ g: tram(kit, scene), x0: n * 700, v: n ? -9 : 9, z: n ? 60.6 : 63.4 }));
  on(t => trams.forEach(tr => { const L = 1400; tr.g.position.set(-700 + (((tr.x0 + tr.v * t) % L) + L) % L, 0.1, tr.z); tr.g.rotation.y = tr.v > 0 ? 0 : Math.PI; }));
  // people on the plaza / sidewalks
  const walkers = kit.crowd(scene, 40, [-30, 26, 40, 50], 0, 9).concat(kit.crowd(scene, 24, [-120, 74, 160, 76], 0, 12));
  walkers.forEach((p, n) => (p.userData.h = p.position.clone()));
  on(t => walkers.forEach((p, n) => { const h = p.userData.h, s = (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.3); p.position.set(h.x + ((s * t * 1.3 + 200) % 24) - 12, Math.abs(Math.sin(t * 8 + n)) * 0.1, h.z); }));

  // smog puffs along the avenue (S0-S3), gone once the forest grows
  const smogMat = kit.mat(0x8f8f8a, { unique: true, transparent: true, opacity: 0.55, roughness: 1 });
  const smog = [];
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), smogMat); m.castShadow = false; scene.add(m); smog.push({ m, c: cars[n % cars.length], ph: n * 0.37 }); }

  // ---------------- the towers ----------------
  const FH = 4;                                                         // floor height
  const TW = [{ cx: 0, cz: 0, h: 13, n: 28, H: 112 }, { cx: 52, cz: -36, h: 12, n: 20, H: 80 }];
  const glassMat = kit.mat(0x7fa6c4, { unique: true, roughness: 0.18, metalness: 0.35, emissive: 0xff5a1a, emissiveIntensity: 0 });
  const bandMat = kit.mat(0x3d4954, { unique: true });
  const towerOcc = [];
  TW.forEach(T => {
    T.g = new THREE.Group(); T.g.position.set(T.cx, 0, T.cz); scene.add(T.g);
    T.core = kit.box(T.g, [T.h * 2, T.H, T.h * 2], 0, [0, 0, 0], { material: glassMat }); towerOcc.push(T.core);
    for (let f = 0; f <= T.n; f++) kit.box(T.g, [T.h * 2 + 0.4, 0.5, T.h * 2 + 0.4], 0, [0, f * FH - 0.25, 0], { material: bandMat });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box(T.g, [0.8, T.H, 0.8], 0, [x * T.h, 0, z * T.h], { material: bandMat });
    kit.box(T.g, [T.h * 1.2, 4, T.h * 1.2], 0x3d4954, [0, T.H, 0]);    // roof plant room
  });
  const TA = TW[0];
  // labels for S1
  const lbl112 = kit.label(scene, '112 m', [TA.cx, TA.H + 9, TA.cz + 14], 9);
  const lbl80 = kit.label(scene, '80 m', [TW[1].cx, TW[1].H + 9, TW[1].cz + 13], 9);

  // ---------------- balconies + trees (instanced) ----------------
  const SH = 3.5, BL = 9, BD = 3.3;                                     // stagger shift, balcony length, depth
  const balc = [];
  const rb = rng(800);
  TW.forEach((T, ti) => {
    for (let f = 1; f < T.n; f++) for (let face = 0; face < 4; face++) for (let slot = 0; slot < 2; slot++) {
      balc.push({ ti, T, f, face, slot, th: face * Math.PI / 2, u0: (slot ? 1 : -1) * T.h / 2, sign: f % 2 ? 1 : -1,
        cls: [1.2, 1.45, 1.7][Math.floor(rb() * 3)], ph: rb() * 6.28, green: new THREE.Color([0x6faa55, 0x5f9e4c, 0x7fb860, 0x4f8f45][Math.floor(rb() * 4)]) });
    }
  });
  const heroIdx = balc.findIndex(b => b.ti === 0 && b.face === 0 && b.f === 5 && b.slot === 0);
  const gusIdx = balc.findIndex(b => b.ti === 0 && b.face === 0 && b.f === 21 && b.slot === 0);
  const NB = balc.length;
  const slabMat = kit.mat(0xe9e5dc, { unique: true });
  const planterMat = kit.mat(0x4a5058, { unique: true });
  const trunkGeo = new THREE.CylinderGeometry(0.13, 0.2, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const mkInst = (geo, m, n, color = false) => { const im = new THREE.InstancedMesh(geo, m, n); im.castShadow = im.receiveShadow = true; if (color) for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(0xffffff)); scene.add(im); im.frustumCulled = false; return im; };
  const slabs = mkInst(new THREE.BoxGeometry(BL, 0.45, 1), slabMat, NB);
  const planters = mkInst(new THREE.BoxGeometry(BL - 0.4, 1.1, 1.1), planterMat, NB);
  const trunks = mkInst(trunkGeo, kit.mat(P.trunk), NB);
  const crowns = mkInst(new THREE.IcosahedronGeometry(1.1, 0), kit.mat(0xffffff, { unique: true }), NB, true);
  const drape = mkInst(new THREE.IcosahedronGeometry(1, 1), kit.mat(0x4f8f45, { unique: true }), NB);
  const shrubs = mkInst(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0xffffff, { unique: true }), NB * 2, true);
  const dummy = new THREE.Object3D(); dummy.rotation.order = 'ZYX';
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  // local balcony frame -> world
  const toW = (b, lx, y, lz) => { const c = Math.cos(b.th), s = Math.sin(b.th); return V3(b.T.cx + c * lx + s * lz, y, b.T.cz - s * lx + c * lz); };

  // timing of the balcony program
  const tExt = f => T0(4) + 0.15 + f * 0.07;
  const ext = (b, t) => prog(t, tExt(b.f) + (b.ti ? 0.25 : 0), 0.45, ease.out);
  const grow = (b, t) => prog(t, tExt(b.f) + 0.45 + (b.ti ? 0.25 : 0) + (b.face % 2) * 0.08, 0.45, ease.back);
  const stag = (b, t) => prog(t, T0(6) + 0.35 + (b.f % 6) * 0.06 + b.ti * 0.2, 1.5, ease.inOut);
  const windA = t => {
    let a = 0.025;
    a += 0.1 * prog(t, T0(9), 0.6) + 0.26 * prog(t, T0(10), 0.5);
    a *= 1 - 0.85 * prog(t, T0(11), 0.3);
    return a;
  };
  const SW = new THREE.Color(0x2f6b3a), NE = new THREE.Color(0xe0913a), NEsum = new THREE.Color(0x93c86a);
  const colK = t => prog(t, T0(14) + 0.3, 1.3);
  const colBack = t => prog(t, T0(15), 1.5);
  // full pose of one balcony at time t
  const pose = (b, t) => {
    const e = ext(b, t), k = stag(b, t), g = grow(b, t);
    const u = b.u0 + b.sign * SH * k, y = b.f * FH;
    const tu = u + b.sign * 1.5 * k, s = g * lerp(0.62, b.cls, k);
    const ff = b.f / b.T.n;
    const a = windA(t) * (0.35 + ff) * (0.55 + 0.45 * Math.sin(t * 3.1 + b.ph)) * (b.ti === 0 && b.f > 24 ? 1.4 : 1);
    return { e, k, g, u, y, tu, s, a, zOut: b.T.h + BD * e };
  };
  const closeUp = t => (t >= T0(7) && t < T0(9)) || (t >= T0(12) && t < T0(14)) || (t >= T0(17) && t < T0(18));
  let colState = -1;
  const updBalc = t => {
    const kc = colK(t), kb = colBack(t), ckey = Math.round((kc * 100 + kb) * 50);
    const doCol = ckey !== colState; colState = ckey;
    balc.forEach((b, i) => {
      const p = pose(b, t), hide = i === heroIdx || p.e < 0.001;
      if (!hide && closeUp(t) && b.ti === 0 && b.face === 0 && (b.f === 3 || b.f === 4 || (b.f === 5 && b.slot === 1))) p.g = 0;
      if (hide) { drape.setMatrixAt(i, ZERO); slabs.setMatrixAt(i, ZERO); planters.setMatrixAt(i, ZERO); trunks.setMatrixAt(i, ZERO); crowns.setMatrixAt(i, ZERO); shrubs.setMatrixAt(2 * i, ZERO); shrubs.setMatrixAt(2 * i + 1, ZERO); return; }
      dummy.rotation.set(0, b.th, 0);
      dummy.position.copy(toW(b, p.u, p.y, b.T.h + BD * p.e / 2)); dummy.scale.set(1, 1, Math.max(0.001, BD * p.e)); dummy.updateMatrix(); slabs.setMatrixAt(i, dummy.matrix);
      dummy.position.copy(toW(b, p.u, p.y + 0.45, p.zOut - 0.6)); dummy.scale.set(1, Math.max(0.001, p.e), 1); dummy.updateMatrix(); planters.setMatrixAt(i, dummy.matrix);
      dummy.position.copy(toW(b, p.u, p.y + 0.55, p.zOut + 0.05)); dummy.scale.set(Math.max(0.001, p.g * 3.7), Math.max(0.001, p.g * 0.7), 0.4); dummy.updateMatrix(); drape.setMatrixAt(i, p.g < 0.001 ? ZERO : dummy.matrix);
      const base = toW(b, p.tu, p.y + 1.55, p.zOut - 0.6);
      if (p.g < 0.001) { trunks.setMatrixAt(i, ZERO); crowns.setMatrixAt(i, ZERO); shrubs.setMatrixAt(2 * i, ZERO); shrubs.setMatrixAt(2 * i + 1, ZERO); }
      else {
        const H = 1.5 * p.s;
        dummy.position.copy(base); dummy.rotation.set(0, b.th, -p.a); dummy.scale.set(p.s, H, p.s); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
        dummy.position.set(base.x + Math.sin(p.a) * (H + 0.9 * p.s), base.y + Math.cos(p.a) * (H + 0.9 * p.s), base.z);
        dummy.rotation.set(0, b.th + b.ph, -p.a); dummy.scale.set(p.s * 1.55, p.s * 1.15, p.s * 1.55); dummy.updateMatrix(); crowns.setMatrixAt(i, dummy.matrix);
        for (const sd of [-1, 1]) {
          dummy.position.copy(toW(b, p.u + sd * 3.2, p.y + 1.8, p.zOut - 0.6)); dummy.rotation.set(0, b.ph * sd, p.a * 0.3); dummy.scale.setScalar(p.g * 1.35); dummy.updateMatrix();
          shrubs.setMatrixAt(2 * i + (sd > 0), dummy.matrix);
        }
      }
      if (doCol) {
        const sw = b.face === 0 || b.face === 3;
        const c = b.green.clone().lerp(sw ? SW : NE, kc);
        if (!sw) c.lerp(NEsum, kb); else c.lerp(b.green.clone().lerp(SW, 0.6), kb);
        crowns.setColorAt(i, c);
        const sc = c.clone().multiplyScalar(0.85); shrubs.setColorAt(2 * i, sc); shrubs.setColorAt(2 * i + 1, sc);
      }
    });
    [slabs, planters, trunks, crowns, shrubs, drape].forEach(m => (m.instanceMatrix.needsUpdate = true));
    if (doCol) { crowns.instanceColor.needsUpdate = true; shrubs.instanceColor.needsUpdate = true; }
  };

  // ---------------- hero balcony (tower A, south face, floor 5): detailed, non-instanced ----------------
  const HB = balc[heroIdx];
  const hero = new THREE.Group(); scene.add(hero);                       // follows the slab: local x along facade, z outward
  const hSlab = kit.box(hero, [BL, 0.45, BD], 0, [0, 0, BD / 2], { material: kit.mat(0xe9e5dc, { unique: true, transparent: true }) });
  const hPlMat = kit.mat(0x4a5058, { unique: true, transparent: true });
  const hPlanter = kit.box(hero, [BL - 0.4, 1.1, 1.1], 0, [0, 0.45, BD - 0.6], { material: hPlMat });
  const hDrape = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0x4f8f45)); hDrape.position.set(0, 0.55, BD + 0.05); hDrape.castShadow = true; hero.add(hDrape);
  const soil = kit.box(hero, [BL - 0.7, 0.95, 0.85], 0x6b4a32, [0, 0.55, BD - 0.6]); soil.visible = false;
  const rootBall = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), kit.mat(0x5a3d28)); rootBall.position.set(0, 1.25, BD - 0.6); rootBall.scale.y = 0.6; hero.add(rootBall); rootBall.visible = false;
  const hTree = new THREE.Group(); hTree.position.set(0, 1.55, BD - 0.6); hero.add(hTree);
  const hTrunk = new THREE.Mesh(trunkGeo, kit.mat(P.trunk)); hTrunk.castShadow = true; hTree.add(hTrunk);
  const hCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), kit.mat(0x5f9e4c, { unique: true })); hCrown.castShadow = true; hTree.add(hCrown);
  const hShrubs = [-1, 1].map(sd => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x5f9e4c)); m.position.set(sd * 3.4, 1.7, BD - 0.6); m.castShadow = true; hero.add(m); return m; });
  // weight arrows (S7)
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const arrows = [-2.6, 0, 2.6].map(x => { const g = new THREE.Group(); g.position.set(x, 4.6, BD - 0.6); hero.add(g); const c = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 10), arrowMat); c.rotation.x = Math.PI; g.add(c); const r = kit.box(g, [0.25, 1.4, 0.25], 0, [0, 0.5, 0], { material: arrowMat }); return g; });
  // rebar inside the slab (S8)
  const rebar = new THREE.Group(); hero.add(rebar);
  for (let k = 0; k < 6; k++) kit.rod(rebar, [-4.3, 0.22, 0.3 + k * 0.55], [4.3, 0.22, 0.3 + k * 0.55], 0.06, 0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
  for (let k = 0; k < 9; k++) kit.rod(rebar, [-4 + k, 0.22, 0.1], [-4 + k, 0.22, BD - 0.1], 0.06, 0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
  rebar.visible = false;
  const dimMat = kit.mat(0xffd35a, { unique: true, emissive: 0xffd35a, emissiveIntensity: 0.5 });
  const dimR = kit.rod(hero, [4.55, 0.45, BD + 0.1], [4.55, 1.55, BD + 0.1], 0.08, 0, { material: dimMat });
  const dimT = [0.45, 1.55].map(y => kit.box(hero, [0.6, 0.08, 0.08], 0, [4.55, y, BD + 0.1], { material: dimMat, center: true }));
  // straps, guy cables, steel cage (S13)
  const straps = [-0.35, 0.35].map(z => kit.box(hero, [1.5, 0.12, 0.22], 0xff8a2b, [0, 1.6, BD - 0.6 + z]));
  const cableMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.35 });
  const cables = [[-3.6, 1.55, BD - 0.3], [3.6, 1.55, BD - 0.3], [0, 1.55, BD - 0.1], [-1.8, 1.55, BD - 1.05]].map(a => kit.rod(hero, a, [0, 3.0, BD - 0.6], 0.06, 0, { material: cableMat }));
  const cage = new THREE.Group(); cage.position.set(0, 1.0, BD - 0.6); hero.add(cage);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; kit.rod(cage, [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.5], [Math.cos(a) * 0.5, 1.4, Math.sin(a) * 0.35], 0.05, 0x8e959c, { metalness: 0.6, roughness: 0.4 }); }
  for (const [y, r] of [[0.05, 0.85], [0.7, 0.7], [1.35, 0.52]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 20), kit.mat(0x8e959c, { metalness: 0.6, roughness: 0.4 })); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.6; ring.position.y = y; cage.add(ring); }
  const restG = new THREE.Group(); restG.position.x = 1.5; hero.add(restG); [rootBall, ...straps, ...cables, cage].forEach(o => restG.add(o));
  // irrigation (S17): drip line, sensor, drops
  const pipeMat = kit.mat(0x3a8fd6, { unique: true, emissive: 0x3a8fd6, emissiveIntensity: 0.25 });
  const drip = kit.rod(hero, [-4.1, 1.62, BD - 0.95], [4.1, 1.62, BD - 0.95], 0.08, 0, { material: pipeMat });
  const sensorLed = kit.mat(0x46e07a, { unique: true, emissive: 0x46e07a, emissiveIntensity: 1 });
  const sensor = new THREE.Group(); sensor.position.set(2.2, 1.55, BD - 0.2); hero.add(sensor);
  kit.box(sensor, [0.12, 0.9, 0.12], 0x3a3f47, [0, 0, 0]); kit.box(sensor, [0.4, 0.3, 0.2], 0xf4f2ec, [0, 0.9, 0]);
  const led = kit.box(sensor, [0.16, 0.16, 0.06], 0, [0, 0.98, 0.11], { material: sensorLed });
  const dropMat = kit.mat(0x5fb8ff, { unique: true, emissive: 0x3a8fd6, emissiveIntensity: 0.5 });
  const drops = []; for (let n = 0; n < 14; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), dropMat); d.scale.y = 1.6; hero.add(d); drops.push(d); }
  // vertical supply pipe on the facade with flow dashes (world coords, tower A south face)
  const riser = kit.rod(scene, [-9.0, 2, 13.25], [-9.0, 60, 13.25], 0.22, 0, { material: pipeMat });
  const flow = []; for (let n = 0; n < 24; n++) { const m = kit.box(scene, [0.2, 0.8, 0.2], 0xcff0ff, [-9, 0, 13.5], { center: true, emissive: 0xcff0ff, emissiveIntensity: 0.9 }); flow.push(m); }
  const branches = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(f => kit.rod(scene, [-9, f * FH + 1.7, 13.4], [-9, f * FH + 1.7, 15.6], 0.11, 0, { material: pipeMat }));
  const tank = kit.box(scene, [7, 3, 5], 0x3a8fd6, [-24, 0, 22]);       // grey-water tank at the base
  const lblTank = kit.label(scene, 'RECYCLED WATER', [-17, 9, 24], 2.6);
  const lblSensor = kit.label(scene, 'SENSORS', [0, 0, 0], 0.8, { depthTest: false });

  const heroPose = t => { const p = pose(HB, t); return p; };
  const heroW = (t, lx, ly, lz) => { const p = heroPose(t); return toW(HB, p.u + lx, p.y + ly, TA.h + lz); };

  // ---------------- gardeners (S15-16), tower A south face ----------------
  const GU = [-10.5, 0.5, 9.5];
  const gards = GU.map((u, n) => {
    const g = gardener(kit, scene);
    const rope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0xf2c14e);
    const davit = kit.box(scene, [0.3, 0.3, 5.5], 0x3a3f47, [u, TA.H + 0.6, TA.h + 2.4]);
    return { g, rope, u, v: [7.8, 9.5, 8.4][n], y0: TA.H - 3 - n * 4 };
  });
  const gardY = (gd, t) => gd.y0 - Math.max(0, t - T0(15) + 0.3) * gd.v + Math.sin(t * 5 + gd.u) * 0.3;
  const leafMat = kit.mat(0x7fb860);
  const leaves = []; for (let n = 0; n < 36; n++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.2), leafMat); scene.add(l); leaves.push(l); }

  // ---------------- wind streaks (S9-S11) ----------------
  const streakMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const streaks = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 0.1), streakMat); m.castShadow = false; scene.add(m); streaks.push(m); }

  // ---------------- Florida hurricane lab (S11), far east ----------------
  const LX = 1500;
  const lab = new THREE.Group(); lab.position.set(LX, 0, 0); scene.add(lab);
  kit.box(lab, [260, 1, 260], 0xd8cdb4, [0, -0.95, 0]);
  kit.box(lab, [70, 0.1, 40], 0xbfc3c6, [0, 0.0, 0]);
  const fans = [];
  kit.box(lab, [36, 14, 4], 0x5a6470, [0, 0, -14]);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const f = fan(kit, lab, 2.5); f.group.position.set(-14 + c * 5.6, 3.6 + r * 6, -11.8); fans.push(f); }
  kit.label(lab, 'HURRICANE LAB', [0, 18, -14], 3.2);
  const labPl = kit.box(lab, [6, 1.3, 2.4], 0x4a5058, [0, 0, 4]);
  const labTree = new THREE.Group(); labTree.position.set(0, 1.3, 4); lab.add(labTree);
  const ltT = new THREE.Mesh(trunkGeo, kit.mat(P.trunk)); ltT.scale.set(1.6, 3.4, 1.6); ltT.castShadow = true; labTree.add(ltT);
  const ltC = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 1), kit.mat(0x5f9e4c)); ltC.castShadow = true; labTree.add(ltC);
  const labTech = [kit.person(lab, [12, 0, 10], 1.05), kit.person(lab, [14, 0, 8], 1.05)];
  kit.box(lab, [3, 1.1, 1.2], 0xf4f2ec, [13, 0, 12]);
  [[-30, 20], [-24, 30], [28, 24], [34, 8], [-36, -4], [40, 30], [-18, 40]].forEach(([x, z], n) => palm(kit, lab, [x, z], 8 + (n % 3) * 2, n));
  const lbl150 = kit.label(scene, '150 mph', [LX, 12, 6], 3.4);

  // ---------------- Gus gag (S18) + songbirds ----------------
  const GB = balc[gusIdx];
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const birdCols = [0xf2c14e, 0x4f8fd6, 0xe8402f, 0x6cc3a0, 0x9b7fd1, 0xff8a2b, 0x3a3f47, 0xf4f2ec, 0x4f8fd6, 0xf2c14e];
  const birds = birdCols.map((c, n) => ({ g: bird(kit, scene, c, 0.95), ph: n * 0.63, n }));
  const taken = kit.bubble(scene, 'TAKEN!', [0, 0, 0], 1.3);
  const gusB = kit.bubble(scene, 'Rude.', [0, 0, 0], 1.1);
  // flock that circles the towers in the finale
  const flock = birdCols.concat(birdCols).map((c, n) => ({ g: bird(kit, scene, c, 1.6), n }));

  // S5/S6 sun rays (light reaching / missing the trees)
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const rays = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 30, 1.4), rayMat); m.geometry.translate(0, -15, 0); scene.add(m); m.visible = false; rays.push(m); }

  // labels
  const lblHot = kit.label(scene, 'HOT', [-4, 40, 16], 7, { color: '#ffd35a' });
  const lblSmog = kit.label(scene, 'SMOG', [0, 0, 0], 3.6, { color: '#ffffff' });
  const lblShade = kit.label(scene, 'NO SUN', [0, 0, 0], 1.9);
  const lblSky = kit.label(scene, 'SUN FOR EVERY TREE', [0, 0, 0], 2.4, { color: '#ffd35a' });
  const lblHeavy = kit.label(scene, 'HEAVY', [0, 0, 0], 1.6, { depthTest: false });
  const lbl1m = kit.label(scene, '> 1 m deep', [0, 0, 0], 0.9, { color: '#ffd35a', depthTest: false });
  const lblMax = kit.label(scene, 'BUILT FOR THE HEAVIEST', [0, 0, 0], 1.2, { depthTest: false });
  const lblWind = kit.label(scene, 'WIND', [0, 0, 0], 4.5);
  const lblCable = kit.label(scene, 'SAFETY CABLES', [0, 0, 0], 0.7, { depthTest: false });
  const lblCage = kit.label(scene, 'STEEL CAGE', [0, 0, 0], 0.7, { depthTest: false });
  const lblEver = kit.label(scene, 'EVERGREEN', [-20, 64, 22], 7);
  const lblDec = kit.label(scene, 'DECIDUOUS', [22, 50, -20], 7, { color: '#ffd35a' });
  const lblTrees = kit.label(scene, '800 trees', [26, 130, 10], 13);
  const lblShrubs = kit.label(scene, '5,000 shrubs', [26, 116, 10], 11);
  const lblPlants = kit.label(scene, '15,000 plants', [26, 103, 10], 11);
  const lblHa = kit.label(scene, '= 2 hectares of forest', [26, 90, 10], 10, { color: '#b9f08c' });
  const title = kit.label(scene, 'BOSCO VERTICALE', [26, 140, 10], 14);
  const sub = kit.label(scene, 'Milan · 2014', [26, 129, 10], 7);
  const gusTop = kit.pigeon(scene, 1.4); gusTop.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0);
  [lbl112, lbl80, lblHot, lblSmog, lblShade, lblSky, lblHeavy, lbl1m, lblMax, lblWind, lblCable, lblCage, lblEver, lblDec, lblTrees, lblShrubs, lblPlants, lblHa, title, sub, nextB, taken, gusB, lbl150, lblTank, lblSensor].forEach(o => (o.visible = false));

  // Gus path in S18: flies in, lands on the crown, birds burst out, Gus flees
  const tLand = T0(18) + 1.3, tBurst = T0(18) + 2.4, tFlee = T0(18) + 3.3;
  const gusCrown = t => { const p = pose(GB, t); const b = toW(GB, p.tu, p.y + 1.55, p.zOut - 0.6); return b.add(V3(Math.sin(p.a) * 2.4 * p.s, (1.5 + 0.9 + 1.0) * p.s, 0)); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    updBalc(t);
    const grown = t >= T0(4) + 1;
    plot.visible = !grown; park.visible = grown;

    // S1 towers slam up
    TW.forEach((T, n) => { const k = prog(t, T0(1) + 0.2 + n * 0.5, 0.8, ease.back); T.g.visible = k > 0.001; T.g.scale.y = Math.max(0.001, k); });
    showPop(lbl112, t, at(/^112/, T0(1), T0(1) + 2.5), T0(2)); showPop(lbl80, t, at(/^80/, T0(1), T0(1) + 1.8), T0(2));
    // S2-3 heat on the glass, smog
    glassMat.emissiveIntensity = 0.42 * prog(t, T0(2), 0.6) * (1 - prog(t, T0(4), 0.8)) * (0.85 + 0.15 * Math.sin(t * 9));
    showPop(lblHot, t, T0(2) + 0.2, T0(4));
    smog.forEach((s, n) => {
      const ph = ((t * 0.35 + s.ph) % 1), live = t < T0(4) + 0.6;
      s.m.visible = live; if (!live) return;
      const x = -60 + ((n * 7.3) % 70) + ph * 8;
      s.m.position.set(x, 0.8 + ph * 11, 55 + (n * 3.7) % 14); s.m.scale.setScalar(0.6 + ph * 2.6);
    });
    smogMat.opacity = 0.55 * (1 - prog(t, T0(4), 0.6));
    lblSmog.position.set(-26, 9, 60); showPop(lblSmog, t, at(/^smog/i, T0(3), T0(3) + 2.2), T0(4));

    // hero balcony follows its slot; detail props by sentence
    {
      const p = heroPose(t);
      hero.visible = p.e > 0.001;
      hero.position.copy(toW(HB, p.u, p.y, TA.h)); hero.rotation.set(0, HB.th, 0);
      hero.scale.set(1, 1, Math.max(0.001, p.e));
      // S7 the slab sags under the weight, S8 back level
      const sag = prog(t, T0(7) + 0.5, 0.8, ease.out) * (1 - prog(t, T0(8) + 2.6, 0.8)) * 0.07 + (t > T0(7) + 0.5 && t < T0(8) + 2.6 ? Math.sin(t * 14) * 0.004 : 0);
      hero.rotation.x = sag;
      hTree.scale.setScalar(Math.max(0.001, p.g * lerp(0.62, 1.4, p.k)));
      hTree.position.x = 1.5 * p.k; hTree.rotation.z = -p.a; hTree.children[0].scale.set(1, 1.5, 1); hCrown.position.y = 2.4; hCrown.scale.set(1.55, 1.15, 1.55);
      hShrubs.forEach(m => m.scale.setScalar(Math.max(0.001, p.g * 1.35))); hDrape.scale.set(Math.max(0.001, p.g * 3.7), Math.max(0.001, p.g * 0.7), 0.4); hDrape.visible = !(t >= T0(8) && t < T0(9)) && !(t >= T0(12) && t < T0(14)) && !(t >= T0(17) && t < T0(18));
      arrows.forEach((g, n) => { const k = prog(t, T0(7) + 0.2 + n * 0.12, 0.4, ease.back); g.visible = t >= T0(7) && t < T0(8) + 0.5 && k > 0.01; g.scale.setScalar(Math.max(0.001, k)); g.position.y = 6.2 + Math.abs(Math.sin(t * 6 + n)) * 0.4; });
      const xray = t >= T0(8) && t < T0(9);
      hPlMat.opacity = xray ? lerp(1, 0.25, prog(t, T0(8), 0.5)) : 1; hPlMat.depthWrite = !xray;
      hSlab.material.opacity = xray ? lerp(1, 0.45, prog(t, T0(8) + 2.2, 0.5)) : 1; hSlab.material.depthWrite = !xray;
      soil.visible = xray || (t >= T0(7) && t < T0(8));
      soil.position.y = t < T0(8) ? lerp(6, 0.55, prog(t, T0(7) + 0.9, 0.5, ease.in)) : 0.55;
      rebar.visible = xray && t > T0(8) + 2.2; rebar.children.forEach((r, n) => kit.growRod(r, prog(t, T0(8) + 2.2 + n * 0.05, 0.4)));
      const dk = xray ? prog(t, at(/^meter/i, T0(8), T0(8) + 1.4) - 0.2, 0.5, ease.out) : 0;
      dimR.visible = dk > 0.01; kit.growRod(dimR, dk); dimT.forEach(m => (m.visible = dk > 0.5));
      rootBall.visible = (t >= T0(12) && t < T0(14)) || xray;
      // S12-13 straps, cables, cage
      const s13 = t >= T0(12) && t < T0(14);
      straps.forEach((m, n) => { const k = prog(t, T0(13) + 0.3 + n * 0.15, 0.4, ease.back); m.visible = s13 && k > 0.01; m.scale.set(Math.max(0.001, k), 1, 1); });
      const tCab = at(/^cables/i, T0(13), T0(13) + 2.3) - 0.9;
      cables.forEach((c, n) => { c.visible = s13; kit.growRod(c, s13 ? prog(t, tCab + n * 0.12, 0.6, ease.out) : 0); });
      const tCage = at(/^cage/i, T0(13), T0(13) + 4) - 0.3, ck = prog(t, tCage, 0.6, ease.back);
      cage.visible = s13 && ck > 0.01; cage.scale.set(Math.max(0.001, ck), Math.max(0.001, ck), Math.max(0.001, ck)); cage.rotation.y = (1 - ck) * 2;
      hPlMat.opacity = s13 ? 0.35 : hPlMat.opacity; if (s13) hPlMat.depthWrite = false;
      // S17 irrigation
      const s17 = t >= T0(17) && t < T0(18);
      drip.visible = s17; sensor.visible = s17;
      sensorLed.emissiveIntensity = 0.4 + 1.2 * (Math.sin(t * 8) > 0);
      drops.forEach((d, n) => { const ph = (t * 1.6 + n / drops.length) % 1; d.visible = s17 && t > T0(17) + 0.6; d.position.set(-3.9 + (n % 7) * 1.3, 1.55 - ph * 0.9, BD - 0.95); });
      riser.visible = s17; branches.forEach(b => (b.visible = s17)); tank.visible = s17;
      flow.forEach((m, n) => { m.visible = s17; m.position.y = 2 + ((t * 9 + n * 2.5) % 58); });
      showPop(lblTank, t, at(/^filtered/i, T0(17), T0(17) + 3.2), T0(18));
      lblSensor.position.copy(heroW(t, 2.2, 3.3, BD - 0.2)); showPop(lblSensor, t, T0(17) + 0.3, T0(18));
      // label positions on the hero balcony
      lblHeavy.position.copy(heroW(t, 0, 7.8, BD - 0.6)); showPop(lblHeavy, t, at(/^heavy/i, T0(7), T0(7) + 1), T0(8));
      lbl1m.position.copy(heroW(t, 4.55, 2.2, BD + 0.6)); showPop(lbl1m, t, at(/^meter/i, T0(8), T0(8) + 1.4), T0(9));
      lblMax.position.copy(heroW(t, 0, -1.4, BD + 0.4)); showPop(lblMax, t, at(/^heaviest/i, T0(8), T0(8) + 4), T0(9));
      lblCable.position.copy(heroW(t, -3.0, 4.3, BD + 0.4)); showPop(lblCable, t, tCab + 0.5, T0(14));
      lblCage.position.copy(heroW(t, 1.5, -0.6, BD + 0.6)); showPop(lblCage, t, tCage + 0.3, T0(14));
    }

    // S5 shade / S6 sun rays on the south face of tower A
    {
      const s5 = t >= T0(5) && t < T0(6), s6 = t >= T0(6) && t < T0(7);
      rayMat.opacity = s5 ? 0.25 : s6 ? 0.35 * prog(t, T0(6) + 1.4, 0.8) : 0;
      const col = balc.filter(b => b.ti === 0 && b.face === 0 && b.slot === 0 && b.f >= 6 && b.f <= 13);
      rays.forEach((r, n) => {
        const b = col[n]; r.visible = (s5 && n === col.length - 1) || (s6 && t > T0(6) + 1.4);
        const p = pose(b, t), w = toW(b, p.tu, p.y + 9, p.zOut - 0.6);
        r.position.copy(w); r.rotation.set(0.2, 0, 0); r.scale.y = s5 ? 0.25 : 0.25;
      });
      const lb = balc.find(b => b.ti === 0 && b.face === 0 && b.slot === 0 && b.f === 8);
      const lp = pose(lb, t); lblShade.position.copy(toW(lb, lp.tu, lp.y + 3.2, lp.zOut + 0.5)); showPop(lblShade, t, at(/^shade/i, T0(5), T0(5) + 3.5), T0(6));
      lblSky.position.set(-3, 50, 24); showPop(lblSky, t, at(/^sky/i, T0(6), T0(6) + 3.2), T0(7));
    }

    // S9-S11 wind streaks: around the top of tower A, then in the lab
    {
      const inTop = t >= T0(9) + 0.2 && t < T0(11), inLab = t >= T0(11) && t < T0(12);
      streaks.forEach((m, n) => {
        m.visible = inTop || inLab; if (!m.visible) return;
        const ph = ((t * (inLab ? 1.6 : 1.1) + n * 0.137) % 1);
        if (inLab) m.position.set(LX - 14 + (n % 8) * 4 + Math.sin(n) * 1.5, 1.5 + (n % 5) * 2.2, -10 + ph * 34), m.rotation.y = Math.PI / 2;
        else m.position.set(-40 + ph * 80, 82 + (n % 10) * 3.2, 17 + (n % 4) * 2.2), m.rotation.y = 0;
      });
      showPop(lblWind, t, at(/^wind/i, T0(10), T0(10) + 1.3), T0(11)); lblWind.position.set(-6, 104, 22);
    }
    // lab: fans spin, tree whips
    fans.forEach((f, n) => (f.rotor.rotation.z = t * 14 + n));
    {
      const wl = prog(t, T0(11) + 0.4, 1.2);
      const a = wl * (0.3 + 0.12 * Math.sin(t * 13) + 0.08 * Math.sin(t * 29));
      labTree.rotation.x = a; ltC.position.y = 3.4 + 1.2; ltC.scale.set(1, 1 - a * 0.4, 1 + a * 0.5);
      labTech.forEach((p, n) => (p.rotation.z = Math.sin(t * 3 + n) * 0.05));
      lbl150.position.set(LX + 5.5, 10, 5); showPop(lbl150, t, at(/^150/, T0(11), T0(11) + 3), T0(12));
    }

    // S14 species labels
    showPop(lblEver, t, at(/^evergreen/i, T0(14), T0(14) + 1.6), T0(15)); showPop(lblDec, t, at(/^northeast/i, T0(14), T0(14) + 4), T0(15));

    // S15-16 gardeners abseil + falling leaves
    {
      const live = t >= T0(15) - 0.1 && t < T0(17);
      gards.forEach((gd, n) => {
        const y = gardY(gd, t), z = TA.h + BD + 1.3;
        gd.g.visible = live; gd.rope.visible = live;
        gd.g.position.set(gd.u, y, z); gd.g.rotation.set(-0.15, 0, 0);
        gd.g.userData.arm.rotation.x = -0.6 + Math.sin(t * 9 + n) * 0.5;
        gd.rope.position.set(gd.u, y + 2, z); gd.rope.scale.y = Math.max(0.01, TA.H + 0.6 - y - 2);
        gd.rope.rotation.set(0, 0, 0);
      });
      leaves.forEach((l, n) => {
        const gd = gards[n % 3], ph = ((t * 0.9 + n * 0.173) % 1), y0 = gardY(gd, t - ph * 1.1);
        l.visible = live && t > T0(15) + 0.4;
        l.position.set(gd.u + Math.sin(n * 1.7 + t * 2) * 1.6, y0 + 1.5 - ph * 7, TA.h + BD + 0.6 + Math.cos(n) * 1.2);
        l.rotation.set(t * 3 + n, n, t * 2);
      });
    }

    // S18 Gus + songbirds
    {
      const live = t >= T0(18) && t < T0(19);
      gus.visible = live;
      const crown = gusCrown(t);
      if (live) {
        if (t < tLand) { const k = prog(t, T0(18), tLand - T0(18), ease.out); gus.position.copy(crown.clone().add(V3(lerp(14, 0, k), lerp(8, 0, k), lerp(10, 0, k)))); gus.rotation.set(0, -2.4, 0); gus.userData.flap(t, true); }
        else if (t < tFlee) { gus.position.copy(crown); gus.rotation.set(0, -1.57 + Math.sin(t * 3) * 0.3, 0); gus.userData.flap(t, false); }
        else { const d = t - tFlee; gus.position.copy(crown.clone().add(V3(-d * 9, d * 3 + Math.sin(d * 20) * 0.4, d * 6))); gus.rotation.set(0, 2.5, 0.3); gus.userData.flap(t, true); }
      }
      birds.forEach(bd => {
        const d = t - tBurst; bd.g.visible = live && d > 0;
        if (!bd.g.visible) return;
        const a = bd.ph * 10 + d * (2.2 + bd.n * 0.1), r = lerp(0.5, 2.6 + (bd.n % 3) * 0.6, Math.min(1, d * 2));
        const target = d < 0.9 ? crown : gus.position;
        bd.g.position.set(target.x + Math.cos(a) * r, target.y + 0.6 + Math.sin(a * 1.3) * 1.0 + (bd.n % 4) * 0.25, target.z + Math.sin(a) * r);
        bd.g.rotation.y = -a; bd.g.userData.flap(t, bd.ph);
      });
      taken.position.copy(crown.clone().add(V3(-1.6, 2.2, 0.8))); showPop(taken, t, tBurst + 0.25, T0(19));
      gusB.position.copy(gus.position.clone().add(V3(0.4, 1.8, 0))); showPop(gusB, t, tFlee + 0.3, T0(19));
    }

    // S19 numbers, flock circling
    {
      showPop(lblTrees, t, at(/^800/, T0(19), T0(19) + 1.2), T0(20)); showPop(lblShrubs, t, at(/^5/, T0(19), T0(19) + 2.4), T0(20));
      showPop(lblPlants, t, at(/^15/, T0(19), T0(19) + 3.6), T0(20)); showPop(lblHa, t, at(/^hectares/i, T0(19), T0(19) + 5), T0(20));
      flock.forEach(fb => {
        const live = t >= T0(19); fb.g.visible = live; if (!live) return;
        const a = t * 0.35 + fb.n * 0.31, r = 34 + (fb.n % 5) * 4;
        fb.g.position.set(20 + Math.cos(a) * r, 70 + (fb.n % 7) * 5 + Math.sin(t * 2 + fb.n) * 2, -10 + Math.sin(a) * r);
        fb.g.rotation.y = -a - Math.PI / 2; fb.g.userData.flap(t, fb.n);
      });
    }
    // S20-21 titles, Gus on the roof edge of tower A
    showPop(title, t, T0(20) + 0.4, T0(20) + 2.9); showPop(sub, t, T0(20) + 0.9, T0(20) + 2.9);
    {
      const top = V3(TA.cx + 5, TA.H + 0.25, TA.cz + TA.h - 0.6);
      const gk = prog(t, T0(20) + 1.4, 1.5, ease.out);
      gusTop.visible = t >= T0(20) + 1.4;
      gusTop.position.set(top.x + lerp(28, 0, gk), top.y + lerp(16, 0, gk), top.z + lerp(26, 0, gk));
      gusTop.rotation.y = -1.2 + Math.sin(t * 2) * 0.2 * (gk > 0.98); gusTop.userData.flap(t, gk < 0.98);
      nextB.position.set(top.x + 0.4, top.y + 2.6, top.z); showPop(nextB, t, T0(21) + 0.4, 1e9);
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const hw = (t, lx, ly, lz) => heroW(t, lx, ly, lz).toArray();
  const tH = T0(7) + 1;   // pose sample for the hero (fully extended + staggered by then)
  dir.add({ t0: 0, from: { pos: [170, 2.6, 60], look: [120, 4, 58] }, to: { pos: [40, 3.6, 62], look: [5, 10, 20] }, ease: ease.linear, push: 0, drift: 0.12 })   // S0 fly down the avenue
    .add({ t0: T0(1), from: { pos: [70, 10, 95], look: [10, 40, -10] }, to: { pos: [95, 40, 135], look: [20, 55, -12] }, drift: 0.25 })                     // S1 towers slam up
    .add({ t0: T0(2), from: { pos: [12, 52, 34], look: [-2, 48, 13] }, to: { pos: [6, 49, 26], look: [-4, 47, 13] }, push: 0.1, drift: 0.2 })                // S2 close on glass
    .add({ t0: T0(3), from: { pos: [-44, 2.6, 78], look: [-16, 5, 40] }, to: { pos: [-24, 3.6, 78], look: [-6, 16, 26] }, drift: 0.15 })                     // S3 street: heat + smog
    .add({ t0: T0(4), from: { pos: [34, 6, 46], look: [0, 12, 12] }, to: { pos: [48, 82, 62], look: [0, 70, 6] }, ease: ease.inOut, drift: 0.12 })          // S4 balconies roll up the tower
    .add({ t0: T0(5), from: { pos: [-1, 22, 30], look: [-6, 38, 15] }, to: { pos: [4, 26, 27], look: [-5, 40, 15] }, push: 0.06, drift: 0.18 })             // S5 under stacked balconies
    .add({ t0: T0(6), from: { pos: [-28, 34, 66], look: [-2, 44, 10] }, to: { pos: [22, 48, 64], look: [0, 46, 10] }, drift: 0.1 })                         // S6 zigzag
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(0.95, -0.95, k), r = lerp(13, 8, k); return { pos: hw(tH, Math.sin(a) * r, lerp(6, 2.6, k) + Math.sin(u * 11) * 0.35, BD - 0.6 + Math.cos(a) * r), look: hw(tH, lerp(0, 1.5, k), lerp(2.6, 1.2, k), BD - 0.6) }; })   // S7-8 hero balcony
    .add({ t0: T0(9), from: { pos: [30, 96, 40], look: [0, 96, 14] }, to: { pos: [14, 104, 34], look: [-2, 100, 14] }, drift: 0.25 })                      // S9-10 windy top
    .add({ t0: T0(11), from: { pos: [LX + 22, 4, 26], look: [LX, 4, 3] }, to: { pos: [LX + 13, 6.5, 17], look: [LX - 1, 5, 2] }, drift: 0.3 })                // S11 hurricane lab
    .follow(T0(12), (t, u) => { const k = ease.inOut(u), a = lerp(0.95, -0.45, k), r = lerp(11, 8.5, k); return { pos: hw(tH, 1.5 + Math.sin(a) * r, lerp(4.6, 3.4, k), BD - 0.6 + Math.cos(a) * r), look: hw(tH, 1.5, lerp(2.4, 1.6, k), BD - 0.6) }; })   // S12-13 restraints
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 95, radius2: 80, height: 62, height2: 58, a0: -0.6, a1: 1.9, lookY: 56 }, push: 0 })             // S14 species by side
    .follow(T0(15), (t, u) => { const g = gards[1], y = gardY(g, t); return { pos: [g.u + 7 - u * 3, y + 3.5, TA.h + 13], look: [g.u, y + 0.5, TA.h + 3] }; })     // S15-16 abseil
    .add({ t0: T0(17), from: { pos: hw(tH, 8, 4.5, 14), look: hw(tH, -2.5, 1.2, BD - 0.6) }, to: { pos: hw(tH, -6, 3.0, 13), look: hw(tH, -2.5, 1.8, BD - 0.6) }, push: 0.06, drift: 0.12 })   // S17 irrigation
    .follow(T0(18), (t, u) => { const c = gusCrown(tLand); return { pos: [c.x + 7 - u * 5, c.y + 2.4 - u * 0.6, c.z + 10.5 - u * 1.5], look: [c.x - u * 2.2, c.y + 1.2, c.z] }; })  // S18 Gus gag
    .add({ t0: T0(19), orbit: { center: [26, 0, -18], radius: 185, radius2: 150, height: 90, height2: 70, a0: 0.2, a1: 1.3, lookY: 72 }, push: 0 })          // S19 finale numbers
    .follow(T0(20), (t, u) => {                                                                                                                                 // S20-21 golden hero -> Gus
      const top = V3(TA.cx + 5, TA.H + 1, TA.cz + TA.h - 0.6), k = ease.inOut(clamp((u - 0.48) / 0.5));
      const a = 0.9 - u * 1.0, far = V3(26 + Math.sin(a) * 175, 70 - u * 6, -18 + Math.cos(a) * 175);
      const near = V3(top.x + Math.sin(a + 0.3) * 6.5, top.y + 2.2, top.z + Math.cos(a + 0.3) * 6.5);
      const lk = V3(26, 82, -18).lerp(top, k);
      return { pos: far.lerp(near, k).toArray(), look: lk.toArray() };
    });

  dir.punch([T0(2), T0(5), T0(9), T0(12), T0(15), at(/^112/, T0(1)), at(/^80/, T0(1)), at(/^heavy/i, T0(7)), at(/^wind/i, T0(10)), at(/^150/, T0(11)), at(/^cage/i, T0(13)), tBurst + 0.25,
    at(/^800/, T0(19)), at(/^15/, T0(19)), at(/^hectares/i, T0(19)), T0(20) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // visibility checks for close shots (logged, not fatal)
  const occ = towerOcc.concat([slabs, planters, crowns]);
  const check = (name, tt, target) => {
    updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true);
    [slabs, planters, crowns].forEach(m => { m.computeBoundingSphere(); m.boundingSphere = null; });
    if (!kit.isClear(occ, camera.position.toArray(), target.toArray ? target.toArray() : target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`);
  };
  for (const tt of [T0(7) + 0.3, T0(8) + 2, T0(9) - 0.2, T0(12) + 0.3, T0(14) - 0.3, T0(17) + 1, T0(18) - 0.2]) check('hero', tt, heroW(tt, 0, 1.8, BD - 0.6));
  for (const tt of [T0(18) + 0.4, tLand + 0.5, tFlee]) check('gus', tt, gusCrown(tt));
  for (const tt of [T0(16), T0(17) - 0.2]) { const g = gards[1]; check('gardener', tt, [g.u, gardY(g, tt) + 1, TA.h + BD + 1.3]); }
  check('roof gus', T1(21) - 0.1, [TA.cx + 5, TA.H + 1, TA.cz + TA.h - 0.6]);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: T0(1) + 1.1, type: 'thud' }, { t: T0(7) + 1.4, type: 'thud' }, { t: T0(6) + 1.8, type: 'ding' });
  [at(/^112/, T0(1)), at(/^80/, T0(1)), T0(2) + 0.2, at(/^heavy/i, T0(7)), at(/^meter/i, T0(8)), at(/^wind/i, T0(10)), at(/^150/, T0(11)), tCabPop(), tBurst + 0.25, tFlee + 0.3,
    at(/^800/, T0(19)), at(/^5/, T0(19)), at(/^15/, T0(19)), at(/^hectares/i, T0(19)), T0(20) + 0.4, T0(21) + 0.4].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  function tCabPop() { return at(/^cables/i, T0(13), T0(13) + 2.3) - 0.4; }

  console.error(`bosco-verticale: ${NB} balconies, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

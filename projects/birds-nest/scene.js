// Beijing National Stadium ("Bird's Nest") — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { A, B, RIM, OPEN, skin, segMatrix, instSegs, weaveSegs, bowlGeo, tierPoint, crackleTextures, eiffel, liveLabel, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- world: Olympic Green, roads, Beijing ----------------
  kit.plane(scene, [5000, 5000], 0xe3dccd, [0, -0.05, 0]);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(0xd6cfc0)); plaza.rotation.x = -Math.PI / 2; plaza.scale.set(235, 210, 1); plaza.position.y = 0.02; plaza.receiveShadow = true; scene.add(plaza);
  for (const z of [-300, 300]) kit.box(scene, [1600, 0.1, 22], 0x4a4d52, [0, 0, z]);
  for (const x of [-330, 330]) kit.box(scene, [22, 0.1, 1600], 0x4a4d52, [x, 0, 0]);
  for (let x = -760; x < 760; x += 12) for (const z of [-300, 300]) kit.box(scene, [5, 0.13, 0.4], 0xf2f2f2, [x, 0, z]);
  const rT = rng(8);
  for (let x = -300; x <= 300; x += 16) for (const z of [-275, 275]) kit.tree(scene, [x + rT() * 4, 0, z], 1.6 + rT() * 0.6);
  for (let z = -260; z <= 260; z += 16) for (const x of [-305, 305]) kit.tree(scene, [x, 0, z + rT() * 4], 1.6 + rT() * 0.6);
  // Water Cube next door + city beyond the ring roads
  const cube = kit.box(scene, [177, 31, 177], 0x86c8ea, [-560, 0, 120], { roughness: 0.3 });
  kit.city(scene, [-1000, -1000, 1000, -360], { seed: 41, minH: 15, maxH: 110, cell: 46, fill: 0.55 });
  kit.city(scene, [-1000, 360, 1000, 1000], { seed: 42, minH: 15, maxH: 90, cell: 46, fill: 0.55 });
  kit.city(scene, [380, -360, 1000, 360], { seed: 43, minH: 15, maxH: 80, cell: 46, fill: 0.55 });
  void cube;

  // traffic on the ring roads
  const cars = [];
  for (let n = 0; n < 56; n++) {
    const road = n % 4, lane = (n >> 2) % 2, dirn = lane ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ c, road, off: (lane ? 5 : -5), v: dirn * (14 + (n % 5) * 2), x0: (n * 113) % 1500 });
  }
  on(t => cars.forEach(k => {
    const u = -750 + (((k.x0 + k.v * t) % 1500) + 1500) % 1500;
    if (k.road < 2) { k.c.position.set(u, 0, (k.road ? 300 : -300) + k.off); k.c.rotation.y = k.v > 0 ? 0 : Math.PI; }
    else { k.c.position.set((k.road === 2 ? 330 : -330) + k.off, 0, u); k.c.rotation.y = k.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));

  // fans streaming toward the site from the south plaza (hook) and all around
  const fans = kit.crowd(scene, 260, [-34, 160, 34, 330], 0.02, 5).map((p, n) => ({ p, z0: p.position.z, v: 1.4 + (n % 5) * 0.25 }));
  on(t => fans.forEach((f, n) => { f.p.position.z = 160 + (((f.z0 - 160 - f.v * t) % 170) + 170) % 170; f.p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));
  const ring = kit.crowd(scene, 160, [-1, -1, 1, 1], 0.02, 6).map((p, n) => ({ p, a: (n / 160) * Math.PI * 2, r0: (n * 37) % 40 }));
  on(t => ring.forEach((f, n) => { const r = 185 + ((f.r0 - t * 1.6) % 40 + 40) % 40; f.p.position.set(Math.cos(f.a) * r * 1.0, Math.abs(Math.sin(t * 8 + n)) * 0.1, Math.sin(f.a) * r * 0.88); }));
  // flags on the plaza
  const flags = [];
  for (let n = 0; n < 10; n++) {
    const x = (n % 2 ? 1 : -1) * 40, z = 175 + Math.floor(n / 2) * 30;
    kit.box(scene, [0.4, 14, 0.4], 0xeeeeee, [x, 0, z]);
    const f = kit.box(scene, [5, 3, 0.2], [0xe8402f, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xffffff][n % 5], [x + 2.6, 11, z], { unique: true });
    flags.push(f);
  }
  on(t => flags.forEach((f, n) => (f.rotation.y = Math.sin(t * 3 + n) * 0.35)));

  // the empty site (hook): survey stakes around the oval
  const site = new THREE.Group(); scene.add(site);
  const dirt = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(0xc9b48f)); dirt.rotation.x = -Math.PI / 2; dirt.scale.set(A, B, 1); dirt.position.y = 0.05; site.add(dirt);
  for (let n = 0; n < 40; n++) { const a = (n / 40) * Math.PI * 2; kit.box(site, [0.6, 3, 0.6], 0xff6b3d, [A * Math.cos(a), 0, B * Math.sin(a)]); }
  const lbl91 = kit.label(scene, '91,000 FANS', [0, 26, 120], 14);

  // ---------------- the concrete bowl ----------------
  const bowl = new THREE.Group(); scene.add(bowl);
  const BOWL = { inX: 78, inZ: 52, outX: 151, outZ: 132, h: 44 }, TIERS = 14;
  const bowlMesh = new THREE.Mesh(bowlGeo({ tiers: TIERS, ...BOWL }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  bowlMesh.castShadow = bowlMesh.receiveShadow = true; bowl.add(bowlMesh);
  const disc = (rx, rz, y, c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(c)); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.y = y; m.receiveShadow = true; bowl.add(m); return m; };
  disc(BOWL.inX, BOWL.inZ, 0.3, 0xb5533c); disc(64, 40, 0.4, 0x7fbf5e); disc(52, 30, 0.45, 0x8ccd69);
  // fans in the seats (instanced)
  const seatList = [], rS = rng(91);
  for (let i = 0; i < TIERS; i++) { const n = Math.round(150 + i * 14); for (let j = 0; j < n; j++) seatList.push({ i, a: (j + rS() * 0.6) / n * Math.PI * 2, p: tierPoint(TIERS, i, (j + rS() * 0.6) / n * Math.PI * 2, BOWL), ph: rS() * 6 }); }
  seatList.sort((a, b) => a.i - b.i || a.a - b.a);
  const seatMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 1.7, 1.1), kit.mat(0xffffff, { unique: true }), seatList.length);
  const cols = [0x161616, 0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x3a3f47].map(c => new THREE.Color(c));
  seatList.forEach((s, n) => seatMesh.setColorAt(n, cols[n % cols.length]));
  seatMesh.frustumCulled = false; bowl.add(seatMesh);
  const _m = new THREE.Matrix4();
  const placeSeats = (t, cheer) => { seatList.forEach((s, n) => { _m.makeTranslation(s.p.x, s.p.y + 0.85 + (cheer ? Math.abs(Math.sin(t * 7 + s.ph)) * 0.7 * cheer : 0), s.p.z); seatMesh.setMatrixAt(n, _m); }); seatMesh.instanceMatrix.needsUpdate = true; };
  placeSeats(0, 0);
  // a few full-size fans on the front rows for the rain beat
  const frontA = Math.PI * 0.5;
  const front = [];
  for (let n = 0; n < 7; n++) { const p = tierPoint(TIERS, 6 + (n % 2), frontA - 0.12 + n * 0.04, BOWL); front.push(kit.person(bowl, [p.x, p.y, p.z], 1.6)); }
  const fp = tierPoint(TIERS, 7, frontA, BOWL);
  const bubRoof = kit.bubble(scene, 'No roof?!', [fp.x - 4, fp.y + 5, fp.z], 4.5);
  const bubBoring = kit.bubble(scene, 'Boring…', [fp.x + 14, fp.y + 6, fp.z - 4], 4);

  // ---------------- the steel nest ----------------
  const nest = new THREE.Group(); scene.add(nest);
  const rW = rng(2008);
  const { prim, sec, infill } = weaveSegs(rW);
  const steelMat = kit.mat(0xa7adb4, { unique: true, roughness: 0.55, metalness: 0.25 });
  const secMat = kit.mat(0x9aa1a8, { unique: true, roughness: 0.6, metalness: 0.2 });
  const infillMat = kit.mat(0xa7adb4, { unique: true, roughness: 0.55, metalness: 0.25 });
  const primMesh = instSegs(nest, steelMat, prim), secMesh = instSegs(nest, secMat, sec), infMesh = instSegs(nest, infillMat, infill);
  // reveal schedule: ground up, roof next, infill last
  const BUILD0 = T0(4) + 0.15, BUILD1 = T0(6) - 0.5;
  const all = [...prim.map(s => ({ s, mesh: primMesh })), ...sec.map(s => ({ s, mesh: secMesh, late: 0.12 })), ...infill.map(s => ({ s, mesh: infMesh }))];
  all.forEach((e, i) => { e.i = (e.mesh === primMesh ? prim : e.mesh === secMesh ? sec : infill).indexOf(e.s); e.key = e.s.s / 2.35 + (e.late || 0) + ((e.s.th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) * 0.012; });
  const kMax = Math.max(...all.map(e => e.key));
  all.forEach(e => (e.tr = BUILD0 + (e.key / kMax) * (BUILD1 - BUILD0 - 0.6)));
  const tmpA = V3(0, 0, 0), tmpB = V3(0, 0, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  let lastBuildState = null;
  const setWeave = (t, infillK) => {
    const building = t >= BUILD0 - 0.05 && t < BUILD1 + 0.2;
    const state = t < BUILD0 ? 'none' : building ? 'b' : 'done' + Math.round(infillK * 200);
    if (state === lastBuildState && state !== 'b') return; lastBuildState = state;
    for (const e of all) {
      let M;
      if (t < e.tr) M = ZERO;
      else {
        const k = prog(t, e.tr, 0.6, ease.out);
        if (k >= 1 && e.mesh !== infMesh) M = e.s.M;
        else {
          let drop = 45 * (1 - k), sc = 1;
          if (e.mesh === infMesh && infillK > 0) { drop -= 0; sc = 1 - infillK; drop += infillK * 25 * (1 + (e.i % 5) * 0.3); }
          if (sc <= 0.01) M = ZERO;
          else { tmpA.copy(e.s.a); tmpB.copy(e.s.b); tmpA.y += drop; tmpB.y += drop; M = segMatrix(tmpA, tmpB, e.s.w * sc, e.s.h * sc, new THREE.Matrix4()); }
        }
      }
      e.mesh.setMatrixAt(e.i, M);
    }
    primMesh.instanceMatrix.needsUpdate = secMesh.instanceMatrix.needsUpdate = infMesh.instanceMatrix.needsUpdate = true;
  };

  // the 24 trussed columns (x-ray beat)
  const colSegs = [];
  for (let k = 0; k < 24; k++) {
    const th0 = (k / 24) * Math.PI * 2;
    for (let s = 0; s < 0.999; s += 1 / 9) {
      for (const d of [1, -1]) colSegs.push({ a: skin(th0 + 0.62 * d * s, s), b: skin(th0 + 0.62 * d * (s + 1 / 9), s + 1 / 9), w: 4.6, h: 4.2, k });
      colSegs.push({ a: skin(th0 + 0.62 * s, s + 1 / 18), b: skin(th0 - 0.62 * s, s + 1 / 18), w: 1.6, h: 1.6, k });
    }
  }
  const colMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const colMesh = instSegs(scene, colMat, colSegs);
  const lblCount = liveLabel(scene, [0, 135, 0], 55, { maxChars: 3 });
  const lblCols = kit.label(scene, 'TRUSSED COLUMNS', [0, 95, 0], 26);

  // sliding roof that never got built
  const slide = new THREE.Group(); scene.add(slide);
  const RY = 74;
  for (const z of [-46, 46]) kit.box(slide, [330, 2, 3], 0x7d848b, [0, RY - 3, z]);
  for (const x of [-150, 150]) for (const z of [-46, 46]) kit.box(slide, [2, RY - 3 - 38, 2], 0x7d848b, [x, 38, z]);
  const panelMat = kit.mat(0xd8dde2, { unique: true, transparent: true });
  const panels = [-1, 1].map(sx => { const g = new THREE.Group(); slide.add(g); kit.box(g, [76, 3, 98], 0, [0, 0, 0], { material: panelMat }); for (let x = -30; x <= 30; x += 15) kit.box(g, [1.2, 1.2, 98], 0x8e959c, [x, 3, 0]); g.userData.sx = sx; return g; });
  const warn = kit.label(scene, '!', [0, RY + 22, 0], 22, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblMore = kit.label(scene, '+ MORE STEEL', [0, RY + 38, 60], 13);
  const lblBigger = kit.label(scene, 'BIGGER OPENING', [0, RY + 16, 0], 14);
  const lblSave = kit.label(scene, 'LESS STEEL · LOWER COST', [0, RY - 2, 40], 11);

  // crackle-glaze vase
  const VX = 255, VZ = 215;
  const { map: crMap, glow: crGlow } = crackleTextures(rng(17));
  crMap.repeat.set(3, 2); crGlow.repeat.set(3, 2);
  const prof = [[0, 0], [11, 0], [13, 3], [19, 14], [22, 26], [20, 36], [13, 44], [8, 50], [8, 55], [11, 59], [0, 59]].map(([x, y]) => new THREE.Vector2(x, y));
  const vaseMat = new THREE.MeshStandardMaterial({ map: crMap, emissiveMap: crGlow, emissive: new THREE.Color(0xffb64a), emissiveIntensity: 0, roughness: 0.35 });
  const vase = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), vaseMat); vase.castShadow = true; vase.position.set(VX, 0, VZ); scene.add(vase);
  const lblVase = kit.label(scene, 'CRACKLE GLAZE', [VX, 70, VZ], 9);

  // weight arrows sliding down the facade
  const arrows = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    const am = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.5, 10), am); cone.rotation.x = Math.PI; g.add(cone);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 7, 8), am); rod.position.y = 5.5; g.add(rod);
    arrows.push({ g, th: Math.PI / 2 - 0.32 + n * 0.1, ph: n * 0.37 });
  }

  // five Eiffel Towers
  const eiffels = [];
  for (let n = 0; n < 5; n++) { const g = eiffel(scene, kit); g.position.set(-300 + n * 150, 0, -470); eiffels.push(g); }
  const lbl42 = kit.label(scene, '42,000 t OF STEEL', [0, 125, 40], 52);
  const lblEif = kit.label(scene, '≈ 5 EIFFEL TOWERS', [0, 360, -470], 66);

  // ETFE cushions on the roof, PTFE membrane underneath
  const cush = [], memb = [];
  for (let i = 0; i < 72; i++) for (let j = 0; j < 5; j++) {
    const th = (i + 0.5) / 72 * Math.PI * 2, s = 1.1 + j * 0.2;
    const p = skin(th, s), q = skin(th + 0.05, s), r2 = skin(th, s + 0.1);
    const w = p.distanceTo(q) * 1.6, d = p.distanceTo(r2) * 2.1;
    cush.push({ p, w, d, rot: Math.atan2(-(q.z - p.z), q.x - p.x), th, j });
    memb.push({ p: p.clone().setY(p.y - 4.5), w, d, rot: Math.atan2(-(q.z - p.z), q.x - p.x), th, j });
  }
  const cushMat = kit.mat(0xdff3ff, { unique: true, transparent: true, opacity: 0.7, roughness: 0.2 });
  const cushMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 6), cushMat, cush.length); cushMesh.frustumCulled = false; scene.add(cushMesh);
  const membMat = kit.mat(0xffffff, { unique: true, roughness: 0.9 });
  membMat.side = THREE.DoubleSide;
  const membMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.4, 1), membMat, memb.length); membMesh.frustumCulled = false; scene.add(membMesh);
  const _o = new THREE.Object3D();
  const placeRoofList = (mesh, list, kOf, hOf) => { list.forEach((c, n) => { const k = kOf(c, n); _o.position.copy(c.p); _o.rotation.set(0, c.rot, 0); _o.scale.set(Math.max(1e-3, c.w * k), Math.max(1e-3, hOf(k)), Math.max(1e-3, c.d * k)); _o.updateMatrix(); mesh.setMatrixAt(n, _o.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
  const lblCush = kit.label(scene, 'INFLATED CUSHIONS', [0, 0, 0], 8);
  const lblMemb = kit.label(scene, 'ACOUSTIC MEMBRANE', [0, 40, -95], 8);
  // sound rings from the pitch
  const rings = [];
  for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 64), kit.mat(0xffe08a, { unique: true, transparent: true, emissive: 0xffc94a, emissiveIntensity: 0.8 })); m.rotation.x = Math.PI / 2; scene.add(m); rings.push(m); }

  // rain (instanced streaks around a moving centre)
  const RAIN = 900, rainC = V3(0, 0, 0), rainBox = [80, 70, 80];
  const rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), kit.mat(0xbcd7ea, { unique: true, transparent: true, opacity: 0.75 }), RAIN); rainMesh.frustumCulled = false; scene.add(rainMesh);
  const rR = rng(33), drops = Array.from({ length: RAIN }, () => ({ x: rR() - 0.5, z: rR() - 0.5, y: rR(), v: 0.8 + rR() * 0.4 }));
  const splash = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.08, 4, 16), kit.mat(0xe6f2fa)); m.rotation.x = Math.PI / 2; scene.add(m); splash.push(m); }
  const placeRain = (t, floorAt) => {
    drops.forEach((d, n) => {
      const x = rainC.x + d.x * rainBox[0], z = rainC.z + d.z * rainBox[2];
      const fl = floorAt(x, z), top = rainC.y + rainBox[1];
      const y = fl + (((d.y * (top - fl) - t * 45 * d.v) % (top - fl)) + (top - fl)) % (top - fl);
      _m.makeTranslation(x, y, z); rainMesh.setMatrixAt(n, _m);
    });
    rainMesh.instanceMatrix.needsUpdate = true;
    splash.forEach((m, n) => { const d = drops[n * 7]; const x = rainC.x + d.x * rainBox[0], z = rainC.z + d.z * rainBox[2]; const k = ((t * 1.7 + n * 0.137) % 1); m.position.set(x, floorAt(x, z) + 0.3, z); m.scale.setScalar(0.3 + k * 2.5); });
  };

  // fireworks + snow for the finale
  const FW = 6, sparks = [];
  for (let f = 0; f < FW; f++) {
    const c = [0xff5a4a, 0xffd34a, 0x6bd8ff, 0xffffff, 0xff7ad9, 0x8cff8a][f];
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1.4, 6, 4), kit.mat(c, { unique: true, emissive: c, emissiveIntensity: 1.6 }), 60); m.frustumCulled = false; scene.add(m);
    const dirs = Array.from({ length: 60 }, (_, i) => { const u = (i + 0.5) / 60, ph = i * 2.39996; const r = Math.sqrt(1 - (2 * u - 1) ** 2); return V3(Math.cos(ph) * r, 2 * u - 1, Math.sin(ph) * r); });
    sparks.push({ m, dirs, c: V3(-120 + f * 50, 130 + (f % 3) * 25, -40 + (f % 2) * 70), t0: T0(19) + 0.2 + f * 0.75 });
  }
  const SNOW = 500, snowMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 5, 4), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 }), SNOW); snowMesh.frustumCulled = false; scene.add(snowMesh);
  const rN = rng(22), flakes = Array.from({ length: SNOW }, () => [rN(), rN(), rN(), rN()]);
  const lblGames = kit.label(scene, 'SUMMER + WINTER', [0, 112, 30], 22);

  // Gus + his egg
  const gus = kit.pigeon(scene, 4); gus.visible = false;
  const egg = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), kit.mat(0xf6efe0)); egg.scale.set(1.6, 2.1, 1.6); egg.castShadow = true; scene.add(egg);
  const GTH = Math.PI / 2 + 0.06, GS = 1.18, gp = skin(GTH, GS);
  const nestPad = kit.box(scene, [12, 1.2, 10], 0xa7adb4, [gp.x, gp.y - 0.6, gp.z]);
  nestPad.rotation.y = 0.1;
  const bubGus = kit.bubble(scene, 'Best nest ever!', [gp.x + 2, gp.y + 9, gp.z], 4.2);
  const bubNext = kit.bubble(scene, 'Next?', [gp.x + 2, gp.y + 9, gp.z], 3.6);
  const bubWhoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 5);
  const warnQ = kit.label(scene, '!', [0, 0, 0], 14, { color: '#ff4a2e', stroke: '#ffffff' });

  // gap dimension
  const gapRod = kit.rod(scene, [BOWL.outX, 30, 0], [skin(0, 30 / RIM(0)).x, 30, 0], 0.5, 0xffd34a, { emissive: 0xffc94a, emissiveIntensity: 0.6 });
  const lblGap = kit.label(scene, '≈ 50 FT', [(BOWL.outX + skin(0, 0.7).x) / 2, 38, 0], 8);
  const lblFree = kit.label(scene, 'SEPARATE STRUCTURES', [160, 60, 20], 8);

  const title = kit.label(scene, "BIRD'S NEST", [0, 128, 0], 52);
  const sub = kit.label(scene, 'Beijing · 2008', [0, 100, 0], 22);

  [lbl91, bubRoof, bubBoring, lblCount, lblCols, warn, lblMore, lblBigger, lblSave, lblVase, lbl42, lblEif, lblCush, lblMemb, lblGames, bubGus, bubNext, bubWhoa, warnQ, lblGap, lblFree, title, sub].forEach(o => (o.visible = false));

  // section cut for the gap beat (S18)
  stage.renderer.localClippingEnabled = true;
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const cutMats = [steelMat, secMat, infillMat, bowlMesh.material, seatMesh.material, cushMat, membMat];
  // ---------------- timeline ----------------
  const quake = t => (t >= T0(17) && t < T0(19) ? (t < T0(18) ? 1 : 0.45) * (0.6 + 0.4 * Math.sin(t * 3)) : 0);
  on(t => {
    setGolden(Math.max(0.55 * prog(t, T0(19), 2.0), prog(t, T0(20) - 0.2, 1.4)));
    sun.target.position.set(0, 0, 0);

    // S0 site
    site.visible = t < T0(1) + 1.2;
    showPop(lbl91, t, (at(/ninety/) ?? 1.0), T0(1));

    // S1 bowl rises tier by tier, seats fill
    const rise = prog(t, T0(1) + 0.1, 1.5, ease.out);
    bowl.visible = t >= T0(1);
    bowl.scale.set(1, Math.max(0.01, rise), 1);
    seatMesh.count = Math.floor(seatList.length * prog(t, T0(1) + 1.0, 1.6, ease.linear));
    const cheer = t >= T0(15) && t < T0(16) ? 1 : t >= T0(19) && t < T0(20) ? 0.8 : t >= T0(17) && t < T0(18) ? 0.6 : 0;
    if (cheer || seatMesh.userData.cheer) placeSeats(t, cheer); seatMesh.userData.cheer = cheer;
    front.forEach((p, n) => (p.visible = t >= T0(2) && t < T0(4)));
    showPop(bubRoof, t, T0(3) + 0.5, T0(4)); showPop(bubBoring, t, T0(3) + 1.6, T0(4));

    // S4-S5 the weave builds; S11 infill falls away
    nest.visible = t >= BUILD0 - 0.05;
    const infK = prog(t, T0(11) + 0.4, 1.8, ease.in);
    setWeave(t, infK);
    infMesh.visible = infK < 0.999;

    // S6 vase
    vase.visible = t >= T0(6) - 0.05 && t < T0(7);
    vase.scale.setScalar(Math.max(0.01, prog(t, T0(6), 0.7, ease.back)));
    vaseMat.emissiveIntensity = 0.2 + 1.4 * Math.max(0, Math.sin((t - T0(6) - 1.2) * 2.4));
    showPop(lblVase, t, T0(6) + 0.8, T0(7));
    vase.rotation.y = t * 0.3;

    // S7 load arrows
    arrows.forEach(a => {
      a.g.visible = t >= T0(7) + 0.3 && t < T0(8);
      if (!a.g.visible) return;
      const k = ((t - T0(7)) * 0.55 + a.ph) % 1, s = 1 - k;
      const p = skin(a.th + 0.62 * s * 0.0, s); p.x *= 1.06; p.z *= 1.06; a.g.position.copy(p).add(V3(0, 6, 0));
      kit.popScale(a.g, Math.min(1, Math.min(k, 1 - k) * 8));
    });

    // S8 columns x-ray + counter
    const xr = t >= T0(8) && t < T0(9) ? prog(t, T0(8), 0.4) * (1 - prog(t, T1(8) - 0.2, 0.4)) : 0;
    for (const m of [steelMat, secMat, infillMat]) { m.transparent = xr > 0; m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.5; }
    const nCol = t < T0(8) ? 0 : Math.min(24, Math.floor(prog(t, T0(8) + 0.5, D(8) - 1.0, ease.linear) * 24 + 0.0001));
    colMesh.visible = t >= T0(8) && t < T0(9);
    colMesh.count = colSegs.filter(s => s.k < nCol).length;
    colMat.emissiveIntensity = 0.4 + 0.5 * Math.abs(Math.sin(t * 5));
    vis(lblCount, t, T0(8) + 0.5, T0(9)); if (lblCount.visible) { lblCount.userData.set(String(Math.max(1, nCol))); pop(lblCount, t, T0(8) + 0.5); }
    showPop(lblCols, t, T0(8) + 1.2, T0(9));

    // S9-S11 sliding roof: slides shut, then lifts away
    slide.visible = t >= T0(9) && t < T0(12);
    const shut = prog(t, T0(9) + 0.2, 1.4, ease.inOut), away = prog(t, T0(11) + 0.1, 1.6, ease.in);
    panels.forEach(g => { g.position.set(g.userData.sx * lerp(118, 38, shut), RY + away * 90, 0); g.rotation.z = g.userData.sx * away * 0.6; });
    panelMat.opacity = 1 - away; panelMat.transparent = away > 0;
    slide.children.filter(c => c.isMesh).forEach(m => (m.visible = away < 0.3));
    showPop(warn, t, T0(9) + 1.4, T0(11)); if (warn.visible) warn.position.y = RY + 22 + Math.sin(t * 8) * 1.5;
    showPop(lblMore, t, T0(9) + 2.0, T0(11));
    showPop(lblBigger, t, T0(11) + 1.6, T0(12)); showPop(lblSave, t, T0(11) + 2.6, T0(12));

    // S12 Eiffel Towers drop in
    eiffels.forEach((g, n) => { const ta = T0(12) + 0.3 + n * 0.35; g.visible = t >= ta && t < T0(13); g.position.y = 260 * (1 - prog(t, ta, 0.45, ease.in)); });
    showPop(lbl42, t, (at(/^forty/) ?? T0(12) + 0.8) - 0.1, T0(13)); showPop(lblEif, t, (at(/^five/) ?? T0(12) + 3) - 0.1, T0(13));
    scene.fog.near = t >= T0(12) && t < T0(13) ? 700 : 260; scene.fog.far = t >= T0(12) && t < T0(13) ? 2200 : 900;

    // S13-S14 rain + cushions inflate; S15 membrane
    const cK = (c, n) => t < T0(14) ? 0 : prog(t, T0(14) + 0.4 + ((((c.th - Math.PI / 2 + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 2.6 + c.j * 0.06, 0.45, ease.back);
    cushMesh.visible = t >= T0(14);
    if (cushMesh.visible && t < T0(15) + 0.5) placeRoofList(cushMesh, cush, cK, k => 2.6 * k);
    lblCush.position.copy(skin(Math.PI / 2 - 0.75, 1.5)).add(V3(0, 14, 0)); showPop(lblCush, t, T0(14) + 1.4, T0(15));
    membMesh.visible = t >= T0(15);
    if (membMesh.visible && t < T0(16)) placeRoofList(membMesh, memb, (c, n) => prog(t, T0(15) + 0.3 + (c.th / (Math.PI * 2)) * 2.4 + c.j * 0.05, 0.35, ease.back), () => 0.4);
    showPop(lblMemb, t, T0(15) + 0.8, T0(16));
    const memK = prog(t, T0(15) + 0.3, 2.6, ease.linear);
    rings.forEach((m, n) => {
      m.visible = t >= T0(15) && t < T0(16);
      const k = ((t - T0(15)) * 0.7 + n / rings.length) % 1;
      const r = 20 + k * 110 * (1 - 0.5 * memK); m.scale.set(r, r * 0.75, r); m.position.y = 4 + k * 40 * (1 - 0.4 * memK);
      m.material.opacity = (1 - k) * (1 - 0.75 * memK);
    });

    // rain: over the bowl (S3) and over the roof (S13-S14)
    const rainOn = (t >= T0(3) && t < T0(4)) || (t >= T0(13) && t < T0(15));
    rainMesh.visible = rainOn; splash.forEach(s => (s.visible = rainOn));
    if (rainOn) {
      if (t < T0(4)) { rainC.set(fp.x, 0, fp.z - 40); placeRain(t, () => 0.4); }
      else {
        const rc = skin(Math.PI / 2, 1.45); rainC.set(rc.x, rc.y, rc.z);
        placeRain(t, (x, z) => {
          const th = Math.atan2(z / B, x / A); const n = Math.round(((th + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 72 - 0.5);
          const c = cush[((n % 72) + 72) % 72 * 5 + 2]; const k = c ? cK(c, 0) : 0;
          return k > 0.5 ? rc.y + 2.2 : 0.4;
        });
      }
    }

    // S16 Gus
    let gusOn = false;
    if (t >= T0(2) - 0.2 && t < T0(4)) {
      gusOn = true; const k = prog(t, T0(2) - 0.2, 2.2, ease.linear);
      gus.position.set(lerp(-60, 60, k), 52 + Math.sin(k * 6) * 3, fp.z + 12); gus.rotation.y = 0; gus.userData.flap(t, true);
    } else if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16), 1.5, ease.out);
      gus.position.set(gp.x + lerp(-40, 0, k), gp.y + lerp(26, 0, k), gp.z + lerp(30, 0, k)); gus.rotation.y = 0.2 + (k > 0.98 ? Math.sin(t * 3) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
      if (t > T0(16) + 2.4) gus.position.y += 2.4 * prog(t, T0(16) + 2.4, 0.4);
    } else if (t >= T0(20) + 0.3) {
      gusOn = true; const k = prog(t, T0(20) + 0.3, 1.8, ease.out);
      gus.position.set(gp.x + lerp(-50, 0, k), gp.y + 2.4 + lerp(40, 0, k), gp.z + lerp(40, 0, k)); gus.rotation.y = 0.2 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    const eggOn = (t >= T0(16) + 2.4 && t < T0(17)) || t >= T0(20) + 0.3;
    egg.visible = eggOn; egg.position.set(gp.x, gp.y + 1.9, gp.z + 0.3);
    if (t >= T0(16) + 2.4 && t < T0(17)) kit.popScale(egg, prog(t, T0(16) + 2.4, 0.5, ease.back)); else egg.scale.set(1.6, 2.1, 1.6);
    if (egg.visible && egg.userData.baseScale) { /* popScale keeps base */ }
    nestPad.visible = t >= T0(16) && t < T0(17) || t >= T0(20);
    showPop(bubGus, t, T0(16) + 1.3, T0(17));
    showPop(bubNext, t, T0(21) + 0.6, 1e9);

    // S17-S18 earthquake: bowl and nest sway differently
    const q = quake(t);
    bowl.position.x = q * Math.sin(t * 11) * 1.2; bowl.position.z = q * Math.sin(t * 9 + 1) * 0.6;
    nest.position.x = q * Math.sin(t * 4.2) * 2.8; nest.rotation.y = q * Math.sin(t * 4.2 + 0.5) * 0.004;
    const qp = skin(Math.PI / 2 - 0.4, 0.95);
    bubWhoa.position.set(qp.x * 0.8, 30, qp.z * 0.8 + 50); showPop(bubWhoa, t, T0(17) + 1.0, T0(18));
    warnQ.position.set(qp.x * 0.9, 85, qp.z * 0.9); showPop(warnQ, t, T0(17) + 2.0, T0(18));
    gapRod.visible = t >= T0(18) && t < T0(19); if (gapRod.visible) kit.growRod(gapRod, prog(t, T0(18) + 0.3, 0.6, ease.out));
    gapRod.position.x = BOWL.outX + bowl.position.x;
    showPop(lblGap, t, T0(18) + 0.7, T0(19)); showPop(lblFree, t, T0(18) + 2.4, T0(19));

    // S19 fireworks + snow
    sparks.forEach(s => {
      const on = t >= T0(19) && t < T0(20) + 0.4;
      s.m.visible = on; if (!on) return;
      const k = (((t - s.t0) % 2.2) + 2.2) % 2.2 / 2.2, r = 5 + 60 * ease.out(k);
      s.dirs.forEach((d, i) => { _m.makeTranslation(s.c.x + d.x * r, s.c.y + d.y * r - 25 * k * k, s.c.z + d.z * r); _m.scale(V3(1 - k * 0.8, 1 - k * 0.8, 1 - k * 0.8)); s.m.setMatrixAt(i, _m); });
      s.m.instanceMatrix.needsUpdate = true; s.m.material.emissiveIntensity = 1.8 * (1 - k);
    });
    snowMesh.visible = t >= T0(19) && t < T0(20);
    if (snowMesh.visible) { flakes.forEach((f, i) => { const y = ((f[1] * 160 - t * (6 + f[3] * 4)) % 160 + 160) % 160; _m.makeTranslation(-160 + f[0] * 320 + Math.sin(t + i) * 2, y, -80 + f[2] * 260); snowMesh.setMatrixAt(i, _m); }); snowMesh.instanceMatrix.needsUpdate = true; }
    showPop(lblGames, t, T0(19) + 1.5, T0(20));

    const cutOn = t >= T0(18) && t < T0(19);
    cutMats.forEach(m => { const want = cutOn ? [cutPlane] : []; if (m.clippingPlanes?.length !== want.length) { m.clippingPlanes = want; m.needsUpdate = true; } });

    // S20 titles
    showPop(title, t, T0(20) + 0.4, T0(21)); showPop(sub, t, T0(20) + 0.9, T0(21));
  });

  // ---------------- camera ----------------
  const W = words || [];
  const at = re => { const w = W.find(x => re.test(x.w.toLowerCase())); return w ? w.s : null; };
  const dir = withFollow(new Director(camera), t => quake(t) * 0.9);
  const g = gp, qp = skin(0.0, 0.6);
  const tc = skin(Math.PI / 2, 0.55);
  dir.add({ t0: 0, from: { pos: [-4, 2.4, 266], look: [0, 3, 150] }, to: { pos: [4, 8, 205], look: [0, 12, 40] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 250, radius2: 205, height: 95, height2: 70, a0: 0.9, a1: 0.25, lookY: 10 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [fp.x - 30, fp.y + 22, fp.z - 75], look: [fp.x, fp.y + 2, fp.z] }, to: { pos: [fp.x + 4, fp.y + 9, fp.z - 32], look: [fp.x, fp.y + 2, fp.z] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 400, radius2: 290, height: 170, height2: 75, a0: -0.6, a1: 0.5, lookY: 25 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [VX + 30, 34, VZ + 40], look: [VX, 30, VZ] }, to: { pos: [VX + 70, 45, VZ + 150], look: [40, 30, 40] }, push: 0, drift: 0.2 })
    .add({ t0: T0(7), from: { pos: [tc.x + 45, 52, tc.z + 75], look: [tc.x, 40, tc.z] }, to: { pos: [tc.x - 14, 20, tc.z + 42], look: [tc.x, 20, tc.z] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 330, radius2: 290, height: 190, height2: 140, a0: 2.2, a1: 3.0, lookY: 30 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [-150, 160, 230], look: [0, 70, 0] }, to: { pos: [-60, 115, 125], look: [10, 72, 0] }, push: 0.04, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [40, 240, 200], look: [0, 50, 0] }, to: { pos: [-30, 175, 130], look: [0, 40, 0] }, push: 0.03, drift: 0.35 })
    .add({ t0: T0(12), from: { pos: [-260, 210, 500], look: [0, 120, -260] }, to: { pos: [150, 250, 540], look: [0, 140, -280] }, push: 0, drift: 0.05 })
    .follow(T0(13), (t, u) => { const th = Math.PI / 2 + 0.55 - 0.75 * ease.cruise(u); const p = skin(th, 1.32), l = skin(th - 0.25, 1.4); return { pos: [p.x, p.y + 34 - 8 * u, p.z + 14], look: [l.x, l.y, l.z] }; })
    .add({ t0: T0(15), from: { pos: [-40, 22, -60], look: [-10, 66, -125] }, to: { pos: [20, 18, -55], look: [30, 66, -128] }, push: 0, drift: 0.1 })
    .add({ t0: T0(16), from: { pos: [g.x - 32, g.y + 20, g.z + 30], look: [g.x, g.y + 2, g.z] }, to: { pos: [g.x - 10, g.y + 7, g.z + 14], look: [g.x, g.y + 2.5, g.z] }, push: 0, drift: 0.35 })
    .add({ t0: T0(17), from: { pos: [qp.x + 150, 25, qp.z + 190], look: [qp.x * 0.6, 30, 40] }, to: { pos: [qp.x + 70, 18, qp.z + 120], look: [qp.x * 0.6, 30, 30] }, push: 0.05, drift: 0.15 })
    .add({ t0: T0(18), from: { pos: [235, 45, -95], look: [150, 24, 10] }, to: { pos: [200, 34, -60], look: [158, 26, 5] }, push: 0, drift: 0.08 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 330, radius2: 300, height: 90, height2: 120, a0: -0.3, a1: 0.35, lookY: 70 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [-190, 95, 330], look: [0, 75, 0] }, to: { pos: [g.x - 14, g.y + 7, g.z + 17], look: [g.x, g.y + 3, g.z] }, ease: ease.inOut, push: 0, drift: 0.25 });

  dir.punch([T0(2), T0(4), T0(10), T0(13), at(/^ninety/), at(/^twenty/), at(/^forty/), at(/^five/), at(/^fifty/), T0(20) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.5, T0(6) + 0.8, T0(8) + 1.2, T0(11) + 1.6, T0(14) + 1.4, T0(15) + 0.8, T0(16) + 1.3, T0(18) + 0.7, T0(20) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 5; n++) sfx.push({ t: T0(12) + 0.75 + n * 0.35, type: 'thud' });
  sfx.push({ t: T0(9) + 1.6, type: 'thud' }, { t: T0(9) + 1.4, type: 'ding' }, { t: T0(16) + 2.4, type: 'pop' }, { t: T0(17) + 0.2, type: 'thud' }, { t: T0(10), type: 'ding' });

  console.error(`birds-nest: ${prim.length} primary, ${sec.length} secondary, ${infill.length} infill, ${colSegs.length} column segs, ${seatList.length} seats`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

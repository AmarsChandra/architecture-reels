// 30 St Mary Axe, "the Gherkin" — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HT, FH, NF, DEG, rotAt, withFollow, path, prof, radiusAt, gherkinSkin, diagrid, notchedFloor, streamZ, bus } from './lib.js';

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

  // ---------------- world: a City of London street grid ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.water(scene, [3000, 260], [0, -0.3, 640]);                       // the Thames, far south
  const roadMat = kit.mat(0x5d6168, { unique: true });
  const ROADS = [-330, -210, -90, 90, 210, 330], RW = 14;
  for (const c of ROADS) {
    for (const [w, d, x, z] of [[RW, 1400, c, 0], [1400, RW, 0, c]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.receiveShadow = true; scene.add(m);
    }
  }
  for (const c of ROADS) for (let k = -680; k < 680; k += 14) {   // lane dashes
    kit.box(scene, [0.4, 0.05, 4], 0xf1ede4, [c, 0.04, k]); kit.box(scene, [4, 0.05, 0.4], 0xf1ede4, [k, 0.04, c]);
  }
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(166, 166), kit.mat(0xeee6d6, { unique: true })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.06; plaza.receiveShadow = true; scene.add(plaza);
  // city blocks between the roads (low, so the tower reads), a few taller neighbours further out
  const cityG = new THREE.Group(); scene.add(cityG);
  const edges = [-560, ...ROADS, 560];
  let seed = 20;
  for (let a = 0; a < edges.length - 1; a++) for (let b = 0; b < edges.length - 1; b++) {
    const x0 = edges[a] + RW / 2 + 3, x1 = edges[a + 1] - RW / 2 - 3, z0 = edges[b] + RW / 2 + 3, z1 = edges[b + 1] - RW / 2 - 3;
    if (x0 < 0 && x1 > 0 && z0 < 0 && z1 > 0) continue;               // the Gherkin's own block = plaza
    const far = Math.max(Math.abs((x0 + x1) / 2), Math.abs((z0 + z1) / 2));
    cityG.add(kit.city(scene, [x0, z0, x1 - 22, z1 - 22], { seed: seed++, minH: 10, maxH: far > 250 ? 70 : 42, cell: 22, fill: 0.85 }));
  }
  // a couple of plaza-side neighbours
  // taller City neighbours (generic), St Paul's-style dome far west
  for (const [x, z, w, h] of [[260, -140, 30, 150], [270, -40, 26, 120], [150, -260, 34, 105], [-270, -250, 30, 95]]) kit.box(cityG, [w, h, w], 0xaab4be, [x, 0, z]);
  const dome = new THREE.Group(); dome.position.set(-640, 0, 150); scene.add(dome);
  kit.box(dome, [70, 30, 70], 0xe6e0d2, [0, 0, 0]);
  const dr = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 18, 20), kit.mat(0xe6e0d2)); dr.position.y = 39; dome.add(dr);
  const dd = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9aa7a8)); dd.position.y = 48; dome.add(dd);
  const rT = rng(9);
  for (let i = 0; i < 26; i++) { const a = rT() * Math.PI * 2, r = 45 + rT() * 30; if (Math.abs(Math.cos(a) * r) < 80 && Math.abs(Math.sin(a) * r) < 80) kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 1.0 + rT() * 0.5); }

  // traffic: red buses + black cabs on every road
  const vehicles = [];
  const rV = rng(4);
  for (const c of ROADS) for (const axis of ['x', 'z']) for (const sgn of [1, -1]) {
    const n = Math.abs(c) === 90 ? 9 : 4;
    for (let k = 0; k < n; k++) {
      const isBus = rV() < 0.45;
      const v = isBus ? bus(kit, scene) : kit.car(scene, [0, 0, 0], rV() < 0.7 ? 0x1f1f22 : P.cars[k % P.cars.length]);
      vehicles.push({ v, axis, c: c + sgn * 3.2, sgn, speed: (isBus ? 9 : 13) + rV() * 4, off: rV() * 900 });
    }
  }
  on(t => vehicles.forEach(o => {
    const s = (((o.off + o.speed * o.sgn * t) % 900) + 900) % 900 - 450;
    if (o.axis === 'x') { o.v.position.set(s, 0, o.c); o.v.rotation.y = o.sgn > 0 ? 0 : Math.PI; }
    else { o.v.position.set(o.c, 0, s); o.v.rotation.y = o.sgn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  // pavement walkers along the hook street
  const walkers = [];
  for (let k = 0; k < 50; k++) { const side = k % 2 ? -99.5 : -80.5; walkers.push({ p: kit.person(scene, [side, 0, 0]), z0: rV() * 600 - 300, v: (rV() < 0.5 ? 1 : -1) * (1.2 + rV()) }); }
  on(t => walkers.forEach(w => (w.p.position.z = (((w.z0 + w.v * t) + 300) % 600 + 600) % 600 - 300)));

  // plaza crowd (with hats and umbrellas for the downdraft beat)
  const rC = rng(31), plazaPeople = [];
  while (plazaPeople.length < 110) {
    const x = -78 + rC() * 156, z = -78 + rC() * 156; if (Math.hypot(x, z) < 33) continue;
    if (x > 30 && Math.abs(z) > 40) continue;
    const p = kit.person(scene, [x, 0.06, z]); plazaPeople.push({ p, x, z, v: 0.8 + rC() * 0.8, ph: rC() * 6 });
  }
  const west = plazaPeople.filter(o => o.x < -26 && Math.abs(o.z) < 45);
  const hats = west.slice(0, 14).map((o, n) => {
    const h = new THREE.Group(); kit.box(h, [0.55, 0.06, 0.55], 0x222222, [0, 0, 0]); kit.box(h, [0.36, 0.32, 0.36], 0x222222, [0, 0.03, 0]); scene.add(h);
    return { h, o, t: n * 0.17 + rC() * 0.2, vx: -(3 + rC() * 3), vz: (rC() - 0.5) * 4 };
  });
  const umbMat = [0xe8402f, 0x4f8fd6, 0xf2c14e, 0x6cc3a0].map(c => kit.mat(c, { unique: false }));
  const umbs = west.slice(14, 24).map((o, n) => {
    const g = new THREE.Group(); scene.add(g);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5), kit.mat(0x333333)); stick.position.y = 0.6; g.add(stick);
    const can = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.45, 8, 1, true), umbMat[n % 4]); can.material.side = THREE.DoubleSide; can.position.y = 1.2; g.add(can);
    return { g, can, o, t: n * 0.22 };
  });
  const myHat = kit.bubble(scene, 'My hat!', [0, 0, 0], 2.2); myHat.visible = false;

  // ---------------- the tower ----------------
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.32, metalness: 0.15, side: THREE.DoubleSide, transparent: true });
  const crownMat = bodyMat.clone();
  const skin = gherkinSkin([bodyMat, crownMat]); scene.add(skin);
  const gridMat = new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.6, side: THREE.DoubleSide });
  const grid = diagrid(gridMat); scene.add(grid);
  const yLens = 0.94 * HT, rLens = prof(0.94) + 0.35;
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xbfe6f2, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.8, emissive: 0x9fe8ff, emissiveIntensity: 0 });
  const lens = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2), lensMat);
  lens.scale.set(rLens, HT - yLens + 0.5, rLens); lens.position.y = yLens; scene.add(lens);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 162, 16), kit.mat(0xc9ccd0)); core.position.y = 81; core.castShadow = true; scene.add(core);

  // office floor for the column beat
  const FY = 62, rF = prof(FY / HT) - 0.8;
  const office = new THREE.Group(); scene.add(office);
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(rF, rF, 0.6, 40), kit.mat(0xe9e4da)); slab.position.y = FY - 0.3; slab.receiveShadow = true; office.add(slab);
  const columns = [], rCo = rng(12);
  for (let x = -24; x <= 24; x += 6) for (let z = -24; z <= 24; z += 6) {
    const r = Math.hypot(x, z); if (r > rF - 3 || r < 8) continue;
    const c = kit.box(office, [0.9, FH - 0.6, 0.9], 0x9aa1a8, [x + 1.5, FY, z + 1.5]); columns.push({ c, d: rCo() });
  }
  const desks = [], workers = [];
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2, r = 13 + (k % 3) * 4;
    desks.push(kit.box(office, [2.4, 0.8, 1.1], 0xf6f2e8, [Math.cos(a) * r, FY, -Math.sin(a) * r]));
    if (k % 2 === 0) workers.push(kit.person(office, [Math.cos(a) * r + 1.2, FY, -Math.sin(a) * r + 0.9], 1));
  }
  const ugh = kit.bubble(scene, 'Ugh!', [0, 0, 0], 3.6); ugh.visible = false;
  const lblFree = kit.label(scene, 'COLUMN-FREE', [0, FY + 9, 0], 4.2); lblFree.visible = false;

  // floor stack for the light wells
  const floors = [];
  const floorMat = kit.mat(0xe9e4da), floorEdge = kit.mat(0xd6cfc1);
  for (let i = 0; i < NF; i++) {
    const y = 2 + i * FH, r = prof(y / HT) - 0.6;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.9, 40), floorEdge);
    const notch = new THREE.Mesh(notchedFloor(r, 0.9), floorMat);
    disc.castShadow = notch.castShadow = true; disc.receiveShadow = notch.receiveShadow = true;
    const g = new THREE.Group(); g.add(disc, notch); scene.add(g); floors.push({ g, disc, notch, y, i });
  }
  const lbl6 = kit.label(scene, '6 LIGHT WELLS', [0, 128, 0], 11, { depthTest: false }); lbl6.visible = false;
  const lbl5 = kit.label(scene, '5° PER FLOOR', [0, 128, 0], 11, { depthTest: false }); lbl5.visible = false;
  // fresh-air particles that spiral up the wells
  const NA = 150, air = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.75, 0), kit.mat(0xd9f6ff, { unique: true, emissive: 0x9fe8ff, emissiveIntensity: 0.9 }), NA);
  scene.add(air); const airD = new THREE.Object3D(), rA = rng(77);
  const airP = [...Array(NA)].map((_, n) => ({ k: n % 6, y0: rA() * 160, jit: (rA() - 0.5) * 0.08, rr: 0.72 + rA() * 0.12 }));
  const sunRays = [];
  for (let k = 0; k < 6; k++) sunRays.push(kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.5, 0, { material: kit.mat(0xfff0b0, { unique: true, transparent: true, opacity: 0.55, emissive: 0xffe08a, emissiveIntensity: 0.8 }) }));
  const lblHalf = kit.label(scene, 'HALF THE ENERGY', [0, 138, 0], 6, { depthTest: false }); lblHalf.visible = false;

  // wind streaks
  const NWS = 110, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(7, 0.35, 0.35), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.4 }), NWS);
  streaks.castShadow = false; scene.add(streaks);
  const rW = rng(55), wind = [...Array(NWS)].map(() => ({ z0: (rW() - 0.5) * 40, h: 35 + rW() * 130, ph: rW(), zr: (rW() < 0.5 ? -1 : 1) * (3 + rW() * 50), hr: 15 + rW() * 140 }));
  const lbl23 = kit.label(scene, '2/3 DOWN', [-58, 22, 26], 7); lbl23.visible = false;

  // crane + curved pane (glass cost beat)
  const CRX = 112, CRZ = 18;
  const cr = kit.crane(scene, [CRX, CRZ], 140, 62); cr.group.visible = false;
  const paneMat = new THREE.MeshStandardMaterial({ color: 0x9cc8e2, roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.85, emissive: 0x5fa8d0, emissiveIntensity: 0.15 });
  const pane = new THREE.Group(); scene.add(pane);
  const paneMesh = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 10, 20, 1, true, -0.55, 1.1), paneMat); paneMesh.position.set(-16, -5, 0); paneMesh.rotation.y = Math.PI / 2; pane.add(paneMesh);
  const facets = new THREE.Group(); pane.add(facets);
  for (let k = 0; k < 5; k++) for (let row = 0; row < 2; row++) {
    const a0 = -0.55 + k * 0.22, a1 = a0 + 0.22, y0 = -10 + row * 5;
    const p = (a, y) => new THREE.Vector3(-16 + Math.cos(a) * 16, y, Math.sin(a) * 16);
    for (const tri of [[p(a0, y0), p(a1, y0), p(a0, y0 + 5)], [p(a1, y0), p(a1, y0 + 5), p(a0, y0 + 5)]]) {
      const g = new THREE.BufferGeometry().setFromPoints(tri); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: (k + row) % 2 ? 0x8fbad6 : 0x7aa8c8, roughness: 0.2, metalness: 0.25, side: THREE.DoubleSide }));
      // tri frame
      facets.add(m);
    }
  }
  facets.children.forEach(m => { const c = new THREE.Vector3(); m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(c); m.userData.c = c; m.geometry.translate(-c.x, -c.y, -c.z); m.position.copy(c); });
  const lblCost = kit.label(scene, '£££', [0, 0, 0], 6, { color: '#ffd34d' }); lblCost.visible = false;
  const lblFlat = kit.label(scene, 'ALL FLAT', [0, 0, 0], 4.5); lblFlat.visible = false;
  const lblLens = kit.label(scene, 'ONLY CURVED GLASS', [0, HT + 9, 0], 3.6); lblLens.visible = false;

  // the bar under the lens
  const BY = 158, bar = new THREE.Group(); scene.add(bar);
  const rB = prof(BY / HT) - 0.8;
  const bf = new THREE.Mesh(new THREE.CylinderGeometry(rB, rB, 0.5, 32), kit.mat(0x3b2f2a)); bf.position.y = BY - 0.25; bar.add(bf);
  const counter = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.45, 8, 24), kit.mat(0xd9a441, { emissive: 0xffb84a, emissiveIntensity: 0.5 })); counter.rotation.x = Math.PI / 2; counter.position.y = BY + 1.1; bar.add(counter);
  const barPeople = [];
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + 0.2, r = k % 2 ? 7.5 : 9.5; barPeople.push(kit.person(bar, [Math.cos(a) * r, BY, -Math.sin(a) * r], 1)); }
  const lbl360 = kit.label(scene, '360°', [0, BY + 9, 0], 5, { depthTest: false }); lbl360.visible = false;
  const ha = kit.bubble(scene, 'Ha!', [0, 0, 0], 1.6); ha.visible = false;

  // Gus + stars
  const gus = kit.pigeon(scene, 2.0); gus.visible = false;
  const stars = [0, 1, 2].map(() => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), kit.mat(0xffd34d, { emissive: 0xffc400, emissiveIntensity: 0.8 })); scene.add(s); s.visible = false; return s; });
  const bonk = kit.label(scene, 'BONK', [0, 0, 0], 2.2, { color: '#ffd34d' }); bonk.visible = false;
  const next = kit.bubble(scene, 'Next?', [2.5, HT + 4.5, 1], 2.2); next.visible = false;

  // finale: height line + pickle + titles
  const HX = -48, HZ = 40;
  const hRod = kit.rod(scene, [HX, 0, HZ], [HX, HT, HZ], 0.9, P.accent, { unique: true });
  const hCap = kit.box(scene, [10, 0.9, 0.9], P.accent, [HX, HT, HZ]); hCap.visible = false; hRod.visible = false;
  const lbl180 = kit.label(scene, '180 m', [HX - 2, HT + 14, HZ], 16); lbl180.visible = false;
  const pickle = new THREE.Group(); pickle.position.set(-72, 0, 78); scene.add(pickle);
  const pk = new THREE.Mesh(new THREE.CapsuleGeometry(10, 36, 6, 14), kit.mat(0x6f9a3a, { roughness: 0.7 })); pk.position.y = 28; pk.castShadow = true; pickle.add(pk);
  const rP = rng(3);
  for (let k = 0; k < 40; k++) { const a = rP() * Math.PI * 2, y = 12 + rP() * 32; const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), kit.mat(0x58802c)); b.position.set(Math.cos(a) * 9.8, y, Math.sin(a) * 9.8); pickle.add(b); }
  pickle.rotation.z = -0.12; pickle.visible = false;
  const title = kit.label(scene, 'THE GHERKIN', [0, HT + 34, 0], 26); title.visible = false;
  const sub = kit.label(scene, '30 St Mary Axe · London · 2004', [0, HT + 14, 0], 10); sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const form = { round: 0, bulge: 0 };
  const lensPt = (a, y) => { const r = radiusAt(a, y / HT, { round: 1, bulge: 1 }); return new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r); };
  const GA = -0.75, GP = lensPt(GA, 174), GN = new THREE.Vector3(Math.cos(GA), 0.25, -Math.sin(GA)).normalize();
  const GS = new THREE.Vector3(-GN.z, 0, GN.x).normalize();          // sideways
  const tMid = 2 + 19 * FH;

  // ---------------- timeline ----------------
  const tOn = T0(1), tRound = T0(5) + 0.35, tBulge = T0(5) + 1.9;
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // tower form
    form.round = prog(t, tRound, 1.4); form.bulge = prog(t, tBulge, 1.9);
    const stripe = prog(t, T0(12) + 0.3, 1.5);
    skin.userData.set(form, stripe);
    const rise = prog(t, tOn + 0.15, 1.6, ease.out);
    skin.visible = t >= tOn && !(t >= T0(9) && t < T0(11)); skin.scale.y = Math.max(0.001, rise);
    // see-through phases: column floor (S6, end of S8), wells (S11), bar (S15-S17)
    let ghost = 0;
    if (t >= T0(6) && t < T0(7)) ghost = prog(t, T0(6), 0.4);
    if (t >= T0(8) && t < T0(9)) ghost = prog(t, T0(8) + D(8) * 0.55, 0.6);
    if (t >= T0(11) && t < T0(12)) ghost = 1;
    bodyMat.opacity = 1 - 0.82 * ghost; bodyMat.depthWrite = ghost < 0.3;
    const crownGhost = Math.max(ghost, t >= T0(15) + 0.4 && t < T0(18) ? prog(t, T0(15) + 0.4, 0.6) : 0);
    crownMat.opacity = 1 - 0.75 * crownGhost; crownMat.depthWrite = crownGhost < 0.3;
    lens.visible = form.bulge > 0.98 && !(t >= T0(9) && t < T0(11));
    lensMat.opacity = 0.8 - 0.45 * crownGhost;
    lensMat.emissiveIntensity = t >= T0(14) + 3 && t < T0(15) + 0.8 ? 0.5 + 0.5 * Math.sin((t - T0(14)) * 6) : (t >= T0(16) ? 0.15 : 0);

    // diagrid grows on S7-S8, hidden while we show the floor stack
    grid.userData.grow(prog(t, T0(7) - 0.05, D(8) * 0.55 + 0.6, ease.out));
    grid.visible = t >= T0(7) && !(t >= T0(9) && t < T0(12));

    // office floor + forest of columns (S6) that vanish once the diagrid carries the load (S8)
    office.visible = t >= T0(6) && t < T0(9);
    const sink = prog(t, T0(8) + D(8) * 0.6, 0.9, ease.in);
    columns.forEach((o, n) => { const k = prog(t, T0(6) + 0.6 + o.d * 1.6, 0.35, ease.back) * (1 - sink); o.c.scale.y = Math.max(0.001, k); o.c.visible = k > 0.01; });
    workers.forEach((p, n) => { p.rotation.y = t * 0.8 + n; p.position.y = FY + Math.abs(Math.sin(t * 5 + n)) * 0.08; });
    const uw = workers.reduce((b, w) => (Math.hypot(w.position.x + 6, w.position.z + 2) < Math.hypot(b.position.x + 6, b.position.z + 2) ? w : b), workers[0]); ugh.position.set(uw.position.x, FY + 2.4, uw.position.z);
    showPop(ugh, t, T0(6) + 2.0, T0(7));
    showPop(lblFree, t, T0(8) + D(8) * 0.68, T0(9));

    // floor stack (S9-S11)
    const fOn = t >= T0(9) && t < T0(12);
    const hover = prog(t, T0(9), 0.6) * (1 - prog(t, T0(10) + 3.4, 1.4));
    const notchK = t >= T0(10) + 0.2;
    const turn = prog(t, T0(10) + 1.6, 2.4, ease.inOut);
    floors.forEach(f => {
      f.g.visible = fOn;
      if (!fOn) return;
      f.g.position.y = f.y * (1 + 0.1 * hover) + Math.sin(t * 2.2 + f.i * 0.5) * 0.5 * hover;
      f.disc.visible = !notchK; f.notch.visible = notchK;
      const pk = notchK ? prog(t, T0(10) + 0.2 + f.i * 0.012, 0.3, ease.back) : 1;
      f.g.scale.set(lerp(1.06, 1, pk), 1, lerp(1.06, 1, pk));
      f.g.rotation.y = rotAt(f.y) * turn + (1 - turn) * 0;
    });
    core.visible = fOn;
    showPop(lbl6, t, at(/^six/i, T0(10)) ?? T0(10) + 0.3, at(/^five/i, T0(10)) ?? T0(10) + 3);
    showPop(lbl5, t, at(/^five/i, T0(10)) ?? T0(10) + 3, T0(11));

    // S11 air + daylight in the wells
    air.visible = t >= T0(11) && t < T0(12);
    if (air.visible) {
      airP.forEach((o, n) => {
        const y = (o.y0 + (t - T0(11)) * 22) % 158 + 2, a = o.k * Math.PI / 3 + rotAt(y) + o.jit, r = prof(y / HT) * o.rr;
        airD.position.set(Math.cos(a) * r, y, -Math.sin(a) * r); airD.scale.setScalar(0.8 + 0.4 * Math.sin(t * 6 + n)); airD.updateMatrix(); air.setMatrixAt(n, airD.matrix);
      });
      air.instanceMatrix.needsUpdate = true;
    }
    sunRays.forEach((m, k) => {
      const on = t >= T0(11) && t < T0(12); m.visible = on; if (!on) return;
      const y0 = 150, a0 = k * Math.PI / 3 + rotAt(y0), r0 = prof(y0 / HT) * 0.8;
      const y1 = 20, a1 = k * Math.PI / 3 + rotAt(y1), r1 = prof(y1 / HT) * 0.8;
      const A = new THREE.Vector3(Math.cos(a0) * r0 + 30, y0 + 60, -Math.sin(a0) * r0 + 20), B = new THREE.Vector3(Math.cos(a1) * r1, y1, -Math.sin(a1) * r1);
      m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
      m.scale.y = A.distanceTo(B) * prog(t, T0(11) + 0.3 + k * 0.1, 0.9, ease.out);
    });
    showPop(lblHalf, t, at(/^half/i, T0(11)) ?? T0(11) + 3.5, T0(12));

    // wind streaks S2-S5: box mode dives to the pavement, round mode slides around
    const windOn = t >= T0(2) && t < T0(6);
    streaks.visible = windOn;
    if (windOn) {
      const roundMode = t >= tRound + 0.6, d = new THREE.Object3D(), dirV = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
      wind.forEach((o, n) => {
        let p, q;
        if (!roundMode) {
          const Ltot = 170 + o.h + 60, s = ((t - T0(2)) * 75 + o.ph * Ltot) % Ltot;
          if (s < 170) { p = [-23 - 170 + s, o.h, o.z0]; q = [1, 0, 0]; }
          else if (s < 170 + o.h) { p = [-24.5, o.h - (s - 170), o.z0]; q = [0, -1, 0]; }
          else { const e = s - 170 - o.h; p = [-24.5 - e * 0.85, 1.0, o.z0 + Math.sign(o.z0 || 1) * e * 0.55]; q = [-0.85, 0, Math.sign(o.z0 || 1) * 0.55]; }
        } else {
          const x = -220 + ((t * 75 + o.ph * 440) % 440), R = radiusAt(0, o.hr / HT, form) + 2.5;
          const z = streamZ(x, o.zr, R), z2 = streamZ(x + 1, o.zr, R);
          p = [x, o.hr, z]; q = [1, 0, z2 - z];
        }
        dirV.set(...q).normalize(); d.position.set(...p); d.quaternion.setFromUnitVectors(X, dirV); d.updateMatrix(); streaks.setMatrixAt(n, d.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
    }
    showPop(lbl23, t, at(/^(2|two)$/i, T0(3)) ?? T0(3) + 1.6, T0(4));

    // plaza crowd: stroll, then get buffeted in S4
    const gust = t >= T0(4) && t < T0(5) + 0.4 ? 1 : 0;
    plazaPeople.forEach((o, n) => {
      const ph = t * o.v * 0.3 + o.ph;
      o.p.position.set(o.x + Math.sin(ph) * 3, 0.06, o.z + Math.cos(ph * 0.7) * 3);
      o.p.rotation.z = gust && o.x < -26 ? Math.sin(t * 9 + n) * 0.22 : 0;
      o.p.rotation.x = gust && o.x < -26 ? Math.cos(t * 7 + n) * 0.12 : 0;
    });
    hats.forEach(o => {
      const pp = o.o.p.position, ta = T0(4) + 0.1 + o.t;
      if (t < ta || t > T0(6)) { o.h.position.set(pp.x, 1.73, pp.z); o.h.rotation.set(0, 0, 0); o.h.visible = t < T0(6); return; }
      const e = t - ta; o.h.visible = true;
      o.h.position.set(pp.x + o.vx * e * 2.2, 1.73 + 9 * e - 3.2 * e * e, pp.z + o.vz * e);
      o.h.rotation.set(e * 7, e * 5, e * 9);
    });
    umbs.forEach(o => {
      const pp = o.o.p.position; o.g.position.set(pp.x + 0.35, 0.8, pp.z); o.g.visible = t < T0(6);
      const f = prog(t, T0(4) + 0.6 + o.t, 0.25, ease.back);
      o.can.rotation.x = Math.PI * f; o.can.position.y = 1.2 + 0.3 * f;
      o.g.rotation.z = gust ? Math.sin(t * 12 + o.t * 9) * 0.35 : 0;
    });
    const mh = hats[0].o.p.position; myHat.position.set(mh.x, 2.6, mh.z);
    showPop(myHat, t, T0(4) + 0.5, T0(5));

    // S13-S14 crane + pane -> flat facets
    cr.group.visible = t >= T0(12) && t < T0(15);
    const lift = prog(t, T0(13), D(13) + 0.6, ease.inOut);
    pane.position.set(78, lerp(14, 88, lift), 42); pane.rotation.y = 2.4 + Math.sin(t * 0.9) * 0.15;
    pane.visible = t >= T0(13) && t < T0(15);
    if (cr.group.visible) cr.aim(pane.position.x, pane.position.y + 0.5, pane.position.z);
    const shatter = prog(t, T0(14) + 0.35, 0.4);
    paneMesh.visible = shatter < 0.5;
    facets.visible = shatter >= 0.5;
    facets.children.forEach((m, n) => { const k = prog(t, T0(14) + 0.55 + n * 0.05, 0.35, ease.back); m.scale.setScalar(Math.max(0.001, k)); m.position.copy(m.userData.c).multiplyScalar(1 + 0.25 * (1 - k)); });
    lblCost.position.set(pane.position.x, pane.position.y + 7, pane.position.z); showPop(lblCost, t, T0(13) + 1.2, T0(14) + 0.4);
    lblFlat.position.set(pane.position.x, pane.position.y + 6, pane.position.z); showPop(lblFlat, t, T0(14) + 0.9, T0(14) + 2.6);
    showPop(lblLens, t, at(/^only/i, T0(14)) ?? T0(14) + 3.2, T0(15));

    // S15-S17 bar
    bar.visible = t >= T0(12);
    barPeople.forEach((p, n) => (p.position.y = BY + Math.abs(Math.sin(t * 4 + n)) * 0.1));
    showPop(lbl360, t, at(/^360/, T0(16)) ?? T0(16) + 2, T0(17));
    const bp = barPeople[1].position; ha.position.set(bp.x, BY + 2.2, bp.z);

    // Gus: glide in, stare at the bar, dash, bonk (S17); perch on the lens (S20)
    let gOn = false;
    const tDash = (at(/^flies/i, T0(17)) ?? T0(17) + 3.1), tHit = tDash + 0.55;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      const hoverP = GP.clone().addScaledVector(GN, 9).addScaledVector(GS, 1).add(new THREE.Vector3(0, 1.5, 0));
      const startP = GP.clone().addScaledVector(GN, 40).addScaledVector(GS, -18).add(new THREE.Vector3(0, 10, 0));
      let p;
      if (t < tDash) { const k = prog(t, T0(17), tDash - T0(17) - 0.3, ease.out); p = startP.clone().lerp(hoverP, k); p.y += Math.sin(t * 3) * 0.4; }
      else if (t < tHit) { const k = prog(t, tDash, tHit - tDash, ease.in); p = hoverP.clone().lerp(GP.clone().addScaledVector(GN, 1.6), k); }
      else { const e = t - tHit; p = GP.clone().addScaledVector(GN, 1.6 + e * 4).add(new THREE.Vector3(0, -e * e * 5, 0)); }
      gus.position.copy(p).add(new THREE.Vector3(0, -1.2, 0));
      gus.rotation.set(0, Math.atan2(GN.z, -GN.x) + 0, t >= tHit ? Math.sin((t - tHit) * 10) * 0.6 : 0);
      gus.userData.flap(t, t < tHit);
    } else if (t >= T0(20) - 0.1) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(lerp(-26, 0, k), HT + 0.2 + lerp(14, 0, k), lerp(20, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    stars.forEach((s, k) => {
      s.visible = t >= tHit && t < T0(18); const a = t * 6 + k * 2.1;
      s.position.copy(gus.position).add(new THREE.Vector3(Math.cos(a) * 1.4, 3.0 + 0.2 * Math.sin(a * 2), Math.sin(a) * 1.4)); s.rotation.y = t * 4;
    });
    bonk.position.copy(GP).addScaledVector(GN, 3).add(new THREE.Vector3(0, 3.2, 0)); showPop(bonk, t, tHit, T0(18));
    showPop(ha, t, tHit + 0.15, T0(18));

    // S18 finale height + pickle
    const hk = prog(t, T0(18) + 0.4, 1.4, ease.out);
    hRod.visible = t >= T0(18) && t < T0(19); kit.growRod(hRod, hRod.visible ? hk : 0); hRod.visible = t >= T0(18) && t < T0(19) && hk > 0.01;
    hCap.visible = hRod.visible && hk > 0.98;
    showPop(lbl180, t, at(/^180/, T0(18)) ?? T0(18) + 1.6, T0(19));
    vis(pickle, t, (at(/^names/i, T0(18)) ?? T0(18) + 3.4) - 0.3, T0(19)); if (pickle.visible) { const k = prog(t, (at(/^names/i, T0(18)) ?? T0(18) + 3.4) - 0.3, 0.6, ease.back); pickle.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); pickle.rotation.y = t * 0.6; }

    // titles
    showPop(title, t, T0(19) + 0.5, T0(20));
    showPop(sub, t, T0(19) + 1.0, T0(20));
    showPop(next, t, T0(20) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => {                                                       // S0 hook: low over the traffic
    const z = lerp(320, 25, u), x = lerp(-90, -95, u), y = lerp(5.5, 16, u * u);
    return { pos: [x, y, z], look: [lerp(-90, -15, u * u), lerp(7, 40, u * u), z - lerp(60, 70, u)] };
  });
  dir.add({ t0: T0(1), from: { pos: [-66, 3, 74], look: [0, 60, 0] }, to: { pos: [-54, 7, 58], look: [0, 110, 0] }, fov: 62, push: 0.05 })
    .add({ t0: T0(2), from: { pos: [-120, 26, 108], look: [-30, 48, 0] }, to: { pos: [-82, 12, 66], look: [-28, 18, 0] }, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [-70, 3.5, 16], look: [-44, 2.2, 0] }, to: { pos: [-56, 3, 8], look: [-40, 2, -4] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 215, radius2: 170, height: 55, height2: 45, a0: -1.85, a1: -0.85, lookY: 80 }, push: 0, fov: 52 })
    .add({ t0: T0(6), from: { pos: [23, FY + 2.6, 10], look: [-4, FY + 1.6, -6] }, to: { pos: [8, FY + 3.0, 22], look: [-10, FY + 1.4, 2] }, drift: 0.5, push: 0 });
  dir.follow(T0(7), (t, u) => path([
    [[34, 10, 34], [12, 18, 6]],
    [[130, 95, 150], [0, 85, 0]],
    [[70, FY + 14, 64], [0, FY + 2, 0]],
  ], u));
  dir.add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 150, radius2: 110, height: 165, height2: 150, a0: 0.7, a1: -0.9, lookY: 78 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [60, 25, 58], look: [0, 40, 0] }, to: { pos: [52, 120, 46], look: [0, 128, 0] }, drift: 0.3 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 135, radius2: 105, height: 70, height2: 115, a0: 0.2, a1: 1.3, lookY: 95 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [112, 26, 88], look: [76, 14, 42] }, to: { pos: [104, 82, 80], look: [76, 74, 42] }, drift: 0.2 });
  dir.follow(T0(14), (t, u) => path([
    [[104, 84, 80], [76, 78, 42]],
    [[100, 86, 76], [76, 78, 42]],
    [[60, 165, 60], [0, 168, 0]],
    [[30, 184, 34], [0, 174, 0]],
  ], u));
  dir.add({ t0: T0(15), orbit: { center: [0, BY, 0], radius: 70, radius2: 30, height: 34, height2: 9, a0: 0.9, a1: 4.6, lookY: 6 }, push: 0, drift: 0, ease: ease.out });
  dir.follow(T0(17), (t, u) => {
    const tg = gus.position;
    const p0 = GP.clone().addScaledVector(GN, 32).addScaledVector(GS, -22).add(new THREE.Vector3(0, 10, 0));
    const p1 = GP.clone().addScaledVector(GN, 15).addScaledVector(GS, 9).add(new THREE.Vector3(0, 4, 0));
    const k = 0.3 * u + 0.7 * u * u * (3 - 2 * u), p = p0.lerp(p1, k);
    const lk = GP.clone().lerp(new THREE.Vector3(tg.x, tg.y + 1.5, tg.z), 0.55);
    return { pos: p.toArray(), look: lk.toArray() };
  });
  dir.add({ t0: T0(18), from: { pos: [-230, 50, 260], look: [-30, 95, 20] }, to: { pos: [-185, 75, 215], look: [-30, 100, 20] }, fov: 55, drift: 0.2 })
    .add({ t0: T0(19), from: { pos: [-250, 20, 250], look: [0, 105, 0] }, to: { pos: [-195, 60, 190], look: [0, 112, 0] }, drift: 0.35, push: 0.06 })
    .add({ t0: T0(20), from: { pos: [34, HT + 10, 40], look: [0, HT + 1, 0] }, to: { pos: [14, HT + 4, 18], look: [0, HT + 1.5, 0] }, drift: 0.6, push: 0 });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), at(/^(2|two)$/i, T0(3)), T0(7), T0(9), at(/^six/i, T0(10)), at(/^five/i, T0(10)), at(/^half/i, T0(11)), at(/^only/i, T0(14)),
    at(/^360/, T0(16)), at(/^flies/i, T0(17)) + 0.55, at(/^180/, T0(18)), at(/^pickle/i, T0(18)), T0(19) + 0.5].filter(x => x != null && !isNaN(x)).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^(2|two)$/i, T0(3)), T0(4) + 0.5, T0(6) + 2.0, T0(8) + D(8) * 0.68, at(/^six/i, T0(10)), at(/^five/i, T0(10)), at(/^half/i, T0(11)), T0(13) + 1.2, T0(14) + 0.9,
    at(/^only/i, T0(14)), at(/^360/, T0(16)), at(/^180/, T0(18)), T0(19) + 0.5, T0(20) + 1.0].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: (at(/^flies/i, T0(17)) ?? T0(17) + 3.1) + 0.55, type: 'thud' }, { t: (at(/^names/i, T0(18)) ?? T0(18) + 3.4) - 0.3, type: 'pop' }, { t: T0(14) + 3, type: 'ding' });

  // framing check: are the close shots blocked by the city?
  const occ = []; cityG.traverse(o => o.isMesh && occ.push(o));
  const check = (name, tt, target) => { dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  [[0.5, [-60, 10, 240]], [T0(0) + 4, [-20, 30, 0]], [T0(4) + 1, [-45, 2, 0]], [T0(13) + 1, [78, 40, 42]], [T0(18) + 2, [0, 90, 0]], [T0(19) + 2, [0, 110, 0]]].forEach(([tt, tg]) => check('shot', tt, tg));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

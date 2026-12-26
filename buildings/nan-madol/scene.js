// Nan Madol: a city of artificial islets on a coral reef, walls of basalt columns stacked log-cabin style.
// One block of actions per script sentence (T0(i) = start of sentence i). Island of Pohnpei lies to the north (-z).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const RY = L.REEF_Y;
  const [Hx, , Hz] = L.H, [Nx, , Nz] = L.NV, [Qx, , Qz] = L.Q;
  const r = rng(1181);

  // ---------------- world: sea, reef flat, surf, coral heads ----------------
  kit.water(scene, [4000, 4000], [0, -0.6, 0]);
  kit.plane(scene, [560, 440], 0x8fd6cc, [25, RY, -15]);                 // shallow reef flat
  kit.plane(scene, [620, 500], 0x7cc6c6, [25, RY - 0.08, -15]);         // reef slope rim
  const foam = [];
  for (let i = 0; i < 70; i++) {
    const along = -235 + i * 6.5;
    const f = kit.box(scene, [3 + r() * 4, 0.25, 1.2], 0xf4fbfb, [304 + r() * 3, RY, along], { roughness: 0.6 });
    f.rotation.y = Math.PI / 2; f.castShadow = false; foam.push({ f, ph: r() * 6 });
  }
  for (let i = 0; i < 80; i++) {
    const f = kit.box(scene, [3 + r() * 4, 0.25, 1.2], 0xf4fbfb, [-250 + i * 7, RY, 206 + r() * 3], { roughness: 0.6 });
    f.castShadow = false; foam.push({ f, ph: r() * 6 });
  }
  // coral heads (dense along the hook path, sparse elsewhere)
  {
    const cols = [0xe59a8c, 0xe8b77e, 0xe6d79a, 0xb9a2cf, 0x8fcaa6, 0xe4b0c2, 0xe0dccd, 0x9fb7a8];
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const N = 2600, im = new THREE.InstancedMesh(geo, m, N), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      let x, z;
      if (i < 1400) { const k = r(); x = lerp(-105, 20, k) + (r() - 0.5) * 34; z = lerp(105, -20, k) + (r() - 0.5) * 34; }
      else { x = -250 + r() * 550; z = -230 + r() * 430; }
      const s = 0.2 + Math.pow(r(), 1.8) * 0.75;
      o.position.set(x, RY + s * 0.15, z); o.scale.set(s * (0.8 + r() * 0.6), s * (0.5 + r() * 0.5), s * (0.8 + r() * 0.6)); o.rotation.set(r(), r() * 6, r()); o.updateMatrix();
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(cols[Math.floor(r() * cols.length)]));
    }
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }

  // ---------------- main island (Pohnpei) to the north + basalt quarry cliff ----------------
  kit.plane(scene, [900, 70], 0xe8d9b0, [0, -0.2, -285]);                 // beach
  kit.box(scene, [900, 2, 260], 0x7fae5c, [0, -1.0, -450]);              // island ground
  const hillM = new THREE.MeshStandardMaterial({ color: 0x6f9f52, roughness: 1, flatShading: true });
  [[-330, -470, 140, 120], [-150, -440, 110, 85], [-10, -520, 170, 150], [170, -470, 130, 100], [330, -500, 150, 110], [-160, -330, 60, 30]].forEach(([x, z, rr, h]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(rr, h, 8, 2), hillM); c.position.set(x, h / 2 - 1, z); c.rotation.y = x; c.receiveShadow = true; scene.add(c);
  });
  for (let i = 0; i < 90; i++) {                                          // mangrove fringe
    const x = -420 + i * 9.5 + r() * 3; if (Math.abs(x - Qx) < 40) continue;
    kit.box(scene, [6 + r() * 5, 3 + r() * 3, 5], 0x3f7a3c, [x, -0.3, -312 + r() * 4]);
  }
  const palms = [];
  for (let i = 0; i < 60; i++) { const x = -400 + r() * 800; if (Math.abs(x - Qx) < 45) continue; palms.push(L.palm(scene, kit, [x, -0.2, -300 - r() * 12], 1.3 + r() * 0.6, 0.15 + r() * 0.3, r() * 6)); }
  // quarry cliff: standing hex columns (cooling-lava beat), cliff block behind
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true, emissive: 0xff5a1a, emissiveIntensity: 0 });
  const cliffItems = [];
  {
    const d = 1.5;
    for (let row = 0; row < 6; row++) for (let k = 0; k < 30; k++) {
      const x = Qx - 23 + k * d * 0.87 * 1.0 + (row % 2) * d * 0.43, z = Qz - 3 - row * d * 0.75;
      const h = 7 + 6 * Math.sin(k * 0.35 + row * 0.6) ** 2 + row * 1.1 + r() * 1.5;
      cliffItems.push({ x, y: h / 2 - 0.2, z, len: h, ax: 'y', spin: 0, shade: 0.2 + r() * 0.8 });
    }
    kit.box(scene, [60, 16, 30], 0x4b5a3e, [Qx, -0.2, Qz - 26]);
  }
  const cliff = L.columnsMesh(scene, cliffItems, 1.5, cliffMat, r);
  const cliffSlab = kit.box(scene, [44, 9, 8], 0x3a2a22, [Qx - 2, -0.2, Qz - 6.5], { unique: true, emissive: 0xff5a1a, emissiveIntensity: 1.2 });
  const setCliffGap = g => {                       // g: 1.12 = fused, 0.9 = cracked apart
    const o = new THREE.Object3D(), q = new THREE.Quaternion();
    cliffItems.forEach((it, i) => { o.position.set(it.x, it.y, it.z); o.quaternion.copy(q); o.scale.set(g, it.len, g); o.updateMatrix(); cliff.setMatrixAt(i, o.matrix); });
    cliff.instanceMatrix.needsUpdate = true;
  };
  setCliffGap(0.92);
  const steam = [];
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xf4f1ec, roughness: 1, flatShading: true, transparent: true, opacity: 0.7 })); m.castShadow = false; m.visible = false; scene.add(m); steam.push({ m, x: Qx - 22 + r() * 44, z: Qz - 4 + r() * 5, o: r(), s: 0.8 + r() * 1.2 }); }
  const quarryCrew = [];
  for (let i = 0; i < 10; i++) quarryCrew.push(kit.person(scene, [Qx - 14 + i * 2.6 + r(), -0.2, Qz + 4 + r() * 3]));
  // the big demo column on the beach (about 6 m) + measuring bar
  const BC = [Qx + 5, -0.2, Qz + 14];
  const bigCol = L.columnsMesh(scene, [{ x: 0, y: 0, z: 0, len: 6, ax: 'x', spin: 0.3, shade: 0.4 }], 0.9, L.colMat(), r);
  bigCol.position.set(BC[0], BC[1] + 0.45, BC[2]);
  const scaleCrew = [kit.person(scene, [BC[0] - 3.8, BC[1], BC[2] + 1.0]), kit.person(scene, [BC[0] + 0.5, BC[1], BC[2] + 1.3]), kit.person(scene, [BC[0] + 3.9, BC[1], BC[2] - 0.6])];
  const rollers = [-2.2, 0, 2.2].map(dx => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.0, 8), kit.mat(0x9b7650)); c.rotation.x = Math.PI / 2; c.position.set(BC[0] + dx, BC[1] + 0.18, BC[2]); c.castShadow = true; scene.add(c); return c; });
  const lever = kit.rod(scene, [BC[0] + 3.4, BC[1] + 0.05, BC[2] + 0.2], [BC[0] + 1.8, BC[1] + 1.6, BC[2] + 0.9], 0.07, 0x6b4a32);
  const barMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const bar = new THREE.Group(); scene.add(bar);
  kit.box(bar, [6, 0.12, 0.12], 0, [0, 0, 0], { material: barMat, center: true });
  for (const x of [-3, 3]) kit.box(bar, [0.12, 0.7, 0.12], 0, [x, 0, 0], { material: barMat, center: true });
  bar.position.set(BC[0], BC[1] + 1.55, BC[2]);

  // ---------------- the naive heap (S1-S3) ----------------
  const rockM = new THREE.MeshStandardMaterial({ color: 0x77716a, roughness: 1, flatShading: true });
  const rocks = [];
  for (let i = 0; i < 80; i++) {
    const rr = 4.2 * Math.sqrt(r()), a = r() * Math.PI * 2, s = 0.45 + r() * 0.45;
    const h = Math.max(0, 2.6 * (1 - rr / 4.4)) * (0.55 + r() * 0.45);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); m.castShadow = m.receiveShadow = true; scene.add(m);
    const fin = new THREE.Vector3(Hx + Math.cos(a) * rr, RY + h + s * 0.5, Hz + Math.sin(a) * rr);
    const scat = new THREE.Vector3(fin.x - 4 - r() * 8, RY - 1.4, fin.z - 2 + (r() - 0.6) * 16);
    rocks.push({ m, fin, scat, src: i % 2 ? 1 : -1, rot: [r() * 6, r() * 6] });
  }
  rocks.sort((a, b) => a.fin.y - b.fin.y);
  const dumpCanoes = [-1, 1].map(sd => { const c = L.canoe(scene, kit, { crew: 2 }); c.position.set(Hx + sd * 8, RY + 0.5, Hz + 5 * sd); c.rotation.y = sd > 0 ? Math.PI * 0.6 : -Math.PI * 0.4; return c; });
  const waveMat = kit.mat(0xd2f1f3, { unique: true, transparent: true, opacity: 0.8, roughness: 0.3 });
  const wave = new THREE.Group(); scene.add(wave); wave.visible = false;
  kit.box(wave, [3.5, 1.6, 34], 0, [0, RY, 0], { material: waveMat });
  kit.box(wave, [1.2, 0.5, 34], 0xffffff, [-0.8, RY + 1.4, 0]);

  // ---------------- loose rolling columns (S7-S8) ----------------
  const looseIt = [];
  [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].forEach(([k, row]) => looseIt.push({ x: 0, y: 0, z: 0, len: 4.6, ax: 'x', k, row }));
  const loose = looseIt.map(it => { const m = L.columnsMesh(scene, [{ x: 0, y: 0, z: 0, len: it.len, ax: 'x', spin: 0 }], 0.8, L.colMat(), r); return { m, it }; });

  // ---------------- the first real islet at H (S9-S10) ----------------
  const demo = L.crissWall(scene, kit, { cx: Hx, cz: Hz, ax: 9, az: 7, th: 2.4, H: 3.4, d: 0.7, L: 4.2, sag: 0.3 }, r);
  const demoFill = kit.box(scene, [13.2, 1, 9.2], 0xcbbf9f, [Hx, RY, Hz]);
  const coral = [];
  {
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    const geo = new THREE.IcosahedronGeometry(0.35, 0), c = new THREE.Color();
    for (let i = 0; i < 160; i++) {
      const m = new THREE.Mesh(geo, cm.clone()); m.material.color.copy(c.setHex([0xf2eee4, 0xe8d7c8, 0xf7d6c8, 0xdcd3bf][i % 4]));
      m.castShadow = true; scene.add(m);
      coral.push({ m, x: Hx + (r() - 0.5) * 12, z: Hz + (r() - 0.5) * 8, t: r(), s: 0.7 + r() * 0.8 });
    }
  }

  // ---------------- the city: 99 islets in total (97 here + demo + Nandauwas) ----------------
  const cells = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 9; j++) {
    const x = -150 + 30 * i, z = -150 + 28 * j;
    if (Math.abs(x - Nx) < 40 && Math.abs(z - Nz) < 34) continue;           // Nandauwas footprint
    if (x === Hx && z === Hz) continue;                                      // the demo islet
    cells.push({ x, z, k: r() });
  }
  cells.sort((a, b) => a.k - b.k);
  const keepN = 97; cells.length = keepN;
  const islets = cells.map((cl, n) => {
    const sx = 30 - (8 + r() * 5), sz = 28 - (8 + r() * 4);
    const g = new THREE.Group(); g.position.set(cl.x, 0, cl.z); scene.add(g);
    const ax = sx / 2, az = sz / 2, th = 1.8 + r() * 0.6, hh = 1.8 + r() * 1.8;
    const w = L.crissWall(g, kit, { ax, az, th, H: hh, d: 0.6, L: 3.4 + r(), sag: r() * 0.4 }, r);
    kit.box(g, [2 * ax - 2 * th + 0.4, 0.8 - RY, 2 * az - 2 * th + 0.4], 0xc6ba9a, [0, RY, 0]);
    if (r() < 0.55) { const hut = new THREE.Group(); hut.position.set((r() - 0.5) * (ax - th - 2), 0.8, (r() - 0.5) * (az - th - 2)); g.add(hut);
      kit.box(hut, [3.4, 1.6, 2.6], 0xa8834f, [0, 0, 0]); const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.0, 4), kit.mat(0xc9a05a)); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8; roof.position.y = 2.6; roof.castShadow = true; hut.add(roof); }
    if (r() < 0.4) palms.push(L.palm(g, kit, [(r() - 0.5) * (ax - th), 0.8, (r() - 0.5) * (az - th)], 1.0 + r() * 0.4, 0.2 + r() * 0.3, r() * 6));
    const ppl = []; for (let p = 0, np = Math.floor(r() * 4); p < np; p++) ppl.push(kit.person(g, [(r() - 0.5) * (2 * ax - 2 * th - 1), 0.8, (r() - 0.5) * (2 * az - 2 * th - 1)]));
    const dist = Math.hypot(cl.x - Hx, cl.z - Hz);
    return { g, w, cl, dist, ppl, ph: r() * 6 };
  });
  const maxDist = Math.max(...islets.map(i => i.dist));
  islets.forEach(i => (i.g.visible = false));

  // Nandauwas: double enclosure, corners rise to ~7.5 m, gate on the west side, central tomb
  const nanFill = kit.box(scene, [44, 1.35, 36], 0xbfb294, [Nx, RY, Nz]); nanFill.visible = false;
  const nanOut = L.crissWall(scene, kit, { cx: Nx, cz: Nz, ax: 24, az: 20, th: 3.6, H: 7.5, sag: 1.0, d: 0.8, L: 4.8, gate: { side: 3, w: 4 } }, r);
  const nanIn = L.crissWall(scene, kit, { cx: Nx + 2, cz: Nz, ax: 11, az: 9, th: 2.2, H: 4.5, sag: 0.4, d: 0.7, L: 4.0, base: 0.9, gate: { side: 3, w: 2.6 } }, r);
  const tomb = new THREE.Group(); scene.add(tomb); tomb.position.set(Nx + 2, 0.9, Nz);
  kit.box(tomb, [4.4, 1.2, 3.6], 0x3d4046, [0, 0, 0]);
  L.columnsMesh(tomb, [-1.4, -0.7, 0, 0.7, 1.4].map(z => ({ x: 0, y: 1.55, z, len: 5, ax: 'x', spin: 0 })), 0.68, L.colMat(), r);
  const nanPeople = [kit.person(scene, [Nx - 26.5, RY, Nz + 19]), kit.person(scene, [Nx - 26.8, RY, Nz + 16.5])];
  for (let i = 0; i < 8; i++) nanPeople.push(kit.person(scene, [Nx - 10 + r() * 20, 0.9, Nz - 14 + r() * 4]));
  const nanBar = new THREE.Group(); scene.add(nanBar);
  kit.box(nanBar, [0.16, 7.5, 0.16], 0, [0, 0, 0], { material: barMat });
  for (const y of [0, 7.5]) kit.box(nanBar, [0.9, 0.14, 0.14], 0, [0, y, 0], { material: barMat, center: true });
  nanBar.position.set(Nx - 25.4, RY, Nz + 21.6);
  [nanOut.group, nanIn.group, tomb, nanBar, ...nanPeople].forEach(o => (o.visible = false));
  const topNear = (W, x, z, rad = 1.6) => { let y = 0; W.items.forEach(it => { if (Math.hypot(it.x + W.group.position.x - x, it.z + W.group.position.z - z) < rad) y = Math.max(y, it.y + 0.4); }); return y; };

  // construction islet for the transport beat (S15-S16), east of the city
  const RS = [205, 0, -8];
  const site = L.crissWall(scene, kit, { cx: RS[0], cz: RS[2], ax: 8, az: 6, th: 2.2, H: 3.6, d: 0.7, L: 4 }, r);
  site.setK(0.62); site.group.visible = false;
  const siteTop = site.topAt(Math.round(site.total * 0.62));
  const ramp = new THREE.Group(); scene.add(ramp); ramp.visible = false;
  const rampFoot = [RS[0] - 16, RY, RS[2] + 1], rampHead = [RS[0] - 8, siteTop + 0.2, RS[2] + 1];
  for (const dz of [-1.4, 1.4]) kit.rod(ramp, [rampFoot[0], rampFoot[1], rampFoot[2] + dz], [rampHead[0], rampHead[1], rampHead[2] + dz], 0.26, 0x9b7650, { shadow: true });
  const tRaft = L.raft(scene, kit, r); tRaft.visible = false;
  const tCol = L.columnsMesh(scene, [{ x: 0, y: 0, z: 0, len: 5.2, ax: 'z', spin: 0 }], 0.75, L.colMat(), r); tCol.visible = false;
  const haulers = [0, 1, 2, 3].map(i => kit.person(scene, [RS[0] - 6 + i * 1.3, siteTop, RS[2] - 1 + (i % 2) * 2.2]));
  const ropes = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0xd9c79a));
  haulers.forEach(p => (p.visible = false)); ropes.forEach(p => (p.visible = false));

  // canoe traffic on canals / lagoon lanes
  const lanes = [
    { ax: 'x', c: -81.5, a: -140, b: 200 }, { ax: 'x', c: 4, a: -140, b: 100 }, { ax: 'x', c: -108, a: -140, b: 200 }, { ax: 'x', c: 32, a: -140, b: 200 },
    { ax: 'z', c: -75, a: -160, b: 110 }, { ax: 'z', c: 45, a: -160, b: 110 }, { ax: 'z', c: 105, a: -160, b: 110 }, { ax: 'z', c: -15, a: -160, b: 110 },
  ];
  const canoes = [];
  for (let n = 0; n < 22; n++) {
    const ln = lanes[n % lanes.length], c = L.canoe(scene, kit, { crew: 1 + (n % 3), color: [0x8a5a3a, 0x9c6b45, 0x7a4e33][n % 3] });
    canoes.push({ c, ln, u0: r(), v: (n % 2 ? 1 : -1) * (3 + r() * 2.5) });
  }
  // hook fleet near the opening glide + the king
  const fleet = [];
  for (let n = 0; n < 6; n++) { const c = L.canoe(scene, kit, { crew: 2 }); fleet.push({ c, p: [-90 + n * 14 + r() * 6, -10 + (n % 2 ? 1 : -1) * (5 + r() * 6) + 80 - n * 13], v: 2 + r() * 2, a: -0.8 + r() * 0.5 }); }
  const kingCanoe = L.canoe(scene, kit, { crew: 1 }); kingCanoe.position.set(Hx + 11, RY + 0.5, Hz + 8); kingCanoe.rotation.y = 2.6;
  const king = kit.person(kingCanoe, [1.2, -0.2, 0], 1.25);
  kit.box(king, [0.42, 0.22, 0.42], 0xf2c14e, [0, 1.62, 0]);
  kit.box(king, [0.62, 1.0, 0.62], 0xc0392b, [0, 0.35, 0]);
  const kArm = kit.rod(king, [0, 1.15, 0], [0.9, 1.5, 0.45], 0.06, 0x161616);
  const bBuild = kit.bubble(scene, 'Build here!', [Hx + 9, 3.4, Hz + 6], 3.0); bBuild.visible = false;
  const bPile = kit.bubble(scene, 'My pile!', [0, 0, 0], 1.8); bPile.visible = false;

  // rafts for the finale time-lapse (from the island toward the city)
  const lapse = [];
  for (let n = 0; n < 9; n++) { const g = L.raft(scene, kit, r); const col = L.columnsMesh(g, [{ x: 0, y: 0.3, z: 0, len: 5, ax: 'z', spin: 0 }], 0.75, L.colMat(), r); g.visible = false; lapse.push({ g, x0: -200 + n * 42, z0: -250, x1: -120 + n * 34 + r() * 10, z1: -125 + (n % 3) * 4, d: r() * 0.4 }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const gx = Nx - 6, gz = Nz + 20 - 1.8, gTop = topNear(nanOut, gx, gz, 3.2);
  const nestG = new THREE.Group(); scene.add(nestG); nestG.position.set(gx + 0.9, gTop, gz); nestG.visible = false;
  const twigs = [];
  for (let l = 0; l < 4; l++) for (let k = 0; k < 2; k++) {
    const b = kit.box(nestG, [1.2, 0.12, 0.12], 0x8a6236, [0, l * 0.12, 0]); b.rotation.y = l % 2 ? Math.PI / 2 : 0;
    if (l % 2) b.position.x = (k - 0.5) * 0.7; else b.position.z = (k - 0.5) * 0.7; twigs.push(b);
  }
  const messy = new THREE.Group(); scene.add(messy); messy.position.set(gx + 3.6, gTop, gz + 0.1); messy.visible = false;
  const mTw = [];
  for (let k = 0; k < 12; k++) { const b = kit.box(messy, [0.9 + r() * 0.5, 0.08, 0.08], 0xb08a5a, [(r() - 0.5) * 0.5, 0.05 + r() * 0.4, (r() - 0.5) * 0.5]); b.rotation.set(r() * 3, r() * 3, r() * 3); mTw.push({ b, p0: b.position.clone(), r0: b.rotation.clone(), v: [3 + r() * 4, 1 + r() * 2.5, (r() - 0.5) * 3] }); }
  const wind = [];
  for (let k = 0; k < 14; k++) { const w = kit.box(scene, [2.5 + r() * 2, 0.05, 0.05], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.85 }); w.castShadow = false; w.visible = false; wind.push({ w, y: gTop + 0.2 + r() * 2.2, z: gz - 1 + r() * 3.5, o: r() }); }
  const bGus = kit.bubble(scene, 'Log cabin!', [gx - 0.2, gTop + 2.2, gz + 0.3], 1.0); bGus.visible = false;
  const cTop = topNear(nanOut, Nx - 22.2, Nz - 18.2, 1.6) + 0.15;
  const bNext = kit.bubble(scene, 'Next?', [Nx - 21.2, cTop + 0.2, Nz - 19.6], 0.75); bNext.visible = false;

  // ---------------- HUD labels (screen-locked, kept out of the 42-58% caption band) ----------------
  const huds = [];
  const mk = (text, sy, hFrac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, { depthTest: false, ...opts }); s.visible = false; const h = { s, sy, hFrac, a, b, asp: s.scale.x / s.scale.y }; huds.push(h); return h; };
  mk('BASALT COLUMNS', 0.72, 0.1, T0(5) + 1.6, T1(5) + 0.1);
  mk('≈ 6 m LONG', 0.72, 0.1, T0(6) + 0.7, T0(7));
  mk('HEAVIEST ≈ 45 t', -0.66, 0.09, T0(6) + 2.6, T0(7));
  mk('!', 0.7, 0.16, T0(7) + 1.0, T0(8), { color: '#ff4a2e', stroke: '#ffffff' });
  mk('NO MORTAR', 0.72, 0.1, T0(9) + 2.6, T0(10));
  mk('CORAL FILL', 0.72, 0.1, T0(10) + 0.5, T1(10));
  mk('99 ISLETS', 0.7, 0.13, T0(12) + 0.8, T0(13));
  mk('≈ 7.5 m', 0.72, 0.11, T0(14) + 2.9, T0(15));
  mk('RAFTS?', 0.72, 0.1, T0(15) + 2.2, T0(16));
  mk('RAMPS?', -0.66, 0.1, T0(15) + 4.0, T0(16));
  mk('STILL DEBATED', 0.72, 0.1, T0(16) + 0.3, T0(17));
  mk('≈ 750,000 t', 0.72, 0.11, T0(18) + 3.0, T0(19));
  mk('FROM ≈ 1200 AD', -0.66, 0.085, T0(18) + 1.2, T0(19));
  mk('NAN MADOL', 0.78, 0.13, T0(19) + 0.6, 1e9);
  mk('Pohnpei · Micronesia', 0.48, 0.075, T0(19) + 1.1, T0(20));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  function placeHud(t) {
    camera.updateMatrixWorld();
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    const d = 10, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    huds.forEach(h => {
      h.s.visible = t >= h.a && t < h.b; if (!h.s.visible) return;
      const hh = h.hFrac * 2 * half; h.s.userData.baseScale.set(hh * h.asp, hh, 1);
      h.s.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_u, h.sy * half);
      kit.popScale(h.s, prog(t, h.a, 0.4, ease.back));
    });
  }
  const laneP = (ln, u) => { const s = lerp(ln.a, ln.b, ((u % 1) + 1) % 1); return ln.ax === 'x' ? [s, ln.c] : [ln.c, s]; };
  const sqz = (o, s) => o.scale.set(1, Math.max(0.001, s), 1);

  // ---------------- timeline ----------------
  let dir;
  on(t => {
    dir.apply(t);
    const sunAt = t < T0(4) ? [Hx, Hz] : t < T0(7) ? [Qx, Qz] : t < T0(12) ? [Hx, Hz] : t >= T0(15) && t < T0(17) ? [RS[0], RS[2]] : [Nx - 60, Nz];
    focusSun(sunAt[0], sunAt[1]);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    foam.forEach(f => { f.f.scale.set(1, 0.6 + 0.8 * Math.abs(Math.sin(t * 1.6 + f.ph)), 1); });
    palms.forEach((p, n) => { const g = t >= T0(17) + D(17) * 0.5 && t < T1(17) ? 0.25 : 0.06; p.userData.crown.rotation.z = Math.sin(t * 1.4 + n) * g; p.userData.crown.rotation.x = Math.cos(t * 1.1 + n) * g * 0.6; });

    // canoe traffic + hook fleet + king
    canoes.forEach((k, n) => {
      const u = k.u0 + k.v * t / (k.ln.b - k.ln.a); const [x, z] = laneP(k.ln, u);
      k.c.position.set(x, RY + 0.5 + Math.sin(t * 2 + n) * 0.06, z);
      k.c.rotation.y = k.ln.ax === 'x' ? (k.v > 0 ? 0 : Math.PI) : (k.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      k.c.userData.people.forEach((p, i) => (p.rotation.z = Math.sin(t * 5 + i + n) * 0.18));
      k.c.visible = !(t >= T0(15) && t < T0(17) && Math.abs(x - RS[0]) < 30);
    });
    fleet.forEach((f, n) => { f.c.visible = t < T0(4); const x = f.p[0] + Math.cos(f.a) * f.v * t, z = f.p[1] - Math.sin(f.a) * f.v * t; f.c.position.set(x, RY + 0.5 + Math.sin(t * 2.2 + n) * 0.06, z); f.c.rotation.y = f.a; f.c.userData.people.forEach((p, i) => (p.rotation.z = Math.sin(t * 6 + i + n) * 0.22)); });
    kingCanoe.visible = t < T0(4);
    kArm.rotation.z = Math.sin(t * 3) * 0.12;
    vis(bBuild, t, 2.6, T0(1)); if (bBuild.visible) pop(bBuild, t, 2.6);

    // S1-S3 heap: dumped, then washed away by the tide
    const heapOn = t >= T0(1) - 0.05 && t < T0(4);
    dumpCanoes.forEach((c, n) => { c.visible = t >= T0(1) - 0.05 && t < T0(4); c.position.y = RY + 0.5 + Math.sin(t * 2 + n) * 0.07; });
    const wx = lerp(30, -40, prog(t, T0(3) + 0.15, D(3) * 0.95, ease.linear));
    wave.visible = t >= T0(3) && t < T0(4); wave.position.set(Hx + wx, 0, Hz); wave.scale.y = 1 + 0.15 * Math.sin(t * 9);
    rocks.forEach((k, i) => {
      k.m.visible = heapOn;
      if (!heapOn) return;
      const ta = T0(1) + 0.15 + (i / rocks.length) * D(1) * 0.8, kk = prog(t, ta, 0.5, ease.in);
      const src = new THREE.Vector3(Hx + k.src * 8, RY + 1.6, Hz + 5 * k.src);
      const p = src.clone().lerp(k.fin, kk); p.y += Math.sin(kk * Math.PI) * 3.5;
      if (t < ta) k.m.visible = false;
      const tw = T0(3) + 0.15 + clamp((30 - (k.fin.x - Hx)) / 70) * D(3) * 0.95, w = prog(t, tw, 1.6, ease.inOut);
      if (w > 0) p.copy(k.fin).lerp(k.scat, w), p.y += Math.sin(w * Math.PI) * 1.2;
      k.m.position.copy(p); k.m.rotation.set(k.rot[0] + w * 5, k.rot[1] + kk * 3, 0);
    });
    const pc = dumpCanoes[0].position; bPile.position.set(pc.x - 1, 3.0, pc.z); vis(bPile, t, T0(3) + 1.4, T0(4)); if (bPile.visible) pop(bPile, t, T0(3) + 1.4);

    // S5 lava cools and cracks into columns
    const cool = prog(t, T0(4), D(4) + D(5) * 0.65, ease.inOut);
    cliffMat.emissiveIntensity = t < T0(4) ? 0 : 1.5 * (1 - cool);
    cliffSlab.visible = t >= T0(4) && t < T0(5) + D(5) * 0.35;
    cliffSlab.material.emissiveIntensity = 0.9;
    if (t >= T0(4) - 0.1 && t < T0(6) + 0.1) setCliffGap(lerp(1.12, 0.9, prog(t, T0(5) + D(5) * 0.2, D(5) * 0.55, ease.out)));
    steam.forEach(p => { const u = ((t - T0(4)) / 2.6 + p.o) % 1; p.m.visible = t >= T0(4) && t < T0(6); if (!p.m.visible) return; p.m.position.set(p.x + u * 3, 3 + u * 18, p.z + u * 4); p.m.scale.setScalar(p.s * (0.6 + u * 2.4)); p.m.material.opacity = 0.75 * (1 - u) * (1 - cool * 0.6); });
    quarryCrew.forEach((p, n) => (p.position.y = -0.2 + Math.abs(Math.sin(t * 4 + n)) * 0.12));
    // S6: lever rocks the big column
    const lv = t >= T0(6) && t < T0(7) ? Math.max(0, Math.sin((t - T0(6)) * 3.2)) : 0;
    const rollX = lerp(-2.5, 2.5, prog(t, T0(6), D(6), ease.linear));
    bigCol.position.set(BC[0] + rollX, BC[1] + 0.8 + lv * 0.1, BC[2]); bigCol.rotation.z = lv * 0.02;
    rollers.forEach((c, n) => { c.position.x = BC[0] + rollX * 0.5 + (n - 1) * 2.2; c.rotation.y = -rollX * 3; });
    scaleCrew[0].position.x = BC[0] + rollX - 3.6; scaleCrew[0].rotation.z = -0.3;
    bar.position.x = BC[0] + rollX; bar.position.y = BC[1] + 1.9;
    lever.rotation.z = -lv * 0.2;
    bar.visible = t >= T0(6) + 0.6 && t < T0(7); if (bar.visible) bar.scale.x = Math.max(0.01, prog(t, T0(6) + 0.6, 0.6, ease.out));
    scaleCrew.forEach((p, n) => (p.rotation.z = n === 2 ? -lv * 0.3 : Math.sin(t * 3 + n) * 0.05));

    // S7-S8 loose columns stacked, then roll apart
    loose.forEach(({ m, it }, n) => {
      m.visible = t >= T0(7) && t < T0(9) + 0.2;
      const base = new THREE.Vector3(Hx - 0.2, RY + 0.4 + it.row * 0.7, Hz - 1.6 + it.k * 0.8);
      const roll = prog(t, T0(7) + 0.9 + n * 0.15, 2.6, ease.out) * (it.row > 0 || n !== 1 ? 1 : 0);
      const side = (it.k - 1) >= 0 ? 1 : -1, dist = (2.2 + it.row * 1.8) * roll;
      m.position.set(base.x + (n - 2.5) * 0.4 * roll, lerp(base.y, RY + 0.4, roll), base.z + side * dist);
      m.rotation.x = -side * dist / 0.4;
      if (t >= T0(7) && t < T0(7) + 0.6) m.position.y += (1 - prog(t, T0(7), 0.6, ease.out)) * (4 + n);
    });

    // S9 wall rises course by course; S10 coral fill raises the platform
    const dOn = t >= T0(9);
    demo.group.visible = dOn;
    demo.setK(t < T0(9) ? 0 : prog(t, T0(9) + 0.2, D(9) * 0.85, ease.inOut));
    const fill = prog(t, T0(10) + 0.3, D(10) * 0.8, ease.out);
    demoFill.visible = t >= T0(10) + 0.3; sqz(demoFill, (0.85 - RY) * fill);
    coral.forEach(c => {
      const ta = T0(10) + 0.1 + c.t * D(10) * 0.7, k = prog(t, ta, 0.7, ease.in);
      c.m.visible = t >= ta && t < T0(12);
      c.m.position.set(c.x, lerp(9, RY + (0.85 - RY) * fill + 0.1, k), c.z); c.m.scale.setScalar(c.s); c.m.rotation.set(t * 3 + c.t * 9, c.t * 6, 0);
    });

    // S12 the city pops up; S18 time-lapse grows every wall
    islets.forEach((it, n) => {
      const ta = T0(12) + 0.3 + (it.dist / maxDist) * D(12) * 0.6;
      it.g.visible = t >= ta;
      if (!it.g.visible) return;
      it.g.scale.y = Math.max(0.01, prog(t, ta, 0.5, ease.back));
      const grow = t < T0(18) ? 0.7 : lerp(0.7, 1, prog(t, T0(18) + 0.4 + (n % 13) * 0.25, 2.5, ease.out));
      it.w.setK(grow);
      it.ppl.forEach((p, i) => (p.position.y = 0.8 + Math.abs(Math.sin(t * 3.5 + i + it.ph)) * 0.1));
    });
    const nanOn = t >= T0(12) + 0.3;
    [nanOut.group, nanIn.group, tomb, nanFill].forEach(o => (o.visible = nanOn));
    nanPeople.forEach((p, n) => { p.visible = nanOn; p.rotation.z = Math.sin(t * 2.5 + n) * 0.08; });
    const nk = t < T0(14) ? 0.5 : prog(t, T0(14) + 0.2, D(14) * 0.6, ease.inOut) * 0.5 + 0.5;
    nanOut.setK(nk); nanIn.setK(Math.min(1, nk * 1.05));
    nanBar.visible = t >= T0(14) + 2.5 && t < T0(15); if (nanBar.visible) nanBar.scale.y = Math.max(0.01, prog(t, T0(14) + 2.5, 0.5, ease.out));

    // S15-S16 raft drifts in on the tide, crew levers the column up the ramp
    const tOn = t >= T0(15) && t < T0(17);
    site.group.visible = t >= T0(12); ramp.visible = tOn; tRaft.visible = tOn; tCol.visible = tOn;
    haulers.forEach(p => (p.visible = tOn)); ropes.forEach(p => (p.visible = false));
    if (tOn) {
      const arrive = prog(t, T0(15), D(15) * 0.5, ease.out);
      const rx = rampFoot[0] - 4.5, rz = lerp(RS[2] + 40, rampFoot[2], arrive);
      tRaft.position.set(rx, RY + 0.55 + Math.sin(t * 2) * 0.06, rz); tRaft.rotation.y = Math.PI / 2;
      tRaft.userData.poles.forEach((p, i) => (p.rotation.z = Math.sin(t * 2.4 + i) * 0.25));
      const up = prog(t, T0(15) + D(15) * 0.55, D(15) * 0.45 + D(16) * 0.5, ease.inOut);
      const slide = prog(t, T0(15) + D(15) * 0.45, 0.6, ease.inOut);
      const onRamp = new THREE.Vector3(...rampFoot).lerp(new THREE.Vector3(...rampHead), up);
      const onRaft = new THREE.Vector3(rx, RY + 1.1, rz);
      const cp = onRaft.clone().lerp(onRamp.clone().setY(onRamp.y + 0.5), slide);
      if (up > 0) cp.copy(onRamp).setY(onRamp.y + 0.5);
      const fin = prog(t, T0(16) + D(16) * 0.5, 0.8, ease.inOut);
      cp.x += fin * 4;
      tCol.position.copy(cp);
      haulers.forEach((p, i) => { p.position.x = RS[0] - 6.5 + i * 1.2 + up * 2.5; p.rotation.z = -0.35 + Math.sin(t * 6 + i) * 0.08; });
      ropes.forEach((rp, i) => {
        const h = haulers[i * 2 + 1].position, a = new THREE.Vector3(h.x, h.y + 1.0, h.z), b = cp.clone().add(new THREE.Vector3(0, 0.3, i ? 1.6 : -1.6));
        const len = a.distanceTo(b); rp.visible = up > 0.01 && fin < 0.5; rp.position.copy(b); rp.scale.y = len;
        rp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
      });
    }

    // S17 Gus builds a crisscross nest; the wind scatters the messy one next door
    const gOn = t >= T0(17) && t < T0(18);
    nestG.visible = gOn; messy.visible = gOn;
    twigs.forEach((b, k) => { const ta = T0(17) + 0.3 + k * D(17) * 0.05; b.visible = t >= ta; if (b.visible) { const kk = prog(t, ta, 0.3, ease.back); b.scale.set(kk, 1, kk); } });
    const gust = prog(t, T0(17) + D(17) * 0.55, 1.2, ease.out);
    mTw.forEach(m => { m.b.position.set(m.p0.x + m.v[0] * gust * 3, m.p0.y + m.v[1] * gust * 2, m.p0.z + m.v[2] * gust); m.b.rotation.set(m.r0.x + gust * 9, m.r0.y + gust * 5, m.r0.z); m.b.visible = gust < 0.98; });
    wind.forEach(w => { const u = ((t - (T0(17) + D(17) * 0.5)) * 1.6 + w.o) % 1; w.w.visible = gOn && t > T0(17) + D(17) * 0.5 && t < T0(17) + D(17) * 0.85; w.w.position.set(gx - 6 + u * 14, w.y, w.z); });

    let gusOn = false;
    if (t >= T0(2) - 0.3 && t < T0(3) + 1.0) {
      gusOn = true; const k = prog(t, T0(2) - 0.3, 1.0, ease.out), away = prog(t, T0(3) + 0.3, 0.7, ease.in);
      gus.position.set(Hx + lerp(10, 0.2, k) - away * 10, RY + 3.0 + lerp(8, 0, k) + away * 8, Hz + lerp(8, 0, k));
      gus.rotation.y = -0.6; gus.userData.flap(t, k < 0.98 || away > 0);
    } else if (gOn) {
      gusOn = true; const k = prog(t, T0(17) - 0.2, 0.7, ease.out);
      gus.position.set(gx - 0.6, gTop + lerp(4, 0, k), gz + lerp(3, 0, k));
      gus.rotation.y = -1.2 + Math.sin(t * 4) * 0.25 * (gust < 0.05);
      const fl = k < 0.98 || (gust > 0 && gust < 0.9);
      gus.userData.flap(t, fl);
    } else if (t >= T0(20) - 0.1) {
      gusOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(Nx - 22.2 + lerp(-10, 0, k), cTop + lerp(9, 0, k), Nz - 18.2 + lerp(-8, 0, k));
      gus.rotation.y = 0.6 + Math.sin(t * 2.5) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(bGus, t, T0(17) + D(17) * 0.78, T0(18)); if (bGus.visible) pop(bGus, t, T0(17) + D(17) * 0.78);
    vis(bNext, t, T0(20) + 1.0, 1e9); if (bNext.visible) pop(bNext, t, T0(20) + 1.0);

    // S18 finale rafts stream in from the island
    lapse.forEach((l, n) => {
      const u = ((t - T0(18)) / D(18) * 1.3 + l.d) % 1;
      l.g.visible = t >= T0(18) && t < T0(19);
      l.g.position.set(lerp(l.x0, l.x1, u), RY + 0.55, lerp(l.z0, l.z1, u)); l.g.rotation.y = Math.atan2(-(l.z1 - l.z0), l.x1 - l.x0);
    });

    placeHud(t);
  });

  // ---------------- camera ----------------
  dir = new Director(camera);
  const NWc = [Nx - 22.2, cTop, Nz - 18.2];
  dir.add({ t0: 0, from: { pos: [-98, 2.3, 98], look: [-70, 0.6, 66] }, to: { pos: [-6, 3.6, 14], look: [Hx + 4, 1.6, Hz] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [Hx + 15, 7.5, Hz + 16], look: [Hx, 0.8, Hz] }, to: { pos: [Hx + 9, 4.6, Hz + 11], look: [Hx, 1.0, Hz] }, drift: 0.35 })
    .add({ t0: T0(2), from: { pos: [Hx + 9, 4.4, Hz + 9], look: [Hx, 2.3, Hz] }, to: { pos: [Hx + 4.2, 3.4, Hz + 4.6], look: [Hx, 2.6, Hz] }, push: 0.04, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [Hx - 22, 7, Hz + 14], look: [Hx + 2, 0.5, Hz] }, to: { pos: [Hx - 13, 3.8, Hz + 8], look: [Hx - 3, 0.3, Hz] }, drift: 0.55 })
    .add({ t0: T0(4), orbit: { center: [Qx, 0, Qz - 4], radius: 60, radius2: 21, height: 16, height2: 6.5, a0: 1.1, a1: -0.55, lookY: 6 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [BC[0] + 9, 3.4, BC[2] + 8], look: [BC[0], 0.8, BC[2]] }, to: { pos: [BC[0] + 1.0, 2.0, BC[2] + 5.2], look: [BC[0] + 1.5, 1.0, BC[2]] }, push: 0.04, drift: 0.7 })
    .add({ t0: T0(7), from: { pos: [Hx + 9, 4.2, Hz + 7], look: [Hx, 0.8, Hz] }, to: { pos: [Hx + 5.2, 2.6, Hz + 4.2], look: [Hx, 0.5, Hz] }, push: 0.05, drift: 0.75 })
    .add({ t0: T0(9), orbit: { center: [Hx, 0, Hz], radius: 19, radius2: 14, height: 9, height2: 5.5, a0: 0.9, a1: -0.5, lookY: 1.2 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [Hx, 0, Hz], radius: 15, radius2: 60, height: 11, height2: 42, a0: 0.7, a1: -1.6, lookY: 0.5 }, ease: k => 0.35 * k + 0.65 * k * k, push: 0 })
    .add({ t0: T0(12), orbit: { center: [10, 0, -30], radius: 125, radius2: 95, height: 62, height2: 40, a0: 0.95, a1: -0.25, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [-30, 3.3, -79], look: [10, 2.2, -79] }, to: { pos: [72, 3.6, -79], look: [112, 3.0, -76] }, ease: ease.linear, push: 0, drift: 0.02 })
    .add({ t0: T0(14), orbit: { center: [Nx - 24, 0, Nz + 20], radius: 16, radius2: 11.5, height: 2.5, height2: 8, a0: -0.5, a1: 0.65, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [RS[0] - 12, 0, RS[2] + 4], radius: 15, radius2: 11, height: 5, height2: 7.5, a0: -1.4, a1: 0.7, lookY: 1.6 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [gx + 6.5, gTop + 4.6, gz + 7.5], look: [gx + 1.2, gTop + 0.4, gz] }, to: { pos: [gx + 3.0, gTop + 3.0, gz + 4.6], look: [gx + 1.2, gTop + 0.5, gz] }, push: 0, drift: 0.75 })
    .add({ t0: T0(18), orbit: { center: [20, 0, -60], radius: 120, radius2: 95, height: 48, height2: 36, a0: -0.6, a1: 0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [Nx, 0, Nz], radius: 75, radius2: 52, height: 34, height2: 20, a0: -1.25, a1: -0.35, lookY: 1 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [NWc[0] - 10, NWc[1] + 6.5, NWc[2] - 3.0], look: [NWc[0] + 6, NWc[1] - 0.6, NWc[2] + 5] }, to: { pos: [NWc[0] - 3.0, NWc[1] + 3.6, NWc[2] - 6.8], look: [NWc[0] + 6, NWc[1] - 0.6, NWc[2] + 6] }, push: 0, drift: 0.8 });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(8), T0(13), T0(17) + D(17) * 0.55, at(/^99/), at(/^45/), at(/^1200/), at(/^750/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => h.a < 1e8 && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: 2.6, type: 'pop' }, { t: T0(3) + 1.4, type: 'pop' }, { t: T0(17) + D(17) * 0.78, type: 'pop' }, { t: T0(20) + 1.0, type: 'pop' });
  sfx.push({ t: T0(7) + 1.0, type: 'thud' }, { t: T0(16) + D(16) * 0.5 + 0.8, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T0(13), type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`nan-madol: ${islets.length + 2} islets, Nandauwas ${nanOut.total}+${nanIn.total} columns`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

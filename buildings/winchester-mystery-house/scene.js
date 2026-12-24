// Winchester Mystery House, San Jose — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1922; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- farm + orchard ----------------
  kit.plane(scene, [3000, 3000], 0xa8c46a, [0, -0.03, 0]);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x9ccf6a })); yard.rotation.x = -Math.PI / 2; yard.position.y = -0.01; scene.add(yard);
  kit.plane(scene, [5, 70], 0xd8c8a0, [0, 0.0, 42]);
  const trees = []; for (let i = -5; i <= 5; i++) for (const zr of [-58, -66, -74]) { if (rnd() < 0.15) continue; const g = new THREE.Group(); g.position.set(i * 9 + rnd() * 2, 0, zr + rnd() * 2); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), kit.mat(0x7a5a3a)); tr.position.y = 1.5; g.add(tr); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), kit.mat([0x4f9a4a, 0x5fae55, 0x3f8a40][trees.length % 3])); c.position.y = 4.2; g.add(c); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), kit.mat(0xf2a030)); f.position.set(Math.cos(k * 1.6) * 1.9, 4 + Math.sin(k) * 0.8, Math.sin(k * 1.6) * 1.9); g.add(f); } trees.push(g); }
  for (const [x, z] of [[-44, 20], [46, 16], [-48, -20], [50, -24], [-30, 44], [34, 46]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 10, 7), kit.mat(0x6a4a2e)); tr.position.y = 5; g.add(tr); const c = new THREE.Mesh(new THREE.ConeGeometry(3.4, 12, 8), kit.mat(0x2f6a3a)); c.position.y = 13; g.add(c); trees.push(g); }
  // fence
  const FZ = 34; for (let x = -40; x <= 40; x += 3) { if (Math.abs(x) < 3) continue; kit.box(scene, [0.3, 1.6, 0.3], 0xf4f0e6, [x, 0, FZ]); } for (const y of [0.6, 1.2]) for (const s of [-1, 1]) kit.box(scene, [37, 0.15, 0.12], 0xf4f0e6, [s * 21.5, y, FZ]);
  const POST = V3(7, 1.62, FZ); kit.box(scene, [0.5, 1.6, 0.5], 0xf4f0e6, [7, 0, FZ]);
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6), fg = new THREE.SphereGeometry(0.18, 6, 4);
    const tm = [kit.mat(0x6f9f3e), kit.mat(0x8ab84a), kit.mat(0x5a8a3a)], pm = [new THREE.MeshStandardMaterial({ color: 0x96bc5a }), new THREE.MeshStandardMaterial({ color: 0xb8d27a }), new THREE.MeshStandardMaterial({ color: 0x8cb04a })], fm = [kit.mat(0xffffff), kit.mat(0xf2d23a), kit.mat(0xd87aa0)];
    for (let n = 0; n < 1700; n++) { const x = (rnd() - 0.5) * 160, z = -80 + rnd() * 150; if (Math.abs(x) < 3 && z > 8) continue; if (Math.abs(x) < 34 && z > -26 && z < 22) continue;
      const fl = n % 5 === 0; const m = new THREE.Mesh(fl ? fg : tg, fl ? fm[n % 3] : tm[n % 3]); m.position.set(x, fl ? 0.25 : 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 36 + (n % 3) * 7, -100 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }

  // ---------------- house modules ----------------
  const FH = 3.4;
  const WALLS = [0xf2d89a, 0xe8c886, 0xf6e2b0, 0xe0b878, 0xf0d0a0];
  const winM = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, emissive: 0xffc06a, emissiveIntensity: 0 });
  const roofM = kit.mat(0xa8482e), trimM = kit.mat(0xf8f4ea);
  const mods = [];
  const mkMod = (x, z, w, d, fl, kind, t, opt = {}) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); g.visible = false; const h = fl * FH;
    const body = kit.box(g, [w, h, d], opt.col ?? WALLS[mods.length % WALLS.length], [0, 0, 0]); body.castShadow = true;
    for (let f = 0; f < fl; f++) { kit.box(g, [w + 0.12, 0.18, d + 0.12], 0xf8f4ea, [0, f * FH + FH - 0.1, 0]);
      const nw = Math.max(1, Math.floor(w / 2.4)); for (let k = 0; k < nw; k++) { const wx = -w / 2 + (k + 0.5) * w / nw; for (const sz of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.5), winM); m.position.set(wx, f * FH + 1.6, sz * (d / 2 + 0.02)); if (sz < 0) m.rotation.y = Math.PI; g.add(m); } }
      const nd = Math.max(1, Math.floor(d / 2.6)); for (let k = 0; k < nd; k++) { const wz = -d / 2 + (k + 0.5) * d / nd; for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.5), winM); m.position.set(sx * (w / 2 + 0.02), f * FH + 1.6, wz); m.rotation.y = sx * Math.PI / 2; g.add(m); } } }
    if (kind === 'hip') { const r = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), roofM); r.rotation.y = Math.PI / 4; r.scale.set((w + 0.8) / Math.SQRT2, opt.rh ?? 3, (d + 0.8) / Math.SQRT2); r.position.y = h + (opt.rh ?? 3) / 2; r.castShadow = true; g.add(r); }
    else if (kind === 'gable') { const r = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), roofM); r.rotation.z = Math.PI / 2; r.rotation.y = 0; r.scale.set(2.4, w + 0.6, (d + 0.8) / 1.73); r.position.y = h + 1.2; r.castShadow = true; g.add(r); }
    else if (kind === 'spire') { const r = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), roofM); r.rotation.y = Math.PI / 4; r.scale.set((w + 0.6) / Math.SQRT2, opt.rh ?? 6, (d + 0.6) / Math.SQRT2); r.position.y = h + (opt.rh ?? 6) / 2; r.castShadow = true; g.add(r); const f = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.4, 6), kit.mat(0x333333)); f.position.y = h + (opt.rh ?? 6) + 0.6; g.add(f); }
    else if (kind === 'dome') { const r = new THREE.Mesh(new THREE.SphereGeometry(w * 0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7a8a6a)); r.position.y = h; g.add(r); }
    else { kit.box(g, [w + 0.3, 0.6, d + 0.3], 0xf8f4ea, [0, h, 0]); for (let k = 0; k < 8; k++) kit.box(g, [0.15, 0.8, 0.15], 0xf8f4ea, [-w / 2 + k * w / 7, h + 0.6, d / 2]); }
    const m = { g, x, z, w, d, fl, h, t }; mods.push(m); return m; };
  // the original farmhouse
  const farm = mkMod(0, 0, 11, 8, 2, 'hip', -1, { col: 0xf6e2b0, rh: 3.4 });
  const porch = new THREE.Group(); farm.g.add(porch); kit.box(porch, [11, 0.4, 2.6], 0xf8f4ea, [0, 0, 5.3]); kit.box(porch, [11.4, 0.25, 3], 0xa8482e, [0, 3.0, 5.4]); for (let k = 0; k < 6; k++) kit.box(porch, [0.2, 3, 0.2], 0xf8f4ea, [-5.2 + k * 2.08, 0, 6.6]); kit.box(farm.g, [1.3, 2.4, 0.1], 0x6a3a22, [0, 0, 4.05]);
  // growth (S4) and sideways wings (S10)
  const G1 = [[9.5, -1, 8, 7, 2, 'gable'], [-9.5, 1, 8, 8, 3, 'hip'], [2, -9, 9, 8, 3, 'hip'], [-8, -10, 7, 7, 2, 'gable'], [13, -10, 6, 7, 3, 'hip'], [17, 2, 7, 6, 2, 'hip'], [-17, -4, 6, 9, 2, 'gable'], [-3, -18, 8, 6, 2, 'hip'],
    [8, -18, 7, 6, 3, 'gable'], [-13, -16, 6, 6, 3, 'hip'], [20, -8, 5, 6, 2, 'flat'], [-21, 6, 6, 6, 2, 'hip'], [11, 8, 6, 5, 1, 'flat'], [-11, 9, 7, 5, 1, 'gable'], [-6, 3, 3.6, 3.6, 4, 'spire'], [11, -5, 3.4, 3.4, 4, 'spire'], [-15, -10, 3.2, 3.2, 5, 'spire'], [16, -15, 3.6, 3.6, 3, 'dome'], [-22, -12, 3.2, 3.2, 3, 'spire']];
  G1.forEach(([x, z, w, d, fl, k], i) => mkMod(x, z, w, d, fl, k, i, { rh: k === 'spire' ? 5 : 2.6 }));
  const G2 = [[-28, -2, 7, 8, 2, 'hip'], [-30, -12, 6, 7, 2, 'gable'], [26, -2, 7, 8, 2, 'gable'], [28, -14, 7, 7, 2, 'hip'], [-26, 10, 6, 6, 1, 'flat'], [24, 8, 6, 6, 1, 'hip'], [-20, -22, 7, 6, 2, 'hip'], [20, -22, 7, 6, 2, 'gable'], [32, -6, 3.2, 3.2, 3, 'spire'], [-33, 4, 3.2, 3.2, 3, 'spire']];
  const g2start = mods.length; G2.forEach(([x, z, w, d, fl, k], i) => mkMod(x, z, w, d, fl, k, 100 + i, { rh: k === 'spire' ? 5 : 2.6 }));
  // the 7-storey tower
  const TW = V3(3, 0, -3), TFL = 7, TH = 3.0;
  const towerLow = new THREE.Group(); towerLow.position.copy(TW); scene.add(towerLow); towerLow.visible = false;
  const towerTop = new THREE.Group(); towerTop.position.set(TW.x, 4 * TH, TW.z); scene.add(towerTop); towerTop.visible = false;
  const tfloor = (g, f, y) => { kit.box(g, [5, TH, 5], 0xf0d49a, [0, y, 0]); kit.box(g, [5.2, 0.2, 5.2], 0xf8f4ea, [0, y + TH - 0.1, 0]); for (const [rx, rz, ry] of [[0, 2.52, 0], [0, -2.52, Math.PI], [2.52, 0, Math.PI / 2], [-2.52, 0, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.5), winM); m.position.set(rx, y + 1.5, rz); m.rotation.y = ry; g.add(m); } };
  for (let f = 0; f < 4; f++) tfloor(towerLow, f, f * TH);
  for (let f = 0; f < 3; f++) tfloor(towerTop, f, f * TH);
  { const r = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), roofM); r.rotation.y = Math.PI / 4; r.scale.set(4.0, 6, 4.0); r.position.y = 3 * TH + 3; towerTop.add(r); const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.6, 6), kit.mat(0x333333)); f.position.y = 3 * TH + 6.7; towerTop.add(f); }
  const chunks = []; for (let n = 0; n < 24; n++) { const m = kit.box(scene, [1.4, 1.0, 1.2], n % 3 ? 0xf0d49a : 0xa8482e, [0, 0, 0], { center: true }); m.visible = false; m.userData = { a: rnd() * 6.283, v: 2 + rnd() * 4, s: rnd() }; chunks.push(m); }
  const boards = new THREE.Group(); boards.position.set(TW.x, 4 * TH, TW.z); scene.add(boards); boards.visible = false; for (let k = 0; k < 6; k++) { const b = kit.box(boards, [5.6, 0.2, 0.8], 0x8a5a3a, [0, 0.02 + (k % 2) * 0.2, -2.2 + k * 0.88]); b.rotation.y = (k % 2 ? 0.08 : -0.06); }
  const dust = []; for (let n = 0; n < 20; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8c8a8, transparent: true, opacity: 0.6 })); m.visible = false; m.userData = { a: rnd() * 6.283, s: rnd() }; scene.add(m); dust.push(m); }
  // door to nowhere (on the farmhouse's east wall, second floor)
  const DN = V3(5.52, FH + 0.15, 2.0);
  const dframe = kit.box(scene, [0.12, 2.5, 1.5], 0xf8f4ea, [DN.x, DN.y, DN.z]); dframe.visible = false;
  const dhole = kit.box(scene, [0.1, 2.3, 1.2], 0x1a1a1a, [DN.x + 0.03, DN.y + 0.05, DN.z]); dhole.visible = false;
  const dhinge = new THREE.Group(); dhinge.position.set(DN.x + 0.08, DN.y + 0.05, DN.z - 0.6); scene.add(dhinge); dhinge.visible = false; kit.box(dhinge, [0.1, 2.3, 1.2], 0x6a3a22, [0, 0, 0.6]);
  const dropArrow = L('⬇', [DN.x + 1.6, 1.7, DN.z], 1.6, { color: '#ff7a59' });
  // interiors far away: stairs into the ceiling (S5) and the switchback stair (S8)
  const IC = V3(500, 0, 0), IC2 = V3(500, 0, 60);
  const mkRoom = (c, w, h, d, wall) => { const r = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wall, side: THREE.BackSide })); r.position.set(c.x, h / 2, c.z); scene.add(r); const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), kit.mat(0x8a5a3a)); fl.rotation.x = -Math.PI / 2; fl.position.set(c.x, 0.01, c.z); scene.add(fl);
    for (let k = 0; k < 8; k++) { const s = kit.box(scene, [w, 0.02, 0.06], 0x6a4a2e, [c.x, 0.02, c.z - d / 2 + k * d / 8]); } return r; };
  mkRoom(IC, 14, 7.6, 12, 0x6a8a7a); mkRoom(IC2, 16, 6, 14, 0x8a6a8a);
  const ceilStair = new THREE.Group(); ceilStair.position.copy(IC); scene.add(ceilStair);
  const NS = 18; for (let k = 0; k < NS; k++) { const m = kit.box(ceilStair, [2.2, 0.42 * (k + 1), 0.4], 0xc8a070, [-4 + 0, 0, -4 + k * 0.42]); m.castShadow = true; }
  for (let k = 0; k < 4; k++) kit.box(scene, [1.2, 2.2, 0.1], 0xf0e0c0, [IC.x + 2 + k * 1.4, 2.4, IC.z - 5.9]);
  const zig = new THREE.Group(); zig.position.copy(IC2); scene.add(zig);
  const ZST = []; // step centres for Gus
  { const flights = 7, per = [7, 6, 6, 7, 6, 6, 6]; let n = 0; const rise = 2.7 / 44;
    for (let f = 0; f < flights; f++) { const dirn = f % 2 ? -1 : 1; for (let k = 0; k < per[f]; k++) { const x = dirn * (-3.6 + k * 1.2), z = -4.5 + f * 1.5; const y = rise * (n + 1); const m = kit.box(zig, [1.1, 0.3, 1.2], f % 2 ? 0xa8482e : 0xd8b080, [x, y - 0.3, z]); kit.box(zig, [0.2, y - 0.3, 0.2], 0x6a4a2e, [x, 0, z]); ZST.push(V3(IC2.x + x, y, IC2.z + z)); n++; } const y0 = rise * (n - per[f] + 1), y1 = rise * n; kit.rod(zig, [dirn * -3.6, y0 + 0.9, -4.5 + f * 1.5 - 0.62], [dirn * (-3.6 + (per[f] - 1) * 1.2), y1 + 0.9, -4.5 + f * 1.5 - 0.62], 0.06, 0xffffff); } }
  const ghosts = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); const gm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.3 }); const h = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), gm); h.position.y = 1.2; g.add(h); const b = new THREE.Mesh(new THREE.ConeGeometry(1, 2.2, 14, 1, true), gm); b.rotation.x = Math.PI; b.position.y = 0.1; g.add(b); for (const x of [-0.35, 0.35]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), kit.mat(0x222222)); e.position.set(x, 1.35, 0.9); g.add(e); } g.visible = false; g.userData.n = n; scene.add(g); ghosts.push(g); }
  const quest = []; for (let n = 0; n < 8; n++) quest.push(L('?', [0, 0, 0], 2.4, { color: ['#ffd23a', '#7fd0ff', '#ff9ad0'][n % 3] }));
  const hammers = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); kit.rod(g, [0, 0, 0], [0, 1.6, 0], 0.08, 0x8a5a3a); kit.box(g, [0.9, 0.35, 0.35], 0x555555, [0, 1.6, 0], { center: true }); g.visible = false; g.userData.n = n; scene.add(g); hammers.push(g); }
  const pages = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); m.visible = false; m.userData = { a: rnd() * 6.283, s: rnd() }; scene.add(m); pages.push(m); }
  const newDoors = []; for (let n = 0; n < 30; n++) { const md = mods[1 + (n * 7) % (mods.length - 1)]; const m = kit.box(scene, [1.0, 2.0, 0.12], 0x6a3a22, [md.x + (rnd() - 0.5) * (md.w - 1.5), Math.floor(rnd() * md.fl) * FH, md.z + md.d / 2 + 0.08]); m.visible = false; newDoors.push(m); }
  const sparks = []; for (let n = 0; n < 16; n++) sparks.push(L('✦', [0, 0, 0], 1.0, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1886: L('1886', [POST.x - 2.5, POST.y + 4.6, POST.z], 2.0), cal: L('CALIFORNIA', [POST.x - 2.5, POST.y + 3.0, POST.z], 0.9, { color: '#ffd23a' }),
    eight: L('8 ROOMS', [0, 13, 2], 2.2, { color: '#ffffff' }), nonstop: L('NONSTOP', [0, 15, 2], 2.4, { color: '#ff7a59' }),
    vine: L('NO MASTER PLAN', [0, 22, -4], 2.4, { color: '#ffd23a' }),
    ceil: L('STAIRS TO THE CEILING', [IC.x - 1, 6.0, IC.z - 1], 0.8, { color: '#ffd23a' }), nowhere: L('DOOR TO NOWHERE', [DN.x + 1.5, DN.y + 4.4, DN.z], 1.0, { color: '#ffd23a' }),
    steps: L('44 STEPS', [IC2.x, 4.6, IC2.z - 2], 1.2, { color: '#ffd23a' }), feet: L('ONLY 9 FT UP', [IC2.x, 3.5, IC2.z - 2], 0.9, { color: '#ffffff' }),
    y1906: L('1906', [0, 25, -4], 3.0), quake: L('EARTHQUAKE!', [0, 21.5, -4], 2.4, { color: '#ff5a4a' }),
    side: L('BUILD SIDEWAYS', [0, 20, -4], 2.4, { color: '#7fff9a' }),
    y1922: L('1922', [0, 18, 2], 3.0), rooms: L('~160 ROOMS', [0, 14, 8], 2.6, { color: '#ffd23a' }),
    doors: L('~2,000 DOORS', [0, 24, -4], 2.4, { color: '#ffd23a' }), stairs: L('~40 STAIRCASES', [0, 21, -4], 2.0, { color: '#7fd0ff' }),
    why: L('WHY?', [0, 26, -4], 3.0, { color: '#ffffff' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const bonkB = B('Bonk!', [0, 0, 0], 0.9), whoaB = B('Whoa!', [0, 0, 0], 1.0), puffB = B('Huff…', [0, 0, 0], 0.8), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('WINCHESTER HOUSE', [0, 0, 0], 2.7), sub = L('San Jose, California · 1886', [0, 0, 0], 1.5);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tQuake = T0(9) + 0.5, tFall = tQuake + 0.9;
  const TOPT = V3(TW.x, 4 * TH + 0.4, TW.z);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    trees.forEach((g, n) => { g.rotation.z = Math.sin(t * 1.2 + n) * 0.015; });
    show(lbl.y1886, t, 0.5, T0(1)); show(lbl.cal, t, 1.3, T0(1));
    const shake = t >= tQuake && t < tQuake + 2.4 ? (1 - prog(t, tQuake, 2.4)) : 0;
    // farmhouse + modules
    farm.g.visible = t >= T0(1) + 0.3; if (farm.g.visible) pop(farm.g, t, T0(1) + 0.3, 0.6);
    mods.forEach((m, i) => { if (m === farm) return; const a = m.t >= 100 ? T0(10) + 1.0 + (m.t - 100) * 0.25 : T0(4) + 0.2 + m.t * 0.17; m.g.visible = t >= a; if (m.g.visible) { const k = prog(t, a, 0.5, ease.back); m.g.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); } });
    mods.forEach((m, i) => { if (!m.g.visible) return; m.g.position.x = m.x + Math.sin(t * 47 + i) * 0.18 * shake; m.g.position.z = m.z + Math.cos(t * 41 + i) * 0.12 * shake; });
    show(lbl.eight, t, T0(1) + 1.2, T0(2));
    // tower
    towerLow.visible = t >= T0(4) + 1.4; if (towerLow.visible) { towerLow.scale.set(1, Math.max(0.01, prog(t, T0(4) + 1.4, 0.8, ease.out)), 1); towerLow.position.x = TW.x + Math.sin(t * 43) * 0.2 * shake; }
    towerTop.visible = t >= T0(4) + 2.0 && t < tFall + 1.6; if (towerTop.visible) { if (t < tFall) { const k = prog(t, T0(4) + 2.0, 0.8, ease.out); towerTop.scale.set(1, Math.max(0.01, k), 1); towerTop.position.set(TW.x + Math.sin(t * 43) * 0.3 * shake, 4 * TH, TW.z); towerTop.rotation.set(0, 0, Math.sin(t * 30) * 0.03 * shake); }
      else { const u = t - tFall; towerTop.rotation.set(0, 0, -Math.min(1.5, u * u * 1.6)); towerTop.position.set(TW.x + u * 3.2, 4 * TH - Math.max(0, 4.9 * u * u - 1) , TW.z + u * 0.5); if (towerTop.position.y < 0) towerTop.visible = false; } }
    chunks.forEach((m, n) => { const a = tFall + 0.9 + (n % 6) * 0.06; m.visible = t >= a && t < a + 1.8 && t < T0(11); if (m.visible) { const u = t - a; m.position.set(TW.x + 7 + Math.cos(m.userData.a) * (1 + u * 4), Math.max(0.5, 2 + m.userData.v * u - 9.8 * u * u), TW.z + Math.sin(m.userData.a) * (1 + u * 4)); m.rotation.set(u * 5, u * 3, 0); } });
    dust.forEach((m, n) => { const a = tFall + 1.0; m.visible = t >= a && t < a + 2.2; if (m.visible) { const u = (t - a) / 2.2; m.position.set(TW.x + 8 + Math.cos(m.userData.a) * (2 + u * 8), 1 + u * 3 + m.userData.s * 2, TW.z + Math.sin(m.userData.a) * (2 + u * 8)); m.scale.setScalar(1 + u * 3); m.material.opacity = 0.6 * (1 - u); } });
    boards.visible = t >= T0(10) + 0.3; if (boards.visible) pop(boards, t, T0(10) + 0.3);
    show(lbl.y1906, t, T0(9) + 0.2, T0(10)); show(lbl.quake, t, tQuake, T0(10)); show(lbl.side, t, T0(10) + 1.4, T0(11));
    show(lbl.nonstop, t, T0(3) + 0.5, T0(4)); show(lbl.vine, t, T0(4) + 1.0, T0(5));
    // hammers + pages S3
    hammers.forEach(g => { const n = g.userData.n; g.visible = t >= T0(3) + 0.2 && t < T0(4) + 1.0; if (g.visible) { const a = n * 0.785; g.position.set(Math.cos(a) * 7.5, 1 + (n % 3) * 2.4, Math.sin(a) * 6); g.rotation.set(0, -a, -0.6 + Math.abs(Math.sin(t * 9 + n)) * 1.2); } });
    pages.forEach(m => { m.visible = t >= T0(3) + 0.6 && t < T0(4) + 0.8; if (m.visible) { const u = ((t - T0(3)) * 0.5 + m.userData.s) % 1; m.position.set(Math.cos(m.userData.a) * (4 + u * 10), 6 + u * 9, Math.sin(m.userData.a) * (4 + u * 8)); m.rotation.set(u * 9, u * 6, 0); } });
    // door to nowhere S6
    dframe.visible = dhole.visible = dhinge.visible = t >= T0(6) - 0.2; if (dhinge.visible) dhinge.rotation.y = -prog(t, T0(6) + 0.5, 0.6, ease.back) * 1.6 * (t < T0(8) ? 1 : 0);
    show(lbl.nowhere, t, T0(6) + 0.8, T0(7)); dropArrow.visible = t >= T0(6) + 1.2 && t < T0(7); if (dropArrow.visible) dropArrow.position.y = 1.7 + Math.sin(t * 6) * 0.3;
    show(lbl.ceil, t, T0(5) + 0.6, T0(6)); show(lbl.steps, t, T0(8) + 0.6, T0(9)); show(lbl.feet, t, T0(8) + 1.8, T0(9));
    // S11 counter
    show(lbl.y1922, t, T0(11) + 0.2, T0(12)); show(lbl.rooms, t, T0(11) + 1.0, T0(12));
    newDoors.forEach((m, n) => { show(m, t, T0(12) + 0.1 + n * 0.05, T0(13)); }); show(lbl.doors, t, T0(12) + 0.3, T0(13)); show(lbl.stairs, t, T0(12) + 1.3, T0(13));
    // S13 ghosts + question marks
    ghosts.forEach(g => { const n = g.userData.n; g.visible = t >= T0(13) + 0.4 + n * 0.2 && t < T0(14); if (g.visible) { const a = n * 1.05 + t * 0.5; g.position.set(Math.cos(a) * (14 + (n % 2) * 4), 10 + (n % 3) * 3 + Math.sin(t * 2 + n) * 0.8, -4 + Math.sin(a) * 12); g.rotation.y = -a; pop(g, t, T0(13) + 0.4 + n * 0.2); } });
    quest.forEach((q, n) => { q.visible = t >= T0(13) + 0.2 + n * 0.12 && t < T0(14); if (q.visible) { const a = n * 0.785 - t * 0.4; q.position.set(Math.cos(a) * 18, 14 + (n % 3) * 3 + Math.sin(t * 3 + n), -4 + Math.sin(a) * 14); } });
    show(lbl.why, t, T0(13) + 0.6, T0(14));
    winM.emissiveIntensity = prog(t, T0(14) + 0.3, 1.4) * 1.3;
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.5 && t < T0(15); if (s.visible) { const a = n * 0.39 + t * 0.5, r = 20 + (n % 3) * 4; s.position.set(Math.cos(a) * r, 4 + (n % 5) * 3 + Math.sin(t * 3 + n) * 0.5, -4 + Math.sin(a) * r * 0.7); } });
    // Gus
    gus.visible = false; bonkB.visible = false; whoaB.visible = false; puffB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(POST); gus.rotation.set(0, -0.6 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(5) && t < T0(6)) { gus.visible = true; const k = prog(t, T0(5) + 0.3, D(5) - 1.2, ease.inOut); const st = Math.min(NS - 1, Math.floor(k * NS)); const f = k * NS - st; const top = 0.42 * (st + 1); gus.position.set(IC.x - 4, top + Math.sin(f * Math.PI) * 0.4, IC.z - 4 + st * 0.42 + f * 0.42); gus.rotation.set(0, 0, 0); gus.userData.flap(t, false); bonkB.position.set(IC.x - 4, 6.2, IC.z + 2.6); show(bonkB, t, T0(5) + D(5) - 1.0, T0(6)); if (t > T0(5) + D(5) - 1.0) gus.rotation.z = Math.sin(t * 20) * 0.1; }
    else if (t >= T0(6) && t < T0(7)) { gus.visible = t >= T0(6) + 0.9; gus.position.set(DN.x + 0.35, DN.y, DN.z); gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, false); whoaB.position.set(DN.x + 1.0, DN.y + 2.6, DN.z + 0.3); show(whoaB, t, T0(6) + 1.4, T0(7)); }
    else if (t >= T0(8) && t < T0(9)) { gus.visible = true; const k = prog(t, T0(8) + 0.2, D(8) - 0.5, ease.inOut); const i = Math.min(ZST.length - 1, Math.floor(k * ZST.length)); const f = k * ZST.length - i; const p = ZST[i].clone().lerp(ZST[Math.min(ZST.length - 1, i + 1)], f); gus.position.copy(p).add(V3(0, Math.sin(f * Math.PI) * 0.35, 0)); const q = ZST[Math.min(ZST.length - 1, i + 1)]; gus.rotation.set(0, Math.atan2(q.x - ZST[i].x, q.z - ZST[i].z), 0); gus.userData.flap(t, false); puffB.position.copy(gus.position).add(V3(0, 1.4, 0)); show(puffB, t, T0(8) + D(8) - 1.2, T0(9)); }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(TOPT).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [POST.x, POST.y + 0.4, POST.z], radius: 3.2, radius2: 14, height: 0.6, height2: 2.5, a0: -1.2, a1: 1.4, lookY: -0.5 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 3, 0], radius: 28, radius2: 19, height: 5, height2: 7, a0: 1.5, a1: -1.0, lookY: 1 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 4, 0], radius: 24, radius2: 14, height: 2, height2: 1, a0: -0.6, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 4, 0], radius: 26, radius2: 20, height: 6, height2: 9, a0: 0.9, a1: -0.9, lookY: 3 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 4, -6], radius: 52, radius2: 40, height: 18, height2: 24, a0: -1.0, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [IC.x - 3, 3.2, IC.z - 0.5], radius: 10, radius2: 8.5, height: 0.4, height2: 1.0, a0: 2.0, a1: 1.3, lookY: 0.6 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [DN.x + 1, DN.y + 0.5, DN.z], radius: 12, radius2: 7.5, height: 1, height2: 0.4, a0: 0.4, a1: 1.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [IC2.x, 1.2, IC2.z], radius: 16, radius2: 13, height: 10, height2: 8, a0: -0.6, a1: 0.4, lookY: -1 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [IC2.x, 1.2, IC2.z], radius: 14, radius2: 11, height: 8, height2: 7, a0: 0.5, a1: -0.8, lookY: -0.8 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [4, 8, -4], radius: 44, radius2: 34, height: 4, height2: 7, a0: 0.4, a1: 1.3, lookY: 3 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 4, -6], radius: 56, radius2: 44, height: 16, height2: 22, a0: 1.2, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, -6], radius: 30, radius2: 24, height: 52, height2: 44, a0: -0.8, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 4, 0], radius: 46, radius2: 36, height: 8, height2: 12, a0: -0.7, a1: 0.7, lookY: 6 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 8, -4], radius: 48, radius2: 38, height: 6, height2: 10, a0: 0.9, a1: -0.6, lookY: 5 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 4, -4], radius: 54, radius2: 42, height: 10, height2: 16, a0: -1.2, a1: 1.0, lookY: 3 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 4, -4], radius: 62, radius2: 56, height: 10, height2: 12, a0: -0.35, a1: 0.35, lookY: 8 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [TOPT.x, TOPT.y, TOPT.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: 0.2, a1: 2.0, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    const sh = t >= tQuake && t < tQuake + 2.4 ? (1 - prog(t, tQuake, 2.4)) : 0; if (sh > 0) { camera.position.x += Math.sin(t * 61) * 0.6 * sh; camera.position.y += Math.sin(t * 53) * 0.4 * sh; camera.rotateZ(Math.sin(t * 37) * 0.03 * sh); }
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  dir.punch([T0(2), T0(4) + 1.0, T0(5) + D(5) - 1.0, T0(6) + 0.5, T0(7) + 0.2, tFall, T0(10) + 1.4, T0(13) + 0.6].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 1.2, T0(3) + 0.5, T0(4) + 1.0, T0(5) + 0.6, T0(6) + 0.8, T0(8) + 0.6, T0(8) + 1.8, T0(9) + 0.2, T0(10) + 0.3, T0(10) + 1.4, T0(11) + 0.2, T0(11) + 1.0, T0(12) + 0.3, T0(12) + 1.3, T0(13) + 0.6, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(3) + 0.3 + k * 0.4, type: 'thud' });
  sfx.push({ t: tQuake, type: 'thud' }, { t: tFall + 0.9, type: 'thud' }, { t: T0(5) + D(5) - 1.0, type: 'thud' }, { t: T0(14) + 0.3, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

// Potala Palace, Lhasa — scene + shot list. One block per script sentence (T0(i) = start of sentence i). 1 unit = 4 m.
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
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
  camera.near = 0.08; camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 700 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1645; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // sloped-wall block (top shrinks inward)
  const slab = (parent, w, h, d, taper, color, x, y, z, opts = {}) => { const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * (1 - taper * h / w)); p.setZ(i, p.getZ(i) * (1 - taper * h / d)); } g.computeVertexNormals(); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, opts.material || kit.mat(color, opts)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // ---------------- valley ----------------
  const world = new THREE.Group(); scene.add(world);
  kit.plane(world, [4000, 4000], 0xb8a878, [0, -0.02, 0]);
  const mtns = []; for (let n = 0; n < 22; n++) { const a = n / 22 * Math.PI * 2, r = 420 + rnd() * 200; const h = 140 + rnd() * 120; const m = new THREE.Mesh(new THREE.ConeGeometry(120 + rnd() * 60, h, 7), kit.mat(n % 2 ? 0x8a7a62 : 0x7a6a56)); m.position.set(Math.sin(a) * r, h / 2 - 10, Math.cos(a) * r); world.add(m); if (h > 200) { const c = new THREE.Mesh(new THREE.ConeGeometry((120) * 0.3, h * 0.3, 7), kit.mat(0xffffff)); c.position.set(m.position.x, h * 0.85 - 10, m.position.z); world.add(c); } mtns.push(m); }
  // the hill (Marpo Ri)
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8a6a4a)); hill.scale.set(80, 22, 42); world.add(hill); hill.receiveShadow = true;
  const rocks = []; for (let n = 0; n < 40; n++) { const a = rnd() * Math.PI * 2, r = 0.55 + rnd() * 0.4; const x = Math.cos(a) * 80 * r, z = Math.sin(a) * 42 * r; const y = 22 * Math.sqrt(Math.max(0, 1 - r * r)); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + rnd() * 3), kit.mat(0x6a5a4a)); m.position.set(x, y - 1, z); world.add(m); }
  const HT = 18;  // building platform height on the hill
  // city below (south, +z)
  const houses = []; for (let n = 0; n < 260; n++) { const x = -260 + rnd() * 520, z = 55 + rnd() * 240; if (Math.abs(x) < 30 && z < 120 && z > 90) continue; const h = 3 + rnd() * 4; const m = kit.box(world, [8 + rnd() * 6, h, 8 + rnd() * 6], n % 9 === 0 ? 0xc8a870 : 0xf0ece0, [x, 0, z]); kit.box(world, [m.geometry.parameters.width + 0.4, 0.6, m.geometry.parameters.depth + 0.4], 0x6a3a2a, [x, h, z]); houses.push(m); }
  for (let n = 0; n < 120; n++) { const x = -260 + rnd() * 520, z = -60 - rnd() * 200; const h = 3 + rnd() * 3; kit.box(world, [8 + rnd() * 6, h, 8 + rnd() * 6], 0xf0ece0, [x, 0, z]); }
  kit.box(world, [600, 0.1, 8], 0x6a6a66, [0, 0.02, 62]);
  const lake = kit.water(world, [70, 30], [0, 0.05, -70]);
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 14; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(16 + k * 4, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 16 - 16, Math.sin(k) * 4, 0); m.scale.y = 0.45; c.add(m); } c.position.set(-500 + n * 70, 170 + (n % 3) * 20, -400 + (n % 4) * 200); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 12; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [1.4, 0.08, 0.4], 0x222222, [xs * 0.7, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 50 + (n % 4) * 14, h: 70 + (n % 5) * 6, s: 0.15 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  // prayer flags
  const flagG = []; const FC = [0x2a6ad8, 0xffffff, 0xd83a2a, 0x3aa84a, 0xf2c33a];
  const POLE = V3(46, 0, 70); kit.rod(world, [POLE.x, 0, POLE.z], [POLE.x, 9, POLE.z], 0.2, 0x6a4a2a);
  for (let s = 0; s < 3; s++) { const end = [V3(28, 0.5, 60), V3(64, 0.5, 62), V3(48, 0.5, 90)][s]; for (let k = 1; k < 14; k++) { const u = k / 14; const p = V3(lerp(POLE.x, end.x, u), lerp(9, end.y, u) - Math.sin(u * Math.PI) * 1.2, lerp(POLE.z, end.z, u)); const f = kit.box(world, [0.9, 0.9, 0.05], FC[k % 5], [p.x, p.y - 0.9, p.z]); f.userData.n = k + s * 14; flagG.push(f); } }
  const GP = V3(POLE.x, 9.4, POLE.z);

  // ---------------- buildings ----------------
  const fort = new THREE.Group(); world.add(fort); fort.visible = false;
  kit.box(fort, [40, 14, 18], 0xa8a090, [0, HT, 0]);
  const fcracks = []; for (let n = 0; n < 8; n++) { const c = kit.box(fort, [0.4, 6 + rnd() * 5, 0.15], 0x2a2a2a, [-18 + n * 5, HT + 2 + rnd() * 3, 9.05]); c.rotation.z = (rnd() - 0.5) * 0.8; c.visible = false; fcracks.push(c); }
  const WHITE = 0xf4f0e6, RED = 0x8e2a22, BAND = 0x5a2418, GOLD = 0xe8b830;
  const whiteM = kit.mat(WHITE), redM = kit.mat(RED);
  // base (sloped foundation walls)
  const baseG = new THREE.Group(); world.add(baseG);
  const baseBlocks = [slab(baseG, 120, 12, 34, 0.25, WHITE, 0, HT - 8, 6, { material: whiteM }), slab(baseG, 90, 10, 26, 0.25, WHITE, 0, HT + 3, 4, { material: whiteM })];
  // white palace wings (tiers)
  const wings = []; for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const w = slab(world, 30 - k * 5, 9, 22 - k * 3, 0.18, WHITE, sx * (30 + k * 2), HT + 12 + k * 8, 2 - k, { material: whiteM }); w.userData = { sx, k }; wings.push(w); }
  // red palace (center)
  const red = new THREE.Group(); world.add(red);
  slab(red, 30, 26, 24, 0.12, RED, 0, HT + 12, 1, { material: redM });
  const band = slab(red, 27, 3.2, 21.5, 0.0, BAND, 0, HT + 38, 1);
  const roofs = []; for (const [x, z, s] of [[-8, -2, 1], [0, -4, 1.3], [8, -2, 1], [0, 4, 0.9]]) { const g = new THREE.Group(); g.position.set(x, HT + 41.2, z); red.add(g); kit.box(g, [5 * s, 2, 5 * s], 0x7a2a1a, [0, 0, 0]); const r = new THREE.Mesh(new THREE.ConeGeometry(4.6 * s, 2.6 * s, 4), kit.mat(GOLD, { metalness: 0.6, roughness: 0.3 })); r.rotation.y = Math.PI / 4; r.position.y = 2 + 1.3 * s; g.add(r); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 2 * s, 8), kit.mat(GOLD, { metalness: 0.6, roughness: 0.3 })); sp.position.y = 2 + 2.6 * s + s; g.add(sp); roofs.push(g); }
  // windows (rows across wings and red palace)
  const winMat = kit.mat(0x2a1a14); const winGlow = new THREE.MeshBasicMaterial({ color: 0xffd070 });
  const wins = [];
  const addWins = (x0, x1, y, z, n) => { for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.2), winMat); m.position.set(lerp(x0, x1, (k + 0.5) / n), y, z); m.userData.home = winMat; world.add(m); wins.push(m); } };
  for (let r = 0; r < 5; r++) addWins(-11, 11, HT + 14 + r * 4.6, 13 - r * 0.5, 7);
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) for (let r = 0; r < 2; r++) addWins(sx * (30 + k * 2) - (12 - k * 2), sx * (30 + k * 2) + (12 - k * 2), HT + 14 + k * 8 + r * 3.6, 13 - k * 1.5 - r * 0.7, 6 - k);
  // zigzag stairs
  const stairs = []; for (let k = 0; k < 6; k++) { const dirx = k % 2 ? 1 : -1; const m = kit.box(world, [24, 0.8, 2.4], 0xe8e2d4, [dirx * 22 - dirx * 0, HT - 6 + k * 2.2, 24 - k * 0.9]); m.rotation.z = dirx * 0.09; stairs.push(m); }
  const stairPath = u => { const k = Math.min(5, Math.floor(u * 6)), f = u * 6 - k; const dirx = k % 2 ? 1 : -1; return V3(dirx * 22 + lerp(-12, 12, dirx > 0 ? f : 1 - f), HT - 5.2 + k * 2.2 + f * 2.2, 24 - k * 0.9); };
  // scaffold (unfinished red palace)
  const scaf = new THREE.Group(); world.add(scaf); scaf.visible = false;
  for (let i = 0; i < 6; i++) for (const z of [-11, 13]) kit.rod(scaf, [-15 + i * 6, HT + 12, z], [-15 + i * 6, HT + 40, z], 0.25, 0xa07a40);
  for (let j = 0; j < 5; j++) for (const z of [-11, 13]) kit.rod(scaf, [-15, HT + 14 + j * 6, z], [15, HT + 14 + j * 6, z], 0.2, 0xa07a40);
  const lamp = new THREE.Group(); lamp.position.set(2, HT + 12.6, 14); world.add(lamp); lamp.visible = false;
  { kit.box(lamp, [1.2, 0.8, 1.2], GOLD, [0, 0, 0]); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0xffb030 })); fl.position.y = 1.4; lamp.add(fl); lamp.userData.fl = fl; }
  // copper pour
  const ladle = new THREE.Group(); ladle.position.set(-30, HT + 14, 26); world.add(ladle); ladle.visible = false;
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.6, 2.4, 14), kit.mat(0x4a4a4a)); ladle.add(c); }
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), new THREE.MeshBasicMaterial({ color: 0xff8a30 })); world.add(stream); stream.visible = false;
  const trench = kit.box(world, [110, 0.6, 3], 0x3a2a20, [0, HT - 8.6, 22], { unique: true }); trench.visible = false;
  const workers = []; for (let n = 0; n < 14; n++) { const p = kit.person(world, [0, 0, 0], 1.6); const stone = kit.box(p, [0.8, 0.5, 0.6], 0x9a8a70, [0, 1.85, 0]); p.userData = { n, ph: n / 14 }; p.visible = false; workers.push(p); }
  const sparks = []; for (let n = 0; n < 20; n++) { const s = L('✦', [0, 0, 0], 2.0, { color: '#ffe680' }); s.userData.n = n; sparks.push(s); }
  const floors = []; for (let k = 0; k < 13; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.55 })); m.position.set(0, HT + 12 + k * 2.2, 1); m.visible = false; world.add(m); floors.push(m); }
  const GROOF = V3(12.4, HT + 41.3, 7);

  // ---------------- labels / Gus ----------------
  const lbl = {
    y1645: L('1645', [GP.x, GP.y + 4.2, GP.z], 2.2), m3700: L('3,700 M UP', [GP.x, GP.y + 2.6, GP.z], 1.2, { color: '#ffd23a' }),
    fort: L('STONE FORT', [0, 0, 0], 3.0), quake: L('EARTHQUAKES!', [0, 0, 0], 3.0, { color: '#ff5a4a' }), lean: L('WALLS LEAN IN', [0, 0, 0], 2.8, { color: '#ffd23a' }), m5: L('5 M THICK', [0, 0, 0], 2.6, { color: '#ffffff' }),
    copper: L('COPPER!', [0, 0, 0], 3.2, { color: '#ff9a4a' }), y3: L('3 YEARS', [0, 0, 0], 3.2, { color: '#ffffff' }), white: L('WHITE PALACE', [0, 0, 0], 2.6, { color: '#ffffff' }),
    y1682: L('1682', [0, 0, 0], 3.2, { color: '#ff7a5a' }), shh: L('SHHH…', [0, 0, 0], 3.4, { color: '#ffd23a' }), y1694: L('1694', [0, 0, 0], 3.2), redL: L('RED PALACE', [0, 0, 0], 2.6, { color: '#ff7a5a' }),
    st13: L('13 STORIES', [0, 0, 0], 3.0, { color: '#ffd23a' }), rooms: L('1,000+ ROOMS', [0, 0, 0], 2.6, { color: '#ffffff' }), y1994: L('1994 · WORLD HERITAGE', [0, 0, 0], 2.2, { color: '#7fff9a' }),
  };
  const gus = kit.pigeon(scene, 0.9);
  const nextB = B('Next?', [0, 0, 0], 1.6), shB = B('Shh!', [0, 0, 0], 3.4);
  const title = L('POTALA PALACE', [0, 0, 0], 3.0), sub = L('Lhasa, Tibet · 1694', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tFort = T0(1) + 0.3, tQuake = T0(3) + 0.3, tLean = T0(4) + 0.3, tCu = T0(5) + 0.3, tWhite = T0(6) + 0.3, tRed = T0(10) + 0.3, tFloors = T0(11) + 0.3;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (5 + n % 3) + 560) % 1120) - 560; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n), Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 10 + n) * 0.6; }); });
    flagG.forEach(f => { f.rotation.x = Math.sin(t * 4 + f.userData.n * 0.7) * 0.5; });
    show(lbl.y1645, t, 0.5, T0(1)); show(lbl.m3700, t, 1.2, T0(1));
    // fort
    fort.visible = t >= tFort && t < tLean + 0.4; if (fort.visible) { const k = prog(t, tFort, 0.6, ease.back) * (t > tLean ? 1 - prog(t, tLean, 0.4) : 1); fort.scale.set(1, Math.max(0.01, k), 1); fort.rotation.z = t >= tQuake && t < tLean ? Math.sin(t * 25) * 0.01 : 0; }
    fcracks.forEach((c, i) => { c.visible = t >= tQuake + 0.5 + i * 0.1; });
    const shake = t >= tQuake && t < tLean ? 0.8 : 0; world.position.set(Math.sin(t * 43) * shake, 0, Math.cos(t * 37) * shake * 0.5);
    show(lbl.fort, t, tFort + 0.6, T0(2)); show(lbl.quake, t, tQuake + 0.2, T0(4));
    // base with sloped walls
    baseG.visible = t >= tLean; baseBlocks.forEach((b, i) => { b.scale.set(1, Math.max(0.01, prog(t, tLean + i * 0.3, 0.7, ease.out)), 1); });
    show(lbl.lean, t, tLean + 0.6, T0(5)); show(lbl.m5, t, tLean + 1.6, T0(5));
    // copper
    ladle.visible = t >= tCu && t < T0(6); if (ladle.visible) { pop(ladle, t, tCu); ladle.position.x = lerp(-40, 40, prog(t, tCu + 0.4, D(5) - 0.8)); ladle.rotation.z = -0.7; }
    stream.visible = ladle.visible && t > tCu + 0.4; if (stream.visible) { const top = ladle.position.y - 1, bot = HT - 8.3; stream.position.set(ladle.position.x + 1.2, (top + bot) / 2, ladle.position.z - 4); stream.scale.set(1, top - bot, 1); stream.position.z = 22; ladle.position.z = 22; }
    trench.visible = t >= tCu && t < tWhite + 0.5; if (trench.visible) { const k = clamp((ladle.position.x + 55) / 110, 0, 1); trench.material.color.setRGB(lerp(0.23, 1, t > tCu + 0.4 ? 1 : 0), lerp(0.16, 0.55, t > tCu + 0.4 ? 1 : 0), 0.15); trench.scale.x = Math.max(0.01, t > tCu + 0.4 ? k : 0.01); trench.position.x = -55 + 55 * trench.scale.x; }
    show(lbl.copper, t, tCu + 0.6, T0(6));
    // white wings
    wings.forEach((w, i) => { const a = tWhite + i * 0.18; w.visible = t >= a; if (w.visible) w.scale.set(1, Math.max(0.01, prog(t, a, 0.5, ease.back)), 1); });
    show(lbl.y3, t, tWhite + 0.2, T0(7)); show(lbl.white, t, tWhite + 1.2, T0(7));
    // red palace / scaffold
    scaf.visible = t >= T0(7) + 0.3 && t < tRed + 1.6;
    lamp.visible = t >= T0(7) + 0.6 && t < T0(9); if (lamp.visible) { const out = prog(t, T0(7) + D(7) * 0.65, 0.6); lamp.userData.fl.scale.setScalar(Math.max(0.01, (1 - out) * (1 + Math.sin(t * 20) * 0.15))); }
    show(lbl.y1682, t, T0(7) + D(7) * 0.6, T0(8));
    red.visible = t >= tRed; if (red.visible) red.scale.set(1, Math.max(0.01, prog(t, tRed, 1.2, ease.out)), 1);
    roofs.forEach((r, i) => { r.visible = t >= tRed + 1.0 + i * 0.15; if (r.visible) pop(r, t, tRed + 1.0 + i * 0.15); });
    workers.forEach(p => { const { n, ph } = p.userData; p.visible = t >= T0(9) && t < tRed + 1.2; if (!p.visible) return; const u = (ph + (t - T0(9)) * 0.12) % 1; p.position.copy(stairPath(u)); p.rotation.y = (Math.floor(u * 6) % 2 ? -Math.PI / 2 : Math.PI / 2); });
    show(lbl.shh, t, T0(9) + 0.4, T0(10)); shB.position.copy(GP).add(V3(0, 0, 0));
    show(lbl.y1694, t, tRed + 0.3, T0(11)); show(lbl.redL, t, tRed + 1.2, T0(11));
    sparks.forEach(s => { const n = s.userData.n; s.visible = t >= tRed + 1.2 && t < T0(11) + 0.5 || t >= T0(13) + 0.5 && t < T0(14); if (!s.visible) return; const a = n * 0.9 + t * 0.6; s.position.set(Math.cos(a) * 16, HT + 44 + Math.sin(t * 3 + n) * 2 + (n % 4) * 2, Math.sin(a) * 10); });
    // floors + windows
    floors.forEach((m, k) => { m.visible = t >= tFloors + k * 0.12 && t < T0(12); });
    wins.forEach((m, i) => { const lit = (t >= tFloors + 1.2 + (i % 23) * 0.05 && t < T0(12)) || (t >= T0(13) + 0.6 + (i % 17) * 0.06); m.material = lit ? winGlow : winMat; m.visible = i < 35 ? t >= tRed + 0.9 : t >= tWhite + 0.9; });
    show(lbl.st13, t, tFloors + 0.6, T0(12)); show(lbl.rooms, t, tFloors + 1.6, T0(12)); show(lbl.y1994, t, T0(12) + 0.3, T0(13));
    setGolden(prog(t, T0(13) - 0.2, 1.6));
    // Gus
    gus.visible = false; nextB.visible = false; shB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GP); gus.rotation.set(0, -2.6 + Math.sin(t * 1.5) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(9) && t < T0(10)) { gus.visible = true; gus.position.set(14, HT + 14.2, 14); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, false); shB.position.set(14.5, HT + 17.4, 14.5); show(shB, t, T0(9) + 0.2, T0(10)); }
    else if (t >= T0(15) - 0.4) { gus.visible = true; const k = prog(t, T0(15) - 0.4, 1.0, ease.out); gus.position.copy(GROOF).add(V3(lerp(8, 0, k), lerp(6, 0, k), lerp(8, 0, k))); gus.rotation.set(0, 0.8, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.6, 0.3)); show(nextB, t, T0(15) + 0.5, 1e9); }
  });

  // ---------------- camera ----------------
  const C = HT + 20;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GP.x, GP.y + 0.4, GP.z], radius: 4, radius2: 20, height: 1, height2: 8, a0: 0.4, a1: 2.2, lookY: 0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, HT + 6, 0], radius: 132.0, radius2: 64.0, height: 20, height2: 14, a0: 1.45, a1: -0.75, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, HT + 7, 0], radius: 55.0, radius2: 32.0, height: 2, height2: 4, a0: -0.6, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, HT + 6, 0], radius: 77.0, radius2: 41.6, height: 8, height2: 4, a0: 1.2, a1: -1.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [-20, HT + 2, 10], radius: 77.0, radius2: 40.0, height: 4, height2: 10, a0: -1.9, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, HT - 4, 22], radius: 55.0, radius2: 27.2, height: 14, height2: 8, a0: 1.55, a1: -1.05, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, C, 0], radius: 165.0, radius2: 88.0, height: 10, height2: 30, a0: -1.5, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, C + 4, 4], radius: 70.4, radius2: 38.4, height: 6, height2: 2, a0: 0.95, a1: -0.85, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, C, 0], radius: 330.0, radius2: 192.0, height: 120, height2: 80, a0: 2.9, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [8, HT + 6, 20], radius: 44.0, radius2: 24.0, height: 4, height2: 8, a0: -0.75, a1: 1.45, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, C + 8, 0], radius: 132.0, radius2: 64.0, height: -6, height2: 14, a0: 1.5, a1: -1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, C + 4, 4], radius: 77.0, radius2: 43.2, height: 10, height2: 4, a0: -1.2, a1: 1.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, C, 0], radius: 242.0, radius2: 144.0, height: 40, height2: 20, a0: 1.8, a1: -0.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, C, 0], radius: 165.0, radius2: 110.0, height: 0, height2: 30, a0: -1.3, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, C, 0], radius: 231.0, radius2: 152.0, height: 10, height2: 20, a0: 0.5, a1: -0.3, lookY: 18 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [GROOF.x, GROOF.y + 0.5, GROOF.z], radius: 7, radius2: 5, height: 2, height2: 1.2, a0: 0.4, a1: 2.2, lookY: 0.3 }, push: 0 });
  const PIN = [[lbl.fort, 12.5], [lbl.quake, 12.5], [lbl.lean, 12.5], [lbl.m5, 9.2], [lbl.copper, 12.5], [lbl.y3, 12.5], [lbl.white, 9.2], [lbl.y1682, 12.5], [lbl.shh, 12.5], [lbl.y1694, 12.5], [lbl.redL, 9.2], [lbl.st13, 12.5], [lbl.rooms, 9.2], [lbl.y1994, 12.5]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(14) && t < T0(15)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(14) + 0.4, T0(15)); show(sub, t, T0(14) + 0.9, T0(15)); });
  dir.punch([T0(2), tQuake + 0.2, tLean + 0.6, tCu + 0.6, tWhite + 0.2, T0(7) + D(7) * 0.6, T0(9) + 0.4, tRed + 0.3, tFloors + 0.6, T0(12) + 0.3].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.2, tFort + 0.6, tLean + 0.6, tLean + 1.6, tCu + 0.6, tWhite + 0.2, tWhite + 1.2, T0(7) + D(7) * 0.6, T0(9) + 0.4, tRed + 0.3, tRed + 1.2, tFloors + 0.6, tFloors + 1.6, T0(12) + 0.3, T0(14) + 0.4, T0(15) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tQuake, type: 'thud' }, { t: tRed + 1.0, type: 'ding' }, { t: T0(13) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

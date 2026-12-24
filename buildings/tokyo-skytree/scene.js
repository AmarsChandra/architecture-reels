// Tokyo Skytree — scene + shot list. One block per script sentence (T0(i) = start of sentence i). 1 unit = 5 m.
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
  camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 634; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const H = 126.8, DECK1 = 70, DECK2 = 90;

  // ---------------- city ----------------
  const world = new THREE.Group(); scene.add(world);
  kit.plane(world, [4000, 4000], 0x9aa08e, [0, -0.02, 0]);
  kit.water(world, [4000, 30], [0, 0.05, 48]);                                  // river
  kit.box(world, [4000, 1.2, 5], 0x6a6a6a, [0, 0, -16]);                       // rail viaduct
  for (let k = 0; k < 6; k++) { const tr = kit.box(world, [14, 1.6, 2.6], 0xe8e8e8, [0, 1.2, -16]); tr.userData.k = k; tr.name = 'train'; }
  const plot = kit.plane(world, [80, 24], 0xc8c08a, [0, 0.03, 0]);
  const plotEdge = []; for (const [x, z, w, d] of [[0, -12, 80, 0.6], [0, 12, 80, 0.6], [-40, 0, 0.6, 24], [40, 0, 0.6, 24]]) plotEdge.push(kit.box(world, [w, 0.3, d], 0xffd23a, [x, 0.04, z]));
  const BC = [0xd8d4cc, 0xc8ccd0, 0xe4ddd0, 0xb8bcc4, 0xd0c4b0, 0xa8b0b8];
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe0a0 }); const winGeo = new THREE.BoxGeometry(1, 0.4, 0.1); const wins = [];
  const cityB = [];
  const addB = (x, z, w, d, h, c) => { const m = kit.box(world, [w, h, d], c, [x, 0, z]); cityB.push(m); if (rnd() < 0.5) { for (let k = 0; k < Math.min(6, h / 2); k++) { const wv = new THREE.Mesh(winGeo, winMat); wv.position.set(x + (rnd() - 0.5) * w * 0.7, 1 + rnd() * (h - 1.5), z + d / 2 + 0.06); wv.visible = false; world.add(wv); wins.push(wv); } } return m; };
  for (let gx = -40; gx <= 40; gx++) for (let gz = -40; gz <= 40; gz++) { const x = gx * 9 + (rnd() - 0.5) * 2, z = gz * 9 + (rnd() - 0.5) * 2; const r = Math.hypot(x, z); if (r > 360) continue; if (Math.abs(x) < 46 && Math.abs(z) < 18) continue; if (z > 30 && z < 66) continue; if (Math.abs(z + 16) < 5) continue; if (rnd() < 0.25) continue; const h = 2 + rnd() * rnd() * 10; addB(x, z, 5 + rnd() * 2.5, 5 + rnd() * 2.5, h, BC[(gx * 7 + gz * 3 + 99) % 6]); }
  // skyscraper cluster (blockers) toward old tower
  const OLD = V3(-230, 0, -170);
  for (let n = 0; n < 18; n++) { const x = -150 + rnd() * 70, z = -110 + rnd() * 60; addB(x, z, 8 + rnd() * 6, 8 + rnd() * 6, 24 + rnd() * 26, [0x8a96a8, 0xa8b4c4, 0x6a7888, 0xc0c8d0][n % 4]); }
  // red-and-white tower generator (generic lattice with splayed legs)
  const redTower = (h, spread) => { const g = new THREE.Group(); const legs = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const l = kit.rod(g, [sx * spread, 0, sz * spread], [sx * 1.2, h * 0.82, sz * 1.2], 0.9, 0xe0402a); legs.push(l); }
    for (let k = 1; k < 7; k++) { const y = h * 0.82 * k / 7, s = lerp(spread, 1.2, k / 7); for (const [a, b] of [[[s, s], [s, -s]], [[s, -s], [-s, -s]], [[-s, -s], [-s, s]], [[-s, s], [s, s]]]) kit.rod(g, [a[0], y, a[1]], [b[0], y, b[1]], 0.35, k % 2 ? 0xffffff : 0xe0402a); }
    for (const [y, r] of [[h * 0.3, spread * 0.65], [h * 0.55, spread * 0.38]]) kit.box(g, [r * 2.2, 2, r * 2.2], 0xffffff, [0, y, 0]);
    kit.rod(g, [0, h * 0.8, 0], [0, h, 0], 0.5, 0xe0402a); return g; };
  const oldT = redTower(66, 9.5); oldT.position.copy(OLD); world.add(oldT);
  const hills = []; for (let n = 0; n < 6; n++) { const h = new THREE.Mesh(new THREE.ConeGeometry(220, 120, 8), kit.mat(0x7a8aa0)); h.position.set(-900 + n * 360, 50, -1400); world.add(h); }
  { const f = new THREE.Mesh(new THREE.ConeGeometry(260, 210, 16), kit.mat(0x8a9ab8)); f.position.set(-1300, 100, -1100); world.add(f); const cap = new THREE.Mesh(new THREE.ConeGeometry(78, 63, 16), kit.mat(0xffffff)); cap.position.set(-1300, 175, -1100); world.add(cap); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 16; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(14 + k * 4, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 14 - 14, Math.sin(k) * 4, 0); m.scale.y = 0.5; c.add(m); } c.position.set(-500 + n * 70, 150 + (n % 3) * 20, -400 + (n % 4) * 200); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 12; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [1.6, 0.1, 0.5], 0x333333, [xs * 0.8, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 30 + (n % 4) * 10, h: 40 + (n % 5) * 8, s: 0.2 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const boats = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); kit.box(g, [8, 1.4, 3], [0xffffff, 0x2a4a8a][n % 2], [0, 0, 0]); kit.box(g, [4, 1.6, 2.4], 0xe8e8e8, [-1, 1.4, 0]); g.userData.n = n; world.add(g); boats.push(g); }
  const trains = world.children.filter(o => o.name === 'train');
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(world, [0, 0, 0], [0xd84a3a, 0x3a7ad8, 0xf2c33a, 0xffffff, 0x2a2a2a][n % 5]); c.scale.setScalar(0.9); c.userData.n = n; cars.push(c); }
  kit.plane(world, [4000, 4], 0x5a5a5a, [0, 0.02, 22]);

  // ---------------- the Skytree ----------------
  const tower = new THREE.Group(); world.add(tower);
  const RIN = 13.6 / (2 * Math.sqrt(3));
  const triR = th => { const a = ((th % (Math.PI * 2 / 3)) + Math.PI * 2 / 3) % (Math.PI * 2 / 3) - Math.PI / 3; return RIN / Math.cos(a); };
  const ROUND = 64, TOPY = 100;
  const radAt = (th, y) => { const k = clamp(y / ROUND, 0, 1), sm = k * k * (3 - 2 * k); const tr = triR(th + Math.PI / 2) * lerp(1, 0.62, k); const cr = y < ROUND ? lerp(5.2, 3.4, k) : lerp(3.4, 2.4, (y - ROUND) / (TOPY - ROUND)); return lerp(tr, cr, sm); };
  const NS = 48, NR = 34;
  const shapeLoop = y => { const pts = []; for (let i = 0; i <= NS; i++) { const th = i / NS * Math.PI * 2, r = radAt(th, y); pts.push(V3(Math.cos(th) * r, y, Math.sin(th) * r)); } return pts; };
  const trunkGeo = new THREE.BufferGeometry(); { const pos = [], idx = []; for (let j = 0; j <= NR; j++) { const y = TOPY * j / NR; shapeLoop(y).forEach(p => pos.push(p.x, p.y, p.z)); } for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } trunkGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); trunkGeo.setIndex(idx); trunkGeo.computeVertexNormals(); }
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.5, metalness: 0.2, transparent: true, opacity: 1, side: THREE.DoubleSide, emissive: 0x000000 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat); trunk.castShadow = true; tower.add(trunk);
  const latMat = new THREE.MeshBasicMaterial({ color: 0x8a96a6, wireframe: true, transparent: true, opacity: 0.8 });
  const lattice = new THREE.Mesh(trunkGeo, latMat); lattice.scale.set(1.01, 1, 1.01); tower.add(lattice);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 0.15, metalness: 0.4, emissive: 0x000000 });
  const deck1 = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 5.6, 4.2, 40), deckMat); deck1.position.y = DECK1 + 2.1; tower.add(deck1);
  for (const y of [DECK1, DECK1 + 4.2]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.4, 40), kit.mat(0xe6ecf2)); r.position.y = y; tower.add(r); }
  const deck2 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.0, 2.2, 40), deckMat); deck2.position.y = DECK2 + 1.1; tower.add(deck2);
  for (const y of [DECK2, DECK2 + 2.2]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.3, 40), kit.mat(0xe6ecf2)); r.position.y = y; tower.add(r); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.2, H - TOPY, 16), kit.mat(0xe6ecf2)); mast.position.y = (H + TOPY) / 2; tower.add(mast);
  const mastLat = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 2.22, H - TOPY, 12, 8, true), latMat); mastLat.position.copy(mast.position); tower.add(mastLat);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })); beacon.position.y = H; tower.add(beacon);
  // central column (shinbashira)
  const colG = new THREE.Group(); world.add(colG);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 75, 20), kit.mat(0x9a9a96)); column.position.y = 37.5; colG.add(column); colG.visible = false;
  // cross-section outlines
  const xsec = []; for (const y of [0.5, 14, 28, 44, 64, 84]) { const g = new THREE.BufferGeometry().setFromPoints(shapeLoop(y).map(p => p.multiplyScalar(1).setY(y))); const ln = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd23a })); const pts = shapeLoop(y); const geo2 = new THREE.BufferGeometry().setFromPoints(pts.map(p => V3(p.x * 1.18, y, p.z * 1.18))); const l2 = new THREE.Line(geo2, new THREE.LineBasicMaterial({ color: 0xffd23a })); const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(p.x * 1.15, y, p.z * 1.15)), true), 96, 0.35, 6, true), new THREE.MeshBasicMaterial({ color: 0xffd23a })); tube.visible = false; tower.add(tube); xsec.push(tube); }
  // S1-S4 wide-leg tower at the site
  const siteT = redTower(66, 9.5); world.add(siteT); siteT.visible = false;
  const spillX = L('✕', [0, 2, 0], 14, { color: '#ff3a2a' });
  const ring181 = new THREE.Mesh(new THREE.RingGeometry(17.6, 18.4, 64), new THREE.MeshBasicMaterial({ color: 0xff5a4a, side: THREE.DoubleSide })); ring181.rotation.x = -Math.PI / 2; ring181.position.y = 0.3; world.add(ring181); ring181.visible = false;
  // signals (S0)
  const sig = []; for (let n = 0; n < 6; n++) { const r = new THREE.Mesh(new THREE.TorusGeometry(10, 0.5, 6, 40, Math.PI * 0.8), new THREE.MeshBasicMaterial({ color: 0x6ad8ff, transparent: true, opacity: 0.8 })); r.userData.n = n; world.add(r); sig.push(r); }
  const HOUSE = V3(34, 0, 26); kit.box(world, [7, 4, 6], 0xd8c8b0, [HOUSE.x, 0, HOUSE.z]); kit.rod(world, [HOUSE.x, 4, HOUSE.z], [HOUSE.x, 7, HOUSE.z], 0.12, 0x333333); for (let k = 0; k < 4; k++) kit.rod(world, [HOUSE.x - 1.2, 6 + k * 0.3, HOUSE.z], [HOUSE.x + 1.2, 6 + k * 0.3, HOUSE.z], 0.06, 0x333333);
  const GH = V3(HOUSE.x, 7.05, HOUSE.z);
  // lifts (S12)
  const lifts = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xffe080 })); m.userData.n = n; m.visible = false; tower.add(m); lifts.push(m); }
  // shooting star
  const star = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); star.visible = false; tower.add(star);
  const trail = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.2 - n * 0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.8 - n * 0.045 })); m.visible = false; tower.add(m); trail.push(m); }
  const starAt = u => { const y = lerp(TOPY - 2, 6, u), th = u * Math.PI * 5; const r = radAt(th, y) + 0.8; return V3(Math.cos(th) * r, y, Math.sin(th) * r); };

  // ---------------- labels / Gus ----------------
  const lbl = {
    y2008: L('2008', [GH.x, GH.y + 4.2, GH.z], 1.8), nosig: L('NO SIGNAL', [GH.x, GH.y + 2.8, GH.z], 1.0, { color: '#ff7a5a' }),
    wide: L('WIDE LEGS', [0, 0, 0], 3.0), m634: L('634 M TALL', [0, 0, 0], 3.2, { color: '#ffd23a' }), narrow: L('NARROW SITE', [0, 0, 0], 2.4, { color: '#ff7a5a' }),
    m181: L('181 M BASE?', [0, 0, 0], 3.2, { color: '#ff7a5a' }), tri: L('TRIANGLE', [0, 0, 0], 3.2, { color: '#ffd23a' }), m68: L('68 M SIDES', [0, 0, 0], 2.4, { color: '#ffffff' }),
    circ: L('▲ → ●', [0, 0, 0], 3.4, { color: '#ffd23a' }), quake: L('EARTHQUAKE!', [0, 0, 0], 3.2, { color: '#ff5a4a' }), pillar: L('CENTER PILLAR', [0, 0, 0], 3.0, { color: '#ffffff' }),
    calm: L('OUT OF STEP', [0, 0, 0], 3.0, { color: '#7fff9a' }), musashi: L('MUSASHI', [0, 0, 0], 3.4, { color: '#ffd23a' }), y2012: L('MAY 2012', [0, 0, 0], 3.2, { color: '#ffffff' }),
    blue: L('PALE BLUE', [0, 0, 0], 3.0, { color: '#9fe0ff' }), purple: L('PURPLE', [0, 0, 0], 3.0, { color: '#d89aff' }), m30: L('EVERY 30 MIN', [0, 0, 0], 2.6, { color: '#ffffff' }),
  };
  const dLbl = [L('350 M', [9, DECK1 + 2, 0], 3.0, { color: '#ffd23a' }), L('450 M', [7, DECK2 + 1, 0], 3.0, { color: '#ffd23a' })];
  const digits = [['6', 'MU'], ['3', 'SA'], ['4', 'SHI']].map(([d, s]) => ({ d: L(d, [0, 0, 0], 6.5, { color: '#ffffff' }), s: L(s, [0, 0, 0], 2.4, { color: '#ffd23a' }) }));
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.4), sigB = B('No signal!', [0, 0, 0], 1.6);
  const title = L('TOKYO SKYTREE', [0, 0, 0], 3.0), sub = L('Tokyo, Japan · 2012', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tStretch = T0(3) + 0.3, tSpill = T0(4) + 0.3, tTri = T0(5) + 0.3, tQuake = T0(7) + 0.6, tCut = T0(9) + 0.3, tSway = T0(10) + 0.2, tNight = T0(13) + 0.1, tStar = T0(14) + 0.6;
  let savedBg = null; const savedFog = scene.fog.color.clone(); const NIGHT = new THREE.Color(0x0b1430);
  const cBlue = new THREE.Color(0x58c8ff), cPurp = new THREE.Color(0xb050ff);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (5 + n % 3) + 560) % 1120) - 560; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n), Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 10 + n) * 0.6; }); });
    boats.forEach(b => { const n = b.userData.n, d = n % 2 ? 1 : -1; b.position.set(((t * 6 * d + n * 97 + 600) % 500) - 250, 0.4, 42 + n * 4); b.rotation.y = d > 0 ? 0 : Math.PI; });
    trains.forEach(tr => { const k = tr.userData.k; tr.position.x = ((t * 18 + k * 14.6 + 400) % 600) - 300; });
    cars.forEach(c => { const n = c.userData.n, d = n % 2 ? 1 : -1; c.position.set(((t * 10 * d + n * 61 + 500) % 400) - 200, 0, 22 + d * 1); c.rotation.y = d > 0 ? 0 : Math.PI; });
    // S0 signals
    sig.forEach(r => { const n = r.userData.n; r.visible = t < T0(1) + 0.3; if (!r.visible) return; const k = ((t * 0.5 + n / 6) % 1); r.position.set(lerp(OLD.x, -100, k), 55, lerp(OLD.z, -80, k)); r.rotation.set(0, Math.atan2(150, 130) - Math.PI / 2, 0); r.scale.setScalar(0.5 + k * 1.8); r.material.opacity = 0.8 * (1 - k); });
    show(lbl.y2008, t, 0.5, T0(1)); show(lbl.nosig, t, 1.2, 2.2); sigB.position.set(GH.x - 0.6, GH.y + 2.0, GH.z + 0.6); show(sigB, t, 2.2, T0(1));
    // S1-S4 wide tower
    siteT.visible = t >= T0(1) + 0.2 && t < tTri + 0.3;
    if (siteT.visible) { const k0 = prog(t, T0(1) + 0.2, 0.8, ease.back); const st = prog(t, tStretch, 1.2, ease.inOut); const sp = prog(t, tSpill, 1.0, ease.inOut); const out = t > tTri ? 1 - prog(t, tTri, 0.3) : 1; siteT.scale.set(lerp(1, 1.9, sp) * out, Math.max(0.01, k0 * lerp(1, 1.92, st) * out), lerp(1, 1.9, sp) * out); }
    const plotOn = t >= T0(3) + 1.0 && t < T0(6); plotEdge.forEach(e => { e.visible = plotOn; if (plotOn) e.scale.y = 1 + Math.sin(t * 6) * 0.6; });
    ring181.visible = t >= tSpill + 0.6 && t < tTri; spillX.visible = false;
    show(lbl.wide, t, T0(1) + 1.0, T0(2)); show(lbl.m634, t, tStretch + 0.4, T0(4)); show(lbl.narrow, t, T0(3) + 1.4, T0(4)); show(lbl.m181, t, tSpill + 0.6, T0(5));
    // Skytree grows
    tower.visible = t >= tTri; if (tower.visible) { const g = prog(t, tTri, 1.8, ease.out); tower.scale.set(1, Math.max(0.01, g), 1); }
    show(lbl.tri, t, tTri + 0.3, T0(6)); show(lbl.m68, t, tTri + 1.2, T0(6));
    xsec.forEach((x, i) => { x.visible = t >= T0(6) + 0.2 + i * 0.35 && t < T0(7) + 0.3; if (x.visible) { const s = 1 + Math.sin(t * 5 + i) * 0.04; x.scale.set(s, 1, s); } });
    show(lbl.circ, t, T0(6) + 0.8, T0(7));
    // earthquakes
    let shake = 0, sway = 0, colSway = 0;
    if (t >= tQuake && t < T0(8)) { shake = 0.6; sway = Math.sin((t - tQuake) * 4) * 0.035 * prog(t, tQuake, 0.5); }
    if (t >= tSway && t < T0(11)) { const decay = 1 - prog(t, tSway + 0.8, D(10) - 0.6) * 0.85; shake = 0.4 * decay; sway = Math.sin((t - tSway) * 4) * 0.03 * decay; colSway = -sway * 1.4; }
    world.position.set(Math.sin(t * 47) * shake, 0, Math.cos(t * 39) * shake * 0.6);
    tower.rotation.z = sway; colG.rotation.z = colSway; cityB.forEach((b, i) => { if (i % 7 === 0) b.rotation.y = shake ? Math.sin(t * 30 + i) * 0.02 : 0; });
    show(lbl.quake, t, tQuake, T0(8));
    // cutaway column
    const cut = t >= tCut && t < T0(12) ? prog(t, tCut, 0.6) : 0; trunkMat.opacity = 1 - 0.75 * cut; trunkMat.depthWrite = cut < 0.5; latMat.opacity = 0.8 - 0.4 * cut;
    colG.visible = t >= tCut && t < T0(12); if (colG.visible) column.scale.y = Math.max(0.01, prog(t, tCut + 0.3, 1.2, ease.out)), column.position.y = 37.5 * column.scale.y;
    show(lbl.pillar, t, tCut + 0.8, T0(10)); show(lbl.calm, t, tSway + 1.0, T0(11));
    // digits
    digits.forEach((d, i) => { show(d.d, t, T0(11) + 1.2 + i * 0.35, T0(12)); show(d.s, t, T0(11) + 2.0 + i * 0.25, T0(12)); });
    show(lbl.musashi, t, T0(11) + 3.2, T0(12));
    // decks
    dLbl.forEach((l, i) => show(l, t, T0(12) + 1.6 + i * 0.6, T0(13)));
    lifts.forEach(m => { const n = m.userData.n; m.visible = t >= T0(12) && t < T0(13); if (!m.visible) return; const u = ((t - T0(12)) * 0.35 + n / 4) % 1; const a = n * Math.PI / 2; m.position.set(Math.cos(a) * 1.8, n < 3 ? u * DECK1 : DECK1 + u * (DECK2 - DECK1), Math.sin(a) * 1.8); });
    const deckGlow = t >= T0(12) ? prog(t, T0(12) + 0.4, 0.6) : 0; deckMat.emissive.setRGB(0.9 * deckGlow, 0.75 * deckGlow, 0.4 * deckGlow);
    show(lbl.y2012, t, T0(12) + 0.3, T0(12) + 1.5);
    // day → dusk → night
    if (t < tNight) { if (scene.background && scene.background.isColor && savedBg) { scene.background = savedBg; scene.fog.color.copy(savedFog); } setGolden(prog(t, T0(12) + 0.5, D(12))); sun.intensity = 2.6; }
    else { if (!scene.background.isColor) { setGolden(1); savedBg = scene.background; scene.background = NIGHT.clone(); } const k = prog(t, tNight, 0.8); scene.fog.color.copy(NIGHT); hemi.intensity = lerp(1.0, 0.35, k); sun.intensity = lerp(2.6, 0.2, k); }
    wins.forEach((w, i) => { w.visible = t >= tNight + (i % 20) * 0.04; });
    const night = t >= tNight ? prog(t, tNight, 0.8) : 0;
    const col = t < T0(13) + D(13) * 0.5 ? cBlue : cPurp; const swap = t >= T0(13) + D(13) * 0.5 - 0.2 && t < T0(13) + D(13) * 0.5 + 0.2;
    trunkMat.emissive.copy(col).multiplyScalar(night * (swap ? 0.2 : 0.85)); latMat.color.set(night > 0 ? 0xffffff : 0x8a96a6); if (night > 0) latMat.color.copy(col).lerp(new THREE.Color(0xffffff), 0.5);
    show(lbl.blue, t, tNight + 0.5, T0(13) + D(13) * 0.5); show(lbl.purple, t, T0(13) + D(13) * 0.5 + 0.1, T0(14));
    // shooting star (repeats through end)
    const su = t >= tStar ? ((t - tStar) / 2.2) % 1.25 : -1; star.visible = su >= 0 && su < 1; if (star.visible) star.position.copy(starAt(su));
    trail.forEach((m, n) => { const u = su - (n + 1) * 0.012; m.visible = star.visible && u > 0; if (m.visible) m.position.copy(starAt(u)); });
    show(lbl.m30, t, tStar + 0.6, T0(15));
    beacon.material.color.setRGB(1, 0.2 + 0.2 * Math.sin(t * 6), 0.2);
    // Gus
    gus.visible = false; nextB.visible = false; sigB.visible = sigB.visible && t < T0(1);
    const GEND = V3(5.6, DECK1 + 4.4, 2.6);
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GH); gus.rotation.set(0, -2.3 + Math.sin(t * 1.5) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(GEND).add(V3(lerp(8, 0, k), lerp(6, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.9, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GH.x, GH.y + 0.4, GH.z], radius: 3.5, radius2: 16, height: 0.8, height2: 6, a0: 0.6, a1: -0.9, lookY: 0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 26, 0], radius: 120, radius2: 90, height: 6, height2: 26, a0: 0.4, a1: 1.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 8, 0], radius: 44, radius2: 32, height: 2, height2: 6, a0: 1.6, a1: 2.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 58, 0], radius: 220, radius2: 185, height: 10, height2: 40, a0: 2.0, a1: 1.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 34, radius2: 26, height: 96, height2: 80, a0: 0.4, a1: 1.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 10, 0], radius: 46, radius2: 34, height: 34, height2: 16, a0: 2.4, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 44, 0], radius: 120, radius2: 95, height: 10, height2: 60, a0: -0.2, a1: 1.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 60, 0], radius: 200, radius2: 170, height: 0, height2: 20, a0: 1.2, a1: 2.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 40, 0], radius: 360, radius2: 300, height: 160, height2: 120, a0: 2.6, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 40, 0], radius: 95, radius2: 70, height: 6, height2: 24, a0: 0.2, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 50, 0], radius: 150, radius2: 120, height: 10, height2: 30, a0: 1.6, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 70, 0], radius: 110, radius2: 70, height: -40, height2: 30, a0: -0.8, a1: 1.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 80, 0], radius: 50, radius2: 36, height: -8, height2: 10, a0: 0.9, a1: 2.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 60, 0], radius: 210, radius2: 170, height: 10, height2: 40, a0: 2.4, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 60, 0], radius: 160, radius2: 110, height: -10, height2: 30, a0: 0.2, a1: 1.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 60, 0], radius: 260, radius2: 240, height: 0, height2: 10, a0: 1.0, a1: 0.6, lookY: 30 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [GEND_X(), DECK1 + 4.8, 2.6], radius: 7, radius2: 5, height: 1.6, height2: 1, a0: 0.4, a1: 2.0, lookY: 0.3 }, push: 0 });
  function GEND_X() { return 5.6; }
  const PIN = [[lbl.wide, 12.5], [lbl.m634, 12.5], [lbl.narrow, 9.2], [lbl.m181, 12.5], [lbl.tri, 12.5], [lbl.m68, 9.2], [lbl.circ, 12.5], [lbl.quake, 12.5], [lbl.pillar, 12.5], [lbl.calm, 12.5], [lbl.musashi, 12.5], [lbl.y2012, 12.5], [lbl.blue, 12.5], [lbl.purple, 12.5], [lbl.m30, 12.5]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1); const r = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    digits.forEach((d, i) => { d.d.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 4 + Math.sin(t * 5 + i * 2) * 0.8).addScaledVector(r, (i - 1) * 7); d.s.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, -1).addScaledVector(r, (i - 1) * 7); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), tStretch + 0.4, tSpill + 0.6, tTri + 0.3, T0(6) + 0.8, tQuake, tCut + 0.8, tSway + 1.0, T0(11) + 3.2, T0(12) + 0.3, tNight + 0.5].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.2, T0(1) + 0.2, T0(1) + 1.0, tStretch + 0.4, T0(3) + 1.4, tSpill + 0.6, tTri + 0.3, tTri + 1.2, T0(6) + 0.8, tCut + 0.8, tSway + 1.0, T0(11) + 1.2, T0(11) + 1.55, T0(11) + 1.9, T0(11) + 3.2, T0(12) + 0.3, T0(12) + 1.6, T0(12) + 2.2, tNight + 0.5, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tQuake, type: 'thud' }, { t: tSway, type: 'thud' }, { t: tStar, type: 'ding' }, { t: tStar + 2.2, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

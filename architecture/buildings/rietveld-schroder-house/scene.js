// Rietveld Schröder House, Utrecht — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1924; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  const gable = (g, w, d, h, y) => { const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.lineTo(-d / 2, 0); const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2); geo.rotateY(Math.PI / 2); const m = new THREE.Mesh(geo, kit.mat(0x4a3a36)); m.position.y = y; m.castShadow = true; g.add(m); return m; };
  // ---------------- street ----------------
  kit.plane(scene, [3000, 3000], 0x86b25a, [0, -0.03, 0]);
  kit.plane(scene, [300, 7], 0x8a8a88, [0, 0.0, 12]); kit.plane(scene, [300, 2.4], 0xc8c2b6, [0, 0.01, 7.6]);
  const row = []; for (let n = 0; n < 9; n++) { const g = new THREE.Group(); g.position.set(-8.5 - n * 7, 0, 0); scene.add(g); const c = [0x9a4a32, 0x8a4230, 0xa8543a][n % 3]; kit.box(g, [7, 7, 9], c, [0, 0, 0]); gable(g, 7.05, 9.6, 3, 7); kit.box(g, [1.2, 2.2, 0.1], 0x3a2a22, [-2, 0, 4.55]); for (const y of [1, 4.2]) kit.box(g, [1.8, 1.6, 0.1], 0x2a3a4a, [1.2, y, 4.55]); kit.box(g, [1.8, 1.6, 0.1], 0x2a3a4a, [-2, 4.2, 4.55]); row.push(g); }
  for (let n = 0; n < 9; n++) kit.box(scene, [7, 0.8, 0.3], 0x5a7a3a, [-8.5 - n * 7, 0, 6]);
  const trees = []; for (let n = 0; n < 40; n++) { const x = -70 + rnd() * 120, z = n % 2 ? 18 + rnd() * 30 : -14 - rnd() * 40; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 6), kit.mat(0x6a4a2a)); tk.position.y = 1.5; g.add(tk); const cr = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd(), 8, 6), kit.mat(n % 2 ? 0x4f8a3a : 0x5f9a42)); cr.position.y = 4.4; g.add(cr); trees.push(g); }
  { const tg = new THREE.ConeGeometry(0.2, 0.6, 4), tm = [kit.mat(0x6fa84a), kit.mat(0x8ab85a)], fg = new THREE.SphereGeometry(0.15, 6, 4), fm = [kit.mat(0xffffff), kit.mat(0xf2d23a), kit.mat(0xe87aa0)];
    for (let n = 0; n < 1200; n++) { const x = (rnd() - 0.5) * 140, z = (rnd() - 0.5) * 120; if (z > 6 && z < 16) continue; if (x < 6 && x > -75 && z > -6 && z < 6) continue; if (Math.abs(x) < 7 && Math.abs(z) < 7) continue; const fl = n % 6 === 0; const m = new THREE.Mesh(fl ? fg : tg, fl ? fm[n % 3] : tm[n % 2]); m.position.set(x, 0.25, z); m.scale.setScalar(0.6 + rnd()); scene.add(m); } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(4 + k * 1.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 4 - 4, Math.sin(k) * 1.2, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-120 + n * 22, 34 + (n % 3) * 5, -80 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 12; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.6, 0.05, 0.2], 0x333333, [xs * 0.3, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 24 + (n % 4) * 6, h: 20 + (n % 5) * 2, s: 0.25 + (n % 3) * 0.06 }; scene.add(b); birds.push(b); }
  const bikes = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); for (const x of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 14), kit.mat(0x222222)); w.position.set(x, 0.45, 0); g.add(w); } kit.rod(g, [-0.6, 0.45, 0], [0.6, 0.45, 0], 0.04, 0x2f6ab8); const p = kit.person(g, [0, 0.4, 0], 0.7); g.userData.n = n; scene.add(g); bikes.push(g); }
  // chair for Gus (red-blue chair homage, generic)
  const CHAIR = V3(7, 0, 9.2); { const g = new THREE.Group(); g.position.copy(CHAIR); g.rotation.y = -0.6; scene.add(g); for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) kit.box(g, [0.12, 0.7, 0.12], 0x222222, [x, 0, z]); kit.box(g, [1.3, 0.08, 1.2], 0x2f5ab8, [0, 0.7, 0]); const b = kit.box(g, [1.3, 1.4, 0.08], 0xd8342a, [0, 0.75, -0.55]); b.rotation.x = -0.25; for (const x of [-0.6, 0.6]) kit.box(g, [0.1, 0.06, 1.3], 0x222222, [x, 1.1, 0]); }
  const GCH = V3(CHAIR.x, 0.83, CHAIR.z);

  // ---------------- brick house (S1-S4) ----------------
  const brick = new THREE.Group(); scene.add(brick); brick.visible = false;
  { kit.box(brick, [8, 7, 9], 0xa04c34, [0, 0, 0]); gable(brick, 8.05, 9.6, 3.2, 7); kit.box(brick, [1.2, 2.2, 0.1], 0x3a2a22, [-2.2, 0, 4.55]); for (const [x, y] of [[1.4, 1], [1.4, 4.2], [-2.2, 4.2]]) kit.box(brick, [1.8, 1.6, 0.1], 0x2a3a4a, [x, y, 4.55]); }

  // ---------------- De Stijl house ----------------
  const W = 0xf4f4f0, G = 0xb8bcc0, R = 0xd8342a, Y = 0xf2c418, Bl = 0x2448a8, K = 0x1a1a1a, GL = 0x22304a;
  const PL = [
    { s: [8, 3, 8], p: [0, 0, 0], c: W }, { s: [7.4, 2.9, 7.6], p: [0.2, 3.25, 0], c: G },
    { s: [9.2, 0.25, 8.8], p: [0.5, 3.0, 0.4], c: W }, { s: [9.8, 0.3, 9.4], p: [0.7, 6.15, 0.3], c: W },
    { s: [0.25, 3.0, 3.2], p: [-2.6, 3.25, 5.4], c: G }, { s: [3, 0.25, 4.2], p: [5.4, 3.0, 1.4], c: G },
    { s: [3, 1.0, 0.15], p: [5.4, 3.25, 3.45], c: W }, { s: [4, 2.6, 0.25], p: [2.0, 0.2, 4.6], c: W },
    { s: [3.2, 0.2, 1.8], p: [-1.6, 2.4, 5.0], c: W }, { s: [0.25, 2.8, 2.4], p: [-4.1, 0.1, 2.2], c: G },
    { s: [0.22, 3.0, 0.22], p: [4.2, 0, 4.5], c: Y }, { s: [0.25, 0.25, 4.4], p: [6.95, 3.0, 1.4], c: R },
    { s: [1.4, 0.7, 0.15], p: [-3.2, 2.7, 4.7], c: Bl }, { s: [0.2, 2.9, 0.2], p: [3.7, 3.25, 4.05], c: K },
    { s: [6.4, 0.22, 0.22], p: [1.0, 6.45, 5.0], c: R }, { s: [0.15, 0.7, 3.2], p: [5.6, 5.5, 3.0], c: Y },
    { s: [0.2, 0.2, 3.4], p: [-4.0, 2.9, 3.6], c: K }, { s: [1.0, 0.15, 1.0], p: [4.2, 3.0, 4.5], c: Bl },
    { s: [3.4, 2.1, 0.08], p: [-0.9, 0.45, 4.05], c: GL }, { s: [3.6, 2.2, 0.08], p: [0.1, 3.55, 3.85], c: GL }, { s: [0.08, 2.2, 3.4], p: [3.92, 3.55, -1.6], c: GL },
  ];
  const deStijl = new THREE.Group(); scene.add(deStijl);
  const finalCol = [], panels = [];
  PL.forEach((d, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...d.s), new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: d.c === GL ? 0.2 : 0.7 })); const home = V3(d.p[0], d.p[1] + d.s[1] / 2, d.p[2]); m.position.copy(home); m.castShadow = true; m.receiveShadow = true; const dirv = home.clone().sub(V3(0, 3, 0)); if (dirv.length() < 0.1) dirv.set(0, 1, 0); dirv.normalize(); m.userData = { home, out: home.clone().addScaledVector(dirv, 9 + rnd() * 6).add(V3(0, 4 + rnd() * 4, 0)), r: V3(rnd() * 3, rnd() * 3, rnd() * 3), i, col: new THREE.Color(d.c), glass: d.c === GL }; deStijl.add(m); panels.push(m); m.visible = false; });
  // corner window (hinged panes)
  const cw = new THREE.Group(); deStijl.add(cw); cw.visible = false;
  const hingeA = new THREE.Group(); hingeA.position.set(1.95, 3.55 + 1.1, 3.88); cw.add(hingeA); { const p = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.08), new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: 0.15, transparent: true, opacity: 0.8 })); p.position.x = 1.0; hingeA.add(p); kit.box(hingeA, [2.0, 0.08, 0.1], K, [1.0, 1.06, 0], { center: true }); kit.box(hingeA, [2.0, 0.08, 0.1], K, [1.0, -1.06, 0], { center: true }); kit.box(hingeA, [0.08, 2.2, 0.1], K, [1.96, 0, 0], { center: true }); }
  const hingeB = new THREE.Group(); hingeB.position.set(3.92, 3.55 + 1.1, 1.86); cw.add(hingeB); { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 2.0), new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: 0.15, transparent: true, opacity: 0.8 })); p.position.z = 1.0; hingeB.add(p); kit.box(hingeB, [0.1, 0.08, 2.0], K, [0, 1.06, 1.0], { center: true }); kit.box(hingeB, [0.1, 0.08, 2.0], K, [0, -1.06, 1.0], { center: true }); kit.box(hingeB, [0.1, 2.2, 0.08], K, [0, 0, 1.96], { center: true }); }
  const ROOFC = V3(4.8, 6.3, 4.4);

  // ---------------- upstairs interior ----------------
  const IC = V3(500, 0, 0);
  const slides = [];
  { const g = new THREE.Group(); g.position.copy(IC); scene.add(g); kit.box(g, [10, 0.2, 10], 0xe8e8e4, [0, -0.2, 0]);
    for (const [x, z, w, d, c] of [[-2.5, -2.5, 5, 5, 0xd8342a], [2.5, -2.5, 5, 5, 0x9a9a9a], [-2.5, 2.5, 5, 5, 0x2448a8], [2.5, 2.5, 5, 5, 0xf4f4f0]]) kit.box(g, [w - 0.2, 0.04, d - 0.2], c, [x, 0, z]);
    kit.box(g, [10, 2.8, 0.2], 0xf4f4f0, [0, 0, -5]); kit.box(g, [0.2, 2.8, 10], 0xb8bcc0, [-5, 0, 0]); kit.box(g, [3, 1.6, 0.08], 0x22304a, [1.5, 0.8, -4.88]); kit.box(g, [0.08, 1.6, 3], 0x22304a, [-4.88, 0.8, 1.5]);
    for (const [x, z] of [[-3, -3.2], [3, -3.2], [-3, 3], [3, 3]]) { kit.box(g, [1.8, 0.5, 1.0], 0xf4f4f0, [x, 0, z]); kit.box(g, [1.6, 0.15, 0.9], [0xd8342a, 0x2448a8, 0xf2c418, 0x1a1a1a][(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)], [x, 0.5, z]); }
    kit.box(g, [0.15, 2.8, 0.15], 0xf2c418, [0, 0, 0]);
    const mk = (s, from, to, c) => { const m = kit.box(g, s, c, [0, 0, 0], {}); m.userData = { from: V3(...from), to: V3(...to) }; m.position.copy(m.userData.from); slides.push(m); };
    mk([0.12, 2.7, 4.8], [-4.8, 0, -2.5], [0, 0, -2.5], 0xb8bcc0); mk([0.12, 2.7, 4.8], [4.8, 0, 2.5], [0, 0, 2.5], 0xf4f4f0); mk([4.8, 2.7, 0.12], [-2.5, 0, 4.8], [-2.5, 0, 0], 0xb8bcc0); mk([4.8, 2.7, 0.12], [2.5, 0, -4.8], [2.5, 0, 0], 0xf4f4f0); }
  const kidsIn = []; for (let n = 0; n < 3; n++) { const p = kit.person(scene, [IC.x - 3 + n * 3, 0, IC.z + 3 - n * 3], 0.6); kidsIn.push(p); }

  // ---------------- story props ----------------
  const book = new THREE.Group(); book.position.set(9, 0, 8); scene.add(book); book.visible = false;
  { kit.box(book, [3.2, 0.6, 4], 0x7a2a22, [0, 0, 0]); kit.box(book, [3.0, 0.5, 3.8], 0xf4ead8, [0.1, 0.05, 0]); }
  const stamp = L('NO!', [9, 3.4, 8.5], 1.8, { color: '#ff3a2a' });
  const plan = new THREE.Group(); plan.position.set(0, 0, 11); scene.add(plan); plan.visible = false;
  { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 384; const c = cv.getContext('2d'); c.fillStyle = '#2a4a8a'; c.fillRect(0, 0, 384, 384); c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeRect(40, 40, 300, 300); c.beginPath(); c.moveTo(190, 40); c.lineTo(190, 200); c.moveTo(40, 200); c.lineTo(340, 200); c.stroke(); c.setLineDash([10, 8]); c.beginPath(); c.moveTo(115, 40); c.lineTo(115, 200); c.stroke(); c.setLineDash([]); c.fillStyle = '#ff5a4a'; c.font = 'bold 64px sans-serif'; c.fillText('ATTIC', 100, 290); c.fillStyle = '#fff'; c.font = '22px sans-serif'; c.fillText('upper floor', 128, 330);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); p.position.y = 4; plan.add(p); kit.box(plan, [0.15, 1.2, 0.15], 0x6a4a2a, [-2, 0, -0.1]); kit.box(plan, [0.15, 1.2, 0.15], 0x6a4a2a, [2, 0, -0.1]); }
  const okStamp = L('APPROVED', [0, 0, 0], 2.0, { color: '#7fff9a' });
  // motorway
  const MX = 24;
  const mway = new THREE.Group(); scene.add(mway); mway.visible = false;
  { kit.box(mway, [9, 0.8, 200], 0x9a9a96, [MX, 6, 0]); for (let j = 0; j < 11; j++) kit.box(mway, [1.4, 6, 1.4], 0x8a8a86, [MX, 0, -100 + j * 20]); for (const xs of [-1, 1]) kit.box(mway, [0.3, 1, 200], 0xb8b8b2, [MX + xs * 4.4, 6.8, 0]); for (let j = 0; j < 40; j++) kit.box(mway, [0.2, 0.02, 2.4], 0xffffff, [MX, 6.81, -100 + j * 5]); }
  const mcars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], [0xd84a3a, 0x3a7ad8, 0xf2c33a, 0x4ab86a, 0xf4f4f4][n % 5]); c.userData.n = n; c.visible = false; mcars.push(c); }
  const lit = new THREE.MeshBasicMaterial({ color: 0xffd880 });
  const visitors = []; for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); p.visible = false; p.userData.n = n; visitors.push(p); }
  const sparks = []; for (let n = 0; n < 18; n++) sparks.push(L('✦', [0, 0, 0], 0.88, { color: '#ffffff' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1924: L('1924', [GCH.x - 0.3, GCH.y + 3.2, GCH.z], 1.4), utr: L('UTRECHT', [GCH.x - 0.3, GCH.y + 2.1, GCH.z], 0.7, { color: '#ffd23a' }),
    moving: L('NO FIXED ROOMS', [0, 0, 0], 2.75, { color: '#ffd23a' }), planes: L('PLANES + LINES', [0, 0, 0], 3.0, { color: '#ffffff' }), colours: L('RED · YELLOW · BLUE', [0, 0, 0], 2.5, { color: '#ffd23a' }),
    rules: L('BUILDING RULES', [0, 0, 0], 2.75, { color: '#ff7a5a' }), attic: L("IT'S AN 'ATTIC'!", [0, 0, 0], 2.75, { color: '#ffd23a' }), slide: L('SLIDING WALLS', [0, 0, 0], 3.0, { color: '#ffffff' }),
    corner: L('THE CORNER VANISHES', [0, 0, 0], 2.5, { color: '#9fd8ff' }), y1960: L('1960s', [0, 0, 0], 3.5), mway: L('MOTORWAY!', [0, 0, 0], 2.75, { color: '#ff5a4a' }),
    y60: L('60 YEARS', [0, 0, 0], 3.25, { color: '#ffd23a' }), museum: L('MUSEUM', [0, 0, 0], 3.0, { color: '#ffffff' }), y2000: L('2000 · WORLD HERITAGE', [0, 0, 0], 2.25, { color: '#7fff9a' }),
  };
  const gus = kit.pigeon(scene, 0.6);
  const nextB = B('Next?', [0, 0, 0], 1.0), hmB = B('Hmm…', [0, 0, 0], 1.6);
  const title = L('RIETVELD SCHRÖDER HOUSE', [0, 0, 0], 2.62), sub = L('Utrecht, Netherlands · 1924', [0, 0, 0], 1.88);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tBreak = T0(4) + 0.2, tCol = T0(5) + 0.3, tDance = T0(14) + 0.5;
  const tmp = new THREE.Color(), PLAIN = new THREE.Color(0xdedede);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (2.5 + n % 3) + 140) % 280) - 140; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.6, Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 11 + n) * 0.6; }); });
    bikes.forEach(b => { const n = b.userData.n, d = n % 2 ? 1 : -1; b.position.set(((t * 4 * d + n * 37 + 300) % 160) - 80, 0, 11 + d * 1.6); b.rotation.y = d > 0 ? 0 : Math.PI; b.children.forEach(w => { if (w.geometry && w.geometry.type === 'TorusGeometry') w.rotation.z = -t * 6 * d; }); });
    trees.forEach((g, n) => { g.rotation.z = Math.sin(t * 1.2 + n) * 0.02; });
    show(lbl.y1924, t, 0.5, T0(1)); show(lbl.utr, t, 1.3, T0(1));
    brick.visible = t >= T0(1) + 0.3 && t < tBreak + 0.5; if (brick.visible) { const k = t < tBreak ? prog(t, T0(1) + 0.3, 0.6, ease.back) : 1 - prog(t, tBreak, 0.5, ease.in); kit.popScale(brick, Math.max(0.01, k)); brick.rotation.z = t > T0(3) && t < tBreak ? Math.sin(t * 9) * 0.015 : 0; }
    show(lbl.moving, t, T0(3) + 0.8, T0(4));
    // panels fly in / colours / dance
    panels.forEach(m => { const { home, out, r, i, col, glass } = m.userData; const a = tBreak + 0.3 + i * 0.07; m.visible = t >= a; if (!m.visible) return; let k = prog(t, a, 0.9, ease.out);
      if (t >= tDance) { const u = Math.sin((t - tDance - i * 0.05) * 2.2); const kk = Math.max(0, u) * (1 - prog(t, T0(15) - 0.8, 0.8)); k = 1 - kk * 0.12; m.position.lerpVectors(out, home, k); m.rotation.set(0, 0, 0); tmp.copy(col); m.material.color.copy(tmp); return; }
      m.position.lerpVectors(out, home, k); m.rotation.set(r.x * (1 - k), r.y * (1 - k), r.z * (1 - k));
      const ck = glass ? 1 : prog(t, tCol + i * 0.08, 0.4); tmp.copy(PLAIN).lerp(col, ck); m.material.color.copy(tmp);
      if (glass && t >= T0(12) && t < T0(13) + 0.3) m.material.color.lerp(new THREE.Color(0xffd880), prog(t, T0(12) + 0.3, 0.6)); });
    cw.visible = t >= tBreak + 1.8; if (cw.visible) { const op = t >= T0(10) + 0.4 && t < T0(11) + 0.3 ? Math.min(prog(t, T0(10) + 0.4, 1.0, ease.inOut), 1 - prog(t, T0(11) - 0.3, 0.6)) : 0; hingeA.rotation.y = -op * Math.PI / 2; hingeB.rotation.y = op * Math.PI / 2; }
    show(lbl.planes, t, tBreak + 1.0, T0(5)); show(lbl.colours, t, tCol + 0.8, T0(6));
    book.visible = t >= T0(6) + 0.2 && t < T0(7) + 0.2; if (book.visible) pop(book, t, T0(6) + 0.2); show(stamp, t, T0(6) + 1.4, T0(7) + 0.2);
    show(lbl.rules, t, T0(6) + 0.6, T0(7));
    plan.visible = t >= T0(8) && t < T0(9) + 0.2; if (plan.visible) { pop(plan, t, T0(8)); plan.rotation.y = Math.sin(t * 1.4) * 0.15; }
    show(lbl.attic, t, T0(8) + 1.2, T0(9)); show(okStamp, t, T0(8) + 2.6, T0(9)); okStamp.position.set(0.8, 7.9, 11.6);
    slides.forEach((m, j) => { const k = t < T0(9) ? 0 : Math.min(prog(t, T0(9) + 0.6 + j * 0.35, 0.8, ease.inOut), 1 - prog(t, T0(10) - 0.3, 0.3) * 0); m.position.lerpVectors(m.userData.from, m.userData.to, k); });
    show(lbl.slide, t, T0(9) + 0.5, T0(10)); show(lbl.corner, t, T0(10) + 1.2, T0(11));
    mway.visible = t >= T0(11) + 0.2; if (mway.visible) mway.scale.set(1, Math.max(0.01, prog(t, T0(11) + 0.2, 0.8, ease.back)), 1);
    mcars.forEach(c => { const n = c.userData.n, d = n % 2 ? 1 : -1; c.visible = t >= T0(11) + 1.0; if (c.visible) { c.position.set(MX + d * 2, 6.8, ((t * 14 * d + n * 23 + 400) % 200) - 100); c.rotation.y = d > 0 ? -Math.PI / 2 : Math.PI / 2; } });
    show(lbl.y1960, t, T0(11) + 0.3, T0(12)); show(lbl.mway, t, T0(11) + 1.2, T0(12));
    show(lbl.y60, t, T0(12) + 0.5, T0(13));
    visitors.forEach(p => { const n = p.userData.n; p.visible = t >= T0(13) && t < T0(14) + 0.5; if (p.visible) { pop(p, t, T0(13) + n * 0.08); const k = ((t - T0(13)) * 0.12 + n / 10) % 1; p.position.set(lerp(-20, -1, k), 0, 8.2 + (n % 2) * 0.8); p.rotation.y = Math.PI / 2; } });
    show(lbl.museum, t, T0(13) + 0.4, T0(14)); show(lbl.y2000, t, T0(13) + 1.4, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.4 && t < T0(15); if (s.visible) { const a = n * 0.35 + t * 0.5, r = 8 + (n % 3) * 2; s.position.set(Math.cos(a) * r, 2 + (n % 5) * 1.5 + Math.sin(t * 3 + n) * 0.3, Math.sin(a) * r); } });
    // Gus
    gus.visible = false; nextB.visible = false; hmB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GCH); gus.rotation.set(0, -2.4 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(3) && t < T0(4)) { gus.visible = true; gus.position.set(0.5, 9.9, 0); gus.rotation.set(0, 0, 0); gus.userData.flap(t, false); hmB.position.set(1.2, 11.4, 0); show(hmB, t, T0(3) + 0.1, T0(3) + 0.75); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(ROOFC).add(V3(lerp(4, 0, k), lerp(3, 0, k), lerp(4, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.2, 1.6, 0.2)); show(nextB, t, T0(16) + 0.5, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GCH.x, GCH.y + 0.3, GCH.z], radius: 3, radius2: 13, height: 0.6, height2: 4, a0: -0.4, a1: 3.0, lookY: -0.4 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [-8, 4, 0], radius: 44, radius2: 26, height: 14, height2: 8, a0: 1.72, a1: -0.92, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 5, 0], radius: 20, radius2: 15, height: 1, height2: 2, a0: 0.12, a1: 1.17, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 6, 0], radius: 24, radius2: 14, height: 9, height2: 3, a0: 1.85, a1: -0.35, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [1, 4, 1], radius: 30, radius2: 22, height: 6, height2: 4, a0: -0.6, a1: 1.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [1, 3.5, 1], radius: 22, radius2: 16, height: 3, height2: 6, a0: 1.98, a1: -0.28, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [7, 2, 7], radius: 16, radius2: 12, height: 5, height2: 6, a0: -0.03, a1: 1.33, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [-6, 4, 0], radius: 56, radius2: 44, height: 18, height2: 12, a0: 1.0, a1: -0.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 4, 11], radius: 13, radius2: 8, height: 0, height2: 3, a0: -0.9, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [IC.x, 0, IC.z], radius: 9, radius2: 7, height: 13, height2: 9, a0: 0.1, a1: 1.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [3.9, 4.6, 3.9], radius: 9, radius2: 7, height: -0.5, height2: 2.5, a0: -0.4, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [6, 4, 0], radius: 40, radius2: 30, height: 10, height2: 8, a0: 0.07, a1: 1.42, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [1, 4, 1], radius: 20, radius2: 12, height: 2, height2: 7, a0: -0.8, a1: 1.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [-8, 2, 6], radius: 26, radius2: 20, height: 6, height2: 4, a0: 1.38, a1: -0.38, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [1, 3.5, 1], radius: 24, radius2: 17, height: 4, height2: 8, a0: -0.9, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 4, 1], radius: 34, radius2: 22, height: 14, height2: 4, a0: 0.5, a1: -1.0, lookY: 4 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [ROOFC.x, ROOFC.y, ROOFC.z], radius: 5, radius2: 3.5, height: 1.2, height2: 0.8, a0: 0.2, a1: 2.6, lookY: 0.3 }, push: 0 });
  const PIN = [[lbl.moving, 12.5], [lbl.planes, 12.5], [lbl.colours, 12.5], [lbl.rules, 12.5], [lbl.attic, 12.5], [lbl.slide, 12.5], [lbl.corner, 12.5], [lbl.y1960, 12.5], [lbl.mway, 9.2], [lbl.y60, 12.5], [lbl.museum, 12.5], [lbl.y2000, 9.4]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 0.8, tBreak + 1.0, tCol + 0.8, T0(6) + 1.4, T0(8) + 2.6, T0(9) + 0.5, T0(10) + 1.2, T0(11) + 1.2].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(3) + 0.8, tBreak + 1.0, tCol + 0.8, T0(6) + 0.6, T0(8) + 1.2, T0(8) + 2.6, T0(9) + 0.6, T0(9) + 0.95, T0(9) + 1.3, T0(9) + 1.65, T0(10) + 1.2, T0(11) + 0.3, T0(11) + 1.2, T0(12) + 0.5, T0(13) + 0.4, T0(13) + 1.4, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.4, type: 'thud' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

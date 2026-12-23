// Community Bookshelf, Kansas City — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 1, far: 700 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- street + city ----------------
  kit.plane(scene, [3000, 3000], 0xcfc9bd, [0, -0.02, 0]);
  kit.plane(scene, [600, 14], 0x3b4046, [0, 0.0, 9]);
  for (let x = -300; x < 300; x += 9) kit.box(scene, [4, 0.02, 0.3], 0xffffff, [x, 0.01, 9]);
  kit.plane(scene, [600, 4], 0xbdb6a8, [0, 0.01, 1]);
  kit.plane(scene, [600, 4], 0xbdb6a8, [0, 0.01, 17.5]);
  kit.city(scene, [-260, 75, 260, 240], { seed: 21, minH: 10, maxH: 60, cell: 24, fill: 0.85 });
  kit.city(scene, [-260, -220, -42, -4], { seed: 22, minH: 10, maxH: 90, cell: 24, fill: 0.85 });
  kit.city(scene, [86, -220, 260, -4], { seed: 23, minH: 10, maxH: 80, cell: 24, fill: 0.85 });
  kit.city(scene, [-42, -220, 86, -60], { seed: 24, minH: 20, maxH: 110, cell: 26, fill: 0.85 });
  for (let x = -40; x <= 80; x += 12) { kit.box(scene, [0.25, 5, 0.25], 0x3b4046, [x, 0, 3]); kit.box(scene, [1.2, 0.3, 0.4], 0x3b4046, [x, 5, 3]); }
  const rT = rng(3); for (let x = -90; x <= 120; x += 9) kit.tree(scene, [x + rT() * 3, 0, 66 + rT() * 5], 2.2);
  kit.plane(scene, [600, 52], P.grass, [0, 0.005, 46]);
  const cars = []; for (let n = 0; n < 8; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData.n = n; cars.push(c); }
  on(t => cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1; c.position.set(d * (-120 + ((n * 31 + t * 9) % 240)), 0, 9 + (d > 0 ? 3 : -3)); }));
  const peds = []; for (let n = 0; n < 22; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.userData.n = n; peds.push(p); }
  on(t => peds.forEach(p => { const n = p.userData.n, d = n % 2 ? -1 : 1; p.position.set(d * (-70 + ((n * 13 + t * 1.4) % 140)), Math.abs(Math.sin(t * 7 + n)) * 0.08, 1 + ((n * 7) % 3) * 0.6); p.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; }));

  // ---------------- the garage ----------------
  const GX0 = -34, GX1 = 34, GZ0 = -42, GZ1 = -2, LV = 2.9;
  const garage = new THREE.Group(); scene.add(garage);
  const decks = [];
  for (let k = 0; k < 4; k++) { const d = kit.box(garage, [GX1 - GX0, 0.5, GZ1 - GZ0], 0xb8b4ac, [0, k * LV + (k ? 2.2 : 0), (GZ0 + GZ1) / 2], { unique: true }); decks.push(d);
    if (k) kit.box(d, [GX1 - GX0, 1.0, 0.3], 0x9d998f, [0, 0.25, (GZ1 - GZ0) / 2 - 0.15]); }
  const gcols = []; for (let x = GX0 + 1; x <= GX1 - 1; x += 6.6) for (const z of [GZ1 - 0.6, GZ0 + 0.6, (GZ0 + GZ1) / 2]) gcols.push(kit.box(garage, [0.6, 3 * LV + 2.2, 0.6], 0xa7a398, [x, 0, z], { unique: true }));
  const parked = []; for (let k = 1; k < 4; k++) for (let x = GX0 + 4; x < GX1 - 3; x += 7) { const c = kit.car(garage, [x, k * LV + 2.45, GZ1 - 5], P.cars[Math.abs(k * 3 + x) % P.cars.length], Math.PI / 2); parked.push(c); }
  const groundWall = kit.box(garage, [GX1 - GX0, 2.2, 0.4], 0x8f8b82, [0, 0, GZ1 + 0.1]);
  // filing cabinet gag
  const cab = new THREE.Group(); scene.add(cab); cab.visible = false;
  for (let k = 0; k < 4; k++) { kit.box(cab, [GX1 - GX0 - 1, 0.18, 0.3], 0x555b61, [0, 2.2 + k * LV - 0.2, GZ1 + 0.6]); kit.box(cab, [6, 0.6, 0.5], 0xd8d4c8, [0, 2.2 + k * LV + 1.3, GZ1 + 0.7]); }
  // library next door (old bank)
  const lib = new THREE.Group(); lib.position.set(60, 0, -22); scene.add(lib);
  kit.box(lib, [42, 26, 38], 0xe7dcc4, [0, 0, 0]); kit.box(lib, [44, 2, 40], 0xd6c9ad, [0, 26, 0]);
  for (let x = -17; x <= 17; x += 4.8) kit.rod(lib, [x, 2, 19.6], [x, 18, 19.6], 0.8, 0xf2ead6, { shadow: true });
  kit.box(lib, [42, 2, 1.6], 0xd6c9ad, [0, 18, 19.4]); kit.box(lib, [42, 2, 2], 0xd6c9ad, [0, 0, 19.6]);
  const libGlow = kit.box(lib, [10, 8, 0.3], 0xffd58a, [0, 2, 19.2], { unique: true, emissive: 0xffb84a, emissiveIntensity: 0 });
  // tiny real bookshelf in front of the library
  const shelf = new THREE.Group(); shelf.position.set(46, 0, 3); scene.add(shelf); shelf.visible = false;
  kit.box(shelf, [4, 0.15, 0.8], 0x7a5132, [0, 0, 0]); kit.box(shelf, [4, 0.15, 0.8], 0x7a5132, [0, 1.6, 0]); kit.box(shelf, [0.15, 1.7, 0.8], 0x7a5132, [-2, 0, 0]); kit.box(shelf, [0.15, 1.7, 0.8], 0x7a5132, [2, 0, 0]);
  for (let k = 0; k < 13; k++) kit.box(shelf, [0.26, 1.1 + (k % 3) * 0.12, 0.6], [0xb23a3a, 0x2f5d8c, 0x3d7a4a, 0xc9a13a, 0x6b4a7a][k % 5], [-1.75 + k * 0.29, 0.15, 0]);

  // ---------------- the spines ----------------
  const SW = 2.75, SH = 7.6, SZ = GZ1 + 1.0, NS = 22, BASE = 2.2;
  const COLS = ['#8c2f2f', '#24496b', '#2f5f3e', '#6b4a7a', '#b0722e', '#1f2f45', '#7a1f2e', '#3f6f6a', '#c2a14a', '#4a3a2a', '#9a3f1f'];
  const mkSpineTex = n => { const c = document.createElement('canvas'); c.width = 128; c.height = 384; const g = c.getContext('2d'); const r = rng(100 + n);
    g.fillStyle = COLS[n % COLS.length]; g.fillRect(0, 0, 128, 384);
    const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.08)'); gr.addColorStop(0.8, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 384);
    g.fillStyle = '#e8cf7a'; for (const y of [18, 30, 352, 364]) g.fillRect(8, y, 112, 5);
    const lt = n % 3 === 0 ? '#f3ead2' : '#e8cf7a';
    g.fillStyle = lt; const nb = 3 + Math.floor(r() * 4); for (let k = 0; k < nb; k++) g.fillRect(44 + r() * 12, 70 + k * 34, 22 + r() * 18, 24);
    g.fillRect(30, 300, 68, 10); g.fillRect(40, 318, 48, 8);
    if (n % 4 === 1) { g.strokeStyle = '#e8cf7a'; g.lineWidth = 4; g.strokeRect(16, 52, 96, 220); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const spines = [];
  for (let n = 0; n < NS; n++) { const h = SH * (0.9 + ((n * 37) % 11) / 100);
    const sm = new THREE.MeshStandardMaterial({ map: mkSpineTex(n), roughness: 0.6 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(SW * 0.97, h, 1.1), [kit.mat(0x2a2a2a), kit.mat(0x2a2a2a), kit.mat(0xf2ead6), kit.mat(0xf2ead6), sm, kit.mat(0x2a2a2a)]);
    m.castShadow = m.receiveShadow = true; m.userData = { x: -NS * SW / 2 + SW / 2 + n * SW, h }; m.position.set(m.userData.x, BASE + h / 2, SZ); scene.add(m); spines.push(m); }
  const KS = 9, KG = 12;                      // demo spine (dims / layers) and Gus's spine
  const blank = new THREE.Mesh(new THREE.PlaneGeometry(SW * 0.97, spines[14].userData.h), new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.9 }));
  blank.position.set(spines[14].userData.x, BASE + spines[14].userData.h / 2, SZ + 0.57); scene.add(blank); blank.visible = false;
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(SW * 1.1, 0.25), new THREE.MeshBasicMaterial({ color: 0x7dfcff, transparent: true, opacity: 0.85 })); beam.visible = false; scene.add(beam);
  // layers demo
  const layers = new THREE.Group(); scene.add(layers); layers.visible = false;
  const alu = new THREE.Group(); layers.add(alu);
  for (let k = 0; k <= 4; k++) kit.box(alu, [SW, 0.12, 0.12], 0xcfd6dc, [0, k * SH / 4, 0]);
  for (const x of [-SW / 2, 0, SW / 2]) kit.box(alu, [0.12, SH, 0.12], 0xcfd6dc, [x, 0, 0]);
  const conc = kit.box(layers, [SW, SH, 0.4], 0xa9a49a, [0, 0, 0]);
  const mylar = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ map: spines[KS].material[4].map, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })); layers.add(mylar);
  const lblAlu = L('ALUMINIUM', [0, 0, 0], 1.1), lblCon = L('CONCRETE', [0, 0, 0], 1.1), lblMy = L('MYLAR', [0, 0, 0], 1.1);
  // paper spine
  const paperG = new THREE.PlaneGeometry(SW, SH, 6, 12), paperBase = Float32Array.from(paperG.attributes.position.array);
  const paper = new THREE.Mesh(paperG, new THREE.MeshStandardMaterial({ color: 0xf8f5ea, side: THREE.DoubleSide })); paper.visible = false; scene.add(paper);
  const xPaper = L('✕', [0, 0, 0], 5, { color: '#ff4a2e', stroke: '#ffffff' });
  // other props
  const bigBook = new THREE.Group(); scene.add(bigBook); bigBook.visible = false;
  kit.box(bigBook, [9, 1.6, 6.5], 0xf2ead6, [0, 0.15, 0]); kit.box(bigBook, [9.4, 0.25, 6.9], 0x8c2f2f, [0, 0, 0]); kit.box(bigBook, [9.4, 0.25, 6.9], 0x8c2f2f, [0, 1.75, 0]); kit.box(bigBook, [0.5, 2.0, 6.9], 0x8c2f2f, [-4.7, 0, 0]);
  const lbl22 = L('22 SPINES', [0, 15, SZ + 2], 3.4);
  const dimV = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.09, 0xffffff), dimH = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.09, 0xffd23a); dimV.visible = dimH.visible = false;
  const lbl25 = L('25 FT', [0, 0, 0], 1.6), lbl9 = L('9 FT', [0, 0, 0], 1.3, { color: '#ffd23a' });
  const house = new THREE.Group(); scene.add(house); house.visible = false;
  kit.box(house, [4.5, 4.8, 4], 0xd9c3a5, [0, 0, 0]); const roofM = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.6, 4), kit.mat(0x8c4a3a)); roofM.rotation.y = Math.PI / 4; roofM.position.y = 5.6; roofM.castShadow = true; house.add(roofM);
  for (const [x, y] of [[-1.1, 1.2], [1.1, 1.2], [-1.1, 3.4], [1.1, 3.4]]) kit.box(house, [0.9, 0.9, 0.1], 0x2c3d4e, [x, y, 2.02]);
  const dude = kit.person(scene, [0, 0, 0], 1); dude.visible = false;
  const qMark = L('?', [0, 16, SZ + 2], 9, { color: '#ffd23a' });
  const ballot = new THREE.Group(); ballot.position.set(-8, 0, 4.5); scene.add(ballot); ballot.visible = false;
  kit.box(ballot, [2.4, 2.2, 1.8], 0x2f5d8c, [0, 0, 0]); kit.box(ballot, [1.2, 0.05, 0.2], 0x111111, [0, 2.2, 0]); const lblVote = L('VOTE', [-8, 3.6, 5.6], 1.2);
  const envs = []; for (let n = 0; n < 24; n++) { const e = kit.box(scene, [0.7, 0.05, 0.45], 0xfbfbf6, [0, 0, 0], { center: true, unique: true }); e.visible = false; const a = n * 2.4; e.userData.src = V3(Math.cos(a) * (60 + (n % 5) * 25), 25 + (n % 4) * 8, 30 + Math.abs(Math.sin(a)) * 120); envs.push(e); }
  const podium = new THREE.Group(); podium.position.set(spines[14].userData.x + 1.6, 0, SZ + 3.2); scene.add(podium); podium.visible = false;
  kit.box(podium, [1.2, 1.1, 0.8], 0x7a5132, [0, 0, 0]); const oldBook = kit.box(podium, [1.1, 0.12, 0.8], 0xe8dcc0, [0, 1.1, 0]); kit.box(podium, [1.15, 0.05, 0.85], 0x5a3a22, [0, 1.08, 0]);
  const scanL = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.05), new THREE.MeshBasicMaterial({ color: 0x7dfcff })); scanL.rotation.x = -Math.PI / 2; podium.add(scanL);
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const feathers = []; for (let n = 0; n < 12; n++) { const f = kit.box(scene, [0.12, 0.02, 0.3], 0x8a8f99, [0, 0, 0], { center: true, unique: true }); f.visible = false; feathers.push(f); }
  const gusB = B('Hnnngh!', [0, 0, 0], 1.0), zzz = B('Zzz…', [0, 0, 0], 1.0);
  const tourists = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; tourists.push(p); }
  const flashes = []; for (let n = 0; n < 8; n++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); s.scale.setScalar(1.4); s.visible = false; scene.add(s); flashes.push(s); }
  const title = L('COMMUNITY BOOKSHELF', [0, 0, 0], 3.2), sub = L('Kansas City · 2004', [0, 0, 0], 2.0);
  const nextB = B('Next?', [0, 0, 0], 1.1);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const gusTop = () => { const s = spines[KG]; return V3(s.userData.x, BASE + s.userData.h + 0.02, SZ); };
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(90, 160, 140);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // S1 decks stack (before that: garage already there for the hook)
    decks.forEach((d, k) => { const s = t >= T0(1) && t < T0(2) ? prog(t, T0(1) + 0.2 + k * 0.6, 0.5, ease.back) : 1; d.scale.set(1, Math.max(0.001, s), 1); d.visible = s > 0.01; });
    gcols.forEach(c => (c.scale.y = t >= T0(1) && t < T0(2) ? Math.max(0.001, prog(t, T0(1), 2.4, ease.out)) : 1));
    parked.forEach((c, n) => (c.visible = !(t >= T0(1) && t < T0(1) + 2.6 + (n % 3) * 0.3)));
    // S3 filing cabinet
    cab.visible = t >= T0(3) + 1.6 && t < T0(4); if (cab.visible) cab.scale.set(1, 1, prog(t, T0(3) + 1.6, 0.4, ease.back));
    zzz.position.set(-14, 7.2, 3.4); show(zzz, t, T0(3) + 2.6, T0(4));
    // S4 library glows + small shelf
    libGlow.material.emissiveIntensity = t >= T0(4) && t < T0(6) ? prog(t, T0(4), 0.6) * 1.3 : 0;
    shelf.visible = t >= T0(4) + 1.2 && t < T0(6); if (shelf.visible) kit.popScale(shelf, prog(t, T0(4) + 1.2, 0.5, ease.back));
    // S5 big book slam
    bigBook.visible = t >= T0(5) && t < T0(6) + 0.6; bigBook.position.set(-6, lerp(30, 0, prog(t, T0(5) + 0.1, 0.45, ease.in)), 8); bigBook.rotation.y = 0.3;
    // S6 spines drop in
    spines.forEach((m, n) => { const td = T0(6) + 0.3 + n * 0.12; const k = t < T0(6) ? 0 : prog(t, td, 0.35, ease.in);
      m.visible = t >= td; m.position.y = BASE + m.userData.h / 2 + (1 - k) * 22; m.rotation.z = 0; });
    show(lbl22, t, T0(6) + 3.4, T0(7));
    // S7 dims
    const sk = spines[KS], sx = sk.userData.x, top = BASE + sk.userData.h;
    dimV.visible = t >= T0(7) && t < T0(8); dimH.visible = t >= T0(7) + 1.6 && t < T0(8);
    if (dimV.visible) { dimV.position.set(sx + SW / 2 + 0.5, BASE, SZ + 1.2); kit.growRod(dimV, prog(t, T0(7) + 0.2, 0.6, ease.out) * sk.userData.h); dimV.scale.y = Math.max(0.001, prog(t, T0(7) + 0.2, 0.6, ease.out) * sk.userData.h); }
    if (dimH.visible) { dimH.position.set(sx - SW / 2, top + 0.6, SZ + 1.2); dimH.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(1, 0, 0)); dimH.scale.y = Math.max(0.001, prog(t, T0(7) + 1.6, 0.5, ease.out) * SW); }
    lbl25.position.set(sx + SW / 2 + 2.2, BASE + sk.userData.h / 2, SZ + 1.4); show(lbl25, t, T0(7) + 0.7, T0(8));
    lbl9.position.set(sx, top + 1.7, SZ + 1.4); show(lbl9, t, T0(7) + 2.0, T0(8));
    house.visible = t >= T0(7) + 2.8 && t < T0(8); house.position.set(sx - 6, 0, SZ + 5); if (house.visible) kit.popScale(house, prog(t, T0(7) + 2.8, 0.5, ease.back));
    dude.visible = t >= T0(7) && t < T0(8); dude.position.set(sx, 0, SZ + 2.4);
    // S8 paper spine
    const paperOn = t >= T0(8) && t < T0(9);
    paper.visible = paperOn; spines[KS].visible = spines[KS].visible && !paperOn;
    if (paperOn) { const a = paperG.attributes.position.array, tear = prog(t, T0(8) + 1.3, 0.8, ease.in);
      for (let i = 0; i < a.length; i += 3) { const x = paperBase[i], y = paperBase[i + 1]; const w = (y + SH / 2) / SH;
        a[i] = x + (x > 0 ? tear * 2.5 * w : 0); a[i + 1] = y - (x > 0 ? tear * 3 * w : 0); a[i + 2] = Math.sin(t * 9 + y * 0.9 + x) * 0.6 * w + (x > 0 ? tear * 3 * w : 0); }
      paperG.attributes.position.needsUpdate = true; paperG.computeVertexNormals(); paper.position.set(sx, BASE + SH / 2, SZ + 0.2); }
    xPaper.position.set(sx, BASE + SH / 2, SZ + 2); show(xPaper, t, T0(8) + 1.4, T0(9));
    // S9 layers
    layers.visible = t >= T0(9) && t < T0(10);
    if (layers.visible) { spines[KS].visible = false; const ex = prog(t, T0(9) + 0.3, 1.2, ease.inOut) * (1 - prog(t, T1(9) - 1.2, 1.0, ease.inOut));
      layers.position.set(sx, BASE + SH / 2, SZ); alu.position.set(0, -SH / 2, -ex * 2.4); conc.position.set(0, -SH / 2, 0); mylar.position.set(0, 0, 0.25 + ex * 2.4); }
    lblAlu.position.set(sx - 2.6, BASE + 1.2, SZ - 2.4); lblCon.position.set(sx - 2.6, BASE + 4.2, SZ); lblMy.position.set(sx - 2.6, BASE + 7.2, SZ + 2.6);
    show(lblAlu, t, T0(9) + 1.2, T1(9) - 1.2); show(lblCon, t, T0(9) + 1.8, T1(9) - 1.2); show(lblMy, t, T0(9) + 2.4, T1(9) - 1.2);
    // S10 question mark
    show(qMark, t, T0(10) + 0.3, T0(11) + 0.4);
    // S12 votes
    ballot.visible = t >= T0(11) && t < T0(13); show(lblVote, t, T0(12) + 0.2, T0(13));
    envs.forEach((e, n) => { const u = prog(t, T0(12) + 0.2 + n * 0.11, 1.0, ease.inOut); e.visible = t >= T0(12) && t < T0(13) && u > 0 && u < 1;
      e.position.copy(e.userData.src).lerp(V3(-8, 2.3, 4.5), u); e.position.y += Math.sin(u * Math.PI) * 10; e.rotation.set(t * 4 + n, t * 3, 0); });
    // S13 scan + print
    podium.visible = t >= T0(13) && t < T0(14);
    scanL.position.set(0, 1.2, Math.sin(t * 5) * 0.35);
    blank.visible = t >= T0(12) && t < T0(14);
    const wipe = prog(t, T0(13) + 1.4, 2.4, ease.inOut);
    if (blank.visible) { blank.scale.y = Math.max(0.001, 1 - wipe); blank.position.y = BASE + spines[14].userData.h * (1 - (1 - wipe) / 2); }
    beam.visible = t >= T0(13) + 1.4 && wipe < 1 && t < T0(14); beam.position.set(spines[14].userData.x, BASE + spines[14].userData.h * wipe, SZ + 0.62);
    // S14-S15 Gus on top, tugging
    gus.visible = false; feathers.forEach(f => (f.visible = false));
    const g0 = gusTop();
    if (t >= T0(14) && t < T0(16)) {
      gus.visible = true; const k = prog(t, T0(14), 0.9, ease.out);
      const tug = t >= T0(15) ? Math.sin((t - T0(15)) * 14) : 0;
      gus.position.set(g0.x + lerp(-8, 0, k), g0.y + lerp(6, 0, k), g0.z + lerp(4, 0.15, k) + tug * 0.12); gus.rotation.set(t >= T0(15) ? -0.35 : 0, 0.2, 0); gus.userData.flap(t, k < 0.98 || t >= T0(15));
      spines[KG].position.z = SZ + (t >= T0(15) ? Math.max(0, tug) * 0.06 : 0);
      if (t >= T0(15)) feathers.forEach((f, n) => { const u = ((t - T0(15)) * 0.9 + n / 12) % 1; f.visible = true; f.position.set(g0.x + Math.cos(n * 2.3) * (0.4 + u * 2), g0.y + 0.5 + u * 1.5 - u * u * 3, g0.z + 0.5 + Math.sin(n * 2.3) * u * 1.5); f.rotation.set(t * 5 + n, n, t * 3); });
    } else if (t >= T0(18) - 0.3) { gus.visible = true; const k = prog(t, T0(18) - 0.3, 1.0, ease.out); gus.position.set(g0.x + lerp(6, 0, k), g0.y + lerp(5, 0, k), g0.z + 0.15); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
    gusB.position.set(g0.x + 0.2, g0.y + 1.4, g0.z + 0.4); show(gusB, t, T0(15) + 0.8, T0(16));
    // S16 tourists + flashes
    tourists.forEach((p, n) => { p.visible = t >= T0(16) && t < T0(17); p.position.set(-20 + n * 2.6, Math.abs(Math.sin(t * 6 + n)) * 0.05 * (n % 3 === 0), 16.5 + (n % 2) * 0.8); p.rotation.y = Math.PI; });
    flashes.forEach((s, n) => { const u = ((t - T0(16)) * 1.4 + n * 0.37) % 1; s.visible = t >= T0(16) + 0.5 && t < T0(17) && u < 0.12; s.position.set(-20 + (n * 2) * 2.6, 1.9, 16.2); s.material.opacity = 1 - u / 0.12; });
    nextB.position.set(g0.x + 0.3, g0.y + 1.2, g0.z + 0.3); show(nextB, t, T0(18) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const sxK = -NS * SW / 2 + SW / 2 + KS * SW, sx14 = -NS * SW / 2 + SW / 2 + 14 * SW, sxG = -NS * SW / 2 + SW / 2 + KG * SW;
  dir.add({ t0: 0, orbit: { center: [-10, 0, 2], radius: 34, radius2: 20, height: 3, height2: 7, a0: -1.0, a1: 0.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, -20], radius: 80, radius2: 62, height: 28, height2: 18, a0: 0.9, a1: 0.1, lookY: 4 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-30, 10, 46], look: [0, 6, -2] }, to: { pos: [4, 5, 15], look: [0, 6, -2] }, push: 0, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [-40, 2, 12], look: [-10, 5, 0] }, to: { pos: [-6, 4, 22], look: [-8, 7, -2] }, push: 0, drift: 0.5 })
    .add({ t0: T0(4), from: { pos: [20, 4, 40], look: [55, 8, 0] }, to: { pos: [36, 2.5, 14], look: [46, 1.5, 3] }, push: 0, drift: 0.4 })
    .add({ t0: T0(5), from: { pos: [6, 6, 24], look: [-6, 1, 8] }, to: { pos: [2, 4, 20], look: [-6, 1, 8] }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 52, radius2: 40, height: 6, height2: 12, a0: -1.0, a1: 0.3, lookY: 6 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [sxK + 12, 3, SZ + 16], look: [sxK, 5, SZ] }, to: { pos: [sxK + 4, 6, SZ + 13], look: [sxK - 1, 6, SZ] }, push: 0, drift: 0.5 })
    .add({ t0: T0(8), from: { pos: [sxK - 6, 4, SZ + 12], look: [sxK, 6, SZ] }, to: { pos: [sxK + 2, 6, SZ + 9], look: [sxK, 6, SZ] }, push: 0, drift: 0.4 })
    .add({ t0: T0(9), orbit: { center: [sxK, BASE + 4, SZ], radius: 14, radius2: 11, height: 2, height2: 3, a0: -1.3, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [0, 10, 42], look: [0, 8, -2] }, to: { pos: [0, 12, 34], look: [0, 10, -2] }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 170, radius2: 140, height: 90, height2: 70, a0: 0.6, a1: 0.1, lookY: 10 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [14, 16, 34], look: [-6, 6, 8] }, to: { pos: [-1, 4.5, 14], look: [-8, 2.5, 4.5] }, push: 0, drift: 0.4 })
    .add({ t0: T0(13), from: { pos: [sx14 + 5, 2.6, SZ + 8], look: [sx14 + 1.6, 1.3, SZ + 3.2] }, to: { pos: [sx14 + 6, 5, SZ + 16], look: [sx14, 6, SZ] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [sxG + 6, 13, SZ + 9], look: [sxG, 9.5, SZ] }, to: { pos: [sxG + 3, 11.5, SZ + 6], look: [sxG, 9.8, SZ] }, push: 0, drift: 0.4 })
    .add({ t0: T0(15), orbit: { center: [sxG, BASE + 7.6, SZ], radius: 5.5, radius2: 4.2, height: 1.4, height2: 0.8, a0: -0.7, a1: 0.6, lookY: 0.4 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [-38, 2, 30], look: [-10, 4, 12] }, to: { pos: [-10, 3, 28], look: [0, 7, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 58, radius2: 44, height: 8, height2: 14, a0: 0.8, a1: -0.3, lookY: 6 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [sxG, BASE + 7.6, SZ], radius: 4.5, radius2: 3.4, height: 1.2, height2: 0.8, a0: -0.4, a1: 0.7, lookY: 0.5 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.5); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5) + 0.55, at(/^22/), at(/^25/), at(/^9$/), T0(8) + 1.4, T0(10) + 0.3, T0(11), T0(14) + 0.9, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 1.6, T0(3) + 2.6, T0(4) + 1.2, T0(6) + 3.4, T0(7) + 0.7, T0(7) + 2.0, T0(7) + 2.8, T0(8) + 1.4, T0(9) + 1.2, T0(9) + 1.8, T0(9) + 2.4, T0(10) + 0.3, T0(12) + 0.2, T0(15) + 0.8, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < NS; n += 3) sfx.push({ t: T0(6) + 0.65 + n * 0.12, type: 'thud' });
  sfx.push({ t: T0(5) + 0.55, type: 'thud' }, { t: T0(4), type: 'ding' }, { t: T0(13) + 3.8, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

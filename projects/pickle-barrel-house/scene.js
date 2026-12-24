// Pickle Barrel House, Grand Marais — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  const TWN = V3(110, 0, 0);       // downtown Grand Marais
  const STU = V3(-170, 0, 40);      // cartoonist's studio desk

  // ---------------- ground: woods + lake, town ----------------
  kit.plane(scene, [3000, 3000], 0x8fb36a, [0, -0.02, 0]);
  kit.water(scene, [120, 60], [-10, -0.3, -52]);
  kit.plane(scene, [130, 6], 0xe6d7a6, [-10, 0.0, -20]);
  for (let n = 0; n < 60; n++) { const a = n * 2.399, r = 26 + (n * 13) % 40; const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 + 8; if (z < -16) continue; kit.tree(scene, [x, 0, z], 2.6 + (n % 4) * 0.5); }
  // town
  kit.plane(scene, [140, 12], 0x3b4046, [TWN.x, 0.01, 16]);
  for (let x = TWN.x - 68; x < TWN.x + 70; x += 7) kit.box(scene, [3, 0.02, 0.25], 0xf2c230, [x, 0.02, 16]);
  kit.plane(scene, [26, 22], 0xc9c3b4, [TWN.x, 0.015, 0]);
  const shops = [[-30, 0x9b5a3c, 9], [-19, 0xd8c7a1, 7], [20, 0x6c8fb0, 8], [31, 0xb04a3f, 10], [42, 0xe0d2b0, 7], [-42, 0x7c9a6a, 8]];
  shops.forEach(([dx, c, h]) => { kit.box(scene, [9, h, 9], c, [TWN.x + dx, 0, -2]); kit.box(scene, [9.6, 0.6, 9.6], 0x5a4a3e, [TWN.x + dx, h, -2]); });
  for (let n = 0; n < 10; n++) kit.tree(scene, [TWN.x - 60 + n * 13, 0, -22 - (n % 2) * 5], 3);
  const townCars = [0, 1, 2].map(n => kit.car(scene, [TWN.x - 40 + n * 30, 0, n % 2 ? 14 : 18], [0xd9473a, 0x3a7bd5, 0xf2c230][n], n % 2 ? Math.PI : 0));

  // ---------------- studio desk (S0-S1) ----------------
  const studio = new THREE.Group(); studio.position.copy(STU); scene.add(studio);
  kit.box(studio, [12, 0.5, 7], 0x8b5a2b, [0, 3, 0]);
  kit.box(studio, [40, 18, 1], 0xe9dcc0, [0, 0, -7]); kit.box(studio, [1, 18, 30], 0xd8c9a8, [-16, 0, 6]); kit.box(studio, [1, 18, 30], 0xd8c9a8, [16, 0, 6]); kit.plane(studio, [40, 30], 0xa07a52, [0, 0.03, 6]);
  kit.box(studio, [6, 4, 0.2], 0x9fc8ea, [9, 8, -6.4]);
  for (const [x, z] of [[-5.6, -3], [5.6, -3], [-5.6, 3], [5.6, 3]]) kit.box(studio, [0.4, 3, 0.4], 0x6b4220, [x, 0, z]);
  const paper = kit.box(studio, [7, 0.05, 4.6], 0xfffaf0, [-0.6, 3.5, 0.6]);
  kit.rod(studio, V3(4.6, 3.5, -2.4), V3(4.6, 7.2, -2.4), 0.12, 0x333a40);
  kit.rod(studio, V3(4.6, 7.2, -2.4), V3(2.6, 7.6, -1.2), 0.12, 0x333a40);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.2, 16, 1, true), kit.mat(0x2f6b4f)); shade.position.set(2.4, 7.3, -1.0); studio.add(shade);
  const pencil = kit.box(studio, [0.12, 0.12, 2.4], 0xf2c230, [2.2, 3.6, 1.6]); pencil.rotation.y = 0.6;
  // newspaper ad board (S1)
  const adC = document.createElement('canvas'); adC.width = 512; adC.height = 640; const ag = adC.getContext('2d');
  ag.fillStyle = '#f3ecd8'; ag.fillRect(0, 0, 512, 640); ag.fillStyle = '#2b2b2b'; ag.font = '900 64px sans-serif'; ag.textAlign = 'center';
  ag.fillText('PICKLES!', 256, 90); ag.font = '700 34px sans-serif'; ag.fillText('as served to the', 256, 560); ag.fillText('tiny people', 256, 604);
  ag.fillStyle = '#3f7a32'; ag.fillRect(176, 170, 160, 300); ag.fillStyle = '#c9a24a'; ag.fillRect(166, 140, 180, 40);
  for (let k = 0; k < 6; k++) { ag.fillStyle = '#6fa04a'; ag.beginPath(); ag.ellipse(212 + (k % 3) * 44, 230 + Math.floor(k / 3) * 120, 16, 50, 0, 0, Math.PI * 2); ag.fill(); }
  for (let k = 0; k < 5; k++) { ag.fillStyle = '#2b2b2b'; const x = 70 + k * 92 * (k > 1 ? 1.15 : 1); ag.beginPath(); ag.arc(x > 170 && x < 340 ? x + 200 : x, 500, 10, 0, 7); ag.fill(); ag.fillRect((x > 170 && x < 340 ? x + 200 : x) - 6, 510, 12, 26); }
  const adT = new THREE.CanvasTexture(adC); adT.colorSpace = THREE.SRGBColorSpace;
  const ad = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.MeshBasicMaterial({ map: adT })); ad.position.set(-3.4, 6.2, -2.2); ad.rotation.x = -0.12; studio.add(ad); ad.visible = false;
  const easel = kit.box(studio, [0.2, 3, 0.2], 0x6b4220, [-3.4, 3.5, -2.6]);

  // ---------------- barrel builder ----------------
  const plankC = document.createElement('canvas'); plankC.width = 512; plankC.height = 64; const pg = plankC.getContext('2d');
  for (let k = 0; k < 16; k++) { pg.fillStyle = ['#b98552', '#a8743f', '#c4925e', '#ad7a48'][k % 4]; pg.fillRect(k * 32, 0, 32, 64); pg.fillStyle = 'rgba(60,35,15,0.6)'; pg.fillRect(k * 32, 0, 2, 64); }
  const plankT = new THREE.CanvasTexture(plankC); plankT.colorSpace = THREE.SRGBColorSpace; plankT.wrapS = THREE.RepeatWrapping; plankT.repeat.set(2, 1);
  const prof = (R, H, y) => R * (0.86 + 0.14 * Math.sin(Math.PI * y / H));
  function makeBarrel(parent, R, H, opts = {}) {
    const g = new THREE.Group(); parent.add(g);
    const pts = []; for (let k = 0; k <= 16; k++) { const y = H * k / 16; pts.push(new THREE.Vector2(prof(R, H, y), y)); }
    const m = new THREE.MeshStandardMaterial({ map: plankT, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 1 });
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m); body.castShadow = true; body.receiveShadow = true; g.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(prof(R, H, H) - 0.05, prof(R, H, H) - 0.05, 0.3, 40), kit.mat(0x8a5a30)); lid.position.y = H - 0.5; lid.castShadow = true; g.add(lid);
    const hoops = (opts.hoops || [0.08, 0.3, 0.7, 0.92]).map(f => { const y = H * f; const h = new THREE.Mesh(new THREE.TorusGeometry(prof(R, H, y) + 0.013 * R, 0.035 * R, 8, 48), kit.mat(0x3a3f45)); h.rotation.x = Math.PI / 2; h.position.y = y; g.add(h); return h; });
    g.userData = { body, mat: m, lid, hoops, R, H }; return g;
  }
  const R1 = 4.6, H1 = 16, R2 = 2.8, H2 = 8.5;
  const house = new THREE.Group(); scene.add(house); house.visible = false;
  const big = makeBarrel(house, R1, H1);
  // door + windows on the big barrel (front = +z)
  const onWall = (g, R, H, ang, y, w, h, color, d = 0.2) => { const r = prof(R, H, y + h / 2) + 0.05; const o = kit.box(g, [w, h, d], color, [Math.sin(ang) * r, y, Math.cos(ang) * r]); o.rotation.y = ang; return o; };
  const door = onWall(big, R1, H1, 0, 0, 2.2, 4.6, 0x5a3a1e, 0.3);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), kit.mat(0xd9b44a)); knob.position.set(0.7, 2.3, prof(R1, H1, 2.3) + 0.26); big.add(knob);
  const winM = new THREE.MeshStandardMaterial({ color: 0x6f9ab4, emissive: 0xffd48a, emissiveIntensity: 0 });
  const wins = [];
  for (const [ang, y] of [[0.9, 2.2], [-0.9, 2.2], [0, 8.7], [0.95, 8.7], [-0.95, 8.7], [1.9, 8.7], [-1.9, 8.7]]) { const w = onWall(big, R1, H1, ang, y, 1.5, 1.8, 0xffffff, 0.15); w.material = winM; wins.push(w);
    const fr = onWall(big, R1, H1, ang, y + 0.8, 1.7, 0.16, 0xf4efe2, 0.22); }
  // interior (cutaway S6-S7)
  const inside = new THREE.Group(); big.add(inside); inside.visible = false;
  const floor2 = new THREE.Mesh(new THREE.CylinderGeometry(prof(R1, H1, 8) - 0.2, prof(R1, H1, 8) - 0.2, 0.3, 32), kit.mat(0xd9b07a)); floor2.position.y = 8; inside.add(floor2);
  for (let k = 0; k < 8; k++) kit.box(inside, [1.6, 0.18, 0.7], 0x7a4c26, [-2.2 + k * 0.32, k * 1.0, -2.2 + k * 0.1]);
  const bed = kit.box(inside, [3.2, 0.8, 1.8], 0xd95a4a, [0.6, 8.2, -1.6]); kit.box(inside, [0.8, 0.5, 1.6], 0xffffff, [-0.6, 9.0, -1.6]);
  const sofa = kit.box(inside, [3, 1.1, 1.3], 0x4a7bb0, [0.8, 0.2, -2.6]); const tbl = kit.box(inside, [1.4, 1.0, 1.4], 0x8b5a2b, [1.2, 0.2, 0.6]);
  const stove = kit.box(scene, [2.4, 2.4, 2.4], 0x2f3438, [0, 0, 0], { unique: true }); stove.visible = false;
  const stovePipe = kit.box(stove, [0.5, 3, 0.5], 0x2f3438, [0.6, 2.4, -0.6]);
  // small kitchen barrel out back (-z)
  const KB = V3(0, 0, -9.6);
  const small = makeBarrel(house, R2, H2, { hoops: [0.12, 0.5, 0.88] }); small.position.copy(KB);
  onWall(small, R2, H2, 1.2, 2.2, 1.2, 1.4, 0xcfe6f0, 0.15).material = winM;
  const chim = kit.box(small, [0.7, 2.6, 0.7], 0x8a3a2a, [1.0, H2 - 0.5, -0.6]);
  const smoke = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); smoke.push(m); }
  const pantry = new THREE.Group(); house.add(pantry); pantry.position.set(0, 0, -5.4);
  kit.box(pantry, [3.2, 5.2, 3.4], 0xb98552, [0, 0, 0]); kit.box(pantry, [3.8, 0.4, 3.8], 0x6b4220, [0, 5.2, 0]);
  // flying staves for the build (S5)
  const staves = []; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; const s = kit.box(scene, [1.0, H1, 0.35], k % 2 ? 0xb98552 : 0xa8743f, [0, 0, 0], { center: true }); s.userData.a = a; s.visible = false; staves.push(s); }
  // mini barrel on the desk (cartoon)
  const mini = makeBarrel(studio, R1 * 0.12, H1 * 0.12); mini.position.set(-0.4, 3.55, 0.8);
  const tinyPeople = []; for (let n = 0; n < 6; n++) { const p = kit.person(studio, [0, 3.55, 0], 0.16); tinyPeople.push(p); }

  // ---------------- log cabin (S2-S4) ----------------
  const cabin = new THREE.Group(); scene.add(cabin); cabin.visible = false;
  for (let k = 0; k < 9; k++) for (const [len, x, z, ry] of [[10, 0, 3.6, 0], [10, 0, -3.6, 0], [7.6, 4.6, 0, Math.PI / 2], [7.6, -4.6, 0, Math.PI / 2]]) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, len, 10), kit.mat(0x8a5a32)); lg.rotation.z = Math.PI / 2; lg.rotation.y = ry; lg.position.set(x, 0.42 + k * 0.78 + (ry ? 0.39 : 0), z); lg.castShadow = true; cabin.add(lg); }
  const rs = new THREE.Shape(); rs.moveTo(-4.6, 0); rs.lineTo(4.6, 0); rs.lineTo(0, 3.6); rs.lineTo(-4.6, 0);
  const cRoof = new THREE.Mesh(new THREE.ExtrudeGeometry(rs, { depth: 11.4, bevelEnabled: false }), kit.mat(0x5a3a28)); cRoof.rotation.y = Math.PI / 2; cRoof.position.set(-5.7, 7.3, 0); cRoof.castShadow = true; cabin.add(cRoof);
  kit.box(cabin, [1.8, 3.6, 0.3], 0x3a2416, [0, 0, 3.9]);
  const boringL = L('BORING', [0, 13, 4], 3, { color: '#a8b4bf' });
  const fans = []; for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; fans.push(p); }
  const qs = [0, 1, 2].map(n => L('?', [0, 0, 0], 2.6, { color: '#ffd23a' }));
  const whereL = L('WHERE DO THEY LIVE?', [0, 14, 6], 1.9, { color: '#ffd23a' });

  // ---------------- labels / props ----------------
  const barH = kit.box(scene, [0.35, 1, 0.35], 0xffd23a, [6.8, 0, 2], { unique: true });
  const lbl16 = L('16 FT', [9.2, 17.6, 2], 2.4), lbl2F = L('2 FLOORS', [0, 21, 3], 2.2, { color: '#9fe3ff' });
  const xL = L('NO ROOM!', [0, 7, 7], 2.0, { color: '#ff6a4a' });
  const kitchenL = L('KITCHEN', [0, 13.5, -11], 2.2, { color: '#ffd23a' }), pantryL = L('PANTRY', [4.5, 8.4, -5.4], 1.8, { color: '#9fe3ff' });
  const lbl1926 = L('1926', [0, 22, 3], 4.2), lbl1936 = L('1936', [0, 0, 0], 4.2);
  const trailer = new THREE.Group(); scene.add(trailer); trailer.visible = false;
  kit.box(trailer, [16, 0.8, 22], 0x40464f, [0, 0.5, -4]); for (const x of [-7, 7]) for (const z of [-12, -8, 2, 5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 14), kit.mat(0x1b1b1b)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.8, z); trailer.add(w); }
  kit.box(trailer, [5, 4, 4], 0xd9473a, [0, 0.5, 9.4]);
  const iconIce = new THREE.Group(), iconMap = new THREE.Group(), iconGift = new THREE.Group();
  { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 14), kit.mat(0xd9a45a)); c.rotation.x = Math.PI; iconIce.add(c); const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), kit.mat(0xf6b6c8)); s1.position.y = 1.5; iconIce.add(s1); const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), kit.mat(0xfff1d6)); s2.position.y = 2.6; iconIce.add(s2); }
  { for (let k = 0; k < 3; k++) { const p = kit.box(iconMap, [1.0, 2.6, 0.08], [0x9fd6a0, 0xf3ecd8, 0x9fc8ea][k], [-1 + k, 0, 0], { center: true }); p.rotation.y = (k % 2 ? -0.3 : 0.3); } kit.box(iconMap, [0.3, 0.3, 0.1], 0xd9473a, [0.1, 0.4, 0.1], { center: true }); }
  { kit.box(iconGift, [2.2, 2.0, 2.2], 0xd9473a, [0, -1, 0]); kit.box(iconGift, [2.3, 2.05, 0.4], 0xf2c230, [0, -1.02, 0]); kit.box(iconGift, [0.4, 2.05, 2.3], 0xf2c230, [0, -1.02, 0]); }
  const icons = [iconIce, iconMap, iconGift]; icons.forEach(g => { g.visible = false; scene.add(g); });
  const iceL = L('ICE CREAM', [0, 0, 0], 1.5), mapL = L('MAPS', [0, 0, 0], 1.5), giftL = L('GIFTS', [0, 0, 0], 1.5); const iconL = [iceL, mapL, giftL];
  const sparks = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: n % 2 ? 0xffe27a : 0xffffff })); m.visible = false; scene.add(m); sparks.push(m); }
  const museumSign = new THREE.Group(); scene.add(museumSign); museumSign.visible = false;
  const msC = document.createElement('canvas'); msC.width = 512; msC.height = 128; const mg = msC.getContext('2d'); mg.fillStyle = '#2f5d3f'; mg.fillRect(0, 0, 512, 128); mg.strokeStyle = '#f2c230'; mg.lineWidth = 8; mg.strokeRect(8, 8, 496, 112); mg.fillStyle = '#fff6d8'; mg.font = '900 72px sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText('MUSEUM', 256, 68);
  const msT = new THREE.CanvasTexture(msC); msT.colorSpace = THREE.SRGBColorSpace;
  kit.box(museumSign, [0.3, 3.6, 0.3], 0x5a3a1e, [-2.4, 0, 0]); kit.box(museumSign, [0.3, 3.6, 0.3], 0x5a3a1e, [2.4, 0, 0]);
  const msP = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshBasicMaterial({ map: msT, side: THREE.DoubleSide })); msP.position.y = 3.9; museumSign.add(msP);
  const regL = L('★ NATIONAL REGISTER', [0, 0, 0], 2.0, { color: '#ffd23a' });
  const visitors = new THREE.Group(); scene.add(visitors); kit.crowd(visitors, 14, [TWN.x - 12, 6, TWN.x + 12, 12], 0, 5); visitors.visible = false;
  // Gus + bubbles
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const knockB = B('Hello? Tiny people?', [0, 0, 0], 1.0), pickB = B('A pickle!!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.6);
  const knockL = L('KNOCK KNOCK', [0, 0, 0], 1.3, { color: '#ffd23a' });
  const pickle = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 6, 12), kit.mat(0x5f9a3c)); pickle.visible = false; scene.add(pickle);
  const hearts = [0, 1, 2].map(() => L('♥', [0, 0, 0], 0.9, { color: '#ff6a8a' }));
  const title = L('PICKLE BARREL HOUSE', [0, 0, 0], 3.0), sub = L('Grand Marais, Michigan · 1926', [0, 0, 0], 1.7);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const tMove0 = T0(10) + D(10) * 0.42, tMove1 = T0(11) - 0.2;
  const housePos = t => { if (t < tMove0) return V3(0, 0, 0); if (t >= tMove1) return TWN.clone();
    const u = prog(t, tMove0, tMove1 - tMove0); const p = V3(0, 1.3, 0);
    if (u < 0.15) p.z = lerp(0, 16, u / 0.15); else if (u < 0.85) { p.z = 16; p.x = lerp(0, TWN.x, (u - 0.15) / 0.7); } else { p.x = TWN.x; p.z = lerp(16, 0, (u - 0.85) / 0.15); } return p; };
  on(t => {
    const hp = housePos(t);
    sun.target.position.set(hp.x, 0, 0); sun.position.set(hp.x - 50, 110, 90);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // studio
    ad.visible = t >= T0(1) + 0.2; if (ad.visible && t < T0(2)) pop(ad, t, T0(1) + 0.2, 0.6);
    tinyPeople.forEach((p, n) => { const a = t * 0.9 + n * 1.05; p.position.set(-0.4 + Math.cos(a) * 1.4, 3.55 + Math.abs(Math.sin(t * 6 + n)) * 0.08, 0.8 + Math.sin(a) * 1.0); p.rotation.y = -a; });
    // cabin
    cabin.visible = t >= T0(2) && t < T0(4) + 1.0; if (cabin.visible) { const up = prog(t, T0(2) + 0.1, 0.7, ease.back), dn = prog(t, T0(4) + 0.6, 0.4, ease.in); cabin.scale.setScalar(Math.max(0.01, up * (1 - dn))); }
    show(boringL, t, T0(3) + 0.2, T0(4) + 0.4);
    fans.forEach((p, n) => { p.visible = t >= T0(4) && t < T0(6); if (!p.visible) return; const a = -1.1 + n * 0.32; const r = 13 - Math.min(2, (t - T0(4)) * 0.8); p.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); p.rotation.y = a + Math.PI; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.25; });
    qs.forEach((q, n) => { q.position.copy(fans[n * 3].position).add(V3(0, 3.2, 0)); show(q, t, T0(4) + 0.4 + n * 0.3, T0(5)); });
    show(whereL, t, T0(4) + 1.1, T0(5) + 0.4);
    // staves rise + hoops (S5)
    const tB = T0(5) + 0.3, tB1 = T0(5) + D(5) * 0.6;
    staves.forEach((s, k) => { const st = tB + k / 28 * (tB1 - tB - 0.6); s.visible = t >= st && t < tB1 + 0.1; if (!s.visible) return; const u = prog(t, st, 0.5, ease.out); const a = s.userData.a, r = prof(R1, H1, 8);
      s.position.set(Math.sin(a) * r, H1 / 2 - (1 - u) * (H1 + 1), Math.cos(a) * r); s.rotation.set(0, a, 0); });
    house.visible = t >= tB1; house.position.copy(hp);
    big.userData.hoops.forEach((h, n) => { const k = prog(t, tB1 + 0.1 + n * 0.25, 0.5, ease.out); const yy = H1 * [0.08, 0.3, 0.7, 0.92][n]; h.position.y = lerp(H1 + 10, yy, k); h.visible = t >= tB1 + 0.1 + n * 0.25; });
    big.userData.lid.visible = t >= tB1 + 1.2; if (big.userData.lid.visible) big.userData.lid.position.y = H1 - 0.5 + (1 - prog(t, tB1 + 1.2, 0.5, ease.out)) * 8;
    const win = t >= tB1 + 1.4; wins.forEach(w => w.visible = win); door.visible = knob.visible = win;
    // cutaway (S6-S7)
    const cut = t >= T0(6) + 1.0 && t < T0(8) + 0.4 ? 1 : 0; const cutK = cut ? Math.min(prog(t, T0(6) + 1.0, 0.5), 1 - prog(t, T0(8), 0.4)) : 0;
    big.userData.mat.opacity = 1 - 0.7 * cutK; big.userData.mat.depthWrite = cutK < 0.05; big.userData.body.castShadow = cutK < 0.05;
    inside.visible = cutK > 0.02; if (inside.visible) { floor2.material.transparent = false; }
    const bk = t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.2, 1.0, ease.out) : 0; barH.visible = bk > 0.01; barH.scale.set(1, Math.max(0.01, bk * H1), 1); barH.position.copy(hp).add(V3(6.8, 0, 2));
    show(lbl16, t, T0(6) + 0.8, T0(7)); show(lbl2F, t, T0(6) + 1.6, T0(7));
    stove.visible = t >= T0(7) + 0.4 && t < T0(8) + 0.2; if (stove.visible) { const k = prog(t, T0(7) + 0.4, 1.0, ease.out); stove.position.set(lerp(0, 1.6, k) + (t > T0(7) + 1.5 ? Math.sin(t * 30) * 0.12 : 0), 0, lerp(9, 2.2, k)); stove.material.color.setHex(t > T0(7) + 1.5 ? 0x9a3a2a : 0x2f3438); }
    show(xL, t, T0(7) + 1.6, T0(8) + 0.2);
    // kitchen barrel (S8) + pantry (S9)
    small.visible = t >= T0(8) + 0.3; if (small.visible && t < T0(9)) pop(small, t, T0(8) + 0.3, 0.7);
    pantry.visible = t >= T0(9) + 0.4; if (pantry.visible && t < T0(10)) { const k = prog(t, T0(9) + 0.4, 0.6, ease.back); pantry.scale.set(1, 1, Math.max(0.01, k)); }
    smoke.forEach((m, n) => { const u = ((t - T0(8) - 1.0) * 0.5 + n / 6) % 1; m.visible = t > T0(8) + 1.0 && t < T0(10) + 1; if (!m.visible) return; m.position.copy(hp).add(KB).add(V3(1.0 - u * 1.5, H2 + 2.2 + u * 5, -0.6)); m.scale.setScalar(0.6 + u * 1.4); m.material.opacity = 0.7 * (1 - u); });
    show(kitchenL, t, T0(8) + 0.8, T0(9)); show(pantryL, t, T0(9) + 0.8, T0(10));
    // 1926 / move / 1936
    show(lbl1926, t, T0(10) + 0.1, tMove0 + 0.3);
    trailer.visible = t >= tMove0 - 0.3 && t < tMove1 + 0.2; if (trailer.visible) trailer.position.copy(hp).setY(0);
    show(lbl1936, t, tMove0 + 0.5, T0(11)); lbl1936.position.copy(hp).add(V3(0, 22, 3));
    house.rotation.z = t >= tMove0 && t < tMove1 ? Math.sin(t * 5) * 0.015 : 0;
    // town life icons (S11)
    icons.forEach((g, n) => { const a = T0(11) + 0.4 + n * D(11) * 0.26; show(g, t, a, T0(12)); g.position.copy(TWN).add(V3(-7 + n * 7, 19.5 + Math.sin(t * 2 + n) * 0.3, 4)); g.rotation.y = t * 1.2; show(iconL[n], t, a + 0.2, T0(12)); iconL[n].position.copy(TWN).add(V3(-7 + n * 7, 16.6, 4)); });
    // pickle (S14)
    pickle.visible = t >= T0(14) + 0.3 && t < T0(15); if (pickle.visible) { const k = prog(t, T0(14) + 0.3, 0.8, ease.out); pickle.position.copy(TWN).add(V3(lerp(0, 0.8, k), 2.4 + Math.sin(k * Math.PI) * 2.0 - k * 0.6, lerp(4.9, 7.6, k))); pickle.rotation.set(0.3, t * 2, k * 1.3); }
    // finale
    sparks.forEach((m, n) => { const u = ((t - T0(15)) * 0.6 + n / 24) % 1; m.visible = t >= T0(15) && t < T0(16) + 0.4; if (!m.visible) return; const a = n * 2.399 + t * 0.6; const r = 6 + (n % 3) * 1.4; m.position.copy(TWN).add(V3(Math.cos(a) * r, 1 + u * 18, Math.sin(a) * r)); m.rotation.y = t * 4; m.scale.setScalar(1 - u * 0.6); });
    museumSign.visible = t >= T0(15) + 1.0; museumSign.position.copy(TWN).add(V3(6.4, 0, 8)); museumSign.rotation.y = -0.3; if (t < T0(16)) pop(museumSign, t, T0(15) + 1.0, 0.6);
    show(regL, t, T0(15) + D(15) * 0.55, T0(16)); regL.position.copy(TWN).add(V3(0, 21, 3));
    visitors.visible = t >= T0(15) + 0.6;
    winM.emissiveIntensity = t >= T0(16) ? 0.9 * prog(t, T0(16), 1.5) : 0;
    // Gus
    gus.visible = false;
    if (t < T0(2)) { gus.visible = true; gus.position.copy(STU).add(V3(3.4, 3.55, 1.2)); gus.rotation.set(0, -0.5, 0); gus.userData.flap(t, false); gus.position.y += Math.abs(Math.sin(t * 4)) * 0.05; }
    else if (t >= T0(12) && t < T0(15)) { gus.visible = true; const k = prog(t, T0(12), 1.6, ease.inOut);
      gus.position.copy(TWN).add(V3(lerp(6, 0.5, k), 0, lerp(11, 6.4, k))); gus.position.y += Math.abs(Math.sin(t * 9)) * 0.15 * (k < 1); gus.rotation.set(0, Math.PI + lerp(-0.6, -0.1, k), 0); gus.userData.flap(t, false);
      if (t >= T0(13) && t < T0(14)) gus.rotation.x = Math.max(0, Math.sin(t * 16)) * 0.35;
      if (t >= T0(14)) { gus.rotation.y = 0.4; gus.position.y += Math.abs(Math.sin(t * 7)) * 0.3; } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); const top = TWN.clone().add(V3(0, H1 - 0.3, 0)); gus.position.copy(top).add(V3(lerp(-7, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
    knockB.position.copy(gus.position).add(V3(0.6, 2.4, 0.4)); show(knockB, t, T0(13) + 0.9, T0(14));
    knockL.position.copy(TWN).add(V3(-1.4, 4.6, 5.2)); show(knockL, t, T0(13) + 0.2, T0(13) + 1.6);
    pickB.position.copy(gus.position).add(V3(0.6, 2.4, 0.4)); show(pickB, t, T0(14) + 1.2, T0(15));
    hearts.forEach((h, n) => { const u = ((t - T0(14) - 1.4) * 0.8 + n / 3) % 1; h.visible = t > T0(14) + 1.4 && t < T0(15); h.position.copy(gus.position).add(V3(-0.8 + n * 0.8, 1.2 + u * 1.6, 0.3)); });
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const s = STU;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [s.x + 1.2, 3.5, s.z + 0.8], radius: 6, radius2: 11, height: 1.6, height2: 4.2, a0: -1.6, a1: 1.5, lookY: 0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [s.x - 3.4, 3.5, s.z - 2.2], radius: 12, radius2: 7.5, height: 3.5, height2: 3.0, a0: 1.2, a1: -0.4, lookY: 2.6 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [-4, 0, -6], radius: 46, radius2: 30, height: 10, height2: 7, a0: 0.9, a1: -0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-6, 4, 26], look: [0, 4, 0] }, to: { pos: [4, 5, 15], look: [0, 5, 0] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 26, radius2: 20, height: 8, height2: 11, a0: -0.9, a1: 0.7, lookY: 5 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 32, radius2: 26, height: 6, height2: 13, a0: 1.3, a1: -0.6, lookY: 8 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [1, 0, 0], radius: 32, radius2: 24, height: 7, height2: 10, a0: -0.2, a1: 0.9, lookY: 9 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 1], radius: 22, radius2: 16, height: 9, height2: 7, a0: 0.9, a1: -0.4, lookY: 3 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, -6], radius: 30, radius2: 24, height: 10, height2: 8, a0: 2.0, a1: 3.0, lookY: 5 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, -5], radius: 22, radius2: 17, height: 8, height2: 6, a0: 1.0, a1: 2.0, lookY: 4 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [-20, 18, 46], look: [0, 7, 0] }, to: { pos: [TWN.x + 20, 16, 52], look: [TWN.x, 7, 6] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(11), orbit: { center: [TWN.x, 0, 2], radius: 42, radius2: 30, height: 10, height2: 14, a0: -0.8, a1: 0.6, lookY: 11 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [TWN.x + 12, 6, 24], look: [TWN.x + 1, 2, 6] }, to: { pos: [TWN.x + 5, 3, 14], look: [TWN.x + 0.5, 1.5, 6] }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [TWN.x + 0.3, 0, 6], radius: 6, radius2: 4.4, height: 2.4, height2: 1.8, a0: 1.3, a1: 0.5, lookY: 1.6 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [TWN.x + 0.5, 0, 6.6], radius: 7, radius2: 5, height: 2.0, height2: 2.6, a0: -0.2, a1: 0.8, lookY: 1.8 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [TWN.x, 0, 2], radius: 40, radius2: 28, height: 10, height2: 16, a0: -1.2, a1: 0.5, lookY: 8 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [TWN.x, 0, 0], radius: 40, radius2: 32, height: 6, height2: 9, a0: 0.8, a1: -0.4, lookY: 9 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [TWN.x, H1, 0], radius: 8, radius2: 5.5, height: 2.4, height2: 1.4, a0: 0.0, a1: 2.6, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 0.2, T0(2) + 0.1, T0(3) + 0.2, T0(5) + D(5) * 0.6, T0(6) + 0.8, T0(7) + 1.6, T0(8) + 0.3, at(/^1926/), at(/^1936/), T0(14) + 0.3, T0(15) + 1.0, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(3) + 0.2, T0(4) + 0.4, T0(4) + 1.1, T0(6) + 0.8, T0(6) + 1.6, T0(8) + 0.3, T0(8) + 0.8, T0(9) + 0.8, T0(10) + 0.1, tMove0 + 0.5, T0(11) + 0.4, T0(11) + 0.4 + D(11) * 0.26, T0(11) + 0.4 + D(11) * 0.52, T0(13) + 0.9, T0(14) + 0.3, T0(14) + 1.2, T0(15) + 1.0, T0(15) + D(15) * 0.55, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 4; k++) sfx.push({ t: T0(5) + D(5) * 0.6 + 0.4 + k * 0.25, type: 'thud' });
  sfx.push({ t: T0(7) + 1.6, type: 'thud' }, { t: T0(13) + 0.3, type: 'thud' }, { t: T0(13) + 0.6, type: 'thud' }, { t: T0(14) + 1.2, type: 'ding' }, { t: T0(15) + D(15) * 0.55, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

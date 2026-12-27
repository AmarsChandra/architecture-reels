// Wigwam Motel (Wigwam Village No. 6), Holbrook — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 66; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- Arizona desert + Route 66 ----------------
  kit.plane(scene, [3000, 3000], 0xe0bd86, [0, -0.03, 0]);
  kit.plane(scene, [56, 44], 0xd2c3a4, [0, -0.01, -2]);
  const RZ = 30;
  kit.plane(scene, [900, 11], 0x4e5257, [0, 0.0, RZ]);
  for (let x = -440; x < 440; x += 7) kit.box(scene, [3.2, 0.03, 0.25], 0xf2d23a, [x, 0.01, RZ]);
  { const s = kit.label(scene, '66', [-22, 0.05, RZ], 3.0, { color: '#ffffff' }); s.renderOrder = 0; s.visible = false; }
  // mesas on the horizon
  const MCOL = [0xc0653e, 0xb2583a, 0xcf7a4a];
  for (let n = 0; n < 16; n++) { const a = -1.4 + n * 0.19 + rnd() * 0.06, r = 170 + rnd() * 60; const w = 18 + rnd() * 30, h = 12 + rnd() * 16;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.7, w, h, 7), kit.mat(MCOL[n % 3])); m.position.set(Math.sin(a) * r, h / 2 - 0.5, -Math.cos(a) * r); m.scale.z = 0.6; scene.add(m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.74, w * 0.7, 1.4, 7), kit.mat(0x9a4a2e)); cap.position.set(m.position.x, h - 0.2, m.position.z); cap.scale.z = 0.6; scene.add(cap); }
  // cacti, scrub, pebbles
  const cactus = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const cm = kit.mat(0x4f8a4a);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, h, 8), cm); tr.position.y = h / 2; g.add(tr);
    for (const s of [-1, 1]) { const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.1, 8), cm); a1.rotation.z = Math.PI / 2; a1.position.set(s * 0.8, h * 0.45, 0); g.add(a1); const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, h * 0.4, 8), cm); a2.position.set(s * 1.3, h * 0.45 + h * 0.2, 0); g.add(a2); }
    return g; };
  const cacti = []; for (const [x, z, h] of [[-30, 20, 4], [32, 22, 5], [-40, -12, 4.5], [42, -6, 4], [-26, -30, 5], [28, -32, 4], [-60, 40, 5], [64, 42, 4.5], [-52, 10, 4], [56, 12, 5]]) cacti.push(cactus(x, z, h));
  { const tg = new THREE.ConeGeometry(0.28, 0.6, 5), pg = new THREE.CircleGeometry(1.0, 6), rg = new THREE.DodecahedronGeometry(0.3);
    const tm = [kit.mat(0x8a9a4a), kit.mat(0xa8a050), kit.mat(0x6f7f3e)], pm = [new THREE.MeshStandardMaterial({ color: 0xd4ae78 }), new THREE.MeshStandardMaterial({ color: 0xc9a06a }), new THREE.MeshStandardMaterial({ color: 0xe8c896 })], rm = kit.mat(0xa0705a);
    for (let n = 0; n < 1600; n++) { const x = (rnd() - 0.5) * 160, z = -70 + rnd() * 130; if (Math.abs(z - RZ) < 7 || (Math.abs(x) < 26 && Math.abs(z + 2) < 21)) continue;
      const m = new THREE.Mesh(n % 4 === 0 ? rg : tg, n % 4 === 0 ? rm : tm[n % 3]); m.position.set(x, 0.25, z); m.scale.setScalar(0.6 + rnd()); m.rotation.y = rnd() * 6; scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.5); scene.add(q); } } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 34 + (n % 3) * 7, -100 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], [0x3f8fc4, 0xe8455a, 0xf2c33a, 0x2f6b4f, 0xb05ad6][n % 5], 0); c.userData.n = n; cars.push(c); }

  // ---------------- roadside sign (Gus perch) ----------------
  const SIGN = V3(14, 0, 23.5);
  kit.box(scene, [0.4, 8, 0.4], 0x555555, [SIGN.x - 2.6, 0, SIGN.z]); kit.box(scene, [0.4, 8, 0.4], 0x555555, [SIGN.x + 2.6, 0, SIGN.z]);
  kit.box(scene, [7, 2.6, 0.4], 0x1f3a6a, [SIGN.x, 7.6, SIGN.z]);
  const neonMat = new THREE.MeshStandardMaterial({ color: 0xff4a5a, emissive: 0xff2a3a, emissiveIntensity: 0.2 });
  { const r = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.2, 0.5), neonMat); r.position.set(SIGN.x, 10.3, SIGN.z); scene.add(r); const r2 = r.clone(); r2.position.y = 7.5; scene.add(r2); }
  { const s = kit.label(scene, 'MOTEL', [SIGN.x, 8.9, SIGN.z + 0.7], 1.3, { color: '#ff6a7a' }); s.renderOrder = 0; }
  const GUSSIGN = V3(SIGN.x + 1.6, 10.42, SIGN.z);

  // ---------------- plain boxy motel (S1-S4) + clones ----------------
  const mkPlain = () => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const x = -13.5 + k * 5.4; kit.box(g, [5.2, 3.4, 6], 0xece4d0, [x, 0, 0]); kit.box(g, [5.4, 0.3, 6.4], 0x9a7a5a, [x, 3.4, 0]); kit.box(g, [1.2, 2.2, 0.1], 0x6b4a2e, [x - 1.2, 0, 3.02]); kit.box(g, [1.4, 1.0, 0.1], 0x2b3a4a, [x + 1.2, 1.3, 3.02]); } return g; };
  const plain = mkPlain(); plain.position.set(0, 0, 2); scene.add(plain); plain.visible = false;
  const clones = [-80, -48, 48, 80].map(x => { const g = mkPlain(); g.position.set(x, 0, 18); g.scale.setScalar(0.8); scene.add(g); g.visible = false; return g; });

  // ---------------- office ----------------
  const office = new THREE.Group(); office.position.set(0, 0, 12); scene.add(office); office.visible = false;
  { kit.box(office, [10, 4, 6], 0xf4ede0, [0, 0, 0]); kit.box(office, [10.6, 0.5, 6.6], 0xd84a3a, [0, 4, 0]); kit.box(office, [1.4, 2.4, 0.1], 0x8a3a2a, [0, 0, 3.02]); for (const x of [-3, 3]) kit.box(office, [2, 1.3, 0.1], 0x2b3a4a, [x, 1.6, 3.02]);
    const s = kit.label(office, 'OFFICE', [0, 5.4, 0], 0.9, { color: '#ff6a5a' }); s.renderOrder = 0; }

  // ---------------- wigwams ----------------
  const HC = V3(0, 0, -2), HR = 17, NW = 15, CH = 9.6, CR = 2.7;
  const zig = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#d6322a'; g.fillRect(0, 70, 512, 26); g.beginPath(); g.moveTo(0, 96); for (let k = 0; k <= 8; k++) { g.lineTo(k * 64 + 32, 150); g.lineTo(k * 64 + 64, 96); } g.lineTo(512, 96); g.closePath(); g.fill();
    g.fillRect(0, 0, 512, 22); g.fillRect(0, 486, 512, 26); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  const wig = [];
  for (let i = 0; i < NW; i++) { const phi = -2.0 + i * 4.0 / (NW - 1); const p = V3(HC.x + Math.sin(phi) * HR, 0, HC.z - Math.cos(phi) * HR);
    const g = new THREE.Group(); g.position.copy(p); g.lookAt(HC.x, 0, HC.z); scene.add(g);
    const frame = new THREE.Group(); g.add(frame);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; frame.add(kit.rod(frame, [Math.cos(a) * CR, 0, Math.sin(a) * CR], [0, CH, 0], 0.07, 0xc4552e)); }
    for (const y of [2.5, 5]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(CR * (1 - y / CH), 0.06, 5, 24), kit.mat(0xc4552e)); ring.rotation.x = Math.PI / 2; ring.position.y = y; frame.add(ring); }
    const concM = new THREE.MeshStandardMaterial({ color: 0xa8a6a0, roughness: 0.9, transparent: true, opacity: 0 });
    const conc = new THREE.Mesh(new THREE.ConeGeometry(CR, CH, 28, 1, true), concM); conc.position.y = CH / 2; conc.castShadow = true; g.add(conc);
    const paintM = new THREE.MeshStandardMaterial({ map: zig, roughness: 0.7, transparent: true, opacity: 0 });
    const paint = new THREE.Mesh(new THREE.ConeGeometry(CR * 1.01, CH * 1.002, 28, 1, true), paintM); paint.position.y = CH / 2 + 0.01; paint.castShadow = true; g.add(paint);
    const poles = new THREE.Group(); poles.position.y = CH - 0.6; g.add(poles); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; poles.add(kit.rod(poles, [0, 0, 0], [Math.cos(a) * 0.5, 2.0, Math.sin(a) * 0.5], 0.08, 0x8a5a3a)); }
    const door = new THREE.Group(); door.position.set(0, 0, CR * 0.86); door.rotation.x = -Math.atan(CR / CH); g.add(door); kit.box(door, [1.3, 2.3, 0.12], 0xd6322a, [0, 0, 0]); kit.box(door, [0.95, 2.0, 0.14], 0x8a3a2a, [0, 0, 0]);
    const winM = new THREE.MeshStandardMaterial({ color: 0x2b3a5a, emissive: 0xffc86a, emissiveIntensity: 0 });
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.45, 4), winM); win.position.set(0, 4.3, CR * (1 - 4.3 / CH) + 0.05); win.rotation.x = -Math.atan(CR / CH); win.rotation.z = Math.PI / 4; g.add(win);
    const num = kit.label(scene, String(i + 1 + (i >= 12 ? 1 : 0)), [p.x, 0, p.z], 1.2, { color: '#ffd23a' }); num.visible = false;
    wig.push({ g, frame, conc, concM, paint, paintM, poles, door, win, winM, p, phi, num }); }
  const HERO = 7;

  // ---------------- flashback (S4) ----------------
  const owner = kit.person(scene, [-4, 0, 20], 1.0); owner.visible = false;
  const think = new THREE.Group(); scene.add(think); think.visible = false; think.position.set(-4, 7.5, 20);
  { const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35 }); for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.5 + (k % 3) * 0.3, 12, 8), wm); m.position.set(Math.cos(k * 0.9) * 2.6, Math.sin(k * 0.9) * 1.4, -0.6); think.add(m); }
    for (const [x, y, s] of [[0.6, -2.6, 0.45], [0.2, -3.6, 0.3]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), wm); m.position.set(x, y, 0); think.add(m); }
    for (const x of [-1.4, 0, 1.4]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 12), kit.mat(0xd6322a)); c.position.set(x, 0.2, 1.2); think.add(c); } }
  // contract (S5)
  const deed = new THREE.Group(); deed.position.set(-1, 5.5, 18); scene.add(deed); deed.visible = false;
  { kit.box(deed, [3.2, 4.2, 0.08], 0xfdf6e0, [0, -2.1, 0]); for (let k = 0; k < 5; k++) kit.box(deed, [2.4, 0.12, 0.1], 0x9a8a70, [0, -0.8 - k * 0.55, 0]); const s = kit.label(deed, '✔', [1.0, -3.4, 0.15], 1.2, { color: '#2fae4a' }); s.renderOrder = 0; }
  // designer (S8, S11)
  const DES = V3(-9, 0, 19);
  const designer = kit.person(scene, [DES.x, 0, DES.z], 1.0); designer.visible = false;
  const hat = new THREE.Group(); designer.add(hat); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 16), kit.mat(0x8a5a3a)); b.position.y = 1.86; hat.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.35, 16), kit.mat(0x8a5a3a)); c.position.y = 2.05; hat.add(c); }
  const plan = new THREE.Group(); designer.add(plan); plan.position.set(0.55, 1.1, 0.35); { const p = kit.box(plan, [0.9, 0.6, 0.04], 0x7ab8e8, [0, 0, 0], { center: true }); const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 3), kit.mat(0xffffff)); c.position.set(0, 0, 0.04); plan.add(c); }
  const pile = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), kit.mat(0xd8dce0)); m.position.set(DES.x + 1.2 + (n % 3) * 0.7, 0.04 + Math.floor(n / 3) * 0.085, DES.z + 0.4); m.visible = false; scene.add(m); pile.push(m); }
  const flyCoins = []; for (let n = 0; n < 45; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 0.6, roughness: 0.3 })); m.visible = false; m.userData.n = n; scene.add(m); flyCoins.push(m); }

  // ---------------- interior (S9-S10) far away ----------------
  const IC = V3(400, 0, 0);
  const room = new THREE.Group(); room.position.copy(IC); scene.add(room);
  { const shellIn = new THREE.Mesh(new THREE.ConeGeometry(6, 14, 28, 1, true), new THREE.MeshStandardMaterial({ map: zig, side: THREE.BackSide, color: 0xfff4e4 })); shellIn.position.y = 7; room.add(shellIn);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(6, 28), kit.mat(0x9a6a44)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; room.add(fl);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.4, 6), kit.mat(0x2f8a8a)); rug.rotation.x = -Math.PI / 2; rug.position.set(0.5, 0.02, 1); room.add(rug);
    kit.box(room, [2.6, 0.7, 3.8], 0x6b4a2e, [-2.2, 0, -0.6]); kit.box(room, [2.4, 0.35, 3.6], 0xf4ede0, [-2.2, 0.7, -0.6]); kit.box(room, [2.4, 0.3, 2.2], 0xd6322a, [-2.2, 1.05, 0.1]); kit.box(room, [1.6, 0.35, 0.8], 0xffffff, [-2.2, 1.05, -1.9]);
    kit.box(room, [1.4, 1.2, 1.2], 0x8a5a3a, [0.6, 0, -2.6]);
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffd080, emissiveIntensity: 0.6 })); lamp.position.set(-0.3, 1.9, -2.8); room.add(lamp); kit.rod(room, [-0.3, 1.2, -2.8], [-0.3, 1.6, -2.8], 0.04, 0x333333); }
  const radio = new THREE.Group(); radio.position.set(IC.x + 0.8, 1.2, IC.z - 2.5); scene.add(radio); radio.visible = false;
  { kit.box(radio, [1.1, 0.75, 0.55], 0x6a3a22, [0, 0, 0]); const sp = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), kit.mat(0xe8d8b0)); sp.position.set(-0.22, 0.38, 0.28); radio.add(sp);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), kit.mat(0xf2c33a)); dial.position.set(0.3, 0.42, 0.28); radio.add(dial); kit.box(radio, [0.3, 0.06, 0.1], 0x111111, [0.3, 0.7, 0.05]); }
  const dime = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 0.7, roughness: 0.25 })); dime.rotation.x = Math.PI / 2; scene.add(dime); dime.visible = false;
  const notes = []; for (let n = 0; n < 10; n++) notes.push(L(n % 2 ? '♪' : '♫', [0, 0, 0], 0.5, { color: ['#ff6a7a', '#ffd23a', '#7fd0ff'][n % 3] }));

  // ---------------- decline + revival ----------------
  const I40Z = -46;
  const i40 = new THREE.Group(); i40.position.set(0, 0, I40Z); scene.add(i40); i40.visible = false; kit.plane(i40, [900, 16], 0x3e4247, [0, 0.02, 0]); for (let x = -440; x < 440; x += 9) kit.box(i40, [4, 0.03, 0.3], 0xffffff, [x, 0.03, 0]);
  const fastCars = []; for (let n = 0; n < 12; n++) { const c = kit.car(scene, [0, 0, 0], [0x8a8f96, 0x3f8fc4, 0xe8455a, 0xffffff][n % 4], 0); c.visible = false; c.userData.n = n; fastCars.push(c); }
  const weeds = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0xa88a5a, wireframe: true })); m.visible = false; m.userData.n = n; scene.add(m); weeds.push(m); }
  const closed = new THREE.Group(); closed.position.set(5, 0, 17); closed.rotation.z = 0.12; scene.add(closed); closed.visible = false; kit.box(closed, [0.2, 1.8, 0.2], 0x555555, [0, 0, 0]); kit.box(closed, [2.6, 1.1, 0.12], 0xd8322a, [0, 1.6, 0]); kit.box(closed, [2.1, 0.25, 0.14], 0xffffff, [0, 2.1, 0]);
  const kids = [0, 1].map(n => { const p = kit.person(scene, [0, 0, 0], 0.85); p.visible = false; const br = kit.box(p, [0.12, 0.12, 0.9], 0xf2c33a, [0.45, 1.0, 0.3], { center: true }); return p; });
  const OLD = [0x5fb8b0, 0xe8455a, 0xf2e2b0, 0x3a5a9a, 0xf28a3a, 0x7a3a5a, 0xa8d8ff];
  const oldCars = OLD.map((c, n) => { const g = kit.car(scene, [0, 0, 0], c, 0); g.visible = false; g.scale.set(1.05, 0.95, 1.05);
    const fin = kit.box(g, [0.8, 0.5, 0.15], c, [-1.9, 0.9, 0.75]); const fin2 = kit.box(g, [0.8, 0.5, 0.15], c, [-1.9, 0.9, -0.75]); const ch = kit.box(g, [0.2, 0.3, 1.9], 0xdddddd, [2.15, 0.35, 0]);
    const slot = [1, 3, 5, 9, 11, 13, 7][n]; const w = wig[slot]; const tgt = w.p.clone().add(V3(Math.sin(w.phi + Math.PI / 2) * 4.0, 0, -Math.cos(w.phi + Math.PI / 2) * 4.0)).lerp(HC, 0.22); g.userData = { n, tgt, yaw: -w.phi + Math.PI / 2 }; return g; });
  const sparks = []; for (let n = 0; n < 18; n++) sparks.push(L('✦', [0, 0, 0], 0.9, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1950: L('1950', [SIGN.x - 1.8, 14.6, SIGN.z], 2.2), r66: L('ROUTE 66', [SIGN.x - 1.8, 12.8, SIGN.z], 1.2, { color: '#ffd23a' }),
    boxy: L('BOXES IN A ROW', [0, 8.5, 4], 1.6, { color: '#ffffff' }),
    zoom: L('ZOOM…', [-6, 7.5, 24], 1.8, { color: '#ff7a59' }), same: L('ALL THE SAME', [6, 9.5, 18], 1.6, { color: '#ffd23a' }),
    kent: L('KENTUCKY', [-4, 12.6, 20], 1.4, { color: '#ffd23a' }), y1938: L('1938', [-4, 14.4, 20], 1.8),
    rights: L('RIGHTS BOUGHT!', [-1, 8.6, 18], 1.2, { color: '#2fae4a' }),
    steel: L('STEEL FRAME', [0, CH + 5.2, -19], 1.4, { color: '#ffb07a' }), conc: L('+ CONCRETE', [0, CH + 3.6, -19], 1.4, { color: '#dddddd' }), zz: L('RED ZIGZAG', [0, CH + 3.6, -19], 1.4, { color: '#ff5a4a' }),
    fifteen: L('15 ROOMS', [0, 17.5, -4], 2.6, { color: '#ffd23a' }), horse: L('HORSESHOE', [0, 15.2, -4], 1.5, { color: '#ffffff' }),
    pay: L('PAY HIM HOW?', [DES.x, 6.0, DES.z], 1.1, { color: '#ffd23a' }),
    fun: L('COIN RADIO!', [IC.x + 0.8, 3.4, IC.z - 2.5], 0.5, { color: '#ffd23a' }), dime: L('DIME = 30 MIN', [IC.x + 0.8, 2.75, IC.z - 2.5], 0.36, { color: '#ffffff' }),
    royal: L('ROYALTIES', [DES.x - 1, 6.6, DES.z], 1.4, { color: '#ffd23a' }),
    i40: L('INTERSTATE 40', [0, 9, I40Z], 5.0, { color: '#ffffff' }), closedL: L('CLOSED', [0, 13.5, -4], 3.2, { color: '#ff4a3a' }),
    y1988: L('1988', [0, 11.2, 8], 3.4), reopen: L('OPEN AGAIN', [0, 8.4, 8], 2.2, { color: '#7fff9a' }),
    classics: L('CLASSIC CARS', [0, 12.5, -4], 1.8, { color: '#7fd0ff' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const whatB = B('?', [DES.x + 0.3, 3.3, DES.z], 1.4), cheerB = B('Vroom!', [0, 0, 0], 0.9), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('WIGWAM MOTEL', [0, 0, 0], 3.0), sub = L('Holbrook, Arizona · 1950', [0, 0, 0], 1.7);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const TIP = wig[HERO].p.clone().add(V3(0, CH - 0.35, 0));
  const tClose = T0(12) + 0.8, tOpen = T0(13) + 0.4;
  const dusty = new THREE.Color(0xb8a888), white = new THREE.Color(0xffffff);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    cacti.forEach((c, n) => { c.rotation.y = Math.sin(t * 0.4 + n) * 0.05; });
    const traffic = t < tClose ? 1 : t < T0(15) ? 0 : 1;
    cars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; const spd = t >= T0(3) && t < T0(4) ? 34 : 15; c.position.set(((n * 71 + t * spd * dirn) % 500 + 500) % 500 - 250, 0, RZ + (dirn > 0 ? -2.4 : 2.4)); c.rotation.y = dirn > 0 ? 0 : Math.PI; c.visible = traffic > 0; });
    show(lbl.y1950, t, 0.5, T0(1)); show(lbl.r66, t, 1.2, T0(1));
    // plain motel S1-S4
    plain.visible = t >= T0(1) + 0.3 && t < T0(5) + 1.2; if (plain.visible) { const k = t < T0(5) + 0.4 ? prog(t, T0(1) + 0.3, 0.7, ease.back) : 1 - prog(t, T0(5) + 0.4, 0.7, ease.inOut); kit.popScale(plain, Math.max(0.01, k)); }
    clones.forEach((g, n) => { g.visible = t >= T0(3) + 0.2 + n * 0.25 && t < T0(4) + 0.3; if (g.visible) pop(g, t, T0(3) + 0.2 + n * 0.25); });
    show(lbl.boxy, t, T0(1) + 1.2, T0(2)); show(lbl.zoom, t, T0(3) + 0.4, T0(4)); show(lbl.same, t, T0(3) + 1.3, T0(4));
    // flashback S4
    owner.visible = t >= T0(4) && t < T0(6); if (owner.visible) { pop(owner, t, T0(4)); owner.rotation.y = 0.3; }
    think.visible = t >= T0(4) + 0.5 && t < T0(5) + 0.5; if (think.visible) { pop(think, t, T0(4) + 0.5, 0.6); think.position.y = 7.5 + Math.sin(t * 2) * 0.25; think.children.forEach((c, k) => { if (k >= 9) c.rotation.y = t * 2; }); }
    show(lbl.kent, t, T0(4) + 1.2, T0(5)); show(lbl.y1938, t, T0(4) + 0.9, T0(5));
    deed.visible = t >= T0(5) && t < T0(5) + 2.2; if (deed.visible) { pop(deed, t, T0(5)); deed.rotation.y = Math.sin(t * 2) * 0.25; } show(lbl.rights, t, T0(5) + 0.6, T0(5) + 2.2);
    office.visible = t >= T0(5) + 1.0; if (office.visible) pop(office, t, T0(5) + 1.0);
    // wigwams: frames grow S5, concrete + paint S6
    const sCol = t < tClose ? 0 : t < T0(13) ? prog(t, tClose, 1.5) : 1 - prog(t, tOpen, 1.4);
    wig.forEach((w, i) => { const order = Math.abs(i - HERO); const a = T0(5) + 1.4 + order * 0.28; w.g.visible = t >= a;
      if (!w.g.visible) return; const k = prog(t, a, 0.9, ease.out); w.frame.scale.set(1, Math.max(0.01, k), 1);
      const c = prog(t, T0(6) + 0.4 + order * 0.12, 0.8), pnt = prog(t, T0(6) + 2.1 + order * 0.12, 0.8);
      w.frame.visible = pnt < 0.6; w.concM.opacity = c; w.conc.visible = c > 0 && pnt < 1; w.concM.depthWrite = c > 0.95;
      w.paintM.opacity = pnt; w.paint.visible = pnt > 0; w.paintM.transparent = pnt < 0.99; w.paintM.depthWrite = pnt > 0.95; w.paintM.color.copy(white).lerp(dusty, sCol);
      w.poles.visible = w.door.visible = w.win.visible = c > 0.5;
      const pulse = t >= T0(7) && t < T0(8) ? Math.max(0, Math.sin(clamp((t - T0(7) - 0.3 - i * 0.12) / 0.5, 0, 1) * Math.PI)) : 0; w.g.scale.set(1 + pulse * 0.12, 1 + pulse * 0.25, 1 + pulse * 0.12);
      w.winM.emissiveIntensity = prog(t, T0(15) + 0.3 + i * 0.05, 0.6) * 1.2;
      w.num.visible = t >= T0(7) + 0.3 + i * 0.12 && t < T0(8); if (w.num.visible) { w.num.position.set(w.p.x, CH + 2.0, w.p.z); pop(w.num, t, T0(7) + 0.3 + i * 0.12, 0.3); } });
    show(lbl.steel, t, T0(5) + 2.2, T0(7)); show(lbl.conc, t, T0(6) + 0.6, T0(6) + 2.0); show(lbl.zz, t, T0(6) + 2.2, T0(7));
    show(lbl.fifteen, t, T0(7) + 0.4, T0(8)); show(lbl.horse, t, T0(7) + 1.4, T0(8));
    // designer S8-S11
    designer.visible = t >= T0(8) && t < T0(12); if (designer.visible) { pop(designer, t, T0(8)); designer.rotation.y = 0.4 + Math.sin(t * 1.5) * 0.15; }
    show(whatB, t, T0(8) + 0.5, T0(9)); show(lbl.pay, t, T0(8) + 1.0, T0(9));
    // interior S9-S10
    radio.visible = t >= T0(9) + 0.1 && t < T0(11); if (radio.visible) { pop(radio, t, T0(9) + 0.1, 0.5); const beat = t > T0(10) + 1.2 ? Math.abs(Math.sin(t * 8)) * 0.06 : 0; radio.scale.multiplyScalar(1 + beat); }
    show(lbl.fun, t, T0(9) + 0.3, T0(11)); show(lbl.dime, t, T0(10) + 1.1, T0(11));
    dime.visible = t >= T0(10) + 0.2 && t < T0(10) + 1.1; if (dime.visible) { const k = prog(t, T0(10) + 0.2, 0.9, ease.in); dime.position.set(IC.x + 1.1, lerp(3.2, 1.98, k), IC.z - 2.5); dime.rotation.set(Math.PI / 2, 0, t * 6); }
    notes.forEach((s, n) => { const a = T0(10) + 1.1 + n * 0.25; s.visible = t >= a && t < T0(11); if (s.visible) { const u = (t - a) % 2.2; s.position.set(IC.x + 0.6 + Math.sin(u * 3 + n) * 0.6 + u * (n % 2 ? 0.5 : -0.7), 1.9 + u * 0.9, IC.z - 2.2 + u * 0.4); } });
    // coins stream S11
    flyCoins.forEach(m => { const n = m.userData.n, w = wig[n % NW], a = T0(11) + 0.2 + n * 0.07; m.visible = t >= a && t < a + 1.3 && t < T0(12); if (m.visible) { const k = prog(t, a, 1.3, ease.inOut); const p0 = w.p.clone().add(V3(0, 2, 0)), p1 = V3(DES.x + 1.6, 1.2, DES.z + 0.4); m.position.copy(p0).lerp(p1, k); m.position.y += Math.sin(k * Math.PI) * 7; m.rotation.set(t * 8, 0, t * 5); } });
    pile.forEach((m, n) => { m.visible = t >= T0(11) + 1.4 + n * 0.08 && t < T0(12) + 0.4; });
    show(lbl.royal, t, T0(11) + 0.8, T0(12));
    // decline S12
    i40.visible = t >= T0(12) && t < T0(13) + 0.8; if (i40.visible) i40.scale.set(Math.max(0.01, prog(t, T0(12), 1.0, ease.out)), 1, 1);
    fastCars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; c.visible = i40.visible && t > T0(12) + 0.6; c.position.set(((n * 83 + t * 55 * dirn) % 600 + 600) % 600 - 300, 0, I40Z + (dirn > 0 ? -3.5 : 3.5)); c.rotation.y = dirn > 0 ? 0 : Math.PI; });
    show(lbl.i40, t, T0(12) + 0.4, T0(13));
    weeds.forEach(m => { const n = m.userData.n, a = tClose + 0.3 + n * 0.12; m.visible = t >= a && t < T0(13) + 0.5; if (m.visible) { const u = t - a; m.position.set(-30 + u * 9 + (n % 4) * 2, 0.8 + Math.abs(Math.sin(u * 4 + n)) * 0.9, -12 + n * 2.3); m.rotation.set(0, 0, -u * 5); } });
    closed.visible = t >= tClose + 0.4 && t < tOpen; if (closed.visible) pop(closed, t, tClose + 0.4); show(lbl.closedL, t, tClose + 0.6, T0(13));
    // revival S13
    kids.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(14) + 0.5; if (p.visible) { pop(p, t, T0(13) + n * 0.2); const w = wig[HERO + (n ? 2 : -2)]; const a = t * 1.6 + n * 3; p.position.copy(w.p).add(V3(Math.sin(a) * (CR + 0.9), Math.abs(Math.sin(t * 7)) * 0.1, Math.cos(a) * (CR + 0.9))); p.rotation.y = a + Math.PI / 2; } });
    neonMat.emissiveIntensity = t < tClose ? 0.6 : t < tOpen + 1 ? 0.05 : Math.sin(t * 13) > -0.2 || t > T0(15) + 1.0 ? 1.4 : 0.3;
    show(lbl.y1988, t, T0(13) + 0.2, T0(14)); show(lbl.reopen, t, T0(13) + 1.0, T0(14));
    sparks.forEach((s, n) => { const a0 = n < 9 ? tOpen + 0.5 : T0(15) + 0.4; s.visible = t >= a0 && t < (n < 9 ? T0(14) : T0(16)); if (s.visible) { const a = n * 0.7 + t * 0.6, r = 9 + (n % 3) * 5; s.position.set(Math.cos(a) * r, 2 + (n % 5) * 2.2 + Math.sin(t * 3 + n) * 0.4, -2 + Math.sin(a) * r * 0.8); } });
    // classic cars S14
    oldCars.forEach(g => { const { n, tgt, yaw } = g.userData; const a = T0(14) + 0.1 + n * 0.32; g.visible = t >= a; if (!g.visible) return; const k = prog(t, a, 1.6, ease.out);
      const start = V3(-60 + n * 3, 0, RZ - 2.4), mid = V3(tgt.x, 0, RZ - 2.4); if (k < 0.5) { g.position.copy(start).lerp(mid, k * 2); g.rotation.y = 0; } else { g.position.copy(mid).lerp(tgt, (k - 0.5) * 2); g.rotation.y = lerp(0, yaw, ease.inOut((k - 0.5) * 2)); } });
    show(lbl.classics, t, T0(14) + 0.8, T0(15));
    // Gus
    gus.visible = false; cheerB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GUSSIGN); gus.rotation.set(0, 0.3 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(14) && t < T0(15)) { const lead = oldCars[0]; if (lead.visible) { gus.visible = true; gus.position.copy(lead.position).add(V3(0, 1.75 * 0.95, 0)); gus.rotation.set(0, lead.rotation.y + Math.PI / 2, 0); gus.userData.flap(t, false); cheerB.position.copy(gus.position).add(V3(0, 1.6, 0)); show(cheerB, t, T0(14) + 0.5, T0(14) + 2.6); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(TIP).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const HP = wig[HERO].p;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GUSSIGN.x, GUSSIGN.y + 0.4, GUSSIGN.z], radius: 3.5, radius2: 16, height: 0.8, height2: 2.0, a0: -1.6, a1: 1.0, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 2], radius: 30, radius2: 22, height: 7, height2: 9, a0: 1.2, a1: -0.9, lookY: 2 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-8, 4, 22], look: [0, 2.5, 2] }, to: { pos: [5, 3.5, 13], look: [0, 2.5, 2] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 22], radius: 40, radius2: 30, height: 9, height2: 12, a0: -0.7, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [-4, 4, 20], radius: 14, radius2: 10, height: 1, height2: 3, a0: 1.3, a1: -0.4, lookY: 2.5 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 40, radius2: 32, height: 8, height2: 14, a0: -0.9, a1: 0.9, lookY: 3 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [HP.x, 0, HP.z], radius: 16, radius2: 12, height: 5, height2: 9, a0: 1.1, a1: -1.0, lookY: 4.5 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, -2], radius: 30, radius2: 26, height: 30, height2: 22, a0: -1.0, a1: 1.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [DES.x, 1.5, DES.z], radius: 9, radius2: 6.5, height: 1.5, height2: 2.5, a0: 1.2, a1: -0.4, lookY: 1.2 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [IC.x + 0.8, 1.6, IC.z - 2.5], radius: 4.2, radius2: 3.0, height: 1.0, height2: 0.6, a0: -0.9, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [IC.x + 0.8, 1.6, IC.z - 2.5], radius: 3.4, radius2: 4.6, height: 0.4, height2: 1.4, a0: 0.8, a1: -0.9, lookY: 0.4 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-4, 0, 4], radius: 34, radius2: 26, height: 10, height2: 13, a0: -1.1, a1: 0.1, lookY: 2 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, -20], radius: 60, radius2: 48, height: 26, height2: 20, a0: -0.5, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 34, radius2: 27, height: 17, height2: 13, a0: 2.5, a1: 3.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [-34, 5, 40], look: [-26, 1, 26] }, to: { pos: [-8, 7, 26], look: [-6, 1, 0] }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, -2], radius: 38, radius2: 28, height: 7, height2: 12, a0: 1.2, a1: -1.2, lookY: 4 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, -2], radius: 44, radius2: 39, height: 8, height2: 10, a0: -0.35, a1: 0.35, lookY: 6 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [TIP.x, TIP.y, TIP.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: -0.5, a1: 1.6, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  dir.punch([T0(2), T0(3) + 0.4, T0(5) + 0.6, T0(7) + 0.4, T0(9) + 0.1, T0(10) + 1.1, tClose + 0.6, T0(13) + 0.2].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.2, T0(1) + 0.3, T0(1) + 1.2, T0(3) + 0.4, T0(3) + 1.3, T0(4) + 0.5, T0(4) + 0.9, T0(5), T0(5) + 0.6, T0(5) + 1.0, T0(6) + 0.6, T0(6) + 2.2, T0(7) + 0.4, T0(8) + 0.5, T0(9) + 0.1, T0(11) + 0.8, T0(12) + 0.4, tClose + 0.6, T0(13) + 0.2, T0(13) + 1.0, T0(14) + 0.8, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + 1.1, type: 'ding' }, { t: tOpen + 0.5, type: 'ding' }, { t: tClose + 0.4, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

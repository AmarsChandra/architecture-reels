// Tower Bridge, London — scene + shot list. One block per script sentence (T0(i) = start of sentence i). 1 unit ≈ 2 m.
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
  let sd = 1894; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- river + banks ----------------
  const DECK = 4.5, PIV = 11.5, TX = 16;
  kit.plane(scene, [3000, 3000], 0x8fb86a, [0, -0.6, 0]);
  const waterM = new THREE.MeshStandardMaterial({ color: 0x4a7a8a, roughness: 0.35, metalness: 0.1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(100, 1400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.y = -0.1; scene.add(water);
  for (const s of [-1, 1]) { kit.box(scene, [300, 3, 1400], 0xb8ae98, [s * 200, -0.6, 0]); kit.box(scene, [2, 3.2, 1400], 0x8a8478, [s * 51, -0.6, 0]); }
  const ripples = []; for (let n = 0; n < 320; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.3), new THREE.MeshBasicMaterial({ color: 0xbfe0e8, transparent: true, opacity: 0.7 })); m.rotation.x = -Math.PI / 2; m.userData = { x: (rnd() - 0.5) * 92, z: (rnd() - 0.5) * 300, s: rnd() }; scene.add(m); ripples.push(m); }
  // city blocks
  { const cols = [0xc8b8a0, 0xb8a890, 0xd8cdb8, 0xa89880, 0xc0c4c8]; for (let n = 0; n < 90; n++) { const s = n % 2 ? 1 : -1; const x = s * (62 + rnd() * 120), z = -200 + rnd() * 400; if (s < 0 && x > -110 && z > -75 && z < -5) continue; const h = 5 + rnd() * 16; kit.box(scene, [8 + rnd() * 6, h, 8 + rnd() * 6], cols[n % 5], [x, 0.9, z]); } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(6 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 6 - 6, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-180 + n * 32, 55 + (n % 3) * 8, -140 + (n % 4) * 70); c.userData.x = c.position.x; clouds.add(c); }
  // the old castle on the north bank
  const CAS = V3(-82, 0.9, -40);
  { const g = new THREE.Group(); g.position.copy(CAS); scene.add(g); const st = 0xe0d6c0;
    kit.box(g, [16, 14, 14], st, [0, 0, 0]); for (const [x, z] of [[-8, -7], [8, -7], [-8, 7], [8, 7]]) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 18, 12), kit.mat(st)); tr.position.set(x, 9, z); g.add(tr); const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.6, 12), kit.mat(0x6a7a8a)); cap.position.set(x, 19.3, z); g.add(cap); }
    for (let k = 0; k < 14; k++) { kit.box(g, [1, 1.2, 1], st, [-7.5 + k * 1.15, 14, 6.6]); kit.box(g, [1, 1.2, 1], st, [-7.5 + k * 1.15, 14, -6.6]); }
    for (const [w, d, x, z] of [[44, 2, 0, 20], [44, 2, 0, -20], [2, 40, 22, 0], [2, 40, -22, 0]]) kit.box(g, [w, 6, d], 0xcfc2a8, [x, 0, z]);
    for (let k = 0; k < 18; k++) kit.box(g, [1.2, 1.2, 2.2], 0xcfc2a8, [-21 + k * 2.5, 6, 20]);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xd8322a, side: THREE.DoubleSide })); flag.position.set(8, 22.5, -7); g.add(flag); kit.rod(g, [8, 20, -7], [8, 23.5, -7], 0.08, 0x333333); g.userData.flag = flag; scene.userData.flag = flag; }
  const GWALL = V3(CAS.x + 12, CAS.y + 7.25, CAS.z + 20);

  // ---------------- ships ----------------
  const mkShip = (scale, hullC) => { const g = new THREE.Group(); g.scale.setScalar(scale); scene.add(g);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 22), kit.mat(hullC)); hull.position.y = 0.8; hull.castShadow = true; g.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.5, 5, 4), kit.mat(hullC)); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.6); bow.position.set(0, 0.8, 13); g.add(bow);
    kit.box(g, [5.1, 0.4, 22], 0xe8d8a8, [0, 2.2, 0]);
    for (const [z, h] of [[-6, 22], [1, 27], [8, 20]]) { kit.rod(g, [0, 2.3, z], [0, 2.3 + h, z], 0.22, 0x6a4a2e); for (const f of [0.35, 0.62, 0.85]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(9 - f * 4, h * 0.22), new THREE.MeshStandardMaterial({ color: 0xf6f0e0, side: THREE.DoubleSide })); sl.rotation.y = Math.PI / 2; sl.position.set(0.25, 2.3 + h * f, z); g.add(sl); } }
    return g; };
  const ship = mkShip(1, 0x4a3a2e); ship.visible = false;
  const tug = new THREE.Group(); scene.add(tug); tug.visible = false; { kit.box(tug, [3, 1.6, 7], 0x2f5a8a, [0, -0.3, 0]); kit.box(tug, [2.2, 1.6, 2.6], 0xffffff, [0, 1.3, -0.6]); kit.rod(tug, [0, 2.9, -0.6], [0, 4.2, -0.6], 0.3, 0xd8322a); }

  // ---------------- flat bridge (S1-S3) ----------------
  const flat = new THREE.Group(); scene.add(flat); flat.visible = false;
  { kit.box(flat, [104, 0.9, 9], 0x9a9488, [0, 2.6, 0]); for (let k = -4; k <= 4; k++) { if (!k) continue; kit.box(flat, [2.2, 3.4, 7], 0x8a8478, [k * 11, -0.8, 0]); } for (const s of [-1, 1]) kit.box(flat, [104, 0.8, 0.3], 0x777777, [0, 3.5, s * 4.3]); }

  // ---------------- the real bridge ----------------
  const stoneC = 0xdcd0b4, blueC = 0x6a9ad0;
  const piers = new THREE.Group(); scene.add(piers); piers.visible = false;
  for (const s of [-1, 1]) { kit.box(piers, [12, 4.6, 18], 0xb8ae98, [s * TX, -0.6, 0]); const cut = new THREE.Mesh(new THREE.ConeGeometry(6, 5, 4), kit.mat(0xb8ae98)); cut.rotation.x = Math.PI / 2; cut.rotation.y = Math.PI / 4; cut.scale.set(1.4, 1, 0.9); cut.position.set(s * TX, 1.2, 10); piers.add(cut); const c2 = cut.clone(); c2.rotation.x = -Math.PI / 2; c2.position.z = -10; piers.add(c2); }
  // bascule leaves
  const leafM = kit.mat(0x7a7a80);
  const mkLeaf = s => { const g = new THREE.Group(); g.position.set(-s * PIV, DECK, 0); scene.add(g); g.visible = false;
    const inner = new THREE.Group(); inner.scale.x = s; g.add(inner);
    kit.box(inner, [PIV - 0.05, 0.9, 8.6], 0x8a8a90, [PIV / 2, -0.9, 0]); kit.box(inner, [PIV - 0.05, 0.12, 6], 0x55595e, [PIV / 2, 0.0, 0]);
    for (const z of [-4.1, 4.1]) { kit.box(inner, [PIV - 0.05, 1.0, 0.35], blueC, [PIV / 2, 0, z]); }
    for (let k = 0; k < 5; k++) kit.box(inner, [0.6, 0.06, 0.15], 0xffffff, [1.2 + k * 2.1, 0.07, 0]);
    return g; };
  const leafL = mkLeaf(1), leafR = mkLeaf(-1);
  // side spans + shore approaches
  const sides = new THREE.Group(); scene.add(sides); sides.visible = false;
  for (const s of [-1, 1]) { kit.box(sides, [31, 1.0, 8.6], 0x8a8a90, [s * 35.5, DECK - 1.0, 0]); kit.box(sides, [31, 0.12, 6], 0x55595e, [s * 35.5, DECK - 0.02, 0]); kit.box(sides, [40, 1.0, 8.6], 0x8a8a90, [s * 71, DECK - 1.0, 0]); kit.box(sides, [40, 0.12, 6], 0x55595e, [s * 71, DECK - 0.02, 0]);
    kit.box(sides, [5, 9, 9], stoneC, [s * 51, -0.6, 0]);
    for (const z of [-4.3, 4.3]) { const pts = [V3(s * 20.5, 22, z), V3(s * 27, 13, z), V3(s * 35, 8.5, z), V3(s * 43, 10, z), V3(s * 51, 12.5, z)]; const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.45, 8), kit.mat(blueC)); tube.castShadow = true; sides.add(tube);
      for (let k = 1; k <= 7; k++) { const x = s * (20.5 + k * 3.8); const p = new THREE.CatmullRomCurve3(pts).getPoint(k / 8); kit.rod(sides, [x, DECK, z], [p.x, p.y, z], 0.1, blueC); } }
    for (const z of [-4.3, 4.3]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 9, 10), kit.mat(stoneC)); tw.position.set(s * 51, 12.5, z); sides.add(tw); } }
  // towers: steel frame + stone skin + roofs
  const towers = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * TX, DECK, 0); scene.add(g); g.visible = false;
    const frame = new THREE.Group(); g.add(frame); const fc = 0xc4552e;
    for (const [x, z] of [[-3.8, -5.2], [3.8, -5.2], [-3.8, 5.2], [3.8, 5.2]]) frame.add(kit.rod(frame, [x, -4, z], [x, 23, z], 0.3, fc));
    for (let y = 0; y <= 16.5; y += 5.5) { for (const z of [-5.2, 5.2]) kit.rod(frame, [-3.8, y, z], [3.8, y, z], 0.18, fc); for (const x of [-3.8, 3.8]) kit.rod(frame, [x, y, -5.2], [x, y, 5.2], 0.18, fc); for (const z of [-5.2, 5.2]) kit.rod(frame, [-3.8, y, z], [3.8, y + 5.5, z], 0.12, fc); }
    const skinM = new THREE.MeshStandardMaterial({ color: stoneC, roughness: 0.85, transparent: true, opacity: 0 });
    const skin = new THREE.Group(); g.add(skin);
    const body = new THREE.Mesh(new THREE.BoxGeometry(8.4, 27, 11.4), skinM); body.position.y = 9.5; body.castShadow = true; skin.add(body);
    for (const [x, z] of [[-4.6, -6], [4.6, -6], [-4.6, 6], [4.6, 6]]) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 30, 12), skinM); tr.position.set(x, 11, z); tr.castShadow = true; skin.add(tr); }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.2, 6.4), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0 })); arch.position.y = 2.0; skin.add(arch);
    const winM = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, emissive: 0xffc86a, emissiveIntensity: 0, transparent: true, opacity: 0 });
    for (const y of [8, 12, 16, 20]) for (const sx of [-1, 1]) for (const z of [-2.2, 0, 2.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.8), winM); w.position.set(sx * 4.22, y, z); w.rotation.y = sx * Math.PI / 2; skin.add(w); }
    const roofs = new THREE.Group(); g.add(roofs); const rm = kit.mat(0x4a5a6a);
    const mainR = new THREE.Mesh(new THREE.ConeGeometry(5.6, 6, 4), rm); mainR.rotation.y = Math.PI / 4; mainR.scale.z = 1.3; mainR.position.y = 26; roofs.add(mainR);
    for (const [x, z] of [[-4.6, -6], [4.6, -6], [-4.6, 6], [4.6, 6]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 12), rm); c.position.set(x, 28.2, z); roofs.add(c); const f = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), kit.mat(0xf2c33a)); f.position.set(x, 30.6, z); roofs.add(f); }
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.25, 3, 6), kit.mat(0xf2c33a)); fin.position.y = 30.4; roofs.add(fin);
    // exterior stair for S10
    const stairs = new THREE.Group(); stairs.position.set(-s * 4.35, 0, 0); g.add(stairs); stairs.visible = false;
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 6), kit.mat(0xb05a3a)); m.position.set(-s * 0.4, 1 + k * 3, k % 2 ? 1 : -1); m.rotation.x = (k % 2 ? 1 : -1) * 0.45; stairs.add(m); }
    return { g, frame, skin, skinM, arch, winM, roofs, stairs, s }; });
  // high walkways
  const WY = 22, WZ = 3.6;
  const walk = new THREE.Group(); scene.add(walk); walk.visible = false;
  const glassFloor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 2.6), new THREE.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x2a6a8a, emissiveIntensity: 0.4, transparent: true, opacity: 0.5, roughness: 0.05 }));
  for (const z of [-WZ, WZ]) { const w = new THREE.Group(); w.position.z = z; walk.add(w); const L0 = TX * 2 - 8.6;
    for (const y of [WY - 1.4, WY + 2]) kit.box(w, [L0, 0.45, 0.5], blueC, [0, y, -1.3], { center: true }), kit.box(w, [L0, 0.45, 0.5], blueC, [0, y, 1.3], { center: true });
    for (let k = 0; k <= 12; k++) { const x = -L0 / 2 + k * L0 / 12; for (const zz of [-1.3, 1.3]) { kit.rod(w, [x, WY - 1.4, zz], [x, WY + 2, zz], 0.1, blueC); if (k < 12) kit.rod(w, [x, WY - 1.4, zz], [x + L0 / 12, WY + 2, zz], 0.08, 0xffffff); } }
    for (const xs of [-1, 1]) kit.box(w, [L0 / 2 - 4, 0.2, 2.6], 0x9a9488, [xs * (L0 / 4 + 2), WY - 1.5, 0], { center: true });
    kit.box(w, [L0, 0.15, 3.0], blueC, [0, WY + 2.3, 0], { center: true });
    const gf = glassFloor.clone(); gf.position.set(0, WY - 1.5, 0); w.add(gf); }
  const gates = [-1, 1].flatMap(s => [-WZ, WZ].map(z => { const m = kit.box(scene, [0.3, 3, 2.6], 0xd8322a, [s * 11.2, WY - 1.4, z]); m.visible = false; return m; }));
  // walkers
  const walkers = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); p.visible = false; p.userData.n = n; walkers.push(p); }
  const climbers = []; for (let n = 0; n < 4; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); p.visible = false; p.userData.n = n; climbers.push(p); }
  // traffic on the deck
  const cars = []; for (let n = 0; n < 6; n++) { const c = kit.car(scene, [0, 0, 0], [0x3f8fc4, 0xf2c33a, 0x2f6b4f, 0xffffff, 0x222222, 0xb05ad6][n], 0); c.visible = false; c.userData.n = n; cars.push(c); }
  // the bus
  const bus = new THREE.Group(); scene.add(bus); bus.visible = false;
  { kit.box(bus, [6.2, 3.8, 2.4], 0xd8322a, [0, 0.4, 0]); for (const y of [1.5, 3.2]) for (const z of [-1.22, 1.22]) kit.box(bus, [5.6, 0.8, 0.05], 0x2b3a4a, [0, y, z]); kit.box(bus, [0.05, 0.9, 1.9], 0x2b3a4a, [3.12, 1.5, 0]); for (const x of [-2, 2]) for (const z of [-1.25, 1.25]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), kit.mat(0x111111)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, z); bus.add(w); }
    const n = kit.label(bus, '78', [3.15, 3.7, 0], 0.6, { color: '#ffffff' }); n.renderOrder = 0; }
  // engine room far away
  const IC = V3(600, 0, 0);
  const eng = new THREE.Group(); eng.position.copy(IC); scene.add(eng);
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), kit.mat(0x8a6a4a)); fl.rotation.x = -Math.PI / 2; eng.add(fl); kit.box(eng, [40, 14, 0.5], 0xb05a3a, [0, 0, -12]); kit.box(eng, [0.5, 14, 30], 0xb05a3a, [-18, 0, 0]);
    for (let k = 0; k < 4; k++) kit.box(eng, [2.5, 4, 0.2], 0xbfe0ff, [-12 + k * 7, 6, -11.7]); }
  const flywheel = new THREE.Group(); flywheel.position.set(IC.x - 6, 4, IC.z - 6); scene.add(flywheel);
  { const r = new THREE.Mesh(new THREE.TorusGeometry(3, 0.4, 8, 32), kit.mat(0x2f5a3a)); flywheel.add(r); for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 0.3), kit.mat(0x2f5a3a)); sp.rotation.z = k * Math.PI / 6; flywheel.add(sp); } }
  kit.box(scene, [6, 2.5, 3], 0x2f5a3a, [IC.x - 6, 0, IC.z - 3]); const piston = kit.box(scene, [3, 0.8, 0.8], 0xc0c0c0, [IC.x - 3, 1.6, IC.z - 3], { center: true });
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 7, 18), kit.mat(0x8a3a2a)); boiler.rotation.z = Math.PI / 2; boiler.position.set(IC.x - 8, 2, IC.z + 3); scene.add(boiler);
  const accs = []; for (let k = 0; k < 3; k++) { const x = IC.x + 4 + k * 4.5; const c = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 9, 16), kit.mat(0x5a6a7a)); c.position.set(x, 4.5, IC.z - 5); scene.add(c); const top = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.6, 16), kit.mat(0x333333)); top.position.set(x, 9, IC.z - 5); scene.add(top); const wl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 1, 16), new THREE.MeshStandardMaterial({ color: 0x3f8fd6, emissive: 0x1f4f86, emissiveIntensity: 0.4 })); wl.position.set(x, 0.5, IC.z - 5); scene.add(wl); accs.push({ top, wl, k }); kit.rod(scene, [IC.x - 4, 2.5, IC.z + 3], [x, 2.5, IC.z - 3.6], 0.25, 0x777777); }
  const steam = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); m.userData.s = rnd(); scene.add(m); steam.push(m); }
  const boats = [0x2f5a8a, 0xe8455a, 0x2f6b4f, 0xf2c33a, 0x8a5a3a, 0x3f8fc4].map((c, n) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [2.4, 1.2, 6], c, [0, -0.3, 0]); kit.box(g, [1.8, 1.2, 2], 0xffffff, [0, 0.9, -0.6]); g.userData = { n, x: [-36, 30, -22, 40, -42, 24][n], d: n % 2 ? 1 : -1 }; return g; });
  const sparks = []; for (let n = 0; n < 16; n++) sparks.push(L('✦', [0, 0, 0], 1.2, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1880: L('1880s', [GWALL.x, GWALL.y + 5.0, GWALL.z], 2.4), thames: L('RIVER THAMES', [GWALL.x, GWALL.y + 3.0, GWALL.z], 1.0, { color: '#7fd0ff' }),
    flatL: L('LOW + FLAT', [0, 12, 0], 2.4, { color: '#ffffff' }), bonk: L('BLOCKED!', [0, 14, 12], 2.6, { color: '#ff5a4a' }),
    split: L('BASCULES', [0, 27, 0], 3.2, { color: '#ffd23a' }),
    odd: L('TOO PLAIN?', [-40, 24, -10], 3.2, { color: '#ff7a59' }),
    steelIn: L('STEEL INSIDE', [TX, 40, 0], 2.4, { color: '#ffb07a' }), stoneOut: L('STONE OUTSIDE', [TX, 37, 0], 2.4, { color: '#f6ecd0' }),
    steamL: L('STEAM POWER', [IC.x + 3, 11.5, IC.z - 5], 1.8, { color: '#ffffff' }), pressL: L('WATER UNDER PRESSURE', [IC.x + 3, 9.6, IC.z - 5], 1.1, { color: '#7fd0ff' }),
    walkL: L('HIGH WALKWAYS', [0, 31, 0], 2.8, { color: '#ffd23a' }),
    y1910: L('1910', [0, 33, 0], 3.2), closedL: L('CLOSED', [0, 30, 0], 2.4, { color: '#ff4a3a' }), stairsL: L('SO MANY STAIRS…', [TX - 10, 17, 9], 1.6, { color: '#ffffff' }),
    y1952: L('1952', [-26, 15, 0], 3.6), jump: L('JUMP!', [0, 14, 4], 3.0, { color: '#ffd23a' }),
    glassL: L('GLASS FLOOR', [1, WY - 4.5, WZ + 1.5], 1.4, { color: '#7fd0ff' }),
  };
  const gus = kit.pigeon(scene, 0.9);
  const yikesB = B('Yikes!', [0, 0, 0], 1.6), nextB = B('Next?', [0, 0, 0], 1.6), puffB = B('Puff…', [0, 0, 0], 1.0);
  const title = L('TOWER BRIDGE', [0, 0, 0], 3.0), sub = L('London, England · 1894', [0, 0, 0], 1.7);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const MAXA = 1.38;
  const leafAngle = t => { const a1 = Math.min(prog(t, T0(4) + 0.5, 1.6, ease.inOut), 1 - prog(t, T0(5) + 0.4, 1.4, ease.inOut));
    const a2 = Math.min(prog(t, T0(9) + 0.3, 1.5, ease.inOut), 1 - prog(t, T0(10) + 0.3, 1.2, ease.inOut));
    const a3 = t >= T0(11) && t < T0(13) ? Math.min(prog(t, T0(11) + 1.0, 2.6, ease.in) * 0.2, 1 - prog(t, T0(12) + 2.0, 1.0)) : 0;
    const a4 = prog(t, T0(14) + 0.3, 1.8, ease.inOut);
    return Math.max(a1, a2, a4) * MAXA + a3; };
  const tTowers = T0(5) + 0.3;
  const TOPFIN = V3(TX, DECK + 31.9, 0);
  const tJ = T0(12) + 0.7, tLand = tJ + 1.0;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 200) % 400) - 200; });
    ripples.forEach(m => { const u = (t * 0.06 + m.userData.s) % 1; m.position.set(m.userData.x, -0.05, ((m.userData.z + t * 3 + 150) % 300) - 150); m.material.opacity = 0.6 * Math.sin(u * Math.PI); });
    boats.forEach(g => { const { n, x, d } = g.userData; g.position.set(x, 0, ((n * 97 + t * 7 * d) % 400 + 400) % 400 - 200); g.rotation.y = d > 0 ? 0 : Math.PI; g.rotation.z = Math.sin(t * 2 + n) * 0.04; });
    if (scene.userData.flag) scene.userData.flag.rotation.y = Math.sin(t * 4) * 0.3;
    show(lbl.y1880, t, 0.5, T0(1)); show(lbl.thames, t, 1.3, T0(1));
    // flat bridge
    flat.visible = t >= T0(1) + 0.3 && t < T0(4) + 0.6; if (flat.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.3, 0.8, ease.back) : 1 - prog(t, T0(4), 0.5, ease.in); flat.scale.set(Math.max(0.01, k), 1, 1); }
    show(lbl.flatL, t, T0(1) + 1.2, T0(2));
    // ship: blocked S3, passes S14
    ship.visible = (t >= T0(3) && t < T0(4) + 1.5) || t >= T0(14);
    if (t < T0(14)) { const k = prog(t, T0(3), 1.8, ease.out); ship.position.set(0, 0, lerp(70, 16, k)); ship.rotation.set(0, Math.PI, 0); if (k >= 1) { ship.rotation.x = Math.sin((t - T0(3) - 1.8) * 9) * 0.04 * Math.max(0, 1 - (t - T0(3) - 1.8)); } if (t > T0(4) + 0.6) ship.position.z = 16 - prog(t, T0(4) + 0.6, 2.5) * 50; }
    else { ship.position.set(0, 0, lerp(80, -90, prog(t, T0(14) + 1.0, D(14) + 2.5))); ship.rotation.set(0, Math.PI, Math.sin(t * 1.3) * 0.02); }
    show(lbl.bonk, t, T0(3) + 1.9, T0(4));
    tug.visible = t >= T0(13); if (tug.visible) { tug.position.set(4, 0, ((60 - (t - T0(13)) * 5) % 140)); tug.rotation.y = Math.PI; }
    // piers + leaves from S4
    piers.visible = sides.visible = leafL.visible = leafR.visible = t >= T0(4); if (piers.visible) { pop(piers, t, T0(4), 0.5); }
    const a = leafAngle(t); leafL.rotation.z = a; leafR.rotation.z = -a;
    if (t >= T0(4) && t < T0(4) + 0.5) { const k = prog(t, T0(4), 0.5, ease.back); leafL.scale.setScalar(Math.max(0.01, k)); leafR.scale.setScalar(Math.max(0.01, k)); sides.scale.set(Math.max(0.01, k), 1, 1); } else { leafL.scale.setScalar(1); leafR.scale.setScalar(1); sides.scale.set(1, 1, 1); }
    show(lbl.split, t, T0(4) + 1.0, T0(5));
    // towers
    towers.forEach(w => { w.g.visible = t >= tTowers; if (!w.g.visible) return; const k = prog(t, tTowers, 1.0, ease.out); w.frame.scale.set(1, Math.max(0.01, k), 1);
      const sk = prog(t, T0(6) + 0.6, 1.4); w.skinM.opacity = sk; w.skinM.depthWrite = sk > 0.95; w.skinM.transparent = sk < 0.99; w.arch.material.opacity = sk * 0.9; w.winM.opacity = sk; w.skin.visible = sk > 0; w.frame.visible = sk < 0.9;
      w.roofs.visible = t >= T0(6) + 1.6; if (w.roofs.visible) pop(w.roofs, t, T0(6) + 1.6 + (w.s > 0 ? 0.2 : 0), 0.6);
      w.winM.emissiveIntensity = prog(t, T0(14) + 0.5, 1.2) * 1.1;
      w.stairs.visible = t >= T0(10) && t < T0(11); });
    show(lbl.odd, t, T0(5) + 1.0, T0(6)); show(lbl.steelIn, t, T0(6) + 0.3, T0(7)); show(lbl.stoneOut, t, T0(6) + 1.4, T0(7));
    // engine room S7
    flywheel.rotation.z = -t * 3; piston.position.x = IC.x - 3 + Math.sin(t * 3) * 0.9;
    accs.forEach(({ top, wl, k }) => { const f = 0.15 + 0.85 * prog(t, T0(7) + 0.6 + k * 0.4, 2.0, ease.inOut); wl.scale.y = f * 8.5; wl.position.y = f * 8.5 / 2; top.position.y = 9 + f * 2.5; });
    steam.forEach(m => { const u = (t * 0.5 + m.userData.s) % 1; m.position.set(IC.x - 8 + Math.sin(m.userData.s * 20) * 1.5, 4 + u * 9, IC.z + 3); m.scale.setScalar(0.6 + u * 2); m.material.opacity = 0.7 * (1 - u); });
    show(lbl.steamL, t, T0(7) + 0.4, T0(8)); show(lbl.pressL, t, T0(7) + 1.8, T0(8));
    // walkways
    walk.visible = t >= T0(8) + 0.2; if (walk.visible) walk.scale.set(Math.max(0.01, prog(t, T0(8) + 0.2, 0.9, ease.out)), 1, 1);
    show(lbl.walkL, t, T0(8) + 0.5, T0(10));
    walkers.forEach(p => { const n = p.userData.n; const vis = (t >= T0(9) && t < T0(10) + 1.6) || (t >= T0(13) && t < T0(14)); p.visible = vis && !(t >= T0(10) + 1.0 && t < T0(13) && n % 4 !== 0) && !(t >= T0(10) + 1.6 && t < T0(13)); if (!p.visible) return; const dirn = n % 2 ? 1 : -1, z = (n % 4 < 2 ? -WZ : WZ) + (n % 3 - 1) * 0.5;
      const xx = t >= T0(13) ? -2.5 + (n % 6) * 1.0 : ((n * 4.1 + (t - T0(9)) * 2.4 * dirn) % 22 + 22) % 22 - 11; p.position.set(xx, WY - 1.4, z); p.rotation.y = t >= T0(13) ? (n % 2 ? 0.3 : Math.PI - 0.3) : (dirn > 0 ? Math.PI / 2 : -Math.PI / 2); });
    climbers.forEach(p => { const n = p.userData.n; p.visible = t >= T0(10) && t < T0(11); if (!p.visible) return; const k = clamp(((t - T0(10)) * 0.12 + n * 0.22) % 1, 0, 1); const step = Math.floor(k * 6), f = k * 6 - step; const s = n % 2 ? 1 : -1; const tw = towers[s > 0 ? 1 : 0];
      p.position.set(s * TX - s * 4.35 - s * 0.4, DECK + 1 + step * 3 + f * 3 + 0.1, (step % 2 ? 1 : -1) * (-2.5 + f * 5)); p.rotation.y = step % 2 ? Math.PI : 0; p.position.y += Math.abs(Math.sin(t * 3 + n)) * 0.05; });
    show(lbl.stairsL, t, T0(10) + 0.4, T0(11)); show(lbl.y1910, t, T0(10) + 1.6, T0(11)); show(lbl.closedL, t, T0(10) + 2.2, T0(11));
    gates.forEach((g, n) => { g.visible = t >= T0(10) + 2.0 + n * 0.1 && t < T0(13); if (g.visible) pop(g, t, T0(10) + 2.0 + n * 0.1); });
    puffB.position.set(TX - 4.8, DECK + 12.5, 3); show(puffB, t, T0(10) + 0.8, T0(10) + 2.6);
    // deck traffic (when closed)
    cars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; c.visible = t >= T0(6) && t < T0(9) || t >= T0(10) + 1.6 && t < T0(11); if (!c.visible) return; c.position.set(((n * 31 + t * 10 * dirn) % 120 + 120) % 120 - 60, DECK + 0.06, dirn > 0 ? -1.6 : 1.6); c.rotation.y = dirn > 0 ? 0 : Math.PI; });
    // bus S11-S12
    bus.visible = t >= T0(11) && t < T0(13); yikesB.visible = false;
    if (bus.visible) { const aL = leafL.rotation.z; let p, rz;
      if (t < tJ) { const x = lerp(-48, -0.3, prog(t, T0(11), tJ - T0(11), ease.in)); if (x < -PIV) { p = V3(x, DECK, -1.5); rz = 0; } else { const d = x + PIV; p = V3(-PIV + Math.cos(aL) * d, DECK + Math.sin(aL) * d, -1.5); rz = aL; } }
      else if (t < tLand) { const k = (t - tJ) / (tLand - tJ); const p0 = V3(-PIV + Math.cos(aL) * 11.2, DECK + Math.sin(aL) * 11.2, -1.5), p1 = V3(PIV - Math.cos(aL) * 7.5, DECK + Math.sin(aL) * 7.5, -1.5); p = p0.clone().lerp(p1, k); p.y += Math.sin(k * Math.PI) * 4.5; rz = lerp(0.35, -0.2, k); }
      else { const k = prog(t, tLand, 2.0, ease.out); const d = lerp(7.5, -20, k); if (d > 0) { p = V3(PIV - Math.cos(aL) * d, DECK + Math.sin(aL) * d, -1.5); rz = -aL; } else { p = V3(PIV - d, DECK, -1.5); rz = 0; } if (t < tLand + 0.25) p.y -= Math.sin(prog(t, tLand, 0.25) * Math.PI) * 0.3; }
      bus.position.copy(p).add(V3(0, 0.05, 0)); bus.rotation.set(0, 0, rz); yikesB.position.copy(p).add(V3(0, 6.2, 0)); show(yikesB, t, tJ - 0.4, tLand + 0.6); }
    show(lbl.y1952, t, T0(11) + 0.3, T0(12)); show(lbl.jump, t, tJ, T0(13));
    show(lbl.glassL, t, T0(13) + 0.6, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.5 && t < T0(15); if (s.visible) { const a = n * 0.39 + t * 0.5, r = 22 + (n % 3) * 5; s.position.set(Math.cos(a) * r, 6 + (n % 5) * 5 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * r * 0.7); } });
    // Gus
    gus.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GWALL); gus.rotation.set(0, 0.9 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(14)) { gus.visible = true; gus.position.set(0.6, WY - 1.4, WZ - 0.4); gus.rotation.set(0, 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(TOPFIN).add(V3(lerp(-8, 0, k), lerp(6, 0, k), lerp(8, 0, k))); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(-0.3, 2.6, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GWALL.x, GWALL.y + 0.4, GWALL.z], radius: 3.0, radius2: 14, height: 0.6, height2: 4.5, a0: -1.0, a1: 2.9, lookY: -0.8 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 2, 0], radius: 52, radius2: 32, height: 10, height2: 16, a0: 1.9, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 3, 0], radius: 30, radius2: 15, height: 4, height2: 1.5, a0: -0.9, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 8, 14], radius: 44, radius2: 30, height: 4, height2: 9, a0: 2.3, a1: 0.3, lookY: 2 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 8, 0], radius: 54, radius2: 38, height: 6, height2: 14, a0: 0.9, a1: -1.0, lookY: 4 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [-34, 8, -16], radius: 72, radius2: 60, height: 14, height2: 18, a0: 1.0, a1: 0.2, lookY: 4 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [TX, 18, 0], radius: 36, radius2: 28, height: 2, height2: 6, a0: 0.3, a1: 1.4, lookY: 2 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [IC.x + 2, 5, IC.z - 4], radius: 22, radius2: 14, height: 2, height2: 6, a0: -0.55, a1: 1.15, lookY: 1 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, WY, 0], radius: 42, radius2: 30, height: 4, height2: 8, a0: 0.9, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, WY - 6, 0], radius: 34, radius2: 26, height: 10, height2: 6, a0: -0.6, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [TX - 4, 14, 0], radius: 32, radius2: 24, height: 4, height2: 8, a0: -1.6, a1: -0.7, lookY: 6 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-33, 5, -1.5], radius: 34, radius2: 26, height: 9, height2: 6, a0: 0.45, a1: 0.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 7, -1.5], radius: 34, radius2: 26, height: 2, height2: 3.5, a0: -0.15, a1: 0.75, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [2, WY - 1, WZ], radius: 12, radius2: 8, height: 4, height2: 2.5, a0: 0.2, a1: 1.1, lookY: -1.5 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 10, 0], radius: 64, radius2: 50, height: 6, height2: 16, a0: 1.4, a1: 0.3, lookY: 4 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 6, 0], radius: 80, radius2: 66, height: 10, height2: 14, a0: 0.3, a1: 1.05, lookY: 12 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [TOPFIN.x, TOPFIN.y, TOPFIN.z], radius: 8, radius2: 5, height: 2.2, height2: 1.4, a0: 0.2, a1: 1.8, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.035);
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  dir.punch([T0(2), T0(3) + 1.9, T0(4) + 1.0, T0(6) + 1.6, T0(8) + 0.5, T0(10) + 2.2, tJ, tLand].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 1.2, T0(4) + 1.0, T0(5) + 1.0, T0(6) + 0.3, T0(6) + 1.4, T0(6) + 1.6, T0(7) + 0.4, T0(7) + 1.8, T0(8) + 0.5, T0(10) + 0.4, T0(10) + 1.6, T0(10) + 2.2, T0(11) + 0.3, tJ, T0(13) + 0.6, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.9, type: 'thud' }, { t: tLand, type: 'thud' }, { t: T0(14) + 0.3, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

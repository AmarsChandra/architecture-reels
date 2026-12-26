// Ark Nova — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { withFollow, HALL, DIMPLE_A, membrane, surf, tube, truck, tent, container, house, asphaltTexture, paverTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: small coastal town ----------------
  kit.plane(scene, [2400, 1300], 0xd9d0bb, [0, -0.06, -550]);
  const lotTex = asphaltTexture(true); lotTex.repeat.set(100 / 12, 80 / 12);
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(100, 80), new THREE.MeshStandardMaterial({ map: lotTex, roughness: 0.95 }));
  lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0.01, 0); lot.receiveShadow = true; scene.add(lot);
  const pav = paverTexture(); pav.repeat.set(30, 6);
  const prom = new THREE.Mesh(new THREE.PlaneGeometry(260, 30), new THREE.MeshStandardMaterial({ map: pav, roughness: 0.95 }));
  prom.rotation.x = -Math.PI / 2; prom.position.set(0, 0.02, 58); prom.receiveShadow = true; scene.add(prom);
  const roadTex = asphaltTexture(false); roadTex.repeat.set(60, 1);
  for (const [w, d, x, z, ry] of [[900, 10, 0, -48, 0], [500, 10, 58, -150, Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.95 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.015, z); m.receiveShadow = true; scene.add(m);
  }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(130, 9), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(-115, 0.015, 24); m.receiveShadow = true; scene.add(m); }
  for (let x = -440; x < 440; x += 8) kit.box(scene, [3.5, 0.03, 0.3], 0xf4f1ea, [x, 0.02, -48]);
  kit.plane(scene, [2400, 30], 0xeedfb8, [0, -0.04, 88]);                 // beach
  kit.water(scene, [2400, 1400], [0, -0.5, 800]);
  // houses
  const rH = rng(21), walls = [0xf4efe4, 0xe9dfcc, 0xd9c7a8, 0xf0e6d6], roofs = [0x3a4450, 0x4b5a6a, 0x6a4a3a, 0x2f3a44];
  const houses = [];
  const TX = -120, TZ = -105;   // temple site
  for (let x = -300; x <= 300; x += 15) for (let z = -300; z <= 72; z += 15) {
    if (x > -62 && x < 62 && z > -56 && z < 46) continue;          // lot + roads
    if (Math.abs(z + 48) < 9 || Math.abs(x - 58) < 9) continue;
    if (Math.hypot(x - TX, z - TZ) < 48) continue;
    if (x > -170 && x < 62 && z > -4 && z < 46) continue;               // truck entry lane
    if (z > 44 && Math.abs(x) < 130) continue;                       // promenade
    if (rH() > 0.82) continue;
    const w = 8 + rH() * 5, d = 6 + rH() * 4, h = 3.5 + rH() * (rH() < 0.2 ? 6 : 3);
    houses.push(house(kit, scene, [x + (rH() - 0.5) * 3, z + (rH() - 0.5) * 3], w, d, h, rH() < 0.5 ? 0 : Math.PI / 2, walls[Math.floor(rH() * 4)], roofs[Math.floor(rH() * 4)]));
  }
  for (let i = 0; i < 70; i++) { const x = -260 + rH() * 520, z = -260 + rH() * 330; if (x > -62 && x < 62 && z > -56) continue; kit.tree(scene, [x, 0, z], 1 + rH()); }
  for (let x = -120; x <= 120; x += 14) kit.tree(scene, [x, 0, 70], 1.3);
  // temple + cedars
  const temple = new THREE.Group(); temple.position.set(TX, 0, TZ); scene.add(temple);
  kit.box(temple, [30, 1.4, 22], 0xbdb6a8, [0, 0, 0]);
  kit.box(temple, [20, 6, 13], 0x8a3b2a, [0, 1.4, 0]);
  for (let x = -9; x <= 9; x += 3) kit.box(temple, [0.6, 6, 0.6], 0x5e2a1e, [x, 1.4, 6.9]);
  const roofT = new THREE.Mesh(new THREE.ConeGeometry(18, 7, 4), new THREE.MeshStandardMaterial({ color: 0x343b44, roughness: 0.8, flatShading: true }));
  roofT.rotation.y = Math.PI / 4; roofT.scale.set(1, 1, 0.72); roofT.position.set(0, 10.6, 0); roofT.castShadow = true; temple.add(roofT);
  const cedars = [], rC = rng(9);
  const cedarMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3e, roughness: 0.9, flatShading: true });
  const cedarAt = (x, z, s) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.9, 5, 0.9], 0x6e4b33, [0, 0, 0]);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.4 - k * 0.8, 6.5, 7), cedarMat); c.position.y = 6 + k * 3.6; c.castShadow = true; g.add(c); }
    g.scale.setScalar(s); cedars.push(g); return g;
  };
  for (let i = 0; i < 16; i++) { const a = Math.PI * 0.75 + (i / 15) * Math.PI * 1.5, r = 24 + rC() * 8; cedarAt(TX + Math.cos(a) * r, TZ + Math.sin(a) * r * 0.9, 1.1 + rC() * 0.5); }
  // logs + cart (S15)
  const cart = new THREE.Group(); scene.add(cart);
  kit.box(cart, [6, 0.4, 2.4], 0x7a5a3a, [0, 0.8, 0]);
  for (const x of [-2, 2]) for (const z of [1.3, -1.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 10), kit.mat(0x2b2b2b)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.6, z); cart.add(w); }
  const logMat = kit.mat(0xb07a4a);
  for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 6, 10), logMat); l.rotation.z = Math.PI / 2; l.position.set(0, 1.6 + Math.floor(k / 3) * 0.85, (k % 3 - 1) * 0.9 + (k >= 3 ? 0.45 : 0) * 0); l.castShadow = true; cart.add(l); }
  const puller = kit.person(cart, [3.6, 0, 0], 1.1);
  const panelStack = new THREE.Group(); scene.add(panelStack); panelStack.position.set(TX + 26, 0, TZ + 22);
  for (let k = 0; k < 7; k++) kit.box(panelStack, [5, 0.3, 2.6], 0xd6a46c, [0, k * 0.34, 0]);
  const cedarLbl = kit.label(scene, 'TEMPLE CEDAR', [TX + 6, 13.5, TZ + 12], 3.2); cedarLbl.visible = false;

  // boats
  const boats = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.6, 3.2], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [3.5, 1.8, 2.6], 0xf4f1ea, [-1, 1, 0]);
    boats.push({ g, z: [120, 140, 160, 115, 185, 205, 130][n], v: [9, -7, 6, -8, 7, 5, 11][n], x0: n * 70 });
  }
  on(t => boats.forEach(b => { const x = -260 + (((b.x0 + b.v * t) % 520) + 520) % 520; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // traffic
  const traffic = [];
  for (let n = 0; n < 10; n++) traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7]), x0: n * 52, v: n % 2 ? 11 : -12, z: n % 2 ? -46 : -50 });
  on(t => traffic.forEach(o => { const x = -260 + (((o.x0 + o.v * t) % 520) + 520) % 520; o.c.position.set(x, 0, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  // parked cars
  for (let i = 0; i < 14; i++) kit.car(scene, [-42 + i * 6.2, 0, -34], P.cars[(i * 3) % 7], Math.PI / 2);
  for (let i = 0; i < 6; i++) kit.car(scene, [-44, 0, -20 + i * 6.5], P.cars[(i * 5 + 1) % 7], 0);
  for (let i = 0; i < 12; i++) kit.car(scene, [-40 + i * 6.2, 0, -26.5], P.cars[(i * 2 + 3) % 7], Math.PI / 2);
  for (let i = 0; i < 7; i++) kit.car(scene, [44, 0, -18 + i * 6.2], P.cars[(i * 4 + 2) % 7], 0);
  for (let x = -48; x <= 48; x += 16) for (const z of [-40]) { kit.box(scene, [0.3, 7, 0.3], 0x5c6670, [x, 0, z]); kit.box(scene, [1.6, 0.3, 0.6], 0x5c6670, [x + 0.6, 7, z]); }
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 8), kit.mat(0xff7a2b)); c.position.set(-30 + i * 5.5, 0.45, 27.5); c.castShadow = true; scene.add(c); }
  for (let x = -165; x < -52; x += 9) { kit.tree(scene, [x, 0, 37 + (x % 2) * 2], 1.2 + ((x * 7) % 5) * 0.1); kit.car(scene, [x + 4.5, 0, 31], P.cars[((x * 3) % 7 + 7) % 7], Math.PI / 2); }
  // crowd at the front of the lot
  const crowd = kit.crowd(scene, 70, [-36, 31, 14, 39], 0, 5);
  const crowd2 = kit.crowd(scene, 50, [-60, 46, 60, 66], 0, 8);     // promenade strollers

  // ---------------- the hall ----------------
  const hall = new THREE.Group(); scene.add(hall);
  const mem = membrane(kit, hall);
  const memMat = mem.material;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100);
  const tb = tube(kit, hall); tb.visible = false;
  const tubeIdx = tb.geometry.index.count;
  const entrance = kit.box(hall, [5, 3.4, 6], 0xf4f1ea, [-6, 0, 15.5]);
  const door = kit.box(entrance, [3, 2.6, 0.1], 0x2d3a46, [0, -1.7, 3.05]);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 36, 16), kit.mat(0x8a45c4)); roll.rotation.x = Math.PI / 2; roll.castShadow = true; scene.add(roll);
  // fans on the east side
  const fans = [];
  for (const z of [-9, 0, 9]) {
    const g = new THREE.Group(); g.position.set(26.5, 0, z); scene.add(g);
    kit.box(g, [2.2, 1.0, 2.6], 0x5c6670, [0, 0, 0]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.22, 8, 20), kit.mat(0x3f4650)); ring.rotation.y = Math.PI / 2; ring.position.set(0, 2.2, 0); g.add(ring);
    const rot = new THREE.Group(); rot.position.set(0, 2.2, 0); g.add(rot);
    for (let k = 0; k < 4; k++) { const b = kit.box(rot, [0.08, 1.1, 0.4], 0xffd84a, [0, 0.1, 0], { center: true }); b.position.y = 0; b.geometry = b.geometry.clone(); b.geometry.translate(0, 0.55, 0); b.rotation.x = k * Math.PI / 2; }
    const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 6, 12), kit.mat(0xd0d4d8)); duct.rotation.z = Math.PI / 2; duct.position.set(-3, 1.2, 0); g.add(duct);
    fans.push({ g, rot });
  }
  // pressure arrows (S11)
  const arrows = [], arrowMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.35 });
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * 0.95 + (i % 7) / 6 * Math.PI * 0.9, el = i < 7 ? 0.25 : 0.75;
    const d = V3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)).normalize();
    const p = surf(d).lerp(V3(0, 6, 0), 0.28);
    const g = new THREE.Group(); g.position.copy(p); g.quaternion.setFromUnitVectors(V3(0, 1, 0), d); scene.add(g);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.4, 8), arrowMat); sh.position.y = 1.2; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 10), arrowMat); hd.position.y = 3.0; g.add(hd);
    g.visible = false; arrows.push(g);
  }
  // interior: stage, benches, audience, musicians, cedar reflector panels
  const inside = new THREE.Group(); scene.add(inside); inside.visible = false;
  const wood = kit.mat(0xd6a46c), woodDark = kit.mat(0xb07a4a);
  kit.box(inside, [7, 1.0, 16], 0xb07a4a, [11, 0, -1]);
  const musicians = [];
  for (let i = 0; i < 8; i++) { const p = kit.person(inside, [9 + (i % 2) * 2.4, 1.0, -7 + Math.floor(i / 2) * 3.4], 1); p.rotation.y = -Math.PI / 2; musicians.push(p); kit.box(inside, [0.5, 1.1, 0.35], 0x7a4a2a, [8.5 + (i % 2) * 2.4, 1.0, -6.4 + Math.floor(i / 2) * 3.4]); }
  const audience = [];
  for (let r = 0; r < 6; r++) for (let b = 0; b < 3; b++) {
    const x = 4 - r * 2.6, z = -8 + b * 6.5;
    kit.box(inside, [0.9, 0.5, 5.2], 0xd6a46c, [x, 0, z]);
    kit.box(inside, [0.2, 0.9, 5.2], 0xb07a4a, [x - 0.45, 0.5, z]);
    for (let s = 0; s < 4; s++) { const p = kit.person(inside, [x, 0.0, z - 1.9 + s * 1.27], 0.95); audience.push(p); }
  }
  const reflectors = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(); scene.add(g); inside.add(g);
    const x = 9 - i * 3.6, y = 11.5 - Math.abs(i - 2) * 0.5;
    g.position.set(x, y, -1 + ((i % 2) ? 3 : -3)); g.rotation.z = 0.35 - i * 0.04; g.rotation.x = (i % 2 ? 0.25 : -0.25);
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 6), wood); m.castShadow = true; g.add(m);
    reflectors.push(g);
  }
  for (const z of [-11]) for (let i = 0; i < 3; i++) { const m = kit.box(inside, [3.4, 3.6, 0.25], 0xd6a46c, [8 - i * 6, 3.2, z]); m.rotation.y = z > 0 ? -0.3 : 0.3; }
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffd66b, emissiveIntensity: 0.8, transparent: true, opacity: 0.8 });
  const sound = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), ringMat.clone()); scene.add(m); m.visible = false; sound.push(m); }
  const lblPanels = kit.label(scene, 'WOOD REFLECTORS', [0, 18.5, -2], 3.2); lblPanels.visible = false;

  // ---------------- tent (S1-S2) ----------------
  const tn = tent(kit, scene); tn.visible = false;
  const streaks = [];
  for (let i = 0; i < 26; i++) { const s = kit.box(scene, [5 + (i % 3) * 2, 0.12, 0.12], 0xffffff, [0, 0, 0], { center: true }); s.castShadow = false; s.visible = false; streaks.push(s); }
  const tinRings = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 5, 9), ringMat.clone()); scene.add(m); m.visible = false; tinRings.push(m); }
  const huh = kit.bubble(scene, 'Clank?', [-7, 5.2, 17], 2.2); huh.visible = false;
  const listener = kit.person(scene, [-10.5, 0, 19.5], 1.1); listener.visible = false;

  // ---------------- containers (S3-S4) ----------------
  const cCols = [0xc0503a, 0x3f7fb8, 0x3f9a5c, 0xd9a03a, 0x7a5aa8, 0xc0503a];
  const boxes = [];
  for (let l = 0; l < 3; l++) for (const z of [-7, 7]) for (const x of [-6.1, 6.1]) {
    const c = container(kit, scene, cCols[(boxes.length * 5) % 6]); c.userData.final = V3(x, l * 2.6, z); c.visible = false; boxes.push(c);
  }
  const liftBox = container(kit, scene, 0xe8402f); liftBox.visible = false;
  const cr = kit.crane(scene, [24, -14], 32, 34); cr.group.visible = false;
  const lblHeavy = kit.label(scene, 'HEAVY!', [0, 0, 0], 3.2, { color: '#ffd84a' }); lblHeavy.visible = false;

  // ---------------- truck ----------------
  const trk = truck(kit, scene); const TRK = V3(30, 0, 24);
  const bundle = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 2.3, 4, 2, 2), new THREE.MeshStandardMaterial({ color: 0x8a45c4, roughness: 0.5, flatShading: true }));
  bundle.castShadow = true; trk.userData.bed.add(bundle); bundle.position.set(-1.8, 2.3, 0);
  const strap = kit.box(trk.userData.bed, [0.3, 2.3, 2.4], 0x2b2b2b, [-1.8, 1.2, 0]);

  // ---------------- labels ----------------
  const lblMm = kit.label(scene, '0.6 mm', [4, 5.5, 3], 2.4); lblMm.visible = false;
  const lblHrs = kit.label(scene, '≈ 2 HOURS', [4, 27, 0], 4.2); lblHrs.visible = false;
  const rodMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const rodH = kit.rod(scene, [-25, 0, 4], [-25, 18, 4], 0.25, 0, { material: rodMat });
  const rodW = kit.rod(scene, [-25, 0.6, -15], [-25, 0.6, 15], 0.25, 0, { material: rodMat });
  const rodL = kit.rod(scene, [-18, 0.6, 22], [18, 0.6, 22], 0.25, 0, { material: rodMat });
  [rodH, rodW, rodL].forEach(r => (r.visible = false));
  const lbl18 = kit.label(scene, '18 m', [-25, 20.2, 4], 3.4), lbl30 = kit.label(scene, '30 m', [-27, 1.4, 12], 3.4), lbl36 = kit.label(scene, '36 m', [2, 1.4, 27], 3.4);
  [lbl18, lbl30, lbl36].forEach(l => (l.visible = false));
  const warn = kit.label(scene, '!', [0, 23, 0], 10, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const again = kit.bubble(scene, 'Again!', [0, 0, 0], 2.2); again.visible = false;
  const title = kit.label(scene, 'ARK NOVA', [0, 31, 0], 9); title.visible = false;
  const sub = kit.label(scene, 'Matsushima, Japan', [0, 24.6, 0], 4.6); sub.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.85); nextB.visible = false;

  // slide path on the hall's front-left face (directions)
  const slideDirs = [V3(-0.05, 1, 0.12), V3(-0.3, 0.88, 0.36), V3(-0.55, 0.6, 0.55), V3(-0.7, 0.3, 0.66), V3(-0.72, 0.1, 0.69)];
  const slideCurve = new THREE.CatmullRomCurve3(slideDirs.map(d => surf(d).addScaledVector(d.clone().normalize(), 0.7)));
  const endP = slideCurve.getPoint(1).clone(), outw = V3(endP.x, 0, endP.z).normalize();
  const landP = endP.clone().addScaledVector(outw, 3.5); landP.y = 0;
  const slideEnd = landP.clone().add(V3(-3.5, 0, 3.5));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const wAt = (re, i) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)); return w ? w.s : null; };
  const frac = (i, f) => T0(i) + D(i) * f;
  const GUS0 = TRK.clone().add(V3(4.6, 3.6, 0));   // cab roof (truck faces +x)

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.6));

    // crowds shuffle
    crowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z);
      const walkIn = t >= T0(14) && t < T0(15) ? prog(t, T0(14), D(14) * 1.6, ease.linear) : 0;
      p.position.x = x0 + Math.sin(t * 0.8 + n) * 0.6 + walkIn * (-6 - x0) * 0.7; p.position.z = z0 + walkIn * (19 - z0) * 0.7;
      p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.15; });
    crowd2.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (n % 2 ? 1.6 : -1.4)) % 120 + 120) % 120; });

    // ---- truck ----
    let tp = TRK.clone(), tRot = 0, bedY = 0;
    if (t < T0(1)) { const k = prog(t, 0, T1(0) + 0.7, q => 1 - (1 - q) * (1 - q)); tp.x = lerp(-95, TRK.x + 2, k); }
    if (t >= T0(16)) { const k = prog(t, frac(16, 0.82), D(16) * 0.3, ease.in); tp.x = TRK.x + k * 70; }
    if (t >= T0(17)) tp.x = TRK.x;
    if (t >= T0(3) && t < T0(5)) { const lift = prog(t, frac(4, 0.15), 0.5); bedY = -0.25 * (1 - lift) + 0.18 * Math.sin(clamp((t - frac(4, 0.15)) / 1.2) * Math.PI * 4) * Math.exp(-(t - frac(4, 0.15)) * 2) * (lift > 0); }
    trk.position.copy(tp); trk.rotation.y = tRot; trk.userData.bed.position.y = bedY;
    trk.userData.cab.position.y = t < T0(1) ? Math.abs(Math.sin(t * 9)) * 0.05 : 0;
    const bundleOn = t < T0(1) || (t >= frac(16, 0.7) && t < T0(17));
    bundle.visible = bundleOn; strap.visible = bundleOn;

    // ---- tent ----
    const tentOn = t >= T0(1) && t < T0(3);
    tn.visible = tentOn;
    if (tentOn) {
      const k = prog(t, T0(1) + 0.2, 0.9, ease.back); tn.scale.set(1, Math.max(0.01, k), 1);
      const wind = t >= T0(2) ? 1 : 0.15;
      tn.userData.panels.forEach((p, i) => { p.rotation.x = wind * (0.22 * Math.sin(t * 9 + i * 0.9) + 0.12 * Math.sin(t * 17 + i * 2.1)); });
      tn.userData.flag.rotation.y = Math.sin(t * 12) * 0.5 * (wind + 0.3);
      tn.rotation.z = t >= T0(2) ? Math.sin(t * 6) * 0.015 : 0;
    }
    streaks.forEach((s, i) => { s.visible = t >= T0(2) && t < T0(3); if (s.visible) { const u = ((t - T0(2)) * (0.9 + (i % 5) * 0.15) + i / 26) % 1; s.position.set(lerp(-40, 40, u), 2 + (i * 37 % 14), -14 + (i * 53 % 34)); } });
    tinRings.forEach((m, i) => { m.visible = t >= T0(2) + 0.5 && t < T0(3); if (m.visible) { const u = ((t - T0(2) - 0.5) * 0.7 + i / 4) % 1; m.position.set(-4 - u * 6, 4 + Math.sin(t * 13 + i) * 0.6, 14.5 + u * 6); m.scale.setScalar(0.6 + u * 3); m.rotation.set(0.3 * Math.sin(t * 11 + i), 0.4, 0); m.material.opacity = 0.9 * (1 - u); } });
    listener.visible = t >= T0(2) && t < T0(3);
    showPop(huh, t, frac(2, 0.55), T0(3));

    // ---- containers ----
    boxes.forEach((c, n) => {
      c.visible = t >= T0(3) && t < T0(6);
      if (!c.visible) return;
      const ta = T0(3) + 0.15 + n * 0.16, k = prog(t, ta, 0.45, ease.in);
      c.position.copy(c.userData.final); c.position.y += (1 - k) * 25; c.visible = t >= ta;
      const sink = prog(t, T0(5) + 0.2 + (n % 6) * 0.08, 0.8, ease.in);
      c.position.y -= sink * 9; c.rotation.z = sink * 0.3 * (n % 2 ? 1 : -1);
    });
    const cOn = t >= T0(3) && t < T0(6);
    cr.group.visible = cOn;
    liftBox.visible = cOn;
    if (cOn) {
      const onBed = TRK.clone().add(V3(-1.6, 1.2 + bedY, 0)), top = V3(0, 7.8, 0);
      const k = prog(t, frac(4, 0.15), D(4) * 0.8, ease.inOut);
      const p = k < 0.4 ? onBed.clone().lerp(onBed.clone().setY(14), k / 0.4) : onBed.clone().setY(14).lerp(top.clone().setY(14), clamp((k - 0.4) / 0.4)).lerp(top, clamp((k - 0.8) / 0.2));
      const sink = prog(t, T0(5) + 0.2, 0.8, ease.in); p.y -= sink * 12;
      liftBox.position.copy(p); liftBox.rotation.y = lerp(0, Math.PI / 2, clamp((k - 0.4) / 0.4)) + Math.sin(t * 3) * 0.04 * (k > 0 && k < 1);
      cr.aim(p.x, p.y + 2.6, p.z);
      lblHeavy.position.set(p.x, p.y + 6.5, p.z);
    }
    showPop(lblHeavy, t, frac(4, 0.3), T0(5));

    // ---- membrane state ----
    let inflate = 1, dimple = 1, sag = 0, wob = 0, pack = 0, unroll = 1;
    const memOn = t >= T0(5) + 0.3 && !(t >= frac(16, 0.72) && t < T0(17));
    if (t < T0(9)) dimple = 1;
    if (t < T0(7)) inflate = 0;
    else if (t < T0(8)) inflate = prog(t, T0(7) + 0.3, D(7) - 0.4, ease.inOut);
    if (t >= T0(5) && t < T0(6)) unroll = prog(t, T0(5) + 0.4, D(5) - 0.5, ease.inOut);
    if (t >= T0(9) && t < T0(10)) { dimple = 0; sag = 0.55 + 0.25 * Math.sin((t - T0(9)) * 6); }
    if (t >= T0(10) && t < T0(11)) { const k = prog(t, T0(10) + 0.4, 1.6, ease.out); dimple = k; sag = (1 - k) * 0.6; wob = 0; }
    if (t >= T0(16) && t < T0(17)) { inflate = 1 - prog(t, T0(16) + 0.2, D(16) * 0.4, ease.inOut); pack = prog(t, frac(16, 0.45), D(16) * 0.22, ease.inOut); }
    mem.visible = memOn && pack < 0.97;
    if (mem.visible) {
      mem.userData.set({ inflate, dimple, sag, wob, t, pack, packAt: [TRK.x - 1.8, 1.5, TRK.z] });
      mem.scale.x = Math.max(0.01, unroll); mem.position.x = -21 * (1 - unroll);
    }
    roll.visible = t >= T0(5) && t < T0(6) && unroll < 0.995;
    if (roll.visible) { roll.position.set(-21 + 42 * unroll, 1.2 - unroll * 0.6, 0); const r = 1.4 - unroll * 0.9; roll.scale.set(r, 1, r); roll.rotation.y = 0; }
    // x-ray (S10) and cutaway (S11, S13)
    const xr = t >= T0(10) && t < T0(11) ? prog(t, T0(10), 0.4) * (1 - prog(t, T1(10) - 0.4, 0.4)) : 0;
    const cut = (t >= T0(11) && t < T0(12)) || (t >= T0(13) && t < T0(14));
    memMat.clippingPlanes = cut ? [clip] : [];
    if (cut) { const t0 = t < T0(12) ? T0(11) : T0(13); clip.constant = lerp(20, 1.5, prog(t, t0, 0.7, ease.out)); }
    memMat.transparent = xr > 0; memMat.opacity = 1 - 0.6 * xr; memMat.depthWrite = xr < 0.3;
    tb.visible = t >= T0(10) && t < T0(16) + 0.3 && dimple > 0.05 && mem.visible;
    if (tb.visible) { const g = t < T0(11) ? prog(t, T0(10) + 0.3, 1.6, ease.out) : 1; tb.geometry.setDrawRange(0, Math.floor(tubeIdx * g / 3) * 3); }
    entrance.visible = t >= T0(8) && mem.visible && inflate > 0.95 && !cut;
    fans.forEach((f, i) => { f.g.visible = t >= T0(7) - 0.01 && t < T0(17) && !(t >= T0(14) && t < T0(16)); f.rot.rotation.x = t * (14 + i * 2); });
    arrows.forEach((a, i) => { a.visible = t >= T0(11) + 0.6 && t < T0(12); if (a.visible) { const k = prog(t, T0(11) + 0.6 + i * 0.07, 0.4, ease.back); a.scale.setScalar(Math.max(0.01, k * (0.85 + 0.2 * Math.sin(t * 8 + i)))); } });
    inside.visible = (t >= T0(11) && t < T0(12)) || (t >= T0(13) && t < T0(14));
    audience.forEach((p, n) => { p.visible = t >= T0(13); p.position.y = 0.25 + Math.abs(Math.sin(t * 5 + n)) * 0.06; });
    musicians.forEach((p, n) => (p.visible = t >= T0(13)));
    reflectors.forEach((r, i) => { r.visible = t >= T0(13) + 0.3 + i * 0.12 || (t >= T0(11) && t < T0(12)); if (t >= T0(13) && t < T0(14)) { const k = prog(t, T0(13) + 0.3 + i * 0.12, 0.5, ease.back); r.scale.setScalar(Math.max(0.01, k)); } else r.scale.setScalar(1); });
    sound.forEach((m, i) => {
      m.visible = t >= T0(13) + 1.0 && t < T0(14);
      if (!m.visible) return;
      const u = ((t - T0(13) - 1.0) * 0.6 + i / 6) % 1;
      if (i % 2 === 0) { m.position.set(10 - u * 4, 3 + u * 7, -1); m.rotation.set(0, 0, 0.6); m.scale.setScalar(1 + u * 4); }
      else { m.position.set(2 - u * 10, 10 - u * 6, -1); m.rotation.set(0, Math.PI / 2 * 0, -0.7); m.scale.setScalar(2 + u * 3); }
      m.material.opacity = 0.85 * (1 - u);
    });
    showPop(lblPanels, t, T0(13) + 1.2, T0(14));

    // ---- labels ----
    lblMm.position.set(lerp(-2, 6, prog(t, T0(6), D(6), ease.linear)), 5.0, 4);
    showPop(lblMm, t, frac(6, 0.62), T0(7));
    showPop(lblHrs, t, (wAt(/hour/i, 7) ?? frac(7, 0.6)) - 0.2, T0(8));
    const g18 = wAt(/18|eigh/i, 8) ?? frac(8, 0.15), g30 = wAt(/30|thirty/i, 8) ?? frac(8, 0.45), g36 = wAt(/36/i, 8) ?? frac(8, 0.7);
    const inS8 = t >= T0(8) && t < T0(9);
    kit.growRod(rodH, inS8 ? prog(t, g18 - 0.3, 0.6, ease.out) : 0);
    kit.growRod(rodW, inS8 ? prog(t, g30 - 0.3, 0.6, ease.out) : 0);
    kit.growRod(rodL, inS8 ? prog(t, g36 - 0.3, 0.6, ease.out) : 0);
    showPop(lbl18, t, g18, T0(9)); showPop(lbl30, t, g30, T0(9)); showPop(lbl36, t, g36, T0(9));
    showPop(warn, t, T0(9) + 0.4, T0(10)); if (warn.visible) warn.position.y = 24 + Math.sin(t * 10) * 0.6;

    // ---- cedar cart (S15) ----
    const cartOn = t >= T0(15) && t < T0(16);
    cart.visible = cartOn; panelStack.visible = cartOn;
    if (cartOn) { const k = prog(t, T0(15), D(15), ease.linear); cart.position.set(TX + 6 + k * 16, 0, TZ + 20 + k * 3); cart.rotation.y = -0.18; puller.position.y = Math.abs(Math.sin(t * 8)) * 0.1; }
    panelStack.children.forEach((p, k) => (p.visible = !cartOn || t > T0(15) + 0.3 + k * 0.3));
    showPop(cedarLbl, t, T0(15) + 0.6, T0(16));

    // ---- Gus ----
    let gOn = false;
    if (t >= T0(12) && t < T0(13)) {
      gOn = true;
      const tl = T0(12) + 1.1, ts = tl + 0.5, te = T1(12) - 0.9;
      if (t < tl) { const k = prog(t, T0(12), 1.1, ease.out); const p0 = slideCurve.getPoint(0); gus.position.set(p0.x + lerp(14, 0, k), p0.y + lerp(9, 0.1, k), p0.z + lerp(10, 0, k)); gus.rotation.set(0, -2.3, 0); gus.userData.flap(t, true); }
      else if (t < ts) { const p0 = slideCurve.getPoint(0); gus.position.copy(p0); gus.rotation.set(0, -2.3, 0); gus.userData.flap(t, false); }
      else if (t < te) {
        const s = prog(t, ts, te - ts, q => q * q), p = slideCurve.getPoint(s), tg = slideCurve.getTangent(s);
        gus.position.copy(p); gus.rotation.set(0, Math.atan2(-tg.z, tg.x), Math.asin(clamp(tg.y, -1, 1)) * 0.9); gus.userData.flap(t, false);
        for (const w of gus.children) if (w.userData.side) w.rotation.x = 0.9 * w.userData.side;
      } else { const k = prog(t, te, 0.8, ease.linear); if (k < 0.45) { const f = k / 0.45; gus.position.copy(endP).lerp(landP, f); gus.position.y = endP.y * (1 - f * f); gus.rotation.set(0, 2.4, -0.6 * (1 - f)); } else { const f = ease.out((k - 0.45) / 0.55); gus.position.copy(landP).lerp(slideEnd, f); gus.position.y = Math.abs(Math.sin(f * Math.PI)) * 0.8; gus.rotation.set(0, 2.4 + f * 0.6, 0); } gus.userData.flap(t, false); }
      again.position.copy(slideEnd).add(V3(0.6, 2.6, 0.6));
      showPop(again, t, te + 0.3, T0(13));
    } else again.visible = false;
    if (t >= T0(18) - 0.01) {
      gOn = true; gus.position.copy(GUS0); gus.rotation.set(0, -0.25 + Math.sin(t * 2.2) * 0.15, Math.sin(t * 7) * 0.06); gus.userData.flap(t * 0.3, (t - T0(18)) % 1.2 < 0.35);
    }
    gus.visible = gOn;
    nextB.position.copy(GUS0).add(V3(1.1, 0.75, -0.7));
    showPop(nextB, t, T0(18) + 0.35, 1e9);
    showPop(title, t, T0(17) + 0.5, T0(18));
    showPop(sub, t, T0(17) + 1.0, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.22, drift: 0.45 }));
  const truckX = t => trk.position.x;
  dir.follow(0, (t, u) => { const x = truckX(t); return { pos: [x - 10 + u * 6, 2.6 + u * 1.2, 45 - u * 4], look: [x + 3, 2.2, 24] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 36, radius2: 27, height: 5, height2: 10, a0: 1.4, a1: -0.8, lookY: 5 }, push: 0, drift: 0 })
    .add({ t0: T0(2), from: { pos: [-26, 3, 30], look: [-4, 5, 8] }, to: { pos: [6, 6, 31], look: [2, 5.5, 6] } })
    .add({ t0: T0(3), from: { pos: [-12, 8, 52], look: [14, 4, 10] }, to: { pos: [12, 13, 60], look: [16, 5, 12] }, drift: 0.5 })
    .add({ t0: T0(5), from: { pos: [-34, 4, 30], look: [-14, 0, 2] }, to: { pos: [18, 6, 32], look: [16, 0, 0] } })
    .add({ t0: T0(6), from: { pos: [-15, 2.4, 12], look: [-4, 0.2, 0] }, to: { pos: [12, 1.8, 6], look: [18, 0.2, -4] } })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 44, radius2: 34, height: 5, height2: 14, a0: 1.5, a1: -0.2, lookY: 7 }, push: 0, drift: 0 })
    .add({ t0: T0(8), from: { pos: [-64, 8, 52], look: [-6, 8, 6] }, to: { pos: [-36, 13, 58], look: [-2, 9, 6] }, drift: 0.5 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 34, radius2: 28, height: 8, height2: 14, a0: 1.7, a1: -0.9, lookY: 8 }, push: 0, drift: 0 })
    .add({ t0: T0(11), from: { pos: [34, 9, 34], look: [0, 7, -3] }, to: { pos: [-30, 8, 32], look: [0, 7, -3] }, push: 0.15, drift: 0.2 })
    .follow(T0(12), (t, u) => { const g = gus.position; const dy = g.y > 7 ? 5.5 : 1.2 + g.y * 0.6; return { pos: [g.x - 6 + u * 2, g.y + dy, g.z + 14 - u * 2], look: [g.x, g.y + 0.8, g.z] }; })
    .add({ t0: T0(13), from: { pos: [-28, 7, 30], look: [2, 5, -2] }, to: { pos: [28, 8, 30], look: [4, 5, -2] }, push: 0.15, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [50, 12, 150], look: [-10, 4, 40] }, to: { pos: [6, 6.5, 56], look: [-4, 6, 0] } })
    .add({ t0: T0(15), from: { pos: [TX - 22, 4, TZ + 40], look: [TX + 4, 6, TZ + 10] }, to: { pos: [TX + 24, 5, TZ + 38], look: [TX + 16, 4, TZ + 16] } })
    .add({ t0: T0(16), from: { pos: [30, 12, 54], look: [6, 3, 6] }, to: { pos: [64, 7, 40], look: [34, 2, 22] } })
    .add({ t0: T0(17), from: { pos: [66, 9, 80], look: [0, 11, 0] }, to: { pos: [38, 14, 54], look: [0, 13, 0] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(18), from: { pos: [GUS0.x + 4.4, GUS0.y + 3.0, GUS0.z + 6.2], look: [GUS0.x - 0.3, GUS0.y + 2.3, GUS0.z] }, to: { pos: [GUS0.x + 3.1, GUS0.y + 2.4, GUS0.z + 4.4], look: [GUS0.x - 0.3, GUS0.y + 1.95, GUS0.z] }, ease: ease.linear, push: 0, drift: 0.9 });
  dir.punch([wAt(/500/, 0), T0(2), T0(4), T0(5), wAt(/\.6|0/, 6), wAt(/hour/i, 7), wAt(/18|eigh/i, 8), T0(9), T0(10), T0(11), T1(12) - 0.9, T0(13), T0(16), wAt(/1|\.7/, 16), T0(17) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 8 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [frac(2, 0.55), frac(4, 0.3), frac(6, 0.62), T0(9) + 0.4, T0(13) + 1.2, T0(15) + 0.6, T0(17) + 0.5, T0(18) + 0.35].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.6, type: 'thud' }, { t: frac(4, 0.95), type: 'thud' }, { t: T1(7) - 0.4, type: 'ding' }, { t: T0(10) + 1.6, type: 'ding' }, { t: T1(12) - 0.9, type: 'thud' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

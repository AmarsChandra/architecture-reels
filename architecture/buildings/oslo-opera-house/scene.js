// Oslo Opera House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 2008; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- harbour ----------------
  kit.water(scene, [3000, 3000], [0, -0.6, 0]);
  kit.box(scene, [600, 1.2, 400], 0x9a9e8a, [0, -1.2, 6 - 200]);           // land, top y=0, quay at z=6
  kit.box(scene, [600, 0.3, 1.2], 0x6a6a66, [0, -0.2, 5.6]);               // quay edge
  kit.plane(scene, [90, 34], 0x8a8a84, [0, 0.01, -8]);                      // plaza
  const hills = []; for (let n = 0; n < 9; n++) { const h = new THREE.Mesh(new THREE.SphereGeometry(60 + n * 8, 16, 10), kit.mat(0x5f7f55)); h.scale.y = 0.35; h.position.set(-300 + n * 75, -6, -330 - (n % 3) * 40); scene.add(h); hills.push(h); }
  { for (let n = 0; n < 7; n++) { const h = new THREE.Mesh(new THREE.SphereGeometry(70, 16, 10), kit.mat(0x5a7a55)); h.scale.y = 0.3; h.position.set(-260 + n * 90, -8, 330); scene.add(h); } }
  // city behind (barcode towers + blocks)
  const city = new THREE.Group(); scene.add(city);
  for (let n = 0; n < 12; n++) kit.box(city, [6 + (n % 3), 24 + (n * 7) % 16, 14], [0xe8e8e4, 0x4a4e58, 0x9aa4b0, 0xd8d0c0][n % 4], [-70 + n * 12, 0, -110]);
  for (let n = 0; n < 70; n++) { const x = -200 + rnd() * 400, z = -125 - rnd() * 120; if (Math.abs(x) < 30 && z > -80) continue; kit.box(city, [8 + rnd() * 8, 8 + rnd() * 20, 8 + rnd() * 8], [0xd8c8b0, 0xc8b8a0, 0xe0dcd0, 0xa89880, 0xb8c0c8][n % 5], [x, 0, z]); }
  for (let n = 0; n < 24; n++) { const x = 80 + rnd() * 120, z = -30 - rnd() * 60; kit.box(city, [8 + rnd() * 6, 6 + rnd() * 14, 8 + rnd() * 6], [0xd8c8b0, 0xc8b8a0, 0xe0dcd0][n % 3], [x, 0, z]); }
  for (let n = 0; n < 24; n++) { const x = -90 - rnd() * 100, z = -30 - rnd() * 60; kit.box(city, [8 + rnd() * 6, 6 + rnd() * 14, 8 + rnd() * 6], [0xd8c8b0, 0xc8b8a0, 0xe0dcd0][n % 3], [x, 0, z]); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 14; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(6 + k * 2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 6 - 6, Math.sin(k) * 2, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-200 + n * 30, 60 + (n % 3) * 8, -150 + (n % 4) * 80); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 14; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0xeeeeee, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 34 + (n % 4) * 8, h: 22 + (n % 5) * 3, s: 0.22 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const boats = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); kit.box(g, [6, 1.2, 2.4], [0xf4f4f4, 0xd84a3a, 0x2a4a8a][n % 3], [0, -0.6, 0]); kit.box(g, [2.4, 1.4, 1.8], 0xffffff, [-0.6, 0.6, 0]); g.userData.n = n; scene.add(g); boats.push(g); }
  const ripples = []; for (let n = 0; n < 16; n++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); r.rotation.x = -Math.PI / 2; r.userData = { x: -50 + rnd() * 110, z: 14 + rnd() * 50, ph: rnd() }; scene.add(r); ripples.push(r); }
  const BOL = V3(18, 0, 5.2); kit.box(scene, [0.9, 1.0, 0.9], 0x2a2a2a, [BOL.x, 0, BOL.z]); kit.box(scene, [1.1, 0.2, 1.1], 0x2a2a2a, [BOL.x, 1.0, BOL.z]);
  const GB = V3(BOL.x, 1.2, BOL.z);

  // ---------------- the building ----------------
  const WHITE = 0xf2f0ea, GREY = 0x9a9a96;
  const bld = new THREE.Group(); scene.add(bld);
  const body = kit.box(bld, [30, 12, 12], 0xe4e2da, [-2, 0, -14]);                     // z -20..-8
  const plate = kit.box(bld, [30.4, 0.6, 12.4], GREY, [-2, 12, -14], { unique: true });
  const tower = new THREE.Group(); bld.add(tower); kit.box(tower, [16, 24, 13], 0xc8ccd2, [4, 0, -15]);
  for (let k = 0; k < 15; k++) kit.box(tower, [0.25, 23.6, 0.2], 0x9aa0a8, [-3.5 + k * 1.07, 0.2, -8.45]);
  for (let k = 0; k < 11; k++) kit.box(tower, [0.2, 23.6, 0.25], 0x9aa0a8, [12.05, 0.2, -21 + k * 1.2]);
  const door = kit.box(bld, [4, 4, 0.3], 0x4a3a2a, [-2, 0, -7.9]);
  // front ramp pivot (hinge at top edge z=-8, y=12.3)
  const frontP = new THREE.Group(); frontP.position.set(-2, 12.3, -8); bld.add(frontP);
  const FL = 22, WL = 26;
  const frontM = kit.box(frontP, [30, 0.6, FL], GREY, [0, -0.3, FL / 2], { center: true, unique: true });
  const westP = new THREE.Group(); westP.position.set(-17, 12.3, -14); bld.add(westP);
  const westM = kit.box(westP, [WL, 0.6, 12.4], GREY, [-WL / 2, -0.3, 0], { center: true, unique: true });
  const ANGF = 0.611, ANGW = 0.481;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x6a8aa8, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 });
  const glass = kit.box(bld, [26, 8.4, 0.3], 0, [-2, 0, -3.2], { material: glassMat }); glass.visible = false;
  for (let k = 0; k < 9; k++) { const m = kit.box(glass, [0.15, 8.4, 0.35], 0x2a2a2a, [-12 + k * 3, -4.2, 0]); }
  // slabs on the front ramp (local to the ramp)
  const slabs = [], slabG = new THREE.Group(); frontP.add(slabG); slabG.position.z = 0;
  const SC = [0xffffff, 0xf4f2ec, 0xeae6dc, 0xf8f6f0];
  for (let i = 0; i < 15; i++) for (let j = 0; j < 11; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 1.9), new THREE.MeshStandardMaterial({ color: SC[(i * 7 + j * 3) % 4], roughness: 0.5 })); m.receiveShadow = true; const hx = -14 + i * 2, hz = 1 + j * 2; m.userData = { hx, hz, k: (i + j * 1.7) / 30 + rnd() * 0.25, pat: ((i * 3 + j * 5) % 7 === 0) || (i % 5 === 2 && j % 3 !== 1) }; m.position.set(hx, 0.07, hz); m.visible = false; slabG.add(m); slabs.push(m); }
  const westSlab = new THREE.Mesh(new THREE.BoxGeometry(WL, 0.14, 12.4), new THREE.MeshStandardMaterial({ color: WHITE })); westSlab.position.set(-WL / 2, 0.07, 0); westP.add(westSlab); westSlab.visible = false;
  const ROOFTOP = V3(-12, 12.3, -9.5);

  // fortress extras (S3)
  const gate = new THREE.Group(); scene.add(gate); gate.visible = false;
  { for (const x of [-5, 1]) kit.box(gate, [0.4, 2.4, 0.4], 0xc8a040, [x, 0, -2]); kit.box(gate, [6.4, 0.3, 0.3], 0xc8a040, [-2, 2.4, -2]); }
  const gatePeople = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; p.userData.n = n; gatePeople.push(p); }
  const tix = L('TICKETS ONLY', [-2, 4.2, -1.8], 1.4, { color: '#ffd23a' });
  // roof walkers (S5+)
  const walkers = []; for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; p.userData = { n, x: -15 + rnd() * 26, ph: rnd(), sp: 0.04 + rnd() * 0.04 }; walkers.push(p); }
  const rampY = z => 12.3 - (z + 8) * Math.tan(ANGF);
  // stains (S6)
  const stains = []; for (let n = 0; n < 14; n++) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.8 + rnd() * 0.8, 10), new THREE.MeshBasicMaterial({ color: 0x5a5448, transparent: true, opacity: 0.7 })); s.rotation.x = -Math.PI / 2; s.position.set(-13 + rnd() * 26, 0.02, 3 + rnd() * 16); s.visible = false; frontP.add(s); stains.push(s); }

  // ---------------- interior ----------------
  const IC = V3(600, 0, 0);
  { const g = new THREE.Group(); g.position.copy(IC); scene.add(g);
    kit.box(g, [40, 0.3, 40], 0x6a4a2a, [0, -0.3, 0]);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 16, 40, 1, true, -Math.PI * 0.85, Math.PI * 1.7), new THREE.MeshStandardMaterial({ color: 0xb8823e, roughness: 0.6, side: THREE.BackSide })); wall.position.set(0, 8, 0); g.add(wall);
    for (let k = 0; k < 30; k++) { const a = -Math.PI * 0.85 + k * Math.PI * 1.7 / 30; kit.box(g, [0.25, 16, 0.25], 0x8a5a2a, [Math.sin(a) * 14.7, 0, Math.cos(a) * 14.7]); }
    kit.box(g, [18, 1.2, 9], 0x2a2a2a, [0, 0, -12]); kit.box(g, [20, 14, 0.4], 0x1a1a1a, [0, 0, -16.5]); const cur = kit.box(g, [16, 10, 0.3], 0xa82a2a, [0, 1.2, -15.8]);
    for (let r = 0; r < 7; r++) { const R = 5 + r * 1.4, n = Math.round(R * 2.2); for (let k = 0; k <= n; k++) { const a = -1.15 + 2.3 * k / n; const s = kit.box(g, [0.7, 0.6, 0.6], 0x9a2a2a, [Math.sin(a) * R, r * 0.35, -12 + Math.cos(a) * R + 1]); s.rotation.y = a; } }
    for (const [R, y] of [[12.5, 5], [12.0, 8.5]]) for (let k = 0; k <= 24; k++) { const a = -1.6 + 3.2 * k / 24; const m = kit.box(g, [1.7, 1.0, 0.3], 0xc8924a, [Math.sin(a) * R, y, -10 + Math.cos(a) * R]); m.rotation.y = a; }
    kit.box(g, [40, 0.3, 40], 0x2a2420, [0, 16, 0]); }
  const chand = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe8b0, emissiveIntensity: 0.9 })); chand.scale.set(1.6, 0.55, 1.1); chand.position.set(IC.x, 12.5, IC.z - 4); scene.add(chand);
  const crystals = []; for (let n = 0; n < 40; n++) { const s = L('✦', [0, 0, 0], 0.5, { color: '#fff6d0' }); s.userData = { a: rnd() * 6.28, r: 1.5 + rnd() * 3, y: -0.6 - rnd() * 1.2, ph: rnd() * 6 }; crystals.push(s); }

  // fireworks (S12)
  const fw = []; const FWC = ['#ff5a4a', '#ffd23a', '#7fd8ff', '#ffffff', '#ff8ad8'];
  for (let b = 0; b < 5; b++) for (let n = 0; n < 14; n++) { const s = L('●', [0, 0, 0], 2.2, { color: FWC[b] }); s.userData = { b, a: n / 14 * 6.28, e: (n % 2 ? 0.5 : -0.3), c: V3(-30 + b * 14, 34 + (b % 2) * 8, -16) }; fw.push(s); }
  // ice sculpture (S13)
  const ICE = V3(36, -0.6, 30);
  const ice = new THREE.Group(); ice.position.copy(ICE); scene.add(ice); ice.visible = false;
  { const im = new THREE.MeshStandardMaterial({ color: 0xcfe8f4, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
    kit.box(ice, [12, 0.8, 9], 0x6a6a66, [0, -0.4, 0]);
    for (let n = 0; n < 11; n++) { const w = 3 + rnd() * 4, h = 4 + rnd() * 6; const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), im); p.position.set(-4 + rnd() * 8, h * 0.35, -3 + rnd() * 6); p.rotation.set(-0.8 + rnd() * 1.6, rnd() * 3, -0.8 + rnd() * 1.6); ice.add(p); const e = new THREE.LineSegments(new THREE.EdgesGeometry(p.geometry), new THREE.LineBasicMaterial({ color: 0x9aa4b0 })); p.add(e); } }

  // ---------------- labels / Gus ----------------
  const lbl = {
    y2000: L('2000', [GB.x, GB.y + 3.6, GB.z], 1.6), oslo: L('OSLO HARBOR', [GB.x, GB.y + 2.4, GB.z], 0.8, { color: '#ffd23a' }),
    box: L('CLOSED BOX', [0, 0, 0], 3.0, { color: '#ffffff' }), fort: L('A FORTRESS?', [0, 0, 0], 3.0, { color: '#ff7a5a' }),
    ramp: L('ROOF = RAMP', [0, 0, 0], 3.2, { color: '#ffd23a' }), free: L('FREE TO WALK', [0, 0, 0], 3.0, { color: '#7fff9a' }), white: L('STAY WHITE?', [0, 0, 0], 3.0, { color: '#ff7a5a' }),
    slabs: L('36,000 SLABS', [0, 0, 0], 3.2, { color: '#ffffff' }), marble: L('ITALIAN MARBLE', [0, 0, 0], 2.2, { color: '#ffd23a' }), artists: L('3 ARTISTS', [0, 0, 0], 3.2, { color: '#ffd23a' }),
    oak: L('OAK WALLS', [0, 0, 0], 3.0, { color: '#ffcf8a' }), seats: L('1,364 SEATS', [0, 0, 0], 2.6, { color: '#ffffff' }), cry: L('5,800 CRYSTALS', [0, 0, 0], 3.0, { color: '#fff6d0' }),
    y2007: L('2007 · ROOF OPENS', [0, 0, 0], 2.4, { color: '#ffffff' }), y2008: L('2008 · OPENING', [0, 0, 0], 2.4, { color: '#ffd23a' }),
    y2010: L('2010', [0, 0, 0], 3.2), iceL: L('BROKEN ICE', [0, 0, 0], 2.4, { color: '#9fd8ff' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.4), hmB = B('Locked?', [0, 0, 0], 1.6);
  const title = L('OSLO OPERA HOUSE', [0, 0, 0], 3.0), sub = L('Oslo, Norway · 2008', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tTilt = T0(4) + 0.4, tSlab = T0(8) + 0.3, tPat = T0(9) + 0.5;
  const cGrey = new THREE.Color(GREY), cWhite = new THREE.Color(WHITE), cMarb = new THREE.Color(0xfff6e8), cPat = new THREE.Color(0xd8d4c8), tmp = new THREE.Color();
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 220) % 440) - 220; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 10 + n) * 0.6; }); });
    boats.forEach(b => { const n = b.userData.n, d = n % 2 ? 1 : -1; b.position.set(((t * 5 * d + n * 53 + 400) % 260) - 130, Math.sin(t * 1.5 + n) * 0.1, 40 + n * 9); b.rotation.y = d > 0 ? 0 : Math.PI; });
    ripples.forEach(r => { const k = (t * 0.35 + r.userData.ph) % 1; r.position.set(r.userData.x, -0.55, r.userData.z); r.scale.setScalar(0.5 + k * 3); r.material.opacity = 0.45 * (1 - k); });
    show(lbl.y2000, t, 0.5, T0(1)); show(lbl.oslo, t, 1.2, T0(1));
    // building pops in S1
    const bk = prog(t, T0(1) + 0.2, 0.7, ease.back); bld.visible = t >= T0(1) + 0.2; if (bld.visible) bld.scale.set(1, Math.max(0.01, bk), 1);
    // tilt
    const tk = prog(t, tTilt, 1.6, ease.inOut);
    frontP.rotation.x = lerp(Math.PI / 2, ANGF, tk); frontM.scale.z = lerp(12.3 / FL, 1, tk); frontM.position.z = FL / 2 * frontM.scale.z;
    westP.rotation.z = lerp(Math.PI / 2, ANGW, tk); westM.scale.x = lerp(12.3 / WL, 1, tk); westM.position.x = -WL / 2 * westM.scale.x;
    slabG.visible = tk >= 1; door.visible = tk < 0.3; glass.visible = tk > 0.6; if (glass.visible) glass.scale.y = prog(t, tTilt + 1.0, 0.6);
    show(lbl.box, t, T0(1) + 1.0, T0(2)); show(lbl.fort, t, T0(3) + 0.6, T0(4)); show(lbl.ramp, t, tTilt + 1.2, T0(5));
    // gate & bouncing people
    gate.visible = t >= T0(3) && t < tTilt + 0.3; if (gate.visible) pop(gate, t, T0(3)); show(tix, t, T0(3) + 0.3, tTilt + 0.3);
    gatePeople.forEach(p => { const n = p.userData.n; p.visible = t >= T0(3) + 0.2 && t < tTilt + 0.3; if (!p.visible) return; const c = ((t - T0(3)) * 0.6 + n / 6) % 1; const zz = c < 0.5 ? lerp(4, -1.2, c * 2) : lerp(-1.2, 4, (c - 0.5) * 2); p.position.set(-5 + n * 1.4 + (n % 2) * 0.3, Math.max(0, Math.sin(c * 12) * 0.3) * (c > 0.5 ? 1 : 0), zz); p.rotation.y = c < 0.5 ? Math.PI : 0; });
    // walkers
    walkers.forEach(p => { const { n, x, ph, sp } = p.userData; p.visible = t >= T0(5) + n * 0.05; if (!p.visible) return; pop(p, t, T0(5) + n * 0.05, 0.3); const u = (ph + (t - T0(5)) * sp) % 1; const z = lerp(5.5, -8, u); p.position.set(x + Math.sin(t + n) * 0.4, rampY(z) + 0.28, z); p.rotation.set(0, Math.PI, 0); });
    show(lbl.free, t, T0(5) + 0.6, T0(6));
    stains.forEach((s, n) => { s.visible = t >= T0(6) + 0.6 + n * 0.08 && t < tSlab + 0.5; });
    show(lbl.white, t, T0(6) + 1.0, T0(7));
    // slabs
    slabs.forEach(m => { const { hx, hz, k, pat } = m.userData; const a = tSlab + k * 2.2; m.visible = t >= a; if (!m.visible) return; const f = prog(t, a, 0.5, ease.in); m.position.set(hx, lerp(8, 0.07, f), hz);
      let c = tmp.copy(m.material.color); if (t >= tPat && pat) { const q = Math.sin((t - tPat) * 3 + hx * 0.4) * 0.5 + 0.5; m.position.y = 0.07 + q * 0.12 * (t < T0(10) ? 1 : 0.3); } });
    const roofC = t < tSlab + 1.4 ? cGrey : cWhite; frontM.material.color.copy(roofC); plate.material.color.copy(roofC); westM.material.color.copy(roofC);
    westSlab.visible = t >= tSlab + 1.4; if (westSlab.visible) westSlab.scale.set(prog(t, tSlab + 1.4, 0.8), 1, 1);
    slabs.forEach(m => { if (m.userData.pat) m.material.color.copy(t >= tPat ? cPat : m.material.color); });
    show(lbl.slabs, t, tSlab + 0.6, T0(9)); show(lbl.marble, t, tSlab + 1.4, T0(9)); show(lbl.artists, t, tPat, T0(10));
    show(lbl.oak, t, T0(10) + 0.4, T0(11)); show(lbl.seats, t, T0(10) + 1.4, T0(11)); show(lbl.cry, t, T0(11) + 0.5, T0(12));
    crystals.forEach(s => { const { a, r, y, ph } = s.userData; s.visible = t >= T0(10) && t < T0(12); if (!s.visible) return; const aa = a + t * 0.3; s.position.set(chand.position.x + Math.cos(aa) * r * 1.4, chand.position.y + y, chand.position.z + Math.sin(aa) * r); s.scale.setScalar(0.5 * (0.4 + 0.6 * Math.abs(Math.sin(t * 4 + ph)))); });
    chand.rotation.y = t * 0.2;
    fw.forEach(s => { const { b, a, e, c } = s.userData; const st = T0(12) + 0.3 + b * 0.6; const k = ((t - st) % 2.4) / 1.4; s.visible = t >= st && t < T0(13) && k < 1; if (!s.visible) return; const r = 2 + k * 16; s.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.9 - k * k * 3, c.z + e * r); s.scale.setScalar(2.2 * (1 - k * 0.7)); });
    show(lbl.y2007, t, T0(12) + 0.4, T0(13)); show(lbl.y2008, t, T0(12) + 2.2, T0(13));
    ice.visible = t >= T0(13) + 0.3; if (ice.visible) { const k = prog(t, T0(13) + 0.3, 1.4, ease.out); ice.position.y = lerp(-10, -0.6, k) + Math.sin(t * 1.2) * 0.15; ice.rotation.y = t * 0.08; }
    show(lbl.y2010, t, T0(13) + 0.4, T0(14)); show(lbl.iceL, t, T0(13) + 1.6, T0(14));
    // golden glow
    const g = prog(t, T0(14) - 0.2, 1.6); setGolden(g);
    // Gus
    gus.visible = false; nextB.visible = false; hmB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GB); gus.rotation.set(0, 2.2 + Math.sin(t * 1.5) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(2) && t < T0(3)) { gus.visible = true; gus.position.set(1.2, 0, -6.5); gus.rotation.set(0, Math.PI / 2 + 0.5, 0); gus.userData.flap(t, false); hmB.position.set(1.8, 3.2, -6.3); show(hmB, t, T0(2) + 0.1, T0(3)); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(ROOFTOP).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GB.x, GB.y + 0.4, GB.z], radius: 3, radius2: 18, height: 0.8, height2: 7, a0: -0.6, a1: 3.0, lookY: -0.4 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [-2, 8, -10], radius: 60, radius2: 44, height: 14, height2: 10, a0: 1.0, a1: -0.4, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [-1, 2.5, -7], radius: 10, radius2: 7, height: 0.5, height2: 1.2, a0: -0.5, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [-2, 3, -2], radius: 26, radius2: 18, height: 6, height2: 3, a0: 0.9, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [-8, 7, -8], radius: 62, radius2: 48, height: 10, height2: 16, a0: -0.4, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [-2, 8, -2], radius: 30, radius2: 22, height: 14, height2: 8, a0: 1.4, a1: 0.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [-2, 6.5, 4], radius: 13, radius2: 9, height: 7, height2: 5, a0: -0.6, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [-6, 8, -6], radius: 90, radius2: 70, height: 40, height2: 26, a0: 0.9, a1: 0.1, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [-2, 6, 2], radius: 24, radius2: 18, height: 16, height2: 10, a0: -0.9, a1: 0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [-6, 6, -2], radius: 14, radius2: 8, height: 44, height2: 34, a0: 0.0, a1: 1.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [IC.x, 5, IC.z - 8], radius: 20, radius2: 12, height: 3, height2: 5, a0: -0.7, a1: 0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [IC.x, 12.5, IC.z - 4], radius: 10, radius2: 7, height: -4, height2: -2.5, a0: 0.2, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [-6, 14, -8], radius: 70, radius2: 56, height: 6, height2: 12, a0: -0.3, a1: 0.7, lookY: 6 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [ICE.x, 3, ICE.z], radius: 22, radius2: 15, height: 4, height2: 7, a0: 0.4, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [-4, 6, -6], radius: 56, radius2: 44, height: 4, height2: 16, a0: -1.0, a1: 1.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [-4, 8, -6], radius: 66, radius2: 58, height: 8, height2: 12, a0: 0.5, a1: -0.3, lookY: 8 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [ROOFTOP.x, ROOFTOP.y + 0.6, ROOFTOP.z], radius: 5.5, radius2: 4, height: 1.4, height2: 1, a0: 0.2, a1: 2.4, lookY: 0.3 }, push: 0 });
  const PIN = [[lbl.box, 12.5], [lbl.fort, 12.5], [lbl.ramp, 12.5], [lbl.free, 12.5], [lbl.white, 12.5], [lbl.slabs, 12.5], [lbl.marble, 9.2], [lbl.artists, 12.5], [lbl.oak, 12.5], [lbl.seats, 9.2], [lbl.cry, 12.5], [lbl.y2007, 12.5], [lbl.y2008, 9.4], [lbl.y2010, 12.5], [lbl.iceL, 9.2]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 0.6, tTilt + 1.2, T0(5) + 0.6, T0(6) + 1.0, tSlab + 0.6, tPat, T0(10) + 1.4, T0(11) + 0.5, T0(13) + 0.4].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.2, T0(1) + 0.2, T0(1) + 1.0, T0(3) + 0.6, tTilt + 1.2, T0(5) + 0.6, T0(6) + 1.0, tSlab + 0.6, tSlab + 1.4, tPat, T0(10) + 0.4, T0(10) + 1.4, T0(11) + 0.5, T0(12) + 0.4, T0(12) + 2.2, T0(13) + 0.4, T0(13) + 1.6, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tTilt + 0.2, type: 'thud' }, { t: T0(12) + 0.3, type: 'ding' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

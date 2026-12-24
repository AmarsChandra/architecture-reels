// Xanadu House, Kissimmee — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 91; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- Florida site ----------------
  kit.plane(scene, [3000, 3000], 0x9cc46a, [0, -0.03, 0]);
  kit.plane(scene, [40, 34], 0xd8cfb8, [0, -0.01, 0]);
  kit.plane(scene, [800, 12], 0x55595e, [0, 0.0, 30]);
  for (let x = -390; x < 390; x += 7) kit.box(scene, [3.2, 0.03, 0.25], 0xf2f2f2, [x, 0.01, 30]);
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], [0x3f8fc4, 0xe8455a, 0xf2c33a, 0x2f6b4f, 0xb05ad6][n % 5], 0); c.userData.n = n; cars.push(c); }
  const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, h, 7), kit.mat(0x8a6a4a)); tr.position.y = h / 2; g.add(tr); for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 4.2, 4), kit.mat(0x4f8a3a)); lf.position.set(Math.cos(k * 0.9) * 1.6, h - 0.3, Math.sin(k * 0.9) * 1.6); lf.rotation.set(Math.sin(k * 0.9) * 1.25, 0, -Math.cos(k * 0.9) * 1.25); g.add(lf); } return g; };
  const palms = []; for (const [x, z, h] of [[-24, 18, 10], [24, 20, 11], [-28, -14, 12], [30, -10, 10], [-40, 4, 13], [42, 6, 12], [-14, -30, 11], [16, -32, 12], [-50, 34, 10], [52, 36, 11]]) palms.push(palm(x, z, h));
  const GUSPALM = V3(24, 11.2, 20);
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0xe0c25a)], pm = [new THREE.MeshStandardMaterial({ color: 0x8ebc5a }), new THREE.MeshStandardMaterial({ color: 0xb3d27a }), new THREE.MeshStandardMaterial({ color: 0x7ca84a })];
    for (let n = 0; n < 1500; n++) { const x = (rnd() - 0.5) * 140, z = -60 + rnd() * 115; if (Math.abs(z - 30) < 7.5 || (Math.abs(x) < 21 && Math.abs(z) < 18)) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 32 + (n % 3) * 7, -90 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }
  { const s = kit.label(scene, 'XANADU', [-15, 4.4, 22], 1.6, { color: '#ff5fa8' }); s.renderOrder = 0; kit.box(scene, [0.3, 3.6, 0.3], 0x555555, [-17.5, 0, 22]); kit.box(scene, [0.3, 3.6, 0.3], 0x555555, [-12.5, 0, 22]); kit.box(scene, [6, 1.6, 0.3], 0x1f2a4a, [-15, 3.6, 21.8]); }

  // ---------------- plain house (S1-S3) + bricks ----------------
  const plain = new THREE.Group(); scene.add(plain); plain.visible = false;
  kit.box(plain, [12, 5, 9], 0xe9e2d0, [0, 0, 0]); { const r = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4, 4), kit.mat(0x8a5a4a)); r.rotation.y = Math.PI / 4; r.scale.z = 0.75; r.position.y = 7; plain.add(r); } kit.box(plain, [1.4, 2.4, 0.1], 0x6b4a2e, [0, 0, 4.52]); for (const x of [-3.5, 3.5]) kit.box(plain, [1.8, 1.4, 0.1], 0x2b3a4a, [x, 1.8, 4.52]);
  const bricks = []; for (let n = 0; n < 24; n++) { const m = kit.box(scene, [1.0, 0.45, 0.5], 0xb0563a, [0, 0, 0], { center: true }); m.visible = false; m.userData.n = n; bricks.push(m); }

  // ---------------- domes: balloons + foam ----------------
  const DOMES = [[0, 0, 0, 7.5], [9.5, 0, 3, 5.2], [-9, 0, 4, 5.6], [3, 0, -9.5, 5.0], [-6.5, 0, -8.5, 4.6], [11.5, 0, -6.5, 3.6]];
  const SQ = 0.82, SINK = 0.18;
  const BCOL = [0xffb0c8, 0xa8d8ff, 0xfff0a0, 0xb8f0b8, 0xe0c0ff, 0xffd0a0];
  const balloons = [], foams = [], foamMats = [];
  DOMES.forEach(([x, , z, r], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r * 0.97, 32, 20), new THREE.MeshStandardMaterial({ color: BCOL[i], roughness: 0.3 })); b.position.set(x, r * (SQ - SINK) * 0.5, z); b.scale.set(1, SQ, 1); b.castShadow = true; scene.add(b); b.visible = false; balloons.push(b);
    const fm = new THREE.MeshStandardMaterial({ color: 0xfaf7ee, roughness: 0.75, transparent: true, opacity: 0 }); foamMats.push(fm);
    const f = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), fm); f.position.set(x, -r * SINK * 1.2, z); f.scale.set(1, SQ * 1.05, 1); f.castShadow = true; f.receiveShadow = true; scene.add(f); f.visible = false; foams.push(f);
  });
  // windows on the foam (S8)
  const winGroups = DOMES.map(([x, , z, r], i) => { const g = new THREE.Group(); scene.add(g); g.visible = false; const f = foams[i];
    const dirs = i === 0 ? [[0, 0.35], [0.9, 0.5], [-0.9, 0.5], [0.45, 1.0]] : [[Math.atan2(x, z + 0.01), 0.45], [Math.atan2(x, z + 0.01) + 0.8, 0.7], [Math.atan2(x, z + 0.01) - 0.8, 0.7]];
    dirs.forEach(([az, el]) => { const n = V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); const p = V3(n.x * r, n.y * r * SQ * 1.05, n.z * r).add(f.position); const w = new THREE.Group(); w.position.copy(p); w.lookAt(p.clone().add(n)); g.add(w);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: 0x2b3a5a, emissive: 0xffd27a, emissiveIntensity: 0, roughness: 0.2 })); gl.scale.set(r * 0.24, r * 0.16, 1); gl.position.z = 0.04; w.add(gl); const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 24), kit.mat(0xffffff)); rim.scale.set(r * 0.24, r * 0.16, 1); rim.position.z = 0.05; w.add(rim); w.userData.gl = gl; });
    return g; });
  const winGlass = []; winGroups.forEach(g => g.children.forEach(w => winGlass.push(w.userData.gl.material)));
  const door = new THREE.Group(); scene.add(door); door.visible = false; { const p = V3(0, 0, 7.3); door.position.copy(p); const a = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24, 0, Math.PI), kit.mat(0x4a5a7a)); a.position.y = 2.2; door.add(a); kit.box(door, [2.8, 2.2, 0.1], 0x4a5a7a, [0, 0, 0]); }
  // spray rig (S5)
  const rig = new THREE.Group(); scene.add(rig); rig.visible = false;
  { kit.box(rig, [2.2, 1.0, 3.2], 0xf2c33a, [0, 0, 0]); kit.rod(rig, [0, 1, 0], [0, 7, 0], 0.18, 0x777777); kit.box(rig, [1.6, 1.0, 1.6], 0xf2c33a, [0, 7, 0]); kit.person(rig, [0, 7.9, 0], 0.9); kit.rod(rig, [0, 9, 0.3], [0, 9, 1.8], 0.1, 0x333333); }
  const spray = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), kit.mat(0xfff8e0)); m.visible = false; m.userData.s = n / 40; scene.add(m); spray.push(m); }
  // interior (S9) far away
  const IC = V3(400, 0, 0);
  const room = new THREE.Group(); room.position.copy(IC); scene.add(room);
  { const shellIn = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf6f0e2, side: THREE.BackSide })); shellIn.scale.y = 0.8; room.add(shellIn);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(7, 32), kit.mat(0xe07a3a)); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; room.add(fl);
    const rw = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xbfe8ff })); rw.scale.set(1.8, 1.2, 1); rw.position.set(0, 3.2, -5.4); rw.lookAt(0, 3.2, 0); room.add(rw);
    kit.box(room, [3.2, 1.0, 1.4], 0xd8c8a0, [-0.4, 0, -2.4]); kit.box(room, [1.8, 1.3, 1.3], 0xe8dcc0, [-0.4, 1.0, -2.5]); kit.box(room, [1.4, 0.9, 0.06], 0x1a3a1a, [-0.4, 1.2, -1.82], { center: true }); kit.box(room, [1.8, 0.12, 0.7], 0xe8dcc0, [-0.4, 1.0, -1.4]);
    kit.box(room, [3.5, 1.1, 1.2], 0xffffff, [3.2, 0, 1.6]); kit.box(room, [0.6, 0.8, 0.6], 0xe8455a, [3.0, 1.1, 1.6]);
    const sofa = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.5, 8, 24, Math.PI), kit.mat(0xb05ad6)); sofa.rotation.x = -Math.PI / 2; sofa.position.set(-2.8, 0.5, 2.2); room.add(sofa); }
  const screenTxt = kit.label(scene, 'READY.', [IC.x - 0.4, IC.y + 1.35, IC.z - 1.7], 0.3, { color: '#7fff7f', stroke: 'rgba(0,0,0,0)' });
  const lights = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); const a = n * 1.047; m.position.set(IC.x + Math.cos(a) * 3.2, IC.y + 4.6, IC.z + Math.sin(a) * 3.2); scene.add(m); lights.push(m); }
  // crowd queue (S10)
  const queue = []; for (let n = 0; n < 40; n++) { const p = kit.person(scene, [0, 0, 0], 0.95); p.visible = false; p.userData.n = n; queue.push(p); }
  // decay (S11) + wrecking ball (S12)
  const weeds = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 4), kit.mat(0x5a7a2a)); const a = rnd() * 6.283, r = 6 + rnd() * 10; m.position.set(Math.cos(a) * r, 0.8, Math.sin(a) * r + 1); m.visible = false; scene.add(m); weeds.push(m); }
  const closed = new THREE.Group(); closed.position.set(4.5, 0, 10); closed.rotation.z = 0.12; scene.add(closed); closed.visible = false; kit.box(closed, [0.2, 1.8, 0.2], 0x555555, [0, 0, 0]); kit.box(closed, [2.6, 1.1, 0.12], 0xd8322a, [0, 1.6, 0]); kit.box(closed, [2.1, 0.25, 0.14], 0xffffff, [0, 2.1, 0]);
  const wreck = new THREE.Group(); wreck.position.set(22, 0, -2); scene.add(wreck); wreck.visible = false;
  { kit.box(wreck, [5, 2, 3.4], 0xf2c33a, [0, 0, 0]); kit.box(wreck, [2, 2, 2.4], 0x333333, [1, 2, 0]); kit.rod(wreck, [-1, 2.5, 0], [-12, 17, 0], 0.35, 0xf2c33a); }
  const BOOMTIP = V3(22 - 12, 17, -2);
  const chain = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0x333333); chain.visible = false;
  const ballW = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), kit.mat(0x333333)); ballW.castShadow = true; scene.add(ballW); ballW.visible = false;
  const chunks = []; for (let n = 0; n < 30; n++) { const m = kit.box(scene, [0.9, 0.6, 0.7], 0xe8e2d0, [0, 0, 0], { center: true }); m.visible = false; m.userData = { a: rnd() * 6.283, v: 4 + rnd() * 6, s: rnd() }; chunks.push(m); }
  // Gus's balloon (S14)
  const gb = new THREE.Group(); scene.add(gb); gb.visible = false; { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xe8455a, roughness: 0.3 })); m.scale.y = 1.2; gb.add(m); const k = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.4, 8), kit.mat(0xe8455a)); k.position.y = -1.4; k.rotation.x = Math.PI; gb.add(k); }
  const sparks = []; for (let n = 0; n < 16; n++) sparks.push(L('✦', [0, 0, 0], 0.9, { color: '#fff6a0' }));
  const confetti = []; { const C = [0xe8455a, 0xf2c33a, 0x3fa7d6, 0x5fbf5a, 0xb05ad6]; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.45), new THREE.MeshBasicMaterial({ color: C[n % 5], side: THREE.DoubleSide })); m.visible = false; m.userData = { a: rnd() * 6.283, s: rnd() }; scene.add(m); confetti.push(m); } }

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1983: L('1983', [20.5, 15.6, 18], 2.0), future: L('HOUSE OF THE FUTURE', [20.5, 14.0, 18], 1.0, { color: '#ff5fa8' }),
    slow: L('SO SLOW…', [7, 10.2, 3], 1.6, { color: '#ffffff' }),
    party: L('BALLOONS!', [0, 13.5, 2], 2.0, { color: '#ff5fa8' }), foam: L('POLYURETHANE FOAM', [0, 12.6, 3], 1.4, { color: '#ffd23a' }),
    inside: L('STILL INSIDE', [0, 11.8, 3], 1.6, { color: '#ff7a59' }), pssh: L('PSSSHHH…', [0, 11.8, 3], 1.6, { color: '#7fd0ff' }),
    corners: L('NO CORNERS', [0, 12.4, 3], 1.8, { color: '#ffd23a' }),
    comp: L('COMPUTER HOME', [IC.x, IC.y + 5.6, IC.z - 2], 0.9, { color: '#7fff7f' }),
    visitors: L('1,000+ A DAY', [0, 12.6, 6], 2.0, { color: '#ffd23a' }),
    y1996: L('1996', [0, 11.0, 3], 2.4), closedL: L('CLOSED', [0, 8.6, 3], 1.6, { color: '#ff4a3a' }),
    y2005: L('2005', [0, 13, 3], 2.4), gone: L('KNOCKED DOWN', [0, 11, 3], 1.4, { color: '#ff7a59' }),
    back: L('BACK TO 1983…', [0, 12.6, 3], 1.6, { color: '#ffd23a' }), popL: L('POP!', [0, 0, 0], 1.8, { color: '#ff7a59' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const wheeB = B('Wheee!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('XANADU HOUSE', [0, 0, 0], 3.0), sub = L('Kissimmee, Florida · 1983', [0, 0, 0], 1.7);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const TOPD = V3(0, 7.5 * SQ * 1.05 - 7.5 * SINK * 1.2 + 0.05, 0);
  const WRECKT = T0(12) + 0.4;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    palms.forEach((p, n) => { p.rotation.z = Math.sin(t * 1.1 + n) * 0.02; });
    cars.forEach(c => { const n = c.userData.n, dirn = n % 2 ? 1 : -1; c.position.set(((n * 71 + t * 15 * dirn) % 500 + 500) % 500 - 250, 0, 30 + (dirn > 0 ? -2.4 : 2.4)); c.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; });
    show(lbl.y1983, t, 0.5, T0(1)); show(lbl.future, t, 1.4, T0(1));
    // plain house
    plain.visible = t >= T0(1) + 0.3 && t < T0(4) + 0.8; if (plain.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.3, 0.7, ease.back) : 1 - prog(t, T0(4), 0.6, ease.inOut); kit.popScale(plain, Math.max(0.01, k)); }
    bricks.forEach(m => { const n = m.userData.n, a = T0(3) + 0.3 + n * 0.12; m.visible = t >= a && t < T0(4) + 0.3; if (m.visible) { const k = prog(t, a, 0.4, ease.out); m.position.set(7.5 + (n % 4) * 1.05 + (Math.floor(n / 4) % 2) * 0.5, 0.225 + Math.floor(n / 4) * 0.46 + (1 - k) * 4, 8); } });
    show(lbl.slow, t, T0(3) + 1.6, T0(4));
    // balloons inflate S4, deflate S7
    const reborn = t >= T0(13);
    balloons.forEach((b, i) => { const a = T0(4) + 0.5 + i * 0.35; const defl = prog(t, T0(7) + 1.2 + i * 0.2, 1.2, ease.in); b.visible = t >= a && defl < 1 && !reborn; if (b.visible) { const k = prog(t, a, 1.0, ease.back); const w = 1 + Math.sin(t * 9 + i) * 0.03 * (1 - k * 0.5); b.scale.set(Math.max(0.02, k * w * (1 - defl * 0.9)), Math.max(0.02, k * SQ * w * (1 - defl)), Math.max(0.02, k * w * (1 - defl * 0.9))); } });
    show(lbl.party, t, T0(4) + 1.2, T0(5));
    // foam S5
    const decay = prog(t, T0(11) + 0.5, 2.0);
    foams.forEach((f, i) => { const a = T0(5) + 0.4 + i * 0.45; const demo = t >= WRECKT + 0.6 + i * 0.35 && !reborn; f.visible = t >= a && !(demo && prog(t, WRECKT + 0.6 + i * 0.35, 0.5) >= 1);
      const m = foamMats[i]; let op = prog(t, a, 0.9); const cut = t >= T0(6) + 0.3 && t < T0(7) + 2.2 ? 0.7 * Math.min(prog(t, T0(6) + 0.3, 0.5), 1 - prog(t, T0(7) + 1.8, 0.4)) : 0; op -= cut;
      if (reborn) op = prog(t, T0(13) + 0.1 + i * 0.12, 0.5); m.opacity = op; m.transparent = op < 0.99; m.depthWrite = op > 0.9;
      m.color.setHex(t < a + 0.9 ? 0xfff1c0 : 0xfaf7ee); if (!reborn && decay > 0) m.color.lerp(new THREE.Color(0xb8b8a0), decay);
      if (demo) f.scale.set(1, SQ * 1.05 * Math.max(0.01, 1 - prog(t, WRECKT + 0.6 + i * 0.35, 0.5)), 1); else f.scale.set(1, SQ * 1.05, 1); });
    rig.visible = t >= T0(5) && t < T0(6) + 0.3; if (rig.visible) { const a = (t - T0(5)) * 0.9; rig.position.set(Math.cos(a) * 15, 0, Math.sin(a) * 15 + 1); rig.rotation.y = -a - Math.PI / 2; }
    spray.forEach(m => { m.visible = rig.visible && t > T0(5) + 0.3; if (m.visible) { const ph = (t * 2.2 + m.userData.s) % 1; const nz = rig.localToWorld(V3(0, 9, 1.8)); const tgt = V3(0, 5 + Math.sin(t * 3) * 1.5, 1); m.position.copy(nz).lerp(tgt, ph); m.position.y += Math.sin(ph * Math.PI) * 1.2 + (m.userData.s - 0.5) * ph; } });
    show(lbl.foam, t, T0(5) + 1.0, T0(6)); show(lbl.inside, t, T0(6) + 0.8, T0(7)); show(lbl.pssh, t, T0(7) + 1.2, T0(8));
    // windows + door S8
    winGroups.forEach((g, i) => { const a = T0(8) + 0.4 + i * 0.25; g.visible = t >= a && foams[i].visible; if (g.visible) pop(g, t, a); }); door.visible = t >= T0(8) + 0.3 && foams[0].visible; if (door.visible) pop(door, t, T0(8) + 0.3);
    winGlass.forEach((m, n) => { m.emissiveIntensity = t >= T0(9) && t < T0(10) ? (Math.sin(t * 6 + n) > 0 ? 0.9 : 0.1) : prog(t, T0(15), 1.4) * 0.9; });
    show(lbl.corners, t, T0(8) + 1.2, T0(9));
    // interior S9
    lights.forEach((m, n) => m.material.color.setHSL(((t * 0.5 + n / 6) % 1), 0.8, 0.6)); screenTxt.visible = t >= T0(9) && t < T0(10) && Math.sin(t * 5) > -0.6; show(lbl.comp, t, T0(9) + 0.8, T0(10));
    // queue S10
    queue.forEach(p => { const n = p.userData.n; p.visible = t >= T0(10) + n * 0.03 && t < T0(11) + 0.5; if (p.visible) { pop(p, t, T0(10) + n * 0.03); const u = n * 1.1 - (t - T0(10)) * 0.8; const z = 8.5 + Math.max(0, u) * 0.0 + (u > 10 ? 4 : 0); const x = u <= 10 ? -1 - u : -11 + (u - 10); p.position.set(Math.max(-26, Math.min(26, x)), 0, u <= 10 ? 9 : 12); if (u < 0) p.visible = false; p.rotation.y = u <= 10 ? Math.PI / 2 : -Math.PI / 2; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08; } });
    show(lbl.visitors, t, T0(10) + 1.0, T0(11));
    weeds.forEach((m, n) => { m.visible = t >= T0(11) + 0.6 + n * 0.02 && t < T0(13); if (m.visible) m.scale.setScalar(prog(t, T0(11) + 0.6 + n * 0.02, 0.6, ease.back)); });
    closed.visible = t >= T0(11) + 1.4 && t < T0(13); if (closed.visible) pop(closed, t, T0(11) + 1.4);
    show(lbl.y1996, t, T0(11) + 1.0, T0(12)); show(lbl.closedL, t, T0(11) + 1.8, T0(12));
    // wrecking S12
    wreck.visible = t >= T0(12) && t < T0(13); if (wreck.visible) pop(wreck, t, T0(12), 0.4);
    const sw = Math.sin((t - T0(12)) * 3.2) * 0.9, bp = BOOMTIP.clone().add(V3(-Math.sin(sw) * 11 - 2, -Math.cos(sw) * 11, 0));
    chain.visible = ballW.visible = wreck.visible; if (chain.visible) { const d = bp.clone().sub(BOOMTIP); chain.position.copy(BOOMTIP); chain.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); chain.scale.set(1, d.length(), 1); ballW.position.copy(bp); }
    chunks.forEach((m, n) => { const a = WRECKT + 0.6 + (n % 6) * 0.35; m.visible = t >= a && t < a + 1.6 && t < T0(13); if (m.visible) { const u = t - a, d = DOMES[n % 6]; m.position.set(d[0] + Math.cos(m.userData.a) * (2 + u * 3), Math.max(0.3, 3 + m.userData.v * u - 9.8 * u * u), d[2] + Math.sin(m.userData.a) * (2 + u * 3)); m.rotation.set(u * 5, u * 4, 0); } });
    show(lbl.y2005, t, T0(12) + 0.3, T0(13)); show(lbl.gone, t, T0(12) + 1.4, T0(13)); show(lbl.back, t, T0(13) + 0.1, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(15) + 0.5 && t < T0(16); if (s.visible) { const a = n * 0.39 + t * 0.6, r = 11 + (n % 3) * 3; s.position.set(Math.cos(a) * r, 2 + (n % 5) * 2 + Math.sin(t * 3 + n) * 0.4, Math.sin(a) * r * 0.8); } });
    // Gus + balloon
    gus.visible = false; gb.visible = false; wheeB.visible = false; nextB.visible = false; lbl.popL.visible = false;
    const tPop = T0(15) - 0.6;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GUSPALM); gus.rotation.set(0, -0.6 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(15)) { gus.visible = true; const BAL = V3(7, 6.5, 10);
      gb.visible = t >= T0(13) + 0.3 && t < tPop; if (gb.visible) pop(gb, t, T0(13) + 0.3);
      if (t < T0(14) + 0.6) { const k = prog(t, T0(13) + 0.2, T0(14) + 0.4 - T0(13), ease.inOut); gus.position.copy(GUSPALM).lerp(BAL.clone().add(V3(1.6, 0, 0)), k); gus.position.y += Math.sin(k * Math.PI) * 3; gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, k < 0.99); gb.position.copy(BAL); }
      else { const u = t - T0(14) - 0.6, a = u * 3.2; const p = V3(Math.sin(a) * (10 + u), 7 + Math.sin(a * 1.7) * 3 + u * 0.4, Math.cos(a) * (10 + u) + 1); gb.position.copy(p); gb.rotation.z = Math.sin(t * 20) * 0.4; gus.position.copy(p).add(V3(0, -1.9, 0)); gus.rotation.set(0, a + Math.PI / 2, 0); gus.userData.flap(t, true); wheeB.position.copy(gus.position).add(V3(0.4, -0.6, 0.4)); show(wheeB, t, T0(14) + 1.0, tPop);
        if (t >= tPop) { lbl.popL.visible = true; lbl.popL.position.copy(p).add(V3(0, 1.2, 0)); pop(lbl.popL, t, tPop, 0.3); gus.position.y -= prog(t, tPop, 0.6) * 4; }
        confetti.forEach(m => { m.visible = t >= tPop && t < T0(15); if (m.visible) { const v = t - tPop; m.position.copy(p).add(V3(Math.cos(m.userData.a) * v * 4, -v * 2 + m.userData.s, Math.sin(m.userData.a) * v * 4)); m.rotation.set(v * 6, v * 4, 0); } }); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(TOPD).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GUSPALM.x, GUSPALM.y + 0.4, GUSPALM.z], radius: 3.5, radius2: 14, height: 0.8, height2: 2.5, a0: -1.5, a1: 1.2, lookY: -0.5 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 26, radius2: 19, height: 6, height2: 8, a0: 1.3, a1: -1.0, lookY: 3 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-6, 5, 28], look: [0, 4, 0] }, to: { pos: [4, 4.5, 19], look: [0, 4, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [7, 0, 6], radius: 14, radius2: 9, height: 3, height2: 3.5, a0: 0.8, a1: -0.6, lookY: 2 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 34, radius2: 25, height: 9, height2: 12, a0: -1.2, a1: 1.0, lookY: 4 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 30, radius2: 24, height: 12, height2: 9, a0: 1.3, a1: -0.9, lookY: 4 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 30, radius2: 18, height: 6, height2: 10, a0: -1.3, a1: 1.2, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 27, radius2: 21, height: 9, height2: 7, a0: 1.0, a1: -0.9, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 1], radius: 24, radius2: 17, height: 4, height2: 5, a0: -1.1, a1: 0.9, lookY: 4 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [IC.x, IC.y + 1.6, IC.z], radius: 5.6, radius2: 3.4, height: 2.2, height2: 0.4, a0: 1.3, a1: -1.5, lookY: -0.4 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [-30, 6, 26], look: [-8, 2, 9] }, to: { pos: [16, 7, 26], look: [-4, 2, 8] }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 1], radius: 26, radius2: 19, height: 5, height2: 7, a0: 0.9, a1: -1.0, lookY: 4 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [4, 0, 0], radius: 38, radius2: 32, height: 9, height2: 11, a0: -0.5, a1: 0.6, lookY: 6 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [22, 9, 30], look: [8, 6, 10] }, to: { pos: [14, 8, 24], look: [7, 6, 10] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 6, 1], radius: 26, radius2: 22, height: 3, height2: 5, a0: -0.6, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 34, radius2: 26, height: 7, height2: 11, a0: -1.2, a1: 1.2, lookY: 4 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 42, radius2: 37, height: 8, height2: 10, a0: -0.35, a1: 0.35, lookY: 6 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [TOPD.x, TOPD.y, TOPD.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: -0.5, a1: 2.2, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  dir.punch([T0(2), T0(4) + 1.2, T0(5) + 1.0, T0(7) + 1.2, T0(8) + 0.4, T0(11) + 1.0, WRECKT + 0.6, T0(15) - 0.6].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.4, T0(1) + 0.3, T0(3) + 1.6, T0(4) + 0.5, T0(4) + 0.85, T0(4) + 1.2, T0(4) + 1.55, T0(5) + 1.0, T0(6) + 0.8, T0(8) + 0.4, T0(8) + 0.65, T0(8) + 0.9, T0(8) + 1.2, T0(9) + 0.8, T0(10) + 1.0, T0(11) + 1.0, T0(11) + 1.8, T0(12) + 0.3, T0(12) + 1.4, T0(13) + 0.3, T0(14) + 1.0, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: WRECKT + 0.6 + i * 0.35, type: 'thud' });
  sfx.push({ t: T0(15) - 0.6, type: 'thud' }, { t: T0(13) + 0.1, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

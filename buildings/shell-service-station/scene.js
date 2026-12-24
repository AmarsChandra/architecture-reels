// Shell Service Station, Winston-Salem — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- street corner ----------------
  kit.plane(scene, [3000, 3000], 0x9fba6a, [0, -0.03, 0]);
  kit.plane(scene, [28, 22], 0xbdb6a6, [0, -0.01, 3]);
  for (let x = -13; x <= 13; x += 2.6) kit.box(scene, [0.08, 0.012, 22], 0x9a958a, [x, 0, 3]); for (let z = -7.5; z <= 13.5; z += 2.6) kit.box(scene, [28, 0.012, 0.08], 0x9a958a, [0, 0, z]);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.4 + (n % 3) * 0.3, 10), new THREE.MeshBasicMaterial({ color: 0x8a857a })); m.rotation.x = -Math.PI / 2; m.position.set(-11 + (n * 7.3) % 22, 0.015, -6 + (n * 5.1) % 18); scene.add(m); }
  kit.plane(scene, [800, 10], 0x55595e, [0, 0.0, 20]);
  kit.plane(scene, [10, 800], 0x55595e, [-22, 0.0, 0]);
  for (let x = -390; x < 390; x += 7) if (Math.abs(x + 22) > 6) kit.box(scene, [3.2, 0.03, 0.25], 0xf2d23a, [x, 0.01, 20]);
  for (let z = -390; z < 390; z += 7) if (Math.abs(z - 20) > 6) kit.box(scene, [0.25, 0.03, 3.2], 0xf2d23a, [-22, 0.01, z]);
  kit.plane(scene, [800, 2.5], 0xd0ccc4, [0, 0.0, 26.3]); kit.plane(scene, [800, 2.5], 0xd0ccc4, [0, 0.0, 13.8]);
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], [0x3f8fc4, 0xe8455a, 0xf2c33a, 0x2f6b4f, 0x333333][n % 5], 0); c.userData.n = n; cars.push(c); }
  const HC = [0xe9d8b8, 0xd8c8e0, 0xc9e0d0, 0xf0c8a8, 0xe0e0d0, 0xc8d8e8];
  const house = (x, z, c, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); kit.box(g, [8, 4, 7], c, [0, 0, 0]); const r = new THREE.Mesh(new THREE.ConeGeometry(6.2, 3, 4), kit.mat(0x8a5a4a)); r.rotation.y = Math.PI / 4; r.scale.z = 0.8; r.position.y = 5.5; g.add(r); kit.box(g, [1.2, 2.2, 0.1], 0x6b4a2e, [0, 0, 3.52]); for (const wx of [-2.4, 2.4]) kit.box(g, [1.4, 1.2, 0.1], 0x2b3a4a, [wx, 1.4, 3.52]); return g; };
  for (let n = 0; n < 12; n++) { house(-90 + n * 15 + (n > 4 ? 12 : 0), 38, HC[n % 6], Math.PI); if (n < 5 || n > 6) house(-90 + n * 15 + (n > 4 ? 12 : 0), -16, HC[(n + 3) % 6], 0); }
  for (let n = 0; n < 8; n++) house(-40, -60 + n * 14 + (n > 4 ? 20 : 0), HC[(n + 1) % 6], Math.PI / 2);
  for (const [x, z] of [[17, -6], [-12, -10], [19, 10], [-34, 8], [30, -12], [-34, -30], [40, 32], [-52, 32]]) kit.tree(scene, [x, 0, z], 2.0);
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0xd8c25a)], pm = [new THREE.MeshStandardMaterial({ color: 0x8eaa5a }), new THREE.MeshStandardMaterial({ color: 0xb3c27a }), new THREE.MeshStandardMaterial({ color: 0x7c9a4a })];
    for (let n = 0; n < 1400; n++) { const x = (rnd() - 0.5) * 150, z = -60 + rnd() * 120; if (Math.abs(z - 20) < 7 || Math.abs(x + 22) < 6.5 || (Math.abs(x) < 15 && z > -9 && z < 15)) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 32 + (n % 3) * 7, -90 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }

  // ---------------- the scallop shell ----------------
  const R = 7.2, DEP = 4.2, TM = 1.25, NRIB = 15, Y0 = -1.3;
  const depth = (u, th) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u))), 0.7) * Math.sqrt(Math.max(0, 1 - (th / TM) ** 2)) * (1 + 0.1 * Math.cos(NRIB * th * 2));
  const rimR = th => R * (1 + 0.035 * Math.cos(NRIB * th * 2));
  const surf = (u, th, side) => { const r = u * rimR(th); return V3(r * Math.sin(th), Y0 + r * Math.cos(th), side * DEP * (side > 0 ? 1 : 0.7) * depth(u, th)); };
  const shellGeo = () => { const NU = 40, NV = 90, pos = [], idx = []; for (const side of [1, -1]) { const b = pos.length / 3; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const p = surf(i / NU, -TM + 2 * TM * j / NV, side); pos.push(p.x, p.y, p.z); }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = b + i * (NV + 1) + j, c = a + NV + 1; if (side > 0) idx.push(a, c, a + 1, a + 1, c, c + 1); else idx.push(a, a + 1, c, a + 1, c + 1, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const SHELLM = new THREE.MeshStandardMaterial({ color: 0xf6c22a, roughness: 0.55, emissive: 0xffb000, emissiveIntensity: 0, transparent: true, opacity: 1 });
  const shell = new THREE.Mesh(shellGeo(), SHELLM); shell.castShadow = true; shell.receiveShadow = true; scene.add(shell); shell.visible = false;
  // ears at the hinge + base
  const ears = new THREE.Group(); scene.add(ears); ears.visible = false; kit.box(ears, [6.0, 1.0, 2.6], 0xf6c22a, [0, 0, 0]);
  const front = (u, th, off = 0.05) => surf(u, th, 1).add(V3(0, 0, off));
  const doorG = new THREE.Group(); scene.add(doorG); doorG.visible = false;
  { const p = front(0.36, 0); kit.box(doorG, [1.5, 2.5, 0.3], 0x6b4a2e, [0, 0, p.z - 0.1]); for (const s of [-1, 1]) { const q = front(0.5, s * 0.55); const w = kit.box(doorG, [1.4, 1.3, 0.3], 0x2b4a66, [q.x, q.y - 0.6, q.z - 0.08]); w.lookAt(q.clone().add(V3(q.x * 0.4, 0, 3))); } }
  const shellSign = kit.label(scene, 'SHELL', [0, 6.5, 3.7], 1.4, { color: '#d8322a', stroke: 'rgba(255,255,255,0.9)' }); shellSign.renderOrder = 0; shellSign.visible = false;
  // wire frame (S5): radial ribs + rings
  const wires = []; { const WM = kit.mat(0x666666);
    for (let k = 0; k <= 14; k++) { const th = -TM * 0.98 + 2 * TM * 0.98 * k / 14, pts = []; for (let i = 0; i <= 20; i++) pts.push(front(i / 20, th, 0.08)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.07, 5), WM); m.userData.ts = 20; m.userData.k = k; scene.add(m); wires.push(m); }
    for (const u of [0.3, 0.55, 0.8]) { const pts = []; for (let j = 0; j <= 30; j++) pts.push(front(u, -TM * 0.98 + 2 * TM * 0.98 * j / 30, 0.08)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.07, 5), WM); m.userData.ts = 30; m.userData.k = 15 + u * 3; scene.add(m); wires.push(m); } }
  // plain office (S1-S7)
  const office = new THREE.Group(); scene.add(office); office.visible = false;
  kit.box(office, [5, 3.2, 4.2], 0xe9e2d0, [0, 0, 0]); kit.box(office, [5.4, 0.3, 4.6], 0x777777, [0, 3.2, 0]); kit.box(office, [1.2, 2.2, 0.1], 0x6b4a2e, [-1.1, 0, 2.12]); kit.box(office, [1.6, 1.1, 0.1], 0x2b3a4a, [1.2, 1.2, 2.12]);
  // pumps
  const pump = (x, z, c, old) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [1.0, 0.25, 1.0], 0x777777, [0, 0, 0]); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 2.4, 14), kit.mat(c)); b.position.y = 1.45; b.castShadow = true; g.add(b); if (old) { const gl = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff6d6, emissive: 0xffe08a, emissiveIntensity: 0.4 })); gl.position.y = 3.05; g.add(gl); } else kit.box(g, [0.8, 0.6, 0.8], 0xeeeeee, [0, 2.6, 0]); kit.box(g, [0.08, 0.9, 0.08], 0x222222, [0.45, 1.2, 0]); return g; };
  const pump0 = pump(0, 10.5, 0xd8402e, false); pump0.visible = false;
  const pumpsOld = [pump(-3.2, 10.5, 0xd8322a, true), pump(3.2, 10.5, 0xf2c33a, true)]; pumpsOld.forEach(p => p.visible = false);
  const lamps = []; for (const x of [-9.5, 9.5]) { const g = new THREE.Group(); g.position.set(x, 0, 12.5); scene.add(g); kit.box(g, [0.25, 4.6, 0.25], 0x333333, [0, 0, 0]); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff6d6, emissive: 0xffe08a, emissiveIntensity: 0.6 })); gl.position.y = 4.9; g.add(gl); g.visible = false; lamps.push(g); }
  // the logo sign (S4, S8)
  const logo = new THREE.Group(); logo.position.set(-12, 0, 12); scene.add(logo); logo.visible = false;
  { kit.box(logo, [0.3, 5.5, 0.3], 0x555555, [0, 0, 0]); const m = new THREE.Mesh(shellGeo(), new THREE.MeshStandardMaterial({ color: 0xf6c22a, emissive: 0x6a4a00, emissiveIntensity: 0.3 })); m.scale.set(0.3, 0.3, 0.06); m.position.y = 5.8; logo.add(m); const rim = new THREE.Mesh(shellGeo(), kit.mat(0xd8322a)); rim.scale.set(0.33, 0.33, 0.04); rim.position.set(0, 5.6, -0.05); logo.add(rim); }
  // generic stations (S3) and shell clones (S9-S10)
  const generic = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); const x = [-60, -45, 32, 48, 64, -75, 80, -92][n]; g.position.set(x, 0, n % 2 ? 9 : 31); g.rotation.y = n % 2 ? 0 : Math.PI; scene.add(g); kit.box(g, [5, 3.2, 4.2], 0xe9e2d0, [0, 0, 0]); kit.box(g, [5.4, 0.3, 4.6], 0x777777, [0, 3.2, 0]); kit.box(g, [1.6, 1.1, 0.1], 0x2b3a4a, [1.2, 1.2, 2.12]); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.2, 10), kit.mat(0xd8402e)); p.position.set(0, 1.1, 3.6); g.add(p); g.visible = false; generic.push(g); }
  const clones = []; for (let n = 0; n < 7; n++) { const a = n / 7 * 6.283 + 0.4, r = 70 + (n % 3) * 18; const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.rotation.y = -a - Math.PI / 2; scene.add(g); const m = new THREE.Mesh(shell.geometry, kit.mat(0xf6c22a)); m.castShadow = true; g.add(m); kit.box(g, [6.4, 1.1, 4.6], 0xf6c22a, [0, 0, 0.2]); g.visible = false; g.userData.n = n; clones.push(g); }
  const dust = []; for (let n = 0; n < 7; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshStandardMaterial({ color: 0xc8bca8, transparent: true, opacity: 0.6 })); d.visible = false; scene.add(d); dust.push(d); }
  const pins = clones.map(c => { const g = new THREE.Group(); g.position.set(c.position.x, 14, c.position.z); scene.add(g); const k = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.6, 14), kit.mat(0xe8322a)); k.rotation.x = Math.PI; g.add(k); const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), kit.mat(0xe8322a)); s2.position.y = 2.0; g.add(s2); g.visible = false; return g; });
  // rain (S6)
  const rain = []; for (let n = 0; n < 90; n++) { const m = kit.rod(scene, [0, 0, 0], [0, 0.7, 0], 0.04, 0x7fb8e8); m.visible = false; m.userData = { x: (rnd() - 0.5) * 14, z: (rnd() - 0.5) * 9, s: rnd() }; rain.push(m); }
  const rainCloud = new THREE.Group(); rainCloud.position.set(0, 13, 0); scene.add(rainCloud); rainCloud.visible = false; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3 + k % 2, 12, 8), kit.mat(0x7a7f88)); m.position.set(-4.5 + k * 3, Math.sin(k) * 0.6, 0); m.scale.y = 0.6; rainCloud.add(m); }
  // plaque + confetti (S11)
  const plaque = new THREE.Group(); plaque.position.set(-7.5, 0, 9); plaque.rotation.y = 0.4; scene.add(plaque); plaque.visible = false; kit.box(plaque, [0.25, 1.4, 0.25], 0x444444, [0, 0, 0]); kit.box(plaque, [1.8, 1.2, 0.18], 0x6b4a2e, [0, 1.4, 0]); kit.box(plaque, [1.5, 0.9, 0.2], 0xd8b24a, [0, 1.55, 0.02]);
  const confetti = []; { const C = [0xe8455a, 0xf2c33a, 0x3fa7d6, 0x5fbf5a, 0xb05ad6]; for (let n = 0; n < 50; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.4), new THREE.MeshBasicMaterial({ color: C[n % 5], side: THREE.DoubleSide })); m.visible = false; m.userData = { x: (rnd() - 0.5) * 18, z: (rnd() - 0.5) * 10 + 3, s: rnd() }; scene.add(m); confetti.push(m); } }
  const sparks = []; for (let n = 0; n < 14; n++) sparks.push(L('✦', [0, 0, 0], 0.8, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1930: L('1930', [0, 9.5, 14], 2.4), look: L('LOOK AT US!', [0, 7.6, 14], 1.4, { color: '#ffd23a' }),
    same: L('SAME SAME SAME', [0, 7.5, 10], 1.6, { color: '#ffffff' }),
    logoL: L('THE LOGO', [-12, 9.4, 12], 1.4, { color: '#ffd23a' }),
    box: L('BOX OFFICE', [0, 5.0, 3], 1.2, { color: '#ffffff' }), wire: L('WIRE FRAME', [0, 9.2, 4], 1.5, { color: '#ffd23a' }),
    drip: L('DRIP DRIP', [0, 9.8, 4], 1.5, { color: '#7fd0ff' }),
    skin: L('THICK SKIN', [0, 9.4, 4], 1.5, { color: '#ffffff' }), yellow: L('+ YELLOW PAINT', [0, 7.8, 4], 1.3, { color: '#ffd23a' }),
    match: L('= SAME SHELL', [-6, 9.8, 8], 1.5, { color: '#ffd23a' }),
    eight: L('AT LEAST 8', [0, 22, 0], 3.2, { color: '#ffd23a' }), one: L('ONLY ONE LEFT', [0, 20, 0], 2.6, { color: '#ff7a59' }),
    y1976: L('1976', [-8.5, 6.4, 8], 1.8), first: L('FIRST GAS STATION', [-8.5, 4.9, 8], 1.0, { color: '#ffd23a' }), reg: L('ON THE NATIONAL REGISTER', [-8.5, 4.0, 8], 0.7, { color: '#ffffff' }),
    money: L('$50,000', [0, 10.4, 4], 2.4, { color: '#7fe08a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const openB = B('Open up!', [0, 0, 0], 1.0), pearlB = B('No pearl?', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('SHELL STATION', [0, 0, 0], 3.0), sub = L('Winston-Salem · 1930', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const LAMPTOP = V3(9.5, 5.45, 12.5);
  const PECK = front(0.62, 0.15, 0.4);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    cars.forEach(c => { const n = c.userData.n; if (n < 6) { const dirn = n % 2 ? 1 : -1; c.position.set(((n * 71 + t * 15 * dirn) % 500 + 500) % 500 - 250, 0, 20 + (dirn > 0 ? -2.2 : 2.2)); c.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; } else { const dirn = n % 2 ? 1 : -1; c.position.set(-22 + (dirn > 0 ? 2.2 : -2.2), 0, ((n * 97 + t * 13 * dirn) % 500 + 500) % 500 - 250); c.rotation.y = dirn > 0 ? 0 : Math.PI; } });
    show(lbl.y1930, t, 0.5, T0(1)); show(lbl.look, t, 1.5, T0(1));
    // office + first pump
    office.visible = t >= T0(1) + 0.3 && t < T0(8); if (office.visible) pop(office, t, T0(1) + 0.3, 0.6);
    pump0.visible = t >= T0(1) + 0.9 && t < T0(12); if (pump0.visible) pop(pump0, t, T0(1) + 0.9);
    generic.forEach((g, n) => { const a = T0(3) + 0.3 + n * 0.25; g.visible = t >= a && t < T0(4) + 0.6; if (g.visible) kit.popScale(g, prog(t, a, 0.45, ease.back) * (1 - prog(t, T0(4), 0.5))); });
    show(lbl.same, t, T0(3) + 1.6, T0(4));
    // logo sign
    logo.visible = t >= T0(4) + 0.3; if (logo.visible) { pop(logo, t, T0(4) + 0.3, 0.6); logo.rotation.y = t < T0(4) + 1.6 ? (1 - prog(t, T0(4) + 0.3, 1.3, ease.out)) * 6.283 : 0; }
    show(lbl.logoL, t, T0(4) + 0.9, T0(5));
    // wire frame grows in S5
    wires.forEach(m => { const a = T0(5) + 1.2 + m.userData.k * 0.12, k = prog(t, a, 0.7); m.visible = t >= a && t < T0(12); m.geometry.setDrawRange(0, Math.floor(k * m.userData.ts) * 5 * 6); m.material.color.setHex(t >= T0(7) + 1.5 ? 0xe08a1a : 0x666666); });
    show(lbl.box, t, T0(5) + 0.3, T0(5) + 2.0); show(lbl.wire, t, T0(5) + 1.6, T0(6));
    // rain S6
    rainCloud.visible = t >= T0(6) && t < T0(7) + 0.3; if (rainCloud.visible) pop(rainCloud, t, T0(6), 0.5);
    rain.forEach(m => { const u = m.userData; m.visible = t >= T0(6) + 0.4 && t < T0(7) + 0.3; if (m.visible) { const ph = ((t * 1.6 + u.s) % 1); m.position.set(u.x, 12 - ph * 12, u.z); } });
    show(lbl.drip, t, T0(6) + 1.0, T0(7));
    // skin S7
    shell.visible = t >= T0(7) + 0.3; if (shell.visible) { const k = prog(t, T0(7) + 0.3, 1.4); SHELLM.opacity = k; SHELLM.depthWrite = k > 0.95; SHELLM.transparent = k < 1; SHELLM.color.setHex(t < T0(7) + 1.6 ? 0xbdb6a6 : 0xf6c22a); }
    ears.visible = shell.visible; doorG.visible = t >= T0(7) + 1.4; shellSign.visible = t >= T0(7) + 1.8;
    show(lbl.skin, t, T0(7) + 0.5, T0(8)); show(lbl.yellow, t, T0(7) + 1.7, T0(8)); show(lbl.match, t, T0(8) + 1.2, T0(9));
    // S9 eight shells, S10 knocked down
    clones.forEach((g, n) => { const a = T0(9) + 0.6 + n * 0.3, b = T0(10) + 0.6 + n * 0.45; g.visible = t >= a && t < b + 0.4; if (g.visible) { kit.popScale(g, prog(t, a, 0.5, ease.back)); if (t > b) g.scale.y = Math.max(0.01, 1 - prog(t, b, 0.4)); }
      const d = dust[n]; d.visible = t >= b && t < b + 1.0; if (d.visible) { d.position.copy(g.position).add(V3(0, 2, 0)); d.scale.setScalar(0.5 + prog(t, b, 1.0) * 1.5); d.material.opacity = 0.6 * (1 - prog(t, b, 1.0)); }
      show(pins[n], t, a + 0.2, b); });
    show(lbl.eight, t, T0(9) + 2.8, T0(10)); show(lbl.one, t, T0(10) + 3.6, T0(11));
    // S11 plaque + confetti
    plaque.visible = t >= T0(11) + 0.6; if (plaque.visible) pop(plaque, t, T0(11) + 0.6);
    show(lbl.y1976, t, T0(11) + 0.3, T0(12)); show(lbl.first, t, T0(11) + 1.2, T0(12)); 
    confetti.forEach(m => { const u = m.userData; m.visible = t >= T0(11) + 1.2 && t < T0(12); if (m.visible) { const v = t - T0(11) - 1.2; m.position.set(u.x + Math.sin(v * 2 + u.s * 9) * 0.6, 13 - ((v * (2 + u.s * 2) + u.s * 10) % 13), u.z); m.rotation.set(v * 4 + u.s, v * 3, 0); } });
    // S12 restoration
    pumpsOld.forEach((p, n) => { p.visible = t >= T0(12) + 1.4 + n * 0.3; if (p.visible) pop(p, t, T0(12) + 1.4 + n * 0.3); });
    lamps.forEach((p, n) => { p.visible = t >= T0(12) + 2.2 + n * 0.3; if (p.visible) pop(p, t, T0(12) + 2.2 + n * 0.3); });
    show(lbl.money, t, T0(12) + 0.4, T0(13));
    sparks.forEach((s, n) => { s.visible = t >= T0(12) + 0.4 && t < T0(13) || (t >= T0(15) + 0.5 && t < T0(16)); if (s.visible) { const a = n * 0.45 + t * 0.7, r = 7 + (n % 3) * 1.5; s.position.set(Math.cos(a) * r, 1.5 + (n % 5) * 1.6 + Math.sin(t * 3 + n) * 0.3, Math.sin(a) * r * 0.7 + 1); } });
    SHELLM.emissiveIntensity = prog(t, T0(15), 1.5) * 0.35;
    // S14 shell shakes when pecked
    const peck = t >= T0(14) + 1.0 && t < T0(15) ? Math.max(0, Math.sin((t - T0(14)) * 22)) : 0;
    shell.rotation.z = peck * 0.008; shell.position.y = 0;
    // Gus
    gus.visible = false; openB.visible = false; pearlB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(LAMPTOP); gus.rotation.set(0, -0.4 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(15)) { gus.visible = true; const k = prog(t, T0(13) + 0.1, D(13) + 0.9, ease.inOut); gus.position.copy(LAMPTOP).lerp(PECK, k); gus.position.y += Math.sin(k * Math.PI) * 4; gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, k < 0.99);
      if (k >= 0.99) { gus.rotation.x = -peck * 0.5; openB.position.copy(gus.position).add(V3(0.5, 1.8, 0.6)); pearlB.position.copy(openB.position); show(openB, t, T0(14) + 0.8, T0(14) + 2.6); show(pearlB, t, T0(14) + 2.8, T0(15)); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(LAMPTOP).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [LAMPTOP.x, LAMPTOP.y + 0.4, LAMPTOP.z], radius: 3.5, radius2: 14, height: 0.8, height2: 3.0, a0: -2.0, a1: 0.8, lookY: 0.2 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 3], radius: 17, radius2: 12, height: 4, height2: 5, a0: 1.76, a1: -1.46, lookY: 2 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-7, 4, 21], look: [0, 2, 2] }, to: { pos: [4, 3.5, 13], look: [0, 2, 2] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [10, 20, 46], look: [0, 0, 16] }, to: { pos: [-8, 28, 58], look: [-4, 0, 16] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [-9, 0, 10], radius: 17, radius2: 12, height: 4, height2: 5, a0: -0.94, a1: 1.44, lookY: 4 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 1], radius: 21, radius2: 15, height: 5, height2: 7, a0: 1.25, a1: -1.25, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-9, 2, 15], look: [0, 5, 0] }, to: { pos: [8, 2.5, 15], look: [0, 5, 0] }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 1], radius: 22, radius2: 16, height: 5, height2: 6, a0: -1.25, a1: 1.25, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-12, 6, 40], look: [-6, 4.5, 8] }, to: { pos: [-1, 5.5, 35], look: [-6, 4.5, 8] }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 60, radius2: 75, height: 40, height2: 70, a0: 0.4, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 80, radius2: 40, height: 60, height2: 22, a0: -0.6, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-2, 0, 4], radius: 18, radius2: 13, height: 4, height2: 5, a0: -1.25, a1: 1.16, lookY: 4 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 4], radius: 24, radius2: 17, height: 5, height2: 4, a0: 1.25, a1: -1.25, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [16, 7, 24], look: [9, 5, 12] }, to: { pos: [6, 6, 20], look: [2, 4.5, 6] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [PECK.x, PECK.y, PECK.z], radius: 7, radius2: 4.5, height: 1.2, height2: 0.6, a0: -0.7, a1: 0.8, lookY: 0.2 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 3], radius: 28, radius2: 21, height: 5, height2: 8, a0: -1.25, a1: 1.25, lookY: 3.5 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 3], radius: 34, radius2: 30, height: 6, height2: 8, a0: -0.49, a1: 0.49, lookY: 5 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [LAMPTOP.x, LAMPTOP.y, LAMPTOP.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: -0.6, a1: 1.8, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  dir.punch([T0(2), T0(4) + 0.3, T0(5) + 1.2, T0(7) + 1.6, T0(9) + 2.8, T0(10) + 0.6, T0(11) + 0.6, T0(12) + 0.4, T0(14) + 1.0].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.5, T0(1) + 0.3, T0(1) + 0.9, T0(3) + 1.6, T0(4) + 0.3, T0(4) + 0.9, T0(5) + 0.3, T0(5) + 1.6, T0(6) + 1.0, T0(7) + 0.5, T0(7) + 1.7, T0(8) + 1.2, T0(9) + 2.8, T0(10) + 3.6, T0(11) + 0.3, T0(11) + 1.2, T0(11) + 2.0, T0(12) + 0.4, T0(12) + 1.4, T0(12) + 2.2, T0(14) + 0.8, T0(14) + 2.8, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 7; n++) sfx.push({ t: T0(10) + 0.6 + n * 0.45, type: 'thud' });
  sfx.push({ t: T0(11) + 0.6, type: 'ding' }, { t: T0(12) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

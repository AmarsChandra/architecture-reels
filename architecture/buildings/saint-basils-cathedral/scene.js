// Saint Basil's Cathedral, Moscow — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  let sd = 1561; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- square, wall, city ----------------
  kit.plane(scene, [3000, 3000], 0x8fb06a, [0, -0.03, 0]);
  kit.plane(scene, [120, 160], 0xa8a29a, [0, -0.01, 30]);
  { const cm = [new THREE.MeshStandardMaterial({ color: 0x96908a }), new THREE.MeshStandardMaterial({ color: 0xb8b2a8 }), new THREE.MeshStandardMaterial({ color: 0x8a847e })]; const cg = new THREE.PlaneGeometry(1.1, 1.1);
    for (let n = 0; n < 1800; n++) { const x = (rnd() - 0.5) * 110, z = -45 + rnd() * 150; if (Math.abs(x) < 15 && Math.abs(z) < 15) continue; const m = new THREE.Mesh(cg, cm[n % 3]); m.rotation.x = -Math.PI / 2; m.rotation.z = rnd(); m.position.set(x, 0.002, z); scene.add(m); } }
  // red fortress wall along the square (generic)
  const WX = -40, wallC = 0xb0403a;
  kit.box(scene, [4, 12, 180], wallC, [WX, 0, 30]);
  for (let z = -58; z <= 118; z += 3) { const m = new THREE.Group(); m.position.set(WX, 12, z); scene.add(m); kit.box(m, [1.2, 1.6, 1.4], wallC, [1.2, 0, 0]); const v = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.9, 3), kit.mat(wallC)); v.rotation.z = Math.PI; v.rotation.y = Math.PI / 2; v.position.set(1.2, 1.9, 0); m.add(v); }
  for (const z of [-50, 20, 90]) { const g = new THREE.Group(); g.position.set(WX, 0, z); scene.add(g); kit.box(g, [9, 22, 9], wallC, [0, 0, 0]); kit.box(g, [7, 6, 7], 0xc04a40, [0, 22, 0]); const sp = new THREE.Mesh(new THREE.ConeGeometry(4.6, 14, 8), kit.mat(0x3f7a4a)); sp.position.y = 35; g.add(sp); const st = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2a1a, emissiveIntensity: 0.4 })); st.position.y = 43; g.add(st); }
  const GWALL = V3(WX + 1.2, 13.6, 34);
  { const cols = [0xe8d8b8, 0xd8c8a8, 0xf0e0c8, 0xc8b8a0, 0xe0c8a0]; for (let n = 0; n < 60; n++) { const x = 55 + rnd() * 110, z = -120 + rnd() * 260; const h = 6 + rnd() * 14; kit.box(scene, [10 + rnd() * 6, h, 10 + rnd() * 6], cols[n % 5], [x, 0, z]); } for (let n = 0; n < 30; n++) { const x = -60 + rnd() * 120, z = -90 - rnd() * 80; const h = 8 + rnd() * 14; kit.box(scene, [12, h, 10], cols[n % 5], [x, 0, z]); } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 42 + (n % 3) * 7, -100 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }
  const crowdBg = []; for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, 0, 0], 0.9); p.userData = { n, x: -30 + rnd() * 60, z: 22 + rnd() * 30, s: rnd() }; crowdBg.push(p); }

  // ---------------- dome textures ----------------
  const tex = (draw) => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const diag = (a, b, n = 8) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let k = -n; k < n * 2; k++) { g.beginPath(); const w = 256 / n; g.moveTo(k * w, 256); g.lineTo(k * w + w / 2, 256); g.lineTo(k * w + w / 2 + 256 * 0.8, 0); g.lineTo(k * w + 256 * 0.8, 0); g.fill(); } });
  const zigt = (a, b) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let r = 0; r < 6; r++) { g.beginPath(); g.moveTo(0, r * 44 + 30); for (let k = 0; k <= 8; k++) { g.lineTo(k * 32 + 16, r * 44 + 8); g.lineTo(k * 32 + 32, r * 44 + 30); } g.lineTo(256, r * 44 + 44); g.lineTo(0, r * 44 + 44); g.fill(); } });
  const scales = (a, b) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(k * 32 + (r % 2) * 16, r * 32 + 16, 11, 0, Math.PI * 2); g.fill(); } });
  const bands = (a, b) => tex(g => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 14, 256); });
  const COLT = [diag('#e8433a', '#2f9a5a'), zigt('#f2c33a', '#2f8a4a'), scales('#3f7ad6', '#f4f0e6'), diag('#f2c33a', '#d8322a', 6), diag('#2f9a5a', '#f4f0e6', 10), zigt('#3f7ad6', '#f4f0e6'), bands('#e8433a', '#f2c33a'), scales('#2f9a5a', '#f2c33a'), diag('#b05ad6', '#f2c33a')];
  const PLAIN = diag('#d8d4cc', '#f4f2ec');

  // onion dome geometry (lathe), with a bulb and a tip
  const onionGeo = (r, h) => { const pts = []; const prof = [[1.0, 0], [1.18, 0.12], [1.28, 0.28], [1.2, 0.45], [0.95, 0.6], [0.6, 0.74], [0.3, 0.86], [0.12, 0.95], [0.0, 1.0]]; prof.forEach(([a, b]) => pts.push(new THREE.Vector2(a * r, b * h))); return new THREE.LatheGeometry(pts, 32); };
  // a chapel: octagonal body, drum, onion dome
  const brickM = new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.8 });
  const trim = kit.mat(0xf8f4ec);
  const domes = [];
  const chapel = (parent, x, z, y0, bodyR, bodyH, drumR, drumH, domeR, domeH, ti) => { const g = new THREE.Group(); g.position.set(x, y0, z); parent.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(bodyR, bodyR * 1.04, bodyH, 8), brickM); body.position.y = bodyH / 2; body.castShadow = true; g.add(body);
    for (const f of [0.35, 0.95]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(bodyR * 1.06, bodyR * 1.06, 0.3, 8), trim); b.position.y = bodyH * f; g.add(b); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; const w = new THREE.Mesh(new THREE.PlaneGeometry(bodyR * 0.35, bodyH * 0.22), kit.mat(0x2b3a4a)); w.position.set(Math.sin(a) * bodyR * 0.93, bodyH * 0.62, Math.cos(a) * bodyR * 0.93); w.rotation.y = a; g.add(w); }
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(drumR, drumR, drumH, 12), brickM); drum.position.y = bodyH + drumH / 2; g.add(drum);
    const dg = new THREE.Group(); dg.position.y = bodyH + drumH; g.add(dg);
    const geo = onionGeo(domeR, domeH);
    const plainM = new THREE.MeshStandardMaterial({ map: PLAIN, roughness: 0.5 }); const colM = new THREE.MeshStandardMaterial({ map: COLT[ti % COLT.length], roughness: 0.45, transparent: true, opacity: 0, emissive: 0xffffff, emissiveMap: COLT[ti % COLT.length], emissiveIntensity: 0 });
    const dp = new THREE.Mesh(geo, plainM); dp.castShadow = true; dg.add(dp); const dc = new THREE.Mesh(geo, colM); dc.scale.setScalar(1.012); dg.add(dc);
    const cross = new THREE.Group(); cross.position.y = domeH; dg.add(cross); kit.box(cross, [0.1, 1.6, 0.1], 0xf2c33a, [0, 0, 0]); kit.box(cross, [0.7, 0.1, 0.1], 0xf2c33a, [0, 1.1, 0]);
    const d = { g, dg, dc, colM, ti, top: V3(x, y0 + bodyH + drumH + domeH + 1.6, z) }; domes.push(d); return d; };

  // ---------------- the cathedral ----------------
  const cath = new THREE.Group(); scene.add(cath);
  const BASEH = 2.2;
  const base = new THREE.Group(); cath.add(base); base.visible = false;
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(14, 14.5, BASEH, 8), brickM); p.position.y = BASEH / 2; p.rotation.y = Math.PI / 8; p.castShadow = true; p.receiveShadow = true; base.add(p);
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; const ar = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), kit.mat(0x5a3a2e)); ar.position.set(Math.sin(a) * 14.1, 0.9, Math.cos(a) * 14.1); ar.rotation.y = a; base.add(ar); }
    kit.box(base, [4, 0.6, 6], 0xece6da, [0, 0, 16]); for (let k = 0; k < 4; k++) kit.box(base, [4, 0.5 + k * 0.45, 1], 0xd8d0c4, [0, 0, 18.5 - k]); }
  // central tent tower
  const central = new THREE.Group(); central.position.y = BASEH; cath.add(central); central.visible = false;
  { const body = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 12, 8), brickM); body.position.y = 6; body.castShadow = true; central.add(body);
    for (const y of [4, 8, 11.8]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.75, 0.35, 8), trim); b.position.y = y; central.add(b); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; const kk = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 4), trim); kk.position.set(Math.sin(a) * 3.3, 12.4 + r * 0.9, Math.cos(a) * 3.3); central.add(kk); }
    const tent = new THREE.Mesh(new THREE.ConeGeometry(3.3, 11, 8), new THREE.MeshStandardMaterial({ map: diag('#e8e0d0', '#f8f4ec', 8) })); tent.position.y = 12 + 5.5; tent.castShadow = true; central.add(tent); central.userData.tent = tent; }
  const cDome = chapel(central, 0, 0, 22.2, 0.9, 0.6, 0.8, 1.0, 1.1, 2.4, 3);
  // 8 chapels
  const BIG = [[0, -8.5], [8.5, 0], [0, 8.5], [-8.5, 0]], SMALL = [[6.2, -6.2], [6.2, 6.2], [-6.2, 6.2], [-6.2, -6.2]];
  const ring = [];
  BIG.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.y = BASEH; cath.add(g); g.visible = false; const d = chapel(g, x, z, 0, 2.5, 8, 1.7, 2.0, 1.9, 4.6, i * 2); ring.push({ g, d, i: i * 2 }); });
  SMALL.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.y = BASEH; cath.add(g); g.visible = false; const d = chapel(g, x, z, 0, 1.6, 6, 1.1, 1.4, 1.35, 3.3, i * 2 + 1); ring.push({ g, d, i: i * 2 + 1 }); });
  ring.sort((a, b) => a.i - b.i);
  // ninth chapel
  const ninth = new THREE.Group(); scene.add(ninth); ninth.visible = false;
  const nDome = chapel(ninth, 0, 0, 0, 1.6, 7, 1.0, 1.2, 1.2, 3.0, 8); ninth.userData.home = V3(12.5, 0, 9.5);
  // plain church (S1-S3)
  const plain = new THREE.Group(); scene.add(plain); plain.visible = false;
  { kit.box(plain, [9, 8, 13], 0xe8e2d6, [0, 0, 0]); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4), kit.mat(0x8a8a8a)); r.rotation.y = Math.PI / 4; r.scale.set(6.8, 3.5, 9.6); r.position.y = 9.75; plain.add(r); const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 7, 8), kit.mat(0xe8e2d6)); tw.position.set(0, 13, 0); plain.add(tw); const dm = new THREE.Mesh(onionGeo(1.5, 3.4), kit.mat(0xc8c4bc)); dm.position.y = 16.5; plain.add(dm); kit.box(plain, [2, 3.6, 0.1], 0x5a3a2e, [0, 0, 6.55]); }
  // calendar days (S3)
  const cals = []; for (let n = 0; n < 8; n++) { const g = new THREE.Group(); kit.box(g, [2.4, 2.6, 0.2], 0xffffff, [0, 0, 0]); kit.box(g, [2.4, 0.7, 0.24], 0xd8322a, [0, 2.0, 0]); for (let k = 0; k < 3; k++) kit.box(g, [1.6, 0.12, 0.25], 0x888888, [0, 0.5 + k * 0.45, 0]); const a = n * Math.PI / 4; g.position.set(Math.sin(a) * 12, 7 + (n % 2) * 2, Math.cos(a) * 12); g.lookAt(0, 7, 0); g.rotateY(Math.PI); scene.add(g); g.visible = false; g.userData.n = n; cals.push(g); }
  // paint buckets (S7)
  const buckets = []; for (let n = 0; n < 9; n++) { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 1.0, 14), kit.mat(0x9a9a9a)); g.add(c); const p = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), kit.mat([0xe8433a, 0x2f9a5a, 0x3f7ad6, 0xf2c33a, 0xb05ad6][n % 5])); p.rotation.x = -Math.PI / 2; p.position.y = 0.51; g.add(p); g.visible = false; g.userData.n = n; scene.add(g); buckets.push(g); }
  const splats = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), kit.mat([0xe8433a, 0x2f9a5a, 0x3f7ad6, 0xf2c33a, 0xb05ad6][n % 5])); m.visible = false; m.userData = { a: rnd() * 6.283, s: rnd(), d: n % 9 }; scene.add(m); splats.push(m); }
  // barrels + fuses (S9-S10)
  const barrels = []; for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3 + 0.3; const g = new THREE.Group(); g.position.set(Math.sin(a) * 15.5, 0, Math.cos(a) * 15.5); scene.add(g); g.visible = false; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.6, 12), kit.mat(0x7a5a3a)); b.position.y = 0.8; g.add(b); for (const y of [0.3, 1.3]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.06, 5, 16), kit.mat(0x333333)); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); } barrels.push(g); }
  const fuses = barrels.map((g, n) => { const p0 = g.position.clone().add(V3(0, 1.6, 0)), p1 = g.position.clone().multiplyScalar(1.6).setY(0.05); const m = kit.rod(scene, [p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.05, 0x222222); m.visible = false; return { m, p0, p1 }; });
  const fsparks = fuses.map(() => L('✸', [0, 0, 0], 1.2, { color: '#ffb03a' }));
  const smoke = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd, transparent: true, opacity: 0.6 })); m.visible = false; m.userData.n = n; scene.add(m); smoke.push(m); }
  const rain = []; for (let n = 0; n < 180; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06), new THREE.MeshBasicMaterial({ color: 0x9fc8f0 })); m.userData = { x: (rnd() - 0.5) * 50, z: (rnd() - 0.5) * 50, s: rnd() }; m.visible = false; scene.add(m); rain.push(m); }
  // parade + bulldozer (S11-S12)
  const tanks = []; for (let n = 0; n < 5; n++) { const g = new THREE.Group(); kit.box(g, [5, 1.4, 3], 0x5a6a4a, [0, 0.5, 0]); kit.box(g, [2.2, 1.0, 2.0], 0x4a5a3a, [-0.3, 1.9, 0]); kit.rod(g, [0.8, 2.4, 0], [3.6, 2.5, 0], 0.15, 0x3a4a2a); for (const z of [-1.5, 1.5]) kit.box(g, [5.2, 0.9, 0.5], 0x222222, [0, 0, z]); g.visible = false; g.userData.n = n; scene.add(g); tanks.push(g); }
  const flags = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); kit.rod(g, [0, 0, 0], [0, 6, 0], 0.08, 0x777777); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshStandardMaterial({ color: 0xd8322a, side: THREE.DoubleSide })); f.position.set(1.2, 5.2, 0); g.add(f); g.visible = false; g.position.set(-26 + n * 10, 0, 34); scene.add(g); g.userData.f = f; flags.push(g); }
  const dozer = new THREE.Group(); scene.add(dozer); dozer.visible = false;
  { kit.box(dozer, [3.6, 1.6, 2.6], 0xf2c33a, [0, 0.4, 0]); kit.box(dozer, [1.6, 1.6, 2.0], 0x333333, [-0.6, 2.0, 0]); kit.box(dozer, [0.3, 1.6, 3.4], 0x777777, [2.3, 0, 0]); for (const z of [-1.3, 1.3]) kit.box(dozer, [3.8, 0.8, 0.6], 0x222222, [0, 0, z]); }
  const archi = kit.person(scene, [0, 0, 0], 1.0); archi.visible = false;
  const tourists = []; for (let n = 0; n < 20; n++) { const p = kit.person(scene, [0, 0, 0], 0.9); p.visible = false; p.userData.n = n; tourists.push(p); }
  const flashes = []; for (let n = 0; n < 10; n++) flashes.push(L('✦', [0, 0, 0], 1.0, { color: '#ffffff' }));
  const sparks = []; for (let n = 0; n < 16; n++) sparks.push(L('✦', [0, 0, 0], 1.1, { color: '#fff6a0' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1555: L('1555', [GWALL.x + 2.5, GWALL.y + 4.4, GWALL.z], 2.0), mos: L('MOSCOW', [GWALL.x + 2.5, GWALL.y + 2.8, GWALL.z], 1.0, { color: '#ffd23a' }),
    one: L('JUST ONE CHURCH', [0, 22, 0], 3.0, { color: '#ffffff' }), days: L('MANY HOLY DAYS', [0, 14.5, 0], 3.0, { color: '#ff7a59' }),
    eight: L('8 CHAPELS', [0, 30, 0], 3.6, { color: '#ffd23a' }), onion: L('ONION DOMES', [0, 31, 0], 3.4, { color: '#ffffff' }),
    nine: L('No. 9', [12.5, 15.5, 9.5], 3.4, { color: '#ffd23a' }),
    color: L('~200 YEARS LATER', [0, 33, 0], 3.0, { color: '#ffd23a' }),
    y1812: L('1812', [0, 33, 0], 4.0), boom: L('BOOM?', [0, 29.5, 0], 3.0, { color: '#ff5a4a' }), fizz: L('FIZZ…', [0, 30, 0], 3.2, { color: '#7fd0ff' }),
    y1930: L('1930s', [0, 33, 6], 4.0), parade: L('MORE ROOM FOR PARADES', [0, 29.5, 6], 2.4, { color: '#ff7a59' }),
    saved: L('SAVED!', [0, 31, 6], 3.8, { color: '#7fff9a' }), museum: L('MUSEUM', [0, 31, 6], 3.6, { color: '#ffd23a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const noB = B('No!', [0, 0, 0], 1.2), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L("SAINT BASIL'S", [0, 0, 0], 3.0), sub = L('Moscow, Russia · 1561', [0, 0, 0], 1.7);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const red = new THREE.Color(0xb84a3a), pale = new THREE.Color(0xece6da);
  const tBuild = T0(4) + 0.2;
  const ARCH = V3(4, 0, 20);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    crowdBg.forEach(p => { const { n, x, z, s } = p.userData; p.visible = !(t >= T0(11) && t < T0(13)); p.position.set(x + Math.sin(t * 0.3 + n) * 3, Math.abs(Math.sin(t * 5 + n)) * 0.05, z + Math.cos(t * 0.25 + s * 6) * 2); p.rotation.y = t * 0.3 + n; });
    show(lbl.y1555, t, 0.5, T0(1)); show(lbl.mos, t, 1.3, T0(1));
    plain.visible = t >= T0(1) + 0.3 && t < tBuild + 0.6; if (plain.visible) { const k = t < tBuild ? prog(t, T0(1) + 0.3, 0.7, ease.back) : 1 - prog(t, tBuild, 0.6, ease.in); kit.popScale(plain, Math.max(0.01, k)); }
    show(lbl.one, t, T0(1) + 1.2, T0(2));
    cals.forEach(g => { const n = g.userData.n; show(g, t, T0(3) + 0.3 + n * 0.18, T0(4) + 0.4); if (g.visible) g.position.y = 7 + (n % 2) * 2 + Math.sin(t * 2 + n) * 0.3; });
    show(lbl.days, t, T0(3) + 1.0, T0(4));
    // build: base, central, ring
    base.visible = t >= tBuild; if (base.visible) base.scale.set(1, Math.max(0.01, prog(t, tBuild, 0.6, ease.out)), 1);
    central.visible = t >= tBuild + 0.5; if (central.visible) central.scale.set(1, Math.max(0.01, prog(t, tBuild + 0.5, 1.0, ease.out)), 1);
    ring.forEach((r, k) => { const a = tBuild + 1.0 + k * 0.28; r.g.visible = t >= a; if (r.g.visible) r.g.scale.set(1, Math.max(0.01, prog(t, a, 0.7, ease.out)), 1); });
    show(lbl.eight, t, tBuild + 1.6, T0(5));
    // domes pop S5 (central + ring), twist
    domes.forEach((d, k) => { if (d === nDome) return; const a = d === cDome ? T0(5) + 0.2 : T0(5) + 0.4 + d.ti * 0.18; d.dg.visible = t >= a; if (d.dg.visible) { const s = prog(t, a, 0.5, ease.back); d.dg.scale.setScalar(Math.max(0.01, s)); d.dg.rotation.y = (1 - prog(t, a, 1.2, ease.out)) * 3; } });
    show(lbl.onion, t, T0(5) + 1.2, T0(6));
    // ninth chapel S6
    ninth.visible = t >= T0(6) + 0.1; if (ninth.visible) { const k = prog(t, T0(6) + 0.1, 1.2, ease.out); ninth.position.copy(ninth.userData.home).add(V3(lerp(18, 0, k), 0, lerp(6, 0, k))); nDome.dg.scale.setScalar(1); }
    show(lbl.nine, t, T0(6) + 0.9, T0(7));
    // colours S8
    domes.forEach(d => { const a = T0(8) + 0.6 + (d.ti % 9) * 0.2 + (d === cDome ? 0.9 : 0); const k = prog(t, a, 0.6); d.colM.opacity = k; d.colM.transparent = k < 0.99; d.dc.visible = k > 0; d.colM.emissiveIntensity = prog(t, T0(14) + 0.3, 1.2) * 0.35; });
    brickM.color.copy(pale).lerp(red, prog(t, T0(8) + 1.0, 1.6));
    buckets.forEach(g => { const n = g.userData.n; const a = T0(7) + 0.1 + n * 0.08; g.visible = t >= a && t < T0(8) + 2.6; if (g.visible) { const d = domes[n % domes.length]; const u = prog(t, a, 1.2, ease.out); const tilt = prog(t, T0(8) + 0.4 + n * 0.2, 0.4); g.position.set(d.top.x * 1.1, lerp(1, d.top.y + 0.5, u), d.top.z * 1.1 + 1.5); g.rotation.set(tilt * 2.4, n, 0); } });
    splats.forEach(m => { const d = domes[m.userData.d % domes.length]; const a = T0(8) + 0.5 + (m.userData.d) * 0.2; m.visible = t >= a && t < a + 0.8; if (m.visible) { const u = (t - a) / 0.8; m.position.set(d.top.x * 1.1 + Math.cos(m.userData.a) * u * 2, d.top.y - u * 4, d.top.z * 1.1 + 1.5 + Math.sin(m.userData.a) * u * 2); } });
    show(lbl.color, t, T0(8) + 0.4, T0(9));
    // 1812: barrels, fuses, rain
    const bvis = t >= T0(9) + 0.2 && t < T0(11); barrels.forEach((g, n) => { g.visible = bvis; if (bvis) pop(g, t, T0(9) + 0.2 + n * 0.1); });
    const rainOn = t >= T0(10) && t < T0(11);
    fuses.forEach(({ m, p0, p1 }, n) => { m.visible = bvis; const s = fsparks[n]; const k = prog(t, T0(9) + 1.0, (T0(10) + 0.9) - (T0(9) + 1.0)); s.visible = bvis && t >= T0(9) + 1.0 && t < T0(10) + 0.9; if (s.visible) { s.position.copy(p1).lerp(p0, k * 0.8); s.position.y += 0.3; s.scale.multiplyScalar(0.9 + Math.sin(t * 30 + n) * 0.15); } });
    smoke.forEach(m => { const n = m.userData.n, a = T0(10) + 0.9 + (n % 6) * 0.05; m.visible = t >= a && t < a + 1.6; if (m.visible) { const u = (t - a) / 1.6; const f = fuses[n % 6]; m.position.copy(f.p1).lerp(f.p0, 0.8).add(V3(0, u * 3, 0)); m.scale.setScalar(0.5 + u * 1.5); m.material.opacity = 0.6 * (1 - u); } });
    rain.forEach(m => { m.visible = rainOn; if (m.visible) { const u = (t * 1.6 + m.userData.s) % 1; m.position.set(m.userData.x, 32 - u * 32, m.userData.z); } });
    show(lbl.y1812, t, T0(9) + 0.3, T0(10)); show(lbl.boom, t, T0(9) + 1.4, T0(10)); show(lbl.fizz, t, T0(10) + 1.0, T0(11));
    // 1930s parade + dozer
    tanks.forEach(g => { const n = g.userData.n; g.visible = t >= T0(11) && t < T0(12) + 0.5; if (g.visible) { g.position.set(-60 + (t - T0(11)) * 14 - n * 9, 0, 30); g.position.y = Math.abs(Math.sin(t * 10 + n)) * 0.05; } });
    flags.forEach((g, n) => { g.visible = t >= T0(11) + 0.2 && t < T0(13); if (g.visible) { pop(g, t, T0(11) + 0.2 + n * 0.1); g.userData.f.rotation.y = Math.sin(t * 4 + n) * 0.3; } });
    dozer.visible = t >= T0(11) + 1.0 && t < T0(13) + 0.6; if (dozer.visible) { const fwd = prog(t, T0(11) + 1.0, 2.2, ease.out), back = prog(t, T0(12) + 1.6, 1.6, ease.inOut); dozer.position.set(ARCH.x + lerp(20, 5, fwd) + back * 20, Math.abs(Math.sin(t * 9)) * 0.05, ARCH.z); dozer.rotation.y = Math.PI; }
    archi.visible = t >= T0(12) && t < T0(13); if (archi.visible) { pop(archi, t, T0(12)); archi.position.copy(ARCH).add(V3(1.6, 0, 0)); archi.rotation.y = Math.PI / 2; }
    noB.position.copy(ARCH).add(V3(1.6, 3.2, 0)); show(noB, t, T0(12) + 0.5, T0(13));
    show(lbl.y1930, t, T0(11) + 0.2, T0(12)); show(lbl.parade, t, T0(11) + 1.0, T0(12)); show(lbl.saved, t, T0(12) + 2.0, T0(13));
    // tourists S13
    tourists.forEach(p => { const n = p.userData.n; p.visible = t >= T0(13) && t < T0(14) + 0.5; if (p.visible) { pop(p, t, T0(13) + n * 0.04); const a = -0.9 + (n % 10) * 0.2; const r = 19 + Math.floor(n / 10) * 2; p.position.set(Math.sin(a) * r, Math.abs(Math.sin(t * 5 + n)) * 0.05, Math.cos(a) * r); p.rotation.y = a + Math.PI; } });
    flashes.forEach((f, n) => { const p = tourists[n * 2]; f.visible = p.visible && Math.sin(t * 7 + n * 2.3) > 0.85; if (f.visible) f.position.copy(p.position).add(V3(0, 1.9, 0)); });
    show(lbl.museum, t, T0(13) + 0.5, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.5 && t < T0(15); if (s.visible) { const a = n * 0.39 + t * 0.5, r = 16 + (n % 3) * 4; s.position.set(Math.cos(a) * r, 4 + (n % 5) * 4 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * r * 0.8); } });
    // Gus
    gus.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GWALL); gus.rotation.set(0, 1.0 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const top = cDome.top.clone().add(V3(0, BASEH - 1.4, 0)); const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(top).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const TOPC = cDome.top.clone().add(V3(0, BASEH - 1.4, 0));
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GWALL.x, GWALL.y + 0.4, GWALL.z], radius: 2.6, radius2: 13, height: 0.5, height2: 3.5, a0: -0.3, a1: 3.3, lookY: -0.8 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 6, 0], radius: 34, radius2: 24, height: 4, height2: 7, a0: 1.6, a1: -0.9, lookY: 2 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 7, 0], radius: 28, radius2: 16, height: 1, height2: 0, a0: -0.6, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 7, 0], radius: 30, radius2: 24, height: 9, height2: 6, a0: 0.9, a1: -1.0, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 8, 0], radius: 50, radius2: 38, height: 14, height2: 18, a0: -0.6, a1: 1.3, lookY: 2 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 12, 0], radius: 30, radius2: 19, height: 2, height2: 7, a0: 1.8, a1: -1.2, lookY: 2 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [10, 7, 7], radius: 26, radius2: 20, height: 3, height2: 6, a0: 0.4, a1: 1.5, lookY: 1 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 12, 0], radius: 36, radius2: 30, height: 8, height2: 12, a0: -0.4, a1: 0.5, lookY: 2 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 12, 0], radius: 30, radius2: 22, height: 6, height2: 3, a0: 0.9, a1: -1.2, lookY: 3 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 6, 0], radius: 34, radius2: 26, height: 10, height2: 7, a0: -1.0, a1: 0.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 6, 0], radius: 28, radius2: 22, height: 3, height2: 5, a0: 0.6, a1: 1.6, lookY: 3 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 6, 18], radius: 40, radius2: 28, height: 6, height2: 12, a0: 1.3, a1: -0.8, lookY: 3 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [ARCH.x + 4, 4, ARCH.z], radius: 18, radius2: 13, height: 3, height2: 4, a0: -0.2, a1: 0.9, lookY: 2 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 8, 6], radius: 36, radius2: 28, height: 4, height2: 8, a0: -0.8, a1: 0.6, lookY: 4 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 10, 0], radius: 44, radius2: 32, height: 6, height2: 12, a0: 1.3, a1: -1.2, lookY: 4 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 8, 0], radius: 58, radius2: 46, height: 8, height2: 11, a0: -0.65, a1: 0.65, lookY: 10 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [TOPC.x, TOPC.y, TOPC.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: 0.2, a1: 2.0, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.one, 12.5], [lbl.days, 12.5], [lbl.eight, 12.5], [lbl.onion, 12.5], [lbl.nine, 12.5], [lbl.color, 12.5], [lbl.y1812, 12.5], [lbl.boom, 9.0], [lbl.fizz, 9.0], [lbl.y1930, 12.5], [lbl.parade, 9.4], [lbl.saved, 12.5], [lbl.museum, 12.5]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.035);
    { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1); PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); }); }
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  dir.punch([T0(2), tBuild + 1.6, T0(5) + 0.4, T0(6) + 0.9, T0(8) + 0.6, T0(9) + 1.4, T0(10) + 0.9, T0(12) + 2.0].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 1.2, T0(3) + 1.0, tBuild + 1.6, T0(5) + 0.4, T0(5) + 0.76, T0(5) + 1.12, T0(5) + 1.48, T0(5) + 1.84, T0(6) + 0.9, T0(8) + 0.4, T0(9) + 0.3, T0(9) + 1.4, T0(10) + 1.0, T0(11) + 0.2, T0(11) + 1.0, T0(12) + 0.5, T0(12) + 2.0, T0(13) + 0.5, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + 0.9, type: 'thud' }, { t: T0(14) + 0.3, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

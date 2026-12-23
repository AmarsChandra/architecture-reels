// Longaberger Basket Building, Newark (Ohio) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.05; camera.far = 4000; camera.updateProjectionMatrix();
  scene.fog.near = 300; scene.fog.far = 1600;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 1, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- site ----------------
  kit.plane(scene, [4000, 4000], P.grass, [0, -0.02, 0]);
  const lot = kit.plane(scene, [150, 70], 0x5c6168, [0, 0.0, -95]);
  for (let x = -70; x <= 70; x += 6) kit.box(scene, [0.25, 0.02, 5], 0xffffff, [x, 0.01, -95]);
  kit.plane(scene, [3000, 18], 0x3b4046, [0, 0.01, 95]);
  for (let x = -1500; x < 1500; x += 12) kit.box(scene, [5, 0.02, 0.35], 0xffffff, [x, 0.02, 95]);
  kit.plane(scene, [10, 50], 0x9a9a94, [0, 0.015, 46]);
  const rT = rng(9);
  for (let i = 0; i < 140; i++) { const x = -400 + rT() * 800, z = -400 + rT() * 800; if (Math.abs(x) < 90 && Math.abs(z) < 130) continue; if (Math.abs(z - 95) < 14) continue; kit.tree(scene, [x, 0, z], 2 + rT() * 2); }
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData.dir = n % 2 ? -1 : 1; c.userData.o = n * 87; cars.push(c); }
  on(t => cars.forEach(c => c.position.set(-600 + ((c.userData.o + t * 22 * (c.userData.dir > 0 ? 1 : 1.2)) % 1200) * 1, 0, 95 + (c.userData.dir > 0 ? 4 : -4)) && (c.position.x *= c.userData.dir)));

  // ---------------- weave texture ----------------
  const wC = document.createElement('canvas'); wC.width = 512; wC.height = 256; const wg = wC.getContext('2d');
  wg.fillStyle = '#a87a45'; wg.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const over = (r + c) % 2 === 0, y = r * 32, x = c * 64;
    const gr = wg.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, over ? '#e2bd85' : '#c99a5e'); gr.addColorStop(0.5, over ? '#d8ad70' : '#b98a50'); gr.addColorStop(1, over ? '#b88a52' : '#9c703e');
    wg.fillStyle = gr; wg.fillRect(x + (over ? 0 : 10), y + 3, over ? 64 : 44, 26);
  }
  for (let c = 0; c < 8; c++) { wg.fillStyle = 'rgba(90,60,30,0.55)'; wg.fillRect(c * 64 + 2, 0, 6, 256); }
  wg.fillStyle = '#2c3d4e'; wg.fillRect(0, 108, 512, 22);  // window row
  wg.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < 512; x += 32) wg.fillRect(x, 108, 2, 22);
  const mkTex = (rx, ry) => { const t = new THREE.CanvasTexture(wC); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const W = 58.5, Dd = 38.4, H = 28, FX = 208 / 192, FZ = 142 / 126, HT = 24;   // metres; handle top is H + HT
  const weaveF = new THREE.MeshStandardMaterial({ map: mkTex(W / 8, 7), roughness: 0.9, transparent: true });
  const weaveS = new THREE.MeshStandardMaterial({ map: mkTex(Dd / 8, 7), roughness: 0.9, transparent: true });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xbfc3c4, roughness: 0.5, transparent: true });
  const baseMat = kit.mat(0x7a5a36);

  // ---------------- the basket (unit = building metres; group scaled for the desk-size version) ----------------
  const bk = new THREE.Group(); scene.add(bk);
  const bodyG = new THREE.BoxGeometry(W, H, Dd, 8, 7, 6); bodyG.translate(0, H / 2, 0);
  const bodyBase = Float32Array.from(bodyG.attributes.position.array);
  const body = new THREE.Mesh(bodyG, [weaveS, weaveS, roofMat, baseMat, weaveF, weaveF]); body.castShadow = body.receiveShadow = true; bk.add(body);
  let flareK = -1;
  const setFlare = k => { if (k === flareK) return; flareK = k; const a = bodyG.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const y = bodyBase[i + 1] / H; a[i] = bodyBase[i] * (1 + (FX - 1) * k * y); a[i + 2] = bodyBase[i + 2] * (1 + (FZ - 1) * k * y); }
    bodyG.attributes.position.needsUpdate = true; bodyG.computeVertexNormals(); bodyG.computeBoundingSphere(); };
  const rimMat = kit.mat(0x6b4a2a);
  const mkRim = () => { const g = new THREE.Group(); g.bars = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, 1), rimMat); m.castShadow = true; g.add(m); return m; }); bk.add(g);
    g.fit = (w, d, y) => { const [a, b, c, e] = g.bars; a.scale.set(w, 1, 1.4); a.position.set(0, y, d / 2); b.scale.set(w, 1, 1.4); b.position.set(0, y, -d / 2); c.scale.set(1.4, 1, d); c.position.set(w / 2, y, 0); e.scale.set(1.4, 1, d); e.position.set(-w / 2, y, 0); }; return g; };
  const rimTop = mkRim(), rimBot = mkRim();
  // floors with an atrium hole
  const floors = new THREE.Group(); bk.add(floors);
  const slabM = kit.mat(0xe9e4da);
  for (let f = 0; f < 7; f++) { const y = f * 4 + 0.2;
    for (const [w, d, x, z] of [[W - 2, 9, 0, Dd / 2 - 5.5], [W - 2, 9, 0, -Dd / 2 + 5.5], [12, Dd - 20, W / 2 - 7, 0], [12, Dd - 20, -W / 2 + 7, 0]]) kit.box(floors, [w, 0.5, d], 0xe9e4da, [x, y, z], { unique: true }); }
  const atriumP = kit.crowd(floors, 26, [-20, -7, 20, 7], 0.5, 31);
  for (const x of [-14, 0, 14]) kit.tree(floors, [x, 0.5, 0], 1.3);
  // steel frame
  const frame = new THREE.Group(); bk.add(frame);
  const stl = kit.mat(0x7f8b96);
  const cols = [];
  for (let x = -W / 2 + 1; x <= W / 2 - 0.5; x += 8.1) for (const z of [-Dd / 2 + 1, Dd / 2 - 1]) cols.push(kit.box(frame, [0.7, H, 0.7], 0x7f8b96, [x, 0, z], { unique: true }));
  for (let z = -Dd / 2 + 9; z <= Dd / 2 - 9; z += 8) for (const x of [-W / 2 + 1, W / 2 - 1]) cols.push(kit.box(frame, [0.7, H, 0.7], 0x7f8b96, [x, 0, z], { unique: true }));
  const beams = [];
  for (let f = 1; f <= 7; f++) for (const [w, d, x, z] of [[W - 2, 0.6, 0, Dd / 2 - 1], [W - 2, 0.6, 0, -Dd / 2 + 1], [0.6, Dd - 2, W / 2 - 1, 0], [0.6, Dd - 2, -W / 2 + 1, 0]]) { const m = kit.box(frame, [w, 0.6, d], 0x7f8b96, [x, f * 4 - 0.6, z], { unique: true }); m.userData.f = f; beams.push(m); }
  // window glow bands (front + back)
  const glowM = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffb84a, emissiveIntensity: 0, transparent: true, opacity: 0 });
  const bands = [];
  for (let f = 0; f < 7; f++) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.98, 1.6), glowM); m.userData = { f, s }; if (s < 0) m.rotation.y = Math.PI; bk.add(m); bands.push(m); }
  // handles
  const handles = [];
  const handleMat = new THREE.MeshStandardMaterial({ color: 0xb98a52, roughness: 0.8, emissive: 0xff5a1a, emissiveIntensity: 0 });
  for (const hx of [-3.2, 3.2]) {
    const zE = Dd / 2 * FZ - 0.8, pts = [];
    for (let k = 0; k <= 32; k++) { const a = Math.PI * k / 32; pts.push(V3(0, Math.sin(a) * HT, -Math.cos(a) * zE)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 1.1, 8);
    const m = new THREE.Mesh(g, handleMat); m.castShadow = true;
    m.scale.x = 2.6; const hg = new THREE.Group(); hg.add(m); hg.position.set(hx * 0.62, H - 2.5, 0); bk.add(hg); handles.push(hg);
    // stripe bands on handles
    for (let k = 2; k < 32; k += 3) { const a = Math.PI * k / 32, r = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.18, 4, 10), rimMat); r.position.set(0, Math.sin(a) * HT, -Math.cos(a) * zE); r.rotation.x = a; r.scale.x = 2.6; hg.add(r); }
  }
  // icicles hanging from the handles
  const icicles = [];
  for (const hg of handles) for (let k = 5; k <= 27; k += 2) { const a = Math.PI * k / 32, zE = Dd / 2 * FZ - 0.8;
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0xdff3ff, roughness: 0.2, transparent: true, opacity: 0.9 }));
    c.rotation.x = Math.PI; c.userData.p = V3(hg.position.x, H - 2.5 + Math.sin(a) * HT - 1.1, -Math.cos(a) * zE); c.userData.d = (k * 37) % 7 / 7; scene.add(c); icicles.push(c); }

  // ---------------- props ----------------
  const desk = new THREE.Group(); scene.add(desk);
  kit.box(desk, [1.6, 0.06, 0.8], 0x7a5132, [0, 0.72, 0]);
  for (const [x, z] of [[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]]) kit.box(desk, [0.06, 0.72, 0.06], 0x5e3d25, [x, 0, z]);
  kit.box(desk, [0.21, 0.004, 0.3], 0xfbfbf6, [-0.45, 0.75, 0.1]); kit.box(desk, [0.12, 0.09, 0.09], 0x2d3a46, [0.5, 0.75, -0.2]);
  const deskGus = kit.pigeon(desk, 0.18); deskGus.position.set(0.42, 0.75, 0.15); deskGus.rotation.y = -2.2;
  const deskB = B('Ooh, a basket.', [0.42, 1.05, 0.15], 0.07);
  // weave demo panel
  const weave = new THREE.Group(); weave.position.set(0, 14, 70); scene.add(weave); weave.visible = false;
  const stakes = [], weavers = [];
  for (let c = -5; c <= 5; c++) { const m = kit.box(weave, [0.7, 14, 0.5], 0x8a6236, [c * 2.4, -7, 0], { unique: true }); stakes.push(m); }
  for (let r = 0; r < 5; r++) { const pts = []; for (let k = 0; k <= 44; k++) { const x = -13 + k * 26 / 44; pts.push(V3(x, 0, Math.cos((x / 2.4) * Math.PI + r * Math.PI) * 0.6)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 88, 0.9, 4), kit.mat(r % 2 ? 0xe2bd85 : 0xd0a265)); m.scale.set(1, 1.2, 1); m.position.y = -5.4 + r * 2.7; m.userData.r = r; weave.add(m); weavers.push(m); }
  const xWeave = L('✕', [0, 14, 72], 16, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl160 = L('×160', [0, 0, 0], 1, { color: '#ffd23a' });
  const lblStor = L('7 STORIES', [W / 2 + 8, 18, Dd / 2], 6), lblArea = L('180,000 FT²', [W / 2 + 8, 9, Dd / 2], 5.2);
  const lbl192 = L('192 FT', [0, 4, Dd / 2 + 2], 4.5), lbl208 = L('208 FT', [0, H + 5.5, Dd / 2 * FZ + 2], 4.5);
  const arrB = kit.rod(scene, [-W / 2, 1.5, Dd / 2 + 1.5], [W / 2, 1.5, Dd / 2 + 1.5], 0.3, 0xffffff), arrT = kit.rod(scene, [-W / 2 * FX, H + 1.5, Dd / 2 * FZ + 1], [W / 2 * FX, H + 1.5, Dd / 2 * FZ + 1], 0.3, 0xffd23a);
  arrB.visible = arrT.visible = false;
  const lbl150 = L('≈150 TONS', [0, H + HT + 12, 0], 7.5);
  const lblCrack = L('CRACK!', [0, H + 8, 6], 6, { color: '#ff4a2e', stroke: '#ffffff' });
  const chunk = kit.box(scene, [1.6, 1.2, 1.4], 0xdff3ff, [0, 0, 0], { center: true, unique: true }); chunk.visible = false;
  const shards = []; for (let n = 0; n < 10; n++) { const m = kit.box(scene, [0.5, 0.3, 0.5], 0xdff3ff, [0, 0, 0], { center: true, unique: true }); m.visible = false; m.userData.v = V3(Math.cos(n * 2.1) * 6, 6 + (n % 3) * 3, Math.sin(n * 2.1) * 6); shards.push(m); }
  const snowN = 700, snowP = new Float32Array(snowN * 3), sR = rng(4);
  for (let i = 0; i < snowN; i++) { snowP[i * 3] = -70 + sR() * 140; snowP[i * 3 + 1] = sR() * 90; snowP[i * 3 + 2] = -60 + sR() * 120; }
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.BufferAttribute(snowP, 3));
  const snowBase = Float32Array.from(snowP);
  const snow = new THREE.Points(snowG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6 })); scene.add(snow); snow.visible = false;
  const drips = []; for (let n = 0; n < 16; n++) { const m = kit.box(scene, [0.18, 0.5, 0.18], 0x8fd0ff, [0, 0, 0], { center: true, unique: true }); m.visible = false; drips.push(m); }
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const puffs = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); puffs.push(m); }
  const gusB = B('So warm…', [0, 0, 0], 3.2);
  const ribL = kit.box(scene, [7, 0.5, 0.2], 0xe8402f, [-3.5, 2.6, Dd / 2 * 1.02 + 6], { center: true, unique: true }), ribR = kit.box(scene, [7, 0.5, 0.2], 0xe8402f, [3.5, 2.6, Dd / 2 * 1.02 + 6], { center: true, unique: true });
  for (const x of [-7, 7]) kit.box(scene, [0.3, 3, 0.3], 0xd9d4cb, [x, 0, Dd / 2 * 1.02 + 6]);
  const lbl1997 = L('1997', [-16, H + HT + 8, 10], 9), lbl30 = L('$30 MILLION', [-16, H + HT - 2, 10], 6.5);
  const walkers = []; for (let n = 0; n < 30; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); p.visible = false; walkers.push(p); }
  const sold = L('SOLD', [0, 0, 0], 13, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl12 = L('$1.2 MILLION', [0, 0, 0], 7);
  const title = L('LONGABERGER BASKET', [0, 0, 0], 10), sub = L('Newark, Ohio · 1997', [0, 0, 0], 6.5);
  const nextB = B('Next?', [0, 0, 0], 2.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const scaleAt = t => t < T0(2) ? 1 / 160 : Math.pow(160, prog(t, T0(2) + 0.2, D(2) - 0.4, ease.inOut)) / 160;
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(160, 260, 200);
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    // basket scale & placement
    const sc = scaleAt(t); bk.scale.setScalar(sc);
    desk.visible = t < T0(1);
    if (t < T0(1)) { bk.position.set(0, 0.75, 0); bk.rotation.y = t * 0.7; }
    else if (t < T0(2)) { const k = prog(t, T0(1) + 0.3, 0.55, ease.in); bk.position.set(0, lerp(0.7, 0, k), 0); bk.rotation.y = lerp(1.2, 0, prog(t, T0(1), 1.2, ease.out)); }
    else { bk.position.set(0, 0, 0); bk.rotation.y = 0; }
    show(deskB, t, 1.6, T0(1));
    deskGus.userData.flap(t, false); deskGus.position.y = 0.75 + Math.abs(Math.sin(t * 5)) * 0.01;
    // flare
    const fk = t < T0(6) ? 1 : t < T0(7) ? 0 : prog(t, T0(7) + 0.3, 2.0, ease.inOut);
    setFlare(fk);
    const fx = 1 + (FX - 1) * fk, fz = 1 + (FZ - 1) * fk;
    rimTop.fit(W * fx + 0.6, Dd * fz + 0.6, H - 0.9); rimBot.fit(W + 0.6, Dd + 0.6, 0.9);
    // floors / x-ray
    const xray = (t >= T0(3) && t < T0(4)) ? prog(t, T0(3), 0.6) : 0;
    weaveF.opacity = weaveS.opacity = 1 - 0.75 * xray; weaveF.depthWrite = weaveS.depthWrite = xray < 0.05;
    floors.visible = (t >= T0(3) && t < T0(4)) || (t >= T0(11) && t < T0(13));
    floors.children.forEach((m, n) => { if (t < T0(4)) { const f = Math.floor(n / 4); kit.popScale(m, prog(t, T0(3) + 0.3 + f * 0.25, 0.4, ease.back)); } else kit.popScale(m, 1); });
    atriumP.forEach((p, n) => { p.position.x = ((n * 7.3 + t * (n % 2 ? 2 : -2)) % 40 + 40) % 40 - 20; });
    show(lblStor, t, T0(3) + 0.8, T0(4)); show(lblArea, t, T0(3) + 2.2, T0(4));
    // weave demo
    weave.visible = t >= T0(4) && t < T0(6);
    weavers.forEach(m => { const k = prog(t, T0(4) + 0.3 + m.userData.r * 0.35, 1.0, ease.out); m.position.x = lerp(m.userData.r % 2 ? 40 : -40, 0, k);
      const tg = t >= T0(5) ? prog(t, T0(5), 0.9) : 0; m.rotation.z = Math.sin(t * 6 + m.userData.r) * 0.35 * tg; m.position.y = -5.4 + m.userData.r * 2.7 + Math.sin(t * 5 + m.userData.r * 2) * 2.5 * tg; });
    stakes.forEach((m, n) => { const tg = t >= T0(5) ? prog(t, T0(5), 0.9) : 0; m.rotation.z = Math.sin(t * 4 + n) * 0.4 * tg; });
    show(xWeave, t, T0(5) + 0.5, T0(6));
    // S6 build: frame then cladding
    const building = t >= T0(6) && t < T0(7);
    frame.visible = building;
    cols.forEach((m, n) => { m.scale.y = Math.max(0.001, prog(t, T0(6) + (n % 8) * 0.06, 1.2, ease.out)); });
    beams.forEach(m => { m.visible = t >= T0(6) + 0.6 + m.userData.f * 0.12; });
    const clad = building ? prog(t, T0(6) + 2.0, 2.2, ease.inOut) : 1;
    body.scale.y = Math.max(0.001, clad); rimTop.visible = clad > 0.97; bands.forEach(b => (b.visible = clad > 0.97));
    // S7 dims
    arrB.visible = t >= T0(7) && t < T0(8); arrT.visible = t >= T0(7) + 2.2 && t < T0(8);
    show(lbl192, t, T0(7) + 0.4, T0(8)); show(lbl208, t, T0(7) + 2.3, T0(8));
    // handles
    const hov = t < T0(8) ? 0 : 1, drop = prog(t, T0(9) + 0.3, 0.7, ease.in);
    handles.forEach((hg, n) => { hg.visible = t >= T0(8) || t < T0(3); hg.position.y = H - 2.5 + (t >= T0(8) ? (1 - drop) * 45 + Math.sin(t * 2 + n) * (1 - drop) * 1.5 : 0); });
    show(lbl150, t, T0(9) + 1.1, T0(10));
    // roof glass
    const glass = t >= T0(11) ? prog(t, T0(11), 0.8) : 0;
    roofMat.color.setRGB(lerp(0.75, 0.55, glass), lerp(0.76, 0.78, glass), lerp(0.77, 0.9, glass)); roofMat.opacity = 1 - 0.6 * glass; roofMat.depthWrite = glass < 0.1;
    // S12 snow + icicles + falling chunk
    snow.visible = t >= T0(12) && t < T0(14);
    if (snow.visible) { const a = snowG.attributes.position.array; for (let i = 0; i < snowN; i++) { a[i * 3 + 1] = (((snowBase[i * 3 + 1] - t * 6) % 90) + 90) % 90; a[i * 3] = snowBase[i * 3] + Math.sin(t + i) * 1.5; } snowG.attributes.position.needsUpdate = true; }
    const iceG = prog(t, T0(12) + 0.3, 1.8, ease.out), melt = prog(t, T0(13) + 0.5, 2.0, ease.inOut);
    icicles.forEach(c => { const s = t >= T0(12) && t < T0(14) ? Math.max(0.001, iceG * (1 - melt) * (0.6 + c.userData.d * 0.7)) : 0.001; c.visible = s > 0.01; c.scale.set(1, s, 1); c.position.copy(c.userData.p).add(V3(0, -1.2 * s, 0)); });
    const fall = prog(t, T0(12) + 2.3, 0.9, ease.in), hit = T0(12) + 3.2;
    chunk.visible = t >= T0(12) + 2.3 && t < hit; chunk.position.set(3.2, lerp(H + HT - 4.5, H + 0.4, fall), -6); chunk.rotation.set(t * 3, t * 2, 0);
    shards.forEach(m => { const u = t - hit; m.visible = u >= 0 && u < 0.9 && t < T0(13); m.position.set(3.2 + m.userData.v.x * u, H + 0.4 + m.userData.v.y * u - 12 * u * u, -6 + m.userData.v.z * u); });
    lblCrack.position.set(3.2, H + 7, -6); show(lblCrack, t, hit, T0(13));
    // S13 heated handles
    const heat = t >= T0(13) ? prog(t, T0(13) + 0.2, 0.8) * (t < T0(15) ? 1 : 1 - prog(t, T0(15), 1)) : 0;
    handleMat.emissiveIntensity = heat * (0.55 + 0.15 * Math.sin(t * 6));
    drips.forEach((m, n) => { const c = icicles[(n * 5) % icicles.length]; const u = ((t * 1.3 + n * 0.37) % 1); m.visible = t >= T0(13) + 0.6 && t < T0(14) && melt < 0.98; m.position.copy(c.userData.p).add(V3(0, -u * 14, 0)); });
    // S14 Gus
    gus.visible = false;
    if (t >= T0(14) && t < T0(15) || t >= T0(19) - 0.2) {
      gus.visible = true; const t0 = t >= T0(19) - 0.2 ? T0(19) - 0.2 : T0(14), k = prog(t, t0, 1.1, ease.out);
      gus.position.set(lerp(30, 2, k), H - 2.5 + HT + 1.3 + lerp(18, 0, k), lerp(20, 0, k)); gus.rotation.set(0, 1.2 + Math.sin(t * 1.5) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      if (t < T0(15) && k > 0.98) gus.scale.set(1.15, 0.85 + Math.sin(t * 3) * 0.03, 1.15);
      else gus.scale.setScalar(1);
    }
    puffs.forEach((m, n) => { const u = ((t - T0(14)) * 0.7 + n / 8) % 1; m.visible = t >= T0(14) + 1.0 && t < T0(15); m.position.set(2 + Math.sin(n * 2) * 1.5, H - 2.5 + HT + 1 + u * 7, Math.cos(n * 2) * 1.5); m.scale.setScalar(0.5 + u * 1.4); m.material.opacity = 0.7 * (1 - u); });
    gusB.position.set(2, H - 2.5 + HT + 6.4, 0); show(gusB, t, T0(14) + 1.6, T0(15));
    // S15 opening
    const cut = prog(t, T0(15) + 0.9, 0.6, ease.in);
    ribL.position.set(-3.5, 2.6 - cut * 2.3, Dd / 2 * 1.02 + 6); ribL.rotation.z = -cut * 1.2; ribR.position.set(3.5, 2.6 - cut * 2.3, Dd / 2 * 1.02 + 6); ribR.rotation.z = cut * 1.2;
    show(lbl1997, t, T0(15) + 0.9, T0(16)); show(lbl30, t, T0(15) + 2.4, T0(16));
    walkers.forEach((p, n) => { const u = ((t - T0(15) - 1.2) * 0.12 + n / 30); p.visible = t >= T0(15) + 1.2 && t < T0(16) && u % 1 < 0.95; p.position.set(-3 + (n % 4) * 2, Math.abs(Math.sin(t * 8 + n)) * 0.1, Dd / 2 * 1.02 + 6 + 45 * (1 - (u % 1))); p.rotation.y = Math.PI; });
    // window glow: warm in S15, out in S16
    const lit = t >= T0(15) ? prog(t, T0(15), 0.5) * (1 - prog(t, T0(16) + 0.4, 0.8)) : 0;
    glowM.opacity = lit * 0.95; glowM.emissiveIntensity = lit * 1.2;
    bands.forEach(b => { const y = b.userData.f * 4 + 2.55, zz = Dd / 2 * (1 + (FZ - 1) * fk * y / H) + 0.08; b.position.set(0, y, zz * b.userData.s); b.scale.x = 1 + (FX - 1) * fk * y / H;
      b.rotation.x = b.userData.s * -Math.atan((FZ - 1) * fk * Dd / 2 / H); });
    sold.position.set(-12, H + HT + 4, 12); show(sold, t, T0(16) + 1.3, T0(17)); lbl12.position.set(-12, H + HT - 15, 12); show(lbl12, t, T0(16) + 3.0, T0(17));
    nextB.position.set(2.2, H - 2.5 + HT + 5.6, 0); show(nextB, t, T0(19) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const DK = 0.88;
  dir.add({ t0: 0, orbit: { center: [0, DK, 0], radius: 1.5, radius2: 0.55, height: 0.7, height2: 0.12, a0: -2.6, a1: 0.9, lookY: 0.0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 1.6, radius2: 0.9, height: 0.6, height2: 0.2, a0: 1.4, a1: -0.2, lookY: 0.1 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0.4, 0.2, 0.6], look: [0, 0.1, 0] }, to: { pos: [64, 32, 100], look: [0, 14, 0] } })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 95, radius2: 78, height: 55, height2: 40, a0: 0.3, a1: 1.1, lookY: 12 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [-16, 18, 100], look: [0, 14, 70] }, to: { pos: [8, 13, 90], look: [0, 14, 70] }, push: 0, drift: 0.4 })
    .add({ t0: T0(5), from: { pos: [12, 22, 92], look: [0, 14, 70] }, to: { pos: [-10, 9, 88], look: [0, 14, 70] }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 115, radius2: 90, height: 30, height2: 55, a0: -0.7, a1: 0.3, lookY: 14 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 105, radius2: 80, height: 12, height2: 30, a0: -1.9, a1: -0.7, lookY: 14 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [75, 55, 95], look: [0, 50, 0] }, to: { pos: [55, 70, 75], look: [0, 55, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 120, radius2: 88, height: 18, height2: 34, a0: 0.5, a1: 1.4, lookY: 32 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 115, radius2: 95, height: 40, height2: 72, a0: 1.0, a1: 2.0, lookY: 30 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [14, H + 60, 34], look: [0, H, 0] }, to: { pos: [6, H + 26, 12], look: [0, 0, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(12), orbit: { center: [3, H, -4], radius: 44, radius2: 26, height: 16, height2: 8, a0: 0.1, a1: 1.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, H, 0], radius: 62, radius2: 48, height: 22, height2: 14, a0: 0.4, a1: 1.3, lookY: 10 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [2, H + 22, 0], radius: 18, radius2: 9, height: 9, height2: 4, a0: 0.4, a1: 1.7, lookY: 0.4 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [34, 5, Dd / 2 + 55], look: [0, 10, Dd / 2] }, to: { pos: [14, 4, Dd / 2 + 32], look: [0, 14, Dd / 2] }, push: 0, drift: 0.4 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 120, radius2: 88, height: 26, height2: 50, a0: 1.5, a1: -0.2, lookY: 20 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [-170, 28, 230], look: [0, 22, 0] }, to: { pos: [-70, 34, 185], look: [0, 22, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 165, radius2: 125, height: 35, height2: 60, a0: 2.6, a1: 3.4, lookY: 28 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [2, H - 2.5 + HT + 1, 0], radius: 10, radius2: 7.5, height: 4, height2: 2.5, a0: 0.3, a1: 1.5, lookY: 1.4 }, push: 0 });
  const camWrap = {
    cutTimes: () => dir.cutTimes(),
    apply(t) {
      dir.apply(t);
      if (t >= T0(2) && t < T0(3)) {           // follow the growing basket so the world shrinks around it
        const s = scaleAt(t) * 160, a = lerp(0.55, -0.15, prog(t, T0(2), D(2), ease.inOut));
        const r = 1.18 * s / 160;
        camera.position.set(Math.sin(a) * 110 * r, 0.05 + 38 * r + (1 - s / 160) * 0.1, Math.cos(a) * 110 * r);
        camera.lookAt(0, 12 * r, 0);
        camera.updateMatrixWorld();
      }
      const pin = (o, d, u) => { const f = V3(0, 0, 0); camera.getWorldDirection(f); const up = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1); o.position.copy(camera.position).addScaledVector(f, d).addScaledVector(up, u); };
      camera.updateMatrixWorld();
      if (t >= T0(2) && t < T0(3)) { lbl160.scale.multiplyScalar(1); pin(lbl160, 10, 3.4); }
      if (t >= T0(18) && t < T0(19)) { pin(title, 100, 36); pin(sub, 100, 25); }
    }
  };
  on(t => {
    lbl160.visible = t >= T0(2) + 1.2 && t < T0(3); if (lbl160.visible) kit.popScale(lbl160, prog(t, T0(2) + 1.2, 0.45, ease.back));
    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
  });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 0.85, at(/^160/), at(/^seven$/i), at(/^180/), T0(5) + 0.5, T0(8), T0(9) + 1.0, at(/^150/), T0(11), T0(12) + 3.2, T0(13), at(/^1997/), at(/^30$/), T0(16) + 1.3, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(2) + 1.2, T0(3) + 0.8, T0(3) + 2.2, T0(5) + 0.5, T0(7) + 0.4, T0(7) + 2.3, T0(9) + 1.1, T0(14) + 1.6, T0(15) + 0.9, T0(15) + 2.4, T0(16) + 1.3, T0(16) + 3.0, T0(18) + 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.85, type: 'thud' }, { t: T0(9) + 1.0, type: 'thud' }, { t: T0(12) + 3.2, type: 'thud' }, { t: T0(13) + 0.2, type: 'ding' }, { t: T0(15) + 0.9, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

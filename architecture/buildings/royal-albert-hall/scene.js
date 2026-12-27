// Royal Albert Hall, London — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  const A = 41, BZ = 36, HD = 25, DR = 16;   // outer semi-axes, drum height, dome rise (41 m total)
  const FRONT = [-Math.PI / 2, Math.PI], BACK = [Math.PI / 2, Math.PI];   // cylinder theta ranges (z>0 / z<0)

  // ---------------- Kensington ----------------
  kit.plane(scene, [3000, 3000], 0x8fb36a, [0, -0.02, 0]);
  kit.plane(scene, [3000, 16], 0x3b4046, [0, 0.0, BZ + 22]);
  kit.plane(scene, [3000, 3], 0xcfc8ba, [0, 0.005, BZ + 12.5]);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(0xcfc8ba)); plaza.rotation.x = -Math.PI / 2; plaza.scale.set(A + 9, BZ + 9, 1); plaza.position.y = 0.003; plaza.receiveShadow = true; scene.add(plaza);
  for (let n = 0; n < 40; n++) { const x = -150 + n * 7.6, z = BZ + 40 + (n * 37) % 40; kit.tree(scene, [x, 0, z], 3 + (n % 3) * 0.6); }
  kit.city(scene, [-260, -260, 260, -70], { seed: 9, minH: 14, maxH: 30, cell: 22, fill: 0.85 });
  for (const sx of [-1, 1]) kit.city(scene, [sx > 0 ? 70 : -260, -70, sx > 0 ? 260 : -70, 30], { seed: 4 + sx, minH: 14, maxH: 28, cell: 22, fill: 0.85 });
  // Albert Memorial across the road
  const mem = new THREE.Group(); mem.position.set(0, 0, BZ + 62); scene.add(mem);
  kit.box(mem, [14, 2, 14], 0xcfc8ba, [0, 0, 0]); kit.box(mem, [8, 7, 8], 0xd9d2c2, [0, 2, 0]);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 16, 8), new THREE.MeshStandardMaterial({ color: 0xe0b84a, metalness: 0.6, roughness: 0.35 })); spire.position.y = 17; mem.add(spire);
  const albert = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 3, 10), new THREE.MeshStandardMaterial({ color: 0xe8c050, metalness: 0.7, roughness: 0.3 })); albert.position.set(0, 10.5, 0); mem.add(albert);
  const lamp = new THREE.Group(); lamp.position.set(8, 0, BZ + 13.5); scene.add(lamp);
  kit.rod(lamp, V3(0, 0, 0), V3(0, 5, 0), 0.12, 0x23272c); kit.box(lamp, [0.7, 0.9, 0.7], 0x23272c, [0, 5, 0]);
  const cars = [0, 1, 2, 3].map(n => kit.car(scene, [0, 0, 0], [0xd9473a, 0x23272c, 0x3a7bd5, 0xf2f2f2][n], n % 2 ? Math.PI : 0));
  on(t => cars.forEach((c, n) => { const d = n % 2 ? -1 : 1; let x = ((-120 + n * 60 + d * t * 9) % 240 + 240) % 240 - 120; c.position.set(x, 0, BZ + 22 + (d > 0 ? 3 : -3)); }));

  // ---------------- exterior shell ----------------
  const bC = document.createElement('canvas'); bC.width = 512; bC.height = 256; const bg = bC.getContext('2d');
  bg.fillStyle = '#a4523a'; bg.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 6) { bg.fillStyle = 'rgba(70,30,20,0.18)'; bg.fillRect(0, y, 512, 1); }
  bg.fillStyle = '#d9c7a4'; bg.fillRect(0, 26, 512, 22); bg.fillStyle = '#7a5a3a'; for (let x = 0; x < 512; x += 18) bg.fillRect(x + 4, 30, 9, 14);   // mosaic frieze
  bg.fillStyle = '#e8dcc4'; bg.fillRect(0, 18, 512, 6); bg.fillRect(0, 150, 512, 6); bg.fillRect(0, 236, 512, 8);
  for (let x = 0; x < 512; x += 64) { for (const [y, h] of [[70, 60], [168, 52]]) { bg.fillStyle = '#e8dcc4'; bg.beginPath(); bg.arc(x + 32, y + 12, 14, Math.PI, 0); bg.lineTo(x + 46, y + h); bg.lineTo(x + 18, y + h); bg.fill(); bg.fillStyle = '#2d3640'; bg.beginPath(); bg.arc(x + 32, y + 14, 11, Math.PI, 0); bg.lineTo(x + 43, y + h - 2); bg.lineTo(x + 21, y + h - 2); bg.fill(); } }
  const bT = new THREE.CanvasTexture(bC); bT.colorSpace = THREE.SRGBColorSpace; bT.wrapS = THREE.RepeatWrapping; bT.repeat.set(7, 1);
  const brickM = new THREE.MeshStandardMaterial({ map: bT, roughness: 0.85, side: THREE.DoubleSide });
  const shell = new THREE.Group(); scene.add(shell);
  const half = (range, parent, geoF, m) => { const o = new THREE.Mesh(geoF(range), m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const drumG = r => { const g = new THREE.CylinderGeometry(1, 1, HD, 48, 1, true, r[0], r[1]); g.translate(0, HD / 2, 0); return g; };
  const drumF = half(FRONT, shell, drumG, brickM), drumB = half(BACK, shell, drumG, brickM);
  [drumF, drumB].forEach(o => o.scale.set(A, 1, BZ));
  const corniceM = kit.mat(0xe2d6bd);
  const ringG = r => { const g = new THREE.CylinderGeometry(1.03, 1.03, 1.4, 48, 1, true, r[0], r[1]); g.translate(0, HD, 0); return g; };
  const cornF = half(FRONT, shell, ringG, corniceM), cornB = half(BACK, shell, ringG, corniceM); [cornF, cornB].forEach(o => o.scale.set(A, 1, BZ));
  // porches
  const porches = new THREE.Group(); scene.add(porches);
  for (const [x, z, ry] of [[0, BZ + 3, 0], [A + 3, 0, Math.PI / 2], [-A - 3, 0, Math.PI / 2], [0, -BZ - 3, 0]]) { const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = ry; porches.add(p);
    kit.box(p, [12, 14, 7], 0xa4523a, [0, 0, 0]); kit.box(p, [13, 1.2, 7.6], 0xe2d6bd, [0, 14, 0]); for (const dx of [-3.5, 0, 3.5]) kit.box(p, [2.4, 6, 7.2], 0x2d3640, [dx, 0, 0]); }
  // glass + iron dome (spherical cap squashed to the ellipse)
  const DA = A - 1.5, DB = BZ - 1.5;
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfd8e6, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const domeG = r => new THREE.SphereGeometry(1, 48, 14, r[0], r[1], 0, Math.PI / 2);
  // sphere phi: front (z>0) is phi in [0, PI]
  const domeF = half([0, Math.PI], shell, domeG, glassM), domeB = half([Math.PI, Math.PI], shell, domeG, glassM);
  [domeF, domeB].forEach(o => { o.scale.set(DA, DR, DB); o.position.y = HD + 0.6; o.castShadow = false; });
  const ironM = kit.mat(0x39414a);
  const ribsF = new THREE.Group(), ribsB = new THREE.Group(); shell.add(ribsF); shell.add(ribsB);
  const ribs = [];
  for (let k = 0; k < 28; k++) { const ph = k / 28 * Math.PI * 2; const pts = []; for (let j = 0; j <= 10; j++) { const th = j / 10 * Math.PI / 2; pts.push(V3(-Math.cos(ph) * Math.sin(th) * DA, HD + 0.6 + Math.cos(th) * DR, Math.sin(ph) * Math.sin(th) * DB)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.28, 5), ironM); m.castShadow = true; (Math.sin(ph) > 0.02 ? ribsF : ribsB).add(m); ribs.push(m); }
  for (const th of [0.45, 0.9, 1.25]) for (const [grp, a0] of [[ribsF, 0], [ribsB, Math.PI]]) { const pts = []; for (let j = 0; j <= 24; j++) { const ph = a0 + j / 24 * Math.PI; pts.push(V3(-Math.cos(ph) * Math.sin(th) * DA, HD + 0.6 + Math.cos(th) * DR, Math.sin(ph) * Math.sin(th) * DB)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.22, 5), ironM); grp.add(m); ribs.push(m); }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 2, 16), kit.mat(0x39414a)); lantern.position.y = HD + DR + 0.9; shell.add(lantern);
  // ---------------- interior (back half only: seen in cutaway) ----------------
  const inner = new THREE.Group(); scene.add(inner); inner.visible = false;
  const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 48), kit.mat(0x8a5a3a)); arena.rotation.x = -Math.PI / 2; arena.scale.set(A - 1, BZ - 1, 1); arena.position.y = 0.15; inner.add(arena);
  const seatM = kit.mat(0x9a2a32), seatTop = kit.mat(0xc9a56a);
  const tiers = [[20, 15, 1.2], [25, 20, 5], [29, 24, 9.5], [33, 28, 14], [37, 32, 19]];
  tiers.forEach(([a, b, y], i) => { const g = new THREE.CylinderGeometry(1, 1, y, 40, 1, true, BACK[0] - 0.25, BACK[1] + 0.5); g.translate(0, y / 2, 0); const m = new THREE.Mesh(g, seatM); m.scale.set(a, 1, b); inner.add(m);
    const rg = new THREE.RingGeometry(1, (i < 4 ? tiers[i + 1][0] : A - 1) / a, 40, 1, 0, Math.PI + 0.5); rg.rotateX(-Math.PI / 2); rg.rotateY(-0.25); const r = new THREE.Mesh(rg, seatTop); r.material = seatTop; r.scale.set(a, 1, b); r.position.y = y; inner.add(r); });
  // organ at the west end (-x)
  const organ = new THREE.Group(); organ.position.set(-30, 8, 0); inner.add(organ);
  kit.box(organ, [3, 14, 18], 0x6b4220, [0, 0, 0]);
  for (let k = 0; k < 15; k++) { const h = 8 + Math.sin(k / 14 * Math.PI) * 9; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, h, 10), new THREE.MeshStandardMaterial({ color: 0xd9b44a, metalness: 0.7, roughness: 0.3 })); p.position.set(1.8, 3 + h / 2, -7 + k); organ.add(p); }
  const stageP = kit.box(inner, [12, 1.2, 20], 0x6b4220, [-21, 0, 0]);
  const audience = new THREE.Group(); inner.add(audience); kit.crowd(audience, 40, [-12, -12, 14, 12], 0, 6); audience.visible = false;
  const band = new THREE.Group(); inner.add(band); kit.crowd(band, 10, [-26, -8, -17, 8], 1.2, 3);
  // ---------------- echo fixes ----------------
  const awning = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: 0.9, side: THREE.DoubleSide })); awning.scale.set(30, 3.2, 25); scene.add(awning); awning.visible = false;
  const panels = new THREE.Group(); scene.add(panels); panels.visible = false;
  for (let r = 0; r < 4; r++) { const n = 8 + r * 8; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const p = kit.box(panels, [3.4, 0.25, 2.2], 0xb8c0c8, [Math.cos(a) * (6 + r * 6.5), 0, Math.sin(a) * (5 + r * 5.4)], { center: true }); p.rotation.y = -a; p.rotation.z = 0.25; p.castShadow = false; } }
  const mushG = new THREE.CylinderGeometry(1.9, 1.1, 0.5, 18), mushM = new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: 0.6 });
  const MY = 22.5;
  const mush = [];
  { let k = 0; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = i * 4.6 + (j % 2) * 2.3, z = j * 3.9; if ((x / 30) ** 2 + (z / 26) ** 2 > 1 || mush.length >= 135) continue; const m = new THREE.Mesh(mushG, mushM); m.castShadow = true; m.visible = false; scene.add(m); m.userData = { x, z, k: k++ }; mush.push(m); } }
  // the 85 that stay (closest to centre / over the stage), the rest fly off
  const order = mush.slice().sort((a, b) => (Math.hypot(a.userData.x + 6, a.userData.z * 1.2)) - (Math.hypot(b.userData.x + 6, b.userData.z * 1.2)));
  order.forEach((m, i) => { m.userData.keep = i < 85; m.userData.tx = m.userData.x * 0.82 - 3; m.userData.tz = m.userData.z * 0.82; });
  // sound dots
  const SRC = V3(-21, 5, 0);
  const dotM = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 1, depthWrite: false });
  const dots = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), dotM); m.visible = false; scene.add(m); const a = n * 2.399, e = 0.35 + (n % 7) / 7 * 0.9; m.userData = { d: V3(Math.cos(a) * Math.cos(e) * 0.9 + 0.35, Math.sin(e), Math.sin(a) * Math.cos(e)).normalize(), ph: (n % 10) / 10, s: V3(Math.cos(n * 1.7), -0.3 + (n % 5) * 0.15, Math.sin(n * 1.7)).normalize() }; dots.push(m); }
  const fold = (v, lo, hi) => { const w = hi - lo; const m = ((v - lo) % (2 * w) + 2 * w) % (2 * w); return lo + (m < w ? m : 2 * w - m); };
  // ---------------- labels ----------------
  const albertL = L('FOR PRINCE ALBERT', [0, 0, 0], 1.6, { color: '#ffd23a' });
  const barH = kit.box(scene, [0.6, 1, 0.6], 0xffd23a, [A + 6, 0, 8], { unique: true });
  const l41 = L('41 M', [A + 6, 44.5, 8], 5.4), ovalL = L('BRICK OVAL', [0, 32, BZ], 5.4, { color: '#ffb08a' });
  const l11 = L('11 SECONDS', [0, 46, 0], 6.7, { color: '#7fe3ff' }), l1871 = L('1871', [0, 50, 0], 7.4), twiceL = L('HEAR IT TWICE', [0, 42, 0], 5.1, { color: '#ffd23a' });
  const canvasL = L('CANVAS', [0, 30, 6], 5.1), stillL = L('STILL ECHOES', [0, 44, 0], 5.1, { color: '#ff8a6a' });
  const l1949 = L('1949', [0, 50, 0], 7.4), metalL = L('METAL PANELS', [0, 42, 0], 4.8), l1969 = L('1969', [0, 50, 0], 7.4), l135 = L('135 MUSHROOMS', [0, 42, 0], 5.4, { color: '#ffd23a' });
  const scatL = L('SCATTERED!', [0, 44, 0], 5.4, { color: '#7fe3ff' }), l50 = L('−50', [0, 44, 0], 6.4, { color: '#ff8a6a' }), l85 = L('85 LEFT', [0, 36.5, 0], 5.4, { color: '#ffd23a' });
  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const cooB = B('COO!', [0, 0, 0], 1.2), noB = B('…no echo?', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L('ROYAL ALBERT HALL', [0, 0, 0], 3.2), sub = L('London · 1871', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const tCut0 = T0(4) + 0.2, tCut1 = T0(16) - 0.3;
  const GM = order[3];   // Gus's mushroom
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(-60, 130, 100);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // build (S1-S2)
    const rise = t < T0(1) ? 1 : prog(t, T0(1) + 0.3, 1.6, ease.out);
    const pre = t < T0(1);
    shell.visible = !pre || true;
    drumF.scale.y = drumB.scale.y = Math.max(0.01, pre ? 0.01 : rise);
    const domeOn = t >= T0(2); const dk = prog(t, T0(2) + 0.2, 1.4, ease.out);
    ribs.forEach((r, i) => { r.visible = domeOn && dk > (i % 28) / 40; });
    glassM.opacity = domeOn ? 0.55 * prog(t, T0(2) + 1.2, 0.8) : 0;
    [cornF, cornB, domeF, domeB, lantern].forEach(o => o.visible = rise > 0.97);
    if (pre) { [drumF, drumB].forEach(o => o.visible = false); porches.visible = false; } else { [drumF, drumB].forEach(o => o.visible = true); porches.visible = true; porches.scale.set(1, Math.max(0.01, prog(t, T0(1) + 1.2, 0.6, ease.back)), 1); }
    lantern.visible = domeOn && dk > 0.9;
    show(ovalL, t, T0(1) + 1.0, T0(2));
    const bk = t >= T0(2) && t < T0(3) ? prog(t, T0(2) + 0.6, 1.0, ease.out) : 0; barH.visible = bk > 0.01; barH.scale.set(1, Math.max(0.01, bk * 41), 1);
    show(l41, t, T0(2) + 1.4, T0(3) + 0.3);
    // cutaway
    const cut = t >= tCut0 && t < tCut1;
    [drumF, cornF, domeF, ribsF].forEach(o => o.visible = o.visible && !cut); if (cut) ribsF.visible = false; else ribsF.visible = domeOn;
    porches.children[0].visible = !cut;
    inner.visible = cut; audience.visible = t >= T0(6);
    // sound dots
    let mode = 'off';
    if (t >= T0(4) + 0.5 && t < T0(7) + 1.2) mode = 'bounce'; else if (t >= T0(7) + 1.2 && t < T0(10)) mode = t >= T0(9) + 0.8 ? 'faint' : 'quiet'; else if (t >= T0(10) + 2.5 && t < T0(12)) mode = 'scatter';
    const ceil = t < T0(7) + 1.2 ? 38 : 22;
    dots.forEach((m, n) => { const ud = m.userData; m.visible = mode !== 'off' && cut && (mode === 'bounce' || n % (mode === 'faint' ? 3 : 2) === 0); if (!m.visible) return;
      const P = 3.6; const u = ((t * 0.9 / P + ud.ph) % 1) * P; const sp = 16;
      if (mode === 'scatter') { const tHit = (MY - 0.8 - SRC.y) / (ud.d.y * sp); if (u < tHit) { m.position.copy(SRC).addScaledVector(ud.d, sp * u); m.scale.setScalar(1); }
        else { const hp = SRC.clone().addScaledVector(ud.d, sp * tHit); m.position.copy(hp).addScaledVector(ud.s, sp * 0.7 * (u - tHit)); const f = 1 - clamp((u - tHit) / 0.9, 0, 1); m.scale.setScalar(Math.max(0.01, f)); } return; }
      const p = SRC.clone().addScaledVector(ud.d, sp * u);
      m.position.set(fold(p.x, -30, 30), fold(p.y, 1, ceil), fold(p.z, -25, 25)); m.scale.setScalar(mode === 'bounce' ? 1 : mode === 'quiet' ? 0.7 : 0.45); });
    dotM.opacity = mode === 'bounce' ? 0.95 : mode === 'quiet' ? 0.7 : 0.55;
    show(l11, t, T0(5) + 0.5, T0(6)); show(l1871, t, T0(6) + 0.2, T0(7)); show(twiceL, t, T0(6) + 1.8, T0(7));
    // awning (S7-S9), panels (S9-S10)
    awning.visible = t >= T0(7) + 0.3 && t < T0(9) + 0.8 && cut; if (awning.visible) awning.position.y = lerp(HD + 14, HD - 0.5, prog(t, T0(7) + 0.3, 1.0, ease.out)) + (t > T0(9) + 0.3 ? prog(t, T0(9) + 0.3, 0.5, ease.in) * 30 : 0);
    show(canvasL, t, T0(7) + 1.0, T0(8)); show(stillL, t, T0(8) + 1.0, T0(9));
    panels.visible = t >= T0(9) + 0.8 && t < T0(10) + 1.0 && cut; if (panels.visible) { panels.position.y = HD - 1 + (1 - prog(t, T0(9) + 0.8, 0.7, ease.back)) * 10 + prog(t, T0(10) + 0.4, 0.6, ease.in) * 30; }
    show(l1949, t, T0(9) + 0.2, T0(10)); show(metalL, t, T0(9) + 1.2, T0(10));
    // mushrooms
    mush.forEach(m => { const ud = m.userData; const st = T0(10) + 0.6 + (ud.k / 135) * 2.0; m.visible = t >= st && (cut || t >= T0(16)); if (!m.visible) return;
      let y = lerp(MY + 18, MY, prog(t, st, 0.5, ease.out)), x = ud.x, z = ud.z;
      if (t >= T0(15) + 0.6) { if (ud.keep) { const k = prog(t, T0(15) + D(15) * 0.45 + (ud.k % 10) * 0.05, 1.2, ease.inOut); x = lerp(ud.x, ud.tx, k); z = lerp(ud.z, ud.tz, k); }
        else { const k = prog(t, T0(15) + 0.6 + (ud.k % 20) * 0.04, 1.0, ease.in); y += k * 40; m.visible = k < 0.98; } }
      m.position.set(x, y, z); m.rotation.y = ud.k; });
    show(l1969, t, T0(10) + 0.2, T0(10) + 1.5); show(l135, t, T0(10) + 1.6, T0(11)); show(scatL, t, T0(11) + 1.4, T0(12));
    show(l50, t, T0(15) + 0.8, T0(16)); show(l85, t, T0(15) + D(15) * 0.5, T0(16));
    // Gus
    gus.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.set(8, 5.45, BZ + 13.5); gus.rotation.set(0, -0.4, 0); gus.userData.flap(t, false); gus.position.y += Math.abs(Math.sin(t * 5)) * 0.05; }
    else if (t >= T0(12) && t < T0(15) + 0.5) { gus.visible = true; const top = GM.position.clone().add(V3(0, 0.25, 0)); const k = prog(t, T0(12) + 0.1, D(12) + 0.8, ease.inOut);
      gus.position.copy(top).add(V3(lerp(14, 0, k), lerp(-14, 0, k) + Math.sin(k * Math.PI) * 3, lerp(18, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98);
      if (t >= T0(14) && t < T0(14) + 1.0) gus.position.y += Math.abs(Math.sin(t * 14)) * 0.2; }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); const tp = V3(0, HD + DR + 1.9, 0); gus.position.copy(tp).add(V3(lerp(-7, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
    albertL.position.set(0, 26, BZ + 62); show(albertL, t, 0.6, T0(1));
    cooB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(cooB, t, T0(14) + 0.1, T0(14) + D(14) * 0.55);
    noB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(noB, t, T0(14) + D(14) * 0.55, T0(15));
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gm = GM.userData;
  dir.add({ t0: 0, orbit: { center: [8, 5.2, BZ + 13.5], radius: 4, radius2: 16, height: 0.8, height2: 7, a0: -1.0, a1: 1.6, lookY: 0.4 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 30, height2: 40, a0: -0.8, a1: 0.9, lookY: 10 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 0, 0], radius: 105, radius2: 85, height: 22, height2: 34, a0: 0.9, a1: -0.6, lookY: 22 }, push: 0 })
    .add({ t0: T0(3), from: { pos: [30, 20, 110], look: [0, 22, 0] }, to: { pos: [12, 26, 78], look: [0, 26, 0] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 95, radius2: 72, height: 30, height2: 26, a0: 0.7, a1: -0.5, lookY: 18 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [-4, 0, 0], radius: 70, radius2: 58, height: 20, height2: 30, a0: -0.6, a1: 0.5, lookY: 18 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 80, radius2: 64, height: 34, height2: 24, a0: 0.6, a1: -0.4, lookY: 14 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 76, radius2: 62, height: 18, height2: 28, a0: -0.5, a1: 0.5, lookY: 20 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [-4, 0, 0], radius: 62, radius2: 70, height: 12, height2: 20, a0: 0.5, a1: -0.5, lookY: 18 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 78, radius2: 64, height: 26, height2: 18, a0: -0.6, a1: 0.4, lookY: 20 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 72, radius2: 56, height: 14, height2: 22, a0: 0.6, a1: -0.6, lookY: 20 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-6, 0, 0], radius: 62, radius2: 52, height: 30, height2: 22, a0: -0.5, a1: 0.6, lookY: 18 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [gm.x + 20, MY - 10, gm.z + 26], look: [gm.x, MY - 2, gm.z] }, to: { pos: [gm.x + 8, MY + 1, gm.z + 10], look: [gm.x, MY, gm.z] }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [gm.x, MY + 0.3, gm.z], radius: 7, radius2: 5, height: 1.8, height2: 1.4, a0: 0.2, a1: 1.1, lookY: 0.8 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [gm.x, MY + 0.3, gm.z], radius: 6, radius2: 8, height: 1.5, height2: 2.5, a0: 1.2, a1: 0.2, lookY: 1.0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [-3, 0, 0], radius: 76, radius2: 58, height: 12, height2: 22, a0: -0.6, a1: 0.6, lookY: 21 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 115, radius2: 95, height: 14, height2: 22, a0: 0.8, a1: -0.4, lookY: 22 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, HD + DR + 1.8, 0], radius: 9, radius2: 6, height: 2.6, height2: 1.5, a0: 0.0, a1: 2.6, lookY: 0.3 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 1.0, T0(2) + 1.4, tCut0, T0(5) + 0.5, at(/^1871/), T0(7) + 1.0, at(/^1949/), at(/^1969/), T0(11) + 1.4, T0(14) + 0.1, T0(15) + 0.8, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 1.0, T0(2) + 1.4, T0(5) + 0.5, T0(6) + 0.2, T0(6) + 1.8, T0(7) + 1.0, T0(8) + 1.0, T0(9) + 0.2, T0(9) + 1.2, T0(10) + 0.2, T0(10) + 1.6, T0(11) + 1.4, T0(14) + 0.1, T0(14) + D(14) * 0.55, T0(15) + 0.8, T0(15) + D(15) * 0.5, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(10) + 0.9 + k * 0.33, type: 'thud' });
  sfx.push({ t: T0(4) + 0.6, type: 'ding' }, { t: T0(4) + 1.4, type: 'ding' }, { t: T0(4) + 2.2, type: 'ding' }, { t: T0(7) + 0.9, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

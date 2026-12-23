// Elephant Building, Bangkok — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const P = style.PALETTE;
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
  Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 1, far: 800 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- site ----------------
  const LEG = 74, TOP = 102, HX = 32, HD = 26;      // head spans x -32..32, y 74..102
  kit.plane(scene, [3000, 3000], 0xcdd3c0, [0, -0.02, 0]);
  kit.plane(scene, [3000, 22], 0x3b4046, [0, 0.0, 46]);
  for (let x = -1500; x < 1500; x += 10) kit.box(scene, [4.5, 0.02, 0.35], 0xffffff, [x, 0.01, 46]);
  kit.plane(scene, [90, 34], 0xbfb8aa, [0, 0.01, 2]);
  kit.city(scene, [-320, -320, 320, -40], { seed: 51, minH: 18, maxH: 90, cell: 30, fill: 0.8 });
  kit.city(scene, [-320, -40, -70, 30], { seed: 52, minH: 14, maxH: 70, cell: 30, fill: 0.8 });
  kit.city(scene, [70, -40, 320, 30], { seed: 53, minH: 14, maxH: 70, cell: 30, fill: 0.8 });
  kit.city(scene, [-320, 175, 320, 340], { seed: 54, minH: 14, maxH: 70, cell: 30, fill: 0.8 });
  for (let n = 0; n < 60; n++) { const x = -200 + ((n * 97) % 400), z = 64 + ((n * 53) % 100); if (Math.abs(x) < 30 && z < 160) continue; kit.tree(scene, [x, 0, z], 2.4); }
  const cars = []; for (let n = 0; n < 14; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData.n = n; cars.push(c); }
  on(t => cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1; c.position.set(d * (-160 + ((n * 23 + t * 14) % 320)), 0, 46 + (d > 0 ? 5 : -5)); }));

  // plot outline + Gus with a ruler (S0)
  const plotLines = []; for (const [w, d, x, z] of [[80, 0.6, 0, 13], [80, 0.6, 0, -13], [0.6, 26, 40, 0], [0.6, 26, -40, 0]]) plotLines.push(kit.box(scene, [w, 0.15, d], 0xe8402f, [x, 0.02, z]));
  const ruler = new THREE.Group(); scene.add(ruler);
  kit.box(ruler, [16, 0.25, 1.4], 0xf2c230, [0, 0, 0]); for (let k = -7; k <= 7; k++) kit.box(ruler, [0.15, 0.27, k % 2 ? 0.5 : 0.9], 0x3a2a10, [k, 0.02, -0.2]);
  const tagsS0 = ['OFFICES', 'FLATS', 'SHOPS'].map((s, n) => L(s, [-26 + n * 26, 12, 8], 5));

  // ---------------- facade texture ----------------
  const fC = document.createElement('canvas'); fC.width = 256; fC.height = 256; const fg = fC.getContext('2d');
  fg.fillStyle = '#e4dccb'; fg.fillRect(0, 0, 256, 256); fg.fillStyle = '#6f8fa8';
  for (let y = 10; y < 256; y += 32) for (let x = 10; x < 256; x += 32) fg.fillRect(x, y, 22, 16);
  const facade = (rx, ry) => { const t = new THREE.CanvasTexture(fC); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); };
  const blockM = facade(4.5, 4.5);
  const block = kit.box(scene, [72, LEG, 26], 0, [0, 0, 0], { material: blockM }); block.visible = false;

  // ---------------- the three towers ----------------
  const legM = facade(1, 4.5), trunkM = facade(0.7, 4.5);
  const legL = kit.box(scene, [16, LEG, 22], 0, [0, 0, 0], { material: legM });
  const legR = kit.box(scene, [16, LEG, 22], 0, [0, 0, 0], { material: legM });
  const trunk = kit.box(scene, [10, LEG, 14], 0, [0, 0, 4], { material: trunkM });
  const towers = [legL, trunk, legR];
  const rays = [-11, 11].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(3, 90, 26), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.0, depthWrite: false })); m.position.set(x, 40, 0); m.rotation.z = -0.25; scene.add(m); return m; });
  const tagsS5 = [['OFFICE', -24], ['HOMES', 0], ['OFFICE', 24]].map(([s, x]) => L(s, [x, LEG + 9, 12], 7, { color: s === 'HOMES' ? '#ffd23a' : '#ffffff' }));
  const qLbl = L('?', [0, 40, 16], 14, { color: '#ffd23a' });
  const runners = []; for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0], 1.4); p.visible = false; runners.push(p); }
  const darkLbl = L('DARK & STUFFY', [0, LEG + 10, 14], 6, { color: '#ffb3a6' });

  // ---------------- head (3 segments so it can sag) ----------------
  const headM = facade(1.4, 1.7);
  const head = new THREE.Group(); scene.add(head);
  const segL = new THREE.Group(), segM = new THREE.Group(), segR = new THREE.Group(); head.add(segL, segM, segR);
  segL.position.set(-HX, 0, 0); kit.box(segL, [22, 28, HD], 0, [11, 0, 0], { material: headM }); kit.box(segL, [22.5, 1.5, HD + 1], 0xb9ae98, [11, 28, 0]);
  segR.position.set(HX, 0, 0); kit.box(segR, [22, 28, HD], 0, [-11, 0, 0], { material: headM }); kit.box(segR, [22.5, 1.5, HD + 1], 0xb9ae98, [-11, 28, 0]);
  kit.box(segM, [20.2, 28, HD - 0.4], 0, [0, 0, 0], { material: headM }); kit.box(segM, [20.4, 1.5, HD + 0.6], 0xb9ae98, [0, 28, 0]);
  head.position.y = LEG;
  const braces = new THREE.Group(); head.add(braces); braces.visible = false;
  for (let k = 0; k < 4; k++) { const x0 = -HX + k * 16; kit.rod(braces, [x0, 1, HD / 2 + 0.6], [x0 + 16, 27, HD / 2 + 0.6], 0.7, 0xff7a2e); kit.rod(braces, [x0 + 16, 1, HD / 2 + 0.6], [x0, 27, HD / 2 + 0.6], 0.7, 0xff7a2e); }
  const lbl32 = L('32 FLOORS', [HX + 18, TOP + 4, 10], 6);
  const sagLbl = L('SAG!', [0, LEG - 10, 16], 8, { color: '#ff6a4a' });
  const stiffLbl = L('ONE STIFF BOX', [0, TOP + 9, 10], 6);

  // ---------------- elephant features ----------------
  const eyes = [-14, 14].map(x => { const g = new THREE.Group(); g.position.set(x, LEG + 16, HD / 2 + 0.3); scene.add(g);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.7, 10, 28), kit.mat(0xf4f1ea)));
    g.add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), kit.mat(0x22384e, { roughness: 0.2 })));
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(1.0, 1.0, 0.05); g.add(hl); return g; });
  const earM = new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.8, side: THREE.DoubleSide });
  const ears = [-1, 1].map(sx => { const g = new THREE.Group(); g.position.set(sx * HX, LEG + 14, HD / 2 - 1); scene.add(g);
    const shape = new THREE.Shape(); shape.moveTo(0, -12); shape.quadraticCurveTo(-16, -14, -18, 0); shape.quadraticCurveTo(-16, 14, 0, 12); shape.lineTo(0, -12);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false }), earM); m.rotation.y = Math.PI / 2; m.castShadow = true;
    const holder = new THREE.Group(); holder.add(m); holder.scale.x = sx; g.add(holder);
    for (let k = -2; k <= 2; k++) kit.box(holder, [0.4, 1.2, 10], 0x6f8fa8, [0.6, k * 4 - 0.6, -9]);
    g.userData.sx = sx; return g; });
  const tuskM = kit.mat(0xfbf8ef, { unique: true });
  const tusks = [-1, 1].map(sx => { const c = new THREE.CatmullRomCurve3([V3(sx * 6.5, LEG + 1, 10), V3(sx * 7.5, LEG - 9, 18), V3(sx * 8, LEG - 6, 27), V3(sx * 7.5, LEG + 1, 31)]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 30, 1.1, 10), tuskM); m.castShadow = true; scene.add(m); m.userData.base = V3(sx * 6.5, LEG + 1, 10); return m; });
  const tail = new THREE.Group(); tail.position.set(20, LEG + 18, -HD / 2); scene.add(tail);
  kit.rod(tail, [0, 0, 0], [3, -18, -5], 0.6, 0xbfb6a2); const tuft = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), kit.mat(0x6b5a45)); tuft.position.set(3, -19, -5.2); tail.add(tuft);
  const trunkGlowM = trunkM; const trunkLbl = L('TRUNK', [0, 26, 16], 5, { color: '#ffd23a' });
  const earLbl = L('EARS', [-HX - 22, LEG + 30, 10], 5), eyeLbl = L('EYES', [0, TOP + 8, 14], 5);
  const tuskLbl = L('TUSKS', [16, LEG - 18, 30], 5), tailLbl = L('TAIL', [24, LEG + 26, -HD / 2 - 6], 5);

  // elephant outline (S10)
  const outlinePts = [[-HX - 16, LEG + 2], [-HX - 1, LEG], [-HX + 1, 0], [-16.5, 0], [-16.5, LEG - 4], [-5.5, LEG - 4], [-5.5, 0], [5.5, 0], [5.5, LEG - 4], [16.5, LEG - 4], [16.5, 0], [HX - 1, 0], [HX + 1, LEG], [HX + 16, LEG + 2], [HX + 18, LEG + 16], [HX + 16, LEG + 28], [HX, TOP + 1], [-HX, TOP + 1], [-HX - 16, LEG + 28], [-HX - 18, LEG + 16], [-HX - 16, LEG + 2]];
  const outline = []; let cum = 0;
  const geoU = new THREE.CylinderGeometry(0.6, 0.6, 1, 6); geoU.translate(0, 0.5, 0);
  const outM = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  for (let k = 0; k < outlinePts.length - 1; k++) { const a = V3(outlinePts[k][0], outlinePts[k][1], 16), b = V3(outlinePts[k + 1][0], outlinePts[k + 1][1], 16), len = a.distanceTo(b);
    const m = new THREE.Mesh(geoU, outM); m.position.copy(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); m.userData = { len, c0: cum }; cum += len; m.visible = false; scene.add(m); outline.push(m); }
  const outLen = cum;

  // Thai flag (S11)
  const flagG = new THREE.Group(); flagG.position.set(46, 0, 30); scene.add(flagG); flagG.visible = false;
  kit.rod(flagG, [0, 0, 0], [0, 40, 0], 0.35, 0xdcdcdc, { shadow: true });
  const flC = document.createElement('canvas'); flC.width = 120; flC.height = 80; const flg = flC.getContext('2d');
  [['#a51931', 0], ['#f4f5f8', 1], ['#2d2a4a', 2], ['#2d2a4a', 3], ['#f4f5f8', 4], ['#a51931', 5]].forEach(([c, r]) => { flg.fillStyle = c; flg.fillRect(0, r * 80 / 6, 120, 80 / 6 + 1); });
  const flT = new THREE.CanvasTexture(flC); flT.colorSpace = THREE.SRGBColorSpace;
  const flagGeo = new THREE.PlaneGeometry(12, 8, 12, 1); const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flT, side: THREE.DoubleSide, roughness: 0.8 })); flag.position.set(6.2, 35, 0); flagG.add(flag);
  const flagBase = flagGeo.attributes.position.array.slice();
  const symLbl = L('NATIONAL SYMBOL', [46, 48, 30], 4.4, { color: '#ffd23a' });

  // Gus, peanut, bubbles, finale
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const peanut = new THREE.Group(); scene.add(peanut); peanut.visible = false;
  for (const dx of [-0.45, 0.45]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), kit.mat(0xd2a668)); s.position.x = dx; s.castShadow = true; peanut.add(s); }
  const nodB = B('Yes!', [0, 0, 0], 3.0), sadB = B('…rude.', [0, 0, 0], 3.0), nextB = B('Next?', [0, 0, 0], 3.0);
  const bar = kit.box(scene, [1.6, 1, 1.6], 0xffd23a, [-HX - 26, 0, 10], { unique: true }); bar.visible = false;
  const lbl102 = L('102 M', [-HX - 26, TOP + 9, 10], 10), lbl1997 = L('1997', [HX + 28, 70, 10], 10);
  const fw = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 5), new THREE.MeshBasicMaterial({ color: [0xff5a3c, 0xffd23a, 0x6fd3ff, 0xb6ff7a][n % 4] })); m.visible = false; m.userData.d = V3(Math.cos(n * 2.4) * Math.sin(n * 0.77 + 0.4), Math.cos(n * 0.77 + 0.4), Math.sin(n * 2.4) * Math.sin(n * 0.77 + 0.4)); scene.add(m); fw.push(m); }
  const title = L('ELEPHANT BUILDING', [0, 0, 0], 3.4), sub = L('Bangkok · 1997', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const gusHead = V3(6, TOP + 1.6, 6);
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(-120, 220, 170);
    setGolden(prog(t, T0(18) - 0.2, 1.6));
    // S0 plot + Gus
    plotLines.forEach(m => m.visible = t < T0(4));
    const gx = lerp(-38, -6, prog(t, 0.2, D(0) - 0.4, ease.inOut));
    ruler.visible = t < T0(1) + 0.5; ruler.position.set(gx + 4, 0.15, 15);
    tagsS0.forEach((l, n) => show(l, t, 1.0 + n * 0.9, T0(1)));
    // S1-S3 the fat block
    block.visible = t >= T0(1) && t < T0(4) + 0.15;
    if (block.visible) { block.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.1, 1.4, ease.out)), 1); block.position.y = 0; const d = prog(t, T0(3) + 0.6, 1.4); blockM.color.setRGB(1 - d * 0.55, 1 - d * 0.55, 1 - d * 0.5); }
    show(darkLbl, t, T0(3) + 1.6, T0(4));
    // S4+ towers
    const tw = t >= T0(4);
    const split = prog(t, T0(4) + 0.1, 1.3, ease.inOut);
    towers.forEach(m => m.visible = tw);
    legL.position.x = lerp(-10, -24, split); legR.position.x = lerp(10, 24, split);
    rays.forEach(r => { r.material.opacity = t >= T0(4) && t < T0(6) ? 0.45 * prog(t, T0(4) + 1.2, 0.8) : 0; r.visible = r.material.opacity > 0.01; });
    tagsS5.forEach((l, n) => show(l, t, T0(5) + 0.2 + n * 0.5, T0(6) + 0.5));
    show(qLbl, t, T0(6) + 1.4, T0(7));
    runners.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(7); if (!p.visible) return; const u = ((t - T0(6)) * 0.45 + n * 0.17) % 1, dir = n % 2 ? 1 : -1, x = dir * lerp(-24, 24, Math.abs(u * 2 - 1));
      p.position.set(x, Math.abs(Math.sin(t * 12 + n)) * 0.3, 16 + (n % 3) * 2.2); p.rotation.y = (u < 0.5 ? 1 : -1) * dir * Math.PI / 2; });
    // S7 head slides on; S8 sag; S9 stiff
    head.visible = t >= T0(7);
    head.position.x = lerp(180, 0, prog(t, T0(7) + 0.2, 1.8, ease.out));
    const sagK = t < T0(8) ? 0 : t < T0(9) ? prog(t, T0(8) + 0.4, 1.2, ease.inOut) * (1 + 0.18 * Math.sin((t - T0(8)) * 9)) : (1 - prog(t, T0(9) + 0.2, 0.7, ease.back));
    segL.rotation.z = -0.22 * sagK; segR.rotation.z = 0.22 * sagK; segM.position.y = -22 * Math.sin(0.22 * sagK);
    show(lbl32, t, T0(7) + 2.2, T0(8)); show(sagLbl, t, T0(8) + 1.4, T0(9));
    braces.visible = t >= T0(9) + 0.2 && t < T0(10) - 0.2; show(stiffLbl, t, T0(9) + 1.2, T0(10));
    // S10 outline
    const oK = prog(t, T0(10) + 0.6, 2.0, ease.inOut);
    outline.forEach(m => { const vis = t >= T0(10) && t < T0(11) + 0.4; const l = clamp(oK * outLen - m.userData.c0, 0, m.userData.len); m.visible = vis && l > 0.01; m.scale.set(1, Math.max(0.01, l), 1); });
    // S11 flag
    flagG.visible = t >= T0(11) && t < T0(13);
    if (flagG.visible) { flagG.scale.setScalar(Math.max(0.01, prog(t, T0(11), 0.6, ease.back))); const a = flagGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = flagBase[i * 3]; a.array[i * 3 + 2] = Math.sin(x * 0.6 - t * 6) * (x + 6) * 0.06; } a.needsUpdate = true; }
    show(symLbl, t, T0(11) + 1.6, T0(12));
    // S13 features
    const feat = t >= T0(13);
    eyes.forEach((g, n) => { const k = feat ? prog(t, T0(13) + 0.3 + n * 0.2, 0.5, ease.back) : 0; g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
    ears.forEach(g => { const k = feat ? prog(t, T0(13) + 1.4, 0.7, ease.back) : 0; g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); g.rotation.y = g.userData.sx * (-0.35 + 0.18 * Math.sin(t * 3)); });
    const glow = t >= T0(13) + 2.8 && t < T0(14) ? 0.5 + 0.5 * Math.sin((t - T0(13)) * 8) : 0; trunkGlowM.emissive.setRGB(glow * 0.5, glow * 0.4, 0);
    show(eyeLbl, t, T0(13) + 0.5, T0(14)); show(earLbl, t, T0(13) + 1.6, T0(14)); show(trunkLbl, t, T0(13) + 2.8, T0(14));
    tusks.forEach(m => { const k = t >= T0(14) ? prog(t, T0(14) + 0.6, 0.8, ease.back) : 0; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); m.position.copy(m.userData.base).multiplyScalar(1 - Math.max(0.01, k)); });
    tail.visible = t >= T0(14) + 2.0; tail.scale.setScalar(Math.max(0.01, prog(t, T0(14) + 2.0, 0.5, ease.back))); tail.rotation.z = Math.sin(t * 7) * 0.35;
    show(tuskLbl, t, T0(14) + 1.0, T0(14) + 2.4); show(tailLbl, t, T0(14) + 2.4, T0(15));
    // Gus
    gus.visible = false; peanut.visible = false;
    if (t < T0(1) + 0.3) { gus.visible = true; gus.position.set(gx, 0, 17.4); gus.rotation.set(0, 0, 0); gus.userData.flap(t, false); gus.position.y = Math.abs(Math.sin(t * 9)) * 0.25; }
    else if (t >= T0(12) && t < T0(13)) { gus.visible = true; gus.position.set(46, 40.4, 30); gus.rotation.set(Math.sin((t - T0(12)) * 14) * 0.25, Math.PI / 2 - 0.3, 0); gus.userData.flap(t, false); }
    else if (t >= T0(15) && t < T0(17)) { gus.visible = true; peanut.visible = true;
      const k = prog(t, T0(15), 1.8, ease.out), A = V3(40, 46, 46), Bp = V3(5, 60, 16);
      gus.position.copy(A).lerp(Bp, k); gus.rotation.set(0, Math.PI + 0.5, 0); gus.userData.flap(t, t < T0(16) + 0.8);
      const hold = V3(-1.6, 1.0, 0).applyAxisAngle(V3(0, 1, 0), gus.rotation.y).add(gus.position);
      if (t < T0(16)) peanut.position.copy(hold);
      else { const u = t - T0(16); peanut.position.set(hold.x - u * 3, Math.max(0.6, hold.y + 4 * u - 16 * u * u), hold.z + u * 4 + Math.min(u, 0.3) * 6); peanut.rotation.z = u * 9; }
      if (t > T0(16) + 0.6) { gus.rotation.z = Math.sin((t - T0(16)) * 5) * 0.2; } }
    else if (t >= T0(19) - 0.3) { gus.visible = true; const k = prog(t, T0(19) - 0.3, 1.0, ease.out); gus.position.copy(gusHead).add(V3(lerp(-14, 0, k), lerp(8, 0, k), lerp(10, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    nodB.position.copy(gus.position).add(V3(0.5, 4.2, 0.6)); show(nodB, t, T0(12) + 0.3, T0(13));
    sadB.position.copy(gus.position).add(V3(0.5, 4.2, 0.6)); show(sadB, t, T0(16) + 0.7, T0(17));
    nextB.position.copy(gus.position).add(V3(0.6, 4.4, 0.6)); show(nextB, t, T0(19) + 0.6, 1e9);
    // S17 finale
    const bk = prog(t, T0(17) + 0.3, 2.0, ease.inOut); bar.visible = t >= T0(17) && t < T0(18); bar.scale.set(1, Math.max(0.01, bk * TOP), 1);
    show(lbl102, t, T0(17) + 2.3, T0(18)); show(lbl1997, t, T0(17) + 0.6, T0(18));
    fw.forEach((m, n) => { const burst = Math.floor(n / 20), t0 = T0(17) + 1.2 + burst * 1.6, u = t - t0; m.visible = u > 0 && u < 1.6 && t < T0(18); if (!m.visible) return;
      const c = V3(burst ? 30 : -30, TOP + 30, 0); m.position.copy(c).addScaledVector(m.userData.d, 22 * (1 - Math.exp(-u * 3))); m.position.y -= u * u * 3; m.scale.setScalar(1 - u / 1.6); });
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [-44, 2.2, 24], look: [-36, 1.5, 16] }, to: { pos: [14, 36, 86], look: [0, 2, 0] }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 120, radius2: 90, height: 20, height2: 50, a0: 0.9, a1: 0.0, lookY: 30 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [50, 12, 100], look: [0, 34, 0] }, to: { pos: [22, 20, 60], look: [0, 40, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 95, radius2: 62, height: 8, height2: 26, a0: -0.8, a1: 0.4, lookY: 36 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 125, radius2: 92, height: 50, height2: 40, a0: 0.7, a1: -0.5, lookY: 32 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [70, 40, 120], look: [0, 60, 0] }, to: { pos: [26, 78, 78], look: [0, 72, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(6), from: { pos: [-40, 3, 56], look: [0, 5, 14] }, to: { pos: [14, 9, 38], look: [0, 6, 10] }, push: 0, drift: 0.3 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 160, radius2: 118, height: 50, height2: 80, a0: 0.5, a1: -0.5, lookY: 74 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [86, 74, 104], look: [0, 84, 0] }, to: { pos: [34, 80, 70], look: [0, 80, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 110, radius2: 78, height: 64, height2: 96, a0: -0.7, a1: 0.5, lookY: 86 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [8, 4, 58], look: [0, 50, 0] }, to: { pos: [0, 24, 165], look: [0, 54, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(11), from: { pos: [92, 14, 96], look: [44, 26, 30] }, to: { pos: [62, 32, 62], look: [40, 36, 26] }, push: 0, drift: 0.3 })
    .add({ t0: T0(12), from: { pos: [58, 44, 46], look: [46, 41, 30] }, to: { pos: [52, 43, 40], look: [46, 41.5, 30] }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 100, radius2: 66, height: 70, height2: 86, a0: -0.9, a1: 0.5, lookY: 70 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 85, radius2: 70, height: 58, height2: 80, a0: 0.4, a1: 2.7, lookY: 74 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [56, 52, 74], look: [20, 56, 30] }, to: { pos: [20, 62, 40], look: [3, 60, 16] }, push: 0 })
    .add({ t0: T0(16), from: { pos: [24, 62, 46], look: [3, 58, 16] }, to: { pos: [26, 44, 56], look: [2, 34, 22] }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 140, radius2: 108, height: 30, height2: 60, a0: -0.6, a1: 0.3, lookY: 56 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 40, height2: 60, a0: 0.6, a1: -0.4, lookY: 60 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [6, TOP + 2.6, 6], radius: 13, radius2: 9, height: 3, height2: 2, a0: 0.2, a1: 1.8, lookY: 0.8 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(18) && t < T0(19)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 0.4, T0(7) + 1.9, T0(8) + 1.4, T0(9) + 0.4, T0(10) + 2.6, T0(13) + 0.3, T0(14) + 0.6, T0(16) + 0.1, at(/^1997/), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, 1.9, 2.8, T0(3) + 1.6, T0(5) + 0.2, T0(5) + 0.7, T0(5) + 1.2, T0(6) + 1.4, T0(7) + 2.2, T0(8) + 1.4, T0(9) + 1.2, T0(11) + 1.6, T0(12) + 0.3, T0(13) + 0.3, T0(13) + 0.5, T0(13) + 1.4, T0(13) + 2.8, T0(14) + 0.6, T0(14) + 2.0, T0(16) + 0.7, T0(17) + 0.6, T0(17) + 2.3, T0(18) + 0.6, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.3, type: 'thud' }, { t: T0(7) + 2.0, type: 'thud' }, { t: T0(16) + 0.1, type: 'thud' }, { t: T0(17) + 1.2, type: 'ding' }, { t: T0(17) + 2.8, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

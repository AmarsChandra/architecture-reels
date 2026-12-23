// Krzywy Domek (Crooked House), Sopot — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  scene.fog.near = 120; scene.fog.far = 520;

  // ---------------- world: Monte Cassino street ----------------
  const SAND = 0xd9c49a;
  kit.plane(scene, [3000, 3000], 0xcfc6b4, [0, -0.05, 0]);
  const cob = document.createElement('canvas'); cob.width = cob.height = 128; const cg = cob.getContext('2d');
  cg.fillStyle = '#c9b9a0'; cg.fillRect(0, 0, 128, 128); cg.strokeStyle = '#a99880'; cg.lineWidth = 3;
  for (let y = 0; y < 128; y += 16) for (let x = (y / 16) % 2 * 8; x < 128; x += 16) cg.strokeRect(x, y, 16, 16);
  const cobT = new THREE.CanvasTexture(cob); cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(60, 7); cobT.colorSpace = THREE.SRGBColorSpace;
  const street = new THREE.Mesh(new THREE.PlaneGeometry(400, 46), new THREE.MeshStandardMaterial({ map: cobT, roughness: 0.95 }));
  street.rotation.x = -Math.PI / 2; street.position.set(0, 0.02, 22); street.receiveShadow = true; scene.add(street);
  const pastel = [0xf2d6c4, 0xcfe0d2, 0xf4e8c1, 0xd6dbe8, 0xf0c9c9, 0xe8e1d0, 0xc9dbe6, 0xf5dcb0];
  const nbFrames = [];
  function townhouse(x, z, w, h, color, face, sandstone) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; scene.add(g);
    kit.box(g, [w, h, 12], color, [0, 0, -6]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.2, w + 0.6, 3, 1), kit.mat(0x9c5a43));
    roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI; roof.scale.set(1, 1, 0.55); roof.position.set(0, h + 2.4, -6); roof.castShadow = true; g.add(roof);
    for (let r = 0; r < Math.floor((h - 2) / 4); r++) for (let c = 0; c < Math.floor(w / 3.6); c++) {
      const wx = -w / 2 + 1.8 + c * (w - 3.6) / Math.max(1, Math.floor(w / 3.6) - 1), wy = 4 + r * 4;
      if (sandstone) { const f = kit.box(g, [2.1, 2.9, 0.3], SAND, [wx, wy - 0.35, 0.05], { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 }); nbFrames.push(f); }
      kit.box(g, [1.6, 2.2, 0.3], 0x55708a, [wx, wy, 0.15], { roughness: 0.3 });
    }
    kit.box(g, [2.2, 3.2, 0.3], 0x6b4a35, [0, 0, 0.12]);
    return g;
  }
  const rH = rng(12);
  let x = -20;
  for (let n = 0; n < 9; n++) { const w = 9 + rH() * 5; townhouse(x - w / 2, 0, w, 11 + rH() * 5, pastel[n % 8], 0, n < 2); x -= w + 0.4; }
  x = 20;
  for (let n = 0; n < 9; n++) { const w = 9 + rH() * 5; townhouse(x + w / 2, 0, w, 11 + rH() * 5, pastel[(n + 3) % 8], 0, n < 2); x += w + 0.4; }
  x = -150;
  for (let n = 0; n < 26; n++) { const w = 9 + rH() * 4; townhouse(x + w / 2, 44, w, 11 + rH() * 5, pastel[(n + 5) % 8], Math.PI, false); x += w + 0.4; }
  // lamp posts + trees
  for (let lx = -110; lx <= 110; lx += 22) { kit.rod(scene, [lx, 0, 3], [lx, 5, 3], 0.1, 0x2d3238); kit.box(scene, [0.6, 0.6, 0.6], 0xfff2c8, [lx, 5, 3], { center: true }); }
  // crowd
  const rC = rng(4), crowd = [];
  for (let n = 0; n < 90; n++) { const p = kit.person(scene, [0, 0, 0], 1); crowd.push({ p, x0: rC() * 260, z: 4 + rC() * 16, v: (rC() < 0.5 ? -1 : 1) * (1.1 + rC() * 0.6), ph: rC() * 6 }); }
  const phones = crowd.map(c => { const m = kit.box(c.p, [0.18, 0.3, 0.05], 0x222222, [0, 1.65, 0.32], { center: true }); m.visible = false; return m; });
  const flashes = crowd.map(c => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(0, 1.7, 0.4); c.p.add(m); m.visible = false; return m; });

  // ---------------- the Crooked House facade (warpable) ----------------
  const W2 = 15, H = 14;
  const warpD = (x, y, k) => {
    const yy = y / H;
    return [k * (1.5 * Math.sin(y * 0.33 + x * 0.12) * (0.3 + yy) + 0.8 * Math.sin(x * 0.21 + 1)),
            k * (1.5 * Math.sin(x * 0.26 + 0.4) * yy + 0.6 * Math.sin(x * 0.55 + y * 0.3) * yy),
            k * (1.0 * Math.sin(x * 0.2 + 0.5) * Math.sin(y * 0.24) + 0.5 * yy)];
  };
  const warpables = [];
  function warpMesh(geo, mat, center, mode) {
    const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; scene.add(m);
    const base = Float32Array.from(geo.attributes.position.array);
    warpables.push({ m, base, center, mode }); return m;
  }
  function applyWarp(kW, kWin, kR) {
    for (const w of warpables) {
      const a = w.m.geometry.attributes.position.array, b = w.base;
      const dc = w.center ? warpD(w.center.x, w.center.y, kW) : null, dc2 = w.center ? warpD(w.center.x, w.center.y, kWin) : null;
      for (let i = 0; i < a.length; i += 3) {
        const x = b[i], y = b[i + 1], z = b[i + 2];
        let d;
        if (w.mode === 'win') { const dv = warpD(x, y, kWin); d = [dc[0] + dv[0] - dc2[0], dc[1] + dv[1] - dc2[1], dc[2] + dv[2] - dc2[2]]; }
        else d = warpD(x, Math.min(y, H), kW);
        let ry = 0;
        if (w.mode === 'roof') { const u = clamp((y - H) / 3); ry = kR * u * (2.2 * Math.sin(x * 0.42 + 0.3) + 0.9 * Math.sin(x * 0.9)); }
        a[i] = x + d[0]; a[i + 1] = y + d[1] + ry; a[i + 2] = z + d[2];
      }
      w.m.geometry.attributes.position.needsUpdate = true; w.m.geometry.computeVertexNormals();
    }
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.9 });
  const wallGeo = new THREE.BoxGeometry(W2 * 2, H, 1.6, 48, 24, 1); wallGeo.translate(0, H / 2, -0.8);
  const wall = warpMesh(wallGeo, wallMat, null, 'wall');
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.6 });
  const roofGeo = new THREE.BoxGeometry(W2 * 2 + 1, 3, 7, 48, 4, 4); roofGeo.translate(0, H + 1.5, -3.2);
  const roof = warpMesh(roofGeo, roofMat, null, 'roof');
  const roofTeal = new THREE.Color(0x3f8f8a), roofGrey = new THREE.Color(0xa7adb3);
  // windows + sandstone frames
  const winMat = new THREE.MeshStandardMaterial({ color: 0x3f5f7a, roughness: 0.25 });
  const frameMat = new THREE.MeshStandardMaterial({ color: SAND, roughness: 0.8, transparent: true, opacity: 0 });
  const wins = [], frames = [];
  for (const wy of [3.4, 7.4, 11.2]) for (let c = 0; c < 6; c++) {
    const wx = -12.5 + c * 5;
    if (wy < 4 && Math.abs(wx) < 3) continue;
    const ctr = V3(wx, wy, 0);
    const g1 = new THREE.BoxGeometry(2.4, 2.8, 0.5, 6, 6, 1); g1.translate(wx, wy, 0.1); wins.push(warpMesh(g1, winMat, ctr, 'win'));
    const g2 = new THREE.BoxGeometry(3.2, 3.6, 0.3, 6, 6, 1); g2.translate(wx, wy, 0.05); frames.push(warpMesh(g2, frameMat, ctr, 'win'));
  }
  // stained-glass doorway
  const sg = document.createElement('canvas'); sg.width = 128; sg.height = 192; const sgc = sg.getContext('2d');
  const cols = ['#e8402f', '#f2b632', '#4f8fd6', '#6cc3a0', '#9b7fd1', '#ff8a5c'], rS = rng(8);
  for (let yy = 0; yy < 192; yy += 24) for (let xx = 0; xx < 128; xx += 24) { sgc.fillStyle = cols[Math.floor(rS() * 6)]; sgc.fillRect(xx, yy, 24, 24); }
  sgc.strokeStyle = '#222'; sgc.lineWidth = 4; for (let yy = 0; yy <= 192; yy += 24) { sgc.beginPath(); sgc.moveTo(0, yy); sgc.lineTo(128, yy); sgc.stroke(); } for (let xx = 0; xx <= 128; xx += 24) { sgc.beginPath(); sgc.moveTo(xx, 0); sgc.lineTo(xx, 192); sgc.stroke(); }
  const sgT = new THREE.CanvasTexture(sg); sgT.colorSpace = THREE.SRGBColorSpace;
  const doorMat = new THREE.MeshStandardMaterial({ map: sgT, emissive: 0xffffff, emissiveMap: sgT, emissiveIntensity: 0 });
  const doorGeo = new THREE.BoxGeometry(4.4, 5.2, 0.4, 6, 6, 1); doorGeo.translate(0, 2.6, 0.1);
  const door = warpMesh(doorGeo, doorMat, V3(0, 2.6, 0), 'win');
  const plainDoor = kit.box(scene, [4.4, 5.2, 0.45], 0x6b4a35, [0, 0, 0.1]);
  // the normal shopping centre behind
  const back = new THREE.Group(); scene.add(back);
  kit.box(back, [36, 13, 40], 0xd4d6d8, [0, 0, -24]);
  for (let r = 0; r < 3; r++) kit.box(back, [36.1, 1.4, 40.1], 0x7d93a6, [0, 2.5 + r * 4, -24], { roughness: 0.3 });
  kit.rod(back, [10, 13, -30], [10, 26, -30], 0.25, 0xd0d4d8, { shadow: true });
  const mastTip = kit.box(back, [0.7, 0.7, 0.7], 0xe8402f, [10, 26, -30], { center: true, unique: true, emissive: 0xe8402f, emissiveIntensity: 1 });
  const waves = [0, 1, 2].map(n => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.5 + n * 1.3, 0.12, 6, 24), new THREE.MeshBasicMaterial({ color: 0xe8402f, transparent: true })); m.position.set(10, 26, -30); scene.add(m); return m; });
  const shopIcons = ['CAFES', 'SHOPS', 'RADIO'].map((e, n) => L(e, [-19, 3.5 + n * 4.2, -24], 2.6));

  // ---------------- beat props ----------------
  const boxFront = new THREE.Group(); scene.add(boxFront);                 // S1 sensible shop front
  kit.box(boxFront, [W2 * 2, H + 1, 1.8], 0xe6e2da, [0, 0, -0.9]);
  for (const wy of [3, 7, 11]) for (let c = 0; c < 6; c++) kit.box(boxFront, [2.6, 2.6, 0.3], 0x55708a, [-12.5 + c * 5, wy - 1.3, 0.05], { roughness: 0.3 });
  const zzz = B('Zzz…', [-6, 5.5, 8], 2.2);
  // storybook
  const book = new THREE.Group(); book.position.set(0, 7, 14); scene.add(book); book.visible = false;
  const pageC = document.createElement('canvas'); pageC.width = 256; pageC.height = 320; const pc = pageC.getContext('2d');
  pc.fillStyle = '#fbf6ea'; pc.fillRect(0, 0, 256, 320); pc.strokeStyle = '#3a2d22'; pc.lineWidth = 6; pc.lineJoin = 'round';
  pc.beginPath(); pc.moveTo(40, 290); pc.bezierCurveTo(30, 200, 70, 150, 50, 110); pc.bezierCurveTo(90, 60, 150, 90, 200, 60); pc.bezierCurveTo(230, 140, 190, 200, 220, 290); pc.closePath(); pc.stroke();
  for (const [wx, wy] of [[80, 160], [150, 140], [90, 230], [165, 215]]) { pc.beginPath(); pc.ellipse(wx, wy, 18, 24, 0.3, 0, 7); pc.stroke(); }
  const pageT = new THREE.CanvasTexture(pageC); pageT.colorSpace = THREE.SRGBColorSpace;
  const coverM = kit.mat(0x8c3b2e), pageM = new THREE.MeshStandardMaterial({ map: pageT, side: THREE.DoubleSide });
  const halves = [-1, 1].map(s => { const piv = new THREE.Group(); book.add(piv);
    const cover = kit.box(piv, [5.2, 6.6, 0.25], 0, [s * 2.6, -3.3, -0.2], { material: coverM });
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.4), s > 0 ? pageM : kit.mat(0xfbf6ea)); pg.position.set(s * 2.6, 0, 0.0); piv.add(pg);
    return { piv, s }; });
  const sketch = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.4), new THREE.MeshBasicMaterial({ map: pageT, transparent: true, side: THREE.DoubleSide })); scene.add(sketch); sketch.visible = false;
  const xMark = L('✕', [7.5, 9, 2], 5, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl4000 = L('≈ 4,000 M²', [-12, 19.5, -24], 4.5);
  const lbl2001 = L('2001', [0, 23, 3], 6), lbl2004 = L('2004', [0, 23, 3], 6);
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  for (let sx = -W2; sx <= W2; sx += 5) kit.rod(scaff, [sx, 0, 2.5], [sx, H + 2, 2.5], 0.12, 0xb7bcc2);
  for (let sy = 2; sy <= H + 2; sy += 4) { kit.rod(scaff, [-W2, sy, 2.5], [W2, sy, 2.5], 0.12, 0xb7bcc2); kit.box(scaff, [W2 * 2, 0.15, 1.6], 0xb0875a, [0, sy, 3.2]); }
  const ribbon = kit.box(scene, [10, 0.5, 0.15], 0xe8402f, [0, 1.6, 4.5]); ribbon.visible = false;
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const flatB = B('Flat?', [0, 0, 0], 1.8), crookB = B('Am I crooked?!', [0, 0, 0], 1.7);
  const title = L('KRZYWY DOMEK', [0, H + 10, 2], 4.6);
  const sub = L('Sopot · 2004', [0, H + 6.4, 2], 2.4);
  const nextB = B('Next?', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // roof peak (for Gus) at x = gx
  const roofTopAt = (gx, kW, kR) => { const d = warpD(gx, H, kW); return V3(gx + d[0], H + 3 + d[1] + kR * (2.2 * Math.sin(gx * 0.42 + 0.3) + 0.9 * Math.sin(gx * 0.9)), -3.2 + d[2]); };
  const GX = 3.4;   // crest of the roof wave

  // ---------------- timeline ----------------
  let lastK = '';
  on(t => {
    sun.target.position.set(0, 0, 0);
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    const stop = prog(t, T0(16) + 0.2, 0.8);
    crowd.forEach((c, n) => {
      const xx = -130 + (((c.x0 + c.v * Math.min(t, T0(16) + 0.4)) % 260) + 260) % 260;
      c.p.position.set(xx, Math.abs(Math.sin(t * 8 + c.ph)) * 0.1 * (1 - stop), c.z);
      c.p.rotation.y = lerp(c.v > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, stop);
      phones[n].visible = flashes[n].visible = false;
      if (t >= T0(16) + 0.6 && t < T0(17) && Math.abs(xx) < 40) { phones[n].visible = true; flashes[n].visible = Math.sin(t * 7 + c.ph * 5) > 0.93; }
    });
    // S1 plain shop front, S5 melts into the crooked house
    const rise = prog(t, T0(1) + 0.2, 1.0, ease.out);
    const kW = prog(t, T0(5) + 0.2, D(5) - 0.4, ease.inOut);
    const kWin = prog(t, T0(8) + 0.2, 1.4, ease.inOut) + (t >= T0(6) && t < T0(8) + 0.2 ? 0.12 * Math.sin((t - T0(6)) * 9) : 0);
    const kR = prog(t, T0(11) + 0.2, 1.4, ease.inOut);
    boxFront.visible = t >= T0(1) && t < T0(5) + 0.2; boxFront.scale.y = Math.max(0.01, rise);
    const realOn = t >= T0(5) + 0.2 || t < T0(1);
    const realVis = t >= T0(5) + 0.2;
    warpables.forEach(w => (w.m.visible = realVis)); plainDoor.visible = realVis;
    const key = `${kW.toFixed(3)}|${kWin.toFixed(3)}|${kR.toFixed(3)}`;
    if (realVis && key !== lastK) { applyWarp(kW, Math.max(kWin, 0), kR); lastK = key; }
    frameMat.opacity = prog(t, T0(8) + 1.4, 0.6); frameMat.transparent = frameMat.opacity < 1; frames.forEach(f => (f.visible = realVis && frameMat.opacity > 0.01));
    nbFrames.forEach(f => (f.material.emissiveIntensity = t >= T0(8) + 2.4 && t < T0(9) ? 0.6 * Math.max(0, Math.sin((t - T0(8) - 2.4) * 6)) : 0));
    roofMat.color.copy(roofGrey).lerp(roofTeal, kR);
    doorMat.emissiveIntensity = t >= T0(11) + 1.8 ? 0.2 + 0.5 * prog(t, T0(11) + 1.8, 0.6) : 0;
    plainDoor.visible = realVis && t < T0(11) + 1.8;
    door.visible = realVis && t >= T0(11) + 1.8;
    show(zzz, t, T0(3) + 0.4, T0(4));
    // S4 book
    book.visible = t >= T0(4) && t < T0(5) + 0.3;
    if (book.visible) { const k = prog(t, T0(4) + 0.4, 1.0, ease.out); book.scale.setScalar(Math.max(0.01, prog(t, T0(4), 0.4, ease.back)));
      halves.forEach(h => (h.piv.rotation.y = h.s * lerp(Math.PI / 2 - 0.05, 0.12, k))); }
    sketch.visible = t >= T0(4) + 2.2 && t < T0(5) + 0.6;
    if (sketch.visible) { const k = prog(t, T0(4) + 2.2, D(4) - 1.8, ease.inOut); sketch.position.set(lerp(2.6, 0, k), lerp(7, H / 2, k), lerp(14.05, 2, k)); sketch.scale.setScalar(lerp(1, 4.6, k)); sketch.material.opacity = 1 - prog(t, T0(5), 0.6); }
    show(xMark, t, T0(6) + 0.6, T0(7) + 0.4);
    // S12 back + radio
    waves.forEach((m, n) => { const u = ((t * 0.8 + n / 3) % 1); m.scale.setScalar(0.5 + u * 1.5); m.material.opacity = 1 - u; m.visible = t >= T0(12) && t < T0(13); m.rotation.y = 0; });
    shopIcons.forEach((l, n) => show(l, t, T0(12) + 2.2 + n * 0.8, T0(13)));
    show(lbl4000, t, T0(12) + 1.2, T0(13));
    // S15 timeline
    show(lbl2001, t, T0(15) + 0.6, T0(15) + 2.6); show(lbl2004, t, T0(15) + 3.4, T0(16));
    scaff.visible = t >= T0(15) + 0.6 && t < T0(15) + 3.0;
    ribbon.visible = t >= T0(15) + 3.4 && t < T0(16); if (ribbon.visible) ribbon.scale.x = t > T0(15) + 4.2 ? 0.45 : 1;
    // Gus
    gus.visible = false; gus.rotation.set(0, 0, 0);
    if (t >= T0(9) && t < T0(10)) {
      gus.visible = true; const k = prog(t, T0(9), 0.8, ease.out);
      const p = roofTopAt(GX, kW, 0); gus.position.set(p.x + lerp(-10, 0, k), p.y + lerp(6, 0, k), p.z + 2); gus.rotation.y = -Math.PI / 2 + 0.6; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(13) && t < T0(15)) {
      gus.visible = true; const k = prog(t, T0(13), 1.0, ease.out);
      const p = roofTopAt(GX, kW, kR); gus.position.set(p.x + lerp(-12, 0, k), p.y + lerp(8, 0, k), p.z + 2); gus.rotation.y = -Math.PI / 2 + 0.5; gus.userData.flap(t, k < 0.98);
      const tilt = prog(t, T0(14) + 1.0, 2.2, ease.in), fall = prog(t, T0(14) + 3.2, 0.5, ease.in);
      gus.rotation.z = tilt * 0.6 + fall * 1.0 + Math.sin(t * 3) * 0.05; gus.position.y -= fall * 0.4;
    } else if (t >= T0(17) + 0.5) {
      gus.visible = true; const k = prog(t, T0(17) + 0.5, 1.4, ease.out);
      const p = roofTopAt(GX, kW, kR); gus.position.set(p.x + lerp(-12, 0, k), p.y + lerp(8, 0, k), p.z + 2); gus.rotation.y = -Math.PI / 2 + 0.5 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    const gp = gus.position;
    flatB.position.set(gp.x + 0.6, gp.y + 2.0, gp.z); show(flatB, t, T0(9) + 0.9, T0(10));
    crookB.position.set(gp.x + 0.6, gp.y + 2.0, gp.z); show(crookB, t, T0(14) + 1.4, T0(15));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
    nextB.position.set(gp.x + 0.5, gp.y + 2.0, gp.z); show(nextB, t, T0(18) + 0.4, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const rt = roofTopAt(GX, 1, 1);
  dir.add({ t0: 0, from: { pos: [-70, 2.2, 13], look: [-40, 3, 8] }, to: { pos: [-22, 3.5, 17], look: [4, 6, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(1), from: { pos: [28, 2.5, 26], look: [0, 6, 0] }, to: { pos: [12, 5, 20], look: [0, 7.5, 0] }, drift: 0.8 })
    .add({ t0: T0(2), from: { pos: [-20, 1.8, 7], look: [0, 3, 8] }, to: { pos: [-14, 2.2, 9], look: [4, 3, 6] }, drift: 0.4 })
    .add({ t0: T0(4), from: { pos: [8, 6, 26], look: [0, 7, 14] }, to: { pos: [4, 7, 21], look: [0, 7, 13] }, drift: 0.5 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 34, radius2: 27, height: 4, height2: 8, a0: 0.75, a1: -0.55, lookY: 7 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [22, 3, 20], look: [7.5, 7, 0] }, to: { pos: [6, 10, 10], look: [5, 8, 0] }, drift: 0.7 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 20, radius2: 27, height: 9, height2: 4, a0: -1.0, a1: 0.9, lookY: 7 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [rt.x - 12, rt.y + 3, 9], look: [rt.x, rt.y - 2, -3] }, to: { pos: [rt.x - 7, rt.y + 2, 7], look: [rt.x, rt.y - 1, -3] }, drift: 0.9 })
    .add({ t0: T0(10), from: { pos: [16, 2, 22], look: [0, 8, 0] }, to: { pos: [2, 22, 9], look: [0, 16, -2] }, push: 0, drift: 0.9 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 28, radius2: 20, height: 16, height2: 5, a0: 0.9, a1: -0.8, lookY: 8 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [-52, 34, 6], look: [-10, 15, -24] }, to: { pos: [-46, 22, -40], look: [-10, 14, -24] }, push: 0, drift: 0.5 })
    .add({ t0: T0(13), orbit: { center: [rt.x, rt.y, rt.z], radius: 12, radius2: 7, height: 6, height2: 2.5, a0: -1.2, a1: 0.6, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [-18, 5, 28], look: [0, 9, 0] }, to: { pos: [12, 7, 28], look: [0, 9, 0] }, push: 0.1 })
    .add({ t0: T0(16), from: { pos: [-30, 2.6, 18], look: [0, 4, 6] }, to: { pos: [-18, 3.2, 21], look: [6, 6, 0] }, drift: 0.4 })
    .add({ t0: T0(17), from: { pos: [-28, 3, 36], look: [0, 9, 0] }, to: { pos: [-8, 8, 26], look: [0, 11, 0] }, ease: ease.inOut, push: 0, drift: 0.4 })
    .add({ t0: T0(18), orbit: { center: [rt.x, rt.y, rt.z], radius: 9, radius2: 7, height: 12, height2: 8, a0: 0.2, a1: 1.9, lookY: 0.6 }, push: 0 });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(5) + 0.5, T0(7), T0(10), at(/^4/), at(/^2001/), at(/^2004/), T0(14) + 3.2, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(3) + 0.4, T0(4), T0(6) + 0.6, T0(8) + 1.4, T0(9) + 0.9, T0(11) + 1.8, T0(12) + 1.2, T0(14) + 1.4, T0(15) + 0.6, T0(15) + 3.4, T0(17) + 0.6, T0(18) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(14) + 3.3, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(16) + 0.6, type: 'ding' });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = new THREE.Vector3(); camera.getWorldDirection(f); const u = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 13); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.5); } } };
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

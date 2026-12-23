// Elephant Tower (Bangkok) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- dimensions ----------------
  const HB = 80, HT = 102, DZ = 26, ZR = 46;     // band bottom, top, building depth, road z
  const SEG = [ // [x0, x1, kind]  kind: T tower, G gap, E end overhang
    [-48, -38, 'E'], [-38, -22, 'T'], [-22, -8, 'G'], [-8, 8, 'T'], [8, 26, 'G'], [26, 40, 'T'], [40, 50, 'E']];

  // ---------------- world: Phahonyothin Road, northern Bangkok ----------------
  kit.plane(scene, [3000, 3000], 0xd6d0c3, [0, 0, 0]);
  kit.box(scene, [3000, 0.1, 18], 0x5d6168, [0, 0, ZR]);
  for (let x = -1000; x < 1000; x += 12) for (const dz of [-3, 3]) kit.box(scene, [5, 0.12, 0.35], 0xffffff, [x, 0, ZR + dz]);
  kit.box(scene, [3000, 0.15, 5], 0xe6e0d4, [0, 0, ZR - 11.5]); kit.box(scene, [3000, 0.15, 5], 0xe6e0d4, [0, 0, ZR + 11.5]);
  const lot = kit.plane(scene, [104, 36], 0xb9a77f, [1, 0.03, 0]);
  const cars = [];
  for (let n = 0; n < 26; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 47, v: d * (10 + (n % 4) * 3), z: ZR + d * (n % 4 < 2 ? 1.5 : 5.5) }); }
  const tuks = []; for (let n = 0; n < 5; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [2.6, 1.6, 1.6], [0x2fa86a, 0xe6392f, 0x2f6fe6][n % 3], [0, 0.4, 0]); kit.box(g, [2.8, 0.15, 1.8], 0x222222, [0, 2.0, 0]); tuks.push({ g, x0: n * 160, v: 9 + n }); }
  kit.city(scene, [-900, 290, 900, 900], { seed: 61, minH: 10, maxH: 45, cell: 30, fill: 0.7 });
  kit.city(scene, [-900, -800, 900, -75], { seed: 62, minH: 12, maxH: 70, cell: 30, fill: 0.7 });
  kit.city(scene, [-900, -75, -250, 290], { seed: 63, minH: 10, maxH: 40, cell: 30, fill: 0.7 });
  kit.city(scene, [250, -75, 900, 290], { seed: 64, minH: 10, maxH: 40, cell: 30, fill: 0.7 });
  const rT = rng(12);
  for (let n = 0; n < 30; n++) { const x = -120 + rT() * 240; kit.tree(scene, [x, 0, ZR + 15 + rT() * 4], 1.8 + rT() * 0.8); }
  const walkers = kit.crowd(scene, 50, [-110, ZR - 13.5, 110, ZR - 9.5], 0, 21);
  const client = kit.person(scene, [-60, 0, ZR - 12], 1.1);
  const cBub = kit.bubble(scene, 'Fit it all in!', [-60, 2.5, ZR - 12], 1.4); cBub.visible = false;

  // ---------------- facade texture ----------------
  const facTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#cbbfa8'; g.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 4; j++) { g.fillStyle = '#41566b'; g.fillRect(0, j * 32 + 11, 128, 13); g.fillStyle = '#8a7f6c'; for (let i = 0; i < 128; i += 16) g.fillRect(i, j * 32 + 11, 2, 13); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx;
  })();
  const facMat = (w, h) => { const t = facTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 8), h / 12.8); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); };
  const block = (parent, x0, x1, y0, y1) => { const w = x1 - x0, h = y1 - y0; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, DZ), facMat(w, h)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // ---------------- the building ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const towers = [], gapsFull = [], bandPieces = [];
  SEG.forEach(([x0, x1, k]) => {
    if (k === 'T') { const g = new THREE.Group(); bld.add(g); block(g, x0, x1, 0, HB); block(g, x0, x1, HB, HT); towers.push({ g, x0, x1 }); }
    else { const g = new THREE.Group(); bld.add(g); block(g, x0, x1, 0, HT); gapsFull.push({ g, x0, x1 }); }
    if (k !== 'T') { const g = new THREE.Group(); bld.add(g); block(g, x0, x1, HB, HT); g.visible = false; bandPieces.push({ g, x0, x1, k }); }
  });
  // roof cap
  const cap = kit.box(bld, [98.4, 1.2, DZ + 0.4], 0x8f8474, [1, HT, 0]); cap.visible = false;
  // trunk curl at the base of tower C
  const curl = new THREE.Mesh(new THREE.TorusGeometry(6, 2.6, 12, 24, Math.PI * 1.25), kit.mat(0xcbbfa8, { roughness: 0.7 }));
  curl.position.set(46, 7, 0); curl.rotation.z = -Math.PI * 0.4; curl.castShadow = true; bld.add(curl);
  // eyes (both sides), ears, tusks, tail
  const eyes = [], ears = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(36, 92, s * (DZ / 2 + 0.3)); bld.add(e);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.6, 32), kit.mat(0xf4f1ea)); rim.rotation.x = Math.PI / 2; e.add(rim);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.8, 32), kit.mat(0x1c2a3a, { roughness: 0.15, metalness: 0.5 })); glass.rotation.x = Math.PI / 2; e.add(glass);
    for (let k = 0; k < 4; k++) { const b = kit.box(e, [7.2, 0.25, 0.9], 0xf4f1ea, [0, 0, 0], { center: true }); b.rotation.z = k * Math.PI / 4; }
    eyes.push(e);
    const piv = new THREE.Group(); piv.position.set(26, 94, s * (DZ / 2)); bld.add(piv);
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.8, 24, 1, false, 0, Math.PI), kit.mat(0xb8ab92, { roughness: 0.8 })); ear.rotation.set(Math.PI / 2, 0, Math.PI / 2); ear.scale.set(1, 1, 1.3); ear.position.set(0, -2, 0); ear.castShadow = true; piv.add(ear);
    piv.userData.s = s; ears.push(piv);
  }
  const tusks = [];
  for (const s of [1, -1]) { const tk = new THREE.Mesh(new THREE.ConeGeometry(1.4, 16, 12), kit.mat(0xfbf8f0, { roughness: 0.4 })); tk.geometry.translate(0, 8, 0); tk.position.set(42, 80, s * 7); tk.rotation.set(0, 0, -Math.PI * 0.62); tk.castShadow = true; bld.add(tk); tusks.push(tk); }
  const tailP = new THREE.Group(); tailP.position.set(-48, 96, 0); bld.add(tailP);
  kit.rod(tailP, [0, 0, 0], [-1.5, -14, 0], 0.5, 0x8f8474); kit.box(tailP, [2, 3, 2], 0x5b5450, [-1.6, -16.5, 0], { center: true });

  // ---------------- props ----------------
  const warn = kit.label(scene, 'GIANT WALL!', [1, HT + 24, 10], 18, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const beams = [];
  for (const [x0, x1] of [[-22, -8], [8, 26]]) { const b = kit.box(scene, [x1 - x0 - 2, 140, 6], 0xfff1a0, [0, 0, 0], { unique: true, center: true }); b.material.transparent = true; b.material.opacity = 0.3; b.material.depthWrite = false; b.position.set((x0 + x1) / 2, 50, 0); b.rotation.x = 0.5; b.visible = false; beams.push(b); }
  const lbl3 = kit.label(scene, '3 TOWERS', [1, HT + 24, 8], 18, { color: '#ffd84a' }); lbl3.visible = false;
  const weed = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 1), new THREE.MeshBasicMaterial({ color: 0x8a6a3a, wireframe: true })); scene.add(weed); weed.visible = false;
  const lblUnf = kit.label(scene, 'UNFINISHED?', [1, HT + 24, 8], 16); lblUnf.visible = false;
  const lbl32 = kit.label(scene, '32 FLOORS', [1, HT + 24, 8], 18, { color: '#ffd84a' }); lbl32.visible = false;
  const relative = kit.person(scene, [10, 0, ZR - 12], 1.1);
  const relBub = kit.bubble(scene, "It's an elephant!", [10, 2.6, ZR - 12], 3); relBub.visible = false;
  // elephant outline in front of the building (z = +DZ/2 + 2)
  const outPts = [[-38, 0], [-38, 72], [-48, 78], [-50, 92], [-44, 104], [24, 106], [32, 112], [46, 109], [52, 95], [49, 76], [44, 46], [42, 18], [52, 8], [50, 0], [26, 0], [26, 80], [8, 80], [8, 0], [-8, 0], [-8, 80], [-22, 80], [-22, 0]];
  const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(outPts.concat([outPts[0]]).map(([x, y]) => new THREE.Vector3(x, y, DZ / 2 + 3))), new THREE.LineBasicMaterial({ color: 0xffd84a }));
  scene.add(outline); outline.visible = false;
  const glowTube = new THREE.Mesh(new THREE.TubeGeometry((() => { const cp = new THREE.CurvePath(); const V = outPts.concat([outPts[0]]).map(([x, y]) => new THREE.Vector3(x, y, DZ / 2 + 3)); for (let i = 0; i < V.length - 1; i++) cp.add(new THREE.LineCurve3(V[i], V[i + 1])); return cp; })(), 600, 0.9, 6, false), kit.mat(0xffd84a, { emissive: 0xffaa00, emissiveIntensity: 0.6 }));
  scene.add(glowTube); glowTube.visible = false;
  const flag = new THREE.Group(); flag.position.set(-70, 0, 22); scene.add(flag); flag.visible = false;
  kit.rod(flag, [0, 0, 0], [0, 30, 0], 0.4, 0xdddddd);
  [[0xa51931, 0], [0xf4f5f8, 1], [0x2d2a4a, 2], [0x2d2a4a, 3], [0xf4f5f8, 4], [0xa51931, 5]].forEach(([c, k]) => { const st = kit.box(flag, [12, 1.3, 0.2], c, [6.3, 29.2 - k * 1.3, 0], { center: true }); st.userData.k = k; });
  const lblSym = kit.label(scene, 'NATIONAL SYMBOL', [1, HT + 24, 8], 14, { color: '#ffd84a' }); lblSym.visible = false;
  const lblLegA = kit.label(scene, 'LEG', [-30, 40, DZ / 2 + 6], 11), lblLegB = kit.label(scene, 'LEG', [0, 40, DZ / 2 + 6], 11), lblTrunk = kit.label(scene, 'TRUNK', [33, 40, DZ / 2 + 6], 11, { color: '#ffd84a' });
  [lblLegA, lblLegB, lblTrunk].forEach(l => (l.visible = false));
  const lblEyes = kit.label(scene, 'EYES', [36, HT + 12, DZ / 2 + 4], 5), lblEars = kit.label(scene, 'EARS', [16, HT + 12, DZ / 2 + 4], 5), lblTusk = kit.label(scene, 'TUSKS', [54, 70, DZ / 2 + 4], 5), lblTail = kit.label(scene, 'TAIL', [-58, 86, DZ / 2 + 4], 5);
  [lblEyes, lblEars, lblTusk, lblTail].forEach(l => (l.visible = false));
  const dim = kit.rod(scene, [-62, 0, DZ / 2 + 6], [-62, HT, DZ / 2 + 6], 0.6, 0xffffff); dim.visible = false;
  const lbl102 = kit.label(scene, '102 m', [-74, HT * 0.55, DZ / 2 + 6], 9); lbl102.visible = false;
  const tiny = kit.crowd(scene, 16, [-40, DZ / 2 + 3, 40, DZ / 2 + 7], 0, 33);
  const badge = new THREE.Group(); scene.add(badge); badge.visible = false;
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 2, 32), kit.mat(0xffcc33, { metalness: 0.6, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); d.rotation.x = Math.PI / 2; badge.add(d); }
  const lblNo4 = kit.label(scene, '#4', [1, HT + 42, 6], 20, { color: '#ffffff' }); lblNo4.visible = false;
  const lblIcon = kit.label(scene, 'TOP 20 ICONIC SKYSCRAPERS', [1, HT + 72, 4], 11, { color: '#ffd84a' }); lblIcon.visible = false;
  const CL = [0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a, 0xf28a2f, 0x8e44ad];
  const confetti = [], rCf = rng(77);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [2, 2, 0.2], CL[n % 6], [0, 0, 0], { center: true }); confetti.push({ m, x: -70 + rCf() * 140, z: -10 + rCf() * 30, y0: HT + 70 + rCf() * 30, ph: rCf() * 6, v: 5 + rCf() * 4 }); m.visible = false; }
  const title = kit.label(scene, 'ELEPHANT TOWER', [1, HT + 58, 4], 22); title.visible = false;
  const sub = kit.label(scene, 'Bangkok · 1997', [1, HT + 38, 4], 10); sub.visible = false;

  // Gus: on the trunk curl (S15), on a tusk (S18)
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const peanut = new THREE.Group(); scene.add(peanut); peanut.visible = false;
  for (const dx of [-0.25, 0.25]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xc9a066)); s.position.x = dx; s.scale.set(1.2, 1, 1); peanut.add(s); }
  const GC = new THREE.Vector3(46, 15.4, 0);                  // top of the curl
  const welcome = kit.bubble(scene, "You're welcome?", [GC.x, GC.y + 3, GC.z + 1], 1.5); welcome.visible = false;
  const tk0 = tusks[0];
  const GT = new THREE.Vector3(42 + Math.cos(-Math.PI * 0.62 + Math.PI / 2) * 9, 80 + Math.sin(-Math.PI * 0.62 + Math.PI / 2) * 9 + 1.2, 7);
  const next = kit.bubble(scene, 'Next?', [GT.x, GT.y + 3, GT.z], 2.2); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); });
    tuks.forEach(k => { const x = -400 + (((k.x0 + k.v * t) % 800) + 800) % 800; k.g.position.set(x, 0, ZR + 7.5); });
    walkers.forEach((p, n) => { p.position.x = -110 + (((n * 4.4 + t * (n % 2 ? 1.3 : -1.1)) % 220) + 220) % 220; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));
    lot.visible = t < T0(1) + 1;

    // S1 slab rises; S5 gaps sink; S8 band drops in
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.1, D(1) * 0.75, ease.out);
    bld.visible = rise > 0; bld.scale.y = Math.max(0.001, rise);
    const sink = prog(t, T0(5) + 0.4, D(5) * 0.6, ease.inOut);
    gapsFull.forEach((g, n) => { g.g.visible = sink < 1; g.g.position.y = -HT * sink; });
    const band = prog(t, T0(8) + 0.3, D(8) * 0.55, ease.out);
    bandPieces.forEach((b, n) => { const k = prog(t, T0(8) + 0.3 + n * 0.25, 0.9, ease.out); b.g.visible = t >= T0(8) + 0.3 + n * 0.25; b.g.position.y = (1 - k) * 60; });
    cap.visible = band >= 1;
    show(warn, t, T0(3) + 1.0, T0(4));
    beams.forEach(b => { b.visible = t >= T0(5) + 1.6 && t < T0(6); if (b.visible) b.material.opacity = 0.25 + 0.1 * Math.sin(t * 8); });
    show(lbl3, t, at(/^three|^3/, T0(5)) ?? T0(5) + 1, T0(6));
    weed.visible = t >= T0(6) && t < T0(7) + 0.6; if (weed.visible) { const k = t - T0(6); weed.position.set(-60 + k * 14, 2 + Math.abs(Math.sin(k * 4)) * 2.5, 22); weed.rotation.z = -k * 6; }
    show(lblUnf, t, T0(6) + 1.6, T0(7));
    show(lbl32, t, at(/^32|thirty/, T0(8)) ?? T0(8) + 2, T0(9));

    // S9 relative + outline, S10 flag
    relative.visible = t >= T0(9) - 0.2 && t < T0(11);
    show(relBub, t, T0(9) + 1.2, T0(11));
    const ol = t >= T0(9) + 2.2 && t < T0(12);
    outline.visible = ol; glowTube.visible = ol;
    if (ol) { const k = prog(t, T0(9) + 2.2, 1.2); glowTube.geometry.setDrawRange(0, Math.floor(glowTube.geometry.index.count * k / 3) * 3); glowTube.material.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 6); }
    show(flag, t, T0(10) + 0.6, T0(12)); flag.children.forEach(c => { if (c.userData.k !== undefined) c.rotation.y = Math.sin(t * 5 - c.position.x) * 0.15; });
    show(lblSym, t, at(/^symbol/, T0(10)) ?? T0(10) + 2, T0(11) + 0.4);

    // S12 legs + trunk; S13 face features
    show(lblLegA, t, at(/^legs/, T0(12)) ?? T0(12) + 1, T0(13));
    show(lblLegB, t, (at(/^legs/, T0(12)) ?? T0(12) + 1) + 0.25, T0(13));
    show(lblTrunk, t, at(/^trunk/, T0(12)) ?? T0(12) + 2.4, T0(13));
    const ck = t < T0(12) ? 0 : prog(t, at(/^trunk/, T0(12)) ?? T0(12) + 2.4, 0.6, ease.back);
    curl.visible = ck > 0.01; curl.scale.setScalar(Math.max(0.01, ck));
    const tE = at(/^eyes/, T0(13)) ?? T0(13) + 1.2, tR = at(/^ears/, T0(13)) ?? T0(13) + 2.2, tK = at(/^tusks/, T0(13)) ?? T0(13) + 3.2, tL = at(/^tail/, T0(13)) ?? T0(13) + 4.5;
    eyes.forEach(e => { e.visible = t >= tE; if (e.visible) e.scale.setScalar(Math.max(0.01, prog(t, tE, 0.5, ease.back))); });
    ears.forEach(p => { p.visible = t >= tR; const k = prog(t, tR, 0.8, ease.back); p.rotation.y = p.userData.s * (lerp(0, 0.9, k) + (t > tR + 1 ? 0.08 * Math.sin(t * 3) : 0)); p.scale.setScalar(Math.max(0.01, k)); });
    tusks.forEach(tk => { tk.visible = t >= tK; tk.scale.setScalar(Math.max(0.01, prog(t, tK, 0.6, ease.back))); });
    tailP.visible = t >= tL; tailP.rotation.x = t >= tL ? Math.sin(t * 6) * 0.35 : 0; tailP.scale.setScalar(Math.max(0.01, prog(t, tL, 0.5, ease.back)));
    show(lblEyes, t, tE, T0(14)); show(lblEars, t, tR, T0(14)); show(lblTusk, t, tK, T0(14)); show(lblTail, t, tL, T0(14));

    // S14 height
    kit.growRod(dim, t >= T0(14) + 0.6 && t < T0(15) ? prog(t, T0(14) + 0.6, 1.4) : 0);
    show(lbl102, t, at(/^102|hundred/, T0(14)) ?? T0(14) + 2, T0(15));
    tiny.forEach((p, n) => { p.visible = t >= T0(14) && t < T0(15); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; });

    // S15 Gus + peanut; S18 Gus on tusk
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const k = prog(t, T0(15), 1.0, ease.out);
      gus.position.set(lerp(GC.x + 18, GC.x, k), lerp(GC.y + 16, GC.y, k), GC.z); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, k < 1);
    } else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(GT); gus.rotation.set(0, Math.PI + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    peanut.visible = t >= T0(15) + 1.4 && t < T0(16);
    if (peanut.visible) { peanut.position.set(GC.x - 1.5, GC.y + 1.1 + Math.sin(t * 3) * 0.05, GC.z); peanut.rotation.z = Math.sin(t * 2) * 0.2; }
    show(welcome, t, T0(15) + 2.6, T0(16));
    next.position.set(GT.x, GT.y + 2.8, GT.z); show(next, t, T0(18) + 0.3, 1e9);

    // S16 badge
    badge.visible = t >= T0(16) + 0.4 && t < T0(17);
    if (badge.visible) { badge.position.set(1, HT + 42, 4); badge.rotation.y = Math.sin(t * 2) * 0.5; kit.popScale(badge, prog(t, T0(16) + 0.4, 0.5, ease.back)); }
    show(lblNo4, t, at(/^four|^4/, T0(16)) ?? T0(16) + 1.6, T0(17));
    show(lblIcon, t, at(/^20|twenty/, T0(16)) ?? T0(16) + 2.4, T0(17));
    confetti.forEach(c => { c.m.visible = t >= T0(16) + 0.6 && t < T0(17); if (c.m.visible) { const k = t - T0(16) - 0.6; c.m.position.set(c.x + Math.sin(t * 2 + c.ph) * 2, c.y0 - c.v * k, c.z); c.m.rotation.set(t * 4 + c.ph, t * 3, 0); } });
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-330, -70, k); return { pos: [x, lerp(5, 3, k), lerp(ZR - 6, ZR - 6, k)], look: [x + lerp(50, 12, k), lerp(3, 2.4, k), lerp(ZR - 9, ZR - 12, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 230, radius2: 190, height: 25, height2: 60, a0: -0.9, a1: 0.3, lookY: 50 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [30, 3, ZR + 4], look: [0, 60, 0] }, to: { pos: [24, 3, ZR - 2], look: [0, 70, 0] }, push: 0.1, drift: 0.5 })
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-70, 60, k), 4, ZR + 2], look: [lerp(-40, 30, k), 30, 0] }; })
    .add({ t0: T0(4), from: { pos: [-120, 30, 190], look: [0, 50, 0] }, to: { pos: [-90, 40, 160], look: [0, 52, 0] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 220, radius2: 185, height: 40, height2: 60, a0: 0.8, a1: -0.4, lookY: 50 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [-20, 0, 10], radius: 180, radius2: 150, height: 8, height2: 20, a0: -0.7, a1: 0.2, lookY: 45 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [120, 50, 190], look: [0, 55, 0] }, to: { pos: [95, 65, 160], look: [0, 58, 0] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 200, radius2: 170, height: 150, height2: 100, a0: -0.5, a1: 0.6, lookY: 70 }, push: 0 })
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, 18, k), lerp(3, 6, k), ZR + 8], look: [lerp(10, 2, k), lerp(4, 60, k), 0] }; })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 200, radius2: 150, height: 30, height2: 70, a0: -0.9, a1: 0.6, lookY: 55 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [-160, 150, 200], look: [0, 60, 0] }, to: { pos: [-80, 50, 150], look: [0, 55, 0] }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 190, radius2: 160, height: 15, height2: 35, a0: -0.6, a1: 0.5, lookY: 45 }, push: 0 })
    .follow(T0(13), (t, u) => { const a = 0.2 + 1.0 * u; return { pos: [30 + Math.sin(a) * 60, 96 - 18 * u, Math.cos(a) * 60], look: [30, 86, 0] }; })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [-40, 2.5, 60], look: [lerp(-10, 10, k), lerp(5, 95, k), 0] }; })
    .follow(T0(15), (t, u) => { const b = 0.5 + 1.9 * u, r = lerp(13, 6, u); return { pos: [GC.x + Math.sin(b) * r, GC.y + 2, Math.cos(b) * r], look: [GC.x, GC.y + 1, 0] }; })
    .add({ t0: T0(16), orbit: { center: [0, HT * 0.6, 0], radius: 210, radius2: 160, height: 5, height2: 45, a0: 0.9, a1: -0.7, lookY: 30 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 260, radius2: 225, height: 25, height2: 45, a0: -0.6, a1: 0.4, lookY: 80 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [GT.x, GT.y, GT.z], radius: 6.5, radius2: 5, height: 2.4, height2: 1.6, a0: 0.4, a1: 2.6, lookY: 1.1 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(7), T0(11), at(/^32|thirty/, T0(8)), at(/^102|hundred/, T0(14)), T0(16) + 0.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.0, T0(6) + 1.6, T0(9) + 1.2, T0(10) + 0.6, T0(15) + 2.6, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 4; n++) sfx.push({ t: T0(8) + 1.1 + n * 0.25, type: 'thud' });
  sfx.push({ t: T0(16) + 0.4, type: 'ding' }, { t: T0(7) + 0.2, type: 'ding' }, { t: T0(9) + 2.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

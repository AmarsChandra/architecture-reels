// L'Hemisferic — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, palm, sheet } from './lib.js';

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
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- dimensions ----------------
  const L = 110, WD = 26, H = 26, RD = 16, DZ = 3;
  const hx = x => H * Math.pow(Math.max(0, 1 - (2 * x / L) ** 2), 0.7);
  const wx = x => WD * Math.pow(Math.max(0, 1 - (2 * x / L) ** 2), 0.6);
  const PX0 = -140, PX1 = 140, PZ0 = -48, PZ1 = 56;   // pool

  // ---------------- world: Turia gardens ----------------
  const GR = 0x86b85e, PAVE = 0xe7e1d3;
  kit.plane(scene, [3000, 1500], 0xd2cdc2, [0, 0, 140 + 750]);
  kit.plane(scene, [3000, 1500], 0xd2cdc2, [0, 0, -140 - 750]);
  // park band with a hole for the pool
  kit.plane(scene, [3000, 140 - PZ1], GR, [0, 0, (140 + PZ1) / 2]);
  kit.plane(scene, [3000, 140 + PZ0], GR, [0, 0, (-140 + PZ0) / 2]);
  kit.plane(scene, [1500 + PX0, PZ1 - PZ0], GR, [(PX0 - 1500) / 2, 0, (PZ0 + PZ1) / 2]);
  kit.plane(scene, [1500 - PX1, PZ1 - PZ0], GR, [(PX1 + 1500) / 2, 0, (PZ0 + PZ1) / 2]);
  kit.box(scene, [PX1 - PX0 + 12, 0.3, 6], PAVE, [0, 0, PZ1 + 3]); kit.box(scene, [PX1 - PX0 + 12, 0.3, 6], PAVE, [0, 0, PZ0 - 3]);
  kit.box(scene, [6, 0.3, PZ1 - PZ0], PAVE, [PX0 - 3, 0, (PZ0 + PZ1) / 2]); kit.box(scene, [6, 0.3, PZ1 - PZ0], PAVE, [PX1 + 3, 0, (PZ0 + PZ1) / 2]);
  const lawn = kit.plane(scene, [PX1 - PX0, PZ1 - PZ0], GR, [0, -0.3, (PZ0 + PZ1) / 2]);
  kit.box(scene, [PX1 - PX0, 40, 1], 0xbfc7c9, [0, -40, PZ1]); kit.box(scene, [PX1 - PX0, 40, 1], 0xbfc7c9, [0, -40, PZ0]);
  kit.box(scene, [1, 40, PZ1 - PZ0], 0xbfc7c9, [PX0, -40, (PZ0 + PZ1) / 2]); kit.box(scene, [1, 40, PZ1 - PZ0], 0xbfc7c9, [PX1, -40, (PZ0 + PZ1) / 2]);
  kit.plane(scene, [PX1 - PX0, PZ1 - PZ0], 0x1e4660, [0, -38, (PZ0 + PZ1) / 2]);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x5fa8c9, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.2, depthWrite: false });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.05, (PZ0 + PZ1) / 2); water.renderOrder = 2; scene.add(water);
  kit.city(scene, [-900, 150, 900, 800], { seed: 71, minH: 15, maxH: 45, cell: 34, fill: 0.75 });
  kit.city(scene, [-900, -800, 900, -150], { seed: 72, minH: 15, maxH: 45, cell: 34, fill: 0.75 });
  const rT = rng(19), trees = [];
  for (let n = 0; n < 120; n++) { const x = -600 + rT() * 1200, z = (rT() < 0.5 ? 1 : -1) * (75 + rT() * 60); trees.push(kit.tree(scene, [x, 0, z], 2 + rT() * 1.5)); }
  for (let n = 0; n < 30; n++) { const x = -170 + n * 12; if (Math.abs(x) > 22) palm(kit, scene, [x, 0, PZ1 + 10], 1.3, n); }
  kit.box(scene, [3000, 0.2, 5], PAVE, [0, 0, 70]);
  const joggers = [];
  for (let n = 0; n < 40; n++) joggers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 23, z: 69 + (n % 3) * 1.5, v: (n % 2 ? 1 : -1) * (3 + (n % 3)) });
  const prom = [];
  for (let n = 0; n < 30; n++) prom.push({ p: kit.person(scene, [0, 0, 0]), x: -100 + n * 7, z: PZ1 + 2 + (n % 3) * 1.4 });
  // bridges over the old riverbed
  for (const bx of [-420, 420]) { kit.box(scene, [14, 2, 300], 0xe3ddd0, [bx, 12, 0]); for (const z of [-90, 0, 90]) kit.box(scene, [10, 12, 6], 0xd8d1c2, [bx, 0, z]); }
  const client = kit.person(scene, [-20, 0, 66], 1.1);
  const cBub = kit.bubble(scene, 'Show us the stars!', [-20, 2.6, 66], 1.4); cBub.visible = false;

  // ---------------- the eye ----------------
  const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.1 });
  const ribMat = kit.mat(0xf6f6f2, { unique: true, roughness: 0.4 });
  const slatMat = kit.mat(0xdfe5ea, { unique: true, metalness: 0.6, roughness: 0.3 });
  const domeMat = kit.mat(0xe9edf0, { unique: true, roughness: 0.35, metalness: 0.2 });
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d');
    for (let i = 0; i < 32; i++) for (let j = 0; j < 12; j++) { const v = 205 + ((i * 7 + j * 13) % 5) * 9; cx.fillStyle = `rgb(${v},${v + 6},${v + 10})`; cx.fillRect(i * 16, j * 21.33, 16, 21.33); }
    cx.strokeStyle = '#6f7a82'; cx.lineWidth = 2.5; for (let i = 0; i <= 32; i++) { cx.beginPath(); cx.moveTo(i * 16, 0); cx.lineTo(i * 16, 256); cx.stroke(); } for (let j = 0; j <= 12; j++) { cx.beginPath(); cx.moveTo(0, j * 21.33); cx.lineTo(512, j * 21.33); cx.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; domeMat.map = tx; domeMat.color.set(0xffffff); domeMat.needsUpdate = true; }
  const NS = 30;
  const buildEye = parent => {
    const g = new THREE.Group(); parent.add(g);
    const domeG = new THREE.Group(); domeG.position.set(0, 0, DZ); g.add(domeG);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(RD, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.castShadow = true; domeG.add(dome);
    for (let k = 1; k < 5; k++) { const a = k * Math.PI / 10, rr = new THREE.Mesh(new THREE.TorusGeometry(RD * Math.cos(a) + 0.05, 0.12, 6, 48), kit.mat(0xb9c2c8)); rr.rotation.x = Math.PI / 2; rr.position.y = RD * Math.sin(a); domeG.add(rr); }
    const shell = new THREE.Group(); g.add(shell);
    const back = new THREE.Mesh(sheet((u, v) => { const x = lerp(-L / 2, L / 2, u), th = (v + 1) / 2 * Math.PI / 2; return [x, hx(x) * Math.cos(th), -wx(x) * Math.sin(th)]; }, 60, 10, 0xf3f2ee, 0xe4e6e6), shellMat);
    back.castShadow = back.receiveShadow = true; shell.add(back);
    const ribs = [];
    for (let k = 0; k <= 16; k++) {
      const x = lerp(-L / 2 * 0.94, L / 2 * 0.94, k / 16), pts = [];
      for (let j = 0; j <= 12; j++) { const th = j / 12 * Math.PI / 2; pts.push(new THREE.Vector3(x, hx(x) * Math.cos(th) + 0.4, -wx(x) * Math.sin(th) - 0.4)); }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.55, 6), ribMat); m.castShadow = true; shell.add(m); ribs.push({ m, x });
    }
    { const pts = []; for (let k = 0; k <= 40; k++) { const x = lerp(-L / 2, L / 2, k / 40); pts.push(new THREE.Vector3(x, hx(x) + 0.5, 0)); } shell.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.9, 8), ribMat)); }
    // concrete socket rim (almond outline at the base)
    { const pts = []; for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 2, x = Math.cos(a) * L / 2; pts.push(new THREE.Vector3(x, 0.6, Math.sign(Math.sin(a)) * wx(x) * 1.02)); } shell.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 1.1, 6), kit.mat(0xdcd6c8))); }
    // eyelid slats hinged on the ridge
    const slats = [];
    for (let k = 0; k < NS; k++) {
      const x = lerp(-L / 2 * 0.9, L / 2 * 0.9, (k + 0.5) / NS), h = hx(x), w = wx(x), len = Math.hypot(h, w);
      const piv = new THREE.Group(); piv.position.set(x, h + 0.2, 0); shell.add(piv);
      const geo = new THREE.BoxGeometry(L * 0.9 / NS * 0.88, 0.45, len); geo.translate(0, 0, len / 2);
      const m = new THREE.Mesh(geo, slatMat); m.rotation.x = Math.atan2(h, w); m.castShadow = true; piv.add(m);
      slats.push({ piv, k, x, h, w });
    }
    return { g, shell, back, ribs, slats, domeG };
  };
  const eye = buildEye(scene);
  const refl = buildEye(scene); refl.g.scale.y = -1; refl.g.visible = false;
  const setLid = (fn) => { [eye, refl].forEach(E => E.slats.forEach(s => (s.piv.rotation.x = -1.25 * fn(s)))); };
  // inside (x-ray)
  const inside = new THREE.Group(); inside.position.set(0, 0, DZ); scene.add(inside); inside.visible = false;
  for (let r = 0; r < 7; r++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(RD * 0.85 - r * 1.6, RD * 0.85 - r * 1.6, 0.6, 32, 1, false, Math.PI * 0.15, Math.PI * 0.7), kit.mat(0x9a2f3a)); m.position.set(0, 0.6 + r * 1.1, 0); inside.add(m); }
  const starGeo = new THREE.BufferGeometry(), sp = [], rS = rng(5);
  for (let n = 0; n < 500; n++) { const a = rS() * Math.PI * 2, e = rS() * Math.PI / 2 * 0.95, rr = RD * 0.96; sp.push(Math.cos(e) * Math.cos(a) * rr, Math.sin(e) * rr, Math.cos(e) * Math.sin(a) * rr); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35 })); inside.add(stars);
  const screenIn = new THREE.Mesh(new THREE.SphereGeometry(RD * 0.97, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0c1430, side: THREE.BackSide })); inside.add(screenIn);
  for (let n = 0; n < 18; n++) kit.person(inside, [Math.cos(0.6 + n * 0.12) * (8 + (n % 3) * 2), 1.2 + (n % 3) * 1.1, Math.sin(0.6 + n * 0.12) * (8 + (n % 3) * 2)], 0.8);

  // props
  const club = new THREE.Group(); club.position.set(-40, 0, 40); scene.add(club); club.visible = false;
  { const sh = kit.rod(club, [0, 0, 0], [0, -30, 0], 0.5, 0x9aa3ab); const head = kit.box(club, [8, 3, 3], 0x333a40, [2, -32, 0], { center: true }); }
  const golfer = kit.person(scene, [-46, 0, 52], 1.2);
  const fore = kit.bubble(scene, 'Fore!', [-46, 3, 52], 2.4); fore.visible = false;
  const lbl100 = kit.label(scene, '100+ m', [0, H + 14, 10], 10); lbl100.visible = false;
  const dimL = kit.rod(scene, [-L / 2, 1, 34], [L / 2, 1, 34], 0.4, 0xffffff); dimL.visible = false;
  const lblPupil = kit.label(scene, 'PUPIL', [0, RD + 12, DZ + 14], 6, { color: '#ffd84a' }); lblPupil.visible = false;
  const zzz = kit.label(scene, 'Zzz', [L / 2 - 10, H + 10, 0], 10, { color: '#bcd7ff' }); zzz.visible = false;
  const lbl24k = kit.label(scene, '24,000 m²', [0, H + 18, 20], 10); lbl24k.visible = false;
  const creep = kit.bubble(scene, 'Creepy…', [-20, 4, PZ1 + 4], 2.4); creep.visible = false;
  const lbl900 = kit.label(scene, '900 m² SCREEN', [0, RD + 14, DZ], 7, { color: '#ffd84a' }); lbl900.visible = false;
  const lblFirst = kit.label(scene, 'FIRST TO OPEN', [0, H + 30, 0], 16, { color: '#ffd84a' }); lblFirst.visible = false;
  const title = kit.label(scene, "L'HEMISFÈRIC", [0, H + 42, 0], 16); title.visible = false;
  const sub = kit.label(scene, 'Valencia · 1998', [0, H + 24, 0], 8); sub.visible = false;
  // the rest of the science park (generic white forms)
  const parkB = [];
  { const g = new THREE.Group(); g.position.set(-280, 0, 0); scene.add(g); kit.box(g, [140, 2, 50], 0xf1f1ee, [0, 0, 0]); for (let k = 0; k < 12; k++) kit.rod(g, [-66 + k * 12, 2, -24], [-66 + k * 12, 30, 0], 0.8, 0xf6f6f2); for (let k = 0; k < 12; k++) kit.rod(g, [-66 + k * 12, 30, 0], [-66 + k * 12, 2, 24], 0.8, 0xf6f6f2); kit.box(g, [140, 1, 2], 0xf6f6f2, [0, 30, 0]); parkB.push(g); }
  { const g = new THREE.Group(); g.position.set(280, 0, 0); scene.add(g); const m = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xeef0f0)); m.scale.set(1.6, 0.9, 0.8); g.add(m); parkB.push(g); }
  { const g = new THREE.Group(); g.position.set(470, 0, 20); scene.add(g); kit.box(g, [40, 60, 40], 0xf3f3f0, [0, 0, 0]); kit.rod(g, [-30, 0, 0], [0, 80, 0], 1.5, 0xf6f6f2); kit.rod(g, [30, 0, 0], [0, 80, 0], 1.5, 0xf6f6f2); parkB.push(g); }
  parkB.forEach(g => (g.visible = false));

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const noFair = kit.bubble(scene, 'No fair!', [0, 0, 0], 2.6); noFair.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  const GP = new THREE.Vector3(14, 0.4, PZ1 + 1.5);
  const tipSlat = eye.slats[18];
  const tipPos = () => { const s = tipSlat, len = Math.hypot(s.h, s.w), a = Math.atan2(s.h, s.w) + s.piv.rotation.x; return new THREE.Vector3(s.x, s.h + 0.2 - Math.sin(a) * len, Math.cos(a) * len); };

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    joggers.forEach(w => { const x = -500 + (((w.x0 + w.v * t) % 1000) + 1000) % 1000; w.p.position.set(x, Math.abs(Math.sin(t * 9 + w.x0)) * 0.15, w.z); });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // dome S1, shell S5
    eye.g.visible = t >= T0(1);
    eye.domeG.scale.setScalar(Math.max(0.01, prog(t, T0(1) + 0.2, 0.6, ease.back)));
    const sh = prog(t, T0(5) + 0.3, D(5) * 0.6, ease.inOut);
    eye.shell.visible = sh > 0.01;
    eye.shell.scale.set(Math.max(0.01, sh), 1, 1);
    // eyelid state
    let lid = 0.75;
    if (t >= T0(7) && t < T0(8) + 0.4) lid = lerp(0.75, 0.15, prog(t, T0(7) + 0.4, 1.2, ease.inOut));
    const blink = t >= T0(12) && t < T0(13);
    const wink = t >= T0(15) + 1.8 && t < T0(15) + 2.6;
    setLid(s => {
      if (blink) { const ph = (t - T0(12)) * 2.2 - s.k * 0.03; return 0.45 + 0.45 * Math.cos(ph * Math.PI); }
      if (wink && s.k > NS / 2) return 0.75 * (1 - Math.sin(prog(t, T0(15) + 1.8, 0.8) * Math.PI));
      return lid;
    });
    // reflection + water
    const flood = prog(t, T0(9) + 0.3, 1.8, ease.inOut);
    water.visible = flood > 0.01; water.position.y = lerp(-1.5, 0.05, flood);
    lawn.visible = flood < 0.99;
    refl.g.visible = flood > 0.95;
    refl.domeG.scale.copy(eye.domeG.scale); refl.shell.visible = eye.shell.visible; refl.shell.scale.copy(eye.shell.scale);
    waterMat.opacity = 0.5 + 0.05 * Math.sin(t * 3);

    // S3 golf
    club.visible = t >= T0(3) + 0.3 && t < T0(4);
    club.position.set(-30, 40, 30); club.rotation.z = lerp(-1.2, 1.0, prog(t, T0(3) + 0.5, 1.2, ease.inOut));
    golfer.rotation.y = Math.sin(t * 5) * 0.4;
    show(fore, t, T0(3) + 1.6, T0(4));
    // labels
    kit.growRod(dimL, t >= T0(5) + 1.5 && t < T0(6) ? prog(t, T0(5) + 1.5, 1.2) : 0);
    show(lbl100, t, at(/^100|hundred/, T0(5)) ?? T0(5) + 2, T0(6));
    show(lblPupil, t, at(/^pupil/, T0(6)) ?? T0(6) + 1, T0(7));
    show(zzz, t, T0(7) + 1.5, T0(8)); zzz.position.y = H + 10 + Math.sin(t * 2) * 2;
    show(lbl24k, t, at(/^24|twenty/, T0(9)) ?? T0(9) + 2, T0(10));
    // S11 creepy: promenade backs away
    prom.forEach((w, n) => { const back = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.6, 2) * 6 : 0; w.p.position.set(w.x + Math.sin(t + n) * 0.3, Math.abs(Math.sin(t * 5 + n)) * 0.08 * (back > 0 ? 1 : 0), w.z + back); w.p.rotation.y = Math.PI; });
    show(creep, t, T0(11) + 1.0, T0(12));
    // S14 x-ray
    const xr = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.4) : 0;
    setT(domeMat, xr > 0.01); domeMat.opacity = 1 - 0.85 * xr; domeMat.depthWrite = xr < 0.5;
    setT(slatMat, xr > 0.01); slatMat.opacity = 1 - 0.7 * xr;
    inside.visible = xr > 0.01; stars.rotation.y = t * 0.1;
    show(lbl900, t, at(/^900|nine/, T0(14)) ?? T0(14) + 3, T0(15));

    // S15 Gus staring contest
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.position.copy(GP);
      const fall = prog(t, T0(15) + 2.6, 0.5, ease.out);
      gus.rotation.set(0, Math.PI, -fall * 1.5); gus.position.y = 0.4 + fall * 0.4;
      gus.userData.flap(t, fall > 0 && fall < 1);
    } else if (t >= T0(18) - 0.2) { gOn = true; const p = tipPos(); gus.position.set(p.x, p.y + 0.4, p.z + 0.2); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    noFair.position.set(GP.x, 3.4, GP.z); show(noFair, t, T0(15) + 2.9, T0(16));
    next.position.copy(gus.position).add(new THREE.Vector3(0, 3, 0)); show(next, t, T0(18) + 0.3, 1e9);

    // S16 science park
    parkB.forEach((g, n) => { const ta = T0(16) + 0.4 + n * 0.5; g.visible = t >= ta; if (g.visible) g.scale.setScalar(Math.max(0.01, prog(t, ta, 0.6, ease.back))); });
    show(lblFirst, t, at(/^first/, T0(16)) ?? T0(16) + 1.5, T0(17));
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-340, -27, k); return { pos: [x, lerp(5, 2.8, k), lerp(78, 72, k)], look: [x + lerp(50, 7, k), lerp(3, 2.2, k), lerp(70, 66, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, DZ], radius: 44, radius2: 30, height: 4, height2: 11, a0: -0.7, a1: 1.5, lookY: 8 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [44, 4, 46], look: [0, 8, DZ] }, to: { pos: [18, 12, 22], look: [0, 12, DZ] }, push: 0.1, drift: 0.5 })
    .add({ t0: T0(3), orbit: { center: [-10, 0, 20], radius: 58, radius2: 42, height: 6, height2: 18, a0: 1.5, a1: -0.5, lookY: 14 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [-40, 3, 44], look: [0, 10, DZ] }, to: { pos: [-16, 10, 20], look: [0, 13, DZ] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 100, radius2: 70, height: 14, height2: 36, a0: 1.8, a1: -0.4, lookY: 12 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-34, 4, 72], look: [0, 10, DZ] }, to: { pos: [14, 9, 36], look: [0, 10, DZ] }, push: 0 })
    .add({ t0: T0(7), from: { pos: [150, 8, 50], look: [0, 10, 0] }, to: { pos: [120, 14, 70], look: [0, 10, 0] }, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [30, 3, 70], look: [0, 0, 30] }, to: { pos: [20, 2, 62], look: [0, 0, 30] }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 180, radius2: 150, height: 90, height2: 60, a0: -0.6, a1: 0.5, lookY: 0 }, push: 0 })
    .follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-50, 35, k), lerp(7, 1.5, k), lerp(53, 46, k)], look: [0, lerp(6, 0, k), 0] }; })
    .add({ t0: T0(11), orbit: { center: [-20, 0, PZ1 + 3], radius: 22, radius2: 16, height: 6, height2: 4, a0: -0.8, a1: 0.4, lookY: 6 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 90, radius2: 70, height: 14, height2: 22, a0: -0.7, a1: 0.7, lookY: 12 }, push: 0 })
    .follow(T0(13), (t, u) => { const k = ease.in(u); return { pos: [0, lerp(14, 10, k), lerp(90, 30, k)], look: [0, 10, DZ] }; })
    .add({ t0: T0(14), orbit: { center: [0, 0, DZ], radius: 44, radius2: 32, height: 26, height2: 16, a0: 0.3, a1: 1.6, lookY: 0 }, push: 0 })
    .follow(T0(15), (t, u) => { const b = 0.4 - 0.9 * u; return { pos: [GP.x + Math.sin(b) * 9, 3.4, GP.z + Math.cos(b) * 9], look: [GP.x * 0.6, 3, 10] }; })
    .add({ t0: T0(16), orbit: { center: [80, 0, 0], radius: 240, radius2: 180, height: 55, height2: 100, a0: 1.1, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 170, radius2: 135, height: 14, height2: 26, a0: -0.8, a1: 0.8, lookY: 22 }, ease: ease.inOut, push: 0, drift: 0 })
    .follow(T0(18), (t, u) => { const p = tipPos(), b = 0.3 + 2.4 * u, r = lerp(7.5, 5, u); return { pos: [p.x + Math.sin(b) * r, p.y + lerp(3.4, 2.2, u), p.z + Math.cos(b) * r], look: [p.x, p.y + 1.6, p.z] }; });

  dir.punch([T0(2), T0(4), T0(8), T0(13), at(/^100|hundred/, T0(5)), at(/^24|twenty/, T0(9)), at(/^900|nine/, T0(14)), T0(15) + 2.6, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 0.2, T0(3) + 1.6, T0(6) + 1, T0(7) + 1.5, T0(11) + 1.0, T0(15) + 2.9, T0(16) + 0.4, T0(16) + 0.9, T0(16) + 1.4, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.1, type: 'thud' }, { t: T0(15) + 2.7, type: 'thud' }, { t: T0(8) + 0.2, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

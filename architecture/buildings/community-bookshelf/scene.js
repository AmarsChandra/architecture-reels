// Community Bookshelf — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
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

  // ---------------- dimensions (metres) ----------------
  const NB = 22, SW = 2.74, SH = 7.6, GX0 = 0, GL = NB * SW + 4, GZ0 = -38, GZ1 = 20, DH = 3.3, ND = 3, SB = 3.6;
  const FZ = GZ1 + 0.9;                     // spine front plane

  // ---------------- world: downtown Kansas City ----------------
  kit.plane(scene, [3000, 3000], 0xc9c6bf, [0, 0, 0]);
  kit.box(scene, [3000, 0.1, 14], 0x55595f, [0, 0, 31]);
  for (let x = -1500; x < 1500; x += 12) kit.box(scene, [5, 0.12, 0.35], 0xf2d24a, [x, 0, 31]);
  kit.box(scene, [3000, 0.25, 6], 0xdad6cc, [0, 0, 21]); kit.box(scene, [3000, 0.25, 6], 0xdad6cc, [0, 0, 41]);
  kit.city(scene, [-700, 125, 700, 600], { seed: 81, minH: 15, maxH: 80, cell: 30, fill: 0.8 });
  kit.city(scene, [-700, -600, -140, 16], { seed: 82, minH: 20, maxH: 90, cell: 30, fill: 0.8 });
  kit.city(scene, [135, -600, 700, 16], { seed: 83, minH: 20, maxH: 90, cell: 30, fill: 0.8 });
  kit.city(scene, [-110, -600, 100, -60], { seed: 84, minH: 25, maxH: 100, cell: 30, fill: 0.7 });
  const cars = [];
  for (let n = 0; n < 30; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 41, v: d * (10 + (n % 4) * 3), z: 31 + d * 3.2 }); }
  const peds = [];
  for (let n = 0; n < 46; n++) peds.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 9.1, z: 19.5 + (n % 3) * 1.2, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.3) });
  // the old bank, now the library
  const bank = new THREE.Group(); bank.position.set(-60, 0, -6); scene.add(bank);
  kit.box(bank, [56, 3, 46], 0xd9cfba, [0, 0, 0]); kit.box(bank, [52, 26, 42], 0xe3dac6, [0, 3, -1]);
  for (let k = 0; k < 8; k++) kit.rod(bank, [-21 + k * 6, 3, 23.5], [-21 + k * 6, 22, 23.5], 1.1, 0xf1ebdd);
  kit.box(bank, [54, 3, 4], 0xece4d2, [0, 22, 23.5]); kit.box(bank, [56, 2, 46], 0xcfc4ad, [0, 29, 0]);
  kit.box(bank, [6, 8, 0.4], 0x4a3a2a, [0, 3, 21.2]);
  const lblLib = kit.label(bank, 'LIBRARY', [0, 26.5, 25.8], 3, { color: '#3a3226', stroke: 'rgba(255,255,255,0.6)', depthTest: true });
  const client = kit.person(scene, [-52, 0, 19.5], 1.1);
  const cBub = kit.bubble(scene, 'Where do they park?', [-52, 2.6, 19.5], 1.3); cBub.visible = false;

  // ---------------- the garage ----------------
  const garage = new THREE.Group(); scene.add(garage);
  const concMat = kit.mat(0xa7a49d, { unique: true, roughness: 0.9 });
  const decks = [];
  for (let d = 0; d <= ND; d++) {
    const g = new THREE.Group(); garage.add(g);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(GL, 0.5, GZ1 - GZ0), concMat); sl.position.set(GX0 + GL / 2, d * DH + 0.25, (GZ0 + GZ1) / 2); sl.castShadow = sl.receiveShadow = true; g.add(sl);
    if (d < ND) {
      for (let x = 2; x < GL; x += 8) for (const z of [GZ1 - 1, (GZ0 + GZ1) / 2, GZ0 + 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, DH, 0.8), concMat); c.position.set(GX0 + x, d * DH + DH / 2 + 0.25, z); c.castShadow = true; g.add(c); }
      const par = new THREE.Mesh(new THREE.BoxGeometry(GL, 1.1, 0.3), concMat); par.position.set(GX0 + GL / 2, d * DH + 1.05, GZ1 - 0.15); g.add(par);
      for (let n = 0; n < 7; n++) kit.car(g, [GX0 + 6 + n * 9, d * DH + 0.5, GZ1 - 6], P.cars[(n + d) % 7], Math.PI / 2);
      for (let n = 0; n < 7; n++) kit.car(g, [GX0 + 6 + n * 9, d * DH + 0.5, GZ0 + 6], P.cars[(n + d + 3) % 7], -Math.PI / 2);
    } else for (let n = 0; n < 6; n++) kit.car(g, [GX0 + 8 + n * 10, d * DH + 0.5, GZ1 - 8], P.cars[(n + 2) % 7], Math.PI / 2);
    decks.push(g);
  }
  const stains = [], rSt = rng(3);
  for (let n = 0; n < 14; n++) { const m = kit.box(scene, [1.5 + rSt() * 3, 0.6 + rSt() * 2, 0.1], 0x5f5b55, [GX0 + 3 + rSt() * (GL - 6), 0.6 + rSt() * 9, GZ1 + 0.05], { unique: true, transparent: true, opacity: 0.5 }); stains.push(m); m.visible = false; }
  const ramp = kit.box(scene, [10, 0.4, 14], 0x8d8a84, [GL + 5, 0, 5]); ramp.rotation.z = 0.2;
  const ugh = kit.bubble(scene, 'Ugh.', [20, 2.8, 19.5], 1.6); ugh.visible = false;

  // spines
  const COLS = ['#7a1f2b', '#1f3f7a', '#2f6b3a', '#c9a227', '#5a2d6e', '#b2562a', '#1d1d1d', '#2a7b8c', '#a3283b', '#3b4a6b', '#7d6a3a'];
  const spineTex = (col, seed) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 192; const g = c.getContext('2d'); const r = rng(seed);
    g.fillStyle = col; g.fillRect(0, 0, 64, 192);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, 10, 192);
    g.fillStyle = '#e8c96a'; for (const y of [12, 22, 168, 178]) g.fillRect(4, y, 56, 3 + (r() < 0.5 ? 2 : 0));
    g.fillStyle = r() < 0.5 ? '#f1e6c8' : '#e8c96a'; const ly = 50 + r() * 30; g.fillRect(10, ly, 44, 50 + r() * 20);
    g.fillStyle = col; for (let k = 0; k < 4; k++) g.fillRect(16, ly + 8 + k * 11, 32 * (0.5 + r() * 0.5), 4);
    g.fillStyle = '#e8c96a'; g.fillRect(18, 140, 28, 5);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  };
  const spines = [], rSp = rng(11);
  for (let n = 0; n < NB; n++) {
    const h = SH + (rSp() - 0.5) * 0.9, col = COLS[n % COLS.length];
    const m = new THREE.Mesh(new THREE.BoxGeometry(SW * 0.96, h, 1), [kit.mat(col), kit.mat(col), kit.mat(0xf3ecd8), kit.mat(col), new THREE.MeshStandardMaterial({ map: spineTex(col, n + 1), roughness: 0.6 }), kit.mat(col)]);
    m.geometry.translate(0, h / 2, 0); m.castShadow = true;
    const g = new THREE.Group(); g.position.set(GX0 + 2 + SW * (n + 0.5), SB, FZ); g.add(m); scene.add(g);
    spines.push({ g, m, h, n, col2: COLS[(n * 5 + 3) % COLS.length] });
  }
  const frame = new THREE.Group(); scene.add(frame); frame.visible = false;
  for (let n = 0; n <= NB; n++) kit.rod(frame, [GX0 + 2 + SW * n, SB, FZ - 0.6], [GX0 + 2 + SW * n, SB + SH + 0.4, FZ - 0.6], 0.12, 0xc9d1d8);
  for (let k = 0; k <= 4; k++) kit.rod(frame, [GX0 + 2, SB + k * SH / 4, FZ - 0.6], [GX0 + 2 + SW * NB, SB + k * SH / 4, FZ - 0.6], 0.1, 0xc9d1d8);
  const ledge = kit.box(scene, [SW * NB + 1, 0.4, 1.8], 0x8f8b84, [GX0 + 2 + SW * NB / 2, SB - 0.4, FZ + 0.2]);

  // props
  const rainG = [], rR = rng(21);
  for (let n = 0; n < 120; n++) { const m = kit.rod(scene, [0, 0, 0], [0, 1.6, 0], 0.04, 0xbcd4e6, { unique: true }); rainG.push({ m, x: -20 + rR() * 110, z: 0 + rR() * 40, y0: rR() * 30 }); m.visible = false; }
  const paper = new THREE.Group(); paper.position.set(30, 0, 27); scene.add(paper); paper.visible = false;
  const pBody = kit.box(paper, [SW, SH, 1.2], 0xf3eee0, [0, 0, 0]); const pCover = kit.box(paper, [SW + 0.1, SH, 0.15], 0x7a1f2b, [0, 0, 0.66]);
  const lbl22 = kit.label(scene, '22 BOOKS', [GX0 + GL / 2, SB + SH + 6, FZ], 4, { color: '#ffd84a' }); lbl22.visible = false;
  const dimH = kit.rod(scene, [GX0 + 2 + SW * 15, SB, FZ + 1.2], [GX0 + 2 + SW * 15, SB + SH, FZ + 1.2], 0.08, 0xffffff); dimH.visible = false;
  const dimW = kit.rod(scene, [GX0 + 2 + SW * 14, SB - 0.8, FZ + 1.2], [GX0 + 2 + SW * 15, SB - 0.8, FZ + 1.2], 0.08, 0xffffff); dimW.visible = false;
  const lbl25 = kit.label(scene, '25 ft', [GX0 + 2 + SW * 15 + 3, SB + SH / 2 + 1, FZ + 1.4], 1.6); lbl25.visible = false;
  const lbl9 = kit.label(scene, '9 ft', [GX0 + 2 + SW * 14.5, SB - 2.2, FZ + 1.4], 1.3); lbl9.visible = false;
  const lblFilm = kit.label(scene, 'PRINTED FILM', [GX0 + 30, SB + SH + 3.4, FZ], 2.4); lblFilm.visible = false;
  const lblAlu = kit.label(scene, 'ALUMINIUM FRAME', [GX0 + 30, SB - 2.4, FZ + 1], 2.2, { color: '#cfe3f0' }); lblAlu.visible = false;
  const lblQ = kit.label(scene, '?', [GX0 + GL / 2, SB + SH + 8, FZ], 12, { color: '#ffd84a' }); lblQ.visible = false;
  const libs = [0, 1, 2].map(k => kit.person(scene, [-62 + k * 4, 0, 19], 1.05));
  const stack = []; for (let k = 0; k < 10; k++) { const b = kit.box(scene, [1.4, 0.35, 1], [0x7a1f2b, 0x1f3f7a, 0x2f6b3a, 0xc9a227][k % 4], [-58, 0.35 * k, 21], {}); stack.push(b); b.visible = false; }
  const boos = [[-44, 3, 24], [-36, 3.2, 26], [-28, 3, 23]].map(p => { const b = kit.bubble(scene, 'Boo!', p, 1.4); b.visible = false; return b; });
  const voters = kit.crowd(scene, 24, [-40, 23, -10, 28], 0, 31);
  const ballotBox = kit.box(scene, [3, 2.4, 2], 0x2f6fe6, [-4, 0, 24]); ballotBox.visible = false;
  const ballots = [], rBl = rng(41);
  for (let n = 0; n < 24; n++) { const m = kit.box(scene, [0.6, 0.02, 0.8], 0xffffff, [0, 0, 0], { center: true }); ballots.push({ m, x: -40 + rBl() * 30, z: 23 + rBl() * 5, k: rBl() }); m.visible = false; }
  const tourists = kit.crowd(scene, 22, [10, 26, 60, 28], 0, 51);
  const flashes = [];
  for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(m); flashes.push(m); m.visible = false; }
  const lblPhoto = kit.label(scene, 'MOST PHOTOGRAPHED', [GX0 + GL / 2, SB + SH + 6, FZ], 4, { color: '#ffd84a' }); lblPhoto.visible = false;
  const title = kit.label(scene, 'COMMUNITY BOOKSHELF', [GX0 + GL / 2, SB + SH + 10, FZ], 5); title.visible = false;
  const sub = kit.label(scene, 'Kansas City · 2004', [GX0 + GL / 2, SB + SH + 6, FZ], 2.6); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const stuck = kit.bubble(scene, "It won't budge!", [0, 0, 0], 1.3); stuck.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const GSP = spines[9], GSP2 = spines[12];
  const gTug = new THREE.Vector3(GSP.g.position.x, SB - 0.15, FZ + 0.85);
  const gTop = new THREE.Vector3(GSP2.g.position.x, SB + GSP2.h + 0.05, FZ);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  lblLib.material.depthTest = true;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(30, 0, 0);
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); });
    peds.forEach(w => { const x = -120 + (((w.x0 + w.v * t) % 260) + 260) % 260; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); w.p.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // S1 garage stack
    garage.visible = t >= T0(1);
    decks.forEach((g, d) => { const td = T0(1) + 0.2 + d * 0.5, k = prog(t, td, 0.35, ease.in); g.visible = t >= td; g.position.y = 10 * (1 - k); });
    stains.forEach((m, n) => (m.visible = t >= T0(3) + 0.4 + n * 0.08 && t < T0(5)));
    show(ugh, t, T0(3) + 1.2, T0(4));

    // S5 spines slam in; S12 colour swaps
    spines.forEach(s => {
      const ta = T0(5) + 0.2 + s.n * (D(5) * 0.7 / NB), k = prog(t, ta, 0.3, ease.in);
      s.g.visible = t >= ta; s.g.position.y = SB + 18 * (1 - k);
      const slide = t >= T0(9) && t < T0(10) ? (1 - prog(t, T0(9) + 0.8 + s.n * 0.05, 0.5, ease.out)) * 6 : 0;
      s.g.position.z = FZ + slide;
      const sw = t >= T0(12) + 0.8 + s.n * 0.12 && t < T0(13) + 0.5;
      s.m.material[4].color.setHex(sw ? 0xfff2c0 : 0xffffff);
    });
    show(lbl22, t, at(/^22|twenty/, T0(6)) ?? T0(6) + 0.3, T0(7));
    kit.growRod(dimH, t >= T0(6) + 1 && t < T0(7) ? prog(t, T0(6) + 1, 0.8) : 0); kit.growRod(dimW, t >= T0(6) + 2 && t < T0(7) ? prog(t, T0(6) + 2, 0.6) : 0);
    show(lbl25, t, at(/^25|twenty/, T0(6) + 0.8) ?? T0(6) + 1.6, T0(7));
    show(lbl9, t, at(/^9|nine/, T0(6)) ?? T0(6) + 2.6, T0(7));

    // S7 rain + soggy book, S8 lightning
    const raining = t >= T0(7) && t < T0(8) + 0.3;
    rainG.forEach(r => { r.m.visible = raining; if (raining) r.m.position.set(r.x, 30 - ((r.y0 + t * 40) % 30), r.z); });
    paper.visible = t >= T0(7) && t < T0(8) + 0.3;
    if (paper.visible) { const k = prog(t, T0(7) + 1.2, 2.0, ease.inOut); paper.rotation.x = -0.9 * k; paper.scale.y = 1 - 0.25 * k; pCover.rotation.x = -0.6 * k; }
    const flash = t >= T0(8) + 0.05 && t < T0(8) + 0.25;
    hemi.intensity = flash ? 4 : (raining ? 1.0 : 1.5);

    // S9 x-ray frame
    const xr = t >= T0(9) && t < T0(10) ? 1 : 0;
    frame.visible = xr > 0;
    show(lblFilm, t, T0(9) + 0.9, T0(10)); show(lblAlu, t, at(/^aluminium|^aluminum/, T0(9)) ?? T0(9) + 2.2, T0(10));
    // S10 question; S11 librarians + boos; S12 voting
    show(lblQ, t, T0(10) + 0.3, T0(11));
    stack.forEach((b, k) => (b.visible = t >= T0(11) + 0.3 + k * 0.15 && t < T0(12)));
    libs.forEach((p, k) => (p.rotation.y = Math.sin(t * 4 + k) * 0.3));
    boos.forEach((b, n) => show(b, t, T0(11) + 1.6 + n * 0.3, T0(12)));
    voters.forEach((p, n) => { p.position.y = (t >= T0(11) && t < T0(13) ? Math.abs(Math.sin(t * 6 + n)) * 0.15 : 0); });
    ballotBox.visible = t >= T0(12) && t < T0(13);
    ballots.forEach(b => { const k = prog(t, T0(12) + 0.4 + b.k * 2, 0.8); b.m.visible = t >= T0(12) + 0.4 + b.k * 2 && k < 1 && t < T0(13); if (b.m.visible) { b.m.position.set(lerp(b.x, -4, k), 2 + Math.sin(k * Math.PI) * 5, lerp(b.z, 24, k)); b.m.rotation.set(t * 5, t * 3, 0); } });

    // S15 Gus tugging
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const tug = Math.max(0, Math.sin((t - T0(15)) * 7)); gus.position.copy(gTug).add(new THREE.Vector3(0, 0, 0.3 * tug)); gus.rotation.set(-0.35 * tug, Math.PI / 2 + Math.PI / 2, 0); gus.rotation.y = -Math.PI / 2 - Math.PI / 2; gus.userData.flap(t, tug > 0.8); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(gTop); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    stuck.position.set(gTug.x, gTug.y + 2.4, gTug.z + 0.5); show(stuck, t, T0(15) + 1.6, T0(16));
    next.position.set(gTop.x, gTop.y + 2.2, gTop.z); show(next, t, T0(18) + 0.3, 1e9);

    // S16 tourists + flashes
    tourists.forEach((p, n) => { p.rotation.y = Math.PI; p.position.y = 0; });
    flashes.forEach((f, n) => { const ph = (t * 1.7 + n * 0.37) % 1; f.visible = t >= T0(16) && t < T0(17) && ph < 0.12; f.position.set(12 + n * 4.2, 1.7, 26.4); });
    show(lblPhoto, t, at(/^photographed/, T0(16)) ?? T0(16) + 2, T0(17));
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const MX = GX0 + GL / 2;
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-300, -58, k); return { pos: [x, lerp(5, 2.6, k), lerp(32, 26, k)], look: [x + lerp(40, 6, k), lerp(4, 2.2, k), lerp(26, 19.5, k)] }; })
    .add({ t0: T0(1), orbit: { center: [MX, 0, (GZ0 + GZ1) / 2], radius: 85, radius2: 70, height: 26, height2: 18, a0: 0.9, a1: 0.1, lookY: 4 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [MX + 6, 4, 32], look: [MX, 5, GZ1] }, to: { pos: [MX + 4, 5, 28], look: [MX, 5.5, GZ1] }, push: 0.1, drift: 0.5 })
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-10, 70, k), 1.8, 24], look: [lerp(10, 80, k), 4, GZ1] }; })
    .add({ t0: T0(4), from: { pos: [MX - 10, 22, 50], look: [MX, 8, GZ1] }, to: { pos: [MX - 6, 18, 44], look: [MX, 8, GZ1] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [MX, 0, GZ1], radius: 55, radius2: 42, height: 10, height2: 8, a0: -0.8, a1: 0.6, lookY: 7 }, push: 0 })
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(GX0 - 5, GX0 + GL + 5, k), 6, FZ + 12], look: [lerp(GX0 + 10, GX0 + GL - 10, k), 7, FZ] }; })
    .add({ t0: T0(7), from: { pos: [16, 4, 40], look: [30, 4, 26] }, to: { pos: [22, 3, 36], look: [30, 3, 26] }, drift: 0.6 })
    .add({ t0: T0(8), from: { pos: [MX, 10, 46], look: [MX, 7, GZ1] }, to: { pos: [MX, 9, 42], look: [MX, 7, GZ1] }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [GX0 + 30, SB + 4, FZ], radius: 20, radius2: 14, height: 2, height2: 4, a0: -0.9, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [MX - 20, 6, 60], look: [MX, 12, FZ] }, to: { pos: [MX + 15, 8, 55], look: [MX, 13, FZ] }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-45, 0, 23], radius: 26, radius2: 18, height: 6, height2: 4, a0: 0.8, a1: -0.2, lookY: 2 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [-15, 0, 24], radius: 40, radius2: 30, height: 10, height2: 8, a0: 0.9, a1: -0.3, lookY: 4 }, push: 0 })
    .follow(T0(13), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(GX0 + GL + 10, GX0 - 5, k), lerp(14, 8, k), FZ + 6], look: [lerp(GX0 + GL - 10, GX0 + 5, k), 7, FZ] }; })
    .follow(T0(14), (t, u) => { const x = lerp(GX0 - 2, GX0 + GL - 6, u); return { pos: [x, 1.7, 23.5], look: [x + 14, 6, FZ] }; })
    .follow(T0(15), (t, u) => { const b = -0.6 + 1.2 * u; return { pos: [gTug.x + Math.sin(b) * 5, gTug.y + 1.4, gTug.z + Math.cos(b) * 5], look: [gTug.x, gTug.y + 1.2, gTug.z] }; })
    .add({ t0: T0(16), orbit: { center: [MX - 10, 0, 26], radius: 28, radius2: 20, height: 4, height2: 3, a0: 0.5, a1: -0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [MX, 0, GZ1], radius: 75, radius2: 58, height: 8, height2: 14, a0: -0.9, a1: 0.7, lookY: 10 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [gTop.x, gTop.y, gTop.z], radius: 6, radius2: 4, height: 2.6, height2: 1.8, a0: -0.4, a1: 2.2, lookY: 0.9 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(13), at(/^22|twenty/, T0(6)), T0(15) + 1.6, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let d = 0; d <= ND; d++) sfx.push({ t: T0(1) + 0.55 + d * 0.5, type: 'thud' });
  for (let n = 0; n < NB; n += 3) sfx.push({ t: T0(5) + 0.5 + n * (D(5) * 0.7 / NB), type: 'thud' });
  [0.6, T0(3) + 1.2, T0(9) + 0.9, T0(10) + 0.3, T0(11) + 1.6, T0(15) + 1.6, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.05, type: 'thud' }, { t: T0(12) + 0.8, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

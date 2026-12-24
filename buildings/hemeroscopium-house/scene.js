// Hemeroscopium House, Las Rozas (Madrid) — Antón García-Abril / Ensamble Studio, 2008 — scene + shot list.
// Scale: 1 unit = 1 m. Seven precast pieces stacked in a rising spiral, capped by a granite counterweight.
// The sun sets in the west (-X).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const N = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const r0 = rng(23);
  const clamp01 = x => Math.max(0, Math.min(1, x));

  const iHook = 0, iNorm = 1, iProb = 2, iCols = 3, iTrick = 4, iSticks = 5, iSeven = 6, iTip = 7, iGran = 8, iBuild = 9,
    iCrane = 10, iFun = 11, iPool = 12, iGlass = 13, iName = 14, iSun = 15, iFin = 16, iFroze = 17, iGus = 18, iOut = N - 1;

  // ---------------- ground, garden, hills ----------------
  kit.plane(scene, [3000, 3000], 0x8aa260, [0, 0, 0]);
  for (let k = 0; k < 70; k++) {
    const x = -160 + r0() * 320, z = -160 + r0() * 320; if (Math.abs(x) < 26 && Math.abs(z) < 26) continue;
    const p = kit.plane(scene, [6 + r0() * 14, 4 + r0() * 10], [0x7a9450, 0x9ab06a, 0xa8a070][k % 3], [x, 0.03 + k * 0.0004, z]);
    p.rotation.z = r0() * 3;
  }
  kit.box(scene, [52, 0.25, 52], 0xd8cfbe, [0, 0, 0]);
  for (let k = 0; k <= 13; k++) { kit.box(scene, [52, 0.05, 0.15], 0xb0a690, [0, 0.27, -26 + k * 4]); kit.box(scene, [0.15, 0.05, 52], 0xb0a690, [-26 + k * 4, 0.27, 0]); }
  // ground-level pool
  kit.box(scene, [22, 0.4, 7], 0xeeeae0, [6, 0, 18]);
  const gPool = kit.water(scene, [20, 5], [6, 0.42, 18]);
  // driveway + cars
  kit.box(scene, [8, 0.28, 120], 0x5a5c60, [34, 0, 40]);
  kit.car(scene, [34, 0.3, 40], 0xd8d8d8, 0); kit.car(scene, [34, 0.3, 50], 0x24426a, 0);
  // shrubs + pines
  const shrubM = kit.mat(0x4e7a3a);
  for (let k = 0; k < 90; k++) {
    const a = r0() * 6.28, rr = 30 + r0() * 60; const s = new THREE.Mesh(new THREE.SphereGeometry(1 + r0() * 1.2, 8, 6), shrubM);
    s.position.set(Math.cos(a) * rr, 0.6, Math.sin(a) * rr); s.scale.y = 0.7; scene.add(s);
  }
  for (let k = 0; k < 50; k++) { const a = r0() * 6.28, rr = 45 + r0() * 140; kit.tree(scene, [Math.cos(a) * rr, 0, Math.sin(a) * rr], 1.6 + r0() * 1.4); }
  const hillM = kit.mat(0x8f9a6a);
  for (let k = 0; k < 14; k++) {
    const a = -1.2 + k * 0.45, rr = 500 + r0() * 250; const h = new THREE.Mesh(new THREE.ConeGeometry(160 + r0() * 120, 60 + r0() * 60, 10), hillM);
    h.position.set(-Math.cos(a) * rr, 20, Math.sin(a) * rr); scene.add(h);
  }
  kit.city(scene, [60, -260, 260, -80], { seed: 5, minH: 5, maxH: 9, cell: 26, fill: 0.35 });
  kit.city(scene, [-260, 70, -60, 260], { seed: 8, minH: 5, maxH: 9, cell: 26, fill: 0.35 });
  // the sun, low in the west
  const sun = new THREE.Mesh(new THREE.SphereGeometry(40, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd070, fog: false }));
  sun.position.set(-850, 260, -150); scene.add(sun);

  // ---------------- the seven pieces ----------------
  const concM = kit.mat(0xc9c4ba), concD = kit.mat(0xa8a398), steelM = kit.mat(0x6c4a3a), graniteM = kit.mat(0x9e968a);
  const hl = kit.mat(0xffc02a);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fd4ee, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.2 });
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3aa8d8, transparent: true, opacity: 0.85, roughness: 0.15 });
  const B = (g, s, c, p, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...s), m); b.position.set(...p); g.add(b); return b; };
  const DEP = 2.2;
  function iBeam(len) { const g = new THREE.Group(); B(g, [len, DEP - 0.5, 0.35], 0, [0, 0, 0], concM); B(g, [len, 0.25, 1.8], 0, [0, DEP / 2 - 0.125, 0], concM); B(g, [len, 0.25, 1.8], 0, [0, -DEP / 2 + 0.125, 0], concD); return g; }
  function uBeam(len, w) {
    const g = new THREE.Group(); B(g, [len, 0.3, w], 0, [0, -DEP / 2 + 0.15, 0], concD);
    B(g, [len, DEP, 0.3], 0, [0, 0, w / 2 - 0.15], concM); B(g, [len, DEP, 0.3], 0, [0, 0, -w / 2 + 0.15], concM);
    B(g, [0.3, DEP, w], 0, [len / 2 - 0.15, 0, 0], concM); B(g, [0.3, DEP, w], 0, [-len / 2 + 0.15, 0, 0], concM);
    const wat = B(g, [len - 0.6, 1.5, w - 0.6], 0, [0, -0.2, 0], waterM); wat.visible = false; g.userData.water = wat; return g;
  }
  function truss(len) {
    const g = new THREE.Group();
    for (const y of [-0.9, 0.9]) for (const z of [-0.75, 0.75]) B(g, [len, 0.3, 0.3], 0, [0, y, z], steelM);
    const n = Math.round(len / 2); const dl = Math.hypot(len / n, 1.8), ang = Math.atan2(1.8, len / n);
    for (let k = 0; k < n; k++) for (const z of [-0.75, 0.75]) { const d = B(g, [dl, 0.2, 0.2], 0, [-len / 2 + (k + 0.5) * len / n, 0, z], steelM); d.rotation.z = k % 2 ? ang : -ang; }
    B(g, [len, 0.12, 1.5], 0, [0, 0.98, 0], concD);
    return g;
  }
  const stack = new THREE.Group(); scene.add(stack);
  const LEN = [22, 20, 18, 21, 25, 16, 18], TYPE = ['I', 'I', 'U', 'T', 'P', 'U', 'T'], SH = [3, -4, 5, -3, 6, -4, 4];
  const pieces = [];
  for (let k = 0; k < 7; k++) {
    const a = 0.3 + k * 0.92, len = LEN[k];
    const g = TYPE[k] === 'I' ? iBeam(len) : TYPE[k] === 'T' ? truss(len) : uBeam(len, TYPE[k] === 'P' ? 3.4 : 2.6);
    const dir = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), side = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const c = dir.clone().multiplyScalar(SH[k]).add(side.clone().multiplyScalar(k % 2 ? 1.2 : -1.2)); c.y = 0.6 + DEP / 2 + k * DEP;
    g.position.copy(c); g.rotation.y = a; g.userData.home = c.clone(); g.userData.dir = dir; stack.add(g); pieces.push(g);
  }
  // plinths under the first beam
  for (const s of [-8, 8]) kit.box(scene, [2.4, 0.6, 2.4], 0x9a958a, [pieces[0].position.x + Math.cos(0.3) * s, 0, pieces[0].position.z - Math.sin(0.3) * s]);
  const pool = pieces[4];
  // granite counterweight on the top piece
  const gr = new THREE.Group(); stack.add(gr);
  B(gr, [2.8, 2.1, 2.3], 0, [0, 1.05, 0], graniteM);
  for (let k = 0; k < 14; k++) B(gr, [0.3, 0.3, 0.05], 0, [-1.2 + r0() * 2.4, 0.3 + r0() * 1.5, 1.16], kit.mat(k % 2 ? 0x6e675e : 0xc4bcb0));
  const top = pieces[6]; const grHome = top.position.clone().add(top.userData.dir.clone().multiplyScalar(LEN[6] / 2 - 2.5)); grHome.y += 1.0;
  gr.position.copy(grHome); gr.rotation.y = top.rotation.y;
  // glass rooms tucked into the gaps
  const glass = new THREE.Group(); stack.add(glass);
  for (let k = 1; k < 7; k++) {
    const p = pieces[k]; const gl = new THREE.Mesh(new THREE.BoxGeometry(9, DEP - 0.05, 1.7), glassM);
    gl.position.copy(p.position); gl.position.y -= DEP; gl.rotation.y = p.rotation.y; glass.add(gl);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.1, 1.8), kit.mat(0x333333)); fr.position.copy(gl.position); fr.position.y -= DEP / 2 - 0.05; fr.rotation.y = p.rotation.y; glass.add(fr);
  }
  { const gl = new THREE.Mesh(new THREE.BoxGeometry(12, DEP + 0.6, 6), glassM); gl.position.set(0, 0.25 + (DEP + 0.6) / 2, 0); glass.add(gl); }
  const lampM = new THREE.MeshBasicMaterial({ color: 0xffd890 });
  const lamps = []; for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 0.5), lampM); l.position.copy(pieces[k + 1].position); l.position.y -= DEP / 2 + 0.06; l.rotation.y = pieces[k + 1].rotation.y; glass.add(l); lamps.push(l); }

  // ---------------- the conventional frame house ----------------
  const frame = new THREE.Group(); scene.add(frame);
  const colM = kit.mat(0xd8d4cc), wallM = kit.mat(0xece6da);
  const cols = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const c = B(frame, [0.6, 7, 0.6], 0, [-9 + i * 6, 3.5, -9 + j * 6], colM); cols.push(c); }
  B(frame, [20, 0.5, 20], 0, [0, 3.6, 0], colM); B(frame, [20, 0.5, 20], 0, [0, 7.2, 0], colM);
  B(frame, [20, 7, 0.3], 0, [0, 3.6, -10], wallM); B(frame, [0.3, 7, 20], 0, [10, 3.6, 0], wallM);
  const colRed = kit.mat(0xe03a2a);

  // ---------------- crane ----------------
  const crane = new THREE.Group(); scene.add(crane); crane.position.set(-30, 0, -26);
  const yel = kit.mat(0xf2c230);
  B(crane, [1.6, 42, 1.6], 0, [0, 21, 0], yel); B(crane, [6, 1, 6], 0, [0, 0.5, 0], concD);
  const jib = new THREE.Group(); jib.position.y = 42; crane.add(jib);
  B(jib, [60, 1.2, 1.2], 0, [20, 0, 0], yel); B(jib, [5, 3, 3], 0, [-8, -1, 0], concD); B(jib, [2.6, 2.6, 2.6], 0, [0, 1.8, 0], kit.mat(0x3a3a3a));
  const trolley = new THREE.Group(); jib.add(trolley); B(trolley, [1.6, 0.6, 1.6], 0, [0, -0.9, 0], kit.mat(0x333333));
  const cable = B(trolley, [0.12, 1, 0.12], 0, [0, -0.5, 0], kit.mat(0x222222));
  const cones = new THREE.Group(); scene.add(cones);
  for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1, 10), kit.mat(0xff6a1a)); c.position.set(-18 + k * 5, 0.75, 22 + (k % 2) * 2); cones.add(c); }

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblFrame = L('COLUMNS + WALLS', [0, 12, 0], 2.6);
  const lblBlock = L('BLOCKED VIEW', [-12, 6, 2], 2.0, { color: '#ff6a5a' });
  const lblSticks = L('BRIDGE + CANAL BEAMS', [0, 24, 0], 2.8, { color: '#ffd84a' });
  const nums = pieces.map((p, k) => L(String(k + 1), [p.position.x, p.position.y + 2.6, p.position.z], 3.6, { color: '#ffd84a' }));
  const lbl7 = L('7 PIECES', [0, 25, 0], 4.2);
  const lblTip = L('TIPPING!', [0, 23, 0], 3.6, { color: '#ff6a5a' });
  const lbl20 = L('20 TONS', [grHome.x, grHome.y + 7.5, grHome.z], 3.4, { color: '#ffd84a' });
  const lblGran = L('GRANITE', [grHome.x, grHome.y + 4.6, grHome.z], 2.0);
  const lblDays = [1, 2, 3, 4, 5, 6, 7].map(d => L('DAY ' + d, [0, 30, 0], 5, { color: '#ffd84a' }));
  const lblYear = L('1 YEAR OF MATHS', [0, 30, 0], 4.4);
  const lblPool = L('25 M POOL', [pool.position.x, pool.position.y + 6, pool.position.z], 3.0, { color: '#8ad8ff' });
  const lblGlass = L('ROOMS = GAPS', [0, 24, 0], 3.0);
  const lblName = L('HEMEROSCOPIUM', [0, 27, 0], 3.6);
  const lblMean = L('"WHERE THE SUN SETS"', [0, 23, 0], 2.4, { color: '#ffd84a' });
  const lbl2008 = L('2008', [0, 25, 0], 5);
  const title = L('HEMEROSCOPIUM HOUSE', [0, 29, 0], 3.4);
  const sub = L('LAS ROZAS, MADRID · 2008', [0, 25.5, 0], 2.0, { color: '#ffd84a' });

  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const gBub = kit.bubble(scene, 'Any second now...', [0, 0, 0], 1.1); gBub.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  const dropT = k => T0(iTrick) + 0.3 + k * ((T0(iSeven) - T0(iTrick)) * 0.85 / 7);
  const craneT = k => T0(iCrane) + 0.2 + k * (D(iCrane) * 0.88 / 8);
  on(t => {
    const teaser = t < T0(iNorm) - 0.15;
    const built = teaser || t >= T0(iTrick);
    const golden = teaser ? 0.6 : t >= T0(iName) ? 0.35 + prog(t, T0(iName), D(iName) + D(iSun)) * 0.6 : 0;
    setGolden(golden);
    sun.position.y = teaser ? 60 : t >= T0(iName) ? lerp(200, 40, prog(t, T0(iName), D(iName) + D(iSun), ease.inOut)) : 260;
    sun.material.color.setHex(golden > 0.6 ? 0xff9a50 : 0xffd070);

    // frame house
    frame.visible = !teaser && t < T0(iTrick) + 0.5;
    if (frame.visible) {
      const k = t < T0(iNorm) + 1.2 ? prog(t, T0(iNorm), 1.2, ease.out) : t > T0(iTrick) ? 1 - prog(t, T0(iTrick), 0.5) : 1;
      frame.scale.set(1, Math.max(0.01, k), 1);
      const red = t >= T0(iProb) && t < T0(iTrick) && Math.floor((t - T0(iProb)) * 4) % 2 === 0;
      cols.forEach(c => (c.material = red ? colRed : colM));
    }
    show(lblFrame, t, T0(iNorm) + 0.6, T0(iProb));
    show(lblBlock, t, T0(iCols) + 0.4, T0(iTrick));

    // pieces
    const craneOn = t >= T0(iBuild) && t < T0(iFun);
    pieces.forEach((p, k) => {
      const h = p.userData.home;
      let y = h.y, v = built;
      if (!teaser && t >= T0(iTrick) && t < T0(iSeven)) { const q = prog(t, dropT(k), 0.55, ease.in); y = h.y + 24 * (1 - q); v = t >= dropT(k) - 0.05; }
      if (craneOn) { v = t >= craneT(k); const q = prog(t, craneT(k), D(iCrane) * 0.88 / 8 * 0.85, ease.inOut); y = h.y + 26 * (1 - q); }
      p.visible = v; p.position.y = y;
      p.traverse(o => { if (o.isMesh && o.userData.base === undefined) o.userData.base = o.material; });
      const lit = t >= T0(iSeven) && t < T0(iTip) && Math.abs(t - (T0(iSeven) + 0.2 + k * D(iSeven) * 0.8 / 7)) < 0.35;
      p.traverse(o => { if (o.isMesh && o !== p.userData.water) o.material = lit ? hl : o.userData.base; });
    });
    nums.forEach((l, k) => show(l, t, T0(iSeven) + 0.2 + k * D(iSeven) * 0.8 / 7, T0(iTip)));
    show(lbl7, t, T0(iSeven) + D(iSeven) * 0.8, T0(iTip));
    // wobble when there is no counterweight
    let wob = 0;
    if (t >= T0(iTip) && t < T0(iGran) + 2.2) { const amp = prog(t, T0(iTip), 0.8) * (1 - prog(t, T0(iGran) + 0.7, 1.4)); wob = Math.sin((t - T0(iTip)) * 7) * 0.07 * amp; }
    stack.rotation.z = wob; stack.rotation.x = wob * 0.5;
    show(lblTip, t, T0(iTip) + 0.3, T0(iGran));
    // granite
    gr.visible = teaser || (t >= T0(iGran) && !(craneOn && t < craneT(7)));
    if (!teaser && t >= T0(iGran) && t < T0(iBuild)) gr.position.y = grHome.y + 30 * (1 - prog(t, T0(iGran) + 0.2, 0.6, ease.in));
    else if (craneOn) gr.position.y = grHome.y + 26 * (1 - prog(t, craneT(7), D(iCrane) * 0.088, ease.inOut));
    else gr.position.y = grHome.y;
    show(lbl20, t, T0(iGran) + 0.8, T0(iBuild)); show(lblGran, t, T0(iGran) + 1.2, T0(iBuild));
    // crane
    crane.visible = craneOn || (t >= T0(iFroze) && t < T0(iGus));
    cones.visible = crane.visible;
    if (craneOn) {
      const k = Math.min(7, Math.max(0, Math.floor((t - T0(iCrane) - 0.2) / (D(iCrane) * 0.88 / 8))));
      const tgt = k < 7 ? pieces[k].position : gr.position; const tx = t < T0(iCrane) ? pieces[0].position : tgt;
      const dx = tx.x - crane.position.x, dz = tx.z - crane.position.z;
      jib.rotation.y = Math.atan2(-dz, dx); trolley.position.x = Math.hypot(dx, dz);
      const len = Math.max(1, 42 - 1.2 - (tx.y + 1.2)); cable.scale.y = len; cable.position.y = -0.9 - len / 2;
    } else if (crane.visible) { jib.rotation.y = 0.6; trolley.position.x = 28; cable.scale.y = 20; cable.position.y = -10.9; }
    lblDays.forEach((l, d) => show(l, t, craneT(d), d < 6 ? craneT(d + 1) : T0(iFun)));
    show(lblYear, t, T0(iCrane) - 0.05 > T0(iBuild) ? T0(iBuild) + 0.4 : T0(iBuild), T0(iCrane) + 0.1);
    // water
    const fill = teaser || t >= T0(iPool) + 0.4;
    pool.userData.water.visible = fill;
    if (fill) pool.userData.water.scale.y = teaser ? 1 : Math.max(0.02, prog(t, T0(iPool) + 0.4, 2.0, ease.out));
    gPool.visible = teaser || t >= T0(iPool) + 0.4;
    show(lblPool, t, T0(iPool) + 1.4, T0(iGlass));
    // glass
    glass.visible = teaser || t >= T0(iGlass) + 0.3;
    if (glass.visible && !teaser) glass.scale.set(1, Math.max(0.01, prog(t, T0(iGlass) + 0.3, 1.0, ease.out)), 1);
    else glass.scale.set(1, 1, 1);
    lamps.forEach(l => (l.visible = golden > 0.55));
    show(lblGlass, t, T0(iGlass) + 1.0, T0(iName));
    show(lblName, t, T0(iName) + 0.2, T0(iSun)); show(lblMean, t, T0(iName) + 1.0, T0(iSun));
    show(lbl2008, t, T0(iFroze) + 0.3, T0(iGus));
    show(title, t, T0(iOut) + 0.3, 1e9); show(sub, t, T0(iOut) + 1.0, 1e9);
    if (teaser) { show(title, t, 0.4, T0(iNorm)); }

    // Gus lands on the granite
    gus.visible = t >= T0(iGus) - 0.1;
    if (gus.visible) {
      const q = prog(t, T0(iGus), 1.4, ease.out);
      const gp = new THREE.Vector3(grHome.x, grHome.y + 2.1, grHome.z);
      gus.position.set(gp.x + (1 - q) * 14, gp.y + (1 - q) * 9, gp.z + (1 - q) * 6);
      gus.rotation.y = -1.2 + q * 0.6;
      gus.userData.flap(t, q < 0.98);
      if (t >= T0(iOut)) { gus.position.copy(gp); gus.userData.flap(t, false); }
    }
    vis(gBub, t, T0(iGus) + 1.6, T0(iOut));
    if (gBub.visible) gBub.position.set(grHome.x, grHome.y + 4.2, grHome.z);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const G = grHome;
  orb(0, [0, 0, 0], 40, 28, 26, 12, 3.0, 0.3, 14);
  orb(T0(iNorm), [0, 0, 0], 34, 25, 12, 20, -0.6, 1.8, 6);
  dir.follow(T0(iProb), (t, u) => ({ pos: [lerp(32, 8, u), lerp(18, 7, u), lerp(26, 12, u)], look: [0, 4, 0] }));
  dir.follow(T0(iCols), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(5, -1, k), 2.2, 0], look: [-60, 4, lerp(-14, 14, k)] }; });
  orb(T0(iTrick), [0, 0, 0], 40, 30, 26, 16, 1.8, 0.0, 10);
  orb(T0(iSticks), [0, 0, 0], 40, 30, 22, 12, -1.2, 1.4, 12);
  orb(T0(iSeven), [0, 0, 0], 40, 32, 10, 24, 1.2, 3.0, 12);
  dir.follow(T0(iTip), (t, u) => { const a = lerp(-0.6, 0.7, ease.inOut(u)); return { pos: [Math.sin(a) * 34, 9, Math.cos(a) * 34], look: [0, 11, 0] }; });
  dir.follow(T0(iGran), (t, u) => { const a = lerp(2.8, 0.4, ease.inOut(u)); return { pos: [G.x + Math.sin(a) * 19, G.y + lerp(10, 4, u), G.z + Math.cos(a) * 19], look: [G.x, G.y + 1, G.z] }; });
  orb(T0(iBuild), [0, 0, 0], 70, 55, 30, 24, 0.4, -0.6, 14);
  orb(T0(iCrane), [-8, 0, -8], 58, 46, 24, 30, -0.3, 1.5, 17);
  orb(T0(iFun), [0, 0, 0], 40, 34, 26, 20, 1.6, 2.4, 12);
  dir.follow(T0(iPool), (t, u) => { const P = pool.position; const a = lerp(0.3, 1.9, ease.inOut(u)); return { pos: [P.x + Math.sin(a) * 24, P.y + lerp(14, 9, u), P.z + Math.cos(a) * 24], look: [P.x, P.y + 1, P.z] }; });
  orb(T0(iGlass), [0, 0, 0], 42, 32, 8, 16, -1.0, 0.7, 9);
  orb(T0(iName), [0, 0, 0], 38, 28, 8, 16, -2.8, -0.9, 15);
  dir.follow(T0(iSun), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(50, 34, k), lerp(5, 12, k), lerp(-10, 22, k)], look: [-200, 30, lerp(-20, -40, k)] }; });
  orb(T0(iFin), [0, 0, 0], 70, 50, 40, 20, 0.2, -1.0, 12);
  orb(T0(iFroze), [-10, 0, -10], 72, 56, 18, 30, 1.0, -0.5, 18);
  dir.follow(T0(iGus), (t, u) => { const a = lerp(-0.4, 1.3, ease.inOut(u)); return { pos: [G.x + Math.sin(a) * 11, G.y + lerp(6, 3.5, u), G.z + Math.cos(a) * 11], look: [G.x, G.y + 2.4, G.z] }; });
  orb(T0(iOut), [0, 0, 0], 44, 32, 12, 22, -2.9, -0.6, 16, { ease: ease.inOut, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let k = 0; k < 7; k++) { sfx.push({ t: dropT(k) + 0.5, type: 'thud' }); sfx.push({ t: craneT(k) + 0.4, type: 'pop' }); }
  [T0(iNorm) + 0.6, T0(iCols) + 0.4, T0(iSeven) + D(iSeven) * 0.8, T0(iTip) + 0.3, T0(iGran) + 0.8, T0(iPool) + 1.4, T0(iGlass) + 1.0, T0(iName) + 0.2, T0(iFroze) + 0.3, T0(iOut) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(iProb) + 0.1, type: 'thud' }); sfx.push({ t: T0(iTrick) + 0.2, type: 'ding' }); sfx.push({ t: T0(iGran) + 0.8, type: 'thud' }); sfx.push({ t: T0(iFun) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

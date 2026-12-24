// Oriental Pearl Tower (Shanghai) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // a 468 m tower needs wide shots: push the house fog out for this scene only
  if (scene.fog) { scene.fog.near = 900; scene.fog.far = 2600; }

  // ---------------- dimensions (metres) ----------------
  const H1 = 90, R1 = 25, H2 = 272, R2 = 22.5, H3 = 343, R3 = 7, TOPF = 351, HT = 468;
  const RZ0 = 110, RZ1 = 520;                        // river between these z

  // ---------------- world: Lujiazui riverbank ----------------
  const cvTex = (w, h, draw, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rx, ry); tx.anisotropy = 4; return tx; };
  const ground = kit.plane(scene, [5000, 5000], 0xcfcabf, [0, 0, 0]);
  ground.material = new THREE.MeshStandardMaterial({ roughness: 0.95, map: cvTex(64, 64, g => { g.fillStyle = '#cfcabf'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b8b2a6'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 0, 3, 64); g.fillStyle = '#dcd7cc'; g.fillRect(20, 20, 24, 24); }, 400, 400) });
  kit.water(scene, [5000, RZ1 - RZ0], [0, 0.05, (RZ0 + RZ1) / 2]);
  const lawn = kit.plane(scene, [420, 160], 0x8fbf63, [0, 0.15, 20]);
  { const rG = rng(99); lawn.material = new THREE.MeshStandardMaterial({ roughness: 0.95, map: cvTex(128, 128, g => { g.fillStyle = '#8fbf63'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7cad52'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 16); for (let n = 0; n < 260; n++) { g.fillStyle = rG() < 0.5 ? '#a6cf7a' : '#6a9a45'; g.fillRect(rG() * 128, rG() * 128, 2, 2); } }, 30, 12) }); }
  kit.box(scene, [5000, 0.3, 10], 0xe2ddd2, [0, 0, RZ0 - 5]);
  kit.city(scene, [-1400, -1400, 1400, -220], { seed: 71, minH: 30, maxH: 180, cell: 60, fill: 0.7 });
  kit.city(scene, [-1400, -220, -300, RZ0 - 20], { seed: 72, minH: 25, maxH: 140, cell: 60, fill: 0.7 });
  kit.city(scene, [300, -220, 1400, RZ0 - 20], { seed: 73, minH: 25, maxH: 140, cell: 60, fill: 0.7 });
  // the Bund across the river: row of old stone buildings with domes
  const rB = rng(9);
  for (let x = -900; x < 900; x += 34) { const h = 22 + rB() * 20; kit.box(scene, [30, h, 26], [0xd8c8a8, 0xc9b896, 0xe0d4bc, 0xb9a888][Math.floor(rB() * 4)], [x, 0, RZ1 + 25]); if (rB() < 0.3) { const d = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7f9a8a)); d.position.set(x, h, RZ1 + 25); scene.add(d); } }
  kit.city(scene, [-1400, RZ1 + 60, 1400, 1600], { seed: 74, minH: 20, maxH: 90, cell: 60, fill: 0.6 });
  const boats = [];
  for (let n = 0; n < 9; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [26, 4, 8], [0x8a5a3a, 0x3a5a7a, 0xe0e0e0][n % 3], [0, 0, 0]); kit.box(g, [10, 4, 6], 0xf4f1ea, [-3, 4, 0]); boats.push({ g, x0: n * 230, v: (n % 2 ? 1 : -1) * (6 + n % 3 * 2), z: RZ0 + 60 + (n * 47) % 300 }); }
  const rT = rng(12);
  for (let n = 0; n < 60; n++) { const x = -200 + rT() * 400, z = -50 + rT() * 140; if (Math.hypot(x, z) < 70 || (x > -170 && x < -60 && z > 30 && z < 90)) continue; kit.tree(scene, [x, 0, z], 4 + rT() * 2); }
  const crowd = kit.crowd(scene, 40, [-60, 70, 60, 95], 0, 5);
  crowd.forEach(p => p.scale.setScalar(2.2));
  const client = kit.person(scene, [30, 0, 90], 3);
  const cBub = kit.bubble(scene, 'Make it iconic!', [30, 6.6, 90], 4); cBub.visible = false;

  // ---------------- materials ----------------
  const pearlTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#f08ab8'); gr.addColorStop(0.5, '#c8326f'); gr.addColorStop(1, '#8e2450'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = 'rgba(255,235,245,0.55)'; g.lineWidth = 1.6;
    for (let i = 0; i <= 256; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); }
    for (let j = 0; j <= 128; j += 8) { g.beginPath(); g.moveTo(0, j); g.lineTo(256, j); g.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  })();
  const pearlMat = new THREE.MeshStandardMaterial({ map: pearlTex, roughness: 0.25, metalness: 0.35 });
  const smallMat = new THREE.MeshStandardMaterial({ map: pearlTex, roughness: 0.3, metalness: 0.3 });
  const colTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e8e2da'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#b9b0a6'; for (let j = 0; j < 256; j += 16) g.fillRect(0, j, 64, 2); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 20); return tx; })();
  const colMat = new THREE.MeshStandardMaterial({ map: colTex, roughness: 0.7 });

  // ---------------- tower parts ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const cols = [];
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 1, 20), colMat); m.geometry.translate(0, 0.5, 0); m.position.set(Math.cos(a) * 8, 0, Math.sin(a) * 8); m.scale.y = 300; m.castShadow = true; tower.add(m); cols.push(m); }
  const legs = [];
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + Math.PI / 3; const m = kit.rod(tower, [Math.cos(a) * 48, 0, Math.sin(a) * 48], [Math.cos(a) * 12, H1 - R1 * 0.7, Math.sin(a) * 12], 3.2, 0xe8e2da, { shadow: true }); legs.push(m); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 8, 47, 16), colMat); cap.position.set(0, 313.5, 0); tower.add(cap);
  // eleven spheres
  const sph = [];
  const addS = (y, r, mat, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), mat); m.castShadow = true; scene.add(m); sph.push({ m, y, r, x, z }); return m; };
  const big1 = addS(H1, R1, pearlMat), big2 = addS(H2, R2, pearlMat), space = addS(H3, R3, pearlMat);
  for (let k = 0; k < 5; k++) addS(140 + k * 22, 5.5, smallMat);
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + Math.PI / 3; addS(16, 6, smallMat, Math.cos(a) * 42, Math.sin(a) * 42); }
  sph.forEach((s, i) => (s.k = i));
  const order = [8, 9, 10, 0, 3, 4, 5, 6, 7, 1, 2];                 // drop order: base, big1, middles, big2, space
  // antenna
  const ant = new THREE.Group(); ant.position.set(0, TOPF - 1, 0); scene.add(ant);
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.6, 1, 10), kit.mat(0xd9d9d9, { metalness: 0.5, roughness: 0.3 })); antRod.geometry.translate(0, 0.5, 0); ant.add(antRod);
  for (let k = 1; k < 8; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.2 - k * 0.2, 0.25, 6, 16), kit.mat(0xb0b0b0)); r.rotation.x = Math.PI / 2; r.position.y = k / 8; r.scale.set(1, 1, 1); r.userData.f = k / 8; ant.add(r); }
  // the plain mast (S1-S7)
  const mast = new THREE.Group(); scene.add(mast);
  const MH = 380, MW = 5;
  for (const [x, z] of [[-MW, -MW], [MW, -MW], [MW, MW], [-MW, MW]]) kit.rod(mast, [x, 0, z], [x * 0.35, MH, z * 0.35], 0.7, 0xc8442e);
  for (let y = 0; y < MH - 12; y += 12) { const w0 = MW * (1 - 0.65 * y / MH), w1 = MW * (1 - 0.65 * (y + 12) / MH); for (const [ax, az, bx, bz] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) kit.rod(mast, [ax * w0, y, az * w0], [bx * w1, y + 12, bz * w1], 0.3, 0xf4f1ea); }
  for (let k = 0; k < 6; k++) kit.box(mast, [3, 2, 3], 0x9a9a9a, [(k % 2 ? 1 : -1) * 4, 200 + k * 25, 0], { center: true });
  const copies = [];
  for (const [x, z] of [[-420, -260], [-200, -520], [260, -440], [480, -180], [-560, -40], [80, -700]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [10, 300, 10], 0xc8442e, [0, 0, 0]); kit.box(g, [4, 60, 4], 0xf4f1ea, [0, 300, 0]); g.visible = false; copies.push(g); }
  const zzz = kit.label(scene, 'Zzz', [60, 380, 20], 60); zzz.visible = false;
  const thread = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.5, 0xffffff); thread.visible = false;
  const lbl11 = kit.label(scene, '11 SPHERES', [0, 130, 40], 44, { color: '#ffd84a' }); lbl11.visible = false;
  const warn = kit.label(scene, 'TOO HEAVY!', [0, 165, 30], 30, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const lbl3 = kit.label(scene, '3 COLUMNS', [0, 400, 20], 34, { color: '#ffd84a' }); lbl3.visible = false;
  const lbl9 = kit.label(scene, '9 m', [26, 190, 20], 22); lbl9.visible = false;
  const lbl50 = kit.label(scene, '50 m', [0, H1 + R1 + 18, 26], 22); lbl50.visible = false;
  const lbl45 = kit.label(scene, '45 m', [0, H2 + R2 + 16, 24], 22); lbl45.visible = false;
  const dim50 = kit.rod(scene, [-R1, H1, R1 + 2], [R1, H1, R1 + 2], 0.8, 0xffffff), dim45 = kit.rod(scene, [-R2, H2, R2 + 2], [R2, H2, R2 + 2], 0.8, 0xffffff);
  dim50.visible = dim45.visible = false;
  // jury table with 12 models + jade plate (on the lawn west of the tower)
  const JT = new THREE.Vector3(-115, 0, 60);
  const jury = new THREE.Group(); jury.position.copy(JT); scene.add(jury); jury.visible = false;
  kit.box(jury, [56, 1.2, 20], 0x7a5236, [0, 6, 0]);
  for (const [x, z] of [[-26, -8], [26, -8], [-26, 8], [26, 8]]) kit.box(jury, [1.2, 6, 1.2], 0x5e3f2a, [x, 0, z]);
  const models = [], rM = rng(3);
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); g.position.set(-23 + (n % 6) * 9.2, 7.2, n < 6 ? -4 : 4); jury.add(g);
    const kind = n === 7 ? 'pearl' : ['box', 'cyl', 'cone', 'twin', 'disc'][n % 5];
    if (kind === 'pearl') { kit.rod(g, [0, 0, 0], [0, 12, 0], 0.4, 0xe8e2da); for (const [y, r] of [[3, 1.5], [9, 1.3], [11.6, 0.6], [6, 0.5]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), pearlMat); s.position.y = y; g.add(s); } }
    else if (kind === 'box') kit.box(g, [3, 8 + rM() * 4, 3], 0x9aa7b4, [0, 0, 0]);
    else if (kind === 'cyl') { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 10, 12), kit.mat(0xa8b8a0)); m.position.y = 5; g.add(m); }
    else if (kind === 'cone') { const m = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 4), kit.mat(0xb8a0a0)); m.position.y = 6; g.add(m); }
    else if (kind === 'twin') { kit.box(g, [1.4, 11, 1.4], 0xa0a8b8, [-1.2, 0, 0]); kit.box(g, [1.4, 9, 1.4], 0xa0a8b8, [1.2, 0, 0]); }
    else { kit.rod(g, [0, 0, 0], [0, 9, 0], 0.35, 0xcccccc); const m = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.8, 18), kit.mat(0xc8c0a0)); m.position.y = 9; g.add(m); }
    models.push({ g, pearl: kind === 'pearl' });
  }
  const lbl12 = kit.label(scene, '12 DESIGNS', [JT.x, 32, JT.z], 9, { color: '#ffd84a' }); lbl12.visible = false;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(9, 8, 1, 32), kit.mat(0x3f9a6a, { roughness: 0.25, metalness: 0.2 })); plate.position.set(JT.x + 38, 7.5, JT.z); scene.add(plate); plate.visible = false;
  const pearls = [], rP = rng(21);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rP() * 1.1, 14, 10), kit.mat(0xfaf3ee, { roughness: 0.2, metalness: 0.2 })); scene.add(m); m.visible = false; pearls.push({ m, x: (rP() - 0.5) * 12, z: (rP() - 0.5) * 12, d: rP() * 1.5, h: 10 + rP() * 18 }); }
  const lblWin = kit.label(scene, 'WINNER', [JT.x + 10, 38, JT.z], 11, { color: '#ffd84a' }); lblWin.visible = false;
  const lblPoem = kit.label(scene, 'PEARLS ON A JADE PLATE', [JT.x + 38, 26, JT.z], 5); lblPoem.visible = false;
  const dimH = kit.rod(scene, [70, 0, 40], [70, HT, 40], 1.2, 0xffffff); dimH.visible = false;
  const lbl468 = kit.label(scene, '468 m', [110, HT * 0.62, 40], 34); lbl468.visible = false;
  // glass floor ring inside the upper sphere (x-ray)
  const deck = new THREE.Group(); deck.position.set(0, H2 - 6, 0); scene.add(deck); deck.visible = false;
  const glassRing = new THREE.Mesh(new THREE.RingGeometry(10, 20, 48), new THREE.MeshStandardMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); glassRing.rotation.x = -Math.PI / 2; deck.add(glassRing);
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2; const p = kit.person(deck, [Math.cos(a) * 15, 0, Math.sin(a) * 15], 1.4); }
  const lblGlass = kit.label(scene, 'GLASS FLOOR', [0, H2 + 30, 20], 9, { color: '#9fd6ff' }); lblGlass.visible = false;
  // finale
  const trophy = new THREE.Group(); scene.add(trophy); trophy.visible = false; trophy.scale.setScalar(2.4);
  { const cup = new THREE.Mesh(new THREE.CylinderGeometry(16, 6, 22, 24, 1, true), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3, side: THREE.DoubleSide })); cup.position.y = 18; trophy.add(cup); kit.box(trophy, [4, 8, 4], 0xffcc33, [0, 0, 0]); kit.box(trophy, [16, 3, 16], 0xc99a2a, [0, -3, 0]); }
  const lblTall = kit.label(scene, 'TALLEST IN CHINA', [0, 130, 30], 44, { color: '#ffd84a' }); lblTall.visible = false;
  const lbl13 = kit.label(scene, '13 YEARS', [0, 70, 30], 40); lbl13.visible = false;
  const CL = [0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a, 0xf28a2f, 0x8e44ad];
  const confetti = [], rCf = rng(77);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [5, 5, 0.4], CL[n % 6], [0, 0, 0], { center: true }); confetti.push({ m, x: -120 + rCf() * 240, z: -30 + rCf() * 60, y0: HT + 140 + rCf() * 60, ph: rCf() * 6, v: 22 + rCf() * 14 }); m.visible = false; }
  const title = kit.label(scene, 'ORIENTAL PEARL TOWER', [0, 150, 30], 46); title.visible = false;
  const sub = kit.label(scene, 'Shanghai · 1994', [0, 105, 30], 24); sub.visible = false;

  // Gus on the space sphere
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const GS = new THREE.Vector3(0, H3 + R3 * Math.cos(0.55) - 0.1, R3 * Math.sin(0.55));
  const egg = kit.bubble(scene, 'Any minute now...', [GS.x, GS.y + 3.2, GS.z], 2.2); egg.visible = false;
  const next = kit.bubble(scene, 'Next?', [GS.x, GS.y + 3.2, GS.z], 2.4); next.visible = false;

  // foreground props around the plaza (parallax for low shots)
  { const rq = rng(808); for (let n = 0; n < 90; n++) { const a = rq() * Math.PI * 2, r = 55 + rq() * 140, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > RZ0 - 12 || Math.hypot(x - JT.x, z - JT.z) < 45) continue; if (n % 3) kit.tree(scene, [x, 0, z], 2.5 + rq() * 2); else { kit.rod(scene, [x, 0, z], [x, 9, z], 0.25, 0x555555); kit.box(scene, [1.6, 3, 0.1], [0xe6392f, 0xf2c230, 0x2f6fe6][n % 3], [x + 0.8, 6, z]); } } }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    boats.forEach(b => { const x = -1200 + (((b.x0 + b.v * t) % 2400) + 2400) % 2400; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    crowd.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.2; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // S1 mast; S3 copies; S5 spheres thread on; S6 wobble; S8 columns replace mast
    const mk = t < T0(1) ? 0 : prog(t, T0(1) + 0.1, D(1) * 0.7, ease.out);
    const colK = prog(t, T0(8) + 0.3, D(8) * 0.6, ease.out);
    mast.visible = mk > 0.001 && colK < 0.98; mast.scale.y = Math.max(0.001, mk);
    copies.forEach((c, n) => show(c, t, T0(3) + 0.4 + n * 0.25, T0(4) + 0.3));
    show(zzz, t, T0(3) + 2.2, T0(4));
    const wob = t >= T0(6) && t < T0(8) + 0.4 ? Math.sin((t - T0(6)) * 4) * 0.035 * prog(t, T0(6) + 0.3, 1) : 0;
    mast.rotation.z = wob;
    const tS = T0(5) + 0.3, dS = D(5) * 0.75 / 11;
    order.forEach((i, n) => {
      const s = sph[i], t0 = tS + n * dS, k = prog(t, t0, 0.6, ease.out);
      s.m.visible = t >= t0;
      const y = lerp(HT + 120, s.y, k);
      // wobble with the mast before the columns arrive
      const sway = Math.sin(wob) * y;
      s.m.position.set(s.x - sway, y, s.z);
    });
    thread.visible = t >= T0(5) && t < T0(6); if (thread.visible) { thread.position.set(0, 0, 0); thread.scale.set(1, HT + 120, 1); }
    show(lbl11, t, at(/^11|eleven/, T0(5)) ?? T0(5) + 3, T0(6));
    show(warn, t, T0(6) + 1.2, T0(7));
    cols.forEach(c => { c.visible = colK > 0.001; c.scale.y = Math.max(0.001, 300 * colK); });
    legs.forEach(l => (l.visible = colK >= 1));
    cap.visible = colK >= 1;
    show(lbl3, t, at(/^three|^3/, T0(8)) ?? T0(8) + 1.5, T0(9));
    show(lbl9, t, at(/^nine|^9/, T0(8)) ?? T0(8) + 2.5, T0(9));
    kit.growRod(dim50, t >= T0(9) + 0.6 && t < T0(10) ? prog(t, T0(9) + 0.6, 0.6) : 0);
    kit.growRod(dim45, t >= T0(9) + 2.6 && t < T0(10) ? prog(t, T0(9) + 2.6, 0.6) : 0);
    show(lbl50, t, at(/^50|fifty/, T0(9)) ?? T0(9) + 1, T0(10));
    show(lbl45, t, at(/^45|forty/, T0(9)) ?? T0(9) + 3, T0(10));

    // S10 jury table; S11 jade plate
    jury.visible = t >= T0(10) && t < T0(12);
    models.forEach((m, n) => { const k = prog(t, T0(10) + 0.4 + n * 0.12, 0.4, ease.back); m.g.scale.setScalar(Math.max(0.01, k)); m.g.position.y = 7.2 + (m.pearl && t > T0(11) + 3 ? Math.abs(Math.sin(t * 6)) * 1.5 : 0); });
    show(lbl12, t, at(/^12|twelve/, T0(10)) ?? T0(10) + 1.5, T0(11));
    show(plate, t, T0(11) + 0.3, T0(12));
    pearls.forEach(p => { const tt = t - (T0(11) + 0.8 + p.d); p.m.visible = tt > 0 && t < T0(12); if (p.m.visible) { const b = Math.abs(Math.cos(tt * 3)) * p.h * Math.exp(-tt * 0.8); p.m.position.set(plate.position.x + p.x * 0.6, 8.5 + b, plate.position.z + p.z * 0.6); } });
    show(lblPoem, t, at(/^jade/, T0(11)) ?? T0(11) + 3, T0(12));
    show(lblWin, t, at(/^wins/, T0(11)) ?? T0(11) + 5, T0(12));

    // S13 antenna
    const ak = t < T0(13) ? 0 : prog(t, T0(13) + 1.0, D(13) * 0.6, ease.out);
    ant.visible = ak > 0.001; antRod.scale.y = Math.max(0.001, (HT - TOPF) * ak); ant.children.forEach(c => { if (c.userData.f) c.position.y = c.userData.f * (HT - TOPF) * ak * 0.6; });
    kit.growRod(dimH, t >= T0(13) + 2 && t < T0(14) ? prog(t, T0(13) + 2, 1.2) : 0);
    show(lbl468, t, at(/^468|hundred/, T0(13)) ?? T0(13) + 3, T0(14));

    // S14 x-ray glass floor
    const xr = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 0.2, 0.5) : 0;
    setT(pearlMat, xr > 0.01); pearlMat.opacity = 1 - 0.78 * xr; pearlMat.depthWrite = xr < 0.5;
    deck.visible = xr > 0.01;
    show(lblGlass, t, at(/^glass/, T0(14)) ?? T0(14) + 1.5, T0(15));

    // S15 Gus nesting, S18 Gus
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const k = prog(t, T0(15), 0.9, ease.out); gus.position.set(GS.x + (1 - k) * 14, GS.y + (1 - k) * 10, GS.z); gus.rotation.set(0.25, Math.PI / 2 + Math.sin(t * 1.5) * 0.25, 0); gus.userData.flap(t, k < 1); gus.position.y += k >= 1 ? Math.abs(Math.sin(t * 5)) * 0.08 : 0; }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(GS); gus.rotation.set(0.25, Math.PI / 2 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    show(egg, t, T0(15) + 2.4, T0(16));
    show(next, t, T0(18) + 0.3, 1e9);

    // S16 trophy
    trophy.visible = t >= T0(16) + 0.4 && t < T0(17);
    if (trophy.visible) { trophy.position.set(0, HT + 20, 0); trophy.rotation.y = t * 1.5; kit.popScale(trophy, prog(t, T0(16) + 0.4, 0.5, ease.back)); }
    show(lblTall, t, at(/^tallest/, T0(16)) ?? T0(16) + 1.5, T0(17));
    show(lbl13, t, at(/^13|thirteen/, T0(16)) ?? T0(16) + 3, T0(17));
    confetti.forEach(c => { c.m.visible = t >= T0(16) + 0.6 && t < T0(17); if (c.m.visible) { const k = t - T0(16) - 0.6; c.m.position.set(c.x + Math.sin(t * 2 + c.ph) * 6, c.y0 - c.v * k, c.z); c.m.rotation.set(t * 4 + c.ph, t * 3, 0); } });
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), a = lerp(-2.2, -1.25, k), r = lerp(200, 52, k); return { pos: [Math.sin(a) * r, lerp(120, 9, k), 96 + Math.cos(a) * r * 0.5 - lerp(30, 0, k)], look: [lerp(60, 20, k), lerp(0, 8, k), lerp(0, 88, k)] }; })
    .follow(T0(1), (t, u) => { const k = ease.inOut(u), a = -1.4 + 2.6 * u, r = lerp(170, 130, k); return { pos: [Math.sin(a) * r, lerp(14, 420, k), Math.cos(a) * r], look: [0, lerp(90, 200, k), 0] }; })
    .add({ t0: T0(2), from: { pos: [40, 4, 50], look: [0, 20, 0] }, to: { pos: [26, 4, 36], look: [0, 300, 0] }, push: 0.1, drift: 0.5 })
    .add({ t0: T0(3), orbit: { center: [0, 0, -250], radius: 620, radius2: 520, height: 140, height2: 200, a0: -0.6, a1: 0.6, lookY: 160 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [-200, 60, 420], look: [0, 220, 0] }, to: { pos: [-160, 80, 360], look: [0, 230, 0] }, push: 0 })
    .follow(T0(5), (t, u) => { const a = 1.4 - 2.6 * u, r = lerp(230, 170, u); return { pos: [Math.sin(a) * r, lerp(400, 330, u), Math.cos(a) * r], look: [0, lerp(190, 230, u), 0] }; })
    .follow(T0(6), (t, u) => { const a = -1.6 + 2.4 * u, r = lerp(150, 110, u); return { pos: [Math.sin(a) * r, lerp(170, 120, u), Math.cos(a) * r], look: [0, lerp(150, 110, u), 0] }; })
    .add({ t0: T0(7), from: { pos: [140, 300, 260], look: [0, 220, 0] }, to: { pos: [110, 260, 220], look: [0, 210, 0] }, push: 0 })
    .follow(T0(8), (t, u) => { const a = -0.3 + 1.0 * u, r = lerp(260, 200, u); return { pos: [Math.sin(a) * r, lerp(20, 80, u), Math.cos(a) * r], look: [0, lerp(60, 180, u), 0] }; })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 190, radius2: 130, height: 40, height2: 240, a0: 1.2, a1: -0.4, lookY: 180 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [JT.x, 0, JT.z], radius: 50, radius2: 30, height: 18, height2: 12, a0: -0.8, a1: 0.8, lookY: 9 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [JT.x + 30, 0, JT.z], radius: 34, radius2: 18, height: 14, height2: 7, a0: -1.0, a1: 0.8, lookY: 9 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [120, 20, 160], look: [0, 100, 0] }, to: { pos: [60, 260, 90], look: [0, 290, 0] }, push: 0 })
    .follow(T0(13), (t, u) => { const k = ease.inOut(u), a = -0.5 + 1.4 * u, r = lerp(200, 150, k); return { pos: [Math.sin(a) * r * 0.75, lerp(470, 530, k), Math.cos(a) * r * 0.75], look: [0, lerp(380, 420, k), 0] }; })
    .follow(T0(14), (t, u) => { const a = -0.5 + 1.4 * u; return { pos: [Math.sin(a) * 44, H2 + 8, Math.cos(a) * 44], look: [0, H2 - 6, 0] }; })
    .follow(T0(15), (t, u) => { const b = -0.8 + 2.6 * u, r = lerp(14, 7, u); return { pos: [GS.x + Math.sin(b) * r, GS.y + 2.5, GS.z + Math.cos(b) * r], look: [GS.x, GS.y + 0.6, GS.z] }; })
    .follow(T0(16), (t, u) => { const a = 0.9 - 2.2 * u, r = lerp(440, 350, u); return { pos: [Math.sin(a) * r, lerp(560, 480, u), Math.cos(a) * r], look: [0, 230, 0] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 520, radius2: 420, height: 330, height2: 260, a0: -1.2, a1: 0.8, lookY: 250 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [GS.x, GS.y, GS.z], radius: 7, radius2: 5, height: 2.6, height2: 1.6, a0: 0.0, a1: 3.2, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(7), T0(12), at(/^11|eleven/, T0(5)), at(/^468|hundred/, T0(13)), T0(16) + 0.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let n = 0; n < 11; n++) sfx.push({ t: T0(5) + 0.3 + n * D(5) * 0.75 / 11 + 0.5, type: 'pop' });
  [0.6, T0(3) + 2.2, T0(6) + 1.2, T0(10) + 1.5, T0(11) + 5, T0(15) + 2.4, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(16) + 0.4, type: 'ding' }, { t: T0(7) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

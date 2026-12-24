// Chemosphere (Malin House), Hollywood Hills — scene + shot list. One block per script sentence.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };
  const r0 = rng(60);

  // ---------------- the 45-degree hillside ----------------
  // slope falls toward +z: y = -z near the site, flat ridge at top, flat valley (city) at bottom
  const TOP = 16, BOT = -26;
  const hAt = (x, z) => { const nz = Math.min(1, Math.hypot(x, z) / 25); const s = -z + nz * (2.2 * Math.sin(x * 0.07) + 1.2 * Math.sin(x * 0.19 + z * 0.1)); const soft = (v, lo, hi) => { const k = 4; if (v > hi) return hi + (v - hi) / (1 + (v - hi) / k) * 0.15; if (v < lo) return lo; return v; }; return soft(s, BOT, TOP); };
  const hillTex = cvTex(128, 128, g => { g.fillStyle = '#b8a070'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 900; n++) { const c = r0(); g.fillStyle = c < 0.4 ? '#a68e5e' : c < 0.7 ? '#c8b284' : c < 0.85 ? '#8a9a58' : '#7a8a4a'; g.fillRect(r0() * 128, r0() * 128, 2 + r0() * 3, 2); } });
  hillTex.repeat.set(60, 60);
  const hg = new THREE.PlaneGeometry(700, 700, 140, 140); hg.rotateX(-Math.PI / 2);
  { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i))); hg.computeVertexNormals(); }
  const hillM = new THREE.MeshStandardMaterial({ map: hillTex, roughness: 0.95, transparent: true, opacity: 1 });
  const hill = new THREE.Mesh(hg, hillM); hill.receiveShadow = true; scene.add(hill);
  // chaparral bushes + palms on the slope
  for (let n = 0; n < 260; n++) { const x = (r0() - 0.5) * 260, z = (r0() - 0.5) * 120 - 8; if (Math.hypot(x, z) < 26 || (Math.abs(x - 3.2) < 3 && z > 0 && z < 32)) continue; kit.tree(scene, [x, hAt(x, z) - 0.3, z], 0.7 + r0() * 0.9); }
  // neighbour houses on the ridge
  for (let k = 0; k < 9; k++) { const x = -110 + k * 26 + (k === 4 ? 30 : 0); if (Math.abs(x) < 20) continue; kit.box(scene, [10, 4, 8], [0xf2ece0, 0xe0d4c0, 0xd8e0e8][k % 3], [x, TOP, -24 - (k % 2) * 6]); }
  // the city in the valley
  kit.city(scene, [-500, 46, 500, 500], { seed: 12, minH: 3, maxH: 26, cell: 16, fill: 0.7 });
  scene.children.slice(-1)[0].position.y = BOT;
  const cityLights = new THREE.Group(); scene.add(cityLights);
  { const lm = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0 }); cityLights.userData.m = lm; const geo = new THREE.PlaneGeometry(0.7, 0.7); geo.rotateX(-Math.PI / 2);
    const inst = new THREE.InstancedMesh(geo, lm, 1400); const m4 = new THREE.Matrix4(); for (let n = 0; n < 1400; n++) { m4.makeTranslation((r0() - 0.5) * 700, BOT + 0.3 + r0() * 26, 40 + r0() * 420); inst.setMatrixAt(n, m4); } cityLights.add(inst); }
  // street at the bottom of the slope
  const street = kit.box(scene, [700, 0.2, 8], 0x55575c, [0, BOT, 30]);

  // ---------------- S1: the usual way — pad + retaining walls ----------------
  const pad = new THREE.Group(); scene.add(pad); pad.visible = false;
  const walls = [];
  for (let k = 0; k < 4; k++) { const z = -6 + k * 8, y0 = hAt(0, z + 6), h = hAt(0, z - 2) - y0 + 1; const w = kit.box(pad, [30, Math.max(1, h), 1.2], 0xa8a49c, [0, y0, z + 2]); w.userData.k = k; walls.push(w); const terr = kit.box(pad, [30, 0.5, 7], 0xc8b88c, [0, y0 + Math.max(1, h) - 0.5, z - 1.6]); walls.push(terr); }
  const mansion = new THREE.Group(); pad.add(mansion); kit.box(mansion, [18, 5, 9], 0xf2ece0, [0, hAt(0, -4) + 1, -4]); kit.box(mansion, [19, 0.5, 10], 0x8a6a4a, [0, hAt(0, -4) + 6, -4]); for (let k = 0; k < 5; k++) kit.box(mansion, [2, 2.4, 0.1], 0x3a4a5a, [-7 + k * 3.5, hAt(0, -4) + 2.2, 0.55]);
  const crew = [kit.person(scene, [-6, 0, 2], 1), kit.person(scene, [5, 0, 4], 1), kit.person(scene, [-2, 0, 8], 1)]; crew.forEach(p => (p.visible = false));
  const lblSlope = kit.label(scene, '45° SLOPE', [12, 3, 6], 2.6, { color: '#ffd84a' }); lblSlope.visible = false;
  const slopeLine = new THREE.Group(); scene.add(slopeLine); slopeLine.visible = false;
  kit.rod(slopeLine, [12, 12.6, -12], [12, -11.4, 12], 0.18, 0xffd84a); kit.rod(slopeLine, [12, -11.4, 12], [12, -11.4, -12], 0.14, 0xffffff); kit.rod(slopeLine, [12, -11.4, -12], [12, 12.6, -12], 0.14, 0xffffff);
  const cliffBub = kit.bubble(scene, 'A cliff?!', [-6, 0, 3], 1.1); cliffBub.visible = false;
  // S4: money pile
  const cash = new THREE.Group(); scene.add(cash); cash.visible = false; const bills = [];
  for (let n = 0; n < 60; n++) { const b = kit.box(cash, [1.4, 0.18, 0.7], n % 3 ? 0x5aa05a : 0x76b86a, [0, 0, 0], { center: true }); b.userData = { x: (r0() - 0.5) * 6, z: (r0() - 0.5) * 3, y: Math.floor(n / 6) * 0.2, d: r0() * 0.6, ry: r0() * 3 }; bills.push(b); }
  const lblCost = kit.label(scene, 'WALLS > HOUSE', [0, 12, 6], 2.4, { color: '#ff4a2e', stroke: '#ffffff' }); lblCost.visible = false;

  // ---------------- the Chemosphere ----------------
  const COLH = 9, HR = 7.2;                     // column ~30 ft, octagon ~ 2,200 sq ft
  const col = new THREE.Group(); scene.add(col); col.visible = false;
  const colGeo = new THREE.CylinderGeometry(0.78, 0.9, COLH + 2, 24); colGeo.translate(0, (COLH + 2) / 2 - 2, 0);
  const concM = new THREE.MeshStandardMaterial({ map: cvTex(64, 64, g => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, 64, 64); for (let n = 0; n < 200; n++) { g.fillStyle = r0() < 0.5 ? '#c8c4bc' : '#e4e0d8'; g.fillRect(r0() * 64, r0() * 64, 2, 2); } }), roughness: 0.85 });
  const column = new THREE.Mesh(colGeo, concM); column.castShadow = true; col.add(column);
  const lbl30 = kit.label(scene, '30 FT COLUMN', [-4.6, 5, 2], 1.6, { color: '#ffd84a' }); lbl30.visible = false;
  // buried foundation
  const fnd = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.2, 3.0, 32), new THREE.MeshStandardMaterial({ color: 0xa8a49c, roughness: 0.9, emissive: 0x332a1a, emissiveIntensity: 0.4 })); fnd.position.y = -3.4; scene.add(fnd); fnd.visible = false;
  const lblFnd = kit.label(scene, '19 FT FOUNDATION', [0, -8.4, 4], 1.4, { color: '#ffd84a' }); lblFnd.visible = false;
  // the saucer
  const house = new THREE.Group(); scene.add(house); house.visible = false; house.position.set(0, COLH, 0);
  const hullM = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35, metalness: 0.05 });
  const under = new THREE.Mesh(new THREE.CylinderGeometry(HR, 2.2, 2.4, 8, 1), hullM); under.position.y = 0.2; under.rotation.y = Math.PI / 8; under.castShadow = true; house.add(under);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(HR + 0.6, HR + 0.6, 0.45, 8), hullM); deck.position.y = 1.55; deck.rotation.y = Math.PI / 8; deck.castShadow = true; house.add(deck);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x4a6a88, roughness: 0.08, metalness: 0.4, emissive: 0xffc870, emissiveIntensity: 0, transparent: true, opacity: 0.85 });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(HR - 0.25, HR - 0.1, 2.6, 8, 1, true), glassM); glass.position.y = 3.05; glass.rotation.y = Math.PI / 8; house.add(glass);
  const mullions = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4 + Math.PI / 8; const r = (HR - 0.2) * Math.cos(Math.PI / 8); for (const f of [-0.33, 0, 0.33]) { const aa = a + f * Math.PI / 4; const rr = r / Math.cos(f * Math.PI / 4); const m = kit.box(house, [0.14, 2.6, 0.14], 0xe8e4dc, [Math.sin(aa) * rr, 1.75, Math.cos(aa) * rr]); mullions.push(m); } }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(HR - 1.0, HR + 0.9, 0.9, 8), hullM); roof.position.y = 4.8; roof.rotation.y = Math.PI / 8; roof.castShadow = true; house.add(roof);
  const roofTop = new THREE.Mesh(new THREE.CylinderGeometry(3.0, HR - 1.0, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.5 })); roofTop.position.y = 5.65; roofTop.rotation.y = Math.PI / 8; house.add(roofTop);
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.0, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x8ab4d8, roughness: 0.1, metalness: 0.3 })); sky.position.y = 6.4; sky.rotation.y = Math.PI / 8; house.add(sky);
  const lblOct = kit.label(scene, '8 SIDES', [0, COLH + 9, 0], 2.0, { color: '#ffd84a' }); lblOct.visible = false;
  const lblUFO = kit.label(scene, 'SAUCER ON A STICK', [0, COLH + 11.2, 0], 1.5, { color: '#ffffff' }); lblUFO.visible = false;
  // interior (seen through glass at night)
  const furn = new THREE.Group(); house.add(furn); kit.box(furn, [5, 0.8, 2], 0xd86a3a, [-2, 1.8, 2]); kit.box(furn, [2.6, 0.6, 2.6], 0x6a4a2a, [2.5, 1.8, -1]); kit.box(furn, [1.2, 2.6, 1.2], 0xf4f1ea, [0, 1.8, 0]);
  // spokes: steel arms from column top to floor
  const spokes = new THREE.Group(); scene.add(spokes); spokes.visible = false; const arms = [];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const g = new THREE.Group(); spokes.add(g); kit.rod(g, [Math.sin(a) * 0.7, COLH - 2.8, Math.cos(a) * 0.7], [Math.sin(a) * 5.2, COLH + 0.45, Math.cos(a) * 5.2], 0.28, 0x3e4852, { metalness: 0.6, roughness: 0.35 }); kit.rod(g, [Math.sin(a) * 0.7, COLH - 4.2, Math.cos(a) * 0.7], [Math.sin(a) * 3.4, COLH - 0.4, Math.cos(a) * 3.4], 0.22, 0x3e4852, { metalness: 0.6, roughness: 0.35 }); arms.push(g); }
  const lblSpokes = kit.label(scene, 'STEEL SPOKES', [7, COLH - 3.5, 5], 1.5, { color: '#9ad0ff' }); lblSpokes.visible = false;
  // tilt warning
  const tiltArrow = kit.label(scene, 'TIP OVER?', [0, COLH + 8.4, 0], 2.2, { color: '#ff4a2e', stroke: '#ffffff' }); tiltArrow.visible = false;
  // funicular
  const fun = new THREE.Group(); scene.add(fun); fun.visible = false;
  const FX = 3.2; const fA = new THREE.Vector3(FX, BOT + 0.4, 28), fB = new THREE.Vector3(FX, COLH + 0.4, 6.4);
  const fPt = u => new THREE.Vector3(FX, lerp(fA.y, fB.y, u), lerp(fA.z, fB.z, u));
  const railM = 0x6a6e74; const N = 26; const ties = [];
  for (let k = 0; k <= N; k++) { const p = fPt(k / N); const ground = hAt(FX, p.z); const tie = kit.box(fun, [1.8, 0.15, 0.3], 0x7a5a3a, [FX, p.y - 0.15, p.z]); ties.push(tie); if (p.y - ground > 0.6) kit.box(fun, [0.18, p.y - ground, 0.18], 0x777b80, [FX, ground, p.z]); }
  kit.rod(fun, [FX - 0.6, fA.y, fA.z], [FX - 0.6, fB.y, fB.z], 0.07, railM); kit.rod(fun, [FX + 0.6, fA.y, fA.z], [FX + 0.6, fB.y, fB.z], 0.07, railM);
  const cab = new THREE.Group(); fun.add(cab); kit.box(cab, [1.7, 1.5, 1.6], 0xd23c3c, [0, 0.1, 0]); kit.box(cab, [1.75, 0.6, 1.0], 0x9ad0ff, [0, 0.8, 0]); kit.box(cab, [1.9, 0.15, 1.8], 0xffffff, [0, 1.65, 0]); const rider = kit.person(cab, [0, 0.3, 0.3], 0.45);
  const lblFun = kit.label(scene, 'PRIVATE FUNICULAR', [FX + 3, 2, 18], 1.6, { color: '#ffd84a' }); lblFun.visible = false;
  const stairBub = kit.bubble(scene, 'Stairs? Up a cliff?', [-4, 0, 6], 1.0); stairBub.visible = false;
  // S13 windows + view
  const lblView = kit.label(scene, '360° VIEW', [0, COLH + 7.4, 0], 1.8, { color: '#ffd84a' }); lblView.visible = false;
  // S14 Chem Seal
  const sprayer = new THREE.Group(); scene.add(sprayer); sprayer.visible = false; const sprayP = [];
  for (let n = 0; n < 60; n++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: 0x9ae0ff, transparent: true, opacity: 0.8 })); s.userData = { ph: r0(), a: r0() * Math.PI * 2 }; sprayer.add(s); sprayP.push(s); }
  const can = kit.box(sprayer, [0.8, 1.4, 0.8], 0x2e6fd8, [0, 0, 0], { center: true });
  const lblChem = kit.label(scene, 'CHEM SEAL', [0, COLH + 9.6, 0], 2.2, { color: '#9ae0ff' }); lblChem.visible = false;
  const lblName = kit.label(scene, '→ "CHEMOSPHERE"', [0, COLH + 7.8, 0], 1.4, { color: '#ffffff' }); lblName.visible = false;
  // S15 1960
  const lbl1960 = kit.label(scene, '1960', [0, COLH + 10, 0], 2.6, { color: '#ffd84a' }); lbl1960.visible = false;
  const lblModern = kit.label(scene, '"MOST MODERN HOME IN THE WORLD"', [0, COLH + 7.9, 0], 0.9, { color: '#ffffff' }); lblModern.visible = false;
  const book = new THREE.Group(); scene.add(book); book.visible = false; kit.box(book, [3, 4, 0.6], 0x8a2a2a, [0, 0, 0], { center: true }); kit.box(book, [2.8, 3.8, 0.5], 0xf2ead6, [0.12, 0, 0.12], { center: true });
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const gBub = kit.bubble(scene, 'Best seat in L.A.!', [0, 0, 0], 0.9); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.8); next.visible = false;
  const ghost = new THREE.Group(); scene.add(ghost); ghost.visible = false;   // finale: the pad-mansion ghost fades away
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(0, COLH + 11.5, 0);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [0.45, 1.6, 0.08], 0xd23c3c, [-0.33, 1.3, -0.1]); kit.box(medal, [0.45, 1.6, 0.08], 0x2e6fd8, [0.33, 1.3, -0.1]); }
  const lblCliff = kit.label(scene, 'THE CLIFF STAYS A CLIFF', [0, COLH + 8.6, 0], 1.4, { color: '#ffd84a' }); lblCliff.visible = false;
  const title = kit.label(scene, 'CHEMOSPHERE', [0, COLH + 10.5, 0], 2.4); title.visible = false;
  const sub = kit.label(scene, 'John Lautner · Los Angeles · 1960', [0, COLH + 8.9, 0], 1.0); sub.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const ROOFTOP = new THREE.Vector3(0, COLH + 6.95, 0);
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.8));
    // S0 engineer + lot
    const hk = t < T0(6) ? 1 : 0;
    crew.forEach((p, n) => { p.visible = t < T0(6); if (!p.visible) return; const z = [1.5, 3, 5][n]; p.position.set([-5, 4, -1][n], hAt([-5, 4, -1][n], z), z); p.rotation.y = Math.sin(t * 2 + n) * 0.4 + Math.PI * 0.1; });
    // S1-S2 pad + walls rise then fall at S2
    pad.visible = t >= T0(1) && t < T0(3) + 0.6;
    if (pad.visible) { walls.forEach((w, n) => { const k = prog(t, T0(1) + 0.3 + n * 0.25, 0.5, ease.back); w.scale.set(1, Math.max(0.01, k), 1); }); mansion.position.y = (1 - prog(t, T0(1) + 2.8, 0.6, ease.out)) * 14; mansion.visible = t >= T0(1) + 2.6; if (t >= T0(2)) { const f = prog(t, T0(2), 0.9, ease.in); pad.position.set(0, -f * 18, f * 18); pad.rotation.x = f * 0.5; } else { pad.position.set(0, 0, 0); pad.rotation.x = 0; } }
    show(lblSlope, t, at(/^forty|^45/i, T0(3)) ?? T0(3) + 0.6, T0(4)); show(slopeLine, t, T0(3) + 0.3, T0(4));
    show(cliffBub, t, T0(3) + D(3) * 0.6, T0(4)); cliffBub.position.set(-5, hAt(-5, 1.5) + 2.8, 1.5);
    // S4 cash pile grows
    cash.visible = t >= T0(4) && t < T0(5) + 0.4; if (cash.visible) bills.forEach(b => { const k = prog(t, T0(4) + b.userData.d, 0.7, ease.out); b.position.set(b.userData.x, hAt(0, 6) + b.userData.y + (1 - k) * 8, 6 + b.userData.z); b.rotation.y = b.userData.ry + (1 - k) * 5; b.visible = k > 0; });
    cash.position.set(0, 0, 0); show(lblCost, t, T0(4) + 0.8, T0(5));
    // S6 column rises
    col.visible = t >= T0(6); if (col.visible) column.scale.set(1, Math.max(0.01, prog(t, at(/^column/i, T0(6)) ?? T0(6) + 2.5, 1.2, ease.out)), 1);
    show(lbl30, t, at(/^thirty|^30/i, T0(6)) ?? T0(6) + 3.5, T0(7));
    // S7 saucer drops on
    house.visible = t >= T0(7) + 0.3;
    if (house.visible) { const k = prog(t, T0(7) + 0.3, 1.4, ease.out); house.position.y = COLH + (1 - k) * 24; house.rotation.y = (1 - k) * 3; }
    show(lblOct, t, at(/^eight/i, T0(7)) ?? T0(7) + 2.2, T0(8)); show(lblUFO, t, at(/^saucer/i, T0(7)) ?? T0(7) + 3.6, T0(8));
    // S8 wobble
    const wob = t >= T0(8) && t < T0(9) + 0.8 ? Math.sin((t - T0(8)) * 7) * 0.12 * (1 - prog(t, T0(9), 0.8)) : 0;
    house.rotation.z = wob; house.rotation.x = wob * 0.5; col.rotation.z = wob * 0.35; spokes.rotation.z = wob * 0.35;
    show(tiltArrow, t, T0(8) + 0.4, T0(9));
    // S9 x-ray the hill, foundation drops in
    const xr = t < T0(9) ? 0 : t < T0(10) - 0.3 ? prog(t, T0(9), 0.6) : 1 - prog(t, T0(10) - 0.3, 0.6);
    hillM.opacity = 1 - 0.7 * xr; hillM.depthWrite = xr < 0.5;
    fnd.visible = xr > 0.05 || t >= T0(10); if (fnd.visible && t < T0(10)) { const k = prog(t, T0(9) + 0.6, 0.9, ease.back); fnd.scale.setScalar(Math.max(0.01, k)); } else fnd.scale.setScalar(1);
    show(lblFnd, t, at(/^nineteen|^19/i, T0(9)) ?? T0(9) + 2.4, T0(10));
    // S10 spokes
    spokes.visible = t >= T0(10); arms.forEach((a, k) => { a.visible = t >= T0(10) + 0.4 + k * 0.18; if (a.visible && t < T0(11)) pop(a, t, T0(10) + 0.4 + k * 0.18, 0.35); });
    show(lblSpokes, t, T0(10) + 1.2, T0(11));
    show(stairBub, t, T0(11) + 0.3, T0(12)); stairBub.position.set(4, hAt(4, 22) + 3, 22);
    // S12 funicular
    fun.visible = t >= T0(12); ties.forEach((ti, k) => (ti.visible = t >= T0(12) + 0.2 + k * 0.05));
    { const u = t < T0(12) + 1.6 ? 0 : Math.min(1, (t - T0(12) - 1.6) / 4.0); const p = fPt(ease.inOut(u)); cab.position.copy(p); cab.rotation.x = 0; cab.visible = t >= T0(12) + 1.2; }
    show(lblFun, t, at(/^funicular/i, T0(12)) ?? T0(12) + 2.0, T0(13));
    // S13 windows glow
    glassM.emissiveIntensity = Math.max(prog(t, T0(13) + 0.4, 1.2) * (t < T0(14) ? 0.9 : 0.2), prog(t, T0(17) + 0.8, 2) * 1.1);
    cityLights.userData.m.opacity = prog(t, T0(17) + 0.5, 2.5);
    show(lblView, t, T0(13) + 1.4, T0(14));
    // S14 Chem Seal spray
    sprayer.visible = t >= T0(14) && t < T0(15);
    if (sprayer.visible) { const a = (t - T0(14)) * 1.4; const sp = new THREE.Vector3(Math.sin(a) * (HR + 3), COLH + 4, Math.cos(a) * (HR + 3)); can.position.copy(sp); sprayP.forEach(s => { const u = (t * 2 + s.userData.ph) % 1; s.position.lerpVectors(sp, new THREE.Vector3(Math.sin(a) * HR, COLH + 2 + Math.sin(s.userData.a) * 1.5, Math.cos(a) * HR), u); s.position.x += Math.cos(s.userData.a) * u * 0.8; }); }
    hullM.metalness = t >= T0(14) ? 0.05 + 0.25 * prog(t, T0(14) + 0.5, 2) : 0.05; hullM.roughness = t >= T0(14) ? 0.35 - 0.2 * prog(t, T0(14) + 0.5, 2) : 0.35;
    show(lblChem, t, at(/^chem/i, T0(14)) ?? T0(14) + 1, T0(15)); show(lblName, t, at(/^nickname/i, T0(14)) ?? T0(14) + 3.5, T0(15));
    // S15 1960 + encyclopedia
    show(lbl1960, t, at(/^1960|^nineteen/i, T0(15)) ?? T0(15) + 1, T0(16)); show(lblModern, t, at(/^modern/i, T0(15)) ?? T0(15) + 3, T0(16));
    show(book, t, at(/^encyclopedia/i, T0(15)) ?? T0(15) + 2, T0(16)); book.position.set(HR + 4, COLH + 3, 4); book.rotation.y = 0.6 + Math.sin(t * 2) * 0.2;
    // S16 Gus perches; S19 Next
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) { gOn = true; const k = prog(t, T0(16), D(16) * 0.5, ease.out); gus.position.copy(ROOFTOP).add(new THREE.Vector3((1 - k) * 14, (1 - k) * 6, (1 - k) * 10)); gus.rotation.set(0, Math.PI * 0.25 + (1 - k) * 0.8, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(19) - 0.2) { gOn = true; gus.position.copy(ROOFTOP); gus.rotation.set(0, 0.3 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.2, gus.position.z); show(gBub, t, T0(16) + D(16) * 0.55, T0(17));
    next.position.set(gus.position.x, gus.position.y + 1.3, gus.position.z); show(next, t, T0(19) + 0.3, 1e9);
    // S17 finale
    show(medal, t, T0(17) + 0.6, T0(18)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblCliff, t, T0(17) + D(17) * 0.5, T0(18));
    show(title, t, T0(18) + 0.4, T0(19)); show(sub, t, T0(18) + 0.9, T0(19));
    house.rotation.y += t >= T0(17) ? 0 : 0;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const Hc = (x, z, dy) => hAt(x, z) + dy;
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.2)); const a = lerp(1.9, 0.9, k), r = lerp(48, 13, k); return { pos: [Math.sin(a) * r, lerp(-4, 2.5, k), 3 + Math.cos(a) * r], look: [0, lerp(-3, 1.5, k), 3] }; })
    .follow(T0(1), (t, u) => { const a = 1.3 - 2.2 * u, r = lerp(42, 26, u); return { pos: [Math.sin(a) * r, lerp(0, 14, u), 2 + Math.cos(a) * r], look: [0, 2, -2] }; })
    .follow(T0(2), (t, u) => ({ pos: [lerp(26, 20, u), 0, 26], look: [0, -2, 6] }))
    .follow(T0(3), (t, u) => ({ pos: [lerp(60, 30, u), lerp(-10, -4, u), lerp(32, 14, u)], look: [0, -1, 1] }))
    .follow(T0(4), (t, u) => { const a = 1.0 + 0.8 * u; return { pos: [Math.sin(a) * 16, Hc(0, 6, 5), 6 + Math.cos(a) * 16], look: [0, Hc(0, 6, 1.5), 6] }; })
    .follow(T0(5), (t, u) => ({ pos: [lerp(30, 24, u), 2, 30], look: [0, 3, 0] }))
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); const a = 1.4 - 1.5 * k, r = lerp(20, 11, k); return { pos: [Math.sin(a) * r, lerp(-1, 8, k), Math.cos(a) * r], look: [0, lerp(2, 6.5, k), 0] }; })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 30, radius2: 19, height: 3, height2: 13, a0: 2.1, a1: 0.2, lookY: COLH + 2 }, push: 0 })
    .follow(T0(8), (t, u) => ({ pos: [lerp(26, 11, u), COLH + lerp(-2, 3, u), lerp(6, 16, u)], look: [0, COLH, 0] }))
    .follow(T0(9), (t, u) => { const a = 0.5 + 1.8 * u, r = lerp(25, 17, u); return { pos: [Math.sin(a) * r, lerp(3, -3, u), Math.cos(a) * r], look: [0, lerp(2, -1.5, u), 0] }; })
    .follow(T0(10), (t, u) => { const a = 0.4 - 1.6 * u; return { pos: [Math.sin(a) * 13, COLH - 5, Math.cos(a) * 13 + 2], look: [0, COLH, 0] }; })
    .follow(T0(11), (t, u) => ({ pos: [lerp(-6, 2, u), BOT + 3, lerp(42, 38, u)], look: [0, lerp(-6, 6, u), 0] }))
    .follow(T0(12), (t, u) => { const p = fPt(Math.min(1, Math.max(0, (t - T0(12) - 1.6) / 4.0))); return { pos: [FX + 18, p.y + 4, p.z + 10], look: [FX, p.y + 1, p.z - 3] }; })
    .follow(T0(13), (t, u) => { const a = 1.2 - 1.8 * u; return { pos: [Math.sin(a) * 18, COLH + 4.5, Math.cos(a) * 18], look: [0, COLH + 3, 0] }; })
    .add({ t0: T0(14), orbit: { center: [0, COLH, 0], radius: 22, radius2: 17, height: 3, height2: 7, a0: 1.6, a1: -0.4, lookY: 3 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, COLH, 0], radius: 27, radius2: 16, height: 1, height2: 7, a0: -1.2, a1: 1.0, lookY: 4 }, push: 0 })
    .follow(T0(16), (t, u) => { const a = 0.9 - 1.3 * u; return { pos: [ROOFTOP.x + Math.sin(a) * 7, ROOFTOP.y + 2.2, ROOFTOP.z + Math.cos(a) * 7], look: [ROOFTOP.x, ROOFTOP.y + 0.3, ROOFTOP.z] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 42, radius2: 23, height: 0, height2: 12, a0: 2.3, a1: 0.4, lookY: COLH + 3 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 30, radius2: 24, height: 4, height2: 9, a0: 0.3, a1: 1.7, lookY: COLH + 5 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [ROOFTOP.x, ROOFTOP.y, ROOFTOP.z], radius: 3.4, radius2: 2.8, height: 1.0, height2: 0.8, a0: 0.4, a1: 2.6, lookY: 0.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(7) + 1.5, T0(8) + 0.4, at(/^1960|^nineteen/i, T0(15)), T0(18) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.6, T0(3) + D(3) * 0.6, T0(4) + 0.8, T0(8) + 0.4, T0(9) + 0.6, T0(10) + 1.2, T0(11) + 0.3, T0(14) + 1, T0(16) + D(16) * 0.55, T0(17) + 0.6, T0(18) + 0.4, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 1.6, type: 'ding' }); sfx.push({ t: T0(17) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

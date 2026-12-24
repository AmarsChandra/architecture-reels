// Bank of Georgia HQ / former Ministry of Highways (Tbilisi) — scene + shot list. One block per script sentence.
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
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };

  // ---------------- terrain: slope falling west -> east to the Kura ----------------
  const RX = 105;                                     // river bank x
  const hAt = (x) => { const k = Math.min(1, Math.max(0, (x + 110) / 200)); return 34 * (1 - (k * k * (3 - 2 * k))) - (x > RX ? 4 : 0); };
  const r0 = rng(21);
  const grassTex = cvTex(128, 128, g => { g.fillStyle = '#86b25a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#76a24c'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 14); for (let n = 0; n < 320; n++) { g.fillStyle = r0() < 0.5 ? '#9cc66e' : '#628e3e'; g.fillRect(r0() * 128, r0() * 128, 2, 2); } });
  grassTex.repeat.set(90, 60);
  const tg = new THREE.PlaneGeometry(1400, 900, 140, 30); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, x > RX ? -4 : hAt(x)); } tg.computeVertexNormals(); }
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); terrain.receiveShadow = true; scene.add(terrain);
  const waterTex = cvTex(128, 128, g => { g.fillStyle = '#5f8f8a'; g.fillRect(0, 0, 128, 128); for (let n = 0; n < 60; n++) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(r0() * 128, r0() * 128, 10 + r0() * 10, 1.5); } });
  waterTex.repeat.set(8, 40);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(80, 1400), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.1 })); river.rotation.x = -Math.PI / 2; river.position.set(RX + 40, -2.8, 0); scene.add(river);
  // embankment road along the river
  kit.box(scene, [12, 0.3, 1400], 0x5d6168, [RX - 8, hAt(RX - 8) - 0.1, 0]);
  const cars = []; for (let n = 0; n < 14; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? -Math.PI / 2 : Math.PI / 2), z0: n * 57, v: d * (12 + n % 3 * 3), x: RX - 8 + d * 2.4 }); }
  // the far bank: old Tbilisi
  kit.city(scene, [RX + 90, -700, 900, 700], { seed: 31, minH: 8, maxH: 30, cell: 20, fill: 0.75 });
  kit.city(scene, [-700, -700, -160, 700], { seed: 32, minH: 8, maxH: 26, cell: 22, fill: 0.6 });
  // hillside trees: the ones that get scraped away (S3) and come back underneath (S9)
  const hill = []; for (let n = 0; n < 110; n++) { const x = -90 + r0() * 180, z = -70 + r0() * 140; const g = kit.tree(scene, [x, hAt(x), z], 2 + r0() * 1.6); hill.push({ g, x, z, under: Math.abs(z) < 40 && x > -70 && x < 80, ph: r0() }); }
  for (const h of hill) if (Math.hypot(h.x - (RX - 22), h.z - 40) < 16) { h.g.visible = false; h.gone = true; }
  const bushes = []; for (let n = 0; n < 60; n++) { const x = -70 + r0() * 150, z = -30 + r0() * 60; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + r0(), 0), kit.mat([0x5f9a40, 0x7ab04e, 0xd86a8a, 0xf2c230][n % 4])); m.position.set(x, hAt(x) + 0.6, z); m.visible = false; scene.add(m); bushes.push(m); }
  const minister = kit.person(scene, [RX - 15, hAt(RX - 15), 30], 1.1);
  const mBub = kit.bubble(scene, 'We need a new HQ!', [RX - 15, hAt(RX - 15) + 2.6, 30], 1.4); mBub.visible = false;

  // ---------------- S1-S3: the dumb block + dirt ----------------
  const blockTex = cvTex(64, 64, g => { g.fillStyle = '#bdb8ae'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3e4a56'; g.fillRect(6, 22, 52, 18); });
  blockTex.repeat.set(8, 8);
  const dumb = new THREE.Mesh(new THREE.BoxGeometry(70, 30, 40), new THREE.MeshStandardMaterial({ map: blockTex })); dumb.geometry.translate(0, 15, 0); dumb.position.set(0, hAt(30) - 1, 0); scene.add(dumb); dumb.visible = false;
  const dirt = []; for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(9, 10, 8), kit.mat(0x8a6a45)); const x = -60 + n * 22, z = n % 2 ? 36 : -36; m.position.set(x, hAt(x), z); m.visible = false; scene.add(m); dirt.push(m); }
  const lblBye = kit.label(scene, 'BYE BYE, HILL', [0, 50, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' }); lblBye.visible = false;
  const bigTree = kit.tree(scene, [0, hAt(0), 0], 14); bigTree.visible = false;
  const lblTree = kit.label(scene, 'LIKE A TREE', [0, 82, 0], 7, { color: '#9be37a' }); lblTree.visible = false;

  // ---------------- the building ----------------
  const SH = 3.6;                                    // storey height
  const conc = cvTex(128, 64, g => { g.fillStyle = '#b9b3a6'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#a49e92'; for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 1, 64); g.fillStyle = '#2f3a44'; g.fillRect(0, 10, 128, 12); g.fillRect(0, 42, 128, 12); g.fillStyle = '#8a8478'; for (let x = 0; x < 128; x += 8) { g.fillRect(x, 10, 2, 12); g.fillRect(x, 42, 2, 12); } });
  const coreTex = cvTex(64, 128, g => { g.fillStyle = '#aca698'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#9a9488'; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 64, 1); g.fillStyle = '#3a4550'; for (let y = 4; y < 128; y += 32) g.fillRect(28, y, 8, 10); });
  const CORES = [
    { x: -38, z: 2 }, { x: -8, z: -16 }, { x: 10, z: 16 }, { x: 36, z: -4 }, { x: 60, z: 14 },
  ].map(c => ({ ...c, base: hAt(c.x) }));
  const TOP = CORES[3].base + 18 * SH;               // the highest core: 18 storeys
  const BLOCKS = [ // core index, direction ('x'|'z'), bottom y, length, offset along axis
    [0, 'x', 47, 46, -6], [0, 'z', 33 + 6, 40, 4],
    [1, 'z', 59, 50, 0], [1, 'x', 45, 42, 6],
    [2, 'x', 52, 48, -4], [2, 'z', 38, 40, 6],
    [3, 'z', TOP - 7, 46, 0], [3, 'x', 42, 44, 2], [3, 'z', 28, 36, -4],
    [4, 'x', 49, 40, 4], [4, 'z', 35, 38, -4],
  ];
  const bld = new THREE.Group(); scene.add(bld);
  const cores = CORES.map((c, i) => { const top = i === 3 ? TOP : Math.max(...BLOCKS.filter(b => b[0] === i).map(b => b[2] + 7)) + 3; const h = top - c.base + 2; const t = coreTex.clone(); t.needsUpdate = true; t.repeat.set(1, h / 14); const m = new THREE.Mesh(new THREE.BoxGeometry(7, h, 7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.geometry.translate(0, h / 2, 0); m.position.set(c.x, c.base - 2, c.z); m.castShadow = true; bld.add(m); return { m, top, h }; });
  const blocks = BLOCKS.map(([ci, d, y, L, off], i) => {
    const c = CORES[ci]; const t = conc.clone(); t.needsUpdate = true; t.repeat.set(L / 16, 1);
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, 7, 13), mat); m.castShadow = m.receiveShadow = true; bld.add(m);
    const pos = new THREE.Vector3(c.x + (d === 'x' ? off : 0), y + 3.5, c.z + (d === 'z' ? off : 0));
    if (d === 'z') m.rotation.y = Math.PI / 2;
    return { m, pos, d, i, L };
  });
  // build order: bottom up
  const order = blocks.map((b, i) => i).sort((a, b) => blocks[a].pos.y - blocks[b].pos.y);
  // toy-block gag (S7)
  const toys = []; for (let n = 0; n < 12; n++) { const m = kit.box(scene, [1.6, 0.8, 0.8], [0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a][n % 4], [0, 0, 0], { center: true }); m.visible = false; toys.push({ m, x: RX - 20 + (n % 4) * 1.7 - 3, y: hAt(RX - 20) + 0.4 + Math.floor(n / 4) * 0.8, z: 46 + ((n * 7) % 3) * 0.5, ry: (r0() - 0.5) * 1.2 }); }
  const lblPile = kit.label(scene, 'A PILE OF BLOCKS?', [RX - 22, hAt(RX - 22) + 6, 46], 1.6, { color: '#ffd84a' }); lblPile.visible = false;
  const lblPoint = kit.label(scene, 'ON PURPOSE!', [0, TOP + 16, 0], 7, { color: '#9be37a' }); lblPoint.visible = false;
  // architect + minister merge (S10)
  const AP = new THREE.Vector3(RX - 22, hAt(RX - 22), 40);
  const arch = kit.person(scene, [0, 0, 0], 1.1), mini = kit.person(scene, [0, 0, 0], 1.1);
  const hat = kit.box(mini, [0.5, 0.2, 0.5], 0x222222, [0, 1.75, 0]); const roll = kit.rod(arch, [0.3, 1.0, 0.2], [0.3, 1.0, -0.4], 0.08, 0x9fd6ff);
  arch.visible = mini.visible = false;
  const lblAC = kit.label(scene, 'ARCHITECT = CLIENT', [AP.x, AP.y + 3.8, AP.z], 0.85, { color: '#ffd84a' }); lblAC.visible = false;
  const lblA = kit.label(scene, 'ARCHITECT', [0, 0, 0], 0.45), lblM = kit.label(scene, 'DEPUTY MINISTER', [0, 0, 0], 0.45); lblA.visible = lblM.visible = false;
  // 18 storeys (S12)
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false; const DX = CORES[3].x + 6, DZ = CORES[3].z + 6;
  kit.rod(dim, [DX, CORES[3].base, DZ], [DX, TOP, DZ], 0.35, 0xffd84a); kit.rod(dim, [DX - 2, TOP, DZ], [DX + 2, TOP, DZ], 0.35, 0xffd84a);
  const lbl18 = kit.label(scene, '18 STOREYS', [DX + 6, (CORES[3].base + TOP) / 2, DZ + 4], 9, { color: '#ffd84a' }); lbl18.visible = false;
  // heritage + bank (S13), scaffold + entrance (S14)
  const lblHer = kit.label(scene, 'HERITAGE SITE 2006', [0, TOP + 14, 0], 9, { color: '#ffd84a' }); lblHer.visible = false;
  const bankSign = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshStandardMaterial({ map: cvTex(256, 48, g => { g.fillStyle = '#f26a21'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('BANK 2007', 128, 35); }), emissive: 0x552200 }));
  { const b = blocks[6]; bankSign.position.set(b.pos.x + 6.6, b.pos.y, b.pos.z); bankSign.rotation.y = Math.PI / 2; } scene.add(bankSign); bankSign.visible = false;
  const scaffold = new THREE.Group(); scene.add(scaffold); scaffold.visible = false;
  for (const b of blocks) { const s = new THREE.Mesh(new THREE.BoxGeometry(b.L + 2, 9, 15), new THREE.MeshBasicMaterial({ color: 0xd9a13a, wireframe: true })); s.position.copy(b.pos); s.rotation.y = b.d === 'z' ? Math.PI / 2 : 0; scaffold.add(s); }
  const entrance = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 10), new THREE.MeshStandardMaterial({ color: 0x9fd6ff, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.8 })); entrance.position.set(CORES[3].x + 8, CORES[3].base + 3, CORES[3].z + 8); scene.add(entrance); entrance.visible = false;
  const lblNew = kit.label(scene, 'NEW ENTRANCE', [CORES[3].x + 8, CORES[3].base + 10, CORES[3].z + 8], 2.6); lblNew.visible = false;
  // finale
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false; medal.position.set(10, TOP + 9, 6);
  { const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.7, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); disc.rotation.x = Math.PI / 2; medal.add(disc); kit.box(medal, [2, 6, 0.2], 0xd0302a, [-1.5, 4.4, -0.2]); kit.box(medal, [2, 6, 0.2], 0xffffff, [1.5, 4.4, -0.2]); }
  const lblForest = kit.label(scene, 'A CONCRETE FOREST', [10, TOP + 19, 6], 9, { color: '#ffd84a' }); lblForest.visible = false;
  const title = kit.label(scene, 'BANK OF GEORGIA HQ', [10, TOP + 27, 6], 10); title.visible = false;
  const sub = kit.label(scene, 'Tbilisi · 1975', [10, TOP + 20, 6], 5); sub.visible = false;
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const gBub = kit.bubble(scene, 'Close enough.', [0, 0, 0], 1.5); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const topOf = i => { const b = blocks[i]; return new THREE.Vector3(b.pos.x, b.pos.y + 3.5, b.pos.z); };
  const G1 = topOf(2), G2 = topOf(6);
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    waterTex.offset.set(0, -t * 0.03);
    cars.forEach(c => { const z = -400 + (((c.z0 + c.v * t) % 800) + 800) % 800; c.g.position.set(c.x, hAt(RX - 8) + 0.1, z); });
    show(mBub, t, 0.5, T0(1)); minister.rotation.y = Math.sin(t * 3) * 0.4;
    // S1-S4
    show(dumb, t, T0(1) + 0.3, T0(5)); if (dumb.visible) dumb.scale.y = Math.max(0.01, prog(t, T0(1) + 0.3, 1.0, ease.out));
    dirt.forEach((m, n) => { show(m, t, T0(3) + 0.3 + n * 0.2, T0(5)); });
    show(lblBye, t, T0(3) + 1.8, T0(5));
    const built = t >= T0(6);
    hill.forEach(h => { if (h.gone) return; let v = true, s = 1; if (h.under) { if (t >= T0(3) + 0.3 && t < T0(9)) v = false; if (t >= T0(9)) { s = prog(t, T0(9) + 0.3 + h.ph * D(9) * 0.6, 0.5, ease.back); v = s > 0.01; } } h.g.visible = v; if (v && h.under) h.g.scale.setScalar(Math.max(0.01, s) * 1); });
    bushes.forEach((m, n) => { const ta = T0(9) + 0.5 + (n / bushes.length) * D(9) * 0.6; m.visible = t >= ta; if (m.visible) m.scale.setScalar(Math.max(0.01, prog(t, ta, 0.4, ease.back))); });
    // S5 big tree, S6 cores + blocks
    show(bigTree, t, T0(5) + 0.4, T0(6) + 0.6); if (bigTree.visible && t > T0(6)) bigTree.scale.setScalar(14 * (1 - prog(t, T0(6), 0.6)) + 0.01);
    show(lblTree, t, T0(5) + 1.4, T0(6));
    cores.forEach((c, i) => { c.m.visible = built; c.m.scale.y = Math.max(0.01, prog(t, T0(6) + 0.1 + i * 0.12, 0.9, ease.out)); });
    order.forEach((bi, k) => { const b = blocks[bi]; const ta = T0(6) + 1.2 + k * (D(6) - 1.6) / blocks.length; const f = prog(t, ta, 0.55, ease.out); b.m.visible = built && f > 0; const slide = (1 - f) * 70 * (k % 2 ? 1 : -1); b.m.position.copy(b.pos); if (b.d === 'x') b.m.position.x += slide; else b.m.position.z += slide; });
    // S7 toys
    toys.forEach((q, n) => { const ta = T0(7) + 0.6 + n * 0.08; q.m.visible = t >= ta && t < T0(8) + 0.3; if (q.m.visible) { const f = prog(t, ta, 0.4, ease.in); q.m.position.set(q.x, q.y + (1 - f) * 6, q.z); q.m.rotation.set(0, q.ry, (1 - f) * 2); } });
    show(lblPile, t, T0(7) + 1.4, T0(8) + 0.3); show(lblPoint, t, T0(8) + 0.2, T0(9));
    // S10 two become one
    const s10 = t >= T0(10) && t < T0(11); arch.visible = mini.visible = s10;
    if (s10) { const k = prog(t, T0(10) + 1.0, D(10) * 0.6, ease.inOut); arch.position.set(AP.x - lerp(2.2, 0, k), AP.y, AP.z); mini.position.set(AP.x + lerp(2.2, 0, k), AP.y, AP.z); mini.scale.setScalar(Math.max(0.01, 1.1 * (1 - k))); arch.rotation.y = Math.sin(t * 4) * 0.2; hat.visible = true; if (k > 0.98) { hat.parent !== arch && arch.add(hat); } }
    lblA.position.set(arch.position.x, AP.y + 2.4, AP.z); lblM.position.set(mini.position.x, AP.y + 3.5, AP.z); show(lblA, t, T0(10) + 0.3, T0(10) + D(10) * 0.6); show(lblM, t, T0(10) + 0.5, T0(10) + D(10) * 0.6);
    show(lblAC, t, T0(10) + D(10) * 0.6, T0(11));
    // S12
    vis(dim, t, at(/^eighteen|^18/, T0(12)) ?? T0(12) + 1, T0(13)); if (dim.visible) dim.scale.set(1, 1, 1);
    show(lbl18, t, at(/^eighteen|^18/, T0(12)) ?? T0(12) + 1, T0(13));
    // S13-S14
    show(lblHer, t, (at(/^2006/, T0(13)) ?? T0(13) + 0.6), T0(13) + D(13) * 0.6);
    show(bankSign, t, at(/^2007/, T0(13)) ?? T0(13) + 3, T0(16) + 30);
    scaffold.visible = t >= T0(14) && t < T0(14) + D(14) * 0.6;
    show(entrance, t, (at(/^entrance/, T0(14)) ?? T0(14) + 1.6) - 0.3, 1e9); show(lblNew, t, at(/^entrance/, T0(14)) ?? T0(14) + 1.6, T0(15));
    // S15 Gus overshoots
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const u = prog(t, T0(15), D(15) * 0.75, ease.inOut); const p = new THREE.Vector3().lerpVectors(G1.clone().add(new THREE.Vector3(-30, 18, 30)), G2, u); p.y += Math.sin(u * Math.PI) * 10; gus.position.copy(p); gus.rotation.set(0, Math.atan2(G2.x - G1.x, G2.z - G1.z) - Math.PI / 2, 0); gus.userData.flap(t, u < 1); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(G2); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 2, gus.position.z); show(gBub, t, T0(15) + D(15) * 0.75, T0(16));
    next.position.set(gus.position.x, gus.position.y + 2, gus.position.z); show(next, t, T0(18) + 0.3, 1e9);
    show(medal, t, T0(16) + 0.6, T0(17)); medal.rotation.y = Math.sin(t * 2) * 0.5; show(lblForest, t, at(/^forest/, T0(16)) ?? T0(16) + 2, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const CEN = [12, 40, 0];
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), z = lerp(-260, 40, k); return { pos: [RX + 30, lerp(4, 10, k), z], look: [lerp(RX + 20, RX - 15, k), lerp(4, 8, k), z + lerp(40, -12, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 20, 0], radius: 120, radius2: 96, height: 10, height2: 30, a0: 1.9, a1: 0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [80, 30, 60], look: [0, 30, 0] }, to: { pos: [70, 30, 52], look: [0, 30, 0] }, push: 0.1, drift: 0.5 })
    .follow(T0(3), (t, u) => { const a = 0.8 + 1.6 * u; return { pos: [Math.sin(a) * 120, 70, Math.cos(a) * 120], look: [0, 25, 0] }; })
    .add({ t0: T0(4), from: { pos: [100, 40, -80], look: [0, 30, 0] }, to: { pos: [90, 40, -70], look: [0, 30, 0] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 30, 0], radius: 110, radius2: 90, height: 10, height2: 30, a0: 1.0, a1: 2.6, lookY: 10 }, push: 0 })
    .follow(T0(6), (t, u) => { const a = 2.4 - 1.8 * u, r = lerp(150, 120, u); return { pos: [CEN[0] + Math.sin(a) * r, lerp(30, 60, u), Math.cos(a) * r], look: [CEN[0], lerp(38, 44, u), 0] }; })
    .follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [RX - 20 + lerp(6, 3, k), hAt(RX - 20) + lerp(1.6, 2.2, k), 46 + lerp(7, 5, k)], look: [lerp(RX - 20, 20, k * k), lerp(hAt(RX - 20) + 1.2, 40, k * k), lerp(46, 0, k * k)] }; })
    .follow(T0(8), (t, u) => { const k = ease.out(u); return { pos: [lerp(130, 50, k), lerp(36, 54, k), lerp(30, 105, k)], look: [CEN[0], 44, 0] }; })
    .follow(T0(9), (t, u) => { const x = lerp(-60, 48, u); return { pos: [x, hAt(x) + 3, lerp(-6, 6, u)], look: [x + 18, hAt(x + 18) + 10, lerp(10, -10, u)] }; })
    .follow(T0(10), (t, u) => { const a = -0.9 + 1.8 * u; return { pos: [AP.x + Math.sin(a) * 9, AP.y + 2.4, AP.z + Math.cos(a) * 9], look: [AP.x, AP.y + 1.6, AP.z] }; })
    .add({ t0: T0(11), from: { pos: [-60, 60, 110], look: [CEN[0], 40, 0] }, to: { pos: [-50, 56, 96], look: [CEN[0], 40, 0] }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u), a = -0.6 + 1.6 * u; return { pos: [DX + Math.sin(a) * 60, lerp(CORES[3].base + 6, TOP + 20, k), DZ + Math.cos(a) * 60], look: [DX, lerp(CORES[3].base + 14, TOP - 6, k), DZ] }; })
    .add({ t0: T0(13), orbit: { center: [CEN[0], 0, 0], radius: 130, radius2: 110, height: 70, height2: 60, a0: 1.6, a1: 0.6, lookY: 46 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [CEN[0], 0, 0], radius: 100, radius2: 80, height: 34, height2: 26, a0: 0.4, a1: 1.6, lookY: 34 }, push: 0 })
    .follow(T0(15), (t, u) => { const p = gus.position; return { pos: [p.x + 7, p.y + 2.6, p.z + 6], look: [p.x, p.y, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [CEN[0], 0, 0], radius: 140, radius2: 118, height: 50, height2: 64, a0: 1.8, a1: 0.6, lookY: 58 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [CEN[0], 0, 0], radius: 150, radius2: 134, height: 30, height2: 44, a0: 0.6, a1: 1.7, lookY: 52 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [G2.x, G2.y, G2.z], radius: 6, radius2: 4.5, height: 2.2, height2: 1.5, a0: 1.0, a1: 3.4, lookY: 0.9 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(11), at(/^eighteen|^18/, T0(12)), at(/^2007/, T0(13)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, T0(3) + 1.8, T0(5) + 1.4, T0(7) + 1.4, T0(10) + D(10) * 0.6, T0(15) + D(15) * 0.75, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.2, type: 'ding' }); sfx.push({ t: T0(16) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

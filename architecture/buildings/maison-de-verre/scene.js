// Maison de Verre, Paris — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the house sits at the back of a courtyard: x -12..12, front (courtyard) facade z = -6, back (garden) facade z = -20.
// The old top-floor apartment sits at y 12..15.6 with a mansard roof above. The courtyard runs z -6..26; a street building
// (z 26..40) with an archway at x -3..3 separates it from the street (road z 44..56). The garden lies behind, z -20..-60.
import { instBoxes, instGeo, canvasTex, fbox, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, sun, hemi } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f4f7a, 0x8a3b4a, 0xd9a441, 0x3f6e5a, 0xe8e2d4, 0x6a4f8a, 0xc06a3a, 0x30343a];

  const HW = 12, ZF = -6, ZB = -20, ZM = (ZF + ZB) / 2, TOPY = 12, TOPH = 3.6;
  const FL = [0, 4.2, 8.6, 12];

  // ---------------- textures + materials ----------------
  const stoneTex = canvasTex(128, 112, (g, w, h) => {
    g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8caae'; for (let y = 0; y < h; y += 22) g.fillRect(0, y, w, 2);
    g.fillStyle = '#cdbd9f'; g.fillRect(0, 0, w, 6);
    g.fillStyle = '#f3ead8'; g.fillRect(34, 12, 60, 88);
    g.fillStyle = '#3a4858'; g.fillRect(40, 18, 48, 76);
    g.fillStyle = '#8fa3b5'; g.fillRect(42, 20, 20, 30); g.fillRect(66, 20, 20, 30);
    g.fillStyle = '#e9e4da'; g.fillRect(62, 18, 4, 76); g.fillRect(40, 52, 48, 3);
    g.fillStyle = '#1d1f22'; g.fillRect(32, 80, 64, 4); g.fillRect(32, 96, 64, 3); for (let x = 34; x < 96; x += 6) g.fillRect(x, 80, 2, 18);
  });
  const shopTex = canvasTex(128, 144, (g, w, h) => {
    g.fillStyle = '#e1d3b8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2f3b33'; g.fillRect(10, 24, 108, 12);
    g.fillStyle = '#2a3440'; g.fillRect(14, 44, 100, 100);
    g.fillStyle = '#7f98ab'; g.fillRect(18, 48, 44, 60); g.fillRect(66, 48, 44, 60);
    g.fillStyle = '#f2d9a0'; g.fillRect(22, 112, 86, 6);
  });
  const roofTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#7b8896'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#69757f'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 2, h);
    g.fillStyle = '#e6e0d2'; g.fillRect(22, 20, 20, 28); g.fillStyle = '#3a4858'; g.fillRect(25, 24, 14, 22);
  });
  const blockTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#9aa6ad'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 30); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#dceaf0'); gr.addColorStop(1, '#b8cdd8');
    g.fillStyle = gr; g.fillRect(4, 4, 56, 56);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 18, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(140,170,185,0.7)'; g.beginPath(); g.arc(32, 32, 10, 0, Math.PI * 2); g.stroke();
  });
  const perfTex = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#8e969c'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    for (let y = 4; y < h; y += 8) for (let x = 4 + ((y / 8) % 2) * 4; x < w; x += 8) { g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill(); }
  });
  perfTex.repeat.set(3, 4);
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 });
  const shopM = new THREE.MeshStandardMaterial({ map: shopTex, roughness: 0.8 });
  const roofM = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.7 });
  const plainStone = kit.mat(0xe2d5bb);
  const oldStoneM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, color: 0xe0c896 });
  const oldPlain = kit.mat(0xd8c08e);
  const flatRoof = kit.mat(0x8a96a2);
  const blockM = new THREE.MeshStandardMaterial({ map: blockTex, emissive: 0xeaf4ff, emissiveMap: blockTex, emissiveIntensity: 0.2, roughness: 0.25, metalness: 0.05 });
  const clearM = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  const perfM = new THREE.MeshStandardMaterial({ map: perfTex, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.45 });
  const steelM = new THREE.MeshStandardMaterial({ color: 0x33404c, metalness: 0.45, roughness: 0.45 });
  const rubberM = kit.mat(0x2e3236);
  const studM = kit.mat(0x474c52);
  const occ = [];

  // ---------------- ground, street, city ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  flat(4000, 4000, 0, -0.02, 0, kit.mat(0xcfc6b4));
  flat(800, 12, 0, 0.0, 50, kit.mat(0x4a4d52));                       // road
  { const L = []; for (let x = -400; x < 400; x += 6) L.push({ p: [x, 0.02, 50], s: [3, 0.02, 0.25] }); instBoxes(scene, kit.mat(0xf2f0e8), L, false); }
  for (const z of [42, 58]) kit.box(scene, [800, 0.18, 4], 0, [0, 0, z], { material: kit.mat(0xd9d2c2) });
  flat(24, 32, 0, 0.01, 10, kit.mat(0xb9b0a0));                       // courtyard paving
  { const L = []; for (let x = -11.5; x < 12; x += 1.5) for (let z = -5; z < 26; z += 1.5) L.push({ p: [x, 0.02, z], s: [1.35, 0.03, 1.35] }); instBoxes(scene, kit.mat(0xc8bfae), L, false); }
  flat(24, 40, 0, 0.01, -40, kit.mat(0x8fc06a));                      // garden lawn

  // Haussmann-style blocks with mansard roofs
  const hBlock = (x0, x1, z0, z1, h, opts = {}) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const shop = opts.shop ? 4.5 : 0;
    if (shop) occ.push(fbox(scene, [w, shop, d], [cx, 0, cz], shopM, flatRoof, 4, 4.5, opts.endMat));
    const b = fbox(scene, [w, h - shop, d], [cx, shop, cz], stoneM, flatRoof, 4, 3.5, opts.endMat); occ.push(b);
    kit.box(scene, [w + 0.6, 0.5, d + 0.6], 0, [cx, h - 0.3, cz], { material: plainStone });
    if (!opts.noRoof) { const r = fbox(scene, [w - 1.6, 3.2, d - 1.6], [cx, h, cz], roofM, flatRoof, 3, 3.2); occ.push(r);
      for (let x = x0 + 3; x < x1 - 2; x += 7) kit.box(scene, [1.2, 2.2, 0.8], 0xb7754f, [x, h + 3.2, cz]); }
  };
  // street building (courtyard side) with the archway at x -3..3
  hBlock(-160, -3, 26, 40, 21, { shop: true, endMat: plainStone });
  hBlock(3, 160, 26, 40, 22, { shop: true, endMat: plainStone });
  occ.push(fbox(scene, [6, 15, 14], [0, 6, 33], stoneM, flatRoof, 3, 3.5));
  kit.box(scene, [6.2, 3.2, 12.6], 0, [0, 21, 33], { material: roofM });
  kit.box(scene, [6, 0.6, 14], 0, [0, 5.6, 33], { material: plainStone });
  // big doors, swung open
  for (const s of [-1, 1]) { const dg = new THREE.Group(); dg.position.set(s * 3, 0, 40); scene.add(dg); kit.box(dg, [0.25, 5.4, 3], 0x2f4a3a, [0, 0, -1.5]); dg.rotation.y = 0; }
  // opposite side of the street
  { const r = rng(4); let x = -160; while (x < 160) { const w = 14 + Math.floor(r() * 3) * 4; hBlock(x, x + w, 60, 78, 19 + Math.floor(r() * 3) * 1.5, { shop: true }); x += w; } }
  // side + back neighbours around the courtyard and garden
  hBlock(-60, -12, -70, 26, 20, { endMat: stoneM });
  hBlock(12, 60, -70, 26, 21, { endMat: stoneM });
  hBlock(-12, 12, -82, -60, 19);
  // farther city fill
  { const r = rng(9), L = [], R = []; for (let x = -300; x < 300; x += 24) for (let z = -300; z < 300; z += 24) {
      if (z > -100 && z < 100 && Math.abs(x) < 80) continue; if (z > 20 && z < 100) continue;
      const h = 16 + r() * 8; L.push({ p: [x + 12, h / 2, z + 12], s: [20, h, 20] }); R.push({ p: [x + 12, h + 1.4, z + 12], s: [17, 2.8, 17] }); }
    instBoxes(scene, kit.mat(0xe4d8c0), L); instBoxes(scene, kit.mat(0x7f8c99), R); }
  // awnings, cafe tables, plane trees, lamp posts
  { const ac = [0x2f5a45, 0x2b3f66, 0x6b2f3a, 0x8a6a2f]; const lists = ac.map(() => []);
    for (let x = -150; x < 150; x += 8) { if (Math.abs(x) < 6) continue; lists[Math.abs(Math.round(x / 8)) % 4].push({ p: [x, 3.6, 40.9], s: [6.5, 0.2, 1.8] }); lists[Math.abs(Math.round(x / 8) + 1) % 4].push({ p: [x + 3, 3.6, 59.1], s: [6.5, 0.2, 1.8] }); }
    lists.forEach((l, k) => instBoxes(scene, kit.mat(ac[k]), l, false));
    const T = [], C = []; for (let x = -60; x < 60; x += 5) { if (Math.abs(x) < 8) continue; T.push({ p: [x, 0.9, 42.3], s: [0.9, 0.08, 0.9] }); C.push({ p: [x, 0.45, 42.3], s: [0.12, 0.9, 0.12] }); }
    instBoxes(scene, kit.mat(0x2a2a2a), T, false); instBoxes(scene, kit.mat(0x2a2a2a), C, false);
    const tr = new THREE.CylinderGeometry(0.22, 0.3, 3.2, 6); tr.translate(0, 1.6, 0); const cr = new THREE.IcosahedronGeometry(2.6, 0); cr.translate(0, 5.6, 0);
    const TL = []; for (let x = -150; x < 150; x += 11) TL.push({ p: [x, 0, 58.6], s: [1, 1, 1] });
    instGeo(scene, tr, kit.mat(0x8a7a62), TL); instGeo(scene, cr, kit.mat(0x6f9e55), TL);
    const LP = []; for (let x = -150; x < 150; x += 16) LP.push({ p: [x + 5, 2.2, 43.4], s: [0.15, 4.4, 0.15] });
    instBoxes(scene, kit.mat(0x1f2326), LP, false); }
  const cafeSit = []; { const r = rng(14); for (let x = -56; x < 56; x += 5) { if (Math.abs(x) < 8 || r() > 0.7) continue; const p = local(kit, scene, [x + 0.7, 0, 42.6], CLOTH[Math.floor(r() * 8)], 0.95); p.scale.y = 0.75; cafeSit.push({ p, ph: r() * 6 }); } }
  const walkers = []; { const r = rng(18); for (let k = 0; k < 60; k++) { const side = k % 2; walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), z: side ? 57.2 + r() * 1.2 : 41 + r() * 0.6, x0: -150 + r() * 300, v: (r() > 0.5 ? 1 : -1) * (1.1 + r() * 0.8), ph: r() * 9 }); } }
  const cars = []; { const cc = [0x2f4f7a, 0xe8e2d4, 0x3a3f47, 0x7a8a95, 0xd9a441, 0x5a7a5a, 0x8a3b4a]; for (let k = 0; k < 18; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], cc[k % cc.length], dirn > 0 ? 0 : Math.PI); cars.push({ c, z: dirn > 0 ? 46.8 : 53.2, x0: -160 + k * 19, v: dirn * (11 + (k % 3) * 2) }); } }
  // courtyard: planters, small trees, bicycle rack, two residents strolling
  for (const [x, z] of [[-10, 22], [10, 22], [-10.4, 0], [10.4, 0]]) { kit.box(scene, [1.4, 0.8, 1.4], 0x8d8478, [x, 0, z]); kit.tree(scene, [x, 0.8, z], 0.9); }
  const yardFolk = []; for (let k = 0; k < 2; k++) yardFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k * 3 + 1], 1), x: k ? 8.4 : -8.6, ph: k * 2.3 });
  // garden trees
  { const r = rng(31); for (let k = 0; k < 10; k++) kit.tree(scene, [(k % 2 ? 1 : -1) * (7 + r() * 4), 0, -28 - r() * 28], 1.5 + r() * 0.7); }

  // ---------------- the old townhouse (lower floors as removable stone blocks) ----------------
  const oldBlocks = [];
  { const bw = 4, bh = 4, bd = (ZF - ZB) / 3;
    for (let fx = 0; fx < 6; fx++) for (let fy = 0; fy < 3; fy++) for (let fz = 0; fz < 3; fz++) {
      if (fz === 1 && fx > 0 && fx < 5) continue;
      const p = V3(-HW + bw / 2 + fx * bw, fy * bh, ZB + bd / 2 + fz * bd);
      const m = fbox(scene, [bw, bh, bd], [p.x, p.y, p.z], oldStoneM, oldPlain, 4, 4);
      oldBlocks.push({ m, p: m.position.clone(), d: (2 - fy) * 0.25 + ((fx * 7 + fz * 3) % 6) * 0.11, sx: Math.sign(p.x + 0.01), k: fx + fy * 6 + fz * 18 });
    } }
  // the top-floor apartment that never moved
  const top = new THREE.Group(); scene.add(top);
  occ.push(fbox(top, [HW * 2, TOPH, ZF - ZB], [0, TOPY, ZM], oldStoneM, oldPlain, 4, 3.6));
  kit.box(top, [HW * 2 + 0.6, 0.45, ZF - ZB + 0.6], 0, [0, TOPY + TOPH - 0.2, ZM], { material: plainStone });
  kit.box(top, [HW * 2 + 0.4, 0.35, ZF - ZB + 0.4], 0, [0, TOPY - 0.1, ZM], { material: plainStone });
  occ.push(fbox(top, [HW * 2 - 1.6, 3.4, ZF - ZB - 1.6], [0, TOPY + TOPH, ZM], roofM, flatRoof, 3, 3.4));
  for (const x of [-8, 0.5, 8]) kit.box(top, [1.3, 2.4, 0.9], 0xb7754f, [x, TOPY + TOPH + 3.4, ZM]);
  // tenant's balcony + tenant
  kit.box(top, [3.6, 0.2, 1.0], 0xd8cbb0, [0, TOPY + 0.1, ZF + 0.5]);
  { const L = []; for (let x = -1.7; x <= 1.71; x += 0.2) L.push({ p: [x, TOPY + 0.75, ZF + 0.95], s: [0.05, 0.9, 0.05] }); L.push({ p: [0, TOPY + 1.2, ZF + 0.95], s: [3.6, 0.06, 0.06] }); instBoxes(top, kit.mat(0x1d1f22), L, false); }
  kit.box(top, [0.45, 0.4, 0.45], 0xb7754f, [1.3, TOPY + 0.3, ZF + 0.55]); const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), kit.mat(0xd96a8a)); flower.position.set(1.3, TOPY + 0.95, ZF + 0.55); top.add(flower);
  const tenant = local(kit, top, [-0.4, TOPY + 0.2, ZF + 0.45], 0x8a6fb0, 1.0);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.26, 0.14, 10), kit.mat(0x5a3f7a)); hat.position.y = 1.72; tenant.add(hat);
  // naive version: a plain new box (S1)
  const plainBox = kit.box(scene, [HW * 2, 16, ZF - ZB], 0xf2f2ee, [0, 0, ZM]); plainBox.visible = false;
  const plainWin = (() => { const L = []; for (let x = -10; x <= 10; x += 4) for (let y = 2; y < 15; y += 4) L.push({ p: [x, y, ZF + 0.05], s: [2.2, 2, 0.1] }); return instBoxes(scene, kit.mat(0x7f98ab), L, false); })(); plainWin.visible = false;
  // dust puffs
  const dustM = new THREE.MeshStandardMaterial({ color: 0xe8dcc4, transparent: true, opacity: 0.8, depthWrite: false });
  const dust = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustM); m.visible = false; scene.add(m); dust.push({ m, x: -11 + (k * 3.7) % 22, z: ZF + 1 + (k % 4) * 2, ph: (k * 0.13) % 1 }); }

  // ---------------- steel frame (S4 on) ----------------
  const COLX = [-11.4, -3.8, 3.8, 11.4], COLZ = [-7, -13, -19];
  const cols = [];
  COLX.forEach((x, i) => COLZ.forEach((z, j) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.42, 1, 0.07], 0, [0, 0, 0.2], { material: steelM }); kit.box(g, [0.42, 1, 0.07], 0, [0, 0, -0.2], { material: steelM }); kit.box(g, [0.07, 1, 0.4], 0, [0, 0, 0], { material: steelM });
    cols.push({ g, d: (i + j * 4) * 0.09 });
  }));
  const beams = COLZ.map(z => kit.box(scene, [HW * 2, 0.5, 0.35], 0, [0, TOPY - 0.5, z], { material: steelM }));
  // rivets on the courtyard-facing flanges (S14 on)
  const RIV = []; COLX.forEach(x => COLZ.forEach(z => { for (let y = 0.3; y < TOPY - 0.2; y += 0.28) for (const dx of [-0.13, 0.13]) RIV.push({ x: x + dx, y, z: z + 0.245 }); }));
  const rivets = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.04, 0), kit.mat(0x56636e, { metalness: 0.5, roughness: 0.4 }), RIV.length); rivets.frustumCulled = false; scene.add(rivets);
  const _o = new THREE.Object3D();
  const setRivets = (t, t0) => { RIV.forEach((r, i) => { const k = t0 == null ? 1 : prog(t, t0 + (r.y / TOPY) * 1.4, 0.25, ease.back); _o.position.set(r.x, r.y, r.z); _o.scale.setScalar(Math.max(0.001, k)); _o.updateMatrix(); rivets.setMatrixAt(i, _o.matrix); }); rivets.instanceMatrix.needsUpdate = true; };

  // ---------------- the new house: three storeys that slide in (S5) ----------------
  const storeys = [0, 1, 2].map(k => { const g = new THREE.Group(); scene.add(g); return g; });
  const [G0, G1, G2] = storeys;
  // slabs
  kit.box(G0, [HW * 2, 0.12, ZF - ZB], 0, [0, 0, ZM], { material: rubberM });
  kit.box(G1, [HW * 2, 0.35, ZF - ZB], 0, [0, FL[1] - 0.35, ZM], { material: kit.mat(0x9a8f80) });
  kit.box(G1, [HW * 2, 0.04, ZF - ZB], 0, [0, FL[1], ZM], { material: kit.mat(0x2e3236) });
  // storey 2 slab with a hole for the ship's stair (x -9.2..-6.8, z -17..-14.5)
  { const m = kit.mat(0x9a8f80), y = FL[2] - 0.35;
    kit.box(G2, [2.8, 0.35, 14], 0, [-10.6, y, ZM], { material: m });
    kit.box(G2, [18.8, 0.35, 14], 0, [2.6, y, ZM], { material: m });
    kit.box(G2, [2.4, 0.35, 3], 0, [-8, y, -18.5], { material: m });
    kit.box(G2, [2.4, 0.35, 8.5], 0, [-8, y, -10.25], { material: m }); }
  // rubber studs on the ground floor
  { const L = []; for (let x = -11.6; x < 11.6; x += 0.26) for (let z = -19.6; z < -6.3; z += 0.26) L.push({ p: [x, 0.13, z] });
    const sg = new THREE.CylinderGeometry(0.055, 0.06, 0.035, 8); instGeo(G0, sg, studM, L, false); }
  // clear glass fronts per storey (S5-S6), front + back
  const clears = [];
  storeys.forEach((g, k) => { const y0 = FL[k], h = FL[k + 1] - FL[k]; for (const z of [ZF, ZB]) { const m = new THREE.Mesh(new THREE.BoxGeometry(HW * 2, h, 0.08), clearM); m.position.set(0, y0 + h / 2, z); g.add(m); clears.push(m); }
    const L = []; for (let x = -HW; x <= HW; x += 2) for (const z of [ZF, ZB]) L.push({ p: [x, y0 + h / 2, z], s: [0.12, h, 0.14] }); for (const z of [ZF, ZB]) L.push({ p: [0, y0 + h - 0.08, z], s: [HW * 2, 0.16, 0.16] }); instBoxes(g, steelM, L, false); });
  // ground floor: clinic
  kit.box(G0, [4, 1.1, 1], 0xd8d2c6, [-0.5, 0.12, -10]);                       // reception desk
  kit.box(G0, [4.2, 0.08, 1.2], 0x9a7a52, [-0.5, 1.22, -10]);
  for (const x of [-9, -6]) { kit.box(G0, [2.6, 0.5, 0.7], 0x6a7a86, [x, 0.12, -18.6]); kit.box(G0, [2.6, 0.7, 0.15], 0x6a7a86, [x, 0.62, -18.95]); }
  for (const [x, z] of [[-11, -8], [1.8, -18.8]]) { kit.box(G0, [0.6, 0.6, 0.6], 0xb7754f, [x, 0.12, z]); kit.tree(G0, [x, 0.7, z], 0.5); }
  const patients = [[-9.6, -17.6, 0x2f4f7a], [-8.2, -17.8, 0xd9a441], [-6.4, -17.5, 0x3f6e5a], [-5, -17.9, 0xc06a3a]].map(([x, z, c]) => { const p = local(kit, G0, [x, 0.12, z], c, 1); p.scale.y = 0.8; return p; });
  const doctor = local(kit, G0, [-0.5, 0.12, -11.3], 0xf4f4f0, 1);
  // private stair (x 6..8.4, z -10.5..-18), behind the pivoting screen
  { const L = []; for (let k = 0; k < 14; k++) L.push({ p: [7.2, 0.12 + (k + 0.5) * 0.3, -10.8 - k * 0.52], s: [2.4, 0.08, 0.6] }); instBoxes(G0, rubberM, L, false);
    kit.box(G0, [0.12, 4.6, 0.12], 0, [8.5, 0.12, -14], { material: steelM }).rotation.x = 0.53;
    const R = []; for (let k = 0; k < 14; k++) R.push({ p: [8.45, 0.12 + (k + 0.5) * 0.3 + 0.9, -10.8 - k * 0.52], s: [0.04, 1.8, 0.04] }); instBoxes(G0, steelM, R, false); }
  const screenPiv = new THREE.Group(); screenPiv.position.set(5, 0.14, -9.6); G0.add(screenPiv);
  { const pg = new THREE.BoxGeometry(3.9, 3.9, 0.05); pg.translate(1.95, 1.95, 0); const pm = new THREE.Mesh(pg, perfM); pm.castShadow = true; screenPiv.add(pm);
    kit.box(screenPiv, [3.9, 0.08, 0.1], 0, [1.95, 3.86, 0], { material: steelM }); kit.box(screenPiv, [0.08, 3.9, 0.1], 0, [0.04, 0, 0], { material: steelM }); }
  const lampsM = new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffc878, emissiveIntensity: 0.2 });
  const lamps = []; for (const [g, y] of [[G0, FL[1] - 0.5], [G1, FL[2] - 0.6], [G2, FL[3] - 0.5]]) for (const x of [-7, 0, 7]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), lampsM); l.position.set(x, y, -12); g.add(l); lamps.push(l); }
  // first floor: salon with sliding perforated screens, rotating cupboards, bookshelf wall, sofa
  kit.box(G1, [6, 0.05, 4], 0xa86a4a, [1, FL[1] + 0.02, -9.5]);
  kit.box(G1, [3.6, 0.5, 1.1], 0x55606a, [1, FL[1], -8]); kit.box(G1, [3.6, 0.6, 0.3], 0x55606a, [1, FL[1] + 0.5, -7.5]);
  { const B = [], bc = [0xc06a3a, 0x2f4f7a, 0xd9a441, 0x3f6e5a, 0x8a3b4a, 0xe8e2d4]; const BL = bc.map(() => []); const r = rng(5);
    kit.box(G1, [14, 4.2, 0.5], 0x8a6a4a, [2, FL[1], -19.5]);
    for (let s = 0; s < 4; s++) for (let x = -4.8; x < 8.8; x += 0.18) if (r() > 0.12) BL[Math.floor(r() * 6)].push({ p: [x, FL[1] + 0.3 + s * 1 + 0.35, -19.15], s: [0.14, 0.6 + r() * 0.2, 0.3] });
    BL.forEach((l, k) => instBoxes(G1, kit.mat(bc[k]), l, false)); }
  const slides = []; for (let k = 0; k < 4; k++) { const g = new THREE.Group(); G1.add(g); const pm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 0.05), perfM); pm.position.y = FL[1] + 1.85; g.add(pm); kit.box(g, [2.2, 0.08, 0.1], 0, [0, FL[1] + 3.66, 0], { material: steelM }); slides.push({ g, x0: -9 + k * 2.4, ph: k * 1.3 }); }
  kit.box(G1, [12, 0.1, 0.16], 0, [-5.4, FL[2] - 0.55, -12.4], { material: steelM });
  const swings = []; for (let k = 0; k < 2; k++) { const g = new THREE.Group(); g.position.set(5.5 + k * 3.2, 0, -12.4); G1.add(g); const pg = new THREE.BoxGeometry(1.5, 3.6, 0.05); pg.translate(0.75, FL[1] + 1.85, 0); g.add(new THREE.Mesh(pg, perfM)); swings.push({ g, ph: k * 1.7 }); }
  const cupboards = []; for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.set(-3 + k * 2.6, FL[1], -15.6); G1.add(g);
    kit.box(g, [1.6, 2.6, 0.7], 0xe8e2d4, [0, 0, 0]); kit.box(g, [1.5, 2.5, 0.05], 0xb07a4a, [0, 0.05, 0.36]); kit.box(g, [1.5, 2.5, 0.05], 0x2f4f7a, [0, 0.05, -0.36]);
    const sh = []; for (let s = 0; s < 3; s++) sh.push({ p: [0, 0.5 + s * 0.75, -0.42], s: [1.3, 0.05, 0.12] }); instBoxes(g, kit.mat(0xe8e2d4), sh, false);
    cupboards.push({ g, ph: k * 0.45 }); }
  const family = [[-1, -10.9, 0xd96a8a], [3.5, -10.6, 0x3f6e5a], [-1, -13.5, 0xd9a441]].map(([x, z, c], k) => ({ p: local(kit, G1, [x, FL[1], z], c, k === 2 ? 0.7 : 1), x, z, ph: k * 1.9 }));
  // ship's stair from the salon up to the bedroom (hinged at the top, folds up against the ceiling)
  const ladder = new THREE.Group(); ladder.position.set(-8, FL[2] - 0.35, -17); G1.add(ladder);
  const LL = 4.85; for (const x of [-0.6, 0.6]) kit.box(ladder, [0.08, LL, 0.16], 0, [x, -LL, 0], { material: steelM });
  { const L = []; for (let k = 1; k < 13; k++) L.push({ p: [0, -k * LL / 13, 0], s: [1.2, 0.06, 0.26] }); instBoxes(ladder, rubberM, L, false); }
  // second floor: bedroom
  kit.box(G2, [3, 0.6, 4], 0xe8e2d4, [4, FL[2], -16]); kit.box(G2, [3, 0.4, 1.2], 0x8a6fb0, [4, FL[2] + 0.6, -14.8]); kit.box(G2, [3.2, 1.4, 0.2], 0x8a6a4a, [4, FL[2], -18.1]);
  kit.box(G2, [2, 2.6, 0.7], 0x55606a, [-1, FL[2], -18.8]);
  const sleeper = local(kit, G2, [0.5, FL[2], -12], 0x6a4f8a, 1);
  // interior light so the cutaway shots read
  const inner = [new THREE.PointLight(0xfff2dc, 0, 30, 1.2), new THREE.PointLight(0xfff2dc, 0, 30, 1.2)];
  inner[0].position.set(0, 3.4, -11); inner[1].position.set(0, 7.6, -11); scene.add(...inner);

  // glass-block walls (instanced tiles, front and back)
  const mkTiles = (zf, back) => { const list = []; for (let y = 0; y < TOPY; y += 1) for (let x = -HW; x < HW; x += 1) { if (!back && x >= -10 && x < -8 && y < 3) continue; list.push({ x: x + 0.5, y: y + 0.5, z: zf + (back ? -0.05 : 0.05), d: (x + HW) / (2 * HW) * 0.6 + (y / TOPY) * 0.4 }); }
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.97, 0.97, 0.16), blockM, list.length); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); occ.push(m); return { m, list, back }; };
  const tilesF = mkTiles(ZF, false), tilesB = mkTiles(ZB, true);
  const backF = kit.box(scene, [HW * 2, TOPY, 0.06], 0, [0, 0, ZF - 0.12], { material: kit.mat(0xdfe6ea) }), backB = kit.box(scene, [HW * 2, TOPY, 0.06], 0, [0, 0, ZB + 0.12], { material: kit.mat(0xdfe6ea) });
  const doorF = kit.box(scene, [2, 3, 0.12], 0, [-9, 0, ZF + 0.05], { material: steelM });
  const setTiles = (T, t, t0, span) => { T.list.forEach((o, i) => { const k = t0 == null ? 1 : prog(t, t0 + o.d * span, 0.4, ease.out); _o.position.set(o.x, o.y, o.z); _o.rotation.set(0, (1 - k) * Math.PI / 2 + (T.back ? Math.PI : 0), 0); _o.scale.setScalar(Math.max(0.001, k)); _o.updateMatrix(); T.m.setMatrixAt(i, _o.matrix); }); T.m.instanceMatrix.needsUpdate = true; };
  // neighbours peering into the courtyard (S6)
  const peepers = [];
  { const spots = [[-12, 4.2, 18, 1], [-12, 7.7, 10, 1], [-12, 11.2, 2, 1], [-12, 4.2, -2, 1], [12, 4.2, 20, -1], [12, 7.7, 12, -1], [12, 11.2, 4, -1], [12, 14.7, 16, -1]];
    spots.forEach(([x, y, z, s], k) => { const p = local(kit, scene, [x, y, z], CLOTH[(k * 3) % 8], 1); p.rotation.z = -s * 0.25; p.visible = false; peepers.push({ p, x, s, k }); });
    [[-4, 7.7, 26], [4, 11.2, 26], [8, 4.2, 26]].forEach(([x, y, z], k) => { const p = local(kit, scene, [x, y, z], CLOTH[(k * 5 + 2) % 8], 1); p.rotation.x = -0.25; p.visible = false; peepers.push({ p, z, k: k + 8 }); }); }

  // ---------------- Gus + jigsaw (S15) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GSF = 1.4, GJ = V3(2.6, 0, 7), GUSJ = V3(5.0, 0.02, 7.6), GUSF = V3(-3, 0.02, 4.5);
  const puzzle = new THREE.Group(); puzzle.position.copy(GJ); scene.add(puzzle); puzzle.visible = false;
  kit.box(puzzle, [2.7, 0.1, 2.7], 0x8a6a4a, [0, 0, 0]);
  { const L = []; for (const s of [-1, 1]) { L.push({ p: [s * 1.3, 0.16, 0], s: [0.12, 0.14, 2.7] }); L.push({ p: [0, 0.16, s * 1.3], s: [2.7, 0.14, 0.12] }); } instBoxes(puzzle, kit.mat(0x5a4030), L, false); }
  const pieces = []; for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.58), blockM); m.castShadow = true; puzzle.add(m);
    const tx = -0.93 + (k % 4) * 0.62, tz = -0.93 + Math.floor(k / 4) * 0.62; const pile = V3(-1.9 + (k % 2) * 0.12, 0.05 + k * 0.08, -0.9 - (k % 3) * 0.1); pieces.push({ m, tx, tz, pile, r: (k * 0.37) % 1 }); }
  const held = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.08), blockM); held.visible = false; scene.add(held);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.1, Y2 = 0.62;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fd0ff';
  const wn = {
    home: wAt(/^home/i, 0), refuses: wAt(/^refuse/i, 0), fresh: wAt(/^fresh/i, 1), knock: wAt(/^knock/i, 1),
    lease: wAt(/^lease/i, 2), budge: wAt(/^(won|budge)/i, 2), keep: wAt(/^keep/i, 3), remove: wAt(/^remove/i, 3),
    steel4: wAt(/^steel/i, 4), prop: wAt(/^prop/i, 4), slide5: wAt(/^slide/i, 5), three: wAt(/^(three|3)/i, 5),
    watch: wAt(/^watch/i, 6), clear: wAt(/^clear/i, 6), blocks: wAt(/^block/i, 7), glass7: wAt(/^glass/i, 7), blur: wAt(/^blur/i, 7), light7: wAt(/^light/i, 7),
    two: wAt(/^(two|2)/i, 8), glowing: wAt(/^glow/i, 8), back8: wAt(/^back/i, 8),
    clinic: wAt(/^clinic/i, 9), family: wAt(/^family/i, 9), hides: wAt(/^hide/i, 10), day: wAt(/^day/i, 10), night: wAt(/^night/i, 10), swings10: wAt(/^swing/i, 10),
    moves: wAt(/^move/i, 11), fun: wAt(/^fun/i, 11), slide12: wAt(/^slide/i, 12), spin: wAt(/^spin/i, 12),
    folds: wAt(/^fold/i, 13), rubber: wAt(/^rubber/i, 14), rivet: wAt(/^rivet/i, 14), steel14: wAt(/^steel/i, 14),
    jigsaw: wAt(/^jigsaw/i, 15), same: wAt(/^same/i, 15), instantly: wAt(/^instant/i, 15), finishes: wAt(/^finish/i, 15), because: wAt(/^because/i, 15),
    nineteen: wAt(/^(nineteen|1932)/i, 16), sits: wAt(/^sits/i, 16),
  };
  // ---------------- timeline ----------------
  const tDone = (wn.finishes ?? T0(15) + 2) - 0.1;
  const tCrumble = T0(1) + 1.2, tRemove = (wn.remove ?? T0(3) + 1.8) - 0.2;
  const tCol = T0(4) + 0.2;
  const tSlide = T0(5) + 0.1;
  const tFlipF = (wn.blocks ?? T0(7) + 2) - 0.9, tFlipB = T0(8) + 0.5;
  const tNight = (wn.swings10 ?? T0(10) + 2.6) - 0.2;
  
  const tRiv = (wn.rivet ?? T0(14) + 2.6) - 0.9;
  H(lbl('HOME + CLINIC', { color: YEL }), wn.home ?? 1.0, (wn.refuses ?? 3.6) - 0.1, 0, Y1, 0.09);
  H(lbl("WON'T LEAVE", { color: ORG }), wn.refuses ?? 3.6, T0(1), 0, Y1, 0.1);
  H(lbl('START FRESH'), wn.knock ?? T0(1) + 1.2, T0(2), 0, Y1, 0.1);
  H(lbl('LEASE', { color: BLU }), wn.lease ?? T0(2) + 2.2, T0(3), 0, Y2, 0.08);
  H(lbl('NOT MOVING', { color: ORG }), wn.budge ?? T0(2) + 3.2, T0(3), 0, Y1, 0.1);
  H(lbl('KEEP THE TOP', { color: YEL }), wn.keep ?? T0(3) + 1.2, T0(4), 0, Y1, 0.09);
  H(lbl('STEEL PROPS', { color: YEL }), wn.steel4 ?? T0(4), T0(5), 0, Y1, 0.1);
  H(lbl('3 FLOORS', { color: YEL }), wn.three ?? T0(5) + 1.5, T0(6), 0, Y1, 0.11);
  H(lbl('NO PRIVACY', { color: ORG }), wn.watch ?? T0(6) + 2.6, T0(7), 0, Y1, 0.1);
  H(lbl('GLASS BLOCKS', { color: YEL }), wn.glass7 ?? T0(7) + 1.5, T0(8), 0, Y1, 0.09);
  H(lbl('BLURRED VIEW', { color: BLU }), wn.blur ?? T0(7) + 3, T0(8), 0, Y2, 0.08);
  H(lbl('2 GLASS WALLS', { color: YEL }), wn.two ?? T0(8) + 0.1, T0(9), 0, Y1, 0.09);
  H(lbl('HOME', { color: YEL }), wn.family ?? T0(9) + 3.2, T0(10), 0, Y1, 0.1);
  H(lbl('CLINIC', { color: BLU }), wn.clinic ?? T0(9) + 1.6, T0(10), 0, Y2, 0.1);
  H(lbl('DAY: HIDDEN', { color: YEL }), wn.hides ?? T0(10) + 1.2, tNight + 0.15, 0, Y1, 0.09);
  H(lbl('NIGHT: OPEN', { color: BLU }), tNight + 0.2, T0(11), 0, Y1, 0.09);
  H(lbl('IT ALL MOVES', { color: YEL }), wn.moves ?? T0(11) + 2.4, T0(12), 0, Y1, 0.09);
  H(lbl('SLIDE', { color: YEL }), wn.slide12 ?? T0(12) + 1.2, T0(13), 0, Y1, 0.1);
  H(lbl('SPIN', { color: BLU }), wn.spin ?? T0(12) + 2.8, T0(13), 0, Y2, 0.1);
  H(lbl('FOLDS AWAY', { color: YEL }), wn.folds ?? T0(13) + 1.4, T0(14), 0, Y1, 0.1);
  H(lbl('RUBBER', { color: YEL }), wn.rubber ?? T0(14) + 1.2, T0(15), 0, Y1, 0.1);
  H(lbl('RIVETS', { color: BLU }), wn.rivet ?? T0(14) + 2.8, T0(15), 0, Y2, 0.1);
  H(lbl('DONE!', { color: YEL }), tDone + 0.8, T0(16), 0, Y1, 0.12);
  H(lbl('ALL THE SAME', { color: BLU }), wn.same ?? T0(15) + 3.6, T0(16), 0, Y2, 0.085);
  H(lbl('1932', { color: YEL }), wn.nineteen ?? T0(16) + 1.6, T0(17), 0, Y1, 0.12);
  H(lbl('MAISON DE VERRE'), T0(17) + 0.3, END + 1, 0, 1.3, 0.075);
  H(lbl('Paris · 1932', { color: '#ffe9c2' }), T0(17) + 0.8, T0(18), 0, 0.92, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.5, END + 1, 0.3, -0.42, 0.085);

  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });

  on(t => {
    const gold = t < T0(16) ? 0 : t < T0(17) ? 0.45 * prog(t, T0(16) + 0.3, 3) : lerp(0.45, 1, prog(t, T0(17), 1.2));
    setGolden(gold);
    const night = t >= T0(10) && t < T0(11) ? prog(t, tNight, 0.7) : 0;
    hemi.intensity = (1.5 - 0.5 * gold) * (1 - 0.45 * night);
    sun.intensity = 2.6 * (1 - 0.6 * night);
    camera.near = 0.1;
    // street life
    cars.forEach(o => { const x = ((o.x0 + t * o.v + 160) % 320 + 320) % 320 - 160; o.c.position.set(x, 0, o.z); });
    walkers.forEach(o => { const x = ((o.x0 + t * o.v + 150) % 300 + 300) % 300 - 150; o.p.position.set(x, 0.18 + Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    cafeSit.forEach(o => { o.p.rotation.z = 0.06 * Math.sin(t * 2.4 + o.ph); });
    yardFolk.forEach(o => { const z = 12 + 9 * Math.sin(t * 0.35 + o.ph); o.p.position.set(o.x, Math.abs(Math.sin(t * 6 + o.ph)) * 0.06, z); o.p.rotation.y = Math.cos(t * 0.35 + o.ph) > 0 ? 0 : Math.PI; o.p.visible = !(t >= T0(15)); });
    // tenant: always on the balcony (hidden while the naive demolition plays)
    const naive = t >= T0(1) && t < T0(2);
    const crum = naive ? prog(t, tCrumble, 1.6, ease.in) : 0;
    tenant.visible = !naive;
    tenant.rotation.y = t >= T0(2) && t < T0(3) ? 0.55 * Math.sin(t * 9) : t >= T0(16) ? 0.3 * Math.sin(t * 3) : 0.15 * Math.sin(t * 1.3);
    tenant.rotation.z = t >= T0(16) ? 0.12 * Math.sin(t * 6) : 0;
    tenant.position.y = TOPY + 0.2 + (t >= T0(16) ? Math.abs(Math.sin(t * 6)) * 0.12 : 0);
    // top apartment: falls in the naive version, otherwise fixed
    top.position.y = -TOPY * crum; top.visible = crum < 0.98;
    top.rotation.z = 0.06 * crum;
    // old lower floors
    oldBlocks.forEach(o => {
      let k = 0, vis = true;
      if (naive) { const c = prog(t, tCrumble + o.d * 0.6, 1.0, ease.in); o.m.position.set(o.p.x + o.sx * c * 2, o.p.y - c * (o.p.y + 2), o.p.z + c * 3); o.m.rotation.set(c * 0.8, 0, c * o.sx * 0.6); o.m.scale.setScalar(Math.max(0.01, 1 - c * 0.7)); o.m.visible = c < 0.99; return; }
      if (t >= T0(3)) { k = t >= T0(4) + 1.2 ? 1 : prog(t, tRemove + o.k * 0.04, 0.9, ease.in); }
      vis = k < 0.99; o.m.visible = vis; if (!vis) return;
      o.m.position.set(o.p.x + o.sx * k * 14, o.p.y + k * 16, o.p.z + k * 26); o.m.rotation.set(k * 2.2, k * o.sx, k * 1.4); o.m.scale.setScalar(Math.max(0.01, 1 - k * 0.6));
    });
    const pb = naive ? prog(t, tCrumble + 1.5, 0.6, ease.back) : 0;
    plainBox.visible = plainWin.visible = pb > 0.01; plainBox.scale.y = Math.max(0.01, pb); plainBox.position.y = 0; plainWin.scale.y = Math.max(0.01, pb);
    dust.forEach(o => { const act = (naive && t > tCrumble) || (t >= tRemove && t < T0(4) + 1); o.m.visible = act; if (!act) return; const u = (t * 0.7 + o.ph) % 1; o.m.position.set(o.x + u * 2, 0.5 + u * 5, o.z + u * 3); o.m.scale.setScalar(0.8 + u * 2.8); dustM.opacity = 0.75 * (1 - u); });
    // steel frame
    const steelOn = t >= T0(4);
    cols.forEach(o => { const k = !steelOn ? 0 : prog(t, tCol + o.d, 0.6, ease.back); o.g.visible = k > 0.01; o.g.scale.y = Math.max(0.01, k * TOPY); });
    beams.forEach((b, i) => { const k = !steelOn ? 0 : prog(t, tCol + 1.3 + i * 0.15, 0.4, ease.out); b.visible = k > 0.01; b.scale.x = Math.max(0.01, k); });
    rivets.visible = t >= T0(14); if (t >= T0(14) && t < T0(15) + 0.1) setRivets(t, tRiv); else if (t >= T0(15) && !rivets.userData.done) { setRivets(t, null); rivets.userData.done = true; }
    // new house storeys
    const houseOn = t >= T0(5);
    storeys.forEach((g, k) => { const s = !houseOn ? 0 : prog(t, tSlide + k * 0.7, 1.3, ease.out); g.visible = houseOn; g.position.x = (1 - s) * 32; g.position.y = (1 - s) * 1.5 * Math.sin(s * Math.PI); });
    // clear glass (S5-S6) -> glass blocks (S7 on); front blocks hidden for the cutaway (S9-S14)
    const cut = t >= T0(9) && t < T0(15);
    const frontOn = t >= T0(7) && !cut, backOn = t >= T0(8);
    tilesF.m.visible = frontOn; tilesB.m.visible = backOn; backF.visible = frontOn && t > tFlipF + 2; backB.visible = backOn && t >= T0(9); doorF.visible = frontOn && t > tFlipF + 0.6;
    if (frontOn && t < T0(8) + 0.1) setTiles(tilesF, t, tFlipF, 1.6); else if (frontOn && !tilesF.done) { setTiles(tilesF, t, null); tilesF.done = true; }
    if (t >= T0(8) && t < T0(9) + 0.1) setTiles(tilesB, t, tFlipB, 1.4); else if (backOn && !tilesB.done) { setTiles(tilesB, t, null); tilesB.done = true; }
    clears.forEach((m, i) => { const isFront = i % 2 === 0; m.visible = houseOn && (isFront ? t < tFlipF + 1.8 : t < tFlipB + 1.4); });
    // glow: brighter from S8; warm lantern at dusk
    const glow = t < T0(8) ? 0.18 : t < T0(9) ? lerp(0.18, 0.75, prog(t, (wn.glowing ?? T0(8) + 1.2) - 0.4, 1.0)) : t < T0(16) ? 0.45 : lerp(0.5, 1.0, prog(t, T0(16) + 0.5, 3));
    blockM.emissiveIntensity = glow * (1 - 0.5 * night);
    blockM.emissive.setHex(t >= T0(16) ? 0xffe2b0 : 0xeaf4ff);
    lampsM.emissiveIntensity = t >= T0(16) ? 1.6 : 0.2 + 1.8 * night;
    inner.forEach(l => l.intensity = cut ? (40 + 60 * night) : 0);
    // nosy neighbours lean out (S6-S7)
    peepers.forEach(o => { const v = t >= T0(6) && t < T0(8); o.p.visible = v; if (!v) return; const k = prog(t, T0(6) + 0.3 + o.k * 0.12, 0.5, ease.back) * (1 - prog(t, (wn.blocks ?? T0(7) + 2) + 0.2 + o.k * 0.05, 0.5));
      if (o.s) { o.p.position.x = o.x + o.s * (0.3 + 0.7 * k); o.p.rotation.z = -o.s * 0.35 * k; o.p.rotation.y = o.s > 0 ? 0 : Math.PI; } else { o.p.position.z = o.z - 0.3 - 0.7 * k; o.p.rotation.x = -0.35 * k; } });
    // clinic + family life
    patients.forEach((p, i) => { p.visible = night < 0.5; p.rotation.y = 0.3 * Math.sin(t * 1.5 + i); });
    doctor.rotation.y = 0.5 * Math.sin(t * 1.2); doctor.position.x = -0.5 + 1.4 * Math.sin(t * 0.8);
    family.forEach(o => { o.p.position.x = o.x + 1.6 * Math.sin(t * 0.7 + o.ph); o.p.position.y = FL[1] + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05; o.p.rotation.y = Math.cos(t * 0.7 + o.ph) > 0 ? Math.PI / 2 : -Math.PI / 2; });
    sleeper.position.x = 0.5 + 2 * Math.sin(t * 0.6);
    // pivoting screen: open in S9, swings shut by day, opens at night
    const shut = t < T0(10) ? 0 : prog(t, (wn.hides ?? T0(10) + 0.8) - 0.3, 0.7);
    const reopen = t < T0(10) ? 0 : prog(t, tNight + 0.1, 0.8);
    screenPiv.rotation.y = t < T0(10) ? (Math.PI / 2) * (0.85 + 0.1 * Math.sin(t * 2)) : (Math.PI / 2) * (1 - shut + reopen);
    // moving parts in the salon
    const busy = t >= T0(11) && t < T0(14) ? 1 : 0.25;
    const park = t >= T0(13) && t < T0(14) ? 9.5 : 0;
    slides.forEach(o => { o.g.position.set(o.x0 + park + busy * 1.1 * Math.sin(t * 1.6 + o.ph), 0, -12.4); });
    swings.forEach(o => { o.g.rotation.y = busy * 1.2 * Math.sin(t * 1.3 + o.ph); });
    cupboards.forEach(o => { const c = (t * 0.5 * (busy > 0.5 ? 1 : 0.2) + o.ph) % 1; o.g.rotation.y = Math.PI * Math.floor(t * 0.5 * (busy > 0.5 ? 1 : 0.2) + o.ph) + Math.PI * ease.inOut(clamp(c * 2.2 - 1.2)); });
    // ship's stair: down, folds up on "folds away", comes back down
    { const deployed = -0.45, folded = -Math.PI / 2 + 0.06; let a = deployed;
      if (t >= T0(13) && t < T0(14)) { const up = prog(t, (wn.folds ?? T0(13) + 1.4) - 0.3, 1.0), down = prog(t, T1(13) - 1.1, 0.9); a = lerp(deployed, folded, up * (1 - down)); }
      ladder.rotation.x = a; }

    // ---------------- Gus: jigsaw (S15) and the ending (S18) ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    puzzle.visible = t >= T0(15) && t < T0(16); held.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(GSF); gus.position.copy(GUSJ);
      const dn = prog(t, tDone, 0.7, ease.linear);
      gus.rotation.y = Math.PI + 0.2 + (t > tDone + 0.9 ? 0.7 * prog(t, tDone + 0.9, 0.4) : 0);
      fold();
      if (t < tDone) {
        // studies one piece after another, head tilting
        head.rotation.x = 0.35 * Math.sin(t * 2.2); head.rotation.z = -0.25 + 0.1 * Math.sin(t * 3.1);
        held.visible = true; head.updateMatrixWorld(); const bp = head.localToWorld(V3(0.55, 0.05, 0)); held.position.copy(bp); held.rotation.set(0, gus.rotation.y + t * 1.5, 0.2 * Math.sin(t * 4)); held.scale.setScalar(1);
      } else if (dn < 1) {
        head.rotation.z = -0.5 * Math.abs(Math.sin(t * 30));            // rapid pecking
      } else {
        gus.position.y += Math.abs(Math.sin((t - tDone) * 7)) * 0.3 * (1 - prog(t, tDone + 1.6, 0.6));
        gus.userData.flap(t, t < tDone + 1.4); head.rotation.z = 0.25;
        if (t < tDone + 1.4) wings.forEach(w => w.scale.set(1, 1, 1));
      }
      pieces.forEach((p, k) => { const u = prog(t, tDone + k * 0.04, 0.18, ease.out); const a = p.pile;
        p.m.position.set(lerp(a.x, p.tx, u), lerp(a.y, 0.12, u) + 0.8 * Math.sin(u * Math.PI), lerp(a.z, p.tz, u)); p.m.rotation.set(0, (1 - u) * p.r * 3, 0); });
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 0.95;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.5, -0.25, clamp((t - T0(18)) / (END - T0(18))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  // hook path: down the street, through the archway, up to the balcony
  const hookP = new THREE.CatmullRomCurve3([V3(-95, 3.2, 50), V3(-45, 3.4, 50), V3(-12, 3.4, 49), V3(0, 3.2, 43), V3(0, 3.4, 30), V3(0, 6, 16), V3(0.5, 11.5, 6)]);
  const hookL = new THREE.CatmullRomCurve3([V3(-60, 4, 48), V3(-15, 4, 46), V3(0, 3.6, 38), V3(0, 4, 22), V3(0, 8, 0), V3(0, 11, -6), V3(0, 13, -6)]);

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  dir
    // S0 hook: fast down the Paris street, through the archway, up to the tenant
    .follow(0, (t, u) => { const k = clamp(u * 0.94 + 0.06 * u * u); return { pos: P(hookP.getPoint(k)), look: P(hookL.getPoint(Math.min(1, k + 0.04))) }; }, { fov: 66 })
    // S1 the easy version: everything comes down, a plain box goes up
    .follow(T0(1), (t, u) => { const a = lerp(-0.45, 0.2, u); return { pos: [Math.sin(a) * 30, lerp(20, 15, u), ZM + Math.cos(a) * 30 + 4], look: [0, lerp(9, 7, u), ZM] }; }, { fov: 62 })
    // S2 close on the tenant shaking her head
    .follow(T0(2), (t, u) => ({ pos: [lerp(3.2, -1.2, u), lerp(13.4, 13.0, u), lerp(1.8, -1.6, u)], look: [lerp(-0.2, -0.4, u), 13.2, ZF] }), { fov: 54 })
    // S3 the lower floors fly out, the top floor stays
    .follow(T0(3), (t, u) => ({ pos: [lerp(-8, -4, u), lerp(4, 8, u), lerp(21, 15, u)], look: [0, lerp(8, 10, u), ZM] }), { fov: 62 })
    // S4 low under the floating floor as the steel columns shoot up
    .follow(T0(4), (t, u) => ({ pos: [lerp(7, -6, u), lerp(1.2, 2.4, u), lerp(3, 0, u)], look: [lerp(2, -1, u), 7, -13] }), { fov: 64 })
    // S5 the new house slides in, storey by storey
    .follow(T0(5), (t, u) => ({ pos: [lerp(-8, -3, u), lerp(9, 6.5, u), lerp(24, 17, u)], look: [0, lerp(6, 5, u), -10] }), { fov: 62 })
    // S6 nosy neighbours: glide up the courtyard between them
    .follow(T0(6), (t, u) => ({ pos: [lerp(-8.5, -3, u), lerp(5, 9, u), lerp(24, 13, u)], look: [lerp(-6, 0, u), lerp(7, 6, u), -8] }), { fov: 64 })
    // S7 glass blocks flip in across the front: track along the facade
    .follow(T0(7), (t, u) => ({ pos: [lerp(-8, 6, u), lerp(2.5, 8, u), lerp(5, 3, u)], look: [lerp(-4, 3, u), lerp(4, 7, u), ZF] }), { fov: 58 })
    // S8 two glowing walls: up and over the roof into the garden
    .follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-2, 3, k), 9 + 22 * Math.sin(k * Math.PI) * 0.85, lerp(12, -40, k)], look: [0, lerp(6, 6, k), lerp(ZF, ZB, ease.smooth(clamp(k * 1.3 - 0.15)))] }; }, { fov: 62 })
    // S9-S10 dollhouse cutaway, then push into the clinic toward the pivoting screen
    .follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (T1(10) - T0(9))), e = ease.inOut(k); return { pos: [lerp(-2, 1.5, e), lerp(7, 1.9, e), lerp(14, -4.5, e)], look: [lerp(0, 6.4, e), lerp(6, 1.9, e), lerp(-12, -11.5, e)] }; }, { fov: 64 })
    // S11-S12 inside the salon: screens slide and swing, cupboards spin
    .follow(T0(11), (t, u) => { const k = clamp((t - T0(11)) / (T1(12) - T0(11))); const e = ease.cruise(k); return { pos: [lerp(-10, 8.5, e), 6.2 + 0.5 * Math.sin(k * 7), lerp(-7.0, -9.6, e)], look: [lerp(-4, 3, e), lerp(5.6, 6.2, k), lerp(-14.5, -15, k)] }; }, { fov: 66 })
    // S13 under the ship's stair as it folds into the ceiling
    .follow(T0(13), (t, u) => { const a = lerp(1.3, -0.5, u); return { pos: [-8 + Math.sin(a) * 4.2, lerp(5.0, 6.4, u), -14.5 + Math.cos(a) * 4.2], look: [-8, 7.0, -15.6] }; }, { fov: 66 })
    // S14 low over the studded rubber floor to a riveted column, tilting up
    .follow(T0(14), (t, u) => ({ pos: [lerp(-10.5, -4.8, u), lerp(0.35, 1.0, u), lerp(-8.6, -10.6, u)], look: [-3.8, lerp(0.3, 4.5, ease.inOut(u)), -12.8] }), { fov: 62 })
    // S15 Gus and the jigsaw in the courtyard
    .follow(T0(15), (t, u) => { const a = lerp(-0.75, -0.2, u), r = lerp(6.6, 5.6, u); return { pos: [GJ.x + 1.2 + Math.sin(a) * r, lerp(3.4, 2.8, u), GJ.z + 0.3 + Math.cos(a) * r], look: [GJ.x + 1.2, 0.8, GJ.z + 0.3] }; }, { fov: 60 })
    // S16 grand finale: rise up the glowing facade to the old top floor
    .follow(T0(16), (t, u) => ({ pos: [lerp(-7, -2, u), lerp(1.5, 13, u), lerp(20, 14, u)], look: [0, lerp(5, 13, u), ZF] }), { fov: 62 })
    // S17 golden hour reveal from the archway
    .follow(T0(17), (t, u) => ({ pos: [lerp(-8, -3, u), lerp(1.8, 5.5, u), lerp(24, 17, u)], look: [lerp(-1, 0, u), lerp(9, 10, u), ZF] }), { fov: 62 })
    // S18 Gus in the courtyard, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(11.8, 11.2, clamp((t - T0(18)) / (END - T0(18)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.2 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.2 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.home, wn.refuses, wn.budge, wn.keep, wn.steel4, wn.three, wn.watch, wn.glass7, wn.two, wn.clinic, wn.night, wn.moves, wn.spin, wn.folds, wn.rubber, wn.instantly, wn.nineteen, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tCrumble + 0.5, type: 'thud' }, { t: tRemove + 0.3, type: 'thud' }, { t: tCol + 0.4, type: 'thud' }, { t: tSlide + 1.2, type: 'thud' }, { t: tFlipF + 1.0, type: 'ding' }, { t: tNight + 0.3, type: 'ding' }, { t: tDone + 0.7, type: 'ding' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 11.2, GUSF.y + 3.3, GUSF.z + dz * 12], [GUSF.x, GUSF.y + 1, GUSF.z], 1.0)) console.error('maison-de-verre: blocked final view'); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Park Hill, Sheffield (1961) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: rehousing a hillside of back-to-back terraces without losing street life. Corridors become wide access
// decks every third floor ("streets in the sky"); a level roof on a sloping site makes the block 4 to 13 storeys,
// so most decks run out onto the ground. Later: decline, listing, and a renovation with bright coloured panels.
import { instBoxes, instGeo, withFollow, placeHud, local, headPivot, prismGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  renderer.localClippingEnabled = true;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xb8323a, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const col = new THREE.Color(), col2 = new THREE.Color();
  const r0 = rng(1961);
  const _o = new THREE.Object3D();

  // ---------------- site: slope that tilts in at S9 ----------------
  const FH = 3, NF = 13, ROOF = NF * FH, BW = 4.5, DR = 3.2;
  const DECKS = [1, 4, 7, 10];
  let K = 0;                                                          // tilt 0 = flat, 1 = full hill
  const Gk = (x, k) => k * clamp(0.1 * (130 - x), 0, 27);
  const G = x => Gk(x, K);

  // terrain: strip mesh, re-shaped when K changes
  const terrGeo = new THREE.PlaneGeometry(1600, 1000, 320, 2); terrGeo.rotateX(-Math.PI / 2);
  const grassTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const rr = rng(77);
    g.fillStyle = '#8fb86a'; g.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 60; n++) { g.fillStyle = rr() < 0.5 ? 'rgba(70,110,50,0.35)' : 'rgba(190,215,140,0.35)'; g.beginPath(); g.arc(rr() * 256, rr() * 256, 10 + rr() * 30, 0, 7); g.fill(); }
    for (let n = 0; n < 900; n++) { g.fillStyle = rr() < 0.5 ? 'rgba(50,90,40,0.6)' : 'rgba(220,235,170,0.5)'; g.fillRect(rr() * 256, rr() * 256, 2 + rr() * 3, 2 + rr() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1600 / 14, 1000 / 14); t.anisotropy = 4; return t; })();
  const terrain = new THREE.Mesh(terrGeo, new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); terrain.receiveShadow = true; scene.add(terrain);
  const inTerr = b => (b.x > -132 && b.x < 132 && b.z > -56 && b.z < 56 ? 1 : 0);
  const bushL = []; { const rb = rng(12); for (let n = 0; n < 900; n++) { const x = -300 + rb() * 460, z = -260 + rb() * 520; if (Math.abs(z - 0) < 9 && x > -142 && x < 132) continue; if (Math.abs(z + 57) < 9 && x > -115 && x < 70) continue; bushL.push({ x, z, s: 0.6 + rb() * 1.3, c: rb() }); } }
  bushL.sort((p, q) => (inTerr(p) - inTerr(q)));
  const nOut = bushL.filter(b => !inTerr(b)).length;
  const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), bushL.length); bushes.castShadow = true; bushes.receiveShadow = true; scene.add(bushes);
  bushL.forEach((b, i) => bushes.setColorAt(i, col.set(b.c < 0.33 ? 0x5f9a48 : b.c < 0.66 ? 0x76ac55 : 0x4e8a42)));
  const tPos = terrGeo.attributes.position;
  let lastK = -1;
  const shapeTerrain = () => { if (Math.abs(K - lastK) < 1e-4) return; lastK = K;
    for (let i = 0; i < tPos.count; i++) tPos.setY(i, G(tPos.getX(i)) - 0.02); tPos.needsUpdate = true; terrGeo.computeVertexNormals();
    bushL.forEach((b, i) => { _o.position.set(b.x, G(b.x) + 0.3 * b.s, b.z); _o.rotation.set(0, b.c * 6, 0); _o.scale.set(b.s * 1.2, b.s * 0.8, b.s); _o.updateMatrix(); bushes.setMatrixAt(i, _o.matrix); }); bushes.instanceMatrix.needsUpdate = true; bushes.instanceColor.needsUpdate = true; };
  shapeTerrain();
  // the city below (+x), road at the foot of the hill
  kit.box(scene, [900, 0.06, 1000], 0x9a9a94, [600, 0.0, 0]);
  const city = kit.city(scene, [175, -420, 640, 420], { seed: 6, minH: 8, maxH: 46, cell: 22, fill: 0.75 });
  kit.box(scene, [12, 0.08, 1000], 0x55595e, [152, 0.02, 0]);
  { const d = []; for (let z = -490; z < 490; z += 6) d.push({ p: [152, 0.1, z], s: [0.2, 0.02, 3] }); instBoxes(scene, kit.mat(0xf2d24a), d, false); }
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), z0: n * 70, v: n % 2 ? 12 : -11 });
  on(t => cars.forEach(m => { const z = -480 + (((m.z0 + m.v * t) % 960) + 960) % 960; m.c.position.set(m.v > 0 ? 149.5 : 154.5, 0, z); m.c.rotation.y = m.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // distant Sheffield hills
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2, R = 780 + (n % 3) * 60;
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), kit.mat(n % 2 ? 0x86a467 : 0x7c9a60)); h.scale.set(260, 70 + (n % 4) * 25, 200); h.position.set(Math.cos(a) * R, -10, Math.sin(a) * R); scene.add(h); }
  // plateau at the top of the hill: old terraces and trees, moves up with the tilt
  const plateau = new THREE.Group(); scene.add(plateau);
  { const bodies = [], roofs = [];
    for (let x = -480; x < -170; x += 26) for (let z = -360; z < 360; z += 22) { if (r0() < 0.25) continue;
      bodies.push({ p: [x, 3, z], s: [20, 6, 9] }); roofs.push({ p: [x, 6, z], s: [20, 1, 1] }); }
    instBoxes(plateau, kit.mat(0x8a5a44), bodies); instGeo(plateau, prismGeo(9.4, 2.4), kit.mat(0x4a4f57), roofs); }
  // trees on the hillside (front and between blocks), follow the slope
  const hillTrees = [];
  for (let n = 0; n < 70; n++) { const x = -150 + r0() * 290, z = n % 3 === 0 ? -40 - r0() * 6 : 22 + r0() * 140; if (z > 20 && z < 40 && x > 80 && x < 120) continue;
    const tr = kit.tree(scene, [x, 0, z], 1.6 + r0() * 1.2); hillTrees.push(tr); }
  for (let n = 0; n < 40; n++) { const x = -150 + r0() * 290, z = -75 - r0() * 120; hillTrees.push(kit.tree(scene, [x, 0, z], 1.6 + r0() * 1.2)); }
  on(t => { bushes.count = t < T0(3) ? nOut : bushL.length; });
  on(() => { plateau.position.y = 27 * K; hillTrees.forEach(tr => (tr.position.y = G(tr.position.x))); });

  // ---------------- S0-S2: back-to-back terraces ----------------
  const terr = new THREE.Group(); scene.add(terr);
  const RZ = [-44, -22, 0, 22, 44], TX0 = -126, TX1 = 126, HWD = 5;
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const rr = rng(5);
    g.fillStyle = '#4a4744'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 105 + Math.floor(rr() * 40); g.fillStyle = `rgb(${v},${v - 4},${v - 9})`; g.fillRect(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 14); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(270 / 2.4, 120 / 2.4); tx.anisotropy = 4;
    kit.box(terr, [270, 0.06, 120], 0, [0, 0.0, 0], { material: new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }) }); }
  { const bodies = [], roofs = [], chims = [], pots = [], doors = [], wins = [], steps = [], sills = [];
    const BR = [0x7a4a3a, 0x8a5440, 0x6e4636, 0x93604a, 0x7f5a48];
    RZ.forEach((zr, ri) => {
      for (let x = TX0; x < TX1; x += HWD) {
        bodies.push({ p: [x + HWD / 2, 3, zr], s: [HWD - 0.04, 6, 10], c: BR[Math.floor(r0() * BR.length)] });
        roofs.push({ p: [x + HWD / 2, 6, zr], s: [HWD + 0.02, 1, 1] });
        if (((x - TX0) / HWD) % 2 === 0) { chims.push({ p: [x, 8.0, zr], s: [0.8, 1.8, 1.4] }); pots.push({ p: [x, 9.05, zr - 0.3], s: [0.25, 0.35, 0.25] }, { p: [x, 9.05, zr + 0.3], s: [0.25, 0.35, 0.25] }); }
        for (const sd of [-1, 1]) {
          const fz = zr + sd * 5.03;
          doors.push({ p: [x + 1.1, 1.05, fz], s: [0.95, 2.1, 0.08], c: CLOTH[Math.floor(r0() * 8)] });
          steps.push({ p: [x + 1.1, 0.1, fz + sd * 0.25], s: [1.3, 0.2, 0.5] });
          wins.push({ p: [x + 3.4, 1.5, fz], s: [1.2, 1.4, 0.08] }, { p: [x + 1.1, 4.3, fz], s: [1.0, 1.3, 0.08] }, { p: [x + 3.4, 4.3, fz], s: [1.0, 1.3, 0.08] });
          sills.push({ p: [x + 3.4, 0.75, fz + sd * 0.06], s: [1.4, 0.12, 0.14] }, { p: [x + 2.25, 3.55, fz + sd * 0.06], s: [3.6, 0.12, 0.14] });
        }
      }
    });
    const bm = instBoxes(terr, kit.mat(0xffffff), bodies); bodies.forEach((o, i) => bm.setColorAt(i, col.set(o.c))); bm.instanceColor.needsUpdate = true;
    instGeo(terr, prismGeo(10.6, 2.4), kit.mat(0x4a4f57), roofs);
    instBoxes(terr, kit.mat(0x6a3a2e), chims); instBoxes(terr, kit.mat(0xb5653e), pots, false);
    const dm = instBoxes(terr, kit.mat(0xffffff), doors, false); doors.forEach((o, i) => dm.setColorAt(i, col.set(o.c))); dm.instanceColor.needsUpdate = true;
    instBoxes(terr, kit.mat(0x2d3843), wins, false); instBoxes(terr, kit.mat(0xd9d2c3), steps, false); instBoxes(terr, kit.mat(0xd9d2c3), sills, false); }
  // washing lines across the streets, cloths sway
  const STREETS = [-33, -11, 11, 33];
  const lines = [], cloths = [];
  STREETS.forEach(sz => { for (let x = TX0 + 6; x < TX1 - 4; x += 10) { lines.push({ p: [x, 4.6, sz], s: [0.04, 0.04, 12] });
    for (let c = 0; c < 5; c++) cloths.push({ x: x, z: sz - 4.4 + c * 2.2, w: 0.9 + r0() * 0.7, h: 0.8 + r0() * 0.7, c: CLOTH[Math.floor(r0() * 8)], ph: r0() * 6 }); } });
  instBoxes(terr, kit.mat(0xeeeeee), lines, false);
  const clothMesh = instBoxes(terr, kit.mat(0xffffff), cloths.map(() => ({ p: [0, 0, 0], s: [1, 1, 1] })), false);
  cloths.forEach((o, i) => clothMesh.setColorAt(i, col.set(o.c))); clothMesh.instanceColor.needsUpdate = true;
  const poseCloth = t => { cloths.forEach((o, i) => { _o.position.set(o.x, 4.58 - o.h / 2, o.z); _o.rotation.set(0, 0, 0.35 * Math.sin(t * 3.1 + o.ph)); _o.scale.set(0.06, o.h, o.w * 0.9); _o.updateMatrix(); clothMesh.setMatrixAt(i, _o.matrix); }); clothMesh.instanceMatrix.needsUpdate = true; };
  // neighbours chatting on doorsteps, kids running in the streets
  const chatters = [];
  RZ.forEach((zr, ri) => { for (let x = TX0 + 6; x < TX1; x += 15 + Math.floor(r0() * 3) * 5) for (const sd of [-1, 1]) { if ((zr + sd * 5) > 52 || (zr + sd * 5) < -52 || r0() < 0.35) continue;
    const fz = zr + sd * 5.9; const a = local(kit, terr, [x + 1.1, 0.2, fz], CLOTH[Math.floor(r0() * 8)]), b = local(kit, terr, [x + 2.6, 0, fz + sd * 0.9], CLOTH[Math.floor(r0() * 8)]);
    chatters.push({ p: a, ph: r0() * 6 }, { p: b, ph: r0() * 6 }); } });
  const kids = [];
  STREETS.forEach((sz, si) => { for (let n = 0; n < 9; n++) kids.push({ p: local(kit, terr, [0, 0, 0], CLOTH[(n + si) % 8], 0.62), z: sz - 2.5 + (n % 3) * 2.5, x0: n * 27 + si * 11, v: (n % 2 ? 1 : -1) * (2.6 + (n % 3) * 0.6) }); });
  on(t => { if (!terr.visible) return;
    if (t < T0(3)) poseCloth(t);
    chatters.forEach(c => { c.p.children[1].position.y = 1.5 + 0.05 * Math.sin(t * 7 + c.ph); c.p.rotation.z = 0.05 * Math.sin(t * 3 + c.ph); });
    kids.forEach(k => { const x = TX0 + (((k.x0 + k.v * t) % 250) + 250) % 250; k.p.position.set(x, terr.position.y + Math.abs(Math.sin(t * 11 + k.x0)) * 0.25, k.z); k.p.position.y = Math.abs(Math.sin(t * 11 + k.x0)) * 0.25; }); });

  // ---------------- S3: the dark corridor (separate set, far away) ----------------
  const corr = new THREE.Group(); corr.position.set(0, 0, -760); scene.add(corr); corr.visible = false;
  const CL = 70, CW = 2.6, CH = 2.8;
  { const wm = kit.mat(0x6f6a62);
    kit.box(corr, [CL, 0.1, CW + 1], 0x4a4540, [0, -0.1, 0]);
    kit.box(corr, [CL, 0.2, CW + 1], 0x5a5650, [0, CH, 0]);
    for (const s of [-1, 1]) kit.box(corr, [CL, CH, 0.3], 0, [0, 0, s * (CW / 2 + 0.15)], { material: wm });
    kit.box(corr, [0.3, CH, CW], 0x3a3632, [CL / 2, 0, 0]); kit.box(corr, [0.3, CH, CW], 0x3a3632, [-CL / 2, 0, 0]);
    const L = []; for (let x = -CL / 2 + 3; x < CL / 2; x += 6) L.push({ p: [x, CH - 0.06, 0], s: [0.5, 0.06, 0.25] });
    instBoxes(corr, kit.mat(0xfff0c0, { emissive: 0xffe6a0, emissiveIntensity: 1.2 }), L, false);
    const lino = []; for (let x = -CL / 2; x < CL / 2; x += 1.2) lino.push({ p: [x, 0.001, 0], s: [0.04, 0.01, CW] }); instBoxes(corr, kit.mat(0x3a3530), lino, false); }
  const cDoors = [];
  for (let x = -CL / 2 + 2.5; x < CL / 2 - 1; x += 4) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(x - 0.45, 0, s * (CW / 2 - 0.02)); corr.add(piv);
    kit.box(piv, [0.9, 2.1, 0.06], [0x5a3d2b, 0x2c3e5a, 0x3e4a2f][Math.floor(r0() * 3)], [0.45, 0, 0]);
    kit.box(corr, [0.9, 2.1, 0.04], 0x15110e, [x, 0, s * (CW / 2 + 0.01)]);
    cDoors.push({ piv, s, x, open: r0() < 0.75 });
  }
  const cFolk = [];
  for (let n = 0; n < 6; n++) cFolk.push({ p: local(kit, corr, [0, 0, 0], CLOTH[(n + 2) % 8]), x0: n * 9, v: n % 2 ? 1.3 : -1.2, z: n % 2 ? 0.6 : -0.6 });

  // ---------------- the blocks ----------------
  const BRICK = [0x5b3b3f, 0x8e4a33, 0xb4664a, 0xd9c39a];
  const BRIGHT = [0xd93a2b, 0xef7d2a, 0xf4c531, 0x9cc93a];
  const band4 = f => (f < 3 ? 0 : f < 6 ? 1 : f < 9 ? 2 : 3);
  const makeBlock = (x0, nb, zf) => {
    const B = { x0, nb, zf, clip: new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000), g: new THREE.Group(), cells: [], key: '' };
    scene.add(B.g);
    const M = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.clippingPlanes = [B.clip]; return m; };
    B.conc = M(0xcfcac0);
    for (let j = 0; j < nb; j++) for (let f = 0; f < NF; f++) B.cells.push({ j, f, xc: x0 + (j + 0.5) * BW });
    const n = B.cells.length, mk = (mat, cast = true) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; B.g.add(m); return m; };
    B.panel = mk(M(0xffffff)); B.win = mk(new THREE.MeshBasicMaterial({ color: 0xffffff }), false); B.win.material.clippingPlanes = [B.clip];
    B.door = mk(M(0xffffff), false); B.band = mk(B.conc); B.col = mk(B.conc); B.deck = mk(M(0xbdb8ae)); B.para = mk(M(0xffffff));
    B.core = mk(M(0x7b7772));
    B.plinth = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0xa9a49a), nb); B.plinth.frustumCulled = false; B.plinth.receiveShadow = true; B.g.add(B.plinth);
    B.roof = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), B.conc, nb); B.roof.frustumCulled = false; B.roof.castShadow = true; B.g.add(B.roof);
    B.ends = [kit.box(B.g, [0.6, 1, 10.4], 0, [x0, 0, zf - 5], { material: B.conc }), kit.box(B.g, [0.6, 1, 10.4], 0, [x0 + nb * BW, 0, zf - 5], { material: B.conc })];
    B.doorCol = B.cells.map(() => CLOTH[Math.floor(r0() * 8)]);
    B.winRnd = B.cells.map(() => r0());
    B.skipDoor = new Set();
    return B;
  };
  const A = makeBlock(-140, 60, 5);
  const Bk = makeBlock(-113, 40, -52);
  const fminAt = x => clamp(Math.ceil(G(x) / FH - 1e-3), 0, NF - 1);
  // P: {rec(f), out(c) -> 0..1 panel removed, pcol(c, color), wcol(c, color), winW, glow(f) -> 0..1, key}
  const poseBlock = (B, P) => {
    const key = P.key + '|' + K.toFixed(3); if (key === B.key) return; B.key = key;
    const zf = B.zf;
    B.cells.forEach((c, i) => {
      const fm = fminAt(c.xc), ex = c.f >= fm, y0 = c.f * FH, r = ex ? P.rec(c.f) : 0, out = ex ? P.out(c) : 0;
      const set = (m, x, y, z, sx, sy, sz) => { _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(ex ? sx : 0, ex ? Math.max(1e-3, sy) : 0, ex ? Math.max(1e-3, sz) : 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); };
      const zp = zf - 0.25 - r * DR, so = 1 - out, oz = out * 7, oy = -out * out * 9;
      set(B.panel, c.xc, y0 + 0.35 + 1.33 + oy, zp + oz, (BW - 0.5) * so, 2.65 * so, 0.25);
      set(B.win, c.xc - 0.45, y0 + 1.85 + oy, zp + 0.14 + oz, 1.9 * P.winW * so, 1.35 * so, 0.05);
      const dr = clamp((r - 0.3) / 0.5) * so * (B.skipDoor.has(i) ? 0 : 1);
      set(B.door, c.xc + 1.3, y0 + 0.35 + 1.05, zp + 0.15, 0.95 * dr, 2.1 * dr, 0.08);
      set(B.band, c.xc, y0 + 0.175, zf - 0.2, BW, 0.35, 0.4);
      set(B.col, c.x0 ?? (B.x0 + c.j * BW), y0 + 1.5, zf - 0.2, 0.45, 3, 0.45);
      set(B.deck, c.xc, y0 + 0.17, zf - DR / 2 - 0.2, BW, 0.34 * (r > 0.01 ? 1 : 0), DR * r);
      set(B.para, c.xc, y0 + 0.35 + 0.5 * r, zf - 0.08, BW - 0.45, 1.0 * r, 0.16 * (r > 0.01 ? 1 : 0));
      const cf = zf - 0.4 - r * (DR - 0.05), cb = zf - 10;
      set(B.core, c.xc, y0 + 1.5, (cf + cb) / 2, BW, 3, cf - cb);
      B.panel.setColorAt(i, P.pcol(c, col)); B.win.setColorAt(i, P.wcol(c, col));
      B.door.setColorAt(i, col.set(B.doorCol[i]));
      B.para.setColorAt(i, col.set(0xcfcac0).lerp(col2.set(0xffd23a), P.glow(c.f)));
    });
    for (let j = 0; j < B.nb; j++) { const xc = B.x0 + (j + 0.5) * BW, fm = fminAt(xc), g = G(xc), top = fm * FH, h = top - g + 2.5;
      _o.position.set(xc, g - 2.5 + h / 2, zf - 5); _o.rotation.set(0, 0, 0); _o.scale.set(BW, Math.max(0.01, h), 10.1); _o.updateMatrix(); B.plinth.setMatrixAt(j, _o.matrix);
      _o.position.set(xc, ROOF + 0.3, zf - 5); _o.scale.set(BW + 0.02, 0.6, 10.4); _o.updateMatrix(); B.roof.setMatrixAt(j, _o.matrix); }
    B.ends.forEach((e, k) => { const xc = k ? B.x0 + (B.nb - 0.5) * BW : B.x0 + 0.5 * BW, bot = fminAt(xc) * FH; e.scale.y = ROOF + 0.6 - bot; e.position.y = bot + (ROOF + 0.6 - bot) / 2; });
    [B.panel, B.win, B.door, B.band, B.col, B.deck, B.para, B.core, B.plinth, B.roof].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  };

  // level-roof glow line (S10)
  const roofLine = kit.box(scene, [1, 0.5, 0.5], 0xffe14a, [0, ROOF + 0.9, 5.1], { emissive: 0xffd23a, emissiveIntensity: 1.2 }); roofLine.visible = false;
  // street name boards hanging under the deck-4 ceiling band (S14)
  const boards = [];
  for (let n = 0; n < 6; n++) { const g = new THREE.Group(); const x = 54 + n * 9; g.position.set(x, 14.95, 5.1); scene.add(g); g.visible = false;
    kit.box(g, [2.6, 0.62, 0.06], 0xffffff, [0, -0.31, 0], { center: true }); kit.box(g, [2.4, 0.46, 0.08], 0x1f3f7a, [0, -0.31, 0.0], { center: true });
    const L = []; for (let k = 0; k < 4 + (n % 3); k++) L.push({ p: [-0.85 + k * 0.38, -0.31, 0.05], s: [0.26, 0.2, 0.02] }); instBoxes(g, kit.mat(0xf4f4f4), L, false);
    boards.push(g); }

  // deck walkers (block A)
  const walkers = [];
  DECKS.forEach((f, di) => { for (let n = 0; n < 16; n++) { const kid = n % 4 === 3;
    walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(n + di * 3) % 8], kid ? 0.62 : 1), f, x0: n * 17.3 + di * 5, v: (n % 2 ? 1 : -1) * (kid ? 2.4 : 1.2 + (n % 3) * 0.2), z: n % 2 ? 2.5 : 3.6, kid }); } });
  // milk float (S5)
  const float = new THREE.Group(); scene.add(float); float.visible = false;
  kit.box(float, [1.2, 1.5, 1.15], 0xf4f4f0, [0.95, 0.3, 0]); kit.box(float, [0.08, 0.6, 1.0], 0x2d3a46, [1.56, 1.05, 0]);
  kit.box(float, [2.0, 0.25, 1.2], 0x2f6fb3, [-0.55, 0.35, 0]); kit.box(float, [2.0, 0.7, 0.06], 0x2f6fb3, [-0.55, 0.6, 0.57]); kit.box(float, [2.0, 0.7, 0.06], 0x2f6fb3, [-0.55, 0.6, -0.57]);
  kit.box(float, [2.3, 0.08, 1.3], 0xf4f4f0, [-0.4, 1.95, 0]); for (const sx of [-1.45, 0.35]) for (const sz of [-0.6, 0.6]) kit.box(float, [0.06, 1.2, 0.06], 0xdddddd, [sx, 0.75, sz]);
  { const L = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) L.push({ p: [-1.3 + a * 0.36, 0.75, -0.36 + b * 0.36], s: [1, 1, 1] });
    instGeo(float, new THREE.CylinderGeometry(0.08, 0.08, 0.34, 8), kit.mat(0xffffff), L, false); }
  const fWheels = []; for (const [dx, dz] of [[1.0, 0.55], [-1.1, 0.55], [1.0, -0.55], [-1.1, -0.55]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.22, dz); float.add(w); fWheels.push(w); }
  const floatX = t => lerp(-32, -6, clamp((t - T0(5)) / D(5)));

  // weeds + plaque (decline)
  const weeds = new THREE.Group(); scene.add(weeds); weeds.visible = false;
  { const L = []; for (let n = 0; n < 160; n++) { const f = DECKS[n % 4], x = -130 + r0() * 255; L.push({ p: [x, f * FH + 0.45, 4.6], s: [0.5 + r0() * 0.6, 0.35 + r0() * 0.4, 0.3] }); }
    instGeo(weeds, new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x5d8a3a), L, false); }

  // ---------------- Gus ----------------
  const GS = 0.75;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wingPivots.forEach(c => c.scale.set(1, 1, 1));
  // gag: deck 4 of block A, doors at bays 40..45
  const GAGJ = [40, 41, 42, 43, 44, 45], GF = 4, GY = GF * FH + 0.35;
  const gagDoors = GAGJ.map((j, k) => {
    const xc = A.x0 + (j + 0.5) * BW, ci = A.cells.findIndex(c => c.j === j && c.f === GF); A.skipDoor.add(ci);
    const zp = A.zf - 0.25 - DR;
    kit.box(scene, [0.95, 2.1, 0.04], 0x15110e, [xc + 1.3, GY, zp + 0.13]);
    const piv = new THREE.Group(); piv.position.set(xc + 1.3 - 0.475, GY, zp + 0.17); scene.add(piv);
    kit.box(piv, [0.95, 2.1, 0.08], A.doorCol[ci], [0.475, 0, 0]);
    const nb = local(kit, scene, [xc + 1.3, GY, zp + 0.55], CLOTH[(k + 3) % 8]); nb.visible = false;
    return { xc, piv, nb, dx: xc + 1.3 };
  });
  const cups = [];
  const cupGeo = new THREE.CylinderGeometry(0.13, 0.1, 0.16, 12);
  for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); g.visible = false;
    const m = new THREE.Mesh(cupGeo, kit.mat(n % 2 ? 0xffffff : 0xf2d6a2)); m.castShadow = true; g.add(m);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12), kit.mat(0xfdfdfd)); s.position.y = 0.075; g.add(s); cups.push(g); }
  // final perch: low concrete wall on the hillside at the foot of the block
  const GUSF = V3(100, 0, 27), GSF = 2.45;
  const perch = new THREE.Group(); scene.add(perch); perch.visible = false;
  const perchY = () => Gk(GUSF.x, 1) + 1.0;
  kit.box(perch, [8, 3.0, 1.3], 0xbdb8ae, [GUSF.x, perchY() - 3.0, GUSF.z]); kit.box(perch, [8.3, 0.12, 1.5], 0xd6d1c6, [GUSF.x, perchY(), GUSF.z]);
  GUSF.y = perchY() + 0.12;

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.84;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  const wn = {
    sheff: wAt(/^sheffield/i, 0), street: wAt(/^street/i, 0), back: wAt(/^back/i, 1), slab: wAt(/^slab/i, 2), dark: wAt(/^dark/i, 2), strang: wAt(/^strangers/i, 3),
    outside: wAt(/^outside/i, 4), sky: wAt(/^sky/i, 4), ten: wAt(/^(10|ten)/i, 5), milk: wAt(/^milk/i, 5), every: wAt(/^every/i, 6), chunk: wAt(/^chunk/i, 6),
    third: wAt(/^third/i, 7), above: wAt(/^above/i, 7), n995: wAt(/^(995|nine)/i, 8), steep: wAt(/^steep/i, 9), level: wAt(/^level/i, 10), rest: wAt(/^rest/i, 10),
    four: wAt(/^(4|four)/i, 11), thirteen: wAt(/^(13|thirteen)/i, 11), deck12: wAt(/^deck/i, 12), hillside: wAt(/^hillside/i, 12), grass: wAt(/^grass/i, 13),
    name: wAt(/^name/i, 14), neigh: wAt(/^neighbours/i, 14), knocks: wAt(/^knocks/i, 15), spreads: wAt(/^spreads/i, 15), another: wAt(/^another/i, 15),
    decline: wAt(/^decline/i, 16), listed: wAt(/^listed/i, 16), frame: wAt(/^frame/i, 17), bright: wAt(/^bright/i, 17), y1961: wAt(/^(1961|nineteen)/i, 18),
  };
  H(lbl('SHEFFIELD'), 0.15, T0(1), 0, Y1, 0.1);
  H(lbl('STREET LIFE', YEL), wn.street ?? 3.6, T0(1), 0, Y2, 0.08);
  H(lbl('BACK TO BACKS'), wn.back ?? T0(1) + 1.6, T0(2), 0, Y1, 0.09);
  H(lbl('TALL SLAB'), wn.slab ?? T0(2) + 2.0, T0(3), 0, Y1, 0.1);
  H(lbl('DARK CORRIDORS', RED), wn.dark ?? T0(2) + 3.0, T0(3), 0, Y2, 0.075);
  H(lbl('STRANGERS', RED), wn.strang ?? T0(3) + 3.0, T0(4), 0, Y1, 0.1);
  H(lbl('SKY STREET', YEL), wn.sky ?? T0(4) + 3.0, T0(5), 0, Y1, 0.1);
  H(lbl('10 FT WIDE', YEL), wn.ten ?? T0(5) + 0.8, T0(6), 0, Y1, 0.1);
  H(lbl('TOO MUCH DECK', RED), wn.every ?? T0(6) + 1.2, T0(7), 0, Y1, 0.085);
  H(lbl('EVERY 3RD FLOOR', YEL), wn.third ?? T0(7) + 1.4, T0(8), 0, Y1, 0.08);
  H(lbl('995 HOMES', YEL), wn.n995 ?? T0(8) + 1.4, T0(9), 0, Y1, 0.1);
  H(lbl('STEEP HILL', RED), wn.steep ?? T0(9) + 1.2, T0(10), 0, Y1, 0.1);
  H(lbl('LEVEL ROOF', YEL), wn.level ?? T0(10) + 1.6, T0(11), 0, Y1, 0.1);
  H(lbl('4 STOREYS', BLU), wn.four ?? T0(11) + 1.4, wn.thirteen ?? T0(11) + 2.6, 0, Y1, 0.1);
  H(lbl('13 STOREYS', YEL), wn.thirteen ?? T0(11) + 2.6, T0(12), 0, Y1, 0.1);
  H(lbl('DECKS MEET HILL', YEL), wn.hillside ?? T0(12) + 2.0, T0(13), 0, Y1, 0.08);
  H(lbl('NO STAIRS', YEL), wn.grass ?? T0(13) + 2.2, T0(14), 0, Y1, 0.1);
  H(lbl('OLD STREET NAMES', BLU), wn.name ?? T0(14) + 1.2, T0(15), 0, Y1, 0.075);
  H(lbl('DECLINE', RED), wn.decline ?? T0(16) + 1.0, wn.listed ?? T0(16) + 2.4, 0, Y1, 0.1);
  H(lbl('LISTED', YEL), wn.listed ?? T0(16) + 2.4, T0(17), 0, Y1, 0.11);
  H(lbl('BARE FRAME'), wn.frame ?? T0(17) + 2.0, T0(18), 0, Y1, 0.1);
  H(lbl('BRIGHT PANELS', YEL), wn.bright ?? T0(17) + 3.0, T0(18), 0, Y2, 0.08);
  H(lbl('OPENED 1961', YEL), wn.y1961 ?? T0(18) + 1.2, T0(19), 0, Y1, 0.1);
  H(lbl('PARK HILL'), T0(19) + 0.2, END + 1, 0, 1.3, 0.12);
  H(lbl('SHEFFIELD'), T0(19) + 0.4, END + 1, 0, 1.02, 0.1);
  H(lbl('England · 1961', { color: '#ffe9c2' }), T0(19) + 0.8, T0(20), 0, 0.76, 0.065);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(20) + 0.6, END + 1, 0.34, -0.52, 0.1);
  const said = kit.bubble(scene, 'I said ONE!', [0, 0, 0], 0.42); said.visible = false;

  // ---------------- timeline ----------------
  const tSink = T0(2) + 0.3, tRise = T0(2) + 0.7;
  const tOpen4 = (wn.outside ?? T0(4) + 2.2) - 0.5;
  const tAll = (wn.every ?? T0(6) + 1.2) - 0.3, tThird = (wn.third ?? T0(7) + 1.4) - 0.4;
  const tB = T0(8) + 0.1, tWave = T0(8) + 0.5;
  const tTilt = T0(9) + 0.4, tLine = (wn.level ?? T0(10) + 1.6) - 0.3;
  const tGlow = T0(12) + 0.4;
  const tDecl = T0(16) + 0.3, tOut = (wn.frame ?? T0(17) + 2.0) - 1.2, tIn = (wn.bright ?? T0(17) + 3.0) - 0.4;
  const gagA = T0(15), knockT = (wn.knocks ?? gagA + 0.4), spreadT = (wn.spreads ?? gagA + 2.6) - 0.3, saidT = Math.min(T0(16) - 1.1, (wn.another ?? gagA + 4.4) + 0.2);
  const doorOpenT = k => k === 0 ? knockT + 0.5 : spreadT + (k - 1) * Math.max(0.3, (saidT - 0.2 - spreadT) / (GAGJ.length - 1));
  const gusX = t => t < knockT + 1.3 ? gagDoors[0].dx - 1.0 : lerp(gagDoors[0].dx - 1.0, gagDoors[5].dx - 0.6, prog(t, knockT + 1.3, saidT - knockT - 1.3, x => x));
  const GZ = 2.75;

  const recOf = t => f => {
    if (t < tOpen4) return 0;
    const isD = DECKS.includes(f);
    if (t < tAll) return f === GF ? prog(t, tOpen4, 1.0, ease.out) : 0;
    if (t < tThird) return f === GF ? 1 : prog(t, tAll + f * 0.06, 0.7, ease.out);
    return isD ? 1 : 1 - prog(t, tThird + (12 - f) * 0.05, 0.7, ease.inOut);
  };
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    K = t < tTilt ? 0 : prog(t, tTilt, 2.2, ease.inOut); K = Math.round(K * 200) / 200; shapeTerrain();
    // terraces
    terr.visible = t < tSink + 3;
    terr.position.y = t < tSink ? 0 : -16 * prog(t, tSink, 2.4, ease.in);
    corr.visible = t >= T0(3) && t < T0(4);
    // blocks
    const rf = recOf(t);
    A.clip.constant = t < T0(2) ? -1 : t < T0(3) ? lerp(0, ROOF + 1, prog(t, tRise, 2.6, ease.out)) : 1000;
    A.g.visible = t >= T0(2);
    Bk.clip.constant = t < tB ? -1 : t < T0(9) ? lerp(0, ROOF + 1, prog(t, tB, 1.6, ease.out)) : 1000;
    Bk.g.visible = t >= tB;
    // colour state: 0 brick, decline 0..1, bright 0..1
    const dec = t < tDecl ? 0 : prog(t, tDecl, 1.4);
    const brightOn = t >= tIn - 0.01;
    const outF = c => { if (t < tOut) return 0; const xw = (c.xc + 140) / 270; const go = prog(t, tOut + xw * 0.8 + c.f * 0.02, 0.5, ease.in);
      if (!brightOn) return go; return 1 - prog(t, tIn + xw * 0.8 + (12 - c.f) * 0.03, 0.45, ease.out); };
    const pcol = (c, o) => { if (brightOn) return o.set(BRIGHT[band4(c.f)]); o.set(BRICK[band4(c.f)]); return dec > 0 ? o.lerp(col2.set(0x78756f), 0.62 * dec) : o; };
    const wave = t >= tWave && t < T0(9) + 1 ? prog(t, tWave, 2.0, x => x) : (t >= T0(18) ? 1 : 0);
    const wcol = (B, Bi) => (c, o) => {
      const i = c.j * NF + c.f, rnd = B.winRnd[i];
      if (dec > 0 && !brightOn && rnd < 0.4 * dec) return o.set(0x8c6b46);
      const xw = (c.xc + 140) / 270 * 0.7 + c.f / 12 * 0.3;
      if (t >= tWave && t < T0(9) + 1) { const lit = wave > xw; return o.set(lit ? 0xffd27a : 0x2d3b48); }
      if (t >= T0(18) && rnd < 0.35) return o.set(0xffd27a);
      return o.set(brightOn ? 0x3b5266 : 0x2d3b48);
    };
    const glow = f => { if (t < T0(12) || t >= T0(14)) return 0; const k = DECKS.indexOf(f); if (k < 0) return 0; return prog(t, tGlow + (3 - k) * 0.45, 0.4); };
    const recKey = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(f => rf(f).toFixed(2)).join(',');
    const outKey = t >= tOut && t < tIn + 2.0 ? (t * 30).toFixed(0) : (t >= tIn + 2 ? 'B' : 'o');
    const key = [recKey, outKey, dec.toFixed(2), brightOn, t >= tWave && t < T0(9) + 1 ? wave.toFixed(2) : 'w', t >= T0(18), DECKS.map(glow).map(v => v.toFixed(2)).join(',')].join(';');
    if (A.g.visible) poseBlock(A, { rec: rf, out: outF, pcol, wcol: wcol(A), winW: brightOn ? 1.35 : 1, glow, key });
    if (Bk.g.visible) poseBlock(Bk, { rec: f => (t >= tB ? (DECKS.includes(f) ? 1 : 0) : 0), out: outF, pcol, wcol: wcol(Bk), winW: brightOn ? 1.35 : 1, glow: () => 0, key });
    // roof line
    roofLine.visible = t >= tLine && t < T0(12);
    if (roofLine.visible) { const k = prog(t, tLine, 1.3, ease.out); roofLine.scale.x = Math.max(0.01, 270 * k); roofLine.position.x = -140 + 135 * k; }
    // deck walkers
    walkers.forEach(w => { const x = -138 + (((w.x0 + w.v * t) % 266) + 266) % 266; const fm = fminAt(x);
      let vis = t >= tOpen4 + 0.8 && w.f >= fm && rf(w.f) > 0.9 && !(t >= T0(3) && t < T0(4));
      if (vis && w.f === GF && t >= T0(5) - 0.5 && t < T0(6) && Math.abs(x - floatX(t)) < 6) vis = false;
      if (vis && w.f === GF && t >= gagA - 0.3 && t < T0(16) && x > 30 && x < 75) vis = false;
      if (vis && t >= T0(13) && t < T0(14) && w.f === 7 && x < -60 && x > -95) vis = false;
      w.p.visible = vis; if (!vis) return;
      w.p.position.set(x, w.f * FH + 0.35 + (w.kid ? Math.abs(Math.sin(t * 10 + w.x0)) * 0.22 : Math.abs(Math.sin(t * 8 + w.x0)) * 0.05), w.z); w.p.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    // milk float
    float.visible = t >= T0(5) - 0.2 && t < T0(6);
    if (float.visible) { float.position.set(floatX(t), GF * FH + 0.35 + 0.02 * Math.sin(t * 20), 3.2); fWheels.forEach(w => (w.rotation.y = t * 8)); }
    // street boards
    boards.forEach((b, n) => { b.visible = t >= T0(14) && t < T0(15); if (b.visible) { const k = prog(t, (wn.name ?? T0(14) + 1.2) - 0.4 + n * 0.22, 0.35, ease.back); b.scale.set(Math.max(0.01, k) * 1.7, Math.max(0.01, k) * 1.7, 1); b.rotation.z = 0.08 * Math.sin(t * 3 + n) * k; } });
    weeds.visible = t >= tDecl + 0.5 && t < tOut + 0.6;
    if (weeds.visible) weeds.scale.y = prog(t, tDecl + 0.5, 0.8, ease.back);
    // ---- Gus gag S15 ----
    let gOn = false; said.visible = false; head.rotation.set(0, 0, 0); unfold();
    gagDoors.forEach((d, k) => { const o = t >= gagA - 1 && t < T0(16) ? prog(t, doorOpenT(k), 0.35, ease.out) : 0; d.piv.rotation.y = -1.6 * o; d.nb.visible = o > 0.5 && t < T0(16); if (d.nb.visible) d.nb.rotation.y = 0.0; });
    cups.forEach(c => (c.visible = false));
    if (t >= gagA && t < T0(16)) {
      gOn = true; gus.scale.setScalar(GS); fold();
      const gx = gusX(t), walking = t > knockT + 1.3 && t < saidT;
      gus.position.set(gx, GY + (walking ? Math.abs(Math.sin(t * 10)) * 0.06 : 0), GZ);
      gus.rotation.y = t < knockT + 1.2 ? Math.PI / 2 + 0.2 : t < saidT ? 0.35 : -Math.PI / 2 + 0.9;
      head.rotation.z = t < knockT + 0.6 ? -0.45 * Math.max(0, Math.sin((t - knockT) * 18)) : 0.1 * Math.sin(t * 9);
      // cups: one per opened door, stacked on his back, wobbling more as it grows
      const nC = gagDoors.filter((d, k) => t >= doorOpenT(k) + 0.45).length;
      let sx = 0, sy = GY + 1.02 * GS;
      for (let n = 0; n < cups.length; n++) {
        const tk = gagDoors[Math.min(n, 5)] ? doorOpenT(Math.min(n, 5)) + 0.45 : 1e9;
        if (n >= 6 || t < tk - 0.4) continue;
        const fly = prog(t, tk - 0.4, 0.4, ease.out), d = gagDoors[n];
        sx += 0.025 * n * Math.sin(t * 5.5 + n * 0.4);
        const tx = gus.position.x - 0.12 + sx, ty = sy + n * 0.17;
        cups[n].visible = true;
        cups[n].position.set(lerp(d.dx, tx, fly), lerp(GY + 1.2, ty, fly) + Math.sin(fly * Math.PI) * 0.5, lerp(A.zf - 0.25 - DR + 0.6, GZ, fly));
        cups[n].rotation.z = 0.04 * n * Math.sin(t * 5.5 + n * 0.4);
      }
      said.visible = t >= saidT; if (said.visible) { said.position.set(gus.position.x + 0.1, GY + 2.25, GZ); kit.popScale(said, prog(t, saidT, 0.3, ease.back)); }
    } else if (t >= T0(20) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(20), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(0, 2.5 * (1 - land), 0));
      if (land < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      const ac = lerp(-0.25, 0.25, clamp((t - T0(20)) / D(20)));
      gus.rotation.y = -Math.PI / 2 + ac + 0.85;
      head.rotation.y = -0.2 + 0.18 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn; perch.visible = t >= T0(18);
  });
  // corridor life
  on(t => { if (!corr.visible) return;
    cDoors.forEach((d, n) => { const shut = T0(3) + 0.6 + (n % 9) * 0.35; d.piv.rotation.y = d.s * (d.open ? 1.3 * (1 - prog(t, shut, 0.18, ease.in)) : 0); });
    cFolk.forEach(f => { const x = -CL / 2 + 2 + (((f.x0 + f.v * t) % (CL - 4)) + (CL - 4)) % (CL - 4); f.p.position.set(x, Math.abs(Math.sin(t * 8 + f.x0)) * 0.05, f.z); f.p.rotation.y = f.v > 0 ? Math.PI / 2 : -Math.PI / 2; }); });
  for (let k = 0; k < 9; k++) sfx.push({ t: T0(3) + 0.6 + k * 0.35, type: 'thud' });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const walkerX = t => lerp(-70, -88, clamp((t - T0(13) - 0.2) / (D(13) - 0.2)));
  const hero = local(kit, scene, [0, 0, 0], 0xe8762e); hero.visible = false;
  on(t => { hero.visible = t >= T0(13) && t < T0(14); if (!hero.visible) return; const x = walkerX(t), y = x > -81.5 ? 7 * FH + 0.35 : Math.max(G(x), 7 * FH + 0.35 - 0.3);
    hero.position.set(x, y + Math.abs(Math.sin(t * 9)) * 0.06, 3.3); hero.rotation.y = -Math.PI / 2; });
  dir
    // S0-S1 hook: fast low run down a terrace street, then lift over the roofs
    .follow(0, (t) => {
      if (t < T0(1)) { const u = t / T0(1), x = lerp(120, -10, u);
        return { pos: [x, 1.9 + 0.25 * Math.sin(u * 20) + 1.2 * u, 13.6], look: [x - 11, 2.6, 7.2] }; }
      const u = clamp((t - T0(1)) / D(1)), e = ease.inOut(u), x = lerp(-10, -36, u);
      return { pos: [x, lerp(3.4, 21, e), lerp(13.6, 2, e)], look: [x - 16, lerp(2.6, 6, e), lerp(7.2, -26, e)] };
    }, { fov: 62 })
    // S2 slab rises as the terraces sink
    .add({ t0: T0(2), orbit: { center: [-10, 0, 0], radius: 92, radius2: 66, height: 22, height2: 34, a0: 1.15, a1: 0.25, lookY: 16 }, push: 0, drift: 0, fov: 55 })
    // S3 inside the corridor
    .follow(T0(3), (t, u) => { const x = lerp(-27, 7, u); return { pos: [x, 1.65, -760 + 0.35 * Math.sin(u * 3)], look: [x + 9, 1.35, -760.2] }; }, { fov: 70 })
    // S4 deck 4 opens: camera close along the facade
    .follow(T0(4), (t, u) => { const x = lerp(-40, -22, u); return { pos: [x, lerp(17, 14.4, u), lerp(24, 13, ease.inOut(u))], look: [x + 9, 13.2, 3] }; }, { fov: 55 })
    // S5 milk float on the deck, camera retreating ahead of it
    .follow(T0(5), (t, u) => { const fx = floatX(t); return { pos: [fx + lerp(10, 4.2, u), 14.1, 3.7], look: [fx, 13.0, 2.9] }; }, { fov: 62 })
    // S6-S7 all decks open, then two of three close
    .follow(T0(6), (t) => { const u = clamp((t - T0(6)) / (T0(8) - T0(6))); return { pos: [lerp(40, -30, u), lerp(16, 24, u), lerp(44, 36, u)], look: [lerp(-5, -60, u), 18, 0] }; }, { fov: 55 })
    // S8 aerial: second block rises, windows light up
    .follow(T0(8), (t, u) => ({ pos: [lerp(70, 20, u), lerp(46, 40, u), lerp(68, 50, u)], look: [lerp(-25, -45, u), 14, -24] }), { fov: 55 })
    // S9-S10 the hill tilts in; level roof line
    .follow(T0(9), (t) => { const u = clamp((t - T0(9)) / (T0(11) - T0(9))); const x = lerp(150, 85, u); return { pos: [x, lerp(8, 30, u), lerp(38, 46, u)], look: [x - 45, lerp(16, 26, u), 0] }; }, { fov: 55 })
    // S11 glide down the facade from the top of the hill to the bottom
    .follow(T0(11), (t, u) => { const e = ease.inOut(u), x = lerp(-140, 60, u * 0.92 + e * 0.08); const g = Gk(x, 1); return { pos: [x, (g + ROOF) / 2 + 6, 62], look: [x + 8, (g + ROOF) / 2 + 1, 4] }; }, { fov: 58 })
    // S12 decks glow and meet the hill (from uphill)
    .follow(T0(12), (t, u) => ({ pos: [lerp(-128, -112, u), lerp(32, 29, u), lerp(40, 32, u)], look: [lerp(-62, -50, u), 20, 0] }), { fov: 55 })
    // S13 follow a resident off the end of a deck onto the grass
    .follow(T0(13), (t, u) => { const x = walkerX(t); return { pos: [x + lerp(6.5, 3.5, u), lerp(24.0, 23.6, u), lerp(9.5, 8.0, u)], look: [x - 2.5, 22, 3.0] }; }, { fov: 58 })
    // S14 street name boards along deck 4
    .follow(T0(14), (t, u) => { const x = lerp(92, 74, u); return { pos: [x, 15.6, lerp(13.5, 11.5, u)], look: [x - 8, 14.0, 4] }; }, { fov: 55 })
    // S15 Gus on the deck
    .follow(T0(15), (t, u) => { const x = gusX(t); return { pos: [x + lerp(3.6, 3.0, u), GY + 1.35, 4.35], look: [x + 0.2, GY + 1.15, GZ - 0.2] }; }, { fov: 52 })
    // S16 decline: wide oblique from the foot of the hill
    .follow(T0(16), (t, u) => ({ pos: [lerp(122, 92, u), lerp(18, 26, u), lerp(34, 30, u)], look: [lerp(95, 60, u) - 30, 20, 0] }), { fov: 55 })
    // S17 renovation: medium front view
    .follow(T0(17), (t, u) => ({ pos: [lerp(40, 10, u), lerp(22, 28, u), lerp(36, 32, u)], look: [lerp(22, -8, u), 23, 0] }), { fov: 58 })
    // S18-S19 golden hour: low on the hillside, rising into a hero orbit
    .follow(T0(18), (t) => { const u = clamp((t - T0(18)) / (T0(20) - T0(18))), e = ease.inOut(u); const a = lerp(1.15, -0.55, u), r = lerp(70, 175, e);
      return { pos: [Math.sin(a) * r, lerp(14, 70, e), 5 + Math.cos(a) * r], look: [lerp(10, -10, u), lerp(24, 18, u), lerp(0, -20, u)] }; }, { fov: 55 })
    // S20 Gus on the wall, camera gliding alongside
    .follow(T0(20), (t, u) => {
      const d = lerp(20, 18.8, u), a = lerp(-0.25, 0.25, u), cy = GUSF.y + 0.62 * GSF, off = 0.18 * d;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.5, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.5 + off, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  dir.punch([wn.sheff, wn.slab, wn.strang, wn.sky, wn.ten, wn.every, wn.third, wn.n995, wn.steep, wn.level, wn.four, wn.thirteen, wn.hillside, wn.name, saidT, wn.listed, wn.bright, wn.y1961, T0(19) + 0.2]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tRise + 1.5, type: 'thud' }, { t: tTilt + 2.0, type: 'thud' }, { t: knockT, type: 'pop' }, { t: saidT, type: 'ding' }, { t: tIn + 0.4, type: 'ding' });
  gagDoors.forEach((d, k) => sfx.push({ t: doorOpenT(k) + 0.45, type: 'pop' }));

  // framing checks for close shots
  poseBlock(A, { rec: f => (DECKS.includes(f) ? 1 : 0), out: () => 0, pcol: (c, o) => o.set(0xffffff), wcol: (c, o) => o.set(0), winW: 1, glow: () => 0, key: 'chk' });
  scene.updateMatrixWorld(true);
  const occ = []; A.g.traverse(o => o.isMesh && occ.push(o));
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.5)) console.error(`park-hill: blocked view in ${name}`); };
  chk('gus', [gagDoors[2].dx + 3.3, GY + 1.35, 4.35], [gagDoors[2].dx, GY + 0.7, GZ]);
  A.key = '';

  corr.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

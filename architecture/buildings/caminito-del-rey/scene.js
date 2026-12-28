// Caminito del Rey — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The gorge runs along X. North wall face at z ~ -15 (faces +Z), south wall face at z ~ +15.
// River at y ~ 0. Old 1905 path at y = PY on the north wall; the 2015 boardwalk just above it at y = NY.
import { hash, cbox, vcMat, mergeChunks, setRod, withFollow, withBandGuard, walker, helicopter } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 300; scene.fog.far = 1300;
  scene.add(camera);

  // ---------------- constants ----------------
  const TOP = 170, FZ = 15, PY = 100, NY = 102.6, CY = 92;
  const XW0 = -560, XW1 = 300, CW = 4;
  const PX0 = -250, PX1 = 250;            // old path extent
  const BX0 = -220, BX1 = 240;            // boardwalk extent
  const BX = 120;                         // bridge x
  const WFX = -262, WFX2 = 262;           // waterfalls
  const ROCK = [0xc9b79a, 0xb9a688, 0xd4c4a8, 0xa8987e, 0xc2a47e, 0xbfae94, 0x9e8f78, 0xcfae86].map(h => new THREE.Color(h));
  const TOPC = 0x9aa66a;

  // ---------------- gorge walls (column boxes, merged per chunk) ----------------
  const layers = []; { const r = rng(9); let y = -3; while (y < TOP - 3) { const h = 3.5 + r() * 5.5; layers.push([y, Math.min(TOP, y + h)]); y += h; } layers[layers.length - 1][1] = TOP; }
  const band = (l0, l1) => l1 > CY - 4 && l0 < NY + 5;           // no rock may stick out across the path band
  const wallGeo = [], ledges = [];
  const nC = Math.round((XW1 - XW0) / CW);
  for (const side of [-1, 1]) {
    for (let c = 0; c < nC; c++) {
      const x0 = XW0 + c * CW, x1 = x0 + CW;
      layers.forEach(([l0, l1], L) => {
        const h1 = hash(c * 3 + (side > 0 ? 7 : 0), L), h2 = hash(Math.floor(c / 3) + (side > 0 ? 91 : 0), L * 5 + 2);
        let j = band(l0, l1) ? 0.1 + h1 * 1.0 : -2.6 + h2 * 3.2 + h1 * 2.4;   // + = recessed, - = protruding into the gorge
        if (side > 0 && Math.abs(x0 - BX) < 12 && band(l0, l1)) j = 0.1 + h1 * 0.8;
        const face = FZ + j, col = ROCK[(L * 3 + Math.floor(h2 * 3)) % ROCK.length].clone().multiplyScalar(0.8 + 0.34 * h1);
        const topc = L === layers.length - 1 ? TOPC : (h1 > 0.7 ? 0x8fa060 : col.clone().multiplyScalar(1.07).getHex());
        if (side < 0 && band(l0, l1) && x0 >= -110 && x0 < 170) {          // fine relief where the camera gets close
          const rows = Math.max(1, Math.round((l1 - l0) / 1.3));
          for (let a = 0; a < 3; a++) for (let b = 0; b < rows; b++) {
            const xa = x0 + a * CW / 3, ya = l0 + b * (l1 - l0) / rows, hh = hash(c * 3 + a, L * 17 + b);
            const jj = 0.15 + hh * 1.25 + (hash(Math.floor((c * 3 + a) / 2), L * 7 + Math.floor(b / 2)) > 0.8 ? 0.8 : 0);
            const cc = col.clone().multiplyScalar(0.72 + 0.5 * hh);
            wallGeo.push(cbox(xa, xa + CW / 3, ya, ya + (l1 - l0) / rows, -90, -(FZ + jj), cc.getHex(), cc.clone().multiplyScalar(1.1).getHex()));
          }
        } else if (side < 0) wallGeo.push(cbox(x0, x1, l0, l1, -90, -face, col.getHex(), topc));
        else wallGeo.push(cbox(x0, x1, l0, l1, face, 90, col.getHex(), topc));
        if (j < -0.6 && h1 > 0.45 && L < layers.length - 1) ledges.push([(x0 + x1) / 2, l1, side * (face + 0.6)]);
      });
    }
  }
  const rockMat = vcMat();
  mergeChunks(scene, wallGeo, rockMat, 120);
  // plateau tops + far terrain
  { const g = [];
    g.push(cbox(XW0 - 400, XW1, -3, TOP, -700, -90, 0xb9a688, TOPC));
    g.push(cbox(XW0 - 400, XW1, -3, TOP, 90, 700, 0xb9a688, TOPC));
    const r = rng(31);
    for (let n = 0; n < 160; n++) { const x = XW0 - 300 + r() * 1100, z = (r() < 0.5 ? -1 : 1) * (100 + r() * 500), s = 6 + r() * 20; g.push(cbox(x, x + s, TOP, TOP + 2 + r() * 14, z, z + s * (0.6 + r()), ROCK[n % 8].getHex(), TOPC)); }
    for (let x = -1400; x < 1400; x += 60) { const h = 90 + r() * 160; g.push(cbox(x, x + 60, 0, h, 1100 + r() * 80, 1400, ROCK[Math.floor(r() * 8)].getHex(), TOPC)); g.push(cbox(x, x + 60, 0, h + 40, -1400, -1100 - r() * 80, ROCK[Math.floor(r() * 8)].getHex(), TOPC)); }
    mergeChunks(scene, g, vcMat(), 400); }
  // bushes on ledges and on the plateau
  { const r = rng(5), list = [...ledges];
    for (let n = 0; n < 700; n++) { const x = XW0 + r() * (XW1 - XW0 + 100), s = r() < 0.5 ? -1 : 1; list.push([x, TOP, s * (16 + r() * 200)]); }
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), list.length);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler(), cc = new THREE.Color();
    const G = [0x7a9a4e, 0x6b8f45, 0x8aa65a, 0x5f8240];
    list.forEach(([x, y, z], k) => { const s = 0.8 + hash(k, 3) * 1.8; E.set(k, k * 1.3, 0); Q.setFromEuler(E); Sc.set(s, s * 0.8, s); P.set(x, y + 0.3, z); M.compose(P, Q, Sc); m.setMatrixAt(k, M); m.setColorAt(k, cc.setHex(G[k % 4])); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m); }

  // ---------------- river, banks, waterfalls, power houses, dam ----------------
  kit.plane(scene, [3000, 3000], 0x9cbf6e, [0, -0.2, 0]);
  const river = kit.water(scene, [1800, 2 * FZ + 8], [0, 0.3, 0]);
  { const r = rng(17), g = [];
    for (let x = XW0; x < XW1 + 40; x += 2.5) for (const s of [-1, 1]) { const w = 1.5 + r() * 2.5, h = 0.4 + r() * 1.4; const z0 = s < 0 ? -FZ - 1 : FZ - 1.5 - r() * 3; g.push(cbox(x, x + w, -1, h, s < 0 ? -FZ - 1 : z0, s < 0 ? -FZ + 1.5 + r() * 3 : FZ + 1, ROCK[Math.floor(r() * 8)].clone().multiplyScalar(0.8).getHex())); }
    mergeChunks(scene, g, vcMat(), 150); }
  // moving water streaks + floating debris (river motion)
  const streaks = [];
  { const r = rng(8); for (let n = 0; n < 220; n++) { const b = kit.box(scene, [2 + r() * 4, 0.08, 0.3], 0xe8f4fa, [0, 0, 0]); b.castShadow = false; streaks.push({ b, x0: r() * 700, z: -12 + r() * 24, v: 6 + r() * 5, ph: r() * 6 }); } }
  // waterfalls (sheet + falling streaks)
  const falls = [];
  for (const [x, s] of [[WFX, -1], [WFX2, 1]]) {
    const z = s * (FZ - 0.2);
    kit.box(scene, [7, TOP - 6, 1.0], 0xdff1f8, [x, 0, z], { roughness: 0.3 }).castShadow = false;
    const st = []; for (let n = 0; n < 26; n++) { const b = kit.box(scene, [1.2, 10, 0.4], 0xffffff, [x - 3 + (n % 6) * 1.2, 0, z - s * 0.6]); b.castShadow = false; st.push({ b, o: hash(n, x) * (TOP - 6) }); }
    const foam = []; for (let n = 0; n < 8; n++) foam.push(kit.box(scene, [2, 1.2, 2], 0xffffff, [x - 6 + n * 1.7, 0, z - s * 3]));
    falls.push({ st, foam, x, z, s });
  }
  // power houses at the waterfalls
  const turbines = [];
  for (const [x, s] of [[WFX + 16, -1], [WFX2 - 16, 1]]) {
    const z = s * (FZ - 4);
    kit.box(scene, [14, 9, 6], 0xe9e1cf, [x, 0.5, z]);
    kit.box(scene, [15, 0.8, 7], 0xb0563a, [x, 9.5, z]);
    for (let k = -1; k <= 1; k++) kit.box(scene, [2, 3.5, 0.2], 0x3c4c5a, [x + k * 4, 4, z - s * 3.05]);
    const wheel = new THREE.Group(); wheel.position.set(x - 8, 3, z); scene.add(wheel);
    for (let k = 0; k < 6; k++) { const p = kit.box(wheel, [0.4, 5.4, 1.4], 0x6b5a48, [0, 0, 0], { center: true }); p.rotation.z = k * Math.PI / 6; }
    turbines.push(wheel);
  }
  // the 1921 dam, upstream (west)
  kit.box(scene, [10, 80, 2 * FZ + 10], 0xd9d4cb, [-340, -1, 0]);
  kit.box(scene, [12, 2, 2 * FZ + 10], 0xbcb6ab, [-340, 79, 0]);
  kit.water(scene, [400, 2 * FZ + 6], [-546, 74, 0]);
  // village at the gorge exit (east) with a road and cars
  const cars = [];
  { const hg = new THREE.Group(), r = rng(12);
    for (let n = 0; n < 30; n++) { const x = 330 + r() * 160, z = -90 + r() * 180; if (Math.abs(z) < 24) continue;
      const w = 6 + r() * 4, d = 5 + r() * 3, h = 4 + r() * 4;
      kit.box(hg, [w, h, d], 0xf6f2ea, [x, 0, z]); kit.box(hg, [w + 0.6, 0.8, d + 0.6], 0xc0623f, [x, h, z]); }
    scene.add(hg);
    kit.box(scene, [600, 0.15, 6], 0x7d756c, [600, 0, 34]);
    for (let n = 0; n < 6; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), x0: n * 100, v: n % 2 ? 9 : -9 }); }

  // ---------------- water channel (1901) ----------------
  const chanGroup = new THREE.Group(); scene.add(chanGroup);
  const chan = kit.box(chanGroup, [1, 1.3, 1.8], 0xa59d90, [0, CY - 1.3, -FZ - 0.4]);
  const chanW = kit.box(chanGroup, [1, 0.1, 1.2], 0x6fb3d2, [0, CY - 0.25, -FZ - 0.4], { roughness: 0.3 });
  const setChan = (xa, xb) => { const L = Math.max(0.01, xb - xa); [chan, chanW].forEach(m => { m.scale.x = L; m.position.x = (xa + xb) / 2; }); chanGroup.visible = xb - xa > 0.2; };
  const chanFlow = []; for (let n = 0; n < 40; n++) { const b = kit.box(chanGroup, [2, 0.06, 0.3], 0xe8f4fa, [0, CY - 0.18, -FZ - 0.4]); b.castShadow = false; chanFlow.push(b); }

  // ---------------- naive riverbed path ----------------
  const tiles = [];
  for (let x = -160; x < -30; x += 2.2) tiles.push(kit.box(scene, [1.6, 0.3, 1.4], 0xd8cdb5, [x, 0.55, -FZ + 2.2 + Math.sin(x * 0.3) * 0.3]));

  // ---------------- old 1905 path: rails + concrete slabs per 3 m segment ----------------
  const railMat = kit.mat(0x7e858c, { unique: true, metalness: 0.3, roughness: 0.6 });
  const slabMat = kit.mat(0xd9d2c4, { unique: true });
  const slabDark = kit.mat(0x9a948a, { unique: true });
  const segs = [];
  for (let x = PX0, i = 0; x < PX1; x += 3, i++) {
    const g = new THREE.Group(); g.position.set(x + 1.5, PY, 0); scene.add(g);
    const rails = new THREE.Group(); g.add(rails);
    for (const dx of [-0.8, 0.8]) { kit.box(rails, [0.16, 0.26, 2.9], 0, [dx, -0.3, -FZ - 0.3], { material: railMat }); kit.box(rails, [0.36, 0.05, 2.9], 0, [dx, -0.34, -FZ - 0.3], { material: railMat }); }
    const slab = kit.box(g, [2.96, 0.22, 2.55], 0, [0, -0.04, -FZ - 0.5], { material: slabMat });
    const crack = kit.box(g, [0.08, 0.02, 1.6 + hash(i, 4)], 0x5a554e, [hash(i, 5) - 0.5, 0.185, -FZ - 0.4]); crack.rotation.y = hash(i, 6) - 0.5; crack.visible = false;
    const fall = hash(i, 3) < 0.3 && !(x > -6 && x < 6), railsFall = fall && hash(i, 7) < 0.4;
    segs.push({ g, rails, slab, crack, x: x + 1.5, i, fall, railsFall, tf: 0 });
  }
  // features for the falling animation (times assigned below, relative to sentence 9)
  // a closed barrier
  const barrier = new THREE.Group(); scene.add(barrier); barrier.position.set(18, PY + 0.2, -FZ + 0.4);
  for (let k = 0; k < 5; k++) kit.box(barrier, [0.3, 0.25, 2.3], k % 2 ? 0x222222 : 0xf2c14e, [k * 0.3 - 0.6, 0.9, -0.6]);
  kit.box(barrier, [0.15, 1.1, 0.15], 0x555555, [0, 0, -1.6]); kit.box(barrier, [0.15, 1.1, 0.15], 0x555555, [0, 0, 0.4]);
  barrier.visible = false;

  // build head line (twist beat)
  const glowMat = kit.mat(0xffb14a, { unique: true, emissive: 0xff8a1a, emissiveIntensity: 1.2 });
  const glow = kit.box(scene, [1, 0.35, 0.35], 0, [0, PY + 0.1, -FZ + 0.4], { material: glowMat }); glow.castShadow = false;
  // rope worker (rails + slabs)
  const ropeMan = walker(kit, scene, { cap: 0x6b5a48 }); const rope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.04, 0x8a6a4a);
  const drill = kit.box(ropeMan, [0.8, 0.12, 0.12], 0x3a3f47, [0.4, 1.15, 0], { center: true });

  // ---------------- 2015 boardwalk segments ----------------
  const woodC = [0xb07a4a, 0xa06c40, 0xbd8957, 0x9a6a3e], steelC = 0xc9d0d6;
  function rodGeo(A, B, r, col) {
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, 6).toNonIndexed(); g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.applyQuaternion(q); g.translate(a.x, a.y, a.z); g.deleteAttribute('uv');
    const c = new THREE.Color(col), C = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < C.length; i += 3) C.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
  }
  // geometry of one 4 m boardwalk segment in local coords (x -2..2), side = -1 north wall / +1 south wall
  function bwParts(side, seed) {
    const zf = side * FZ, out = -side;                  // out = direction away from the wall
    const zIn = zf + side * 1.0, zOut = zf + out * 2.3;  // deck from inside the rock to 2.3 m out
    const deck = [], steel = [], brackets = [];
    for (let k = 0; k < 8; k++) { const x0 = -2 + k * 0.5; deck.push(cbox(x0 + 0.02, x0 + 0.48, -0.14, 0, Math.min(zIn, zOut), Math.max(zIn, zOut), woodC[(k + seed) % 4])); }
    for (const zz of [zf + out * 0.4, zf + out * 2.0]) deck.push(cbox(-2, 2, -0.38, -0.14, zz - 0.12, zz + 0.12, 0x8a5e36));   // beams
    const zr = zf + out * 2.2;
    for (const px of [-1.5, 0.5]) steel.push(cbox(px - 0.04, px + 0.04, 0, 1.1, zr - 0.04, zr + 0.04, steelC));
    steel.push(cbox(-2, 2, 1.05, 1.12, zr - 0.05, zr + 0.05, steelC));
    for (const yy of [0.35, 0.7]) steel.push(cbox(-2, 2, yy - 0.015, yy + 0.015, zr - 0.015, zr + 0.015, 0xaab3bb));
    for (const px of [-1, 1]) brackets.push(rodGeo([px, -1.9, zf + out * 0.05], [px, -0.38, zf + out * 2.0], 0.06, steelC), cbox(px - 0.15, px + 0.15, -2.1, -1.7, zf + out * 0.08 - 0.1, zf + out * 0.08 + 0.1, 0x8a9096));
    return { deck, steel, brackets };
  }
  const bwMat = vcMat({ flatShading: false, roughness: 0.8 });
  const { mergeGeometries } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js');
  const FEAT0 = 44, FEAT1 = 68;                         // featured segments built in close-up
  const bw = [];
  const addBw = (x, side, seed) => {
    const p = bwParts(side, seed), g = new THREE.Group(); g.position.set(x, NY, 0); scene.add(g);
    const m = new THREE.Mesh(mergeGeometries([...p.deck, ...p.steel, ...p.brackets]), bwMat); m.castShadow = m.receiveShadow = true; g.add(m);
    g.visible = false; return g;
  };
  for (let x = BX0 + 2, k = 0; x < BX1; x += 4, k++) {
    if (x > FEAT0 && x < FEAT1) continue;
    bw.push({ g: addBw(x, -1, k), x, side: -1 });
  }
  const bwSouth = []; for (let x = BX - 2, k = 0; x < BX + 60; x += 4, k++) bwSouth.push(addBw(x, 1, k + 3));
  // featured segments (brackets, planks animated individually)
  const feat = [];
  for (let x = FEAT0 + 2, n = 0; x < FEAT1; x += 4, n++) {
    const p = bwParts(-1, n), g = new THREE.Group(); g.position.set(x, NY, 0); scene.add(g);
    const br = new THREE.Mesh(mergeGeometries(p.brackets), bwMat); br.castShadow = true; g.add(br);
    const planks = p.deck.map(geo => { const m = new THREE.Mesh(geo, bwMat); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
    const st = new THREE.Mesh(mergeGeometries(p.steel), bwMat); st.castShadow = true; g.add(st);
    g.visible = false; feat.push({ g, br, planks, st, x, n });
  }

  // ---------------- suspension bridge ----------------
  const bridge = new THREE.Group(); scene.add(bridge);
  const bz0 = -FZ + 2.3, bz1 = FZ - 2.3, bLen = bz1 - bz0, bPieces = [];
  for (let k = 0; k < Math.ceil(bLen / 0.6); k++) {
    const z = bz0 + k * 0.6, sag = 0.9 * Math.sin(Math.PI * (z - bz0) / bLen);
    const piece = new THREE.Group(); piece.position.set(BX, NY - sag, z); bridge.add(piece);
    kit.box(piece, [1.6, 0.12, 0.54], woodC[k % 4], [0, -0.12, 0.27]);
    for (const s of [-1, 1]) { kit.box(piece, [0.05, 1.1, 0.05], steelC, [s * 0.85, 0, 0.27]); kit.box(piece, [0.04, 0.04, 0.6], 0xaab3bb, [s * 0.85, 0.55, 0.3]); kit.box(piece, [0.06, 0.06, 0.62], steelC, [s * 0.85, 1.1, 0.3]); }
    bPieces.push(piece);
  }
  bridge.visible = false;
  // dimension rods
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const dim100 = kit.rod(scene, [6, 0.5, -FZ + 1.5], [6, PY, -FZ + 1.5], 0.25, 0, { material: dimMat }); dim100.visible = false;
  const dim105 = kit.rod(scene, [BX + 3, 0.5, 0], [BX + 3, NY - 0.9, 0], 0.3, 0, { material: dimMat }); dim105.visible = false;

  // ---------------- people ----------------
  const crew = [0, 1, 2, 3].map(n => walker(kit, scene, { cap: [0x6b5a48, 0x3a3f47, 0x8a6a4a, 0x55606b][n] }));
  crew.forEach((w, n) => { const pick = kit.box(w, [0.08, 1.4, 0.08], 0x7a5a3a, [0.25, 0.4, 0.25]); pick.rotation.z = 0.5; });
  const workers1905 = [0, 1, 2, 3, 4].map(n => walker(kit, scene, { cap: [0x6b5a48, 0x3a3f47, 0x8a6a4a, 0x55606b, 0x6b5a48][n], pack: n % 2 ? 0x7a6a50 : null }));
  const proc = [];
  for (let n = 0; n < 7; n++) {
    const w = walker(kit, scene, { cap: n === 2 ? null : 0x2d2f33 });
    if (n === 2) { kit.box(w, [0.5, 0.12, 0.62], 0xd9a21b, [0, 1.0, 0]); const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.2, 8), kit.mat(0xe8b62a, { metalness: 0.5, roughness: 0.4 })); cr.position.y = 1.78; w.add(cr); }
    if (n === 0 || n === 5) { kit.box(w, [0.05, 2.6, 0.05], 0x5a4a3a, [0.2, 0.6, 0]); kit.box(w, [0.9, 0.55, 0.04], [0xc9403a, 0xf2c14e][n === 0 ? 0 : 1], [0.65, 2.55, 0]); }
    proc.push(w);
  }
  const helmets = [0xffffff, 0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0];
  const hikers = [];
  for (let n = 0; n < 34; n++) hikers.push({ p: walker(kit, scene, { helmet: helmets[n % 5], pack: [0x3a6ea5, 0x6b8f45, 0xc0623f, 0x55606b][n % 4] }), x0: -40 + hash(n, 1) * 190, v: (n % 2 ? 1 : -1) * (1.0 + hash(n, 2) * 0.5), lane: n % 2 ? -14.2 : -15.2 });
  const fan = walker(kit, scene, { helmet: 0xf2c14e, pack: 0xc0623f }); fan.visible = false;
  const crossers = [0, 1, 2].map(n => walker(kit, scene, { helmet: helmets[(n + 2) % 5], pack: 0x3a6ea5 }));

  // helicopter with a bundle of planks on a long line
  const heli = helicopter(kit, scene); heli.visible = false;
  const line = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0x222222); line.visible = false;
  const bundle = new THREE.Group(); scene.add(bundle); bundle.visible = false;
  for (let k = 0; k < 6; k++) kit.box(bundle, [4, 0.16, 0.3], woodC[k % 4], [0, Math.floor(k / 3) * 0.17, (k % 3) * 0.32 - 0.32]);
  kit.box(bundle, [0.1, 0.5, 1.1], 0xf2b632, [-1.4, 0, 0]); kit.box(bundle, [0.1, 0.5, 1.1], 0xf2b632, [1.4, 0, 0]);
  const catcher = walker(kit, scene, { helmet: 0xf2c14e }); catcher.visible = false;

  // Gus the pigeon with half a walnut shell
  const gus = kit.pigeon(scene, 0.36); gus.visible = false;
  { const shell = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x6e4a2a, { roughness: 0.95 }));
    shell.position.set(0.66, 1.3, 0); shell.rotation.z = -0.15; shell.castShadow = true; gus.add(shell);
    for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 4, 16, Math.PI), kit.mat(0x6b4426)); r.position.set(0.66, 1.3, 0); r.rotation.set(0, k * Math.PI / 5, 0); r.rotation.z = -0.15; gus.add(r); } }
  const niceBubble = kit.bubble(scene, 'Nice helmet!', [0, 0, 0], 0.55); niceBubble.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 0.36); nextBubble.visible = false;

  // ---------------- HUD labels (pinned to the camera, upper part of the frame) ----------------
  const hud = (text, frac, h, opts) => {
    const d = 10, half = d * Math.tan(THREE.MathUtils.degToRad(25)) / camera.aspect;   // logical fov 50 (horizontal)
    const s = kit.label(camera, text, [0, (1 - 2 * frac) * half, -d], h, opts); s.material.depthTest = false; s.visible = false; return s;
  };
  const L100 = hud('100+ m', 0.2, 1.3), L1901 = hud('1901', 0.2, 1.5), L1905 = hud('1905', 0.2, 1.5), L1921 = hud('1921', 0.2, 1.5);
  const L2015 = hud('2015', 0.16, 1.5), L105 = hud('105 m', 0.2, 1.5), L1m = hud('1 m wide', 0.22, 1.1);
  const Lold = hud('OLD PATH BELOW', 0.33, 0.7, { color: '#ffd9a8' });
  const Lclosed = hud('CLOSED', 0.2, 1.3, { color: '#ffd23f' });
  const title = hud('CAMINITO DEL REY', 0.19, 1.0), sub = hud('Málaga · 1905 / 2015', 0.28, 0.6);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const wrap = (v, a, b) => a + (((v - a) % (b - a)) + (b - a)) % (b - a);
  const sentAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t) i = k; return i; };

  // build schedule of the old path
  const RA = -30, RB = 12;                               // section built on camera (S5-S6)
  const railT = s => s.x < RA || s.x > RB ? T0(7) : T0(5) + 0.4 + (s.x - RA) / (RB - RA) * (D(5) - 0.8);
  const slabT = s => s.x < RA || s.x > RB ? T0(7) : T0(6) + 0.2 + (s.x - RA) / (RB - RA) * (D(6) - 0.9);
  segs.forEach(s => { s.tf = T0(9) + 1.4 + hash(s.i, 9) * (D(9) - 1.8); if (s.x > 20 && s.x < 60) s.tf = T0(9) + 1.0 + (60 - s.x) / 40 * (D(9) - 1.6); });
  const wobble = segs.find(s => s.x > 2 && s.x < 6);
  // boardwalk build schedule
  const bwT = b => b.x < -60 ? T0(11) + 0.2 : b.x < FEAT0 ? T0(11) + 0.3 + (b.x + 60) / (FEAT0 + 60) * (D(11) - 0.6) : T0(13) + 0.3 + (b.x - FEAT1) / (BX1 - FEAT1) * 1.5;

  // ---------------- timeline ----------------
  on(t => {
    const si = sentAt(t);
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    // river level: rises in "small problem"
    const flood = prog(t, T0(3) + 0.3, 1.6) * (1 - prog(t, T0(4), 0.1));
    river.position.y = 0.3 + 1.0 * flood;
    streaks.forEach(s => { s.b.position.set(wrap(s.x0 + s.v * (1 + 1.5 * flood) * t, -360, 340), river.position.y + 0.04 + 0.25 * flood * Math.max(0, Math.sin(t * 3 + s.ph)), s.z); });
    falls.forEach(f => { f.st.forEach(q => { const y = TOP - 8 - wrap(q.o + t * 26, 0, TOP - 14); q.b.position.y = y; }); f.foam.forEach((b, n) => { const k = 1 + 0.35 * Math.sin(t * 7 + n); b.scale.set(k, k, k); b.position.y = river.position.y - 0.4; }); });
    turbines.forEach(w => (w.rotation.z = -t * 2.2));
    cars.forEach(c => { const x = wrap(c.x0 + c.v * t, 310, 900); c.c.position.set(x, 0, 34 + (c.v > 0 ? 1.4 : -1.4)); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });

    // channel draws in S1
    const ch = t < T0(1) ? 0 : prog(t, T0(1) + 0.3, D(1) - 0.6, ease.inOut);
    setChan(-250, lerp(-250, 250, ch));
    chanFlow.forEach((b, n) => { const x = wrap(-250 + n * 12.5 + t * 4, -250, 250); b.position.x = x; b.visible = x < lerp(-250, 250, ch); });

    // naive path tiles: appear S2, sink S3
    tiles.forEach((b, n) => { const ta = T0(2) + 1.4 + n * 0.03; b.visible = t >= ta && t < T0(4); const sink = prog(t, T0(3) + 0.6 + ((n * 7) % 13) * 0.22, 0.9); b.position.y = 0.4 - 2.4 * sink + (t < ta + 0.3 ? 1.5 * (1 - prog(t, ta, 0.3)) : 0); b.rotation.z = sink * (n % 2 ? 0.5 : -0.4); b.position.x = -160 + n * 2.2 + sink * 6; });
    crew.forEach((w, n) => { w.visible = t >= T0(2) && t < T0(4); const x = -120 + n * 2.4 + (t - T0(2)) * 1.2; w.position.set(x, 0.8 + Math.abs(Math.sin(t * 8 + n)) * 0.06 - 0.2 * flood, -FZ + 2.6 + (n % 2) * 0.8); w.rotation.y = 0; });

    // twist: glowing line sweeps along the wall
    const gl = prog(t, T0(4) + 0.6, D(4) - 0.8, ease.out);
    glow.visible = t >= T0(4) + 0.6 && t < T0(5) + 0.6;
    glow.scale.x = Math.max(0.01, 160 * gl); glow.position.x = -80 + 80 * gl;
    glowMat.emissiveIntensity = 1.0 + 0.6 * Math.sin(t * 9);

    // old path: rails then slabs, then decay
    const rust = prog(t, T0(9) + 0.2, 1.2);
    railMat.color.setHex(0x7e858c).lerp(new THREE.Color(0xa0522d), rust);
    segs.forEach(s => {
      const rt = railT(s), st = slabT(s);
      s.g.visible = t >= rt - 0.01;
      if (!s.g.visible) return;
      s.rails.position.z = -2.6 * (1 - prog(t, rt, 0.35, ease.out));
      s.slab.visible = t >= st; if (s.slab.visible) s.slab.position.y = -0.04 + 3 * (1 - prog(t, st, 0.3, ease.in));
      s.slab.material = t > T0(9) + 0.6 && hash(s.i, 11) < 0.5 ? slabDark : slabMat;
      s.crack.visible = t > T0(9) + 0.5 + hash(s.i, 12) * 0.8 && s.slab.visible;
      s.g.position.y = PY; s.g.rotation.set(0, 0, 0); s.slab.rotation.set(0, 0, 0); s.rails.rotation.set(0, 0, 0);
      if (s.fall && t > s.tf) {
        const dt = t - s.tf, dy = 4.9 * dt * dt;
        if (dy > 90) { s.slab.visible = false; s.crack.visible = false; if (s.railsFall) s.rails.visible = false; }
        else { s.slab.position.y = -0.04 - dy; s.slab.rotation.set(dt * 1.3, 0, dt * 0.7 * (s.i % 2 ? 1 : -1)); s.crack.visible = false; if (s.railsFall) { s.rails.position.y = -dy * 0.9; s.rails.rotation.x = dt * 0.9; } }
      } else { s.rails.visible = true; s.rails.position.y = 0; }
    });
    // wobbling slab in S10
    if (wobble && t >= T0(10) && t < T0(11) + 0.5) wobble.slab.rotation.x = Math.sin(t * 14) * 0.05;
    barrier.visible = t >= T0(9) + 2.2 && t < T0(11); if (barrier.visible) barrier.scale.setScalar(Math.max(0.01, prog(t, T0(9) + 2.2, 0.35, ease.back)));

    // rope worker S5-S6 follows the build head
    const hx = t < T0(6) ? lerp(RA, RB, clamp((t - T0(5) - 0.4) / (D(5) - 0.8))) : lerp(RA, RB, clamp((t - T0(6) - 0.2) / (D(6) - 0.9)));
    ropeMan.visible = rope.visible = t >= T0(5) && t < T0(7);
    ropeMan.position.set(hx + 1.5, PY - 1.6 + Math.sin(t * 3) * 0.1, -FZ + 0.9); ropeMan.rotation.y = Math.PI / 2; ropeMan.rotation.z = 0.15;
    drill.rotation.x = t * 30; drill.visible = t < T0(6);
    setRod(rope, new THREE.Vector3(hx + 1.5, PY - 0.2, -FZ + 0.85), new THREE.Vector3(hx + 1.5, TOP, -FZ - 0.5));

    // 1905 workers walking the new path
    workers1905.forEach((w, n) => { w.visible = si === 7; const x = -40 + n * 2.2 + (t - T0(7)) * 1.4; w.position.set(x, PY + 0.2 + Math.abs(Math.sin(t * 7 + n)) * 0.05, -FZ + 0.15); w.rotation.y = 0; });
    // 1921 procession walking west toward the dam
    proc.forEach((w, n) => { w.visible = si === 8; const x = -60 + n * 1.9 - (t - T0(8)) * 1.3; w.position.set(x, PY + 0.2 + Math.abs(Math.sin(t * 6 + n)) * 0.05, -FZ + 0.15); w.rotation.y = Math.PI; });

    // boardwalk segments assemble
    bw.forEach(b => { const tb = bwT(b); b.g.visible = t >= tb; if (b.g.visible) { const k = prog(t, tb, 0.45, ease.back); b.g.position.y = NY + 4 * (1 - prog(t, tb, 0.45, ease.out)); b.g.scale.set(1, Math.max(0.01, k), 1); } });
    bwSouth.forEach(g => { g.visible = t >= T0(13); });
    feat.forEach(f => {
      const t0 = T0(12) + 0.2 + f.n * 0.75;
      f.g.visible = t >= T0(12);
      f.br.visible = t >= t0; if (f.br.visible) f.br.position.z = -1.6 * (1 - prog(t, t0, 0.35, ease.out));
      f.planks.forEach((p, k) => { const tp = t0 + 0.35 + k * 0.07; p.visible = t >= tp; if (p.visible) p.position.y = 1.4 * (1 - prog(t, tp, 0.25, ease.in)); });
      f.st.visible = t >= t0 + 1.1; if (f.st.visible) f.st.scale.y = Math.max(0.01, prog(t, t0 + 1.1, 0.3, ease.back));
    });

    // helicopter S13
    const hk = prog(t, T0(13), D(13) + 0.3, ease.out);
    heli.visible = line.visible = bundle.visible = si === 13;
    const hp = new THREE.Vector3(lerp(150, 104, hk), lerp(138, 127, hk), lerp(2, -3, hk));
    heli.position.copy(hp); heli.rotation.y = Math.PI + 0.08 * Math.sin(t * 1.3); heli.rotation.z = -0.12 * (1 - hk); heli.userData.spin(t);
    const bp = new THREE.Vector3(hp.x + 1.2 * Math.sin(t * 1.7), hp.y - 22 + 0.5 * Math.sin(t * 2.3), hp.z - 6 * hk);
    bundle.position.copy(bp); bundle.rotation.y = 0.2 * Math.sin(t * 1.1);
    setRod(line, bp.clone().add(new THREE.Vector3(0, 0.3, 0)), hp.clone().add(new THREE.Vector3(0, -1.8, 0)));
    catcher.visible = si === 13; catcher.position.set(102, NY, -14.6); catcher.rotation.y = 0; catcher.children[0].rotation.z = 0;

    // hikers on the boardwalk (2015 onward)
    hikers.forEach((h, n) => {
      h.p.visible = t >= T0(14);
      const x = wrap(h.x0 + h.v * (t - T0(14)), -40, 150);
      const near = (Math.abs(x - 22) < 6 && si === 15) || (si === 18 && Math.abs(x - 96) < 8);   // keep the Gus spots clear
      h.p.position.set(near ? x + (si === 18 ? 16 : 12) : x, NY + Math.abs(Math.sin(t * 7 + n)) * 0.05, h.lane); h.p.rotation.y = h.v > 0 ? 0 : Math.PI;
    });
    crossers.forEach((c, n) => { c.visible = t >= T0(16); const u = wrap((t - T0(16)) * 0.09 + n * 0.33, 0, 1), z = lerp(bz0, bz1, u); c.position.set(BX + (n % 2 ? 0.3 : -0.3), NY - 0.9 * Math.sin(Math.PI * u) + Math.abs(Math.sin(t * 7 + n)) * 0.05, z); c.rotation.y = -Math.PI / 2; });

    // bridge grows across in S16
    bridge.visible = t >= T0(16);
    bPieces.forEach((p, k) => { const tk = T0(16) + 0.2 + k / bPieces.length * 1.4; p.visible = t >= tk; if (p.visible) p.scale.setScalar(Math.max(0.01, prog(t, tk, 0.25, ease.back))); });

    // Gus: S15 struts along the boardwalk; S18 stands at the end
    gus.visible = false;
    if (si === 15) {
      gus.visible = true; const u = t - T0(15);
      gus.position.set(20 + u * 0.35, NY + Math.abs(Math.sin(u * 9)) * 0.05, -14.4);
      gus.rotation.y = -0.35 + Math.sin(u * 4.5) * 0.12; gus.userData.flap(t, false);
    } else if (si >= 17 && t >= T0(18) - 0.01) {
      gus.visible = true; const u = t - T0(18);
      gus.position.set(96, NY + (u < 0.5 ? 0.6 * (1 - prog(t, T0(18), 0.5, ease.out)) : 0), -14.5);
      gus.rotation.y = 0.6 + Math.sin(u * 2.5) * 0.08; gus.userData.flap(t, u < 0.5);
    }
    const g = gus.position;
    fan.visible = si === 15; fan.position.set(g.x - 1.3, NY, -15.25); fan.rotation.y = -0.3;
    niceBubble.visible = si === 15 && t >= T0(15) + 2.0; if (niceBubble.visible) { niceBubble.position.set(g.x - 1.3, NY + 1.9, -15.25); pop(niceBubble, t, T0(15) + 2.0); }
    nextBubble.visible = si === 18 && t >= T0(18) + 0.6; if (nextBubble.visible) { nextBubble.position.set(g.x + 0.05, NY + 0.2, g.z - 0.5); pop(nextBubble, t, T0(18) + 0.6); }

    // dimension rods
    dim100.visible = t >= T0(0) + 1.0 && t < T0(1); if (dim100.visible) kit.growRod(dim100, prog(t, T0(0) + 1.0, 1.2, ease.out));
    dim105.visible = t >= T0(16) + 1.4 && t < T0(17); if (dim105.visible) kit.growRod(dim105, prog(t, T0(16) + 1.4, 0.9, ease.out));

    // HUD
    const a100 = at(/^100/) ?? T0(0) + 2.4;
    show(L100, t, a100, T0(1));
    show(L1901, t, at(/1901/) ?? T0(1) + 0.3, T0(2));
    show(L1m, t, (at(/^one$|^1$/i, T0(6)) ?? T0(6) + 2) - 0.1, T0(7));
    show(L1905, t, at(/1905/, T0(7) - 0.5) ?? T0(7) + 0.4, T0(8));
    show(L1921, t, at(/1921/) ?? T0(8) + 0.3, T0(9));
    show(Lclosed, t, at(/closed/i, T0(9)) ?? T0(9) + 3, T0(10));
    show(L2015, t, at(/2015/) ?? T0(14) + 1, T0(15));
    show(Lold, t, T0(14) + 2.4, T0(15));
    show(L105, t, at(/105/) ?? T0(16) + 2.5, T0(17));
    show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18));

    // sun follows the action
    const fx = [0, -150, -100, -100, -20, -10, -20, -60, 30, 0, 40, 60, 140, 60, 25, 60, 40, 96][Math.min(si, 17)] ?? 96;
    sun.target.position.set(fx, 60, 0); sun.position.set(fx + 120 + 120 * prog(t, T0(17) - 0.3, 1.6), sun.position.y, 140);
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  const V = (x, y, z) => [x, y, z];
  // S0 hook: plunge from above the rim down the gorge toward the river
  dir.follow(0, (t, u) => {   // fast dive hugging the north wall, yawing from down-gorge onto the rock
    const k = 1 - Math.pow(1 - u, 1.7), th = 0.35 - 1.55 * u;
    const px = -70 + 78 * k, py = 186 - 172 * k, pz = -8.5 + 2.5 * u;
    return { pos: V(px, py, pz), look: V(px + 14 * Math.cos(th), py - 13 + 6 * u, pz + 14 * Math.sin(th)) };
  }, 58);
  const lin = u => u;
  // S1 fly fast along the wall toward the Gaitanejo waterfall, channel below
  dir.follow(T0(1), (t, u) => { const k = lin(u); return { pos: V(-70 - 150 * k, 101 - 14 * k, -7 + 3 * k), look: V(-262, 72 + 2 * k, -13) }; });
  // S2 orbit the workers on the bank (camera low, looking at the wall) while the stepping stones appear
  dir.follow(T0(2), (t, u) => { const wx = -113 + (t - T0(2)) * 1.2, a = 1.25 - 2.3 * u, r = 6.2 - 1.6 * u; return { pos: V(wx + 16 - 32 * u + Math.sin(a) * r, 1.8 + 0.5 * u, -12.2 + Math.abs(Math.cos(a)) * r), look: V(wx + 7 - 14 * u, 2.6, -FZ) }; });
  // S3 small problem: fast low sweep along the flooded bank, close to the wall
  dir.follow(T0(3), (t, u) => { const k = lin(u); return { pos: V(-76 - 95 * k, 2.8 + 0.8 * Math.sin(u * 3), -10.5), look: V(-84 - 95 * k, 2.4, -FZ) }; });
  // S4 twist: vertical rise up the wall to the path line
  dir.follow(T0(4), (t, u) => { const k = ease.inOut(u) * 0.6 + u * 0.4; return { pos: V(-34 + 22 * k, 6 + 104 * k, 8 - 3 * k), look: V(-10 + 4 * k, 30 + 72 * k, -FZ) }; });
  // S5-S6 close on the build head (rails, then slabs), camera swinging past
  dir.follow(T0(5), (t, u) => {
    const hx = t < T0(6) ? lerp(RA, RB, clamp((t - T0(5) - 0.4) / (D(5) - 0.8))) : lerp(RA, RB, clamp((t - T0(6) - 0.2) / (D(6) - 0.9)));
    if (t >= T0(6)) { const v = (t - T0(6)) / D(6); return { pos: V(hx + 7 - 10 * v, PY + 3.4 - 0.8 * v, -FZ + 5.5), look: V(hx - 1, PY - 0.2, -FZ) }; }
    const v = (t - T0(5)) / D(5); return { pos: V(hx + 7 - 9 * v, PY - 1.4 + 1.2 * v, -FZ + 5.5), look: V(hx, PY - 0.6, -FZ) };
  });
  // S7 1905: camera sweeps past the walking workers, rock close behind
  dir.follow(T0(7), (t, u) => { const lx = -32 + (t - T0(7)) * 1.4; return { pos: V(lx + 20 - 32 * u, PY + 2.4 - 0.6 * u, -FZ + 4.6), look: V(lx + 3 - 6 * u, PY + 0.6, -FZ) }; });
  // S8 1921 procession toward the dam, camera sweeping past
  dir.follow(T0(8), (t, u) => { const lx = -56 - (t - T0(8)) * 1.3; return { pos: V(lx - 20 + 32 * u, PY + 2.6 - 0.6 * u, -FZ + 4.6), look: V(lx - 3 + 6 * u, PY + 0.8, -FZ) }; });
  // S9 decay: from below the path, fast track as pieces drop, barrier
  dir.follow(T0(9), (t, u) => { const k = lin(u); return { pos: V(62 - 46 * k, PY - 4.5 + 4 * k, -FZ + 7.5), look: V(50 - 40 * k, PY - 0.3, -FZ) }; });
  // S10-S11 orbit the crumbling slab, then rise to the new boardwalk assembling
  dir.follow(T0(10), (t, u) => {
    if (t < T0(11)) { const v = (t - T0(10)) / D(10), a = 1.3 - 2.4 * v; return { pos: V(12 + Math.sin(a) * 3.6 - 22 * v, PY + 1.6 + 0.8 * v, -FZ + Math.abs(Math.cos(a)) * 3.6 + 1.2), look: V(11 - 20 * v, PY, -FZ - 0.4) }; }
    const k = (t - T0(11)) / (T0(12) - T0(11));
    return { pos: V(-2 + 26 * k, PY + 2 + 5 * k, -FZ + 6 + 3 * k), look: V(lerp(-10, 26, k), NY - 0.5, -FZ) };
  });
  // S12 macro on brackets + planks
  dir.follow(T0(12), (t, u) => { const k = lin(u); const x = FEAT0 + 1 + (FEAT1 - FEAT0 - 4) * k; return { pos: V(x + 3.4 - 2 * Math.sin(u * 3), NY + 1.6 - 1.0 * k, -FZ + 4.8), look: V(x - 0.5, NY - 0.6, -FZ + 0.8) }; });
  // S13 helicopter coming up the gorge
  dir.follow(T0(13), (t, u) => { const k = lin(u); const hx = lerp(150, 104, ease.out(Math.min(1, (t - T0(13)) / (D(13) + 0.3)))); return { pos: V(84 - 14 * k, NY - 1 + 6 * k, -FZ + 6), look: V(hx, lerp(118, 112, k), -3) }; });
  // S14 2015: fast track along hikers, crumbling old path right below
  dir.follow(T0(14), (t, u) => { const k = lin(u); return { pos: V(-8 + 34 * k, NY - 2.6 + 1.0 * k, -FZ + 5.8), look: V(4 + 34 * k, NY - 1.2, -FZ) }; });
  // S15 Gus gag: orbit on the deck around Gus and the hiker
  dir.follow(T0(15), (t, u) => { const gx = 20 + (t - T0(15)) * 0.35, a = 1.45 - 1.6 * u, r = 2.6 - 0.3 * u; return { pos: V(gx - 0.5 + Math.cos(a) * r, NY + 1.0, -14.5 + Math.sin(a) * r * 0.62), look: V(gx - 0.4, NY + 0.75, -14.6) }; });
  // S16 bridge: rise from low in the gorge
  dir.follow(T0(16), (t, u) => { const k = lin(u); return { pos: V(BX - 50 + 26 * k, 34 + 78 * k, -6 + 3 * k), look: V(BX, 60 + 38 * k, 0) }; });
  // S17 reveal: golden sweep down the gorge toward the boardwalk and bridge
  dir.follow(T0(17), (t, u) => { const k = lin(u); return { pos: V(-20 + 80 * k, 150 - 40 * k, 6 - 2 * k), look: V(70 + 30 * k, NY - 10 + 6 * k, -4) }; });
  // S18 Gus close: camera along the deck, arcing in toward him (level, front three-quarter view)
  dir.follow(T0(18), (t, u) => { const d = 3.9 - 0.6 * u, a = 0.42 - 0.38 * u; return { pos: V(96 + Math.cos(a) * d, NY + 0.97, -14.5 + Math.min(1.45, Math.sin(a) * d)), look: V(96, NY + 1.03, -14.5) }; });

  const P = [T0(3), T0(4), T0(9), T0(11), at(/^100/), at(/1901/), at(/1905/), at(/1921/), at(/2015/), at(/105/), T0(15) + 2.0, T0(17) + 0.6];
  dir.punch(P.filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^100/), at(/1901/), at(/1905/), at(/1921/), at(/2015/), at(/105/), T0(15) + 2.0, T0(17) + 0.6, T0(18) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.5, type: 'thud' }, { t: T0(9) + 1.4, type: 'thud' }, { t: T0(11) + 0.4, type: 'ding' }, { t: T0(12) + 1.3, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

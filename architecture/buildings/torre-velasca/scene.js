// Torre Velasca (Milan): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: tower at the origin on a cramped plot (x -28..28, z -22..22) inside a grid of courtyard blocks (84 m pitch).
// The main avenue (with the tram) runs along x at z = 42. Cathedral NW at cell (-2,-3), castle W around x -340.
import { withFollow, screenPlace, toScreen, mergeBoxes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, N = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= N || t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, d = 0.2) => { const w = W.find(w => w.s >= T0(i) - 0.1 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const pk = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  renderer.localClippingEnabled = true;

  // merged-box helper (p = bottom centre)
  const MB = () => { const L = []; return { add(s, p) { L.push({ s, p: [p[0], p[1] + s[1] / 2, p[2]] }); return this; }, n: () => L.length,
    mesh(parent, material, cast = true) { const m = new THREE.Mesh(mergeBoxes(L), material); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; } }; };
  const bins = new Map();
  const binAdd = (color, s, p) => { if (!bins.has(color)) bins.set(color, MB()); bins.get(color).add(s, p); };
  const flushBins = (parent = scene) => { for (const [c, mb] of bins) mb.mesh(parent, kit.mat(c)); bins.clear(); };

  // ---------------- dimensions ----------------
  const FL = 3.8;
  const SHW = 12, SHD = 8;                 // shaft half width (x) / half depth (z)
  const TPW = 15, TPD = 11;                // top block half width / half depth (3 m overhang each side)
  const Y_STRUT = 15 * FL, Y_TOP = 18 * FL, Y_ROOF = 26 * FL;   // 57, 68.4, 98.8
  const PLOT = { x: 28, z: 22 };
  const ROAD = 42, PITCH = 84;

  // ---------------- ground + streets ----------------
  kit.plane(scene, [4000, 4000], 0xcfc6b4, [0, -0.02, 0]);
  const roadM = kit.mat(0x5d6166);
  for (let k = -6; k <= 5; k++) {
    const c = ROAD + k * PITCH;
    const a = new THREE.Mesh(new THREE.PlaneGeometry(1100, 12), roadM); a.rotation.x = -Math.PI / 2; a.position.set(0, 0.01, c); a.receiveShadow = true; scene.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(12, 1100), roadM); b.rotation.x = -Math.PI / 2; b.position.set(c, 0.012, 0); b.receiveShadow = true; scene.add(b);
  }
  // tram tracks + lane dashes on the avenue
  for (const dz of [-2.2, -0.8, 0.8, 2.2]) binAdd(0x8c9096, [1100, 0.05, 0.14], [0, 0.02, ROAD + dz]);
  for (let x = -500; x < 500; x += 9) binAdd(0xf2efe6, [3.5, 0.03, 0.25], [x, 0.02, ROAD + (x % 2 ? 4.6 : -4.6)]);
  // tram wires
  for (let x = -300; x < 300; x += 24) { binAdd(0x3a3d40, [0.25, 7.5, 0.25], [x, 0, ROAD - 6.6]); binAdd(0x3a3d40, [0.15, 0.15, 13], [x, 7.3, ROAD]); }
  for (const dz of [-1.5, 1.5]) binAdd(0x3a3d40, [600, 0.06, 0.06], [0, 6.8, ROAD + dz]);
  flushBins();

  // ---------------- courtyard blocks ----------------
  const ochres = [0xe2b47a, 0xd9a066, 0xefd2a4, 0xc98a5a, 0xe8c79a, 0xd7b38c, 0xf1e2c4, 0xc57b55];
  const rB = rng(58);
  const skip = (i, j) => (i === 0 && j === 0) || (i === -2 && j === -3) || (i <= -3 && (j === -1 || j === 0));
  function windowsOnFace(x0, x1, zF, sgn, h, axis, near) {
    if (!near) return;
    for (let y = 1.2; y < h - 3; y += 3.4) for (let u = x0 + 2; u < x1 - 1.5; u += 3.6) {
      const p = axis === 'x' ? [u, y, zF + sgn * 0.06] : [zF + sgn * 0.06, y, u];
      const s = axis === 'x' ? [1.2, 1.8, 0.16] : [0.16, 1.8, 1.2];
      binAdd(0x3b4350, s, p);
      if (rB() < 0.5) { const ps = axis === 'x' ? [u - 0.9, y, zF + sgn * 0.1] : [zF + sgn * 0.1, y, u - 0.9]; binAdd(0x5f7d55, axis === 'x' ? [0.5, 1.8, 0.12] : [0.12, 1.8, 0.5], ps); }
    }
  }
  function courtyard(cx, cz, h, col, near) {
    const s = 35, d = 13;
    binAdd(col, [2 * s, h, d], [cx, 0, cz - s + d / 2]); binAdd(col, [2 * s, h, d], [cx, 0, cz + s - d / 2]);
    binAdd(col, [d, h, 2 * s - 2 * d], [cx - s + d / 2, 0, cz]); binAdd(col, [d, h, 2 * s - 2 * d], [cx + s - d / 2, 0, cz]);
    const roof = 0xb5653e;
    binAdd(roof, [2 * s + 0.6, 1.6, d - 4], [cx, h, cz - s + d / 2]); binAdd(roof, [2 * s + 0.6, 1.6, d - 4], [cx, h, cz + s - d / 2]);
    binAdd(roof, [d - 4, 1.6, 2 * s - 2 * d], [cx - s + d / 2, h, cz]); binAdd(roof, [d - 4, 1.6, 2 * s - 2 * d], [cx + s - d / 2, h, cz]);
    binAdd(0xa8a092, [2 * s + 0.2, 3.6, 2 * s + 0.2].map((v, k) => (k === 1 ? 3.6 : v)), [cx, 0, cz]);  // ground-floor shops plinth
    binAdd(0x9fb0a0, [2 * s - 2 * d - 1, 0.3, 2 * s - 2 * d - 1], [cx, 0, cz]);                        // courtyard garden
    windowsOnFace(cx - s, cx + s, cz + s, 1, h, 'x', near); windowsOnFace(cx - s, cx + s, cz - s, -1, h, 'x', near);
    windowsOnFace(cz - s, cz + s, cx + s, 1, h, 'z', near); windowsOnFace(cz - s, cz + s, cx - s, -1, h, 'z', near);
    // chimneys
    for (let k = 0; k < 6; k++) binAdd(0x9c5a3c, [1, 2, 1], [cx - s + 6 + rB() * (2 * s - 12), h + 1, cz + (rB() < 0.5 ? -1 : 1) * (s - d / 2)]);
  }
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    if (skip(i, j)) continue;
    const cx = i * PITCH, cz = j * PITCH, dist = Math.hypot(cx, cz);
    courtyard(cx, cz, 18 + Math.floor(rB() * 3) * 3.4, ochres[(rB() * ochres.length) | 0], dist < 300);
  }
  flushBins();
  kit.city(scene, [-900, -900, 900, -470], { seed: 4, minH: 14, maxH: 30, cell: 30, fill: 0.8 });
  kit.city(scene, [-900, 470, 900, 900], { seed: 6, minH: 14, maxH: 30, cell: 30, fill: 0.8 });
  kit.city(scene, [470, -470, 900, 470], { seed: 9, minH: 14, maxH: 30, cell: 30, fill: 0.8 });
  kit.city(scene, [-900, -470, -470, 470], { seed: 2, minH: 14, maxH: 30, cell: 30, fill: 0.8 });

  // plot block: low neighbour houses around the cramped plot + piazza paving
  kit.plane(scene, [70, 70], 0xe3dccd, [0, 0.015, 0]);
  const neighbours = [];
  const nbr = (x, z, w, d, h, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [w, h, d], col, [0, 0, 0]); kit.box(g, [w + 0.4, 1.2, d - 2], 0xb5653e, [0, h, 0]);
    for (let y = 1.4; y < h - 2; y += 3.4) for (let u = -w / 2 + 2; u < w / 2 - 1; u += 3.4) kit.box(g, [1.1, 1.7, 0.16], 0x3b4350, [u, y, d / 2 + 0.05]);
    neighbours.push(g); return g; };
  nbr(-18, -31, 30, 8, 13, 0xe2b47a); nbr(16, -31, 34, 8, 16, 0xd9a066);
  nbr(-32, -6, 6, 30, 10, 0xefd2a4); nbr(32, -4, 6, 30, 12, 0xc98a5a);
  // piazza furniture: benches, trees, bollards
  const rT = rng(7);
  for (const [x, z] of [[-22, 26], [-10, 27], [14, 27], [24, 25], [-24, -14], [24, -12]]) kit.tree(scene, [x, 0, z], 1.3 + rT() * 0.3);
  for (const [x, z] of [[-16, 18], [-4, 18], [16, 18]]) { kit.box(scene, [3, 0.5, 0.8], 0x6b5540, [x, 0.4, z]); kit.box(scene, [0.2, 0.4, 0.6], 0x3a3d40, [x - 1.2, 0, z]); kit.box(scene, [0.2, 0.4, 0.6], 0x3a3d40, [x + 1.2, 0, z]); }
  const GUS_END = V3(9, 1.05, 30);
  for (const x of [-27, -22.5, -18, -13.5, -9, -4.5, 0, 4.5, GUS_END.x, 13.5, 18, 22.5, 27]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.0, 10), kit.mat(0x4a4e54)); b.position.set(x, 0.5, GUS_END.z); b.castShadow = true; scene.add(b); }
  // trees + lamps along the avenue
  for (let x = -300; x < 300; x += 12) { if (Math.abs(x) < 30) continue; kit.tree(scene, [x + rT() * 2, 0, ROAD - 8.5], 1.1 + rT() * 0.4); }
  for (let x = -294; x < 300; x += 18) { kit.box(scene, [0.18, 5.4, 0.18], 0x3a3d40, [x, 0, ROAD + 8.5]); kit.box(scene, [0.9, 0.22, 0.45], 0x3a3d40, [x, 5.4, ROAD + 8.2]); }
  // parked cars on the far kerb of the avenue
  const rC = rng(12);
  for (let x = -260; x < 260; x += 6.5) { if (rC() < 0.3) continue; kit.car(scene, [x, 0, ROAD + 7.3], P.cars[(rC() * 7) | 0], 0); }

  // ---------------- traffic + people ----------------
  const movers = [];
  const tram = new THREE.Group(); scene.add(tram);
  for (let k = 0; k < 3; k++) {
    kit.box(tram, [9.6, 3.0, 2.5], 0xf08a24, [k * 10, 0.4, 0]);
    kit.box(tram, [9.0, 1.1, 2.56], 0x2c3640, [k * 10, 1.9, 0]);
    kit.box(tram, [9.6, 0.25, 2.5], 0xf4efe4, [k * 10, 3.4, 0]);
  }
  kit.box(tram, [0.2, 3.0, 0.2], 0x333333, [10, 3.6, 0]);
  movers.push({ g: tram, axis: 'x', c: ROAD - 1.5, v: 7, x0: -120 });
  const tram2 = tram.clone(); scene.add(tram2); movers.push({ g: tram2, axis: 'x', c: ROAD + 1.5, v: -6, x0: 160 });
  for (let n = 0; n < 12; n++) { const g = kit.car(scene, [0, 0, 0], P.cars[n % 7], 0); movers.push({ g, axis: 'x', c: n % 2 ? ROAD + 3.8 : ROAD - 3.8, v: (n % 2 ? -1 : 1) * (10 + (n % 3) * 2), x0: n * 43 }); }
  for (let n = 0; n < 10; n++) { const g = kit.car(scene, [0, 0, 0], P.cars[(n + 3) % 7], 0); movers.push({ g, axis: 'z', c: (n % 2 ? -1 : 1) * ROAD + (n % 4 < 2 ? 2.5 : -2.5), v: (n % 4 < 2 ? 1 : -1) * (9 + (n % 3) * 2), x0: n * 51 }); }
  const walkers = [], rP = rng(3);
  for (let n = 0; n < 70; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x0: -150 + rP() * 300, z: [ROAD - 7.2, ROAD - 6.6, ROAD + 9.2, ROAD + 9.9, 33.5][n % 5] + rP() * 0.4, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.6) }); }
  const plotCrowd = kit.crowd(scene, 34, [-20, -12, 20, 14], 0, 21);
  const piazzaCrowd = kit.crowd(scene, 26, [-14, 20, 16, 27], 0, 31);
  on(t => {
    movers.forEach(m => { const u = -300 + ((((m.x0 + 300) + m.v * t) % 600) + 600) % 600;
      if (m.axis === 'x') { m.g.position.set(u, 0, m.c); m.g.rotation.y = m.v > 0 ? 0 : Math.PI; } else { m.g.position.set(m.c, 0, u); m.g.rotation.y = m.v > 0 ? -Math.PI / 2 : Math.PI / 2; } });
    walkers.forEach((w, n) => w.p.position.set(-150 + ((((w.x0 + 150) + w.v * t) % 300) + 300) % 300, Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z));
    plotCrowd.forEach((p, n) => { p.visible = t < T0(1) + 0.6; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -20 + (((x0 + 20) + t * (1.0 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 40 + 40) % 40; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.08; });
    piazzaCrowd.forEach((p, n) => { p.visible = t >= T0(14); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -14 + (((x0 + 14) + t * (0.6 + (n % 4) * 0.25) * (n % 2 ? 1 : -1)) % 30 + 30) % 30; });
  });

  // ---------------- landmarks: cathedral + castle ----------------
  { // cathedral (white marble, forest of pinnacles; no symbols)
    const g = new THREE.Group(); g.position.set(-2 * PITCH, 0, -3 * PITCH); scene.add(g);
    const white = 0xf1ede4, cm = MB(), sp = [];
    kit.plane(g, [70, 70], 0xe8e2d6, [0, 0.03, 0]);
    cm.add([60, 20, 44], [0, 0, 0]); cm.add([60, 32, 22], [0, 0, 0]); cm.add([3, 36, 44], [29, 0, 0]);
    cm.add([10, 46, 10], [-6, 0, 0]);
    cm.mesh(g, kit.mat(white));
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 12, 8, 4, 1), kit.mat(0xe2ddd2)); roof.rotation.y = Math.PI / 4; roof.scale.set(2.6, 1, 0.9); roof.position.set(0, 36, 0); roof.castShadow = true; g.add(roof);
    const spM = kit.mat(0xf4f1ea);
    for (let x = -28; x <= 28; x += 4) for (const [z, y] of [[22, 20], [-22, 20], [11, 32], [-11, 32]]) sp.push([x, y, z]);
    for (let z = -20; z <= 20; z += 4) sp.push([30, 36, z]);
    for (const [x, y, z] of sp) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.6, 7, 6), spM); c.position.set(x, y + 3.5, z); g.add(c); }
    const sp1 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 4, 22, 8), spM); sp1.position.set(-6, 57, 0); g.add(sp1);
    const sp2 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 30, 8), spM); sp2.position.set(-6, 83, 0); g.add(sp2);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), kit.mat(0xf2c14e, { metalness: 0.4, roughness: 0.3 })); tip.position.set(-6, 99, 0); g.add(tip);
  }
  const CASTLE = V3(-340, 0, -25), GATE = V3(-280, 0, -25);
  {
    const brick = 0xb4573a, dk = 0x9a4630;
    kit.plane(scene, [3 * PITCH, 2 * PITCH], 0x9ccf7a, [-4 * PITCH, 0.02, -PITCH / 2]);
    const cm = MB(), crn = MB();
    const H = 18, Hs = 60;
    for (const s of [-1, 1]) { cm.add([Hs * 2, H, 5], [CASTLE.x, 0, CASTLE.z + s * Hs]); cm.add([5, H, Hs * 2], [CASTLE.x + s * Hs, 0, CASTLE.z]); }
    for (let u = -Hs; u <= Hs; u += 3) for (const s of [-1, 1]) { crn.add([1.4, 1.6, 5.4], [CASTLE.x + u, H, CASTLE.z + s * Hs]); crn.add([5.4, 1.6, 1.4], [CASTLE.x + s * Hs, H, CASTLE.z + u]); }
    cm.mesh(scene, kit.mat(brick)); crn.mesh(scene, kit.mat(dk));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(9, 9.5, 26, 16), kit.mat(brick)); c.position.set(CASTLE.x + sx * Hs, 13, CASTLE.z + sz * Hs); c.castShadow = true; scene.add(c); }
  }
  // the gate tower (overhanging tiers on corbels)
  const ovM = kit.mat(0xb4573a, { unique: true, emissive: 0xff8a3a, emissiveIntensity: 0 });
  const castleWalkers = kit.crowd(scene, 30, [-272, -70, -215, 20], 0, 44);
  const gate = new THREE.Group(); gate.position.copy(GATE); scene.add(gate);
  {
    const brick = kit.mat(0xb4573a), dk = kit.mat(0x8f412c), stone = kit.mat(0xe9dfcc), ov = ovM;
    const tier = (w, y0, h, ow, m) => {
      kit.box(gate, [w, h, w], 0, [0, y0, 0], { material: m });
      const c = MB(), r = MB();
      for (let u = -ow / 2 + 0.8; u <= ow / 2 - 0.8; u += 1.6) for (const s of [-1, 1]) { c.add([0.7, 1.6, (ow - w) / 2 + 0.2], [u, y0 + h - 0.2, s * (w / 2 + (ow - w) / 4)]); c.add([(ow - w) / 2 + 0.2, 1.6, 0.7], [s * (w / 2 + (ow - w) / 4), y0 + h - 0.2, u]); r.add([0.9, 1.4, 0.6], [u, y0 + h + 4.6, s * (ow / 2 - 0.3)]); r.add([0.6, 1.4, 0.9], [s * (ow / 2 - 0.3), y0 + h + 4.6, u]); }
      c.mesh(gate, dk); r.mesh(gate, dk);
      kit.box(gate, [ow, 4.6, ow], 0, [0, y0 + h + 1.4, 0], { material: ov });     // the overhanging tier
    };
    tier(16, 0, 28, 19.5, brick);
    tier(11, 34, 8, 13.5, brick);
    kit.box(gate, [2.6, 3.2, 0.3], 0, [0, 10, 8.05], { material: stone });             // clock-ish panel (plain)
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 8, 8), brick); lan.position.y = 52; lan.castShadow = true; gate.add(lan);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6, 8), dk); dome.position.y = 59; gate.add(dome);
    kit.box(gate, [8, 10, 1], 0x3a2a22, [0, 0, 8.05]);                                     // gate arch
  }

  // ---------------- naive box (S1-S3) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const nGlass = kit.mat(0x8fb8d6, { unique: true, transparent: true, roughness: 0.3 });
  const nCon = kit.mat(0xe3ded5, { unique: true, transparent: true });
  const NWX = 13, NWZ = 10;
  kit.box(naive, [2 * NWX - 0.6, Y_ROOF, 2 * NWZ - 0.6], 0, [0, 0, 0], { material: nGlass });
  { const b = MB(); for (let L = 0; L <= 26; L++) b.add([2 * NWX, 0.5, 2 * NWZ], [0, L * FL - 0.25, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add([0.8, Y_ROOF, 0.8], [sx * (NWX - 0.4), 0, sz * (NWZ - 0.4)]);
    for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) b.add([0.3, Y_ROOF, 0.3], [k * 5, 0, s * (NWZ - 0.1)]);
    b.mesh(naive, nCon); }
  // x-ray contents: narrow office desks low, home furniture high (pokes out of the walls)
  const inside = new THREE.Group(); naive.add(inside); inside.visible = false;
  for (const L of [2, 5, 8]) for (let k = 0; k < 7; k++) { kit.box(inside, [1.8, 0.8, 0.9], 0xd9a35a, [-10 + k * 3.3, L * FL, 4]); kit.person(inside, [-10 + k * 3.3, L * FL, 5.3], 0.9); }
  const furn = [];
  const homeL = 23 * FL;
  const fdef = [[0xffffff, [2.2, 0.6, 3.0], -8, -11.5], [0x7da0c8, [3.2, 0.9, 1.3], 2, 11.6], [0xd9a35a, [2.6, 1.0, 1.0], 9, -11.4], [0xffffff, [2.2, 0.6, 3.0], 13.2, 4], [0x8bbf7a, [3.0, 0.9, 1.3], -13.4, -2]];
  for (const [c, s, x, z] of fdef) { const m = kit.box(inside, s, c, [x, homeL, z]); m.userData.home = [x, z]; furn.push(m); }

  // ---------------- the real tower ----------------
  const towerClip = new THREE.Plane(V3(0, -1, 0), 1e4);
  const steelClip = new THREE.Plane(V3(0, 1, 0), 1e4);
  const tmat = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.clippingPlanes = [towerClip]; return m; };
  const conM = tmat(0xcdb3a0), ribM = tmat(0xbda08a), winM = tmat(0x3c4551, { roughness: 0.35 }), baseM = tmat(0x55606b, { roughness: 0.3 }), roofM = tmat(0x8d7b6c);
  const tower = new THREE.Group(); scene.add(tower);
  const shaftG = new THREE.Group(); tower.add(shaftG);
  const rS = rng(26);
  { // shaft body, ribs, floor bands, windows
    kit.box(shaftG, [2 * SHW - 0.6, Y_TOP + 0.2, 2 * SHD - 0.6], 0, [0, 0, 0], { material: conM });
    kit.box(shaftG, [2 * SHW - 1.6, 4, 2 * SHD - 1.6], 0, [0, 0, 0], { material: baseM });
    const rib = MB(), win = MB();
    for (const x of [-12, -6, 0, 6, 12]) for (const s of [-1, 1]) rib.add([0.9, Y_TOP, 0.9], [x, 4, s * SHD]);
    for (const s of [-1, 1]) rib.add([0.9, Y_TOP, 0.9], [s * SHW, 4, 0]);
    for (let L = 1; L <= 17; L++) { for (const s of [-1, 1]) { rib.add([2 * SHW, 0.28, 0.4], [0, L * FL, s * (SHD - 0.1)]); rib.add([0.4, 0.28, 2 * SHD], [s * (SHW - 0.1), L * FL, 0]); } }
    rib.add([2 * SHW + 2.2, 0.4, 2 * SHD + 2.2], [0, Y_STRUT - 0.4, 0]);          // ledge where the struts start
    rib.mesh(shaftG, ribM);
    for (let L = 1; L < 18; L++) {
      const y = L * FL + 0.8;
      for (let x = -11; x <= 11; x += 1.85) { if ([-12, -6, 0, 6, 12].some(r => Math.abs(x - r) < 0.9) || rS() < 0.12) continue; const w = rS() < 0.3 ? 0.8 : 1.3; for (const s of [-1, 1]) win.add([w, 2.0, 0.2], [x, y, s * (SHD - 0.2)]); }
      for (let z = -7; z <= 7; z += 1.85) { if (Math.abs(z) < 0.9 || rS() < 0.12) continue; for (const s of [-1, 1]) win.add([0.2, 2.0, 1.2], [s * (SHW - 0.2), y, z]); }
    }
    win.mesh(shaftG, winM, false);
  }
  // top block (homes)
  const topG = new THREE.Group(); tower.add(topG);
  const homeWins = [];
  {
    kit.box(topG, [2 * TPW - 0.4, Y_ROOF - Y_TOP, 2 * TPD - 0.4], 0, [0, Y_TOP, 0], { material: conM });
    const rib = MB();
    for (const x of [-15, -7.5, 0, 7.5, 15]) for (const s of [-1, 1]) rib.add([0.9, Y_ROOF - Y_TOP + 0.6, 0.9], [x, Y_TOP, s * TPD]);
    for (const s of [-1, 1]) rib.add([0.9, Y_ROOF - Y_TOP + 0.6, 0.9], [s * TPW, Y_TOP, 0]);
    for (let L = 18; L <= 26; L++) for (const s of [-1, 1]) { rib.add([2 * TPW, 0.3, 0.5], [0, L * FL, s * (TPD - 0.05)]); rib.add([0.5, 0.3, 2 * TPD], [s * (TPW - 0.05), L * FL, 0]); }
    rib.add([2 * TPW + 0.4, 1.0, 2 * TPD + 0.4], [0, Y_TOP - 0.6, 0]);
    rib.mesh(topG, ribM);
    // home windows in 12 batches (lit one by one later)
    const batches = []; for (let b = 0; b < 12; b++) batches.push(MB());
    let n = 0;
    for (let L = 18; L < 26; L++) {
      const y = L * FL + 0.7;
      for (let x = -13.6; x <= 13.6; x += 2.5) { if ([-15, -7.5, 0, 7.5, 15].some(r => Math.abs(x - r) < 0.9)) continue; const w = rS() < 0.4 ? 1.9 : 1.2; for (const s of [-1, 1]) batches[(n++ * 7 + L) % 12].add([w, 2.2, 0.2], [x, y, s * (TPD - 0.15)]); }
      for (let z = -9.6; z <= 9.6; z += 2.5) { if (Math.abs(z) < 0.9) continue; for (const s of [-1, 1]) batches[(n++ * 5 + L) % 12].add([0.2, 2.2, 1.5], [s * (TPW - 0.15), y, z]); }
    }
    batches.forEach(b => { const m = tmat(0x3c4551, { roughness: 0.35, emissive: 0xffc76a, emissiveIntensity: 0 }); homeWins.push(m); b.mesh(topG, m, false); });
    // roof: hipped roof + chimney stacks
    kit.box(topG, [2 * TPW + 0.6, 0.6, 2 * TPD + 0.6], 0, [0, Y_ROOF, 0], { material: ribM });
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(TPW * 1.25, 6.2, TPD * 1.25); roof.position.set(0, Y_ROOF + 0.6 + 3.1, 0); roof.castShadow = true; topG.add(roof);
    for (const [x, z] of [[-9, -4], [9, 4], [-3, 6], [4, -6]]) kit.box(topG, [1.8, 4.5, 1.8], 0, [x, Y_ROOF + 0.6, z], { material: ribM });
  }
  // overhang warning ring (S6)
  const warnM = kit.mat(0xff4a2e, { unique: true, transparent: true, opacity: 0.85, emissive: 0xff2a10, emissiveIntensity: 0.6 });
  const warnRing = kit.box(tower, [2 * TPW + 0.3, 0.5, 2 * TPD + 0.3], 0, [0, Y_TOP - 0.8, 0], { material: warnM }); warnRing.visible = false;
  // struts (S7+)
  const strutPts = [];
  for (const x of [-12, -6, 0, 6, 12]) for (const s of [-1, 1]) strutPts.push([x, s * SHD]);
  for (const s of [-1, 1]) strutPts.push([s * SHW, 0]);
  const struts = strutPts.map(([x, z]) => kit.rod(tower, [x, Y_STRUT, z], [x * TPW / SHW, Y_TOP - 0.3, z * TPD / SHD], 0.55, 0, { material: ribM, shadow: true }));
  // outrigger ties at the top of the struts
  const ties = new THREE.Group(); tower.add(ties);
  for (const [x, z] of strutPts) kit.box(ties, [1.2, 0.8, 1.2], 0, [x * TPW / SHW, Y_TOP - 1.1, z * TPD / SHD], { material: ribM });
  // load dots flowing down (S8)
  const dotM = kit.mat(0xffd24a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1.2 });
  const dots = [];
  strutPts.forEach(([x, z], si) => { for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), dotM); m.visible = false; scene.add(m); dots.push({ m, a: V3(x * TPW / SHW, Y_TOP - 0.3, z * TPD / SHD), b: V3(x, Y_STRUT, z), c: V3(x * 1.04, 4, z * 1.04), ph: k / 3 + si * 0.07 }); } });
  // footprint outline (S5) + plot outline (S0-S3)
  const glowM = kit.mat(0xffb020, { unique: true, emissive: 0xffa000, emissiveIntensity: 0.9 });
  const outline = (hx, hz, y = 0.1) => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2 * hx, 0.25, 0.5], 0, [0, y, hz], { material: glowM }); kit.box(g, [2 * hx, 0.25, 0.5], 0, [0, y, -hz], { material: glowM });
    kit.box(g, [0.5, 0.25, 2 * hz], 0, [hx, y, 0], { material: glowM }); kit.box(g, [0.5, 0.25, 2 * hz], 0, [-hx, y, 0], { material: glowM }); return g; };
  const plotLine = outline(PLOT.x, PLOT.z), footLine = outline(SHW + 0.6, SHD + 0.6);
  footLine.visible = false;

  // steel frame (S9-S10)
  const steelM = kit.mat(0x8792a0, { unique: true, metalness: 0.5, roughness: 0.4 }); steelM.clippingPlanes = [steelClip];
  const steel = new THREE.Group(); scene.add(steel); steel.visible = false;
  { const s = MB();
    for (const x of [-12, -6, 0, 6, 12]) for (const z of [-8, 0, 8]) s.add([0.5, Y_TOP, 0.5], [x, 0, z]);
    for (const x of [-15, -7.5, 0, 7.5, 15]) for (const z of [-11, 0, 11]) s.add([0.5, Y_ROOF - Y_TOP, 0.5], [x, Y_TOP, z]);
    for (let L = 1; L <= 18; L++) { for (const z of [-8, 0, 8]) s.add([24.5, 0.4, 0.4], [0, L * FL, z]); for (const x of [-12, -6, 0, 6, 12]) s.add([0.4, 0.4, 16.5], [x, L * FL, 0]); }
    for (let L = 18; L <= 26; L++) { for (const z of [-11, 0, 11]) s.add([30.5, 0.4, 0.4], [0, L * FL, z]); for (const x of [-15, -7.5, 0, 7.5, 15]) s.add([0.4, 0.4, 22.5], [x, L * FL, 0]); }
    s.mesh(steel, steelM); }
  for (const [x, z] of strutPts) { const r = kit.rod(steel, [x, Y_STRUT, z], [x * TPW / SHW, Y_TOP, z * TPD / SHD], 0.3, 0, { material: steelM }); }
  // mixer trucks (S10)
  const mixers = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7.5, 1.0, 2.4], 0x3a3f47, [0, 0.4, 0]); kit.box(g, [2.2, 2.3, 2.4], 0xf2c14e, [2.8, 1.4, 0]);
    const drum = new THREE.Group(); drum.position.set(-1.0, 2.9, 0); g.add(drum);
    const dm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 4.6, 10), kit.mat(0xe9e5dc)); dm.rotation.z = Math.PI / 2 - 0.2; dm.castShadow = true; drum.add(dm);
    const st = kit.box(drum, [4.6, 0.25, 0.3], 0xe8573a, [0, 1.15, 0], { center: true }); st.rotation.z = -0.2;
    for (const [dx, dz] of [[2.6, 1.2], [-2.4, 1.2], [2.6, -1.2], [-2.4, -1.2]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
    mixers.push({ g, drum, s0: n / 4 }); g.visible = false;
  }
  // scaffolding (S16)
  const scaf = new THREE.Group(); scene.add(scaf); scaf.visible = false;
  { const s = MB(); const sh = (hx, hz, y0, y1) => {
      for (let y = y0; y <= y1; y += 2) { for (const sz of [-1, 1]) s.add([2 * hx, 0.12, 0.12], [0, y, sz * hz]); for (const sx of [-1, 1]) s.add([0.12, 0.12, 2 * hz], [sx * hx, y, 0]); }
      for (let x = -hx; x <= hx; x += 2.5) for (const sz of [-1, 1]) s.add([0.12, y1 - y0, 0.12], [x, y0, sz * hz]);
      for (let z = -hz; z <= hz; z += 2.5) for (const sx of [-1, 1]) s.add([0.12, y1 - y0, 0.12], [sx * hx, y0, z]); };
    sh(SHW + 1.4, SHD + 1.4, 0, Y_STRUT); sh(TPW + 1.4, TPD + 1.4, Y_TOP - 2, Y_ROOF + 2);
    s.mesh(scaf, kit.mat(0xc9ccd0, { metalness: 0.4 }), false);
    const net = MB(); net.add([2 * TPW + 2.9, Y_ROOF + 4 - Y_TOP, 0.05], [0, Y_TOP - 2, TPD + 1.45]); net.add([0.05, Y_ROOF + 4 - Y_TOP, 2 * TPD + 2.9], [TPW + 1.45, Y_TOP - 2, 0]);
    net.mesh(scaf, kit.mat(0x9fd0e8, { transparent: true, opacity: 0.35 }), false); }

  // ---------------- Gus + rain ----------------
  const GS = 1.3, GS_END = 0.7;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const flapRest = () => gus.children.filter(o => o.isGroup).forEach(w => (w.rotation.x = 1.1 * (w.userData.side || 1)));
  const GUS_LEDGE = V3(3, Y_STRUT, SHD + 0.6);
  const RAIN_N = 520;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 2.2, 0.13), kit.mat(0xcfe6f5, { unique: true, transparent: true, opacity: 0.8, emissive: 0x9cc4e8, emissiveIntensity: 0.6 }), RAIN_N);
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const rainSeed = []; { const r = rng(99); for (let i = 0; i < RAIN_N; i++) rainSeed.push([r(), r(), r()]); }
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(0x9fd4ff, { unique: true, emissive: 0x5aa8ff, emissiveIntensity: 0.6 })); drip.scale.set(1, 1.5, 1); drip.visible = false; scene.add(drip);
  const splash = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), drip.material); m.visible = false; scene.add(m); splash.push(m); }
  const _m4 = new THREE.Matrix4();

  // ---------------- labels + bubbles (screen-space) ----------------
  const L = {
    plot: kit.label(scene, 'TINY PLOT', [0, 0, 0], 1), depth: kit.label(scene, 'HOMES NEED DEPTH', [0, 0, 0], 1),
    thin: kit.label(scene, 'TOO THIN', [0, 0, 0], 1), fat: kit.label(scene, 'TOO FAT', [0, 0, 0], 1),
    homes: kit.label(scene, 'HOMES UP TOP', [0, 0, 0], 1), offices: kit.label(scene, 'OFFICES BELOW', [0, 0, 0], 1),
    space: kit.label(scene, '+ FLOOR SPACE', [0, 0, 0], 1), same: kit.label(scene, 'SAME FOOTPRINT', [0, 0, 0], 1, { color: '#ffd24a' }),
    warn: kit.label(scene, '!', [0, 0, 0], 1, { color: '#ff4a2e', stroke: '#ffffff' }),
    struts: kit.label(scene, 'CONCRETE STRUTS', [0, 0, 0], 1), storeys: kit.label(scene, '3 STOREYS', [0, 0, 0], 1),
    steel: kit.label(scene, 'STEEL FRAME', [0, 0, 0], 1), cost: kit.label(scene, '+25% COST', [0, 0, 0], 1, { color: '#ff5a3a', stroke: '#ffffff' }),
    concrete: kit.label(scene, 'REINFORCED CONCRETE', [0, 0, 0], 1), over: kit.label(scene, 'OVERHANGING TOP', [0, 0, 0], 1),
    castle: kit.label(scene, 'CASTLE TOWER', [0, 0, 0], 1), you: kit.label(scene, 'YOUR TOWER', [0, 0, 0], 1, { color: '#ffd24a' }),
    floors: kit.label(scene, '26 FLOORS', [0, 0, 0], 1), height: kit.label(scene, '106 m', [0, 0, 0], 1),
    homes72: kit.label(scene, '72 HOMES', [0, 0, 0], 1), y58: kit.label(scene, '1958', [0, 0, 0], 1), y25: kit.label(scene, '2025', [0, 0, 0], 1, { color: '#ffd24a' }),
    title: kit.label(scene, 'TORRE VELASCA', [0, 0, 0], 1), sub: kit.label(scene, 'Milan · 1958', [0, 0, 0], 1),
  };
  const B = { ugly: kit.bubble(scene, 'Ugly!', [0, 0, 0], 1), love: kit.bubble(scene, 'Love it!', [0, 0, 0], 1), fair: kit.bubble(scene, 'Not fair!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  Object.values(L).forEach(o => (o.visible = false)); Object.values(B).forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  on(t => {
    const atCastle = t >= T0(11) && t < T0(13);
    focusSun(atCastle ? GATE.x : 0, atCastle ? GATE.z : 0);
    ovM.emissiveIntensity = atCastle ? 0.45 * (0.5 + 0.5 * Math.sin((t - T0(11)) * 6)) : 0;
    castleWalkers.forEach((p, n) => { const z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z); p.position.z = -70 + (((z0 + 70) + t * (1.2 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 90 + 90) % 90; });
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // S0-S3 plot outline + naive box
    plotLine.visible = t < T0(4); glowM.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 6);
    const naiveOn = t >= T0(1) && t < T0(4) + 0.6;
    naive.visible = naiveOn;
    if (naiveOn) {
      const rise = prog(t, T0(1) + 0.1, D(1) * 0.8, ease.out);
      naive.scale.y = Math.max(0.001, rise);
      const xr = inS(t, 2) ? prog(t, T0(2), 0.5) : 0;
      nGlass.opacity = 0.85 - 0.65 * xr; nCon.opacity = 1 - 0.5 * xr; nGlass.depthWrite = xr < 0.5;
      inside.visible = xr > 0.3;
      furn.forEach((m, n) => { const [x, z] = m.userData.home; const k = prog(t, T0(2) + 1.0 + n * 0.35, 0.5, ease.back); const sx = Math.abs(x) > 12 ? Math.sign(x) * 2.6 : 0, sz = Math.abs(z) > 9 ? Math.sign(z) * 2.6 : 0; m.position.x = x - sx + sx * k; m.position.z = z - sz + sz * k; m.rotation.y = Math.sin(t * 6 + n) * 0.05 * k; });
      // S3: squeeze thin, then balloon fat
      let sx = 1, sz = 1;
      if (t >= T0(3)) {
        const a = prog(t, T0(3) + 0.1, D(3) * 0.35), b = prog(t, T0(3) + D(3) * 0.5, D(3) * 0.4, ease.back);
        sx = lerp(lerp(1, 0.45, a), 2.15, b); sz = lerp(lerp(1, 0.5, a), 2.2, b);
      }
      if (t >= T0(4)) { const k = prog(t, T0(4), 0.5); sx = lerp(2.15, SHW / NWX, k); sz = lerp(2.2, SHD / NWZ, k); nGlass.opacity = 0.85 * (1 - k); nCon.opacity = 1 - k; }
      naive.scale.x = sx; naive.scale.z = sz;
      const squash = t >= T0(3) + D(3) * 0.6 && t < T0(4) ? Math.sin((t - T0(3)) * 30) * 0.03 : 0;
      neighbours.forEach((g, n) => { g.rotation.z = squash * (n % 2 ? 1 : -1); g.scale.y = 1 - Math.abs(squash) * 2; });
    } else neighbours.forEach(g => { g.rotation.z = 0; g.scale.y = 1; });

    // the tower: appears in S4, top bulges out
    const towerOn = t >= T0(4) + 0.3 && !inS(t, 9);
    tower.visible = towerOn;
    const bulge = prog(t, T0(4) + 0.8, D(4) * 0.55, ease.back);
    topG.scale.set(lerp(SHW / TPW, 1, bulge), 1, lerp(SHD / TPD, 1, bulge));
    topG.position.y = 0;
    if (t >= T0(4) && t < T0(5)) { const k = prog(t, T0(4) + 0.3, 0.6, ease.out); shaftG.scale.y = Math.max(0.01, k); topG.scale.y = Math.max(0.01, k); } else { shaftG.scale.y = 1; topG.scale.y = 1; }
    footLine.visible = inS(t, 5);
    // S6 wobble + warning ring
    const wob = inS(t, 6) ? Math.sin((t - T0(6)) * 9) * 0.012 : 0;
    topG.rotation.z = wob; topG.position.x = -wob * Y_TOP;
    warnRing.visible = inS(t, 6); warnM.opacity = 0.5 + 0.4 * Math.sin(t * 12);
    // struts grow in S7
    const grow = prog(t, T0(7) + 1.0, D(7) * 0.55, ease.out);
    struts.forEach((m, n) => kit.growRod(m, t < T0(7) ? 0 : clamp(grow * 1.6 - (n % 6) * 0.1)));
    ties.visible = t >= T0(7) + 1.0 + D(7) * 0.45;
    // S8 load dots
    const dotsOn = inS(t, 8);
    dots.forEach(d => { d.m.visible = dotsOn; if (!dotsOn) return; const u = ((t - T0(8)) * 0.45 + d.ph) % 1; if (u < 0.3) d.m.position.copy(d.a).lerp(d.b, u / 0.3); else d.m.position.copy(d.b).lerp(d.c, (u - 0.3) / 0.7); });
    // S9 steel, S10 concrete pour
    steel.visible = inS(t, 9) || inS(t, 10);
    const pour = inS(t, 10) ? lerp(-2, 108, prog(t, T0(10) + 0.3, D(10) * 0.85, ease.inOut)) : 1e4;
    towerClip.constant = pour; steelClip.constant = inS(t, 10) ? -pour : 1e4;
    if (inS(t, 9)) steelM.emissive.setHex(0x223344), steelM.emissiveIntensity = 0.4 + 0.4 * Math.sin(t * 10);
    else steelM.emissiveIntensity = 0;
    mixers.forEach((m, n) => { m.g.visible = inS(t, 10); if (!m.g.visible) return; const s = ((m.s0 + (t - T0(10)) * 0.05) % 1) * 4; const side = Math.floor(s), f = s - side; const pts = [[-35, 35], [35, 35], [35, -35], [-35, -35], [-35, 35]];
      const a = pts[side], b = pts[side + 1]; m.g.position.set(lerp(a[0], b[0], f), 0, lerp(a[1], b[1], f)); m.g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.drum.rotation.x = t * 3; });
    // home windows light: S5 all, S15 one by one, golden later
    homeWins.forEach((m, n) => { let k = 0; if (inS(t, 5)) k = prog(t, T0(5) + 0.4, 0.8) * 0.8; if (t >= T0(15)) k = prog(t, T0(15) + 0.4 + n * 0.22, 0.3) * 0.9; m.emissiveIntensity = k; });
    // S16 scaffolding wraps then drops
    scaf.visible = inS(t, 16);
    if (scaf.visible) { const up = prog(t, T0(16) + 1.6, 1.0, ease.out), down = prog(t, wt(/twenty|2025/i, 16, 4.4) - 0.3, 0.9, ease.inOut); scaf.scale.y = Math.max(0.01, up * (1 - down)); }

    // rain (S13)
    rain.visible = inS(t, 13);
    if (rain.visible) {
      const tt = t - T0(13);
      for (let i = 0; i < RAIN_N; i++) { const [a, b, c] = rainSeed[i]; const x = -8 + a * 22, z = TPD + 0.6 + b * 7; const y = Y_TOP + 6 - (((tt * 26 + c * 40) % 40)); _m4.makeTranslation(x, y, z); rain.setMatrixAt(i, _m4); }
      rain.instanceMatrix.needsUpdate = true;
    }
  });

  // Gus: rain gag (S13) + final perch (S18)
  const tDrip = () => wt(/drip/i, 13, D(13) * 0.7);
  let gusEndRot = 0;
  on(t => {
    let gp = null, flap = false, rotY = 0, pitch = 0, sc = GS;
    drip.visible = false; splash.forEach(s => (s.visible = false));
    if (inS(t, 13)) {
      const k = prog(t, T0(13), 1.3, ease.out);
      gp = GUS_LEDGE.clone().add(V3(lerp(14, 0, k), lerp(6, 0, k), lerp(10, 0, k)));
      flap = k < 0.98; rotY = -0.6 + Math.sin(t * 1.8) * 0.15;
      // shakes rain off as he lands, then smug
      if (k >= 0.98 && t < T0(13) + 2.0) pitch = Math.sin(t * 30) * 0.08;
      const td = tDrip(), head = V3(0.68, 1.45, 0).applyAxisAngle(V3(0, 1, 0), rotY).multiplyScalar(GS).add(gp);
      if (t >= td - 0.7 && t < td) { drip.visible = true; const u = (t - (td - 0.7)) / 0.7; drip.position.set(head.x, lerp(Y_TOP - 0.6, head.y, u * u), head.z); }
      if (t >= td && t < td + 0.6) { const u = (t - td) / 0.6; splash.forEach((s, n) => { s.visible = true; const a = n / 6 * Math.PI * 2; s.position.set(head.x + Math.cos(a) * 0.7 * u, head.y + 0.6 * u - 1.4 * u * u, head.z + Math.sin(a) * 0.7 * u); }); }
      if (t >= td) { gp.y += Math.max(0, Math.sin((t - td) * 12)) * 0.25 * Math.max(0, 1 - (t - td)); flap = t < td + 0.5; pitch = -0.25 * Math.max(0, 1 - (t - td) * 1.2); }
    }
    if (t >= T0(18) - 0.01) { sc = GS_END; gp = GUS_END.clone(); flap = false; rotY = gusEndRot + Math.sin(t * 2.2) * 0.22; pitch = 0.14 * Math.max(0, Math.sin(t * 4.5)); gp.y += Math.abs(Math.sin(t * 2.4)) * 0.03; }
    gus.visible = !!gp;
    if (gp) { gus.scale.setScalar(sc); gus.position.copy(gp); gus.rotation.set(0, rotY, 0); gus.rotateZ(-pitch); gus.userData.flap(t, flap); if (!flap) flapRest(); }
  });

  // ---------------- camera ----------------
  const K = u => ease.cruise(u);
  const lin = (p0, p1, l0, l1, e = K) => (t, u) => { const k = e(u); return { pos: p0.map((v, i) => lerp(v, p1[i], k)), look: l0.map((v, i) => lerp(v, l1[i], k)) }; };
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = K(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };

  // final shot: Gus front three-quarter on a bollard, camera pushing in from the +z side
  const GUS_NDC = 0.5, GUS_D0 = 6.4, GUS_D1 = 4.6, GA0 = 0.15, GA1 = 1.0;
  const finalCam = (t, u) => {
    const g = GUS_END.clone(); g.y += 0.6 * GS_END;
    const a = lerp(GA0, GA1, K(u)), d = lerp(GUS_D0, GUS_D1, K(u));
    const back = V3(Math.sin(a), 0, Math.cos(a));
    const pos = g.clone().addScaledVector(back, d); pos.y += 0.25 * d;
    const v = g.clone().sub(pos), Lh = Math.hypot(v.x, v.z);
    const pitch = Math.atan2(v.y, Lh) + Math.atan(GUS_NDC * Math.tan(THREE.MathUtils.degToRad(25)));
    const look = pos.clone().add(V3(v.x / Lh * Math.cos(pitch), Math.sin(pitch), v.z / Lh * Math.cos(pitch)).multiplyScalar(10));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  { const a = (GA0 + GA1) / 2, b = V3(Math.sin(a), 0, Math.cos(a)); const f = b.clone().applyAxisAngle(V3(0, 1, 0), 0.75); gusEndRot = Math.atan2(-f.z, f.x); }

  // post: screen-space labels and bubbles, kept out of the caption band
  const headW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.2, 0).applyMatrix4(gus.matrixWorld); };
  const headTopW = () => { gus.updateMatrixWorld(); return V3(0.68, 1.5, 0).applyMatrix4(gus.matrixWorld); };
  const DEBUG = false;
  const BAND_LO = -0.2, BAND_HI = 0.2;
  let cam_ = camera;
  const bubbleAt = (b, t, t0, t1, wp, cam, frac = 0.065, xmax = 0.5) => {
    if (t < t0 || t >= t1) { b.visible = false; return; }
    let [x, y, z] = toScreen(wp, cam);
    if (z > 1) { b.visible = false; return; }
    const h = frac * 2;
    if (y > BAND_LO - h && y < BAND_HI) y = (y > -0.1) ? BAND_HI + 0.02 : BAND_LO - h - 0.02;
    y = clamp(y, -0.92, 0.9 - h); x = clamp(x, -0.85, xmax);
    screenPlace(b, cam, x, y, frac, pk(t, t0));
  };
  const top = (o, t, t0, t1, frac = 0.075, oy = 0.76, ox = 0) => { if (t < t0 || t >= t1) { o.visible = false; return; } screenPlace(o, cam_, ox, oy, frac, pk(t, t0)); };
  const worldLbl = (o, t, t0, t1, wp, frac = 0.07, ymin = 0.3) => { if (t < t0 || t >= t1) { o.visible = false; return; } const [x, y, z] = toScreen(wp, cam_); if (z > 1) { o.visible = false; return; } screenPlace(o, cam_, clamp(x, -0.7, 0.7), clamp(y, ymin, 0.8), frac, pk(t, t0)); };
  const post = (t, cam) => {
    cam_ = cam;
    top(L.plot, t, T0(0) + 0.9, T0(1));
    top(L.depth, t, T0(2) + 1.0, T0(3), 0.065);
    top(L.thin, t, T0(3) + 0.4, T0(3) + D(3) * 0.5); top(L.fat, t, T0(3) + D(3) * 0.55, T0(4));
    top(L.homes, t, T0(4) + 1.6, T0(5)); top(L.offices, t, T0(4) + 2.6, T0(5), 0.075, 0.44);
    top(L.space, t, T0(5) + 0.6, T0(6)); top(L.same, t, wt(/inch/i, 5, 2.0), T0(6), 0.07, 0.44);
    worldLbl(L.warn, t, T0(6) + 0.5, T0(7), V3(TPW + 2, Y_TOP + 6, TPD), 0.14);
    top(L.struts, t, T0(7) + 1.4, T0(8), 0.068);
    top(L.storeys, t, wt(/three/i, 8, 1.0), T0(9));
    top(L.steel, t, T0(9) + 0.5, T0(10)); top(L.cost, t, wt(/quarter/i, 9, 2.2), T0(10), 0.075, 0.44);
    top(L.concrete, t, T0(10) + 0.8, T0(11), 0.062);
    top(L.over, t, T0(11) + 1.2, T0(12), 0.068);
    worldLbl(L.castle, t, T0(12) + 0.6, T0(13), V3(GATE.x, 66, GATE.z), 0.055, 0.32);
    worldLbl(L.you, t, T0(12) + 2.0, T0(13), V3(0, 116, 0), 0.055, 0.32);
    if (L.castle.visible && L.you.visible) { const a = toScreen(L.castle.position, cam), b = toScreen(L.you.position, cam); if (Math.abs(a[1] - b[1]) < 0.24) screenPlace(L.you, cam, b[0], a[1] + (a[1] > 0.55 ? -0.24 : 0.24), 0.055, pk(t, T0(12) + 2.0)); }
    top(L.floors, t, wt(/twenty|26/i, 14, 1.2), T0(15)); top(L.height, t, wt(/hundred|106/i, 14, 2.6), T0(15), 0.075, 0.44);
    top(L.homes72, t, wt(/seventy|72/i, 15, 1.2), T0(16));
    top(L.y58, t, wt(/nineteen|1958/i, 16, 1.0), wt(/twenty|2025/i, 16, 4.4)); top(L.y25, t, wt(/twenty|2025/i, 16, 4.4), T0(17));
    top(L.title, t, T0(17) + 0.5, T0(18), 0.09, 0.76); top(L.sub, t, T0(17) + 1.0, T0(18), 0.06, 0.4);
    // bubbles
    if (inS(t, 16)) { screenPlace(B.ugly, cam, -0.8, -0.45, 0.065, pk(t, wt(/hated/i, 16, 0.6))); screenPlace(B.love, cam, 0.1, -0.7, 0.065, pk(t, wt(/loved/i, 16, 2.4))); if (t < wt(/hated/i, 16, 0.6)) B.ugly.visible = false; if (t < wt(/loved/i, 16, 2.4)) B.love.visible = false; }
    else { B.ugly.visible = false; B.love.visible = false; }
    if (inS(t, 13)) bubbleAt(B.fair, t, tDrip() + 0.35, T0(14), headTopW().add(V3(0.3, 0.4, 0)), cam); else B.fair.visible = false;
    if (t >= T0(18) + 0.7) {
      const [hx] = toScreen(headW(), cam), [, ty] = toScreen(headTopW(), cam);
      screenPlace(B.next, cam, clamp(hx + 0.08, -0.85, 0.45), Math.min(ty - 0.02, -0.3), 0.065, pk(t, T0(18) + 0.7));
    } else B.next.visible = false;
    if (DEBUG && t >= T0(18)) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; gus.updateMatrixWorld(true); const v = V3(0, 0, 0);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
      const bp = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && o.scale.x > 1.2); const [, by] = toScreen(bp.getWorldPosition(V3(0, 0, 0)), cam);
      const [, hy] = toScreen(headTopW(), cam);
      console.error(`gus t=${t.toFixed(2)} w=${((x1 - x0) * 50).toFixed(1)}% bodyC=${((1 - by) * 50).toFixed(1)}% headTop=${((1 - hy) * 50).toFixed(1)}% bottom=${((1 - y0) * 50).toFixed(1)}%`); }
  };

  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }), post);
  const shot = (t0, fn, fov) => { dir.follow(t0, fn); if (fov) dir.shots[dir.shots.length - 1].fov = fov; };
  // S0 hook: fast low run down the avenue between tram, trees and parked cars, turning toward the empty plot
  shot(0, (t, u) => { const k = ease.linear(u), x = lerp(-95, -8, k); return { pos: [x, lerp(4, 11, k), ROAD + lerp(1, -4, k)], look: [lerp(-30, 0, ease.inOut(u)), lerp(5, 2, k), lerp(ROAD - 10, 0, ease.inOut(u))] }; });
  // S1 the plain box rises: orbit
  shot(T0(1), orbitF(0, 0, 0, 105, 92, 26, 60, 0.75, 0.35, 45));
  // S2 x-ray: around the home floor
  shot(T0(2), orbitF(0, homeL, 0, 46, 34, 14, 6, 1.05, 0.35, -4));
  // S3 high wide: thin then fat
  shot(T0(3), orbitF(0, 0, 0, 120, 108, 75, 88, -0.35, 0.15, 22));
  // S4+S5 the twist: rising past the bulge
  shot(T0(4), lin([70, 22, 95], [38, 112, 52], [0, 58, 0], [0, 82, 0]));
  // S6 under the overhang, looking up
  shot(T0(6), orbitF(0, 52, 0, 34, 28, -2, 4, 0.35, 1.0, 16));
  // S7+S8 struts: orbit close around the strut ring, then onto the front face
  shot(T0(7), (t, u) => { const k = K(clamp((t - T0(7)) / (T0(9) - T0(7)))); const a = lerp(1.25, 0.15, k), r = lerp(46, 26, k); return { pos: [Math.sin(a) * r, lerp(50, 58, k), Math.cos(a) * r], look: [0, lerp(62, 60, k), 0] }; });
  // S9 steel frame
  shot(T0(9), orbitF(0, 0, 0, 92, 78, 55, 38, -0.7, -0.15, 52));
  // S10 riding up with the pour
  shot(T0(10), (t, u) => { const h = clamp(towerClip.constant, 4, 104); return { pos: [lerp(58, 44, u), h * 0.85 + 8, lerp(62, 52, u)], look: [0, h * 0.85, 0] }; });
  // S11 the castle gate tower's overhanging tiers
  shot(T0(11), orbitF(GATE.x, 0, GATE.z, 44, 27, 28, 46, 0.55, 2.4, 40));
  // S12 long lens from behind the castle: its tower beside your skyscraper
  shot(T0(12), lin([-475, 26, -120], [-385, 40, -84], [-150, 50, -4], [-120, 56, 6]), 34);
  // S13 Gus under the overhang in the rain
  shot(T0(13), (t, u) => { const k = K(u), g = GUS_LEDGE; return { pos: [g.x + lerp(5.5, 3.2, k), g.y + lerp(2.6, 1.6, k), g.z + lerp(9, 6, k)], look: [g.x - 0.2, g.y + lerp(2.2, 1.7, k), g.z] }; });
  // S14 tilt up the full tower, cathedral beyond
  shot(T0(14), lin([108, 24, 44], [92, 50, 42], [-40, 28, -50], [-30, 70, -40]));
  // S15 the lit top
  shot(T0(15), orbitF(0, 84, 0, 56, 44, 10, 16, 0.35, -0.45, 0));
  // S16 low in the piazza, crowd below, scaffolding on and off
  shot(T0(16), lin([21, 1.8, 27], [12, 2.8, 23], [0, 50, 0], [0, 64, 0]));
  // S17 golden-hour hero
  shot(T0(17), lin([-95, 46, 120], [-62, 62, 86], [0, 62, 0], [0, 68, 0]));
  // S18 final: Gus on a bollard
  shot(T0(18), finalCam);

  dir.punch([T0(0) + 0.9, T0(2) + 1.0, T0(4) + 1.6, T0(6) + 0.5, wt(/three/i, 8, 1.0), wt(/quarter/i, 9, 2.2), wt(/twenty|26/i, 14, 1.2), wt(/hundred|106/i, 14, 2.6), wt(/seventy|72/i, 15, 1.2), wt(/twenty|2025/i, 16, 4.4), T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.9, T0(2) + 1.0, T0(4) + 1.6, T0(5) + 0.6, T0(7) + 1.4, wt(/three/i, 8, 1.0), T0(9) + 0.5, wt(/quarter/i, 9, 2.2), T0(10) + 0.8, T0(11) + 1.2, T0(12) + 0.6,
    wt(/twenty|26/i, 14, 1.2), wt(/hundred|106/i, 14, 2.6), wt(/seventy|72/i, 15, 1.2), wt(/twenty|2025/i, 16, 4.4), T0(17) + 0.5, T0(18) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + D(3) * 0.6, type: 'thud' }, { t: T0(6) + 0.5, type: 'thud' }, { t: T0(7) + 1.0 + D(7) * 0.5, type: 'ding' }, { t: tDrip(), type: 'ding' });

  // framing checks
  scene.updateMatrixWorld(true);
  const occ = []; tower.traverse(x => x.isMesh && occ.push(x));
  const gl = GUS_LEDGE.clone(); const c13 = [gl.x + 5.5, gl.y + 2.6, gl.z + 9];
  if (!kit.isClear(occ, c13, [gl.x, gl.y + 1, gl.z], 0.6)) console.error('torre-velasca: blocked Gus rain view');
  const ff = finalCam(T0(18), 0).pos;
  if (!kit.isClear(occ, ff, [GUS_END.x, GUS_END.y + 0.6, GUS_END.z], 0.6)) console.error('torre-velasca: blocked final view');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Afsluitdijk — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the dam runs along x (|x| < 760) at z = 0. North (z < 0) = Wadden Sea / North Sea.
// South (z > 0) = the Zuiderzee bay (later the IJsselmeer), ringed by a long jagged coast with dikes and villages.
// Dam cross-section (90 m crest zone, 7.25 m high) is true-ish in metres; its length is compressed for the camera.
import { withFollow, placeHud, movRod, setRod, rain, house, windmill, tug, sailboat, wavePatch, farWater, damGeo, damSurfaceY, brushMat, plusGeos, sstep, hash2 } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- key times ----------------
  const tW32 = at(/^32/) ?? T0(5) + 0.6, tW90 = at(/^90/, T0(5)) ?? T0(5) + 2, tW7 = at(/^seven/i, T0(5)) ?? T0(5) + 3.4;
  const tW28 = at(/^28/) ?? T0(13) + 1.4, tYear = at(/^year/i, T0(13)) ?? T0(13) + 4;
  const tW25 = at(/^25/) ?? T0(15) + 1.4, tW75 = at(/^75/) ?? T0(19) + 1.8;
  const tClose = Math.min(T0(13) + 1.9, tW28 - 0.1);     // final gap shut
  const tFin = tYear - 0.2;                               // finished dam, road, cars
  const TL = T0(19) + D(19) * 0.52;                       // fish river phase of the finale

  // ---------------- geometry constants ----------------
  const DX = 760, SEG = 10, NSEG = 152, GA = -250, GB = 200, W0 = 70;
  const SLW = -560, SLE = 430;                            // sluice complexes (Den Oever, Kornwerderzand)
  const PC = { x: -150, z: 560 }, PR = 150;               // polder
  const RX = 760, RZ = 1000;                              // bay ellipse

  // ---------------- state shared by water / props ----------------
  const st = { camAmp: 1, storm: 1, tide: 0, fresh: 0, drain: 0, closed: 0, fierce: 0 };
  const gapW = (g, t) => {
    if (t < T0(12)) return W0;
    if (g === GA) return t < T0(13) ? lerp(W0, 0, prog(t, T0(12) + 0.3, D(12) - 0.2, ease.inOut)) : 0;
    if (t < T0(13)) return lerp(W0, 16, prog(t, T0(12) + 0.3, D(12) - 0.2, ease.inOut));
    return lerp(16, 0, prog(t, T0(13) + 0.2, tClose - T0(13) - 0.2, ease.in));
  };

  // ---------------- water ----------------
  const SEA = new THREE.Color(0x5d9ec0), STORM = new THREE.Color(0x4d7f98), FRESH = new THREE.Color(0x62b9b3);
  const level = (x, z, t) => {
    let L = 0;
    if (st.tide) L -= st.tide * sstep((-30 - z) / 30);
    if (st.drain) { const d = Math.hypot(x - PC.x, z - PC.z); if (d < PR + 4) L -= 6 * st.drain * sstep((PR - d) / 6); }
    return L;
  };
  const waves = (x, z, t) => {
    let A = (0.55 + st.storm * 1.5) * st.camAmp;
    if (z > 0) A *= 1 - 0.25 * st.closed;
    let h = A * (Math.sin(x * 0.13 + t * 2.2 + z * 0.05) * 0.5 + Math.sin(z * 0.19 - t * 1.9 + x * 0.06) * 0.35
      + Math.sin((x - z) * 0.27 + t * 3.1) * 0.22 + Math.sin(x * 0.45 + z * 0.33 + t * 4.2) * 0.16);
    if (st.fierce && Math.abs(z) < 160) for (const g of [GA, GB]) {
      const w = gapW(g, curT); if (w < 2) continue;
      const k = Math.exp(-Math.pow((x - g) / (w + 10), 2)) * st.fierce;
      if (k > 0.02) h += k * 1.3 * Math.sin(z * 0.5 - t * 9 + x * 0.3) * (1 - Math.abs(z) / 160);
    }
    return h;
  };
  const tmpC = new THREE.Color();
  const waterCol = (x, z, c) => {
    c.copy(SEA).lerp(STORM, st.storm);
    if (z > 0) c.lerp(FRESH, st.fresh);
  };
  let curT = 0;
  const patch = wavePatch(scene, 700, 200, level, waves, waterCol);
  const far = farWater(scene, 7000, 140, level, waterCol, -0.35);
  kit.plane(scene, [7000, 7000], 0x4f6f78, [0, -6.2, 0]);   // seabed

  // ---------------- land + coast ----------------
  const N = 240, coast = [];
  for (let i = 0; i < N; i++) {
    const a = Math.PI * i / (N - 1);
    const jag = 1 + (0.09 * Math.sin(a * 7.3 + 1.1) + 0.05 * Math.sin(a * 19 + 0.4) + 0.03 * Math.sin(a * 41)) * Math.min(1, Math.sin(a) * 5);
    const x = -RX * Math.cos(a) * jag, z = RZ * Math.sin(a) * jag;
    const n = new THREE.Vector2(x / (RX * RX), z / (RZ * RZ)).normalize();   // toward land
    coast.push({ x, z, n });
  }
  coast[0].x = -DX; coast[0].z = 0; coast[N - 1].x = DX; coast[N - 1].z = 0;
  const toS = (x, z) => new THREE.Vector2(x, -z);
  const outline = [[-3000, -250], [-800, -250], [-DX, -90], ...coast.map(p => [p.x, p.z]), [DX, -90], [800, -250], [3000, -250], [3000, 3000], [-3000, 3000]];
  const landShape = new THREE.Shape(outline.map(([x, z]) => toS(x, z)));
  const lg = new THREE.ExtrudeGeometry(landShape, { depth: 9, bevelEnabled: false }); lg.rotateX(-Math.PI / 2); lg.translate(0, -7.5, 0);
  const land = new THREE.Mesh(lg, [kit.mat(0x9ccf7a), kit.mat(0xcfc39a)]); land.receiveShadow = true; scene.add(land);
  // field strips inland for texture
  const rf = rng(12), stripC = [0x9fc477, 0xc3d28c, 0x8fba6b, 0xd6c98f, 0xb5cf7d];
  for (let k = 0; k < 160; k++) {
    const i = 8 + Math.floor(rf() * (N - 16)), c = coast[i], d = 110 + rf() * 260;
    const b = kit.box(scene, [70, 0.2, 16], stripC[k % 5], [c.x + c.n.x * d, 1.5, c.z + c.n.y * d]); b.rotation.y = Math.atan2(c.n.x, c.n.y) + Math.PI / 2;
  }
  // coastal dikes (raised in S1)
  const dikeMat = kit.mat(0x5f9a4a), dikes = [];
  for (let i = 0; i < N - 1; i++) {
    const a = coast[i], b = coast[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z) + 0.8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1, 7), dikeMat); m.geometry.translate(0, 0.5, 0); m.castShadow = m.receiveShadow = true;
    m.position.set((a.x + b.x) / 2 + a.n.x * 5, 1.5, (a.z + b.z) / 2 + a.n.y * 5); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    scene.add(m); dikes.push(m);
  }
  const DIKE_I0 = 40, DIKE_DT = 0.12;
  const traceMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 }), trace = [];
  for (let i = 0; i < N - 1; i++) { const a = coast[i], b = coast[i + 1], m = kit.box(scene, [Math.hypot(b.x - a.x, b.z - a.z) + 1, 5, 16], 0, [(a.x + b.x) / 2 - a.n.x * 6, 3, (a.z + b.z) / 2 - a.n.y * 6], { material: traceMat }); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = false; trace.push(m); }
  const dWorkers = Array.from({ length: 26 }, (_, k) => { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1.2); if (k % 2 === 0) kit.box(g, [1.4, 0.7, 0.9], 0x8a6a42, [1.2, 0.4, 0]); return { g, off: -9 + k * 0.75, side: 8 + (k % 3) * 3, ph: k * 0.7 }; });
  const dikeRaiseT = i => T0(1) + 0.05 + (((i - DIKE_I0) + (N - 1)) % (N - 1)) * DIKE_DT;
  // villages
  const rv = rng(33), houseCols = [0xb8553f, 0xa04a3a, 0xc9a27a, 0xe9e2d4, 0x8f3f32];
  const villages = [30, 75, 115, 150, 195].map(i => {
    const c = coast[i], tg = new THREE.Vector2(-c.n.y, c.n.x), out = { i, c, tg, houses: [] };
    const rot = Math.atan2(c.n.x, c.n.y);
    for (let k = 0; k < 22; k++) {
      const d = 16 + rv() * 55, s = (rv() - 0.5) * 110;
      out.houses.push(house(kit, scene, [c.x + c.n.x * d + tg.x * s, 1.5, c.z + c.n.y * d + tg.y * s], 6 + rv() * 3, 5 + rv() * 2, 3.5 + rv() * 2, rot, houseCols[k % 5]));
    }
    const ch = [c.x + c.n.x * 45, c.z + c.n.y * 45];
    kit.box(scene, [6, 22, 6], 0x9a8a78, [ch[0], 1.5, ch[1]]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(3.6, 10, 4), kit.mat(0x3f4a52)); sp.position.set(ch[0], 28.5, ch[1]); sp.rotation.y = Math.PI / 4; sp.castShadow = true; scene.add(sp);
    out.mill = windmill(kit, scene, [c.x + c.n.x * 30 + tg.x * 70, 1.5, c.z + c.n.y * 30 + tg.y * 70], 1.1, rot);
    for (let k = 0; k < 10; k++) kit.tree(scene, [c.x + c.n.x * (70 + rv() * 30) + tg.x * (rv() - 0.5) * 120, 1.5, c.z + c.n.y * (70 + rv() * 30) + tg.y * (rv() - 0.5) * 120], 1.6 + rv());
    return out;
  });
  const vH = villages[0], vB = villages[3];
  // flood water spreading into a village
  const floodMat = kit.mat(0x5d9ec0, { roughness: 0.3, metalness: 0.1, unique: true });
  const flood = v => { const g = new THREE.BoxGeometry(120, 0.5, 80); g.translate(0, 0, 40); const m = new THREE.Mesh(g, floodMat); m.position.set(v.c.x + v.c.n.x * 4, 1.3, v.c.z + v.c.n.y * 4); m.rotation.y = Math.atan2(v.c.n.x, v.c.n.y); m.receiveShadow = true; scene.add(m); return m; };
  const floodH = flood(vH), floodB = flood(vB);
  // people fleeing in the hook village
  const runners = [];
  for (let k = 0; k < 14; k++) runners.push({ p: kit.person(scene, [0, 1.5, 0], 1.1), s: (k - 7) * 6 + rv() * 4, v: 3 + rv() * 2.5, d0: 6 + rv() * 10 });
  // spray over the dike
  const NSP = 220, spray = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), kit.mat(0xf4fbff, { roughness: 0.6 }), NSP); spray.frustumCulled = false; scene.add(spray);
  const spS = Array.from({ length: NSP }, (_, k) => [hash2(k, 1), hash2(k, 2), hash2(k, 3)]);
  // storm boat
  const boat = tug(kit, scene, 0x2f5f8a);
  const R = rain(scene, 900, rng);

  const o3b = new THREE.Object3D();
  // ---------------- dam ----------------
  const damColor = (z, y, c) => {
    if (y < -0.6) c.setHex(0x7a6a55);
    else if (z < -42.5) c.setHex(0x5f646b);
    else if (z < -35.5) c.setHex(0x9aa0a6);
    else c.setHex(z > 29 ? 0x8cbf68 : 0x9ccf7a);
  };
  const dGeo = damGeo(SEG + 0.02, damColor);
  const matDone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const matClay = kit.mat(0x8b6b4a, { unique: true });
  const segs = [];
  for (let i = 0; i < NSEG; i++) {
    const m = new THREE.Mesh(dGeo, matDone); m.position.set(-DX + i * SEG, -6, 0); m.castShadow = m.receiveShadow = true; scene.add(m);
    segs.push({ m, xc: -DX + i * SEG + SEG / 2 });
  }
  const headSagI = Math.round((GB - W0 - 5 + DX - SEG / 2) / SEG);
  // road + lane marks + cars (after 1933)
  const road = new THREE.Group(); scene.add(road);
  kit.box(road, [2 * DX, 0.25, 15], 0x4a4f55, [0, 4.5, -7]);
  for (let x = -DX + 6; x < DX; x += 14) kit.box(road, [6, 0.05, 0.4], 0xf4f1ea, [x, 4.76, -7]);
  kit.box(road, [2 * DX, 0.22, 4], 0xb5664e, [0, 4.5, 6]);    // bike path
  const cars = [];
  for (let n = 0; n < 46; n++) cars.push({ c: kit.car(scene, [0, 4.75, 0], P.cars[n % P.cars.length]), x0: n * 67, v: n % 2 ? 24 : -21, z: n % 2 ? -10.5 : -3.5 });
  // monument tower at the closing point
  const monu = new THREE.Group(); monu.position.set(GB, 4.5, 18); scene.add(monu);
  kit.box(monu, [5, 22, 5], 0xe9e2d4, [0, 0, 0]); kit.box(monu, [5.6, 1.2, 5.6], 0x9aa0a6, [0, 21, 0]); kit.box(monu, [16, 5, 8], 0xd9d4cb, [0, 0, 3]);
  const MTOP = 4.5 + 22.2;
  const NPO = Math.floor(2 * DX / 8), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), kit.mat(0xf4f1ea), NPO); posts.castShadow = true; scene.add(posts);
  for (let k = 0; k < NPO; k++) { o3b.position.set(-DX + 4 + k * 8, 7.25 + 0.7, -39); o3b.updateMatrix(); posts.setMatrixAt(k, o3b.matrix); }
  // sluice complexes
  const sluices = [SLW, SLE].map(x0 => {
    const g = new THREE.Group(); g.position.set(x0, 0, 0); scene.add(g);
    kit.box(g, [92, 3, 118], 0xcfc8b8, [0, 5.2, -6]);
    const gates = [];
    for (let k = 0; k < 6; k++) kit.box(g, [5, 13, 9], 0xe2ddd2, [-45 + k * 18, 0, -55]);
    for (let k = 0; k < 5; k++) {
      kit.box(g, [12.6, 4.5, 0.6], 0x22282e, [-36 + k * 18, -1.5, -59.2]);
      gates.push(kit.box(g, [12.4, 5.2, 1.4], 0x6d7a86, [-36 + k * 18, -2, -60]));
    }
    kit.box(g, [92, 2.4, 10], 0x8e959c, [0, 13, -55]);
    return { g, gates };
  });
  // Levvel-style plus blocks on the seaward slope
  const [pa, pb, pc] = plusGeos(), blkMat = kit.mat(0xb9b6ae);
  const blocks = [];
  for (let x = -DX + 3; x < DX - 3; x += 4.2) for (const z of [-63, -59.5, -56]) {
    if (Math.abs(x - SLW) < 48 || Math.abs(x - SLE) < 48) continue;
    blocks.push({ x: x + (z === -59.5 ? 2.1 : 0), z, y: damSurfaceY(z) + 0.45, r: hash2(Math.round(x), Math.round(z)) * 1.6 });
  }
  const blkIM = [pa, pb, pc].map(g => { const im = new THREE.InstancedMesh(g, blkMat, blocks.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; });
  const SLOPE = Math.atan(8 / 30), bo = new THREE.Object3D();
  const blkX0 = 260;
  const blockT = b => T0(19) + 0.25 + Math.abs(b.x - blkX0) / 330;
  let blocksDone = -1;
  const setBlocks = t => {
    const state = t < T0(19) ? 0 : t > T0(19) + 6 ? 2 : 1;
    if (state !== 1 && state === blocksDone) return; blocksDone = state;
    blocks.forEach((b, i) => {
      const k = state === 0 ? 0 : state === 2 ? 1 : prog(t, blockT(b), 0.35, ease.back);
      bo.position.set(b.x, b.y + (1 - Math.min(1, k)) * 3, b.z); bo.rotation.set(-SLOPE, b.r, 0, 'YXZ'); bo.scale.setScalar(Math.max(0.001, k));
      bo.updateMatrix(); blkIM.forEach(im => im.setMatrixAt(i, bo.matrix));
    });
    blkIM.forEach(im => (im.instanceMatrix.needsUpdate = true));
  };

  // ---------------- fish river (lake side, by the east sluice) ----------------
  const fishIsland = new THREE.Group(); scene.add(fishIsland);
  kit.box(fishIsland, [190, 1.6, 160], 0xd9cf9f, [SLE + 85, -0.4, 150]);
  kit.box(fishIsland, [180, 0.3, 150], 0xa9cf7f, [SLE + 85, 1.2, 150]);
  for (let k = 0; k < 46; k++) { const x = SLE + 85 + (hash2(k, 401) - 0.5) * 170, z = 80 + hash2(k, 402) * 140; if (Math.abs(x - (SLE + 85 + 52 * Math.sin(((z - 72) / 156) * 3 * Math.PI))) > 14) kit.tree(fishIsland, [x, 1.35, z], 1.5 + hash2(k, 403)); }
  const fishPath = [];
  for (let k = 0; k <= 48; k++) { const z = 72 + k * (156 / 48); fishPath.push([SLE + 85 + 52 * Math.sin((k / 48) * 3 * Math.PI), z]); }
  const ribbon = [];
  for (let k = 0; k < 48; k++) {
    const [x0, z0] = fishPath[k], [x1, z1] = fishPath[k + 1], len = Math.hypot(x1 - x0, z1 - z0) + 1.5;
    const m = kit.box(fishIsland, [len, 0.4, 11], 0x4f93b8, [(x0 + x1) / 2, 1.3, (z0 + z1) / 2], { unique: true, roughness: 0.3 }); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    ribbon.push(m);
  }
  const fishes = [];
  for (let n = 0; n < 16; n++) { const f = kit.box(scene, [3.4, 1.0, 1.2], n % 3 ? 0xf08a3a : 0xc7ced6, [0, 0, 0]); fishes.push(f); }
  const pathAt = s => { const q = clamp(s) * 48, k = Math.min(47, Math.floor(q)), f = q - k; const [x0, z0] = fishPath[k], [x1, z1] = fishPath[k + 1]; return [lerp(x0, x1, f), lerp(z0, z1, f), Math.atan2(z1 - z0, x1 - x0)]; };

  // ---------------- construction props ----------------
  // S6 sand head that washes away (gap A east head)
  const sandG = new THREE.BoxGeometry(34, 9, 64); sandG.translate(-17, 4.5, 0);
  const sand = new THREE.Mesh(sandG, kit.mat(0xe3cf94)); sand.position.set(GA + W0, -6, 0); sand.castShadow = true; scene.add(sand);
  const NGR = 260, grains = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.6, 1.0), kit.mat(0xe8d6a0), NGR); grains.frustumCulled = false; scene.add(grains);
  const grS = Array.from({ length: NGR }, (_, k) => [hash2(k, 7), hash2(k, 8), hash2(k, 9)]);
  // S7-S8 bucket dredger + barge + clay mound at gap A west head
  const DRX = GA - W0 + 10, DRZ = -150;
  const dredger = new THREE.Group(); dredger.position.set(DRX, 0, DRZ); scene.add(dredger);
  kit.box(dredger, [40, 4.5, 13], 0x2f3a46, [0, -2.5, 0]); kit.box(dredger, [40.4, 0.8, 13.4], 0xe86a5c, [0, 1.6, 0]);
  kit.box(dredger, [8, 7, 9], 0xf4f1ea, [-14, 2, 0]); kit.box(dredger, [8.2, 1, 9.2], 0x2d3a46, [-14, 7.6, 0]);
  kit.box(dredger, [2, 18, 2], 0xf2b632, [6, 2, -4]); kit.box(dredger, [2, 18, 2], 0xf2b632, [6, 2, 4]); kit.box(dredger, [3, 2, 10], 0xf2b632, [6, 19, 0]);
  const ladTop = [6, 19, 0], ladBot = [34, -7, 0];
  const ladMat = kit.mat(0xf2b632);
  setRod(movRod(dredger, ladMat, 0.8), [ladTop[0], ladTop[1], -2], [ladBot[0], ladBot[1], -2]);
  setRod(movRod(dredger, ladMat, 0.8), [ladTop[0], ladTop[1], 2], [ladBot[0], ladBot[1], 2]);
  const buckets = [];
  for (let k = 0; k < 30; k++) buckets.push(kit.box(dredger, [2.2, 1.6, 2.6], k % 2 ? 0x5c6166 : 0x3a3f47, [0, 0, 0], { center: true }));
  const bucketAt = s => {             // loop: up along the top side, down along the bottom side
    const u = s < 0.5 ? s * 2 : 2 - s * 2, off = s < 0.5 ? 1.6 : -1.6;
    const x = lerp(ladBot[0], ladTop[0], u), y = lerp(ladBot[1], ladTop[1], u);
    const nx = 26 / Math.hypot(26, 26), ny = 26 / Math.hypot(26, 26);
    return [x + off * nx * 0.7, y + off * ny * 0.7];
  };
  const barge1 = new THREE.Group(); barge1.position.set(DRX + 2, 0, DRZ + 15); scene.add(barge1);
  kit.box(barge1, [34, 3.4, 10], 0x6b4a3a, [0, -2.4, 0]); kit.box(barge1, [34.4, 0.6, 10.4], 0x3a3f47, [0, 0.8, 0]);
  const bargePile = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0x7a5a3e)); bargePile.scale.set(14, 0.1, 4); bargePile.position.set(0, 1, 0); bargePile.castShadow = true; barge1.add(bargePile);
  const NLU = 24, lumps = []; const lumpGeo = new THREE.IcosahedronGeometry(1, 0), lumpMat = kit.mat(0x7f5d40);
  for (let k = 0; k < NLU; k++) { const m = new THREE.Mesh(lumpGeo, lumpMat); m.castShadow = true; scene.add(m); lumps.push(m); }
  const dumpBarge = new THREE.Group(); dumpBarge.position.set(GA - W0 + 14, 0, -58); scene.add(dumpBarge);
  kit.box(dumpBarge, [26, 3, 9], 0x6b4a3a, [0, -2.2, 0]); kit.box(dumpBarge, [26.4, 0.5, 9.4], 0x3a3f47, [0, 0.8, 0]);
  const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0x7a5a3e)); mound.position.set(GA - W0 + 4, 0, -20); mound.castShadow = true; scene.add(mound);
  const crewD = [kit.person(dredger, [-4, 1.9, 3], 1.1), kit.person(dredger, [-8, 1.9, -3], 1.1), kit.person(barge1, [-10, 1.1, 2], 1.1), kit.person(dumpBarge, [-6, 1.1, 1], 1.1)];
  // S9 scour whirlpool at gap B west head
  const WPX = GB - W0 + 16, WPZ = -46;
  const NWP = 320, whirl = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.9, 1.6), kit.mat(0xd8c28c, { roughness: 0.9 }), NWP); whirl.frustumCulled = false; scene.add(whirl);
  const foamW = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.3, 1.0), kit.mat(0xf4fbff, { roughness: 0.6 }), 90); foamW.frustumCulled = false; scene.add(foamW);
  // S10 brushwood mattress, tug, workers, stones
  const matG = new THREE.Group(); scene.add(matG); brushMat(kit, matG, 44, 30);
  const matWorkers = []; for (let k = 0; k < 9; k++) matWorkers.push(kit.person(matG, [-16 + (k % 5) * 8, 0.45, k < 5 ? -6 : 7], 1.15));
  const matTug = tug(kit, scene, 0xe86a5c);
  const towRope = movRod(scene, kit.mat(0x3a3f47), 0.15);
  const stones = []; for (let k = 0; k < 60; k++) { const s = kit.box(matG, [1.6 + hash2(k, 4), 1.1, 1.5 + hash2(k, 5)], [0x6b6f75, 0x8e959c, 0x5d6066][k % 3], [0, 0, 0]); stones.push({ m: s, x: (hash2(k, 1) - 0.5) * 40, z: (hash2(k, 2) - 0.5) * 26, t: hash2(k, 3) }); }
  const stoneBarge = new THREE.Group(); scene.add(stoneBarge);
  kit.box(stoneBarge, [24, 3, 9], 0x55606a, [0, -2.2, 0]); for (let k = 0; k < 14; k++) kit.box(stoneBarge, [1.8, 1.2, 1.6], 0x8e959c, [-9 + (k % 7) * 3, 0.8 + Math.floor(k / 7) * 1.1, -2 + (k % 2) * 3]);
  kit.person(stoneBarge, [-2, 0.8, 3.3], 1.1); kit.person(stoneBarge, [5, 0.8, 3.3], 1.1);
  // S11-S13 current arrows through the gaps
  const arrowGeo = new THREE.ConeGeometry(2.6, 9, 3); arrowGeo.rotateX(Math.PI / 2); arrowGeo.scale(1.8, 0.3, 1.8);
  const arrowMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.35 });
  const gapArrows = [GA, GB].map(g => Array.from({ length: 40 }, (_, k) => { const m = new THREE.Mesh(arrowGeo, arrowMat); scene.add(m); return { m, g, fx: hash2(k, g), ph: hash2(k, g + 1) }; })).flat();
  const lakeArrows = Array.from({ length: 34 }, (_, k) => { const m = new THREE.Mesh(arrowGeo, arrowMat); scene.add(m); return { m, fx: hash2(k, 51), ph: hash2(k, 52) }; });
  // S13 crowd on the dam heads + final lumps
  const crowd13 = []; for (let k = 0; k < 70; k++) { const side = k % 2 ? 1 : -1; crowd13.push({ p: kit.person(scene, [GB + side * (22 + hash2(k, 11) * 45), 4.5, -24 + hash2(k, 12) * 32], 1.1), ph: hash2(k, 13) * 6 }); }
  const craneBarge = new THREE.Group(); craneBarge.position.set(GB + 6, 0, -70); scene.add(craneBarge);
  kit.box(craneBarge, [28, 3, 11], 0x3a4a5a, [0, -2.2, 0]); kit.box(craneBarge, [6, 6, 6], 0xf4f1ea, [-9, 0.8, 0]);
  const jib = movRod(craneBarge, kit.mat(0xf2b632), 0.6); setRod(jib, [2, 1, 0], [-4, 26, 50]);
  // S15 sluice jets
  const NJ = 500, jets = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.8, 1.4), kit.mat(0xf4fbff, { roughness: 0.5 }), NJ); jets.frustumCulled = false; scene.add(jets);
  const jS = Array.from({ length: NJ }, (_, k) => [hash2(k, 21), hash2(k, 22), hash2(k, 23)]);
  // S16 lake: jumping fish, sailboats
  const fishGeo = new THREE.IcosahedronGeometry(1, 1); fishGeo.scale(2.2, 0.8, 0.6);
  const mkFish = (col) => { const g = new THREE.Group(); scene.add(g); const b = new THREE.Mesh(fishGeo, kit.mat(col)); b.castShadow = true; g.add(b); const tl = kit.box(g, [0.2, 1.6, 1.2], col, [-2.4, -0.8, 0]); tl.rotation.y = Math.PI / 2; return g; };
  const jumpers = Array.from({ length: 12 }, (_, k) => ({ m: mkFish(k % 2 ? 0xf08a3a : 0xc9d3dc), x: -290 + hash2(k, 31) * 160, z: 158 + hash2(k, 32) * 30, ph: hash2(k, 33) * 3, dir: hash2(k, 34) * 6 }));
  const nearBoat = sailboat(kit, scene, 0xe86a5c);
  const boats = Array.from({ length: 9 }, (_, k) => ({ g: sailboat(kit, scene, [0xffffff, 0xe86a5c, 0xf2c14e][k % 3]), x0: -420 + k * 95, z: 200 + (k % 4) * 45, v: (k % 2 ? 1 : -1) * (5 + k % 3) }));

  // ---------------- polder ----------------
  const polder = new THREE.Group(); scene.add(polder);
  const pBase = new THREE.Mesh(new THREE.CircleGeometry(PR - 1, 48), kit.mat(0x8fba6b)); pBase.rotation.x = -Math.PI / 2; pBase.position.set(PC.x, -1.0, PC.z); pBase.receiveShadow = true; polder.add(pBase);
  const fieldC = [0xe8c85a, 0x9fc477, 0xc3d28c, 0xb59a6a, 0x7fb35a, 0xd9534f, 0xf2c14e];
  const fields = [];
  for (let i = -6; i <= 6; i++) for (let j = -13; j <= 13; j++) {
    const x = PC.x + i * 22, z = PC.z + j * 10.6; if (Math.hypot(x - PC.x, z - PC.z) > PR - 14) continue;
    const m = kit.box(polder, [20.5, 0.35, 9.4], fieldC[Math.floor(hash2(i + 20, j + 40) * fieldC.length)], [x, -0.95, z]); fields.push({ m, d: Math.hypot(x - PC.x, z - PC.z) });
  }
  const pDike = []; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, m = kit.box(polder, [14, 4.2, 6], 0x86b964, [PC.x + Math.cos(a) * PR, -1.5, PC.z + Math.sin(a) * PR]); m.rotation.y = -a + Math.PI / 2; pDike.push(m); }
  const farms = [];
  for (let k = 0; k < 14; k++) { const a = hash2(k, 61) * 6.28, r = 20 + hash2(k, 62) * (PR - 45); if (Math.hypot(Math.cos(a) * r - 22, Math.sin(a) * r) < 60 || farms.length >= 10) continue; const g = new THREE.Group(); g.position.set(PC.x + Math.cos(a) * r, -0.8, PC.z + Math.sin(a) * r); polder.add(g); house(kit, g, [0, 0, 0], 9, 7, 4, a, 0xa04a3a); kit.box(g, [10, 5, 8], 0xd8cfbe, [9, 0, 2]); for (let q = 0; q < 4; q++) kit.tree(g, [-6 + q * 3, 0, -7], 1.4); farms.push({ g, d: r }); }
  const tractors = [];
  for (let k = 0; k < 6; k++) { const g = new THREE.Group(); polder.add(g); kit.box(g, [3.2, 1.6, 2], 0xe86a5c, [0, 0.6, 0]); kit.box(g, [1.6, 1.6, 1.8], 0x2d3a46, [-0.6, 2.2, 0]); kit.box(g, [1.2, 1.2, 2.4], 0x222222, [-1, 0.3, 0]); tractors.push({ g, z: PC.z - 60 + k * 21, x0: hash2(k, 71) * 200, v: (k % 2 ? 1 : -1) * 6 }); }
  const pMill = windmill(kit, polder, [PC.x + PR + 2, 2.6, PC.z - 10], 1.3, -Math.PI / 2);
  // Gus's wheat field with stalks, claim flags, farmer
  const GF = { x: PC.x + 22, z: PC.z + 0 };
  const bale = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 14), kit.mat(0xd9b45a)); bale.rotation.x = Math.PI / 2; bale.position.set(GF.x, -0.8 + 1.1, GF.z); bale.castShadow = true; polder.add(bale);
  const NST = 520, stalks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 1.3, 0.18), kit.mat(0xe2b949), NST); stalks.frustumCulled = false; polder.add(stalks);
  const stS = Array.from({ length: NST }, (_, k) => [(hash2(k, 81) - 0.5) * 20, (hash2(k, 82) - 0.5) * 9, hash2(k, 83) * 6]).map(([x, z, p]) => Math.hypot(x, z) < 2.2 ? [x + Math.sign(x || 1) * 2.6, z, p] : [x, z, p]);
  const flags = [[-22, -10.6], [0, -21.2], [22, 10.6], [-22, 10.6], [44, 0], [0, 21.2], [44, -21.2]].map(([dx, dz], k) => {
    const g = new THREE.Group(); g.position.set(GF.x + dx, -0.8, GF.z + dz); polder.add(g);
    kit.box(g, [0.25, 6, 0.25], 0xf4f1ea, [0, 0, 0]); kit.box(g, [3.2, 2, 0.15], 0xe8402f, [1.6, 3.8, 0]); return g;
  });
  const farmer = new THREE.Group(); polder.add(farmer); kit.box(farmer, [3.6, 1.8, 2.2], 0x4f8fd6, [0, 0.6, 0]); kit.box(farmer, [1.8, 1.8, 2], 0x2d3a46, [-0.7, 2.4, 0]); kit.box(farmer, [1.3, 1.3, 2.6], 0x222222, [-1.1, 0.3, 0]); kit.person(farmer, [-0.7, 2.0, 0], 1.0);

  // ---------------- Gus + overlays ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const bMine = kit.bubble(scene, 'ALL MINE!', [0, 0, 0], 2.4); bMine.visible = false;
  const bShoo = kit.bubble(scene, 'Shoo!', [0, 0, 0], 2.4); bShoo.visible = false;
  const bAgain = kit.bubble(scene, 'Not again!', [0, 0, 0], 9); bAgain.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); bNext.visible = false;
  const hud = [];
  const H = (text, t0, t1, sy = 0.64, frac = 0.085, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ spr: s, t0, t1, sx: 0, sy, frac }); return s; };
  H('HUNDREDS OF KM', T0(3) + 0.3, T0(3) + 2.9);
  H('ONE DAM', T0(4) + 1.4, T0(5));
  H('32 KM LONG', tW32 - 0.05, tW90 - 0.05);
  H('90 M WIDE', tW90 - 0.05, tW7 - 0.05);
  H('7.25 M HIGH', tW7 - 0.05, T0(6));
  H('SAND WASHES AWAY', T0(6) + 0.8, T0(7));
  H('BOULDER CLAY', T0(8) + 0.5, T0(9));
  H('SCOUR!', T0(9) + 0.9, T0(10), 0.64, 0.1, { color: '#ff5a3c', stroke: '#ffffff' });
  H('BRUSHWOOD MAT', T0(10) + 0.4, T0(11));
  const fasterL = H('FASTER!', T0(12) + 1.6, T0(13), 0.64, 0.1, { color: '#ff5a3c', stroke: '#ffffff' });
  H('28 MAY 1932', tW28 - 0.05, tYear - 0.05);
  H('1933: OPEN ROAD', tYear - 0.05, T0(14));
  H('25 SLUICES', tW25 - 0.05, T0(16));
  H('IJSSELMEER', T0(16) + D(16) * 0.62, T0(17));
  H('NEW LAND', T0(17) + 1.2, T0(18));
  H('75,000 BLOCKS', tW75 - 0.05, TL);
  H('FISH RIVER', TL + 0.5, T0(20));
  H('AFSLUITDIJK', T0(20) + 0.5, T0(21), 0.66, 0.12);
  H('THE NETHERLANDS · 1932', T0(20) + 1.0, T0(21), -0.66, 0.065);

  // ---------------- timeline ----------------
  const o3 = new THREE.Object3D();
  on(t => {
    curT = t;
    st.storm = t < T0(1) ? 1 : t < T0(4) ? 0.35 : 0;
    st.closed = prog(t, tClose, 1.5);
    st.fierce = t >= T0(11) && t < tClose + 0.5 ? prog(t, T0(11), 1.0) : 0;
    st.tide = t >= T0(14) && t < T0(16) ? 1.3 * prog(t, T0(14), 1.4) : 0;
    st.fresh = prog(t, T0(16) + 0.2, D(16) * 0.75);
    st.drain = t >= T0(17) ? prog(t, T0(17) + 0.4, 1.8) : 0;
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    const aerial = (t >= T0(3) + 0.0 && t < T0(5)) || (t >= T0(17) && t < T0(18));
    scene.fog.near = aerial ? 900 : 260; scene.fog.far = aerial ? 3400 : 900;

    // coast dikes rise one after another (endless work)
    dikes.forEach((m, i) => {
      let h = 1 + 3.6 * prog(t, dikeRaiseT(i), 0.45, ease.back);
      if ((i === vB.i || i === vB.i + 1) && t >= T0(3) + 2.4) h = lerp(h, 0.2, prog(t, T0(3) + 2.4, 0.4));
      if ((i === vH.i || i === vH.i - 1) && t < T0(1)) h = 0.5;
      m.scale.y = h;
    });
    const tk = prog(t, T0(3) + 0.1, D(3) * 0.55, ease.inOut);
    trace.forEach((m, i) => (m.visible = t >= T0(3) && t < T0(3) + D(3) * 0.62 && i / (N - 1) < tk));
    { const f = DIKE_I0 + (t - T0(1)) / DIKE_DT;
      dWorkers.forEach(w => { const q = clamp(f + w.off, 0, N - 2), i0 = Math.floor(q), fr = q - i0, a = coast[i0], b = coast[i0 + 1];
        w.g.visible = t >= T0(1) && t < T0(3); const dh = 1.5 + dikes[i0].scale.y, sd = 3 + (w.side - 8) * 0.6; w.g.position.set(lerp(a.x, b.x, fr) + a.n.x * sd, dh + Math.abs(Math.sin(t * 8 + w.ph)) * 0.25, lerp(a.z, b.z, fr) + a.n.y * sd); w.g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x) + Math.sin(t * 3 + w.ph) * 0.4; }); }
    villages.forEach((v, n) => (v.mill.sails.rotation.z = t * (1.4 + st.storm * 2) + n));
    // hook: spray over the dike, flood, runners, boat
    const sprayOn = t < T0(1) ? 1 : (t >= T0(3) + 2.4 && t < T0(4)) ? 1 : 0;
    const vS = t < T0(1) ? vH : vB;
    spS.forEach(([a, b, c], k) => {
      const s = (t * (0.9 + b * 0.6) + a) % 1, off = (c - 0.5) * 70;
      const x = vS.c.x - vS.c.n.x * 10 + vS.tg.x * off + vS.c.n.x * s * 34, z = vS.c.z - vS.c.n.y * 10 + vS.tg.y * off + vS.c.n.y * s * 34;
      o3.position.set(x, 0.5 + (8 + 6 * b) * Math.sin(s * Math.PI), z); o3.rotation.set(s * 5, c * 3, 0); o3.scale.setScalar(sprayOn ? (0.6 + a) * (1 - s * 0.6) : 0.001); o3.updateMatrix(); spray.setMatrixAt(k, o3.matrix);
    });
    spray.instanceMatrix.needsUpdate = true; spray.visible = !!sprayOn;
    floodH.visible = t < T0(1); floodH.scale.set(1, 1, Math.max(0.01, prog(t, 0.2, 3.6, ease.out)));
    floodB.visible = t >= T0(3) + 2.5 && t < T0(4); floodB.scale.set(1, 1, Math.max(0.01, prog(t, T0(3) + 2.5, 1.6, ease.out)));
    runners.forEach(r => { const d = r.d0 + 8 + t * r.v; r.p.visible = t < T0(1); r.p.position.set(vH.c.x + vH.c.n.x * d + vH.tg.x * r.s, 1.5 + Math.abs(Math.sin(t * 9 + r.s)) * 0.3, vH.c.z + vH.c.n.y * d + vH.tg.y * r.s); });
    { const bx = vH.c.x - vH.c.n.x * 42 + vH.tg.x * 22, bz = vH.c.z - vH.c.n.y * 42 + vH.tg.y * 22; boat.visible = t < T0(1); boat.position.set(bx, waves(bx, bz, t) * 0.9, bz); boat.rotation.set(Math.sin(t * 2.1) * 0.18, Math.atan2(vH.tg.x, vH.tg.y), Math.sin(t * 2.7) * 0.22); }

    // dam segments
    const concept = t >= T0(4) && t < T0(6), done = t >= tFin;
    segs.forEach((s, i) => {
      let k;
      if (t < T0(4)) k = 0;
      else if (concept) k = prog(t, T0(4) + 0.5 + (s.xc + DX) / (2 * DX) * 2.0, 0.6, ease.out);
      else k = Math.min(clamp((Math.abs(s.xc - GA) - gapW(GA, t) + 5) / SEG), clamp((Math.abs(s.xc - GB) - gapW(GB, t) + 5) / SEG));
      s.m.visible = k > 0.002; s.m.scale.y = Math.max(0.002, k);
      s.m.material = concept || done ? matDone : matClay;
      s.m.position.y = -6; s.m.rotation.z = 0;
      if (i === headSagI && t >= T0(9) && t < T0(10)) { const q = prog(t, T0(9) + 0.6, 1.8); s.m.position.y = -6 - 3.2 * q; s.m.rotation.z = -0.06 * q + Math.sin(t * 7) * 0.008 * q; }
    });
    posts.visible = concept || done;
    road.visible = concept || done; road.scale.x = concept ? 1 : Math.max(0.01, prog(t, tFin, 0.9, ease.out));
    cars.forEach(o => { const x = -DX + (((o.x0 + o.v * t) % (2 * DX)) + 2 * DX) % (2 * DX); o.c.visible = t >= tFin + 0.5; o.c.position.set(x, 4.75, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; });
    monu.visible = t >= tFin; if (monu.visible) kit.popScale(monu, prog(t, tFin + 0.3, 0.6, ease.back));
    sluices.forEach((sl, n) => {
      sl.g.visible = (concept && t >= T0(4) + 1.2) || done;
      const lift = n === 0 ? prog(t, T0(15) + 0.6, 1.0) * (1 - prog(t, T0(16) + 1.0, 1.0)) : 0;
      sl.gates.forEach((g, k) => (g.position.y = -2 + 4.6 * lift + 7.4 * lift * 0 + Math.sin(t * 3 + k) * 0.05 + 3.4 * lift));
    });
    setBlocks(t);

    // S6 sand washing away
    sand.visible = t >= T0(6) && t < T0(8); sand.scale.x = Math.max(0.02, 1 - 0.85 * prog(t, T0(6) + 0.3, D(6) + 0.4, ease.inOut));
    grS.forEach(([a, b, c], k) => {
      const s = (t * (0.35 + b * 0.3) + a) % 1, x0 = GA + W0 - 34 * sand.scale.x * c;
      o3.position.set(x0 - s * 6, 1.5 + 6 * b * (1 - s) - s * 4, -30 + c * 60 * 0 + (b - 0.5) * 50 + s * 70); o3.rotation.set(s * 6, a * 6, 0);
      o3.scale.setScalar(sand.visible ? 1 - s * 0.5 : 0.001); o3.updateMatrix(); grains.setMatrixAt(k, o3.matrix);
    });
    grains.instanceMatrix.needsUpdate = true; grains.visible = sand.visible;

    // S7-S8 dredger
    const drOn = t >= T0(7) && t < T0(9);
    [dredger, barge1, dumpBarge].forEach(g => (g.visible = drOn));
    dredger.position.y = Math.sin(t * 1.6) * 0.25; dredger.rotation.z = Math.sin(t * 1.3) * 0.015;
    barge1.position.y = Math.sin(t * 1.4 + 1) * 0.3; dumpBarge.position.y = Math.sin(t * 1.5 + 2) * 0.3;
    buckets.forEach((b, k) => { const [x, y] = bucketAt(((t * 0.2) + k / buckets.length) % 1); b.position.set(x, y, 0); b.rotation.z = Math.atan2(26, -28); });
    bargePile.scale.y = 0.2 + 2.6 * prog(t, T0(7), D(7) + D(8)); bargePile.position.y = 1 + bargePile.scale.y * 0.3;
    lumps.forEach((m, k) => {
      const s = (t * 0.9 + k / NLU) % 1; m.visible = drOn && t > T0(7) + 0.2;
      if (k < NLU / 2) { m.position.set(DRX + ladTop[0] - 2 + Math.sin(k) * 1.5, ladTop[1] - s * 17, DRZ + 8 + s * 6); }      // from the top tumbler into the barge
      else { const dx = (hash2(k, 90) - 0.5) * 20; m.position.set(dumpBarge.position.x + dx, -1 - s * 6, -58 + 3 * Math.sin(k)); }   // dumped at the head
      m.rotation.set(s * 7, k, s * 4); m.scale.setScalar(0.9 + (k % 3) * 0.3);
    });
    mound.visible = drOn; const mk = prog(t, T0(8) + 0.4, D(8)); mound.scale.set(10 + 6 * mk, 1 + 7 * mk, 14); mound.position.y = 0.5 + mk * 1.5;
    crewD.forEach((p, k) => (p.rotation.y = Math.sin(t * 2 + k) * 0.6));

    // S9 scour whirlpool
    const wOn = t >= T0(9) && t < T0(10);
    whirl.visible = wOn; foamW.visible = wOn;
    if (wOn) {
      for (let k = 0; k < NWP; k++) {
        const f = hash2(k, 41), r = 2 + 16 * f, a = t * (5.0 - 3.0 * f) + hash2(k, 42) * 6.28;
        o3.position.set(WPX + Math.cos(a) * r, -0.3 - (1 - f) * 3 + Math.sin(t * 3 + k) * 0.4 + 1.2 * hash2(k, 43), WPZ + Math.sin(a) * r);
        o3.rotation.set(a, a * 2, 0); o3.scale.setScalar(0.6 + hash2(k, 44)); o3.updateMatrix(); whirl.setMatrixAt(k, o3.matrix);
      }
      for (let k = 0; k < 90; k++) {
        const r = 4 + (k % 6) * 3.2, a = t * (2.8 - (k % 6) * 0.3) + k * 0.7;
        o3.position.set(WPX + Math.cos(a) * r, level(WPX, WPZ, t) + 0.35 + Math.sin(a * 3) * 0.15, WPZ + Math.sin(a) * r); o3.rotation.set(0, -a, 0); o3.scale.setScalar(1); o3.updateMatrix(); foamW.setMatrixAt(k, o3.matrix);
      }
      whirl.instanceMatrix.needsUpdate = true; foamW.instanceMatrix.needsUpdate = true;
    }

    // S10 mats
    const mOn = t >= T0(10) && t < T0(12);
    matG.visible = mOn; matTug.visible = mOn; towRope.visible = mOn; stoneBarge.visible = mOn;
    if (mOn) {
      const tow = prog(t, T0(10) - 0.2, D(10) * 0.42, ease.out), sink = prog(t, T0(10) + D(10) * 0.75, 1.2, ease.in);
      const mz = lerp(-150, -52, tow), mx = GB - 30;
      matG.position.set(mx, 0.25 + Math.sin(t * 1.8) * 0.15 - 3.6 * sink, mz); matG.rotation.set(Math.sin(t * 1.3) * 0.02, 0, Math.sin(t * 1.1) * 0.02);
      const tx = mx + 4, tz = mz - 34 - (1 - tow) * 4; matTug.position.set(tx, Math.sin(t * 2) * 0.2, tz); matTug.rotation.y = Math.PI / 2;
      setRod(towRope, [tx, 1, tz + 5], [mx, 0.8, mz - 15]); towRope.visible = tow < 0.98;
      stoneBarge.position.set(mx + 32, Math.sin(t * 1.6) * 0.2, mz + 2); stoneBarge.rotation.y = Math.PI / 2;
      matWorkers.forEach((p, k) => { p.visible = sink < 0.4; p.position.y = 0.45 + Math.abs(Math.sin(t * 6 + k)) * 0.2; p.rotation.y = Math.sin(t * 2 + k); });
      stones.forEach(s => { const t0 = T0(10) + D(10) * (0.38 + 0.36 * s.t), f = prog(t, t0, 0.45, ease.in); s.m.visible = t >= t0; s.m.position.set(s.x + 32 * (1 - f), 0.5 + 10 * Math.sin((1 - f) * Math.PI * 0.5) * (1 - f) + 2 * (1 - f), s.z * (0.4 + 0.6 * f)); });
    }

    // S11-S13 current arrows
    gapArrows.forEach(a => {
      const w = gapW(a.g, t), on2 = t >= T0(11) && t < tClose + 0.2 && w > 3;
      a.m.visible = on2; if (!on2) return;
      const v = 14 + 900 / (w + 8), s = (t * v / 300 + a.ph) % 1, z = -150 + s * 300, x = a.g + (a.fx - 0.5) * 2 * (w - 3) * (1 - 0.6 * Math.exp(-Math.pow(z / 60, 2)) * (1 - w / W0) * 0);
      a.m.position.set(x, waves(x, z, t) + 0.8, z); a.m.rotation.y = 0;
      const sc = 1 + 1.2 * (1 - w / W0); a.m.scale.set(sc, 1, sc);
    });
    lakeArrows.forEach(a => {
      const on2 = t >= T0(14) && t < T0(16); a.m.visible = on2; if (!on2) return;
      const s = (t * 0.22 + a.ph) % 1, z = 190 - s * 120, x = SLW + (a.fx - 0.5) * 120 * (0.4 + s * 0.6) * (1 - s * 0.5);
      a.m.position.set(x, waves(x, z, t) + 0.7, z); a.m.rotation.y = Math.PI;
    });
    // S13 crowd + final lumps
    crowd13.forEach((c, k) => { c.p.visible = t >= T0(13) && t < tYear + 0.2; const j = t > tClose ? Math.abs(Math.sin(t * 8 + c.ph)) * 0.9 : Math.abs(Math.sin(t * 3 + c.ph)) * 0.1; c.p.position.y = 4.5 + j; });
    craneBarge.visible = t >= T0(13) && t < tYear; craneBarge.position.y = Math.sin(t * 1.5) * 0.25;
    if (t >= T0(13) && t < tClose + 0.3) lumps.forEach((m, k) => { const s = (t * 1.1 + k / NLU) % 1; m.visible = true; m.position.set(GB + (hash2(k, 95) - 0.5) * 14, 26 - s * 30, -20 + (hash2(k, 96) - 0.5) * 30); m.rotation.set(s * 6, k, 0); m.scale.setScalar(1.2 + (k % 3) * 0.4); });

    // S15 jets
    const jOn = t >= T0(15) + 0.9 && t < T0(16) + 0.6;
    jets.visible = jOn;
    if (jOn) {
      const jk = prog(t, T0(15) + 0.9, 0.8);
      jS.forEach(([a, b, c], k) => {
        const s = (t * (0.7 + b * 0.5) + a) % 1, gx = SLW - 36 + (k % 5) * 18;
        const z = -61 - s * 85 * jk, x = gx + (c - 0.5) * (4 + s * 22);
        o3.position.set(x, level(x, z, t) + 0.4 + 2.6 * Math.sin(Math.min(1, s * 3) * Math.PI * 0.5) * (1 - s), z); o3.rotation.set(s * 4, c * 3, 0);
        o3.scale.setScalar((0.7 + c) * (1 - s * 0.7)); o3.updateMatrix(); jets.setMatrixAt(k, o3.matrix);
      });
      jets.instanceMatrix.needsUpdate = true;
    }
    // S16 lake life
    jumpers.forEach(j => {
      const on2 = t >= T0(16) && t < T0(17); j.m.visible = false; if (!on2) return;
      const per = 1.6, s = ((t - T0(16)) / per + j.ph) % 1.6; if (s > 1) return;
      j.m.visible = true; const r = 7 * s;
      j.m.position.set(j.x + Math.cos(j.dir) * r, -0.8 + 6 * Math.sin(s * Math.PI), j.z + Math.sin(j.dir) * r); j.m.rotation.set(0, -j.dir, (0.5 - s) * 2.2);
    });
    nearBoat.visible = t >= T0(16) && t < T0(17); { const x = -330 + (t - T0(16)) * 30, z = 172; nearBoat.position.set(x, waves(x, z, t) * 0.8, z); nearBoat.rotation.set(Math.sin(t * 1.7) * 0.08, 0, Math.sin(t * 1.3) * 0.12); }
    boats.forEach(b => { const x = -520 + (((b.x0 + 420 + b.v * t) % 640) + 640) % 640; b.g.visible = t >= T0(14); b.g.position.set(x, waves(x, b.z, t) * 0.8, b.z); b.g.rotation.set(Math.sin(t * 1.7 + b.z) * 0.08, b.v > 0 ? 0 : Math.PI, Math.sin(t * 1.3 + b.x0) * 0.1); });

    // S17-S18 polder
    polder.visible = t >= T0(17);
    if (polder.visible) {
      pDike.forEach((m, k) => { m.scale.y = Math.max(0.02, prog(t, T0(17) + k * 0.006, 0.4, ease.back)); });
      pBase.visible = st.drain > 0.35;
      fields.forEach(f => { const k = prog(t, T0(17) + 1.1 + (f.d / PR) * 1.2, 0.35, ease.back); f.m.visible = k > 0.01; f.m.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
      farms.forEach(f => kit.popScale(f.g, prog(t, T0(17) + 1.6 + (f.d / PR), 0.4, ease.back)));
      tractors.forEach(tr => { const x = PC.x - 100 + (((tr.x0 + tr.v * t) % 200) + 200) % 200; tr.g.visible = t >= T0(17) + 2.0 && Math.hypot(x - PC.x, tr.z - PC.z) < PR - 16; tr.g.position.set(x, -0.8, tr.z); tr.g.rotation.y = tr.v > 0 ? 0 : Math.PI; });
      pMill.sails.rotation.z = t * 1.6;
      stalks.visible = t >= T0(17) + 1.6;
      stS.forEach(([dx, dz, ph], k) => { o3.position.set(GF.x + dx, -0.3, GF.z + dz); o3.rotation.set(Math.sin(t * 2.2 + ph + dx * 0.2) * 0.18, 0, Math.sin(t * 2.6 + ph) * 0.18); o3.scale.setScalar(1); o3.updateMatrix(); stalks.setMatrixAt(k, o3.matrix); });
      stalks.instanceMatrix.needsUpdate = true;
      flags.forEach((g, k) => { const k2 = prog(t, T0(18) + 1.9 + k * 0.17, 0.35, ease.back); g.visible = t >= T0(18) + 1.9 + k * 0.17; if (g.visible) { kit.popScale(g, k2); g.children[1].rotation.y = Math.sin(t * 5 + k) * 0.3; } });
      const fx = GF.x - 40 + ((t - T0(18)) * 5), fz = GF.z - 10.6 * 1.5;
      farmer.visible = t >= T0(18); farmer.position.set(Math.min(fx, GF.x - 14), -0.8 + Math.abs(Math.sin(t * 9)) * 0.08, fz); farmer.rotation.y = 0;
    }

    // Gus
    let gOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gOn = true; const k = prog(t, T0(18) - 0.1, 1.25, ease.out), landed = k > 0.98;
      gus.position.set(lerp(GF.x - 34, GF.x, k), lerp(14, 1.4, k), lerp(GF.z - 24, GF.z, k)); gus.rotation.set(0, lerp(-0.6, 2.0, prog(t, T0(18) + 1.0, 0.4)), landed ? 0.35 * Math.max(0, Math.sin(t * 11)) : 0);
      gus.userData.flap(t, !landed);
    } else if (t >= T0(21) - 0.1) {
      gOn = true; const k = prog(t, T0(21) - 0.1, 1.3, ease.out), landed = k > 0.98;
      gus.position.set(lerp(GB - 30, GB, k), lerp(MTOP + 18, MTOP, k), lerp(-30, 18, k)); gus.rotation.set(0, lerp(-1.0, 2.2, prog(t, T0(21) + 1.0, 0.4)) + (landed ? Math.sin(t * 2) * 0.15 : 0), 0); gus.userData.flap(t, !landed);
    }
    gus.visible = gOn;
    bMine.visible = t >= T0(18) + 1.3 && t < T0(18) + 2.9; if (bMine.visible) { bMine.position.set(gus.position.x + 0.8, gus.position.y + 2.6, gus.position.z); kit.popScale(bMine, prog(t, T0(18) + 1.3, 0.4, ease.back)); }
    bShoo.visible = t >= T0(18) + 3.0 && t < T0(19); if (bShoo.visible) { bShoo.position.set(farmer.position.x - 0.6, 4.6, farmer.position.z); kit.popScale(bShoo, prog(t, T0(18) + 3.0, 0.4, ease.back)); }
    bAgain.visible = t >= T0(3) + 3.0 && t < T0(4); if (bAgain.visible) { const c = vB.c; bAgain.position.set(c.x + c.n.x * 30, 18, c.z + c.n.y * 30); kit.popScale(bAgain, prog(t, T0(3) + 3.0, 0.4, ease.back)); }
    bNext.visible = t >= T0(21) + 1.1; if (bNext.visible) { bNext.position.set(GB + 0.6, MTOP + 2.6, 18); kit.popScale(bNext, prog(t, T0(21) + 1.1, 0.4, ease.back)); }

    // fish river
    fishIsland.visible = t >= TL - 0.3;
    const dig = prog(t, TL, D(19) * 0.4, ease.inOut);
    ribbon.forEach((m, k) => { m.visible = k / 48 < dig || t > T0(20); });
    fishes.forEach((f, k) => { const s = ((t - TL) * 0.09 + k / 16) % 1; f.visible = t >= TL + 0.6 && s < Math.max(dig, t > T0(20) ? 1 : 0); if (!f.visible) return; const [x, z, a] = pathAt(s); f.position.set(x + Math.sin(t * 6 + k) * 1.2, 1.55 + Math.abs(Math.sin(t * 4 + k)) * 0.3, z); f.rotation.y = -a; });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const V3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const cP = (c, d, s, y) => [c.x + c.n.x * d + (s ? -c.n.y * s : 0), y, c.z + c.n.y * d + (s ? c.n.x * s : 0)];
  // S0 hook: storm, skimming the waves into the village dike
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u), c = vH.c;
    const pos = cP(c, lerp(-75, -16, k), lerp(-26, 6, k), 0); pos[1] = lerp(2.6, 6.5, k) + Math.sin(t * 2.3) * 0.5;
    return { pos, look: cP(c, lerp(10, 40, k), lerp(-4, 8, k), lerp(3.5, 3, k)) };
  });
  // S1-S2 track the rising dike front along the coast
  dir.follow(T0(1), (t, u) => {
    const f = clamp(DIKE_I0 + (t - T0(1)) / DIKE_DT, 0, N - 2), i0 = Math.floor(f), fr = f - i0;
    const a = coast[i0], b = coast[i0 + 1], px = lerp(a.x, b.x, fr), pz = lerp(a.z, b.z, fr), n = a.n;
    const back = coast[Math.max(0, i0 - 3)];
    return { pos: [back.x - n.x * 20, 8 - u * 1.5, back.z - n.y * 20], look: [px + n.x * 6, 3, pz + n.y * 6] };
  });
  // S3 high over the long coast, then dive to the breach
  dir.follow(T0(3), (t, u) => {
    const k = ease.inOut(clamp((u - 0.42) / 0.5)), c = vB.c;
    const A = [lerp(-640, -260, u), lerp(900, 760, u), lerp(-300, -120, u)], LA = [lerp(-160, 140, u), 0, 560];
    const B = cP(c, -60, 14, 18), LB = cP(c, 22, 0, 4);
    return { pos: V3(A, B, k), look: V3(LA, LB, k) };
  });
  // S4 from the sea: a line across the mouth, the dam rises
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); const x = lerp(-780, -230, k); return { pos: [x, lerp(34, 20, k), lerp(-150, -108, k)], look: [x + 170, 0, 5] }; });
  // S5 low and fast along the seaward slope
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u), x = lerp(-700, -240, k); return { pos: [x, 7.5 + Math.sin(t * 1.7) * 0.3, -90], look: [x + 60, 4.5, -38] }; });
  // S6 sand head washing away
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); const a = lerp(-2.4, -1.2, k); return { pos: [-196 + Math.cos(a) * 44, lerp(9, 4.5, k), Math.sin(a) * 44 - 6], look: [-194, 1, -4] }; });
  // S7-S8 dredger buckets, then pull out to the clay head
  dir.follow(T0(7), (t, u) => {
    const k = ease.inOut(clamp((t - T0(8)) / D(8)));
    const A = [DRX + 46 - u * 14, lerp(4, 9, u), DRZ - 20 + u * 10], LA = [DRX + 22, 5, DRZ];
    const B = [DRX + 62, 30, -212], LB = [DRX + 2, 0, -75];
    return { pos: V3(A, B, k), look: V3(LA, LB, k) };
  });
  // S9 scour at the head
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.4, -1.9, k), r = lerp(40, 26, k); return { pos: [WPX + Math.cos(a) * r, lerp(14, 8, k), WPZ + Math.sin(a) * r], look: [WPX - 4, 0, WPZ + 6] }; });
  // S10 brushwood mat being towed in and sunk
  dir.follow(T0(10), (t, u) => {
    const tow = prog(t, T0(10) - 0.2, D(10) * 0.42, ease.out), mz = lerp(-150, -52, tow), mx = GB - 30;
    const a = lerp(-2.0, -0.9, ease.cruise(u)), r = lerp(46, 34, u); return { pos: [mx + Math.cos(a) * r, lerp(8, 13, u), mz + Math.sin(a) * r], look: [mx + 2, 0, mz + 2] };
  });
  // S11-S12 above the two gaps, current speeds up
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); const x = lerp(-360, 250, k); return { pos: [x, lerp(75, 55, k), -165], look: [x + 45, 0, 5] }; });
  // S13 closing the final gap, then the road opens
  dir.follow(T0(13), (t, u) => {
    const k = ease.inOut(clamp((t - tYear + 0.4) / 2.2));
    const A = [GB + 70 - u * 40, 26 - u * 8, -122 + u * 30], LA = [GB, 2, -14];
    const B = [GB - 70 + u * 14, 7.4, 1.5], LB = [GB + 40, 5.6, -6];
    return { pos: V3(A, B, k), look: V3(LA, LB, k) };
  });
  // S14-S15 lake side over the dam to the sluice jets
  dir.follow(T0(14), (t, u) => {
    const k = ease.inOut(clamp((t - T0(15) - 0.2) / (D(15) * 0.75)));
    const A = [SLW + 120 - u * 90, 5, 175 - u * 75], LA = [SLW - 10, 3, 40];
    const B = [SLW + 70, 14, -150], LB = [SLW - 5, 1, -75];
    return { pos: V3(A, B, k), look: V3(LA, LB, k) };
  });
  // S16 low over the lake as it turns fresh
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-380, -110, k), 2.6 + Math.sin(t * 1.4) * 0.3, lerp(150, 140, k)], look: [lerp(-320, -40, k), 1.5, lerp(195, 200, k)] }; });
  // S17 polder drains
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-1.7, 0.9, k), r = lerp(205, 120, k); return { pos: [PC.x + Math.sin(a) * r, lerp(95, 42, k), PC.z - Math.cos(a) * r], look: [PC.x + 10, 0, PC.z] }; });
  // S18 Gus in the wheat
  dir.follow(T0(18), (t, u) => {
    const k = ease.inOut(clamp((u - 0.45) / 0.55));
    const A = [GF.x - 9 + u * 3, 2.6, GF.z - 8 + u * 2], LA = [GF.x, -0.4, GF.z];
    const B = [GF.x - 30, 16, GF.z - 40], LB = [GF.x + 8, -1, GF.z];
    return { pos: V3(A, B, k), look: V3(LA, LB, k) };
  });
  // S19 blocks along the seaward slope, then up over the dam to the fish river
  dir.follow(T0(19), (t, u) => {
    const k = ease.inOut(clamp((t - TL + 0.6) / 2.2));
    const x = lerp(blkX0 - 20, blkX0 + 90, ease.cruise(clamp((t - T0(19)) / (TL - T0(19)))));
    const A = [x, 4.2, -84], LA = [x + 50, 1.5, -58];
    const B = [SLE + 30 + (t - TL) * 5, 24, 64 + (t - TL) * 6], LB = [SLE + 85, 1, 128];
    return { pos: V3(A, B, k), look: V3(LA, LB, k) };
  });
  // S20-S21 golden-hour reveal along the dam, then Gus on the monument
  dir.follow(T0(20), (t, u) => {
    if (t < T0(21)) { const k = ease.cruise(clamp((t - T0(20)) / D(20))), x = lerp(-120, 60, k); return { pos: [x, lerp(3.4, 9, k), lerp(-100, -92, k)], look: [x + 110, lerp(5, 9, k), -18] }; }
    const k = ease.cruise(clamp((t - T0(21)) / (timing.duration - T0(21))));
    return { pos: [lerp(GB - 60, GB - 12, k), lerp(10, MTOP + 1.5, k), lerp(-70, 4, k)], look: [GB, lerp(MTOP - 8, MTOP - 2.6, k), 18] };
  });

  // per-frame camera-dependent work: water patch, foam, rain, sun, HUD labels
  const fwd = new THREE.Vector3();
  const NCAP = 484, caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.25, 1), kit.mat(0xf4fbff, { roughness: 0.6 }), NCAP); caps.frustumCulled = false; scene.add(caps);
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    st.camAmp = clamp(1 - (cam.position.y - 30) / 120, 0.12, 1);
    const hl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / hl, fz = fwd.z / hl;
    const ahead = clamp(cam.position.y * 1.2 + 120, 120, 260);
    patch.userData.update(t, cam.position.x + fx * ahead, cam.position.z + fz * ahead);
    far.userData.update(t);
    // whitecaps on a world-fixed 10 m grid just ahead of the camera
    const ax = Math.round((cam.position.x + fx * 45) / 7), az = Math.round((cam.position.z + fz * 45) / 7);
    let n = 0;
    for (let i = -11; i < 11; i++) for (let j = -11; j < 11; j++) {
      const ci = ax + i, cj = az + j, h1 = hash2(ci, cj), h2 = hash2(cj + 7, ci + 3);
      const x = ci * 7 + h1 * 7 + Math.sin(t * 0.5 + h2 * 6) * 2, z = cj * 7 + h2 * 7;
      const life = Math.sin(t * (1.6 + h1) + h2 * 9), sc = life > 0.1 ? (life - 0.1) * (0.7 + st.storm * 0.9) * (z > 0 ? 1 - 0.5 * st.closed : 1) * st.camAmp : 0.001;
      o3.position.set(x, level(x, z, t) + waves(x, z, t) + 0.12, z); o3.rotation.set(0, h1 * 6, 0); o3.scale.set(Math.max(0.001, sc * (1.2 + h1 * 1.8)), 1, Math.max(0.001, sc * (0.7 + h2))); o3.updateMatrix(); caps.setMatrixAt(n++, o3.matrix);
    }
    caps.instanceMatrix.needsUpdate = true;
    R.userData.update(t, cam.position, t < T0(1) ? 1 : 0);
    const lx = cam.position.x + fx * 60, lz = cam.position.z + fz * 60, g = prog(t, T0(20) - 0.2, 1.4);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      let k = prog(t, h.t0, 0.4, ease.back);
      if (h.spr === fasterL) k *= 1 + 0.12 * Math.sin(t * 14);
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, k);
    });
  });

  // punches on punchlines and numbers
  dir.punch([T0(2), T0(7), T0(11), T0(14), tW32, tW90, tW7, tW28, tYear, tW25, tW75, T0(18) + 1.3, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(18) + 1.3, type: 'pop' }, { t: T0(18) + 3.0, type: 'pop' }, { t: T0(3) + 3.0, type: 'pop' }, { t: T0(21) + 1.1, type: 'pop' });
  sfx.push({ t: tClose, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(10) + D(10) * 0.75, type: 'thud' }, { t: T0(9) + 0.6, type: 'ding' }, { t: tClose + 0.1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`afsluitdijk: ${segs.length} dam segments, ${blocks.length} blocks, ${fields.length} polder fields`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

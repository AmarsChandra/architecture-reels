// Nilometer of Rhoda Island (Cairo): how do you measure a river to predict the harvest?
// River skim, the yearly flood over the fields, a naive marked post in choppy water, the square stone pit dug ~13 m,
// a cutaway of the three inlet tunnels filling it calm and level with the river, the eight-sided column (19 cubits),
// stairs winding down the walls, the flood reading as a forecast (gauge: too low / too high / just right at ~16),
// Gus skipping a pebble out through a tunnel and across the Nile, the river now controlled (tunnels sealed, pit dry),
// the pointed roof, golden reveal, Gus on the river wall.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, waterTex, stoneTex, faceBox, palms } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, flood: 1, post: 2, chop: 3, dig: 4, tunnels: 5, column: 6, stairs: 7, reading: 8, low: 9, high: 10, right: 11, gag1: 12, gag2: 13, dry: 14, finale: 15, reveal: 16, follow: 17 };

  // ---------------- constants ----------------
  const G = 3;                       // island ground level by the pit
  const HW = 5, PB = -10;            // pit half width (10 m square), pit floor (13 m below ground)
  const ZB = -12;                    // river bank face (river is z < ZB)
  const CU = 0.54, CR = 0.42;        // cubit (m), column radius
  const CTOP = PB + 19 * CU;         // column top
  const FY = -1.6;                   // floodplain field level
  const TUN = [[-8, -7], [-5, -4], [-2.2, -1.2]], TX0 = -1.2;   // tunnel y bands, x from TX0 to 0
  const POST = V3(60, 0, -26);
  const NS = 44;                     // stair steps
  const wn = {};

  // ---------------- materials ----------------
  const stTex = stoneTex(5); const stoneMat = new THREE.MeshStandardMaterial({ map: stTex, roughness: 0.92 });
  const pitTex = stoneTex(8, [186, 164, 128]); const pitMat = new THREE.MeshStandardMaterial({ map: pitTex, roughness: 0.92 });
  const paveTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(77); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 206 + r() * 22; g.fillStyle = `rgb(${v},${v - 10},${v - 30})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(110,90,60,0.35)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  const paveMat = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 });
  const grassTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(31); g.fillStyle = '#a9b878'; g.fillRect(0, 0, w, h); for (let n = 0; n < 500; n++) { g.fillStyle = r() > 0.5 ? 'rgba(90,120,60,0.25)' : 'rgba(220,210,160,0.25)'; g.fillRect(r() * w, r() * h, 3 + r() * 5, 2 + r() * 4); } });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
  const cutTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,42,28,0.45)'; g.lineWidth = 4; for (let k = -h; k < w; k += 22) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); } });
  const cutMat = new THREE.MeshStandardMaterial({ map: cutTex, roughness: 1 });
  const soilTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(12); g.fillStyle = '#a7865c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(80,58,36,0.35)'; g.fillRect(0, y, w, 3); } for (let n = 0; n < 200; n++) { g.fillStyle = 'rgba(70,50,30,0.25)'; g.fillRect(r() * w, r() * h, 2, 2); } });
  const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, roughness: 1 });
  const rvTex = waterTex(3); rvTex.repeat.set(1, 1);
  const riverMat = new THREE.MeshStandardMaterial({ map: rvTex, color: 0xb6cfc8, roughness: 0.45, metalness: 0.1 });
  const pwTex = waterTex(9, '#55889a', 'rgba(215,236,240,0.14)', 'rgba(40,80,95,0.12)');
  const pitWaterMat = new THREE.MeshStandardMaterial({ map: pwTex, color: 0xc4dad6, roughness: 0.3, metalness: 0.1 });
  const volMat = new THREE.MeshStandardMaterial({ color: 0x5f9fb4, roughness: 0.4, transparent: true, opacity: 0.82 });
  const tunWaterMat = new THREE.MeshStandardMaterial({ color: 0x6fc0e0, emissive: 0x1f6a8a, emissiveIntensity: 0.6, roughness: 0.3 });

  // ---------------- island blocks (east group is hidden in the cutaway) ----------------
  const eastG = new THREE.Group(); scene.add(eastG);
  const topMats = top => [stoneMat, stoneMat, top, stoneMat, stoneMat, stoneMat];
  const pitFace = (side, top, cutX) => { const m = [side, side, top, side, side, side]; if (cutX) m[0] = cutMat; return m; };
  // west + interior
  faceBox(scene, [-60, -60, ZB, -HW, G, 160], [pitMat, stoneMat, paveMat, stoneMat, stoneMat, stoneMat]);
  // front-west slab with the three tunnels (x from TX0 to 0)
  const bandsY = [-60, -8, -7, -5, -4, -2.2, -1.2, G];
  for (let b = 0; b < bandsY.length - 1; b++) {
    const y0 = bandsY[b], y1 = bandsY[b + 1], isT = TUN.some(T => Math.abs(T[0] - y0) < 1e-6);
    const mats = [cutMat, pitMat, paveMat, stoneMat, pitMat, stoneMat];
    if (isT) faceBox(scene, [-HW, y0, ZB, TX0, y1, -HW], [pitMat, pitMat, paveMat, pitMat, pitMat, stoneMat]);
    else faceBox(scene, [-HW, y0, ZB, 0, y1, -HW], mats);
  }
  faceBox(scene, [-HW, -60, HW, 0, G, 160], [cutMat, pitMat, paveMat, stoneMat, stoneMat, pitMat]);
  const floorTex = stoneTex(14, [150, 132, 104]); const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95 });
  faceBox(scene, [-HW, -60, -HW, 0, PB, HW], [cutMat, stoneMat, floorMat, stoneMat, stoneMat, stoneMat]);
  // east pieces
  faceBox(eastG, [0, -60, ZB, HW, G, -HW], [stoneMat, stoneMat, paveMat, stoneMat, pitMat, stoneMat]);
  faceBox(eastG, [0, -60, HW, HW, G, 160], [stoneMat, stoneMat, paveMat, stoneMat, stoneMat, pitMat]);
  faceBox(eastG, [0, -60, -HW, HW, PB, HW], [stoneMat, stoneMat, floorMat, stoneMat, stoneMat, stoneMat]);
  faceBox(eastG, [HW, -60, ZB, 150, G, 160], [stoneMat, pitMat, paveMat, stoneMat, stoneMat, stoneMat]);
  // fields (low floodplain) and the rest of the island
  faceBox(scene, [150, -60, ZB, 280, FY, 80], [stoneMat, stoneMat, soilMat, stoneMat, stoneMat, stoneMat], 3, 3);
  faceBox(scene, [150, -60, 80, 280, G, 160], topMats(grassMat), 6, 6);
  faceBox(scene, [280, -60, ZB, 700, G, 160], topMats(grassMat), 6, 6);
  // grass over most of the interior (thin layer so the stone path near the pit stays paved)
  kit.box(scene, [44, 0.05, 140], 0xa9b878, [-38, G, 88]);
  kit.box(eastG, [128, 0.05, 140], 0xa9b878, [86, G, 88]);
  // pit fill (before digging)
  const fill = faceBox(scene, [-HW, PB, -HW, HW, G, HW], [pitMat, pitMat, new THREE.MeshStandardMaterial({ map: paveTex, color: 0xe8dcc0, roughness: 1 }), pitMat, pitMat, pitMat]);
  const fillGeoH = G - PB;
  // tunnel plugs: full (before the tunnels are revealed) and short seals (today)
  const fullPlugs = [], seals = [];
  TUN.forEach(T => {
    fullPlugs.push(faceBox(scene, [TX0, T[0], ZB, 0, T[1], -HW], [pitMat, pitMat, pitMat, pitMat, pitMat, stoneMat]));
    const s = faceBox(scene, [TX0 + 0.02, T[0] + 0.02, -HW - 1.0, -0.02, T[1] - 0.02, -HW], [pitMat, pitMat, pitMat, pitMat, pitMat, pitMat]); s.userData.z0 = s.position.z; seals.push(s);
  });
  // far banks (Cairo)
  faceBox(scene, [-3000, -60, -3000, 3000, 3, -240], topMats(paveMat), 8, 8);
  faceBox(scene, [-3000, -60, -240, -330, 3, 3000], topMats(paveMat), 8, 8);
  faceBox(scene, [-330, -60, 200, 3000, 3, 3000], topMats(paveMat), 8, 8);

  // ---------------- river planes (no plane over the pit) ----------------
  const rp = (x0, z0, x1, z1, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), riverMat); m.rotation.x = -Math.PI / 2; m.userData.c = [(x0 + x1) / 2, (z0 + z1) / 2]; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; parent.add(m); return m; };
  rvTex.repeat.set(0.04, 0.04); rvTex.wrapS = rvTex.wrapT = THREE.RepeatWrapping;
  const rPlanes = [rp(-3000, -3000, 0, ZB), rp(0, -3000, 3000, ZB, eastG), rp(20, ZB, 3000, 3000, eastG), rp(-3000, ZB, -20, 3000), rp(-20, 160, 20, 3000)];
  // world-space uv for the river planes
  rPlanes.forEach(m => { const uv = m.geometry.attributes.uv, p = m.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + m.userData.c[0]) / 14, (p.getY(i) - m.userData.c[1]) / 14); uv.needsUpdate = true; });
  rvTex.repeat.set(1, 1);
  // cutaway volumes
  const riverVol = faceBox(scene, [-400, -14, -600, 0, 1, ZB], volMat); riverVol.castShadow = false;
  const riverBed = faceBox(scene, [-400, -60, -600, 0, -14, ZB], [cutMat, cutMat, cutMat, cutMat, cutMat, cutMat]);
  // pit water
  const pitW = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), pitWaterMat); pitW.receiveShadow = true; scene.add(pitW);
  // water inside the tunnels + flow dashes (cutaway)
  const tunW = TUN.map(T => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), tunWaterMat); m.position.set(TX0, T[0], ZB); m.scale.set(-TX0 - 0.03, 1, ZB * -1 - HW); scene.add(m); return m; });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dashes = []; TUN.forEach((T, j) => { for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), dashMat); m.visible = false; scene.add(m); dashes.push({ m, j, ph: n / 4 }); } });
  // choppy patch (post + cutaway bank)
  const chopGeo = new THREE.PlaneGeometry(44, 44, 44, 44); chopGeo.rotateX(-Math.PI / 2);
  const chopBase = chopGeo.attributes.position.array.slice();
  const chop = new THREE.Mesh(chopGeo, new THREE.MeshStandardMaterial({ color: 0x4a8a96, roughness: 0.85, metalness: 0.0, flatShading: true })); chop.visible = false; scene.add(chop);
  const chopEdge = (x, z) => clamp(1 - Math.max(Math.abs(x), Math.abs(z)) / 22) * 1.4;
  function setChop(t, amp) {
    const a = chopGeo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const x = chopBase[i], z = chopBase[i + 2]; a[i + 1] = amp * Math.min(1, chopEdge(x, z)) * (1 + 0.55 * Math.sin(x * 0.9 + t * 3.1) + 0.45 * Math.sin(z * 1.2 - t * 2.3 + x * 0.3)); }
    chopGeo.attributes.position.needsUpdate = true; chopGeo.computeVertexNormals();
  }

  // ---------------- river wall parapet + promenade ----------------
  const parW = faceBox(scene, [-58, G, ZB + 0.05, 0, G + 0.9, ZB + 0.55], stoneMat);
  const parE = faceBox(eastG, [0, G, ZB + 0.05, 148, G + 0.9, ZB + 0.55], stoneMat);
  kit.box(scene, [58, 0.12, 0.7], 0xd8cdb4, [-29, G + 0.9, ZB + 0.3]); kit.box(eastG, [148, 0.12, 0.7], 0xd8cdb4, [74, G + 0.9, ZB + 0.3]);

  // ---------------- palms ----------------
  const rP = rng(17), palmW = [], palmE = [];
  const addPalm = (x, z, y = G) => { const o = { x, y, z, h: 7 + rP() * 5, lean: (rP() - 0.5) * 0.25, ry: rP() * 6.3 }; (x < 0 ? palmW : palmE).push(o); };
  for (let x = -56; x < 146; x += 6.5 + rP() * 3) if (x > 15 || x < -27) addPalm(x, -9 + rP() * 1.2);
  for (let n = 0; n < 90; n++) { const x = -55 + rP() * 200, z = 8 + rP() * 145; if (Math.abs(x) < 17 && z < 20) continue; if (x > 140 && x < 290 && z < 85) continue; addPalm(x, z); }
  for (let n = 0; n < 40; n++) { const x = 140 + rP() * 150, z = 84 + rP() * 70; addPalm(x, z); }
  for (const [x, z] of [[146, -6], [148, 20], [147, 50], [284, -6], [283, 30], [286, 60]]) addPalm(x, z);
  for (let n = 0; n < 70; n++) { const x = -400 + rP() * 800, z = -246 - rP() * 20; (x < 0 ? palmW : palmE).push({ x, y: 3, z, h: 8 + rP() * 4, lean: 0, ry: rP() * 6 }); }
  const trunkMat = kit.mat(0x8a6a48), frondMat = new THREE.MeshStandardMaterial({ color: 0x5e8f3e, roughness: 1, flatShading: true });
  palms(scene, palmW, trunkMat, frondMat); palms(eastG, palmE, trunkMat, frondMat);
  const allPalms = palmW.concat(palmE);

  // ---------------- fields, mounds, houses ----------------
  const MOUNDS = [[200, 58], [236, 44], [176, 68], [262, 64]];
  MOUNDS.forEach(([mx, mz], i) => {
    faceBox(scene, [mx - 10, FY - 0.5, mz - 7.5, mx + 10, 0.8, mz + 7.5], topMats(paveMat), 3, 3);
    for (let k = 0; k < 3; k++) {
      const hx = mx - 6 + k * 6, hz = mz + (k % 2 ? 2 : -1.5), hh = 3 + (k + i) % 2;
      kit.box(scene, [4.2, hh, 4.2], [0xd9b98c, 0xcfa878, 0xe2c79c][(k + i) % 3], [hx, 0.8, hz]);
      kit.box(scene, [4.4, 0.35, 4.4], 0xb8936a, [hx, 0.8 + hh, hz]);
      kit.box(scene, [1.0, 1.8, 0.1], 0x5a4030, [hx, 0.8, hz - 2.12]);
      kit.box(scene, [0.8, 0.7, 0.1], 0x4a3a30, [hx + 1.2, 0.8 + hh - 1.3, hz - 2.12]);
    }
  });
  const inMound = (x, z) => MOUNDS.some(([mx, mz]) => Math.abs(x - mx) < 11 && Math.abs(z - mz) < 8.5);
  const crops = [];
  for (let x = 152; x < 279; x += 1.7) for (let z = -9.5; z < 78; z += 1.7) { if (inMound(x, z)) continue; if (Math.abs(((x - 152) % 25) - 12.5) > 11.6 || Math.abs(((z + 10) % 22) - 11) > 10.2) continue; crops.push({ p: [x + Math.sin(z * 7) * 0.2, 0.5, z], s: [0.55, 1, 0.55] }); }
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x6faa45, roughness: 1, flatShading: true });
  const cropIM = instBoxes(scene, cropMat, crops, false, new THREE.ConeGeometry(0.5, 1, 4));
  cropIM.position.y = FY;
  const ridges = [];
  for (let x = 152; x < 280; x += 25) ridges.push({ p: [x, FY + 0.2, 34], s: [0.9, 0.4, 88], c: 0x9a7a52 });
  for (let z = -10; z < 80; z += 22) ridges.push({ p: [215, FY + 0.2, z], s: [130, 0.4, 0.9], c: 0x9a7a52 });
  instBoxes(scene, kit.mat(0xffffff), ridges, false);
  // field water sits under the river plane B (same level); soil darkens when wet
  // farmers
  const farmers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0.8, 0]); p.children[0].material = kit.mat([0xe8e2d6, 0x6f8fb0, 0xd9a05a, 0x5f9a74][n % 4]); farmers.push({ p, m: MOUNDS[n % 4], ph: n * 1.7 }); }

  // ---------------- city (instanced, low contrast) ----------------
  const blocks = [], rC = rng(23);
  const addB = (x, z, tall) => { const h = 8 + Math.pow(rC(), 2.2) * (tall ? 70 : 34) + (rC() < 0.03 ? 40 : 0); blocks.push({ x, z, w: 12 + rC() * 12, d: 12 + rC() * 12, h }); };
  for (let x = -1400; x < 1400; x += 22) for (let z = -275; z > -900; z -= 22) if (rC() < 0.75) addB(x + rC() * 5, z - rC() * 5, z < -400);
  for (let x = -1400; x < 1400; x += 24) for (let z = 225; z < 900; z += 24) if (rC() < 0.7) addB(x + rC() * 5, z + rC() * 5, z > 400);
  for (let x = -360; x > -1100; x -= 24) for (let z = -230; z < 220; z += 24) if (rC() < 0.7) addB(x - rC() * 5, z + rC() * 5, x < -500);
  const cityCols = [0xd9c7a4, 0xcdb894, 0xe3d4b6, 0xc9b08a, 0xd6c8ae, 0xbfae92];
  const cityTex = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 12) for (let x = 3; x < w; x += 16) { g.fillStyle = 'rgba(60,50,40,0.22)'; g.fillRect(x, y, 10, 6); } });
  instBoxes(scene, new THREE.MeshStandardMaterial({ map: cityTex, roughness: 0.9 }), blocks.map((o, i) => ({ p: [o.x, 3 + o.h / 2, o.z], s: [o.w, o.h, o.d], c: cityCols[i % 6] })));

  // ---------------- sailing boats ----------------
  const sailGeo = new THREE.BufferGeometry(); sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.2, 0, 0, 12, 0, 5.5, 1.6, 0, 0, 12, 0, -1.2, 13.5, 0, 0, 1.2, 0], 3)); sailGeo.computeVertexNormals();
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.9, side: THREE.DoubleSide });
  const boats = [];
  const BOATS = [[-150, -37, 1.2], [-112, -58, -1.0], [-84, -36, 1.4], [-48, -59, -1.1], [-20, -80, 1.6], [40, -120, -1.3], [110, -60, 1.0], [170, -95, -1.2], [-250, -130, 1.5], [260, -150, 1.1], [-60, -170, -1.4]];
  BOATS.forEach(([x0, z, v], n) => {
    const b = new THREE.Group(); scene.add(b);
    kit.box(b, [7.5, 1.1, 2.2], [0x6a5440, 0x3f5a6a, 0x8a6a4a][n % 3], [0, -0.5, 0]);
    kit.box(b, [2.2, 0.5, 2.0], 0xe8e2d6, [-2.2, 0.6, 0]);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 12, 6), kit.mat(0x5a4632)); mast.position.set(0.6, 6.4, 0); b.add(mast);
    const sl = new THREE.Mesh(sailGeo, sailMat); sl.position.set(0.6, 0, 0); sl.castShadow = true; b.add(sl);
    boats.push({ b, x0, z, v, ph: n });
  });
  const boatX = (o, t) => o.x0 + o.v * t;

  // ---------------- naive marked post ----------------
  const postTex = canvasTex(64, 1024, (g, w, h) => { const n = 30; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#f4efe4' : '#2f5f73'; g.fillRect(0, h - (i + 1) * h / n, w, h / n); } });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 30 * CU, 8).translate(0, 15 * CU, 0), new THREE.MeshStandardMaterial({ map: postTex, roughness: 0.7 }));
  post.castShadow = true; scene.add(post); post.visible = false;

  // ---------------- the column, beam, stairs ----------------
  const colTex = canvasTex(256, 2048, (g, w, h) => {
    const r = rnd(41); g.fillStyle = '#ece7dc'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,140,130,0.35)'; g.lineWidth = 2; for (let n = 0; n < 18; n++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += 40 + r() * 60; g.lineTo(x, y); } g.stroke(); }
    const ch = h / 19;
    for (let i = 0; i <= 19; i++) {
      const y = h - i * ch; g.fillStyle = '#3a3026'; g.fillRect(0, y - 6, w, 12);
      for (let q = 1; q < 4; q++) g.fillRect(0, y - q * ch / 4 - 2, w * 0.35, 4);
      if (i > 0) { g.font = '800 64px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a3026'; g.fillText(String(i), w * 0.66, y + ch / 2); }
    }
  });
  colTex.wrapS = THREE.RepeatWrapping; colTex.repeat.set(4, 1);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(CR, CR, 19 * CU, 8).translate(0, 19 * CU / 2, 0), new THREE.MeshStandardMaterial({ map: colTex, roughness: 0.55 }));
  column.position.set(0, PB, 0); column.castShadow = true; scene.add(column);
  const colBase = kit.box(scene, [1.3, 0.35, 1.3], 0xcfc6b4, [0, PB, 0]);
  const beam = kit.box(scene, [2 * HW, 0.32, 0.34], 0x7a5a3a, [0, CTOP, 0]);
  const capital = kit.box(scene, [1.0, 0.18, 1.0], 0xcfc6b4, [0, CTOP - 0.18, 0]);
  const stepPos = k => {
    const s = (k + 0.5) / NS, y = G - 13 * (k + 1) / NS, q = (s * 4) % 1, side = Math.floor(s * 4), L = HW - 0.5;
    const pts = [[-L + 2 * L * q, -L], [L, -L + 2 * L * q], [L - 2 * L * q, L], [-L, L - 2 * L * q]][side];
    return { x: pts[0], y, z: pts[1], side };
  };
  const steps = [];
  for (let k = 0; k < NS; k++) {
    const p = stepPos(k), along = 2 * (HW - 0.5) * 4 / NS + 0.05;
    const geo = p.side % 2 === 0 ? uvBox(along, 0.55, 1.0, 1.2, 0.6) : uvBox(1.0, 0.55, along, 1.2, 0.6);
    const m = new THREE.Mesh(geo, stoneMat); m.castShadow = true; m.receiveShadow = true;
    const nx = p.side === 1 ? 0.5 : p.side === 3 ? -0.5 : 0, nz = p.side === 0 ? -0.5 : p.side === 2 ? 0.5 : 0;
    m.position.set(p.x + nx * 0.0, p.y - 0.275, p.z + nz * 0.0);
    scene.add(m); steps.push({ m, p, k });
  }
  // the 13 m dimension rod (dig shot)
  const dimMat = kit.mat(0xffd34a, { emissive: 0x806010 });
  const dimRod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 6).translate(0, -0.5, 0), dimMat); dimRod.position.set(-HW + 0.3, G + 0.05, HW - 0.3); scene.add(dimRod);
  const dimCap = kit.box(scene, [1.2, 0.12, 0.12], 0xffd34a, [-HW + 0.3, G, HW - 0.3], { emissive: 0x806010 });

  // ---------------- pavilion with pointed roof ----------------
  const pav = new THREE.Group(); pav.position.y = G; scene.add(pav);
  const PW = 7.2, PH = 6.5;
  const pavTex = stoneTex(21, [226, 210, 178]); const pavMat = new THREE.MeshStandardMaterial({ map: pavTex, roughness: 0.9 });
  const pavWalls = new THREE.Group(); pav.add(pavWalls);
  for (const [sx, sz, w, d] of [[0, -PW, 2 * PW + 0.8, 0.8], [0, PW, 2 * PW + 0.8, 0.8], [-PW, 0, 0.8, 2 * PW], [PW, 0, 0.8, 2 * PW]]) {
    meshBox(pavWalls, uvBox(w, PH, d), pavMat, [sx, PH / 2, sz]);
  }
  // windows + door (dark), cornice band
  const winMat = kit.mat(0x3a3a3e);
  for (const f of [-1, 1]) for (const k of [-1, 0, 1]) {
    const isDoor = f === -1 && k === 0;
    kit.box(pavWalls, [isDoor ? 1.8 : 1.3, isDoor ? 3.2 : 2.0, 0.1], null, [k * 4.2, isDoor ? 0 : 2.6, f * (PW + 0.42)], { material: winMat });
    kit.box(pavWalls, [0.1, 2.0, 1.3], null, [f * (PW + 0.42), 2.6, k * 4.2], { material: winMat });
  }
  kit.box(pavWalls, [2 * PW + 1.4, 0.5, 2 * PW + 1.4], 0xbfa883, [0, PH, 0]);
  const roof = new THREE.Group(); pav.add(roof);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x6f8790, roughness: 0.6, flatShading: true });
  { const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 7.0, 1.4, 16), kit.mat(0xd8c7a0)); drum.position.y = PH + 1.2; drum.castShadow = true; roof.add(drum);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6.8, 8.5, 16), roofMat); cone.position.y = PH + 1.9 + 4.25; cone.castShadow = true; roof.add(cone);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), kit.mat(0xd9b04a, { metalness: 0.5 })); fin.position.y = PH + 1.9 + 8.6; roof.add(fin);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.4, 6), kit.mat(0xd9b04a, { metalness: 0.5 })); spike.position.y = PH + 1.9 + 9.4; roof.add(spike); }

  // ---------------- walkers on the river promenade ----------------
  const walkers = [], rW = rng(44);
  for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, G, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0xe8e2d6][n % 6]); walkers.push({ p, d: n % 2 ? 1 : -1, z: -10.6 + rW() * 1.0, x0: rW() * 200, v: 1.0 + rW() * 0.4, ph: rW() * 6 }); }
  const walkX = (o, t) => { let x = -55 + (((o.x0 + o.d * o.v * t) % 200) + 200) % 200; return x; };

  // ---------------- Gus, pebble, ripples ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const pebble = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 10), kit.mat(0x5a5650)); pebble.visible = false; scene.add(pebble);
  const NR = 26, rings = [];
  for (let n = 0; n < NR; n++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); rings.push(m); }
  const splash = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); splash.visible = false; scene.add(splash);
  const GSTEP = 13, GS1 = stepPos(GSTEP), GS0 = stepPos(GSTEP - 2), GSC = 0.65;
  const GPAR = V3(-0.6, G + 0.95, ZB + 0.3), GSC2 = 1.0;
  const GF = V3(-14, G + 0.95, ZB + 0.3);
  // in-pit skim path (pit water level -1.4)
  const WGAG = -1.4;
  const skimC = new THREE.CatmullRomCurve3([[3.7, -2.42], [2.5, -2.2], [1.45, -1.45], [1.1, -0.1], [0.55, 1.05], [-0.55, 1.12], [-1.2, 0.2], [-1.0, -1.05], [-0.7, -2.6], [-0.6, -4.3], [-0.6, -5.6], [-0.6, -9]].map(p => V3(p[0], 0, p[1])), false, 'centripetal');

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    measure: wAt(/^measure/i, 0, 1.6), harvest0: wAt(/^harvest/i, 0, T1(0) - 0.6),
    flood: wAt(/^flood/i, 1, T0(1) + 1.8), grew: wAt(/^grew/i, 1, T1(1) - 0.5),
    post: wAt(/^post/i, 2, T0(2) + 1.6),
    jump: wAt(/^jump/i, 3, T0(3) + 2.6), read3: wAt(/^read/i, 3, T1(3) - 0.5),
    dig: wAt(/^dig/i, 4, T0(4) + 0.9), square: wAt(/^square/i, 4, T0(4) + 1.4), n13: wAt(/^(thirteen|13)/i, 4, T1(4) - 1.2),
    three: wAt(/^three/i, 5, T0(5) + 1.0), matches: wAt(/^match/i, 5, T0(5) + 3.0), calm: wAt(/^calm/i, 5, T1(5) - 0.5),
    eight: wAt(/^eight/i, 6, T0(6) + 1.4), n19: wAt(/^(nineteen|19)/i, 6, T1(6) - 1.0),
    stairs: wAt(/^stairs/i, 7, T0(7) + 2.6),
    flood8: wAt(/^flood/i, 8, T0(8) + 1.6), forecast: wAt(/^forecast/i, 8, T1(8) - 0.7),
    low: wAt(/^low/i, 9, T0(9) + 0.3), bad: wAt(/^bad/i, 9, T1(9) - 1.0),
    high: wAt(/^high/i, 10, T0(10) + 0.3), swamps: wAt(/^swamp/i, 10, T1(10) - 1.0),
    n16: wAt(/^(sixteen|16)/i, 11, T0(11) + 0.8), good: wAt(/^good/i, 11, T0(11) + 2.4), tax: wAt(/^tax/i, 11, T1(11) - 1.0),
    skips: wAt(/^skip/i, 12, T0(12) + 2.4),
    circles: wAt(/^circle/i, 13, T0(13) + 0.3), tunnel13: wAt(/^tunnel/i, 13, T0(13) + 1.8), skipping: wAt(/^skipping/i, 13, T0(13) + 2.6),
    twist: wAt(/^twist/i, 14, T0(14) + 0.6), controlled: wAt(/^controlled/i, 14, T0(14) + 2.0), sealed: wAt(/^sealed/i, 14, T0(14) + 3.8), dry: wAt(/^dry/i, 14, T1(14) - 0.5),
    roof: wAt(/^roof/i, 15, T0(15) + 1.6), n861: wAt(/^(eight|861)/i, 15, T1(15) - 1.6),
  });
  Hh(lbl('MEASURE THE NILE', YEL), Math.max(wn.measure - 0.1, 1.2), T0(1), 0, YA, 0.11);
  Hh(lbl('→ PREDICT THE HARVEST', WRM), wn.harvest0 - 0.4, T0(1), 0, YB, 0.09);
  Hh(lbl('YEARLY FLOOD', BLU), wn.flood - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('MARKED POST?', WRM), wn.post - 0.2, T0(3), 0, YA, 0.12);
  Hh(lbl("CAN'T READ IT!", ORG), wn.jump - 0.1, T0(4), 0, YA, 0.12);
  Hh(lbl('SQUARE STONE PIT', WRM), wn.square - 0.1, T0(5), 0, YA, 0.11);
  Hh(lbl('≈ 13 M DEEP', YEL), wn.n13 - 0.1, T0(5), 0, YB, 0.12);
  Hh(lbl('3 TUNNELS', YEL), wn.three - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('SAME LEVEL, BUT CALM', BLU), wn.matches - 0.1, T0(6), 0, YB, 0.09);
  Hh(lbl('8-SIDED MARBLE', WRM), wn.eight - 0.1, T0(7), 0, YA, 0.11);
  Hh(lbl('19 CUBITS', YEL), wn.n19 - 0.1, T0(7), 0, YB, 0.12);
  Hh(lbl('STAIRS', YEL), wn.stairs - 0.2, T0(8), 0, YA, 0.13);
  Hh(lbl('FLOOD READING', BLU), wn.flood8 - 0.2, T0(9), 0, YA, 0.11);
  Hh(lbl('= FORECAST', YEL), wn.forecast - 0.2, T0(9), 0, YB, 0.12);
  Hh(lbl('TOO LOW', ORG), wn.low - 0.1, T0(10), 0, YA, 0.13);
  Hh(lbl('BAD HARVESTS', WRM), wn.bad - 0.1, T0(10), 0, YB, 0.1);
  Hh(lbl('TOO HIGH', BLU), wn.high - 0.1, T0(11), 0, YA, 0.13);
  Hh(lbl('≈ 16 CUBITS', GRN), wn.n16 - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('GOOD HARVEST', GRN), wn.good - 0.1, wn.tax - 0.15, 0, YB, 0.1);
  Hh(lbl('TAX SET TO MATCH', WRM), wn.tax - 0.1, T0(12), 0, YB, 0.1);
  Hh(kit.bubble(scene, 'Keep going!', [0, 0, 0], 1), wn.skipping - 0.1, T0(14), -0.3, 0.85, 0.11);
  Hh(lbl('CONTROLLED UPSTREAM', WRM), wn.controlled - 0.1, T0(15), 0, YA, 0.09);
  Hh(lbl('SEALED + DRY', ORG), wn.sealed - 0.1, T0(15), 0, YB, 0.12);
  Hh(lbl('POINTED ROOF', WRM), wn.roof - 0.1, T0(16), 0, YA, 0.11);
  Hh(lbl('BUILT ≈ AD 861', YEL), wn.n861 - 0.1, T0(16), 0, YB, 0.11);
  Hh(lbl('RHODA NILOMETER'), T0(16) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Cairo, Egypt', WRM), T0(16) + 0.8, T0(17), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.6, END + 1, 0.55, -0.42, 0.1);
  // gauge (HUD dial + needle)
  const mkSprite = (c, cx, cy) => { const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.center.set(cx, cy); s.renderOrder = 10; s.scale.set(c.width / c.height, 1, 1); s.userData.baseScale = s.scale.clone(); scene.add(s); s.visible = false; return s; };
  const GV = c => clamp((c - 10) / 12);              // cubits -> 0..1 across the dial
  const dialC = document.createElement('canvas'); dialC.width = 640; dialC.height = 360;
  { const g = dialC.getContext('2d'), cx = 320, cy = 340, R = 270;
    g.fillStyle = 'rgba(30,30,34,0.78)'; g.beginPath(); g.arc(cx, cy, R + 18, Math.PI, 2 * Math.PI); g.closePath(); g.fill();
    const zone = (a, b, col) => { g.strokeStyle = col; g.lineWidth = 70; g.beginPath(); g.arc(cx, cy, R - 40, Math.PI + a * Math.PI, Math.PI + b * Math.PI); g.stroke(); };
    zone(0, GV(15), '#e8945a'); zone(GV(15), GV(18), '#7fd46a'); zone(GV(18), 1, '#5aa8e8');
    g.fillStyle = '#ffffff'; g.font = '800 40px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const at = (v, rr, txt) => { const a = Math.PI + v * Math.PI; g.fillText(txt, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); };
    at(0.13, R - 130, 'LOW'); at(GV(16.5), R - 130, '16'); at(0.88, R - 130, 'HIGH'); }
  const dialS = mkSprite(dialC, 0.5, 0.055);
  const needC = document.createElement('canvas'); needC.width = 64; needC.height = 360;
  { const g = needC.getContext('2d'); g.fillStyle = '#ffffff'; g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(32, 40); g.lineTo(46, 320); g.lineTo(18, 320); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(32, 320, 26, 0, Math.PI * 2); g.fillStyle = '#222'; g.fill(); }
  const needS = mkSprite(needC, 0.5, 320 / 360 * 0 + 40 / 360);

  // ---------------- water levels ----------------
  const WR = t => {
    if (t < T0(1)) return -1.4;
    if (t < T0(2)) return -3.5 + 2.6 * prog(t, T0(1) + 0.15, D(1) * 0.42) - 1.2 * prog(t, T0(1) + D(1) * 0.58, D(1) * 0.38);
    if (t < T0(5)) return -2.4;
    if (t < T0(6)) return -1.4;
    if (t < T0(8)) return -7.6;
    if (t < T0(9)) return lerp(-7.6, PB + 16 * CU, prog(t, T0(8) + 0.3, D(8) - 0.5, ease.inOut));
    if (t < T0(10)) return -3.5;
    if (t < T0(11)) return lerp(-3.5, 1.3, prog(t, T0(10) + 0.15, 2.3, ease.inOut));
    if (t < T0(12)) return lerp(lerp(1.3, -1.36, prog(t, T0(11), 0.8, ease.out)), -2.3, prog(t, wn.good - 0.3, 1.4));
    if (t < T0(14)) return WGAG;
    return -3.0;
  };
  const WP = t => {
    if (t < T0(5)) return PB;
    if (t < T0(6)) return lerp(PB, -1.4, prog(t, T0(5) + 0.9, 2.6, ease.inOut));
    if (t < T0(9)) return WR(t);
    if (t < T0(14)) return WGAG;
    if (t < T0(15)) return lerp(WGAG, PB, prog(t, wn.dry - 1.3, 1.6, ease.inOut));
    return PB;
  };
  const cutOn = t => t >= T0(SN.tunnels) && t < T0(SN.column);
  const digTop = t => t < T0(SN.dig) ? G : lerp(G, PB, prog(t, wn.dig - 0.2, 3.0, ease.inOut));
  const colK = t => t < T0(SN.column) ? 0 : prog(t, T0(SN.column) + 0.15, 1.7, ease.out);
  const stepK = (k, t) => t < T0(SN.stairs) ? 0 : prog(t, T0(SN.stairs) + 0.25 + k * 0.075, 0.35, ease.back);
  const pavK = t => t < T0(SN.finale) ? 0 : prog(t, T0(SN.finale) + 0.2, 1.8, ease.out);
  const roofK = t => t < T0(SN.finale) ? 0 : prog(t, wn.roof - 0.5, 1.4, ease.out);
  const cropK = t => {
    if (t < T0(1)) return 1;
    if (t < T0(2)) return lerp(0.25, 1, prog(t, T0(1) + D(1) * 0.6, D(1) * 0.4, ease.out));
    if (t >= T0(9) && t < T0(10)) return 0.22;
    if (t >= T0(10) && t < T0(11)) return 0.7;
    if (t >= T0(11) && t < T0(12)) return lerp(0.25, 1.05, prog(t, wn.good - 0.6, 1.4, ease.out));
    return 1;
  };
  const cropCol = new THREE.Color(), DRY = new THREE.Color(0xb69a5a), GREEN = new THREE.Color(0x6faa45);
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // gauge value over time (0..1)
  const gaugeV = t => {
    if (t < T0(10)) return lerp(0.5, GV(11), prog(t, wn.low - 0.2, 0.8, ease.back));
    if (t < T0(11)) return lerp(GV(11), GV(21), prog(t, wn.high - 0.2, 1.0, ease.back));
    return lerp(GV(21), GV(16.5), prog(t, wn.n16 - 0.4, 1.0, ease.back));
  };

  // pebble timeline
  const tFlick = wn.skips + 0.15, tEnter = T0(SN.gag2) - 0.05;
  const NSK = 9, skimLen = skimC.getLength(), sTun = (() => { let best = 0; for (let i = 0; i <= 200; i++) { const p = skimC.getPointAt(i / 200); if (p.z > -HW + 0.2) best = i / 200; } return best; })();
  const tOut = wn.tunnel13 + 0.2;           // pebble pops out of the bank
  const contacts = [];                      // {t, x, z, r}
  for (let j = 1; j <= NSK; j++) { const s = sTun * j / NSK, tt = tFlick + (tEnter - tFlick) * (s / 1.0) / 1; const p = skimC.getPointAt(s); contacts.push({ t: tFlick + (tEnter - tFlick) * j / NSK * 0.92, x: p.x, y: WGAG, z: p.z, r: 0.9 }); }
  const outPath = tau => { const z = ZB - 0.3 - 2.5 * tau - 0.5 * tau * tau, x = -0.6 - 5 * tau - 0.6 * tau * tau; return [x, z]; };
  const NSK2 = 12, outDur = T0(SN.dry) - tOut + 0.2;
  for (let j = 0; j < NSK2; j++) { const tau = (j + 0.5) / NSK2 * outDur, [x, z] = outPath(tau); contacts.push({ t: tOut + tau, x, y: WGAG, z, r: 1.5 }); }

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  let lastCrop = -1;
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 380; scene.fog.far = 2000;
    rvTex.offset.set(t * 0.004, t * 0.01); pwTex.offset.set(t * 0.002, t * 0.003);
    const fieldsOn = (t >= T0(1) && t < T0(2)) || (t >= T0(9) && t < T0(12));
    if (fieldsOn) focusSun(215, 0, 30); else focusSun(0, 0, -10);
    const cut = cutOn(t), wr = WR(t), wp = WP(t);
    eastG.visible = !cut;
    rPlanes.forEach(m => { m.position.y = wr; });
    riverVol.visible = riverBed.visible = cut;
    if (cut) { riverVol.scale.y = 1; riverVol.geometry.dispose(); riverVol.geometry = uvBox(400, wr - 0.03 + 14, 600 + ZB); riverVol.position.set(-200, (wr - 0.03 - 14) / 2, (-600 + ZB) / 2); }
    // pit water + tunnels
    pitW.visible = wp > PB + 0.03 && digTop(t) <= PB + 0.01;
    pitW.position.set(-HW, PB, -HW); pitW.scale.set(cut ? HW : 2 * HW, Math.max(0.01, wp - PB), 2 * HW);
    tunW.forEach((m, j) => { const T = TUN[j], top = Math.min(T[1], Math.max(wr, wp)); m.visible = t >= T0(SN.tunnels) && t < T0(SN.dry) + 0.2 && top > T[0] + 0.02; m.scale.y = Math.max(0.01, top - T[0]); });
    fullPlugs.forEach(m => { m.visible = t < T0(SN.tunnels); });
    seals.forEach((m, j) => { const k = t < T0(SN.dry) ? 0 : prog(t, wn.sealed - 0.35 + j * 0.12, 0.55, ease.out); m.visible = k > 0.001; m.position.z = m.userData.z0 + (1 - k) * 2.2; });
    dashes.forEach(o => {
      const T = TUN[o.j], fl = cut && t > T0(SN.tunnels) + 0.6 && t < T0(SN.tunnels) + 3.6;
      o.m.visible = fl && wr > (T[0] + T[1]) / 2; if (!o.m.visible) return;
      const p = (o.ph + t * 0.9) % 1; o.m.position.set(-0.5, (T[0] + T[1]) / 2, lerp(ZB - 1, -HW + 0.6, p));
    });
    // chop
    const chopShot = (t >= T0(2) && t < T0(4)) || cut;
    chop.visible = chopShot;
    if (chopShot) {
      if (cut) { chop.position.set(-22, wr + 0.04, ZB - 22); setChop(t, 0.32); }
      else { chop.position.set(POST.x, wr + 0.04, POST.z); setChop(t, t < T0(3) ? 0.18 : 0.18 + 0.42 * prog(t, T0(3) + 0.2, 1.2)); }
    }
    // fill / dig
    const dt = digTop(t); fill.visible = dt > PB + 0.01;
    fill.scale.y = Math.max(0.001, (dt - PB) / fillGeoH); fill.position.y = PB + (dt - PB) / 2;
    dimRod.visible = dimCap.visible = t >= wn.dig && t < T0(SN.tunnels);
    dimRod.scale.y = Math.max(0.01, G - dt + 0.02);
    // column, beam, stairs
    const ck = colK(t); column.visible = colBase.visible = ck > 0.001; column.scale.y = Math.max(0.001, ck);
    beam.visible = capital.visible = t >= T0(SN.column) && t > T0(SN.column) + 1.6;
    if (beam.visible) { const bk = prog(t, T0(SN.column) + 1.6, 0.6, ease.out); beam.position.x = (1 - bk) * -9; }
    steps.forEach(o => { const k = stepK(o.k, t); o.m.visible = k > 0.001; o.m.scale.set(1, Math.max(0.01, k), 1); });
    // post
    post.visible = t >= T0(SN.post) && t < T0(SN.dig);
    if (post.visible) { const pk = prog(t, T0(SN.post) + 0.1, 0.8, ease.back); post.position.set(POST.x, lerp(-28, -12, pk), POST.z); }
    // pavilion
    const pk2 = pavK(t); pav.visible = pk2 > 0.001; pavWalls.scale.set(1, Math.max(0.001, pk2), 1);
    const rk = roofK(t); roof.visible = rk > 0.001; roof.position.y = (1 - rk) * 22;
    // crops + soil
    const ckp = cropK(t);
    if (Math.abs(ckp - lastCrop) > 1e-4) { lastCrop = ckp; cropIM.scale.y = Math.max(0.02, ckp * 1.3); cropIM.position.y = FY + 0.0; cropCol.copy(DRY).lerp(GREEN, clamp((ckp - 0.25) / 0.6)); cropMat.color.copy(cropCol); }
    soilMat.color.setRGB(1, 1, 1).lerp(new THREE.Color(0x7a6a58), clamp((wr + 3.2) / 1.6) * 0.6);
    // boats, walkers, farmers
    boats.forEach(o => { const x = boatX(o, t); o.b.position.set(x, wr + 0.1 + 0.08 * Math.sin(t * 1.3 + o.ph), o.z); o.b.rotation.set(0.02 * Math.sin(t * 1.1 + o.ph), o.v > 0 ? 0 : Math.PI, 0.03 * Math.sin(t * 0.9 + o.ph)); o.b.visible = !(cut && x > -8); });
    walkers.forEach(o => {
      const x = walkX(o, t); o.p.position.set(x, G + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI;
      o.p.visible = Math.abs(x) > 12 && !(cut && x > -1) && !(t >= T0(SN.gag2) && t < T0(SN.dry) && Math.abs(x - GPAR.x) < 10) && !(t >= T0(SN.follow) - 0.05 && Math.abs(x - GF.x) < 9);
    });
    farmers.forEach((o, i) => { o.p.position.set(o.m[0] - 8 + ((t * 0.8 + o.ph * 3) % 16), 0.8 + Math.abs(Math.sin(t * 5 + i)) * 0.04, o.m[1] - 6.5); o.p.rotation.y = Math.PI / 2; });

    // ---- Gus ----
    let gOn = false; pebble.visible = false; splash.visible = false;
    if (t >= T0(SN.gag1) && t < T0(SN.gag2)) {
      gOn = true; gus.scale.setScalar(GSC);
      const hopK = prog(t, T0(SN.gag1) + 0.1, 1.3, ease.inOut), hops = 2;
      const P = V3(lerp(GS0.x, GS1.x, hopK), lerp(GS0.y, GS1.y, hopK) + 0.35 * Math.abs(Math.sin(hopK * hops * Math.PI)), lerp(GS0.z, GS1.z, hopK));
      gus.position.copy(P); gus.rotation.set(0, Math.PI, 0);
      if (hopK > 0 && hopK < 1) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      const fk = t - tFlick;
      if (fk > -0.5 && fk < 0.4) { const w = wings.find(c => c.userData.side === 1); w.scale.set(1, 1, 1); w.rotation.set(-0.9 * Math.sin(clamp((fk + 0.5) / 0.9) * Math.PI), 0, 0); }
      head.rotation.set(0, 0.2 * Math.sin(t * 3), fk > -0.6 && fk < 0.2 ? -0.35 * Math.sin(clamp((fk + 0.6) / 0.8) * Math.PI) : 0.05 * Math.sin(t * 4));
      if (fk >= 0 && t < tEnter + 0.3) {
        const u = clamp(fk / (tEnter - tFlick)), s = Math.min(u * sTun / 0.92, 0.999), p = skimC.getPointAt(Math.min(s, 0.999));
        const ph = (s / sTun) * NSK, hgt = 0.35 * (1 - 0.6 * s / sTun) * Math.abs(Math.sin(Math.PI * ph));
        const y0 = u < 1 / NSK ? lerp(GS1.y + 0.55, WGAG + 0.04, ph) : WGAG + 0.04 + hgt;
        pebble.visible = true; pebble.position.set(p.x, s > sTun ? WGAG + 0.06 : y0, p.z); pebble.rotation.set(0.1, t * 12, 0.15);
      } else if (fk < 0 && fk > -0.6) { pebble.visible = true; pebble.position.set(GS1.x - 0.42, GS1.y + 0.55, GS1.z); }
    } else if (t >= T0(SN.gag2) && t < T0(SN.dry)) {
      gOn = true; gus.scale.setScalar(GSC2);
      const landK = prog(t, T0(SN.gag2), 0.6, ease.out);
      gus.position.copy(GPAR).add(V3(1.2 * (1 - landK), 1.2 * Math.sin(landK * Math.PI) * (1 - landK) + (1 - landK) * 0.8, 1.5 * (1 - landK)));
      const cheer = t > wn.skipping - 0.2;
      gus.rotation.set(0, cheer ? 0.6 : 2.4, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      else if (cheer) { wings.forEach(c => { c.scale.set(1, 1, 1); c.rotation.set((0.45 + 0.35 * Math.sin(t * 14)) * c.userData.side, 0, 0); }); }
      else fold();
      head.rotation.set(0, cheer ? 0.5 : 0.1 * Math.sin(t * 2), cheer ? 0.08 * Math.sin(t * 3) : -0.35);
      gus.position.y += cheer ? Math.abs(Math.sin(t * 7)) * 0.12 : 0;
      if (t >= tOut) {
        const tau = t - tOut, [x, z] = outPath(tau), ph = tau / outDur * NSK2;
        pebble.visible = true; pebble.scale.setScalar(2.2); pebble.position.set(x, WGAG + 0.05 + 0.6 * Math.abs(Math.sin(Math.PI * ph)), z); pebble.rotation.set(0.1, t * 12, 0.15);
        const sk = clamp(tau / 0.35); splash.visible = sk < 1; splash.position.set(-0.6, WGAG + 0.1, ZB - 0.4); splash.scale.setScalar(0.2 + 0.7 * sk); splash.material.opacity = 0.8 * (1 - sk);
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.0 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), 0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    if (!(t >= T0(SN.gag2) && t < T0(SN.dry))) pebble.scale.setScalar(1);
    gus.visible = gOn;
    // ripples
    let ri = 0;
    for (const c of contacts) {
      const a = t - c.t; if (a < 0 || a > 1.4 || ri >= NR) continue;
      const inPit = Math.abs(c.x) < HW && Math.abs(c.z) < HW;
      if (inPit && !(t >= T0(SN.gag1) && t < T0(SN.gag2))) continue;
      if (!inPit && !(t >= T0(SN.gag2) && t < T0(SN.dry))) continue;
      const m = rings[ri++]; m.visible = true; m.position.set(c.x, c.y + 0.03, c.z); m.scale.setScalar(0.1 + c.r * a / 1.4 * 1.2); m.material.opacity = 0.75 * (1 - a / 1.4);
    }
    for (; ri < NR; ri++) rings[ri].visible = false;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.16, 1.3, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.55 : 1, hk = t < T0(1) ? 1.7 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.08 * Math.sin(t * 2.6)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      const vis = t >= h.a && t < h.b;
      if (!vis) { h.s.visible = false; return; }
      placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
    });
    const gOn = t >= T0(SN.low) && t < T0(SN.gag1);
    dialS.visible = needS.visible = gOn;
    if (gOn) {
      const k = ease.back(clamp((t - T0(SN.low)) / 0.4));
      placeHud(dialS, cam, 0, -1.05, 0.34, k, 3.0); placeHud(needS, cam, 0, -1.05 + 0.0, 0.3, k, 2.99);
      const v = gaugeV(t) + 0.008 * Math.sin(t * 13); needS.material.rotation = Math.PI / 2 - Math.PI * v;
    }
  });
  const hookPos = cat([[-235, 1.2, -47], [-175, 1.0, -47], [-118, 1.4, -46], [-72, 4, -44], [-40, 13, -40], [-24, 22, -34]]);
  const hookLook = cat([[-150, 3.6, -46], [-90, 4.2, -42], [-40, 5, -30], [-5, 5, -14], [5, 2, -2], [8, 0, 2]]);
  dir
    // S0 hook: skim the river between sailing boats toward the island tip
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 76 })
    // S1 over the floodplain fields: water rises and falls, crops sprout
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(160, 200, k), lerp(17, 21, k), lerp(-24, -22, k)], look: [lerp(196, 222, k), -1.6, lerp(16, 26, k)] }; }, { fov: 64 })
    // S2-S3 low by the marked post: approach, then circle close as the waves slosh
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(48, 55, k), lerp(-0.6, 0.2, k), lerp(-38, -33, k)], look: [POST.x, lerp(0.5, 1.0, k), POST.z] }; }, { fov: 60 })
    .follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(-2.5, -1.2, k), R = lerp(7.5, 5.2, k); return { pos: [POST.x + Math.cos(a) * R, -1.2 + lerp(0.6, 1.3, k), POST.z + Math.sin(a) * R], look: [POST.x, -1.6, POST.z] }; }, { fov: 62 })
    // S4 looking down as the square pit sinks into the island
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(14, 7, k), lerp(17, 11, k), lerp(-15, -8, k)], look: [lerp(0, -0.5, k), lerp(-1, -5, k), lerp(0, 0.5, k)] }; }, { fov: 64 })
    // S5 cutaway: river, three tunnels, pit filling calm
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(25, 20, k), lerp(0.6, -0.9, k), lerp(-17, -6, k)], look: [0, lerp(-5, -4.5, k), lerp(-10, -5, k)] }; }, { fov: 62, drift: 0, push: 0.05 })
    // S6 inside the pit, rising beside the column as it grows
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.7, 2.2, k), lerp(-6.6, -0.6, k), lerp(-2.9, -2.6, k)], look: [0, lerp(-6.6, -1.1, k), 0] }; }, { fov: 66, drift: 0.25, push: 0.05 })
    // S7 spiral down past the stairs popping out of the walls
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(-0.3, 3.7, k), R = 2.75, y = lerp(1.9, -5.8, k); return { pos: [Math.cos(a) * R, y, Math.sin(a) * R], look: [Math.cos(a + 2.4) * 4.5, y - 2.6, Math.sin(a + 2.4) * 4.5] }; }, { fov: 70, drift: 0, push: 0 })
    // S8 close on the column as the flood water climbs the marks
    .follow(T0(8), (t, u) => { const y = WP(t); return { pos: [lerp(-2.0, -1.4, u), y + lerp(0.9, 0.7, u), lerp(-1.9, -1.2, u)], look: [0, y + 0.35, 0] }; }, { fov: 60, drift: 0.35, push: 0 })
    // S9-S11 the fields under the gauge
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(154, 176, k), lerp(4.5, 6.5, k), lerp(-22, -18, k)], look: [lerp(190, 206, k), lerp(0.5, 3.5, k), lerp(30, 40, k)] }; }, { fov: 66 })
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(218, 228, k), lerp(4, 6, k), lerp(24, 28, k)], look: [lerp(238, 236, k), 2.2, lerp(44, 44, k)] }; }, { fov: 64 })
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(250, 196, k), lerp(8, 12, k), lerp(-26, -30, k)], look: [lerp(232, 210, k), lerp(0, 2, k), lerp(20, 26, k)] }; }, { fov: 64 })
    // S12 low in the pit: Gus hops down to his step and skims the pebble
    .follow(T0(12), (t, u) => { const k = ease.cruise(u), kk = prog(t, tFlick + 0.1, 1.6, ease.inOut); return { pos: [lerp(1.7, 0.6, kk) - 0.3 * k, lerp(-0.35, -0.55, k), lerp(-3.55, -3.4, kk)], look: [lerp(4.3, 0.2, kk), lerp(-0.55, -1.3, kk), lerp(-2.4, 0.0, kk)] }; }, { fov: 58, drift: 0, push: 0 })
    // S13 on the river wall: the pebble pops out of the bank and skips off across the Nile
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.6, 5.4, k), lerp(2.7, 2.3, k), lerp(-15.2, -15.8, k)], look: [lerp(-4, -4.6, k), lerp(2.0, 1.6, k), lerp(-12.6, -13.4, k)] }; }, { fov: 58, drift: 0, push: 0 })
    // S14 from above: water drains, the tunnels are sealed
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.5, 3.2, k), lerp(16, 8.5, k), lerp(-7.5, -3.6, k)], look: [lerp(0, -0.5, k), lerp(-6, -8, k), lerp(0, 0.5, k)] }; }, { fov: 64, drift: 0.15 })
    // S15 the walls and pointed roof rise; climb to the tip
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-15, -10, k), lerp(5, 19, k), lerp(-24, -21, k)], look: [0, lerp(5, 14, k), 0] }; }, { fov: 64 })
    // S16 golden hour sweep from over the river
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-2.4, -1.3, k), R = lerp(34, 29, k); return { pos: [Math.cos(a) * R, lerp(7, 13, k), Math.sin(a) * R], look: [0, 8, 0] }; }, { fov: 60 })
    // S17 Gus on the river wall, camera gliding toward him
    .follow(T0(17), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(17)) / (END - T0(17)))), cy = GF.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.measure, wn.flood, wn.jump, wn.n13, wn.three, wn.calm, wn.n19, wn.stairs, wn.forecast, wn.low, wn.high, wn.n16, wn.skipping, wn.sealed, wn.n861, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.n13, type: 'thud' }, { t: wn.sealed, type: 'thud' }, { t: wn.n16, type: 'ding' }, { t: wn.skipping, type: 'ding' }, { t: T0(16) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const islandTop = (x, z, t) => {
    if (z < ZB) { if (z < -240) return 3; return null; }
    if (x < -330) return 3; if (z > 200) return 3;
    if (x < -60 || z > 160) return null;
    if (Math.abs(x) < HW && Math.abs(z) < HW) return digTop(t);
    if (x > 150 && x < 280 && z < 80) return inMound(x, z) ? 4.5 : FY;
    return G;
  };
  const blocked = (p, t) => {
    const cut = cutOn(t), wr = WR(t);
    if (cut && p.x > 0) { if (p.z < ZB && p.y < wr + 0.3) return 'water'; return null; }
    const top = islandTop(p.x, p.z, t);
    if (top === null) { if (p.y < wr + 0.3) return 'water'; }
    else if (p.y < top + 0.3) return 'ground';
    const inPit = Math.abs(p.x) < HW && Math.abs(p.z) < HW;
    if (inPit && p.y < G) {
      if (Math.abs(p.x) > HW - 0.2 || Math.abs(p.z) > HW - 0.2) return 'pitwall';
      if (p.y < WP(t) + 0.15) return 'pitwater';
      if (t >= T0(SN.stairs) && (Math.abs(p.x) > HW - 1.15 || Math.abs(p.z) > HW - 1.15)) return 'stairs';
      if (column.visible && Math.hypot(p.x, p.z) < 0.75 && p.y < PB + 19 * CU * colK(t) + 0.4) return 'column';
      if (beam.visible && Math.abs(p.z) < 0.45 && Math.abs(p.y - CTOP - 0.16) < 0.45) return 'beam';
    }
    if (Math.abs(p.z - (ZB + 0.3)) < 0.6 && p.y < G + 1.2 && p.x > -58 && p.x < 148) return 'parapet';
    if (pav.visible && Math.abs(p.x) < PW + 1 && Math.abs(p.z) < PW + 1 && p.y < G + PH + 11) return 'pavilion';
    for (const o of boats) { const x = boatX(o, t); if (o.b.visible && Math.abs(p.x - x) < 5 && Math.abs(p.z - o.z) < 3 && p.y < wr + 14) return 'boat'; }
    if (gus.visible && p.distanceTo(gus.position) < 1.0) return 'gus';
    if (post.visible && Math.hypot(p.x - POST.x, p.z - POST.z) < 0.9) return 'post';
    for (const o of allPalms) if (Math.abs(p.x - o.x) < 3.4 && Math.abs(p.z - o.z) < 3.4 && p.y < o.y + o.h + 1.5) return 'palm';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`rhoda-nilometer: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`rhoda-nilometer: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`rhoda-nilometer: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

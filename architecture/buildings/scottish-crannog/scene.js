// Scottish crannog (Iron Age loch dwelling, after Oakbank, Loch Tay): how to build a house in the middle of a loch.
// Reed-bed hook, a naive raft hut that drifts off, timber piles hammered into the loch bed (section view, 7-9 m piles),
// the stone-and-brush mound alternative, a platform, a wattle roundhouse with a thatched cone (~15 m), a narrow walkway
// to the shore with a lifting section, ~40 oak stumps on the loch bed today, why live out here (probably), fresh water
// and fish, Gus's caber toss with a spare pile, the mud that preserved timbers, nuts and a dish with traces of butter,
// hundreds of tree-covered islands, golden reveal, Gus on the walkway. One block per script sentence (T0(i)).
import { canvasTex, speckTex, instYXZ, withFollow, placeHud, headPivot, thatchTex, stoneTex, softLakeTex, wattleTex, plankTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  renderer.localClippingEnabled = true;

  const SN = { hook: 0, raft: 1, drift: 2, piles: 3, long: 4, mound: 5, plat: 6, house: 7, size: 8, boat: 9, walk: 10, stumps: 11, why: 12, fish: 13, gag1: 14, gag2: 15, twist: 16, dish: 17, many: 18, reveal: 19, follow: 20 };

  // ---------------- constants (metres) ----------------
  const BED = 3.5;                         // loch depth at the crannog
  const PY = 1.3;                          // platform deck top
  const RP = 9.0, RH = 7.5, WH = 1.7;      // platform radius, house radius (15 m across), wall height
  const RY0 = PY + WH, RR = 8.4, RHT = 7.6; // roof base, roof radius, roof height
  const SHORE = 31, RAMP0 = 24;            // bank top / start of the bank ramp
  const WZ0 = 9.0, WZ1 = SHORE, NW = 20;   // walkway from the platform to the shore
  const WSEG = (WZ1 - WZ0) / NW;
  const MD = V3(-26, 0, -16);              // the stone-and-brush mound site
  const GS = 0.4;                          // Gus scale
  const bedY = z => z < RAMP0 ? -BED : z < SHORE ? lerp(-BED, 0.8, (z - RAMP0) / (SHORE - RAMP0)) : 0.8;
  const deckY = z => lerp(PY, 1.0, clamp((z - WZ0) / (WZ1 - WZ0)));
  const ZG = 20.6;                          // Gus's caber spot on the walkway
  const GEND = V3(0.15, 0, 12.2); GEND.y = deckY(GEND.z);
  const occB = [];                          // camera no-go boxes [x0,y0,z0,x1,y1,z1]
  const wn = {};

  // ---------------- clipping: one world section plane + a house cutaway plane ----------------
  const secP = new THREE.Plane(V3(0, 0, -1), 1e4);
  const cutP = new THREE.Plane(V3(0, 0, -1), 1e4);
  const setSec = (mode, c) => { if (mode === 'z') { secP.normal.set(0, 0, -1); secP.constant = c; } else if (mode === 'x') { secP.normal.set(-1, 0, 0); secP.constant = c; } else { secP.normal.set(0, 0, -1); secP.constant = 1e4; } };
  const noClip = m => { m.userData.noClip = true; return m; };

  // ---------------- materials ----------------
  const grassTex = speckTex(11, '#8a9c66', 1600, 0.05); grassTex.repeat.set(120, 120);
  const mudTex = canvasTex(256, 256, (g, w, h) => { const r = rng(12); let y = 0; while (y < h) { const bh = 10 + r() * 26, v = 92 + Math.floor(r() * 26); g.fillStyle = `rgb(${v + 14},${v},${v - 18})`; g.fillRect(0, y, w, bh + 1); y += bh; } for (let n = 0; n < 160; n++) { const v = 130 + Math.floor(r() * 40); g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 8, 2 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); } }); mudTex.repeat.set(1 / 6, 1 / 3);
  const thTex = thatchTex(3); thTex.repeat.set(10, 3);
  const thatchMat = new THREE.MeshStandardMaterial({ map: thTex, color: 0xc9a466, roughness: 0.95, side: THREE.DoubleSide });
  const wtTex = wattleTex(5); wtTex.repeat.set(14, 1);
  const wattleMat = new THREE.MeshStandardMaterial({ map: wtTex, color: 0xb89a74, roughness: 0.95, side: THREE.DoubleSide });
  const pkTex = plankTex(6); pkTex.repeat.set(3, 3);
  const deckMat = new THREE.MeshStandardMaterial({ map: pkTex, color: 0xa98863, roughness: 0.95 });
  const walkMat = new THREE.MeshStandardMaterial({ map: (() => { const t = plankTex(8); t.repeat.set(1, 1); return t; })(), color: 0xa48460, roughness: 0.95 });
  const pileMat = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.95 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x806850, roughness: 0.95 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex(4, 0.45), color: 0xb9b3a8, roughness: 0.95 });
  const houseMats = [thatchMat, wattleMat];

  // ---------------- terrain: loch bed, bank, shore ----------------
  const TW = 400, TD = 200;
  const tg = new THREE.PlaneGeometry(TW, TD, 200, 200); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position, col = [], c = new THREE.Color(); const rN = rng(5);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); let y = bedY(z);
      if (z > SHORE + 2) y += 0.25 * Math.sin(x * 0.11) * Math.sin(z * 0.13) + 0.15;
      p.setY(i, y);
      if (y < -0.4) c.setHex(0x7a6a55); else if (y < 0.75) c.setHex(0xa59a80); else c.setHex(0xffffff);
      col.push(c.r, c.g, c.b);
    }
    tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tg.computeVertexNormals(); }
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: grassTex, vertexColors: true, roughness: 1 }));
  terrain.receiveShadow = true; scene.add(terrain);
  const farLand = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 }));
  farLand.rotation.x = -Math.PI / 2; farLand.position.set(0, 0.7, SHORE + 2 + 1500); scene.add(farLand);
  const farBed = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 1 }));
  farBed.rotation.x = -Math.PI / 2; farBed.position.set(0, -BED - 0.05, 0); scene.add(farBed);
  // water: calm, low contrast
  const lTex = softLakeTex(3); lTex.repeat.set(160, 160);
  const waterMat = new THREE.MeshStandardMaterial({ map: lTex, color: 0x7fa6b4, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.86, depthWrite: false });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -2000 + SHORE - 1.3); water.renderOrder = 2; scene.add(water);
  // hills ringing the loch
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x7d8f62, roughness: 1, flatShading: true });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x8e8f6c, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 3 ? hillMat : hillMat2); m.scale.set(200 + rH() * 200, 50 + rH() * 70, 150 + rH() * 100); m.position.set(-1300 + n * 200 + rH() * 80, -15, 420 + rH() * 200); scene.add(m); }
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 2 ? hillMat : hillMat2); m.scale.set(240 + rH() * 160, 60 + rH() * 80, 160); m.position.set(-1000 + n * 250 + rH() * 60, -20, -650 - rH() * 150); scene.add(m); }
  for (const s of [-1, 1]) for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(160, 45 + n * 12, 220); m.position.set(s * (520 + n * 60), -12, -100 - n * 200 + 200); scene.add(m); }

  // reeds along the shore, trees on the land
  const reedL = [], treeTr = [], treeCr = [];
  const rR = rng(17);
  const HKP = [[-80, 27.5], [-62, 27.6], [-46, 27.4], [-30, 27.1], [-17, 26.4], [-8, 24.6]];   // hook flight line (x, z)
  const hookDist = (x, z) => { let m = 1e9; for (let i = 0; i < HKP.length - 1; i++) { const [ax, az] = HKP[i], [bx, bz] = HKP[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = Math.min(m, Math.hypot(x - ax - k * dx, z - az - k * dz)); } return m; };
  const hookClear = (x, z) => hookDist(x, z) < 0.55;
  for (let n = 0; n < 9000 && reedL.length < 4200; n++) {
    const x = -120 + rR() * 200, z = 24.5 + rR() * 7;
    if (Math.abs(x) < 3.2 || hookClear(x, z)) continue;
    const h = 0.9 + rR() * 1.1, k = rR();
    reedL.push({ p: [x, bedY(z) < 0 ? h / 2 - 0.4 : bedY(z) + h / 2, z], s: [0.12, h + (bedY(z) < 0 ? 0.8 : 0), 0.12], ry: rR() * 3, rx: (rR() - 0.5) * 0.25, c: k < 0.4 ? 0x5f7440 : k < 0.75 ? 0x8a9c5a : 0xc2b278 });
  }
  // extra-dense reeds hugging the hook flight line
  for (let n = 0; n < 9000; n++) {
    const i = Math.floor(rR() * (HKP.length - 1)), u = rR(), x = lerp(HKP[i][0], HKP[i + 1][0], u) + (rR() - 0.5) * 7, z = lerp(HKP[i][1], HKP[i + 1][1], u) + (rR() - 0.5) * 7;
    const d = hookDist(x, z); if (d < 0.55 || d > 3.5 || Math.abs(x) < 3.2) continue;
    const h = 1.0 + rR() * 1.3, k = rR();
    reedL.push({ p: [x, h / 2 - 0.4, z], s: [0.13, h + 0.8, 0.13], ry: rR() * 3, rx: (rR() - 0.5) * 0.3, c: k < 0.4 ? 0x5f7440 : k < 0.75 ? 0x8a9c5a : 0xc2b278 });
  }
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), reedL, false, new THREE.ConeGeometry(0.5, 1, 4));
  for (let n = 0; n < 2400 && treeCr.length < 520; n++) {
    const x = -160 + rR() * 300, z = SHORE + 4 + rR() * 90;
    if (Math.abs(x) < 9 && z < SHORE + 16) continue;
    const s = 0.8 + rR() * 0.9, y = 0.8;
    treeTr.push({ p: [x, y + 0.9 * s, z], s: [0.3 * s, 1.8 * s, 0.3 * s] });
    treeCr.push({ p: [x, y + 2.9 * s, z], s: [2.2 * s, 3.2 * s, 2.2 * s], ry: rR() * 3, c: [0x5f8a4a, 0x6b9450, 0x58804a, 0x7a9a58][n % 4] });
  }
  instYXZ(scene, new THREE.MeshStandardMaterial({ color: 0x7a5e44, roughness: 1 }), treeTr, true, new THREE.CylinderGeometry(0.5, 0.5, 1, 5));
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treeCr, true, new THREE.IcosahedronGeometry(0.5, 0));
  // shore rocks + pebbles near the landing
  { const rk = rng(23), L = []; for (let n = 0; n < 500; n++) { const x = -40 + rk() * 80, z = 27 + rk() * 6; if (Math.abs(x) < 1.8) continue; const s = 0.15 + rk() * 0.5; L.push({ p: [x, bedY(z) + s * 0.2, z], s: [s * 1.3, s * 0.7, s], ry: rk() * 3, c: [0xaaa69c, 0x9c988e, 0xb3ada2][n % 3] }); } instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), L, true, new THREE.IcosahedronGeometry(0.5, 0)); }
  // shore life: villagers, a beached dugout, sheep
  const villagers = [];
  for (let n = 0; n < 4; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x6a5a44, 0x4f6a5a, 0x7a4e3a, 0x5a5a6a][n]); villagers.push(p); }
  const sheep = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.55, 0.55], 0xeeeae0, [0, 0.28, 0]);
    for (const [dx, dz] of [[0.3, 0.18], [0.3, -0.18], [-0.3, 0.18], [-0.3, -0.18]]) kit.box(g, [0.1, 0.3, 0.1], 0x2a2a2a, [dx, 0, dz]);
    const hd = new THREE.Group(); hd.position.set(0.5, 0.6, 0); g.add(hd); kit.box(hd, [0.3, 0.26, 0.24], 0x2a2a2a, [0.12, -0.08, 0]);
    const p = [[-14, 38], [-11, 41], [-18, 43], [12, 39], [15, 42], [9, 45]][n];
    g.position.set(p[0], 0.85, p[1]); g.rotation.y = n * 1.7; sheep.push({ g, hd, ph: n });
  }

  // ---------------- naive raft hut ----------------
  const raft = new THREE.Group(); scene.add(raft);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 7), pileMat); m.rotation.x = Math.PI / 2; m.position.set(-1.5 + k * 0.5, 0.05, 0); m.castShadow = true; raft.add(m); }
  const raftHut = new THREE.Group(); raftHut.position.y = 0.25; raft.add(raftHut);
  { const w = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.2, 18, 1, true), wattleMat); w.position.y = 0.6; raftHut.add(w);
    const r = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.6, 18, 1, true), thatchMat); r.position.y = 1.2 + 0.8; raftHut.add(r);
    raftHut.children.forEach(m => { m.castShadow = true; }); }

  // ---------------- piles (rings under the platform) ----------------
  const piles = [];
  const RINGS = [[1.6, 6], [3.6, 12], [5.6, 18], [7.3, 24], [8.7, 30]];
  const PB = -BED - 4.2, PT = PY - 0.12, PL = PT - PB;      // pile bottom/top: ~8.6 m long
  RINGS.forEach(([r, n], ri) => { for (let k = 0; k < n; k++) {
    const a = (k + 0.5 * (ri % 2)) / n * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, PL, 7).translate(0, PL / 2, 0), pileMat); m.castShadow = true;
    m.position.set(Math.sin(a) * r, PB, Math.cos(a) * r); scene.add(m); piles.push({ m, ri, k, n });
  } });
  const pileT = p => wn.drive - 0.3 + p.ri * 0.55 + (p.k / p.n) * 0.5;   // drop time of each pile
  // measuring bar for the long pile
  const barMat = noClip(new THREE.MeshBasicMaterial({ color: 0xffd34a }));
  const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.12).translate(0, -0.5, 0), barMat); scene.add(mBar);
  const mTicks = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.12), barMat); scene.add(m); return m; });
  const LONGP = piles.filter(p => p.ri === 4 && p.m.position.z < 0.3 && p.m.position.x > 2).sort((a, b) => b.m.position.z - a.m.position.z)[0];   // outer-ring pile just behind the section

  // ---------------- the stone-and-brush mound ----------------
  const mound = new THREE.Group(); mound.position.copy(MD); scene.add(mound);
  const moundCore = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.6, BED + 0.7, 14, 1).translate(0, (BED + 0.7) / 2, 0), new THREE.MeshStandardMaterial({ map: stoneTex(9, 0.45), color: 0x9f988a, roughness: 1, flatShading: true }));
  moundCore.position.y = -BED; moundCore.castShadow = moundCore.receiveShadow = true; mound.add(moundCore);
  const moundTop = new THREE.Mesh(new THREE.CircleGeometry(3.25, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a8c5a, roughness: 1 })); moundTop.position.y = 0.71; mound.add(moundTop);
  const NFALL = 70, falls = [];
  { const rf = rng(41); for (let n = 0; n < NFALL; n++) { const brush = n % 3 === 0; const m = brush ? new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x8a7a4e, roughness: 1 })) : new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rf() * 0.3, 0), stoneMat); m.castShadow = true; scene.add(m); falls.push({ m, brush, a: rf() * Math.PI * 2, r: rf() * 3.2, ph: rf(), sp: rf() }); } }
  const moundTrees = [];
  for (let k = 0; k < 4; k++) { const tr = kit.tree(mound, [Math.cos(k * 1.7) * 1.6, 0.7, Math.sin(k * 1.7) * 1.6], 0.9 + 0.2 * (k % 2)); moundTrees.push(tr); }

  // ---------------- platform deck (wedges) ----------------
  const NDECK = 30, deck = [];
  for (let k = 0; k < NDECK; k++) {
    const g = new THREE.CylinderGeometry(RP, RP, 0.28, 3, 1, false, k / NDECK * Math.PI * 2, Math.PI * 2 / NDECK + 0.002).translate(0, -0.14, 0);
    const m = new THREE.Mesh(g, deckMat); m.castShadow = m.receiveShadow = true; scene.add(m); deck.push(m);
  }
  // the roundhouse
  const house = new THREE.Group(); scene.add(house);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RH, RH, WH, 48, 1, true, 0.13, Math.PI * 2 - 0.26).translate(0, WH / 2, 0), wattleMat);
  wall.position.y = PY; wall.castShadow = wall.receiveShadow = true; house.add(wall);
  const stakes = [];
  for (let k = 0; k < 40; k++) { const a = 0.15 + k / 40 * (Math.PI * 2 - 0.3); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, WH + 0.2, 5).translate(0, (WH + 0.2) / 2, 0), postMat); m.position.set(Math.sin(a) * (RH + 0.05), PY, Math.cos(a) * (RH + 0.05)); m.castShadow = true; house.add(m); stakes.push(m); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, WH + 0.3, 0.22).translate(0, (WH + 0.3) / 2, 0), postMat); m.position.set(s * 0.98, PY, RH * Math.cos(0.13)); house.add(m); stakes.push(m); }
  const roof = new THREE.Group(); roof.position.y = RY0; house.add(roof);
  { const c = new THREE.Mesh(new THREE.ConeGeometry(RR, RHT, 48, 1, true).translate(0, RHT / 2, 0), thatchMat); c.castShadow = c.receiveShadow = true; roof.add(c);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.8, 10).translate(0, 0.4, 0), new THREE.MeshStandardMaterial({ color: 0x8a7046, roughness: 1 })); cap.position.y = RHT - 0.6; roof.add(cap); }
  houseMats.push(postMat);
  // interior: hearth, family, cow, sheep, stores
  const interior = new THREE.Group(); scene.add(interior);
  const fireMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1c, emissive: 0xff6a1e, emissiveIntensity: 0.9, roughness: 1 });
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; kit.box(interior, [0.3, 0.14, 0.22], 0x8e877c, [Math.cos(a) * 0.7, PY, -2.6 + Math.sin(a) * 0.7]).rotation.y = -a; }
  const embers = [];
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.16), fireMat); m.position.set(Math.cos(k * 1.3) * 0.2, PY + 0.12, -2.6 + Math.sin(k * 1.3) * 0.2); m.rotation.y = k; interior.add(m); embers.push(m); }
  const fireLight = new THREE.PointLight(0xff9a4a, 0, 9, 1.5); fireLight.position.set(0, PY + 0.9, -2.6); interior.add(fireLight);
  const family = [];
  for (const [x, z, c, s] of [[-1.6, -3.4, 0x6a5a44, 1], [1.6, -3.6, 0x4f6a5a, 1], [0.9, -1.2, 0x7a4e3a, 0.65]]) { const p = kit.person(interior, [x, PY, z], s); p.children[0].material = kit.mat(c); family.push(p); }
  const cow = new THREE.Group(); cow.position.set(-4.6, PY, -2.2); cow.rotation.y = 0.5; interior.add(cow);
  kit.box(cow, [1.7, 0.8, 0.75], 0x6a4430, [0, 0.7, 0]);
  for (const [dx, dz] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) kit.box(cow, [0.16, 0.7, 0.16], 0x6a4430, [dx, 0, dz]);
  const cowHead = new THREE.Group(); cowHead.position.set(0.9, 1.05, 0); cow.add(cowHead); kit.box(cowHead, [0.5, 0.42, 0.42], 0x6a4430, [0.2, -0.2, 0]);
  for (const s of [-1, 1]) { const h = kit.box(cowHead, [0.06, 0.22, 0.06], 0xe8e0cc, [0.1, 0.08, s * 0.2]); h.rotation.x = s * 0.6; }
  for (const [x, z] of [[-5.6, -0.2], [-3.4, -0.6], [-2.6, -4.4], [-5.0, -4.0]]) kit.box(interior, [0.08, 0.9, 0.08], 0x806850, [x, PY, z]);
  kit.box(interior, [2.4, 0.06, 0.06], 0x806850, [-4.5, PY + 0.7, -0.4]).rotation.y = 0.2;
  const inSheep = [];
  for (const [x, z, r] of [[-2.2, -5.4, 0.4], [-3.4, -5.9, 2.0]]) { const g = new THREE.Group(); g.position.set(x, PY, z); g.rotation.y = r; interior.add(g); kit.box(g, [0.9, 0.55, 0.55], 0xeeeae0, [0, 0.28, 0]); const hd = new THREE.Group(); hd.position.set(0.5, 0.6, 0); g.add(hd); kit.box(hd, [0.3, 0.26, 0.24], 0x2a2a2a, [0.12, -0.08, 0]); inSheep.push(hd); }
  const sacks = [];
  for (const [x, z] of [[3.6, -3.4], [4.2, -2.6], [4.4, -3.9], [3.2, -4.6], [5.0, -1.6]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.8, 8).translate(0, 0.4, 0), new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 1 })); m.position.set(x, PY, z); interior.add(m); sacks.push(m); }
  for (const [x, z] of [[2.6, -5.4], [3.2, -5.8], [5.2, -3.6]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9a6a46, roughness: 0.9 })); m.scale.y = 1.2; m.position.set(x, PY + 0.35, z); interior.add(m); }
  kit.box(interior, [3.2, 0.12, 2.2], 0xb7a46a, [-4.4, PY, -2.2]);    // hay in the byre
  interior.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ---------------- walkway ----------------
  const walkSecs = [], walkPiles = [], posts = [], stumps = [];
  for (let k = 0; k < NW; k++) {
    const z0 = WZ0 + k * WSEG, z1 = z0 + WSEG, zc = (z0 + z1) / 2, y0 = deckY(z0), y1 = deckY(z1);
    const g = new THREE.Group(); g.position.set(0, y0, z0); scene.add(g);      // hinge at the platform end
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, WSEG + 0.02).translate(0, -0.07, WSEG / 2), walkMat); m.rotation.x = Math.atan2(y0 - y1, WSEG); m.castShadow = m.receiveShadow = true; g.add(m);
    walkSecs.push({ g, k, zc });
    for (const s of [-1, 1]) {
      const top = deckY(zc) - 0.1 + (s < 0 ? 1.0 : 0), bot = bedY(zc) - 1.4, L = top - bot;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, L, 6).translate(0, L / 2, 0), s < 0 ? postMat : pileMat); p.position.set(s * 0.75, bot, zc); p.castShadow = true; scene.add(p); walkPiles.push({ m: p, k, s });
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 1.3, 7).translate(0, 0.65, 0), new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1, emissive: 0xffc04a, emissiveIntensity: 0 })); st.position.set(s * 0.75, bedY(zc) - 0.35, zc); scene.add(st); stumps.push({ m: st, k, s });
    }
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5), postMat); scene.add(rail);
  { const a = V3(-0.75, deckY(WZ0) + 0.85, WZ0 + WSEG / 2), b = V3(-0.75, deckY(WZ1) + 0.85, WZ1 - WSEG / 2), d = b.clone().sub(a); rail.scale.y = d.length(); rail.position.copy(a).add(b).multiplyScalar(0.5); rail.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); rail.castShadow = true; }
  const secT = k => wn.walkLay - 0.4 + (NW - 1 - k) * 0.075;        // laid from the shore outwards

  // ---------------- canoe + fish ----------------
  const canoe = new THREE.Group(); scene.add(canoe);
  { const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 5.2, 10, 1, false, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6e5236, roughness: 0.95, side: THREE.DoubleSide })); hull.rotation.x = Math.PI; hull.position.y = 0.3; canoe.add(hull);
    for (const x of [-1.2, 1.1]) { const p = kit.person(canoe, [x, -0.25, 0], 0.75); p.children[0].material = kit.mat(x < 0 ? 0x7a4e3a : 0x4f6a5a); } }
  const paddles = [-1.2, 1.1].map(x => { const g = new THREE.Group(); g.position.set(x, 0.95, 0.35); canoe.add(g); kit.box(g, [0.06, 1.6, 0.06], 0x8a6a4a, [0, -1.2, 0]); kit.box(g, [0.25, 0.45, 0.05], 0x8a6a4a, [0, -1.25, 0]); return g; });
  canoe.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const fish = [];
  for (let n = 0; n < 5; n++) { const g = new THREE.Group(); scene.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb8c4c8, roughness: 0.4, metalness: 0.3 })); b.scale.set(2.2, 0.8, 0.7); g.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), b.material); tl.rotation.z = Math.PI / 2; tl.position.x = -0.45; g.add(tl); fish.push({ g, n }); }
  const ripples = [];
  for (let n = 0; n < 6; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 4, 32), noClip(new THREE.MeshBasicMaterial({ color: 0xe8f2f4, transparent: true, opacity: 0.5, depthWrite: false }))); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); ripples.push(m); }

  // ---------------- section faces (water + mud) ----------------
  const faceWaterMat = noClip(new THREE.MeshBasicMaterial({ color: 0x6f9db0, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
  const faceMudMat = noClip(new THREE.MeshStandardMaterial({ map: mudTex, color: 0xd8c8b4, roughness: 1, side: THREE.DoubleSide }));
  const shapeG = pts => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => sh.lineTo(p[0], p[1])); return new THREE.ShapeGeometry(sh); };
  const faceZ = new THREE.Group(); scene.add(faceZ);   // faces for the z-section (u = x)
  { const w = new THREE.Mesh(shapeG([[-200, -BED], [200, -BED], [200, 0], [-200, 0]]), faceWaterMat); w.renderOrder = 3; faceZ.add(w);
    faceZ.add(new THREE.Mesh(shapeG([[-200, -60], [200, -60], [200, -BED], [-200, -BED]]), faceMudMat));
    const band = new THREE.Mesh(new THREE.PlaneGeometry(400, 0.5), noClip(new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 }))); band.position.set(0, -BED - 0.3, 0.005); faceZ.add(band); }
  const faceX = new THREE.Group(); faceX.rotation.y = Math.PI / 2; scene.add(faceX);   // x-section, u = -z
  { const zw = RAMP0 + (SHORE - RAMP0) * BED / (BED + 0.8);
    const w = new THREE.Mesh(shapeG([[-zw, 0], [200, 0], [200, -BED], [-RAMP0, -BED]]), faceWaterMat); w.renderOrder = 3; faceX.add(w);
    faceX.add(new THREE.Mesh(shapeG([[200, -BED], [-RAMP0, -BED], [-SHORE, 0.8], [-200, 0.8], [-200, -60], [200, -60]]), faceMudMat)); }

  // buried finds (protrude from the z-section face; not clipped)
  const finds = [], ZC2 = -1.5;
  const findMat = (c, e = 0xffd070) => noClip(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, emissive: e, emissiveIntensity: 0 }));
  { const rf = rng(77);
    for (let k = 0; k < 6; k++) { const L = 2.5 + rf() * 3; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, L, 7), findMat(0x5e4630)); m.rotation.z = Math.PI / 2 + (rf() - 0.5) * 0.4; m.position.set(-8 + k * 3.1 + rf(), -BED - 0.5 - rf() * 1.4, ZC2 + 0.06); scene.add(m); finds.push({ m, kind: 'timber', i: k }); }
    for (let k = 0; k < 26; k++) { const nut = k % 2 === 0; const m = new THREE.Mesh(new THREE.SphereGeometry(nut ? 0.13 : 0.07, 8, 6), findMat(nut ? 0x8a5a2e : 0xd6b45a)); m.position.set(-9 + rf() * 18, -BED - 0.25 - rf() * 1.9, ZC2 + 0.06); scene.add(m); finds.push({ m, kind: nut ? 'nut' : 'seed', i: k }); } }
  const dish = new THREE.Group(); scene.add(dish);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.5, 0.28, 18, 1, true), noClip(new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.9, side: THREE.DoubleSide }))); dish.add(d);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 18), d.material); base.position.y = -0.14; dish.add(base);
    const butter = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 0.12, 18), noClip(new THREE.MeshStandardMaterial({ color: 0xf2d470, emissive: 0xffc23a, emissiveIntensity: 0.4, roughness: 0.6 }))); butter.position.y = -0.04; dish.add(butter); dish.userData.butter = butter; }
  const diver = new THREE.Group(); scene.add(diver);
  { const dm = noClip(new THREE.MeshStandardMaterial({ color: 0x2a3440, roughness: 0.8 }));
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.4, 8), dm); b.rotation.z = Math.PI / 2; diver.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), dm); h.position.x = 0.9; diver.add(h);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.3), noClip(new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x335566 }))); mask.position.set(1.06, 0.03, 0); diver.add(mask);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.8, 8), noClip(new THREE.MeshStandardMaterial({ color: 0xf2c14e }))); tank.rotation.z = Math.PI / 2; tank.position.set(0.1, 0.3, 0); diver.add(tank);
    const fins = []; for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(-0.7, 0, s * 0.12); diver.add(f); const fm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.22).translate(-0.45, 0, 0), dm); f.add(fm); fins.push(f); }
    diver.userData.fins = fins;
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 12, 1, true), noClip(new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }))); lamp.rotation.z = Math.PI / 2 + 0.6; lamp.position.set(1.4, -0.5, 0); diver.add(lamp); }

  // ---------------- tree-covered islets (today) ----------------
  const islets = [];
  const ISL = [[-62, -44, 4.5], [48, -70, 5], [-118, -96, 6], [96, -32, 4], [140, -130, 6], [-28, -150, 5.5], [24, -118, 4.5], [-160, -36, 5], [70, -190, 6]];
  const isTrMat = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
  ISL.forEach(([x, z, r], n) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.35, 1.2, 12).translate(0, -0.2, 0), new THREE.MeshStandardMaterial({ color: 0x8a8c5a, roughness: 1, flatShading: true })); g.add(base);
    const rt = rng(300 + n);
    for (let k = 0; k < 6; k++) { const a = rt() * Math.PI * 2, d = rt() * r * 0.7, s = 1.2 + rt() * 0.8; const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * s, 0), isTrMat); cr.material = new THREE.MeshStandardMaterial({ color: [0x5f8a4a, 0x6b9450, 0x58804a][k % 3], roughness: 1, flatShading: true }); cr.scale.y = 1.5; cr.position.set(Math.cos(a) * d, 0.4 + 2.6 * s, Math.sin(a) * d); g.add(cr); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    islets.push({ g, n });
  });

  // smoke from the roof
  const NP = 40;
  const smokeIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.22, depthWrite: false }), NP);
  smokeIM.frustumCulled = false; smokeIM.renderOrder = 5; scene.add(smokeIM);
  const rP = rng(33), puffs = []; for (let n = 0; n < NP; n++) puffs.push({ a: rP(), b: rP(), ph: rP(), v: 0.8 + rP() * 0.4 });
  // wind streaks (raft drifting)
  const _o = new THREE.Object3D();
  const NS = 70;
  const streakIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 2.0), noClip(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, fog: false })), NS);
  streakIM.frustumCulled = false; scene.add(streakIM);
  const rS = rng(66), streaks = []; for (let n = 0; n < NS; n++) streaks.push({ a: rS(), b: rS(), c: rS(), ph: rS(), v: 0.8 + rS() * 0.4 });

  // span bar (15 m)
  const spanMat = noClip(new THREE.MeshBasicMaterial({ color: 0xffd34a }));
  const span = new THREE.Group(); scene.add(span);
  const spanBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.14), spanMat); span.add(spanBar);
  const spanEnds = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), spanMat); span.add(m); return m; });

  // ---------------- Gus + caber ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const CAB = 2.7;
  const caber = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, CAB, 7), noClip(new THREE.MeshStandardMaterial({ color: 0xd0a874, roughness: 0.9 }))); caber.castShadow = true; scene.add(caber);
  const G1 = V3(0.15, deckY(ZG), ZG);
  const CAB_LAND = V3(-0.75, -0.9 + CAB / 2, WZ0 + 13 * WSEG);         // lands between two rail posts, in line with them

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    middle: wAt(/^middle/i, 0, 1.4), loch0: wAt(/^lo/i, 0, T1(0) - 0.4),
    raft: wAt(/^raft/i, 1, T1(1) - 0.5), float: wAt(/^float/i, 1, T1(1) - 1.0),
    gust: wAt(/^gust/i, 2, T0(2) + 1.2), drifts: wAt(/^drift/i, 2, T1(2) - 0.6),
    drive: wAt(/^drive/i, 3, T0(3) + 0.8), bed3: wAt(/^bed/i, 3, T1(3) - 0.4),
    seven: wAt(/^(seven|7)/i, 4, T0(4) + 1.4), hand: wAt(/^hand/i, 4, T1(4) - 0.4),
    scarce: wAt(/^scarce/i, 5, T0(5) + 1.0), stones: wAt(/^stones/i, 5, T0(5) + 1.6), island: wAt(/^island/i, 5, T1(5) - 0.9),
    platform: wAt(/^platform/i, 6, T0(6) + 1.2), top6: wAt(/^top/i, 6, T1(6) - 0.4),
    woven: wAt(/^woven/i, 7, T0(7) + 1.0), thatch: wAt(/^thatch/i, 7, T1(7) - 0.9),
    fifteen: wAt(/^(fifteen|15)/i, 8, T0(8) + 1.6), room: wAt(/^room/i, 8, T1(8) - 0.4),
    boat: wAt(/^boat/i, 9, T1(9) - 0.4),
    walkway: wAt(/^walkway/i, 10, T0(10) + 1.0), close: wAt(/^close/i, 10, T1(10) - 0.6),
    forty: wAt(/^(forty|40)/i, 11, T0(11) + 0.9), stumpsW: wAt(/^stump/i, 11, T0(11) + 1.6),
    safety: wAt(/^safety/i, 12, T0(12) + 2.0), animals: wAt(/^animal/i, 12, T1(12) - 1.4),
    waterW: wAt(/^water/i, 13, T0(13) + 1.3), fishW: wAt(/^fish/i, 13, T0(13) + 1.8),
    caber: wAt(/^caber/i, 14, T1(14) - 0.5), grabs: wAt(/^grab/i, 14, T0(14) + 1.2),
    flips: wAt(/^flip/i, 15, T0(15) + 0.2), upright: wAt(/^upright/i, 15, T0(15) + 2.2), others: wAt(/^other/i, 15, T1(15) - 0.4),
    mud: wAt(/^mud/i, 16, T0(16) + 1.6), rots: wAt(/^rot/i, 16, T0(16) + 2.4), timbers: wAt(/^timber/i, 16, T1(16) - 1.4), nuts: wAt(/^nut/i, 16, T1(16) - 0.9),
    dishW: wAt(/^dish/i, 17, T0(17) + 1.0), years: wAt(/^years/i, 17, T0(17) + 3.0), butter: wAt(/^butter/i, 17, T1(17) - 0.6),
    hundreds: wAt(/^hundred/i, 18, T0(18) + 1.2), islandsW: wAt(/^island/i, 18, T0(18) + 2.8), centuries: wAt(/^centur/i, 18, T1(18) - 0.6),
  });
  wn.walkLay = wn.walkway - 0.2;
  wn.lift = Math.max(wn.close - 0.3, wn.walkway + 1.4);
  Hh(lbl('MIDDLE OF A LOCH?', BLU), 0.5, T0(1), 0, YA, 0.11);
  Hh(lbl('RAFT HOUSE', WRM), wn.raft - 0.1, T0(2), 0, YA, 0.13);
  Hh(lbl('DRIFTING!', ORG), wn.drifts - 0.15, T0(3), 0, YA, 0.13);
  Hh(lbl('TIMBER PILES', YEL), wn.drive - 0.1, T0(4), 0, YA, 0.12);
  Hh(lbl('7–9 M LONG', YEL), wn.seven - 0.1, T0(5), 0, YA, 0.13);
  Hh(lbl('BY HAND', WRM), wn.hand - 0.15, T0(5), 0, YB, 0.11);
  Hh(lbl('STONE + BRUSH', WRM), wn.stones - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('ARTIFICIAL ISLAND', GRN), wn.island - 0.1, T0(6), 0, YB, 0.11);
  Hh(lbl('PLATFORM', YEL), wn.platform - 0.1, T0(7), 0, YA, 0.13);
  Hh(lbl('WOVEN WALLS', WRM), wn.woven - 0.1, T0(8), 0, YA, 0.12);
  Hh(lbl('THATCHED CONE', YEL), wn.thatch - 0.1, T0(8), 0, YB, 0.11);
  Hh(lbl('≈ 15 M ACROSS', YEL), wn.fifteen - 0.1, T0(9), 0, YA, 0.13);
  Hh(lbl('NO BOAT?', ORG), wn.boat - 0.25, T0(10), 0, YA, 0.13);
  Hh(lbl('NARROW WALKWAY', YEL), wn.walkway - 0.1, T0(11), 0, YA, 0.12);
  Hh(lbl('EASY TO CLOSE OFF', WRM), wn.close - 0.1, T0(11), 0, YB, 0.11);
  Hh(lbl('TODAY', WRM), T0(11) + 0.2, T0(12), 0, YA, 0.12);
  Hh(lbl('≈ 40 OAK STUMPS', YEL), wn.forty - 0.1, T0(12), 0, YB, 0.12);
  Hh(lbl('PROBABLY: SAFETY + STATUS', YEL), wn.safety - 0.1, T0(13), 0, YA, 0.11);
  Hh(lbl('ANIMALS + STORES CLOSE', WRM), wn.animals - 0.1, T0(13), 0, YB, 0.11);
  Hh(lbl('FRESH WATER', BLU), wn.waterW - 0.1, T0(14), 0, YA, 0.12);
  Hh(lbl('+ FISH', GRN), wn.fishW - 0.05, T0(14), 0, YB, 0.12);
  Hh(kit.bubble(scene, 'Perfect toss!', [0, 0, 0], 1), wn.others - 0.6, T0(16), -0.2, 0.62, 0.11);
  Hh(lbl('PRESERVED IN MUD', YEL), wn.mud - 0.1, T0(17), 0, YA, 0.12);
  Hh(lbl('TIMBERS, NUTS, SEEDS', WRM), wn.timbers - 0.1, T0(17), 0, YB, 0.11);
  Hh(lbl('≈ 2,500 YEARS OLD', YEL), wn.years - 0.1, T0(18), 0, YA, 0.12);
  Hh(lbl('BUTTER? (REPORTEDLY)', WRM), wn.butter - 0.15, T0(18), 0, YB, 0.11);
  Hh(lbl('HUNDREDS SURVIVE', YEL), wn.hundreds - 0.1, T0(19), 0, YA, 0.12);
  Hh(lbl('TREE-COVERED ISLANDS', GRN), wn.islandsW - 0.1, T0(19), 0, YB, 0.11);
  Hh(lbl('SCOTTISH CRANNOG'), T0(19) + 0.3, END + 1, 0, 1.3, 0.09);
  Hh(lbl('Iron Age loch dwelling · Loch Tay, Scotland', WRM), T0(19) + 0.8, T0(20), 0, 0.88, 0.065);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(20) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline helpers ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const builtPiles = t => t >= T0(SN.piles);
  const deckT = k => wn.platform - 0.5 + k * 0.05;
  const wallK = t => prog(t, wn.woven - 0.4, 1.0, ease.out);
  const roofK = t => prog(t, wn.thatch - 0.6, 0.6, ease.in);
  const today = t => t >= T0(SN.stumps) && t < T0(SN.why);
  const secMode = t => (t >= T0(SN.piles) && t < T0(SN.mound)) ? ['z', 0.4] : today(t) ? ['x', 2.4] : (t >= T0(SN.twist) && t < T0(SN.many)) ? ['z', ZC2] : null;
  const cutOn = t => t >= T0(SN.why) && t < T0(SN.fish);
  const isleK = (t, n) => prog(t, wn.islandsW - 1.2 + n * 0.12, 0.6, ease.back);
  const tToss = wn.flips - 0.1, TOSS = 1.35;

  // ---------------- per-frame update ----------------
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = 1500;
    lTex.offset.set(t * 0.004, t * 0.007);
    focusSun(0, 0, 0);
    const sm = secMode(t);
    if (sm) setSec(sm[0], sm[1]); else setSec(null);
    faceZ.visible = !!sm && sm[0] === 'z'; faceX.visible = !!sm && sm[0] === 'x';
    if (sm && sm[0] === 'z') faceZ.position.set(0, 0, sm[1]); if (sm && sm[0] === 'x') faceX.position.set(sm[1], 0, 0);
    cutP.constant = cutOn(t) ? 0.2 : 1e4;

    // ---- shore life ----
    villagers.forEach((p, n) => {
      if (t >= T0(SN.boat) && t < T0(SN.walk) && n === 0) { p.position.set(0.3, 0.8, SHORE + 0.8); p.rotation.y = Math.PI + 0.1 * Math.sin(t * 2); return; }
      const a = t * 0.3 + n * 1.6, [x, z] = [[-6, 36], [7, 38], [-12, 35], [14, 35]][n];
      p.position.set(x + 2.2 * Math.cos(a), 0.85 + Math.abs(Math.sin(t * 6 + n)) * 0.04, z + 1.0 * Math.sin(a)); p.rotation.y = -a - Math.PI / 2;
    });
    sheep.forEach(o => { o.hd.rotation.z = -0.5 + 0.3 * Math.sin(t * 1.4 + o.ph); });

    // ---- raft (S1-S2) ----
    const raftOn = t < T0(SN.piles);
    raft.visible = raftOn && t >= T0(SN.raft);
    if (raft.visible) {
      const drop = prog(t, T0(SN.raft), 0.6, ease.in), hutK = prog(t, Math.max(T0(SN.raft) + 0.6, wn.raft - 0.4), 0.4, ease.back);
      const dk = prog(t, wn.gust - 0.3, T0(SN.piles) - wn.gust + 0.3, ease.in);
      const gk = t >= T0(SN.drift) ? 1 : 0;
      raft.position.set(lerp(0, -16, dk), (1 - drop) * 6 + 0.06 * Math.sin(t * 2.2) + gk * 0.1 * Math.sin(t * 5.3), lerp(0, -9, dk));
      raft.rotation.set(0.04 * Math.sin(t * 1.7) + gk * 0.12 * Math.sin(t * 4.1), 0.4 * dk + 0.2 * dk * Math.sin(t * 2), 0.04 * Math.cos(t * 1.3) + gk * 0.14 * Math.sin(t * 3.3 + 1));
      raftHut.scale.set(1, Math.max(0.01, hutK), 1);
    }

    // ---- piles ----
    piles.forEach(p => {
      if (!builtPiles(t)) { p.m.visible = false; return; }
      const ta = pileT(p); p.m.visible = t >= ta - 0.6 || t >= T0(SN.long);
      const k = t >= T0(SN.long) ? 1 : prog(t, ta - 0.6, 0.6, ease.in);
      const bump = t > ta && t < ta + 0.3 ? 0.08 * Math.sin((t - ta) * 30) * (1 - (t - ta) / 0.3) : 0;
      p.m.position.y = PB + (1 - k) * 7 + bump;
      p.m.visible = p.m.visible && !today(t);
    });
    const barOn = t >= wn.seven - 0.5 && t < T0(SN.mound);
    mBar.visible = barOn; mTicks.forEach(m => { m.visible = barOn; });
    if (barOn) { const bk = prog(t, wn.seven - 0.5, 1.2, ease.inOut); const x = LONGP.m.position.x + 0.55, z = LONGP.m.position.z + 0.3; mBar.position.set(x, PT, z); mBar.scale.y = Math.max(0.01, PL * bk); mTicks[0].position.set(x, PT, z); mTicks[1].position.set(x, PT - PL * bk, z); }

    // ---- mound ----
    const mk = prog(t, wn.stones - 0.2, wn.island - wn.stones + 0.5, ease.inOut);
    mound.visible = t >= T0(SN.mound);
    moundCore.scale.set(1, Math.max(0.01, mk), 1); moundTop.visible = mk > 0.97;
    moundTrees.forEach((tr, k) => { const s = t >= T0(SN.many) ? isleK(t, k) : 0; tr.visible = s > 0.01; tr.scale.setScalar(Math.max(0.01, s) * (0.9 + 0.2 * (k % 2))); });
    falls.forEach((f, n) => {
      const on5 = t >= T0(SN.mound) && t < T0(SN.plat);
      f.m.visible = on5;
      if (!on5) return;
      const cyc = 1.1, p = ((t - T0(SN.mound)) / cyc + f.ph) % 1, topY = -BED + (BED + 0.7) * mk;
      f.m.position.set(MD.x + Math.cos(f.a) * f.r, lerp(7 + f.sp * 3, topY + 0.2, p * p), MD.z + Math.sin(f.a) * f.r);
      f.m.rotation.set(t * 2 + n, n, f.brush ? Math.PI / 2 : t);
      if (p > 0.92) f.m.scale.setScalar((1 - p) / 0.08); else f.m.scale.setScalar(1);
    });

    // ---- platform ----
    deck.forEach((m, k) => {
      if (t < T0(SN.plat)) { m.visible = false; return; }
      const dk = t >= T0(SN.house) ? 1 : prog(t, deckT(k), 0.45, ease.out);
      m.visible = dk > 0.01 && !today(t);
      const a = (k + 0.5) / NDECK * Math.PI * 2; m.position.set(Math.sin(a) * (1 - dk) * 8, PY + (1 - dk) * 3, Math.cos(a) * (1 - dk) * 8);
    });
    // ---- house ----
    const hb = t >= T0(SN.house);
    house.visible = hb && !today(t);
    const wk = t >= T0(SN.size) ? 1 : wallK(t); wall.scale.y = Math.max(0.01, wk); stakes.forEach(s => { s.scale.y = Math.max(0.01, wk); });
    const rk = t >= T0(SN.size) ? 1 : roofK(t); roof.visible = rk > 0.001 || t >= T0(SN.size); roof.position.y = RY0 + (1 - rk) * 9 + (t > wn.thatch && t < wn.thatch + 0.4 ? 0.12 * Math.sin((t - wn.thatch) * 25) * (1 - (t - wn.thatch) / 0.4) : 0);
    interior.visible = hb && !today(t) && (cutOn(t) || (t >= T0(SN.twist)));
    const fl = 0.8 + 0.2 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29); fireMat.emissiveIntensity = 0.7 + 0.4 * fl; fireLight.intensity = cutOn(t) ? 6 * fl : 0;
    cowHead.rotation.z = -0.2 + 0.18 * Math.sin(t * 1.9); inSheep.forEach((h, i) => { h.rotation.z = -0.4 + 0.3 * Math.sin(t * 2.3 + i); });
    family.forEach((p, i) => { p.rotation.y = 0.5 * Math.sin(t * 0.9 + i * 2); p.position.y = PY + Math.abs(Math.sin(t * 3 + i)) * 0.03; });
    // span bar
    const spOn = t >= wn.fifteen - 0.4 && t < T0(SN.boat);
    span.visible = spOn;
    if (spOn) { const sk = prog(t, wn.fifteen - 0.4, 0.7, ease.out); span.position.set(0, RY0 + 0.25, RP + 0.6); spanBar.scale.x = Math.max(0.01, 2 * RH * sk); spanEnds.forEach((m, i) => { m.position.set((i ? 1 : -1) * RH * sk, 0, 0); }); }

    // ---- walkway ----
    walkSecs.forEach(o => {
      const k = t < T0(SN.walk) ? 0 : t >= T0(SN.stumps) ? 1 : prog(t, secT(o.k), 0.4, ease.out);
      o.g.visible = k > 0.01 && !today(t);
      o.g.position.y = deckY(WZ0 + o.k * WSEG) + (1 - k) * 2.5;
      o.g.rotation.x = 0;
      if (o.k === 1 && t >= wn.lift && t < T0(SN.stumps)) o.g.rotation.x = -1.2 * Math.sin(Math.PI * prog(t, wn.lift, 1.6, ease.linear));
    });
    walkPiles.forEach(o => { const k = t < T0(SN.walk) ? 0 : t >= T0(SN.stumps) ? 1 : prog(t, secT(o.k) - 0.25, 0.35, ease.out); o.m.visible = k > 0.01 && !today(t); o.m.scale.y = Math.max(0.01, k); });
    rail.visible = t >= secT(0) + 0.3 && t >= T0(SN.walk) && !today(t);
    stumps.forEach(o => { o.m.visible = today(t); if (!o.m.visible) return; const ta = wn.forty - 0.6 + (NW - 1 - o.k) * 0.06; o.m.material.emissiveIntensity = 0.9 * prog(t, ta, 0.25, ease.out); });

    // ---- canoe + fish ----
    const cOn = t >= T0(SN.fish) - 0.01 && t < T0(SN.gag1);
    canoe.visible = cOn;
    if (cOn) { const u = (t - T0(SN.fish)) / (T0(SN.gag1) - T0(SN.fish)); canoe.position.set(lerp(-7, 5, u), 0.02 * Math.sin(t * 3), -17.0); canoe.rotation.set(0.02 * Math.sin(t * 2.4), 0, 0.02 * Math.sin(t * 3)); paddles.forEach((g, i) => { g.rotation.z = 0.6 * Math.sin(t * 4 + i * 1.5); }); }
    fish.forEach(o => {
      const ta = wn.fishW - 0.3 + o.n * 0.35, u = (t - ta) / 0.8;
      o.g.visible = cOn && u > 0 && u < 1;
      if (!o.g.visible) return;
      const x0 = -4 + o.n * 2.0, z0 = -15.2 - (o.n % 2) * 0.8;
      o.g.position.set(x0 + 1.2 * u, -0.2 + 1.4 * Math.sin(Math.PI * u), z0); o.g.rotation.set(0, 0, 1.6 * (0.5 - u));
    });

    // ---- islets ----
    islets.forEach(o => { const k = t >= T0(SN.many) ? isleK(t, o.n) : 0; o.g.visible = k > 0.01; o.g.scale.setScalar(Math.max(0.01, k)); });

    // ---- section finds, diver, dish ----
    const sec2 = t >= T0(SN.twist) && t < T0(SN.many);
    finds.forEach(f => { f.m.visible = sec2; if (!sec2) return; const ta = f.kind === 'timber' ? wn.timbers - 0.4 + f.i * 0.1 : wn.nuts - 0.6 + f.i * 0.04; const g = prog(t, ta, 0.3, ease.out); f.m.material.emissiveIntensity = 0.5 * g * (0.8 + 0.2 * Math.sin(t * 6 + f.i)); });
    diver.visible = sec2;
    if (sec2) { const u = (t - T0(SN.twist)) / (T0(SN.many) - T0(SN.twist)); diver.position.set(lerp(9, -2.5, ease.out(clamp(u * 1.3))), -1.6 + 0.15 * Math.sin(t * 1.7), ZC2 + 0.9); diver.rotation.set(0.15 * Math.sin(t * 1.3), Math.PI, -0.15); diver.userData.fins.forEach((f, i) => { f.rotation.z = 0.45 * Math.sin(t * 7 + i * Math.PI); }); }
    dish.visible = t >= T0(SN.dish) && t < T0(SN.many);
    if (dish.visible) { const dk = prog(t, wn.dishW - 0.2, 1.6, ease.inOut); dish.position.set(-0.6, lerp(-BED - 0.9, -1.4, dk), ZC2 + 0.7); dish.rotation.set(0.5 * dk + 0.08 * Math.sin(t * 2), t * 0.6, 0); dish.userData.butter.material.emissiveIntensity = 0.3 + 0.5 * prog(t, wn.butter - 0.4, 0.4) * (0.8 + 0.2 * Math.sin(t * 8)); }

    // ---- Gus ----
    let gOn = false;
    caber.visible = false;
    if (t >= T0(SN.gag1) && t < T0(SN.twist)) {
      gOn = true; fold();
      gus.position.copy(G1); gus.rotation.set(0, -Math.PI / 2, 0);
      const lift = prog(t, wn.grabs - 0.1, 1.4, ease.inOut);
      caber.visible = true;
      if (t < tToss) {
        // heave the caber from flat on the deck to upright, wobbling
        const wob = 0.18 * Math.sin(t * 7) * prog(t, wn.grabs + 1.0, 0.4);
        const ang = (1 - lift) * (Math.PI / 2) + wob;           // 0 = upright
        const base = V3(G1.x - 0.05, G1.y + 0.35 * lift, G1.z + 0.42);
        caber.position.set(base.x, base.y + Math.cos(ang) * CAB / 2, base.z + Math.sin(ang) * CAB / 2);
        caber.rotation.set(ang, 0, 0);
        gus.position.y = G1.y + 0.04 * Math.abs(Math.sin(t * 9)) * lift;
        gus.rotation.z = 0.1 * Math.sin(t * 7) * lift;
        head.rotation.set(0, 0, 0.35 * lift);
        wings.forEach(c => { c.scale.set(1, 1, 1); c.rotation.x = c.userData.side * (0.9 + 0.2 * lift); });
      } else {
        const u = clamp((t - tToss) / TOSS), q = ease.inOut(u);
        const A = V3(G1.x - 0.05, G1.y + 0.35 + CAB / 2, G1.z + 0.42);
        if (u < 1) {
          caber.position.set(lerp(A.x, CAB_LAND.x, q), lerp(A.y, CAB_LAND.y, q) + 3.0 * Math.sin(Math.PI * u), lerp(A.z, CAB_LAND.z, q));
          caber.rotation.set(Math.PI * 2 * q, 0, 0);
        } else {
          const d = t - tToss - TOSS; caber.position.copy(CAB_LAND); caber.rotation.set(0.12 * Math.sin(d * 12) * Math.exp(-d * 3), 0, 0.05 * Math.sin(d * 9) * Math.exp(-d * 3));
        }
        const look = prog(t, tToss, 0.5);
        gus.rotation.y = -Math.PI / 2 + 0.5 * look;
        head.rotation.set(0, 0.2 * look, 0.3 * (1 - u) + (u >= 1 ? -0.1 : 0));
        if (t > tToss + TOSS + 0.1) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); gus.position.y = G1.y + Math.abs(Math.sin(t * 8)) * 0.12; }
        else fold();
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GEND).add(V3(0.6 * (1 - landK), 0.3 * Math.sin(landK * Math.PI), 0.6 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
    ripples.forEach((m, i) => {
      const ta = tToss + TOSS + i * 0.25, d = t - ta;
      m.visible = t >= T0(SN.gag2) && t < T0(SN.twist) && d > 0 && d < 1.6;
      if (!m.visible) return; const s = 0.2 + d * 1.1; m.scale.set(s, s, 1); m.position.set(CAB_LAND.x, 0.03, CAB_LAND.z); m.material.opacity = 0.5 * (1 - d / 1.6);
    });
  });

  // ---------------- camera ----------------
  const fA = t => lerp(0.92, 1.24, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 2.2 : 1.3; const sh = t >= T0(SN.follow) ? 1 : 1.6; cam.rotateY(sh * end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(sh * end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) { cam.rotateZ(0.1 * Math.sin(t * 2.6)); cam.rotateY(0.2 * Math.sin(t * 4.3)); cam.rotateX(0.05 * Math.sin(t * 4.1)); } cam.updateMatrixWorld(); });
  // smoke + wind streaks
  dir.post.push((t, cam) => {
    const smOn = t >= T0(SN.size) && !today(t) && !(t >= T0(SN.twist) && t < T0(SN.many));
    smokeIM.visible = smOn;
    if (smOn) { puffs.forEach((o, n) => { const p = (o.ph + t / 4 * o.v) % 1; const s = (0.3 + 1.2 * p) * Math.min(1, (1 - p) / 0.25, p / 0.1); _o.position.set((o.a - 0.5) * 1.2 + 2.5 * p, RY0 + RHT - 0.3 + 4 * ease.out(p), (o.b - 0.5) * 1.2 + 1.5 * p); _o.rotation.set(0, 0, 0); _o.scale.set(s, s * 0.75, s); _o.updateMatrix(); smokeIM.setMatrixAt(n, _o.matrix); }); smokeIM.instanceMatrix.needsUpdate = true; }
    const stOn = t >= wn.gust - 0.5 && t < T0(SN.piles);
    streakIM.visible = stOn;
    if (stOn) { streaks.forEach((o, n) => { const p = (o.ph + t * 0.55 * o.v) % 1, sc = Math.min(clamp(p / 0.08), clamp((1 - p) / 0.08)); _o.position.set(raft.position.x + (o.a - 0.5) * 14 + lerp(8, -8, p), 0.3 + o.b * 3.5, raft.position.z + (o.c - 0.5) * 14 + lerp(5, -5, p)); _o.rotation.set(0, Math.atan2(16, 10), 0); _o.scale.set(1, 1, Math.max(0.02, sc)); _o.updateMatrix(); streakIM.setMatrixAt(n, _o.matrix); }); streakIM.instanceMatrix.needsUpdate = true; }
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const hookPos = cat([[-80, 0.9, 27.5], [-62, 0.95, 27.6], [-46, 1.0, 27.4], [-30, 1.1, 27.1], [-17, 1.3, 26.4], [-8, 1.8, 24.6]]);
  const hookLook = cat([[-62, 0.9, 27.6], [-46, 0.9, 27.4], [-30, 0.9, 27.1], [-17, 1.0, 26.2], [-6, 1.0, 21], [0, 1.0, 4]]);
  const dk1 = t => prog(t, wn.gust - 0.3, T0(SN.piles) - wn.gust + 0.3, ease.in);
  dir
    // S0 hook: skim through the reed bed along the shore, swing out to the open loch
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 72 })
    // S1-S2 the raft hut drops in, then the wind pushes it off (camera follows)
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), d = dk1(t), rx = lerp(0, -16, d), rz = lerp(0, -9, d), a = lerp(0.2, 2.3, k); return { pos: [rx + Math.sin(a) * lerp(6.8, 5.0, k), lerp(2.4, 1.4, k), rz + Math.cos(a) * lerp(6.8, 5.0, k)], look: [rx, 0.9, rz] }; }, { fov: 62 })
    // S3-S4 section through the loch: piles drop into the bed, then a tilt down one long pile
    .follow(T0(3), (t, u) => {
      if (t < T0(SN.long)) { const k = ease.cruise(prog(t, T0(3), T0(4) - T0(3), ease.linear)); return { pos: [lerp(-4.5, 2.5, k), lerp(-0.4, -1.8, k), lerp(7.5, 5.5, k)], look: [lerp(-2, 0.5, k), lerp(-1.2, -2.4, k), -2] }; }
      const k = ease.cruise(prog(t, T0(4), T0(5) - T0(4), ease.linear)), x = LONGP.m.position.x; return { pos: [x + lerp(4.2, 0.8, k), lerp(1.8, -6.4, k), lerp(7.5, 4.0, k)], look: [x + 0.3, lerp(0.6, -7.6, k), 0.0] };
    }, { fov: 58 })
    // S5 the stone-and-brush mound rises out of the water
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(-0.5, 0.3, k); return { pos: [MD.x + Math.sin(a) * lerp(12, 9.5, k), lerp(3.4, 2.6, k), MD.z + Math.cos(a) * lerp(12, 9.5, k)], look: [MD.x, lerp(1.2, 0.8, k), MD.z] }; }, { fov: 62 })
    // S6 platform wedges slide across the pile tops
    .follow(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 0.2, k); return { pos: [Math.sin(a) * lerp(15, 12.5, k), lerp(3.6, 4.6, k), Math.cos(a) * lerp(15, 12.5, k)], look: [0, PY - 0.5, 0] }; }, { fov: 64 })
    // S7 wattle wall rises, the thatched cone drops on
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(-0.95, 0.45, k); return { pos: [Math.sin(a) * lerp(15, 12.5, k), lerp(2.6, 4.4, k), Math.cos(a) * lerp(15, 12.5, k)], look: [0, lerp(2.6, 4.6, k), 0] }; }, { fov: 66 })
    // S8 rise over the roof as the 15 m bar stretches across the front
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(9, -6, k), lerp(4.0, 14, k), lerp(20, 13, k)], look: [0, lerp(4, 3.0, k), 0] }; }, { fov: 64 })
    // S9 behind a villager on the shore, looking out at the house
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-8.5, 2.0, k), lerp(2.2, 2.6, k), lerp(SHORE + 7.0, SHORE + 3.8, k)], look: [lerp(-1.5, 0, k), 2.8, 0] }; }, { fov: 56 })
    // S10 track along the walkway as it is laid out from the shore, then the lifting section
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(3.4, 2.6, k), lerp(2.3, 2.9, k), lerp(30, 12.0, k)], look: [lerp(-0.5, -0.2, k), lerp(1.2, 1.6, k), lerp(20, 6, k)] }; }, { fov: 64 })
    // S11 x-section along the walkway line: stumps on the loch bed light up
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6.6, 4.4, k), lerp(-1.2, -2.1, k), lerp(27, 12, k)], look: [0, -BED + 0.5, lerp(24, 10, k)] }; }, { fov: 66 })
    // S12 cutaway of the house: family, cow, sheep, stores
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5, 5, k), lerp(6.8, 5.6, k), lerp(5.4, 4.2, k)], look: [lerp(-1.2, 0.8, k), PY + 1.0, -6.0] }; }, { fov: 66 })
    // S13 low by the water: a dugout glides past the piles, fish jump
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-9, 7, k), lerp(0.9, 1.3, k), lerp(-21.6, -20.8, k)], look: [lerp(-6, 5, k), 0.5, -15] }; }, { fov: 60 })
    // S14-S15 Gus and the caber, side-on from the water
    .follow(T0(14), (t, u) => {
      if (t < T0(SN.gag2)) { const k = ease.cruise(prog(t, T0(14), T0(15) - T0(14), ease.linear)); return { pos: [lerp(2.9, 2.2, k), G1.y + lerp(0.6, 1.0, k), ZG + lerp(-0.9, 1.1, k)], look: [0, G1.y + lerp(0.45, 0.85, k), ZG + 0.45] }; }
      const k = ease.cruise(prog(t, T0(15), T0(16) - T0(15), ease.linear)); return { pos: [lerp(5.6, 4.6, k), G1.y + lerp(1.8, 0.9, k), ZG + lerp(0.2, 2.2, k)], look: [-0.3, G1.y + lerp(1.4, 0.6, k), ZG + lerp(1.0, 1.6, k)] };
    }, { fov: 56 })
    // S16-S17 section through the mud under the house: finds glow, a diver, the dish rises
    .follow(T0(16), (t, u) => {
      if (t < T0(SN.dish)) { const k = ease.cruise(prog(t, T0(16), T0(17) - T0(16), ease.linear)); return { pos: [lerp(6, -3.5, k), lerp(-1.3, -3.0, k), ZC2 + lerp(10.5, 8, k)], look: [lerp(1, -1, k), lerp(-3.2, -4.4, k), ZC2] }; }
      const k = ease.cruise(prog(t, T0(17), T0(18) - T0(17), ease.linear)); return { pos: [lerp(1.5, -0.6, k), lerp(-3.4, -1.4, k), ZC2 + lerp(6.0, 4.8, k)], look: [-0.6, lerp(-3.6, -1.6, k), ZC2] };
    }, { fov: 56 })
    // S18 rise high over the shore: tree-covered islands pop up across the loch
    .follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(10, 30, k), lerp(5.5, 42, k), lerp(33, 60, k)], look: [lerp(0, -10, k), 0, lerp(-10, -60, k)] }; }, { fov: 64 })
    // S19 golden orbit around the crannog
    .follow(T0(19), (t, u) => { const k = ease.cruise(u), a = lerp(-0.5, 1.0, k); return { pos: [Math.sin(a) * lerp(15, 11.8, k), lerp(4.6, 3.8, k), Math.cos(a) * lerp(15, 11.8, k)], look: [0, lerp(4, 3.4, k), 0] }; }, { fov: 62 })
    // S20 Gus on the walkway, camera gliding alongside
    .follow(T0(20), (t, u) => {
      const d = lerp(3.7, 3.25, clamp((t - T0(20)) / (END - T0(20)))), cy = GEND.y + 0.77;
      const [dx, dz] = camDirF(t);
      return { pos: [GEND.x + dx * d, cy, GEND.z + dz * d], look: [GEND.x, cy, GEND.z] };
    }, { fov: 34 });

  dir.punch([wn.middle, wn.raft, wn.drifts, wn.drive, wn.seven, wn.island, wn.platform, wn.thatch, wn.fifteen, wn.boat, wn.close, wn.forty, wn.safety, wn.fishW, wn.caber, wn.others, wn.mud, wn.years, wn.butter, wn.hundreds, T0(19) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.drive, type: 'thud' }, { t: wn.drive + 0.55, type: 'thud' }, { t: wn.thatch, type: 'thud' }, { t: wn.seven, type: 'ding' }, { t: wn.fifteen, type: 'ding' }, { t: tToss + TOSS, type: 'thud' }, { t: wn.others, type: 'ding' }, { t: wn.years, type: 'ding' }, { t: T0(19) + 0.3, type: 'ding' });

  // ---------------- clipping assignment ----------------
  const seen = new Set();
  scene.traverse(o => {
    if (!(o.isMesh || o.isInstancedMesh) || o.isSprite) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (!m || seen.has(m) || m.userData.noClip) return; seen.add(m);
      m.clippingPlanes = houseMats.includes(m) ? [secP, cutP] : [secP];
    });
  });
  // keep Gus and the kit-made extras visible regardless (kit.mat is shared, so they follow the section too: never in a section shot)

  // ---------------- camera safety check ----------------
  const inBox = (p, b) => p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5];
  const blocked = (p, t) => {
    const sm = secMode(t);
    const cutAway = sm ? (sm[0] === 'z' ? p.z > sm[1] + 0.3 : p.x > sm[1] + 0.3) : false;
    if (!cutAway) {
      if (p.y < 0.3) return 'water';
      const r = Math.hypot(p.x, p.z);
      if (house.visible && r < RR + 0.4 && p.y < RY0 + RHT * (1 - r / (RR + 0.4)) + 0.5 && !(cutOn(t) && p.z > 0.4)) return 'house';
      if (deck[0].visible && r < RP + 0.3 && p.y < PY + 0.4) return 'platform';
      if (piles[0].m.visible && r < RP + 0.3 && p.y < PY + 0.3) return 'piles';
      if (walkSecs[NW - 1].g.visible && Math.abs(p.x) < 1.2 && p.z > WZ0 && p.z < WZ1 && p.y < deckY(p.z) + 1.3) return 'walkway';
    }
    if (p.z > SHORE - 2 && p.y < 1.1 + (p.z > SHORE ? 0.8 : 0)) return 'shore';
    if (mound.visible && Math.hypot(p.x - MD.x, p.z - MD.z) < 6.5 && p.y < 2.5) return 'mound';
    if (raft.visible && p.distanceTo(raft.position) < 3.2 && p.y < 3.5) return 'raft';
    if (canoe.visible && p.distanceTo(canoe.position) < 3.2) return 'canoe';
    if (gus.visible && p.distanceTo(gus.position) < 0.6) return 'gus';
    for (const b of occB) if (inBox(p, b)) return 'box';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`scottish-crannog: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`scottish-crannog: camera check done, ${nBlk} blocked samples`);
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
      console.error(`scottish-crannog: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

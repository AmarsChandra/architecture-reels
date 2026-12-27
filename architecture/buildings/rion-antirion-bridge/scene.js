// Rion-Antirion Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: 1 unit = 1 m. x runs Antirion (−) -> Rion (+); the strait runs along z. Sea level y = 0, seabed y = −65.
// Section views cut the sea and seabed at z = 0 (everything with clipMat disappears for z < 0); cameras stay above the water at z < 0.
import { withFollow, colorMesh, colorGeo, vcMat, beam, truck, tug, ferry, soilTexture, waterFaceTexture, gravelTexture, barge } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const atS = (re, i, fb) => at(re, T0(i), fb ?? T0(i) + D(i) * 0.5);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  renderer.localClippingEnabled = true;
  camera.near = 1; camera.far = 9000; camera.updateProjectionMatrix();

  // ---------------- layout ----------------
  const BED = -65, GTOP = -61, SHORE = 1440, DECK = 52, DW = 24;
  const PX = [-840, -280, 280, 840], HP = 280, DEND = 1126;
  const secOn = t => inS(t, 1, 4) || inS(t, 6, 8) || inS(t, 11, 13);
  const bridgeOn = t => t >= T0(12);

  // ---------------- cutaway plane ----------------
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6), CLIP = [cutPlane];
  const clipMat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.85, metalness: o.metalness ?? 0, transparent: !!o.transparent, opacity: o.opacity ?? 1, clippingPlanes: CLIP, map: o.map || null });

  // ---------------- sea ----------------
  const waterMat = clipMat(0x4f9cc4, { roughness: 0.35, metalness: 0.1 });
  waterMat.polygonOffset = true; waterMat.polygonOffsetFactor = 2; waterMat.polygonOffsetUnits = 8;   // keep surface flecks from z-fighting
  const hookChop = [], whitecaps = [];
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * SHORE + 10, 40000, 48, 400), waterMat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); }
  {
    const rf = rng(321), o = new THREE.Object3D();
    const add = (n, geo, col, y, [x0, x1, z0, z1] = [-SHORE, SHORE, -1500, 1500]) => {
      const fm = new THREE.InstancedMesh(geo, clipMat(col, { roughness: 0.5 }), n);
      for (let i = 0; i < n; i++) { o.position.set(x0 + rf() * (x1 - x0), y, z0 + rf() * (z1 - z0)); o.rotation.set(0, rf() * 0.6 - 0.3, 0); o.scale.set(0.5 + rf() * 1.2, 1, 1); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); }
      fm.frustumCulled = false; scene.add(fm); return fm;
    };
    add(45000, new THREE.BoxGeometry(4, 0.08, 0.6), 0xe4f5fa, 0.16);
    add(30000, new THREE.BoxGeometry(3.4, 0.06, 0.9), 0x2f7aa5, 0.12);
    // dense chop along the hook flight path
    hookChop.push(add(22000, new THREE.BoxGeometry(1.3, 0.05, 0.22), 0xeef9fc, 0.17, [-420, 300, -260, -60]), add(14000, new THREE.BoxGeometry(1.2, 0.04, 0.35), 0x2b6f99, 0.13, [-420, 300, -260, -60]));
    // big whitecaps that read from the air
    whitecaps.push(add(14000, new THREE.BoxGeometry(9, 0.3, 2.2), 0xf2fafc, 0.3, [-SHORE, SHORE, -2200, 2600]), add(9000, new THREE.BoxGeometry(8, 0.25, 3), 0x2a6c96, 0.22, [-SHORE, SHORE, -2200, 2600]));
  }

  // ---------------- section faces (z = 0) ----------------
  const ground = new THREE.Group(); scene.add(ground);               // everything that shakes in the quake
  const waterFace = new THREE.Mesh(new THREE.PlaneGeometry(2 * SHORE, -BED), new THREE.MeshBasicMaterial({ map: waterFaceTexture([12, 1]), transparent: true, opacity: 0.62, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  waterFace.position.set(0, BED / 2, 0); waterFace.renderOrder = 2; scene.add(waterFace);
  const surfLine = kit.box(scene, [2 * SHORE, 0.5, 0.5], 0xd8f0fa, [0, -0.25, 0]);
  const soilFace = new THREE.Mesh(new THREE.PlaneGeometry(2 * SHORE + 200, 220), new THREE.MeshStandardMaterial({ map: soilTexture(3, [14, 1]), roughness: 0.95, side: THREE.DoubleSide }));
  soilFace.position.set(0, BED - 110, 0); ground.add(soilFace);
  const bedLine = kit.box(ground, [2 * SHORE + 200, 1.2, 0.6], 0x6a5440, [0, BED - 0.6, -0.2]);
  const seabed = new THREE.Mesh(new THREE.PlaneGeometry(2 * SHORE + 200, 9000, 40, 120), clipMat(0x8f7656, { roughness: 0.95 }));
  seabed.rotation.x = -Math.PI / 2; seabed.position.y = BED; seabed.receiveShadow = true; ground.add(seabed);
  { // a few seabed rocks / ripples behind the cut, seen through the water face
    const r = rng(9), L = [];
    for (let i = 0; i < 500; i++) L.push({ s: [2 + r() * 5, 0.6 + r(), 1 + r() * 3], p: [-SHORE + r() * 2 * SHORE, BED + 0.2, 3 + r() * 160], c: [0x7d664b, 0x9a8264, 0x6f5a43][i % 3], ry: r() * 3 });
    const m = colorMesh(ground, L, vcMat()); m.material.clippingPlanes = CLIP;
  }
  const sectionParts = [waterFace, surfLine, soilFace, bedLine];
  const NB = 700, bub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshBasicMaterial({ color: 0xe8f7fd, transparent: true, opacity: 0.8 }), NB);
  bub.frustumCulled = false; scene.add(bub); sectionParts.push(bub);
  const bubD = (() => { const r = rng(55); return [...Array(NB)].map(() => ({ x: HP - 260 + r() * 520, y0: r() * 64, v: 3 + r() * 4, s: 0.4 + r() * 1.1, z: -1 - r() * 6 })); })();

  // ---------------- land: Antirion (west, x < −SHORE) and Rion (east) ----------------
  const landA = new THREE.Group(), landR = new THREE.Group(); scene.add(landA, landR);
  const LAND = 0xd9ccb0, GRASS = 0xa9c27a;
  const landBox = (g, x0, x1, z0, z1, top = 6, bot = -120, c = LAND) => kit.box(g, [x1 - x0, top - bot, z1 - z0], c, [(x0 + x1) / 2, bot, (z0 + z1) / 2]);
  // Antirion has the dry dock cut into it at x −1640..−1450, z 150..310
  const DK = { x0: -1640, x1: -1450, z0: 150, z1: 310, floor: -14 };
  landBox(landA, -20000, DK.x0, -20000, 20000);
  landBox(landA, DK.x0, -SHORE, -20000, DK.z0); landBox(landA, DK.x0, -SHORE, DK.z1, 20000);
  landBox(landA, DK.x0, DK.x1, DK.z0, DK.z1, DK.floor, -120, 0xb9b4aa);
  landBox(landR, SHORE, 20000, -20000, 20000);
  kit.plane(landA, [18000, 40000], GRASS, [-SHORE - 260 - 9000, 6.25, 0]);
  kit.plane(landR, [18000, 40000], GRASS, [SHORE + 260 + 9000, 6.25, 0]);
  // white towns with terracotta roofs, trees, hills
  function town(g, x0, x1, z0, z1, seed, n) {
    const r = rng(seed), L = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), w = 9 + r() * 10, d = 8 + r() * 8, h = 5 + Math.floor(r() * 3) * 3.2, ry = Math.floor(r() * 4) * 0.4;
      if (z > DK.z0 - 40 && z < DK.z1 + 40 && x > DK.x0 - 60 && x < -SHORE) continue;
      if (Math.abs(z) < 30) continue;
      L.push({ s: [w, h, d], p: [x, 6 + h / 2, z], c: [0xf6f3ec, 0xf1e9d8, 0xffffff, 0xeadfca][i % 4], ry });
      L.push({ s: [w + 0.8, 1.6, d + 0.8], p: [x, 6 + h + 0.8, z], c: [0xc8643c, 0xb5562f, 0xd27a4a][i % 3], ry });
    }
    colorMesh(g, L);
  }
  town(landA, -2100, -1470, -700, 700, 11, 260); town(landR, 1470, 2100, -800, 700, 13, 300);
  { const r = rng(5);
    for (let i = 0; i < 90; i++) { const x = -1480 - r() * 700, z = -900 + r() * 1800, sc = 2 + r() * 2; if (x > DK.x0 - 30 && z > DK.z0 - 30 && z < DK.z1 + 30) continue; kit.tree(landA, [x, 6, z], sc); }
    for (let i = 0; i < 90; i++) kit.tree(landR, [1480 + r() * 700, 6, -900 + r() * 1800], 2 + r() * 2);
    const hills = [];
    for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = s * (1750 + r() * 900), z = -2600 + r() * 5200, h = 90 + r() * 220, rad = 160 + r() * 200;
      if (s < 0 && x > -2000 && z > -50 && z < 500) continue; if (Math.abs(z) < 120) continue;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), kit.mat([0x9fb27a, 0x8fa56c, 0xb0b98a, 0xc2b48c][i % 4])); m.position.set(x, 6 + h / 2, z); m.rotation.y = r() * 3; (s < 0 ? landA : landR).add(m); }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (2300 + r() * 1500), z = -2500 + r() * 5000, h = 250 + r() * 500, rad = 400 + r() * 500;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), kit.mat([0x9fb27a, 0x8fa56c, 0xb0b98a][i % 3])); m.position.set(x, 6 + h / 2, z); m.rotation.y = r() * 3; (s < 0 ? landA : landR).add(m); }
  }
  // ferry quays
  for (const [g, x] of [[landA, -SHORE - 10], [landR, SHORE + 10]]) for (const z of [-360, -300]) kit.box(g, [60, 3, 12], 0xcfc9bd, [x + Math.sign(x) * -20, 4, z]);

  // ---------------- ferries + tugs ----------------
  const ferries = [0, 1, 2].map(i => ferry(scene, 56));
  const ferX = (i, t) => { const per = 120, u = wrap(t / per + i / 3, 0, 1), k = u < 0.5 ? u * 2 : 2 - u * 2; return lerp(-1330, 1330, k); };
  const ferDir = (i, t) => (wrap(t / 120 + i / 3, 0, 1) < 0.5 ? 1 : -1);
  const ferZ = i => [-330, -250, -420][i];
  const hookFerry = ferry(scene, 60);

  // ---------------- pile driver (S1–S3) ----------------
  const pd = barge(scene, 46, 22); pd.position.set(HP + 4, 0, 16);
  const leader = colorMesh(scene, [{ s: [5, 60, 5], p: [0, 30, 0], c: 0xe86a5c }, beam([0, 2, 12], [0, 50, 0], 2, 2, 0xe86a5c)]); leader.position.set(HP - 6, 2.5, 6);
  const pileGeo = new THREE.CylinderGeometry(3.6, 3.6, 90, 14); pileGeo.translate(0, -45, 0);
  const pile = new THREE.Mesh(pileGeo, kit.mat(0xe0613a, { roughness: 0.6 })); pile.castShadow = true; scene.add(pile);
  const hammer = kit.box(scene, [7, 9, 7], 0x3a3f47, [0, 0, 0]);
  const puffs = [...Array(14)].map((_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), kit.mat(0x7a6247)); scene.add(m); return m; });
  const dimRod = (len) => kit.rod(scene, [0, 0, 0], [0, -len, 0], 0.6, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.8 });
  const dim65 = dimRod(65), dim100 = dimRod(100);
  const lbl65 = kit.label(scene, '65 m DEEP', [0, 0, 0], 20);
  const lblNoRock = kit.label(scene, 'NO ROCK', [0, 0, 0], 22, { color: '#ffd94a' });
  const lbl100 = kit.label(scene, '100 m+', [0, 0, 0], 18);

  // ---------------- stiff pier (S4) ----------------
  const stiff = new THREE.Group(); ground.add(stiff); stiff.position.set(HP, BED, 0);
  const stiffTop = new THREE.Group(); stiff.add(stiffTop); stiffTop.position.y = 52;
  kit.box(stiff, [34, 52, 34], 0xcfc9bd, [0, 0, 0]); kit.box(stiffTop, [34, 46, 34], 0xcfc9bd, [0, 0, 0]);
  kit.box(stiff, [60, 6, 60], 0xbdb6a8, [0, 0, 0]);
  const cracks = [];
  { const r = rng(44);
    for (let c = 0; c < 4; c++) { let x = -12 + c * 8, y = 30 + r() * 30; for (let k = 0; k < 6; k++) { const nx = x + (r() - 0.5) * 9, ny = y - 4 - r() * 5; const m = kit.rod(stiff, [x, y, -17.3], [nx, ny, -17.3], 0.55, 0x2a2420); cracks.push({ m, k: c * 0.15 + k * 0.06 }); x = nx; y = ny; } } }
  const chunks = [...Array(8)].map((_, i) => kit.box(scene, [3 + (i % 3) * 1.5, 2.5 + (i % 2), 3], 0xcfc9bd, [0, 0, 0], { center: true }));
  const lblCrack = kit.label(scene, 'CRACK!', [0, 0, 0], 13, { color: '#ff5a3c', stroke: '#ffffff' });

  // ---------------- drift arrows (S5, S16) ----------------
  const red = kit.mat(0xff4a2e, { emissive: 0xff3a1a, emissiveIntensity: 0.5 });
  const mkArrow = (len, rad) => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 10), red); sh.rotation.z = Math.PI / 2; sh.position.x = -len / 2; const hd = new THREE.Mesh(new THREE.ConeGeometry(rad * 2.4, rad * 4, 12), red); hd.rotation.z = -Math.PI / 2; hd.position.x = rad * 2; g.add(sh, hd); scene.add(g); return g; };
  const arrA = mkArrow(700, 60), arrR = mkArrow(700, 60), arrP = mkArrow(60, 5);
  const lblDrift = kit.label(scene, '≈ 1 cm A YEAR', [0, 0, 0], 560);

  // ---------------- steel tubes (S6–S7) ----------------
  const tubeMat = kit.mat(0x9aa3ab, { metalness: 0.35, roughness: 0.5 });
  const tubeGeo = new THREE.CylinderGeometry(1.6, 1.6, 30, 12); tubeGeo.translate(0, -15, 0);
  const NT = 13, tubeX = i => HP - 48 + i * 8, tubeT = i => T0(7) + 0.35 + i * 0.3;
  const tubes = [...Array(NT)].map((_, i) => { const m = new THREE.Mesh(tubeGeo, tubeMat); m.castShadow = true; ground.add(m); return m; });
  const tops = []; { const r = rng(3); for (let i = 0; i < NT; i++) for (let j = 1; j <= 7; j++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.8, 10), tubeMat); m.position.set(tubeX(i), BED + 0.3, j * 8); ground.add(m); tops.push({ m, i }); } }
  const tb = barge(scene, 40, 20, (() => { const m = vcMat(); m.clippingPlanes = CLIP; return m; })());
  const tbTower = colorMesh(scene, [{ s: [4, 40, 4], p: [0, 20, 0], c: 0xf2b632 }, beam([0, 0, 10], [0, 36, 0], 1.6, 1.6, 0xf2b632)]);
  const tbHammer = kit.box(scene, [5, 7, 5], 0x3a3f47, [0, 0, 0]);
  const dim30 = dimRod(30);
  const lbl30 = kit.label(scene, '30 m', [0, 0, 0], 11);
  const lblTubes = kit.label(scene, 'STEEL TUBES', [0, 0, 0], 16);

  // ---------------- gravel bed (S8) ----------------
  const gravMat = new THREE.MeshStandardMaterial({ map: gravelTexture([8, 1]), roughness: 0.95 });
  const gravel = new THREE.Mesh(new THREE.BoxGeometry(120, 4, 70), gravMat); gravel.position.set(HP, BED + 2, 29); gravel.receiveShadow = true; ground.add(gravel);
  const RX0 = HP - 60, RX1 = HP + 60, rakeX = t => lerp(RX0 - 6, RX1 + 6, prog(t, T0(8) + 0.2, D(8) - 0.5, ease.inOut));
  const stones = [], stoneGeo = new THREE.IcosahedronGeometry(1.3, 0);
  const stoneM = new THREE.InstancedMesh(stoneGeo, kit.mat(0xa59d90), 1400); stoneM.frustumCulled = false; ground.add(stoneM);
  { const r = rng(71); for (let i = 0; i < 1400; i++) stones.push({ x: RX0 + r() * 120, z: -5 + r() * 69, h: r(), s: 0.6 + r() * 0.9, ry: r() * 6 }); }
  const rake = kit.box(scene, [5, 3, 74], 0xf2b632, [0, 0, 0], { center: true });
  const rakeCables = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.3, 0x333333));
  const gb = barge(scene, 40, 20, tb.children[0].material);
  const fall = new THREE.InstancedMesh(stoneGeo, kit.mat(0xb3ab9e), 160); fall.frustumCulled = false; scene.add(fall);
  const lblGravel = kit.label(scene, 'GRAVEL BED', [0, 0, 0], 12);
  const lblBolt = kit.label(scene, 'NO BOLTS', [0, 0, 0], 12, { color: '#ffd94a' });

  // ---------------- foundation (raft + cone + shaft) ----------------
  const concA = kit.mat(0xd9d4ca), concB = kit.mat(0xc8c2b6);
  function foundation(parent, shaftTop = 30) {
    const g = new THREE.Group(); parent.add(g);
    const parts = [
      [new THREE.CylinderGeometry(45, 45, 9, 40), concA, 4.5],
      [new THREE.CylinderGeometry(14, 38, 28, 32), concB, 9 + 14],
      [new THREE.CylinderGeometry(13, 14, shaftTop - 37, 24), concA, 37 + (shaftTop - 37) / 2],
    ];
    for (const [geo, m, y] of parts) { const mesh = new THREE.Mesh(geo, m); mesh.position.y = y; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
    // cell walls ring on the raft (detail)
    const L = []; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; L.push({ s: [1.2, 3, 8], p: [Math.cos(a) * 41, 10.5, Math.sin(a) * 41], c: 0xbdb6a8, ry: -a }); }
    colorMesh(g, L);
    return g;
  }
  const dockF = foundation(scene, 44), sinkF = foundation(scene, 44);
  const lbl90 = kit.label(scene, '90 m', [0, 0, 0], 22);
  const dim90 = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.9, 0xffd94a, { emissive: 0xffd94a, emissiveIntensity: 0.8 });
  const lblBallast = kit.label(scene, 'WATER BALLAST', [0, 0, 0], 17);
  const ballArrows = [0, 1].map(() => { const g = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 12, 10), red); sh.position.y = 6; const hd = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6, 12), red); hd.rotation.x = Math.PI; g.add(sh, hd); scene.add(g); return g; });

  // ---------------- dry dock (S9–S10) ----------------
  const DCX = (DK.x0 + DK.x1) / 2, DCZ = (DK.z0 + DK.z1) / 2;
  const dockWater = new THREE.Mesh(new THREE.PlaneGeometry(DK.x1 - DK.x0, DK.z1 - DK.z0), kit.mat(0x4f9cc4, { roughness: 0.3, metalness: 0.1 }));
  dockWater.rotation.x = -Math.PI / 2; dockWater.position.set(DCX, DK.floor, DCZ); landA.add(dockWater);
  const gate = kit.box(landA, [10, 20, DK.z1 - DK.z0], 0x6f7780, [-SHORE - 5, -14, DCZ]);
  const cr1 = kit.crane(landA, [DK.x0 + 40, DK.z1 + 25], 70, 60), cr2 = kit.crane(landA, [DK.x1 - 30, DK.z1 + 25], 64, 55);
  const dockCrew = kit.crowd(landA, 90, [DK.x0 - 40, DK.z0 - 40, DK.x1, DK.z0 - 12], 6, 23);
  dockCrew.forEach(p => p.scale.setScalar(1.6));
  { const r = rng(61), L = [], C = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x8a6a4a, 0x55595f, 0xd9d4ca];
    for (let i = 0; i < 420; i++) { let x = DK.x0 - 160 + r() * 340, z = DK.z0 - 170 + r() * 500; if (x > DK.x0 - 12 && z > DK.z0 - 12 && z < DK.z1 + 12) continue; if (x > -SHORE - 4) continue;
      const w = 2 + r() * 7, h = 1 + r() * 4, d = 2 + r() * 5; L.push({ s: [w, h, d], p: [x, 6 + h / 2, z], c: C[i % C.length], ry: r() * 0.4 }); }
    for (const [x0, x1, z] of [[DK.x0 - 4, DK.x1, DK.z0 - 3], [DK.x0 - 4, DK.x1, DK.z1 + 3]]) L.push({ s: [x1 - x0, 1.4, 1.2], p: [(x0 + x1) / 2, 6.7, z], c: 0xf2c14e });
    colorMesh(landA, L); }
  const dockTrucks = [0, 1, 2].map(i => { const tr = truck(landA, [0xf2c14e, 0x4f8fd6, 0xe86a5c][i]); return tr; });
  const tugs = [0, 1].map(i => tug(scene, [0xe86a5c, 0xf2b632][i]));
  tugs.forEach(g => g.scale.setScalar(1.6));
  const towLines = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.35, 0x222222));

  // ---------------- bridge: pylons ----------------
  const pylons = PX.map((x, k) => {
    const g = new THREE.Group(); scene.add(g); g.position.set(x, 0, 0);
    const f = foundation(g, 44); f.position.y = GTOP;
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 30, 24), concA); sh.position.y = GTOP + 44 + 15 - 2; sh.castShadow = true; g.add(sh);
    const L = [{ s: [76, 5, 76], p: [0, 10.5, 0], c: 0xc8c2b6 }];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(beam([sx * 32, 12, sz * 32], [sx * 4, 122, sz * 4], 5, 5, 0xe2ddd2));
    L.push({ s: [9, 52, 9], p: [0, 141, 0], c: 0xe2ddd2 }, { s: [10, 2, 10], p: [0, 167, 0], c: 0xc8c2b6 });
    for (const sx of [-1, 1]) L.push(beam([sx * 24, 44, -24], [sx * 24, 44, 24], 3, 3, 0xd6d0c4));
    colorMesh(g, L);
    return { g, x, k, off: new THREE.Vector3() };
  });
  // dampers + fuses at each pylon (4 per pylon, along z between leg and deck edge)
  const LEGZ = 32 - 28 * (DECK - 2 - 12) / 110;   // leg centre |z| at damper height
  const dampers = [];
  pylons.forEach(p => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const house = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 4.5, 12), kit.mat(0xf2b632)); house.rotation.x = Math.PI / 2; scene.add(house);
    const rodM = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1, 8), kit.mat(0xdfe3e6, { metalness: 0.6, roughness: 0.3 })); rodM.rotation.x = Math.PI / 2; scene.add(rodM);
    const fuse = kit.box(scene, [1.6, 1.6, 2.2], 0xe8402f, [0, 0, 0], { center: true }), fuse2 = kit.box(scene, [1.6, 1.6, 2.2], 0xe8402f, [0, 0, 0], { center: true });
    dampers.push({ p, sx, sz, house, rodM, fuse, fuse2 });
  } });

  // ---------------- bridge: deck segments + cables ----------------
  const SEG = 20, segGeo = (() => {
    const L = [{ s: [SEG, 3.2, DW - 2], p: [0, -1.8, 0], c: 0xd9d4ca }, { s: [SEG, 0.3, DW], p: [0, -0.15, 0], c: 0xcfc9bd }, { s: [SEG, 0.1, DW - 3], p: [0, 0.05, 0], c: 0x4a4f55 }];
    for (const z of [-(DW / 2 - 0.3), DW / 2 - 0.3]) L.push({ s: [SEG, 1.1, 0.5], p: [0, 0.55, z], c: 0xe8e6e0 });
    L.push({ s: [SEG, 0.8, 0.6], p: [0, 0.4, 0], c: 0xb8b4ac });
    for (const z of [-5.5, 5.5]) for (let x = -SEG / 2 + 2; x < SEG / 2; x += 6) L.push({ s: [3, 0.04, 0.2], p: [x, 0.12, z], c: 0xf4f1ea });
    return colorGeo(L);
  })();
  const deckMat = vcMat();
  const segs = [];
  for (let x = -DEND + SEG / 2; x < DEND; x += SEG) { const m = new THREE.Mesh(segGeo, deckMat); m.castShadow = m.receiveShadow = true; scene.add(m); segs.push({ m, x }); }
  // approach viaducts (static, attached to land groups)
  for (const [g, s] of [[landA, -1], [landR, 1]]) {
    const L = [];
    for (let x = DEND; x < SHORE + 40; x += SEG) { const y0 = lerp(DECK, 6, clamp((x - DEND) / (SHORE + 40 - DEND))), y1 = lerp(DECK, 6, clamp((x + SEG - DEND) / (SHORE + 40 - DEND)));
      L.push(beam([s * x, y0 - 1.5, 0], [s * (x + SEG), y1 - 1.5, 0], DW, 3, 0xd9d4ca), beam([s * x, y0 + 0.05, 0], [s * (x + SEG), y1 + 0.05, 0], DW - 3, 0.12, 0x4a4f55)); }
    for (let x = DEND + 40; x < SHORE; x += 45) { const y = lerp(DECK, 6, clamp((x - DEND) / (SHORE + 40 - DEND))); L.push({ s: [6, y + 60, 10], p: [s * x, (y - 3 - 60) / 2, 0], c: 0xc8c2b6 }); }
    colorMesh(g, L);
  }
  const NC = 19, cables = [];
  const cabMat = kit.mat(0xf3f1ea, { roughness: 0.5 });
  pylons.forEach(p => { for (const s of [-1, 1]) for (let i = 0; i < NC; i++) for (const zs of [-1, 1]) {
    const dx = s * (26 + i * (250 / (NC - 1))), ty = 126 + i * (36 / (NC - 1));
    cables.push({ p, dx, ty, zs, m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0, { material: cabMat }) });
  } });

  // deck motion: lateral sway + pylon offsets (S15, S16, S17)
  const swayK = t => {
    let v = 0;
    if (t >= T0(13) && t < T0(15)) v += 1.4 * Math.sin((t - T0(13)) * 5.2) * prog(t, T0(13), 0.6);
    if (t >= T0(15) && t < T0(16)) { const u = t - T0(15); v += 4.5 * Math.sin(u * 4.4) * Math.exp(-u * 0.75); }
    if (t >= T0(17) && t < T0(18)) { const tc = tCalm; v += t < tc ? 3.2 * Math.sin((t - T0(17)) * 3.6) * prog(t, T0(17), 0.4) : 3.2 * Math.sin((tc - T0(17)) * 3.6) * Math.exp(-(t - tc) * 14); }
    return v;
  };
  const pyOffZ = (k, t) => (k === 3 && t >= T0(16) && t < T0(17) ? 30 * prog(t, T0(16) + 0.5, 2.2, ease.inOut) : 0);
  const pyOffX = (k, t) => (k === 3 && t >= T0(16) && t < T0(17) ? 8 * prog(t, T0(16) + 0.5, 2.2, ease.inOut) : 0);
  const shoreDrift = t => (inS(t, 5) ? 230 * prog(t, T0(5) + 0.2, D(5) - 0.3, ease.inOut) : inS(t, 16) ? 40 * prog(t, T0(16) + 0.5, 2.4, ease.inOut) : 0);
  const deckZ = (x, t) => {
    const ax = Math.abs(x), taper = 1 - sm((ax - 980) / 146);
    let z = swayK(t) * taper;
    // pylon offsets, linear between pylons, tapering to 0 at the deck ends
    const xs = [-DEND, ...PX, DEND], zs = [0, ...PX.map((_, k) => pyOffZ(k, t)), 0];
    for (let i = 0; i < xs.length - 1; i++) if (x >= xs[i] && x <= xs[i + 1]) { z += lerp(zs[i], zs[i + 1], sm((x - xs[i]) / (xs[i + 1] - xs[i]))); break; }
    return z;
  };

  // ---------------- traffic ----------------
  const cars = [], rC = rng(8);
  for (let i = 0; i < 70; i++) { const dir = i % 2 ? 1 : -1; const c = i % 9 === 0 ? truck(scene, P.cars[i % P.cars.length]) : kit.car(scene, [0, 0, 0], P.cars[i % P.cars.length]); if (i % 9 === 0) c.scale.setScalar(0.85); cars.push({ c, dir, x0: -1500 + rC() * 3000, v: 22 + rC() * 8, lane: dir * (rC() < 0.5 ? 3 : 7.5) }); }

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const oof = kit.bubble(scene, 'Too smooth!', [0, 0, 0], 1.4); oof.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); nextB.visible = false;
  const title = kit.label(scene, 'RION–ANTIRION BRIDGE', [0, 0, 0], 5.0); title.visible = false;
  const sub = kit.label(scene, 'Gulf of Corinth · Greece', [0, 0, 0], 2.6); sub.visible = false;
  const lblDeck = kit.label(scene, 'ONE DECK · 2,252 m', [0, 0, 0], 13);
  const lblFuse = kit.label(scene, 'FUSE', [0, 0, 0], 3.2, { color: '#ff5a3c', stroke: '#ffffff' });
  const lblDamp = kit.label(scene, 'DAMPER', [0, 0, 0], 3.2, { color: '#ffd94a' });
  const lbl2m = kit.label(scene, '2 m ANY WAY', [0, 0, 0], 26);
  const lbl560 = kit.label(scene, '560 m', [0, 0, 0], 42);
  const lblSlide = kit.label(scene, 'SLIDES', [0, 0, 0], 13, { color: '#ffd94a' });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const sentenceAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= T0(k)) i = k; return i; };
  const focus = [[0, -300], [HP, 0], [HP, 0], [HP, 0], [HP, 0], [0, -200], [HP, 0], [HP, 0], [HP, 0], [DCX, DCZ], [DCX + 100, DCZ], [HP, 0], [HP, 0], [HP, 0], [-300, 0], [PX[1], 0], [600, 0], [PX[1] + 100, 0], [0, 0], [0, 0], [PX[1] + 60, 0]];
  const setRod = (m, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.scale.y = Math.max(0.01, A.distanceTo(B)); m.visible = true; };
  const tCalm = at(/^calm/, T0(17), T0(17) + 2.6);
  const tQuake = T0(12) + 0.3;
  const quakeGX = t => (t >= tQuake && t < T0(14) ? 3.2 * Math.sin((t - tQuake) * 11) * (0.35 + 0.65 * prog(t, T0(13), 0.5)) : 0);
  const quakeS4 = t => (inS(t, 4) ? 1.6 * Math.sin((t - T0(4)) * 13) * prog(t, T0(4), 0.4) : 0);
  const pileBot = t => {
    if (t < T0(2)) { const u = clamp((t - T0(1)) / D(1)), steps = Math.floor(u * 8), f = u * 8 - steps; return lerp(-38, BED, (steps + sm(f * 3)) / 8); }
    if (t < T0(3)) return BED - 14 * prog(t, T0(2), D(2) + 0.2, ease.inOut);
    return BED - 14 - 150 * prog(t, T0(3) + 0.2, D(3) - 0.6, ease.in);
  };
  const sinkY = t => lerp(-8, GTOP, prog(t, T0(11) + 0.1, D(11) - 0.3, ease.inOut));
  const dockLevel = t => lerp(DK.floor, 0, prog(t, T0(9), 2.2, ease.inOut));
  const tGate = T0(10) + 1.2, tOut = T0(10) + 1.7;
  const dockFX = t => DCX + 300 * prog(t, tOut, T1(10) - tOut + 0.4, ease.in);

  // ---------------- timeline ----------------
  on(t => {
    const si = sentenceAt(t), [fx, fz] = focus[si];
    const gold = prog(t, T0(19) - 0.2, 1.4);
    setGolden(gold);   // (sets its own sun position; overridden right below so the shadow box follows the action)
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * gold, 200 - 140 * gold, fz - 140);
    scene.fog.near = inS(t, 5) ? 2200 : 700; scene.fog.far = inS(t, 5) ? 8500 : inS(t, 19) ? 7000 : 4200;
    const sec = secOn(t);
    cutPlane.constant = sec ? 0 : 1e6;
    sectionParts.forEach(m => (m.visible = sec)); soilFace.visible = sec; bedLine.visible = sec;
    const gx = quakeGX(t) + quakeS4(t);
    ground.position.x = gx;
    hookChop.forEach(m => (m.visible = t < T0(1)));
    whitecaps.forEach(m => (m.visible = !sec && !inS(t, 9, 10) && t >= T0(1)));
    if (sec) { const _b = new THREE.Object3D(); bubD.forEach((b, i) => { _b.position.set(b.x + Math.sin(t * 2 + i) * 1.5, BED + 1 + wrap(b.y0 + b.v * t, 0, 63), b.z); _b.scale.setScalar(b.s); _b.updateMatrix(); bub.setMatrixAt(i, _b.matrix); }); bub.instanceMatrix.needsUpdate = true; }

    // ---- land drift
    const dr = shoreDrift(t); landA.position.x = -dr; landR.position.x = dr;

    // ---- ferries
    ferries.forEach((f, i) => { const x = ferX(i, t); f.position.set(x, Math.sin(t * 1.3 + i) * 0.2, ferZ(i)); f.rotation.y = ferDir(i, t) > 0 ? 0 : Math.PI; f.visible = !sec; });
    hookFerry.visible = t < T0(1); hookFerry.position.set(-10 + 7 * t, Math.sin(t * 1.4) * 0.25, -200); hookFerry.rotation.set(Math.sin(t * 1.1) * 0.02, 0, 0);

    // ---- S1–S3 pile
    const pOn = t >= T0(1) - 0.1 && t < T0(4);
    pd.visible = leader.visible = pile.visible = hammer.visible = pOn;
    if (pOn) {
      const b = pileBot(t), top = b + 90;
      pile.position.set(HP - 6, top, 6); pile.scale.y = 1;
      const hk = t < T0(2) ? Math.abs(Math.sin(((t - T0(1)) / D(1)) * 8 * Math.PI)) : 0;
      hammer.position.set(HP - 6, Math.min(top + 0.5 + hk * 5, 48), 6); hammer.visible = top > -2;
      pd.position.y = Math.sin(t * 1.8) * 0.3;
    }
    puffs.forEach((m, i) => { const t0 = T0(2) + 0.05 + (i % 7) * 0.08; const k = clamp((t - t0) / 1.6); m.visible = pOn && t > t0 && k < 1; if (!m.visible) return; const a = i / 14 * Math.PI * 2; m.position.set(HP - 6 + Math.cos(a) * (3 + 14 * k), BED + 2 + 6 * Math.sin(k * Math.PI), 6 + Math.sin(a) * (3 + 10 * k)); m.scale.setScalar(1.4 * (1 - k) + 0.1); });
    { const s3 = inS(t, 3);
      dim65.visible = s3; if (s3) { setRod(dim65, [HP - 75, 0, -2], [HP - 75, -65 * prog(t, T0(3) + 0.15, 0.6), -2]); }
      showPop(lbl65, t, atS(/^65/, 3, T0(3) + 0.8) - 0.1, T1(3) + 0.1); lbl65.position.set(HP - 118, -24, -2);
      dim100.visible = s3 && t > atS(/^hundred/, 3, T0(3) + 3) - 0.2; if (dim100.visible) setRod(dim100, [HP + 60, BED, -2], [HP + 60, BED - 100 * prog(t, atS(/^hundred/, 3, T0(3) + 3) - 0.2, 0.6), -2]);
      showPop(lblNoRock, t, atS(/^rock/, 3, T0(3) + 2.4) - 0.1, T1(3) + 0.1); lblNoRock.position.set(HP + 10, BED - 60, -2);
      showPop(lbl100, t, atS(/^hundred/, 3, T0(3) + 3) - 0.05, T1(3) + 0.1); lbl100.position.set(HP + 92, BED - 120, -2); }

    // ---- S4 stiff pier
    const s4 = inS(t, 4); stiff.visible = s4;
    if (s4) {
      const u = t - T0(4), shake = quakeS4(t);
      stiff.rotation.z = -shake * 0.004;
      const ck = prog(t, T0(4) + 1.2, 1.2, ease.out);
      cracks.forEach(c => { const k = clamp((ck - c.k) / 0.25); c.m.visible = k > 0; if (k > 0) c.m.scale.y = c.m.userData.len * k; });
      const br = prog(t, T0(4) + 2.4, 1.0, ease.in);
      stiffTop.rotation.z = 0.12 * br + Math.sin(u * 13) * 0.01 * ck; stiffTop.position.x = 4 * br;
      chunks.forEach((c, i) => { const t0 = T0(4) + 1.6 + i * 0.17, k = clamp((t - t0) / 1.4); c.visible = t > t0; if (!c.visible) return; c.position.set(HP + gx - 16 + i * 4.2, BED + 70 - i * 3 - 55 * k * k, -18 - i % 3); c.rotation.set(k * 4 + i, k * 3, k * 2); });
    } else chunks.forEach(c => (c.visible = false));
    showPop(lblCrack, t, T0(4) + 1.3, T1(4) + 0.1); lblCrack.position.set(HP + 30, 12, -20);

    // ---- S5 drift arrows
    { const s5 = inS(t, 5); arrA.visible = arrR.visible = s5;
      if (s5) { const k = prog(t, T0(5) + 0.2, 0.5, ease.back), pul = 25 * Math.sin(t * 6);
        arrA.position.set(-SHORE - dr - 260 - pul, 80, 300); arrA.rotation.set(0, Math.PI, 0); arrA.scale.setScalar(Math.max(0.01, k));
        arrR.position.set(SHORE + dr + 260 + pul, 80, 300); arrR.rotation.set(0, 0, 0); arrR.scale.setScalar(Math.max(0.01, k)); }
      showPop(lblDrift, t, atS(/^centim/, 5, T0(5) + 2) - 0.1, T1(5) + 0.1); lblDrift.position.set(0, 420, 1100); }

    // ---- S6–S7 tubes (stay in place for S8, S11–S13)
    tubes.forEach((m, i) => {
      const t0 = tubeT(i), drop = prog(t, t0, 0.22, ease.in), drive = prog(t, t0 + 0.22, 0.35, ease.out);
      const vis = (inS(t, 6, 8) && t > t0) || inS(t, 11, 13);
      m.visible = vis; if (!vis) return;
      const topY = inS(t, 11, 13) ? BED + 0.4 : lerp(8, BED + 8, drop) - 7.6 * drive;
      m.position.set(tubeX(i), topY, -3);
    });
    tops.forEach(o => { o.m.visible = (inS(t, 6, 8) && t > tubeT(o.i) + 0.4) || inS(t, 11, 13); });
    { const tOn = inS(t, 6, 7); tb.visible = tbTower.visible = tbHammer.visible = tOn;
      if (tOn) { let cur = 0; for (let i = 0; i < NT; i++) if (t > tubeT(i) - 0.15) cur = i;
        const bx = lerp(tubeX(Math.max(0, cur - 1)), tubeX(cur), prog(t, tubeT(cur) - 0.15, 0.15)), x = inS(t, 6) ? tubeX(0) : bx;
        tb.position.set(x + 4, Math.sin(t * 1.7) * 0.3, 10); tbTower.position.set(x, 2.5, 0); tbHammer.position.set(x, 30 - 6 * Math.abs(Math.sin(t * 9)), -3); }
      const s7 = inS(t, 7), tw = atS(/^thirty|^30/, 7, T0(7) + 4) - 0.1;
      dim30.visible = s7 && t > tw; if (dim30.visible) setRod(dim30, [tubeX(NT - 1) + 9 + gx, BED, -4], [tubeX(NT - 1) + 9 + gx, BED - 30 * prog(t, tw, 0.4), -4]);
      showPop(lbl30, t, tw, T1(7) + 0.1); lbl30.position.set(tubeX(NT - 1) + 30, BED - 30, -4);
      showPop(lblTubes, t, atS(/^steel/, 7, T0(7) + 2.5) - 0.1, T1(7) + 0.1); lblTubes.position.set(HP - 10, -14, -4); }

    // ---- S8 gravel (stays for S11–S13)
    { const gOn = inS(t, 8) || inS(t, 11, 13); gravel.visible = stoneM.visible = gOn;
      const rx = inS(t, 8) ? rakeX(t) : 1e9;
      const _o = new THREE.Object3D();
      stones.forEach((s, i) => { const flat = s.x < rx || !inS(t, 8); const mound = 3.5 * Math.pow(Math.max(0, Math.sin((s.x - RX0) / 120 * Math.PI * 3)), 2) * (0.6 + 0.4 * s.h);
        _o.position.set(s.x, BED + 4 + (flat ? 0.2 * s.h : mound), s.z); _o.rotation.set(s.ry, s.ry * 2, 0); _o.scale.setScalar(s.s); _o.updateMatrix(); stoneM.setMatrixAt(i, _o.matrix); });
      stoneM.instanceMatrix.needsUpdate = true;
      const s8 = inS(t, 8); rake.visible = gb.visible = s8; fall.visible = s8; rakeCables.forEach(c => (c.visible = s8));
      if (s8) {
        rake.position.set(rx, BED + 6.5, 29); gb.position.set(rx - 6, Math.sin(t * 1.5) * 0.3, 12);
        rakeCables.forEach((c, j) => setRod(c, [rx, BED + 8, j ? 50 : 8], [rx - 6 + (j ? 6 : -6), 2.5, j ? 18 : 6]));
        const _f = new THREE.Object3D();
        for (let i = 0; i < 160; i++) { const ph = wrap(t * 0.9 + i / 160, 0, 1); _f.position.set(rx - 18 + Math.sin(i * 7.3) * 3, lerp(0, BED + 5, ph), 8 + Math.cos(i * 3.1) * 3); _f.rotation.set(i, i * 2, 0); _f.scale.setScalar(0.6 + (i % 5) * 0.12); _f.updateMatrix(); fall.setMatrixAt(i, _f.matrix); }
        fall.instanceMatrix.needsUpdate = true;
      }
      showPop(lblGravel, t, T0(8) + 0.5, T1(8) + 0.1); lblGravel.position.set(HP - 30, -18, -4);
      showPop(lblBolt, t, atS(/^bolted/, 8, T0(8) + 2.3) - 0.1, T1(8) + 0.1); lblBolt.position.set(HP + 50, BED - 40, -4); }

    // ---- S9–S10 dry dock
    { const dOn = inS(t, 9, 10); dockF.visible = dOn;
      const lev = t < T0(9) ? DK.floor : dockLevel(t);
      dockWater.position.y = lev; dockWater.visible = dOn && lev > DK.floor + 0.2;
      gate.position.y = -14 - 26 * prog(t, tGate, 0.6, ease.inOut) * (dOn ? 1 : 0);
      const floatY = Math.max(DK.floor, lev - 8);
      dockF.position.set(dOn ? dockFX(t) : DCX, floatY + Math.sin(t * 1.5) * 0.2 * (lev > -8), DCZ + 0 * t);
      dockCrew.forEach((p, n) => { p.visible = dOn; p.position.x = DK.x0 - 40 + wrap(n * 5.3 + t * (2 + (n % 3)) * (n % 2 ? 1 : -1), 0, 190); });
      dockTrucks.forEach((tr, i) => { tr.visible = dOn; tr.position.set(DK.x0 - 160 + wrap(i * 70 + t * 14, 0, 300), 6, DK.z0 - 60 - i * 14); });
      cr1.aim(DCX - 20 + Math.sin(t) * 20, 40, DCZ - 20); cr2.aim(DCX + 10, 46 + Math.sin(t * 1.3) * 6, DCZ + 30);
      const tugOn = inS(t, 10) && t > tOut - 0.6;
      tugs.forEach((g, i) => { g.visible = tugOn; const x = dockFX(t) + 120 + 10 * prog(t, tOut - 0.6, 0.6); g.position.set(x, -0.4, DCZ + (i ? 50 : -50)); g.rotation.y = (i ? -0.25 : 0.25); });
      towLines.forEach((l, i) => { l.visible = tugOn; if (tugOn) setRod(l, [dockFX(t) + 40, 4, DCZ + (i ? 18 : -18)], [tugs[i].position.x - 8, 3, tugs[i].position.z]); });
      const w90 = atS(/^90|^ninety/, 10, T0(10) + 1);
      showPop(lbl90, t, w90 - 0.1, T1(10) + 0.1); lbl90.position.set(dockF.position.x, floatY + 75, DCZ);
      dim90.visible = inS(t, 10) && t > w90 - 0.1; if (dim90.visible) setRod(dim90, [dockF.position.x - 45, floatY + 46, DCZ - 46], [dockF.position.x - 45 + 90 * prog(t, w90 - 0.1, 0.4), floatY + 46, DCZ - 46]); }

    // ---- S11 sinking foundation
    { const s11 = inS(t, 11); sinkF.visible = s11; sinkF.position.set(HP, sinkY(t), 0);
      showPop(lblBallast, t, T0(11) + 0.3, T1(11) + 0.1); lblBallast.position.set(HP, 52, -6);
      ballArrows.forEach((a, i) => { a.visible = s11; a.position.set(HP + (i ? 40 : -40), sinkY(t) + 34 + 4 * Math.sin(t * 8 + i), -16); }); }

    // ---- pylons / deck / cables
    const bOn = bridgeOn(t);
    pylons.forEach(p => {
      p.off.set(pyOffX(p.k, t), 0, pyOffZ(p.k, t));
      const slide = p.k === 2 ? quakeGX(t) * 0.18 : 0;
      p.g.visible = bOn; p.g.position.set(p.x + p.off.x + slide, 0, p.off.z);
    });
    segs.forEach(s => { s.m.visible = bOn; if (!bOn) return; const z = deckZ(s.x, t), z2 = deckZ(s.x + 1, t); s.m.position.set(s.x, DECK, z); s.m.rotation.y = -Math.atan(z2 - z); });
    cables.forEach(c => {
      c.m.visible = bOn; if (!bOn) return;
      const p = c.p, x = p.x + c.dx;
      setRod(c.m, [x, DECK + 0.6, deckZ(x, t) + c.zs * (DW / 2 - 0.6)], [p.x + p.off.x + (p.k === 2 ? quakeGX(t) * 0.18 : 0), c.ty, p.off.z + c.zs * 2]);
    });
    dampers.forEach(d => {
      const vis = bOn; d.house.visible = d.rodM.visible = d.fuse.visible = vis; if (!vis) { d.fuse2.visible = false; return; }
      const px = d.p.x + d.p.off.x + d.sx * 19, legZ = d.p.off.z + d.sz * (LEGZ - 2.2), y = DECK - 2.2;
      const deckEdge = deckZ(px, t) + d.sz * (DW / 2 - 1);
      d.house.position.set(px, y, legZ - d.sz * 2.4);
      const rs = legZ - d.sz * 4.6, len = Math.max(0.3, Math.abs(rs - deckEdge));
      d.rodM.position.set(px, y, (rs + deckEdge) / 2); d.rodM.scale.y = len;
      const snapT = T0(15) + 0.35, k = prog(t, snapT, 0.7, ease.out), snapped = t > snapT && t < T0(16);
      d.fuse.position.set(px + d.sx * 2.6, y + 1.4, (rs + deckEdge) / 2); d.fuse.scale.set(1, 1, Math.max(0.2, len / 2.2));
      d.fuse.visible = !snapped; d.fuse2.visible = snapped;
      if (snapped) { d.fuse.visible = true; d.fuse.position.set(px + d.sx * 2.6 + d.sx * 3 * k, y + 1.4 - 9 * k * k, rs - d.sz * 1); d.fuse.rotation.set(k * 3, 0, k * 2); d.fuse.scale.set(1, 1, 0.5);
        d.fuse2.position.set(px + d.sx * 2.6 - d.sx * 2 * k, y + 1.4 - 9 * k * k, deckEdge + d.sz * 1); d.fuse2.rotation.set(-k * 2, k, 0); d.fuse2.scale.set(1, 1, 0.5); }
      else d.fuse.rotation.set(0, 0, 0);
    });
    cars.forEach(o => {
      const x = wrap(o.x0 + o.dir * o.v * t, -1500, 1500); const vis = bOn && Math.abs(x) < DEND - 4 && !inS(t, 17); o.c.visible = vis; if (!vis) return;
      const z = deckZ(x, t); o.c.position.set(x, DECK + 0.12, z + o.lane); o.c.rotation.set(0, o.dir > 0 ? 0 : Math.PI, 0);
    });
    { const s14 = inS(t, 14); showPop(lblDeck, t, atS(/^contin/, 14, T0(14) + 1) - 0.1, T1(14) + 0.1); lblDeck.position.set(camX14(t) + 120, DECK + 34, 0); }
    { const fx1 = PX[1] + 19;
      showPop(lblFuse, t, T0(15) + 0.3, T1(15) + 0.1); lblFuse.position.set(fx1 - 6, DECK + 8, -LEGZ);
      showPop(lblDamp, t, atS(/^damp/, 15, T0(15) + 1.6) - 0.1, T1(15) + 0.1); lblDamp.position.set(fx1 - 6, DECK - 8, -LEGZ); }
    showPop(lblSlide, t, atS(/^slides/, 13, T0(13) + 2) - 0.1, T1(13) + 0.1); lblSlide.position.set(HP + 75, BED + 22, -8);
    { const v = inS(t, 16) && t > T0(16) + 0.4; arrP.visible = v; if (v) { arrP.position.set(PX[3] + pyOffX(3, t) + 10, DECK + 30, pyOffZ(3, t) - 45 + 6 * Math.sin(t * 7)); arrP.rotation.set(0, -Math.PI / 2 - 0.25, 0); } }
    showPop(lbl2m, t, atS(/^two/, 16, T0(16) + 1) - 0.1, T1(16) + 0.1); lbl2m.position.set(PX[3] + pyOffX(3, t) - 40, 200, pyOffZ(3, t));
    { const s18 = inS(t, 18), cx = cam18x(t); let k = -1; for (let j = 0; j < 3; j++) if (cx > PX[j] - 150 && cx < PX[j] + 300) k = j;
      const w = atS(/^560|^five/, 18, T0(18) + 3) - 0.1;
      if (s18 && k >= 0 && t > w) { lbl560.visible = true; lbl560.position.set((PX[k] + PX[k + 1]) / 2, DECK + 70, 0); pop(lbl560, t, Math.max(w, T0(18))); } else lbl560.visible = false; }

    // ---- Gus
    let gusOn = false; oof.visible = false;
    if (inS(t, 17)) {
      gusOn = true; gus.scale.setScalar(1.5);
      const gx0 = GUS17X, z = deckZ(gx0, t) - (DW / 2 - 0.3), slideK = prog(t, tCalm, 0.45, ease.out);
      const xx = gx0 + 5.6 * slideK;
      gus.position.set(xx, DECK + 1.1, deckZ(xx, t) - (DW / 2 - 0.3));
      const rock = t < tCalm ? Math.sin((t - T0(17)) * 3.6) * 0.35 : 0;
      gus.rotation.set(rock, 0 + (t > tCalm + 0.45 ? -0.3 : 0), t > tCalm ? -0.35 * slideK : rock * 0.4);
      const squash = t > tCalm + 0.4 ? 1 - 0.25 * Math.exp(-(t - tCalm - 0.4) * 5) : 1;
      gus.scale.set(1.5 * squash, 1.5 * (2 - squash), 1.5);
      gus.userData.flap(t, t < tCalm);
      oof.position.set(xx - 1.2, DECK + 4.2, deckZ(xx, t) - (DW / 2 + 1.5)); showPop(oof, t, tCalm + 0.45, T1(17) + 0.1);
    }
    if (inS(t, 20)) {
      gusOn = true; gus.scale.setScalar(3.0); const k = prog(t, T0(20) - 0.1, 0.6, ease.out), g = PERCH();
      gus.position.set(g[0] - lerp(6, 0, k), g[1] + 0.3 * Math.sin(Math.PI * k), g[2]);
      gus.rotation.set(0, 0.8 + 0.12 * Math.sin(t * 3) * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    showPop(nextB, t, T0(20) + 0.5, 1e9);

    showPop(title, t, T0(19) + 0.4, T0(20)); showPop(sub, t, T0(19) + 1.0, T0(20));
  });

  // ---------------- camera ----------------
  const GUS17X = PX[1] - (26 + 7 * (250 / (NC - 1))) - 5.6;   // Gus starts 5.6 m short of a cable anchor
  const PERCH = () => [PX[1] + 60, DECK + 1.1, -(DW / 2 - 0.3)];
  const GC = 2.2;   // Gus body-centre height above the rail in the final shot
  function camX14(t) { return -900 + 95 * (t - T0(14)); }
  function cam18x(t) { return -1000 + 230 * (t - T0(18)); }
  const dir = withFollow(new Director(camera));
  const orb = (cf, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => {
    const c = cf(t), k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k);
    return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: [c[0], c[1] + ly, c[2]] };
  };
  // section camera: always z < 0 and above water, looking at the cut face
  const secCam = (cx, cy, r0, r1, h0, h1, a0, a1, e = ease.cruise) => (t, u) => {
    const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k), c = typeof cx === 'function' ? cx(t) : cx;
    return { pos: [c + Math.sin(a) * r, Math.max(4, lerp(h0, h1, k)), -Math.abs(Math.cos(a) * r)], look: [c, cy, 0] };
  };
  // S0 hook: whip low around a ferry, the strait and both towns behind
  dir.follow(0, (t, u) => { const x = -330 + 64 * t, z = -150 - 2 * t, y = 9 - 0.4 * t; return { pos: [x, y, z], look: [x + 150, -20, -215 + 4 * t] }; });
  // S1–S2 pile driver (section)
  dir.follow(T0(1), secCam(HP, -32, 118, 78, 18, 8, -0.85, 0.6, u => u));
  // S3 swallowed pile
  dir.follow(T0(3), secCam(HP, -62, 200, 165, 26, 12, 0.45, -0.3, u => u));
  // S4 stiff pier cracks
  dir.follow(T0(4), secCam(HP, -25, 160, 120, 14, 8, -0.4, 0.3));
  // S5 shores drift apart (aerial)
  dir.follow(T0(5), (t, u) => { const k = u, a = lerp(-0.4, 0.4, k), r = lerp(1600, 1350, k); return { pos: [Math.sin(a) * r, lerp(950, 800, k), 400 - Math.cos(a) * r], look: [0, 0, 400] }; });
  dir.shots[dir.shots.length - 1].fov = 84;
  // S6–S7 tubes (section)
  dir.follow(T0(6), secCam(t => lerp(HP - 40, HP + 30, clamp((t - T0(6)) / (T1(7) - T0(6)))), -60, 150, 120, 16, 8, -0.35, 0.3));
  // S8 gravel (section, low and close)
  dir.follow(T0(8), secCam(t => rakeX(t) - 10, -58, 110, 85, 10, 6, 0.4, -0.25));
  // S9–S10 dry dock: orbit, then follow the floating foundation out
  dir.follow(T0(9), (t, u) => { const c = [lerp(DCX, dockFX(t), 0.7), 0, DCZ], k = u, a = lerp(-1.75, 0.55, k), r = lerp(190, 160, k);
    return { pos: [c[0] + Math.sin(a) * r, lerp(95, 80, k), c[2] - Math.cos(a) * r], look: [c[0] + 20, 0, c[2]] }; });
  // S11 foundation sinks (section)
  dir.follow(T0(11), secCam(HP, t => 0, 1, 1, 1, 1, 0, 0));
  dir.shots[dir.shots.length - 1].fn = (t, u) => { const k = ease.cruise(u), a = lerp(0.3, -0.25, k), r = lerp(200, 165, k), ly = lerp(-20, -48, k); return { pos: [HP + Math.sin(a) * r, lerp(30, 14, k), -Math.cos(a) * r], look: [HP, ly, 0] }; };
  // S12–S13 quake (section)
  dir.follow(T0(12), secCam(HP, -42, 190, 150, 18, 10, -0.3, 0.32));
  // S14 race along the cable-hung deck
  dir.follow(T0(14), (t, u) => { const x = camX14(t); return { pos: [x, DECK + lerp(26, 18, u), -44], look: [x + 90, DECK + 18, 0] }; });
  // S15 dampers at a pylon
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u), c = [PX[1] + 19, DECK - 2, -15];
    return { pos: [PX[1] + lerp(-12, 14, u), DECK + lerp(9, 3, u), lerp(-44, -30, u)], look: [c[0], c[1], c[2] + 1] }; });
  // S16 pylon shifts, deck follows
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, -0.25, k), r = lerp(420, 330, k), c = [PX[3] - 60, 70, 0];
    return { pos: [c[0] + Math.sin(a) * r, lerp(260, 200, k), -Math.cos(a) * r], look: [c[0], c[1], c[2]] }; });
  // S17 Gus surfs
  dir.follow(T0(17), (t, u) => { const g = gus.position, k = ease.cruise(u), a = lerp(-0.9, 0.5, k), r = lerp(13, 9.5, k);
    return { pos: [g.x + Math.sin(a) * r, g.y + lerp(3.5, 2.2, k), g.z - Math.cos(a) * r], look: [g.x, g.y + 1.6, g.z + 1] }; });
  // S18 aerial run along the finished bridge
  dir.follow(T0(18), (t, u) => { const x = cam18x(t); return { pos: [x - 60, DECK + lerp(150, 110, u), -260], look: [x + 140, DECK + 30, 0] }; });
  // S19 golden hero
  function s19cam(t, u) { const k = ease.cruise(u), a = lerp(-0.95, -0.7, k), r = lerp(650, 560, k); return { pos: [Math.sin(a) * r, lerp(115, 95, k), -Math.cos(a) * r], look: [0, 72, 0] }; }
  dir.follow(T0(19), (t, u) => s19cam(t, u));
  // S20 push in on Gus at the rail (Gus kept low in frame, below the caption band)
  dir.follow(T0(20), (t, u) => {
    const k = ease.cruise(u), g = PERCH(), cen = new THREE.Vector3(g[0], g[1] + GC, g[2]);
    const d = lerp(21, 17.5, k), sw = lerp(-0.75, 0.25, k);
    const dv = new THREE.Vector3(0.55, 0.12, -1).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), sw);
    const pos = cen.clone().addScaledVector(dv, d);
    const back = dv.clone().negate(), right = new THREE.Vector3().crossVectors(back, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, back);
    const look = cen.clone().addScaledVector(up, d * Math.tan(THREE.MathUtils.degToRad(12.6)));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  // ---------- post-camera: shake, fov creep, labels out of the caption band ----------
  const band = [0.4, 0.6];
  { const ap = dir.apply.bind(dir);
    dir.apply = t => {
      const i = ap(t), s0 = dir.shots[i], t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : s0.t0 + 3, u = clamp((t - s0.t0) / (t1 - s0.t0));
      if (i < dir.shots.length - 1) { camera.fov -= 7 * u; camera.updateProjectionMatrix(); }
      const shake = (inS(t, 4) ? 0.9 : 0) + (t > tQuake && t < T0(14) ? 1.2 : 0) + (inS(t, 15) && t < T0(15) + 1.5 ? 0.25 : 0) + (inS(t, 1) ? 0.25 * Math.max(0, Math.sin((t - T0(1)) / D(1) * 8 * Math.PI)) : 0);
      if (shake > 0) { const q = rng(Math.floor(t * 30) + 1); camera.position.x += (q() - 0.5) * shake; camera.position.y += (q() - 0.5) * shake; }
      // nudge overlay sprites out of the caption band (vertical), along the camera's up vector
      camera.updateMatrixWorld();
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      scene.traverseVisible(o => {
        if (!o.isSprite || o.renderOrder !== 10 || o === nextB || o === oof) return;
        const wp = o.position.clone(), rel = wp.clone().sub(camera.position), dd = rel.dot(fwd); if (dd <= 1) return;
        const half = dd * tanH, y = rel.dot(up), h = o.scale.y;
        const top = 0.5 - (y + (1 - o.center.y) * h) / (2 * half), bot = 0.5 - (y - o.center.y * h) / (2 * half);   // screen fractions from the top
        if (bot <= band[0] || top >= band[1]) return;
        const goUp = (top + bot) / 2 < 0.5;
        const dy = goUp ? (bot - band[0]) * 2 * half : -(band[1] - top) * 2 * half;
        o.position.addScaledVector(up, dy);
      });
      return i;
    }; }
  dir.punch([1.0, atS(/^65/, 3), atS(/^rock/, 3), T0(4) + 1.3, atS(/^centim/, 5), T0(6) + 0.1, atS(/^thirty|^30/, 7), atS(/^bolted/, 8), atS(/^90|^ninety/, 10), tQuake + 0.2, atS(/^slides/, 13), atS(/^snap/, 15), atS(/^two/, 16), tCalm + 0.45, atS(/^560|^five/, 18), T0(19) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // title + subtitle ride with the S19 camera (upper third, above the caption band)
  on(t => {
    if (!inS(t, 19)) return;
    const c = s19cam(t, clamp((t - T0(19)) / D(19))), P0 = new THREE.Vector3(...c.pos), f = new THREE.Vector3(...c.look).sub(P0).normalize();
    const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    title.position.copy(P0).addScaledVector(f, 60).addScaledVector(u, 15.5); sub.position.copy(P0).addScaledVector(f, 60).addScaledVector(u, 10.5);
  });
  // Next? bubble beside Gus's head in the final shot (uses the S20 camera)
  on(t => {
    if (!inS(t, 20)) return;
    const c = dir.shots[dir.shots.length - 1].fn(t, clamp((t - T0(20)) / (S[20].t1 + 0.7 - T0(20))));
    const P0 = new THREE.Vector3(...c.pos), f = new THREE.Vector3(...c.look).sub(P0).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
    const g = PERCH(); nextB.position.set(g[0], g[1] + 2.8, g[2]).addScaledVector(r, 2.8);
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [atS(/^65/, 3), atS(/^rock/, 3), atS(/^centim/, 5), atS(/^steel/, 7), atS(/^thirty|^30/, 7), T0(8) + 0.5, atS(/^bolted/, 8), atS(/^90|^ninety/, 10), T0(11) + 0.3, atS(/^slides/, 13), atS(/^contin/, 14), T0(15) + 0.3, atS(/^damp/, 15), atS(/^two/, 16), tCalm + 0.45, atS(/^560|^five/, 18), T0(20) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 8; k++) sfx.push({ t: T0(1) + (k + 0.5) / 8 * D(1), type: 'thud' });
  sfx.push({ t: T0(4) + 1.3, type: 'thud' }, { t: tQuake, type: 'thud' }, { t: T0(15) + 0.35, type: 'thud' }, { t: tCalm + 0.4, type: 'thud' }, { t: T0(19) + 0.4, type: 'ding' });
  NT && [0, 4, 8, 12].forEach(i => sfx.push({ t: tubeT(i) + 0.22, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

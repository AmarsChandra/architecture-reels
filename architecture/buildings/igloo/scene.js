// Igloo (snow house) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): flat sea ice at y=0. The igloo sits at the origin: catenary dome, base radius R0, apex H,
// blocks laid along one rising spiral. Entrance faces +z; from S10 a tunnel runs along +z in a trench below
// the floor. Hide tent at TENT, loose snow pile at PILE, snowdrift + knife at KN, hook run along z = HZ.
import { instBoxes, withFollow, hudPlace, aimAt, particleCloud, puffs, catenary, spiralBlocks,
  parkaPerson, sit, sledDog, sled, snowTexture, blockTexture, hideTexture, gradTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- key word times ----------------
  const w45 = wAt(/minus|45|forty/i, 0, 1.0), wSnow0 = wAt(/snow/i, 0, 4.0);
  const wTent = wAt(/tent/i, 1, 1.8), wHides = wAt(/hides/i, 1, 2.6);
  const wSlices = wAt(/slices/i, 2, 1.4), wCold2 = wAt(/cold/i, 2, 3.2);
  const wSlumps = wAt(/slumps/i, 3, 1.9), wCaves = wAt(/caves/i, 3, 2.4);
  const wTwist = wAt(/twist/i, 4, 0.5), wPacked = wAt(/packed/i, 4, 2.0), wKnife = wAt(/knife/i, 4, 3.4), wCut = wAt(/cut/i, 4, 2.6);
  const wSpiral = wAt(/spiral/i, 5, 1.0), wLean = wAt(/leaning/i, 5, 1.8), wHolds = wAt(/holds/i, 5, 3.0);
  const wSags = wAt(/sags/i, 6, 1.3), wChain = wAt(/chain/i, 6, 3.4), wSqueezed = wAt(/squeezed/i, 6, 5.0), wCopy = wAt(/copy/i, 6, 2.0);
  const wAir = wAt(/air/i, 7, 2.2), wBlanket = wAt(/blanket/i, 7, 3.3);
  const w45b = wAt(/minus|45|forty/i, 8, 0.5), wBody = wAt(/body/i, 8, 1.8), wSeven = wAt(/seven|7/i, 8, 3.8), wSixteen = wAt(/sixteen|16/i, 8, 4.6);
  const wCrawls = wAt(/crawls/i, 9, 1.0), wRush = wAt(/rush/i, 9, 2.3);
  const wFix = wAt(/fix/i, 10, 0.4), wTunnel = wAt(/tunnel/i, 10, 2.0), wSinks = wAt(/sinks/i, 10, 3.6);
  const wPlatform = wAt(/platform/i, 11, 1.0), wWarmest = wAt(/warmest/i, 11, 2.8);
  const wGus = wAt(/gus/i, 12, 0.1), wSeals = wAt(/seals/i, 12, 1.9), wHead = wAt(/head/i, 12, 2.8);
  const wLamp = wAt(/lamp/i, 13, 2.0), wMelts = wAt(/melts/i, 13, 2.6);
  const wGlaze = wAt(/glaze/i, 14, 1.4), wDrafts = wAt(/drafts/i, 14, 2.2), wStrong = wAt(/strength/i, 14, 3.0);
  const wHole = wAt(/hole/i, 15, 0.7), wFresh = wAt(/fresh/i, 15, 1.2), wWindow = wAt(/window/i, 15, 3.0), wIce15 = wAt(/ice/i, 15, 2.4);
  const wHour = wAt(/hour/i, 16, 3.4), wWhole = wAt(/whole/i, 16, 1.6);

  // ---------------- palette + materials ----------------
  const C = { snow: 0xeef3f8, ice: 0xcfe6f2, iceD: 0xa8cde2, hide: 0x8a6442, coatA: 0x7a5236, coatB: 0x4f5f78, coatC: 0xa07850 };
  const snowTex = snowTexture(3); snowTex.repeat.set(600, 600);
  const blockTex = blockTexture(5);
  const hideTex = hideTexture(7);
  const groundMat = new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.95 });
  const patchTex = snowTexture(11); patchTex.repeat.set(6, 6);
  const patchMat = new THREE.MeshStandardMaterial({ map: patchTex, roughness: 0.95 });
  const blockMat = new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.85, color: 0xffffff });
  const iceMat = new THREE.MeshStandardMaterial({ color: C.ice, roughness: 0.35, flatShading: true });

  // ---------------- ground: big plane with a 16 m hole + heightfield patch (with / without the trench) ----------------
  const HOLE = 8;
  const gShape = new THREE.Shape(); gShape.moveTo(-1500, -1500); gShape.lineTo(1500, -1500); gShape.lineTo(1500, 1500); gShape.lineTo(-1500, 1500); gShape.lineTo(-1500, -1500);
  const hole = new THREE.Path(); hole.moveTo(-HOLE, -HOLE); hole.lineTo(-HOLE, HOLE); hole.lineTo(HOLE, HOLE); hole.lineTo(HOLE, -HOLE); hole.lineTo(-HOLE, -HOLE); gShape.holes.push(hole);
  const gGeo = new THREE.ShapeGeometry(gShape); gGeo.rotateX(-Math.PI / 2);
  { const p = gGeo.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 3000 + 0.5, p.getZ(i) / 3000 + 0.5); gGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }
  const ground = new THREE.Mesh(gGeo, groundMat); ground.receiveShadow = true; scene.add(ground);
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const TR = { w: 0.5, z0: 1.7, z1: 5.3, z2: 6.5, d: -0.7 };
  const hField = (x, z, trench) => {
    let y = 0;
    const win = sm(HOLE, HOLE - 1.5, Math.max(Math.abs(x), Math.abs(z)));
    y += win * 0.03 * (Math.sin(x * 2.1 + z * 0.7) + Math.sin(z * 3.3 - x * 1.2));
    if (Math.hypot(x, z) < 2.0) y *= 0.2;
    if (trench) {
      const across = 1 - sm(TR.w - 0.05, TR.w + 0.12, Math.abs(x));
      const along = z < TR.z0 ? sm(TR.z0 - 0.3, TR.z0, z) : z < TR.z1 ? 1 : 1 - sm(TR.z1, TR.z2, z);
      y = lerp(y, TR.d, across * along);
    }
    return y;
  };
  const patchGeo = trench => {
    const g = new THREE.PlaneGeometry(HOLE * 2, HOLE * 2, 128, 128); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hField(p.getX(i), p.getZ(i), trench));
    g.computeVertexNormals(); return g;
  };
  const patchFlat = patchGeo(false), patchTrench = patchGeo(true);
  const patch = new THREE.Mesh(patchFlat, patchMat); patch.receiveShadow = true; scene.add(patch);

  // sastrugi (wind ridges) + pressure-ridge rubble across the plain
  const rG = rng(4), sastr = [];
  for (let k = 0; k < 900; k++) { const a = rG() * Math.PI * 2, R = 9 + Math.pow(rG(), 0.7) * 120; sastr.push({ p: [Math.sin(a) * R, 0.04, Math.cos(a) * R], s: [1.5 + rG() * 3, 0.08 + rG() * 0.1, 0.3 + rG() * 0.4], ry: 0.4 + (rG() - 0.5) * 0.3, c: rG() < 0.5 ? 0xf6f9fc : 0xdde8f1 }); }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), sastr, false);
  const rubble = [];
  const ridge = (x0, z0, x1, z1, n, hMax = 1.4, seed = 1) => { const r = rng(seed); for (let i = 0; i < n; i++) { const k = r(); const s = 0.4 + r() * hMax; rubble.push({ p: [lerp(x0, x1, k) + (r() - 0.5) * 2, s * 0.3, lerp(z0, z1, k) + (r() - 0.5) * 2], s: [s * (0.8 + r()), s * (0.25 + r() * 0.4), s * (0.6 + r() * 0.6)], rx: (r() - 0.5) * 1.2, ry: r() * 3, rz: (r() - 0.5) * 1.4, c: [0xcfe6f2, 0xb9dbee, 0xe3f1f8, 0xa8cde2][Math.floor(r() * 4)] }); } };
  ridge(-60, -30, 50, -38, 160, 1.8, 3); ridge(30, 20, 70, -20, 90, 1.5, 5); ridge(-70, 35, -20, 50, 90, 1.4, 7);
  // hook run (z = HZ): far ridge behind the sled + low near rubble between camera and sled
  const HZ = -90;
  ridge(-80, HZ - 5, 120, HZ - 6, 260, 1.6, 9);
  for (let x = -70; x < 120; x += 2.2) { const r = rng(Math.floor(x * 7 + 999)); rubble.push({ p: [x + r(), 0.12, HZ + 4.4 + r() * 0.8], s: [0.5 + r() * 0.5, 0.25 + r() * 0.35, 0.4 + r() * 0.4], rx: (r() - 0.5), ry: r() * 3, rz: (r() - 0.5), c: [0xcfe6f2, 0xb9dbee, 0xe3f1f8][Math.floor(r() * 3)] }); }
  const rubbleM = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, flatShading: true }), rubble);
  // distant icebergs
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + 0.2, R = 300 + (k % 3) * 60, h = 25 + (k % 4) * 12; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(h, 0), iceMat); m.scale.set(1.6, 0.8, 1.2); m.position.set(Math.sin(a) * R, h * 0.2, Math.cos(a) * R); m.rotation.y = k; scene.add(m); }

  // ---------------- the igloo ----------------
  const R0 = 2.3, H = 2.6, BH = 0.42, BT = 0.34;
  const { blocks, C: cat } = spiralBlocks({ R0, H, bh: BH, len: 0.66, T: BT, rMin: 0.36 });
  const NB = blocks.length;
  const rB = rng(17);
  blocks.forEach(b => (b.col = new THREE.Color(0xffffff).lerp(new THREE.Color(0xd6e6f4), rB() * 0.5)));
  const iglooM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), blockMat, NB); iglooM.castShadow = true; iglooM.receiveShadow = true; iglooM.frustumCulled = false; scene.add(iglooM);
  blocks.forEach((b, i) => iglooM.setColorAt(i, b.col)); iglooM.instanceColor.needsUpdate = true;
  // window block (front-right, mid height)
  let WIN = 0, best = 1e9; blocks.forEach((b, i) => { const d = Math.abs(b.th % (Math.PI * 2) - 0.75) + Math.abs(b.y - 1.1) * 2; if (d < best) { best = d; WIN = i; } });
  const isDoor = b => Math.cos(b.th) > 0.955 && b.y < 0.95;
  const bo = new THREE.Object3D();
  // state set per frame
  const IG = { n: 0, src: null, appear: null, cut: null, door: false, win: false, winK: 1 };
  const setBlock = (i, b, k, hide) => {
    if (hide || k <= 0.001) { bo.scale.setScalar(0.0001); bo.position.set(0, -50, 0); bo.updateMatrix(); iglooM.setMatrixAt(i, bo.matrix); return; }
    const f = clamp(k);
    let x = b.x, y = b.y, z = b.z;
    if (f < 1 && IG.src) { const s = IG.src(b); const e = ease.out(f); x = lerp(s[0], b.x, e); z = lerp(s[2], b.z, e); y = lerp(s[1], b.y, e) + Math.sin(e * Math.PI) * 0.6; }
    bo.position.set(x, y, z); bo.rotation.order = 'YXZ'; bo.rotation.set(-b.lean * (0.3 + 0.7 * f), b.th, 0);
    const sc = 0.6 + 0.4 * ease.out(f); bo.scale.set(b.len * sc, b.h * sc, b.t * sc); bo.updateMatrix(); iglooM.setMatrixAt(i, bo.matrix);
  };
  // inner ice glaze (lathe), full and front-cut versions
  const glPts = []; for (let k = 0; k <= 40; k++) { const y = 0.03 + k / 40 * (H - 0.35); glPts.push(new THREE.Vector2(cat.rAt(y) - BT / 2 - 0.02, y)); }
  const glazeMat = new THREE.MeshStandardMaterial({ color: 0xcfeaff, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffb060, emissiveIntensity: 0 });
  const CUT_T = 0.35, cutA = Math.acos(CUT_T);
  const glazeFront = new THREE.Mesh(new THREE.LatheGeometry(glPts, 48, cutA, Math.PI * 2 - 2 * cutA), glazeMat); scene.add(glazeFront);
  // warm interior light + warm air layer
  const warmLight = new THREE.PointLight(0xffa050, 0, 7, 1.4); warmLight.position.set(0, 1.4, 0); scene.add(warmLight);
  const warmLayer = new THREE.Mesh(new THREE.LatheGeometry(glPts.filter(p => p.y > 0.9).map(p => new THREE.Vector2(p.x - 0.05, p.y)), 40, cutA, Math.PI * 2 - 2 * cutA), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(warmLayer);
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(2.0, 40), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, depthWrite: false })); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = 0.02; scene.add(floorGlow);

  // tunnel: snow-block arch over the trench (rings along +z), cut on the +x side in section views
  const tunnelBlocks = [];
  for (let zi = 0; zi < 7; zi++) { const z = 2.0 + zi * 0.52; for (let a = 0; a < 6; a++) { const ang = (a + 0.5) / 6 * Math.PI; tunnelBlocks.push({ z, ang, x: Math.cos(ang) * 0.82, y: -0.3 + Math.sin(ang) * 0.82, zi }); } }
  const tunM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), blockMat, tunnelBlocks.length); tunM.castShadow = true; tunM.receiveShadow = true; tunM.frustumCulled = false; scene.add(tunM);
  tunnelBlocks.forEach((b, i) => tunM.setColorAt(i, new THREE.Color(0xffffff).lerp(new THREE.Color(0xd6e6f4), rB() * 0.5))); tunM.instanceColor.needsUpdate = true;
  const setTunnel = (k, cutX) => tunnelBlocks.forEach((b, i) => {
    const f = clamp(k * 7 - b.zi);
    if (f <= 0.001 || (cutX && b.x > 0.05)) { bo.scale.setScalar(0.0001); bo.position.set(0, -50, 0); }
    else { bo.position.set(b.x, b.y, b.z); bo.rotation.order = 'XYZ'; bo.rotation.set(0, 0, b.ang - Math.PI / 2); const s = ease.back(f); bo.scale.set(0.46 * s, 0.3 * s, 0.5 * s); }
    bo.updateMatrix(); tunM.setMatrixAt(i, bo.matrix);
  });

  // sleeping platform (back half) + pelts, lamp (qulliq) with a row of small flames
  const platG = new THREE.Group(); scene.add(platG);
  const PH = 0.6;
  const platMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.0, PH, 32, 1, false, Math.PI / 2, Math.PI), blockMat); platMesh.position.set(0, PH / 2, 0.2); platMesh.castShadow = true; platMesh.receiveShadow = true; platG.add(platMesh);
  const peltMat = new THREE.MeshStandardMaterial({ map: hideTex, roughness: 1 });
  [[-0.9, -0.7, 0.3], [0.0, -0.9, -0.1], [0.9, -0.7, -0.4]].forEach(([x, z, r]) => { const m = kit.box(platG, [1.0, 0.06, 1.5], 0, [x, PH, z], { material: peltMat }); m.rotation.y = r; });
  const lampG = new THREE.Group(); lampG.position.set(0.65, PH, 0.05); platG.add(lampG);
  const lampDish = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.1, 20, 1, false, -Math.PI / 2, Math.PI), kit.mat(0x6e6a5e)); lampDish.position.y = 0.05; lampG.add(lampDish);
  const lampOil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 20, 1, false, -Math.PI / 2, Math.PI), kit.mat(0xc9a040, { emissive: 0x6a4a10, emissiveIntensity: 0.5 })); lampOil.position.y = 0.09; lampG.add(lampOil);
  const flames = [];
  for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffc24a : 0xff9a2a })); f.position.set(-0.24 + k * 0.08, 0.16, 0.02); lampG.add(f); flames.push(f); }
  const lampLight = new THREE.PointLight(0xffa040, 0, 5, 1.5); lampLight.position.set(0.65, PH + 0.5, 0.2); scene.add(lampLight);

  // window: clear ice block that slides into the WIN slot
  const winMat = new THREE.MeshStandardMaterial({ color: 0x7cc8f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.7, emissive: 0x2a80c0, emissiveIntensity: 0.3, depthWrite: false });
  const winMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), winMat); scene.add(winMesh);
  const winGlow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.5), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0 })); winMesh.add(winGlow);
  const wb = blocks[WIN];

  // thermometers (S8)
  const thermo = (x, z, liquid) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [0.32, 0.12, 0.32], 0x5a5048, [0, 0, 0]);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.1 })); tube.position.y = 0.95; g.add(tube);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), kit.mat(liquid)); bulb.position.y = 0.3; g.add(bulb);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 8), kit.mat(liquid)); liq.geometry.translate(0, 0.5, 0); liq.position.y = 0.32; g.add(liq);
    for (let k = 0; k < 6; k++) kit.box(g, [0.1, 0.02, 0.02], 0x333333, [0.1, 0.45 + k * 0.2, 0.06]);
    g.userData.set = k => { liq.scale.y = Math.max(0.02, k * 1.2); };
    return g;
  };
  const thOut = thermo(-3.2, 1.4, 0x3a7fe0), thIn = thermo(0.75, 0.6, 0xe0402a);

  // hemisphere ghost (S6) + hanging chain
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xff6a5a, transparent: true, opacity: 0.45, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(R0 + 0.15, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat); scene.add(ghost);
  const ghostWire = new THREE.Mesh(ghost.geometry, new THREE.MeshBasicMaterial({ color: 0xd03a2a, wireframe: true, transparent: true, opacity: 0.5 })); ghost.add(ghostWire);
  const chainG = new THREE.Group(); scene.add(chainG);
  const CS = 1.07, chainLinks = [];
  for (let k = 0; k <= 40; k++) { const x = lerp(-R0, R0, k / 40) * CS; const y = (-cat.yAt(Math.abs(x / CS)) + H / 2) * CS; const m = new THREE.Mesh(k % 2 ? new THREE.TorusGeometry(0.06, 0.022, 6, 10) : new THREE.TorusGeometry(0.06, 0.022, 6, 10), kit.mat(0xd9a640, { metalness: 0.6, roughness: 0.35 })); m.position.set(x, y, 0); m.rotation.y = k % 2 ? Math.PI / 2 : 0; chainG.add(m); chainLinks.push(m); }
  const pegs = [-1, 1].map(s => { const m = kit.rod(scene, [s * R0 * CS, 0, 0], [s * R0 * CS, 5.9, 0], 0.06, 0x7a5434); return m; });
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x3ad06a });
  const sqArrows = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), arrowMat); scene.add(m); sqArrows.push(m); }
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  const sagArrows = []; for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 8), redMat); scene.add(m); sagArrows.push(m); }

  // loose block with trapped air bubbles (S7)
  const BLK = V3(3.4, 0, 2.6);
  const blkG = new THREE.Group(); blkG.position.copy(BLK); blkG.rotation.y = 0.5; scene.add(blkG);
  const blkMat = new THREE.MeshStandardMaterial({ color: 0xcfe2f2, transparent: true, opacity: 0.5, roughness: 0.4, depthWrite: false });
  const blk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.55), blkMat); blk.position.y = 0.31; blkG.add(blk);
  const bubbles = puffs(blkG, 90, 0x9fd4ff, { geo: new THREE.SphereGeometry(0.5, 8, 6), emissive: 0x4aa0ff, ei: 0.5 });
  const rBu = rng(23); const bub = []; for (let k = 0; k < 90; k++) bub.push([(rBu() - 0.5) * 1.2, 0.06 + rBu() * 0.5, (rBu() - 0.5) * 0.46, 0.06 + rBu() * 0.07, rBu() * 6]);
  const coldArrows = []; for (let k = 0; k < 6; k++) { const g = new THREE.Group(); const sh = kit.rod(g, [0, 0, 0], [0.9, 0, 0], 0.035, 0, { material: new THREE.MeshBasicMaterial({ color: 0x5ab0ff }) }); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), sh.material); hd.rotation.z = -Math.PI / 2; hd.position.x = 1.0; g.add(hd); scene.add(g); coldArrows.push(g); }

  // ---------------- naive shelters ----------------
  const TENT = V3(-14, 0, 12);
  const tentMat = new THREE.MeshStandardMaterial({ map: hideTex, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 1, flatShading: true });
  const tentGeo = new THREE.ConeGeometry(1.5, 2.3, 9, 5, true); tentGeo.translate(0, 1.15, 0);
  const tentBase = tentGeo.attributes.position.array.slice();
  const tent = new THREE.Mesh(tentGeo, tentMat); tent.position.copy(TENT); tent.castShadow = true; scene.add(tent);
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; kit.box(scene, [0.12, 0.12, 0.12], 0x6a4a2a, [TENT.x + Math.sin(a) * 1.55, 0, TENT.z + Math.cos(a) * 1.55]); }
  const PILE = V3(14, 0, 12);
  const pileGeo = new THREE.SphereGeometry(1.6, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  { const p = pileGeo.attributes.position; const r = rng(31); for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 4 + p.getZ(i) * 3) * 0.06 + (r() - 0.5) * 0.04); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); } pileGeo.computeVertexNormals(); }
  const pile = new THREE.Mesh(pileGeo, new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 1, flatShading: true })); pile.position.copy(PILE); pile.castShadow = true; pile.receiveShadow = true; scene.add(pile);
  const mitten = new THREE.Group(); scene.add(mitten); kit.box(mitten, [0.16, 0.42, 0.16], C.coatA, [0, 0, 0]); kit.box(mitten, [0.2, 0.18, 0.2], 0xeee4cc, [0, 0.42, 0]);

  // knife scene (S4): snowdrift slab with a block being cut and lifted
  const KN = V3(-8, 0, -10);
  const drift = kit.box(scene, [3, 0.6, 2.2], 0, [KN.x, 0, KN.z], { material: new THREE.MeshStandardMaterial({ map: blockTex, color: 0xe4eef8, roughness: 0.95 }) });
  const cutBlock = kit.box(scene, [0.9, 0.5, 0.36], 0, [0, 0, 0], { material: blockMat, center: true });
  const recess = kit.box(scene, [0.92, 0.02, 0.38], 0x8aa8c4, [KN.x, 0.6, KN.z]);
  const grooves = [];
  const gm = new THREE.MeshBasicMaterial({ color: 0x7f9cba });
  for (const [x, z, w, d] of [[0, -0.19, 0.92, 0.03], [0.46, 0, 0.03, 0.4], [0, 0.19, 0.92, 0.03], [-0.46, 0, 0.03, 0.4]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, d), gm); m.position.set(KN.x + x, 0.605, KN.z + z); scene.add(m); grooves.push(m); }
  const knife = new THREE.Group(); scene.add(knife);
  const blade = kit.box(knife, [0.06, 0.55, 0.012], 0xe8dcc2, [0, -0.55, 0], { roughness: 0.4 }); blade.castShadow = true;
  kit.box(knife, [0.08, 0.22, 0.06], 0x5a3a22, [0, 0, 0]);
  const mitt = kit.box(knife, [0.2, 0.22, 0.2], 0xeee4cc, [0, 0.12, 0]);
  const sleeve = kit.box(knife, [0.22, 0.7, 0.22], C.coatA, [0, 0.22, 0]); kit.box(knife, [0.26, 0.1, 0.26], 0xeee4cc, [0, 0.2, 0]);
  

  // ---------------- people, dogs, sled ----------------
  const builder = parkaPerson(kit, scene, [0, 0, 0], C.coatA, 0);
  const fam = [parkaPerson(kit, scene, [0, 0, 0], C.coatB, 1.1), parkaPerson(kit, scene, [0, 0, 0], C.coatC, 2.2)];
  const crawler = parkaPerson(kit, scene, [0, 0, 0], C.coatA, 0.7);
  const tentGuy = parkaPerson(kit, scene, [TENT.x, 0, TENT.z], C.coatA, 0.4);
  const pileGuy = parkaPerson(kit, scene, [0, 0, 0], C.coatB, 0.9);
  const heroFolk = [parkaPerson(kit, scene, [3.0, 0, 3.6], C.coatA, 0.2), parkaPerson(kit, scene, [-2.6, 0, 4.2], C.coatB, 1.5)];
  const hookSled = sled(kit, scene);
  const rider = parkaPerson(kit, hookSled, [-0.4, 0.5, 0], C.coatA, 0.5); sit(rider, 0.15);
  const dogColors = [0xe9e5dc, 0xcfc6b8, 0x8a8178, 0xf2efe8, 0x5e5852, 0xd8cfc0];
  const dogs = dogColors.map((c, k) => sledDog(kit, scene, c, k * 1.3));
  const traces = dogs.map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.012, 0x3a2e24));
  const restSled = sled(kit, scene); restSled.position.set(-4.6, 0, 5.4); restSled.rotation.y = 0.5;
  const restDogs = [0, 1, 2, 3].map(k => { const d = sledDog(kit, scene, dogColors[k], k); d.position.set(-5.5 + k * 0.9, 0, 6.8 + (k % 2) * 0.6); d.rotation.y = -0.3 + k * 0.5; return d; });

  // ---------------- Gus + mini igloo ----------------
  const GS = 0.34;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const DEBUG_GUS = false;   // true: paint Gus flat magenta for framing measurements (keep false)
  if (DEBUG_GUS) gus.traverse(o => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: 0xff00ff }); });
  const MINI = V3(3.9, 0, 3.4);
  const mini = spiralBlocks({ R0: 0.74, H: 0.95, bh: 0.13, len: 0.2, T: 0.1, rMin: 0.19 });
  const miniM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), blockMat, mini.blocks.length); miniM.castShadow = true; miniM.frustumCulled = false; scene.add(miniM);
  const GF = V3(2.25, 0.45, 4.7);   // final Gus spot: on a spare block right of the tunnel
  const gc = GF.clone().add(new THREE.Vector3(0, 0.6 * GS, 0));
  const finalCam = u => { const d = lerp(3.0, 2.6, u), a = lerp(1.0, 0.3, u); return { a, pos: [gc.x + Math.sin(a) * d, gc.y + 0.45, gc.z + Math.cos(a) * d] }; };
  const spare = kit.box(scene, [0.75, 0.45, 0.5], 0, [GF.x, 0, GF.z], { material: blockMat }); spare.rotation.y = 0.3;
  const spare2 = kit.box(scene, [0.7, 0.42, 0.46], 0, [GF.x + 0.9, 0, GF.z - 0.7], { material: blockMat }); spare2.rotation.y = -0.4;

  // ---------------- particles ----------------
  const snow = particleCloud(scene, 1100, [0xffffff, 0xdbe9fb, 0xc6dcf5], 5, new THREE.BoxGeometry(0.05, 0.05, 0.05));
  const streaks = []; const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.035, 0.035), streakMat); scene.add(m); streaks.push(m); }
  const powder = puffs(scene, 40, 0xffffff);
  const coldPuffs = puffs(scene, 60, 0x6fb4ff, { opacity: 0.7 });
  const warmMotes = puffs(scene, 40, 0xffb050, { geo: new THREE.OctahedronGeometry(0.05, 0), emissive: 0xff8a2a, ei: 1.2 });
  const steam = puffs(scene, 24, 0xffffff, { opacity: 0.85 });
  const freshAir = puffs(scene, 24, 0x9fd8ff, { geo: new THREE.OctahedronGeometry(0.06, 0), emissive: 0x4aa0ff, ei: 0.8 });
  const drips = puffs(scene, 30, 0xbfe6ff, { geo: new THREE.SphereGeometry(0.035, 6, 5), emissive: 0x6ab8ff, ei: 0.6 });
  const chips = puffs(scene, 20, 0xffffff, { geo: new THREE.BoxGeometry(0.06, 0.06, 0.06) });

  // ---------------- skies ----------------
  const duskTex = gradTex([[0, '#2d3f73'], [0.5, '#8d86b8'], [0.8, '#f0b3a0'], [1, '#f6cfb8']]);
  let dayBg = null;

  // ---------------- HUD overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 1.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  addHud('−45°C', 0, 0.74, w45 - 0.05, T1(0) + 0.1, 1.2, '#cfe9ff');
  addHud('ONLY SNOW', 0, 0.38, wSnow0 - 0.3, T1(0) + 0.1, 0.95, '#ffffff');
  addHud('HIDE TENT', 0, 0.74, wTent - 0.05, T1(1) + 0.1, 1.0, '#ffe2b8');
  addHud('WIND CUTS THROUGH', 0, 0.74, wSlices - 0.05, T1(2) + 0.1, 0.95, '#cfe9ff');
  addHud('COLLAPSE!', 0, 0.74, wSlumps - 0.05, T1(3) + 0.1, 1.1, '#ffd2c2');
  addHud('WIND-PACKED SNOW', 0, 0.74, wPacked - 0.1, T1(4) + 0.1, 0.95, '#e8f4ff');
  addHud('SNOW KNIFE', 0, -0.7, wKnife - 0.1, T1(4) + 0.1, 0.95, '#ffe2b8');
  addHud('RISING SPIRAL', 0, 0.74, wSpiral - 0.05, T1(5) + 0.1, 1.0, '#e8f4ff');
  addHud('NO SUPPORT NEEDED', 0, -0.7, wHolds - 0.05, T1(5) + 0.1, 0.9, '#c8ffd8');
  addHud('HALF-BALL SAGS', 0, 0.74, wSags - 0.05, wCopy - 0.05, 1.0, '#ffb0a0');
  addHud('HANGING CHAIN', 0, 0.74, wCopy, wSqueezed - 0.1, 1.0, '#ffe6a0');
  addHud('ALL SQUEEZED', 0, 0.74, wSqueezed - 0.1, T1(6) + 0.1, 1.05, '#b8ffcc');
  addHud('TRAPPED AIR', 0, 0.74, wAir - 0.05, T1(7) + 0.1, 1.05, '#bfe6ff');
  addHud('OUTSIDE −45°', 0, 0.74, w45b - 0.05, T1(8) + 0.1, 1.0, '#9fd0ff');
  addHud('INSIDE −7° TO 16°', 0, -0.7, wSeven - 0.1, T1(8) + 0.1, 1.0, '#ffc890');
  addHud('COLD RUSHES IN', 0, 0.74, wRush - 0.3, T1(9) + 0.1, 1.0, '#9fd0ff');
  addHud('COLD TRAP', 0, 0.74, wSinks - 0.1, T1(10) + 0.1, 1.1, '#9fd0ff');
  addHud('TUNNEL BELOW FLOOR', 0, -0.7, wTunnel - 0.05, T1(10) + 0.1, 0.9, '#ffffff');
  addHud('WARMEST AIR', 0, 0.74, wWarmest - 0.1, T1(11) + 0.1, 1.05, '#ffc890');
  addHud('SLEEPING PLATFORM', 0, -0.7, wPlatform - 0.05, T1(11) + 0.1, 0.9, '#ffffff');
  addHud('OIL LAMP', 0, 0.74, wLamp - 0.05, T1(13) + 0.1, 1.05, '#ffd090');
  addHud('ICE GLAZE', 0, 0.74, wGlaze - 0.05, T1(14) + 0.1, 1.1, '#cfeaff');
  addHud('NO DRAFTS', 0, -0.7, wDrafts - 0.05, T1(14) + 0.1, 0.95, '#ffffff');
  addHud('FRESH AIR', 0, 0.74, wFresh - 0.1, T1(15) + 0.1, 1.0, '#bfe6ff');
  addHud('ICE WINDOW', 0, -0.7, wWindow - 0.3, T1(15) + 0.1, 1.0, '#ffe2b8');
  addHud('ABOUT 1 HOUR', 0, 0.74, wHour - 0.2, T1(16) + 0.1, 1.05, '#ffe2b8');
  addHud('THE IGLOO', 0, 0.78, T0(17) + 0.5, T1(17) + 0.1, 1.25, '#fff4e0');
  addHud('Inuit snow house · Arctic', 0, 0.36, T0(17) + 1.0, T1(17) + 0.1, 0.8, '#ffe2b8');
  const bGus = kit.bubble(scene, 'Snug!', [0, 0, 0], 0.3);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.28);
  const BG = { a: wHead + 0.6, b: T1(12) + 0.1 }, BN = { a: T0(18) + 0.35, b: 1e9 };

  // ---------------- per-frame state ----------------
  let curSi = 0, goldK = 0;
  const hookX = t => -40 + t * 7.5;
  on(t => {
    const si = sidx(t); curSi = si;
    goldK = prog(t, T0(17) - 0.2, 1.4, ease.inOut);
    setGolden(goldK);
    const dusk = si <= 3;
    if (scene.background !== duskTex) dayBg = scene.background;
    scene.background = dusk ? duskTex : dayBg;
    if (dusk) { scene.fog.color.set(0xd8b8c0); hemi.intensity = 1.05; sun.intensity = 1.6; sun.color.set(0xffb890); }
    else { if (goldK <= 0) { sun.color.set(0xfff6e8); scene.fog.color.set(0xf2f6f9); hemi.intensity = 1.5; } sun.intensity = 2.6; }
    const interior = [8, 9, 10, 11, 13, 14].includes(si);
    if (interior) hemi.intensity = 1.15;

    // sun focus (tight shadow camera around the action)
    const focus = si === 0 ? [hookX(t), HZ] : si <= 2 ? [TENT.x, TENT.z] : si === 3 ? [PILE.x, PILE.z] : si === 4 ? [KN.x, KN.z] : [0, 0];
    sun.target.position.set(focus[0], 0, focus[1]);
    let sa = 0; if (si === 16) sa = lerp(-0.9, 0.9, prog(t, T0(16), T1(16) - T0(16), ease.linear));
    const sx = dusk ? 160 : 120 + 120 * goldK, sy = dusk ? 70 : 200 - 140 * goldK;
    sun.position.set(focus[0] + sx * Math.cos(sa) - 140 * Math.sin(sa), sy, focus[1] + 140 * Math.cos(sa) + sx * Math.sin(sa));

    // ---- igloo block state ----
    let n = NB, src = null, cut = null, door = si >= 9, cutX = false;
    if (si < 5) n = 0;
    else if (si === 5) { const k = prog(t, T0(5) + 0.15, T1(5) - T0(5) - 0.4, ease.linear); n = k * NB; src = b => [Math.sin(b.th) * 0.5, 0.9, Math.cos(b.th) * 0.5]; }
    else if (si === 16) { const k = prog(t, T0(16) + 0.1, T1(16) - T0(16) - 0.5, ease.linear); n = k * NB; src = b => [Math.sin(b.th) * 0.4, 0.8, Math.cos(b.th) * 0.4]; }
    if (si === 6) n = t < wCopy + 0.6 ? 0 : NB;
    if (si === 6 && t >= wCopy + 0.6) { const k = prog(t, wCopy + 0.6, 1.4, ease.linear); n = k * NB; src = b => [b.x * 1.25, b.y + 0.8, b.z * 1.25]; }
    if ([8, 11, 13, 14].includes(si)) cut = [0, 1];
    if (si === 9 || si === 10) { cut = [1, 0]; cutX = true; }
    IG.src = src;
    blocks.forEach((b, i) => {
      const k = n >= NB ? 1 : clamp(n - i);
      let hide = cut && (Math.sin(b.th) * cut[0] + Math.cos(b.th) * cut[1]) > (cutX ? 0.2 : CUT_T);
      if (door && isDoor(b)) hide = true;
      if (i === WIN && si >= 15 && !(si === 16 && k < 1)) hide = true;
      setBlock(i, b, k, hide);
    });
    iglooM.instanceMatrix.needsUpdate = true;
    const tunK = si < 10 ? 0 : si === 10 ? prog(t, wTunnel - 0.4, 1.1, ease.linear) : 1;
    setTunnel(si === 16 ? 1 : tunK, cutX); tunM.instanceMatrix.needsUpdate = true;
    patch.geometry = si >= 10 ? patchTrench : patchFlat;

    // window
    const winOn = si >= 15;
    winMesh.visible = winOn;
    if (winOn) {
      const k = si === 15 ? prog(t, wIce15 - 0.3, 0.8, ease.out) : 1;
      const out = (1 - k) * 1.6;
      winMesh.position.set(wb.x + Math.sin(wb.th) * out, wb.y + (1 - k) * 0.4, wb.z + Math.cos(wb.th) * out);
      winMesh.rotation.order = 'YXZ'; winMesh.rotation.set(-wb.lean, wb.th, 0); winMesh.scale.set(wb.len * 0.98, wb.h * 0.98, wb.t * 1.02);
      winGlow.material.opacity = (si === 15 ? clamp(k * 1.2 - 0.2) : 1) * (0.85 + 0.1 * Math.sin(t * 4));
      if (si === 16) winMesh.visible = n >= NB - 0.5;
    }

    // glaze, warm air, lamp
    glazeFront.visible = si === 13 || si === 14;
    glazeMat.opacity = si === 13 ? 0.15 + 0.25 * prog(t, wMelts - 0.4, 1.2) : si === 14 ? lerp(0.4, 0.7, prog(t, wGlaze - 0.4, 0.9)) : 0;
    glazeMat.color.set(si === 14 ? 0xbfe6ff : 0xe6f4ff); glazeMat.emissiveIntensity = si === 13 ? 0.25 + 0.1 * Math.sin(t * 7) : 0.12;
    warmLight.intensity = interior ? (si === 9 ? 1.6 : 2.6) : 0;
    warmLayer.visible = si === 11 || si === 10; warmLayer.material.opacity = si === 11 ? 0.18 + 0.14 * prog(t, wWarmest - 0.4, 0.8) + 0.04 * Math.sin(t * 3) : 0.14;
    floorGlow.visible = si === 8; floorGlow.material.opacity = 0.12 + 0.12 * prog(t, wBody - 0.3, 1.0);
    const platK = si < 11 ? 0 : si === 11 ? prog(t, wPlatform - 0.4, 0.9, ease.out) : 1;
    platG.visible = platK > 0.01 && (interior || si >= 12) ; platG.scale.y = Math.max(0.01, platK);
    const lampOn = si >= 13;
    lampG.visible = lampOn || si === 11;
    flames.forEach((f, k) => { f.visible = lampOn; const s = 1 + 0.35 * Math.sin(t * (15 + k * 2) + k) + 0.15 * Math.sin(t * 31 + k); f.scale.set(1, Math.max(0.2, s), 1); });
    lampLight.intensity = lampOn && interior ? 2.2 * (1 + 0.12 * Math.sin(t * 17)) : 0;

    // thermometers
    thOut.visible = thIn.visible = si === 8;
    thOut.userData.set(lerp(0.6, 0.12, prog(t, w45b, 0.8)));
    thIn.userData.set(lerp(0.12, 0.85, prog(t, wBody, 2.2)));

    // sag ghost + chain (S6)
    const s6 = si === 6;
    ghost.visible = s6 && t < wCopy + 0.8;
    if (ghost.visible) { const k = prog(t, wSags - 0.3, 1.0, ease.inOut), wob = Math.sin(t * 5) * 0.02; ghost.scale.set(1 + 0.14 * k + wob, 1 - 0.32 * k, 1 + 0.14 * k + wob); ghostMat.opacity = 0.45 * (1 - prog(t, wCopy + 0.2, 0.6)); }
    sagArrows.forEach((m, k) => { m.visible = s6 && t > wSags - 0.1 && t < wCopy + 0.3; if (k === 0) { m.position.set(0, H * 0.75 + 0.6 - 0.25 * Math.abs(Math.sin(t * 5)), 0); m.rotation.set(Math.PI, 0, 0); } else { const a = k * Math.PI / 2 + 0.6; m.position.set(Math.sin(a) * (R0 + 0.7 + 0.12 * Math.sin(t * 6)), 0.8, Math.cos(a) * (R0 + 0.7 + 0.12 * Math.sin(t * 6))); m.rotation.set(0, 0, 0); m.lookAt(Math.sin(a) * 10, 0.8, Math.cos(a) * 10); m.rotateX(Math.PI / 2); } });
    const chainOn = s6 && t > wCopy - 0.25;
    chainG.visible = chainOn; pegs.forEach(p => (p.visible = chainOn && t < wCopy + 0.1 + 99 && prog(t, wChain + 0.2, 0.9) < 0.6));
    if (chainOn) {
      const flip = prog(t, wChain + 0.2, 1.0, ease.inOut);
      const sw = (1 - flip) * Math.sin(t * 3.2) * 0.12;
      chainG.rotation.set(flip * Math.PI, 0, sw);
      chainG.position.set(0, lerp(5.9 - H / 2 * CS, H / 2 * CS, flip), 0.05);
    }
    sqArrows.forEach((m, k) => {
      const show = s6 && t > wSqueezed - 0.5; m.visible = show; if (!show) return;
      const side = k < 5 ? -1 : 1, j = k % 5, f = ((t * 0.6 + j / 5) % 1);
      const r = lerp(0.5, R0 - 0.1, f) * CS, y = cat.yAt(r / CS) * CS + 0.22;
      const r2 = r + 0.05, y2 = cat.yAt(Math.min(R0, r2 / CS)) * CS + 0.22;
      m.position.set(side * r, y, 0.32); m.lookAt(side * r2, y2, 0.32); m.rotateX(Math.PI / 2);
    });

    // trapped-air block (S7)
    blkG.visible = si === 7;
    if (si === 7) {
      blkMat.opacity = lerp(0.95, 0.4, prog(t, wAir - 0.6, 0.8));
      bubbles.userData.update(t, (i, tt) => { const b = bub[i]; const k = popK(tt, wAir - 0.5 + i * 0.008, 0.3); return [b[0], b[1] + Math.sin(tt * 2 + b[4]) * 0.01, b[2], b[3] * (k + 0.15 * Math.sin(tt * 4 + b[4]))]; });
      coldArrows.forEach((g, k) => { const f = ((t - T0(7)) * 0.8 + k / 6) % 1; const p = BLK.clone().add(V3(-3.4 + f * 2.2, 0.15 + (k % 3) * 0.2, -0.9 + Math.floor(k / 3) * 0.5)); g.position.copy(p); g.rotation.y = 0.5; g.visible = t > wBlanket - 1.6; g.scale.setScalar(1 - 0.6 * Math.max(0, f - 0.7) / 0.3); });
    } else coldArrows.forEach(g => (g.visible = false));

    // tent (S1-S2)
    const tentOn = si === 1 || si === 2;
    tent.visible = tentOn;
    if (tentOn) {
      const k = popK(t, wTent - 0.3, 0.45);
      tent.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k));
      const flapA = si === 2 ? 0.22 : 0.03;
      const p = tentGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = tentBase[i * 3], y = tentBase[i * 3 + 1], z = tentBase[i * 3 + 2]; const h = y / 2.3, f = (1 - h) * Math.min(1, h * 4); p.setXYZ(i, x + Math.sin(t * 13 + y * 3 + z * 2) * flapA * f, y, z + Math.cos(t * 11 + y * 2 + x * 3) * flapA * f * 0.8); }
      p.needsUpdate = true; tentGeo.computeVertexNormals();
      const tr = si === 2 && t > wSlices - 0.3; if (tentMat.transparent !== true) tentMat.transparent = true; tentMat.opacity = tr ? lerp(1, 0.55, prog(t, wSlices - 0.3, 0.5)) : 1; tentMat.depthWrite = !tr;
    }
    tentGuy.visible = tentOn;
    if (tentOn) {
      const crawl = si === 1 ? prog(t, wTent + 0.2, 1.3, ease.inOut) : 1;
      tentGuy.position.set(TENT.x + lerp(2.6, 0.1, crawl), 0, TENT.z + lerp(0.8, 0, crawl)); tentGuy.rotation.y = Math.PI + 0.3;
      tentGuy.userData.walk(t, si === 1 && crawl < 0.98);
      if (si === 2) { sit(tentGuy); tentGuy.userData.body.position.x = Math.sin(t * 40) * 0.03; tentGuy.userData.arms.forEach((a, k) => (a.rotation.x = (k ? -1 : 1) * 0.9 + Math.sin(t * 38) * 0.08)); }
      else { tentGuy.userData.body.position.x = 0; tentGuy.userData.arms.forEach(a => (a.rotation.x = 0)); }
    }
    // snow pile (S3)
    const pileOn = si === 3;
    pile.visible = pileOn; pileGuy.visible = pileOn && t < wSlumps + 0.1; mitten.visible = pileOn && t > wCaves + 0.2;
    if (pileOn) {
      const sl = prog(t, wSlumps - 0.1, 0.5, ease.in);
      pile.scale.set(1 + 0.35 * sl, Math.max(0.05, 1 - 0.68 * sl), 1 + 0.35 * sl);
      const c = prog(t, T0(3), wSlumps - T0(3), ease.inOut);
      pileGuy.position.set(PILE.x + lerp(2.6, 0.6, c), lerp(0, -0.2, c), PILE.z + 0.4); pileGuy.rotation.set(0, Math.PI, lerp(0, -1.0, c)); pileGuy.userData.walk(t, true);
      mitten.position.set(PILE.x + 0.3, 0.45 + 0.1 * Math.sin(t * 9), PILE.z + 0.5); mitten.rotation.z = Math.sin(t * 9) * 0.5;
      powder.visible = t > wSlumps;
      powder.userData.update(t, (i, tt) => { const age = tt - wSlumps; if (age < 0) return null; const f = Math.min(1, age / 1.2), a = i * 2.39; return [PILE.x + Math.cos(a) * (1.4 + f * 1.8), 0.2 + Math.sin(f * Math.PI) * (0.6 + (i % 5) * 0.2), PILE.z + Math.sin(a) * (1.4 + f * 1.8), 0.25 * (1 - f * 0.6)]; });
    } else powder.visible = false;

    // knife (S4)
    const s4 = si === 4;
    [drift, recess, cutBlock, knife, ...grooves].forEach(o => (o.visible = s4));
    if (s4) {
      const g = prog(t, T0(4) + 0.3, wKnife - T0(4) - 0.1, ease.linear); // groove progress around the outline
      const pts = [[-0.46, -0.19], [0.46, -0.19], [0.46, 0.19], [-0.46, 0.19], [-0.46, -0.19]];
      const seg = Math.min(3, Math.floor(g * 4)), f = g * 4 - seg;
      grooves.forEach((m, k) => { const kk = k < seg ? 1 : k === seg ? f : 0; m.visible = kk > 0.01; m.scale.set(k % 2 ? 1 : Math.max(0.01, kk), 1, k % 2 ? Math.max(0.01, kk) : 1); });
      const a = pts[seg], b = pts[seg + 1];
      const saw = Math.abs(Math.sin(t * 11)) * 0.18;
      const lift = prog(t, wKnife + 0.2, 0.9, ease.out);
      knife.position.set(KN.x + lerp(a[0], b[0], f) + lift * 0.8, 0.6 + 0.4 + saw + lift * 0.6, KN.z + lerp(a[1], b[1], f) + 0.1);
      knife.rotation.set(0.35, 0, 0.45 + Math.sin(t * 11) * 0.08);
      cutBlock.position.set(KN.x, 0.6 - 0.25 + lift * 0.9, KN.z); cutBlock.rotation.set(0, lift * 0.6, lift * 0.25);
      recess.visible = lift > 0.05;
      chips.visible = lift < 0.05;
      chips.userData.update(t, (i, tt) => { const ph = ((tt * 1.5 + i / 20) % 1); const kp = [knife.position.x, 0.62, knife.position.z]; return [kp[0] + Math.cos(i * 2.4) * ph * 0.3, kp[1] + Math.sin(ph * Math.PI) * 0.25, kp[2] + Math.sin(i * 2.4) * ph * 0.3, 0.6 * (1 - ph)]; });
    } else chips.visible = false;

    // builder (S5, S16)
    builder.visible = si === 5 || si === 16;
    if (builder.visible) {
      const nb = clamp(Math.floor(n), 0, NB - 1), b = blocks[nb];
      builder.position.set(0, 0, 0); builder.rotation.y = b.th - Math.PI / 2;
      builder.userData.walk(t, false); builder.userData.arms.forEach((a, k) => (a.rotation.z = -1.6 + Math.sin(t * 9 + k) * 0.3));
    }
    // family inside
    fam.forEach((v, k) => {
      v.visible = [8, 11, 13, 14].includes(si);
      const onPlat = si >= 11;
      const pos = onPlat ? [[-0.8, PH, -0.9], [0.1, PH, -1.1]][k] : [[-0.7, 0, -0.6], [0.3, 0, -0.9]][k];
      v.position.set(...pos); v.rotation.y = -Math.PI / 2 + (k ? -0.4 : 0.4); sit(v, 0);
      v.userData.arms.forEach((a, j) => (a.rotation.z = -0.5 + Math.sin(t * 2 + k + j) * 0.2));
    });
    // crawler (S9 through the door, S10 along the tunnel)
    crawler.visible = si === 9 || si === 10;
    if (crawler.visible) {
      const c = si === 9 ? prog(t, wCrawls - 0.5, 2.0, ease.inOut) : prog(t, T0(10), T1(10) - T0(10), ease.linear);
      const zz = si === 9 ? lerp(4.2, 1.1, c) : lerp(6.2, 2.2, c), yy = si === 9 ? 0 : zz > 5.6 ? lerp(0, TR.d, (6.2 - zz) / 0.6) : TR.d;
      crawler.position.set(-0.1, yy + 0.05, zz); crawler.rotation.set(0, Math.PI / 2, 0);
      crawler.userData.body.rotation.z = -1.2; crawler.userData.body.position.y = -0.25;
      crawler.userData.legs.forEach((l, k) => (l.rotation.z = 0.9 + Math.sin(t * 8 + k * Math.PI) * 0.4));
      crawler.userData.arms.forEach((a, k) => (a.rotation.z = -0.9 + Math.sin(t * 8 + k * Math.PI) * 0.5));
    }
    // cold air (S9 floods the floor, S10 pools in the trench)
    coldPuffs.visible = si === 9 || si === 10;
    if (si === 9) coldPuffs.userData.update(t, (i, tt) => { const born = wCrawls - 0.6 + i * 0.045; if (tt < born) return null; const f = Math.min(1, (tt - born) / 1.6); const a = (i * 2.39) % (Math.PI * 2); const ex = Math.sin(a) * 1.6 * Math.max(0, f - 0.4) / 0.6, ez = lerp(4.2, 2.1, Math.min(1, f / 0.4)) - (f > 0.4 ? (f - 0.4) / 0.6 * (2.1 + Math.cos(a) * 1.2) : 0); return [ex - 0.2, 0.18 + (i % 4) * 0.07, ez, 0.16 + f * 0.12]; });
    if (si === 10) coldPuffs.userData.update(t, (i, tt) => { const born = T0(10) + 0.3 + i * 0.05; if (tt < born) return null; const f = Math.min(1, (tt - born) / 1.6); const zz = lerp(6.6, 2.4 + (i % 10) * 0.3, ease.out(f)), yy = lerp(0.5, TR.d + 0.15 + (i % 3) * 0.1, ease.out(Math.min(1, f * 1.4))); return [-0.2 + Math.sin(i * 1.7) * 0.25 + Math.sin(tt * 2 + i) * 0.04, yy, zz, 0.13 + (i % 3) * 0.03]; });
    warmMotes.visible = si === 8 || si === 10 || si === 11;
    warmMotes.userData.update(t, (i, tt) => { const f = ((tt * 0.25 + i / 40) % 1); const a = i * 2.39; const r = 0.3 + (i % 7) * 0.2; return [Math.sin(a) * r * 0.9, 0.7 + f * 1.4, Math.cos(a) * r * 0.6 - 0.4, 1 - f * 0.6]; });
    // drips (S13) + drafts (S14) + vent steam/fresh air (S15, S17)
    drips.visible = si === 13 && t > wMelts - 0.6;
    drips.userData.update(t, (i, tt) => { const th = Math.PI - 1.4 + (i % 10) * 0.28, f = ((tt * 0.35 + i / 30) % 1); const y = lerp(1.9, 0.3, f); const r = cat.rAt(y) - BT / 2 - 0.05; return [Math.sin(th) * r, y, Math.cos(th) * r, 1]; });
    const draftOn = si === 14 && t > wDrafts - 1.2;
    streaks.forEach((m, k) => {
      streakMat.color.set(0xffffff); if (si === 2) { m.visible = t > wSlices - 0.5; const f = ((t * 1.3 + k * 0.137) % 1); m.position.set(TENT.x - 4 + f * 8, 0.3 + (k % 8) * 0.25, TENT.z - 1.2 + ((k * 7) % 10) * 0.25); m.scale.x = 1; m.rotation.set(0, 0, 0); return; }
      if (si === 0) { m.visible = true; const f = ((t * 1.6 + k * 0.137) % 1); m.position.set(hookX(t) + 14 - f * 22, 0.2 + (k % 6) * 0.3, HZ + 1.5 + ((k * 7) % 10) * 0.35); m.scale.x = 1.4; m.rotation.set(0, 0, 0); return; }
      if (draftOn) { m.visible = true; streakMat.color.set(0x5aaeff); const y = 0.3 + (k % 8) * 0.25; const stop = -(cat.rAt(y) + BT / 2 + 0.05); const f = ((t * 0.9 + k * 0.137) % 1); const x = lerp(-6.5, stop, f); m.position.set(x - 0.6, y, -1.5 + ((k * 7) % 10) * 0.3); m.scale.x = Math.max(0.05, Math.min(1, (stop - x + 1.2) / 1.2)); m.rotation.set(0, 0, 0); return; }
      m.visible = false;
    });
    steam.visible = si === 15 || si === 17;
    steam.userData.update(t, (i, tt) => { const f = ((tt * 0.4 + i / 24) % 1); return [Math.sin(i * 3 + tt) * 0.12 + f * 0.6, H + 0.05 + f * 1.6, Math.cos(i * 2 + tt) * 0.12, 0.1 + f * 0.25]; });
    freshAir.visible = si === 15 && t > wFresh - 0.5;
    freshAir.userData.update(t, (i, tt) => { const f = ((tt * 0.5 + i / 24) % 1); const a = i * 2.39; return [Math.sin(a) * lerp(1.2, 0.15, f), H + 0.8 - f * 0.9, Math.cos(a) * lerp(1.2, 0.15, f), 1.3 * (1 - f * 0.4)]; });

    // hook: sled + dogs racing along HZ
    const hookOn = si === 0;
    hookSled.visible = hookOn; dogs.forEach(d => (d.visible = hookOn)); traces.forEach(r => (r.visible = hookOn));
    if (hookOn) {
      const x = hookX(t);
      hookSled.position.set(x, 0.05 + Math.abs(Math.sin(t * 9)) * 0.03, HZ); hookSled.rotation.set(0, 0, Math.sin(t * 5) * 0.02);
      rider.userData.arms.forEach(a => (a.rotation.z = -0.8));
      dogs.forEach((d, k) => {
        const row = Math.floor(k / 2), side = k % 2 ? 1 : -1;
        d.position.set(x + 3.6 + row * 1.35 + Math.sin(t * 3 + k) * 0.08, 0, HZ + side * (0.35 + row * 0.12) + Math.sin(t * 2.3 + k) * 0.06);
        d.userData.run(t, 1);
        const a = [x + 1.6, 0.35, HZ], b = [d.position.x - 0.35, 0.45, d.position.z];
        const r = traces[k]; const dv = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = dv.length();
        r.position.set(...a); r.quaternion.setFromUnitVectors(V3(0, 1, 0), dv.normalize()); r.scale.y = L / (r.userData.len || 1);
      });
    }
    // hero extras
    const heroOn = si >= 17;
    restSled.visible = heroOn; restDogs.forEach((d, k) => { d.visible = heroOn; d.userData.run(t * 0.15, 0.15); d.children[0].position.y = 0.38; });
    heroFolk.forEach((v, k) => { v.visible = heroOn && si === 17; v.rotation.y = k ? -0.9 : Math.PI + 0.6; v.userData.walk(t, false); v.userData.arms[0].rotation.z = k ? -0.3 + Math.sin(t * 2) * 0.2 : -1.2 + Math.sin(t * 4) * 0.4; });
    spare.visible = spare2.visible = si >= 17 || si === 12;
  });

  // ---------------- Gus ----------------
  const miniO = new THREE.Object3D();
  on(t => {
    const si = curSi;
    gus.visible = false; miniM.visible = si === 12;
    gus.rotation.set(0, 0, 0);
    if (si === 12) {
      gus.visible = true;
      const land = prog(t, T0(12) - 0.05, 0.8, ease.out);
      const buildK = prog(t, T0(12) + 0.6, wHead - T0(12) - 0.9, ease.linear);
      const nM = buildK * mini.blocks.length;
      const cur = mini.blocks[clamp(Math.floor(nM), 0, mini.blocks.length - 1)];
      gus.position.set(MINI.x + lerp(-1.4, 0, land), lerp(1.0, 0, land), MINI.z);
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) { gus.rotation.y = -cur.th - Math.PI / 2 + Math.PI; gus.position.y = Math.abs(Math.sin(t * 10)) * 0.02; gus.rotation.z = buildK < 1 ? Math.sin(t * 12) * 0.15 : 0; }
      const pop = prog(t, wHead - 0.2, 0.35, ease.out);
      if (pop > 0) {
        const phi = 1.1 + Math.sin(t * 3) * 0.12; gus.rotation.set(0, phi, 0.9 * pop);
        gus.position.set(MINI.x + Math.cos(phi) * 0.177 * pop, lerp(gus.position.y, 0.6, pop) + (pop >= 1 ? Math.abs(Math.sin(t * 5)) * 0.015 : 0), MINI.z - Math.sin(phi) * 0.177 * pop);
        gus.rotation.order = 'YXZ';
      } else gus.rotation.order = 'XYZ';
      mini.blocks.forEach((b, i) => {
        const k = clamp(nM - i);
        if (k <= 0.001) { miniO.scale.setScalar(0.0001); miniO.position.set(0, -50, 0); }
        else { const e = ease.out(k); miniO.position.set(MINI.x + lerp(b.x * 0.3, b.x, e), lerp(0.4, b.y, e), MINI.z + lerp(b.z * 0.3, b.z, e)); miniO.rotation.order = 'YXZ'; miniO.rotation.set(-b.lean, b.th, 0); miniO.scale.set(b.len, b.h, b.t); }
        miniO.updateMatrix(); miniM.setMatrixAt(i, miniO.matrix);
      });
      miniM.instanceMatrix.needsUpdate = true;
    } else if (si === 18) {
      gus.visible = true;
      const k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gus.position.set(GF.x + lerp(-0.9, 0, k), GF.y + Math.sin(k * Math.PI) * 0.06, GF.z + lerp(0.25, 0, k));
      gus.rotation.set(0, -0.15 + Math.sin(t * 2.2) * 0.06, 0);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y = GF.y + Math.abs(Math.sin(t * 3.2)) * 0.012;
    }
    kit.popScale(bGus, t >= BG.a && t < BG.b ? popK(t, BG.a, 0.3) : 0);
    bGus.position.set(MINI.x + 0.25, 1.25, MINI.z + 0.1);
    kit.popScale(bNext, t >= BN.a ? popK(t, BN.a, 0.3) : 0);
    { const u = clamp((t - T0(18)) / (END - T0(18))), a = finalCam(u).a; bNext.position.set(gc.x + Math.cos(a) * 0.36, gc.y - 0.16, gc.z - Math.sin(a) * 0.36); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    snow.visible = true;
    {
      const near = [4, 7, 9, 10, 12, 13, 18].includes(curSi);
      const c = new THREE.Vector3(); cam.getWorldDirection(c); c.multiplyScalar(curSi === 0 ? 3.5 : near ? 2.6 : 4.5).add(cam.position);
      snow.userData.update(t, c, curSi === 0 ? 8 : near ? 6 : 10, curSi === 0 ? 1.15 : near ? 0.55 : 0.9, curSi === 0 ? [-16, -1.5, 2.5] : curSi === 2 ? [7, -1.2, 0.5] : [2.2, -1.3, 0.6], 0.5);
    }
  });
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  // S0 hook: low tracking run beside the dog team, ice rubble whipping past in the foreground
  dir.follow(0, (t, u) => { const x = hookX(t); return { pos: [x + 5.2 - u * 3.0, 0.95 + Math.sin(t * 3.1) * 0.08, HZ + 5.4], look: [x + 3.2 - u * 1.4, 0.55, HZ] }; });
  // S1-S2 the hide tent: pops up, then the wind
  dir.follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T1(2) - T0(1))); const a = lerp(0.9, -0.2, k), R = lerp(7.5, 4.2, ease.inOut(k)); return { pos: [TENT.x + Math.sin(a) * R, lerp(2.4, 1.5, k), TENT.z + Math.cos(a) * R], look: [TENT.x, lerp(1.0, 1.1, k), TENT.z] }; });
  // S3 snow pile slumps
  dir.follow(T0(3), (t, u) => { const a = lerp(0.2, -0.5, u), R = lerp(6.5, 4.6, u); return { pos: [PILE.x + Math.sin(a) * R, lerp(1.9, 1.4, u), PILE.z + Math.cos(a) * R], look: [PILE.x + 0.3, 0.6, PILE.z] }; });
  // S4 knife close-up
  dir.follow(T0(4), (t, u) => { const a = lerp(0.7, -0.2, u), R = lerp(2.3, 1.9, u); return { pos: [KN.x + Math.sin(a) * R, lerp(1.45, 1.35, u), KN.z + Math.cos(a) * R], look: [KN.x, lerp(0.55, 0.85, u), KN.z] }; });
  // S5 the spiral rises: orbit up around the growing dome
  dir.follow(T0(5), (t, u) => { const a = lerp(0.1, 2.6, u), R = lerp(4.6, 6.0, u); return { pos: [Math.sin(a) * R, lerp(1.4, 4.4, u), Math.cos(a) * R], look: [0, lerp(0.6, 1.3, u), 0] }; });
  // S6 front view: ghost sags, chain flips onto the dome
  dir.follow(T0(6), (t, u) => ({ pos: [lerp(-3.4, 2.6, u), lerp(3.0, 2.0, u), lerp(10.0, 7.4, u)], look: [0, lerp(2.4, 1.4, u), 0] }));
  // S7 trapped-air block close-up
  dir.follow(T0(7), (t, u) => { const a = lerp(-0.2, 1.4, u) + 0.5, R = lerp(2.5, 1.5, u); return { pos: [BLK.x + Math.sin(a) * R, lerp(1.4, 0.8, u), BLK.z + Math.cos(a) * R], look: [BLK.x - 0.2, 0.35, BLK.z] }; });
  // S8 front cutaway with thermometers
  dir.follow(T0(8), (t, u) => { const a = lerp(-0.6, 0.45, u), R = lerp(7.2, 5.2, u); return { pos: [-0.6 + Math.sin(a) * R, lerp(2.6, 1.7, u), Math.cos(a) * R], look: [-0.9, 0.95, 0] }; });
  // S9-S10 side section: door at floor level, then the tunnel cold trap
  dir.follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (T1(10) - T0(9))); const k2 = ease.inOut(clamp((t - T0(10) + 0.2) / 1.2)), k9 = clamp((t - T0(9)) / (T1(9) - T0(9))); const p9 = [lerp(6.6, 4.6, k9), lerp(1.5, 1.2, k9), lerp(-0.6, 3.8, k9)]; return { pos: seg(p9, [lerp(5.8, 5.0, k) , 2.9, lerp(3.4, 4.6, k)], k2), look: [0, lerp(0.5, -0.3, k2), lerp(lerp(1.0, 2.0, k9), 3.4, k2)] }; });
  // S11 platform rises inside
  dir.follow(T0(11), (t, u) => { const a = lerp(0.7, -0.45, u), R = lerp(5.2, 3.8, u); return { pos: [Math.sin(a) * R, lerp(1.5, 2.2, u), Math.cos(a) * R], look: [0, lerp(0.9, 1.4, u), -0.4] }; });
  // S12 Gus builds his own
  dir.follow(T0(12), (t, u) => { const a = lerp(1.3, 0.2, u), R = lerp(3.0, 2.1, u); return { pos: [MINI.x + Math.sin(a) * R, lerp(1.05, 1.15, u), MINI.z + Math.cos(a) * R], look: [MINI.x, lerp(0.45, 0.75, u), MINI.z] }; });
  // S13 lamp close
  dir.follow(T0(13), (t, u) => { const a = lerp(0.35, -0.7, u), R = lerp(2.4, 1.7, u); return { pos: [0.65 + Math.sin(a) * R, lerp(1.35, 1.15, u), 0.1 + Math.cos(a) * R], look: [0.2, lerp(0.85, 1.05, u), -0.6] }; });
  // S14 glaze + drafts: pull back to see the shell
  dir.follow(T0(14), (t, u) => { const a = lerp(-0.6, 0.35, u), R = lerp(4.6, 6.6, u); return { pos: [-1.2 + Math.sin(a) * R, lerp(1.6, 2.2, u), Math.cos(a) * R], look: [-1.3, 1.0, -0.3] }; });
  // S15 vent + window from outside
  dir.follow(T0(15), (t, u) => { const a = lerp(-0.1, 1.2, u), R = lerp(6.8, 4.8, u); return { pos: [Math.sin(a) * R, lerp(3.9, 2.3, u), Math.cos(a) * R], look: [Math.sin(0.75) * 1.0, lerp(2.2, 1.3, u), Math.cos(0.75) * 1.0] }; });
  // S16 time-lapse: fast orbit while the dome builds
  dir.follow(T0(16), (t, u) => { const a = lerp(-1.4, 1.2, u), R = lerp(7.4, 6.2, u); return { pos: [Math.sin(a) * R, lerp(3.4, 2.2, u), Math.cos(a) * R], look: [0, 1.0, 0] }; });
  // S17 golden hero
  dir.follow(T0(17), (t, u) => { const a = lerp(-0.9, 0.35, u), R = lerp(14, 8.0, u); return { pos: [Math.sin(a) * R, lerp(5.0, 2.4, u), 1.5 + Math.cos(a) * R], look: [0, lerp(1.6, 1.3, u), 0.8] }; });
  // S18 Gus on the spare block, camera gliding in alongside
  dir.follow(T0(18), (t, u) => {
    const { pos } = finalCam(u);
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.05, -0.46) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [w45, wSlices, wSlumps, wTwist, wHolds, wSags, wSqueezed, wAir, w45b, wSixteen, wRush, wFix, wWarmest, wHead, wMelts, wGlaze, wWindow, wHour, T0(17) + 0.5].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wSlumps, type: 'thud' }, { t: wKnife + 0.2, type: 'thud' }, { t: wHead, type: 'pop' }, { t: BG.a, type: 'pop' }, { t: BN.a, type: 'pop' }, { t: wSqueezed, type: 'ding' }, { t: wFix + 0.2, type: 'ding' }, { t: wWindow, type: 'ding' }, { t: T0(17) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

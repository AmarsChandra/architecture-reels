// Chinampas of Xochimilco: scene + shot list. One block per script sentence (T0(i)).
// The main plot ("chinampa") lies along x at the origin: x -24..24, z -2.9..2.9, water at y = 0, lake bed y = BED.
// Cutaway shots hide the open water and show a translucent water block whose front face is the plane z = 3
// (the plot's front edge); the camera always stays at z > 3 for those.
import { withFollow, liveLabel, placeHud, colorGeo, colorMesh, vcMat, seeded, waterTexture, weaveTexture, soilTexture, willowGeo, flatBoat, canoe } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const BED = -2.4, TOP = 0.6, PL = 48, PW = 5.8, ZF = 3.0;   // ZF: front face of the cutaway
  const PITCH = 11, CANAL = (k) => k * PITCH + PITCH / 2;     // canal centre between row k and k+1
  const cutOn = t => (t >= T0(6) && t < T0(7)) || (t >= T0(9) && t < T0(10));

  // ---------------- water ----------------
  const wTex = waterTexture(7); wTex.repeat.set(4000 / 6, 4000 / 6);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.35, metalness: 0.05 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);

  // ---------------- far context: Mexico City skyline + volcanoes ----------------
  const skyline = kit.city(scene, [-520, -540, 520, -430], { seed: 5, minH: 10, maxH: 80, cell: 24, fill: 0.8 });
  const shore = kit.plane(scene, [3000, 700], 0x9c9a7c, [0, 0.15, -760]);
  const volc = (() => { const L = [];
    for (const [x, z, h, r] of [[-420, -820, 150, 190], [-150, -860, 120, 170], [380, -800, 170, 200], [620, -760, 90, 150], [-700, -700, 80, 160]]) {
      L.push({ geo: new THREE.ConeGeometry(1, 1, 7), s: [r, h, r], p: [x, h / 2 - 2, z], c: 0x8d8a86 });
      L.push({ geo: new THREE.ConeGeometry(1, 1, 7), s: [r * 0.3, h * 0.3, r * 0.3], p: [x, h * 0.85 - 2, z], c: 0xf3f1ec });
    }
    const m = colorMesh(scene, L, vcMat({ flat: true })); m.castShadow = false; return m; })();

  // ---------------- reeds of the open lake (hidden once the farm appears) ----------------
  const reeds = (() => { const r = rng(21), L = [], g = new THREE.ConeGeometry(0.06, 1, 4); g.translate(0, 0.5, 0);
    for (let k = 0; k < 2600; k++) {
      const x = -90 + r() * 180, z = -10 - Math.pow(r(), 0.7) * 22, h = 1.6 + r() * 1.8;
      L.push({ geo: g, s: [1, h, 1], p: [x, -0.1, z], c: r() < 0.2 ? 0xb9a35a : r() < 0.6 ? 0x6f8f35 : 0x86a542, rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3 });
    }
    return colorMesh(scene, L, vcMat()); })();

  // ---------------- materials ----------------
  const weaveTex = weaveTexture(4); weaveTex.repeat.set(PL / 2, 2);
  const weaveMat = kit.mat(0xffffff, { unique: true }); weaveMat.map = weaveTex;
  const weaveEndTex = weaveTexture(5); weaveEndTex.repeat.set(3, 2);
  const weaveEndMat = kit.mat(0xffffff, { unique: true }); weaveEndMat.map = weaveEndTex;
  const soilTex = soilTexture('#5b4632', 11); soilTex.repeat.set(PL / 3, 2);
  const soilMat = kit.mat(0xffffff, { unique: true }); soilMat.map = soilTex;
  const mudMat = kit.mat(0x4a3a2b, { unique: true });
  const plantMat = kit.mat(0x6f8a3c, { unique: true });
  const stakeMat = kit.mat(0x8a6a48);
  const CLOTH = [0xd9433b, 0xf2b632, 0x2f7fc1, 0xe0457b, 0x3aa57a, 0x8e44ad];
  const person = (parent, p, c) => { const g = kit.person(parent, p); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.6, 8), kit.mat(c)); sh.position.y = 1.0; sh.castShadow = true; g.add(sh);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 10), kit.mat(0xd8c08a)); hat.position.y = 1.68; g.add(hat); return g; };

  // ---------------- cutaway: translucent water block + lake bed ----------------
  const cut = new THREE.Group(); scene.add(cut); cut.visible = false;
  const xwMat = new THREE.MeshStandardMaterial({ color: 0x3f9fb0, transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.3 });
  const xw = new THREE.Mesh(new THREE.BoxGeometry(600, -BED, 400), xwMat); xw.position.set(0, BED / 2, ZF - 200); xw.renderOrder = 2; cut.add(xw);
  const surfMat = new THREE.MeshStandardMaterial({ color: 0x4f8f86, transparent: true, opacity: 0.55, depthWrite: false });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), surfMat); surf.rotation.x = -Math.PI / 2; surf.position.set(0, 0, ZF - 200); surf.renderOrder = 3; cut.add(surf);
  { const r = rng(5), L = [{ s: [600, 60, 400], p: [0, BED - 30, ZF - 200], c: 0x6e5a44 }];
    for (let k = 0; k < 420; k++) L.push({ s: [0.5 + r() * 1.4, 0.25 + r() * 0.5, 0.5 + r() * 1.2], p: [-70 + r() * 140, BED + 0.05, ZF - 0.5 - r() * 50], c: r() < 0.5 ? 0x5e4c3a : 0x7f6a52 });
    for (let k = 0; k < 360; k++) L.push({ s: [0.3 + r() * 0.7, 0.18, 0.06], p: [-70 + r() * 140, BED - 0.3 - r() * 3.4, ZF + 0.02], c: r() < 0.5 ? 0x8a735a : 0x4f3f30 });
    for (let k = 0; k < 300; k++) L.push({ s: [0.3 + r() * 0.7, 0.18, 0.06], p: [-70 + r() * 140, BED - 3.8 - r() * 8, ZF + 0.02], c: r() < 0.5 ? 0x8a735a : 0x4f3f30 });
    colorMesh(cut, L); }
  // bubbles + drifting specks in the cutaway water (animated detail)
  const NB = 140, bubIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xeaf6fb, { roughness: 0.3 }), NB); bubIM.frustumCulled = false; cut.add(bubIM);
  const bubs = (() => { const r = rng(61), a = []; for (let k = 0; k < NB; k++) a.push({ x: -30 + r() * 60, z: ZF + 0.15 + r() * 0.4, s: 0.05 + r() * 0.09, v: 0.5 + r() * 0.8, ph: r() * 10 }); return a; })();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
  function updateBubbles(t, cx) {
    bubs.forEach((b, k) => { const span = -BED, y = BED + ((b.ph + t * b.v) % span);
      _p.set(cx + b.x + Math.sin(t * 3 + b.ph) * 0.15, y, b.z); _s.setScalar(b.s); _m.compose(_p, _q.identity(), _s); bubIM.setMatrixAt(k, _m); });
    bubIM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- the main plot ----------------
  const plot = new THREE.Group(); scene.add(plot);
  // stakes around the perimeter
  const stakes = [];
  const stakeGeo = new THREE.CylinderGeometry(0.09, 0.11, TOP + 0.6 - BED + 0.4, 6);
  const addStake = (x, z) => { const m = new THREE.Mesh(stakeGeo, stakeMat); m.castShadow = true; plot.add(m); const yy = (TOP + 0.6 + BED - 0.4) / 2; stakes.push({ m, x, z, y: yy, tA: T0(4) + 0.25 + (x + 24) / 48 * D(4) * 0.72 + (z < 0 ? 0.08 : 0) }); };
  for (let x = -24; x <= 24.01; x += 2) { addStake(x, ZF - 0.02); addStake(x, -ZF + 0.02); }
  for (const x of [-24, 24]) for (let z = -1.5; z <= 1.51; z += 1.5) addStake(x, z);
  // woven reed walls (grow along x in S4)
  const FH = TOP + 0.35 - BED;
  const wallF = kit.box(plot, [PL, FH, 0.1], 0, [0, BED, ZF - 0.05], { material: weaveMat });
  const wallB = kit.box(plot, [PL, FH, 0.1], 0, [0, BED, -ZF + 0.05], { material: weaveMat });
  const wallE = [-1, 1].map(s => kit.box(plot, [0.1, FH, 2 * ZF], 0, [s * PL / 2, BED, 0], { material: weaveEndMat }));
  [wallF, wallB].forEach(w => { w.geometry.translate(PL / 2, 0, 0); w.position.x = -PL / 2; });
  // fill layers: mud / plants alternating, topsoil last
  const NL = 8, LH = (TOP - BED) / NL, layers = [];
  for (let k = 0; k < NL; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(PL - 0.2, LH, PW - 0.15), k === NL - 1 ? soilMat : k % 2 ? plantMat : mudMat);
    m.castShadow = m.receiveShadow = true; plot.add(m); layers.push({ m, y: BED + LH * (k + 0.5), tA: T0(6) + 0.15 + k * 0.4 });
  }
  // 0.5 m bar (S6)
  const hBar = new THREE.Group(); plot.add(hBar); hBar.visible = false;
  { const c = 0xff6b3d; kit.box(hBar, [0.14, TOP, 0.14], c, [-4.5, 0, ZF + 0.3], { emissive: c, emissiveIntensity: 0.35 });
    for (const y of [0, TOP]) kit.box(hBar, [0.8, 0.1, 0.14], c, [-4.5, y - 0.05, ZF + 0.3], { emissive: c, emissiveIntensity: 0.35 }); }
  // dimension bars (S5)
  const dims = new THREE.Group(); plot.add(dims); dims.visible = false;
  const dimL = kit.box(dims, [PL, 0.35, 0.35], 0xff6b3d, [0, TOP + 0.9, ZF + 1.6], { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimW = kit.box(dims, [0.35, 0.35, 2 * ZF], 0xffd23d, [PL / 2 + 1.6, TOP + 0.9, 0], { emissive: 0xffd23d, emissiveIntensity: 0.4 });
  for (const x of [-PL / 2, PL / 2]) kit.box(dims, [0.3, 1.6, 0.3], 0xff6b3d, [x, TOP + 0.2, ZF + 1.6], { emissive: 0xff6b3d, emissiveIntensity: 0.4 });

  // crumbling clods (S7)
  const clods = (() => { const r = rng(33), a = [];
    for (let k = 0; k < 18; k++) { const m = kit.box(plot, [0.5 + r() * 0.4, 0.35 + r() * 0.3, 0.45 + r() * 0.3], 0x5b4632, [0, 0, 0], { center: true }); m.visible = false;
      a.push({ m, x: -7 + r() * 12, tA: T0(7) + 0.5 + r() * (D(7) - 1.0), sp: r() * 6 }); }
    return a; })();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xe8f4f0, transparent: true, opacity: 0.8 });
  const rings = clods.map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 4, 20), ringMat); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); return m; });

  // willows along both long edges
  const willowGeos = Array.from({ length: 6 }, (_, k) => willowGeo(50 + k, 8.5));
  const willowMat = vcMat({ roughness: 0.9, flat: true });
  const willows = [];
  for (let x = -22; x <= 22.01; x += 4) for (const s of [1, -1]) {
    const m = new THREE.Mesh(willowGeos[willows.length % 6], willowMat); m.castShadow = true; m.position.set(x, TOP, s * (ZF - 0.35)); m.rotation.y = willows.length; plot.add(m);
    willows.push({ m, x, s, tA: T0(8) + 0.35 + (x + 22) / 44 * D(8) * 0.7 + (s < 0 ? 0.1 : 0), ph: willows.length * 1.3 });
  }
  // roots (S9): front-row willows send roots down through the plot into the lake bed (drawn on the section face)
  const roots = [];
  { const r = rng(44);
    willows.filter(w => w.s > 0).forEach((w, n) => {
      for (let j = 0; j < 6; j++) {
        const x1 = w.x + (r() - 0.5) * 2.6, y1 = BED - 0.6 - r() * 2.6;
        const m = kit.rod(scene, [w.x + (r() - 0.5) * 0.3, TOP - 0.05, ZF + 0.06], [x1, y1, ZF + 0.06], 0.05 + r() * 0.04, 0xdcc08a, { emissive: 0x4a3a20, emissiveIntensity: 0.3 });
        roots.push({ m, tA: T0(9) + 0.3 + n * 0.12 + j * 0.06 });
        const m2 = kit.rod(scene, [x1, y1, ZF + 0.07], [x1 + (r() - 0.5) * 2.2, y1 - 0.4 - r() * 0.8, ZF + 0.07], 0.035, 0xdcc08a);
        roots.push({ m: m2, tA: T0(9) + 1.2 + n * 0.12 + j * 0.06 });
      }
    }); }

  // crops (instanced, per-instance colour) on the main plot
  const cropGeo = new THREE.IcosahedronGeometry(0.42, 0);
  const crops = []; { for (let x = -22.5; x <= 22.5; x += 1.0) for (const z of [-1.5, -0.5, 0.5, 1.5]) crops.push({ x: x + (z * 7 % 1) * 0.3, z }); }
  const cropIM = new THREE.InstancedMesh(cropGeo, kit.mat(0xffffff), crops.length); cropIM.castShadow = true; plot.add(cropIM);
  { const c = new THREE.Color(), pal = [0x4f9a3a, 0x6fbf4a, 0x3f8a3a, 0xd94a3a, 0xf2b632, 0xe0457b];
    crops.forEach((p, k) => { c.set(pal[(k * 7 + (k >> 2)) % pal.length]); cropIM.setColorAt(k, c); }); cropIM.instanceColor.needsUpdate = true; }
  function setCrops(fn) {      // fn(k, x) -> scale
    crops.forEach((p, k) => { const s = fn(k, p.x); _p.set(p.x, TOP + 0.3 * s, p.z); _s.set(s, s * 1.2, s); _m.compose(_p, _q.identity(), _s); cropIM.setMatrixAt(k, _m); });
    cropIM.instanceMatrix.needsUpdate = true;
  }
  // wet mud patches (S12)
  const patches = [0, 1, 2, 3, 4, 5].map(n => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 12), kit.mat(0x2e2219)); m.position.set(-3 + n * 1.2, TOP + 0.02, 1.2 - (n % 2) * 0.9); m.visible = false; plot.add(m); return m; });

  // ---------------- naive heap (S2-S3) ----------------
  const heap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.2, 14), mudMat); heap.castShadow = true; scene.add(heap); heap.visible = false;
  const murk = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x6b5236, transparent: true, opacity: 0.6, depthWrite: false })); murk.rotation.x = -Math.PI / 2; murk.position.y = 0.03; scene.add(murk); murk.visible = false;
  const lumps = [0, 1, 2, 3, 4, 5, 6].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), mudMat); m.visible = false; scene.add(m); return m; });
  const heapCanoe = canoe(kit, scene, { L: 5.5 }); heapCanoe.position.set(-2, 0.1, 6.5); heapCanoe.rotation.y = 0.15;
  const digger = person(heapCanoe, [0.6, 0.15, 0], 0x2f7fc1);
  const shovel = kit.rod(digger, [0.2, 1.2, 0.3], [1.3, 0.1, 0.4], 0.05, 0x7a5a3a);

  // ---------------- the farm: rows of finished plots that rise out of the water (S11+, and the hook) ----------------
  const farmRows = [];
  const plotGeo = new THREE.BoxGeometry(PL, TOP + 0.8, PW); plotGeo.translate(0, (TOP - 0.8) / 2, 0);
  const farmSoil = kit.mat(0x5b4632);
  const COLS = [-2, -1, 0, 1, 2];
  for (let k = -9; k <= 9; k++) {
    const g = new THREE.Group(); g.position.z = k * PITCH; scene.add(g); g.visible = false;
    const cols = COLS.filter(c => !(k === 0 && c === 0));
    const pIM = new THREE.InstancedMesh(plotGeo, soilMat, cols.length); pIM.receiveShadow = true;
    cols.forEach((c, n) => { _m.makeTranslation(c * (PL + 4), 0, 0); pIM.setMatrixAt(n, _m); }); g.add(pIM);
    const r = rng(300 + k);
    const wIM = willowGeos.slice(0, 3).map(geo => { const m = new THREE.InstancedMesh(geo, willowMat, cols.length * 8 + 2); m.castShadow = Math.abs(k) < 3; m.count = 0; g.add(m); return m; });
    cols.forEach(c => { for (let x = -22; x <= 22.01; x += 4) for (const s of [1, -1]) {
      const im = wIM[(r() * 3) | 0], sc = 0.85 + r() * 0.3;
      if (im.count >= im.instanceMatrix.count) continue;
      _e.set(0, r() * 6, 0); _q.setFromEuler(_e); _s.set(sc, sc * (0.9 + r() * 0.25), sc); _p.set(c * (PL + 4) + x, TOP, s * (ZF - 0.35)); _m.compose(_p, _q, _s); im.setMatrixAt(im.count++, _m);
    } });
    const cIM = new THREE.InstancedMesh(cropGeo, kit.mat(0xffffff), cols.length * 46 * 3); let n = 0; const cc = new THREE.Color(), pal = [0x4f9a3a, 0x6fbf4a, 0x3f8a3a, 0xd94a3a, 0xf2b632, 0xe0457b, 0xf5f0e8];
    cols.forEach(c => { const crop = (k * 5 + c * 3 + 100) % 7; for (let x = -22.5; x <= 22.5; x += 1.0) for (const z of [-1.3, 0, 1.3]) {
      _p.set(c * (PL + 4) + x, TOP + 0.25, z); _s.setScalar(0.8 + r() * 0.4); _m.compose(_p, _q.identity(), _s); cIM.setMatrixAt(n, _m); cc.set(pal[(crop + (r() < 0.25 ? 1 : 0)) % 7]); cIM.setColorAt(n, cc); n++; } });
    cIM.count = n; cIM.instanceColor.needsUpdate = true; g.add(cIM);
    farmRows.push({ g, k });
  }
  // the island town of the past (S15 only): low pale blocks on an island to the west
  const town = new THREE.Group(); scene.add(town); town.visible = false;
  { const isl = new THREE.Mesh(new THREE.CylinderGeometry(70, 74, 2, 32), kit.mat(0xb9a77e)); isl.position.set(-360, 0.2, -40); town.add(isl);
    const r = rng(9), L = [];
    for (let k = 0; k < 160; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 62, w = 4 + r() * 6, h = 2.5 + r() * 5;
      L.push({ s: [w, h, w * (0.7 + r() * 0.6)], p: [-360 + Math.cos(a) * d, 1.2 + h / 2, -40 + Math.sin(a) * d], ry: (r() < 0.5 ? 0 : 0.05), c: r() < 0.6 ? 0xeee4d0 : 0xd9b98a }); }
    colorMesh(town, L);
    kit.box(town, [270, 0.8, 3], 0xb9a77e, [-160, 0, -20]); }

  // ---------------- boats on the canals ----------------
  const boats = [];
  const addBoat = (k, x0, v, seed, tOn = 0, tOff = 1e9) => {
    const b = flatBoat(kit, scene, { L: 6.5, W: 2.1, seed, trim: CLOTH[seed % 6] });
    const p = person(b, [v > 0 ? -2.7 : 2.7, 0.62, 0], CLOTH[(seed + 2) % 6]);
    const pole = kit.rod(p, [0, 1.3, 0.25], [v > 0 ? -1.6 : 1.6, -2.8, 0.4], 0.045, 0x8a6a48);
    b.rotation.y = 0; boats.push({ b, p, pole, k, x0, v, ph: seed, tOn, tOff, zOff: (seed % 3 - 1) * 0.6 });
  };
  addBoat(-4, -40, 3.0, 1, 0, T0(1));                 // hook canal: coming toward the camera
  addBoat(-4, -10, 2.2, 3, 0, T0(1));
  addBoat(-4, 30, -1.8, 4, 0, T0(1));
  addBoat(0, 30, -2.5, 5, T0(11), T0(14) - 0.05); addBoat(-1, -40, 2.6, 2, T0(11)); addBoat(1, 10, -2.0, 6, T0(11)); addBoat(-2, -20, 3.0, 7, T0(11)); addBoat(2, 60, -2.4, 8, T0(11));
  addBoat(0, 70, -2.0, 9, T0(15)); addBoat(3, -70, 2.5, 10, T0(11)); addBoat(-3, 40, -2.2, 11, T0(11));
  // boat that bumps the bank (S10)
  const bumpBoat = flatBoat(kit, scene, { L: 6, W: 2.1, seed: 3, trim: 0xf2b632 }); bumpBoat.rotation.y = Math.PI / 2; bumpBoat.visible = false;
  const bumper = person(bumpBoat, [0, 0.62, 2.0], 0xe0457b);
  // scoop canoe (S12)
  const scoopCanoe = canoe(kit, scene, { L: 5.5 }); scoopCanoe.visible = false;
  const scooper = person(scoopCanoe, [0, 0.15, 0], 0x3aa57a);
  const scoopPole = new THREE.Group(); scooper.add(scoopPole); scoopPole.position.set(0, 1.3, 0);
  kit.rod(scoopPole, [0, 0, 0], [0, -3.2, 0], 0.05, 0x8a6a48); { const net = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6, 0, 6.28, 0, 1.6), kit.mat(0x3a2c20)); net.position.y = -3.2; net.rotation.x = Math.PI; scoopPole.add(net); }
  const scoopLumps = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), mudMat); m.visible = false; scene.add(m); return m; });

  // ---------------- Gus (S14 gag + ending) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const gBoat = flatBoat(kit, scene, { L: 4.2, W: 1.8, seed: 2, load: false, trim: 0x2f7fc1 }); gBoat.visible = false;
  const gPole = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.06, 0x9a7a52); gPole.visible = false;
  const GZ = CANAL(0), gX0 = -16;
  const tStick = at(/stick/i, T0(14) + 0.8, T0(14) + 1.7), tGlide = at(/glide/i, T0(14) + 2, T0(14) + 3.2);
  const endBoat = flatBoat(kit, scene, { L: 6, W: 2.1, seed: 4, trim: 0xe0457b }); endBoat.visible = false;
  const GE = V3(12, 0.77, GZ);                               // Gus perch at the prow of the moored boat
  endBoat.position.set(GE.x - 2.75, 0, GE.z);

  // ---------------- HUD overlays (screen-anchored; caption band ~ sy -0.18..0.18, keep clear) ----------------
  const hud = [];
  const H = (spr, t0, t1, sx, sy, frac) => { spr.visible = false; hud.push({ spr, t0, t1, sx, sy, frac }); return spr; };
  const lbl = (text, o = {}) => kit.label(scene, text, [0, 0, 0], 1, o);
  const bub = text => kit.bubble(scene, text, [0, 0, 0], 1);
  H(lbl('XOCHIMILCO'), T0(1) + 0.3, T1(1) + 0.1, 0, 0.78, 0.111);
  H(lbl('MEXICO CITY', { color: '#ffe9c2' }), at(/mexico/i, T0(1), T0(1) + 2.4), T1(1) + 0.1, 0, -0.72, 0.085);
  H(lbl('WASHES AWAY!', { color: '#ff5a3c', stroke: '#ffffff' }), at(/wash/i, T0(3), T0(3) + 2.4) - 0.1, T1(3) + 0.1, 0, 0.76, 0.104);
  H(lbl('WOVEN REED FENCE'), at(/weave/i, T0(4), T0(4) + 2) - 0.1, T1(4) + 0.1, 0, 0.76, 0.091);
  const w90 = at(/^(90|ninety)/i, T0(5), T0(5) + 1.8), w5 = at(/^(5|five)/i, T0(5) + 1.5, T0(5) + 2.6);
  H(lbl('≈ 90 m LONG', { color: '#ffb38a' }), w90, T1(5) + 0.1, 0, 0.76, 0.104);
  H(lbl('ONLY 5–10 m WIDE', { color: '#ffe08a' }), w5, T1(5) + 0.1, 0, -0.72, 0.098);
  H(lbl('MUD + PLANTS, LAYER BY LAYER'), T0(6) + 0.6, T1(6) + 0.1, 0, 0.78, 0.072);
  const wHalf = at(/^half/i, T0(6) + 1.5, T0(6) + 3.0);
  H(lbl('≈ 0.5 m ABOVE WATER', { color: '#ffe08a' }), wHalf, T1(6) + 0.1, 0, -0.72, 0.085);
  H(lbl('CRUMBLING!', { color: '#ff5a3c', stroke: '#ffffff' }), at(/crumb/i, T0(7), T0(7) + 2.5) - 0.1, T1(7) + 0.1, 0, 0.76, 0.111);
  H(lbl('AHUEJOTE WILLOW', { color: '#d9f29a' }), at(/willow/i, T0(8) + 1, T0(8) + 3) - 0.3, T1(8) + 0.1, 0, 0.78, 0.098);
  H(lbl('ROOTS GRIP THE LAKE BED', { color: '#ffe9c2' }), at(/grip/i, T0(9), T0(9) + 1.5) - 0.1, T1(9) + 0.1, 0, 0.78, 0.078);
  const wAnch = at(/anchor/i, T0(10) + 1.5, T0(10) + 2.8);
  H(lbl('NOT FLOATING', { color: '#ff8a6a', stroke: '#ffffff' }), at(/floating/i, T0(10) + 0.5, T0(10) + 1.2), T1(10) + 0.1, 0, 0.78, 0.098);
  H(lbl('ANCHORED', { color: '#9cf29a' }), wAnch, T1(10) + 0.1, 0, -0.72, 0.117);
  H(lbl('CANALS = ROADS'), at(/road/i, T0(11), T0(11) + 2.4) - 0.1, T1(11) + 0.1, 0, 0.78, 0.104);
  H(lbl('CANAL MUD = FERTILISER', { color: '#d9f29a' }), at(/scoop/i, T0(12) + 1, T0(12) + 2.6) - 0.1, T1(12) + 0.1, 0, 0.78, 0.078);
  const wFive = at(/^(5|five)/i, T0(13) + 1.5, T0(13) + 2.8);
  const hv = H(liveLabel(scene, [0, 0, 0], 1, { maxChars: 16, color: '#ffe08a' }), T0(13) + 0.2, T1(13) + 0.1, 0, 0.78, 0.091);
  H(bub('WAIT!'), tGlide - 0.1, T1(14) + 0.1, -0.05, 0.3, 0.1);
  H(lbl('TENOCHTITLAN', { color: '#ffe9c2' }), at(/island/i, T0(15) + 1.5, T0(15) + 3) - 0.1, T1(15) + 0.1, 0, 0.78, 0.098);
  const w170 = at(/^(170|hundred|one)/i, T0(16) + 1, T0(16) + 2.2), w1987 = at(/^(1987|nineteen)/i, T0(16) + 3, T0(16) + 5.5);
  const km = H(liveLabel(scene, [0, 0, 0], 1, { maxChars: 18 }), T0(16) + 0.9, T1(16) + 0.1, 0, 0.78, 0.091);
  H(lbl('WORLD HERITAGE · 1987', { color: '#ffe08a' }), w1987, T1(16) + 0.1, 0, -0.72, 0.085);
  H(lbl('XOCHIMILCO CHINAMPAS'), T0(17) + 0.5, timing.duration + 1, 0, 0.8, 0.094);
  H(lbl('Mexico City', { color: '#ffe9c2' }), T0(17) + 1.0, T0(18) + 0.1, 0, 0.38, 0.078);
  H(bub('Next?'), T0(18) + 0.6, timing.duration + 1, 0.3, -0.44, 0.08);

  // ---------------- timeline ----------------
  const tFarm = T0(11);
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    const cutting = cutOn(t);
    cut.visible = cutting; water.visible = !cutting;
    wTex.offset.set(t * 0.02, t * 0.035);
    if (cutting) updateBubbles(t, t < T0(7) ? 0 : 0);

    // farm rows: visible in the hook, then rise row by row from the centre in S11
    const farmVis = t < T0(1) || t >= tFarm;
    farmRows.forEach(r => {
      r.g.visible = farmVis;
      if (!farmVis) return;
      const k = t < T0(1) ? 1 : prog(t, tFarm + 0.1 + Math.abs(r.k) * 0.17, 0.6, ease.back);
      r.g.scale.set(1, Math.max(0.01, k), 1); r.g.position.y = (k - 1) * 1.5;
    });
    reeds.visible = !farmVis;
    skyline.visible = !(t >= T0(15) && t < T0(16)); town.visible = t >= T0(15) && t < T0(16);

    // main plot pieces
    plot.visible = t >= T0(4) - 0.05;
    stakes.forEach(s => { s.m.visible = t >= s.tA; const k = prog(t, s.tA, 0.28, ease.in); s.m.position.set(s.x, s.y + (1 - k) * 6, s.z); });
    const gw = prog(t, T0(4) + 0.6, D(4) * 0.8, ease.linear);
    [wallF, wallB].forEach(w => { w.scale.x = Math.max(0.001, gw); });
    wallE.forEach((w, n) => { w.visible = n === 0 ? gw > 0.02 : gw > 0.98; });
    wallF.visible = !cutting;
    const rot = prog(t, T0(7) + 0.3, 1.6);                   // reeds darken as they rot
    weaveMat.color.setRGB(1 - 0.45 * rot, 1 - 0.5 * rot, 1 - 0.55 * rot); weaveEndMat.color.copy(weaveMat.color);
    if (t >= T0(8)) { const k = prog(t, T0(8), 0.5); weaveMat.color.setRGB(0.55 + 0.45 * (1 - k) * 0, 0.5, 0.45); }
    layers.forEach(L => { L.m.visible = t >= L.tA; const k = prog(t, L.tA, 0.4, ease.out); L.m.position.y = L.y + (1 - k) * 4; });
    hBar.visible = wHalf != null && t >= wHalf - 0.1 && t < T0(7);
    dims.visible = t >= T0(5) && t < T0(6);
    dimL.scale.x = Math.max(0.01, prog(t, (w90 ?? T0(5) + 1) - 0.3, 0.6)); dimW.scale.z = Math.max(0.01, prog(t, (w5 ?? T0(5) + 2) - 0.2, 0.5));
    clods.forEach((c, n) => {
      const on_ = t >= c.tA && t < T0(8), k = clamp((t - c.tA) / 0.7);
      c.m.visible = on_ && k < 1; c.m.position.set(c.x, TOP - 0.1 - 3.2 * k * k, ZF + 0.25 + 0.9 * k); c.m.rotation.set(k * 2 + c.sp, k * 3, 0);
      const rk = clamp((t - c.tA - 0.45) / 0.9); rings[n].visible = on_ && rk > 0 && rk < 1; rings[n].position.set(c.x, 0.05, ZF + 1.1); rings[n].scale.setScalar(0.2 + rk * 1.0);
    });
    ringMat.opacity = 0.8;
    willows.forEach(w => { const k = t < w.tA ? 0 : prog(t, w.tA, 0.5, ease.back); w.m.visible = k > 0.01; w.m.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); w.m.rotation.z = Math.sin(t * 1.3 + w.ph) * 0.03; w.m.rotation.x = Math.sin(t * 1.1 + w.ph * 0.7) * 0.025; });
    roots.forEach(r => { const showR = t >= T0(9) && t < T0(10); r.m.visible = showR; if (showR) kit.growRod(r.m, prog(t, r.tA, 0.9, ease.out)); });

    // crops: pop in S10, harvest cycles in S13
    const tc = T0(10) - 0.2;
    cropIM.visible = t >= tc;
    if (t >= tc) {
      if (t < T0(13)) setCrops((k, x) => prog(t, tc + (x + 22) / 44 * 0.8, 0.4, ease.back));
      else {
        const cyc = Math.max(0.5, (wFive != null ? Math.max(wFive + 0.9, T1(13) - 0.3) : T1(13) - 0.3) - T0(13)) / 5, u = (t - T0(13)) / cyc, ph = u - Math.floor(u);
        setCrops((k, x) => { const w = clamp(ph * 1.6 - (x + 22) / 44 * 0.45); return u >= 5 ? 1 : Math.max(0.02, w < 0.75 ? w / 0.75 : 1 - (w - 0.75) * 4 * 0.98); });
        hv.userData.set(u >= 5 ? 'UP TO 5 HARVESTS / YEAR' : `HARVEST ${Math.min(5, Math.floor(u) + 1)} OF 5`);
      }
    }
    patches.forEach((p, n) => { p.visible = t >= T0(12) + 0.9 + n * 0.45 && t < T0(14); });

    // S2-S3 heap and slump
    heap.visible = t >= T0(2) && t < T0(4); murk.visible = t >= T0(3) && t < T0(4);
    { const g = prog(t, T0(2) + 0.2, D(2) - 0.1, ease.out), sl = prog(t, T0(3) + 0.3, D(3) - 0.2, ease.inOut);
      heap.scale.set(Math.max(0.01, g) * (1 + sl * 1.6), Math.max(0.01, g) * (1 - sl * 0.85), Math.max(0.01, g) * (1 + sl * 1.6)); heap.position.set(0, 1.6 * heap.scale.y - 0.9, 0);
      murk.scale.setScalar(4 + sl * 12); murk.material.opacity = 0.6 * (1 - 0.4 * sl); }
    heapCanoe.visible = t >= T0(2) && t < T0(4); heapCanoe.position.y = 0.1 + Math.sin(t * 2.1) * 0.05; heapCanoe.rotation.z = Math.sin(t * 1.7) * 0.03;
    digger.rotation.z = Math.sin(t * 6) * 0.25 * (t < T0(3));
    lumps.forEach((l, n) => { const tA = T0(2) + 0.1 + n * 0.38, k = clamp((t - tA) / 0.45); l.visible = t >= tA && k < 1 && t < T0(3);
      l.position.set(lerp(-1, (n % 3 - 1) * 0.8, k), 1.0 + Math.sin(k * Math.PI) * 2.2, lerp(6.5, 0.5, k)); });

    // boats on canals
    boats.forEach(o => { const vis = t >= o.tOn && t < o.tOff; o.b.visible = vis; if (!vis) return;
      const x = o.x0 + o.v * t; o.b.position.set(x, Math.sin(t * 2 + o.ph) * 0.05, CANAL(o.k) + o.zOff); o.b.rotation.z = Math.sin(t * 1.6 + o.ph) * 0.02;
      o.p.rotation.z = Math.sin(t * 2.4 + o.ph) * 0.15 * Math.sign(o.v); });

    // S10 bump
    bumpBoat.visible = t >= T0(10) - 0.05 && t < T0(11);
    { const k = prog(t, T0(10), 1.3, ease.in), back = prog(t, T0(10) + 1.3, 1.2, ease.out);
      bumpBoat.position.set(4, Math.sin(t * 2) * 0.04, lerp(10, ZF + 1.15, k) + back * 1.2); bumpBoat.rotation.z = (t > T0(10) + 1.3 ? Math.sin((t - T0(10) - 1.3) * 18) * 0.06 * (1 - back) : 0);
      bumper.rotation.x = t > T0(10) + 1.3 ? -0.25 * (1 - back) : 0; }

    // S12 scoop canoe
    scoopCanoe.visible = t >= T0(12) - 0.05 && t < T0(13);
    scoopCanoe.position.set(0, 0.1 + Math.sin(t * 2) * 0.04, ZF + 1.9); scoopCanoe.rotation.y = 0;
    { const cyc = ((t - T0(12)) / 1.1) % 1; scoopPole.rotation.x = -0.2 + (cyc < 0.5 ? cyc * 2 : 2 - cyc * 2) * -2.4; scoopPole.rotation.z = 0.15; }
    scoopLumps.forEach((l, n) => { const tA = T0(12) + 0.55 + n * 0.55, k = clamp((t - tA) / 0.5); l.visible = t >= tA && k < 1 && t < T0(13);
      l.position.set(-3 + n * 1.2, TOP + 0.2 + Math.sin(k * Math.PI) * 2.2, lerp(ZF + 1.6, 1.2 - (n % 2) * 0.9, k)); });

    // S14 Gus gag: poling, pole sticks, boat glides off, Gus clings to the upright pole
    const gOn = t >= T0(14) - 0.05 && t < T0(15);
    gBoat.visible = gPole.visible = gOn;
    if (gOn) {
      const bx = gX0 + (t - T0(14)) * 1.3 + prog(t, tStick, 2.5, ease.in) * 5;
      gBoat.position.set(bx, Math.sin(t * 2.2) * 0.05, GZ); gBoat.rotation.z = Math.sin(t * 1.8) * 0.02;
      const s = 1.0; gus.scale.setScalar(s); gus.visible = true;
      let gp, foot, top;
      if (t < tStick) {                                     // pushing: stroke cycle
        const cyc = ((t - T0(14)) / 0.8) % 1, lean = Math.sin(cyc * Math.PI * 2) * 0.12;
        gp = V3(bx - 1.2, 0.77, GZ); foot = V3(bx - 3.2 - cyc * 0.8, BED + 0.3, GZ + 0.5);
        top = V3(gp.x + 0.2, gp.y + 1.0 * s, GZ + 0.35); gus.rotation.set(0, 0, -0.15 + lean); gus.userData.flap(t, false);
      } else {                                              // stuck: pole rotates upright, Gus hangs on at the top
        const k = prog(t, tStick, 1.2, ease.out), sw = Math.sin((t - tStick) * 5) * 0.1 * (1 - prog(t, tStick + 1, 2));
        foot = V3(gX0 + (tStick - T0(14)) * 1.3 - 3.2 - 0.4, BED + 0.3, GZ + 0.5);
        const L = 4.6, a = lerp(0.62, 0.0, k) + sw;            // angle from vertical, leaning back toward -x initially... then upright
        top = V3(foot.x + Math.sin(a) * L * (1 - k) + Math.sin(sw) * L * k, foot.y + Math.cos(a) * L, foot.z - 0.15);
        gp = V3(top.x + 0.45, top.y - 1.0 * s, GZ); gus.rotation.set(0, lerp(0, Math.PI + 0.5, prog(t, tStick + 0.3, 0.8)), -sw * 1.5); gus.userData.flap(t, t > tGlide && t < tGlide + 0.8);
      }
      gus.position.copy(gp);
      gPole.position.copy(foot); const dv = top.clone().sub(foot); gPole.scale.set(1, dv.length(), 1); gPole.quaternion.setFromUnitVectors(V3(0, 1, 0), dv.normalize());
    }

    // ending: Gus flies onto the moored boat's prow (S17), then faces the camera
    endBoat.visible = t >= T0(16);
    endBoat.position.y = Math.sin(t * 1.9) * 0.04; endBoat.rotation.z = Math.sin(t * 1.4) * 0.015;
    if (t >= T0(17) + 0.6) {
      gus.visible = true; const s = 1.15; gus.scale.setScalar(s);
      const k = prog(t, T0(17) + 0.6, 2.2, ease.out);
      gus.position.set(GE.x + lerp(-14, 0, k), GE.y + endBoat.position.y + lerp(9, 0, k) + Math.sin(k * Math.PI) * 1.5, GE.z + lerp(-2, 0, k));
      gus.rotation.set(0, lerp(0.2, -0.55, k) + (k >= 1 ? Math.sin(t * 2.3) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 0.97 || (t > T0(18) + 0.4 && t < T0(18) + 0.9));
      if (k >= 0.97 && !(t > T0(18) + 0.4 && t < T0(18) + 0.9)) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * 1.35; });
    } else if (!gOn) gus.visible = false;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const CZ = CANAL(-4);
  dir
    // S0 hook: skim a canal between willow rows, boats coming the other way
    .follow(0, (t, u) => ({ pos: [62 - t * 15, 1.7 + Math.sin(t * 2.4) * 0.15, CZ - 1.0], look: [40 - t * 15, 1.4, CZ - 0.3] }))
    // S1 Xochimilco: track along the reeds of the open lake, city beyond
    .follow(T0(1), (t, u) => { const x = lerp(-46, -10, u); return { pos: [x, lerp(2.0, 3.2, u), -5.5], look: [x + 14, 3.5, -60] }; })
    // S2-S3 heap rises, then slumps
    .add({ t0: T0(2), orbit: { center: [0, 0.6, 0], radius: 15, radius2: 9, height: 6, height2: 3.0, a0: 0.2, a1: 1.5, lookY: 0.4 }, push: 0, drift: 0 })
    // S4 stakes slam down and the fence weaves, camera runs along it
    .follow(T0(4), (t, u) => { const x = lerp(-30, 20, u); return { pos: [x - 4, 2.4, 9.5], look: [x + 6, 0.2, 1] }; })
    // S5 long and narrow: high from the end so the plot runs up the frame
    .add({ t0: T0(5), from: { pos: [46, 30, 16], look: [2, 0, 0] }, to: { pos: [36, 21, 9], look: [-2, 0, 0] }, push: 0.04, drift: 0.12 })
    // S6 cutaway: layers fill the fence
    .add({ t0: T0(6), from: { pos: [-15, 1.6, 15], look: [-6, -0.8, 0] }, to: { pos: [6, 1.2, 12.5], look: [8, -0.8, 0] }, push: 0.04, drift: 0.06 })
    // S7 crumbling edge, close
    .add({ t0: T0(7), from: { pos: [-7, 1.6, 8.0], look: [-1, 0.1, 3] }, to: { pos: [2, 1.2, 7.0], look: [1, 0.1, 3] }, push: 0.05, drift: 0.12 })
    // S8 willows pop up along the edge
    .follow(T0(8), (t, u) => { const x = lerp(-30, 12, u); return { pos: [x, 1.9, 9.2], look: [x + 9, 3.0, 2.4] }; })
    // S9 cutaway: roots grip the lake bed
    .add({ t0: T0(9), from: { pos: [-12, -0.4, 13.5], look: [-6, -1.0, 0] }, to: { pos: [6, 0.6, 12], look: [8, -0.6, 0] }, push: 0.04, drift: 0.06 })
    // S10 a boat bumps the bank, nothing moves
    .add({ t0: T0(10), from: { pos: [15, 1.5, 11], look: [3, 1.2, 3] }, to: { pos: [11, 1.2, 8.5], look: [3, 1.2, 3] }, push: 0.05, drift: 0.15 })
    // S11 the farm rises, canals become roads
    .follow(T0(11), (t, u) => { const k = ease.inOut(u), ky = ease.out(u), kz = ease.in(u); return { pos: [lerp(14, 52, k), lerp(4, 46, ky), lerp(CANAL(0), 58, kz)], look: [lerp(-6, -4, k), lerp(1.5, 0, k), lerp(CANAL(0), -10, k)] }; })
    // S12 scooping canal mud onto the field
    .add({ t0: T0(12), from: { pos: [6.5, 2.2, 7.5], look: [-1, 0.8, 2] }, to: { pos: [3.5, 2.7, 7.3], look: [-2.5, 0.8, 1.5] }, push: 0.04, drift: 0.14 })
    // S13 harvest cycles: low along the crop rows between the willows
    .follow(T0(13), (t, u) => { const x = lerp(-26.5, -19, u); return { pos: [x, 2.3, 0.4], look: [x + 12, 0.5, 0] }; })
    // S14 Gus gag in the canal
    .follow(T0(14), (t, u) => { const bx = gX0 + Math.min(t - T0(14), tStick - T0(14) + 0.3) * 1.3; const k = prog(t, tStick + 0.1, 1.2, ease.inOut), px = gX0 + (tStick - T0(14)) * 1.3 - 3.6;
      return { pos: [lerp(bx - 6.5, px - 5.4, k) - u * 0.5, lerp(2.1, 2.8, k), GZ + 1.9], look: [lerp(bx + 0.5, px + 1.8, k), lerp(1.2, 2.5, k), GZ] }; })
    // S15 pull up and away west toward the old island city
    .follow(T0(15), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(20, -30, k), lerp(10, 70, k), lerp(26, 70, k)], look: [lerp(-20, -300, k), lerp(0, 0, k), lerp(0, -40, k)] }; })
    // S16 golden finale: crane low over the canal maze
    .follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(110, 40, k), lerp(9, 34, k), lerp(CANAL(1) + 0.5, 40, k)], look: [lerp(40, -40, k), lerp(2, 0, k), lerp(CANAL(1), -30, k)] }; })
    // S17-S18 reveal down the canal, settling beside Gus on the boat prow
    .follow(T0(17), (t, u) => {
      const s = 1.15, d = 7.6, ly = GE.y + 0.75 * s + 0.25 * d;
      const end = prog(t, T0(18) - 0.6, 1.0, ease.inOut), late = clamp((t - T0(18)) / Math.max(1, timing.duration - T0(18)));
      const fin = { pos: [GE.x + d - late * 0.3, GE.y + 0.75 * s + 1.0, GE.z + 1.3 - late * 1.6], look: [GE.x, ly, GE.z] };
      const k = ease.inOut(clamp((t - T0(17)) / Math.max(1, T0(18) - 0.4 - T0(17))));
      const a = { pos: [lerp(70, GE.x + d + 6, k), lerp(16, GE.y + 3.5, k), GE.z + 0.4], look: [lerp(10, GE.x, k), lerp(2.5, ly, k), GE.z] };
      return { pos: a.pos.map((v, i) => lerp(v, fin.pos[i], end)), look: a.look.map((v, i) => lerp(v, fin.look[i], end)) };
    });

  dir.punch([T0(3), at(/wash/i, T0(3), T0(3) + 2), w90, w5, wHalf, T0(7), at(/grip/i, T0(9), T0(9) + 2), wAnch, wFive, tStick, w170, w1987, T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // per-frame things that follow the camera: HUD, sun, counters
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    km.userData.set(`≈ ${Math.round(lerp(1, 170, prog(t, T0(16) + 0.9, Math.max(0.6, (w170 ?? T0(16) + 2) - T0(16) - 0.4), ease.out)))} km OF CANALS`);
    cam.getWorldDirection(fwd);
    const lx = cam.position.x + fwd.x * 40, lz = cam.position.z + fwd.z * 40, g = clamp((t - T0(16) + 0.2) / 1.4);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check for the closing shot (logged only)
  { const occ = []; plot.traverse(o => o.isMesh && occ.push(o));
    if (!kit.isClear(occ, [GE.x + 7.6, GE.y + 1.9, GE.z + 1.3], [GE.x, GE.y + 0.8, GE.z])) console.error('xochimilco: closing shot may be blocked'); }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 != null && h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  stakes.forEach((s, n) => n % 6 === 0 && sfx.push({ t: s.tA + 0.28, type: 'thud' }));
  layers.forEach(L => sfx.push({ t: L.tA + 0.35, type: 'thud' }));
  sfx.push({ t: T0(10) + 1.3, type: 'thud' }, { t: tStick, type: 'thud' }, { t: T0(17) + 0.5, type: 'ding' }, { t: (wFive ?? T0(13) + 2) + 0.1, type: 'ding' });

  console.error(`xochimilco: ${stakes.length} stakes, ${willows.length} willows, ${roots.length} roots, ${farmRows.length} farm rows`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Uros floating islands (Lake Titicaca): scene + shot list. One block per script sentence (T0(i)).
// Main island at the origin (radius RI). Water surface y = 0. Cutaway shots hide the open water and show a
// translucent water block whose front face is the plane z = 0; the camera always stays at z > 0 (outside it).
import { withFollow, liveLabel, placeHud, colorGeo, colorMesh, vcMat, reedTexture, rootTexture, reedClumpGeo, villager, hut, reedBoat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const cutOn = t => (t >= T0(5) && t < T0(7)) || (t >= T0(9) && t < T0(10)) || (t >= T0(12) && t < T0(13));
  const frontHide = [];                    // objects hidden while a cutaway is on (they sit in front of z = 0)

  // ---------------- lake: faceted animated chop that follows the camera + far plane ----------------
  const LAKE = 0x3f80ad;
  const farMat = kit.mat(LAKE, { roughness: 0.4, metalness: 0.05, unique: true });
  const farWater = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), farMat); farWater.rotation.x = -Math.PI / 2; farWater.position.y = -0.22; farWater.receiveShadow = true; scene.add(farWater);
  const SEA = 320, SEG = 120, CELL = SEA / SEG;
  const seaGeo = new THREE.PlaneGeometry(SEA, SEA, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: LAKE, roughness: 0.38, metalness: 0.06, flatShading: true });
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(77);
    g.fillStyle = '#3f80ad'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 70; k++) {
      const x = r() * 256, y = r() * 256, w = 18 + r() * 40, h = 2 + r() * 3, lite = r() < 0.6;
      g.fillStyle = lite ? `rgba(150,200,230,${0.35 + r() * 0.3})` : `rgba(30,80,120,${0.3 + r() * 0.3})`;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, Math.PI * 2); g.fill(); }
    }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
    const t1 = tx.clone(); t1.needsUpdate = true; t1.repeat.set(SEA / 8, SEA / 8); seaMat.map = t1; seaMat.color.set(0xffffff);
    const t2 = tx.clone(); t2.needsUpdate = true; t2.repeat.set(6000 / 8, 6000 / 8); farMat.map = t2; farMat.color.set(0xffffff); }
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = true; scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaLX = new Float32Array(seaPos.count), seaLZ = new Float32Array(seaPos.count);
  for (let i = 0; i < seaPos.count; i++) { seaLX[i] = seaPos.getX(i); seaLZ[i] = seaPos.getZ(i); }
  const waveY = (x, z, t, A = 0.12) => A * (0.55 * Math.sin(0.21 * x + 0.13 * z - 2.1 * t) + 0.4 * Math.sin(0.33 * x - 0.23 * z - 2.9 * t + 1.3) + 0.35 * Math.sin(0.13 * x + 0.41 * z - 3.4 * t + 0.4) + 0.3 * Math.sin(0.61 * x + 0.47 * z - 4.8 * t) + 0.2 * Math.sin(0.95 * x + 0.67 * z - 5.5 * t));
  function updateSea(t, cx, cz) {
    const ox = Math.round(cx / 8) * 8, oz = Math.round(cz / 8) * 8;
    sea.position.set(ox, 0, oz);
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, waveY(seaLX[i] + ox, seaLZ[i] + oz, t));
    seaPos.needsUpdate = true; seaGeo.computeBoundingSphere();
  }

  // ---------------- far shore: Andes + Puno ----------------
  { const r = rng(31), L = [];
    for (let k = 0; k < 46; k++) {
      const a = -Math.PI * 0.95 + (k / 46) * Math.PI * 1.9 + (r() - 0.5) * 0.05, d = 580 + r() * 120, h = 45 + r() * 75;
      const x = Math.sin(a) * d, z = -Math.cos(a) * d;
      L.push({ geo: new THREE.ConeGeometry(1, 1, 5), s: [90 + r() * 70, h, 70 + r() * 60], p: [x, h / 2 - 2, z], ry: r() * 3, c: r() < 0.5 ? 0x9c8668 : 0x8a7a63 });
      if (h > 100) L.push({ geo: new THREE.ConeGeometry(1, 1, 5), s: [24, 22, 20], p: [x, h - 11, z], c: 0xf2f0ea });
    }
    const m = colorMesh(scene, L, vcMat({ flat: true })); m.castShadow = false; }
  kit.plane(scene, [3000, 900], 0xb7a27a, [0, 0.25, -880]);
  kit.city(scene, [-260, -470, 60, -435], { seed: 7, minH: 5, maxH: 16, cell: 14, fill: 0.85 });

  // ---------------- reed beds (totora): merged clumps, each sways ----------------
  const clumpGeos = Array.from({ length: 10 }, (_, k) => reedClumpGeo(100 + k, 2.0, 24, 2.0, 3.2));
  const clumpMat = vcMat({ roughness: 0.9 });
  const clumps = [];
  const rc = rng(404);
  const addClump = (x, z, s = 1) => {
    const m = new THREE.Mesh(clumpGeos[clumps.length % 10], clumpMat); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = rc() * 6.28;
    m.receiveShadow = true; scene.add(m); clumps.push({ m, ph: rc() * 6.28, z });
    if (z > -1.5) frontHide.push(m);
    return m;
  };
  const field = (x0, x1, z0, z1, step, keep = () => true, s0 = 0.9, s1 = 1.2) => {
    for (let x = x0; x <= x1; x += step) for (let z = z0; z <= z1; z += step) {
      const px = x + (rc() - 0.5) * step * 0.8, pz = z + (rc() - 0.5) * step * 0.8;
      if (keep(px, pz)) addClump(px, pz, s0 + rc() * (s1 - s0));
    }
  };
  field(-236, -150, -20, 20, 2.9, (x, z) => !(x > -160 && Math.abs(z) < 6), 0.8, 1.05);          // hook reed bed (camera skims it)
  field(-110, 80, -66, -27, 3.6, (x, z) => z < -27 - 6 * Math.sin(x * 0.05) - 2);      // back band behind the island
  field(-54, -27, -14, -2.5, 2.6);                                                       // the cutaway patch (khili under it)
  field(24, 34, 8, 16, 3.0);                                                             // behind the naive mat
  field(-90, -60, -24, 24, 4.2);
  field(60, 110, -24, 10, 4.5);

  // ---------------- materials ----------------
  const reedTex = reedTexture('#dcc47c', '#9c8445', 3);
  const reedMat = kit.mat(0xffffff, { unique: true }); reedMat.map = reedTex;
  const wallTex = reedTexture('#d2b86c', '#8c7238', 5, false); wallTex.rotation = Math.PI / 2; wallTex.repeat.set(2, 2);
  const wallMat = kit.mat(0xffffff, { unique: true }); wallMat.map = wallTex;
  const roofTex = reedTexture('#c8ad5e', '#7d6630', 8, false); roofTex.repeat.set(2, 1);
  const roofMat = kit.mat(0xffffff, { unique: true }); roofMat.map = roofTex;
  const boatMat = kit.mat(0xffffff, { unique: true }); { const bt = reedTexture('#d6bd6e', '#8f7537', 12, true); bt.repeat.set(4, 1); boatMat.map = bt; }
  const rootTex = rootTexture(9); rootTex.repeat.set(2, 1);
  const rootMat = kit.mat(0xffffff, { unique: true }); rootMat.map = rootTex;
  const ropeMat = kit.mat(0xe8d29a);
  const CLOTH = [0xd9433b, 0xf2b632, 0x2f7fc1, 0xe0457b, 0x3aa57a, 0x8e44ad];

  // ---------------- cutaway water block + lake bed (only during cutaways) ----------------
  const cut = new THREE.Group(); scene.add(cut); cut.visible = false;
  const BED = -6;
  const xwMat = new THREE.MeshStandardMaterial({ color: 0x2f93dc, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.3 });
  const xw = new THREE.Mesh(new THREE.BoxGeometry(700, -BED, 360), xwMat); xw.position.set(0, BED / 2, -180); xw.renderOrder = 2; cut.add(xw);
  const surfMat = new THREE.MeshStandardMaterial({ color: LAKE, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.35 });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(700, 360), surfMat); surf.rotation.x = -Math.PI / 2; surf.position.set(0, 0.0, -180); surf.renderOrder = 3; cut.add(surf);
  { const r = rng(5), L = [{ s: [700, 3, 360], p: [0, BED - 1.5, -180], c: 0xc2a77a }];
    for (let k = 0; k < 500; k++) L.push({ s: [0.6 + r() * 1.6, 0.3 + r() * 0.6, 0.6 + r() * 1.4], p: [-160 + r() * 320, BED + 0.1, -0.8 - r() * 60], c: r() < 0.5 ? 0x857059 : 0x5e4c3a });
    for (let k = 0; k < 400; k++) L.push({ s: [0.4 + r() * 0.8, 0.2, 0.08], p: [-160 + r() * 320, BED - 0.4 - r() * 2.4, 0.05], c: r() < 0.5 ? 0x8a735a : 0x4f3f30 });
    colorMesh(cut, L); }

  // rising gas bubbles + sinking rotten flakes in the cutaway water (animated detail)
  const NB = 160, bubIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xeaf6fb, { roughness: 0.3 }), NB); bubIM.frustumCulled = false; cut.add(bubIM);
  const NF2 = 90, flakeIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.06, 0.2), kit.mat(0x6b5236), NF2); flakeIM.frustumCulled = false; cut.add(flakeIM);
  const bubs = (() => { const r = rng(61), a = []; for (let k = 0; k < NB; k++) a.push({ x: (r() - 0.5) * 2, z: -0.3 - r() * 2.5, s: 0.06 + r() * 0.1, v: 0.5 + r() * 0.7, ph: r() * 10 }); return a; })();
  const flakes = (() => { const r = rng(62), a = []; for (let k = 0; k < NF2; k++) a.push({ x: (r() - 0.5) * 2, z: -0.3 - r() * 2.5, v: 0.25 + r() * 0.3, ph: r() * 10, sp: r() * 6 }); return a; })();
  const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bs = new THREE.Vector3(), _bp = new THREE.Vector3();
  function updateBubbles(t, cx, halfW, yBot, yTop, flakesOn) {
    bubs.forEach((b, k) => {
      const span = yTop - yBot, y = yBot + ((b.ph + t * b.v) % span + span) % span;
      _bp.set(cx + b.x * halfW + Math.sin(t * 3 + b.ph) * 0.15, y, b.z); _bs.setScalar(b.s * (y > yTop - 0.15 ? 0.2 : 1));
      _bm.compose(_bp, _bq.identity(), _bs); bubIM.setMatrixAt(k, _bm);
    });
    bubIM.instanceMatrix.needsUpdate = true;
    flakes.forEach((f, k) => {
      const span = 4.5, y = -1.4 - ((f.ph + t * f.v) % span);
      _bp.set(cx + f.x * halfW + Math.sin(t * 1.5 + f.ph) * 0.4, y, f.z); _be.set(Math.sin(t * 2 + f.sp), t + f.sp, Math.cos(t * 1.7 + f.sp)); _bs.setScalar(flakesOn ? 1 : 0);
      _bm.compose(_bp, _bq.setFromEuler(_be), _bs); flakeIM.setMatrixAt(k, _bm);
    });
    flakeIM.instanceMatrix.needsUpdate = true;
  }

  // khili under the reed patch (cutaway in S6)
  const KX = -40;
  const khili = new THREE.Group(); scene.add(khili);
  { const slab = new THREE.Mesh(new THREE.BoxGeometry(27, 1.8, 13.5), rootMat); slab.position.set(KX, -1.0, -6.8); slab.castShadow = true; khili.add(slab);
    const r = rng(8), L = [];
    for (let k = 0; k < 140; k++) { const x = KX - 13 + r() * 26, z = -1.7 - r() * 12, h = 0.6 + r() * 1.6; L.push({ s: [0.07, h, 0.07], p: [x, -1.9 - h / 2, z], c: r() < 0.5 ? 0x4a3826 : 0x7a6244, rx: (r() - 0.5) * 0.5, rz: (r() - 0.5) * 0.5 }); }
    colorMesh(khili, L); }
  const kBar = new THREE.Group(); scene.add(kBar); kBar.visible = false;
  { const c = 0xff6b3d; kit.box(kBar, [0.16, 1.8, 0.16], c, [KX + 14.2, -1.9, -0.4], { emissive: c, emissiveIntensity: 0.3 });
    for (const y of [-1.9, -0.1]) kit.box(kBar, [0.9, 0.12, 0.16], c, [KX + 14.2, y - 0.06, -0.4], { emissive: c, emissiveIntensity: 0.3 }); }

  // ---------------- the main island ----------------
  const RI = 13, BT = 0.3, BB = -1.3, LH = 0.19;
  const island = new THREE.Group(); scene.add(island); island.visible = false;
  // khili blocks (rope-tied base)
  const BS = 3.2, blocks = [];
  for (let i = -4; i <= 3; i++) for (let j = -4; j <= 3; j++) {
    const cx = (i + 0.5) * BS, cz = (j + 0.5) * BS;
    if (Math.hypot(cx, cz) > RI - 1.0) continue;
    const m = new THREE.Mesh(new THREE.BoxGeometry(BS - 0.1, BT - BB, BS - 0.1), rootMat); m.castShadow = m.receiveShadow = true;
    m.position.set(cx, (BT + BB) / 2, cz); island.add(m);
    const a = Math.atan2(cz, cx), d = Math.hypot(cx, cz);
    blocks.push({ m, cx, cz, sx: Math.cos(a) * (d + 18), sz: Math.sin(a) * (d + 18), ord: d + (i * 7 + j * 3) % 5 * 0.4 });
    if (cz > 0) frontHide.push(m);
  }
  blocks.sort((a, b) => a.ord - b.ord);
  const ropes = [];
  for (let k = -3; k <= 3; k++) {
    const p = k * BS, half = Math.sqrt(Math.max(0, (RI - 1.6) ** 2 - p * p));
    ropes.push(kit.rod(island, [-half, BT + 0.05, p], [half, BT + 0.05, p], 0.07, 0, { material: ropeMat }));
    ropes.push(kit.rod(island, [p, BT + 0.05, -half], [p, BT + 0.05, half], 0.07, 0, { material: ropeMat }));
  }
  ropes.forEach(r => (r.visible = false));
  // reed layers: pool of half-discs (back z<0, front z>0) + section cap at z=0
  const NP = 14, layers = [];
  const capTex = reedTexture('#c9b06a', '#7f6a35', 21, false); capTex.rotation = Math.PI / 2; capTex.repeat.set(1, 8);
  for (let k = 0; k < NP; k++) {
    const tex = reedTex.clone(); tex.needsUpdate = true; tex.center.set(0.5, 0.5); tex.rotation = k % 2 ? Math.PI / 2 : 0; tex.repeat.set(2.2, 2.2);
    const mat = kit.mat(0xffffff, { unique: true }); mat.map = tex;
    const r = RI - 0.25 * (k % 3);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(r, r, LH, 40, 1, false, Math.PI / 2, Math.PI), mat);
    const front = new THREE.Mesh(new THREE.CylinderGeometry(r, r, LH, 40, 1, false, -Math.PI / 2, Math.PI), mat);
    const capMat = kit.mat(0xffffff, { unique: true }); capMat.map = capTex;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2 * r - 0.05, LH, 0.04), capMat); cap.position.z = -0.04;
    const g = new THREE.Group(); g.add(back, front, cap); [back, front, cap].forEach(m => (m.castShadow = m.receiveShadow = true));
    island.add(g); frontHide.push(front);
    layers.push({ g, mat, capMat, front, cap });
  }
  const born = k => (k < 6 ? T0(8) + 0.25 + k * 0.68 : k < 8 ? T0(11) + 0.7 + (k - 6) * 1.9 : T0(12) + 0.35 + (k - 8) * 0.62);
  const shrink = (k, t) => {               // 1 = fresh thickness, 0 = rotted away
    if (k < 6) {
      let s = 1;
      if (k < 2) s = lerp(1, 0.45, prog(t, T0(9) + 0.6 + k * 0.5, 1.6));
      return s * (1 - prog(t, T0(12) + 0.15 + k * 0.62, 0.8));
    }
    return 1;
  };
  const rotC = (k, t) => {                  // 0 = golden, 1 = rotten brown
    if (k < 6) return Math.max(k < 2 ? prog(t, T0(9) + 0.4 + k * 0.5, 1.5) : k === 2 ? 0.5 * prog(t, T0(9) + 1.4, 1.5) : 0, prog(t, T0(12) + k * 0.62 - 0.6, 0.8));
    if (k < 8) return 0.55 * prog(t, T0(12) + 1.5 + (k - 6) * 0.8, 1.2);
    return 0;
  };
  const cGold = new THREE.Color(0xffffff), cRot = new THREE.Color(0x6b5236), tmpC = new THREE.Color();
  function topAt(t) {
    let y = BT;
    for (let k = 0; k < NP; k++) if (t >= born(k) + 0.45) y += LH * shrink(k, t);
    return y;
  }
  function layoutLayers(t) {
    let y = BT;
    for (let k = 0; k < NP; k++) {
      const L = layers[k], b = born(k), s = shrink(k, t), d = prog(t, b, 0.5, ease.out);
      L.g.visible = t >= b && s > 0.02;
      if (!L.g.visible) continue;
      L.g.scale.set(1, Math.max(0.02, s), 1);
      L.g.position.y = y + LH * s / 2 + (1 - d) * (k >= 8 ? 2.2 : 5);
      L.g.rotation.y = (1 - d) * (k % 2 ? 0.5 : -0.5);
      tmpC.copy(cGold).lerp(cRot, rotC(k, t)); L.mat.color.copy(tmpC); L.capMat.color.copy(tmpC);
      if (d > 0.9) y += LH * s;
    }
    return y;
  }
  // 3 m dimension bar (S12)
  const tBar = new THREE.Group(); island.add(tBar); tBar.visible = false;
  { const c = 0xff6b3d, h = 3.0; kit.box(tBar, [0.16, h, 0.16], c, [-6, BB, 0.4], { emissive: c, emissiveIntensity: 0.3 });
    for (const y of [BB, BB + h]) kit.box(tBar, [0.9, 0.12, 0.16], c, [-6, y - 0.06, 0.4], { emissive: c, emissiveIntensity: 0.3 }); }

  // huts + people on the finished island (local coords; y set to the island top each frame)
  const deck = new THREE.Group(); island.add(deck); deck.visible = false;
  const hutSpots = [[-6, -5, 0.3], [-0.5, -7.5, -0.1], [5.5, -6, -0.4], [-8.5, 1.5, 1.3], [8.5, -1.5, -1.2]];
  const huts = hutSpots.map(([x, z, ry], n) => hut(kit, deck, [x, 0, z], ry, wallMat, roofMat, CLOTH[n % CLOTH.length]));
  const locals = [[-3, -2], [2.5, -3], [-5, 4.5], [5, 3.5], [-1, 1], [7, -4.5], [-9.5, -3], [0.5, -10]].map(([x, z], n) => ({ p: villager(kit, deck, [x, 0, z], CLOTH[(n + 2) % CLOTH.length]), x, z, ph: n }));
  // the annex: a block of island you can saw off and pole away
  const annex = new THREE.Group(); island.add(annex); annex.visible = false;
  for (const [x, z] of [[13.6, -1.6], [16.8, -1.6], [13.6, 1.6], [16.8, 1.6]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(BS - 0.1, BT - BB, BS - 0.1), rootMat); m.position.set(x, (BT + BB) / 2, z); m.castShadow = true; annex.add(m); }
  const annexTop = new THREE.Group(); annex.add(annexTop);
  for (let k = 0; k < 6; k++) { const tx = reedTex.clone(); tx.needsUpdate = true; tx.center.set(0.5, 0.5); tx.rotation = k % 2 ? Math.PI / 2 : 0; const mm = kit.mat(0xffffff, { unique: true }); mm.map = tx;
    const s = new THREE.Mesh(new THREE.BoxGeometry(6.8 - 0.1 * k, LH, 6.6 - 0.1 * k), mm); s.position.set(15.2, BT + LH * (k + 0.5), 0); s.castShadow = s.receiveShadow = true; annexTop.add(s); }
  const annexHut = hut(kit, annexTop, [15.6, BT + LH * 6, -0.6], -Math.PI / 2, wallMat, roofMat, 0x2f7fc1);
  const poler = villager(kit, annexTop, [13.2, BT + LH * 6, 2.0], 0xe0457b);
  const polerPole = kit.rod(annexTop, [12.6, BT + LH * 6 + 2.6, 2.3], [11.0, -1.5, 2.6], 0.06, 0x8a6a4a);
  const sawLine = kit.box(island, [0.18, 0.08, 7.0], 0xff3b2e, [12.05, 0, 0], { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0.8 }); sawLine.visible = false;
  const saw = new THREE.Group(); island.add(saw); saw.visible = false;
  kit.box(saw, [0.05, 0.5, 1.4], 0xcfd6dc, [0, 0, 0]); kit.box(saw, [0.18, 0.4, 0.4], 0x8a6a4a, [0, 0.45, 0.7]);
  const sawyer = villager(kit, island, [10.8, 0, 0], 0x3aa57a); sawyer.visible = false;

  // eucalyptus poles + mooring ropes
  const poles = [], moorRopes = [];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 4 + k * Math.PI / 3, px = Math.cos(a) * (RI + 1.6), pz = Math.sin(a) * (RI + 1.6);
    const g = new THREE.Group(); island.add(g); g.visible = false;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 11, 7), kit.mat(0xa58f72)); m.position.y = -2; m.castShadow = true; g.add(m);
    kit.box(g, [0.6, 0.14, 0.6], 0x8a6a4a, [0, 3.4, 0]);
    g.position.set(px, 0, pz); poles.push({ g, px, pz, a, k });
    moorRopes.push(kit.rod(island, [px, 3.0, pz], [Math.cos(a) * (RI - 0.6), 1.0, Math.sin(a) * (RI - 0.6)], 0.06, 0, { material: ropeMat }));
  }
  moorRopes.forEach(r => (r.visible = false));
  const pullers = [0, 1, 2].map(n => villager(kit, island, [0, 0, 0], CLOTH[n + 1])); pullers.forEach(p => (p.visible = false));

  // carriers (S10-S11) with reed bundles on their shoulders
  const carriers = [0, 1, 2].map(n => { const p = villager(kit, island, [0, 0, 0], CLOTH[(n + 3) % 6]);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 8), reedMat); b.rotation.z = Math.PI / 2; b.position.set(0, 1.75, 0.25); b.castShadow = true; p.add(b); p.visible = false; return p; });

  // ---------------- naive mat (S2-S4) ----------------
  const M = V3(40, 0, 25);
  const mat0 = new THREE.Group(); scene.add(mat0); mat0.visible = false;
  const bundles = [];
  for (let k = 0; k < 14; k++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.4, 8), reedMat); m.castShadow = m.receiveShadow = true;
    const row = k % 7, col = Math.floor(k / 7);
    m.rotation.z = Math.PI / 2; m.rotation.y = col ? 0.06 : -0.04;
    const x = (col - 0.5) * 4.5, z = (row - 3) * 0.66;
    mat0.add(m); bundles.push({ m, x, z, tA: T0(2) + 0.35 + k * 0.17, dx: (col - 0.5) * 2 + (row - 3) * 0.2, dz: (row - 3) * 0.7, rz: (k % 3 - 1) * 0.4 });
  }
  mat0.position.copy(M);
  const matBoat = reedBoat(kit, scene, boatMat, 6.5); matBoat.position.set(M.x - 7.5, 0, M.z + 0.8); matBoat.visible = false;
  const stepper = villager(kit, scene, [0, 0, 0], 0xd9433b); stepper.visible = false;
  const boatmate = villager(kit, matBoat, [-1.2, 0.55, 0], 0x2f7fc1);

  // ---------------- boats ----------------
  const hookBoat = reedBoat(kit, scene, boatMat, 7.5); hookBoat.rotation.y = -Math.PI / 2;
  villager(kit, hookBoat, [-1.3, 0.55, 0.1], 0xe0457b); const hb2 = villager(kit, hookBoat, [1.4, 0.55, -0.1], 0x3aa57a);
  kit.rod(hb2, [0.2, 1.5, 0.3], [1.5, -2.0, 0.6], 0.05, 0x8a6a4a);
  const workBoats = [0, 1].map(n => { const b = reedBoat(kit, scene, boatMat, 6); villager(kit, b, [0, 0.55, 0], CLOTH[n * 2 + 1]); b.visible = false; return b; });
  const fleet = [0, 1, 2, 3, 4].map(n => { const b = reedBoat(kit, scene, boatMat, 6 + n % 2 * 1.5); villager(kit, b, [-1, 0.55, 0], CLOTH[n % 6]); villager(kit, b, [1, 0.55, 0], CLOTH[(n + 3) % 6]); b.visible = false; return b; });
  const moored = reedBoat(kit, scene, boatMat, 7); moored.position.set(6, 0, 15.6); moored.visible = false;

  // ---------------- the neighbourhood of islands (S18+) ----------------
  const minis = [];
  { const r = rng(120), spots = [];
    for (let tries = 0; spots.length < 44 && tries < 3000; tries++) {
      const x = -230 + r() * 460, z = -250 + r() * 300, rad = 5 + r() * 4.5;
      if (Math.hypot(x, z) < 34 + rad) continue;
      if (z > 10 && x < 0 && x > -90) continue;          // keep the finale camera corridor open
      if (spots.some(s => Math.hypot(s.x - x, s.z - z) < s.rad + rad + 6)) continue;
      spots.push({ x, z, rad });
    }
    spots.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    spots.forEach((s, n) => {
      const g = new THREE.Group(); g.position.set(s.x, 0, s.z); scene.add(g); g.visible = false;
      const d = new THREE.Mesh(new THREE.CylinderGeometry(s.rad, s.rad + 0.3, 1.6, 22), reedMat); d.position.y = 0.2; d.castShadow = d.receiveShadow = true; g.add(d);
      const L = [], nh = 1 + (n % 3);
      for (let h = 0; h < nh; h++) {
        const a = h * 2.1 + n, hx = Math.cos(a) * s.rad * 0.45, hz = Math.sin(a) * s.rad * 0.45;
        L.push({ s: [2.8, 1.9, 2.3], p: [hx, 1.0 + 0.95, hz], ry: a, c: 0xcfb468 });
        L.push({ geo: new THREE.ConeGeometry(2.1, 1.3, 4), s: [1, 1, 1], p: [hx, 2.9 + 0.65, hz], ry: a + Math.PI / 4, c: 0xb8994c });
        L.push({ s: [0.8, 1.3, 0.1], p: [hx + Math.cos(a) * 1.2, 1.7, hz + Math.sin(a) * 1.2], ry: -a + Math.PI / 2, c: CLOTH[(n + h) % 6] });
      }
      colorMesh(g, L);
      minis.push({ g, n, tA: T0(18) + 0.6 + n * 0.11 });
    }); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const G = V3(1.5, 0, 6.2);                  // landing spot (island local == world before drift; island is back at 0 by S17)
  const dent = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.9, 0.3, 16), (() => { const m = kit.mat(0xffffff, { unique: true }); m.map = reedTex; return m; })());
  scene.add(dent); dent.visible = false; dent.receiveShadow = true;
  const squishBits = [];
  for (let k = 0; k < 10; k++) { const b = kit.box(scene, [0.1, 0.1, 0.9], 0xe3cc84, [0, 0, 0]); b.visible = false; squishBits.push(b); }

  // ---------------- wind streaks (S13) ----------------
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const winds = Array.from({ length: 40 }, (_, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(5 + (k % 3), 0.15, 0.15), windMat); scene.add(m); m.visible = false; return { m, y: 1.5 + (k * 0.37) % 4, z: -14 + (k * 5.3) % 30, x0: (k * 13.7) % 80, v: 18 + (k % 4) * 4 }; });

  // ---------------- HUD overlays (screen-anchored; caption band is NDC -0.16..0.16, keep clear) ----------------
  const hud = [];
  const H = (spr, t0, t1, sx, sy, frac) => { spr.visible = false; hud.push({ spr, t0, t1, sx, sy, frac }); return spr; };
  const lbl = (text, o = {}) => kit.label(scene, text, [0, 0, 0], 1, o);
  const bub = text => kit.bubble(scene, text, [0, 0, 0], 1);
  const wTiti = at(/titi/i, T0(1), T0(1) + 0.6), wThou = at(/^(3|three|thousand)/i, T0(1), T0(1) + 1.6), wTot = at(/toto/i, T0(1) + 2, T0(1) + 5);
  H(lbl('LAKE TITICACA'), wTiti, wTot - 0.1, 0, 0.76, 0.075);
  H(lbl('≈ 3,800 m UP', { color: '#ffe08a' }), wThou, T1(1) + 0.1, 0, -0.72, 0.075);
  H(lbl('TOTORA REED', { color: '#d9f29a' }), wTot, T1(1) + 0.1, 0, 0.76, 0.075);
  H(lbl('SINKS!', { color: '#ff5a3c', stroke: '#ffffff' }), T0(4) + 1.2, T1(4) + 0.1, 0, 0.74, 0.085);
  const wKh = at(/^k[hie]/i, T0(6) + 1, T0(6) + 2.6), wOne = at(/^(one|1)/i, T0(6) + 2, T0(6) + 3.4);
  H(lbl('KHILI = ROOT MASS', { color: '#ffd9a8' }), wKh, T1(6) + 0.1, 0, 0.76, 0.07);
  H(lbl('1–2 m THICK', { color: '#ffe08a' }), wOne, T1(6) + 0.1, 0, -0.72, 0.075);
  H(lbl('ROPE-TIED BLOCKS'), at(/rope/i, T0(7), T0(7) + 2.6) - 0.1, T1(7) + 0.1, 0, 0.76, 0.07);
  H(lbl('CRISSCROSS LAYERS'), at(/cross/i, T0(8), T0(8) + 2.5) - 0.1, T1(8) + 0.1, 0, 0.76, 0.07);
  H(lbl('ROTS AWAY', { color: '#ffb38a' }), at(/rot/i, T0(9), T0(9) + 2.8) - 0.1, T1(9) + 0.1, 0, 0.76, 0.08);
  const w3m = at(/^(3|three)/i, T0(11), T0(11) + 1);
  H(lbl('NEW LAYER ≈ EVERY 3 MONTHS', { color: '#ffe08a' }), w3m, T1(11) + 0.1, 0, 0.76, 0.06);
  const w3t = at(/^(3|three)/i, T0(12), T0(12) + 1.6);
  H(lbl('RARELY OVER 3 m', { color: '#ffe08a' }), w3t, T1(12) + 0.1, 0, 0.76, 0.075);
  H(lbl('DRIFTING!', { color: '#ff5a3c', stroke: '#ffffff' }), T0(13) + 1.0, T1(13) + 0.1, 0, 0.76, 0.08);
  H(lbl('EUCALYPTUS POLES'), at(/eucal/i, T0(14), T0(14) + 1) - 0.1, T1(14) + 0.1, 0, 0.76, 0.07);
  H(lbl('SAW IT OFF, POLE IT AWAY'), at(/saw/i, T0(16), T0(16) + 1.2) - 0.1, T1(16) + 0.1, 0, 0.76, 0.06);
  const tLand = T0(17) + 1.15, tLaunch = T0(17) + 2.35;
  H(bub('SQUISH?!'), tLand + 0.2, T1(17) + 0.1, -0.15, 0.42, 0.11);
  const wHun = at(/^(120|hundred|one)/i, T0(18) + 4, T0(18) + 5.5), wThirty = at(/^(30|thirty)/i, T0(18) + 5, T0(18) + 7);
  const cnt = H(liveLabel(scene, [0, 0, 0], 1, { maxChars: 13 }), T0(18) + 0.7, T1(18) + 0.1, 0, 0.76, 0.075);
  H(lbl('EACH LASTS ≈ 30 YEARS', { color: '#ffe08a' }), wThirty, T1(18) + 0.1, 0, -0.72, 0.065);
  H(lbl('UROS FLOATING ISLANDS'), T0(19) + 0.6, timing.duration + 1, 0, 0.78, 0.075);
  H(lbl('Lake Titicaca · Peru', { color: '#ffe9c2' }), T0(19) + 1.1, T0(20) + 0.2, 0, -0.74, 0.06);
  H(bub('Next?'), T0(20) + 0.7, timing.duration + 1, 0.3, 0.36, 0.08);

  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- timeline ----------------
  let islandX = 0;
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const cutting = cutOn(t);
    cut.visible = cutting; sea.visible = farWater.visible = !cutting;
    clumps.forEach(c => { c.m.rotation.z = Math.sin(t * 1.4 + c.ph) * 0.05; c.m.rotation.x = Math.sin(t * 1.1 + c.ph * 1.7) * 0.04; c.m.visible = true; });
    khili.visible = cutting && t < T0(7);
    if (cutting) { if (t < T0(7)) updateBubbles(t, KX, 13, -2.0, -0.05, false); else updateBubbles(t, 0, 12, BED + 0.2, -0.05, true); } kBar.visible = t >= wOne && t < T0(7);

    // hook boat
    hookBoat.visible = t < T0(2);
    hookBoat.position.set(-141, 0.05 + Math.sin(t * 2) * 0.05, -16 + t * 3.2); hookBoat.rotation.z = Math.sin(t * 1.7) * 0.03;

    // S2-S4 naive mat
    mat0.visible = t >= T0(2) && t < T0(5) + 0.1; matBoat.visible = mat0.visible; stepper.visible = mat0.visible;
    const spread = prog(t, T0(4) + 0.2, D(4) - 0.2, ease.inOut);
    bundles.forEach(b => {
      const k = prog(t, b.tA, 0.5, ease.out), bob = Math.sin(t * 2.4 + b.x + b.z * 3) * 0.06;
      b.m.position.set(b.x + b.dx * spread * 1.6, 0.15 + (1 - k) * 5 + bob - spread * 0.55, b.z + b.dz * spread * 1.6);
      b.m.visible = t >= b.tA; b.m.rotation.x = spread * b.rz;
    });
    matBoat.position.y = Math.sin(t * 2) * 0.05; matBoat.rotation.z = Math.sin(t * 1.6) * 0.03;
    { const st = prog(t, T0(3) - 0.1, 1.0, ease.inOut), sink = prog(t, T0(4) + 0.3, 1.8, ease.in);
      stepper.position.set(lerp(M.x - 5.6, M.x - 0.4, st), lerp(0.85, 0.3, st) + Math.abs(Math.sin(st * Math.PI * 3)) * 0.2 * (st < 1) - sink * 1.15, M.z + 0.4);
      stepper.rotation.y = 0; stepper.rotation.z = Math.sin(t * 9) * 0.12 * sink; }

    // island visible from S7 (cutaway S9/S12 reuse it)
    island.visible = t >= T0(7);
    // S7 blocks slide in, ropes lash
    blocks.forEach((b, n) => {
      const k = prog(t, T0(7) + 0.1 + n * (D(7) * 0.55 / blocks.length), 0.8, ease.out);
      b.m.position.x = lerp(b.sx, b.cx, k); b.m.position.z = lerp(b.sz, b.cz, k);
      b.m.position.y = (BT + BB) / 2 + Math.sin(t * 2 + n) * 0.04 * (1 - k);
      b.m.material.color.setScalar(1 - 0.25 * (t >= T0(9) ? prog(t, T0(9) + 0.4, 2) : 0));
    });
    const rg = prog(t, T0(7) + D(7) * 0.55, D(7) * 0.4, ease.out);
    ropes.forEach((r, n) => kit.growRod(r, clamp(rg * 1.6 - (n % 7) * 0.09)));
    workBoats.forEach((b, n) => { b.visible = t >= T0(7) && t < T0(8) + 0.5; b.position.set(n ? 17 : -18, 0.05 + Math.sin(t * 2 + n) * 0.05, n ? -7 + (t - T0(7)) * 0.8 : 8 - (t - T0(7)) * 0.7); b.rotation.y = n ? 1.5 : -1.2; });

    // layers
    const top = layoutLayers(t);
    // S10-S11 carriers walk across with bundles, then the fresh layer lands
    carriers.forEach((p, n) => { p.visible = t >= T0(10) - 0.1 && t < T0(12); const x = -9 + (t - T0(10)) * 2.2 + n * 2.3; p.position.set(x, topAt(T0(10)) - 0.02, 2.6 - n * 1.4); p.rotation.y = 0; p.position.y += Math.abs(Math.sin((t + n) * 7)) * 0.08; });
    tBar.visible = t >= w3t - 0.2 && t < T0(13);

    // S13 drift, S14 pull back + poles + ropes
    const dr = prog(t, T0(13) + 0.3, D(13), ease.in) * (1 - prog(t, T0(14), 1.1, ease.inOut));
    islandX = dr * 9; island.position.set(islandX, Math.sin(t * 1.1) * 0.04, 0); island.rotation.y = dr * 0.12;
    winds.forEach(w => { w.m.visible = t >= T0(13) && t < T0(14); const x = -40 + (((w.x0 + w.v * (t - T0(13))) % 80) + 80) % 80; w.m.position.set(x, w.y, w.z); });
    poles.forEach(p => { const tA = T0(14) + 1.0 + p.k * 0.42; p.g.visible = t >= tA; p.g.position.y = 9 * (1 - prog(t, tA, 0.35, ease.in)); });
    moorRopes.forEach((r, n) => kit.growRod(r, prog(t, T0(14) + 1.5 + n * 0.42, 0.5, ease.out)));
    pullers.forEach((p, n) => { p.visible = t >= T0(14) && t < T0(15); p.position.set(6 + n * 1.6, top - 0.02, 7 + n * 0.8); p.rotation.y = -0.8; p.rotation.z = -0.25 + Math.sin(t * 6 + n) * 0.08; });

    // finished island: huts + people (S15+)
    deck.visible = t >= T0(15) - 0.05; deck.position.y = top - 0.02;
    huts.forEach((h, n) => pop(h, t, T0(15) - 0.05 + n * 0.08));
    locals.forEach(l => { l.p.position.set(l.x + Math.sin(t * 0.8 + l.ph) * 0.8, Math.abs(Math.sin((t + l.ph) * 5)) * 0.05, l.z + Math.cos(t * 0.7 + l.ph) * 0.6); l.p.visible = !(t >= T0(17) && t < T1(17) && Math.hypot(l.x - G.x, l.z - G.z) < 4); });
    // annex: saw line, then it poles away
    annex.visible = t >= T0(15) - 0.05; annexTop.position.y = top - (BT + LH * 6);
    const sw = prog(t, at(/saw/i, T0(16), T0(16) + 1) - 0.1, 1.1, ease.inOut), away = prog(t, T0(16) + 1.5, D(16) + D(17) * 0.6, ease.inOut);
    sawLine.visible = t >= T0(16) && t < T0(16) + 1.8; sawLine.position.y = top + 0.02; sawLine.scale.z = Math.max(0.01, sw);
    saw.visible = sawyer.visible = t >= T0(16) - 0.2 && t < T0(16) + 1.8; saw.position.set(12.05 + Math.sin(t * 22) * 0.06, top + 0.3, -3.4 + sw * 6.8); saw.rotation.x = Math.sin(t * 22) * 0.2;
    sawyer.position.set(10.9, top - 0.02, -3.6 + sw * 6.8); sawyer.rotation.y = Math.PI / 2;
    annex.position.set(away * 13, Math.sin(t * 1.5) * 0.04 * away, away * 2.5); annex.rotation.y = away * 0.25;
    polerPole.rotation.z = Math.sin(t * 2.2) * 0.12 * (away > 0 && away < 1);

    // Gus (S17): land, squish, launch
    dent.visible = false; squishBits.forEach(b => (b.visible = false));
    if (t >= T0(17) - 0.2 && t < T1(17) + 0.2) {
      gus.visible = true;
      const gy = top - 0.02;
      if (t < tLand) { const k = prog(t, T0(17) - 0.2, tLand - T0(17) + 0.2, ease.out); gus.position.set(G.x + lerp(-9, 0, k), gy + lerp(7, 0, k), G.z + lerp(-6, 0, k)); gus.rotation.y = -0.9; gus.userData.flap(t, true); gus.scale.setScalar(1.5); }
      else if (t < tLaunch) {
        const k = prog(t, tLand, 0.35, ease.out), sq = Math.sin(clamp((t - tLand) / 0.9) * Math.PI);
        gus.position.set(G.x, gy - 0.25 * k, G.z); gus.rotation.y = -0.9 + Math.sin(t * 12) * 0.08 * k; gus.userData.flap(t, false);
        gus.scale.set(1.5 * (1 + 0.18 * sq), 1.5 * (1 - 0.3 * sq), 1.5 * (1 + 0.18 * sq));
        dent.visible = true; dent.position.set(G.x, gy - 0.12 - 0.12 * k, G.z);
        squishBits.forEach((b, n) => { const a = n / 10 * 6.28, r = 0.9 + 1.1 * k; b.visible = true; b.position.set(G.x + Math.cos(a) * r, gy + 0.05 + 0.35 * Math.sin(k * Math.PI), G.z + Math.sin(a) * r); b.rotation.y = -a; b.rotation.x = 0.6 * k; });
      } else { const k = prog(t, tLaunch, 1.5, ease.out); gus.position.set(G.x + lerp(0, 3, k), gy - 0.25 + lerp(0, 5, k) + Math.sin(k * 9) * 0.2, G.z + lerp(0, -9, k)); gus.rotation.y = -0.9 - k * 0.6; gus.rotation.z = Math.sin(t * 10) * 0.1; gus.userData.flap(t, true); gus.scale.setScalar(1.5); }
    } else if (t >= T0(19) + 0.9) {             // perched on the moored boat's prow
      gus.visible = true; gus.scale.setScalar(1.3); gus.rotation.z = 0;
      const k = prog(t, T0(19) + 0.9, 1.4, ease.out), P = V3(9.35, 2.3 + Math.sin(t * 2) * 0.04, 15.6);
      gus.position.set(P.x + lerp(-10, 0, k), P.y + lerp(8, 0, k), P.z + lerp(-8, 0, k)); gus.rotation.y = 0.6 + Math.sin(t * 2.2) * 0.25 * (k > 0.98); gus.userData.flap(t, k < 0.98 || (t > T0(20) + 0.6 && t < T0(20) + 1.1));
    } else gus.visible = false;

    // finale: fleet + neighbourhood
    moored.visible = t >= T0(15); moored.position.y = Math.sin(t * 1.9) * 0.05; moored.rotation.z = Math.sin(t * 1.4) * 0.02;
    fleet.forEach((b, n) => { b.visible = t >= T0(18); const a = n * 1.3 + (t - T0(18)) * (0.05 + n * 0.01), r = 26 + n * 7; b.position.set(Math.cos(a) * r, 0.05 + Math.sin(t * 2 + n) * 0.05, -Math.abs(Math.sin(a)) * r - 8); b.rotation.y = -a - Math.PI / 2; });
    minis.forEach(m => { m.g.visible = t >= m.tA; if (m.g.visible) { const k = prog(t, m.tA, 0.5, ease.back); m.g.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); m.g.position.y = Math.sin(t * 1.2 + m.n) * 0.05; } });
    cnt.userData.set(`≈ ${Math.round(lerp(1, 120, prog(t, T0(18) + 0.7, Math.max(1, wHun - T0(18) - 0.2), ease.out)))} ISLANDS`);

    // cutaway: hide everything in front of z = 0
    if (cutting) frontHide.forEach(o => (o.visible = false));
    else layers.forEach(L => (L.front.visible = true));
    if (!cutting) blocks.forEach(b => (b.m.visible = true));
    if (cutting) ropes.forEach(r => (r.visible = false));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const lookAhead = new THREE.Vector3();
  dir
    // S0 hook: skim the reed tops toward open water and the reed boat
    .follow(0, (t, u) => ({ pos: [-226 + t * 17.5, 3.1 + Math.sin(t * 2.2) * 0.12, 5 - t * 0.6], look: [-200 + t * 17.5 + 6, 0.6, -2 + t * 0.6] }))
    // S1 Lake Titicaca: track along the reed wall with the lake + Andes beyond
    .follow(T0(1), (t, u) => { const x = lerp(-80, -44, u); return { pos: [x, lerp(2.4, 3.4, u), lerp(-19.5, -21, u)], look: [x + 13, 1.0, -31] }; })
    // S2 naive mat
    .add({ t0: T0(2), orbit: { center: [M.x, 0.4, M.z], radius: 11, radius2: 8, height: 5.5, height2: 3.6, a0: 0.15, a1: 1.15, lookY: 0.2 }, push: 0, drift: 0 })
    // S3-S4 the villager steps on, it all spreads and sinks
    .add({ t0: T0(3), from: { pos: [M.x - 1, 3.4, M.z + 10], look: [M.x - 2, 0.6, M.z] }, to: { pos: [M.x + 5.5, 2.4, M.z + 6.5], look: [M.x - 0.5, 0.4, M.z] }, push: 0.06, drift: 0.2 })
    // S5-S6 cutaway: from above the reed patch down past the waterline (outside the water block, z > 0)
    .follow(T0(5), (t, u) => { const k = ease.inOut(u); const x = lerp(KX + 12, KX - 8, ease.cruise(u)); return { pos: [x, lerp(5.5, -0.5, ease.inOut(clamp(u * 1.4))), lerp(14, 9.0, k)], look: [x - 3, lerp(1.8, -0.9, ease.inOut(clamp(u * 1.4))), -5] }; })
    // S7 blocks + ropes
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 25, radius2: 18, height: 10, height2: 6.5, a0: -0.75, a1: 0.25, lookY: 0 }, push: 0, drift: 0 })
    // S8 layers drop, low and close on the edge
    .add({ t0: T0(8), from: { pos: [18, 2.4, 11], look: [7, 1.0, 3] }, to: { pos: [9, 3.6, 17], look: [0, 1.3, 2] }, push: 0.05, drift: 0.15 })
    // S9 cutaway: the bottom rots
    .add({ t0: T0(9), from: { pos: [-10, 1.6, 11], look: [-8, -0.3, -3] }, to: { pos: [8, 0.3, 10], look: [6, -0.3, -3] }, push: 0.05, drift: 0.1 })
    // S10-S11 carriers and the fresh layer
    .follow(T0(10), (t, u) => { const vx = -9 + (t - T0(10)) * 2.2 + 2.3, dx = (t - T0(10)) * 2.4; return { pos: [vx - 7 + dx, 3.5, 8], look: [vx + 1, 1.5, 1] }; })
    // S12 cutaway: the conveyor of layers + 3 m bar
    .add({ t0: T0(12), from: { pos: [10, 1.2, 12], look: [6, 0.2, -2] }, to: { pos: [-9, 0.5, 11], look: [-6, 0.0, -2] }, push: 0.05, drift: 0.1 })
    // S13 drift
    .follow(T0(13), (t, u) => ({ pos: [lerp(-7, 3, u) + islandX * 0.8, lerp(5, 4.2, u), lerp(24, 20.5, u)], look: [islandX + 1, 1.2, 0] }))
    // S14 poles slam in, ropes pull tight
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 27, radius2: 21.5, height: 8.5, height2: 5.5, a0: 0.2, a1: 1.2, lookY: 1.0 }, push: 0, drift: 0 })
    // S15-S16 skim the finished island, then watch the annex pole away
    .follow(T0(15), (t, u) => {
      const k1 = prog(t, T0(15), D(15) + 0.5, ease.linear);
      const ax = 15 + prog(t, T0(16) + 1.5, D(16) + D(17) * 0.6, ease.inOut) * 13;
      const p0 = [lerp(-24, 6, k1), 5.6, 8.5], l0 = [lerp(-10, 16, k1), 2.2, 0];
      const k2 = ease.smooth(prog(t, T0(15) + D(15) + 0.3, 1.0, ease.linear));
      return { pos: [lerp(p0[0], ax - 2 + (t - T0(16)) * 1.6, k2), lerp(p0[1], 5.0, k2), lerp(p0[2], 13, k2)], look: [lerp(l0[0], ax, k2), lerp(l0[1], 2.4, k2), lerp(l0[2], 1, k2)] };
    })
    // S17 Gus
    .follow(T0(17), (t, u) => {
      const gy = topAt(T0(17));
      const up = prog(t, tLaunch, 1.4, ease.out);
      return { pos: [lerp(G.x + 5.5, G.x + 3.0, ease.inOut(clamp(u * 1.6))), gy + lerp(2.6, 1.5, ease.inOut(clamp(u * 1.6))) + up * 0.8, lerp(G.z + 6.0, G.z + 3.6, ease.inOut(clamp(u * 1.6)))], look: [G.x - 0.2 + up * 1.5, gy + 0.9 + up * 1.6, G.z - up * 3.5] };
    })
    // S18 finale: from the huts out over the whole floating neighbourhood
    .follow(T0(18), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-15, -58, k), lerp(4.6, 46, k), lerp(18, 92, k)], look: [lerp(2, 0, k), lerp(2.5, 0, k), lerp(-2, -75, k)] }; })
    // S19-S20 golden reveal, ending on Gus on the reed boat prow
    .follow(T0(19), (t, u) => {
      const a = lerp(-1.1, 0.55, u), r = lerp(46, 24, u), h = lerp(20, 7, u);
      const o = [Math.sin(a) * r, h, Math.cos(a) * r], ol = [0, 2, 0];
      const c = [14.2 + (t - T0(19)) * 0.25, 3.4, 21.2 - (t - T0(19)) * 0.15], cl = [9.3, 2.5, 15.6];
      const k = ease.smooth(clamp((u - 0.35) / 0.65));
      return { pos: [lerp(o[0], c[0], k), lerp(o[1], c[1], k), lerp(o[2], c[2], k)], look: [lerp(ol[0], cl[0], k), lerp(ol[1], cl[1], k), lerp(ol[2], cl[2], k)] };
    });

  dir.punch([T0(3), T0(5), wThou, wOne, T0(9), w3m, w3t, T0(13), tLand, wHun, wThirty, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // per-frame things that follow the camera: HUD, sea patch, sun
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    cam.getWorldDirection(fwd);
    const fx = cam.position.x + fwd.x * 90, fz = cam.position.z + fwd.z * 90;
    if (sea.visible) updateSea(t, (cam.position.x + fx) / 2, (cam.position.z + fz) / 2);
    const lx = cam.position.x + fwd.x * 40, lz = cam.position.z + fwd.z * 40, g = clamp((t - T0(19) + 0.3) / 1.6);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.8, type: 'thud' }, { t: tLand, type: 'thud' }, { t: T0(12) + 1.0, type: 'ding' }, { t: T0(19) + 0.6, type: 'ding' });
  blocks.forEach((b, n) => n % 8 === 0 && sfx.push({ t: T0(7) + 0.9 + n * (D(7) * 0.55 / blocks.length), type: 'thud' }));
  poles.forEach(p => sfx.push({ t: T0(14) + 1.35 + p.k * 0.42, type: 'thud' }));

  console.error(`uros: ${clumps.length} reed clumps, ${blocks.length} blocks, ${minis.length} mini islands`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

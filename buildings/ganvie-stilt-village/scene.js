// Ganvie stilt village (Lake Nokoue, Benin): scene + shot list. One block per script sentence (T0(i)).
// Water line y = 0, lake bed y = BED. Cutaway shots hide the open water and show a translucent water block
// whose front face is the plane z = 0; the camera always stays at z > 0 (outside it) during cutaways.
import { withFollow, liveLabel, placeHud, colorGeo, colorMesh, vcMat, wovenTexture, tinTexture, houseGeo, canoeGeo, villager, paddler, fishGeo, CLOTH } from './lib.js';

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
  const BED = -1.5;

  const cutOn = t => (t >= T0(3) && t < T0(7)) || (t >= T0(12) && t < T0(13));

  // ---------------- lake: faceted animated chop that follows the camera + far plane ----------------
  const LAKE = 0x4d8f9a;
  const farMat = kit.mat(LAKE, { roughness: 0.4, metalness: 0.05, unique: true });
  const farWater = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), farMat); farWater.rotation.x = -Math.PI / 2; farWater.position.y = -0.22; farWater.receiveShadow = true; scene.add(farWater);
  const SEA = 300, SEG = 110;
  const seaGeo = new THREE.PlaneGeometry(SEA, SEA, SEG, SEG); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: LAKE, roughness: 0.38, metalness: 0.06, flatShading: true });
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(77);
    g.fillStyle = '#4d8f9a'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 80; k++) {
      const x = r() * 256, y = r() * 256, w = 16 + r() * 40, h = 2 + r() * 3, lite = r() < 0.6;
      g.fillStyle = lite ? `rgba(170,215,215,${0.35 + r() * 0.3})` : `rgba(30,85,95,${0.3 + r() * 0.3})`;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + ox, y + oy, w, h, 0, 0, Math.PI * 2); g.fill(); }
    }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
    const t1 = tx.clone(); t1.needsUpdate = true; t1.repeat.set(SEA / 8, SEA / 8); seaMat.map = t1; seaMat.color.set(0xffffff);
    const t2 = tx.clone(); t2.needsUpdate = true; t2.repeat.set(6000 / 8, 6000 / 8); farMat.map = t2; farMat.color.set(0xffffff); }
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.receiveShadow = true; scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaLX = new Float32Array(seaPos.count), seaLZ = new Float32Array(seaPos.count);
  for (let i = 0; i < seaPos.count; i++) { seaLX[i] = seaPos.getX(i); seaLZ[i] = seaPos.getZ(i); }
  const waveY = (x, z, t, A = 0.1) => A * (0.55 * Math.sin(0.21 * x + 0.13 * z - 2.1 * t) + 0.4 * Math.sin(0.33 * x - 0.23 * z - 2.9 * t + 1.3) + 0.35 * Math.sin(0.13 * x + 0.41 * z - 3.4 * t + 0.4) + 0.3 * Math.sin(0.61 * x + 0.47 * z - 4.8 * t) + 0.2 * Math.sin(0.95 * x + 0.67 * z - 5.5 * t));
  function updateSea(t, cx, cz) {
    const ox = Math.round(cx / 8) * 8, oz = Math.round(cz / 8) * 8;
    sea.position.set(ox, 0, oz);
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, waveY(seaLX[i] + ox, seaLZ[i] + oz, t));
    seaPos.needsUpdate = true; seaGeo.computeBoundingSphere();
  }

  // ---------------- far shore: low green coast with palms + the city on the south shore ----------------
  { const r = rng(31), L = [];
    for (let k = 0; k < 90; k++) {
      const a = (k / 90) * Math.PI * 2, d = 640 + r() * 80;
      const x = Math.sin(a) * d, z = -Math.cos(a) * d, h = 8 + r() * 12;
      L.push({ geo: new THREE.IcosahedronGeometry(1, 0), s: [30 + r() * 20, h, 25 + r() * 15], p: [x, h * 0.3, z], c: r() < 0.5 ? 0x5f8f45 : 0x77a252 });
    }
    const m = colorMesh(scene, L, vcMat({ flat: true })); m.castShadow = false; }
  kit.city(scene, [-260, -760, 200, -700], { seed: 7, minH: 6, maxH: 34, cell: 16, fill: 0.8 });

  // ---------------- materials ----------------
  const wovenMat = kit.mat(0xffffff, { unique: true }); wovenMat.map = wovenTexture(3); wovenMat.map.repeat.set(2.5, 1.2);
  const tinMat = kit.mat(0xffffff, { unique: true, roughness: 0.6, metalness: 0.2 }); tinMat.map = tinTexture(5); tinMat.map.repeat.set(2, 1);
  const postMat = kit.mat(0x5a3b26);
  const orange = 0xff6b3d;

  // ---------------- cutaway water block + lake bed (only during cutaways) ----------------
  const cut = new THREE.Group(); scene.add(cut); cut.visible = false;
  const xwMat = new THREE.MeshStandardMaterial({ color: 0x3a9fc0, transparent: true, opacity: 0.26, depthWrite: false, roughness: 0.3 });
  const xw = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 220), xwMat); xw.renderOrder = 2; cut.add(xw);
  const surfMat = new THREE.MeshStandardMaterial({ color: LAKE, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.35 });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(1, 220), surfMat); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 3; cut.add(surf);
  const setCutWater = (cx, w, top) => { xw.scale.set(w, top - BED, 1); xw.position.set(cx, (top + BED) / 2, -110); surf.scale.set(w, 1, 1); surf.position.set(cx, top, -110); };
  { const r = rng(5), L = [{ s: [500, 14, 220], p: [20, BED - 7, -110], c: 0x9c8461 }];
    for (let k = 0; k < 600; k++) L.push({ s: [0.4 + r() * 1.2, 0.2 + r() * 0.4, 0.4 + r() * 1.0], p: [-120 + r() * 280, BED + 0.05, -0.6 - r() * 40], c: r() < 0.5 ? 0x7b6a52 : 0x5e4c3a });
    for (let k = 0; k < 1600; k++) L.push({ s: [0.2 + r() * 0.7, 0.1 + r() * 0.15, 0.06], p: [-120 + r() * 280, BED - 0.2 - Math.pow(r(), 1.5) * 4, 0.03], c: r() < 0.33 ? 0xc9b48a : r() < 0.5 ? 0x4a3826 : 0x6e5a40 });
    for (let k = 0; k < 700; k++) { const h = 0.5 + r() * 1.1; L.push({ s: [0.06, h, 0.06], p: [-60 + r() * 160, BED + h / 2, -0.3 - r() * 3.5], rz: (r() - 0.5) * 0.5, rx: (r() - 0.5) * 0.3, c: r() < 0.5 ? 0x3f7a33 : 0x7fb04a }); }
    for (let k = 0; k < 160; k++) { const h = 0.4 + r() * 0.9; L.push({ s: [0.05, h, 0.05], p: [-120 + r() * 280, BED + h / 2, -1 - r() * 30], rz: (r() - 0.5) * 0.4, c: 0x4f7a3a }); }
    colorMesh(cut, L); }

  // fish (instanced) swimming in the cutaway water
  const NFI = 110, fishIM = new THREE.InstancedMesh(fishGeo(), vcMat({ roughness: 0.5 }), NFI); fishIM.frustumCulled = false; cut.add(fishIM);
  const fishes = (() => { const r = rng(61), a = []; for (let k = 0; k < NFI; k++) a.push({ r: 0.8 + r() * 4.2, y: BED + 0.25 + r() * 1.0, v: (0.4 + r() * 0.5) * (r() < 0.5 ? 1 : -1), ph: r() * 6.28, s: 0.7 + r() * 0.6, z0: r() }); return a; })();
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  function updateFish(t, cx, cz, k, spreadX = 1) {
    fishes.forEach((f, n) => {
      const a = f.ph + t * f.v, rr = f.r * lerp(3.5, 1, k);
      _p.set(cx + Math.cos(a) * rr * spreadX, f.y + Math.sin(t * 2 + n) * 0.08, cz + Math.sin(a) * rr * 0.55 - 0.2);
      if (_p.z > -0.3) _p.z = -0.3 - (_p.z + 0.3) * 0.2;
      _e.set(0, -a - Math.sign(f.v) * Math.PI / 2, Math.sin(t * 9 + n) * 0.15); _s.setScalar(f.s * (n < NFI * k + 6 ? 1 : 0.001));
      _m4.compose(_p, _q.setFromEuler(_e), _s); fishIM.setMatrixAt(n, _m4);
    });
    fishIM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- canoes ----------------
  const canoeGeos = {};
  const cGeo = L => canoeGeos[L] || (canoeGeos[L] = canoeGeo(L, 0.9, 0.42));
  const canoeMat = vcMat({ roughness: 0.8 });
  const allPaddles = [];
  function canoe(parent, L = 6, people = 1, seed = 1) {
    const g = new THREE.Group(); parent.add(g);
    const m = new THREE.Mesh(cGeo(L), canoeMat); m.castShadow = m.receiveShadow = true; g.add(m);
    const pads = [];
    for (let k = 0; k < people; k++) {
      const x = people === 1 ? -L * 0.25 : lerp(-L * 0.3, L * 0.25, k / (people - 1));
      const p = paddler(kit, g, [x, 0.05, 0], CLOTH[(seed + k * 3) % CLOTH.length], CLOTH[(seed + k * 3 + 2) % CLOTH.length]);
      pads.push(p.piv); allPaddles.push({ piv: p.piv, ph: seed * 1.7 + k * 0.9 });
    }
    g.userData.pads = pads; return g;
  }

  // ---------------- hook: open lake full of brush-park sticks + canoes (S0) ----------------
  const hook = new THREE.Group(); scene.add(hook);
  { const r = rng(11), L = [];
    for (let k = 0; k < 2600; k++) {
      const x = -480 + r() * 160, z = -26 + r() * 52;
      if (Math.abs(z) < 1.6 && x < -335) continue;
      const h = 0.8 + r() * 1.8, lean = (r() - 0.5) * 0.35, c = r() < 0.5 ? 0x4a3322 : r() < 0.7 ? 0x6e5138 : 0x2f2117;
      L.push({ s: [0.09, h + 1, 0.09], p: [x, (h - 1) / 2, z], rz: lean, rx: (r() - 0.5) * 0.3, c });
      if (r() < 0.5) L.push({ s: [0.05, 0.7, 0.05], p: [x + 0.15, h * 0.7, z], rz: 0.8 + lean, c: 0x5c4129 });
      if (r() < 0.25) L.push({ geo: new THREE.IcosahedronGeometry(0.35, 0), s: [1, 0.6, 1], p: [x + lean * h * -0.5, h, z], c: r() < 0.5 ? 0x6f9a45 : 0x8bb158 });
    }
    colorMesh(hook, L, vcMat({ flat: true })); }
  const hookCanoes = [0, 1, 2, 3, 4, 5, 6].map(n => { const c = canoe(hook, 5.5 + (n % 3), 1 + (n % 3), n + 2); return { c, x0: -395 - n * 9, z: (n % 2 ? 1 : -1) * (3 + (n % 4) * 2.2), v: -3 - (n % 3) }; });

  // ---------------- naive lakeshore town (S1-S2) ----------------
  const SH = V3(-220, 0, 230);
  const shore = new THREE.Group(); scene.add(shore);
  kit.box(shore, [260, 1.2, 120], 0x8f7a55, [SH.x, -0.6, SH.z + 60]);
  kit.box(shore, [260, 0.2, 100], 0x86a84f, [SH.x, 0.5, SH.z + 72]);
  const palms = [];
  { const r = rng(21);
    for (let k = 0; k < 40; k++) {
      const x = SH.x - 110 + r() * 220, z = SH.z + 20 + r() * 50, h = 6 + r() * 4;
      const g = new THREE.Group(); g.position.set(x, 0.6, z); shore.add(g);
      kit.rod(g, [0, 0, 0], [0.6, h, 0], 0.18, 0x8a6a4a);
      const crown = new THREE.Group(); crown.position.set(0.6, h, 0); g.add(crown);
      for (let f = 0; f < 6; f++) { const leaf = kit.box(crown, [3.2, 0.08, 0.7], 0x4f8f3a, [1.4, 0, 0], { center: true }); const piv = new THREE.Group(); piv.rotation.y = f / 6 * 6.28; piv.rotation.z = -0.35; crown.add(piv); piv.add(leaf); }
      palms.push({ crown, ph: r() * 6 });
    }
  }
  const mudHuts = [];
  for (let k = 0; k < 9; k++) {
    const g = new THREE.Group(); g.position.set(SH.x - 40 + k * 10 + (k % 2) * 1.5, 0.6, SH.z + 5 + (k % 3) * 2.5); shore.add(g);
    kit.box(g, [4.2, 2.4, 3.6], k % 2 ? 0xb5835a : 0xa8764d, [0, 0, 0]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.2, 6), kit.mat(0xb08a4a)); roof.position.y = 3.5; roof.castShadow = true; g.add(roof);
    kit.box(g, [0.9, 1.6, 0.06], 0x3b2a1c, [0, 0, -1.81]);
    mudHuts.push(g);
  }
  const shoreFolk = [0, 1, 2, 3, 4, 5].map(n => villager(kit, shore, [SH.x - 35 + n * 13, 0.6, SH.z + 1.5], CLOTH[n % 7], CLOTH[(n + 3) % 7]));
  const floodMat = new THREE.MeshStandardMaterial({ color: 0x6a8f8a, transparent: true, opacity: 0.85, roughness: 0.3, flatShading: true });
  const floodGeo = new THREE.PlaneGeometry(140, 50, 40, 14); floodGeo.rotateX(-Math.PI / 2);
  const flood = new THREE.Mesh(floodGeo, floodMat); flood.position.set(SH.x, 0, SH.z + 22); shore.add(flood); flood.visible = false;
  const fPos = floodGeo.attributes.position;
  const debris = Array.from({ length: 16 }, (_, k) => { const m = k % 3 ? kit.box(shore, [1.6, 0.14, 0.35], 0x8a6440, [0, 0, 0], { center: true }) : new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.4, 8), kit.mat(0xc9a35e)); if (!(k % 3)) shore.add(m); m.visible = false; return { m, x: SH.x - 40 + (k * 5.3) % 60, z: SH.z + 2 + (k * 3.7) % 14, ph: k }; });
  // big jumping fish far out on the lake (S2) and around the brush park (S13)
  const jumpers = Array.from({ length: 8 }, (_, n) => { const m = new THREE.Mesh(fishGeo(0xc7d3da), vcMat({ roughness: 0.4 })); m.castShadow = true; scene.add(m); m.visible = false; return { m, n }; });
  function jump(j, t, cx, cz, rad, s, period = 1.3) {
    const ph = (t / period + j.n * 0.37) % 1, a = j.n * 2.4 + Math.floor(t / period + j.n * 0.37) * 1.7;
    const x = cx + Math.cos(a) * rad * (0.4 + (j.n % 3) * 0.3), z = cz + Math.sin(a) * rad * (0.4 + (j.n % 3) * 0.3);
    j.m.visible = ph < 0.6; const u = ph / 0.6;
    j.m.position.set(x + (u - 0.5) * 1.6 * s, Math.sin(u * Math.PI) * 1.5 * s - 0.1, z); j.m.rotation.set(0, a, (0.5 - u) * 2.2); j.m.scale.setScalar(s);
  }

  // ---------------- hero house (S4-S8): posts, body, ladder ----------------
  const HX = 0, HZ = -4, HW = 5, HD = 4;
  const hero = new THREE.Group(); hero.position.set(HX, 0, HZ); scene.add(hero);
  const postGeo = new THREE.BoxGeometry(0.26, 1, 0.26); postGeo.translate(0, 0.5, 0);
  const posts = [];
  for (const z of [-HD / 2 + 0.3, 0, HD / 2 + 0.9]) for (const x of [-HW / 2 + 0.3, 0, HW / 2 - 0.3]) {
    const m = new THREE.Mesh(postGeo, postMat); m.castShadow = true; hero.add(m); posts.push({ m, x, z, k: posts.length });
  }
  const body = new THREE.Group(); hero.add(body);
  const bodyM = new THREE.Mesh(houseGeo(1, 0, { posts: false, ladder: false }), vcMat()); bodyM.castShadow = bodyM.receiveShadow = true; body.add(bodyM);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(HW - 0.38, 2.2, HD - 0.38), wovenMat); wall.position.y = 0.1 + 1.1; wall.castShadow = wall.receiveShadow = true; body.add(wall);
  // tin roof on top of the vertex-coloured roof
  { const rw = HD / 2 + 0.6, ang = 0.42;
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(HW + 0.66, 0.06, rw / Math.cos(ang) + 0.24), tinMat); m.position.set(0, 0.1 + 2.2 + Math.tan(ang) * rw / 2 + 0.07, s * rw / 2); m.rotation.x = s * ang; m.castShadow = true; body.add(m); } }
  const curtain = new THREE.Group(); curtain.position.set(-HW * 0.18, 1.8, HD / 2 - 0.12); body.add(curtain);
  { const m = kit.box(curtain, [0.9, 1.6, 0.04], 0xd9437b, [0, -0.8, 0], { center: true }); }
  const laundry = [0, 1, 2].map(n => { const piv = new THREE.Group(); piv.position.set(-1.6 + n * 1.0, 1.75, HD / 2 + 1.38); body.add(piv); kit.box(piv, [0.7, 0.6, 0.03], CLOTH[(n * 2 + 1) % 7], [0, -0.3, 0], { center: true }); return piv; });
  kit.rod(body, [-2.4, 1.78, HD / 2 + 1.38], [2.4, 1.78, HD / 2 + 1.38], 0.02, 0xeeeeee);
  const ladder = new THREE.Group(); ladder.position.set(HW / 2 - 0.9, 0, HD / 2 + 1.5); hero.add(ladder);
  { const g = new THREE.Group(); ladder.add(g);
    for (const dx of [-0.3, 0.3]) kit.box(g, [0.08, 1, 0.08], 0x8a6440, [dx, -1, 0]);
    for (let k = 0; k < 7; k++) kit.box(g, [0.6, 0.06 / 3.2, 0.08], 0x8a6440, [0, -(k + 0.5) / 7, 0], { center: true });
    ladder.userData.g = g; }
  const porchMan = villager(kit, body, [1.2, 0.1, HD / 2 + 0.6], 0x2f7fc1, 0xf2b632); porchMan.visible = false;
  const tester = villager(kit, scene, [HX - 3.6, BED, -1.3], 0xe8562a, 0x3aa57a);
  const splashRings = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 4, 24), kit.mat(0xffffff, { roughness: 0.3, transparent: true, unique: true })); m.rotation.x = Math.PI / 2; scene.add(m); m.visible = false; return m; });
  const highLine = kit.box(scene, [14, 0.06, 0.06], orange, [HX, 0, 0.05], { emissive: orange, emissiveIntensity: 0.6, unique: true }); highLine.visible = false;
  const depthBar = new THREE.Group(); scene.add(depthBar); depthBar.visible = false;
  { kit.box(depthBar, [0.14, -BED, 0.14], orange, [HX + 4.2, BED, 0.1], { emissive: orange, emissiveIntensity: 0.4 });
    for (const y of [BED, 0]) kit.box(depthBar, [0.8, 0.1, 0.14], orange, [HX + 4.2, y - 0.05, 0.1], { emissive: orange, emissiveIntensity: 0.4 }); }
  const riseBar = new THREE.Group(); scene.add(riseBar); riseBar.visible = false;
  { kit.box(riseBar, [0.14, 1, 0.14], 0xffd23d, [HX - 4.4, 0, 0.1], { emissive: 0xffd23d, emissiveIntensity: 0.4 });
    for (const y of [0, 1]) kit.box(riseBar, [0.8, 0.1, 0.14], 0xffd23d, [HX - 4.4, y - 0.05, 0.1], { emissive: 0xffd23d, emissiveIntensity: 0.4 }); }
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.7 });
  const rain = Array.from({ length: 320 }, (_, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.1, 0.035), rainMat); scene.add(m); m.visible = false; m.renderOrder = 4; return { m, x: ((k * 7.31) % 13) - 6.5, z: 2.5 + ((k * 3.17) % 13), ph: (k * 0.1373) % 1, v: 1.4 + (k % 5) * 0.12 }; });
  const rainOn = t => (t >= T0(2) + 0.2 && t < T0(3)) || (t >= T0(5) && t < T0(6) + 1.2);
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  const winds = Array.from({ length: 26 }, (_, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6 + (k % 3), 0.07, 0.07), windMat); scene.add(m); m.visible = false; return { m, y: 0.4 + (k * 0.37) % 2.0, z: -1.6 + ((k * 1.37) % 3.2), x0: (k * 7.7) % 40, v: 9 + (k % 4) * 2 }; });

  // ---------------- the village: instanced houses (neighbourhood A from S8, the rest B in S16) ----------------
  const VAR = 4, FHs = [2.5, 2.7, 2.4, 2.6];
  const vMats = vcMat();
  const spots = [];
  const blocked = (x, z) =>
    Math.hypot(x - HX, z - HZ) < 9 || (Math.abs(z - 12) < 4.6 && Math.abs(x) < 130) || (x > 22 && x < 60 && z > -22 && z < 30) ||
    Math.hypot(x + 45, z - 40) < 17 || Math.hypot(x - 30, z - 42) < 15 || Math.hypot(x + 28, z - 26) < 8 || Math.hypot(x - 8, z - 6) < 6 ||
    (x > -14 && x < 60 && z > -1 && z < 30);
  { const r = rng(301);
    // A: two rows along the lane + a ring around the hero house
    for (let x = -96; x <= 96; x += 7.5) for (const side of [-1, 1]) {
      const z = 12 + side * (7 + r() * 1.5), xx = x + (r() - 0.5) * 2;
      if (!blocked(xx, z)) spots.push({ x: xx, z, ry: side < 0 ? 0 : Math.PI, v: Math.floor(r() * VAR), grp: 0 });
      const z2 = z + side * (8 + r() * 2);
      if (!blocked(xx + 3, z2) && r() < 0.8) spots.push({ x: xx + 3, z: z2, ry: (side < 0 ? 0 : Math.PI) + (r() - 0.5) * 0.4, v: Math.floor(r() * VAR), grp: 0 });
    }
    // B: the rest of the town spreading across the lake
    for (let tries = 0; spots.length < 330 && tries < 9000; tries++) {
      const x = -210 + r() * 420, z = -230 + r() * 300;
      if (blocked(x, z) || Math.hypot(x + 30, z - 120) < 30) continue;
      if (spots.some(s => Math.abs(s.x - x) < 7.5 && Math.abs(s.z - z) < 7.5)) continue;
      spots.push({ x, z, ry: Math.round(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.3, v: Math.floor(r() * VAR), grp: 1 });
    }
  }
  spots.forEach(s => { s.d = s.grp ? Math.hypot(s.x - HX, s.z - HZ) : Math.abs(s.x) + (s.z > 12 ? 3 : 0); });
  const sB = spots.filter(s => s.grp).sort((a, b) => a.d - b.d); sB.forEach((s, n) => (s.rank = n / sB.length));
  spots.filter(s => !s.grp).sort((a, b) => a.d - b.d).forEach((s, n, arr) => (s.rank = n / arr.length));
  const vIMs = [];
  for (let v = 0; v < VAR; v++) {
    const list = spots.filter(s => s.v === v);
    const im = new THREE.InstancedMesh(houseGeo(v, FHs[v]), vMats, Math.max(1, list.length)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    vIMs.push({ im, list });
  }
  const _hq = new THREE.Quaternion(), _hy = new THREE.Vector3(0, 1, 0);
  function updateVillage(t, cutting) {
    const tA = T0(8) + 0.15, tB = T0(16) + 2.0, dB = Math.max(1.5, at(/^(3|three|thousand)/i, T0(16) + 2, T0(16) + 4.5) - tB + 0.3);
    vIMs.forEach(({ im, list }) => {
      list.forEach((s, n) => {
        const t0 = s.grp ? tB + s.rank * dB : tA + s.rank * 1.6;
        let k = t < t0 ? 0 : prog(t, t0, 0.45, ease.back);
        if (cutting && s.z > -2) k = 0;
        if (t >= T0(19) && Math.hypot(s.x - 11, s.z + 3) < 4.5) k = 0;   // keep the final frame's right edge clean
        const sc = Math.max(0.001, k);
        _p.set(s.x, (1 - Math.min(1, k)) * 3, s.z); _hq.setFromAxisAngle(_hy, s.ry); _s.set(sc, sc, sc);
        _m4.compose(_p, _hq, _s); im.setMatrixAt(n, _m4);
      });
      im.instanceMatrix.needsUpdate = true;
    });
  }
  const builtCount = t => { const tB = T0(16) + 2.0; return spots.filter(s => s.grp ? t >= tB + s.rank * Math.max(1.5, at(/^(3|three|thousand)/i, T0(16) + 2, T0(16) + 4.5) - tB + 0.3) : t >= T0(8)).length + 1; };

  // traffic canoes in the lane + around town (S8+)
  const traffic = Array.from({ length: 12 }, (_, n) => { const c = canoe(scene, 5 + (n % 3), 1 + (n % 2), n + 5); c.visible = false; return { c, x0: -100 + n * 17, dir: n % 2 ? 1 : -1, v: 2.4 + (n % 4) * 0.5 }; });
  const LANE = 12;
  const leadCanoe = canoe(scene, 6.5, 2, 9); leadCanoe.visible = false;

  // ---------------- floating market (S10, S14) ----------------
  const MK = V3(-45, 0, 40);
  const market = new THREE.Group(); market.position.copy(MK); scene.add(market); market.visible = false;
  const mCanoes = [];
  { const r = rng(55);
    for (let n = 0; n < 11; n++) {
      const a = n / 11 * 6.28 + r() * 0.3, d = n === 0 ? 0 : 4.5 + (n % 3) * 2.4;
      const c = canoe(market, 5.5 + (n % 2), 1, n + 11); c.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); c.rotation.y = -a + Math.PI / 2 + (r() - 0.5) * 0.6;
      const L = [];
      const kind = n % 4;
      for (let k = 0; k < 14; k++) {
        const x = 0.4 + (k % 7) * 0.32, z = (Math.floor(k / 7) - 0.5) * 0.36;
        if (kind === 0) L.push({ geo: new THREE.IcosahedronGeometry(0.17, 0), s: [1, 1, 1], p: [x, 0.45 + (k % 3) * 0.08, z], c: [0xf28c28, 0xf2c14e, 0x8bc34a][k % 3] });
        else if (kind === 1) L.push({ s: [0.36, 0.08, 0.12], p: [x, 0.42 + (k % 2) * 0.09, z], ry: (k % 3) * 0.4, c: 0xc0ccd2 });
        else if (kind === 2) L.push({ geo: new THREE.CylinderGeometry(0.2, 0.15, 0.32, 8), s: [1, 1, 1], p: [0.5 + (k % 4) * 0.45, 0.55, (k % 2 - 0.5) * 0.4], c: k % 2 ? 0xc9a35e : 0xa07c40 });
        else L.push({ s: [0.12, 0.12, 0.6], p: [x, 0.42 + (k % 3) * 0.12, z], c: 0x7a5232 });
      }
      colorMesh(c, L, vcMat({ flat: true }));
      if (n % 3 === 0) { kit.rod(c, [-0.4, 0.3, 0], [-0.4, 2.4, 0], 0.03, 0x444444); const u = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.5, 8), kit.mat(CLOTH[n % 7])); u.position.set(-0.4, 2.45, 0); u.castShadow = true; c.add(u); }
      mCanoes.push({ c, ph: r() * 6, bx: c.position.x, bz: c.position.z, ry: c.rotation.y });
    }
  }
  const tossFruit = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), kit.mat(0xf28c28)); market.add(tossFruit); tossFruit.castShadow = true;

  // ---------------- brush-park fish farm (acadja) S11-S13 ----------------
  const AX = 40, AZ = -7, AR = 5.2;
  const bundles = [];
  { const r = rng(88);
    for (let b = 0; b < 10; b++) {
      const L = [], g = new THREE.Group(); scene.add(g);
      const a0 = b / 10 * 6.28;
      for (let k = 0; k < 26; k++) {
        const a = a0 + r() * 0.63, d = Math.sqrt(r()) * AR, x = AX + Math.cos(a) * d, z = AZ + Math.sin(a) * d * 0.8, h = 2.3 + r() * 1.2;
        L.push({ s: [0.08, h, 0.08], p: [x, BED - 0.4 + h / 2, z], rz: (r() - 0.5) * 0.4, rx: (r() - 0.5) * 0.4, c: r() < 0.5 ? 0x4a3322 : 0x6e5138 });
        if (r() < 0.6) L.push({ s: [0.05, 0.9, 0.05], p: [x + 0.2, BED + 0.4 + r() * h * 0.6, z], rz: 0.9 * (r() < 0.5 ? 1 : -1), c: 0x5c4129 });
        if (r() < 0.35) L.push({ geo: new THREE.IcosahedronGeometry(0.3, 0), s: [1, 0.6, 1], p: [x, BED + h - 0.4, z], c: 0x7aa14c });
      }
      const m = colorMesh(g, L, vcMat({ flat: true }));
      const cz = AZ + Math.sin(a0 + 0.3) * AR * 0.4;
      bundles.push({ g, b, front: cz > -3.5 });
    }
  }
  const netMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(240,240,230,0.95)'; g.lineWidth = 3; for (let k = 0; k <= 64; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 64); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(64, k); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 3); return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }); })();
  const net = new THREE.Mesh(new THREE.CylinderGeometry(AR + 1.6, AR + 1.6, 1, 48, 1, true), netMat); net.position.set(AX, 0, AZ); scene.add(net); net.visible = false;
  const floats = new THREE.Group(); scene.add(floats); floats.visible = false;
  for (let k = 0; k < 28; k++) { const a = k / 28 * 6.28; const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0xff6b3d)); m.position.set(AX + Math.cos(a) * (AR + 1.6), 0.05, AZ + Math.sin(a) * (AR + 1.6)); floats.add(m); }
  const netCanoes = [0, 1, 2, 3, 4].map(n => { const c = canoe(scene, 5.5, 1, n + 21); c.visible = false; return { c, a: n / 5 * 6.28 + 0.4 }; });
  const branchCanoe = canoe(scene, 6.5, 1, 31); branchCanoe.visible = false;
  const branchCanoe2 = canoe(scene, 6, 1, 33); branchCanoe2.visible = false;
  { const L = []; const r = rng(9); for (let k = 0; k < 16; k++) L.push({ s: [3.2, 0.07, 0.07], p: [0.6, 0.55 + (k % 4) * 0.1, (k % 5 - 2) * 0.12], ry: (r() - 0.5) * 0.2, c: 0x5c4129 }); colorMesh(branchCanoe, L); colorMesh(branchCanoe2, L); }

  // ---------------- Gus's canoe stall (S14) ----------------
  const GC = V3(-28, 0, 26);
  const gusCanoe = canoe(scene, 4.2, 0, 3); gusCanoe.position.copy(GC); gusCanoe.rotation.y = 0.15; gusCanoe.visible = false;
  kit.box(gusCanoe, [0.6, 0.35, 0.6], 0x9c7440, [0.4, 0.2, 0]);
  const crust = kit.box(gusCanoe, [0.36, 0.14, 0.22], 0xd9a556, [0.4, 0.55, 0]);
  kit.box(gusCanoe, [0.3, 0.04, 0.16], 0xf2e0b0, [0.4, 0.69, 0]);
  const passers = [0, 1, 2, 3].map(n => { const c = canoe(scene, 5.5 + (n % 2), n % 2 ? 2 : 1, n + 41); c.visible = false; return { c, n }; });
  { const L = []; [[0xf28c28, 0], [0xf2c14e, 1], [0x8bc34a, 2]].forEach(([c, k]) => L.push({ geo: new THREE.IcosahedronGeometry(0.17, 0), s: [1, 1, 1], p: [1.2 + k * 0.35, 0.5, 0], c }));
    passers.forEach(p => colorMesh(p.c, L, vcMat({ flat: true }))); }

  // ---------------- packed-earth island + school (S15-S16) ----------------
  const IS = V3(30, 0, 42);
  const island = new THREE.Group(); island.position.copy(IS); scene.add(island); island.visible = false;
  { const shp = new THREE.Shape(); const r = rng(14);
    for (let k = 0; k <= 24; k++) { const a = k / 24 * 6.28, d = 10 + Math.sin(a * 3) * 1.2 + (k === 24 ? 0 : (r() - 0.5) * 0.8); const x = Math.cos(a) * (k === 24 ? 10 : d), y = Math.sin(a) * (k === 24 ? 10 : d); k ? shp.lineTo(x, y) : shp.moveTo(x, y); }
    const g = new THREE.ExtrudeGeometry(shp, { depth: 3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -2.5, 0);
    const m = new THREE.Mesh(g, kit.mat(0x9c7a52)); m.castShadow = m.receiveShadow = true; island.add(m);
    const top = new THREE.Mesh(new THREE.CircleGeometry(8.6, 24), kit.mat(0x8db35a)); top.rotation.x = -Math.PI / 2; top.position.y = 0.52; top.receiveShadow = true; island.add(top); }
  const soilCanoes = [0, 1, 2].map(n => { const c = canoe(scene, 6, 1, n + 51); kit.box(c, [2.4, 0.5, 0.6], 0x7a5a38, [0.8, 0.25, 0]); c.visible = false; return { c, a: n * 2.1 + 0.5 }; });
  const clods = Array.from({ length: 36 }, (_, k) => { const m = kit.box(scene, [0.35, 0.3, 0.35], k % 2 ? 0x7a5a38 : 0x8f6b45, [0, 0, 0], { center: true }); m.visible = false; return m; });
  const school = new THREE.Group(); school.position.set(-1, 0.55, -3); island.add(school);
  { kit.box(school, [9, 3, 4.5], 0xe8e2d2, [0, 0, 0]);
    for (let k = 0; k < 5; k++) kit.box(school, [1.0, 1.0, 0.06], 0x3d6f9c, [-3.4 + k * 1.7, 1.2, 2.27]);
    kit.box(school, [1.1, 2.1, 0.06], 0x2f4f6f, [3.9, 0, 2.27]);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 3.0), kit.mat(0x4f7fa8)); m.position.set(0, 3.55, s * 1.25); m.rotation.x = s * 0.33; m.castShadow = true; school.add(m); } }
  const kids = Array.from({ length: 8 }, (_, n) => { const p = villager(kit, island, [0, 0.55, 0], CLOTH[n % 7]); p.scale.setScalar(0.6); return { p, n }; });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), kit.mat(0xffffff)); ball.castShadow = true; island.add(ball);
  const goal = new THREE.Group(); island.add(goal); goal.position.set(5.5, 0.55, 3);
  kit.rod(goal, [0, 0, -1.2], [0, 1.2, -1.2], 0.05, 0xffffff); kit.rod(goal, [0, 0, 1.2], [0, 1.2, 1.2], 0.05, 0xffffff); kit.rod(goal, [0, 1.2, -1.2], [0, 1.2, 1.2], 0.05, 0xffffff);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const FG = V3(8, 0, 6);               // finale: moored canoe by the hero house
  const mooredCanoe = canoe(scene, 6, 0, 4); mooredCanoe.position.copy(FG); mooredCanoe.rotation.y = 0.35; mooredCanoe.visible = false;
  const prow = V3(FG.x + Math.cos(0.35) * 2.55, 0.32, FG.z - Math.sin(0.35) * 2.55);
  kit.rod(scene, [FG.x - 2.6, -1.6, FG.z + 0.95], [FG.x - 2.6, 1.6, FG.z + 0.95], 0.09, 0x5a3b26);

  // ---------------- HUD overlays (screen-anchored; caption band is NDC -0.16..0.16, keep clear) ----------------
  const hud = [];
  const H = (spr, t0, t1, sx, sy, frac) => { spr.visible = false; hud.push({ spr, t0, t1, sx, sy, frac }); return spr; };
  const lbl = (text, o = {}) => kit.label(scene, text, [0, 0, 0], 1, o);
  const bub = text => kit.bubble(scene, text, [0, 0, 0], 1);
  const RED = { color: '#ff5a3c', stroke: '#ffffff' }, YEL = { color: '#ffe08a' };
  const w20 = at(/^(20|twenty)/i, 0.5, 2.0);
  H(lbl('20,000+ PEOPLE', YEL), w20, T1(0) + 0.1, 0, 0.76, 0.085);
  H(lbl('ON THE SHORE'), T0(1) + 0.6, T1(1) + 0.1, 0, 0.76, 0.075);
  H(lbl('FLOODS!', RED), at(/flood/i, T0(2), T0(2) + 1.3), T1(2) + 0.1, 0, 0.76, 0.09);
  const wFish2 = at(/^fish/i, T0(2) + 1.5, T0(2) + 2.6);
  H(lbl('FISH: WAY OUT THERE', { color: '#cdeeff' }), wFish2, T1(2) + 0.1, 0, -0.74, 0.065);
  const w15 = at(/^(1\.5|one)/i, T0(3) + 1, T0(3) + 1.8);
  H(lbl('≈ 1.5 m DEEP', YEL), w15, T1(3) + 0.1, 0, 0.76, 0.085);
  H(lbl('HARDWOOD STILTS'), at(/stilt/i, T0(4), T0(4) + 1.2) - 0.1, T1(4) + 0.1, 0, 0.76, 0.075);
  const wMetre = at(/met/i, T0(5) + 1.5, T0(5) + 2.6);
  H(lbl('RAINY SEASON: +1 m', YEL), wMetre - 0.3, T1(5) + 0.1, 0, 0.76, 0.075);
  H(lbl('FLOOR ABOVE HIGH WATER'), at(/floor/i, T0(6), T0(6) + 1.2), T1(6) + 0.1, 0, 0.76, 0.065);
  H(lbl('WOVEN BAMBOO + PALM'), at(/weav/i, T0(7), T0(7) + 0.5), T1(7) + 0.1, 0, 0.76, 0.07);
  H(lbl('NO ROADS', RED), at(/road/i, T0(8), T0(8) + 1.0), T1(8) + 0.1, 0, 0.76, 0.09);
  H(bub('?'), at(/how/i, T0(8) + 1, T0(8) + 1.8), T1(8) + 0.1, 0.18, 0.3, 0.13);
  H(lbl('WATER = STREET'), at(/street/i, T0(9) + 1.5, T0(9) + 3.5) - 0.2, T1(9) + 0.1, 0, 0.76, 0.08);
  H(lbl('FLOATING MARKET'), at(/market/i, T0(10), T0(10) + 0.6), T1(10) + 0.1, 0, 0.76, 0.08);
  H(lbl('GROW YOUR OWN FISH'), at(/grow/i, T0(11), T0(11) + 1.5), T1(11) + 0.1, 0, 0.76, 0.075);
  H(lbl('BRANCH FISH PARK'), T0(12) + 0.5, T1(12) + 0.1, 0, 0.76, 0.08);
  H(lbl('FISH FEED + BREED', { color: '#cdeeff' }), at(/feed/i, T0(12) + 1.5, T0(12) + 3), T1(12) + 0.1, 0, -0.74, 0.07);
  const w6 = at(/^(6|six)/i, T0(13), T0(13) + 0.4);
  H(lbl('6 MONTHS – 1 YEAR LATER', YEL), w6, T1(13) + 0.1, 0, 0.76, 0.065);
  const tPast = at(/past/i, T0(14) + 3, T0(14) + 4.2);
  H(bub('FRESH CRUST!'), at(/stall/i, T0(14), T0(14) + 1.2), tPast - 0.6, -0.28, 0.3, 0.085);
  H(bub('...anyone?'), tPast, T1(14) + 0.1, -0.28, 0.3, 0.085);
  H(lbl('PACKED-EARTH ISLAND'), at(/island/i, T0(15) + 2, T0(15) + 3.4) - 0.2, T1(15) + 0.1, 0, 0.76, 0.07);
  H(lbl('SCHOOL', YEL), at(/school/i, T0(16), T0(16) + 1.5), T0(16) + 2.4, 0, -0.74, 0.08);
  const w3000 = at(/^(3|three|thousand)/i, T0(16) + 2, T0(16) + 4.5);
  const cnt = H(liveLabel(scene, [0, 0, 0], 1, { maxChars: 16 }), T0(16) + 2.0, T1(16) + 0.1, 0, 0.76, 0.07);
  H(lbl('GANVIÉ'), T0(18) + 0.5, timing.duration + 1, 0, 0.78, 0.1);
  H(lbl('Lake Nokoué · Benin', { color: '#ffe9c2' }), T0(18) + 1.0, T0(19) - 0.05, 0, -0.74, 0.065);
  H(bub('Next?'), T0(19) + 0.35, timing.duration + 1, 0.26, -0.36, 0.075);

  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const wrapX = (x, a, b) => a + ((((x - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- timeline ----------------
  // hero floor height: low first (S4-S5), raised in S6
  const tRaise = T0(6) + 0.5;
  const FHt = t => lerp(1.0, 2.8, prog(t, tRaise, 1.4, ease.inOut));
  const WL = t => (t >= T0(5) && t < T0(7)) ? prog(t, T0(5) + 0.4, 2.3, ease.inOut) : 0;
  const tPost = k => T0(4) + 0.25 + k * 0.24, tBody = T0(4) + 2.55;

  on(t => {
    setGolden(prog(t, T0(17), 2.5));
    const cutting = cutOn(t);
    cut.visible = cutting; sea.visible = farWater.visible = !cutting;
    allPaddles.forEach(p => { p.piv.rotation.z = Math.sin(t * 3.2 + p.ph) * 0.55; p.piv.rotation.x = Math.cos(t * 3.2 + p.ph) * 0.25; });

    // S0 hook
    hook.visible = t < T0(1);
    hookCanoes.forEach(h => { h.c.position.set(h.x0 + h.v * t, 0.04 + Math.sin(t * 2 + h.z) * 0.04, h.z); h.c.rotation.y = Math.PI; h.c.rotation.z = Math.sin(t * 1.7 + h.z) * 0.03; });

    // S1-S2 shore
    shore.visible = t >= T0(1) - 0.05 && t < T0(3);
    palms.forEach(p => { p.crown.rotation.z = Math.sin(t * 1.6 + p.ph) * 0.12; p.crown.rotation.x = Math.sin(t * 1.2 + p.ph) * 0.08; });
    mudHuts.forEach((h, n) => pop(h, t, T0(1) + 0.2 + n * 0.22));
    const fl = prog(t, T0(2) + 0.3, 2.6, ease.inOut);
    flood.visible = t >= T0(2); flood.position.y = lerp(-0.3, 1.9, fl);
    if (flood.visible) { for (let i = 0; i < fPos.count; i++) fPos.setY(i, waveY(fPos.getX(i), fPos.getZ(i), t, 0.14)); fPos.needsUpdate = true; }
    debris.forEach(d => { d.m.visible = t >= T0(2) + 0.8; d.m.position.set(d.x + (t - T0(2)) * 0.8 + Math.sin(t + d.ph) * 0.5, flood.position.y + 0.05 + Math.sin(t * 2.4 + d.ph) * 0.08, d.z - (t - T0(2)) * 0.6); d.m.rotation.y = t * 0.3 + d.ph; });
    shoreFolk.forEach((p, n) => { const sx = SH.x - 35 + n * 13; p.position.set(sx + Math.sin(t * 0.8 + n) * 1.5 + fl * (n % 2 ? 2 : -2), 0.6 + Math.abs(Math.sin(t * 6 + n)) * 0.1 * (t < T0(2) ? 1 : 2.5), SH.z + 1.5 + fl * 6); p.rotation.z = fl * Math.sin(t * 8 + n) * 0.15; });

    // jumping fish: far out (S2), in the fish park (S13), near the empty spot (S11)
    jumpers.forEach(j => {
      if (t >= T0(2) && t < T0(3)) jump(j, t, SH.x + 5, SH.z - 40, 22, 2.2, 1.1);
      else if (t >= T0(13) && t < T0(14)) jump(j, t, AX, AZ, AR * 0.9, 1.1, 0.9);
      else if (t >= T0(11) && t < T0(12)) jump(j, t, AX, AZ, AR * 1.2, 1.1, 1.2);
      else j.m.visible = false;
    });

    // S3-S6 hero house
    const fh = FHt(t), wl = WL(t);
    hero.visible = t >= T0(3);
    tester.visible = t >= T0(3) && t < T0(4) + 0.9;
    tester.position.set(HX - 3.6 - prog(t, T0(4), 0.9, ease.in) * 5, BED + Math.abs(Math.sin(t * 5)) * 0.05, -1.3);
    posts.forEach(p => {
      const ta = tPost(p.k), k = prog(t, ta, 0.22, ease.in);
      p.m.visible = t >= ta;
      p.m.position.set(p.x, -2.2 + (1 - k) * 7, p.z);
      p.m.scale.y = fh + 2.2;
    });
    const bk = prog(t, tBody, 0.5, ease.out);
    body.visible = t >= tBody; body.position.y = fh + (1 - bk) * 5; body.rotation.y = (1 - bk) * 0.4;
    splashRings.forEach((m, n) => { const p = posts[n], ta = tPost(n) + 0.22, u = (t - ta) / 0.9; m.visible = u > 0 && u < 1 && t < T0(5); if (m.visible) { m.position.set(HX + p.x, 0.02, HZ + p.z); m.scale.setScalar(0.3 + u * 1.6); m.material.opacity = 1 - u; } });
    depthBar.visible = t >= w15 - 0.2 && t < T0(4);
    riseBar.visible = t >= T0(5) + 0.3 && t < T0(7); riseBar.scale.y = Math.max(0.01, wl);
    highLine.visible = t >= T0(6) && t < T0(7); highLine.position.y = 1.0;
    setCutWater(t >= T0(12) ? AX : HX, 120, wl);
    const ld = prog(t, at(/ladder/i, T0(6) + 1.5, T0(6) + 2.8) - 0.1, 0.6, ease.out);
    ladder.visible = t >= T0(6) + 1.2 && ld > 0; ladder.userData.g.scale.y = Math.max(0.01, ld * fh); ladder.position.y = fh;
    // S7 breeze: curtain + laundry flutter, wind streaks through the walls
    const gust = t >= T0(7) && t < T0(9) ? 1 : 0.25;
    curtain.rotation.x = -Math.abs(Math.sin(t * 5)) * 0.5 * gust - 0.05; curtain.rotation.z = Math.sin(t * 3.7) * 0.1 * gust;
    laundry.forEach((l, n) => { l.rotation.x = -0.2 - Math.abs(Math.sin(t * 6 + n)) * 0.6 * gust; });
    winds.forEach(w => { w.m.visible = t >= T0(7) && t < T0(8); const x = -20 + (((w.x0 + w.v * (t - T0(7))) % 40) + 40) % 40; w.m.position.set(HX + x, fh + w.y, HZ + w.z); });
    porchMan.visible = t >= T0(8) && t < T0(10); porchMan.rotation.y = Math.sin(t * 2.4) * 0.9; porchMan.position.y = 0.1 + Math.abs(Math.sin(t * 4)) * 0.04;
    ladder.visible = ladder.visible || t >= T0(7);
    if (t >= T0(7)) { ladder.userData.g.scale.y = fh; }

    // village
    updateVillage(t, cutting);

    // traffic in the lane (S8+), lead canoe (S9)
    traffic.forEach((c, n) => {
      c.c.visible = t >= T0(8) && !cutting;
      const x = wrapX(c.x0 + c.dir * c.v * t, -110, 110);
      c.c.position.set(x, 0.04 + Math.sin(t * 2 + n) * 0.04, LANE + c.dir * 2.2 + (n % 3 === 2 ? 0 : 0));
      if (n >= 9) c.c.position.set(wrapX(c.x0 + c.dir * c.v * t, -110, 110), 0.04, -30 - n * 8);
      c.c.rotation.y = c.dir > 0 ? 0 : Math.PI; c.c.rotation.z = Math.sin(t * 1.6 + n) * 0.03;
    });
    leadCanoe.visible = t >= T0(9) - 0.1 && t < T0(10);
    leadCanoe.position.set(-34 + (t - T0(9)) * 4.2, 0.04 + Math.sin(t * 2) * 0.04, LANE - 0.4); leadCanoe.rotation.z = Math.sin(t * 1.6) * 0.03;

    // market
    market.visible = t >= T0(9);
    mCanoes.forEach((m, n) => { m.c.position.set(m.bx + Math.sin(t * 0.5 + m.ph) * 0.5, 0.04 + Math.sin(t * 2 + m.ph) * 0.05, m.bz + Math.cos(t * 0.4 + m.ph) * 0.5); m.c.rotation.y = m.ry + Math.sin(t * 0.6 + m.ph) * 0.12; m.c.rotation.z = Math.sin(t * 1.5 + m.ph) * 0.04; });
    { const u = (t * 0.8) % 1, A = mCanoes[0].c.position, B = mCanoes[1].c.position; tossFruit.position.set(lerp(A.x, B.x, u), 1.3 + Math.sin(u * Math.PI) * 2.0, lerp(A.z, B.z, u)); tossFruit.rotation.set(t * 5, t * 3, 0); }

    // fish park
    const tB0 = k => T0(12) + 0.3 + k * 0.22, tOut = k => T0(13) + 1.2 + k * 0.16;
    bundles.forEach(b => {
      const k = prog(t, tB0(b.b), 0.3, ease.in), o = prog(t, tOut(b.b), 0.5, ease.inOut);
      b.g.visible = t >= tB0(b.b) && o < 0.98 && t < T0(14) && !(cutting && b.front);
      b.g.position.y = (1 - k) * 6 + o * 4.5; b.g.rotation.y = 0;
    });
    branchCanoe.visible = t >= T0(11) && t < T0(12);
    branchCanoe.position.set(lerp(AX - 18, AX - 7, prog(t, T0(11), D(11), ease.linear)), 0.04 + Math.sin(t * 2) * 0.04, AZ + 6); branchCanoe.rotation.y = -0.2;
    branchCanoe2.visible = branchCanoe.visible; branchCanoe2.position.set(lerp(AX - 26, AX - 12, prog(t, T0(11), D(11), ease.linear)), 0.04 + Math.sin(t * 2 + 1) * 0.04, AZ + 12.5); branchCanoe2.rotation.y = -0.15;
    if (cutting && t >= T0(12)) updateFish(t, AX, AZ, prog(t, T0(12) + 1.0, 2.3, ease.out), 1.1);
    else if (cutting) updateFish(t, HX, -3, 0.55, 2.6);
    const nk = prog(t, T0(13) + 0.1, 0.9, ease.out);
    net.visible = floats.visible = t >= T0(13) && t < T0(14); net.scale.y = Math.max(0.01, nk * 1.9); net.position.y = BED + nk * 1.9 / 2 - 0.2 + (1 - nk) * 0;
    netCanoes.forEach((c, n) => { c.c.visible = t >= T0(13) - 0.05 && t < T0(14); const a = c.a + (t - T0(13)) * 0.12, d = lerp(AR + 9, AR + 2.8, nk); c.c.position.set(AX + Math.cos(a) * d, 0.04 + Math.sin(t * 2 + n) * 0.04, AZ + Math.sin(a) * d); c.c.rotation.y = -a; });

    // Gus stall (S14)
    const gOn = t >= T0(14) - 0.05 && t < T0(15);
    gusCanoe.visible = gOn; gusCanoe.position.y = 0.04 + Math.sin(t * 2.1) * 0.05; gusCanoe.rotation.z = Math.sin(t * 1.6) * 0.04;
    passers.forEach(p => { p.c.visible = gOn; const u = t - T0(14), side = p.n % 2 ? 1 : -1; p.c.position.set(GC.x - 22 + u * (6.5 + p.n * 0.6) - p.n * 6, 0.04 + Math.sin(t * 2 + p.n) * 0.04, GC.z - 2.4 - p.n * 1.7); p.c.rotation.y = 0; });
    if (gOn) {
      gus.visible = true; gus.scale.setScalar(1.0); gus.rotation.set(0, 0, 0);
      const lk = prog(t, T0(14) - 0.05, 0.8, ease.out);
      const gp = V3(GC.x - 0.7, 0.42 + gusCanoe.position.y, GC.z);
      gus.position.set(gp.x + (1 - lk) * -4, gp.y + (1 - lk) * 4, gp.z + (1 - lk) * 2);
      gus.userData.flap(t, lk < 0.98);
      // looks hopefully at each passing canoe, then slumps
      const near = passers.reduce((b, p) => Math.abs(p.c.position.x - gp.x) < Math.abs(b.c.position.x - gp.x) ? p : b, passers[0]);
      gus.rotation.y = lerp(0.4, -0.55 + clamp((near.c.position.x - gp.x) / 12, -1, 1) * 0.45, lk);
      if (t > tPast) { const s = prog(t, tPast, 0.5, ease.out); gus.rotation.y = lerp(gus.rotation.y, -1.25, s); gus.rotation.z = -0.25 * s; gus.position.y -= 0.12 * s; }
      // hops when he advertises
      if (t > at(/stall/i, T0(14), T0(14) + 1.2) && t < tPast - 0.6) gus.position.y += Math.abs(Math.sin(t * 9)) * 0.18;
    }

    // S15 island grows from canoe-loads of soil
    const ig = prog(t, T0(15) + 0.2, D(15) - 0.4, ease.inOut);
    island.visible = t >= T0(15);
    island.position.y = lerp(-0.75, 0, ig);
    soilCanoes.forEach((c, n) => { c.c.visible = t >= T0(15) && t < T0(16) + 1.5; const a = c.a + (t - T0(15)) * 0.08; c.c.position.set(IS.x + Math.cos(a) * 12, 0.04 + Math.sin(t * 2 + n) * 0.04, IS.z + Math.sin(a) * 12); c.c.rotation.y = -a - Math.PI / 2; c.c.rotation.z = (t < T0(16) ? 0.12 : 0) * Math.sin(t * 3 + n); });
    clods.forEach((m, k) => {
      const sc = soilCanoes[k % 3], u = ((t - T0(15)) * 1.3 + k * 0.083) % 1;
      m.visible = t >= T0(15) + 0.2 && t < T0(16);
      if (m.visible) { const P = sc.c.position, dx = IS.x - P.x, dz = IS.z - P.z; m.position.set(P.x + dx * 0.35 * u, 1.0 + Math.sin(u * Math.PI) * 1.5 - u * 1.8, P.z + dz * 0.35 * u); m.rotation.set(t * 4 + k, t * 3, 0); }
    });
    pop(school, t, at(/school/i, T0(16), T0(16) + 1.2) - 0.1, 0.5);
    kids.forEach(k => { k.p.visible = t >= T0(16); const a = t * 1.2 + k.n * 0.8; k.p.position.set(1 + Math.cos(a) * (3 + (k.n % 3)), 0.55 + Math.abs(Math.sin(t * 8 + k.n)) * 0.12, 3 + Math.sin(a * 1.3) * 1.8); k.p.rotation.y = -a; });
    ball.visible = t >= T0(16); { const a = t * 1.9; ball.position.set(1 + Math.cos(a) * 3.2, 0.75 + Math.abs(Math.sin(t * 5)) * 0.6, 3 + Math.sin(a * 1.3) * 1.5); }
    cnt.userData.set(`≈ ${Math.round(lerp(1, 3000, prog(t, T0(16) + 2.0, Math.max(1, w3000 - T0(16) - 1.8), ease.out))).toLocaleString('en-US')} BUILDINGS`);

    // finale Gus on the moored canoe prow
    mooredCanoe.visible = t >= T0(9);
    mooredCanoe.position.y = 0.04 + Math.sin(t * 1.9) * 0.04; mooredCanoe.rotation.z = Math.sin(t * 1.4) * 0.02;
    if (t >= T0(18) + 2.6) {
      gus.visible = true; gus.scale.setScalar(1.0); gus.rotation.set(0, 0, 0);
      const k = prog(t, T0(18) + 2.6, 1.2, ease.out);
      gus.position.set(prow.x + lerp(-6, 0, k), prow.y + mooredCanoe.position.y + lerp(5, 0, k), prow.z + lerp(-5, 0, k));
      gus.rotation.y = 0.35 + Math.sin(t * 2.2) * 0.12 * (k > 0.98);
      gus.userData.flap(t, k < 0.98 || (t > T0(19) + 0.5 && t < T0(19) + 0.95));
      gus.position.y += Math.abs(Math.sin(t * 7)) * 0.05 * (k > 0.98 ? 1 : 0);
    } else if (!gOn) gus.visible = false;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const heroLook = (y = 1.5) => [HX, y, HZ];
  dir
    // S0 hook: skim low and fast through a lake full of brush-park sticks, canoes coming at us
    .follow(0, (t, u) => ({ pos: [-470 + t * 20, 1.5 + Math.sin(t * 2.4) * 0.15, 0.2 * Math.sin(t * 1.3)], look: [-450 + t * 20, 0.9, Math.sin(t * 0.9) * 1.5] }))
    // S1 shore: track along the lakeshore as the huts pop up
    .follow(T0(1), (t, u) => { const x = lerp(SH.x - 34, SH.x + 6, u); return { pos: [x, lerp(4.5, 3.6, u), SH.z - 13], look: [x + 9, 1.8, SH.z + 5] }; })
    // S2 flood: low from the land side, looking back out over the flooding huts to the lake
    .follow(T0(2), (t, u) => { const x = lerp(SH.x - 22, SH.x + 10, u); return { pos: [x, lerp(4.2, 3.4, u), SH.z + 17], look: [x + 5, 1.6, SH.z - 6] }; })
    // S3-S4 cutaway: depth, then the stilts slam in and the house drops on
    .follow(T0(3), (t, u) => { const k = prog(t, T0(3), T1(4) - T0(3), ease.linear); return { pos: [lerp(-10, 8, k), lerp(0.7, 2.6, k), lerp(6.5, 9.5, k)], look: [lerp(-4, 1.5, k), lerp(-0.2, 1.4, k), -3] }; })
    // S5-S6 cutaway: rain, lake rises, house climbs, ladder drops
    .follow(T0(5), (t, u) => { const k = prog(t, T0(5), T1(6) - T0(5), ease.linear); return { pos: [lerp(10, -8, k), lerp(1.4, 3.2, k), lerp(8.0, 10.5, k)], look: [lerp(2.5, -1.5, k), lerp(0.5, 2.3, k), -3] }; })
    // S7 breeze: close slide along the woven front wall
    .follow(T0(7), (t, u) => ({ pos: [lerp(-6.5, 2.5, u), FHt(t) + lerp(2.6, 1.8, u), HZ + lerp(6.5, 5.2, u)], look: [lerp(-1.5, 1.5, u), FHt(t) + 1.3, HZ] }))
    // S8 no roads: orbit the porch, neighbours pop up all around with water between
    .add({ t0: T0(8), orbit: { center: [HX, 3.0, HZ], radius: 9, radius2: 15, height: 1.6, height2: 5, a0: 0.5, a1: -0.7, lookY: 0.8 }, push: 0, drift: 0 })
    // S9 canoe street: chase the lead canoe down the water lane
    .follow(T0(9), (t, u) => { const x = -34 + (t - T0(9)) * 4.2; return { pos: [x - 6.5, 2.6, LANE + 2.2 + Math.sin(t * 0.8) * 0.3], look: [x + 5, 1.2, LANE - 0.4] }; })
    // S10 market: low orbit around the floating market
    .add({ t0: T0(10), orbit: { center: [MK.x, 0.8, MK.z], radius: 15, radius2: 10, height: 4, height2: 2.4, a0: 2.4, a1: 1.3, lookY: 0.3 }, push: 0, drift: 0 })
    // S11 fun part: skim the water toward the empty spot, canoe full of branches
    .follow(T0(11), (t, u) => ({ pos: [lerp(AX - 28, AX - 12, u), lerp(2.2, 3.0, u), lerp(AZ + 18, AZ + 13, u)], look: [lerp(AX - 12, AX - 2, u), 0.6, AZ + 2] }))
    // S12 cutaway: branches plunge into the bed, fish move in
    .follow(T0(12), (t, u) => ({ pos: [lerp(AX - 5, AX + 4, u), lerp(1.8, 0.5, u), lerp(7.0, 5.2, u)], look: [lerp(AX - 1, AX + 1, u), lerp(0.2, -0.6, u), AZ + 1] }))
    // S13 harvest: canoes ring the park, net rises, branches pulled
    .add({ t0: T0(13), orbit: { center: [AX, 0, AZ], radius: 19, radius2: 15, height: 8, height2: 5.5, a0: 0.3, a1: 1.1, lookY: 0.5 }, push: 0, drift: 0 })
    // S14 Gus: canoes paddle past his one-crust stall
    .follow(T0(14), (t, u) => ({ pos: [GC.x + lerp(-1.6, 1.4, u), lerp(1.9, 1.5, u), GC.z + lerp(6.2, 5.0, u)], look: [GC.x - 0.4 + u * 0.4, 1.0, GC.z] }))
    // S15 island grows
    .add({ t0: T0(15), orbit: { center: [IS.x, 0, IS.z], radius: 28, radius2: 22, height: 9, height2: 7, a0: -0.4, a1: 0.5, lookY: 0.5 }, push: 0, drift: 0 })
    // S16 grand finale: school and kids, then crane up over the whole town
    .follow(T0(16), (t, u) => { const k = ease.inOut(prog(t, T0(16) + 1.6, D(16) - 1.4, ease.linear)); return { pos: [lerp(IS.x + 4, IS.x + 30, k), lerp(5, 70, k), lerp(IS.z + 16, IS.z + 95, k)], look: [lerp(IS.x, 0, k), lerp(1.5, 0, k), lerp(IS.z, -60, k)] }; })
    // S17-S18 golden fly-over into the hero reveal of the village core
    .follow(T0(17), (t, u) => { const k = ease.inOut(u); const a = lerp(-0.9, 0.35, k), r = lerp(70, 26, k), h = lerp(34, 9, k); return { pos: [HX + Math.sin(a) * r, h, HZ + 6 + Math.cos(a) * r], look: [lerp(0, HX + 2, k), lerp(0, 2.5, k), lerp(-30, HZ + 4, k)] }; })
    // S19 Gus on the canoe prow: camera moves alongside and toward him (he sits in the lower third)
    .follow(T0(19), (t, u) => {
      const d = lerp(8.6, 7.8, u), a = 0.35 - lerp(0.95, 0.7, u);
      const gy = prow.y + 0.65, h = lerp(1.7, 1.5, u);
      const pos = [prow.x + Math.cos(a) * d, gy + h, prow.z - Math.sin(a) * d];
      return { pos, look: [prow.x, gy + h * 0.25 + 0.165 * d, prow.z] };
    });

  dir.punch([T0(2), w20, w15, T0(5) + 1.0, wMetre, at(/road/i, T0(8), T0(8) + 1), w6, tPast, w3000, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // per-frame things that follow the camera: HUD, sea patch, sun
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    cam.getWorldDirection(fwd);
    { const on = rainOn(t), fl = Math.hypot(fwd.x, fwd.z) || 1, fxn = fwd.x / fl, fzn = fwd.z / fl;
      rain.forEach(r => { r.m.visible = on; if (!on) return; const y = 6 - ((t * r.v + r.ph) % 1) * 12;
        r.m.position.set(cam.position.x + fxn * r.z - fzn * r.x * (r.z / 6), cam.position.y + y * (r.z / 8), cam.position.z + fzn * r.z + fxn * r.x * (r.z / 6)); }); }
    const fx = cam.position.x + fwd.x * 80, fz = cam.position.z + fwd.z * 80;
    if (sea.visible) updateSea(t, (cam.position.x + fx) / 2, (cam.position.z + fz) / 2);
    const lx = cam.position.x + fwd.x * 40, lz = cam.position.z + fwd.z * 40, g = clamp((t - T0(17)) / 2.5);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 != null && h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  posts.forEach(p => sfx.push({ t: tPost(p.k) + 0.22, type: 'thud' }));
  sfx.push({ t: tBody + 0.5, type: 'thud' }, { t: T0(6) + 1.9, type: 'ding' }, { t: tPast, type: 'thud' }, { t: T0(18) + 0.5, type: 'ding' });
  bundles.forEach(b => b.b % 3 === 0 && sfx.push({ t: T0(12) + 0.6 + b.b * 0.22, type: 'thud' }));

  console.error(`ganvie: ${spots.length} houses (${spots.filter(s => !s.grp).length} in A)`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Charles Bridge, Prague: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { hash, withFollow, withBandGuard, stoneTexture, facadeTexture, cart, eggHeap, bayGeometry } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const NS = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => re.test(w.w) && w.s >= after - 0.05) || {}).s;
  const sIdx = t => { let i = 0; for (let k = 0; k < NS; k++) if (T0(k) <= t) i = k; return i; };
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- materials ----------------
  const stoneTex = stoneTexture(4);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xb2a48e, roughness: 0.95 });
  const judithMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xe2d8c4, roughness: 0.95 });
  const wallTex = stoneTex.clone(); wallTex.needsUpdate = true; wallTex.repeat.set(3000 / 4, 5 / 4);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0xc9bca6, roughness: 0.95 });
  const deckMat = kit.mat(0x8f857a);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const woodMat = kit.mat(0x8a6240);

  // ---------------- world: river, banks, city ----------------
  const water = kit.water(scene, [4000, 4000], [0, 0, 0]);
  const ripTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) { const x = hash(i, 1) * 256, y = hash(i, 2) * 256, w = 3 + hash(i, 3) * 5, l = 14 + hash(i, 4) * 40;
      g.fillStyle = i % 2 ? 'rgba(30,80,115,0.20)' : 'rgba(40,90,120,0.32)'; g.fillRect(x, y, w, l);
      g.fillStyle = 'rgba(235,250,255,0.9)'; g.fillRect(x + w, y + 4, 2, l * 0.7); g.fillRect(x - 256, y, 2, l * 0.6); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4000 / 14, 4000 / 14); return t; })();
  water.material = new THREE.MeshStandardMaterial({ color: P.water, map: ripTex, roughness: 0.6, metalness: 0.05 });
  const RX = 160;                                    // river half width
  // long boxes are built in 250 m pieces (huge thin triangles rasterise as stray lines in the software renderer)
  const longBox = (w, h, c, x, y, opt) => { for (let z = -1500; z < 1500; z += 250) kit.box(scene, [w, h, 250], c, [x, y, z + 125], opt); };
  for (const s of [1, -1]) {
    longBox(108, 4, 0xc2b6a0, s * 214, 0);                 // riverside street strip
    longBox(640, 12, 0xd6ccb8, s * 588, 0);                // old town plateau
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(3000, 5, 12, 1), wallMat); wall.position.set(s * RX, 1.6, 0); wall.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; wall.receiveShadow = true; scene.add(wall);
    longBox(1.2, 0.6, 0xb3a48c, s * (RX + 0.6), 4);       // coping
    const pw = new THREE.Mesh(new THREE.PlaneGeometry(3000, 8, 12, 1), wallMat); pw.position.set(s * 268, 8, 0); pw.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(pw);
  }
  { const ct = stoneTex.clone(); ct.needsUpdate = true; ct.repeat.set(108 / 2.5, 3000 / 2.5);
    const cm = new THREE.MeshStandardMaterial({ map: ct, color: 0xe9dfcc, roughness: 0.95 });
    const ct2 = stoneTex.clone(); ct2.needsUpdate = true; ct2.repeat.set(640 / 2.5, 3000 / 2.5);
    const cm2 = new THREE.MeshStandardMaterial({ map: ct2, color: 0xe9dfcc, roughness: 0.95 });
    for (const s of [1, -1]) {
      const a = new THREE.Mesh(new THREE.PlaneGeometry(108, 3000, 1, 12), cm); a.rotation.x = -Math.PI / 2; a.position.set(s * 214, 4.03, 0); a.receiveShadow = true; scene.add(a);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(640, 3000, 3, 12), cm2); b.rotation.x = -Math.PI / 2; b.position.set(s * 588, 12.03, 0); b.receiveShadow = true; scene.add(b);
    } }
  // trees along both riverside streets
  for (let z = -420; z <= 420; z += 13) for (const s of [1, -1]) if (Math.abs(z) > 14) kit.tree(scene, [s * 166, 4, z + (s > 0 ? 0 : 6)], 1.6 + hash(z, s + 5) * 0.6);

  // houses: instanced bodies (window facade tinted per instance) + instanced roofs
  const houses = [];
  for (const s of [1, -1]) {
    for (let x = 278; x < 560; x += 17) for (let z = -300; z < 300; z += 18) {
      if (Math.abs(z) < 14 || hash(x, z + s) > 0.86) continue;
      if (s < 0 && x > 420 && z < 100 && z > -260) continue;                     // castle hill
      houses.push({ x: s * (x + hash(z, x) * 3), y: 12, z: z + hash(x, z) * 3, w: 12 + hash(x + 1, z) * 4, d: 13 + hash(x, z + 2) * 4, h: 11 + hash(x + 3, z) * 9 });
    }
    for (let z = -330; z < 330; z += 15) {
      if (Math.abs(z) < 18) continue;
      houses.push({ x: s * 249, y: 4, z, w: 14, d: 13 + hash(z, s) * 2, h: 12 + hash(z, 7 + s) * 9 });
    }
  }
  {
    const facade = facadeTexture();
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: facade, roughness: 0.9 }), houses.length);
    const rsh = new THREE.Shape([new THREE.Vector2(-0.53, 0), new THREE.Vector2(0.53, 0), new THREE.Vector2(0, 1)]);
    const rgeo = new THREE.ExtrudeGeometry(rsh, { depth: 1.04, bevelEnabled: false }); rgeo.translate(0, 0, -0.52);
    const roof = new THREE.InstancedMesh(rgeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), houses.length);
    body.castShadow = body.receiveShadow = roof.castShadow = true;
    const walls = [0xf3e3c3, 0xf0d2a8, 0xe9e4d8, 0xf2c9a0, 0xdfe7d8, 0xf6efe2, 0xe8c6b0], roofs = [0xc0553a, 0xb24a32, 0xcf6a45, 0xa6452f, 0x4a5058];
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    houses.forEach((h, i) => {
      M.compose(V3(h.x, h.y + h.h / 2, h.z), q, V3(h.w, h.h, h.d)); body.setMatrixAt(i, M);
      body.setColorAt(i, c.setHex(walls[Math.floor(hash(i, 3) * walls.length)]));
      M.compose(V3(h.x, h.y + h.h, h.z), q, V3(h.w, Math.min(h.w, 12) * 0.62, h.d)); roof.setMatrixAt(i, M);
      roof.setColorAt(i, c.setHex(roofs[Math.floor(hash(i, 9) * roofs.length)]));
    });
    scene.add(body, roof);
  }
  // castle hill on the west bank (background)
  {
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(70, 190, 46, 9), kit.mat(0x86b065)); hill.position.set(-560, 12 + 23, -80); hill.receiveShadow = true; scene.add(hill);
    kit.box(scene, [170, 20, 34], 0xefe6d2, [-560, 58, -80]);
    for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 14, 10, 4), kit.mat(0x7a8088)); r.position.set(-640 + k * 40, 83, -80); r.rotation.y = Math.PI / 4; scene.add(r); }
    kit.box(scene, [26, 36, 26], 0xe8dfca, [-470, 58, -80]);
  }
  // distant filler blocks beyond the houses
  kit.city(scene, [580, -700, 860, 700], { seed: 4, minH: 14, maxH: 40, cell: 30, fill: 0.7 }).position.y = 12;
  kit.city(scene, [-860, -700, -620, 700], { seed: 5, minH: 14, maxH: 40, cell: 30, fill: 0.7 }).position.y = 12;

  // boats
  const boats = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3.2, 1.2, 10], [0xffffff, 0x3a3f47, 0xe86a5c, 0x4f8fd6][n], [0, -0.5, 0]);
    kit.box(g, [2.6, 1.6, 4], 0xf4f1ea, [0, 0.7, -1]);
    boats.push({ g, x: [-80.6, -48.4, 48.4, 80.6][n], v: [6, -5, 5.5, -6.5][n], z0: n * 170 });
  }

  // ---------------- ice floes ----------------
  const XP = -32.25;                                 // the pier we study (between bays 6 and 7)
  const floeMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fb, roughness: 0.6 });
  const floes = [];
  const rF = rng(21);
  for (let n = 0; n < 90; n++) {
    const r = 1.6 + rF() * 2.6, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.5, 5 + Math.floor(rF() * 3)), floeMat);
    m.scale.z = 0.6 + rF() * 0.6; m.rotation.y = rF() * 6; m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const near = n < 16;
    floes.push({ m, r, near, lane: near ? XP + ((n % 8) - 3.5) * 1.5 : -150 + rF() * 300, z0: rF() * 600, v: 6 + rF() * 4, k: n });
  }

  // ---------------- Judith Bridge (the predecessor) ----------------
  const judith = new THREE.Group(); scene.add(judith);
  const JB = 26, jbays = [];
  { const { geo } = bayGeometry(JB, 9, 2.0, 3.0, 6.5, 7, -3);
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group(); g.position.set(-156 + JB * (i + 0.5), 0, 0); judith.add(g);
      const m = new THREE.Mesh(geo, judithMat); m.castShadow = m.receiveShadow = true; g.add(m);
      kit.box(g, [JB, 0.8, 0.4], 0xd8cdb8, [0, 6.5, 3.3]); kit.box(g, [JB, 0.8, 0.4], 0xd8cdb8, [0, 6.5, -3.3]);
      jbays.push(g);
    } }
  const jCart = cart(kit, judith, 0x9a6a40); jCart.position.set(-70, 6.5, 0);
  // foam streaks for floods
  const foam = [];
  for (let n = 0; n < 70; n++) { const m = kit.box(scene, [0.6, 0.12, 2 + hash(n, 1) * 6], 0xffffff, [0, 0, 0]); m.castShadow = false; foam.push({ m, x: -70 + hash(n, 2) * 140, z0: hash(n, 3) * 400 }); }

  // ---------------- wooden bridge (naive version) ----------------
  const wood = new THREE.Group(); scene.add(wood);
  const posts = [], segs = [];
  for (let x = -155; x <= 155; x += 10) {
    const pg = new THREE.Group(); pg.position.set(x, -2, 0); wood.add(pg);
    kit.box(pg, [0.5, 7.5, 0.5], 0x7a5435, [0, 0, 2.6]); kit.box(pg, [0.5, 7.5, 0.5], 0x7a5435, [0, 0, -2.6]);
    kit.box(pg, [0.4, 0.4, 5.6], 0x7a5435, [0, 6.0, 0]);
    posts.push({ g: pg, x });
  }
  for (let x = -150; x < 150; x += 10) {
    const sg = new THREE.Group(); sg.position.set(x, 5.5, 0); wood.add(sg);
    kit.box(sg, [10, 0.35, 6], 0xa47a52, [0, 0, 0]);
    kit.box(sg, [10, 0.15, 0.15], 0x6e4a2c, [0, 1.0, 2.9]); kit.box(sg, [10, 0.15, 0.15], 0x6e4a2c, [0, 1.0, -2.9]);
    segs.push({ g: sg, x });
  }
  const wCart = cart(kit, scene, 0x9a6a40); wCart.visible = false;

  // ---------------- Charles Bridge ----------------
  const B = 32.25, NB = 16, X0 = -258, A = 11.5, SPR = 3.5, RISE = 6.5, DECK = 12.5, WD = 10;
  const xc = i => X0 + B * (i + 0.5);
  const K = 11, xk = xc(K);                          // bay built block by block in S5
  const bridge = new THREE.Group(); scene.add(bridge);
  const bayInfo = bayGeometry(B, A, SPR, RISE, DECK - 0.6, WD, -3);
  const { R: AR, cy: ACY, th0: ATH } = bayInfo;
  const NV = 17, ringGeo = new THREE.BoxGeometry(1, 1, 1);
  const ringPose = (j, face) => {
    const th = ATH + (Math.PI - 2 * ATH) * (j + 0.5) / NV, rm = AR + 0.65;
    return { p: V3(rm * Math.cos(th), ACY + rm * Math.sin(th), face * (WD / 2 + 0.12)), rz: th - Math.PI / 2, len: rm * (Math.PI - 2 * ATH) / NV * 0.92 };
  };
  const noseShape = new THREE.Shape([new THREE.Vector2(-4.6, 5), new THREE.Vector2(4.6, 5), new THREE.Vector2(0, 11.5)]);
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, { depth: 8.5, bevelEnabled: false }); noseGeo.rotateX(-Math.PI / 2); noseGeo.translate(0, -3, 0);
  const bays = [], upNoses = [];
  for (let i = 0; i < NB; i++) {
    const g = new THREE.Group(); g.position.set(xc(i), 0, 0); bridge.add(g);
    const body = new THREE.Mesh(bayInfo.geo, stoneMat); body.castShadow = body.receiveShadow = true; g.add(body);
    kit.box(g, [B, 0.6, WD], 0, [0, DECK - 0.6, 0], { material: deckMat });
    for (const s of [1, -1]) { kit.box(g, [B, 1.1, 0.5], 0, [0, DECK, s * (WD / 2 - 0.25)], { material: stoneMat }); kit.box(g, [B, 0.18, 0.7], 0x9d917f, [0, DECK + 1.1, s * (WD / 2 - 0.25)]); }
    let ring = null;
    if (i !== K) {
      ring = new THREE.InstancedMesh(ringGeo, ringMat, NV * 2); ring.castShadow = true; g.add(ring);
      const M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
      for (let j = 0; j < NV; j++) for (const f of [1, -1]) {
        const rp = ringPose(j, f), n = j * 2 + (f > 0 ? 0 : 1);
        q.setFromAxisAngle(V3(0, 0, 1), rp.rz); M.compose(rp.p, q, V3(rp.len, 1.3, 0.5)); ring.setMatrixAt(n, M);
        ring.setColorAt(n, c.setHex(0xa8987e).multiplyScalar(0.9 + hash(i * 40 + j, f + 2) * 0.18));
      }
    }
    const xPier = X0 + B * i;                        // pier at the bay's west end
    if (i > 0 && Math.abs(xPier) < RX) {
      const dn = new THREE.Mesh(noseGeo, stoneMat); dn.rotation.y = Math.PI; dn.position.x = -B / 2; dn.castShadow = true; g.add(dn);
      const up = new THREE.Mesh(noseGeo, stoneMat); up.position.x = -B / 2; up.castShadow = true; g.add(up);
      up.scale.z = 0.01; upNoses.push({ m: up, x: xPier });
    }
    bays.push({ g, i });
  }
  // bay K: its arch ring as separate blocks (built block by block), + wooden centring
  const kBlocks = [];
  for (let j = 0; j < NV; j++) for (const f of [1, -1]) {
    const rp = ringPose(j, f), m = new THREE.Mesh(ringGeo, kit.mat(0xb3a286)); m.scale.set(rp.len, 1.3, 0.5); m.rotation.z = rp.rz; m.castShadow = true;
    bays[K].g.add(m); kBlocks.push({ m, rp, j });
  }
  const centring = new THREE.Group(); bays[K].g.add(centring);
  for (const z of [-3, 3]) {
    for (let j = 0; j < 12; j++) {
      const a0 = ATH + (Math.PI - 2 * ATH) * j / 12, a1 = ATH + (Math.PI - 2 * ATH) * (j + 1) / 12, r = AR - 0.3;
      kit.rod(centring, [r * Math.cos(a0), ACY + r * Math.sin(a0), z], [r * Math.cos(a1), ACY + r * Math.sin(a1), z], 0.22, 0, { material: woodMat });
    }
    for (const x of [-8, -4, 0, 4, 8]) kit.rod(centring, [x, -1, z], [x, ACY + Math.sqrt((AR - 0.3) ** 2 - x * x), z], 0.2, 0, { material: woodMat });
  }

  // towers
  const TX = 263.5;
  const tower = new THREE.Group(); tower.position.set(TX, 0, 0); scene.add(tower);
  { const tm = stoneMat;
    kit.box(tower, [13, DECK, 14], 0, [0, 0, 0], { material: tm });
    for (const s of [1, -1]) kit.box(tower, [13, 8.5, 4.5], 0, [0, DECK, s * 4.75], { material: tm });
    kit.box(tower, [13, 26, 14], 0, [0, DECK + 8.5, 0], { material: tm });
    kit.box(tower, [14.2, 1.2, 15.2], 0x8d816f, [0, DECK + 22, 0]);
    kit.box(tower, [14.6, 1.6, 15.6], 0x8d816f, [0, DECK + 34.5, 0]);
    for (const y of [DECK + 12, DECK + 17, DECK + 26, DECK + 30]) for (const z of [-3.5, 3.5]) kit.box(tower, [13.2, 2.6, 1.3], 0x2c2a2a, [0, y, z]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.2, 20, 4), kit.mat(0x3a4048)); roof.rotation.y = Math.PI / 4; roof.position.y = DECK + 36 + 10; roof.castShadow = true; tower.add(roof);
    for (const [dx, dz] of [[6, 6.5], [-6, 6.5], [6, -6.5], [-6, -6.5]]) {
      kit.box(tower, [2.2, 4, 2.2], 0, [dx, DECK + 36, dz], { material: tm });
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.7, 6, 4), kit.mat(0x3a4048)); c.rotation.y = Math.PI / 4; c.position.set(dx, DECK + 43, dz); tower.add(c);
    }
    const sp = kit.rod(tower, [0, DECK + 56, 0], [0, DECK + 60, 0], 0.15, 0x3a4048); }
  const westT = new THREE.Group(); westT.position.set(-TX, 0, 0); scene.add(westT);
  { kit.box(westT, [13, DECK, 14], 0, [0, 0, 0], { material: stoneMat });
    for (const s of [1, -1]) kit.box(westT, [13, 7, 3.5], 0, [0, DECK, s * 5.25], { material: stoneMat });
    kit.box(westT, [13, 4, 14], 0xcfc4b0, [0, DECK + 7, 0]);
    kit.box(westT, [12, 30, 12], 0, [-1, DECK, -13], { material: stoneMat });
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(9, 16, 4), kit.mat(0x3a4048)); r1.rotation.y = Math.PI / 4; r1.position.set(-1, DECK + 38, -13); westT.add(r1);
    kit.box(westT, [11, 18, 11], 0xcfc4b0, [0, DECK, 13]);
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(8, 9, 4), kit.mat(0x3a4048)); r2.rotation.y = Math.PI / 4; r2.position.set(0, DECK + 22.5, 13); westT.add(r2); }

  // statues along the parapets (one neutral beat): plain dark figures on pedestals
  const statues = [];
  for (let i = 0; i < 15; i++) for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(-196 + i * 28 + (s > 0 ? 0 : 14) * (i < 14 ? 1 : 0), DECK + 1.28, s * (WD / 2 - 0.25)); bridge.add(g);
    kit.box(g, [1.5, 1.6, 1.5], 0x8a7f70, [0, 0, 0]);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 2.2, 8), kit.mat(0x3b3732)); b.position.y = 2.7; b.castShadow = true; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), kit.mat(0x3b3732)); h.position.y = 4.0; g.add(h);
    g.visible = false; statues.push(g);
  }

  // people on the deck
  const deckCrowd = [];
  for (let n = 0; n < 160; n++) { const p = kit.person(scene, [0, DECK, 0]); deckCrowd.push({ p, x0: -250 + hash(n, 1) * 500, z: (hash(n, 2) - 0.5) * 7.4, v: (hash(n, 3) > 0.5 ? 1 : -1) * (1.1 + hash(n, 4) * 0.7) }); }
  const towerCart = cart(kit, scene, 0x8a5a36); towerCart.visible = false;

  // ---------------- egg carts, masons, the boiled-egg cart ----------------
  const eggCarts = [];
  for (let n = 0; n < 3; n++) { const c = cart(kit, scene, [0x8a5a36, 0x9a6a40, 0x7d5232][n]); eggHeap(c, 46, [-0.6, 1.3, 0], [1.15, 0.6], 10 + n); c.rotation.y = Math.PI / 2; c.visible = false; eggCarts.push({ c, x: [203, 211, 219][n], zEnd: [56, 50, 58][n] }); }
  const hook = cart(kit, scene, 0x9a6a40); eggHeap(hook, 46, [-0.6, 1.3, 0], [1.15, 0.6], 31); hook.rotation.y = Math.PI / 2;
  const trough = new THREE.Group(); trough.position.set(214, 4, 38); scene.add(trough);
  kit.box(trough, [4, 0.9, 1.8], 0x6e5a44, [0, 0, 0]); kit.box(trough, [3.7, 0.1, 1.5], 0xb9b4aa, [0, 0.82, 0]);
  const masons = [];
  for (const [dx, dz] of [[-1.2, 1.5], [1.3, -1.5]]) { const p = kit.person(trough, [dx, 0, dz]); const pad = kit.rod(p, [0, 1.2, 0], [0, 1.2, dz > 0 ? -1.5 : 1.5], 0.06, 0x6e4a2c); masons.push({ p, pad, dx, dz }); }
  trough.visible = false;
  const TRG = V3(214, 4, 38), RIM = V3(216.1, 4.9, 38);
  const meringue = new THREE.Group(); meringue.position.set(TRG.x, 4.8, TRG.z); scene.add(meringue); meringue.visible = false;
  { const mm = kit.mat(0xfff8ec, { roughness: 0.7 });
    for (let i = 0; i < 6; i++) { const r = 1.55 * (1 - i * 0.15); const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mm); b.scale.y = 0.7; b.position.set(Math.sin(i * 1.7) * 0.18, i * 0.82, Math.cos(i * 1.7) * 0.18); b.castShadow = true; meringue.add(b); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.3, 10), mm); tip.position.set(0.15, 5.05, 0); tip.rotation.z = -0.35; meringue.add(tip); }
  const whisk = new THREE.Group(); scene.add(whisk); whisk.visible = false;
  kit.rod(whisk, [0, 0.35, 0], [0, 1.25, 0], 0.05, 0x8a5a36);
  for (let k = 0; k < 3; k++) { const lp = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 16), kit.mat(0xc9ccd1, { metalness: 0.6, roughness: 0.3 })); lp.scale.y = 1.7; lp.position.y = 0.2; lp.rotation.y = k * Math.PI / 3; whisk.add(lp); }
  const GC = V3(228, 4, 36);
  const boiled = cart(kit, scene, 0x8a5a36); eggHeap(boiled, 52, [-0.6, 1.3, 0], [1.15, 0.62], 77); boiled.rotation.y = Math.PI / 2; boiled.visible = false;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.6, 12), kit.mat(0x2a2a2c)); pot.position.set(0.55, 1.5, 0.45); boiled.add(pot);
  const steam = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), kit.mat(0xffffff, { transparent: true, opacity: 0.7, unique: true })); boiled.add(m); steam.push(m); }
  const villager = kit.person(scene, [0, 4, 0]); villager.visible = false;
  const mason = kit.person(scene, [GC.x + 1.6, 4, GC.z + 0.4]); mason.visible = false;
  // the egg that gets cracked (big enough to read)
  const egg = new THREE.Group(); scene.add(egg); egg.visible = false;
  const eggGeo = new THREE.SphereGeometry(0.24, 14, 10); eggGeo.scale(1, 1.3, 1);
  const eggWhole = new THREE.Mesh(eggGeo, kit.mat(0xf0e3cc)); egg.add(eggWhole);
  const shellGeo = new THREE.SphereGeometry(0.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); shellGeo.scale(1, 1.3, 1);
  const shellA = new THREE.Mesh(shellGeo, kit.mat(0xe6d3b3)), shellB = new THREE.Mesh(shellGeo, kit.mat(0xe6d3b3)); shellB.rotation.x = Math.PI; egg.add(shellA, shellB);
  const inner = new THREE.Group(); egg.add(inner);
  const white = new THREE.Mesh(eggGeo, kit.mat(0xfbfaf5)); white.scale.setScalar(0.93); inner.add(white);
  const yolk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16), kit.mat(0xf6b81f)); yolk.rotation.x = Math.PI / 2; yolk.position.z = 0.215; inner.add(yolk);
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;

  // ---------------- lab bench (2008 test) ----------------
  const LAB = V3(205, 4, -40);
  const lab = new THREE.Group(); lab.position.copy(LAB); scene.add(lab); lab.visible = false;
  kit.box(lab, [3.6, 0.12, 1.7], 0xf1ede6, [0, 1.0, 0]);
  for (const [dx, dz] of [[1.6, 0.7], [-1.6, 0.7], [1.6, -0.7], [-1.6, -0.7]]) kit.box(lab, [0.1, 1.0, 0.1], 0x7d848b, [dx, 0, dz]);
  const sample = kit.box(lab, [0.45, 0.32, 0.4], 0x9f988c, [-1.1, 1.12, 0.1]);
  const lens = new THREE.Group(); lab.add(lens);
  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 20), kit.mat(0x3a3f47)); lens.add(lensRing);
  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), kit.mat(0xbfe3f5, { transparent: true, opacity: 0.45 })); lens.add(lensGlass);
  kit.rod(lens, [0, -0.32, 0], [0, -0.85, 0], 0.05, 0x6e4a2c);
  const flask = new THREE.Group(); flask.position.set(-0.1, 1.06, -0.3); lab.add(flask);
  const fb = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 12), kit.mat(0x7fd1a0, { transparent: true, opacity: 0.85, emissive: 0x3fae70, emissiveIntensity: 0.4 })); fb.position.y = 0.3; flask.add(fb);
  kit.rod(flask, [0, 0.55, 0], [0, 0.95, 0], 0.1, 0xd9eef6);
  const bubbles = []; for (let n = 0; n < 6; n++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), kit.mat(0xe9fff2)); flask.add(b); bubbles.push(b); }
  const scaleG = new THREE.Group(); scaleG.position.set(1.0, 1.06, 0.1); lab.add(scaleG);
  kit.box(scaleG, [0.6, 0.06, 0.4], 0x3a3f47, [0, 0, 0]); kit.rod(scaleG, [0, 0, 0], [0, 1.0, 0], 0.04, 0x3a3f47);
  const beam = new THREE.Group(); beam.position.y = 1.0; scaleG.add(beam);
  kit.box(beam, [1.3, 0.05, 0.05], 0xc9a14a, [0, 0, 0], { center: true });
  const pans = [];
  for (const s of [-1, 1]) { const pg = new THREE.Group(); pg.position.x = s * 0.62; beam.add(pg); kit.rod(pg, [0, 0, 0], [0, -0.45, 0], 0.012, 0x333333); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.05, 12), kit.mat(0xc9a14a)); d.position.y = -0.47; pg.add(d); pans.push(pg); }
  const panEgg = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), kit.mat(0xf0e3cc)); panEgg.scale.y = 1.3; panEgg.position.y = -0.37; pans[0].add(panEgg);
  const scientist = kit.person(lab, [0.2, 0, -1.6], 1);

  // ---------------- 1890 logs ----------------
  const logs = [];
  for (let n = 0; n < 34; n++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6 + hash(n, 1) * 4, 7), kit.mat(0x6e4a2c)); m.rotation.z = Math.PI / 2; m.castShadow = true; scene.add(m); m.visible = false;
    const pier = [32.25, 64.5, 96.75, 0][n % 4];
    logs.push({ m, lane: pier + (hash(n, 2) - 0.5) * 7, z0: -50 - n * 2.5, v: 14 + hash(n, 3) * 4, stack: Math.floor(n / 4) });
  }

  // ---------------- labels ----------------
  const L = (txt, h, opt) => { const s = kit.label(scene, txt, [0, 0, 0], h, opt); s.visible = false; return s; };
  const lEgg = L('EGG GLUE?', 4.4), l1342 = L('1342', 10), lSand = L('SANDSTONE', 3.2), lWarn = L('!', 4.5, { color: '#ff4a2e', stroke: '#ffffff' });
  const lIce = L('ICE GUARD', 3.4), lTower = L('BRIDGE TOWER', 6), lEggs = L('EGGS?', 3.6), lLeg = L('LEGEND', 3.2);
  const l2008 = L('2008: EGG TRACES?', 1.0), lNone = L('OTHERS: NONE', 1.0), l1890 = L('1890', 9), l1892 = L('1892', 9), l516 = L('516 m', 9);
    const l16 = L('16 ARCHES', 6);
  const title = L('CHARLES BRIDGE', 16), sub = L('Prague · begun 1357', 8);
  const BB = s => { const b = kit.bubble(scene, s, [0, 0, 0], 1); b.visible = false; return b; };
  const bBreak = BB("Won't break!"), bMix = BB('Mixing!'), bDessert = BB('Dessert?!'), bNext = BB('Next?');

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, p) => { o.visible = a != null && t >= a && t < b; if (o.visible) { if (p) o.position.set(...p); pop(o, t, a); } };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wrap = (v, lo, hi) => lo + ((((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));

  // key word times
  const tW1342 = at(/1342/, T0(1)) ?? T0(1) + 2.6, tW16 = at(/^16/, T0(4)) ?? T0(4) + 2;
  const tW2008 = at(/2008/, T0(13)) ?? T0(13) + 0.2, tOthers = at(/others/i, T0(13)) ?? T0(13) + 3.2;
  const tW1890 = at(/1890/, T0(14)) ?? T0(14) + 1, tFall = at(/fall/i, T0(14)) ?? T0(14) + 4;
  const tW1892 = at(/1892/, T0(15)) ?? T0(15) + 0.8, tStat = at(/statues/i, T0(15)) ?? T0(15) + 2.6;
  const tW516 = at(/516|five/i, T0(16)) ?? T0(16) + 2;
  const tWhisks = at(/whisks/i, T0(12)) ?? T0(12) + 0.3, tMer = at(/meringue/i, T0(12)) ?? T0(12) + 1.6;
  const tBridgeStart = T0(4) + 0.1, bayStep = (D(4) - 0.9) / 13;
  const bayRise = i => tBridgeStart + Math.max(0, i - 3) * bayStep;
  const tNose = T0(7) + 0.5, tRel = T0(7) + 1.4;
  const collapseT = [tFall - 1.4, tFall - 0.9, tFall - 0.3];        // bays 8, 9, 10
  const rebuildT = [T0(15) + 0.2, T0(15) + 0.7, T0(15) + 1.2];

  // ---------------- timeline ----------------
  on(t => {
    const si = sIdx(t);
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    const sunAt = [[160, -200], [0, 0], [-60, 0], [0, 0], [xk, 0], [XP, 0], [XP, 0], [XP, 0], [TX, 0], [215, 45], [215, 45], [TRG.x, TRG.z], [TRG.x, TRG.z], [LAB.x, LAB.z], [48, 0], [48, 0], [0, 0], [100, 0], [230, 0]][si] || [0, 0];
    focusSun(sunAt[0], sunAt[1]);

    // water level: floods in S1 and S14
    const wl = 2.8 * prog(t, T0(1) + 0.2, 1.6) * (t < T0(2) ? 1 : 0) + 3.4 * prog(t, T0(14) + 0.1, 1.6) * (1 - prog(t, T0(15) + 0.5, 1.5)) * (t >= T0(14) ? 1 : 0);
    const floodOn = si === 1 || si === 14 || (si === 15 && t < T0(15) + 2);
    water.position.y = wl; ripTex.offset.y = (t * (floodOn ? 1.2 : 0.5)) % 1;
    foam.forEach((f, n) => { f.m.visible = floodOn; if (floodOn) f.m.position.set(f.x + Math.sin(t * 2 + n) * 2, wl + 0.08, wrap(f.z0 + t * 16, -90, 90)); });
    boats.forEach(b => { b.g.position.set(b.x, wl, wrap(b.z0 + b.v * t, -420, 420)); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.visible = !floodOn && si !== 6 && si !== 7; });

    // ice floes
    const floesOn = si === 0 || si === 2 || si === 3 || si === 6 || si === 7;
    floes.forEach(f => {
      f.m.visible = floesOn;
      if (!floesOn) return;
      let x = f.lane, z = wrap(f.z0 + f.v * t, -320, 320), y = wl + 0.15, tilt = 0;
      if (si === 6 || si === 7) {
        if (f.near) {
          const zA = -24 - f.k * 3.2 + f.v * (t - T0(6));
          const zs = -5.4 - f.r * 0.6 - (f.k % 5) * 1.6;
          z = t < tRel ? Math.min(zA, zs) : Math.min(zA, zs + f.v * 1.4 * (t - tRel));
          const jam = t < tRel && zA >= zs;
          if (jam) { y += (f.k % 3) * 0.35; tilt = 0.18 * ((f.k % 3) - 1); }
          if (t >= tNose) { const side = (f.lane - XP) >= 0 ? 1 : -1; const kk = smooth((z + 18) / 10); x = f.lane + side * Math.max(0, 6.8 + f.r * 0.5 - Math.abs(f.lane - XP)) * kk; }
        } else if (upNoses.some(nn => Math.abs(nn.x - f.lane) < 7)) { f.m.visible = false; }
      } else if (si === 0) { x = 118 + hash(f.k, 7) * 38; z = wrap(f.z0 * 0.7 + f.v * t, -440, -120); }
      else { x = -135 + hash(f.k, 8) * 150; }
      f.m.position.set(x, y, z); f.m.rotation.x = tilt;
    });

    // S1 Judith bridge
    judith.visible = si <= 1;
    jbays.forEach((g, i) => { const tc = T0(1) + 1.9 + Math.abs(i - 5.5) * 0.3; const k = i >= 3 && i <= 8 ? prog(t, tc, 1.3, ease.in) : 0; g.position.y = -12 * k; g.rotation.z = (i % 2 ? 1 : -1) * 0.35 * k; g.position.z = -4 * k; });
    jCart.position.x = -100 + 6 * t; jCart.userData.anim(t, true); jCart.visible = si === 0 || (si === 1 && t < T0(1) + 1.6);
    if (si === 1) jCart.position.x = -100 + 6 * T0(1) + 6 * (t - T0(1)) * 0.0;

    // S2-S3 wooden bridge
    wood.visible = si === 2 || si === 3;
    posts.forEach((p, n) => {
      const tp = T0(2) + 0.15 + n * 0.04; const k = prog(t, tp, 0.35, ease.back); p.g.scale.set(1, Math.max(0.01, k), 1);
      const inZone = p.x >= -105 && p.x <= -35; const tc = T0(3) + 1.6 + (p.x + 105) * 0.012;
      p.g.rotation.x = inZone ? 1.25 * prog(t, tc, 0.5, ease.in) : 0;
    });
    segs.forEach((s, n) => {
      const ts = T0(2) + 0.4 + n * 0.04; s.g.visible = t > ts; s.g.position.y = 5.5 + 6 * (1 - prog(t, ts, 0.3, ease.out));
      const inZone = s.x >= -110 && s.x <= -40; const tc = T0(3) + 1.8 + (s.x + 110) * 0.012; const k = inZone ? prog(t, tc, 0.6, ease.in) : 0;
      s.g.position.y -= k * (5.5 - wl + 0.2); s.g.rotation.z = (n % 2 ? 1 : -1) * 0.3 * k; s.g.position.z = 3 * k;
    });
    wCart.visible = (si === 2 && t > T0(2) + 1.2) || si === 3;
    if (wCart.visible) { wCart.position.set(-30 + 9 * (t - T0(2) - 1.2), 5.7, 0); wCart.rotation.y = 0; wCart.userData.anim(t, true); }

    // S4 onward: Charles Bridge rises
    bridge.visible = t >= tBridgeStart;
    bays.forEach(b => {
      let y = -16 * (1 - prog(t, bayRise(b.i), 0.55, ease.out)), rz = 0;
      const ci = b.i - 8;
      if (ci >= 0 && ci <= 2 && t >= T0(14)) {
        const kc = prog(t, collapseT[ci], 0.9, ease.in), kr = prog(t, rebuildT[ci], 0.9, ease.out);
        y = t < rebuildT[ci] ? -20 * kc : -20 * (1 - kr); rz = t < rebuildT[ci] ? (ci - 1 || 0.6) * 0.25 * kc : 0;
      }
      b.g.position.y = y; b.g.rotation.z = rz;
    });
    westT.visible = t >= bayRise(0); westT.position.y = -30 * (1 - prog(t, bayRise(0), 0.55, ease.out));
    // S5 bay K arch blocks drop in (both springings first, keystone last)
    kBlocks.forEach(kb => {
      const order = Math.min(kb.j, NV - 1 - kb.j), tb = T0(5) + 0.35 + order * 0.32 + (kb.j === 8 ? 0.25 : 0);
      const k = t < T0(5) ? 1 : prog(t, tb, 0.35, ease.in);
      kb.m.visible = t < T0(5) || t > tb;
      kb.m.position.copy(kb.rp.p); kb.m.position.y += 9 * (1 - k); kb.m.position.x *= 1 + 0.15 * (1 - k);
    });
    centring.visible = si === 5;
    upNoses.forEach(nn => { nn.m.scale.z = Math.max(0.01, t >= T0(7) ? prog(t, tNose, 0.8, ease.back) : 0.0); });
    // statues
    statues.forEach((g, n) => { const ts = tStat + n * 0.05; g.visible = t > ts; if (g.visible) g.scale.setScalar(Math.max(0.01, prog(t, ts, 0.4, ease.back))); });
    // tower rises in S8
    tower.visible = t >= T0(8);
    tower.scale.y = Math.max(0.01, prog(t, T0(8) + 0.15, 1.3, ease.out));
    // deck crowd
    const crowdOn = si === 8 || si >= 16;
    deckCrowd.forEach((c, n) => { c.p.visible = crowdOn; if (crowdOn) { c.p.position.set(wrap(c.x0 + c.v * t, -250, 255), DECK + Math.abs(Math.sin(t * 8 + n)) * 0.08, c.z); } });
    towerCart.visible = si === 8;
    if (towerCart.visible) { towerCart.position.set(222 + 8 * (t - T0(8)), DECK, -1.6); towerCart.userData.anim(t, true); }

    // S0 hook cart (egg glue)
    hook.visible = si === 0; hook.position.set(170, 4, -150 + 5 * t); hook.rotation.y = -Math.PI / 2; hook.userData.anim(t, true);

    // S9-S10 egg carts converge, masons mix
    const stOn = si >= 9 && si <= 12;
    trough.visible = stOn;
    masons.forEach((m, n) => { m.p.rotation.y = Math.sin(t * 5 + n * 2) * 0.5; m.p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    eggCarts.forEach((e, n) => {
      e.c.visible = stOn;
      const ta = T0(9) + 0.2 + n * 0.6, k = prog(t, ta, 2.2, ease.out);
      e.c.position.set(e.x, 4, lerp(e.zEnd + 60, e.zEnd, k)); e.c.userData.anim(t, k < 0.98);
    });
    // boiled cart: rolls in during S10, parked for the gag
    boiled.visible = si === 10;
    { const k = si === 10 ? prog(t, T0(10) + 0.1, 2.4, ease.out) : 1; boiled.position.set(GC.x, 4, lerp(GC.z + 34, GC.z, k)); boiled.userData.anim(t, k < 0.98); }
    steam.forEach((m, n) => { const u = ((t * 0.6 + n / 8) % 1); m.position.set(0.55 + Math.sin(n * 2 + t) * 0.2, 1.8 + u * 2.4, 0.45 + Math.cos(n * 3) * 0.2); m.scale.setScalar(0.5 + u * 1.4); m.material.opacity = 0.75 * (1 - u); });
    villager.visible = si === 10; if (villager.visible) { villager.position.set(GC.x + 1.6, 4 + Math.abs(Math.sin(t * 8)) * 0.08, boiled.position.z - 1.2); }

    // S11-S12 Gus gag: whisks the egg mortar into a towering meringue
    gus.visible = si === 11 || si === 12 || si === 18;
    meringue.visible = whisk.visible = si === 11 || si === 12;
    const tPuff = tWhisks + 0.15;
    if (si === 11 || si === 12) {
      gus.scale.setScalar(0.9);
      const k = prog(t, T0(11) + 0.1, 1.1, ease.out);
      const push = si === 12 ? prog(t, tPuff + 0.2, 0.7, ease.out) : 0;
      const hop = Math.sin(push * Math.PI) * 1.3;
      gus.position.set(RIM.x + lerp(-5, 0, k) + 1.1 * push, RIM.y + lerp(6, 0, k) - 0.9 * push + hop, RIM.z + lerp(4, 0, k));
      gus.rotation.set(0, Math.PI + 0.5 + Math.sin(t * 11) * 0.06 * (k > 0.98 && push < 0.01 ? 1 : 0), 0);
      gus.userData.flap(t, k < 0.98 || (push > 0.01 && push < 0.95));
      if (k > 0.98 && push < 0.01) gus.position.y += Math.abs(Math.sin(t * 22)) * 0.06;   // whisking jiggle
      if (si === 12) { const look = prog(t, tPuff + 0.9, 0.4, ease.back); gus.rotation.z = 0.45 * look; }
      // whisk: spins in the trough, then gets stuck in the meringue
      const stuck = si === 12 ? prog(t, tPuff, 0.6) : 0;
      whisk.position.set(lerp(RIM.x - 1.05, TRG.x + 0.9, stuck), lerp(4.75 + Math.sin(t * 18) * 0.08, 6.4, stuck), lerp(RIM.z, TRG.z + 0.6, stuck));
      whisk.rotation.set(lerp(0.35, 1.1, stuck), t * 26 * (1 - stuck), lerp(0, 0.5, stuck));
      // foam: froth while whisking, then puffs up past the masons
      const froth = 0.06 + 0.06 * prog(t, T0(11) + 1.2, 2);
      const grow = si === 12 ? prog(t, tPuff, 1.1, ease.back) : 0;
      const sy = lerp(froth, 1, grow), sxz = lerp(0.85, 1, grow);
      meringue.scale.set(sxz * (1 + Math.sin(t * 9) * 0.03 * grow), Math.max(0.02, sy), sxz);
      meringue.rotation.y = 1.2 * grow + Math.sin(t * 3) * 0.08;
    }
    masons.forEach((m, n) => { if (si === 12) { const lean = prog(t, tPuff + 0.1, 0.5, ease.back); m.p.rotation.x = (n ? 1 : -1) * 0.45 * lean; } else m.p.rotation.x = 0; });
    show(bMix, t, T0(11) + 1.5, T0(12), [RIM.x + 0.2, RIM.y + 1.6, RIM.z]);
    show(bDessert, t, tPuff + 1.0, T0(13), [TRG.x - 2.6, 6.3, TRG.z + 1.6]);

    // S13 lab
    lab.visible = si === 13;
    if (si === 13) {
      const u = t - T0(13);
      lens.position.set(-1.1 + Math.sin(u * 2.2) * 0.25, 1.75 + Math.sin(u * 3) * 0.08, 0.1 + Math.cos(u * 2.2) * 0.2); lens.rotation.set(-0.9, 0, 0);
      bubbles.forEach((b, n) => { const v = (u * 0.9 + n / 6) % 1; b.position.set(Math.sin(n * 2) * 0.12, 0.1 + v * 0.8, Math.cos(n * 3) * 0.1); });
      const tip = t < tOthers ? 0.32 * prog(t, tW2008 + 0.2, 0.6, ease.back) : 0.32 - 0.64 * prog(t, tOthers, 0.7, ease.back);
      beam.rotation.z = tip + Math.sin(u * 6) * 0.03; pans.forEach(p => (p.rotation.z = -beam.rotation.z));
      scientist.rotation.y = Math.sin(u * 2) * 0.4;
    }
    // S14 logs
    logs.forEach(l => {
      const onL = si === 14 || (si === 15 && t < T0(15) + 1.5);
      l.m.visible = onL; if (!onL) return;
      const zA = l.z0 + l.v * (t - T0(14)), zs = -12.3 - l.stack * 0.8;
      const ci = [1, 2, 3, 0][logs.indexOf(l) % 4];
      const released = ci >= 1 && t > collapseT[Math.min(ci, 2)];
      const z = released ? zA : Math.min(zA, zs);
      l.m.position.set(l.lane, wl + 0.3 + (zA > zs && !released ? (l.stack % 3) * 0.35 : 0), z); l.m.rotation.y = 0.3 * Math.sin(l.z0);
    });

    // ---------------- labels / bubbles ----------------
    show(lEgg, t, T0(0) + 1.6, T0(1), [hook.position.x, 13, hook.position.z]);
    if (lEgg.visible) lEgg.scale.multiplyScalar(clamp(camera.position.distanceTo(lEgg.position) / 40, 0.6, 1.8));
    show(l1342, t, tW1342 - 0.1, T0(2), [0, 20, 0]);
    show(l16, t, tW16, T0(5), [lerp(-5, 45, clamp((t - T0(4)) / D(4))), 24, 0]);
    show(lSand, t, T0(5) + 0.6, T0(6), [xk, 21, 5]);
    show(lWarn, t, T0(6) + 1.4, T0(7), [XP, 9.5, -9]);
    show(lIce, t, tNose + 0.3, T0(8), [XP, 10.5, -12]);
    show(lTower, t, T0(8) + 1.2, T0(9), [TX, DECK + 66, 0]);
    show(lEggs, t, T0(9) + 1.2, T0(10), [212, 17, 46]);
    show(lLeg, t, T0(10) + 0.8, T0(11), [GC.x - 2, 12.5, 56]);
    show(bBreak, t, T0(10) + 2.3, T0(11), [villager.position.x + 0.3, 6.4, villager.position.z]);
    show(l2008, t, tW2008, tOthers, [LAB.x, LAB.y + 4.0, LAB.z]);
    show(lNone, t, tOthers + 0.1, T0(14), [LAB.x, LAB.y + 4.0, LAB.z]);
    show(l1890, t, tW1890, T0(15), [60, 26, 0]);
    show(l1892, t, tW1892, T0(16), [48, 36, 0]);
    show(l516, t, tW516, T0(17), [camera.position.x + 75, 30, 0]);
    show(title, t, T0(17) + 0.6, T0(18), [205, 84, 0]);
    show(sub, t, T0(17) + 1.1, T0(18), [205, 62, 0]);
  });

  // ---------------- final Gus (S18) ----------------
  const GX = 236, GY = DECK + 1.28, GZ = WD / 2 - 0.25;
  on(t => {
    if (sIdx(t) !== 18) { bNext.visible = false; return; }
    const u = t - T0(18);
    gus.scale.setScalar(1.15);
    const land = prog(t, T0(18), 0.45, ease.out);
    gus.position.set(GX, GY + 1.2 * (1 - land), GZ);
    const a = 1.2 - 1.2 * clamp(u / D(18));
    gus.rotation.set(0, Math.atan2(-Math.cos(a + 0.75), Math.sin(a + 0.75)) + Math.sin(u * 2.4) * 0.1, 0);
    gus.userData.flap(t, u < 0.45 || (u > 0.9 && u < 1.4) || (u > 1.8 && u < 2.3) || (u > 2.7 && u < 3.4)); gus.position.y += Math.abs(Math.sin(u * 5)) * 0.2 * (u > 0.45 ? 1 : 0);
    const rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    bNext.visible = u > 0.5; if (bNext.visible) { bNext.position.set(GX, GY + 0.5, GZ).addScaledVector(rt, 1.9); pop(bNext, t, T0(18) + 0.5); }
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  { const f0 = dir.follow;   // gentle hand-held sway scaled by distance to the subject
    dir.follow = (t0, fn, fov, amp = 0.02) => f0(t0, (t, u) => { const r = fn(t, u), [x, y, z] = r.pos, [a, b, c] = r.look;
      const d = Math.hypot(x - a, y - b, z - c) * amp; return { pos: [x + Math.sin(t * 2.3) * d, y + Math.sin(t * 3.1 + 1) * d * 0.5, z + Math.cos(t * 1.9) * d], look: r.look }; }, fov); }
  const V = (x, y, z) => [x, y, z];
  // S0 hook: skim low along the embankment wall past floes, trees and the egg cart
  dir.follow(0, (t, u) => { const z = -420 + 280 * (0.75 * u + 0.25 * ease.out(u)), k = smooth((u - 0.5) / 0.5); return { pos: V(lerp(154, 150, k), 1.9 + 4.5 * k, z), look: V(lerp(158, 172, k), lerp(-2.5, 7, k), z + lerp(16, 20, k)) }; }, 58);
  // S1 Judith bridge and the 1342 flood
  dir.follow(T0(1), (t, u) => ({ pos: V(lerp(18, 2, u), lerp(3.4, 2.8, u), lerp(15, 11, u)), look: V(lerp(-4, -14, u), 4.2, 0) }));
  // S2-S3 wooden bridge, then the ice
  dir.follow(T0(2), (t, u) => ({ pos: V(lerp(-40, -60, u), lerp(8, 6, u), lerp(-24, -15, u)), look: V(lerp(-70, -80, u), 3, 0) }));
  // S4 tracking shot as the sixteen arches rise
  dir.follow(T0(4), (t, u) => { return { pos: V(lerp(-78, -24, u), lerp(9, 13, u), lerp(24, 21, u)), look: V(lerp(10, 90, u), 5, 0) }; });
  // S5 close on one arch: blocks drop in
  dir.follow(T0(5), (t, u) => ({ pos: V(xk + lerp(24, 6, u), lerp(4.5, 7.5, u), lerp(36, 24, u)), look: V(xk + lerp(4, 0, u), 7, 5) }));
  // S6-S7 the pier at the waterline, upstream side
  dir.follow(T0(6), (t, u) => ({ pos: V(XP + lerp(34, 10, u), lerp(8.5, 5, u), lerp(-46, -22, u)), look: V(XP, 1.2, -9) }));
  // S8 the bridge tower rises: walk along the deck toward the gate, tilt up
  dir.follow(T0(8), (t, u) => ({ pos: V(lerp(196, 228, u), lerp(15.5, 19, u), lerp(17, 11, u)), look: V(TX, lerp(28, 46, u), 0) }));
  // S9-S10 egg carts and the mortar trough
  dir.follow(T0(9), (t, u) => ({ pos: V(lerp(190, 208, u), lerp(9, 6.5, u), lerp(84, 64, u)), look: V(211, 4.2, lerp(58, 50, u)) }));
  dir.follow(T0(10), (t, u) => { const cz = lerp(GC.z + 34, GC.z, prog(t, T0(10) + 0.1, 2.4, ease.out)); return { pos: V(lerp(220, 223, u), lerp(6.2, 5.6, u), cz - lerp(9, 6, u)), look: V(228, 4.8, cz + 1) }; });
  // S11-S12 Gus on the egg heap
  dir.follow(T0(11), (t, u) => { const g = prog(t, tWhisks, 1.4), a = lerp(0.95, 0.05, u), r = lerp(6.6, 7.8, g); return { pos: V(TRG.x + 0.9 + Math.sin(a) * r, lerp(6.4, 6.0, u) + 0.8 * g, TRG.z + Math.cos(a) * r), look: V(TRG.x + 1.0 + 0.4 * g, lerp(5.6, 7.3, g), TRG.z) }; });
  // S13 the lab bench
  dir.follow(T0(13), (t, u) => { const a = lerp(-1.1, 0.9, u), r = lerp(7.5, 5.8, u); return { pos: V(LAB.x + Math.sin(a) * r, LAB.y + 2.6, LAB.z - Math.cos(a) * r), look: V(LAB.x, LAB.y + 1.9, LAB.z) }; });
  // S14 the 1890 flood
  dir.follow(T0(14), (t, u) => ({ pos: V(lerp(38, 62, u), lerp(24, 17, u), lerp(-62, -42, u)), look: V(60, 2, -6) }));
  // S15 rebuilt arches + statues
  dir.follow(T0(15), (t, u) => ({ pos: V(lerp(-6, 74, u), lerp(17, 21, u), lerp(60, 44, u)), look: V(lerp(36, 60, u), 11, 0) }));
  // S16 fly along the deck over the walkers
  dir.follow(T0(16), (t, u) => { const x = lerp(-200, 60, u); return { pos: V(x, 16, 1.0), look: V(x + 45, 14.5, 0) }; });
  // S17 golden hero rise
  dir.follow(T0(17), (t, u) => ({ pos: V(lerp(40, 70, u), lerp(10, 34, u), lerp(80, 66, u)), look: V(lerp(170, 190, u), lerp(10, 18, u), 0) }));
  // S18 Gus on the parapet: arc in toward him
  dir.follow(T0(18), (t, u) => { const a = 1.2 - 1.2 * u, d = 7.0 - 1.4 * u; return { pos: V(GX + Math.sin(a) * d, GY + 4.0 - 0.3 * u, GZ + Math.cos(a) * d), look: V(GX, GY + 2.4 - 0.15 * u, GZ) }; }, 50, 0.035);

  const tPuffP = tWhisks + 0.25;
  const PU = [T0(0) + 2.2, tW1342, T0(3), tW16, T0(6), T0(7) + 0.5, T0(8) + 1.2, T0(11) + 1.5, tPuffP, tMer, tW2008, tOthers, tW1890, tFall, tW1892, tW516, T0(17) + 0.6];
  dir.punch(PU.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 1.2, tW1342, bayRise(15) + 0.9, T0(5) + 0.6, tNose + 0.3, T0(8) + 1.2, T0(9) + 1.2, T0(10) + 2.3, T0(11) + 1.5, tWhisks + 1.15, tW2008, tOthers, tW1890, tW1892, tW516, T0(17) + 0.6, T0(18) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.6, type: 'thud' }, { t: T0(6) + 1.0, type: 'thud' }, { t: tFall - 0.5, type: 'thud' }, { t: tFall, type: 'thud' }, { t: tWhisks + 0.15, type: 'thud' }, { t: tMer, type: 'ding' }, { t: T0(5) + 0.35 + 8 * 0.32 + 0.6, type: 'ding' });
  for (let i = 0; i < NB; i += 3) sfx.push({ t: bayRise(i) + 0.4, type: 'thud' });

  // camera clearance checks for the close shots
  scene.updateMatrixWorld(true);
  const occ = []; bridge.traverse(o => o.isMesh && occ.push(o));
  if (!kit.isClear(occ, [GX + Math.sin(1.2) * 7.0, GY + 4.0, GZ + Math.cos(1.2) * 7.0], [GX, GY + 0.6, GZ], 0.5)) console.error('charles: final Gus shot blocked');
  if (!kit.isClear(occ, [xk + 24, 4.5, 36], [xk, 7, 5.6], 0.5)) console.error('charles: S5 arch shot blocked');

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

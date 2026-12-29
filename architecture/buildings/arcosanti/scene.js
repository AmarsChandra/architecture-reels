// Arcosanti — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, fold, unfold, patternTexture, apse, vault, saguaro, tumbleweed } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = a => new THREE.Vector3(...a);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 420; scene.fog.far = 1500;
  const solids = [];   // meshes the camera must never pass through (checked at build time)

  // ---------------- terrain: mesa top (y=0) for z<30, slope down to the valley (y=-22) at z>80 ----------------
  const MESA = 30, FOOT = 80, VAL = -22;
  const terrainY = (x, z) => {
    let y = z <= MESA ? 0 : z >= FOOT ? VAL : VAL * (z - MESA) / (FOOT - MESA);
    const r = Math.hypot(x, z - 100);
    if (r > 520) y += Math.min(90, (r - 520) * 0.16) * (0.6 + 0.4 * Math.sin(x * 0.012 + z * 0.009));
    return y;
  };
  {
    const geo = new THREE.PlaneGeometry(3200, 3200, 320, 320); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, cols = [], c = new THREE.Color(), rr = rng(4);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = terrainY(x, z); p.setY(i, y);
      c.setHex(y < VAL + 0.5 ? 0xc9b083 : z > MESA && z < FOOT ? 0xb8916a : 0xd8bf94).multiplyScalar(0.93 + rr() * 0.1);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const c2 = document.createElement('canvas'); c2.width = c2.height = 256; const g2 = c2.getContext('2d'), rn = rng(77);
    g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 150 + Math.floor(rn() * 105); g2.fillStyle = `rgb(${v},${Math.floor(v * 0.95)},${Math.floor(v * 0.88)})`; const r = 1 + rn() * 4; g2.fillRect(rn() * 256, rn() * 256, r, r); }
    const gt = new THREE.CanvasTexture(c2); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(400, 400); gt.anisotropy = 4;
    const ground = new THREE.Mesh(geo.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, map: gt, roughness: 1, flatShading: true }));
    ground.receiveShadow = true; scene.add(ground); solids.push(ground);
  }
  // river with cottonwoods in the valley
  const RZ = 160;
  kit.water(scene, [3200, 14], [0, VAL + 0.15, RZ]);
  const r0 = rng(11);
  for (let n = 0; n < 120; n++) { const x = -500 + n * 8.3 + r0() * 4; if (Math.abs(x) < 7) continue; const tr = kit.tree(scene, [x, VAL, RZ + (n % 2 ? 10 : -10) + r0() * 3], 1.6 + r0() * 0.9); tr.children[1].material = kit.mat(0x7fa457); }
  // scrub + rocks (instanced), denser along the hook corridor
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color(), rs = rng(21);
    const pts = [];
    for (let i = 0; i < 6200; i++) {
      let x, z;
      if (i < 1400) { x = (rs() - 0.5) * 70; z = 90 + rs() * 260; if (Math.abs(x) < 2.5) continue; }
      else if (i < 2800) { x = (rs() - 0.5) * 900; z = -450 + rs() * 850; }
      else { x = (rs() - 0.5) * 300; z = -160 + rs() * 260; }
      if (Math.abs(x) < 85 && z > -60 && z < 31) continue;     // town
      if (Math.abs(z - RZ) < 8) continue;
      pts.push([x, z, rs()]);
    }
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 0), kit.mat(0xffffff, { roughness: 1 }), pts.length);
    pts.forEach(([x, z, r], i) => { const s = 0.5 + r * 1.1; m4.compose(pos.set(x, terrainY(x, z) + 0.3 * s, z), q.setFromAxisAngle(V([0, 1, 0]), r * 6), sc.set(s, s * 0.7, s)); im.setMatrixAt(i, m4); col.setHex(r > 0.6 ? 0x8a9a5b : r > 0.3 ? 0x9fa36a : 0x7d8c55); im.setColorAt(i, col); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
    const rk = []; for (let i = 0; i < 500; i++) { const x = (rs() - 0.5) * 500, z = -300 + rs() * 620; if ((Math.abs(x) < 85 && z > -60 && z < 31) || (Math.abs(x) < 3 && z > 80)) continue; rk.push([x, z, rs()]); }
    const rm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.9, 0), kit.mat(0xa07a5a, { roughness: 1 }), rk.length);
    rk.forEach(([x, z, r], i) => { const s = 0.4 + r * 1.4; m4.compose(pos.set(x, terrainY(x, z) + 0.2 * s, z), q.setFromEuler(new THREE.Euler(r * 3, r * 5, 0)), sc.set(s, s * 0.6, s)); rm.setMatrixAt(i, m4); });
    rm.castShadow = true; scene.add(rm);
  }
  const rsg = rng(31);
  for (let n = 0; n < 150; n++) {
    let x, z;
    if (n < 70) { x = (rsg() > 0.5 ? 1 : -1) * (4.5 + rsg() * 26); z = 95 + n * 3.4 + rsg() * 3; if (Math.abs(z - RZ) < 12) continue; }
    else { x = (rsg() - 0.5) * 600; z = -400 + rsg() * 700; if ((Math.abs(x) < 95 && z > -70 && z < 31) || (Math.abs(x) < 6 && z > 30)) continue; }
    saguaro(kit, scene, [x, terrainY(x, z), z], 5 + rsg() * 5, n + 1);
  }
  // far mesas
  for (let n = 0; n < 12; n++) {
    const a = n / 12 * Math.PI * 2, r = 900 + (n % 3) * 120, h = 60 + (n * 37) % 70;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(160 + (n * 23) % 80, 230, h, 7), kit.mat(0xb58a66, { roughness: 1 }));
    m.position.set(Math.sin(a) * r, h / 2 - 10, 100 + Math.cos(a) * r); scene.add(m);
  }

  // ---------------- the naive sprawl ----------------
  const houses = [], roads = new THREE.Group(); scene.add(roads);
  const inTown = (x, z) => Math.abs(x) < 95 && z > -70 && z < 31;
  const roofGeo = new THREE.ConeGeometry(6.2, 2.6, 4);
  for (let x = -300; x <= 300; x += 30) for (let z = -330; z <= 15; z += 30) {
    if (inTown(x, z) || (x > 60 && x < 130 && z < -20)) continue;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [9, 3.6, 8], [0xf1e6d2, 0xe9d8bd, 0xf5efe6][(x / 30 + z / 30) & 1 ? 0 : 2], [0, 0, 0]);
    const rf = new THREE.Mesh(roofGeo, kit.mat([0xb4644a, 0x9a5a48, 0xc47a52][Math.abs(x / 30) % 3])); rf.rotation.y = Math.PI / 4; rf.position.y = 4.9; rf.castShadow = true; g.add(rf);
    kit.box(g, [3, 0.15, 6], 0x55595e, [5.6, 0, 4]);
    houses.push({ g, home: V([x, 0, z]), d: Math.hypot(x, z + 40), tgt: V([0, 0, 0]) });
  }
  const rt = rng(5);
  houses.forEach(h => { h.tgt.set((rt() - 0.5) * 50, 0, -30 + rt() * 36); h.g.visible = false; });
  for (let z = -315; z <= 30; z += 30) kit.box(roads, [640, 0.08, 6], 0x5a5d61, [0, 0.02, z]);
  for (let x = -285; x <= 300; x += 60) kit.box(roads, [6, 0.08, 360], 0x5a5d61, [x, 0.03, -150]);
  roads.visible = false;
  const sprawlCars = [];
  for (let n = 0; n < 30; n++) { const lane = -315 + (n % 11) * 30; sprawlCars.push({ c: kit.car(scene, [0, 0.05, lane + (n % 2 ? 1.5 : -1.5)], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x3a3f47][n % 6], n % 2 ? Math.PI : 0), x0: n * 41, v: (n % 2 ? -1 : 1) * (9 + (n % 4) * 2) }); }
  sprawlCars.forEach(o => (o.c.visible = false));
  const bubMilk = kit.bubble(scene, 'Just milk?', [-42, 2.6, -193.5], 2.6); bubMilk.visible = false;
  const milkCar = kit.car(scene, [-42, 0.05, -193.5], 0xe86a5c, 0); milkCar.visible = false;

  // ---------------- the town ----------------
  const tex = patternTexture(7);
  const town = new THREE.Group(); scene.add(town);
  const parts = [];      // {o, d} grow in S3
  const CONC = 0xcdbca2, CONC2 = 0xc2ae92;
  const winGeo = new THREE.CircleGeometry(1, 14), winMat = kit.mat(0x3a332d, { roughness: 0.4 });
  function block(x, z, w, h, d, rows = 2, col = CONC) {
    const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
    const b = kit.box(g, [w, h, d], col, [0, 0, 0]); solids.push(b);
    kit.box(g, [w + 0.6, 0.5, d + 0.6], 0xb9a689, [0, h, 0]);
    for (let r = 0; r < rows; r++) for (let k = 0; k < Math.floor(w / 4); k++) {
      const wn = new THREE.Mesh(winGeo, winMat); wn.scale.setScalar(0.9 + (r === 0 ? 0.3 : 0)); wn.position.set(-w / 2 + 2 + k * 4, 2.2 + r * 3.6, d / 2 + 0.03); g.add(wn);
    }
    parts.push({ o: g, d: Math.hypot(x, z) });
    return g;
  }
  block(-30, -26, 22, 10, 10, 2);
  block(-6, -30, 16, 19, 12, 4, CONC2);
  { const big = new THREE.Mesh(new THREE.CircleGeometry(4, 24), kit.mat(0x2e3a44, { roughness: 0.3 })); big.position.set(-6, 11, -23.9); town.add(big); parts.push({ o: big, d: 30 }); }
  block(14, -28, 20, 13, 10, 3);
  block(34, -22, 14, 8, 12, 2, CONC2);
  block(-48, -14, 12, 7, 18, 1);
  block(50, -6, 12, 6, 14, 1);
  // terraces stepping down toward the mesa edge
  for (let k = 0; k < 3; k++) { const t = kit.box(town, [40 - k * 8, 2.5 + k * 0.01, 4], 0xbfa988, [-28 + k * 2, 0, -18 + k * 4]); parts.push({ o: t, d: 20 }); }
  // the Vaults: two quarter-cylinders facing each other
  const vaultA = vault(kit, town, 8, 22, 1, tex); vaultA.position.set(-3, 0, -7);
  const vaultB = vault(kit, town, 8, 22, -1, tex); vaultB.position.set(3, 0, -7);
  parts.push({ o: vaultA, d: 8 }, { o: vaultB, d: 8 });
  solids.push(vaultA.children[0], vaultB.children[0]);
  // paving + cypresses
  {
    const cells = [], m4 = new THREE.Matrix4(), col = new THREE.Color(), rc = rng(9);
    for (let x = -75; x <= 75; x += 2.5) for (let z = 8.75; z <= 29.5; z += 2.5) cells.push([x, z]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 2.4), kit.mat(0xffffff, { roughness: 1 }), cells.length);
    cells.forEach(([x, z], i) => { m4.makeTranslation(x, 0.06, z); im.setMatrixAt(i, m4); col.setHex(((Math.round(x / 2.5) + Math.round(z / 2.5)) & 1) ? 0xc9b08c : 0xdcc9a8).multiplyScalar(0.93 + rc() * 0.1); im.setColorAt(i, col); });
    im.receiveShadow = true; scene.add(im);
  }
  const cyp = [];
  for (const [x, z] of [[-40, 4], [-37, 8], [36, 4], [32, -12], [-14, -14], [11, -15], [62, 6], [-58, 2], [58, -18], [-62, -22], [6, 4.5], [-7, 4.5]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
    kit.rod(g, [0, 0, 0], [0, 1.2, 0], 0.25, 0x6b4f35, { shadow: true });
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.2, 9, 7), kit.mat(0x4f6b3a)); c.position.y = 5.5; c.castShadow = true; g.add(c); cyp.push(c);
    parts.push({ o: g, d: Math.hypot(x, z) + 10 });
  }
  // greenhouses stepping down the south slope
  const glassMat = kit.mat(0x9fd0e0, { unique: true, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.1, emissive: 0xffb070, emissiveIntensity: 0 });
  glassMat.depthWrite = false;
  const greenhouses = [];
  for (let k = 0; k < 4; k++) {
    const z = 36 + k * 11, y = terrainY(0, z + 4);
    const g = new THREE.Group(); g.position.set(-6, y, z); town.add(g);
    const w = 46 - k * 6;
    const gl = kit.box(g, [w, 4, 8], 0, [0, 0, 0], { material: glassMat }); gl.castShadow = false; solids.push(gl);
    kit.box(g, [w + 0.4, 0.6, 9], 0xbfa988, [0, -0.6, 0]);
    for (let x = -w / 2; x <= w / 2; x += 3) kit.rod(g, [x, 0, 4], [x, 4, 4], 0.08, 0x6b6f75);
    for (let x = -w / 2 + 2; x < w / 2; x += 2.5) { const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 0), kit.mat(0x5f9a45)); pl.position.set(x, 0.7, (x * 7) % 3 - 1); g.add(pl); }
    greenhouses.push(g); parts.push({ o: g, d: 40 + k * 6 });
  }
  // warm-air puffs
  const puffMat = kit.mat(0xffa860, { unique: true, transparent: true, opacity: 0.0, emissive: 0xff8a3d, emissiveIntensity: 0.6 }); puffMat.depthWrite = false;
  const puffs = []; for (let n = 0; n < 26; n++) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), puffMat); p.visible = false; scene.add(p); puffs.push(p); }

  // the two big apses (rise in S5) and the earth-cast one (S8-S10)
  const A1 = V([-22, 0, 8]), A2 = V([22, 0, 10]), A3 = V([46, 0, 16]);
  const ap1 = apse(kit, scene, 8.5, { tex }); ap1.position.copy(A1);
  const ap2 = apse(kit, scene, 7.5, { tex }); ap2.position.copy(A2);
  const ap3 = apse(kit, scene, 6, { tex }); ap3.position.copy(A3);
  solids.push(ap1.userData.outer, ap2.userData.outer, ap3.userData.outer);
  // workshop furniture inside the apses
  for (const [c, n] of [[A1, 5], [A2, 4]]) for (let k = 0; k < n; k++) kit.box(scene, [1.6, 0.9, 0.9], 0x8a6a4a, [c.x - 4 + k * 2, 0, c.z - 3.5 + (k % 2)]);
  const artisans = [];
  for (let k = 0; k < 6; k++) artisans.push(kit.person(scene, [A1.x - 5 + k * 2, 0, A1.z - 2.2 + (k % 2) * 0.6]));
  // wind bells under the foundry apse
  const bells = [];
  {
    const bronze = kit.mat(0xb07a3a, { metalness: 0.5, roughness: 0.4 }), cer = kit.mat(0xd8b48c), str = kit.mat(0x3a3a3a);
    const bellGeo = new THREE.CylinderGeometry(0.14, 0.32, 0.6, 10), capGeo = new THREE.SphereGeometry(0.14, 8, 6);
    for (const dz of [-1.2, -2.6, -4.0]) {
      const y = 4.0, half = Math.sqrt(Math.max(0, (7.1) ** 2 - y * y - dz * dz)) - 0.4;
      kit.rod(scene, [A2.x - half, y, A2.z + dz], [A2.x + half, y, A2.z + dz], 0.06, 0x5a4632);
      for (let x = -half + 0.5; x < half - 0.3; x += 0.75) {
        const g = new THREE.Group(); g.position.set(A2.x + x, y, A2.z + dz); scene.add(g);
        const len = 0.8 + ((x * 13 + dz * 7) % 1 + 1) % 1 * 0.9;
        const s = kit.rod(g, [0, 0, 0], [0, -len, 0], 0.012, 0, { material: str });
        const b = new THREE.Mesh(bellGeo, (Math.round(x / 0.75) & 1) ? bronze : cer); b.position.y = -len - 0.3; b.castShadow = true; g.add(b);
        const c = new THREE.Mesh(capGeo, b.material); c.position.y = -len; g.add(c);
        bells.push({ g, ph: x * 3 + dz });
      }
    }
  }
  // formwork (S8), silt mound + pour bands (S9-S10)
  const form = new THREE.Group(); form.position.copy(A3); scene.add(form);
  const formParts = [];
  { const wood = kit.mat(0xa77b4f);
    for (let k = 0; k <= 8; k++) { const ph = Math.PI + k / 8 * Math.PI; let prev = null;
      for (let j = 0; j <= 6; j++) { const th = j / 6 * Math.PI / 2, R = 6.05; const p = [-R * Math.cos(ph) * Math.sin(th), R * Math.cos(th), R * Math.sin(ph) * Math.sin(th)];
        if (prev) formParts.push(kit.rod(form, prev, p, 0.09, 0, { material: wood })); prev = p; } }
    for (let x = -5; x <= 5; x += 1.25) for (let z = -5; z <= -0.5; z += 1.25) { const h2 = 36 - x * x - z * z; if (h2 < 1) continue; formParts.push(kit.rod(form, [x, 0, z], [x, Math.sqrt(h2) - 0.1, z], 0.07, 0, { material: wood })); }
  }
  form.visible = false;
  const mound = new THREE.Group(); mound.position.copy(A3); scene.add(mound);
  { const sm = kit.mat(0x9a7652, { roughness: 1 });
    const q = new THREE.Mesh(new THREE.SphereGeometry(5.65, 24, 10, Math.PI, Math.PI, 0, Math.PI / 2), sm); q.castShadow = true; mound.add(q);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(5.65, 24, 0, Math.PI), sm); mound.add(cap); }
  mound.visible = false;
  const bands = [];
  for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(6.02, 28, 2, Math.PI, Math.PI, j / 6 * Math.PI / 2, Math.PI / 12 + 0.01), kit.mat(0xd6c7ae)); m.material.side = THREE.DoubleSide; m.castShadow = true; m.position.copy(A3); scene.add(m); bands.push(m); m.visible = false; }
  const barrows = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.0, 0.45, 0.7], 0x2f6fd6, [0.3, 0.35, 0]); const dirt = kit.box(g, [0.8, 0.3, 0.55], 0x9a7652, [0.3, 0.75, 0]);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), kit.mat(0x222222)); wh.rotation.x = Math.PI / 2; wh.position.set(1.0, 0.22, 0); g.add(wh);
    kit.person(g, [-0.6, 0, 0]);
    g.visible = false; barrows.push({ g, dirt, ph: k / 4 });
  }

  // crane: still under construction
  const crane = kit.crane(scene, [64, -14], 34, 26); crane.group.visible = false;
  // parking lot + access road
  kit.box(scene, [36, 0.1, 26], 0x6d6a66, [96, 0, -46]);
  kit.box(scene, [8, 0.08, 700], 0x9a8a74, [104, 0.02, -400]);
  for (let n = 0; n < 12; n++) kit.car(scene, [84 + (n % 6) * 5, 0.05, -52 + Math.floor(n / 6) * 12], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x3a3f47, 0x6cc3a0][n % 6], Math.PI / 2);
  const roadCars = []; for (let n = 0; n < 4; n++) roadCars.push(kit.car(scene, [104 + (n % 2 ? 2 : -2), 0.05, 0], [0xf2c14e, 0xffffff, 0x4f8fd6, 0xe86a5c][n], n % 2 ? 0 : Math.PI));
  roadCars.forEach(c => (c.rotation.y = c.position.x > 104 ? -Math.PI / 2 : Math.PI / 2));

  // ghost of the full planned town
  const ghostMat = kit.mat(0xeaf4ff, { unique: true, transparent: true, opacity: 0, emissive: 0xbfdcff, emissiveIntensity: 0.35 }); ghostMat.depthWrite = false;
  const ghost = new THREE.Group(); scene.add(ghost); ghost.visible = false;
  { const rg = rng(17);
    for (let k = 0; k < 26; k++) {
      const x = -130 + (k % 7) * 43 + rg() * 10, z = -150 + Math.floor(k / 7) * 42 + rg() * 8, h = 22 + rg() * 60;
      if (Math.abs(x) < 70 && z > -45) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(18 + rg() * 14, h, 16 + rg() * 10), ghostMat); m.position.set(x, h / 2, z); ghost.add(m);
    }
    for (const [x, z, R] of [[-75, -10, 18], [80, -20, 22], [0, -70, 26], [-40, -110, 20], [60, -120, 24]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 8, Math.PI, Math.PI, 0, Math.PI / 2), ghostMat); m.position.set(x, 0, z); ghost.add(m); }
    const spine = new THREE.Mesh(new THREE.BoxGeometry(40, 95, 30), ghostMat); spine.position.set(0, 47.5, -130); ghost.add(spine);
  }

  // strollers on the terrace
  const strollers = [];
  for (let n = 0; n < 34; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 17.3, z: 13 + (n * 3.7) % 15, v: (n % 2 ? 1 : -1) * (0.9 + (n % 4) * 0.25) });
  const volunteers = [];
  for (let n = 0; n < 22; n++) { const p = kit.person(scene, [A3.x - 14 + (n % 8) * 3.2, 0, A3.z + 3 + Math.floor(n / 8) * 2.6]); p.visible = false; volunteers.push(p); }
  const buckets = volunteers.filter((_, n) => n % 3 === 0).map(p => { const b = kit.box(p, [0.4, 0.45, 0.4], 0x9aa0a6, [0.35, 0.6, 0]); return b; });

  // 25-acre outline (a 318 m square)
  const outline = new THREE.Group(); scene.add(outline); outline.visible = false;
  { const om = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.5 });
    for (const [w, d, x, z] of [[318, 2.4, 0, 29], [318, 2.4, 0, -289], [2.4, 318, -159, -130], [2.4, 318, 159, -130]]) kit.box(outline, [w, 0.5, d], 0, [x, 0.1, z], { material: om }); }
  const shiver = kit.person(scene, [-10.5, 0, 22]); shiver.visible = false;
  // ---------------- labels ----------------
  const L = (txt, pos, h, o) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lbl5000 = L('5,000 PEOPLE', [0, 26, -20], 12);
  const lbl25 = L('25 ACRES', [0, 75, -110], 34);
  const lblHot = L('HOT', [-6, 15, 6], 4.5, { color: '#ffb347' });
  const lblCold = L('COLD', [-6, 15, 6], 4.5, { color: '#aee3ff' });
  const lblSouth = L('FACING SOUTH', [0, 24, 6], 6);
  const lblWinter = L('WINTER', [0, 0, 0], 3.4, { color: '#ffe08a' });
  const lblSummer = L('SUMMER', [0, 0, 0], 3.4, { color: '#ffd166' });
  const lblCost = L('$$$', [A3.x, 13, A3.z - 2], 4.5, { color: '#ffe08a' });
  const lblCast = L('EARTH CASTING', [A3.x, 13.5, A3.z - 2], 2.4);
  const lblAir = L('WARM AIR', [-6, 22, 30], 6, { color: '#ffcf99' });
  const lbl1970 = L('1970', [A3.x - 6, 11, A3.z], 3.2);
  const lbl8000 = L('8,000 VOLUNTEERS', [A3.x - 6, 11, A3.z], 1.9);
  const lblPlan = L('5,000 PLANNED', [0, 120, -60], 18);
  const lbl4 = L('4% BUILT', [0, 120, -60], 28);
  const lbl100 = L('UNDER 100 LIVE HERE', [0, 120, -60], 13);
  const title = L('ARCOSANTI', [0, 52, -10], 15);
  const sub = L('Arizona, USA', [0, 42, -10], 6.5);
  const bubMine = kit.bubble(scene, 'Mine!', [0, 0, 0], 0.9); bubMine.visible = false;
  const bubNope = kit.bubble(scene, 'Nope!', [0, 0, 0], 0.9); bubNope.visible = false;
  const brrr = kit.bubble(scene, 'Brrr!', [0, 0, 0], 1.3); brrr.visible = false;

  // sun disc (placed relative to the camera in S6-S7)
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.35, fog: false, depthWrite: false }));
  sunDisc.add(halo); sunDisc.visible = false; scene.add(sunDisc);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.85); gus.visible = false;
  const weed = tumbleweed(kit, scene, 0.75); weed.visible = false;
  const GZ = 21.5;
  const GF = V([-9, 0.1, 22]);
  const gusF = kit.pigeon(scene, 2.15); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.3); bubNext.visible = false;
  let finalCam = null;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { const v = t >= a && t < b; if (v) pop(o, t, a); else o.visible = false; };
  const sunDay = new THREE.Color(0xfff6e8), sunCold = new THREE.Color(0xa9c4ff);
  const WINTER = V([0.12, 0.28, 1]).normalize(), SUMMER = V([0.15, 1.9, 0.3]).normalize();
  const tWeed = (t) => {           // tumbleweed + Gus x along the terrace during S12-S13
    const a = T0(12), m = T0(13);
    if (t < m + 0.5) return lerp(-40, -17, prog(t, a, m + 0.5 - a, ease.linear));
    return lerp(-17, -42, prog(t, m + 0.5, T0(14) - m - 0.5, ease.inOut));
  };
  const gusX = t => Math.min(tWeed(t - 0.15) - 1.5, tWeed(t) - 1.9);

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(18) - 0.3, 1.6);
    setGolden(gold);
    // sun direction/colour overrides before golden hour
    if (t < T0(18) - 0.3) {
      let d = V([120, 200, 140]).normalize();
      if (t >= T0(6) && t < T0(8)) d = WINTER.clone().lerp(SUMMER, prog(t, T0(7) - 0.2, 1.4)).normalize();
      sun.position.copy(d.multiplyScalar(300));
      const cold = t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 1.4, 0.5) : 0;
      sun.color.copy(sunDay).lerp(sunCold, cold); sun.intensity = 2.6 - 1.6 * cold; hemi.intensity = 1.5 - 0.7 * cold;
    } else { sun.intensity = 2.6; }

    // S0 label
    show(lbl5000, t, at(/^5/, 0.5) ?? 1.2, T0(1));
    // S1-S3 sprawl grows, cars, then implodes into the town
    const imp = t >= T0(3) ? prog(t, T0(3) + 0.1, 3.0, ease.inOut) : 0;
    houses.forEach(h => {
      const k = prog(t, T0(1) + 0.1 + h.d / 330 * 2.2, 0.4, ease.back);
      if (t < T0(1) || imp >= 0.999) { h.g.visible = false; return; }
      const ki = clamp(imp * 1.4 - h.d / 330 * 0.4);
      h.g.visible = k > 0.01;
      const s = Math.max(0.01, k * lerp(1, 0.25, ki));
      h.g.scale.setScalar(s);
      h.g.position.copy(h.home).lerp(h.tgt, ki * ki * (3 - 2 * ki)); h.g.position.y = Math.sin(ki * Math.PI) * 25;
      h.g.rotation.y = ki * 3;
      if (ki >= 0.999) h.g.visible = false;
    });
    roads.visible = t >= T0(1) + 0.6 && imp < 0.6;
    roads.scale.set(Math.max(0.01, prog(t, T0(1) + 0.2, 2.2, ease.out)), 1, 1);
    sprawlCars.forEach(o => { o.c.visible = roads.visible && t >= T0(1) + 1.5; o.c.position.x = -320 + (((o.x0 + o.v * t) % 640) + 640) % 640; });
    show(bubMilk, t, T0(2) + 0.7, T0(3));
    milkCar.visible = t >= T0(1) + 1.5 && imp < 0.6;
    // town grows during S3
    parts.forEach(p => { const k = t < T0(3) ? 0 : prog(t, T0(3) + 1.6 + (p.d / 60) * 1.2, 0.6, ease.back); p.o.visible = k > 0.01; p.o.scale.set(1, Math.max(0.01, k), 1); });
    show(lbl25, t, at(/^25/, T0(3)) ?? T0(3) + 4.6, T0(4));
    roadCars.forEach((c, n) => { const zz = -40 - (((n * 160 + t * 11) % 640) + 640) % 640; c.position.z = n % 2 ? zz : -720 - zz - 40; });

    // S4 hot / cold
    show(lblHot, t, T0(4) + 0.3, T0(4) + 1.6); show(lblCold, t, T0(4) + 1.6, T0(5));
    show(brrr, t, T0(4) + 1.9, T0(5)); brrr.position.set(-10.2, 2.1, 22);
    shiver.visible = t >= T0(4) && t < T0(5); shiver.position.x = -10.5 + (t > T0(4) + 1.6 ? Math.sin(t * 60) * 0.05 : 0);
    outline.visible = t >= T0(3) + 3.6 && t < T0(4); if (outline.visible) outline.scale.setScalar(Math.max(0.01, prog(t, T0(3) + 3.6, 0.7, ease.out)));

    // S5 apses rise
    const r1 = t < T0(5) ? 0 : prog(t, T0(5) + 0.3, 1.0, ease.back), r2 = t < T0(5) ? 0 : prog(t, T0(5) + 0.8, 1.0, ease.back);
    ap1.visible = r1 > 0.01; ap1.scale.setScalar(Math.max(0.01, r1));
    ap2.visible = r2 > 0.01; ap2.scale.setScalar(Math.max(0.01, r2));
    show(lblSouth, t, T0(5) + 1.6, T0(6));
    artisans.forEach((p, n) => { p.visible = t >= T0(5) + 1.2; p.rotation.y = Math.sin(t * 2 + n) * 0.8; p.position.y = Math.abs(Math.sin(t * 4 + n)) * 0.06; });
    // S6-S7 seasons
    show(lblWinter, t, T0(6) + 0.3, T0(7)); show(lblSummer, t, T0(7) + 0.4, T0(8));
    sunDisc.visible = t >= T0(6) && t < T0(8);

    // S8 formwork, S9 mound + pour, S10 dig out
    form.visible = t >= T0(8) && t < T0(9) + 0.3;
    if (form.visible) formParts.forEach((m, i) => { m.visible = i / formParts.length < prog(t, T0(8) + 0.1, 1.8, ease.out); });
    show(lblCost, t, T0(8) + 1.4, T0(9));
    const mk = t < T0(9) ? 0 : prog(t, T0(9) + 0.1, 1.0, ease.out), dig = t < T0(10) ? 0 : prog(t, T0(10) + 0.3, 2.4, ease.inOut);
    mound.visible = mk > 0.01 && dig < 0.99; mound.scale.set(Math.max(0.01, lerp(0.6, 1, mk) * (1 - dig * 0.9)), Math.max(0.01, mk * (1 - dig)), Math.max(0.01, lerp(0.6, 1, mk) * (1 - dig * 0.9)));
    const pour = t < T0(9) ? 0 : prog(t, T0(9) + 1.3, 1.9, ease.linear);
    bands.forEach((b, j) => { b.visible = t < T0(11) && pour > j / 6; });
    ap3.visible = t >= T0(11);
    show(lblCast, t, T0(9) + 1.2, T0(10));
    barrows.forEach((b, n) => {
      b.g.visible = t >= T0(10) + 0.2 && t < T0(11) + 0.3 || (t >= T0(14) && t < T0(15));
      const u = ((t * 0.32 + b.ph) % 1);
      b.g.position.set(A3.x - 3 + n * 2, 0, A3.z - 3 + u * 12); b.g.rotation.y = -Math.PI / 2; b.dirt.visible = true;
    });

    // S11 greenhouses glow + warm air rising toward the homes
    glassMat.emissiveIntensity = t >= T0(11) && t < T0(12) ? 0.35 * prog(t, T0(11) + 0.3, 0.8) : 0;
    show(lblAir, t, T0(11) + 1.4, T0(12));
    puffs.forEach((p, n) => {
      const on11 = t >= T0(11) + 0.6 && t < T0(12);
      p.visible = on11; if (!on11) return;
      const u = ((t - T0(11)) * 0.28 + n / puffs.length) % 1;
      const x = -26 + (n % 7) * 7, z = lerp(62, -2, u), y = terrainY(0, z) + 3 + u * 9 + Math.sin(u * 9 + n) * 0.6;
      p.position.set(x + Math.sin(u * 6 + n) * 1.5, Math.max(y, 3 + u * 6), z); p.scale.setScalar(0.9 + u * 1.1);
      puffMat.opacity = 0.4;
    });

    // S12-S13 Gus vs the tumbleweed
    const gOn = t >= T0(12) && t < T0(14);
    gus.visible = weed.visible = gOn;
    if (gOn) {
      const wx = tWeed(t), r = 0.75, back = t >= T0(13) + 0.5;
      weed.position.set(wx, r + Math.abs(Math.sin(t * 6)) * 0.5, GZ); weed.rotation.z = -wx / r; weed.rotation.x = Math.sin(t * 3) * 0.3;
      const gx = gusX(t), flee = t >= T0(13) + 0.6;
      gus.position.set(gx, Math.abs(Math.sin(t * (flee ? 9 : 11))) * (flee ? 0.9 : 0.35), GZ - 0.2);
      gus.rotation.set(0, flee ? Math.PI : (t > T0(13) && !flee ? Math.PI * prog(t, T0(13) + 0.3, 0.3) : 0), 0);
      if (flee) { unfold(gus); gus.userData.flap(t, true); } else { fold(gus); }
      bubMine.position.set(gx + 0.2, 2.7, GZ); bubNope.position.set(gx - 0.4, 2.9, GZ);
      void back;
    }
    show(bubMine, t, T0(12) + 0.6, T0(13)); show(bubNope, t, T0(13) + 0.8, T0(14));

    // S14 volunteers, 1970 / 8,000
    volunteers.forEach((p, n) => { p.visible = t >= T0(14) && t < T0(15); if (!p.visible) return; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; p.rotation.y = Math.sin(t * 2 + n) * 0.9; });
    const t70 = at(/^1970/, T0(14)) ?? T0(14) + 0.8, t8k = at(/^8/, T0(14)) ?? T0(14) + 3;
    show(lbl1970, t, t70, t8k - 0.05); show(lbl8000, t, t8k, T0(15));
    crane.group.visible = t >= T0(14);
    crane.aim(64 + Math.cos(t * 0.4) * 20, 6 + Math.sin(t * 0.7) * 3, -14 + Math.sin(t * 0.4) * 20);
    // S15 bells sway
    bells.forEach(b => { const w = t >= T0(15) && t < T0(16) ? 0.35 : 0.12; b.g.rotation.z = Math.sin(t * 2.6 + b.ph) * w; b.g.rotation.x = Math.cos(t * 2.1 + b.ph) * w * 0.6; });

    // S16-S17 ghost of the plan
    ghost.visible = t >= T0(16) && t < T0(18);
    if (ghost.visible) {
      const rise = prog(t, T0(16) + 0.2, 1.8, ease.out), fade = prog(t, T0(17) + 0.2, 1.4);
      ghost.scale.set(1, Math.max(0.01, rise), 1); ghostMat.opacity = 0.45 * (1 - fade);
      ghost.visible = ghostMat.opacity > 0.01;
    }
    show(lblPlan, t, T0(16) + 1.4, T0(17));
    const t4 = at(/^4/, T0(17)) ?? T0(17) + 2.0, t100 = at(/^100/, T0(17)) ?? T0(17) + 3.8;
    show(lbl4, t, t4 - 0.1, t100 - 0.15); show(lbl100, t, t100 - 0.1, T0(18));

    // S18 titles
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));

    // strollers along the terrace (kept clear of Gus scenes)
    strollers.forEach((s, n) => {
      const x = -70 + (((s.x0 + s.v * t) % 140) + 140) % 140;
      s.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.07, s.z); s.p.rotation.y = s.v > 0 ? 0 : Math.PI;
      const nearGag = t >= T0(12) && t < T0(14) && x < -5 && x > -50 && Math.abs(s.z - GZ) < 6;
      const nearEnd = t >= T0(19) - 0.2 && x > -26 && x < 10;
      const nearShot = t >= T0(4) && t < T0(5) && Math.hypot(x + 9, s.z - 26) < 4;
      s.p.visible = t >= T0(3) + 3 && !nearGag && !nearEnd && !nearShot && !(t >= T0(6) && t < T0(8) && Math.hypot(x - A1.x, s.z - A1.z - 10) < 7);
    });

    // S19 ending Gus
    gusF.visible = t >= T0(19) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(19), 0.9, ease.out);
      gusF.position.set(GF.x + lerp(5, 0, k), GF.y + lerp(6, 0, k), GF.z + lerp(-3, 0, k));
      const fc = finalCam ? finalCam(t, clamp((t - T0(19)) / D(19))) : null;
      const cp = fc ? V(fc.pos) : camera.position;
      gusF.rotation.set(0, Math.atan2(-(cp.z - GF.z), cp.x - GF.x) + GUSOFF + Math.sin(t * 2.2) * 0.04, 0);
      unfold(gusF); gusF.userData.flap(t, k < 0.97); if (k >= 0.97) fold(gusF);
      const cr = fc ? V(fc.look).sub(V(fc.pos)).cross(new THREE.Vector3(0, 1, 0)).normalize() : new THREE.Vector3(1, 0, 0);
      const b = GF.clone().addScaledVector(cr, 2.1); bubNext.position.set(b.x, GF.y + 2.6, b.z);
    }
    show(bubNext, t, T0(19) + 0.9, 1e9);
  });
  const GUSOFF = 1.15;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.5 }));
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const orbitF = (c, r0, r1, a0, a1, h0, h1, ly0, ly1 = ly0) => (t, u) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, u); return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, u), c[2] + Math.cos(a) * r], look: [c[0], c[1] + lerp(ly0, ly1, u), c[2]] }; };
  const hookCam = (t, u) => {
    const z = lerp(430, 52, Math.pow(u, 0.85));
    const rise = sm(115, 50, z);
    const y = Math.max(terrainY(0, z) + 1.9, lerp(VAL + 1.9, 15, rise));
    const look = [0, lerp(y - 3.2, 7, rise), lerp(z - 32, -25, rise)];
    return { pos: [Math.sin(z * 0.03) * 1.2, y, z], look };
  };
  const seasonCam = (t, u) => { const a = lerp(1.25, -0.25, u), r = lerp(18, 12, u); return { pos: [A1.x + Math.sin(a) * r, lerp(2.2, 3.4, u), A1.z + Math.cos(a) * r], look: [A1.x - 1, 4.2, A1.z - 2] }; };
  const gagCam = (t, u) => { const x = gusX(t); return { pos: [x + 0.8, 1.35, GZ + 5.6], look: [x - 0.2, 0.75, GZ - 0.5] }; };
  const smoothGagCam = (t, u) => { // smooth the follow by averaging nearby samples
    let px = 0; for (let k = -4; k <= 4; k++) px += gusX(t + k * 0.06); px /= 9;
    return { pos: [px + 1.3, 1.75, GZ + 5.8], look: [px + 0.9, 2.05, GZ - 0.5] };
  };
  void gagCam;
  dir
    // S0 hook: low fast flight over the desert, up onto the bare mesa
    .follow(0, hookCam, 64)
    // S1 sprawl spreads: high swing
    .follow(T0(1), orbitF([0, 0, -120], 200, 150, 0.6, -0.5, 60, 90, 0), 58)
    // S2 low along a road through the sprawl
    .follow(T0(2), (t, u) => ({ pos: [lerp(-160, -60, u), 2.2, -188.5], look: [lerp(-135, -35, u), 1.8, -183] }), 60)
    // S3 implosion: rise high over the mesa to see the 25-acre outline
    .follow(T0(3), orbitF([0, 0, -60], 130, 230, -0.9, 0.35, 50, 170, 0, -20), 58)
    // S4 on the terrace: hot then cold
    .follow(T0(4), (t, u) => ({ pos: [lerp(6, -20, u), lerp(1.8, 2.4, u), lerp(30.5, 28, u)], look: [lerp(2, -22, u), 5.0, 5] }), 58)
    // S5 apses rise
    .follow(T0(5), orbitF([0, 0, 6], 64, 46, 0.7, -0.6, 5, 12, 5), 56)
    // S6-S7 winter / summer sun
    .follow(T0(6), seasonCam, 56)
    .follow(T0(7), (t, u) => { const x = A1.x + lerp(9, -9, u); return { pos: [x, lerp(2.3, 3.0, u), A1.z + 9.5], look: [x + lerp(-2, 2, u), 3.6, A1.z - 3] }; }, 58)
    // S8 formwork
    .follow(T0(8), orbitF([A3.x, 0, A3.z], 18, 12, 1.1, -0.1, 3, 6, 3.5), 56)
    // S9-S10 earth casting, then dig out
    .follow(T0(9), orbitF([A3.x, 0, A3.z], 20, 12, -0.8, 0.9, 9, 3, 3.5, 3), 56)
    // S11 greenhouses and warm air (from over the valley)
    .follow(T0(11), (t, u) => { const x = lerp(36, -28, u), z = lerp(76, 60, u); return { pos: [x, terrainY(x, z) + 6.5, z], look: [x - 8, lerp(-8, 2, u), 26] }; }, 58)
    // S12-S13 Gus vs tumbleweed
    .follow(T0(12), smoothGagCam, 58)
    // S14 volunteers
    .follow(T0(14), orbitF([A3.x - 4, 0, A3.z + 4], 16, 12, 0.9, -0.9, 3.5, 5, 3), 56)
    // S15 wind bells under the foundry apse
    .follow(T0(15), (t, u) => ({ pos: [A2.x + lerp(-4.5, 4.0, u), lerp(2.1, 2.6, u), A2.z + 2.4], look: [A2.x + lerp(-1.5, 2.0, u), 3.3, A2.z - 3] }), 58)
    // S16-S17 the plan vs reality
    .follow(T0(16), orbitF([0, 0, -50], 210, 130, -0.9, 0.7, 110, 55, 30, 8), 58)
    // S18 golden hero
    .follow(T0(18), orbitF([0, 0, -4], 88, 62, -0.7, 0.5, 8, 20, 16, 18), 56)
    // S19 Gus on the terrace, camera moves in alongside
    .follow(T0(19), finalCam = (t, u) => {
      const a = lerp(1.15, 0.1, u), r = lerp(13.6, 12.5, u);
      const pos = [GF.x + Math.sin(a) * r, GF.y + lerp(3.0, 2.8, u), GF.z + Math.cos(a) * r];
      return { pos, look: [GF.x, GF.y + 5.35, GF.z] };
    });

  // sun disc + season labels placed relative to the camera after it moves
  const base = dir.apply;
  dir.apply = t => {
    const i = base(t);
    if (t >= T0(6) && t < T0(8)) {
      camera.updateMatrixWorld();
      const f = new THREE.Vector3(); camera.getWorldDirection(f);
      const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const k = prog(t, T0(7) - 0.2, 1.4);
      const p = camera.position.clone().addScaledVector(f, 200).addScaledVector(r, -42).addScaledVector(up, lerp(28, 120, k));
      sunDisc.position.copy(p); sunDisc.scale.setScalar(9);
      for (const l of [lblWinter, lblSummer]) {
        const q = camera.position.clone().addScaledVector(f, 30).addScaledVector(r, 3.2).addScaledVector(up, 13);
        l.position.copy(q);
      }
    }
    if (t >= T0(16) && t < T0(18)) {
      camera.updateMatrixWorld();
      const f = new THREE.Vector3(); camera.getWorldDirection(f);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const q = camera.position.clone().addScaledVector(f, 150).addScaledVector(up, 35);
      for (const l of [lblPlan, lbl4, lbl100]) l.position.copy(q);
    }
    return i;
  };

  // build-time camera check: never under the terrain or through solid geometry
  {
    const ray = new THREE.Raycaster(); let prev = null, prevShot = -1, bad = 0;
    for (let t = 0; t < timing.duration; t += 0.05) {
      let si = 0; dir.shots.forEach((s, k) => { if (s.t0 <= t) si = k; });
      const s = dir.shots[si], t1 = dir.shots[si + 1] ? dir.shots[si + 1].t0 : s.t0 + 6;
      const p = V(s.fn(t, clamp((t - s.t0) / (t1 - s.t0))).pos);
      if (p.y < terrainY(p.x, p.z) + 0.6) { if (bad++ < 8) console.error(`arcosanti: camera near/below terrain at t=${t.toFixed(2)}`); }
      if (prev && prevShot === si) { const d = p.clone().sub(prev), L2 = d.length(); if (L2 > 1e-4) { ray.set(prev, d.normalize()); ray.far = L2; const h = ray.intersectObjects(solids, false); if (h.length && bad++ < 8) console.error(`arcosanti: camera passes through geometry at t=${t.toFixed(2)}`); } }
      prev = p; prevShot = si;
    }
  }

  const nums = [[/^5/, 0], [/^25/, T0(3)], [/^1970/, T0(14)], [/^8/, T0(14)], [/^5/, T0(16)], [/^4/, T0(17)], [/^100/, T0(17)]].map(([re, a]) => at(re, a)).filter(x => x != null);
  dir.punch([T0(2) + 0.7, T0(5) + 0.4, T0(13) + 0.6, ...nums].map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(4) + 0.3, T0(4) + 1.6, T0(5) + 1.6, T0(6) + 0.3, T0(7) + 0.4, T0(8) + 1.4, T0(9) + 1.2, T0(11) + 1.4, T0(12) + 0.6, T0(13) + 0.8, T0(16) + 1.4, T0(18) + 0.5, T0(19) + 0.9, ...nums].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.8, type: 'thud' }, { t: T0(5) + 1.3, type: 'thud' }, { t: T0(9) + 2.2, type: 'ding' }, { t: T0(13) + 0.5, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

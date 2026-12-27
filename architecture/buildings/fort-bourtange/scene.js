// Fort Bourtange — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { G, star, offset, pentagon, rampHole, ravelin, outerInner, at, vertA, lerp2, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- colours ----------------
  const SAND = 0xd8c58e, BOG = 0x6c7a47, GRASS = 0x7db457, GRASS2 = 0x6aa04a, STONE = 0xbdb5a6, STONE2 = 0xa59d8f;
  const EARTH = 0x8a6a45, RED = 0xff3b2e, GLOW = 0xffe04a, BRIDGE = 0xc8352b, ROOF = 0xb5523b;

  // gable roof prism, ridge along x, base at y=0
  const prism = (w, d, h) => { const sh = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g; };
  // ---------------- shape helpers (plan points are [x, z]) ----------------
  const shp = (pts, holes = []) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
    holes.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))));
    return s;
  };
  const shadowed = m => { m.castShadow = m.receiveShadow = true; return m; };
  function slab(parent, pts, holes, y0, y1, color, opts = {}) {
    const geo = new THREE.ExtrudeGeometry(shp(pts, holes), { depth: y1 - y0, bevelEnabled: false });
    const m = shadowed(new THREE.Mesh(geo, opts.material || kit.mat(color, opts)));
    m.rotation.x = -Math.PI / 2; m.position.y = y0; parent.add(m); return m;
  }
  function flat(parent, pts, holes, y, material) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shp(pts, holes)), material);
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
  }

  // ---------------- plan ----------------
  const ST = star(1), SP = ST.pts;
  const ISL = offset(SP, G.isl), M1 = offset(SP, G.moat1), OI = outerInner(), OO = pentagon(G.rOut);
  const RAV = G.rav.map(a => ravelin(a));

  // ---------------- ground textures (world-unit UVs: one tile = `tile` metres) ----------------
  function speckTex(base, cols, tile, { n = 900, rmin = 5, rmax = 22, seed = 1, stripes = 0, lines = 0 } = {}) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    if (stripes) for (let k = 0; k < 256; k += 256 / stripes) { g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(0, k, 256, 128 / stripes); }
    for (let k = 0; k < n; k++) {
      const x = r() * 256, y = r() * 256, rad = rmin + r() * (rmax - rmin); g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 6.3); g.fill();
      for (const [dx, dy] of [[256, 0], [-256, 0], [0, 256], [0, -256]]) { g.beginPath(); g.ellipse(x + dx, y + dy, rad, rad * 0.75, 0, 0, 6.3); g.fill(); }
    }
    if (lines) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; for (let k = 0; k < lines; k++) { const y = r() * 256, x = r() * 256, L = 20 + r() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y - 4, x + L, y); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const texMat = (tex, opts = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: opts.roughness ?? 0.9, metalness: opts.metalness ?? 0, emissive: opts.emissive ?? 0, emissiveIntensity: opts.emissiveIntensity ?? 0 });
  const sandTex = speckTex('#d8c58e', ['#c4b277', '#e6d6a4', '#b7b073', '#cdb98a', '#a9a465'], 26, { seed: 3, n: 700, rmin: 6, rmax: 20 });
  const grassTex = speckTex('#7db457', ['#6aa04a', '#8fc466', '#74ab50', '#5f9443'], 16, { seed: 5, n: 500, rmin: 4, rmax: 14, stripes: 6 });
  const bogTex = speckTex('#6c7a47', ['#5d6b3d', '#7d8a52', '#4f6a5a', '#8a8a55', '#62723f'], 30, { seed: 8, n: 800, rmin: 6, rmax: 24 });
  const waterTex = speckTex('#6fb3d2', ['#7cbfdc', '#63a8c8'], 22, { seed: 11, n: 160, rmin: 8, rmax: 26, lines: 70 });
  // ---------------- world: bog, ridge, moats ----------------
  const RX = 640, RZ = 232;                                    // the sand ridge (tange)
  flat(scene, [[-2000, -2000], [2000, -2000], [2000, 2000], [-2000, 2000]], [[[-RX, -RZ], [RX, -RZ], [RX, RZ], [-RX, RZ]]], -1.4, texMat(bogTex));
  const ridgeMat = texMat(sandTex, { emissive: 0xffb020, emissiveIntensity: 0 });
  const ridgeRect = [[-RX, -RZ], [RX, -RZ], [RX, RZ], [-RX, RZ]];
  slab(scene, ridgeRect, [OO], -3, 0, 0, { material: ridgeMat });
  const island = slab(scene, ISL, [], -3, 0, 0, { material: ridgeMat });
  const middle = slab(scene, OI, [M1], -3, 0, 0, { material: ridgeMat });
  const floorMat = texMat(sandTex);
  const floor1 = slab(scene, M1, [ISL], -3, 0, 0, { material: floorMat });
  const floor2 = slab(scene, OO, [OI], -3, 0, 0, { material: floorMat });
  const waterMat = texMat(waterTex, { roughness: 0.35, metalness: 0.1 });
  const water1 = flat(scene, M1, [ISL], -3, waterMat), water2 = flat(scene, OO, [OI], -3, waterMat);
  water1.visible = water2.visible = false;

  // bog pools + reeds (instanced, swaying)
  const rP = rng(31), pools = [];
  const inRidge = (x, z) => Math.abs(x) < RX + 4 && Math.abs(z) < RZ + 4;
  const poolMat = kit.mat(0x5d8f8a, { roughness: 0.25, metalness: 0.1 });
  for (let n = 0; n < 260; n++) {
    const x = -700 + rP() * 1400, z = (rP() < 0.7 ? 1 : -1) * (RZ + 8 + rP() * 420);
    if (inRidge(x, z)) continue;
    const r = 3 + rP() * 11, m = new THREE.Mesh(new THREE.CircleGeometry(r, 7), poolMat);
    m.rotation.x = -Math.PI / 2; m.rotation.z = rP() * 6; m.position.set(x, -1.32, z); m.scale.y = 0.6 + rP() * 0.6; scene.add(m);
    pools.push({ x, z, r });
  }
  // extra pools along the hook flight path
  for (let n = 0; n < 40; n++) {
    const x = -330 + n * 6 + rP() * 30, z = 250 + rP() * 180;
    const r = 2 + rP() * 6, m = new THREE.Mesh(new THREE.CircleGeometry(r, 7), poolMat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, -1.32, z); scene.add(m); pools.push({ x, z, r });
  }
  const dm0 = new THREE.Object3D();
  const reedGeo = new THREE.ConeGeometry(0.22, 3.2, 4); reedGeo.translate(0, 1.6, 0);
  const NR = 5200, reeds = new THREE.InstancedMesh(reedGeo, kit.mat(0x9a9a52), NR);
  const reedCol = [0x9a9a52, 0xb3a35c, 0x7f8f45, 0xc2b070].map(c => new THREE.Color(c));
  const reedData = [], rR = rng(77);
  for (let n = 0; n < NR; n++) {
    let x, z;
    if (n < 3000) { x = -360 + rR() * 300; z = 238 + Math.pow(rR(), 0.8) * 230; }        // along the hook flight
    else { const p = pools[Math.floor(rR() * pools.length)]; const a = rR() * 6.28, d = p.r + rR() * 6; x = p.x + Math.cos(a) * d; z = p.z + Math.sin(a) * d; }
    if (inRidge(x, z)) { n--; continue; }
    reedData.push({ x, z, s: 0.6 + rR() * 0.9, ph: rR() * 6.28, ry: rR() * 6.28 });
    reeds.setColorAt(n, reedCol[n % 4]);
  }
  reeds.position.y = -1.4; scene.add(reeds);
  const dm = new THREE.Object3D();
  const swayReeds = t => {
    for (let n = 0; n < NR; n++) {
      const r = reedData[n]; dm.position.set(r.x, 0, r.z); dm.rotation.set(Math.sin(t * 1.8 + r.ph + r.x * 0.02) * 0.16, r.ry, Math.cos(t * 1.5 + r.ph) * 0.12);
      dm.scale.set(r.s, r.s, r.s); dm.updateMatrix(); reeds.setMatrixAt(n, dm.matrix);
    }
    reeds.instanceMatrix.needsUpdate = true;
  };
  // bog bubbles
  const bubMat = kit.mat(0xd9efe8, { roughness: 0.2, transparent: true, opacity: 0.8 });
  const bubbles = [];
  pools.filter(p => p.z > 240 && p.z < 330 && p.x > -300 && p.x < 0).slice(0, 18).forEach((p, n) => {
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), bubMat); scene.add(b); bubbles.push({ b, p, ph: n * 0.37 + k * 0.33 }); }
  });

  // trees on the ridge
  const rT = rng(9);
  for (let n = 0; n < 160; n++) {
    const x = -RX + 20 + rT() * (2 * RX - 40), z = -RZ + 10 + rT() * (2 * RZ - 20);
    if (Math.hypot(x, z) < G.rOut + 18) continue;
    if (Math.abs(z - 190) < 12 || (Math.abs(x) < 14 && z > 120)) continue;          // keep road clear
    if (Math.abs(x + 250) < 50 && Math.abs(z - 140) < 40) continue;                  // keep test site clear
    if (x > -260 && x < -100 && z > 196) continue;                                   // keep the S1 camera path clear
    kit.tree(scene, [x, 0, z], 1.4 + rT() * 1.4);
  }
  // heather / bushes on the ridge (instanced)
  const NB = 2600, bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), NB);
  const bushCol = [0x8aa65a, 0x9c8a5a, 0x7a9a4f, 0xa98fa0, 0xb7b06a].map(c => new THREE.Color(c)); const rB = rng(12);
  for (let n = 0; n < NB; n++) {
    let x, z;
    for (let tries = 0; tries < 50; tries++) {
      x = n < 900 ? -260 + rB() * 320 : -RX + 10 + rB() * (2 * RX - 20); z = n < 900 ? 150 + rB() * 80 : -RZ + 6 + rB() * (2 * RZ - 12);
      if (Math.hypot(x, z) > G.rOut + 6 && Math.abs(z - 190) > 7 && !(Math.abs(x) < 8 && z > 120) && !(Math.abs(x + 250) < 40 && Math.abs(z - 140) < 30)) break;
    }
    const sc = 0.6 + rB() * 1.4; dm0.position.set(x, sc * 0.3, z); dm0.scale.set(sc * 1.3, sc * 0.7, sc * 1.3); dm0.rotation.y = rB() * 6; dm0.updateMatrix();
    bushes.setMatrixAt(n, dm0.matrix); bushes.setColorAt(n, bushCol[n % 5]);
  }
  bushes.castShadow = true; scene.add(bushes);
  // road along the ridge + branch to the gate
  kit.box(scene, [2 * RX, 0.12, 9], 0xb8a272, [0, 0, 190]);
  kit.box(scene, [8, 0.12, 56], 0xb8a272, [0, 0, 162]);

  // carts with horses + walkers on the road
  function cart(color) {
    const g = new THREE.Group();
    kit.box(g, [4, 1.2, 2.2], color, [0, 0.8, 0]);
    kit.box(g, [4.2, 0.25, 2.4], 0x6b4b2e, [0, 2.0, 0]);
    for (const s of [1, -1]) { const w = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.25, 10), kit.mat(0x4a3622))); w.rotation.x = Math.PI / 2; w.position.set(-0.4, 0.8, 1.2 * s); g.add(w); }
    const horse = new THREE.Group(); horse.position.set(3.6, 0, 0); g.add(horse);
    kit.box(horse, [2.4, 1.1, 0.8], 0x6e4a2f, [0, 1.3, 0]);
    kit.box(horse, [0.9, 1.0, 0.5], 0x6e4a2f, [1.3, 1.9, 0]);
    const legs = [];
    for (const [dx, dz] of [[0.9, 0.3], [0.9, -0.3], [-0.9, 0.3], [-0.9, -0.3]]) legs.push(kit.box(horse, [0.22, 1.3, 0.22], 0x4d3320, [dx, 0, dz]));
    g.userData.legs = legs; scene.add(g); return g;
  }
  const carts = [];
  for (let n = 0; n < 9; n++) carts.push({ g: cart([0xa2753f, 0x8a5a33, 0xc0904f][n % 3]), x0: -520 + n * 125, v: (n % 2 ? -1 : 1) * (4.5 + (n % 3)), z: 190 + (n % 2 ? -2.4 : 2.4) });
  const walkers = [];
  for (let n = 0; n < 34; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: -560 + n * 37, v: (n % 2 ? -1 : 1) * (1.3 + (n % 4) * 0.25), z: 190 + (n % 3 - 1) * 3.6 });
  on(t => {
    carts.forEach(c => { const x = -600 + ((c.x0 + 600 + c.v * t) % 1200 + 1200) % 1200; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; c.g.userData.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 9 + k * 1.6) * 0.35)); });
    walkers.forEach((w, n) => { const x = -600 + ((w.x0 + 600 + w.v * t) % 1200 + 1200) % 1200; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.12, w.z); });
  });

  // ---------------- square stone fort (the naive version) ----------------
  const HS = 34, WH = 18;
  const sq = new THREE.Group(); scene.add(sq);
  const stoneMat = kit.mat(STONE, { unique: true });
  for (const [x, z, w, d] of [[0, HS, 2 * HS, 4], [0, -HS, 2 * HS, 4], [HS, 0, 4, 2 * HS], [-HS, 0, 4, 2 * HS]]) {
    kit.box(sq, [w, WH, d], 0, [x, 0, z], { material: stoneMat });
    const nM = Math.round(Math.max(w, d) / 4);
    for (let k = 0; k < nM; k++) {
      const f = (k + 0.5) / nM - 0.5;
      kit.box(sq, [w > d ? 2 : 4.4, 2, w > d ? 4.4 : 2], STONE2, [x + (w > d ? f * w : 0), WH, z + (w > d ? 0 : f * d)]);
    }
  }
  for (const [x, z] of [[HS, HS], [-HS, HS], [HS, -HS], [-HS, -HS]]) {
    const tw = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6, 25, 10), kit.mat(STONE2))); tw.position.set(x, 12.5, z); sq.add(tw);
    const rf = shadowed(new THREE.Mesh(new THREE.ConeGeometry(6.6, 7, 10), kit.mat(0x8f5a46))); rf.position.set(x, 28.5, z); sq.add(rf);
  }
  kit.box(sq, [10, 12, 5], 0x6b5a48, [0, 0, HS + 0.6]);   // gate
  const sqDefenders = [];
  for (let k = 0; k < 4; k++) for (const f of [-0.5, 0, 0.5]) {
    const a = k * Math.PI / 2, x = Math.sin(a) * (HS - 0.6) + Math.cos(a) * f * HS, z = Math.cos(a) * (HS - 0.6) - Math.sin(a) * f * HS;
    sqDefenders.push(kit.person(sq, [x, WH, z], 1.2));
  }
  // dead zones at the foot of the square walls
  const deadMat = kit.mat(RED, { unique: true, emissive: RED, emissiveIntensity: 0.8, transparent: true, opacity: 0.75 });
  const dead = new THREE.Group(); scene.add(dead);
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.rotation.y = k * Math.PI / 2; dead.add(g);
    kit.box(g, [2 * HS - 12, 0.3, 9], 0, [0, 0.05, HS + 6.5], { material: deadMat }).castShadow = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 12, 14, 1, -Math.PI * 0.25, Math.PI * 1.5), deadMat);
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI * 0.5; ring.position.set(HS, 0.2, HS); g.add(ring);
  }
  // what the defenders can see: rays from the wall tops that land beyond the red strip
  const rayMat = kit.mat(GLOW, { unique: true, emissive: GLOW, emissiveIntensity: 1.0 });
  const sqRays = [];
  for (let k = 0; k < 4; k++) for (const f of [-0.35, 0, 0.35]) {
    const a = k * Math.PI / 2, ox = Math.sin(a), oz = Math.cos(a), lx = Math.cos(a) * f * 2 * HS, lz = -Math.sin(a) * f * 2 * HS;
    sqRays.push(kit.rod(scene, [ox * (HS + 2) + lx, WH + 1.5, oz * (HS + 2) + lz], [ox * (HS + 22) + lx, 0.2, oz * (HS + 22) + lz], 0.3, 0, { material: rayMat }));
  }
  const lblDead = kit.label(scene, 'BLIND SPOT', [-4, 13.5, HS + 9], 4.2, { color: '#ff5a4a', stroke: '#ffffff' });

  // cannonball damage on the front (+z) wall
  function damageKit(origin, normal, scale = 1) {
    const g = new THREE.Group(); scene.add(g);
    const crackMat = kit.mat(0x2b2622);
    const cracks = [];
    for (let k = 0; k < 9; k++) {
      const c = new THREE.Group(); c.position.copy(origin).addScaledVector(normal, 0.15); c.rotation.z = k * 0.7 + 0.3;
      if (normal.x !== 0) c.rotation.y = Math.PI / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.28 * scale, 0.1), crackMat); m.geometry.translate(0.5, 0, 0); c.add(m); g.add(c);
      cracks.push({ c, m, L: (4 + (k * 37) % 6) * scale });
    }
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.6 * scale, 9), crackMat); hole.position.copy(origin).addScaledVector(normal, 0.12); hole.lookAt(origin.clone().add(normal)); g.add(hole);
    const chunks = [], rc = rng(5);
    for (let k = 0; k < 16; k++) {
      const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 0.9), stoneMat)); m.scale.setScalar((0.6 + rc() * 0.9) * scale); g.add(m);
      chunks.push({ m, v: V3((rc() - 0.5) * 9, 3 + rc() * 7, 0).addScaledVector(normal, 3 + rc() * 7), spin: V3(rc() * 6, rc() * 6, rc() * 6) });
    }
    const dustMat = kit.mat(0xd8cfbe, { unique: true, transparent: true, opacity: 0.7 });
    const dust = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * scale, 0), dustMat); g.add(m); dust.push(m); }
    return {
      g, set(t, tHit) {
        const on = t >= tHit; g.visible = on; if (!on) return;
        const e = t - tHit;
        cracks.forEach((c, k) => c.m.scale.x = c.L * prog(e, 0.02 * k, 0.5, ease.out));
        hole.scale.setScalar(Math.max(0.01, prog(e, 0, 0.12)));
        chunks.forEach(ch => { const p = origin.clone().addScaledVector(normal, 1).addScaledVector(ch.v, e); p.y -= 9.8 * e * e * 0.5; p.y = Math.max(0.4, p.y); ch.m.position.copy(p); ch.m.rotation.set(ch.spin.x * e, ch.spin.y * e, ch.spin.z * e); });
        dust.forEach((d, k) => { const a = k * 0.8; d.position.copy(origin).addScaledVector(normal, 1.5 + e * 3).add(V3(Math.cos(a) * e * 4, Math.sin(a) * e * 3, 0)); d.scale.setScalar(0.4 + e * 1.3); });
        dustMat.opacity = 0.7 * (1 - clamp(e / 2.2));
      },
    };
  }
  const IMP = V3(8, 9, HS + 2);
  const dmgSq = damageKit(IMP, V3(0, 0, 1));
  const ballGeo = new THREE.SphereGeometry(1.1, 14, 10), ballMat = kit.mat(0x26282b, { roughness: 0.4, metalness: 0.5 });
  const ball = shadowed(new THREE.Mesh(ballGeo, ballMat)); scene.add(ball);

  // ---------------- the star: earth rampart (rebuilt as the bastions grow) ----------------
  const rampMat = texMat(grassTex), paraMat = kit.mat(GRASS2, { unique: true });
  const ramp = new THREE.Group(); scene.add(ramp);
  let rampK = -1, rampMesh = null, paraMesh = null;
  function setRamp(k) {
    k = Math.round(k * 60) / 60; if (k === rampK) return; rampK = k;
    if (rampMesh) { ramp.remove(rampMesh, paraMesh); rampMesh.geometry.dispose(); paraMesh.geometry.dispose(); }
    const pts = star(k).pts;
    rampMesh = slab(ramp, pts, [rampHole()], 0, G.h, 0, { material: rampMat });
    paraMesh = slab(ramp, pts, [offset(pts, -3)], G.h, G.h + 1.3, 0, { material: paraMat });
  }
  setRamp(1);
  const gateH = new THREE.Group(); scene.add(gateH);
  kit.box(gateH, [9, 4, 7], 0xe9e2d4, [0, G.h, G.Rv * Math.cos(Math.PI / 5) - 4]);
  const gRoof = shadowed(new THREE.Mesh(prism(9.6, 7.4, 3.2), kit.mat(ROOF))); gRoof.position.set(0, G.h + 4, G.Rv * Math.cos(Math.PI / 5) - 4); gateH.add(gRoof);
  // dead zones around the star foot (shown briefly, then covered)
  const deadStar = flat(scene, offset(SP, 9), [offset(SP, 0.5)], 0.15, deadMat);
  // sightlines from every bastion flank
  const sightMat = kit.mat(GLOW, { unique: true, emissive: GLOW, emissiveIntensity: 1.2 });
  const sights = [], HY = G.h + 2.2;
  ST.parts.forEach((b, i) => {
    const nb = ST.parts[(i + 1) % 5], pb = ST.parts[(i + 4) % 5];
    const from1 = b.Sn, from2 = b.Sp;
    for (const [A, B] of [[from1, nb.Sp], [from1, nb.T], [from2, pb.Sn], [from2, pb.T]]) {
      const Bx = lerp2(A, B, 1.06);
      const m = kit.rod(scene, [A[0], HY, A[1]], [Bx[0], HY, Bx[1]], 0.45, 0, { material: sightMat });
      sights.push({ m, A: V3(A[0], HY, A[1]), B: V3(Bx[0], HY, Bx[1]) });
    }
  });
  const aimRod = (m, A, B, k = 1) => { const d = B.clone().sub(A); const L = d.length(); m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.scale.set(1, Math.max(1e-3, L * k), 1); m.visible = k > 0.001; };

  // labels for the star
  const TIP0 = ST.parts[0].T;
  const TIPB = ST.parts[2].T;
  const lblBastion = kit.label(scene, 'BASTION', [TIPB[0], G.h + 6, TIPB[1]], 12);
  const lbl5 = kit.label(scene, '5 BASTIONS', [0, 34, 0], 22);

  // ---------------- ravelins + drawbridges ----------------
  const ravs = RAV.map(p => slab(scene, p, [], -3, 4.2, 0, { material: rampMat }));
  const lblRav = kit.label(scene, 'RAVELIN', [0, 17, 103], 6);
  const bridges = [];
  const curtZ = G.Rv * Math.cos(Math.PI / 5);
  const apo = r => r * Math.cos(Math.PI / 5);
  for (const [zIn, zOut] of [[curtZ + G.isl - 0.5, curtZ + G.moat1 + 0.6], [77.5, 88.5], [116.5, apo(G.rOut) + 0.6]]) {
    const g = new THREE.Group(); g.position.set(0, 0.25, zIn); scene.add(g);
    const L = zOut - zIn, deck = new THREE.Group(); g.add(deck);
    kit.box(deck, [5, 0.5, L], BRIDGE, [0, 0, L / 2]);
    for (const s of [1, -1]) kit.box(deck, [0.3, 1.0, L], 0x8e2a22, [2.4 * s, 0.5, L / 2]);
    for (const s of [1, -1]) kit.box(g, [0.8, 7, 0.8], 0x5a3b28, [3.2 * s, 0, -0.6]);
    kit.box(g, [7.2, 0.8, 0.8], 0x5a3b28, [0, 7, -0.6]);
    const chains = [1, -1].map(s => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.12, 0x333333));
    bridges.push({ g, deck, L, chains });
  }
  const lbl3 = kit.label(scene, '3 DRAWBRIDGES', [0, 20, 96], 7);

  // ---------------- test site: stone vs earth ----------------
  const TX = -250, TZ = 140;
  const stoneSpec = new THREE.Group(); scene.add(stoneSpec);
  kit.box(stoneSpec, [18, 17, 3.5], 0, [TX - 13, 0, TZ], { material: stoneMat });
  for (let k = 0; k < 5; k++) kit.box(stoneSpec, [2, 2, 3.8], STONE2, [TX - 20.2 + k * 3.6, 17, TZ]);
  const earthProf = new THREE.Shape([new THREE.Vector2(-9, 0), new THREE.Vector2(9, 0), new THREE.Vector2(4, 8), new THREE.Vector2(-4, 8)]);
  const earthBank = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(earthProf, { depth: 22, bevelEnabled: false }), rampMat));
  earthBank.rotation.y = Math.PI / 2; earthBank.position.set(TX + 3, 0, TZ); scene.add(earthBank);
  const EIMP = V3(TX + 13, 4.2, TZ + 6.5);
  const dmgStone = damageKit(V3(TX - 12, 9, TZ + 1.8), V3(0, 0, 1), 0.9);
  const ball2 = shadowed(new THREE.Mesh(ballGeo, ballMat)); scene.add(ball2);
  const ball3 = shadowed(new THREE.Mesh(ballGeo, ballMat)); scene.add(ball3);
  const dirtMat = kit.mat(EARTH, { unique: true, transparent: true, opacity: 0.9 });
  const dirt = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), dirtMat); scene.add(m); dirt.push(m); }
  const dent = new THREE.Mesh(new THREE.CircleGeometry(2.4, 9), kit.mat(0x5b4430)); scene.add(dent);
  dent.position.copy(EIMP).add(V3(0, 0.1, 0.25)); dent.rotation.x = -Math.atan2(8, 5) + Math.PI / 2 - Math.PI / 2; dent.lookAt(EIMP.clone().add(V3(0, 0.53, 0.85)));
  const patch = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(GRASS2)); scene.add(patch);
  patch.position.copy(EIMP).add(V3(0, 0, 0.1)); patch.lookAt(EIMP.clone().add(V3(0, 0.53, 0.85))); patch.rotateX(Math.PI / 2);
  const workers = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); scene.add(g);
    kit.person(g, [0, 0, 0], 1.0);
    const sh = new THREE.Group(); sh.position.set(0.3, 1.0, 0); g.add(sh);
    kit.rod(sh, [0, 0, 0], [0.9, -0.9, 0.3], 0.06, 0x7a5a3a);
    kit.box(sh, [0.5, 0.05, 0.4], 0x777777, [0.95, -1.0, 0.3]);
    g.position.set(TX + 8.5 + k * 4.2, 0, TZ + 10.5 - (k % 2) * 1.2); g.rotation.y = Math.PI / 2 + (k - 1) * 0.5;
    workers.push({ g, sh });
  }
  const lblStone = kit.label(scene, 'STONE', [TX - 13, 21, TZ], 4.5), lblEarth = kit.label(scene, 'EARTH', [TX + 13, 13, TZ], 4.5);
  const xMark = kit.label(scene, 'CRACK!', [TX - 13, 3, TZ + 6], 3.4, { color: '#ff5a4a', stroke: '#ffffff' });

  // ---------------- village inside the star ----------------
  const village = new THREE.Group(); scene.add(village);
  kit.box(village, [0.1, 0.1, 0.1], 0xffffff, [0, -5, 0]);
  const sqDisc = new THREE.Mesh(new THREE.CircleGeometry(8.5, 20), kit.mat(0xb9ad97)); sqDisc.rotation.x = -Math.PI / 2; sqDisc.position.y = 0.06; village.add(sqDisc);
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 10; const s = kit.box(village, [2.6, 0.08, 19], 0xb9ad97, [Math.sin(a) * 17, 0.04, Math.cos(a) * 17]); s.rotation.y = a; s.receiveShadow = true; s.castShadow = false; }
  kit.tree(village, [0, 0, 0], 1.6);
  const houses = [], hr = rng(42), houseCols = [0xe9e2d4, 0xd9c7a8, 0xc98d6a, 0xf1ece2];
  for (let k = 0; k < 10; k++) for (const r of [12.5, 18, 23.5]) {
    const a = k * Math.PI / 5 + Math.PI / 5;
    const g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.rotation.y = a; village.add(g);
    const w = 4.2 + r * 0.12, hh = 3 + hr() * 1.2;
    kit.box(g, [w, hh, 4], houseCols[(k + r) % 4], [0, 0, 0]);
    const rf = shadowed(new THREE.Mesh(prism(w + 0.4, 4.6, 2.2), kit.mat(ROOF))); rf.position.y = hh; g.add(rf);
    houses.push({ g, d: (k * 3 + (r > 15 ? (r > 20 ? 2 : 1) : 0)) / 30 });
  }
  const villagers = [];
  for (let n = 0; n < 26; n++) villagers.push({ p: kit.person(village, [0, 0, 0], 1.0), a: (n % 10) * Math.PI / 5 + Math.PI / 10 + (n % 2 ? 0.05 : -0.05), ph: n * 0.37 });

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const GUS1 = V3(-12, G.h + 1.3, curtZ + 1.5);                    // gag spot: on the front curtain parapet
  const visitBubble = kit.bubble(scene, 'Just visiting!', [GUS1.x - 0.9, GUS1.y + 0.55, GUS1.z + 0.35], 0.95);
  const T0p = ST.parts[0];
  const tipDir = new THREE.Vector3(Math.sin(36 * Math.PI / 180), 0, Math.cos(36 * Math.PI / 180));
  const GUS2 = V3(T0p.T[0], G.h + 1.3, T0p.T[1]).addScaledVector(tipDir, -1.6);
  const side = V3(-tipDir.z, 0, tipDir.x), camSide = new THREE.Vector3();
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0);
  const title = kit.label(scene, 'FORT BOURTANGE', [0, 0, 0], 34);
  const sub = kit.label(scene, 'Groningen · Netherlands', [0, 0, 0], 19);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const allLabels = [lblDead, lblBastion, lbl5, lblRav, lbl3, lblStone, lblEarth, xMark, visitBubble, next, title, sub];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; if (v) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  const BALLA = V3(60, 22, 190);                                  // S5 ball start
  const EB0 = V3(TX + 30, 18, TZ + 150), SB0 = V3(TX - 30, 20, TZ + 150);
  const ballPath = (A, B, k, arc) => A.clone().lerp(B, k).add(V3(0, Math.sin(k * Math.PI) * arc, 0));
  const tHitE = T0(11) + 0.25, tHitS = T0(11) + 1.35, tHit = T0(5) + 1.3;

  // ---------------- timeline ----------------
  on(t => {
    swayReeds(t);
    waterTex.offset.set(t * 0.03, t * 0.012);
    camSide.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const site = t >= T0(10) && t < T0(12);
    focusSun(site ? TX : 0, site ? TZ : 0);
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // S1: ridge glows
    ridgeMat.emissiveIntensity = t >= T0(1) && t < T0(2) ? 0.55 * Math.sin(prog(t, T0(1) + 0.4, D(1) - 0.4, ease.linear) * Math.PI) : 0;
    bubbles.forEach(b => { const u = ((t * 0.7 + b.ph) % 1); b.b.position.set(b.p.x + Math.sin(b.ph * 9) * b.p.r * 0.4, -1.3 + u * 1.6, b.p.z + Math.cos(b.ph * 7) * b.p.r * 0.3); b.b.scale.setScalar(0.4 + u * 0.9); b.b.visible = t < T0(3); });

    // S2: square fort rises; S6-S7: it sinks
    const sqUp = prog(t, T0(2) - 0.05, 1.6, ease.out), sqDown = prog(t, T0(6) + 0.1, 1.8, ease.inOut);
    const sqS = Math.max(0.001, sqUp * (1 - sqDown));
    sq.visible = t >= T0(2) && sqS > 0.01; sq.scale.y = sqS;
    sq.position.x = t >= T0(6) && t < T0(7) + 1.5 ? Math.sin(t * 60) * 0.35 * (1 - sqDown) : 0;
    sqDefenders.forEach(p => (p.visible = sqS > 0.95));

    // S4: dead zones + sight rays
    const deadOn = t >= T0(4) && t < T0(6);
    dead.visible = deadOn; deadMat.opacity = 0.45 + 0.35 * Math.abs(Math.sin(t * 5));
    sqRays.forEach((r, k) => kit.growRod(r, deadOn ? prog(t, T0(4) + 0.6 + (k % 3) * 0.15, 0.6, ease.out) : 0));
    show(lblDead, t, T0(4) + 1.8, T0(5));

    // S5: cannonball into stone

    ball.visible = t >= T0(5) && t < T0(6);
    if (ball.visible) { const k = clamp((t - T0(5)) / 1.3); ball.position.copy(t < tHit ? ballPath(BALLA, IMP, k, 6) : IMP.clone().add(V3(0, -Math.min(8.5, 9.8 * (t - tHit) ** 2 / 2), 2 + (t - tHit) * 2))); }
    dmgSq.set(t, t >= T0(5) && t < T0(6) + 0.5 ? tHit : 1e9);

    // S7: earth star rises, bastions grow
    const rUp = prog(t, T0(7) + 0.2, 1.4, ease.out);
    ramp.visible = t >= T0(7) + 0.2; ramp.scale.y = Math.max(0.001, rUp);
    setRamp(t < T0(7) ? 1 : prog(t, T0(7) + 2.0, 2.6, ease.inOut));
    gateH.visible = t >= T0(7) + 4.6; if (gateH.visible) kit.popScale(gateH, prog(t, T0(7) + 4.6, 0.5, ease.back));
    show(lblBastion, t, T0(7) + 4.2, T0(8));

    // S8: sightlines cover every gap; red zones fade
    const sOn = t >= T0(8) && t < T0(10), gag = t >= T0(16) && t < T0(17);
    deadStar.visible = t >= T0(8) && t < T0(8) + 4.2;
    if (deadStar.visible) deadMat.opacity = (0.45 + 0.3 * Math.abs(Math.sin(t * 5))) * (1 - prog(t, T0(8) + 2.6, 1.4));
    const swing = prog(t, T0(16) + 2.6, 0.8, ease.inOut);
    sights.forEach((s, k) => {
      if (gag) { const B = s.B.clone().lerp(GUS1.clone().add(V3(0, 0.9, 0)), swing); aimRod(s.m, s.A, B, prog(t, T0(16) + 1.6 + (k % 5) * 0.05, 0.5, ease.out)); }
      else aimRod(s.m, s.A, s.B, sOn ? prog(t, T0(8) + 0.5 + (k % 4) * 0.25 + Math.floor(k / 4) * 0.12, 0.9, ease.out) : 0);
    });
    sightMat.emissiveIntensity = 1.0 + 0.5 * Math.sin(t * 8);
    show(lbl5, t, T0(9) + 0.25, T0(10));

    // S10-S11: test site
    ball2.visible = t >= T0(10) && t < T0(12);
    if (ball2.visible) { const k = clamp((t - T0(10)) / (tHitE - T0(10))); ball2.position.copy(t < tHitE ? ballPath(EB0, EIMP, ease.linear(k), 9) : EIMP.clone().add(V3(0, -0.6 * prog(t, tHitE, 0.25), -0.9 * prog(t, tHitE, 0.25)))); ball2.visible = t < T0(11) + 2.4; }
    ball3.visible = t >= T0(11) - 0.2 && t < T0(12);
    if (ball3.visible) { const k = clamp((t - (T0(11) - 0.2)) / (tHitS - T0(11) + 0.2)); ball3.position.copy(t < tHitS ? ballPath(SB0, V3(TX - 12, 9, TZ + 1.8), k, 8) : V3(TX - 12, 9, TZ + 3).add(V3(0, -Math.min(8.4, 9.8 * (t - tHitS) ** 2 / 2), (t - tHitS) * 3))); }
    dmgStone.set(t, t >= T0(10) && t < T0(12) ? tHitS : 1e9);
    const de = t - tHitE;
    dirt.forEach((d, k) => { const a = k * 0.63; d.visible = de > 0 && de < 1.4 && t < T0(12); d.position.copy(EIMP).add(V3(Math.cos(a) * de * 5, Math.sin(a) * de * 4 + de * 2 - 4.9 * de * de, de * 3)); d.scale.setScalar(0.6 + de); });
    dirtMat.opacity = 0.9 * (1 - clamp(de / 1.4));
    dent.visible = de > 0 && t < T0(12);
    const fill = prog(t, T0(11) + 2.4, 1.0, ease.out);
    patch.visible = dent.visible && fill > 0.01; patch.scale.set(Math.max(0.01, fill), Math.max(0.01, fill * 0.6), Math.max(0.01, fill));
    workers.forEach((w, k) => { w.g.visible = t >= T0(11) + 1.9 && t < T0(12); w.sh.rotation.z = Math.sin(t * 9 + k * 2) * 0.5; w.g.position.y = 0; });
    show(lblEarth, t, T0(11) + 0.3, T0(12)); show(lblStone, t, T0(11) + 1.2, T0(12)); show(xMark, t, tHitS + 0.1, T0(12));

    // S12-S13: dig + flood the moats
    const dig = prog(t, T0(12) + 0.1, 0.7, ease.inOut);
    floor1.position.y = -3 - 2.6 * dig; floor2.position.y = -3 - 2.6 * dig;
    const f1 = prog(t, T0(13) + 0.1, 1.6, ease.out), f2 = prog(t, T0(13) + 1.9, 1.7, ease.out);
    water1.visible = f1 > 0; water1.position.y = lerp(-5.4, -0.8, f1);
    water2.visible = f2 > 0; water2.position.y = lerp(-5.4, -0.8, f2);

    // S14: ravelins rise from the water
    ravs.forEach((r, k) => { const u = prog(t, T0(14) + 0.3 + k * 0.7, 1.3, ease.out); r.visible = u > 0; r.position.y = -3 - 7.5 * (1 - u); });
    show(lblRav, t, T0(14) + 1.4, T0(15));

    // S15: drawbridges lift one by one, then come down
    bridges.forEach((b, k) => {
      const up = t >= T0(15) && t < T0(16) ? prog(t, T0(15) + 0.5 + (2 - k) * 0.55, 0.8, ease.inOut) * (1 - prog(t, T1(15) - 0.6, 0.7)) : 0;
      b.deck.rotation.x = -up * 1.15;
      b.g.visible = t >= T0(14);
      b.chains.forEach((c, s) => {
        const sx = s ? -2.6 : 2.6, tip = V3(sx, 0.25 + Math.sin(up * 1.15) * b.L, b.g.position.z + Math.cos(up * 1.15) * b.L);
        const top = V3(sx, 7.25, b.g.position.z - 0.6); aimRod(c, top, tip, b.g.visible ? 1 : 0);
      });
    });
    show(lbl3, t, T0(15) + 1.2, T0(16));

    // S16: Gus gag
    let gusOn = false;
    if (gag) {
      gusOn = true; const k = prog(t, T0(16), 1.3, ease.out);
      gus.position.set(GUS1.x + lerp(24, 0, k), GUS1.y + lerp(14, 0, k), GUS1.z + lerp(26, 0, k));
      gus.rotation.y = 2.3;
      const hands = prog(t, T0(16) + 3.3, 0.3);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.children.filter(o => o.isGroup).forEach(w => (w.rotation.x = (0.15 + 1.25 * hands) * w.userData.side));
      gus.position.y += hands * Math.abs(Math.sin(t * 14)) * 0.15;
    }
    show(visitBubble, t, T0(16) + 3.6, T0(17));

    // S17: village pops up, people walk to the square
    village.visible = t >= T0(17);
    houses.forEach(h => { const u = prog(t, T0(17) - 0.05 + h.d * 2.6, 0.45, ease.back); h.g.visible = u > 0.01; h.g.scale.set(Math.max(0.01, u), Math.max(0.01, u), Math.max(0.01, u)); });
    villagers.forEach(v => { const r = 24 - ((t * 1.6 + v.ph * 10) % 16); v.p.position.set(Math.sin(v.a) * r, 0, Math.cos(v.a) * r); v.p.visible = t >= T0(17) + 1.0; });

    // S18-S19: titles + Gus on a bastion tip
    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
    if (t >= T0(19)) {
      gusOn = true; const k = prog(t, T0(19), 0.45, ease.out);
      gus.position.copy(GUS2).add(V3(0, lerp(1.2, 0, k), 0));
      gus.rotation.y = Math.atan2(-tipDir.z, tipDir.x) + 0.9 + Math.sin(t * 2.5) * 0.12 * (k > 0.98);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    next.position.copy(camera.position).lerp(GUS2.clone().add(V3(0, 0.75, 0)), 0.92).addScaledVector(camSide, 1.5);
    show(next, t, T0(19) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: skim the reeds toward the ridge road
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u);
    const x = lerp(-330, -150, k), z = lerp(430, 250, k), y = lerp(4.2, 7.5, k) + Math.sin(t * 2.2) * 0.4;
    return { pos: [x, y, z], look: [x + lerp(70, 60, k), lerp(1.5, 1, k), z - 90] };
  });
  dir.add({ t0: T0(1), from: { pos: [-215, 10, 222], look: [-150, 2, 190] }, to: { pos: [-140, 8, 210], look: [-70, 2, 182] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(2), orbit: { center: [0, 0, 0], radius: 108, radius2: 72, height: 38, height2: 22, a0: 0.95, a1: -0.6, lookY: 9 }, ease: ease.linear, push: 0 })
    .add({ t0: T0(3), from: { pos: [54, 7, 66], look: [32, 3, 38] }, to: { pos: [-56, 8, 68], look: [-22, 3, 38] }, ease: ease.linear, push: 0.05, drift: 0.1 })
    .add({ t0: T0(5), from: { pos: [-36, 6, 88], look: [IMP.x, IMP.y, IMP.z] }, to: { pos: [-8, 9, 52], look: [IMP.x, IMP.y - 1, IMP.z] }, push: 0.04, drift: 0.25 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 122, radius2: 86, height: 70, height2: 42, a0: -1.0, a1: 0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 10], radius: 112, radius2: 80, height: 30, height2: 18, a0: -0.8, a1: 1.2, lookY: 2 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 130, radius2: 95, height: 125, height2: 90, a0: -0.4, a1: 0.9, lookY: 0 }, push: 0 })
    .follow(T0(10), (t, u) => { const k = clamp((t - T0(10)) / (tHitE - T0(10))); const b = ballPath(EB0, EIMP, k, 9); return { pos: [b.x + 7, b.y + 3.5, b.z + 15], look: [EIMP.x - 4, EIMP.y + 2, EIMP.z] }; })
    .add({ t0: T0(11), from: { pos: [TX + 14, 12, TZ + 62], look: [TX, 7, TZ] }, to: { pos: [TX - 7, 9, TZ + 45], look: [TX, 7, TZ] }, ease: ease.linear, push: 0.03, drift: 0.2 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 132, radius2: 112, height: 48, height2: 40, a0: -0.95, a1: 1.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 103], radius: 46, radius2: 34, height: 19, height2: 13, a0: -1.05, a1: 0.25, lookY: 2 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [18, 11, 178], look: [0, 2, 112] }, to: { pos: [8, 7, 140], look: [0, 3, 70] }, push: 0.03, drift: 0.08 })
    .add({ t0: T0(16), from: { pos: [GUS1.x - 9, GUS1.y + 7, GUS1.z - 19], look: [GUS1.x, GUS1.y + 5.2, GUS1.z] }, to: { pos: [GUS1.x - 3.5, GUS1.y + 2.6, GUS1.z - 7.5], look: [GUS1.x, GUS1.y + 2.9, GUS1.z] }, ease: ease.linear, push: 0, drift: 0.9 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 44, radius2: 24, height: 32, height2: 17, a0: 2.4, a1: 3.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 70, radius2: 45, height: 310, height2: 245, a0: -0.5, a1: 0.8, lookY: 0 }, push: 0, drift: 0 });
  // final shot: move in toward Gus, keeping him in the lower part of the frame
  dir.follow(T0(19), (t, u) => {
    const k = ease.linear(u), d = lerp(11, 7, k), gc = GUS2.clone().add(V3(0, 1.0, 0));
    const c = gc.clone().addScaledVector(tipDir, d).addScaledVector(side, lerp(-6, 2, k)).add(V3(0, 0.74 * d, 0));
    const look = gc.clone().add(V3(0, 0.31 * d, 0));
    return { pos: c.toArray(), look: look.toArray() };
  });
  const W = words || [];
  const atw = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(3), T0(6), atw(/^[Ff]ive$/), T0(12), atw(/^three$/), T0(16) + 3.3, T0(18) + 0.6, tHitE].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // titles placement for the reveal (projected toward the top of the top-down frame)
  title.position.set(0, 60, -102); sub.position.set(0, 60, -62);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(4) + 1.8, T0(7) + 4.2, T0(9) + 0.25, T0(11) + 0.3, T0(14) + 1.4, T0(15) + 1.2, T0(16) + 3.6, T0(18) + 0.6, T0(19) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tHit, type: 'thud' }, { t: tHitE, type: 'thud' }, { t: tHitS, type: 'thud' }, { t: T0(8) + 1.5, type: 'ding' }, { t: T0(16) + 3.3, type: 'ding' });

  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}

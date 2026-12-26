// Tunnel of Eupalinos (Samos) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a low-poly mountain (heightfield) with the harbour town to the south and the spring to the north.
// Two "dioramas" stand in a field to the west: PLAN (a horizontal slice through the rock, seen from above)
// and SECTION (a vertical cut along the tunnel, seen from the open side) so the camera never enters the rock.
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const DUR = timing.duration;
  const updaters = [], post = [], sfx = [];
  const on = f => updaters.push(f);
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- terrain ----------------
  const ridge = (x, z) => 118 * Math.exp(-((x / 250) ** 2) - (z / 145) ** 2)
    + 42 * Math.exp(-(((x + 270) / 150) ** 2) - ((z - 20) / 120) ** 2)
    + 34 * Math.exp(-(((x - 290) / 140) ** 2) - ((z + 30) / 110) ** 2);
  const noise = (x, z) => Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.083 - 0.7) * 3 + Math.sin(x * 0.153 + z * 0.121) * 1.6 + Math.cos(x * 0.031 - z * 0.047) * 2;
  const H = (x, z) => { const r = ridge(x, z); return r + noise(x, z) * clamp(r / 30); };
  const above = (x, z, dy) => [x, H(x, z) + dy, z];

  const TW = 1100, TD = 880, TZ = -20;
  let tg = new THREE.PlaneGeometry(TW, TD, 110, 88); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, TZ);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); }
  tg = tg.toNonIndexed(); tg.computeVertexNormals();
  {
    const p = tg.attributes.position, col = new Float32Array(p.count * 3), r = rng(31), c = new THREE.Color();
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const hex = z > 398 ? 0xe8d9b0 : y < 10 ? 0x9ccf7a : y < 30 ? (r() < 0.5 ? 0xa9c27a : 0x9fbf72) : y < 70 ? (r() < 0.5 ? 0xb7b884 : 0xaab07c) : (r() < 0.5 ? 0xc2b49c : 0xb3a68f);
      c.setHex(hex).multiplyScalar(0.93 + r() * 0.12);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
    }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, transparent: true, opacity: 1 });
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(tg), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }));
  wire.position.y = 0.15; wire.visible = false; scene.add(wire);
  const terrain = new THREE.Mesh(tg, terrainMat); terrain.castShadow = terrain.receiveShadow = true; scene.add(terrain);
  kit.plane(scene, [3000, 1700], 0x9ccf7a, [0, -0.3, -430]);
  kit.water(scene, [3000, 1400], [0, -0.6, 1110]);

  // ---------------- helpers: people, tools ----------------
  const lampMat = kit.mat(0xffc46b, { emissive: 0xffa030, emissiveIntensity: 2.2, unique: true });
  function worker(parent, [x, y, z], s = 1, o = {}) {
    const w = kit.person(parent, [x, y, z], s);
    if (o.tool) {
      const tool = new THREE.Group(); tool.position.set(0.28, 1.1, 0); w.add(tool);
      kit.box(tool, [0.08, 1.05, 0.08], 0x7a5a3a, [0, 0, 0]); kit.box(tool, [0.55, 0.13, 0.12], 0x5f646b, [0, 0.95, 0]);
      w.userData.tool = tool;
    }
    if (o.crest) {
      kit.box(w, [0.08, 0.28, 0.45], 0xc0392b, [0, 1.62, 0]);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14), kit.mat(0xc8913a, { metalness: 0.3, roughness: 0.5 }));
      sh.rotation.x = Math.PI / 2; sh.position.set(-0.05, 0.85, 0.34); sh.castShadow = true; w.add(sh);
    }
    if (o.basket) kit.box(w, [0.55, 0.35, 0.55], 0xa07a4a, [0, 1.7, 0]);
    if (o.jar) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xc8703f)); j.position.set(0, 1.85, 0); j.castShadow = true; w.add(j); }
    if (o.lamp) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampMat); l.position.set(0.35, 1.0, 0.15); w.add(l); }
    return w;
  }
  const swing = (w, t, ph = 0, on = true) => { if (w.userData.tool) w.userData.tool.rotation.z = on ? -0.2 + Math.sin(t * 9 + ph) * 0.9 : 0.3; };

  // ---------------- the town (south, by the harbour) ----------------
  const houses = [], town = new THREE.Group(); scene.add(town);
  const rH = rng(530);
  const wallM = kit.mat(0xf1ebdf), roofM = kit.mat(0xc0623d), roofM2 = kit.mat(0xb3573a);
  for (let x = -182; x <= 182; x += 14) for (let z = 296; z <= 394; z += 14) {
    if (Math.abs(x) < 22 && Math.abs(z - 352) < 22) continue;            // town square
    if (Math.abs(x + 120) < 22 && Math.abs(z - 352) < 24) continue;      // temple
    if (rH() > 0.78) continue;
    const w = 7 + rH() * 4, d = 6.5 + rH() * 4, h = 3.5 + rH() * 3.5, y0 = H(x, z) - 1;
    const g = new THREE.Group(); g.position.set(x + (rH() - 0.5) * 1.5, y0, z + (rH() - 0.5) * 1.5); g.rotation.y = (rH() - 0.5) * 0.15; town.add(g);
    kit.box(g, [w, h + 1, d], 0, [0, 0, 0], { material: wallM });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 2.4, 4), rH() < 0.5 ? roofM : roofM2);
    roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roof.position.y = h + 1 + 1.2; roof.castShadow = true; g.add(roof);
    kit.box(g, [1.2, 1.9, 0.2], 0x6b4a32, [w * 0.2, 1, d / 2 + 0.05]);
    houses.push({ x: g.position.x, z: g.position.z, hw: w * 0.75 + 1, hd: d * 0.75 + 1, top: y0 + h + 4.6 });
  }
  // temple
  { const tx = -120, tz = 352, y0 = H(tx, tz) - 0.5, g = new THREE.Group(); g.position.set(tx, y0, tz); town.add(g);
    kit.box(g, [18, 1.6, 30], 0xe6dfd0, [0, 0, 0]);
    for (let i = 0; i < 6; i++) for (const sx of [-7, 7]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 7, 10), kit.mat(0xf4efe4)); c.position.set(sx, 1.6 + 3.5, -12.5 + i * 5); c.castShadow = true; g.add(c); }
    kit.box(g, [19, 1.3, 31], 0xe9e2d4, [0, 8.6, 0]);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 31, 3, 1), kit.mat(0xc0623d)); ped.rotation.x = Math.PI / 2; ped.rotation.z = Math.PI / 2; ped.scale.set(0.32, 1, 1); ped.position.y = 9.9 + 1.3; ped.castShadow = true; g.add(ped);
    houses.push({ x: tx, z: tz, hw: 11, hd: 17, top: y0 + 16 }); }
  // town square fountain (where the water ends up)
  const FT = [0, H(0, 352), 352];
  kit.box(scene, [9, 1.1, 9], 0xd8cdb8, [FT[0], FT[1] - 0.2, FT[2]]);
  kit.box(scene, [7.6, 0.2, 7.6], P.water, [FT[0], FT[1] + 0.75, FT[2]], { roughness: 0.3 });
  kit.box(scene, [1.2, 3.2, 1.2], 0xd8cdb8, [FT[0], FT[1], FT[2]]);
  const spout = kit.box(scene, [0.4, 0.4, 2.2], 0x8fd3f0, [FT[0], FT[1] + 2.3, FT[2] + 1.6], { unique: true, emissive: 0x2a7fb0, emissiveIntensity: 0.4 });
  // townsfolk on the streets + water carriers
  const walkers = [], rW = rng(77);
  for (let n = 0; n < 70; n++) {
    const zl = 289 + 14 * (1 + Math.floor(rW() * 8));
    const w = worker(town, [0, 0, 0], 1, { jar: rW() < 0.45, basket: rW() < 0.15 });
    walkers.push({ w, z: zl + (rW() - 0.5) * 1.4, x0: -190 + rW() * 380, v: (rW() < 0.5 ? -1 : 1) * (2 + rW() * 2.2) });
  }
  const square = kit.crowd(scene, 22, [-15, 337, 15, 367], 0, 12); square.forEach(p => (p.position.y = H(p.position.x, p.position.z)));
  // ox carts
  const carts = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.6, 0.9, 1.7], 0x8a6038, [0, 0.7, 0]); kit.box(g, [2.6, 0.5, 0.1], 0x6f4c2c, [0, 1.6, 0.85]); kit.box(g, [2.6, 0.5, 0.1], 0x6f4c2c, [0, 1.6, -0.85]);
    for (const s of [1, -1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 12), kit.mat(0x4a3424)); wh.rotation.x = Math.PI / 2; wh.position.set(0, 0.6, s * 0.95); wh.castShadow = true; g.add(wh); }
    kit.box(g, [2.2, 1.1, 0.95], 0xd9c7a6, [2.9, 0.7, 0]); kit.box(g, [0.7, 0.7, 0.7], 0xd9c7a6, [4.2, 1.3, 0]);
    for (const [dx, dz] of [[2.2, 0.3], [2.2, -0.3], [3.6, 0.3], [3.6, -0.3]]) kit.box(g, [0.2, 0.75, 0.2], 0xc9b796, [dx, 0, dz]);
    carts.push({ g, z: [345, 373, 317, 345, 387][n], x0: n * 90, v: [5, -4.5, 4, -5.5, 4.2][n] });
  }
  // harbour + boats
  kit.box(scene, [130, 1.6, 8], 0xd0c6b2, [70, -0.8, 432]);
  kit.box(scene, [8, 1.6, 60], 0xd0c6b2, [132, -0.8, 460]);
  const boats = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [11, 1.5, 3.2], [0x8a5a3a, 0x6f4c2c, 0x9b6a44][n % 3], [0, -0.8, 0]);
    kit.box(g, [3, 0.3, 3.4], 0x3a6ea5, [4, 0.4, 0]);
    kit.box(g, [0.25, 8, 0.25], 0x5a4030, [0, 0, 0]); kit.box(g, [0.15, 5, 5.5], 0xf3ead8, [0.2, 2.4, 0]);
    boats.push({ g, z: [455, 470, 492, 515, 540, 465, 505][n], v: [6, -5, 7, -6, 5, 8, -7][n], x0: n * 80 });
  }

  // ---------------- the spring (north) ----------------
  const SP = [0, H(0, -345), -345];
  { const g = new THREE.Group(); g.position.set(...SP); scene.add(g);
    kit.box(g, [12, 1.2, 8], 0xd8cdb8, [0, -0.3, 0]); kit.box(g, [10.4, 0.2, 6.4], P.water, [0, 0.8, 0], { roughness: 0.3 });
    kit.box(g, [12, 5, 1], 0xcfc4ae, [0, 0, -4.4]);
    for (const x of [-5.4, 5.4]) kit.box(g, [0.9, 5, 0.9], 0xe9e2d4, [x, 0, 3.6]);
    kit.box(g, [13, 0.8, 9], 0xc0623d, [0, 5, -0.4]); }
  const springFolk = []; for (let n = 0; n < 6; n++) springFolk.push(worker(scene, [SP[0] - 10 + n * 4, SP[1], SP[2] + 9], 1, { jar: true }));

  // rocks and shrubs along the ridge (close detail for the summit shots)
  { const rR = rng(44), rockM = [kit.mat(0xa89a84), kit.mat(0x958873), kit.mat(0xbdb09a)], shrubM = kit.mat(0x7fa35a);
    for (let n = 0; n < 420; n++) { const x = (rR() - 0.5) * 80, z = -250 + rR() * 500; if (Math.abs(x) < 3.5 || Math.abs(x - 50) < 3 || (x > 3 && x < 17)) continue;
      const y = H(x, z), sz = 0.6 + rR() * 1.8;
      const m = new THREE.Mesh(rR() < 0.6 ? new THREE.DodecahedronGeometry(sz, 0) : new THREE.IcosahedronGeometry(sz * 0.8, 0), rR() < 0.6 ? rockM[n % 3] : shrubM);
      m.position.set(x, y + sz * 0.3, z); m.rotation.set(rR() * 3, rR() * 3, 0); m.castShadow = m.receiveShadow = true; scene.add(m); } }
  // olive trees (kept off the tunnel line, the channel and the shot paths)
  const rT = rng(9);
  for (let n = 0; n < 420; n++) {
    const x = -520 + rT() * 1040, z = -450 + rT() * 730, y = H(x, z);
    if (Math.abs(x) < 34 || Math.abs(x - 50) < 10 || y > 100 || Math.hypot(x - SP[0], z - SP[2]) < 24) continue;
    if (z > 280 && Math.abs(x) < 200) continue;
    kit.tree(scene, [x, y - 0.3, z], 1.3 + rT() * 1.1);
  }

  // ---------------- portals + tunnel line ----------------
  const ZP = 245, TY = 4;
  const portal = (zs) => {
    const z = zs * ZP, g = new THREE.Group(); g.position.set(0, H(0, z) - 2.5, z); scene.add(g);
    g.userData.facade = kit.box(g, [14, 10, 7], 0xb3a68f, [0, 0, -zs * 3.5]);
    kit.box(g, [1.2, 6.2, 1.2], 0xe2d8c3, [-2.4, 0, zs * 0.3]); kit.box(g, [1.2, 6.2, 1.2], 0xe2d8c3, [2.4, 0, zs * 0.3]);
    kit.box(g, [6.4, 1.3, 1.4], 0xe2d8c3, [0, 6.2, zs * 0.3]);
    kit.box(g, [3.6, 6.1, 0.5], 0x2a2018, [0, 0, zs * 0.05]);
    return g;
  };
  const portalN = portal(-1), portalS = portal(1);
  const tubeMat = kit.mat(0xff6b3d, { emissive: 0xff5a1f, emissiveIntensity: 1.1, unique: true, transparent: true }); tubeMat.depthTest = false;
  const tubeFull = kit.rod(scene, [0, TY, -ZP], [0, TY, ZP], 3, 0, { material: tubeMat });
  const tubeN = kit.rod(scene, [0, TY, -ZP], [0, TY, 0], 3, 0, { material: tubeMat });
  const tubeS = kit.rod(scene, [0, TY, ZP], [0, TY, 0], 3, 0, { material: tubeMat });
  const tipN = new THREE.Mesh(new THREE.SphereGeometry(3.5, 14, 10), lampMat), tipS = tipN.clone(); scene.add(tipN, tipS);
  [tubeFull, tubeN, tubeS].forEach(o => (o.renderOrder = 5));
  const tipMat = lampMat.clone(); tipMat.transparent = true; tipMat.depthTest = false; tipN.material = tipS.material = tipMat; tipN.renderOrder = tipS.renderOrder = 6;
  const portalCrews = [];
  for (const zs of [-1, 1]) for (let n = 0; n < 8; n++) portalCrews.push({ w: worker(scene, [0, 0, 0], 1.2, { basket: n % 2 === 0, lamp: n % 2 === 1 }), zs, ph: n / 8, x: (n % 3 - 1) * 1.6 });

  // ---------------- open channel over the hill (the naive version) ----------------
  const chanPts = [];
  for (let z = -335; z <= 300; z += 4) { const x = 50 * ss(-335, -285, z) * (1 - ss(250, 300, z)); chanPts.push(new THREE.Vector3(x, H(x, z) + 0.45, z)); }
  const NC = chanPts.length, chan = new THREE.Group(); scene.add(chan);
  const chanSegs = [], chanStone = kit.mat(0xd2c8b4), chanWater = kit.mat(0x5fb0de, { roughness: 0.3, emissive: 0x1d6a9a, emissiveIntensity: 0.35 });
  for (let i = 0; i < NC - 1; i++) {
    const A = chanPts[i], B = chanPts[i + 1], len = A.distanceTo(B), g = new THREE.Group();
    g.position.copy(A).lerp(B, 0.5); g.lookAt(B); chan.add(g);
    const s = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, len + 0.25), chanStone); s.castShadow = s.receiveShadow = true; g.add(s);
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, len + 0.25), chanWater); w.position.y = 0.36; g.add(w);
    g.userData.water = w; chanSegs.push(g);
  }
  const chanAt = s => { const f = clamp(s) * (NC - 1), i = Math.min(NC - 2, Math.floor(f)); return chanPts[i].clone().lerp(chanPts[i + 1], f - i); };
  const iCut = chanPts.findIndex(p => p.z >= -55), sCut = iCut / (NC - 1);
  const dashes = [], dashM = kit.mat(0xe6f6ff, { emissive: 0x9fdcff, emissiveIntensity: 0.6 });
  for (let n = 0; n < 90; n++) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 2.2), dashM); scene.add(d); dashes.push({ d, s0: n / 90 }); }
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.15, 18), kit.mat(0x5fb0de, { roughness: 0.25 })); scene.add(puddle);
  const CUT = chanPts[iCut];
  const soldiers = [];
  for (let n = 0; n < 6; n++) {
    const off = [[-3.2, -2.5], [3.4, -2.2], [-3.6, 2.6], [3.0, 3.0], [-6.5, 0.4], [6.4, -0.3]][n];
    soldiers.push({ w: worker(scene, [0, 0, 0], 1.15, { tool: n < 4, crest: true }), off, ph: n * 1.3 });
  }

  // ---------------- survey poles over the summit ----------------
  const poles = [], poleM = kit.mat(0x8a6a4a), flagM = kit.mat(0xe8402f), sightM = kit.mat(0xffd34a, { emissive: 0xffb000, emissiveIntensity: 1.2, unique: true });
  for (let k = 0; k <= 20; k++) {
    const z = -230 + 23 * k, y = H(0, z), g = new THREE.Group(); g.position.set(0, y, z); scene.add(g);
    kit.box(g, [0.45, 8, 0.45], 0, [0, -0.5, 0], { material: poleM }); kit.box(g, [0.1, 1.2, 1.8], 0, [0, 6.0, 0.9], { material: flagM });
    const sv = worker(g, [2.2, 0, 0.6], 1.1);
    poles.push({ g, z, top: new THREE.Vector3(0, y + 7.5, z), rank: Math.abs(k - 10) });
  }
  const sight = [];
  for (let k = 0; k < 20; k++) sight.push(kit.rod(scene, poles[k + 10 > 20 ? k : k].top.toArray(), poles[k + 1].top.toArray(), 0.35, 0, { material: sightM }));
  const beamN = kit.rod(scene, poles[0].top.toArray(), [0, H(0, -ZP) + 1, -ZP - 1], 0.35, 0, { material: sightM });
  const beamS = kit.rod(scene, poles[20].top.toArray(), [0, H(0, ZP) + 1, ZP + 1], 0.35, 0, { material: sightM });

  // ---------------- SECTION diorama: vertical cut along the tunnel ----------------
  const SEC = new THREE.Vector3(-760, 12.5, 250), sec = (x, y, z) => [SEC.x + x, SEC.y + y, SEC.z + z];
  const SG = new THREE.Group(); SG.position.copy(SEC); scene.add(SG);
  kit.box(scene, [96, 1.2, 16], 0xcfc6b4, [SEC.x, 0, SEC.z - 4]);
  const rockCols = [0xc2ad8c, 0xb59f7e, 0xa8916f, 0xcbb796, 0xb8a585];
  const cellGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
  const instMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  function cellMesh(parent, cells) {
    const m = new THREE.InstancedMesh(cellGeo, instMat, cells.length); m.castShadow = m.receiveShadow = true;
    const dm = new THREE.Object3D(), c = new THREE.Color();
    cells.forEach((q, i) => { dm.position.set(q.x, q.y, q.z); dm.scale.set(q.sx || 1, q.sy || 1, q.sz || 1); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); m.setColorAt(i, c.setHex(q.col)); q.on = true; q.m = dm.matrix.clone(); });
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    m.userData.sync = want => { let ch = false; cells.forEach((q, i) => { const w = want(q); if (w !== q.on) { q.on = w; m.setMatrixAt(i, w ? q.m : zero); ch = true; } }); if (ch) m.instanceMatrix.needsUpdate = true; };
    parent.add(m); return m;
  }
  const dTr = u => lerp(4, 8.5, (u + 45) / 90);
  const rS = rng(273), secCells = [];
  const isMud = (cu, iy) => cu > -14.5 && cu < -7 && iy >= -1 && iy <= 3;
  for (let L = 0; L < 3; L++) for (let iu = 0; iu < 90; iu++) for (let iy = -12; iy < 10; iy++) {
    const cu = iu - 44.5, cy = iy + 0.5;
    let col = rockCols[Math.floor(rS() * rockCols.length)];
    if (isMud(cu, iy)) col = rS() < 0.5 ? 0x6e5338 : 0x5f4730;
    const cc = new THREE.Color(col).multiplyScalar(L === 2 ? 0.86 : 1 - rS() * 0.06);
    if (L === 1 && iy < 0 && cy > -dTr(cu)) cc.setHex(rS() < 0.5 ? 0x5e4d3c : 0x52432f);
    secCells.push({ L, iu, iy, cu, x: cu, y: cy, z: -0.5 - L + (L === 0 ? rS() * 0.28 : 0), col: cc.getHex() });
  }
  const secMesh = cellMesh(SG, secCells);
  kit.box(SG, [90, 22, 6], 0x8f7b60, [0, -12, -6]);
  kit.box(SG, [90.4, 0.7, 9.4], 0x8fbf6a, [0, 10, -4.4]);
  [-38, -22, -9, 6, 19, 33].forEach((x, n) => kit.tree(SG, [x, 10.6, -3.5 - (n % 2) * 2], 1.6));
  // section actors
  const nTeam = [0, 1, 2].map(n => worker(SG, [0, 0, -1], 1, { tool: n < 2, lamp: n === 2 }));
  const sTeam = [0, 1, 2].map(n => worker(SG, [0, 0, -1], 1, { tool: n < 2, lamp: n === 2 }));
  const lampN = new THREE.PointLight(0xffb060, 30, 14, 1.6), lampS = new THREE.PointLight(0xffb060, 30, 14, 1.6); SG.add(lampN, lampS);
  const lampBallN = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), lampMat), lampBallS = lampBallN.clone(); SG.add(lampBallN, lampBallS);
  const drops = []; for (let n = 0; n < 9; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), kit.mat(0x7cc8f0, { emissive: 0x2a8fd0, emissiveIntensity: 0.5 })); SG.add(d); drops.push(d); }
  const mudPool = kit.box(SG, [6, 0.12, 1.6], 0x4d3a26, [-11, 0, -1.1], { roughness: 0.3 });
  const debris = []; for (let n = 0; n < 14; n++) { const d = kit.box(SG, [0.4, 0.4, 0.4], 0xb59f7e, [0, 0, 0], { center: true }); debris.push(d); }
  const trenchW = worker(SG, [0, 0, -0.5], 1, { tool: true });
  const waterTr = kit.rod(SG, [-44.6, -dTr(-44.6) + 0.45, -0.5], [44.6, -dTr(44.6) + 0.45, -0.5], 0.32, 0, { material: chanWater });
  const trDash = []; for (let n = 0; n < 26; n++) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.5), dashM); SG.add(d); trDash.push({ d, s0: n / 26 }); }
  const levelLine = kit.rod(SG, [-44.8, 0.08, 0.25], [44.8, 0.08, 0.25], 0.09, 0, { material: sightM });
  const dimM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dim = new THREE.Group(); SG.add(dim);
  kit.rod(dim, [43.6, 0, 0.7], [43.6, -8.5, 0.7], 0.09, 0, { material: dimM });
  kit.box(dim, [1.4, 0.12, 0.12], 0, [43.6, -0.06, 0.7], { material: dimM }); kit.box(dim, [1.4, 0.12, 0.12], 0, [43.6, -8.56, 0.7], { material: dimM });
  const gus = kit.pigeon(scene, 1); gus.visible = false;

  // ---------------- PLAN diorama: horizontal slice through the rock, from above ----------------
  const PL = new THREE.Vector3(-760, 4, -120), pl = (x, y, z) => [PL.x + x, PL.y + y, PL.z + z];
  const PG = new THREE.Group(); PG.position.copy(PL); scene.add(PG);
  kit.box(scene, [156, 1.4, 42], 0xcfc6b4, [PL.x, 0, PL.z]);
  kit.box(PG, [150, 0.3, 36], 0x6b5a48, [0, -2.95, 0]);
  const northPath = [[-75, 0], [-35.5, 0], [-29, -8], [-19, -9], [-11, -4], [-6, -1.5], [-2.5, 3.5], [1.5, -3]];
  const southPath = [[75, 0], [-1, 0]];
  const arcs = pts => { const a = [0]; for (let i = 1; i < pts.length; i++) a.push(a[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return a; };
  const nA = arcs(northPath), sA = arcs(southPath);
  const pathAt = (pts, A, s) => { s = clamp(s, 0, A[A.length - 1]); let i = 1; while (i < A.length - 1 && A[i] < s) i++; const k = (s - A[i - 1]) / (A[i] - A[i - 1] || 1); return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; };
  const aBend = nA[1], aDet = nA[5], aEndN = nA[nA.length - 1], aEndS = sA[1];
  const MUD = [-27, 0];
  const rP = rng(1036), planCells = [];
  const firstArc = (pts, A, x, z, R) => { const tot = A[A.length - 1]; for (let s = 0; s <= tot; s += 0.25) { const [px, pz] = pathAt(pts, A, s); if ((px - x) ** 2 + (pz - z) ** 2 <= R * R) return s; } return 1e9; };
  for (let iu = 0; iu < 150; iu++) for (let iv = 0; iv < 36; iv++) {
    const x = iu - 74.5, z = iv - 17.5, sy = 3 + rP() * 0.45;
    let col = rockCols[Math.floor(rP() * rockCols.length)];
    if (Math.hypot(x - MUD[0], z - MUD[1]) < 5.2) col = rP() < 0.5 ? 0x6e5338 : 0x5a432c;
    planCells.push({ x, z, y: -3 + sy / 2, sy, col: new THREE.Color(col).multiplyScalar(0.95 + rP() * 0.08).getHex(), aN: firstArc(northPath, nA, x, z, 1.45), aS: firstArc(southPath, sA, x, z, 1.45) });
  }
  const planMesh = cellMesh(PG, planCells);
  const plTips = [0, 1].map(() => { const g = new THREE.Group(); PG.add(g); const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), lampMat); l.position.set(0.9, -1.8, 0); g.add(l);
    worker(g, [-0.5, -2.8, 0.4], 0.55); worker(g, [-1.4, -2.8, -0.4], 0.55); return g; });
  const greek = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';
  const letters = [];
  for (let k = 1; k <= 24; k++) {
    const a = 3 * k; if (a > aDet) break;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g2 = c.getContext('2d');
    g2.font = '800 104px "Poppins", "DejaVu Sans", sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = '#b3261e'; g2.fillText(greek[k - 1], 64, 70);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    const [px, pz, ang] = pathAt(northPath, nA, a); const nx = -Math.sin(ang), nz = Math.cos(ang);
    m.rotation.x = -Math.PI / 2; m.position.set(px + nx * 2.7, 0.55, pz + nz * 2.7); PG.add(m); letters.push({ m, a });
  }
  const ghostM = kit.mat(0xff3b2f, { emissive: 0xff2010, emissiveIntensity: 0.8, unique: true, transparent: true, opacity: 0.85 });
  const ghostN = kit.rod(PG, [-6, 0.6, -1.5], [24, 0.6, 3.6], 0.75, 0, { material: ghostM });
  const ghostS = kit.rod(PG, [9, 0.6, 0], [-24, 0.6, -4.6], 0.75, 0, { material: ghostM });
  const gapRod = kit.rod(PG, [1.5, 0.9, 0.0], [1.5, 0.9, -3.7], 0.12, 0, { material: dimM });
  const meetFlash = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), kit.mat(0xfff1a8, { emissive: 0xffd34a, emissiveIntensity: 2, unique: true, transparent: true })); meetFlash.position.set(-0.4, 0.2, 0); PG.add(meetFlash);
  const mudRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.35, 8, 32), kit.mat(0xff3b2f, { emissive: 0xff2010, emissiveIntensity: 0.9 })); mudRing.rotation.x = -Math.PI / 2; mudRing.position.set(MUD[0], 0.6, MUD[1]); PG.add(mudRing);

  // ---------------- overlays (screen-anchored, kept out of the caption band) ----------------
  const hud = (text, o) => { const s = kit.label(scene, text, [0, 0, 0], 1, o); s.userData.ar = s.scale.x / s.scale.y; s.visible = false; return s; };
  const hudB = text => { const s = kit.bubble(scene, text, [0, 0, 0], 1); s.userData.ar = s.scale.x / s.scale.y; s.visible = false; return s; };
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3();
  function place(s, nx, ny, hf, k) {
    if (k <= 0.001) { s.visible = false; return; }
    s.visible = true; camera.updateMatrixWorld();
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), h = hf * 2 * half * k;
    s.scale.set(h * s.userData.ar, h, 1);
    s.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, nx * half).addScaledVector(_u, ny * half);
  }
  function placeAt(s, world, hf, k) {         // bubble: tail at the object, pushed above the caption band
    _p.copy(world).project(camera); const w = hf * 2 * s.userData.ar;
    let nx = clamp(_p.x - 0.1, -0.9 + 0.25 * w, 0.9 - 0.75 * w), ny = _p.y + 0.04;
    if (ny < 0.2 && ny + 2 * hf > -0.2) ny = 0.2;
    ny = Math.min(ny, 0.92 - 2 * hf);
    place(s, nx, ny, hf, k);
  }
  const L = {
    chan: hud('OPEN CHANNEL'), cut: hud('CUT OFF!', { color: '#ff4a2e', stroke: '#ffffff' }),
    len: hud('1,036 m'), teams: hud('2 TEAMS · 2 ENDS'), poles: hud('ONE STRAIGHT LINE'),
    m273: hud('273 m IN'), mud: hud('WATER + MUD', { color: '#ffd34a' }),
    detour: hud('GO AROUND IT'), miss: hud('> 2 m OFF', { color: '#ffd34a' }), miss2: hud('MISS!', { color: '#ff4a2e', stroke: '#ffffff' }),
    zig: hud('ZIGZAG = CAN\'T MISS'), tall: hud('TALLER HERE'), cm: hud('OFF BY CENTIMETRES'),
    level: hud('LEVEL FLOOR', { color: '#ffd34a' }), slope: hud('SLOPING CHANNEL', { color: '#8fd3f0' }),
    m85: hud('8.5 m DEEP'), yrs: hud('1,000+ YEARS', { color: '#ffd34a' }),
    title: hud('TUNNEL OF EUPALINOS'), sub: hud('Samos, Greece · c. 530 BC'),
  };
  const B = { gus: hudB('What took you?'), next: hudB('Next?') };
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (s, t, a, b, nx, ny, hf) => place(s, nx, ny, hf, t >= a && t < b ? pk(t, a) : 0);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const uN = t => t < T0(14) ? lerp(-17, -14, prog(t, T0(8), D(8))) : lerp(-9, -1, prog(t, T0(14) + 0.1, D(14) * 0.75));
  const uS = t => t < T0(14) ? 9 : lerp(9, 1, prog(t, T0(14) + 0.1, D(14) * 0.75));
  const tBreak = T0(15) + 1.0;
  const uT = t => lerp(-47, 47, prog(t, T0(17) + 0.3, D(17) - 0.5, ease.linear));
  const arcN = t => t < T0(10) ? aBend : t < T0(13) ? lerp(aBend, aDet, prog(t, T0(10) + 0.2, D(10) - 0.5)) : lerp(aDet, aEndN, prog(t, T0(13) + 0.2, D(13) * 0.65));
  const arcS = t => t < T0(13) ? lerp(32, 66, prog(t, T0(9), T1(10) - T0(9))) : lerp(66, aEndS, prog(t, T0(13) + 0.2, D(13) * 0.65));
  const tMeet = T0(13) + 0.2 + D(13) * 0.65;

  on(t => {
    const inSec = (t >= T0(8) && t < T0(9)) || (t >= T0(14) && t < T0(19));
    const inPlan = t >= T0(9) && t < T0(14);
    if (inSec) focusSun(SEC.x, SEC.z); else if (inPlan) focusSun(PL.x, PL.z); else if (t < T0(1) || t >= T0(19)) focusSun(0, 300); else focusSun(0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // town life
    walkers.forEach(({ w, z, x0, v }, n) => { const x = -190 + ((((x0 + 190) + v * t) % 380) + 380) % 380; w.position.set(x, H(x, z), z); w.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    carts.forEach(c => { const x = -200 + ((((c.x0) + c.v * t) % 400) + 400) % 400; c.g.position.set(x, H(x, c.z), c.z + 0.8); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    boats.forEach(b => { const x = -300 + ((((b.x0) + b.v * t) % 600) + 600) % 600; b.g.position.set(x, Math.sin(t * 1.7 + b.z) * 0.25, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.x = Math.sin(t * 1.3 + b.x0) * 0.04; });
    springFolk.forEach((w, n) => { const k = ((t * 0.12 + n / 6) % 1); w.position.set(SP[0] - 12 + n * 4.5, 0, SP[2] + 6 + k * 30); w.position.y = H(w.position.x, w.position.z); });
    spout.scale.z = 0.8 + Math.sin(t * 12) * 0.2;

    // S1-S3 open channel + flow + the cut
    const grow = t < T0(1) ? 0 : prog(t, T0(1), D(1) + 0.1, ease.linear);
    const chanOn = t >= T0(1) && t < T0(4);
    const tc = T0(3) + 0.9, cut = t >= tc;
    chanSegs.forEach((g, i) => { g.visible = chanOn && i / (NC - 1) <= grow && !(cut && Math.abs(i - iCut) <= 1); g.userData.water.visible = !cut || i < iCut; });
    const drain = cut ? (t - tc) * 0.09 : -1;
    dashes.forEach(({ d, s0 }) => { const s = (s0 + t * 0.06) % 1; const p = chanAt(s), q = chanAt(s + 0.003);
      d.visible = chanOn && s <= grow - 0.004 && !(cut && s > sCut - 0.004 && s < sCut + drain);
      if (d.visible) { d.position.copy(p).add(new THREE.Vector3(0, 0.55, 0)); d.lookAt(q.x, q.y + 0.55, q.z); } });
    puddle.visible = chanOn && cut; if (puddle.visible) { const r = 1 + 6 * prog(t, tc, 2.2, ease.out); puddle.scale.set(r, 1, r * 0.8); puddle.position.set(CUT.x + 1, CUT.y - 0.1, CUT.z + 2); }
    soldiers.forEach((s, n) => {
      const sOn = t >= T0(2) - 0.05 && t < T0(4); s.w.visible = sOn; if (!sOn) return;
      const k = prog(t, T0(2), 1.3, ease.out), x = CUT.x + s.off[0] + (1 - k) * 4, z = CUT.z + s.off[1] + (1 - k) * 22;
      s.w.position.set(x, H(x, z), z); s.w.position.y += k < 1 ? Math.abs(Math.sin(t * 10 + n)) * 0.25 : 0;
      s.w.rotation.y = Math.atan2(CUT.x - x, CUT.z - z) - Math.PI / 2;
      swing(s.w, t, s.ph, t >= T0(3));
    });

    // S4-S5 x-ray mountain with the tunnel line
    const xray = t >= T0(4) && t < T0(6);
    terrainMat.opacity = xray ? 0.4 : 1; wire.visible = xray; terrainMat.depthWrite = !xray; portalN.userData.facade.visible = portalS.userData.facade.visible = !xray;
    kit.growRod(tubeFull, t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.3, D(4) * 0.6, ease.inOut) : 0);
    const kh = prog(t, T0(5) + 0.3, D(5) - 0.6, ease.inOut);
    kit.growRod(tubeN, t >= T0(5) && t < T0(6) ? Math.max(0.02, kh) : 0); kit.growRod(tubeS, t >= T0(5) && t < T0(6) ? Math.max(0.02, kh) : 0);
    tipN.visible = tipS.visible = t >= T0(5) && t < T0(6);
    tipN.position.set(0, TY, lerp(-ZP, 0, kh)); tipS.position.set(0, TY, lerp(ZP, 0, kh)); tipN.scale.setScalar(1 + 0.2 * Math.sin(t * 14)); tipS.scale.copy(tipN.scale);
    portalCrews.forEach(({ w, zs, ph, x }) => { const on = t >= T0(5) && t < T0(6); w.visible = on; if (!on) return;
      const k = (t * 0.35 + ph) % 1, z = zs * (ZP + 2 + 16 * Math.abs(k * 2 - 1)); w.position.set(x, H(x, z), z); });

    // S6-S7 poles + sight line (and they stay for the finale)
    poles.forEach(p => { const ta = T0(6) - 0.3 + p.rank * 0.4; const k = t < T0(6) ? 0 : t >= T0(8) ? 1 : prog(t, ta, 0.45, ease.back); kit.popScale(p.g, k); });
    sight.forEach((r, k) => { const rk = Math.max(Math.abs(k - 10), Math.abs(k + 1 - 10)); kit.growRod(r, t >= T0(6) && t < T0(8) ? prog(t, T0(6) + 0.5 + rk * 0.42, 0.4) : 0); });
    const kb = t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 4.5, 0.8) : 0; kit.growRod(beamN, kb); kit.growRod(beamS, kb);
    sightM.emissiveIntensity = 1.0 + 0.6 * Math.sin(t * 6);

    // ---- SECTION diorama ----
    SG.visible = inSec || t >= T0(17) && t < T0(19);
    if (SG.visible) {
      const n0 = uN(t), s0 = uS(t), ut = t >= T0(17) ? uT(t) : -99, broke = t >= tBreak;
      const tallAt = cu => T0(14) + 0.3 + (1 - Math.abs(cu) / 12) * D(14) * 0.6;
      secMesh.userData.sync(q => {
        if (q.L === 2) return true;
        const open = q.cu < n0 || q.cu > s0 || (broke && Math.abs(q.cu) < 1.5);
        if (q.iy >= 0 && q.iy <= 2 && open) return false;
        if (q.iy >= 3 && q.iy <= 4 && Math.abs(q.cu) < 12 && t >= T0(14) && open && t >= tallAt(q.cu)) return false;
        if (q.L === 0 && q.iy < 0 && q.y > -dTr(q.cu) && q.cu < ut) return false;
        return true;
      });
      const s8 = t < T0(9);
      const teamOn = s8 || (t >= T0(14) && t < T0(17));
      nTeam.forEach((w, i) => { w.visible = teamOn; const x = n0 - 1.0 - i * 1.5; w.position.set(x, broke && t < T0(16) ? Math.abs(Math.sin(t * 9 + i)) * 0.5 : 0, -1.2 + (i % 2) * 0.4); w.rotation.y = 0; swing(w, t, i * 1.7, !broke && !(s8 && t > T0(8) + 2.6)); });
      sTeam.forEach((w, i) => { w.visible = !s8 && teamOn; const x = s0 + 1.0 + i * 1.5; w.position.set(x, broke && t < T0(16) ? Math.abs(Math.sin(t * 9 + i + 1)) * 0.5 : 0, -1.2 + (i % 2) * 0.4); w.rotation.y = Math.PI; swing(w, t, i * 1.3, !broke); });
      lampN.visible = lampBallN.visible = teamOn; lampS.visible = lampBallS.visible = teamOn && !s8;
      lampN.position.set(n0 - 2.5, 2.2, -0.6); lampBallN.position.set(n0 - 2.5, 2.4, -1.6); lampS.position.set(s0 + 2.5, 2.2, -0.6); lampBallS.position.set(s0 + 2.5, 2.4, -1.6);
      lampN.intensity = lampS.intensity = 26 + 6 * Math.sin(t * 13);
      drops.forEach((d, i) => { d.visible = s8; const k = (t * 1.6 + i / 9) % 1; d.position.set(n0 - 0.3 - (i % 3) * 0.9, 2.95 - k * 2.9, -0.6 - (i % 2) * 0.8); });
      mudPool.visible = s8; mudPool.position.x = n0 - 2;
      debris.forEach((d, i) => { const k = (t - tBreak) / 0.9; d.visible = k > 0 && k < 1 && t < T0(16); if (!d.visible) return; const a = i * 2.39;
        d.position.set(Math.cos(a) * 3 * k, 1.5 + Math.sin(a) * 1.2 * k + 2 * k - 4 * k * k, -0.6 + Math.sin(a * 1.7) * 0.4); d.rotation.set(k * 6 + i, k * 4, 0); });
      trenchW.visible = t >= T0(17) && t < T0(18) && ut > -44 && ut < 44; if (trenchW.visible) { trenchW.position.set(ut - 1.2, -dTr(ut) + 0.05, -0.5); swing(trenchW, t, 0, true); }
      const fl = t >= T0(18) ? prog(t, T0(18) + 0.1, 1.6, ease.out) : 0; kit.growRod(waterTr, fl);
      trDash.forEach(({ d, s0: q }) => { const s = (q + t * 0.12) % 1; d.visible = fl > 0 && s < fl; const u = lerp(-44.6, 44.6, s); d.position.set(u, -dTr(u) + 0.82, -0.45); d.rotation.z = -Math.atan(4.5 / 90); });
      levelLine.visible = t >= T0(17) + 0.3 && t < T0(18); dim.visible = t >= T0(18) + 0.6 && t < T0(19);
    }

    // ---- PLAN diorama ----
    PG.visible = inPlan;
    if (inPlan) {
      const aN = arcN(t), aS = arcS(t);
      planMesh.userData.sync(q => !(aN >= q.aN || aS >= q.aS));
      [[northPath, nA, aN], [southPath, sA, aS]].forEach(([pts, A, a], i) => { const [x, z, ang] = pathAt(pts, A, a); plTips[i].position.set(x, 0, z); plTips[i].rotation.y = -ang; plTips[i].visible = t < tMeet + 0.6; });
      letters.forEach(({ m, a }, k) => { const ta = Math.max(T0(10) + 0.12 * k, T0(10)); m.visible = t >= ta && aN >= a; const s = prog(t, ta, 0.35, ease.back); m.scale.setScalar(Math.max(0.01, s)); });
      const gk = t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.3, D(12) * 0.55, ease.inOut) : 0; kit.growRod(ghostN, gk); kit.growRod(ghostS, gk);
      gapRod.visible = gk > 0.9; ghostM.emissiveIntensity = 0.8 + 0.5 * Math.sin(t * 10);
      meetFlash.visible = t >= tMeet - 0.05; if (meetFlash.visible) { const k = prog(t, tMeet - 0.05, 0.5, ease.out); meetFlash.scale.setScalar(0.3 + 2.4 * k); meetFlash.material.opacity = 1 - 0.75 * k; }
      mudRing.visible = t >= T0(9) && t < T0(11); mudRing.scale.setScalar(1 + 0.08 * Math.sin(t * 9));
    }

    // ---- Gus ----
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; SG.updateMatrixWorld(); gus.scale.setScalar(0.85);
      gus.position.set(SEC.x + 0, SEC.y + 0.02 + Math.abs(Math.sin(t * 3)) * 0.04, SEC.z - 0.9); gus.rotation.y = -1.25 + Math.sin(t * 1.6) * 0.25;
      gus.userData.flap(t, t > T0(16) + 2.2 && t < T0(16) + 2.8);
    } else if (t >= T0(20) - 0.01) {
      gOn = true; const top = poles[10].top, k = prog(t, T0(20), 0.9, ease.out); gus.scale.setScalar(1.2);
      gus.position.set(top.x + (1 - k) * 8, top.y + 0.3 + (1 - k) * 6, top.z + (1 - k) * 6); gus.rotation.y = -0.9 + Math.sin(t * 2) * 0.2; gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const C = (x, y, z) => [x, y, z];
  const cutP = CUT;
  dir.add({ t0: 0, from: { pos: [-95, 14, 404], look: [-55, 6, 340] }, to: { pos: [32, 16, 296], look: [5, 32, 170] }, ease: ease.linear, push: 0.08, drift: 0.5 })
    .add({ t0: T0(1), path: t => { const u = prog(t, T0(1), D(1) + 0.1, ease.linear), F = chanAt(u), cx = F.x + 34, cz = F.z - 30;
      const y = Math.max(F.y + 18, ridge(cx, cz) + 22); return { pos: [cx, y, cz], look: [F.x, F.y + 2, F.z + 18] }; } })
    .add({ t0: T0(2), path: t => { const u = prog(t, T0(2), T1(3) - T0(2) + 0.1, ease.linear), a = lerp(-0.2, 2.0, u), r = lerp(19, 9, u), x = cutP.x + Math.sin(a) * r, z = cutP.z + Math.cos(a) * r;
      return { pos: [x, Math.max(H(x, z), cutP.y) + lerp(9, 4, u), z], look: [cutP.x, cutP.y + 1.2, cutP.z] }; } })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 270, radius2: 210, height: 120, height2: 90, a0: 1.25, a1: -0.15, lookY: 15 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [62, 28, 425], look: [0, 8, 220] }, to: { pos: [8, 64, 225], look: [0, 4, 20] }, ease: ease.linear, push: 0, drift: 0.45 })
    .add({ t0: T0(6), path: t => { const u = prog(t, T0(6), T1(7) - T0(6) + 0.1, ease.linear), x = lerp(12, 9, u), z = lerp(70, -150, u), zl = z - 45;
      const y = Math.max(H(x, z), H(x - 4, z), H(x, z - 5), H(x, z + 5)) + 6; return { pos: [x, y, z], look: [0, H(0, zl) + 2, zl] }; } })
    .add({ t0: T0(8), from: { pos: sec(-34, 2.8, 8), look: sec(-26, 1.6, -1) }, to: { pos: sec(-13, 1.9, 4.6), look: sec(-14.5, 1.5, -1) }, ease: ease.linear, push: 0.03, drift: 0.3 })
    .add({ t0: T0(9), from: { pos: pl(-62, 30, 28), look: pl(-36, 0, -2) }, to: { pos: pl(-14, 21, 22), look: pl(-16, 0, -4) }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(11), from: { pos: pl(-26, 30, 32), look: pl(-1, 0, 0) }, to: { pos: pl(9, 17, 21), look: pl(0, 0, -0.5) }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(13), orbit: { center: pl(0, 0, 0), radius: 30, radius2: 17, height: 28, height2: 15, a0: 0.9, a1: -0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), from: { pos: sec(-16, 4.5, 15), look: sec(-2, 2.5, -1) }, to: { pos: sec(9, 3.8, 10), look: sec(1, 2.4, -1) }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: sec(-6.5, 2.6, 7), look: sec(0, 1.7, -1) }, to: { pos: sec(4, 2.1, 5), look: sec(0, 1.5, -1) }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(16), from: { pos: sec(5.5, 2.2, 6.5), look: sec(0, 0.9, -1) }, to: { pos: sec(1.2, 1.4, 3.6), look: sec(0, 0.9, -1) }, push: 0.04, drift: 0.35 })
    .add({ t0: T0(17), path: t => { const u = clamp(uT(t), -40, 40); return { pos: sec(u - 9, 1.5, 17 - 2 * Math.sin((t - T0(17)) * 0.8)), look: sec(u + 1, -2.5, -1) }; } })
    .add({ t0: T0(18), from: { pos: sec(10, 0.5, 13), look: sec(22, -4, -1) }, to: { pos: sec(39, -4, 7), look: sec(43, -6, -1) }, ease: ease.linear, push: 0.03, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: above(36, 382, 15), look: [0, 10, 336] }, to: { pos: [130, 95, 480], look: [0, 45, 60] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(20), orbit: { center: [0, poles[10].top.y, 0], radius: 12, radius2: 9.5, height: 1.4, height2: 0.8, a0: -2.0, a1: 2.6, lookY: -2.2 }, ease: ease.linear, push: 0 });
  // custom path shots
  dir.shots.forEach(s => { if (s.path) { const q = s.path(s.t0); s.from = s.to = { pos: q.pos, look: q.look }; } });
  const apply0 = dir.apply.bind(dir);
  dir.apply = t => { const i = apply0(t), s = dir.shots[i]; if (s.path) { const { pos, look } = s.path(t); camera.position.set(...pos); camera.lookAt(...look); } return i; };

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, t0 = 0) => (W.find(w => w.s >= t0 - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([T0(0) + 0.05, at(/^1$|036/, T0(4)), at(/273/), at(/^20/, T0(10)), at(/^two/i, T0(12)), at(/^centimet/i), at(/^8|eight/i, T0(18)), at(/thousand/i, T0(18)), T0(2), T0(6), T0(9), T0(15) + 1.0, T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- overlays per frame (after the camera is placed) ----------------
  post.push(t => {
    show(L.chan, t, T0(1) + 0.5, T0(2), 0, 0.72, 0.06);
    show(L.cut, t, T0(3) + 1.3, T0(4), 0, 0.72, 0.075);
    show(L.len, t, T0(4) + 1.6, T0(5), 0, 0.7, 0.1);
    show(L.teams, t, T0(5) + 0.6, T0(6), 0, 0.72, 0.065);
    show(L.poles, t, T0(7) + 2.2, T0(8), 0, 0.72, 0.065);
    show(L.m273, t, T0(8) + 0.5, T0(9), 0, 0.72, 0.08);
    show(L.mud, t, T0(8) + 2.6, T0(9), 0, -0.62, 0.06);
    show(L.detour, t, T0(10) + 0.3, T0(11), 0, 0.72, 0.065);
    show(L.miss, t, T0(12) + 2.0, T0(13), 0, 0.72, 0.075);
    show(L.miss2, t, T0(12) + 3.6, T0(13), 0, -0.6, 0.08);
    show(L.zig, t, tMeet - 0.2, T0(14), 0, 0.72, 0.06);
    show(L.tall, t, T0(14) + 1.0, T0(15), 0, 0.72, 0.07);
    show(L.cm, t, T0(15) + 1.9, T0(16), 0, 0.72, 0.06);
    show(L.level, t, T0(17) + 0.5, T0(18), 0, 0.72, 0.06);
    show(L.slope, t, T0(17) + 2.4, T0(18), 0, -0.62, 0.06);
    show(L.m85, t, T0(18) + 0.9, T0(19), 0, 0.72, 0.08);
    show(L.yrs, t, at(/thousand/i, T0(18)) ?? T0(18) + 3.2, T0(19), 0, -0.62, 0.065);
    show(L.title, t, T0(19) + 0.5, T0(20), 0, 0.74, 0.08);
    show(L.sub, t, T0(19) + 1.1, T0(20), 0, 0.53, 0.05);
    placeAt(B.gus, gus.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0.09, t >= T0(16) + 0.7 && t < T0(17) ? pk(t, T0(16) + 0.7) : 0);
    placeAt(B.next, gus.position.clone().add(new THREE.Vector3(0, 1.7, 0)), 0.07, t >= T0(20) + 0.9 ? pk(t, T0(20) + 0.9) : 0);
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- self-check: camera never inside the mountain, houses or dioramas ----------------
  {
    const bad = [];
    for (let t = 0; t < DUR; t += 0.1) {
      dir.apply(t); const p = camera.position;
      if (Math.abs(p.x - SEC.x) < 70 && Math.abs(p.z - SEC.z) < 70) { const l = p.clone().sub(SEC); if (l.z < 1.2 && Math.abs(l.x) < 46 && l.y > -13 && l.y < 11.5) bad.push(`${t.toFixed(1)} sec`); }
      else if (Math.abs(p.x - PL.x) < 90 && Math.abs(p.z - PL.z) < 50) { if (p.y < PL.y + 3) bad.push(`${t.toFixed(1)} plan`); }
      else {
        if (p.y < H(p.x, p.z) + 3) bad.push(`${t.toFixed(1)} terrain ${(p.y - H(p.x, p.z)).toFixed(1)}`);
        for (const h of houses) if (Math.abs(p.x - h.x) < h.hw && Math.abs(p.z - h.z) < h.hd && p.y < h.top + 1.5) { bad.push(`${t.toFixed(1)} house`); break; }
      }
    }
    if (bad.length) console.error('CAMERA CLIP: ' + bad.join(', '));
    // clear line of sight on the close outdoor shots
    const occ = [terrain]; const chk = [[T0(2) + 0.1, T0(4) - 0.1], [T0(6) + 0.1, T0(8) - 0.1], [T0(20) + 0.1, DUR - 0.05]];
    for (const [a, b] of chk) for (let t = a; t < b; t += 0.25) { dir.apply(t); const f = new THREE.Vector3(); camera.getWorldDirection(f);
      const tgt = camera.position.clone().addScaledVector(f, 12); if (!kit.isClear(occ, camera.position.toArray(), tgt.toArray(), 0.5)) console.error(`BLOCKED view at ${t.toFixed(2)}`); }
  }

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.5, T0(4) + 1.6, T0(5) + 0.6, T0(8) + 0.5, T0(12) + 2.0, T0(14) + 1.0, T0(17) + 0.5, T0(18) + 0.9, T0(19) + 0.5, T0(16) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 0.9, type: 'thud' }, { t: tBreak, type: 'thud' }, { t: tMeet, type: 'ding' }, { t: T0(12) + 3.6, type: 'ding' });

  console.error(`eupalinos: ${houses.length} houses, ${secCells.length} section cells, ${planCells.length} plan cells, ${letters.length} letters`);
  return { director: dir, update: t => { updaters.forEach(f => f(t)); dir.apply(t); post.forEach(f => f(t)); }, sfx };
}

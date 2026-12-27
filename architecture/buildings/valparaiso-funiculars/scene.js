// Valparaíso funiculars — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, puffs, folk, boat, rockTex, corrugatedTex, texRep, fm } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- terrain: a narrow flat strip, then steep hills (cerros) split by ravines ----------------
  const ridge = x => 0.5 + 0.5 * Math.cos(2 * Math.PI * x / 70);      // 1 on hill spines (x = 0, ±70, ±140), 0 in ravines
  const slope = x => 0.7 + 0.45 * ridge(x);
  const cap = x => 55 + 30 * ridge(x);
  const wave = x => 3 * Math.sin(x / 23) * (1 - Math.exp(-((x / 12) ** 2)));
  const dOf = (x, z) => -z - 12 - wave(x);
  const h = (x, z) => {
    const d = dOf(x, z); if (d <= 0) return 0;
    const y = slope(x) * d, H = cap(x), k = H - 12;
    return y < k ? y : H - 12 * Math.exp(-(y - k) / 12);
  };
  const ZFOOT = -12;
  {
    const W = 680, Dp = 300, sx = 170, sz = 75;
    const g = new THREE.PlaneGeometry(W, Dp, sx, sz); g.rotateX(-Math.PI / 2); g.translate(0, 0, 20 - Dp / 2);
    const pa = g.attributes.position, col = [];
    const cLow = new THREE.Color(0xc9b48a), cHigh = new THREE.Color(0x9fae6a), cRock = new THREE.Color(0xa88f6e), c = new THREE.Color();
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i), y = h(x, z); pa.setY(i, y);
      const t = clamp(y / 70); c.copy(cLow).lerp(cHigh, t).lerp(cRock, 0.35 * (1 - ridge(x)) * clamp(y / 20));
      if (y < 0.01) c.set(0xd8cdb6);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.toNonIndexed(); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  // sea, quay, promenade, road
  kit.water(scene, [4000, 4000], [0, -1.2, 600]);
  kit.box(scene, [680, 1.4, 2], 0x9c9488, [0, -1.4, 20.5]);
  kit.box(scene, [680, 0.06, 6], 0x7d8288, [0, 0, 3]);            // road
  for (let x = -330; x < 330; x += 8) kit.box(scene, [3.5, 0.08, 0.25], 0xf4f1ea, [x, 0, 3]);
  kit.box(scene, [680, 0.1, 5], 0xcfc6b4, [0, 0, 13.5]);          // promenade

  // the flat strip ("el Plan"): one row of low buildings
  const rP = rng(21), planCol = [0xe9d8b8, 0xd9a07a, 0xf0e6d2, 0xb9c7c9, 0xe3b9a0, 0xcfd8c0];
  const avoidPlan = [0, -20, 28, -70, 70, -140, [104, 134], -9];
  for (let x = -320; x < 320; x += 11) {
    if (avoidPlan.some(a => Array.isArray(a) ? x > a[0] - 6 && x < a[1] + 6 : Math.abs(x - a) < 9)) continue;
    const hh = 6 + rP() * 6, w = 8 + rP() * 2;
    kit.box(scene, [w, hh, 6], planCol[(rP() * planCol.length) | 0], [x, 0, -7.5]);
    kit.box(scene, [w + 0.4, 0.5, 6.4], 0x8c6a55, [x, hh, -7.5]);
    for (let f = 1; f < hh / 3; f++) kit.box(scene, [w * 0.7, 1.0, 0.1], 0x3b4652, [x, f * 3 - 1.2, -4.45]);
  }
  // port cranes and quay context, west end
  for (const x of [-230, -205]) {
    const g = new THREE.Group(); g.position.set(x, 0, 16); scene.add(g);
    for (const dx of [-4, 4]) for (const dz of [-3, 3]) kit.box(g, [0.8, 22, 0.8], 0x3f7fb5, [dx, 0, dz]);
    kit.box(g, [10, 1.5, 34], 0x3f7fb5, [0, 22, 8]);
    kit.box(g, [4, 3, 4], 0xf2ece0, [0, 19, 0]);
  }
  const rT = rng(9);
  for (let i = 0; i < 26; i++) kit.tree(scene, [-300 + rT() * 600, 0, 11.2 + (rT() < 0.5 ? 0 : 4.6)], 0.9 + rT() * 0.5);

  // ---------------- funicular geometry ----------------
  const S0 = slope(0), TRACK = 1.7;
  const line = (x0, d0, d1) => {
    const s = slope(x0), a = V3(x0, s * d0 + 0.7, ZFOOT - d0), b = V3(x0, s * d1 + 0.7, ZFOOT - d1);
    return { x0, a, b, at: u => a.clone().lerp(b, u), len: a.distanceTo(b), ang: Math.atan(s) };
  };
  const ML = line(0, 1.6, 52);
  const ang = ML.ang;
  const railMat = kit.mat(0x4a4f55, { metalness: 0.4, roughness: 0.5 });
  const sleeperMat = kit.mat(0x6b5a48);
  function buildLine(L, opts = {}) {
    const g = new THREE.Group(); scene.add(g);
    const dir = L.b.clone().sub(L.a).normalize(), n = Math.ceil(L.len / 1.4);
    // track bed + sleepers (instanced)
    const bed = kit.box(g, [6.6, 0.5, L.len], 0x8a8178, [0, 0, 0], { center: true });
    bed.position.copy(L.a.clone().lerp(L.b, 0.5)).add(V3(0, -0.55, 0)); bed.rotation.x = L.ang;
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 0.18, 0.35), sleeperMat, n); const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { o.position.copy(L.at(i / n)).add(V3(0, -0.2, 0)); o.rotation.set(L.ang, 0, 0); o.updateMatrix(); sl.setMatrixAt(i, o.matrix); }
    sl.castShadow = true; g.add(sl);
    const rails = [];
    for (const tx of [-TRACK, TRACK]) for (const dx of [-0.6, 0.6]) {
      const off = V3(tx + dx, 0, 0);
      rails.push(kit.rod(g, L.a.clone().add(off).toArray(), L.b.clone().add(off).toArray(), 0.09, 0, { material: railMat }));
    }
    // stations
    const bot = new THREE.Group(); bot.position.copy(L.a).add(V3(0, -0.7, 2.5)); g.add(bot);
    kit.box(bot, [9, 5, 5], opts.stationColor ?? 0xf2e3c4, [0, 0, 0]); kit.box(bot, [9.6, 0.6, 5.6], 0x8c4b3a, [0, 5, 0]);
    kit.box(bot, [3, 3, 0.2], 0x2a2f35, [0, 0, 2.55]);
    const top = new THREE.Group(); top.position.copy(L.b).add(V3(0, -0.7, -3.5)); g.add(top);
    kit.box(top, [10, 7, 7], opts.stationColor ?? 0xf2e3c4, [0, -1, 0]); kit.box(top, [10.6, 0.6, 7.6], 0x8c4b3a, [0, 6, 0]);
    kit.box(top, [3, 3, 0.2], 0x2a2f35, [0, 1, 3.55]);
    return { g, rails, bed, sl, bot, top, dir };
  }
  // a cabin: vertical body on a sloped underframe. userData.people
  const cabinCols = [0xd6443a, 0x2f7fc1, 0xf2b632, 0x2fa37a];
  function cabin(parent, color, sc = 1) {
    const g = new THREE.Group(); parent.add(g);
    const frame = kit.box(g, [2.4, 0.4, 3.6], 0x2a2a2a, [0, 0, 0], { center: true }); frame.rotation.x = ang; frame.position.y = 0.1;
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [2.5, 2.9, 3.4], color, [0, 0.3, 0]);
    kit.box(body, [2.56, 1.0, 2.9], 0x9fc6dc, [0, 1.6, 0], { roughness: 0.3 });
    kit.box(body, [2.7, 0.25, 3.7], 0xf4f1ea, [0, 3.2, 0]);
    const ppl = []; for (let i = 0; i < 3; i++) ppl.push(kit.person(body, [(i - 1) * 0.6, 0.5, (i % 2 - 0.5) * 1.2], 0.85));
    g.scale.setScalar(sc); g.userData = { body, ppl };
    return g;
  }
  const main = buildLine(ML);
  const cabA = cabin(scene, cabinCols[0]), cabB = cabin(scene, cabinCols[1]);
  const placeCab = (c, L, tx, u) => { c.position.copy(L.at(u)).add(V3(tx, 0.15, 0)); };
  // top wheel (pulley) and cables
  const wheelG = new THREE.Group(); wheelG.position.copy(ML.b).add(V3(0, 1.2, -1.5)); wheelG.rotation.x = ang - Math.PI / 2; scene.add(wheelG);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(TRACK + 0.15, TRACK + 0.15, 0.35, 20), kit.mat(0xd8a23a, { metalness: 0.5, roughness: 0.4 }));
  wheel.castShadow = true; wheelG.add(wheel);
  for (let k = 0; k < 4; k++) { const sp = kit.box(wheel, [TRACK * 2, 0.38, 0.22], 0x6b4a1e, [0, -0.19, 0]); sp.rotation.y = k * Math.PI / 4; }
  const cableMat = kit.mat(0x222222, { unique: true, emissive: 0xffb02e, emissiveIntensity: 0 });
  const cabA_c = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: cableMat });
  const cabB_c = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: cableMat });
  const setRod = (m, A, B) => { m.position.copy(A); const d = B.clone().sub(A); m.scale.set(1, Math.max(0.01, d.length()), 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); };
  // engine at the top station (monster engine, later steam/electric)
  const EP = ML.b.clone().add(V3(-11, -0.7, -3));
  const engine = new THREE.Group(); engine.position.copy(EP); scene.add(engine);
  kit.box(engine, [7, 0.6, 8], 0x6a6f75, [0, -0.3, 0]);
  const engBody = new THREE.Group(); engine.add(engBody);
  kit.box(engBody, [4.5, 4.2, 6], 0x7a2f28, [0, 0, 0]);
  const fly = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 18), kit.mat(0x30343a, { metalness: 0.5 })); fly.rotation.z = Math.PI / 2; fly.position.set(2.7, 2.8, 0); fly.castShadow = true; engBody.add(fly);
  for (let k = 0; k < 3; k++) { const sp = kit.box(fly, [0.3, 0.55, 5.0], 0xd8a23a, [0, -0.27, 0]); sp.rotation.y = k * Math.PI / 3; }
  const chimney = kit.box(engBody, [1.1, 5, 1.1], 0x3b3b3b, [-1.2, 4.2, -1.8]);
  const coil = kit.box(engBody, [2.6, 1.6, 2.6], 0x2f6fb5, [0, 4.2, 1.2], { unique: true, emissive: 0x58c8ff, emissiveIntensity: 0 });
  const steam = puffs(scene, 40, 0xf4f4f4, { opacity: 0.85 });
  const waterDrops = puffs(scene, 50, 0x3c9bd6, { geo: new THREE.SphereGeometry(0.16, 6, 4) });
  const tank = kit.box(scene, [2.2, 1, 2.8], 0x2b8fd6, [0, 0, 0], { unique: true, roughness: 0.2 }); tank.visible = false;
  const pipe = kit.rod(scene, ML.b.clone().add(V3(-1.7, 5.5, -1)).toArray(), ML.b.clone().add(V3(-1.7, 5.5, 1.6)).toArray(), 0.25, 0x5b6168);

  // ---------------- other funicular lines (S9 onward) ----------------
  const otherX = [-140, -70, 70, -105];
  const others = otherX.map((x, k) => {
    const L = line(x, 1.6, k === 3 ? 44 : 46);
    const b = buildLine(L, { stationColor: [0xf0d9a8, 0xe6c3c3, 0xcde0d6, 0xe8e0b0][k] });
    const ca = cabin(scene, cabinCols[(k + 2) % 4]), cb = cabin(scene, cabinCols[(k + 3) % 4]);
    [b.g, ca, cb].forEach(o => (o.visible = false));
    return { L, b, ca, cb, k };
  });

  // ---------------- Polanco: sheer cliff, tunnel, vertical shaft, tower ----------------
  const XC = 119, CF = -13, CH = 62;
  const rockT = rockTex(rng, 5);
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0xf2e6d2, map: texRep(rockT, 2, 3), roughness: 0.95, transparent: true, opacity: 1, flatShading: true });
  const cliff = kit.box(scene, [30, CH, 80], 0, [XC, 0, CF - 40], { material: cliffMat });
  { const rr = rng(77); for (let i = 0; i < 14; i++) { const w = 4 + rr() * 7, hh = 6 + rr() * 16, side = i % 2 ? 1 : -1;
    const b = kit.box(scene, [w, hh, 4 + rr() * 5], 0, [XC + side * (13 + rr() * 3), rr() * (CH - hh), CF - 6 - rr() * 30], { material: cliffMat }); b.rotation.y = rr() * 0.6; } }
  const tunnel = new THREE.Group(); scene.add(tunnel);
  kit.box(tunnel, [4.4, 4.4, 0.6], 0xc9b79a, [XC, 0, CF + 0.2]);
  const mouth = kit.box(tunnel, [3, 3.2, 0.3], 0x15181b, [XC, 0, CF + 0.55]);
  const SZ = CF - 14;
  const tube = kit.box(scene, [3, 3.2, 14], 0x2a2e33, [XC, 0, CF - 7], { unique: true, emissive: 0xffc25a, emissiveIntensity: 0.15 });
  const shaft = kit.box(scene, [4.2, CH, 4.2], 0xffe2a0, [XC, 0, SZ], { unique: true, transparent: true, opacity: 0.45, emissive: 0xffc25a, emissiveIntensity: 0.35 });
  const tower = new THREE.Group(); scene.add(tower);
  kit.box(tower, [6, 12, 6], 0xe9e2d4, [XC, CH, SZ]); kit.box(tower, [6.8, 0.6, 6.8], 0x8c4b3a, [XC, CH + 12, SZ]);
    const vcab = new THREE.Group(); scene.add(vcab);
  kit.box(vcab, [2.6, 3, 2.6], 0xd6443a, [0, 0, 0]); kit.box(vcab, [2.66, 1, 2.2], 0x9fc6dc, [0, 1.6, 0], { roughness: 0.3 });
  kit.person(vcab, [0, 0.1, 0], 0.85);
  // failed rails for S10
  const failG = new THREE.Group(); failG.position.set(XC, 0, CF + 8); scene.add(failG);
  const failRails = [-1.2, 1.2].map(dx => kit.rod(failG, [dx, 0, 0], [dx, CH - 4, -8], 0.12, 0, { material: railMat }));
  const warnFail = kit.label(scene, '!', [XC + 6, 40, CF + 6], 7, { color: '#ff8a1e', stroke: '#ffffff' });
  const lbl60 = kit.label(scene, '60 m', [XC - 9, 46, SZ + 4], 5.5);
  const lblTunnel = kit.label(scene, 'TUNNEL', [XC - 2, 9, CF + 6], 3.0);

  // ---------------- houses ----------------
  const XS = [-20, 28];                                            // stairway lines
  const lineXs = [0, ...otherX];
  const blocked = (x, z, w) => {
    if (lineXs.some(lx => Math.abs(x - lx) < w / 2 + 5.5)) return true;
    if (XS.some(sx => Math.abs(x - sx) < w / 2 + 3.2)) return true;
    if (x > XC - 15 - w / 2 - 2 && x < XC + 15 + w / 2 + 2 && z > -100) return true;
    if (Math.abs(x - EP.x) < 10 && Math.abs(z - EP.z) < 10) return true;
    return false;
  };
  const corr = corrugatedTex();
  const houseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texRep(corr, 3, 1), roughness: 0.7, metalness: 0.15 });
  const roofMat = kit.mat(0x9b5b45, { roughness: 0.8 });
  const stiltMat = kit.mat(0x5d5248);
  const winMat = kit.mat(0x2d3a46, { roughness: 0.3 });
  const bright = [0xe8423f, 0xf2b632, 0x3fa7d6, 0x6cc36a, 0xe86aa6, 0xf28c38, 0x8a6fd1, 0x2fb5a0, 0xffe066, 0x4f7fe0];
  const GREY = 0x9aa0a6, GUSGREY = 0x8d95a3;
  // demo cluster (S12-S14, S17): separate meshes so they can be built and painted
  const demoSpots = [];
  for (const dx of [-52, -43, -34]) for (const dd of [11, 18, 25]) demoSpots.push([dx, dd]);
  const rH = rng(42), H_ = [];
  for (let gx = -320; gx <= 320; gx += 9) for (let dd = 1.5; dd < 95; dd += 7) {
    const x = gx + (rH() - 0.5) * 2.5, d = dd + (rH() - 0.5) * 1.5, z = ZFOOT - d - wave(x);
    if (h(x, z) > cap(x) - 5) continue;
    const w = 6 + rH() * 2, dep = 5 + rH() * 1.2, hh = 3.8 + rH() * 3;
    if (blocked(x, z, w)) continue;
    if (demoSpots.some(([sx, sd]) => Math.abs(x - sx) < 8 && Math.abs(d - sd) < 6)) continue;
    H_.push({ x, z, w, dep, hh, col: bright[(rH() * bright.length) | 0] });
  }
  const houseInfo = h0 => {
    const yb = h(h0.x, h0.z - h0.dep / 2) - 0.4, yf = h(h0.x, h0.z + h0.dep / 2);
    return { yb, stilt: Math.max(0, yb - yf) };
  };
  const NH = H_.length;
  const hBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), houseMat, NH);
  const hRoof = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofMat, NH);
  const hWin = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), winMat, NH * 2);
  const hStilt = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), stiltMat, NH * 2);
  {
    const o = new THREE.Object3D(), c = new THREE.Color(); let ns = 0;
    H_.forEach((q, i) => {
      const { yb, stilt } = houseInfo(q);
      o.position.set(q.x, yb, q.z); o.rotation.set(0, 0, 0); o.scale.set(q.w, q.hh, q.dep); o.updateMatrix(); hBody.setMatrixAt(i, o.matrix); hBody.setColorAt(i, c.set(q.col));
      o.position.set(q.x, yb + q.hh + 0.2, q.z); o.rotation.set(-0.12, 0, 0); o.scale.set(q.w + 0.6, 0.25, q.dep + 0.8); o.updateMatrix(); hRoof.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 2; k++) { o.position.set(q.x + (k - 0.5) * q.w * 0.45, yb + q.hh * 0.55, q.z + q.dep / 2 + 0.03); o.rotation.set(0, 0, 0); o.scale.set(1.2, 1.3, 0.1); o.updateMatrix(); hWin.setMatrixAt(i * 2 + k, o.matrix); }
      if (stilt > 0.6) for (let k = 0; k < 2; k++) { o.position.set(q.x + (k - 0.5) * (q.w - 0.6), yb - stilt - 0.3, q.z + q.dep / 2 - 0.3); o.scale.set(0.3, stilt + 0.3, 0.3); o.updateMatrix(); hStilt.setMatrixAt(ns++, o.matrix); }
    });
    hStilt.count = ns;
    [hBody, hRoof, hStilt].forEach(m => { m.castShadow = m.receiveShadow = true; scene.add(m); }); scene.add(hWin);
  }
  // demo houses
  const demo = demoSpots.map(([x, d], k) => {
    const z = ZFOOT - d - wave(x), q = { x, z, w: 7, dep: 5.5, hh: 4.6 + (k % 3) * 0.7 };
    const { yb, stilt } = houseInfo(q);
    const g = new THREE.Group(); g.position.set(x, yb, z); scene.add(g);
    const m = new THREE.MeshStandardMaterial({ color: GREY, map: texRep(corr, 3, 1), roughness: 0.6, metalness: 0.25 });
    const shell = new THREE.Group(); g.add(shell);
    const frame = kit.box(g, [q.w - 0.4, q.hh - 0.2, q.dep - 0.4], 0xb08a62, [0, 0, 0]);
    const walls = [];
    // four corrugated wall sheets + roof
    for (const [sx, sz, wx, wz] of [[0, q.dep / 2, q.w, 0.15], [0, -q.dep / 2, q.w, 0.15], [q.w / 2, 0, 0.15, q.dep], [-q.w / 2, 0, 0.15, q.dep]]) {
      const wm = kit.box(shell, [wx, q.hh, wz], 0, [sx, 0, sz], { material: m }); walls.push(wm);
    }
    const roof = kit.box(shell, [q.w + 0.6, 0.25, q.dep + 0.8], 0x9b5b45, [0, q.hh + 0.1, 0]); roof.rotation.x = -0.12;
    const wins = [-1, 1].map(s => kit.box(shell, [1.2, 1.3, 0.1], 0x2d3a46, [s * q.w * 0.22, q.hh * 0.45, q.dep / 2 + 0.1]));
    const stilts = [];
    for (const sx of [-q.w / 2 + 0.3, 0, q.w / 2 - 0.3]) stilts.push(kit.box(g, [0.32, 1, 0.32], 0x5d5248, [sx, 0, q.dep / 2 - 0.3]));
    stilts.forEach(s => { s.geometry.translate(0, 0.5, 0); s.position.y = -stilt - 0.3; });
    return { g, m, shell, walls, roof, stilts, stilt, q, yb, col: k === 7 ? GUSGREY : bright[(k * 3 + 1) % bright.length], roofY: yb + q.hh + 0.35 };
  });
  const gusHouse = demo[7];
  const GF = V3(demo[4].q.x, demo[4].roofY, demo[4].q.z);

  // ---------------- stairways (painted steps, instanced, revealed bottom-up) ----------------
  const stairs = XS.map((sx, si) => {
    const steps = []; const s = slope(sx);
    for (let d = 0; d < 70; d += 0.55) { const z = ZFOOT - d - wave(sx), y = h(sx, z); if (y > cap(sx) - 8) break; steps.push({ d, z, y }); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.45, 0.6), kit.mat(0xffffff), steps.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    steps.forEach((st, i) => { o.position.set(sx, st.y + 0.1, st.z); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(bright[Math.floor(i / 6) % bright.length]).lerp(new THREE.Color(0xffffff), 0.15)); });
    im.castShadow = im.receiveShadow = true; scene.add(im);
    const rails = [-1.5, 1.5].map(dx => { const a = steps[0], b = steps[steps.length - 1]; return kit.rod(scene, [sx + dx, a.y + 1.1, a.z], [sx + dx, b.y + 1.1, b.z], 0.06, 0x3a3f47); });
    const pos = d => { const z = ZFOOT - d - wave(sx); return V3(sx, h(sx, z) + 0.35, z); };
    return { sx, im, steps, rails, pos, n: steps.length };
  });
  // climbers with shopping bags
  const climbers = [];
  stairs.forEach((st, si) => {
    for (let k = 0; k < 9; k++) {
      const f = folk(kit, scene, { shirt: bright[(k * 3 + si) % bright.length], pants: [0x3a3f47, 0x5b4a3a, 0x2f4f6f][k % 3], seed: k * 1.3 + si, scale: 1.05 });
      const bag = kit.box(f.userData.arms[0], [0.35, 0.45, 0.25], 0xf4f1ea, [0, -1.0, 0]);
      climbers.push({ f, st, d0: 2 + k * 6.5 + si * 2, v: 0.55 + (k % 3) * 0.12, side: (k % 2 ? 0.6 : -0.6), bag });
    }
  });
  const sweat = puffs(scene, 30, 0x8fd3ff, { geo: new THREE.SphereGeometry(0.08, 6, 4) });

  // ---------------- street life: cars, promenade walkers, ships ----------------
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0), lane: n % 2, x0: n * 31, v: n % 2 ? 9 : -8 });
  const walkers = [];
  for (let n = 0; n < 40; n++) { const f = folk(kit, scene, { shirt: bright[n % bright.length], seed: n * 0.7 }); walkers.push({ f, x0: -240 + n * 12, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.2), z: 12 + (n % 3) * 1.4 }); }
  const ship = new THREE.Group(); scene.add(ship);
  kit.box(ship, [70, 7, 13], 0x2f3e52, [0, -2, 0]); kit.box(ship, [70.4, 1, 13.4], 0xb8433a, [0, -1.6, 0]);
  kit.box(ship, [10, 9, 11], 0xf2ece0, [-26, 5, 0]);
  const rC = rng(4);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < 2; l++) kit.box(ship, [6, 2.5, 5], [0xd6443a, 0x2f7fc1, 0xf2b632, 0x2fa37a, 0xe86aa6][(rC() * 5) | 0], [-14 + i * 6.5, 5 + l * 2.5, (j - 0.5) * 5.4]);
  const boats = [];
  for (let n = 0; n < 7; n++) boats.push({ b: boat(kit, scene, [0xffffff, 0xd6443a, 0x2f7fc1, 0xf2b632][n % 4], n), x0: -200 + n * 60, z: 32 + (n % 3) * 9, v: (n % 2 ? 2.2 : -1.8) });

  // ---------------- Gus + overlays ----------------
  const GS = 0.9;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gWings = gus.children.filter(o => o.isGroup);
  const bGus = kit.bubble(scene, 'Perfect.', [0, 0, 0], 1.3);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.75);
  const warnEng = kit.label(scene, '!', [EP.x, EP.y + 11, EP.z], 4.5, { color: '#ff8a1e', stroke: '#ffffff' });
  const lbl1883 = kit.label(scene, '1883', [12, 46, ML.at(0.5).z + 6], 6);
  const lblBal = kit.label(scene, 'BALANCED', [0, 0, 0], 5);
  const lblDiff = kit.label(scene, 'MOTOR: JUST THE DIFFERENCE', [0, 0, 0], 3.4);
  const lblWater = kit.label(scene, 'WATER POWER', [0, 0, 0], 1.8);
  const lblSteam = kit.label(scene, 'STEAM', [EP.x, EP.y + 14, EP.z], 2.4);
  const lblElec = kit.label(scene, 'ELECTRIC', [EP.x, EP.y + 14, EP.z], 2.4, { color: '#bff0ff' });
  const lbl30 = kit.label(scene, '≈ 30 LINES', [0, 118, -60], 18);
  const L70 = others[2].L;
  const lbl45 = kit.label(scene, '≈ 45°', [L70.x0 + 10, L70.at(0.55).y + 8, L70.at(0.55).z], 6);
  const lblBallast = kit.label(scene, 'SHIP BALLAST METAL', [0, 0, 0], 3.2);
  const lblWH = kit.label(scene, 'WORLD HERITAGE', [0, 120, -40], 17);
  const lbl2003 = kit.label(scene, '2003', [0, 88, -40], 15);
  const title = kit.label(scene, 'VALPARAÍSO', [0, 0, 0], 9);
  const sub = kit.label(scene, 'Funiculars · Chile', [0, 0, 0], 5.2);
  const overlays = [bGus, nextB, warnEng, lbl1883, lblBal, lblDiff, lblWater, lblSteam, lblElec, lbl30, lbl45, lblBallast, lblWH, lbl2003, title, sub, warnFail, lbl60, lblTunnel];
  overlays.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const showPop = (o, t, a, b, dur = 0.4) => { if (t >= a && t < b) kit.popScale(o, prog(t, a, dur, ease.back)); else o.visible = false; };
  const between = (t, a, b) => t >= a && t < b;
  const pingpong = (t, per) => { const x = (t / per) % 2; return ease.smooth(x < 1 ? x : 2 - x); };

  // main line state: uA = cabin A along the line (0 bottom..1 top); B sits at 1-uA when it exists
  function mainState(t) {
    if (t < T0(3)) return { on: false };
    if (t < T0(5)) {
      const lay = prog(t, T0(3) + 0.2, 1.6, ease.out);
      if (t < T0(4)) return { on: true, lay, single: true, uA: 0.02 + 0.32 * prog(t, T0(3) + 1.6, D(3) - 1.6, ease.inOut) };
      return { on: true, lay: 1, single: true, uA: 0.34 + 0.1 * prog(t, T0(4), D(4), ease.linear) + Math.sin(t * 40) * 0.002, strain: true };
    }
    if (t < T0(7)) return { on: true, lay: 1, uA: 0.02 + 0.96 * prog(t, T0(5) + 0.6, D(5) + D(6) - 1.0, ease.inOut) };
    if (t < T0(8)) { const k = prog(t, T0(7) + 1.8, D(7) - 1.9, ease.inOut); return { on: true, lay: 1, uA: 0.02 + 0.96 * k, water: 1 - prog(t, T0(7) + 1.8 + (D(7) - 1.9) * 0.85, 0.5), fill: prog(t, T0(7) + 0.2, 1.6, ease.out) }; }
    return { on: true, lay: 1, uA: 0.02 + 0.96 * (1 - pingpong(t - T0(8), 7.5)) };
  }

  // ---------------- timeline ----------------
  on(t => {
    sun.target.position.set(0, 20, -40); sun.position.set(130, 210, 100);
    setGolden(prog(t, T0(16) - 0.2, 1.4));

    // street life
    cars.forEach(c => { const x = -330 + (((c.x0 + c.v * t) % 660) + 660) % 660; c.c.position.set(x, 0, c.lane ? 1.4 : 4.6); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { const x = -250 + (((w.x0 + 250 + w.v * t) % 500) + 500) % 500; w.f.position.set(x, 0.05, w.z); w.f.rotation.y = w.v > 0 ? 0 : Math.PI; w.f.userData.walk(t, true, 7, 0.45); });
    ship.position.set(-220 + t * 3.2, 0, 95);
    boats.forEach(b => { const x = -300 + (((b.x0 + 300 + b.v * t) % 600) + 600) % 600; b.b.position.set(x, -1.0, b.z); b.b.rotation.y = b.v > 0 ? 0 : Math.PI; b.b.userData.bob(t); });

    // stairways extrude in S1 (hidden before), climbers
    const sReveal = t < T0(1) ? 1 : prog(t, T0(1) + 0.1, 2.2, ease.out);
    stairs.forEach(st => { st.im.count = Math.max(1, Math.floor(st.n * sReveal)); st.rails.forEach(r => kit.growRod(r, sReveal)); });
    const tired = between(t, T0(2), T0(3)) ? 1 : 0;
    climbers.forEach((c, n) => {
      const L = c.st.steps[c.st.n - 1].d - 2;
      const v = tired ? c.v * 0.35 : c.v;
      const d = ((c.d0 + v * t) % L + L) % L;
      const revealD = c.st.steps[Math.min(c.st.n - 1, Math.max(0, Math.floor(c.st.n * sReveal) - 1))].d;
      c.f.visible = d < revealD - 1 || sReveal >= 1;
      const p = c.st.pos(d); c.f.position.set(p.x + c.side, p.y, p.z); c.f.rotation.y = Math.PI / 2;
      c.f.userData.walk(t, true, tired ? 3.5 : 6, tired ? 0.3 : 0.5);
      c.f.userData.body.rotation.z = tired ? -0.35 : -0.12;                // lean into the climb
    });
    sweat.userData.update(t, (i) => {
      if (!tired) return null; const c = climbers[i % climbers.length]; const ph = ((t * 1.3 + i * 0.37) % 1);
      const p = c.f.position; return [p.x + 0.25 + ph * 0.3, p.y + 1.9 + ph * 0.5 - ph * ph * 1.2, p.z + 0.2, 1 - ph];
    });

    // main funicular
    const ms = mainState(t);
    main.g.visible = ms.on; [cabA, cabB, wheelG, cabA_c, cabB_c, pipe].forEach(o => (o.visible = ms.on));
    if (ms.on) {
      main.rails.forEach((r, i) => kit.growRod(r, clamp(ms.lay * 1.1 - (i % 2) * 0.05)));
      main.sl.count = Math.max(1, Math.floor(main.sl.instanceMatrix.count * ms.lay)); main.bed.scale.z = Math.max(0.01, ms.lay); main.bed.position.copy(ML.a.clone().lerp(ML.b, ms.lay / 2)).add(V3(0, -0.55, 0));
      main.top.visible = ms.lay > 0.95; main.bot.visible = true;
      const shake = ms.strain ? Math.sin(t * 37) * 0.06 : 0;
      cabA.visible = ms.lay > 0.9; placeCab(cabA, ML, TRACK, ms.uA); cabA.userData.body.position.x = shake;
      cabB.visible = !ms.single && ms.lay > 0.9; placeCab(cabB, ML, -TRACK, 1 - ms.uA);
      if (ms.single) cabB.visible = false;
      const top = wheelG.position;
      setRod(cabA_c, cabA.position.clone().add(V3(0, 0.3, 0)), top.clone().add(V3(TRACK, 0, 0)));
      setRod(cabB_c, cabB.position.clone().add(V3(0, 0.3, 0)), top.clone().add(V3(-TRACK, 0, 0)));
      cabA_c.visible = cabA.visible; cabB_c.visible = cabB.visible;
      wheel.rotation.y = ms.uA * ML.len / (TRACK + 0.15);
      cableMat.emissiveIntensity = between(t, T0(6), T0(7)) ? 0.6 + 0.6 * Math.sin(t * 6) : 0;
      // water tank under the top cabin (B is at the top at the start of S7)
      tank.visible = ms.fill != null && ms.fill > 0.01 && ms.water > 0.01;
      if (tank.visible) { tank.scale.y = Math.max(0.05, ms.fill * ms.water) * 1.4; tank.position.copy(cabB.position).add(V3(0, -0.4 + tank.scale.y * 0.5 - 0.5, 0)); }
      pipe.visible = between(t, T0(7), T0(8));
    }
    waterDrops.userData.update(t, i => {
      if (!between(t, T0(7) + 0.1, T0(7) + 2.0)) return null; const ph = ((t * 2.2 + i / 50) % 1);
      const s = ML.b.clone().add(V3(-TRACK, 5.3, 2.2)); return [s.x + Math.sin(i) * 0.2, s.y - ph * 3.2, s.z + Math.cos(i * 3) * 0.2 - 0.6, 1];
    });
    // engine: shaking monster in S4, steam then electric in S8
    engine.visible = t >= T0(4);
    const shakeE = between(t, T0(4), T0(5)) ? 1 : 0;
    engBody.position.set(Math.sin(t * 41) * 0.12 * shakeE, Math.abs(Math.sin(t * 29)) * 0.15 * shakeE, 0);
    fly.rotation.x = t * (shakeE ? 2 : 6);
    const steamOn = between(t, T0(4), T0(8) + D(8) * 0.5);
    const elec = t >= T0(8) + D(8) * 0.5 ? 1 : 0;
    chimney.visible = !elec || t >= T0(9);
    coil.visible = elec > 0; coil.material.emissiveIntensity = elec ? 0.8 + 0.6 * Math.sin(t * 9) : 0;
    steam.userData.update(t, i => {
      if (!steamOn || !engine.visible) return null; const ph = ((t * 0.9 + i / 40) % 1);
      const c = EP.clone().add(V3(-1.2, 9.4, -1.8)); return [c.x + Math.sin(i * 2.1) * ph * 2.5, c.y + ph * 9, c.z + Math.cos(i * 1.3) * ph * 2.5, 0.6 + ph * 2.2];
    });

    // other lines pop in during S9, then keep running
    others.forEach((o, k) => {
      const ta = T0(9) + 0.3 + k * 0.45; const vis = t >= ta;
      [o.b.g, o.ca, o.cb].forEach(m => (m.visible = vis));
      if (!vis) return;
      const s = prog(t, ta, 0.5, ease.back); o.b.g.scale.set(1, Math.max(0.01, s), 1);
      o.b.g.position.y = (1 - s) * 0;
      const u = 0.03 + 0.94 * pingpong(t + k * 2.3, 6.5 + k);
      placeCab(o.ca, o.L, TRACK, u); placeCab(o.cb, o.L, -TRACK, 1 - u); o.ca.scale.setScalar(s); o.cb.scale.setScalar(s);
    });

    // Polanco
    const xr = between(t, T0(11) + 1.0, T0(12)) ? prog(t, T0(11) + 1.0, 0.6) : 0;
    cliffMat.opacity = 1 - 0.8 * xr; cliffMat.depthWrite = xr < 0.5;
    const bore = prog(t, T0(11) + 0.2, 1.2, ease.out);
    tunnel.visible = t >= T0(11); mouth.scale.set(Math.max(0.01, bore), Math.max(0.01, bore), 1);
    tube.visible = xr > 0.3; shaft.visible = xr > 0.3;
    tower.visible = t >= T0(11) + 1.0; if (tower.visible) tower.scale.y = Math.max(0.01, prog(t, T0(11) + 1.0, 0.8, ease.back));
    vcab.visible = t >= T0(11) + 1.0;
    {
      const k = t < T0(12) ? prog(t, T0(11) + 1.6, D(11) - 1.9, ease.inOut) : pingpong(t - T0(12), 6);
      if (t < T0(11) + 1.6) vcab.position.set(XC, 0, CF - lerp(0, 13.5, prog(t, T0(11) + 1.0, 0.6)));
      else vcab.position.set(XC, 0.2 + k * (CH + 8), SZ);
    }
    // failing rails S10
    failG.visible = between(t, T0(10), T0(11) + 0.2);
    if (failG.visible) {
      const g = prog(t, T0(10) + 0.3, 1.2, ease.out); failRails.forEach(r => kit.growRod(r, g));
      const fall = prog(t, T0(10) + 1.9, 1.1, ease.in); failG.rotation.x = fall * 1.25 + Math.sin(t * 30) * 0.02 * (g >= 1 && fall < 0.01 ? 1 : 0);
    }
    showPop(warnFail, t, T0(10) + 1.6, T0(11));
    showPop(lblTunnel, t, T0(11) + 0.5, T0(11) + 1.6);
    showPop(lbl60, t, T0(11) + 2.0, T0(12));

    // demo houses: S12 stilts grow + sheets slide on; S13 painted one by one; Gus's stays grey
    demo.forEach((dh, k) => {
      const built = t < T0(12) ? 1 : prog(t, T0(12) + 0.3 + k * 0.18, 0.7, ease.out);
      const clad = t < T0(12) ? 1 : prog(t, T0(12) + 1.6 + k * 0.25, 0.6, ease.out);
      dh.stilts.forEach(s => { s.scale.y = Math.max(0.01, dh.stilt + 0.3) * Math.max(0.01, built); });
      dh.shell.visible = clad > 0.01; dh.shell.scale.y = Math.max(0.01, clad); dh.shell.position.y = (1 - clad) * 3;
      const paintT = T0(13) + 0.3 + k * 0.28;
      const pk = t < T0(12) ? 1 : (k === 7 ? 0 : prog(t, paintT, 0.35));
      dh.m.color.set(GREY).lerp(new THREE.Color(dh.col), pk);
      if (k === 7) dh.m.color.set(t < T0(13) && t >= T0(12) ? GREY : GUSGREY);
    });
    lblBallast.position.set(-43, demo[4].yb + 10, demo[4].q.z); showPop(lblBallast, t, T0(12) + 2.4, T0(13));

    // labels on the funicular beats
    showPop(lbl1883, t, T0(3) + 0.4, T0(4));
    showPop(warnEng, t, T0(4) + 0.8, T0(5));
    const mid = ML.at(0.5);
    lblBal.position.set(0, mid.y + 13, mid.z); lblDiff.position.set(0, mid.y + 13, mid.z);
    showPop(lblBal, t, T0(6) + 0.2, T0(6) + 1.6); showPop(lblDiff, t, T0(6) + 1.6, T0(7));
    lblWater.position.copy(cabB.position).add(V3(0, 7, 0)); showPop(lblWater, t, T0(7) + 0.4, T0(7) + 2.8);
    showPop(lblSteam, t, T0(8) + 0.3, T0(8) + D(8) * 0.5); showPop(lblElec, t, T0(8) + D(8) * 0.5, T0(9));
    showPop(lbl30, t, T0(9) + 0.3, T0(9) + 2.2); showPop(lbl45, t, T0(9) + 2.4, T0(10));
    showPop(lblWH, t, T0(15) + 0.5, T0(16)); showPop(lbl2003, t, T0(15) + 2.4, T0(16));

    // Gus: S14 hop tour over the bright houses, settles on the grey one; S17 final
    let gOn = false;
    const tour = [demo[0], demo[3], demo[1], demo[4], demo[8], gusHouse];
    if (between(t, T0(14), T0(15))) {
      gOn = true; gus.scale.setScalar(GS);
      const n = tour.length - 1, tt = clamp((t - T0(14) - 0.2) / (D(14) - 1.6)), seg = Math.min(n - 1, Math.floor(tt * n)), f = tt * n - seg;
      const A = tour[seg], B = tour[seg + 1];
      const pa = V3(A.q.x, A.roofY, A.q.z), pb = V3(B.q.x, B.roofY, B.q.z);
      const hop = clamp((f - 0.45) / 0.55);
      const p = pa.clone().lerp(pb, ease.inOut(hop)); p.y += Math.sin(hop * Math.PI) * 2.2;
      if (tt >= 1) p.set(gusHouse.q.x, gusHouse.roofY, gusHouse.q.z);
      gus.position.copy(p);
      const look = Math.atan2(-(pb.z - pa.z), pb.x - pa.x);
      gus.rotation.set(0, hop > 0 && tt < 1 ? look : (tt >= 1 ? -Math.PI / 2 + 0.6 : look + Math.sin(t * 7) * 0.6), 0);    // head-shake inspecting each roof
      gus.userData.flap(t, hop > 0.02 && hop < 0.98 && tt < 1);
      if (!(hop > 0.02 && hop < 0.98 && tt < 1)) gWings.forEach(w => (w.rotation.x = 0.95 * w.userData.side));
      bGus.position.set(gusHouse.q.x - 0.4, gusHouse.roofY + 1.9, gusHouse.q.z + 0.4);
      showPop(bGus, t, T0(14) + D(14) - 1.2, T0(15));
    } else bGus.visible = false;
    if (t >= T0(17) - 0.02) {
      gOn = true; gus.scale.setScalar(1.0);
      gus.position.set(GF.x, GF.y + Math.max(0, Math.sin(t * 5.5)) * 0.22, GF.z);
      gus.rotation.set(0, -Math.PI / 2 + 0.75 + Math.sin(t * 3.1) * 0.3, 0);
      gWings.forEach(w => (w.rotation.x = (0.95 + 0.1 * Math.max(0, Math.sin(t * 5))) * w.userData.side));
      const cr = V3().setFromMatrixColumn(camera.matrixWorld, 0), cu = V3().setFromMatrixColumn(camera.matrixWorld, 1);
      nextB.position.copy(gus.position).addScaledVector(cr, 0.8).addScaledVector(cu, 1.0);
      showPop(nextB, t, T0(17) + 0.5, 1e9);
    } else nextB.visible = false;
    gus.visible = gOn;

    // reveal titles
    const tp = ML.at(0.6);
    title.position.set(tp.x, tp.y + 34, tp.z); sub.position.set(tp.x, tp.y + 18, tp.z);
    showPop(title, t, T0(16) + 0.5, T0(17)); showPop(sub, t, T0(16) + 1.0, T0(17));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const A0 = ML.a, B0 = ML.b, MID = ML.at(0.5);
  const st0 = stairs[0];
  const dc = V3(-43, demo[4].yb + 2, demo[4].q.z);
  dir.follow(0, (t, u) => { const y = lerp(14, 50, u), x = lerp(-36, -50, u), sh = slope(x), zf = -12 - y / sh; return { pos: [x + 6, y + 1, zf + 25 - u * 6], look: [x, y + 4, zf] }; })
    .follow(T0(1), (t, u) => { const d = lerp(-6, 30, ease.cruise(u)); const p = st0.pos(d), q = st0.pos(d + 26); return { pos: [p.x + 1.5, p.y + 9, p.z], look: [q.x, q.y + 2, q.z] }; })
    .follow(T0(2), (t, u) => { const c = climbers[3], p = c.f.position, a = lerp(0.75, -0.55, ease.cruise(u)), R = 5.2 - u * 1.2; return { pos: [p.x + Math.sin(a) * R, p.y + 2.4 + u * 0.8, p.z + Math.cos(a) * R], look: [p.x, p.y + 1.1, p.z - 1.0] }; })
    .add({ t0: T0(3), from: { pos: [26, 18, 12], look: [0, 22, -34] }, to: { pos: [20, 44, -14], look: [0, 40, -50] }, drift: 0.1 })
    .add({ t0: T0(4), from: { pos: [EP.x + 18, EP.y + 9, EP.z + 18], look: [EP.x + 4, EP.y + 3, EP.z] }, to: { pos: [EP.x + 10, EP.y + 5, EP.z + 11], look: [EP.x + 3, EP.y + 3, EP.z] }, push: 0.05 })
    .follow(T0(5), (t, u) => { const k = 0.02 + 0.96 * prog(t, T0(5) + 0.6, D(5) + D(6) - 1.0, ease.inOut); const p = ML.at(k); return { pos: [p.x + 16 - u * 5, p.y + 13 - u * 4, p.z + 8], look: [0, p.y + 1, p.z - 1] }; })
    .add({ t0: T0(6), from: { pos: [36, MID.y + 14, MID.z + 22], look: [0, MID.y + 4, MID.z] }, to: { pos: [27, MID.y + 9, MID.z + 15], look: [0, MID.y + 4, MID.z] }, drift: 0.15 })
    .follow(T0(7), (t, u) => { const p = cabB.position; return { pos: [p.x + 11 - u * 2, p.y + 5, p.z + 9 - u * 2], look: [p.x, p.y + 1.5, p.z - 1] }; })
    .add({ t0: T0(8), from: { pos: [EP.x + 16, EP.y + 6, EP.z + 16], look: [EP.x, EP.y + 6, EP.z] }, to: { pos: [EP.x + 9, EP.y + 9, EP.z + 10], look: [EP.x, EP.y + 8, EP.z] }, push: 0.05 })
    .add({ t0: T0(9), from: { pos: [0, 75, 120], look: [0, 40, -50] }, to: { pos: [L70.x0 + 26, L70.at(0.5).y + 12, L70.at(0.5).z + 30], look: [L70.x0, L70.at(0.5).y + 4, L70.at(0.5).z] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(10), from: { pos: [XC + 6, 4, 34], look: [XC, 28, CF] }, to: { pos: [XC - 6, 8, 24], look: [XC, 34, CF] }, drift: 0.2 })
    .follow(T0(11), (t, u) => { const y = Math.max(2, vcab.position.y); return { pos: [XC + 24 - u * 6, y + 6, CF + 24], look: [XC, y + 2, SZ + 2] }; })
    .add({ t0: T0(12), from: { pos: [dc.x + 20, dc.y + 9, dc.z + 22], look: [dc.x, dc.y + 1, dc.z] }, to: { pos: [dc.x - 2, dc.y + 6, dc.z + 17], look: [dc.x, dc.y + 2, dc.z] }, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [dc.x - 6, dc.y + 5, dc.z + 16], look: [dc.x, dc.y + 2, dc.z] }, to: { pos: [dc.x - 16, dc.y + 8, dc.z + 13], look: [dc.x, dc.y + 2, dc.z] }, drift: 0.2 })
    .follow(T0(14), (t, u) => { const p = gus.position; return { pos: [p.x + 4.5 - u * 2, p.y + 3.5, p.z + 9.5 - u * 2], look: [p.x, p.y + 0.3, p.z] }; })
    .add({ t0: T0(15), orbit: { center: [0, 20, -50], radius: 190, radius2: 150, height: 80, height2: 55, a0: 0.55, a1: -0.35, lookY: 35 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [55, 26, 50], look: [0, 42, -40] }, to: { pos: [28, 40, 22], look: [0, 46, -44] }, push: 0, drift: 0.15 })
    .add({ t0: T0(17), from: { pos: [GF.x + 2.6, GF.y + 1.5, GF.z + 5.0], look: [GF.x, GF.y + 2.3, GF.z] }, to: { pos: [GF.x + 1.3, GF.y + 1.3, GF.z + 4.1], look: [GF.x, GF.y + 2.2, GF.z] }, ease: ease.linear, push: 0, drift: 0.9 });

  const W = words || [];
  const at = (re, a = 0, b = 1e9) => (W.find(w => re.test(w.w) && w.s >= a - 0.2 && w.s < b) || {}).s;
  dir.punch([T0(2), T0(4), T0(5), at(/^1883/), at(/^30/), at(/^45/), at(/^60/), at(/^2003/), T0(11), T0(14) + D(14) - 1.2, T0(16) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.4, T0(6) + 0.2, T0(6) + 1.6, T0(7) + 0.4, T0(8) + 0.3, T0(8) + D(8) * 0.5, T0(9) + 0.3, T0(9) + 2.4, T0(11) + 2.0, T0(12) + 2.4, T0(15) + 0.5, T0(15) + 2.4, T0(16) + 0.5, T0(17) + 0.5, T0(14) + D(14) - 1.2].forEach(t => sfx.push({ t, type: 'pop' }));
  others.forEach((o, k) => sfx.push({ t: T0(9) + 0.3 + k * 0.45, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.8, type: 'thud' }, { t: T0(10) + 2.9, type: 'thud' }, { t: T0(7) + 1.8, type: 'ding' }, { t: T0(13) + 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`valparaiso: ${NH} houses, ${stairs.map(s => s.n).join('/')} steps`);
  if (DEBUG) {
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(17)) { dir.apply(t); camera.updateMatrixWorld(); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
    window.gusBox = t => { const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera)); const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

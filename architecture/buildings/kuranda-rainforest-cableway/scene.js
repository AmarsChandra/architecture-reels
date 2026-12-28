// Kuranda rainforest cableway — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m (horizontal distances compressed). The line runs along +X at z = 0, from the coast (Cairns, west)
// up the range to a mid station on the ridge, a second mid station at the gorge rim, over the gorge to Kuranda.
import { hash, cbox, vcMat, mergeChunks, setRod, withFollow, withBandGuard, walker, rodGeo, merge, liftHeli } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = S[S.length - 1].t1 + 1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 380; scene.fog.far = 1800;
  scene.add(camera);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wrap = (v, a, b) => a + (((v - a) % (b - a)) + (b - a)) % (b - a);
  const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- layout ----------------
  const X0 = -540, RX = -110, BX = 190, KX = 560, GX = 300;   // base, Red Peak, Barron Falls, Kuranda, river
  const FALLZ = -100;                                          // waterfall position along the river
  const segTowers = [13, 10, 0];
  const towerX = [];
  for (let i = 0; i < 13; i++) towerX.push(X0 + (i + 1) * (RX - X0) / 14);
  for (let i = 0; i < 10; i++) towerX.push(RX + (i + 1) * (BX - RX) / 11);
  towerX.push(222); for (let i = 0; i < 8; i++) towerX.push(385 + i * (KX - 20 - 385) / 7);
  const FTI = 7, FTX = towerX[FTI];                            // featured (tallest) tower

  // ---------------- terrain ----------------
  function raw(x, z) {
    const hill = ss(-560, -300, x);
    let y = 1.5 + 228 * ss(-570, -120, x);
    y += hill * (16 * Math.sin(x * 0.013 + 1.3) * Math.cos(z * 0.011) + 10 * Math.sin(z * 0.021 + x * 0.006));
    y -= 28 * ss(240, 420, x);
    y += hill * 40 * ss(260, 760, Math.abs(z));
    y += hill * 2.5 * Math.sin(x * 0.09 + z * 0.07) * Math.cos(z * 0.08 - x * 0.05);
    y -= 4 * ss(-930, -990, x);
    const d = Math.abs(x - GX), g = 1 - ss(14, 72, d);
    const bed = lerp(40, 126, ss(FALLZ + 4, FALLZ - 4, z));
    return lerp(y, bed, g);
  }
  const pads = [{ x: X0, z: 0, r: 40 }, { x: RX, z: 0, r: 16 }, { x: BX, z: 0, r: 22 }, { x: KX, z: 0, r: 40 }, { x: FTX, z: 0, r: 8 }];
  pads.forEach(p => (p.y = raw(p.x, p.z)));
  function H(x, z) {
    let y = raw(x, z);
    for (const p of pads) { const w = 1 - ss(p.r, p.r + 22, Math.hypot(x - p.x, z - p.z)); if (w > 0) y = lerp(y, p.y, w); }
    return y;
  }
  const GFT = pads[4].y, GR = pads[1].y, GB = pads[2].y, GK = pads[3].y, G0 = pads[0].y;
  {
    const geo = new THREE.PlaneGeometry(2600, 1900, 325, 238); geo.rotateX(-Math.PI / 2); geo.translate(-150, 0, 0);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)));
    const g = geo.toNonIndexed(); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const ny = Math.abs(n.getY(i)), h = hash(Math.floor(x / 9), Math.floor(z / 9));
      if (x < -935) c.setHex(0xe6d6a8);
      else if (x < -585) c.setHex(0x9db07a).multiplyScalar(0.92 + 0.12 * h);
      else if (ny < 0.55) c.setHex([0x8a6a4f, 0x7c5f48, 0x96765a][Math.floor(h * 3)]);
      else if (Math.abs(x - GX) < 16) c.setHex(0x8f8a7c);
      else c.setHex([0x2f5a2a, 0x3a6630, 0x335f2c][Math.floor(h * 3)]).multiplyScalar(0.9 + 0.2 * h);
      for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, vcMat()); m.receiveShadow = true; scene.add(m);
  }
  kit.water(scene, [2400, 3200], [-2130, 0.6, 0]);
  // river (two levels) + waterfall
  const riverLo = kit.water(scene, [26, 1000], [GX, 42, FALLZ + 500]);
  const riverHi = kit.water(scene, [26, 900], [GX, 128, FALLZ - 450]);
  const streaks = [];
  { const r = rng(8); for (let n = 0; n < 120; n++) { const b = kit.box(scene, [0.4, 0.06, 3 + r() * 4], 0xe8f4fa, [0, 0, 0]); b.castShadow = false; streaks.push({ b, x: GX - 10 + r() * 20, z0: r() * 900, v: 7 + r() * 5 }); } }
  const fall = [];
  kit.box(scene, [20, 88, 1.4], 0xdff1f8, [GX, 40, FALLZ], { roughness: 0.3 }).castShadow = false;
  for (let n = 0; n < 36; n++) { const b = kit.box(scene, [1.4, 12, 0.5], 0xffffff, [GX - 9 + (n % 12) * 1.6, 0, FALLZ + 0.9]); b.castShadow = false; fall.push({ b, o: hash(n, 3) * 88 }); }
  const foam = []; for (let n = 0; n < 10; n++) foam.push(kit.box(scene, [3, 2, 3], 0xffffff, [GX - 10 + n * 2.2, 40, FALLZ + 4]));

  // ---------------- road (naive version) ----------------
  const RP = [[-578, 140], [-485, 82], [-445, 205], [-380, 92], [-340, 212], [-268, 96], [-232, 214], [-160, 128], [-140, 70]];
  const roadS = [];
  { let acc = 0; const lens = []; for (let i = 0; i < RP.length - 1; i++) { const l = Math.hypot(RP[i + 1][0] - RP[i][0], RP[i + 1][1] - RP[i][1]); lens.push(l); acc += l; }
    const total = acc; let s0 = 0;
    for (let i = 0; i < RP.length - 1; i++) {
      const [ax, az] = RP[i], [bx, bz] = RP[i + 1], n = Math.ceil(lens[i] / 5);
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = lerp(ax, bx, u), z = lerp(az, bz, u); roadS.push({ x, z, ang: Math.atan2(bz - az, bx - ax), p: (s0 + u * lens[i]) / total, seg: i, len: lens[i] / n }); }
      s0 += lens[i];
    } }
  const roadAt = p => { const k = clamp(p) * (roadS.length - 1), i = Math.floor(k), j = Math.min(roadS.length - 1, i + 1), f = k - i; const a = roadS[i], b = roadS[j]; const x = lerp(a.x, b.x, f), z = lerp(a.z, b.z, f); return { x, z, y: H(x, z), ang: a.ang }; };
  const distRoad = (x, z) => { let best = 1e9, bp = 0, bx = 0, bz = 0; for (const s of roadS) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < best) { best = d; bp = s.p; bx = s.x; bz = s.z; } } return { d: Math.sqrt(best), p: bp, x: bx, z: bz }; };
  const orientPiece = (m, s, yoff) => {
    const ax = s.x - Math.cos(s.ang) * s.len / 2, az = s.z - Math.sin(s.ang) * s.len / 2, bx = s.x + Math.cos(s.ang) * s.len / 2, bz = s.z + Math.sin(s.ang) * s.len / 2;
    const A = V3(ax, H(ax, az) + yoff, az), B = V3(bx, H(bx, bz) + yoff, bz);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V3(1, 0, 0), B.clone().sub(A).normalize());
  };
  const roadGeo = new THREE.BoxGeometry(1, 0.35, 9), scarGeo = new THREE.BoxGeometry(1, 0.3, 34);
  const roadMat = kit.mat(0x4a4d52), scarMat = kit.mat(0x9a6b45), lineMat = kit.mat(0xf2e9c8);
  const roadPieces = roadS.map((s, i) => {
    const m = new THREE.Mesh(roadGeo, roadMat); m.receiveShadow = true; orientPiece(m, s, 0.45); m.scale.x = s.len + 0.6; scene.add(m);
    const sc = new THREE.Mesh(scarGeo, scarMat); sc.receiveShadow = true; orientPiece(sc, s, 0.2); sc.scale.x = s.len + 0.8; scene.add(sc);
    const ln = i % 2 ? null : kit.box(m, [0.5, 0.05, 0.25], 0, [0, 0.18, 0], { material: lineMat });
    m.visible = sc.visible = false; return { m, sc, s };
  });

  // ---------------- canopy (instanced) ----------------
  const crownGeo = new THREE.IcosahedronGeometry(1, 0), trunkGeo = new THREE.CylinderGeometry(0.42, 0.62, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 });
  const barkMat = kit.mat(0x6b5440);
  const GREENS = [0x2f6b2f, 0x3d7a35, 0x4f8a3c, 0x5d9a45, 0x356f3a, 0x6aa04a, 0x46803a, 0x2a5e30];
  // boardwalk polyline (loop through forest beside Red Peak station)
  const BWP = [[RX + 8, -14], [RX + 26, -38], [RX + 18, -66], [RX - 8, -84], [RX - 38, -76], [RX - 52, -50], [RX - 40, -26], [RX - 16, -15]];
  const bwS = [];
  for (let i = 0; i < BWP.length; i++) { const [ax, az] = BWP[i], [bx, bz] = BWP[(i + 1) % BWP.length], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 2.5);
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; bwS.push({ x: lerp(ax, bx, u), z: lerp(az, bz, u), ang: Math.atan2(bz - az, bx - ax), len: l / n }); } }
  const distBw = (x, z) => { let b = 1e9; for (const s of bwS) b = Math.min(b, (s.x - x) ** 2 + (s.z - z) ** 2); return Math.sqrt(b); };
  const trees = [], rtrees = [];
  const addTree = (x, z, r, big, list) => {
    const g = H(x, z);
    let th = (11 + 9 * r()) * big, cr = (3.8 + 2.8 * r()) * big;
    if (r() < 0.04) { th += 8; cr *= 1.35; }
    if (Math.abs(z) < 11 && x > X0 - 10 && x < KX + 10) th -= 5;
    let col = new THREE.Color(GREENS[Math.floor(r() * GREENS.length)]).multiplyScalar(0.85 + 0.3 * r());
    const fl = r(); if (fl < 0.012) col = new THREE.Color(0xd9b23a); else if (fl < 0.02) col = new THREE.Color(0xc8503c);
    const t = { x, z, g, th, cr, col, b2: r() < 0.38, ox: (r() - 0.5) * 1.3, oz: (r() - 0.5) * 1.3, trunk: big < 1.2, rot: r() * 6 };
    list.push(t); return t;
  };
  {
    const r = rng(21);
    for (let x = -578; x < 960; x += 8.5) for (let z = -390; z < 390; z += 8.5) {
      const px = x + (r() - 0.5) * 6, pz = z + (r() - 0.5) * 6;
      if (Math.abs(px - GX) < 17) continue;
      if (pads.some((p, i) => Math.hypot(px - p.x, pz - p.z) < (i === 4 ? 12.5 : p.r + 4))) { r(); continue; }
      if (px > 405 && px < 720 && Math.abs(pz) < 215 && r() < 0.8) continue;
      if (Math.abs(px - FTX) < 4.5 && pz > 7 && pz < 80) continue;                       // crew footpath
      if (distBw(px, pz) < 3.2) continue;
      if (Math.abs(px - X0) < 60 && Math.abs(pz) < 60) continue;
      const rd = px < -100 && pz > 40 ? distRoad(px, pz) : { d: 1e9 };
      if (rd.d < 18) { const t = addTree(px, pz, r, 1, rtrees); t.rd = rd; continue; }
      addTree(px, pz, r, 1, trees);
    }
    for (let x = -578; x < 1100; x += 15) for (let z = -950; z < 950; z += 15) {
      if (Math.abs(z) < 392) continue;
      const px = x + (r() - 0.5) * 10, pz = z + (r() - 0.5) * 10;
      if (Math.abs(px - GX) < 20) continue;
      addTree(px, pz, r, 1.55, trees);
    }
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PP = new THREE.Vector3(), EU = new THREE.Euler();
  function makeForest(list) {
    const nC = list.reduce((a, t) => a + 1 + (t.b2 ? 1 : 0), 0), nT = list.filter(t => t.trunk).length;
    const crowns = new THREE.InstancedMesh(crownGeo, leafMat, nC), trunks = new THREE.InstancedMesh(trunkGeo, barkMat, Math.max(1, nT));
    crowns.castShadow = crowns.receiveShadow = true; trunks.castShadow = true; trunks.receiveShadow = true;
    let ci = 0, ti = 0;
    list.forEach(t => { t.ci = ci; ci += 1 + (t.b2 ? 1 : 0); if (t.trunk) t.ti = ti++; });
    scene.add(crowns, trunks);
    return { crowns, trunks, list };
  }
  const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), axisV = new THREE.Vector3();
  function placeTree(F, t, k = 1, fall = 0, fx = 0, fz = 0) {
    // k = scale (0..1), fall = topple angle (rad) toward (fx, fz)
    if (fall > 0) { axisV.set(fz, 0, -fx).normalize(); tmpQ.setFromAxisAngle(axisV, fall); } else tmpQ.identity();
    const base = PP.set(t.x, t.g, t.z), kk = Math.max(1e-3, k);
    if (t.trunk) { SC.set(kk * (0.7 + t.cr * 0.06), kk * (t.th + t.cr * 0.3), kk * (0.7 + t.cr * 0.06)); M4.compose(base, tmpQ, SC); F.trunks.setMatrixAt(t.ti, M4); }
    const off = tmpV.set(0, (t.th + t.cr * 0.3) * kk, 0).applyQuaternion(tmpQ);
    EU.set(0, t.rot, 0); Q.setFromEuler(EU).premultiply(tmpQ);
    SC.set(t.cr * kk, t.cr * 0.78 * kk, t.cr * kk); M4.compose(base.clone().add(off), Q, SC); F.crowns.setMatrixAt(t.ci, M4); F.crowns.setColorAt(t.ci, t.col);
    if (t.b2) {
      const o2 = tmpV.set(t.ox * t.cr * kk, (t.th + t.cr * 0.05) * kk, t.oz * t.cr * kk).applyQuaternion(tmpQ);
      SC.set(t.cr * 0.72 * kk, t.cr * 0.6 * kk, t.cr * 0.72 * kk); M4.compose(base.clone().add(o2), Q, SC); F.crowns.setMatrixAt(t.ci + 1, M4); F.crowns.setColorAt(t.ci + 1, t.col);
    }
  }
  const forest = makeForest(trees); trees.forEach(t => placeTree(forest, t));
  const rforest = makeForest(rtrees); rtrees.forEach(t => placeTree(rforest, t));
  rtrees.forEach((t, n) => { t.tRem = T0(2) + 0.3 + t.rd.p * (D(2) - 0.6); t.tTop = T0(3) + 0.3 + hash(n, 7) * (D(3) - 1.2); t.tGrow = T0(4) + 0.3 + hash(n, 9) * 1.6; const d = Math.hypot(t.x - t.rd.x, t.z - t.rd.z) || 1; t.fx = (t.x - t.rd.x) / d; t.fz = (t.z - t.rd.z) / d; });
  // featured road segment (S3 close-up) topples in order along the segment
  rtrees.forEach(t => { const s = roadS.find(q => q.p >= t.rd.p - 1e-6) || roadS[0]; if (s.seg === 4) { const p4 = roadS.filter(q => q.seg === 4); const u = (t.rd.p - p4[0].p) / (p4[p4.length - 1].p - p4[0].p + 1e-6); t.tTop = T0(3) + 0.5 + clamp(u) * (D(3) - 1.3); } });

  // understory: ferns + tree ferns around the boardwalk and the featured site
  {
    const r = rng(33), spots = [];
    for (let n = 0; n < 2600; n++) {
      const c = n < 1700 ? [RX - 15, -48, 75] : [FTX, 20, 55];
      const x = c[0] + (r() - 0.5) * 2 * c[2], z = c[1] + (r() - 0.5) * 2 * c[2];
      if (n >= 1700 && Math.abs(x - FTX) < 7 && Math.abs(z) < 7) continue;
      if (n >= 1700 && Math.abs(x - FTX) < 2.2 && z > 6 && z < 80) continue;
      if (Math.hypot(x - RX, z) < 17) continue;
      if (distBw(x, z) < 1.4) continue;
      spots.push([x, z, 0.8 + r() * 1.4, r()]);
    }
    const ferns = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), spots.length);
    const cc = new THREE.Color();
    spots.forEach(([x, z, s, q], k) => { EU.set(0, q * 6, 0); Q.setFromEuler(EU); SC.set(s * 1.3, s * 0.9, s * 1.3); PP.set(x, H(x, z) + s * 0.4, z); M4.compose(PP, Q, SC); ferns.setMatrixAt(k, M4); ferns.setColorAt(k, cc.setHex([0x5d9a45, 0x7bb05a, 0x4a8a3c, 0x8ab860][k % 4])); });
    ferns.castShadow = true; ferns.receiveShadow = true; scene.add(ferns);
    // tree ferns
    const tf = [];
    for (let n = 0; n < 90; n++) { const c = n < 60 ? [RX - 15, -48, 60] : [FTX, 24, 40]; const x = c[0] + (r() - 0.5) * 2 * c[2], z = c[1] + (r() - 0.5) * 2 * c[2];
      if (distBw(x, z) < 2.6 || Math.hypot(x - RX, z) < 18 || (n >= 60 && ((Math.abs(x - FTX) < 8 && Math.abs(z) < 8) || (Math.abs(x - FTX) < 3 && z > 5 && z < 80)))) continue; tf.push([x, z, 3 + r() * 3, r()]); }
    const tfG = [];
    tf.forEach(([x, z, h, q]) => {
      const y = H(x, z); tfG.push(rodGeo([x, y, z], [x, y + h, z], 0.18, 0x5a4636));
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + q * 3, l = 2.4; tfG.push(rodGeo([x, y + h, z], [x + Math.cos(a) * l, y + h + 0.4 - 0.9, z + Math.sin(a) * l], 0.22, k % 2 ? 0x6aa04a : 0x5d9a45, 4)); }
    });
    if (tfG.length) { const m = new THREE.Mesh(merge(tfG), vcMat()); m.castShadow = true; scene.add(m); }
  }

  // ---------------- Cairns (coast) + Kuranda (village) ----------------
  kit.city(scene, [-990, -430, -605, 430], { seed: 14, minH: 5, maxH: 34, cell: 24, fill: 0.72 });
  kit.box(scene, [8, 0.3, 1800], 0x55585d, [-592, 1.4, 0]);
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), z0: n * 120, v: n % 2 ? 13 : -13 });
  const parkCars = []; for (let n = 0; n < 18; n++) parkCars.push(kit.car(scene, [X0 - 34 + (n % 6) * 5.5, G0, 22 + Math.floor(n / 6) * 6], style.PALETTE.cars[(n * 3) % 7], Math.PI / 2));
  { const r = rng(41), hg = [];
    for (let n = 0; n < 90; n++) { const x = 410 + r() * 300, z = (r() - 0.5) * 420; if (Math.abs(z) < 28 || Math.hypot(x - KX, z) < 46) continue;
      const w = 7 + r() * 5, d = 6 + r() * 4, h = 4 + r() * 3, y = H(x, z) - 0.5;
      hg.push(cbox(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, [0xf6f2ea, 0xf2e6cf, 0xe9eef0, 0xf3dccb][n % 4]));
      hg.push(cbox(x - w / 2 - 0.5, x + w / 2 + 0.5, y + h, y + h + 1.2, z - d / 2 - 0.5, z + d / 2 + 0.5, [0xb0563a, 0x4f7a5a, 0x8a4a3a, 0x5a6a7a][n % 4])); }
    mergeChunks(scene, hg, vcMat(), 200); }
  const villagers = kit.crowd(scene, 30, [450, -120, 640, 120], 0, 4); villagers.forEach(p => (p.position.y = H(p.position.x, p.position.z)));

  // ---------------- cableway: nodes, towers, stations, ropes, cabins ----------------
  const towerH = towerX.map((x, i) => i === FTI ? 40 : 30 + Math.round(hash(i, 5) * 7));
  const nodes = [{ x: X0, y: G0 + 5, st: true }];
  towerX.forEach((x, i) => { if (i === 13) nodes.push({ x: RX, y: GR + 5, st: true }); if (i === 23) nodes.push({ x: BX, y: GB + 5, st: true }); nodes.push({ x, y: H(x, 0) + towerH[i] - 1.2, ti: i }); });
  nodes.push({ x: KX, y: GK + 5, st: true });
  nodes.sort((a, b) => a.x - b.x);
  const cum = [0]; for (let i = 1; i < nodes.length; i++) cum.push(cum[i - 1] + Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y));
  const L1 = cum[cum.length - 1], LOOP = 2 * L1 + 12.8;
  const cableAtX = x => { let i = 0; while (i < nodes.length - 2 && nodes[i + 1].x < x) i++; const a = nodes[i], b = nodes[i + 1], u = clamp((x - a.x) / (b.x - a.x)); return lerp(a.y, b.y, u) - 0.6 * Math.sin(Math.PI * u) * (b.st || a.st ? 0.3 : 1); };
  const along = s => { let i = 0; while (i < cum.length - 2 && cum[i + 1] < s) i++; const u = clamp((s - cum[i]) / (cum[i + 1] - cum[i])); const x = lerp(nodes[i].x, nodes[i + 1].x, u); return { x, y: cableAtX(x) }; };
  const loopPos = s => {
    s = wrap(s, 0, LOOP);
    if (s < L1) { const p = along(s); return { x: p.x, y: p.y, z: 3.2, dir: 1 }; }
    if (s < L1 + 6.4) return { x: KX + 2, y: GK + 5, z: 3.2 - (s - L1), dir: 1 };
    if (s < 2 * L1 + 6.4) { const p = along(L1 - (s - L1 - 6.4)); return { x: p.x, y: p.y, z: -3.2, dir: -1 }; }
    return { x: X0 - 2, y: G0 + 5, z: -3.2 + (s - 2 * L1 - 6.4), dir: -1 };
  };

  // lattice tower geometry, per section
  const steelC = 0xc3cad0, steelD = 0x9aa3ab;
  function towerSections(h) {
    const n = Math.ceil(h / 10), hs = h / n, w = y => 2.7 - 1.6 * (y / h), out = [];
    for (let k = 0; k < n; k++) {
      const y0 = k * hs, y1 = (k + 1) * hs, a = w(y0), b = w(y1), G = [];
      const cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
      cs.forEach(([sx, sz]) => G.push(rodGeo([sx * a, y0, sz * a], [sx * b, y1, sz * b], 0.24, steelC)));
      for (let f = 0; f < 4; f++) { const [s1x, s1z] = cs[f], [s2x, s2z] = cs[(f + 1) % 4];
        G.push(rodGeo([s1x * a, y0, s1z * a], [s2x * b, y1, s2z * b], 0.1, steelD, 4), rodGeo([s2x * a, y0, s2z * a], [s1x * b, y1, s1z * b], 0.1, steelD, 4), rodGeo([s1x * b, y1, s1z * b], [s2x * b, y1, s2z * b], 0.12, steelD, 4)); }
      if (k === 0) cs.forEach(([sx, sz]) => G.push(cbox(sx * a - 0.8, sx * a + 0.8, -1, 0.6, sz * a - 0.8, sz * a + 0.8, 0xbdb7ad)));
      if (k === n - 1) {
        G.push(cbox(-0.5, 0.5, h - 0.8, h, -4.2, 4.2, steelC));
        for (const z of [-3.2, 3.2]) { G.push(cbox(-2.4, 2.4, h - 1.9, h - 1.4, z - 0.25, z + 0.25, 0x6f777f)); for (const x of [-1.8, -0.6, 0.6, 1.8]) G.push(cbox(x - 0.3, x + 0.3, h - 1.6, h - 1.0, z - 0.32, z + 0.32, 0x30353b)); }
      }
      out.push(merge(G));
    }
    return out;
  }
  const steelMat = vcMat({ flatShading: false, roughness: 0.6, metalness: 0.2 });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0xff6b1a, emissiveIntensity: 0.9, transparent: true, opacity: 0.75, depthWrite: false });
  const towers = towerX.map((x, i) => {
    const g = new THREE.Group(); g.position.set(x, H(x, 0), 0); scene.add(g);
    const secs = towerSections(towerH[i]).map((geo, k) => { const real = new THREE.Mesh(geo, steelMat); real.castShadow = true; real.receiveShadow = true; const ghost = new THREE.Mesh(geo, ghostMat); const sg = new THREE.Group(); sg.add(real, ghost); g.add(sg); return { sg, real, ghost }; });
    return { g, secs, x, i, h: towerH[i] };
  });
  const FT = towers[FTI];
  // stations
  function station(x, y, big) {
    const g = new THREE.Group(); g.position.set(x, y, 0); scene.add(g);
    const L = big ? 44 : 34, Wd = big ? 22 : 16;
    kit.box(g, [L, 1.2, Wd], 0xd9d4cb, [0, -0.6, 0]);
    kit.box(g, [L - 6, 0.5, 3.4], 0xbfb8ac, [0, 0.6, 6.2]); kit.box(g, [L - 6, 0.5, 3.4], 0xbfb8ac, [0, 0.6, -6.2]);
    kit.box(g, [L + 4, 0.8, Wd + 3], 0x4f6b58, [0, 8.6, 0]);
    kit.box(g, [L + 1, 1.4, Wd], 0x3e5a48, [0, 9.4, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(g, [0.6, 8.6, 0.6], 0x8e959c, [sx * (L / 2 - 1), 0, sz * (Wd / 2 - 0.6)]);
    for (const sx of [-1, 0, 1]) kit.box(g, [0.5, 8.6, 0.5], 0x8e959c, [sx * L / 4, 0, 0]);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.3, 6, 24), kit.mat(0x30353b)); wheel.rotation.x = Math.PI / 2; wheel.position.set(big ? (x < 0 ? -L / 2 + 4 : L / 2 - 4) : 0, 5.2, 0); if (big) g.add(wheel);
    for (const z of [-3.2, 3.2]) kit.box(g, [L, 0.25, 0.25], 0x2a2e33, [0, 5, z], { center: true });
    return g;
  }
  station(X0, G0, true); station(RX, GR, false); station(BX, GB, false); station(KX, GK, true);
  // ropes per span (two lines)
  const ropeMat = kit.mat(0x2a2e33, { roughness: 0.5 });
  const spans = [];
  for (let i = 0; i < nodes.length - 1; i++) for (const z of [-3.2, 3.2]) {
    const a = nodes[i], b = nodes[i + 1], parts = [];
    for (let k = 0; k < 4; k++) { const xa = lerp(a.x, b.x, k / 4), xb = lerp(a.x, b.x, (k + 1) / 4); parts.push(kit.rod(scene, [xa, cableAtX(xa), z], [xb, cableAtX(xb), z], 0.22, 0, { material: ropeMat })); }
    parts.forEach(p => (p.visible = false)); spans.push({ i, z, parts, a, b });
  }
  // glowing planned line (twist beat)
  const glowMat = kit.mat(0xffb14a, { unique: true, emissive: 0xff8a1a, emissiveIntensity: 1.3 });
  const glow = [];
  for (let i = 0; i < nodes.length - 1; i++) { const r = kit.rod(scene, [nodes[i].x, nodes[i].y + 0.6, 0], [nodes[i + 1].x, nodes[i + 1].y + 0.6, 0], 0.9, 0, { material: glowMat }); r.visible = false; glow.push({ r, i }); }
  // cabins
  function cabin(color = 0xf4f6f6) {
    const g = new THREE.Group();
    kit.box(g, [0.5, 0.5, 0.5], 0x30353b, [0, -0.3, 0], { center: true });
    kit.box(g, [0.14, 2.0, 0.14], 0x6f777f, [0, -2.1, 0]);
    kit.box(g, [1.2, 0.18, 0.2], 0x6f777f, [0, -2.1, 0]);
    kit.box(g, [2.0, 2.0, 1.9], color, [0, -4.2, 0]);
    kit.box(g, [2.06, 0.85, 1.96], 0x2c4a5a, [0, -3.25, 0], { roughness: 0.3 });
    kit.box(g, [2.1, 0.25, 2.0], 0x4f6b58, [0, -2.3, 0]);
    kit.box(g, [2.1, 0.25, 2.0], 0x4f6b58, [0, -4.35, 0]);
    return g;
  }
  const NCAB = 64, cabs = [];
  for (let n = 0; n < NCAB; n++) { const c = cabin(); c.visible = false; scene.add(c); cabs.push({ c, s0: n * LOOP / NCAB }); }
  const featCab = cabin(); featCab.visible = false; scene.add(featCab);
  const door = kit.box(featCab, [1.0, 1.85, 0.08], 0xf4f6f6, [0, -4.15, 1.0]);
  const riders = [0, 1, 2].map(n => walker(kit, scene, { cap: [0xe86a5c, 0x4f8fd6, 0xf2c14e][n], pack: n === 1 ? 0x6b8f45 : null }));
  const gorgeCab = cabin(); gorgeCab.visible = false; scene.add(gorgeCab);
  const gorgeRiders = [0, 1].map(n => { const p = kit.person(gorgeCab, [n ? 0.45 : -0.45, -4.1, 0], 0.85); return p; });

  // ---------------- featured site: clearing, crew, helicopter ----------------
  const site = new THREE.Group(); site.position.set(FTX, GFT, 0); scene.add(site);
  kit.box(site, [11, 0.12, 11], 0x8a6a48, [0, -0.02, 0]);
  const outline = [];
  for (const [a, b] of [[[-5, -5], [5, -5]], [[5, -5], [5, 5]], [[5, 5], [-5, 5]], [[-5, 5], [-5, -5]]]) outline.push(kit.rod(site, [a[0], 0.35, a[1]], [b[0], 0.35, b[1]], 0.18, 0, { material: kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.8 }) }));
  outline.forEach(o => (o.visible = false));
  const stump = kit.box(site, [0.9, 0.8, 0.9], 0x6b5440, [3.6, 0, 3.6]);
  const crates = [kit.box(site, [1.2, 0.8, 0.9], 0xb08a5a, [-3.6, 0, 3.4]), kit.box(site, [1.0, 0.6, 1.0], 0x7a8a96, [-3.4, 0, -3.8])];
  const helmets = [0xf2c14e, 0xffffff, 0xff8a3d, 0xf2c14e, 0x4f8fd6];
  const crew = [0, 1, 2, 3].map(n => walker(kit, scene, { helmet: helmets[n], pack: [0x3a6ea5, 0x6b8f45, 0xc0623f, 0x55606b][n] }));
  const topCrew = [0, 1].map(n => walker(kit, scene, { helmet: helmets[n + 2] }));
  // signaller with paddles
  const signaller = walker(kit, scene, { helmet: 0xffffff });
  kit.box(signaller, [0.62, 0.7, 0.66], 0xff7a1a, [0, 0.7, 0]);
  const paddles = [1, -1].map(s => { const arm = new THREE.Group(); arm.position.set(0, 1.25, 0.3 * s); signaller.add(arm); kit.box(arm, [0.08, 1.1, 0.08], 0x161616, [0, 0, 0]); kit.box(arm, [0.05, 0.9, 0.04], 0x3a3f47, [0, 1.0, 0]); const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 14), kit.mat(0xff5a1a, { emissive: 0xff5a1a, emissiveIntensity: 0.4 })); disc.rotation.x = Math.PI / 2; disc.position.y = 1.9; arm.add(disc); arm.userData.s = s; return arm; });
  const heli = liftHeli(kit, scene); heli.scale.setScalar(1.25); heli.visible = false;
  const sling = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.06, 0x161616); sling.visible = false;
  const SL = 14;                                  // sling length
  // Gus with two leaves
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const gWings = gus.children.filter(c => c.userData && c.userData.side);
  const leaves = gWings.map(w => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), kit.mat(0x4fa03c)); l.scale.set(0.55, 0.06, 1.0); l.position.set(0.1, 0.05, 0.95 * w.userData.side); w.add(l); l.visible = false; return l; });
  const gusBubble = kit.bubble(scene, 'Left a bit!', [0, 0, 0], 0.62); gusBubble.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 0.36); nextBubble.visible = false;
  const dim40 = kit.rod(scene, [FTX + 5, GFT + 0.3, -5], [FTX + 5, GFT + 40, -5], 0.35, 0, { material: kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.6 }) }); dim40.visible = false;

  // road machines
  function dozer() { const g = new THREE.Group(); kit.box(g, [3.6, 1.6, 2.6], 0xf2b632, [0, 0.8, 0]); kit.box(g, [1.6, 1.4, 1.8], 0xf2b632, [-0.6, 2.4, 0]); kit.box(g, [1.65, 0.8, 1.85], 0x2d3a46, [-0.6, 2.7, 0]); kit.box(g, [0.3, 1.5, 3.4], 0x55585d, [2.1, 0.2, 0]); for (const s of [1, -1]) kit.box(g, [4, 0.9, 0.6], 0x2a2a2a, [0, 0, s * 1.4]); scene.add(g); return g; }
  const dozers = [0, 1, 2].map(dozer);
  const trucks = [0, 1, 2, 3].map(n => kit.car(scene, [0, 0, 0], style.PALETTE.cars[n + 1]));
  // cockatoo flock for the hook
  const birds = [];
  for (let n = 0; n < 9; n++) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), kit.mat(0xffffff)); b.scale.set(1.5, 0.8, 0.8); g.add(b); kit.box(g, [0.25, 0.5, 0.12], 0xf2d23a, [0.6, 0.35, 0]); const ws = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(0, 0.1, 0.3 * s); const w = kit.box(p, [0.9, 0.08, 1.6], 0xf4f4f0, [0, 0, 0.8 * s], { center: true }); p.userData.s = s; g.add(p); return p; }); g.userData.ws = ws; scene.add(g); birds.push({ g, o: [hash(n, 1), hash(n, 2), hash(n, 3)] }); }

  // boardwalk (merged, smoothed deck height) + walkers
  const bwN = bwS.length;
  { const raw0 = bwS.map(q => H(q.x, q.z)); bwS.forEach((q, k) => { let a = 0; for (let j = -4; j <= 4; j++) a += raw0[(k + j + bwN) % bwN]; q.y = a / 9 + 2.2; }); }
  const bwEnd = (k, e) => { const q = bwS[k], o = bwS[(k + e + bwN) % bwN]; return { x: q.x + Math.cos(q.ang) * q.len / 2 * e, z: q.z + Math.sin(q.ang) * q.len / 2 * e, y: (q.y + o.y) / 2 }; };
  { const G = [];
    bwS.forEach((s, k) => {
      const A = bwEnd(k, -1), B = bwEnd(k, 1), c = Math.cos(s.ang), sn = Math.sin(s.ang), px = -sn, pz = c;
      const pitch = Math.atan2(B.y - A.y, s.len);
      const deck = new THREE.BoxGeometry(s.len + 0.12, 0.2, 2.4).toNonIndexed(); deck.rotateZ(pitch); deck.rotateY(-s.ang); deck.translate(s.x, (A.y + B.y) / 2, s.z); deck.deleteAttribute('uv');
      const col = new THREE.Color(k % 2 ? 0xa57a4f : 0xb08657), C = new Float32Array(deck.attributes.position.count * 3); for (let i = 0; i < C.length; i += 3) C.set([col.r, col.g, col.b], i); deck.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.push(deck);
      for (const sd of [-1, 1]) {
        const ox = px * 1.15 * sd, oz = pz * 1.15 * sd;
        G.push(rodGeo([A.x + ox, A.y + 1.0, A.z + oz], [B.x + ox, B.y + 1.0, B.z + oz], 0.05, 0x6b5440, 4));
        G.push(rodGeo([A.x + ox, A.y, A.z + oz], [A.x + ox, A.y + 1.0, A.z + oz], 0.05, 0x6b5440, 4));
        if (k % 2 === 0) G.push(rodGeo([A.x + ox, H(A.x + ox, A.z + oz) - 0.3, A.z + oz], [A.x + ox, A.y - 0.1, A.z + oz], 0.1, 0x8e959c, 5));
      }
    });
    const m = new THREE.Mesh(merge(G), vcMat({ flatShading: false, roughness: 0.8 })); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const bwLen = bwS.length;
  const bwAt = u => { const k = wrap(u, 0, 1) * bwLen, i = Math.floor(k) % bwLen, j = (i + 1) % bwLen, f = k - Math.floor(k); const a = bwS[i], b = bwS[j]; const x = lerp(a.x, b.x, f), z = lerp(a.z, b.z, f); return { x, z, y: lerp(a.y, b.y, f) + 0.12, ang: a.ang }; };
  const hats = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
  const bwWalkers = []; for (let n = 0; n < 12; n++) bwWalkers.push({ p: walker(kit, scene, { cap: hats[n % 6], pack: n % 3 ? null : 0x3a6ea5 }), u0: n / 12 + hash(n, 4) * 0.03, v: 0.006 + hash(n, 6) * 0.003, side: n % 2 ? 0.45 : -0.45 });
  let runBest = [0, 0]; { let st = 0; for (let i = 1; i <= bwLen; i++) { if (i === bwLen || bwS[i].ang !== bwS[st].ang) { if (i - st > runBest[1] - runBest[0]) runBest = [st, i]; st = i; } } }
  const GUS_U = ((runBest[0] + runBest[1]) / 2) / bwLen, gusSpot = bwAt(GUS_U);

  // blue rainforest butterflies around the boardwalk (S14, S17)
  const flies = [];
  for (let n = 0; n < 30; n++) { const g = new THREE.Group(); const ws = [1, -1].map(sd => { const p = new THREE.Group(); const w = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8), kit.mat(0x1e7bff, { emissive: 0x0a4cff, emissiveIntensity: 0.5 })); w.material.side = THREE.DoubleSide; w.rotation.x = -Math.PI / 2; w.position.z = 0.09 * sd; w.scale.set(1.2, 1, 1); p.add(w); g.add(p); p.userData.s = sd; return p; }); g.userData.ws = ws; g.visible = false; scene.add(g); flies.push({ g, o: [hash(n, 11), hash(n, 12), hash(n, 13)] }); }
  // ---------------- HUD labels (pinned to camera, upper part of frame) ----------------
  const hud = (text, frac, h, opts) => { const d = 10, half = d * Math.tan(THREE.MathUtils.degToRad(25)) / camera.aspect; const s = kit.label(camera, text, [0, (1 - 2 * frac) * half, -d], h, opts); s.material.depthTest = false; s.visible = false; return s; };
  const L75 = hud('7.5 km', 0.15, 1.4), Lwh = hud('WORLD HERITAGE', 0.31, 0.7, { color: '#c8f5b0' });
  const Lcairns = hud('CAIRNS', 0.18, 1.2), Lkur = hud('KURANDA', 0.18, 1.2);
  const Lwarn = hud('!', 0.2, 2.4, { color: '#ff4a2e', stroke: '#ffffff' });
  const L32 = hud('32 TOWERS', 0.18, 1.1), Lnoroad = hud('NO ROADS', 0.18, 1.1, { color: '#ffd23f' });
  const L10 = hud('10 m × 10 m', 0.18, 1.1), L5 = hud('5 t', 0.17, 1.6), L40 = hud('40 m', 0.17, 1.6);
  const L1995 = hud('1995', 0.17, 1.5), Llong = hud("WORLD'S LONGEST GONDOLA", 0.34, 0.55, { color: '#ffe2a8' });
  const Lmid = hud('MID STATION', 0.18, 1.0), Lbw = hud('RAISED BOARDWALK', 0.18, 0.85), Lgorge = hud('BARRON GORGE', 0.18, 1.0);
  const title = hud('KURANDA', 0.13, 1.3), title2 = hud('RAINFOREST CABLEWAY', 0.27, 0.75), sub = hud('Cairns · Queensland · 1995', 0.37, 0.5, { color: '#fff1d6' });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const sentAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t) i = k; return i; };
  const SUNX = [-420, -760, -360, -300, -330, -380, FTX, FTX, FTX, FTX, FTX, FTX, -200, RX, RX - 15, 290, -60, gusSpot.x];
  const at32 = at(/^32/) ?? T0(5) + 1.6;
  const heliSec3 = [T0(9) + 0.3, T0(9) + 2.7], heliSec4 = [T0(10) + 1.0, T0(10) + 4.0];
  const ropeStart = T0(12) + 0.2, ropeEnd = T0(12) + D(12) * 0.62, cabStart = T0(12) + D(12) * 0.6;
  const ropeTowers = towers.filter(tw => tw.i >= FTI && tw.i < 13);
  const ropeX = t => lerp(FTX, RX, prog(t, ropeStart, ropeEnd - ropeStart, ease.linear));
  // gag geometry
  const GP = V3(FTX + 3.6, GFT + 0.8, 3.6);                // Gus on the stump
  const gDir = V3(-1, 0, -1).normalize(), gPerp = V3(1, 0, -1).normalize();
  const SIGP = GP.clone().addScaledVector(gDir, -2.0).setY(GFT);

  // ---------------- timeline ----------------
  let rState = 'stand';
  on(t => {
    const si = sentAt(t);
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    const fx = SUNX[Math.min(si, SUNX.length - 1)];
    sun.target.position.set(fx, 150, si === 15 ? -40 : 0); sun.position.set(fx + 120 + 120 * prog(t, T0(16) - 0.3, 1.6), 350 - 140 * prog(t, T0(16) - 0.3, 1.6), 140);
    sun.target.updateMatrixWorld();

    // water motion
    streaks.forEach(s => { const z = wrap(s.z0 + s.v * t, -400, 500); const hi = z < FALLZ; s.b.position.set(s.x, (hi ? 128 : 42) + 0.05, z); });
    fall.forEach(q => { q.b.position.y = 40 + 76 - wrap(q.o + t * 30, 0, 76); });
    foam.forEach((b, n) => { const k = 1 + 0.4 * Math.sin(t * 7 + n); b.scale.set(k, k, k); });
    cars.forEach(c => { const z = wrap(c.z0 + c.v * t, -800, 800); c.c.position.set(-592 + (c.v > 0 ? 1.8 : -1.8), 1.55, z); c.c.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    villagers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const x = 450 + wrap(x0 - 450 + t * (1 + (n % 3) * 0.3) * (n % 2 ? 1 : -1), 0, 190); p.position.x = x; p.position.y = H(x, p.position.z); });

    // birds (hook)
    birds.forEach((b, n) => { b.g.visible = t < T0(1) + 0.01; if (!b.g.visible) return; const x = -500 + t * 52 + 9 + b.o[0] * 16 + Math.sin(t * 1.3 + n) * 2, z = -6 + b.o[1] * 14; b.g.position.set(x, H(x, 0) + 25 + b.o[2] * 4 + Math.sin(t * 2 + n) * 0.8, z); b.g.userData.ws.forEach(w => (w.rotation.x = Math.sin(t * 16 + n) * 0.8 * w.userData.s)); });

    // road + scar
    roadPieces.forEach(({ m, sc, s }) => {
      const tOn = T0(2) + 0.3 + s.p * (D(2) - 0.6), tOff = T0(4) + 0.3 + (1 - s.p) * 1.6;
      m.visible = t >= tOn && t < tOff;
      const sk = t < T0(4) ? prog(t, T0(3) + 0.3 + (s.seg === 4 ? 0 : hash(s.seg, 3) * 0.6), D(3) - 1.0) : 1 - prog(t, T0(4) + 0.2 + (1 - s.p) * 1.2, 0.5);
      sc.visible = sk > 0.01 && t < tOff + 0.4; if (sc.visible) sc.scale.z = Math.max(0.05, sk);
    });
    // road trees: cleared (S2), toppled (S3), regrow (S4)
    if (t >= T0(2) - 0.1 && t < T0(5) + 0.2) {
      rtrees.forEach(tr => {
        let k = 1, a = 0;
        if (t < T0(4)) {
          if (tr.rd.d < 12) k = 1 - prog(t, tr.tRem, 0.3);
          else a = 1.45 * prog(t, tr.tTop, 0.7, ease.in);
        } else k = prog(t, tr.tGrow, 0.5, ease.back);
        placeTree(rforest, tr, k, a, tr.fx, tr.fz);
      });
      rforest.crowns.instanceMatrix.needsUpdate = true; rforest.trunks.instanceMatrix.needsUpdate = true; rState = 'anim';
    } else if (rState !== 'stand') { rtrees.forEach(tr => placeTree(rforest, tr)); rforest.crowns.instanceMatrix.needsUpdate = true; rforest.trunks.instanceMatrix.needsUpdate = true; rState = 'stand'; }
    // trucks (S2) and dozers (S3)
    const headP = prog(t, T0(2) + 0.3, D(2) - 0.6, ease.linear);
    trucks.forEach((c, n) => { c.visible = si === 2; if (!c.visible) return; const p = roadAt(Math.max(0, headP - 0.03 * (n + 1))); c.position.set(p.x, p.y + 0.6, p.z); c.rotation.y = -p.ang; });
    const seg4 = roadS.filter(q => q.seg === 4), s4a = seg4[0].p, s4b = seg4[seg4.length - 1].p;
    dozers.forEach((d, n) => { d.visible = si === 3; if (!d.visible) return; const u = clamp((t - T0(3)) / D(3)); const p = n === 0 ? roadAt(lerp(s4a + 0.01, s4b - 0.02, u)) : roadAt([0.18, 0.78][n - 1] + u * 0.05);
      const ox = -Math.sin(p.ang) * (n === 0 ? 7 : 6), oz = Math.cos(p.ang) * (n === 0 ? 7 : 6); d.position.set(p.x + ox, H(p.x + ox, p.z + oz) + 0.5 + Math.abs(Math.sin(t * 9 + n)) * 0.08, p.z + oz); d.rotation.y = -p.ang; });

    // glow line (S4) + ghost towers (S5)
    glow.forEach(({ r, i }) => { const tg = T0(4) + 1.6 + (i / glow.length) * (D(4) - 2.0); r.visible = t >= tg && t < T0(6); if (r.visible) kit.growRod(r, prog(t, tg, 0.25, ease.linear)); });
    glowMat.emissiveIntensity = 1.1 + 0.5 * Math.sin(t * 8);
    towers.forEach(tw => {
      const tp = T0(5) + 0.2 + (tw.x - X0) / (KX - X0) * (at32 - T0(5) + 0.2);
      const ghostOn = t >= tp && t < T0(6);
      const realOn = tw === FT ? false : t >= T0(11);
      tw.g.visible = ghostOn || realOn || tw === FT;
      if (ghostOn) { const k = prog(t, tp, 0.45, ease.back); tw.g.scale.set(1, Math.max(0.01, k), 1); } else tw.g.scale.set(1, 1, 1);
      tw.secs.forEach(s => { s.ghost.visible = ghostOn; s.real.visible = !ghostOn && realOn; s.sg.position.y = 0; });
    });
    // featured tower build: footings S6-S7, sections 1-2 from S8, 3 lowered S9, 4 lowered S10
    const ftSecs = FT.secs, ghostFT = t >= T0(5) && t < T0(6);
    let dy3 = 0, dy4 = 0;
    if (t < heliSec3[1]) dy3 = 15 * (1 - prog(t, heliSec3[0], heliSec3[1] - heliSec3[0], ease.inOut));
    if (t < heliSec4[1]) dy4 = 12 * (1 - prog(t, heliSec4[0], heliSec4[1] - heliSec4[0], ease.inOut));
    ftSecs.forEach((s, k) => {
      s.ghost.visible = ghostFT && t >= T0(5) + 0.2 + (FTX - X0) / (KX - X0) * (at32 - T0(5) + 0.2);
      if (ghostFT) { s.real.visible = false; s.sg.position.y = 0; return; }
      if (t < T0(6)) { s.real.visible = false; return; }
      if (k === 0) s.real.visible = t >= T0(6) && t < T0(8) ? false : t >= T0(8);
      if (k === 1) s.real.visible = t >= T0(8);
      if (k === 2) { s.real.visible = t >= T0(8); s.sg.position.y = dy3; }
      if (k === 3) { s.real.visible = t >= T0(10) || t >= T0(11); s.sg.position.y = t < T0(11) ? dy4 : 0; }
    });
    // helicopter: S8 fly-in with section 3, S9 lower, S10 section 4, S12 stringing the rope
    let hp = null, hookY = null;
    if (si === 8 || si === 9) {
      const fin = prog(t, T0(8), D(8) + 0.4, ease.out);
      const x = lerp(FTX - 170, FTX, fin), z = lerp(60, 0, fin);
      if (si === 8 || t < heliSec3[1] + 0.3) { hookY = GFT + 30 + dy3; hp = V3(x, hookY + SL + 2.4, z); ftSecs[2].sg.position.set(x - FTX, dy3 + (H(x, z) - GFT) * 0 , z); }
      else { const k = prog(t, heliSec3[1] + 0.3, 2.0, ease.in); hp = V3(FTX + 40 * k, GFT + 46.4 + 10 * k, 0); ftSecs[2].sg.position.set(0, 0, 0); }
    } else if (si === 10) {
      hookY = GFT + 40 + dy4; hp = V3(FTX + Math.sin(t * 1.1) * 0.4, hookY + SL + 2.4, Math.cos(t * 0.9) * 0.3);
    } else if (si === 12) {
      const x = ropeX(t); hp = V3(x + 6, cableAtX(x) + 16, 3.2);
    }
    if (si !== 8 && si !== 9) ftSecs[2].sg.position.set(0, ftSecs[2].sg.position.y, 0);
    heli.visible = !!hp; sling.visible = hookY != null && hp != null;
    if (hp) { heli.position.copy(hp); heli.rotation.y = si === 8 ? -0.15 : 0.2 * Math.sin(t * 0.7); heli.rotation.z = si === 8 ? -0.1 : 0; heli.userData.spin(t); }
    if (sling.visible) { const hx = si <= 9 ? ftSecs[2].sg.position.x + FTX : FTX, hz = si <= 9 ? ftSecs[2].sg.position.z : 0; setRod(sling, V3(hx, hookY, hz), hp.clone().add(V3(0, -2.6, 0))); }
    if (si === 12) { /* rope trailing to heli handled in spans */ }

    // crew: S6 hike, S7-S10 at the site
    crew.forEach((w, n) => {
      w.visible = si >= 6 && si <= 11 && !(si === 11);
      if (!w.visible) return;
      if (si === 6) { const z = 64 - (t - T0(6)) * 1.5 - n * 2.4; const x = FTX + (n % 2 ? 0.5 : -0.5); w.position.set(x, H(x, z) + Math.abs(Math.sin(t * 7 + n)) * 0.06, z); w.rotation.y = Math.PI / 2; }
      else { const spots = [[-3.5, -1.8], [-2.4, 3.6], [3.8, -2.2], [1.6, -4.0]]; w.position.set(FTX + spots[n][0], GFT, spots[n][1]); w.rotation.y = Math.atan2(spots[n][1], -spots[n][0]) + Math.PI; }
    });
    topCrew.forEach((w, n) => { w.visible = si === 9 || si === 10; w.position.set(FTX + (n ? 1.0 : -1.0), GFT + (si === 9 ? 20 : 30), n ? 1.0 : -0.8); w.rotation.y = n ? 2.4 : -0.8; });
    // signaller + Gus gag (S10)
    signaller.visible = si === 10;
    signaller.position.copy(SIGP); signaller.rotation.y = 3 * Math.PI / 4;
    paddles.forEach(a => { a.rotation.x = a.userData.s * (0.5 + 0.6 * Math.abs(Math.sin(t * 3 + (a.userData.s > 0 ? 0 : 1.2)))); });
    // Gus
    gus.visible = false; leaves.forEach(l => (l.visible = false));
    if (si === 10) {
      gus.visible = true; gus.scale.setScalar(0.5); leaves.forEach(l => (l.visible = true));
      gus.position.copy(GP); gus.rotation.set(0, 3 * Math.PI / 4, 0);
      gWings.forEach(w => (w.rotation.x = w.userData.side * (0.5 + 0.8 * Math.abs(Math.sin(t * 7)))));
    } else if (si === 17) {
      gus.visible = true; gus.scale.setScalar(0.3); const u = t - T0(17);
      gus.position.set(gusSpot.x, gusSpot.y + (u < 0.5 ? 0.6 * (1 - prog(t, T0(17), 0.5, ease.out)) : 0), gusSpot.z);
      gus.rotation.set(0, -gusSpot.ang + Math.PI + 0.65 + Math.sin(u * 2.5) * 0.08, 0); gus.userData.flap(t, u < 0.5);
    }
    gusBubble.visible = si === 10 && t >= T0(10) + 0.5 && t < T0(10) + D(10) * 0.46; if (gusBubble.visible) { gusBubble.position.set(GP.x + 0.1, GP.y + 1.0, GP.z + 0.1); pop(gusBubble, t, T0(10) + 0.5); }
    nextBubble.visible = si === 17 && t >= T0(17) + 0.6; if (nextBubble.visible) { { const fa = -gusSpot.ang + Math.PI + 0.65, ua = clamp((t - T0(17)) / 6), aa = fa - 0.32 - 0.73 * ua; nextBubble.position.set(gusSpot.x - Math.sin(aa) * 0.32, gusSpot.y + 0.52, gusSpot.z - Math.cos(aa) * 0.32); }; pop(nextBubble, t, T0(17) + 0.6); }

    // site outline (S7)
    outline.forEach((o, n) => { o.visible = si === 7 && t >= T0(7) + 0.6 + n * 0.25; if (o.visible) kit.growRod(o, prog(t, T0(7) + 0.6 + n * 0.25, 0.3, ease.out)); });
    site.visible = t >= T0(6) - 0.01;
    dim40.visible = si === 11 && t >= T0(11) + 0.5; if (dim40.visible) kit.growRod(dim40, prog(t, T0(11) + 0.5, 1.2, ease.out));

    // ropes: strung during S12 (spans before the featured tower already done), all on from cabStart
    spans.forEach(sp => {
      let vis = t >= ropeEnd;
      if (!vis && t >= T0(12)) {
        if (sp.b.x <= FTX + 0.1) vis = true;
        else if (sp.a.x < RX + 0.1) { const rx = ropeX(t); if (sp.a.x < rx) { vis = true; const k = clamp((rx - sp.a.x) / (sp.b.x - sp.a.x)); sp.parts.forEach((p, q) => { p.visible = k > q / 4; }); return; } }
      }
      sp.parts.forEach(p => (p.visible = vis));
    });
    // cabins
    const cabOn = t >= cabStart;
    const hideNear = (si === 13 || si === 14) ? RX : null;
    const rampT = Math.max(0, t - cabStart), sv = rampT < 1.5 ? rampT * rampT / 3 : rampT - 0.75;
    cabs.forEach(cb => {
      cb.c.visible = cabOn; if (!cabOn) return;
      const p = loopPos(cb.s0 + 6 * sv);
      if (hideNear != null && Math.abs(p.x - hideNear) < 48) { cb.c.visible = false; return; }
      if (si === 15 && Math.abs(p.x - gorgeCab.position.x) < 12 && p.z > 0) { cb.c.visible = false; return; }
      cb.c.position.set(p.x, p.y, p.z); cb.c.rotation.y = p.dir > 0 ? 0 : Math.PI; cb.c.scale.setScalar(t < cabStart + 0.4 ? Math.max(0.01, prog(t, cabStart, 0.4, ease.back)) : 1);
    });
    // featured cabin into the mid station (S13)
    featCab.visible = si === 13;
    let fcx = RX - 4;
    if (si === 13) { const k = prog(t, T0(13), 2.2, ease.out); fcx = lerp(RX - 70, RX - 4, k); featCab.position.set(fcx, k < 1 ? cableAtX(fcx) : GR + 5, 3.2); if (fcx > RX - 17) featCab.position.y = GR + 5; door.position.x = 0.95 * prog(t, T0(13) + 2.3, 0.4); }
    riders.forEach((w, n) => { w.visible = si === 13 && t > T0(13) + 2.6 + n * 0.35; if (!w.visible) return; const u = t - (T0(13) + 2.6 + n * 0.35); w.position.set(fcx - 0.3 + n * 0.5, GR + 0.85, 4.4 + Math.min(4, u * 1.4)); w.rotation.y = -Math.PI / 2; });
    // gorge cabin (S15)
    gorgeCab.visible = si === 15;
    if (si === 15) { const x = lerp(232, 282, (t - T0(15)) / D(15)); gorgeCab.position.set(x, cableAtX(x), 3.2); }
    // boardwalk walkers
    bwWalkers.forEach((w, n) => {
      const u = w.u0 + w.v * t; const p = bwAt(u);
      const nearGus = si >= 16 && Math.abs(wrap(u - GUS_U + 0.5, 0, 1) - 0.5) < 0.018;
      w.p.visible = !nearGus;
      const c = Math.cos(p.ang), sn = Math.sin(p.ang);
      w.p.position.set(p.x - sn * w.side, p.y + Math.abs(Math.sin(t * 7 + n)) * 0.04, p.z + c * w.side); w.p.rotation.y = -p.ang;
    });

    // butterflies
    flies.forEach((f, n) => {
      const on = si === 17 || si === 14; f.g.visible = on; if (!on) return;
      const fa17 = -gusSpot.ang + Math.PI + 0.65; const c = si === 17 ? { x: gusSpot.x - Math.cos(fa17) * 2.6, y: gusSpot.y, z: gusSpot.z + Math.sin(fa17) * 2.6 } : bwAt(0.08 + 0.09 * clamp((t - T0(14)) / D(14)) + 0.04);
      const R = si === 17 ? 0.5 + f.o[0] * 2.0 : 2 + f.o[0] * 4, ph = t * (0.9 + f.o[1]) + n * 1.7;
      f.g.position.set(c.x + Math.cos(ph) * R, c.y + 0.6 + f.o[2] * 1.4 + Math.sin(t * 3 + n) * 0.3, c.z + Math.sin(ph * 1.3) * R);
      f.g.rotation.y = -ph; f.g.userData.ws.forEach(w => (w.rotation.x = w.userData.s * (0.2 + 1.1 * Math.abs(Math.sin(t * 18 + n)))));
    });
    // HUD
    show(L75, t, (at(/^7/) ?? 1.0) - 0.05, T0(1)); show(Lwh, t, at(/^World/i) ?? 2.7, T0(1));
    const atK = at(/uranda/i, T0(1)) ?? T0(1) + 3;
    show(Lcairns, t, T0(1) + 0.5, atK); show(Lkur, t, atK, T0(2));
    show(Lwarn, t, T0(3) + 1.2, T0(4));
    show(L32, t, at32, T0(6)); show(Lnoroad, t, T0(6) + 0.4, T0(7));
    show(L10, t, (at(/^10/, T0(7)) ?? T0(7) + 2.7) - 0.05, T0(8));
    const at5 = at(/^5$|^five/i, T0(9)) ?? T0(9) + 1.6; show(L5, t, at5, T0(10));
    const at40 = at(/^40/) ?? T0(11) + 1.3; show(L40, t, at40, T0(12));
    const at95 = at(/1995/) ?? T0(12) + 2.1; show(L1995, t, at95, T0(13)); show(Llong, t, at(/longest/i) ?? T0(12) + 4.5, T0(13));
    show(Lmid, t, T0(13) + 0.8, T0(14)); show(Lbw, t, T0(14) + 0.4, T0(15)); show(Lgorge, t, (at(/barr/i, T0(15)) ?? T0(15) + 2.4), T0(16));
    show(title, t, T0(16) + 0.6, T0(17)); show(title2, t, T0(16) + 0.9, T0(17)); show(sub, t, T0(16) + 1.3, T0(17));
  });

  // ---------------- camera ----------------
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  const V = (x, y, z) => [x, y, z];
  const Hs = (x, z) => (H(x - 18, z) + H(x, z) + H(x + 18, z) + H(x + 36, z)) / 4;
  // S0 hook: skim fast over the canopy, rising up the range with a cockatoo flock
  dir.follow(0, (t, u) => { const x = -500 + t * 52, z = 2 + 5 * Math.sin(t * 1.3); return { pos: V(x, Hs(x, z) + 26, z), look: V(x + 26, Hs(x + 26, 0) + 13, z - 4 * Math.cos(t * 1.3)) }; }, 72);
  // S1 coast (Cairns) rising toward the range and Kuranda
  dir.follow(T0(1), (t, u) => { const k = ease.inOut(u) * 0.7 + u * 0.3; return { pos: V(-830 + 210 * k, 26 + 120 * k, 150 - 40 * k), look: V(lerp(-640, 80, k), lerp(20, 170, k), lerp(40, 0, k)) }; });
  // S2 road draws itself (track the head, smoothed)
  dir.follow(T0(2), (t, u) => { const hp = roadAt(prog(t, T0(2) + 0.3, D(2) - 0.6, ease.linear)); const lx = lerp(-500, hp.x, 0.75), lz = lerp(140, hp.z, 0.5); return { pos: V(lx - 35 + 16 * u, H(lx, lz) + 60 - 8 * u, lz + 52), look: V(lx + 6, H(lx, lz), lz) }; });
  // S3 bulldozers on the featured switchback, trees toppling
  dir.follow(T0(3), (t, u) => { const p = roadAt(lerp(s4aG(), s4bG(), clamp(u * 0.95 + 0.03))); return { pos: V(p.x - 30 + 8 * u, p.y + 22 - 4 * u, p.z + 24), look: V(p.x + 2, p.y + 2, p.z) }; });
  // S4 twist: high over the slope, scar heals, glowing line strings across
  dir.follow(T0(4), (t, u) => { const k = u; return { pos: V(-470 + 90 * k, H(-330, 150) + 150 + 40 * k, 330 - 40 * k), look: V(-330 + 120 * k, H(-330, 80) + 10 + 20 * k, 70 - 70 * k) }; });
  // S5 ghost towers pop along the line, marching away
  dir.follow(T0(5), (t, u) => { const k = u; return { pos: V(-630 + 170 * k, 70 + 110 * k, 70 - 25 * k), look: V(-330 + 150 * k, H(-330 + 150 * k, 0) + 30, 0) }; });
  // S6 under the canopy: follow the crew on the footpath
  dir.follow(T0(6), (t, u) => { const z = 64 - (t - T0(6)) * 1.5; const x = FTX; const cz = z + 16 - 19 * u, cx = x + 2.4 * Math.cos(u * 3.2); return { pos: V(cx, Math.max(H(cx, cz), H(x, cz)) + 1.7 + 0.8 * u, cz), look: V(x, H(x, z - 3) + 1.1, z - 3) }; }, 58);
  // S7 rise straight up out of the tiny clearing
  dir.follow(T0(7), (t, u) => { const k = ease.inOut(u) * 0.6 + u * 0.4; return { pos: V(FTX + 2.5 + 2 * k, GFT + 3 + 62 * k, 6 + 6 * k), look: V(FTX, GFT + 1.2 * (1 - k), 0) }; }, 54);
  // S8-S9 helicopter flies in over the canopy, then lowers the section onto the stack
  dir.follow(T0(8), (t, u) => {
    if (t < T0(9)) { const fin = prog(t, T0(8), D(8) + 0.4, ease.out); const x = lerp(FTX - 170, FTX, fin), z = lerp(60, 0, fin); const hy = GFT + 30 + 15 + SL + 2.4; const v = (t - T0(8)) / D(8); return { pos: V(x - 22 + 6 * v, hy - 10 - 6 * v, z + 30 - 4 * v), look: V(x + 2, hy - 14, z) }; }
    const v = (t - T0(9)) / D(9); return { pos: V(FTX + 15 - 5 * v, GFT + 27 - 3 * v, 17 - 5 * v), look: V(FTX, GFT + 25, 0) };
  });
  // S10 Gus gag: tight side view on Gus, then swing round to reveal the real signaller behind him
  dir.follow(T0(10), (t, u) => {
    const k = ease.inOut(clamp((u - 0.42) / 0.5));
    const a = lerp(0, 0.6, k), d = lerp(2.3, 4.0, k);
    const dirv = gPerp.clone().applyAxisAngle(V3(0, 1, 0), a);
    const p = GP.clone().addScaledVector(dirv, d).add(V3(0, 0.35 + 0.8 * k, 0));
    const lk = GP.clone().addScaledVector(gDir, -1.0 * k).add(V3(0, 0.15 + 1.2 * k, 0));
    return { pos: V(p.x, p.y, p.z), look: V(lk.x, lk.y, lk.z) };
  }, 44);
  // S11 tilt up the tallest tower, rising above the giant trees
  dir.follow(T0(11), (t, u) => { const k = ease.inOut(u) * 0.5 + u * 0.5; return { pos: V(FTX + 5 + 1.5 * k, GFT + 2 + 44 * k, 4.5 + 1.5 * k), look: V(FTX - 0.5, GFT + 14 + 28 * k, -1) }; }, 60);
  // S12 helicopter strings the haul rope toward the ridge; cabins start rolling
  dir.follow(T0(12), (t, u) => { const x = ropeX(t), y = cableAtX(x); return { pos: V(x - 32 + 4 * u, y + 26, 30 - 6 * u), look: V(x - 2, y + 4, 0) }; });
  // S13 cabin glides into the mid station; riders step off
  dir.follow(T0(13), (t, u) => { const a = 0.35 + 1.5 * u, r = 15 - 4 * u, cx = RX - 8, cz = 4; return { pos: V(cx + Math.cos(a) * r, GR + 3.4, cz + Math.sin(a) * r), look: V(lerp(RX - 26, RX - 5, Math.min(1, u * 1.6)), GR + 3.0, 3) }; });
  // S14 along the raised boardwalk among trunks and ferns
  dir.follow(T0(14), (t, u) => { const p = bwAt(0.08 + 0.09 * u), q = bwAt(0.08 + 0.09 * u + 0.05); return { pos: V(p.x, p.y + 1.7, p.z), look: V(q.x, q.y + 0.9, q.z) }; }, 58);
  // S15 alongside a cabin over the gorge, waterfall far below
  dir.follow(T0(15), (t, u) => { const x = gorgeCab.position.x || 240, y = cableAtX(x); return { pos: V(x - 9 + 3 * u, y + 2, 15 - 2 * u), look: V(x + 6, y - 40 - 15 * u, -40) }; });
  // S16 golden reveal: whole line from the coast over the canopy to Kuranda
  dir.follow(T0(16), (t, u) => { const k = u; const x = -430 + 90 * k; return { pos: V(x, cableAtX(x) + 9 - 2 * k, 30 - 6 * k), look: V(x + 50, cableAtX(x + 50) + 4, 0) }; }, 56);
  // S17 Gus on the boardwalk, camera arcing in (front three-quarter)
  dir.follow(T0(17), (t, u) => {
    const fa = -gusSpot.ang + Math.PI + 0.65;   // Gus facing angle (rotation.y); facing vector (cos, -sin)
    const a = fa - 0.32 - 0.73 * u, d = 2.95 - 0.8 * u;
    return { pos: V(gusSpot.x + Math.cos(a) * d, gusSpot.y + 0.85 + 0.85 * (1 - u), gusSpot.z - Math.sin(a) * d), look: V(gusSpot.x, gusSpot.y + 0.9, gusSpot.z) };
  });
  function s4aG() { return roadS.filter(q => q.seg === 4)[0].p; }
  function s4bG() { const a = roadS.filter(q => q.seg === 4); return a[a.length - 1].p; }

  const P = [T0(3), T0(4), at(/^7/), at32, at(/^10/, T0(7)), at(/^5$|^five/i, T0(9)), T0(10) + D(10) * 0.55, at(/^40/), at(/1995/), T0(16) + 0.6];
  dir.punch(P.filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^7/), at32, at(/^10/, T0(7)), at(/^40/), at(/1995/), T0(10) + 0.5, T0(13) + 0.8, T0(16) + 0.6, T0(17) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: heliSec3[1], type: 'thud' }, { t: heliSec4[1], type: 'thud' }, { t: T0(3) + 1.2, type: 'thud' }, { t: T0(4) + 1.6, type: 'ding' }, { t: cabStart, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`cableway: ${trees.length} trees, ${rtrees.length} road trees, ${towers.length} towers, loop ${LOOP.toFixed(0)} m`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

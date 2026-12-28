// Hwaseong Fortress (Suwon): built fast with machines, then rebuilt from its own construction record.
import { withFollow, screenPlace, inst, instBoxes, villager, hipRoof, pavilion, oxCart, geojunggi, kite, book,
  grassTexture, graniteTexture, brickTexture, tileTexture, pageTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wordT = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };

  // ---------------- ground + landscape ----------------
  const gTex = grassTexture(3); gTex.repeat.set(160, 160);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const rH = rng(21);
  for (let k = 0; k < 26; k++) {   // distant green hills
    const a = rH() * Math.PI * 2, r = 420 + rH() * 260, h = 40 + rH() * 90;
    const m = new THREE.Mesh(new THREE.ConeGeometry(80 + rH() * 90, h, 7), kit.mat(k % 2 ? 0x6f9a58 : 0x7da763, { roughness: 1 }));
    m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); m.scale.z = 0.7 + rH() * 0.6; m.receiveShadow = true; scene.add(m);
  }

  // ---------------- the wall ring ----------------
  const RX = 110, RZ = 85, N = 120, WH = 6, WT = 3.6;
  const thG = Math.PI / 2;
  const Pt = th => { const f = 1 + 0.06 * Math.sin(3 * th + 0.5); return V3(RX * Math.cos(th) * f, 0, RZ * Math.sin(th) * f); };
  const thOf = j => thG + (j / N) * Math.PI * 2;
  const seg = [];
  for (let j = 0; j < N; j++) {
    const a = Pt(thOf(j)), b = Pt(thOf(j + 1)), c = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a), len = dir.length(); dir.normalize();
    const out = V3(c.x, 0, c.z).normalize();   // roughly outward
    const nrm = V3(dir.z, 0, -dir.x); if (nrm.dot(out) < 0) nrm.negate();
    seg.push({ j, a, b, c, dir, len: len + 0.25, ry: Math.atan2(-dir.z, dir.x), nrm, h: 1, pk: 0, dmg: 0 });
  }
  const thF = -Math.PI / 2 + 0.35 + Math.PI * 2;   // floodgate (north)
  const jF = Math.round(((thF - thG) / (Math.PI * 2)) * N);
  const thS = Math.PI / 2 - 0.6 + Math.PI * 2;
  const jS = Math.round(((thS - thG) / (Math.PI * 2)) % 1 * N);
  const isGate = j => j === 0 || j === N - 1;
  const isFlood = j => j >= jF - 1 && j <= jF + 2;
  const isSouthSluice = j => j === jS;
  const granite = graniteTexture(5); granite.repeat.set(1.6, 2);
  const stoneMat = new THREE.MeshStandardMaterial({ map: granite, roughness: 0.92 });
  const brickT = brickTexture(8); brickT.repeat.set(4, 1);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 });
  const wallIM = inst(scene, new THREE.BoxGeometry(1, 1, 1), stoneMat, N);
  const walkT = graniteTexture(7); walkT.repeat.set(2, 1.2); const walkIM = inst(scene, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: walkT, color: 0xd8d0c0, roughness: 0.95 }), N);      // wall-walk paving
  const parIM = inst(scene, new THREE.BoxGeometry(1, 1, 1), brickMat, N);                 // brick parapet strip
  const merIM = inst(scene, new THREE.BoxGeometry(1, 1, 1), brickMat, N * 2);             // merlons
  const D0 = new THREE.Object3D();
  const Wsegs = seg.filter(s => !isGate(s.j) && !isFlood(s.j));
  // progress order: j = 1 .. N-2 (gate at 0 / N-1)
  let WP = 0.35, FRONT_PART = 0.55;
  const segH = s => {                       // 0..1 built height for segment s at current WP
    if (isSouthSluice(s.j)) return 1;
    const x = WP * (N - 2) - (s.j - 1);
    return x >= 1 ? 1 : x <= 0 ? 0 : x;
  };
  function updateWall(t, parapetFn) {
    let n = 0, m = 0;
    for (const s of Wsegs) {
      let h = segH(s); if (h > 0 && h < 1) h = Math.max(h, FRONT_PART);
      const dm = s.dmg, hh = Math.max(0.001, h * (1 - 0.7 * dm));
      D0.position.set(s.c.x, WH * hh / 2, s.c.z); D0.rotation.set(dm * 0.08 * Math.sin(s.j * 3.1), s.ry, dm * 0.1 * Math.sin(s.j * 1.7)); D0.scale.set(s.len, WH * hh, WT);
      D0.updateMatrix(); wallIM.setMatrixAt(n, D0.matrix);
      D0.position.set(s.c.x, WH * hh + 0.06, s.c.z); D0.scale.set(s.len, 0.12, WT - 0.2); D0.updateMatrix(); walkIM.setMatrixAt(n, D0.matrix);
      const pk = h >= 1 ? parapetFn(s) * (1 - dm) : 0;
      const po = s.nrm.clone().multiplyScalar(WT / 2 - 0.3);
      D0.position.set(s.c.x + po.x, WH * hh, s.c.z + po.z); D0.scale.set(s.len, Math.max(0.001, 0.9 * pk), 0.6);
      D0.position.y += 0.45 * pk; if (pk < 0.001) D0.scale.set(0, 0, 0); D0.updateMatrix(); parIM.setMatrixAt(n, D0.matrix);
      for (const f of [-0.25, 0.25]) {
        const mk = clamp(pk * 2 - 1);
        D0.position.set(s.c.x + po.x + s.dir.x * f * s.len, WH * hh + 0.9 + 0.4 * mk, s.c.z + po.z + s.dir.z * f * s.len); D0.scale.set(s.len * 0.3, Math.max(0.001, 0.8 * mk), 0.6); if (mk < 0.001) D0.scale.set(0, 0, 0);
        D0.updateMatrix(); merIM.setMatrixAt(m++, D0.matrix);
      }
      n++;
    }
    wallIM.count = n; walkIM.count = n; parIM.count = n; merIM.count = m;
    wallIM.instanceMatrix.needsUpdate = walkIM.instanceMatrix.needsUpdate = parIM.instanceMatrix.needsUpdate = merIM.instanceMatrix.needsUpdate = true;
  }
  const topY = s => WH * segH(s) * (1 - 0.7 * s.dmg);

  // ---------------- main gate + half-moon outer wall ----------------
  const gA = Pt(thOf(N - 1)), gB = Pt(thOf(1)), gC = gA.clone().add(gB).multiplyScalar(0.5);
  const gDir = gB.clone().sub(gA).normalize(), gOut = V3(gC.x, 0, gC.z).normalize();
  const gate = new THREE.Group(); gate.position.copy(gC); gate.rotation.y = Math.atan2(-gDir.z, gDir.x); scene.add(gate);
  // local frame: x along the wall, +z = toward the outside?  check sign
  const gLocalOut = gOut.clone().applyAxisAngle(V3(0, 1, 0), -gate.rotation.y); const OZ = Math.sign(gLocalOut.z) || 1;
  const GW = 11.5;
  for (const sx of [1, -1]) kit.box(gate, [(GW - 4.2) / 2, WH + 0.6, 7.5], 0, [sx * (GW / 4 + 1.05), 0, 0], { material: stoneMat });
  kit.box(gate, [4.4, WH + 0.6 - 4.6, 7.5], 0, [0, 4.6, 0], { material: stoneMat });
  const doorM = kit.mat(0x7a2c22);
  for (const sx of [1, -1]) kit.box(gate, [2.05, 4.5, 0.25], 0, [sx * 1.05, 0, OZ * 2.0], { material: doorM });
  const gPav = pavilion(kit, gate, [10, 6], 2); gPav.position.y = WH + 0.6;
  const warnRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  warnRing.rotation.x = -Math.PI / 2; warnRing.position.set(0, 0.15, OZ * 5); gate.add(warnRing); warnRing.visible = false;
  // half-moon wall (ongseong) in front of the gate
  const ongR = 13, ongN = 16, ongSegs = [];
  for (let k = 0; k < ongN; k++) {
    const a0 = Math.PI * (k / ongN), a1 = Math.PI * ((k + 1) / ongN), am = (a0 + a1) / 2;
    if (k === ongN / 2 - 1 || k === ongN / 2) continue;          // central opening
    const g = new THREE.Group(); gate.add(g);
    g.position.set(Math.cos(am) * ongR, 0, OZ * (3.75 + Math.sin(am) * ongR * 0.85)); g.rotation.y = -OZ * am + Math.PI / 2 * 0;
    const L = ongR * (a1 - a0) * 1.05;
    const th = Math.atan2(-Math.sin(am), 0.85 * OZ * Math.cos(am));
    g.rotation.y = th;
    const outw = V3(Math.cos(am), 0, OZ * Math.sin(am)), lx = V3(Math.cos(th), 0, -Math.sin(th)), sg = Math.sign(outw.dot(lx)) || 1;
    kit.box(g, [3.0, WH * 0.9, L], 0, [0, 0, 0], { material: stoneMat });
    kit.box(g, [0.6, 1.1, L], 0, [sg * 1.2, WH * 0.9, 0], { material: brickMat });
    ongSegs.push({ g, k });
  }
  // small arch gatehouse on the half-moon opening
  const ongGate = new THREE.Group(); ongGate.position.set(0, 0, OZ * (3.75 + ongR * 0.85)); gate.add(ongGate);
  for (const sx of [1, -1]) kit.box(ongGate, [1.6, WH * 0.9, 3.2], 0, [sx * 2.2, 0, 0], { material: stoneMat });
  kit.box(ongGate, [6, 1.4, 3.2], 0, [0, WH * 0.9 - 1.4, 0], { material: stoneMat });
  ongSegs.push({ g: ongGate, k: ongN / 2 });

  // ---------------- watchtowers / bastions (48 structures) ----------------
  const towers = [];
  const roofC = 0x3d4148;
  for (let k = 0; k < 48; k++) {
    let j = Math.round(2 + k * (N - 4) / 48);
    if (isFlood(j)) j = jF + 3 + (k % 2); if (isGate(j)) j = 2;
    const s = seg[j];
    const g = new THREE.Group(); scene.add(g);
    const p = s.c.clone().addScaledVector(s.nrm, WT / 2 + 1.6);
    g.position.copy(p); g.rotation.y = s.ry;
    kit.box(g, [4.2, WH + 0.2, 3.6], 0, [0, 0, 0], { material: stoneMat });
    kit.box(g, [4.4, 1.0, 3.8], 0, [0, WH + 0.2, 0], { material: brickMat });
    if (k % 3 === 0) {   // pavilion watchtower
      for (const sx of [1, -1]) for (const sz of [1, -1]) kit.box(g, [0.25, 2.4, 0.25], 0xa2352a, [sx * 1.6, WH + 1.2, sz * 1.3]);
      hipRoof(kit, g, [3.6, 3.0], 1.5, roofC, WH + 3.6, 0.7);
    }
    towers.push({ g, s, k });
  }

  // ---------------- stream + floodgate ----------------
  const PF = Pt(thF), PSs = Pt(thS);
  const sDir = PSs.clone().sub(PF).normalize();
  const sLen = 1400, sMid = PF.clone().add(PSs).multiplyScalar(0.5);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10, sLen), kit.mat(0x5fa6c8, { roughness: 0.3, metalness: 0.1 }));
  water.rotation.x = -Math.PI / 2; water.rotation.z = Math.atan2(sDir.x, sDir.z) * -1 + Math.PI; water.position.set(sMid.x, 0.06, sMid.z); water.receiveShadow = true;
  water.rotation.order = 'YXZ'; water.rotation.set(-Math.PI / 2, Math.atan2(sDir.x, sDir.z), 0); scene.add(water);
  for (const sgn of [1, -1]) {   // banks
    const bank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, sLen), kit.mat(0x9a8f7a)); bank.rotation.y = Math.atan2(sDir.x, sDir.z);
    const off = V3(sDir.z, 0, -sDir.x).multiplyScalar(sgn * 5.4); bank.position.set(sMid.x + off.x, 0.2, sMid.z + off.z); bank.receiveShadow = true; scene.add(bank);
  }
  const ripN = 90, ripIM = inst(scene, new THREE.BoxGeometry(1.6, 0.05, 0.25), kit.mat(0xe8f6ff, { emissive: 0xffffff, emissiveIntensity: 0.15 }), ripN, false);
  const rR = rng(9), rip = []; for (let k = 0; k < ripN; k++) rip.push({ a: rR(), o: (rR() - 0.5) * 8 });
  // floodgate: seven arches carrying the wall over the stream
  const fs0 = seg[jF - 1].a, fs1 = seg[jF + 2].b, fC = fs0.clone().add(fs1).multiplyScalar(0.5), fDir = fs1.clone().sub(fs0), fL = fDir.length(); fDir.normalize();
  const flood = new THREE.Group(); flood.position.copy(fC); flood.rotation.y = Math.atan2(-fDir.z, fDir.x); scene.add(flood);
  const archParts = [];
  const nA = 7, pierW = 1.0, openW = (fL - pierW * (nA + 1)) / nA;
  for (let k = 0; k <= nA; k++) { const x = -fL / 2 + pierW / 2 + k * (pierW + openW); archParts.push(kit.box(flood, [pierW, 3.0, WT + 0.4], 0, [x, 0, 0], { material: stoneMat })); }
  const arcMat = kit.mat(0xd8cfbd);
  for (let k = 0; k < nA; k++) {
    const x = -fL / 2 + pierW + openW / 2 + k * (pierW + openW);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(openW / 2, openW / 2, WT + 0.45, 12, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xcfc6b2, side: THREE.DoubleSide, roughness: 0.9 }));
    ring.rotation.x = Math.PI / 2; ring.rotation.z = 0; ring.position.set(x, 3.0, 0); ring.castShadow = true; flood.add(ring); archParts.push(ring);
    for (const sz of [1, -1]) { const tor = new THREE.Mesh(new THREE.TorusGeometry(openW / 2 + 0.15, 0.22, 5, 12, Math.PI), arcMat); tor.position.set(x, 3.0, sz * (WT / 2 + 0.25)); tor.castShadow = true; flood.add(tor); archParts.push(tor); }
  }
  // spandrel + deck above the arches
  const deck = kit.box(flood, [fL, WH - 3.0 - 0.0, WT + 0.4], 0, [0, 3.0 + openW / 2 * 0.0, 0], { material: stoneMat });
  deck.scale.y = 1; deck.position.y = 3.0 + (WH - 3.0) / 2 + openW / 4; deck.scale.y = (WH - 3.0 - openW / 2) / (WH - 3.0);
  archParts.push(deck);
  const fPav = pavilion(kit, flood, [9, 5], 1); fPav.position.set(0, WH, 0); archParts.push(fPav);
  const fPar = kit.box(flood, [fL, 1.0, 0.6], 0, [0, WH, (WT / 2 - 0.3)], { material: brickMat }); archParts.push(fPar);
  const fPar2 = kit.box(flood, [fL, 1.0, 0.6], 0, [0, WH, -(WT / 2 - 0.3)], { material: brickMat }); archParts.push(fPar2);
  archParts.forEach(o => (o.userData.y0 = o.position.y));
  // south sluice (simple culvert in the wall)
  { const s = seg[jS]; const g = new THREE.Group(); g.position.copy(s.c); g.rotation.y = s.ry; scene.add(g); }

  // ---------------- town inside ----------------
  const houses = [], rT = rng(33);
  for (let k = 0; k < 400 && houses.length < 110; k++) {
    const x = (rT() - 0.5) * RX * 1.6, z = (rT() - 0.5) * RZ * 1.6;
    if ((x / (RX * 0.8)) ** 2 + (z / (RZ * 0.8)) ** 2 > 1) continue;
    const rel = V3(x, 0, z).sub(PF), along = rel.dot(sDir), perp = rel.clone().sub(sDir.clone().multiplyScalar(along)).length();
    if (perp < 12) continue;
    if (Math.hypot(x + 20, z - 8) < 26) continue;          // central yard (pay table, book)
    if (Math.abs(x) < 9 && z > 30) continue;               // main street to the gate
    if (houses.some(h => Math.hypot(h.x - x, h.z - z) < 9)) continue;
    if ([seg[Math.round(0.40 * (N - 2)) + 1].c, seg[Math.round(0.40 * (N - 2)) - 2].c, seg[jF].c].some(c => Math.hypot(c.x - x, c.z - z) < 34)) continue;
    houses.push({ x, z, ry: (rT() < 0.5 ? 0 : Math.PI / 2) + (rT() - 0.5) * 0.2, w: 6 + rT() * 3, d: 4 + rT() * 1.5 });
  }
  instBoxes(scene, kit.mat(0xefe8da), houses.map(h => ({ p: [h.x, 1.4, h.z], s: [h.w, 2.8, h.d], ry: h.ry })));
  instBoxes(scene, kit.mat(0x8a6a4a), houses.map(h => ({ p: [h.x, 0.25, h.z], s: [h.w + 0.6, 0.5, h.d + 0.6], ry: h.ry })));
  { const geo = new THREE.CylinderGeometry(0.5 * Math.SQRT2 * 0.35, 0.5 * Math.SQRT2, 1, 4, 1); geo.rotateY(Math.PI / 4);
    const tT = tileTexture(); const rm = inst(scene, geo, new THREE.MeshStandardMaterial({ map: tT, roughness: 0.85 }), houses.length);
    houses.forEach((h, i) => { D0.position.set(h.x, 2.8 + 1.0, h.z); D0.rotation.set(0, h.ry, 0); D0.scale.set(h.w + 2, 2.0, h.d + 2); D0.updateMatrix(); rm.setMatrixAt(i, D0.matrix); });
    instBoxes(scene, kit.mat(0xe9e4da), houses.map(h => ({ p: [h.x, 4.85, h.z], s: [(h.w + 2) * 0.36, 0.3, 0.35], ry: h.ry }))); }
  const rTr = rng(44);
  for (let k = 0; k < 70; k++) { const a = rTr() * Math.PI * 2, r = 1.25 + rTr() * 0.9; kit.tree(scene, [Math.cos(a) * RX * r, 0, Math.sin(a) * RZ * r], 1.6 + rTr() * 1.4); }
  // main road from the south to the gate
  kit.box(scene, [9, 0.08, 400], 0xcbbd9c, [gC.x, 0, gC.z + 200]);
  kit.box(scene, [9, 0.08, 60], 0xcbbd9c, [gC.x, 0, gC.z - 30]);

  // ---------------- modern city around (only after S16) ----------------
  const modern = new THREE.Group(); scene.add(modern); modern.visible = false;
  { const rC = rng(77), list = [];
    for (let k = 0; k < 900 && list.length < 260; k++) {
      const a = rC() * Math.PI * 2, r = 1.75 + rC() * 2.4, x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r;
      if (Math.abs(x - gC.x) < 90 && z > 60) continue;      // keep the lawn + gate road open
      if (list.some(b => Math.hypot(b.p[0] - x, b.p[2] - z) < 16)) continue;
      const h = 8 + Math.pow(rC(), 2) * 55, w = 10 + rC() * 6;
      list.push({ p: [x, h / 2, z], s: [w, h, w * (0.7 + rC() * 0.4)], ry: rC() * 0.4, c: rC() < 0.5 ? 0xc3c9d0 : 0xd8d2c6 });
    }
    instBoxes(modern, kit.mat(0xffffff), list);
  }
  const ringRoadR = 1.42;
  const cars = [];
  for (let k = 0; k < 26; k++) { const c = kit.car(modern, [0, 0, 0], style.PALETTE.cars[k % 7]); cars.push({ c, a0: k / 26 * Math.PI * 2, v: (k % 2 ? 1 : -1) * 0.05 }); }
  const ringRoad = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 96), kit.mat(0x6a6a6e)); ringRoad.rotation.x = -Math.PI / 2; ringRoad.scale.set(RX * ringRoadR, RZ * ringRoadR, 1); ringRoad.position.y = 0.07; modern.add(ringRoad);

  // ---------------- people ----------------
  const jackets = [0xf1ede2, 0xe6dcc4, 0xd8cdb4, 0xc9b48e, 0xf4f0e6];
  const workers = [];
  const puzzled = []; for (let k = 0; k < 3; k++) puzzled.push(villager(kit, scene, jackets[k + 1], k * 2, { band: true }));
  const rW = rng(55);
  for (let k = 0; k < 40; k++) { const v = villager(kit, scene, jackets[k % 5], k, { band: k % 3 === 0 }); workers.push({ v, s: rW(), sp: 0.004 + rW() * 0.004, side: rW() < 0.5 ? 1 : -1, off: 5 + rW() * 6 }); }

  const hookFolk = []; { const rH2 = rng(66); for (let k = 0; k < 26; k++) { const v = villager(kit, scene, jackets[k % 5], k * 0.9, { band: k % 2 === 0 }); if (k % 3 === 0) kit.box(v.userData.body, [0.7, 0.45, 0.6], 0xbdb5a5, [0, 1.75, 0]); hookFolk.push({ v, f: rH2(), o: k % 2 ? 0.4 + rH2() * 0.6 : 9.5 + rH2() * 3 }); } }
  // ---------------- construction front: hauling crew, crane, carts, lifting pole ----------------
  const jFr = Math.round(0.40 * (N - 2)) + 1;           // front segment while WP = 0.40
  const sFr = seg[jFr];
  const inward = sFr.nrm.clone().negate();
  const frontStone = kit.box(scene, [2.2, 1.3, 1.6], 0, [0, 0, 0], { material: stoneMat });
  const rollers = []; for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.2, 8), kit.mat(0x8a6a4a)); r.rotation.x = Math.PI / 2; r.castShadow = true; scene.add(r); rollers.push(r); }
  const haulers = []; for (let k = 0; k < 8; k++) haulers.push(villager(kit, scene, jackets[k % 5], k * 1.3, { band: true }));
  const haulRopes = []; for (let k = 0; k < 2; k++) { const geo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6); geo.translate(0, 0.5, 0); const m = new THREE.Mesh(geo, kit.mat(0xd8c49a)); scene.add(m); haulRopes.push(m); }
  const setRope = (m, A, B) => { m.position.copy(A); m.scale.set(1, Math.max(0.01, A.distanceTo(B)), 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize()); };
  const crane = geojunggi(kit, scene, 9.5, 5);
  const cranePos = sFr.c.clone().addScaledVector(inward, WT / 2 + 3.2);
  crane.position.copy(cranePos); crane.rotation.y = sFr.ry;
  const liftStone = kit.box(scene, [2.0, 1.2, 1.5], 0, [0, 0, 0], { material: stoneMat });
  const winchers = []; for (let k = 0; k < 4; k++) winchers.push(villager(kit, scene, jackets[(k + 2) % 5], k * 2.1, { band: true }));
  const topWorker = villager(kit, scene, 0xe6dcc4, 5, { band: true });
  // carts + lifting pole (nokro) a few segments further on
  const sNk = seg[jFr - 3];
  const carts = []; for (let k = 0; k < 3; k++) carts.push(oxCart(kit, scene, 0xbdb5a5));
  const nokro = new THREE.Group(); scene.add(nokro);
  const nkPos = sNk.c.clone().addScaledVector(inward, WT / 2 + 3.5); nokro.position.copy(nkPos);
  kit.box(nokro, [0.5, 13, 0.5], 0x9a7048, [0, 0, 0]);
  for (let k = 0; k < 3; k++) { const a = k * 2.1; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 13.5, 6), kit.mat(0x7a5a3a)); st.position.set(Math.cos(a) * 2.2, 6.3, Math.sin(a) * 2.2); st.lookAt(0, 13, 0); st.rotateX(Math.PI / 2); nokro.add(st); }
  const boom = new THREE.Group(); boom.position.y = 11; nokro.add(boom);
  kit.box(boom, [9, 0.35, 0.35], 0x8a6038, [3.5, 0, 0], { center: true });
  const nkRope = (() => { const geo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6); geo.translate(0, 0.5, 0); const m = new THREE.Mesh(geo, kit.mat(0xd8c49a)); scene.add(m); return m; })();
  const nkStone = kit.box(scene, [1.8, 1.1, 1.4], 0, [0, 0, 0], { material: stoneMat });

  // ---------------- royal procession (S1) ----------------
  const proc = new THREE.Group(); scene.add(proc);
  const procPeople = [];
  const pal = new THREE.Group(); proc.add(pal);
  kit.box(pal, [2.4, 1.6, 1.6], 0xa2352a, [0, 1.3, 0]); hipRoof(kit, pal, [2.2, 1.4], 0.8, 0xc9a13a, 2.9, 0.3);
  for (const sz of [1, -1]) kit.box(pal, [5.5, 0.15, 0.15], 0x6a4428, [0, 1.35, sz * 0.95]);
  for (const [dx, dz] of [[2.2, 1], [2.2, -1], [-2.2, 1], [-2.2, -1]]) { const b = villager(kit, pal, 0xa2352a, dx * dz, { hat: true }); b.position.set(dx, 0, dz * 1.15); procPeople.push(b); }
  const flags = [];
  const flagCols = [0xd8453a, 0x2f5fa8, 0xf2c14e, 0x3f8a5a, 0xf4f0e6];
  for (let k = 0; k < 10; k++) {
    const p = villager(kit, proc, k % 2 ? 0x2f5fa8 : 0xa2352a, k, { hat: true }); p.position.set(-6 - (k >> 1) * 2.6 + (k < 6 ? 14 : 0), 0, (k % 2 ? 1 : -1) * 2.6); procPeople.push(p);
    if (k < 8) { kit.box(p, [0.08, 4.2, 0.08], 0x5a3e26, [0.3, 0, 0.3]); const f = kit.box(p, [0.06, 1.3, 1.1], flagCols[k % 5], [0.3, 2.9, 0.9]); flags.push(f); }
  }
  proc.rotation.y = Math.PI / 2;   // walk toward -z (toward the gate)
  const planner = villager(kit, scene, 0x2f4a6a, 2, { hat: true });
  const scroll = kit.box(planner.userData.arms[0], [0.1, 0.1, 0.9], 0xf1e6cc, [0.35, -0.6, -0.3]);

  // ---------------- pay table (S12) ----------------
  const payC = V3(-20, 0, 8);
  const payG = new THREE.Group(); payG.position.copy(payC); scene.add(payG);
  kit.box(payG, [3.4, 0.9, 1.6], 0x7a5434, [0, 0, 0]);
  const coinPile = kit.box(payG, [0.8, 0.4, 0.6], 0xc9a13a, [-0.6, 0.9, 0], { metalness: 0.4, roughness: 0.4 });
  const clerk = villager(kit, payG, 0x2f4a6a, 3, { hat: true }); clerk.position.set(0, 0, -1.4); clerk.rotation.y = -Math.PI / 2;
  const queue = []; for (let k = 0; k < 9; k++) { const v = villager(kit, payG, jackets[k % 5], k * 0.7, { band: k % 2 === 0 }); queue.push(v); }
  const coins = []; for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), kit.mat(0xe3b544, { metalness: 0.5, roughness: 0.35, emissive: 0x553300, emissiveIntensity: 0.4 })); c.castShadow = true; payG.add(c); coins.push(c); }

  // ---------------- the construction record (book) ----------------
  const pTex = ['crane', 'gate', 'names', 'coins', 'arches', 'wall'].map(pageTexture);
  const bookG = book(kit, scene, 6, 8, [pTex[5], pTex[0], pTex[1], pTex[2]]);
  bookG.position.set(payC.x - 4, 0, payC.z - 2); bookG.visible = false;

  // ---------------- kites + kids on the lawn (S15) ----------------
  const lawn = gC.clone().addScaledVector(gOut, 48);
  const kids = [], kites = [], strings = [];
  const kcols = [['#d8453a', '#2f5fa8'], ['#2f5fa8', '#f2c14e'], ['#3f8a5a', '#d8453a'], ['#f2c14e', '#2f5fa8'], ['#9b4fd1', '#3f8a5a']];
  for (let k = 0; k < 5; k++) {
    const kd = villager(kit, scene, jackets[k % 5], k * 1.7); kd.scale.setScalar(0.75); kd.position.set(lawn.x - 16 + k * 8, 0, lawn.z + 6 + (k % 2) * 3); kd.rotation.y = Math.PI / 2; kids.push(kd);
    kites.push(kite(kit, scene, kcols[k][0], kcols[k][1], k));
    const geo = new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 1, 0)]); const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x333333 })); scene.add(ln); strings.push(ln);
  }

  // ---------------- rubble for the damage beat ----------------
  const dmgSet = Wsegs.filter(s => s.j >= 1 && s.j <= 6 || s.j >= N - 7 && s.j <= N - 2);
  const rubN = 280, rubIM = inst(scene, new THREE.IcosahedronGeometry(0.9, 0), kit.mat(0x9a9080), rubN);
  const rR2 = rng(19), rub = [];
  for (let k = 0; k < rubN; k++) { const s = dmgSet[k % dmgSet.length]; rub.push({ p: s.c.clone().addScaledVector(s.nrm, (rR2() - 0.3) * 7).addScaledVector(s.dir, (rR2() - 0.5) * 5), sc: 1.3 + rR2() * 1.5, r: rR2() * 6 }); }
  const gateRub = []; for (let k = 0; k < 60; k++) gateRub.push({ p: gC.clone().addScaledVector(gOut, 4 + rR2() * 22).addScaledVector(gDir, (rR2() - 0.5) * 34), sc: 1.2 + rR2() * 1.6, r: rR2() * 6 });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GUS_S_FIN = 0.84;

  // ---------------- labels (HUD) ----------------
  const L = (txt, opt) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opt); s.visible = false; return s; };
  const lab = {
    km: L('5.7 KM'), ten: L('10 YEARS?'), slow: L('TOO SLOW', { color: '#ffd0c8' }), crane: L('GEOJUNGGI'), pole: L('LIFTING POLE'),
    stone: L('STONE WALL'), brick: L('BRICK BATTLEMENTS', { color: '#ffe9c8' }), weak: L('WEAK SPOT', { color: '#ffd0c8' }), moon: L('HALF-MOON WALL'),
    arches: L('7 ARCHES'), wages: L('DAILY WAGES', { color: '#ffe9a8' }), yrs: L('1794 → 1796'), u3: L('UNDER 3 YEARS', { color: '#ffe9a8' }),
    rec: L('CONSTRUCTION RECORD'), c20: L('20TH CENTURY', { color: '#ffd0c8' }), r70: L('1970s: REBUILT'), title: L('HWASEONG FORTRESS', { color: '#fff4dc' }), sub: L('Suwon · 1796'),
  };
  const cnt = []; for (let k = 0; k <= 48; k++) cnt.push(L(String(k)));
  const bub = { hmm: kit.bubble(scene, 'Hmm...', [0, 0, 0], 1), fly: kit.bubble(scene, 'Still flying!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  Object.values(bub).forEach(b => (b.visible = false));
  const hudList = [];   // [sprite, t0, t1, ox, oy, frac]
  const H = (s, a, b, ox, oy, frac = 0.075) => hudList.push([s, a, b, ox, oy, frac]);

  // ---------------- key times ----------------
  const kmT = wordT(/five|^5/i, 0, 2.4), tenT = wordT(/^ten|^10/i, T0(1), T0(1) + 2.4);
  const slowT = T0(3) + 0.3, craneT = wordT(/geojunggi|guh|crane/i, T0(4), T0(4) + 1.5);
  const floatT = wordT(/float/i, T0(4), T0(4) + D(4) * 0.7);
  const brickT0 = wordT(/brick/i, T0(6), T0(6) + 1.8);
  const moonT = T0(8) + 0.3, t48 = wordT(/forty|48/i, T0(9), T0(9) + 1.6);
  const archT = wordT(/arches|seven/i, T0(11), T0(11) + 1.8);
  const wageT = wordT(/wages/i, T0(12), T0(12) + 2.4);
  const y96T = wordT(/seventeen|1796/i, T0(13), T0(13) + 1.0), u3T = wordT(/under/i, T0(13), T0(13) + 2.4);
  const dropT = wordT(/drops/i, T0(15), T0(15) + D(15) * 0.55);
  const c20T = wordT(/twentieth|20th/i, T0(16), T0(16) + 2.0), dmgT = wordT(/damaged/i, T0(16), T0(16) + 1.6), r70T = wordT(/nineteen|1970/i, T0(17), T0(17) + 0.6);
  H(lab.km, kmT, T1(0) + 0.1, 0, 1.12, 0.09);
  H(lab.ten, tenT, T1(1) + 0.1, 0, 1.12, 0.08);
  H(lab.slow, slowT + 0.5, T1(3) + 0.1, 0, 1.12, 0.08);
  H(lab.crane, craneT, T1(4) + 0.1, 0, 1.12, 0.08);
  H(lab.pole, T0(5) + 1.4, T1(5) + 0.1, 0, 1.12, 0.07);
  H(lab.stone, T0(6) + 0.4, T1(6) + 0.1, 0, 0.62, 0.065);
  H(lab.brick, brickT0, T1(6) + 0.1, 0, 1.12, 0.065);
  H(lab.weak, T0(7) + 0.6, T0(8), 0, 1.12, 0.08);
  H(lab.moon, moonT + 0.4, T1(8) + 0.1, 0, 1.12, 0.075);
  H(lab.arches, archT, T1(11) + 0.1, 0, 1.12, 0.08);
  H(lab.wages, wageT, T1(12) + 0.1, 0, 1.12, 0.075);
  H(lab.yrs, y96T, T1(13) + 0.1, 0, 1.18, 0.075);
  H(lab.u3, u3T, T1(13) + 0.1, 0, 0.68, 0.07);
  H(lab.rec, T0(14) + 0.5, T1(14) + 0.1, 0, 1.12, 0.06);
  H(lab.c20, c20T, T0(17), 0, 1.12, 0.075);
  H(lab.r70, r70T, T1(17) + 0.1, 0, 1.12, 0.07);
  H(lab.title, T0(18) + 0.5, T0(19), 0, 1.2, 0.075);
  H(lab.sub, T0(18) + 1.0, T0(19), 0, 0.78, 0.055);

  // ---------------- schedule helpers ----------------
  const WPat = t => {
    if (t < T0(2)) return 0.33 + 0.07 * prog(t, 0, T0(2), ease.linear);
    if (t < T0(4)) return 0.40;
    if (t < T0(5)) return 0.40;
    if (t < T0(6)) return lerp(0.405, 0.45, prog(t, T0(5), D(5), ease.linear));
    if (t < T0(7)) return lerp(0.45, 0.55, prog(t, T0(6), D(6), ease.linear));
    if (t < T0(13)) return lerp(0.55, 0.9, prog(t, T0(7), T0(13) - T0(7), ease.linear));
    return lerp(0.9, 1.0, prog(t, T0(13) + 0.2, D(13) * 0.8, ease.inOut));
  };
  const jB = jFr - 8;   // brick wave origin (S6 close section)
  const parapetAt = (t) => s => {
    if (t < T0(6)) return 0;
    const dj = Math.abs(s.j - jB);
    const delay = dj < 14 ? dj * 0.12 : 2.4;
    return prog(t, (brickT0 ?? T0(6) + 0.6) - 0.3 + delay, 0.6, ease.out);
  };
  const pop = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));

  // ---------------- update ----------------
  const tmpV = V3(0, 0, 0); let NT = 0;
  on(t => {
    // time of day
    setGolden(clamp(prog(t, T0(18) - 0.2, 1.4)));
    const focus = t < T0(1) ? sFr.c : t < T0(2) ? gC : t < T0(7) ? sFr.c : t < T0(10) ? gC : t < T0(12) ? fC : t < T0(14) ? payC : t < T0(16) ? lawn : gC;
    sun.target.position.set(focus.x, 0, focus.z);
    let sunA = 0;
    if (t >= T0(3) && t < T0(4)) sunA = (t - T0(3)) * 2.2;          // days fly past
    sun.position.set(focus.x + 140 * Math.cos(0.8 + sunA), sun.position.y, focus.z + 150 * Math.sin(0.8 + sunA) + 0);

    // wall
    WP = WPat(t);
    FRONT_PART = t >= T0(4) && t < T0(5) ? lerp(0.55, 0.75, prog(t, floatT + 1.0, 0.4)) : 0.55;
    const dmgK = t >= T0(16) ? prog(t, dmgT - 0.2, 0.8, ease.out) : 0;
    const rebuild = j => (t >= T0(17) ? prog(t, r70T + 0.8 + (Math.abs(j < 60 ? j : j - N)) * 0.18, 0.7, ease.out) : 0);
    dmgSet.forEach(s => (s.dmg = t >= T0(16) && t < T0(18) ? dmgK * (1 - rebuild(s.j)) : 0));
    updateWall(t, parapetAt(t));

    // gate pavilion damage / rebuild
    const gR = t >= T0(17) ? prog(t, r70T + 0.6, 1.2, ease.out) : 0;
    const gD = t >= T0(16) && t < T0(18) ? dmgK * (1 - gR) : 0;
    gPav.position.y = WH + 0.6 - gD * 6; gPav.rotation.z = gD * 0.25; gPav.visible = gD < 0.97;
    gPav.scale.setScalar(1 - gD * 0.4);
    // rubble
    const rubK = Math.max(gD, dmgK * (t < T0(18) ? 1 - prog(t, r70T + 0.8, 2.6) : 0));
    let rn = 0;
    if (rubK > 0.01) {
      for (const r of [...rub, ...gateRub]) { if (rn >= rubN) break; D0.position.set(r.p.x, 0.2, r.p.z); D0.rotation.set(r.r, r.r * 1.3, 0); D0.scale.setScalar(r.sc * rubK); D0.updateMatrix(); rubIM.setMatrixAt(rn++, D0.matrix); }
    }
    rubIM.count = rn; rubIM.instanceMatrix.needsUpdate = true;

    // half-moon wall: absent until S8, rises then
    const moonK = t >= T0(8) ? 1 : 0;
    ongSegs.forEach(({ g, k }) => { const kk = t < T0(8) ? 0 : prog(t, moonT + Math.abs(k - ongN / 2) * 0.1, 0.6, ease.out); g.visible = kk > 0.01; const dm = k % 3 !== 1 ? gD * 0.65 : 0; g.scale.set(1, Math.max(0.01, kk * (1 - dm)), 1); g.rotation.x = dm * 0.15 * Math.sin(k * 2.3); });
    const towerDmg = k => { const j = towers[k].s.j; return (j <= 6 || j >= N - 7) ? Math.max(gD, dmgK * (t < T0(18) ? 1 - rebuild(j) : 0)) : 0; };
    warnRing.visible = t >= T0(7) && t < T0(8) + 0.8; warnRing.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(t * 5)); warnRing.scale.setScalar(1 + 0.08 * Math.sin(t * 5));

    // towers: hidden before S9, pop in sequence around the ring during S9
    let nT = 0;
    towers.forEach(({ g, k }) => {
      const ta = T0(9) + 0.2 + k * (D(9) * 0.8 / 48);
      const kk = t < T0(9) ? 0 : pop(t, ta, 0.35); g.visible = kk > 0.01; const dm = towerDmg(k); g.scale.set(1, Math.max(0.01, kk * (1 - 0.7 * dm)), 1); g.rotation.z = dm * 0.12;
      if (t >= ta + 0.1) nT++;
    });
    NT = nT;

    // floodgate: hidden before S11, rises
    archParts.forEach((o, i) => { const kk = t < T0(11) ? 0 : prog(t, T0(11) + 0.3 + (i % 9) * 0.08, 0.8, ease.out); o.visible = kk > 0.01; o.position.y = o.userData.y0 - (1 - kk) * 7; });
    // ripples on the stream
    rip.forEach((r, i) => { const a = ((r.a + t * 0.012) % 1) - 0.5; const p = sMid.clone().addScaledVector(sDir, a * 600).add(V3(sDir.z, 0, -sDir.x).multiplyScalar(r.o)); D0.position.set(p.x, 0.12, p.z); D0.rotation.set(0, Math.atan2(sDir.x, sDir.z) + Math.PI / 2, 0); D0.scale.set(1, 1, 1); D0.updateMatrix(); ripIM.setMatrixAt(i, D0.matrix); });
    ripIM.instanceMatrix.needsUpdate = true;

    // modern city
    modern.visible = t >= T0(16);
    cars.forEach(c => { const a = c.a0 + t * c.v; c.c.position.set(Math.cos(a) * RX * (ringRoadR + 0.03), 0.07, Math.sin(a) * RZ * (ringRoadR + 0.03)); c.c.rotation.y = -a + (c.v > 0 ? -Math.PI / 2 : Math.PI / 2); });

    // workers walking along the inside/outside of the ring (before the record era)
    workers.forEach((w, i) => {
      const on = t >= T0(1) && t < T0(14);
      w.v.visible = on; if (!on) return;
      const s = ((w.s + t * w.sp) % 1 + 1) % 1, th = thG + s * Math.PI * 2;
      const p = Pt(th), q = Pt(th + 0.01), dd = q.clone().sub(p).normalize();
      const n = V3(p.x, 0, p.z).normalize();
      w.v.position.copy(p).addScaledVector(n, w.side * w.off); w.v.rotation.y = Math.atan2(-dd.z, dd.x); w.v.userData.walk(t, true);
    });

    hookFolk.forEach(({ v, f, o }, i) => { v.visible = t < T0(1); if (!v.visible) return; const k = f * 1.1 - t * 0.012, A = hookP(k), B = hookP(k - 0.01); v.position.copy(A.p).addScaledVector(A.n, WT / 2 + o); const d = B.p.clone().sub(A.p); v.rotation.y = Math.atan2(-d.z, d.x); v.userData.walk(t + i, true, 8); });
    // hauling crew (S0-S3): block on rollers crawling toward the front
    const haulOn = t < T0(4);
    const crawl = t < T0(2) ? 0.4 + t * 0.05 : 0.4 + (t - T0(2)) * 0.12;
    const hp = sFr.c.clone().addScaledVector(inward, WT / 2 + 3).addScaledVector(sFr.dir, -14 + crawl * 1.0);
    frontStone.visible = haulOn; frontStone.position.set(hp.x, 0.36, hp.z); frontStone.rotation.y = sFr.ry;
    rollers.forEach((r, k) => { r.visible = haulOn; const rp = hp.clone().addScaledVector(sFr.dir, -0.9 + k * 0.6 + ((crawl * 2) % 0.6)); r.position.set(rp.x, 0.18, rp.z); r.rotation.y = sFr.ry; r.rotateY(0); });
    haulers.forEach((v, k) => { v.visible = haulOn; const row = k >> 1, side = k % 2 ? 1 : -1; const p = hp.clone().addScaledVector(sFr.dir, 2.5 + row * 1.3).addScaledVector(inward, side * 0.7); v.position.copy(p); v.rotation.y = sFr.ry; v.userData.haul(t, 3); });
    haulRopes.forEach((m, k) => { m.visible = haulOn; const side = k ? 1 : -1; const A = hp.clone().addScaledVector(sFr.dir, 1.1).addScaledVector(inward, side * 0.5); A.y = 0.9; const B = hp.clone().addScaledVector(sFr.dir, 2.5 + 3 * 1.3 + 0.3).addScaledVector(inward, side * 0.7); B.y = 1.15; setRope(m, A, B); });

    // crane (S4): lift a stone, slide it onto the wall
    const craneOn = t >= T0(4) && t < T0(7);
    crane.visible = craneOn;
    const lk = prog(t, T0(4) + 0.4, Math.max(0.5, floatT - T0(4)), ease.inOut);
    const slide = prog(t, floatT + 0.15, 0.7, ease.inOut);
    const liftY = t < T0(4) ? 0.6 : lerp(0.6, WH + 1.4, lk);
    crane.userData.set(liftY + 0.95, t, t >= T0(4) && lk < 0.999);
    const ls = cranePos.clone().addScaledVector(sFr.nrm, slide * (WT / 2 + 3.2));
    liftStone.visible = craneOn && t >= T0(4) - 0.01 && t < floatT + 1.0;
    liftStone.position.set(ls.x, liftY + (slide > 0.98 ? -0.6 * prog(t, floatT + 0.85, 0.15) : 0), ls.z); liftStone.rotation.y = sFr.ry;
    winchers.forEach((v, k) => { v.visible = craneOn; const side = k < 2 ? 1 : -1, p = cranePos.clone().addScaledVector(sFr.dir, 0).addScaledVector(sFr.nrm, 0); const lp = V3(side * (2.5 + 0.9 + 0.9), 0, (k % 2 ? 1 : -1) * 0.9).applyAxisAngle(V3(0, 1, 0), sFr.ry); v.position.copy(p).add(lp); v.rotation.y = sFr.ry + (side > 0 ? Math.PI : 0); v.userData.arms.forEach((a, i) => (a.rotation.z = 1.4 + Math.sin(t * 6 + i * Math.PI + k) * 0.6)); });
    const tw = sFr.c.clone().addScaledVector(sFr.dir, 2.2); topWorker.visible = craneOn; topWorker.position.set(tw.x, WH * FRONT_PART + 0.05, tw.z); topWorker.rotation.y = sFr.ry + Math.PI; topWorker.userData.walk(t, false); topWorker.userData.arms.forEach(a => (a.rotation.z = 1.0 + Math.sin(t * 3) * 0.3));
    if (t >= T0(5)) topWorker.position.y = WH + 0.05;

    // carts + lifting pole (S5)
    const cartOn = t >= T0(5) - 0.01 && t < T0(7);
    if (t < T0(1)) { carts.forEach((c, k) => { c.visible = true; const A = hookP(0.25 + k * 0.28 - t * 0.02); const q = hookP(0.26 + k * 0.28 - t * 0.02); c.position.copy(A.p).addScaledVector(A.n, WT / 2 + 7.6); const d = q.p.clone().sub(A.p); c.rotation.y = Math.atan2(d.z, -d.x); c.userData.roll(t, true); }); }
    else carts.forEach((c, k) => {
      c.visible = cartOn;
      const u = (t - T0(5)) * 3.2 - k * 7;
      const p = nkPos.clone().addScaledVector(inward, 4.5 + k * 0.3).addScaledVector(sNk.dir, 15 - u);
      c.position.copy(p); c.rotation.y = sNk.ry + Math.PI; c.userData.roll(t, true);
    });
    nokro.visible = cartOn;
    const sw = prog(t, T0(5) + 0.8, D(5) * 0.7, ease.inOut);
    boom.rotation.y = lerp(1.9, 0.0, sw) + 0;
    const bAng = sNk.ry + boom.rotation.y;
    const tip = nkPos.clone().add(V3(Math.cos(bAng) * 7.5, 11, -Math.sin(bAng) * 7.5));
    const nkY = lerp(1.0, WH + 1.6, prog(t, T0(5) + 0.4, 0.9, ease.out));
    nkStone.visible = cartOn; nkStone.position.set(tip.x, nkY, tip.z); nkStone.rotation.y = bAng;
    nkRope.visible = cartOn; setRope(nkRope, V3(tip.x, nkY + 1.1, tip.z), tip);

    // procession (S1)
    const procOn = t >= T0(1) && t < T0(2);
    proc.visible = procOn; planner.visible = procOn;
    if (procOn) {
      const u = t - T0(1);
      proc.position.set(gC.x - 4.5, 0, gC.z + 46 - u * 3.2);
      procPeople.forEach(p => p.userData.walk(t, true, 6));
      flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 5 + i) * 0.35));
      planner.position.set(gC.x + 6, 0, gC.z + 14); planner.rotation.y = Math.PI * 0.75; planner.userData.walk(t, false); planner.userData.arms[0].rotation.z = 1.2 + Math.sin(t * 4) * 0.15;
    }

    puzzled.forEach((v, k) => { v.visible = t >= T0(10) && t < T0(11) + 0.5; if (!v.visible) return; const n = seg[jF].nrm; const p = fC.clone().addScaledVector(n, -5 - k * 1.6).addScaledVector(fDir, 7.8 + (k % 2) * 1.3); v.position.copy(p); v.rotation.y = Math.atan2(-(fC.z - p.z), fC.x - p.x); v.userData.walk(t, false); v.userData.arms[0].rotation.z = 2.4 + Math.sin(t * 3 + k) * 0.2; v.userData.body.rotation.x = Math.sin(t * 1.5 + k) * 0.08; });
    // pay table (S12)
    const payOn = t >= T0(12) && t < T0(13);
    payG.visible = payOn;
    if (payOn) {
      const u = t - T0(12);
      queue.forEach((v, k) => {
        const f = k - u * 1.6; const dn = f < 0;
        const x = dn ? 2.2 + (-f) * 1.4 : -1.2 - f * 1.2, z = dn ? 2.2 + (-f) * 0.6 : 1.4;
        v.position.set(x, 0, z); v.rotation.y = dn ? -0.5 : 0; v.userData.walk(t + k, true, 7);
        v.visible = !(dn && -f > 6);
      });
      coins.forEach((c, k) => { const f = u * 1.6 - k; const kk = clamp(f); c.visible = f > 0 && f < 2; c.position.set(lerp(-0.6, -1.0, kk), 1.2 + Math.sin(kk * Math.PI) * 1.6, lerp(0, 1.3, kk)); c.rotation.x = f * 8; });
      clerk.userData.arms[1].rotation.z = 1.2 + Math.sin(u * 10) * 0.4;
    }

    // book (S14 and S17)
    const bookOn = (t >= T0(14) && t < T0(15)) || (t >= T0(17) && t < T0(18));
    bookG.visible = bookOn;
    if (bookOn) {
      const s14 = t < T0(15);
      bookG.position.copy(s14 ? V3(payC.x, 0, payC.z) : gC.clone().addScaledVector(gOut, 24).add(V3(-9, 0, 0)));
      bookG.rotation.y = s14 ? 0.0 : 0.0;
      const u = t - (s14 ? T0(14) + 0.6 : T0(17) + 0.3), per = 0.85;
      const n = Math.floor(Math.max(0, u) / per), k = clamp((Math.max(0, u) % per) / (per * 0.8));
      const A = pTex[(2 * n) % 6], B = pTex[(2 * n + 1) % 6], C2 = pTex[(2 * n + 2) % 6], Dd = pTex[(2 * n + 3) % 6];
      bookG.userData.setPages(n ? pTex[(2 * n - 1 + 6) % 6] : pTex[5], B);
      bookG.userData.front.map = B; bookG.userData.back.map = C2; bookG.userData.front.needsUpdate = bookG.userData.back.needsUpdate = true;
      bookG.userData.flip(u < 0 ? 0 : ease.inOut(k));
      if (k >= 1) bookG.userData.setPages(C2, Dd);
      kit.popScale(bookG, prog(t, s14 ? T0(14) : T0(17), 0.5, ease.back));
    }

    // kites (S15)
    const kiteOn = t >= T0(15) && t < T0(16);
    const fall = kiteOn ? prog(t, dropT + 0.1, 1.3, ease.in) : 0;
    kites.forEach((k, i) => {
      k.visible = kiteOn; strings[i].visible = kiteOn; kids[i].visible = kiteOn; if (!kiteOn) return;
      const kd = kids[i].position;
      const hx = kd.x + 3 + Math.sin(t * 0.9 + i) * 1.5, hy = 13 + i % 3 * 2.5 + Math.sin(t * 1.7 + i * 2) * 1.2, hz = kd.z - 14 - (i % 2) * 3;
      const gy = 0.3, y = lerp(hy, gy, fall), z = lerp(hz, kd.z - 8 - i % 2 * 2, fall);
      k.position.set(hx + fall * Math.sin(i * 3) * 2, y, z);
      k.rotation.set(-0.2 + fall * (-1.2), Math.sin(t * 2.2 + i) * 0.25 * (1 - fall), Math.sin(t * 3 + i) * 0.3 * (1 - fall) + fall * Math.sin(t * 9 + i) * 0.4 * (1 - prog(t, dropT + 1.2, 0.3)));
      const hand = V3(kd.x + 0.2, 1.05, kd.z - 0.2);
      const pos = strings[i].geometry.attributes.position; pos.setXYZ(0, hand.x, hand.y, hand.z); pos.setXYZ(1, k.position.x, k.position.y, k.position.z); pos.needsUpdate = true;
      kids[i].rotation.y = Math.PI / 2; kids[i].userData.arms.forEach(a => (a.rotation.z = lerp(2.2, 0.6, fall)));
    });

    // Gus: kite gag (S15) and finale (S19)
    let gOn = false;
    if (kiteOn) {
      gOn = true; gus.scale.setScalar(1.25);
      const fly = prog(t, T0(15), 1.3, ease.out);
      const hx = lawn.x + 2 + Math.sin(t * 1.3) * 1.2, hy = 15.5 + Math.sin(t * 2.6) * 0.5, hz = lawn.z - 6;
      gus.position.set(lerp(hx - 20, hx, fly), lerp(hy + 8, hy, fly), hz);
      gus.rotation.set(0, lerp(0, Math.PI / 2 + 0.35, prog(t, dropT + 0.4, 0.8)), 0);
      gus.userData.flap(t, true);
    }
    if (t >= T0(19)) {
      gOn = true; gus.scale.setScalar(GUS_S_FIN);
      const k = prog(t, T0(19), 0.9, ease.out);
      gus.position.set(GP.x + lerp(-3, 0, k), GP.y + lerp(2.5, 0, k), GP.z);
      gus.rotation.set(0, GYAW + Math.sin(t * 1.6) * 0.05, 0);
      gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
  });

  // final perch on the wall walk near the gate
  const sG = seg[3];
  const GP = sG.c.clone().addScaledVector(sG.nrm, -0.4); GP.y = WH + 0.12;
  const GV = sG.dir.clone().multiplyScalar(Math.cos(0.33)).addScaledVector(sG.nrm, -Math.sin(0.33)); const GYAW = Math.atan2(-GV.z, GV.x) + 0.8;     // facing back along the wall toward the gate, three-quarter to camera

  const visitors = []; for (let k = 0; k < 6; k++) visitors.push(villager(kit, scene, [0x4f8fd6, 0xe86a5c, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][k], k * 1.9, { pants: 0x3a3f47 }));
  on(t => visitors.forEach((v, k) => { v.visible = t >= T0(18); if (!v.visible) return; const s = seg[1 + (k % 2)], f = ((k * 0.37 + t * 0.07 * (k % 2 ? 1 : -1)) % 1 + 1) % 1; const p = s.a.clone().lerp(s.b, f).addScaledVector(s.nrm, -1.25 + (k % 2) * 0.35); p.y = WH + 0.12; v.position.copy(p); v.rotation.y = s.ry + (k % 2 ? 0 : Math.PI); v.userData.walk(t, true, 6); }));
  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera), (t, cam) => {
    hudList.forEach(([s, a, b, ox, oy, frac]) => {
      if (t < a || t >= b) { s.visible = false; return; }
      screenPlace(s, cam, ox, oy, frac, pop(t, a));
    });
    cnt.forEach(c => (c.visible = false));
    if (t >= T0(9) + 0.2 && t < T0(10)) screenPlace(cnt[Math.min(48, NT)], cam, 0, 1.12, 0.1, 1);
    // bubbles
    bub.hmm.visible = false; bub.fly.visible = false; bub.next.visible = false;
    if (t >= T0(10) + 1.2 && t < T0(11)) screenPlace(bub.hmm, cam, -0.3, 0.85, 0.16, pop(t, T0(10) + 1.2));
    if (t >= dropT + 1.0 && t < T1(15) + 0.1) screenPlace(bub.fly, cam, -0.2, 0.92, 0.12, pop(t, dropT + 1.0));
    if (t >= T0(19) + 0.9) screenPlace(bub.next, cam, 0.3, -0.5, 0.13, pop(t, T0(19) + 0.9));
  });
  const at = (p, dx, dy, dz) => [p.x + dx, p.y + dy, p.z + dz];
  const off = (p, n, a, b, up) => { const q = p.clone().addScaledVector(n, a); return q; };

  // S0 hook: fast low run along the outer wall face near the construction front
  const HK0 = seg[jFr - 24], HK1 = seg[jFr - 3];
  const hookP = k => { const th = thOf(jFr - 38 + k * 35 + 0.5), p = Pt(th), q = Pt(th + 0.002), d = q.clone().sub(p).normalize(); let n = V3(d.z, 0, -d.x); if (n.dot(V3(p.x, 0, p.z)) < 0) n.negate(); return { p, n }; };
  const piles = (() => { const rP = rng(88), list = []; for (let k = -0.05; k < 1.15; k += 0.032) { const A = hookP(k + rP() * 0.01), d = hookP(k + 0.01).p.clone().sub(A.p).normalize(), o = 1.5 + rP() * 0.9; const ry = Math.atan2(-d.z, d.x);
      const n = 2 + Math.floor(rP() * 4); for (let i = 0; i < n; i++) { const w = 0.8 + rP() * 0.7, h = 0.5 + rP() * 0.4; const c = A.p.clone().addScaledVector(A.n, WT / 2 + o + (rP() - 0.5) * 0.8).addScaledVector(d, (rP() - 0.5) * 1.6); list.push({ p: [c.x, h / 2 + (i > 2 ? 0.6 : 0), c.z], s: [w, h, w * 0.8], ry: ry + (rP() - 0.5) * 0.5 }); } }
    return instBoxes(scene, stoneMat, list); })();
  on(t => (piles.visible = t < T0(1)));
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), A = hookP(k), B = hookP(Math.min(1.1, k + 0.09));
    const p = A.p.clone().addScaledVector(A.n, WT / 2 + 3.8); p.y = 1.8 + Math.sin(t * 2.5) * 0.25;
    const l = B.p.clone().addScaledVector(B.n, WT / 2 + 0.6); l.y = 1.0;
    return { pos: p.toArray(), look: l.toArray() };
  });
  // S1 procession approaching the gate
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u), pz = gC.z + 46 - (t - T0(1)) * 3.2; return { pos: [gC.x + lerp(9, -14, k), lerp(2.0, 3.0, k), pz + lerp(7, 9, k)], look: [gC.x - 4.5, 2.0, pz - 3] }; });
  // S2-S3 crew dragging a stone by hand
  { const c = sFr.c.clone().addScaledVector(inward, WT / 2 + 3).addScaledVector(sFr.dir, -10);
    dir.follow(T0(2), (t, u) => { const k = ease.linear(u); const a = lerp(-1.4, 1.2, k); const p = c.clone().addScaledVector(inward, 8 * Math.cos(a)).addScaledVector(sFr.dir, 8 * Math.sin(a)); p.y = lerp(3.0, 5.5, k);
      return { pos: p.toArray(), look: [c.x, 1.6, c.z] }; }); }
  // S4 crane
  { const c = cranePos.clone();
    dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); const a = lerp(1.0, -0.7, k);
      const p = c.clone().addScaledVector(inward, 12 * Math.cos(a)).addScaledVector(sFr.dir, 12 * Math.sin(a)); p.y = lerp(3.5, 8.5, k);
      return { pos: p.toArray(), look: [c.x + sFr.nrm.x * 1.5, lerp(4, 6.5, k), c.z + sFr.nrm.z * 1.5] }; }); }
  // S5 carts + lifting pole
  { const c = nkPos.clone();
    dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); const p = c.clone().addScaledVector(inward, lerp(15, 10, k)).addScaledVector(sNk.dir, lerp(16, 1, k)); p.y = lerp(3, 5.5, k);
      const l = c.clone().addScaledVector(inward, 3.5).addScaledVector(sNk.dir, lerp(8, 3, k)); l.y = lerp(2.5, 4.5, k); return { pos: p.toArray(), look: l.toArray() }; }); }
  // S6 brick battlements: close along the wall top
  { const s0 = seg[jB - 5], s1 = seg[jB + 5];
    dir.follow(T0(6), (t, u) => { const k = ease.linear(u); const p = s0.c.clone().lerp(s1.c, k).addScaledVector(s0.nrm, WT / 2 + 5); p.y = WH + lerp(1.5, 3.2, k);
      const l = s0.c.clone().lerp(s1.c, Math.min(1, k + 0.22)); l.y = WH + 0.8; return { pos: p.toArray(), look: l.toArray() }; }); }
  // S7-S8 gate, then half-moon wall rises
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.5, 0.45, k), r = lerp(28, 40, k);
    const p = gC.clone().addScaledVector(gOut, Math.cos(a) * r).addScaledVector(gDir, Math.sin(a) * r); p.y = lerp(5, 22, k);
    const l = gC.clone().addScaledVector(gOut, lerp(5, 10, k)); l.y = lerp(4.5, 3, k); return { pos: p.toArray(), look: l.toArray() }; });
  // S9 watchtowers all around: high orbit
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); const a = lerp(2.3, 1.2, k), r = lerp(190, 160, k); return { pos: [Math.cos(a) * r, lerp(95, 120, k), Math.sin(a) * r], look: [0, 0, 0] }; });
  // S10-S11 stream, then floodgate
  { const n = seg[jF].nrm.clone().negate();
    dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.9, 0.85, k), r = lerp(30, 15, k);
      const p = fC.clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(fDir, Math.sin(a) * r); p.y = lerp(8, 3.2, k);
      return { pos: p.toArray(), look: [fC.x, lerp(1.0, 3.0, k), fC.z] }; }); }
  // S12 pay table
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(1.1, -0.4, k), r = lerp(9, 6, k); return { pos: [payC.x + Math.sin(a) * r, lerp(3.8, 2.4, k), payC.z + 1 + Math.cos(a) * r], look: [payC.x - 0.3, 1.1, payC.z + 0.8] }; });
  // S13 the ring completes: high sweep
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.4, 0.9, k), r = lerp(150, 175, k); return { pos: [Math.sin(a) * r, lerp(150, 115, k), Math.cos(a) * r], look: [0, 0, -5] }; });
  // S14 construction record
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [payC.x + lerp(-2, 3, k), lerp(14, 10, k), payC.z + lerp(9, 7, k)], look: [payC.x, 0.8, payC.z] }; });
  // S15 kites + Gus
  dir.follow(T0(15), (t, u) => {
    const g = gus.position, k = ease.cruise(u);
    const p = [lawn.x + lerp(6, 3, k), lerp(15.5, 14.5, k), lawn.z - 6 + lerp(11, 8.5, k)];
    return { pos: p, look: [g.x * 0.7 + (lawn.x + 1) * 0.3, g.y * 0.75 + 12 * 0.25 - 1.6, g.z] };
  });
  // S16-S17 damage, then rebuild from the book
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); const a = lerp(0.6, -0.5, k), r = lerp(46, 40, k);
    const p = gC.clone().addScaledVector(gOut, Math.cos(a) * r).addScaledVector(gDir, Math.sin(a) * r); p.y = lerp(18, 14, k);
    const l = gC.clone().addScaledVector(gOut, 10); l.y = 3; return { pos: p.toArray(), look: l.toArray() }; });
  // S18 golden-hour reveal
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.55, 0.15, k), r = lerp(120, 64, k);
    const p = gC.clone().addScaledVector(gOut, Math.cos(a) * r).addScaledVector(gDir, Math.sin(a) * r); p.y = lerp(55, 22, k);
    const l = gC.clone().addScaledVector(gOut, -8); l.y = lerp(0, 6, k); return { pos: p.toArray(), look: l.toArray() }; });
  // S19 Gus on the wall walk: camera alongside, gentle push
  dir.follow(T0(19), (t, u) => {
    const k = ease.linear(u), G = GP.clone(); G.y += 0.6 * GUS_S_FIN;
    const ph = lerp(0.62, 0.05, k), d = lerp(8.5, 8.1, k);
    const p = G.clone().addScaledVector(sG.dir, d * Math.cos(ph)).addScaledVector(sG.nrm, -d * Math.sin(ph) + 0.9); p.y = G.y + 0.9;
    const l = G.clone(); l.y += 1.75;
    return { pos: p.toArray(), look: l.toArray() };
  });

  const punchT = [kmT, tenT, slowT, craneT, brickT0, T0(7) + 0.2, t48, archT, wageT, y96T, u3T, c20T, r70T, T0(18) + 0.5].filter(x => x != null);
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [kmT, tenT, slowT + 0.5, craneT, T0(5) + 1.4, brickT0, T0(7) + 0.6, moonT + 0.4, archT, wageT, y96T, u3T, T0(14) + 0.5, dropT + 1.0, c20T, r70T, T0(18) + 0.5, T0(19) + 0.9].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(9) + 0.3 + k * D(9) * 0.13, type: 'pop' });
  sfx.push({ t: floatT + 0.95, type: 'thud' }, { t: c20T + 0.6, type: 'thud' }, { t: T0(11) + 1.0, type: 'thud' }, { t: dropT + 0.9, type: 'ding' }, { t: u3T, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

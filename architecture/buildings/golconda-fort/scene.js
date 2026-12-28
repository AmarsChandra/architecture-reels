// Golconda Fort (Hyderabad) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, HILL, hillH, terrainMesh, distToPoly, elephant, stoneTex, speckTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;

  // ---------------- materials ----------------
  const sMat = (rgb, seed, rx = 2, ry = 2) => { const t = stoneTex(rgb, seed); t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
  const stone = sMat([206, 186, 152], 3), stoneD = sMat([176, 156, 128], 5), stoneL = sMat([222, 206, 176], 7, 3, 1);
  const darkM = kit.mat(0x2a211b), woodM = kit.mat(0x6b4a2e), ironM = kit.mat(0x3a3a40, { metalness: 0.5, roughness: 0.5 });
  const waterM = kit.mat(0x5fa8cc, { roughness: 0.25, metalness: 0.1 });
  const clayM = kit.mat(0xc8643c);

  // ---------------- world ----------------
  const gTex = speckTex('#cdb68c', ['#6f7f3a', '#5a6a2e', '#a88a5e', '#e8d9b4', '#7e8f44'], { n: 650, rmin: 3, rmax: 11, seed: 9 }); gTex.repeat.set(3000 / 14, 3000 / 14);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true; scene.add(ground);
  const terrain = terrainMesh(240, 120); scene.add(terrain);

  // path from the main gate up to the summit pavilion (xz)
  const PATH = [[0, 106], [0, 95], [26, 82], [-22, 64], [20, 48], [-14, 33], [10, 20], [0, 8]];
  const pathPts = []; let pathLen = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2);
    for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); pathPts.push(V3(x, hillH(x, z) + 0.45, z)); }
  }
  pathPts.push(V3(0, hillH(0, 8) + 0.45, 8));
  const cum = [0]; for (let i = 1; i < pathPts.length; i++) cum.push(cum[i - 1] + pathPts[i].distanceTo(pathPts[i - 1])); pathLen = cum[cum.length - 1];
  const pathAt = s => { s = clamp(s, 0, pathLen); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); const p = pathPts[i - 1].clone().lerp(pathPts[i], k); const tg = pathPts[i].clone().sub(pathPts[i - 1]).normalize(); return { p, tg }; };
  const segBox = (parent, a, b, w, h, below, material) => {
    const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.BoxGeometry(w, h + below, len + 0.05), material);
    m.geometry.translate(0, (h - below) / 2, 0);
    m.position.copy(a).lerp(b, 0.5); m.lookAt(b.x, (a.y + b.y) / 2 * 0 + b.y, b.z);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const pathG = new THREE.Group(); scene.add(pathG);
  const merlonGeo = new THREE.BoxGeometry(0.8, 0.7, 0.7).translate(0, 0.35, 0);
  const merlonPos = [];
  const pathWalls = [];
  for (let i = 0; i < pathPts.length - 1; i++) {
    const a = pathPts[i], b = pathPts[i + 1];
    segBox(pathG, a.clone().add(V3(0, -0.4, 0)), b.clone().add(V3(0, -0.4, 0)), 4.4, 0.45, 1.6, stoneL);
    const tg = b.clone().sub(a); tg.y = 0; tg.normalize(); const nx = V3(-tg.z, 0, tg.x);
    if (i < 3) continue; // gate portico zone
    for (const s of [1, -1]) {
      const o = nx.clone().multiplyScalar(2.7 * s), A = a.clone().add(o), B = b.clone().add(o);
      A.y = hillH(A.x, A.z) + 0.3; B.y = hillH(B.x, B.z) + 0.3;
      const ya = Math.max(A.y, a.y - 0.4), yb = Math.max(B.y, b.y - 0.4); A.y = ya; B.y = yb;
      pathWalls.push(segBox(pathG, A, B, 0.8, 2.2, 3, stone));
      merlonPos.push([A.x, A.y + 2.2, A.z, Math.atan2(tg.x, tg.z)]);
    }
  }
  // outer ring wall + bastions (grow in S1)
  const RW = 108, NSEG = 72, ringSegs = [], bastions = [];
  for (let k = 0; k < NSEG; k++) {
    const a0 = k / NSEG * TAU, a1 = (k + 1) / NSEG * TAU, am = (a0 + a1) / 2;
    if (Math.abs(Math.sin(am) * RW) < 6 && Math.cos(am) > 0) continue; // gate gap (z>0, x≈0) with a = angle from +z
    const g = new THREE.Group(); g.position.set(Math.sin(am) * RW, 0, Math.cos(am) * RW); g.rotation.y = am; scene.add(g);
    const len = 2 * RW * Math.sin(TAU / NSEG / 2) + 0.4;
    kit.box(g, [len, 9, 3], 0, [0, 0, 0], { material: k % 2 ? stone : stoneD });
    for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(merlonGeo, stone); m.position.set(-len / 2 + 0.8 + j * (len - 1.6) / 4, 9, 1.1); m.castShadow = true; g.add(m); }
    g.userData.a = am; ringSegs.push(g);
  }
  for (let k = 0; k < 30; k++) {
    const a = (k + 0.5) / 30 * TAU; if (Math.cos(a) > 0.97) continue;
    const g = new THREE.Group(); g.position.set(Math.sin(a) * (RW + 1.5), 0, Math.cos(a) * (RW + 1.5)); scene.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 11, 16).translate(0, 5.5, 0), stoneD); c.castShadow = c.receiveShadow = true; g.add(c);
    for (let j = 0; j < 10; j++) { const b = j / 10 * TAU, m = new THREE.Mesh(merlonGeo, stone); m.position.set(Math.sin(b) * 3.9, 11, Math.cos(b) * 3.9); m.rotation.y = b; m.castShadow = true; g.add(m); }
    g.userData.a = a; bastions.push(g);
  }
  // inner ring walls on the slope (gaps where the path crosses)
  for (const [rr, n] of [[74, 56], [46, 36], [24, 20]]) {
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU;
      const A = V3(Math.sin(a0) * rr, 0, Math.cos(a0) * rr), B = V3(Math.sin(a1) * rr, 0, Math.cos(a1) * rr);
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
      if (distToPoly(mx, mz, PATH) < 4.5) continue;
      if (mx < -36 && mx > -70 && Math.abs(mz - 24) < 14) continue;
      A.y = hillH(A.x, A.z); B.y = hillH(B.x, B.z);
      segBox(scene, A, B, 1.6, 3.6, 3, k % 2 ? stone : stoneD);
      merlonPos.push([A.x, A.y + 3.6, A.z, (a0 + a1) / 2 + Math.PI / 2]);
    }
  }
  const pm = inst(scene, merlonGeo, stone, merlonPos.length);
  merlonPos.forEach(([x, y, z, r], i) => { dm.position.set(x, y, z); dm.rotation.set(0, r, 0); dm.scale.setScalar(1); dm.updateMatrix(); pm.setMatrixAt(i, dm.matrix); });

  // ---------------- main gate (Fateh Darwaza) ----------------
  const GZ = 108;
  const gate = new THREE.Group(); scene.add(gate);
  kit.box(gate, [3, 12, 6], 0, [-4, 0, GZ], { material: stone }); kit.box(gate, [3, 12, 6], 0, [4, 0, GZ], { material: stone });
  kit.box(gate, [5.2, 4.5, 6], 0, [0, 7.5, GZ], { material: stone });
  { const arch = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 6.05, 18, 1, false, 0, Math.PI), darkM); arch.rotation.set(Math.PI / 2, Math.PI / 2, 0); arch.rotation.set(0, 0, 0); arch.geometry.rotateX(Math.PI / 2); arch.geometry.rotateZ(Math.PI / 2); arch.position.set(0, 7.5, GZ); gate.add(arch); }
  for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(merlonGeo, stone); m.position.set(-5 + j * 1.66, 12, GZ + 2.6); m.castShadow = true; gate.add(m); }
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(9 * s, 0, GZ + 1.5); gate.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 14, 16).translate(0, 7, 0), stoneD); c.castShadow = c.receiveShadow = true; g.add(c);
    for (let j = 0; j < 10; j++) { const b = j / 10 * TAU, m = new THREE.Mesh(merlonGeo, stone); m.position.set(Math.sin(b) * 3.7, 14, Math.cos(b) * 3.7); m.rotation.y = b; m.castShadow = true; g.add(m); }
  }
  // door leaves with iron spikes
  const leaves = [], spikes = [], spikeTips = [];
  const spikeGeo = new THREE.ConeGeometry(0.11, 0.8, 8).translate(0, 0.4, 0).rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(2.5 * s, 0.4, GZ + 3.05); gate.add(piv);
    kit.box(piv, [2.45, 7.3, 0.35], 0, [-1.25 * s, 0, 0], { material: woodM });
    for (let r = 0; r < 4; r++) kit.box(piv, [2.45, 0.12, 0.4], 0, [-1.25 * s, 1 + r * 1.8, 0.02], { material: ironM });
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
      const m = new THREE.Mesh(spikeGeo, ironM); m.position.set(-s * (0.42 + c * 0.82), 1.3 + r * 1.0, 0.18); m.castShadow = true; piv.add(m); spikes.push(m);
      m.userData.local = m.position.clone(); m.userData.piv = piv;
    }
    leaves.push(piv);
  }
  const spikeWorld = (m, out = 0.55) => { const v = m.userData.local.clone(); v.z += out; m.userData.piv.updateMatrixWorld(); return m.userData.piv.localToWorld(v); };
  // gate guards with spears
  const guards = [-6.5, 6.5].map(x => { const p = kit.person(scene, [x, 0, GZ + 4.6], 1); kit.box(p, [0.06, 2.6, 0.06], 0, [0.35, 0, 0.1], { material: woodM }); return p; });

  // ---------------- dome portico just inside the gate ----------------
  const DZ = 97.5, DY = 8.6, DR = 4.3;
  const portico = new THREE.Group(); portico.position.set(0, 0, DZ); scene.add(portico);
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) kit.box(portico, [1.2, 7.4, 1.2], 0, [x, 0, z], { material: stone });
  kit.box(portico, [10.2, 1.2, 10.2], 0, [0, 7.4, 0], { material: stoneL });
  const domeG = new THREE.Group(); domeG.position.y = DY; portico.add(domeG);
  { const drum = new THREE.Mesh(new THREE.CylinderGeometry(DR, DR, 0.9, 28).translate(0, -0.1, 0), stoneD); drum.castShadow = true; domeG.add(drum); }
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xe2d4b8, roughness: 0.8, side: THREE.DoubleSide });
  const domeHalves = [0, 1].map(k => { const m = new THREE.Mesh(new THREE.SphereGeometry(DR, 32, 14, 0, Math.PI, 0, Math.PI / 2), domeMat); m.position.y = 0.35; m.rotation.y = k ? Math.PI / 2 : -Math.PI / 2; m.castShadow = true; domeG.add(m); return m; });
  { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.4, 8), kit.mat(0xd4a64a, { metalness: 0.4 })); fin.position.y = DR + 0.9; domeG.add(fin); }
  const clapper = kit.person(scene, [0, 0.4, DZ + 0.8], 1);
  const hands = [1, -1].map(s => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.06), kit.mat(0x161616)); h.position.set(0.18 * s, 1.25, 0.32); clapper.add(h); return h; });
  // ray diagram (S6)
  const O = V3(0, 1.4, DZ);
  const rays = [];
  for (let k = 0; k < 7; k++) {
    const a = -0.9 + k * 0.3, Q = V3(0, DY + 0.35 + Math.cos(a) * DR, DZ + Math.sin(a) * DR);
    const r1 = kit.rod(scene, O.toArray(), Q.toArray(), 0.07, 0xffd65a, { emissive: 0xffb020, emissiveIntensity: 0.8 });
    const r2 = kit.rod(scene, Q.toArray(), [0, Q.y - 1.5 - k * 0.15, DZ - 14], 0.07, 0xffd65a, { emissive: 0xffb020, emissiveIntensity: 0.8 });
    rays.push([r1, r2]);
  }

  // ---------------- summit pavilion ----------------
  const HP = HILL.H * 0.9, PY = HP + 0.8;
  const pav = new THREE.Group(); scene.add(pav);
  kit.box(pav, [22, 9, 16], 0, [0, PY - 9, -1], { material: stoneD });
  kit.box(pav, [16, 5, 11], 0, [0, PY, -1], { material: stoneL });
  kit.box(pav, [14, 4.5, 9], 0, [0, PY + 5, -1], { material: stone });
  for (let k = 0; k < 5; k++) { kit.box(pav, [1.6, 3.2, 0.3], 0, [-6 + k * 3, PY, 4.45], { material: darkM }); }
  for (let k = 0; k < 4; k++) { kit.box(pav, [1.6, 2.8, 0.3], 0, [-4.5 + k * 3, PY + 5.4, 3.45], { material: darkM }); }
  const ROOF = PY + 9.5;
  for (let j = 0; j < 10; j++) { const m = new THREE.Mesh(merlonGeo, stoneL); m.position.set(-6.5 + j * 1.45, ROOF, 3.2); pav.add(m); const m2 = m.clone(); m2.position.z = -5.2; pav.add(m2); }
  for (const [x, z] of [[-6.2, 2.6], [6.2, 2.6], [-6.2, -4.6], [6.2, -4.6]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10).translate(0, 0.9, 0), stoneL); c.position.set(x, ROOF, z); c.castShadow = true; pav.add(c); const d = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 6, 0, TAU, 0, Math.PI / 2), domeMat); d.position.set(x, ROOF + 1.8, z); pav.add(d); }
  const lookout = kit.person(scene, [2.5, ROOF, 1.8], 1);
  const flagPole = kit.box(scene, [0.12, 5, 0.12], 0, [-3, ROOF, 0.5], { material: woodM });
  const flag = kit.box(scene, [1.8, 1.1, 0.06], 0xffb020, [-2.05, ROOF, 0.5]);
  const topCrowd = kit.crowd(scene, 7, [-7, 4.5, 7, 8], PY, 19);
  topCrowd.forEach(p => (p.position.y = hillH(p.position.x, p.position.z) + 0.2 > PY ? hillH(p.position.x, p.position.z) + 0.2 : PY));

  // ---------------- sound rings ----------------
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
  const rings = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.12, 6, 28), ringMat); m.visible = false; scene.add(m); rings.push(m); }
  const routeMat = kit.mat(0xffd65a, { emissive: 0xffa020, emissiveIntensity: 0.7 });
  const route = []; for (let i = 0; i < pathPts.length - 1; i += 1) { const r = kit.rod(scene, pathPts[i].clone().add(V3(0, 0.5, 0)).toArray(), pathPts[i + 1].clone().add(V3(0, 0.5, 0)).toArray(), 0.35, 0, { material: routeMat }); r.visible = false; route.push(r); }

  // ---------------- water: Persian wheels and tanks (west flank) ----------------
  const TZ = 24, TX = [-86, -66, -46];
  const tankTop = TX.map(x => { let m = 0; for (const dx of [-5, 0, 5]) for (const dz of [-5, 0, 5]) m = Math.max(m, hillH(x + dx, TZ + dz)); return m + 0.6; });
  const tankWater = [];
  TX.forEach((x, i) => {
    const y = tankTop[i];
    kit.box(scene, [11, y + 3, 11], 0, [x, -3, TZ], { material: stoneD });
    for (const [w, d, dx, dz] of [[11, 0.8, 0, 5.1], [11, 0.8, 0, -5.1], [0.8, 11, 5.1, 0], [0.8, 11, -5.1, 0]]) kit.box(scene, [w, 1.8, d], 0, [x + dx, y, TZ + dz], { material: stone });
    const wtr = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1, 9.4).translate(0, 0.5, 0), waterM); wtr.position.set(x, y + 0.02, TZ); scene.add(wtr); tankWater.push(wtr);
  });
  // well at the base
  const WELL = V3(-101, 0, TZ);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 1.2, 20, 1, true), stone); c.position.set(WELL.x, 0.6, WELL.z); c.castShadow = true; scene.add(c); const w = new THREE.Mesh(new THREE.CircleGeometry(3.1, 20), waterM); w.rotation.x = -Math.PI / 2; w.position.set(WELL.x, 0.5, WELL.z); scene.add(w); }
  const wheels = [];
  const lowY = [0.5, tankTop[0] + 0.8, tankTop[1] + 0.8];
  TX.forEach((x, i) => {
    const lx = i === 0 ? WELL.x : TX[i - 1];
    const wx = (lx + x) / 2 + (i === 0 ? -1 : 0), yTop = tankTop[i] + 3.2, yBot = lowY[i] - 0.4, R = (yTop - yBot) / 2, cy = (yTop + yBot) / 2;
    const g = new THREE.Group(); g.position.set(wx - 3, cy, TZ - 2.5); scene.add(g);
    const wheel = new THREE.Group(); g.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.18, 6, 32), woodM); rim.castShadow = true; wheel.add(rim);
    for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2 * R, 0.15), woodM); sp.rotation.z = k / 8 * Math.PI; wheel.add(sp); }
    const NP = Math.round(TAU * R / 1.1);
    for (let k = 0; k < NP; k++) { const a = k / NP * TAU, pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.55, 8), clayM); pot.position.set(Math.cos(a) * (R + 0.3), Math.sin(a) * (R + 0.3), 0); pot.castShadow = true; wheel.add(pot); }
    kit.box(g, [0.4, 0.4, 3], 0, [0, -0.2, 0], { material: woodM });
    // trough from the wheel top to the tank
    const tr = kit.box(scene, [Math.abs(x - 5.5 - (wx - 3)) + 1, 0.4, 1.2], 0, [((wx - 3) + (x - 5.5)) / 2, yTop - 0.8, TZ - 2.5], { material: clayM });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 8).translate(0, -0.5, 0), waterM); stream.position.set(x - 5, yTop - 0.8, TZ - 2.5); scene.add(stream);
    // ox platform + ox walking around a capstan
    const oxP = V3(wx - 3, 0, TZ - 10); oxP.y = Math.max(hillH(oxP.x, oxP.z), yBot) + 0.2;
    if (i > 0) oxP.y = Math.max(hillH(oxP.x - 4, oxP.z), hillH(oxP.x + 4, oxP.z), hillH(oxP.x, oxP.z - 4), hillH(oxP.x, oxP.z + 4)) + 0.3;
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 6, 20).translate(0, -3, 0), stone); plat.position.copy(oxP); plat.receiveShadow = true; scene.add(plat);
    const cap = new THREE.Group(); cap.position.copy(oxP); scene.add(cap);
    kit.box(cap, [0.4, 2.4, 0.4], 0, [0, 0, 0], { material: woodM });
    kit.box(cap, [3.4, 0.25, 0.25], 0, [1.7, 1.5, 0], { material: woodM });
    const ox = new THREE.Group(); ox.position.set(3.3, 0, 0); cap.add(ox);
    kit.box(ox, [0.9, 0.9, 1.9], 0, [0, 0.6, 0], { material: kit.mat(0xe8e0d0) });
    kit.box(ox, [0.6, 0.6, 0.7], 0, [0, 1.2, 1.1], { material: kit.mat(0xe8e0d0) });
    for (const s of [1, -1]) kit.box(ox, [0.08, 0.35, 0.08], 0, [0.25 * s, 1.5, 1.2], { material: kit.mat(0x3a302a) });
    for (const [dx, dz] of [[0.3, 0.7], [-0.3, 0.7], [0.3, -0.7], [-0.3, -0.7]]) kit.box(ox, [0.18, 0.6, 0.18], 0, [dx, 0, dz], { material: kit.mat(0xd8d0c0) });
    wheels.push({ wheel, cap, stream, yTop, i });
  });
  const tankCrowd = kit.crowd(scene, 6, [TX[2] - 4, TZ + 6.5, TX[2] + 4, TZ + 9], 0, 23);
  tankCrowd.forEach(p => { p.position.y = Math.max(hillH(p.position.x, p.position.z), tankTop[2] - 1.6); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.4, 8), clayM); pot.position.set(0, 2.0, 0); p.add(pot); });
  { const pl = kit.box(scene, [12, 3, 4], 0, [TX[2], tankTop[2] - 4.6, TZ + 7.7], { material: stoneD }); }

  // ---------------- clay pipe wall (x-ray) ----------------
  const PA = V3(TX[2] + 3, 0, TZ + 7), PB = V3(-22, 0, 66);
  const pipeWallMat = new THREE.MeshStandardMaterial({ color: 0xc9b597, roughness: 0.9, transparent: true, opacity: 1 });
  const pipeWall = [], pipePts = [];
  { const n = Math.ceil(PA.distanceTo(PB) / 3); for (let k = 0; k <= n; k++) { const x = lerp(PA.x, PB.x, k / n), z = lerp(PA.z, PB.z, k / n); pipePts.push(V3(x, hillH(x, z), z)); } }
  pipePts[0].y = Math.max(pipePts[0].y, tankTop[2] - 1.6);
  for (let k = 0; k < pipePts.length - 1; k++) pipeWall.push(segBox(scene, pipePts[k], pipePts[k + 1], 1.4, 2.4, 2, pipeWallMat));
  const pipe = []; for (let k = 0; k < pipePts.length - 1; k++) pipe.push(kit.rod(scene, pipePts[k].clone().add(V3(0, 1.1, 0)).toArray(), pipePts[k + 1].clone().add(V3(0, 1.1, 0)).toArray(), 0.28, 0, { material: clayM }));
  const pulses = []; for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), kit.mat(0x7fd0ff, { emissive: 0x2a8fd0, emissiveIntensity: 0.9 })); m.visible = false; scene.add(m); pulses.push(m); }
  const pipeAt = f => { const L = pipePts.length - 1, x = clamp(f) * L, i = Math.min(L - 1, Math.floor(x)); return pipePts[i].clone().lerp(pipePts[i + 1], x - i).add(V3(0, 1.1, 0)); };
  // fountain + garden court at the pipe's end
  const FT = PB.clone(); FT.y = hillH(FT.x, FT.z);
  kit.box(scene, [16, 3, 12], 0, [FT.x + 6, FT.y - 2.4, FT.z + 2], { material: stoneD });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.8, 18), stone); basin.position.set(FT.x + 3, FT.y + 1, FT.z + 1); scene.add(basin);
  { const w = new THREE.Mesh(new THREE.CircleGeometry(1.9, 18), waterM); w.rotation.x = -Math.PI / 2; w.position.set(FT.x + 3, FT.y + 1.42, FT.z + 1); scene.add(w); }
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 1, 8).translate(0, 0.5, 0), kit.mat(0xbfe8ff, { emissive: 0x3aa0e0, emissiveIntensity: 0.5 })); jet.position.set(FT.x + 3, FT.y + 1.4, FT.z + 1); scene.add(jet);
  const pal = kit.box(scene, [6, 5, 4], 0, [FT.x + 10, FT.y - 0.6, FT.z + 2], { material: stoneL });
  for (let k = 0; k < 3; k++) kit.box(scene, [1, 2.4, 0.2], 0, [FT.x + 8 + k * 2, FT.y + 0.6, FT.z + 4.05], { material: darkM });
  const courtFolk = kit.crowd(scene, 4, [FT.x, FT.z + 3, FT.x + 7, FT.z + 6], FT.y + 0.6, 31);

  // ---------------- boulders ----------------
  const keep = (x, z) => (z > 78 && Math.abs(x) < 34) || distToPoly(x, z, PATH) < 5.5 || Math.hypot(x, z) < 13 || (x < -34 && x > -110 && Math.abs(z - TZ) < 18) || distToPoly(x, z, [[PA.x, PA.z], [PB.x, PB.z]]) < 10 || Math.hypot(x - FT.x - 5, z - FT.z - 2) < 10 || [74, 46, 24].some(r => Math.abs(Math.hypot(x, z) - r) < 2.6);
  const bP = [];
  { const r = rng(5); let tries = 0; while (bP.length < 1100 && tries++ < 20000) { const a = r() * TAU, d = 8 + Math.sqrt(r()) * 88, x = Math.sin(a) * d, z = Math.cos(a) * d; if (keep(x, z)) continue; bP.push([x, z, 1.0 + Math.pow(r(), 2) * 4.5, r() * 6, r()]); } }
  const boulders = inst(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), bP.length);
  { const cs = [0x8a8076, 0xbfae98, 0x6f675f, 0xd6c8b2].map(c => new THREE.Color(c));
    bP.forEach(([x, z, s, a, c], i) => { dm.position.set(x, hillH(x, z) + s * 0.25, z); dm.rotation.set(a, a * 1.7, a * 0.6); dm.scale.set(s * 1.2, s * 0.8, s); dm.updateMatrix(); boulders.setMatrixAt(i, dm.matrix); boulders.setColorAt(i, cs[Math.floor(c * 4)]); }); }

  // ---------------- plain, city, road, trees ----------------
  const trees = []; { const r = rng(8); for (let k = 0; k < 160; k++) { const a = r() * TAU, d = 116 + r() * 50, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 40 && z > 100) continue; if (Math.abs(x - 30) < 12) continue; if (Math.abs(z - 172) < 8) continue; trees.push(kit.tree(scene, [x, 0, z], 0.9 + r() * 0.8)); } }
  { const r = rng(4), N = 1500, hm = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), N, true); let n = 0;
    const cs = [0xefe4cf, 0xe8d3b0, 0xd9e0e4, 0xf2d7c4, 0xe4e8d0, 0xcfc4b4].map(c => new THREE.Color(c));
    for (let i = 0; i < N * 3 && n < N; i++) { const a = r() * TAU, d = 182 + Math.pow(r(), 0.7) * 380, x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(z - 172) < 9) continue; const w = 6 + r() * 10; dm.position.set(x, 0, z); dm.rotation.set(0, r() * 0.3, 0); dm.scale.set(w, 4 + Math.pow(r(), 2.5) * (d > 300 ? 40 : 18), w * (0.7 + r() * 0.5)); dm.updateMatrix(); hm.setMatrixAt(n, dm.matrix); hm.setColorAt(n, cs[n % 6]); n++; }
    hm.count = n; hm.instanceMatrix.needsUpdate = true; }
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1200, 10), kit.mat(0x6e6a66, { roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 172); road.receiveShadow = true; scene.add(road);
  const access = new THREE.Mesh(new THREE.PlaneGeometry(6, 62), kit.mat(0xd8c8a6, { roughness: 1 })); access.rotation.x = -Math.PI / 2; access.position.set(0, 0.025, 141); scene.add(access);
  const autoCols = [0x2f8f4e, 0xf2c14e, 0x4f8fd6, 0xe86a5c, 0xffffff, 0x3a3f47, 0x9b7fd1];
  const cars = Array.from({ length: 14 }, (_, k) => ({ g: kit.car(scene, [0, 0, 0], autoCols[k % autoCols.length], 0), x0: -500 + k * 75, v: k % 2 ? 13 : -11, z: k % 2 ? 169.5 : 174.5 }));
  const walkers = kit.crowd(scene, 26, [-26, 116, 26, 162], 0, 41);

  // ---------------- elephant ----------------
  const ele = elephant(kit, scene); ele.rotation.y = Math.PI; ele.visible = false;

  // ---------------- diamond market (S15+) ----------------
  const stalls = [], gems = [];
  { const r = rng(12), canv = [0xe0a23a, 0x3f6fb0, 0x2f8f6e, 0xe86a5c, 0xf2e4c4, 0x9b5fb1];
    const gemGeo = new THREE.OctahedronGeometry(0.22, 0), gemMat = new THREE.MeshStandardMaterial({ color: 0xeaf8ff, emissive: 0x9fdcff, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.1, flatShading: true });
    let k = 0;
    for (const z of [122, 131, 140, 149]) for (const s of [-1, 1]) for (const x of [7, 15]) {
      const g = new THREE.Group(); g.position.set(s * x + (r() - 0.5), 0, z + (r() - 0.5)); g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(g);
      kit.box(g, [3.2, 0.9, 1.4], 0, [0, 0, 0], { material: woodM });
      kit.box(g, [3.3, 0.08, 1.5], 0, [0, 0.9, 0], { material: kit.mat(0x26324a) });
      for (const [dx, dz] of [[-1.5, -0.9], [1.5, -0.9], [-1.5, 0.9], [1.5, 0.9]]) kit.box(g, [0.1, 2.6, 0.1], 0, [dx, 0, dz], { material: woodM });
      const c = kit.box(g, [3.6, 0.1, 2.4], canv[k % canv.length], [0, 2.7, 0]); c.rotation.x = 0.18;
      for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(gemGeo, gemMat); m.position.set(-1.1 + j * 0.44, 1.18, (j % 2 ? 0.2 : -0.2)); g.add(m); gems.push(m); }
      const tr = kit.person(g, [0, 0, -1.4], 1);
      g.userData.k = k++; stalls.push(g);
    }
  }
  const bigGem = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshStandardMaterial({ color: 0xeaf8ff, emissive: 0x9fdcff, emissiveIntensity: 0.7, metalness: 0.3, roughness: 0.05, flatShading: true })); bigGem.scale.y = 1.3; scene.add(bigGem);
  const shoppers = kit.crowd(scene, 18, [-18, 120, 18, 152], 0, 77); shoppers.forEach(p => { if (Math.abs(p.position.x) < 4) p.position.x += Math.sign(p.position.x || 1) * 4; });

  // ---------------- Gus and family ----------------
  const gus = kit.pigeon(scene, 0.42); gus.visible = false;
  const fam = spikes.map(() => { const p = kit.pigeon(scene, 0.3); p.visible = false; return p; });
  const GUS_SPIKE = 4; // left leaf, row 1, col 1
  const famOrder = spikes.map((_, i) => i).filter(i => i !== GUS_SPIKE).sort((a, b) => ((a * 7919) % 31) - ((b * 7919) % 31));
  // finale perch: low stone block in front of the gate
  const GP = V3(2.6, 1.1, 116.5);
  const perch = kit.box(scene, [2.4, 1.1, 1.4], 0, [GP.x, 0, GP.z], { material: stoneL });

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    h120: lab('≈ 120 M GRANITE HILL', { color: '#ffe08a' }), bast: lab('80+ BASTIONS'), km: lab('≈ 1 KM', { color: '#ffe08a' }),
    gateL: lab('GATE'), topL: lab('LOOKOUT'), warn: lab('WARN THE TOP?', { color: '#ff9a7a' }),
    dome: lab('DOME'), clap: lab('CLAP!', { color: '#ffe08a' }), mirror: lab('CURVED = SOUND MIRROR'), beam: lab('ONE DIRECTION', { color: '#ffe08a' }),
    tube: lab('WALLS GUIDE IT UP'), alarm: lab('STONE ALARM', { color: '#ffe08a' }),
    water: lab('WATER?', { color: '#bfe3ff' }), wheel: lab('PERSIAN WHEELS'), lv3: lab('3 LEVELS', { color: '#bfe3ff' }),
    pipes: lab('CLAY PIPES'), grav: lab('GRAVITY', { color: '#bfe3ff' }),
    ram: lab('ELEPHANT RAM', { color: '#ff9a7a' }), spk: lab('IRON SPIKES'),
    gems: lab('DIAMOND MARKET', { color: '#dff6ff' }),
    title: lab('GOLCONDA FORT'), sub: lab('Hyderabad, India'),
  };
  const B = { bang: kit.bubble(scene, '!', [0, 0, 0], 3), fam: kit.bubble(scene, 'Move in, family!', [0, 0, 0], 3), guard: kit.bubble(scene, 'Not you lot...', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const hT = wt(/hundred|120/i, 0, 2.5);
  const wallT0 = T0(1) + 0.6, bastT = wt(/eighty|80/i, 1, 3.0);
  const kmT = wt(/kilomet/i, 2, 4.0), topT = wt(/top/i, 2, 3.0);
  const warnT = wt(/warn/i, 3, 1.5);
  const domeT = wt(/dome/i, 4, 2.0) - 0.4;
  const clapT = wt(/clap/i, 5, 0.3), reachT = T1(5) - 0.6;
  const mirT = wt(/mirror/i, 6, 1.4), oneT = wt(/one|way/i, 6, 3.5);
  const tubeT = wt(/steer/i, 7, 2.2);
  const alarmT = wt(/alarm/i, 8, 2.0);
  const waterT = wt(/water/i, 9, 2.0);
  const wheelT = wt(/persian/i, 10, 0.8), lvT = wt(/three|levels/i, 10, 3.5);
  const gravT = wt(/gravity/i, 11, 0.5), pipeT = wt(/pipes/i, 11, 2.6);
  const ramT = wt(/elephant/i, 12, 2.5);
  const spikeT = wt(/spikes/i, 13, 1.6), pushT = wt(/push/i, 13, 3.4);
  const gusT = wt(/gus/i, 14, 2.2), famT = wt(/family/i, 14, 4.0);
  const gemT = wt(/diamond/i, 15, 1.8);
  const fillT = [lvT - 1.2, lvT - 0.5, lvT + 0.2];

  const s0 = 10;
  // ---------------- update ----------------
  let skyTex = null;
  on(t => {
    const st = t < T0(1) ? [10, 60] : t < T0(4) ? [0, 70] : t < T0(9) ? [0, 60] : t < T0(12) ? [-55, 35] : t < T0(16) ? [0, 120] : t < T0(17) ? [0, 40] : [5, 115];
    sun.target.position.set(st[0], 0, st[1]);
    const gold = prog(t, T0(16) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.position.set(st[0] + 110 + 90 * gold, sun.position.y, st[1] + 140);
    hemi.intensity = 1.5 - 0.5 * gold;

    cars.forEach(c => { const x = -600 + ((((c.x0 + 600) + c.v * t) % 1200) + 1200) % 1200; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    walkers.forEach((p, k) => { const v = k % 2 ? 1.2 : -1.2; p.position.z = 116 + ((((k * 7.3 + v * t) % 46) + 46) % 46); p.rotation.y = v > 0 ? 0 : Math.PI; p.visible = !(t >= T0(12) && Math.abs(p.position.x) < 6); });

    // S1 walls grow around the ring, bastions pop one after another
    const gw = a => { const ang = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(ang) / Math.PI; };
    ringSegs.forEach(g => { const tk = wallT0 + gw(g.userData.a) * 2.2; const s = t < T0(1) ? 1 : prog(t, tk, 0.5, ease.out); g.scale.y = Math.max(0.01, s); g.visible = s > 0.01; });
    bastions.forEach(g => { const tk = bastT - 0.6 + gw(g.userData.a) * 1.4; const s = t < T0(1) ? 1 : pk(t, tk, 0.4); g.scale.setScalar(Math.max(0.01, s)); g.visible = s > 0.01; });

    // gate doors: open until S12, then swing shut
    const shut = prog(t, T0(12) - 0.2, 0.8, ease.inOut);
    leaves.forEach((l, k) => (l.rotation.y = (k ? -1 : 1) * 1.45 * (1 - shut)));
    spikes.forEach((m, k) => { const s = t < T0(13) ? 0 : pk(t, spikeT - 0.3 + (k % 18) * 0.035, 0.35); m.visible = s > 0.01; m.scale.set(1, 1, Math.max(0.01, s)); });

    // S4 dome rises
    const dk = t < T0(4) ? 0 : t < T0(5) ? prog(t, domeT, 0.9, ease.back) : 1;
    domeG.position.y = DY - 6 * (1 - dk); domeG.scale.setScalar(Math.max(0.01, dk)); domeG.visible = dk > 0.01;
    const cut = t >= T0(6) && t < T0(7);
    domeHalves[0].visible = !cut;
    // clapper
    const clapping = (t >= clapT - 0.2 && t < clapT + 1.2) || (t >= T0(6) && t < T0(6) + 1.2);
    clapper.visible = t >= T0(3) && t < T0(9);
    hands.forEach((h, k) => (h.position.x = (k ? -1 : 1) * (clapping ? 0.04 + 0.16 * Math.abs(Math.sin(t * 14)) : 0.18)));
    // S6 rays
    rays.forEach(([a, b], k) => { const s1 = cut ? prog(t, mirT - 0.8 + k * 0.08, 0.5) : 0, s2 = cut ? prog(t, oneT - 0.6 + k * 0.08, 0.6) : 0; kit.growRod(a, s1); kit.growRod(b, s2); });

    // sound rings travel up the path (S5, S7, S8)

    const ringPhase = t >= clapT && t < T0(6) ? [clapT, 44] : t >= T0(6) && t < T0(7) ? [T0(6) + 0.4, 10] : t >= T0(7) && t < T0(9) ? [T0(7), 16] : null;
    rings.forEach((m, k) => {
      if (!ringPhase) { m.visible = false; return; }
      const [ta, sp] = ringPhase, tk = ta + k * 0.22; if (t < tk) { m.visible = false; return; }
      const sArc = (t >= T0(7) ? 45 : s0) + (t - tk) * sp; if (sArc > pathLen - 1) { m.visible = false; return; }
      const { p, tg } = pathAt(sArc); m.visible = true; m.position.copy(p).add(V3(0, 1.5, 0)); m.lookAt(p.clone().add(tg).add(V3(0, 1.5, 0)));
      const g = Math.min(1, (t - tk) * 3); m.scale.setScalar(0.4 + 1.1 * g);
      if (t >= T0(6) && t < T0(7)) { m.position.set(0, DY - 1 + Math.sin(k) * 0.5, DZ - 2 - (t - tk) * 6); m.lookAt(0, m.position.y, -100); m.visible = (t - tk) * 6 < 16; }
    });
    route.forEach((r, i) => { const vis = t >= T0(2) && t < T0(3); r.visible = vis; if (vis) { const f = clamp((t - T0(2) - 0.3) / (D(2) - 0.8)) * pathLen; kit.growRod(r, clamp((f - cum[i]) / (cum[i + 1] - cum[i]))); } });
    // lookout reacts + flag
    const heard = t >= reachT && t < T0(6) || t >= T0(7);
    lookout.rotation.y = heard ? Math.PI * 0.95 + Math.sin(t * 6) * 0.1 * (t < T0(9) ? 1 : 0) : Math.PI * 0.2 + Math.sin(t * 0.8) * 0.4;
    lookout.position.y = ROOF + (heard && t < T0(9) ? Math.abs(Math.sin(t * 9)) * 0.25 : 0);
    const fl = t >= T0(8) ? prog(t, T0(8) + 0.4, 1.4, ease.out) : 0;
    flag.position.y = ROOF + 0.2 + 3.6 * fl; flag.rotation.y = Math.sin(t * 5) * 0.15; flag.visible = t >= T0(8);
    topCrowd.forEach((p, k) => { p.rotation.y = t >= T0(8) && t < T0(9) ? Math.PI : Math.sin(t + k) * 0.6; p.position.x += 0; });

    // S9-S10 water
    tankWater.forEach((w, i) => { const f = t < T0(10) ? (t >= T0(16) ? 1 : 0) : prog(t, fillT[i], 1.2, ease.out); w.visible = f > 0.01; w.scale.y = Math.max(0.01, f * 1.4); w.position.y = tankTop[i] - 0.2; });
    wheels.forEach(({ wheel, cap, stream, yTop, i }) => { const run = t >= T0(10) || t < T0(9); wheel.rotation.z = run ? -t * 0.9 : 0; cap.rotation.y = run ? t * 0.45 : 0; const flow = t >= T0(10) ? (t >= fillT[i] - 0.6) : t >= T0(16); stream.visible = flow; stream.scale.y = Math.max(0.01, yTop - 0.8 - tankTop[i]); });
    tankCrowd.forEach((p, k) => { p.rotation.y = Math.PI + Math.sin(t * 2 + k) * 0.5; });
    // S11 x-ray pipes
    const xr = t >= T0(11) && t < T0(12);
    pipeWallMat.opacity = xr ? 0.28 : 1; pipeWallMat.depthWrite = !xr;
    pulses.forEach((m, k) => { m.visible = xr; if (xr) m.position.copy(pipeAt(((t - T0(11)) * 0.33 + k / pulses.length) % 1)); });
    jet.scale.y = 1.2 + Math.sin(t * 9) * 0.3 + (xr ? 0.8 : 0);

    // S12-S13 elephant approaches, meets spikes, backs off
    ele.visible = t >= T0(12) - 0.1 && t < T0(14);
    if (ele.visible) {
      const app = prog(t, T0(12), spikeT + 0.2 - T0(12), ease.linear), back = prog(t, pushT - 0.4, 1.6, ease.inOut);
      ele.position.set(0, 0, lerp(140, 116.5, app) + 9 * back); ele.rotation.y = Math.PI + back * 0.5;
      ele.userData.walk(t, app < 1 || (back > 0 && back < 1), back > 0 ? -5 : 5);
      ele.userData.head.rotation.x = t > spikeT + 0.2 && t < pushT ? -0.35 : 0;
    }
    guards.forEach((g, k) => { g.rotation.y = t >= T0(14) && t < T0(15) ? (k ? -0.6 : 0.6) : 0; });

    // S14 Gus gag
    let gOn = false;
    gus.scale.setScalar(0.42);
    if (t >= T0(14) && t < T0(15)) {
      gOn = true;
      const tip = spikeWorld(spikes[GUS_SPIKE], 0.5), land = prog(t, T0(14) + 0.2, 1.0, ease.out);
      gus.position.set(tip.x + 3 * (1 - land), tip.y + 0.05 + 3 * (1 - land) * (1 - land), tip.z + 4 * (1 - land));
      gus.rotation.set(0, -Math.PI / 2 + 0.25, 0); gus.userData.flap(t, land < 1 || (t > famT - 0.3 && t < famT + 0.6));
    }
    fam.forEach((p, idx) => {
      const order = famOrder.indexOf(idx);
      if (idx === GUS_SPIKE || t < gusT) { p.visible = false; return; }
      const tk = gusT + 0.5 + order * 0.07; if (t < tk) { p.visible = false; return; }
      p.visible = true; const tip = spikeWorld(spikes[idx], 0.5), f = clamp((t - tk) / 0.6), e = ease.out(f);
      const ang = idx * 2.4;
      p.position.set(tip.x + Math.cos(ang) * 6 * (1 - e), tip.y + 0.05 + 5 * (1 - e), tip.z + 5 + Math.sin(ang) * 2 * (1 - e) - 5 * e);
      p.rotation.set(0, -Math.PI / 2 + Math.sin(idx) * 0.5 + (f >= 1 ? Math.sin(t * 3 + idx) * 0.15 : 0), 0);
      p.userData.flap(t + idx, f < 1 || (t >= T0(16) && ((t * 1.3 + idx * 0.37) % 1.6) < 0.35));
    });
    // finale
    if (t >= T0(17)) {
      gOn = true; gus.scale.setScalar(0.52);
      const k = prog(t, T0(17), 0.75, ease.out);
      gus.position.set(GP.x + lerp(-2.5, 0, k), GP.y + lerp(1.8, 0, k), GP.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(17) + 1.2 && ((t - T0(17) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;

    // S15 market
    const mk = t >= T0(15); perch.visible = mk;
    stalls.forEach(g => { const s = mk ? (t < T0(16) ? pk(t, T0(15) + 0.1 + g.userData.k * 0.09, 0.4) : 1) : 0; g.visible = s > 0.01; g.scale.setScalar(Math.max(0.01, s)); });
    gems.forEach((m, k) => { m.rotation.y = t * 2 + k; m.scale.setScalar(1 + 0.35 * Math.max(0, Math.sin(t * 6 + k * 1.3))); });
    shoppers.forEach((p, k) => { p.visible = mk; p.position.x += Math.sin(t * 0.9 + k) * 0.01; p.rotation.y = Math.sin(t * 0.7 + k) * 1.2; });
    bigGem.visible = t >= gemT - 0.3 && t < T0(16); bigGem.position.set(0, 5.2 + Math.sin(t * 2) * 0.3, 126); bigGem.rotation.y = t * 1.6; bigGem.scale.set(pk(t, gemT - 0.3, 0.5), 1.3 * pk(t, gemT - 0.3, 0.5), pk(t, gemT - 0.3, 0.5));
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a * 1.78); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  // world point -> screenPlace coords (ox: -1..1 across the width, oy: -1.78..1.78 up the height)
  const camXY = (p, cam) => { const v = p.clone().applyMatrix4(cam.matrixWorldInverse), th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); return [v.x / (-v.z * th), v.y / (-v.z * th)]; };
  const nearHead = (o, cam, obj, local, t, t0, dx = 0.08, frac = 0.085, ymin = 0.32) => {
    const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(local));
    const [hx, hy] = camXY(hd, cam);
    screenPlace(o, cam, clamp(hx + dx, -0.75, 0.2), clamp(hy + 0.15, ymin, 1.2), fit(o, frac), pk(t, t0));
  };
  const post = (t, cam) => {
    const TOP = 1.05, T2 = 0.63;
    shown(Lb.h120, t, hT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.bast, t, bastT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.gateL, t, T0(2) + 0.1, topT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.topL, t, topT - 0.1, kmT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.km, t, kmT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.warn, t, warnT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.dome, t, domeT + 0.2, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.clap, t, clapT - 0.05, clapT + 1.6, 0, TOP, 0.1, cam);
    if (t >= reachT && t < T0(6)) nearHead(B.bang, cam, lookout, V3(0, 1.8, 0), t, reachT, 0.05, 0.08, 0.4); else B.bang.visible = false;
    shown(Lb.mirror, t, mirT - 0.2, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.beam, t, oneT - 0.2, T0(7), 0, T2, 0.1, cam);
    shown(Lb.tube, t, tubeT - 0.2, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.alarm, t, alarmT - 0.2, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.water, t, waterT - 0.2, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.wheel, t, wheelT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.lv3, t, lvT - 0.1, T0(11), 0, T2, 0.1, cam);
    shown(Lb.grav, t, gravT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.pipes, t, pipeT - 0.1, T0(12), 0, T2, 0.1, cam);
    shown(Lb.ram, t, ramT - 0.2, spikeT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.spk, t, spikeT - 0.1, T0(14), 0, TOP, 0.1, cam);
    if (t >= T0(14) + 1.0 && t < famT + 0.6) nearHead(B.fam, cam, gus, V3(0.68, 1.4, 0), t, T0(14) + 1.0, -0.1, 0.09, 0.45); else B.fam.visible = false;
    shown(B.guard, t, famT + 0.7, T0(15), -0.35, -0.75, 0.085, cam);
    shown(Lb.gems, t, gemT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.title, t, T0(16) + 0.5, T0(17), 0, 1.22, 0.1, cam);
    shown(Lb.sub, t, T0(16) + 1.0, T0(17), 0, 0.8, 0.085, cam);
    if (t >= T0(17) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      const [hx, hy] = camXY(hd, cam), [bx] = camXY(bk, cam);
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy - 0.12, -0.6), 0.11, pk(t, T0(17) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  // S0 hook: fast low climb up the boulder slope toward the summit
  const hookH = (x, z) => { const r = Math.hypot(x, z); return Math.max(hillH(x, z) + 1.5, Math.abs(r - RW - 1) < 7 ? 12.5 : 0); };
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), x = lerp(32, 12, k), z = lerp(300, 34, Math.pow(k, 0.85));
    let y = 0; for (let j = 0; j < 6; j++) y = Math.max(y, hookH(lerp(32, 12, k + j * 0.01), z - j * 3));
    y += 3.2 + 4 * k * k;
    return { pos: [x, y, z], look: [x - 4 - 6 * k * k, y - 5 + 14 * k * k, z - 30] };
  });
  // S1 skim along the outer wall as it grows and bastions pop
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(0.55, 1.5, k), r = RW + 26; return { pos: [Math.sin(a) * r, lerp(10, 16, k), Math.cos(a) * r], look: [Math.sin(a + 0.35) * RW, 4, Math.cos(a + 0.35) * RW] }; });
  // S2 rush from the gate up the path to the lookout
  dir.follow(T0(2), (t, u) => { const k = ease.inOut(u), s = k * pathLen, { p } = pathAt(s), { p: q } = pathAt(s + 14); return { pos: [p.x + 4, p.y + 15, p.z + 12], look: [q.x, q.y + 1, q.z] }; });
  // S3 at the gate: visitors arriving, look up toward the far summit
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, -3, k), lerp(2.2, 4.5, k), lerp(138, 120, k)], look: [lerp(2, 0, k), lerp(5, 24, k), lerp(108, 60, k)] }; });
  // S4 inside the gate: orbit the portico as the dome rises
  dir.follow(T0(4), orbitF(0, 0, DZ, 19, 14, 8, 11, 4.1, 2.3, 7.5));
  // S5 clap: start under the dome, chase the rings up the hill to the lookout
  dir.follow(T0(5), (t, u) => {
    if (t < clapT + 0.4) { const k = clamp((t - T0(5)) / (clapT + 0.4 - T0(5))); return { pos: [lerp(3.2, 2.6, k), lerp(2.2, 2.0, k), DZ + lerp(5, 4, k)], look: [0, 1.6 + 2 * k, DZ] }; }
    const k = ease.inOut(clamp((t - clapT - 0.4) / (T1(5) - clapT - 0.2))), s = s0 + k * (pathLen - s0 - 16), { p } = pathAt(s), { p: q } = pathAt(Math.min(pathLen, s + 10));
    return { pos: [p.x + 4, p.y + 5, p.z + 6], look: [q.x, q.y + 2.5, q.z] };
  });
  // S6 cutaway side view of the dome, rays bounce
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-15, -11, k), lerp(5, 8, k), DZ + lerp(12, -10, k)], look: [0, lerp(5.5, 6, k), DZ - lerp(0, 3, k)] }; });
  // S7 low between the path walls, rings flowing uphill
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u), s = lerp(34, 92, k), { p } = pathAt(s), { p: q } = pathAt(s + 16); return { pos: [p.x, p.y + 2.2, p.z], look: [q.x, q.y + 1.8, q.z] }; });
  // S8 lookout raises the flag
  dir.follow(T0(8), orbitF(0, ROOF, 0, 15, 10, 1, 4, -0.3, 1.3, 1.5));
  // S9 thirsty folk beside the empty top tank
  dir.follow(T0(9), orbitF(TX[2], tankTop[2], TZ + 2, 14, 10, 4, 7, 1.2, -0.6, 0));
  // S10 crane up the cascade of wheels and tanks
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u), x = lerp(WELL.x + 2, TX[2] - 2, k), y = lerp(4, tankTop[2] + 4, k); return { pos: [x - 4, y + 5, TZ + 22], look: [x + 4, y - 1, TZ] }; });
  // S11 x-ray wall: track the pulses down to the fountain
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), p = pipeAt(lerp(0.15, 0.95, k)); return { pos: [p.x + 7, p.y + 3.5, p.z + 3], look: [p.x - 1, p.y - 0.4, p.z + 3] }; });
  // S12-S13 elephant walks up to the gate, spikes pop, it backs off
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(clamp((t - T0(12)) / span(12, 14))), ez = Math.min(ele.position.z, 140); const a = lerp(0.15, 1.25, k), r = lerp(12, 9, k); return { pos: [Math.sin(a) * r, lerp(3.2, 4.5, k), ez + Math.cos(a) * r], look: [0, lerp(3, 4.2, k), Math.min(ez - 2, GZ + 6)] }; });
  // S14 Gus on a spike, then the whole family moves in (pull back)
  dir.follow(T0(14), (t, u) => { const tip = spikeWorld(spikes[GUS_SPIKE], 0.5), m = ease.inOut(clamp((t - famT + 1.2) / (T1(14) - famT + 1.0))); return { pos: [tip.x + lerp(2.6, 6, m) - 1.5 * u, tip.y + lerp(0.6, 2.0, m), tip.z + lerp(3.2, 15, m)], look: [lerp(tip.x, 0, m), lerp(tip.y + 0.3, 4.2, m), lerp(tip.z - 0.4, GZ + 3, m)] }; });
  // S15 diamond market: low glide through the stalls
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-8, 3, k), lerp(3.5, 5.5, k), lerp(156, 132, k)], look: [lerp(-4, 0, k), lerp(2, 4.5, k), lerp(140, 118, k)] }; });
  // S16 golden hero orbit of fort and hill
  dir.follow(T0(16), orbitF(0, 0, 10, 205, 175, 60, 85, 0.35, -0.25, 28));
  // S17 Gus on the stone block in front of the spiked gate, camera pushes in
  const FIN_A0 = 1.05, FIN_A1 = 0.1, FIN_E = 0.3;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(17), (t, u) => {
    const G = GP.clone(); G.y += 0.45;
    const k = ease.linear(u), d = lerp(3.9, 3.2, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    const pos = G.clone().addScaledVector(fw, d);
    const look = G.clone().add(V3(0, 0.62, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const punchT = [hT, bastT, kmT, warnT, domeT + 0.3, clapT, mirT, oneT, tubeT, alarmT, waterT, wheelT, lvT, pipeT, ramT, spikeT, gusT, famT, gemT, T0(16) + 0.5];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [hT, bastT, T0(2) + 0.1, topT, kmT, warnT, domeT + 0.2, mirT, oneT, tubeT, waterT, wheelT, lvT, gravT, pipeT, ramT, gemT, T0(16) + 0.5, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 4; i++) sfx.push({ t: clapT + i * 0.14, type: 'pop' });
  sfx.push({ t: domeT + 0.5, type: 'thud' }, { t: spikeT, type: 'thud' }, { t: T0(12) + 0.6, type: 'thud' }, { t: reachT, type: 'ding' }, { t: alarmT, type: 'ding' }, { t: famT, type: 'ding' });
  for (let i = 0; i < 5; i++) sfx.push({ t: gusT + 0.6 + i * 0.4, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o !== terrain && o.geometry) occ.push(o); });
  if (!kit.isClear(occ, [GP.x + 4, GP.y + 2, GP.z + 4], [GP.x, GP.y + 0.4, GP.z], 0.3)) console.error('golconda: finale shot blocked');
  console.error(`golconda: path ${pathLen.toFixed(0)} m, ${bP.length} boulders, ${spikes.length} spikes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

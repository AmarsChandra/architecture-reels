// Atlantic Ocean Road (Atlanterhavsvegen, Norway): scene + shot list. One block per script sentence (T0(i)).
import { withFollow, liveLabel, placeHud, colorMesh, colorGeo, vcMat, rockGeo, houseList, fishingBoat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();

  // ---------------- route: waypoints (x,z). Even legs = causeway on an island, odd legs = bridge ----------------
  const WP = [[-560, 40], [-470, 10], [-420, -10], [-340, 20], [-300, 30], [-230, 0], [-190, -15], [-110, 0],
    [105, 50], [175, 65], [220, 55], [300, 30], [345, 15], [420, 20], [460, 30], [530, 20], [570, 10], [650, 0]];
  const DECK = 3.0, MAIN_H = 24;            // causeway deck height, Storseisundet rise above causeway level
  const MAIN_LEG = 7;                        // leg index of Storseisundet (WP[7] -> WP[8])
  const WALK_LEG = 9;                        // bridge with the fishing walkways (WP[9] -> WP[10])
  // Storseisundet plan: bends left as it climbs
  const mainCurve = new THREE.CatmullRomCurve3([V3(-110, 0, 0), V3(-62, 0, -3), V3(-15, 0, 2), V3(28, 0, 16), V3(68, 0, 36), V3(105, 0, 50)]);
  const mainPiers = [0.36, 0.64];
  const bump = s => Math.pow(Math.sin(Math.PI * clamp(s)), 1.35);
  let mainRise = 1;                           // 0 = flat low crossing, 1 = full bridge (animated)
  const legs = [];
  for (let i = 0; i < WP.length - 1; i++) {
    const a = V3(WP[i][0], 0, WP[i][1]), b = V3(WP[i + 1][0], 0, WP[i + 1][1]);
    const type = i === MAIN_LEG ? 'main' : i % 2 === 0 ? 'cause' : 'bridge';
    const len = type === 'main' ? mainCurve.getLength() : a.distanceTo(b);
    legs.push({ i, a, b, type, len, hump: 3.5 });
  }
  let acc = 0; legs.forEach(l => { l.u0 = acc; acc += l.len; }); const ROUTE_LEN = acc;
  const legXZ = (l, s) => l.type === 'main' ? mainCurve.getPointAt(clamp(s)) : l.a.clone().lerp(l.b, s);
  const legY = (l, s) => l.type === 'cause' ? DECK : l.type === 'bridge' ? DECK + l.hump * Math.sin(Math.PI * s) : DECK + MAIN_H * mainRise * bump(s);
  const routeAt = u => {
    u = clamp(u, 0, ROUTE_LEN - 0.01);
    const l = legs.find(L => u >= L.u0 && u < L.u0 + L.len) || legs[legs.length - 1];
    const s = (u - l.u0) / l.len, p = legXZ(l, s); p.y = legY(l, s); return { p, l, s };
  };
  const mainAt = s => { const p = mainCurve.getPointAt(clamp(s)); p.y = DECK + MAIN_H * mainRise * bump(s); return p; };
  const mainTan = s => mainCurve.getTangentAt(clamp(s)).setY(0).normalize();
  const C = mainCurve.getPointAt(0.5), CT = mainTan(0.5), CN = V3(CT.z, 0, -CT.x);   // CN points to the ocean side (-z-ish)
  if (CN.z > 0) CN.multiplyScalar(-1);

  // ---------------- sea: faceted animated swell + flat far water ----------------
  kit.water(scene, [4000, 4000], [0, -1.6, 0]);
  const seaGeo = new THREE.PlaneGeometry(1900, 1100, 190, 110); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x4f9cc2, roughness: 0.45, metalness: 0.05, flatShading: true });
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.position.set(40, -0.4, -120); sea.receiveShadow = true; scene.add(sea);
  const seaPos = seaGeo.attributes.position, seaX = new Float32Array(seaPos.count), seaZ = new Float32Array(seaPos.count);
  for (let i = 0; i < seaPos.count; i++) { seaX[i] = seaPos.getX(i) + 40; seaZ[i] = seaPos.getZ(i) - 120; }
  let storm = 0;
  const seaCalm = new THREE.Color(0x4f9cc2), seaStorm = new THREE.Color(0x3f6273), seaGold = new THREE.Color(0x5a8fae);
  const waveY = (x, z, t, A) => A * (0.62 * Math.sin(0.055 * x + 0.085 * z - 2.6 * t) + 0.42 * Math.sin(0.12 * x - 0.05 * z - 3.7 * t + 1.3) + 0.32 * Math.sin(0.09 * x + 0.21 * z - 4.9 * t + 0.4) + 0.3 * Math.sin(0.23 * x + 0.17 * z - 6.5 * t) * Math.sin(0.19 * z - 0.13 * x + 2.1 * t));
  on(t => {
    const A = 1.15 + 1.3 * storm;
    for (let i = 0; i < seaPos.count; i++) seaPos.setY(i, waveY(seaX[i], seaZ[i], t, A));
    seaPos.needsUpdate = true;
  });

  // ---------------- islands & skerries ----------------
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b857a, roughness: 0.95, flatShading: true });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x7e9c58, roughness: 0.95, flatShading: true });
  const rR = rng(64), rockGeos = [0, 1, 2, 3, 4, 5].map(() => rockGeo(rR, 1));
  const islandMeshes = [];
  const addRock = (x, z, rx, h, rz, grass = false, y = -1.2) => {
    const m = new THREE.Mesh(rockGeos[Math.floor(rR() * 6)], rockMat); m.scale.set(rx, h, rz); m.position.set(x, y, z); m.rotation.y = rR() * 6;
    m.castShadow = m.receiveShadow = true; scene.add(m); islandMeshes.push(m);
    if (grass) { const g = new THREE.Mesh(rockGeos[Math.floor(rR() * 6)], grassMat); g.scale.set(rx * 0.75, h * 0.45, rz * 0.75); g.position.set(x, y + h * 0.62, z); g.rotation.y = rR() * 6; g.receiveShadow = true; scene.add(g); islandMeshes.push(g); }
    return m;
  };
  // islands under each causeway leg (and big land at the two ends)
  legs.filter(l => l.type === 'cause').forEach(l => {
    const n = Math.ceil(l.len / 22) + 1, end = l.i === 0 || l.i === legs.length - 1;
    for (let k = 0; k <= n; k++) {
      const p = l.a.clone().lerp(l.b, k / n), side = (rR() - 0.5) * 16;
      if (end) addRock(p.x + side * 0.3, p.z + side, 16 + rR() * 12, 3.2 + rR() * 2.4, 13 + rR() * 9, rR() < 0.6);
      else addRock(p.x + side * 0.2, p.z + side * 0.3, 9 + rR() * 6, 2.2 + rR() * 1.4, 7 + rR() * 3, rR() < 0.5);
    }
    if (end) for (let k = 0; k < 9; k++) addRock(l.a.x + (l.i === 0 ? -40 : 40) + (rR() - 0.5) * 90, l.a.z + 20 + rR() * 70, 30 + rR() * 20, 4 + rR() * 3, 26 + rR() * 14, true);
  });
  // land masses at both ends (villages live here)
  const V1 = V3(-600, 0, 70), V2 = V3(700, 0, 30);
  [V1, V2].forEach(v => { for (let k = 0; k < 10; k++) addRock(v.x + (rR() - 0.5) * 140, v.z + 20 + rR() * 90, 40 + rR() * 25, 4.5 + rR() * 3, 32 + rR() * 18, true); });
  // scattered skerries (avoid the route corridor)
  const skerries = [];
  const nearRoute = (x, z) => legs.some(l => { for (let s = 0; s <= 1; s += 0.05) { const p = legXZ(l, s); if (Math.hypot(p.x - x, p.z - z) < 30) return true; } return false; });
  for (let k = 0; k < 140; k++) {
    const x = -760 + rR() * 1550, z = -330 + rR() * 420;
    if (nearRoute(x, z) || Math.abs(z + 110) < 14) continue;
    const r = 3 + rR() * 9; skerries.push(addRock(x, z, r, 1.6 + rR() * 2.5, r * (0.6 + rR() * 0.5), rR() < 0.25));
  }
  // hook skerries right along the opening flight path
  const hookRocks = [[-430, -105, 9], [-468, -70, 7], [-452, -132, 6], [-500, -40, 10], [-485, -95, 5], [-415, -70, 6], [-375, -144, 6], [-425, -138, 5], [-439, -91, 6], [-489, -85, 5]];
  hookRocks.forEach(([x, z, r]) => addRock(x, z, r, 3 + r * 0.25, r * 0.8, r > 8));

  // ---------------- villages: wooden houses, red boathouses, quays, boats ----------------
  const HOUSE_C = [0xb6403a, 0xf1ede4, 0xe2b64a, 0xb6403a, 0xf1ede4, 0x8fb0c4, 0xc96a3b];
  const vList = [], rV = rng(9);
  const village = (cx, cz, n, spread, faceZ) => {
    for (let k = 0; k < n; k++) {
      const x = cx + (rV() - 0.5) * spread, z = cz + rV() * spread * 0.55;
      vList.push(...houseList(x, 3.2 + rV() * 1.2, z, (rV() - 0.5) * 0.8 + (rV() < 0.5 ? 0 : Math.PI / 2), HOUSE_C[k % HOUSE_C.length]));
    }
    for (let k = 0; k < 6; k++) vList.push(...houseList(cx - 40 + k * 15, 0.8, cz - 12 + (k % 2) * 3, Math.PI / 2, 0xa8332c, { L: 7, W: 5, H: 3.6, roof: 0x2d3238 }));
    vList.push({ s: [70, 1.2, 6], p: [cx, 0.8, faceZ], c: 0x9b8f80 });
  };
  village(-570, 10, 22, 90, -2);
  village(690, -10, 18, 80, -18);
  colorMesh(scene, vList);
  const villagers = [...kit.crowd(scene, 10, [-600, 0, -540, 6], 1.4, 3), ...kit.crowd(scene, 8, [660, -16, 720, -12], 1.4, 4)];
  const boats = [];
  const BOATC = [[0xf1ede4, 0x2f5fa8], [0xe86a5c, 0xf1ede4], [0x2f5fa8, 0xf1ede4], [0xf1ede4, 0x3f7d6e], [0xf2c14e, 0x2d3a46]];
  [[-575, -14, 0.3], [-552, -18, -0.4], [-530, -12, 2.6], [-598, -20, 1.9], [-512, -26, 0.9], [680, -32, 0.2], [705, -28, 2.9], [660, -36, 1.2]].forEach(([x, z, ry], n) => {
    const g = fishingBoat(scene, ...BOATC[n % 5]); boats.push({ g, x, z, ry, ph: n * 1.7 });
  });
  on(t => boats.forEach(b => { const y = waveY(b.x, b.z, t, 1.15 + 1.3 * storm); b.g.position.set(b.x, y + 0.2, b.z); b.g.rotation.set(Math.sin(t * 1.9 + b.ph) * (0.08 + storm * 0.1), b.ry, Math.sin(t * 1.4 + b.ph) * 0.06); }));
  // trawler crossing the hook shot
  const trawler = fishingBoat(scene, 0xe86a5c, 0xf1ede4); trawler.scale.setScalar(1.4);

  // ---------------- naive version: one straight bridge across open sea ----------------
  const NZ = -110, NX0 = -560, NX1 = 650, NSP = 40;
  const naive = new THREE.Group(); scene.add(naive);
  const naivePieces = [];
  for (let x = NX0, k = 0; x < NX1; x += NSP, k++) {
    const g = new THREE.Group(); g.position.set(x + NSP / 2, 0, NZ); naive.add(g);
    colorMesh(g, [{ s: [NSP + 0.2, 1.6, 10], p: [0, 10.2, 0], c: 0xd6d8d6 }, { s: [NSP + 0.2, 0.15, 8.5], p: [0, 11.05, 0], c: 0x4a4f55 },
      { s: [2.4, 11, 2.4], p: [-NSP / 2, 4, -2.5], c: 0xc9c5bc }, { s: [2.4, 11, 2.4], p: [-NSP / 2, 4, 2.5], c: 0xc9c5bc }, { s: [3, 0.6, 7], p: [-NSP / 2, 9.4, 0], c: 0xc9c5bc },
      { s: [NSP, 0.8, 0.3], p: [0, 11.5, 4.9], c: 0xe8e8e4 }, { s: [NSP, 0.8, 0.3], p: [0, 11.5, -4.9], c: 0xe8e8e4 }]);
    naivePieces.push({ g, x: x + NSP / 2, k });
  }
  const naiveCars = [0, 1, 2, 3].map(n => kit.car(naive, [0, 11.1, NZ + (n % 2 ? 2 : -2)], P.cars[n], n % 2 ? Math.PI : 0));

  // ---------------- hop marker (stepping stones) ----------------
  const hopMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  const hopBall = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 12), hopMat); scene.add(hopBall);
  const hopDots = WP.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.8, 18), hopMat); m.position.set(x, 4.2, z); scene.add(m); return m; });
  const hopArcs = [];
  for (let i = 0; i < WP.length - 1; i++) for (let k = 1; k < 8; k++) {
    const s = k / 8, m = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), hopMat);
    m.position.set(lerp(WP[i][0], WP[i + 1][0], s), 5 + 22 * Math.sin(Math.PI * s), lerp(WP[i][1], WP[i + 1][1], s)); scene.add(m); hopArcs.push({ m, i, s });
  }

  // ---------------- causeways (rock fill + road) and the small bridges ----------------
  const FILL = 0xa39a8b, ASPH = 0x4a4f55, MARK = 0xf4f2ec, CONC = 0xd6d8d6;
  const causeGroups = [], bridgeGroups = [];
  const rotYFor = (a, b) => Math.atan2(-(b.z - a.z), b.x - a.x);
  legs.forEach(l => {
    if (l.type === 'cause') {
      const g = new THREE.Group(); scene.add(g); const mid = l.a.clone().lerp(l.b, 0.5); g.position.copy(mid); g.rotation.y = rotYFor(l.a, l.b);
      const L = l.len + 4, list = [{ s: [L, DECK + 1.6, 15], p: [0, (DECK - 1.6) / 2 - 0.4, 0], c: FILL }, { s: [L, 0.5, 11], p: [0, DECK - 0.4, 0], c: 0x8d877c },
        { s: [L, 0.14, 8.6], p: [0, DECK, 0], c: ASPH }];
      for (let x = -L / 2 + 2; x < L / 2; x += 6) list.push({ s: [3, 0.05, 0.2], p: [x, DECK + 0.09, 0], c: MARK });
      for (const z of [-4.1, 4.1]) list.push({ s: [L, 0.05, 0.18], p: [0, DECK + 0.09, z], c: MARK });
      for (let x = -L / 2 + 1; x < L / 2; x += 4) for (const z of [-5.2, 5.2]) list.push({ s: [0.25, 1.1, 0.25], p: [x, DECK + 0.55, z], c: 0xe8e8e4 });
      for (const z of [-5.2, 5.2]) list.push({ s: [L, 0.35, 0.18], p: [0, DECK + 0.95, z], c: 0xcfd3d6 });
      colorMesh(g, list); l.group = g; causeGroups.push(l);
    } else if (l.type === 'bridge') {
      const g = new THREE.Group(); scene.add(g); g.position.copy(l.a); g.rotation.y = rotYFor(l.a, l.b);
      const n = 12, list = [];
      for (let k = 0; k < n; k++) {
        const s0 = k / n, s1 = (k + 1) / n, x0 = s0 * l.len, x1 = s1 * l.len, y0 = legY(l, s0), y1 = legY(l, s1);
        const len = Math.hypot(x1 - x0, y1 - y0) + 0.15, rz = Math.atan2(y1 - y0, x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        list.push({ s: [len, 1.6, 10.5], p: [cx, cy - 0.9, 0], c: CONC, rz }, { s: [len, 0.14, 8.6], p: [cx, cy, 0], c: ASPH, rz });
        for (const z of [-5.0, 5.0]) list.push({ s: [len, 0.9, 0.3], p: [cx, cy + 0.5, z], c: 0xe8e8e4, rz });
      }
      for (const s of [0.33, 0.67]) list.push({ s: [2.4, legY(l, s) + 1, 6.5], p: [s * l.len, (legY(l, s) - 1.8) / 2 - 0.6, 0], c: 0xc9c5bc });
      colorMesh(g, list); l.group = g; bridgeGroups.push(l);
    }
  });

  // armour stones: instanced boulders on both flanks of every causeway
  const bouldGeo = rockGeo(rng(31), 0);
  const bould = [];
  const rB = rng(77);
  causeGroups.forEach(l => {
    const dir = l.b.clone().sub(l.a).normalize(), nrm = V3(dir.z, 0, -dir.x);
    for (let d = 1; d < l.len - 1; d += 2.4) for (const side of [-1, 1]) for (const row of [0, 1]) {
      const p = l.a.clone().addScaledVector(dir, d + (rB() - 0.5) * 1.2).addScaledVector(nrm, side * (row ? 6.6 : 8.6) + (rB() - 0.5) * 0.8);
      bould.push({ p: V3(p.x, row ? 1.4 : -0.2, p.z), s: 1.3 + rB() * 0.9, r: [rB() * 6, rB() * 6, rB() * 6], leg: l });
    }
  });
  const bouldMat = new THREE.MeshStandardMaterial({ color: 0x77726a, roughness: 0.95, flatShading: true });
  const bouldIM = new THREE.InstancedMesh(bouldGeo, bouldMat, bould.length); bouldIM.castShadow = bouldIM.receiveShadow = true; scene.add(bouldIM);
  bouldIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // ---------------- Storseisundet: instanced curved deck that can rise and grow out from its piers ----------------
  const NSEG = 110;
  const deckIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.16, 8.6), kit.mat(ASPH), NSEG);
  const girdIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xd9d6cf), NSEG);
  const railIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.3), kit.mat(0xeeeeea), NSEG * 2);
  const lineIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.2), kit.mat(MARK), NSEG);
  [deckIM, girdIM, railIM, lineIM].forEach(m => { m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); });
  const pierMeshes = mainPiers.map(s => kit.box(scene, [4, 1, 8], 0xc9c5bc, [0, 0, 0]));
  const traveler = mainPiers.flatMap(() => [kit.box(scene, [3, 3, 10], P.crane, [0, 0, 0]), kit.box(scene, [3, 3, 10], P.crane, [0, 0, 0])]);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let mainGrow = 1;                                    // 0..1 cantilever growth from the piers
  const segVisible = s => {
    if (mainGrow >= 1) return true;
    const inner = s > mainPiers[0] && s < mainPiers[1];
    const dd = inner ? Math.min(s - mainPiers[0], mainPiers[1] - s) / ((mainPiers[1] - mainPiers[0]) / 2) : (s <= mainPiers[0] ? (mainPiers[0] - s) / mainPiers[0] : (s - mainPiers[1]) / (1 - mainPiers[1]));
    return dd <= mainGrow;
  };
  const updateMain = () => {
    for (let k = 0; k < NSEG; k++) {
      const s0 = k / NSEG, s1 = (k + 1) / NSEG, a = mainAt(s0), b = mainAt(s1), m = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b) + 0.12, yaw = Math.atan2(-(b.z - a.z), b.x - a.x), pitch = Math.asin((b.y - a.y) / len);
      tmpE.set(0, yaw, pitch, 'YZX'); tmpQ.setFromEuler(tmpE);
      const vis = segVisible((s0 + s1) / 2);
      const gh = 1.4 + 2.2 * Math.max(0, 1 - Math.abs((s0 - 0.5) / 0.5)) * 0 + 1.2 * (mainPiers.some(p => Math.abs(s0 - p) < 0.08) ? 1 : 0);
      const set = (im, idx, off, sc) => { tmpP.set(0, off[1], off[2]).applyQuaternion(tmpQ).add(m); tmpS.set(...sc); tmpM.compose(tmpP, tmpQ, tmpS); im.setMatrixAt(idx, vis ? tmpM : zero); };
      set(deckIM, k, [0, 0, 0], [len, 1, 1]);
      set(girdIM, k, [0, -(gh / 2) - 0.08, 0], [len, gh, 9.6]);
      set(railIM, 2 * k, [0, 0.5, 4.9], [len, 1, 1]); set(railIM, 2 * k + 1, [0, 0.5, -4.9], [len, 1, 1]);
      set(lineIM, k, [0, 0.1, 0], [k % 2 ? len * 0.5 : 0.001, 1, 1]);
    }
    [deckIM, girdIM, railIM, lineIM].forEach(m => (m.instanceMatrix.needsUpdate = true));
    mainPiers.forEach((s, n) => {
      const p = mainAt(s), pm = pierMeshes[n], h = p.y - 2.2 + 1.5;
      pm.scale.set(1, Math.max(0.01, h), 1); pm.position.set(p.x, -1.5 + h / 2, p.z); pm.rotation.y = Math.atan2(-mainTan(s).z, mainTan(s).x);
    });
  };

  // boat that needs to pass the main channel
  const chBoat = fishingBoat(scene, 0xf1ede4, 0xe86a5c); chBoat.scale.setScalar(1.3);
  const chAt = d => C.clone().addScaledVector(CN, d);           // d<0: ocean side ... we sail from +CN side? (sign set below)
  // dimension rod (23 m) under the crest
  const dimMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const dimRod = kit.rod(scene, [C.x, 0, C.z], [C.x, DECK + MAIN_H - 2.6, C.z], 0.45, 0, { material: dimMat });

  // ---------------- cars on the route ----------------
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), u0: (n * 397) % ROUTE_LEN, v: (n % 2 ? -1 : 1) * (15 + (n % 4) * 2) });
  const heroCar = { g: kit.car(scene, [0, 0, 0], 0xe86a5c), lane: 1 };
  const placeCar = (g, u, dirSign, lane) => {
    const A = routeAt(u), B = routeAt(u + dirSign * 1.5);
    const dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, dy = B.p.y - A.p.y, h = Math.hypot(dx, dz) || 1;
    const nx = dz / h, nz = -dx / h;
    g.position.set(A.p.x + nx * lane * 2.1, A.p.y + 0.05, A.p.z + nz * lane * 2.1);
    g.rotation.set(0, Math.atan2(-dz, dx), 0); g.rotateZ(Math.atan2(dy, h));
    return A;
  };

  // ---------------- spray (instanced foam), rain, storm ceiling ----------------
  const emitters = [];
  const emit = (p, win, { n = 40, h = 9, r = 7, period = 1.6, size = 1.1, dir = [0, 0] } = {}) => { emitters.push({ p: V3(...p), win, n: Math.round(n * 1.7), h, r, period, size: size * 0.55, dir }); };
  // hook: spray on the skerries along the opening flight
  hookRocks.forEach(([x, z, r], k) => emit([x, 1, z], [[-1, T0(1) + 0.4]], { n: 36, h: 6 + r * 0.6, r: r * 0.9, period: 1.5 + k * 0.17 }));
  emit([-470, 1, NZ], [[T0(1), T0(4)]], { n: 20, h: 8, r: 6 });
  // naive bridge pier hit
  const PIER_X = -320;
  emit([PIER_X, 1, NZ + 4], [[T0(2) - 0.2, T0(4)]], { n: 60, h: 13, r: 7, period: 1.3, size: 1.4 });
  // storm over the road (causeway leg 10: WP[10] -> WP[11])
  const SL = legs[10], SDir = SL.b.clone().sub(SL.a).normalize(), SNrm = V3(SDir.z, 0, -SDir.x);   // SNrm: left of travel; ocean side is -z
  const oceanN = SNrm.z < 0 ? SNrm.clone() : SNrm.clone().multiplyScalar(-1);
  const SM = SL.a.clone().lerp(SL.b, 0.5);
  for (let k = 0; k < 6; k++) {
    const p = SL.a.clone().lerp(SL.b, 0.15 + k * 0.14).addScaledVector(oceanN, 8.5);
    emit([p.x, 1.5, p.z], [[T0(6) + 0.6, T0(10)], [T0(16), at(/1989/, T0(16)) ?? T1(16)]], { n: 55, h: 6 + (k % 3) * 1.5, r: 6, period: 1.4 + (k % 3) * 0.2, size: 0.5, dir: [-oceanN.x * 9, -oceanN.z * 9] });
  }
  // main bridge storm (construction) splashes at piers
  mainPiers.forEach((s, n) => { const p = mainCurve.getPointAt(s); emit([p.x, 1, p.z], [[T0(16), (at(/1989/, T0(16)) ?? T1(16))]], { n: 50, h: 14, r: 9, period: 1.5 + n * 0.3, size: 1.5 }); });
  // walkway bridge wave (Gus)
  const WL = legs[WALK_LEG], WDir = WL.b.clone().sub(WL.a).normalize(), WN0 = V3(WDir.z, 0, -WDir.x), WOce = WN0.z < 0 ? WN0.clone() : WN0.clone().multiplyScalar(-1);
  const GUS_S = 0.5, gusBase = WL.a.clone().lerp(WL.b, GUS_S).addScaledVector(WOce, 7.4);
  const SPLASH_T = T0(18) + 1.9;
  emit([gusBase.x + WOce.x * 2.5 + WDir.x * 1.5, 1, gusBase.z + WOce.z * 2.5 + WDir.z * 1.5], [[SPLASH_T - 0.2, SPLASH_T + 1.6]], { n: 90, h: 7, r: 1.6, period: 1.6, size: 0.33, dir: [-WOce.x * 2, -WOce.z * 2] });
  [0.2, 0.8].forEach(s => { const p = WL.a.clone().lerp(WL.b, s).addScaledVector(WOce, 12); emit([p.x, 1, p.z], [[T0(17), T0(19)]], { n: 25, h: 5, r: 5, period: 1.8, size: 0.6 }); });
  const NSPR = emitters.reduce((a, e) => a + e.n, 0);
  const sprayIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xdfeef5, emissiveIntensity: 0.45, flatShading: true, transparent: true, opacity: 0.78, depthWrite: false }), NSPR);
  sprayIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(sprayIM);
  const rS = rng(5), sprayP = []; emitters.forEach(e => { for (let j = 0; j < e.n; j++) sprayP.push({ e, a: rS() * 6.283, r: 0.3 + rS() * 0.7, ph: rS(), hv: 0.55 + rS() * 0.6, sz: 0.5 + rS() }); });
  const active = (e, t) => e.win.some(([a, b]) => t >= a && t < b);
  on(t => {
    sprayP.forEach((q, i) => {
      const e = q.e;
      if (!active(e, t)) { sprayIM.setMatrixAt(i, zero); return; }
      const ph = ((t / e.period + q.ph) % 1 + 1) % 1;
      tmpP.set(e.p.x + Math.cos(q.a) * e.r * q.r * (0.3 + ph) + e.dir[0] * ph, e.p.y + e.h * q.hv * 4 * ph * (1 - ph), e.p.z + Math.sin(q.a) * e.r * q.r * (0.3 + ph) + e.dir[1] * ph);
      const sc = e.size * q.sz * Math.min(1, ph * 7) * Math.pow(1 - ph, 1.4) * 1.6 + 0.001;
      tmpQ.setFromEuler(tmpE.set(q.a, q.a * 2, ph * 3)); tmpS.set(sc, sc, sc); tmpM.compose(tmpP, tmpQ, tmpS); sprayIM.setMatrixAt(i, tmpM);
    });
    sprayIM.instanceMatrix.needsUpdate = true;
  });
  // rain streaks around the camera
  const NR = 500, rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 2.6, 0.06), new THREE.MeshBasicMaterial({ color: 0xcfd8e0, transparent: true, opacity: 0.55, fog: false }), NR);
  rainIM.frustumCulled = false; scene.add(rainIM);
  const rr = rng(12), rainO = Array.from({ length: NR }, () => { const a = rr() * 6.283, d = 7 + rr() * 30; return [Math.cos(a) * d, rr() * 50, Math.sin(a) * d, rr()]; });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x4a535d, roughness: 1, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), ceilMat); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 95; scene.add(ceiling);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: 1, flatShading: true, transparent: true, opacity: 0 });
  const clouds = []; const rc = rng(21);
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(rockGeos[k % 6], cloudMat); m.scale.set(40 + rc() * 40, 10 + rc() * 8, 30 + rc() * 30); m.userData.p = [-700 + rc() * 1400, 80 + rc() * 12, -400 + rc() * 500]; scene.add(m); clouds.push(m); }
  // construction crane for the storm-during-build beat
  const pierP = mainCurve.getPointAt(mainPiers[0]);
  const cr = kit.crane(scene, [pierP.x - CN.x * 18, pierP.z - CN.z * 18], 52, 34);

  // ---------------- fishing walkways (Myrbærholm-style) + anglers + Gus ----------------
  const walk = []; const walkG = new THREE.Group(); scene.add(walkG);
  [WOce, WOce.clone().multiplyScalar(-1)].forEach((nv, side) => {
    const g = new THREE.Group(); walkG.add(g);
    const a = WL.a.clone().addScaledVector(nv, 7.4), b = WL.b.clone().addScaledVector(nv, 7.4);
    g.position.copy(a); g.rotation.y = rotYFor(a, b);
    const L = WL.len, list = [];
    for (let k = 0; k < 10; k++) {
      const s0 = k / 10, s1 = (k + 1) / 10, y0 = legY(WL, s0) - 0.8, y1 = legY(WL, s1) - 0.8, x0 = s0 * L, x1 = s1 * L;
      const len = Math.hypot(x1 - x0, y1 - y0) + 0.1, rz = Math.atan2(y1 - y0, x1 - x0);
      list.push({ s: [len, 0.35, 2.8], p: [(x0 + x1) / 2, (y0 + y1) / 2, 0], c: 0x8a6a4a, rz });
      list.push({ s: [len, 0.15, 0.15], p: [(x0 + x1) / 2, (y0 + y1) / 2 + 1.05, 1.35 * (side ? -1 : 1) * Math.sign(nv.z || 1) * 0 + 1.35], c: 0x3a3f47, rz });
      list.push({ s: [0.15, 1.05, 0.15], p: [x0, y0 + 0.55, 1.35], c: 0x3a3f47 });
    }
    colorMesh(g, list);
    walk.push({ g, nv, a, b });
  });
  // place the outward rail correctly: rails were built at local +z; flip group for the side whose outward normal is local -z
  walk.forEach(w => { const localZ = V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), w.g.rotation.y); if (localZ.dot(w.nv) < 0) { w.g.scale.z = -1; } });
  const anglers = [];
  walk.forEach((w, side) => [0.1, 0.22, 0.76, 0.9].forEach((s, k) => {
    const p = w.a.clone().lerp(w.b, s); const y = legY(WL, s) - 0.6;
    const g = new THREE.Group(); g.position.set(p.x, y, p.z); scene.add(g);
    kit.person(g, [0, 0, 0], 1.05);
    const rod = kit.rod(g, [0, 1.1, 0], [w.nv.x * 4.5, 4.2, w.nv.z * 4.5], 0.05, 0x2d2d2d);
    const line = kit.rod(g, [w.nv.x * 4.5, 4.2, w.nv.z * 4.5], [w.nv.x * 6, -y - 0.2, w.nv.z * 6], 0.02, 0xeeeeee);
    anglers.push({ g, rod, line, ph: side * 2 + k * 1.3 });
  }));
  const gus = kit.pigeon(scene, 1.5);
  const fish = new THREE.Group(); colorMesh(fish, [{ s: [0.9, 0.3, 0.2], p: [0, 0, 0], c: 0xd7e0e6 }, { s: [0.9, 0.1, 0.21], p: [0, 0.12, 0], c: 0x4f6b7d }, { s: [0.32, 0.45, 0.06], p: [-0.55, 0, 0], c: 0x4f6b7d, rz: 0.0 }, { s: [0.08, 0.08, 0.22], p: [0.32, 0.04, 0], c: 0x111111 }]); fish.scale.setScalar(0.9); scene.add(fish);

  // ---------------- overlays (HUD-placed so they stay out of the caption band) ----------------
  const hud = [];
  const H = (spr, sx, sy, frac, t0, t1) => { hud.push({ spr, sx, sy, frac, t0, t1 }); spr.visible = false; return spr; };
  const tKm = at(/^8$/, T0(2)) ?? T0(3) + 0.5;
  H(kit.label(scene, '8+ km of bridge', [0, 0, 0], 4), 0, 0.66, 0.1, tKm, T0(4));
  const bridgeCount = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 11 }), 0, 0.68, 0.11, T0(5) + 0.4, T0(6));
  H(kit.label(scene, 'waves over the road', [0, 0, 0], 4), 0, 0.68, 0.085, T0(7) + 0.2, T0(8));
  H(kit.label(scene, 'ROCK ARMOUR', [0, 0, 0], 4), 0, 0.66, 0.1, T0(9) + 0.3, T0(10));
  H(kit.label(scene, '23 m', [0, 0, 0], 4), 0, 0.64, 0.13, at(/^23/, T0(11)) ?? T0(11) + 2, T0(12));
  H(kit.label(scene, 'road to nowhere?', [0, 0, 0], 4, { color: '#ffe08a' }), 0, 0.68, 0.09, T0(13) + 1.4, T0(14));
  H(kit.label(scene, '260 m cantilever', [0, 0, 0], 4), 0, 0.68, 0.1, at(/^260/, T0(15)) ?? T0(15) + 0.5, T0(16));
  const hurr = H(liveLabel(scene, [0, 0, 0], 4, { maxChars: 14 }), 0, 0.72, 0.09, T0(16) + 0.3, T0(17));
  const t1989 = at(/1989/, T0(16)) ?? T1(16) - 1;
  H(kit.label(scene, 'OPEN · 1989', [0, 0, 0], 4, { color: '#ffe08a' }), 0, 0.44, 0.11, t1989, T0(17));
  H(kit.label(scene, 'FISHING WALKWAYS', [0, 0, 0], 4), 0, 0.68, 0.09, T0(17) + 0.4, T0(18));
  H(kit.bubble(scene, 'MY FISH!', [0, 0, 0], 3), -0.25, 0.3, 0.17, SPLASH_T + 0.7, T0(19));
  H(kit.label(scene, 'ATLANTIC OCEAN ROAD', [0, 0, 0], 4), 0, 0.82, 0.11, T0(19) + 0.5, T0(20) + 0.6);
  H(kit.label(scene, 'Averøy, Norway · 1989', [0, 0, 0], 4, { color: '#ffe08a' }), 0, 0.6, 0.075, T0(19) + 1.0, T0(20) + 0.6);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 3), -0.62, 0.42, 0.14, T0(20) + 0.9, 1e9);

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const fogDay = new THREE.Color(P.skyHorizon), fogStorm = new THREE.Color(0x7d8894);
  const wpLand = WP.map((_, i) => T0(4) + 0.15 + i * (D(4) - 0.5) / (WP.length - 1));
  const bridgeLegs = legs.filter(l => l.type !== 'cause');
  const bridgeT = bridgeLegs.map((l, k) => T0(5) + 0.6 + k * 0.55);
  const causeT = l => T0(5) + 0.1 + (l.i / legs.length) * 3.6;
  let golden = 0;

  // ---------------- timeline ----------------
  on(t => {
    // storm amount
    const s1 = prog(t, T0(6), 1.2) * (1 - prog(t, T0(10) - 0.2, 1.2));
    const s2 = prog(t, T0(16) - 0.1, 0.6) * (1 - prog(t, t1989 - 0.2, 1.0));
    storm = Math.max(s1, s2, 0.6 * (1 - prog(t, T0(1) + 0.5, 2.5)));
    golden = prog(t, T0(19) - 0.3, 1.6);
    setGolden(golden);
    if (golden === 0) { scene.fog.color.copy(fogDay).lerp(fogStorm, storm); scene.fog.near = lerp(260, 90, storm); scene.fog.far = lerp(900, 520, storm); }
    else { scene.fog.near = 260; scene.fog.far = 900; }
    const flash = t >= T0(16) && t < t1989 ? Math.pow(Math.max(0, Math.sin((t - T0(16)) * 4.1) * Math.sin((t - T0(16)) * 1.7)), 8) : 0;
    hemi.intensity = (golden > 0 ? 1.5 - 0.5 * golden : 1.5) * (1 - 0.35 * storm) + flash * 2.5;
    sun.intensity = 2.6 * (1 - 0.6 * storm);
    ceilMat.opacity = storm * 0.92; ceiling.visible = storm > 0.02; cloudMat.opacity = storm;
    clouds.forEach((m, k) => { m.visible = storm > 0.02; m.position.set(m.userData.p[0] + t * 8, m.userData.p[1], m.userData.p[2]); });
    seaMat.color.copy(seaCalm).lerp(seaStorm, storm).lerp(seaGold, golden * 0.6);

    // sun focus per beat
    const fx = t < T0(1) ? [-520, -40] : t < T0(4) ? [-300, NZ] : t < T0(6) ? [-150, 10] : t < T0(10) ? [SM.x, SM.z] : t < T0(17) ? [C.x, C.z] : t < T0(19) ? [gusBase.x, gusBase.z] : [C.x, C.z];
    focusSun(...fx);

    // hook trawler
    trawler.visible = t < T0(1) + 0.5;
    { const x = -540 + t * 9, z = -70; trawler.position.set(x, waveY(x, z, t, 1.1) + 0.3, z); trawler.rotation.set(Math.sin(t * 2.1) * 0.12, Math.PI * 0.1, Math.sin(t * 1.6) * 0.07); }
    villagers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.8 + n) * 3; p.position.y = 1.4 + Math.abs(Math.sin(t * 8 + n)) * 0.1; });

    // naive bridge: piers march out (S1), endless (S3), sinks away (S4)
    const front = NX0 + (NX1 - NX0 + 60) * prog(t, T0(1) + 0.1, D(1) + 0.3, ease.linear);
    const sink = prog(t, T0(4) + 0.1, 1.2, ease.in);
    naive.visible = t >= T0(1) && t < T0(4) + 1.4;
    naive.position.y = -16 * sink;
    naivePieces.forEach(pc => { const k = clamp((front - pc.x + NSP) / 25); pc.g.scale.set(1, Math.max(0.01, ease.back(k)), 1); pc.g.visible = k > 0.01; });
    naiveCars.forEach((c, n) => { const dirn = n % 2 ? -1 : 1; c.position.x = (((-520 + n * 260 + dirn * t * 22) - NX0) % (NX1 - NX0) + (NX1 - NX0)) % (NX1 - NX0) + NX0; c.visible = t > T0(2) && c.position.x < front - 30; });

    // hop marker (S4)
    const hopOn = t >= T0(4) && t < T0(5) + 0.6;
    let hi = 0; for (let i = 0; i < WP.length; i++) if (t >= wpLand[i]) hi = i;
    const hk = clamp((t - wpLand[hi]) / ((D(4) - 0.5) / (WP.length - 1)));
    const ha = WP[hi], hb = WP[Math.min(WP.length - 1, hi + 1)];
    hopBall.visible = hopOn && t >= wpLand[0];
    hopBall.position.set(lerp(ha[0], hb[0], hk), 8 + 22 * Math.sin(Math.PI * hk) * (hi < WP.length - 1 ? 1 : 0), lerp(ha[1], hb[1], hk));
    hopDots.forEach((m, i) => { m.visible = hopOn && t >= wpLand[i]; if (m.visible) kit.popScale(m, prog(t, wpLand[i], 0.3, ease.back)); });
    hopArcs.forEach(a => { a.m.visible = hopOn && t >= wpLand[a.i] + a.s * (wpLand[1] - wpLand[0]); });

    // causeways rise (S5), small bridges pop in one by one
    causeGroups.forEach(l => { const k = t < T0(5) ? 0 : prog(t, causeT(l), 0.7, ease.out); l.group.visible = k > 0.01; l.group.scale.y = Math.max(0.01, k); });
    bridgeLegs.forEach((l, k) => { if (l.group) { const kk = t < T0(5) ? 0 : prog(t, bridgeT[k], 0.45, ease.back); l.group.visible = kk > 0.01; l.group.scale.set(1, Math.max(0.01, kk), Math.max(0.01, kk)); } });
    const nb = bridgeT.filter(x => t >= x).length;
    bridgeCount.userData.set(nb === 1 ? '1 BRIDGE' : `${nb} BRIDGES`);

    // armour stones drop in (S8-S9): nearest to the storm causeway first
    const armourOn = t >= T0(8) + 0.3;
    bould.forEach((b, i) => {
      let y = b.p.y, vis = armourOn;
      if (armourOn) {
        const dist = b.p.distanceTo(SM), td = T0(8) + 0.3 + Math.min(4.5, dist / 120) + (i % 7) * 0.05;
        if (t < td) vis = false; else y = b.p.y + 26 * (1 - prog(t, td, 0.45, ease.in));
      }
      if (b.leg.group && !b.leg.group.visible) vis = false;
      if (!vis) { bouldIM.setMatrixAt(i, zero); return; }
      tmpP.set(b.p.x, y, b.p.z); tmpQ.setFromEuler(tmpE.set(...b.r)); tmpS.set(b.s, b.s * 0.8, b.s); tmpM.compose(tmpP, tmpQ, tmpS); bouldIM.setMatrixAt(i, tmpM);
    });
    bouldIM.instanceMatrix.needsUpdate = true;

    // Storseisundet: flat crossing until S11, rises; regrows from piers in S15; storm-stalled in S16, completes at "1989"
    mainRise = t < T0(11) ? 0.06 : prog(t, T0(11) + 0.1, 1.8, ease.inOut) * 0.94 + 0.06;
    const mainOn = t >= bridgeT[bridgeLegs.findIndex(l => l.type === 'main')];
    if (t >= T0(15) && t < T0(16)) mainGrow = prog(t, T0(15) + 0.2, D(15) * 0.85, ease.inOut);
    else if (t >= T0(16) && t < t1989 - 0.1) mainGrow = 0.78;
    else if (t >= t1989 - 0.1 && t < T0(17)) mainGrow = lerp(0.78, 1, prog(t, t1989 - 0.1, 0.6));
    else mainGrow = 1;
    updateMain();
    [deckIM, girdIM, railIM, lineIM].forEach(m => (m.visible = mainOn));
    pierMeshes.forEach(m => (m.visible = mainOn));
    const building = mainGrow < 1;
    traveler.forEach((m, n) => {
      const pierS = mainPiers[n >> 1], out = n % 2 ? 1 : -1;
      const inner = (n >> 1) === 0 ? out > 0 : out < 0;
      const span = inner ? (mainPiers[1] - mainPiers[0]) / 2 : (n >> 1) === 0 ? mainPiers[0] : 1 - mainPiers[1];
      const s = clamp(pierS + out * span * mainGrow, 0.002, 0.998), p = mainAt(s);
      m.visible = building && mainOn && mainGrow > 0.02; m.position.set(p.x, p.y - 1.5, p.z); m.rotation.y = Math.atan2(-mainTan(s).z, mainTan(s).x);
    });
    cr.group.visible = t >= T0(16) - 0.05 && t < t1989 + 0.3;
    if (cr.group.visible) { const p = mainAt(mainPiers[0] + 0.1 * Math.sin(t * 0.7)); cr.aim(p.x, p.y + 6 + Math.sin(t * 3) * 1.5, p.z); cr.top.rotation.z = Math.sin(t * 5) * 0.01 * storm; }

    // channel boat (S10-S11): approaches the low crossing, stops, then slips under the risen bridge
    const bOn = t >= T0(10) - 0.05 && t < T0(12);
    chBoat.visible = bOn;
    const bd = t < T0(11) ? lerp(-95, -26, prog(t, T0(10), D(10), ease.out)) : lerp(-26, 70, prog(t, T0(11) + 1.4, D(11) - 1.2, ease.inOut));
    { const p = chAt(bd); chBoat.position.set(p.x, waveY(p.x, p.z, t, 1.15) + 0.2, p.z); chBoat.rotation.set(Math.sin(t * 2) * 0.08, Math.atan2(CN.z, -CN.x), Math.sin(t * 1.5) * 0.05); }
    dimRod.visible = t >= T0(11) + 1.6 && t < T0(12); if (dimRod.visible) kit.growRod(dimRod, prog(t, T0(11) + 1.6, 0.6, ease.out));
    dimRod.position.y = 0;

    // cars
    const roadOn = t >= T0(5) + 3.5;
    cars.forEach((c, n) => {
      const u = ((c.u0 + c.v * t) % ROUTE_LEN + ROUTE_LEN) % ROUTE_LEN;
      const A = placeCar(c.g, u, Math.sign(c.v), Math.sign(c.v));
      let vis = roadOn;
      if (A.l.type === 'main' && (!segVisible(A.s) || (t >= T0(10) && t < T0(12)))) vis = false;
      c.g.visible = vis;
    });
    // hero car crests Storseisundet during the illusion beat; also drives the walkway bridge in S17
    heroCar.g.visible = false;
    const mL = legs[MAIN_LEG];
    if (t >= T0(12) && t < T0(14)) { heroCar.g.visible = true; placeCar(heroCar.g, mL.u0 - 8 + (mL.len * 0.5 + 25) * prog(t, T0(12), T1(13) - T0(12) + 0.3, ease.linear), 1, 1); }
    if (t >= T0(17) && t < T0(18)) { heroCar.g.visible = true; placeCar(heroCar.g, WL.u0 - 50 + 110 * prog(t, T0(17), D(17), ease.linear), 1, 1); }

    // fishing walkways (S17+) slide out; anglers cast
    const wk = t < T0(17) ? 0 : prog(t, T0(17) + 0.2, 1.2, ease.out);
    walk.forEach(w => { w.g.visible = wk > 0.01; w.g.scale.x = Math.max(0.01, wk); });
    anglers.forEach(a => { const v = t >= T0(17) + 0.9; a.g.visible = v; if (v) { kit.popScale(a.g, prog(t, T0(17) + 0.9 + (a.ph % 1.2) * 0.4, 0.4, ease.back)); a.rod.rotation.z = Math.sin(t * 2.2 + a.ph) * 0.12; a.line.visible = true; } });

    // Gus: fish on the walkway (S18), wave steals it; flies to the crest at the end (S20)
    gus.visible = false; fish.visible = false;
    const gy = legY(WL, GUS_S) - 0.6;
    if (t >= T0(18) && t < T0(19)) {
      gus.visible = true; gus.position.set(gusBase.x, gy, gusBase.z);
      const face = Math.atan2(-WOce.z, WOce.x);           // looking out to sea
      const startle = t >= SPLASH_T + 0.15 && t < SPLASH_T + 1.3;
      gus.rotation.set(0, face + (startle ? Math.sin(t * 30) * 0.15 : Math.sin(t * 2) * 0.1), startle ? -0.25 : 0);
      gus.position.y = gy + (startle ? 0.8 * Math.sin(Math.PI * prog(t, SPLASH_T + 0.15, 1.1, ease.linear)) : 0);
      gus.userData.flap(t, startle);
      if (t < SPLASH_T + 0.15) {           // fish in beak, wriggling
        fish.visible = true; const hd = V3(1.75, 1.5, 0).applyAxisAngle(V3(0, 1, 0), gus.rotation.y).multiplyScalar(1);
        fish.position.set(gus.position.x + hd.x, gus.position.y + hd.y, gus.position.z + hd.z); fish.rotation.set(Math.sin(t * 14) * 0.4, gus.rotation.y, -0.7 + Math.sin(t * 11) * 0.25);
      } else if (t < SPLASH_T + 1.4) {     // washed off in an arc back into the sea
        fish.visible = true; const k = prog(t, SPLASH_T + 0.15, 1.2, ease.linear);
        fish.position.set(gusBase.x + WOce.x * 14 * k, gy + 1.7 + 6 * Math.sin(Math.PI * k) - 3 * k, gusBase.z + WOce.z * 14 * k); fish.rotation.set(t * 9, 0, t * 6);
      }
    }
    const crestS = 0.5, crest = mainAt(crestS), crestOut = CN.clone().multiplyScalar(4.9);
    if (t >= T0(20) - 0.05) {
      gus.visible = true; const k = prog(t, T0(20), 1.6, ease.out);
      gus.position.set(crest.x + crestOut.x + lerp(-26, 0, k), crest.y + 1.0 + lerp(16, 0, k), crest.z + crestOut.z + lerp(30, 0, k));
      gus.rotation.set(0, Math.atan2(-CT.z, CT.x) + Math.PI * 0.35 + (k > 0.98 ? Math.sin(t * 2) * 0.15 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const cv = (v, dy = 0) => [v.x, v.y + dy, v.z];
  const off = (p, a, b, c) => [p.x + a, p.y + b, p.z + c];
  const SMo = SM.clone().addScaledVector(oceanN, 16), Wc = WL.a.clone().lerp(WL.b, 0.5);
  const cTop = V3(C.x, DECK + MAIN_H, C.z);
  const mTg0 = mainTan(0.0), mP0 = mainCurve.getPointAt(0), mP2 = mainCurve.getPointAt(0.2);
  // S12-S13 illusion: driver's-eye view up the ramp; the bend hides the far side, so the road seems to end in the sky
  const ILL = { from: { pos: [mP0.x - mTg0.x * 115, 6.8, mP0.z - mTg0.z * 115], look: cv(mainAt(0.5), 0) }, to: { pos: [mP0.x - mTg0.x * 6, 6.4, mP0.z - mTg0.z * 6], look: cv(mainAt(0.5), 0.5) } };
  // S0 hook: skim low and fast over the swell, past spraying skerries, toward the village
  dir.add({ t0: 0, from: { pos: [-360, 4, -175], look: [-430, 3, -105] }, to: { pos: [-520, 7, -42], look: [-575, 6, 25] }, ease: ease.linear, push: 0, drift: 0.35 })
    // S1 naive straight bridge marching out to sea
    .add({ t0: T0(1), from: { pos: [-560, 9, -88], look: [-500, 9, -110] }, to: { pos: [-430, 16, -84], look: [-300, 9, -112] }, ease: ease.linear, drift: 0.25, push: 0 })
    // S2-S3 a wave slams a pier, then rise high above the endless bridge
    .add({ t0: T0(2), from: { pos: [PIER_X + 14, 5, NZ + 26], look: [PIER_X, 8, NZ] }, to: { pos: [PIER_X - 60, 75, NZ + 70], look: [PIER_X + 260, 6, NZ - 10] }, ease: ease.inOut, push: 0, drift: 0.1 })
    // S4 stepping stones: aerial along the island chain
    .follow(T0(4), (t, u) => { const b = hopBall.position; const x = lerp(-560, 600, u); return { pos: [x - 50, 70, -110], look: [lerp(x, b.x, 0.6), 2, lerp(10, b.z, 0.6)] }; })
    // S5 causeways rise, bridges pop
    .add({ t0: T0(5), from: { pos: [-520, 28, -70], look: [-430, 3, 10] }, to: { pos: [140, 34, -80], look: [240, 3, 25] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S6-S7 storm rolls in, waves over the road (low on the ocean side)
    .add({ t0: T0(6), from: { pos: off(SM, oceanN.x * 48 - SDir.x * 42, 11, oceanN.z * 48 - SDir.z * 42), look: off(SM, -SDir.x * 10, 3, -SDir.z * 10) }, to: { pos: off(SM, oceanN.x * 24 + SDir.x * 6, 9, oceanN.z * 24 + SDir.z * 6), look: off(SM, SDir.x * 4, 3, SDir.z * 4) }, drift: 0.2 })
    // S8-S9 armour stones drop on the flank
    .add({ t0: T0(8), from: { pos: off(SM, oceanN.x * 22 - SDir.x * 20, 7, oceanN.z * 22 - SDir.z * 20), look: off(SM, oceanN.x * 7, 1.5, oceanN.z * 7) }, to: { pos: off(SM, oceanN.x * 26 + SDir.x * 18, 12, oceanN.z * 26 + SDir.z * 18), look: off(SM, oceanN.x * 6, 1.5, oceanN.z * 6) }, push: 0.08, drift: 0.15 })
    // S10 boat heads for the low crossing (follow from behind)
    .follow(T0(10), (t, u) => { const b = chBoat.position; return { pos: [b.x - CN.x * 22 + CT.x * 9, 7 - 1.5 * u, b.z - CN.z * 22 + CT.z * 9], look: [C.x, 3, C.z] }; })
    // S11 bridge rises, boat passes under
    .add({ t0: T0(11), orbit: { center: [C.x, 0, C.z], radius: 75, radius2: 55, height: 7, height2: 16, a0: Math.atan2(-CN.x, -CN.z) - 1.6, a1: Math.atan2(-CN.x, -CN.z) + 0.2, lookY: 11 }, push: 0, drift: 0 })
    // S12-S13 the illusion: from the shore the road climbs and seems to end in the air
    .follow(T0(12), (t, u) => {
      const mL = legs[MAIN_LEG], uu = mL.u0 - 95 + (95 + mL.len * 0.3) * u;
      const A = routeAt(uu).p, B = routeAt(uu + 45).p, sway = Math.sin(t * 1.3) * 0.6;
      return { pos: [A.x + CN.x * sway, A.y + 2.7, A.z + CN.z * sway], look: [B.x, B.y + 1.8, B.z] };
    })
    // S14 fly under the deck
    .add({ t0: T0(14), from: { pos: off(C, CN.x * 40 - CT.x * 30, 5, CN.z * 40 - CT.z * 30), look: off(C, 0, 18, 0) }, to: { pos: off(C, -CN.x * 22 + CT.x * 8, 10, -CN.z * 22 + CT.z * 8), look: off(C, CT.x * 20, 22, CT.z * 20) }, ease: ease.linear, push: 0, drift: 0 })
    // S15 cantilever arms grow from the piers
    .follow(T0(15), (t, u) => {
      const sTip = mainPiers[0] + (mainPiers[1] - mainPiers[0]) / 2 * mainGrow, tip = mainAt(sTip), tg = mainTan(sTip);
      const back = lerp(-26, -12, u), side = lerp(30, 20, u);
      return { pos: [tip.x + tg.x * back + CN.x * side, tip.y + lerp(9, 4, u), tip.z + tg.z * back + CN.z * side], look: [tip.x + tg.x * 6, tip.y - 2, tip.z + tg.z * 6] };
    })
    // S16 hurricanes during construction, then it opens
    .add({ t0: T0(16), from: { pos: off(pierP, CN.x * 60 - CT.x * 40, 10, CN.z * 60 - CT.z * 40), look: off(pierP, CT.x * 15, 14, CT.z * 15) }, to: { pos: off(C, CN.x * 60 + CT.x * 50, 26, CN.z * 60 + CT.z * 50), look: off(C, 0, 14, 0) }, drift: 0.2 })
    // S17 fishing walkways slide out, anglers cast
    .add({ t0: T0(17), from: { pos: off(Wc, WOce.x * 26 - WDir.x * 34, 6, WOce.z * 26 - WDir.z * 34), look: off(Wc, WOce.x * 6, 4, WOce.z * 6) }, to: { pos: off(Wc, WOce.x * 18 + WDir.x * 22, 9, WOce.z * 18 + WDir.z * 22), look: off(Wc, WOce.x * 6, 4, WOce.z * 6) }, drift: 0.15 })
    // S18 Gus and the wave
    .add({ t0: T0(18), from: { pos: off(gusBase, WOce.x * 5 - WDir.x * 8.5, legY(WL, GUS_S) + 2.6, WOce.z * 5 - WDir.z * 8.5), look: off(gusBase, WOce.x * 1, legY(WL, GUS_S) + 0.8, WOce.z * 1) }, to: { pos: off(gusBase, WOce.x * 3.5 - WDir.x * 5.5, legY(WL, GUS_S) + 2.0, WOce.z * 3.5 - WDir.z * 5.5), look: off(gusBase, WOce.x * 1, legY(WL, GUS_S) + 1.0, WOce.z * 1) }, push: 0.02, drift: 0.25 })
    // S19 golden hero shot
    .add({ t0: T0(19), orbit: { center: [C.x, 0, C.z], radius: 115, radius2: 55, height: 58, height2: 38, a0: Math.atan2(CN.x, CN.z) - 0.8, a1: Math.atan2(CN.x, CN.z) + 0.6, lookY: 22 }, ease: ease.linear, push: 0, drift: 0 })
    // S20 Gus lands on the crest
    .add({ t0: T0(20), from: { pos: off(cTop, -CN.x * 18 - CT.x * 14, 4, -CN.z * 18 - CT.z * 14), look: off(cTop, CN.x * 4.9, 1, CN.z * 4.9) }, to: { pos: off(cTop, CN.x * 0.5 + CT.x * 3.6, 2.4, CN.z * 0.5 + CT.z * 3.6), look: off(cTop, CN.x * 4.9, 1.4, CN.z * 4.9) }, push: 0, drift: 0.6 })
    .add({ t0: timing.duration + 0.05, from: { pos: [0, 50, 0], look: [0, 0, 0] }, to: { pos: [0, 50, 0], look: [0, 0, 0] } });   // end marker (never shown)

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), tKm, at(/^8$/, T0(5)), T0(8), at(/^23/, T0(11)), T0(12), at(/^260/, T0(15)), at(/^12$/, T0(16)), t1989, SPLASH_T, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD overlays + rain follow the camera (run after the camera is placed each frame)
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    const tick = Math.min(12, Math.floor(prog(t, T0(16) + 0.3, (at(/^12$/, T0(16)) ?? T0(16) + 1.5) - T0(16) - 0.1, ease.linear) * 12));
    hurr.userData.set(`HURRICANES: ${tick}`);
    const rainOn = storm > 0.3;
    rainIM.visible = rainOn;
    if (rainOn) {
      rainO.forEach((o, i) => {
        const y = ((o[1] - t * 45 * (0.8 + o[3] * 0.4)) % 50 + 50) % 50 - 20;
        tmpP.set(cam.position.x + o[0], cam.position.y + y, cam.position.z + o[2]); tmpQ.setFromEuler(tmpE.set(0.25, 0, 0.2)); tmpS.set(1, 1, 1); tmpM.compose(tmpP, tmpQ, tmpS); rainIM.setMatrixAt(i, tmpM);
      });
      rainIM.instanceMatrix.needsUpdate = true;
    }
  });

  // instanced meshes change every frame: never cull them on a stale bounding sphere
  scene.traverse(o => { if (o.isInstancedMesh) o.frustumCulled = false; });
  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: close shots must see their subject
  const occ = [...islandMeshes];
  const checks = [['S8 flank', off(SM, oceanN.x * 22 - SDir.x * 20, 7, oceanN.z * 22 - SDir.z * 20), off(SM, oceanN.x * 7, 1.5, oceanN.z * 7)],
    ['S18 Gus', off(gusBase, WOce.x * 3.5 - WDir.x * 6, legY(WL, GUS_S) + 2.0, WOce.z * 3.5 - WDir.z * 6), off(gusBase, 0, legY(WL, GUS_S) + 1, 0)],
    ['S12 illusion', ILL.to.pos, ILL.to.look]];
  scene.updateMatrixWorld(true);
  checks.forEach(([n, a, b]) => { if (!kit.isClear(occ, a, b, 2)) console.error(`framing: ${n} blocked by rocks`); });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && t < timing.duration && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  bridgeT.forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.75, type: 'thud' }, { t: T0(11) + 1.9, type: 'thud' }, { t: t1989, type: 'ding' }, { t: SPLASH_T, type: 'thud' }, { t: T0(16) + D(16) * 0.4, type: 'thud' });

  console.error(`atlantic: route ${ROUTE_LEN.toFixed(0)} u, ${bould.length} boulders, ${NSPR} spray, ${islandMeshes.length} rocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

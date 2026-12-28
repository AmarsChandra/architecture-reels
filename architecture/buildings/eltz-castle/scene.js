// Eltz Castle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. The castle rock sits at the origin in a wooded side valley; the
// Elzbach stream loops round its west, north and east sides; a spur ridge joins it to the hills on the south.
// The wide Moselle runs east-west at z ≈ -340 with hilltop castles on its north bank (S1, S2, S13, S14).
// Detached set far away: the parchment destruction list (S15).
import { withFollow, hudPlace, aimAt, along, polyLen, frustumGeo, soldier, timberTexture, slateTexture, rockTexture, waterTexture, listTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false, DEBUG_CLEAR = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wFamily0 = wAt(/family/i, 0, 1.0), w850 = wAt(/850|eight/i, 0, 2.4);
  const wFortress = wAt(/fortress/i, 1, 1.4), wHill = wAt(/hilltop/i, 1, 2.2);
  const wArmy = wAt(/army/i, 2, 1.2), wSee = wAt(/see/i, 2, 2.8);
  const wTuck = wAt(/tuck/i, 3, 1.0), wRock3 = wAt(/rock/i, 3, 2.8), w70 = wAt(/70|seventy/i, 3, 3.4);
  const wElz = wAt(/elt|elz/i, 4, 1.2), wThree4 = wAt(/three/i, 4, 2.0), wMoat = wAt(/moat/i, 4, 3.2);
  const wGrow = wAt(/growing/i, 5, 1.4), w1268 = wAt(/1268|twelve/i, 5, 2.8), wBranches = wAt(/branches/i, 5, 4.0);
  const wHouse6 = wAt(/households/i, 6, 0.3), wTiny = wAt(/tiny/i, 6, 1.2), wLeave = wAt(/leave/i, 6, 2.6);
  const wTwist = wAt(/twist/i, 7, 0.5), wBranch7 = wAt(/branch/i, 7, 1.5), wCourt = wAt(/courtyard/i, 7, 3.8);
  const wRoom8 = wAt(/room/i, 8, 1.6), wUp = wAt(/up\b/i, 8, 3.2);
  const wFloors = wAt(/floors/i, 9, 0.3), w8 = wAt(/^8|eight/i, 9, 1.6), wTowers = wAt(/towers/i, 9, 2.8), wTurrets = wAt(/turrets/i, 9, 3.6);
  const w1472 = wAt(/1472|fourteen/i, 10, 1.4), w1661 = wAt(/1661|sixteen/i, 10, 3.4);
  const wBusy = wAt(/busiest/i, 11, 0.4), w100a = wAt(/hundred|100/i, 11, 1.3, 0), w100b = wAt(/hundred|100/i, 11, 3.0, 1);
  const wPlane = wAt(/plane/i, 12, 1.4, 0), wThree12 = wAt(/three/i, 12, 3.6), wBack = wAt(/back/i, 12, 4.4);
  const wWar = wAt(/war/i, 13, 1.0), wRuins = wAt(/ruins/i, 13, 3.6);
  const wHidden = wAt(/hidden/i, 14, 0.8), wRiver14 = wAt(/river/i, 14, 3.4);
  const wDipl = wAt(/diplomacy/i, 15, 1.2), wCrossed = wAt(/crossed/i, 15, 4.4), wList = wAt(/list/i, 15, 5.6);
  const wNever = wAt(/never/i, 16, 0.8), wOwns = wAt(/owns/i, 16, 2.6);

  // ---------------- materials ----------------
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTexture(), color: 0xffffff, roughness: 0.95, flatShading: true });
  const slateMat = new THREE.MeshStandardMaterial({ map: slateTexture(), color: 0xffffff, roughness: 0.6, flatShading: true });
  const timberBase = timberTexture();
  const timberMat = (w, h) => { const t = timberBase.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3))); return new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.85 }); };
  const waterTex = waterTexture();
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xffffff, roughness: 0.25, metalness: 0.1 });
  const winDark = kit.mat(0x2b3140, { unique: true, roughness: 0.4 });
  const winLit = kit.mat(0xffd27a, { unique: true, emissive: 0xffb040, emissiveIntensity: 0.9 });
  const BR = [0xb8453a, 0x3f6db0, 0xe0ae2e];                         // branch colours: red, blue, gold
  const PLASTER = [0xf1dcd2, 0xdde4ee, 0xf3e6c4];                     // faint branch tints on the plaster
  const flagMat = BR.map(c => kit.mat(c, { unique: true }));
  const forestCols = [0x3f6e3a, 0x4d7f41, 0x36603a, 0x58894a];

  // ---------------- ground + valley hills + forest ----------------
  kit.plane(scene, [5000, 5000], 0x7fae5e, [0, -0.2, 0]);
  // stream (Elzbach): comes down the valley from the south-west, loops W-N-E round the rock, leaves to the north-east
  const STREAM = [[-70, 0, 260], [-62, 0, 170], [-52, 0, 90], [-48, 0, 40], [-47, 0, 5], [-38, 0, -22], [-16, 0, -33], [12, 0, -33], [36, 0, -24], [47, 0, 0], [52, 0, 28], [70, 0, 52], [110, 0, 60], [170, 0, 30], [205, 0, -60], [225, 0, -170], [232, 0, -300]];
  const LOOP0 = 4, LOOP1 = 10;   // polyline indices of the loop round the rock
  const streamSegs = [];
  const sW = 7;
  for (let i = 1; i < STREAM.length; i++) {
    const a = STREAM[i - 1], b = STREAM[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const n = Math.max(1, Math.round(len / 6));
    for (let k = 0; k < n; k++) {
      const p0 = [lerp(a[0], b[0], k / n), lerp(a[2], b[2], k / n)], p1 = [lerp(a[0], b[0], (k + 1) / n), lerp(a[2], b[2], (k + 1) / n)];
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len / n + 2.2, sW), waterMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(b[2] - a[2], b[0] - a[0]);
      m.position.set((p0[0] + p1[0]) / 2, 0.05 + (i % 2) * 0.01, (p0[1] + p1[1]) / 2); m.receiveShadow = true; scene.add(m);
      streamSegs.push({ m, i: i - 1 + k / n });
    }
  }
  const nearStream = (x, z, r) => { for (let i = 1; i < STREAM.length; i++) { const a = STREAM[i - 1], b = STREAM[i]; const dx = b[0] - a[0], dz = b[2] - a[2]; const f = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)); if (Math.hypot(x - a[0] - f * dx, z - a[2] - f * dz) < r) return true; } return false; };
  // hills as cones; forest canopies instanced over their surfaces
  const hillMat = kit.mat(0x5d8a4a, { roughness: 1, flatShading: true });
  const hills = [], hillMeshes = [];
  const rH = rng(11);
  const addHill = (x, z, r, h) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9, 3), hillMat); m.position.set(x, h / 2 - 0.5, z); m.rotation.y = rH() * 3; m.receiveShadow = true; scene.add(m); hills.push({ x, z, r, h }); hillMeshes.push(m); return m; };
  for (let k = 0; k < 140; k++) {
    const x = -420 + rH() * 840, z = -300 + rH() * 640, r = 60 + rH() * 50, h = 55 + rH() * 45;
    if (Math.hypot(x, z * 1.6) < 95 + r * 0.55) continue;      // keep the rock's bowl open
    if (nearStream(x, z, r * 0.62 + 10)) continue;
    if (z - r < -275) continue;
    if (h * (1 - Math.hypot(x, z - 62) / r) > 12 || h * (1 - Math.hypot(x, z - 35) / r) > 12) continue;   // spur + final shot clear
    addHill(x, z, r, h);
  }
  // Moselle valley: north-bank hills
  const castleHills = [];
  for (let k = 0; k < 16; k++) { const x = -700 + k * 95 + rH() * 30, r = 70 + rH() * 25, h = 50 + rH() * 25; const m = addHill(x, -460 - rH() * 30, r, h); castleHills.push({ x, z: m.position.z, h, r }); }
  for (let k = 0; k < 8; k++) addHill(-700 + k * 190, -620, 120, 110);
  // forest canopy (instanced icosahedra) on the hills and along the stream banks
  const canopy = [], trunks = [];
  const rF = rng(23);
  hills.forEach(H => { const n = Math.round(H.r * H.r / 70); for (let k = 0; k < n; k++) { const a = rF() * 6.283, d = Math.sqrt(rF()) * H.r * 0.95; const y = H.h * (1 - d / H.r) - 0.5; canopy.push([H.x + Math.cos(a) * d, y + 1.5, H.z + Math.sin(a) * d, 2.6 + rF() * 2.2]); } });
  // dense galleries of trees lining the stream (the hook flies between them)
  for (let i = 1; i < STREAM.length; i++) {
    const a = STREAM[i - 1], b = STREAM[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / len, nz = (b[0] - a[0]) / len;
    for (let d = 0; d < len; d += 3.2) for (const s of [1, -1]) {
      const off = s * (sW / 2 + 3 + rF() * 5), x = a[0] + (b[0] - a[0]) * d / len + nx * off, z = a[2] + (b[2] - a[2]) * d / len + nz * off;
      if (Math.hypot(x, z * 1.5) < 44) continue;     // not on the rock
      const sc = 0.8 + rF() * 0.7; trunks.push([x, z, sc]); canopy.push([x, 4.2 * sc + 1.2, z, 2.2 * sc + rF()]);
      if (rF() < 0.5) { const x2 = x + nx * s * 5, z2 = z + nz * s * 5; trunks.push([x2, z2, sc]); canopy.push([x2, 4.4 * sc + 1.2, z2, 2.4 * sc]); }
    }
  }
  // the valley floor round the rock: more trees
  for (let k = 0; k < 500; k++) { const a = rF() * 6.283, d = 60 + rF() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9; if (nearStream(x, z, 9)) continue; if (x > -14 && x < 14 && z > 16 && z < 120) continue; const sc = 0.9 + rF() * 0.8; trunks.push([x, z, sc]); canopy.push([x, 4.2 * sc + 1.2, z, 2.4 * sc + rF()]); }
  {
    const g = new THREE.IcosahedronGeometry(1, 0), m = new THREE.InstancedMesh(g, kit.mat(0xffffff, { unique: true, flatShading: true }), canopy.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    canopy.forEach(([x, y, z, r], i) => { d.position.set(x, y, z); d.scale.set(r, r * 1.25, r); d.rotation.set(i, i * 2, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(forestCols[i % 4])); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const tg = new THREE.CylinderGeometry(0.22, 0.32, 1, 6), tm = new THREE.InstancedMesh(tg, kit.mat(0x6a4c34), trunks.length);
    trunks.forEach(([x, z, s], i) => { d.position.set(x, 2.2 * s, z); d.scale.set(s, 4.4 * s, s); d.rotation.set(0, 0, 0); d.updateMatrix(); tm.setMatrixAt(i, d.matrix); });
    tm.castShadow = true; scene.add(tm);
  }
  // rocks in the stream (detail for low shots)
  { const rr = rng(4); for (let k = 0; k < 120; k++) { const f = rr(), p = along(STREAM, f * 0.55); const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + rr() * 0.9, 0), rockMat); st.position.set(p[0] + (rr() - 0.5) * sW, 0.1, p[2] + (rr() - 0.5) * sW); st.scale.y = 0.6; scene.add(st); } }

  // ---------------- Moselle ----------------
  const MZ = -340;
  const mos = new THREE.Mesh(new THREE.PlaneGeometry(4000, 70), waterMat); mos.rotation.x = -Math.PI / 2; mos.position.set(0, 0.08, MZ); scene.add(mos);
  const roadZ = -298; kit.box(scene, [4000, 0.12, 7], 0xb9a27e, [0, 0.02, roadZ]);
  // vineyard rows on the south bank (detail for low shots)
  { const vm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0x4f7a32), 600), d = new THREE.Object3D(); let n = 0; for (let r = 0; r < 6; r++) for (let k = 0; k < 100; k++) { d.position.set(-600 + k * 12, 0.6, roadZ + 8 + r * 3); d.scale.set(9, 1.2, 0.8); d.updateMatrix(); vm.setMatrixAt(n++, d.matrix); } vm.castShadow = true; scene.add(vm); }
  const barges = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [22, 2, 6], [0x3a3f47, 0x7a3a2a, 0x2f4f6f][n % 3], [0, 0, 0]); kit.box(g, [4, 3, 5], 0xf2efe6, [-8, 2, 0]); kit.box(g, [12, 1.4, 5], 0xc9a66b, [3, 2, 0]); barges.push({ g, x0: -500 + n * 190, v: n % 2 ? 7 : -6, z: MZ + (n % 2 ? 14 : -14) }); }
  on(t => barges.forEach(b => { const x = -700 + (((b.x0 + b.v * t) % 1400) + 1400) % 1400; b.g.position.set(x, 0.3, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // hilltop castles on the north bank: S1 fortress (index 0) + others; they crumble in S13
  const stoneC = 0xa89c88;
  const hilltops = [];
  const HT_X = [-120, 60, 250, -330, 440];
  HT_X.forEach((x, n) => {
    const H = castleHills.reduce((b, h) => (Math.abs(h.x - x) < Math.abs(b.x - x) ? h : b), castleHills[0]);
    const top = H.h * 0.82, cx = H.x + (x - H.x) * 0, cz = H.z + H.r * 0.1;
    const yTop = H.h * (1 - Math.hypot(cx - H.x, cz - H.z) / H.r) - 0.5;
    const g = new THREE.Group(); g.position.set(cx, yTop - 2.5, cz); scene.add(g);
    const lower = [], upper = [];
    const sc = n === 0 ? 1.6 : 1.4;
    // walls: square ring
    for (const [w, d, x2, z2] of [[30, 3, 0, 15], [30, 3, 0, -15], [3, 30, 15, 0], [3, 30, -15, 0]]) {
      lower.push(kit.box(g, [w * sc, 8 * sc, d * sc], stoneC, [x2 * sc, 0, z2 * sc]));
      for (let k = -2; k <= 2; k++) upper.push(kit.box(g, w > d ? [2.4, 2, d * sc + 0.2] : [d * sc + 0.2, 2, 2.4], stoneC, w > d ? [k * 6 * sc, 8 * sc, z2 * sc] : [x2 * sc, 8 * sc, k * 6 * sc]));
    }
    // keep + corner towers with roofs
    lower.push(kit.box(g, [11 * sc, 16 * sc, 11 * sc], 0xb8ac96, [2, 0, -2]));
    upper.push(kit.box(g, [11 * sc, 8 * sc, 11 * sc], 0xb8ac96, [2, 16 * sc, -2]));
    const kr = new THREE.Mesh(new THREE.ConeGeometry(8.5 * sc, 9 * sc, 4), slateMat); kr.rotation.y = Math.PI / 4; kr.position.set(2, 24 * sc + 4.5 * sc, -2); kr.castShadow = true; g.add(kr); upper.push(kr);
    for (const [x2, z2] of [[15, 15], [-15, 15], [15, -15], [-15, -15]]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(3 * sc, 3.3 * sc, 12 * sc, 10), kit.mat(stoneC)); tw.position.set(x2 * sc, 6 * sc, z2 * sc); tw.castShadow = true; g.add(tw); lower.push(tw);
      const tr = new THREE.Mesh(new THREE.ConeGeometry(3.8 * sc, 6 * sc, 10), slateMat); tr.position.set(x2 * sc, 15 * sc, z2 * sc); tr.castShadow = true; g.add(tr); upper.push(tr);
    }
    const flag = kit.box(g, [0.3, 6, 0.3], 0x333333, [2, 33 * sc, -2]); upper.push(flag);
    const ban = kit.box(g, [0.2, 2.2, 4], [0x8a3a2a, 0x2f4f8f, 0x8a6a2a][n % 3], [2, 36 * sc, 0]); upper.push(ban);
    upper.forEach((o, k) => { o.userData.p0 = o.position.clone(); o.userData.r = [(k * 1.7) % 1 - 0.5, (k * 2.3) % 1 - 0.5, (k * 0.9) % 1 - 0.5]; });
    const dust = []; for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), kit.mat(0xd8cfbf, { unique: true, transparent: true, opacity: 0.8 })); d.visible = false; g.add(d); dust.push(d); }
    hilltops.push({ g, lower, upper, dust, x: cx, z: cz, y: yTop, n });
  });

  // marching column on the Moselle road
  const marchers = []; for (let n = 0; n < 22; n++) marchers.push({ p: soldier(kit, scene, [0, 0, 0], [0x5a5f6b, 0x6b4a3a, 0x4a5a44][n % 3], n * 0.9, { hat: true, spear: n % 3 !== 1, banner: n % 6 === 2 ? 0xd9c9a0 : null }), off: Math.floor(n / 2) * 2.4, z: roadZ + (n % 2 ? 1.2 : -1.2) });

  // ---------------- the rock ----------------
  const RT = 36;     // top of the rock
  const rockG = new THREE.Group(); scene.add(rockG);
  {
    const geo = new THREE.CylinderGeometry(1, 1.7, RT, 14, 5); geo.translate(0, RT / 2, 0);
    const p = geo.attributes.position, rr = rng(31);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > RT - 0.01) continue; const j = 1 + (rr() - 0.5) * 0.16; p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * j); }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rockMat); m.scale.set(31, 1, 16); m.castShadow = m.receiveShadow = true; rockG.add(m);
    // jutting crags
    for (let k = 0; k < 26; k++) { const a = rr() * 6.283, y = 3 + rr() * (RT - 10), f = 1.7 - 0.7 * (y / RT); const c = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + rr() * 4, 0), rockMat); c.position.set(Math.cos(a) * 31 * f * 0.97, y, Math.sin(a) * 16 * f * 0.97); c.scale.set(1, 0.7 + rr(), 1); c.castShadow = true; rockG.add(c); }
    // little trees clinging to ledges
    for (let k = 0; k < 18; k++) { const a = rr() * 6.283, y = 4 + rr() * (RT - 14), f = 1.7 - 0.7 * (y / RT); kit.tree(rockG, [Math.cos(a) * 31 * f * 1.02, y, Math.sin(a) * 16 * f * 1.02], 1.2 + rr()); }
  }
  // spur ridge south to the hills, with the approach path + low parapet
  const SP0 = [0, RT - 1, 15], SP1 = [0, RT - 9, 95];
  {
    const len = Math.hypot(SP1[2] - SP0[2], SP1[1] - SP0[1]), ang = Math.atan2(SP0[1] - SP1[1], SP1[2] - SP0[2]);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(14, RT, len + 10), rockMat); ridge.position.set(0, (SP0[1] + SP1[1]) / 2 - RT / 2 - 0.1, (SP0[2] + SP1[2]) / 2); ridge.rotation.x = ang; ridge.castShadow = ridge.receiveShadow = true; rockG.add(ridge);
    const rr2 = rng(77); for (let k = 0; k < 30; k++) { const z = lerp(SP0[2], SP1[2], rr2()), s = rr2() < 0.5 ? 1 : -1, y = lerp(SP0[1], SP1[1], (z - SP0[2]) / (SP1[2] - SP0[2])) - 4 - rr2() * 18; const c = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + rr2() * 3, 0), rockMat); c.position.set(s * (7 + rr2() * 2), y, z); c.castShadow = true; rockG.add(c); if (k % 2) kit.tree(rockG, [s * (8.5 + rr2() * 2), y + 3, z], 1 + rr2()); }
    const path = kit.box(rockG, [5, 0.5, len + 4], 0xcbb994, [0, 0, 0], { center: true }); path.position.set(0, (SP0[1] + SP1[1]) / 2 + 0.2, (SP0[2] + SP1[2]) / 2); path.rotation.x = ang;
    for (const s of [1, -1]) { const w = kit.box(rockG, [0.7, 1.0, len + 4], 0x9a8f7e, [0, 0, 0], { center: true }); w.position.set(s * 2.85, (SP0[1] + SP1[1]) / 2 + 0.85, (SP0[2] + SP1[2]) / 2); w.rotation.x = ang; }
  }
  const pathY = z => lerp(SP0[1], SP1[1], (z - SP0[2]) / (SP1[2] - SP0[2])) + 0.45;
  const rockTop = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.4, 28), kit.mat(0x9c9484)); rockTop.scale.set(30.5, 1, 15.5); rockTop.position.y = RT - 0.1; rockTop.receiveShadow = true; rockG.add(rockTop);
  { const rr3 = rng(55); for (let k = 0; k < 40; k++) { const a = rr3() * 6.283, d = Math.sqrt(rr3()) * 0.92; const x = Math.cos(a) * 29 * d, z = Math.sin(a) * 14.5 * d;
      if (k < 22) { const g = new THREE.Mesh(new THREE.CircleGeometry(1.2 + rr3() * 2.2, 7), kit.mat(0x86a85a)); g.rotation.x = -Math.PI / 2; g.position.set(x, RT + 0.12, z); g.receiveShadow = true; rockG.add(g); }
      else { const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + rr3() * 0.6, 0), rockMat); st.position.set(x, RT + 0.2, z); st.castShadow = true; rockG.add(st); } } }

  // ---------------- castle houses ----------------
  const FH = 3.0;
  const HOUSES = [
    { x: -24, z: 0, w: 10, d: 12, f: 8, b: 0, ry: Math.PI / 2 },
    { x: -14, z: -10, w: 9, d: 8, f: 7, b: 0, ry: 0 },
    { x: -4.5, z: -10.5, w: 9, d: 8, f: 6, b: 0, ry: 0 },
    { x: 5, z: -10.5, w: 9, d: 8, f: 7, b: 2, ry: 0 },
    { x: 15, z: -9.5, w: 9, d: 8, f: 6, b: 2, ry: 0 },
    { x: 24, z: 0, w: 10, d: 11, f: 7, b: 2, ry: -Math.PI / 2 },
    { x: 14, z: 10, w: 10, d: 8, f: 5, b: 1, ry: Math.PI },
    { x: 3, z: 10.5, w: 10, d: 8, f: 6, b: 1, ry: Math.PI },
    { x: -9, z: 10, w: 11, d: 8, f: 5, b: 1, ry: Math.PI },
  ];
  // roof order (S10): the west house first (1472), the rest staggered, the gold/east houses last (1661)
  const ROOF_ORDER = [0, 1, 2, 8, 7, 6, 3, 4, 5];
  const castle = new THREE.Group(); scene.add(castle);
  const castleMeshes = [];
  const houses = HOUSES.map((H, hi) => {
    const g = new THREE.Group(); g.position.set(H.x, RT, H.z); g.rotation.y = H.ry; castle.add(g);
    const plaster = kit.mat(PLASTER[H.b], { unique: true, roughness: 0.85 });
    const floors = [];
    for (let k = 0; k < H.f; k++) {
      const fg = new THREE.Group(); fg.position.y = k * FH; g.add(fg);
      const top = k === H.f - 1;
      const mm = top ? timberMat(H.w, FH) : plaster;
      const body = kit.box(fg, [H.w, FH, H.d], 0, [0, 0, 0], { material: mm }); castleMeshes.push(body);
      if (k === 0) kit.box(fg, [H.w + 0.3, 0.5, H.d + 0.3], 0, [0, 0, 0], { material: rockMat });
      kit.box(fg, [H.w + 0.15, 0.22, H.d + 0.15], 0x8a7a66, [0, FH - 0.2, 0]);
      // windows on the courtyard (-z local... we use both long faces) and the outer face
      const wins = [];
      const nW = Math.max(2, Math.floor(H.w / 3.2));
      for (const s of [1, -1]) for (let j = 0; j < nW; j++) {
        const wx = -H.w / 2 + (j + 0.5) * H.w / nW;
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 0.2), winDark); m.position.set(wx, FH * 0.45, s * (H.d / 2 + 0.05)); fg.add(m); wins.push(m);
      }
      floors.push({ fg, wins });
    }
    // roof group (dropped on in S10): steep slate pyramid + spire + branch flag
    const roof = new THREE.Group(); g.add(roof);
    const rh = Math.max(H.w, H.d) * 0.95;
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.7072, 1, 4), slateMat); r.rotation.y = Math.PI / 4; r.scale.set(H.w + 1.2, rh, H.d + 1.2); r.position.y = rh / 2; r.castShadow = true;
    const rp = new THREE.Group(); rp.add(r); rp.scale.set(1, 1, 1); roof.add(rp);
    // fix pyramid footprint: cone with 4 segments rotated 45deg has half-diagonal 0.7072 → square side 1
    const sp = kit.rod(roof, [0, rh - 0.5, 0], [0, rh + 3.5, 0], 0.12, 0x333333);
    const fl = kit.box(roof, [0.1, 1.3, 2.0], 0, [0, rh + 2.2, 1.05], { material: flagMat[H.b] });
    castleMeshes.push(r);
    // turrets on the two outer corners (sprout in S9)
    const turrets = [];
    for (const s of [1, -1]) {
      const tg = new THREE.Group(); tg.position.set(s * (H.w / 2 + 0.4), (H.f - 1.6) * FH, -(H.d / 2 + 0.4)); g.add(tg);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.9, 4.2, 10), kit.mat(PLASTER[H.b])); c.position.y = 2.1; c.castShadow = true; tg.add(c);
      const cr = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.2, 10), slateMat); cr.position.y = 4.2 + 2.1; cr.castShadow = true; tg.add(cr);
      kit.rod(tg, [0, 8.2, 0], [0, 9.6, 0], 0.07, 0x333333);
      turrets.push(tg);
    }
    return { g, H, floors, roof, turrets, rh };
  });
  // courtyard: cobbles + well
  const court = kit.box(castle, [26, 0.25, 9], 0xb7aa92, [0, RT, 0]);
  const well = new THREE.Group(); well.position.set(-3, RT + 0.25, 1); castle.add(well);
  { const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 1.0, 14, 1, true), kit.mat(0x8c8272, { side: THREE.DoubleSide })); ring.position.y = 0.5; well.add(ring);
    kit.box(well, [0.2, 2.4, 0.2], 0x5a3a24, [1.1, 0, 0]); kit.box(well, [0.2, 2.4, 0.2], 0x5a3a24, [-1.1, 0, 0]); kit.box(well, [2.6, 0.2, 0.2], 0x5a3a24, [0, 2.3, 0]);
    const wr = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.0, 4), slateMat); wr.rotation.y = Math.PI / 4; wr.position.y = 3.0; well.add(wr); }
  // small gatehouse on the south side where the path arrives
  const gateH = new THREE.Group(); gateH.position.set(-1, RT, 15.5); castle.add(gateH);
  kit.box(gateH, [6, 7, 4], 0xe9e0cc, [0, 0, 0]); kit.box(gateH, [2.4, 3.2, 4.2], 0x3a2a1c, [0, 0, 0]);
  { const r = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4, 4), slateMat); r.rotation.y = Math.PI / 4; r.position.y = 9; r.castShadow = true; gateH.add(r); }

  // ---------------- families on the rock (S5-S6), townsfolk at windows (S11), visitors (S16+) ----------------
  const fam = [];
  for (let b = 0; b < 3; b++) for (let k = 0; k < 5; k++) fam.push({ p: soldier(kit, scene, [0, 0, 0], BR[b], b * 5 + k, { hat: false, pants: 0x3a3330 }), b, k });
  const famHome = (b, k) => { const a = b * 2.094 + 0.5 + (k - 2) * 0.12; return [Math.cos(a) * (k % 2 ? 2.5 : 1.8), Math.sin(a) * (k % 2 ? 1.6 : 1.1)]; };
  const famSplit = (b, k) => { const a = b * 2.094 + 0.5; return [Math.cos(a) * 6.5 + ((k % 3) - 1) * 1.1, Math.sin(a) * 4 + (Math.floor(k / 3) - 0.5) * 1.1]; };
  const famEdge = (b, k) => { const a = b * 2.094 + 0.5 + ((k % 3) - 1) * 0.12; return [Math.cos(a) * 27.5, Math.sin(a) * 13.6]; };
  const pebbles = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + (k % 3) * 0.15, 0), rockMat); m.visible = false; scene.add(m); pebbles.push({ m, b: k % 3, t: (k * 0.37) % 1.8, dx: ((k * 7) % 5 - 2) * 0.5 }); }
  const visitors = []; for (let n = 0; n < 14; n++) visitors.push(kit.person(scene, [0, 0, 0], 1));

  // ---------------- Gus + paper planes (S12) ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  // Gus's ledge: outside a 6th-floor window of north house 2, on the courtyard side (+z face of that house)
  const HG = HOUSES[2];
  const LEDGE = new THREE.Vector3(HG.x + 1.4, RT + 5 * FH + 0.12, HG.z + HG.d / 2 + 0.6);
  const ledge = kit.box(scene, [3.4, 0.25, 1.2], 0x8a7a66, [LEDGE.x, LEDGE.y - 0.25, LEDGE.z]); ledge.visible = false;
  const planeGeo = new THREE.BufferGeometry();
  planeGeo.setAttribute('position', new THREE.Float32BufferAttribute([0.5, 0, 0, -0.5, 0.02, 0.32, -0.5, -0.14, 0, 0.5, 0, 0, -0.5, -0.14, 0, -0.5, 0.02, -0.32], 3)); planeGeo.computeVertexNormals();
  const planeMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf4, side: THREE.DoubleSide, roughness: 0.7 });
  const planes = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(planeGeo, planeMat); m.scale.setScalar(k === 0 ? 1.0 : 0.8); m.visible = false; m.castShadow = true; scene.add(m); planes.push(m); }
  // three windows on the south houses (courtyard faces at local +z → world -z side) that answer
  const answerWins = [{ h: 7, f: 4, j: 1 }, { h: 6, f: 3, j: 2 }, { h: 8, f: 4, j: 0 }].map(o => {
    const H = HOUSES[o.h], nW = Math.max(2, Math.floor(H.w / 3.2)); const lx = -H.w / 2 + (o.j + 0.5) * H.w / nW;
    // house rotated PI: local (lx, y, +d/2) → world (H.x - lx, y, H.z - d/2)
    return { ...o, p: new THREE.Vector3(H.x - lx, RT + o.f * FH + FH * 0.45, H.z - H.d / 2 - 0.3) };
  });
  const tThrow = wPlane + 0.1, tAns = wThree12 + 0.1, tHit = tAns + 0.95;
  const gusHome = LEDGE.clone();
  const bGus = kit.bubble(scene, 'Chatty neighbours!', [0, 0, 0], 0.5), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));
  // final Gus spot: on the path parapet, castle behind
  const GF = new THREE.Vector3(1.5, pathY(62), 62);

  // ---------------- parchment list set (S15) ----------------
  const PX = 2400, PZ = 2400;
  const parch = new THREE.Group(); parch.position.set(PX, 0, PZ); scene.add(parch); parch.visible = false;
  kit.box(parch, [30, 1, 22], 0x6b4a30, [0, -1, 0]);
  const listW = 9, listH = 13.5;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(listW, listH), new THREE.MeshStandardMaterial({ map: listTexture(9, 4), roughness: 0.9 })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.02; parch.add(sheet);
  const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, listW + 1.4, 14), kit.mat(0xd9c08a)); roller.rotation.z = Math.PI / 2; roller.position.y = 0.45; parch.add(roller);
  const roller2 = roller.clone(); parch.add(roller2); roller2.position.z = -listH / 2;
  const rowZ = r => -listH / 2 + (60 + r * 680 / 9 + 680 / 9 * 0.55) / 768 * listH;
  const strike = kit.box(parch, [1, 0.04, 0.22], 0x1f2433, [0, 0.05, 0], { center: true }); strike.visible = false;
  const quill = new THREE.Group(); parch.add(quill);
  { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 4.5, 6), kit.mat(0xf5f1e6)); f.position.y = 2.3; f.scale.z = 0.3; quill.add(f); kit.rod(quill, [0, 0, 0], [0, 1.2, 0], 0.06, 0x2a2a2a); quill.rotation.set(0.35, 0, -0.45); }
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 20), kit.mat(0xd9a520, { metalness: 0.4, roughness: 0.4 })); seal.position.set(3.4, 0.1, rowZ(4)); parch.add(seal);
  const candle = new THREE.Group(); candle.position.set(-7.5, 0, -3); parch.add(candle);
  kit.box(candle, [1.0, 3.2, 1.0], 0xf3ead6, [0, 0, 0]); const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 8), kit.mat(0xffc040, { unique: true, emissive: 0xff9020, emissiveIntensity: 1 })); flame.position.y = 3.7; candle.add(flame);
  const pLight = new THREE.PointLight(0xffd090, 0, 40, 1.2); pLight.position.set(-7.5, 5, -3); parch.add(pLight);
  // ink pot + a few books for detail
  kit.box(parch, [1.4, 1.2, 1.4], 0x1b1f2a, [6.5, 0, -5]); kit.box(parch, [6, 1.2, 4], 0x7a2f2a, [-8, 0, 5]); kit.box(parch, [5.6, 1.0, 3.8], 0x2f4f6f, [-8, 1.2, 5]);

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  H('ONE FAMILY', wFamily0 - 0.1, T0(1), 1.12, 1.0);
  H('850+ YEARS', w850, T0(1), 0.74, 1.25, 0, { color: '#ffd24a' });
  H('ON THE MAIN RIVER', wHill - 0.3, T0(2), 0.76, 0.85);
  H('TARGET!', wSee - 0.2, T0(3), 0.76, 1.3, 0, { color: '#ffb0a0' });
  H('70 M ROCK', w70 - 0.1, T0(4), 0.74, 1.25, 0, { color: '#ffd24a' });
  H('ELZBACH', wElz, T0(5), 1.12, 1.0, 0, { color: '#bfe8ff' });
  H('3 SIDES', wThree4, T0(5), 0.74, 1.25);
  H('1268', w1268, T0(6), 1.12, 1.4, 0, { color: '#ffd24a' });
  H('3 BRANCHES', wBranches - 0.2, T0(6), 0.74, 1.05);
  H('NO ROOM', wTiny, T0(7), 0.74, 1.25, 0, { color: '#ffb0a0' });
  H('SHARED COURTYARD', wCourt - 0.3, T0(8), 0.76, 0.85);
  H('ONLY WAY: UP', wUp - 0.3, T0(9), 0.74, 1.05);
  H('8 FLOORS', w8, T0(10), 0.74, 1.3, 0, { color: '#ffd24a' });
  H('1472', w1472, w1661 - 0.15, 0.74, 1.4, 0, { color: '#ffd24a' });
  H('1661', w1661, T0(11), 0.74, 1.4, 0, { color: '#ffd24a' });
  H('~100 PEOPLE', w100a, T0(12), 1.12, 1.0);
  H('100+ ROOMS', w100b, T0(12), 0.74, 1.0, 0, { color: '#ffd24a' });
  H('RUINS', wRuins - 0.3, T0(14), 0.74, 1.3, 0, { color: '#ffb0a0' });
  H('HIDDEN VALLEY', wHidden, T0(15), 0.76, 1.0);
  H('DIPLOMACY', wDipl, T0(16), 1.12, 1.05);
  H('SPARED', wList - 0.2, T0(16), 0.74, 1.3, 0, { color: '#ffd24a' });
  H('NEVER DESTROYED', wNever, T0(17), 0.76, 0.95, 0, { color: '#ffd24a' });
  H('ELTZ CASTLE', T0(17) + 0.4, T0(18), 1.12, 1.3);
  H('Moselle · Germany', T0(17) + 0.9, T0(18), 0.76, 0.75);

  // ---------------- timeline ----------------
  let curSi = 0;
  const floorsShown = (h, t, si) => {
    const F = h.H.f;
    if (si < 7) return 0;
    if (si === 7) return 2 * popK(t, wBranch7 - 0.2 + h.idx * 0.12, 0.4);
    if (si === 8 || si === 9) { const k = clamp((t - T0(8) - 0.4 - h.idx * 0.05) / (wTowers - T0(8) - 0.6)); return lerp(2, F, ease.inOut(k)); }
    return F;
  };
  houses.forEach((h, i) => (h.idx = i));
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    waterTex.offset.set(-t * 0.35, 0);

    // stream loop draws itself in S4 (hidden in S3, before)
    streamSegs.forEach(s => {
      const inLoop = s.i >= LOOP0 && s.i < LOOP1;
      let vis = true;
      if (inLoop && si === 3) vis = false;
      if (inLoop && si === 4) vis = s.i < lerp(LOOP0, LOOP1, clamp((t - wElz + 0.2) / (wMoat - wElz + 0.2)));
      s.m.visible = vis;
    });
    // rock rises in S3
    const rk = si === 3 ? prog(t, wTuck - 0.1, 1.6, ease.out) : 1;
    rockG.scale.y = Math.max(0.02, rk); rockG.visible = si !== 1 && si !== 2;

    // houses
    houses.forEach((h, i) => {
      const fs = floorsShown(h, t, si);
      h.g.visible = fs > 0.01;
      h.floors.forEach((f, k) => {
        const kk = clamp(fs - k); f.fg.visible = kk > 0.01; f.fg.scale.set(1, Math.max(0.01, kk), 1); f.fg.position.y = k * FH;
        const lit = si === 11 && t > wBusy + ((i * 0.37 + k * 0.23) % 1) * 2.2;
        f.wins.forEach((w, j) => (w.material = lit && (j + k + i) % 3 !== 0 ? winLit : (si >= 17 && (j + k * 2 + i) % 4 === 0 ? winLit : winDark)));
      });
      const topY = Math.max(fs, 0.01) * FH;
      // roof: dropped in during S10 in order
      const order = ROOF_ORDER.indexOf(i);
      const tr = order === 0 ? w1472 - 0.25 : lerp(w1472 + 0.5, w1661 - 0.25, (order - 1) / 7);
      const rkk = si < 10 ? 0 : si === 10 ? prog(t, tr, 0.45, ease.in) : 1;
      h.roof.visible = rkk > 0; h.roof.position.y = topY + (1 - rkk) * 22;
      // turrets sprout in S9 (after the floors arrive)
      const tk = si < 9 ? 0 : si === 9 ? popK(t, wTurrets - 0.5 + i * 0.07, 0.4) : 1;
      h.turrets.forEach(tg => { tg.visible = tk > 0.01; tg.scale.setScalar(Math.max(0.01, tk)); tg.position.y = (fs - 1.6) * FH; });
    });
    court.visible = well.visible = si >= 7; gateH.visible = si >= 10;

    // families (S0 hook group, S5-S6 on the bare rock)
    fam.forEach(f => {
      const ud = f.p.userData;
      f.p.visible = si === 5 || si === 6;
      if (!f.p.visible) return;
      ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0);
      let xz, face = 0, walking = false;
      if (si === 5) { const k = prog(t, w1268 - 0.4, 1.4, ease.inOut); xz = seg(famHome(f.b, f.k), famSplit(f.b, f.k), k); walking = k > 0 && k < 1; const a = f.b * 2.094 + 0.5; face = walking ? -a : -a + Math.PI; }
      else { const k = prog(t, T0(6) + 0.1, 1.4, ease.inOut); xz = seg(famSplit(f.b, f.k), famEdge(f.b, f.k), k); walking = k > 0 && k < 1; const a = f.b * 2.094 + 0.5; face = walking ? -a + Math.PI : -a + Math.PI;
        if (!walking) { ud.arms[0].rotation.z = 1.6; ud.arms[1].rotation.z = 1.6; ud.arms[0].rotation.x = 0.9; ud.arms[1].rotation.x = -0.9; ud.body.rotation.z = Math.sin(t * 3 + f.k) * 0.05; } }
      f.p.position.set(xz[0], RT + 0.1, xz[1]); f.p.rotation.y = face; ud.walk(t, walking, 8);
    });
    pebbles.forEach(p => {
      p.m.visible = si === 6 && t > T0(6) + 1.4;
      if (!p.m.visible) return;
      const a = p.b * 2.094 + 0.5, d = ((t - T0(6) - 1.4 + p.t) % 1.8);
      const r = 1 + d * 0.06; p.m.position.set(Math.cos(a) * 28.5 * r + p.dx, RT - d * d * 9.8 * 0.9, Math.sin(a) * 14.5 * r + p.dx * 0.4); p.m.rotation.set(d * 5, d * 3, 0);
    });

    // fortress / hilltop castles: S1 fortress pops; S13 all crumble; everything visible in S2, S13, S14
    hilltops.forEach((c, n) => {
      const vis = (si === 1 || si === 2) ? n === 0 || n === 1 : si === 13 || si === 14;
      c.g.visible = vis;
      if (!vis) return;
      const pk = si === 1 && n === 0 ? popK(t, wFortress - 0.3, 0.6) : 1;
      c.g.scale.setScalar(Math.max(0.01, pk));
      const tc = wWar + 0.2 + [0, 0.9, 1.6, 2.2, 2.6][n] * 0.9;
      const ck = si === 13 ? clamp((t - tc) / 1.4) : si === 14 ? 1 : 0;
      c.upper.forEach((o, k) => {
        const d = Math.max(0, ck * 1.4 - (k % 5) * 0.06);
        o.position.copy(o.userData.p0); o.position.y -= d * d * 14; o.position.x += o.userData.r[0] * d * 10; o.position.z += o.userData.r[2] * d * 10;
        o.rotation.set(o.userData.r[0] * d * 3, 0, o.userData.r[2] * d * 3); o.visible = d < 1.1;
      });
      c.lower.forEach((o, k) => { o.scale.y = lerp(1, 0.45 + (k % 3) * 0.15, clamp(ck * 1.5)); });
      c.dust.forEach((d, k) => { const dd = ck > 0 && ck < 1 ? ck : 0; d.visible = dd > 0; d.position.set(Math.cos(k) * (6 + dd * 14), 6 + dd * 10 + (k % 3) * 3, Math.sin(k) * (6 + dd * 14)); d.scale.setScalar(2 + dd * 6); d.material.opacity = 0.8 * (1 - dd); });
    });
    // marchers on the Moselle road (S2: march then stop and point; S13-S14: march past)
    marchers.forEach((q, n) => {
      const vis = si === 2 || si === 13 || si === 14; q.p.visible = vis; if (!vis) return;
      const ud = q.p.userData; ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.head.rotation.set(0, 0, 0);
      if (si === 2) {
        const stop = t > wSee - 0.2; const tt = stop ? wSee - 0.2 : t;
        const x = -150 + (tt - T0(2)) * 4.5 - q.off; q.p.position.set(x, 0, q.z); q.p.rotation.y = 0; ud.walk(t, !stop, 7);
        if (stop) { const k = prog(t, wSee - 0.2 + (n % 5) * 0.05, 0.35, ease.back); q.p.rotation.y = lerp(0, Math.PI / 2 * 0.85, k); ud.arms[0].rotation.z = k * 2.4; ud.head.rotation.z = k * 0.35; }
      } else {
        const x = (si === 13 ? -150 : 170) + (t - T0(si)) * 4.5 - q.off; q.p.position.set(x, 0, q.z); q.p.rotation.y = 0; ud.walk(t, true, 7);
      }
    });
    // visitors on the path (S16+)
    visitors.forEach((p, n) => { p.visible = si >= 16; if (!p.visible) return; const f = ((t * 0.018 + n / 14) % 1), z = lerp(88, 20, f), x = si === 18 ? (n % 2 ? -0.6 : -1.6) : (n % 2 ? 1.1 : -1.0); p.position.set(x, pathY(z) + Math.abs(Math.sin(t * 7 + n)) * 0.05, z); if (si === 18 && z > 52) p.visible = false; });

    // Gus: the paper-plane gag (S12) and the final spot (S18)
    gus.visible = si === 12 || si === 18; ledge.visible = si === 12;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    planes.forEach(p => (p.visible = false));
    if (si === 12) {
      // Gus faces +z (across the courtyard): rotation.y = -PI/2 points his +x beak toward +z
      gus.position.copy(gusHome); gus.rotation.y = -Math.PI / 2 + Math.sin(t * 2.2) * 0.08; foldWings();
      const pl = planes[0];
      if (t < tThrow) { // holding the plane: folding wiggle
        pl.visible = t > T0(12) + 0.2; pl.position.set(gusHome.x + 0.1, gusHome.y + 1.0 + Math.sin(t * 9) * 0.05, gusHome.z + 0.35); pl.rotation.set(0.5, -Math.PI / 2 + Math.sin(t * 9) * 0.2, 0.25);
        gus.position.y += Math.abs(Math.sin(t * 9)) * 0.04;
      } else {
        const k = clamp((t - tThrow) / 1.3), a = gusHome.clone().add(new THREE.Vector3(0.1, 1.0, 0.35)), b = new THREE.Vector3(answerWins[0].p.x, answerWins[0].p.y + 0.2, answerWins[0].p.z);
        pl.visible = k < 1; pl.position.lerpVectors(a, b, k); pl.position.y += Math.sin(k * Math.PI) * 2.2; pl.position.x += Math.sin(k * Math.PI * 2) * 1.2;
        pl.rotation.set(Math.sin(k * 6) * 0.4, -Math.PI / 2, -Math.cos(k * Math.PI) * 0.35);
        if (t < tThrow + 0.35) gusWings.forEach(w => (w.rotation.x = Math.sin((t - tThrow) * 30) * 0.9 * w.userData.side));
      }
      // three planes back, from three windows, converging on Gus; he ducks flat as they whoosh over and stick in the wall
      for (let n = 0; n < 3; n++) {
        const pl2 = planes[n + 1], ta = tAns + n * 0.12;
        if (t < ta) continue;
        const k = clamp((t - ta) / 0.9), A = answerWins[n].p.clone().add(new THREE.Vector3(0, 0, -0.4));
        const B = new THREE.Vector3(gusHome.x + (n - 1) * 0.6, gusHome.y + 0.75 + (n % 2) * 0.25, LEDGE.z - 0.55);
        pl2.visible = true; pl2.position.lerpVectors(A, B, ease.inOut(k)); pl2.position.y += Math.sin(k * Math.PI) * 1.5;
        const dx = B.x - A.x, dz = B.z - A.z; pl2.rotation.set(k < 1 ? Math.sin(t * 12 + n) * 0.3 : 0.2 * (n - 1), Math.atan2(-dz, dx), k < 1 ? -0.2 : -0.35);
      }
      const duck = clamp((t - (tHit - 0.35)) / 0.15) * (1 - clamp((t - (tHit + 0.5)) / 0.3));
      gus.scale.set(GS * (1 + 0.15 * duck), GS * (1 - 0.45 * duck), GS * (1 + 0.15 * duck));
      if (t > tHit + 0.8) { gus.rotation.y = -Math.PI / 2 + 0.6 * prog(t, tHit + 0.8, 0.3); gus.rotation.z = 0.12 * Math.sin((t - tHit) * 5); }
      // answering windows light up as their planes launch
      answerWins.forEach((o, n) => { const w = houses[o.h].floors[o.f].wins; w.forEach(m => { if (Math.abs(m.getWorldPosition(new THREE.Vector3()).distanceTo(o.p)) < 0.9) m.material = t > tAns + n * 0.12 - 0.3 ? winLit : winDark; }); });
    } else if (si === 18) {
      const k = prog(t, T0(18) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.45, 0.6, clamp((t - T0(18)) / (END - T0(18))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.55 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }

    // parchment set (S15): unrolls, quill strikes the castle's row, seal pops
    parch.visible = si === 15; pLight.intensity = si === 15 ? 1.6 : 0;
    if (si === 15) {
      const uk = prog(t, T0(15) + 0.05, 1.1, ease.out);
      sheet.scale.set(1, Math.max(0.02, uk), 1); sheet.position.z = -listH / 2 + uk * listH / 2; roller.position.z = -listH / 2 + uk * listH; roller.rotation.x = uk * 8;
      const sk = clamp((t - (wCrossed - 0.2)) / 0.9), z = rowZ(4);
      strike.visible = sk > 0; strike.scale.x = Math.max(0.01, sk * 7.2); strike.position.set(-listW / 2 + 0.6 + sk * 3.6, 0.05, z);
      const qx = sk > 0 ? -listW / 2 + 0.6 + sk * 7.2 : lerp(3, -3.6, clamp((t - T0(15)) / (wCrossed - T0(15)))), qz = sk > 0 ? z : lerp(-4, z, clamp((t - T0(15) - 0.6) / (wCrossed - T0(15) - 0.6)));
      quill.position.set(qx, 0.1 + (sk > 0 && sk < 1 ? 0 : 0.6 + Math.sin(t * 5) * 0.2), qz);
      const sl = popK(t, wList - 0.1, 0.4); seal.visible = sl > 0.01; seal.scale.setScalar(Math.max(0.01, sl));
      flame.scale.set(1, 1 + Math.sin(t * 17) * 0.15, 1);
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bGus, curSi === 12 && t > tHit + 0.5 ? popK(t, tHit + 0.5, 0.3) : 0);
    bGus.position.copy(gusHome).addScaledVector(_u, 1.0).addScaledVector(_r, -0.2);
    kit.popScale(bNext, curSi === 18 && t > T0(18) + 0.5 ? popK(t, T0(18) + 0.5, 0.3) : 0);
    if (curSi === 18) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.7).addScaledVector(_u, 0.5);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const hook = t => along(STREAM, lerp(0.0, 0.2, t));
  // S0 hook: fast low flight up the gorge along the stream, trees whipping past, rising to the bare rock
  dir.follow(0, (t, u) => {
    const f = lerp(0.0, 0.215, u), p = along(STREAM, f), q = along(STREAM, f + 0.025);
    const y = lerp(2.2, 12, ease.in(u)) + Math.sin(t * 4.3) * 0.35, sway = Math.sin(t * 2.6) * 1.7;
    return { pos: [p[0] + sway, y, p[2]], look: [q[0] * (1 - u * 0.6) + sway * 3, lerp(3, RT * 0.9, ease.in(u)), q[2] * (1 - u * 0.5)] };
  });
  // S1: low over the Moselle road toward the hilltop fortress popping up
  const F0 = hilltops[0];
  dir.follow(T0(1), (t, u) => ({ pos: seg([F0.x - 95, 3.2, roadZ + 22], [F0.x - 30, 9, roadZ - 4], u), look: seg([F0.x - 10, F0.y + 4, F0.z], [F0.x, F0.y + 20, F0.z], u) }));
  // S2: tracking beside the marching column, which stops and points up at the fortress
  dir.follow(T0(2), (t, u) => { const x = lerp(-165, -140, u); return { pos: [x, 2.6, roadZ + 7], look: [x + 9, lerp(2.5, 14, ease.inOut(clamp(u * 1.6 - 0.4))), roadZ - lerp(2, 40, ease.inOut(clamp(u * 1.6 - 0.4)))] }; });
  // S3: swoop down into the side valley as the rock rises
  dir.follow(T0(3), (t, u) => ({ pos: seg([60, 120, 230], [26, 30, 82], ease.inOut(u)), look: seg([0, 0, 40], [0, RT * 0.6, 0], u) }));
  // S4: near top-down, stream drawing round the rock
  dir.follow(T0(4), (t, u) => { const a = lerp(-0.6, 0.5, u); return { pos: [Math.sin(a) * 30, lerp(150, 125, u), 20 + Math.cos(a) * 30], look: [0, 0, 0] }; });
  // S5: on the bare rock top, close on the family as it splits into three
  dir.follow(T0(5), (t, u) => { const a = lerp(1.2, -0.9, u), R = lerp(6.5, 9.5, u); return { pos: [Math.sin(a) * R, RT + lerp(1.4, 3.6, u), Math.cos(a) * R], look: [0, RT + lerp(1.2, 0.6, u), 0] }; });
  // S6: at the rock edge with the red group, pebbles tumbling off
  const E0 = famEdge(0, 1);
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [E0[0] + lerp(5, 9, k), RT + lerp(1.6, -12, k), E0[1] + lerp(7, 9, k)], look: [E0[0] + lerp(-2, 2, k), RT + lerp(0.6, -8, k), E0[1] + lerp(-1, 1.5, k)] }; });
  // S7: orbit as the houses pop up around the courtyard
  dir.follow(T0(7), (t, u) => { const a = lerp(0.9, -0.2, u), R = lerp(58, 48, u); return { pos: [Math.sin(a) * R, RT + lerp(26, 18, u), Math.cos(a) * R], look: [0, RT + 2, 0] }; });
  // S8-S9: rising close along the west house (8 floors) as everything telescopes up, turrets sprouting
  dir.follow(T0(8), (t, u) => {
    const k = clamp((t - T0(8)) / (T0(10) - T0(8))), y = RT + lerp(3, 30, ease.inOut(k));
    return { pos: [lerp(-38, -40, k), y, lerp(14, 4, k)], look: [lerp(-22, -20, k), y - lerp(0, 6, k), lerp(-4, 0, k)] };
  });
  // S10: wide arc as roofs drop on in order
  dir.follow(T0(10), (t, u) => { const a = lerp(-0.9, 0.3, u), R = lerp(78, 66, u); return { pos: [Math.sin(a) * R, RT + lerp(30, 22, u), Math.cos(a) * R], look: [0, RT + 14, 0] }; });
  // S11: courtyard-level dolly as windows light up
  dir.follow(T0(11), (t, u) => ({ pos: seg([-12, RT + 4, 3.5], [12, RT + 7, 3.0], u), look: seg([-4, RT + 12, -14], [14, RT + 13, -12], u) }));
  // S12: on the ledge beside Gus, looking across the courtyard
  dir.follow(T0(12), (t, u) => {
    const a = lerp(0.75, -0.55, u), R = lerp(3.6, 3.0, u);
    const pos = [LEDGE.x + Math.sin(a) * R, LEDGE.y + lerp(0.8, 0.35, u), LEDGE.z + Math.cos(a) * R];
    const lk = aimAt(pos, [LEDGE.x, LEDGE.y + 0.45, LEDGE.z], 0, -0.1);
    const w = Math.sin(clamp((t - tThrow) / 1.5) * Math.PI) * 0.8;          // glance after the thrown plane
    return { pos, look: seg(lk, [LEDGE.x + 2, LEDGE.y + 2.5, LEDGE.z + 12], w) };
  });
  // S13: tracking along the Moselle as hilltop castles crumble
  dir.follow(T0(13), (t, u) => ({ pos: [lerp(-200, 60, u), 24, MZ + 8], look: [lerp(-130, 130, u), 46, -470] }));
  // S14: high above the valley mouth, the column passing by, castle tucked deep in the trees
  dir.follow(T0(14), (t, u) => ({ pos: seg([238, 118, -330], [105, 88, -112], ease.inOut(u)), look: seg([200, 4, -360], [0, RT + 8, 0], ease.inOut(u)) }));
  // S15: over the parchment
  dir.follow(T0(15), (t, u) => { const z = rowZ(4); return { pos: [PX + lerp(-5, 3.5, u), lerp(12, 6.5, u), PZ + lerp(9, 5.5, u)], look: [PX + lerp(-0.5, 0.8, u), 0, PZ + lerp(0, z, u)] }; });
  // S16-S17: one long orbit round the whole castle, visitors on the path, sliding into the golden hero view
  dir.follow(T0(16), (t, u) => { const k = ease.inOut(clamp((t - T0(16)) / (T0(18) - T0(16)))); const a = lerp(1.3, -0.45, k), R = lerp(64, 96, k); return { pos: [Math.sin(a) * R, RT + lerp(14, -6, k), Math.cos(a) * R], look: [0, RT + lerp(12, 8, k), 0] }; });
  // S18: Gus on the parapet, camera gliding alongside (constant distance, no push)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(18), (t, u) => {
    const a = lerp(-0.45, 0.6, u), d = lerp(3.75, 3.6, u);
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.62) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: warn if a close shot's line of sight is blocked
  if (DEBUG_CLEAR) {
    const blockers = [...castleMeshes, ...hillMeshes];
    dir.shots.forEach((s, i) => { if (!s.fn) return; for (const u of [0, 0.5, 0.99]) { const t = s.t0 + 0.1 + u * 2; const { pos, look } = s.fn(t, u); if (!kit.isClear(blockers, pos, look, 2)) console.error(`[clear] shot ${i} blocked at u=${u}`); } });
  }

  const wPunch = [wFamily0, w850, wFortress, wSee, wTuck, w70, wThree4, w1268, wBranches, wLeave, wTwist, wUp, w8, wTurrets, w1472, w1661, w100a, w100b, wThree12, tHit, wRuins, wHidden, wDipl, wCrossed, wNever, T0(17) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  houses.forEach((h, i) => { const o = ROOF_ORDER.indexOf(i); sfx.push({ t: (o === 0 ? w1472 - 0.25 : lerp(w1472 + 0.5, w1661 - 0.25, (o - 1) / 7)) + 0.45, type: 'thud' }); });
  [0, 1, 2, 3, 4].forEach(n => sfx.push({ t: wWar + 0.2 + [0, 0.9, 1.6, 2.2, 2.6][n] * 0.9 + 0.3, type: 'thud' }));
  sfx.push({ t: T0(3) + 1.2, type: 'thud' }, { t: tThrow, type: 'whoosh' }, { t: tAns, type: 'whoosh' }, { t: tHit, type: 'pop' }, { t: tHit + 0.1, type: 'pop' }, { t: tHit + 0.2, type: 'pop' }, { t: wList, type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' }, { t: T0(18) + 0.5, type: 'pop' }, { t: w850, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

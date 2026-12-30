// Chenab Rail Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X (deck top y = DY = 0), gorge along Z, river 359 m below.
import { DY, FLOOR, XS, YC, YS, XE, RIM, height, xc, sm, terrain, pines, TREE_TOP, mountains, train, withFollow, placeHud, beam, setBeam } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 900; scene.fog.far = 4200;
  camera.far = 7000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1600 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // word times
  const w359 = at(/^(three|359)/i) ?? 2.2;
  const w467 = at(/^(four|467)/i, T0(5)) ?? T0(5) + 3.2;
  const w2021 = at(/^(twenty|2021)/i, T0(11)) ?? T0(11) + 3.4;
  const w260 = at(/^(two|260)/i, T0(12)) ?? T0(12) + 2.2;
  const w1315 = at(/^(over|thirteen|13|1300|1,300)/i, T0(16) + 2) ?? T0(16) + 3.6;
  const w2025 = at(/^(twenty|2025)/i, T0(18)) ?? T0(18) + 2.4;
  const wQuake = at(/^earthquake/i, T0(4)) ?? T0(4) + 2.8;
  const wConc = at(/^concrete/i, T0(14)) ?? T0(14) + 4.2;
  const wRuns = at(/^runs/i, T0(17)) ?? T0(17) + 2.6;

  // ---------------- world ----------------
  const ground = terrain(scene);
  mountains(scene, 5);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(30, 5000, 1, 300), kit.mat(0x5d9fb0, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; riv.position.set(0, FLOOR + 0.6, 0); scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + xc(-p.getY(i))); }
  const flecks = [];
  for (let n = 0; n < 160; n++) { const m = kit.box(scene, [2.2, 0.2, 1.0], 0xeaf6fb, [0, FLOOR + 0.8, 0]); m.castShadow = false; flecks.push({ m, z0: (n * 37) % 800 - 400, dx: ((n * 13) % 11 - 5) * 2.2 }); }
  on(t => flecks.forEach(f => { const z = -400 + (((f.z0 + 400) + t * 16) % 800); f.m.position.set(xc(z) + f.dx, FLOOR + 0.8, z); }));

  // pines
  const trees = [], rt = rng(11), TG = new Map();
  const clearZone = (x, z) => Math.abs(z) < 38 || (Math.abs(x) > 430 && Math.abs(x) < 480 && Math.abs(z) < 40);
  const addTree = (jx, jz, s) => {
    if (clearZone(jx, jz)) return;
    const y = height(jx, jz), gx = (height(jx + 2, jz) - height(jx - 2, jz)) / 4, gz = (height(jx, jz + 2) - height(jx, jz - 2)) / 4;
    if (Math.hypot(gx, gz) > 0.8 || y < FLOOR + 4) return;
    trees.push([jx, y, jz, s]);
    const k = Math.floor(jx / 12) + ',' + Math.floor(jz / 12); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(trees[trees.length - 1]);
  };
  for (let x = -700; x < 700; x += 9) for (let z = -700; z < 700; z += 9) { const jx = x + rt() * 8, jz = z + rt() * 8, s = 2.6 + rt() * 1.8; if (rt() > 0.62) continue; addTree(jx, jz, s); }
  for (let x = -1500; x < 1500; x += 22) for (let z = -1500; z < 1500; z += 22) { if (Math.abs(x) < 700 && Math.abs(z) < 700) continue; const jx = x + rt() * 18, jz = z + rt() * 18, s = 3 + rt() * 2; if (rt() > 0.5) continue; addTree(jx, jz, s); }
  pines(scene, trees);

  // village houses on both rims
  const houseCols = [0xe9dcc4, 0xd9c7a8, 0xf1e6d2, 0xc9b79a, 0xe3d2b8], roofCols = [0x9a4b3a, 0x6c7a86, 0x8a5a3c];
  const hr = rng(3);
  for (let n = 0; n < 34; n++) {
    const s = n % 2 ? 1 : -1, x = s * (500 + hr() * 260), z = (hr() > 0.5 ? 1 : -1) * (60 + hr() * 220), y = height(x, z);
    const g = new THREE.Group(); g.position.set(x, y - 0.5, z); g.rotation.y = hr() * 3; scene.add(g);
    const w = 7 + hr() * 5, d = 6 + hr() * 4, h = 4 + hr() * 3;
    kit.box(g, [w, h, d], houseCols[n % 5], [0, 0, 0]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.05, 3, 4), kit.mat(roofCols[n % 3])); roof.rotation.y = Math.PI / 4; roof.scale.set(w / Math.hypot(w, d) * 1.41, 1, d / Math.hypot(w, d) * 1.41); roof.position.y = h + 1.5; roof.castShadow = true; g.add(roof);
  }

  // track on both rims (embankment + sleepers + rails), buffer stop at the west end before the bridge
  const ballast = kit.mat(0x7a756c), railMat = kit.mat(0x8d949b, { metalness: 0.5, roughness: 0.4 });
  for (const s of [-1, 1]) {
    kit.box(scene, [1400 - XE, 10, 9], 0, [s * (XE + (1400 - XE) / 2), -10.4, 0], { material: ballast });
    for (const z of [-0.75, 0.75]) kit.box(scene, [1400 - XE, 0.25, 0.18], 0, [s * (XE + (1400 - XE) / 2), 0.3, z], { material: railMat });
  }
  const sleeperXs = [];
  for (let x = -1400; x <= 1400; x += 1.4) sleeperXs.push(x);
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 2.6), kit.mat(0x6b5a48), sleeperXs.length);
  { const M = new THREE.Matrix4(); sleeperXs.forEach((x, i) => { M.makeTranslation(x, 0.1, 0); sleepers.setMatrixAt(i, M); }); }
  scene.add(sleepers); sleepers.receiveShadow = true;
  const deckRails = [-0.75, 0.75].map(z => { const m = kit.box(scene, [2 * XE, 0.25, 0.18], 0, [0, 0.3, z], { material: railMat }); m.visible = false; return m; });
  const buffer = new THREE.Group(); scene.add(buffer);
  kit.box(buffer, [1.4, 1.8, 3.2], 0xe8402f, [-XE - 1, 0.2, 0]); kit.box(buffer, [0.5, 0.5, 3.6], 0xf2c14e, [-XE - 0.3, 1.2, 0]);
  const hookCrew = []; for (let k = 0; k < 5; k++) hookCrew.push(kit.person(scene, [-XE - 6 - k * 2.2, 0, (k % 2 ? 3.2 : -3.4)], 1.2));

  // ---------------- arch geometry ----------------
  const yI = x => YS + (YC - YS) * (1 - (x / XS) ** 2);
  const dep = x => 10 + 9 * Math.pow(Math.abs(x) / XS, 1.5);
  const yT = x => yI(x) + dep(x);
  const RZ = x => 7 + 6 * (x / XS) ** 2;
  const NSEG = 12, XG = 5, L = (XS - XG) / NSEG;
  const steelC = new THREE.Color(0xc9c3b6), concC = new THREE.Color(0x8c8a84);
  const webMat = kit.mat(0xb3ad9f, { metalness: 0.25, roughness: 0.6 });
  function trussPiece(xa, xb, chordMat, i, endA = false) {
    const xm = (xa + xb) / 2, C = new THREE.Vector3(xm, (yI(xm) + yT(xm)) / 2, 0), g = new THREE.Group(); g.position.copy(C); scene.add(g);
    const R = (x, y, z) => [x - C.x, y - C.y, z - C.z];
    for (const r of [-1, 1]) {
      const za = r * RZ(xa), zb = r * RZ(xb);
      beam(g, R(xa, yI(xa), za), R(xb, yI(xb), zb), 2.8, chordMat);
      beam(g, R(xa, yT(xa), za), R(xb, yT(xb), zb), 2.4, chordMat);
      beam(g, R(xb, yI(xb), zb), R(xb, yT(xb), zb), 1.1, webMat);
      if (endA) beam(g, R(xa, yI(xa), za), R(xa, yT(xa), za), 1.1, webMat);
      if (i % 2) beam(g, R(xa, yI(xa), za), R(xb, yT(xb), zb), 0.9, webMat); else beam(g, R(xa, yT(xa), za), R(xb, yI(xb), zb), 0.9, webMat);
    }
    beam(g, R(xb, yT(xb), -RZ(xb)), R(xb, yT(xb), RZ(xb)), 0.8, webMat);
    beam(g, R(xb, yI(xb), -RZ(xb)), R(xb, yI(xb), RZ(xb)), 0.8, webMat);
    beam(g, R(xa, yT(xa), -RZ(xa)), R(xb, yT(xb), RZ(xb)), 0.6, webMat);
    g.userData.C = C.clone(); g.userData.xm = xm;
    return g;
  }
  const segs = [];
  for (const s of [-1, 1]) for (let i = 0; i < NSEG; i++) {
    const xa = s * (XS - i * L), xb = s * (XS - (i + 1) * L), cm = kit.mat(0xc9c3b6, { unique: true, metalness: 0.3, roughness: 0.55, emissive: 0xffb347, emissiveIntensity: 0 });
    const g = trussPiece(xa, xb, cm, i, i === 0); g.visible = false;
    segs.push({ g, i, s, xa, xb, cm, C: g.userData.C });
  }
  const closerMat = kit.mat(0xc9c3b6, { unique: true, metalness: 0.3, roughness: 0.55, emissive: 0xffc04a, emissiveIntensity: 0 });
  const closer = trussPiece(-XG, XG, closerMat, 1); closer.visible = false;
  const allArch = segs.map(s => s.g).concat([closer]);
  // springing foundations
  for (const s of [-1, 1]) kit.box(scene, [22, 16, 34], 0xbdb6a8, [s * (XS + 6), YS - 14, 0]);

  // ghost arch (S5, S7)
  const ghostMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8, depthWrite: false, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const ghosts = allArch.map(g => { const c = g.clone(); c.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } }); c.visible = false; scene.add(c); return { c, xm: Math.abs(g.userData.xm) }; });
  // failing half (S6): pivots on the west springing
  const failG = new THREE.Group(); failG.position.set(-XS, yI(-XS), 0); scene.add(failG); failG.visible = false;
  const failSegs = segs.filter(s => s.s < 0 && s.i < 10).map(sg => { const c = sg.g.clone(); c.visible = true; c.position.sub(failG.position); failG.add(c); return { c, i: sg.i, p0: c.position.clone() }; });

  // dimension markers
  const dimMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 });
  const dim359 = kit.rod(scene, [0, FLOOR + 0.6, 0], [0, DY, 0], 1.6, 0, { material: dimMat }); dim359.visible = false;
  const lvlLine = kit.rod(scene, [-RIM - 230, DY, 0], [RIM + 230, DY, 0], 0.8, 0, { material: dimMat }); lvlLine.rotation.z = 0; lvlLine.visible = false;
  const dim467 = kit.rod(scene, [-XS, YS - 22, 22], [XS, YS - 22, 22], 1.6, 0, { material: dimMat }); dim467.visible = false;
  const ends467 = [-1, 1].map(s => { const m = kit.box(scene, [2.2, 22, 2.2], 0, [s * XS, YS - 33, 22], { material: dimMat }); m.visible = false; return m; });

  // S1: generic lattice tower silhouette standing in the river (ghost), 330 m tall
  const tower = new THREE.Group(); tower.position.set(xc(70), FLOOR + 0.5, 70); scene.add(tower); tower.visible = false;
  { const tm = kit.mat(0x6a5f8a, { transparent: true, opacity: 0.85 }); const H = 330, B = 15;
    const half = h => B * Math.pow(1 - h / H, 1.6) + 1.2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const pts = [0, 60, 120, 200, 280, 330];
      for (let k = 0; k < pts.length - 1; k++) beam(tower, [sx * half(pts[k]), pts[k], sz * half(pts[k])], [sx * half(pts[k + 1]), pts[k + 1], sz * half(pts[k + 1])], 2.2, tm);
    }
    for (const h of [60, 120, 200]) kit.box(tower, [half(h) * 2 + 6, 3, half(h) * 2 + 6], 0, [0, h - 1.5, 0], { material: tm });
    for (let h = 10; h < 300; h += 22) { const a = half(h), b = half(h + 22); for (const r of [-1, 1]) { beam(tower, [-a, h, r * a], [b, h + 22, r * b], 0.7, tm); beam(tower, [r * a, h, -a], [r * b, h + 22, b], 0.7, tm); } }
    const sp = beam(tower, [0, 300, 0], [0, 330, 0], 1.0, tm);
  }

  // ---------------- naive piers (S2-S4) ----------------
  const pierMat = kit.mat(0xcfc8bc);
  const piers = [-300, -225, -150, -75, 0, 75, 150, 225, 300].map((x, n) => {
    const yb = Math.min(height(x, -6), height(x, 6), height(x, 0)) - 3, h = (DY - 3) - yb;
    const g = new THREE.Group(); g.position.set(x, yb, 0); g.userData.y0 = yb; scene.add(g);
    const m = kit.box(g, [12, 1, 12], 0, [0, 0, 0], { material: pierMat }); m.scale.y = h; m.position.y = h / 2;
    const cap = kit.box(g, [16, 3, 16], 0, [0, h - 3, 0], { material: pierMat });
    g.visible = false; return { g, m, cap, h, x, n };
  });
  const boulders = [];
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(3 + (n % 3) * 1.2, 0), kit.mat(0x857c70)); m.castShadow = true; scene.add(m); m.visible = false; boulders.push({ m, x0: -170 + (n % 3) * 6, z: -22 + n * 4.4, d: n * 0.16 }); }
  const splash = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [1.4, 1.4, 1.4], 0xf4fbff, [0, 0, 0]); m.castShadow = false; m.visible = false; splash.push({ m, a: n * 2.4, r: 8 + (n % 5) * 1.5, ph: n * 0.37 }); }

  // ---------------- scaffold towers (S7) ----------------
  const scafMat = kit.mat(0xb8bec4, { metalness: 0.3, roughness: 0.6 });
  const scaf = [-55, 55].map((x, n) => {
    const yb = height(x, 0) - 1, top = yI(x) - 1, H = top - yb, g = new THREE.Group(); g.position.set(x, yb, 0); scene.add(g);
    const lv = [], step = 16, Wd = 9;
    for (let y = 0; y < H - 0.1; y += step) {
      const y1 = Math.min(H, y + step), parts = [];
      for (const [a, b] of [[-Wd, -Wd], [Wd, -Wd], [Wd, Wd], [-Wd, Wd]]) parts.push(kit.rod(g, [a, y, b], [a, y1, b], 0.6, 0, { material: scafMat }));
      for (const [a0, b0, a1, b1] of [[-Wd, -Wd, Wd, -Wd], [Wd, -Wd, Wd, Wd], [Wd, Wd, -Wd, Wd], [-Wd, Wd, -Wd, -Wd]]) { parts.push(kit.rod(g, [a0, y1, b0], [a1, y1, b1], 0.45, 0, { material: scafMat })); parts.push(kit.rod(g, [a0, y, b0], [a1, y1, b1], 0.4, 0, { material: scafMat })); }
      lv.push({ y, parts });
    }
    g.visible = false; return { g, lv, H, n, x };
  });

  // ---------------- cable crane: pylons on both rims, two main cables, two trolleys ----------------
  const XP = 457.5, PH = 120, SAG = 62;
  const pylonMat = kit.mat(P.crane ?? 0xf2b632);
  const pylons = [-1, 1].map(s => {
    const x = s * XP, yb = Math.min(height(x, -14), height(x, 14), height(x, 0)) - 1, g = new THREE.Group(); g.position.set(x, yb, 0); scene.add(g);
    const top = PH;
    for (const z of [-1, 1]) beam(g, [0, 0, z * 16], [0, top, z * 5], 2.6, pylonMat);
    for (let h = 18; h < top - 8; h += 20) { const zz = 16 - 11 * h / top; beam(g, [0, h, -zz], [0, h, zz], 1.2, pylonMat); beam(g, [0, h, -zz], [0, h + 20, zz - 11 * 20 / top], 0.8, pylonMat); }
    kit.box(g, [6, 4, 14], 0x5b6066, [0, top, 0], { center: true });
    g.visible = false; g.userData.top = yb + top; return { g, s, yb };
  });
  const YP = Math.min(pylons[0].g.userData.top, pylons[1].g.userData.top);
  const yCab = x => YP - SAG * (1 - (x / XP) ** 2);
  const cableMat = kit.mat(0x2d3238), NC = 24;
  const cables = [-4, 4].map(z => { const parts = []; for (let k = 0; k < NC; k++) { const xa = -XP + 2 * XP * k / NC, xb = -XP + 2 * XP * (k + 1) / NC; parts.push(beam(scene, [xa, yCab(xa), z], [xb, yCab(xb), z], 0.6, cableMat)); } parts.forEach(p => (p.visible = false)); return parts; });
  const backs = []; for (const s of [-1, 1]) for (const z of [-4, 4]) { const xa = s * XP, xb = s * (XP + 110); const m = beam(scene, [xa, YP, z], [xb, height(xb, z * 3) + 1, z * 3], 0.6, cableMat); m.visible = false; backs.push(m); }
  const trolleyMat = kit.mat(0xe8402f);
  const trolleys = [-1, 1].map(s => { const g = new THREE.Group(); scene.add(g); kit.box(g, [8, 3, 11], 0, [0, -1.5, 0], { material: trolleyMat, center: true }); for (const z of [-4, 4]) kit.box(g, [3, 1.6, 1.6], 0x2d3238, [0, 0.3, z], { center: true }); g.visible = false; return { g, s }; });
  const hoists = [-1, 1].map(() => { const m = beam(scene, [0, 0, 0], [0, -1, 0], 0.35, cableMat); m.visible = false; return m; });

  // stay masts at the springings + stay cables
  const XM = XS + 30, MT = 24, mastMat = kit.mat(0x9aa3ab, { metalness: 0.4, roughness: 0.5 });
  const masts = [-1, 1].map(s => { const x = s * XM, yb = Math.min(height(x, -8), height(x, 8)) - 1, g = new THREE.Group(); g.position.set(x, yb, 0); scene.add(g); const H = MT - yb;
    for (const z of [-7, 7]) kit.box(g, [3.5, H, 3.5], 0, [0, 0, z], { material: mastMat });
    for (let y = 20; y < H; y += 24) kit.box(g, [2.4, 1.4, 14], 0, [0, y, 0], { material: mastMat });
    kit.box(g, [6, 4, 18], 0xe8402f, [0, H - 3, 0]); g.visible = false; return { g, s, H }; });
  const stayMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.25 });
  const stays = [];
  for (const s of [-1, 1]) for (let i = 1; i < NSEG; i += 2) for (const r of [-1, 1]) {
    const x = s * (XS - (i + 1) * L), A = [s * XM, MT - 2 - i * 0.6, r * 7], B = [x, yT(x) + 1, r * RZ(x)];
    const m = beam(scene, A, B, 0.55, stayMat); m.visible = false; stays.push({ m, s, i, A, B, len: m.userData.len });
  }
  const mastBacks = []; for (const s of [-1, 1]) for (const r of [-1, 1]) { const xb = s * (XM + 90); const m = beam(scene, [s * XM, MT - 2, r * 7], [xb, height(xb, r * 25) + 1, r * 25], 0.55, stayMat); m.visible = false; mastBacks.push(m); }

  // site trucks + crews on the rims
  const truckBody = (color) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [2.4, 2.6, 2.4], color, [4.0, 0.5, 0]); kit.box(g, [7.6, 2.9, 2.5], 0xeeeae2, [-1.2, 0.6, 0]); for (const dx of [-3.8, -2.6, 4.0]) for (const dz of [1.15, -1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w); } return g; };
  const siteTrucks = []; for (let n = 0; n < 4; n++) { const g = truckBody([0xf2c14e, 0xe86a5c, 0x4f8fd6, 0x6cc3a0][n]); g.visible = false; siteTrucks.push({ g, s: n < 2 ? -1 : 1, x0: n * 60 }); }
  const rimCrew = []; for (let k = 0; k < 10; k++) { const s = k < 5 ? -1 : 1, x = s * (XP - 18 - (k % 5) * 4), z = 20 + (k % 3) * 3; rimCrew.push(kit.person(scene, [x, height(x, z), z], 1.6)); }
  rimCrew.forEach(p => (p.visible = false));
  const segCrew = []; for (let k = 0; k < 6; k++) { const p = kit.person(scene, [0, 0, 0], 1.4); p.visible = false; segCrew.push(p); }

  // wind streaks (S12-S14)
  const NW = 90, windMat = new THREE.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: 0.75, fog: false });
  const wind = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 34), windMat, NW); scene.add(wind); wind.visible = false;
  const wr = rng(21), windP = []; for (let n = 0; n < NW; n++) windP.push({ x: -250 + wr() * 500, y: -170 + wr() * 190, z0: wr() * 900, v: 150 + wr() * 70 });
  const WM = new THREE.Matrix4();

  // ---------------- superstructure (S16+) ----------------
  const deckMat = kit.mat(0xe3ddd0, { metalness: 0.2, roughness: 0.6 }), colMat = kit.mat(0xc9c3b6, { metalness: 0.3, roughness: 0.55 });
  const cols = [];
  for (const x of [-195, -156, -117, -78, -39, 39, 78, 117, 156, 195]) for (const r of [-1, 1]) {
    const m = beam(scene, [x, yT(x) + 1, r * RZ(x)], [x, DY - 4.5, r * 5.5], 1.8, colMat); m.visible = false; cols.push({ m, A: [x, yT(x) + 1, r * RZ(x)], B: [x, DY - 4.5, r * 5.5], d: Math.abs(x) / 200 });
  }
  const apX = []; for (const a of [XS, 275, 318, 361, 404, 447, 490, 533, 576, 619]) for (const s of [-1, 1]) apX.push(s * a);
  apX.forEach(x => { const yb = Math.min(height(x, -6), height(x, 6), height(x, 0)) - 2, h = (DY - 4.5) - yb; if (h < 1) return;
    const m = kit.box(scene, [7, 1, 11], 0, [x, yb, 0], { material: Math.abs(x) <= XS + 1 ? colMat : pierMat }); m.scale.y = h; m.position.y = yb + h / 2; m.visible = false; cols.push({ m, h, yb, d: 1 + (Math.abs(x) - XS) / 200, box: true }); });
  const deckGeo = new THREE.BoxGeometry(1, 1, 1); deckGeo.translate(0.5, 0, 0);
  const deckParts = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * XE, 0, 0); g.scale.x = -s; scene.add(g);
    const slab = new THREE.Mesh(deckGeo, deckMat); slab.scale.set(XE, 4.5, 13); slab.position.y = DY - 2.25; slab.castShadow = slab.receiveShadow = true; g.add(slab);
    const bed = new THREE.Mesh(deckGeo, kit.mat(0x7a756c)); bed.scale.set(XE, 0.2, 5); bed.position.y = DY + 0.05; g.add(bed);
    for (const z of [-6.3, 6.3]) { const p = new THREE.Mesh(deckGeo, kit.mat(0x9aa3ab)); p.scale.set(XE, 1.2, 0.3); p.position.set(0, DY + 0.6, z); p.castShadow = true; g.add(p); }
    for (const z of [-6.3, 6.3]) for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(deckGeo, kit.mat(0x7f8890)); st.scale.set(0.3, 1.1, 0.3); st.position.set(k / 6, DY + 0.55, z); }
    g.visible = false; deckParts.push(g);
  }
  const theTrain = train(kit, scene, 6); theTrain.visible = false;

  // Gus (gag) + tape
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const tapeCase = new THREE.Group(); scene.add(tapeCase); tapeCase.visible = false;
  kit.box(tapeCase, [1.6, 1.6, 0.9], 0xffc21a, [0, 0, 0], { center: true }); kit.box(tapeCase, [0.6, 0.6, 1.0], 0x222222, [0, 0, 0], { center: true });
  const tapeMat = kit.mat(0xffd21a, { emissive: 0xffb000, emissiveIntensity: 0.35 });
  const tape = beam(scene, [0, 0, 0], [0, -1, 0], 0.5, tapeMat, 0.08); tape.visible = false;
  const tapeTip = kit.box(scene, [0.8, 0.5, 0.5], 0x3a3f44, [0, 0, 0], { center: true }); tapeTip.visible = false;
  const bubTape = kit.bubble(scene, 'Need more tape!', [0, 0, 0], 2.4); bubTape.visible = false;
  // Gus (ending)
  const gusF = kit.pigeon(scene, 1.1); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;

  // HUD labels
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('359 m', w359 - 0.1, T0(2), 0.95, 0.2);
  hud('QUAKE ZONE', wQuake - 0.2, T0(5), 0.95, 0.14, { color: '#ffd84a' });
  hud('467 m', w467 - 0.1, T0(6), 0.95, 0.2);
  hud('2021', w2021 - 0.1, T0(12), 0.95, 0.2);
  hud('260 km/h', w260 - 0.1, T0(14), 0.95, 0.2);
  hud('CONCRETE INSIDE', wConc - 0.2, T0(15), 0.95, 0.11, { color: '#ffd84a' });
  hud('1,315 m', w1315 - 0.1, T0(17), 0.95, 0.18);
  hud('2025', w2025 - 0.1, T0(19), 0.95, 0.2);
  hud('CHENAB RAIL BRIDGE', T0(19) + 0.5, T0(20), 1.15, 0.11);
  hud('Northern India', T0(19) + 1.1, T0(20), 0.88, 0.085);

  // ---------------- timeline ----------------
  // build schedule: segments per half placed between T0(10) and T0(11)+2.6
  const kB = [[T0(10) + 0.2, 0], [T1(10), 7], [T0(11) + 2.6, NSEG]];
  const nbAt = t => { if (t < kB[0][0]) return 0; for (let i = 1; i < kB.length; i++) if (t < kB[i][0]) return lerp(kB[i - 1][1], kB[i][1], (t - kB[i - 1][0]) / (kB[i][0] - kB[i - 1][0])); return NSEG; };
  const tClose = T0(11) + 2.7;
  const focusSun = (x, z) => { sun.target.position.set(x, -80, z); sun.position.set(x + 220, sun.position.y, z + 260); };
  const GX = -136, GZ0 = 6.3, GZ1 = 13.5;
  const gusAt = t => { // gag Gus position
    const t0 = T0(17), hop = prog(t, t0 + 0.7, 0.6, ease.out), d = t - (t0 + 1.2);
    let y = DY + 0.3, z = lerp(GZ0, GZ1, hop);
    if (hop > 0) y = DY + 0.3 + 1.2 * Math.sin(hop * Math.PI);
    if (d > 0) { const fall = Math.min(1, d / 1.4); y = DY - 30 * ease.inOut(fall); if (d > 1.4) y = DY - 30 + 2.2 * Math.exp(-(d - 1.4) * 3.2) * Math.sin((d - 1.4) * 14); }
    return new THREE.Vector3(GX, y, z);
  };
  let dir = null;
  on(t => {
    focusSun(t >= T0(16) ? -100 : 0, 0);
    setGolden(prog(t, T0(18) + 0.5, 2.5));

    // S0-S1 hook: dimension + crew at the buffer stop
    dim359.visible = t > 1.2 && t < T0(2); if (dim359.visible) kit.growRod(dim359, prog(t, 1.2, 1.2, ease.out));
    lvlLine.visible = t < T0(2);
    hookCrew.forEach((p, n) => { p.visible = t < T0(3); p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.25; p.rotation.y = Math.sin(t * 2 + n) * 0.6; });
    tower.visible = t >= T0(1) && t < T0(2); if (tower.visible) tower.scale.set(1, Math.max(0.01, prog(t, T0(1) + 0.05, 1.1, ease.out)), 1);

    // S2-S4 piers grow, wobble, sink
    piers.forEach(p => {
      const ta = T0(2) + 0.2 + p.n * 0.2, k = prog(t, ta, 1.0, ease.out);
      p.g.visible = t >= ta && t < T0(5) + 0.9; if (!p.g.visible) return;
      const hh = Math.max(0.01, p.h * k); p.m.scale.y = hh; p.m.position.y = hh / 2; p.cap.position.y = hh - 3; p.cap.visible = k > 0.95;
      const wob = t >= T0(4) ? Math.sin(t * 7 + p.n) * 0.03 * prog(t, T0(4) + 0.3, 1.0) : 0;
      p.g.rotation.z = wob; p.g.rotation.x = wob * 0.6;
      p.g.position.y = p.g.userData.y0 - (t >= T0(5) ? 380 * prog(t, T0(5), 0.9, ease.in) : 0);
    });
    boulders.forEach(b => { const tt = t - (T0(4) + 0.6 + b.d); b.m.visible = t >= T0(4) && t < T0(5) && tt > 0; if (!b.m.visible) return; const x = b.x0 + tt * 22 + tt * tt * 10; b.m.position.set(x, height(x, b.z) + 3.4 + Math.abs(Math.sin(tt * 6)) * 3, b.z); b.m.rotation.set(tt * 4, tt * 3, 0); });
    splash.forEach(s => { s.m.visible = t >= T0(3) && t < T0(5); if (!s.m.visible) return; const ph = ((t * 1.6 + s.ph) % 1); s.m.position.set(Math.cos(s.a + t) * s.r, FLOOR + 1 + ph * 7 * (1 - ph) * 2.2, Math.sin(s.a + t) * s.r); s.m.scale.setScalar(1 - ph * 0.7); });

    // S5 ghost arch (+S7)
    const gOn = (t >= T0(5) && t < T0(6)) || (t >= T0(7) && t < T0(8));
    const gk = t < T0(6) ? prog(t, T0(5) + 0.5, 1.8, ease.out) : 1;
    ghosts.forEach(g => (g.c.visible = gOn && (1 - g.xm / XS) < gk + 0.02));
    ghostMat.opacity = t >= T0(7) ? 0.8 * (1 - prog(t, T1(7) - 0.6, 0.6)) : 0.8;
    const d467 = t >= T0(5) + 1.2 && t < T0(6); dim467.visible = d467; if (d467) kit.growRod(dim467, prog(t, T0(5) + 1.2, 1.0, ease.out)); ends467.forEach(e => (e.visible = d467));

    // S6 failing half
    failG.visible = t >= T0(6) && t < T0(7);
    if (failG.visible) {
      const nb = prog(t, T0(6) + 0.05, 1.0, ease.linear) * 10, sag = prog(t, T0(6) + 1.1, 0.9, ease.in);
      failG.rotation.z = -0.7 * sag;
      failSegs.forEach(f => { f.c.visible = nb > f.i; const tt = t - (T0(6) + 1.8 + (9 - f.i) * 0.05); f.c.position.copy(f.p0); f.c.rotation.set(0, 0, 0); if (tt > 0) { f.c.position.y -= 60 * tt * tt; f.c.position.x += tt * 6; f.c.rotation.z = tt * (f.i % 2 ? 1.4 : -1.1); } });
    }
    // S7 scaffold rises from the river and buckles
    scaf.forEach(sc => {
      sc.g.visible = t >= T0(7) && t < T0(8); if (!sc.g.visible) return;
      const k = prog(t, T0(7) + 0.1 + sc.n * 0.2, 1.3, ease.out);
      sc.lv.forEach(l => l.parts.forEach(m => (m.visible = l.y < sc.H * k)));
      const tt = Math.max(0, t - (T0(7) + 1.5 + sc.n * 0.15));
      sc.g.rotation.z = (sc.n ? 1 : -1) * Math.min(1.3, 0.8 * tt * tt + (tt > 0 ? Math.sin(t * 22) * 0.01 : 0));
    });

    // S8-S15 cable crane
    const craneOn = t >= T0(8) && t < T0(17);
    pylons.forEach(p => { p.g.visible = craneOn; if (craneOn) p.g.scale.y = Math.max(0.01, prog(t, T0(8) + 0.05 + (p.s > 0 ? 0.15 : 0), 0.6, ease.back) * (1 - prog(t, T0(16) + 0.3, 0.8, ease.in))); });
    const zip = prog(t, T0(9) + 0.3, 1.8, ease.inOut), cabOff = prog(t, T0(15) + 0.1, 0.8, ease.in);
    cables.forEach(parts => parts.forEach((m, k) => (m.visible = t >= T0(9) && t < T0(16) + 0.2 && k / NC < zip && k / NC >= cabOff)));
    backs.forEach(m => (m.visible = t >= T0(9) && t < T0(16) + 0.2));
    // trolleys: S9 run out along the cables; S10-S11 shuttle blocks
    const nb = nbAt(t);
    trolleys.forEach((tr, n) => {
      tr.g.visible = t >= T0(9) + 1.4 && t < T0(15) + 0.4;
      hoists[n].visible = false;
      if (!tr.g.visible) return;
      let x;
      if (t < T0(10)) x = tr.s * lerp(XP - 10, 170, prog(t, T0(9) + 1.4, 2.4, ease.inOut));
      else if (nb < NSEG) { const i = Math.floor(nb), f = nb - i, xt = tr.s * (XS - (i + 0.5) * L); x = xt;
        const C = segs.find(s => s.s === tr.s && s.i === i).C, yTop = yCab(x) - 3, drop = ease.inOut(clamp(f / 0.85));
        hoists[n].visible = true; setBeam(hoists[n], [x, yTop, 0], [x, lerp(yTop - 6, C.y + 8, drop), 0]); }
      else x = tr.s * lerp(XG + 2, 60, prog(t, T0(11) + 2.7, 1.5));
      tr.g.position.set(x, yCab(x) - 0.5, 0);
    });
    segs.forEach(sg => {
      sg.g.visible = t >= T0(10) && nb > sg.i;
      if (!sg.g.visible) return;
      const f = nb - sg.i, drop = ease.inOut(clamp(f / 0.85)), yTop = yCab(sg.C.x) - 3;
      sg.g.position.set(sg.C.x, lerp(yTop - 14, sg.C.y, drop), 0);
      // S12 sway in the wind, steady after the fix
      if (t >= T0(12) && t < T0(13) + 0.3) sg.g.position.z = Math.sin(t * 11) * 0.9 * (1 - (sg.C.x / XS) ** 2);
      else sg.g.position.z = 0;
      // S14 concrete fill sweep (springing -> crown)
      const fk = prog(t, T0(14) + 1.2 + (sg.i / NSEG) * 2.4, 0.5);
      sg.cm.color.copy(steelC).lerp(concC, fk); sg.cm.emissiveIntensity = fk > 0 && fk < 1 ? 0.8 * Math.sin(fk * Math.PI) : 0;
    });
    closer.visible = t >= tClose;
    if (closer.visible) { closer.scale.set(1, Math.max(0.05, prog(t, tClose, 0.5, ease.back)), 1); closerMat.emissiveIntensity = 1.1 * (1 - prog(t, tClose + 0.2, 1.4)); const fk = prog(t, T0(14) + 3.7, 0.5); closerMat.color.copy(steelC).lerp(concC, fk); }
    segCrew.forEach((p, n) => { const side = n % 2 ? 1 : -1, i = Math.max(0, Math.min(NSEG - 1, Math.floor(nb) - 1)); p.visible = t >= T0(10) && t < T0(12) && nb >= 1; if (!p.visible) return; const x = side * (XS - (i + 0.3 + (n >> 1) * 0.2) * L); p.position.set(x, yT(x) + 1.2, (n >> 1) - 1); p.position.y += Math.abs(Math.sin(t * 6 + n)) * 0.3; });
    masts.forEach(m => { m.g.visible = t >= T0(9) && t < T0(16); if (m.g.visible) m.g.scale.y = Math.max(0.01, prog(t, T0(9) + 0.1, 0.6, ease.back) * (1 - prog(t, T0(15) + 0.4, 0.6, ease.in))); });
    mastBacks.forEach(m => (m.visible = t >= T0(9) + 0.6 && t < T0(15) + 0.3));
    stays.forEach(st => {
      const k = t >= T0(10) ? clamp((nb - st.i - 0.8) / 0.5) : 0, off = T0(15) + 0.05 + (st.i / NSEG) * 0.5;
      const kk = k * (1 - prog(t, off, 0.35, ease.in));
      st.m.visible = kk > 0.001; if (st.m.visible) st.m.scale.y = st.len * kk;
    });
    rimCrew.forEach((p, n) => { p.visible = t >= T0(8) && t < T0(17); p.position.y = height(p.position.x, p.position.z) + Math.abs(Math.sin(t * 4 + n)) * 0.3; });
    siteTrucks.forEach(tr => { tr.g.visible = t >= T0(8) && t < T0(17); if (!tr.g.visible) return; const xx = tr.s * (XP + 30 + ((tr.x0 + t * 16) % 200)); tr.g.position.set(xx, height(xx, 30) - 0.2, 30); tr.g.rotation.y = tr.s < 0 ? Math.PI : 0; });

    // S12-S14 wind streaks
    wind.visible = t >= T0(12) && t < T0(15);
    if (wind.visible) { windP.forEach((w, n) => { const z = -450 + ((w.z0 + w.v * t) % 900); WM.makeTranslation(w.x, w.y, z); wind.setMatrixAt(n, WM); }); wind.instanceMatrix.needsUpdate = true; }

    // S16 piers + deck slide in from both rims
    buffer.visible = t < T0(16);
    cols.forEach(c => { const ta = T0(16) + 0.2 + c.d * 0.9; c.m.visible = t >= ta; if (!c.m.visible) return; const k = Math.max(0.01, prog(t, ta, 0.7, ease.out));
      if (c.box) { const hh = c.h * k; c.m.scale.y = hh; c.m.position.y = c.yb + hh / 2; } else c.m.scale.y = c.m.userData.len * k; });
    deckParts.forEach(g => { g.visible = t >= T0(16) + 1.2; if (g.visible) g.scale.x = -Math.sign(g.position.x) * Math.max(0.01, prog(t, T0(16) + 1.2, 3.0, ease.inOut)); });
    deckRails.forEach(m => (m.visible = t >= T0(16) + 4.3));

    // S17 Gus + tape measure
    const gOn2 = t >= T0(17) && t < T0(18);
    gus.visible = tapeCase.visible = gOn2;
    tape.visible = tapeTip.visible = false;
    if (gOn2) {
      const g = gusAt(t), t0 = T0(17), d = t - (t0 + 1.2);
      gus.position.copy(g); gus.position.y -= 0.0;
      const flying = t >= t0 + 0.7;
      gus.rotation.set(0, flying ? -Math.PI / 2 + 0.5 : 0.6 + Math.sin(t * 3) * 0.2, 0);
      if (flying) { gusWings.forEach(w => w.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else { gus.userData.flap(t, false); gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); }); }
      tapeCase.position.set(GX + 1.4, DY + 1.4, 6.6); tapeCase.rotation.z = flying ? t * 8 * (d < 1.4 ? 1 : 0) : 0;
      if (t >= t0 + 0.4) {
        const beakP = g.clone().add(new THREE.Vector3(0, 2.6, 0));
        tape.visible = tapeTip.visible = true; setBeam(tape, [GX + 1.4, DY + 1.2, 6.8], beakP.toArray()); tapeTip.position.copy(beakP);
      }
    }
    vis(bubTape, t, wRuns + 0.2, T0(18)); if (bubTape.visible) { const g = gusAt(t); bubTape.position.set(g.x + 1.6, g.y + 4.2, g.z + 0.5); pop(bubTape, t, wRuns + 0.2); }

    // S18+ train crossing
    theTrain.visible = t >= T0(18) - 0.2;
    if (theTrain.visible) { const x = -380 + (t - T0(18)) * 56; theTrain.position.set(x, 0.45, 0); }

    // camera (for HUD + ending Gus)
    if (dir) dir.apply(t);
    // S20 Gus on the parapet, turned ~64° from the camera
    gusF.visible = t >= T0(20) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(20) - 0.05, 0.45, ease.out);
      gusF.position.set(EX, DY + 1.2 + lerp(2.5, 0, k), EZ);
      const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
      gusF.rotation.set(0, face + 1.12, 0);
      if (k < 0.97) { wingsF.forEach(w => w.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
    }
    bubNext.visible = false;
    if (t >= T0(20) + 0.35) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(cr, 0.75).add(new THREE.Vector3(0, 0.35, 0)); kit.popScale(bubNext, prog(t, T0(20) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });
  const EX = -60, EZ = 6.3;
  // ending: a few swifts darting across the gorge behind Gus
  const swifts = [];
  for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); const m = kit.mat(0x3a3f48);
    for (const s of [-1, 1]) { const w = kit.box(g, [0.5, 0.06, 1.1], 0, [0, 0, s * 0.5], { material: m, center: true }); w.rotation.y = s * 0.5; }
    kit.box(g, [0.7, 0.22, 0.22], 0, [0, 0, 0], { material: m, center: true }); g.visible = false; swifts.push({ g, n }); }
  on(t => swifts.forEach(({ g, n }) => { g.visible = t >= T0(20) - 0.1; if (!g.visible) return;
    const tt = t - T0(20) + n * 0.55, ph = (tt / 2.6) % 1, x = EX - 40 + 80 * ph + n * 3, z = EZ + 10 + (n % 4) * 5, y = DY + 6 + (n % 3) * 2 + Math.sin(tt * 3 + n) * 1.0;
    g.position.set(x, y, z); g.scale.setScalar(2.2); g.rotation.y = 0; g.rotation.x = Math.sin(tt * 18 + n) * 0.4; }));

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  // S0 hook: skim the track to the cliff edge, then dive down the gorge wall
  dir.follow(0, (t, u) => {
    if (t < 1.5) { const k = t / 1.5, x = lerp(-XE - 160, -XE - 10, k); return { pos: [x, Math.max(3.0 + 1.5 * k, height(x, 2.5) + 3.2), 2.5], look: [x + 60, -1 - 12 * k, 0] }; }
    const k = ease.out(clamp((t - 1.5) / (T0(1) - 1.5))), x = lerp(-XE - 10, -150, k), a = Math.abs(x);
    return { pos: [x, Math.max(height(x, 12), lerp(6, FLOOR + 150, k)) + lerp(10, 26, k), lerp(2.5, 14, k)], look: [lerp(x + 120, 0, k), lerp(-40, -220, k), 0] };
  });
  dir.add({ t0: T0(1), from: { pos: [-40, -230, 320], look: [30, -150, 20] }, to: { pos: [-120, -180, 210], look: [40, -140, 40] }, push: 0, drift: 0.35 })
    .add({ t0: T0(2), from: { pos: [-150, 40, 360], look: [0, -170, 0] }, to: { pos: [-80, 0, 300], look: [0, -190, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(3), from: { pos: [xc(80) + 4, FLOOR + 26, 80], look: [0, FLOOR + 30, 0] }, to: { pos: [xc(48) + 3, FLOOR + 30, 48], look: [-20, FLOOR + 60, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(5), from: { pos: [xc(600) + 40, -230, 600], look: [0, -90, 0] }, to: { pos: [xc(420) - 30, -165, 420], look: [0, -70, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(6), from: { pos: [-110, -60, 130], look: [-150, -110, 0] }, to: { pos: [-60, -110, 110], look: [-150, -140, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(7), from: { pos: [xc(160) + 30, FLOOR + 40, 160], look: [0, -200, 0] }, to: { pos: [xc(110) + 20, -230, 110], look: [0, -230, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [-330, -40, 160], look: [-XP, 60, 0] }, to: { pos: [-390, 10, 110], look: [-XP, 90, 0] }, push: 0, drift: 0.25 })
    .add({ t0: T0(9), orbit: { center: [-XP, pylons[0].yb + 40, 0], radius: 72, radius2: 55, height: 0, height2: 6, a0: 1.25, a1: -0.25, lookY: 30 }, push: 0, drift: 0 });
  // S10 follow the west trolley block down onto the arch tip
  dir.follow(T0(10), (t, u) => { const i = Math.min(NSEG - 1, Math.floor(nbAt(t))), x = -(XS - (i + 0.5) * L), y = yI(x); return { pos: [x + 40 - 10 * u, y + 26, 70 - 12 * u], look: [x - 5, y + 10, 0] }; });
  dir.add({ t0: T0(11), orbit: { center: [0, -30, 0], radius: 120, radius2: 80, height: 30, height2: 18, a0: 0.9, a1: 0.2, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(12), from: { pos: [-60, -40, 150], look: [-40, -60, 0] }, to: { pos: [-20, -50, 110], look: [-20, -55, 0] }, push: 0, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [-150, -60, 34], look: [-110, -75, 0] }, to: { pos: [-95, -45, 30], look: [-50, -45, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(15), from: { pos: [-280, 40, 120], look: [-150, -40, 0] }, to: { pos: [-180, 10, 140], look: [-40, -30, 0] }, push: 0, drift: 0.1, ease: ease.inOut });
  // S17 gag: close on Gus, then ride down beside him
  dir.follow(T0(17), (t, u) => { const g = gusAt(t); return { pos: [g.x + 7 + 2 * u, g.y + 2.5, g.z + 9 + 3 * u], look: [g.x, g.y - 2.5 - 2 * u, g.z] }; });
  // S18 alongside the train
  dir.follow(T0(18), (t, u) => { const x = theTrain.position.x; return { pos: [x - 30 + 40 * u, 10 - 4 * u, 40], look: [x + 20, -6, 0] }; });
  dir.add({ t0: T0(19), from: { pos: [170, -200, 520], look: [0, -100, 0] }, to: { pos: [10, -130, 350], look: [0, -80, 0] }, push: 0, drift: 0.2 });
  // S20 ending: arc alongside Gus at constant distance
  dir.follow(T0(20), (t, u) => { const a = Math.PI + lerp(1.0, -0.8, u), r = lerp(6.1, 5.8, u), gx = EX, gy = DY + 1.2, gz = EZ;
    return { pos: [gx + Math.sin(a) * r, gy + 1.0, gz + Math.cos(a) * r], look: [gx, gy + 2.45, gz] }; });
  dir.punch([w359, T0(3), wQuake, w467, T0(6), T0(8), w2021, w260, T0(13), wConc, T0(15), w1315, wRuns, w2025, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: T0(5) + 0.3, type: 'thud' }, { t: T0(6) + 1.9, type: 'thud' }, { t: T0(7) + 1.6, type: 'thud' }, { t: T0(17) + 2.6, type: 'thud' });
  sfx.push({ t: tClose, type: 'ding' }, { t: T0(8) + 0.1, type: 'ding' }, { t: wRuns + 0.2, type: 'pop' }, { t: T0(20) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity: never inside terrain, trees, arch, deck, pylons ----------------
  {
    const bad = [];
    for (let t = 0; t < timing.duration; t += 0.1) {
      dir.apply(t); const c = camera.position, h = height(c.x, c.z); let why = '';
      if (c.y < h + 3) why = 'terrain';
      for (let i = -1; i <= 1 && !why; i++) for (let j = -1; j <= 1 && !why; j++) for (const tr of TG.get((Math.floor(c.x / 12) + i) + ',' + (Math.floor(c.z / 12) + j)) || []) {
        if (Math.hypot(c.x - tr[0], c.z - tr[2]) < 1.3 * tr[3] + 1.5 && c.y < tr[1] + TREE_TOP * tr[3] + 2) { why = 'tree'; break; }
      }
      if (!why && t >= T0(10) && Math.abs(c.x) < XS + 2 && Math.abs(c.z) < RZ(c.x) + 3 && c.y > yI(c.x) - 3 && c.y < yT(c.x) + 3) why = 'arch';
      if (!why && t >= T0(16) + 1.2 && Math.abs(c.x) < XE && Math.abs(c.z) < 8 && c.y > -6 && c.y < 2) why = 'deck';
      if (!why && t >= T0(8) && t < T0(17) && Math.abs(Math.abs(c.x) - XP) < 6 && Math.abs(c.z) < 20 && c.y < YP + 4) why = 'pylon';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('chenab: camera inside geometry at ' + bad.join(' '));
    for (let t = 0.2; t < timing.duration; t += 0.5) { dir.apply(t); const d = new THREE.Vector3(); camera.getWorldDirection(d); const tgt = camera.position.clone().addScaledVector(d, 30); if (!kit.isClear([ground], camera.position.toArray(), tgt.toArray(), 0)) console.error(`chenab: view blocked by terrain within 30 m at ${t.toFixed(1)}`); }
  }
  console.error(`chenab: ${trees.length} trees, ${segs.length} arch segs, ${stays.length} stays`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

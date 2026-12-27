// 56 Leonard Street ("Jenga" tower), Tribeca — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south, 1 unit = 1 m. Leonard Street runs east-west just south of the lot (z 20..30).
import { withFollow, instBoxes, cab, glassTexture, loftTexture, mirrorEnv, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;

  // ---------------- streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;
  const AVES = [[-112, -100], [38, 50], [190, 202]];          // West Broadway, Church St, Broadway
  const STS = [[-132, -122], [20, 30], [160, 170]];           // Worth, Leonard, Franklin-ish
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(-1400, -1400, 1400, 1400, 0.0, WALK);
  for (const [a, b] of AVES) { pl(a, -1400, b, 1400, 0.04, ASPH); pl((a + b) / 2 - 0.15, -1400, (a + b) / 2 + 0.15, 1400, 0.06, 0xf2c14e); }
  for (const [a, b] of STS) { pl(-1400, a, 1400, b, 0.05, ASPH); }
  const dash = [];
  for (const [a, b] of STS) for (let x = -800; x < 800; x += 9) dash.push({ p: [x, 0.07, (a + b) / 2], s: [4, 0.02, 0.22] });
  for (const [x, z] of [[44, 18], [44, 32], [-106, 18], [-106, 32]]) for (let k = 0; k < 6; k++) dash.push({ p: [x - 5 + k * 2, 0.08, z], s: [1.1, 0.02, 2.6] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);

  // ---------------- Tribeca lofts (filler) ----------------
  const ax = [-700, ...AVES.flat(), 700], sz = [-700, ...STS.flat(), 700];
  const rC = rng(1872), lofts = [[], [], []], corn = [], towersF = [];
  const loftMats = ['#c9b9a3', '#b98c73', '#d8d2c4'].map(c => { const m = kit.mat(0xffffff, { unique: true }); m.map = loftTexture(c); m.map.repeat.set(2, 2); return m; });
  const skip = (x0, z0, x1, z1) => x0 < 36 && x1 > -50 && z0 < 20 && z1 > -26;
  for (let i = 0; i < ax.length - 1; i += 2) for (let j = 0; j < sz.length - 1; j += 2) {
    const bx0 = ax[i] + 3, bx1 = ax[i + 1] - 3, bz0 = sz[j] + 6, bz1 = sz[j + 1] - 6;
    const rows = bz1 - bz0 > 60 ? 2 : 1;
    for (let rr = 0; rr < rows; rr++) {
      const z0 = bz0 + (bz1 - bz0) * rr / rows, z1 = bz0 + (bz1 - bz0) * (rr + 1) / rows;
      for (let x = bx0; x < bx1 - 6;) {
        const w = Math.min(bx1 - x, 12 + rC() * 14), cx = x + w / 2, d = Math.min(z1 - z0 - 1, 40), cz = rr ? z1 - d / 2 : z0 + d / 2;
        x += w + 0.6;
        if (skip(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2)) continue;
        const far = Math.hypot(cx, cz) > 260;
        const h = far && rC() < 0.18 ? 60 + rC() * 90 : 14 + rC() * 22;
        (h > 50 ? towersF : lofts[Math.floor(rC() * 3)]).push({ p: [cx, h / 2, cz], s: [w - 0.6, h, d] });
        if (h < 50) corn.push({ p: [cx, h + 0.4, cz], s: [w - 0.2, 0.8, d + 0.4] });
      }
    }
  }
  lofts.forEach((l, n) => instBoxes(scene, loftMats[n], l));
  instBoxes(scene, kit.mat(0xece6da), corn);
  const towerMat = kit.mat(0xffffff, { unique: true, roughness: 0.4 }); towerMat.map = glassTexture(); towerMat.map.repeat.set(4, 12);
  instBoxes(scene, towerMat, towersF);

  // law school (west neighbour, 4 storeys) + an empty strip between
  const LS = [-46, -14, -13.6, 14], LSH = 18;
  const lsMat = kit.mat(0xffffff, { unique: true }); lsMat.map = loftTexture('#b47a62'); lsMat.map.repeat.set(3, 1.5);
  kit.box(scene, [LS[2] - LS[0], LSH, LS[3] - LS[1]], 0, [(LS[0] + LS[2]) / 2, 0, (LS[1] + LS[3]) / 2], { material: lsMat });
  kit.box(scene, [LS[2] - LS[0] + 0.6, 0.8, LS[3] - LS[1] + 0.6], 0xece6da, [(LS[0] + LS[2]) / 2, LSH, (LS[1] + LS[3]) / 2]);
  const lsLabel = kit.label(scene, 'LAW SCHOOL', [-36, LSH + 6, 15], 2.6); lsLabel.visible = false;
  const students = kit.crowd(scene, 16, [-42, -8, -24, 8], LSH + 0.4, 21);
  const walkers = kit.crowd(scene, 70, [-90, 15, 120, 17.4], 0, 33).concat(kit.crowd(scene, 40, [-90, 31, 120, 35], 0, 34));
  const rT = rng(9);
  for (let x = -96; x < 180; x += 11) { if (x > -8 && x < 44) continue; kit.tree(scene, [x + rT() * 2, 0, 18.6], 1.0 + rT() * 0.3); }

  // traffic
  const cars = [];
  for (let n = 0; n < 14; n++) { const g = n % 3 === 2 ? kit.car(scene, [0, 0, 0], P.cars[n % 7]) : cab(kit, scene); cars.push({ g, lane: n % 2 ? 22.8 : 27.2, v: (n % 2 ? 1 : -1) * (9 + (n % 4) * 1.6), x0: n * 47, ax: false }); }
  for (let n = 0; n < 8; n++) { const g = n % 2 ? cab(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[(n + 2) % 7]); cars.push({ g, lane: n % 2 ? 41 : 47, v: (n % 2 ? 1 : -1) * (10 + n), x0: n * 70, ax: true }); }
  on(t => cars.forEach(c => { const s = (((c.x0 + c.v * t) % 600) + 600) % 600 - 300; if (c.ax) { c.g.position.set(c.lane, 0, s); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; } else { c.g.position.set(s, 0, c.lane); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; } }));
  on(t => walkers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const v = (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2); p.position.x = -90 + ((((x0 + 90) + v * t) % 210) + 210) % 210; p.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // construction fence around the empty lot (hook)
  const fence = new THREE.Group(); scene.add(fence);
  for (const [x, z, w, d] of [[0, -14, 32, 0.3], [0, 14, 32, 0.3], [-16, 0, 0.3, 28], [16, 0, 0.3, 28]]) kit.box(fence, [w, 2.6, d], 0x4f8fd6, [x, 0, z]);
  kit.plane(fence, [31, 27], 0xa38b6c, [0, 0.03, 0]);

  // ---------------- the tower ----------------
  const H = 4.2, NF = 57, LOBBY = 6.4;
  const Y = L => (L === 0 ? 0 : LOBBY + (L - 1) * H), HL = L => (L === 0 ? LOBBY : H);
  const TOP = Y(NF - 1) + H;
  const BASE = [-13, -11, 13, 11];
  const rF = rng(56);
  const fin = [];
  const topPlan = { 46: [2, -1, 26, 22], 47: [-3, 3, 24, 24], 48: [4, 4, 25, 20], 49: [-4, -2, 22, 24], 50: [3, -4, 24, 20], 51: [-2, 0, 22, 18],
    52: [4, 5.6, 22, 22], 53: [-4, -2, 20, 20], 54: [3, 2, 20, 18], 55: [-2, -3, 18, 18], 56: [2, 1, 16, 16] };
  let prev = [0, 0];
  for (let L = 0; L < NF; L++) {
    let r;
    if (L === 0) r = [-12, -10, 12, 9];
    else if (L <= 4) r = [-13, -11, 13, 17.3];                  // overhang over the sculpture corner
    else if (L <= 8) r = [-19, -11, 11, 15];                     // reaches west over the law school
    else if (topPlan[L]) { const [dx, dz, w, d] = topPlan[L]; r = [dx - w / 2, dz - d / 2, dx + w / 2, dz + d / 2]; }
    else {
      let dx, dz;
      do { dx = Math.round((rF() - 0.5) * 5 * 2) / 2; dz = Math.round((rF() - 0.5) * 5 * 2) / 2; } while (Math.hypot(dx - prev[0], dz - prev[1]) < 1.5);
      prev = [dx, dz];
      const w = 24 + Math.round(rF() * 4), d = 20 + Math.round(rF() * 4);
      r = [dx - w / 2, dz - d / 2, dx + w / 2, dz + d / 2];
    }
    fin.push(r);
  }
  const naive = L => (L === 0 ? BASE : BASE);
  const lerpR = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  const glassTex = glassTexture(); glassTex.repeat.set(7, 1);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: glassTex, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 1 });
  const glassTopMat = glassMat.clone();
  const slabMat = kit.mat(0xf3f1ec, { unique: true });
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const tower = new THREE.Group(); scene.add(tower);
  const floors = [];
  for (let L = 0; L < NF; L++) {
    const slab = new THREE.Mesh(unit, slabMat), glass = new THREE.Mesh(unit, L >= 38 ? glassTopMat : glassMat);
    slab.castShadow = slab.receiveShadow = glass.castShadow = glass.receiveShadow = true;
    tower.add(slab, glass);
    floors.push({ L, slab, glass });
  }
  // roof parapet
  const roof = kit.box(tower, [1, 1, 1], 0xf3f1ec, [0, 0, 0], { center: true });
  function placeFloor(f, rect, y) {
    const w = rect[2] - rect[0], d = rect[3] - rect[1], cx = (rect[0] + rect[2]) / 2, cz = (rect[1] + rect[3]) / 2;
    const h = HL(f.L);
    f.slab.scale.set(w + 0.7, 0.55, d + 0.7); f.slab.position.set(cx, y + 0.275, cz);
    f.glass.scale.set(w, h - 0.55, d); f.glass.position.set(cx, y + 0.55 + (h - 0.55) / 2, cz);
    f.cur = rect; f.y = y;
  }
  floors.forEach(f => placeFloor(f, fin[f.L], Y(f.L)));

  // interiors for the "same apartment" beat (floors 20 and 21, naive plan, south face)
  const XA = [20, 21], interiors = [];
  XA.forEach(L => {
    const g = new THREE.Group(); g.position.set(0, Y(L) + 0.55, 0); scene.add(g); g.visible = false;
    kit.box(g, [4.2, 0.8, 1.6], 0xe86a5c, [-5, 0, 7.5]); kit.box(g, [4.2, 0.9, 0.5], 0xe86a5c, [-5, 0, 6.7]);   // sofa
    kit.box(g, [2.2, 0.75, 1.3], 0x8a6a4a, [-0.5, 0, 8.5]);                                                    // table
    kit.box(g, [3.2, 0.6, 2.2], 0xf4f1ea, [5, 0, 7.6]); kit.box(g, [3.2, 1.2, 0.3], 0x4f8fd6, [5, 0, 6.5]);   // bed
    kit.tree(g, [-8.8, 0, 9.4], 0.55);
    kit.box(g, [0.3, 2.0, 0.3], 0x3a3f47, [2.3, 0, 9.5]); kit.box(g, [0.9, 0.5, 0.9], 0xffe2a8, [2.3, 2.0, 9.5]); // lamp
    const p = kit.person(g, [-1.5, 0, 9.8], 1.1); p.rotation.y = Math.PI / 2;
    interiors.push({ g, p });
  });
  const sameB = kit.bubble(scene, 'Same as mine?!', [-0.6, Y(21) + 2.3, 10.5], 1.3); sameB.visible = false;
  const sameB2 = kit.bubble(scene, 'Hmm...', [-1.2, Y(20) + 2.3, 10.5], 1.1); sameB2.visible = false;

  // ---- columns (top 19 floors), transfer walls, load path, core ----
  const XF = 38;
  const colPos = (r, i) => { const cx = (r[0] + r[2]) / 2; return [[r[0] + 2.5, r[1] + 2.5], [r[2] - 2.5, r[1] + 2.5], [r[0] + 2.5, r[3] - 2.5], [r[2] - 2.5, r[3] - 2.5], [cx, r[1] + 2.5], [cx, r[3] - 2.5]][i]; };
  const colMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const wallMat = kit.mat(0xb9b3a8, { unique: true });
  const cols = [], walls = [];
  for (let L = XF; L < NF; L++) for (let i = 0; i < 6; i++) {
    const [x, z] = colPos(fin[L], i);
    cols.push(kit.box(scene, [0.9, H - 0.6, 0.9], 0, [x, Y(L) + 0.55, z], { material: colMat }));
    if (L < NF - 1) {            // wall in story L carries the column of L+1 over to the column of L
      const [xa, za] = colPos(fin[L + 1], i), dx = xa - x, dz = za - z, len = Math.hypot(dx, dz);
      if (len < 0.4) continue;
      const w = kit.box(scene, [len + 0.9, H - 0.6, 0.6], 0, [(x + xa) / 2, Y(L) + 0.55, (z + za) / 2], { material: wallMat });
      w.rotation.y = -Math.atan2(dz, dx); w.userData = { L, i, mid: [(x + xa) / 2, Y(L) + H / 2, (z + za) / 2], dir: [dx / len, dz / len] };
      walls.push(w);
    }
  }
  cols.forEach(c => (c.visible = false)); walls.forEach(w => (w.visible = false));
  const pathMat = kit.mat(0xffb020, { unique: true, emissive: 0xffa400, emissiveIntensity: 1.2 });
  const paths = [];
  for (const i of [2, 3]) {
    const pts = [];
    for (let L = NF - 1; L >= XF; L--) { const [x, z] = colPos(fin[L], i); if (L === NF - 1) pts.push([x, Y(L) + H, z]); pts.push([x, Y(L) + 0.55, z]); }
    for (let k = 0; k < pts.length - 1; k++) paths.push(kit.rod(scene, [pts[k][0], pts[k][1], pts[k][2] + 0.5], [pts[k + 1][0], pts[k + 1][1], pts[k + 1][2] + 0.5], 0.32, 0, { material: pathMat }));
  }
  paths.forEach(p => (p.visible = false));
  const core = new THREE.Group(); scene.add(core); core.visible = false;
  const coreMat = kit.mat(0x9da3a8, { unique: true, emissive: 0x5aa0ff, emissiveIntensity: 0 });
  for (const [x, z, w, d] of [[0, -3, 6.8, 0.8], [0, 3, 6.8, 0.8], [-3, 0, 0.8, 6], [3, 0, 0.8, 6]]) kit.box(core, [w, TOP, d], 0, [x, 0, z], { material: coreMat });
  const arrows = walls.filter((w, n) => n % 9 === 4).slice(0, 9).map(w => {
    const a = arrow(kit, scene, 0xe8402f, 4); a.scale.setScalar(1.5); const [dx, dz] = w.userData.dir; a.rotation.y = Math.atan2(-dz, dx); a.visible = false; a.userData = w.userData; return a; });

  // ---- balconies ----
  const LG = 30, LG0 = 27;           // Gus: floor 30 -> drops to floor 27 (south face, centre)
  const balcs = [], byFloor = [];
  const sides = { S: { rot: 0 }, E: { rot: Math.PI / 2 }, N: { rot: Math.PI }, W: { rot: -Math.PI / 2 } };
  const balcPos = (r, side, f) => {
    const cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2, w = r[2] - r[0], d = r[3] - r[1];
    if (side === 'S') return [cx + f * w, r[3]]; if (side === 'N') return [cx + f * w, r[1]];
    if (side === 'E') return [r[2], cz + f * d]; return [r[0], cz + f * d];
  };
  const forced = { [LG]: [['S', 0]], [LG0]: [['S', 0]] };
  const rB = rng(145);
  const conflicts = (L, side, p) => (byFloor[L - 1] || []).some(b => b.side === side && Math.hypot(b.p[0] - p[0], b.p[1] - p[1]) < 6)
    || ((side === 'S') && [LG - 1, LG - 2, LG + 1, LG0 - 1].includes(L) && Math.abs(p[0] - (fin[LG][0] + fin[LG][2]) / 2) < 7);
  for (let L = 5; L < NF; L++) {
    byFloor[L] = [];
    const want = forced[L] ? forced[L].slice() : [];
    const n = forced[L] ? (rB() < 0.7 ? 2 : 1) : 1 + (rB() < 0.6 ? 1 : 0);
    for (let tries = 0; want.length < n && tries < 40; tries++) {
      const side = (forced[L] ? 'ENW' : 'SENW')[Math.floor(rB() * (forced[L] ? 3 : 4))], f = [-0.3, 0, 0.3][Math.floor(rB() * 3)];
      const p = balcPos(fin[L], side, f);
      if (conflicts(L, side, p) || want.some(w => w[0] === side)) continue;
      want.push([side, f]);
    }
    want.forEach(([side, f]) => {
      const p = balcPos(fin[L], side, f), g = new THREE.Group();
      kit.box(g, [5.4, 0.5, 2.6], 0xffffff, [0, -0.15, 1.3]);
      kit.box(g, [5.4, 1.1, 0.1], 0xbfe0f2, [0, 0.35, 2.35], { transparent: true, opacity: 0.6 });
      kit.box(g, [5.5, 0.14, 0.14], 0x3a3f47, [0, 1.45, 2.38]);
      for (const sx of [-2.65, 2.65]) kit.box(g, [0.1, 1.1, 2.4], 0xbfe0f2, [sx, 0.35, 1.2], { transparent: true, opacity: 0.6 });
      let person = null;
      if (rB() < 0.5 && L !== LG && L !== LG0) person = kit.person(g, [(rB() - 0.5) * 3, 0.35, 1.2], 1.05);
      g.position.set(p[0], Y(L) + 0.1, p[1]); g.rotation.y = sides[side].rot; g.visible = false; scene.add(g);
      const b = { L, side, p, g, person }; balcs.push(b); byFloor[L].push(b);
    });
  }
  const gusB = byFloor[LG].find(b => b.side === 'S'), gusB0 = byFloor[LG0].find(b => b.side === 'S');

  // ---------------- pixel diorama (rooms = pixels) ----------------
  const pix = new THREE.Group(); scene.add(pix); pix.visible = false;
  const layers = [], rPx = rng(8);
  const hues = [0xf2c14e, 0x6cc3a0, 0xe86a5c, 0x4f8fd6, 0x9b7fd1, 0xf4a259];
  for (let k = 0; k < 6; k++) {
    const y = 10 + k * 11, cubes = [];
    const set = new Set(), cells = [[2, 2]]; set.add('2,2');
    const target = 11 + Math.floor(rPx() * 5);
    while (cells.length < target) { const [ci, cj] = cells[Math.floor(rPx() * cells.length)]; const [di, dj] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rPx() * 4)]; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni > 5 || nj > 5 || set.has(ni + ',' + nj)) continue; set.add(ni + ',' + nj); cells.push([ni, nj]); }
    const m = kit.mat(hues[k], { unique: true });
    const slab = kit.box(pix, [26, 0.5, 26], 0xf3f1ec, [0, y - 0.5, 0]);
    for (let n = 0; n < 16; n++) {
      const c = kit.box(pix, [5.5, 4.6, 5.5], 0, [0, 0, 0], { material: n % 3 ? m : kit.mat(0xffffff, { unique: false }) , center: true });
      const from = [((n % 4) - 1.5) * 6, y + 2.3, (Math.floor(n / 4) - 1.5) * 6];
      const to = n < cells.length ? [(cells[n][0] - 2.5) * 6, y + 2.3, (cells[n][1] - 2.5) * 6] : null;
      cubes.push({ c, from, to, n });
    }
    layers.push({ cubes, slab, y });
  }
  const lblPix = kit.label(scene, '1 ROOM = 1 PIXEL', [0, 84, 0], 7); lblPix.visible = false;

  // ---------------- Anish Kapoor sculpture ----------------
  const env = mirrorEnv();
  const beanMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, envMap: env, envMapIntensity: 1.2 });
  const bean = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), beanMat); bean.castShadow = true; scene.add(bean); bean.visible = false;
  const BX = 4, BZ = 14.2;
  const plaza = kit.crowd(scene, 14, [-10, 12, 18, 18.5], 0, 77);
  plaza.forEach(p => (p.visible = false));

  // ---------------- Gus + labels ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const gusBub = kit.bubble(scene, "Where'd it go?!", [0, 0, 0], 2.2); gusBub.visible = false;
  const lbl145 = kit.label(scene, '145 HOMES', [0, 16, 0], 6.5); lbl145.visible = false;
  const lbl57 = kit.label(scene, '57 FLOORS', [0, TOP + 16, 0], 20, { depthTest: false }); lbl57.visible = false;
  const r51 = fin[51], r52 = fin[52];
  const cantX = (r52[0] + r52[2]) / 2 - 3;
  const dimRod = kit.rod(scene, [cantX, Y(52) - 1.2, r51[3]], [cantX, Y(52) - 1.2, r52[3]], 0.18, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dimEnds = [kit.box(scene, [0.25, 2.0, 0.25], 0xffffff, [cantX, Y(52) - 2.2, r51[3]]), kit.box(scene, [0.25, 2.0, 0.25], 0xffffff, [cantX, Y(52) - 2.2, r52[3]])];
  const lbl25 = kit.label(scene, '25 FT', [cantX, Y(52) - 4.6, (r51[3] + r52[3]) / 2 + 1], 3.2);
  [dimRod, ...dimEnds, lbl25].forEach(o => (o.visible = false));
  const warnL = [[48, 3], [44, 2], [50, 0]].map(([L, i]) => { const [x, z] = colPos(fin[L], i); const w = kit.label(scene, '!', [x, Y(L) + H + 0.2, z + 1.5], 3, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });
  const lblWalk = kit.label(scene, 'WALKING COLUMNS', [0, Y(52), 18], 4, { depthTest: false }); lblWalk.visible = false;
  const lblCore = kit.label(scene, 'SHEAR-WALL CORE', [0, Y(44), 16], 4.4, { depthTest: false }); lblCore.visible = false;
  const lsDim = kit.rod(scene, [-13, Y(5) - 1.2, 16], [-19, Y(5) - 1.2, 16], 0.16, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const lbl20 = kit.label(scene, '20 FT', [-16, Y(5) - 3.0, 18], 3.0);
  [lsDim, lbl20].forEach(o => (o.visible = false));
  const lbl40 = kit.label(scene, '40 TONS', [BX + 1, 4.9, 19], 1.5, { depthTest: false }); lbl40.visible = false;
  const lbl821 = kit.label(scene, '821 FT', [0, TOP + 12, 0], 16); lbl821.visible = false;
  const title = kit.label(scene, '56 LEONARD', [0, TOP + 40, 0], 34); title.visible = false;
  const sub = kit.label(scene, 'New York · 2017', [0, TOP + 18, 0], 14); sub.visible = false;
  const r56 = fin[56], gTop = [(r56[0] + r56[2]) / 2 + 3, TOP + 0.4, (r56[1] + r56[3]) / 2 + 4];
  const nextB = kit.bubble(scene, 'Next?', [gTop[0] + 1.5, gTop[1] + 2.4, gTop[2] + 0.5], 1.8); nextB.visible = false;

  const yc = L => Y(L) + H / 2;
  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    fence.visible = t < T0(1) + 1.2;
    showPop(lbl145, t, T0(0) + 2.6, T0(1));

    // tower floors: stack (S1) -> naive -> lift apart (S4) -> hidden (S5) -> slide to Jenga (S6)
    const stackT = L => T0(1) + 0.25 + (L / NF) * (D(1) - 1.4);
    const gap = t < T0(5) ? prog(t, T0(4) + 0.1, D(4) + 0.2) : 1 - prog(t, T0(6), D(6) * 0.45);
    const towerOn = t >= T0(1) && !(t >= T0(5) && t < T0(6));
    floors.forEach(f => {
      const L = f.L;
      let vis1 = towerOn && t >= stackT(L);
      const drop = t < T0(2) ? 9 * (1 - prog(t, stackT(L), 0.35, ease.out)) : 0;
      const k = t < T0(6) ? 0 : prog(t, T0(6) + 0.1 + ((NF - 1 - L) / NF) * D(6) * 0.4, 0.8, ease.inOut);
      const rect = lerpR(naive(L), fin[L], k);
      placeFloor(f, rect, Y(L) + drop + gap * L * 1.1);
      f.slab.visible = vis1; f.glass.visible = vis1 && !(XA.includes(L) && t >= T0(3) && t < T0(4));
    });
    roof.visible = towerOn && t >= stackT(NF - 1);
    { const f = floors[NF - 1], r = f.cur; roof.scale.set(r[2] - r[0] + 0.7, 1.2, r[3] - r[1] + 0.7); roof.position.set((r[0] + r[2]) / 2, f.y + H + 0.6, (r[1] + r[3]) / 2); }
    showPop(lbl57, t, T1(1) - 1.0, T0(2));

    // S3 identical apartments
    interiors.forEach((it, n) => { it.g.visible = t >= T0(3) && t < T0(4); it.p.position.x = -1.5 + Math.sin(t * 1.6 + n * 0.0) * 1.2; it.p.rotation.y = Math.PI / 2 + Math.sin(t * 1.6) * 0.6; });
    showPop(sameB, t, T0(3) + 1.2, T0(4)); showPop(sameB2, t, T0(3) + 2.3, T0(4));

    // S5 pixel diorama
    pix.visible = t >= T0(5) && t < T0(6);
    layers.forEach((ly, k) => ly.cubes.forEach(cb => {
      const kk = prog(t, T0(5) + 1.0 + k * 0.35 + cb.n * 0.04, 0.9, ease.inOut);
      if (cb.to) { cb.c.position.set(lerp(cb.from[0], cb.to[0], kk), cb.from[1] + Math.sin(kk * Math.PI) * 3, lerp(cb.from[2], cb.to[2], kk)); kit.popScale(cb.c, 1); }
      else { cb.c.position.set(...cb.from); kit.popScale(cb.c, 1 - kk); }
    }));
    if (pix.visible) layers.forEach((ly, k) => { const s = prog(t, T0(5), 0.6, ease.back); ly.slab.scale.set(s, 1, s); });
    showPop(lblPix, t, T0(5) + 0.4, T0(6));

    // S7 cantilever dimension
    [dimRod, ...dimEnds].forEach(o => (o.visible = t >= T0(7) + 0.5 && t < T0(8)));
    if (dimRod.visible) kit.growRod(dimRod, prog(t, T0(7) + 0.5, 0.7));
    showPop(lbl25, t, at(/^25/, T0(7), T0(7) + 2.2), T0(8));

    // S8-S11 x-ray of the top floors
    const xr = t >= T0(8) && t < T0(12) ? prog(t, T0(8), 0.5) * (1 - prog(t, T0(12) - 0.35, 0.35)) : 0;
    glassTopMat.opacity = 1 - 0.85 * xr; glassTopMat.depthWrite = xr < 0.5;
    cols.forEach(c => (c.visible = xr > 0.3));
    colMat.color.setHex(t < T0(10) + 0.5 ? 0xe8402f : 0xb9b3a8); colMat.emissiveIntensity = t < T0(10) + 0.5 ? 0.3 + 0.4 * Math.abs(Math.sin(t * 6)) : 0;
    warnL.forEach((w, n) => showPop(w, t, T0(8) + 1.0 + n * 0.5, T0(10)));
    walls.forEach((w, n) => { const a = T0(10) + 0.4 + ((NF - 1 - w.userData.L) / (NF - XF)) * 2.2; w.visible = xr > 0.3 && t >= a; if (w.visible) w.scale.y = Math.max(0.01, prog(t, a, 0.4, ease.back)); });
    const per = paths.length / 2;
    paths.forEach((p, n) => { const kk = n % per; kit.growRod(p, xr > 0.3 && t >= T0(10) ? clamp((t - (T0(10) + 1.0 + kk * (D(10) - 2.0) / per)) / ((D(10) - 2.0) / per)) : 0); });
    pathMat.emissiveIntensity = 0.8 + 0.6 * Math.sin(t * 7);
    showPop(lblWalk, t, T0(10) + 0.5, T0(11)); lblWalk.position.y = lerp(yc(53), yc(41), ease.cruise(clamp((t - T0(10)) / D(10))));
    core.visible = t >= T0(11) && t < T0(12); core.scale.y = Math.max(0.01, prog(t, T0(11) + 0.8, 1.6, ease.out));
    coreMat.emissiveIntensity = t > T0(11) + 2.4 ? 0.35 + 0.35 * Math.sin((t - T0(11)) * 6) : 0;
    arrows.forEach((a, n) => { a.visible = t >= T0(11) + 0.2 + n * 0.12 && t < T0(12); const [dx, dz] = a.userData.dir, m = a.userData.mid, s = 2.0 + Math.abs(Math.sin(t * 5 + n)) * 1.6; a.position.set(m[0] + dx * s, m[1], m[2] + dz * s); });
    showPop(lblCore, t, T0(11) + 2.4, T0(12));

    // S13 balconies pop bottom -> top (stay afterwards)
    balcs.forEach(b => { const a = T0(12) + 0.3 + ((b.L - 5) / (NF - 5)) * (D(12) + D(13) * 0.6); b.g.visible = t >= a; if (b.g.visible) kit.popScale(b.g, prog(t, a, 0.35, ease.back)); if (b.person) b.person.rotation.y = Math.sin(t * 1.3 + b.L) * 0.8; });

    // S14 law school
    showPop(lsLabel, t, T0(14) + 0.3, T0(15)); students.forEach((p, n) => { p.visible = t >= T0(13); p.position.y = LSH + 0.4 + Math.abs(Math.sin(t * 7 + n)) * 0.12; p.rotation.y = t * 0.7 + n; });
    lsDim.visible = t >= T0(14) + 0.8 && t < T0(15); if (lsDim.visible) kit.growRod(lsDim, prog(t, T0(14) + 0.8, 0.6));
    showPop(lbl20, t, at(/^20/, T0(14), T0(14) + 2.0), T0(15));

    // S15 Gus drops three floors
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true;
      const a = gusB.p, b = gusB0.p, ya = Y(LG) + 0.45, yb = Y(LG0) + 0.45;
      const u = t - T0(15);
      const walk = prog(u, 0.2, 1.4, ease.inOut), fall = prog(u, 1.9, 1.3, ease.in), settle = u > 3.2;
      const zEdge = a[1] + 2.0;
      let x = a[0], y = ya, z = lerp(a[1] + 0.8, zEdge, walk);
      if (u > 1.7) { y = lerp(ya + Math.sin(clamp((u - 1.7) / 0.3) * Math.PI) * 0.8, yb, fall); z = lerp(zEdge, b[1] + 1.2, fall); x = lerp(a[0], b[0], fall); }
      gus.position.set(x, y, z); gus.rotation.y = -Math.PI / 2 + (u > 1.7 && !settle ? Math.sin(u * 14) * 0.4 : 0);
      gus.rotation.z = u > 1.9 && !settle ? Math.sin(u * 9) * 0.35 : 0;
      gus.userData.flap(t, u > 1.7 && (!settle || u < 3.6));
      gusBub.position.set(x + 0.8, y + 2.2, z + 0.4);
    } else if (t >= T0(18) + 0.4) {
      gOn = true; const k = prog(t, T0(18) + 0.4, 1.8, ease.out);
      gus.position.set(gTop[0] + lerp(-40, 0, k), gTop[1] + lerp(25, 0, k), gTop[2] + lerp(30, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    showPop(gusBub, t, T0(15) + 3.4, T0(16));

    // S16 the bean squeezes in under the corner
    bean.visible = t >= T0(16);
    if (bean.visible) {
      const k = prog(t, T0(16) + 0.4, 2.2, ease.out), sq = t > T0(16) + 1.9 ? Math.exp(-(t - T0(16) - 1.9) * 2.2) * Math.sin((t - T0(16) - 1.9) * 12) : 0;
      bean.position.set(lerp(70, BX, k), 2.9 * (1 - 0.06 * sq), BZ);
      bean.scale.set(7.3 * (1 + 0.06 * sq), 2.9 * (1 - 0.06 * sq), 3.6);
    }
    plaza.forEach((p, n) => { p.visible = t >= T0(16) + 2.0 && t < T0(18); p.rotation.y = Math.sin(t + n) * 1.2; });
    showPop(lbl40, t, at(/^40/, T0(16), T0(16) + 3.6), T0(17));

    // S17-S19
    showPop(lbl821, t, at(/^821/, T0(17), T0(17) + 2.5), T0(18));
    showPop(title, t, T0(18) + 0.6, T0(18) + D(18) * 0.72); showPop(sub, t, T0(18) + 1.1, T0(18) + D(18) * 0.72);
    showPop(nextB, t, T0(19) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
    const gb = gusB.p, gb0 = gusB0.p, gyM = (Y(LG) + Y(LG0)) / 2;
  dir.follow(0, (t, u) => ({ pos: [lerp(150, 30, ease.cruise(u)), lerp(3.2, 12, u * u), lerp(25, 44, u)], look: [lerp(90, 0, ease.cruise(u)), lerp(3, 11, u), lerp(24, 2, u)] }))
    .add({ t0: T0(1), from: { pos: [70, 25, 85], look: [0, 40, 0] }, to: { pos: [150, 130, 190], look: [0, 185, 0] }, push: 0, drift: 0.35 })
    .add({ t0: T0(2), from: { pos: [42, yc(36), 58], look: [0, yc(34), 8] }, to: { pos: [16, yc(35), 26], look: [0, yc(34), 8] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(3), from: { pos: [12, Y(21) + 1.5, 36], look: [0, Y(21), 7] }, to: { pos: [2, Y(21) - 0.5, 22], look: [-1, Y(20) + 3, 7] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [150, 70, 150], look: [0, 100, 0] }, to: { pos: [110, 110, 120], look: [0, 140, 0] }, push: 0.05 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 70, radius2: 52, height: 62, height2: 44, a0: 0.9, a1: -0.6, lookY: 36 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 120, radius2: 82, height: 150, height2: 205, a0: 0.75, a1: -0.7, lookY: 170 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [cantX + 16, Y(52) - 14, r52[3] + 22], look: [cantX, Y(52) - 2, r52[3] - 2] }, to: { pos: [cantX + 8, Y(52) - 9, r52[3] + 12], look: [cantX, Y(52) - 1, r52[3] - 3] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(8), from: { pos: [50, yc(53), 50], look: [0, yc(49), 3] }, to: { pos: [18, yc(46), 24], look: [0, yc(46), 3] }, push: 0.05, drift: 0.45 })
    .add({ t0: T0(10), from: { pos: [24, yc(55) + 4, 34], look: [0, yc(53), 4] }, to: { pos: [26, yc(42), 36], look: [0, yc(41), 4] }, push: 0, drift: 0.2 })
    .add({ t0: T0(11), orbit: { center: [0, Y(38), 0], radius: 58, radius2: 40, height: 30, height2: 14, a0: 0.5, a1: -1.3, lookY: 16 }, push: 0 })
    .follow(T0(12), (t, u) => { const y = lerp(10, Y(50), ease.inOut(u)); return { pos: [24 + 8 * Math.sin(u * 3), y + 4, 34 - 6 * u], look: [0, y + 10, 6] }; })
    .add({ t0: T0(14), from: { pos: [-78, 15, 25], look: [-17, 22, -2] }, to: { pos: [-52, 19, 24], look: [-16, 23, 0] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(15), from: { pos: [gb[0] + 15, Y(LG) + 4, gb[1] + 20], look: [gb[0], Y(LG) + 1, gb[1] + 1] }, to: { pos: [gb[0] + 12, gyM + 1, gb0[1] + 17], look: [gb0[0], Y(LG0) + 2, gb0[1] + 1] }, push: 0.05, drift: 0.2, ease: ease.inOut })
    .add({ t0: T0(16), from: { pos: [32, 3.0, 19.6], look: [8, 3.0, 13] }, to: { pos: [17, 2.6, 19.6], look: [3, 3.2, 13] }, push: 0.04, drift: 0.3 })
    .add({ t0: T0(17), from: { pos: [36, 14, 56], look: [0, 30, 0] }, to: { pos: [110, TOP + 10, 150], look: [0, TOP - 10, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(18), from: { pos: [-190, 80, 220], look: [0, 150, 0] }, to: { pos: [gTop[0] + 9, gTop[1] + 4.5, gTop[2] + 11], look: [gTop[0], gTop[1] + 1.2, gTop[2]] }, ease: ease.inOut, push: 0, drift: 0.35 });
  dir.punch([T0(2), T0(4), T0(9), T0(12), at(/^145/, 0), at(/^57/, T0(1)), at(/^25/, T0(7)), at(/^20/, T0(14)), at(/^40/, T0(16)), at(/^821/, T0(17)), T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 2.6, T1(1) - 1.0, T0(3) + 1.2, T0(5) + 0.4, T0(10) + 0.5, T0(11) + 2.4, T0(14) + 0.3, T0(15) + 3.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9), type: 'ding' }, { t: T0(15) + 3.2, type: 'thud' }, { t: T0(16) + 2.4, type: 'thud' }, { t: T0(11) + 2.4, type: 'ding' });

  console.error(`56-leonard: ${floors.length} floors, ${balcs.length} balconies, ${walls.length} transfer walls`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

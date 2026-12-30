// Palace of Knossos (Crete, Bronze Age): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: hundreds of rooms, several storeys, no fortress wall. A naive solid block is dark inside; a central court is carved
// out and wings wrap it, open on every side; the wings stack up and stay gloomy, so light wells are punched through them;
// rain falls in, stone drains carry it away; tapered clay pipes; a latrine flushed with poured water; red columns wider
// at the top (a trunk flips into one); Gus does a headstand to "fix" them; concrete rebuild; first palace -> rebuilt grander.
import { canvasTex, rnd, storeyTex, stoneTex, pavingTex, groundTex, earthTex, waterTex, seaTex, instBoxes, withFollow, placeHud, headPivot, local, donkey } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i, d) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const CLOTH = [0xf1ead8, 0xb8462e, 0x2f5f9a, 0xd9a441, 0x7a4a8a, 0x3a8a6a, 0xe8e0c8, 0x9a3a2a];
  const col = new THREE.Color(), col2 = new THREE.Color();
  const _o = new THREE.Object3D();

  // sentence indices
  const SN = { hook: 0, block: 1, dark: 2, court: 3, open: 4, stack: 5, wells: 6, light: 7, rain: 8, drains: 9, pipes: 10, latrine: 11, cols: 12, gag: 13, concrete: 14, finale: 15, reveal: 16, follow: 17 };
  const wn = {
    crete: wAt(/^crete/i, 0, 2.1), hundreds: wAt(/^hundreds/i, 0, 2.8), block: wAt(/^block/i, 1, T0(1) + 2), dark: wAt(/^dark/i, 2, T0(2) + 2.2),
    carve: wAt(/^carve/i, 3, T0(3) + 0.9), n50: wAt(/^(50|fifty)/i, 3, T0(3) + 2.3), wings3: wAt(/^wings/i, 3, T0(3) + 3.7),
    outer: wAt(/^outer/i, 4, T0(4) + 1.1), ways: wAt(/^(ways|weighs)/i, 4, T0(4) + 2.2), stack: wAt(/^stack/i, 5, T0(5) + 0.4), gloomy: wAt(/^gloomy/i, 5, T0(5) + 3),
    punch: wAt(/^punch/i, 6, T0(6) + 1.1), wells: wAt(/^wells/i, 6, T0(6) + 1.6), daylight: wAt(/^daylight/i, 7, T0(7)), air: wAt(/^air/i, 7, T0(7) + 2.2),
    trouble: wAt(/^trouble/i, 8, T0(8)), rain: wAt(/^rain/i, 8, T0(8) + 2.2), drains: wAt(/^drains/i, 9, T0(9) + 0.4), away: wAt(/^away/i, 9, T0(9) + 2.6),
    tapered: wAt(/^tapered/i, 10, T0(10) + 1.1), slot: wAt(/^slot/i, 10, T0(10) + 2.4), taper: wAt(/^taper/i, 10, T0(10) + 3.7), flush10: wAt(/^flush/i, 10, T0(10) + 4.8),
    latrine: wAt(/^latrine/i, 11, T0(11) + 1.9), poured: wAt(/^poured/i, 11, T0(11) + 3.1), red: wAt(/^red/i, 12, T0(12) + 1.3), wider: wAt(/^wider/i, 12, T0(12) + 2.2),
    trunks: wAt(/^trunks/i, 12, T0(12) + 4), flipped: wAt(/^flipped/i, 12, T0(12) + 4.3), gusUp: wAt(/^upside/i, 13, T0(13) + 1.7), flips: wAt(/^flips/i, 13, T0(13) + 3.2),
    headstand: wAt(/^headstand/i, 13, T0(13) + 3.8), rebuilt14: wAt(/^rebuilt/i, 14, T0(14) + 1.8), concrete: wAt(/^concrete/i, 14, T0(14) + 2.4), early: wAt(/^early/i, 14, T0(14) + 3.4),
    rose: wAt(/^rose/i, 15, T0(15) + 2.1), n4000: wAt(/^(4|four)/i, 15, T0(15) + 2.7), ago: wAt(/^ago/i, 15, T0(15) + 3.6), rebuilt15: wAt(/^rebuilt/i, 15, T0(15) + 4.8),
  };

  // ---------------- materials ----------------
  const gTex = groundTex(9); gTex.repeat.set(200, 100);
  const groundMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 });
  const pavT = pavingTex(7); pavT.repeat.set(22, 22);
  const pavMat = new THREE.MeshStandardMaterial({ map: pavT, roughness: 0.9 });
  const courtT = pavingTex(17); courtT.repeat.set(6, 12);
  const courtMat = new THREE.MeshStandardMaterial({ map: courtT, color: 0xf4efe4, roughness: 0.85 });
  const storeyMat = new THREE.MeshStandardMaterial({ map: storeyTex(3), roughness: 0.9 });
  const roofMat = kit.mat(0xcbb48e);
  const darkStone = new THREE.MeshStandardMaterial({ map: stoneTex(21, [128, 108, 86], 5), roughness: 1 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex(5), roughness: 0.95 });
  const earthT = earthTex(13); earthT.repeat.set(8, 2);
  const earthMat = new THREE.MeshStandardMaterial({ map: earthT, roughness: 1 });
  const wT = waterTex(2); wT.repeat.set(6, 1);
  const waterMat = new THREE.MeshStandardMaterial({ map: wT, roughness: 0.3, metalness: 0.1 });
  const terraMat = new THREE.MeshStandardMaterial({ color: 0xb8653a, roughness: 0.85, side: THREE.DoubleSide });
  const plasterMat = new THREE.MeshStandardMaterial({ map: storeyTex(33, [232, 220, 192]), roughness: 0.9 });

  // ---------------- land, sea, hills ----------------
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2000), groundMat); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, 500); m.receiveShadow = true; scene.add(m); }
  { const sT = seaTex(4); sT.repeat.set(160, 80); const m = new THREE.Mesh(new THREE.PlaneGeometry(8000, 4000), new THREE.MeshStandardMaterial({ map: sT, roughness: 0.35, metalness: 0.1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.6, -2500); scene.add(m); }
  const hillMats = [0xa3a46c, 0x8f9a62, 0xb0a576].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true }));
  const rH = rng(91);
  for (let n = 0; n < 34; n++) {
    const a = -0.35 + (n / 34) * (Math.PI + 0.7), r = 380 + rH() * 500;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMats[n % 3]); m.scale.set(150 + rH() * 180, 40 + rH() * 90, 120 + rH() * 140);
    m.position.set(Math.cos(a) * r, -12, Math.sin(a) * r - 60); m.rotation.y = rH() * 3; scene.add(m);
  }
  // paths from the four entrances
  const PATHS = [{ ax: 'z', c: -3, from: 42, to: 700 }, { ax: 'z', c: 3, from: -42, to: -480 }, { ax: 'x', c: 3, from: -42, to: -700 }, { ax: 'x', c: 15, from: 42, to: 700 }];
  PATHS.forEach((P, pi) => { if (pi === 0) return; const L = Math.abs(P.to - P.from), mid = (P.to + P.from) / 2;
    const m = kit.box(scene, P.ax === 'z' ? [4.5, 0.06, L] : [L, 0.06, 4.5], 0xcdb98e, P.ax === 'z' ? [P.c, 0, mid] : [mid, 0, P.c]); m.castShadow = false; });
  const nearPath = (x, z, d) => PATHS.some(P => { const along = P.ax === 'z' ? z : x, across = P.ax === 'z' ? x : z;
    return Math.abs(across - P.c) < d && along >= Math.min(P.from, P.to) - 2 && along <= Math.max(P.from, P.to) + 2; });
  // olive groves (instanced) + dry-stone terrace walls along the north path (the hook flies between them)
  const olives = [];
  const rO = rng(17);
  { const segs = []; for (let z = 46; z < 420; z += 3.1) for (const s of [-1, 1]) segs.push({ p: [-3 + s * 2.75, 0.5 + (rO() - 0.5) * 0.1, z], s: [0.7, 1.0 + rO() * 0.3, 3.0], ry: (rO() - 0.5) * 0.04 });
    instBoxes(scene, stoneMat, segs, true); }
  for (let z = 50; z < 420; z += 4.2) for (const s of [-1, 1]) olives.push({ x: -3 + s * (4.4 + rO() * 0.6), z: z + rO() * 1.5, s: 1.3 + rO() * 0.4, r: rO() * 6 });
  { const t = pavingTex(27); t.repeat.set(1.2, 380 / 3.5); const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 380, 1, 76), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(-3, 0.15, 232); m.receiveShadow = true; scene.add(m); }
  kit.box(scene, [4.6, 0.04, 40], 0xcdb98e, [-3, 0, 22]).castShadow = false;
  for (let x = -330; x <= 330; x += 8.5) for (let z = -300; z <= 420; z += 8.5) {
    const px = x + (rO() - 0.5) * 3, pz = z + (rO() - 0.5) * 3;
    if (Math.abs(px) < 62 && Math.abs(pz) < 62) continue;
    if (Math.abs(px + 3) < 11 && pz > 40) continue;
    if (nearPath(px, pz, 5.2)) continue;
    if (rO() < 0.12) continue;
    olives.push({ x: px, z: pz, s: 0.8 + rO() * 0.5, r: rO() * 6 });
  }
  { const tg = new THREE.CylinderGeometry(0.22, 0.32, 1, 6); tg.translate(0, 0.5, 0);
    const tr = new THREE.InstancedMesh(tg, kit.mat(0x6e5d4a), olives.length), c1 = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8c9a6c), olives.length * 2);
    olives.forEach((o, i) => {
      _o.position.set(o.x, 0, o.z); _o.rotation.set(0.12, o.r, 0.08); _o.scale.set(o.s, 1.4 * o.s, o.s); _o.updateMatrix(); tr.setMatrixAt(i, _o.matrix);
      _o.position.set(o.x + 0.4, 1.9 * o.s, o.z); _o.rotation.set(0, o.r, 0); _o.scale.set(1.5 * o.s, 1.0 * o.s, 1.4 * o.s); _o.updateMatrix(); c1.setMatrixAt(2 * i, _o.matrix);
      _o.position.set(o.x - 0.5, 2.3 * o.s, o.z + 0.3); _o.scale.set(1.1 * o.s, 0.9 * o.s, 1.2 * o.s); _o.updateMatrix(); c1.setMatrixAt(2 * i + 1, _o.matrix);
      c1.setColorAt(2 * i, col.set(0x8c9a6c).offsetHSL(0, 0, (o.r - 3) * 0.012)); c1.setColorAt(2 * i + 1, col.set(0x9aa77a).offsetHSL(0, 0, (o.r - 3) * 0.01));
    });
    [tr, c1].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }); c1.instanceColor.needsUpdate = true; }

  // ---------------- the palace: a 14 x 14 grid of 6 m cells, stacked storeys ----------------
  const C = 6, N = 14, OFF = -42, FH = 3.6, MAXS = 5;
  const cx = i => OFF + (i + 0.5) * C;
  const pal = new THREE.Group(); scene.add(pal);
  const corners = new Set(['0,0', '0,1', '1,0', '13,0', '12,0', '13,1', '0,13', '0,12', '1,13', '13,13', '13,12', '12,13', '0,10', '13,4', '4,0', '9,13']);
  const isCourt = (i, j) => i >= 5 && i <= 8 && j >= 3 && j <= 10;
  const isEntr = (i, j) => (j === 7 && i <= 4) || (j === 9 && i >= 9) || (i === 6 && j >= 11) || (i === 7 && j <= 2);
  const LW = [[10, 4], [11, 7], [2, 5], [5, 12]];
  const isLW = (i, j) => LW.some(([a, b]) => a === i && b === j);
  const rP = rng(1900);
  const cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (corners.has(`${i},${j}`)) continue;
    const outer = i === 0 || i === 13 || j === 0 || j === 13;
    let h;
    if (isCourt(i, j) || isEntr(i, j)) h = 0;
    else if (i >= 9) h = 3 + (rP() < 0.35 ? 1 : 0) - (outer ? 1 : 0);
    else if (i <= 4) h = 2 + (i === 4 ? 1 : 0) + (rP() < 0.3 ? 1 : 0) - (outer ? 1 : 0);
    else h = 2 + (rP() < 0.3 ? 1 : 0) - (outer ? 1 : 0);
    if (!(isCourt(i, j) || isEntr(i, j))) h = Math.max(1, h);
    cells.push({ i, j, x: cx(i), z: cx(j), hF: h, court: isCourt(i, j), entr: isEntr(i, j), lw: isLW(i, j), d: Math.hypot(cx(i), cx(j)), dmg: rP() < 0.35, tint: rP() });
  }
  const cellAt = (i, j) => cells.find(c => c.i === i && c.j === j);
  // walls around the light wells: tall enough to make proper shafts
  LW.forEach(([a, b], n) => { for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const c = cellAt(a + di, b + dj); if (c && !c.lw && !c.court && !c.entr) c.hF = Math.max(c.hF, n === 0 ? 4 : 3); } });
  cells.forEach(c => { if (c.lw) c.hF = 0; c.hFirst = c.court || c.entr || c.lw ? 0 : Math.max(1, c.hF - 1); });
  const NC = cells.length;
  const storeyIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), storeyMat, NC * MAXS); storeyIM.castShadow = storeyIM.receiveShadow = true; storeyIM.frustumCulled = false; pal.add(storeyIM);
  const roofIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofMat, NC); roofIM.castShadow = roofIM.receiveShadow = true; roofIM.frustumCulled = false; pal.add(roofIM);
  cells.forEach((c, n) => { for (let k = 0; k < MAXS; k++) storeyIM.setColorAt(n * MAXS + k, col.set(0xffffff).lerp(col2.set(0xf0d2a8), c.tint * 0.8).offsetHSL(0, 0, -k * 0.01)); });
  storeyIM.instanceColor.needsUpdate = true;
  // ground paving under the palace + the court
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(86, 86), pavMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.receiveShadow = true; scene.add(m); }
  const courtM = new THREE.Mesh(new THREE.PlaneGeometry(24, 48), courtMat); courtM.rotation.x = -Math.PI / 2; courtM.position.y = 0.05; courtM.receiveShadow = true; scene.add(courtM);

  // height timeline (storeys) for every cell
  const tRise1 = T0(1) + 0.15, tCarve = wn.carve - 0.1, tEnt = wn.ways - 0.35, tWing = wn.stack - 0.25, tLW = wn.punch - 0.05;
  const tFirst = wn.rose - 0.45, tShake = wn.ago - 0.35, tRebuild = wn.rebuilt15 - 0.25;
  const LWorder = c => LW.findIndex(([a, b]) => a === c.i && b === c.j);
  const cellH = (c, t) => {
    if (t >= T0(SN.finale) && t < T0(SN.reveal)) {
      if (t < tFirst) return 0;
      const st = c.d * 0.008;
      if (t < tShake + 0.7) return c.hFirst * prog(t, tFirst + st, 0.8, ease.out);
      if (t < tRebuild) return c.dmg ? c.hFirst * (1 - prog(t, tShake + 0.55, 0.4, ease.in)) : c.hFirst;
      const k = prog(t, tRebuild + st * 1.5, 1.0, ease.out);
      return lerp(c.dmg ? 0 : c.hFirst, c.hF, k);
    }
    if (t < tRise1) return 0;
    const st = (c.i + c.j) * 0.025;
    let h = 2 * prog(t, tRise1 + st, 1.5, ease.out);
    if (t < tCarve) return h;
    if (c.court) return 2 * (1 - prog(t, tCarve + Math.abs(c.j - 6.5) * 0.06 + Math.abs(c.i - 6.5) * 0.04, 0.9, ease.in));
    if (c.entr) return t < tEnt ? 2 : 2 * (1 - prog(t, tEnt + Math.abs(c.i - 6.5) * 0.03 + Math.abs(c.j - 6.5) * 0.03, 0.6, ease.in));
    const hw = c.lw ? Math.max(c.hF, 4) : c.hF;
    const hc = t < tWing ? 2 : lerp(2, c.lw ? hw : c.hF, prog(t, tWing + c.d * 0.012, 1.3, ease.out));
    if (c.lw && t >= tLW) return hw * (1 - prog(t, tLW + LWorder(c) * 0.28, 0.55, ease.in));
    return c.lw && t >= tWing ? lerp(2, hw, prog(t, tWing + c.d * 0.012, 1.3, ease.out)) : hc;
  };
  // the light-well cells first grow with their wing (as solid rooms), then drop away
  let palKey = '';
  const hNow = new Float32Array(NC);
  const posePalace = t => {
    cells.forEach((c, n) => (hNow[n] = Math.round(cellH(c, t) * 400) / 400));
    const key = hNow.join(',');
    if (key === palKey) return; palKey = key;
    cells.forEach((c, n) => {
      const h = hNow[n];
      for (let k = 0; k < MAXS; k++) {
        const f = clamp(h - k, 0, 1);
        if (f < 0.002) _o.scale.set(0, 0, 0); else _o.scale.set(C, f * FH, C);
        _o.position.set(c.x, k * FH + f * FH / 2, c.z); _o.rotation.set(0, 0, 0); _o.updateMatrix(); storeyIM.setMatrixAt(n * MAXS + k, _o.matrix);
      }
      if (h < 0.01) _o.scale.set(0, 0, 0); else _o.scale.set(C + 0.02, 0.34, C + 0.02);
      _o.position.set(c.x, h * FH + 0.17, c.z); _o.updateMatrix(); roofIM.setMatrixAt(n, _o.matrix);
    });
    storeyIM.instanceMatrix.needsUpdate = true; roofIM.instanceMatrix.needsUpdate = true;
  };

  // porticos with red columns (wider at the top) along the court
  const colGeo = new THREE.CylinderGeometry(0.34, 0.24, 2.7, 14); colGeo.translate(0, 1.35, 0);
  const capGeo = new THREE.CylinderGeometry(0.46, 0.36, 0.3, 14); capGeo.translate(0, 0.15, 0);
  const COLS = [];
  for (let k = 0; k <= 12; k++) COLS.push({ x: -10.4, z: -21 + 3.5 * k, side: 'w', k });
  for (let k = 0; k <= 6; k++) COLS.push({ x: 10.4, z: -3 + 3.5 * k, side: 'e', k });
  const TRUNK_I = COLS.findIndex(c => c.side === 'w' && c.k === 6);   // z = 0
  const shaftIM = new THREE.InstancedMesh(colGeo, kit.mat(0xffffff, { unique: true, roughness: 0.7 }), COLS.length);
  const capIM = new THREE.InstancedMesh(capGeo, kit.mat(0xffffff, { unique: true }), COLS.length);
  const abIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.25, 0.95), kit.mat(0xffffff, { unique: true }), COLS.length);
  const baseIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.42, 0.12, 14), kit.mat(0xd8ccb0), COLS.length);
  [shaftIM, capIM, abIM, baseIM].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; pal.add(m); });
  const porticoRoofs = [kit.box(pal, [3.4, 0.4, 45.6], 0xe6d6b4, [-10.5, 3.55, 0]), kit.box(pal, [3.4, 0.4, 24.6], 0xe6d6b4, [10.5, 3.55, 7.5])];
  porticoRoofs.forEach(m => { m.material = new THREE.MeshStandardMaterial({ map: stoneTex(41, [222, 206, 176], 2), roughness: 0.9 }); });
  const RED = new THREE.Color(0xa8302a), BLACK = new THREE.Color(0x2a2420), GREY = new THREE.Color(0x9a9890);
  let colKey = '';
  const poseCols = (t, vis, shaftCol, capCol, hideTrunk) => {
    const key = [vis.toFixed(3), hideTrunk ? 1 : 0, shaftCol.map(c => c.getHexString()).join(''), capCol.getHexString()].join('|');
    if (key === colKey) return; colKey = key;
    COLS.forEach((c, i) => {
      const s = vis < 0.002 || (hideTrunk && i === TRUNK_I) ? 0 : 1, sy = Math.max(0.001, vis);
      _o.rotation.set(0, 0, 0);
      _o.position.set(c.x, 0.12, c.z); _o.scale.set(s, s * sy, s); _o.updateMatrix(); shaftIM.setMatrixAt(i, _o.matrix);
      _o.position.set(c.x, 0.12 + 2.7 * sy, c.z); _o.scale.set(s, s, s); _o.updateMatrix(); capIM.setMatrixAt(i, _o.matrix);
      _o.position.set(c.x, 0.12 + 2.7 * sy + 0.42, c.z); _o.updateMatrix(); abIM.setMatrixAt(i, _o.matrix);
      _o.position.set(c.x, 0.06, c.z); _o.scale.set(vis > 0.002 ? 1 : 0, 1, vis > 0.002 ? 1 : 0); _o.updateMatrix(); baseIM.setMatrixAt(i, _o.matrix);
      shaftIM.setColorAt(i, shaftCol[i]); capIM.setColorAt(i, capCol); abIM.setColorAt(i, capCol);
    });
    [shaftIM, capIM, abIM, baseIM].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  };

  // ghost fortress wall (S4): rises, then sinks away
  const fortMat = kit.mat(0x9a8a74, { unique: true, transparent: true, opacity: 0.85 });
  const fort = new THREE.Group(); scene.add(fort);
  for (const [w, d, x, z] of [[96, 2, 0, -48], [96, 2, 0, 48], [2, 96, -48, 0], [2, 96, 48, 0]]) { const m = kit.box(fort, [w, 6, d], 0, [x, 0, z], { material: fortMat }); m.castShadow = false; }
  { const bat = []; for (let k = -47; k <= 47; k += 4) { bat.push({ p: [k, 6.5, -48], s: [2, 1, 2.2] }, { p: [k, 6.5, 48], s: [2, 1, 2.2] }, { p: [-48, 6.5, k], s: [2.2, 1, 2] }, { p: [48, 6.5, k], s: [2.2, 1, 2] }); } instBoxes(fort, fortMat, bat, false); }
  // dimension line for the 50 m court (S3)
  const dimMat = kit.mat(0xffd34a, { emissive: 0x8a6a10, emissiveIntensity: 0.6 });
  const dim = new THREE.Group(); scene.add(dim);
  kit.box(dim, [0.5, 0.5, 48], 0, [13.5, 8.2, 0], { material: dimMat, center: true });
  for (const z of [-24, 24]) kit.box(dim, [0.5, 3, 0.5], 0, [13.5, 8.2, z], { material: dimMat, center: true });
  // dust puffs (light wells punched, S15 damage)
  const puffs = [];
  for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xd8c8a8, { unique: true, transparent: true, opacity: 0.6 })); m.visible = false; scene.add(m); puffs.push(m); }

  // ---------------- people, donkeys ----------------
  const walkers = [];   // along the four paths
  PATHS.forEach((P, pi) => { for (let n = 0; n < 12; n++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(n + pi) % 8]), P, ph: n / 12, off: (n % 2 ? 1 : -1) * 1.1, v: 1.25 + (n % 3) * 0.15 }); });
  const donks = [];
  PATHS.forEach((P, pi) => { for (let n = 0; n < 2; n++) donks.push({ d: donkey(kit, scene), P, ph: 0.3 + n * 0.45 + pi * 0.07, off: n ? -1.2 : 1.2 }); });
  const pathPt = (P, s, off) => { const along = lerp(P.to, P.from, s); return P.ax === 'z' ? [P.c + off, along] : [along, P.c + off]; };
  const courtFolk = [];
  for (let n = 0; n < 12; n++) courtFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(n + 3) % 8]), x: -6 + (n % 4) * 4.2, z: -20 + Math.floor(n / 4) * 15, ph: n * 1.7, v: (n % 2 ? 1 : -1) * 0.9 });

  // ---------------- Gus ----------------
  const GS = 1.0, GSF = 1.25;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wingPivots.forEach(c => c.scale.set(1, 1, 1));
  const GG = V3(-6.6, 0.06, 2.6);     // gag spot, facing the west portico
  const GF = V3(-4.8, 0.06, -7.5);    // ending spot

  // ---------------- the trunk that becomes a column (S12) ----------------
  const trunk = new THREE.Group(); scene.add(trunk); trunk.visible = false;
  const tInner = new THREE.Group(); tInner.position.y = -1.35; trunk.add(tInner);
  const trunkMat = kit.mat(0x7a5a3c, { unique: true, roughness: 0.9 });
  { const m = new THREE.Mesh(colGeo, trunkMat); m.castShadow = true; tInner.add(m); }
  const roots = new THREE.Group(); tInner.add(roots); roots.position.y = 2.7;     // at the wide end
  for (let n = 0; n < 5; n++) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 5), kit.mat(0x6a4a30)); const a = n / 5 * Math.PI * 2; r.position.set(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3); r.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); roots.add(r); }
  const crown = new THREE.Group(); tInner.add(crown); crown.position.y = 0;        // at the narrow end
  for (const [x, y, z, s] of [[0, -0.9, 0, 1.1], [0.6, -0.6, 0.3, 0.8], [-0.5, -0.7, -0.4, 0.85]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), kit.mat(0x8c9a6c)); m.position.set(x, y, z); m.castShadow = true; crown.add(m); }
  const tCap = new THREE.Group(); tInner.add(tCap); tCap.position.y = 2.7;
  { const m = new THREE.Mesh(capGeo, kit.mat(0x2a2420)); m.castShadow = true; tCap.add(m); const a = kit.box(tCap, [0.95, 0.25, 0.95], 0x2a2420, [0, 0.42, 0], { center: true }); }
  const TR0 = V3(-7.0, 0, 0), TR1 = V3(-10.4, 0, 0);

  // ---------------- concrete rebuild props (S14) ----------------
  const formMat = new THREE.MeshStandardMaterial({ map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#c49a64'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(90,60,30,0.5)'; g.fillRect(x, 0, 1.5, h); } }), roughness: 0.9 });
  const forms = COLS.filter(c => c.side === 'w').map(c => { const m = kit.box(scene, [1.0, 2.9, 1.0], 0, [c.x, 0.1, c.z], { material: formMat }); m.visible = false; return { m, c }; });
  const workers = [0, 1, 2].map(n => { const p = local(kit, scene, [-7.6, 0.05, -14 + n * 7], CLOTH[(n * 3 + 1) % 8]); p.visible = false; return p; });

  // ---------------- light well A: sunbeam, motes, air streaks, rain, puddle ----------------
  const LA = cellAt(10, 4); const LAx = LA.x, LAz = LA.z;   // x 21, z -15
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 15, 2.2), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.position.set(LAx + 1.2, 7.5, LAz + 1.3); beam.rotation.set(0.12, 0, -0.12); beam.visible = false; scene.add(beam);
  const moteIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff4c8 }), 70); moteIM.frustumCulled = false; scene.add(moteIM); moteIM.visible = false;
  const airIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }), 14); airIM.frustumCulled = false; scene.add(airIM); airIM.visible = false;
  const rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.7, 0.03), new THREE.MeshBasicMaterial({ color: 0xd8e8f4, transparent: true, opacity: 0.7 }), 260); rainIM.frustumCulled = false; scene.add(rainIM); rainIM.visible = false;
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: 0x6f98b2, roughness: 0.95, transparent: true, opacity: 0.7, depthWrite: false })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(LAx, 0.07, LAz); puddle.visible = false; scene.add(puddle);
  const wellFolk = local(kit, scene, [LAx - 1.6, 0.05, LAz + 1.8], CLOTH[1]); wellFolk.visible = false;
  const jarW = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), kit.mat(0xb0603a)); jarW.scale.set(1, 1.5, 1); jarW.position.set(LAx + 2.1, 0.65, LAz - 2.0); jarW.castShadow = true; scene.add(jarW);
  const rR = rng(5);
  const motes = Array.from({ length: 70 }, () => ({ x: rR() * 2 - 1, y: rR() * 14, z: rR() * 2 - 1, ph: rR() * 6 }));
  const airs = Array.from({ length: 14 }, (_, n) => ({ y: 1.5 + (n % 7) * 2.0 + rR(), z: LAz - 2.4 + rR() * 4.8, ph: rR(), len: 1.2 + rR() * 1.4 }));
  const drops = Array.from({ length: 260 }, () => ({ x: LAx - 2.8 + rR() * 5.6, z: LAz - 2.8 + rR() * 5.6, ph: rR() }));

  // ---------------- side sets (far away) ----------------
  const O2 = V3(3000, 0, 0), O9 = V3(3000, 0, 1000), O10 = V3(3000, 0, 2000), O11 = V3(3000, 0, 3000);
  // S2: dark interior corridor
  const setDark = new THREE.Group(); setDark.position.copy(O2); scene.add(setDark);
  { const dm = darkStone;
    kit.box(setDark, [40, 0.2, 8], 0x2a231c, [0, -0.2, 0]);
    kit.box(setDark, [40, 0.4, 8], 0x241e18, [0, 3.2, 0]);
    for (const s of [-1, 1]) for (let x = -20; x < 20; x += 4) {
      kit.box(setDark, [2.6, 3.2, 0.4], 0, [x + 1.3, 0, s * 1.7], { material: dm });                 // wall piece
      kit.box(setDark, [1.4, 0.8, 0.4], 0, [x + 3.3, 2.4, s * 1.7], { material: dm });                // lintel over doorway
      kit.box(setDark, [1.4, 2.4, 0.2], 0x120e0b, [x + 3.3, 0, s * 3.6]);                             // dark room behind
      kit.box(setDark, [0.3, 3.2, 2.0], 0, [x + 2.45, 0, s * 2.7], { material: dm });
      kit.box(setDark, [0.3, 3.2, 2.0], 0, [x + 4.15, 0, s * 2.7], { material: dm });
    }
    kit.box(setDark, [0.4, 3.2, 3.4], 0, [20, 0, 0], { material: dm }); kit.box(setDark, [0.4, 3.2, 3.4], 0, [-20, 0, 0], { material: dm });
  }
  const lampP = local(kit, setDark, [0, 0, -0.4], 0x8a6a4a);
  const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); setDark.add(lampG);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,210,120,0.9)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  lampGlow.scale.set(1.6, 1.6, 1); setDark.add(lampGlow);
  const lampL = new THREE.PointLight(0xffb060, 0, 14, 1.6); scene.add(lampL);

  // S9: drain section (cut face at z = 0 runs through the channel)
  const setDrain = new THREE.Group(); setDrain.position.copy(O9); scene.add(setDrain);
  const XL = 26;
  { const eM = earthMat;
    kit.box(setDrain, [XL * 2, 10, 14], 0, [0, -11.5, -7], { material: eM });            // y -11.5..-1.5
    kit.box(setDrain, [XL * 2, 1.2, 13.25], 0, [0, -1.5, -7.375], { material: eM });     // behind channel, z -14..-0.75
    kit.box(setDrain, [XL * 2, 0.2, 0.75], 0x9a8a70, [0, -1.5, -0.375], { material: stoneMat });   // channel floor
    kit.box(setDrain, [XL * 2, 1.1, 0.15], 0, [0, -1.4, -0.68], { material: stoneMat });            // channel back wall
    kit.box(setDrain, [XL * 2, 0.15, 0.75], 0, [0, -0.45, -0.375], { material: stoneMat });          // cover slabs
    kit.box(setDrain, [XL * 2, 0.3, 14], 0, [0, -0.3, -7], { material: pavMat });                    // floor
    const bw = new THREE.Mesh(new THREE.BoxGeometry(XL * 2, 3.6, 0.6), plasterMat); bw.material = plasterMat.clone(); bw.material.map = plasterMat.map.clone(); bw.material.map.needsUpdate = true; bw.material.map.repeat.set(XL * 2 / 6, 1); bw.position.set(0, 1.8, -9); setDrain.add(bw);
    // second storey stepping back
    const bw2 = bw.clone(); bw2.position.set(0, 5.4, -14); setDrain.add(bw2);
    // light-well opening walls (side jambs) around the rain area
    for (const x of [-11, -4]) kit.box(setDrain, [0.6, 3.6, 8.4], 0, [x, 0, -4.8], { material: plasterMat });
    // drain hole in the floor + vertical slot down to the channel
    kit.box(setDrain, [0.7, 0.02, 0.7], 0x1a1410, [-7.5, 0.01, -0.5]);
  }
  const chanWater = new THREE.Mesh(new THREE.BoxGeometry(XL * 2, 0.28, 0.55), waterMat); chanWater.position.set(0, -1.25, -0.35); setDrain.add(chanWater);
  const drainRain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.6, 0.03), new THREE.MeshBasicMaterial({ color: 0xc8dcec, transparent: true, opacity: 0.75 }), 160); drainRain.frustumCulled = false; setDrain.add(drainRain);
  const dRain = Array.from({ length: 160 }, () => ({ x: -10.6 + rR() * 6.2, z: -8 + rR() * 7.6, ph: rR() }));
  const flowIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8f6ff }), 90); flowIM.frustumCulled = false; setDrain.add(flowIM);
  const flows = Array.from({ length: 90 }, () => ({ ph: rR(), y: -1.2 + rR() * 0.12, z: -0.55 + rR() * 0.45 }));
  // arrows painted along the channel (downhill)
  const arrows = [];
  for (let n = 0; n < 6; n++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 3), kit.mat(0xffd34a, { emissive: 0x6a5010 })); a.rotation.z = -Math.PI / 2; a.position.set(-6 + n * 3, -0.85, -0.2); setDrain.add(a); arrows.push(a); }

  // S10: tapered clay pipes in a trench (cut face at z = 0)
  const setPipe = new THREE.Group(); setPipe.position.copy(O10); scene.add(setPipe);
  { kit.box(setPipe, [40, 10, 14], 0, [0, -11.1, -7], { material: earthMat });          // y -11.1..-1.1
    kit.box(setPipe, [40, 0.7, 13.5], 0, [0, -1.1, -7.25], { material: earthMat });      // behind trench
    kit.box(setPipe, [40, 0.5, 14], 0, [0, -0.4, -7], { material: earthMat });           // over trench
    const gm = new THREE.Mesh(new THREE.BoxGeometry(40, 0.1, 14), groundMat.clone()); gm.material.map = gTex.clone(); gm.material.map.needsUpdate = true; gm.material.map.repeat.set(4, 1.4); gm.position.set(0, 0.05, -7); setPipe.add(gm);
    const bw = new THREE.Mesh(new THREE.BoxGeometry(40, 3.6, 0.6), plasterMat); bw.position.set(0, 1.9, -6); setPipe.add(bw);
    kit.box(setPipe, [40, 0.12, 0.6], 0, [0, -1.16, -0.3], { material: stoneMat });     // trench bed
  }
  const PL = 0.72, PR0 = 0.18, PR1 = 0.12, PSTEP = PL - 0.09, NPIPE = 9, PX0 = -3.0, PY = -0.88, PZ = -0.26;
  const pipeFront = new THREE.CylinderGeometry(PR1, PR0, PL, 20, 1, true, -Math.PI / 2, Math.PI); pipeFront.rotateZ(-Math.PI / 2);
  const pipeBack = new THREE.CylinderGeometry(PR1, PR0, PL, 20, 1, true, Math.PI / 2, Math.PI); pipeBack.rotateZ(-Math.PI / 2);
  const collar = new THREE.CylinderGeometry(PR0 + 0.03, PR0 + 0.03, 0.08, 20, 1, true); collar.rotateZ(-Math.PI / 2);
  const pipes = [];
  for (let k = 0; k < NPIPE; k++) {
    const g = new THREE.Group(); setPipe.add(g);
    const f = new THREE.Mesh(pipeFront, terraMat), b = new THREE.Mesh(pipeBack, terraMat), c = new THREE.Mesh(collar, terraMat);
    c.position.x = -PL / 2 + 0.04; f.castShadow = b.castShadow = true;
    g.add(f, b, c); pipes.push({ g, f, k, x: PX0 + k * PSTEP });
  }
  const pWater = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0x9ad4f4 }), 120); pWater.frustumCulled = false; setPipe.add(pWater);
  const pGrit = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0x4a3420 }), 40); pGrit.frustumCulled = false; setPipe.add(pGrit);
  const pw = Array.from({ length: 160 }, () => ({ ph: rR(), a: rR() * 6.28, r: rR() }));
  const pipeR = lx => { const u = ((lx - PX0 + PL / 2) % PSTEP + PSTEP) % PSTEP / PL; return lerp(PR0, PR1, clamp(u)); };

  // S11: latrine nook (open gutter along the back wall, seat over it)
  const setLat = new THREE.Group(); setLat.position.copy(O11); scene.add(setLat);
  { kit.box(setLat, [18, 5, 7.85], 0, [0, -5, 3.075], { material: pavMat }); kit.box(setLat, [18, 5, 5.65], 0, [0, -5, -4.175], { material: pavMat });
    kit.box(setLat, [18, 4.75, 0.5], 0, [0, -5, -1.1], { material: stoneMat });
    const bw = new THREE.Mesh(new THREE.BoxGeometry(18, 3.6, 0.5), plasterMat); bw.position.set(0, 1.8, -1.6); setLat.add(bw);
    const bw2 = bw.clone(); bw2.position.set(0, 5.4, -3.5); setLat.add(bw2);
    for (const x of [-1.55, 1.55]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.0, 1.5), plasterMat); p.position.set(x, 1.5, -0.65); setLat.add(p); }
    kit.box(setLat, [0.9, 0.48, 0.55], 0xc8b89a, [0.55, 0, -1.08]);                        // seat over the gutter
    kit.box(setLat, [0.36, 0.02, 0.3], 0x1a1410, [0.55, 0.48, -1.08]);                     // hole
    kit.box(setLat, [0.45, 0.02, 0.45], 0x1a1410, [-0.7, 0.01, -0.6]);                     // pour opening
    kit.box(setLat, [0.6, 0.6, 0.5], 0x1a1410, [1.65, -0.3, -1.1]);                        // outlet through the wall (dark)
  }
  const latWater = new THREE.Mesh(new THREE.BoxGeometry(18, 0.1, 0.42), waterMat); latWater.position.set(0, -0.14, -1.1); latWater.scale.x = 0.001; setLat.add(latWater);
  const latFolk = local(kit, setLat, [-1.0, 0, -0.1], CLOTH[0]);
  const jug = new THREE.Group(); setLat.add(jug); jug.position.set(-0.75, 1.05, -0.15);
  { const prof = [[0, 0], [0.12, 0.01], [0.2, 0.12], [0.22, 0.25], [0.16, 0.4], [0.08, 0.46], [0.09, 0.54]].map(([x, y]) => new THREE.Vector2(x, y));
    const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 14), kit.mat(0xb0603a, { side: THREE.DoubleSide })); m.position.y = -0.25; m.castShadow = true; jug.add(m); }
  const pourIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0xbfe6fa }), 80); pourIM.frustumCulled = false; setLat.add(pourIM);
  const pours = Array.from({ length: 80 }, () => ({ ph: rR(), j: rR() }));

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.8;
  const YEL = { color: '#ffd34a' }, REDL = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  H(lbl('CRETE'), wn.crete - 0.2, T0(1), 0, Y1, 0.1);
  H(lbl('HUNDREDS OF ROOMS', YEL), wn.hundreds, T0(1), 0, Y2, 0.06);
  H(lbl('ONE BIG BLOCK'), wn.block - 0.3, T0(2), 0, Y1, 0.085);
  H(lbl('PITCH DARK', REDL), wn.dark - 0.4, T0(3), 0, Y1, 0.1);
  H(lbl('CENTRAL COURT', YEL), wn.carve + 0.2, T0(4), 0, Y1, 0.08);
  H(lbl('50 M', YEL), wn.n50, T0(4), 0, Y2, 0.09);
  H(lbl('NO FORTRESS WALL', REDL), wn.outer - 0.2, wn.ways + 1.4, 0, Y1, 0.065);
  H(lbl('WAYS IN ON EVERY SIDE', YEL), wn.ways, T0(5), 0, Y2, 0.055);
  H(lbl('STILL GLOOMY', REDL), wn.gloomy - 0.6, T0(6), 0, Y1, 0.09);
  H(lbl('LIGHT WELLS', YEL), wn.wells - 0.2, T0(7), 0, Y1, 0.1);
  H(lbl('DAYLIGHT', YEL), wn.daylight, T0(8), 0, Y1, 0.1);
  H(lbl('+ FRESH AIR', BLU), wn.air - 0.2, T0(8), 0, Y2, 0.08);
  H(lbl('RAIN!', BLU), wn.rain - 0.3, T0(9), 0, Y1, 0.12);
  H(lbl('STONE DRAINS', YEL), wn.drains - 0.2, T0(10), 0, Y1, 0.09);
  H(lbl('TAPERED PIPES', YEL), wn.tapered, T0(11), 0, Y1, 0.085);
  H(lbl('FLUSHES GRIT?', BLU), wn.flush10 - 0.3, T0(11), 0, Y2, 0.08);
  H(lbl('EARLY FLUSH', YEL), wn.latrine, T0(12), 0, Y1, 0.1);
  H(lbl('WIDER AT THE TOP', YEL), wn.wider, T0(13), 0, Y1, 0.065);
  H(lbl('UPSIDE-DOWN TRUNK?', REDL), wn.flipped - 0.1, T0(13), 0, Y2, 0.058);
  H(lbl('REBUILT IN CONCRETE', YEL), wn.concrete - 0.2, T0(15), 0, Y1, 0.058);
  H(lbl('EARLY 1900s', BLU), wn.early, T0(15), 0, Y2, 0.08);
  H(lbl('c. 1900 BC', YEL), wn.rose - 0.6, tRebuild, 0, Y1, 0.1);
  H(lbl('REBUILT GRANDER', YEL), tRebuild + 0.2, T0(16), 0, Y1, 0.075);
  H(lbl('PALACE OF KNOSSOS'), T0(16) + 0.2, END + 1, 0, 1.3, 0.068);
  H(lbl('CRETE, GREECE', { color: '#ffe9c2' }), T0(16) + 0.5, END + 1, 0, 1.02, 0.075);
  H(lbl('Bronze Age · from c. 1900 BC', { color: '#ffe9c2' }), T0(16) + 0.9, T0(17), 0, 0.8, 0.05);
  const tFlipG = wn.flips - 0.05, tRoll = tFlipG + 0.6, tBetter = tRoll + 0.4;
  H(kit.bubble(scene, 'Much better!', [0, 0, 0], 1), tBetter, T0(14), 0.1, 0.42, 0.09);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.6, END + 1, 0.3, -0.42, 0.095);

  // ---------------- timeline ----------------
  const inMain = t => !(t >= T0(SN.dark) && t < T0(SN.court)) && !(t >= T0(SN.drains) && t < T0(SN.cols));
  const tCol = tCarve + 1.4;                 // porticos appear once the court is carved
  const tFlip = wn.flipped - 0.25, tCrown = wn.trunks - 0.35;
  const tForm = wn.rebuilt14 - 0.35, tPaint = wn.early + 0.1;
  let goldK = 0;
  on(t => {
    goldK = prog(t, T0(SN.reveal), 1.0);
    setGolden(goldK);
    // sun follows the side sets so they get shadows too
    const org = t >= T0(SN.dark) && t < T0(SN.court) ? O2 : t >= T0(SN.drains) && t < T0(SN.pipes) ? O9 : t >= T0(SN.pipes) && t < T0(SN.latrine) ? O10 : t >= T0(SN.latrine) && t < T0(SN.cols) ? O11 : V3(0, 0, 0);
    sun.position.set(120 + 120 * goldK + org.x, 200 - 140 * goldK, 140 + org.z); sun.target.position.copy(org); sun.target.updateMatrixWorld();
    const dark = t >= T0(SN.dark) && t < T0(SN.court);
    hemi.intensity = (1.5 - 0.5 * goldK) * (dark ? 0.75 : 1); sun.intensity = dark ? 0.25 : 2.6;
    lampL.intensity = dark ? 60 : 0;
    // palace
    posePalace(t);
    pal.position.set(0, 0, 0);
    if (t >= tShake && t < tShake + 0.8 && t < T0(SN.reveal)) { const k = 1 - (t - tShake) / 0.8; pal.position.set(0.35 * k * Math.sin(t * 61), 0.08 * k * Math.sin(t * 47), 0.3 * k * Math.sin(t * 53)); }
    const inFinale = t >= T0(SN.finale) && t < T0(SN.reveal);
    let colVis = t < tCol ? 0 : prog(t, tCol, 0.8, ease.out);
    if (inFinale) colVis = t < tRebuild + 0.6 ? 0 : prog(t, tRebuild + 0.6, 0.8, ease.out);
    porticoRoofs.forEach(m => { m.visible = colVis > 0.5; });
    const inConc = t >= T0(SN.concrete) && t < T0(SN.finale);
    const shaftCols = COLS.map((c, i) => { if (!inConc || c.side !== 'w') return RED; const k = prog(t, tPaint + (c.k) * 0.09, 0.35); return col.copy(GREY).lerp(RED, k).clone(); });
    poseCols(t, colVis, shaftCols, inConc && t < tPaint + 1.4 ? GREY : BLACK, t >= T0(SN.cols) && t < tFlip + 1.4 + 0.25);
    courtM.visible = t >= tCarve;
    // fortress ghost wall
    const fk = t >= T0(SN.open) - 0.2 && t < T0(SN.stack) ? prog(t, T0(SN.open), 0.5, ease.out) * (1 - prog(t, wn.outer + 0.1, 0.6, ease.in)) : 0;
    fort.visible = fk > 0.003; fort.scale.y = Math.max(0.01, fk);
    dim.visible = t >= wn.n50 - 0.3 && t < T0(SN.open);
    // dust puffs: light wells (S6), damage (S15)
    puffs.forEach((m, n) => {
      let vis = false;
      if (t >= T0(SN.wells) && t < T0(SN.light) && n < LW.length) { const c = cellAt(...LW[n]); const k = clamp((t - (tLW + n * 0.28 + 0.4)) / 1.3); vis = k > 0 && k < 1; m.position.set(c.x, 2 + 6 * k, c.z); m.scale.setScalar(2 + 4 * k); m.material.opacity = 0.55 * (1 - k); }
      if (inFinale) { const dc = cells.filter(c => c.dmg && c.hFirst > 0); const c = dc[(n * 7) % dc.length]; const k = clamp((t - (tShake + 0.5 + n * 0.05)) / 1.6); vis = k > 0 && k < 1; m.position.set(c.x, 2 + 5 * k, c.z); m.scale.setScalar(3 + 5 * k); m.material.opacity = 0.6 * (1 - k); }
      m.visible = vis;
    });
    // people on the paths
    walkers.forEach(w => {
      const s = ((w.ph + t * w.v / Math.abs(w.P.to - w.P.from) * 6) % 1);
      const [x, z] = pathPt(w.P, s, w.off);
      w.p.visible = inMain(t) && !(t >= T0(SN.light) && t < T0(SN.drains));
      w.p.position.set(x, 0.05 + Math.abs(Math.sin(t * 8 + w.ph * 40)) * 0.05, z);
      w.p.rotation.y = w.P.ax === 'z' ? (w.P.to > w.P.from ? Math.PI / 2 : -Math.PI / 2) : (w.P.to > w.P.from ? Math.PI : 0);
    });
    donks.forEach(d => {
      const s = ((d.ph + t * 1.1 / Math.abs(d.P.to - d.P.from) * 6) % 1); const [x, z] = pathPt(d.P, s, d.off);
      d.d.visible = inMain(t);
      d.d.position.set(x, 0.05, z); d.d.rotation.y = d.P.ax === 'z' ? (d.P.to > d.P.from ? Math.PI / 2 : -Math.PI / 2) : (d.P.to > d.P.from ? Math.PI : 0);
      d.d.userData.legs.forEach((l, k) => (l.rotation.z = 0.35 * Math.sin(t * 7 + k * Math.PI / 2)));
    });
    courtFolk.forEach((f, n) => {
      const vis = t >= tCarve + 1.0 && inMain(t) && !(inFinale && t < tRebuild + 0.8) && !(t >= T0(SN.light) && t < T0(SN.drains));
      f.p.visible = vis; if (!vis) return;
      const zz = -21 + (((f.z + 21 + f.v * t) % 42) + 42) % 42;
      let x = f.x;
      if (t >= T0(SN.cols) && t < T0(SN.finale) && x < -1) x = 2 + (n % 3) * 2.5;                  // keep the west portico clear for the trunk, gag and rebuild
      if (t >= T0(SN.follow) && zz > GF.z - 6) { f.p.visible = false; return; }
      f.p.position.set(x, 0.05 + Math.abs(Math.sin(t * 8 + f.ph)) * 0.05, zz); f.p.rotation.y = f.v > 0 ? -Math.PI / 2 : Math.PI / 2;
    });
    // light well A effects
    const inWell = t >= T0(SN.light) && t < T0(SN.drains);
    beam.visible = inWell; moteIM.visible = inWell && t < wn.trouble + 0.4; airIM.visible = inWell && t < wn.rain; wellFolk.visible = inWell;
    if (inWell) {
      motes.forEach((m, i) => { _o.position.set(beam.position.x + m.x + 0.2 * Math.sin(t * 0.8 + m.ph), (m.y + t * 0.25) % 14 + 0.5, beam.position.z + m.z + 0.2 * Math.cos(t * 0.7 + m.ph)); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); moteIM.setMatrixAt(i, _o.matrix); });
      moteIM.instanceMatrix.needsUpdate = true;
      const ak = prog(t, wn.air - 0.5, 0.5);
      airs.forEach((a, i) => { const x = LAx - 4 + ((a.ph * 8 + t * 2.6) % 8); _o.position.set(x, a.y + 0.15 * Math.sin(t * 2 + i), a.z); _o.rotation.set(0, 0, 0.08 * Math.sin(t * 3 + i)); _o.scale.set(a.len * ak + 0.001, 0.035, 0.035); _o.updateMatrix(); airIM.setMatrixAt(i, _o.matrix); });
      airIM.instanceMatrix.needsUpdate = true;
    }
    const rk = inWell ? prog(t, wn.trouble + 0.3, 0.6) : 0;
    rainIM.visible = rk > 0.01;
    if (rainIM.visible) { drops.forEach((d, i) => { const y = 16 - ((d.ph * 16 + t * 15) % 16); _o.position.set(d.x, y, d.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, i / drops.length < rk ? 1 : 0); _o.updateMatrix(); rainIM.setMatrixAt(i, _o.matrix); }); rainIM.instanceMatrix.needsUpdate = true; }
    beam.material.opacity = 0.16 * (1 - rk);
    const pk = inWell ? prog(t, wn.rain - 0.2, 1.6, ease.out) : 0;
    puddle.visible = pk > 0.01; puddle.scale.setScalar(0.2 + 2.3 * pk);
    // S2 lamp walker
    if (dark) { const x = lerp(-1.5, 4.5, (t - T0(SN.dark)) / D(SN.dark)); lampP.position.set(x, Math.abs(Math.sin(t * 7)) * 0.05, -0.4); lampP.rotation.y = 0; lampG.position.set(x + 0.35, 1.15 + 0.03 * Math.sin(t * 9), -0.15); lampGlow.position.copy(lampG.position); lampL.position.copy(lampG.position).add(O2); }
    // S9 drain set: rain in the light-well area, water to the hole, then along the channel
    if (t >= T0(SN.drains) && t < T0(SN.pipes)) {
      dRain.forEach((d, i) => { const y = 7 - ((d.ph * 7 + t * 14) % 7); _o.position.set(d.x, y, d.z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); drainRain.setMatrixAt(i, _o.matrix); }); drainRain.instanceMatrix.needsUpdate = true;
      flows.forEach((f, i) => { const x = -7.5 + ((f.ph * 22 + t * 3.2) % 22); _o.position.set(x, f.y + 0.03 * Math.sin(t * 9 + i), f.z); _o.scale.setScalar(1); _o.updateMatrix(); flowIM.setMatrixAt(i, _o.matrix); }); flowIM.instanceMatrix.needsUpdate = true;
      wT.offset.x = -t * 0.9;
      arrows.forEach((a, n) => { a.position.x = -6 + n * 3 + ((t * 1.5) % 3); });
    }
    // S10 pipes: slide together, then the front halves lift away and water + grit shoot through
    if (t >= T0(SN.pipes) && t < T0(SN.latrine)) {
      const tp = T0(SN.pipes) + 0.15, tOpen = wn.taper - 0.3;
      pipes.forEach(p => {
        const k = p.k < 2 ? 1 : prog(t, tp + (p.k - 2) * 0.32, 0.5, ease.out);
        p.g.position.set(p.x + (1 - k) * 2.6, PY, PZ); p.g.visible = k > 0.001 || p.k < 2;
        const ok = prog(t, tOpen + p.k * 0.05, 0.5, ease.inOut); p.f.visible = ok < 0.99; p.f.position.set(0, ok * 0.6, ok * 0.5); p.f.rotation.x = -ok * 0.9;
      });
      const flowOn = t >= tOpen + 0.3;
      pWater.visible = pGrit.visible = flowOn;
      if (flowOn) {
        const xA = PX0 - PL / 2, xB = PX0 + (NPIPE - 1) * PSTEP + PL / 2, Lp = xB - xA;
        const place = (im, list, n, sz) => { for (let i = 0; i < n; i++) { const q = list[i]; let s = (q.ph + (t - tOpen) * 0.42) % 1; const x = xA + s * Lp + Math.sin(s * 60) * 0.01; const r = pipeR(x) * 0.6 * q.r; _o.position.set(x + (pipeR(x) < 0.15 ? 0.05 : 0), PY + Math.sin(q.a) * r - (sz ? 0.06 : 0.02), PZ + Math.cos(q.a) * r * 0.5); _o.rotation.set(t * 3 + i, t * 2, 0); _o.scale.setScalar(1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); } im.instanceMatrix.needsUpdate = true; };
        place(pWater, pw, 120, 0); place(pGrit, pw.slice(120), 40, 1);
      }
    }
    // S11 latrine: jug tilts, water pours into the opening, gutter fills and runs out
    if (t >= T0(SN.latrine) && t < T0(SN.cols)) {
      const tilt = prog(t, wn.poured - 1.6, 0.7, ease.out);
      jug.rotation.z = 1.9 * tilt; jug.position.set(-0.75 + 0.1 * tilt, 1.05 + 0.05 * Math.sin(t * 4), -0.15);
      const pourOn = tilt > 0.6;
      pourIM.visible = pourOn;
      if (pourOn) { pours.forEach((q, i) => { const s = (q.ph + t * 1.7) % 1; _o.position.set(-0.98 + 0.05 * q.j, 1.0 - s * 1.05, -0.4 - 0.15 * s); _o.scale.setScalar(1); _o.updateMatrix(); pourIM.setMatrixAt(i, _o.matrix); }); pourIM.instanceMatrix.needsUpdate = true; }
      const fk = prog(t, wn.poured - 0.6, 1.2, ease.out);
      latWater.scale.x = Math.max(0.001, fk * 0.25); latWater.position.x = -0.7 + fk * 0.25 * 9;
      wT.offset.x = -t * 1.4;
      latFolk.rotation.y = -0.6;
    }
    // S12 the trunk becomes a column
    trunk.visible = t >= T0(SN.cols) && t < tFlip + 1.65;
    if (trunk.visible) {
      const fk = prog(t, tFlip, 0.65, ease.inOut), sk = prog(t, tFlip + 0.75, 0.6, ease.inOut);
      const p = TR0.clone().lerp(TR1, sk);
      trunk.position.set(p.x, 1.35 + 0.12 + 0.9 * Math.sin(Math.PI * fk), p.z);
      trunk.rotation.set(0, 0, Math.PI * (1 - fk));                       // starts upside-down column = a tree (wide end down)
      crown.scale.setScalar(Math.max(0.001, 1 - prog(t, tCrown, 0.4, ease.in)));
      crown.visible = crown.scale.x > 0.002;
      roots.scale.setScalar(Math.max(0.001, 1 - prog(t, tFlip + 0.5, 0.3)));
      tCap.scale.setScalar(Math.max(0.001, ease.back(prog(t, tFlip + 0.55, 0.35, ease.linear))));
      trunkMat.color.set(0x7a5a3c).lerp(RED, prog(t, tFlip + 0.45, 0.5));
    }
    // S14 formwork + workers
    const inC = t >= T0(SN.concrete) && t < T0(SN.finale);
    forms.forEach(({ m, c }) => { const k = prog(t, tForm + c.k * 0.06, 0.7, ease.in); m.visible = inC && k < 0.999; m.position.y = 0.1 + 5 * k; });
    workers.forEach((p, n) => { p.visible = inC; p.position.x = -7.6 + 0.3 * Math.sin(t * 2 + n); p.rotation.y = Math.PI + 0.4 * Math.sin(t * 1.5 + n); });
  });
  sfx.push({ t: tRise1 + 1.2, type: 'thud' }, { t: tCarve + 0.9, type: 'thud' }, { t: tWing + 1.0, type: 'thud' });
  LW.forEach((_, n) => sfx.push({ t: tLW + n * 0.28 + 0.5, type: 'thud' }));
  sfx.push({ t: tFlip + 0.65, type: 'thud' }, { t: tFlipG + 0.5, type: 'pop' }, { t: tBetter, type: 'ding' }, { t: tShake, type: 'thud' }, { t: tShake + 0.5, type: 'thud' }, { t: tRebuild + 0.9, type: 'ding' });

  // ---- Gus: headstand gag (S13) and ending (S17) ----
  const endA = t => lerp(0.8, 0.3, clamp((t - T0(SN.follow)) / D(SN.follow)));
  on(t => {
    let vis = false; unfold(); head.rotation.set(0, 0, 0); gus.rotation.set(0, 0, 0); wingPivots.forEach(c => (c.rotation.x = 0.15 * c.userData.side));
    if (t >= T0(SN.gag) && t < T0(SN.concrete)) {
      vis = true; gus.scale.setScalar(GS);
      const fk = prog(t, tFlipG, 0.55, ease.inOut);
      const walkK = clamp((t - T0(SN.gag)) / 1.4);
      gus.position.set(GG.x + 0.8 * (1 - ease.out(walkK)), GG.y + 1.47 * GS * fk + 0.7 * Math.sin(Math.PI * fk), GG.z);
      gus.rotation.set(0, Math.PI - 0.25, -Math.PI * fk + (fk > 0.99 ? 0.07 * Math.sin(t * 7) : 0));
      if (fk < 0.01) {
        if (walkK < 1) gus.position.y += Math.abs(Math.sin(t * 12)) * 0.08;
        head.rotation.x = t > T0(SN.gag) + 1.0 ? 0.45 * Math.sin((t - T0(SN.gag)) * 2.4) : 0;     // tilting his head at the column
        head.rotation.z = t > T0(SN.gag) + 1.0 ? 0.35 : 0;                                          // looking up
        fold();
      } else if (fk < 0.99) gus.userData.flap(t, true);
      else { wingPivots.forEach(c => (c.rotation.x = (0.5 + 0.25 * Math.sin(t * 9)) * c.userData.side)); }
    } else if (t >= T0(SN.follow) - 0.01) {
      vis = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(SN.follow), 0.6, ease.out);
      gus.position.copy(GF).add(V3(0, 1.6 * (1 - land), 0));
      if (land < 0.98) gus.userData.flap(t, true); else fold();
      gus.rotation.y = endA(t) - Math.PI / 2 + 1.13;
      head.rotation.y = 0.12 + 0.08 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = vis;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0, drift: 0 }));
  dir.post.push((t, cam) => { cam.rotateY(0.003 * Math.sin(t * 4.7) + 0.002 * Math.sin(t * 11.3)); cam.rotateX(0.0025 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  dir
    // S0 hook: fast low run along the north path through the olive groves toward the empty hilltop
    .follow(0, (t, u) => { const z = lerp(275, 72, Math.pow(u, 0.95)); return { pos: [-3 + 0.9 * Math.sin(u * 6), 2.05 + 2.2 * u * u + 0.1 * Math.sin(u * 17), z], look: [-3 + 2.2 * Math.sin(u * 5 + 0.6), -1.2 + 4.5 * u * u, z - 13] }; }, { fov: 74 })
    // S1 the giant block rises
    .follow(T0(1), (t, u) => { const a = lerp(0.95, 0.35, u); return { pos: polar(a, lerp(96, 80, u), lerp(14, 22, u)), look: [0, lerp(2, 5, u), 0] }; }, { fov: 60 })
    // S2 inside the dark block: corridor, a lamp walking ahead
    .follow(T0(2), (t, u) => ({ pos: [O2.x + lerp(-12, -3.2, u), 1.5 + 0.1 * Math.sin(u * 9), O2.z + 0.6 * Math.sin(u * 4)], look: [O2.x + lerp(-6, 5, u), 1.3, O2.z + 2.6 * Math.sin(u * 5 + 1.2)] }), { fov: 70 })
    // S3 high oblique: the court sinks out of the block
    .follow(T0(3), (t, u) => { const a = lerp(0.55, 1.35, u); return { pos: polar(a, lerp(78, 62, u), lerp(62, 44, u)), look: [0, 0, 0] }; }, { fov: 60 })
    // S4-S5 aerial orbit: people walk in from all sides, then the wings stack up
    .follow(T0(4), (t, u) => { const a = lerp(0.35, 1.45, u); return { pos: polar(a, lerp(118, 92, u), lerp(74, 46, u)), look: [0, lerp(3, 7, u), 0] }; }, { fov: 60 })
    // S6 over the east wing as the light wells drop out
    .follow(T0(6), (t, u) => ({ pos: [lerp(52, 40, u), lerp(38, 30, u), lerp(-46, -34, u)], look: [lerp(16, 18, u), 4, lerp(-6, -8, u)] }), { fov: 60 })
    // S7-S8 down inside light well A: daylight, air, then rain
    .follow(T0(7), (t, u) => { const k = ease.inOut(clamp((t - T0(7)) / (T0(9) - T0(7)))); return { pos: [LAx - 1.9 + 0.5 * k, lerp(20, 2.3, k), LAz - 1.9 + 0.4 * Math.sin(k * 3)], look: [LAx + 2.2, lerp(12, 0.6, k), LAz + 2.6 - 1.2 * k] }; }, { fov: 66 })
    // S9 drain section: track along the channel with the water
    .follow(T0(9), (t, u) => ({ pos: [O9.x + lerp(-13, 1.5, u), O9.y + lerp(0.6, -0.6, u), O9.z + lerp(4.6, 3.8, u)], look: [O9.x + lerp(-8, 4.5, u), O9.y + lerp(-0.2, -0.7, u), O9.z - 2] }), { fov: 60 })
    // S10 pipes: track along as they slot together, then push in
    .follow(T0(10), (t, u) => ({ pos: [O10.x + lerp(-3.8, 2.8, u), O10.y + PY + lerp(0.55, 0.2, u), O10.z + lerp(2.4, 1.6, u)], look: [O10.x + lerp(-2.4, 3.6, u), O10.y + PY - 0.1, O10.z + PZ] }), { fov: 56 })
    // S11 latrine nook: push in
    .follow(T0(11), (t, u) => ({ pos: [O11.x + lerp(-3.0, 1.2, u), O11.y + lerp(2.3, 1.5, u), O11.z + lerp(3.4, 2.2, u)], look: [O11.x + lerp(-0.6, 0.6, u), O11.y + 0.5, O11.z - 0.9] }), { fov: 62 })
    // S12 the red portico; a trunk flips into a column, camera slides along the row
    .follow(T0(12), (t, u) => ({ pos: [lerp(-3.6, -4.4, u), lerp(2.5, 1.9, u), lerp(-10, 5.5, u)], look: [lerp(-8.0, -9.6, u), lerp(2.3, 1.9, u), lerp(-2.5, 1.5, u)] }), { fov: 62 })
    // S13 Gus and the column: low side view; then the camera rolls over to show his upside-down view
    .follow(T0(13), (t, u) => { const rk = prog(t, tRoll, 0.8, ease.inOut), a = lerp(-0.45, 1.15, u), r = lerp(4.8, 4.0, u);
      return { pos: [GG.x + 1.0 + Math.cos(a) * r, lerp(1.3, 1.8, u), GG.z + Math.sin(a) * r], look: [GG.x - 1.0, 1.4, GG.z - 0.3], up: [Math.sin(Math.PI * rk) * 0.6, Math.cos(Math.PI * rk), 0] }; }, { fov: 58 })
    // S14 along the portico from the south: formwork lifts, grey columns, paint sweeps up
    .follow(T0(14), (t, u) => ({ pos: [lerp(-5.4, -5.9, u), lerp(1.7, 2.7, u), lerp(-22.5, -5, u)], look: [-10.4, lerp(1.8, 2.2, u), lerp(-10, 10, u)] }), { fov: 60 })
    // S15 aerial: first palace, the shake, rebuilt grander
    .follow(T0(15), (t, u) => { const a = lerp(2.3, 1.55, u); return { pos: polar(a, lerp(104, 88, u), lerp(60, 48, u)), look: [0, 4, 0] }; }, { fov: 60 })
    // S16 golden hero orbit
    .follow(T0(16), (t, u) => { const a = lerp(0.9, 0.25, u); return { pos: polar(a, lerp(92, 84, u), lerp(34, 40, u)), look: [0, 6, 0] }; }, { fov: 60 })
    // S17 Gus on the court, camera gliding alongside
    .follow(T0(17), (t, u) => { const a = endA(t), d = lerp(9.8, 9.5, u), cy = GF.y + 2.75;
      return { pos: [GF.x + Math.sin(a) * d, cy, GF.z + Math.cos(a) * d], look: [GF.x, cy, GF.z] }; }, { fov: 34 });

  dir.punch([wn.crete, wn.block, wn.dark, wn.n50, wn.outer, wn.gloomy, wn.wells, wn.rain, wn.drains, wn.tapered, wn.latrine, wn.wider, wn.flipped, wn.concrete, wn.n4000, tRebuild + 0.9, T0(16) + 0.2]
    .filter(x => x != null).map(t => ({ t, amount: 5 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (t >= T0(SN.dark) && t < T0(SN.court)) { const q = p.clone().sub(O2); return Math.abs(q.z) < 1.2 && q.y > 0.3 && q.y < 2.9 && Math.abs(q.x) < 19 ? null : 'darkset'; }
    if (t >= T0(SN.drains) && t < T0(SN.pipes)) { const q = p.clone().sub(O9); return q.z > 0.4 ? null : 'drainset'; }
    if (t >= T0(SN.pipes) && t < T0(SN.latrine)) { const q = p.clone().sub(O10); return q.z > 0.4 ? null : 'pipeset'; }
    if (t >= T0(SN.latrine) && t < T0(SN.cols)) { const q = p.clone().sub(O11); return q.z > 0.3 && q.y > 0.5 ? null : 'latset'; }
    if (p.y < 0.6) return 'ground';
    cells.forEach((c, n) => (hNow[n] = cellH(c, t)));
    for (let n = 0; n < NC; n++) { const c = cells[n], h = hNow[n]; if (h < 0.01) continue; if (Math.abs(p.x - c.x) < C / 2 + 0.35 && Math.abs(p.z - c.z) < C / 2 + 0.35 && p.y < h * FH + 0.7) return `cell${c.i},${c.j}`; }
    if (porticoRoofs[0].visible && p.x > -12.6 && p.x < -8.3 && Math.abs(p.z) < 23.2 && p.y < 4.2) return 'portW';
    if (porticoRoofs[1].visible && p.x > 8.3 && p.x < 12.6 && p.z > -5.2 && p.z < 20.2 && p.y < 4.2) return 'portE';
    for (const o of olives) if (Math.abs(p.x - o.x) < 2.6 && Math.abs(p.z - o.z) < 2.6 && p.y < 4.2) return 'olive';
    if (gus.visible && p.distanceTo(gus.position) < 1.2) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position.clone(), t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`knossos: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`knossos: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet, turn
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`knossos: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }
  palKey = ''; colKey = '';
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Kotor city walls — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. The bay lies west/south, the Skurda river runs along the north edge
// of the town (z ≈ -43), and St John's hill rises east of the town to the fortress at C (summit).
// The old town is a triangle: Pn (river mouth), Pe (river meets mountain), Ps (sea meets mountain).
import { withFollow, hudPlace, aimAt, along, polyLen, soldier, rockTexture, waterTexture, instBoxes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const span = (a, b) => (S[b + 1] ? S[b + 1].t0 : END) - T0(a);
  const LAST = S.length - 1, TITLE = S.length - 2;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- key word times ----------------
  const wTiny = wAt(/tiny/i, 0, 1.0), wBay = wAt(/bay/i, 0, 2.6), wMtn0 = wAt(/mountain/i, 0, 3.8);
  const wTri = wAt(/triangle/i, 1, 1.0), wSea = wAt(/sea|see/i, 1, 1.6), wRiver = wAt(/river/i, 1, 2.6), wMtn1 = wAt(/mountain/i, 1, 3.4);
  const wWall = wAt(/wall/i, 2, 1.3), wShore = wAt(/shore/i, 2, 2.8);
  const wLooms = wAt(/looms/i, 3, 1.6), wWalk = wAt(/walk/i, 3, 3.6);
  const wTwist = wAt(/twist/i, 4, 0.6), wSend = wAt(/send/i, 4, 2.6), wUp = wAt(/mountain/i, 4, 3.3);
  const wZig = wAt(/zigzag/i, 5, 0.3), wNobody = wAt(/nobody/i, 5, 2.3);
  const w260 = wAt(/260|two/i, 6, 1.0), wFort = wAt(/fortress/i, 6, 3.8);
  const wSlide = wAt(/slide/i, 7, 2.0);
  const wHeavy = wAt(/heavy/i, 8, 1.2), w16 = wAt(/16|sixteen/i, 8, 2.0), w20 = wAt(/20|twenty/i, 8, 3.2);
  const w45 = wAt(/four/i, 9, 0.7), wSteps0 = wAt(/^1$|thirteen|1,350|350/i, 9, 3.0), wSteps = wAt(/steps/i, 9, 4.2);
  const wChurch = wAt(/church/i, 10, 1.4), wBreath = wAt(/breather/i, 10, 3.6);
  const wThree = wAt(/three/i, 11, 2.2), wGates = wAt(/gates/i, 11, 2.7);
  const wMaze = wAt(/maze/i, 12, 1.8), wLose = wAt(/lost/i, 12, 2.8);
  const wThou = wAt(/thousand|^1$|1,000/i, 13, 3.2), wNinth = wAt(/ninth/i, 13, 4.4), w19 = wAt(/19th|nineteenth/i, 13, 5.6);
  const wStrings = wAt(/strings/i, 14, 0.4), wSeeds = wAt(/seeds/i, 14, 2.4), wGulls = wAt(/seagulls|gulls/i, 14, 3.6), wInstead = wAt(/instead/i, 14, 4.4);
  const w1979 = wAt(/1979|nineteen/i, 15, 1.4), wHer = wAt(/heritage/i, 15, 4.0);

  // ---------------- geography ----------------
  const Pn = [0, -40], Pe = [60, -40], Ps = [12, 45];
  const CX = 120, CZ = 0, HP = 132;
  const lineS = (x, z) => ((x - 60) * 85 + (z + 40) * 48) / 97.6;      // >0 east of the mountain foot
  const sOf = (x, z) => lerp(lineS(x, z), x - 12, smooth(45, 85, z));
  const wOf = (x, z) => (-85 * x + 12 * (z + 40)) / 85.8;               // >0 seaward of the town shore
  const nz = (x, z) => Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 0.6 * Math.sin(x * 0.27 - z * 0.21) + 0.35 * Math.cos(x * 0.53 + z * 0.47);
  const Hn = (x, z) => {
    const s = sOf(x, z);
    let flat;
    if (z < -47) flat = 1.4;
    else if (z < -40.5) flat = wOf(x, z) < 8 ? -2.5 : -5;
    else if (z <= 45) flat = wOf(x, z) < 0 ? 1.2 : wOf(x, z) < 8 ? 1.0 : -5;
    else flat = s > -8 ? 1.0 : -5;
    let m = -99;
    if (s > -2 && z > -60) {
      const r2 = (x - CX) ** 2 + (z - CZ) ** 2;
      const spur = HP * Math.exp(-r2 / (2 * 46 * 46));
      const base = 30 * smooth(0, 45, s) + 290 * smooth(95, 300, s);
      m = smooth(-2, 7, s) * (Math.max(spur, base) + nz(x, z) * 3.5 * smooth(0, 20, s));
    }
    const wc = x > -140 ? -99 : 240 * smooth(-140, -250, x) * (1 + 0.12 * Math.sin(z * 0.017)) + nz(x, z) * 6 * smooth(-140, -175, x);
    const nb = z < -47 ? 270 * smooth(-170, -380, z) + nz(x, z) * 5 * smooth(-170, -200, z) : -99;
    const sb = s > -6 ? 300 * smooth(-6, 140, s) * smooth(60, 160, z) : 0;   // the coast mountains south of the town
    return Math.max(flat, m, wc, nb, sb > 2 ? sb + flat : -99);
  };
  const C = [CX, Hn(CX, CZ), CZ]; const FY = C[1];

  // terrain: warped grid, dense around the town and the hill
  {
    const N = 236, g = new THREE.PlaneGeometry(2, 2, N, N); g.rotateX(-Math.PI / 2);
    const warp = (u, c, a1, a2, k = 3) => c + (u >= 0 ? a1 : a2) * Math.sinh(k * u) / Math.sinh(k);
    const p = g.attributes.position, col = [], c = new THREE.Color();
    const scrub = new THREE.Color(0x7d8a52), green = new THREE.Color(0x5f7d3e), rock = new THREE.Color(0xa7a194), pale = new THREE.Color(0xc4bfb2), pave = new THREE.Color(0xd8ccb4), bed = new THREE.Color(0x3d5a5a);
    for (let i = 0; i < p.count; i++) {
      const x = warp(p.getX(i), 50, 460, 460), z = warp(p.getZ(i), 0, 700, 470), h = Hn(x, z);
      p.setX(i, x); p.setZ(i, z); p.setY(i, h);
      const n = 0.5 + 0.5 * Math.sin(x * 0.13 + z * 0.11) * Math.cos(x * 0.05 - z * 0.07);
      if (h < -1) c.copy(bed);
      else if (h < 2.2) c.copy(pave);
      else { c.copy(scrub).lerp(green, n * 0.7); c.lerp(rock, clamp(clamp((h - 10) / 45) * 0.75 + (n > 0.6 ? 0.25 : 0))); c.lerp(pale, clamp((h - 150) / 120)); }
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const sp = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, 128, 128); let sd = 11; const R_ = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 260; k++) { const v = 140 + R_() * 115 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(R_() * 128, R_() * 128, 2 + R_() * 6, 1.5 + R_() * 4, R_() * 3, 0, 6.3); x.fill(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(200, 200); return t; })();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: sp, vertexColors: true, flatShading: true, roughness: 1 })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }
  const seaTex = waterTexture(); seaTex.repeat.set(420, 420);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshStandardMaterial({ map: seaTex, color: 0xb8dce6, roughness: 0.3, metalness: 0.1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, 300); m.receiveShadow = true; scene.add(m); }

  // ---------------- materials ----------------
  const masonTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#9a9286'; g.fillRect(0, 0, 128, 128); let sd = 3; const R_ = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 6; r++) for (let k = -1; k < 5; k++) { const v = 200 + R_() * 50 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(k * 32 + (r % 2) * 16 + 2, r * 21.33 + 2, 28, 17.3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const wallM = new THREE.MeshStandardMaterial({ map: masonTex, color: 0xe2d8c2, roughness: 0.95 });
  const stepM = kit.mat(0xd9cfba, { unique: true });
  const glowM = kit.mat(0xffd24a, { emissive: 0xffb020, emissiveIntensity: 1.2, unique: true });

  // ---------------- wall runs ----------------
  // resample an XZ polyline every `st` m; each piece is a vertical box sunk into the slope (stepped like the real walls)
  const resample = (pts, st) => { const out = []; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / st)); for (let k = 0; k < n; k++) out.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); } out.push(pts[pts.length - 1]); return out; };
  function wallList(pts, { h = 8, th = 2.6, st = 2.4, sink = 8, minY = null } = {}) {
    const r = resample(pts, st), body = [], merl = [], tops = [];
    for (let i = 1; i < r.length; i++) {
      const [ax, az] = r[i - 1], [bx, bz] = r[i], mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az);
      let g = Math.max(Hn(ax, az), Hn(bx, bz), Hn(mx, mz)); if (minY != null) g = Math.max(g, minY);
      const ry = -Math.atan2(bz - az, bx - ax), top = g + h;
      body.push({ p: [mx, top - (h + sink) / 2, mz], s: [L + 0.35, h + sink, th], ry });
      merl.push({ p: [mx, top + 0.55, mz], s: [L * 0.45, 1.1, th + 0.1], ry });
      tops.push([mx, top, mz]);
    }
    return { body, merl, tops };
  }
  const mkRun = (L, parent = scene) => { const b = instBoxes(parent, wallM, L.body), m = instBoxes(parent, wallM, L.merl); return { b, m, n: L.body.length, set(k) { const c = Math.round(clamp(k) * L.body.length); b.count = c; m.count = c; b.visible = m.visible = c > 0; } }; };
  const inset = 1.6;
  const shoreP = [[Pn[0] + 1.2, Pn[1] + 1.5], [Ps[0] + 0.4, Ps[1] - 1]];
  const riverP = [[Pn[0] + 1.2, Pn[1] + 1.5], [Pe[0], Pe[1] + 1.5]];
  const footP = [[Pe[0], Pe[1] + 1.5], [Ps[0] + 0.4, Ps[1] - 1]];
  const northP = [[Pe[0], Pe[1] + 1.5], [76, -37], [92, -30], [104, -21], [112, -13]];
  const southP = [[Ps[0] + 0.4, Ps[1] - 1], [34, 40], [58, 33], [80, 24], [98, 15], [109, 11]];
  const runShore = mkRun(wallList(shoreP, { h: 9, th: 3.2, minY: 1.2 }));
  const runRiver = mkRun(wallList(riverP, { h: 9, th: 3.2, minY: 1.2 }));
  const runFoot = mkRun(wallList(footP, { h: 7, th: 2.6, minY: 1.2 }));
  const runSouth = mkRun(wallList(southP, { h: 6, th: 2.8 }));
  // north climb split in 3 so a chunk can slide (S7) and thicken (S8)
  const northL = wallList(northP, { h: 6, th: 2.8 });
  const NI0 = Math.round(northL.body.length * 0.34), NI1 = Math.round(northL.body.length * 0.5);
  const nA = { body: northL.body.slice(0, NI0), merl: northL.merl.slice(0, NI0) }, nC = { body: northL.body.slice(NI1), merl: northL.merl.slice(NI1) };
  const runNA = mkRun(nA), runNC = mkRun(nC);
  const chunk = new THREE.Group(); scene.add(chunk);
  const chunkInner = new THREE.Group(); chunk.add(chunkInner);
  const chunkMid = northL.tops[Math.round((NI0 + NI1) / 2)];
  chunk.position.set(chunkMid[0], chunkMid[1] - 6, chunkMid[2]);
  {
    const sl = northL.body.slice(NI0, NI1).map(o => ({ ...o, p: [o.p[0] - chunk.position.x, o.p[1] - chunk.position.y, o.p[2] - chunk.position.z] }));
    const ml = northL.merl.slice(NI0, NI1).map(o => ({ ...o, p: [o.p[0] - chunk.position.x, o.p[1] - chunk.position.y, o.p[2] - chunk.position.z] }));
    instBoxes(chunkInner, wallM, sl); instBoxes(chunkInner, wallM, ml);
  }
  const NN = northL.body.length;
  const setNorth = k => { const c = Math.round(clamp(k) * NN); runNA.set(Math.min(c, NI0) / NI0); chunk.visible = c > NI0; runNC.set(Math.max(0, c - NI1) / Math.max(1, NN - NI1)); };
  // the zigzag up the face between the two climbing walls
  const pN = f => along(northP.map(([x, z]) => [x, 0, z]), f), pS = f => along(southP.map(([x, z]) => [x, 0, z]), f);
  const zin = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[2], b[2], k)];
  const ZIG = [[34, 4]];
  [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.8, 0.88].forEach((f, i) => { const a = pN(f), b = pS(f); ZIG.push(i % 2 ? zin(a, b, 0.18) : zin(b, a, 0.18)); });
  ZIG.push([106, 1]);
  const zigL = wallList(ZIG, { h: 2.6, th: 1.6, st: 2.0, sink: 6 });
  const runZig = mkRun(zigL);
  // steps beside the zigzag (on its left)
  const stepList = []; const stepPts = [];
  {
    const r = resample(ZIG, 0.8);
    for (let i = 1; i < r.length; i++) {
      const [ax, az] = r[i - 1], [bx, bz] = r[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const ox = -dz / L * 2.0, oz = dx / L * 2.0, x = (ax + bx) / 2 + ox, z = (az + bz) / 2 + oz, y = Hn(x, z);
      stepList.push({ p: [x, y - 0.9 + 0.12, z], s: [0.85, 1.8, 2.0], ry: -Math.atan2(dz, dx) });
      stepPts.push([x, y + 0.2, z]);
    }
  }
  const stepsMesh = instBoxes(scene, stepM, stepList);
  const NS = stepList.length;
  const setSteps = k => { stepsMesh.count = Math.round(clamp(k) * NS); stepsMesh.visible = stepsMesh.count > 0; };
  // glowing circuit line (S9): shore -> river -> north climb -> fortress -> south climb
  const circuit = [...[...wallList(shoreP, { h: 9, th: 3.2, minY: 1.2 }).tops].reverse(), ...wallList(riverP, { h: 9, th: 3.2, minY: 1.2 }).tops, ...northL.tops, [CX - 4, FY + 9, CZ - 8], [CX - 4, FY + 9, CZ + 8], ...wallList(southP, { h: 6, th: 2.8 }).tops.reverse()];
  const glowList = []; { for (let i = 1; i < circuit.length; i++) { const a = circuit[i - 1], b = circuit[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.6)); for (let k = 0; k < n; k++) { const f = k / n; glowList.push({ p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f) + 2.2, lerp(a[2], b[2], f)], s: [1.5, 1.5, 1.5] }); } } }
  const glowMesh = instBoxes(scene, glowM, glowList, false); glowMesh.visible = false;
  const NG = glowList.length;

  // ---------------- fortress of St John ----------------
  const fort = new THREE.Group(); fort.position.set(CX, FY, CZ); scene.add(fort);
  {
    const blk = (s, p, m = wallM) => kit.box(fort, s, 0, p, { material: m });
    const FW = 30, FD = 24, FH = 7;
    blk([FW, FH + 12, 3], [0, -12, -FD / 2]); blk([FW, FH + 12, 3], [0, -12, FD / 2]);
    blk([3, FH + 12, FD], [-FW / 2, -12, 0]); blk([3, FH + 12, FD], [FW / 2, -12, 0]);
    blk([FW - 2, 10, FD - 2], [0, -10, 0], kit.mat(0xc8bfa8));
    const ml = [];
    for (let x = -FW / 2 + 1; x <= FW / 2 - 1; x += 2.2) for (const s of [-1, 1]) ml.push({ p: [x, FH + 0.6, s * FD / 2], s: [1.1, 1.2, 3.1] });
    for (let z = -FD / 2 + 2.2; z <= FD / 2 - 2.2; z += 2.2) for (const s of [-1, 1]) ml.push({ p: [s * FW / 2, FH + 0.6, z], s: [3.1, 1.2, 1.1] });
    instBoxes(fort, wallM, ml);
    blk([9, 22, 9], [6, -6, -3]);
    const ml2 = []; for (const [dx, dz] of [[-3.5, -4.5], [0, -4.5], [3.5, -4.5], [-3.5, 4.5], [0, 4.5], [3.5, 4.5], [-4.5, -1.5], [-4.5, 1.5], [4.5, -1.5], [4.5, 1.5]]) ml2.push({ p: [6 + dx, 16.6, -3 + dz], s: [1.2, 1.2, 1.2] }); instBoxes(fort, wallM, ml2);
    const rt = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 20, 14), wallM); rt.position.set(-10, 2, 8); rt.castShadow = rt.receiveShadow = true; fort.add(rt);
    const rr = new THREE.Mesh(new THREE.ConeGeometry(4.4, 4, 14), kit.mat(0xa5523a, { flatShading: true })); rr.position.set(-10, 14, 8); rr.castShadow = true; fort.add(rr);
    kit.box(fort, [0.25, 7, 0.25], 0x4a3a2a, [6, 16, -3]);
    const pen = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1.6, 0), new THREE.Vector3(3.2, -0.8, 0)]), new THREE.MeshStandardMaterial({ color: 0xf2b632, side: THREE.DoubleSide }));
    pen.geometry.computeVertexNormals(); pen.position.set(6.1, 22.8, -3); fort.add(pen); fort.userData.pen = pen;
  }
  const FORT_TOP = FY + 7;

  // ---------------- little church on a ledge ----------------
  const chP = (() => { const a = ZIG[3], b = ZIG[4]; const x = lerp(a[0], b[0], 0.45), z = lerp(a[1], b[1], 0.45); const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [x + dz / L * 7, z - dx / L * 7, -Math.atan2(dz, dx)]; })();
  const church = new THREE.Group(); church.position.set(chP[0], Hn(chP[0], chP[1]), chP[1]); church.rotation.y = chP[2]; scene.add(church);
  {
    kit.box(church, [12, 8, 9], 0x9d968a, [0, -7, 0]);
    kit.box(church, [7, 4.2, 4.4], 0xf0e6d0, [0, 1, 0]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 7.4, 3), kit.mat(0xb0563c, { flatShading: true })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2 + Math.PI / 6 * 0; roof.position.set(0, 5.9, 0); roof.scale.set(1, 1, 0.62); roof.castShadow = true; church.add(roof);
    kit.box(church, [0.6, 2.6, 1.8], 0xf0e6d0, [3.7, 5.2, 0]);
    kit.box(church, [0.7, 1.0, 0.8], 0x2a2420, [3.75, 6.1, 0]);
    kit.box(church, [0.2, 1.8, 1.1], 0x5a3a24, [3.6, 1, 0]);
  }

  // ---------------- town ----------------
  const inTown = (x, z, m = 0) => z > Pn[1] + 1.5 + m && wOf(x, z) < -m - 1 && sOf(x, z) < -m;
  const houses = [], roofs = [], LANE = 8;
  {
    const r = rng(9), PL = [0xf1e8d6, 0xe8dcc0, 0xd9cdb5, 0xefe2c4, 0xe3d3b8, 0xcfc6b8];
    for (let i = -1; i < 9; i++) for (let j = -6; j < 7; j++) {
      const cx = i * LANE + LANE / 2, cz = j * LANE + LANE / 2;
      if (!inTown(cx, cz, 4.5)) continue;
      if (r() < 0.08) continue;
      const w = 5.0 + r() * 0.6, d = 5.0 + r() * 0.6, h = 6 + Math.pow(r(), 1.5) * 8, ox = (r() - 0.5) * 0.6, oz = (r() - 0.5) * 0.6, ry = (r() - 0.5) * 0.14;
      houses.push({ p: [cx + ox, 1.2 + h / 2, cz + oz], s: [w, h, d], ry, c: PL[(r() * PL.length) | 0] });
      roofs.push({ p: [cx + ox, 1.2 + h + 1.1, cz + oz], s: [w * 0.76, 2.2, d * 0.76], ry: ry + Math.PI / 4, c: [0xc0623f, 0xb5573a, 0xcc7048, 0xa84f36][(r() * 4) | 0] });
    }
  }
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 96); for (const y of [14, 48]) for (const x of [10, 38]) { g.fillStyle = '#4b6b4a'; g.fillRect(x, y, 16, 24); g.fillStyle = '#2b2a28'; g.fillRect(x + 4, y + 3, 8, 18); } g.fillStyle = '#5a3a24'; g.fillRect(24, 76, 16, 20); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  instBoxes(scene, new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.9 }), houses);
  {
    const rm = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), kit.mat(0xffffff, { unique: true, flatShading: true }), roofs.length); const d = new THREE.Object3D(), c = new THREE.Color();
    roofs.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry, 0); d.scale.set(o.s[0], o.s[1], o.s[2]); d.updateMatrix(); rm.setMatrixAt(i, d.matrix); rm.setColorAt(i, c.set(o.c)); });
    rm.instanceColor.needsUpdate = true; rm.castShadow = true; scene.add(rm);
  }
  // a bell tower in a square and a few trees on the north bank
  { const r = rng(4); for (let k = 0; k < 70; k++) { const x = -120 + r() * 300, z = -60 - r() * 90; if (Math.abs(z + 53) < 4) continue; kit.tree(scene, [x, Hn(x, z), z], 1.2 + r()); } }
  // north bank houses (modern town)
  { const r = rng(12), hl = [], rl = []; for (let k = 0; k < 90; k++) { const x = -130 + r() * 260, z = -62 - r() * 80; if (Hn(x, z) > 4) continue; const w = 7 + r() * 5, h = 6 + r() * 9; hl.push({ p: [x, 1.4 + h / 2, z], s: [w, h, w * 0.8], ry: (r() - 0.5) * 0.3, c: [0xf1e8d6, 0xe0d6c4, 0xd8d0c4][k % 3] }); rl.push({ p: [x, 1.4 + h + 1, z], s: [w * 0.74, 2, w * 0.6], ry: Math.PI / 4, c: 0xb85a3c }); }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), hl);
    const rm = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), kit.mat(0xffffff, { unique: true, flatShading: true }), rl.length); const d = new THREE.Object3D(), c = new THREE.Color();
    rl.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry, 0); d.scale.set(...o.s); d.updateMatrix(); rm.setMatrixAt(i, d.matrix); rm.setColorAt(i, c.set(o.c)); }); rm.instanceColor.needsUpdate = true; rm.castShadow = true; scene.add(rm); }
  // bridge over the river at the mouth
  kit.box(scene, [8, 1, 12], 0xcfc6b2, [-3, 0.6, -44]);

  // ---------------- gates (S11) ----------------
  const gates = [];
  const mkGate = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 1.2, z); g.rotation.y = ry; scene.add(g);
    kit.box(g, [6, 12, 5], 0, [0, 0, 0], { material: wallM }); kit.box(g, [6.2, 5, 2.4], 0x2a2420, [0, 0, 0]);
    const ml = []; for (const dx of [-2.2, 0, 2.2]) for (const s of [-1, 1]) ml.push({ p: [dx, 12.6, s * 2.2], s: [1.1, 1.2, 0.8] }); instBoxes(g, wallM, ml);
    gates.push(g); return g; };
  { const a = shoreP[0], b = shoreP[1]; mkGate(lerp(a[0], b[0], 0.5) + 0.3, lerp(a[1], b[1], 0.5), -Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2); }
  mkGate(14, Pn[1] + 1.5, 0);
  mkGate(Ps[0] + 3, Ps[1] - 3, 0.5);

  // ---------------- triangle edges (S1) ----------------
  const triRods = [
    kit.rod(scene, [Pn[0], 3, Pn[1]], [Ps[0], 3, Ps[1]], 1.0, 0x7fd0ff, { emissive: 0x3aa0ff, emissiveIntensity: 0.8, unique: true }),
    kit.rod(scene, [Pn[0], 3, Pn[1]], [Pe[0], 3, Pe[1]], 1.0, 0x9ff0e0, { emissive: 0x30c0a0, emissiveIntensity: 0.8, unique: true }),
    kit.rod(scene, [Pe[0], 3, Pe[1]], [Ps[0], 3, Ps[1]], 1.0, 0xffb070, { emissive: 0xff7a20, emissiveIntensity: 0.8, unique: true }),
  ];

  // ---------------- boats, buoys, cars ----------------
  const boats = [];
  const mkBoat = (s, col) => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6 * s, 1.2 * s, 2.4 * s], col, [0, 0, 0]); const bow = new THREE.Mesh(new THREE.ConeGeometry(1.2 * s, 2.4 * s, 4), kit.mat(col)); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(1, 1, 0.5); bow.position.set(4.1 * s, 0.6 * s, 0); g.add(bow);
    kit.box(g, [2.2 * s, 1.4 * s, 1.8 * s], 0xf4f1ea, [-0.8 * s, 1.2 * s, 0]); kit.box(g, [0.12, 5 * s, 0.12], 0xdddddd, [0.8 * s, 1.2 * s, 0]); return g; };
  { const r = rng(21); const BC = [0xffffff, 0x2f5f8a, 0xd8d2c0, 0x3a6b4a, 0xf2f2f2, 0xc24b3a];
    for (let k = 0; k < 26; k++) { const s = 0.8 + r() * 0.9; const g = mkBoat(s, BC[k % BC.length]);
      const moored = k < 12; const x0 = moored ? -14 - (k % 3) * 9 + (k > 5 ? -42 : 0) : -110 + r() * 100, z0 = moored ? -30 + (k % 6) * 13 + (k > 5 ? 120 : 0) : 30 + r() * 360;
      boats.push({ g, x0, z0, sp: moored ? 0 : 2 + r() * 5, dir: r() > 0.5 ? 1 : -1, ph: r() * 6, ry: moored ? 0.1 : (r() > 0.5 ? Math.PI / 2 : -Math.PI / 2) }); } }
  const buoys = []; { const r = rng(31); for (let k = 0; k < 120; k++) { const z = 80 + r() * 300, x = -40 + (r() > 0.5 ? 1 : -1) * (5 + r() * 26); const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), kit.mat(k % 3 ? 0xf5f2ea : 0xff8a3a)); m.position.set(x, 0.25, z); m.castShadow = true; scene.add(m); buoys.push({ m, ph: r() * 6 }); } }
  // hook flight: small fishing boats close to the flight path
  const QUAY = [[8, 220], [6, 90], [Ps[0] - 4, Ps[1] + 2], [Pn[0] - 4.5, Pn[1] + 1], [-3, -44], [-6, -53], [-160, -53]];
  const QLEN = polyLen(QUAY.map(([x, z]) => [x, 0, z]));
  const cars = []; for (let k = 0; k < 16; k++) cars.push({ g: kit.car(scene, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][k % 6]), off: k / 16, dir: k % 2 ? 1 : -1 });
  const QP = QUAY.map(([x, z]) => [x, Math.max(1.0, Hn(x, z)) , z]);

  // ---------------- people ----------------
  const JACK = [0x3d4a6b, 0xa8443a, 0x6c7a44, 0xc9a25a, 0x5a4a6a, 0x2f6f8a, 0xe0e0e0, 0xd07a3a];
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };
  const strollers = []; for (let k = 0; k < 14; k++) strollers.push(soldier(kit, scene, [0, 0, 0], JACK[k % JACK.length], k * 0.9, { hat: false, pants: 0x30303a }));
  const hikers = []; { const r = rng(41); for (let k = 0; k < 7; k++) { const x = 58 + r() * 26, z = -14 + r() * 30; const p = soldier(kit, scene, [x, Hn(x, z), z], 0x2a2a30, k, { hat: true, pants: 0x1c1c22 }); p.scale.setScalar(2.2); p.rotation.y = Math.PI + (r() - 0.5) * 0.6; p.visible = false; hikers.push(p); } }
  const arrows = []; hikers.slice(0, 4).forEach((h, k) => { const a = [h.position.x - 3, h.position.y + 3, h.position.z], b = [30 - k * 3, 12, -6 + k * 8]; const shaft = kit.rod(scene, a, b, 0.4, 0xff4a3a, { emissive: 0xff2a1a, emissiveIntensity: 0.6, unique: true }); const tip = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 8), kit.mat(0xff4a3a, { emissive: 0xff2a1a, emissiveIntensity: 0.6 })); tip.position.set(...b); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); scene.add(tip); arrows.push({ shaft, tip, a, b }); });
  const climbers = []; for (let k = 0; k < 12; k++) climbers.push(soldier(kit, scene, [0, 0, 0], JACK[(k + 3) % JACK.length], k * 1.1, { hat: k % 3 === 0, pants: 0x34343a }));
  const resting = [[-2.5, 0.3], [-1, 2.6], [1.5, 2.8]].map(([dx, dz], k) => { const p = soldier(kit, church, [dx, 0, dz + 0.3], JACK[k + 2], k, { hat: false }); p.rotation.y = -Math.PI / 2; return p; });
  // the lost visitor in the maze (S12), path along the lanes
  const lost = soldier(kit, scene, [0, 0, 0], 0xff7a2a, 2, { hat: true, pants: 0x223355 }); lost.scale.setScalar(1.7);
  const mapP = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshStandardMaterial({ color: 0xf3e7c6, side: THREE.DoubleSide })); mapP.position.set(0.45, 1.25, 0); mapP.rotation.y = Math.PI / 2; lost.userData.body.add(mapP);
  const MAZE = [[32, -24], [32, -16], [24, -16], [24, -8], [32, -8], [32, 0], [24, 0], [24, -8], [16, -8], [16, 0], [16, 8], [24, 8], [24, 16]].map(([x, z]) => [x, 1.2, z]);
  const MLEN = polyLen(MAZE);
  const trail = []; for (let k = 0; k < 90; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.35, 8), kit.mat(0xff4a3a, { emissive: 0xff2a1a, emissiveIntensity: 0.5 })); m.rotation.x = -Math.PI / 2; const q = along(MAZE, k / 89); m.position.set(q[0], 1.3, q[2]); scene.add(m); trail.push(m); }

  // ---------------- seagulls (S14) ----------------
  const gulls = []; { const r = rng(61); for (let k = 0; k < 11; k++) { const g = new THREE.Group(); scene.add(g); g.visible = false;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(0xffffff)); b.scale.set(1.5, 0.7, 0.7); g.add(b);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0xffffff)); hd.position.set(0.75, 0.2, 0); g.add(hd);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), kit.mat(0xf2b632)); bk.rotation.z = -Math.PI / 2; bk.position.set(1.08, 0.18, 0); g.add(bk);
      const wings = []; for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(0, 0.15, 0.2 * s); const w = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 1.5), kit.mat(0x9aa3ad)); w.position.z = 0.75 * s; piv.add(w); piv.userData.side = s; wings.push(piv); g.add(piv); }
      gulls.push({ g, wings, r: 1.4 + r() * 1.6, h: 0.8 + r() * 2.2, w: (r() > 0.4 ? 1 : -1) * (1.6 + r() * 1.2), ph: r() * 6.28, d: r() * 0.9, from: new THREE.Vector3((r() - 0.5) * 80, 20 + r() * 25, -40 - r() * 30) }); } }

  // ---------------- Gus ----------------
  const GS = 0.5, GCS = 0.62;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  // tin can held in front of the beak, string to the zigzag
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12), kit.mat(0xb9c0c8, { metalness: 0.6, roughness: 0.35 })); can.rotation.z = Math.PI / 2; can.position.set(1.35, 1.43, 0); gus.add(can);
  const bSeeds = kit.bubble(scene, 'I said SEEDS!', [0, 0, 0], 0.62), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bSeeds, bNext].forEach(b => (b.visible = false));
  const GUS_P = new THREE.Vector3(CX - 15.2, FORT_TOP + 1.25, CZ + 4.2);   // west curtain, wall walk
  const GF = new THREE.Vector3(CX - 15.5, FORT_TOP + 1.25, CZ - 4);      // final: on the west parapet merlon
  kit.box(scene, [2.6, 0.12, 2.0], 0, [GF.x, GF.y - 0.12, GF.z], { material: wallM }); kit.box(scene, [2.4, 0.12, 1.8], 0, [GUS_P.x, GUS_P.y - 0.12, GUS_P.z], { material: wallM });
  // the string: from Gus's can down along the zigzag tops
  const stringPts = [[GUS_P.x + 0.2, GUS_P.y + 0.75, GUS_P.z], [CX - 17, FORT_TOP - 1, CZ + 2], ...[...zigL.tops].reverse().filter((_, i) => i % 6 === 0).map(p => [p[0], p[1] + 1.6, p[2]])];
  const strRods = []; for (let i = 1; i < stringPts.length; i++) strRods.push(kit.rod(scene, stringPts[i - 1], stringPts[i], 0.07, 0xf4efe2));
  const SLEN = strRods.length;

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED_L = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  H('KOTOR, MONTENEGRO', 0.15, T0(1), 1.12, 0.9);
  H('TINY TOWN', wTiny - 0.1, wMtn0 - 0.1, 0.74, 1.2, 0, GOLD);
  H('BAY + MOUNTAIN', wMtn0 - 0.15, T0(1), 0.74, 1.1, 0, GOLD);
  H('A TRIANGLE', wTri - 0.1, T0(2), 1.12, 1.2, 0, GOLD);
  H('SEA', wSea - 0.05, wRiver - 0.05, 0.74, 1.3, 0, BLUE);
  H('RIVER', wRiver - 0.05, wMtn1 - 0.05, 0.74, 1.3, 0, { color: '#a8ffe8' });
  H('MOUNTAIN', wMtn1 - 0.05, T0(2), 0.74, 1.3, 0, { color: '#ffc08a' });
  H('WALL AROUND IT', wWall - 0.1, T0(3), 1.12, 1.1);
  H('ALONG THE SHORE', wShore - 0.1, T0(3), 0.74, 1.0, 0, GOLD);
  H('MOUNTAIN ABOVE', wLooms - 0.1, T0(4), 1.12, 1.1, 0, RED_L);
  H('WALK RIGHT IN', wWalk - 0.1, T0(4), 0.74, 1.1, 0, RED_L);
  H("DON'T STOP", wTwist + 0.3, T0(5), 1.12, 1.15);
  H('GO UP!', wSend - 0.1, T0(5), 0.74, 1.4, 0, GOLD);
  H('ZIGZAG', wZig - 0.1, T0(6), 1.12, 1.4, 0, GOLD);
  H('NOBODY ABOVE YOU', wNobody - 0.1, T0(6), 0.74, 1.0);
  H('≈260 M', w260 - 0.1, T0(7), 1.12, 1.4, 0, GOLD);
  H("ST JOHN'S FORTRESS", wFort - 0.3, T0(7), 0.74, 0.95);
  H('SLIDING DOWNHILL', wSlide - 0.3, T0(8), 1.12, 1.05, 0, RED_L);
  H('2–16 M THICK', w16 - 0.2, T0(9), 1.12, 1.2, 0, GOLD);
  H('UP TO 20 M TALL', w20 - 0.1, T0(9), 0.74, 1.1);
  H('≈4.5 KM OF WALL', w45 - 0.1, T0(10), 1.12, 1.1, 0, GOLD);
  H('≈1,350 STEPS', wSteps0 - 0.1, T0(10), 0.74, 1.2, 0, GOLD);
  H('LITTLE CHURCH', wChurch - 0.1, T0(11), 1.12, 1.1);
  H('BREATHER', wBreath - 0.1, T0(11), 0.74, 1.1, 0, GOLD);
  H('3 GATES', wThree - 0.1, T0(12), 1.12, 1.4, 0, GOLD);
  H('A MAZE', wMaze - 0.1, T0(13), 1.12, 1.4, 0, GOLD);
  H('LOST?', wLose - 0.1, T0(13), 0.74, 1.3, 0, RED_L);
  H('≈1,000 YEARS', wThou - 0.1, T0(14), 1.12, 1.3, 0, GOLD);
  const centL = []; for (let c = 9; c <= 19; c++) centL.push(H(`${c}TH CENTURY`, 1e9, 1e9, 0.74, 1.0));
  H('1979', w1979 - 0.1, T0(TITLE), 1.12, 1.4, 0, GOLD);
  H('WORLD HERITAGE', wHer - 0.3, T0(TITLE), 0.74, 1.1);
  H('KOTOR CITY WALLS', T0(TITLE) + 0.4, T0(LAST), 1.12, 1.05);
  H('Kotor · Montenegro', T0(TITLE) + 0.9, T0(LAST), 0.74, 0.8);
  // century counter (S13): one label at a time between "ninth" and "nineteenth"
  { const a = wNinth - 0.1, b = Math.max(w19 + 0.2, a + 1.2); centL.forEach((s, i) => { const e = hud.find(h => h.s === s); e.a = a + (b - a) * i / 11; e.b = i === 10 ? T0(14) : a + (b - a) * (i + 1) / 11; }); }

  // ---------------- timeline ----------------
  let curSi = 0;
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(si >= TITLE ? prog(t, T0(TITLE) - 0.3, 1.6) : 0);
    seaTex.offset.set(t * 0.03, t * 0.012);

    // --- walls by sentence ---
    let kLoop = 1, kClimb = 1, kZig = 1;
    if (si < 2) kLoop = 0; else if (si === 2) kLoop = prog(t, wWall - 0.4, Math.max(1.0, wShore - wWall + 0.6), ease.inOut);
    if (si < 4) kClimb = 0; else if (si === 4) kClimb = prog(t, wSend - 0.3, Math.max(1.2, T0(5) - wSend + 0.2), ease.inOut);
    if (si < 5) kZig = 0; else if (si === 5) kZig = prog(t, T0(5) - 0.1, D(5) * 0.85, ease.inOut);
    let kFort = si < 6 ? 0 : si === 6 ? popK(t, w260 - 0.2, 0.5) : 1;
    if (si === 13) {   // time-lapse: everything regrows over a thousand years
      const k = prog(t, T0(13) + 0.2, D(13) - 0.6, ease.linear);
      kLoop = clamp(k / 0.25); kClimb = clamp((k - 0.2) / 0.3); kZig = clamp((k - 0.45) / 0.35); kFort = clamp((k - 0.78) / 0.15);
    }
    runShore.set(kLoop); runRiver.set(kLoop); runFoot.set(kLoop);
    runSouth.set(kClimb); setNorth(kClimb); runZig.set(kZig); setSteps(kZig);
    fort.visible = kFort > 0.01; fort.scale.set(1, Math.max(0.01, kFort), 1);
    fort.userData.pen.rotation.y = Math.sin(t * 5) * 0.3;
    church.visible = kZig > 0.4;
    // gates
    gates.forEach((g, i) => { const k = si < 11 ? 0 : si === 11 ? popK(t, wThree - 0.5 + i * 0.25, 0.4) : 1; g.visible = k > 0.01 && kLoop > 0.9; g.scale.setScalar(Math.max(0.01, k)); });
    // triangle edges
    triRods.forEach((r, i) => { const a = [wSea, wRiver, wMtn1][i] - 0.2; kit.growRod(r, si === 1 ? prog(t, a, 0.6, ease.out) : si === 2 ? 1 - prog(t, T0(2) + 0.6, 0.8) : 0); });
    // chunk: slide (S7), thicken (S8)
    chunk.position.set(chunkMid[0], chunkMid[1] - 6, chunkMid[2]); chunkInner.rotation.set(0, 0, 0); chunkInner.scale.set(1, 1, 1); chunkInner.position.set(0, 0, 0);
    if (si === 7) { const k = prog(t, wSlide - 0.9, 1.4, ease.in); chunk.position.x -= k * 9; chunk.position.y -= k * 10; chunkInner.rotation.z = k * 0.25; chunkInner.position.y = Math.sin(t * 40) * 0.12 * (k > 0 && k < 1 ? 1 : 0); }
    if (si === 8) { const k = prog(t, wHeavy - 0.2, 1.0, ease.back); chunkInner.scale.set(1, 1 + 0.45 * k, 1); chunkInner.children.forEach(m => { m.scale.set(1, 1, 1 + 1.6 * k); }); }
    else chunkInner.children.forEach(m => m.scale.set(1, 1, 1));
    dust.forEach((d, n) => { const vis = si === 7 && t > wSlide - 0.6; d.m.visible = vis; if (!vis) return; const k = clamp((t - wSlide + 0.6 - d.d) / 1.4); d.m.position.set(chunkMid[0] - 4 + d.x - k * 5, chunkMid[1] - 5 + k * 6 * d.u, chunkMid[2] + d.z); d.m.scale.setScalar(Math.max(0.01, k * d.s)); });
    rocks.forEach((r, n) => { const vis = si === 7 && t > wSlide - 0.5 + r.d; r.m.visible = vis; if (!vis) return; const k = (t - wSlide + 0.5 - r.d); const x = chunkMid[0] - 2 - k * 9, z = chunkMid[2] + r.z + k * r.dz; r.m.position.set(x, Hn(x, z) + 0.8 + Math.abs(Math.sin(k * 7 + r.d * 9)) * 1.4, z); r.m.rotation.set(k * 9, k * 5, 0); });
    gauges.forEach(g => (g.visible = si === 8));
    if (si === 8) { kit.growRod(gauges[0], prog(t, w16 - 0.3, 0.6, ease.out)); kit.growRod(gauges[1], prog(t, w20 - 0.3, 0.6, ease.out)); }
    // glow circuit (S9)
    glowMesh.visible = si === 9; if (si === 9) glowMesh.count = Math.max(1, Math.round(prog(t, T0(9) + 0.1, Math.max(1.5, wSteps0 - T0(9) - 0.4), ease.inOut) * NG));
    // hikers & arrows (S3), retreat in S5
    hikers.forEach((h, n) => { h.visible = si === 3 && t > wLooms - 0.6 + n * 0.08; if (h.visible) { resetPose(h.userData); h.userData.walk(t, true, 6); h.userData.arms[0].rotation.z = -0.3; } });
    arrows.forEach((a, n) => { const k = si === 3 ? prog(t, wWalk - 0.4 + n * 0.12, 0.6, ease.out) : 0; kit.growRod(a.shaft, k); a.tip.visible = k > 0.97; });
    // boats, buoys
    boats.forEach(b => { const x = b.x0, z = b.sp ? ((b.z0 + b.dir * b.sp * t - 30 + 400) % 400) + 30 : b.z0; b.g.position.set(x + Math.sin(t * 0.7 + b.ph) * 0.3, 0.3 + Math.sin(t * 1.6 + b.ph) * 0.12, z); b.g.rotation.set(Math.sin(t * 1.3 + b.ph) * 0.04, b.sp ? (b.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : b.ry, Math.sin(t * 1.1 + b.ph) * 0.05); });
    buoys.forEach(b => { b.m.position.y = 0.2 + Math.sin(t * 2 + b.ph) * 0.15; });
    cars.forEach(c => { const f = (((c.off + c.dir * t * 11 / QLEN) % 1) + 1) % 1; const q = along(QP, f), q2 = along(QP, Math.min(1, f + 0.003)); const ry = -Math.atan2(q2[2] - q[2], q2[0] - q[0]) + (c.dir < 0 ? Math.PI : 0); c.g.position.set(q[0] + Math.sin(ry) * 1.3 * c.dir, q[1], q[2] + Math.cos(ry) * 1.3 * c.dir); c.g.rotation.y = ry; });
    // strollers on the quay and along the river wall
    strollers.forEach((p, n) => { const f = (((n / 14) + (n % 2 ? 1 : -1) * t * 1.3 / QLEN) % 1 + 1) % 1; const q = along(QP.slice(1, 5), f), q2 = along(QP.slice(1, 5), Math.min(1, f + 0.004)); const ry = -Math.atan2(q2[2] - q[2], q2[0] - q[0]) + (n % 2 ? 0 : Math.PI); p.position.set(q[0] + 3.2 + (n % 3) * 0.8, q[1], q[2]); p.rotation.y = ry; p.userData.walk(t, true, 7); });
    // climbers on the steps
    climbers.forEach((p, n) => { const vis = kZig > 0.99 && si >= 8 && si <= 10; p.visible = vis; if (!vis) return; const f = ((n / 12 + t * 0.006 * (n % 2 ? 1 : 0.8)) % 1); const q = along(stepPts, f), q2 = along(stepPts, Math.min(1, f + 0.002)); p.position.set(q[0], q[1] - 0.05, q[2]); p.rotation.y = -Math.atan2(q2[2] - q[2], q2[0] - q[0]); p.userData.walk(t, true, 6); });
    resting.forEach((p, n) => { resetPose(p.userData); p.userData.arms[n % 2].rotation.z = -1.2 + Math.sin(t * 3 + n) * 0.3; });
    // lost visitor
    lost.visible = si === 12;
    trail.forEach((m, k) => (m.visible = false));
    if (si === 12) { const k = prog(t, T0(12) - 0.1, D(12), ease.linear); const q = along(MAZE, k), q2 = along(MAZE, Math.min(1, k + 0.01)); lost.position.set(q[0], 1.2, q[2]); lost.rotation.y = -Math.atan2(q2[2] - q[2], q2[0] - q[0]); resetPose(lost.userData); lost.userData.walk(t, true, 8); lost.userData.arms[0].rotation.z = -1.1; trail.forEach((m, j) => (m.visible = j / 89 < k)); }
    // sun sweep in the time-lapse
    if (si === 13) { const k = prog(t, T0(13), D(13), ease.linear); const a = lerp(-1.1, 1.1, (k * 3) % 1); sun.position.set(Math.sin(a) * 220, 120 + Math.cos(a) * 90, 140); }
    else if (si < TITLE) sun.position.set(120, 200, 140);
    // gulls
    gulls.forEach((g, n) => { const vis = si === 14 && t > wGulls - 0.9 + g.d * 0.4; g.g.visible = vis; if (!vis) return;
      const k = clamp((t - (wGulls - 0.9 + g.d * 0.4)) / 1.1); const a = g.ph + (t - wGulls) * g.w;
      const orbit = new THREE.Vector3(GUS_P.x + 2.6 + Math.cos(a) * g.r, GUS_P.y + g.h, GUS_P.z - 2.2 + Math.sin(a) * g.r);
      const p = g.from.clone().add(GUS_P).lerp(orbit, ease.out(k)); g.g.position.copy(p);
      g.g.rotation.set(0, -a - Math.sign(g.w) * Math.PI / 2 * (k > 0.9 ? 1 : 0) + (k <= 0.9 ? Math.atan2(orbit.z - p.z, -(orbit.x - p.x)) * 0 : 0), Math.sign(g.w) * 0.25);
      g.wings.forEach(w => (w.rotation.x = Math.sin(t * 14 + n) * 0.8 * w.userData.side)); });
    // string
    strRods.forEach((r, i) => { const k = si === 14 ? clamp(prog(t, wStrings - 0.2, 1.4, ease.out) * SLEN - (SLEN - 1 - i)) : 0; kit.growRod(r, k); });

    // --- Gus ---
    gus.visible = si === 14 || si === LAST;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    can.visible = si === 14;
    if (si === 14) {
      gus.scale.setScalar(GCS); gus.position.copy(GUS_P);
      const shout = t > wStrings && t < wGulls - 0.3;
      gus.rotation.set(0, 3.9 + (shout ? Math.sin(t * 9) * 0.05 : 0), shout ? -0.12 : 0);
      foldWings();
      if (t > wGulls - 0.2) { gus.rotation.y = 3.9 + Math.sin(t * 6) * 0.5; gusWings.forEach(w => (w.rotation.x = Math.sin(t * 20) * 0.6 * w.userData.side)); gus.position.y += Math.abs(Math.sin(t * 8)) * 0.08; }
    } else if (si === LAST) {
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6, GF.z - (1 - k) * 2.5);
      const aCam = lastA(clamp((t - T0(LAST)) / (END - T0(LAST))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.45 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });
  // dust puffs and rolling stones for the slide
  var dust = []; { const r = rng(71); const m0 = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, transparent: true, opacity: 0.75, roughness: 1, flatShading: true, depthWrite: false }); for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m0); m.visible = false; scene.add(m); dust.push({ m, x: (r() - 0.5) * 10, z: (r() - 0.5) * 10, u: r(), s: 1.2 + r() * 2, d: r() * 0.6 }); } }
  var rocks = []; { const r = rng(72); for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 + r() * 0.5, 0), kit.mat(0xcfc4ae, { flatShading: true })); m.castShadow = true; m.visible = false; scene.add(m); rocks.push({ m, z: (r() - 0.5) * 8, dz: (r() - 0.5) * 4, d: r() * 0.7 }); } }
  // gauges for S8 (thickness across the chunk, height up its end)
  var gauges = [];
  {
    const a = northL.body[NI1 - 1], ry = a.ry, top = northL.tops[NI1 - 1];
    const nx = Math.sin(ry), nzv = Math.cos(ry);   // across-wall direction
    const ex = top[0] + 2.5 * Math.cos(-ry) * 0, base = [top[0], top[1] + 3.2, top[2]];
    gauges.push(kit.rod(scene, [base[0] - nx * 4.2, base[1], base[2] - nzv * 4.2], [base[0] + nx * 4.2, base[1], base[2] + nzv * 4.2], 0.25, 0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.8, unique: true }));
    gauges.push(kit.rod(scene, [top[0] + nx * 4.6, top[1] - 7, top[2] + nzv * 4.6], [top[0] + nx * 4.6, top[1] + 3, top[2] + nzv * 4.6], 0.25, 0xffd24a, { emissive: 0xffb020, emissiveIntensity: 0.8, unique: true }));
    gauges.forEach(g => (g.visible = false));
  }

  // ---------------- camera ----------------
  const lastA = u => lerp(Math.PI / 2 - 0.7, Math.PI / 2 + 0.6, u);   // camera east of Gus, looking west over the bay
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bSeeds, curSi === 14 && t > wInstead - 0.1 ? popK(t, wInstead - 0.1, 0.3) : 0);
    bSeeds.position.copy(gus.position).addScaledVector(_u, 1.5).addScaledVector(_r, 0.1);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        cam = cam.clone(); cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / cam.aspect)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        const xs = [], ys = [], v = new THREE.Vector3(); gus.updateMatrixWorld(true); gus.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam); xs.push(v.x); ys.push(v.y); } });
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% top=${((1 - Math.max(...ys)) / 2 * 100).toFixed(1)}% bottom=${((1 - Math.min(...ys)) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.03 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r.pos[2] + Math.cos(t * 1.6) * A], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const above = (p, m = 3) => [p[0], Math.max(p[1], Hn(p[0], p[2]) + m), p[2]];
  // S0 hook: skim the bay between the cliffs, boats and buoys whipping past, toward the town under the mountain
  dir.follow(0, (t, u) => {
    const z = lerp(330, 95, ease.linear(u)), x = -40 + Math.sin(u * 3.2) * 6;
    return { pos: [x, 3.2 + 16 * ease.in(u) + Math.sin(t * 4.1) * 0.15, z], look: [lerp(-30, 40, ease.inOut(u)), lerp(6, 45, ease.inOut(u)), z - 70] };
  });
  // S1-S2: high orbit over the triangle; descend toward the wall as it rises
  dir.follow(T0(1), (t, u) => { const k = (t - T0(1)) / span(1, 2); const a = lerp(-0.9, 0.35, ease.inOut(k)), R = lerp(110, 62, ease.inOut(k)); return { pos: [24 + Math.sin(a) * R * -1, lerp(120, 38, ease.inOut(k)), 4 + Math.cos(a) * R], look: [lerp(28, 18, k), lerp(0, 5, k), lerp(2, 6, k)] }; });
  // S3: from the rooftops, tilt up the cliff to the figures above
  dir.follow(T0(3), (t, u) => ({ pos: seg([6, 24, 24], [24, 36, 14], ease.inOut(u)), look: seg([40, 8, 2], [72, 60, 4], ease.inOut(clamp(u * 1.3))) }));
  // S4-S5: ride up with the growing walls, then the zigzag
  dir.follow(T0(4), (t, u) => {
    const k = (t - T0(4)) / span(4, 5);
    if (t < T0(5)) { const kc = prog(t, wSend - 0.3, Math.max(1.2, T0(5) - wSend + 0.2), ease.inOut); const tip = along(southP.map(([x, z]) => [x, Hn(x, z) + 6, z]), kc); return { pos: above([tip[0] - 38, tip[1] + 16, tip[2] + 34], 6), look: [tip[0] + 6, tip[1], tip[2] - 8] }; }
    const kz = prog(t, T0(5) - 0.1, D(5) * 0.85, ease.inOut), zp = along(zigL.tops, kz);
    return { pos: above([zp[0] - 52, zp[1] + 22, zp[2] + 30], 6), look: [zp[0] + 4, zp[1], zp[2] - 2] };
  });
  // S6: orbit the summit as the fortress pops
  dir.follow(T0(6), (t, u) => { const a = lerp(-1.9, -0.9, u), R = lerp(52, 40, u); return { pos: above([CX + Math.sin(a) * R, FY + lerp(14, 22, u), CZ + Math.cos(a) * R], 4), look: [CX, FY + 6, CZ] }; });
  // S7: beside the north wall chunk as it slips
  { const m = chunkMid; dir.follow(T0(7), (t, u) => ({ pos: above([m[0] - 20 - u * 3, m[1] + 2 - u * 2, m[2] + 22 - u * 4], 3), look: [m[0] - 4 * u, m[1] - 3 - 5 * u, m[2]] }), 0.8); }
  // S8: orbit the wall end as it grows heavy, gauges
  { const top = northL.tops[NI1 - 1]; dir.follow(T0(8), (t, u) => { const a = lerp(-1.0, -2.0, u), R = lerp(28, 21, u); return { pos: above([top[0] + Math.sin(a) * R, top[1] + lerp(9, 5, u), top[2] + Math.cos(a) * R], 3), look: [top[0], top[1] - 1, top[2]] }; }, 0.7); }
  // S9: wide high view as the circuit glows, then swoop down onto the steps
  { const sp = stepPts[Math.round(NS * 0.15)], sp2 = stepPts[Math.round(NS * 0.2)];
    dir.follow(T0(9), (t, u) => {
      const kA = clamp((t - T0(9)) / Math.max(1.5, wSteps0 - T0(9) - 0.2));
      if (kA < 1) return { pos: [lerp(-120, -90, kA), lerp(190, 160, kA), lerp(140, 110, kA)], look: [60, 40, 0] };
      const k = clamp((t - (T0(9) + Math.max(1.5, wSteps0 - T0(9) - 0.2))) / 1.2), e = ease.out(k);
      const nearP = [sp[0] - 5, sp[1] + 2.6, sp[2] + 3.5];
      return { pos: seg([-90, 160, 110], nearP, e).map((v, i) => v + (i === 0 ? k * 2 : 0)), look: seg([60, 40, 0], [sp2[0], sp2[1] + 1, sp2[2]], e) };
    }, 0.4); }
  // S10: drift past the little church on its ledge
  { const p = church.position; dir.follow(T0(10), (t, u) => ({ pos: above([p.x - 26 + u * 6, p.y + 9 - u * 2, p.z + 20 - u * 6], 3), look: [p.x, p.y + 2, p.z] }), 0.6); }
  // S11: orbit over the town as the three gates pop
  dir.follow(T0(11), (t, u) => { const a = lerp(-0.6, 0.1, u), R = lerp(85, 72, u); return { pos: [20 - Math.sin(a) * R, lerp(55, 45, u), 4 + Math.cos(a) * R], look: [20, 2, 0] }; });
  // S12: top-down over the maze, following the lost visitor
  dir.follow(T0(12), (t, u) => { const k = prog(t, T0(12) - 0.1, D(12), ease.linear); const q = along(MAZE, k); return { pos: [q[0] - 4, 34 - u * 6, q[2] + 9], look: [q[0], 1.2, q[2]] }; }, 0.3);
  // S13: time-lapse orbit from over the bay
  dir.follow(T0(13), (t, u) => { const a = lerp(-1.0, -0.2, u), R = lerp(210, 180, u); return { pos: [60 - Math.sin(-a) * R, lerp(110, 95, u), Math.cos(a) * R], look: [70, 45, 0] }; });
  // S14: follow the string up the zigzag to Gus, then close on him as the gulls arrive
  dir.follow(T0(14), (t, u) => {
    const kA = prog(t, T0(14), Math.max(1.6, wSeeds - T0(14)), ease.inOut);
    const gp = [GUS_P.x, GUS_P.y + 0.9, GUS_P.z];
    const p0 = [CX - 78, FY + 6, CZ + 46], l0 = [CX - 20, FY - 4, CZ];
    const p1 = [GUS_P.x - 3.0, GUS_P.y + 0.9, GUS_P.z + 2.3], l1 = [gp[0] + 0.5, gp[1] + 0.6, gp[2] - 0.4];
    return { pos: seg(p0, p1, kA), look: seg(l0, l1, kA) };
  }, 0.5);
  // S15: crane from the bay up to the whole zigzag and the fortress
  dir.follow(T0(15), (t, u) => ({ pos: seg([-60, 8, 90], [-40, 120, 110], ease.inOut(u)), look: seg([20, 10, 0], [85, 70, 0], ease.inOut(u)) }));
  // TITLE: golden orbit
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(-0.8, -0.25, u), R = lerp(190, 165, u); return { pos: [60 - Math.sin(-a) * R * 1.1, lerp(105, 85, u), Math.cos(a) * R], look: [70, 48, 0] }; });
  // LAST: Gus on the fortress parapet, camera gliding alongside
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = lastA(u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.68) };
  }, 0.75);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wTiny, wTri, wWall, wLooms, wSend, wZig, w260, wSlide, w16, w20, w45, wSteps0, wChurch, wThree, wMaze, wThou, wGulls, w1979, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < END && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: w260, type: 'thud' }, { t: wSlide, type: 'thud' }, { t: wHeavy, type: 'thud' }, { t: wInstead, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

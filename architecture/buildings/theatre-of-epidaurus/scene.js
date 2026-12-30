// Theatre of Epidaurus — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Orchestra centre at the origin (y = 0, radius 10). The seating bowl opens toward +z and climbs
// the hillside toward -z. Angles: th = atan2(x, -z) (0 = straight up the bowl, +/- HALF = the two ends).
// Lathe angle phi = PI + th (three.js lathe: x = r sin(phi), z = r cos(phi)).
// Lower tier: 34 rows (tread 0.8, rise 0.42); walkway 2.2 m; upper tier: 21 rows (tread 0.8, rise 0.52, steeper).
import { instBoxes, puffs, folk, withFollow, placeHud, wbox, limestoneTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0;
  const T1 = i => (S[i + 1] ? S[i + 1].t0 : END);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < T1(i) ? w.s : T0(i) + d; };
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < T1(b);
  scene.fog.near = 500; scene.fog.far = 2600;
  camera.far = 5000; camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const w14k = wAt(/^14/, 0, 1.0), wSpeak = wAt(/^speaker/i, 0, 4.2);
  const w2300 = wAt(/^2/, 1, 0.3), wStone = wAt(/^stone/i, 1, 3.0), wHill = wAt(/^hill/i, 1, 3.6);
  const wField = wAt(/^field/i, 2, 1.6), wCrowd = wAt(/^crowd/i, 2, 2.4), wActor2 = wAt(/^actor/i, 2, 3.0);
  const wHead = wAt(/^head/i, 3, 3.0);
  const wHollow = wAt(/^hollow/i, 4, 1.6), wStep = wAt(/^step/i, 4, 2.8);
  const wOver = wAt(/^over/i, 5, 1.0), wStage5 = wAt(/^stage/i, 5, 2.9);
  const wFull = wAt(/^full/i, 6, 0.8), wBehind = wAt(/^behind/i, 6, 2.2);
  const wHalf = wAt(/^half/i, 7, 1.6), w20 = wAt(/^20/, 7, 3.0);
  const wBounce = wAt(/^bounce/i, 8, 1.2), wSlope = wAt(/^slope/i, 8, 2.9);
  const wWalk = wAt(/^walkway/i, 9, 1.4), wUpper = wAt(/^upper/i, 9, 2.2);
  const w55 = wAt(/^55/, 10, 0.4), w34 = wAt(/^34/, 10, 1.3), w21 = wAt(/^21/, 10, 2.2);
  const wTwist = wAt(/^twist/i, 11, 0.6), wMurmur = wAt(/^murmur/i, 11, 2.2), wDrown = wAt(/^drown/i, 11, 3.4);
  const w2007 = wAt(/^2007/, 12, 0.3), wFix = wAt(/^fix/i, 12, 3.2);
  const wRidged = wAt(/^ridged/i, 13, 1.0), wLow = wAt(/^low/i, 13, 2.2), w500 = wAt(/^500/, 13, 3.2);
  const wHigher = wAt(/^higher/i, 14, 0.4), wBack14 = wAt(/^back/i, 14, 1.4), wFilter = wAt(/^filter/i, 14, 3.4);
  const wEar = wAt(/^earmuff/i, 15, 0.6), wOnly = wAt(/^only/i, 15, 2.4), wCant = wAt(/^can/i, 15, 2.9);
  const wCoin = wAt(/^coin/i, 16, 1.9), wDrop = wAt(/^dropped/i, 16, 2.2), wHeard = wAt(/^heard/i, 16, 2.9), wTop = wAt(/^top/i, 16, 3.5);
  const wBarely = wAt(/^barely/i, 17, 1.2), wStrong = wAt(/^strong/i, 17, 2.2), wUp = wAt(/^up/i, 17, 3.4);
  const wStands = wAt(/^stand/i, 18, 1.5), wToday = wAt(/^today/i, 18, 3.4);

  // ---------------- geometry of the bowl ----------------
  const HALF = 1.78;                     // half-span of the seating (~102 deg: slightly more than a half circle)
  const RO = 10, R0 = 11, TR = 0.8, RL = 0.42, RU = 0.52, NL = 34, NU = 21, NR = NL + NU;
  const DZ0 = R0 + NL * TR, DZ1 = DZ0 + 2.2, HDZ = NL * RL; // walkway radii, walkway height
  const rowR = i => (i < NL ? R0 + i * TR : DZ1 + (i - NL) * TR);
  const rowH = i => (i < NL ? (i + 1) * RL : HDZ + 0.6 + (i - NL + 1) * RU);
  const RIM = DZ1 + NU * TR, HRIM = rowH(NR - 1);
  const seatTop = d => { if (d < R0) return 0; if (d < DZ0) return (Math.floor((d - R0) / TR) + 1) * RL; if (d < DZ1) return HDZ; if (d < RIM) return HDZ + 0.6 + (Math.floor((d - DZ1) / TR) + 1) * RU; return HRIM; };
  const sSmooth = d => d < R0 ? 0 : d < DZ0 ? (d - R0) * RL / TR : d < DZ1 ? HDZ : d < RIM ? HDZ + 0.6 + (d - DZ1) * RU / TR : HRIM;
  const thOf = (x, z) => Math.atan2(x, -z);
  const P = (th, d, y = 0) => [d * Math.sin(th), y, -d * Math.cos(th)];
  const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const nz = (x, z) => Math.sin(x * 0.05 + z * 0.031) * 1.6 + Math.sin(x * 0.13 - z * 0.09) * 0.7 + Math.sin(z * 0.021 - x * 0.017) * 2.2;
  // hillside terrain height (the hollow sits just under the stone rows)
  const terrainH = (x, z) => {
    const d = Math.hypot(x, z), th = Math.abs(thOf(x, z));
    const edge = sstep(0, 160, 560 - Math.max(Math.abs(x), Math.abs(z)));
    const hb = z < 0 ? Math.min(-z * 0.42, 30 + (-z - 71) * 0.12) : 0;
    let h;
    if (d < RO + 0.6) h = -0.25;
    else if (th <= HALF && d < RIM) h = Math.max(0, sSmooth(d) - 0.9) * (1 - sstep(HALF - 0.4, HALF - 0.12, th));
    else {
      const af = 1 - sstep(HALF - 0.02, HALF + 0.32, th);
      const M = d < RIM ? 0 : d < RIM + 3 ? HRIM + 0.4 : HRIM + 0.4 - (d - RIM - 3) * 0.33;
      h = Math.max(hb, af * Math.max(0, M), 0);
      if (d > RIM + 6 || z < -RIM) h += nz(x, z) * sstep(RIM + 6, RIM + 40, d);
      h = Math.max(0, h);
    }
    return h * edge;
  };

  // ---------------- materials ----------------
  const stoneT = limestoneTex(5);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneT, vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
  const rowHi = new THREE.MeshStandardMaterial({ map: stoneT, vertexColors: true, roughness: 0.8, flatShading: true, side: THREE.DoubleSide, emissive: 0xffb400, emissiveIntensity: 0.55, color: 0xfff0b0 });
  const wallMat = new THREE.MeshStandardMaterial({ map: limestoneTex(9), roughness: 0.95, side: THREE.DoubleSide });
  const tunics = [0x7a2e3a, 0x2f4f7a, 0x8a6a48, 0xe8dcc0, 0x4e6a3a, 0xc0703a, 0x5a4a6a, 0xd8b04a, 0x3a6a7a, 0xf0e8d8, 0xa04a4a];
  const skins = [0xa8704a, 0xc08a60, 0x8a5a3a, 0xd8a880, 0x6a4a30];

  // solids for the camera-inside-geometry check
  const solids = [];
  const solid = m => { solids.push(m); return m; };

  // ---------------- terrain ----------------
  { const SZ = 1100, N = 260; const g = new THREE.PlaneGeometry(SZ, SZ, N, N); g.rotateX(-Math.PI / 2);
    const pa = g.attributes.position, col = [], tr = rng(4);
    const cEarth = new THREE.Color(0xb59a6a), cOrch = new THREE.Color(0xd8c8a4), cGrass = new THREE.Color(0x7f9a48), cHigh = new THREE.Color(0x8a9a58), cDry = new THREE.Color(0xa8a060), cc = new THREE.Color();
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), h = terrainH(x, z); pa.setY(i, h);
      const d = Math.hypot(x, z), th = Math.abs(thOf(x, z)), inB = th <= HALF && d < RIM && d > RO;
      const n = tr();
      if (inB) cc.copy(cEarth).lerp(cGrass, 0.25 * n);
      else if (d < RO + 0.5) cc.copy(cOrch);
      else cc.copy(cGrass).lerp(cHigh, clamp(h / 40)).lerp(cDry, 0.35 * n);
      col.push(cc.r, cc.g, cc.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = true; scene.add(m);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), kit.mat(0x8aa860, { roughness: 1 })); gp.rotation.x = -Math.PI / 2; gp.position.y = -0.2; scene.add(gp); }
  // distant mountains + clouds
  { const mr = rng(21), mm = new THREE.MeshStandardMaterial({ color: 0x8fa88a, flatShading: true, roughness: 1 }), mm2 = new THREE.MeshStandardMaterial({ color: 0x9cae9c, flatShading: true, roughness: 1 });
    for (let n = 0; n < 60; n++) { const a = n / 60 * Math.PI * 2 + mr() * 0.06; const d = 1300 + mr() * 900, h = 140 + mr() * 280;
      const m = new THREE.Mesh(new THREE.ConeGeometry(h * (2 + mr()), h, 6 + Math.floor(mr() * 3)), n % 3 ? mm : mm2); m.position.set(Math.cos(a) * d, h / 2 - 8, Math.sin(a) * d); m.rotation.y = mr() * 3; scene.add(m); }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 24; n++) { const a = cr() * 6.28, d = 1400 + cr() * 900, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 320 + cr() * 260, Math.sin(a) * d); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + cr() * 35, 0), cm); m.position.set((k - 1.5) * 40 + cr() * 10, cr() * 14, cr() * 30); m.scale.y = 0.45; g.add(m); } g.lookAt(0, g.position.y, 0); } }
  // pines on the hill (instanced cones) and olive trees in front
  const pines = [];
  { const pr = rng(31), L = [], TK = [];
    for (let n = 0; n < 1400 && L.length < 520; n++) { const a = pr() * Math.PI * 2, d = RIM + 9 + pr() * 260, x = Math.sin(a) * d, z = -Math.cos(a) * d;
      if (z > 40 && Math.abs(x) < 140) continue; if (Math.abs(z - 75) < 14) continue;
      const h = 7 + pr() * 6, y = terrainH(x, z);
      L.push({ p: [x, y + 1.4 + h / 2, z], s: [h * 0.32, h, h * 0.32], c: [0x3f6a3a, 0x4a7a40, 0x365e34][Math.floor(pr() * 3)] }); TK.push({ p: [x, y + 0.8, z], s: [0.5, 1.8, 0.5], c: 0x6b5236 });
      pines.push([x, z, y, y + 1.4 + h, h * 0.16]); }
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1, flatShading: true }), L, true, new THREE.ConeGeometry(1, 1, 7)); instBoxes(scene, kit.mat(0xffffff), TK, false);
    for (let n = 0; n < 70; n++) { const x = (pr() - 0.5) * 280, z = 32 + pr() * 120; if (Math.abs(z - 75) < 12 || (Math.abs(x) < 30 && z < 55)) continue; kit.tree(scene, [x, 0, z], 1.6 + pr() * 1.2); } }
  // modern road + parking with cars (only "today": S18+)
  const today = new THREE.Group(); scene.add(today);
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(3000, 8), kit.mat(0x6b6e72, { roughness: 0.9 })); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.05, 75); scene.add(rd);
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(60, 22), kit.mat(0x9a9890)); lot.rotation.x = -Math.PI / 2; lot.position.set(-55, 0.04, 92); scene.add(lot);
    const cr = rng(55); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) if (cr() < 0.8) kit.car(today, [-80 + i * 4.4, 0, 86 + j * 11], kit.mat ? [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][Math.floor(cr() * 6)] : 0xffffff, Math.PI / 2); }
  const movers = [0, 1, 2, 3].map(k => { const c = kit.car(today, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xffffff, 0xf2c14e][k], 0); c.userData = { x0: -300 + k * 170, v: k % 2 ? -9 : 9, z: 75 + (k % 2 ? -2 : 2) }; return c; });

  // ---------------- the orchestra (round floor) ----------------
  const orch = new THREE.Mesh(new THREE.CircleGeometry(RO, 64), kit.mat(0xe2d2b0, { roughness: 1 })); orch.rotation.x = -Math.PI / 2; orch.position.y = 0.06; orch.receiveShadow = true; scene.add(orch);
  const curb = new THREE.Mesh(new THREE.RingGeometry(RO - 0.45, RO, 72), kit.mat(0xf2ecdc)); curb.rotation.x = -Math.PI / 2; curb.position.y = 0.09; scene.add(curb);
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20), kit.mat(0xd8ccb0)); altar.position.y = 0.06; scene.add(altar);
  const orchGlow = new THREE.Mesh(new THREE.RingGeometry(RO - 0.5, RO + 0.2, 72), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.85, depthWrite: false })); orchGlow.rotation.x = -Math.PI / 2; orchGlow.position.y = 0.1; scene.add(orchGlow);
  const diamRod = kit.rod(scene, [-RO, 0.25, 0], [RO, 0.25, 0], 0.12, 0xffd84a); diamRod.material = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.7 });
  // ---------------- stone rows ----------------
  const rows = [];
  for (let i = 0; i < NR; i++) {
    const r = rowR(i), top = rowH(i), segs = Math.max(40, Math.round(r * 2 * HALF / 1.6));
    const pts = [new THREE.Vector2(r, top - 1.8), new THREE.Vector2(r, top - 0.07), new THREE.Vector2(r + 0.06, top), new THREE.Vector2(r + TR, top), new THREE.Vector2(r + TR, top - 1.8)];
    const g = new THREE.LatheGeometry(pts, segs, Math.PI - HALF, 2 * HALF);
    const pa = g.attributes.position, uv = g.attributes.uv, col = [], cr = rng(100 + i);
    const shade = 0.92 + 0.08 * cr();
    for (let k = 0; k < pa.count; k++) { const pi = k % pts.length, seg = Math.floor(k / pts.length);
      uv.setXY(k, seg * (r * 2 * HALF / segs) / 1.6, pi * 0.25);
      const c = pi <= 1 ? 0.78 : 1; col.push(c * shade, c * shade * 0.98, c * shade * 0.93); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, stoneMat); m.castShadow = m.receiveShadow = true; scene.add(m); rows.push(m);
  }
  // walkway (diazoma) floor + glow
  const dzFloor = new THREE.Mesh(new THREE.RingGeometry(DZ0, DZ1, 120, 1, Math.PI - HALF - Math.PI / 2, 2 * HALF), kit.mat(0xd8ccb0, { roughness: 1 })); dzFloor.rotation.x = -Math.PI / 2; dzFloor.position.y = HDZ + 0.02; scene.add(dzFloor);
  const dzGlow = new THREE.Mesh(new THREE.RingGeometry(DZ0 + 0.3, DZ1 - 0.2, 120, 1, Math.PI - HALF - Math.PI / 2, 2 * HALF), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.8, depthWrite: false })); dzGlow.rotation.x = -Math.PI / 2; dzGlow.position.y = HDZ + 0.08; scene.add(dzGlow);
  // aisle stairs: 12 inner aisles below (13 wedges), 21 above (22 wedges)
  const aisleTh = []; for (let k = 1; k < 13; k++) aisleTh.push([0, -HALF + k * 2 * HALF / 13]); for (let k = 1; k < 22; k++) aisleTh.push([1, -HALF + k * 2 * HALF / 22]);
  const aisleMesh = [];
  { const L0 = [], L1 = [];
    for (const [tier, th] of aisleTh) for (let i = tier ? NL : 0; i < (tier ? NR : NL); i++) { const r = rowR(i) + TR / 2, y = rowH(i);
      const [x, , z] = P(th, r); (tier ? L1 : L0).push({ p: [x, y + 0.01, z], s: [0.75, 0.14, 0.34], ry: th, c: 0xf4eedc }); }
    aisleMesh.push(instBoxes(scene, kit.mat(0xffffff, { roughness: 0.9 }), L0, false), instBoxes(scene, kit.mat(0xffffff, { roughness: 0.9 }), L1, false)); }
  // retaining walls at the two ends: their top edge is the stepped profile
  const endWalls = [];
  for (const sgn of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(R0 - 0.3, -0.5);
    for (let i = 0; i < NR; i++) { const r = rowR(i), top = rowH(i); if (i === NL) { sh.lineTo(DZ0, HDZ + 0.25); sh.lineTo(DZ1, HDZ + 0.25); } sh.lineTo(r, top + 0.25); sh.lineTo(r + TR, top + 0.25); }
    sh.lineTo(RIM + 0.6, HRIM + 0.25); sh.lineTo(RIM + 0.6, -0.5); sh.lineTo(R0 - 0.3, -0.5);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false });
    g.translate(0, 0, -0.4);
    const m = new THREE.Mesh(g, wallMat); m.castShadow = m.receiveShadow = true;
    const th = sgn * (HALF + 0.012), phi = Math.PI + th; m.rotation.y = phi - Math.PI / 2; scene.add(m); endWalls.push(m); }
  // ghost rows closing the full circle (S6)
  const ghost = (() => { const pts = [new THREE.Vector2(R0, -0.5)]; for (let i = 0; i < 16; i++) { pts.push(new THREE.Vector2(rowR(i), rowH(i)), new THREE.Vector2(rowR(i) + TR, rowH(i))); } pts.push(new THREE.Vector2(rowR(15) + TR, -0.5));
    const g = new THREE.LatheGeometry(pts, 80, Math.PI + HALF + 0.02, 2 * Math.PI - 2 * HALF - 0.04);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xff6a4a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, emissive: 0xff3a20, emissiveIntensity: 0.3 })); scene.add(m); return m; })();

  // ---------------- stage building (low ruin) + side gates ----------------
  const skene = new THREE.Group(); scene.add(skene);
  solid(wbox(skene, [24, 1.3, 7.5], wallMat, [0, 0, 16.2], 3));
  solid(wbox(skene, [22, 1.0, 2.2], wallMat, [0, 0, 12.3], 3));
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.2, 10), kit.mat(0xf0e8d6)); c.position.set(-10.4 + i * 1.6, 1.0 + 1.6, 12.6); c.castShadow = true; skene.add(c); solid(c); }
  solid(kit.box(skene, [22.4, 0.5, 1.2], 0, [0, 4.2, 12.6], { material: wallMat }));
  for (const sx of [-1, 1]) for (const k of [0, 1, 2]) solid(wbox(skene, [1.4, 2.2 - k * 0.6, 1.4], wallMat, [sx * (6 + k * 2.5), 1.3, 18.5], 2));
  const gates = [];
  for (const sx of [-1, 1]) { const g = new THREE.Group(); g.position.set(sx * 15, 0, 9.5); g.rotation.y = -sx * 0.35; scene.add(g);
    for (const dx of [-1.9, 1.9]) solid(wbox(g, [0.9, 4.8, 0.9], wallMat, [dx, 0, 0], 2));
    solid(kit.box(g, [4.9, 0.6, 1.1], 0, [0, 4.8, 0], { material: wallMat })); gates.push(g); }

  // ---------------- seated spectators (instanced) ----------------
  // Gus's seat on the top row (S15) stays clear
  const GTH = 0.42, GROW = NR - 1, GR = rowR(GROW) + 0.42, GY = rowH(GROW);
  const GPOS = new THREE.Vector3(...P(GTH, GR, GY));
  const seats = [];
  for (let i = 0; i < NR; i++) { const r = rowR(i) + 0.42, y = rowH(i), n = Math.floor(r * 2 * HALF / 0.62);
    const ais = aisleTh.filter(a => a[0] === (i < NL ? 0 : 1)).map(a => a[1]);
    for (let j = 0; j < n; j++) { const th = -HALF + (j + 0.5) * 2 * HALF / n;
      if (ais.some(a => Math.abs(a - th) * r < 0.6)) continue; if (Math.abs(Math.abs(th) - HALF) * r < 0.5) continue;
      const [x, , z] = P(th, r);
      if (i >= NR - 4 && Math.hypot(x - GPOS.x, z - GPOS.z) < 7) continue;
      seats.push({ x, y, z, i, th }); } }
  const sr = rng(77);
  const A = [], B = [];
  seats.forEach((s, k) => (k % 4 === 0 ? A : B).push(s));
  for (let k = B.length - 1; k > 0; k--) { const j = Math.floor(sr() * (k + 1)); [B[k], B[j]] = [B[j], B[k]]; }
  const crowdMesh = list => { const body = [], head = [];
    list.forEach(s => { body.push({ p: [s.x, s.y + 0.36, s.z], s: [0.46, 0.72, 0.42], ry: -s.th, c: tunics[Math.floor(sr() * tunics.length)] });
      head.push({ p: [s.x, s.y + 0.86, s.z], s: [0.26, 0.28, 0.26], ry: -s.th, c: skins[Math.floor(sr() * skins.length)] }); });
    return [instBoxes(scene, kit.mat(0xffffff, { roughness: 0.9 }), body, false), instBoxes(scene, kit.mat(0xffffff, { roughness: 0.8 }), head, false)]; };
  const crowdA = crowdMesh(A), crowdB = crowdMesh(B);
  const cumA = []; { let k = 0; for (let i = 0; i <= NR; i++) { while (k < A.length && A[k].i < i) k++; cumA.push(k); } }
  const setCount = (ms, n) => ms.forEach(m => { m.count = n; m.visible = n > 0; });

  // ---------------- people on the field (naive version) + actors ----------------
  const standing = [];
  { const fr = rng(12); for (let ring = 0; ring < 4; ring++) { const r = 3.2 + ring * 1.7, n = Math.floor(r * 2 * Math.PI / 1.0);
      for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + ring * 0.3 + fr() * 0.15; const f = folk(kit, scene, tunics[Math.floor(fr() * tunics.length)], 300 + standing.length, { skin: skins[Math.floor(fr() * skins.length)] });
        f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.rotation.y = a + Math.PI; f.userData.a = a; f.userData.r = r; standing.push(f); } } }
  const mkActor = (tunic, seed) => { const f = folk(kit, scene, tunic, seed, { skin: 0xc08a60 }); f.scale.setScalar(1.1);
    const mask = kit.box(f.userData.head, [0.08, 0.34, 0.3], 0xf6f0e0, [0.15, -0.16, 0]); mask.castShadow = false;
    return f; };
  const actor = mkActor(0xe8dcc0, 1);
  const chorus = [mkActor(0x7a2e3a, 2), mkActor(0x2f4f7a, 3)];

  // ---------------- sound dots ----------------
  const dotGeo = new THREE.IcosahedronGeometry(0.5, 0);
  const voiceFx = puffs(scene, 900, 0xffd84a, { geo: dotGeo }); voiceFx.material.emissive = new THREE.Color(0xffb400); voiceFx.material.emissiveIntensity = 0.8;
  const murmurFx = puffs(scene, 700, 0x6a6e78, { geo: dotGeo, opacity: 0.85 });
  const coinFx = puffs(scene, 160, 0xfff6d8, { geo: dotGeo }); coinFx.material.emissive = new THREE.Color(0xffffff); coinFx.material.emissiveIntensity = 0.5;
  const lowFx = puffs(scene, 120, 0x50545e, { geo: dotGeo });
  const highFx = puffs(scene, 160, 0xffd84a, { geo: dotGeo }); highFx.material.emissive = new THREE.Color(0xffb400); highFx.material.emissiveIntensity = 0.9;
  const bounceFx = puffs(scene, 140, 0xffffff, { geo: dotGeo, opacity: 0.8 });
  // voice rings: travel out from the actor along the floor, then climb the rows (span of the seats)
  const voiceRings = (t, t0, { speed = 9, gap = 4.5, maxR = RIM + 2, nRing = 7, perRing = 120, stopAt = 1e9, size = 0.32, bounce = false, fade = 1 } = {}) => (i, tt) => {
    const k = Math.floor(i / perRing), j = i % perRing; if (k >= nRing || tt < t0) return null;
    const R = (tt - t0) * speed - k * gap; if (R < 0.8 || R > Math.min(maxR, stopAt)) return null;
    const th = -HALF + 2 * HALF * j / (perRing - 1); const rows = rowsOn(tt);
    const surf = R < R0 ? 0 : (rows ? sSmooth(R) : terrainH(...[P(th, R)[0], P(th, R)[2]]));
    const y = bounce && R < RO ? 0.35 + (1.6 - 0.35) * (R / RO) * 0.3 : surf + 1.9;
    const [x, , z] = P(th, R); const s = size * fade * (1 - 0.6 * R / maxR) * (R > stopAt - 2 ? (stopAt - R) / 2 : 1);
    return [x, y, z, Math.max(0, s)]; };

  // ---------------- props ----------------
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.3, emissive: 0x8a6a10, emissiveIntensity: 0.4 })); coin.castShadow = true; scene.add(coin);
  const stonePile = new THREE.Group(); scene.add(stonePile);
  { const pr = rng(8); for (let k = 0; k < 26; k++) { const b = kit.box(stonePile, [1.6 + pr(), 0.7, 0.9 + pr() * 0.4], 0, [(pr() - 0.5) * 7, Math.floor(k / 9) * 0.7, (pr() - 0.5) * 3], { material: wallMat }); b.rotation.y = pr() * 0.6; } stonePile.position.set(-16, 0, 18); }
  // sightline rods (S5): from heads on several rows down to the actor's face
  const sightRows = [4, 12, 22, 30, 40, 50];
  const sightRods = sightRows.map((i, k) => { const th = -0.9 + k * 0.36, r = rowR(i) + 0.42; const a = P(th, r, rowH(i) + 1.05);
    const m = kit.rod(scene, a, [0, 1.75, 0], 0.07, 0xffd84a); m.material = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.8 }); return m; });
  // Gus (S15 gag) on the top row + earmuffs
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const muffs = new THREE.Group(); gus.add(muffs); muffs.position.set(0.66, 1.22, 0);
  { const mm = kit.mat(0xff8fb8, { roughness: 1, flatShading: true });
    for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), mm); e.position.set(0, 0, 0.27 * s); e.scale.set(1, 1.1, 0.7); muffs.add(e); }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 6, 20, Math.PI), kit.mat(0xb8c0cc, { metalness: 0.5 })); band.rotation.y = Math.PI / 2; muffs.add(band); }
  const bubWhat = kit.bubble(scene, 'WHAT?', [0, 0, 0], 0.8); bubWhat.visible = false;
  // ending Gus (S20) on the round floor, rows rising behind
  const EP = new THREE.Vector3(1.2, 0.05, -6.6);
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  // a few small distant birds circling over the hill in the ending
  const birds = [0, 1, 2].map(k => { const b = kit.pigeon(scene, 0.35); b.visible = false; return b; });

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  const Y = '#ffd84a', RD = '#ff7a5c', BL = '#9fd0ff';
  hud('14,000 PEOPLE', w14k - 0.1, T0(1), 0.95, 0.085, { color: Y });
  hud('2,300+ YEARS AGO', w2300 - 0.1, T0(2), 0.95, 0.075, { color: Y });
  hud('FLAT FIELD', wField - 0.1, T0(3), 0.95, 0.1);
  hud('BLOCKED', wHead - 0.6, T0(4), 0.95, 0.12, { color: RD });
  hud('ROWS STEP UP', wStep - 0.3, T0(5), 0.95, 0.09, { color: Y });
  hud('CLEAR VIEW', wOver - 0.1, T0(6), 0.95, 0.1, { color: Y });
  hud('BEHIND HIM', wBehind - 0.2, T0(7), 0.95, 0.1, { color: RD });
  hud('JUST OVER HALF', wHalf - 0.1, w20 - 0.1, 0.95, 0.085, { color: Y });
  hud('20 m FLOOR', w20 - 0.05, T0(8), 0.95, 0.1, { color: Y });
  hud('FLOOR BOUNCE', wBounce - 0.1, T0(9), 0.95, 0.09, { color: Y });
  hud('WALKWAY', wWalk - 0.1, wUpper - 0.1, 0.95, 0.1);
  hud('UPPER TIER', wUpper - 0.05, T0(10), 0.95, 0.1, { color: Y });
  hud('55 ROWS', w55 - 0.05, w34 - 0.1, 0.95, 0.12, { color: Y });
  hud('34 BELOW', w34 - 0.05, w21 - 0.1, 0.95, 0.11);
  hud('21 ABOVE', w21 - 0.05, T0(11), 0.95, 0.11, { color: Y });
  hud('MURMUR', wMurmur - 0.1, T0(12), 0.95, 0.12, { color: '#d8dde6' });
  hud('2007 STUDY', w2007 - 0.05, T0(13), 0.95, 0.1, { color: Y });
  hud('LOW HUM: DAMPED', wLow - 0.1, w500 - 0.1, 0.95, 0.08, { color: '#d8dde6' });
  hud('BELOW ~500 Hz', w500 - 0.05, T0(14), 0.95, 0.09, { color: '#d8dde6' });
  hud('VOICE: BOUNCES', wHigher - 0.05, wFilter - 0.1, 0.95, 0.085, { color: Y });
  hud('STONE FILTER', wFilter - 0.05, T0(15), 0.95, 0.1, { color: Y });
  hud('COIN DROP?', wCoin - 0.1, T0(17), 0.95, 0.1, { color: Y });
  hud('COIN: BARELY', wBarely - 0.2, wStrong - 0.1, 0.95, 0.09, { color: BL });
  hud('VOICE: YES!', wStrong - 0.05, T0(18), 0.95, 0.1, { color: Y });
  hud('STILL IN USE', wStands - 0.1, T0(19), 0.95, 0.1, { color: Y });
  hud('THEATRE OF EPIDAURUS', T0(19) + 0.2, T0(20), 1.25, 0.072);
  hud('Greece', T0(19) + 0.8, T0(20), 0.82, 0.06);

  // =====================================================================
  // state over time
  // =====================================================================
  // row i rise progress
  const rowK = (i, t) => {
    if (t < T0(1)) return 1;
    if (i < NL) { if (t < T0(4)) return 0; const ta = T0(4) + 0.15 + i * (Math.max(2.2, wStep - T0(4) + 0.6) / NL); return prog(t, ta, 0.35, ease.back); }
    if (t < T0(9)) return 0; const j = i - NL, ta = Math.max(T0(9) + 0.3, wUpper - 0.9) + j * (1.8 / NU); return prog(t, ta, 0.35, ease.back);
  };
  const rowsOn = t => t < T0(1) || t >= T0(4) + 0.5;
  const builtRows = t => { let n = 0; for (let i = 0; i < NR; i++) if (rowK(i, t) > 0.85) n = i + 1; else if (i < NL || t >= T0(9)) break; return n; };
  const fullK = t => (t < T0(1) ? 1 : t < T0(11) ? 0 : prog(t, T0(11) + 0.15, Math.max(1.4, wMurmur - T0(11) - 0.1), ease.inOut));
  let dir = null;
  on(t => {
    // ---------- rows ----------
    rows.forEach((m, i) => { const k = rowK(i, t); m.visible = k > 0.01; m.position.y = -1.6 * (1 - Math.min(1, k)) + (k > 1 ? (k - 1) * 0.6 : 0);
      const lit = inS(t, 10) && ((i < NL && t > w34 - 0.3 + i * 0.02 && t < w21) || (i >= NL && t > w21 - 0.1 + (i - NL) * 0.025)) || (inS(t, 10) && t < w34 - 0.3 && t > w55 - 0.2 && i <= ((t - w55 + 0.2) / 0.9) * NR);
      m.material = lit ? rowHi : stoneMat; });
    const lowerOn = rowK(NL - 1, t) > 0.5, upperOn = rowK(NR - 1, t) > 0.5;
    aisleMesh[0].visible = lowerOn; aisleMesh[1].visible = upperOn;
    dzFloor.visible = lowerOn || t >= T0(9);
    dzGlow.visible = inS(t, 9) && t > wWalk - 0.15 && t < wUpper + 1.2; dzGlow.material.opacity = 0.55 + 0.3 * Math.sin(t * 9);
    endWalls.forEach(w => { const k = t < T0(1) ? 1 : t < T0(4) ? 0 : prog(t, T0(4) + 0.3, 2.4); w.visible = k > 0.02; w.scale.set(1, Math.max(0.02, k), 1); });
    ghost.visible = inS(t, 6, 7) && !(inS(t, 7) && t > wHalf + 0.5);
    if (ghost.visible) { const k = inS(t, 6) ? prog(t, wFull - 0.2, 0.7, ease.back) : 1 - prog(t, T0(7) + 0.2, Math.max(0.5, wHalf - T0(7) + 0.2)); ghost.scale.set(1, Math.max(0.02, k), 1); ghost.material.opacity = 0.55 * Math.min(1, k + 0.2); }
    orchGlow.visible = inS(t, 7) && t > wHalf - 0.2; orchGlow.material.opacity = 0.6 + 0.3 * Math.sin(t * 8);
    diamRod.visible = inS(t, 7) && t > w20 - 0.3; if (diamRod.visible) { const k = prog(t, w20 - 0.3, 0.5, ease.out); diamRod.scale.set(1, Math.max(0.01, k * diamRod.userData.len), 1); }
    skene.visible = t < T0(1) || t >= T0(7);
    gates.forEach(g => (g.visible = skene.visible && !inS(t, 13, 14)));
    stonePile.visible = inS(t, 1, 3);
    today.visible = t >= T0(18) || t < T0(1);
    movers.forEach(c => { c.position.set(c.userData.x0 + c.userData.v * t, 0, c.userData.z); c.rotation.y = c.userData.v > 0 ? 0 : Math.PI; });
    // ---------- crowd ----------
    const nb = builtRows(t);
    setCount(crowdA, rowsOn(t) ? cumA[nb] : 0);
    setCount(crowdB, Math.floor(B.length * fullK(t)));
    standing.forEach((f, k) => { f.visible = inS(t, 2, 3) || (inS(t, 4) && t < T0(4) + 0.6); f.userData.walk(t + k, inS(t, 3) && k % 2 === 0, 5);
      f.position.y = inS(t, 4) ? 3 * prog(t, T0(4), 0.6, ease.in) : 0; f.userData.arms.forEach((a, i) => (a.rotation.z = inS(t, 3) ? 0.1 * Math.sin(t * 3 + k + i) : 0)); });
    // ---------- actors ----------
    actor.visible = !inS(t, 1) && t < T0(20);
    actor.position.set(0, 0, 0); actor.rotation.y = Math.PI / 2 + Math.sin(t * 0.9) * 0.5;   // faces -z (the seats), turning a little
    actor.userData.walk(t, false);
    { const big = 0.6 + 0.5 * Math.sin(t * 4.2); actor.userData.arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * (0.5 + big * 0.6); a.rotation.z = -0.4 * Math.max(0, Math.sin(t * 2.1 + i)); }); }
    if (inS(t, 16) && t > wCoin - 0.8 && t < wDrop + 0.3) actor.userData.arms[0].rotation.z = -1.2;
    chorus.forEach((c, k) => { c.visible = t >= T0(18) && t < T0(20); const a = t * 0.35 + k * Math.PI; c.position.set(Math.cos(a) * 5.5, 0, Math.sin(a) * 4.2 - 1); c.rotation.y = -a; c.userData.walk(t, true, 6); });
    // ---------- coin ----------
    coin.visible = inS(t, 16, 17) && t > wCoin - 0.6;
    if (coin.visible) { const td = Math.max(wCoin - 0.2, wDrop - 0.4), u = clamp((t - td) / 0.45); const y = t < td ? 1.25 : Math.max(0.05, 1.25 - 1.2 * u * u);
      const bz = t > td + 0.45 ? Math.abs(Math.sin((t - td - 0.45) * 14)) * 0.18 * Math.exp(-(t - td - 0.45) * 5) : 0;
      coin.position.set(0.55, y + bz, -0.6); coin.rotation.set(t * 9 * (u < 1 ? 1 : 0), 0, u < 1 ? t * 5 : 0); }
    // ---------- sight lines ----------
    sightRods.forEach((m, k) => { const kk = inS(t, 5) ? prog(t, wOver - 0.3 + k * 0.18, 0.5, ease.out) : 0; m.visible = kk > 0.01; m.scale.set(1, Math.max(0.01, kk * m.userData.len), 1); });
    // ---------- sun / golden hour ----------
    const gk = prog(t, T0(18) + 0.1, 2.2);
    setGolden(gk);
    const focus = new THREE.Vector3(0, 8, -20);
    const sd = new THREE.Vector3(120 + 130 * gk, 210 - 150 * gk, 160 - 40 * gk).normalize();
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sd, 320);
    const ext = 110; if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); }

    // ---------- sound fx ----------
    let vf = null;
    if (inS(t, 0)) vf = voiceRings(t, 0.2, { speed: 10, gap: 6 });
    else if (inS(t, 8)) vf = voiceRings(t, T0(8) + 0.1, { speed: 7, gap: 3.6, bounce: true });
    else if (inS(t, 15)) vf = voiceRings(t, T0(15), { speed: 11, gap: 5.5, stopAt: GR - 1.0 });
    else if (inS(t, 17)) vf = voiceRings(t, Math.max(T0(17), wStrong - 1.6), { speed: 14, gap: 6, nRing: 6 });
    else if (inS(t, 18, 19)) vf = voiceRings(t, T0(18), { speed: 12, gap: 8, nRing: 7, size: 0.22, fade: 0.8 });
    voiceFx.userData.update(t, vf ? (i, tt) => { const r = vf(i, tt); if (!r) return null; return r; } : () => null);
    // floor bounce sparks (S8): bright dots skimming the floor
    bounceFx.userData.update(t, (i, tt) => { if (!inS(tt, 8)) return null; const k = Math.floor(i / 35), j = i % 35; const R = (tt - T0(8) - 0.1) * 7 - k * 3.6; if (R < 0.6 || R > RO) return null;
      const a = Math.PI + (-HALF + 2 * HALF * j / 34); return [R * Math.sin(a), 0.15, R * Math.cos(a), 0.22 * (1 - R / RO * 0.5)]; });
    // murmur (S11): big grey rings spreading from spots in the crowd
    murmurFx.userData.update(t, (i, tt) => { if (!inS(tt, 11) || tt < T0(11) + 0.3) return null; const src = Math.floor(i / 100), k = Math.floor((i % 100) / 50), j = i % 50;
      const sth = -1.3 + src * 0.43, sd0 = 16 + (src % 3) * 13; const [sx, , sz] = P(sth, sd0);
      const ph = ((tt - T0(11)) * 0.55 + k * 0.5 + src * 0.13) % 1; const R = 2 + ph * 15; const a = j / 50 * Math.PI * 2;
      const x = sx + Math.cos(a) * R, z = sz + Math.sin(a) * R; const d = Math.hypot(x, z); if (Math.abs(thOf(x, z)) > HALF || d < R0 || d > RIM) return null;
      return [x, seatTop(d) + 1.9 + 0.4 * Math.sin(a * 3 + tt * 2), z, 0.55 * (1 - ph)]; });
    // filter demo (S13 low wave damped, S14 high wave reflected) along the left end wall
    const thW = -(HALF + 0.085);
    lowFx.userData.update(t, (i, tt) => { if (!inS(tt, 13, 14)) return null; const s = 8 + i * 0.2; const front = 8 + (tt - (T0(13) + 0.2)) * 6.5; if (s > front) return null;
      const damp = s < 17 ? 1 : Math.exp(-(s - 17) / 1.4); if (damp < 0.03) return null;
      const fadeOut = inS(tt, 14) ? Math.max(0, 1 - (tt - T0(14)) / 1.2) : 1; if (fadeOut <= 0) return null;
      const y = sSmooth(s) + 1.5 + 1.2 * damp * Math.sin((s - tt * 6) * 2 * Math.PI / 6.5); const [x, , z] = P(thW, s); return [x, Math.max(y, seatTop(s) + 0.1), z, 0.5 * Math.sqrt(damp) * fadeOut]; });
    highFx.userData.update(t, (i, tt) => { if (!inS(tt, 14)) return null; const L = (tt - (T0(14) + 0.1)) * 9; const s = i * 0.16; if (s > L) return null;
      // path: grazing over the rows from d = 8, dips into a riser at d = 21, then reflects up and back over the audience
      const hitS = 13.2; let d, y; const wig = 0.3 * Math.sin((s - tt * 9) * 2 * Math.PI / 1.0);
      if (s < hitS) { const u = s / hitS; d = 8 + 13 * u; y = lerp(sSmooth(8) + 1.6, seatTop(21) + 0.35, u * u) + wig * (1 - u * 0.5); }
      else { const u = (s - hitS); d = 21 - u * 0.25; y = seatTop(21) + 0.35 + u * 0.9 + wig * 0.9; if (u > 11) return null; }
      const [x, , z] = P(thW, d); return [x, y, z, 0.3]; });
    // coin ring (S16-S17): a faint ring that fizzles out half way up
    coinFx.userData.update(t, (i, tt) => { if (!inS(tt, 16, 17)) return null; const td = Math.max(wCoin - 0.2, wDrop - 0.4) + 0.45; if (tt < td) return null; const k = Math.floor(i / 80), j = i % 80;
      const R = (tt - td) * 9 - k * 6; if (R < 0.5 || R > 34) return null; const th = -HALF + 2 * HALF * j / 79; const [x, , z] = P(th, R); return [x, sSmooth(R) + 1.9, z, 0.22 * (1 - R / 34)]; });

    // ---------- S15 Gus gag ----------
    const gOn = inS(t, 15);
    gus.visible = gOn; bubWhat.visible = false;
    if (gOn) { const face = Math.atan2(GPOS.z, -GPOS.x);         // face the stage (origin)
      gus.position.copy(GPOS); gus.position.y = GY + 0.02 + Math.abs(Math.sin(t * 7)) * 0.04;
      const look = t > wCant - 0.3 ? Math.sin((t - wCant) * 9) * 0.35 : 0;
      gus.rotation.set(0, face + 0.35 + look, 0);
      gus.userData.flap(t, false); gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
      const mk = prog(t, wEar - 0.35, 0.45, ease.out); muffs.visible = mk > 0.01; muffs.position.y = 1.22 + 1.6 * (1 - mk);
      if (t > wCant - 0.5) { const gp = gus.getWorldPosition(new THREE.Vector3()); camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        bubWhat.position.copy(gp).addScaledVector(crt, 0.35).add(new THREE.Vector3(0, 1.45, 0)); pop(bubWhat, t, wCant - 0.5); } }

    // ---------- S20 ending Gus ----------
    gusF.visible = t >= T0(20) - 0.05;
    birds.forEach((b, k) => { b.visible = t >= T0(20); const a = t * 0.5 + k * 2.1; b.position.set(Math.cos(a) * 40 + 10, 48 + k * 4, -110 + Math.sin(a) * 25); b.rotation.y = -a - Math.PI / 2; b.userData.flap(t + k); });
    if (dir) dir.apply(t);
    if (gusF.visible) {
      const k = prog(t, T0(20) - 0.05, 0.45, ease.out);
      gusF.position.set(EP.x, EP.y + lerp(1.4, 0, k), EP.z);
      camera.updateMatrixWorld(); const cl = camera.position.clone().sub(gusF.position); const face = Math.atan2(-cl.z, cl.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const b = Math.max(0, Math.sin(t * 7)) * 0.12; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
    }
    camera.updateMatrixWorld();
    const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    bubNext.visible = false;
    if (t >= T0(20) + 0.35) { const gp = gusF.getWorldPosition(new THREE.Vector3()); bubNext.position.copy(gp).addScaledVector(crt, 0.8).add(new THREE.Vector3(0, 0.95, 0)); kit.popScale(bubNext, prog(t, T0(20) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera
  // =====================================================================
  dir = withFollow(new Director(camera));
  const TH_A = 2 * HALF / 13 * 6 - HALF + 2 * HALF / 13;      // an inner lower-tier aisle just right of centre
  const aisleNear = th => aisleTh.filter(a => a[0] === 0).map(a => a[1]).reduce((b, a) => (Math.abs(a - th) < Math.abs(b - th) ? a : b));
  const thHook = aisleNear(0.15);
  // S0 hook: rush down an aisle between packed rows toward the actor
  dir.follow(0, (t, u) => { const d = 50 - 7.0 * t, sway = 0.35 * Math.sin(t * 2.4);
    const th = thHook + sway / d; const y = sSmooth(Math.max(d, 0)) + 2.5 + (d < 12 ? (12 - d) * 0.05 : 0);
    const dl = d - 15; return { pos: P(th, d, y), look: P(thHook - 0.05, dl, dl > R0 ? sSmooth(dl) + 0.4 : 1.2) }; }, 56);
  // S1 empty hillside: glide along the hill rim past the pines, looking into the empty hollow
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); const th = lerp(-0.75, -0.25, k), d = lerp(125, 72, k); const [x, , z] = P(th, d);
    return { pos: [x, Math.max(terrainH(x, z), terrainH(...P(th, d - 6).filter((_, q) => q !== 1))) + 17.5, z], look: [lerp(-12, -4, k), lerp(2, 0, k), lerp(-14, -4, k)] }; }, 58);
  // S2-S3 naive field: from above, sink to eye level behind the standing crowd
  dir.follow(T0(2), (t, u) => { const k = ease.inOut(clamp((t - T0(2)) / (T0(3) + 0.5 - T0(2)))); const s = clamp((t - T0(3) - 0.5) / (T1(3) - T0(3) - 0.5));
    const a = lerp(0.5, 0.05, k) - 0.55 * s, r = lerp(30, 11.6, k) - 1.1 * s;
    return { pos: [Math.sin(a) * r, lerp(15, 1.78, k), Math.cos(a) * r], look: [0, lerp(0, 1.55, k), lerp(-2, -3, k)] }; }, 52);
  // S4 rows rise out of the hollow
  dir.add({ t0: T0(4), from: { pos: [-15, 6, 22], look: [0, 3, -18] }, to: { pos: [9, 10, 19], look: [0, 6, -20] }, push: 0.12, drift: 0 });
  // S5 sight lines from the side
  dir.add({ t0: T0(5), from: { pos: [-44, 26, 4], look: [-2, 6, -14] }, to: { pos: [-36, 22, 14], look: [0, 4, -10] }, push: 0.05, drift: 0 });
  // S6 from high in the bowl looking at the actor and the ghost rows behind him
  dir.add({ t0: T0(6), from: { pos: [10, 29, -48], look: [0, 0, 8] }, to: { pos: [4, 23, -40], look: [0, 0, 10] }, push: 0, drift: 0.12 });
  // S7-S8 high top view of the bowl shape, then descend to the actor for the floor bounce
  dir.follow(T0(7), (t, u) => { const a = clamp((t - T0(7)) / (T0(8) - T0(7))), b = clamp((t - T0(8)) / (T1(8) - T0(8)));
    const k = 0.3 * a + 0.7 * ease.inOut(b);
    const p0 = new THREE.Vector3(Math.sin(0.25 - 0.3 * a) * 32, 100 - 8 * a, 26 + Math.cos(0.3 * a) * 2), p1 = new THREE.Vector3(-6.5, 3.6, 6.8);
    const l0 = new THREE.Vector3(0, 0, -16), l1 = new THREE.Vector3(1, 3.0, -10);
    return { pos: p0.lerp(p1, k).toArray(), look: l0.lerp(l1, ease.inOut(b)).toArray() }; }, 54);
  // S9 upper tier rises (side view from outside the rim)
  dir.add({ t0: T0(9), from: { pos: [70, 40, 8], look: [0, 15, -28] }, to: { pos: [58, 36, -10], look: [0, 17, -30] }, push: 0.06, drift: 0 });
  // S10 crane up the bowl, rows light from bottom to top
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4, 4, k), lerp(8, 38, k), lerp(28, 18, k)], look: [0, lerp(2, 22, k), lerp(-12, -52, k)] }; }, 56);
  // S11 murmur: high orbit over the packed bowl
  dir.add({ t0: T0(11), orbit: { center: [0, 6, -22], radius: 48, radius2: 40, height: 34, height2: 28, a0: 0.7, a1: -0.1, lookY: 2 }, push: 0, drift: 0 });
  // S12 low slide along the stone rows (above the heads)
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); const th = lerp(-1.35, -0.7, k), d = 22; const [x, , z] = P(th, d);
    const [lx, , lz] = P(th + 0.45, 17); return { pos: [x, sSmooth(d) + 2.7, z], look: [lx, sSmooth(17) + 0.4, lz] }; }, 55);
  // S13-S14 outside the left end wall: the stepped profile in silhouette, waves along it
  { const thW = -(HALF + 0.03), mid = P(thW, 21); const out = new THREE.Vector3(...P(-(HALF + 0.3), 21)).sub(new THREE.Vector3(...mid)).normalize();
    dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); const tang = new THREE.Vector3(...P(thW, 1)).normalize();
      const c = new THREE.Vector3(...mid).addScaledVector(tang, lerp(-4.5, -1.5, k));
      const pos = c.clone().addScaledVector(out, lerp(8.5, 7.2, k)); pos.y = lerp(6.4, 7.6, k);
      return { pos: pos.toArray(), look: [c.x, lerp(4.6, 5.6, k), c.z] }; }, 56); }
  // S15 Gus gag on the top row: along the row toward him
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); const th = GTH + lerp(5.2, 3.4, k) / GR; const [x, , z] = P(th, GR + lerp(1.6, 1.2, k));
    return { pos: [x, GY + lerp(2.4, 1.9, k), z], look: [GPOS.x, GY + 0.75, GPOS.z] }; }, 50);
  // S16-S17 coin: low beside the coin, then race backward up an aisle to the top row, looking down
  { const thC = aisleNear(-0.2);
    dir.follow(T0(16), (t, u) => { const tr = Math.max(wHeard - 0.4, T0(16) + 1.2); const k = clamp((t - tr) / 2.4), kk = 0.25 * k + 0.75 * ease.inOut(k);
      const d = lerp(4.6, RIM - 1.2, kk) + 0.6 * clamp((t - tr - 2.4) / 6), y0 = lerp(1.3, 0, kk);
      const y = Math.max(sSmooth(d) + 2.6, 1.3) + y0 * 0 + (d < R0 ? 0 : 0);
      const lead = 0.5 * clamp((t - T0(16)) / (tr - T0(16)));
      return { pos: P(thC - 1.1 * (1 - lead / 0.5) * (1 - kk) + 0.02 * Math.sin(t), d - 0.6 * (1 - lead / 0.5) * (1 - kk), y), look: [lerp(0.55, 0.2, kk), lerp(0.2, 0.6, kk), lerp(-0.6 + lead * 0, 0, kk)] }; }, 52); }
  // S18 golden: crane up from the floor behind the actors, over the packed bowl
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4, -9, k), lerp(2.2, 24, k), lerp(8.5, 30, k)], look: [0, lerp(3, 12, k), lerp(-12, -30, k)] }; }, 54);
  // S19 golden hero orbit
  dir.add({ t0: T0(19), orbit: { center: [0, 8, -20], radius: 120, radius2: 98, height: 52, height2: 40, a0: 0.75, a1: 0.15, lookY: 2 }, push: 0, drift: 0, fov: 54 });
  // S20 ending: low on the round floor beside Gus, sliding alongside him, rows rising behind
  dir.follow(T0(20), (t, u) => { const a = lerp(0.42, -0.38, u), r = lerp(5.7, 5.45, u), fl = 0.1 * (1 - Math.cos((t - T0(20)) * 4.4)) / 2;
    return { pos: [EP.x + Math.sin(a) * r, 1.45 + fl, EP.z + Math.cos(a) * r], look: [EP.x, 2.27 + fl, EP.z - 0.6] }; }, 50);
  dir.punch([w14k, w2300, wHead, wStep, wBehind, w20, wBounce, wUpper, w55, w34, w21, wMurmur, w2007, w500, wFilter, wCant, wDrop, wBarely, wStands, T0(19) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: T0(4) + 0.3, type: 'thud' }, { t: wUpper - 0.6, type: 'thud' }, { t: wFull, type: 'thud' }, { t: wFilter, type: 'ding' }, { t: wEar, type: 'pop' }, { t: wCant - 0.5, type: 'pop' },
    { t: Math.max(wCoin - 0.2, wDrop - 0.4) + 0.45, type: 'ding' }, { t: T0(20) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity + ending metrics (stderr) ----------------
  {
    const bad = [], box = new THREE.Box3();
    const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); scene.updateMatrixWorld(true); const c = camera.position; let why = '';
      const d = Math.hypot(c.x, c.z), th = Math.abs(thOf(c.x, c.z));
      if (c.y < terrainH(c.x, c.z) + 0.5) why = 'ground';
      if (th <= HALF + 0.03 && d > R0 - 0.2 && d < RIM + 0.2 && rowsOn(t) && rowK(d < DZ0 ? Math.min(NL - 1, Math.floor((d - R0) / TR)) : NR - 1, t) > 0.05) { const crowdUp = (crowdA[0].count > 0 || crowdB[0].count > 0) ? 1.2 : 0; if (c.y < seatTop(d) + 0.4 + crowdUp) why = 'rows'; }
      for (const m of solids) { if (!vis(m)) continue; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const lc = m.worldToLocal(c.clone()); const ms = new THREE.Vector3().setFromMatrixScale(m.matrixWorld); box.copy(m.geometry.boundingBox); box.min.x -= 0.25 / ms.x; box.max.x += 0.25 / ms.x; box.min.y -= 0.25 / ms.y; box.max.y += 0.25 / ms.y; box.min.z -= 0.25 / ms.z; box.max.z += 0.25 / ms.z; if (box.containsPoint(lc)) { why = 'solid#' + solids.indexOf(m); break; } }
      for (const [px, pz, y0, y1, rr] of pines) { if (Math.hypot(c.x - px, c.z - pz) < rr + 1.2 && c.y < y1 + 0.5) why = 'pine'; }
      for (const g of gates) if (g.visible && Math.hypot(c.x - g.position.x, c.z - g.position.z) < 3.5 && c.y < 6) why = 'gate';
      if (inS(t, 2, 3)) for (const f of standing) if (Math.hypot(c.x - f.position.x, c.z - f.position.z) < 0.5 && c.y < 1.9) why = 'person';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    console.error('epidaurus: camera inside geometry at ' + (bad.length ? bad.join(' ') : 'none'));
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(20) + 0.6, T0(20) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      const cl = camera.position.clone().sub(gusF.position); const turn = THREE.MathUtils.radToDeg(Math.atan2(-cl.z, cl.x) - gusF.rotation.y);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`epidaurus ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% turn=${turn.toFixed(0)}deg bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Cinque Terre terraces: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: sea at y=0, cliff top at y=8 along x=0, coast runs along z. Terraced ridges rise toward +x
// (slope 3 up per 4 across: step k = soil block x 4k..4k+4, y 8+3k..11+3k, dry-stone wall on its front).
// Hero ridge z -24..24 (6 segments of 8 m). Village cove z -64..-24 (rock ramp, tower-houses, harbour).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const DUR = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG = false;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const Wd = words || [];
  const at = (re, a = 0, b = 1e9) => (Wd.find(w => re.test(w.w) && w.s >= a - 0.3 && w.s <= b) || {}).s;

  // ---------------- textures / materials ----------------
  const dryT = L.dryStoneTex(rng, 3), rockT = L.rockTex(rng, 5), soilT = L.soilTex(rng, 6), rawT = L.rawTex(rng, 7), morT = L.mortarTex(rng, 4), plT = L.plasterTex(rng, 8);
  const mapMat = (tex, rx, ry, extra = {}) => new THREE.MeshStandardMaterial({ map: L.texRep(tex, rx, ry), roughness: 0.92, ...extra });
  const rawM = mapMat(rawT, 0.09, 0.09, { flatShading: true });
  const rockM = mapMat(rockT, 0.08, 0.08);
  const soilMats = [], vineM = L.fm(kit, 0x3d6a2c), grapeM = L.fm(kit, 0x5a2a6e), darkM = L.fm(kit, 0x2b241d);
  const yL = x => 8 + 0.75 * x;                // ramp line of a ridge with dx = 0
  const HR = 3.3;                              // rail height above the ramp line

  // ---------------- sea, foam, plateau ----------------
  const sea = kit.water(scene, [3000, 3000], [0, 0, 0]);
  const foam = L.puffs(scene, 420, 0xf4fbff, { geo: new THREE.IcosahedronGeometry(0.6, 0), emissive: 0xbfdfff, ei: 0.25 });
  const plat = (z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(400, 16, z1 - z0), mapMat(rockT, (z1 - z0) / 9, 16 / 9)); m.position.set(200, 0, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  plat(-300, -64); plat(-24, 340);
  // rocks at the cliff foot (hook detail)
  const rR = rng(41);
  for (let i = 0; i < 90; i++) { const z = -120 + i * 2.6 + rR() * 1.5; if (z > -66 && z < -22) continue; const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + rR() * 1.6, 0), rockM); r.position.set(-0.8 - rR() * 2.5, 0.2, z); r.rotation.set(rR() * 3, rR() * 3, 0); r.castShadow = true; scene.add(r); }

  // ---------------- ridges with terraces ----------------
  const ridges = [
    { z0: -24, z1: 24, dx: 0, n: 12, hero: true },
    { z0: 24, z1: 80, dx: 3, n: 12 }, { z0: 80, z1: 150, dx: 0, n: 11 }, { z0: 150, z1: 240, dx: 5, n: 12 }, { z0: 240, z1: 340, dx: 2, n: 12 },
    { z0: -120, z1: -64, dx: 1, n: 12 }, { z0: -200, z1: -120, dx: 4, n: 11 }, { z0: -300, z1: -200, dx: 0, n: 12 },
  ];
  const steps = [];       // {g, k, ridge, seg, vine, zc, w}
  const heroMeshes = [];
  ridges.forEach((R, ri) => {
    const top = 8 + 3 * R.n, sh = new THREE.Shape();
    sh.moveTo(R.dx, 8); sh.lineTo(R.dx + 4 * R.n, top); sh.lineTo(R.dx + 4 * R.n + 40, top + 18); sh.lineTo(400, top + 18); sh.lineTo(400, 8); sh.lineTo(R.dx, 8);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: R.z1 - R.z0, bevelEnabled: false }), rawM);
    body.position.z = R.z0; body.castShadow = body.receiveShadow = true; scene.add(body);
    if (R.hero) heroMeshes.push(body);
    const segs = R.hero ? 6 : 1, w = (R.z1 - R.z0) / segs;
    const soilM = mapMat(soilT, 0.6, w / 7); soilMats.push(soilM);
    const wallM = mapMat(dryT, w / 3.2, 1);
    for (let s = 0; s < segs; s++) for (let k = 0; k < R.n; k++) {
      const zc = R.z0 + w * (s + 0.5);
      const g = new THREE.Group(); g.position.set(R.dx + 4 * k, 8 + 3 * k, zc); scene.add(g);
      const inner = new THREE.Group(); g.add(inner);
      const soil = kit.box(inner, [4, 3, w], 0, [2, 0, 0], { material: soilM });
      let wall = null;
      const stoneWall = R.hero && s === 2 && k >= 4 && k <= 7;
      if (!stoneWall) wall = kit.box(inner, [0.7, 3.05, w], 0, [0.3, 0, 0], { material: wallM });
      const vine = new THREE.Group(); vine.position.set(2.5, 3, 0); g.add(vine);
      const vg = L.mergeBoxes([{ s: [0.5, 1.0, w - 0.8], p: [0, 0.5, 0] }]);
      const vm = new THREE.Mesh(vg, vineM); vm.castShadow = true; vine.add(vm);
      if (R.hero) {
        const gl = []; for (let z = -w / 2 + 0.9; z < w / 2 - 0.6; z += 1.1) gl.push({ s: [0.32, 0.4, 0.32], p: [-0.3, 0.55, z + 0.2 * Math.sin(z * 3)] });
        const gm = new THREE.Mesh(L.mergeBoxes(gl), grapeM); vine.add(gm);
        heroMeshes.push(soil); if (wall) heroMeshes.push(wall);
      }
      steps.push({ g, inner, k, R, ri, seg: s, vine, zc, w, soil, wall });
    }
  });
  const heroSteps = steps.filter(s => s.R.hero);
  const hstep = (k, s) => heroSteps.find(x => x.k === k && x.seg === s);

  // breakable dry-stone walls (hero segment 2, steps 4..7): individual stones
  const stoneM = mapMat(dryT, 0.35, 0.3);
  const looseStones = [];
  const rS = rng(77);
  for (let k = 4; k <= 7; k++) for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const hx = 4 * k + 0.35 + (rS() - 0.5) * 0.06, hy = 8 + 3 * k + 0.38 + r * 0.75, hz = -8 + 0.5 + c + (r % 2 ? 0.25 : -0.25) * (c < 7 ? 1 : 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.68, 0.92), stoneM); m.position.set(hx, hy, hz); m.castShadow = m.receiveShadow = true; scene.add(m);
    looseStones.push({ m, k, r, c, home: V3(hx, hy, hz), rest: V3(4 * k - 1.2 - rS() * 2.2, 8 + 3 * k + 0.3 + rS() * 0.4, hz + (rS() - 0.5) * 1.2), d: rS(), spin: V3(rS() * 6, rS() * 6, rS() * 6) });
    heroMeshes.push(m);
  }
  const firstStone = looseStones.find(s => s.k === 6 && s.r === 2 && s.c === 4);

  // ---------------- village cove ----------------
  const yR = x => 2 + (x - 14) * 0.826;
  {
    const sh = new THREE.Shape();
    sh.moveTo(8, -8); sh.lineTo(8, 2); sh.lineTo(14, 2); sh.lineTo(60, 40); sh.lineTo(100, 56); sh.lineTo(400, 56); sh.lineTo(400, -8); sh.lineTo(8, -8);
    const cove = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 40, bevelEnabled: false }), rockM); cove.position.z = -64; cove.castShadow = cove.receiveShadow = true; scene.add(cove);
  }
  kit.box(scene, [6, 0.3, 30], 0xbdb3a2, [11, 2, -44]);             // quay paving
  const pastel = [0xf2b8a2, 0xf6d58e, 0xf0a868, 0xe8c9a0, 0xb9d3c4, 0xf4e3c3, 0xd98e73, 0xf3c7c0, 0xe9d27a];
  const houses = [], rHo = rng(23);
  const shutterM = L.fm(kit, 0x2f6b4a), roofM = L.fm(kit, 0x6d6a6e);
  const rows = [-61.4, -56.8, -52.2, -47.6, -40.4, -35.8, -31.2, -26.6];
  for (let i = 0; i < 7; i++) for (const zc of rows) {
    if (rHo() < 0.08) continue;
    const xc = 16.6 + i * 5.1 + (rHo() - 0.5) * 0.6, x0 = xc - 2.25, yb = yR(x0) - 3, h = 9 + rHo() * 7, H = h + 3;
    const g = new THREE.Group(); g.position.set(xc, yb, zc); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const wm = new THREE.MeshStandardMaterial({ map: L.texRep(plT, 1, 2), color: pastel[Math.floor(rHo() * pastel.length)], roughness: 0.9 });
    const body = kit.box(inner, [4.5, H, 4.4], 0, [0, 0, 0], { material: wm });
    const sl = [];
    for (let y = 5; y < H - 1.2; y += 2.8) for (const o of [-1.05, 1.05]) { sl.push({ s: [0.12, 1.3, 0.34], p: [-2.29, y, o - 0.27] }, { s: [0.12, 1.3, 0.34], p: [-2.29, y, o + 0.27] }); }
    const sm = new THREE.Mesh(L.mergeBoxes(sl), shutterM); inner.add(sm);
    const roof = kit.box(inner, [4.8, 0.6, 4.7], 0, [0, H, 0], { material: roofM });
    if (rHo() < 0.5) kit.box(inner, [0.6, 1.0, 0.6], 0xe8dcc4, [1.2, H + 0.6, 1.0]);
    houses.push({ g, inner, i, zc, H, yb, r: rHo(), body });
  }
  const boats = [];
  [[-4, -52, 0xe8402f], [-2, -36, 0x4f8fd6], [3, -47, 0xf2c14e], [-8, -42, 0x6cc3a0], [5, -33, 0xffffff],
   [-16, 30, 0x4f8fd6], [-22, 12, 0xf2c14e], [-14, -8, 0xe8402f], [-26, 44, 0xffffff], [-19, 58, 0x6cc3a0]].forEach(([x, z, c], i) => {
    const b = L.boat(kit, scene, c, i); b.position.set(x, 0, z); b.rotation.y = i * 1.3; boats.push(b);
  });
  const villagers = [];
  for (let i = 0; i < 8; i++) { const f = L.folk(kit, scene, { shirt: pastel[(i * 3) % pastel.length], pants: 0x3a3f47, seed: i }); villagers.push({ f, z0: -58 + i * 4, v: (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.3) }); }

  // ---------------- raw-slope vines + farmer (S1, S2) ----------------
  const rawRows = [];
  for (let x = 4; x <= 40; x += 4) {
    const g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(L.mergeBoxes([{ s: [0.5, 1.0, 44], p: [0, 0.5, 0] }]), vineM); m.castShadow = true; g.add(m);
    const gl = []; for (let z = -21.5; z < 21.5; z += 1.3) gl.push({ s: [0.32, 0.4, 0.32], p: [-0.3, 0.55, z] }); g.add(new THREE.Mesh(L.mergeBoxes(gl), grapeM));
    rawRows.push({ g, x, d: (x - 4) / 36 });
  }
  const farmer = L.folk(kit, scene, { shirt: 0xe86a5c, pants: 0x3a4a5a, hat: true, basket: true, seed: 1 });
  const soilChunks = L.puffs(scene, 60, 0x7a5a3a);
  const splash = L.puffs(scene, 50, 0xffffff, { geo: new THREE.IcosahedronGeometry(0.5, 0), emissive: 0xcfe8ff, ei: 0.3 });

  // ---------------- section rig on a headland (S4-S6) ----------------
  const head = new THREE.Mesh(new THREE.BoxGeometry(16, 4, 14), rockM); head.position.set(-34, 2, 52); head.castShadow = head.receiveShadow = true; scene.add(head);
  const rig = new THREE.Group(); rig.position.set(-34, 4, 52); rig.rotation.y = -Math.PI / 2; scene.add(rig);
  const soilSec = kit.box(rig, [5, 4.5, 5], 0x8a6440, [2.5, 0, 0]);
  kit.box(rig, [5, 0.25, 5], 0x8fb860, [2.5, 4.5, 0]);
  const secVine = kit.box(rig, [0.5, 1.0, 4.4], 0x3d6a2c, [2.6, 4.75, 0]);
  const waterM = kit.mat(0x3fa0f0, { unique: true, transparent: true, opacity: 0.85, emissive: 0x2f80d0, emissiveIntensity: 0.45 });
  const water = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1, 0.12), waterM); water.position.set(2.5, 0.5, 2.56); rig.add(water);
  const wallPiv = new THREE.Group(); wallPiv.position.set(-0.8, 0, 0); rig.add(wallPiv);
  const morWall = kit.box(wallPiv, [0.8, 4.5, 5], 0, [0.4, 0, 0], { material: mapMat(morT, 2, 2) });
  const dryWall = new THREE.Group(); wallPiv.add(dryWall);
  const rDw = rng(55);
  const dryStones = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.64, 0.74 + rDw() * 0.06), new THREE.MeshStandardMaterial({ map: L.texRep(dryT, 0.3, 0.3), color: new THREE.Color().setHSL(0.09, 0.2, 0.62 + rDw() * 0.2), roughness: 0.95 }));
    m.position.set(0.4, 0.37 + r * 0.75, -2.1 + c * 0.84 + (r % 2 ? 0.2 : -0.1)); m.castShadow = true; dryWall.add(m); dryStones.push(m);
  }
  const arrowM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const mkArrow = (parent) => { const g = new THREE.Group(); parent.add(g); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 8), arrowM); sh.rotation.z = Math.PI / 2; sh.position.x = 0.7; const hd = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 10), arrowM); hd.rotation.z = Math.PI / 2; g.add(sh, hd); return g; };
  const arrows = [1.0, 2.2, 3.4].map(y => { const a = mkArrow(rig); a.position.set(1.6, y, 2.75); return a; });
  const crackM = kit.mat(0x1d1814, { unique: true });
  const crackPts = [[[0.3, -1.6], [1.2, -1.0], [2.0, -1.4], [2.9, -0.7], [3.8, -1.0]], [[0.6, 1.2], [1.5, 0.7], [2.5, 1.3], [3.4, 0.8]]];
  const cracks = [];
  crackPts.forEach(line => { for (let k = 0; k < line.length - 1; k++) cracks.push({ r: kit.rod(wallPiv, [-0.03, line[k][0], line[k][1]], [-0.03, line[k + 1][0], line[k + 1][1]], 0.06, 0, { material: crackM }), k }); });
  const chunks = [0, 1, 2, 3, 4].map(i => kit.box(wallPiv, [0.7, 0.6, 0.8], 0, [0, 0, 0], { material: morWall.material }));
  const jets = L.puffs(rig, 140, 0x58b4f4, { geo: new THREE.SphereGeometry(0.11, 6, 4), emissive: 0x2f80d0, ei: 0.5 });
  const refLineM = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const refLine = []; for (let k = 0; k < 6; k++) refLine.push(kit.rod(rig, [-0.85, 0.2 + k * 0.8, 2.7], [-0.85, 0.6 + k * 0.8, 2.7], 0.05, 0, { material: refLineM }));
  const angRod = kit.rod(rig, [-0.85, 0.05, 2.7], [-0.05, 4.4, 2.7], 0.07, 0, { material: kit.mat(0xffd84a, { unique: true, emissive: 0xffc020, emissiveIntensity: 0.6 }) });

  // ---------------- puddles, stairs, farmers (S7, S9) ----------------
  const puddleM = kit.mat(0x4fa8e8, { unique: true, transparent: true, opacity: 0.8, emissive: 0x2f80d0, emissiveIntensity: 0.3 });
  const puddles = heroSteps.filter(s => s.seg !== 2 || s.k < 4 || s.k > 7).map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, s.w - 1.6), puddleM); m.position.set(s.g.position.x + 1.6, s.g.position.y + 3.05, s.zc); scene.add(m); return { m, s }; });
  const stairM = L.fm(kit, 0xb8a88c);
  const SZ = -12, stairs = [];
  for (let k = 1; k < 12; k++) for (let i = 0; i < 5; i++) stairs.push({ m: kit.box(scene, [3 - 0.6 * i, 0.6, 2], 0, [4 * k - (3 - 0.6 * i) / 2, 8 + 3 * k + 0.6 * i, SZ], { material: stairM }), k });
  const climbers = [0, 1, 2].map(i => L.folk(kit, scene, { shirt: [0x4f8fd6, 0xf2c14e, 0x6cc3a0][i], pants: 0x3a3f47, basket: true, hat: i === 1, seed: i * 2 }));
  // path up the stairs: flight (3 run, 3 rise) then 1 m flat; s = distance along x from x=1 on floor 0
  const stairPos = (x) => { const k = Math.floor((x + 3) / 4), loc = x - (4 * k - 3); const y = loc < 3 ? 8 + 3 * k + loc : 11 + 3 * k; return k < 1 ? 11 : y; };
  const sweat = L.puffs(scene, 30, 0x9fd8ff, { geo: new THREE.SphereGeometry(0.08, 6, 4), emissive: 0x6fb8ff, ei: 0.5 });

  // ---------------- rack railway (S10) ----------------
  const RZ = 10, RX0 = -0.5, RX1 = 46;
  const railM = L.fm(kit, 0x8e959c);
  const rail = kit.rod(scene, [RX0, yL(RX0) + HR, RZ], [RX1, yL(RX1) + HR, RZ], 0.14, 0, { material: railM });
  const teethN = 120, teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.18, 0.3), L.fm(kit, 0x4a4f55), teethN); scene.add(teeth);
  { const o = new THREE.Object3D(); for (let i = 0; i < teethN; i++) { const x = RX0 + (i + 0.5) * (RX1 - RX0) / teethN; o.position.set(x, yL(x) + HR - 0.2, RZ); o.rotation.z = Math.atan(0.75); o.updateMatrix(); teeth.setMatrixAt(i, o.matrix); } }
  const posts = []; for (let k = 0; k < 12; k++) { const x = 4 * k + 2; posts.push({ m: kit.rod(scene, [x, 11 + 3 * k, RZ], [x, yL(x) + HR - 0.1, RZ], 0.08, 0, { material: railM }), x }); }
  const cart = new THREE.Group(); scene.add(cart);
  const cartIn = new THREE.Group(); cartIn.rotation.z = Math.atan(0.75); cart.add(cartIn);
  kit.box(cartIn, [2.4, 0.35, 1.3], 0x3a3f47, [0, 0.12, 0]);
  kit.box(cartIn, [0.8, 0.7, 1.0], 0xf2c14e, [0.9, 0.45, 0]);
  const crates = [];
  for (const cx of [-0.7, 0.1]) { const cr = new THREE.Group(); cr.position.set(cx, 0.45, 0); cartIn.add(cr); kit.box(cr, [0.75, 0.55, 1.1], 0xa8783e, [0, 0, 0]); for (let i = 0; i < 4; i++) { const gr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), grapeM); gr.position.set((i % 2 - 0.5) * 0.3, 0.6, (Math.floor(i / 2) - 0.5) * 0.45); cr.add(gr); } crates.push(cr); }
  const cartWheel = []; for (const s of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 10), darkM); w.rotation.x = Math.PI / 2; w.position.set(s, -0.15, 0); cartIn.add(w); cartWheel.push(w); }
  const cartAt = (x) => cart.position.set(x, yL(x) + HR + 0.25, RZ);

  // ---------------- abandonment scrub, collapse, mud, workers ----------------
  const scrubPos = []; const rSc = rng(91);
  steps.forEach(s => { const n = s.R.hero ? 3 : Math.min(6, Math.round(s.w / 12)); for (let i = 0; i < n; i++) scrubPos.push([s.g.position.x + 1 + rSc() * 2.6, s.g.position.y + 3.1, s.zc + (rSc() - 0.5) * (s.w - 1.5), 0.8 + rSc() * 1.1, rSc()]); });
  const scrub = L.puffs(scene, scrubPos.length, 0x7d7a3e);
  const mudM = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.7, metalness: 0.05 });
  const mudLane = new THREE.Group(); mudLane.position.set(60, yR(60) + 0.25, -44); mudLane.rotation.z = Math.atan(0.826); scene.add(mudLane);
  const mudLen = Math.hypot(48, 48 * 0.826);
  const mudBox = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 3.6), mudM); mudBox.geometry.translate(-0.5, 0, 0); mudLane.add(mudBox);
  const mudPuffs = L.puffs(scene, 80, 0x6b4a2c);
  const heroMud = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 6), mudM); heroMud.geometry.translate(-0.5, 0, 0); scene.add(heroMud);
  heroMud.position.set(4 * 7, yL(4 * 7) + 0.3, -4); heroMud.rotation.z = Math.atan(0.75);
  const workers = [0, 1, 2].map(i => L.folk(kit, scene, { shirt: [0xf2c14e, 0xe86a5c, 0x4f8fd6][i], pants: 0x3a3f47, hat: i !== 1, seed: i * 3 }));
  const gullGeo = (() => { const pos = [], nor = []; for (const sd of [1, -1]) { const g = new THREE.BoxGeometry(0.8, 0.07, 0.3).toNonIndexed(); g.translate(0.4 * sd, 0, 0); g.rotateZ(0.35 * sd); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BoxGeometry(0.22, 0.18, 0.5).toNonIndexed(); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o; })();
  const gulls = new THREE.InstancedMesh(gullGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 22); gulls.frustumCulled = false; scene.add(gulls);
  const gO = new THREE.Object3D();
  const rain = L.particleCloud(scene, 650, [0xdfeeff, 0xc8dcf0, 0xffffff], 7, new THREE.BoxGeometry(0.05, 1.5, 0.05), { opacity: 0.8 }); rain.visible = false;

  // ---------------- Gus + grape ----------------
  const GS = 1.15;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gWings = gus.children.filter(o => o.isGroup);
  const grape = new THREE.Group(); scene.add(grape);
  { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), kit.mat(0x6a2f86, { unique: true, roughness: 0.4 })); grape.add(m); const st = kit.rod(grape, [0, 0.35, 0], [0.12, 0.6, 0], 0.04, 0x4e6b2a); }
  grape.visible = false;
  const GF = V3(4.9, 14, -20.6);                       // final perch: top of wall 1, hero segment 0

  // ---------------- labels (camera HUD, kept out of the 42-58% caption band) ----------------
  scene.add(camera);
  const HD = 20, ASP = stage.renderer.domElement.width / stage.renderer.domElement.height, HALF = HD * Math.tan(25 * Math.PI / 180) / ASP;
  const hud = (txt, yFrac, h = 1.6, o = {}) => { const s = kit.label(camera, txt, [0, (0.5 - yFrac) * 2 * HALF, -HD], h, { depthTest: false, ...o }); s.visible = false; s.userData.hudX = 0; return s; };
  const lPress = hud('PRESSURE', 0.2, 1.9, { color: '#ffb3a8' });
  const lBang = hud('!', 0.2, 2.6, { color: '#ff4a2e', stroke: '#ffffff' });
  const lNoMortar = hud('NO MORTAR', 0.2, 1.9);
  const lLean = hud('LEANS BACK', 0.2, 1.9, { color: '#ffe08a' });
  const l6700 = hud('6,700 km', 0.19, 2.6, { color: '#ffe08a' });
  const lWalls = hud('OF DRY-STONE WALLS', 0.30, 1.3);
  const lRail = hud('ONE TOOTHED RAIL', 0.2, 1.7);
  const lFlat = hud('NO FLAT GROUND', 0.2, 1.9, { color: '#ffd0c4' });
  const l500 = hud('500 mm OF RAIN', 0.19, 1.9, { color: '#bfe2ff' });
  const l6h = hud('IN 6 HOURS', 0.30, 1.6, { color: '#bfe2ff' });
  const lFix = hud('KEEP THE WALLS UP', 0.2, 1.7, { color: '#c9f0a8' });
  const title = hud('CINQUE TERRE', 0.16, 2.9);
  const sub = hud('Liguria · Italy', 0.28, 1.5);
  const bOof = kit.bubble(scene, 'Oof!', [0, 0, 0], 0.8); bOof.visible = false;
  const bGus = kit.bubble(scene, 'Oops.', [0, 0, 0], 0.9); bGus.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9); nextB.visible = false;

  // keep close shots clear: hide village houses that block key camera lines
  const keyLines = [[[-6, 9, -44], [44, 34, -44]], [[-3, 12, -40], [30, 22, -44]]];
  scene.updateMatrixWorld(true);
  let culled = 0;
  houses.forEach(h => { const ms = []; h.g.traverse(o => o.isMesh && ms.push(o)); if (keyLines.some(([a, b]) => !kit.isClear(ms, a, b, 0.5))) { h.g.visible = false; h.culled = true; culled++; } });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const wrap = (v, a, b) => a + (((v - a) % (b - a)) + (b - a)) % (b - a);
  const white = new THREE.Color(0xffffff), brown = new THREE.Color(0xb58a58);
  const darkSky = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#5d6670'); gr.addColorStop(0.6, '#8a929a'); gr.addColorStop(1, '#8a929a'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  let daySky = null;
  const fogDay = scene.fog.color.clone();

  // timings
  const tCarve = T0(3) + 0.2, tCarveD = D(3) - 0.5;
  const tSweep = T0(8) + 0.1;
  const tRailDraw = T0(10) + 0.1, tCartGo = T0(10) + 1.3;
  const gT = T0(13), gFly = 1.3, gDrop = gT + 1.65, hopD = 0.2;
  const tStone = T0(14) + 2.1, tCol = T0(15) + 0.3;
  const tFix = T0(17) + 0.3;
  const hop = (j) => ({ x: 4 * j + 2.2, y: 11 + 3 * j + 0.42 });     // grape rest point on floor j

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(18) - 0.3, 1.4);
    setGolden(gold);
    const storm = t >= T0(16) && t < T0(17) ? prog(t, T0(16), 0.4) * (1 - prog(t, T1(16) - 0.3, 0.3)) : 0;
    if (storm > 0.01) { if (!daySky) daySky = scene.background; scene.background = darkSky; scene.fog.color.set(0x8a929a); }
    else if (daySky) { scene.background = daySky; daySky = null; scene.fog.color.copy(fogDay); }
    sun.intensity = 2.6 * (1 - 0.6 * storm); hemi.intensity = (1.5 - 0.5 * gold) * (1 - 0.4 * storm);

    dir.apply(t); const cp = camera.position;
    // foam + boats + villagers
    foam.userData.update(t, (i) => { const z = -300 + i * 1.5; if (z > -64 && z < -24) return null; const ph = t * 1.7 + i * 0.73; return [-0.5 - Math.abs(Math.sin(ph)) * 2.2, 0.05, z + Math.sin(i) * 0.5, 0.45 + 0.35 * Math.abs(Math.cos(ph * 0.9))]; });
    boats.forEach((b, i) => { b.userData.bob(t); if (i >= 5) b.position.x = [-16, -22, -14, -26, -19][i - 5] + Math.sin(t * 0.3 + i) * 1.5; });
    villagers.forEach((v, i) => { v.f.visible = t >= T0(12); v.f.position.set(11 + (i % 3) * 0.9, 2.15, wrap(v.z0 + v.v * t, -58, -30)); v.f.rotation.y = v.v > 0 ? -Math.PI / 2 : Math.PI / 2; v.f.userData.walk(t); });

    // rain: S2 shower, S7 rain on terraces, S16 storm
    const rainOn = (t >= T0(2) && t < T0(3)) || (t >= T0(7) && t < T0(7) + 2.4) || (t >= T0(16) && t < T0(17));
    rain.visible = rainOn;
    if (rainOn) { camera.updateMatrixWorld(); const c = cp.clone().add(V3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(8)); rain.userData.update(t, c, 22, 1, [0.4, -24, 0.3]); }

    // gulls crossing the upper frame (S11, S18, S19)
    const gOnS = (t >= T0(11) && t < T0(12)) || t >= T0(18);
    gulls.visible = gOnS;
    if (gOnS) {
      camera.updateMatrixWorld();
      const fw = V3(0, 0, -1).applyQuaternion(camera.quaternion), rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      for (let i = 0; i < 22; i++) {
        const dd = 14 + (i % 5) * 3, xx = ((t * (3.5 + (i % 3)) + i * 2.9) % 26) - 13, yy = dd * (0.42 + ((i * 0.37) % 0.35));
        const p = cp.clone().addScaledVector(fw, dd).addScaledVector(rt, xx * dd / 16).addScaledVector(up, yy * 0.9); p.y += Math.sin(t * 3 + i) * 0.3;
        gO.position.copy(p); gO.quaternion.copy(camera.quaternion); gO.rotateX(0.5); gO.scale.set(1, 1 + 1.6 * Math.sin(t * 12 + i), 1); gO.updateMatrix(); gulls.setMatrixAt(i, gO.matrix);
      }
      gulls.instanceMatrix.needsUpdate = true;
    }
    // S1 raw vines pop, S2 slide into the sea
    const slideT = T0(2) + 0.6;
    rawRows.forEach((r, i) => {
      r.g.visible = t >= T0(1) + 0.3 + r.d * 1.6 && t < T0(3);
      if (!r.g.visible) return;
      const k = prog(t, T0(1) + 0.3 + r.d * 1.6, 0.4, ease.back);
      const tt = Math.max(0, t - slideT - (1 - r.d) * 0.6);
      let x = r.x - 6 * tt * tt * (1 + r.d), y;
      if (x > 0) y = yL(x); else { const tf = Math.sqrt(Math.max(0, -x) / (6 * (1 + r.d))); y = 8 - 9.8 * tf * tf * 0.5 - 4 * tf; x = x * 0.6; }
      r.g.position.set(x, y, 0); r.g.scale.set(1, Math.max(0.01, k), 1); r.g.rotation.z = tt > 0 ? Math.min(1.2, tt * 0.8) : 0;
      if (y < -2) r.g.visible = false;
    });
    const fOn = t >= T0(1) && t < T0(3);
    farmer.visible = fOn;
    if (fOn) {
      const fx = 10.5 - (t >= slideT ? 3 * (t - slideT) : 0);
      farmer.position.set(fx, yL(fx), -14); farmer.rotation.y = -0.3 + Math.sin(t * 2) * 0.2; farmer.rotation.z = Math.sin(t * 5) * 0.08 + (t >= slideT ? 0.25 : 0); farmer.userData.walk(t, t >= slideT, 10, 0.6);
    }
    soilChunks.visible = t >= slideT && t < T0(3);
    if (soilChunks.visible) soilChunks.userData.update(t, (i) => { const tt = ((t - slideT) * 0.8 + i * 0.037) % 1.6; const x = 36 * (1 - i / 60) - 30 * tt * tt * 1.4, z = -22 + (i * 7.3) % 44; if (x > 0) return [x, yL(x) + 0.4, z, 0.5 + (i % 4) * 0.2]; const tf = Math.sqrt(-x / 42); return [x * 0.5, 8 - 20 * tf * tf - 6 * tf, z, 0.5 + (i % 4) * 0.2]; });
    splash.visible = t >= slideT + 0.6 && t < T0(3);
    if (splash.visible) splash.userData.update(t, (i) => { const tt = ((t - slideT) * 1.3 + i * 0.07) % 1; return [-2.5 - (i % 5) * 0.9, tt * 3.5 - tt * tt * 3.2, -22 + (i * 9.1) % 44, 0.5 + (1 - tt) * 0.8]; });

    // terraces: hero carves in S3, background ridges sweep in S8
    steps.forEach(s => {
      let k;
      if (s.R.hero) k = prog(t, tCarve + (s.k / 12) * tCarveD * 0.8 + s.seg * 0.04, 0.5, ease.out);
      else k = prog(t, tSweep + Math.min(2.4, Math.abs(s.zc) / 120) + s.k * 0.06, 0.5, ease.out);
      s.g.visible = k > 0.005; s.g.scale.y = Math.max(0.01, k);
      // vines: hero pops in S7, others with their steps; all gone while abandoned
      const vOn = s.R.hero ? prog(t, T0(7) + 1.0 + s.k * 0.12 + s.seg * 0.05, 0.45, ease.back) : 1;
      const aband = t >= T0(14) + 0.6 && t < tFix + 1.4 + s.k * 0.08;
      s.vine.visible = vOn > 0.01 && !aband; s.vine.scale.set(1, Math.max(0.01, vOn), 1);
    });
    const bk = prog(t, T0(14) + 0.2, 1.0) * (1 - prog(t, tFix + 1.0, 1.2));
    soilMats.forEach(m => m.color.copy(white).lerp(brown, bk));
    rawM.color.copy(white).lerp(brown, bk * 0.5);
    scrub.visible = bk > 0.02;
    if (scrub.visible) scrub.userData.update(t, (i) => { const p = scrubPos[i]; const k = clamp(bk * 1.6 - p[4] * 0.6); return k > 0.01 ? [p[0], p[1], p[2], p[3] * k] : null; });

    // S4-S6 section rig
    const rigOn = t >= T0(4) - 0.05 && t < T0(7);
    rig.visible = head.visible = rigOn;
    if (rigOn) {
      const s4 = t < T0(5), s6 = t >= T0(6);
      morWall.visible = s4; dryWall.visible = !s4;
      const lvl = s4 ? lerp(0.6, 4.1, prog(t, T0(4) + 0.3, 1.8, ease.out)) : lerp(4.1, 1.0, prog(t, T0(5) + 0.6, 2.4, ease.inOut));
      water.scale.y = lvl; water.position.y = lvl / 2;
      const burst = s4 ? prog(t, T0(4) + 2.3, 0.5, ease.in) : 0;
      wallPiv.rotation.z = s4 ? 0.04 * prog(t, T0(4) + 1.4, 0.8) + 0.32 * burst + Math.sin(t * 40) * 0.006 * prog(t, T0(4) + 1.2, 0.4) * (1 - burst) : (s6 ? -0.2 * prog(t, T0(6) + 0.3, 0.9, ease.inOut) : 0);
      arrows.forEach((a, i) => { a.visible = s4 || s6; const u = ((t * 1.4 + i * 0.33) % 1); a.position.x = s4 ? 2.6 - u * 1.6 : 3.2 - u * 1.2; a.position.y = [1.0, 2.2, 3.4][i]; a.scale.setScalar(s4 ? 1 + 0.6 * prog(t, T0(4) + 0.5, 1.5) : 0.9); });
      cracks.forEach(c => kit.growRod(c.r, s4 ? prog(t, T0(4) + 1.6 + c.k * 0.15, 0.3, ease.out) : 0));
      chunks.forEach((c, i) => { const tt = t - (T0(4) + 2.45); c.visible = s4 && tt > 0; if (!c.visible) return; c.position.set(-0.3 - tt * (2.5 + i * 0.5), 1.2 + i * 0.6 + tt * 2 - 4.9 * tt * tt, -1.6 + i * 0.8); c.rotation.set(tt * 4, tt * 3, i); if (c.position.y < -3) c.visible = false; });
      jets.visible = !s4 || burst > 0;
      if (jets.visible) jets.userData.update(t, (i) => {
        if (s4) { const tt = ((t - T0(4) - 2.45) * 1.2 + i * 0.013) % 1; if (t < T0(4) + 2.45) return null; return [-0.8 - tt * 3.5, 1.5 + (i % 7) * 0.35 - tt * tt * 3, -2.2 + (i % 11) * 0.42, 0.9 + (1 - tt)]; }
        const stoneI = i % 18, r = Math.floor(stoneI / 3), c = stoneI % 3; const gy = 0.75 + r * 0.75 * 0.75; if (gy > lvl - 0.1) return null;
        const tt = ((t * 1.5 + i * 0.137) % 1);
        return [-0.85 - tt * 1.1, gy - tt * tt * 1.6, -1.7 + c * 1.6 + (i % 2) * 0.3, 1.1 - tt * 0.4];
      });
      refLine.forEach(r => (r.visible = s6)); angRod.visible = s6;
      if (s6) { const a = wallPiv.rotation.z; angRod.position.set(-0.85, 0.05, 2.7); angRod.rotation.set(0, 0, a); angRod.scale.y = angRod.userData.len; }
      secVine.rotation.z = Math.sin(t * 3) * 0.03;
    }

    stairs.forEach(st => (st.m.visible = t >= tCarve + (st.k / 12) * tCarveD * 0.8 + 0.4));
    // S7 puddles soak in
    puddles.forEach(p => { const k = prog(t, T0(7) + 0.2 + p.s.k * 0.03, 0.4) * (1 - prog(t, T0(7) + 1.4 + p.s.k * 0.06, 1.4)); p.m.visible = k > 0.02 && t < T0(8); p.m.scale.set(Math.max(0.05, k), 1, Math.max(0.05, k)); });

    // S9 climbers
    climbers.forEach((c, i) => {
      c.visible = t >= T0(9) && t < T0(10);
      if (!c.visible) return;
      const x = 1.5 + (t - T0(9)) * 1.6 + i * 3.4; c.position.set(x, stairPos(x), SZ + 0.2 - i * 0.15); c.rotation.y = 0; c.userData.walk(t + i, true, 6, 0.55); c.userData.body.rotation.z = -0.25;
    });
    sweat.visible = t >= T0(9) + 0.8 && t < T0(10);
    if (sweat.visible) sweat.userData.update(t, (i) => { const c = climbers[i % 3], tt = ((t * 1.8 + i * 0.29) % 1); return [c.position.x + 0.2 + tt * 0.5, c.position.y + 1.9 + tt * 0.6 - tt * tt * 1.4, c.position.z + (i % 2 - 0.5) * 0.6 * tt, 1.2 - tt * 0.6]; });
    if (t >= T0(9) && t < T0(10)) { const c = climbers[1]; bOof.position.set(c.position.x + 0.3, c.position.y + 2.3, c.position.z + 0.3); }
    showPop(bOof, t, T0(9) + 1.2, T0(10));

    // S10 rack rail + cart (cart stays parked at the bottom afterwards for the Gus gag)
    const rk = prog(t, tRailDraw, 1.0, ease.out), railOn = t >= tRailDraw;
    kit.growRod(rail, railOn ? rk : 0);
    const drawnX = lerp(RX0, RX1, rk);
    teeth.visible = railOn; teeth.count = railOn ? Math.floor(teethN * rk) : 0;
    posts.forEach(p => (p.m.visible = railOn && p.x < drawnX));
    cart.visible = t >= tCartGo - 0.2;
    let cx = 1.2;
    if (t < T0(11)) cx = lerp(0.8, 26, prog(t, tCartGo, D(10) - 1.3, ease.linear));
    cartAt(cx); cartWheel.forEach(w => (w.rotation.y = t * 6));
    cartIn.position.y = Math.sin(t * 30) * 0.02;

    // S12 tower-houses shoot up
    houses.forEach(h => {
      if (h.culled) return;
      const k = prog(t, T0(12) + 0.1 + h.i * 0.32 + h.r * 0.25, 0.55, ease.back);
      h.g.visible = k > 0.005; h.inner.position.y = -(1 - k) * h.H;
    });

    // S13 Gus gag: flies a grape up, drops it, it hops down every terrace into the cart crate
    let gOn = false; nextB.visible = false; bGus.visible = false; grape.visible = false;
    if (t >= gT && t < T0(14)) {
      gOn = true;
      const fk = prog(t, gT, gFly, ease.inOut);
      const gx = lerp(16, 41.5, fk), gy = lerp(yL(16) + 6, yL(41.5) + 4.5, fk) + Math.sin(t * 9) * 0.15;
      const hov = t > gT + gFly;
      gus.position.set(gx, gy + (hov ? Math.sin(t * 10) * 0.2 : 0), 7.5);
      gus.rotation.set(0, hov ? -Math.PI / 2 + 0.4 : 0, 0);
      gus.scale.setScalar(GS);
      gus.userData.flap(t, true);
      grape.visible = true;
      if (t < gDrop) { const hv = new THREE.Vector3(1.05 * GS, 0.95 * GS, 0).applyEuler(gus.rotation); grape.position.copy(gus.position).add(hv); grape.position.y -= 0.35; }
      else {
        const tt = t - gDrop, start = { x: gus.position.x + 0.2, y: gy - 0.6 };
        const j = Math.floor(tt / hopD);
        if (j === 0) { const a = hop(10), u = tt / hopD; grape.position.set(lerp(start.x, a.x, u), lerp(start.y, a.y, u * u), 7.5); }
        else if (j <= 10) { const a = hop(11 - j), b = hop(10 - j), u = (tt - j * hopD) / hopD; grape.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + Math.sin(u * Math.PI) * 1.3, 7.5); }
        else { const a = hop(0), u = clamp((tt - 11 * hopD) / 0.3), cz = V3(cx - 0.45, yL(cx) + HR + 1.25, RZ); grape.position.set(lerp(a.x, cz.x, u), lerp(a.y, cz.y, u) + Math.sin(u * Math.PI) * 1.6, lerp(7.5, RZ, u)); }
        grape.rotation.z = -tt * 9;
      }
      bGus.position.set(gus.position.x - 1.0, gus.position.y + 1.6, gus.position.z + 0.6); showPop(bGus, t, gDrop + 0.5, T0(14));
    } else if (t >= T0(19) - 0.02) {
      gOn = true; gus.scale.setScalar(1.45);
      gus.position.set(GF.x, GF.y + Math.abs(Math.sin(t * 4)) * 0.03, GF.z);
      gus.rotation.set(0, Math.PI + 0.75 + Math.sin(t * 2.2) * 0.07, 0); gWings.forEach(w => (w.rotation.x = (0.95 + 0.1 * Math.max(0, Math.sin(t * 5))) * w.userData.side));
      camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), cu = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      nextB.position.copy(gus.position).addScaledVector(cr, -3.1).addScaledVector(cu, 0.6);
      showPop(nextB, t, T0(19) + 0.5, 1e9);
    }
    gus.visible = gOn;

    // S14 first stone falls, S15 collapse, S17 rebuild
    looseStones.forEach(s => {
      let fall = 0;
      if (s === firstStone) fall = prog(t, tStone, 0.7, ease.in);
      else {
        const order = s.k === 6 ? 0 : s.k === 5 ? 1 : s.k === 7 ? 2 : 3;
        fall = prog(t, tCol + order * 0.6 + s.d * 0.5 + (3 - s.r) * 0.05, 0.6, ease.in);
      }
      const fix = prog(t, tFix + 0.4 + s.d * 2.2 + s.r * 0.1, 0.5, ease.inOut);
      const k = fall * (1 - fix);
      s.m.position.lerpVectors(s.home, s.rest, k); s.m.position.y += Math.sin(k * Math.PI) * 1.2;
      s.m.rotation.set(s.spin.x * k, s.spin.y * k, s.spin.z * k);
      s.m.visible = hstep(s.k, 2).g.scale.y > 0.97;
    });
    [4, 5, 6, 7].forEach((kk, oi) => {
      const st = hstep(kk, 2), order = kk === 6 ? 0 : kk === 5 ? 1 : kk === 7 ? 2 : 3;
      const sl = prog(t, tCol + 0.7 + order * 0.6, 0.8, ease.in) * (1 - prog(t, tFix + 0.2 + oi * 0.2, 1.0, ease.inOut));
      st.inner.position.set(-1.6 * sl, -1.9 * sl, 0); st.inner.rotation.z = 0.28 * sl;
    });
    // mud: hero collapse + village lane
    const hm = t >= tCol + 1.0 && t < tFix + 1.0 ? prog(t, tCol + 1.0, 2.0) * (1 - prog(t, tFix, 1.0)) : 0;
    heroMud.visible = hm > 0.01; heroMud.scale.set(Math.max(0.01, 28 * hm), 1, 1);
    const ml = t >= T0(16) && t < T0(17) + 0.6 ? prog(t, T0(16) + 0.4, 3.6, ease.out) * (1 - prog(t, T0(17), 0.6)) : 0;
    mudLane.visible = ml > 0.01; mudBox.scale.set(Math.max(0.01, mudLen * ml), 1, 1);
    mudPuffs.visible = ml > 0.01;
    if (mudPuffs.visible) mudPuffs.userData.update(t, (i) => { const front = 60 - 48 * ml, x = front + ((i * 0.53 + t * 2.5) % 6), z = -44 + ((i * 7.1) % 3.6) - 1.8; return [x, yR(x) + 0.5 + Math.abs(Math.sin(t * 5 + i)) * 0.4, z, 0.5 + (i % 3) * 0.25]; });
    workers.forEach((w, i) => {
      w.visible = t >= T0(17) && t < T0(18);
      if (!w.visible) return;
      const kk = [4, 5, 6][i]; w.position.set(4 * kk - 1.0 + Math.sin(t * 1.5 + i) * 0.3, 8 + 3 * kk, -6.5 + i * 2.2); w.rotation.y = 0;
      w.userData.walk(t, false); w.userData.arms.forEach((a, j) => (a.rotation.z = -1.2 + Math.sin(t * 6 + i + j * Math.PI) * 0.5));
    });

    // labels
    const bangT = T0(4) + 2.35;
    showPop(lPress, t, T0(4) + 0.9, bangT); showPop(lBang, t, bangT, T0(5));
    showPop(lNoMortar, t, T0(5) + 0.5, T0(6));
    showPop(lLean, t, T0(6) + 0.8, T0(7));
    const w67 = at(/^6/, T0(8), T1(8)) ?? T0(8) + 1.2;
    showPop(l6700, t, w67 - 0.1, T0(9)); showPop(lWalls, t, w67 + 0.4, T0(9));
    showPop(lRail, t, T0(10) + 0.6, T0(11));
    showPop(lFlat, t, T0(11) + 1.4, T0(12));
    const w500 = at(/^500/, T0(16), T1(16)) ?? T0(16) + 1.5;
    showPop(l500, t, w500 - 0.1, T0(17)); showPop(l6h, t, w500 + 0.9, T0(17));
    showPop(lFix, t, T0(17) + 2.0, T0(18));
    showPop(title, t, T0(18) + 0.5, T0(19)); showPop(sub, t, T0(18) + 1.0, T0(19));
  });

  // ---------------- camera ----------------
  const dir = L.withFollow(new Director(camera));
  const G = GF;
  // S0 hook: skim the surf along the cliff foot, then swing up to the raw slope
  dir.follow(0, (t) => {
    const z = 70 - 21 * t, y = 3.2 + 0.9 * t + 2.2 * Math.max(0, t - 2.2) ** 2, x = -7.5 - 1.5 * Math.max(0, t - 2.4) ** 2;
    return { pos: [x, y, z], look: [x + 10, y + 1.5 + 4 * Math.max(0, t - 2.2), z - 12] };
  })
    .add({ t0: T0(1), from: { pos: [-4, 19, -4], look: [16, 21, -12] }, to: { pos: [2, 18.5, -9], look: [16, 20, -14] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [-22, 12, 8], look: [12, 14, -2] }, to: { pos: [-16, 5, 2], look: [4, 6, -4] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [-14, 10, 22], look: [14, 18, 2] }, to: { pos: [-6, 22, 16], look: [20, 26, -2] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [-46, 7.5, 46.5], look: [-34, 6, 53.3] }, to: { pos: [-43.5, 6.6, 47.8], look: [-34, 5.8, 53.3] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(5), orbit: { center: [-34, 4, 53], radius: 12, radius2: 8.5, height: 2.0, height2: 3.6, a0: -2.75, a1: -1.55, lookY: 2.2 }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [8, 30, 26], look: [22, 24, 6] }, to: { pos: [2, 24, 8], look: [18, 22, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: [30, 20, 0], radius: 190, radius2: 160, height: 60, height2: 95, a0: -1.0, a1: -1.9, lookY: 6 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [-4, 13.5, -20], look: [6, 13.5, -12] }, to: { pos: [5, 19, -21], look: [14, 18.5, -12] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(10), from: { pos: [-5, 12, 20], look: [10, 17, 10] }, to: { pos: [12, 26, 20], look: [26, 31, 10] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(11), from: { pos: [1, 6, -44], look: [30, 20, -44] }, to: { pos: [30, 19.5, -44], look: [60, 37, -44] }, ease: ease.linear, push: 0, drift: 0.35 })
    .follow(T0(13), (t) => {
      // track Gus, then the hopping grape
      const tg = t < gDrop + 0.1 ? gus.position.clone() : grape.position.clone();
      const k = prog(t, gDrop, 0.5);
      const off = V3(lerp(-4, -7, k), lerp(2.5, 5, k), lerp(11, 15, k));
      return { pos: tg.clone().add(off).toArray(), look: [tg.x + 1.5, tg.y, tg.z] };
    })
    .add({ t0: T0(14), from: { pos: [8, 27, 12], look: [22, 22, -4] }, to: { pos: [12, 25, 7], look: [23, 22, -4] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(16), from: { pos: [-10, 10, -44], look: [30, 22, -44] }, to: { pos: [-1, 13, -44], look: [40, 30, -44] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(17), from: { pos: [6, 24, 10], look: [22, 22, -4] }, to: { pos: [10, 23, 5], look: [22, 22, -4] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [-84, 32, 14], look: [20, 22, -30] }, to: { pos: [-52, 22, -6], look: [22, 22, -30] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(19), from: { pos: [G.x - 13.6, G.y + 5.2, G.z + 6.0], look: [G.x, G.y + 4.6, G.z] }, to: { pos: [G.x - 12.0, G.y + 4.9, G.z + 2.6], look: [G.x, G.y + 4.3, G.z] }, ease: ease.linear, push: 0, drift: 0.5 });
  dir.punch([T0(2) + 1.2, T0(4) + 2.35, at(/^6/, T0(8), T1(8)), gDrop, at(/^2011/, T0(16), T1(16)), at(/^500/, T0(16), T1(16)), tCol + 0.8, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(4) + 0.9, T0(5) + 0.5, T0(6) + 0.8, at(/^6/, T0(8), T1(8)) ?? T0(8) + 1.2, T0(9) + 1.2, T0(10) + 0.6, T0(11) + 1.4, gDrop + 0.5, (at(/^500/, T0(16), T1(16)) ?? T0(16) + 1.5) - 0.1, T0(17) + 2.0, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let j = 0; j < 12; j++) sfx.push({ t: gDrop + j * hopD, type: 'thud' });
  sfx.push({ t: T0(4) + 2.35, type: 'thud' }, { t: tStone + 0.7, type: 'thud' }, { t: tCol + 0.8, type: 'thud' }, { t: tCol + 1.4, type: 'thud' }, { t: T0(7) + 2.2, type: 'ding' }, { t: T0(12) + 2.0, type: 'ding' }, { t: T0(17) + 3.0, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`cinque-terre: ${steps.length} terrace steps, ${houses.length} houses (${culled} culled)`);
  if (DEBUG) {
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(19)) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
    window.gusBox = t => { const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera)); const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

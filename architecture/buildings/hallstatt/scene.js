// Hallstatt: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): lake surface y=0 on -x. Shore strip x 0..14 (y=1) along z, village |z|<78.
// Slope x 14..54 (rise 0.9), cliff to y=60 at x=60, upper mountain above (middle slice |z|<25 can go x-ray).
// Outside the village (|z|>78) a rock rampart drops straight into the lake; north of z=320 a forested valley plain.
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEBUG = false;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const Wd = words || [];
  const at = (re, a = 0, b = 1e9) => (Wd.find(w => re.test(w.w) && w.s >= a - 0.3 && w.s <= b) || {}).s;

  // ---------------- terrain helpers ----------------
  const upperTop = x => x < 62 ? 60 + (x - 60) * 17.5 : x < 110 ? 95 + (x - 62) * 45 / 48 : x < 200 ? 140 + (x - 110) * 50 / 90 : 190;
  const mainTop = x => x < 0 ? -2 : x < 14 ? 1 : x < 54 ? 1 + (x - 14) * 0.9 : x < 60 ? 37 + (x - 54) * 23 / 6 : upperTop(x);
  const WP = [[-1, 5], [10, 15], [28, 22], [40, 20]];
  const wedgeTop = x => { if (x < -1 || x > 40) return -99; for (let i = 0; i < WP.length - 1; i++) { const [x0, y0] = WP[i], [x1, y1] = WP[i + 1]; if (x <= x1) return lerp(y0, y1, (x - x0) / (x1 - x0)); } return -99; };
  const inWedge = z => z < -78 || (z > 78 && z < 320);
  const surf = (x, z) => { let y = mainTop(x); if (inWedge(z)) y = Math.max(y, wedgeTop(x)); if (z >= 320 && x < 14) y = Math.max(y, 1.25); return y; };

  // ---------------- materials ----------------
  const rockT = L.rockTex(rng, 5), meadT = L.meadowTex(rng, 7), saltT = L.saltTex(rng, 9), plT = L.plasterTex(rng, 8), plkT = L.plankTex(rng, 10);
  const mapMat = (tex, rx, ry, extra = {}) => new THREE.MeshStandardMaterial({ map: L.texRep(tex, rx, ry), roughness: 0.92, ...extra });
  const rockM = mapMat(rockT, 0.05, 0.05);
  const meadM = mapMat(meadT, 0.06, 0.06, { flatShading: true });
  const xrayM = mapMat(rockT, 0.05, 0.05, { transparent: true, depthWrite: true });
  const saltM = mapMat(saltT, 0.12, 0.12);

  // ---------------- lake, terrain ----------------
  kit.water(scene, [4000, 4000], [0, 0, 0]);
  const extr = (pts, z0, z1, m) => {
    const sh = new THREE.Shape(); sh.moveTo(...pts[0]); pts.slice(1).forEach(p => sh.lineTo(...p)); sh.lineTo(...pts[0]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false });
    const ms = new THREE.Mesh(g, m); ms.position.z = z0; ms.castShadow = ms.receiveShadow = true; scene.add(ms); return ms;
  };
  // lower: strip + slope + cliff
  extr([[0, -130], [0, 1], [14, 1], [54, 37], [60, 60], [420, 60], [420, -130]], -1200, 1200, meadM);
  // shore strip paving over the meadow (village only) + quay
  kit.box(scene, [14, 0.15, 156], 0xcfc6b4, [7, 1, 0]);
  kit.box(scene, [3.6, 0.4, 156], 0xb9b0a0, [1.6, 1.0, 0]);
  // upper mountain in 3 slices; the middle one turns x-ray for the salt beat
  const UP = [[60, 60], [62, 95], [110, 140], [200, 190], [420, 190], [420, 60]];
  extr(UP, -1200, -25, rockM); const xraySlice = extr(UP, -25, 25, xrayM); extr(UP, 25, 1200, rockM);
  // lakebed (seen only underwater)
  extr([[0, -2], [0, -130], [-600, -130], [-600, -125], [-40, -125]], -1200, 1200, rockM);
  // rampart outside the village: plain + notched (road ledge) versions, in 20 m segments south so the blast can cut it
  const WPLAIN = [[-1, -3], [-1, 5], [10, 15], [28, 22], [40, 20], [40, -3]];
  const WNOTCH = [[-1, -3], [-1, 1.4], [7, 1.4], [7, 9], [12, 16], [28, 22], [40, 20], [40, -3]];
  const wedgeSegs = [];
  const segZ = [-78]; for (let z = -98; z >= -318; z -= 20) segZ.push(z); segZ.push(-1200);
  for (let i = 0; i < segZ.length - 1; i++) {
    const z1 = segZ[i], z0 = segZ[i + 1];
    wedgeSegs.push({ zc: (z0 + z1) / 2, z1, plain: extr(WPLAIN, z0, z1, rockM), notch: extr(WNOTCH, z0, z1, rockM) });
  }
  wedgeSegs.push({ zc: 200, z1: 78, north: true, plain: extr(WPLAIN, 78, 320, rockM), notch: extr(WNOTCH, 78, 320, rockM) });
  // valley plain to the north (the forest the salt goes to)
  kit.box(scene, [140, 1.4, 900], 0x86a85e, [-56, -0.15, 770]);

  // ---------------- underwater tank (only shown when the camera dives) ----------------
  const tank = new THREE.Group(); scene.add(tank);
  { const g = new THREE.BoxGeometry(600, 126, 900); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1d5a78, side: THREE.BackSide })); m.position.set(-300, -63.2, -100); tank.add(m);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(600, 900), new THREE.MeshBasicMaterial({ color: 0x7cc4de, side: THREE.DoubleSide })); c.rotation.x = Math.PI / 2; c.position.set(-300, -0.25, -100); tank.add(c); }
  tank.visible = false;
  const fogDay = scene.fog.color.clone(), fogNear = scene.fog.near, fogFar = scene.fog.far;

  // ---------------- houses ----------------
  const plasterCols = [0xf6f1e6, 0xf2dfb0, 0xecd29a, 0xf4e8cc, 0xdfe6d2, 0xf1d6c8, 0xf6f1e6, 0xe8dcc0];
  const roofCols = [0x5a4a42, 0x4b4f55, 0x6a3f30, 0x5e5650];
  const plMats = {}, plM = c => plMats[c] || (plMats[c] = new THREE.MeshStandardMaterial({ map: L.texRep(plT, 1, 2), color: c, roughness: 0.9 }));
  const woodM = new THREE.MeshStandardMaterial({ map: L.texRep(plkT, 2, 1), color: 0x8a5a36, roughness: 0.9 });
  const roofMs = roofCols.map(c => L.fm(kit, c));
  const glassM = L.fm(kit, 0x2f3d48, { roughness: 0.3 }), frameM = L.fm(kit, 0xf7f4ee), shutM = L.fm(kit, 0x3f6b4a), flowerM = L.fm(kit, 0xd8453a), balcM = L.fm(kit, 0x6b4428);
  const roofGeo = {};
  const getRoof = (w, d, rh) => { const k = `${w},${d},${rh}`; if (roofGeo[k]) return roofGeo[k];
    const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.7, 0); sh.lineTo(d / 2 + 0.7, 0); sh.lineTo(0, rh); sh.lineTo(-d / 2 - 0.7, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: w + 1.4, bevelEnabled: false }); g.translate(0, 0, -(w + 1.4) / 2); g.rotateY(Math.PI / 2); return (roofGeo[k] = g); };
  function makeHouse(parent, r, { w = 7, d = 8, h = 10, hp = 6, simple = false } = {}) {
    const g = new THREE.Group(); parent.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const pc = plasterCols[Math.floor(r() * plasterCols.length)];
    kit.box(inner, [w, hp + 8, d], 0, [0, -8, 0], { material: plM(pc) });
    if (!simple) kit.box(inner, [w - 0.1, h - hp, d - 0.1], 0, [0, hp, 0], { material: woodM });
    else kit.box(inner, [w, h - hp, d], 0, [0, hp, 0], { material: plM(pc) });
    const rh = 4.2 + r() * 1.2;
    const roof = new THREE.Mesh(getRoof(w, d, rh), roofMs[Math.floor(r() * roofMs.length)]); roof.position.y = h; roof.castShadow = roof.receiveShadow = true; inner.add(roof);
    const gl = [], fr = [], shu = [], fl = [];
    const rowsY = hp >= 5.5 ? [1.9, 4.3] : [2.2]; rowsY.push(hp + 1.5);
    const cols = d >= 8 ? [-2.4, 0, 2.4] : [-1.6, 1.6];
    rowsY.forEach((y, ri) => cols.forEach(z => {
      gl.push({ s: [0.16, 1.2, 0.85], p: [-w / 2 - 0.05, y, z] }); fr.push({ s: [0.1, 1.45, 1.1], p: [-w / 2 - 0.01, y, z] });
      if (ri < rowsY.length - 1 && r() < 0.6) { shu.push({ s: [0.12, 1.25, 0.32], p: [-w / 2 - 0.06, y, z - 0.75] }, { s: [0.12, 1.25, 0.32], p: [-w / 2 - 0.06, y, z + 0.75] }); }
      if (ri < rowsY.length - 1 && r() < 0.5) fl.push({ s: [0.45, 0.35, 1.0], p: [-w / 2 - 0.25, y - 0.8, z] });
    }));
    for (const s of [1, -1]) rowsY.forEach(y => [-1.6, 1.6].forEach(x => { gl.push({ s: [0.8, 1.1, 0.16], p: [x, y, s * (d / 2 + 0.05)] }); fr.push({ s: [1.05, 1.35, 0.1], p: [x, y, s * (d / 2 + 0.01)] }); }));
    const add = (list, m) => { if (!list.length) return; const ms = new THREE.Mesh(L.mergeBoxes(list), m); inner.add(ms); };
    add(fr, frameM); add(gl, glassM); add(shu, shutM); add(fl, flowerM);
    if (!simple && r() < 0.7) {   // wooden balcony on the wood floor, facing the lake
      const bl = [{ s: [1.3, 0.2, d * 0.8], p: [-w / 2 - 0.65, hp + 0.15, 0] }, { s: [0.12, 0.9, d * 0.8], p: [-w / 2 - 1.25, hp + 0.7, 0] }];
      for (let z = -d * 0.4; z <= d * 0.4; z += 0.6) bl.push({ s: [0.08, 0.8, 0.08], p: [-w / 2 - 1.25, hp + 0.65, z] });
      add(bl, balcM); add([{ s: [0.4, 0.3, d * 0.7], p: [-w / 2 - 1.3, hp + 1.25, 0] }], flowerM);
    }
    if (r() < 0.6) kit.box(inner, [0.7, 1.6, 0.7], 0xd8d0c2, [1.2, h + rh * 0.4, d * 0.2]);
    return { g, inner, pc };
  }

  const rH = rng(42), houses = [];
  const colZ = c => -60.5 + c * 11;
  // shore row
  for (let c = 0; c < 12; c++) { const h = 9 + rH() * 2, hp = 5.6 + rH() * 0.9;
    const H = makeHouse(scene, rH, { w: 7, d: 8, h, hp }); H.g.position.set(7, 1.1, colZ(c)); houses.push({ ...H, row: 0, c, final: V3(7, 1.1, colZ(c)), h }); }
  // slope rows 1..4
  const rowX = r => 19.5 + (r - 1) * 8;
  for (let r = 1; r <= 4; r++) for (let c = 0; c < 12; c++) {
    if (r > 1 && rH() < 0.12) continue;
    const z = colZ(c) + (r % 2 ? 5.5 : 0) - (r % 2 && c === 11 ? 11 : 0), x = rowX(r), y = mainTop(x) - 1.9, h = 8.5 + rH() * 2, hp = 5.2 + rH() * 0.8;
    const H = makeHouse(scene, rH, { w: 7, d: 8, h, hp });
    const naive = r <= 2 ? V3(r === 1 ? 15.5 : 23.5, 1.1, colZ(c)) : null;
    houses.push({ ...H, row: r, c, final: V3(x, y, z), naive, h });
  }
  // pile houses over the water
  const pileZ = [-55, -33, -11, 33, 55], pileHouses = [];
  pileZ.forEach((z, i) => {
    const H = makeHouse(scene, rH, { w: 6, d: 7, h: 8, hp: 4.6 });
    const piles = new THREE.Group(); scene.add(piles);
    const pl = []; for (const px of [-2.4, 0, 2.4]) for (const pz of [-2.8, 0, 2.8]) pl.push({ s: [0.45, 9, 0.45], p: [-6 + px, -4.5 + 2.0, z + pz] });
    pl.push({ s: [6.6, 0.4, 7.6], p: [-6, 2.0, z] });
    const pm = new THREE.Mesh(L.mergeBoxes(pl), L.fm(kit, 0x5a3e28)); pm.castShadow = true; piles.add(pm);
    const bridge = kit.box(scene, [3.4, 0.25, 1.6], 0x7a5434, [-1.6, 2.0, z + 2.2]);
    pileHouses.push({ ...H, z, piles, bridge, i });
    H.inner.children[0].scale.y = 1; H.inner.children[0].position.y = 0; // plaster base not buried: rebuild base height
    H.inner.children[0].geometry = new THREE.BoxGeometry(6, 4.6, 7); H.inner.children[0].position.y = 2.3;
  });

  // ---------------- trees ----------------
  const rT = rng(9), treeList = [];
  const addTree = (x, z, s, near) => { const y = surf(x, z); treeList.push({ x, y: y - 0.3, z, s, ry: rT() * 6, near }); };
  for (let i = 0; i < 700; i++) { const z = (rT() < 0.5 ? -1 : 1) * (82 + rT() * 520), x = 12 + rT() * 44; if (z > 318 && z < 330) continue; if (z > 320 && x < 16) continue; addTree(x, z, 0.9 + rT() * 0.6, Math.abs(z) < 300); }
  for (let i = 0; i < 70; i++) addTree(47 + rT() * 7, -76 + rT() * 152, 0.9 + rT() * 0.5, true);
  for (let i = 0; i < 520; i++) { const z = -650 + rT() * 1300, x = 63 + rT() * 90; if (Math.abs(z) < 28) continue; addTree(x, z, 1.1 + rT() * 0.8, Math.abs(z) < 300); }
  for (let i = 0; i < 520; i++) { const z = 340 + rT() * 560, x = -110 + rT() * 98; if (x > -16 && z < 520) continue; addTree(x, z, 1.0 + rT() * 0.7, false); }
  const trees = L.forest(scene, treeList);
  const nearTrees = treeList.map((t, i) => ({ t, i, d: rT() })).filter(o => o.t.near);

  // ---------------- people ----------------
  const shirts = [0x4f8fd6, 0xe86a5c, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47, 0xd98e73];
  const walkers = [];
  for (let i = 0; i < 26; i++) { const p = L.folk(kit, scene, { shirt: shirts[i % shirts.length], seed: i, hat: i % 4 === 0 }); walkers.push({ p, z0: -74 + ((i * 37) % 148), v: (i % 2 ? 1 : -1) * (1.1 + (i % 4) * 0.25), x: 0.7 + (i % 3) * 0.9 }); }

  // ---------------- boats ----------------
  const boatCols = [0x6b4a2e, 0x2f5f6e, 0x7a3b2a, 0x4a5a3a, 0x8a6a3e];
  const lakeBoats = [];
  [[-40, -30, 2.2], [-62, 10, -1.6], [-88, -60, 1.8], [-118, 40, -2.4], [-140, -20, 1.4], [-30, 90, -1.2], [-75, 140, 2.0], [-55, -140, -1.5], [-100, -100, 1.6], [-20, 60, 1.1]].forEach(([x, z, v], i) => {
    const b = L.flatBoat(kit, scene, boatCols[i % 5], i); const rower = L.folk(kit, b.userData.hull, { shirt: shirts[(i + 3) % 8], seed: i }); rower.position.set(-2.4, 0.3, 0);
    lakeBoats.push({ b, x, z0: z, v, rower });
  });
  // hook buoys (close detail for the low flight)
  const buoys = [];
  for (let i = 0; i < 90; i++) { const g = new THREE.Group(); scene.add(g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), L.fm(kit, i % 2 ? 0xf2c14e : 0xffffff)); s.position.y = 0.2; g.add(s); kit.box(g, [0.12, 1.2, 0.12], 0x333333, [0, 0.4, 0]); g.position.set(-176 + i * 1.6, 0, -20 + 4.6 * (i / 90) + (i % 2 ? 1.9 : -1.9) * (1 + (i % 3) * 0.35) + Math.sin(i) * 0.4); s.scale.setScalar(0.8 + (i % 4) * 0.15); buoys.push(g); }

  // ---------------- S1-S2 helpers ----------------
  const lNoRoom = kit.label(scene, 'NO ROOM!', [20, 30, -18], 5);
  const dust = L.puffs(scene, 120, 0xb9ad98);

  // ---------------- S5 depth sounding ----------------
  const sBoat = L.flatBoat(kit, scene, 0x7a3b2a, 3); sBoat.position.set(-52, 0, -92);
  const rope = kit.rod(scene, [-50, 0.3, -92], [-50, -125, -92], 0.12, 0xf4f1ea); rope.visible = false;
  const weight = kit.box(scene, [1.4, 2, 1.4], 0x444a50, [0, 0, 0], { center: true });
  const ticks = []; for (let k = 1; k <= 4; k++) { const m = kit.box(scene, [0.9, 0.35, 0.9], 0xffd36b, [-50, -25 * k, -92], { center: true, emissive: 0xffa400, emissiveIntensity: 0.6 }); ticks.push(m); }
  const l125 = kit.label(scene, '125 m', [-50, -100, -92], 9);

  // ---------------- S6 delivery boats ----------------
  const delBoats = [-25.5, -18.5].map((z, i) => { const b = L.flatBoat(kit, scene, boatCols[i + 1], 7 + i); b.position.set(-30, 0, z); const crates = []; for (let k = 0; k < 4; k++) crates.push(kit.box(b.userData.hull, [0.9, 0.7, 0.9], 0xb08850, [-1.8 + k * 1.1, 0.5, 0])); const rw = L.folk(kit, b.userData.hull, { shirt: shirts[i + 5], seed: i }); rw.position.set(-3.2, 0.3, 0); return { b, z, crates }; });
  const porters = []; for (let i = 0; i < 4; i++) porters.push(L.folk(kit, scene, { shirt: shirts[(i + 1) % 8], crate: true, seed: i * 2 }));

  // ---------------- salt mountain interior (x-ray) ----------------
  const inside = new THREE.Group(); scene.add(inside);
  kit.box(inside, [2, 115, 49], 0x4a3f36, [176, 60, 0]);
  for (let x = 80; x < 172; x += 8) { const top = Math.min(upperTop(x) - 4, 150); const b = kit.box(inside, [8.2, top - 61, 46], 0, [x + 4, 61, 0], { material: saltM }); }
  const gallM = L.fm(kit, 0x3a2e26), timM = L.fm(kit, 0x7a5434);
  const galleries = [64, 90];
  galleries.forEach(y => { kit.box(inside, [14, 0.8, 48], 0, [72, y, 0], { material: gallM }); for (let z = -21; z <= 21; z += 6) { kit.box(inside, [0.5, 5, 0.5], 0, [66, y + 0.8, z], { material: timM }); kit.box(inside, [0.5, 5, 0.5], 0, [78, y + 0.8, z], { material: timM }); kit.box(inside, [12.5, 0.5, 0.6], 0, [72, y + 5.6, z], { material: timM }); } });
  kit.box(inside, [4, 26, 4], 0x3a2e26, [76, 64, 18]);                       // shaft between levels
  const miners = []; for (let i = 0; i < 8; i++) { const m = L.folk(kit, inside, { shirt: 0x6a5a48, lamp: true, hat: true, seed: i, scale: 2.2 }); miners.push({ m, y: galleries[i % 2] + 0.8, z0: -20 + i * 5.3, v: (i % 2 ? 1 : -1) * 2.2, x: 70 + (i % 3) * 2.5 }); }
  // leaching chamber
  const chamber = new THREE.Group(); inside.add(chamber);
  const CH = { x: 73, y: 71, z: -4, w: 12, h: 13, d: 22 };
  kit.box(chamber, [1, CH.h, CH.d], 0, [CH.x + CH.w / 2, CH.y, CH.z], { material: saltM });
  kit.box(chamber, [CH.w, 1, CH.d], 0, [CH.x, CH.y - 1, CH.z], { material: saltM });
  kit.box(chamber, [CH.w, 1, CH.d], 0, [CH.x, CH.y + CH.h, CH.z], { material: saltM });
  for (const s of [-1, 1]) kit.box(chamber, [CH.w, CH.h, 1], 0, [CH.x, CH.y, CH.z + s * CH.d / 2], { material: saltM });
  const waterM = new THREE.MeshStandardMaterial({ color: 0x3f9ad0, transparent: true, opacity: 0.72, roughness: 0.2 });
  const chWater = new THREE.Mesh(new THREE.BoxGeometry(CH.w - 0.4, 1, CH.d - 0.4), waterM); chWater.position.set(CH.x, CH.y, CH.z); chamber.add(chWater);
  const chunks = []; const rC = rng(31); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 + rC(), 0), saltM); m.position.set(CH.x - 3 + rC() * 7, CH.y + 0.9, CH.z - 9 + rC() * 18); chamber.add(m); chunks.push(m); }
  const inflow = kit.rod(inside, [CH.x - 2, CH.y + CH.h + 6, CH.z + 4], [CH.x - 2, CH.y + CH.h - 0.5, CH.z + 4], 0.5, 0x5a7a90);
  const brine = L.puffs(scene, 60, 0x4aa8e0, { emissive: 0x2a88c0, ei: 0.5 });
  const l7000 = kit.label(scene, '7,000 YEARS', [66, 126, -6], 15);
  const lBrine = kit.label(scene, 'BRINE', [70, 100, -6], 6);
  const mineMouth = kit.box(scene, [3, 5, 4.2], 0x2a2420, [60.4, 72.5, 18]);
  kit.box(scene, [3.4, 0.7, 5.2], 0x7a5434, [60, 77.5, 18]);

  // ---------------- S9 salt pans ----------------
  const pan = new THREE.Group(); scene.add(pan); pan.position.set(6.5, 1.1, 71);
  kit.box(pan, [9, 1.4, 8], 0x8b7f70, [0, 0, 0]);
  kit.box(pan, [8, 0.6, 7], 0x3d3d40, [0, 1.4, 0], { metalness: 0.5 });
  const panBrine = kit.box(pan, [7.4, 0.2, 6.4], 0xdfe9ee, [0, 1.85, 0]);
  const fires = []; for (let i = 0; i < 4; i++) fires.push(kit.box(pan, [1.4, 0.8, 1.2], 0xff7a2a, [-3 + i * 2, 0.2, -4.05], { unique: true, emissive: 0xff5a00, emissiveIntensity: 1.2 }));
  for (const [px, pz] of [[-4.6, -4.2], [4.6, -4.2], [-4.6, 4.2], [4.6, 4.2]]) kit.box(pan, [0.4, 7, 0.4], 0x6b4428, [px, 0, pz]);
  kit.box(pan, [10, 0.4, 9.2], 0x5a4a42, [0, 7, 0]);
  const logPile = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 3, 6), L.fm(kit, 0x8a5a34)); m.rotation.x = Math.PI / 2; m.position.set(-6.8 + (i % 3) * 0.72, 1.4 + Math.floor(i / 3) * 0.62, 71 + ((i % 2) - 0.5) * 0.2); m.castShadow = true; scene.add(m); logPile.push(m); }
  const steam = L.puffs(scene, 70, 0xffffff, { opacity: 0.85 });
  const panWorkers = [0, 1].map(i => L.folk(kit, scene, { shirt: shirts[i + 2], seed: i }));

  // ---------------- S10 arrow ----------------
  const arrow = new THREE.Group(); scene.add(arrow);
  { const sh = new THREE.Shape(); sh.moveTo(0, -4); sh.lineTo(150, -4); sh.lineTo(150, -12); sh.lineTo(190, 0); sh.lineTo(150, 12); sh.lineTo(150, 4); sh.lineTo(0, 4); sh.lineTo(0, -4);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }); g.translate(-95, 0, -1.5); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2);
    const am = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffb02e, emissive: 0xff8a00, emissiveIntensity: 0.35, roughness: 0.5 })); am.castShadow = true; arrow.add(am); }
  arrow.position.set(-18, 46, 190);
  const lFlip = kit.label(scene, 'SALT → WOOD', [-18, 82, 170], 26);
  const saltWorks = new THREE.Group(); scene.add(saltWorks); saltWorks.position.set(-8, 1.25, 492);
  kit.box(saltWorks, [16, 7, 12], 0xe8dcc4, [0, 0, 0]); { const r = new THREE.Mesh(getRoof(16, 12, 6), roofMs[2]); r.position.y = 7; saltWorks.add(r); }
  kit.box(saltWorks, [1.4, 9, 1.4], 0x8b7f70, [4, 7, 3]);

  // ---------------- brine pipeline (13,000 trunks -> shown as 6 m segments) ----------------
  const pipePts = [[60.5, 75, 18], [57.6, 50.5, 30], [52, 36.4, 44], [44, 29.1, 62], [38, 24, 90], [32, 22.6, 140], [24, 21.8, 220], [16, 18.8, 300], [12, 17.2, 316], [8, 5, 330], [4, 2.6, 380], [0, 2.6, 440], [-4, 2.6, 484]].map(p => V3(...p));
  const curve = new THREE.CatmullRomCurve3(pipePts, false, 'centripetal');
  const pLen = curve.getLength(), NSEG = Math.floor(pLen / 6);
  const segGeo = new THREE.CylinderGeometry(0.6, 0.6, 6.05, 8), ringGeo = new THREE.CylinderGeometry(0.78, 0.78, 0.5, 8);
  const segMat = L.fm(kit, 0x9a6a3e), ringMat = L.fm(kit, 0x3e3028);
  const segs = [], up = V3(0, 1, 0);
  for (let i = 0; i < NSEG; i++) {
    const u = (i + 0.5) / NSEG, p = curve.getPointAt(u), tg = curve.getTangentAt(u);
    p.y = Math.max(p.y, surf(p.x, p.z) + 0.7);
    const g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(segGeo, segMat); m.castShadow = true; g.add(m);
    const rg = new THREE.Mesh(ringGeo, ringMat); rg.position.y = 3; g.add(rg);
    g.quaternion.setFromUnitVectors(up, tg); g.position.copy(p);
    const gy = surf(p.x, p.z); if (p.y - gy > 1.4) kit.box(scene, [0.4, p.y - gy, 0.4], 0x6b4428, [p.x, gy, p.z]);
    segs.push({ g, final: p.clone(), q: g.quaternion.clone(), u, r: rT() });
  }
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(1.3, 14, 10), new THREE.MeshStandardMaterial({ color: 0x6fd0ff, emissive: 0x2aa8ff, emissiveIntensity: 1.2, transparent: true, opacity: 0.85 })); scene.add(pulse);
  const trail = L.puffs(scene, 40, 0x6fd0ff, { emissive: 0x2aa8ff, ei: 0.8 });
  const chips = L.puffs(scene, 50, 0xe8c48a);
  const l13k = kit.label(scene, '13,000 TRUNKS', [0, 0, 0], 4.5);
  const l40 = kit.label(scene, '40 km', [0, 0, 0], 5);
  const lGravity = kit.label(scene, 'NO PUMPS', [0, 0, 0], 3.2);

  // ---------------- S13 Gus gag ----------------
  kit.box(scene, [3.2, 0.3, 6], 0x7a5434, [-1.6, 0.1, 22]);                 // low wooden landing
  for (const [px, pz] of [[-3, 19.3], [-3, 24.7]]) kit.box(scene, [0.3, 1.6, 0.3], 0x5a3e28, [px, -1, pz]);
  const saltLump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, flatShading: true })); saltLump.position.set(0.7, 1.75, 22); saltLump.castShadow = true; scene.add(saltLump);
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const bSalty = kit.bubble(scene, 'SALTY!', [0, 0, 0], 1.0), bGulp = kit.bubble(scene, 'gulp', [0, 0, 0], 0.8);
  const ripples = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(-3.35, 0.03, 22); scene.add(m); ripples.push(m); }

  // ---------------- S14 road + carts ----------------
  const roadS = new THREE.Group(); scene.add(roadS); roadS.position.set(3, 1.4, -78);
  kit.box(roadS, [8, 0.25, 1122], 0xa89c88, [0, 0, -561]);
  kit.box(roadS, [0.3, 0.8, 1122], 0xd8d0c2, [-3.9, 0.25, -561]);
  const roadN = kit.box(scene, [8, 0.25, 242], 0xa89c88, [3, 1.4, 199]);
  const blast = L.puffs(scene, 120, 0x9a9088);
  const carts = []; for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.8, 1.0, 3.4], 0x7a5434, [0, 0.8, 0]); for (const [wx, wz] of [[1, 1.1], [-1, 1.1], [1, -1.1], [-1, -1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 10), L.fm(kit, 0x3a2a1a)); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.55, wz); g.add(w); }
    kit.box(g, [1.6, 0.8, 1.2], 0xb08850, [0, 1.8, -0.6]);
    kit.box(g, [0.8, 1.1, 2.4], 0x5a3a22, [0, 1.0, 3.3]); kit.box(g, [0.5, 0.8, 0.9], 0x5a3a22, [0, 2.1, 4.6]);
    for (const [lx, lz] of [[0.25, 2.4], [-0.25, 2.4], [0.25, 4.2], [-0.25, 4.2]]) kit.box(g, [0.18, 1.0, 0.18], 0x4a2e1a, [lx, 0, lz]);
    const dr = L.folk(kit, g, { shirt: shirts[i], seed: i, hat: true }); dr.position.set(0, 1.3, 0.8); dr.rotation.y = -Math.PI / 2;
    carts.push(g); g.visible = false;
  }
  const l1890 = kit.label(scene, '1890', [0, 0, 0], 7);

  // ---------------- S15 tunnel ----------------
  const portals = [-110, 110].map(z => { const g = new THREE.Group(); scene.add(g); g.position.set(7, 1.4, z); kit.box(g, [1.2, 7.5, 10.5], 0xd8d0c2, [0, 0, 0]); kit.box(g, [1.4, 5.4, 7.6], 0x1a1a1e, [-0.15, 0, 0]); g.visible = false; return g; });
  const tubeCurve = new THREE.CatmullRomCurve3([V3(8, 4, -110), V3(26, 5, -104), V3(44, 6, -70), V3(46, 6, 0), V3(44, 6, 70), V3(26, 5, 104), V3(8, 4, 110)]);
  const tubeGeo = new THREE.TubeGeometry(tubeCurve, 120, 2.6, 10, false);
  const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false })); tube.renderOrder = 5; scene.add(tube); tube.visible = false;
  const ghostCars = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 4.2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); m.renderOrder = 6; scene.add(m); ghostCars.push(m); }
  const cars = []; for (let i = 0; i < 10; i++) { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7]); c.visible = false; cars.push(c); }
  const l1966 = kit.label(scene, '1966', [0, 0, 0], 8);
  const lTunnel = kit.label(scene, 'TUNNEL', [0, 0, 0], 6);
  const lWH = kit.label(scene, 'WORLD HERITAGE', [10, 96, 0], 14);
  const l1997 = kit.label(scene, '1997', [10, 78, 0], 12);

  // ---------------- finale ----------------
  kit.box(scene, [9, 0.3, 1.8], 0x7a5434, [-4.5, 1.1, 0.5]);                 // jetty
  for (let x = -8; x <= 0; x += 2.6) for (const z of [-0.3, 1.3]) kit.box(scene, [0.3, 3, 0.3], 0x5a3e28, [x, -1.8, z]);
  const post = kit.box(scene, [0.55, 3.6, 0.55], 0x5a3e28, [-9.4, -1.0, 0.5]);
  const GF = V3(-9.4, 2.62, 0.5);
  const title = kit.label(scene, 'HALLSTATT', [0, 0, 0], 22);
  const sub = kit.label(scene, 'Austria', [0, 0, 0], 10);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const wrap = (v, a, b) => a + (((v - a) % (b - a)) + (b - a)) % (b - a);
  const camRU = () => { camera.updateMatrixWorld(); return [new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)]; };

  // timing anchors
  const w125 = at(/^125/, T0(5), T1(5)) ?? T0(5) + 2.5;
  const w7 = at(/^7/, T0(7), T1(7)) ?? T0(7) + 3;
  const w13 = at(/^13/, T0(11), T1(11)) ?? T0(11) + 2;
  const w40 = at(/^40/, T0(12), T1(12)) ?? T0(12) + 0.6;
  const w1890 = at(/^1890/, T0(14), T1(14)) ?? T0(14) + 1;
  const w1966 = at(/^1966/, T0(15), T1(15)) ?? T0(15) + 1.2;
  const w1997 = at(/^1997/, T0(16), T1(16)) ?? T0(16) + 0.5;
  const tFlip = T0(10) + 1.3, tSalty = T0(13) + 1.2;
  let treeKey = '';

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    sun.target.position.set(0, 0, t >= T0(12) && t < T0(13) ? 300 : 0); sun.position.set(sun.target.position.x + 120 + 120 * prog(t, T0(17) - 0.2, 1.4), sun.position.y, sun.target.position.z + 140);

    // lake boats + buoys
    lakeBoats.forEach((o, i) => { const z = wrap(o.z0 + o.v * t, -260, 260); o.b.position.set(o.x, 0, z); o.b.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; o.b.userData.bob(t); o.rower.userData.walk(t, false); o.rower.userData.arms.forEach((a, j) => (a.rotation.z = -1.0 + Math.sin(t * 3 + i) * 0.6)); });
    buoys.forEach((b, i) => { b.position.y = Math.sin(t * 2 + i) * 0.12; b.rotation.z = Math.sin(t * 1.7 + i) * 0.12; b.visible = t < T0(1); });
    sBoat.userData.bob(t);

    // houses: S1 shore + naive rows pop; S2 shake; S3 slope rows climb into place
    houses.forEach((H, n) => {
      const r = H.row;
      if (r === 0 || r <= 2) {
        const k = prog(t, T0(1) + 0.2 + H.c * 0.12 + r * 0.25, 0.5, ease.back);
        if (t < T0(3)) {
          if (r === 0) { H.g.visible = k > 0.01; H.inner.scale.set(1, Math.max(0.01, k), 1); H.g.position.copy(H.final); return; }
          H.g.visible = k > 0.01; H.inner.scale.set(1, Math.max(0.01, k), 1);
          const sh = t >= T0(2) ? Math.sin(t * 40 + n) * 0.25 * (1 - prog(t, T1(2) - 0.4, 0.4)) : 0;
          H.g.position.copy(H.naive); H.g.position.z += sh; H.g.rotation.z = sh * 0.05; return;
        }
      }
      if (r === 0) { H.g.visible = true; H.inner.scale.set(1, 1, 1); H.g.position.copy(H.final); return; }
      H.g.rotation.z = 0; H.inner.scale.set(1, 1, 1);
      const d0 = T0(3) + 0.15 + (r - 1) * 0.65 + H.c * 0.05;
      const k = prog(t, d0, 0.8, ease.inOut);
      if (H.naive) { H.g.visible = true; const p = H.naive.clone().lerp(H.final, k); p.y += Math.sin(k * Math.PI) * 8; H.g.position.copy(p); }
      else { H.g.visible = k > 0.01; H.g.position.copy(H.final); H.g.position.y -= (1 - k) * 22; }
    });
    // S2 dust + label
    dust.visible = t >= T0(2) && t < T0(3);
    if (dust.visible) dust.userData.update(t, i => { const c = i % 12, x = 14 + (i % 3) * 3, ph = ((t - T0(2)) * 1.3 + i * 0.37) % 1; return [x, 2 + ph * 7, colZ(c) + Math.sin(i) * 3, 0.9 * (1 - ph) + 0.2]; });
    showPop(lNoRoom, t, T0(2) + 0.5, T0(3));

    // S4 piles + pile houses
    pileHouses.forEach((P, i) => {
      const kp = prog(t, T0(4) + 0.1 + i * 0.18, 0.4, ease.in), kh = prog(t, T0(4) + 1.4 + i * 0.25, 0.9, ease.inOut);
      P.piles.visible = t >= T0(4); P.piles.position.y = (1 - kp) * 12;
      P.g.visible = t >= T0(4) + 1.3; P.g.position.set(lerp(1, -6, kh), lerp(1.45, 2.2, kh), P.z);
      P.bridge.visible = kh > 0.98;
    });

    // walkers on the quay
    walkers.forEach((w, i) => { w.p.visible = t >= T0(1) + 0.6; const z = wrap(w.z0 + w.v * t, -75, 75); w.p.position.set(w.x, 1.2, z); w.p.rotation.y = w.v > 0 ? -Math.PI / 2 : Math.PI / 2; w.p.userData.walk(t, true, 6.5); });

    // S5 dive: tank, fog, sounding weight
    const under = camera.position.y < -0.2;
    tank.visible = t >= T0(5) && t < T0(6);
    if (under) { scene.fog.color.set(0x2a6f8f); scene.fog.near = 0; scene.fog.far = 110; } else { scene.fog.near = fogNear; scene.fog.far = fogFar; if (t < T0(17) - 0.2) scene.fog.color.copy(fogDay); }
    const wk = prog(t, T0(5) + 0.6, D(5) - 1.4, ease.inOut), wy = lerp(-0.5, -124, wk);
    weight.visible = t >= T0(5) && t < T0(6); weight.position.set(-50, wy, -92);
    rope.visible = weight.visible; if (rope.visible) { rope.scale.y = Math.max(0.01, -wy + 0.3); rope.position.y = 0.3 + (wy - 0.3) / 2; }
    ticks.forEach((m, k) => (m.visible = weight.visible && wy < -25 * (k + 1)));
    showPop(l125, t, Math.max(w125 - 0.1, T0(5) + D(5) * 0.6), T0(6));
    l125.position.set(-50, wy + 13, -92);

    // S6 deliveries
    delBoats.forEach((o, i) => { const k = prog(t, T0(6) - 0.2 + i * 0.4, 2.2, ease.out); o.b.position.set(lerp(-34, -4.6, k), 0, o.z); o.b.rotation.y = 0; o.b.userData.bob(t); o.crates.forEach((c, j) => (c.visible = !(t > T0(6) + 2.2 + j * 0.35 + i * 0.2 && t < T0(7) + 0.5))); });
    porters.forEach((p, i) => { p.visible = t >= T0(6) + 2.0 && t < T0(7); if (!p.visible) return; const k = clamp((t - T0(6) - 2.0 - i * 0.3) / 2.2); p.position.set(lerp(-1.2, 2.0, Math.min(1, k * 3)), 1.2, -22 + (i % 2 ? 1 : -1) * k * 10); p.rotation.y = k < 0.33 ? 0 : (i % 2 ? -Math.PI / 2 : Math.PI / 2); p.userData.walk(t, true, 7); });

    // S7-S8 x-ray mountain
    const xr = t >= T0(7) && t < T0(9) + 0.3 ? prog(t, T0(7) + 1.0, 0.8) * (1 - prog(t, T0(9), 0.3)) : 0;
    xrayM.opacity = 1 - 0.9 * xr; xrayM.depthWrite = xr < 0.5;
    inside.visible = xr > 0.02;
    miners.forEach(o => { const z = wrap(o.z0 + o.v * t, -21, 21); o.m.position.set(o.x, o.y, z); o.m.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; o.m.userData.walk(t, true, 6); });
    const fill = prog(t, T0(8) + 0.3, 2.2, ease.inOut) * (t < T0(9) ? 1 : 0);
    chWater.scale.y = Math.max(0.01, fill * (CH.h - 1)); chWater.position.y = CH.y + chWater.scale.y / 2;
    chunks.forEach((m, i) => { const s = Math.max(0.01, 1 - prog(t, T0(8) + 0.8 + i * 0.08, 1.6)); m.scale.setScalar(s); });
    inflow.visible = t >= T0(8) && t < T0(9);
    brine.visible = t >= T0(8) + 2.0 && t < T0(9);
    if (brine.visible) brine.userData.update(t, i => { const ph = ((t - T0(8)) * 0.8 + i / 60) % 1; const p = ph < 0.5 ? V3(lerp(CH.x - 6, 64, ph * 2), CH.y + 0.5, lerp(CH.z, 18, ph * 2)) : V3(lerp(64, 60.6, (ph - 0.5) * 2), CH.y + 0.5 - (ph - 0.5) * 2 * 1.2, 18); return [p.x, p.y + Math.sin(i * 3) * 0.3, p.z + Math.cos(i * 5) * 0.4, 0.9]; });
    showPop(l7000, t, w7 - 0.1, T0(8));
    showPop(lBrine, t, T0(8) + 2.2, T0(9));

    // S9 pans: fire, steam, trees vanish
    fires.forEach((f, i) => (f.material.emissiveIntensity = 0.9 + 0.6 * Math.abs(Math.sin(t * 9 + i * 1.7))));
    panBrine.material.color.setHex(t >= T0(9) + 1.5 && t < T0(10) ? 0xffffff : 0xbfdcea);
    steam.visible = t >= T0(9) - 0.1 && t < T0(10) + 0.2;
    if (steam.visible) steam.userData.update(t, i => { const ph = ((t * 0.5) + i / 70) % 1; return [6.5 + Math.sin(i * 2.1) * 3.2 + Math.sin(t + i) * ph, 3.4 + ph * 12, 71 + Math.cos(i * 1.3) * 2.8, 0.6 + ph * 1.8]; });
    logPile.forEach((m, i) => (m.visible = !(t >= T0(9) + 0.5 + (17 - i) * 0.12 && t < T0(14))));
    panWorkers.forEach((p, i) => { p.position.set(1.6 + i * 9.0, 1.2, 66.4 + i * 9.4); p.rotation.y = i ? Math.PI / 2 + 0.3 : -Math.PI / 2 + 0.3; p.userData.walk(t, false); p.userData.arms.forEach((a, j) => (a.rotation.z = -1.2 + Math.sin(t * 4 + i + j) * 0.4)); });
    // trees: near forest cleared during S9, regrown from S14
    const gone = t >= T0(9) && t < T0(14);
    const key = gone ? (t < T1(9) + 0.1 ? 'a' + Math.floor(t * 30) : 'gone') : (t >= T0(7) && t < T0(9) + 0.3 ? 'x' : 'all');
    if (key !== treeKey) {
      treeKey = key;
      nearTrees.forEach(o => { const k = gone ? 1 - prog(t, T0(9) + 0.6 + o.d * (D(9) - 1.0), 0.35, ease.in) : 1; trees.setScale(o.i, k); });
      trees.commit();
    }

    // S10 arrow flips
    arrow.visible = t >= T0(10) && t < T0(11);
    if (arrow.visible) { const fk = prog(t, tFlip, 0.6, ease.inOut); arrow.rotation.y = Math.PI * (1 - fk) ; arrow.position.y = 46 + Math.sin(fk * Math.PI) * 10; const s = prog(t, T0(10), 0.4, ease.back); arrow.scale.setScalar(Math.max(0.01, s)); }
    showPop(lFlip, t, tFlip + 0.5, T0(11));

    // S11 pipe assembly (front moves along the line); S12 brine pulse
    const front = t < T0(11) ? 0 : t < T1(11) - 0.6 ? lerp(0.02, 0.32, prog(t, T0(11) + 0.2, D(11) - 0.8, ease.linear)) : lerp(0.32, 1.05, prog(t, T1(11) - 0.6, 0.6, ease.linear));
    segs.forEach((s, i) => {
      s.g.visible = t >= T0(11) - 0.05;
      const ap = front - s.u; const k = clamp(ap / 0.03 + 1);
      if (!s.g.visible) return;
      if (t >= T0(12)) { s.g.position.copy(s.final); s.g.quaternion.copy(s.q); s.g.visible = true; return; }
      s.g.visible = k > 0.001;
      const e = ease.out(k);
      s.g.position.copy(s.final).add(V3((1 - e) * -5, (1 - e) * 9, (1 - e) * (s.r - 0.5) * 6));
      s.g.quaternion.copy(s.q); s.g.rotateZ((1 - e) * 2.4);
    });
    const fp = curve.getPointAt(clamp(front, 0, 1));
    chips.visible = t >= T0(11) && t < T1(11) - 0.6;
    if (chips.visible) chips.userData.update(t, i => { const ph = (t * 1.6 + i / 50) % 1; return [fp.x + Math.sin(i * 7) * ph * 3, fp.y + 0.6 + ph * 2.5 - ph * ph * 3, fp.z + Math.cos(i * 3) * ph * 3, 0.32 * (1 - ph) + 0.05]; });
    showPop(l13k, t, w13 - 0.1, T0(12)); l13k.position.set(fp.x - 2, fp.y + 7.5, fp.z);
    const pu = prog(t, T0(12) + 0.1, D(12) - 0.2, ease.inOut);
    pulse.visible = t >= T0(12) && t < T0(13); const pp = curve.getPointAt(pu); pp.y = Math.max(pp.y, surf(pp.x, pp.z) + 0.7); pulse.position.copy(pp); pulse.scale.setScalar(1 + 0.15 * Math.sin(t * 20));
    trail.visible = pulse.visible;
    if (trail.visible) trail.userData.update(t, i => { const u = clamp(pu - i * 0.003); const p = curve.getPointAt(u); return [p.x, Math.max(p.y, surf(p.x, p.z) + 0.7) + 0.4, p.z, 0.7 * (1 - i / 40)]; });
    showPop(l40, t, w40 - 0.1, T0(13)); l40.position.set(pp.x - 3, pp.y + 8, pp.z + 4);
    showPop(lGravity, t, T0(12) + 2.0, T0(13)); lGravity.position.set(pp.x - 3, pp.y + 4.6, pp.z + 4);

    // S13 Gus pecks salt, then drinks the lake
    let gOn = false; bSalty.visible = bGulp.visible = false; ripples.forEach(r => (r.visible = false));
    saltLump.visible = t < T0(14);
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; const tt = t - T0(13); gus.scale.setScalar(1.1); gus.rotation.set(0, Math.PI, 0);
      if (tt < 1.6) { gus.position.set(1.5, 1.2, 22); gus.rotation.z = -0.55 * Math.max(0, Math.sin(tt * 9)); gus.userData.flap(t, false); }
      else if (tt < 2.3) { const k = (tt - 1.6) / 0.7; gus.position.set(lerp(1.5, -2.5, k), lerp(1.2, 0.25, k) + Math.sin(k * Math.PI) * 1.4, 22); gus.userData.flap(t, true); }
      else { gus.position.set(-2.5, 0.25, 22); gus.rotation.z = -0.75 * Math.max(0, Math.sin((tt - 2.3) * 6)); gus.userData.flap(t, false);
        ripples.forEach((r, i) => { const ph = ((tt - 2.3) * 1.0 + i / 3) % 1; r.visible = true; r.scale.setScalar(0.5 + ph * 4); r.material.opacity = 0.8 * (1 - ph); }); }
      const [cr, cu] = camRU();
      bSalty.position.copy(gus.position).addScaledVector(cu, 1.5).addScaledVector(cr, 0.5); showPop(bSalty, t, tSalty, T0(13) + 2.4);
      bGulp.position.copy(gus.position).addScaledVector(cu, 1.4).addScaledVector(cr, 0.4); showPop(bGulp, t, T0(13) + 2.9, T0(14));
    } else if (t >= T0(18) - 0.02) {
      gOn = true; gus.scale.setScalar(1.3); gus.position.set(GF.x, GF.y + Math.abs(Math.sin(t * 4)) * 0.03, GF.z);
      gus.rotation.set(0, Math.PI - 0.75 + Math.sin(t * 2.2) * 0.07, 0); gus.userData.flap(t, false);
      const [cr, cu] = camRU();
      nextB.position.copy(gus.position).addScaledVector(cr, 1.25).addScaledVector(cu, 0.55);
      showPop(nextB, t, T0(18) + 0.5, 1e9);
    }
    gus.visible = gOn;

    // S14 road blasted out of the rampart, carts roll in
    const bf = prog(t, T0(14) + 0.2, D(14) - 0.6, ease.linear);   // blast front 0..1 over -78 .. -330
    const bz = lerp(-78, -330, bf);
    wedgeSegs.forEach(s => { const cut = t >= T0(14) && (s.north || s.z1 >= bz + 10 || (t >= T0(15))); s.plain.visible = !cut; s.notch.visible = cut; });
    if (t >= T0(15)) wedgeSegs.forEach(s => { s.plain.visible = false; s.notch.visible = true; });
    roadS.visible = t >= T0(14); roadS.scale.z = t >= T0(15) ? 1 : Math.max(0.001, (78 - bz) / 1122 * 1.0 + 0.0001);
    roadN.visible = t >= T0(14);
    blast.visible = t >= T0(14) && t < T0(15);
    if (blast.visible) blast.userData.update(t, i => { const zz = bz + (i % 6) * 4; const ph = ((t * 2 + i / 120) % 1); return [3 + Math.sin(i) * 3, 2.5 + ph * 7, zz + Math.cos(i * 1.7) * 3, (1.6 - ph) * 1.4]; });
    carts.forEach((g, i) => { g.visible = t >= T0(14) + 1.2 && t < T0(15); const z = Math.min(-80, bz + 25 - i * 9 + (t - T0(14)) * 6); g.position.set(3, 1.5, z); g.children.forEach(c => { if (c.geometry && c.geometry.type === 'CylinderGeometry') c.rotation.x = t * 4; }); });
    showPop(l1890, t, w1890 - 0.1, T0(15)); l1890.position.set(-1, 17, -104);

    // S15-S16 tunnel + world heritage
    portals.forEach(p => (p.visible = t >= T0(15)));
    tube.visible = t >= T0(15) + 0.8 && t < T0(17);
    if (tube.visible) tube.geometry.setDrawRange(0, Math.floor(tubeGeo.index.count * prog(t, T0(15) + 0.8, 1.6, ease.out) / 6) * 6);
    cars.forEach((c, i) => {
      c.visible = t >= T0(15) && t < T0(17);
      if (!c.visible) return;
      const L0 = 300, u = wrap((t - T0(15)) * 14 + i * 60, 0, 600);
      if (i % 2 === 0) { // southern approach: drive north, turn into the portal
        const z = -400 + u; if (z < -114) { c.position.set(4.6, 1.5, z); c.rotation.y = -Math.PI / 2; c.visible = true; } else if (z < -104) { const k = (z + 114) / 10; c.position.set(lerp(4.6, 9, k), 1.5, lerp(-114, -110, k)); c.rotation.y = lerp(-Math.PI / 2, 0, k); } else c.visible = false;
      } else { // north portal exit
        const z = 104 + u; if (z < 114) { const k = (z - 104) / 10; c.position.set(lerp(9, 4.6, k), 1.5, lerp(110, 114, k)); c.rotation.y = lerp(Math.PI, Math.PI * 1.5, k); } else { c.position.set(4.6, 1.5, z); c.rotation.y = -Math.PI / 2; }
      }
    });
    ghostCars.forEach((m, i) => { m.visible = tube.visible; if (!m.visible) return; const u = wrap((t - T0(15)) * 0.22 + i / 5, 0, 1); const p = tubeCurve.getPointAt(u); m.position.copy(p); m.lookAt(tubeCurve.getPointAt(Math.min(1, u + 0.01))); });
    showPop(l1966, t, w1966 - 0.1, T0(16)); l1966.position.set(-4, 34, -110);
    showPop(lTunnel, t, T0(15) + 2.2, T0(16)); lTunnel.position.set(-4, 26, -110);
    showPop(lWH, t, T0(16) + 0.2, T0(17)); showPop(l1997, t, w1997 - 0.1, T0(17));

    // titles
    showPop(title, t, T0(17) + 0.4, T0(18)); showPop(sub, t, T0(17) + 0.9, T0(18));
  });

  // ---------------- camera ----------------
  const dir = L.withFollow(new Director(camera));
  const G = GF;
  // S0 hook: skim low over the lake past buoys and boats toward the village strip, then rise toward the cliff
  dir.follow(0, (t) => {
    const u = t / T0(1), x = lerp(-180, -30, ease.inOut(u) * 0.2 + u * 0.8), y = 1.1 + 16 * Math.max(0, u - 0.55) ** 2 * 2.5;
    return { pos: [x, y, -20 + 4.6 * u + Math.sin(t * 2.2) * 0.8], look: [x + 30, y - 0.6 + 26 * Math.max(0, u - 0.5) ** 1.5, -14 + 10 * u + Math.sin(t * 1.6) * 7] };
  })
    .add({ t0: T0(1), from: { pos: [-44, 36, -60], look: [12, -8, -10] }, to: { pos: [-16, 22, -38], look: [18, -4, -16] }, ease: ease.linear, push: 0, drift: 0.45 })
    .add({ t0: T0(3), from: { pos: [-34, 5, -26], look: [20, 10, 6] }, to: { pos: [-40, 46, -22], look: [30, 32, 6] }, ease: ease.inOut, push: 0, drift: 0.25 })
    .add({ t0: T0(4), from: { pos: [-26, 11, 2], look: [-5, -1, 28] }, to: { pos: [-13, 6, 20], look: [-4, 1, 36] }, ease: ease.linear, push: 0, drift: 0.6 })
    .follow(T0(5), (t, u) => {
      const wy = weight.position.y;
      if (u < 0.22) { const k = u / 0.22; return { pos: [lerp(-60, -66, k), lerp(9, 6, k), lerp(-76, -80, k)], look: [lerp(-46, -50, k), lerp(-1, -2, k), lerp(-96, -92, k)] }; }
      const k = (u - 0.22) / 0.78; return { pos: [lerp(-66, -62, k), Math.min(6 - 6 * k * 4, wy + 12), lerp(-80, -66, k)], look: [-50, wy - 3, -92] };
    })
    .add({ t0: T0(6), from: { pos: [-22, 6, -40], look: [-4, 2, -21] }, to: { pos: [-10, 3.6, -31], look: [-1, 2, -21] }, ease: ease.linear, push: 0, drift: 0.5 })
    .add({ t0: T0(7), from: { pos: [-40, 14, -46], look: [10, 16, -6] }, to: { pos: [-38, 84, -40], look: [76, 84, -2] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [24, 92, -38], look: [72, 80, -2] }, to: { pos: [38, 84, -26], look: [72, 78, -2] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(9), from: { pos: [-15, 10, 86], look: [6, 2, 71] }, to: { pos: [-26, 36, 74], look: [22, 14, 150] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(10), from: { pos: [-130, 125, -50], look: [-10, -10, 170] }, to: { pos: [-86, 96, 20], look: [-10, -10, 185] }, ease: ease.linear, push: 0, drift: 0.4 })
    .follow(T0(11), (t) => {
      const fr = clamp(lerp(0.02, 0.32, prog(t, T0(11) + 0.2, D(11) - 0.8, ease.linear)), 0, 1);
      const p = curve.getPointAt(Math.max(0.0, fr - 0.035)); return { pos: [p.x - 10, Math.max(p.y + 12, p.z < 80 ? 50 : 0), p.z - 9], look: [p.x, p.y + 0.5, p.z + 6] };
    })
    .follow(T0(12), (t) => {
      const u = prog(t, T0(12) + 0.1, D(12) - 0.2, ease.inOut), p = curve.getPointAt(Math.max(0, u - 0.03)), q = curve.getPointAt(Math.min(1, u + 0.03));
      const gy = surf(p.x - 8, p.z - 7);
      return { pos: [p.x - 12, Math.max(p.y + 10, gy + 4, p.z < 90 ? 52 : 0), p.z - 7], look: [q.x, q.y, q.z] };
    })
    .add({ t0: T0(13), from: { pos: [-4.6, 3.4, 17.0], look: [-0.6, 0.6, 22] }, to: { pos: [-5.6, 2.6, 19.4], look: [-1.4, 0.4, 22] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [-16, 18, -70], look: [6, -3, -104] }, to: { pos: [-12, 16, -92], look: [6, -3, -140] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [-40, 18, -160], look: [6, -4, -112] }, to: { pos: [-100, 95, -110], look: [20, 0, -10] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [-120, 40, -70], look: [20, 14, 0] }, to: { pos: [-96, 46, 18], look: [20, 18, 0] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [G.x - 9.0, G.y + 4.0, G.z - 4.4], look: [G.x, G.y + 3.7, G.z] }, to: { pos: [G.x - 7.6, G.y + 3.8, G.z - 1.8], look: [G.x, G.y + 3.5, G.z] }, ease: ease.linear, push: 0, drift: 0.4 });
  // titles follow camera framing
  on(t => {
    if (t >= T0(17) && t < T0(18)) { title.position.set(30, 96, 6); sub.position.set(30, 78, 6); }
  });
  dir.punch([T0(2) + 0.2, w125, w7, tFlip, w13, w40, tSalty, w1890, w1966, w1997, T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.5, w125, w7, T0(8) + 2.2, tFlip + 0.5, w13, w40, tSalty, T0(13) + 2.9, w1890, w1966, T0(16) + 0.2, w1997, T0(17) + 0.4, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  pileHouses.forEach((P, i) => sfx.push({ t: T0(4) + 0.5 + i * 0.18, type: 'thud' }));
  for (let j = 0; j < 6; j++) sfx.push({ t: T0(14) + 0.3 + j * 0.6, type: 'thud' });
  sfx.push({ t: T0(5) + D(5) - 0.8, type: 'thud' }, { t: T0(3) + 2.4, type: 'ding' }, { t: T0(12) + D(12) - 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`hallstatt: ${houses.length} houses, ${treeList.length} trees, ${NSEG} pipe segments`);
  if (DEBUG) {
    const upd = updaters.slice(); updaters.length = 0;
    updaters.push(t => { upd.forEach(f => f(t)); if (t >= T0(18)) { dir.apply(t); console.error('GUS ' + t.toFixed(2) + ' ' + JSON.stringify(window.gusBox(t))); } });
    window.gusBox = t => { const b = new THREE.Box3().setFromObject(gus); const pts = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(camera)); const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return { w: +((Math.max(...xs) - Math.min(...xs)) / 2).toFixed(3), cy: +((1 - (Math.max(...ys) + Math.min(...ys)) / 2) / 2).toFixed(3), top: +((1 - Math.max(...ys)) / 2).toFixed(3), bot: +((1 - Math.min(...ys)) / 2).toFixed(3) }; };
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

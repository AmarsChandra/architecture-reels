// Kyoto machiya: the "eel bed" merchant townhouse. Narrow street front, long and deep; shop at the front, family behind,
// a tiny courtyard garden in the middle for light and air, an earth-floored passage front to back with the kitchen
// under a tall open roof, and a slatted lattice front. One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod, segDist,
  roofTex, plasterTex, woodTex, earthTex, tatamiTex, mossTex, streetTex, gableGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, wide: 1, tax: 2, squeeze: 3, eel: 4, dark: 5, garden: 6, tsubo: 7, breeze: 8, shop: 9, how: 10, passage: 11,
    kitchen: 12, gag1: 13, gag2: 14, lattice: 15, seeout: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- constants ----------------
  const SW = 9;                 // street: z in [0, SW]
  const DEP = 20;               // house depth
  const PX = 1.6;               // passage (toriniwa) runs x in [PX, 3]
  const FL = 0.45;              // raised floor level
  const CEIL = 2.9;             // ground-floor ceiling
  const CZ0 = -8.5, CZ1 = -11.5; // courtyard z range (front, back)
  const KZ0 = -5.0, KZ1 = -12;  // kitchen void z range in the passage

  // ---------------- materials ----------------
  const tRoof = roofTex(3); const roofMat = new THREE.MeshStandardMaterial({ map: tRoof, color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
  const tPl = plasterTex(5); const plMat = new THREE.MeshStandardMaterial({ map: tPl, roughness: 0.95 });
  const tPl2 = plasterTex(6, '#d9c7a4'); const plMat2 = new THREE.MeshStandardMaterial({ map: tPl2, roughness: 0.95 });
  const tWood = woodTex(6); const woodMat = new THREE.MeshStandardMaterial({ map: tWood, roughness: 0.85 });
  const tWood2 = woodTex(9, '#6e4a30'); const wood2Mat = new THREE.MeshStandardMaterial({ map: tWood2, roughness: 0.85 });
  const tEarth = earthTex(7); const earthMat = new THREE.MeshStandardMaterial({ map: tEarth, roughness: 1 });
  const tTat = tatamiTex(8); const tatMat = new THREE.MeshStandardMaterial({ map: tTat, roughness: 0.95 });
  const tMoss = mossTex(9); const mossMat = new THREE.MeshStandardMaterial({ map: tMoss, roughness: 1 });
  const tSt = streetTex(10); tSt.repeat.set(60, 4); const stMat = new THREE.MeshStandardMaterial({ map: tSt, roughness: 0.95 });
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x8a5a38, roughness: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1510, roughness: 1 });
  const shojiMat = new THREE.MeshStandardMaterial({ color: 0xf4efe0, roughness: 0.9, emissive: 0x332e22 });

  // ---------------- ground, street ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), kit.mat(0xb9b2a2, { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(400, SW), stMat); street.rotation.x = -Math.PI / 2; street.position.set(0, 0.0, SW / 2); street.receiveShadow = true; scene.add(street);
  for (const z of [0.25, SW - 0.25]) kit.box(scene, [400, 0.06, 0.5], 0x9c9890, [0, 0, z]);   // stone gutter strips
  // distant hills around the basin
  const rH = rng(41);
  for (let n = 0; n < 26; n++) {
    const a = -0.2 + n * 0.25, R = 520 + rH() * 140, h = 70 + rH() * 90;
    const m = new THREE.Mesh(new THREE.ConeGeometry(120 + rH() * 80, h, 7), kit.mat(n % 2 ? 0x6f8f62 : 0x7f9c6c, { roughness: 1 }));
    m.position.set(Math.sin(a) * R, h / 2 - 6, -Math.cos(a) * R * 0.9 - 60); m.rotation.y = rH() * 3; scene.add(m);
  }

  // ---------------- generic machiya rows (instanced) ----------------
  // a house: centre x, front z, facing (+1 = faces +z), width w, seed
  const unitGable = gableGeo(1, 0.5, -0.5, 0, 1);       // ridge along x; z from 0.5 (front eave) to -0.5 (back eave); y 0..1
  const bodies = [], bodies2 = [], dkFront = [], slats = [], hisashi = [], upWin = [], upBars = [], norens = [], roofsL = [], beams = [];
  const occB = [];               // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]
  const houses = [];
  function addHouse(cx, zf, f, w, seed, gate = [0, 1e9], tall = 1) {
    const r = rng(seed);
    const zAt = dz => zf - f * dz;         // dz = depth into the house from the front
    const zc = (a, b) => (zAt(a) + zAt(b)) / 2;
    const H1 = 4.9 * tall, H2 = 4.1;
    (r() < 0.5 ? bodies : bodies2).push({ p: [cx, H1 / 2, zc(0.15, 9.5)], s: [w - 0.06, H1, 9.35] });
    (r() < 0.5 ? bodies : bodies2).push({ p: [cx, H2 / 2, zc(9.5, DEP)], s: [w - 0.06, H2, DEP - 9.5] });
    dkFront.push({ p: [cx, 1.5, zAt(0.05)], s: [w - 0.1, 3.0, 0.2] });
    // lattice slats across the shop window, door bay at one side
    const door = 1.3, side = r() < 0.5 ? 1 : -1, xa = cx - w / 2 + 0.3, xb = cx + w / 2 - 0.3;
    const la = side > 0 ? xa : xa + door, lb = side > 0 ? xb - door : xb;
    for (let x = la; x <= lb; x += 0.14) slats.push({ p: [x, 1.55, zAt(-0.12)], s: [0.055, 2.3, 0.07] });
    beams.push({ p: [(la + lb) / 2, 2.75, zAt(-0.13)], s: [lb - la + 0.1, 0.12, 0.1] }, { p: [(la + lb) / 2, 0.38, zAt(-0.13)], s: [lb - la + 0.1, 0.12, 0.1] });
    if (r() < 0.75) norens.push({ p: [side > 0 ? xb - door / 2 : xa + door / 2, 2.25, zAt(-0.16)], s: [door - 0.15, 0.9, 0.03], c: [0x2b3f66, 0x6a2e2e, 0x3d4a3a, 0x2b3f66][Math.floor(r() * 4)] });
    hisashi.push({ p: [cx, 3.25, zAt(-0.45)], s: [w, 0.1, 1.25], rx: -0.38 * f });
    upWin.push({ p: [cx, 3.95 * (tall > 1 ? 1.05 : 1), zAt(-0.01)], s: [w * 0.62, 0.7, 0.05] });
    for (let k = 0; k < 7; k++) upBars.push({ p: [cx - w * 0.29 + k * w * 0.58 / 6, 3.95 * (tall > 1 ? 1.05 : 1), zAt(-0.05)], s: [0.12, 0.72, 0.06] });
    roofsL.push({ p: [cx, H1 - 0.05, zc(-0.9, 9.6)], s: [w + 0.02, 1.6 + r() * 0.3, 10.5], ry: f > 0 ? 0 : Math.PI });
    roofsL.push({ p: [cx, H2 - 0.05, zc(9.4, DEP + 0.2)], s: [w + 0.02, 1.3, DEP - 9.2], ry: f > 0 ? 0 : Math.PI });
    const zs = [zAt(-1.2), zAt(DEP)];
    occB.push([cx - w / 2, -5, Math.min(...zs), cx + w / 2, H1 + 2.2, Math.max(...zs), ...gate]);
    houses.push({ cx, zf, f, w });
  }
  // the hero's street: both sides
  const rowW = rng(17);
  const lots = [];
  for (const f of [1, -1]) {
    let x = f > 0 ? 9 : -70;
    if (f > 0) { // right of the hero
      while (x < 90) { const w = 5.2 + rowW() * 2.2; lots.push([x + w / 2, f, w]); x += w; }
      x = -9; while (x > -90) { const w = 5.2 + rowW() * 2.2; lots.push([x - w / 2, f, w]); x -= w; }
    } else { while (x < 90) { const w = 5.2 + rowW() * 2.2; lots.push([x + w / 2, f, w]); x += w; } }
  }
  lots.forEach(([cx, f, w], n) => addHouse(cx, f > 0 ? 0 : SW, f, w, 100 + n, [0, 1e9], n % 5 === 2 ? 1.12 : 1));
  // the two plots either side of the hero pop up during the squeeze
  const popNeighbours = [];
  const nbBase = { bodies: bodies.length, bodies2: bodies2.length };
  // background blocks: more machiya rows on parallel streets (roof-scape for the finale)
  for (let row = 1; row <= 7; row++) for (const sgn of [-1, 1]) {
    const zBase = sgn < 0 ? -DEP - (row - 1) * 49 - 9 : SW + DEP + (row - 1) * 49 + 9;  // street fronts
    for (const f of [1, -1]) {
      let x = -160 + rowW() * 6;
      const zf = f > 0 ? zBase - (sgn < 0 ? 0 : 0) : zBase + 9;
      while (x < 160) { const w = 5 + rowW() * 2.6; if (rowW() > 0.05) addHouse(x + w / 2, sgn < 0 ? (f > 0 ? zBase : zBase - 9 - DEP * 0 - 9) : (f > 0 ? zBase : zBase + 9), f, w, 900 + row * 300 + Math.floor(x), [0, 1e9], rowW() < 0.12 ? 1.15 : 1); x += w; }
    }
  }
  const mkInst = (list, mat, cast = true) => instBoxes(scene, mat, list, cast);
  mkInst(bodies, plMat); mkInst(bodies2, plMat2); mkInst(dkFront, darkMat, false); mkInst(slats, slatMat); mkInst(beams, woodMat);
  mkInst(hisashi, roofMat); mkInst(upWin, darkMat, false); mkInst(upBars, plMat, false);
  if (norens.length) mkInst(norens, kit.mat(0xffffff), false);
  instBoxes(scene, roofMat, roofsL, true, unitGable);

  // street life: walkers and cyclists along the hero street
  const walkers = [];
  const rW = rng(23);
  for (let n = 0; n < 34; n++) {
    const bike = n % 4 === 0, g = new THREE.Group(); scene.add(g);
    const p = kit.person(g, [0, bike ? 0.55 : 0, 0], bike ? 0.95 : 1);
    p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x3d4a5a][n % 6]);
    if (bike) {
      for (const dx of [-0.55, 0.55]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 14), kit.mat(0x222222)); wh.position.set(dx, 0.35, 0); g.add(wh); }
      kit.box(g, [1.1, 0.08, 0.08], [0x2f6fb0, 0xe2523c, 0xf2b632][n % 3], [0, 0.55, 0]);
    }
    const d = n % 2 ? 1 : -1;
    walkers.push({ g, bike, d, z: bike ? (d > 0 ? 4.2 : 5.2) : (d > 0 ? 1.6 + rW() * 0.6 : SW - 1.6 - rW() * 0.6), x0: rW() * 160, v: bike ? 4.2 + rW() * 1.2 : 1.2 + rW() * 0.4, ph: rW() * 6 });
  }

  // ---------------- naive wide house (S1-S3) ----------------
  const wide = new THREE.Group(); scene.add(wide); wide.visible = false;
  // built at unit size: 6 wide x 20 deep; scaled to 18 x 7 for the naive version
  const wBody = meshBox(wide, uvBox(6, 4.4, DEP, 2, 2), plMat, [0, 2.2, -DEP / 2]);
  const wFront = meshBox(wide, new THREE.BoxGeometry(5.9, 2.9, 0.15), darkMat, [0, 1.45, 0.02], false);
  const wSlats = []; for (let x = -2.7; x <= 2.7; x += 0.3) wSlats.push({ p: [x, 1.5, 0.12], s: [0.09, 2.3, 0.08] });
  instBoxes(wide, slatMat, wSlats);
  const wRoof = new THREE.Mesh(gableGeo(6.3, 0.8, -DEP - 0.4, 4.35, 6.4), roofMat); wRoof.castShadow = true; wide.add(wRoof);
  const wHis = kit.box(wide, [6, 0.1, 1.1], 0x4a4e54, [0, 3.0, 0.5], { material: roofMat }); wHis.rotation.x = -0.38;
  const plotDirt = kit.box(scene, [18, 0.04, 20], 0xa89a80, [0, 0, -10]); plotDirt.castShadow = false;
  const stakes = []; for (const [x, z] of [[-9, -0.3], [9, -0.3], [-9, -19.7], [9, -19.7], [-3, -0.3], [3, -0.3]]) stakes.push(kit.box(scene, [0.1, 0.9, 0.1], 0xe8d8a8, [x, 0, z]));
  // tax: yellow frontage bar + coin stacks
  const barM = kit.mat(0xffd34a, { emissive: 0x806010 });
  const taxBar = kit.box(scene, [1, 0.25, 0.25], 0, [0, 0, 0], { material: barM }); taxBar.visible = false;
  const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.11, 14);
  const coinMat = kit.mat(0xe0b341, { metalness: 0.6, roughness: 0.35, emissive: 0x3a2a00 });
  const coins = new THREE.InstancedMesh(coinGeo, coinMat, 18 * 12); coins.castShadow = true; coins.frustumCulled = false; scene.add(coins); coins.visible = false;
  // dimension bars for the squeeze
  const dimW = kit.box(scene, [6, 0.18, 0.18], 0, [0, 0, 0], { material: barM }); dimW.visible = false;
  const dimD = kit.box(scene, [0.18, 0.18, 1], 0, [0, 0, 0], { material: barM }); dimD.visible = false;

  // neighbours that pop in beside the hero after the squeeze (simple massing + fronts)
  const nbGrp = [];
  for (const [cx, w, seed] of [[-6, 6, 7], [6, 6, 8]]) {
    const g = new THREE.Group(); scene.add(g); g.visible = false; g.position.x = cx;
    meshBox(g, uvBox(w - 0.06, 4.9, 9.35, 2, 2), plMat2, [0, 2.45, -0.15 - 9.35 / 2]);
    meshBox(g, uvBox(w - 0.06, 4.1, DEP - 9.5, 2, 2), plMat, [0, 2.05, -9.5 - (DEP - 9.5) / 2]);
    meshBox(g, new THREE.BoxGeometry(w - 0.1, 3, 0.2), darkMat, [0, 1.5, -0.05], false);
    const sl = []; for (let x = -w / 2 + 0.3; x <= w / 2 - 1.6; x += 0.14) sl.push({ p: [x, 1.55, 0.12], s: [0.055, 2.3, 0.07] }); instBoxes(g, slatMat, sl);
    const nr = kit.box(g, [1.15, 0.9, 0.03], cx < 0 ? 0x6a2e2e : 0x2b3f66, [w / 2 - 0.95, 1.8, 0.16]);
    const hs = kit.box(g, [w, 0.1, 1.25], 0, [0, 3.2, 0.45], { material: roofMat }); hs.rotation.x = -0.38;
    kit.box(g, [w * 0.62, 0.7, 0.05], 0, [0, 3.6, 0.01], { material: darkMat });
    for (let k = 0; k < 7; k++) kit.box(g, [0.12, 0.72, 0.06], 0, [-w * 0.29 + k * w * 0.58 / 6, 3.6, 0.05], { material: plMat });
    const r1 = new THREE.Mesh(gableGeo(w + 0.02, 0.9, -9.6, 4.85, 6.55), roofMat); r1.castShadow = true; g.add(r1);
    const r2 = new THREE.Mesh(gableGeo(w + 0.02, -9.4, -DEP - 0.2, 4.05, 5.35), roofMat); r2.castShadow = true; g.add(r2);
    nbGrp.push(g);
    occB.push([cx - w / 2, -5, -DEP, cx + w / 2, 7, 1.2, 0, 1e9]);   // conservative: always treat as solid
  }

  // ---------------- the hero machiya (x in [-3,3], z in [-20,0]) ----------------
  const hero = new THREE.Group(); scene.add(hero); hero.visible = false;
  const lid = new THREE.Group(); hero.add(lid);          // ceilings + upper floor + roofs: lifted off for the cutaway
  const inner = new THREE.Group(); hero.add(inner);
  // side walls (shared with neighbours) and back wall
  for (const s of [-1, 1]) meshBox(inner, uvBox(0.2, 5.0, DEP, 2, 2), plMat, [s * 2.9, 2.5, -DEP / 2]);
  meshBox(inner, uvBox(0.2, 1.0, 3.6, 2, 2), plMat, [2.9, 5.0, -10]);
  meshBox(inner, uvBox(6, 3.4, 0.2, 2, 2), plMat, [0, 1.7, -DEP + 0.1]);
  // floors
  meshBox(inner, new THREE.BoxGeometry(1.2, 0.06, DEP), earthMat, [2.2, 0.03, -DEP / 2], false);             // earth passage
  inner.children[inner.children.length - 1].geometry = uvBox(1.2, 0.06, DEP, 1.5, 1.5);
  const floorWood = meshBox(inner, uvBox(4.6, FL, 4.5, 1, 1), wood2Mat, [-0.7, FL / 2, -2.25]);              // shop: boards
  const tat1 = meshBox(inner, uvBox(4.6, FL, 4.0, 1, 2), tatMat, [-0.7, FL / 2, -6.5]);                      // middle room
  const tatC = meshBox(inner, uvBox(4.6, FL, 3.0, 1, 2), tatMat, [-0.7, FL / 2, -10]);                        // courtyard spot (before the garden)
  const tat2 = meshBox(inner, uvBox(4.6, FL, 5.5, 1, 2), tatMat, [-0.7, FL / 2, -14.25]);                     // back room
  const backG = meshBox(inner, uvBox(4.6, 0.08, 3.0, 1.5, 1.5), mossMat, [-0.7, 0.04, -18.5], false);
  for (const z of [0, -4.5, -8.5, -11.5, -17]) kit.box(inner, [0.14, CEIL, 0.14], 0, [PX, 0, z], { material: woodMat });   // posts along the passage
  for (const z of [-4.5, -17]) for (const s of [-1, 1]) kit.box(inner, [0.14, CEIL, 0.14], 0, [s * 2.75, 0, z], { material: woodMat });
  // sliding screens between rooms (shoji), top transoms
  const shoji = (x0, x1, z, parent = inner) => {
    const g = new THREE.Group(); parent.add(g);
    const w = (x1 - x0) / 4;
    for (let k = 0; k < 4; k++) {
      const p = new THREE.Group(); p.position.set(x0 + w * (k + 0.5), FL, z); g.add(p);
      kit.box(p, [w - 0.03, 1.85, 0.04], 0, [0, 0, 0], { material: shojiMat });
      for (let j = 0; j < 4; j++) kit.box(p, [w - 0.02, 0.04, 0.06], 0, [0, 0.1 + j * 0.55, 0], { material: woodMat });
      for (const s of [-1, 1]) kit.box(p, [0.05, 1.85, 0.06], 0, [s * (w / 2 - 0.03), 0, 0], { material: woodMat });
      p.userData.x0 = p.position.x; p.userData.k = k;
    }
    meshBox(g, new THREE.BoxGeometry(x1 - x0, CEIL - FL - 1.85, 0.1), plMat, [(x0 + x1) / 2, FL + 1.85 + (CEIL - FL - 1.85) / 2, z]);
    return g;
  };
  shoji(-2.8, PX - 0.07, -4.5);
  const shojiCF = shoji(-2.8, PX - 0.07, CZ0);             // front of the courtyard (fades in with the garden)
  const shojiCB = shoji(-2.8, PX - 0.07, CZ1);             // back room doors onto the courtyard (slide open in S14)
  shoji(-2.8, PX - 0.07, -17);
  // shop: shelves with bolts of cloth and baskets, a counter
  const shopGoods = new THREE.Group(); inner.add(shopGoods);
  kit.box(shopGoods, [0.5, 2.0, 3.6], 0, [-2.5, FL, -2.4], { material: woodMat });
  const clothC = [0x2b3f66, 0xc0563c, 0xe0c070, 0x4f7a5a, 0x9a6fb0, 0xe8e0d0, 0x8a3040, 0x3a6a8a];
  const bolts = [];
  for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) bolts.push(kit.box(shopGoods, [0.42, 0.28, 0.5], clothC[(j * 3 + k) % 8], [-2.36, FL + 0.25 + j * 0.62, -0.9 - k * 0.58]));
  const counter = kit.box(shopGoods, [1.8, 0.75, 0.6], 0, [0.2, FL, -3.2], { material: woodMat });
  const baskets = [];
  for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.3, 10), kit.mat(0xc8a060)); b.position.set(-0.6 + k * 0.6, FL + 0.15, -0.9); b.castShadow = true; shopGoods.add(b); baskets.push(b); }
  // middle room: low table + cushions; back room: low table, alcove scroll-less shelf
  kit.box(inner, [1.1, 0.32, 0.7], 0, [-0.8, FL, -6.6], { material: wood2Mat });
  const tbl2 = kit.box(inner, [1.2, 0.32, 0.8], 0, [-0.9, FL, -14.2], { material: wood2Mat });
  kit.box(inner, [1.6, 0.2, 0.6], 0, [-1.9, FL, -16.6], { material: woodMat });
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.4, 10), kit.mat(0x3a6a8a)); vase.position.set(-1.9, FL + 0.4, -16.6); inner.add(vase);
  // front facade: dark recess, lattice slats (pop in during S15), beams, door with noren
  meshBox(inner, new THREE.BoxGeometry(5.8, 0.25, 0.12), woodMat, [0, 2.85, 0.02]);
  const heroSlats = [];
  for (let x = -2.75; x <= PX - 0.15; x += 0.14) heroSlats.push(kit.box(inner, [0.055, 2.3, 0.07], 0, [x, 0.4, 0.12], { material: slatMat }));
  kit.box(inner, [PX + 2.85, 0.12, 0.1], 0, [(PX - 2.85) / 2, 2.7, 0.13], { material: woodMat });
  kit.box(inner, [PX + 2.85, 0.4, 0.12], 0, [(PX - 2.85) / 2, 0, 0.1], { material: woodMat });
  const noren = new THREE.Group(); noren.position.set(2.25, 2.75, 0.18); inner.add(noren);
  for (let k = 0; k < 3; k++) { const p = kit.box(noren, [0.36, 0.95, 0.025], 0x2b3f66, [-0.39 + k * 0.39, -0.95, 0]); p.userData.k = k; }
  // fold-down bench in front of the lattice (Gus's final perch)
  const bench = kit.box(inner, [1.6, 0.08, 0.5], 0, [-0.4, 0.42, 0.55], { material: wood2Mat });
  for (const s of [-1, 1]) kit.box(inner, [0.08, 0.42, 0.4], 0, [-0.4 + s * 0.7, 0, 0.55], { material: woodMat });
  // ---- lid: ceilings, upper floor, roofs ----
  meshBox(lid, new THREE.BoxGeometry(5.8, 0.12, 8.5), woodMat, [0, CEIL + 0.06, -4.25]);            // ceiling front block (incl. passage over shop)
  meshBox(lid, new THREE.BoxGeometry(4.5, 0.12, 5.5), woodMat, [-0.75, CEIL + 0.06, -14.25]);       // back room ceiling
  meshBox(lid, new THREE.BoxGeometry(1.25, 0.12, 8), woodMat, [2.25, 3.3, -16]);                    // passage ceiling at the back
  meshBox(lid, uvBox(5.8, 2.0, 8.5, 2, 2), plMat, [0, CEIL + 1.12, -4.25]);                          // upper floor volume
  const upWinH = kit.box(lid, [3.6, 0.7, 0.05], 0, [0, 3.55, 0.02], { material: darkMat });
  for (let k = 0; k < 7; k++) kit.box(lid, [0.12, 0.72, 0.06], 0, [-1.8 + k * 0.6, 3.55, 0.06], { material: plMat });
  const hisH = kit.box(lid, [6, 0.1, 1.25], 0, [0, 3.2, 0.5], { material: roofMat }); hisH.rotation.x = -0.38;
  const roofF = new THREE.Mesh(gableGeo(6.1, 0.9, -CZ0 * -1 - 0.5 - 0, 4.95, 6.7), roofMat); roofF.castShadow = true; lid.add(roofF);
  roofF.geometry = gableGeo(6.1, 0.9, CZ0 + 0.2, 4.95, 6.7);
  const roofB = new THREE.Mesh(gableGeo(6.1, CZ1 - 0.2, -DEP - 0.2, 3.6, 5.0), roofMat); roofB.castShadow = true; lid.add(roofB);
  // kitchen void roof over the passage between the two blocks (tall) + smoke vent on top
  const roofK = new THREE.Mesh(gableGeo(1.6, CZ0 + 0.2, CZ1 - 0.2, 5.1, 5.9), roofMat); roofK.position.x = 2.2; roofK.rotation.y = 0; roofK.castShadow = true; lid.add(roofK);
  roofK.geometry = (() => { const g = gableGeo(1.6, CZ0 + 0.3, CZ1 - 0.3, 5.1, 5.9); return g; })();
  const vent = new THREE.Group(); vent.position.set(2.2, 6.55, -6.2); lid.add(vent);
  kit.box(vent, [1.0, 0.55, 1.2], 0, [0, 0, 0], { material: darkMat });
  const ventRoof = new THREE.Mesh(gableGeo(1.3, 0.8, -0.8, 0.5, 0.95), roofMat); vent.add(ventRoof);
  // lid side walls over the kitchen void (upper part of the passage wall facing the courtyard)
  meshBox(lid, new THREE.BoxGeometry(0.12, 2.0, 3.0), plMat, [PX, 3.0 + 1.0, -10]);
  // courtyard "before" patch (roof over the middle, removed in S6)
  const patch = new THREE.Group(); hero.add(patch);
  meshBox(patch, new THREE.BoxGeometry(4.5, 0.12, 3.0), woodMat, [-0.75, CEIL + 0.06, -10]);
  const patchRoof = new THREE.Mesh(gableGeo(4.6, CZ0 + 0.1, CZ1 - 0.1, 4.4, 5.0), roofMat); patchRoof.position.x = -0.75; patchRoof.castShadow = true; patch.add(patchRoof);
  const patchWall = meshBox(patch, uvBox(4.5, 1.6, 3.0, 2, 2), plMat, [-0.75, CEIL + 0.8, -10]);
  // ---- the courtyard garden (tsuboniwa) ----
  const garden = new THREE.Group(); hero.add(garden); garden.visible = false;
  meshBox(garden, uvBox(4.4, 0.08, 2.9, 1.5, 1.5), mossMat, [-0.75, 0.04, -10], false);
  const gItems = [];
  const rock = (x, z, s, c = 0x8a8478) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), kit.mat(c, { roughness: 1 })); m.position.set(x, s * 0.5, z); m.scale.y = 0.6; m.castShadow = true; garden.add(m); gItems.push(m); return m; };
  rock(-2.3, -9.1, 0.3); rock(-1.5, -11.0, 0.25); rock(0.6, -9.2, 0.2, 0x9a958a);
  for (let k = 0; k < 4; k++) rock(-0.6 + k * 0.45, -10.2 + (k % 2) * 0.25, 0.16, 0xb8b2a4);           // stepping stones
  const basin = new THREE.Group(); basin.position.set(0.8, 0, -10.8); garden.add(basin); gItems.push(basin);
  kit.box(basin, [0.55, 0.45, 0.55], 0x8e897e, [0, 0, 0]);
  kit.box(basin, [0.4, 0.02, 0.4], 0x4f8fae, [0, 0.45, 0]);
  const maple = new THREE.Group(); maple.position.set(-2.2, 0, -11.0); garden.add(maple); gItems.push(maple);
  { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.4, 6), kit.mat(0x5a4030)); tr.position.y = 1.2; tr.rotation.z = 0.12; tr.castShadow = true; maple.add(tr);
    [[0, 2.6, 0, 0.9], [0.5, 2.3, 0.3, 0.6], [-0.4, 2.1, -0.3, 0.6], [0.2, 3.0, -0.3, 0.55]].forEach(([x, y, z, s]) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), kit.mat(0x6f9a45)); c.position.set(x, y, z); c.castShadow = true; maple.add(c); }); }
  const ferns = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 5), kit.mat(0x4f7a3a)); m.position.set(-2.4 + (k % 3) * 0.35, 0.2, -11.0 + Math.floor(k / 3) * 0.3); garden.add(m); gItems.push(m); }
  // stepping stone path / veranda along the back room
  kit.box(garden, [4.4, 0.08, 0.5], 0, [-0.75, FL - 0.08, CZ1 + 0.3], { material: wood2Mat });
  // light: sun shaft into the courtyard + spill into rooms
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.6, 9, 2.4), beamMat); shaft.position.set(-0.75, 4.5, -10); shaft.rotation.x = 0.12; hero.add(shaft); shaft.renderOrder = 5;
  const spillMat = beamMat.clone(); const spills = [];
  for (const [z, d] of [[-7.2, 2.6], [-13.0, 2.6]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, d), spillMat); m.position.set(-0.8, FL + 0.03, z); hero.add(m); spills.push(m); m.renderOrder = 5; }
  const roomLight = new THREE.PointLight(0xffe6b0, 0, 9, 1.4); roomLight.position.set(-0.8, 2.2, -13.6); hero.add(roomLight);
  const midLight = new THREE.PointLight(0xffe6b0, 0, 9, 1.4); midLight.position.set(-0.8, 2.2, -6.8); hero.add(midLight);
  // ---- kitchen in the passage: stove, pots, sink, shelf ----
  const stove = new THREE.Group(); stove.position.set(2.72, 0, -7.2); inner.add(stove);
  kit.box(stove, [0.5, 0.75, 1.5], 0xd8cdb8, [0, 0, 0]);
  for (const dz of [-0.4, 0.4]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.28, 12), kit.mat(0x2a2a2a, { metalness: 0.4 })); pot.position.set(0, 0.89, dz); stove.add(pot); }
  const fireM = kit.mat(0xff7a2a, { emissive: 0xff5a10, emissiveIntensity: 1.5 });
  const fires = [-0.4, 0.4].map(dz => { const f = kit.box(stove, [0.06, 0.18, 0.26], 0, [-0.26, 0.15, dz], { material: fireM }); return f; });
  kit.box(inner, [0.45, 0.8, 1.0], 0x7a6a58, [2.75, 0, -10.2]);                                  // sink block
  kit.box(inner, [0.3, 0.06, 1.8], 0, [2.82, 1.6, -9.0], { material: woodMat });                // shelf
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), kit.mat([0xe8e0d0, 0x3a6a8a, 0xc0563c, 0xe8e0d0][k])); b.position.set(2.82, 1.73, -9.7 + k * 0.45); inner.add(b); }
  // exposed beams in the kitchen void
  for (const z of [-5.8, -7.6, -9.4, -11.2]) kit.box(inner, [1.5, 0.22, 0.22], 0, [2.2, 4.4, z], { material: woodMat });
  kit.box(inner, [0.25, 0.25, 7.2], 0, [2.2, 5.0, -8.5], { material: woodMat });
  // smoke puffs
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xe6e2dc, roughness: 1, transparent: true, opacity: 0.7, depthWrite: false });
  const smokeGeo = new THREE.IcosahedronGeometry(0.34, 0);
  const smoke = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(smokeGeo, smokeMat); m.visible = false; hero.add(m); smoke.push(m); }
  // haze puffs for "stuffy"
  const hazeMat = new THREE.MeshStandardMaterial({ color: 0x9a9080, roughness: 1, transparent: true, opacity: 0.35, depthWrite: false });
  const haze = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), hazeMat); m.visible = false; hero.add(m); haze.push(m); }
  // breeze streaks
  const breezeMat = new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.9, depthWrite: false });
  const breeze = []; for (let k = 0; k < 42; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.9), breezeMat); m.visible = false; scene.add(m); breeze.push(m); m.renderOrder = 6; }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const breezePaths = [
    cat([[-1.5, 1.4, 4], [-1.5, 1.4, -1], [-1.0, 1.3, -5], [-0.9, 1.3, -8.0], [-0.8, 2.2, -10], [-0.6, 5.5, -10.3], [-0.4, 10, -10.5]]),
    cat([[0.5, 1.0, 4], [0.4, 1.1, -1], [0.0, 1.1, -5.5], [-0.2, 1.2, -8.3], [-0.3, 2.6, -9.8], [-0.2, 6.5, -10], [0, 11, -10]]),
    cat([[-1.0, 1.2, -19], [-1.1, 1.2, -16], [-0.9, 1.3, -13], [-0.9, 1.6, -11.6], [-0.8, 3.2, -10.2], [-0.6, 7, -9.9], [-0.5, 11, -9.8]]),
  ];
  // family + shopkeeper + delivery
  const fam = [];
  const seated = (x, z, c, s = 1) => { const g = new THREE.Group(); inner.add(g); const p = kit.person(g, [0, 0, 0], s); p.children[0].material = kit.mat(c); p.children[0].scale.y = 0.62; p.children[0].position.y = 0.42; p.children[1].position.y = 0.98; g.position.set(x, FL, z); g.visible = false; fam.push(g); return g; };
  seated(-1.6, -14.2, 0x8a3040); seated(-0.2, -14.2, 0x3a6a8a); seated(-0.9, -13.5, 0x5f9a74, 0.75);
  const keeper = new THREE.Group(); inner.add(keeper); { const p = kit.person(keeper, [0, 0, 0]); p.children[0].material = kit.mat(0x2b3f66); } keeper.position.set(0.2, FL, -3.8);
  const courier = new THREE.Group(); scene.add(courier); { const p = kit.person(courier, [0, 0, 0]); p.children[0].material = kit.mat(0xd9a05a); kit.box(courier, [0.5, 0.35, 0.4], 0xc8a060, [0.25, 1.2, 0]); }
  courier.visible = false;
  const xMark = new THREE.Group(); scene.add(xMark); xMark.visible = false;
  for (const s of [-1, 1]) { const b = kit.box(xMark, [2.6, 0.3, 0.3], 0, [0, 0, 0], { material: kit.mat(0xe2523c, { emissive: 0x801808 }), center: true }); b.rotation.y = s * Math.PI / 4; b.castShadow = false; }
  const route = new THREE.Group(); scene.add(route); route.visible = false;
  const routeDots = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.45), kit.mat(0xffd34a, { emissive: 0x806010 })); m.position.set(2.2, 0.09, -0.5 - k * 0.75); route.add(m); routeDots.push(m); }
  // back-room door person who slides the doors (S14)
  const opener = new THREE.Group(); inner.add(opener); { const p = kit.person(opener, [0, 0, 0], 0.95); p.children[0].material = kit.mat(0x8a3040); } opener.position.set(-2.3, FL, -12.3); opener.visible = false;

  // ---------------- eel (S4) ----------------
  const eel = new THREE.Group(); scene.add(eel); eel.visible = false;
  const eelSeg = []; const NE = 22;
  for (let k = 0; k < NE; k++) { const r = 0.55 * Math.sin(Math.PI * (k + 2) / (NE + 3)) + 0.12; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), kit.mat(k % 2 ? 0x4c5a3a : 0x55653f)); m.scale.set(1, 0.8, 1.3); m.castShadow = true; eel.add(m); eelSeg.push(m); }
  const eelEyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0xffffff)); const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), kit.mat(0x111111)); p.position.set(0, 0, 0.08); e.add(p); eel.add(e); eelEyes.push([e, s]); }
  const eelFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 6), kit.mat(0x6b7a4a)); eel.add(eelFin);

  // ---------------- Gus + jar ----------------
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const jar = new THREE.Group(); scene.add(jar); jar.visible = false;
  { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); gl.position.y = 0.18; jar.add(gl);
    kit.box(jar, [0.3, 0.06, 0.3], 0x8a5a38, [0, 0.36, 0]); const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 12), kit.mat(0x8a5a38)); loop.position.y = 0.5; jar.add(loop); }
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.95 });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), glowMat); glow.position.y = 0.18; jar.add(glow);
  const jarLight = new THREE.PointLight(0xffd870, 0, 3, 2); jarLight.position.y = 0.2; jar.add(jarLight);

  // ---------------- HUD ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.8) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', CRM = '#ffe9c2';
  const wn = {
    kyoto: wAt(/^Kyoto/i, 0, T1(0) - 0.9),
    wide: wAt(/^wide/i, 1, T0(1) + 1.6),
    taxed: wAt(/^taxed/i, 2, T0(2) + 2.3), street2: wAt(/^street/i, 2, T1(2) - 0.8),
    six: wAt(/^(6|six)/i, 3, T0(3) + 1.6), twenty: wAt(/^(20|twenty)/i, 3, T0(3) + 3.0),
    eel: wAt(/^eel/i, 4, T0(4) + 1.0),
    dark: wAt(/^dark/i, 5, T0(5) + 2.4), stuffy: wAt(/^stuffy/i, 5, T0(5) + 3.0),
    punch: wAt(/^punch/i, 6, T0(6) + 0.9), garden: wAt(/^garden/i, 6, T0(6) + 1.8), sky: wAt(/^sky/i, 6, T1(6) - 0.5),
    tsubo: wAt(/^tsu|^tso|^sub|^boni/i, 7, T0(7) + 0.7), daylight: wAt(/^daylight/i, 7, T0(7) + 2.3),
    air: wAt(/^air/i, 8, T0(8) + 2.2),
    shop: wAt(/^shop/i, 9, T0(9) + 1.2), family: wAt(/^family/i, 9, T0(9) + 2.4),
    back10: wAt(/^back/i, 10, T0(10) + 1.4), bed: wAt(/^bedroom/i, 10, T1(10) - 0.8),
    earth: wAt(/^earth/i, 11, T0(11) + 1.4), length: wAt(/^length/i, 11, T0(11) + 2.6),
    kitchen: wAt(/^kitchen/i, 12, T0(12) + 0.3), rafters: wAt(/^rafter/i, 12, T0(12) + 2.3), smoke: wAt(/^smoke/i, 12, T1(12) - 1.6),
    sunshine: wAt(/^sunshine/i, 13, T0(13) + 1.2), jar: wAt(/^jar/i, 13, T1(13) - 0.4),
    slides: wAt(/^slides/i, 14, T0(14) + 1.5), lights: wAt(/^lights/i, 14, T1(14) - 1.4), without: wAt(/^without/i, 14, T1(14) - 0.8),
    lattice: wAt(/^lattice/i, 15, T0(15) + 2.0),
    watch: wAt(/^watch/i, 16, T0(16) + 1.0), wood: wAt(/^wood/i, 16, T1(16) - 0.5),
    n35: wAt(/^(35|thirty)/i, 17, T0(17) + 3.0),
  };
  H(lbl('OLD KYOTO', CRM), wn.kyoto - 0.4, T0(1), 0, YA, 0.13);
  H(lbl('WIDE HOUSE'), wn.wide - 0.2, T0(2), 0, YA, 0.13);
  H(lbl('TAXED BY WIDTH?', YEL), wn.taxed - 0.1, T0(3), 0, YA, 0.1);
  H(lbl('≈ 6 M FRONT', YEL), wn.six - 0.1, T0(4), 0, YA, 0.11);
  H(lbl('20 M+ DEEP', CRM), wn.twenty - 0.1, T0(4), 0, YB, 0.11);
  H(lbl('EEL BED', GRN), wn.eel - 0.1, T0(5), 0, YA, 0.14);
  H(lbl('DARK', '#c9c3ff'), wn.dark - 0.1, T0(6), 0, YA, 0.13);
  H(lbl('STUFFY', ORG), wn.stuffy - 0.1, T0(6), 0, YB, 0.12);
  H(lbl('TINY GARDEN', GRN), wn.garden - 0.2, T0(7), 0, YA, 0.12);
  H(lbl('TSUBONIWA', YEL), wn.tsubo - 0.1, T0(8), 0, YA, 0.13);
  H(lbl('DAYLIGHT IN', CRM), wn.daylight - 0.1, T0(8), 0, YB, 0.11);
  H(lbl('FRESH AIR', BLU), wn.air - 0.4, T0(9), 0, YA, 0.13);
  H(lbl('SHOP', YEL), wn.shop - 0.1, T0(10), 0, YA, 0.13);
  H(lbl('HOME', CRM), wn.family - 0.1, T0(10), 0, YB, 0.13);
  H(lbl('NO WAY THROUGH?', ORG), wn.back10 - 0.1, T0(11), 0, YA, 0.1);
  H(lbl('EARTH-FLOOR PASSAGE', YEL), wn.earth - 0.2, T0(12), 0, YA, 0.085);
  H(lbl('FRONT TO BACK', CRM), wn.length - 0.1, T0(12), 0, YB, 0.1);
  H(lbl('KITCHEN', CRM), wn.kitchen - 0.1, T0(13), 0, YA, 0.13);
  H(lbl('SMOKE OUT', BLU), wn.smoke - 0.2, T0(13), 0, YB, 0.12);
  const ARRIVE = Math.min(wn.slides + 1.5, T1(14) - 1.9);
  H(kit.bubble(scene, 'Show-off.', [0, 0, 0], 1), ARRIVE + 0.15, T0(15), -0.3, 0.72, 0.15);
  H(lbl('WOODEN LATTICE', YEL), wn.lattice - 0.2, T0(16), 0, YA, 0.11);
  H(lbl('YOU SEE OUT', GRN), wn.watch - 0.2, T0(17), 0, YA, 0.11);
  H(lbl('THEY SEE WOOD', ORG), wn.wood - 0.3, T0(17), 0, YB, 0.11);
  H(lbl('≈ 35,000 STILL STANDING', YEL), wn.n35 - 0.1, T0(18), 0, YA, 0.075);
  H(lbl('KYOTO MACHIYA'), T0(18) + 0.3, END + 1, 0, 1.3, 0.12);
  H(lbl('Kyoto, Japan', CRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.085);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.11);

  // ---------------- lighting helpers ----------------
  const focusSun = (x, z, ext = 60) => {
    sun.target.position.set(x, 0, z); sun.position.set(x + 70, 160, z + 90); sun.target.updateMatrixWorld();
    const c = sun.shadow.camera; if (c.right !== ext) { c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.updateProjectionMatrix(); }
  };
  const base = { hemi: hemi.intensity, sun: sun.intensity };

  // ---------------- timeline ----------------
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const GHOME = V3(-0.3, 0.05, -9.9);                    // Gus under the sunbeam in the courtyard
  const GF = V3(-0.45, 0.46, 0.6);                        // Gus final spot: on the bench in front of the lattice
  let lastCoin = -1;
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 200; scene.fog.far = 900;
    // dark/stuffy middle room, gloomy back room
    let dim = 0;
    if (t >= T0(SN.dark) && t < T0(SN.garden)) dim = prog(t, T0(SN.dark) + 0.2, 1.4);
    if (t >= T0(SN.garden) && t < T0(SN.tsubo)) dim = 1 - prog(t, T0(SN.garden) + 0.6, 1.0);
    if (t >= GG && t < T0(SN.lattice)) dim = 0.75 * (1 - prog(t, wn.slides - 0.1, 0.8));
    if (gold === 0) { hemi.intensity = base.hemi * (1 - 0.65 * dim); sun.intensity = base.sun * (1 - 0.5 * dim); }
    if (t >= T0(SN.finale) && t < T0(SN.reveal)) focusSun(0, -30, 160); else focusSun(0, -8, 32);

    // street life
    walkers.forEach(o => {
      const x = -80 + (((o.x0 + o.d * o.v * t) % 160) + 160) % 160;
      o.g.position.set(x, o.bike ? 0 : Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z);
      o.g.rotation.y = o.d > 0 ? 0 : Math.PI;
      const nearHero = Math.abs(x) < 6;
      o.g.visible = !(t >= T0(SN.follow) - 0.05 && x > -5 && x < 6) && !(t >= T0(SN.lattice) && t < T0(SN.seeout) && nearHero && o.z < 3)
        && !(t >= T0(SN.how) && t < T0(SN.passage) && x > 0 && x < 5 && o.z < 3) && !(t >= T0(SN.reveal) && t < T0(SN.follow) && Math.abs(x) < 8 && o.z < 6.5);
    });

    // naive -> squeeze
    const pre = t < T0(SN.squeeze);
    const sq = t < T0(SN.squeeze) ? 0 : prog(t, wn.six - 0.5, 1.0, ease.inOut);
    const st = t < T0(SN.squeeze) ? 0 : prog(t, wn.twenty - 0.6, 1.1, ease.inOut);
    wide.visible = t >= T0(SN.wide) && t < T0(SN.squeeze) + D(SN.squeeze) * 0.98;
    if (wide.visible) {
      const drop = t < T0(SN.squeeze) ? 1 - prog(t, T0(SN.wide) + 0.1, 0.7, ease.in) : 0;
      wide.position.y = 30 * drop;
      wide.scale.set(lerp(3, 1, sq), 1, lerp(0.35, 1, st));
    }
    hero.visible = !wide.visible && t >= T0(SN.squeeze);
    plotDirt.visible = t < T0(SN.squeeze) + 1.5; stakes.forEach(s => (s.visible = t < T0(SN.squeeze) + 0.5));
    nbGrp.forEach((g, i) => { const k = t < T0(SN.squeeze) ? 0 : prog(t, wn.twenty + 0.3 + i * 0.25, 0.6, ease.back); g.visible = k > 0.001; g.scale.set(1, Math.max(0.001, k), 1); });
    // tax bar + coins
    taxBar.visible = t >= wn.taxed - 0.4 && t < T0(SN.squeeze);
    if (taxBar.visible) { const k = prog(t, wn.taxed - 0.4, 1.2, ease.out); taxBar.scale.set(18 * k + 0.01, 1, 1); taxBar.position.set(-9 + 9 * k, 0.15, 1.0); }
    coins.visible = t >= wn.taxed - 0.3 && t < T0(SN.squeeze) + 0.6;
    if (coins.visible) {
      const key = Math.round(t * 30);
      if (key !== lastCoin) { lastCoin = key; let i = 0;
        for (let m = 0; m < 18; m++) { const ta = wn.taxed - 0.3 + m * 0.07; const n = Math.floor(clamp((t - ta) / 1.4) * 10);
          for (let c = 0; c < 12; c++) { if (c < n) { const fall = c === n - 1 ? clamp(((t - ta) / 1.4 * 10) - c) : 1; _o.position.set(-8.5 + m, 0.06 + c * 0.115 + (1 - fall) * 1.5, 2.2); _o.rotation.set(0, m, 0); _o.scale.setScalar(t > T0(SN.squeeze) ? 1 - prog(t, T0(SN.squeeze), 0.5) + 0.001 : 1); _o.updateMatrix(); coins.setMatrixAt(i, _o.matrix); } else coins.setMatrixAt(i, ZERO); i++; } }
        coins.instanceMatrix.needsUpdate = true; }
    }
    dimW.visible = t >= wn.six - 0.2 && t < T0(SN.eel);
    if (dimW.visible) { const k = prog(t, wn.six - 0.2, 0.5, ease.out); dimW.scale.set(k + 0.01, 1, 1); dimW.position.set(0, 7.2, 1.3); }
    dimD.visible = t >= wn.twenty - 0.2 && t < T0(SN.eel);
    if (dimD.visible) { const k = prog(t, wn.twenty - 0.2, 0.9, ease.out); dimD.scale.set(1, 1, 20 * k + 0.01); dimD.position.set(-3.4, 7.2, -10 * k); }

    // eel slithering along the roof
    eel.visible = t >= T0(SN.eel) - 0.1 && t < T0(SN.dark);
    if (eel.visible) {
      const u = (t - T0(SN.eel) + 0.1) / (D(SN.eel) + 0.2), zh = lerp(9, -26, ease.inOut(u) * 0.75 + u * 0.25);
      eelSeg.forEach((m, k) => { const z = zh + k * 0.55; const x = 0.9 * Math.sin(z * 0.9 + t * 7); const y = 7.25 + (z > -8.6 && z < 0.9 ? 0 : z <= -8.6 ? -0.9 : -0.5) + 0.12 * Math.abs(Math.sin(z * 0.9 + t * 7)); m.position.set(x, y, z); });
      const hd = eelSeg[0].position;
      eelEyes.forEach(([e, s]) => e.position.set(hd.x + s * 0.28, hd.y + 0.25, hd.z - 0.25));
      eelFin.position.set(eelSeg[6].position.x, eelSeg[6].position.y + 0.4, eelSeg[6].position.z); eelFin.rotation.y = 0.1 * Math.sin(t * 7);
    }

    // hero house state
    if (hero.visible) {
      const lidOff = t >= T0(SN.breeze) && t < T0(SN.passage);
      const lk = lidOff ? prog(t, T0(SN.breeze) - 0.05, 0.7, ease.in) : 0;
      lid.position.y = 60 * lk; lid.visible = lk < 0.6;
      // the courtyard appears in S6
      const gk = t < T0(SN.garden) ? 0 : prog(t, wn.punch - 0.1, 0.9, ease.in);
      patch.position.y = 18 * gk; patch.visible = gk < 0.99; patch.rotation.z = 0;
      tatC.visible = gk < 0.5;
      garden.visible = gk > 0.3;
      gItems.forEach((m, i) => { const k = t < T0(SN.garden) ? 0 : prog(t, wn.garden - 0.3 + i * 0.06, 0.45, ease.back); m.scale.setScalar(Math.max(0.001, k)); });
      shojiCF.visible = shojiCB.visible = gk > 0.5;
      const beamK = t < T0(SN.garden) ? 0 : prog(t, wn.punch + 0.2, 0.8) * (lidOff ? 0.5 : 1);
      beamMat.opacity = 0.13 * beamK * (1 - 0.5 * gold);
      shaft.visible = beamK > 0.01 && t < T0(SN.reveal) && !lidOff;
      const spillK = t >= T0(SN.tsubo) && t < T0(SN.breeze) ? prog(t, wn.daylight - 0.3, 0.8) : 0;
      // S14: the back room lights up when the doors slide open
      const openK = t >= G2 && t < T0(SN.lattice) ? prog(t, wn.slides - 0.2, 0.9, ease.inOut) : (t >= T0(SN.lattice) ? 1 : 0);
      shojiCB.children.forEach(p => { if (p.userData.k == null) return; const k = p.userData.k; p.position.x = p.userData.x0 + (k === 1 ? -1.1 : k === 2 ? 1.1 : 0) * openK; p.position.z = CZ1 - (k === 1 || k === 2 ? 0.07 : 0); });
      const roomK = t >= G2 && t < T0(SN.lattice) ? openK : 0;
      spillMat.opacity = 0.25 * Math.max(spillK, roomK);
      spills[0].visible = spillK > 0.01; spills[1].visible = spillK > 0.01 || roomK > 0.01;
      roomLight.intensity = 9 * roomK + 4 * spillK; midLight.intensity = 6 * spillK;
      // shop goods + family pop in during S9
      const gK = t < T0(SN.shop) ? 0 : prog(t, wn.shop - 0.2, 0.6, ease.back);
      shopGoods.visible = t >= T0(SN.shop);
      bolts.forEach((b, i) => b.scale.setScalar(Math.max(0.001, t < T0(SN.shop) ? 0 : prog(t, wn.shop - 0.2 + i * 0.03, 0.4, ease.back))));
      keeper.visible = t >= T0(SN.shop);
      fam.forEach((g, i) => { const k = t < T0(SN.shop) ? 0 : prog(t, wn.family - 0.2 + i * 0.15, 0.5, ease.back); g.visible = k > 0.001 && !(t >= GG && t < T0(SN.lattice)); g.scale.setScalar(Math.max(0.001, k)); });
      keeper.position.y = FL + Math.abs(Math.sin(t * 2.4)) * 0.03;
      // lattice slats: present from the start except during S15 when they pop in one by one
      heroSlats.forEach((s, i) => { const k = t >= T0(SN.lattice) && t < T0(SN.seeout) ? prog(t, T0(SN.lattice) + 0.3 + i * 0.075, 0.3, ease.back) : 1; s.scale.set(1, Math.max(0.001, k), 1); });
      noren.children.forEach((p, k) => { p.rotation.x = 0.12 * Math.sin(t * 2.1 + k * 0.9) + (t >= T0(SN.breeze) && t < T0(SN.shop) ? -0.35 : 0); });
      fires.forEach((f, i) => f.scale.y = 0.7 + 0.4 * Math.abs(Math.sin(t * 9 + i * 2)));
      // smoke
      const smokeOn = t >= T0(SN.kitchen) && t < T0(SN.gag1) + 0.01;
      smoke.forEach((m, k) => {
        if (!smokeOn) { m.visible = false; return; }
        const life = 3.2, ph = ((t - T0(SN.kitchen) + k * life / smoke.length) % life) / life;
        const y = 1.0 + ph * 6.4; const z = -7.2 + Math.sin(k * 1.7 + t) * 0.25 + (y > 5.5 ? (-6.2 + 7.2) * clamp((y - 5.5) / 1.5) : 0);
        m.position.set(2.65 - ph * 0.4 + 0.15 * Math.sin(k + t * 2), y, z); m.scale.setScalar(0.6 + ph * 2.2); m.visible = true;
      });
      smokeMat.opacity = 0.5;
      // haze
      haze.forEach((m, k) => { const on = t >= T0(SN.dark) + 0.8 && t < T0(SN.garden) + 0.8; m.visible = on; if (!on) return; m.position.set(-2.3 + (k % 4) * 1.2 + 0.3 * Math.sin(t * 0.8 + k), 1.2 + (k % 3) * 0.45 + 0.1 * Math.sin(t + k), -5.4 - Math.floor(k / 4) * 1.3); m.scale.setScalar(1 + 0.25 * Math.sin(t * 1.3 + k)); });
      hazeMat.opacity = 0.32 * (t < T0(SN.garden) ? prog(t, T0(SN.dark) + 0.8, 0.6) : 1 - prog(t, T0(SN.garden), 0.8));
    }
    opener.visible = t >= G2 && t < T0(SN.lattice);
    if (opener.visible) { const k = prog(t, G2, wn.slides - G2 - 0.1); opener.position.set(lerp(-2.0, -2.5, k), FL, -12.05); opener.rotation.y = -Math.PI / 2; }
    // breeze streaks (S8)
    const bOn = t >= T0(SN.breeze) && t < T0(SN.shop);
    breeze.forEach((m, k) => {
      if (!bOn) { m.visible = false; return; }
      const path = breezePaths[k % 3], ph = ((t - T0(SN.breeze)) * 0.32 + (k / breeze.length)) % 1;
      const p = path.getPointAt(ph), q = path.getPointAt(Math.min(1, ph + 0.01));
      m.position.copy(p).add(V3(0.25 * Math.sin(k * 2.1), 0.2 * Math.cos(k * 1.3), 0)); m.lookAt(q.add(V3(0.25 * Math.sin(k * 2.1), 0.2 * Math.cos(k * 1.3), 0)));
      m.visible = true; m.scale.z = 1 + 0.5 * Math.sin(k);
    });
    // S10: the courier heads for the rooms; red X; then the route through the passage (S11 start)
    courier.visible = t >= T0(SN.how) && t < T0(SN.passage);
    if (courier.visible) { const k = prog(t, T0(SN.how), D(SN.how) * 0.7, ease.inOut); courier.position.set(lerp(-0.8, -0.8, k), k > 0.32 ? FL : 0, lerp(3.5, -4.6, k)); courier.rotation.y = Math.PI / 2; courier.position.y += Math.abs(Math.sin(t * 7)) * 0.05; }
    xMark.visible = t >= wn.bed - 0.4 && t < T0(SN.passage);
    if (xMark.visible) { const k = prog(t, wn.bed - 0.4, 0.35, ease.back); xMark.position.set(-0.7, 3.2, -9.5); xMark.scale.setScalar(Math.max(0.001, k) * 1.3); }
    route.visible = t >= T0(SN.passage) && t < T0(SN.kitchen);
    if (route.visible) routeDots.forEach((m, k) => { const kk = prog(t, wn.earth - 0.3 + k * 0.05, 0.25, ease.back); m.scale.setScalar(Math.max(0.001, kk)); m.visible = kk > 0.001; });

    // ---- Gus ----
    let gOn = false;
    jar.visible = false; jarLight.intensity = 0;
    if (t >= GG && t < T0(SN.lattice)) {
      gOn = true; fold(); gus.scale.setScalar(0.6);
      let px, pz, py = GHOME.y, face, pitch = 0, hT = 0, hY = 0, fill = 0;
      if (t < G2) {
        // scoop: lean into the sunbeam, jar fills; then hop toward the passage
        const scoop = prog(t, GG + 0.3, 0.6) * (1 - prog(t, GG + 1.2, 0.4));
        fill = prog(t, GG + 0.6, 1.0, ease.out);
        const go = prog(t, wn.jar - 0.6, T1(SN.gag1) - wn.jar + 0.8, ease.inOut);
        px = lerp(GHOME.x, 1.9, go); pz = lerp(GHOME.z, -10.6, go);
        face = go > 0.02 ? Math.atan2(-(-10.6 - GHOME.z), 1.9 - GHOME.x) : lerp(-0.6, -0.6, 0);
        if (go < 0.02) face = 0.4 * Math.sin(t * 1.5) - 1.0;
        pitch = -0.35 * scoop; hT = 0.4 * scoop;
        py += go > 0 && go < 1 ? Math.abs(Math.sin((t - GG) * 10)) * 0.12 : 0;
      } else {
        // along the passage to the back room door, stop at the threshold
        const go = prog(t, G2 + 0.3, ARRIVE - G2 - 0.3, ease.inOut);
        const P = cat([[1.9, 0, -10.6], [2.15, 0, -11.6], [2.1, 0, -12.6], [1.2, 0, -13.0]]).getPoint(go);
        px = P.x; pz = P.z; py = 0.05 + (go > 0.6 ? FL * prog(t, G2 + 1.0, 0.4) : 0);
        const Q = cat([[1.9, 0, -10.6], [2.15, 0, -11.6], [2.1, 0, -12.6], [1.2, 0, -13.0]]).getPoint(Math.min(1, go + 0.02));
        face = go < 0.99 ? Math.atan2(-(Q.z - P.z), Q.x - P.x) : Math.PI;
        if (go >= 0.99) face = Math.PI + 0.5;  // looking into the room, toward the camera side
        py += go > 0 && go < 0.99 ? Math.abs(Math.sin((t - G2) * 10)) * 0.12 : 0;
        fill = 1 - 0.8 * prog(t, ARRIVE + 0.6, 0.8);
        const look = prog(t, ARRIVE + 0.05, 0.4);
        hT = -0.35 * look + 0.05 * Math.sin(t * 3); hY = 0.6 * look;
      }
      gus.position.set(px, py, pz); gus.rotation.set(0, face, pitch); head.rotation.set(0, hY, hT);
      // jar hangs from the beak
      const bk = V3(0.98 * 0.6, 1.17 * 0.6, 0).applyAxisAngle(V3(0, 1, 0), face).add(gus.position);
      jar.visible = true; jar.position.set(bk.x, bk.y - 0.5, bk.z); jar.rotation.y = face; jar.rotation.z = 0.08 * Math.sin(t * 6);
      glow.scale.setScalar(Math.max(0.001, fill)); jarLight.intensity = 1.5 * fill;
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(0.6);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(1.3 * (1 - landK), 0.35 * Math.sin(landK * Math.PI), 0.2 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { unfold(); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.015 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.2, -0.04, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };   // camera sits at +z of Gus (in the street)
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.006 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.005 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-66, 5.5, 3.0], [-42, 4.0, 3.2], [-22, 3.2, 4.2], [-11, 2.4, 4.4], [-4, 6.5, 6.6]]);
  const hookLook = cat([[-40, 4, 3], [-20, 2.6, 3], [-6, 1.6, 1], [2, 1, -2], [0, 0, -8]]);
  dir
    // S0 hook: rush down the street, close past lattice fronts, rise over the empty plot
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 74 })
    // S1-S2 the wide house drops; dolly along its front as the tax bar and coins appear
    .follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-12, 7, k), lerp(6.5, 2.6, k), 6.5], look: [lerp(-5, 3, k), lerp(1.2, 1.2, k), -2] }; }, { fov: 76 })
    // S3-S4 high three-quarter: squeeze and stretch, then the eel slithers back along the roof
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(4, 1.5, k), lerp(25, 21, k), lerp(8.5, 5.5, k)], look: [0, 0, lerp(-7, -10, k)] }; }, { fov: 64 })
    // S5 inside the middle room, gloomy
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2.3, -1.4, k), lerp(1.7, 1.5, k), lerp(-4.9, -5.6, k)], look: [lerp(0.5, 1.2, k), 1.3, -8.8] }; }, { fov: 74 })
    // S6-S7 above the roof as the patch lifts and the garden pops; then crane down into the courtyard
    .follow(T0(6), (t, u) => {
      const k = ease.cruise(u);
      const P = cat([[-7, 12, -3.5], [-3.5, 10.5, -6.5], [-0.75, 7.8, -9.3], [-0.75, 3.4, -9.1]]).getPoint(k);
      const L = cat([[-0.75, 3, -10], [-0.75, 1.5, -10.2], [-0.75, 0.6, -10.6], [-0.9, 1.0, -13.8]]).getPoint(k);
      return { pos: P.toArray(), look: L.toArray() };
    }, { fov: 66 })
    // S8 cutaway (lid lifted): streams of air flow in from the street, through the rooms and up the courtyard
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2.5, 1.0, k), lerp(13, 11.5, k), lerp(4.5, 2.5, k)], look: [-0.5, 1.5, lerp(-7.5, -9.5, k)] }; }, { fov: 66 })
    // S9-S10 cutaway fly along the house from the front: shop, home, the courier and the red X
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-1.2, -0.6, k), lerp(11.5, 10.5, k), lerp(5.5, -6.5, k)], look: [lerp(-0.2, -0.4, k), 0.5, lerp(-4, -14, k)] }; }, { fov: 66 })
    // S11 low rush down the passage, front to back
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [2.12, lerp(1.25, 1.55, k), lerp(-0.6, -13.6, k)], look: [2.2, 1.0, lerp(-6, -20, k)] }; }, { fov: 74 })
    // S12 kitchen: from the passage behind the stove, tilt up the tall open roof
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2.05, 2.1, k), lerp(1.4, 1.9, k), lerp(-10.3, -11.3, k)], look: [2.5, lerp(1.0, 6.2, k), lerp(-7.2, -6.5, k)] }; }, { fov: 76 })
    // S13 the courtyard: Gus scoops sunshine into his jar and hops off toward the passage
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2.4, 0.0, k), lerp(2.3, 1.4, k), lerp(-8.85, -8.95, k)], look: [lerp(-0.3, 1.7, k), 0.55, lerp(-10.0, -10.7, k)] }; }, { fov: 68 })
    // S14 the back room: doors slide, light floods in, Gus arrives at the threshold
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2.3, -0.9, k), lerp(1.9, 1.35, k), lerp(-16.5, -15.2, k)], look: [lerp(0.0, 0.9, k), 1.5, -12.0] }; }, { fov: 70 })
    // S15 close slide along the facade as the slats pop in
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4.5, 2.5, k), lerp(1.8, 1.4, k), lerp(2.6, 2.1, k)], look: [lerp(-2.0, 2.8, k), 1.4, 0] }; }, { fov: 66 })
    // S16 from inside the shop: looking out through the slats at the street
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-1.2, -0.4, k), 1.45, lerp(-2.0, -0.9, k)], look: [lerp(-0.4, 0.4, k), 1.3, 4] }; }, { fov: 70 })
    // S17 crane up over the roofscape toward the hills
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, -34, k), 4.5 + 57.5 * Math.pow(k, 0.6), lerp(6.5, 70, k)], look: [lerp(-4, 10, k), lerp(4, 0, k), lerp(-8, -80, k)] }; }, { fov: 64 })
    // S18 golden hour: glide past the hero front
    .follow(T0(18), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, 0.45, k), R = lerp(6.4, 6.0, k); return { pos: [Math.sin(a) * R, lerp(1.6, 2.6, k), Math.cos(a) * R], look: [0, 3.0, -2] }; }, { fov: 72 })
    // S19 Gus on the bench, camera gliding in alongside
    .follow(T0(19), (t, u) => {
      const d = lerp(5.25, 5.05, clamp((t - T0(19)) / (END - T0(19)))), cy = GF.y + 2.35 * 0.6;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.taxed, wn.six, wn.twenty, wn.eel, wn.dark, wn.punch, wn.tsubo, wn.shop, wn.earth, wn.smoke, wn.without, wn.lattice, wn.n35, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: wn.slides + 0.5, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  // solid boxes of the hero house interior [x0,y0,z0,x1,y1,z1,tFrom,tTo] (only while the hero is shown)
  const HS = T0(SN.squeeze), INF = 1e9;
  const heroB = [
    [2.8, -1, -DEP, 3.4, 5, 0.3, HS, INF], [-3.4, -1, -DEP, -2.8, 5, 0.3, HS, INF],        // side walls
    [-3, -1, -DEP - 1, 3, 4, -DEP + 0.2, HS, INF],                                       // back wall
    [-3, -1, -0.05, 3, 3.0, 0.25, HS, INF],                                             // front wall / lattice
    [-3, -1, -12, PX, FL + 0.15, 0, HS, INF], [-3, -1, -17.1, PX, FL + 0.15, -11.4, HS, INF],   // raised floors (courtyard excluded)
    [2.42, -1, -8.0, 3, 1.1, -6.4, HS, INF], [2.5, -1, -10.75, 3, 0.9, -9.65, HS, INF],  // stove, sink
    [-3, CEIL - 0.1, -8.5, 3, 5.2, 0.3, HS, INF],                                        // ceiling + upper floor (front)
    [-3, CEIL - 0.1, -17.1, PX, 4.2, -11.4, HS, INF],                                     // back room ceiling
    [PX - 0.1, 3.0, -11.6, PX + 0.1, 5.2, -8.4, HS, INF],                                // upper passage wall over the courtyard side
    [-3, CEIL - 0.1, -11.6, PX, 5.2, -8.4, HS, T0(SN.garden) + 0.6],                      // patch before the garden
  ];
  // interior partitions as thin slabs (with the passage opening at x > PX)
  for (const z of [-4.5, -17]) heroB.push([-3, FL, z - 0.06, PX, CEIL, z + 0.06, HS, INF]);
  heroB.push([-3, FL, CZ0 - 0.06, PX, CEIL, CZ0 + 0.06, T0(SN.garden), INF]);
  heroB.push([-3, FL, CZ1 - 0.06, PX, CEIL, CZ1 + 0.06, T0(SN.garden), INF]);
  const roofs = [[-3.2, 4.8, -8.8, 3.2, 7.4, 1.0], [-3.2, 3.5, -DEP - 0.3, 3.2, 5.2, -11.3], [1.4, 5.0, -11.8, 3.0, 6.0, -8.2], [1.6, 6.2, -7.0, 2.8, 7.6, -5.4]];
  const lidOnAt = t => !(t >= T0(SN.breeze) && t < T0(SN.passage));
  const blocked = (p, t) => {
    if (p.y < 0.25) return 'ground';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'house';
    if (t >= HS) {
      for (const b of heroB) { if (!lidOnAt(t) && b[1] >= CEIL - 0.2) continue; if (t >= b[6] && t < b[7] && p.x > b[0] - 0.15 && p.x < b[3] + 0.15 && p.y > b[1] - 0.15 && p.y < b[4] + 0.15 && p.z > b[2] - 0.15 && p.z < b[5] + 0.15) return 'hero' + heroB.indexOf(b); }
      if (lidOnAt(t)) for (const b of roofs) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'roof';
    }
    if (t >= T0(SN.wide) && t < T0(SN.squeeze) + D(SN.squeeze) && p.x > -9.5 && p.x < 9.5 && p.z > -DEP && p.z < 1.2 && p.y < 7) return 'wide';
    for (const o of walkers) if (o.g.visible && Math.abs(p.x - o.g.position.x) < 1.0 && Math.abs(p.z - o.g.position.z) < 0.7 && p.y < 2.2) return 'person';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.03; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (!blocked.last || t - blocked.last > 0.08) console.error(`machiya: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(2)).join(',')}`); blocked.last = t; }
  }
  console.error(`machiya: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = (m) => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const turn = ((gus.rotation.y - finalFace(t)) * 180 / Math.PI).toFixed(0);
      console.error(`machiya: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% headX=${(((h.x0 + h.x1) / 2 + 1) / 2 * 100).toFixed(0)}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${turn}deg`);
      camera.fov = lf; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

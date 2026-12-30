// Mjøstårnet (Brumunddal, beside lake Mjøsa): an 18-storey tower framed in glulam. Naive log stack, glued boards,
// a giant corner column, wind racking fixed by facade diagonals, timber core and floors, the concrete top floors that
// calm the sway, a fire test, Gus hugging a column, local forest timber, and the finished tower.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, lakeTex, glulamTex, plankTex, cltTex, facadeTex, concreteTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, logs: 1, crush: 2, glue: 3, col: 4, wind: 5, diag: 6, core: 7, floors: 8, sway: 9, concrete: 10, fire: 11, test: 12, gag1: 13, gag2: 14, forest: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- constants ----------------
  const LY = 0.6, SH = 4.3, NF = 18, H = NF * SH;           // land height, storey height, storeys, frame height (77.4)
  const yL = i => LY + i * SH;                               // level i floor height
  const TZ = 10, XS = [-17, -8.5, 0, 8.5, 17], ZS = [2, 10, 18];
  const CROWN = 8.0;                                         // timber crown on the roof: top at LY + 85.4
  const ROADZ = -14, LANE_W = -12.3, LANE_E = -15.7, SHORE = -26;
  const UPV = V3(0, 1, 0);
  const rodGeo = new THREE.BoxGeometry(1, 1, 1); rodGeo.translate(0, 0.5, 0);
  const occB = [];                                           // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]

  // ---------------- materials ----------------
  const lTex = lakeTex(2); lTex.repeat.set(900, 900);
  const lakeMat = new THREE.MeshStandardMaterial({ map: lTex, color: 0xa9c4cc, roughness: 0.35, metalness: 0.1 });
  const gTex = glulamTex(5, 6); const glulamMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.75 });
  const gTex2 = glulamTex(7, 4, [205, 160, 104]); gTex2.repeat.set(1, 6); const beamMat = new THREE.MeshStandardMaterial({ map: gTex2, roughness: 0.75 });
  const diagMat = new THREE.MeshStandardMaterial({ map: glulamTex(11, 5, [200, 150, 95]), roughness: 0.75 });
  const cltT = cltTex(8); const cltMat = new THREE.MeshStandardMaterial({ map: cltT, roughness: 0.8 });
  const floorMat = new THREE.MeshStandardMaterial({ map: cltTex(12), color: 0xf0dcc0, roughness: 0.8 });
  const conT = concreteTex(4, 196); const conMat = new THREE.MeshStandardMaterial({ map: conT, color: 0xb9b9b6, roughness: 0.9 });
  const plTex = plankTex(6); const plankMat = new THREE.MeshStandardMaterial({ map: plTex, roughness: 0.85 });
  const facT = facadeTex(9); const facMat = new THREE.MeshStandardMaterial({ map: facT, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7fa6bd, roughness: 0.15, metalness: 0.3, emissive: 0x1a2a34 });
  const lamTex = canvasTex(32, 256, (g, w, h) => {        // horizontal lamellae for the glued beam (20 layers)
    const r = rnd(31);
    for (let k = 0; k < 20; k++) { const v = (r() - 0.5) * 40; g.fillStyle = `rgb(${214 + v},${170 + v * 0.8},${112 + v * 0.6})`; g.fillRect(0, k * h / 20, w, h / 20); g.fillStyle = 'rgba(95,58,25,0.7)'; g.fillRect(0, k * h / 20, w, 2); }
  });
  const lamMat = new THREE.MeshStandardMaterial({ map: lamTex, roughness: 0.75 });

  // ---------------- lake, land, far hills ----------------
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), lakeMat); lake.rotation.x = -Math.PI / 2; lake.receiveShadow = true; scene.add(lake);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x86b46a, roughness: 1 });
  meshBox(scene, new THREE.BoxGeometry(4000, LY + 3, 2200), grassMat, [0, (LY - 3) / 2, SHORE + 1100], false);
  kit.box(scene, [4000, LY + 3.05, 1.2], 0x8d8a82, [0, -3, SHORE + 0.4]);                 // stone embankment
  occB.push([-3000, -50, SHORE, 3000, LY + 0.5, 3000, 0, 1e9]);
  // lakeshore road + promenade
  kit.box(scene, [3000, 0.06, 7], 0x5a5e64, [150, LY, ROADZ]);
  for (let x = -1300; x < 1600; x += 9) kit.box(scene, [3.5, 0.08, 0.2], 0xf2efe6, [x, LY + 0.02, ROADZ]);
  kit.box(scene, [3000, 0.12, 2.6], 0xcfc6b4, [150, LY, -9.2]);                             // pavement on the town side
  const deckMat = new THREE.MeshStandardMaterial({ map: plankTex(14), color: 0xd8b48a, roughness: 0.9 });
  deckMat.map.repeat.set(60, 4);
  meshBox(scene, new THREE.BoxGeometry(420, 0.2, 6.2), deckMat, [0, LY + 0.1, -22.4], false);   // promenade boardwalk
  const posts = [];
  for (let x = -209; x < 210; x += 2.5) posts.push({ p: [x, LY + 0.75, SHORE + 0.5], s: [0.12, 1.1, 0.12] });
  instBoxes(scene, kit.mat(0x6a5038), posts, false);
  kit.box(scene, [420, 0.1, 0.16], 0x6a5038, [0, LY + 1.25, SHORE + 0.5]);
  // far hills across the lake and behind the town
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x5f7f6a, roughness: 1, flatShading: true });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x4f7a52, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat); m.scale.set(260 + rH() * 260, 60 + rH() * 70, 160 + rH() * 120); m.position.set(-2200 + n * 300 + rH() * 100, -10, -1500 - rH() * 300); scene.add(m); }
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hillMat2); m.scale.set(240 + rH() * 200, 70 + rH() * 60, 160 + rH() * 120); m.position.set(-1900 + n * 300 + rH() * 100, -15, 820 + rH() * 260); scene.add(m); }

  // ---------------- trees (instanced) ----------------
  const spruceGeo = new THREE.ConeGeometry(1, 1, 7); spruceGeo.translate(0, 0.5, 0);
  const roundGeo = new THREE.IcosahedronGeometry(1, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.28, 1, 5); trunkGeo.translate(0, 0.5, 0);
  const treeList = [];                                         // {x,z,h,type}
  const rT = rng(17);
  const freeOfTown = (x, z) => !(x > -24 && x < 24 && z > -2 && z < 24) && !(x > -92 && x < -14 && z > -6 && z < 42) && !(x > -175 && x < -125 && z > 35 && z < 85) && !(x > 180 && x < 240 && z > 4 && z < 50);
  for (let n = 0; n < 1700; n++) {                             // forest east of the tower
    const x = 70 + rT() * 900, z = -6 + Math.pow(rT(), 0.8) * 700;
    if (!freeOfTown(x, z)) continue;
    treeList.push({ x, z, h: 10 + rT() * 9, type: rT() < 0.75 ? 0 : 2 });
  }
  for (let n = 0; n < 500; n++) {                              // town gardens + hills
    const x = -600 + rT() * 660, z = 26 + rT() * 600;
    if (!freeOfTown(x, z)) continue;
    treeList.push({ x, z, h: 6 + rT() * 6, type: rT() < 0.4 ? 0 : 1 });
  }
  for (let x = -400; x < -95; x += 11) if (freeOfTown(x, -7.5)) treeList.push({ x: x + rT() * 3, z: -6.5, h: 6 + rT() * 3, type: 1 });
  {
    const sp = treeList.filter(o => o.type !== 1), rd = treeList.filter(o => o.type === 1), c = new THREE.Color();
    const spM = new THREE.InstancedMesh(spruceGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), sp.length);
    const trM = new THREE.InstancedMesh(trunkGeo, kit.mat(0x6b4f36), treeList.length);
    const rdM = new THREE.InstancedMesh(roundGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), rd.length);
    const d = new THREE.Object3D(); let ti = 0;
    sp.forEach((o, i) => {
      const pine = o.type === 2, r = pine ? 2.2 : 2.4 + o.h * 0.08;
      d.position.set(o.x, LY + (pine ? o.h * 0.45 : 1.2), o.z); d.rotation.set(0, i, 0); d.scale.set(r, pine ? o.h * 0.55 : o.h - 1.2, r); d.updateMatrix(); spM.setMatrixAt(i, d.matrix);
      spM.setColorAt(i, c.set(pine ? 0x4f7a3e : [0x2f5a3a, 0x386644, 0x2a4f34][i % 3]));
      d.position.set(o.x, LY, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, pine ? o.h * 0.5 : 2, 1); d.updateMatrix(); trM.setMatrixAt(ti++, d.matrix);
    });
    rd.forEach((o, i) => {
      d.position.set(o.x, LY + o.h * 0.55, o.z); d.rotation.set(0, i, 0); d.scale.set(o.h * 0.33, o.h * 0.38, o.h * 0.33); d.updateMatrix(); rdM.setMatrixAt(i, d.matrix);
      rdM.setColorAt(i, c.set([0x6faa55, 0x5f9a4a, 0x7db45e][i % 3]));
      d.position.set(o.x, LY, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, o.h * 0.4, 1); d.updateMatrix(); trM.setMatrixAt(ti++, d.matrix);
    });
    [spM, trM, rdM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });
  }

  // ---------------- town: small houses, a few blocks ----------------
  const houses = [], roofs = [];
  const rHo = rng(23);
  for (let n = 0; n < 420; n++) {
    const x = -560 + rHo() * 640, z = 30 + rHo() * 520;
    if (!freeOfTown(x, z) || x > 60) continue;
    const w = 8 + rHo() * 6, d = 7 + rHo() * 4, h = 4.5 + rHo() * 4 + (rHo() < 0.12 ? 8 : 0), ry = (rHo() < 0.5 ? 0 : Math.PI / 2) + (rHo() - 0.5) * 0.1;
    if (houses.some(o => Math.abs(o.x - x) < 14 && Math.abs(o.z - z) < 14)) continue;
    houses.push({ x, z, w, d, h, ry });
  }
  for (let x = -560; x < -100; x += 22) { const z = 2 + rHo() * 10; houses.push({ x, z, w: 10, d: 8, h: 5 + rHo() * 3, ry: 0 }); }
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), houses.map((o, i) => ({ p: [o.x, LY + o.h / 2, o.z], s: [o.w, o.h, o.d], ry: o.ry, c: [0xa8402e, 0xf1ede4, 0xe8c46a, 0x8aa0b4, 0xf1ede4, 0xb85a3a][i % 6] })));
  const roofGeo = new THREE.ConeGeometry(1, 1, 4); roofGeo.rotateY(Math.PI / 4); roofGeo.translate(0, 0.5, 0);
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), houses.map((o, i) => ({ p: [o.x, LY + o.h, o.z], s: [o.w * 0.78, 2.6, o.d * 0.78], ry: o.ry, c: [0x3a3a3a, 0x6a3426, 0x4a4f55][i % 3] })), true, roofGeo);
  houses.forEach(o => { const e = Math.max(o.w, o.d) / 2 + 0.8; occB.push([o.x - e, -10, o.z - e, o.x + e, LY + o.h + 3.5, o.z + e, 0, 1e9]); });

  // paved plaza in front of the tower
  const paveTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(77); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 175 + r() * 40; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(70,65,60,0.6)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  paveTex.repeat.set(70 / 2.4, 12 / 2.4);
  meshBox(scene, new THREE.BoxGeometry(70, 0.1, 12), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 }), [12, LY + 0.02, -3.5], false);
  // annex: long low timber hall west of the tower
  meshBox(scene, uvBox(64, 11, 34, 8.5, 5.5), facMat, [-52, LY + 5.5, 17], true);
  kit.box(scene, [65, 0.6, 35], 0x6c5a48, [-52, LY + 11, 17]);
  occB.push([-85, -10, -1, -19, LY + 13, 35, 0, 1e9]);

  // cars on the lakeshore road, people on the promenade, sailboats
  const cars = [];
  for (let n = 0; n < 14; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, LY, w ? LANE_W : LANE_E], style.PALETTE.cars[n % 7], w ? Math.PI : 0); cars.push({ c, w, x0: n * 97, v: 13 + (n % 3) * 2 }); }
  const walkers = [];
  const rW = rng(44);
  for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, LY + 0.2, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); walkers.push({ p, d: n % 2 ? 1 : -1, z: -24.4 + rW() * 3.6, x0: rW() * 400, v: 1.1 + rW() * 0.5, ph: rW() * 6 }); }
  const boats = [];
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.6, side: THREE.DoubleSide });
  for (let n = 0; n < 6; n++) {
    const b = new THREE.Group(); scene.add(b);
    kit.box(b, [6, 1, 2], [0xffffff, 0x2f6fb0, 0xe8e2d6][n % 3], [0, 0, 0]);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, 0, 9, 0, 3.6, 1, 0], 3)); sg.computeVertexNormals();
    const s = new THREE.Mesh(sg, sailMat); s.position.x = -1; b.add(s);
    kit.box(b, [0.15, 9, 0.15], 0x444444, [-1, 0.5, 0]);
    boats.push({ b, x0: -300 + n * 140, z: -90 - n * 70 - (n % 2) * 40, v: (n % 2 ? 1 : -1) * (2 + n * 0.3) });
  }

  const hookBoat = new THREE.Group(); scene.add(hookBoat);
  kit.box(hookBoat, [7, 1.1, 2.4], 0xe2523c, [0, 0, 0]);
  { const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, 0, 10, 0, 0, 1, 4.2], 3)); sg.computeVertexNormals(); const sl = new THREE.Mesh(sg, sailMat); hookBoat.add(sl); }
  kit.box(hookBoat, [0.18, 10, 0.18], 0x444444, [0, 0.5, 0]);
  hookBoat.position.set(-49, 0.4, -108); hookBoat.rotation.y = Math.PI / 2;
  occB.push([-54, -5, -113, -44, 12, -103, 0, 1e9]);
  // ---------------- the tower (all parts in one group, so it can rack and sway) ----------------
  const tower = new THREE.Group(); scene.add(tower); tower.matrixAutoUpdate = false;
  // columns: corner columns 1.5 m (x) by 0.625 m (z), the rest 0.62 square
  const cols = [];
  XS.forEach(x => ZS.forEach(z => {
    if (x === 0 && z === 10) return;
    const corner = Math.abs(x) === 17 && z !== 10;
    const w = corner ? 1.5 : 0.62, d = corner ? 0.625 : 0.62;
    const m = new THREE.Mesh(rodGeo, glulamMat); m.castShadow = true; m.receiveShadow = true;
    const cx = corner ? x - Math.sign(x) * 0.75 + Math.sign(x) * 0.75 : x;   // centred on the grid line
    m.position.set(cx, LY, z); m.scale.set(w, H, d); m.userData = { w, d, x: cx, z, corner }; tower.add(m); cols.push(m);
  }));
  // beams: every floor, along x on the three column lines and along z on the four outer lines
  const beamList = [];
  for (let i = 1; i <= NF; i++) {
    for (const z of ZS) beamList.push({ i, p: [0, yL(i) - 0.35, z], s: [34.6, 0.7, 0.45] });
    for (const x of [-17, -8.5, 8.5, 17]) beamList.push({ i, p: [x, yL(i) - 0.35, TZ], s: [0.45, 0.7, 16.4] });
  }
  const beamIM = instBoxes(tower, beamMat, beamList);
  // diagonals: zigzag in every facade, each spanning three storeys
  const diags = [];
  const addFacade = (axis, fixed, a0, a1, nrm) => {            // axis 'x': facade at z=fixed, bays along x
    const bays = axis === 'x' ? [[-17, -8.5], [-8.5, 0], [0, 8.5], [8.5, 17]] : [[2, 10], [10, 18]];
    bays.forEach(([p0, p1], b) => {
      for (let j = 0; j < 6; j++) {
        const up = (j + b) % 2 === 1;
        const pa = up ? p0 : p1, pb = up ? p1 : p0;
        const A = axis === 'x' ? V3(pa, yL(3 * j) + 0.3, fixed) : V3(fixed, yL(3 * j) + 0.3, pa);
        const B = axis === 'x' ? V3(pb, yL(3 * j + 3) - 0.7, fixed) : V3(fixed, yL(3 * j + 3) - 0.7, pb);
        const m = new THREE.Mesh(rodGeo, diagMat); m.castShadow = true; m.userData = { r: 0.5, r2: 0.45 }; tower.add(m); m.visible = false;
        diags.push({ m, A, B, j, nrm, f: diags.length });
      }
    });
  };
  addFacade('x', 2, 0, 0, V3(0, 0, -1)); addFacade('x', 18, 0, 0, V3(0, 0, 1)); addFacade('z', -17, 0, 0, V3(-1, 0, 0)); addFacade('z', 17, 0, 0, V3(1, 0, 0));
  // core: solid-wood lift and stair shafts, one ring of panels per storey; a slot on the lake side shows the lift car
  const coreList = [];
  for (let s = 0; s < NF; s++) {
    const y = yL(s) + SH / 2;
    coreList.push({ s, p: [0, y, 13], s3: [10, SH, 0.3] }, { s, p: [-5, y, 10], s3: [0.3, SH, 6] }, { s, p: [5, y, 10], s3: [0.3, SH, 6] }, { s, p: [-4.1, y, 7], s3: [1.8, SH, 0.3] }, { s, p: [2.1, y, 7], s3: [5.8, SH, 0.3] }, { s, p: [0, y, 10], s3: [0.25, SH, 5.6] });
  }
  const coreIM = instBoxes(tower, cltMat, coreList.map(o => ({ p: o.p, s: o.s3 })));
  const liftCar = kit.box(tower, [2.2, 2.6, 2.2], 0xdfe6ea, [-2, 0, 8.4], { metalness: 0.4, roughness: 0.3 });
  kit.box(liftCar, [2.0, 1.4, 0.05], 0x6f9ab4, [0, -0.6, -1.12], {});
  // floors: timber decks up to level 11, concrete slabs 12-18
  const slabs = [];
  for (let i = 1; i <= NF; i++) {
    const conc = i >= 12;
    const m = meshBox(tower, uvBox(34.4, 0.32, 16.4, 6, 6), conc ? conMat : floorMat, [0, yL(i) + 0.16, TZ], true);
    m.visible = false; slabs.push({ m, i, conc });
  }
  // cladding, ground-floor glass, roof and the timber crown (finished tower)
  const clad = new THREE.Group(); tower.add(clad);
  meshBox(clad, uvBox(36.3, H - SH, 18.3, 36.3 / 8, SH), facMat, [0, yL(1) + (H - SH) / 2, TZ], true);
  kit.box(clad, [36.7, 0.5, 18.7], 0x5a4632, [0, yL(1) - 0.25, TZ]);
  kit.box(clad, [36.6, 1.1, 18.6], 0x6c5a48, [0, yL(NF), TZ]);
  meshBox(clad, new THREE.BoxGeometry(32.6, SH - 0.5, 14.6), glassMat, [0, LY + (SH - 0.5) / 2, TZ], false);
  const mull = [];
  for (let x = -16.2; x <= 16.21; x += 1.35) for (const z of [TZ - 7.32, TZ + 7.32]) mull.push({ p: [x, LY + (SH - 0.5) / 2, z], s: [0.12, SH - 0.5, 0.12] });
  for (let z = TZ - 7.2; z <= TZ + 7.21; z += 1.35) for (const x of [-16.32, 16.32]) mull.push({ p: [x, LY + (SH - 0.5) / 2, z], s: [0.12, SH - 0.5, 0.12] });
  for (const z of [TZ - 7.33, TZ + 7.33]) mull.push({ p: [0, LY + 2.6, z], s: [32.6, 0.1, 0.12] });
  instBoxes(clad, kit.mat(0x3a3f47), mull, false);
  kit.box(clad, [6, 1.1, 1.2], 0x8a6a4a, [8, LY, TZ - 4]);                         // reception desk
  for (let n = 0; n < 7; n++) kit.person(clad, [-12 + n * 4.1, LY, TZ - 5 + (n % 3) * 1.6]);
  for (let n = 0; n < 5; n++) { const lt = kit.box(clad, [1.2, 0.08, 1.2], 0xfff2c0, [-12 + n * 6, LY + SH - 0.7, TZ - 4], { emissive: 0xffe08a }); lt.castShadow = false; }
  const crownV = [], crownH = [];
  for (let x = -17; x <= 17.01; x += 4.25) for (const z of [2, 10, 18]) crownV.push({ p: [x, yL(NF) + 1.1 + (CROWN - 1.1) / 2, z], s: [0.55, CROWN - 1.1, 0.55] });
  for (const y of [yL(NF) + 4.6, yL(NF) + CROWN - 0.3]) { for (const z of [2, 10, 18]) crownH.push({ p: [0, y, z], s: [34.6, 0.55, 0.5] }); for (let x = -17; x <= 17.01; x += 4.25) crownH.push({ p: [x, y, TZ], s: [0.5, 0.55, 16.5] }); }
  instBoxes(clad, glulamMat, crownV); instBoxes(clad, beamMat, crownH);
  for (const z of [2, 18]) for (let k = 0; k < 8; k++) {
    const x0 = -17 + k * 4.25, up = k % 2 === 0, m = new THREE.Mesh(rodGeo, diagMat); m.userData = { r: 0.4, r2: 0.4 }; m.castShadow = true; clad.add(m);
    setRod(m, V3(up ? x0 : x0 + 4.25, yL(NF) + 1.2, z), V3(up ? x0 + 4.25 : x0, yL(NF) + 4.4, z));
  }
  kit.box(clad, [30, 0.1, 6], 0x7e9b6a, [0, yL(NF) + 0.56, 13]);                // roof terrace planting

  // ---------------- naive log stack (S1-S2) ----------------
  const NL = 64, LOGT = 0.6, LOGL = 16.6;
  const logIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), plankMat, NL * 4); logIM.castShadow = logIM.receiveShadow = true; logIM.frustumCulled = false; scene.add(logIM);
  const rL = rng(5); const logJit = []; for (let n = 0; n < NL * 4; n++) logJit.push([rL() - 0.5, rL() - 0.5, rL() - 0.5]);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function setLogs(n, crush) {
    let y = LY;
    for (let i = 0; i < NL; i++) {
      const sq = 1 - 0.55 * crush * Math.pow(1 - i / NL, 2), th = LOGT * sq;
      const k = clamp(n - i);                                    // 0..1 drop-in for this layer
      const bend = 4.2 * crush * Math.sin(Math.PI * i / NL * 0.9) + crush * crush * 0.12 * i;
      for (let e = 0; e < 4; e++) {
        const id = i * 4 + e;
        if (k <= 0) { logIM.setMatrixAt(id, ZERO); continue; }
        const j = logJit[id], alongX = e < 2, off = (e % 2 ? 1 : -1) * (8.3 - LOGT / 2);
        _o.position.set(alongX ? bend : off + bend, y + th / 2 + (1 - k) * 6, alongX ? TZ + off : TZ);
        _o.rotation.set(crush * j[0] * 0.12, (alongX ? 0 : Math.PI / 2) + crush * j[1] * 0.25, crush * (0.08 * (i / NL) + j[2] * 0.12));
        _o.scale.set(LOGL, th, LOGT * (1 + 0.4 * crush * (1 - i / NL))); _o.updateMatrix(); logIM.setMatrixAt(id, _o.matrix);
      }
      y += th;
    }
    logIM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- glue the boards into glulam (S3), stand it up (S4) ----------------
  const GP = V3(17.75, LY, 2);                                  // pivot: lying beam runs along +x from here
  const gl = new THREE.Group(); gl.position.copy(GP); scene.add(gl);
  const boards = [];
  const rB = rng(8);
  for (let i = 0; i < 20; i++) {
    const m = meshBox(gl, new THREE.BoxGeometry(13, 0.075, 0.625), plankMat, [6.5, 0.0375 + i * 0.075, 0], true);
    boards.push({ m, y: 0.0375 + i * 0.075, dx: (rB() - 0.5) * 8, dz: (rB() - 0.5) * 6, ry: (rB() - 0.5) * 1.6 });
  }
  const glueBeam = meshBox(gl, new THREE.BoxGeometry(13, 1.5, 0.625), lamMat, [6.5, 0.75, 0], true);
  const glueLines = [];
  for (let i = 1; i < 20; i++) { const m = kit.box(gl, [13.02, 0.02, 0.64], 0xffd34a, [6.5, i * 0.075 - 0.01, 0], { emissive: 0x806010 }); m.castShadow = false; glueLines.push(m); }
  const clamps = [];
  for (let k = 0; k < 4; k++) { const c = new THREE.Group(); gl.add(c); kit.box(c, [0.25, 2.4, 0.9], 0x3a3f47, [0, 0, 0], { metalness: 0.5 }); kit.box(c, [0.3, 0.25, 0.95], 0xe2523c, [0, 2.2, 0]); c.position.set(1.8 + k * 3.2, -0.3, 0); clamps.push(c); }
  const worker = kit.person(scene, [15.0, LY, 0.2]); worker.children[0].material = kit.mat(0xf2a03a);
  kit.box(worker, [0.5, 0.18, 0.5], 0xffd34a, [0, 1.62, 0]);   // hard hat
  const dimGrp = new THREE.Group(); scene.add(dimGrp);
  const dimM = kit.mat(0xffd34a, { emissive: 0x806010 });
  kit.box(dimGrp, [1.5, 0.08, 0.08], null, [17, LY + 6.2, 1.45], { material: dimM });
  for (const x of [16.25, 17.75]) kit.box(dimGrp, [0.06, 0.5, 0.08], null, [x, LY + 6.0, 1.45], { material: dimM });

  // ---------------- wind streaks (S5) ----------------
  const windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false });
  const winds = [];
  const rWi = rng(66);
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 9 + rWi() * 8), windMat); m.visible = false; scene.add(m); winds.push({ m, x: -40 + rWi() * 80, y: 6 + rWi() * 80, ph: rWi(), v: 60 + rWi() * 30 }); }
  const arrowGeo = new THREE.ConeGeometry(3.2, 7, 10); arrowGeo.rotateX(Math.PI / 2);
  const windArrows = [];
  for (let n = 0; n < 5; n++) { const a = new THREE.Mesh(arrowGeo, kit.mat(0x58c8ff, { emissive: 0x104870 })); a.visible = false; scene.add(a); windArrows.push(a); }

  // ---------------- top-floor room for the sway (S9) ----------------
  const RY = yL(16), RP = V3(-11, RY + 1.6, 8);               // pivot for the room roll
  const roomPiv = new THREE.Group(); roomPiv.position.copy(RP); scene.add(roomPiv);
  const room = new THREE.Group(); room.position.copy(RP).multiplyScalar(-1); roomPiv.add(room);
  meshBox(room, uvBox(11.8, 0.3, 15.4, 4, 4), floorMat, [-11.1, RY - 0.15, 9.6], true);
  meshBox(room, uvBox(11.8, 0.3, 15.4, 4, 4), cltMat, [-11.1, RY + SH - 0.15, 9.6], false);
  meshBox(room, uvBox(11.8, SH, 0.3, 4, 4), cltMat, [-11.1, RY + SH / 2, 17.2], false);
  meshBox(room, uvBox(0.3, SH, 15.4, 4, 4), cltMat, [-5.3, RY + SH / 2, 9.6], false);
  meshBox(room, uvBox(0.3, SH, 15.4, 4, 4), cltMat, [-16.9, RY + SH / 2, 9.6], false);
  kit.box(room, [11.8, 0.5, 0.25], 0x6c5a48, [-11.1, RY, 2.1]);                     // window sill + head
  kit.box(room, [11.8, 0.5, 0.25], 0x6c5a48, [-11.1, RY + SH - 0.5, 2.1]);
  for (let x = -16.5; x <= -5.5; x += 2.75) kit.box(room, [0.14, SH, 0.18], 0x6c5a48, [x, RY, 2.1]);
  for (const [x, z] of [[-8.5, 2], [-8.5, 10]]) kit.box(room, [0.62, SH, 0.62], null, [x, RY, z], { material: glulamMat });
  kit.box(room, [11.8, 0.6, 0.45], null, [-11.1, RY + SH - 0.9, 10], { material: beamMat });
  kit.box(room, [0.45, 0.6, 15.4], null, [-8.5, RY + SH - 0.9, 9.6], { material: beamMat });
  { const m = new THREE.Mesh(rodGeo, diagMat); m.userData = { r: 0.5, r2: 0.45 }; room.add(m); setRod(m, V3(-8.9, RY + 0.3, 2.5), V3(-16.6, RY + SH * 0.95, 2.5)); }
  // bed, table with a glass of water, armchair, hanging lamp, plant
  kit.box(room, [2.2, 0.5, 3.2], 0xf4f1ea, [-14.4, RY, 13.4]); kit.box(room, [2.3, 1.1, 0.25], 0x8a6a4a, [-14.4, RY, 15.1]);
  kit.box(room, [2.1, 0.12, 0.9], 0x5f8fb0, [-14.4, RY + 0.5, 12.5]);
  kit.box(room, [1.6, 0.08, 1.0], 0x9a7a55, [-11.2, RY + 0.78, 5.6]);
  for (const [dx, dz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) kit.box(room, [0.07, 0.78, 0.07], 0x6b4f36, [-11.2 + dx, RY, 5.6 + dz]);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.42, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfeef5, transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide }));
  glass.position.set(-10.9, RY + 1.03, 5.7); room.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x4fa8e0, roughness: 0.1, emissive: 0x103850 }));
  water.position.set(-10.9, RY + 1.05, 5.7); room.add(water);
  kit.box(room, [0.5, 0.12, 0.4], 0xe86a5c, [-11.6, RY + 0.82, 5.5]);                 // book
  kit.box(room, [1.0, 0.5, 1.0], 0x3a6f8f, [-6.6, RY, 5.0]); kit.box(room, [0.25, 0.7, 1.0], 0x3a6f8f, [-6.2, RY + 0.5, 5.0]);
  const lampPiv = new THREE.Group(); lampPiv.position.set(-11.2, RY + SH - 0.3, 5.6); room.add(lampPiv);
  { const cord = kit.box(lampPiv, [0.03, 1.4, 0.03], 0x222222, [0, -1.4, 0]); cord.castShadow = false;
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.35, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2b632, side: THREE.DoubleSide, emissive: 0x403010 })); sh.position.y = -1.5; lampPiv.add(sh);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0xfff2c0, { emissive: 0xffe08a })); bulb.position.y = -1.62; lampPiv.add(bulb); }
  kit.box(room, [0.5, 0.5, 0.5], 0xb86a4a, [-6.2, RY, 16.2]); { const pl = new THREE.Mesh(roundGeo, kit.mat(0x4f8a3e)); pl.scale.setScalar(0.6); pl.position.set(-6.2, RY + 1.0, 16.2); room.add(pl); }
  roomPiv.visible = false;

  // ---------------- fire test furnace (S11-S12): open-top cutaway, away in the town ----------------
  const FX = V3(-150, LY, 60);
  const furn = new THREE.Group(); scene.add(furn); furn.visible = false;
  const brickTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7a4a34'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = `rgb(${150 + (x * 7 + y * 3) % 40},${84 + (x * 5) % 20},${58})`; g.fillRect(x + 1, y + 1, 30, 14); } });
  brickTex.repeat.set(3, 2);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95, emissive: 0x401000, emissiveIntensity: 0.6 });
  meshBox(furn, new THREE.BoxGeometry(10, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 1 }), [FX.x, FX.y + 0.2, FX.z], false);
  for (const [w, d, dx, dz] of [[10, 0.6, 0, 4.7], [0.6, 10, 4.7, 0], [0.6, 10, -4.7, 0], [3.2, 0.6, -3.4, -4.7], [3.2, 0.6, 3.4, -4.7]]) meshBox(furn, new THREE.BoxGeometry(w, 4.6, d), brickMat, [FX.x + dx, FX.y + 2.3, FX.z + dz], true);
  kit.box(furn, [3.8, 1.0, 0.6], 0x7a4a34, [FX.x, FX.y + 3.6, FX.z - 4.7]);           // lintel over the opening
  occB.push([FX.x - 5.2, -10, FX.z - 5.2, FX.x + 5.2, FX.y + 5.0, FX.z + 5.2, T0(SN.fire) - 0.01, T0(SN.gag1)]);
  const CW = 1.2, CT = 0.2, CHt = 3.4;                             // test column: 1.2 square, 0.2 char shell
  const coreCol = meshBox(furn, new THREE.BoxGeometry(CW - 2 * CT + 0.01, CHt, CW - 2 * CT + 0.01), new THREE.MeshStandardMaterial({ map: glulamTex(21, 5, [232, 196, 140]), roughness: 0.8 }), [FX.x, FX.y + 0.4 + CHt / 2, FX.z], true);
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xc99a62, roughness: 0.95, emissive: 0x000000 });
  for (const [w, d, dx, dz] of [[CW, CT, 0, (CW - CT) / 2], [CW, CT, 0, -(CW - CT) / 2], [CT, CW - 2 * CT, (CW - CT) / 2, 0], [CT, CW - 2 * CT, -(CW - CT) / 2, 0]]) meshBox(furn, new THREE.BoxGeometry(w, CHt, d), shellMat, [FX.x + dx, FX.y + 0.4 + CHt / 2, FX.z + dz], true);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff3c00, emissiveIntensity: 0.9, transparent: true, opacity: 0.85, roughness: 1 });
  const flameMat2 = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xff7a00, emissiveIntensity: 0.9, transparent: true, opacity: 0.9, roughness: 1 });
  const flames = [];
  const rF = rng(12);
  for (let n = 0; n < 34; n++) {
    const a = rF() * Math.PI * 2, r = 0.9 + rF() * 2.6, m = new THREE.Mesh(new THREE.ConeGeometry(0.28 + rF() * 0.3, 1, 7), n % 3 ? flameMat : flameMat2);
    m.geometry.translate(0, 0.5, 0);
    m.position.set(FX.x + Math.cos(a) * r, FX.y + 0.4 + (rF() < 0.3 ? rF() * 2.2 : 0), FX.z + Math.sin(a) * r); furn.add(m); flames.push({ m, h: 1.2 + rF() * 1.8, ph: rF() * 9, f: 7 + rF() * 6 });
  }
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 22, 1.4); fireLight.position.set(FX.x, FX.y + 3, FX.z - 1); scene.add(fireLight);
  const weight = new THREE.Group(); furn.add(weight);
  kit.box(weight, [1.9, 1.2, 1.9], 0x4a5058, [0, 0, 0], { metalness: 0.6, roughness: 0.4 });
  kit.box(weight, [0.5, 6, 0.5], 0x8e959c, [0, 1.2, 0], { metalness: 0.5 });
  const clock = new THREE.Group(); clock.position.set(FX.x, FX.y + 3.6, FX.z + 4.38); furn.add(clock);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(0.85, 28), kit.mat(0xf6f2e8)); f.rotation.y = Math.PI; clock.add(f);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 6, 28), kit.mat(0x222222)); clock.add(rim);
    for (let k = 0; k < 12; k++) { const tk = kit.box(clock, [0.05, 0.14, 0.02], 0x222222, [Math.sin(k * Math.PI / 6) * 0.7, Math.cos(k * Math.PI / 6) * 0.7 - 0.07, -0.02]); tk.rotation.z = -k * Math.PI / 6; } }
  const hand = new THREE.Group(); hand.position.z = -0.04; clock.add(hand);
  kit.box(hand, [0.07, 0.65, 0.03], 0xe2523c, [0, 0, 0]);

  // ---------------- forest road: timber truck and the glulam factory (S15) ----------------
  const truck = new THREE.Group(); scene.add(truck);
  kit.box(truck, [2.6, 2.8, 2.5], 0x2f6fb0, [0, 0.6, 0]);                  // cab (front at -x)
  kit.box(truck, [0.1, 1.0, 2.2], 0x2d3a46, [-1.32, 2.0, 0]);
  kit.box(truck, [10, 0.5, 2.5], 0x3a3f47, [6.3, 0.6, 0]);
  for (const x of [2.2, 10.6]) for (const z of [-1.2, 1.2]) kit.box(truck, [0.2, 2.4, 0.2], 0x3a3f47, [x, 1.1, z]);
  const logMat = new THREE.MeshStandardMaterial({ color: 0xb08a5c, roughness: 0.9 });
  const logGeo = new THREE.CylinderGeometry(0.42, 0.42, 9.6, 10); logGeo.rotateZ(Math.PI / 2);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) { const m = new THREE.Mesh(logGeo, logMat); m.castShadow = true; m.position.set(6.4, 1.55 + row * 0.75, -1.25 + 0.42 + k * 0.84 + row * 0.42); truck.add(m); }
  for (const x of [0, 4.5, 6, 10, 11.5]) for (const z of [-1.25, 1.25]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); truck.add(w); }
  truck.visible = false;
  // factory shed with glulam stacks
  const FAC = V3(210, LY, 28);
  meshBox(scene, uvBox(28, 9, 18, 6, 4.5), new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.8 }), [FAC.x, LY + 4.5, FAC.z], true);
  kit.box(scene, [29, 0.6, 19], 0x7b8590, [FAC.x, LY + 9, FAC.z]);
  kit.box(scene, [8, 6, 0.2], 0x3a3f47, [FAC.x - 4, LY, FAC.z - 9.05]);
  const stack = [];
  for (let k = 0; k < 4; k++) for (let r = 0; r < 4; r++) stack.push({ p: [FAC.x - 2 + k * 0.0 + r * 2.4, LY + 0.4 + k * 0.85, FAC.z - 14], s: [2.0, 0.75, 9] });
  instBoxes(scene, glulamMat, stack);
  occB.push([FAC.x - 15, -10, FAC.z - 19, FAC.x + 15, LY + 10.5, FAC.z + 10, 0, 1e9]);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const spread = (k, sweep = 0) => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side * (1 - k), sweep * c.userData.side * k, 0); c.scale.set(1, 1, lerp(0.5, 1.15, k)); });
  // final perch: a promenade bench by the lake
  const BENCH = V3(32, LY + 0.2, -22.2);
  kit.box(scene, [2.4, 0.1, 0.7], 0x8a6a4a, [BENCH.x, BENCH.y + 0.4, BENCH.z]);
  kit.box(scene, [2.4, 0.55, 0.08], 0x8a6a4a, [BENCH.x, BENCH.y + 0.55, BENCH.z + 0.33]);
  for (const dx of [-1.0, 1.0]) kit.box(scene, [0.1, 0.4, 0.6], 0x3a3f47, [BENCH.x + dx, BENCH.y, BENCH.z]);
  const GF = V3(BENCH.x, BENCH.y + 0.5, BENCH.z - 0.05);

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    n18: wAt(/^(18|eighteen)/i, 0, 0.9), wood: wAt(/^wood/i, 0, T1(0) - 0.4),
    log: wAt(/^log/i, 1, T0(1) + 2.5),
    crush: wAt(/^crush/i, 2, T0(2) + 1.7), top2: wAt(/^top/i, 2, T1(2) - 0.4),
    glue: wAt(/^glue/i, 3, T0(3) + 1.0), glulam: wAt(/^glula/i, 3, T1(3) - 0.6),
    half: wAt(/^(one|1)/i, 4, T0(4) + 1.8),
    wind: wAt(/^wind/i, 5, T1(5) - 0.6), shoved: wAt(/^shov/i, 5, T0(5) + 2.2),
    diag: wAt(/^diagonal/i, 6, T0(6) + 2.0), truss: wAt(/^truss/i, 6, T1(6) - 0.6),
    shafts: wAt(/^shaft/i, 7, T0(7) + 1.4), cross: wAt(/^cross/i, 7, T1(7) - 0.9),
    n11: wAt(/^(11|eleventh)/i, 8, T0(8) + 0.3), timber8: wAt(/^timber/i, 8, T1(8) - 0.5),
    sways: wAt(/^sway/i, 9, T0(9) + 2.2),
    n12: wAt(/^(12|twelfth)/i, 10, T0(10) + 0.4), concrete: wAt(/^concrete/i, 10, T0(10) + 2.1), calms: wAt(/^calm/i, 10, T1(10) - 0.8),
    burns: wAt(/^burn/i, 11, T0(11) + 0.3), chars: wAt(/^char/i, 11, T0(11) + 2.4), core: wAt(/^core/i, 11, T1(11) - 0.4),
    n90: wAt(/^(90|ninety)/i, 12, T0(12) + 0.5), load: wAt(/^load/i, 12, T1(12) - 0.4), holding: wAt(/^hold/i, 12, T1(12) - 0.9),
    hug: wAt(/^hug/i, 13, T1(13) - 0.4),
    stretch: wAt(/^stretch/i, 14, T0(14) + 0.3), side: wAt(/^side/i, 14, T1(14) - 0.4),
    spruce: wAt(/^spruce/i, 15, T0(15) + 1.4), factory: wAt(/^factory/i, 15, T0(15) + 4.2),
    n85: wAt(/^(85|eighty)/i, 16, T0(16) + 1.6), n2019: wAt(/^(2019|two)/i, 16, T0(16) + 3.4), tallest: wAt(/^tallest/i, 16, T1(16) - 1.2),
  };
  Hh(lbl('18 STOREYS', YEL), wn.n18 - 0.1, T0(1), 0, YA, 0.12);
  Hh(lbl('ALL WOOD?', WRM), wn.wood - 0.2, T0(1), 0, YB, 0.11);
  Hh(lbl('LOG CABIN?', WRM), wn.log - 0.3, T0(2), 0, YA, 0.12);
  Hh(lbl('CRUNCH!', ORG), wn.crush - 0.05, T0(3), 0, YA, 0.14);
  Hh(lbl('GLUE THE LAYERS', YEL), wn.glue - 0.1, T0(4), 0, YA, 0.1);
  Hh(lbl('= GLULAM', YEL), wn.glulam - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('≈ 1.5 M DEEP', YEL), wn.half - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('WIND!', BLU), wn.shoved - 0.2, T0(6), 0, YA, 0.14);
  Hh(lbl('DIAGONALS', YEL), wn.diag - 0.2, T0(7), 0, YA, 0.12);
  Hh(lbl('= STIFF TRUSS', GRN), wn.truss - 0.15, T0(7), 0, YB, 0.11);
  Hh(lbl('SOLID WOOD SHAFTS', YEL), wn.shafts - 0.2, T0(8), 0, YA, 0.1);
  Hh(lbl('CROSS-LAMINATED', WRM), wn.cross - 0.1, T0(8), 0, YB, 0.1);
  Hh(lbl('TIMBER FLOORS', YEL), wn.n11 - 0.1, T0(9), 0, YA, 0.12);
  Hh(lbl('UP TO FLOOR 11', WRM), wn.n11 + 0.5, T0(9), 0, YB, 0.1);
  Hh(lbl('SWAY!', ORG), wn.sways - 0.15, T0(10), 0, YA, 0.14);
  Hh(lbl('CONCRETE ON TOP', YEL), wn.concrete - 0.2, T0(11), 0, YA, 0.11);
  Hh(lbl('MORE WEIGHT = LESS SWAY', GRN), wn.calms - 0.2, T0(11), 0, YB, 0.09);
  Hh(lbl('CHAR LAYER', ORG), wn.chars - 0.1, T0(12), 0, YA, 0.12);
  Hh(lbl('CORE STAYS STRONG', WRM), wn.core - 0.2, T0(12), 0, YB, 0.1);
  Hh(lbl('90 MIN FIRE TEST', YEL), wn.n90 - 0.1, T0(13), 0, YA, 0.1);
  Hh(lbl('STILL HOLDING', GRN), wn.holding - 0.1, T0(13), 0, YB, 0.11);
  Hh(lbl('HUG TIME', WRM), wn.hug - 0.2, T0(14), 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Need longer wings.', [0, 0, 0], 1), wn.side - 0.5, T0(15), -0.15, 0.72, 0.14);
  Hh(lbl('LOCAL SPRUCE + PINE', GRN), wn.spruce - 0.2, T0(16), 0, YA, 0.1);
  Hh(lbl('GLULAM FACTORY NEARBY', YEL), wn.factory - 0.2, T0(16), 0, YB, 0.09);
  Hh(lbl('≈ 85 M', YEL), wn.n85 - 0.1, T0(17), 0, YA, 0.13);
  Hh(lbl('FINISHED 2019', WRM), wn.n2019 - 0.1, wn.tallest - 0.25, 0, YB, 0.11);
  Hh(lbl("WORLD'S TALLEST TIMBER", YEL), wn.tallest - 0.2, T0(17), 0, YB, 0.09);
  Hh(lbl('MJØSTÅRNET'), T0(17) + 0.3, END + 1, 0, 1.3, 0.12);
  Hh(lbl('Brumunddal, Norway', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, 200, z + 140); sun.target.updateMatrixWorld(); };
  const _shear = new THREE.Matrix4();
  const setShear = (kx, kz) => { _shear.set(1, kx, 0, -kx * LY, 0, 1, 0, 0, 0, kz, 1, -kz * LY, 0, 0, 0, 1); tower.matrix.copy(_shear); tower.matrixWorldNeedsUpdate = true; };
  const swayA = t => {
    if (t >= T0(SN.sway) && t < T0(SN.concrete)) return 0.010;
    if (t >= T0(SN.concrete) && t < T0(SN.fire)) return 0.010 * (1 - prog(t, T0(SN.concrete) + 0.6, D(SN.concrete) * 0.75, ease.inOut)) + 0.0006;
    return 0;
  };
  const slabT = s => s.conc ? T0(SN.concrete) + 0.35 + (s.i - 12) * 0.42 : T0(SN.floors) + 0.12 + (s.i - 1) * 0.2;
  const coreT = s => T0(SN.core) + 0.1 + s * 0.15;
  const colGrow = (m, t) => {
    if (t < T0(SN.logs)) return prog(t, 0.25 + ((m.position.x + 17) / 34) * 1.4 + (m.position.z - 2) / 16 * 0.5, 1.0, ease.back);
    return prog(t, T0(SN.wind) + 0.05 + ((m.position.x + 17) / 34) * 0.5, 0.7, ease.out);
  };
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const GHOME = V3(17, LY, 1.1);                              // Gus hugging spot, facing +z onto the corner column face
  let lastBeamKey = '', lastCoreKey = '', lastLogKey = '';
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 400; scene.fog.far = 2400;
    lTex.offset.set(t * 0.02, t * 0.035);
    const fireOn = t >= T0(SN.fire) && t < GG;
    // sun follows the action
    if (fireOn) focusSun(FX.x, FX.z); else if (t >= T0(SN.forest) && t < T0(SN.finale)) focusSun(120, 0); else focusSun(0, 10);

    // traffic, walkers, boats
    cars.forEach(o => { const x = -500 + (((o.x0 + (o.w ? -1 : 1) * o.v * t) % 1200) + 1200) % 1200; o.c.position.x = x; o.c.visible = !(t >= T0(SN.forest) && t < T0(SN.finale) && o.w); });
    walkers.forEach((o, n) => {
      const x = -200 + (((o.x0 + o.d * o.v * t) % 400) + 400) % 400;
      o.p.position.set(x, LY + 0.2 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI;
      o.p.visible = !(t >= T0(SN.follow) - 0.05 && Math.abs(x - GF.x) < 9) && !(t >= GG && t < T0(SN.forest) && Math.abs(x - 17) < 6 && o.z > -22);
    });
    boats.forEach(o => { o.b.position.set(o.x0 + o.v * t, 0.4, o.z); o.b.rotation.y = o.v > 0 ? 0 : Math.PI; });

    // ---- tower states ----
    const towerOn = t < T0(SN.logs) || (t >= T0(SN.wind) && !fireOn && !(t >= T0(SN.sway) && t < T0(SN.concrete)));
    tower.visible = towerOn;
    const finished = t >= GG;
    if (towerOn) {
      let kz = 0, kx = 0;
      if (t >= T0(SN.wind) && t < T0(SN.core)) {
        const rack = 0.13 * prog(t, wn.shoved - 0.6, 1.2, ease.inOut) * (1 - prog(t, T0(SN.diag) + 1.8, 1.1, ease.back));
        kz = rack + 0.02 * Math.sin(t * 6) * prog(t, wn.shoved - 0.6, 0.6) * (1 - prog(t, T0(SN.diag) + 1.8, 0.8));
      }
      kx = swayA(t) * Math.sin(2 * Math.PI * t / 1.7);
      setShear(kx, kz);
      cols.forEach(m => { const k = t < T0(SN.logs) || t < T0(SN.wind) + 1.6 ? colGrow(m, t) : 1; m.visible = k > 0.002; m.scale.y = H * Math.max(k, 0.001); });
      const bk = t < T0(SN.logs) ? 'none' : t < T0(SN.wind) + 1.8 ? 'b' + Math.floor(t * 30) : 'all';
      if (bk !== lastBeamKey) {
        lastBeamKey = bk;
        beamList.forEach((b, n) => {
          const k = bk === 'none' ? 0 : prog(t, T0(SN.wind) + 0.15 + b.i * 0.075, 0.3, ease.back);
          if (k < 0.002) { beamIM.setMatrixAt(n, ZERO); return; }
          _o.position.set(...b.p); _o.rotation.set(0, 0, 0); _o.scale.set(b.s[0] * Math.min(1, k), b.s[1], b.s[2]); _o.updateMatrix(); beamIM.setMatrixAt(n, _o.matrix);
        });
        beamIM.instanceMatrix.needsUpdate = true;
      }
      diags.forEach(d => {
        if (t < T0(SN.diag)) { d.m.visible = false; return; }
        const k = prog(t, T0(SN.diag) + 0.15 + d.j * 0.2 + (d.f % 6 === d.j ? 0 : 0) + Math.floor(d.f / 6) % 4 * 0.05, 0.45, ease.out);
        if (k < 0.002) { d.m.visible = false; return; }
        const off = d.nrm.clone().multiplyScalar((1 - k) * 12);
        setRod(d.m, d.A.clone().add(off), d.B.clone().add(off));
      });
      const ck = t < T0(SN.core) ? 'none' : t < T0(SN.core) + 3.2 ? 'c' + Math.floor(t * 30) : 'all';
      if (ck !== lastCoreKey) {
        lastCoreKey = ck;
        coreList.forEach((c, n) => {
          const k = ck === 'none' ? 0 : prog(t, coreT(c.s), 0.35, ease.out);
          if (k < 0.002) { coreIM.setMatrixAt(n, ZERO); return; }
          _o.position.set(c.p[0], c.p[1] + (1 - k) * 8, c.p[2]); _o.rotation.set(0, 0, 0); _o.scale.set(...c.s3); _o.updateMatrix(); coreIM.setMatrixAt(n, _o.matrix);
        });
        coreIM.instanceMatrix.needsUpdate = true;
      }
      liftCar.visible = t >= T0(SN.core) && !finished;
      liftCar.position.y = yL(0) + 0.2 + clamp((t - T0(SN.core) - 0.4) / 3.0) * (yL(16) - yL(0)) * ease.inOut(clamp((t - T0(SN.core)) / D(SN.core)));
      slabs.forEach(s => {
        const t0 = slabT(s);
        if (t < t0) { s.m.visible = false; return; }
        const k = prog(t, t0, 0.45, ease.in);
        s.m.visible = true; s.m.position.y = yL(s.i) + 0.16 + (1 - k) * (s.conc ? 14 : 18);
      });
      clad.visible = finished;
    }

    // ---- log stack ----
    const logsOn = t >= T0(SN.logs) && t < T0(SN.glue);
    logIM.visible = logsOn;
    if (logsOn) {
      const n = NL * prog(t, T0(SN.logs) + 0.1, D(SN.logs) - 0.25, ease.linear) + 0.999 * (t >= T0(SN.crush));
      const cr = t < T0(SN.crush) ? 0 : prog(t, wn.crush - 0.35, 1.3, ease.in) * 0.8 + 0.2 * prog(t, wn.top2 - 0.4, 0.8, ease.out);
      const key = n.toFixed(3) + '|' + cr.toFixed(4);
      if (key !== lastLogKey) { lastLogKey = key; setLogs(t >= T0(SN.crush) ? NL + 1 : n, cr); }
    }

    // ---- glulam beam ----
    const glOn = t >= T0(SN.glue) && t < T0(SN.wind);
    gl.visible = glOn; worker.visible = t >= T0(SN.glue) && t < T0(SN.diag);
    if (glOn) {
      const merged = t >= wn.glulam - 0.1;
      boards.forEach((b, i) => {
        b.m.visible = !merged;
        const k = prog(t, T0(SN.glue) + 0.15 + i * 0.075, 0.55, ease.out);
        b.m.position.set(6.5 + b.dx * (1 - k), b.y + (1 - k) * (5 + i * 0.4), b.dz * (1 - k));
        b.m.rotation.set(0, b.ry * (1 - k), (1 - k) * 0.4);
      });
      const gk = t >= wn.glue - 0.1 && !merged ? 0.5 + 0.5 * Math.sin(t * 14) : 0;
      glueLines.forEach((m, i) => { m.visible = t >= T0(SN.glue) + 0.4 + i * 0.075 && !merged; m.material.emissiveIntensity = 0.4 + gk; });
      glueBeam.visible = merged;
      clamps.forEach((c, k) => { const ck = prog(t, wn.glue + 0.1 + k * 0.12, 0.35, ease.back) * (1 - prog(t, T0(SN.col) - 0.15, 0.15)); c.visible = ck > 0.01; c.position.y = -0.3 + (1 - ck) * 4; });
      gl.rotation.z = Math.PI / 2 * prog(t, T0(SN.col) + 0.05, 0.85, ease.inOut);
    }
    dimGrp.visible = t >= wn.half - 0.1 && t < T0(SN.wind);
    if (dimGrp.visible) dimGrp.scale.x = 1;

    // ---- wind ----
    const windOn = t >= wn.shoved - 0.8 && t < T0(SN.diag) + 1.6;
    winds.forEach(o => { o.m.visible = windOn; if (windOn) o.m.position.set(o.x, LY + o.y, -70 + ((o.ph * 140 + o.v * t) % 140)); });
    windArrows.forEach((a, n) => { a.visible = windOn && t < T0(SN.diag) + 0.8; if (a.visible) { a.position.set(22 + (n % 2) * 6, 14 + n * 13, -14 - 5 * Math.sin(t * 5 + n)); a.rotation.set(0, 0, 0); } });

    // ---- room sway ----
    const roomOn = t >= T0(SN.sway) && t < T0(SN.concrete);
    roomPiv.visible = roomOn;
    if (roomOn) {
      const a = 0.032 * Math.sin(2 * Math.PI * (t - T0(SN.sway)) / 1.7);
      roomPiv.rotation.z = a;
      lampPiv.rotation.z = -1.6 * 0.032 * Math.sin(2 * Math.PI * (t - T0(SN.sway)) / 1.7 - 0.9);
      water.rotation.z = -a * 1.8; water.rotation.x = 0.04 * Math.sin(t * 7);
    }

    // ---- furnace ----
    furn.visible = fireOn;
    fireLight.intensity = fireOn ? 8 : 0;
    if (fireOn) {
      const ign = prog(t, T0(SN.fire) + 0.15, 0.5, ease.out);
      flames.forEach(o => { const fl = 0.6 + 0.4 * Math.sin(t * o.f + o.ph) + 0.2 * Math.sin(t * o.f * 2.3); o.m.scale.set(1, o.h * fl * ign + 0.01, 1); o.m.visible = ign > 0.01; o.m.rotation.y = t * 2 + o.ph; });
      const ch = prog(t, wn.chars - 0.3, 1.4, ease.inOut);
      shellMat.color.setRGB(lerp(0.79, 0.07, ch), lerp(0.6, 0.055, ch), lerp(0.38, 0.045, ch));
      const emb = ch * (0.5 + 0.5 * Math.sin(t * 9));
      shellMat.emissive.setRGB(0.22 * emb, 0.04 * emb, 0);
      const wk = prog(t, T0(SN.test) + 0.2, 0.9, ease.out);
      weight.position.set(FX.x, FX.y + 0.4 + CHt + 0.6 + (1 - wk) * 6, FX.z); weight.visible = t >= T0(SN.test) - 0.05;
      hand.rotation.z = -Math.max(0, t - T0(SN.test)) * 4.2;
    }

    // ---- truck ----
    truck.visible = t >= T0(SN.forest) && t < T0(SN.finale);
    if (truck.visible) { truck.position.set(truckX(t), LY, LANE_W); }

    // ---- Gus ----
    let gOn = false;
    if (t >= GG && t < T0(SN.forest)) {
      gOn = true; gus.scale.setScalar(0.55);
      const walk = prog(t, GG, 1.6, ease.out);
      let px = lerp(23, GHOME.x + 0.15, walk), pz = lerp(-0.4, GHOME.z, walk), face = lerp(-2.92, -Math.PI / 2, prog(t, GG + 0.9, 0.9)), pitch = 0, hy = 0, hz = 0;
      const look = prog(t, GG + 1.6, 0.5);                       // looks up at the column
      hz = 0.55 * look * (1 - prog(t, wn.hug - 0.3, 0.3));
      const sp = t < G2 ? prog(t, wn.hug - 0.25, 0.45, ease.back) : 1;
      if (t < G2) { if (sp > 0.001) spread(sp, 0.25); else fold(); }
      else {
        // pressed flat on the face, shuffling sideways, wingtips nowhere near the edges
        const u = t - G2, sl = prog(t, G2 + 0.1, 1.5, ease.inOut);
        px = GHOME.x + 0.15 - 0.45 * sl + 0.03 * Math.sin(u * 16) * (sl > 0 && sl < 1);
        pz = GHOME.z + 0.04;
        spread(1, 0.25 + 0.08 * Math.sin(u * 10));
        pitch = 0.0;
        const turn = prog(t, wn.side - 0.6, 0.4, ease.out);   // looks at the camera
        hy = 1.45 * turn; hz = 0.1 * Math.sin(u * 3) * turn;
      }
      const hop = t < GG + 1.6 ? Math.abs(Math.sin((t - GG) * 9)) * 0.08 * (1 - walk) : 0;
      gus.position.set(px, LY + hop, pz);
      gus.rotation.set(0, face, pitch);
      head.rotation.set(0, hy, hz);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.0 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), -0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const truckX = t => lerp(330, 58, ease.cruise(clamp((t - T0(SN.forest)) / D(SN.forest))));
  const fA = t => lerp(-1.06, -0.93, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };   // camera on the lake side of Gus
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.007 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.006 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-75, 1.6, -150], [-58, 1.7, -95], [-44, 2.0, -52], [-34, 2.6, -27], [-26, 4.5, -12], [-22, 9, -4]]);
  const hookLook = cat([[-60, 2, -100], [-45, 3, -50], [-30, 6, -15], [-15, 14, 0], [-5, 26, 8], [0, 36, 10]]);
  const RC = V3(0, 0, TZ);
  dir
    // S0 hook: skim the lake toward the shore as the columns shoot up
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 72 })
    // S1 orbit-climb the growing log stack
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-2.6, -1.7, k), R = lerp(30, 26, k), y = LY + lerp(4, 34, k); return { pos: [Math.sin(a) * R, y, TZ + Math.cos(a) * R], look: [0, y - 2 + 6 * k, TZ] }; }, { fov: 64 })
    // S2 low at the foot of the stack as it crushes and buckles
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(-0.6, -0.15, k), R = lerp(22, 19, k); return { pos: [Math.sin(a) * R, LY + lerp(2.5, 5, k), TZ - Math.cos(a) * R], look: [1, lerp(10, 20, k), TZ] }; }, { fov: 66 })
    // S3 close along the boards flying together
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(27, 21.5, k), LY + lerp(2.6, 2.1, k), lerp(-2.4, -1.9, k)], look: [lerp(23.5, 20.5, k), LY + 0.8, 2] }; }, { fov: 56 })
    // S4 the beam swings upright; climb its lake face beside the worker
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(19.4, 18.9, k), LY + lerp(1.8, 8.5, k), lerp(-2.6, -2.1, k)], look: [17, LY + lerp(2.8, 10.5, k), 2] }; }, { fov: 56 })
    // S5 side-on (from +x) as the frame rises and the wind racks it
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(64, 54, k), lerp(16, 30, k), lerp(-38, -26, k)], look: [0, lerp(32, 40, k), TZ] }; }, { fov: 64 })
    // S6 lake-side corner: diagonals slide into the facades
    .follow(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, -0.25, k), R = lerp(62, 52, k); return { pos: [Math.sin(a) * R, lerp(14, 48, k), TZ - Math.cos(a) * R], look: [0, lerp(26, 46, k), TZ] }; }, { fov: 62 })
    // S7 up the core from the lake side, through the frame
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(9, 5, k), LY + lerp(8, 56, k), -16], look: [-1, LY + lerp(16, 66, k), 9] }; }, { fov: 64 })
    // S8 orbit as the timber floors drop in
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), a = lerp(0.55, 1.05, k), R = lerp(52, 46, k); return { pos: [Math.sin(a) * R, lerp(18, 40, k), TZ - Math.cos(a) * R], look: [0, lerp(20, 34, k), TZ] }; }, { fov: 62 })
    // S9 inside a top-floor room as it rocks: the camera rolls with the room
    .follow(T0(9), (t, u) => {
      const k = ease.cruise(u), a = roomPiv.rotation.z;
      const P = V3(lerp(-7.5, -8.0, k), RY + lerp(1.75, 1.6, k), lerp(9.3, 8.4, k)), L = V3(lerp(-11.6, -11.2, k), RY + 1.0, lerp(4.6, 5.0, k));
      const rot = p => p.clone().sub(RP).applyAxisAngle(V3(0, 0, 1), a).add(RP);
      return { pos: rot(P).toArray(), look: rot(L).toArray(), up: [-Math.sin(a), Math.cos(a), 0] };
    }, { fov: 66 })
    // S10 outside near the top: the concrete slabs land and the sway calms
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(-0.25, 0.25, k), R = lerp(48, 40, k); return { pos: [Math.sin(a) * R, lerp(88, 74, k), TZ - Math.cos(a) * R], look: [0, lerp(62, 64, k), TZ] }; }, { fov: 62 })
    // S11-S12 orbit above the open furnace and its charring column
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, 0.9, k), R = lerp(5.6, 4.6, k); return { pos: [FX.x + Math.sin(a) * R, FX.y + lerp(6.6, 7.6, k), FX.z - Math.cos(a) * R], look: [FX.x, FX.y + lerp(2.8, 3.4, k), FX.z + 0.3] }; }, { fov: 60 })
    // S13 track low beside Gus as he waddles along the glass lobby to the corner column
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), g = gus.position; return { pos: [g.x + lerp(1.6, -0.5, k), LY + lerp(0.85, 1.15, k), g.z - lerp(2.6, 3.0, k)], look: [g.x - 0.3, LY + lerp(0.6, 1.3, k), g.z + 1] }; }, { fov: 52 })
    // S14 sweep sideways across the column face while he stretches
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(-0.75, 0.45, k), R = lerp(2.9, 2.6, k), c = V3(17.0, LY + 0.75, 1.0); return { pos: [c.x - Math.sin(a) * R, LY + lerp(1.25, 1.0, k), c.z - Math.cos(a) * R], look: [c.x - 0.1, LY + lerp(1.1, 0.9, k), c.z + 0.4] }; }, { fov: 50 })
    // S15 alongside the timber truck, forest behind, ending on the tower
    .follow(T0(15), (t, u) => { const x = truckX(t), k = ease.inOut(clamp((u - 0.45) / 0.55)); return { pos: [x + 15 + 3 * u, lerp(4.2, 7.5, u), -23], look: [x - 26, lerp(3.5, 22, k), lerp(-11, 2, k)] }; }, { fov: 64 })
    // S16 rise up the finished tower to the crown
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(36, 30, k), LY + lerp(3, 96, k), lerp(-26, -30, k)], look: [4, LY + lerp(16, 80, k), TZ] }; }, { fov: 62 })
    // S17 golden hour orbit from the lake
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(0.55, 0.2, k), R = lerp(118, 100, k); return { pos: [Math.sin(a) * R, lerp(18, 26, k), TZ - Math.cos(a) * R], look: [0, 44, TZ] }; }, { fov: 58 })
    // S18 Gus on the bench, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.n18, wn.crush, wn.glulam, wn.half, wn.shoved, wn.truss, wn.n11, wn.sways, wn.n12, wn.calms, wn.burns, wn.n90, wn.side, wn.n85, wn.n2019, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.crush, type: 'thud' }, { t: T0(SN.col) + 0.9, type: 'thud' }, { t: slabT(slabs[11]) + 0.45, type: 'thud' }, { t: slabT(slabs[14]) + 0.45, type: 'thud' }, { t: slabT(slabs[17]) + 0.45, type: 'thud' }, { t: T0(SN.test) + 1.1, type: 'thud' }, { t: wn.side, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    const fireOn = t >= T0(SN.fire) && t < GG;
    if (p.y < 0.8) return 'water';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    const inRoom = t >= T0(SN.sway) && t < T0(SN.concrete);
    if (!fireOn && !inRoom && t >= T0(SN.wind) && p.x > -19 && p.x < 19 && p.z > 0 && p.z < 20 && p.y < LY + H + CROWN + 2) return 'tower';
    if (t < T0(SN.logs) && p.x > -19 && p.x < 19 && p.z > 0 && p.z < 20 && p.y < LY + H + 2) return 'columns';
    if (t >= T0(SN.logs) && t < T0(SN.glue) && p.x > -14 && p.x < 14 && p.z > TZ - 11 && p.z < TZ + 11 && p.y < 45) return 'logs';
    if (t >= T0(SN.glue) && t < T0(SN.wind) && p.x > 15.5 && p.x < 31.5 && p.z > 0.6 && p.z < 3.4 && p.y < LY + 14) return 'beam';
    if (inRoom && (!(p.x > -16.6 && p.x < -5.6 && p.z > 2.4 && p.z < 16.9 && p.y > RY + 0.2 && p.y < RY + SH - 0.4) || Math.hypot(p.x + 8.5, p.z - 10) < 0.9)) return 'room';
    if (fireOn && p.x > FX.x - 1.2 && p.x < FX.x + 1.2 && p.z > FX.z - 1.2 && p.z < FX.z + 1.2) return 'column';
    if (t >= T0(SN.forest) && t < T0(SN.finale)) { const x = truckX(t); if (p.x > x - 2 && p.x < x + 13 && Math.abs(p.z - LANE_W) < 2 && p.y < 4.5) return 'truck'; }
    if (gus.visible && p.distanceTo(gus.position) < 1.0) return 'gus';
    for (const o of treeList) if (Math.abs(p.x - o.x) < 3.2 && Math.abs(p.z - o.z) < 3.2 && p.y < LY + o.h + 1.5) return 'tree';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`mjostarnet: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`mjostarnet: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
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
      console.error(`mjostarnet: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

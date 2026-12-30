// Beijing siheyuan (courtyard house) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): north = -z, south = +z, east = +x. Our plot x[-8,8] z[-9,9]; the hutong lane runs east-west at z[9,14].
// Main hall (north) x[-6,6] z[-9,-4.5] on a stone plinth; east/west wings x[±4.5,±8] z[-3.5,4.5]; south house x[-8,4.6] z[6.5,9]
// with the gate passage at the SE corner x[4.6,7.8]. Courtyard x[-4.5,4.5] z[-3.5,6.5]. Neighbour courtyard houses fill a grid
// (period 16 m in x; rows of back-to-back houses with lanes every 41 m in z).
import { instBoxes, canvasTex, pbox, prismGeo, withFollow, placeHud, headPivot, villager, sit, particleCloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const occ = [];

  // ---------------- textures + materials ----------------
  const brickTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#7d8084'; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let row = 0; row < 16; row++) for (let c = -1; c < 5; c++) {
      const x = c * 32 + (row % 2) * 16, y = row * 8, v = r();
      g.fillStyle = `rgb(${132 + v * 30 | 0},${136 + v * 30 | 0},${140 + v * 28 | 0})`; g.fillRect(x + 1, y + 1, 30, 6);
    }
  });
  const brickM = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 });
  const tileTex = canvasTex(64, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#3c4045'); gr.addColorStop(0.35, '#676d74'); gr.addColorStop(0.65, '#5a6067'); gr.addColorStop(1, '#2e3135');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 58, 64, 6);
  });
  const tileM = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.8, side: THREE.DoubleSide });
  const latticeTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#8a2a22'; g.lineWidth = 7;
    for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, 256); g.stroke(); g.beginPath(); g.moveTo(0, k * 32); g.lineTo(256, k * 32); g.stroke(); }
    g.lineWidth = 18; g.strokeStyle = '#7a2019'; g.strokeRect(9, 9, 238, 238);
  });
  const latticeM = new THREE.MeshStandardMaterial({ map: latticeTex, roughness: 0.8, emissive: 0xffc070, emissiveMap: latticeTex, emissiveIntensity: 0 });
  const paveTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#9a9690'; g.fillRect(0, 0, 128, 128); const r = rng(7);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 150 + r() * 25 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
  });
  const paveM = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 1 });
  const laneTex = canvasTex(128, 128, (g) => {
    g.fillStyle = '#8f8a82'; g.fillRect(0, 0, 128, 128); const r = rng(11);
    for (let k = 0; k < 500; k++) { const v = 120 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.6)`; g.fillRect(r() * 128, r() * 128, 2 + r() * 5, 2 + r() * 5); }
  });
  const laneM = new THREE.MeshStandardMaterial({ map: laneTex, roughness: 1 });
  const redM = kit.mat(0x9c2f25), greenM = kit.mat(0x2f6a5a), stoneM = kit.mat(0xb9b3a8), darkM = kit.mat(0x2a2624), woodM = kit.mat(0x7a4a2a);
  const ridgeM = kit.mat(0x2e3135);
  const PRISM = prismGeo();

  // ---------------- ground ----------------
  const flat = (w, d, x, y, z, m, rep = 0) => {
    const g = new THREE.PlaneGeometry(w, d); if (rep) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / rep, uv.getY(i) * d / rep); }
    const p = new THREE.Mesh(g, m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p;
  };
  flat(1400, 1400, 0, -0.02, 0, laneM, 6);
  flat(9, 10, 0, 0.01, 1.5, paveM, 1.6);            // courtyard paving
  flat(3.2, 2.2, 6.2, 0.01, 5.6, paveM, 1.6);       // gate vestibule
  // our lane detail: curb stones along the walls
  { const L = []; for (let x = -60; x < 60; x += 1.2) { L.push({ p: [x, 0.06, 9.15], s: [1.1, 0.12, 0.3] }); L.push({ p: [x, 0.06, 13.85], s: [1.1, 0.12, 0.3] }); } instBoxes(scene, stoneM, L, false); }

  // ---------------- lite courtyard houses (neighbours) ----------------
  const LANES = [], liteList = { wall: [], roof: [], court: [], ridge: [], gate: [] };
  const liteHouse = (L, cx, cz, gateN, r) => {
    const h1 = 3.4 + r() * 0.3;
    L.wall.push({ p: [cx, h1 / 2, cz - 6.75], s: [12, h1, 4.5] });
    L.roof.push({ p: [cx, h1, cz - 6.75], s: [13, 2.2, 6.0] });
    L.ridge.push({ p: [cx, h1 + 2.2, cz - 6.75], s: [13, 0.25, 0.3] });
    for (const s of [-1, 1]) {
      L.wall.push({ p: [cx + s * 6.25, 1.5, cz + 0.5], s: [3.5, 3.0, 8] });
      L.roof.push({ p: [cx + s * 6.25, 3.0, cz + 0.5], s: [8.6, 1.6, 4.3], ry: Math.PI / 2 });
    }
    L.wall.push({ p: [cx, 1.5, cz + (gateN ? 7.75 : 7.75)], s: [16, 3.0, 2.5] });
    L.roof.push({ p: [cx, 3.0, cz + 7.75], s: [16.4, 1.5, 3.4] });
    for (const s of [-1, 1]) L.wall.push({ p: [cx + s * 7.85, 1.3, cz - 4], s: [0.3, 2.6, 1.2] }, { p: [cx + s * 7.85, 1.3, cz + 5.5], s: [0.3, 2.6, 2.0] });
    L.wall.push({ p: [cx, 1.4, cz - 8.85], s: [16, 2.8, 0.3] });
    L.court.push({ p: [cx, 0.02, cz + 1.5], s: [9, 0.04, 10] });
    L.gate.push({ p: [cx + (gateN ? -6.2 : 6.2), 1.4, cz + (gateN ? -9.1 : 9.1)], s: [2.2, 2.8, 0.3] });
  };
  const rowsZ = [];               // house centres in z (all houses have the main hall north)
  for (let k = -4; k <= 4; k++) { rowsZ.push({ z: 41 * k, gateN: false }); rowsZ.push({ z: 41 * k + 23, gateN: true }); }
  for (let k = -4; k <= 4; k++) LANES.push(41 * k + 11.5);
  const nearE = { wall: [], roof: [], court: [], ridge: [], gate: [] };
  { const r = rng(21);
    for (const row of rowsZ) for (let i = -9; i <= 9; i++) {
      const cx = i * 16, cz = row.z;
      if (cz === 0 && i === 0) continue;
      liteHouse(cz === 0 && i === 1 ? nearE : liteList, cx, cz, row.gateN, r);
    }
  }
  const repTex = (tx, rx, ry) => { const c = tx.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
  const liteMats = { wall: new THREE.MeshStandardMaterial({ map: repTex(brickTex, 7, 2), roughness: 0.95 }), roof: new THREE.MeshStandardMaterial({ map: repTex(tileTex, 16, 1), roughness: 0.8, side: THREE.DoubleSide }), court: new THREE.MeshStandardMaterial({ map: repTex(paveTex, 6, 6), roughness: 1 }), ridge: ridgeM, gate: redM };
  const liteGroup = new THREE.Group(), nearEGroup = new THREE.Group(); scene.add(liteGroup, nearEGroup);
  for (const [G, Lst] of [[liteGroup, liteList], [nearEGroup, nearE]]) for (const k of Object.keys(Lst)) {
    if (!Lst[k].length) continue;
    const m = instBoxes(G, liteMats[k], Lst[k], k !== 'court', k === 'roof' ? PRISM : undefined);
    if (k === 'wall') occ.push(m);
  }
  // trees in neighbour courtyards
  { const r = rng(5); for (const row of rowsZ) for (let i = -6; i <= 6; i++) { if (row.z === 0 && Math.abs(i) <= 1) continue; if (r() < 0.55 && Math.abs(row.z) < 130) kit.tree(scene, [i * 16 + (r() - 0.5) * 5, 0, row.z + 1 + (r() - 0.5) * 4], 1.2 + r() * 0.6); } }
  // lane arrows (S12)
  const arrowM = kit.mat(0xffd34a, { emissive: 0x8a6000, emissiveIntensity: 0.8 });
  const arrows = LANES.filter(z => Math.abs(z) < 100).map(z => { const g = new THREE.Group(); g.position.set(0, 0.3, z); scene.add(g);
    kit.box(g, [60, 0.6, 3.0], 0, [0, 0, 0], { material: arrowM, center: true });
    for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.ConeGeometry(3.4, 6, 3), arrowM); tip.rotation.z = -s * Math.PI / 2; tip.position.set(s * 33, 0.15, 0); g.add(tip); }
    g.visible = false; return g; });

  // ---------------- our house: building parts ----------------
  // gable roof group: ridge along local x, eaves at y=0, front (+z) and back (-z) slopes as separate slabs
  const gableRoof = (parent, L, front, back, H, gableMat = brickM) => {
    const g = new THREE.Group(); parent.add(g);
    const slab = (dz, sign) => {
      const len = Math.hypot(dz, H), m = pbox(g, [L + 0.5, 0.16, len], [0, 0, 0], tileM, 1.0);
      m.position.set(0, H / 2, sign * dz / 2); m.rotation.x = sign * Math.atan2(H, dz); return m;
    };
    const f = slab(front, 1), b = slab(back, -1);
    kit.box(g, [L + 0.7, 0.28, 0.36], 0, [0, H - 0.05, 0], { material: ridgeM });
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape([new THREE.Vector2(-back + 0.6, 0), new THREE.Vector2(front - 0.6, 0), new THREE.Vector2(0, H - 0.1)]);
      const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: false }); ge.rotateY(Math.PI / 2);
      const m = new THREE.Mesh(ge, gableMat); m.position.set(s * L / 2 - 0.18, 0, 0); m.castShadow = m.receiveShadow = true; g.add(m);
      g.userData['gable' + s] = m;
    }
    g.userData.front = f; return g;
  };
  // a building: walls (brick back/sides, lattice front), plinth, columns, roof. local frame: front = +z, width along x
  // returns group with pivot at the building's footprint centre on the ground
  const building = ({ w, d, h, plinth = 0.35, front = 1.6, back = 0.6, H = 2.0, cols = 4, frontOver = 0.8 }) => {
    const g = new THREE.Group();
    pbox(g, [w + 0.4, plinth, d + frontOver + 0.4], [0, 0, frontOver / 2], stoneM, 1.5);
    const y0 = plinth, wallT = 0.4;
    const backW = pbox(g, [w, h, wallT], [0, y0, -d / 2 + wallT / 2], brickM, 1.6);
    const sides = [-1, 1].map(s => pbox(g, [wallT, h, d], [s * (w / 2 - wallT / 2), y0, 0], brickM, 1.6));
    const fz = d / 2 - 0.5;
    const lat = pbox(g, [w - 2 * wallT, h - 0.5, 0.12], [0, y0 + 0.25, fz], [darkM, darkM, darkM, darkM, latticeM, darkM], h - 0.5);
    kit.box(g, [w - 2 * wallT, 0.25, 0.2], 0, [0, y0, fz], { material: redM });
    kit.box(g, [w - 2 * wallT, 0.3, 0.25], 0, [0, y0 + h - 0.3, fz], { material: greenM });
    for (let k = 0; k < cols; k++) { const x = lerp(-w / 2 + 0.3, w / 2 - 0.3, k / (cols - 1)); kit.box(g, [0.26, h, 0.26], 0, [x, y0, fz + 0.45], { material: redM }); }
    kit.box(g, [w, 0.35, 0.3], 0, [0, y0 + h - 0.35, fz + 0.45], { material: greenM });
    const floor = kit.box(g, [w - 0.8, 0.02, d - 1.2], 0, [0, y0, -0.3], { material: kit.mat(0x8a8178) });
    const roofG = new THREE.Group(); roofG.position.set(0, y0 + h, -0.1); g.add(roofG);
    const roof = gableRoof(roofG, w + 0.4, d / 2 + front, d / 2 + back, H);
    g.userData = { backW, sides, lat, roof, roofG, y0, h, fz };
    occ.push(backW, ...sides);
    return g;
  };
  const house = new THREE.Group(); scene.add(house);
  const hall = building({ w: 12, d: 4.5, h: 3.5, plinth: 0.5, front: 1.3, back: 0.6, H: 2.3, cols: 6, frontOver: 1.0 });
  hall.position.set(0, 0, -6.75); house.add(hall);
  const HALL_HOME = hall.position.clone();
  const wingE = building({ w: 8, d: 3.5, h: 2.9, cols: 4, H: 1.7, front: 1.0 }); wingE.rotation.y = -Math.PI / 2; wingE.position.set(6.25, 0, 0.5); house.add(wingE);
  const wingW = building({ w: 8, d: 3.5, h: 2.9, cols: 4, H: 1.7, front: 1.0 }); wingW.rotation.y = Math.PI / 2; wingW.position.set(-6.25, 0, 0.5); house.add(wingW);
  const southH = building({ w: 12.6, d: 2.5, h: 2.8, cols: 5, H: 1.4, front: 0.8, frontOver: 0.6 }); southH.rotation.y = Math.PI; southH.position.set(-1.7, 0, 7.75); house.add(southH);
  const parts = [hall, wingE, wingW, southH];
  const homes = parts.map(p => p.position.clone());
  // eave extension on the main hall (S11): continues the front slope
  const eaveExt = (() => {
    const fr = hall.userData.roof.userData.front, H = 2.3, dz = 4.5 / 2 + 1.3, ang = Math.atan2(H, dz);
    const g = new THREE.Group(); hall.userData.roofG.add(g); g.position.set(0, 0, dz); g.rotation.x = ang;
    const m = pbox(g, [12.9, 0.16, 1], [0, -0.08, 0.5], tileM, 1.0); m.position.set(0, 0, 0.5);
    g.userData.m = m; return g;
  })();
  // corner walls + gate (rise in S6)
  const cornerWalls = new THREE.Group(); house.add(cornerWalls);
  for (const s of [-1, 1]) { occ.push(pbox(cornerWalls, [0.4, 3.0, 1.1], [s * 7.8, 0, -4.05], brickM, 1.6)); }
  occ.push(pbox(cornerWalls, [0.4, 3.0, 1.9], [-7.8, 0, 5.55], brickM, 1.6));
  occ.push(pbox(cornerWalls, [0.4, 3.0, 4.4], [7.8, 0, 6.8], brickM, 1.6));       // east side of gate vestibule
  occ.push(pbox(cornerWalls, [16, 2.6, 0.4], [0, 0, -8.95], brickM, 1.6));        // north boundary behind the hall
  // gate house at SE corner: passage x[4.6,7.6], z[6.5,9]
  const gate = new THREE.Group(); house.add(gate); gate.position.set(6.1, 0, 7.8);
  { pbox(gate, [3.2, 0.3, 2.6], [0, 0, 0], stoneM, 1);
    for (const s of [-1, 1]) kit.box(gate, [0.3, 3.0, 0.3], 0, [s * 1.3, 0.3, 1.05], { material: redM });
    kit.box(gate, [2.9, 0.5, 0.3], 0, [0, 2.8, 1.05], { material: greenM });
    const gr = new THREE.Group(); gr.position.set(0, 3.3, 0); gate.add(gr); gableRoof(gr, 3.4, 1.9, 1.9, 1.2);
    gate.userData.leaves = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 1.15, 0.3, 1.0); gate.add(p); kit.box(p, [1.1, 2.5, 0.1], 0, [-s * 0.55, 0, 0], { material: redM }); kit.box(p, [0.1, 0.1, 0.1], 0, [-s * 0.95, 1.2, 0.08], { material: kit.mat(0xd9b24a) }); return p; });
  }
  // plug that fills the SE passage until the gate moves there (S13); fake central door that slides (S13)
  const plug = pbox(house, [3.2, 2.8, 2.5], [6.1, 0, 7.75], brickM, 1.6);
  const plugRoof = new THREE.Group(); plugRoof.position.set(6.1, 2.8, 7.75); house.add(plugRoof); gableRoof(plugRoof, 3.2, 1.6, 1.6, 1.3);
  const fakeDoor = new THREE.Group(); scene.add(fakeDoor);
  { kit.box(fakeDoor, [2.2, 2.6, 0.2], 0, [0, 0, 0], { material: redM }); kit.box(fakeDoor, [2.5, 0.35, 0.3], 0, [0, 2.6, 0], { material: greenM }); kit.box(fakeDoor, [0.06, 2.6, 0.22], 0, [0, 0, 0.01], { material: darkM }); }
  // screen wall (S14) inside the gate
  const screenW = new THREE.Group(); house.add(screenW); screenW.position.set(6.15, 0, 5.0);
  { pbox(screenW, [3.0, 0.4, 0.5], [0, 0, 0], stoneM, 1); pbox(screenW, [2.8, 2.7, 0.36], [0, 0.4, 0], brickM, 1.2);
    kit.box(screenW, [2.0, 1.6, 0.4], 0, [0, 0.95, 0], { material: kit.mat(0xa6a29a) });
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), kit.mat(0x7d8084)); d.position.set(0, 1.75, 0.21); screenW.add(d);
    const cap = new THREE.Group(); cap.position.y = 3.1; screenW.add(cap); gableRoof(cap, 3.2, 0.5, 0.5, 0.45); }

  // ---------------- naive house (S1-S4) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xa9d0e6, transparent: true, opacity: 0.35, roughness: 0.2 });
  { pbox(naive, [7.4, 0.4, 6.4], [0, 0, 0], stoneM, 1.5);
    for (const [w, d, x, z, ry] of [[7, 0.25, 0, 3, 0], [7, 0.25, 0, -3, 0], [6, 0.25, 3.5, 0, 0], [6, 0.25, -3.5, 0, 0]]) {
      const ww = ry ? d : (x ? d : w), dd = x ? 6 : d;
      pbox(naive, [x ? 0.25 : 7, 0.8, x ? 6 : 0.25], [x, 0.4, z], brickM, 1.4);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(x ? 0.1 : 6.8, 1.6, x ? 5.8 : 0.1), glassM); gl.position.set(x, 2.0, z); naive.add(gl);
      pbox(naive, [x ? 0.25 : 7, 0.5, x ? 6 : 0.25], [x, 2.8, z], brickM, 1.4);
    }
    for (const [x, z] of [[3.5, 3], [-3.5, 3], [3.5, -3], [-3.5, -3], [0, 3], [0, -3], [3.5, 0], [-3.5, 0]]) kit.box(naive, [0.25, 2.9, 0.25], 0, [x, 0.4, z], { material: redM });
    const r = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.4, 4), tileM); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.86); r.position.y = 3.3 + 1.2; naive.add(r);
  }
  const family = [0x3e5a7a, 0x8a3b4a, 0x5a7a4a].map((c, i) => villager(kit, naive, [-1.2 + i * 1.2, 0.4, -0.3 + (i % 2) * 0.6], c, i, { scale: i === 2 ? 0.7 : 1 }));
  family.forEach((f, i) => f.rotation.y = -Math.PI / 2 + (i - 1) * 0.4);

  // ---------------- courtyard life ----------------
  const life = new THREE.Group(); scene.add(life);
  const TREE = V3(-2.5, 0, 0.6);
  const tree = kit.tree(life, [TREE.x, 0, TREE.z], 1.9);
  const fruit = []; { const r = rng(31); for (let k = 0; k < 16; k++) { const a = r() * Math.PI * 2, rr = 1.0 + r() * 0.9; const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0xd0402e)); f.position.set(TREE.x + Math.cos(a) * rr, 3.0 + r() * 2.2, TREE.z + Math.sin(a) * rr); life.add(f); fruit.push(f); } }
  const fish = [];
  const bowls = [[2.9, -2.5], [-2.9, -2.5]].map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); life.add(g);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.5, 0.85, 18), kit.mat(0x2f5e6e)); b.position.y = 0.43; b.castShadow = true; g.add(b);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.06, 6, 20), kit.mat(0xd9c9a0)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.86; g.add(rim);
    const wt = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), kit.mat(0x3f8fa8, { emissive: 0x0a3040, emissiveIntensity: 0.5 })); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.8; g.add(wt);
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), kit.mat(0xff7a1a, { emissive: 0x6a2000 })); f.scale.set(1.8, 0.7, 0.8); g.add(f); fish.push({ f, ph: k * 2.1 + i, r: 0.35 + 0.1 * k }); }
    occ.push(b); return g; });
  const kids = [0xd9a441, 0x4f8fd6].map((c, i) => villager(kit, life, [0, 0, 0], c, i * 2, { scale: 0.62 }));
  const mom = villager(kit, life, [-4.0, 0, -1.8], 0x8a3b4a, 5);
  // sparrows: tiny flapping birds circling the tree
  const birds = []; for (let k = 0; k < 6; k++) { const g = new THREE.Group(); life.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0x8a6a4a)); b.scale.set(1.5, 1, 1); g.add(b);
    const wgs = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.26), kit.mat(0x6a4e36)); w.position.z = s * 0.14; g.add(w); return w; });
    birds.push({ g, wgs, ph: k * 1.05, r: 1.6 + (k % 3) * 0.5, h: 3.2 + (k % 2) * 1.2 }); }
  // chess table under the tree (S16)
  const TBL = V3(-1.0, 0, 3.4), TH = 0.78;
  const table = new THREE.Group(); table.position.copy(TBL); life.add(table);
  { const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 20), stoneM); top.position.y = TH - 0.05; top.castShadow = top.receiveShadow = true; table.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, TH - 0.1, 12), stoneM); leg.position.y = (TH - 0.1) / 2; table.add(leg);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.45, 12), stoneM); st.position.set(-1.0, 0.225, 0); table.add(st); }
  const boardTex = canvasTex(256, 256, (g) => { g.fillStyle = '#e8c88a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#5a3a1a'; g.lineWidth = 3;
    for (let k = 0; k < 9; k++) { const x = 16 + k * 28; g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 116); g.moveTo(x, 140); g.lineTo(x, 244); g.stroke(); }
    for (let k = 0; k < 10; k++) { const y = 12 + k * 25.8 + (k >= 5 ? 0 : 0); g.beginPath(); g.moveTo(16, y); g.lineTo(240, y); g.stroke(); } });
  boardTex.wrapS = boardTex.wrapT = THREE.ClampToEdgeWrapping;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.84), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 })); board.rotation.x = -Math.PI / 2; board.rotation.z = Math.PI / 2; board.position.set(0, TH + 0.005, 0); table.add(board);
  const pieces = []; { const r = rng(44);
    for (let k = 0; k < 18; k++) { const side = k < 9 ? -1 : 1; const g = new THREE.Group(); table.add(g);
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), kit.mat(0xf2e2c0)); g.add(d);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.032, 10), kit.mat(side < 0 ? 0xb02a20 : 0x1e1e1e)); top.position.y = 0.002; g.add(top);
      const home = V3(side * (0.12 + (k % 3) * 0.09), TH + 0.02, -0.34 + (k % 9) * 0.085);
      pieces.push({ g, home, v: V3((r() - 0.5) * 3 + side * 0.5, 1.6 + r() * 1.4, (r() - 0.5) * 3), spin: 6 + r() * 10 }); } }
  const grandpa = villager(kit, life, [TBL.x - 1.0, 0, TBL.z], 0x4a5560, 9, { hair: 0xd8d8d8 });
  sit(grandpa, -0.33); grandpa.rotation.y = 0;
  const GTBL = V3(TBL.x + 0.5, TH, TBL.z + 0.05);     // Gus stands on the table's east edge

  // ---------------- lane life ----------------
  const CLOTH = [0x3e5a7a, 0x8a3b4a, 0x5a7a4a, 0x2f3640, 0x6a5a8a, 0x9a7a4a, 0x4a6a7a, 0x7a3a3a];
  const walkers = []; { const r = rng(18); for (let k = 0; k < 18; k++) walkers.push({ p: villager(kit, scene, [0, 0, 0], CLOTH[k % 8], k), z: 10.2 + r() * 2.6, x0: -60 + r() * 120, v: (r() > 0.5 ? 1 : -1) * (1.1 + r() * 0.6) }); }
  const bike = (c) => { const g = new THREE.Group(); scene.add(g);
    const wheels = [-0.55, 0.55].map(x => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 16), darkM); w.position.set(x, 0.35, 0); g.add(w);
      for (let s = 0; s < 3; s++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.02), kit.mat(0x9aa0a6)); sp.rotation.z = s * Math.PI / 3; w.add(sp); } return w; });
    kit.rod(g, [-0.55, 0.35, 0], [0.1, 0.95, 0], 0.03, 0x2f4f4a); kit.rod(g, [0.55, 0.35, 0], [0.45, 1.15, 0], 0.03, 0x2f4f4a); kit.rod(g, [-0.1, 0.5, 0], [0.45, 1.0, 0], 0.03, 0x2f4f4a);
    kit.box(g, [0.1, 0.04, 0.5], 0, [0.45, 1.15, 0], { material: darkM });
    const rider = villager(kit, g, [-0.15, 0.2, 0], c, 3); rider.userData.legs.forEach((l, i) => l.rotation.z = 0.9 + i * 0.3); rider.userData.arms.forEach(a => a.rotation.z = 1.1);
    return { g, wheels, rider }; };
  const bikes = [0x3e5a7a, 0x9a7a4a, 0x2f3640, 0x5a7a4a, 0x8a3b4a].map((c, k) => ({ b: bike(c), z: k % 2 ? 11.0 : 12.6, x0: -50 + k * 23, v: (k % 2 ? 1 : -1) * (3.5 + k * 0.4) }));
  const cart = new THREE.Group(); scene.add(cart);
  { kit.box(cart, [1.8, 0.5, 1.1], 0, [0, 0.55, 0], { material: woodM }); for (let k = 0; k < 6; k++) kit.box(cart, [0.35, 0.3, 0.35], [0xd0402e, 0xe8a23a, 0x6aa04a][k % 3], [-0.6 + (k % 3) * 0.6, 1.05, k < 3 ? -0.25 : 0.25]);
    for (const z of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 14), darkM); w.position.set(-0.3, 0.32, z); cart.add(w); }
    const v = villager(kit, cart, [1.3, 0, 0], 0x2f3640, 4); cart.userData.v = v; }
  const vendor = villager(kit, scene, [-3.5, 0, 12.2], 0x9a7a4a, 6);
  // noise rings (S7)
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, depthWrite: false });
  const rings = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), ringM); m.rotation.x = Math.PI / 2; scene.add(m); return m; });

  // ---------------- weather + sun ----------------
  const snow = particleCloud(scene, 260, [0xffffff, 0xe8eef4, 0xd9c7a3], 3, new THREE.BoxGeometry(0.08, 0.08, 0.08));
  const dust = particleCloud(scene, 140, [0xd9c7a3, 0xc9b28a, 0xe8d8b8], 9, new THREE.IcosahedronGeometry(0.12, 0), { opacity: 0.8 });
  const streakM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const streaks = []; { const r = rng(12); for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 4.2), streakM); scene.add(m); streaks.push({ m, x: (r() - 0.5) * 18, y: r(), ph: r(), sp: 0.8 + r() * 0.5 }); } }
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(11, 1.4, 1), beamM); scene.add(beam);
  const patchM = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 1), patchM); patch.rotation.x = -Math.PI / 2; scene.add(patch);
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1b0, fog: false })); scene.add(sunDisc);
  const compass = new THREE.Group(); scene.add(compass); compass.position.set(0, 0.06, 1.2);
  { kit.box(compass, [0.35, 0.05, 3.2], 0, [0, 0, 0], { material: arrowM, center: true }); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 3), arrowM); tip.rotation.x = -Math.PI / 2; tip.position.z = -2.2; compass.add(tip);
    const n = kit.label(compass, 'N', [0, 0.9, -3.4], 1.0, { color: '#ffd34a' }); }
  const hlM = new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const highlights = [[0, -6.75, 13, 6], [6.25, 0.5, 4.2, 8.6], [-6.25, 0.5, 4.2, 8.6], [-1.7, 7.75, 12.8, 3.2]].map(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), hlM.clone()); m.position.set(x, 7.5, z); scene.add(m); return m; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const GSG = 0.3, GSF = 0.62, GUSF = V3(1.4, 0.03, -1.3);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const YA = 1.15, YB = 0.72;
  const YEL = '#ffd34a', ORG = '#ff9a5c', BLU = '#8fd0ff';
  const wn = {
    baking: wAt(/^baking/i, 0), icy: wAt(/^icy/i, 0), noisy: wAt(/^noisy/i, 0),
    house1: wAt(/^house/i, 1), windows1: wAt(/^windows/i, 1),
    north2: wAt(/^north/i, 2), grit: wAt(/^grit/i, 2),
    look: wAt(/^look/i, 3), living: wAt(/^living/i, 3),
    turn: wAt(/^turn/i, 4), inside4: wAt(/^inside/i, 4), hide: wAt(/^hide/i, 4),
    four: wAt(/^four/i, 5), window5: wAt(/^window/i, 5),
    brick: wAt(/^brick/i, 6), plain: wAt(/^plain/i, 6),
    wind7: wAt(/^wind/i, 7), noise: wAt(/^noise/i, 7),
    equal: wAt(/^equal/i, 8), which: wAt(/^which/i, 8),
    main: wAt(/^main/i, 9), north9: wAt(/^north/i, 9),
    n27: wAt(/^(27|twenty)/i, 10), deep10: wAt(/^deep/i, 10),
    n70: wAt(/^(70|seventy)/i, 11), eaves: wAt(/^eaves/i, 11),
    hutongs: wAt(/^hutong/i, 12), east: wAt(/^east/i, 12),
    middle: wAt(/^middle/i, 13), southeast: wAt(/^southeast/i, 13),
    screen: wAt(/^screen/i, 14), bricks: wAt(/^bricks/i, 14),
    courtyard15: wAt(/^courtyard/i, 15), trees: wAt(/^trees/i, 15), goldfish: wAt(/^goldfish/i, 15), birds: wAt(/^birds/i, 15),
    grandpa: wAt(/^grandpa/i, 16), scatters: wAt(/^scatter/i, 16), declares: wAt(/^declares/i, 16),
    n700: wAt(/^(700|seven)/i, 17),
  };
  const tPop = (wn.house1 ?? T0(1) + 1.5) - 0.25;
  const tSplit = (wn.turn ?? T0(4) + 1) - 0.1;
  const tGlow = (wn.window5 ?? T0(5) + 2.8) - 0.3;
  const tWalls = T0(6) + 0.2;
  const tGrow = (wn.main ?? T0(9) + 1) - 0.2;
  const tEave = (wn.eaves ?? T0(11) + 2.8) - 0.4;
  const tSlide = (wn.middle ?? T0(13) + 1.5) - 0.2;
  const tScreen = (wn.screen ?? T0(14) + 0.8) - 0.3;
  const tScatter = (wn.scatters ?? T0(16) + 3) - 0.15, tStrut = (wn.declares ?? T0(16) + 4.5) - 0.3;
  H(lbl('BAKING', { color: ORG }), wn.baking ?? 2.0, wn.icy ?? 3.1, 0, YA, 0.13);
  H(lbl('ICY WIND', { color: BLU }), wn.icy ?? 3.1, wn.noisy ?? 3.9, 0, YA, 0.13);
  H(lbl('NOISY + DUSTY', { color: YEL }), wn.noisy ?? 3.9, T0(1), 0, YA, 0.111);
  H(lbl('WINDOWS ALL ROUND'), (wn.windows1 ?? T0(1) + 2.4), T0(2), 0, YA, 0.098);
  H(lbl('NORTH WIND', { color: BLU }), wn.north2 ?? T0(2) + 1.8, T0(3), 0, YA, 0.13);
  H(lbl('NO PRIVACY', { color: ORG }), wn.look ?? T0(3) + 1.8, T0(4), 0, YA, 0.13);
  H(lbl('INSIDE OUT', { color: YEL }), wn.inside4 ?? T0(4) + 1.8, T0(5), 0, YA, 0.13);
  H(lbl('4 SIDES', { color: YEL }), wn.four ?? T0(5) + 0.1, tGlow + 0.3, 0, YA, 0.143);
  H(lbl('WINDOWS FACE IN', { color: YEL }), tGlow + 0.3, T0(6), 0, YA, 0.104);
  H(lbl('BLANK WALL'), wn.plain ?? T0(6) + 1.5, T0(7), 0, YA, 0.13);
  H(lbl('CALM INSIDE', { color: YEL }), wn.noise ?? T0(7) + 2.6, T0(8), 0, YA, 0.13);
  H(lbl('?', { color: YEL }), wn.which ?? T0(8) + 1.8, T0(9), 0, YA, 0.15);
  H(lbl('MAIN HALL', { color: YEL }), wn.main ?? T0(9) + 1.1, T0(10), 0, YA, 0.13);
  H(lbl('FACING SOUTH', { color: ORG }), wn.north9 ?? T0(9) + 2.2, T0(10), 0, YB, 0.104);
  H(lbl('WINTER 27°', { color: YEL }), wn.n27 ?? T0(10) + 1.8, T0(11), 0, YA, 0.13);
  H(lbl('SUMMER 70°+', { color: ORG }), wn.n70 ?? T0(11) + 1.2, T0(12), 0, YA, 0.13);
  H(lbl('DEEP EAVES', { color: YEL }), wn.eaves ?? T0(11) + 2.8, T0(12), 0, YB, 0.104);
  H(lbl('EAST-WEST', { color: YEL }), wn.east ?? T0(12) + 3.5, T0(13), 0, YA, 0.13);
  H(lbl('SE CORNER', { color: YEL }), wn.southeast ?? T0(13) + 2.5, T0(14), 0, YA, 0.13);
  H(lbl('SCREEN WALL', { color: YEL }), wn.screen ?? T0(14) + 0.8, T0(15), 0, YA, 0.13);
  H(lbl('OUTDOOR ROOM', { color: YEL }), wn.courtyard15 ?? T0(15) + 1.3, T0(16), 0, YA, 0.117);
  H(kit.bubble(scene, 'I WIN!', [0, 0, 0], 1), tStrut + 0.2, T0(17), -0.25, 0.7, 0.11);
  H(lbl('700+ YEARS', { color: YEL }), wn.n700 ?? T0(17) + 4, T0(18), 0, YA, 0.143);
  H(lbl('SIHEYUAN'), T0(18) + 0.3, END + 1, 0, 1.3, 0.13);
  H(lbl('Beijing courtyard house', { color: '#ffe9c2' }), T0(18) + 0.8, T0(19), 0, 0.92, 0.072);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.5, END + 1, 0.42, -0.5, 0.09);

  // ---------------- animation ----------------
  const camRef = { pos: V3(0, 0, 0) };
  on(t => {
    const gold = t < T0(17) ? 0 : lerp(0.3, 1, prog(t, T0(17), 3));
    setGolden(gold);
    camera.near = 0.05;
    const winter = (t >= T0(2) && t < T0(3)) || (t >= T0(10) && t < T0(11));
    // naive house
    const popK = t < T0(1) ? 0 : prog(t, tPop, 0.45, ease.back);
    const split = t < T0(4) ? 0 : prog(t, tSplit, 1.4, ease.inOut);
    naive.visible = popK > 0.001 && split < 0.6;
    naive.scale.set(Math.max(0.01, popK * (1 - split * 1.5)), Math.max(0.01, popK * (1 - split)), Math.max(0.01, popK * (1 - split * 1.5)));
    family.forEach((f, i) => { f.position.x = -1.2 + i * 1.2 + (winter ? 0.03 * Math.sin(t * 40 + i) : 0); f.userData.arms.forEach(a => a.rotation.x = winter ? 0.6 : 0); f.rotation.y = t >= T0(3) ? Math.PI / 2 * 0 + 1.2 * prog(t, T0(3) + 0.8, 0.5) - Math.PI / 2 + (i - 1) * 0.4 : -Math.PI / 2 + (i - 1) * 0.4; });
    // four buildings: hidden before the split, slide out from the centre
    const built = t >= T0(4);
    house.visible = built;
    parts.forEach((p, i) => { const k = split; p.position.copy(homes[i]).multiplyScalar(lerp(0.15, 1, k)); p.scale.setScalar(Math.max(0.01, lerp(0.3, 1, k)));
      if (i === 0) p.scale.y = Math.max(0.01, lerp(0.3, 1, k) * (t < T0(9) ? 0.82 : lerp(0.82, 1, prog(t, tGrow, 0.9, ease.back)))); });
    const wallK = t < T0(6) ? 0 : prog(t, tWalls, 0.8, ease.out);
    cornerWalls.visible = wallK > 0.001; cornerWalls.scale.y = Math.max(0.01, wallK);
    // gate: before S13 it is a door in the middle of the south house; then it slides to the SE corner
    const slide = t < T0(13) ? 0 : prog(t, tSlide, 1.6, ease.inOut);
    fakeDoor.visible = built && wallK > 0.5 && slide < 0.999;
    fakeDoor.position.set(lerp(-1.7, 6.1, slide), 0, 9.08);
    plug.visible = plugRoof.visible = built && slide < 0.999;
    gate.visible = built && slide >= 0.999 || (built && t < T0(6));
    gate.visible = built && (slide >= 0.999 || t >= T0(17));
    if (t >= T0(17)) { plug.visible = plugRoof.visible = false; fakeDoor.visible = false; }
    gate.userData.leaves.forEach((l, i) => l.rotation.y = (i ? -1 : 1) * 1.35 * (t >= T0(13) ? prog(t, tSlide + 1.4, 0.6) : 0));
    const scrK = t < T0(14) ? (t >= T0(15) ? 1 : 0) : prog(t, tScreen, 0.7, ease.out);
    screenW.visible = scrK > 0.001 || t >= T0(15); screenW.scale.y = Math.max(0.01, t >= T0(15) ? 1 : scrK);
    // windows glow
    latticeM.emissiveIntensity = t < T0(5) ? 0 : (t < T0(6) ? 0.55 * prog(t, tGlow, 0.5) : (t >= T0(17) ? 0.5 * prog(t, T0(17), 2) : 0.1));
    // eave extension
    const ev = t < T0(11) ? 0.25 : lerp(0.25, 1.3, prog(t, tEave, 0.8, ease.out));
    eaveExt.scale.z = ev;
    // section mode (S10-S11): open the hall's east gable
    const section = t >= T0(10) && t < T0(12);
    hall.userData.sides[1].visible = !section; nearEGroup.visible = !section; wingE.visible = !section;
    cornerWalls.children[1].visible = !section;
    hall.userData.roof.userData.gable1.visible = !section;
    // sun + beam
    const sunOn = section;
    const alt = t < T0(11) ? lerp(50, 27, prog(t, T0(10) + 0.3, (wn.n27 ?? T0(10) + 1.8) - T0(10) - 0.2, ease.inOut)) : lerp(27, 73.5, prog(t, T0(11) + 0.4, 1.6, ease.inOut));
    sunDisc.visible = sunOn; beam.visible = patch.visible = sunOn;
    if (sunOn) {
      const a = THREE.MathUtils.degToRad(alt), dirv = V3(0, -Math.sin(a), -Math.cos(a));
      const lipZ = -6.75 - 0.1 + (4.5 / 2 + 1.3) + (t < T0(11) ? 0.25 : ev) * Math.cos(Math.atan2(2.3, 3.55)), lipY = 0.5 + 3.5 - (t < T0(11) ? 0.25 : ev) * Math.sin(Math.atan2(2.3, 3.55));
      const floorY = 0.52, dist = (lipY - floorY) / Math.sin(a), hitZ = lipZ - dist * Math.cos(a);
      const k = t < T0(11) ? prog(t, T0(10) + 0.1, 0.5) : 1;
      const L = 14 + dist; const start = V3(0.3, lipY + Math.sin(a) * 14, lipZ + Math.cos(a) * 14);
      sunDisc.position.set(0.3, lipY + Math.sin(a) * 22, lipZ + Math.cos(a) * 22);
      beam.position.copy(start).addScaledVector(dirv, L / 2 * k); beam.scale.set(1, 1, Math.max(0.01, L * k)); beam.rotation.set(-(Math.PI / 2 - a) + Math.PI / 2, 0, 0);
      beam.rotation.set(-a, 0, 0);
      beamM.opacity = 0.42 * k;
      // floor patch: from the facade line inwards to hitZ (winter) or none inside (summer)
      const z0 = -6.75 + 4.5 / 2 - 0.5, z1 = Math.max(-8.8, hitZ);
      const inside = z0 - z1;
      patch.visible = inside > 0.05 && k > 0.5; patch.scale.y = Math.max(0.01, inside); patch.position.set(0, 0.53, (z0 + z1) / 2);
      patchM.opacity = 0.8 * prog(t, T0(10) + 0.4, 0.6);
    }
    // weather: snow + streaks in S2 (winter wind from the north), dust in the hook
    snow.visible = t >= T0(2) && t < T0(3);
    if (snow.visible) snow.userData.update(t, V3(0, 3, 0), 16, 1.2, [0, -1.0, 7], 0.3, [1, 1, 4]);
    dust.visible = t < T0(1) || (t >= T0(2) && t < T0(3));
    if (dust.visible) dust.userData.update(t, t < T0(1) ? camRef.pos : V3(0, 2, 0), 14, 1, t < T0(1) ? [2.5, 0.3, 0.6] : [0, 0.1, 6], 0.6);
    const streakOn = (t >= T0(2) && t < T0(3)) || (t >= T0(7) && t < T0(8));
    streakM.opacity = streakOn ? 0.9 : 0;
    streaks.forEach(s => { s.m.visible = streakOn; if (!streakOn) return;
      const u = ((t * 0.55 * s.sp + s.ph) % 1);
      if (t < T0(3)) s.m.position.set(s.x * 0.5, 0.9 + s.y * 2.2, lerp(-16, 12, u));        // through the naive house
      else s.m.position.set(s.x, 7.4 + s.y * 2.5 + (Math.abs(lerp(-22, 22, u)) < 9 ? 0.6 : 0), lerp(-26, 26, u));   // over the roofs
    });
    // noise rings in the lane (S7)
    const ringsOn = t >= T0(7) && t < T0(8);
    ringM.opacity = ringsOn ? 0.8 : 0;
    rings.forEach((m, k) => { m.visible = ringsOn; const u = ((t * 0.9 + k / 3) % 1); m.position.set(-3.5, 1.8, 12.2); m.scale.setScalar(0.3 + u * 2.6); });
    // highlights (S8)
    highlights.forEach((m, k) => { const on8 = t >= T0(8) && t < T0(9); m.visible = on8; if (!on8) return; const ph = ((t - T0(8)) * 1.6 - k) ; m.material.opacity = 0.55 * Math.max(0, Math.sin(Math.PI * clamp(ph % 4 / 1.2))) * (ph > 0 ? 1 : 0); });
    compass.visible = t >= T0(9) && t < T0(10);
    arrows.forEach((a, k) => { a.visible = t >= T0(12) && t < T0(13); a.scale.x = Math.max(0.01, prog(t, (wn.east ?? T0(12) + 3.5) - 1.2 + k * 0.08, 0.8, ease.out)); });
    // courtyard life: from S15 (also visible in the final shots and wide views after the build)
    life.visible = t >= T0(15) || (t >= T0(17));
    const lifeK = t < T0(15) ? 0 : 1;
    if (life.visible) {
      fish.forEach(o => { const a = t * 1.3 + o.ph; o.f.position.set(Math.cos(a) * o.r, 0.72, Math.sin(a) * o.r); o.f.rotation.y = -a - Math.PI / 2; });
      kids.forEach((v, i) => { const a = t * 1.1 + i * Math.PI; v.position.set(TREE.x + Math.cos(a) * 2.3, 0, TREE.z + Math.sin(a) * 2.3); v.rotation.y = -a - Math.PI; v.userData.walk(t * 1.4, true); });
      mom.userData.walk(t, false); mom.userData.arms.forEach((a, i) => a.rotation.z = 0.8 + 0.3 * Math.sin(t * 3 + i)); mom.rotation.y = Math.PI / 2 * 0.3;
      birds.forEach(b => { const a = t * 1.4 + b.ph; b.g.position.set(TREE.x + Math.cos(a) * b.r, b.h + 0.4 * Math.sin(t * 3 + b.ph), TREE.z + Math.sin(a) * b.r); b.g.rotation.y = -a - Math.PI / 2 + Math.PI; b.wgs.forEach((w, i) => w.rotation.x = (i ? 1 : -1) * Math.sin(t * 30 + b.ph) * 0.8); });
      fruit.forEach((f, i) => f.position.y += 0.002 * Math.sin(t * 2 + i));
      if (t >= T0(19)) {   // ending: a kid runs along the veranda behind Gus, sparrows flit about
        const v = kids[0], ph = (t - T0(19)) * 0.9, x = -1.2 + 3.6 * (0.5 - 0.5 * Math.cos(ph * Math.PI));
        v.position.set(x, 0, -3.05); v.rotation.y = Math.sin(ph * Math.PI) > 0 ? 0 : Math.PI; v.userData.walk(t * 1.6, true);
        birds.slice(0, 3).forEach((b, i) => { const a = t * 1.8 + i * 2.1; b.g.position.set(1.6 + 1.6 * Math.cos(a), 2.3 + 0.35 * Math.sin(t * 3.3 + i), -3.4 + 0.6 * Math.sin(a)); b.g.rotation.y = -a; });
      }
    }
    // chess (S16): grandpa moves a piece, Gus scatters them, struts
    pieces.forEach((p, i) => {
      const fly = t >= tScatter && t < T0(17) ? t - tScatter - (i % 6) * 0.03 : -1;
      if (fly > 0) { const d = Math.min(fly, 1.6); const y = p.home.y + p.v.y * d - 4.9 * d * d; p.g.position.set(p.home.x + p.v.x * d * 0.6, Math.max(y, fly > 0.3 ? -TBL.y - 0.5 + 0.02 : y) , p.home.z + p.v.z * d * 0.6); if (p.g.position.y < -0.0 + 0.02 - TBL.y) p.g.position.y = 0.02;
        if (y < 0.02) p.g.position.y = 0.02; p.g.rotation.set(p.spin * Math.min(fly, 0.9), 0, p.spin * 0.5 * Math.min(fly, 0.9)); }
      else { p.g.position.copy(p.home); p.g.rotation.set(0, 0, 0);
        if (i === 4 && t >= T0(16) + 1.2 && t < tScatter) { const k = prog(t, T0(16) + 1.6, 0.6); p.g.position.x += 0.18 * k; p.g.position.y += 0.08 * Math.sin(Math.PI * k); } }
    });
    { const reach = t >= T0(16) + 1.2 && t < T0(16) + 2.6 ? Math.sin(Math.PI * prog(t, T0(16) + 1.2, 1.4, ease.linear)) : 0;
      const up = t >= tStrut && t < T0(17) ? prog(t, tStrut, 0.4) : 0;
      grandpa.userData.arms.forEach((a, i) => { a.rotation.z = i === 0 ? 1.1 * reach + 2.6 * up : 2.6 * up; });
      grandpa.userData.head.rotation.z = -0.2 * up; }
    // lane life
    walkers.forEach((o, k) => { const x = ((o.x0 + t * o.v + 60) % 120 + 120) % 120 - 60; o.p.position.set(x, 0, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; o.p.userData.walk(t, true);
      if (t >= T0(3) && t < T0(4) && k < 5) { o.p.position.set(-3 + k * 1.6, 0, 9.6 + (k % 2) * 0.5); o.p.rotation.y = Math.PI / 2 + (k - 2) * 0.15; o.p.userData.walk(t, false); o.p.userData.head.rotation.z = 0.2; }
      else o.p.userData.head.rotation.z = 0; });
    bikes.forEach(o => { const x = ((o.x0 + t * o.v + 60) % 120 + 120) % 120 - 60; o.b.g.position.set(x, 0, o.z); o.b.g.rotation.y = o.v > 0 ? 0 : Math.PI; o.b.wheels.forEach(w => w.rotation.z = -t * Math.abs(o.v) / 0.33); });
    { const x = ((20 - t * 1.2 + 60) % 120 + 120) % 120 - 60; cart.position.set(x, 0, 11.8); cart.rotation.y = Math.PI; cart.userData.v.userData.walk(t, true); }
    vendor.rotation.y = -Math.PI / 2; vendor.userData.arms[0].rotation.z = 2.2 + 0.3 * Math.sin(t * 6);

    // ---------------- Gus ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; gus.scale.setScalar(GSG);
      gus.position.copy(GTBL); gus.rotation.y = Math.PI;      // facing grandpa (west)
      if (t >= tScatter && t < tStrut) { gus.userData.flap(t, true); gus.position.y += 0.12 * Math.abs(Math.sin(t * 8)); }
      else if (t >= tStrut) {
        const u = t - tStrut, sx = Math.sin(u * 2.2);
        gus.position.set(TBL.x + 0.25 * sx, TH + 0.01, TBL.z + 0.05); gus.rotation.y = Math.cos(u * 2.2) > 0 ? 0.35 : Math.PI - 0.35;
        gus.rotation.y = Math.cos(u * 2.2) > 0 ? -0.2 : Math.PI + 0.2;
        head.rotation.z = 0.25 + 0.15 * Math.sin(u * 9); gus.position.y += 0.03 * Math.abs(Math.sin(u * 9)); fold();
        gus.rotation.x = 0; gus.scale.setScalar(GSG * (1 + 0.06 * Math.sin(u * 9)));
      } else { fold(); head.rotation.z = 0.15 * Math.sin(t * 5); head.rotation.y = 0.3 * Math.sin(t * 1.7); }
    } else if (t >= T0(19) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(19), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(-1.0 * (1 - land), 2.0 * (1 - land), 0.4 * (1 - land)));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 1.15;
      head.rotation.y = -0.45 + 0.12 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.5, 0.32, clamp((t - T0(19)) / (END - T0(19))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.0045 * Math.sin(t * 11.3)); cam.rotateX(0.0065 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); camRef.pos.copy(cam.position); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookP = new THREE.CatmullRomCurve3([V3(-22, 7.8, 46), V3(-20, 7.4, 32), V3(-17.5, 7.2, 19), V3(-15.5, 5.6, 13.6), V3(-12.5, 2.2, 11.6), V3(-6, 1.8, 11.4), V3(1, 2.0, 11.8), V3(7, 2.6, 12.4)]);
  dir
    // S0 hook: fast low run down the lane, swinging toward our wall
    .follow(0, (t, u) => { const k = clamp(0.75 * u + 0.25 * ease.out(u)); const p = hookP.getPointAt(k), q = hookP.getPointAt(Math.min(1, k + 0.12));
      const lk = V3(q.x, q.y, q.z).add(V3(0, k < 0.4 ? -3.6 : 0, 0)); if (k > 0.55) lk.lerp(V3(p.x + 9, 2.0, 9.6), clamp((k - 0.55) / 0.2)); return { pos: [p.x, p.y, p.z], look: [lk.x, lk.y, lk.z] }; }, { fov: 70 })
    // S1 rise over the plot as the simple house pops up
    .follow(T0(1), (t, u) => { const a = lerp(1.0, -0.2, u), R = lerp(9.5, 7.2, u); return { pos: [Math.sin(a) * R, lerp(2.6, 4.2, u), Math.cos(a) * R], look: [0, lerp(1.4, 1.9, u), 0] }; }, { fov: 64 })
    // S2 close on the north windows: wind and grit blasting through
    .follow(T0(2), (t, u) => ({ pos: [lerp(-5.5, -4.6, u), lerp(2.3, 2.6, u), lerp(-6.5, -4.2, u)], look: [lerp(-0.5, 0, u), 1.7, lerp(0.2, 0.6, u)] }), { fov: 64 })
    // S3 from behind the gawkers in the lane
    .follow(T0(3), (t, u) => ({ pos: [lerp(-4.5, -1.5, u), lerp(2.0, 2.3, u), lerp(13.4, 12.6, u)], look: [lerp(-0.5, 0.2, u), 1.6, 0] }), { fov: 58 })
    // S4-S5 high orbit: the house turns inside out
    .follow(T0(4), (t, u) => { const k = clamp((t - T0(4)) / (T0(6) - T0(4))), a = lerp(0.55, -0.35, k), R = lerp(20, 16, k); return { pos: [Math.sin(a) * R, lerp(17, 14, k), Math.cos(a) * R], look: [0, 1.2, 0] }; }, { fov: 58 })
    // S6 in the lane, low, tracking along the blank brick back wall
    .follow(T0(6), (t, u) => ({ pos: [lerp(-12, -4, u), lerp(1.3, 2.0, u), 11.8], look: [lerp(-5, 3, u), lerp(2.0, 2.4, u), 8.6] }), { fov: 64 })
    // S7 high from the south-west: wind over the roofs, noise in the lane
    .follow(T0(7), (t, u) => ({ pos: [-10.5, lerp(8.6, 8.0, u), lerp(-15, 15, u)], look: [lerp(-1, 1, u), 1.5, lerp(-5, 7, u)] }), { fov: 66 })
    // S8 top view: which one?
    .follow(T0(8), (t, u) => { const a = lerp(0.3, -0.3, u); return { pos: [Math.sin(a) * 4, lerp(34, 29, u), 4 + Math.cos(a) * 4], look: [0, 0, 0.3] }; }, { fov: 58 })
    // S9 in the courtyard looking north at the hall
    .follow(T0(9), (t, u) => ({ pos: [lerp(3.4, -0.6, u), lerp(1.4, 2.4, u), lerp(5.8, 2.4, u)], look: [0, lerp(2.4, 3.2, u), -6.5] }), { fov: 66 })
    // S10-S11 section from the east: sun angles
    .follow(T0(10), (t, u) => { const k = clamp((t - T0(10)) / (T0(12) - T0(10))), e = ease.inOut(k); const k1 = clamp((t - T0(10)) / (T0(11) - T0(10))), k2 = clamp((t - T0(11)) / (T0(12) - T0(11)));
      if (t < T0(11)) { const e1 = ease.cruise(k1); return { pos: [lerp(12.5, 8.6, e1), lerp(3.6, 2.3, e1), lerp(-4.2, -6.6, e1)], look: [0, lerp(2.0, 1.7, e1), lerp(-5.2, -6.0, e1)] }; }
      const e2 = ease.cruise(k2); return { pos: [lerp(8.6, 12.5, e2), lerp(2.3, 3.8, e2), lerp(-6.6, -2.6, e2)], look: [0, lerp(1.7, 2.6, e2), lerp(-6.0, -4.6, e2)] }; }, { fov: 72 })
    // S12 pull up to the grid of courtyards and lanes
    .follow(T0(12), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(10, 30, e), lerp(16, 85, e), lerp(26, 95, e)], look: [lerp(0, -4, e), 0, lerp(2, -14, e)] }; }, { fov: 58 })
    // S13 in the lane facing the south front: the gate slides to the corner
    .follow(T0(13), (t, u) => ({ pos: [lerp(-4.5, 1.5, u), lerp(1.9, 2.4, u), 13.4], look: [lerp(0, 5, u), 1.8, 8.0] }), { fov: 66 })
    // S14 over a passer-by's shoulder, through the gate: the screen wall rises
    .follow(T0(14), (t, u) => ({ pos: [lerp(8.6, 6.4, u), lerp(2.0, 1.7, u), lerp(13.8, 11.4, u)], look: [6.1, 1.6, 4.5] }), { fov: 60 })
    // S15 courtyard life: low orbit around the tree
    .follow(T0(15), (t, u) => { const a = lerp(1.0, -0.2, u), R = lerp(5.4, 4.6, u); return { pos: [TREE.x + 1.6 + Math.sin(a) * R, lerp(1.7, 2.4, u), TREE.z + Math.cos(a) * R * 0.9], look: [TREE.x + 1.6, lerp(1.6, 2.2, u), TREE.z] }; }, { fov: 64 })
    // S16 Gus vs grandpa: close on the chess table
    .follow(T0(16), (t, u) => ({ pos: [lerp(TBL.x + 1.9, TBL.x + 1.3, u), lerp(1.55, 1.4, u), lerp(TBL.z + 1.4, TBL.z + 1.15, u)], look: [TBL.x - 0.2, TH + 0.2, TBL.z] }), { fov: 56 })
    // S17-S18 golden sweep: over the rooftops of the quarter down to our house
    .follow(T0(17), (t, u) => { const k = clamp((t - T0(17)) / (T0(19) - T0(17))), e = ease.inOut(k);
      const a = lerp(-0.9, 0.55, e), R = lerp(70, 22, e);
      return { pos: [Math.sin(a) * R, lerp(48, 14, e), Math.cos(a) * R], look: [lerp(-10, 0, e), lerp(0, 1.5, e), lerp(-10, -0.5, e)] }; }, { fov: 58 })
    // S19 Gus in the courtyard, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(5.4, 5.0, clamp((t - T0(19)) / (END - T0(19)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.2 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.2 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.baking, wn.icy, wn.noisy, wn.grit, wn.look, wn.inside4, wn.four, wn.plain, wn.noise, wn.which, wn.main, wn.n27, wn.n70, wn.eaves, wn.east, wn.southeast, wn.screen, wn.courtyard15, tScatter, tStrut + 0.2, wn.n700, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tPop + 0.3, type: 'thud' }, { t: tSplit + 1.3, type: 'thud' }, { t: tWalls + 0.7, type: 'thud' }, { t: tGrow + 0.5, type: 'ding' },
    { t: tSlide + 1.5, type: 'thud' }, { t: tScreen + 0.6, type: 'thud' }, { t: tScatter, type: 'pop' }, { t: tStrut + 0.2, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

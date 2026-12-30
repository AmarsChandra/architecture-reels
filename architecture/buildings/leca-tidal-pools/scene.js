// Leça Tidal Pools (Piscina das Marés), Leça da Palmeira near Porto: a sea-water pool on a wild Atlantic shore.
// Naive concrete box battered by waves, granite rocks as the walls, a few low concrete walls to close the gaps,
// adult and kids' pools filled with sea water, changing rooms tucked below the seaside road, the ramp and dim
// changing rooms that hide the sea until the last door, Gus's seashell that only plays traffic, 1966 / 2011.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, concreteTex, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, seaTex, timberTex, rockGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, box: 1, smash: 2, twist: 3, walls: 4, pools: 5, fill: 6, block: 7, tuck: 8, road: 9, ramp: 10, rooms: 11, out: 12, gag1: 13, gag2: 14, finale: 15, monument: 16, reveal: 17, follow: 18 };

  // ---------------- constants ----------------
  const SHELF = 0.8;                  // rocky shore shelf top (sea level = 0)
  const RY = 5;                       // road / promenade level
  const ZW = 20.7;                    // front face of the promenade (retaining wall)
  const FL = 2.0, CE = 4.4, ROOF = 4.6; // changing rooms: floor, ceiling, roof top (below the road)
  const BX0 = -10.3, BX1 = 28.3, BZ0 = 8, BZ1 = ZW; // changing-room block footprint
  const TER = { x0: -14, x1: 32, z0: 2, z1: 8, y: 2 };  // terrace in front of the changing rooms
  const WL = 0.72;                     // pool water level when full
  const occB = [];                    // camera no-go boxes [x0,y0,z0,x1,y1,z1,tFrom,tTo]

  // ---------------- materials ----------------
  const sTex = seaTex(3); sTex.repeat.set(220, 220);
  const seaMat = new THREE.MeshStandardMaterial({ map: sTex, color: 0xa9c4c4, roughness: 0.85, metalness: 0 });
  const conTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(4); g.fillStyle = 'rgb(196,194,190)'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '70,70,70'},${0.08 + r() * 0.1})`; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(60,60,60,0.28)'; g.fillRect(0, y, w, 2); } for (let n = 0; n < 1400; n++) { g.fillStyle = r() > 0.5 ? 'rgba(80,80,80,0.14)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); } });
  const conMat = new THREE.MeshStandardMaterial({ map: conTex, color: 0xd2cdc4, roughness: 0.92 });
  const conDark = new THREE.MeshStandardMaterial({ map: concreteTex(8, 170), color: 0xa8a39a, roughness: 0.95 });
  const tTex = timberTex(5); tTex.repeat.set(1, 1);
  const timberMat = new THREE.MeshStandardMaterial({ map: tTex, color: 0xb9a48e, roughness: 0.85 });
  const tTexIn = timberTex(9, [110, 78, 52]);
  const timberIn = new THREE.MeshStandardMaterial({ map: tTexIn, color: 0xc8b49c, roughness: 0.85 });
  const shelfTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(41); g.fillStyle = '#b8ab92'; g.fillRect(0, 0, w, h); for (let n = 0; n < 900; n++) { const v = r(); g.fillStyle = v > 0.5 ? 'rgba(90,82,70,0.16)' : 'rgba(240,232,214,0.18)'; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 7, 0, 7); g.fill(); } });
  shelfTex.repeat.set(60, 4);
  const shelfMat = new THREE.MeshStandardMaterial({ map: shelfTex, roughness: 1 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xcdbb98, roughness: 1 });
  const rockMat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
  const poolTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(12); g.fillStyle = '#5fb1bd'; g.fillRect(0, 0, w, h); for (let n = 0; n < 120; n++) { const x = r() * w, y = r() * h; g.strokeStyle = `rgba(225,250,250,${0.18 + r() * 0.18})`; g.lineWidth = 2; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, 8 + r() * 14, 3 + r() * 5, r() * 3, 0, 6.3); g.stroke(); } } });
  poolTex.repeat.set(0.12, 0.12);
  const poolMat = new THREE.MeshStandardMaterial({ map: poolTex, color: 0xd8f0f0, roughness: 0.7, metalness: 0, transparent: true, opacity: 0.92 });
  const basinMat = new THREE.MeshStandardMaterial({ color: 0xc9b48e, roughness: 1 });

  // ---------------- sea, shore shelf, land ----------------
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), seaMat); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  meshBox(scene, new THREE.BoxGeometry(900, SHELF + 2, ZW + 3), shelfMat, [0, (SHELF - 2) / 2, (ZW - 3) / 2], false);
  // sandy beach to the north and south (slopes into the sea)
  for (const sx of [-1, 1]) { const m = meshBox(scene, new THREE.BoxGeometry(360, 2, 40), sandMat, [sx * 270, -0.55, -14], false); m.rotation.x = 0.05; }
  // land: promenade + road + town at road level
  meshBox(scene, uvBox(900, RY + 2, 700, 3, 3), conDark, [0, (RY - 2) / 2, ZW + 350], false);
  occB.push([-3000, -50, ZW, 3000, RY + 0.3, 4000, 0, 1e9]);
  const paveTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(77); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 200 + r() * 22; g.fillStyle = `rgb(${v},${v - 5},${v - 12})`; g.fillRect(x, y, 32, 32); g.fillStyle = 'rgba(90,85,80,0.3)'; g.fillRect(x, y, 32, 2); g.fillRect(x, y, 2, 32); } });
  paveTex.repeat.set(300, 3);
  meshBox(scene, new THREE.BoxGeometry(900, 0.1, 7.3), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 }), [0, RY + 0.05, ZW + 3.65], false);
  const asTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(19); g.fillStyle = '#5d6166'; g.fillRect(0, 0, w, h); for (let n = 0; n < 700; n++) { g.fillStyle = r() > 0.5 ? 'rgba(30,32,36,0.35)' : 'rgba(150,152,156,0.3)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } g.fillStyle = 'rgba(30,30,34,0.35)'; g.fillRect(0, 60, w, 6); });
  asTex.repeat.set(120, 2);
  meshBox(scene, new THREE.BoxGeometry(900, 0.06, 12), new THREE.MeshStandardMaterial({ map: asTex, roughness: 0.95 }), [0, RY + 0.03, 34], false);
  for (let x = -440; x < 440; x += 8) kit.box(scene, [3.2, 0.08, 0.22], 0xf2efe6, [x, RY + 0.02, 34]);
  kit.box(scene, [900, 0.1, 5], 0xcfc8ba, [0, RY, 42.5]);
  // promenade parapet (gap for the ramp entrance)
  for (const [a, b] of [[-440, -58], [-50, 440]]) kit.box(scene, [b - a, 0.9, 0.5], null, [(a + b) / 2, RY, ZW + 0.25], { material: conMat });
  occB.push([-3000, -5, ZW - 0.1, -58, RY + 1.2, ZW + 0.7, 0, 1e9], [-50, -5, ZW - 0.1, 3000, RY + 1.2, ZW + 0.7, 0, 1e9]);
  // lamps on the promenade
  const lampX = []; for (let x = -200; x <= 200; x += 24) lampX.push(x);
  instBoxes(scene, kit.mat(0x4a4e54), lampX.map(x => ({ p: [x, RY + 2.2, ZW + 5.8], s: [0.16, 4.4, 0.16] })));
  instBoxes(scene, kit.mat(0x4a4e54), lampX.map(x => ({ p: [x, RY + 4.4, ZW + 5.4], s: [0.3, 0.14, 1.0] })), false);
  lampX.forEach(x => occB.push([x - 0.6, -5, ZW + 4.6, x + 0.6, RY + 5, ZW + 6.6, 0, 1e9]));

  // ---------------- town behind the road (low-rise, white and pastel) ----------------
  const houses = [], rH = rng(23);
  for (let x = -420; x < 420; x += 13) for (let z = 50; z < 330; z += 15) {
    if (rH() > 0.8) continue;
    const near = z < 70;
    const h = (near ? 9 : 6) + Math.pow(rH(), 1.8) * (near ? 14 : 22), w = 9 + rH() * 3, d = 10 + rH() * 3;
    houses.push({ x: x + rH() * 2, z: z + rH() * 2, w, d, h });
  }
  const houseCols = [0xeee8dc, 0xe6dccb, 0xf2efe8, 0xdfe3e4, 0xe9d9c4, 0xd9dccf];
  const houseTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 20) { g.fillStyle = 'rgba(50,60,70,0.28)'; g.fillRect(x, y, 10, 9); } });
  houseTex.repeat.set(1, 1);
  instBoxes(scene, new THREE.MeshStandardMaterial({ map: houseTex, roughness: 0.85 }), houses.map((o, i) => ({ p: [o.x, RY + o.h / 2, o.z], s: [o.w, o.h, o.d], c: houseCols[i % 6] })));
  instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 0.9 }), houses.filter((o, i) => i % 3 === 0).map(o => ({ p: [o.x, RY + o.h + 0.6, o.z], s: [o.w * 0.9, 1.2, o.d * 0.9], c: 0xb5654a })), false);
  houses.forEach(o => occB.push([o.x - o.w / 2 - 1, -5, o.z - o.d / 2 - 1, o.x + o.w / 2 + 1, RY + o.h + 2, o.z + o.d / 2 + 1, 0, 1e9]));
  // palms / trees along the far sidewalk
  const treeList = []; const rT = rng(17);
  for (let x = -400; x < 400; x += 14) treeList.push({ x: x + rT() * 3, z: 44 + rT(), h: 6 + rT() * 3 });
  {
    const trM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 5).translate(0, 0.5, 0), kit.mat(0x6b4f36), treeList.length);
    const crM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treeList.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    treeList.forEach((o, i) => {
      d.position.set(o.x, RY, o.z); d.rotation.set(0, 0, 0); d.scale.set(1, o.h * 0.6, 1); d.updateMatrix(); trM.setMatrixAt(i, d.matrix);
      d.position.set(o.x, RY + o.h * 0.7, o.z); d.rotation.set(0, i, 0); d.scale.set(o.h * 0.3, o.h * 0.25, o.h * 0.3); d.updateMatrix(); crM.setMatrixAt(i, d.matrix);
      crM.setColorAt(i, c.set([0x5f9a4a, 0x6faa55, 0x528c42][i % 3]));
    });
    [trM, crM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });
  }

  // ---------------- cars, a bus, promenade walkers ----------------
  const cars = [];
  for (let n = 0; n < 22; n++) { const w = n % 2 === 0; const c = kit.car(scene, [0, RY, w ? 31 : 37], style.PALETTE.cars[n % 7], w ? 0 : Math.PI); cars.push({ c, w, x0: n * 41 + (n % 3) * 9, v: 15 + (n % 4) * 2 }); }
  const bus = new THREE.Group(); scene.add(bus);
  kit.box(bus, [11, 2.6, 2.5], 0xe8e4da, [0, 0.4, 0]); kit.box(bus, [10.6, 0.9, 2.55], 0x2d3a46, [0, 1.7, 0]); kit.box(bus, [11.02, 0.35, 2.52], 0x3f8fc0, [0, 0.6, 0]);
  for (const dx of [-3.6, 3.6]) for (const dz of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); bus.add(w); }
  const busX = t => -300 + ((t * 10 + 80) % 600);
  const carX = (o, t) => -420 + ((((o.x0 + (o.w ? 1 : -1) * o.v * t) % 840) + 840) % 840);
  const walkers = []; const rW = rng(44);
  for (let n = 0; n < 46; n++) { const p = kit.person(scene, [0, RY + 0.1, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); walkers.push({ p, d: n % 2 ? 1 : -1, z: ZW + 2.2 + rW() * 4.4, x0: rW() * 400, v: 1.0 + rW() * 0.5, ph: rW() * 6 }); }

  // ---------------- pools: basins, rock rings, low walls ----------------
  const mkPoly = (cx, cz, rx, rz, n, seed) => { const r = rng(seed), pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - 0.5) * 0.16; pts.push([cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]); } return pts; };
  const pools = [
    { name: 'adult', pts: mkPoly(4, -14, 19, 9.5, 26, 5), walls: [[0.04, 0.13], [0.3, 0.37], [0.47, 0.53], [0.66, 0.72], [0.86, 0.94]] },
    { name: 'kids', pts: mkPoly(38, -9.5, 6.5, 4.5, 16, 9), walls: [[0.08, 0.2], [0.55, 0.68]] },
  ];
  const rocks = [];   // {x,y,z,sx,sy,sz,ry,c}
  const rockCols = [0x77716a, 0x857d72, 0x6c6862, 0x8a8378, 0x7d776e];
  const poolWalls = [];
  const rP = rng(61);
  pools.forEach((P, pi) => {
    const pts = P.pts, n = pts.length, cum = [0];
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = cum[n];
    const at = s => { s = ((s % 1) + 1) % 1 * L; let i = 0; while (cum[i + 1] < s) i++; const a = pts[i], b = pts[(i + 1) % n], k = (s - cum[i]) / (cum[i + 1] - cum[i]); return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), dx: b[0] - a[0], dz: b[1] - a[1] }; };
    const inWall = s => P.walls.some(([a, b]) => s > a - 0.01 && s < b + 0.01);
    const cx = pts.reduce((s, p) => s + p[0], 0) / n, cz = pts.reduce((s, p) => s + p[1], 0) / n;
    // basin floor + water
    const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
    const floor = new THREE.Mesh(new THREE.ShapeGeometry(shape), basinMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.15; floor.receiveShadow = true; scene.add(floor);
    const water = new THREE.Mesh(new THREE.ShapeGeometry(shape), poolMat); water.rotation.x = -Math.PI / 2; water.position.y = 0.2; water.receiveShadow = true; scene.add(water);
    P.water = water;
    // rocks along the perimeter (skip the wall gaps)
    const step = (pi === 0 ? 2.1 : 1.7) / L;
    for (let s = 0; s < 1; s += step * (0.8 + rP() * 0.4)) {
      if (inWall(s)) continue;
      const q = at(s), nl = Math.hypot(q.dx, q.dz), ox = q.dz / nl, oz = -q.dx / nl;   // outward normal (sign fixed below)
      const sg = ((q.x - cx) * ox + (q.z - cz) * oz) > 0 ? 1 : -1;
      const off = 0.9 + rP() * 0.4, sc = (pi === 0 ? 1.2 : 1.0) + rP() * 0.6;
      rocks.push({ x: q.x + ox * sg * off, y: 0.3 + rP() * 0.2, z: q.z + oz * sg * off, sx: sc * (1 + rP() * 0.4), sy: 1.1 + rP() * 0.6, sz: sc, ry: rP() * 6, c: rockCols[rocks.length % 5] });
    }
    // low concrete walls closing the gaps
    for (const [a, b] of P.walls) {
      const N = Math.max(1, Math.round((b - a) * L / 2.0));
      for (let k = 0; k < N; k++) {
        const s0 = a + (b - a) * k / N, s1 = a + (b - a) * (k + 1) / N, A = at(s0), B = at(s1);
        const len = Math.hypot(B.x - A.x, B.z - A.z) + 0.5;
        const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1, 0.7).translate(0, 0.5, 0), conMat); m.castShadow = true; m.receiveShadow = true;
        m.position.set((A.x + B.x) / 2, 0, (A.z + B.z) / 2); m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); scene.add(m);
        poolWalls.push({ m, A, B, k: poolWalls.length, h: 1.95 });
      }
    }
  });
  // offshore reef rocks + shore rocks (avoid the pools and the hook path corridor)
  const rR = rng(88);
  const nearPool = (x, z) => Math.hypot((x - 4) / 23, (z + 14) / 13) < 1 || Math.hypot((x - 38) / 10, (z + 9.5) / 8) < 1;
  for (let n = 0; n < 340; n++) {
    const x = -260 + rR() * 520, z = -6 - Math.pow(rR(), 1.4) * 150;
    if (nearPool(x, z)) continue;
    const sc = 1.2 + rR() * (z < -60 ? 3.5 : 2.6);
    rocks.push({ x, y: -0.4 + rR() * 0.4, z, sx: sc * (1 + rR() * 0.5), sy: 0.8 + rR() * 1.8, sz: sc, ry: rR() * 6, c: rockCols[n % 5] });
  }
  // reef rocks lining the hook flight path (close parallax)
  {
    const hp = [[-104, -205], [-74, -150], [-56, -118], [-40, -92], [-24, -66], [-10, -46]];
    for (let i = 0; i < hp.length - 1; i++) for (let k = 0; k < 9; k++) {
      const f = (k + rR()) / 9, x = lerp(hp[i][0], hp[i + 1][0], f), z = lerp(hp[i][1], hp[i + 1][1], f), sd = (k + i) % 2 ? 1 : -1;
      const sc = 1.0 + rR() * 1.4, off = 3.2 + sc * 1.4 + rR() * 3;
      rocks.push({ x: x + sd * off * 0.85, y: -0.3, z: z - sd * off * 0.5, sx: sc * 1.3, sy: 1.0 + rR() * 1.4, sz: sc, ry: rR() * 6, c: rockCols[k % 5] });
    }
  }
  // dense rocky strip along the shore west of the pools (the hook flies low over it)
  for (let n = 0; n < 420; n++) {
    const x = -230 + rR() * 205, z = -24 - rR() * 40, sc = 0.9 + rR() * 1.8;
    rocks.push({ x, y: -0.5 + rR() * 0.3, z, sx: sc * (1 + rR() * 0.5), sy: 0.6 + rR() * 1.0, sz: sc, ry: rR() * 6, c: rockCols[n % 5] });
  }
  // rocks on the shelf away from the buildings
  for (let n = 0; n < 60; n++) {
    const x = -200 + rR() * 400, z = -3 + rR() * 7;
    if (x > -20 && x < 54) continue;
    const sc = 1 + rR() * 1.6;
    rocks.push({ x, y: SHELF - 0.2, z, sx: sc * 1.3, sy: 0.6 + rR() * 0.8, sz: sc, ry: rR() * 6, c: rockCols[n % 5] });
  }
  // Gus's two perches: gag rock (by the promenade wall, east of the changing rooms) and the final rock by the adult pool
  const GR = { x: 44, z: 16.5, top: 2.6 }, GF = { x: 6, z: -1.6, top: 2.0 };
  const flatRock = (o, rad) => {
    const g = new THREE.CylinderGeometry(rad * 0.92, rad, o.top - SHELF + 0.3, 8, 1); const p = g.attributes.position; const r = rng(Math.round(o.x * 7));
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.12 * Math.sin(a * 3 + o.x) + 0.05 * Math.sin(a * 7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); void r;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x7f786f, roughness: 0.95, flatShading: true })); m.position.set(o.x, (o.top + SHELF - 0.3) / 2, o.z); m.castShadow = m.receiveShadow = true; scene.add(m);
    occB.push([o.x - rad * 1.1, -5, o.z - rad * 1.1, o.x + rad * 1.1, o.top + 0.1, o.z + rad * 1.1, 0, 1e9]);
  };
  flatRock(GR, 1.5); flatRock(GF, 1.3);
  // drop rocks that would bury the perches
  for (let i = rocks.length - 1; i >= 0; i--) { const o = rocks[i]; if (Math.hypot(o.x - GF.x, o.z - GF.z) < 2.6 + o.sx || Math.hypot(o.x - GR.x, o.z - GR.z) < 2.0 + o.sx) rocks.splice(i, 1); }
  {
    const geo = rockGeo(THREE, 1, 0.18, 3), im = new THREE.InstancedMesh(geo, rockMat, rocks.length), d = new THREE.Object3D(), c = new THREE.Color();
    rocks.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.ry, 0); d.scale.set(o.sx, o.sy, o.sz); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(o.c)); });
    im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }

  // ---------------- naive concrete box ----------------
  const NB = { x0: -24, x1: 28, z0: -31, z1: 1, h: 9 };
  const naive = meshBox(scene, uvBox(NB.x1 - NB.x0, NB.h, NB.z1 - NB.z0, 6, 3).translate(0, NB.h / 2, 0), conMat, [(NB.x0 + NB.x1) / 2, 0, (NB.z0 + NB.z1) / 2]);
  naive.visible = false;
  // naive tall changing block (S7) that then slides back under the road
  const blk = meshBox(scene, uvBox(1, 1, 1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6e0d4'; g.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 40) for (let x = 8; x < w; x += 22) { g.fillStyle = 'rgba(60,70,80,0.45)'; g.fillRect(x, y, 12, 18); } g.fillStyle = 'rgba(90,80,70,0.3)'; for (let y = 0; y < h; y += 40) g.fillRect(0, y, w, 3); }) }), [0, 0, 0]);
  blk.visible = false;
  const BLK_A = { x0: -4, x1: 24, z0: 0, z1: 9, y0: SHELF, y1: 11.5 }, BLK_B = { x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y0: SHELF, y1: ROOF };

  // ---------------- changing rooms under the road + ramp + terrace ----------------
  const bld = new THREE.Group(); scene.add(bld); bld.visible = false;
  meshBox(bld, uvBox(BX1 - BX0, FL - SHELF, BZ1 - BZ0), conMat, [(BX0 + BX1) / 2, (FL + SHELF) / 2, (BZ0 + BZ1) / 2]);
  meshBox(bld, uvBox(BX1 - BX0 + 0.6, ROOF - CE, BZ1 - BZ0 + 1.3, 6, 3), conDark, [(BX0 + BX1) / 2, (CE + ROOF) / 2, (BZ0 + BZ1) / 2 - 0.65]);
  const ftx = timberTex(11); ftx.repeat.set(10, 1);
  const facadeMat = new THREE.MeshStandardMaterial({ map: ftx, color: 0xa08a74, roughness: 0.85 });
  const wallBox = (mat, x0, x1, z0, z1, y0 = FL, y1 = CE) => meshBox(bld, uvBox(x1 - x0, y1 - y0, z1 - z0, 2.4, 2.4), mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  // corridor through the changing rooms (centreline) and its walls
  const CH = 1.2, CP = [[-10.6, 19.5], [6, 19.5], [6, 13.5], [22, 13.5], [22, 7.7]];
  const segN = i => { const a = CP[i], b = CP[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  for (const sd of [1, -1]) {
    const off = CP.map((p, i) => { const n = i === 0 ? segN(0) : i === CP.length - 1 ? segN(i - 1) : [segN(i - 1)[0] + segN(i)[0], segN(i - 1)[1] + segN(i)[1]]; return [p[0] + sd * CH * n[0], p[1] + sd * CH * n[1]]; });
    for (let i = 0; i < off.length - 1; i++) {
      const A = off[i], B = off[i + 1], n = segN(i), cxp = (A[0] + B[0]) / 2 + sd * 0.15 * n[0], czp = (A[1] + B[1]) / 2 + sd * 0.15 * n[1];
      const horiz = Math.abs(B[0] - A[0]) > Math.abs(B[1] - A[1]), len = Math.abs(horiz ? B[0] - A[0] : B[1] - A[1]) + 0.3;
      if (horiz) wallBox(timberIn, cxp - len / 2, cxp + len / 2, czp - 0.15, czp + 0.15); else wallBox(timberIn, cxp - 0.15, cxp + 0.15, czp - len / 2, czp + len / 2);
    }
  }
  // outer shell: west wall (door at the corridor), seaward timber facade (door at the exit), east wall
  wallBox(conMat, BX0, BX0 + 0.3, BZ0, 18.3);
  wallBox(facadeMat, BX0, 20.8, BZ0, BZ0 + 0.3); wallBox(facadeMat, 23.2, BX1, BZ0, BZ0 + 0.3);
  wallBox(conMat, BX1 - 0.3, BX1, BZ0, BZ1);
  wallBox(conMat, 20.8, 23.2, BZ0, BZ0 + 0.3, CE - 0.35, CE);   // door lintel
  // slit windows (dark) on the facade
  for (let x = -8; x < 19; x += 4.5) kit.box(bld, [2.6, 0.32, 0.06], 0x1d2226, [x, 3.7, BZ0 - 0.03]);
  // ceiling strip lights along the corridor + lockers/benches
  const lightMat = kit.mat(0xfff1d0, { emissive: 0xffe2a8, emissiveIntensity: 0.9 });
  for (let i = 0; i < CP.length - 1; i++) { const A = CP[i], B = CP[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let s = 1.5; s < l - 0.5; s += 3) { const k = s / l; kit.box(bld, [0.5, 0.05, 0.5], null, [lerp(A[0], B[0], k), CE - 0.06, lerp(A[1], B[1], k)], { material: lightMat }); } }
  const lockerMat = kit.mat(0x5d4a3a);
  for (let x = -8; x < 4; x += 1.1) kit.box(bld, [0.95, 1.9, 0.12], null, [x, FL, 20.48], { material: lockerMat });
  for (let x = 9; x < 20; x += 1.1) kit.box(bld, [0.95, 1.9, 0.12], null, [x, FL, 14.62], { material: lockerMat });
  // ramp from the promenade down to the changing-room door
  const RX0 = -50, RX1 = -10.3, RZ0 = 18.3, RZ1 = ZW;
  const rampY = x => lerp(RY, FL, clamp((x - RX0) / (RX1 - RX0)));
  {
    const len = Math.hypot(RX1 - RX0, RY - FL), m = meshBox(bld, uvBox(len, 0.4, RZ1 - RZ0, 2, 2), conMat, [(RX0 + RX1) / 2, (RY + FL) / 2 - 0.2, (RZ0 + RZ1) / 2]);
    m.rotation.z = -Math.atan2(RY - FL, RX1 - RX0);
  }
  meshBox(bld, uvBox(8, RY - SHELF, RZ1 - RZ0), conMat, [RX0 - 4, (RY + SHELF) / 2, (RZ0 + RZ1) / 2]);          // top landing
  meshBox(bld, uvBox(RX1 - RX0 + 8.6, 6.4 - SHELF, 0.6, 2.4, 2.4), conMat, [(RX0 - 8.6 + RX1) / 2, (6.4 + SHELF) / 2, 18.0]);   // seaward ramp wall hides the sea
  meshBox(bld, uvBox(0.6, 6.4 - SHELF, 3.0), conMat, [RX0 - 8.3, (6.4 + SHELF) / 2, 19.2]);
  // terrace + steps down to the pools
  meshBox(bld, uvBox(TER.x1 - TER.x0, TER.y - SHELF, TER.z1 - TER.z0, 3, 3), conMat, [(TER.x0 + TER.x1) / 2, (TER.y + SHELF) / 2, (TER.z0 + TER.z1) / 2]);
  for (let k = 0; k < 3; k++) meshBox(bld, new THREE.BoxGeometry(10, (TER.y - SHELF) * (k + 1) / 4, 0.7), conMat, [16, SHELF + (TER.y - SHELF) * (k + 1) / 8, TER.z0 - 0.35 - (2 - k) * 0.7]);
  // people on the terraces and around the pools (appear once the pools are built)
  const bathers = new THREE.Group(); scene.add(bathers); bathers.visible = false;
  const bCols = [0xd9a05a, 0x6f8fb0, 0xc96a5a, 0x5f9a74, 0x9a6fb0, 0xe8d7b0];
  const bathPeople = [];
  [[-6, TER.y, 4], [0, TER.y, 6], [12, TER.y, 3.5], [27, TER.y, 5], [30, TER.y, 3], [-12, TER.y, 3]].forEach(([x, y, z], i) => { const p = kit.person(bathers, [x, y, z]); p.children[0].material = kit.mat(bCols[i % 6]); bathPeople.push({ p, ph: i, sw: false }); });
  [[-4, -12], [10, -17], [16, -11], [-9, -15], [38, -9]].forEach(([x, z], i) => { const p = kit.person(bathers, [x, WL - 1.05, z]); p.children[0].material = kit.mat(bCols[(i + 2) % 6]); bathPeople.push({ p, ph: i * 1.7, sw: true, x, z }); });

  // ---------------- waves (calm-ish) + spray ----------------
  const waveMat = new THREE.MeshBasicMaterial({ color: 0xe6f0f0, transparent: true, opacity: 0.38, depthWrite: false });
  const NW = 110, waveIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), waveMat, NW); waveIM.frustumCulled = false; scene.add(waveIM);
  const rWv = rng(71), waves = []; for (let n = 0; n < NW; n++) waves.push({ x: -300 + rWv() * 600, L: 14 + rWv() * 30, ph: rWv(), v: 0.8 + rWv() * 0.4 });
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const NS = 220, sprayIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xf4f8f8, transparent: true, opacity: 0.8, depthWrite: false }), NS); sprayIM.frustumCulled = false; scene.add(sprayIM);
  const rSp = rng(33), spray = []; for (let n = 0; n < NS; n++) spray.push({ r1: rSp(), r2: rSp(), r3: rSp(), ph: rSp() });

  // ---------------- Gus + the seashell ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const shell = new THREE.Group(); scene.add(shell); shell.visible = false; shell.scale.setScalar(0.8);
  {
    const shTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f3d9c6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,120,96,0.55)'; for (let y = 0; y < h; y += 10) g.fillRect(0, y, w, 4); });
    const shM = new THREE.MeshStandardMaterial({ map: shTex, roughness: 0.6 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 9), shM); cone.rotation.x = Math.PI / 2; cone.position.z = 0.27; cone.castShadow = true; shell.add(cone);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 8, 16), kit.mat(0xf6c9b8)); shell.add(lip);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), kit.mat(0xd98f86)); inner.position.z = 0.01; inner.rotation.y = Math.PI; shell.add(inner);
  }

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    atlantic: wAt(/^atlantic/i, 0, 2.6), ruin: wAt(/^ruin/i, 0, T1(0) - 0.6),
    box: wAt(/^box/i, 1, T0(1) + 2.2), pour: wAt(/^pour/i, 1, T0(1) + 1.4),
    ugly: wAt(/^ugly/i, 2, T0(2) + 1.0), pounds: wAt(/^pound/i, 2, T1(2) - 1.4),
    walls3: wAt(/^walls/i, 3, T0(3) + 2.0), granite: wAt(/^granite/i, 3, T1(3) - 1.0),
    rocks4: wAt(/^rocks/i, 4, T0(4) + 0.6), low: wAt(/^low/i, 4, T0(4) + 2.8),
    adults: wAt(/^adult/i, 5, T0(5) + 1.6), kids: wAt(/^kids/i, 5, T0(5) + 2.8),
    sea6: wAt(/^sea/i, 6, T0(6) + 0.6), tides: wAt(/^tide/i, 6, T0(6) + 1.8), pumps: wAt(/^pump/i, 6, T1(6) - 1.0),
    rooms7: wAt(/^rooms/i, 7, T0(7) + 1.6), spoils: wAt(/^spoil/i, 7, T1(7) - 1.4),
    tuck: wAt(/^tuck/i, 8, T0(8) + 0.6), under: wAt(/^under/i, 8, T0(8) + 1.4), timber: wAt(/^timber/i, 8, T1(8) - 1.2),
    barely: wAt(/^barely/i, 9, T0(9) + 1.2), ocean9: wAt(/^ocean/i, 9, T1(9) - 0.5),
    ramp: wAt(/^ramp/i, 10, T0(10) + 2.4), hides: wAt(/^hide/i, 10, T1(10) - 1.0),
    dim: wAt(/^dim/i, 11, T0(11) + 0.6), still: wAt(/^still/i, 11, T1(11) - 1.0),
    door: wAt(/^door/i, 12, T0(12) + 1.4), there: wAt(/^there/i, 12, T0(12) + 1.9), bright: wAt(/^bright/i, 12, T0(12) + 2.6),
    shell: wAt(/^seashell/i, 13, T0(13) + 1.6), holds: wAt(/^holds/i, 13, T0(13) + 2.6), hear: wAt(/^hear/i, 13, T1(13) - 1.0),
    listens: wAt(/^listen/i, 14, T0(14) + 0.3), traffic: wAt(/^traffic/i, 14, T0(14) + 2.0),
    n1966: wAt(/1966|^nineteen/i, 15, T0(15) + 2.0), modern: wAt(/^modern/i, 15, T1(15) - 1.0),
    n2011: wAt(/2011|^two/i, 16, T0(16) + 0.3), monument: wAt(/^monument/i, 16, T1(16) - 0.7),
  };
  Hh(lbl('WILD ATLANTIC BEACH', BLU), wn.atlantic - 0.2, T0(1), 0, YA, 0.1);
  Hh(lbl("DON'T RUIN IT", WRM), wn.ruin - 0.2, T0(1), 0, YB, 0.1);
  Hh(lbl('BIG BOX?', WRM), wn.box - 0.2, T0(2), 0, YA, 0.13);
  Hh(lbl('UGLY', ORG), wn.ugly - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('BATTERED', ORG), wn.pounds - 0.1, T0(3), 0, YB, 0.12);
  Hh(lbl('GRANITE WALLS', YEL), wn.granite - 0.2, T0(4), 0, YA, 0.11);
  Hh(lbl('ROCKS DO THE WORK', WRM), wn.rocks4 - 0.1, T0(5), 0, YA, 0.1);
  Hh(lbl('+ LOW WALLS', YEL), wn.low - 0.1, T0(5), 0, YB, 0.11);
  Hh(lbl('ADULTS', YEL), wn.adults - 0.1, T0(6), 0, YA, 0.12);
  Hh(lbl('KIDS', GRN), wn.kids - 0.1, T0(6), 0, YB, 0.12);
  Hh(lbl('SEA WATER', BLU), wn.sea6 - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('TIDES + PUMPS', WRM), wn.tides - 0.1, T0(7), 0, YB, 0.1);
  Hh(lbl('CHANGING ROOMS', WRM), wn.rooms7 - 0.2, T0(8), 0, YA, 0.1);
  Hh(lbl('VIEW BLOCKED', ORG), wn.spoils - 0.2, T0(8), 0, YB, 0.11);
  Hh(lbl('BELOW THE ROAD', YEL), wn.under - 0.1, T0(9), 0, YA, 0.11);
  Hh(lbl('TIMBER + CONCRETE', WRM), wn.timber - 0.2, T0(9), 0, YB, 0.09);
  Hh(lbl('JUST OCEAN', BLU), wn.ocean9 - 0.3, T0(10), 0, YA, 0.12);
  Hh(lbl('SEA: HIDDEN', WRM), wn.hides - 0.2, T0(11), 0, YA, 0.11);
  Hh(lbl('STILL NO SEA', WRM), wn.still - 0.2, T0(12), 0, YA, 0.11);
  Hh(lbl('THERE IT IS!', YEL), wn.there - 0.1, T0(13), 0, YA, 0.12);
  Hh(lbl('BEEP BEEP', ORG), wn.traffic - 0.3, T0(15), 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Wrong channel!', [0, 0, 0], 1), wn.traffic + 0.4, T0(15), -0.3, 0.5, 0.12);
  Hh(lbl('OPENED 1966', YEL), wn.n1966 - 0.1, T0(16), 0, YA, 0.12);
  Hh(lbl('STILL MODERN', WRM), wn.modern - 0.2, T0(16), 0, YB, 0.1);
  Hh(lbl('NATIONAL MONUMENT', YEL), wn.monument - 0.4, T0(17), 0, YA, 0.1);
  Hh(lbl('SINCE 2011', WRM), wn.n2011 - 0.1, T0(17), 0, YB, 0.11);
  Hh(lbl('LEÇA TIDAL POOLS'), T0(17) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Leça da Palmeira, Portugal', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.075);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const naiveK = t => t < T0(SN.box) || t >= T0(SN.walls) ? 0 : prog(t, wn.pour - 0.1, 0.7, ease.back) * (1 - prog(t, T0(SN.twist) + 0.2, 1.4, ease.inOut));
  const wallK = (w, t) => t < T0(SN.walls) ? 0 : prog(t, wn.low - 0.5 + (w.k % 9) * 0.1, 0.6, ease.back);
  const waterY = t => t < T0(SN.fill) ? 0.05 : lerp(0.05, WL, prog(t, wn.sea6 - 0.1, 2.6, ease.inOut));
  const blkK = t => t < T0(SN.block) ? -1 : t < T0(SN.tuck) ? prog(t, T0(SN.block) + 0.3, 0.8, ease.back) : 1 + prog(t, wn.tuck - 0.1, 1.9, ease.inOut);
  const bldOn = t => t >= T0(SN.tuck) && blkK(t) >= 1.999;
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const emitters = t => {
    if (t < T0(SN.box)) return [[-170, 0.6, -50], [-140, 0.6, -52], [-112, 0.6, -50], [-86, 0.8, -52], [-60, 1.0, -50], [-36, 0.8, -50], [-14, 0.8, -46]];
    if (t >= T0(SN.smash) && t < T0(SN.twist) + 0.6) return [[-14, 1, NB.z0 - 0.5], [-2, 1, NB.z0 - 0.5], [10, 1, NB.z0 - 0.5], [22, 1, NB.z0 - 0.5]];
    return null;
  };
  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = 1500;
    sTex.offset.set(t * 0.004, t * 0.012);
    poolTex.offset.set(t * 0.01, t * 0.006);
    if (t >= T0(SN.gag1) && t < T0(SN.finale)) focusSun(40, 3, 10); else if (t >= T0(SN.follow)) focusSun(GF.x, 2, GF.z); else focusSun(8, 2, -6);

    cars.forEach(o => { o.c.position.x = carX(o, t); });
    bus.position.set(busX(t), RY, 31);
    walkers.forEach(o => { const x = -200 + (((o.x0 + o.d * o.v * t) % 400) + 400) % 400; o.p.position.set(x, RY + 0.1 + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; });

    // waves roll in toward the shore and fade on the rocks
    waves.forEach((w, i) => {
      const p = (w.ph + t * 0.03 * w.v) % 1, z = lerp(-260, -24, p), fade = Math.min(clamp(p / 0.1), clamp((1 - p) / 0.18));
      const zz = (Math.abs(w.x - 6) < 34 && z > -32) ? -32 : z;
      _o.position.set(w.x + Math.sin(t * 0.4 + i) * 2, 0.06 + 0.08 * Math.sin(t * 2 + i), zz); _o.rotation.set(0, 0, 0); _o.scale.set(w.L * Math.max(0.05, fade), 0.14, 0.9 + 0.8 * fade); _o.updateMatrix(); waveIM.setMatrixAt(i, _o.matrix);
    });
    waveIM.instanceMatrix.needsUpdate = true;
    // spray bursts (hook reefs, waves hitting the naive box)
    const em = emitters(t);
    spray.forEach((s, i) => {
      if (!em) { sprayIM.setMatrixAt(i, ZERO); return; }
      const e = em[i % em.length], per = 1.3, a = ((t + s.ph * per) % per);
      const big = t >= T0(SN.smash) ? 1.5 : 1;
      const x = e[0] + (s.r1 - 0.5) * 6 * big + (s.r1 - 0.5) * 3 * a, y = e[1] + (6 + s.r2 * 5) * big * a - 9.8 * a * a, z = e[2] - (0.5 + s.r3 * 3) * a;
      if (y < 0) { sprayIM.setMatrixAt(i, ZERO); return; }
      _o.position.set(x, y, z); _o.rotation.set(i, t, 0); _o.scale.setScalar((0.18 + s.r3 * 0.25) * big * (1 - a / per)); _o.updateMatrix(); sprayIM.setMatrixAt(i, _o.matrix);
    });
    sprayIM.instanceMatrix.needsUpdate = true;

    // naive box
    const nk = naiveK(t); naive.visible = nk > 0.01; naive.scale.set(1, Math.max(0.01, nk), 1);
    // low walls
    poolWalls.forEach(w => { const k = wallK(w, t); w.m.visible = k > 0.01; w.m.scale.set(1, Math.max(0.01, w.h * k), 1); });
    // pool water
    const wy = waterY(t); pools.forEach(P => { P.water.position.y = wy; P.water.visible = wy > 0.1; });
    // tall changing block -> slides back and sinks under the road -> real building
    const bk = blkK(t);
    blk.visible = bk > 0 && bk < 1.999;
    if (blk.visible) {
      const A = BLK_A, B = BLK_B, u = Math.max(0, bk - 1), s = bk <= 1 ? Math.max(0.01, bk) : 1;
      const x0 = lerp(A.x0, B.x0, u), x1 = lerp(A.x1, B.x1, u), z0 = lerp(A.z0, B.z0, u), z1 = lerp(A.z1, B.z1, u), y1 = lerp(A.y1, B.y1, u);
      blk.position.set((x0 + x1) / 2, SHELF, (z0 + z1) / 2); blk.scale.set(x1 - x0, (y1 - SHELF) * s, z1 - z0);
    }
    bld.visible = bldOn(t) || t >= T0(SN.road);
    bathers.visible = t >= T0(SN.out);
    bathPeople.forEach(o => { if (o.sw) { o.p.position.y = wy - 1.05 + 0.06 * Math.sin(t * 2 + o.ph); o.p.position.x = o.x + 0.6 * Math.sin(t * 0.5 + o.ph); } else o.p.rotation.y = 0.4 * Math.sin(t * 0.7 + o.ph); });

    // ---- Gus ----
    let gOn = false; shell.visible = false;
    if (t >= GG && t < T0(SN.finale)) {
      gOn = true; fold();
      const hopK = prog(t, GG + 0.15, 0.7, ease.inOut);
      gus.position.set(lerp(GR.x - 2.2, GR.x - 0.2, hopK), lerp(SHELF, GR.top, hopK) + Math.sin(hopK * Math.PI) * 0.9, lerp(GR.z - 1.6, GR.z, hopK));
      if (hopK > 0 && hopK < 1) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); }
      gus.rotation.set(0, 0.2 + 0.12 * Math.sin(t * 1.3), 0);   // side-on to the camera, shell side toward the lens
      const held = prog(t, wn.holds - 0.2, 0.5, ease.inOut);
      const listening = t >= G2;
      head.rotation.set(listening ? -0.35 + 0.05 * Math.sin(t * 7) : 0, listening ? 0.1 * Math.sin(t * 1.7) : 0.3 * Math.sin(t * 3), listening ? 0.06 * Math.sin(t * 5) : 0);
      // raise the near wing as if holding the shell
      if (held > 0) { const w = wings.find(c => c.userData.side < 0); w.rotation.set(-0.75 - 1.1 * held, 0, 0); }
      gus.updateMatrixWorld(true);
      const rest = V3(GR.x + 0.7, GR.top + 0.25, GR.z + 0.5), atHead = head.localToWorld(V3(0.04, 0.32, -0.36));
      shell.visible = true;
      shell.position.copy(rest).lerp(atHead, held);
      const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.6, Math.PI / 2)), q1 = new THREE.Quaternion();
      head.getWorldQuaternion(q1); q1.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)));
      shell.quaternion.copy(q0).slerp(q1, held);
      if (listening) shell.position.y += 0.02 * Math.sin(t * 11);
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GF.x - 2.0 * (1 - landK), GF.top + 0.5 * Math.sin(landK * Math.PI), GF.z + 0.3 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.16, 0.86, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  // corridor path (arc length) for the changing-room walk
  const cLen = []; { let s = 0; cLen.push(0); for (let i = 0; i < CP.length - 1; i++) { s += Math.hypot(CP[i + 1][0] - CP[i][0], CP[i + 1][1] - CP[i][1]); cLen.push(s); } }
  const cAt = s => { s = clamp(s, 0, cLen[cLen.length - 1]); let i = 0; while (i < CP.length - 2 && cLen[i + 1] < s) i++; const k = (s - cLen[i]) / (cLen[i + 1] - cLen[i]); return [lerp(CP[i][0], CP[i + 1][0], k), lerp(CP[i][1], CP[i + 1][1], k)]; };
  // rounded corridor walk: average of points around s (smooths the corners, stays inside the corridor)
  const cSmooth = s => { let x = 0, z = 0; for (let k = -2; k <= 2; k++) { const p = cAt(s + k * 0.35); x += p[0]; z += p[1]; } return [x / 5, z / 5]; };

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.8 : 1, hk = t < T0(1) ? 2.8 : 1, inside = t >= T0(SN.ramp) && t < T0(SN.out) ? 0.6 : 1; cam.rotateY(end * hk * inside * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * inside * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.19 * Math.sin(t * 4.6)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[-232, 3.2, -46], [-168, 2.8, -44], [-110, 3.0, -45], [-66, 3.8, -43], [-34, 6.0, -41], [-8, 9.5, -36]]);
  const hookLook = cat([[-185, -1, -38], [-130, -1, -36], [-80, -0.5, -36], [-40, 0.5, -32], [-8, 2.5, -18], [8, 3, -6]]);
  const corrEnd = 31.5;
  const blkPath = cat([[-8, 8.6, 23.4], [28, 10, 22.8], [50, 13, 10], [58, 15, -16]]);
  dir
    // S0 hook: skim low over the waves and reefs toward the rocky shore
    .follow(T0(0), (t, u) => { const k = u < 0.62 ? u * 1.08 : 0.6696 + 0.3304 * ((x => 1.24 * x - 0.24 * x * x)((u - 0.62) / 0.38)), w = Math.sin(t * 2.3) * 3.2 * (1 - k * 0.7), P = hookPos.getPoint(k), L = hookLook.getPoint(k); return { pos: [P.x, P.y + w * 0.15, P.z + w * 0.6], look: [L.x, L.y, L.z - w * 1.4] }; }, { fov: 76 })
    // S1-S2 the big box slams onto the beach, then waves batter its sea face
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.45, k), R = lerp(50, 38, k); return { pos: [2 + Math.sin(a) * R, lerp(18, 5.5, k), -15 - Math.cos(a) * R], look: [2, lerp(3, 4.5, k), lerp(-10, -22, k)] }; }, { fov: 66 })
    // S3 the box sinks away; skim along the granite rocks
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-34, 8, k), lerp(3.2, 2.8, k), lerp(-29, -29.5, k)], look: [lerp(-18, 22, k), 1.2, lerp(-21, -20, k)] }; }, { fov: 64 })
    // S4 low over the rocks as the low walls rise in the gaps
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(2.3, 0.8, k); return { pos: [4 + Math.cos(a) * 28, lerp(12, 9, k), -14 - Math.sin(a) * 19], look: [4, 0.6, -12] }; }, { fov: 66 })
    // S5 high over the two basins
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-8, 30, k), lerp(34, 30, k), lerp(8, 6, k)], look: [lerp(8, 26, k), 0.5, lerp(-13, -11, k)] }; }, { fov: 66 })
    // S6 at the pool edge, water rising
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-10, 10, k), lerp(7.5, 6, k), lerp(-1, 1, k)], look: [lerp(2, 16, k), 0.6, lerp(-15, -13, k)] }; }, { fov: 66 })
    // S7-S8 on the promenade: a tall block blocks the sea, then slides back and sinks under the road
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: blkPath.getPoint(k).toArray(), look: [10, lerp(5, 3, k), lerp(-8, 12, k)] }; }, { fov: 66 })
    // S9 along the road at driver height: just the ocean
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-52, -6, k), 6.9, 33.8], look: [lerp(-24, 22, k), 6.4, 6] }; }, { fov: 70 })
    // S10 down the ramp between the walls
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), x = lerp(-56, -15, k), ys = x < RX0 ? RY : rampY(x); return { pos: [x, ys + 1.55, 19.5], look: [x + 9, rampY(x + 9) + 1.2, 19.5] }; }, { fov: 72, push: 0, drift: 0 })
    // S11 through the dim changing rooms, turning and turning
    .follow(T0(11), (t, u) => { const s = lerp(0.4, corrEnd, u), p = cSmooth(s), q = cSmooth(s + 3.2); return { pos: [p[0], FL + 1.45, p[1]], look: [q[0], FL + 1.3, q[1]] }; }, { fov: 74, push: 0, drift: 0 })
    // S12 out of the last door into the light: pools, rocks, the whole Atlantic
    .follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [22, lerp(FL + 1.4, 8.5, prog(u, 0.25, 0.75, ease.inOut)), lerp(12.2, -1, k)], look: [lerp(22, 12, k), lerp(FL + 1.2, 1, k), lerp(0, -40, k)] }; }, { fov: lerp(70, 72, 0.5), push: 0, drift: 0 })
    // S13 Gus hops onto a rock by the wall and picks up a shell
    .follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(51.5, 46.8, k), lerp(3.4, 4.6, k), lerp(9.0, 11.6, k)], look: [GR.x - 0.3, GR.top + 0.9, GR.z] }; }, { fov: 50, push: 0, drift: 0 })
    // S14 close: he listens, the road above roars past
    .follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(47.2, 45.4, k), lerp(6.0, 6.6, k), lerp(13.0, 14.2, k)], look: [lerp(44.1, 44.3, k), lerp(4.0, 4.2, k), GR.z + 0.6] }; }, { fov: 52, push: 0, drift: 0 })
    // S15 the whole complex from the sea
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(-0.55, 0.25, k), R = lerp(62, 52, k); return { pos: [10 + Math.sin(a) * R, lerp(28, 21, k), 4 - Math.cos(a) * R], look: [10, 1, -4] }; }, { fov: 62 })
    // S16 rise along a low wall toward the road
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-22, -10, k), lerp(2.8, 13, k), lerp(-24, -20, k)], look: [lerp(-14, 4, k), lerp(1.4, 3, k), lerp(-12, 6, k)] }; }, { fov: 64 })
    // S17 golden hour sweep over the pools, rocks and ocean
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, -0.2, k), R = lerp(70, 58, k); return { pos: [10 + Math.sin(a) * R, lerp(30, 22, k), 4 - Math.cos(a) * R * 0.8], look: [10, 1, -2] }; }, { fov: 62 })
    // S18 Gus on his rock by the pool, camera gliding toward him from the terrace side
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.top + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.atlantic, wn.box, wn.ugly, wn.granite, wn.low, wn.sea6, wn.spoils, wn.under, wn.there, wn.traffic, wn.n1966, wn.monument, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.pour + 0.25, type: 'thud' }, { t: wn.pounds, type: 'thud' }, { t: wn.there, type: 'ding' }, { t: wn.traffic, type: 'ding' }, { t: wn.n1966, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const inCorr = (x, z, m) => { for (let i = 0; i < CP.length - 1; i++) { const A = CP[i], B = CP[i + 1]; const xa = Math.min(A[0], B[0]) - CH + m, xb = Math.max(A[0], B[0]) + CH - m, za = Math.min(A[1], B[1]) - CH + m, zb = Math.max(A[1], B[1]) + CH - m; if (x > xa && x < xb && z > za && z < zb) return true; } return false; };
  const blocked = (p, t) => {
    if (p.y < 0.5) return 'sea';
    if (p.z > -3 && p.z < ZW && p.y < SHELF + 0.4) return 'shelf';
    for (const b of occB) if (t >= b[6] && t < b[7] && p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    for (const o of rocks) { const dx = (p.x - o.x) / (o.sx * 1.2 + 0.3), dy = (p.y - o.y) / (o.sy * 1.2 + 0.3), dz = (p.z - o.z) / (o.sz * 1.2 + 0.3); if (dx * dx + dy * dy + dz * dz < 1) return 'rock'; }
    if (naive.visible && p.x > NB.x0 - 0.5 && p.x < NB.x1 + 0.5 && p.z > NB.z0 - 0.5 && p.z < NB.z1 + 0.5 && p.y < NB.h * naive.scale.y + 0.5) return 'naive';
    if (blk.visible) { const b = blk.position, s = blk.scale; if (Math.abs(p.x - b.x) < s.x / 2 + 0.5 && Math.abs(p.z - b.z) < s.z / 2 + 0.5 && p.y < SHELF + s.y + 0.5) return 'block'; }
    for (const w of poolWalls) if (w.m.visible) { const c = w.m.position; if (Math.hypot(p.x - c.x, p.z - c.z) < 2 && p.y < 2.5) return 'poolwall'; }
    if (bld.visible) {
      if (p.x > TER.x0 - 0.3 && p.x < TER.x1 + 0.3 && p.z > TER.z0 - 2.5 && p.z < TER.z1 && p.y < TER.y + 0.5) return 'terrace';
      // ramp corridor: open top, walls on both sides
      if (p.x > RX0 - 9 && p.x < RX1 && p.z > 17.4 && p.z < ZW) { const fy = p.x < RX0 ? RY : rampY(p.x); if (p.y < 6.9 && (p.z < 18.8 || p.z > ZW - 0.5 || p.y < fy + 0.5)) return 'ramp'; }
      if (p.x > BX0 - 0.4 && p.x < BX1 + 0.4 && p.z > BZ0 - 1.1 && p.z < BZ1 && p.y < ROOF + 0.4) {
        const inside = inCorr(p.x, p.z, 0.45) && p.y > FL + 0.4 && p.y < CE - 0.35;
        const door = p.x > 21.3 && p.x < 22.7 && p.z < BZ0 + 0.6 && p.y > FL + 0.4 && p.y < CE - 0.5;
        if (!inside && !door) return 'rooms';
      }
    }
    for (const o of cars) { const x = carX(o, t); if (Math.abs(p.x - x) < 3.2 && Math.abs(p.z - (o.w ? 31 : 37)) < 1.8 && p.y < RY + 2.3) return 'car'; }
    if (Math.abs(p.x - busX(t)) < 6.5 && Math.abs(p.z - 31) < 2 && p.y < RY + 3.6) return 'bus';
    if (gus.visible && p.distanceTo(gus.position) < 1.2) return 'gus';
    for (const o of treeList) if (Math.abs(p.x - o.x) < 3 && Math.abs(p.z - o.z) < 3 && p.y < RY + o.h + 1) return 'tree';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`leca-tidal-pools: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`leca-tidal-pools: camera check done, ${nBlk} blocked samples`);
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
      console.error(`leca-tidal-pools: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

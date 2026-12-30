// Ice towers of Ladakh (artificial glaciers): farmers need water in April, the glaciers melt in June.
// Winter stream water runs off; a flat ice sheet melts too fast; stand it up as a cone; gravity-fed pipe and
// vertical riser spray at night, the cone grows; bury the feed pipe; extend the riser; Gus plays ice hockey;
// spring melt waters the fields; the 2013 test cone; the 33.5 m cone of 2019; golden reveal; Gus on a wall.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, groundTex, furrowTex, iceTex, waterTex, wallTex, coneGeo, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, stream: 1, flood: 2, melt: 3, twist: 4, compare: 5, nopower: 6, pipe: 7, push: 8, night: 9, bury: 10, extend: 11, gag1: 12, gag2: 13, spring: 14, test: 15, finale: 16, reveal: 17, follow: 18 };

  // ---------------- terrain ----------------
  // valley floor y=0 for |x|<70 and z>-140; side slopes rise, valley head climbs to the north (-z)
  const gh = (x, z) => {
    const ax = Math.max(0, Math.abs(x) - 70), k = Math.min(1, ax / 60);
    const raw = ghRaw(x, z, ax, k) + k * 16 * Math.sin(x / 61 + z / 47) * Math.sin(z / 33);
    return raw < 1 ? raw : 1 + 150 * (1 - Math.exp(-(raw - 1) / 150));
  };
  const ghRaw = (x, z, ax, k) => {
    return 0.0028 * ax * ax + 0.16 * Math.max(0, -z - 140) + k * 7 * Math.sin(x / 37) * Math.sin(z / 53) + (z < -140 ? Math.min(1, (-z - 140) / 80) * 4 * Math.sin(x / 23 + z / 41) * Math.min(1, ax / 30 + 0.2) : 0);
  };
  const sx = z => 38 + 10 * Math.sin(z / 60);                  // stream centreline
  const C = V3(0, 0, 0);                                         // main cone site
  const F1 = V3(-30, 0, 40), F2 = V3(-58, 0, 40);                // ice-sheet field, comparison field
  const PD = V3(-40, 0, -50);                                     // frozen pond (hockey)
  const G = V3(-45, 0, -125);                                     // the 33.5 m cone
  const TC = V3(-72, 0, 8);                                       // first test cone
  const R1 = V3(-12, gh(-12, -200), -200), R2 = V3(-72, gh(-72, -175), -175), R3 = V3(-50, gh(-50, -265), -265);
  const GF = V3(12, 1.0, 30);                                     // Gus final perch (top of a stone wall)
  const occB = [];                                                // camera no-go boxes [x0,y0,z0,x1,y1,z1]
  const dryCol = new THREE.Color(0xc4a882), rockCol = new THREE.Color(0x9c8166), snowCol = new THREE.Color(0xf3f6f8);
  {
    const N = 150, SZ = 2600, geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = gh(x, z); p.setY(i, y);
      const s = Math.max(clamp((y - 72) / 30), clamp((-z - 560) / 60) * clamp(1 - (Math.abs(x) - 160) / 60)), r = clamp(y / 30);
      c.copy(dryCol).lerp(rockCol, r).lerp(snowCol, s); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const gt = groundTex(3, [232, 226, 214], 44, 900); gt.repeat.set(220, 220);
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: gt, vertexColors: true, roughness: 1, flatShading: true }));
    ground.receiveShadow = true; scene.add(ground);
  }
  // far peaks with snow caps (north and both sides)
  const peakMat = new THREE.MeshStandardMaterial({ color: 0x8e7560, roughness: 1, flatShading: true });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.9, flatShading: true });
  const rP = rng(91);
  const peak = (x, z, w, h, d) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), peakMat); m.scale.set(w, h, d); m.position.set(x, 0, z); scene.add(m);
    const cp = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), capMat); cp.scale.set(w * 0.42, h * 0.36, d * 0.42); cp.position.set(x, h * 1.005 - h * 0.36, z); scene.add(cp);
  };
  peak(0, -980, 520, 420, 260); peak(-420, -900, 380, 360, 240); peak(400, -880, 360, 340, 240);
  for (let n = 0; n < 7; n++) { peak(-560 - rP() * 80, -500 + n * 210, 260 + rP() * 80, 260 + rP() * 90, 200); peak(560 + rP() * 80, -520 + n * 210, 260 + rP() * 80, 250 + rP() * 90, 200); }
  // the natural glacier at the valley head

  // ---------------- stream (ribbon) ----------------
  const wT = waterTex(2); wT.repeat.set(1, 1);
  const waterMat = new THREE.MeshStandardMaterial({ map: wT, color: 0xbfe0ee, roughness: 0.3, metalness: 0.05 });
  {
    const pos = [], uv = [], idx = []; let n = 0;
    for (let z = -760; z <= 700; z += 4) {
      const x = sx(z), y = gh(x, z) + 0.14, w = 2.6;
      pos.push(x - w, y, z, x + w, y, z); uv.push(0, z / 18, 1, z / 18);
      if (n > 0) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      n++;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, waterMat); m.receiveShadow = true; scene.add(m);
    // pebbly banks
    const banks = [], rb = rng(5);
    for (let z = -300; z <= 400; z += 2.2) for (const s of [-1, 1]) banks.push({ p: [sx(z) + s * (2.9 + rb() * 0.6), gh(sx(z), z) + 0.1, z + rb()], s: [0.8 + rb(), 0.35, 0.9 + rb()], ry: rb() * 3, c: [0xb8aa96, 0xa89a86, 0xd4cabb][Math.floor(rb() * 3)] });
    instBoxes(scene, kit.mat(0xffffff), banks, false);
  }

  // ---------------- fields: walled plots ----------------
  const fieldMat = new THREE.MeshStandardMaterial({ map: furrowTex(9), color: 0xb9a07c, roughness: 1 });
  fieldMat.map.repeat.set(8, 6);
  const winterField = new THREE.Color(0xb9a07c), springField = new THREE.Color(0x8fbf5a);
  const plots = [], walls = [];
  const clearOf = (x, z, w, d) => {
    const near = (cx, cz, r) => Math.abs(x - cx) < w / 2 + r && Math.abs(z - cz) < d / 2 + r;
    return !near(0, 0, 15) && !near(F1.x, F1.z, 1) && !near(F2.x, F2.z, 1) && !near(PD.x, PD.z, 20) && !near(G.x, G.z, 22) && !near(TC.x, TC.z, 7) && !near(GF.x, GF.z, 9) && !near(0, -40, 4);
  };
  const addPlot = (x, z, w, d) => {
    plots.push({ p: [x, 0.04, z], s: [w, 0.08, d] });
    walls.push({ p: [x, 0.3, z - d / 2], s: [w + 0.6, 0.6, 0.55] }, { p: [x, 0.3, z + d / 2], s: [w + 0.6, 0.6, 0.55] }, { p: [x - w / 2, 0.3, z], s: [0.55, 0.6, d] }, { p: [x + w / 2, 0.3, z], s: [0.55, 0.6, d] });
  };
  for (let x = -66; x <= 26; x += 23) for (let z = -150; z <= 190; z += 19) { const px = x + 11, pz = z + 9; if (clearOf(px, pz, 22, 18)) addPlot(px, pz, 22, 18); }
  for (let x = 52; x <= 76; x += 23) for (let z = 120; z <= 200; z += 19) addPlot(x + 11, z + 9, 22, 18);
  addPlot(F1.x, F1.z, 22, 18); addPlot(F2.x, F2.z, 22, 18);
  instBoxes(scene, fieldMat, plots, false);
  instBoxes(scene, kit.mat(0x9a8a74), walls.map((o, i) => ({ ...o, s: [o.s[0] === 0.55 ? 0.42 : o.s[0], 0.5, o.s[2] === 0.55 ? 0.42 : o.s[2]], p: [o.p[0], 0.25, o.p[2]], c: [0xb3a48c, 0xa8987f, 0xbcae96][i % 3] })), true);
  // Gus's wall (final perch) with a few stones on it
  kit.box(scene, [9, 1.0, 0.9], 0x9a8a74, [GF.x, 0, GF.z]);
  for (let k = 0; k < 6; k++) kit.box(scene, [0.7, 0.18, 0.6], [0x8c7d68, 0xa89880][k % 2], [GF.x - 4 + k * 1.45 + (k > 2 ? 0.8 : 0), 1.0, GF.z + 0.05]);
  occB.push([GF.x - 4.8, -5, GF.z - 0.8, GF.x + 4.8, 1.6, GF.z + 0.8]);

  // ---------------- village: whitewashed flat-roofed houses ----------------
  const houses = [];
  const rH = rng(23);
  const tryHouse = (x, z) => {
    const w = 8 + rH() * 5, d = 7 + rH() * 4, h = 4.5 + rH() * 3.5;
    if (houses.some(o => Math.abs(o.x - x) < (o.w + w) / 2 + 3 && Math.abs(o.z - z) < (o.d + d) / 2 + 3)) return;
    if (Math.abs(x - sx(z)) < (w / 2 + 9)) return;
    houses.push({ x, z, w, d, h });
  };
  for (let n = 0; n < 300; n++) tryHouse(56 + rH() * 70, -80 + rH() * 190);
  for (let n = 0; n < 160; n++) tryHouse(-150 + rH() * 52, -60 + rH() * 150);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(7), roughness: 0.95 });
  instBoxes(scene, wallMat, houses.map(o => ({ p: [o.x, gh(o.x, o.z) + o.h / 2, o.z], s: [o.w, o.h, o.d] })));
  instBoxes(scene, kit.mat(0x6b4a34), houses.map(o => ({ p: [o.x, gh(o.x, o.z) + o.h + 0.2, o.z], s: [o.w + 0.3, 0.45, o.d + 0.3] })));    // dark parapet band
  instBoxes(scene, kit.mat(0x8a6a48), houses.map((o, i) => ({ p: [o.x + o.w * 0.2, gh(o.x, o.z) + o.h + 0.7, o.z - o.d * 0.2], s: [o.w * 0.4, 0.7, 1.2] })));  // firewood stacked on the roof
  const wins = [];
  houses.forEach(o => {
    const y0 = gh(o.x, o.z);
    for (const fy of [o.h * 0.35, o.h * 0.72]) for (let k = -1; k <= 1; k += 2) {
      wins.push({ p: [o.x + k * o.w * 0.22, y0 + fy, o.z + o.d / 2 + 0.05], s: [1.0, 1.1, 0.12] }, { p: [o.x + k * o.w * 0.22, y0 + fy, o.z - o.d / 2 - 0.05], s: [1.0, 1.1, 0.12] });
      wins.push({ p: [o.x - o.w / 2 - 0.05, y0 + fy, o.z + k * o.d * 0.2], s: [0.12, 1.1, 1.0] }, { p: [o.x + o.w / 2 + 0.05, y0 + fy, o.z + k * o.d * 0.2], s: [0.12, 1.1, 1.0] });
    }
  });
  instBoxes(scene, kit.mat(0x3b2a20), wins, false);
  houses.forEach(o => { const y0 = gh(o.x, o.z); occB.push([o.x - o.w / 2 - 1.2, y0 - 10, o.z - o.d / 2 - 1.2, o.x + o.w / 2 + 1.2, y0 + o.h + 2.2, o.z + o.d / 2 + 1.2]); });

  // ---------------- poplars and willows (bare in winter, green in spring) ----------------
  const trees = [];
  const rT = rng(17);
  const treeOk = (x, z) => !houses.some(o => Math.abs(o.x - x) < o.w / 2 + 3 && Math.abs(o.z - z) < o.d / 2 + 3) && Math.hypot(x - C.x, z - C.z) > 16 && Math.hypot(x - G.x, z - G.z) > 24 && Math.hypot(x - PD.x, z - PD.z) > 20 && Math.hypot(x - GF.x, z - GF.z) > 7 && Math.hypot(x - TC.x, z - TC.z) > 8 && Math.abs(x) > 3.5;
  for (let z = -160; z <= 320; z += 7) for (const s of [-1, 1]) { if (rT() < 0.3) continue; const x = sx(z) + s * (6.5 + rT() * 2.5); if (treeOk(x, z)) trees.push({ x, z, h: 11 + rT() * 6, pop: true }); }
  for (const z of [-104, -66, -9, 85, 123]) for (let x = -64; x < 4; x += 5.5) { if (rT() < 0.55) continue; if (treeOk(x, z)) trees.push({ x, z, h: 9 + rT() * 5, pop: rT() < 0.7 }); }
  for (let n = 0; n < 160; n++) { const x = 50 + rT() * 80, z = -90 + rT() * 200; if (treeOk(x, z)) trees.push({ x, z, h: 8 + rT() * 6, pop: rT() < 0.6 }); }
  const popGeo = new THREE.ConeGeometry(1, 1, 6); popGeo.translate(0, 0.5, 0);
  const wilGeo = new THREE.IcosahedronGeometry(1, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1, 5); trunkGeo.translate(0, 0.5, 0);
  const popMat = new THREE.MeshStandardMaterial({ color: 0x8f7d66, roughness: 1, flatShading: true });
  const wilMat = new THREE.MeshStandardMaterial({ color: 0x9a876c, roughness: 1, flatShading: true });
  const winterPop = new THREE.Color(0x8f7d66), springPop = new THREE.Color(0x6fa548), winterWil = new THREE.Color(0x9a876c), springWil = new THREE.Color(0x8cbf55);
  {
    const ps = trees.filter(o => o.pop), ws = trees.filter(o => !o.pop), d = new THREE.Object3D();
    const pM = new THREE.InstancedMesh(popGeo, popMat, ps.length), wM = new THREE.InstancedMesh(wilGeo, wilMat, ws.length), tM = new THREE.InstancedMesh(trunkGeo, kit.mat(0x6b5440), trees.length);
    let ti = 0;
    ps.forEach((o, i) => { d.position.set(o.x, gh(o.x, o.z) + 1.4, o.z); d.rotation.set(0, i, 0); d.scale.set(1.25, o.h - 1.4, 1.25); d.updateMatrix(); pM.setMatrixAt(i, d.matrix); d.position.y = gh(o.x, o.z); d.scale.set(1, 1.6, 1); d.updateMatrix(); tM.setMatrixAt(ti++, d.matrix); });
    ws.forEach((o, i) => { d.position.set(o.x, gh(o.x, o.z) + o.h * 0.55, o.z); d.rotation.set(0, i, 0); d.scale.set(o.h * 0.33, o.h * 0.36, o.h * 0.33); d.updateMatrix(); wM.setMatrixAt(i, d.matrix); d.position.y = gh(o.x, o.z); d.scale.set(1, o.h * 0.4, 1); d.updateMatrix(); tM.setMatrixAt(ti++, d.matrix); });
    [pM, wM, tM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  }
  // snow patches (soft, low contrast)
  const snowPatches = [];
  {
    const rS = rng(31), list = [];
    for (let n = 0; n < 160; n++) {
      const x = -160 + rS() * 320, z = -260 + rS() * 480;
      if (Math.abs(x - sx(z)) < 5 || Math.hypot(x - C.x, z - C.z) < 45 || Math.hypot(x - PD.x, z - PD.z) < 19 || (x > -75 && x < 35 && z > 10 && z < 70)) continue;
      list.push({ p: [x, gh(x, z) + 0.09, z], s: [1.5 + rS() * 3, 0.06, 1.2 + rS() * 2.5], ry: rS() * 3 });
    }
    const m = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 1 }), list, false, new THREE.CylinderGeometry(0.5, 0.5, 1, 9));
    snowPatches.push(m);
  }

  // scattered stones and scrub on the valley floor (detail for the camera to skim past)
  {
    const r = rng(77), rocks = [], shrubs = [];
    const okS = (x, z) => Math.abs(x - sx(z)) > 4 && Math.hypot(x - C.x, z - C.z) > 14 && Math.hypot(x - PD.x, z - PD.z) > 19 && Math.hypot(x - G.x, z - G.z) > 21 && Math.hypot(x - TC.x, z - TC.z) > 6 && !(Math.abs(x - GF.x) < 6 && Math.abs(z - GF.z) < 3) && !houses.some(o => Math.abs(o.x - x) < o.w / 2 + 1 && Math.abs(o.z - z) < o.d / 2 + 1) && !(x > F2.x - 12 && x < F1.x + 12 && z > F1.z - 10 && z < F1.z + 10);
    for (let n = 0; n < 9000; n++) { const x = -190 + r() * 380, z = -420 + r() * 700; if (!okS(x, z)) continue; const s = 0.25 + Math.pow(r(), 2) * 0.9; rocks.push({ p: [x, gh(x, z) + s * 0.25, z], s: [s * (1 + r()), s * 0.7, s], ry: r() * 6, c: [0x8f7b66, 0xb5a08a, 0x6f6152, 0xcfc0aa][Math.floor(r() * 4)] }); }
    for (let n = 0; n < 2600; n++) { const x = -190 + r() * 380, z = -420 + r() * 700; if (!okS(x, z)) continue; const s = 0.4 + r() * 0.6; shrubs.push({ p: [x, gh(x, z) + s * 0.4, z], s: [s * 1.3, s * 0.8, s * 1.2], ry: r() * 6, c: [0x7d6a4c, 0x6b7a4a, 0x8a7a58][Math.floor(r() * 3)] }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), rocks, false, new THREE.IcosahedronGeometry(0.5, 0));
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), shrubs, false, new THREE.DodecahedronGeometry(0.5, 0));
    const cl = [];
    for (let n = 0; n < 16; n++) { const a = r() * Math.PI * 2, R = 700 + r() * 600, cx = Math.cos(a) * R, cz = Math.sin(a) * R, cy = 420 + r() * 160; for (let q = 0; q < 4; q++) cl.push({ p: [cx + (q - 1.5) * 55 + r() * 20, cy + r() * 12, cz + r() * 30], s: [90 + r() * 60, 26 + r() * 16, 70 + r() * 40], ry: a }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xb8c4cc }), cl, false, new THREE.IcosahedronGeometry(0.5, 1));
  }

  // ---------------- people, a truck on the lane ----------------
  const coatCols = [0x7a3b2e, 0x2f4f7f, 0x5f7a4a, 0x8a5a9a, 0xb5743a, 0x3a3f47];
  const dress = (p, c) => { p.children[0].material = kit.mat(c); return p; };
  const walkers = [];
  for (let n = 0; n < 10; n++) { const p = dress(kit.person(scene, [0, 0, 0]), coatCols[n % 6]); walkers.push({ p, z0: -60 + n * 23, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.2), x: 50 + (n % 3) * 0.9 }); }
  const lane = []; for (let z = -120; z <= 260; z += 4) lane.push({ p: [50.5, gh(50.5, z) + 0.03, z], s: [4, 0.06, 4.2] });
  instBoxes(scene, kit.mat(0xd6c8ae), lane, false);
  const truck = new THREE.Group(); scene.add(truck);
  kit.box(truck, [2.3, 2.2, 2.4], 0x4f8fd6, [0, 0.5, 1.6]); kit.box(truck, [2.3, 1.2, 4.0], 0x3a6f9f, [0, 0.5, -1.6]);
  for (const [dx, dz] of [[1.15, 1.6], [-1.15, 1.6], [1.15, -2.0], [-1.15, -2.0]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.45, dz); truck.add(w); }

  // ---------------- materials for ice ----------------
  const iT = iceTex(5);
  const coneMat = new THREE.MeshStandardMaterial({ map: iT, color: 0xeaf5fb, roughness: 0.4, metalness: 0.05, flatShading: true, emissive: 0x0c1a24 });
  const sheetMat = new THREE.MeshStandardMaterial({ color: 0xdcecf4, roughness: 0.3, flatShading: true });
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x6fa8c8, roughness: 0.2, transparent: true, opacity: 0.85 });
  const floodMat = new THREE.MeshStandardMaterial({ color: 0x6fb0d0, roughness: 0.2, transparent: true, opacity: 0.9 });
  const mkCone = (seed, at) => { const m = new THREE.Mesh(coneGeo(seed), coneMat); m.position.copy(at); m.castShadow = true; m.receiveShadow = true; m.scale.setScalar(0.001); scene.add(m); return m; };
  const RF = 0.53;                                               // cone base radius / height (with bulge)
  const coneC = mkCone(3, C), cone1 = mkCone(8, F1), coneT = mkCone(11, TC), coneG = mkCone(5, G);
  const coneR = [[R1, 22, 13], [R2, 18, 17], [R3, 26, 19]].map(([p, h, s]) => { const m = mkCone(s, p); m.scale.setScalar(h); m.userData.h = h; return m; });
  coneG.scale.setScalar(33.5);
  // icicle fringe on the big cones (little detail when the camera is close)
  const fringe = (cone, h, n, seed) => {
    const r = rng(seed), list = [];
    for (let k = 0; k < n; k++) { const a = r() * Math.PI * 2, y = (0.1 + r() * 0.75), rr = RF * (1 - y) * 0.98 * h; list.push({ p: [cone.position.x + Math.cos(a) * rr, cone.position.y + y * h, cone.position.z + Math.sin(a) * rr], s: [0.3 + r() * 0.3, 0.8 + r() * 1.0, 0.3 + r() * 0.3], ry: a }); }
    return instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.3, flatShading: true }), list, false, new THREE.ConeGeometry(0.5, 1, 5).rotateX(Math.PI));
  };
  fringe(coneG, 33.5, 110, 4);

  // flat sheet + puddles (S2-S5)
  const sheet = meshBox(scene, new THREE.BoxGeometry(21.4, 1, 17.4), sheetMat, [F1.x, 0.2, F1.z], false);
  const flood = meshBox(scene, new THREE.BoxGeometry(1, 0.1, 1), floodMat, [F1.x, 0.2, F1.z], false);
  const sheet2 = meshBox(scene, new THREE.BoxGeometry(21.4, 1, 17.4), sheetMat, [F2.x, 0.2, F2.z], false);
  const puddles = [];
  { const r = rng(44); for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 12), puddleMat); m.position.set(0, 0.1, 0); m.userData = { dx: (r() - 0.5) * 18, dz: (r() - 0.5) * 14, s: 1 + r() * 2.2 }; m.visible = false; scene.add(m); puddles.push(m); } }
  // sun rays
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.35, fog: false, depthWrite: false });
  const rays = [];
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 6, 1, true), rayMat); m.visible = false; scene.add(m); rays.push(m); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false })); sunDisc.visible = false; scene.add(sunDisc);
  const UPV = V3(0, 1, 0), _dv = V3(0, 0, 0);
  const setRay = (m, A, B) => { _dv.subVectors(B, A); const L = _dv.length(); m.position.copy(A).addScaledVector(_dv, 0.5); m.quaternion.setFromUnitVectors(UPV, _dv.normalize()); m.scale.set(1, L, 1); };

  // ---------------- pipe, riser, pump (S6-S11) ----------------
  const pipeCtl = [[45, -330], [30, -262], [13, -192], [4, -124], [0.5, -62], [0, -14], [0, -1.2]].map(([x, z]) => V3(x, gh(x, z) + 0.35, z));
  const pipeCurve = new THREE.CatmullRomCurve3(pipeCtl, false, 'centripetal');
  // densify so the pipe hugs the ground
  const pipePts = []; for (let k = 0; k <= 160; k++) { const q = pipeCurve.getPoint(k / 160); q.y = gh(q.x, q.z) + 0.35; pipePts.push(q); }
  const pipeC2 = new THREE.CatmullRomCurve3(pipePts, false, 'centripetal');
  const PSEG = 400, PRAD = 8;
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5, transparent: true, opacity: 1 });
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeC2, PSEG, 0.45, PRAD, false), pipeMat); pipe.castShadow = true; scene.add(pipe);
  const intake = new THREE.Group(); scene.add(intake);
  kit.box(intake, [3.2, 1.4, 2.4], 0x8c7d68, [pipePts[0].x, pipePts[0].y - 0.6, pipePts[0].z]);
  const RISER0 = 13.5;
  const riserMat = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.5, transparent: true, opacity: 1 });
  const riserGeo = new THREE.CylinderGeometry(0.38, 0.38, 1, 10); riserGeo.translate(0, 0.5, 0);
  const riser = new THREE.Mesh(riserGeo, riserMat); riser.position.set(C.x, 0, C.z); riser.castShadow = true; scene.add(riser);
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), riserMat); elbow.position.set(C.x, 0.35, C.z); scene.add(elbow);
  const nozzle = new THREE.Group(); scene.add(nozzle);
  kit.box(nozzle, [0.9, 0.35, 0.9], 0x8e959c, [0, 0, 0], { metalness: 0.5 });
  kit.box(nozzle, [0.25, 0.4, 0.25], 0x8e959c, [0, 0.35, 0], { metalness: 0.5 });
  const sectionNew = new THREE.Mesh(riserGeo, kit.mat(0x3a3f47)); sectionNew.visible = false; scene.add(sectionNew);
  // guy ropes hold the riser upright
  const guys = [];
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 4), kit.mat(0xd8c9a8)); scene.add(m); guys.push({ m, a: k * 2.09 + 0.4 }); }
  // the pump that has no power
  const pump = new THREE.Group(); pump.position.set(C.x + 3.2, 0, C.z + 3.0); scene.add(pump);
  kit.box(pump, [1.6, 1.1, 1.1], 0xd9a03a, [0, 0, 0]); kit.box(pump, [0.6, 0.6, 0.6], 0x8e959c, [0.9, 0.25, 0], { metalness: 0.5 });
  { const cab = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 5, 16, 4.2), kit.mat(0x222222)); cab.rotation.x = Math.PI / 2; cab.position.set(-1.4, 0.06, 0.4); pump.add(cab); kit.box(pump, [0.3, 0.2, 0.2], 0x222222, [-2.1, 0, 0.9]); }
  // water pulses inside the pipe (S8)
  const pulseMat = new THREE.MeshStandardMaterial({ color: 0x58c8ff, emissive: 0x1a6aa0, roughness: 0.3 });
  const pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), pulseMat, 60); pulses.frustumCulled = false; scene.add(pulses);
  const arrowGeo = new THREE.ConeGeometry(0.55, 1.2, 8);
  const arrows = []; for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(arrowGeo, kit.mat(0x58c8ff, { emissive: 0x104870 })); a.visible = false; scene.add(a); arrows.push(a); }
  // spray droplets
  const NSP = 220;
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, emissive: 0x335a70, roughness: 0.3 });
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.14, 0), sprayMat, NSP); spray.frustumCulled = false; scene.add(spray);
  const sp = []; { const r = rng(71); for (let k = 0; k < NSP; k++) sp.push({ a: r() * Math.PI * 2, vr: 1.4 + r() * 3.2, vy: 3.2 + r() * 2.6, ph: r(), rate: 0.8 + r() * 0.5 }); }
  // frost crust on an exposed stretch, soil mound that buries it (S10)
  const BZ0 = -46, BZ1 = -14;
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, BZ1 - BZ0, 9), new THREE.MeshStandardMaterial({ color: 0xf2f9fd, roughness: 0.5, flatShading: true }));
  crust.rotation.x = Math.PI / 2; crust.position.set(0, 0.35, (BZ0 + BZ1) / 2); crust.visible = false; scene.add(crust);
  const moundGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false, 0, Math.PI); moundGeo.rotateZ(Math.PI / 2); moundGeo.rotateY(Math.PI / 2); moundGeo.translate(0, 0, 0.5);
  const mound = new THREE.Mesh(moundGeo, new THREE.MeshStandardMaterial({ color: 0x8a6e52, roughness: 1, flatShading: true })); mound.visible = false; scene.add(mound);
  const clods = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.4, 0), kit.mat(0x7a5e44), 40); clods.frustumCulled = false; scene.add(clods);
  const cl = []; { const r = rng(9); for (let k = 0; k < 40; k++) cl.push({ z: BZ0 + r() * (BZ1 - BZ0), dx: (r() - 0.5) * 1.5, t: r(), s: 0.6 + r() * 0.8 }); }
  const digger = dress(kit.person(scene, [2.2, 0, -26]), 0x7a3b2e);
  const shovel = kit.box(digger, [0.08, 1.6, 0.08], 0x6b5440, [0.35, 0.2, 0.2]); shovel.rotation.z = 0.5;
  // worker on a ladder adding sections (S11)
  const fitter = dress(kit.person(scene, [0, 0, 0]), 0x2f4f7f);

  // meltwater channels (S14)
  const chanMat = new THREE.MeshStandardMaterial({ map: waterTex(6), color: 0xcfe8f4, roughness: 0.3 });
  const chans = [[0.6, 34], [2.4, 30], [-2.2, 36], [-0.9, 28]].map(([a, L]) => { const m = meshBox(scene, new THREE.BoxGeometry(1.1, 0.12, 1), chanMat, [0, 0.12, 0], false); m.userData = { a, L }; m.visible = false; return m; });
  const farmers = [];
  for (let n = 0; n < 6; n++) { const p = dress(kit.person(scene, [0, 0, 0]), coatCols[(n + 2) % 6]); farmers.push(p); }
  const dzo = new THREE.Group(); scene.add(dzo);                  // a plough animal (low-poly)
  kit.box(dzo, [2.2, 1.1, 0.9], 0x3a2a20, [0, 0.7, 0]); kit.box(dzo, [0.7, 0.6, 0.6], 0x3a2a20, [1.3, 1.1, 0]);
  for (const [dx, dz] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) kit.box(dzo, [0.2, 0.7, 0.2], 0x2a1e16, [dx, 0, dz]);
  kit.box(dzo, [0.1, 0.1, 1.0], 0xe8e0cc, [1.5, 1.45, 0]);
  const plough = kit.box(dzo, [2.4, 0.12, 0.12], 0x6b5440, [-2.0, 0.5, 0]);
  // villagers at the foot of the big cone (S16)
  const gPeople = [];
  for (let n = 0; n < 8; n++) { const a = -0.3 + n * 0.22, r = 33.5 * RF + 3 + (n % 3); gPeople.push(dress(kit.person(scene, [G.x + Math.cos(a) * r, 0, G.z + Math.sin(a) * r]), coatCols[n % 6])); }

  // ---------------- frozen pond, hockey (S12-S13) ----------------
  const pondMat = new THREE.MeshStandardMaterial({ map: iceTex(13), color: 0xd6eaf4, roughness: 0.25 });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40), pondMat); pond.rotation.x = -Math.PI / 2; pond.scale.set(17, 10.5, 1); pond.position.set(PD.x, 0.06, PD.z); pond.receiveShadow = true; scene.add(pond);
  { const r = rng(61), list = []; for (let k = 0; k < 46; k++) { const a = k / 46 * Math.PI * 2; list.push({ p: [PD.x + Math.cos(a) * (17.8 + r()), 0.15, PD.z + Math.sin(a) * (11.2 + r())], s: [1.6 + r() * 1.5, 0.5 + r() * 0.5, 1.4 + r()], ry: r() * 3 }); } instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xf0f3f5, roughness: 1, flatShading: true }), list, false, new THREE.IcosahedronGeometry(0.5, 0)); }
  const goal = (x, col, face) => {
    const g = new THREE.Group(); g.position.set(x, 0.06, PD.z); scene.add(g);
    for (const z of [-1.0, 1.0]) kit.box(g, [0.1, 1.1, 0.1], col, [0, 0, z]);
    kit.box(g, [0.1, 0.1, 2.1], col, [0, 1.05, 0]);
    kit.box(g, [0.9, 0.06, 2.0], 0xffffff, [face * 0.45, 0, 0]);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); net.rotation.y = Math.PI / 2; net.position.set(face * 0.9, 0.55, 0); g.add(net);
    return g;
  };
  const GL = PD.x - 13.5, GR = PD.x + 13.5;
  goal(GL, 0x3a7bd5, -1); goal(GR, 0xf28c28, 1);
  const kids = [];
  const kidSpots = [[0, 5, 0xf28c28], [-2, -4, 0x3a7bd5], [3, 2.5, 0xf28c28], [6, -3, 0x3a7bd5], [11.5, 0.4, 0xf28c28], [-11, -3.5, 0x3a7bd5]];
  kidSpots.forEach(([dx, dz, c], n) => {
    const p = dress(kit.person(scene, [PD.x + dx, 0.06, PD.z + dz], 0.62), c);
    const st = kit.box(p, [0.07, 1.3, 0.07], 0x6b5440, [0.35, 0.05, 0.1]); st.rotation.z = 0.45;
    kids.push({ p, dx, dz, n, team: c === 0xf28c28 ? 1 : 0 });
  });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 12), kit.mat(0x111111)); scene.add(puck);
  const gusPath = new THREE.CatmullRomCurve3([[-51, -50.5], [-45, -46.5], [-39.5, -53.5], [-34, -47], [-29.5, -52.5], [-25.5, -56], [-30, -58.5], [-37, -57.5], [-43, -55.5], [-47.5, -53.2]].map(([x, z]) => V3(x, 0.06, z)), false, 'centripetal');

  // ---------------- night sky ----------------
  const stars = new THREE.Group(); scene.add(stars); stars.visible = false;
  {
    const r = rng(101), pts = [];
    for (let k = 0; k < 600; k++) { const a = r() * Math.PI * 2, e = 0.12 + r() * 1.3, R = 1700; pts.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    stars.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf4f0dc, fog: false })); moon.position.set(-600, 900, -1100); stars.add(moon);
  }
  const nightBg = canvasTex(2, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1430'); gr.addColorStop(0.6, '#1d2f55'); gr.addColorStop(1, '#2c4068'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  nightBg.wrapS = nightBg.wrapT = THREE.ClampToEdgeWrapping;
  const sacrificial = canvasTex(2, 2, (g) => { g.fillStyle = '#ccc'; g.fillRect(0, 0, 2, 2); });
  let skyBg = scene.background;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const raise = k => wings.forEach(c => { c.rotation.set(-1.1 * c.userData.side * k + 0.75 * c.userData.side * (1 - k), 0, 0); c.scale.set(1, 1, lerp(0.5, 1, k)); });
  const gStick = kit.box(gus, [0.08, 1.2, 0.08], 0x6b5440, [0.75, 0.0, 0.42]); gStick.rotation.z = 0.7; gStick.visible = false;

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx_, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx: sx_, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  const wn = {
    april: wAt(/^april/i, 0, T0(0) + 2.6), june: wAt(/^june/i, 0, T1(0) - 0.5),
    runs: wAt(/^runs/i, 1, T0(1) + 1.2),
    flood: wAt(/^flood/i, 2, T0(2) + 1.1), freeze2: wAt(/^freez/i, 2, T0(2) + 2.0), sheet2: wAt(/^sheet/i, 2, T1(2) - 0.5),
    sun3: wAt(/^sun/i, 3, T0(3) + 1.2), gone: wAt(/^gone/i, 3, T0(3) + 2.4),
    stand: wAt(/^stand/i, 4, T0(4) + 1.2), cone4: wAt(/^cone/i, 4, T0(4) + 2.6), top4: wAt(/^top/i, 4, T1(4) - 0.3),
    two: wAt(/^(two|2)/i, 5, T0(5) + 1.0), five: wAt(/^(five|5)/i, 5, T1(5) - 0.9),
    power: wAt(/^power/i, 6, T0(6) + 1.4), pump: wAt(/^pump/i, 6, T0(6) + 2.0),
    pipe7: wAt(/^pipe/i, 7, T0(7) + 0.8), high7: wAt(/^high/i, 7, T1(7) - 0.9),
    weight: wAt(/^weight/i, 8, T0(8) + 0.4), up8: wAt(/^up/i, 8, T0(8) + 2.0), bottom: wAt(/^bottom/i, 8, T1(8) - 0.3),
    night: wAt(/^night/i, 9, T0(9) + 0.2), freezing: wAt(/^freez/i, 9, T0(9) + 1.2), layer: wAt(/^layer/i, 9, T1(9) - 0.9),
    solid: wAt(/^solid/i, 10, T0(10) + 1.4), bury: wAt(/^bury/i, 10, T0(10) + 2.2),
    add: wAt(/^add/i, 11, T0(11) + 1.0), spray11: wAt(/^spray/i, 11, T1(11) - 0.8),
    hockey: wAt(/^hockey/i, 12, T1(12) - 0.9),
    shoots: wAt(/^shoot/i, 13, T0(13) + 1.4), own: wAt(/^own/i, 13, T1(13) - 0.5), goal: wAt(/^goal/i, 13, T1(13) - 0.2),
    slowly: wAt(/^slow/i, 14, T0(14) + 2.2), sowing: wAt(/^sowing/i, 14, T1(14) - 0.5),
    test: wAt(/^test/i, 15, T0(15) + 0.4), n2013: wAt(/^(two|2013)/i, 15, T0(15) + 1.3), may: wAt(/^may/i, 15, T1(15) - 0.4), mid: wAt(/^mid/i, 15, T1(15) - 0.8),
    n2019: wAt(/^(two|2019)/i, 16, T0(16) + 1.1), n33: wAt(/^(thirty|33)/i, 16, T0(16) + 3.0), seven: wAt(/^(seven|7)/i, 16, T1(16) - 2.2),
  };
  Hh(lbl('FIELDS NEED WATER: APRIL', GRN), wn.april - 0.15, T0(1), 0, YA, 0.09);
  Hh(lbl('GLACIERS MELT: JUNE', BLU), wn.june - 0.15, T0(1), 0, YB, 0.1);
  Hh(lbl('RUNS OFF UNUSED', BLU), wn.runs - 0.2, T0(2), 0, YA, 0.11);
  Hh(lbl('FLOOD + FREEZE', BLU), wn.flood - 0.1, T0(3), 0, YA, 0.11);
  Hh(lbl('ICE SHEET', WRM), wn.sheet2 - 0.2, T0(3), 0, YB, 0.12);
  Hh(lbl('MELTS FAST', ORG), wn.sun3 - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('GONE BEFORE SOWING', ORG), wn.gone - 0.1, T0(4), 0, YB, 0.1);
  Hh(lbl('STAND IT UP', YEL), wn.stand - 0.1, T0(5), 0, YA, 0.12);
  Hh(lbl('SMALL TOP IN THE SUN', WRM), wn.top4 - 0.4, T0(5), 0, YB, 0.09);
  Hh(lbl('FLAT LAYER: 2 M THICK', WRM), wn.two - 0.1, T0(6), 0, YA, 0.09);
  Hh(lbl('MELTS 5× FASTER', ORG), wn.five - 0.1, T0(6), 0, YB, 0.11);
  Hh(lbl('NO POWER', ORG), wn.power - 0.15, T0(7), 0, YA, 0.13);
  Hh(lbl('NO PUMPS', ORG), wn.pump - 0.15, T0(7), 0, YB, 0.12);
  Hh(lbl('FROM HIGH UP THE VALLEY', BLU), wn.pipe7 - 0.1, T0(8), 0, YA, 0.09);
  Hh(lbl('GRAVITY', YEL), wn.high7 - 0.1, T0(8), 0, YB, 0.13);
  Hh(lbl('WEIGHT = PRESSURE', YEL), wn.weight - 0.1, T0(9), 0, YA, 0.1);
  Hh(lbl('UP THE PIPE!', GRN), wn.up8 - 0.1, T0(9), 0, YB, 0.11);
  Hh(lbl('SPRAY FREEZES', BLU), wn.freezing - 0.15, T0(10), 0, YA, 0.11);
  Hh(lbl('LAYER BY LAYER', WRM), wn.layer - 0.3, T0(10), 0, YB, 0.11);
  Hh(lbl('PIPE FREEZES?', BLU), wn.solid - 0.2, T0(11), 0, YA, 0.11);
  Hh(lbl('BURY IT', YEL), wn.bury - 0.1, T0(11), 0, YB, 0.13);
  Hh(lbl('+ PIPE SECTION', YEL), wn.add - 0.1, T0(12), 0, YA, 0.11);
  Hh(lbl('SPRAY STAYS ON TOP', GRN), wn.spray11 - 0.3, T0(12), 0, YB, 0.09);
  Hh(lbl('ICE HOCKEY', WRM), wn.hockey - 0.2, T0(13), 0, YA, 0.12);
  Hh(lbl('OWN GOAL!', ORG), wn.own - 0.05, T0(14), 0, YA, 0.13);
  Hh(kit.bubble(scene, 'Wrong way?', [0, 0, 0], 1), wn.goal + 0.05, T0(14), 0.05, 0.26, 0.17);
  Hh(lbl('SLOW SPRING MELT', BLU), wn.slowly - 0.2, T0(15), 0, YA, 0.1);
  Hh(lbl('RIGHT ON TIME', GRN), wn.sowing - 0.3, T0(15), 0, YB, 0.11);
  Hh(lbl('FIRST TEST: 2013', YEL), wn.n2013 - 0.1, T0(16), 0, YA, 0.11);
  Hh(lbl('LASTED TO MID-MAY', GRN), wn.mid - 0.2, T0(16), 0, YB, 0.1);
  Hh(lbl('2019', WRM), wn.n2019 - 0.1, wn.seven - 0.2, 0, YB, 0.11);
  Hh(lbl('33.5 M TALL', YEL), wn.n33 - 0.1, T0(17), 0, YA, 0.12);
  Hh(lbl('≈ 7.5 MILLION LITRES', BLU), wn.seven - 0.1, T0(17), 0, YB, 0.09);
  Hh(lbl('ICE TOWERS'), T0(17) + 0.3, END + 1, 0, 1.3, 0.13);
  Hh(lbl('Ladakh, northern India', WRM), T0(17) + 0.8, T0(18), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- state functions ----------------
  const focusSun = (x, z, k = 0) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); sun.target.updateMatrixWorld(); };
  // main cone height over time
  const coneH = t => {
    if (t < T0(SN.push) + D(SN.push) * 0.75) return 0;
    if (t < T0(SN.night)) return 0.6;
    if (t < T0(SN.bury)) return lerp(1.0, 12, prog(t, T0(SN.night) + 0.1, D(SN.night) - 0.1, ease.inOut));
    if (t < T0(SN.extend)) return 12;
    if (t < T0(SN.gag1)) return lerp(12, 20, prog(t, wn.add - 0.2, T1(SN.extend) - wn.add, ease.inOut));
    if (t >= T0(SN.spring) && t < T0(SN.test)) return lerp(20, 17.5, prog(t, T0(SN.spring), D(SN.spring), ease.linear));
    return 20;
  };
  const riserTop = t => {
    if (t < T0(SN.extend)) return RISER0;
    const k1 = prog(t, wn.add - 0.1, 0.6, ease.out), k2 = prog(t, wn.add + 1.0, 0.6, ease.out);
    return RISER0 + 4 * k1 + 4 * k2;
  };
  const sprayOn = t => (t >= T0(SN.push) + D(SN.push) * 0.7 && t < T0(SN.bury)) || (t >= T0(SN.extend) && t < T0(SN.gag1));
  const gusPos = V3(0, 0, 0);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  let lastPipeK = -1;

  on(t => {
    // ---- light: day / night / golden ----
    const night = t >= T0(SN.night) && t < T0(SN.bury);
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    scene.background = sacrificial; setGolden(gold); if (scene.background !== sacrificial) skyBg = scene.background;
    scene.background = night ? nightBg : skyBg;
    scene.fog.near = 500; scene.fog.far = 2600;
    scene.fog.color.set(night ? 0x2c4068 : 0xf2f6f9).lerp(new THREE.Color(0xffe2b8), night ? 0 : gold);
    hemi.intensity = night ? 0.55 : 1.5 - 0.5 * gold;
    sun.intensity = night ? 0.8 : 2.6;
    sun.color.set(night ? 0x9fb8ff : 0xfff6e8).lerp(new THREE.Color(0xffb46b), night ? 0 : gold);
    stars.visible = night; stars.rotation.y = night ? (t - T0(SN.night)) * 0.12 : 0;
    const spring = t >= T0(SN.spring) && t < T0(SN.finale);
    fieldMat.color.copy(spring ? springField : winterField);
    popMat.color.copy(spring ? springPop : winterPop); wilMat.color.copy(spring ? springWil : winterWil);
    snowPatches.forEach(m => m.visible = !spring);
    wT.offset.set(0, -t * 0.9); chanMat.map.offset.set(0, -t * 1.2);
    // where the sun shadows should be crisp
    let fx = 0, fz = 0;
    if (t < T0(SN.stream)) { fx = 10; fz = 40; } else if (t < T0(SN.flood)) { fx = sx(0); fz = 20; } else if (t < T0(SN.nopower)) { fx = -44; fz = 40; }
    else if (t >= T0(SN.pipe) && t < T0(SN.push)) { const k = clamp((t - T0(SN.pipe)) / D(SN.pipe)); fx = lerp(40, 0, k); fz = lerp(-300, 0, k); }
    else if (t >= T0(SN.bury) && t < T0(SN.extend)) { fx = 0; fz = -30; }
    else if (t >= T0(SN.gag1) && t < T0(SN.spring)) { fx = PD.x; fz = PD.z; }
    else if (t >= T0(SN.test) && t < T0(SN.finale)) { fx = TC.x; fz = TC.z; }
    else if (t >= T0(SN.finale) && t < T0(SN.reveal)) { fx = G.x; fz = G.z; }
    else if (t >= T0(SN.follow)) { fx = GF.x; fz = GF.z; }
    focusSun(fx, fz, night ? 0 : gold);

    // ---- walkers, truck ----
    walkers.forEach(o => { const span = 300, z = -100 + ((((o.z0 + o.v * t) + 100) % span) + span) % span; o.p.position.set(o.x, gh(o.x, z) + Math.abs(Math.sin(t * 6 + o.z0)) * 0.05, z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; });
    { const z = -110 + ((t * 9) % 360); truck.position.set(51.6, gh(51.6, z), z); }

    // ---- flat sheet, flood, puddles, comparison ----
    const floodOn = t >= T0(SN.flood) && t < T0(SN.nopower);
    sheet.visible = false; flood.visible = false; sheet2.visible = false; puddles.forEach(p => p.visible = false);
    rays.forEach(r => r.visible = false); sunDisc.visible = false;
    if (floodOn) {
      if (t < T0(SN.melt)) {
        const k = prog(t, wn.flood - 0.2, 1.3, ease.out), fr = prog(t, wn.freeze2 + 0.1, 0.9, ease.inOut);
        flood.visible = fr < 0.98; flood.scale.set(21.4 * k + 0.01, 1, 17.4 * k + 0.01); flood.position.set(F1.x - 10.7 * (1 - k), 0.12, F1.z - 8.7 * (1 - k));
        sheet.visible = fr > 0.02; sheet.scale.set(1, 0.35 * fr, 1); sheet.position.set(F1.x, 0.1 + 0.175 * fr, F1.z);
      } else if (t < T0(SN.twist)) {
        const m = prog(t, wn.sun3 - 0.2, (T1(SN.melt) - wn.sun3) * 0.95, ease.inOut);
        sheet.visible = m < 0.97; sheet.scale.set(1 - 0.85 * m, 0.35 * (1 - m * 0.9), 1 - 0.8 * m); sheet.position.set(F1.x, 0.1 + 0.17 * (1 - m), F1.z);
        puddles.forEach(p => { p.visible = m > 0.1; const s = p.userData.s * clamp(m * 1.4) * (1 - 0.6 * prog(m, 0.75, 0.25)); p.scale.set(s, 1, s * 0.8); p.position.set(F1.x + p.userData.dx, 0.1, F1.z + p.userData.dz); });
        sunRays(t, [F1], m);
      } else if (t < T0(SN.compare)) {
        const k = prog(t, wn.stand - 0.3, 1.6, ease.inOut);
        sheet.visible = k < 0.98; sheet.scale.set(1 - k, 0.35, 1 - k); sheet.position.set(F1.x, 0.27, F1.z);
      } else {
        const m = prog(t, T0(SN.compare) + 0.2, D(SN.compare) - 0.2, ease.linear);
        sheet2.visible = true; sheet2.scale.set(1 - 0.78 * m, 1 - 0.7 * m, 1 - 0.72 * m); sheet2.position.set(F2.x, 0.1 + 0.5 * (1 - 0.7 * m), F2.z);
        sunRays(t, [F1, F2], m);
      }
    }
    // cone in the field (S4-S5)
    const c1On = t >= T0(SN.twist) && t < T0(SN.nopower);
    cone1.visible = c1On;
    if (c1On) {
      const k = t < T0(SN.compare) ? prog(t, wn.stand - 0.2, 1.8, ease.back) : 1;
      const m = t >= T0(SN.compare) ? prog(t, T0(SN.compare) + 0.2, D(SN.compare) - 0.2, ease.linear) : 0;
      const h = 11 * k * (1 - 0.1 * m);
      cone1.scale.set(Math.max(0.01, h), Math.max(0.01, h), Math.max(0.01, h)); cone1.rotation.y = 0.3 * k;
    }

    // ---- main cone, riser, pipe ----
    const H = coneH(t);
    coneC.visible = H > 0.01 && t >= T0(SN.push);
    if (coneC.visible) { coneC.scale.setScalar(H); coneC.rotation.y = 0; }
    const pipeOn = t >= T0(SN.nopower) && t < T0(SN.extend) || (t >= T0(SN.extend) && t < T0(SN.gag1));
    const rTop = riserTop(t);
    riser.visible = t >= T0(SN.nopower); riser.scale.set(1, rTop, 1); elbow.visible = riser.visible;
    nozzle.visible = riser.visible; nozzle.position.set(C.x, rTop, C.z);
    guys.forEach(g => { g.m.visible = riser.visible && H < 4; if (g.m.visible) { const A = V3(C.x + Math.cos(g.a) * 6, 0, C.z + Math.sin(g.a) * 6), B = V3(C.x, rTop * 0.75, C.z); setRay(g.m, A, B); g.m.scale.x = g.m.scale.z = 1; } });
    pump.visible = t >= T0(SN.nopower) && t < T0(SN.push);
    // pipe growth: S7 grows from intake to the cone; buried (hidden) after S10
    let pk = 0;
    if (t >= T0(SN.pipe)) pk = prog(t, T0(SN.pipe) + 0.1, D(SN.pipe) - 0.15, ease.inOut);
    const pipeVis = t >= T0(SN.pipe) && t < T0(SN.bury) + D(SN.bury) && !(t >= T0(SN.bury) && t > wn.bury + 1.6);
    pipe.visible = pipeVis && pk > 0.002; intake.visible = t >= T0(SN.pipe);
    if (pipe.visible) { const n = Math.round(PSEG * pk) * PRAD * 6; if (n !== lastPipeK) { lastPipeK = n; pipe.geometry.setDrawRange(0, n); } }
    const see = t >= T0(SN.push) && t < T0(SN.night);
    pipeMat.opacity = see ? 0.4 : 1; riserMat.opacity = see ? 0.4 : 1; pipeMat.depthWrite = !see; riserMat.depthWrite = !see;
    // pulses (S8): down the pipe, then up the riser
    if (see) {
      for (let k = 0; k < 60; k++) {
        const ph = ((k / 60) + (t - T0(SN.push)) * 0.55) % 1;
        if (ph < 0.72) { const q = pipeC2.getPointAt(0.82 + 0.18 * ph / 0.72); _o.position.copy(q); }
        else { _o.position.set(C.x, 0.35 + (ph - 0.72) / 0.28 * (rTop - 0.4), C.z); }
        _o.scale.setScalar(1); _o.rotation.set(0, 0, 0); _o.updateMatrix(); pulses.setMatrixAt(k, _o.matrix);
      }
      pulses.visible = true; pulses.instanceMatrix.needsUpdate = true;
      arrows.forEach((a, k) => { a.visible = t >= wn.up8 - 0.3; a.position.set(C.x + 1.3, 1.8 + k * 3 + ((t * 4) % 3), C.z + 0.6); });
    } else { pulses.visible = false; arrows.forEach(a => a.visible = false); }
    // spray
    if (sprayOn(t)) {
      spray.visible = true;
      const top = rTop + 0.55, boost = t >= T0(SN.extend) ? 1.25 : 1;
      for (let k = 0; k < NSP; k++) {
        const o = sp[k], tau = ((o.ph + t * o.rate) % 1) * 1.25;
        const r = o.vr * boost * tau, y = top + o.vy * boost * tau - 4.9 * tau * tau;
        const surf = H * (1 - r / Math.max(0.01, RF * H));
        if (y < Math.max(0.05, surf)) { spray.setMatrixAt(k, ZERO); continue; }
        _o.position.set(C.x + Math.cos(o.a) * r, y, C.z + Math.sin(o.a) * r); _o.scale.setScalar(1); _o.updateMatrix(); spray.setMatrixAt(k, _o.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    } else spray.visible = false;
    // burying (S10)
    const buryOn = t >= T0(SN.bury) && t < T0(SN.extend);
    crust.visible = buryOn && t >= wn.solid - 0.5; digger.visible = buryOn;
    if (crust.visible) { const k = prog(t, wn.solid - 0.5, 0.6, ease.out); crust.scale.set(k, 1, k); }
    const bk = buryOn ? prog(t, wn.bury - 0.1, 1.5, ease.inOut) : 0;
    mound.visible = buryOn && bk > 0.01 || (t >= T0(SN.extend) && t < T0(SN.gag1));
    if (mound.visible) { const k = buryOn ? bk : 1; mound.position.set(0, 0.0, BZ0); mound.scale.set(1.1, 0.75, (BZ1 - BZ0) * k); }
    if (buryOn) {
      for (let k = 0; k < 40; k++) {
        const c = cl[k], ct = wn.bury - 0.2 + c.t * 1.4, u = clamp((t - ct) / 0.4);
        if (u <= 0 || u >= 1 || c.z > BZ0 + (BZ1 - BZ0) * Math.min(1, bk + 0.25)) { clods.setMatrixAt(k, ZERO); continue; }
        _o.position.set(c.dx, 0.5 + 3 * (1 - u) - 0.3 * u, c.z); _o.scale.setScalar(c.s); _o.rotation.set(u * 4, u * 3, 0); _o.updateMatrix(); clods.setMatrixAt(k, _o.matrix);
      }
      clods.visible = true; clods.instanceMatrix.needsUpdate = true;
      const dz = lerp(BZ0 + 4, BZ1 - 2, bk); digger.position.set(2.0, 0, dz); digger.rotation.y = Math.PI / 2; shovel.rotation.z = 0.5 + 0.5 * Math.sin(t * 9);
    } else clods.visible = false;
    // new pipe sections (S11)
    sectionNew.visible = false; fitter.visible = false;
    if (t >= T0(SN.extend) && t < T0(SN.gag1)) {
      for (const [w0, base] of [[wn.add - 0.6, RISER0], [wn.add + 0.5, RISER0 + 4]]) {
        const u = clamp((t - w0) / 0.5);
        if (u > 0 && u < 1) { sectionNew.visible = true; sectionNew.position.set(C.x, base + 6 * (1 - ease.out(u)), C.z); sectionNew.scale.set(1.05, 4, 1.05); }
      }
      fitter.visible = true; fitter.position.set(C.x - 0.9, Math.max(0, coneH(t) - 1.6), C.z + 0.5); fitter.rotation.y = 0.4;
    }

    // ---- spring melt (S14) ----
    const springC = t >= T0(SN.spring) && t < T0(SN.test);
    chans.forEach((m, k) => {
      m.visible = springC; if (!springC) return;
      const g = prog(t, T0(SN.spring) + 0.2 + k * 0.25, 2.2, ease.out), L = m.userData.L * g, r0 = RF * H * 0.9;
      m.position.set(C.x + Math.cos(m.userData.a) * (r0 + L / 2), 0.1, C.z + Math.sin(m.userData.a) * (r0 + L / 2)); m.rotation.y = -m.userData.a + Math.PI / 2; m.scale.set(1, 1, Math.max(0.01, L));
    });
    farmers.forEach((p, k) => { p.visible = spring; if (!spring) return; const a = 0.9 + k * 0.5, r = 16 + (k % 3) * 5 + 0.9 * Math.sin(t * 0.8 + k); p.position.set(C.x + Math.cos(a) * r, 0.05, C.z + Math.sin(a) * r); p.rotation.y = -a; });
    dzo.visible = spring;
    if (spring) { const x = -24 + ((t * 1.6) % 12); dzo.position.set(x, 0.05, 22); dzo.rotation.y = 0; }
    // test cone (S15) shrinking, small in reveal
    const tOn = t >= T0(SN.test) && t < T0(SN.finale) || t >= T0(SN.reveal);
    coneT.visible = tOn;
    if (tOn) { const k = t < T0(SN.finale) ? prog(t, T0(SN.test) + 0.2, D(SN.test) - 0.1, ease.inOut) : 0; const h = 7 * (1 - 0.7 * k); coneT.scale.set(h * (1 - 0.15 * k), h, h * (1 - 0.15 * k)); }
    if (t >= T0(SN.test) && t < T0(SN.finale)) {
      const k = clamp((t - T0(SN.test)) / D(SN.test));
      sunDisc.visible = true; const a = lerp(2.6, 0.5, k); sunDisc.position.set(TC.x + Math.cos(a) * 60, 18 + Math.sin(a) * 30, TC.z - 70); sunDisc.scale.setScalar(2.6);
    }
    // big cone and villagers
    coneG.visible = !(t >= T0(SN.spring) && t < T0(SN.finale));
    gPeople.forEach((p, k) => { p.visible = t >= T0(SN.finale); p.position.y = Math.abs(Math.sin(t * 3 + k)) * 0.06; });

    // ---- hockey ----
    const hk = t >= T0(SN.gag1) && t < T0(SN.spring);
    kids.forEach(o => { o.p.visible = hk; });
    puck.visible = hk; gStick.visible = false;
    pond.material.color.set(0xd6eaf4);
    if (hk) {
      const g2 = T0(SN.gag2), dribEnd = wn.own - 0.45, cheer = wn.own;
      kids.forEach(o => {
        let x = PD.x + o.dx + 0.8 * Math.sin(t * 2 + o.n), z = PD.z + o.dz + 0.6 * Math.cos(t * 1.7 + o.n);
        const jump = t > cheer && o.team === 1 ? Math.abs(Math.sin((t - cheer) * 9)) * 0.45 : 0;
        o.p.position.set(x, 0.06 + jump, z); o.p.rotation.y = o.team ? Math.PI : 0;
        if (t >= g2 && t < dribEnd) { const gp = gusPos; o.p.rotation.y = Math.atan2(-(gp.z - z), gp.x - x); }
      });
      // Gus: waddle on, then dribble the loop, shoot, own goal
      gus.visible = true; gus.scale.setScalar(0.55); gStick.visible = true;
      let pos, face, speedy = 0;
      if (t < g2) {
        const k = prog(t, T0(SN.gag1), D(SN.gag1) * 0.9, ease.out);
        pos = V3(lerp(-58.5, -51, k), 0.06, lerp(-44, -50.5, k)); face = Math.atan2(-(-50.5 + 44), 7.5);
        puck.position.set(PD.x + 4 * Math.sin(t * 2.2), 0.1, PD.z + 2.5 * Math.cos(t * 1.6));
        if (k > 0.85) puck.position.set(lerp(puck.position.x, pos.x + 0.6, prog(t, g2 - 0.4, 0.4)), 0.1, lerp(puck.position.z, pos.z, prog(t, g2 - 0.4, 0.4)));
      } else if (t < dribEnd) {
        const u = clamp((t - g2) / (dribEnd - g2)), uu = ease.inOut(u) * 0.999;
        pos = gusPath.getPointAt(uu); const tg = gusPath.getTangentAt(uu); face = Math.atan2(-tg.z, tg.x); speedy = 1;
        puck.position.set(pos.x + tg.x * 0.6 + 0.12 * Math.sin(t * 20), 0.1, pos.z + tg.z * 0.6);
      } else {
        pos = gusPath.getPointAt(0.999); const tg = gusPath.getTangentAt(0.999); face = Math.atan2(-tg.z, tg.x);
        const u = clamp((t - dribEnd) / 0.45), A = V3(pos.x + tg.x * 0.6, 0.1, pos.z + tg.z * 0.6), B = V3(GL - 0.5, 0.1, PD.z + 0.2);
        puck.position.copy(A).lerp(B, ease.out(u));
        // after the goal: turn to camera, wings up
        const tc = prog(t, wn.own + 0.1, 0.4, ease.out); face = lerp(face, -1.2, tc);
      }
      gusPos.copy(pos);
      gus.position.set(pos.x, 0.06 + (speedy ? Math.abs(Math.sin(t * 18)) * 0.06 : Math.abs(Math.sin(t * 9)) * 0.04), pos.z);
      gus.rotation.set(0, face, 0);
      if (t > wn.own + 0.1) raise(prog(t, wn.own + 0.1, 0.35, ease.back)); else fold();
      gStick.rotation.z = 0.7 + (speedy ? 0.25 * Math.sin(t * 20) : 0) - (t > dribEnd && t < dribEnd + 0.3 ? 0.6 * Math.sin((t - dribEnd) / 0.3 * Math.PI) : 0);
      head.rotation.set(0, t > wn.own + 0.2 ? 0.5 : 0, t > wn.own + 0.2 ? 0.15 * Math.sin(t * 5) : 0);
    } else if (t >= T0(SN.follow) - 0.01) {
      gus.visible = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GF).add(V3(-2.0 * (1 - landK), 0.5 * Math.sin(landK * Math.PI), -0.3 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    } else gus.visible = false;
  });
  function sunRays(t, targets, m) {
    sunDisc.visible = true;
    const S0 = V3(targets[0].x + 60, 70, targets[0].z - 90); sunDisc.position.copy(S0); sunDisc.scale.setScalar(4.5);
    rays.forEach((r, k) => {
      const tg = targets[k % targets.length]; r.visible = true;
      const B = V3(tg.x + ((k * 5.3) % 14) - 7, 0.3, tg.z + ((k * 3.7) % 10) - 5);
      setRay(r, S0, B); r.scale.x = r.scale.z = 1 + 0.4 * Math.sin(t * 6 + k);
    });
    rayMat.opacity = 0.22 + 0.1 * Math.sin(t * 5);
  }

  // ---------------- camera ----------------
  const fA = t => lerp(0.98, 1.38, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };     // camera south (+z) of Gus, slightly east
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { cam.rotateY(0.006 * Math.sin(t * 4.7) + 0.003 * Math.sin(t * 11.3)); cam.rotateX(0.005 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const hookPos = cat([[12, 1.35, 330], [15, 1.5, 215], [17, 2.3, 110], [13, 7, 42], [6, 20, 5]]);
  const hookLook = cat([[14, 0.9, 260], [17, 1.6, 120], [12, 8, 20], [0, 45, -300], [-10, 90, -700]]);
  const coneTopLook = t => C.y + Math.max(2, coneH(t) * 0.55);
  dir
    // S0 hook: skim low up the valley past walls and poplars, rising to the glacier at the valley head
    .follow(T0(0), (t, u) => { const k = 0.9 * u + 0.1 * ease.smooth(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 74 })
    // S1 low along the stream as it runs off down the valley
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), z = lerp(-30, 40, k); return { pos: [sx(z) - 1.0, 2.4, z], look: [sx(z + 26), 0.8, z + 26] }; }, { fov: 66 })
    // S2 orbit the field as the water spreads and freezes
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(0.1, 1.5, k), R = lerp(24, 17, k); return { pos: [F1.x + Math.cos(a) * R, lerp(16, 8, k), F1.z + Math.sin(a) * R], look: [F1.x, 0, F1.z] }; }, { fov: 64 })
    // S3 low across the melting sheet, sun beams overhead
    .follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(F1.x - 26, F1.x + 4, k), lerp(2.6, 5, k), F1.z + lerp(15, 11, k)], look: [F1.x + lerp(-4, 8, k), lerp(1.2, 2.5, k), F1.z - 4] }; }, { fov: 66 })
    // S4-S5 the cone rises: low crane up, then back out to show both fields
    .follow(T0(4), (t, u) => {
      const split = (T0(5) - T0(4)) / (T0(6) - T0(4));
      if (u < split) { const k = ease.cruise(u / split), a = lerp(0.3, 1.5, k), R = lerp(19, 14, k); return { pos: [F1.x + Math.cos(a) * R, lerp(1.4, 8, k), F1.z + Math.sin(a) * R], look: [F1.x, lerp(3, 7, k), F1.z] }; }
      const k = ease.cruise((u - split) / (1 - split)), mid = (F1.x + F2.x) / 2;
      return { pos: [mid + lerp(26, -10, k), lerp(14, 10, k), F1.z + lerp(28, 30, k)], look: [mid + lerp(6, -4, k), 3, F1.z] };
    }, { fov: 64 })
    // S6 up the bare riser beside the dead pump
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); const a = lerp(0.5, 2.1, k), R = lerp(9, 6.5, k); return { pos: [C.x + Math.cos(a) * R, lerp(1.4, 14, k), C.z + Math.sin(a) * R], look: [C.x, lerp(1.5, 13, k), C.z] }; }, { fov: 62 })
    // S7 chase the pipe tip down the valley from the intake
    .follow(T0(7), (t, u) => {
      const k = prog(t, T0(7) + 0.1, D(7) - 0.15, ease.inOut), q = pipeC2.getPointAt(Math.max(0.001, Math.min(0.999, k))), q2 = pipeC2.getPointAt(Math.min(1, k + 0.05)), qb = pipeC2.getPointAt(Math.max(0, k - 0.1));
      return { pos: [q2.x + 7, Math.max(q2.y, gh(q2.x + 7, q2.z)) + 4.5, q2.z + 2], look: [lerp(q.x, qb.x, 0.3), lerp(q.y, qb.y, 0.3) + 1, lerp(q.z, qb.z, 0.3)] };
    }, { fov: 62 })
    // S8 at the riser foot through the see-through pipe, tilting up with the water
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [C.x + lerp(6.5, 7.5, k), lerp(1.6, 7, k), C.z - lerp(7.5, 5.5, k)], look: [C.x, lerp(1, 12.5, k), C.z - lerp(2, 0, k)] }; }, { fov: 64 })
    // S9 night orbit as the cone grows under the spray
    .follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, 1.3, k), R = lerp(26, 22, k); return { pos: [C.x + Math.sin(a) * R, lerp(4, 11, k), C.z + Math.cos(a) * R], look: [C.x, coneTopLook(t), C.z] }; }, { fov: 60 })
    // S10 along the trench: frost, then the soil covers the pipe
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(5.0, 3.6, k), lerp(2.4, 3.0, k), lerp(-54, -18, k)], look: [0, 0.4, lerp(-42, -6, k)] }; }, { fov: 60 })
    // S11 climb the tall cone to the new pipe sections
    .follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(0.1, 1.6, k), R = lerp(19, 16, k); return { pos: [C.x + Math.sin(a) * R, lerp(5, 23, k), C.z + Math.cos(a) * R], look: [C.x, lerp(8, 20, k), C.z] }; }, { fov: 60 })
    // S12-S13 hockey: low beside Gus, then wide over the pond, then in on Gus
    .follow(T0(12), (t, u) => {
      const g2 = T0(13);
      if (t < g2) { const k = ease.cruise(clamp((t - T0(12)) / (g2 - T0(12)))); return { pos: [gusPos.x + lerp(-4, 4, k), lerp(1.3, 1.8, k), gusPos.z + lerp(5.0, 5.5, k)], look: [gusPos.x + 1.5, 0.6, gusPos.z - 1] }; }
      const dEnd = wn.own - 0.45, k = prog(t, dEnd - 0.5, 0.9, ease.inOut), u2 = clamp((t - g2) / (T0(14) - g2));
      const P1 = V3(gusPos.x + 1.5, 3.0, gusPos.z + 6.5), L1 = V3(gusPos.x - 0.5, 0.4, gusPos.z - 1);
      const P2 = V3(lerp(-47.6, -47.9, u2), 2.5, lerp(-43.2, -43.9, u2)), L2 = V3(-51.0, 0.45, -51.6);
      return { pos: P1.lerp(P2, k).toArray(), look: L1.lerp(L2, k).toArray() };
    }, { fov: 64 })
    // S14 spring: low orbit as meltwater runs from the cone into green fields
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(0.3, 1.9, k), R = lerp(30, 22, k); return { pos: [C.x + Math.cos(a) * R, lerp(3, 8, k), C.z + Math.sin(a) * R], look: [C.x + 4, lerp(6, 8, k), C.z + 6] }; }, { fov: 62 })
    // S15 the small test cone melting through spring
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 2.2, k), R = lerp(13, 9.5, k); return { pos: [TC.x + Math.cos(a) * R, lerp(2.2, 5, k), TC.z + Math.sin(a) * R], look: [TC.x, 2.5, TC.z] }; }, { fov: 62 })
    // S16 climb the 33.5 m cone from the villagers at its foot
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-0.1, 1.1, k), R = lerp(30, 32, k); return { pos: [G.x + Math.cos(a) * R, lerp(2.0, 38, k), G.z + Math.sin(a) * R], look: [G.x, lerp(4, 30, k), G.z] }; }, { fov: 62 })
    // S17 golden hour orbit over the ice towers in the valley
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 1.25, k), R = lerp(52, 42, k), cx = -40, cz = -122; return { pos: [cx + Math.cos(a) * R, lerp(20, 25, k), cz + Math.sin(a) * R], look: [cx, 16, cz] }; }, { fov: 58 })
    // S18 Gus on the wall, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(8.75, 8.45, clamp((t - T0(18)) / (END - T0(18)))), cy = GF.y + 2.35;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.june, wn.runs, wn.gone, wn.stand, wn.two, wn.five, wn.power, wn.high7, wn.up8, wn.layer, wn.bury, wn.add, wn.own, wn.sowing, wn.n2013, wn.n33, wn.seven, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.stand + 1.2, type: 'thud' }, { t: wn.add, type: 'thud' }, { t: wn.add + 1.1, type: 'thud' }, { t: wn.own, type: 'ding' }, { t: wn.n33, type: 'thud' }, { t: T0(17) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const cones = () => [[C, coneC.visible ? coneH : () => 0], [G, t => coneG.visible ? 33.5 : 0], [F1, t => cone1.visible ? cone1.scale.y : 0], [TC, t => coneT.visible ? coneT.scale.y : 0], ...coneR.map(m => [m.position, () => m.userData.h])];
  const blocked = (p, t) => {
    if (p.y < gh(p.x, p.z) + 0.6) return 'ground';
    for (const b of occB) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    for (const [c, hf] of cones()) { const h = hf(t); if (h <= 0) continue; const dy = p.y - c.y; if (dy < h + 1 && Math.hypot(p.x - c.x, p.z - c.z) < RF * h * Math.max(0, 1 - dy / h) * 1.05 + 1.2) return 'cone'; }
    if (riser.visible && Math.hypot(p.x - C.x, p.z - C.z) < 1.2 && p.y < riserTop(t) + 1.5) return 'riser';
    for (const o of trees) if (Math.abs(p.x - o.x) < 2 && Math.abs(p.z - o.z) < 2 && p.y < gh(o.x, o.z) + o.h + 1) return 'tree';
    if (gus.visible && p.distanceTo(gus.position) < 1.2) return 'gus';
    return null;
  };
  let nBlk = 0;
  const occluders = [coneC, coneG, cone1, coneT, ...coneR];
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`ladakh: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
    if (gus.visible && !kit.isClear(occluders.filter(m => m.visible), camera.position.toArray(), gus.position.toArray(), 1.0)) console.error(`ladakh: Gus hidden at t=${t.toFixed(2)}`);
  }
  console.error(`ladakh: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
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
      console.error(`ladakh: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

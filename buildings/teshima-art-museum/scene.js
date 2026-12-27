// Teshima Art Museum: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const { groundY, H, T } = L;
  renderer.localClippingEnabled = true;

  // ======================= world =======================
  const terrain = L.buildTerrain(scene);
  const roadZ = x => 32 - L.CURV * x * x;
  kit.water(scene, [3000, 2000], [0, L.SEA_Y, 900]);
  // distant islands
  const isl = rng(41);
  for (let n = 0; n < 9; n++) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(60 + isl() * 90, 30 + isl() * 50, 7), kit.mat(n % 2 ? 0x7aa36a : 0x6d9862, { roughness: 1 }));
    m.scale.z = 0.5; m.position.set(-700 + n * 175 + isl() * 60, L.SEA_Y, 520 + isl() * 300); scene.add(m);
  }
  // hill height in the forest band (matches buildTerrain)
  const hillY = (x, z) => { const zz = z + L.CURV * x * x, zB = L.BANDS[0][1]; if (zz >= zB) return groundY(x, z); const s = Math.min(1, (zB - zz) / 260); return 25.2 + Math.pow(s, 1.3) * 70; };
  // instanced forest
  const tr = rng(7), crowns = [], trunks = [];
  for (let n = 0; n < 1400; n++) {
    const x = -430 + tr() * 860, z = -420 + tr() * 640, zz = z + L.CURV * x * x;
    const forestBand = zz < L.BANDS[0][1];
    const lateral = Math.abs(x) > 175 + 40 * tr() && zz < 177 && zz > -188;
    if (!forestBand && !lateral) continue;
    const y = hillY(x, z), s = 1.6 + tr() * 1.8;
    crowns.push({ p: [x, y + 2.4 * s, z], s: [s * 1.3, s * 1.5, s * 1.3], r: tr() * 3 }); trunks.push({ p: [x, y + 0.8 * s, z], s: [s, s, s] });
  }
  L.inst(scene, new THREE.IcosahedronGeometry(1.3, 0), kit.mat(0x4d8a43), crowns);
  L.inst(scene, new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5), kit.mat(P.trunk), trunks);
  // near trees along the terrace bunds and the plateau edge
  const nt = rng(19);
  for (let n = 0; n < 70; n++) {
    const x = -160 + nt() * 320, z = -150 + nt() * 320; const zz = z + L.CURV * x * x;
    if (Math.abs(x) < 42 && zz > -50 && zz < 48) continue;          // keep the museum terrace clear
    const band = L.BANDS.find(b => zz >= b[0] && zz < b[1]); if (!band || band[3] !== 'terrace') continue;
    const zEdge = band[1] - L.CURV * x * x - 0.8;                        // stand on the downhill lip
    kit.tree(scene, [x, band[2], zEdge], 1.1 + nt() * 0.9);
  }
  // plateau trees around the museum (frame the shell)
  for (const [x, z, s] of [[-48, -36, 1.8], [-64, 36, 1.6], [52, -34, 1.9], [60, -12, 1.5], [-62, 6, 1.7], [46, 34, 1.4], [28, -40, 1.7], [70, 12, 1.8]]) kit.tree(scene, [x, 0, z], s);
  // rice tufts (instanced) on the terraces below and above the museum
  const rt = rng(23), tufts = [];
  L.BANDS.forEach(([zA, zB, y, kind], bi) => {
    if (kind !== 'terrace') return;
    for (let zz = zA + 0.9; zz < zB - 0.6; zz += 1.35) for (let x = -120; x < 120; x += 1.35) {
      if (Math.abs(x) > 105 + 20 * Math.sin(bi)) continue;
      const fl = L.isFlooded(bi, L.cellOf(x)); if (fl && rt() < 0.45) continue;
      const s = fl ? 0.55 : 0.8 + rt() * 0.4;
      tufts.push({ p: [x + (rt() - 0.5) * 0.3, y, zz - L.CURV * x * x], s: [s, s, s], r: rt() });
    }
  });
  for (let x = -110; x < 110; x += 1.25) for (let z = -48; z < 46; z += 1.25) {
    const zz = z + L.CURV * x * x; if (zz < -44 || zz > 44) continue;
    if (L.rhoAt(x, z) < 1.06) continue;
    if (Math.abs(x + 4) < 2.2 && z > 14) continue;                      // visitor path
    if (x > 28 && Math.abs(z - roadZ(x)) < 4) continue;                  // road
    if (rt() < 0.35) continue;
    const s = 0.45 + rt() * 0.5; tufts.push({ p: [x + (rt() - 0.5) * 0.8, 0, z + (rt() - 0.5) * 0.8], s: [s, s * (0.6 + rt() * 0.6), s], r: rt() });
  }
  const tuftGeo = new THREE.ConeGeometry(0.2, 0.6, 4); tuftGeo.translate(0, 0.3, 0);
  L.inst(scene, tuftGeo, kit.mat(0x4f8c39), tufts, false);
  // farmers in straw hats
  const farmers = [], fr = rng(31);
  for (let n = 0; n < 26; n++) {
    const bi = 15 + Math.floor(fr() * 11), b = L.BANDS[bi]; if (!b || b[3] !== 'terrace') continue;
    const x = -90 + fr() * 180, z = (b[0] + b[1]) / 2 - L.CURV * x * x;
    const p = kit.person(scene, [x, b[2], z]);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.3, 10), kit.mat(0xe8cf8a)); hat.position.y = 1.78; p.add(hat);
    farmers.push(p);
  }
  // village houses on the terraces east of the museum + a few west
  const hr = rng(53);
  for (let n = 0; n < 26; n++) {
    const side = n < 18 ? 1 : -1, x = side * (78 + hr() * 90), bi = 15 + Math.floor(hr() * 8), b = L.BANDS[bi];
    if (!b) continue; const z = (b[0] + b[1]) / 2 - L.CURV * x * x;
    L.house(kit, scene, [x, b[2], z], (hr() - 0.5) * 0.3, 0.9 + hr() * 0.3);
  }
  // access road along the museum terrace (east) and the lane to the site
  for (let x = 30; x < 330; x += 10) { const s = kit.box(scene, [10.4, 0.08, 6], 0x6b6e72, [x + 5, 0.02, roadZ(x + 5)]); s.rotation.y = Math.atan(2 * L.CURV * (x + 5)); s.castShadow = false; }
  kit.box(scene, [3, 0.07, 30], 0xd8cdb4, [-4, 0.02, 30], { }).castShadow = false;   // visitor path from the road
  // sea traffic
  const boats = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [10, 1.6, 3.4], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [3.6, 2, 2.8], 0xf4f1ea, [-1.5, 1, 0]);
    const wake = kit.box(g, [16, 0.05, 2.4], 0xe8f4fa, [-13, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, z: 240 + n * 26, v: (n % 2 ? -1 : 1) * (6 + n), x0: n * 90 });
  }
  on(t => boats.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, L.SEA_Y + 0.6, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // cars on the road (early beats)
  const cars = [0, 1, 2].map(n => kit.car(scene, [0, 0, 0], P.cars[n + 1]));

  // ======================= the museum =======================
  const M = new THREE.Group(); scene.add(M);
  const ZC = 1.0;                                                             // cutaway plane z
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);
  const pourPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e4);
  const mortarPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -1e4);
  const holeU = { value: L.HOLES.map(() => new THREE.Vector4(0, 0, 0, 0)) };
  const setHoles = (k, door) => L.HOLES.forEach(([cx, cz, rx, rz], i) => holeU.value[i].set(cx, cz, i < 2 ? rx * k : rx * door, i < 2 ? rz * k : rz * door));
  const shellMat = L.holeify(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xf3f1ec, roughness: 0.55, side: THREE.DoubleSide, clippingPlanes: [cutPlane, pourPlane], clipShadows: true }), holeU);
  const shellDepth = L.holeify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), holeU);
  const shellGeo = L.domeGeo(0, { NR: 40, NS: 160 });
  { const p = shellGeo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const r = L.rhoAt(p.getX(i), p.getZ(i)), k = 0.88 + 0.12 * Math.pow(Math.max(0, 1 - r * r), 0.35); c.push(k, k, k * 0.99); } shellGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const shell = new THREE.Mesh(shellGeo, shellMat); shell.castShadow = true; shell.receiveShadow = false; shell.customDepthMaterial = shellDepth; M.add(shell);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdedad2, roughness: 0.6, side: THREE.DoubleSide, clippingPlanes: [cutPlane, pourPlane] });
  const rims = [0, 1].map(k => { const m = new THREE.Mesh(L.holeRimGeo(k), rimMat); M.add(m); return m; });
  const prof = L.profileAt(ZC, 0.25);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.7, side: THREE.DoubleSide, clippingPlanes: [pourPlane], emissive: 0x222222 });
  const shellCap = new THREE.Mesh(L.ribbonGeo(prof, ZC + 0.01, T, x => x > 27.4), capMat); M.add(shellCap);
  // soil mound + mortar skin + rebar
  const moundG = new THREE.Group(); M.add(moundG);
  const moundMat = new THREE.MeshStandardMaterial({ color: 0x8a6646, roughness: 1, flatShading: true, side: THREE.DoubleSide, clippingPlanes: [cutPlane] });
  const mound = new THREE.Mesh(L.domeGeo(-T - 0.02, { NR: 26, NS: 96, jitter: 0.5 }), moundMat); mound.castShadow = mound.receiveShadow = true; moundG.add(mound);
  const moundCap = new THREE.Mesh(L.moundCapGeo(prof, ZC + 0.005, T + 0.06), new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 1, side: THREE.DoubleSide, emissive: 0x1a1008 })); moundG.add(moundCap);
  const mortarMat = new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.8, side: THREE.DoubleSide, clippingPlanes: [cutPlane, mortarPlane] });
  const mortar = new THREE.Mesh(L.domeGeo(-T + 0.04, { NR: 30, NS: 120 }), mortarMat); mortar.receiveShadow = true; moundG.add(mortar);
  const mortarCap = new THREE.Mesh(L.ribbonGeo(prof, ZC + 0.008, 0.07, x => x > 27.4).translate(0, -T + 0.03, 0), new THREE.MeshStandardMaterial({ color: 0x9a968e, side: THREE.DoubleSide })); moundG.add(mortarCap);
  const rebarMat = new THREE.MeshStandardMaterial({ color: 0xc0432c, roughness: 0.6, clippingPlanes: [cutPlane, pourPlane] });
  const rebars = [];
  const rebarLine = pts => { if (pts.length < 4) return; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.07, 4, false); const m = new THREE.Mesh(g, rebarMat); m.userData.n = g.index.count; M.add(m); rebars.push(m); };
  for (let z = -19; z <= 19; z += 2.4) { const pts = []; for (let x = -32; x <= 33; x += 0.6) if (L.rhoAt(x, z) < 0.985) pts.push(new THREE.Vector3(x, L.shellY(x, z) - T + 0.1, z)); rebarLine(pts); }
  for (let x = -29; x <= 31; x += 2.4) { const pts = []; for (let z = -21; z <= 21; z += 0.6) if (L.rhoAt(x, z) < 0.985) pts.push(new THREE.Vector3(x, L.shellY(x, z) - T + 0.1, z)); rebarLine(pts); }
  // floor of the finished room + ghost footprint
  const floorGeo = new THREE.ShapeGeometry(L.footprintShape(0.995)); floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, kit.mat(0xf2efe8, { roughness: 0.5, emissive: 0x6a675f })); floor.position.y = 0.03; floor.receiveShadow = true; M.add(floor);
  const ghostFloor = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false })); ghostFloor.position.y = 0.06; M.add(ghostFloor);
  // light shafts through the openings
  const shafts = [0, 1].map(k => {
    const [cx, cz, rx, rz] = L.HOLES[k];
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 30, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.scale.set(rx, 1, rz); m.position.set(cx, 19, cz); M.add(m); return m;
  });

  // ---- naive version: steel columns + flat roof ----
  const steel = new THREE.Group(); M.add(steel);
  const colMat = kit.mat(0x7f8b96, { unique: true, metalness: 0.3, roughness: 0.5 });
  const cols = [];
  for (const x of [-25, -15, -5, 5, 15, 25]) for (const z of [-15, -5, 5, 15]) { const c = kit.box(steel, [0.7, H, 0.7], 0, [x, 0, z], { material: colMat }); c.userData.p = [x, z]; cols.push(c); }
  const roofGeo = new THREE.PlaneGeometry(62, 42, 31, 21); roofGeo.rotateX(-Math.PI / 2);
  const roofBase = roofGeo.attributes.position.array.slice();
  const roof = new THREE.Mesh(roofGeo, kit.mat(0xa3acb4, { unique: true, metalness: 0.25, roughness: 0.55 })); roof.material.side = THREE.DoubleSide; roof.castShadow = true; roof.receiveShadow = true; steel.add(roof);
  const roofEdge = kit.box(steel, [62.4, 0.5, 42.4], 0x8b949c, [0, H - 0.25, 0]);
  const setSag = k => { const a = roofGeo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = roofBase[i], z = roofBase[i + 2]; a[i + 1] = H - k * 2.4 * (1 - Math.pow(x / 31, 2)) * (1 - Math.pow(z / 21, 2)); } roofGeo.attributes.position.needsUpdate = true; roofGeo.computeVertexNormals(); };
  const beams = [];
  for (const x of [-24, -16, -8, 0, 8, 16, 24]) { const b = kit.box(steel, [1.2, 1, 42], 0x9aa6b0, [x, 0, 0], { center: true }); beams.push(b); }
  const roomPeople = [];
  const rp = rng(77);
  for (let n = 0; n < 16; n++) roomPeople.push(kit.person(steel, [-26 + rp() * 52, 0, -14 + rp() * 28]));
  // ---- the timber forest ----
  const posts = [], braces = [];
  for (let x = -30; x <= 31; x += 2.2) for (let z = -20; z <= 20; z += 2.2) { const r = L.rhoAt(x, z); if (r < 0.93) posts.push({ x, z, h: L.shellY(x, z) - 0.05, d: Math.hypot(x - 26, z) * 0.8 }); }
  for (let z = -18.7; z <= 19; z += 2.2) for (const y of [1.4, 2.9]) for (let x = -30; x < 31; x += 2.2) { if (L.rhoAt(x, z) < 0.93 && L.rhoAt(x + 2.2, z) < 0.93 && L.shellY(x, z) > y + 0.4 && L.shellY(x + 2.2, z) > y + 0.4) braces.push({ x: x + 1.1, y, z, d: Math.hypot(x - 26, z) * 0.8 }); }
  const postGeo = new THREE.BoxGeometry(0.2, 1, 0.2); postGeo.translate(0, 0.5, 0);
  const timberMat = kit.mat(0xc49a62);
  const postI = new THREE.InstancedMesh(postGeo, timberMat, posts.length); postI.castShadow = true; M.add(postI);
  const braceI = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), timberMat, braces.length); braceI.castShadow = true; M.add(braceI);
  const _o = new THREE.Object3D();
  let lastTimber = -1;
  const setTimber = k => {
    if (Math.abs(k - lastTimber) < 1e-4) return; lastTimber = k;
    posts.forEach((p, i) => { const g = clamp(k * 1.7 - p.d / 45); _o.position.set(p.x, 0, p.z); _o.scale.set(1, Math.max(0.001, p.h * ease.out(g)), 1); _o.updateMatrix(); postI.setMatrixAt(i, _o.matrix); });
    braces.forEach((b, i) => { const g = clamp(k * 1.7 - b.d / 45 - 0.15); _o.position.set(b.x, b.y * ease.out(g), b.z); _o.scale.set(Math.max(0.001, g), 1, 1); _o.updateMatrix(); braceI.setMatrixAt(i, _o.matrix); });
    postI.instanceMatrix.needsUpdate = true; braceI.instanceMatrix.needsUpdate = true;
  };

  // ---- site machines ----
  const exA = L.excavator(kit, scene);                       // borrow pit excavator (S8)
  const heap = new THREE.Mesh(new THREE.ConeGeometry(9, 5, 9), kit.mat(0x8a6646, { roughness: 1 })); heap.position.set(-62, 2.5, -28); heap.castShadow = true; scene.add(heap);
  const loadTruck = L.dumpTruck(kit, scene); loadTruck.position.set(-66, 0, -12); loadTruck.rotation.y = 1.2;
  const trucks = [0, 1, 2, 3].map(n => L.dumpTruck(kit, scene, [0xe8743b, 0xf2c14e, 0xe86a5c, 0x6cc3a0][n]));
  const exB = L.excavator(kit, scene, 0xf2b632); exB.scale.setScalar(0.9);    // on the mound (S9)
  const mixers = [0, 1, 2, 3, 4, 5].map(n => L.mixerTruck(kit, scene));
  // pump truck with a two-part boom
  const pump = L.dumpTruck(kit, scene, 0xf2f2f2); pump.position.set(40, 0, 16); pump.rotation.y = Math.PI; pump.userData.tip(0, false);
  pump.children.filter(o => o.isGroup).forEach(o => (o.visible = false));
  const boomA = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.32, 0xf2b632, { shadow: true }), boomB = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.26, 0xf2b632, { shadow: true });
  const hose = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.16, 0x2b2b2b);
  const exC = L.excavator(kit, scene, 0xf2b632); exC.scale.setScalar(0.62);    // digging out (S13)
  const miniTruck = L.dumpTruck(kit, scene, 0xe8743b); miniTruck.scale.setScalar(0.5);
  // workers
  const crew = []; for (let n = 0; n < 12; n++) crew.push(L.worker(kit, scene, [0, 0, 0], n % 3 ? 0xff8a2b : 0x7ad151));
  const lookUp = L.worker(kit, scene, [0, 0, 0]);
  // visitors
  const visitors = []; for (let n = 0; n < 10; n++) visitors.push(kit.person(scene, [0, 0, 0]));
  // load arrows on the section (S15)
  const arrows = [];
  const arrowGeo = new THREE.ConeGeometry(0.35, 0.9, 6); arrowGeo.rotateZ(-Math.PI / 2);
  const arrowMat = kit.mat(0xff7a2b, { unique: true, emissive: 0xff5a1b, emissiveIntensity: 0.6 });
  for (let n = 0; n < 22; n++) { const a = new THREE.Mesh(arrowGeo, arrowMat); scene.add(a); arrows.push(a); }
  const profLen = (() => { let s = 0; for (let i = 1; i < prof.length; i++) s += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]); return s; })();
  const crownI = prof.reduce((b, p, i) => (p[1] > prof[b][1] ? i : b), 0);
  const profAt = (fromCrown, side) => {           // walk along the profile from the crown toward one side
    let i = crownI, left = fromCrown;
    while (true) { const j = i + side; if (j < 0 || j >= prof.length) return { p: prof[i], dir: [side, 0] };
      const dx = prof[j][0] - prof[i][0], dy = prof[j][1] - prof[i][1], l = Math.hypot(dx, dy);
      if (left <= l) return { p: [prof[i][0] + dx * left / l, prof[i][1] + dy * left / l], dir: [dx / l, dy / l] }; left -= l; i = j; }
  };
  const spoil = [[-44, 6, 7], [42, 12, 6], [-36, 22, 4.5], [30, 26, 5]].map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r * 1.6, r, 9), kit.mat(0x8a6646, { roughness: 1 })); m.position.set(x, r / 2, z); m.castShadow = true; scene.add(m); return m; });
  const egg = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), kit.mat(0xf5ead6, { roughness: 0.5 })); egg.scale.set(1.5, 2.0, 1.5); egg.position.set(2, 2.0, 11); egg.castShadow = true; scene.add(egg);
  // droplets + pools (the artwork)
  const dropMat = new THREE.MeshStandardMaterial({ color: 0x6fb8dc, roughness: 0.05, metalness: 0.35, emissive: 0x0e2c3c });
  const dropGeo = new THREE.SphereGeometry(1, 14, 10);
  const dr = rng(88), drops = [];
  for (let n = 0; n < 60; n++) {
    const sx = -10 + dr() * 20, sz = -6 + dr() * 14, a = dr() * Math.PI * 2;
    const m = new THREE.Mesh(dropGeo, dropMat); m.castShadow = true; M.add(m);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), kit.mat(0x6c6a66)); hole.rotation.x = -Math.PI / 2; hole.position.set(sx, 0.045, sz); M.add(hole);
    drops.push({ m, sx, sz, a, r: 0.11 + dr() * 0.12, per: 2.6 + dr() * 1.6, ph: dr() * 3, len: 1.4 + dr() * 2.2, wob: (dr() - 0.5) * 1.6 });
  }
  const pools = [];
  for (const [x, z, r] of [[-1, 2, 0.9], [3.5, -1.5, 0.7], [5, 4, 1.1], [-4, -1.5, 0.6], [1.5, 6.5, 0.8]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), dropMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); m.userData.r = r; M.add(m); pools.push(m);
  }
  const gusDrop = new THREE.Mesh(dropGeo, dropMat); gusDrop.castShadow = true; M.add(gusDrop);

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;

  // ---- labels ----
  const lbl0 = kit.label(scene, '0 COLUMNS', [0, 14, -8], 5.5);
  const lbl60 = kit.label(scene, '60 m', [0, 1.5, -26], 3.2);
  const lbl40 = kit.label(scene, '40 m', [36, 4, -10], 3.2);
  const lbl45 = kit.label(scene, '4.5 m', [0, 11, 0], 4.2);
  const dimRods = [kit.rod(scene, [-31, 0.4, -23], [32, 0.4, -23], 0.25, 0xffffff), kit.rod(scene, [34, 0.4, -20], [34, 0.4, 20], 0.25, 0xffffff), kit.rod(scene, [0, 0, 0], [0, H, 0], 0.18, 0xffffff)];
  const lblSky = kit.label(scene, 'OPEN TO THE SKY', [-2, 14, -8], 3.6);
  const lblX = kit.label(scene, 'X', [0, 10, 0], 9, { color: '#ff3b2e', stroke: '#ffffff' });
  const lblBang = kit.label(scene, '!', [0, 9, 0], 7, { color: '#ff3b2e', stroke: '#ffffff' });
  const lblQ = kit.label(scene, 'MOULD?', [0, 10, 0], 4.5);
  const lblDirt = kit.label(scene, 'ISLAND DIRT', [-62, 7.2, -28], 2.4);
  const lblVol = kit.label(scene, '≈ 6,000 m³', [0, 11, 0], 5);
  const lblMortar = kit.label(scene, 'MORTAR SKIN', [-14, 8.5, 2], 2.6);
  const lblSteel = kit.label(scene, 'STEEL BARS', [12, 8.5, 2], 2.6);
  const clock = L.liveLabel(scene, [0, 13, 0], 7, { maxChars: 6 });
  const lbl25 = kit.label(scene, '25 cm', [-3, 5.75, ZC], 0.55);
  const pointer = kit.rod(scene, [-3, 5.45, ZC + 0.05], [-3, 4.62, ZC + 0.05], 0.02, 0xffffff);
  const lblCure = kit.label(scene, '5 WEEKS: CURE', [0, 9.5, 0], 3.2);
  const lblDig = kit.label(scene, '+6 WEEKS: DIG', [0, 9.5, 0], 3.2);
  const lblHold = kit.label(scene, 'NOTHING UNDER IT', [0, 8.6, 0], 2.6);
  const lblEgg = kit.label(scene, 'LIKE AN EGGSHELL', [2, 7.5, 11], 2.4);
  const lblWait = kit.bubble(scene, 'Wait!', [0, 0, 0], 0.8);
  const title = kit.label(scene, 'TESHIMA ART MUSEUM', [0, 0, 0], 6);
  const sub = kit.label(scene, 'Teshima island · Japan', [0, 0, 0], 3.6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.8);
  const allLabels = [lbl0, lbl60, lbl40, lbl45, lblSky, lblX, lblBang, lblQ, lblDirt, lblVol, lblMortar, lblSteel, clock, lbl25, lblCure, lblDig, lblHold, lblEgg, lblWait, title, sub, next];

  // ======================= helpers =======================
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, pa = a) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, pa); };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const lastCut = 1e9;

  // positions on the road
  const roadPt = (x, lane = 0) => [x, 0, roadZ(x) + lane];
  const PUMP_BASE = new THREE.Vector3(40, 3.2, 16);

  // ======================= timeline =======================
  on(t => {
    L.restoreBand();
    const gk = prog(t, T0(18) - 0.3, 1.6); setGolden(gk);
    sun.position.set(140 + 100 * gk, 140 - 80 * gk, 120);

    // ---- ghost shell (S0-S2, S6-S7), steel (S3-S5), real shell from S11 ----
    const ghostA = t >= T0(0) + 3.2 && t < T0(3), ghostB = inS(t, 6, 7), real = t >= T0(11);
    shell.visible = ghostA || ghostB || real;
    const ghost = ghostB;
    shellMat.transparent = ghost; shellMat.opacity = ghost ? 0.62 - 0.4 * prog(t, T0(6) + 2.0, 1.0) : 1; shellMat.color.setHex(ghost ? 0xa9d8ff : 0xf3f1ec); shellMat.emissive.setHex(ghost ? 0x2a5a80 : 0x3a3936); shellMat.depthWrite = !ghost; shell.castShadow = !ghost;
    rims.forEach(r => (r.visible = shell.visible && (t >= T0(2) + 0.3)));
    rimMat.transparent = ghost; rimMat.opacity = ghost ? 0.5 : 1;
    let sy = 1;
    if (ghostA) sy = prog(t, T0(0) + 3.2, 0.7, ease.back);
    if (ghostB) sy = Math.max(0.03, prog(t, T0(6) + 0.2, 1.4, ease.out));
    shell.scale.y = Math.max(0.02, sy); rims.forEach(r => (r.scale.y = shell.scale.y));
    ghostFloor.visible = ghostB;
    ghostFloor.material.opacity = 0.2 + 0.08 * Math.sin(t * 5);
    floor.visible = t >= T0(13) + D(13) * 0.6 || ghostA;
    mound.castShadow = inS(t, 9);
    const holesK = t < T0(2) ? 0 : prog(t, T0(2) + 0.2, 0.8, ease.back);
    setHoles(holesK, t >= T0(11) ? 1 : 0);
    shafts.forEach((s, k) => { s.visible = inS(t, 16, 17); s.material.opacity = inS(t, 2) ? 0.08 * prog(t, T0(2) + 0.5, 0.6) : 0.07; });
    // pour plane
    pourPlane.constant = t < T0(11) ? 1e4 : lerp(-33, 34, prog(t, T0(11) + 0.3, D(11) - 0.2, ease.linear));
    if (t >= T0(12)) pourPlane.constant = 1e4;
    // cutaway
    const cut = t >= T0(12) && t < T0(16);
    cutPlane.constant = cut ? ZC : 1e4;
    shellCap.visible = cut; capMat.emissive.setHex(0x333333);

    // ---- mound / mortar / rebar ----
    const moundOn = t >= T0(9) && t < T0(14);
    moundG.visible = moundOn;
    let my = prog(t, T0(9) + 0.3, D(9) - 0.3, ease.inOut);
    if (t >= T0(13)) my = 1 - prog(t, T0(13) + 0.4, D(13) * 0.85, ease.inOut);
    moundG.scale.y = Math.max(0.02, my);
    moundCap.visible = cut; mortarCap.visible = cut;
    mortarPlane.constant = t < T0(10) ? -1e4 : lerp(-33, 34, prog(t, T0(10), D(10) * 0.6, ease.inOut));
    mortar.visible = t >= T0(10);
    const rb = prog(t, T0(10) + D(10) * 0.35, D(10) * 0.7, ease.linear);
    rebars.forEach((m, i) => { m.visible = t >= T0(10) && t < T0(12) && rb > 0; m.geometry.setDrawRange(0, Math.floor(clamp(rb * 1.4 - (i % 9) * 0.04) * m.userData.n / 6) * 6); });

    // ---- steel scenario ----
    steel.visible = t >= T0(3) && t < T0(6) + 0.35;
    const colGrow = prog(t, T0(3) + 0.1, 1.0, ease.out);
    colMat.color.setHex(t >= T0(4) + 0.3 ? 0xd9493a : 0x7f8b96);
    cols.forEach((c, i) => {
      const drop = prog(t, T0(4) + 1.0 + (i % 12) * 0.12, 0.45, ease.in);
      c.scale.y = Math.max(0.001, colGrow * (1 - drop)); c.position.y = 0; c.visible = drop < 0.99;
    });
    const slide = prog(t, T0(3) + 0.6, 1.2, ease.out);
    roof.position.x = (1 - slide) * -80; roofEdge.position.x = roof.position.x; roofEdge.visible = !inS(t, 5, 6);
    const sag = t >= T0(5) ? prog(t, T0(5) + 0.1, 1.0, ease.out) * (1 - prog(t, T0(5) + 1.4, 0.6)) : 0;
    setSag(sag);
    const bd = prog(t, T0(5) + 1.3, 1.6, ease.out);
    beams.forEach(b => { b.visible = t >= T0(5) + 1.3 && t < T0(6); b.scale.y = Math.max(0.01, bd * 3.6); b.position.y = H - 0.25 - bd * 1.8; });
    roomPeople.forEach((p, n) => { p.visible = t >= T0(3) + 1.2; const sq = clamp(bd * 1.25); p.scale.set(1 + sq * 0.35, Math.max(0.35, 1 - sq * 0.65), 1 + sq * 0.35); p.position.x += Math.sin(t * 2 + n) * 0.01; });
    if (t >= T0(6)) { const k = 1 - prog(t, T0(6), 0.35); roof.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); } else roof.scale.set(1, 1, 1);

    // ---- timber forest ----
    const tOn = t >= T0(6) + 2.2 && t < T0(8) + 0.7;
    postI.visible = braceI.visible = tOn;
    if (tOn) setTimber(t < T0(8) ? prog(t, T0(6) + 2.2, D(7) * 0.9, ease.linear) : 1 - prog(t, T0(8), 0.6, ease.in));

    // ---- excavator at the borrow heap (S8) and near the site ----
    exA.visible = t >= T0(8) && t < T0(11);
    exA.position.set(-55, 0, -21); exA.rotation.y = 2.2;
    { const c = ((t - T0(8)) * 0.55) % 1, dig = c < 0.5, k = dig ? c / 0.5 : (c - 0.5) / 0.5;
      exA.userData.set(dig ? lerp(0, 0.05, k) : lerp(0.05, -1.6, ease.inOut(k)) * (k < 0.85 ? 1 : 1), dig ? lerp(0.15, 0.55, ease.inOut(k)) : 0.6, dig ? lerp(-1.6, -0.9, k) : -1.0, dig ? lerp(-0.4, -1.6, k) : (k > 0.8 ? 0.6 : -1.6), !dig || k > 0.6); }
    heap.visible = t >= T0(8) && t < T0(11);
    heap.scale.y = 1 - 0.25 * prog(t, T0(8), D(8) + D(9));
    loadTruck.visible = heap.visible; loadTruck.userData.tip(0, t > T0(8) + 1.5);

    // ---- dump trucks building the mound (S9) ----
    trucks.forEach((tk, n) => {
      tk.visible = inS(t, 9, 10);
      const c = ((t - T0(9)) / 3.2 + n * 0.27) % 1;           // drive in, tip, drive out
      let x, tipK = 0;
      if (c < 0.4) x = lerp(110, 38, ease.out(c / 0.4));
      else if (c < 0.7) { x = 38; tipK = Math.sin(((c - 0.4) / 0.3) * Math.PI); }
      else x = lerp(38, 110, ease.in((c - 0.7) / 0.3));
      const z = roadZ(x) - 4 - n * 3.2 + 8;
      tk.position.set(x, 0, Math.min(z, roadZ(x) + 1)); tk.rotation.y = Math.PI; tk.userData.tip(tipK, c < 0.55);
    });
    exB.visible = inS(t, 9);
    { const k = moundG.scale.y; exB.position.set(-6, Math.max(0, L.shellY(-6, 8) - T) * k, 8); exB.rotation.y = 0.6 + Math.sin(t * 0.8) * 0.4; const c = (t * 0.7) % 1; exB.userData.set(Math.sin(t * 1.3) * 0.8, 0.3 + 0.25 * Math.sin(c * 6.28), -1.1 + 0.4 * Math.sin(c * 6.28 + 1), -0.8 + 0.5 * Math.sin(c * 6.28 + 2), c > 0.5); }

    // ---- crew ----
    crew.forEach((w, n) => {
      w.visible = false;
      if (inS(t, 10)) {                    // smoothing the mound
        const x = -24 + n * 4.2 + Math.sin(t * 0.9 + n) * 1.2, z = -10 + (n % 4) * 6 + Math.cos(t * 0.7 + n) * 1.0;
        w.visible = L.rhoAt(x, z) < 0.92; w.position.set(x, L.shellY(x, z) - T + 0.04, z); w.rotation.y = n + t * 0.4;
      } else if (inS(t, 11)) {             // raking at the pour front
        const xp = pourPlane.constant, x = xp - 1.5 - (n % 3) * 1.8, z = -16 + n * 2.9 + Math.sin(t * 2 + n) * 0.6;
        w.visible = L.rhoAt(x, z) < 0.94 && n < 11; w.position.set(x, L.shellY(x, z) + 0.02, z); w.rotation.y = Math.PI / 2 + Math.sin(t * 3 + n) * 0.4;
      } else if (inS(t, 12) && n < 3) {    // standing on the crown, for scale
        const x = [-6.5, 1.5, 4][n], z = [-0.8, -0.6, -1.4][n];
        w.visible = true; w.position.set(x, L.shellY(x, z) + 0.02, z); w.rotation.y = 0.4 + n + Math.sin(t * 1.5 + n) * 0.3;
      } else if (inS(t, 13) && n < 4) {
        const x = [-14, -4, 8, 16][n], z = [-3, 0.2, -2, -0.6][n];
        w.visible = true; w.position.set(x, 0, z); w.rotation.y = 1 + n + Math.sin(t * 2 + n) * 0.5;
      }
    });
    spoil.forEach(h => (h.visible = inS(t, 13, 15)));
    if (inS(t, 14, 15)) crew.forEach((w, n) => { if (n < 6) { const x = [-16, -9, -3, 5, 11, 17][n], z = [-6, 3, -11, 2, -5, -1][n]; w.visible = true; w.position.set(x, 0.03, z); w.rotation.y = n * 1.3 + Math.sin(t + n) * 0.3; } });
    lookUp.visible = inS(t, 14, 15); lookUp.position.set(-1.5, 0.03, -2.5); lookUp.rotation.set(0, 0.6, 0);
    if (lookUp.visible) lookUp.children[1].position.set(0.08, 1.5, 0);

    // ---- the pour (S11) ----
    const pourOn = inS(t, 11);
    mixers.forEach((mx, n) => {
      mx.visible = pourOn || inS(t, 10) && n < 3;
      const x = 52 + n * 11 - ((t - T0(10)) * 1.4) % 11;
      mx.position.set(x, 0, roadZ(x) + 0.5); mx.rotation.y = Math.PI; mx.userData.spin(t + n);
    });
    pump.visible = pourOn; boomA.visible = boomB.visible = hose.visible = pourOn;
    if (pourOn) {
      const xp = clamp(pourPlane.constant - 1.0, -30, 30), zf = Math.sin((t - T0(11)) * 2.2) * 12;
      const tip = new THREE.Vector3(xp, L.shellY(xp, zf) + 6.5, zf), b = PUMP_BASE;
      const l1 = 22, l2 = 24, dv = tip.clone().sub(b), dd = Math.min(dv.length(), l1 + l2 - 0.5);
      const a1 = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
      const hor = Math.hypot(dv.x, dv.z), base = Math.atan2(dv.y, hor);
      const elbowH = Math.cos(base + a1) * l1, elbowY = Math.sin(base + a1) * l1;
      const elbow = new THREE.Vector3(b.x + dv.x / hor * elbowH, b.y + elbowY, b.z + dv.z / hor * elbowH);
      L.setRod(boomA, b.toArray(), elbow.toArray()); L.setRod(boomB, elbow.toArray(), tip.toArray());
      L.setRod(hose, tip.toArray(), [tip.x, tip.y - 5.6, tip.z]);
    }
    clock.visible = pourOn; if (pourOn) { pop(clock, t, T0(11) + 0.3); clock.userData.set(`${Math.min(22, Math.floor(prog(t, T0(11) + 0.3, D(11) - 0.4, ease.linear) * 22))} h`); }

    // ---- digging out (S13) ----
    exC.visible = inS(t, 13);
    exC.position.set(-8, 0, -2.5); exC.rotation.y = -0.4 + Math.sin(t * 0.9) * 0.5;
    { const c = (t * 0.8) % 1; exC.userData.set(Math.sin(t * 1.6) * 0.9, 0.35 + 0.2 * Math.sin(c * 6.28), -1.2 + 0.35 * Math.sin(c * 6.28 + 1), -0.9 + 0.5 * Math.sin(c * 6.28 + 2), c > 0.5); }
    miniTruck.visible = inS(t, 13);
    { const c = ((t - T0(13)) / 2.2) % 1, x = lerp(4, 44, c); miniTruck.position.set(x, 0, -0.3); miniTruck.rotation.y = 0; miniTruck.userData.tip(0, true); }

    // ---- load arrows (S15) ----
    const arOn = inS(t, 15);
    arrows.forEach((a, n) => {
      a.visible = arOn && t > T0(15) + 0.3;
      if (!a.visible) return;
      const side = n % 2 ? 1 : -1, ph = ((t - T0(15)) * 0.32 + Math.floor(n / 2) / 11) % 1;
      const { p, dir } = profAt(ph * profLen * 0.5, side);
      a.position.set(p[0], p[1] + 0.55, ZC + 0.4); a.rotation.set(0, 0, Math.atan2(dir[1], dir[0]));
      a.scale.setScalar(1.2 + 0.6 * Math.sin(ph * Math.PI));
    });
    arrowMat.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 8);
    egg.visible = arOn; if (arOn) { const k = prog(t, T0(15) + 1.2, 0.5, ease.back); egg.scale.set(1.5 * k + 0.001, 2.0 * k + 0.001, 1.5 * k + 0.001); egg.rotation.z = Math.sin(t * 3) * 0.05; }

    // ---- droplets (S16-S17) ----
    const artOn = t >= T0(16) && t < T0(18);
    drops.forEach(d => {
      d.m.visible = artOn; if (!artOn) return;
      const c = ((t + d.ph) / d.per) % 1;
      let x = d.sx, z = d.sz, s;
      if (c < 0.22) s = ease.out(c / 0.22);
      else { const k = ease.inOut((c - 0.22) / 0.78) * d.len; s = 1; x += Math.cos(d.a) * k + Math.sin(k * 1.3) * d.wob * 0.3; z += Math.sin(d.a) * k + Math.cos(k * 1.1) * d.wob * 0.3; if (c > 0.92) s = (1 - c) / 0.08; }
      const r = d.r * Math.max(0.01, s);
      d.m.position.set(x, 0.05 + r * 0.55, z); d.m.scale.set(r, r * 0.6, r);
    });
    pools.forEach((p, n) => { p.visible = artOn; const r = p.userData.r * (0.9 + 0.12 * Math.sin(t * 1.3 + n) + 0.15 * prog(t, T0(16), 4)); p.scale.set(r, r * (0.8 + 0.1 * Math.cos(t + n)), 1); });

    // ---- visitors ----
    visitors.forEach((v, n) => {
      v.visible = false; v.scale.set(1, 1, 1);
      if (t >= T0(1) && t < T0(3)) {           // walking the terrace path, for scale
        v.visible = true; const x = -6 + (n % 2) * 1.2, z = 44 - ((t * 1.3 + n * 3.1) % 22); v.position.set(x + Math.sin(n) * 3, 0, z);
      } else if (artOn && n < 5) {          // sitting quietly inside
        v.visible = true; const [x, z] = [[7, 7], [12, 5], [-13, 4], [3, 10], [-2, -9]][n]; v.position.set(x, 0.03, z); v.scale.set(1, 0.62, 1);
      } else if (t >= T0(18) && n < 8) {    // queue at the entrance at sunset
        v.visible = true; v.position.set(36 + n * 1.6, 0, 1.2 + Math.sin(n * 2) * 0.8);
      }
    });
    cars.forEach((c, n) => { c.visible = t < T0(3) || t >= T0(18); const x = 60 + ((t * (9 + n * 2) + n * 70) % 220); c.position.set(x, 0, roadZ(x) + (n % 2 ? 1.5 : -1.5)); c.rotation.y = n % 2 ? 0 : Math.PI; });
    farmers.forEach((f, n) => { f.rotation.x = 0.4 + 0.25 * Math.sin(t * 2 + n); });

    // ---- Gus (gag S17, finale S18-S19) ----
    const G = new THREE.Vector3(-6, 0.03, -3.2);
    const tl = T0(17) + 1.5;                  // landing time
    gus.visible = false; gusDrop.visible = false; gus.rotation.set(0, 0, 0);
    if (inS(t, 17)) {
      gus.visible = true;
      if (t < tl) {
        const k = prog(t, T0(17), tl - T0(17), ease.out);
        const a = new THREE.Vector3(-14, 16, -10), b = new THREE.Vector3(-9, 4.5, -6);
        const p = k < 0.55 ? a.clone().lerp(b, k / 0.55) : b.clone().lerp(G, (k - 0.55) / 0.45);
        gus.position.copy(p); gus.rotation.y = -0.6; gus.userData.flap(t, true);
      } else {
        // peck, the droplet scoots, Gus flutters after it, it scoots again
        const hop = prog(t, tl + 1.1, 0.6, ease.inOut), hop2 = 0;
        gus.position.set(G.x + hop * 1.6, G.y + Math.sin(hop * Math.PI) * 0.7, G.z + hop * 0.5);
        gus.rotation.y = -0.3; gus.userData.flap(t, hop > 0.02 && hop < 0.98);
        const peck = Math.max(0, Math.sin(clamp((t - tl - 0.3) / 0.35) * Math.PI)) + Math.max(0, Math.sin(clamp((t - tl - 1.8) / 0.35) * Math.PI));
        gus.rotation.z = -peck * 0.45;
      }
      gusDrop.visible = true;
      const r1 = prog(t, tl + 0.45, 0.8, ease.out) * 1.8, r2 = prog(t, tl + 1.95, 0.9, ease.out) * 2.6;
      gusDrop.position.set(G.x + 1.25 + r1 + r2, 0.05 + 0.2 * 0.55, G.z + 0.35 + (r1 + r2) * 0.3); gusDrop.scale.set(0.2, 0.12, 0.2);
    }
    const PERCH = new THREE.Vector3(-9.5, L.shellY(-9.5, -10.9) + 0.02, -10.9);
    if (t >= T0(18) + 1.2) {
      gus.visible = true;
      const k = prog(t, T0(18) + 1.2, T0(19) - T0(18) - 1.3, ease.out);
      gus.position.set(PERCH.x + lerp(-40, 0, k), PERCH.y + lerp(26, 0, k), PERCH.z + lerp(-30, 0, k));
      if (k < 1) gus.rotation.y = 0.7; else { const c = finalCam(Math.max(t, T0(19))); gus.rotation.y = -Math.atan2(c.pos[2] - gus.position.z, c.pos[0] - gus.position.x) - 1.05 + Math.sin(t * 2.2) * 0.1; }
      gus.userData.flap(t, k < 0.99 || (t > T0(19) + 0.3 && Math.sin((t - T0(19)) * 4.2) > 0.1));
      if (k >= 1) { gus.rotation.z = Math.max(0, Math.sin(t * 3.4)) * 0.12; }
      if (k >= 1) gus.children.forEach(o => { if (o.userData.side) o.rotation.x *= 0.45; });
    }

    // ---- labels ----
    show(lbl0, t, T0(0) + 3.6, T0(1));
    const dimOn = inS(t, 1);
    dimRods.forEach((r, n) => { r.visible = dimOn; if (dimOn) kit.growRod(r, prog(t, T0(1) + 0.3 + n * 1.1, 0.6, ease.out)); });
    if (dimOn) dimRods.forEach((r, n) => { r.scale.y = Math.max(1e-3, r.userData.len * prog(t, T0(1) + 0.3 + n * 1.1, 0.6, ease.out)); });
    show(lbl60, t, T0(1) + 0.5, T0(2)); show(lbl40, t, T0(1) + 1.5, T0(2)); show(lbl45, t, T0(1) + 2.7, T0(2));
    show(lblSky, t, T0(2) + 0.8, T0(3));
    show(lblX, t, T0(4) + 0.3, T0(5));
    show(lblBang, t, T0(5) + 1.6, T0(6));
    show(lblQ, t, T0(6) + 1.6, T0(7));
    show(lblDirt, t, T0(8) + 0.6, T0(8) + 2.3);
    show(lblVol, t, T0(9) + 1.2, T0(10));
    show(lblMortar, t, T0(10) + 0.3, T0(10) + 1.5); show(lblSteel, t, T0(10) + 1.5, T0(11));
    show(lbl25, t, T0(12) + 1.0, T0(13)); pointer.visible = lbl25.visible;
    show(lblCure, t, T0(13) + 0.2, T0(13) + D(13) * 0.5); show(lblDig, t, T0(13) + D(13) * 0.5, T0(14));
    show(lblHold, t, T0(14) + 1.0, T0(15));
    show(lblEgg, t, T0(15) + 1.4, T0(16));
    show(lblWait, t, tl + 1.0, T0(18)); if (lblWait.visible) lblWait.position.copy(gusDrop.position).add(new THREE.Vector3(-0.6, 1.5, 0));
    title.position.set(-6, 21, -12); sub.position.set(-6, 12.4, -12);
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));
    show(next, t, T0(19) + 0.5, 1e9);
    if (next.visible) { const c = finalCam(t), hd = gus.localToWorld(new THREE.Vector3(0.68, 1.25, 0)); next.position.copy(hd).addScaledVector(c.right, 0.45).add(new THREE.Vector3(0, 0.05, 0)); }
  });

  // final shot geometry, shared by the camera and the "Next?" bubble
  function finalCam(t) {
    const u = clamp((t - T0(19)) / (END - T0(19))), p = gus.position.clone().add(new THREE.Vector3(0, 0.7, 0));
    const d = lerp(11.6, 10.0, u), a = -0.55 + 1.35 * u;
    const pos = new THREE.Vector3(p.x + Math.sin(a) * d, p.y + 0.3 * d, p.z - Math.cos(a) * d);
    const v = p.clone().sub(pos).normalize(), right = v.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const w = v.clone().applyAxisAngle(right, Math.atan(0.44 * Math.tan(THREE.MathUtils.degToRad(25))));
    return { pos: pos.toArray(), look: pos.clone().add(w.multiplyScalar(10)).toArray(), right };
  }

  // ======================= camera =======================
  const dir = L.avoidBand(L.withFollow(new Director(camera, { push: 0.18, drift: 0.3 })), scene);
  const V = (...a) => new THREE.Vector3(...a);
  // S0: low fast flight up the terraces, rising to reveal the museum terrace
  const hookPos = new THREE.CatmullRomCurve3([V(-42, -13.8, 172), V(-27, -8.6, 132), V(-14, -3.2, 94), V(-7, 5.5, 70), V(-3, 13, 56)]);
  const hookLook = new THREE.CatmullRomCurve3([V(-31, -16.5, 140), V(-17, -11, 100), V(-6, -5, 62), V(-2, -1, 30), V(0, 1, 0)]);
  dir.follow(0, (t, u) => { const k = clamp(t / T0(1)); const e = k < 0.55 ? k * 0.62 / 0.55 : 0.62 + 0.38 * ease.out((k - 0.55) / 0.45); return { pos: hookPos.getPoint(e).toArray(), look: hookLook.getPoint(e).toArray() }; });
  dir.add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 50, radius2: 40, height: 10, height2: 6.5, a0: 2.2, a1: 3.7, lookY: 1 }, push: 0 });
  dir.add({ t0: T0(2), from: { pos: [-34, 22, -34], look: [-2, 1, -2] }, to: { pos: [-6, 15, -27], look: [2, 1, 2] }, push: 0.05 });
  dir.add({ t0: T0(3), orbit: { center: [0, 2, 0], radius: 58, radius2: 44, height: 16, height2: 9, a0: -1.0, a1: 0.45, lookY: 1 }, push: 0 });
  dir.add({ t0: T0(5), from: { pos: [-16, 2.8, 54], look: [0, 2.0, 0] }, to: { pos: [4, 1.8, 34], look: [1, 1.5, 0] }, push: 0.04, drift: 0.15 });
  dir.follow(T0(6), (t, u) => {
    const ta = T0(7) + 0.4;
    if (t < ta) { const k = ease.inOut(clamp((t - T0(6)) / (ta - T0(6)))); return { pos: [lerp(46, 23, k), lerp(16, 2.15, k), lerp(52, 0.9, k)], look: [lerp(0, -2, k), lerp(2, 2.1, k), lerp(0, 0.9, k)] }; }
    const k = clamp((t - ta) / (T0(8) - ta)), x = 23 - 33 * (0.35 * k + 0.65 * k * k * (3 - 2 * k) * 0 + 0.65 * k);
    return { pos: [x, 2.15, 0.9], look: [x - 12, 2.0 + 0.3 * Math.sin(t * 1.5), 0.9 + 2.5 * Math.sin(t * 0.8)] };
  });
  dir.add({ t0: T0(8), orbit: { center: [-56, 1.5, -21], radius: 15, radius2: 10, height: 5, height2: 3.2, a0: 0.9, a1: 2.3, lookY: 0.5 }, push: 0 });
  dir.add({ t0: T0(9), orbit: { center: [10, 0, 6], radius: 52, radius2: 40, height: 13, height2: 8, a0: 1.35, a1: 0.35, lookY: 1.5 }, push: 0 });
  dir.add({ t0: T0(10), from: { pos: [-34, 7.5, 17], look: [-14, 3, 1] }, to: { pos: [4, 8, 17], look: [18, 3, -1] }, push: 0, drift: 0.05 });
  dir.add({ t0: T0(11), from: { pos: [56, 17, 44], look: [0, 2, 0] }, to: { pos: [38, 11, 38], look: [-4, 2, -1] }, push: 0 });
  dir.add({ t0: T0(12), from: { pos: [-11, 6.4, 12], look: [-2.5, 4.1, ZC] }, to: { pos: [-4.2, 4.9, 4.2], look: [-2.8, 4.25, ZC] }, push: 0, drift: 0.12 });
  dir.add({ t0: T0(13), from: { pos: [12, 17, 26], look: [2, 0, -6] }, to: { pos: [-4, 13, 21], look: [-3, 0, -6] }, push: 0 });
  dir.add({ t0: T0(14), from: { pos: [-28, 4.2, 26], look: [-9, 3.0, -2] }, to: { pos: [22, 4.8, 28], look: [5, 3.0, -2] }, ease: ease.linear, push: 0.05, drift: 0.1 });
  // S16: down through the big opening, then glide across the floor
  const O = L.HOLES[0];
  dir.follow(T0(16), (t, u) => {
    const k = 0.35 * u + 0.65 * ease.inOut(u);
    return { pos: [lerp(-11, 7, k), lerp(0.7, 0.55, k), lerp(6.5, 6, k)], look: [lerp(-2, 1, k), 0.1, lerp(0, 0.5, k)] };
  });
  // S17: inside, watch Gus come down through the opening
  dir.follow(T0(17), (t, u) => {
    const tl = T0(17) + 1.5, gp = gus.position;
    const pos = [lerp(-0.5, -1.2, u), lerp(1.3, 0.9, u), lerp(3.6, 1.6, u)];
    const k = prog(t, T0(17), 1.6, ease.inOut);
    const look = [lerp(-9, gp.x, k), lerp(4.6, gp.y + 0.4, k), lerp(-6, gp.z, k)];
    return { pos, look };
  });
  dir.add({ t0: T0(18), from: { pos: [-44, 19, -112], look: [0, 3, 0] }, to: { pos: [-26, 8.5, -58], look: [-2, 4, 2] }, ease: ease.inOut, push: 0, drift: 0.12 });
  // S19: push toward Gus perched on the shell; keep him in the lower third, out of the caption band
  dir.follow(T0(19), (t, u) => { const c = finalCam(t); return { pos: c.pos, look: c.look }; });

  // punches on punchlines and numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(4), T0(8), T0(14), at(/^40$/), at(/^60/), at(/^6$|^6,/), at(/^22/), at(/^25/), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 3.6, T0(1) + 0.5, T0(1) + 1.5, T0(1) + 2.7, T0(2) + 0.8, T0(4) + 0.3, T0(6) + 1.6, T0(8) + 0.9, T0(9) + 1.2, T0(10) + 0.3, T0(10) + 1.4, T0(11) + 0.3, T0(12) + 1.0, T0(13) + 0.2, T0(15) + 1.4, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  [T0(4) + 1.2, T0(4) + 1.8, T0(5) + 2.4, T0(9) + 1.6, T0(9) + 2.8].forEach(t => sfx.push({ t, type: 'thud' }));
  sfx.push({ t: T0(8), type: 'ding' }, { t: T0(15) + 1.4, type: 'ding' }, { t: T0(17) + 1.5 + 1.0, type: 'pop' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  allLabels.forEach(o => (o.visible = false));
  console.error(`teshima: ${posts.length} posts, ${braces.length} braces, ${tufts.length} tufts, ${crowns.length} trees, ${rebars.length} rebars`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

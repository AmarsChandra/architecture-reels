// NDSM shipyard crane — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the crane stands on the quay at the origin (rails along x at z = ±5), the river is to -z
// (quay edge z = -16, far bank z = -200 with the old city), the slipway with a ship lies at x = 30, the big
// yard hall to -x. Tower lattice 9–42 m, three suites stacked at 27 / 32 / 37 m, slewing top from 42 m
// (machine house roof deck ~48 m, mast apex ~55 m). Jib points +x by default.
import { withFollow, hudPlace, aimAt, soldier, instBoxes, waterTexture, concreteTexture, glassTexture, grassTexture } from './lib.js';

// weathered crane steel: orange-brown blotches, dark pits and paint flecks (no long streaks, so it does not read as wood)
function rustTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); let sd = 77; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#8c4a2c'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 220; k++) { const v = R(); g.fillStyle = v < 0.35 ? `rgba(70,32,20,${0.25 + R() * 0.3})` : v < 0.75 ? `rgba(196,104,52,${0.25 + R() * 0.35})` : `rgba(120,110,100,${0.2 + R() * 0.25})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 3 + R() * 16, 3 + R() * 12, R() * 3, 0, 6.3); g.fill(); }
  for (let k = 0; k < 1600; k++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(50,22,14,0.6)' : 'rgba(220,140,80,0.5)'; g.fillRect(R() * 256, R() * 256, 1.5 + R() * 2, 1.5 + R() * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140 }); sun.shadow.camera.updateProjectionMatrix();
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
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const LAST = S.length - 1, TITLE = S.length - 2;
  const R = rng(23);
  const E = ease;

  // ---------------- key word times ----------------
  const wClosed = wAt(/closed/i, 0, 0.5), w50a = wAt(/50|fifty/i, 0, 1.6), wRiver0 = wAt(/river/i, 0, 3.2), wJob = wAt(/job/i, 0, 4.6);
  const w1950 = wAt(/195|fifties/i, 1, 0.7), wSwung = wAt(/swung/i, 1, 2.7), w40t = wAt(/40|forty/i, 1, 3.0), wShips = wAt(/ships/i, 1, 4.6);
  const wShut = wAt(/shut/i, 2, 0.5), w1984 = wAt(/1984|nineteen/i, 2, 1.0), wIdle = wAt(/idle/i, 2, 2.9), w30 = wAt(/30|thirty/i, 2, 3.8);
  const wScrap = wAt(/scrap/i, 3, 2.4), wCut = wAt(/cut/i, 3, 1.9);
  const wMonument = wAt(/monument/i, 4, 2.3), wSkyline = wAt(/skyline/i, 4, 3.4);
  const wTwist = wAt(/twist/i, 5, 0.3), wMove = wAt(/move/i, 5, 2.1), wPeople = wAt(/people/i, 5, 2.3);
  const wFrame6 = wAt(/frame/i, 6, 2.3), wBuilding6 = wAt(/building/i, 6, 3.2);
  const wThree = wAt(/three|^3/i, 7, 0.4), w35 = wAt(/35/i, 7, 2.7), w40 = wAt(/^40/i, 7, 3.6), w45 = wAt(/45/i, 7, 4.2);
  const wTwo = wAt(/two|^2/i, 8, 0.6), wLiving = wAt(/living/i, 8, 1.7), wBed = wAt(/bed/i, 8, 3.3);
  const wRain = wAt(/rain/i, 9, 0.6), wEaten = wAt(/eaten/i, 9, 2.0), wSteel = wAt(/steel/i, 9, 2.8);
  const wApart = wAt(/apart/i, 10, 2.0), wShipIt = wAt(/^ship$/i, 10, 2.6), wNorth = wAt(/north/i, 10, 4.0), wRestore = wAt(/restore/i, 10, 4.5);
  const w2014 = wAt(/2014|twenty/i, 11, 0.1), wLifted = wAt(/lifted/i, 11, 2.3), wSpot = wAt(/spot/i, 11, 3.5);
  const wFun = wAt(/fun/i, 12, 0.3), wWindows = wAt(/windows/i, 12, 1.5), wViews = wAt(/views/i, 12, 2.7), wCity = wAt(/city/i, 12, 3.9);
  const wLadders = wAt(/ladders/i, 13, 1.6), wBolt = wAt(/bolt/i, 13, 2.6), wLift = wAt(/lift/i, 13, 3.0), wTower13 = wAt(/tower/i, 13, 4.3);
  const wClaw = wAt(/claw/i, 14, 2.0), wArcade = wAt(/arcade/i, 14, 1.6), wWins = wAt(/wins/i, 14, 3.2), wSuitcase = wAt(/suitcase/i, 14, 3.7), wTeddy = wAt(/teddy/i, 14, 5.1);
  const wFinale = wAt(/finale/i, 15, 0.4), wTub = wAt(/tub/i, 15, 3.0), w50t = wAt(/50|fifty/i, 15, 3.7);

  // ---------------- materials ----------------
  const rustBase = rustTexture(THREE);
  const rustT = (rx, ry) => { const t = rustBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; };
  const steelRust = new THREE.MeshStandardMaterial({ color: 0xa4552e, roughness: 0.92, metalness: 0.15 });
  const steelFresh = new THREE.MeshStandardMaterial({ color: 0x8e3b25, roughness: 0.55, metalness: 0.35 });
  const houseRust = new THREE.MeshStandardMaterial({ map: rustT(2, 1), color: 0xe8d8cc, roughness: 0.85, metalness: 0.2 });
  const houseFresh = new THREE.MeshStandardMaterial({ color: 0x9a4228, roughness: 0.55, metalness: 0.3 });
  const darkSteel = kit.mat(0x2e3034, { roughness: 0.6, metalness: 0.4 });
  const concBase = concreteTexture();
  const concT = (rx, ry) => { const t = concBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; };
  const quayMat = new THREE.MeshStandardMaterial({ map: concT(1, 1), color: 0xffffff, roughness: 0.95 });
  const glassTex = glassTexture(); glassTex.repeat.set(3, 2);
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, color: 0xcfe8f6, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const warmMat = kit.mat(0xffd9a0, { emissive: 0xffb860, emissiveIntensity: 0.35 });
  const waterTex = waterTexture(); waterTex.repeat.set(1 / 9, 1 / 9);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xa8c8d4, roughness: 0.3, metalness: 0.15 });

  // instanced beams between points: list of [a, b, w]
  const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
  function beams(parent, material, list, vary = false) {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, Math.max(1, list.length));
    const d = new THREE.Object3D();
    list.forEach(([a, b, w], i) => {
      const A = V3(...a), B = V3(...b), dir = B.clone().sub(A), L = dir.length();
      d.position.copy(A).add(B).multiplyScalar(0.5); d.quaternion.setFromUnitVectors(_up, dir.normalize()); d.scale.set(w, L, w); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    if (vary) { const col = new THREE.Color(); list.forEach((_, i) => { const v = 0.78 + R() * 0.34; m.setColorAt(i, col.setRGB(v, v * (0.92 + R() * 0.1), v * (0.88 + R() * 0.12))); }); m.instanceColor.needsUpdate = true; }
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const craneMeshes = [], houseMeshes = [];
  const steel = m => { craneMeshes.push(m); return m; };
  const setFresh = f => { if (typeof blisters !== 'undefined') blisters.visible = !f; craneMeshes.forEach(m => (m.material = f ? steelFresh : steelRust)); houseMeshes.forEach(m => (m.material = f ? houseFresh : houseRust)); };

  // ================= GROUND, RIVER, QUAY =================
  const QZ = -16, FAR = -200, WY = -1.4;
  const ground = new THREE.Group(); scene.add(ground);
  const gPlane = (x0, x1, z0, z1, mat, y = 0) => { const w = x1 - x0, d = z1 - z0; const g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / 50)), Math.max(1, Math.round(d / 50)));
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + (x0 + x1) / 2) / 8, (p.getY(i) - (z0 + z1) / 2) / 8);
    const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; ground.add(m); return m; };
  gPlane(-2500, 2500, QZ, 2500, quayMat);
  const grassTex = grassTexture(); grassTex.repeat.set(1 / 6, 1 / 6);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 });
  gPlane(-2500, 2500, -2500, FAR, grassMat);
  gPlane(-2500, 2500, FAR, FAR + 14, quayMat, 0.02);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(5000, -FAR + QZ + 40), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(0, WY, (FAR + QZ) / 2); water.receiveShadow = true; scene.add(water);
  kit.box(scene, [5000, 4, 1.2], 0x6f6a62, [0, -4, QZ - 0.6]);           // quay wall
  kit.box(scene, [5000, 4, 1.2], 0x6f6a62, [0, -4, FAR + 0.6]);
  // bollards along the quay edge
  for (let x = -120; x <= 140; x += 9) { if (x > 18 && x < 44) continue; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 8), kit.mat(0x2a2a2a)); b.position.set(x, 0.4, QZ + 1.0); b.castShadow = true; scene.add(b); }
  // crane rails
  for (const z of [-5, 5]) for (const dz of [-0.6, 0.6]) kit.box(scene, [400, 0.18, 0.16], 0x5a5c60, [0, 0, z + dz]);
  // asphalt lanes and painted lines on the quay
  gPlane(-300, 300, 20, 28, kit.mat(0x6e6e70), 0.02);
  for (let x = -300; x < 300; x += 8) kit.box(scene, [3.5, 0.03, 0.25], 0xf2f2f2, [x, 0.02, 24]);

  // ================= SLIPWAY + SHIP =================
  const SLX = 30, SLOPE = 0.045;
  const slip = new THREE.Group(); slip.position.set(SLX, 0, 10); slip.rotation.x = -SLOPE; scene.add(slip);
  kit.box(slip, [16, 1.2, 110], 0x9a958c, [0, -1.0, -30], { material: new THREE.MeshStandardMaterial({ map: concT(2, 12), color: 0xffffff, roughness: 0.95 }) });
  for (let z = -80; z < 24; z += 4) kit.box(slip, [12, 0.3, 0.5], 0x5a4632, [0, 0.2, z]);
  // hull: pointed bow toward the river (-z)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-5, 24); hullShape.lineTo(5, 24); hullShape.lineTo(5, -14); hullShape.quadraticCurveTo(4.5, -21, 0, -26); hullShape.quadraticCurveTo(-4.5, -21, -5, -14); hullShape.lineTo(-5, 24);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 7.5, bevelEnabled: false }); hullGeo.rotateX(-Math.PI / 2); // shape y -> -z, extrude -> +y
  hullGeo.scale(1, 1, -1); hullGeo.computeVertexNormals();
  const ship = new THREE.Group(); scene.add(ship);
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x3d4650, roughness: 0.7, metalness: 0.2, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(hullGeo, hullMat); hull.castShadow = true; hull.receiveShadow = true; ship.add(hull);
  const redBot = new THREE.Mesh(hullGeo, kit.mat(0xa8382a)); redBot.scale.set(1.004, 0.32, 1.004); redBot.position.y = -0.02; ship.add(redBot);
  kit.box(ship, [9.6, 0.3, 37], 0x8a8f94, [0, 7.5, 5]);                 // deck
  for (let z = -10; z < 22; z += 4) kit.box(ship, [0.2, 1, 0.2], 0xdddddd, [4.7, 7.8, z]);
  const shipBlocks = [kit.box(ship, [8, 3, 6], 0xc0562c, [0, 7.8, 16]), kit.box(ship, [8, 3, 6], 0xc0562c, [0, 7.8, 10])];
  const SHIP0 = V3(SLX, 0.9, 10);
  ship.position.copy(SHIP0); ship.rotation.x = -SLOPE;
  const loadBlock = kit.box(scene, [8, 3, 6], 0xc0562c, [0, 0, 0], { center: true });   // the 40 t block on the hook (S1)
  const welders = [], sparks = [];
  for (let k = 0; k < 3; k++) { const w = soldier(kit, ship, [-3 + k * 3, 7.65, -4 - k * 4], 0x3a5a8a, k * 2, { hat: true }); w.rotation.y = k * 1.3; welders.push(w); }

  // ================= YARD BUILDINGS + CITY =================
  // big yard hall with sawtooth roof
  const hall = new THREE.Group(); hall.position.set(-80, 0, 45); scene.add(hall);
  { const hm = new THREE.MeshStandardMaterial({ map: rustT(4, 2), color: 0xb8b0a8, roughness: 0.9 });
    kit.box(hall, [80, 22, 50], 0, [0, 0, 0], { material: hm });
    for (let x = -36; x <= 36; x += 8) { const r = kit.box(hall, [8, 4, 50], 0x6a6e72, [x, 22, 0]); r.rotation.z = 0.35; }
    for (let x = -36; x <= 36; x += 8) kit.box(hall, [5, 8, 0.3], 0x2a3440, [x, 6, -25.1]);
    kit.box(hall, [14, 14, 0.3], 0x3a3530, [20, 0, -25.2]); }
  kit.box(scene, [30, 12, 18], 0x9a9a92, [-30, 0, 70]); kit.box(scene, [24, 9, 14], 0xa89080, [10, 0, 92]);
  kit.box(scene, [20, 16, 16], 0x8c847a, [80, 0, 88]); kit.box(scene, [26, 7, 12], 0xb0a89c, [-10, 0, 95]);
  // second old crane far down the quay (context)
  const c2 = new THREE.Group(); c2.position.set(-160, 0, -6); scene.add(c2);
  beams(c2, kit.mat(0x6a4a3a), [[[-2, 0, -2], [-1.5, 30, -1.5], 0.6], [[2, 0, -2], [1.5, 30, -1.5], 0.6], [[-2, 0, 2], [-1.5, 30, 1.5], 0.6], [[2, 0, 2], [1.5, 30, 1.5], 0.6], [[-10, 31, 0], [40, 31, 0], 1.2]]);
  kit.box(c2, [7, 4, 5], 0x6a4a3a, [0, 30, 0]);
  // far bank: old city waterfront of narrow gabled houses
  { const list = [], cols = [0x8a4030, 0x5a3a2a, 0x3a2a22, 0x9a5a3a, 0x6e4636, 0xcfc4b0, 0x4a3a32]; let x = -500;
    while (x < 500) { const w = 5 + R() * 3, h = 10 + R() * 7, c = cols[(R() * cols.length) | 0], z = FAR - 22 - R() * 2;
      list.push({ p: [x + w / 2, h / 2, z], s: [w - 0.3, h, 10], c }); list.push({ p: [x + w / 2, h + 1.4, z + 4.8], s: [w * 0.62, 2.8, 0.5], c }); list.push({ p: [x + w / 2, h + 3.2, z + 4.8], s: [w * 0.3, 1.2, 0.5], c });
      for (let fl = 0; fl < 3; fl++) list.push({ p: [x + w / 2, 3 + fl * 3.2, z + 5.05], s: [w * 0.6, 1.5, 0.12], c: 0xf4efe4 });
      x += w; }
    instBoxes(scene, kit.mat(0xffffff), list); }
  kit.city(scene, [-500, -430, 500, FAR - 36], { seed: 5, minH: 10, maxH: 34, cell: 20, fill: 0.85 });
  for (let k = 0; k < 40; k++) kit.tree(scene, [-300 + k * 15 + R() * 6, 0, FAR - 10], 1.6);

  // ================= THE CRANE =================
  const TY = 42;                      // tower top
  const crane = new THREE.Group(); scene.add(crane); let upperBraces = null;
  const L0 = []; { const L = L0, w = 0.9;
    // portal legs and frame
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push([[sx * 5, 0.9, sz * 5], [sx * 3, 9, sz * 3], w]);
    for (const s of [-1, 1]) { L.push([[-3, 9, s * 3], [3, 9, s * 3], 0.7]); L.push([[s * 3, 9, -3], [s * 3, 9, 3], 0.7]);
      L.push([[-5, 1.4, s * 5], [5, 1.4, s * 5], 0.5]); L.push([[s * 5, 1.4, -5], [s * 5, 1.4, 5], 0.5]);
      L.push([[-5, 1.4, s * 5], [3, 9, s * 3], 0.35]); L.push([[5, 1.4, s * 5], [-3, 9, s * 3], 0.35]);
      L.push([[s * 5, 1.4, -5], [s * 3, 9, 3], 0.35]); L.push([[s * 5, 1.4, 5], [s * 3, 9, -3], 0.35]); }
    // tower: corner columns, rings and zigzag braces
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push([[sx * 3, 9, sz * 3], [sx * 3, TY, sz * 3], 0.55]);
    const P = 3.3; let k = 0; const LU = [];
    for (let y = 9; y < TY - 0.1; y += P, k++) {
      const y1 = Math.min(TY, y + P); const L = y >= 26 ? LU : L0;
      for (const s of [-1, 1]) { L.push([[-3, y1, s * 3], [3, y1, s * 3], 0.3]); L.push([[s * 3, y1, -3], [s * 3, y1, 3], 0.3]);
        const f = k % 2 ? 1 : -1;
        L.push([[-3 * f, y, s * 3], [3 * f, y1, s * 3], 0.22]); L.push([[s * 3, y, -3 * f], [s * 3, y1, 3 * f], 0.22]); }
    }
    steel(beams(crane, steelRust, L0, true)); upperBraces = steel(beams(crane, steelRust, LU, true));
    // bogies on the rails
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = steel(kit.box(crane, [3.2, 1.0, 1.4], 0, [sx * 5, 0.15, sz * 5], { material: steelRust }));
      for (const dx of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 12), darkSteel); wh.rotation.x = Math.PI / 2; wh.position.set(sx * 5 + dx * 1.0, 0.45, sz * 5); crane.add(wh); } }
    // internal ladder (rungs) up the +z face
    const rungs = []; for (let y = 9.5; y < TY; y += 0.6) rungs.push({ p: [1.6, y, 2.75], s: [0.7, 0.06, 0.06] });
    instBoxes(crane, darkSteel, rungs); beams(crane, darkSteel, [[[1.25, 9, 2.75], [1.25, TY, 2.75], 0.07], [[1.95, 9, 2.75], [1.95, TY, 2.75], 0.07]]);
  }
  const blisterL = [];
  for (let k = 0; k < 420; k++) { const sx = R() > 0.5 ? 1 : -1, sz = R() > 0.5 ? 1 : -1, y = 1 + R() * (TY - 2); const leg = y < 9; const f = leg ? y / 9 : 1;
    const cx = leg ? sx * lerp(5, 3, f) : sx * 3, cz = leg ? sz * lerp(5, 3, f) : sz * 3; const face = R() > 0.5;
    const o = leg ? 0.48 : 0.3; blisterL.push({ p: [cx + (face ? sx * o : (R() - 0.5) * 0.5), y, cz + (face ? (R() - 0.5) * 0.5 : sz * o)], s: [0.12 + R() * 0.3, 0.15 + R() * 0.5, 0.12 + R() * 0.3], c: R() > 0.5 ? 0x5a2a18 : 0xd2783a }); }
  const blisters = instBoxes(crane, kit.mat(0xffffff, { roughness: 1 }), blisterL, false);
  // ---- slewing top ----
  const top = new THREE.Group(); top.position.set(0, TY, 0); crane.add(top);
  const HROOF = 6.4, JB = 4.5, JT = 7.0, JLEN = 60, CW = -17, APEX = 13;
  { const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 1.2, 24), darkSteel); ring.position.y = 0.6; ring.castShadow = true; top.add(ring);
    steel(kit.box(top, [17, 0.6, 8], 0, [-2.5, 1.2, 0], { material: steelRust }));
    houseMeshes.push(kit.box(top, [11, 4.6, 7.2], 0, [-1.5, 1.8, 0], { material: houseRust }));
    kit.box(top, [8, 0.9, 7.3], 0x22272c, [-1.5, 4.3, 0]);                       // window band
    kit.box(top, [11.4, 0.25, 7.6], 0x3a3d42, [-1.5, HROOF, 0]);                  // roof deck
    const rail = []; const rx0 = -7.2, rx1 = 4.2, rz = 3.8;
    for (let x = rx0; x <= rx1 + 0.01; x += 1.9) for (const s of [-1, 1]) rail.push([[x, HROOF, s * rz], [x, HROOF + 1.1, s * rz], 0.08]);
    for (const s of [-1, 1]) { rail.push([[rx0, HROOF + 1.1, s * rz], [rx1, HROOF + 1.1, s * rz], 0.08]); rail.push([[s < 0 ? rx0 : rx1, HROOF + 1.1, -rz], [s < 0 ? rx0 : rx1, HROOF + 1.1, rz], 0.08]); }
    beams(top, darkSteel, rail);
    // operator cab under the jib root
    kit.box(top, [2.8, 2.6, 2.6], 0xc8c2b4, [6.4, -1.4, 2.2]); kit.box(top, [2.9, 1.2, 2.4], 0x22303a, [6.5, -0.2, 2.2]);
    // jib lattice
    const L = [], zw = 1.2;
    for (const s of [-1, 1]) { L.push([[4, JB, s * zw], [JLEN, JB, s * zw], 0.35]); L.push([[4, JT, s * zw * 0.6], [JLEN, JB + 0.8, s * zw * 0.4], 0.3]); }
    for (let x = 4; x < JLEN; x += 3) { const h = lerp(JT, JB + 0.8, (x - 4) / (JLEN - 4)), h2 = lerp(JT, JB + 0.8, (x + 3 - 4) / (JLEN - 4));
      for (const s of [-1, 1]) { L.push([[x, JB, s * zw], [x, h, s * zw * 0.6], 0.16]); L.push([[x, JB, s * zw], [x + 3, h2, s * zw * 0.6], 0.14]); }
      L.push([[x, JB, -zw], [x, JB, zw], 0.14]); }
    // counter-jib
    for (const s of [-1, 1]) { L.push([[-7, JB, s * zw], [CW, JB, s * zw], 0.35]); L.push([[-7, JB + 1.6, s * zw], [CW, JB + 1.6, s * zw], 0.25]); }
    for (let x = -7; x > CW; x -= 2.5) for (const s of [-1, 1]) L.push([[x, JB, s * zw], [x - 2.5, JB + 1.6, s * zw], 0.14]);
    // A-frame mast and ties
    for (const s of [-1, 1]) { L.push([[-3, HROOF, s * 2.5], [0, APEX, 0], 0.4]); L.push([[2, HROOF, s * 2.5], [0, APEX, 0], 0.4]);
      L.push([[0, APEX, 0], [JLEN, JB + 0.8, s * 0.4], 0.12]); L.push([[0, APEX, 0], [CW, JB + 1.6, s * zw], 0.14]); }
    steel(beams(top, steelRust, L, true));
    // the round counterweight (vertical disc)
    const cw = steel(new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 1.8, 28), steelRust)); cw.rotation.x = Math.PI / 2; cw.position.set(CW, JB + 0.4, 0); cw.castShadow = true; top.add(cw);
    kit.box(top, [1.2, 1.2, 1.2], 0x2a2a2a, [JLEN, JB - 0.6, 0]);
  }
  const trolley = kit.box(top, [2.2, 0.8, 2.6], 0x2a2a2a, [30, JB - 0.8, 0]);
  const cable = kit.rod(top, [0, 0, 0], [0, -1, 0], 0.09, 0x222222);
  const hookB = kit.box(top, [1.0, 1.4, 0.6], 0xf2b632, [0, 0, 0], { center: true });
  function setHook(r, worldY) {   // trolley radius r (local x), hook at world height worldY
    trolley.position.x = r; const y0 = JB - 0.8, yl = worldY - top.position.y - top.parent.position.y;
    cable.position.set(r, y0, 0); cable.quaternion.setFromAxisAngle(V3(1, 0, 0), Math.PI); cable.scale.y = Math.max(0.01, y0 - yl);
    hookB.position.set(r, yl - 0.7, 0);
  }
  // hot tub on the roof deck
  const tub = new THREE.Group(); tub.position.set(-4.0, HROOF + 0.12, 0); top.add(tub);
  { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.0, 20), kit.mat(0x7a5236)); t.position.y = 0.5; t.castShadow = true; tub.add(t);
    const wtr = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.05, 20), kit.mat(0x4fd0d8, { emissive: 0x2aa0b0, emissiveIntensity: 0.3 })); wtr.position.y = 0.92; tub.add(wtr);
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), kit.mat(k % 2 ? 0xd9a77a : 0x8a5a3a)); h.position.set(Math.cos(a) * 1.0, 1.25, Math.sin(a) * 1.0); tub.add(h);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xd9a77a)); sh.scale.set(1, 0.6, 1); sh.position.set(Math.cos(a) * 1.0, 0.95, Math.sin(a) * 1.0); tub.add(sh); } }
  const steam = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false })); tub.add(m); steam.push({ m, ph: R(), a: R() * 6.28, r: R() * 1.2 }); }
  // deck chairs on the roof
  for (const z of [-2, 2]) kit.box(top, [1.6, 0.5, 0.8], 0xf2f2ea, [1.8, HROOF + 0.12, z]);

  // ================= SUITES =================
  const SUITE_Y = [27, 32, 37], SH = 5, SW = 9.6, SD = 7.6;
  const suites = SUITE_Y.map((y0, i) => {
    const g = new THREE.Group(); g.position.set(0, y0, 0); crane.add(g);
    kit.box(g, [SW, 0.3, SD], 0x2a2c30, [0, 0, 0]); kit.box(g, [SW, 0.35, SD], 0x2a2c30, [0, SH - 0.35, 0]);
    // glass walls
    const glass = [];
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH - 0.6), glassMat); p.position.set(0, SH / 2, s * SD / 2); g.add(p); glass.push(p);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(SD, SH - 0.6), glassMat); q.rotation.y = Math.PI / 2; q.position.set(s * SW / 2, SH / 2, 0); g.add(q); glass.push(q); }
    const mull = []; for (const s of [-1, 1]) for (let x = -SW / 2; x <= SW / 2 + 0.01; x += SW / 4) mull.push([[x, 0.3, s * SD / 2], [x, SH - 0.3, s * SD / 2], 0.12]);
    for (const s of [-1, 1]) for (let z = -SD / 2; z <= SD / 2 + 0.01; z += SD / 3) mull.push([[s * SW / 2, 0.3, z], [s * SW / 2, SH - 0.3, z], 0.12]);
    beams(g, darkSteel, mull);
    // interior: mezzanine (back half), bed upstairs, sofa + bath below, stair, warm lamp
    kit.box(g, [SW - 0.4, 0.22, SD / 2 - 0.4], 0x3a3530, [0, 2.6, SD / 4 + 0.2]);
    kit.box(g, [2.4, 0.5, 2.0], 0xf4f0e8, [-2.2, 2.82, SD / 4 + 0.4]); kit.box(g, [2.4, 0.3, 0.5], 0x7a90b0, [-2.2, 3.3, SD / 4 + 1.3]);
    kit.box(g, [2.6, 0.55, 1.0], i === 1 ? 0xd06a3a : 0x5a7a9a, [-1.2, 0.3, -1.6]); kit.box(g, [2.6, 0.6, 0.3], i === 1 ? 0xb85a30 : 0x4a6a8a, [-1.2, 0.6, -1.1]);
    const bath = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.65, 0.6, 16), kit.mat(0xffffff)); bath.scale.set(1.6, 1, 1); bath.position.set(2.6, 0.6, -2.2); g.add(bath);
    for (let k = 0; k < 8; k++) kit.box(g, [1.0, 0.12, 0.3], 0x6a5a48, [3.6, 0.3 + k * 0.32, -0.6 + k * 0.33]);
    kit.box(g, [0.4, 1.6, 0.4], 0, [-4.2, 0.3, -3.2], { material: warmMat }); kit.box(g, [0.5, 1.2, 0.5], 0x5a8a4a, [4.2, 0.3, -3.2]);
    kit.box(g, [SW - 0.6, SH - 0.8, 0.12], 0, [0, 0.4, SD / 2 - 0.25], { material: warmMat }).scale.y = 0.98;
    g.userData.glass = glass; return g;
  });
  // stair climber in the middle suite (S8)
  const stairGuest = soldier(kit, suites[1], [3.6, 0.3, -0.8], 0x2a6a8a, 3, { hat: false }); stairGuest.rotation.y = -Math.PI / 2;
  const sofaGuest = soldier(kit, suites[1], [-1.2, 0.35, -1.45], 0xe8c040, 5, { hat: false }); sofaGuest.rotation.y = Math.PI / 2; sofaGuest.userData.legs.forEach(l => (l.rotation.z = 1.4));

  // ================= LIFT (S13+) =================
  const LZ = 5.4;
  const liftShaft = new THREE.Group(); crane.add(liftShaft);
  { const L = []; for (const sx of [-1.3, 1.3]) for (const sz of [-1.2, 1.2]) L.push([[sx, 0, LZ + sz], [sx, TY, LZ + sz], 0.2]);
    for (let y = 2; y < TY; y += 3) { L.push([[-1.3, y, LZ + 1.2], [1.3, y, LZ + 1.2], 0.12]); L.push([[-1.3, y, LZ - 1.2], [-1.3, y, LZ + 1.2], 0.12]); L.push([[1.3, y, LZ - 1.2], [1.3, y, LZ + 1.2], 0.12]); L.push([[-1.3, y, LZ - 1.2], [1.3, y, LZ - 1.2], 0.12]); }
    for (const y of [9, 27, 32, 37]) L.push([[0, y, 3], [0, y, LZ - 1.2], 0.3]);
    beams(liftShaft, kit.mat(0x34383e, { metalness: 0.4, roughness: 0.5 }), L); }
  const liftCar = new THREE.Group(); crane.add(liftCar);
  { kit.box(liftCar, [2.2, 0.2, 2.0], 0x2a2a2a, [0, 0, 0]); kit.box(liftCar, [2.2, 0.2, 2.0], 0x2a2a2a, [0, 2.6, 0]);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), glassMat); p.position.set(0, 1.4, s * 1.0); liftCar.add(p); const q = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.4), glassMat); q.rotation.y = Math.PI / 2; q.position.set(s * 1.1, 1.4, 0); liftCar.add(q); }
    soldier(kit, liftCar, [-0.4, 0.2, 0.2], 0xd04a4a, 1, { hat: false }).rotation.y = Math.PI / 2; soldier(kit, liftCar, [0.45, 0.2, -0.1], 0x4a6ad0, 2, { hat: false }).rotation.y = Math.PI / 2;
    kit.box(liftCar, [0.5, 0.6, 0.3], 0x2a4a8a, [0.1, 0.2, 0.6]); }
  liftCar.position.set(0, 0.2, LZ);
  const ladderGuy = soldier(kit, crane, [1.6, 10, 2.45], 0x5a5a5a, 4, { hat: false }); ladderGuy.rotation.y = -Math.PI / 2;
  const ladderBag = kit.box(ladderGuy, [0.5, 0.6, 0.3], 0x8a3a2a, [0, 0.6, 0.4]);

  // ================= PEOPLE, VEHICLES, BIRDS, BOATS =================
  // workers leaving / scrap crew
  const crew = [0, 1, 2].map(k => { const w = soldier(kit, scene, [0, 0, 0], 0xf28a1e, k * 3 + 1, { hat: true }); const torch = kit.box(w, [0.08, 0.08, 0.8], 0x333333, [0.35, 1.0, -0.3]); torch.rotation.x = -0.4; return w; });
  const CREW = [V3(7.6, 0, 6.8), V3(7.0, 0, -6.6), V3(-6.8, 0, 7.4)];
  const sparkG = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), kit.mat(0xffc040, { emissive: 0xff9a20, emissiveIntensity: 2.0 }), 180); scene.add(sparkG);
  const sparkP = Array.from({ length: 180 }, () => [R(), R() * 6.28, 0.5 + R()]);
  // scrap truck
  const truck = new THREE.Group(); scene.add(truck);
  { kit.box(truck, [2.6, 2.4, 2.5], 0xe2b23a, [3.8, 0.5, 0]); kit.box(truck, [1.0, 1.0, 2.3], 0x22303a, [4.5, 1.6, 0]); kit.box(truck, [7, 0.5, 2.5], 0x333333, [0, 0.5, 0]);
    kit.box(truck, [5.6, 2, 2.5], 0x6a6e5a, [-0.8, 1.0, 0]);
    for (const x of [-2.5, 0, 3.6]) for (const z of [-1.2, 1.2]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12), kit.mat(0x1a1a1a)); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.5, z); truck.add(wh); } }
  // guests with suitcases (S5) and quay passers-by
  const guestCols = [0xd04a4a, 0x4a6ad0, 0xe8c040, 0x6ac07a, 0x9a6ad0, 0x333333];
  const guests = guestCols.map((c, k) => { const g = soldier(kit, scene, [0, 0, 0], c, k, { hat: false }); const bag = kit.box(g, [0.55, 0.7, 0.3], [0x2a4a8a, 0x8a3a2a, 0x2a2a2a][k % 3], [0.1, 0.05, 0.42]); g.userData.bag = bag; return g; });
  const walkers = Array.from({ length: 14 }, (_, k) => soldier(kit, scene, [0, 0, 0], guestCols[k % 6], k + 7, { hat: false }));
  const bikes = [];
  for (let k = 0; k < 4; k++) { const b = new THREE.Group(); scene.add(b); for (const x of [-0.55, 0.55]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 14), kit.mat(0x222222)); wh.position.set(x, 0.36, 0); b.add(wh); } kit.box(b, [1.1, 0.06, 0.06], 0x2a6ad0, [0, 0.62, 0]); soldier(kit, b, [0, 0.35, 0], guestCols[(k + 2) % 6], k).userData.legs.forEach(l => (l.rotation.z = 0.6)); bikes.push(b); }
  const cars = [kit.car(scene, [0, 0, 22], 0x4f8fd6, 0), kit.car(scene, [0, 0, 26], 0xe86a5c, Math.PI), kit.car(scene, [0, 0, 22], 0xffffff, 0)];
  // gulls
  const gulls = Array.from({ length: 6 }, (_, k) => { const g = new THREE.Group(); scene.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0xf6f6f2)); b.scale.set(1.8, 0.7, 0.7); g.add(b);
    const wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.z = 0.15 * s; g.add(p); const w = kit.box(p, [0.6, 0.05, 1.2], 0xb8bcc2, [0, 0, 0.6 * s]); return p; });
    g.userData = { wings, r: 16 + k * 5, h: 40 + (k % 3) * 6, sp: 0.25 + k * 0.04, ph: k * 1.1 }; return g; });
  // ferries
  const ferries = [0, 1, 2].map(k => { const f = new THREE.Group(); scene.add(f); kit.box(f, [16, 1.6, 6], 0xf2f2ee, [0, -0.6, 0]); kit.box(f, [16.1, 0.4, 6.1], 0x2a6ab0, [0, 0.2, 0]); kit.box(f, [7, 2.2, 4.4], 0xf6f6f6, [-1, 1.0, 0]); kit.box(f, [7.1, 0.8, 4.5], 0x2a3a4a, [-1, 2.0, 0]);
    f.userData = { z: [-70, -120, -160][k], sp: [7, -6, 5][k], off: k * 170 }; return f; });
  // barge + mobile crane (S10–S11)
  const barge = new THREE.Group(); scene.add(barge);
  kit.box(barge, [36, 2.2, 12], 0x3a3e44, [0, -1.6, 0]); kit.box(barge, [36.2, 0.3, 12.2], 0xc8a040, [0, 0.4, 0]);
  const BARGE0 = V3(0, WY + 0.2, -34);
  const mcrane = new THREE.Group(); mcrane.position.set(-24, 0, -8); scene.add(mcrane);
  { kit.box(mcrane, [16, 2.4, 4.4], 0xe8c030, [0, 0.8, 0]); kit.box(mcrane, [4, 3, 4], 0xe8c030, [-4, 3.2, 0]); kit.box(mcrane, [2.4, 1.6, 2.6], 0x22303a, [6, 3.2, 1]);
    for (const x of [-6, -3, 0, 3, 6]) for (const z of [-2.3, 2.3]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.6, 12), kit.mat(0x1a1a1a)); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.75, z); mcrane.add(wh); }
    for (const sx of [-7, 7]) for (const sz of [-1, 1]) kit.box(mcrane, [0.6, 0.5, 4], 0x333333, [sx, 0.1, sz * 3.5]); }
  const BOOM_TIP = V3(0, 92, -14), BOOM_BASE = V3(-24, 5, -8);
  const boom = kit.rod(scene, BOOM_BASE.toArray(), BOOM_TIP.toArray(), 0.9, 0xe8c030, { shadow: true });
  const mcable = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.08, 0x222222);
  // weeds (S2–S10)
  const weeds = [];
  for (let k = 0; k < 90; k++) { const a = R() * 6.28, r = 3 + R() * 14; const m = new THREE.Mesh(new THREE.ConeGeometry(0.12 + R() * 0.18, 0.35 + R() * 0.6, 5), kit.mat(R() > 0.5 ? 0x6a9a3a : 0x8aaa4a)); m.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r * 0.7 + 3); if (m.position.x > 8 && m.position.z > 8) m.position.x -= 10; m.userData.d = R(); scene.add(m); weeds.push(m); }
  // rust flakes (S9)
  const flakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshStandardMaterial({ color: 0xb05a28, side: THREE.DoubleSide }), 90); scene.add(flakes);
  const flakeP = Array.from({ length: 90 }, () => [R() * 6 - 3, R(), R() * 6.28, R()]);
  // ghost rooms (S5) and wind streaks (S6)
  const ghosts = [0, 1, 2, 3, 4].map(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.0, 4.2), new THREE.MeshStandardMaterial({ color: 0xffe6b0, emissive: 0xffb040, emissiveIntensity: 1.2, transparent: true, opacity: 0.92 })); scene.add(m);
    m.userData = { y: 24 + k * 3.6, x: (k % 2 ? 1 : -1) * 0.8, d: k * 0.28 }; return m; });
  const winds = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(5 + R() * 6, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })); scene.add(m); m.userData = { y: 26 + R() * 16, z: -4 + R() * 8, ph: R() }; return m; });

  // ================= GUS =================
  const GS = 0.62;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  // arcade-style control pedestal with joystick, teddy, suitcase, guest
  const GZ = V3(10, 0, 15);
  const pedestal = new THREE.Group(); pedestal.position.set(GZ.x + 0.8, 0, GZ.z - 0.45); scene.add(pedestal);
  kit.box(pedestal, [0.7, 0.75, 0.7], 0xf2b632, [0, 0, 0]); kit.box(pedestal, [0.72, 0.05, 0.72], 0x222222, [0, 0.75, 0]);
  const stick = new THREE.Group(); stick.position.set(0, 0.8, 0); pedestal.add(stick); kit.box(stick, [0.06, 0.45, 0.06], 0x222222, [0, 0, 0]);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), kit.mat(0xe8402f)); knob.position.y = 0.48; stick.add(knob);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), kit.mat(0x2a8ad0)); btn.position.set(0.2, 0.78, 0.2); pedestal.add(btn);
  const teddy = new THREE.Group(); scene.add(teddy);
  { const tm = kit.mat(0xa8703a); const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), tm); b.position.y = 0.32; b.scale.set(1, 1.1, 0.9); teddy.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), tm); h.position.y = 0.78; teddy.add(h);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), tm); e.position.set(s * 0.16, 0.96, 0); teddy.add(e); const a = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), tm); a.position.set(s * 0.3, 0.42, 0.1); teddy.add(a); }
    const sn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), kit.mat(0xe8d0a8)); sn.position.set(0, 0.76, 0.2); teddy.add(sn); }
  const TEDDY0 = V3(GZ.x + 1.9, 0, GZ.z - 0.3);
  const suitcase = new THREE.Group(); scene.add(suitcase);
  kit.box(suitcase, [0.9, 0.55, 0.6], 0x2a6ad0, [0, 0, 0]); kit.box(suitcase, [0.3, 0.06, 0.08], 0x111111, [0, 0.58, 0]);
  for (const x of [-0.25, 0.25]) kit.box(suitcase, [0.05, 0.57, 0.62], 0xd0d0d0, [x, 0, 0]);
  const CASE0 = V3(GZ.x + 3.1, 0, GZ.z - 0.1);
  const owner = soldier(kit, scene, [GZ.x + 4.1, 0, GZ.z + 0.4], 0x9a6ad0, 6, { hat: false }); owner.rotation.y = Math.PI - 0.3;
  const claw = new THREE.Group(); scene.add(claw); claw.scale.setScalar(1.4);
  kit.box(claw, [0.5, 0.35, 0.5], 0x9aa0a8, [0, 0, 0]);
  const prongs = [0, 1, 2].map(k => { const p = new THREE.Group(); p.rotation.y = k * 2.094; claw.add(p); const arm = new THREE.Group(); arm.position.set(0.22, 0, 0); p.add(arm); kit.box(arm, [0.06, 0.6, 0.06], 0x9aa0a8, [0.05, -0.6, 0]); kit.box(arm, [0.18, 0.06, 0.06], 0x9aa0a8, [-0.02, -0.6, 0]); return arm; });
  const clawCable = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.04, 0x222222);
  const bWin = kit.bubble(scene, 'Winner!', [0, 0, 0], 0.62), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.42);
  [bWin, bNext].forEach(b => (b.visible = false));
  const FIN = V3(GZ.x + 1.2, 0, GZ.z + 1.5);            // final: suitcase on the quay, Gus standing on it

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUEL = { color: '#bfe8ff' }, GRN = { color: '#b8f5c0' };
  const UP = 1.05, LO = 0.66;
  H('SHIPYARD CLOSED', wClosed - 0.15, w50a, UP, 1.0, 0, RED);
  H('50 M CRANE', w50a - 0.1, T0(1), UP, 1.15, 0, GOLD);
  H('BUILT IN THE 1950s', w1950 - 0.15, T0(2), UP, 0.85, 0, GOLD);
  H('40 TON LOADS', w40t - 0.15, T0(2), LO, 0.95, 0, BLUEL);
  H('YARD SHUT: 1984', w1984 - 0.15, T0(3), UP, 0.9, 0, RED);
  H('≈30 YEARS IDLE', w30 - 0.15, T0(3), LO, 0.95, 0, GOLD);
  H('SCRAP IT?', wCut - 0.1, wMonument - 0.15, UP, 1.15, 0, RED);
  const stamp = H('NATIONAL MONUMENT', wMonument - 0.15, T0(5), UP, 0.85, 0, GOLD);
  H('MOVE PEOPLE IN', wMove - 0.15, T0(6), UP, 1.0, 0, GOLD);
  H('JUST A STEEL FRAME', wFrame6 - 0.3, T0(7), UP, 0.85, 0, RED);
  H('3 SUITES', wThree - 0.1, T0(8), UP, 1.1, 0, GOLD);
  H('35 · 40 · 45 M', w35 - 0.15, T0(8), LO, 0.95, 0, BLUEL);
  H('2 LEVELS EACH', wTwo - 0.1, T0(9), UP, 0.95, 0, GOLD);
  H('RUST', wEaten - 0.3, T0(10), UP, 1.3, 0, RED);
  H('TAKE IT APART', wApart - 0.3, wRestore - 0.15, UP, 0.95, 0, GOLD);
  H('RESTORE EVERY PART', wRestore - 0.15, T0(11), UP, 0.8, 0, GRN);
  H('BACK IN 2014', w2014 - 0.05, T0(12), UP, 1.0, 0, GOLD);
  H('BIG WINDOWS', wWindows - 0.15, T0(13), UP, 1.0, 0, BLUEL);
  H('NO LADDERS', wLadders - 0.4, wBolt - 0.1, UP, 1.0, 0, RED);
  H('OUTSIDE LIFT', wLift - 0.25, T0(14), UP, 1.0, 0, GOLD);
  H('HOT TUB AT 50 M', wTub - 0.3, T0(16), UP, 0.9, 0, BLUEL);
  H('NDSM SHIPYARD CRANE', T0(TITLE) + 0.4, T0(LAST), UP, 0.86, 0, GOLD);
  H('Amsterdam, Netherlands', T0(TITLE) + 0.9, T0(LAST), 0.8, 0.55);

  // ---------------- timeline ----------------
  let curSi = 0;
  const _m = new THREE.Matrix4(), _qq = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
  const hideAll = (im) => { im.count = 0; };
  on(t => {
    const si = sidx(t); curSi = si;
    const gold = si >= TITLE ? prog(t, T0(TITLE) - 0.2, 1.2) : 0;
    setGolden(gold);
    // steel state: fresh in the 1950s flashback and after the restoration
    setFresh(si === 1 || (si === 2 && t < wShut + 0.4) || si >= 11);
    waterTex.offset.set(t * 0.01, t * 0.006);

    // --- slewing top: S1 swings a block; S10 lifted off and away; S11 lowered back; otherwise parked ---
    let ang = 0.35, r = 30, hookY = 20, topDY = 0, topDZ = 0, loadOn = false;
    if (si === 0) { ang = 0.35 + Math.sin(t * 0.6) * 0.04; hookY = 18 + Math.sin(t * 1.3) * 0.6; }
    if (si === 1) {
      const A0 = Math.atan2(-24, 14), A1 = Math.atan2(-4, SLX);
      const lift = prog(t, T0(1) - 0.2, 1.0), sw = prog(t, T0(1) + 0.7, 2.6, E.inOut), low = prog(t, T0(1) + 3.2, 1.4, E.out);
      ang = lerp(A0, A1, sw); r = lerp(Math.hypot(14, 24), Math.hypot(SLX, 4) + 0.4, sw); hookY = lerp(lerp(3.5, 16, lift), 10.0, low); loadOn = true;
    }
    if (si === 2) { ang = lerp(-0.13, 0.35, prog(t, T0(2), 3)); r = 30; hookY = 20; }
    if (si === 10) { const up = prog(t, wApart - 0.6, 1.4, E.inOut), over = prog(t, wApart + 0.8, 1.8, E.inOut);
      topDY = lerp(0, 24, up) - lerp(0, TY + 24 - (WY + 1.4), over); topDZ = lerp(0, BARGE0.z, over); }
    if (si === 11) { const dn = prog(t, T0(11), wSpot - T0(11), E.out); topDY = lerp(18, 0, dn); }
    top.position.set(0, TY + topDY, topDZ); top.rotation.y = ang;
    if (si === 10 && t > wApart + 2.6) { const sail = prog(t, wApart + 2.6, 4, E.in); top.position.x = -sail * 90; }
    setHook(r, (si === 10 || si === 11) ? TY + topDY - 6 : hookY);
    loadBlock.visible = loadOn;
    if (loadOn) { hookB.updateMatrixWorld(); hookB.getWorldPosition(_p); loadBlock.position.set(_p.x, _p.y - 2.4, _p.z); loadBlock.rotation.y = ang; }
    // barge + mobile crane
    const bargeVis = si === 10;
    barge.visible = bargeVis; barge.position.copy(BARGE0); if (si === 10 && t > wApart + 2.6) barge.position.x = -prog(t, wApart + 2.6, 4, E.in) * 90;
    const mcVis = si === 10 || si === 11; mcrane.visible = boom.visible = mcable.visible = mcVis;
    if (mcVis) { const tip = BOOM_TIP.clone(); if (si === 10) tip.lerp(V3(0, 92, BARGE0.z * 0.6), prog(t, wApart + 0.8, 1.8)); boom.position.copy(BOOM_BASE); boom.quaternion.setFromUnitVectors(_up, tip.clone().sub(BOOM_BASE).normalize()); boom.scale.y = tip.distanceTo(BOOM_BASE);
      const hp = V3(top.position.x, top.position.y + APEX, top.position.z); const sailing = si === 10 && t > wApart + 2.6;
      mcable.visible = !sailing; mcable.position.copy(tip); mcable.quaternion.setFromUnitVectors(_up, hp.clone().sub(tip).normalize()); mcable.scale.y = Math.max(0.01, tip.distanceTo(hp)); }

    // --- ship: on the slip in S0–S1 (being built), launched in S2 ---
    ship.visible = si <= 2;
    shipBlocks.forEach(b => (b.visible = true));
    if (si === 2) { const sl = prog(t, T0(2) + 0.2, 3.6, E.in); ship.position.set(SHIP0.x, SHIP0.y - sl * 3.0, SHIP0.z - sl * 70); ship.rotation.x = -SLOPE * (1 - sl); }
    else { ship.position.copy(SHIP0); ship.rotation.x = -SLOPE; }
    welders.forEach((w, k) => { w.visible = si <= 1; w.userData.arms[0].rotation.z = -1.2 + Math.sin(t * 9 + k) * 0.15; });

    // --- sparks: welders on the ship (S0–S1) and torch crew (S3–S4) ---
    { let n = 0; const em = [];
      if (si <= 1) welders.forEach(w => { w.updateMatrixWorld(); em.push(new THREE.Vector3(0.5, 1.0, 0).applyMatrix4(w.matrixWorld)); });
      if ((si === 3 || si === 4) && t < wMonument + 0.2) crew.forEach(w => { w.updateMatrixWorld(); em.push(new THREE.Vector3(0.45, 1.0, -0.6).applyMatrix4(w.matrixWorld)); });
      if (em.length) for (let k = 0; k < 180; k++) { const [ph, a, v] = sparkP[k], src = em[k % em.length]; const u = (t * 1.8 + ph) % 1;
        _p.set(src.x + Math.cos(a) * v * u * 1.6, src.y + 1.6 * v * u - 4.5 * u * u, src.z + Math.sin(a) * v * u * 1.6); if (_p.y < 0.05 && si >= 3) _p.y = 0.05;
        _m.compose(_p, _qq.identity(), _s.set(1, 1, 1).multiplyScalar(1 - u * 0.6)); sparkG.setMatrixAt(n++, _m); }
      sparkG.count = n; sparkG.instanceMatrix.needsUpdate = true; sparkG.visible = n > 0; }

    // --- weeds (overgrown S2–S10) ---
    weeds.forEach(m => { const k = si === 2 ? prog(t, wIdle - 0.8 + m.userData.d * 1.4, 0.4, E.back) : si > 2 && si <= 10 ? 1 : 0; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });

    // --- scrap crew + truck (S3–S4) ---
    crew.forEach((w, k) => { w.visible = si === 3 || si === 4; if (!w.visible) return;
      const back = si === 4 ? prog(t, wMonument + 0.1 + k * 0.15, 2.2, E.inOut) : 0; const c = CREW[k];
      const out = V3(c.x, 0, c.z).normalize().multiplyScalar(back * 9);
      w.position.set(c.x + out.x, 0, c.z + out.z); w.rotation.y = Math.atan2(-(0 - c.z), 0 - c.x) + (back > 0.05 ? Math.PI : 0);
      w.userData.walk(t, back > 0.05 && back < 0.98, 8); if (back < 0.05) w.userData.arms[0].rotation.z = -1.3 + Math.sin(t * 7 + k) * 0.1; });
    truck.visible = si === 3 || si === 4;
    if (truck.visible) { const inK = prog(t, T0(3), 2.0, E.out), outK = si === 4 ? prog(t, wMonument + 0.3, 2.6, E.in) : 0; truck.position.set(lerp(44, 12, inK) + outK * 40, 0, -10.5); truck.rotation.y = Math.PI; truck.children.forEach(c => { if (c.geometry && c.geometry.type === 'CylinderGeometry') c.rotation.y = t * 6; }); }

    // --- ghosts (S5) + wind (S6) ---
    ghosts.forEach(g => { g.visible = si === 5; if (!g.visible) return; const k = prog(t, wMove - 0.5 + g.userData.d, 1.2, E.out); g.position.set(g.userData.x, lerp(1.5, g.userData.y, k), 0); g.rotation.y = (1 - k) * 2; g.material.emissiveIntensity = 0.6 + 0.3 * Math.sin(t * 6 + g.userData.d * 9); });
    winds.forEach(m => { m.visible = si === 6; if (!m.visible) return; const u = (t * 0.9 + m.userData.ph) % 1; m.position.set(-18 + u * 36, m.userData.y + Math.sin(u * 9) * 0.3, m.userData.z); });

    // --- suites slide in at S7, stay after (the bare-frame braces in the suite zone make way) ---
    upperBraces.visible = si < 7 || (si === 7 && t < w35 - 0.9);
    suites.forEach((g, i) => { const tw = [w35, w40, w45][i]; const k = si === 7 ? prog(t, tw - 0.9, 0.9, E.out) : si > 7 ? 1 : 0;
      g.visible = k > 0.001; g.position.x = (1 - k) * 26; g.position.y = SUITE_Y[i] + (1 - k) * 2;
      g.userData.glass.forEach((p, j) => (p.visible = !(si === 8 && i === 1 && j === 0))); });
    { const k = prog(t, wBed - 1.2, 1.6, E.inOut); stairGuest.position.set(3.6, 0.3 + (si === 8 ? k * 2.5 : 0), -0.8 + (si === 8 ? k * 2.6 : 0)); stairGuest.userData.walk(t, si === 8 && k > 0 && k < 1, 7); }

    // --- lift (S13+) and the ladder climber ---
    const grow = si === 13 ? prog(t, wBolt - 0.3, 0.7, E.out) : si > 13 ? 1 : 0;
    liftShaft.visible = grow > 0.01; liftShaft.scale.y = Math.max(0.01, grow); liftCar.visible = grow > 0.98;
    liftCar.position.y = si === 13 ? lerp(0.2, TY - 5.6, prog(t, wLift - 0.1, T0(14) - wLift - 0.05, E.inOut)) : si > 13 ? 0.2 + 18 + 15 * Math.sin(t * 0.4) : 0.2;
    ladderGuy.visible = si === 13; ladderGuy.position.y = 10 + (t - T0(13)) * 0.35; ladderGuy.userData.arms.forEach((a, i) => (a.rotation.z = Math.PI + Math.sin(t * 4 + i * Math.PI) * 0.4)); ladderGuy.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 4 + i * Math.PI) * 0.4));

    // --- rust flakes (S9) ---
    if (si === 9) { for (let k = 0; k < 90; k++) { const [x, ph, a, s] = flakeP[k]; const u = (t * 0.35 + ph) % 1; _p.set(x, 9.4 - u * 9, 3.2 + Math.sin(a + t) * 0.4); _e.set(t * 3 + a, t * 2 + s * 5, 0); _qq.setFromEuler(_e); _m.compose(_p, _qq, _s.set(1, 1, 1)); flakes.setMatrixAt(k, _m); } flakes.count = 90; flakes.instanceMatrix.needsUpdate = true; flakes.visible = true; }
    else flakes.visible = false;

    // --- steam ---
    steam.forEach(p => { const u = (t * 0.5 + p.ph) % 1; p.m.position.set(Math.cos(p.a + t * 0.3) * p.r, 1.1 + u * 2.4, Math.sin(p.a + t * 0.3) * p.r); p.m.scale.setScalar(0.5 + u * 1.2); p.m.material.opacity = 0.5 * (1 - u); });

    // --- people, bikes, cars, gulls, ferries ---
    const crowdVis = si >= 5 && si !== 12;
    guests.forEach((g, k) => { g.visible = (si === 5) || si >= 15; if (!g.visible) return;
      if (si === 5) { const u = prog(t, T0(5) - 0.6 + k * 0.15, 3.4, E.linear); g.position.set(lerp(-4 + k * 1.6, -1 + k * 0.4, u), 0, lerp(22 + (k % 3), 9.5, u)); g.rotation.y = Math.PI / 2 + 0.1; g.userData.walk(t, true, 8); }
      else { g.position.set(-14 + k * 3.2, 0, 11 + (k % 2) * 1.5); g.rotation.y = k % 2 ? 0.3 : 2.8; g.userData.walk(t, false); } });
    walkers.forEach((p, k) => { p.visible = crowdVis || si === 0 || si === 2; const L = 120, dirn = k % 2 ? 1 : -1; const s = (((t * 1.4 + k * 17) % L) + L) % L - 60;
      p.position.set(s * dirn + (k % 5) * 3, 0, (k < 7 ? QZ + 3 + (k % 3) * 1.1 : 18 + (k % 3) * 1.2)); p.rotation.y = dirn > 0 ? 0 : Math.PI; p.userData.walk(t, true, 7);
      if (si === 14 && Math.abs(p.position.x - GZ.x - 2) < 7 && Math.abs(p.position.z - GZ.z) < 5) p.visible = false;
      if (si === LAST && Math.abs(p.position.x - FIN.x) < 8 && Math.abs(p.position.z - FIN.z) < 6) p.visible = false; });
    bikes.forEach((b, k) => { b.visible = si >= 4; const L = 200, s = (((t * 5 + k * 50) % L) + L) % L - 100; b.position.set(s * (k % 2 ? 1 : -1), 0, 30 + (k % 2) * 1.6); b.rotation.y = k % 2 ? 0 : Math.PI; b.children.filter(c => c.geometry && c.geometry.type === 'TorusGeometry').forEach(w => (w.rotation.z = -t * 8)); });
    cars.forEach((c, k) => { const L = 400, sp = 11, s = (((t * sp + k * 130) % L) + L) % L - 200, dirn = k === 1 ? -1 : 1; c.position.x = s * dirn; });
    gulls.forEach(g => { const u = g.userData, a = t * u.sp + u.ph; g.position.set(Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.ph) * 2, Math.sin(a) * u.r - 4); g.rotation.y = -a - Math.PI / 2 + Math.PI; u.wings.forEach((w, i) => (w.rotation.x = Math.sin(t * 7 + u.ph) * 0.6 * (i ? 1 : -1))); });
    ferries.forEach(f => { const u = f.userData, L = 700; const s = (((t * u.sp + u.off) % L) + L) % L - 350; f.position.set(s, WY + 0.4, u.z); f.rotation.y = u.sp > 0 ? 0 : Math.PI; });

    // --- Gus gag (S14) + final ---
    const gag = si === 14, fin = si === LAST;
    gus.visible = gag || fin; pedestal.visible = gag; teddy.visible = gag; owner.visible = gag; claw.visible = clawCable.visible = gag;
    suitcase.visible = gag || fin;
    if (gag) {
      gus.scale.setScalar(GS); foldWings();
      gus.position.set(GZ.x, 0, GZ.z + 0.35); gus.rotation.set(0, 0.45, 0);
      // joystick wiggle while steering, slam the button at the drops
      const steer = t < wWins + 0.6; stick.rotation.set(steer ? Math.sin(t * 9) * 0.35 : 0, 0, steer ? Math.cos(t * 7) * 0.3 : 0);
      btn.position.y = 0.78 - ((Math.abs(t - (wClaw + 0.1)) < 0.2 || Math.abs(t - (wWins - 0.2)) < 0.2) ? 0.03 : 0);
      gus.position.y = Math.abs(Math.sin(t * 9)) * 0.05 * (steer ? 1 : 0);
      // claw path: down over the teddy, grab, lift, teddy slips, slide over to the suitcase, grab, lift away
      const k1 = prog(t, T0(14), wClaw - T0(14) - 0.1, E.out);                 // descend into view over the teddy
      const k2 = prog(t, wClaw - 0.1, 0.45, E.in), k3 = prog(t, wClaw + 0.45, 0.5, E.out);   // drop + lift
      const k4 = prog(t, wClaw + 0.95, wWins - wClaw - 1.15, E.inOut);          // slide over to the suitcase
      const k5 = prog(t, wWins - 0.25, 0.35, E.in), k6 = prog(t, wSuitcase + 0.1, 1.6, E.inOut);  // drop + lift away
      const cx = lerp(TEDDY0.x, CASE0.x, k4), cz = lerp(TEDDY0.z, CASE0.z, k4);
      let cy = lerp(9, 3.2, k1) - k2 * 1.95 + k3 * 1.3; if (k4 > 0) cy = 2.55; cy += -k5 * 1.55 + k6 * 7;
      const sway = Math.sin(t * 3.1) * 0.08 * (1 - k5);
      claw.position.set(cx + sway, cy, cz);
      const closed = (t > wClaw + 0.3 && t < wClaw + 0.85) || t > wWins + 0.1;
      prongs.forEach(a => (a.rotation.z = closed ? -0.25 : 0.35));
      clawCable.position.set(cx + sway, cy + 0.18, cz); clawCable.scale.y = 60 - cy;
      // teddy: rides up briefly, slips and bounces back down
      const tUp = t > wClaw + 0.35 && t < wClaw + 0.85; const fall = prog(t, wClaw + 0.85, 0.45, E.in);
      if (tUp) teddy.position.set(claw.position.x, claw.position.y - 1.05, cz);
      else if (t >= wClaw + 0.85) { const y0 = Math.max(0, (cy - 1.05)); teddy.position.set(TEDDY0.x, lerp(1.3, 0, fall) + Math.abs(Math.sin(fall * Math.PI * 2)) * 0.25 * fall, TEDDY0.z); }
      else teddy.position.copy(TEDDY0);
      teddy.rotation.set(0, -0.4, t > wClaw + 0.85 ? Math.sin(fall * 7) * 0.3 * (1 - fall) : 0);
      // suitcase rides up with the claw after the grab
      if (t > wWins + 0.1) suitcase.position.set(claw.position.x, claw.position.y - 0.95, cz); else suitcase.position.copy(CASE0);
      suitcase.rotation.set(0, 0.2, 0);
      // owner: turns, then arms up as the case flies
      const shock = prog(t, wWins + 0.2, 0.4); owner.userData.arms.forEach(a => (a.rotation.z = -2.6 * shock + Math.sin(t * 8) * 0.15 * shock)); owner.userData.walk(t, false);
      if (t > wWins + 0.3) { unfoldWings(); gusWings.forEach(w => (w.rotation.x = (0.6 + 0.5 * Math.abs(Math.sin(t * 10))) * w.userData.side)); gus.position.y = Math.abs(Math.sin(t * 6)) * 0.25; gus.rotation.y = 0.45 + 0.5 * Math.sin(t * 3); }
    } else if (fin) {
      gus.scale.setScalar(GS);
      suitcase.position.copy(FIN); suitcase.rotation.set(0, 0.3, 0);
      const k = prog(t, T0(LAST) - 0.05, 0.5, E.out);
      gus.position.set(FIN.x, 0.58 + Math.sin(k * Math.PI) * 0.35, FIN.z);
      gus.rotation.set(0, gusYaw(t), 0);
      foldWings();
    }
  });

  // ---------------- camera ----------------
  const gc = new THREE.Vector3(FIN.x, 0.58 + 0.86 * GS, FIN.z);
  const finA = t => lerp(0.15, 0.75, clamp((t - T0(LAST)) / (END - T0(LAST))));   // camera azimuth around Gus in the final shot
  function gusYaw(t) { return finA(t) - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.05; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { let k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; if (e.s === stamp && k > 0) k *= 1 + 1.6 * (1 - clamp((t - e.a) / 0.25)); kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bWin, curSi === 14 && t > wWins + 0.25 ? popK(t, wWins + 0.25, 0.25) : 0);
    bWin.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, 0.55);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.75).addScaledVector(_u, 0.62);
      if (DEBUG_GUS) {
        const asp = cam.aspect, lf = cam.fov; cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / asp)); cam.updateProjectionMatrix();
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.66, 1.95, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
        cam.fov = lf; cam.updateProjectionMatrix();
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6 + Math.sin(t * 7.1) * A * 0.2, r.pos[2] + Math.cos(t * 1.6) * A + Math.cos(t * 5.7) * A * 0.3], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const span = (i, j) => (t) => clamp((t - T0(i)) / ((S[j + 1] ? T0(j + 1) : END) - T0(i)));
  // S0 hook: fast spiral rise right beside the rusty tower lattice, from the rail bogies to the jib
  dir.follow(0, (t, u) => { const k = E.inOut(u), a = lerp(0.55, 2.1, k), Rr = lerp(8.5, 12, k), y = lerp(1.6, 36, k);
    return { pos: [Math.sin(a) * Rr, y, Math.cos(a) * Rr], look: [Math.sin(a + 0.4) * 1.5, y + lerp(1.5, 9, k), Math.cos(a + 0.4) * 1.5] }; }, 1.2);
  // S1: 1950s flashback, the jib swings a hull block onto the ship
  dir.follow(T0(1), (t, u) => ({ pos: seg([62, 18, 52], [52, 24, 42], E.inOut(u)), look: seg([16, 20, 4], [22, 22, 2], E.inOut(u)) }));
  // S2: wide from the river side: the ship launches, weeds grow, rust
  dir.follow(T0(2), (t, u) => { const a = lerp(2.25, 1.95, u), Rr = lerp(78, 66, u); return { pos: [12 + Math.sin(a) * Rr, lerp(22, 30, u), Math.cos(a) * Rr], look: [10, 16, 0] }; });
  // S3–S4: close on the torch crew at the portal leg, pulling back to the crane against the skyline
  dir.follow(T0(3), (t, u) => { const k = span(3, 4)(t), k1 = E.inOut(clamp((t - wMonument + 0.4) / (T0(5) - wMonument + 0.4)));
    return { pos: seg(seg([12, 2.0, 11.5], [13, 3.5, 13], clamp(k * 2.2)), [34, 24, 46], k1), look: seg(seg([7.2, 1.3, 6.5], [6, 2.5, 5], clamp(k * 2.2)), [0, 26, -20], k1) }; });
  // S5: low by the guests looking up the tower as glowing rooms float in
  dir.follow(T0(5), (t, u) => ({ pos: seg([14, 2.2, 20], [10, 5, 15], E.inOut(u)), look: seg([0, 16, 2], [0, 32, 0], E.inOut(u)) }));
  // S6: inside the bare frame, wind blowing through
  dir.follow(T0(6), (t, u) => { const a = lerp(0.2, 1.3, u); return { pos: [Math.sin(a) * 9.5, lerp(30, 35, u), Math.cos(a) * 9.5], look: [0, lerp(33, 37, u), 0] }; }, 0.8);
  // S7: three suites slide in
  dir.follow(T0(7), (t, u) => ({ pos: seg([26, 27, 30], [20, 36, 24], E.inOut(u)), look: seg([0, 31, 0], [0, 36, 0], E.inOut(u)) }));
  // S8: cutaway of the middle suite, rising from the living room to the bed level
  dir.follow(T0(8), (t, u) => ({ pos: seg([3.5, 33.4, -11.5], [-0.5, 36.4, -9.5], E.inOut(u)), look: seg([0.5, 33.6, -0.5], [-1, 35.6, 1], E.inOut(u)) }), 0.6);
  // S9: macro along the rusty portal beam, flakes falling
  dir.follow(T0(9), (t, u) => ({ pos: seg([7.5, 10.4, 7.2], [3.5, 10.8, 7.8], E.linear(u)), look: seg([2.5, 9.0, 3], [-2, 9.2, 3], E.linear(u)) }), 0.6);
  // S10: wide: the top is lifted off onto a barge that sails away
  dir.follow(T0(10), (t, u) => ({ pos: seg([70, 36, 66], [58, 44, 50], E.inOut(u)), look: seg([0, 42, -4], [-10, 36, -18], E.inOut(u)) }));
  // S11: the restored top is lowered back on
  dir.follow(T0(11), (t, u) => { const a = lerp(0.9, 0.5, u); return { pos: [Math.sin(a) * 32, lerp(56, 50, u), Math.cos(a) * 32], look: [0, lerp(52, 46, u), 0] }; });
  // S12: inside the top suite looking out over the river
  dir.follow(T0(12), (t, u) => ({ pos: seg([0.9, 39.0, 0.6], [0.8, 38.8, -2.6], E.inOut(u)), look: seg([-7, 27, -40], [7, 24, -40], E.inOut(u)) }), 0.4);
  // S13: the ladder, then ride up beside the new outside lift
  dir.follow(T0(13), (t, u) => { const cy = t < wBolt ? lerp(9, 14, (t - T0(13)) / (wBolt - T0(13))) : Math.max(14, liftCar.position.y + 1.6);
    const a = lerp(0.35, 0.75, u); return { pos: [Math.sin(a) * 11, cy + 1.2, LZ + Math.cos(a) * 9], look: [0, cy + 1.6, 2] }; }, 0.8);
  // S14: Gus gag, low on the quay
  dir.follow(T0(14), (t, u) => { const k = E.inOut(u); return { pos: [lerp(10.7, 11.5, k), lerp(1.3, 1.6, k), GZ.z + lerp(5.8, 5.3, k)], look: [lerp(11.0, 11.6, k), lerp(2.3, 2.6, k), GZ.z - 0.2] }; }, 0.5);
  // S15: rise over the machine house edge to the hot tub on the top deck
  dir.follow(T0(15), (t, u) => { const k = E.inOut(u); const tw = V3(-4 * Math.cos(0.35), TY + 7.0, 4 * Math.sin(0.35)); const a = lerp(-0.9, 0.4, k), Rr = lerp(9, 6.5, k); return { pos: [tw.x + Math.sin(a + Math.PI) * Rr, lerp(TY + 8.5, TY + 12, k), tw.z + Math.cos(a + Math.PI) * Rr], look: [tw.x, tw.y + 0.2, tw.z] }; }, 0.6);
  // TITLE: golden-hour hero orbit with the river and old city behind
  dir.follow(T0(TITLE), (t, u) => { const k = E.linear(u), a = lerp(-0.15, 0.75, k), Rr = lerp(60, 50, k); return { pos: [4 + Math.sin(a) * Rr, lerp(12, 30, k), Math.cos(a) * Rr], look: [6, lerp(28, 32, k), -4] }; });
  // LAST: Gus on the won suitcase, camera gliding alongside at constant distance
  dir.follow(T0(LAST), (t, u) => {
    const a = finA(t), d = 4.2;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.2, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.12, -0.64) };
  }, 0.6);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wClosed, w50a, w1950, w40t, w1984, w30, wScrap, wMonument, wTwist, wPeople, wFrame6, wThree, w35, w45, wTwo, wEaten, wApart, wRestore, w2014, wWindows, wLift, wClaw, wWins, wTub, w50t, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wMonument, type: 'thud' }, { t: T0(1) + 4.4, type: 'thud' }, { t: wSpot, type: 'thud' }, { t: wClaw + 0.35, type: 'pop' }, { t: wWins, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

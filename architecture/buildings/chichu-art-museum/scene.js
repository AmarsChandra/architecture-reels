// Chichu Art Museum: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (...a) => new THREE.Vector3(...a);
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);

  // ======================= island world =======================
  const world = new THREE.Group(); scene.add(world);
  L.buildTerrain(world);
  const sea = kit.water(world, [4000, 4000], [0, L.SEA_Y, 0]);
  const isl = rng(41);
  for (let n = 0; n < 10; n++) {
    const a = -0.4 + n * 0.42, r = 900 + isl() * 300;
    const m = new THREE.Mesh(new THREE.ConeGeometry(70 + isl() * 90, 40 + isl() * 50, 7), kit.mat(n % 2 ? 0x7aa36a : 0x6d9862, { roughness: 1 }));
    m.scale.z = 0.55; m.position.set(Math.sin(a) * r, L.SEA_Y, Math.cos(a) * r); world.add(m);
  }
  // forest on the slopes (instanced)
  const tr = rng(7), crowns = [], trunks = [];
  for (let n = 0; n < 4200; n++) {
    const x = -520 + tr() * 1040, z = -520 + tr() * 1040, d = L.plateauD(x, z), y = L.groundY(x, z);
    if (d < 6 || y < L.SEA_Y + 3.5) continue;
    if (z > 60 && Math.abs(x - 8) < 3.2) continue;                       // lane down to the harbour
    if (z > 30 && (d < 60 || (d < 150 && Math.abs(x) < 95)) && Math.abs(x - 8) > 9) continue;                                      // open meadow below the plateau (sea side)
    const s = 1.5 + tr() * 1.6;
    crowns.push({ p: [x, y + 2.3 * s, z], s: [s * 1.3, s * 1.5, s * 1.3], r: tr() * 3 }); trunks.push({ p: [x, y + 0.8 * s, z], s: [s, s, s] });
  }
  for (let z = 200; z > 62; z -= 2.4) for (const sd of [-1, 1]) for (let row = 0; row < 3; row++) {      // trees lining the lane (hook fly-through)
    const x = 8 + sd * (3.8 + row * 3.2 + tr() * 1.6), zz = z + tr() * 1.5, y = L.groundY(x, zz); if (y < L.SEA_Y + 2.5 || (row > 0 && tr() < 0.4)) continue;
    const s = 1.1 + tr() * 0.9; crowns.push({ p: [x, y + 2.3 * s, zz], s: [s * 1.3, s * 1.5, s * 1.3], r: tr() * 3 }); trunks.push({ p: [x, y + 0.8 * s, zz], s: [s, s, s] });
  }
  L.inst(world, new THREE.IcosahedronGeometry(1.3, 0), kit.mat(0x4f8c45), crowns);
  const shr = []; for (let n = 0; n < 5000; n++) { const x = -150 + tr() * 300, z = 40 + tr() * 140, d = L.plateauD(x, z); if (d < 1 || d > 70) continue; const s = 0.5 + tr() * 0.9; shr.push({ p: [x, L.groundY(x, z), z], s: [s, s * (0.7 + tr() * 0.8), s], r: tr() * 6 }); }
  { const g = new THREE.ConeGeometry(0.5, 1.2, 5); g.translate(0, 0.5, 0); L.inst(world, g, kit.mat(0x5d9a45), shr, false); }
  L.inst(world, new THREE.CylinderGeometry(0.18, 0.25, 1.6, 5), kit.mat(P.trunk), trunks);
  // pines framing the plateau edge (they shake when the box lands)
  const edgeTrees = [];
  for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2, x = Math.cos(a) * 88, z = Math.sin(a) * 66; edgeTrees.push(kit.tree(world, [x, L.groundY(x, z), z], 1.6 + (k % 3) * 0.3)); }
  // harbour village on the shore below (sea side)
  const hr = rng(53);
  for (let n = 0; n < 34; n++) {
    const x = -150 + hr() * 300, z = 170 + hr() * 40, y = L.groundY(x, z);
    if (y < L.SEA_Y + 1.5 || y > L.SEA_Y + 14) continue;
    L.house(kit, world, [x, y, z], (hr() - 0.5) * 0.6, 0.9 + hr() * 0.3);
  }
  const pier = kit.box(world, [8, 1, 60], 0x9a8f7e, [10, L.SEA_Y - 0.4, 225]);
  // boats + the ferry
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); world.add(g);
    kit.box(g, [10, 1.6, 3.4], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [3.6, 2, 2.8], 0xf4f1ea, [-1.5, 1, 0]);
    const wake = kit.box(g, [16, 0.05, 2.4], 0xe8f4fa, [-13, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, z: 250 + n * 22, v: (n % 2 ? -1 : 1) * (5 + n * 1.3), x0: n * 95 });
  }
  on(t => boats.forEach(b => { const x = -380 + (((b.x0 + b.v * t) % 760) + 760) % 760; b.g.position.set(x, L.SEA_Y + 0.6, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  const ferry = new THREE.Group(); world.add(ferry);
  kit.box(ferry, [34, 3, 9], 0xf4f4f0, [0, -1.5, 0]); kit.box(ferry, [34.2, 0.8, 9.2], 0x3d6fb3, [0, -1.6, 0]);
  kit.box(ferry, [16, 3, 7], 0xffffff, [-3, 1.5, 0]); kit.box(ferry, [16.1, 0.9, 7.1], 0x2d3a46, [-3, 2.6, 0]);
  kit.box(ferry, [2, 3, 2], 0xe86a5c, [-6, 4.5, 0]);
  for (let k = 0; k < 18; k++) { const p = kit.box(ferry, [0.12, 1.1, 0.12], 0xffffff, [-16 + k * 1.9, 1.5, 4.4]); }
  kit.box(ferry, [34, 0.12, 0.12], 0xffffff, [0, 2.6, 4.4]);
  const ferryFolk = []; for (let k = 0; k < 7; k++) ferryFolk.push(kit.person(ferry, [-13 + k * 3.6, 1.5, 3.2]));
  const ferryWake = kit.box(world, [60, 0.06, 7], 0xeef7fb, [0, L.SEA_Y + 0.05, 0]); ferryWake.castShadow = false;
  // sun disc (for the brief) and a passing cloud
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe27a, fog: false })); scene.add(sunDisc);
  const cloud = new THREE.Group(); scene.add(cloud);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + (k % 3) * 2, 1), kit.mat(0xffffff, { roughness: 1, emissive: 0x777777 })); m.position.set(k * 6 - 18, Math.sin(k) * 2, (k % 2) * 5); m.scale.y = 0.55; m.castShadow = true; cloud.add(m); }

  // ======================= the plateau and the museum =======================
  // plan (x, z); y < 0 is underground. Levels at -4.5, -9, -13.5.
  const SQ = { x: -30, z: 10, h: 7 };
  const TRI = (() => { const cx = 16, cz = -4, R = 12.7; return [90, 210, 330].map(a => [cx + Math.cos(a * Math.PI / 180) * R, cz + Math.sin(a * Math.PI / 180) * R]); })();
  const TRIC = [16, -4];
  const PAINT = { x: 36, z: 22, hx: 9, hz: 6, y0: -9, y1: -3.5 };
  const SPH = { x: -16, z: -30, hx: 15, hz: 5, y0: -13.5, y1: -1.5 };
  const SKY = { x: 50, z: -22, h: 4.5 };
  const SLOTS = [L.rectPts(PAINT.x, PAINT.z, 6, 1.2), L.rectPts(SPH.x, SPH.z, 12, 0.8), L.rectPts(SKY.x, SKY.z, 2.2, 2.2)];
  const courtHoles = [L.rectPts(SQ.x, SQ.z, SQ.h, SQ.h), TRI];
  const turfMat = new THREE.MeshStandardMaterial({ color: 0x8fc163, roughness: 0.95, side: THREE.DoubleSide });
  const mkTurf = holes => { const m = new THREE.Mesh(L.turfGeo(holes), turfMat); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m; };
  const turfFull = mkTurf([]);
  const turfPit = mkTurf([L.rectPts(0, 0, 33, 23)]);
  const turfCourts = mkTurf([...courtHoles, ...SLOTS]);
  // rolling turf (S6): grows from the west edge
  const rollGeo = L.turfGeo([]); rollGeo.translate(PXo(), 0, 0);
  function PXo() { return L.PX + 4; }
  const turfRoll = new THREE.Mesh(rollGeo, turfMat); turfRoll.position.x = -PXo(); turfRoll.position.y = 0.05; turfRoll.castShadow = true; scene.add(turfRoll);
  const rollEdge = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 120, 14), kit.mat(0x7fb257)); rollEdge.rotation.x = Math.PI / 2; scene.add(rollEdge);
  // grass tufts on the plateau (detail for close shots)
  const tt = rng(23), tufts = [];
  for (let n = 0; n < 9000; n++) {
    const x = -78 + tt() * 156, z = -58 + tt() * 116; if (L.plateauD(x, z) > 0) continue;
    if (Math.abs(x - SQ.x) < SQ.h + 1 && Math.abs(z - SQ.z) < SQ.h + 1) continue;
    if (Math.hypot(x - TRIC[0], z - TRIC[1]) < 14) continue;
    const s = 0.5 + tt() * 0.6; tufts.push({ p: [x, 0, z], s: [s, s * (0.6 + tt() * 0.7), s], r: tt() * 6 });
  }
  const tuftGeo = new THREE.ConeGeometry(0.22, 0.7, 4); tuftGeo.translate(0, 0.35, 0);
  const tuftsM = L.inst(scene, tuftGeo, kit.mat(0x5f9a40), tufts, false);
  // glass skylight slots (appear with the courts)
  const slotG = new THREE.Group(); scene.add(slotG);
  for (const s of SLOTS) { const [a, , c] = [s[0], s[1], s[2]]; const w = c[0] - a[0], d = c[1] - a[1]; const m = kit.box(slotG, [w, 0.3, d], 0, [(a[0] + c[0]) / 2, -0.25, (a[1] + c[1]) / 2], { material: new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: 0.1, metalness: 0.4, emissive: 0x1d3a4a }) }); }
  // entrance path + visitors (for the reveal)
  const path = kit.box(scene, [3.2, 0.06, 40], 0xd8cdb4, [-4, 0.01, 42]); path.castShadow = false;
  const strollers = []; for (let n = 0; n < 9; n++) strollers.push(kit.person(scene, [0, 0, 0]));

  // ---- naive version: a big box on the hill ----
  const naive = new THREE.Group(); scene.add(naive);
  const NB = { w: 60, h: 13, d: 40 };
  kit.box(naive, [NB.w, NB.h, NB.d], 0, [0, 0, 0], { material: L.concreteMat(NB.w, NB.h) });
  for (let k = 0; k < 2; k++) kit.box(naive, [NB.w + 0.2, 1.4, NB.d + 0.2], 0x2d3a46, [0, 3 + k * 5, 0]);
  kit.box(naive, [8, 4, 0.4], 0x2d3a46, [0, 0, NB.d / 2 + 0.1]);
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(NB.w, NB.h, NB.d), new THREE.MeshBasicMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.6, depthWrite: false })); ghost.geometry.translate(0, NB.h / 2, 0); scene.add(ghost);
  const ghostEdges = new THREE.LineSegments(new THREE.EdgesGeometry(ghost.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })); ghost.add(ghostEdges);
  const eyesore = new THREE.Mesh(new THREE.TorusGeometry(46, 2.2, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff3b2e, fog: false })); eyesore.position.set(0, 7, 0); scene.add(eyesore);
  const lamps = [];
  for (let k = 0; k < 7; k++) { const g = new THREE.Group(); g.position.set(-30 + k * 10, 0, 40); g.scale.setScalar(1.6); scene.add(g); kit.box(g, [0.35, 6, 0.35], 0x3a3f47, [0, 0, 0]); kit.box(g, [1.6, 0.3, 0.6], 0x3a3f47, [0.6, 6, 0]); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1a8 })); b.position.set(1.2, 5.7, 0); g.add(b); lamps.push(g); }
  // the pit + diggers
  const pit = new THREE.Mesh(new THREE.BoxGeometry(66, 16, 46), new THREE.MeshStandardMaterial({ color: 0x8a6646, roughness: 1, side: THREE.BackSide })); pit.position.y = -8; pit.receiveShadow = true; scene.add(pit);
  const digs = [L.excavator(kit, scene), L.excavator(kit, scene, 0xf2c14e), L.excavator(kit, scene)];
  const spoil = [[-46, -30, 8], [46, 30, 7], [-48, 28, 6]].map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r * 1.6, r, 9), kit.mat(0x8a6646, { roughness: 1 })); m.position.set(x, 0, z); m.castShadow = true; scene.add(m); return m; });
  const crew = []; for (let n = 0; n < 8; n++) crew.push(L.worker(kit, scene, [0, 0, 0], n % 2 ? 0xff8a2b : 0x7ad151));

  // ---- x-ray: translucent earth + buried volumes ----
  const earth = new THREE.Mesh(new THREE.BoxGeometry(2 * L.PX + 6, 18, 2 * L.PZ + 6), new THREE.MeshStandardMaterial({ color: 0x9a6f48, transparent: true, opacity: 0.32, depthWrite: false, roughness: 1, side: THREE.DoubleSide })); earth.position.y = -9.01; scene.add(earth);
  const xray = new THREE.Group(); scene.add(xray);
  const volMat = new THREE.MeshStandardMaterial({ color: 0xd9d4cb, roughness: 0.8, emissive: 0x3a3833 });
  const glowMat = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.7, emissive: 0x000000 }));
  const vol = (cx, cz, w, d, y0, y1, m = volMat) => { const b = kit.box(xray, [w, y1 - y0, d], 0, [cx, y0, cz], { material: m }); b.userData.y0 = y0; b.userData.h = y1 - y0; return b; };
  const vols = [
    vol(SQ.x, SQ.z, 2 * SQ.h + 1.2, 2 * SQ.h + 1.2, -9.5, -0.4),
    vol(TRIC[0], TRIC[1], 22, 20, -9.5, -0.4),
    vol(-6, 30, 26, 8, -13.5, -0.4),                    // entrance block, 3 levels
    vol(-6, 10, 6, 34, -9, -4.5), vol(2, -4, 26, 5, -4.5, -0.4), vol(34, 6, 5, 24, -9, -4.5),
    vol(PAINT.x, PAINT.z, 2 * PAINT.hx, 2 * PAINT.hz, -9, -1, glowMat[0]),
    vol(SKY.x, SKY.z, 2 * SKY.h, 2 * SKY.h, -6, -0.4, glowMat[1]),
    vol(SPH.x, SPH.z, 2 * SPH.hx, 2 * SPH.hz, -13.5, -0.4, glowMat[2]),
    vol(44, -6, 5, 22, -6, -1.5), vol(-30, -14, 5, 24, -13.5, -9),
  ];
  const floorsG = new THREE.Group(); xray.add(floorsG);
  for (const y of [-13.5, -9, -4.5]) kit.box(floorsG, [26.6, 0.35, 8.6], 0x8e959c, [-6, y, 30]);

  // ---- courts (open to the sky) ----
  const courts = new THREE.Group(); scene.add(courts);
  const CY = -9;
  { const h = SQ.h, x = SQ.x, z = SQ.z;
    L.wall(courts, [x - h, z - h - 0.3], [x + h, z - h - 0.3], CY, 0); L.wall(courts, [x - h, z + h + 0.3], [x + h, z + h + 0.3], CY, 0);
    L.wall(courts, [x - h - 0.3, z - h], [x - h - 0.3, z + h], CY, 0); L.wall(courts, [x + h + 0.3, z - h], [x + h + 0.3, z + 0.5], CY, 0);
    L.wall(courts, [x + h + 0.3, z + 4.5], [x + h + 0.3, z + h], CY, 0); L.wall(courts, [x + h + 0.3, z + 0.5], [x + h + 0.3, z + 4.5], CY + 3.2, 0);
    const gf = kit.box(courts, [2 * h, 0.2, 2 * h], 0x7fae55, [x, CY - 0.2, z]);
    // corridor beyond the opening (glows)
    const cor = kit.box(courts, [10, 3.2, 4], 0, [x + h + 5.3, CY, z + 2.5], { material: new THREE.MeshStandardMaterial({ color: 0xeae4d8, emissive: 0x5a564e, side: THREE.BackSide }) });
  }
  const sqTufts = []; { const r = rng(3); for (let n = 0; n < 700; n++) { const s = 0.4 + r() * 0.5; sqTufts.push({ p: [SQ.x - SQ.h + 0.3 + r() * (2 * SQ.h - 0.6), CY, SQ.z - SQ.h + 0.3 + r() * (2 * SQ.h - 0.6)], s: [s, s * (0.6 + r()), s], r: r() * 6 }); } }
  L.inst(courts, tuftGeo, kit.mat(0x5f9a40), sqTufts, false);
  for (let k = 0; k < 3; k++) { const a = TRI[k], b = TRI[(k + 1) % 3], mx = (a[0] + b[0]) / 2 - TRIC[0], mz = (a[1] + b[1]) / 2 - TRIC[1], l = Math.hypot(mx, mz) || 1, ox = mx / l * 0.3, oz = mz / l * 0.3, ex = (b[0] - a[0]) * 0.03, ez = (b[1] - a[1]) * 0.03;
    L.wall(courts, [a[0] - ex + ox, a[1] - ez + oz], [b[0] + ex + ox, b[1] + ez + oz], CY, 0); }
  { const s = new THREE.Shape(); TRI.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    const f = new THREE.Mesh(g, kit.mat(0xbdb5a5)); f.position.y = CY + 0.01; f.receiveShadow = true; courts.add(f); }
  const rocks = []; { const r = rng(11); for (let n = 0; n < 160; n++) { const u = r(), v = r(); const a = Math.sqrt(u); const w0 = 1 - a, w1 = a * (1 - v), w2 = a * v;
      const x = TRI[0][0] * w0 + TRI[1][0] * w1 + TRI[2][0] * w2, z = TRI[0][1] * w0 + TRI[1][1] * w1 + TRI[2][1] * w2;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + r() * 0.55, 0), kit.mat([0x6f6a62, 0x847e74, 0x5a5650][n % 3], { roughness: 1 })); m.position.set(x, CY + 0.1, z); m.rotation.set(r() * 3, r() * 3, r() * 3); m.scale.y = 0.6 + r() * 0.8; m.castShadow = true; m.receiveShadow = true; courts.add(m); rocks.push(m); } }
  // sunbeams (additive) in the courts
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beamSQ = new THREE.Mesh(new THREE.BoxGeometry(2 * SQ.h - 1, 12, 2 * SQ.h - 1), beamMat); scene.add(beamSQ);
  const court2 = [];                                         // people in the courts
  for (let n = 0; n < 3; n++) court2.push(kit.person(scene, [0, 0, 0]));

  // ---- S8: cutters punch the courts; turf plugs drop away ----
  const cutMat = new THREE.MeshStandardMaterial({ color: 0xff5a3c, emissive: 0xff3b1e, emissiveIntensity: 0.7 });
  const mkCutter = pts => { const g = new THREE.Group(); scene.add(g); pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(l + 0.8, 5, 0.8), cutMat); m.position.set((a[0] + b[0]) / 2, 2.5, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.castShadow = true; g.add(m); }); return g; };
  const cutters = [mkCutter(courtHoles[0]), mkCutter(TRI)];
  const plugMat = new THREE.MeshStandardMaterial({ color: 0x8fc163, roughness: 0.95 });
  const plugs = courtHoles.map(pts => { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, [plugMat, kit.mat(0x8a6646)]); m.castShadow = true; scene.add(m); return m; });

  // ---- interiors (each shown only during its own shots) ----
  // S7 corridor
  const corr = new THREE.Group(); corr.position.set(0, -60, 0); scene.add(corr);
  L.wall(corr, [-2.6, -40], [-2.6, 40], 0, 5, 0.6); L.wall(corr, [2.6, -40], [2.6, 40], 0, 5, 0.6);
  kit.box(corr, [6, 0.4, 80], 0x8d8a84, [0, -0.4, 0]); kit.box(corr, [6, 0.4, 80], 0, [0, 5, 0], { material: L.concreteMat(6, 80) });
  const corrWalker = kit.person(corr, [0, 0, 0]);
  const corrDark = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); corrDark.renderOrder = 5; camera.add(corrDark); corrDark.position.z = -1; scene.add(camera);
  const corrArt = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), new THREE.MeshStandardMaterial({ map: L.pondTex(20 + k), emissive: 0x222222 })); m.position.set(k % 2 ? 2.25 : -2.25, 2.2, -8 - k * 9); m.rotation.y = k % 2 ? -Math.PI / 2 : Math.PI / 2; corr.add(m); corrArt.push(m); }

  // S13-S15 the painting room (rounded corners, glowing ceiling, 5 paintings, marble cube floor)
  const paint = new THREE.Group(); paint.position.set(0, -120, 0); scene.add(paint);
  const PW = 9, PD = 6, PH = 5.5, PRR = 2.2;
  { const outer = L.roundedRect(PW + 0.4, PD + 0.4, PRR + 0.4); outer.holes.push(L.roundedRect(PW, PD, PRR, new THREE.Path()));
    const g = new THREE.ExtrudeGeometry(outer, { depth: PH, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2);
    const w = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.9, emissive: 0x8d8b86 })); paint.add(w); }
  const marble = new THREE.Mesh(new THREE.ShapeGeometry(L.roundedRect(PW, PD, PRR), 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.4, emissive: 0x9a9894 })); marble.position.y = 0.002; paint.add(marble);
  const ceilGlow = new THREE.Mesh(new THREE.ShapeGeometry(L.roundedRect(PW - 0.8, PD - 0.8, PRR - 0.6), 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfffdf6 })); ceilGlow.position.y = PH - 0.4; paint.add(ceilGlow);
  const ceilRim = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s = L.roundedRect(PW + 0.4, PD + 0.4, PRR + 0.4); s.holes.push(L.roundedRect(PW - 0.8, PD - 0.8, PRR - 0.6, new THREE.Path())); return s; })(), 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xeeebe4, emissive: 0x9a978f, side: THREE.DoubleSide })); ceilRim.position.y = PH - 0.4; paint.add(ceilRim);
  const paintings = [];
  const pSpecs = [[0, -PD + 0.08, 0, 7.2, 2.0], [-4.6, PD - 0.08, Math.PI, 4.2, 2.0], [4.6, PD - 0.08, Math.PI, 4.2, 2.0], [-PW + 0.08, 0, Math.PI / 2, 4.6, 2.0], [PW - 0.08, 0, -Math.PI / 2, 4.6, 2.0]];
  pSpecs.forEach(([x, z, ry, w, h], k) => {
    const g = new THREE.Group(); g.position.set(x, 2.3, z); g.rotation.y = ry; paint.add(g);
    kit.box(g, [w + 0.24, h + 0.24, 0.06], 0xffffff, [0, -(h + 0.24) / 2, 0.02]);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: L.pondTex(3 + k), emissive: 0x444444, emissiveMap: null })); c.position.z = 0.06; g.add(c);
    paintings.push(g);
  });
  const paintFolk = []; for (let k = 0; k < 2; k++) paintFolk.push(kit.person(paint, [[-7.6, 7.6][k], 0, -3.6]));
  // marble cubes (2 cm) patch for the close-up
  const CU = 0.02, NCU = 120;
  const cubeI = new THREE.InstancedMesh(new THREE.BoxGeometry(CU * 0.9, CU * 0.9, CU * 0.9), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0x2a2928 }), NCU * NCU); paint.add(cubeI);
  { const c = new THREE.Color(); for (let i = 0; i < NCU * NCU; i++) { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1; c.setRGB(0.9 + 0.1 * h, 0.9 + 0.1 * h, 0.88 + 0.1 * h); cubeI.setColorAt(i, c); } }
  const CUX = -2.4, CUZ = 0.5;
  const slipperFeet = [0, 1].map(k => { const g = new THREE.Group(); paint.add(g); for (const s of [-1, 1]) { kit.box(g, [0.28, 0.07, 0.11], 0xd9c8a8, [0.05, 0, s * 0.08]); const leg = kit.box(g, [0.1, 0.5, 0.1], 0x2d2d33, [0, 0.07, s * 0.08]); } return g; });

  // S16 slipper anteroom
  const ante = new THREE.Group(); ante.position.set(0, -180, 0); scene.add(ante);
  L.wall(ante, [-8, -4], [8, -4], 0, 4.5); L.wall(ante, [-8, -4], [-8, 4], 0, 4.5); L.wall(ante, [8, -4], [8, -1.6], 0, 4.5); L.wall(ante, [8, 1.6], [8, 4], 0, 4.5); L.wall(ante, [8, -1.6], [8, 1.6], 3.2, 4.5);
  kit.box(ante, [16, 0.2, 8], 0xb9b4aa, [0, -0.2, 0]);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ color: 0xfffcf2 })); door.position.set(8.35, 1.6, 0); door.rotation.y = -Math.PI / 2; ante.add(door);
  kit.box(ante, [9, 0.12, 0.9], 0x8a6a4a, [-1.5, 0.45, -3.2]); kit.box(ante, [9, 0.12, 0.9], 0x8a6a4a, [-1.5, 1.05, -3.2]);
  const rackSl = []; for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const m = kit.box(ante, [0.32, 0.09, 0.13], 0xe0cfae, [-5.5 + (k % 6) * 1.5 + s * 0.09, k < 6 ? 0.51 : 1.11, -3.2]); m.rotation.y = Math.PI / 2; rackSl.push(m); }
  const anteFolk = []; for (let k = 0; k < 3; k++) anteFolk.push(kit.person(ante, [4.6 + k * 1.2, 0, -2.6 + (k % 2) * 0.5]));
  const gusSl = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.78, 0.16, 0.36], 0xe0cfae, [0.18, 0, 0]); kit.box(g, [0.36, 0.14, 0.38], 0xc9b48e, [0.38, 0.13, 0]); return g; });

  // S17 the sphere room: stepped floor, slot skylight, gilded forms, a big polished sphere
  const sph = new THREE.Group(); sph.position.set(0, -240, 0); scene.add(sph);
  const SL = 30, SW = 10, SH = 12;
  L.wall(sph, [-SL / 2, -SW / 2], [SL / 2, -SW / 2], 0, SH); L.wall(sph, [-SL / 2, SW / 2], [SL / 2, SW / 2], 0, SH); L.wall(sph, [-SL / 2, -SW / 2], [-SL / 2, SW / 2], 0, SH); L.wall(sph, [SL / 2, -SW / 2], [SL / 2, SW / 2], 0, SH);
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xc8c3ba, roughness: 0.6, emissive: 0x3a3834 });
  const stepH = x => 0.25 * (Math.floor(11.5 - Math.max(-1, Math.min(x, 11.5)) + (x < -5 ? (-5 - x) : 0)) + 1);   // rises toward -x, flat landing at x in [-5, -1]
  for (let k = 0; k < 26; k++) { const x = 12 - k - 0.5; kit.box(sph, [1.0, stepH(x), SW - 1.2], 0, [x, 0, 0], { material: stepMat }); }
  const SPHY = stepH(-3);                                       // sphere sits on the mid landing
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 40, 28), new THREE.MeshStandardMaterial({ color: 0x2b2a2e, roughness: 0.12, metalness: 0.65, emissive: 0x111111 })); ball.position.set(-3.0, SPHY + 1.1, 0); ball.castShadow = true; sph.add(ball);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a63a, roughness: 0.3, metalness: 0.7, emissive: 0x4a3510 });
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(j === 1 ? new THREE.CylinderGeometry(0.22, 0.22, 2.4, 3) : new THREE.BoxGeometry(0.4, 2.4, 0.4), gold); m.position.set(-13 + k * 3.2 + j * 0.7, 8.2, s * (SW / 2 - 0.6)); sph.add(m); }
  const sphCeil = kit.box(sph, [SL, 0.4, SW], 0, [0, SH, 0], { material: L.concreteMat(SL, SW) });
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(SL - 4, 1.0), new THREE.MeshBasicMaterial({ color: 0xffffff })); slot.rotation.x = Math.PI / 2; slot.position.set(0, SH - 0.02, 0); sph.add(slot);
  const sphBeam = new THREE.Mesh(new THREE.BoxGeometry(SL - 4, 1, 1.0), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })); sph.add(sphBeam);
  const glint = new THREE.PointLight(0xfff0d0, 30, 12, 1.6); sph.add(glint);
  const sphFolk = []; for (let k = 0; k < 3; k++) sphFolk.push(kit.person(sph, [0, 0, 0]));

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false; const GS = 1.0;
  const legs = gus.children.filter(o => o.isMesh && o.geometry.type === 'CylinderGeometry');

  // ---- labels ----
  const lbl = (txt, h = 4, o = {}) => kit.label(scene, txt, [0, 0, 0], h, o);
  const lHide = lbl('HIDE IT?', 12), lSun = lbl('SUNLIGHT ONLY', 9), lX = lbl('X', 18, { color: '#ff3b2e', stroke: '#ffffff' });
  const lSore = lbl('EYESORE!', 16, { color: '#ff3b2e', stroke: '#ffffff' }), lSink = lbl('SINK IT', 10);
  const lEarth = lbl('"IN THE EARTH"', 10), l2004 = lbl('2004', 15), l3 = lbl('3 LEVELS DEEP', 6);
  const dimRod = kit.rod(scene, [-6, -13.5, 36], [-6, 0, 36], 0.3, 0xffffff);
  const lDark = lbl('NO LAMPS', 0.9, { color: '#ff6b5a' });
  const lSq = lbl('SQUARE COURT', 2.0), lTri = lbl('TRIANGLE COURT', 2.4);
  const clock = L.liveLabel(scene, [0, 0, 0], 2.2, { maxChars: 6 });
  const lRoom = lbl('1 ROOM = 1 ARTWORK', 9);
  const lFive = lbl('5 PAINTINGS', 1.0), lRound = lbl('ROUNDED CORNERS', 0.9);
  const cnt = L.liveLabel(scene, [0, 0, 0], 0.12, { maxChars: 8 }), l2cm = lbl('2 cm', 0.08);
  const flops = [0, 1, 2].map(() => kit.bubble(scene, 'flop', [0, 0, 0], 0.55));
  const lSph = lbl('OVER 2 m', 1.5);
  const title = lbl('CHICHU ART MUSEUM', 13), sub = lbl('Naoshima · Japan · Tadao Ando', 7);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.15);
  const allLabels = [lHide, lSun, lX, lSore, lSink, lEarth, l2004, l3, lDark, lSq, lTri, clock, lRoom, lFive, lRound, cnt, l2cm, ...flops, lSph, title, sub, next];

  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const place = (o, x, y, z) => o.position.set(x, y, z);

  // ======================= timeline =======================
  const tLand = T0(2) + 0.7;
  on(t => {
    L.restoreBand();
    const gk = prog(t, T0(18) - 0.2, 1.4); setGolden(gk);
    // time of day: sun swings in the time-lapse (S11) and sweeps in the triangle court (S10)
    let az = 0.75, el = 0.95, cloudK = 0;
    if (inS(t, 10)) az = lerp(0.2, 1.1, prog(t, T0(10), D(10), ease.linear));
    if (inS(t, 11)) { const k = prog(t, T0(11), D(11), ease.linear); az = lerp(-0.9, 2.3, k); el = 0.35 + 0.75 * Math.sin(k * Math.PI); cloudK = Math.exp(-Math.pow((k - 0.55) / 0.12, 2)); }
    if (t >= T0(18)) { az = 0.4 + 0.3 * gk; el = lerp(0.95, 0.42, gk); }
    const sd = V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    sun.position.copy(sd.clone().multiplyScalar(260)); sun.target.position.set(0, 0, 0);
    const interior = inS(t, 7) || inS(t, 13, 17);
    hemi.intensity = (1.5 - 0.5 * gk) * (inS(t, 11) ? 0.75 + 0.25 * Math.sin(Math.max(0.3, el)) : 1);
    sun.intensity = 2.6 * (1 - 0.75 * cloudK) * (inS(t, 11) ? clamp(el * 1.6, 0.35, 1) : 1);
    // sun disc for the brief (S1)
    sunDisc.visible = inS(t, 1); { const k = prog(t, T0(1), D(1), ease.linear), a = lerp(-1.1, 0.4, k); sunDisc.position.set(Math.sin(a) * 200, 55 + Math.cos(a) * 30, -200); }
    cloud.visible = inS(t, 11); cloud.position.set(lerp(-120, 90, prog(t, T0(11), D(11), ease.linear)) + SQ.x, 55, SQ.z + 10);

    // ---- what exists when ----
    world.visible = !interior;
    const xr = inS(t, 5, 6) || inS(t, 12);
    turfFull.visible = !interior && (t < T0(4) || (inS(t, 8) && t < T0(8) + 1.5));
    turfPit.visible = inS(t, 4); pit.visible = inS(t, 4);
    turfCourts.visible = !interior && (t >= T0(8) + 1.5) && !inS(t, 12);
    turfRoll.visible = inS(t, 6); rollEdge.visible = turfRoll.visible;
    const rk = prog(t, T0(6) + 0.2, D(6) * 0.75, ease.inOut);
    turfRoll.scale.x = Math.max(0.001, rk); rollEdge.position.set(-PXo() + rk * 2 * PXo(), 1.1, 0); rollEdge.rotation.z = 0; rollEdge.rotation.y = 0;
    rollEdge.rotation.set(Math.PI / 2, rk * 30, 0);
    tuftsM.visible = turfFull.visible || turfCourts.visible;
    slotG.visible = turfCourts.visible || inS(t, 12);
    courts.visible = (t >= T0(8) + 1.2 && !interior) || inS(t, 12);
    earth.visible = xr; xray.visible = xr;
    floorsG.visible = inS(t, 5, 6);
    // volumes grow up from below in S5, glow in sequence in S12
    vols.forEach((v, i) => { const k = inS(t, 5) ? prog(t, T0(5) + 0.1 + i * 0.08, 0.6, ease.out) : 1; v.scale.y = Math.max(0.01, k); v.position.y = v.userData.y0 + v.userData.h * k / 2; });
    glowMat.forEach((m, k) => { const on = inS(t, 12) && t > T0(12) + 0.6 + k * 0.8; m.emissive.setHex(on ? 0xffc85a : 0x3a3833); m.emissiveIntensity = on ? 0.6 + 0.3 * Math.sin(t * 6 + k) : 1; });
    path.visible = t >= T0(18);
    const tHit = T0(8) + 1.4;
    cutters.forEach((g, k) => { const t0 = T0(8) + 0.2 + k * 0.25; g.visible = inS(t, 8) && t < tHit + 0.9; g.position.y = t < tHit ? lerp(40, 0, prog(t, t0, tHit - t0, ease.in)) : lerp(0, 3, prog(t, tHit, 0.8, ease.out)); });
    plugs.forEach((m, k) => { m.visible = inS(t, 8) && t >= tHit - 0.1 && t < tHit + 1.2; m.position.y = -1.15 - 8 * prog(t, tHit, 0.9, ease.in); m.rotation.z = 0; });
    // ghost box (S0) and the naive box (S2-S4)
    ghost.visible = t >= 2.4 && t < T0(1) + 0.6; if (ghost.visible) { const k = prog(t, 2.4, 0.5, ease.back); ghost.scale.set(1, Math.max(0.01, k), 1); ghost.material.opacity = 0.6 * (1 - prog(t, T0(1), 0.6)); }
    naive.visible = t >= T0(2) && t < T0(5);
    { let y = lerp(70, 0, prog(t, T0(2) + 0.1, 0.6, ease.in)); if (t > tLand) y = Math.abs(Math.sin((t - tLand) * 9)) * 1.6 * Math.exp(-(t - tLand) * 5);
      if (inS(t, 4)) y = lerp(0, -13.6, prog(t, T0(4) + 0.9, D(4) - 1.0, ease.inOut)); naive.position.y = y; }
    const shake = t > tLand && t < tLand + 1.2 ? Math.sin((t - tLand) * 30) * 0.12 * (1 - (t - tLand) / 1.2) : 0;
    edgeTrees.forEach((g, k) => (g.rotation.z = shake * (k % 2 ? 1 : -1)));
    eyesore.visible = inS(t, 3) && t > T0(3) + 0.8; { const k = 1 + 0.06 * Math.sin(t * 10); eyesore.scale.set(k, k, k); eyesore.rotation.set(-0.15, (t - T0(3)) * 0.0, 0); eyesore.lookAt(camera.position); }
    lamps.forEach((g, k) => { g.visible = inS(t, 1); g.scale.y = 1.6 * Math.max(0.01, prog(t, T0(1) + 0.2 + k * 0.12, 0.4, ease.back)); });
    // ferry
    { const x = lerp(-120, 60, clamp((t - T0(3) + 2) / 12)); ferry.position.set(x, L.SEA_Y + 1.6, 400); ferryWake.position.set(x - 45, L.SEA_Y + 0.05, 400); ferry.visible = ferryWake.visible = t < T0(4) && t > T0(2); ferryFolk.forEach((p, k) => { p.rotation.y = Math.sin(t * 2 + k) * 0.4; }); }
    // diggers + spoil (S4)
    digs.forEach((e, k) => {
      e.visible = inS(t, 4); if (!e.visible) return;
      const pos = [[-40, 0, -6, 0], [40, 0, 8, Math.PI], [-4, 0, -30, Math.PI / 2]][k]; e.position.set(pos[0], 0, pos[2]); e.rotation.y = pos[3];
      const c = ((t - T0(4)) * 0.8 + k * 0.33) % 1, dig = c < 0.5, q = dig ? c / 0.5 : (c - 0.5) / 0.5;
      e.userData.set(dig ? 0 : -1.4 * Math.sin(q * Math.PI), dig ? lerp(0.1, -0.35, q) : 0.5, dig ? lerp(-1.2, -0.5, q) : -1.0, dig ? -1.4 : -0.4, !dig);
    });
    spoil.forEach((m, k) => { m.visible = inS(t, 4); m.scale.set(1, Math.max(0.01, prog(t, T0(4) + 0.3 * k, D(4))), 1); m.position.y = 0; });
    crew.forEach((w, n) => {
      w.visible = inS(t, 4) || inS(t, 2);
      if (inS(t, 2)) { const a = n * 0.8 + t * 0.15; w.position.set(Math.cos(a) * 40, 0, Math.sin(a) * 30 + 2); w.rotation.y = -a; const run = t > tLand ? prog(t, tLand, 1.0) : 0; w.position.x += Math.cos(a) * run * 8; w.position.z += Math.sin(a) * run * 8; }
      else { const a = n * 0.8; w.position.set(Math.cos(a) * 36 + Math.sin(t * 1.5 + n) * 1.2, 0, Math.sin(a) * 26); w.rotation.y = t + n; }
    });
    // court people
    court2.forEach((p, n) => {
      p.visible = inS(t, 9, 11);
      if (inS(t, 10)) { p.position.set(TRIC[0] - 3 + n * 2.4 + Math.sin(t * 0.6 + n) * 0.6, CY, TRIC[1] + 4 + (n % 2)); p.rotation.y = n; }
      else { p.position.set(SQ.x + 4.8 - n * 1.4 + Math.sin(t * 0.5 + n) * 0.5, CY, SQ.z + 2.5 - n * 1.1); p.rotation.y = 1 + n; }
    });
    beamSQ.visible = inS(t, 9, 11);
    if (beamSQ.visible) { beamSQ.quaternion.setFromUnitVectors(V(0, 1, 0), sd.clone().normalize()); const q = 4.5 / Math.max(0.2, sd.y); beamSQ.position.set(SQ.x - sd.x * q, -4.5, SQ.z - sd.z * q);
      beamMat.opacity = (inS(t, 9) ? 0.14 * prog(t, T0(9) + 0.4, 1.0) : 0.1) * (1 - 0.8 * cloudK); beamSQ.scale.set(1, 1.1, 1); }
    strollers.forEach((p, n) => { p.visible = t >= T0(18); const z = 62 - ((t * 1.2 + n * 4.5) % 40); p.position.set(-4 + (n % 2 ? 0.8 : -0.8), 0, z); p.rotation.y = 0; });

    // ---- interiors ----
    corr.visible = inS(t, 7);
    if (corr.visible) { const k = prog(t, T0(7) + 0.4, 1.6); corrDark.material.opacity = 0.0 + 0.5 * k; corrWalker.position.set(Math.sin(t * 0.8) * 0.6, 0, -6 - (t - T0(7)) * 3.4); corrWalker.rotation.z = Math.sin(t * 5) * 0.03; }
    corrDark.visible = inS(t, 7) && corrDark.material.opacity > 0.01;
    paint.visible = inS(t, 13, 15);
    paintings.forEach((g, k) => { const s = inS(t, 13) ? prog(t, T0(13) + 0.5 + k * 0.35, 0.45, ease.back) : 1; g.scale.setScalar(Math.max(0.01, s)); });
    ceilGlow.material.color.setScalar(inS(t, 13) ? 0.6 + 0.4 * prog(t, T0(13) + 2.2, 1.0) : 1);
    paintFolk.forEach((p, k) => { p.visible = !inS(t, 15); p.position.x = [-7.6, 7.6][k] + Math.sin(t * 0.4 + k) * 0.3; p.rotation.y = t * 0.2 + k; });
    cubeI.visible = inS(t, 15);
    if (cubeI.visible) {
      const o = new THREE.Object3D(), w = prog(t, T0(15), D(15) * 0.7, ease.linear) * NCU * 1.1;
      for (let i = 0; i < NCU; i++) for (let j = 0; j < NCU; j++) {
        const r = Math.hypot(i - NCU * 0.2, j - NCU / 2), k = clamp((w - r) / 6), s = Math.max(0.001, ease.back(k));
        o.position.set(CUX + (i - NCU / 2) * CU, (CU * 0.45) * s + Math.max(0, 1 - k) * 0.03, CUZ + (j - NCU / 2) * CU); o.scale.setScalar(s); o.updateMatrix(); cubeI.setMatrixAt(i * NCU + j, o.matrix);
      }
      cubeI.instanceMatrix.needsUpdate = true;
    }
    marble.material.color.setHex(inS(t, 15) ? 0x55524d : 0xf4f2ee); marble.material.emissive.setHex(inS(t, 15) ? 0x111111 : 0x9a9894);
    slipperFeet.forEach((g, k) => { g.visible = inS(t, 15); const u = t - T0(15) - 1.6 - k * 0.6, x = CUX - 1.2 + u * 0.55; g.position.set(x, 0.035 + Math.max(0, Math.sin(u * 6 + k)) * 0.04, CUZ + 0.55 + k * 0.25); g.children.forEach((c, i) => { if (i % 2 === 0) c.position.x = 0.05 + Math.sin(u * 6 + i) * 0.08; }); });
    ante.visible = inS(t, 16);
    anteFolk.forEach((p, k) => { p.rotation.y = -0.8 + Math.sin(t * 0.7 + k) * 0.3; });
    sph.visible = inS(t, 17);
    if (sph.visible) { const k = prog(t, T0(17), D(17), ease.linear); const bz = lerp(-3.2, 3.2, k); sphBeam.position.set(0, (SH + SPHY + 1.1) / 2 + 0.5, bz * 0.6); sphBeam.scale.y = SH - SPHY; sphBeam.rotation.x = -0.35; glint.position.set(-3.0 + 1.6, SPHY + 3.2, bz * 0.8); glint.intensity = 26;
      sphFolk.forEach((p, n) => { p.position.set(7 + n * 1.8 + Math.sin(t * 0.5 + n) * 0.4, 0.2, -2 + n * 2); p.rotation.y = Math.PI + n; }); }

    // ---- Gus: slipper gag (S16), then the finale (S19) ----
    gus.visible = false; gusSl.forEach(s => (s.visible = false)); gus.rotation.set(0, 0, 0); gus.scale.setScalar(t >= T0(18) ? GS : 1);
    legs.forEach(l => (l.scale.y = 1, l.position.y = 0.15));
    if (inS(t, 16)) {
      gus.visible = true;
      const A = ante.position, tg = T0(16), tFit = tg + 1.3, tStep = tg + 2.0, tFly = tg + 3.9;
      let x = -4.2, y = 0, z = -1.4, ry = -0.3;
      if (t < tFit) { x = lerp(-6.5, -4.2, prog(t, tg, 1.0, ease.out)); y = Math.abs(Math.sin((t - tg) * 9)) * 0.25; ry = 0.4; }
      else if (t < tFly) {
        const k = clamp((t - tStep) / (tFly - tStep)), st = Math.min(2.999, k * 3), ph = st % 1, n = Math.floor(st);
        x = -4.2 + (t < tStep ? 0 : (n + ease.inOut(ph)) * 1.0); z = -1.4 + (t < tStep ? 0 : (n + ph) * 0.5);
        y = t < tStep ? 0 : Math.sin(ph * Math.PI) * 0.12; ry = -0.45; gus.rotation.z = t < tStep ? 0 : Math.sin(ph * Math.PI) * 0.18 * (n % 2 ? 1 : -1);
        gus.rotation.x = t < tStep ? 0 : Math.sin(ph * Math.PI) * 0.25 * (n % 2 ? 1 : -1);
      } else { const k = prog(t, tFly, 1.8, ease.in); x = lerp(-1.2, 8.6, k); y = lerp(0, 1.6, Math.sin(Math.min(1, k * 1.3) * Math.PI / 2)); z = lerp(0.1, 0, k); ry = -0.08; }
      gus.position.set(A.x + x, A.y + y, A.z + z); gus.rotation.y = ry; gus.updateMatrixWorld(true);
      const flying = t >= tFly || t < tFit && y > 0.1;
      gus.userData.flap(t, t >= tFly);
      if (t >= tFit - 0.25) gusSl.forEach((s, k) => {
        s.visible = true; const side = k ? 1 : -1, fitK = prog(t, tFit - 0.25, 0.3, ease.back);
        const local = V(0.05, 0.02, 0.15 * side); const wp = gus.localToWorld(local.clone());
        s.position.copy(wp); s.rotation.set(0, ry, 0); s.scale.setScalar(Math.max(0.01, fitK));
        if (t >= tFly) { s.position.y -= 0.35; s.rotation.z = -0.6 + Math.sin(t * 9 + k) * 0.35; }
        else if (t >= tStep) { const ph = (clamp((t - tStep) / (tFly - tStep)) * 3) % 1, lead = (Math.floor(clamp((t - tStep) / (tFly - tStep)) * 3) % 2) === k; if (lead) { s.position.x += Math.sin(ph * Math.PI) * 0.25; s.position.y += Math.sin(ph * Math.PI) * 0.08; s.rotation.z = Math.sin(ph * Math.PI) * 0.3; } }
      });
      flops.forEach((b, k) => { const ts = tStep + (k + 0.55) * (tFly - tStep) / 3; show(b, t, ts, ts + 0.7); if (b.visible) b.position.set(A.x - 4.2 + (k + 1) * 1.0 - 0.3, A.y + 1.7 + (k % 2) * 0.25, A.z - 1.4 + (k + 1) * 0.5); });
    } else flops.forEach(b => (b.visible = false));
    const PERCH = V(-21.5, 0.0, 21.5);
    if (t >= T0(18) + 1.0) {
      gus.visible = true;
      const k = prog(t, T0(18) + 1.0, T0(19) - T0(18) - 1.1, ease.out);
      gus.position.set(PERCH.x + lerp(-30, 0, k), PERCH.y + lerp(22, 0, k), PERCH.z + lerp(-26, 0, k));
      gus.userData.flap(t, k < 0.99 || (t > T0(19) + 0.4 && t < T0(19) + 1.0));
      if (k < 1) gus.rotation.y = -0.6;
      else { const c = finalCam(Math.max(t, T0(19))); gus.rotation.y = -Math.atan2(c.pos[2] - gus.position.z, c.pos[0] - gus.position.x) - 0.75 + Math.sin(t * 2.2) * 0.08; gus.rotation.z = Math.max(0, Math.sin(t * 3.4)) * 0.1; }
    }

    // ---- labels ----
    show(lHide, t, 2.8, T0(1)); place(lHide, 0, 28, 0);
    show(lSun, t, T0(1) + 0.4, T0(2)); place(lSun, 0, 30, 10);
    show(lX, t, T0(1) + 1.6, T0(2)); place(lX, 0, 9, 18);
    show(lSore, t, T0(3) + 1.0, T0(4)); place(lSore, 0, 44, 0);
    show(lSink, t, T0(4) + 0.6, T0(5)); place(lSink, 0, 24, 0);
    show(lEarth, t, T0(5) + 0.5, T0(6) + 0.4); place(lEarth, 0, 15, 0);
    show(l2004, t, T0(6) + 0.6, T0(7)); place(l2004, 0, 15, 0);
    show(l3, t, T0(6) + 1.9, T0(7)); place(l3, -6, 9, 36);
    dimRod.visible = inS(t, 6) && t > T0(6) + 1.7; if (dimRod.visible) kit.growRod(dimRod, prog(t, T0(6) + 1.7, 0.6, ease.out));
    show(lDark, t, T0(7) + 1.4, T0(8)); if (lDark.visible) { const p = corrWalker.getWorldPosition(V()); place(lDark, p.x, p.y + 3.2, p.z - 1); }
    show(lSq, t, T0(9) + 1.0, T0(10)); place(lSq, SQ.x - 2, CY + 6.5, SQ.z - 3);
    show(lTri, t, T0(10) + 0.8, T0(11)); place(lTri, TRIC[0], CY + 4.8, TRIC[1]);
    clock.visible = inS(t, 11); if (clock.visible) { pop(clock, t, T0(11) + 0.2); const hrs = 7 + prog(t, T0(11), D(11), ease.linear) * 11; clock.userData.set(`${Math.floor(hrs)}:${String(Math.floor((hrs % 1) * 6) * 10).padStart(2, '0')}`); place(clock, SQ.x, CY + 5.0, SQ.z); }
    show(lRoom, t, T0(12) + 0.3, T0(13)); place(lRoom, 10, 24, 0);
    show(lFive, t, T0(13) + 2.4, T0(14)); place(lFive, paint.position.x + 0.5, paint.position.y + 3.9, paint.position.z - PD + 0.4);
    show(lRound, t, T0(14) + 0.8, T0(15)); if (lRound.visible) { const f = V(); camera.getWorldDirection(f); f.y = 0; f.normalize(); lRound.position.copy(camera.position).addScaledVector(f, 4).add(V(0, 1.15, 0)); }
    cnt.visible = inS(t, 15); if (cnt.visible) { pop(cnt, t, T0(15) + 0.3); cnt.userData.set(Math.floor(prog(t, T0(15) + 0.3, D(15) * 0.6, ease.out) * 700000).toLocaleString('en-US')); }
    show(l2cm, t, T0(15) + D(15) * 0.55, T0(16));
    show(lSph, t, T0(17) + 1.6, T0(18)); place(lSph, sph.position.x - 3.0, sph.position.y + SPHY + 5.6, 0);
    show(title, t, T0(18) + 0.5, T0(19)); show(sub, t, T0(18) + 1.0, T0(19));
    place(title, -6, 33, -14); place(sub, -6, 25, -14);
    show(next, t, T0(19) + 0.5, 1e9);
    if (next.visible) { gus.updateMatrixWorld(true); const c = finalCam(t), hd = gus.localToWorld(V(0.68, 1.3, 0)); next.position.copy(hd).addScaledVector(c.right, 0.7).add(V(0, 0.1, 0)); }
  });

  // final shot geometry, shared by the camera and the "Next?" bubble
  function finalCam(t) {
    const u = clamp((t - T0(19)) / (END - T0(19))), p = gus.position.clone().add(V(0, 0.7 * GS, 0));
    const d = lerp(11.0, 10.0, u), a = -0.2 + 1.3 * u;
    const pos = V(p.x + Math.sin(a) * d, p.y + 0.3 * d, p.z + Math.cos(a) * d);
    const v = p.clone().sub(pos).normalize(), right = v.clone().cross(V(0, 1, 0)).normalize();
    const w = v.clone().applyAxisAngle(right, Math.atan(0.6 * Math.tan(THREE.MathUtils.degToRad(25))));
    return { pos: pos.toArray(), look: pos.clone().add(w.multiplyScalar(10)).toArray(), right };
  }

  // ======================= camera =======================
  const dir = L.avoidBand(L.withFollow(new Director(camera, { push: 0.16, drift: 0.28 })), scene);
  // S0-S1: skim the sea, the harbour and the forest at speed, rise onto the plateau, then orbit it
  const hp = []; for (let z = 205; z >= 70; z -= 5) hp.push(V(8, L.groundY(8, z) + 2.7 + Math.max(0, 95 - z) * 0.05, z));
  hp.push(V(6, 9, 66), V(1, 18, 70), V(-10, 26, 74));
  const hookPos = new THREE.CatmullRomCurve3(hp);
  const hl = hp.map((p, i) => (i < hp.length - 4 ? hp[Math.min(i + 4, hp.length - 1)].clone().add(V(0, -1.2, 0)) : V(0, 6, 0)));
  const hookLook = new THREE.CatmullRomCurve3(hl);
  dir.follow(0, (t, u) => {
    const tA = 2.9;
    if (t < tA) { const e = 0.84 * (t / tA); return { pos: hookPos.getPoint(e).toArray(), look: hookLook.getPoint(e).toArray() }; }
    if (t < T0(1)) { const k = (t - tA) / (T0(1) - tA), e = 0.84 + 0.16 * ease.out(k); return { pos: hookPos.getPoint(e).toArray(), look: hookLook.getPoint(e).toArray() }; }
    const k = (t - T0(1)) / D(1), a = lerp(0, 0.9, 0.3 * k + 0.7 * ease.inOut(k)), r = lerp(75.3, 66, k);
    const a0 = Math.atan2(-10, 74), rr = lerp(75.3, 58, ease.out(k));
    return { pos: [Math.sin(a0 + a) * rr, lerp(26, 16, ease.out(k)), Math.cos(a0 + a) * rr], look: [0, lerp(6, 8, k), 20] };
  });
  dir.add({ t0: T0(2), from: { pos: [44, 5, 44], look: [0, 8, 0] }, to: { pos: [34, 12, 38], look: [0, 6, 0] }, push: 0.05, drift: 0.2 });
  // S3: from the ferry deck, panning with the boat toward the box on the hill
  dir.follow(T0(3), (t, u) => { const fx = ferry.position.x; return { pos: [fx - 12 + u * 3, L.SEA_Y + 9.5, 411], look: [lerp(-10, 4, u), 4, 0] }; }, { fov: 14 });
  dir.add({ t0: T0(4), orbit: { center: [0, -4, 0], radius: 80, radius2: 62, height: 46, height2: 34, a0: 0.5, a1: 1.6, lookY: 0 }, push: 0 });
  dir.add({ t0: T0(5), orbit: { center: [0, -6, 4], radius: 58, radius2: 46, height: 24, height2: 32, a0: -1.0, a1: 1.0, lookY: 0 }, push: 0 });
  dir.follow(T0(7), (t, u) => { const z = -2 - (t - T0(7)) * 4.5; return { pos: [1.1 + 0.3 * Math.sin(t * 2), corr.position.y + 1.7, z + 12], look: [-0.6, corr.position.y + 1.5, z - 4] }; });
  dir.add({ t0: T0(8), orbit: { center: [-6, 0, 2], radius: 46, radius2: 38, height: 44, height2: 34, a0: 0.15, a1: 0.95, lookY: -2 }, push: 0 });
  // S9: drop into the square court
  dir.follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [SQ.x + lerp(3, 3.5, k), lerp(24, -6.6, k), SQ.z + lerp(5.5, 4.5, k)], look: [SQ.x + lerp(-2, -1, k), lerp(-9, -6.2, k), SQ.z + lerp(-2.5, -4, k)] }; });
  // S10: inside the triangle court, low among the rocks
  dir.follow(T0(10), (t, u) => { const a = lerp(2.2, 3.4, u); return { pos: [TRIC[0] + Math.cos(a) * 4.5, CY + lerp(1.3, 2.4, u), TRIC[1] + Math.sin(a) * 4.5], look: [TRIC[0] - Math.cos(a) * 6, CY + 3.2, TRIC[1] - Math.sin(a) * 6] }; });
  // S11: time-lapse looking across the square court
  dir.follow(T0(11), (t, u) => { const a = lerp(0.7, 1.5, u); return { pos: [SQ.x + Math.cos(a) * 5.2, CY + 2.0 + u * 1.2, SQ.z + Math.sin(a) * 5.2], look: [SQ.x - Math.cos(a) * 6, CY + 3.0, SQ.z - Math.sin(a) * 6] }; });
  dir.add({ t0: T0(12), orbit: { center: [8, -6, 0], radius: 58, radius2: 46, height: 42, height2: 32, a0: 0.75, a1: -0.45, lookY: 0 }, push: 0 });
  // S13-S14: inside the painting room, then round the corner
  dir.follow(T0(13), (t, u) => {
    const pp = paint.position;
    if (t < T0(14)) { const k = clamp((t - T0(13)) / D(13)); return { pos: [pp.x + lerp(-6.0, 5.0, k), pp.y + 2.0 + 0.25 * Math.sin(k * 6), pp.z - PD + 1.7], look: [pp.x + lerp(-4.4, 6.6, k), pp.y + 2.1, pp.z - PD] }; }
    const k = clamp((t - T0(14)) / D(14)), f = lerp(-0.2, 1.75, ease.cruise(k));
    const cp = [pp.x + lerp(3.6, 5.2, k), pp.y + 2.0, pp.z + lerp(-2.6, 0.4, k)];
    return { pos: cp, look: [cp[0] + Math.sin(f) * 5, pp.y + 2.0, cp[2] - Math.cos(f) * 5] };
  });
  dir.follow(T0(15), (t, u) => { const pp = paint.position, k = 0.4 * u + 0.6 * ease.inOut(u); return { pos: [pp.x + CUX - 0.9 + k * 1.3, pp.y + lerp(0.7, 0.45, k), pp.z + CUZ + 0.75], look: [pp.x + CUX - 0.4 + k * 1.3, pp.y + 0.0, pp.z + CUZ - 0.1] }; });
  dir.follow(T0(16), (t, u) => { const A = ante.position, g = gus.position; const tFly = T0(16) + 3.9;
    const fx = t < tFly ? clamp(g.x - A.x, -6.5, 0) : Math.min(g.x - A.x, 3.2), lx = t < tFly ? fx + 0.5 : g.x - A.x + 0.5;
    return { pos: [A.x + fx + 0.6 - u * 0.6, A.y + 1.6, A.z + 4.6 - u * 0.6], look: [A.x + lx, A.y + (t < tFly ? 0.6 : 0.6 + (g.y - A.y) * 0.6), A.z + (t < tFly ? -1.4 : -0.6)] }; });
  dir.follow(T0(17), (t, u) => { const s = sph.position; return { pos: [s.x + lerp(10, 4.5, u), s.y + lerp(5.5, 6.5, u), s.z + lerp(3.6, -2.2, u)], look: [s.x - 3.0, s.y + SPHY + 1.4, s.z] }; });
  dir.add({ t0: T0(18), from: { pos: [40, 9, 72], look: [-6, 6, -4] }, to: { pos: [18, 16, 46], look: [-8, 9, -6] }, ease: ease.linear, push: 0, drift: 0.25 });
  dir.follow(T0(19), (t, u) => { const c = finalCam(t); return { pos: c.pos, look: c.look }; });

  // camera near plane: close-up of the 2 cm cubes
  const baseNear = camera.near;
  on(t => { const nn = inS(t, 15) ? 0.05 : baseNear; if (camera.near !== nn) { camera.near = nn; camera.updateProjectionMatrix(); } });
  // labels that ride with the camera in the cube close-up
  on(t => {
    if (cnt.visible || l2cm.visible) {
      const pp = paint.position, base = V(pp.x + CUX, pp.y, pp.z + CUZ);
      const k = clamp((t - T0(15)) / D(15)), cx = base.x - 0.4 + (0.4 * k + 0.6 * ease.inOut(k)) * 1.3;
      cnt.position.set(cx, pp.y + 0.36, base.z - 0.25); l2cm.position.set(cx + 0.18, pp.y + 0.16, base.z + 0.05);
    }
  });

  // punches on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(3) + 1.0, T0(4), T0(8), at(/^2004|^two$/i, T0(6) - 0.1), at(/^three$/i, T0(6)), at(/^five$/i, T0(13) - 0.1), at(/^seven$|^700/i, T0(15) - 0.1), T0(16) + 3.9, at(/^two$/i, T0(17)), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.8, T0(1) + 0.4, T0(1) + 1.6, T0(3) + 1.0, T0(4) + 0.6, T0(5) + 0.5, T0(6) + 0.6, T0(6) + 1.9, T0(7) + 1.4, T0(9) + 1.0, T0(10) + 0.8, T0(11) + 0.2, T0(12) + 0.3, T0(13) + 2.4, T0(14) + 0.8, T0(15) + 0.3, T0(17) + 1.6, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  const tS = T0(16) + 2.0, tF = T0(16) + 3.9;
  [tLand, T0(8) + 1.4, T0(8) + 1.6, ...[0, 1, 2].map(k => tS + (k + 0.55) * (tF - tS) / 3)].forEach(t => sfx.push({ t, type: 'thud' }));
  sfx.push({ t: T0(8), type: 'ding' }, { t: T0(12) + 0.6, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  allLabels.forEach(o => (o.visible = false));
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

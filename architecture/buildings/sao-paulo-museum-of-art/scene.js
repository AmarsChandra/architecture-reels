// São Paulo Museum of Art: scene + shot list. One block per script sentence (T0(i)).
// Units are metres. The plot lies along x at the origin: museum box x -35..35, z -14..14; pillars at x = ±37.5, z = ±15.3.
// Avenida Paulista runs along x at z 31..51 (north = +z). South of the plot (z < -24) the ground drops into the valley.
import { withFollow, liveLabel, placeHud, colorMesh, vcMat, seeded, pavingTexture, asphaltTexture, facadeTexture, paintingTexture, makeBendable, bend, cityList } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const BX = 35, BZ = 14, BOT = 8.5, TOP = 22, PX = 37.5, PZ = 15.3, BEAM_Y0 = 19, BEAM_Y1 = 24;
  const CONCRETE = 0xbdb8ae, RED = 0xc8302a;
  const CLOTH = [0xd9433b, 0xf2b632, 0x2f7fc1, 0xe0457b, 0x3aa57a, 0x8e44ad, 0xf07f2b, 0x45b5c4];

  // ---------------- ground: plaza, sidewalks, avenue ----------------
  const pave = pavingTexture(3); pave.repeat.set(160 / 4, 56 / 4);
  const plazaMat = kit.mat(0xffffff, { unique: true }); plazaMat.map = pave;
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(160, 56), plazaMat); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0, 3); plaza.receiveShadow = true; scene.add(plaza);
  const asph = asphaltTexture(5); asph.repeat.set(1400 / 8, 20 / 8);
  const roadMat = kit.mat(0xffffff, { unique: true }); roadMat.map = asph;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 20), roadMat); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 41); road.receiveShadow = true; scene.add(road);
  kit.plane(scene, [1400, 4], 0xcfc8bb, [0, 0.03, 29.5]);
  kit.plane(scene, [1400, 6], 0xcfc8bb, [0, 0.03, 54]);
  kit.plane(scene, [1400, 300], 0xbdb6a8, [0, 0.0, 207]);
  // side lots beyond the plaza (same level)
  kit.plane(scene, [600, 56], 0xc9c2b4, [-380, -0.01, 3]); kit.plane(scene, [600, 56], 0xc9c2b4, [380, -0.01, 3]);
  { const L = [];
    for (let x = -700; x < 700; x += 9) { L.push({ s: [4, 0.04, 0.25], p: [x, 0.05, 36.5], c: 0xf4f1e8 }); L.push({ s: [4, 0.04, 0.25], p: [x, 0.05, 46], c: 0xf4f1e8 }); }
    L.push({ s: [1400, 0.04, 0.3], p: [0, 0.05, 41.2], c: 0xf2c14e }, { s: [1400, 0.04, 0.3], p: [0, 0.05, 40.8], c: 0xf2c14e });
    for (let k = 0; k < 9; k++) L.push({ s: [1.1, 0.04, 18], p: [-48 + k * 1.9, 0.05, 41], c: 0xf4f1e8 });          // crosswalk
    L.push({ s: [1400, 0.3, 0.4], p: [0, 0.15, 31.3], c: 0x9a9488 }, { s: [1400, 0.3, 0.4], p: [0, 0.15, 50.8], c: 0x9a9488 });
    colorMesh(scene, L); }

  // ---------------- valley to the south + downtown skyline ----------------
  { const slope = new THREE.Mesh(new THREE.PlaneGeometry(1400, 56), kit.mat(0x8faa6a)); slope.rotation.x = -Math.PI / 2 + Math.atan2(36, 40); slope.position.set(0, -18, -44); slope.receiveShadow = true; scene.add(slope);
    kit.plane(scene, [1400, 900], 0xa9a796, [0, -36, -520]);
    const V = cityList([-600, -880, 600, -80], { seed: 8, minH: 6, maxH: 34, cell: 26, fill: 0.75, y: -36, bands: false, skip: (x, z) => Math.abs(z + 150) < 14 });
    const F = cityList([-700, -900, 700, -520], { seed: 19, minH: 50, maxH: 150, cell: 30, fill: 0.7, y: -36, bands: false });
    const m = colorMesh(scene, V.concat(F), vcMat({ flat: true })); m.castShadow = false;
    // valley road with moving traffic dots
    kit.plane(scene, [1400, 12], 0x6a6d70, [0, -35.9, -150]);
    const trees = []; const r = seeded(31); const tg = new THREE.IcosahedronGeometry(1, 0);
    for (let k = 0; k < 340; k++) trees.push({ geo: tg, s: [3 + r() * 2, 3 + r() * 2.5, 3 + r() * 2], p: [-600 + r() * 1200, -36 + r() * 30 * 0 + 2.5, -66 - r() * 60], c: r() < 0.5 ? 0x5f9a48 : 0x77ad55 });
    for (let k = 0; k < 160; k++) { const z = -28 - r() * 34, y = ((z + 24) / 40) * 36; trees.push({ geo: tg, s: [2.5 + r() * 2, 2.5 + r() * 2, 2.5 + r() * 2], p: [-300 + r() * 600, y + 1.8, z], c: r() < 0.5 ? 0x5f9a48 : 0x86b85e }); }
    colorMesh(scene, trees, vcMat({ flat: true })); }
  const valleyCars = (() => { const a = []; const r = seeded(77);
    for (let k = 0; k < 26; k++) { const c = kit.car(scene, [0, -36, 0], kit.mat ? CLOTH[k % 8] : 0xffffff, 0); c.scale.setScalar(1.2); a.push({ c, x0: -600 + r() * 1200, v: (k % 2 ? 1 : -1) * (10 + r() * 6), z: -150 + (k % 2 ? 2.5 : -2.5) }); }
    return a; })();

  // ---------------- city along Avenida Paulista ----------------
  { const N = cityList([-500, 58, 500, 260], { seed: 4, minH: 25, maxH: 120, cell: 24, fill: 0.85, skip: (x, z) => x > -110 && x < 20 && z < 150 });
    const Sx = cityList([-500, -20, -48, 26], { seed: 6, minH: 25, maxH: 95, cell: 24, fill: 0.9 }).concat(cityList([48, -20, 500, 26], { seed: 7, minH: 25, maxH: 95, cell: 24, fill: 0.9 }));
    const m = colorMesh(scene, N.concat(Sx), vcMat({ flat: true })); m.castShadow = true; }
  // Trianon park across the avenue: dense trees
  { const r = seeded(12), L = [], tg = new THREE.IcosahedronGeometry(1, 0), trunk = new THREE.CylinderGeometry(0.25, 0.35, 1, 6);
    for (let k = 0; k < 420; k++) { const x = -108 + r() * 126, z = 58 + r() * 90, s = 3 + r() * 3;
      L.push({ geo: trunk, s: [1, 4, 1], p: [x, 2, z], c: 0x7a5a3e }); L.push({ geo: tg, s: [s, s * 1.1, s], p: [x, 4 + s * 0.8, z], ry: r() * 3, c: [0x4f8f3e, 0x5f9f48, 0x6faa55, 0x3f7f36][(r() * 4) | 0] }); }
    colorMesh(scene, L, vcMat({ flat: true })); }
  // street trees + lamps along both sidewalks (not in front of the plot: the view stays open)
  const streetTrees = [];
  { const r = seeded(14), L = [], tg = new THREE.IcosahedronGeometry(1, 0), trunk = new THREE.CylinderGeometry(0.18, 0.26, 1, 6), pole = new THREE.CylinderGeometry(0.1, 0.12, 1, 6);
    for (let x = -600; x < 600; x += 9) for (const z of [29.2, 54.5]) {
      if (z < 40 && Math.abs(x) < 50) continue;
      const s = 1.8 + r() * 1.0; L.push({ geo: trunk, s: [1, 3, 1], p: [x, 1.5, z], c: 0x7a5a3e }); L.push({ geo: tg, s: [s, s * 1.15, s], p: [x, 3 + s, z], ry: r() * 3, c: [0x4f8f3e, 0x5f9f48, 0x6faa55][(r() * 3) | 0] });
    }
    for (let x = -604.5; x < 600; x += 18) for (const z of [30.4, 52]) {
      if (z < 40 && Math.abs(x) < 46) continue;
      L.push({ geo: pole, s: [1, 8, 1], p: [x, 4, z], c: 0x3a3f45 }, { s: [0.3, 0.3, 2.4], p: [x, 8, z + (z < 40 ? 1.1 : -1.1)], c: 0x3a3f45 }, { s: [0.5, 0.2, 0.7], p: [x, 7.85, z + (z < 40 ? 2.1 : -2.1)], c: 0xf6efd8 });
    }
    // bus shelters and kiosks for close detail
    for (const x of [-140, -96, 70, 118, 170]) { L.push({ s: [5, 0.15, 1.8], p: [x, 2.6, 29.8], c: 0x3a3f45 }, { s: [0.12, 2.6, 0.12], p: [x - 2.4, 1.3, 30.5], c: 0x3a3f45 }, { s: [0.12, 2.6, 0.12], p: [x + 2.4, 1.3, 30.5], c: 0x3a3f45 }, { s: [4.6, 1.8, 0.08], p: [x, 1.4, 29.0], c: 0x9fc4d6 }); }
    colorMesh(scene, L, vcMat({ flat: true })); }
  // avenue traffic
  const cars = [];
  { const r = seeded(21), lanes = [[34, -1, 13], [38.5, -1, 16], [43.5, 1, 15], [48, 1, 12]];
    lanes.forEach(([z, s, v], li) => { for (let k = 0; k < 22; k++) { const c = kit.car(scene, [0, 0, z], kit.mat ? CLOTH[(k + li * 3) % 8] : 0, s > 0 ? 0 : Math.PI); cars.push({ c, z, v: s * (v + r() * 3), x0: -300 + k * 28 + r() * 10 }); } });
    // buses
    for (let k = 0; k < 4; k++) { const b = new THREE.Group(); kit.box(b, [12, 3, 2.6], 0x2f7fc1, [0, 0.4, 0]); kit.box(b, [12.05, 1, 2.65], 0x24313d, [0, 2.0, 0]); scene.add(b); cars.push({ c: b, z: k % 2 ? 48 : 34, v: k % 2 ? 11 : -11, x0: -200 + k * 140 }); } }

  // ---------------- lookout railing + people ----------------
  { const L = [];
    for (let x = -60; x <= 60; x += 2) L.push({ s: [0.1, 1.1, 0.1], p: [x, 0.55, -24], c: 0x3a3f45 });
    L.push({ s: [120, 0.12, 0.14], p: [0, 1.1, -24], c: 0x3a3f45 }, { s: [120, 0.08, 0.1], p: [0, 0.6, -24], c: 0x3a3f45 });
    colorMesh(scene, L); }
  const person = (parent, p, c, s = 1) => { const g = kit.person(parent, p, s); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.6, 8), kit.mat(c)); sh.position.y = 1.0; sh.castShadow = true; g.add(sh); return g; };
  const viewers = []; { const r = seeded(5);
    for (let k = 0; k < 14; k++) { const g = person(scene, [-40 + k * 6 + r() * 2, 0, -22.8], CLOTH[k % 8]); g.rotation.y = Math.PI; viewers.push({ g, ph: r() * 6 }); } }
  const walkers = []; { const r = seeded(9);           // sidewalk crowd facing the plot (S1, S3)
    for (let k = 0; k < 16; k++) { const g = person(scene, [-30 + k * 4 + r() * 2, 0, 28.6 + r() * 1.6], CLOTH[(k + 3) % 8]); walkers.push({ g, x: g.position.x, ph: r() * 6 }); } }

  const hookPeds = []; { const r = seeded(19);           // pedestrians on the sidewalk the hook camera races along
    for (let k = 0; k < 34; k++) { const x = 30 + k * 3.6 + r() * 2; const g = person(scene, [x, 0, 28.3 + r() * 1.6], CLOTH[k % 8]); hookPeds.push({ g, x, v: (r() < 0.5 ? -1 : 1) * (1 + r()), ph: r() * 6 }); } }
  // ---------------- naive solid block (S2-S5) ----------------
  const blockGeo = new THREE.BoxGeometry(2 * BX, 1, 2 * BZ); blockGeo.translate(0, -0.5, 0);
  const blockMat = kit.mat(0xffffff, { unique: true }); blockMat.map = pavingTexture(9); blockMat.map.repeat.set(70 / 6, 22 / 6);
  const block = new THREE.Mesh(blockGeo, blockMat); block.castShadow = block.receiveShadow = true; scene.add(block); block.visible = false;
  const blockSeams = new THREE.Group(); block.add(blockSeams);
  // 8 m bar (S4)
  const bar8 = new THREE.Group(); scene.add(bar8); bar8.visible = false;
  { const c = 0xff6b3d; kit.box(bar8, [0.4, BOT, 0.4], c, [BX + 1.2, 0, BZ + 1.2], { emissive: c, emissiveIntensity: 0.4 }); for (const y of [0, BOT]) kit.box(bar8, [2.2, 0.35, 0.4], c, [BX + 1.2, y - 0.17, BZ + 1.2], { emissive: c, emissiveIntensity: 0.4 }); }
  // forest of columns (S5)
  const cols = []; { const m = kit.mat(0xa9a59d);
    for (let x = -30; x <= 30.1; x += 7.5) for (const z of [-10, -3.3, 3.3, 10]) { const c = kit.box(scene, [1.3, BOT, 1.3], 0, [x, 0, z], { material: m }); c.geometry.translate(0, BOT / 2, 0); c.position.y = 0; c.visible = false; cols.push({ m: c, x, z, tA: T0(5) + 0.4 + (Math.abs(x) / 30) * 1.1 + (z + 10) * 0.02 }); } }

  // ---------------- the real structure: pillars, beams, hangers, box ----------------
  const pillarMat = kit.mat(CONCRETE, { unique: true }), beamMat = kit.mat(CONCRETE, { unique: true });
  const pillars = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const m = kit.box(scene, [2.6, BEAM_Y1, 3.4], 0, [sx * PX, 0, sz * PZ], { material: pillarMat }); m.geometry.translate(0, BEAM_Y1 / 2, 0); m.position.y = 0; pillars.push(m); m.visible = false; }
  const BL = 2 * PX + 2.6;
  const beams = [-1, 1].map(sz => { const g = new THREE.BoxGeometry(BL, BEAM_Y1 - BEAM_Y0, 2.4, 32, 1, 1); const m = new THREE.Mesh(g, beamMat); m.castShadow = m.receiveShadow = true; m.position.set(0, (BEAM_Y0 + BEAM_Y1) / 2, sz * PZ); scene.add(m); m.visible = false; return makeBendable(m); });
  // prestressing cables inside the beams (S10)
  const cableMat = kit.mat(0xffa23a, { emissive: 0xff7a1a, emissiveIntensity: 0.9 });
  const cables = [];
  for (const b of beams) for (const dy of [-1.6, -0.9, -0.2]) { const g = new THREE.BoxGeometry(BL - 1, 0.22, 0.22, 32, 1, 1); const m = new THREE.Mesh(g, cableMat); m.position.set(0, b.position.y + dy, b.position.z + (b.position.z > 0 ? 1.25 : -1.25)); scene.add(m); m.visible = false; cables.push(makeBendable(m)); }
  // red paint sleeves (S16): grow along the beams and up the pillars
  const redMat = kit.mat(RED, { roughness: 0.7 });
  const redBeams = beams.map(b => { const g = new THREE.BoxGeometry(BL + 0.12, BEAM_Y1 - BEAM_Y0 + 0.12, 2.52); g.translate(BL / 2, 0, 0); const m = new THREE.Mesh(g, redMat); m.castShadow = true; m.position.set(-BL / 2 - 0.06, b.position.y, b.position.z); scene.add(m); m.visible = false; return m; });
  const redPillars = pillars.map(p => { const g = new THREE.BoxGeometry(2.72, BEAM_Y1 - 0.02, 3.52); g.translate(0, (BEAM_Y1 - 0.02) / 2, 0); const m = new THREE.Mesh(g, redMat); m.castShadow = true; m.position.set(p.position.x, 0, p.position.z); scene.add(m); m.visible = false; return m; });

  // museum box (group so it can sag with the beams)
  const box = new THREE.Group(); scene.add(box); box.visible = false;
  const fac = facadeTexture();
  const facMat = (rep) => { const t = fac.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.25, metalness: 0.2 }); };
  const slabMat = kit.mat(0xd9d4cb);
  const slabBot = kit.box(box, [2 * BX, 0.9, 2 * BZ], 0, [0, BOT, 0], { material: slabMat });
  const slabMid = kit.box(box, [2 * BX, 0.45, 2 * BZ], 0, [0, 15, 0], { material: kit.mat(0xe8e2d6) }); slabMid.castShadow = false;
  const roof = kit.box(box, [2 * BX + 0.4, 0.6, 2 * BZ + 0.4], 0, [0, TOP - 0.6, 0], { material: kit.mat(0xcfc9bd) }); roof.castShadow = false;
  const FH = TOP - 0.6 - (BOT + 0.9);
  const facades = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * BX, FH), facMat(2 * BX / 6)); m.position.set(0, BOT + 0.9 + FH / 2, s * BZ); box.add(m); m.renderOrder = 1; facades.push(m); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * BZ, FH), facMat(2 * BZ / 6)); m.rotation.y = Math.PI / 2; m.position.set(s * BX, BOT + 0.9 + FH / 2, 0); box.add(m); m.renderOrder = 1; facades.push(m); }
  // hangers: from the beams down the outside of the glass to the bottom slab
  const hangers = [];
  for (const sz of [-1, 1]) for (let x = -33; x <= 33.1; x += 6) { const m = kit.rod(box, [x, BEAM_Y0, sz * (BZ + 0.35)], [x, BOT, sz * (BZ + 0.35)], 0.13, 0x2a2f33); hangers.push(m); }
  // lower floor contents: a few people inside (visible through the glass)
  { const r = seeded(41); for (let k = 0; k < 14; k++) person(box, [-30 + r() * 60, BOT + 0.9, -11 + r() * 22], CLOTH[k % 8]); }

  // ---------------- gallery on the top floor: partitions (S12) + glass easels (S13+) ----------------
  const GF = 15.45;                                       // gallery floor level
  const parts = [-24, -12, 0, 12, 24].map(x => { const m = kit.box(box, [0.5, 5.8, 22], 0xf1ede4, [x, GF, 0]); m.geometry.translate(0, 2.9, 0); m.position.y = GF; return m; });
  const easels = []; { const r = seeded(51);
    for (let x = -30; x <= 30.1; x += 4) for (let z = -10; z <= 10.1; z += 4) easels.push({ x: x + (r() - 0.5) * 0.8, z: z + (r() - 0.5) * 0.6, k: (r() * 12) | 0, w: 0.75 + r() * 0.5, h: 0.65 + r() * 0.5, tA: 0 }); }
  easels.forEach(e => { e.tA = T0(13) + 0.25 + ((e.x + 30) / 60) * D(13) * 0.55 + Math.abs(e.z) * 0.015; });
  const NE = easels.length;
  const baseIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), kit.mat(0xa8a49c), NE); baseIM.castShadow = true; box.add(baseIM);
  const glassIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 2.4, 1.25), new THREE.MeshStandardMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1, depthWrite: false }), NE); box.add(glassIM); glassIM.renderOrder = 2;
  const wedgeIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.12, 0.3), kit.mat(0x9a7448), NE); box.add(wedgeIM);
  const labelIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.4, 0.6), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.2 }), NE); box.add(labelIM);
  const pTex = Array.from({ length: 12 }, (_, k) => paintingTexture(k));
  const pIMs = pTex.map(t => { const n = easels.filter(e => e.k === pTex.indexOf(t)).length; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1, 1), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), Math.max(1, n)); m.count = 0; box.add(m); return m; });
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
  function setEasels(t) {
    const cnt = pIMs.map(() => 0);
    easels.forEach((e, n) => {
      const k = t < e.tA ? 0 : prog(t, e.tA, 0.45, ease.back), s = Math.max(0.001, k);
      _q.identity();
      _p.set(e.x, GF + 0.25 * s, e.z); _s.set(s, s, s); _m.compose(_p, _q, _s); baseIM.setMatrixAt(n, _m);
      _p.set(e.x, GF + (0.5 + 1.1) * s, e.z); _m.compose(_p, _q, _s); glassIM.setMatrixAt(n, _m);
      _p.set(e.x, GF + 0.56 * s, e.z); _m.compose(_p, _q, _s); wedgeIM.setMatrixAt(n, _m);
      _p.set(e.x - 0.035 * s, GF + 1.45 * s, e.z); _m.compose(_p, _q, _s); labelIM.setMatrixAt(n, _m);
      const im = pIMs[e.k]; _p.set(e.x + 0.05 * s, GF + (1.55 + e.h * 0.25) * s, e.z); _s.set(s, e.h * s, e.w * s); _m.compose(_p, _q, _s); im.setMatrixAt(cnt[e.k]++, _m);
    });
    pIMs.forEach((im, k) => { im.count = cnt[k]; im.instanceMatrix.needsUpdate = true; });
    [baseIM, glassIM, wedgeIM, labelIM].forEach(m => m.instanceMatrix.needsUpdate = true);
  }
  // gallery visitors (S13-S14)
  const gVisitors = []; { const r = seeded(61);
    for (let k = 0; k < 16; k++) { const e = easels[(k * 7 + 3) % NE]; const g = person(box, [e.x + 1.6 + r() * 0.6, GF, e.z + (r() - 0.5) * 0.8], CLOTH[k % 8]); g.rotation.y = Math.PI / 2 * 0 + Math.PI; g.visible = false; gVisitors.push({ g, tA: T0(13) + 1.2 + k * 0.12, ph: r() * 6 }); } }
  const EK = easels.reduce((b, e) => (Math.abs(e.x - 2) + Math.abs(e.z - 2) < Math.abs(b.x - 2) + Math.abs(b.z - 2) ? e : b), easels[0]);   // hero easel (S14)

  // ---------------- the free square: market, stage, crowd (S11+) ----------------
  const market = new THREE.Group(); scene.add(market); market.visible = false;
  const stalls = []; { const r = seeded(71);
    for (let k = 0; k < 12; k++) { const g = new THREE.Group(); const x = -28 + (k % 6) * 9.5, z = k < 6 ? -8 : 7; g.position.set(x, 0, z); market.add(g);
      kit.box(g, [3.2, 0.9, 1.6], 0x9a7448, [0, 0, 0]);
      for (const sx of [-1.5, 1.5]) for (const sz of [-0.7, 0.7]) kit.box(g, [0.08, 2.4, 0.08], 0x3a3f45, [sx, 0, sz]);
      const cc = [0xf2b632, 0x2f7fc1, 0x3aa57a, 0xe0457b, 0xf07f2b, 0x45b5c4][k % 6];
      const can = kit.box(g, [3.6, 0.15, 2.2], cc, [0, 2.4, 0]); can.rotation.z = (k % 2 ? 0.08 : -0.08);
      for (let j = 0; j < 4; j++) kit.box(g, [0.5, 0.35, 0.5], [0xe86a5c, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][(j + k) % 4], [-1.1 + j * 0.72, 0.9, 0]);
      stalls.push({ g, tA: T0(11) + 0.2 + k * 0.12 }); } }
  const stageG = new THREE.Group(); market.add(stageG); stageG.position.set(26, 0, 0);
  kit.box(stageG, [8, 1.1, 6], 0x3a3f45, [0, 0, 0]);
  for (const s of [-1, 1]) kit.box(stageG, [1.2, 3.2, 1.2], 0x1f2328, [0, 1.1, s * 3.4]);
  const band = [0, 1, 2].map(k => person(stageG, [-1 + k * 1.2, 1.1, -1.4 + k * 1.4], CLOTH[(k + 5) % 8]));
  const crowd = []; { const r = seeded(81);
    for (let k = 0; k < 70; k++) { const g = person(scene, [0, 0, 0], CLOTH[k % 8]); g.visible = false;
      crowd.push({ g, x0: -32 + r() * 52, z0: -12 + r() * 24, vx: (r() - 0.5) * 2.4, vz: (r() - 0.5) * 0.8, ph: r() * 6, tA: T0(11) + 0.3 + r() * 1.6 }); } }

  // ---------------- Gus gag (S15): goalkeeper under the span ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const GZx = 5, kick = V3(-8, 0, 1.6);
  const cones = [-2.3, 2.3].map(z => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 10), kit.mat(0xf07f2b)); m.position.set(GZx + 0.6, 0.4, z); m.castShadow = true; scene.add(m); m.visible = false; return m; });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), kit.mat(0xf2e6c8, { roughness: 0.6 })); ball.castShadow = true; scene.add(ball); ball.visible = false;
  { const dots = new THREE.Mesh(new THREE.IcosahedronGeometry(0.335, 0), kit.mat(0x2b4a6f, { roughness: 0.6 })); dots.scale.set(1, 1, 1); dots.material.wireframe = true; ball.add(dots); }
  const kids = [0, 1, 2].map(k => person(scene, [kick.x - (k ? 2 + k * 1.5 : 0), 0, kick.z + (k ? (k === 1 ? -2.5 : 3) : 0)], CLOTH[(k + 2) % 8], k ? 0.7 : 0.85));
  kids.forEach(k => { k.rotation.y = 0; k.visible = false; });
  const tKick = T0(15) + 0.45, tDive = at(/^div/i, T0(15) + 1.2, T0(15) + 2.1), tPast = at(/^past/i, T0(15) + 2.5, T0(15) + 4.2);

  // ---------------- ending perch ----------------
  const GE = V3(-27, 0, 21.5), GS = 1.4;                  // Gus stands on the plaza in front of the west pillars

  // ---------------- HUD overlays (screen-anchored; caption band ~ sy -0.1..0.1, keep clear) ----------------
  const hud = [];
  const H = (spr, t0, t1, sx, sy, frac) => { const b = spr.userData.baseScale; frac = Math.min(frac, 0.86 / (b.x / b.y)); spr.visible = false; hud.push({ spr, t0, t1, sx, sy, frac }); return spr; };
  const lbl = (text, o = {}) => kit.label(scene, text, [0, 0, 0], 1, o);
  const bub = text => kit.bubble(scene, text, [0, 0, 0], 1);
  const P1 = 1.2, P2 = 0.62;
  H(lbl('AVENIDA PAULISTA'), T0(1) + 0.3, T1(1) + 0.1, 0, P1, 0.14);
  H(lbl('VIEW STAYS OPEN', { color: '#ffe08a' }), at(/^rule/i, T0(1), T0(1) + 3) ?? T0(1) + 3, T1(1) + 0.1, 0, P2, 0.14);
  H(lbl('VIEW BLOCKED!', { color: '#ff5a3c', stroke: '#ffffff' }), at(/^slam/i, T0(3), T0(3) + 1.5) ?? T0(3) + 1, T1(3) + 0.1, 0, P1, 0.14);
  const w8 = at(/^(eight|8)/i, T0(4), T0(4) + 1.6);
  H(lbl('≈ 8 m UP', { color: '#ffb38a' }), w8 ?? T0(4) + 2, T1(4) + 0.1, 0, P1, 0.14);
  H(lbl('TOO MANY COLUMNS', { color: '#ff5a3c', stroke: '#ffffff' }), at(/^column/i, T0(5), T0(5) + 1.5) ?? T0(5) + 1.2, T1(5) + 0.1, 0, P1, 0.14);
  const w4 = at(/^(four|4)/i, T0(6) + 1, T0(6) + 1.8);
  H(lbl('JUST 4 PILLARS', { color: '#ffe08a' }), w4 ?? T0(6) + 2, T1(6) + 0.1, 0, P1, 0.14);
  const wBeams = at(/^beam/i, T0(7), T0(7) + 1.5);
  H(lbl('2 GIANT BEAMS', { color: '#ffe08a' }), wBeams ?? T0(7) + 1.5, T1(7) + 0.1, 0, P1, 0.14);
  H(lbl('BOX HANGS BELOW', { color: '#ffffff' }), at(/^hang/i, T0(7), T0(7) + 2.4) ?? T0(7) + 2.6, T1(7) + 0.1, 0, P2, 0.14);
  const w74 = at(/^(74|seventy)/i, T0(8), T0(8) + 1.5);
  const span = H(liveLabel(scene, [0, 0, 0], 1, { maxChars: 10, color: '#ffb38a' }), T0(8) + 0.4, T1(8) + 0.1, 0, P1, 0.14);
  H(lbl('SAG!', { color: '#ff5a3c', stroke: '#ffffff' }), at(/^sag/i, T0(9), T0(9) + 1.5) ?? T0(9) + 2.2, T1(9) + 0.1, 0, P1, 0.14);
  const wPre = at(/^pre/i, T0(10), T0(10) + 1.5);
  H(lbl('PRESTRESSED', { color: '#ffd07a' }), wPre ?? T0(10) + 1, T1(10) + 0.1, 0, P1, 0.14);
  H(lbl('STEEL CABLES PULLED TIGHT', { color: '#ffffff' }), at(/^cable/i, T0(10), T0(10) + 2.5) ?? T0(10) + 2, T1(10) + 0.1, 0, P2, 0.14);
  H(lbl('A FREE PUBLIC SQUARE', { color: '#d9f29a' }), at(/^free/i, T0(11), T0(11) + 1.5) ?? T0(11) + 1, T1(11) + 0.1, 0, P1, 0.14);
  H(lbl('ONE OPEN GALLERY', { color: '#ffe9c2' }), at(/^walls/i, T0(12) + 1, T0(12) + 2.5) ?? T0(12) + 2, T1(12) + 0.1, 0, P1, 0.14);
  H(lbl('GLASS EASELS', { color: '#bfe9ff' }), at(/^glass/i, T0(13), T0(13) + 1.5) ?? T0(13) + 1, T1(13) + 0.1, 0, P1, 0.14);
  H(lbl('LABEL ON THE BACK', { color: '#ffe08a' }), at(/^label/i, T0(14), T0(14) + 1) ?? T0(14) + 0.3, T1(14) + 0.1, 0, P1, 0.14);
  H(bub('I got it!'), tDive - 0.9, tDive + 0.2, 0.05, P2, 0.12);
  H(lbl('GOAL!', { color: '#ffe08a' }), tPast + 0.1, T1(15) + 0.1, 0, P1, 0.14);
  const w1968 = at(/^(1968|nineteen)/i, T0(16), T0(16) + 3.5);
  H(lbl('OPENED 1968', { color: '#ffe9c2' }), w1968 ?? T0(16) + 2.4, T1(16) + 0.1, 0, P1, 0.14);
  const wRed = at(/^red/i, T0(16) + 2, T0(16) + 5.5);
  H(lbl('PAINTED RED', { color: '#ff7a5c', stroke: '#ffffff' }), wRed ?? T0(16) + 4.5, T1(16) + 0.1, 0, P2, 0.14);
  H(lbl('SÃO PAULO MUSEUM OF ART'), T0(17) + 0.5, timing.duration + 1, 0, 1.2, 0.14);
  H(lbl('Lina Bo Bardi · São Paulo', { color: '#ffe9c2' }), T0(17) + 1.0, T0(18) + 0.1, 0, 0.84, 0.075);
  H(bub('Next?'), T0(18) + 0.5, timing.duration + 1, 0.2, -0.6, 0.15);

  // ---------------- timeline ----------------
  const tRed = wRed ?? T0(16) + 4;
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    // traffic
    cars.forEach(o => { const L = 700; let x = ((o.x0 + o.v * t + 350) % L + L) % L - 350; o.c.position.set(x, 0, o.z); });
    valleyCars.forEach(o => { const L = 1200; let x = ((o.x0 + o.v * t + 600) % L + L) % L - 600; o.c.position.set(x, -36, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; });
    hookPeds.forEach(p => { p.g.visible = t < T0(1); p.g.position.x = p.x + p.v * t; p.g.rotation.y = p.v > 0 ? Math.PI / 2 : -Math.PI / 2; p.g.position.y = Math.abs(Math.sin(t * 7 + p.ph)) * 0.06; });
    viewers.forEach(v => { v.g.rotation.z = Math.sin(t * 1.3 + v.ph) * 0.04; v.g.visible = t < T0(11); });
    walkers.forEach(w => { w.g.position.x = w.x + Math.sin(t * 0.6 + w.ph) * 1.2; w.g.rotation.y = Math.PI + Math.sin(t * 0.8 + w.ph) * 0.3; w.g.visible = t < T0(11); });

    // naive block: rises (S2), lifts (S4), columns (S5)
    const bVis = t >= T0(2) && t < T0(7);
    block.visible = bVis;
    if (bVis) {
      const g = prog(t, T0(2) + 0.15, D(2) - 0.3, ease.out), lift = prog(t, T0(4) + 0.3, D(4) - 0.6, ease.inOut);
      const bot = lift * BOT, top = Math.max(0.05, g * TOP);
      block.position.y = top; block.scale.y = Math.max(0.01, top - bot);
      block.position.y += Math.sin(t * 9) * 0.04 * (t > T0(4) && t < T0(5) ? 1 : 0);
    }
    bar8.visible = t >= (w8 ?? T0(4) + 1.5) - 0.3 && t < T0(5);
    bar8.scale.y = 1;
    cols.forEach(c => { const up = t < c.tA ? 0 : prog(t, c.tA, 0.35, ease.back), dn = prog(t, T0(6) + 0.2 + Math.abs(c.x) * 0.012, 0.5, ease.in);
      c.m.visible = up > 0.01 && dn < 0.99 && t < T0(7); c.m.scale.y = Math.max(0.01, up * (1 - dn)); });

    // pillars rise (S6), beams slide across (S7)
    pillars.forEach((p, n) => { const k = prog(t, (w4 ?? T0(6) + 1.6) - 0.3 + n * 0.12, 0.7, ease.back); p.visible = k > 0.01; p.scale.y = Math.max(0.01, k); });
    beams.forEach((b, n) => { const k = prog(t, T0(7) + 0.25 + n * 0.25, 1.1, ease.out); b.visible = k > 0.01; b.scale.x = Math.max(0.01, k); b.position.x = -(1 - k) * BL / 2; });
    // museum box replaces the solid block at S7 and hangers grow down
    box.visible = t >= T0(7);
    const hk = prog(t, (at(/^hang/i, T0(7), T0(7) + 2.4) ?? T0(7) + 2.2) - 0.1, 0.8, ease.out);
    hangers.forEach((h, n) => { kit.growRod(h, t >= T0(8) ? 1 : hk); });
    // the box slides from where the block was and settles on its hangers
    // sag (S9) and prestress (S10)
    const sagIn = prog(t, T0(9) + 0.6, D(9) - 0.8, ease.inOut), fix = prog(t, (wPre ?? T0(10) + 0.8) + 0.3, 1.6, ease.inOut);
    const sag = t < T0(9) ? 0 : t < T0(10) ? 3.0 * sagIn : t < T0(11) ? 3.0 * (1 - fix) - 0.25 * Math.sin(fix * Math.PI) : 0;
    beams.forEach(b => bend(b, sag)); cables.forEach(c => bend(c, sag));
    box.position.y = -sag * 0.9;
    const xray = t >= T0(10) && t < T0(11);
    beamMat.transparent = xray; beamMat.opacity = xray ? 0.3 : 1; beamMat.depthWrite = !xray;
    cables.forEach((c, n) => { c.visible = xray && t >= (wPre ?? T0(10) + 0.8) - 0.4 + (n % 3) * 0.1; });
    cableMat.emissiveIntensity = 0.6 + 0.6 * fix + 0.3 * Math.sin(t * 12) * (1 - fix);
    // red paint (S16)
    redBeams.forEach((m, n) => { const k = prog(t, tRed - 1.0 + n * 0.2, 1.4, ease.inOut); m.visible = k > 0.005; m.scale.x = Math.max(0.005, k); });
    redPillars.forEach((m, n) => { const k = prog(t, tRed - 1.4 + n * 0.12, 1.0, ease.out); m.visible = k > 0.005; m.scale.y = Math.max(0.005, k); });

    // gallery: partitions sink (S12), easels pop (S13)
    const inGallery = t >= T0(12) && t < T0(15);
    roof.visible = true;
    parts.forEach((p, n) => { const k = prog(t, T0(12) + 1.3 + n * 0.22, 0.8, ease.in); p.visible = t < T0(13) && k < 0.99; p.scale.y = Math.max(0.01, 1 - k); });
    setEasels(t);
    gVisitors.forEach(v => { v.g.visible = (t >= v.tA || (t >= T0(12) && t < T0(13))) && t < T0(16); v.g.rotation.z = Math.sin(t * 1.4 + v.ph) * 0.05; });
    // facades: the front glass hides while the camera is inside the gallery
    facades.forEach(f => { f.visible = !inGallery || f !== facades[1]; });

    // the square: market + crowd (S11 onward)
    market.visible = t >= T0(11);
    stalls.forEach(s => { const k = t < s.tA ? 0 : prog(t, s.tA, 0.45, ease.back); s.g.visible = k > 0.01; s.g.scale.setScalar(Math.max(0.01, k)); });
    band.forEach((b, n) => { b.position.y = 1.1 + Math.abs(Math.sin(t * 5 + n)) * 0.3; });
    crowd.forEach(c => { const vis = t >= c.tA; c.g.visible = vis; if (!vis) return;
      const k = prog(t, c.tA, 0.4, ease.back);
      let x = c.x0 + Math.sin(t * 0.25 + c.ph) * 6 * c.vx, z = c.z0 + Math.cos(t * 0.3 + c.ph) * 2.5 * c.vz;
      if (t >= T0(15) - 0.1 && t < T0(16) && z < 9) z = 10 + Math.abs(c.vz) * 6 + Math.abs(z) * 0.3;   // keep the pitch clear
      c.g.position.set(x, Math.abs(Math.sin(t * 6 + c.ph)) * 0.08, z); c.g.scale.setScalar(Math.max(0.01, k)); c.g.rotation.y = Math.atan2(c.vx, c.vz) + Math.sin(t + c.ph) * 0.4; });

    // S15 gag: kick, dramatic dive the wrong way, slow roll past
    const gOn = t >= T0(15) - 0.05 && t < T0(16);
    cones.forEach(c => c.visible = gOn); ball.visible = gOn; kids.forEach(k => k.visible = gOn);
    if (gOn) {
      kids[0].rotation.z = t < tKick ? -0.25 * prog(t, T0(15), 0.4) : -0.25 + 0.6 * prog(t, tKick, 0.2, ease.out) * (1 - prog(t, tKick + 0.4, 0.5));
      kids.forEach((k, n) => { if (n) k.rotation.y = Math.PI / 2 * 0; k.position.y = (t > tPast + 0.1 ? Math.abs(Math.sin(t * 9 + n)) * 0.5 : 0); });
      const u = clamp((t - tKick) / Math.max(1.5, tPast + 0.7 - tKick)), ue = 1 - Math.pow(1 - u, 1.6);
      const bx = lerp(kick.x + 0.6, GZx + 2.4, ue), bz = lerp(kick.z, -1.35, ue);
      ball.position.set(t < tKick ? kick.x + 0.6 : bx, 0.33, t < tKick ? kick.z : bz); ball.rotation.z = -(bx - kick.x) / 0.33;
      gus.visible = true; gus.scale.setScalar(1.1);
      const dv = prog(t, tDive, 0.55, ease.out), air = Math.sin(clamp((t - tDive) / 0.55) * Math.PI);
      const ready = t < tDive ? Math.abs(Math.sin(t * 7)) * 0.12 : 0;           // bouncing on his toes
      gus.position.set(GZx, ready + air * 1.3 + dv * 0.25, lerp(0, 2.1, dv));
      gus.rotation.set(lerp(0, 1.35, dv), Math.PI + Math.sin(t * 3) * 0.15 * (t < tDive), 0);
      gus.userData.flap(t, t >= tDive - 0.1 && t < tDive + 0.6 || (t > tPast + 0.3 && t < tPast + 0.8));
    }

    // ending: Gus flies down onto the plaza in front of the red pillars, faces the camera
    if (t >= T0(17) + 0.7) {
      gus.visible = true; gus.scale.setScalar(GS);
      const k = prog(t, T0(17) + 0.7, 2.2, ease.out);
      gus.position.set(GE.x + lerp(-16, 0, k), GE.y + lerp(14, 0, k) + Math.sin(k * Math.PI) * 1.5, GE.z + lerp(-10, 0, k));
      gus.rotation.set(0, lerp(0.4, -Math.PI / 2 + 0.55, k) + (k >= 1 ? Math.sin(t * 2.3) * 0.1 : 0), 0);
      gus.userData.flap(t, k < 0.97 || (t > T0(18) + 0.4 && t < T0(18) + 0.9));
      if (k >= 0.97 && !(t > T0(18) + 0.4 && t < T0(18) + 0.9)) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * 1.35; });
    } else if (!gOn) gus.visible = false;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tLook = 3.0;
  dir
    // S0 hook: fast low chase down Avenida Paulista along the curb, trees and traffic whipping past; swing to the open lookout
    .follow(0, (t, u) => { const x = 140 - 27 * t, k = ease.inOut(clamp((t - tLook) / 1.8));
      return { pos: [x, lerp(2.0, 4.5, k) + Math.sin(t * 3) * 0.1, lerp(31.6, 31.0, k)], look: [lerp(x - 22, 0, k), lerp(2.2, 0, k), lerp(32.5, -30, k)] }; })
    // S1 crane up over the empty lookout: people at the railing, valley and downtown beyond
    .follow(T0(1), (t, u) => { const k = ease.inOut(u), x = lerp(-44, -6, ease.cruise(u)); return { pos: [x, lerp(1.9, 7, k * k), -20.6 + k * 4], look: [x + 9, lerp(0.8, -10, k), lerp(-40, -110, k)] }; })
    // S2 solid block rises
    .add({ t0: T0(2), orbit: { center: [0, 9, 0], radius: 52, radius2: 44, height: 6, height2: 16, a0: 1.05, a1: 0.25, lookY: 2 }, push: 0, drift: 0 })
    // S3 behind the sidewalk crowd: a blank wall where the view was
    .follow(T0(3), (t, u) => { const x = lerp(-18, -4, u); return { pos: [x, 3.2, 32.4], look: [x + 3, -1.5, 0] }; })
    // S4 lift: low across the plaza, the valley reappears under the rising block
    .follow(T0(4), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, 46, k), lerp(1.8, 3.5, k), lerp(31.8, 26, k)], look: [lerp(10, 18, k), lerp(4, 6, k), lerp(-10, -20, k)] }; })
    // S5 slalom through the forest of columns
    .follow(T0(5), (t, u) => { const x = lerp(-44, -6, u); return { pos: [x, 3.0, 6.6 + Math.sin(u * 5) * 0.8], look: [x + 14, 4.5, -2] }; })
    // S6 four pillars rise at the ends
    .follow(T0(6), (t, u) => { const k = ease.inOut(u), x = lerp(-62, -26, ease.cruise(u)); return { pos: [x, lerp(2.5, 7, k), 30 - u * 3], look: [lerp(-42, -8, k), lerp(9, 12, k), lerp(10, 2, k)] }; })
    // S7 beams slide across, the box hangs below
    .follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-62, -40, k), lerp(30, 20, k), lerp(46, 52, k)], look: [lerp(-14, 4, k), lerp(17, 14, k), 0] }; })
    // S8 low run along the empty span, 74 m
    .follow(T0(8), (t, u) => { const x = lerp(-34, 30, ease.cruise(u)); return { pos: [x, 1.6, 19.5], look: [x + 10, 6.5, 2] }; })
    // S9-S10 side view of the beam: it sags, x-ray, cables pull it straight
    .follow(T0(9), (t, u) => { const k = (t - T0(9)) / (T1(10) - T0(9)); return { pos: [lerp(-34, 12, k), lerp(21, 22.5, k), lerp(46, 38, k)], look: [lerp(-8, 8, k), lerp(17.5, 19, k), 12] }; })
    // S11 through the crowd under the box
    .follow(T0(11), (t, u) => { const x = lerp(-40, 4, u); return { pos: [x, 2.2, 13 - u * 3], look: [x + 12, 3.2, -2] }; })
    // S12 inside the top-floor gallery, partitions sinking
    .follow(T0(12), (t, u) => { const x = lerp(-34, 2, ease.in(u)); return { pos: [x, GF + 2.0 + Math.sin(u * 3) * 0.2, 11.8], look: [x + 12, GF + 1.3, -5] }; })
    // S13 glass easels pop up while we glide between them
    .follow(T0(13), (t, u) => { const x = lerp(-30, 8, u); return { pos: [x, GF + 1.9, -12 + u * 2], look: [x + 9, GF + 1.5, 2] }; })
    // S14 orbit around the hero easel: front, then the label on the back
    .add({ t0: T0(14), orbit: { center: [EK.x, GF + 1.5, EK.z], radius: 3.6, radius2: 2.9, height: 0.4, height2: 0.25, a0: Math.PI / 2 + 0.5, a1: -Math.PI / 2 - 0.35, lookY: 0 }, push: 0, drift: 0, ease: ease.inOut })
    // S15 Gus in goal: side tracking with the ball
    .follow(T0(15), (t, u) => { const k = ease.inOut(clamp((t - tKick + 0.1) / 1.2)); return { pos: [lerp(GZx - 7.5, GZx - 3.3, ease.cruise(u)), lerp(1.7, 1.3, u), lerp(-6.8, -3.9, u)], look: [lerp(kick.x + 1, GZx + 0.3, k), lerp(0.9, 0.95, k), lerp(kick.z, 0.6, k)] }; })
    // S16 golden finale: crane from a pillar foot up and out as the red runs along the beams
    .follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(52, 72, k), lerp(4, 30, k), lerp(30, 62, k)], look: [lerp(30, 4, k), lerp(14, 14, k), lerp(8, 0, k)] }; })
    // S17-S18 reveal from the avenue, settling beside Gus on the plaza
    .follow(T0(17), (t, u) => {
      const d = 8.0, ly = GE.y + 0.75 * GS + 0.29 * d;
      const end = prog(t, T0(18) - 0.6, 1.0, ease.inOut), late = clamp((t - T0(18)) / Math.max(1, timing.duration - T0(18)));
      const fin = { pos: [GE.x + 2.2 - late * 1.6, GE.y + 1.9, GE.z + d - late * 0.25], look: [GE.x + 1.6 - late * 1.4, ly, GE.z] };
      const k = ease.inOut(clamp((t - T0(17)) / Math.max(1, T0(18) - 0.4 - T0(17))));
      const a = { pos: [lerp(40, GE.x + 6, k), lerp(9, 3.0, k), lerp(64, GE.z + d + 4, k)], look: [lerp(-2, GE.x + 1.6, k), lerp(14, ly + 1, k), lerp(0, GE.z, k)] };
      return { pos: a.pos.map((v, i) => lerp(v, fin.pos[i], end)), look: a.look.map((v, i) => lerp(v, fin.look[i], end)) };
    });

  dir.punch([at(/^slam/i, T0(3), T0(3) + 1.5), w8, at(/^column/i, T0(5), T0(5) + 1.5), w4, wBeams, w74, at(/^sag/i, T0(9), T0(9) + 2), wPre, tDive, tPast, w1968, wRed, T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // per-frame things that follow the camera: HUD, sun, counters
  const fwd = new THREE.Vector3();
  dir.post.push((t, cam) => {
    hud.forEach(h => {
      if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; }
      placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back));
    });
    span.userData.set(`≈ ${Math.round(lerp(1, 74, prog(t, T0(8) + 0.4, Math.max(0.6, (w74 ?? T0(8) + 2) - T0(8) - 0.2), ease.out)))} m`);
    cam.getWorldDirection(fwd);
    const lx = cam.position.x + fwd.x * 40, lz = cam.position.z + fwd.z * 40, g = clamp((t - T0(16) + 0.2) / 1.4);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check for the closing shot (logged only)
  { const occ = [...pillars, ...redPillars, slabBot]; const ok = kit.isClear(occ, [GE.x + 2.2, 1.9, GE.z + 10.2], [GE.x, 0.9, GE.z]); if (!ok) console.error('masp: closing shot may be blocked'); }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 != null && h.t0 < 1e8 && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.4, type: 'thud' }, { t: (w4 ?? T0(6) + 1.6) + 0.3, type: 'thud' }, { t: T0(7) + 1.3, type: 'thud' }, { t: tKick, type: 'thud' }, { t: tDive + 0.5, type: 'thud' }, { t: tPast + 0.1, type: 'ding' }, { t: T0(17) + 0.5, type: 'ding' });

  console.error(`masp: ${NE} easels, ${crowd.length} crowd, ${cars.length} cars`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

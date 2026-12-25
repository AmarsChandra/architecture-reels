// Biosphere 2 — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: x = east, z = south (camera side), y = up. Units: metres. Complex centred near the origin.
import { withFollow, inst, paneTexture, surfPanes, frustumPanes, vaultPanes, gablePanes, PaneSet, orientHalfPosX,
  saguaro, noiseTexture, skyTex, arrow, tanker } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const atOr = (re, after, dflt) => at(re, after) ?? dflt;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.add(camera);

  // ---------------- desert world ----------------
  kit.plane(scene, [5000, 5000], 0xdcc39a, [0, 0, 0]);
  kit.plane(scene, [210, 190], 0xd8d2c6, [-5, 0.03, 22]);                 // concrete apron of the site
  // Santa Catalina-ish mountains
  const rM = rng(21);
  for (let k = 0; k < 22; k++) {
    const a = -2.6 + k * 0.24 + rM() * 0.1, d = 740 + rM() * 260, h = 90 + rM() * 190;
    const m = new THREE.Mesh(new THREE.ConeGeometry(h * 1.2, h, 6 + (k % 3)), kit.mat([0xa98f7a, 0x9c8a86, 0xb59a7c][k % 3], { flatShading: true }));
    m.material.flatShading = true; m.position.set(Math.sin(a) * d, h / 2 - 2, -Math.cos(a) * d); m.rotation.y = rM() * 3; scene.add(m);
  }
  // road, cars, parking, visitors, a few houses of Oracle
  kit.box(scene, [1400, 0.1, 9], 0x4a4d52, [0, 0, 175]);
  for (let x = -700; x < 700; x += 12) kit.box(scene, [5, 0.12, 0.3], 0xf2e3a0, [x, 0.02, 175]);
  kit.box(scene, [70, 0.1, 40], 0x5a5e63, [120, 0, 140]);
  const rC = rng(9);
  for (let n = 0; n < 26; n++) kit.car(scene, [94 + (n % 13) * 4.4, 0, 128 + Math.floor(n / 13) * 22], P.cars[n % P.cars.length], Math.PI / 2);
  const roadCars = [];
  for (let n = 0; n < 12; n++) roadCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % P.cars.length], 0), z: n % 2 ? 172.8 : 177.2, v: n % 2 ? 16 : -14, x0: n * 115 });
  on(t => roadCars.forEach(o => { const x = -700 + ((((o.x0 + o.v * t) % 1400) + 1400) % 1400); o.c.position.set(x, 0, o.z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  const visitors = kit.crowd(scene, 26, [95, 100, 150, 118], 0, 4);
  on(t => visitors.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 95 + ((x0 - 95 + t * (1 + (n % 4) * 0.3)) % 55); }));
  kit.city(scene, [-640, 260, -380, 420], { seed: 5, minH: 4, maxH: 9, cell: 16, fill: 0.55 });

  // saguaros, shrubs and rocks (dense along the opening camera path)
  const inSite = (x, z) => x > -110 && x < 100 && z > -110 && z < 140;
  const rS = rng(77);
  const pathA = V(-62, 0, 192), pathB = V(-41, 0, 143);
  const distToPath = (x, z) => { const ab = pathB.clone().sub(pathA), ap = V(x, 0, z).sub(pathA); const k = clamp(ap.dot(ab) / ab.lengthSq()); return ap.sub(ab.multiplyScalar(k)).length(); };
  for (let n = 0; n < 170; n++) {
    const a = rS() * Math.PI * 2, d = 70 + rS() * 380, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (inSite(x, z) || Math.abs(z - 175) < 8 || distToPath(x, z) < 4) continue;
    saguaro(kit, scene, [x, 0, z], 0.8 + rS() * 0.7, n + 1);
  }
  for (let n = 0; n < 46; n++) {   // close to the hook path, but not on it
    const k = rS(), side = rS() < 0.5 ? -1 : 1, off = 4 + rS() * 12;
    const p = pathA.clone().lerp(pathB, k * 1.15 - 0.05);
    const x = p.x + side * off * 0.94, z = p.z + side * off * 0.33;
    if (distToPath(x, z) < 3.5) continue;
    saguaro(kit, scene, [x, 0, z], 0.55 + rS() * 0.6, 300 + n);
  }
  const shrubList = [], rockList = [];
  for (let n = 0; n < 900; n++) {
    const a = rS() * Math.PI * 2, d = 40 + rS() * 360, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (inSite(x, z) || Math.abs(z - 175) < 7) continue;
    const s = 0.5 + rS() * 1.0; shrubList.push({ p: [x, s * 0.5, z], s: [s, s * 0.7, s], r: rS() * 3 });
  }
  for (let n = 0; n < 260; n++) {
    const k = rS(), p = pathA.clone().lerp(pathB, k * 1.2 - 0.1), off = (rS() - 0.5) * 30;
    const x = p.x + off * 0.94, z = p.z + off * 0.33; if (distToPath(x, z) < 1.5) continue;
    if (n % 3) { const s = 0.4 + rS() * 0.8; shrubList.push({ p: [x, s * 0.5, z], s: [s, s * 0.7, s], r: rS() * 3 }); }
    else { const s = 0.3 + rS() * 0.7; rockList.push({ p: [x, s * 0.3, z], s: [s, s * 0.6, s * 1.2], r: rS() * 3 }); }
  }
  inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x8a9a5a), shrubList);
  inst(scene, new THREE.DodecahedronGeometry(1, 0), kit.mat(0xa08a72), rockList);

  // ---------------- glass ----------------
  const glassMat = new THREE.MeshStandardMaterial({ map: paneTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.15, metalness: 0.25 });
  // naive greenhouse
  const GX0 = -95, GX1 = 85, GZ0 = -25, GZ1 = 65;
  const ghList = []; gablePanes(ghList, GX0, GX1, GZ0, GZ1, 18, 30, 4.5);
  const GH = new PaneSet(scene, ghList, glassMat);
  const ghRank = ghList.map((p, i) => i).sort((a, b) => ghList[a].c.y - ghList[b].c.y || ghList[a].c.x - ghList[b].c.x);
  const ghOrder = new Array(GH.n); ghRank.forEach((i, r) => (ghOrder[i] = r / GH.n));
  const ghFrame = new THREE.Group(); scene.add(ghFrame);              // steel posts so it reads as a building
  for (let x = GX0; x <= GX1; x += 18) for (const z of [GZ0, GZ1]) kit.box(ghFrame, [0.6, 18, 0.6], 0xf4f4f2, [x, 0, z]);
  const ghTrees = new THREE.Group(); scene.add(ghTrees);
  for (let n = 0; n < 30; n++) kit.tree(ghTrees, [GX0 + 10 + rS() * 160, 0, GZ0 + 8 + rS() * 74], 1.6 + rS() * 1.4);

  // the real Biosphere 2: rainforest pyramid, wilderness wing (ocean/savanna), desert pyramid, farm vaults
  const RF = [-70, 0], DS = [68, 0];
  const realList = [];
  frustumPanes(realList, RF[0], RF[1], 0, 10, 46, 46, 41, 41, 3.4, 1);
  frustumPanes(realList, RF[0], RF[1], 10, 19, 32, 32, 26, 26, 3.4, 1);
  frustumPanes(realList, RF[0], RF[1], 19, 27, 20, 20, 12, 12, 3.4, 1);
  frustumPanes(realList, 1.5, 0, 0, 9, 97, 36, 93, 32, 3.6, 2);
  frustumPanes(realList, 1.5, 0, 9, 14, 70, 20, 64, 15, 3.6, 2);
  frustumPanes(realList, DS[0], DS[1], 0, 8, 32, 32, 27, 27, 3.4, 3);
  frustumPanes(realList, DS[0], DS[1], 8, 15, 21, 21, 14, 14, 3.4, 3);
  const VX = [-18, -2, 14, 30], VZ = 49, VL = 30, VR = 7.5;
  VX.forEach(x => vaultPanes(realList, x, VZ, VL, VR, 3.4, 4));
  frustumPanes(realList, 6, 26, 0, 6, 12, 16, 12, 16, 3.4, 5);           // glazed link wing -> farm
  const RP = new PaneSet(scene, realList, glassMat);
  const rpRank = realList.map((p, i) => i).sort((a, b) => realList[a].c.y - realList[b].c.y || realList[a].c.x - realList[b].c.x);
  const rpOrder = new Array(RP.n); rpRank.forEach((i, r) => (rpOrder[i] = r / RP.n));
  const real = new THREE.Group(); scene.add(real);   // everything that belongs to the finished building

  // steel base beams along every glazed footprint (reads as space frame + liner edge)
  const beam = (x0, z0, x1, z1) => kit.rod(real, [x0, 0.25, z0], [x1, 0.25, z1], 0.35, 0xf0f0ee);
  const rectBeams = (cx, cz, w, d) => { const a = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const [p, q] = [a[k], a[(k + 1) % 4]]; beam(cx + p[0] * w / 2, cz + p[1] * d / 2, cx + q[0] * w / 2, cz + q[1] * d / 2); } };
  rectBeams(RF[0], RF[1], 46, 46); rectBeams(1.5, 0, 97, 36); rectBeams(DS[0], DS[1], 32, 32);

  // rainforest interior: mountain, waterfall, big trees
  const rfIn = new THREE.Group(); real.add(rfIn);
  kit.plane(rfIn, [45, 45], 0x6f8f4a, [RF[0], 0.06, RF[1]]);
  const mtn = new THREE.Mesh(new THREE.ConeGeometry(11, 17, 7), kit.mat(0x8c7d6c, { flatShading: true })); mtn.material.flatShading = true; mtn.position.set(RF[0] + 6, 8.5, RF[1] - 6); mtn.castShadow = true; rfIn.add(mtn);
  kit.box(rfIn, [2.2, 13, 0.4], 0x8fd0ee, [RF[0] + 6, 0, RF[1] + 4.2], { emissive: 0x4fa8d8, emissiveIntensity: 0.3 });
  const rfTrees = [];
  for (let n = 0; n < 46; n++) {
    const x = RF[0] - 20 + rS() * 40, z = RF[1] - 20 + rS() * 40;
    if (Math.hypot(x - RF[0] - 6, z - RF[1] + 6) < 9) continue;
    const edge = Math.min(22 - Math.abs(x - RF[0]), 22 - Math.abs(z - RF[1]));
    const s = clamp(1.2 + edge * 0.18, 1.2, 3.6) * (0.8 + rS() * 0.3);
    const tr = new THREE.Group(); tr.position.set(x, 0, z); rfIn.add(tr); kit.tree(tr, [0, 0, 0], s); tr.userData.s = s; rfTrees.push(tr);
  }
  // wilderness wing: ocean (with wave machine), beach, savanna
  const OX0 = -46, OX1 = -12, OZ = 16;
  const oceanGeo = new THREE.PlaneGeometry(OX1 - OX0, 2 * OZ, 44, 26); oceanGeo.rotateX(-Math.PI / 2); oceanGeo.translate((OX0 + OX1) / 2, 0, 0);
  const ocean = new THREE.Mesh(oceanGeo, new THREE.MeshStandardMaterial({ color: 0x3f9fc6, roughness: 0.3, metalness: 0.1, flatShading: true }));
  ocean.receiveShadow = true; real.add(ocean);
  const oBase = oceanGeo.attributes.position.array.slice();
  const waveY = (x, z, t) => 0.9 + 0.42 * Math.sin(0.55 * (x - OX0) - 3.2 * t) * (1 - 0.5 * clamp((x - OX0) / (OX1 - OX0))) + 0.07 * Math.sin(0.9 * z + 1.7 * t);
  kit.box(real, [4, 0.6, 32], 0xe9d7a8, [-10, 0, 0]);                                   // beach
  const paddle = kit.box(real, [1.2, 2.4, 30], 0x9aa3ab, [OX0 - 0.6, 0, 0], { metalness: 0.4 });   // wave machine
  kit.box(real, [2.4, 3.2, 31], 0x6c757d, [OX0 - 2.2, 0, 0]);
  kit.plane(real, [38, 34], 0xc7c06a, [10, 0.08, 0]);                                   // savanna
  const tufts = []; for (let n = 0; n < 120; n++) tufts.push({ p: [-8 + rS() * 37, 0.5, -15 + rS() * 30], s: [0.5, 1 + rS(), 0.5], r: rS() * 3 });
  inst(real, new THREE.ConeGeometry(0.5, 1, 5), kit.mat(0xa6a24a), tufts);
  for (let n = 0; n < 9; n++) kit.tree(real, [-4 + rS() * 32, 0, -13 + rS() * 26], 1.1 + rS() * 0.6);
  // desert biome
  kit.plane(real, [31, 31], 0xe8cf9c, [DS[0], 0.08, DS[1]]);
  for (let n = 0; n < 12; n++) saguaro(kit, real, [DS[0] - 12 + rS() * 24, 0, DS[1] - 12 + rS() * 24], 0.45 + rS() * 0.35, 500 + n);
  // farm vaults: crop rows (swapped for research hillslopes at the finale)
  const crops = new THREE.Group(); real.add(crops);
  const cropList = []; VX.forEach(x => { for (let r = -2; r <= 2; r++) for (let z = VZ - 13; z <= VZ + 13; z += 1.5) cropList.push({ p: [x + r * 1.9, 0.35, z], s: [0.9, 0.7 + ((r + z) % 3) * 0.12, 0.9] }); });
  inst(crops, new THREE.BoxGeometry(1, 1, 1), kit.mat(0x5fae4a), cropList);
  VX.forEach(x => kit.plane(crops, [14, 30], 0x7a5a3c, [x, 0.05, VZ]));
  // habitat block, towers, airlock
  const HB = new THREE.Group(); real.add(HB);
  kit.box(HB, [24, 12, 28], 0xf3f1ec, [52, 0, 42]);
  for (let l = 0; l < 3; l++) kit.box(HB, [24.2, 1.1, 28.2], 0x5d7f99, [52, 2 + l * 3.6, 42], { roughness: 0.3 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 22, 16), kit.mat(0xf6f4ef)); tower.position.set(44, 11, 32); tower.castShadow = true; HB.add(tower);
  const tcap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5, 16), kit.mat(0x8fb8d6, { roughness: 0.2, metalness: 0.3 })); tcap.position.set(44, 24.5, 32); HB.add(tcap);
  kit.box(HB, [6, 17, 6], 0xf6f4ef, [60, 0, 34]);
  kit.box(HB, [6.4, 1, 6.4], 0x5d7f99, [60, 15, 34]);
  kit.box(HB, [5, 4.4, 4], 0xe6e3dc, [52, 0, 58]);                          // airlock vestibule
  kit.box(HB, [3, 3.4, 0.2], 0x2d3a46, [52, 0, 60.05]);                      // door opening
  const door = kit.box(HB, [3.1, 3.5, 0.3], 0xb9c0c7, [52, 0, 60.25], { metalness: 0.6, roughness: 0.3, unique: true });
  // research hillslopes (finale) inside three farm vaults
  const leo = new THREE.Group(); real.add(leo); leo.visible = false;
  const slopes = [VX[0], VX[1], VX[2]];
  slopes.forEach(x => { const s = kit.box(leo, [11, 1.4, 27], 0x8a6a4a, [x, 0, VZ]); s.rotation.x = -0.12; s.position.y = 1.6; });
  const masts = [];
  slopes.forEach(x => { for (const z of [VZ - 9, VZ, VZ + 9]) { kit.rod(leo, [x + 5.2, 0, z], [x + 5.2, 4.6, z], 0.1, 0xdfe3e6); masts.push(kit.box(leo, [0.5, 0.5, 0.5], 0xff4a2e, [x + 5.2, 4.6, z], { unique: true, emissive: 0xff2a10, emissiveIntensity: 0 })); } });
  const pipes = []; slopes.forEach(x => pipes.push(kit.rod(leo, [x, 6.2, VZ - 14], [x, 6.2, VZ + 14], 0.12, 0xb9c0c7)));
  const rain = []; const rainGeo = new THREE.BoxGeometry(0.06, 0.7, 0.06), rainMat = kit.mat(0x9fd8ff, { emissive: 0x5fb8ff, emissiveIntensity: 0.5 });
  for (let n = 0; n < 180; n++) { const m = new THREE.Mesh(rainGeo, rainMat); m.userData = { x: slopes[n % 3] - 4.5 + rS() * 9, z: VZ - 13 + rS() * 26, ph: rS() }; leo.add(m); rain.push(m); }
  const scientists = []; for (let n = 0; n < 6; n++) scientists.push(kit.person(leo, [0, 0, 0], 1));

  // lungs: two white domes with tunnels
  const LR = 22, LW = V(-70, 0, -80), LS = V(20, 0, 112);
  const domeMat = kit.mat(0xf2f2ef, { flatShading: true }); domeMat.flatShading = true;
  const domeHalfMat = new THREE.MeshStandardMaterial({ color: 0xf2f2ef, flatShading: true, side: THREE.DoubleSide, roughness: 0.85 });
  const lungs = new THREE.Group(); scene.add(lungs);
  const mkLung = (c, cut) => {
    const g = new THREE.Group(); g.position.copy(c); lungs.add(g);
    const back = new THREE.Mesh(orientHalfPosX(new THREE.SphereGeometry(LR, 22, 9, 0, Math.PI, 0, Math.PI / 2)), domeHalfMat);
    const front = new THREE.Mesh(orientHalfPosX(new THREE.SphereGeometry(LR, 22, 9, 0, Math.PI, 0, Math.PI / 2)), domeHalfMat); front.rotation.y = Math.PI;
    back.castShadow = front.castShadow = true; back.receiveShadow = true; g.add(back, front);
    kit.box(g, [2 * LR + 2, 1.2, 2 * LR + 2], 0xcfcac0, [0, 0, 0]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(LR, 0.5, 6, 44), kit.mat(0xb9c0c7)); ring.rotation.x = Math.PI / 2; ring.position.y = 1.2; g.add(ring);
    // inside: membrane (half for the cutaway) + aluminium disc
    const memGeo = new THREE.CylinderGeometry(12.5, LR * 0.94, 1, 40, 1, true); memGeo.translate(0, 0.5, 0);
    const memHalfGeo = orientHalfPosX(new THREE.CylinderGeometry(12.5, LR * 0.94, 1, 40, 1, true, 0, Math.PI)); memHalfGeo.translate(0, 0.5, 0);
    const memMat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, side: THREE.DoubleSide, roughness: 0.7 });
    const memFull = new THREE.Mesh(memGeo, memMat), memHalf = new THREE.Mesh(memHalfGeo, memMat);
    memFull.position.y = memHalf.position.y = 1.4; g.add(memFull, memHalf); memHalf.visible = false;
    const disc = new THREE.Group(); g.add(disc);
    const dm = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.5, 0.8, 40), kit.mat(0xd5dade, { metalness: 0.45, roughness: 0.35 })); dm.castShadow = dm.receiveShadow = true; disc.add(dm);
    for (let k = 0; k < 8; k++) { const r = kit.box(disc, [24, 0.35, 0.5], 0x9aa1a8, [0, 0.35, 0], { metalness: 0.6 }); r.rotation.y = k * Math.PI / 8; }
    kit.box(disc, [3, 0.6, 3], 0x9aa1a8, [0, 0.5, 0]);
    return { g, back, front, memFull, memHalf, disc };
  };
  const lungW = mkLung(LW), lungS = mkLung(LS);
  const tunMat = new THREE.MeshStandardMaterial({ color: 0xbdb6a8, transparent: true, opacity: 1, roughness: 0.9 });
  const tunW = kit.box(lungs, [7, 3.2, 36], 0, [LW.x, 0, -41], { material: tunMat });
  const tunS = kit.box(lungs, [7, 3.2, 28], 0, [LS.x, 0, 78], { material: tunMat });
  const airDots = []; const airMat = kit.mat(0x7fe0ff, { emissive: 0x3fc8ff, emissiveIntensity: 0.9 });
  for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), airMat); m.visible = false; scene.add(m); airDots.push({ m, ph: n / 46, j: rS() }); }

  // ---------------- props for problem beats ----------------
  // the sun / the moon
  const sunBall = new THREE.Group(); scene.add(sunBall);
  sunBall.add(new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false })));
  const rays = new THREE.Group(); sunBall.add(rays);
  for (let k = 0; k < 12; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6, 0.6), new THREE.MeshBasicMaterial({ color: 0xffb020, fog: false })); const a = k / 12 * Math.PI * 2; r.position.set(Math.cos(a) * 14, Math.sin(a) * 14, 0); r.rotation.z = a - Math.PI / 2; rays.add(r); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf3f0e0, fog: false })); scene.add(moon);
  const stars = []; for (let n = 0; n < 80; n++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); const a = rS() * Math.PI - Math.PI / 2, e = 0.25 + rS() * 0.6; s.position.set(Math.sin(a) * 420, 60 + e * 320, -Math.cos(a) * 420); scene.add(s); stars.push(s); }
  // pressure arrows on the greenhouse
  const arrowsOut = [], arrowsIn = [];
  const arrowPanes = ghList.map((p, i) => i).filter(i => Math.abs(ghList[i].n.z) < 0.5 && (ghList[i].c.y > 19 || ghList[i].c.y > 6)).filter((i, k) => k % 19 === 5);
  arrowPanes.forEach(i => { arrowsOut.push({ a: arrow(kit, scene, 0xe8402f), i }); arrowsIn.push({ a: arrow(kit, scene, 0x3f8ff0), i }); });
  const UP = V(0, 1, 0);
  const aimArrow = (a, base, dir, len) => { a.position.copy(base); a.quaternion.setFromUnitVectors(UP, dir); a.scale.set(len * 0.5, len, len * 0.5); };
  // leak puffs (greenhouse joints near the SE corner)
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 1 });
  const leakPanes = ghList.map((p, i) => i).filter(i => ghList[i].c.distanceTo(V(GX1, 10, GZ1)) < 45);
  const puffs = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), puffMat); m.visible = false; scene.add(m); puffs.push({ m, i: leakPanes[Math.floor(rS() * leakPanes.length)], ph: rS() }); }

  // soil cutaway diorama (dirt leak + steel liner)
  const DX = 0, DZ = -340, DY = 16, DF = DZ + 10;
  const dio = new THREE.Group(); scene.add(dio);
  const soilT = noiseTexture([122, 92, 62], 30, 5), deepT = noiseTexture([150, 120, 88], 26, 8);
  const soilM = new THREE.MeshStandardMaterial({ map: soilT, roughness: 1 }), deepM = new THREE.MeshStandardMaterial({ map: deepT, roughness: 1 });
  kit.box(dio, [48, 12, 20], 0, [DX, 4, DZ], { material: soilM });
  kit.box(dio, [48, 4, 20], 0, [DX, 0, DZ], { material: deepM });
  for (let n = 0; n < 70; n++) kit.box(dio, [0.4 + rS() * 0.8, 0.3 + rS() * 0.5, 0.3], [0x8d8379, 0x6e5a48, 0xa89a88][n % 3], [DX - 23 + rS() * 46, rS() * 15, DF + 0.1]);
  kit.plane(dio, [48, 20], 0x6f8f4a, [DX, DY + 0.02, DZ]);
  const dioList = []; surfPanes(dioList, (s, t) => V(DX + 18 * Math.cos(Math.PI * s), DY + 15 * Math.sin(Math.PI * s), DZ - 10 + t * 20), 12, 5, [DX, DY, DZ]);
  const DP = new PaneSet(dio, dioList, glassMat); dioList.forEach((p, i) => DP.place(i, null, 1)); DP.commit();
  for (let n = 0; n < 7; n++) kit.tree(dio, [DX - 13 + n * 4.3, DY, DZ - 2 + (n % 2) * 5], 1.2 + (n % 3) * 0.3);
  // liner segments: bottom (4) + each side (2), welded in sequence
  const linerM = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, metalness: 0.35, roughness: 0.3 });
  const liner = [];
  for (let k = 0; k < 4; k++) liner.push(kit.box(dio, [10, 0.7, 20.4], 0, [DX - 15 + k * 10, 3.2, DZ + 0.2], { material: linerM }));
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) liner.push(kit.box(dio, [0.7, 6.4, 20.4], 0, [DX + sx * 20.35, 3.5 + k * 6.4, DZ + 0.2], { material: linerM }));
  const linerOrder = [1, 2, 0, 3, 4, 6, 5, 7];
  const sparks = []; const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb030 });
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), sparkMat); m.visible = false; dio.add(m); sparks.push({ m, vx: (rS() - 0.5) * 9, vy: 3 + rS() * 6, vz: 2 + rS() * 4 }); }
  const dioPuffs = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), puffMat); m.visible = false; dio.add(m); dioPuffs.push({ m, x: DX - 17 + rS() * 34, ph: rS() }); }

  // chemistry set: soil bed + concrete wall + CO2 molecules
  const CX = 230, CZ = -230;
  const chem = new THREE.Group(); scene.add(chem);
  const concT = noiseTexture([176, 174, 168], 22, 11); concT.repeat.set(3, 1.5);
  const wallM = new THREE.MeshStandardMaterial({ map: concT, roughness: 0.95, color: 0xffffff });
  kit.box(chem, [36, 16, 2], 0, [CX, 0, CZ], { material: wallM });
  kit.box(chem, [36, 1.4, 12], 0, [CX, 0, CZ + 7], { material: soilM });
  for (let n = 0; n < 10; n++) kit.tree(chem, [CX - 16 + n * 3.5, 1.4, CZ + 4 + (n % 3) * 3], 0.7 + (n % 2) * 0.3);
  const shrubs2 = []; for (let n = 0; n < 50; n++) shrubs2.push({ p: [CX - 17 + rS() * 34, 1.6, CZ + 2 + rS() * 10], s: [0.4, 0.3, 0.4], r: rS() * 3 });
  inst(chem, new THREE.IcosahedronGeometry(1, 0), kit.mat(0x5d9a48), shrubs2);
  const cMat = kit.mat(0x2b2b2b), oMat = kit.mat(0xe8402f), molGeoC = new THREE.SphereGeometry(0.42, 12, 8), molGeoO = new THREE.SphereGeometry(0.34, 12, 8);
  const mols = [], chalk = [];
  const chalkGeo = new THREE.CylinderGeometry(1, 1, 0.12, 10); chalkGeo.rotateX(Math.PI / 2);
  for (let n = 0; n < 34; n++) {
    const g = new THREE.Group(); const c = new THREE.Mesh(molGeoC, cMat); const o1 = new THREE.Mesh(molGeoO, oMat), o2 = new THREE.Mesh(molGeoO, oMat); o1.position.x = 0.62; o2.position.x = -0.62; g.add(c, o1, o2); g.visible = false; chem.add(g);
    const from = V(CX - 15 + rS() * 30, 1.6, CZ + 3 + rS() * 9), to = V(CX - 16 + rS() * 32, 2 + rS() * 12, CZ + 1.15);
    const ch = new THREE.Mesh(chalkGeo, kit.mat(0xfbfaf6)); ch.position.copy(to); ch.position.z += 0.02; ch.visible = false; chem.add(ch);
    mols.push({ g, from, to, ph: n / 34, spin: rS() * 6 }); chalk.push(ch);
  }

  // oxygen truck + pipe
  const truck = tanker(kit, scene); truck.position.set(66, 0, 78); truck.rotation.y = Math.PI * 0.5; truck.visible = false;
  const pipeA = V(66, 2.4, 73.5), pipeB = V(60, 3, 56.2);
  const pipe = kit.rod(scene, pipeA.toArray(), pipeB.toArray(), 0.35, 0x3f6fb0); pipe.visible = false;
  const o2Dots = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), airMat); m.visible = false; scene.add(m); o2Dots.push(m); }

  // people: the eight crew (hook walk, airlock walk in / out)
  const crew = []; for (let n = 0; n < 8; n++) crew.push(kit.person(scene, [0, 0, 0], 1.05));
  const greeters = [...kit.crowd(scene, 12, [42, 66, 48.5, 84], 0, 31), ...kit.crowd(scene, 12, [55.5, 66, 61, 84], 0, 32)];
  on(t => greeters.forEach((p, n) => { p.visible = t >= T0(18) && t < T0(19); p.position.y = Math.abs(Math.sin(t * 7 + n * 1.3)) * 0.25; p.rotation.y = Math.sin(t * 2 + n) * 0.6; }));
  const crewHook = n => V(-40 + (n % 4) * 1.6 - (n >> 2) * 0.8, 0, 146 - (n >> 2) * 2.2);

  // Gus + surfboard
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const board = new THREE.Group(); scene.add(board); board.visible = false;
  kit.box(board, [2.6, 0.16, 0.8], 0xff8a3d, [0, 0, 0]); kit.box(board, [2.6, 0.17, 0.12], 0xffffff, [0, 0, 0]);

  // ---------------- HUD overlays (fixed to the camera, top or bottom of frame, away from the caption band) ----------------
  const HUD_TOP = 3.25, HUD_BOT = -3.35;
  const hud = (text, y = HUD_TOP, h = 1.05, opts) => {
    const s = kit.label(camera, text, [0, y, -10], h, opts); const maxW = 8.0;
    if (s.scale.x > maxW) s.scale.multiplyScalar(maxW / s.scale.x);
    s.userData.baseScale = s.scale.clone(); s.visible = false; return s;
  };
  const L = {
    hook: hud('SEALED FOR 2 YEARS'),
    hot: hud('HOT AIR EXPANDS', HUD_TOP, 1.05, { color: '#ffd8c8' }),
    cold: hud('COLD AIR SHRINKS', HUD_TOP, 1.05, { color: '#cfe4ff' }),
    lungs: hud('THE LUNGS'),
    disc: hud('16-TON ALUMINUM DISC'),
    mem: hud('RUBBER MEMBRANE', HUD_BOT, 0.95),
    swell: hud('AIR SWELLS: DISC UP'),
    shrink: hud('AIR SHRINKS: DISC DOWN'),
    leak: hud('LEAKS!', HUD_TOP, 1.2, { color: '#ffffff' }),
    panes: hud('6,500 GLASS PANES'),
    dirt: hud('LEAKS THROUGH SOIL'),
    steel: hud('500 TONS OF STAINLESS STEEL'),
    rate: hud('UNDER 10% AIR LOST / YEAR'),
    rain: hud('RAINFOREST'), desert: hud('DESERT'), farm: hud('FARM'), oceanL: hud('OCEAN + WAVE MACHINE'),
    y1991: hud('SEPT 1991'),
    co2: hud('MICROBES MAKE CO2'), caco3: hud('CO2 + CONCRETE = CaCO3'),
    y1993: hud('SEPT 1993'), o2in: hud('+ OXYGEN', HUD_BOT, 0.95, { color: '#bff0ff' }),
    ua: hud('UNIVERSITY OF ARIZONA'), lab: hud('CLIMATE RESEARCH LAB'),
    title: hud('BIOSPHERE 2', 2.95, 1.75), sub: hud('Oracle, Arizona · 1991', HUD_BOT, 0.9),
  };
  const o2Labels = []; for (let v = 21; v >= 14; v--) { const k = (21 - v) / 7; const col = `rgb(255,${Math.round(255 - 170 * k)},${Math.round(255 - 200 * k)})`; o2Labels.push(hud(`OXYGEN ${v}%`, HUD_TOP, 1.15, { color: col })); }
  const gusBub = kit.bubble(camera, 'Wait... TWO years?!', [-2.0, 1.75, -10], 1.3); gusBub.visible = false;
  { const maxW = 6.0; if (gusBub.scale.x > maxW) gusBub.scale.multiplyScalar(maxW / gusBub.scale.x); gusBub.userData.baseScale = gusBub.scale.clone(); }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; if (v) pop(o, t, a); };
  const focusSun = (x, z, gk) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * gk, 200 - 140 * gk, z + 140); };
  const nightBg = skyTex('#0d1a3a', '#2a3d6b'), nightFog = new THREE.Color('#2a3d6b');
  let nightSaved = null;
  const tmpV = new THREE.Vector3();

  // key times
  const tPanes = T0(9), tReal = T0(9) + 0.15;
  const discH = t => {
    if (t >= T0(7) && t < T0(8)) { const u = clamp((t - T0(7)) / D(7)); return 9 + 5.5 * Math.sin(u * Math.PI * 2 * 0.95); }
    return 9 + 0.8 * Math.sin(t * 1.3);
  };

  // ---------------- timeline ----------------
  on(t => {
    // light
    const sx = t >= T0(10) && t < T0(12) ? DX : t >= T0(17) && t < T0(18) ? CX : 0, sz = t >= T0(10) && t < T0(12) ? DZ : t >= T0(17) && t < T0(18) ? CZ : 0;
    const gk = prog(t, T0(20) - 0.2, 1.4);
    setGolden(gk); focusSun(sx, sz, gk);
    const night = t >= T0(4) && t < T0(5);
    if (night && !nightSaved) {
      nightSaved = { bg: scene.background, fog: scene.fog.color.clone(), sc: sun.color.clone(), si: sun.intensity, hi: hemi.intensity };
      scene.background = nightBg; scene.fog.color.copy(nightFog); sun.color.set(0x9fb8ff); sun.intensity = 0.9; hemi.intensity = 0.75;
    } else if (!night && nightSaved) {
      scene.background = nightSaved.bg; scene.fog.color.copy(nightSaved.fog); sun.color.copy(nightSaved.sc); sun.intensity = nightSaved.si; hemi.intensity = nightSaved.hi; nightSaved = null;
    }
    stars.forEach(s => (s.visible = night)); moon.visible = night;
    moon.position.set(-60 + (t - T0(4)) * 8, 95, -160);

    // hook crew walk
    crew.forEach((p, n) => {
      if (t < T0(1)) { const b = crewHook(n); p.visible = true; p.position.set(b.x + t * 0.5, Math.abs(Math.sin(t * 8 + n)) * 0.1, b.z - t * 2.6); p.rotation.y = Math.PI; }
      else if (t >= T0(15) && t < T0(16) + 0.2) {          // walk into the airlock
        const k = (t - T0(15) - 0.1) * 5.0 - (n >> 1) * 1.5; const z = 72 - k; p.visible = z > 60.6;
        p.position.set(52 + ((n % 2) ? 0.7 : -0.7), Math.abs(Math.sin(t * 8 + n)) * 0.1, Math.max(60.6, z));
      } else if (t >= T0(18) && t < T0(19)) {               // walk out
        const k = (t - T0(18) - 0.6) * 2.8 - (n >> 1) * 2.0; const z = 60 + k; p.visible = k > 0;
        p.position.set(52 + ((n % 2) ? 0.7 : -0.7), Math.abs(Math.sin(t * 8 + n)) * 0.1, z);
      } else p.visible = false;
    });
    show(L.hook, t, 1.0, T0(1));

    // greenhouse panes
    const ghOn = t >= T0(1) && t < tPanes + 1.0;
    GH.mesh.visible = ghOn; ghFrame.visible = ghOn && t < tPanes; ghTrees.visible = ghOn && t < tPanes;
    if (ghOn) {
      const out = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.3, D(3) * 0.75) : 0;
      const inn = t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.2, D(4) * 0.7) : 0;
      const burstT = T0(3) + D(3) * 0.82;
      for (let i = 0; i < GH.n; i++) {
        const p = ghList[i];
        const a0 = T0(1) + 0.1 + ghOrder[i] * (D(1) + 0.5) * 0.85;
        const k = prog(t, a0, 0.45, ease.out);
        tmpV.copy(p.n).multiplyScalar((1 - k) * 14).add(V(0, (1 - k) * 10, 0));
        const wob = 0.7 + 0.3 * Math.sin(t * 9 + i * 1.7);
        tmpV.addScaledVector(p.n, 2.4 * out * wob - 1.9 * inn * wob);
        if (out > 0 && i % 31 === 4 && t > burstT) { const f = t - burstT; tmpV.addScaledVector(p.n, f * 22).add(V(0, f * 6 - f * f * 6, 0)); }
        if (t >= tPanes) { const f = prog(t, tPanes + (1 - ghOrder[i]) * 0.4, 0.5, ease.in); tmpV.add(V(0, f * 60, 0)).addScaledVector(p.n, f * 30); GH.place(i, tmpV, (1 - f) * k); continue; }
        GH.place(i, tmpV, k * (1 + 0.04 * (out + inn)));
      }
      GH.commit();
    }
    // sun pop + arrows
    sunBall.visible = t >= T0(2) && t < T0(4);
    if (sunBall.visible) { const k = prog(t, T0(2), 0.6, ease.back); sunBall.position.set(0, 40 + 45 * k, -40); sunBall.scale.setScalar(Math.max(0.01, k)); rays.rotation.z = t * 0.8; }
    arrowsOut.forEach(({ a, i }, n) => {
      const k = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.4 + n * 0.04, 0.5, ease.back) : 0; a.visible = k > 0.01;
      if (a.visible) { const p = ghList[i]; aimArrow(a, p.c.clone().addScaledVector(p.n, 2.5), p.n, (5 + 1.5 * Math.sin(t * 10 + n)) * k); }
    });
    arrowsIn.forEach(({ a, i }, n) => {
      const k = t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.3 + n * 0.04, 0.5, ease.back) : 0; a.visible = k > 0.01;
      if (a.visible) { const p = ghList[i], len = (5 + 1.5 * Math.sin(t * 10 + n)) * k; aimArrow(a, p.c.clone().addScaledVector(p.n, 3 + len), p.n.clone().negate(), len); }
    });
    show(L.hot, t, T0(3) + 0.6, T0(4)); show(L.cold, t, T0(4) + 0.4, T0(5));

    // lungs
    lungs.visible = t >= T0(5);
    if (lungs.visible) {
      const k = prog(t, T0(5) + 0.5, 0.7, ease.back), k2 = prog(t, T0(5) + 0.8, 0.7, ease.back);
      lungW.g.scale.setScalar(Math.max(0.01, k)); lungS.g.scale.setScalar(Math.max(0.01, k2));
      tunW.scale.z = Math.max(0.01, prog(t, T0(5) + 1.1, 0.6)); tunS.scale.z = Math.max(0.01, prog(t, T0(5) + 1.3, 0.6));
      const cut = t >= T0(6) && t < T0(8);
      lungW.front.visible = !cut; lungW.memHalf.visible = cut; lungW.memFull.visible = !cut;
      tunMat.opacity = cut ? 0.35 : 1; tunMat.depthWrite = !cut;
      for (const lg of [lungW, lungS]) { const h = discH(t); lg.disc.position.y = h; lg.memHalf.scale.y = lg.memFull.scale.y = Math.max(0.2, h - 1.4); }
    }
    show(L.lungs, t, T0(5) + 0.9, T0(6));
    show(L.disc, t, atOr(/^16/, T0(6), T0(6) + 2.5), T0(7));
    show(L.mem, t, atOr(/rubber/i, T0(6), T0(6) + 1.2), T0(7));
    const half = T0(7) + D(7) * 0.47;
    show(L.swell, t, T0(7) + 0.1, half); show(L.shrink, t, half, T0(8));
    // air dots through the west tunnel into the lung (cutaway beat)
    const airOn = t >= T0(6) && t < T0(8);
    airDots.forEach((d, n) => {
      d.m.visible = airOn; if (!airOn) return;
      const s = ((d.ph + 0.16 * discH(t) + t * 0.05) % 1 + 1) % 1;
      if (s < 0.6) d.m.position.set(LW.x - 2 + d.j * 4, 1.5 + d.j, lerp(-24, -58, s / 0.6));
      else { const a = (s - 0.6) / 0.4 * Math.PI * 1.6 + d.j * 6, r = 4 + 12 * ((s - 0.6) / 0.4); d.m.position.set(LW.x + Math.cos(a) * r * 0.6, 2 + (discH(t) - 3) * d.j, LW.z + Math.sin(a) * r * 0.6); }
    });

    // leak puffs from the greenhouse
    const leakOn = t >= T0(8) && t < T0(9);
    puffs.forEach((pf, n) => {
      pf.m.visible = leakOn; if (!leakOn) return;
      const p = ghList[pf.i], f = ((t - T0(8)) * 0.8 + pf.ph) % 1;
      pf.m.position.copy(p.c).addScaledVector(p.n, 0.5 + f * 7).add(V(0, f * 3, 0)); pf.m.scale.setScalar(0.4 + f * 1.6);
    });
    show(L.leak, t, T0(8) + 0.5, T0(9));

    // real building assembly
    const realOn = t >= tReal;
    RP.mesh.visible = realOn; real.visible = realOn;
    if (realOn) {
      for (let i = 0; i < RP.n; i++) {
        const p = realList[i], a0 = tReal + 0.3 + rpOrder[i] * (D(9) - 0.6);
        const k = prog(t, a0, 0.5, ease.out);
        tmpV.copy(p.n).multiplyScalar((1 - k) * 12).add(V(0, (1 - k) * 14, 0));
        RP.place(i, tmpV, k);
      }
      RP.commit();
      const g = prog(t, T0(13) + 0.1, 1.2, ease.back);
      rfTrees.forEach((tr, n) => { const s = t < T0(13) ? 1 : Math.max(0.01, prog(t, T0(13) + 0.1 + (n % 10) * 0.05, 0.9, ease.back)); tr.scale.setScalar(s); });
    }
    show(L.panes, t, atOr(/^6/, T0(9), T0(9) + 0.5), T0(10));
    // ocean waves + wave machine
    if (realOn) {
      const pos = oceanGeo.attributes.position;
      for (let v = 0; v < pos.count; v++) pos.array[v * 3 + 1] = waveY(oBase[v * 3], oBase[v * 3 + 2], t);
      pos.needsUpdate = true; oceanGeo.computeVertexNormals();
      paddle.position.x = OX0 - 0.6 + 0.9 * Math.sin(3.2 * t + Math.PI / 2);
    }

    // soil diorama: puffs leak down, then the liner blocks them
    const dioOn = t >= T0(10) && t < T0(12);
    dio.visible = dioOn;
    if (dioOn) {
      const weldT = n => T0(11) + 0.5 + n * (D(11) - 1.0) / 8;
      linerOrder.forEach((seg, n) => { const k = prog(t, weldT(n), 0.25, ease.back); liner[seg].visible = k > 0.01; liner[seg].scale.set(Math.max(0.01, k), 1, 1); });
      const linerDone = t > weldT(7) + 0.25;
      dioPuffs.forEach((pf, n) => {
        const f = ((t - T0(10)) * 0.55 + pf.ph) % 1; let y = DY + 3 - f * 22;
        const blockedNow = t > weldT(Math.min(7, Math.floor(Math.abs(pf.x - DX) / 10 + 0.5) * 2)) + 0.3;
        if (blockedNow && y < 4.2) y = 4.2 + (4.2 - y) * 0.6;
        pf.m.visible = y > -1 && y < DY + 4; pf.m.position.set(pf.x + Math.sin(t * 3 + n) * 0.4, y, DF + 0.6); pf.m.scale.setScalar(0.8 + 0.4 * Math.sin(t * 5 + n));
      });
      let sIdx = 0;
      linerOrder.forEach((seg, n) => {
        const t0 = weldT(n), d = t - t0; if (d < 0 || d > 0.9) return;
        const L0 = liner[seg].position;
        for (let q = 0; q < 7 && sIdx < sparks.length; q++, sIdx++) { const sp = sparks[sIdx]; sp.m.visible = true; const dd = (d + q * 0.11) % 0.9; sp.m.position.set(L0.x + sp.vx * dd, L0.y + 0.6 + sp.vy * dd - 9 * dd * dd, DF + 0.4 + sp.vz * dd); }
      });
      for (; sIdx < sparks.length; sIdx++) sparks[sIdx].m.visible = false;
      linerM.emissive = new THREE.Color(0xffffff); linerM.emissiveIntensity = linerDone ? 0.25 * Math.max(0, Math.sin((t - weldT(7)) * 6)) : 0;
    }
    show(L.dirt, t, T0(10) + 0.3, T0(11));
    show(L.steel, t, atOr(/^500/, T0(11), T0(11) + 1.2), T0(12));
    show(L.rate, t, T0(12) + 0.4, T0(13));

    // fun part labels
    show(L.rain, t, atOr(/rainforest/i, T0(13), T0(13) + 1.2), atOr(/desert/i, T0(13), T0(13) + 2));
    show(L.desert, t, atOr(/desert/i, T0(13), T0(13) + 2), atOr(/farm/i, T0(13), T0(13) + 2.6));
    show(L.farm, t, atOr(/farm/i, T0(13), T0(13) + 2.6), atOr(/ocean/i, T0(13), T0(13) + 3.3));
    show(L.oceanL, t, atOr(/ocean/i, T0(13), T0(13) + 3.3), T0(14));

    // Gus surfs the wave machine
    const surf = t >= T0(14) && t < T0(15);
    gus.visible = surf || t >= T0(21) - 0.1; board.visible = surf;
    if (surf) {
      const gx = OX0 + 4 + 5.818 * (t - T0(14)) * 0.95, gz = 2;
      const y = waveY(gx, gz, t), sl = (waveY(gx + 0.5, gz, t) - waveY(gx - 0.5, gz, t));
      board.position.set(gx, y + 0.1, gz); board.rotation.z = Math.atan(sl) ; board.rotation.x = Math.sin(t * 4) * 0.08;
      gus.position.set(gx - 0.1, y + 0.2, gz); gus.rotation.set(Math.sin(t * 4) * 0.08, 0, Math.atan(sl)); gus.userData.flap(t, Math.sin(t * 3) > 0.2);
    }
    show(gusBub, t, atOr(/^two/i, T0(14) + 1.5, T0(14) + 2.8) - 0.2, T0(15));

    // airlock + oxygen
    const doorShut = t >= T0(15) && t < T0(18) ? prog(t, atOr(/closes/i, T0(15), T0(15) + 3.4) - 0.3, 0.5, ease.out) : t >= T0(18) ? 1 - prog(t, T0(18) + 0.1, 0.5) : 0;
    door.position.x = 52 + 3.1 * (1 - doorShut);
    show(L.y1991, t, atOr(/^19/, T0(15), T0(15) + 0.5), T0(16));
    o2Labels.forEach((lb, n) => { const a = atOr(/^21/, T0(16), T0(16) + 1.9) + n * ((atOr(/^14/, T0(16), T0(16) + 3.2) - atOr(/^21/, T0(16), T0(16) + 1.9)) / 7); const b = n < 7 ? a + ((atOr(/^14/, T0(16), T0(16) + 3.2) - atOr(/^21/, T0(16), T0(16) + 1.9)) / 7) : T0(17); lb.visible = t >= a && t < b; if (lb.visible && n === 0) pop(lb, t, a); });

    // chemistry
    chem.visible = t >= T0(17) && t < T0(18);
    if (chem.visible) {
      const tc = atOr(/concrete/i, T0(17), T0(17) + 3.6);
      mols.forEach((m, n) => {
        const st = T0(17) + 0.6 + m.ph * (D(17) - 1.6), f = clamp((t - st) / 1.3);
        m.g.visible = t >= st && f < 1; chalk[n].visible = f >= 1;
        if (m.g.visible) { const p = m.from.clone().lerp(m.to, ease.inOut(f)); p.y += Math.sin(f * Math.PI) * 2.5; m.g.position.copy(p); m.g.rotation.set(t * 2 + m.spin, t * 3 + m.spin, 0); }
        if (chalk[n].visible) chalk[n].scale.setScalar(Math.max(0.01, prog(t, st + 1.3, 0.3, ease.back)) * 0.6);
      });
      wallM.color.setScalar(1 + 0.12 * prog(t, tc, 1.2));
    }

    { const tc = atOr(/concrete/i, T0(17), T0(17) + 3.6); show(L.co2, t, atOr(/microbes/i, T0(17), T0(17) + 1.8), tc); show(L.caco3, t, tc, T0(18)); }
    // oxygen truck + crew out
    const truckOn = t >= T0(18) && t < T0(19);
    truck.visible = pipe.visible = truckOn;
    o2Dots.forEach((m, n) => { m.visible = truckOn; if (truckOn) m.position.copy(pipeA).lerp(pipeB, ((t - T0(18)) * 0.9 + n / 16) % 1).add(V(0, 0.4, 0)); });
    show(L.o2in, t, T0(18) + 0.3, T0(19)); show(L.y1993, t, atOr(/^199/, T0(18), T0(18) + 2.6), T0(19));

    // research lab finale
    const leoOn = t >= T0(19);
    leo.visible = leoOn; crops.visible = !leoOn;
    if (leoOn) {
      rain.forEach((r, n) => { const f = ((t * 1.3 + r.userData.ph) % 1); r.position.set(r.userData.x, 6.1 - f * 4.4, r.userData.z); r.visible = t < T0(20); });
      masts.forEach((m, n) => (m.material.emissiveIntensity = 0.3 + 1.5 * Math.max(0, Math.sin(t * 4 + n * 1.3))));
      scientists.forEach((p, n) => { const x = slopes[n % 3] + (n < 3 ? 6.3 : -6.3), z = VZ - 12 + ((n * 7 + t * 1.6) % 24); p.position.set(x, 0, z); p.rotation.y = 0; });
    }
    show(L.ua, t, atOr(/university/i, T0(19), T0(19) + 1.4), atOr(/climate/i, T0(19), T0(19) + 4));
    show(L.lab, t, atOr(/climate/i, T0(19), T0(19) + 4), T0(20));

    // reveal + Gus lands on the rainforest pyramid
    show(L.title, t, T0(20) + 0.5, 1e9); show(L.sub, t, T0(20) + 1.1, 1e9);
    if (t >= T0(21) - 0.1) {
      const k = prog(t, T0(21) - 0.1, 1.3, ease.out);
      gus.position.set(RF[0] + lerp(25, 0, k), 27.05 + lerp(14, 0, k), RF[1] + lerp(18, 0.5, k)); gus.rotation.set(0, -0.6 + 0.15 * Math.sin(t * 2) * (k > 0.98), 0); gus.scale.setScalar(1.4); gus.userData.flap(t, k < 0.98);
    } else gus.scale.setScalar(1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const cc = [-5, 0, 20];
  // S0 hook: skim low through the saguaros behind the crew
  dir.follow(0, (t, u) => {
    const k = ease.cruise(u);
    const pos = pathA.clone().lerp(pathB, k * 0.98).add(V(Math.sin(t * 0.9) * 1.2, 2.2 + k * 2.4, 0));
    const g = crewHook(5); const look = V(g.x + t * 0.5, 1.6 + k * 5, g.z - t * 2.6 - 6 - k * 34);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 greenhouse assembles
  dir.add({ t0: T0(1), orbit: { center: [-5, 0, 20], radius: 125, radius2: 92, height: 30, height2: 20, a0: 1.05, a1: 0.25, lookY: 10 }, push: 0 });
  // S2-S3 low and close on the south wall, sun overhead, panes bulging
  dir.add({ t0: T0(2), from: { pos: [70, 6, 84], look: [48, 15, 60] }, to: { pos: [-45, 9, 80], look: [-68, 17, 58] }, ease: ease.linear, push: 0.04, drift: 0.12 });
  // S4 night: panes bow in
  dir.add({ t0: T0(4), orbit: { center: [-5, 0, 20], radius: 112, radius2: 84, height: 30, height2: 16, a0: 1.6, a1: 0.85, lookY: 12 }, push: 0 });
  // S5 lungs pop up: high wide
  dir.add({ t0: T0(5), orbit: { center: [-20, 0, 15], radius: 190, radius2: 140, height: 95, height2: 55, a0: 1.25, a1: 0.45, lookY: 0 }, push: 0 });
  // S6-S7 cutaway of the west lung
  dir.follow(T0(6), (t, u) => {
    const a = lerp(-2.75, -1.35, ease.cruise(u)), r = lerp(46, 34, u);
    return { pos: [LW.x + Math.sin(a) * r, lerp(30, 22, u), LW.z + Math.cos(a) * r * 0.9 + 4], look: [LW.x + 4, 7 + 0.3 * discH(t), LW.z + 6] };
  });
  // S8 leaks at the greenhouse corner
  dir.add({ t0: T0(8), from: { pos: [118, 20, 60], look: [82, 12, 58] }, to: { pos: [84, 9, 96], look: [74, 13, 58] }, ease: ease.linear, push: 0.08, drift: 0.45 });
  // S9 real building assembles: orbit
  dir.add({ t0: T0(9), orbit: { center: cc, radius: 150, radius2: 105, height: 70, height2: 40, a0: 0.45, a1: -0.75, lookY: 6 }, push: 0 });
  // S10-S11 soil cutaway
  dir.add({ t0: T0(10), from: { pos: [DX + 30, 15, DF + 21], look: [DX + 12, 9, DF] }, to: { pos: [DX - 30, 11, DF + 19], look: [DX - 12, 8, DF] }, ease: ease.linear, push: 0.1, drift: 0.1 });
  // S12 orbit over the finished complex
  dir.add({ t0: T0(12), orbit: { center: cc, radius: 115, radius2: 95, height: 60, height2: 42, a0: -1.8, a1: -0.9, lookY: 6 }, push: 0 });
  // S13 fly over the biomes: rainforest -> desert -> farm -> ocean
  const flyPts = [V(-125, 24, 50), V(-100, 28, 46), V(-20, 34, 40), V(24, 36, 6), V(40, 24, 84), V(-10, 18, 40), V(-26, 10, 24)];
  const flyLook = [V(-70, 10, 0), V(-70, 8, 0), V(30, 4, 0), V(68, 4, 0), V(6, 2, 49), V(-30, 1, 0), V(-36, 1, 0)];
  const flyC = new THREE.CatmullRomCurve3(flyPts), flyL = new THREE.CatmullRomCurve3(flyLook);
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: flyC.getPoint(k).toArray(), look: flyL.getPoint(k).toArray() }; });
  // S14 Gus surfing (tracking)
  dir.follow(T0(14), (t, u) => { const gx = OX0 + 4 + 5.818 * (t - T0(14)) * 0.95; return { pos: [gx + 5.5 - u * 1.5, 3.1, 9.5 - u * 2], look: [gx - 0.5, 1.6, 2] }; });
  // S15-S16 airlock: crew walk in, door shuts, then rise for the oxygen counter
  dir.follow(T0(15), (t, u) => {
    const tt = t - T0(15), d1 = D(15) + 0.3, k = clamp(tt / d1), r = prog(t, T0(16), D(16) + 0.4, ease.cruise);
    const p0 = V(lerp(70, 40, k), lerp(2.4, 4.4, k), lerp(74, 68, k)), l0 = V(lerp(54, 51, k), 2.2, lerp(68, 61, k));
    const p1 = V(lerp(45, 100, r), lerp(4.6, 34, r), lerp(70, 112, r)), l1 = V(lerp(52, 20, r), lerp(2.4, 6, r), lerp(60, 30, r));
    const pos = r > 0 ? p1 : p0, look = r > 0 ? l1 : l0; return { pos: pos.toArray(), look: look.toArray() };
  });
  // S17 chemistry close-up
  dir.add({ t0: T0(17), from: { pos: [CX + 18, 9, CZ + 24], look: [CX + 4, 6, CZ + 1] }, to: { pos: [CX - 9, 6.5, CZ + 15], look: [CX - 3, 6, CZ + 1] }, push: 0.06, drift: 0.25 });
  // S18 oxygen truck + crew walking out
  dir.add({ t0: T0(18), from: { pos: [30, 4, 86], look: [54, 3, 66] }, to: { pos: [76, 6, 92], look: [56, 3, 64] }, ease: ease.linear, push: 0.1, drift: 0.1 });
  // S19 inside a farm vault: research hillslopes in the rain
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u); return { pos: [VX[1] + 4.2, 5.6, lerp(24, 50, k)], look: [VX[1] - 2, 1.5, lerp(44, 64, k)] }; });
  // S20-S21 golden-hour reveal sweep, ending on Gus atop the rainforest pyramid
  dir.follow(T0(20), (t, u) => {
    const tt = t - T0(20), dA = D(20) + 0.15, k = clamp(tt / dA), r = clamp((t - T0(21) + 0.1) / (D(21) + 0.8));
    const a = lerp(1.35, 0.1, ease.cruise(k)), rad = lerp(220, 125, k);
    const pA = V(cc[0] + Math.sin(a) * rad, lerp(70, 40, k), cc[2] + Math.cos(a) * rad), lA = V(cc[0], 8, cc[2]);
    const pB = V(lerp(-20, RF[0] + 7, ease.out(r)), lerp(48, 30.5, ease.out(r)), lerp(95, RF[1] + 8.5, ease.out(r))), lB = V(RF[0], 27.5, RF[1]);
    if (r <= 0) return { pos: pA.toArray(), look: lA.toArray() };
    const kb = ease.inOut(clamp(r * 3)); return { pos: pA.clone().lerp(pB, kb).toArray(), look: lA.clone().lerp(lB, kb).toArray() };
  });

  // punches on punchlines and numbers
  dir.punch([T0(2), at(/^16/, T0(6)), at(/^6/, T0(9)), T0(11), at(/^500/, T0(11)), at(/^10/, T0(12)), T0(13), at(/^1991/, T0(15)), at(/^21/, T0(16)), at(/^14/, T0(16)), at(/^1993/, T0(18)), T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.0, T0(2), T0(5) + 0.5, T0(5) + 0.8, T0(13) + 0.1, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  [0, 2, 4, 6].forEach(n => sfx.push({ t: T0(11) + 0.5 + n * (D(11) - 1.0) / 8, type: 'thud' }));
  sfx.push({ t: atOr(/closes/i, T0(15), T0(15) + 3.4) + 0.2, type: 'thud' }, { t: T0(12) + 0.4, type: 'ding' }, { t: T0(3) + D(3) * 0.82, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`biosphere-2: greenhouse ${GH.n} panes, real ${RP.n} panes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

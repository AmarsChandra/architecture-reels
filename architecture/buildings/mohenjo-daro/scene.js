// Mohenjo-daro (Indus Valley): a planned brick city with wells, bathrooms and covered street drains.
import { withFollow, screenPlace, inst, instBoxes, villager, pot, oxCart, reedBoat,
  brickTexture, groundTexture, pavingTexture, waterTexture, mudWaterTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wordT = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const pop = (t, a, d = 0.35) => ease.back(clamp((t - a) / d));

  // ---------------- materials ----------------
  const brickT = brickTexture(8); brickT.repeat.set(2, 3);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.9 });
  const houseT = brickTexture(11); houseT.repeat.set(3, 4);
  const houseMat = new THREE.MeshStandardMaterial({ map: houseT, roughness: 0.92 });
  const mudBrT = brickTexture(5, [150, 120, 86], '#b39d7a'); mudBrT.repeat.set(40, 3);
  const mudBrickMat = new THREE.MeshStandardMaterial({ map: mudBrT, roughness: 0.95 });
  const paveT = pavingTexture(4); paveT.repeat.set(2, 46);
  const paveMat = new THREE.MeshStandardMaterial({ map: paveT, roughness: 0.95 });
  const paveT2 = pavingTexture(7); paveT2.repeat.set(10, 10);
  const pave2Mat = new THREE.MeshStandardMaterial({ map: paveT2, roughness: 0.95 });
  const coverT = brickTexture(13, [128, 84, 60], '#a08868'); coverT.repeat.set(1, 30);
  const coverMat = new THREE.MeshStandardMaterial({ map: coverT, roughness: 0.95 });
  const roofMat = kit.mat(0xcdb28a, { roughness: 1 });
  const darkMat = kit.mat(0x2a1e16);
  const tarMat = kit.mat(0x141210, { roughness: 0.4 });

  // ---------------- ground, river, far bank ----------------
  const gT = groundTexture(3); gT.repeat.set(200, 375);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 3000), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(-95 + 800, 0, 0); ground.receiveShadow = true; scene.add(ground);
  const bank = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 3000), kit.mat(0x9c8361, { roughness: 1 })); bank.position.set(-97, -0.9, 0); bank.rotation.z = -0.35; bank.receiveShadow = true; scene.add(bank);
  const wT = waterTexture(6); wT.repeat.set(60, 160);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(400, 3000), new THREE.MeshStandardMaterial({ map: wT, roughness: 0.3, metalness: 0.1 }));
  river.rotation.x = -Math.PI / 2; river.position.set(-280, -0.45, 0); scene.add(river);
  const farT = groundTexture(9, '#b9a77e'); farT.repeat.set(60, 300);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(800, 3000), new THREE.MeshStandardMaterial({ map: farT, roughness: 1 }));
  far.rotation.x = -Math.PI / 2; far.position.set(-330 - 400, 0.2, 0); scene.add(far);
  const rT = rng(31);
  for (let k = 0; k < 70; k++) { const tr = kit.tree(scene, [-345 - rT() * 60, 0, -400 + rT() * 800], 2.2 + rT() * 1.6); }
  for (let k = 0; k < 40; k++) kit.tree(scene, [160 + rT() * 200, 0, -300 + rT() * 600], 2 + rT() * 1.5);
  // flood water (rises in S13)
  const fT = mudWaterTexture(9); fT.repeat.set(70, 70);
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: fT, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.93 }));
  flood.rotation.x = -Math.PI / 2; flood.position.set(-150, -1, 0); scene.add(flood);

  // ---------------- city layout ----------------
  const city = new THREE.Group(); scene.add(city);
  const STR = [-65, -39, -13, 13, 39, 65], BC = [-52, -26, 0, 26, 52];
  const BATH = { x: 0, z: -52 }, HERO = { x: 47, z: 21 };
  const rC = rng(7);
  const houses = [];
  for (const bx of BC) for (const bz of BC) {
    if (bx === BATH.x && bz === BATH.z) continue;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = bx + sx * 5, z = bz + sz * 5;
      if (x === HERO.x && (z === HERO.z || z === HERO.z + 10)) continue;
      const h = 4 + rC() * 2.6;
      houses.push({
        g: { x, z, w: 9.2 + rC() * 0.2, d: 9.2, h, ry: (rC() < 0.5 ? 0 : Math.PI / 2) },
        n: { x: x + (rC() - 0.5) * 11, z: z + (rC() - 0.5) * 11, w: 4.5 + rC() * 2.5, d: 4 + rC() * 2.5, h: 2.4 + rC() * 1.2, ry: (rC() - 0.5) * 1.8 },
        ruin: 0.9 + rC() * 2.2, side: rC() < 0.5 ? 1 : -1,
      });
      { const n = houses[houses.length - 1].n; for (const [cx, cz, R] of [[-39, 32, 10], [-30, 26, 15]]) { const dx = n.x - cx, dz = n.z - cz, dd = Math.hypot(dx, dz); if (dd < R) { n.x = cx + dx / (dd || 1) * R; n.z = cz + dz / (dd || 1) * R; } } if (n.x > -36 && n.x < 12 && n.z > 39 && n.z < 54) n.z = n.z > 47 ? 58 : 34; }
    }
  }
  const NH = houses.length;
  const hBody = inst(city, new THREE.BoxGeometry(1, 1, 1), houseMat, NH);
  const hRoof = inst(city, new THREE.BoxGeometry(1, 1, 1), roofMat, NH);
  const hPar = inst(city, new THREE.BoxGeometry(1, 1, 1), houseMat, NH * 2);
  const hDoor = inst(city, new THREE.BoxGeometry(1, 1, 1), darkMat, NH, false);
  const OD = new THREE.Object3D(), M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), CC = new THREE.Color();
  const mudC = new THREE.Color(0xc9b08a), brC = new THREE.Color(0xffffff);
  function setHouses(t) {
    const ruinK = t < T0(17) ? clamp((t - T0(16) - D(16) * 0.22) / 0.7) : 0;
    for (let i = 0; i < NH; i++) {
      const H = houses[i];
      const k = ease.inOut(clamp((t - (T0(3) + 0.25 + (i % 19) * 0.045 + Math.floor(i / 19) * 0.12)) / 1.3));
      const lerpA = (a, b) => lerp(a, b, k);
      const x = lerpA(H.n.x, H.g.x), z = lerpA(H.n.z, H.g.z), w = lerpA(H.n.w, H.g.w), d = lerpA(H.n.d, H.g.d), ry = lerpA(H.n.ry, H.g.ry);
      let h = lerpA(H.n.h, H.g.h); if (ruinK > 0) h = lerp(h, H.ruin, ease.inOut(ruinK));
      OD.position.set(x, h / 2, z); OD.rotation.set(0, ry, 0); OD.scale.set(w, h, d); OD.updateMatrix(); hBody.setMatrixAt(i, OD.matrix);
      hBody.setColorAt(i, CC.copy(mudC).lerp(brC, k));
      OD.position.set(x, h + 0.1, z); OD.scale.set(w - 0.5, ruinK > 0.5 ? 0.001 : 0.2, d - 0.5); OD.updateMatrix(); hRoof.setMatrixAt(i, OD.matrix);
      // parapets (two sides) and door, in house-local space
      M0.makeRotationY(ry).setPosition(x, 0, z);
      for (let s = 0; s < 2; s++) {
        const sg = s ? 1 : -1;
        OD.position.set(0, h + 0.3, sg * (d / 2 - 0.15)); OD.rotation.set(0, 0, 0); OD.scale.set(w, ruinK > 0.5 ? 0.001 : 0.6 * k + 0.001, 0.3); OD.updateMatrix();
        M1.multiplyMatrices(M0, OD.matrix); hPar.setMatrixAt(i * 2 + s, M1);
      }
      OD.position.set(H.side * (w / 2 + 0.01), 0.95, 0); OD.scale.set(0.06, 1.9, 1.0); OD.updateMatrix(); M1.multiplyMatrices(M0, OD.matrix); hDoor.setMatrixAt(i, M1);
    }
    hBody.instanceMatrix.needsUpdate = hRoof.instanceMatrix.needsUpdate = hPar.instanceMatrix.needsUpdate = hDoor.instanceMatrix.needsUpdate = true;
    if (hBody.instanceColor) hBody.instanceColor.needsUpdate = true;
  }
  setHouses(0);

  // streets (brick paving) + glowing grid lines (S3)
  const streets = [], gridLines = [];
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.95 });
  for (const s of STR) {
    for (const axis of ['x', 'z']) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 1), paveMat); m.receiveShadow = true; city.add(m);
      const l = new THREE.Mesh(new THREE.BoxGeometry(1, 0.25, 1), lineMat); city.add(l);
      streets.push({ m, axis, s }); gridLines.push({ m: l, axis, s });
    }
  }
  const setStreet = (o, k, wdt) => {
    const L = 136 * Math.max(0.001, k);
    if (o.axis === 'z') { o.m.position.set(o.s, 0.03, 0); o.m.scale.set(wdt, 1, L); } else { o.m.position.set(0, 0.035, o.s); o.m.scale.set(L, 1, wdt); }
    o.m.visible = k > 0.001;
  };

  // covered drains along every street: conduit + hatches (hero street x=39 built separately)
  const DRX = 39 + 2.2, CH = 0.45;
  const conduitList = [], hatchList = [];
  for (const s of STR) {
    if (s !== 39) conduitList.push({ p: [s + 2.2, CH / 2, 0], s: [0.9, CH, 136] });
    conduitList.push({ p: [0, CH / 2 - 0.01, s + 2.2], s: [136, CH - 0.02, 0.9] });
    for (let q = -64; q <= 64; q += 5) {
      if (s !== 39) hatchList.push({ p: [s + 2.2, CH + 0.03, q], s: [0.7, 0.06, 0.7] });
      hatchList.push({ p: [q + 1.5, CH + 0.01, s + 2.2], s: [0.7, 0.06, 0.7] });
    }
  }
  const conduits = instBoxes(city, coverMat, conduitList);
  const hatchesI = instBoxes(city, kit.mat(0x8a5a3e), hatchList);
  // hero drain on street x=39: side walls, water channel, cover slabs with a cutaway gap beside the hero house
  const hero = new THREE.Group(); city.add(hero);
  for (const sx of [-1, 1]) kit.box(hero, [0.15, CH, 136], 0, [DRX + sx * 0.38, 0, 0], { material: brickMat });
  kit.box(hero, [0.62, 0.05, 136], 0x5a4434, [DRX, 0.02, 0]);
  const dwT = waterTexture(12, '#6a93a0'); dwT.repeat.set(1, 60);
  const drainWater = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 136), new THREE.MeshStandardMaterial({ map: dwT, roughness: 0.3 }));
  drainWater.rotation.x = -Math.PI / 2; drainWater.position.set(DRX, 0.2, 0); hero.add(drainWater);
  const GAP = [14.5, 28.5];
  const coverA = kit.box(hero, [0.92, 0.1, 68 + GAP[0]], 0, [DRX, CH, (-68 + GAP[0]) / 2], { material: coverMat });
  const coverB = kit.box(hero, [0.92, 0.1, 68 - GAP[1]], 0, [DRX, CH, (68 + GAP[1]) / 2], { material: coverMat });
  const gapCover = kit.box(hero, [0.92, 0.1, GAP[1] - GAP[0]], 0, [DRX, CH, (GAP[0] + GAP[1]) / 2], { material: coverMat });
  // hatches with a lifting hole (Gus section uses z = -34..-18 every 4 m)
  const GH = [-34, -30, -26, -22, -18];
  const heroHatchZ = []; for (let q = -64; q <= 64; q += 5) if ((q < -36 || q > -16) && (q < GAP[0] - 1 || q > GAP[1] + 1)) heroHatchZ.push(q);
  instBoxes(hero, kit.mat(0x8a5a3e), heroHatchZ.map(q => ({ p: [DRX, CH + 0.13, q], s: [0.72, 0.07, 0.72] })));
  const holeM = new THREE.MeshBasicMaterial({ color: 0x120c08 });
  const gHatch = GH.map((z, k) => {
    const g = new THREE.Group(); g.position.set(DRX, CH + 0.1, z); hero.add(g);
    const piv = new THREE.Group(); piv.position.set(0.36, 0, 0); g.add(piv);
    kit.box(piv, [0.72, 0.07, 0.72], 0x8a5a3e, [-0.36, 0, 0]);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), holeM); hole.position.set(-0.36, 0.08, 0); piv.add(hole);
    const pit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.01, 0.6), holeM); pit.position.set(0, 0.005, 0); g.add(pit);
    return { g, piv };
  });
  // section lid under the Gus hatches is part of coverA; good

  // ---------------- hero house (cutaway, S8-S9) ----------------
  const HW = 9.4, HHt = 5.0;
  const hh = new THREE.Group(); hh.position.set(HERO.x, 0, HERO.z); city.add(hh);
  const hWallN = kit.box(hh, [HW, HHt, 0.35], 0, [0, 0, -HW / 2 + 0.175], { material: houseMat });
  const hWallE = kit.box(hh, [0.35, HHt, HW], 0, [HW / 2 - 0.175, 0, 0], { material: houseMat });
  const hWallW = kit.box(hh, [0.35, HHt, HW], 0, [-HW / 2 + 0.175, 0, 0], { material: houseMat });
  const hWallS = kit.box(hh, [HW, HHt, 0.35], 0, [0, 0, HW / 2 - 0.175], { material: houseMat });
  const hRoofM = kit.box(hh, [HW - 0.4, 0.2, HW - 0.4], 0, [0, HHt, 0], { material: roofMat });
  kit.box(hh, [HW - 0.7, 0.05, HW - 0.7], 0, [0, 0, 0], { material: pave2Mat });
  kit.box(hh, [0.3, 3.0, 4.0], 0, [0.6, 0, -1.8], { material: houseMat });   // inner partition
  // bathing platform: fine brick square with rim, sloping to the west wall
  const bathP = new THREE.Group(); bathP.position.set(-2.6, 0.05, 1.6); hh.add(bathP);
  kit.box(bathP, [2.4, 0.14, 2.4], 0, [0, 0, 0], { material: pave2Mat });
  for (const [w, d, x, z] of [[2.4, 0.14, 0, -1.13], [2.4, 0.14, 0, 1.13], [0.14, 2.4, 1.13, 0]]) kit.box(bathP, [w, 0.22, d], 0xa8603c, [x, 0.14, z]);
  // toilet: brick seat with hole, north-west corner
  const toilet = new THREE.Group(); toilet.position.set(-3.6, 0.05, -2.6); hh.add(toilet);
  kit.box(toilet, [1.0, 0.55, 0.9], 0, [0, 0, 0], { material: brickMat });
  const thole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14), holeM); thole.position.set(0.05, 0.56, 0); toilet.add(thole);
  // chute through the west wall to the street drain
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.7, 10), kit.mat(0xb4643a)); chute.rotation.z = Math.PI / 2 + 0.12; chute.position.set(-HW / 2 - 0.2, 0.42, 1.6); hh.add(chute);
  const bather = villager(kit, hh, 0xf0e6d2, 1.3, { bun: true }); bather.position.set(-2.6, 0.19, 1.6); bather.rotation.y = -Math.PI / 2 - 0.5;
  const jar = pot(kit, hh, 1.1); jar.position.set(-2.2, 1.5, 1.6);
  const helper = villager(kit, hh, 0xd9b26a, 2.1); helper.position.set(1.8, 0.05, 2.2); helper.rotation.y = Math.PI * 0.85;
  const storeJars = []; for (let k = 0; k < 4; k++) { const p = pot(kit, hh, 1.2, k % 2 ? 0xa85a32 : 0xb86c40); p.position.set(3.4, 0.05, -3.6 + k * 0.7); storeJars.push(p); }
  const dropsN = 40, drops = inst(hh, new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x9fd6ee, { emissive: 0x335566, emissiveIntensity: 0.6 }), dropsN, false);
  const flowT = waterTexture(15, '#7fb3c6'); flowT.repeat.set(1, 4);
  const floorFlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.4), new THREE.MeshStandardMaterial({ map: flowT, roughness: 0.25 })); floorFlow.rotation.x = -Math.PI / 2; hh.add(floorFlow);
  const wallFlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), new THREE.MeshStandardMaterial({ map: flowT, roughness: 0.25 })); wallFlow.rotation.x = -Math.PI / 2; city.add(wallFlow);

  // ---------------- wells ----------------
  const ringGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.8, 14, 1, true);
  const wellT = brickTexture(17); wellT.repeat.set(3, 1);
  const wellMat = new THREE.MeshStandardMaterial({ map: wellT, roughness: 0.9, side: THREE.DoubleSide });
  const wellSpots = []; const rW = rng(41);
  for (const s of STR) for (let q = -60; q <= 60; q += 10) { if (s !== 39 && rW() < 0.42) wellSpots.push([s - 1.6, q + (rW() - 0.5) * 4]); if (rW() < 0.25) wellSpots.push([q + (rW() - 0.5) * 4, s - 1.6]); }
  const wells = wellSpots.map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); city.add(g); const r = new THREE.Mesh(ringGeo, wellMat); r.position.y = 0.4; r.castShadow = true; g.add(r);
    const wd = new THREE.Mesh(new THREE.CircleGeometry(0.75, 14), kit.mat(0x4f8fae, { roughness: 0.2 })); wd.rotation.x = -Math.PI / 2; wd.position.y = 0.55; g.add(wd); g.visible = false; return g; });
  // hero well: wedge-brick courses
  const HWELL = { x: 13 - 1.2, z: 26 };
  const wedge = new THREE.CylinderGeometry(1, 1, 1, 4, 1); // placeholder unit, wedges via boxes
  const NCOURSE = 14, NPER = 16;
  const wellBr = inst(city, new THREE.BoxGeometry(0.5, 0.17, 0.3), brickMat, NCOURSE * NPER);
  const wellWater = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), kit.mat(0x4f8fae, { roughness: 0.15 })); wellWater.rotation.x = -Math.PI / 2; city.add(wellWater);
  const wellRope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), kit.mat(0xd9c8a0)); city.add(wellRope);
  const wellPot = pot(kit, city, 0.9); const drawer = villager(kit, city, 0xe8dcc0, 3.3, { bun: true });
  drawer.position.set(HWELL.x + 1.9, 0, HWELL.z); drawer.rotation.y = Math.PI;
  function setHeroWell(t) {
    const k = clamp((t - T0(7) - 0.1) / (D(7) * 0.5));
    let n = 0;
    for (let c = 0; c < NCOURSE; c++) for (let j = 0; j < NPER; j++) {
      const kc = clamp(k * NCOURSE - c), a = (j + (c % 2) * 0.5) / NPER * Math.PI * 2;
      const y = c * 0.18 + 0.09 + (1 - ease.out(kc)) * 1.6;
      OD.position.set(HWELL.x + Math.cos(a) * 1.05, y, HWELL.z + Math.sin(a) * 1.05); OD.rotation.set(0, -a, 0);
      const sc = kc > 0 ? 1 : 0.0001; OD.scale.set(sc, sc, sc); OD.updateMatrix(); wellBr.setMatrixAt(n++, OD.matrix);
    }
    wellBr.count = n; wellBr.instanceMatrix.needsUpdate = true;
    const topY = NCOURSE * 0.18;
    wellWater.position.set(HWELL.x, Math.min(topY - 0.25, k * topY - 0.3), HWELL.z); wellWater.visible = k > 0.25;
    const dk = prog(t, T0(7) + D(7) * 0.45, 1.2, ease.inOut);
    const potY = topY + 0.8 - Math.sin(dk * Math.PI) * 1.4;
    wellPot.position.set(HWELL.x + 0.2, potY, HWELL.z); wellRope.position.set(HWELL.x + 0.2 + 0.1, (potY + 0.45 + topY + 1.5) / 2, HWELL.z); wellRope.scale.y = Math.max(0.01, topY + 1.5 - potY - 0.45);
    drawer.userData.arms.forEach(a => (a.rotation.z = 1.4 + Math.sin(t * 6) * 0.2));
  }

  // ---------------- Great Bath courtyard ----------------
  const bathG = new THREE.Group(); bathG.position.set(BATH.x, 0, BATH.z); city.add(bathG);
  const TW = 7, TL = 12, TD = 2.4;
  // paving around the tank hole
  for (const [w, d, x, z] of [[20, 4, 0, -8], [20, 4, 0, 8], [6.5, 12, -6.75, 0], [6.5, 12, 6.75, 0]]) kit.box(bathG, [w, 0.08, d], 0, [x, 0, z], { material: pave2Mat });
  // enclosure walls with a gap on the south side
  const EH = 3.2;
  kit.box(bathG, [20, EH, 1.0], 0, [0, 0, -9.5], { material: houseMat });
  for (const sx of [-1, 1]) kit.box(bathG, [1.0, EH, 20], 0, [sx * 9.5, 0, 0], { material: houseMat });
  for (const sx of [-1, 1]) kit.box(bathG, [7.5, EH, 1.0], 0, [sx * 6.25, 0, 9.5], { material: houseMat });
  for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) kit.box(bathG, [0.7, 2.6, 0.7], 0, [sx * 5.5, 0, -6 + k * 2.4], { material: brickMat });  // colonnade piers
  // tank: walls and floor move down with depth; steps at both ends
  const tank = new THREE.Group(); bathG.add(tank);
  const tWalls = [];
  for (const [w, d, x, z] of [[TW, 0.3, 0, -TL / 2 - 0.15], [TW, 0.3, 0, TL / 2 + 0.15], [0.3, TL, -TW / 2 - 0.15, 0], [0.3, TL, TW / 2 + 0.15, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), brickMat); m.position.set(x, 0, z); m.receiveShadow = true; tank.add(m); tWalls.push(m);
  }
  const tFloor = new THREE.Mesh(new THREE.BoxGeometry(TW, 0.3, TL), pave2Mat); tFloor.receiveShadow = true; tank.add(tFloor);
  const steps = [];
  for (const sz of [-1, 1]) for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 0.36), brickMat); m.castShadow = m.receiveShadow = true; tank.add(m); steps.push({ m, sz, k }); }
  const tars = [];
  for (const [w, d, x, z] of [[TW - 0.02, 0.06, 0, -TL / 2 + 0.03], [TW - 0.02, 0.06, 0, TL / 2 - 0.03], [0.06, TL - 0.02, -TW / 2 + 0.03, 0], [0.06, TL - 0.02, TW / 2 - 0.03, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), tarMat); tank.add(m); tars.push({ m, w, d, x, z });
  }
  const tbT = waterTexture(21, '#4f9cbb'); tbT.repeat.set(3, 5);
  const tankWater = new THREE.Mesh(new THREE.PlaneGeometry(TW, TL), new THREE.MeshStandardMaterial({ map: tbT, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 }));
  tankWater.rotation.x = -Math.PI / 2; tank.add(tankWater);
  function setTank(t) {
    const d = TD * ease.inOut(clamp((t - T0(14) - 0.2) / 2.0)) + 0.001;
    tWalls.forEach(m => { m.scale.y = d; m.position.y = -d / 2; });
    tFloor.position.y = -d - 0.15;
    steps.forEach(({ m, sz, k }) => { const h = d * (1 - k / 7); m.scale.y = Math.max(0.001, h); m.position.set(0, -d + h / 2, sz * (TL / 2 - 0.18 - k * 0.36)); m.visible = d > 0.05; });
    const tk = clamp((t - T0(15) + 0.1) / 1.6);
    tars.forEach(({ m, w, d: dd, x, z }) => { const f = Math.max(0.001, ease.out(tk)); m.scale.set(w > 1 ? f : 1, Math.max(0.001, d - 0.02), dd > 1 ? f : 1); m.position.set(x, -d / 2, z); m.visible = tk > 0; });
    const wk = clamp((t - wordT(/holds/i, T0(15), T0(15) + 1.3)) / 1.6);
    tankWater.position.y = -d + 0.05 + (d - 0.45) * ease.inOut(wk); tankWater.visible = wk > 0 && t >= T0(15) - 0.5;
  }

  // ---------------- platform (S13): mud-brick slabs whose top rises to PH ----------------
  const PHMAX = 4.5, PLAT = 72, PTH = 4.6;
  const holeX = TW / 2 + 0.3, hz0 = BATH.z - TL / 2 - 0.3, hz1 = BATH.z + TL / 2 + 0.3;
  const platPieces = [];
  const addPlat = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, PTH, z1 - z0), mudBrickMat); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; scene.add(m); platPieces.push(m); };
  addPlat(-PLAT, PLAT, -PLAT, hz0); addPlat(-PLAT, PLAT, hz1, PLAT); addPlat(-PLAT, -holeX, hz0, hz1); addPlat(holeX, PLAT, hz0, hz1);
  // ramp steps on the west side
  const PH = t => t < T0(13) ? 0 : PHMAX * ease.inOut(clamp((t - T0(13) - 1.6) / 2.0));

  // sand (S16)
  const sT = groundTexture(14, '#d6bf93'); sT.repeat.set(30, 30);
  const sand = new THREE.Mesh(new THREE.BoxGeometry(150, 10, 150), new THREE.MeshStandardMaterial({ map: sT, roughness: 1 })); sand.receiveShadow = true; scene.add(sand); sand.visible = false;
  const diggers = []; for (let k = 0; k < 7; k++) { const v = villager(kit, city, 0xcdb994, k * 1.7, { shawl: 0xe8e2d2 }); v.visible = false; const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 12), kit.mat(0xe9dcb8)); hat.position.y = 1.85; v.userData.body.add(hat); diggers.push(v); }
  const digBaskets = []; for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.35, 10), kit.mat(0xb8955a)); b.visible = false; city.add(b); digBaskets.push(b); }

  // ---------------- naive phase props (S1-S2) ----------------
  const naive = new THREE.Group(); city.add(naive);
  const puddles = []; const rP = rng(55);
  const pudM = new THREE.MeshStandardMaterial({ color: 0x6b4f34, roughness: 0.15, metalness: 0.1 });
  for (let k = 0; k < 90; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14), pudM); m.rotation.x = -Math.PI / 2; const s = 0.8 + rP() * 2.2; m.scale.set(s, s * (0.5 + rP() * 0.6), 1); const near = k < 45; m.position.set(near ? -32 + rP() * 44 : -60 + rP() * 120, 0.04 + k * 0.0004, near ? 34 + rP() * 9 : -60 + rP() * 120); naive.add(m); puddles.push(m); }
  const trash = []; for (let k = 0; k < 60; k++) { const m = kit.box(naive, [0.3 + rP() * 0.4, 0.2, 0.3 + rP() * 0.3], [0x6b5a3a, 0x8a7a50, 0x4a3a28][k % 3], [-60 + rP() * 120, 0, -60 + rP() * 120]); m.rotation.y = rP() * 3; trash.push(m); }
  const flies = inst(naive, new THREE.SphereGeometry(0.07, 5, 4), kit.mat(0x111111), 120, false);
  const flyC = []; for (let k = 0; k < 120; k++) { const p = puddles[k % puddles.length].position; flyC.push({ x: p.x, z: p.z, r: 0.4 + rP() * 0.9, s: 3 + rP() * 5, ph: rP() * 6, h: 0.6 + rP() * 1.2 }); }
  const stinkM = new THREE.MeshBasicMaterial({ color: 0x8fbf2a, transparent: true, opacity: 0.85 });
  const stinks = []; for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.09, 5, 12, Math.PI), stinkM); const p = puddles[k * 2 % puddles.length].position; m.userData = { x: p.x, z: p.z, ph: rP() * 3 }; naive.add(m); stinks.push(m); }
  // slop thrower hut on the future street x=-39
  const SH = { x: -39, z: 32 };
  const slopHut = new THREE.Group(); slopHut.position.set(SH.x, 0, SH.z); slopHut.rotation.y = 0.4; naive.add(slopHut);
  kit.box(slopHut, [5, 2.8, 4.4], 0xb89a70, [0, 0, 0], { material: houseMat });
  kit.box(slopHut, [5.4, 0.25, 4.8], 0, [0, 2.8, 0], { material: roofMat });
  kit.box(slopHut, [0.05, 1.8, 1.0], 0, [2.52, 0, 0.6], { material: darkMat });
  const thrower = villager(kit, slopHut, 0xe2d4b6, 0.7); thrower.position.set(3.0, 0, 0.6);
  const slopPot = pot(kit, slopHut, 1.1);
  const slop = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0x5e4a2c, { roughness: 0.3 })); naive.add(slop);
  const slopPud = new THREE.Mesh(new THREE.CircleGeometry(1, 16), pudM); slopPud.rotation.x = -Math.PI / 2; naive.add(slopPud);
  const naiveWalk = []; for (let k = 0; k < 14; k++) { const v = villager(kit, naive, [0xe9dfc8, 0xd9b26a, 0xc9704a, 0xf2ece0][k % 4], k * 1.3, { bun: k % 2 === 0 }); naiveWalk.push({ v, x: -26 + rP() * 40, z: 33 + rP() * 5, a: rP() * 6, sp: 0.6 + rP() * 0.6 }); }

  // ---------------- hook set: riverbank huts, porters, boats ----------------
  const hook = new THREE.Group(); scene.add(hook);
  const rH = rng(77);
  const hookHuts = [];
  for (let z = -10; z < 135; z += 4.2 + rH() * 2) {
    const g = new THREE.Group(); g.position.set(-84.5 - rH() * 3, 0, z); g.rotation.y = (rH() - 0.5) * 1.2; hook.add(g);
    const w = 3 + rH() * 2, d = 2.6 + rH() * 1.6, h = 2.2 + rH() * 1.2;
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: houseMat });
    kit.box(g, [w + 0.4, 0.22, d + 0.4], 0, [0, h, 0], { material: roofMat });
    kit.box(g, [0.05, 1.6, 0.8], 0, [-w / 2 - 0.01, 0, 0], { material: darkMat });
    if (rH() < 0.6) { const p = pot(kit, g, 1.0); p.position.set(-w / 2 - 0.6, 0, d / 2 - 0.3); }
    hookHuts.push(g);
  }
  for (let z = -10; z < 135; z += 1.3 + rH() * 1.2) { const k = rH(); if (k < 0.4) { const p = pot(kit, hook, 1 + rH() * 0.5); p.position.set(-94 + rH() * 5, 0, z); } else if (k < 0.7) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.5, 10), kit.mat(0xb8955a)); b.position.set(-94 + rH() * 5, 0.25, z); b.castShadow = true; hook.add(b); } else { const m = kit.box(hook, [1.6, 0.05, 1.0], [0xc9a46a, 0xa8703e, 0xd8c08a][Math.floor(rH() * 3)], [-92.5 + rH() * 3, 0, z]); m.rotation.y = rH() * 3; } }
  { const sl = []; for (let k = 0; k < 500; k++) sl.push({ p: [-96 + rH() * 9, 0.04, -20 + rH() * 160], s: [0.2 + rH() * 0.4, 0.12, 0.2 + rH() * 0.4], ry: rH() * 3, c: [0x7d6a52, 0xe6d6b8, 0x5a4a3a, 0xb09a78][k % 4] }); instBoxes(hook, kit.mat(0xffffff), sl, false); }
  const reeds = []; for (let z = -10; z < 135; z += 1.6) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.6 + rH(), 5), kit.mat(rH() < 0.5 ? 0x8fa04f : 0xa8a45c)); m.position.set(-93.5 - rH() * 1.5, 0.3, z + rH()); m.rotation.z = (rH() - 0.5) * 0.3; hook.add(m); reeds.push(m); }
  const porters = []; for (let k = 0; k < 40; k++) { const v = villager(kit, hook, [0xe9dfc8, 0xd9b26a, 0xc9704a, 0xf2ece0, 0x8fb3c9][k % 5], k * 0.9, { bun: k % 3 === 0 }); const p = pot(kit, v.userData.body, 0.9); p.position.y = 1.84; porters.push({ v, z0: rH() * 160 - 20, x: [-91.8, -90.6, -89.3, -95.2][k % 4], dir: k % 2 ? 1 : -1, sp: 1.2 + rH() * 0.6 }); }
  const boats = []; for (let k = 0; k < 7; k++) { const b = reedBoat(kit, scene, [0xe9e0cc, 0xd9b26a, 0xc9704a][k % 3], k); b.position.set(-104 - rH() * 22, -0.45, rH() * 140 - 10); b.rotation.y = k % 2 ? Math.PI : 0; boats.push({ b, z0: b.position.z, dir: k % 2 ? 1 : -1 }); }
  const bankCarts = []; for (let k = 0; k < 2; k++) { const c = oxCart(kit, hook); c.rotation.y = Math.PI / 2; bankCarts.push(c); }

  // ---------------- brick workshop (S4-S5) ----------------
  const WS = { x: 110, z: 30 };
  const ws = new THREE.Group(); ws.position.set(WS.x, 0, WS.z); scene.add(ws);
  const kiln = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mudBrickMat); kiln.position.set(-6, 0, -5); kiln.castShadow = true; ws.add(kiln);
  const kilnMouth = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8a2b })); kilnMouth.position.set(-6, 0.02, -1.95); ws.add(kilnMouth);
  const smoke = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0xd8d2c8, { transparent: true, opacity: 0.6 })); ws.add(m); smoke.push(m); }
  const table = kit.box(ws, [3, 0.9, 1.4], 0x7a5434, [0, 0, 0]);
  const mould = new THREE.Group(); ws.add(mould);
  for (const [w, d, x, z] of [[1.3, 0.08, 0, -0.36], [1.3, 0.08, 0, 0.36], [0.08, 0.8, -0.64, 0], [0.08, 0.8, 0.64, 0]]) kit.box(mould, [w, 0.34, d], 0x5a3a22, [x, 0, z]);
  const clay = kit.box(ws, [1.2, 0.3, 0.64], 0x9a6a4a, [0, 0.9, 0]);
  const moulder = villager(kit, ws, 0xd9b26a, 0.4); moulder.position.set(0, 0, 1.3); moulder.rotation.y = Math.PI / 2;
  const fireman = villager(kit, ws, 0xe9dfc8, 2.4); fireman.position.set(-4.4, 0, -1.2); fireman.rotation.y = 2.4;
  // drying rows of green bricks
  const dryList = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) dryList.push({ p: [2.6 + c * 0.7, 0.08, -1.5 - r * 0.8], s: [0.56, 0.14, 0.28], c: r < 2 ? 0xb87a58 : 0x9a8a6a });
  instBoxes(ws, kit.mat(0xffffff), dryList);
  // hero brick 4:2:1 with dimension bars
  const heroBrick = new THREE.Group(); heroBrick.position.set(0, 2.6, 0); ws.add(heroBrick);
  const hb = kit.box(heroBrick, [2.4, 0.6, 1.2], 0xb4643a, [0, -0.3, 0]);
  const tick = (w, h, d, x, y, z, col) => kit.box(heroBrick, [w, h, d], col, [x, y, z], { center: true });
  const barA = tick(2.4, 0.06, 0.06, 0, 0.4, 0.75, 0xfff1c0), barB = tick(0.06, 0.06, 1.2, 1.45, 0.4, 0, 0xfff1c0), barC = tick(0.06, 0.6, 0.06, 1.45, 0, 0.75, 0xfff1c0);
  // brick stack + wall + ring being built (S5)
  const stackList = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) stackList.push({ p: [-1.5 + (j % 2) * 0.6, 0.07 + i * 0.15, 4 + (j > 1 ? 0.3 : 0)], s: [0.56, 0.14, 0.28], c: 0xb4643a });
  instBoxes(ws, kit.mat(0xffffff), stackList);
  const WALLN = 12 * 14, wallBr = inst(ws, new THREE.BoxGeometry(0.56, 0.14, 0.28), kit.mat(0xb8683e), WALLN);
  const RINGN = 6 * 14, ringBr = inst(ws, new THREE.BoxGeometry(0.42, 0.14, 0.26), kit.mat(0xa85e38), RINGN);
  const drainBrN = 24, drainBr = inst(ws, new THREE.BoxGeometry(0.56, 0.14, 0.28), kit.mat(0x9e5a36), drainBrN);
  const SRC = V3(-1.2, 1.0, 4.2);
  function flyBrick(im, i, target, ry, t0, t) {
    const k = clamp((t - t0) / 0.5), e = ease.inOut(k);
    if (k <= 0) { OD.scale.set(0.0001, 0.0001, 0.0001); OD.position.copy(SRC); OD.updateMatrix(); im.setMatrixAt(i, OD.matrix); return; }
    OD.position.lerpVectors(SRC, target, e); OD.position.y += Math.sin(e * Math.PI) * 2.2;
    OD.rotation.set((1 - e) * 4, ry + (1 - e) * 3, 0); OD.scale.set(1, 1, 1); OD.updateMatrix(); im.setMatrixAt(i, OD.matrix);
  }
  function setWorkshop(t) {
    const show = t >= T0(4) - 0.1 && t < T0(6); ws.visible = show; if (!show) return;
    // moulding cycle
    const cyc = ((t - T0(4)) % 1.4) / 1.4;
    mould.position.set(0, 0.9 + (cyc > 0.55 ? (cyc - 0.55) * 2.5 : 0), 0);
    clay.scale.y = cyc < 0.5 ? 0.3 + cyc : 1; clay.position.y = 0.9;
    moulder.userData.arms.forEach((a, i) => (a.rotation.z = 1.1 + Math.sin(t * 9 + i) * 0.35));
    moulder.userData.body.rotation.z = -0.25;
    fireman.userData.arms.forEach((a, i) => (a.rotation.z = 0.9 + Math.sin(t * 5 + i * 2) * 0.5));
    kilnMouth.material.color.setHSL(0.07, 1, 0.5 + 0.1 * Math.sin(t * 13));
    smoke.forEach((m, k) => { const f = ((t * 0.35 + k / smoke.length) % 1); m.position.set(-6 + Math.sin(k * 2.1 + t) * 0.6 * f, 3 + f * 9, -5 + f * 2); m.scale.setScalar(0.6 + f * 1.8); m.material.opacity = 0.6 * (1 - f); });
    // hero brick rises and turns during S4
    const hk = prog(t, T0(4) + 0.5, 0.6, ease.back);
    heroBrick.scale.setScalar(Math.max(0.001, hk)); heroBrick.visible = t < T0(5) + 0.4;
    heroBrick.rotation.y = 0.6 + (t - T0(4)) * 0.5;
    const bk = clamp((t - (wordT(/^one$/i, T0(4) + 1.2, T0(4) + 2.2))) / 1.2);
    barC.scale.set(1, Math.max(0.001, clamp(bk * 3)), 1); barB.scale.set(1, 1, Math.max(0.001, clamp(bk * 3 - 1))); barA.scale.set(Math.max(0.001, clamp(bk * 3 - 2)), 1, 1);
    // S5: bricks fly to the wall, a well ring and a drain
    const b0 = T0(5) - 0.1, span = D(5) * 0.8;
    let i = 0;
    for (let c = 0; c < 14; c++) for (let j = 0; j < 12; j++) {
      const tg = V3(3 + j * 0.58 + (c % 2) * 0.29, 0.07 + c * 0.15, 2.5); flyBrick(wallBr, i, tg, 0, b0 + (i / WALLN) * span, t); i++;
    }
    i = 0;
    for (let c = 0; c < 6; c++) for (let j = 0; j < 14; j++) {
      const a = (j + (c % 2) * 0.5) / 14 * Math.PI * 2; const tg = V3(-5 + Math.cos(a) * 0.95, 0.07 + c * 0.15, 4.5 + Math.sin(a) * 0.95);
      flyBrick(ringBr, i, tg, -a + Math.PI / 2, b0 + 0.2 + (i / RINGN) * span, t); i++;
    }
    for (let j = 0; j < drainBrN; j++) { const s = j % 2 ? 1 : -1, q = Math.floor(j / 2); flyBrick(drainBr, j, V3(1.5 + q * 0.58, 0.07, 6.4 + s * 0.4), 0, b0 + 0.3 + (j / drainBrN) * span, t); }
    wallBr.instanceMatrix.needsUpdate = ringBr.instanceMatrix.needsUpdate = drainBr.instanceMatrix.needsUpdate = true;
  }

  // ---------------- townspeople + carts on the grid ----------------
  const walkers = []; const rWk = rng(91);
  for (let k = 0; k < 46; k++) {
    const v = villager(kit, city, [0xe9dfc8, 0xd9b26a, 0xc9704a, 0xf2ece0, 0x8fb3c9, 0xb9566a][k % 6], k * 0.77, { bun: k % 3 === 0 });
    if (k % 4 === 0) { const p = pot(kit, v.userData.body, 0.85); p.position.y = 1.84; }
    const axis = k % 2 ? 'x' : 'z', s = STR[Math.floor(rWk() * 6)], lane = (rWk() < 0.5 ? -1.2 : 0.3);
    walkers.push({ v, axis, s: s + lane, q0: -60 + rWk() * 120, dir: rWk() < 0.5 ? 1 : -1, sp: 1.1 + rWk() * 0.5 });
  }
  const carts = []; for (let k = 0; k < 6; k++) { const c = oxCart(kit, city); carts.push({ c, axis: k % 2 ? 'x' : 'z', s: STR[[1, 2, 3, 4, 2, 3][k]] - 1.0, q0: -50 + k * 19, dir: k % 3 ? 1 : -1 }); }
  // water carriers (S6) on street z=-13 heading west
  const carriers = []; for (let k = 0; k < 10; k++) { const v = villager(kit, city, [0xe9dfc8, 0xd9b26a, 0xc9704a, 0xf2ece0, 0x8fb3c9][k % 5], k * 1.1, { bun: k % 2 === 0 }); const p = pot(kit, v.userData.body, 1.0); p.position.y = 1.84; v.rotation.y = Math.PI; carriers.push({ v, x0: 10 - k * 3.1, lane: -14.2 + (k % 2) * 1.0 }); }
  // hatch cleaner (S10, S12)
  const cleaner = villager(kit, city, 0xc9a26a, 5.5, { shawl: 0xb07a4a }); cleaner.position.set(DRX - 1.1, 0, GH[4]); cleaner.rotation.y = 0;
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.45, 10), kit.mat(0xb8955a)); basket.position.set(DRX - 1.3, 0.22, GH[4] - 1.0); city.add(basket);
  const scoop = new THREE.Group(); city.add(scoop);
  kit.box(scoop, [0.05, 1.7, 0.05], 0x6a4428, [0, 0, 0]);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.14, 10), kit.mat(0x7a5434)); cup.position.y = 0; scoop.add(cup);
  const sludge = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0x3e3020, { roughness: 0.3 })); city.add(sludge);
  const sludgePile = new THREE.Mesh(new THREE.SphereGeometry(0.33, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x3e3020, { roughness: 0.3 })); sludgePile.position.set(basket.position.x, 0.42, basket.position.z); city.add(sludgePile);

  const visitors = []; for (let k = 0; k < 6; k++) visitors.push(villager(kit, bathG, [0xe9dfc8, 0xd9b26a, 0xc9704a, 0xf2ece0, 0x8fb3c9, 0xb9566a][k], k * 1.3, { bun: k % 2 === 0 }));
  const tankLoop = f => { const P = 2 * (8.6 + 14.6), q = ((f % 1) + 1) % 1 * P; const hw = 4.3, hl = 7.3;
    if (q < 8.6) return [-hw + q, hl, 0]; if (q < 8.6 + 14.6) return [hw, hl - (q - 8.6), Math.PI / 2]; if (q < 17.2 + 14.6) return [hw - (q - 23.2), -hl, Math.PI]; return [-hw, -hl + (q - 31.8), -Math.PI / 2]; };
  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const pebble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), kit.mat(0xffd34a, { emissive: 0x8a5a00, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.3 })); scene.add(pebble); pebble.visible = false;
  const GUS_G = 0.8, GUS_F = 1.0;
  // final perch: top of the bath enclosure's south-west wall segment
  const GPL = V3(BATH.x - 6.0, EH + 0.02, BATH.z - 9.5);
  const finA = t => lerp(-0.8, -0.3, clamp((t - T0(18)) / (END - T0(18))));
  const finTC = t => { const a = finA(t); return V3(Math.sin(a), 0, -Math.cos(a)); };
  const finYaw = t => { const tc = finTC(t), f = V3(tc.z, 0, -tc.x).multiplyScalar(0.75).addScaledVector(tc, 0.66).normalize(); return Math.atan2(-f.z, f.x); };

  // ---------------- labels ----------------
  const L = (txt, opt) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opt); s.visible = false; return s; };
  const lab = {
    pop: L('40,000 PEOPLE'), yuck: L('YUCK!', { color: '#e6f0a0' }), grid: L('STREET GRID', { color: '#ffe9a8' }), ratio: L('1 : 2 : 4', { color: '#ffe9c8' }),
    fits: L('SAME MOULD', { color: '#ffe9c8' }), day: L('EVERY DAY'), wedge: L('WEDGE BRICKS'), bath: L('BATHING ROOM'), toilet: L('TOILET', { color: '#ffe9a8' }),
    drain: L('COVERED DRAIN'), hatch: L('CLEANING HATCH', { color: '#ffe9a8' }), ahead: L('AHEAD OF ITS TIME', { color: '#ffe9a8' }),
    flood: L('FLOOD!', { color: '#ffd0c8' }), plat: L('MUD-BRICK PLATFORM', { color: '#ffe9c8' }), dims: L('12 × 7 M'), deep: L('2.4 M DEEP', { color: '#bfe6ff' }),
    tar: L('SEALED WITH TAR'), gb: L('THE "GREAT BATH"', { color: '#fff4dc' }), why: L('PURPOSE? STILL DEBATED', { color: '#ffe9a8' }),
    y20: L('1920s: FOUND AGAIN', { color: '#ffe9a8' }), title: L('MOHENJO-DARO', { color: '#fff4dc' }), sub: L('Indus Valley · c. 2500 BCE'),
  };
  const cntVals = []; for (let v = 0; v <= 700; v += 50) cntVals.push(v);
  const cnt = cntVals.map(v => L(v === 700 ? '700+ WELLS' : String(v), { color: '#bfe6ff' }));
  const bub = { mine: kit.bubble(scene, 'MINE!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1), hmm: kit.bubble(scene, 'Hmm...', [0, 0, 0], 1) };
  Object.values(bub).forEach(b => (b.visible = false));
  const hudList = [];
  const Hd = (s, a, b, ox, oy, frac = 0.075) => hudList.push([s, a, b, ox, oy, frac]);

  // key times
  const popT = wordT(/^40/, 0, 1.5), yuckT = T0(2) + 0.9, gridT = wordT(/grid/i, T0(3), T0(3) + 2.2);
  const ratioT = wordT(/ratio/i, T0(4), T0(4) + 2.1), mouldT = wordT(/mold|mould/i, T0(5) - 0.3, T0(5) + 0.2);
  const dayT = wordT(/day/i, T0(6), T0(6) + 2.6), w700T = wordT(/^700/, T0(7), T0(7) + 0.8), wedgeT = wordT(/wedge/i, T0(7), T0(7) + 2.3);
  const roomT = wordT(/room/i, T0(8), T0(8) + 2.6), toiletT = wordT(/toilet/i, T0(8), T0(8) + 3.9);
  const coveredT = wordT(/covered/i, T0(9), T0(9) + 3.1), hatchT = wordT(/hatch/i, T0(10), T0(10) + 1.5), goodT = wordT(/good/i, T0(11), T0(11) + 2.8);
  const pebT = wordT(/pebble/i, T0(12), T0(12) + 1.4), floodT = wordT(/floods/i, T0(13), T0(13) + 1.5), platT = wordT(/platforms/i, T0(13), T0(13) + 4.0);
  const t12 = wordT(/^12/, T0(14), T0(14) + 2.5), t24 = wordT(/^2$|^2\.4|^two/i, T0(14) + 3, T0(14) + 3.7), tarT = wordT(/tar/i, T0(15), T0(15) + 0.7);
  const debT = wordT(/debated/i, T0(15), T0(15) + 3.4), y20T = wordT(/1920/, T0(16), T0(16) + 3.3), titleT = T0(17) + 0.4;
  Hd(lab.pop, popT, T0(1), 0, 1.15, 0.085);
  Hd(lab.yuck, yuckT, T0(3), 0, 1.15, 0.09);
  Hd(lab.grid, gridT, T0(4), 0, 1.2);
  Hd(lab.ratio, ratioT, T0(5), 0, 1.2, 0.095);
  Hd(lab.fits, mouldT + 0.1, T0(6), 0, 1.2);
  Hd(lab.day, dayT - 0.4, T0(7), 0, 1.15);
  Hd(lab.wedge, wedgeT, T0(7) + D(7) * 0.5, 0, 1.2);
  Hd(lab.bath, roomT, T0(9), 0, 1.25);
  Hd(lab.toilet, toiletT, T0(9), 0, 0.88);
  Hd(lab.drain, coveredT, T0(10), 0, 1.2);
  Hd(lab.hatch, hatchT, T0(11), 0, 1.2);
  Hd(lab.ahead, goodT - 1.2, T0(12), 0, 1.2);
  Hd(lab.flood, floodT, T0(14), 0, 1.25);
  Hd(lab.plat, platT - 0.5, T0(14), 0, 0.92);
  Hd(lab.dims, t12, T0(15), 0, 1.25);
  Hd(lab.deep, t24, T0(15), 0, 0.92);
  Hd(lab.gb, T0(15) + 0.15, T0(16), 0, 1.25);
  Hd(lab.why, debT - 0.5, T0(16), 0, 0.92, 0.065);
  Hd(lab.y20, y20T - 0.1, T0(17), 0, 1.2);
  Hd(lab.title, titleT, END + 1, 0, 1.25, 0.1);
  Hd(lab.sub, titleT + 0.5, T0(18), 0, 0.98, 0.055);

  // ---------------- per-frame world update ----------------
  on(t => {
    const ph = PH(t); city.position.y = ph;
    platPieces.forEach(m => { m.position.y = ph - PTH / 2; m.visible = ph > 0.01; });
    // flood water
    let fy = -1;
    if (t >= T0(13) && t < T0(14)) fy = lerp(-0.6, 1.4, ease.out(clamp((t - T0(13) - 0.2) / 1.6))) + lerp(0, 1.0, clamp((t - T0(13) - 1.8) / 2.5));
    flood.position.y = fy; flood.visible = fy > -0.5; fT.offset.set(t * 0.25, t * 0.08);
    wT.offset.set(t * 0.02, -t * (t < T0(1) ? 0.35 : 0.12));
    river.position.y = -0.45 + 0.06 * Math.sin(t * 2.4);
    // houses / streets / naive props
    setHouses(t);
    const gk = clamp((t - T0(3) - 0.1) / 1.6);
    streets.forEach((o, i) => setStreet(o, ease.out(clamp(gk * 1.4 - (i % 6) * 0.06)), 6));
    gridLines.forEach((o, i) => { const k = ease.out(clamp(gk * 1.8 - (i % 6) * 0.08)); setStreet(o, k, 0.35); o.m.position.y = 0.12; o.m.visible = k > 0.001 && t < T0(4); lineMat.opacity = 0.95 * (1 - clamp((t - T0(3) - 2.4) / 1.2)); });
    const gridOn = t >= T0(3) + 0.8;
    conduits.visible = hatchesI.visible = hero.visible = t >= T0(3) + 1.0;
    naive.visible = t < T0(3) + 1.4;
    const nf = 1 - clamp((t - T0(3)) / 1.2);
    puddles.forEach(m => (m.visible = nf > 0.02));
    trash.forEach(m => (m.visible = nf > 0.02));
    if (naive.visible) {
      for (let k = 0; k < 120; k++) { const f = flyC[k], a = t * f.s + f.ph; OD.position.set(f.x + Math.cos(a) * f.r, f.h + Math.sin(a * 1.7) * 0.3, f.z + Math.sin(a) * f.r); OD.rotation.set(0, 0, 0); OD.scale.setScalar(nf > 0.02 ? 1 : 0.001); OD.updateMatrix(); flies.setMatrixAt(k, OD.matrix); }
      flies.instanceMatrix.needsUpdate = true;
      stinks.forEach(m => { const f = ((t * 0.6 + m.userData.ph) % 1); m.position.set(m.userData.x + Math.sin(t * 3 + m.userData.ph) * 0.3, 0.6 + f * 2.5, m.userData.z); m.rotation.set(0, t, Math.PI / 2); m.scale.setScalar(nf * (0.6 + f)); m.visible = nf > 0.02; });
      // slop throw at S1
      const tk = (t - T0(1) - 1.0) / 1.1;
      thrower.userData.arms.forEach(a => (a.rotation.z = tk < 0 ? 1.0 : tk < 0.35 ? lerp(1.0, 2.6, tk / 0.35) : lerp(2.6, 0.4, clamp((tk - 0.35) / 0.4))));
      thrower.userData.body.rotation.z = tk > 0 && tk < 0.6 ? -0.2 : 0;
      slopPot.position.set(3.55, 1.25, 0.6); slopPot.rotation.z = tk > 0.3 ? -1.9 : 0;
      const sk = clamp((tk - 0.32) / 0.5);
      const sp0 = V3(3.6, 1.5, 0.6).applyEuler(slopHut.rotation).add(slopHut.position), sp1 = V3(9.5, 0.1, 1.4).applyEuler(slopHut.rotation).add(slopHut.position);
      slop.position.lerpVectors(sp0, sp1, sk); slop.position.y += Math.sin(sk * Math.PI) * 2.2; slop.visible = sk > 0 && sk < 1; slop.scale.set(1.3, 0.8, 1);
      const pk = clamp((tk - 0.8) / 0.5); slopPud.position.set(sp1.x, 0.06, sp1.z); slopPud.scale.setScalar(Math.max(0.001, ease.out(pk) * 2.2)); slopPud.visible = pk > 0;
      naiveWalk.forEach(({ v, x, z, a, sp }, k) => { const ang = a + t * 0.25 * (k % 2 ? 1 : -1); v.position.set(x + Math.cos(ang) * 4, Math.abs(Math.sin(t * 6 + k)) * 0.25 * (t > T0(2) ? 1 : 0), z + Math.sin(ang) * 4); v.rotation.y = -ang + (k % 2 ? -Math.PI / 2 : Math.PI / 2); v.userData.walk(t, true, 6 + sp * 3); });
    }
    // hook set
    hook.visible = t < T0(1);
    if (hook.visible) {
      const cz = 128 - 22 * t;
      hookHuts.forEach(g => { const d = cz - g.position.z; const k = ease.back(clamp((40 - d) / 4.5)); g.scale.set(1, Math.max(0.001, k), 1); g.visible = k > 0.001 || d < 0; if (d < 0) g.scale.y = 1; });
      porters.forEach(p => { let z = p.z0 + p.dir * p.sp * t; p.v.position.set(p.x, 0, z); p.v.rotation.y = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2; p.v.userData.walk(t, true, 7); });
      reeds.forEach((m, k) => (m.rotation.z = Math.sin(t * 3 + k) * 0.15));
      bankCarts.forEach((c, k) => { c.position.set(-89.5 + k * 1.5, 0, (k ? 70 : 20) + (k ? -1 : 1) * t * 1.8); c.rotation.y = k ? Math.PI / 2 : -Math.PI / 2; c.userData.roll(t); });
    }
    boats.forEach(({ b, z0, dir }, k) => { b.position.z = z0 + dir * t * 2.2; b.position.y = -0.45 + Math.sin(t * 2 + k) * 0.08; b.rotation.y = (dir > 0 ? -Math.PI / 2 : Math.PI / 2); b.userData.row(t); });
    setWorkshop(t);
    // grid-phase people
    const crowdOn = gridOn && !(t >= T0(16) + D(16) * 0.2 && t < T0(17));
    walkers.forEach(w => { w.v.visible = crowdOn; if (!crowdOn) return; if (t >= T0(18) && w.axis === 'x' && w.s < -60) { w.v.visible = false; return; } let q = w.q0 + w.dir * w.sp * t; q = ((q + 66) % 132 + 132) % 132 - 66; if (w.axis === 'z') { w.v.position.set(w.s, 0, q); w.v.rotation.y = w.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } else { w.v.position.set(q, 0, w.s); w.v.rotation.y = w.dir > 0 ? 0 : Math.PI; } w.v.userData.walk(t, true, 6.5); });
    carts.forEach(o => { o.c.visible = crowdOn; if (!crowdOn) return; let q = o.q0 + o.dir * 1.6 * t; q = ((q + 60) % 120 + 120) % 120 - 60; if (o.axis === 'z') { o.c.position.set(o.s, 0, q); o.c.rotation.y = o.dir > 0 ? -Math.PI / 2 : Math.PI / 2; } else { o.c.position.set(q, 0, o.s); o.c.rotation.y = o.dir > 0 ? 0 : Math.PI; } o.c.userData.roll(t); });
    carriers.forEach((c, k) => { const on6 = t >= T0(6) - 0.2 && t < T0(7); c.v.visible = on6; if (!on6) return; c.v.position.set(c.x0 - 1.7 * (t - T0(6)), 0, c.lane); c.v.userData.walk(t, true, 7); c.v.userData.arms[0].rotation.z = Math.PI; });
    // wells
    const wk = (t - T0(7) - D(7) * 0.45) / (D(7) * 0.5);
    wells.forEach((g, i) => { const k = clamp(wk * 1.3 - (i / wells.length)); g.visible = t >= T0(7) && k > 0; g.scale.setScalar(Math.max(0.001, ease.back(clamp(k * 3)))); });
    setHeroWell(t);
    // hero house cutaway (S8-S9): roof and south wall removed
    const cut = t >= T0(8) && t < T0(10); hRoofM.visible = !cut; hWallS.visible = !cut;
    bather.visible = helper.visible = jar.visible = cut || (t >= T0(10) && t < T0(13));
    const pourK = clamp((t - T0(8) - 0.6) / 0.6);
    jar.position.set(-2.25, 1.95 + pourK * 0.25, 1.6); jar.rotation.set(-pourK * 1.9 * (0.85 + 0.15 * Math.sin(t * 3)), 0, 0); jar.rotation.order = 'YXZ'; jar.rotation.y = -0.5;
    bather.userData.arms.forEach(a => { a.rotation.z = 2.7 * pourK + 0.2; a.rotation.x = 0; });
    helper.userData.walk(t, false); helper.userData.arms.forEach((a, i) => (a.rotation.z = 0.5 + Math.sin(t * 4 + i) * 0.3));
    for (let k = 0; k < dropsN; k++) { const f = ((t * 1.6 + k / dropsN) % 1); const on8 = pourK > 0.5 && t < T0(10); OD.position.set(-2.4 + Math.sin(k * 7.1) * 0.25, 2.1 - f * 2.0, 1.6 + Math.cos(k * 3.3) * 0.25); OD.rotation.set(0, 0, 0); OD.scale.setScalar(on8 ? 1 : 0.001); OD.updateMatrix(); drops.setMatrixAt(k, OD.matrix); }
    drops.instanceMatrix.needsUpdate = true;
    const fk = clamp((t - T0(8) - 1.3) / 2.0) + 0; // floor sheet grows toward west wall
    const fl = Math.max(0.001, ease.out(fk) * 1.3);
    floorFlow.scale.set(fl, 1, 1); floorFlow.position.set(-3.8 - 0 + (1.3 - fl) / 2 + 0.0, 0.21, 1.6); floorFlow.visible = fk > 0 && t < T0(13);
    floorFlow.position.x = -3.8 + 1.3 / 2 - fl / 2 + 0.0;
    const ck = clamp((t - T0(9) - 0.2) / 1.4);
    const cl = Math.max(0.001, ease.out(ck) * 1.4);
    wallFlow.scale.set(cl, 1, 1); wallFlow.position.set(HERO.x - HW / 2 - cl / 2 + 0.05, 0.47, HERO.z + 1.6); wallFlow.visible = ck > 0 && t < T0(13);
    flowT.offset.set(-t * 1.2, 0); dwT.offset.set(0, t * 0.8);
    gapCover.visible = !(t >= T0(9) && t < T0(13));
    drainWater.visible = t >= T0(9) && t < T0(13);
    // cleaner (S10) and Gus gag (S12)
    const cOn = t >= T0(10) - 0.2 && t < T0(13);
    cleaner.visible = basket.visible = scoop.visible = sludgePile.visible = cOn;
    let lift = 0, sc = -1;
    if (t >= T0(10) && t < T0(11)) { lift = clamp((t - T0(10) - 0.2) / 0.5); sc = clamp((t - T0(10) - 0.8) / 1.9); }
    const gT0 = T0(12);
    if (t >= gT0 + 3.4 && t < T0(13)) { lift = clamp((t - gT0 - 3.4) / 0.4); sc = clamp((t - gT0 - 3.7) / 0.9) * 0.45; }
    gHatch.forEach((h, k) => (h.piv.rotation.z = k === 4 ? -lift * 1.9 : 0));
    if (cOn) {
      const HZ = GH[4];
      // scoop path: dip into hatch then up and over to basket
      const s = Math.max(0, sc);
      const dip = s < 0.45 ? Math.sin((s / 0.45) * Math.PI) : 0;
      const sx = lerp(DRX, basket.position.x, clamp((s - 0.45) / 0.35)), sz = lerp(HZ, basket.position.z, clamp((s - 0.45) / 0.35));
      const sy = s < 0.45 ? CH + 0.1 - dip * 0.55 + 0.05 : CH + 0.7 - clamp((s - 0.8) / 0.2) * 0.1;
      cup.position.set(0, 0, 0);
      scoop.position.set(sx, sy, sz); scoop.children[0].position.set(-0.55, 0.65, 0); scoop.children[0].rotation.set(0, 0, 0.65);
      sludge.position.set(sx, sy + 0.12, sz); sludge.visible = sc > 0.3 && sc < 0.95 && t < T0(11);
      cleaner.userData.walk(t, false);
      cleaner.userData.body.rotation.z = -0.35 * (sc > 0 ? 1 : 0.3);
      cleaner.userData.arms.forEach(a => (a.rotation.z = 1.3 + dip * 0.4));
      sludgePile.scale.setScalar(t >= T0(10) + 2.4 ? 1 : 0.6);
    } else sludge.visible = false;
    // Gus
    let gOn = false;
    if (t >= gT0 && t < T0(13)) {
      gOn = true; gus.scale.setScalar(GUS_G);
      const u = t - gT0, gy = CH + 0.12;
      let x = DRX, y = gy, z = GH[0], pitch = 0, flap = false, yaw = -Math.PI / 2;
      if (u < 0.6) { const k = ease.out(u / 0.6); z = GH[0] - 6 * (1 - k); y = gy + 3 * (1 - k); x = DRX - 2 * (1 - k); flap = true; }
      else if (u < 1.3) { pitch = -0.45 * Math.sin(clamp((u - 0.6) / 0.5) * Math.PI); }
      else if (u < 3.7) {
        const hop = Math.min(3, Math.floor((u - 1.3) / 0.8)), f = ((u - 1.3) - hop * 0.8) / 0.8;
        const zA = GH[hop], zB = GH[Math.min(3, hop + 1)];
        if (hop < 3 && f < 0.45) { const k = f / 0.45; z = lerp(zA, zB, ease.inOut(k)); y = gy + Math.sin(k * Math.PI) * 0.8; flap = true; }
        else { z = hop < 3 ? zB : GH[3]; pitch = -0.8 * Math.sin(clamp((f - 0.45) / 0.55) * Math.PI); yaw = -Math.PI / 2 + 0.25 * Math.sin(u * 9); }
      } else {
        z = GH[3]; const k = clamp((u - 4.15) / 0.35); z = lerp(GH[3], GH[4] - 0.7, ease.out(k)); y = gy + Math.sin(k * Math.PI) * 0.6; flap = k > 0 && k < 1;
        pitch = k >= 1 ? 0.15 : 0;
      }
      gus.position.set(x, y, z); gus.rotation.set(0, yaw, pitch); gus.userData.flap(t, flap);
      // pebble: in beak, dropped at hole 0, then pops up in the cleaner's scoop, then back in Gus's beak
      const beak = V3(0.98, 1.1, 0).applyEuler(gus.rotation).multiplyScalar(GUS_G).add(gus.position);
      pebble.visible = true;
      if (u < 0.85) { pebble.position.copy(beak).add(V3(0, ph, 0)); }
      else if (u < 1.2) { const k = (u - 0.85) / 0.35; pebble.position.set(DRX, ph + CH + 0.25 - k * 0.6, GH[0]); pebble.visible = k < 0.6; }
      else if (u < 3.8) pebble.visible = false;
      else if (u < 4.35) { pebble.position.set(scoop.position.x, ph + scoop.position.y + 0.15, scoop.position.z); }
      else pebble.position.copy(beak).add(V3(0, ph, 0));
      gus.position.y += ph;
    }
    if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(GUS_F);
      const k = prog(t, T0(18), 0.8, ease.out);
      const P = GPL.clone(); P.y += ph;
      const u18 = t - T0(18) - 0.8, st = u18 > 0 ? Math.sin(u18 * 4.2) : 0;
      gus.position.set(P.x + lerp(-2.5, 0, k) + st * 0.35, P.y + lerp(2.2, 0, k) + Math.abs(Math.sin(u18 * 8.4)) * 0.12 * (u18 > 0 ? 1 : 0), P.z);
      gus.rotation.set(0, finYaw(t) + st * 0.25, 0);
      gus.userData.flap(t, k < 0.97);
      pebble.visible = false;
    }
    if (!(t >= gT0 && t < T0(13))) pebble.visible = false;
    gus.visible = gOn;
    // tank
    bathG.visible = true; setTank(t); tbT.offset.set(t * 0.12, t * 0.06);
    // sand burial + ruins + diggers (S16)
    const s16 = t >= T0(16) && t < T0(17);
    sand.visible = false;
    if (s16) {
      const u = (t - T0(16)) / D(16);
      const up = ease.inOut(clamp(u / 0.35)), down = ease.inOut(clamp((u - 0.42) / 0.3));
      const top = ph - 0.5 + 3.2 * up - 3.2 * down;
      sand.position.set(0, top - 5, 0); sand.visible = top > ph - 0.2;
    }
    diggers.forEach((v, k) => { const on16 = s16 && t >= T0(16) + D(16) * 0.62; v.visible = on16; digBaskets[k].visible = on16; if (!on16) return;
      const a = k * 0.9; const x = -26 + (k % 4) * 4.5 - 6, z = -26 + 13 + (k > 3 ? 2.8 : -1.5);
      v.position.set(x, 0, z); v.rotation.y = a; v.userData.walk(t, false); v.userData.body.rotation.z = -0.5; v.userData.arms.forEach((ar, i) => (ar.rotation.z = 1.2 + Math.sin(t * 10 + i + k) * 0.4));
      digBaskets[k].position.set(x + 0.8, 0.17, z + 0.6); });
    visitors.forEach((v, k) => { const vOn = t >= T0(17); v.visible = vOn; if (!vOn) return; const [x, z, ry] = tankLoop(k / 6 + t * 0.035); v.position.set(x, 0.08, z); v.rotation.y = ry; v.userData.walk(t, true, 6); });
    // golden hour
    setGolden(clamp(prog(t, T0(17) - 0.05, 0.9)));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera), (t, cam) => {
    hudList.forEach(([s, a, b, ox, oy, frac]) => { if (t < a || t >= b) { s.visible = false; return; } screenPlace(s, cam, ox, oy, frac, pop(t, a)); });
    cnt.forEach(c => (c.visible = false));
    const ck = (t - (T0(7) + D(7) * 0.45)) / (D(7) * 0.45);
    if (t >= T0(7) + D(7) * 0.45 && t < T0(8)) { const i = Math.min(cnt.length - 1, Math.floor(clamp(ck) * (cnt.length - 1))); screenPlace(cnt[i], cam, 0, 1.2, i === cnt.length - 1 ? 0.085 : 0.095, 1); }
    bub.mine.visible = bub.next.visible = bub.hmm.visible = false;
    const gT0 = T0(12);
    if (t >= gT0 + 1.5 && t < gT0 + 3.4) screenPlace(bub.hmm, cam, -0.25, 0.95, 0.1, pop(t, gT0 + 1.5));
    if (t >= gT0 + 4.35 && t < T0(13)) screenPlace(bub.mine, cam, 0.05, 1.0, 0.12, pop(t, gT0 + 4.35));
    if (t >= T0(18) + 0.9) screenPlace(bub.next, cam, 0.28, -0.5, 0.1, pop(t, T0(18) + 0.9));
  });
  const ph = t => PH(t);

  // S0 hook: fast low run along the riverbank
  dir.follow(0, (t, u) => {
    const cz = 128 - 22 * t;
    return { pos: [-93.6 + Math.sin(t * 1.3) * 0.5, 1.75 + Math.sin(t * 2.6) * 0.2, cz], look: [-90.8 + Math.sin(t * 1.9) * 1.2, 1.0, cz - 10] };
  });
  // S1 naive town: the slop throw
  dir.follow(T0(1), (t, u) => {
    const k = ease.cruise(u), a = lerp(1.45, 2.25, k), r = lerp(9, 6.8, k);
    const c = V3(SH.x + 5.3, 0, SH.z - 1.6);
    return { pos: [c.x + Math.sin(a) * r, lerp(4.6, 3.2, k), c.z + Math.cos(a) * r], look: [c.x, 1.3, c.z] };
  });
  // S2 low weave through the muddy maze
  dir.follow(T0(2), (t, u) => {
    const k = ease.linear(u), x = lerp(-28, 2, k), z = 40 + Math.sin(k * 5) * 3;
    return { pos: [x, 2.4 + Math.sin(t * 3) * 0.2, z + 7], look: [x + 6, 0.8, z - 2] };
  });
  // S3 grid draws (top-down)
  dir.follow(T0(3), (t, u) => {
    const k = ease.cruise(u), a = lerp(0.35, -0.25, k);
    return { pos: [Math.sin(a) * 40, lerp(118, 82, k), Math.cos(a) * 40 + 20], look: [0, 0, 6] };
  });
  // S4-S5 brick workshop
  dir.follow(T0(4), (t, u) => {
    const P = V3(WS.x, 0, WS.z);
    if (t < T0(5)) { const k = ease.cruise((t - T0(4)) / D(4)), a = lerp(-0.5, 0.35, k), r = lerp(6.6, 5.4, k); return { pos: [P.x + Math.sin(a) * r, lerp(3.4, 3.0, k), P.z + Math.cos(a) * r], look: [P.x, 2.0, P.z] }; }
    const k = ease.cruise((t - T0(5)) / (T0(6) - T0(5))), a = lerp(0.55, 1.35, k), r = lerp(8.2, 6.6, k); const c = V3(P.x + 1.5, 0, P.z + 3.5);
    return { pos: [c.x + Math.sin(a) * r, lerp(3.6, 2.8, k), c.z + Math.cos(a) * r], look: [c.x, 1.1, c.z] };
  });
  // S6 water carriers walking west
  dir.follow(T0(6), (t, u) => { const x = 10 - 1.7 * (t - T0(6)); return { pos: [x - 6.5 - 1.2 * u, 1.9, -11.0], look: [x - 1.5, 1.3, -14.0] }; });
  // S7 hero well, then rise to see wells everywhere
  dir.follow(T0(7), (t, u) => {
    const P = V3(HWELL.x, 0, HWELL.z), a = lerp(0.2, 1.6, ease.linear(u));
    const rise = ease.inOut(clamp((u - 0.42) / 0.58));
    const r = lerp(5.2, 70, ease.in(rise) * 0.6 + rise * 0.4), y = lerp(2.8, 62, ease.out(rise));
    const look = V3(lerp(P.x, 0, rise), lerp(1.4, 0, rise), lerp(P.z, 10, rise));
    return { pos: [look.x + Math.sin(a) * r, y, look.z + Math.cos(a) * r], look: look.toArray() };
  });
  // S8 bathroom cutaway
  dir.follow(T0(8), (t, u) => {
    const k = ease.cruise(u), P = V3(HERO.x - 2.6, ph(t), HERO.z + 0.8), a = lerp(-0.35, 0.15, k), r = lerp(8.5, 6.8, k);
    return { pos: [P.x + Math.sin(a) * r, P.y + lerp(6.5, 5.2, k), P.z + Math.cos(a) * r], look: [P.x - 0.4, P.y + 0.9, P.z - 0.6] };
  });
  // S9 follow the water: floor -> chute -> open drain
  dir.follow(T0(9), (t, u) => {
    const k = ease.cruise(u);
    const zc = lerp(HERO.z + 1.6, HERO.z - 5.5, ease.inOut(clamp((u - 0.35) / 0.65)));
    const lx = lerp(HERO.x - 4.2, DRX, ease.inOut(clamp(u / 0.45)));
    return { pos: [lx - lerp(3.5, 3.0, k), ph(t) + lerp(4.2, 2.4, k), zc + lerp(5.5, 4.2, k)], look: [lx, ph(t) + 0.3, zc - 0.5] };
  });
  // S10 hatch cleaner
  dir.follow(T0(10), (t, u) => {
    const k = ease.cruise(u), P = V3(DRX - 0.4, 0, GH[4] - 0.4), a = lerp(-1.1, -0.2, k), r = lerp(4.8, 3.8, k);
    return { pos: [P.x + Math.sin(a) * r, lerp(2.4, 1.9, k), P.z + Math.cos(a) * r], look: [P.x, 0.8, P.z] };
  });
  // S11 race low along the drain street
  dir.follow(T0(11), (t, u) => { const k = ease.linear(u), z = lerp(64, -8, k); return { pos: [DRX - 1.6, 1.25, z], look: [DRX + 0.4, 0.6, z - 9] }; });
  // S12 Gus gag: camera alongside
  dir.follow(T0(12), (t, u) => {
    const gz = gus.visible ? gus.position.z : GH[0];
    const zc = lerp(GH[0] - 0.5, GH[4] - 1.5, ease.inOut(clamp((t - T0(12) - 0.6) / 3.9)));
    return { pos: [DRX - 4.2, 1.7, zc + 1.6], look: [DRX - 0.2, 0.75, zc] };
  });
  // S13 flood and platform
  dir.follow(T0(13), (t, u) => { const k = ease.linear(u); return { pos: [lerp(-92, -84, k), lerp(5, 11, k), lerp(64, 8, k)], look: [-66, lerp(2.0, 5.0, k), lerp(46, -8, k)] }; });
  // S14-S15 tank orbit
  dir.follow(T0(14), (t, u) => {
    const k = ease.linear(u), P = V3(BATH.x, ph(t) - 0.8, BATH.z), a = lerp(0.55, 1.9, k), r = lerp(15, 11.5, ease.inOut(k));
    return { pos: [P.x + Math.sin(a) * r, P.y + lerp(10, 7.5, k), P.z + Math.cos(a) * r], look: P.toArray() };
  });
  // S16 sand and diggers
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-0.6, 0.1, k); const c = V3(-30, ph(t), -12); return { pos: [c.x + Math.sin(a) * lerp(34, 17, k), c.y + lerp(24, 9, k), c.z + Math.cos(a) * lerp(34, 17, k)], look: [c.x, c.y + 0.5, c.z] }; });
  // S17 golden reveal orbit
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(-0.25, 0.45, k), r = lerp(135, 112, k); return { pos: [Math.sin(a) * r, PHMAX + lerp(62, 50, k), Math.cos(a) * r], look: [0, PHMAX, -8] }; });
  // S18 Gus on the bath enclosure wall: camera pushes in alongside
  dir.follow(T0(18), (t, u) => {
    const k = ease.linear(u), G = GPL.clone(); G.y += ph(t) + 0.7 * GUS_F;
    const d = lerp(8.0, 7.6, k), tc = finTC(t);
    const p = G.clone().addScaledVector(tc, d); p.y += 0.41 * d;
    const l = G.clone().addScaledVector(tc, -0.63 * d); l.y += 0.16 * d;
    return { pos: p.toArray(), look: l.toArray() };
  });

  const punchT = [popT + 0.3, ratioT, w700T, toiletT, coveredT, platT, t12, t24, y20T].filter(x => x != null);
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hudList.forEach(([s, a]) => a < END && sfx.push({ t: a, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.9, type: 'thud' }, { t: T0(12) + 1.0, type: 'ding' }, { t: T0(12) + 4.35, type: 'ding' }, { t: T0(13) + 2.0, type: 'thud' }, { t: T0(18) + 0.9, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

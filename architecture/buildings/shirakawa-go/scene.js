// Shirakawa-go gassho farmhouse — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the valley and its river run north-south (z axis, north = -z). Hero house at the origin, ridge along z,
// so its gable ends face north and south. Walls W x L, eaves at EY; each roof slope is a pivot group whose local +y is
// the outward normal and whose local x runs along the slope (east slope: +x toward the eave). Hook lane at z = LZ (south).
import { instBoxes, withFollow, hudPlace, aimAt, villager, sit, particleCloud, puffs, thatchTexture, plankTexture, strawHat, triGeo, shojiTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;   // logs Gus's projected box in the final shot (stills only)
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const D2R = Math.PI / 180;

  // ---------------- key word times ----------------
  const wValley = wAt(/valley/i, 0, 1.0), wSnow0 = wAt(/snow/i, 0, 3.4);
  const wBuild = wAt(/build/i, 1, 0.5), wLow = wAt(/low/i, 1, 2.8);
  const wSnow2 = wAt(/snow/i, 2, 0.9), wTwo = wAt(/^two|^2/i, 2, 1.8), wSags = wAt(/sags/i, 2, 3.2), wLeaks = wAt(/leaks/i, 2, 3.8);
  const wTwist = wAt(/twist/i, 3, 0.6), wTilt = wAt(/tilt/i, 3, 1.1), w60 = wAt(/60|sixty/i, 3, 2.2), wHands = wAt(/hands/i, 3, 3.0);
  const wSlides = wAt(/slides/i, 4, 0.6), wRain = wAt(/rain/i, 4, 1.8);
  const wPack = wAt(/pack/i, 5, 0.1), wThatch5 = wAt(/thatch/i, 5, 1.2), wWarm5 = wAt(/warm/i, 5, 2.3), wCool = wAt(/cool/i, 5, 3.3);
  const wShoved = wAt(/shoved/i, 6, 1.6), wQuakes = wAt(/earthquake/i, 6, 3.4);
  const wNails = wAt(/nails/i, 7, 1.0), wLashed = wAt(/lashed/i, 7, 1.8), wFlex = wAt(/flex/i, 7, 3.4);
  const wFields = wAt(/fields/i, 8, 0.8), wAttic8 = wAt(/attic/i, 8, 2.0), wSilk = wAt(/silkworm/i, 8, 2.8);
  const wHearth = wAt(/hearth/i, 9, 1.4), wSlatted = wAt(/slatted/i, 9, 3.0), wDry = wAt(/dry/i, 9, 4.4);
  const wCoats = wAt(/coats/i, 10, 0.9), wInsects = wAt(/insects/i, 10, 2.0), wRot = wAt(/rot/i, 10, 3.8);
  const wTurn = wAt(/turn/i, 11, 0.4), wNorth = wAt(/north/i, 11, 2.6);
  const wWinds = wAt(/winds/i, 12, 0.4), wSlope12 = wAt(/slope/i, 12, 2.4);
  const wWears = wAt(/wears/i, 13, 1.6), wTwenty = wAt(/twenty|20/i, 13, 2.4);
  const wHundred = wAt(/hundred|200/i, 14, 0.9), wClimb = wAt(/climb/i, 14, 1.6), wRethatch = wAt(/thatch/i, 14, 2.8);
  const wChain = wAt(/chain/i, 15, 0.8), wHanded = wAt(/handed/i, 15, 1.5), wThatched = wAt(/thatched/i, 15, 3.0);
  const wWorld = wAt(/world/i, 16, 1.6);

  // ---------------- palette ----------------
  const C = {
    snow: new THREE.Color(0xeef2f6), grass: new THREE.Color(0x8fb862),
    wood: 0x5e3f28, woodL: 0x9a6c42, plaster: 0xe9e1cf, stone: 0x8f8b84, beam: new THREE.Color(0xa77d52), soot: new THREE.Color(0x231a14),
  };

  // ---------------- ground + valley ----------------
  const groundMat = kit.mat(0xffffff, { unique: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const mountMat = kit.mat(0xffffff, { unique: true, roughness: 1 });
  const rM = rng(21);
  for (let k = 0; k < 40; k++) {
    const side = k % 2 ? 1 : -1, z = -520 + Math.floor(k / 2) * 52 + rM() * 20, R = 120 + rM() * 70, h = 90 + rM() * 80;
    const m = new THREE.Mesh(new THREE.ConeGeometry(70 + rM() * 40, h, 7), mountMat); m.position.set(side * R, h / 2 - 3, z); m.rotation.y = rM() * 3; scene.add(m);
  }
  // cedars on the valley floor edges + slopes
  const cedarMat = kit.mat(0x3f6a45, { unique: true }), cedarTip = kit.mat(0xffffff, { unique: true });
  const cedarList = [], rC = rng(5);
  for (let k = 0; k < 260; k++) {
    const side = k % 2 ? 1 : -1, x = side * (48 + rC() * 60), z = -300 + rC() * 520, s = 0.8 + rC() * 0.9;
    cedarList.push({ x, z, s });
  }
  for (let k = 0; k < 30; k++) cedarList.push({ x: -40 + rC() * 30, z: -90 + rC() * 60, s: 0.8 + rC() * 0.5 });
  const cedarGeo = new THREE.ConeGeometry(1.6, 7, 7); cedarGeo.translate(0, 4.2, 0);
  const tipGeo = new THREE.ConeGeometry(0.75, 2.2, 7); tipGeo.translate(0, 6.6, 0);
  const cedars = new THREE.InstancedMesh(cedarGeo, cedarMat, cedarList.length), tips = new THREE.InstancedMesh(tipGeo, cedarTip, cedarList.length);
  { const o = new THREE.Object3D(); cedarList.forEach((c, i) => { o.position.set(c.x, 0, c.z); o.scale.setScalar(c.s); o.updateMatrix(); cedars.setMatrixAt(i, o.matrix); tips.setMatrixAt(i, o.matrix); }); }
  cedars.castShadow = true; scene.add(cedars, tips);
  // river (north-south) with snowbanks
  const river = kit.water(scene, [12, 700], [34, 0.03, -150]);
  const bankMat = kit.mat(0xffffff, { unique: true });
  for (const x of [27.5, 40.5]) { const b = kit.box(scene, [1.6, 0.5, 700], 0xffffff, [x, 0, -150], { material: bankMat }); b.castShadow = false; }

  // ---------------- textures / materials ----------------
  const thatchTex = thatchTexture(), plankTex = plankTexture(), shojiTex = shojiTexture();
  thatchTex.repeat.set(3, 6);
  const rowMat = new THREE.MeshStandardMaterial({ map: thatchTex, roughness: 1, flatShading: true });
  const boardMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.9 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 1, flatShading: true });
  const wallMat = new THREE.MeshStandardMaterial({ map: plankTex, color: 0x9a7a5a, roughness: 0.9 });
  const shojiMat = new THREE.MeshStandardMaterial({ map: shojiTex, roughness: 0.9, emissive: 0xffb860, emissiveIntensity: 0 });
  const gableMat = new THREE.MeshStandardMaterial({ map: plankTex, color: 0x8a6848, roughness: 0.9, side: THREE.DoubleSide });
  const beamMat = new THREE.MeshStandardMaterial({ color: C.beam.clone(), roughness: 0.85 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd9bf7a, roughness: 1 });
  const vThatch = new THREE.MeshStandardMaterial({ map: thatchTex, color: 0xd2c29c, roughness: 1, flatShading: true });

  // ---------------- hero house ----------------
  const Wd = 9, L = 16, WH = 2.6, EY = 2.95, HW = 5.3, RL = 18.4, BOARD = 0.22, ROWT = 0.66, NROW = 12;
  const house = new THREE.Group(); scene.add(house);
  kit.box(house, [Wd + 0.8, 0.35, L + 0.8], C.stone, [0, 0, 0]);
  const wallW = kit.box(house, [0.22, WH, L], 0, [-Wd / 2, 0.35, 0], { material: wallMat });
  const wallE = kit.box(house, [0.22, WH, L], 0, [Wd / 2, 0.35, 0], { material: wallMat });
  const wallN = kit.box(house, [Wd, WH, 0.22], 0, [0, 0.35, -L / 2], { material: wallMat });
  const wallS = kit.box(house, [Wd, WH, 0.22], 0, [0, 0.35, L / 2], { material: wallMat });
  const postList = [];
  for (let z = -L / 2; z <= L / 2 + 0.01; z += 2) for (const x of [-Wd / 2, Wd / 2]) postList.push({ p: [x + (x > 0 ? 0.08 : -0.08), 0.35 + WH / 2, z], s: [0.26, WH, 0.26], c: 0x3f2a1a });
  for (let x = -Wd / 2 + 2.25; x < Wd / 2; x += 2.25) for (const z of [-L / 2, L / 2]) postList.push({ p: [x, 0.35 + WH / 2, z + (z > 0 ? 0.08 : -0.08)], s: [0.26, WH, 0.26], c: 0x3f2a1a });
  const postsM = instBoxes(house, kit.mat(0xffffff, { unique: true }), postList);
  const eaveBeam = instBoxes(house, kit.mat(0xffffff, { unique: true }), [{ p: [-Wd / 2, 0.35 + WH, 0], s: [0.34, 0.3, L + 0.4], c: 0x3f2a1a }, { p: [Wd / 2, 0.35 + WH, 0], s: [0.34, 0.3, L + 0.4], c: 0x3f2a1a }]);
  // shoji panels on the east + south walls (outside faces)
  const shojiE = new THREE.Group(), shojiS = new THREE.Group(); house.add(shojiE, shojiS);
  for (let z = -L / 2 + 1; z < L / 2; z += 2) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), shojiMat); p.rotation.y = Math.PI / 2; p.position.set(Wd / 2 + 0.13, 1.5, z); shojiE.add(p); }
  for (let x = -Wd / 2 + 1.12; x < Wd / 2; x += 2.25) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.7), shojiMat); p.position.set(x, 1.5, L / 2 + 0.13); shojiS.add(p); }
  const door = kit.box(house, [1.6, 2.0, 0.08], 0x3a2618, [-0.0, 0.35, L / 2 + 0.16]);
  // roof slopes
  const roofG = new THREE.Group(); house.add(roofG);
  const slopes = [-1, 1].map(s => {
    const piv = new THREE.Group(); roofG.add(piv);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), boardMat); board.castShadow = true; board.receiveShadow = true; piv.add(board);
    const rows = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), rowMat, NROW); rows.castShadow = true; rows.receiveShadow = true; piv.add(rows);
    for (let i = 0; i < NROW; i++) rows.setColorAt(i, new THREE.Color(0xd9c9a0)); rows.instanceColor.needsUpdate = true;
    const chunks = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(j => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), snowMat); m.castShadow = true; piv.add(m); return m; });
    return { s, piv, board, rows, chunks, len: 1, a: 0 };
  });
  const [slopeW, slopeE] = slopes;
  const mossList = []; { const rm = rng(71); for (let k = 0; k < 45; k++) mossList.push({ p: [(rm() - 0.5) * 9.5, BOARD + ROWT * 0.68 + 0.04, (rm() - 0.5) * (RL - 1)], s: [0.25 + rm() * 0.4, 0.1, 0.3 + rm() * 0.5], ry: rm() * 3, c: [0x4f6a32, 0x5a7238, 0x3f5a2a][k % 3] }); }
  const moss = slopes.map(sl => { const m = instBoxes(sl.piv, kit.mat(0xffffff, { unique: true }), mossList, false); m.visible = false; return m; });
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, RL + 0.2), vThatch); ridgeCap.castShadow = true; roofG.add(ridgeCap);
  // gables: triangles + windows (south + north)
  const tri = triGeo();
  const gables = [-1, 1].map(sz => { const m = new THREE.Mesh(tri, gableMat); m.position.set(0, EY, sz * (L / 2 + 0.05)); m.castShadow = true; roofG.add(m); return m; });
  const gWin = new THREE.Group(); roofG.add(gWin);
  const winSpots = [[-1.9, 3.5], [1.9, 3.5], [-1.15, 5.9], [1.15, 5.9], [0, 8.3]];
  for (const sz of [-1, 1]) for (const [x, y] of winSpots) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.25), shojiMat); p.position.set(x, y + 0.6, sz * (L / 2 + 0.14)); if (sz < 0) p.rotation.y = Math.PI; gWin.add(p); kit.box(gWin, [1.5, 0.12, 0.25], 0x3f2a1a, [x, y - 0.06, sz * (L / 2 + 0.14)]); }
  // set the roof to angle a (deg), board thickness, row scale; returns ridge height
  const setRoof = (aDeg, rowsOn, rowK = () => 1, rowY = 1) => {
    const a = aDeg * D2R, len = HW / Math.cos(a) + 0.35, ridgeY = EY + HW * Math.tan(a);
    for (const sl of slopes) {
      const s = sl.s; sl.len = len; sl.a = a;
      sl.piv.position.set(s * HW / 2, (EY + ridgeY) / 2, 0); sl.piv.rotation.z = s > 0 ? -a : a;
      sl.board.scale.set(len, BOARD, RL); sl.board.position.set(s * 0.17, BOARD / 2, 0);
      sl.rows.visible = rowsOn;
      if (rowsOn) {
        const o = new THREE.Object3D();
        for (let i = 0; i < NROW; i++) {
          const k = rowK(i, sl), lift = (1 - k) * 4;
          o.position.set(s * (len / 2 - (i + 0.5) * len / NROW), BOARD + ROWT * rowY / 2 + lift, 0);
          o.scale.set(len / NROW * 1.06, Math.max(0.001, ROWT * rowY), RL); o.updateMatrix();
          if (k <= 0.001) o.scale.set(0.001, 0.001, 0.001), o.updateMatrix();
          sl.rows.setMatrixAt(i, o.matrix);
        }
        sl.rows.instanceMatrix.needsUpdate = true;
      }
    }
    gables.forEach(g => g.scale.set(HW - 0.05, Math.max(0.01, HW * Math.tan(a) - 0.15), 1));
    ridgeCap.position.set(0, ridgeY + 0.25, 0); ridgeCap.visible = rowsOn;
    return ridgeY;
  };
  const RIDGE60 = EY + HW * Math.tan(60 * D2R);

  // ---------------- interior (cutaway views) ----------------
  const inside = new THREE.Group(); house.add(inside);
  const TRZ = []; for (let z = -7.2; z <= 7.21; z += 1.8) TRZ.push(z);
  const rafters = [];
  for (const z of TRZ) for (const s of [-1, 1]) rafters.push(kit.rod(inside, [s * (Wd / 2), EY, z], [-s * 0.3, RIDGE60 + 0.3, z], 0.14, 0, { material: beamMat, shadow: true }));
  for (const z of TRZ) kit.rod(inside, [-Wd / 2, EY + 0.1, z], [Wd / 2, EY + 0.1, z], 0.13, 0, { material: beamMat });
  kit.rod(inside, [0, RIDGE60 + 0.1, -RL / 2 + 0.6], [0, RIDGE60 + 0.1, RL / 2 - 0.6], 0.16, 0, { material: beamMat });
  for (const s of [-1, 1]) kit.rod(inside, [s * 3.2, EY + 0.2, -7.2], [s * 1.2, EY + 6.0, 7.2], 0.1, 0, { material: beamMat });   // diagonal braces
  // attic floors (slatted): y levels and half-widths at 60 degrees
  const FLOORS = [EY + 0.25, 5.6, 8.1];
  const halfAt = y => HW - (y - EY) / Math.tan(60 * D2R) - 0.35;
  const floorGs = FLOORS.map((y, fi) => {
    const g = new THREE.Group(); g.position.y = y; inside.add(g);
    const hw = Math.min(Wd / 2 - 0.1, halfAt(y + 0.1)), list = [];
    for (let x = -hw; x <= hw; x += 0.32) list.push({ p: [x, 0, 0], s: [0.2, 0.07, L - 0.6], c: 0xb08a5c });
    g.userData.slats = instBoxes(g, kit.mat(0xffffff, { unique: true }), list, false);
    g.userData.hw = hw; return g;
  });
  // silkworm trays + worms on floors 2 and 3 (and part of 1)
  const trayList = [], leafList = [], worms = [];
  const rT = rng(17);
  FLOORS.forEach((y, fi) => {
    const hw = floorGs[fi].userData.hw - 0.4;
    for (let z = -6.6; z <= 6.61; z += 1.65) for (let x = -hw + 0.6; x <= hw - 0.6 + 0.01; x += Math.max(1.3, (2 * hw - 1.2) / Math.max(1, Math.round((2 * hw - 1.2) / 1.4)))) {
      trayList.push({ fi, p: [x, 0.08, z], s: [1.15, 0.08, 1.2], c: 0x8c6a44 });
      leafList.push({ fi, p: [x, 0.14, z], s: [0.95, 0.03, 1.0], c: 0x5f9a3e });
      for (let w = 0; w < 5; w++) worms.push({ fi, x: x + (rT() - 0.5) * 0.8, z: z + (rT() - 0.5) * 0.85, ph: rT() * 6, ry: rT() * 3 });
    }
  });
  const trayMs = floorGs.map((g, fi) => instBoxes(g, kit.mat(0xffffff, { unique: true }), trayList.filter(t => t.fi === fi), false));
  const leafMs = floorGs.map((g, fi) => instBoxes(g, kit.mat(0xffffff, { unique: true }), leafList.filter(t => t.fi === fi), false));
  const wormGeo = new THREE.CapsuleGeometry(0.035, 0.16, 3, 6); wormGeo.rotateZ(Math.PI / 2);
  const wormMs = floorGs.map((g, fi) => { const ws = worms.filter(w => w.fi === fi); const m = new THREE.InstancedMesh(wormGeo, kit.mat(0xf4f1e6), Math.max(1, ws.length)); m.userData.ws = ws; g.add(m); return m; });
  // hearth (irori) + family
  { const fl = kit.box(inside, [Wd - 0.3, 0.06, L - 0.3], 0, [0, 0.35, 0], { material: boardMat }); fl.castShadow = false; }
  const hearthG = new THREE.Group(); inside.add(hearthG);
  kit.box(hearthG, [1.9, 0.08, 1.9], 0x3a2a1e, [0, 0.38, 1.0]);
  kit.box(hearthG, [1.5, 0.06, 1.5], 0x8a8580, [0, 0.41, 1.0]);
  kit.rod(hearthG, [0, EY + 0.1, 1.0], [0, 1.45, 1.0], 0.04, 0x2a2018);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), kit.mat(0x1f1f22, { metalness: 0.4, roughness: 0.5 })); kettle.scale.y = 0.8; kettle.position.set(0, 1.25, 1.0); hearthG.add(kettle);
  const mkFire = (s = 1) => {
    const g = new THREE.Group(); g.scale.setScalar(s);
    for (let k = 0; k < 3; k++) { const l = kit.box(g, [0.8, 0.12, 0.12], 0x4a3020, [0, 0.06, 0], { center: true }); l.rotation.y = k * 1.05; }
    const fl = [];
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.22 - k * 0.03, 0.8 - k * 0.1, 6), new THREE.MeshBasicMaterial({ color: [0xff6a1a, 0xff9a2a, 0xffc94a, 0xfff0a0][k] }));
      m.position.set(Math.cos(k * 2) * 0.1 * (k > 0), 0.4, Math.sin(k * 2) * 0.1 * (k > 0)); g.add(m); fl.push(m);
    }
    g.userData.set = (t, k) => fl.forEach((m, i) => { const f = k * (0.75 + 0.35 * Math.sin(t * (13 + i * 3) + i) + 0.12 * Math.sin(t * 29 + i * 2)); m.scale.set(Math.max(0.01, k), Math.max(0.01, f), Math.max(0.01, k)); m.position.y = 0.12 + 0.35 * f; m.visible = k > 0.02; });
    return g;
  };
  const fire = mkFire(0.75); fire.position.set(0, 0.42, 1.0); hearthG.add(fire);
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 10, 1.5); fireLight.position.set(0, 1.4, 1.0); hearthG.add(fireLight);
  const fam = [[-1.5, 1.0, 0], [1.5, 1.0, Math.PI], [0, 2.5, -Math.PI / 2]].map(([x, z, ry], k) => { const v = villager(kit, hearthG, [x, 0.4, z], [0x3c4a66, 0x7a3f35, 0xd8d0c0][k], k, { skirt: k === 1 }); v.rotation.y = ry; sit(v); return v; });
  // rope lashings at the south truss (S7): rings around the apex + feet
  const ropeRings = [];
  const ZJ = 7.2;
  const ringGeo = new THREE.TorusGeometry(0.3, 0.075, 6, 14);
  for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(ringGeo, ropeMat); r.position.set(0, RIDGE60 + 0.05 + (k - 4) * 0.12, ZJ); r.rotation.set(Math.PI / 2, 0, (k % 2 ? 0.5 : -0.5)); inside.add(r); ropeRings.push(r); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(ringGeo, ropeMat); r.position.set(s * (Wd / 2 - 0.45) , EY + 0.35 + k * 0.08, ZJ); r.rotation.set(Math.PI / 2, 0, s * 0.6); inside.add(r); ropeRings.push(r); }
  ropeRings.forEach((r, i) => (r.userData.i = i));
  const crackMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.9, depthWrite: false });
  const cracks = [[0, RIDGE60 + 0.1, -3.6], [0, RIDGE60 + 0.1, 3.6], [-Wd / 2 + 0.3, EY + 0.2, 0], [Wd / 2 - 0.3, EY + 0.2, -5.4], [2, 6.4, 1.8]].map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), crackMat); m.position.set(...p); inside.add(m); return m; });

  // ---------------- naive cabins (hook lane + background) ----------------
  const cabin = (parent, x, z, ry = 0, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
    kit.box(g, [6.5, 2.4, 5], 0, [0, 0, 0], { material: wallMat });
    for (const px of [-1.6, 1.6]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), shojiMat); p.position.set(px, 1.3, 2.52); g.add(p); }
    for (const sz of [-1, 1]) { const r = kit.box(g, [7.4, 0.25, 3.2], 0, [0, 0, 0], { material: boardMat, center: true }); r.rotation.x = sz * 0.36; r.position.set(0, 2.95, sz * 1.42); const sn = kit.box(g, [7.5, 0.55, 3.25], 0, [0, 0, 0], { material: snowMat, center: true }); sn.rotation.x = sz * 0.36; sn.position.set(0, 3.33, sz * 1.5); }
    return g;
  };
  const LZ = 160;
  const lane = new THREE.Group(); scene.add(lane);
  for (let k = -6; k <= 12; k++) { cabin(lane, k * 9 + 3, LZ - 6.8, 0, 0.9); cabin(lane, k * 9 - 2, LZ + 8.6, Math.PI, 0.9); }
  const fence = [], rF = rng(9);
  for (let x = -70; x < 140; x += 0.95) { for (const fz of [LZ + 2.45, LZ - 2.3]) { fence.push({ p: [x, 0.62, fz], s: [0.2, 1.25, 0.2], c: 0x4a3424 }); fence.push({ p: [x, 1.32, fz], s: [0.36, 0.16, 0.36], c: 0xf4f6f9 }); } }
  for (const y of [0.45, 0.95]) for (const fz of [LZ + 2.45, LZ - 2.3]) fence.push({ p: [35, y, fz], s: [210, 0.09, 0.07], c: 0x5a3e2a });
  instBoxes(lane, kit.mat(0xffffff, { unique: true }), fence);
  const mounds = [];
  for (let x = -70; x < 110; x += 1.1) { mounds.push({ p: [x + rF() * 0.4, 0.35, LZ - 3.3 + rF() * 0.3], s: [1.4 + rF() * 0.6, 0.7 + rF() * 0.5, 1.2], ry: rF(), c: 0xf2f5f8 }); mounds.push({ p: [x + rF() * 0.4, 0.4, LZ + 3.6 + rF() * 0.3], s: [1.3, 0.8 + rF() * 0.6, 1.0], ry: rF(), c: 0xeef2f6 }); }
  instBoxes(lane, kit.mat(0xffffff, { unique: true }), mounds);
  const laneFolk = [];
  for (let k = 0; k < 10; k++) {
    const v = villager(kit, lane, [0, 0, 0], [0x3c4a66, 0x5a3a2a, 0x2f3f66, 0x7a3f35][k % 4], k * 0.7, { skirt: k % 3 === 1 }); strawHat(kit, v);
    laneFolk.push({ v, x0: -50 + k * 14, dir: k % 2 ? 1 : -1, z: LZ + (k % 2 ? 0.1 : -1.3) });
  }
  const sledge = new THREE.Group(); lane.add(sledge);
  kit.box(sledge, [2.2, 0.12, 1.0], C.woodL, [0, 0.25, 0]); for (const dz of [0.45, -0.45]) kit.box(sledge, [2.4, 0.08, 0.08], 0x3a2a1e, [0.1, 0.1, dz]);
  kit.box(sledge, [1.6, 0.7, 0.8], 0x8a6a40, [0, 0.31, 0]);
  const puller = villager(kit, lane, [0, 0, 0], 0x3c4a66, 0.3); strawHat(kit, puller);

  // ---------------- village (S11+) ----------------
  const village = new THREE.Group(); scene.add(village);
  const miniHouse = (x, z, s, yaw0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); village.add(g);
    kit.box(g, [Wd + 0.6, 0.3, L + 0.6], C.stone, [0, 0, 0]);
    kit.box(g, [Wd, WH, L], 0, [0, 0.3, 0], { material: wallMat });
    for (const sx of [-1, 1]) { const r = kit.box(g, [HW / Math.cos(60 * D2R) + 0.3, 0.85, RL], 0, [0, 0, 0], { material: vThatch, center: true }); r.rotation.z = sx > 0 ? -60 * D2R : 60 * D2R; const a = 60 * D2R; r.position.set(sx * (HW / 2 + Math.sin(a) * 0.42), (EY + RIDGE60) / 2 + Math.cos(a) * 0.42, 0); }
    for (const sz of [-1, 1]) { const gm = new THREE.Mesh(tri, gableMat); gm.scale.set(HW - 0.05, HW * Math.tan(60 * D2R) - 0.15, 1); gm.position.set(0, EY, sz * (L / 2 + 0.05)); g.add(gm); for (const [wx, wy] of winSpots) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.25), shojiMat); p.position.set(wx, wy + 0.6, sz * (L / 2 + 0.12)); if (sz < 0) p.rotation.y = Math.PI; g.add(p); } }
    const cap = kit.box(g, [1.0, 0.7, RL + 0.2], 0, [0, RIDGE60 + 0.05, 0], { material: vThatch });
    return { g, yaw0 };
  };
  const vh = [], rV = rng(33);
  [[-26, -8], [-24, 22], [-30, -40], [22, -30], [18, 37], [-6, -42], [8, -70], [-20, -72], [20, 62], [-14, 48], [12, -104], [-34, 70], [-8, 86], [24, 94], [-36, 10], [-48, -22], [-40, -100], [2, 54]].forEach(([x, z], k) => {
    vh.push(miniHouse(x, z, 0.8 + rV() * 0.25, (rV() > 0.5 ? 1 : -1) * (0.6 + rV() * 0.8)));
  });
  // paddies (summer only)
  const paddyMat = kit.mat(0x7fb05a, { unique: true });
  const paddies = []; [[-14, -24, 10, 8], [6, -50, 12, 10], [-12, 66, 12, 8], [10, 76, 8, 10], [-22, -56, 10, 7], [26, 12, 8, 10]].forEach(([x, z, w, d]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), paddyMat); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.04, z); scene.add(p); paddies.push(p); });
  const vFolk = [];
  for (let k = 0; k < 8; k++) { const v = villager(kit, scene, [0, 0, 0], [0x3c4a66, 0x7a3f35, 0x2f3f66, 0xd8d0c0][k % 4], k, { skirt: k % 3 === 1 }); if (k % 2) strawHat(kit, v); vFolk.push({ v, z0: -40 + k * 13, x: 10.5 + (k % 2) * 1.4, dir: k % 2 ? 1 : -1 }); }

  // ---------------- terraces (S8) ----------------
  const terr = new THREE.Group(); scene.add(terr);
  const rice = [], rR = rng(44);
  for (let k = 0; k < 6; k++) {
    const x = -16 - k * 3.2, h = 0.6 + k * 1.1;
    kit.box(terr, [3.4, h, 22], 0x7a6a4a, [x, 0, 2]);
    kit.box(terr, [3.0, 0.06, 21.4], 0x7fb8c8, [x + 0.1, h, 2]);
    for (let j = 0; j < 30; j++) rice.push({ p: [x - 1.1 + rR() * 2.4, h + 0.18, -8 + rR() * 20], s: [0.12, 0.36, 0.12], c: 0x8cc05a });
  }
  instBoxes(terr, kit.mat(0xffffff, { unique: true }), rice, false);
  kit.box(terr, [24, 7.5, 24], 0x6f8a55, [-44, 0, 2]);
  const tFarmer = villager(kit, terr, [-19.2, 1.7, 3], 0x3c4a66, 1.2); strawHat(kit, tFarmer); tFarmer.rotation.y = 0.3;
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.35, 10, 1, true), kit.mat(0xb08a50, { side: THREE.DoubleSide })); basket.position.set(0, -0.3, 0); tFarmer.userData.arms[0].add(basket);

  // ---------------- people at the house ----------------
  const farmer = villager(kit, scene, [0, 0, 0], 0x3c4a66, 0.4); strawHat(kit, farmer);
  // roof crowd (S14) + ground helpers
  const crowd = [];
  for (let k = 0; k < 26; k++) { const v = villager(kit, scene, [0, 0, 0], [0x3c4a66, 0x7a3f35, 0x2f3f66, 0xd8d0c0, 0x5a6a3a][k % 5], k * 0.9, { skirt: k % 4 === 1 }); if (k % 3 === 0) strawHat(kit, v); crowd.push(v); }
  const ladders = [];
  for (const z of [-5, 0, 5]) { const g = new THREE.Group(); scene.add(g); for (const dz of [-0.3, 0.3]) kit.rod(g, [7.4, 0, z + dz], [5.4, 3.5, z + dz], 0.05, 0x7a5a3a); for (let r = 1; r < 8; r++) { const k = r / 8; kit.rod(g, [lerp(7.4, 5.4, k), lerp(0, 3.5, k), z - 0.3], [lerp(7.4, 5.4, k), lerp(0, 3.5, k), z + 0.3], 0.035, 0x7a5a3a); } ladders.push(g); }
  const bundleGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.3, 8); bundleGeo.rotateZ(Math.PI / 2);
  const bundles = []; for (let k = 0; k < 8; k++) { const b = new THREE.Mesh(bundleGeo, rowMat); b.castShadow = true; scene.add(b); bundles.push(b); }
  const pile = new THREE.Group(); scene.add(pile);
  for (let k = 0; k < 12; k++) { const b = new THREE.Mesh(bundleGeo, rowMat); b.position.set(10.6 + (k % 3) * 0.1, 0.25 + Math.floor(k / 3) * 0.4, 2.4 + (k % 3) * 0.48); b.rotation.y = Math.PI / 2; pile.add(b); }
  // the chain for the Gus gag (z = 3.4 line)
  const CHZ = 3.4;
  const chain = [[10.0, 0, CHZ - 0.7], [8.6, 0, CHZ - 0.7], [7.3, 0, CHZ - 0.7]].map(([x, y, z], k) => { const v = villager(kit, scene, [x, y, z], [0x7a3f35, 0x3c4a66, 0x5a6a3a][k], k * 1.7); if (k === 1) strawHat(kit, v); v.rotation.y = Math.PI / 2 * 0.9; return v; });
  const roofer = villager(kit, scene, [0, 0, 0], 0xd8d0c0, 2.2); strawHat(kit, roofer);

  // ---------------- Gus ----------------
  const GS = 0.42;
  const gus = kit.pigeon(scene, GS); gus.visible = false;

  // ---------------- particles ----------------
  const snow = particleCloud(scene, 900, [0xffffff, 0xf2f6ff], 5, new THREE.BoxGeometry(0.045, 0.045, 0.045));
  const drips = puffs(scene, 40, 0x7ab8e8, { geo: new THREE.SphereGeometry(0.07, 6, 4) });
  const rain = puffs(scene, 220, 0x9ac4e6, { geo: new THREE.BoxGeometry(0.025, 0.5, 0.025) });
  const runoff = puffs(scene, 60, 0x8ac0ea, { geo: new THREE.SphereGeometry(0.09, 6, 4) });
  const wisps = puffs(scene, 90, 0xe8dcc8, { geo: new THREE.IcosahedronGeometry(0.5, 1) });
  const heatMotes = puffs(scene, 40, 0xffa040, { geo: new THREE.OctahedronGeometry(0.06, 0), emissive: 0xff7a1a, ei: 1.2 });
  const bugs = puffs(scene, 40, 0x1a1a1a, { geo: new THREE.BoxGeometry(0.08, 0.05, 0.12) });
  const steamUp = puffs(scene, 40, 0xffffff, { geo: new THREE.IcosahedronGeometry(0.25, 0) });
  const windMat = new THREE.MeshBasicMaterial({ color: 0xe6f3ff, transparent: true, opacity: 0.9 });
  const windM = []; for (let k = 0; k < 56; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1), windMat); scene.add(m); windM.push(m); }
  const pileSnow = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), snowMat); m.scale.set(1.6, 0.01, 8); m.position.set(s * (HW + 1.6), 0, 0); m.castShadow = true; scene.add(m); return m; });
  // protractor arc (S3)
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.07, 6, 40, 60 * D2R), arcMat); arc.position.set(HW, EY, L / 2 + 1.4); arc.rotation.y = Math.PI; scene.add(arc);
  const arcBase = kit.rod(scene, [HW, EY, L / 2 + 1.4], [HW - 3.0, EY, L / 2 + 1.4], 0.05, 0, { material: arcMat });
  // sun (S12)
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false })); scene.add(sunBall);
  const glowE = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0, depthWrite: false });
  const glowW = glowE.clone();
  const slopeGlow = [glowW, glowE].map((m, i) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); g.rotation.x = -Math.PI / 2; slopes[i].piv.add(g); g.position.set(0, BOARD + ROWT + 0.03, 0); g.scale.set(10.5, RL, 1); return g; });

  // ---------------- HUD overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 1.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  addHud('MOUNTAIN VALLEY', 0, 0.74, wValley - 0.05, T1(0) + 0.1, 0.95, '#e8f4ff');
  addHud('HEAVY SNOW', 0, -0.7, wSnow0 - 0.1, T1(0) + 0.1, 1.05, '#cfe9ff');
  addHud('LOW ROOF', 0, 0.74, wLow - 0.1, T1(1) + 0.1, 1.05);
  addHud('2 M+ OF SNOW', 0, 0.74, wTwo - 0.05, T1(2) + 0.1, 1.0, '#cfe9ff');
  addHud('SAG + LEAKS', 0, -0.7, wSags - 0.05, T1(2) + 0.1, 1.0, '#ffd2c2');
  addHud('≈ 60°', 0, 0.74, w60 - 0.05, T1(3) + 0.1, 1.4, '#ffe066');
  addHud('SNOW SLIDES OFF', 0, 0.74, wSlides - 0.05, T1(4) + 0.1, 0.95);
  addHud('RAIN DRAINS FAST', 0, -0.7, wRain - 0.05, T1(4) + 0.1, 0.95, '#cfe9ff');
  addHud('THICK GRASS THATCH', 0, 0.74, wThatch5 - 0.2, T1(5) + 0.1, 0.9, '#ffe2a0');
  addHud('WARM WINTER · COOL SUMMER', 0, -0.7, wWarm5 - 0.05, T1(5) + 0.1, 0.72, '#ffd2a0');
  addHud('SNOW + WIND + QUAKES', 0, 0.74, wShoved - 0.05, T1(6) + 0.1, 0.85, '#ffd2c2');
  addHud('NO NAILS', 0, 0.74, wNails - 0.05, T1(7) + 0.1, 1.25, '#ffe066');
  addHud('ROPE JOINTS FLEX', 0, -0.7, wFlex - 0.1, T1(7) + 0.1, 0.9, '#ffe2a0');
  addHud('LITTLE FLAT LAND', 0, 0.74, wFields - 0.05, wAttic8 - 0.05, 0.95, '#e8f4ff');
  addHud('SILKWORM FARM', 0, 0.74, wAttic8 + 0.0, T1(8) + 0.1, 1.05, '#ffffff');
  addHud('HEARTH HEAT', 0, 0.74, wHearth - 0.05, T1(9) + 0.1, 1.0, '#ffd2a0');
  addHud('DRY ATTIC', 0, -0.7, wDry - 0.1, T1(9) + 0.1, 1.0, '#ffe2a0');
  addHud('SOOT REPELS BUGS', 0, 0.74, wInsects - 0.1, T1(10) + 0.1, 0.92, '#ffffff');
  addHud('DRY THATCH, NO ROT', 0, -0.7, wRot - 0.4, T1(10) + 0.1, 0.9, '#ffe2a0');
  addHud('GABLES FACE N + S', 0, 0.74, wNorth - 0.3, T1(11) + 0.1, 0.95, '#ffffff');
  addHud('WIND SLIPS PAST', 0, 0.74, wWinds - 0.05, T1(12) + 0.1, 0.95, '#e8f4ff');
  addHud('SUN ON BOTH SLOPES', 0, -0.7, wSlope12 - 0.3, T1(12) + 0.1, 0.9, '#ffe066');
  addHud('EVERY 20–30 YEARS', 0, 0.74, wTwenty - 0.05, T1(13) + 0.1, 0.95, '#ffe2a0');
  addHud('UP TO 200 NEIGHBOURS', 0, 0.74, wHundred - 0.05, T1(14) + 0.1, 0.85, '#ffffff');
  addHud('WORLD HERITAGE SITE', 0, 0.74, wWorld - 0.05, T1(16) + 0.1, 0.92, '#fff4e0');
  addHud('GASSHO FARMHOUSE', 0, 0.74, T0(17) + 0.5, T1(17) + 0.1, 1.05, '#fff4e0');
  addHud('Shirakawa-go, Japan', 0, 0.52, T0(17) + 1.0, T1(17) + 0.1, 0.75, '#ffe2b8');
  const compassN = kit.label(scene, 'N ↑', [0, 0, 0], 9, { color: '#ffe066' });
  const bGus = kit.bubble(scene, '…hello?', [0, 0, 0], 0.42);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.26);
  const BG = { a: wThatched + 0.45, b: T1(15) + 0.1 }, BN = { a: T0(18) + 0.35, b: 1e9 };

  // ---------------- state per frame ----------------
  let curSi = 0, summerK = 0, goldK = 0;
  const tmpV = new THREE.Vector3();
  const colTmp = new THREE.Color();
  on(t => {
    const si = sidx(t); curSi = si;
    summerK = si >= 8 && si <= 15 ? 1 : 0;
    goldK = si >= 17 ? prog(t, T0(17) - 0.2, 1.4, ease.inOut) : 0;
    setGolden(goldK);
    groundMat.color.copy(C.snow).lerp(C.grass, summerK);
    mountMat.color.set(0xe3e8ee).lerp(new THREE.Color(0x6f9a5a), summerK);
    cedarTip.color.set(summerK ? 0x3f6a45 : 0xf4f6f9);
    bankMat.color.set(summerK ? 0x8fb862 : 0xf4f6f9);
    paddies.forEach(p => (p.visible = summerK > 0.5));
    shojiMat.emissiveIntensity = si >= 16 ? 0.35 + 0.35 * goldK : 0;

    const focus = si === 0 ? [(-44 + t * 17 + 14), LZ] : si === 11 || si === 16 ? [0, 0] : [3, 2];
    sun.target.position.set(focus[0], 0, focus[1]);
    sun.position.set(focus[0] + 120 + 120 * goldK, 200 - 140 * goldK, focus[1] + 140);
    if (si === 11 || si === 16) Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110 }); else Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 });
    sun.shadow.camera.updateProjectionMatrix();

    // visibility by section
    lane.visible = si === 0;
    house.visible = si >= 1;
    village.visible = si >= 11;
    terr.visible = si === 8;
    // house pop-up in S1
    const hk = si === 1 ? ease.back(clamp((t - wBuild + 0.1) / 0.6)) : si > 1 ? 1 : 0;
    house.scale.set(1, Math.max(0.01, hk), 1);

    // roof angle
    let ang = 20;
    if (si === 2) ang = 20 - 6 * prog(t, wSags - 0.4, 1.0, ease.out) + (t > wSags - 0.4 ? Math.sin(t * 30) * 0.5 * (1 - prog(t, wSags + 0.6, 0.8)) : 0);
    if (si === 3) ang = lerp(14, 60, prog(t, wTilt - 0.15, Math.max(0.8, w60 - wTilt + 0.25), ease.inOut));
    if (si >= 4) ang = 60;
    // thatch rows
    const rowsOn = si >= 5;
    let rowK = () => 1, rowY = 1;
    if (si === 5) rowK = (i, sl) => prog(t, wPack - 0.05 + i * 0.16 + (sl.s > 0 ? 0.05 : 0), 0.35, ease.out);
    if (si === 13) rowY = lerp(1, 0.68, prog(t, T0(13) + 0.3, 2.6));
    if (si === 14) rowY = 0.68;
    const ridgeY = setRoof(ang, rowsOn, rowK, rowY);
    // row colours: fresh -> weathered -> fresh again row by row
    for (const sl of slopes) {
      for (let i = 0; i < NROW; i++) {
        let k = 0;
        if (si === 13) k = prog(t, T0(13) + 0.2 + i * 0.05, 2.4);
        if (si === 14) k = 1 - prog(t, wClimb - 0.2 + i * 0.17, 0.4);
        if (si === 15) k = 0;
        colTmp.set(0xd9c9a0).lerp(new THREE.Color(0x6d6450), k);
        sl.rows.setColorAt(i, colTmp);
      }
      sl.rows.instanceColor.needsUpdate = true;
    }
    if (si === 14) { const o = new THREE.Object3D(); for (const sl of slopes) { for (let i = 0; i < NROW; i++) { const done = t > wClimb - 0.2 + i * 0.17 + 0.2; const y = done ? 1 : 0.68; o.position.set(sl.s * (sl.len / 2 - (i + 0.5) * sl.len / NROW), BOARD + ROWT * y / 2, 0); o.scale.set(sl.len / NROW * 1.06, ROWT * y, RL); o.updateMatrix(); sl.rows.setMatrixAt(i, o.matrix); } sl.rows.instanceMatrix.needsUpdate = true; } }
    boardMat.color.set(rowsOn ? 0x6a5236 : 0xffffff);
    gWin.visible = si >= 4;
    moss.forEach(m => { const k = si === 13 ? prog(t, T0(13) + 0.8, 2.0, ease.out) : si === 14 ? 1 - prog(t, wRethatch - 0.6, 0.8) : 0; m.visible = k > 0.01; m.scale.set(1, Math.max(0.01, k), 1); });
    // snow on the roof (S1-S4)
    for (const sl of slopes) {
      sl.chunks.forEach((m, jj) => {
        const j = jj % 3, q = Math.floor(jj / 3);
        let T = si === 1 ? 0.18 : si === 2 ? lerp(0.18, 1.35, prog(t, wSnow2 - 0.2, Math.max(1, wTwo - wSnow2 + 0.6), ease.out)) : si === 3 || si === 4 ? 1.35 : 0;
        m.visible = si >= 1 && si <= 4;
        const zc = (j - 1) * RL / 3, seg3 = sl.len / 3, base = sl.s * (sl.len / 2 - (q + 0.5) * seg3);
        let d = 0, f = 0;
        if (si === 4) {
          const st = wSlides - 0.3 + j * 0.15 + q * 0.12 + (sl.s > 0 ? 0.08 : 0), age = Math.max(0, t - st), e0 = (q + 0.5) * seg3 + 0.3;
          d = 3.4 * age * age;
          if (d > e0) { const tr = st + Math.sqrt(e0 / 3.4); f = Math.min(EY - 0.4, 4.9 * Math.pow(t - tr, 2)); d = e0 + Math.min(0.8, (t - tr) * 2.0); }
          if (f >= EY - 0.45) m.visible = false;
        }
        const a = sl.a;
        m.position.set(base + sl.s * d + sl.s * Math.sin(a) * f, BOARD + T / 2 - Math.cos(a) * f, zc);
        m.scale.set(seg3 * 0.97, Math.max(0.01, T), RL / 3 - 0.12);
      });
    }
    pileSnow.forEach((p, k) => { const s = si === 4 ? prog(t, wSlides + 0.5 + k * 0.08, 0.6, ease.out) : si >= 5 && si <= 7 ? 1 : 0; p.visible = s > 0.01; p.scale.set(1.6, Math.max(0.01, 1.1 * s), 8.5); });

    // cutaway: east slope + east wall hidden
    const cut = [6, 7, 9, 10].includes(si) || (si === 8 && t > wFields + 0.5);
    slopeE.piv.visible = !cut; wallE.visible = !cut; shojiE.visible = !cut;
    inside.visible = cut;
    // house sway (S6 shaking, S7 flex + spring back)
    let sway = 0;
    if (si === 6) sway = Math.sin(t * 9) * 0.02 * prog(t, T0(6) + 0.2, 0.6) + Math.sin(t * 23) * 0.006;
    if (si === 7) { const st = wFlex - 0.5; if (t > st) { const u = t - st; sway = 0.06 * Math.sin(u * 7) * Math.exp(-u * 1.4); } }
    roofG.rotation.z = sway; inside.rotation.z = sway * 0.9;
    house.position.x = si === 6 ? Math.sin(t * 31) * 0.05 * (t > wQuakes - 0.4 ? 1 : 0.3) : 0;
    cracks.forEach((c, k) => { c.visible = si === 6 && t > wShoved + k * 0.35; c.scale.setScalar(0.6 + 0.4 * Math.abs(Math.sin(t * 8 + k))); });
    ropeRings.forEach(r => { const a = wLashed - 0.4 + r.userData.i * 0.09; const k = si === 7 ? popK(t, a, 0.25) : si > 7 && cut ? 1 : 0; r.visible = k > 0.01; r.scale.setScalar(Math.max(0.01, k)); });
    // beams: soot darkens them in S10 and stay dark after
    const sootK = si === 10 ? prog(t, wCoats - 0.2, 1.4) : si > 10 ? 1 : 0;
    beamMat.color.copy(C.beam).lerp(C.soot, sootK);
    // attic floors unfold (S8) and silkworms
    floorGs.forEach((g, fi) => { const k = si === 8 ? prog(t, wAttic8 - 0.3 + fi * 0.25, 0.6, ease.out) : si > 8 ? 1 : 0; g.visible = k > 0.01; g.scale.set(Math.max(0.01, k), 1, 1); });
    const trayK = si === 8 ? prog(t, wSilk - 0.3, 0.6, ease.back) : si > 8 ? 1 : 0;
    trayMs.forEach(m => (m.visible = trayK > 0.01)); leafMs.forEach(m => (m.visible = trayK > 0.01));
    { const o = new THREE.Object3D(); wormMs.forEach(m => { m.visible = trayK > 0.01; m.userData.ws.forEach((w, i) => { o.position.set(w.x + Math.sin(t * 2 + w.ph) * 0.05, 0.19, w.z); o.rotation.set(0, w.ry + Math.sin(t * 3 + w.ph) * 0.5, 0); o.scale.set(1 + 0.25 * Math.sin(t * 6 + w.ph), 1, 1).multiplyScalar(Math.max(0.01, trayK)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }); }
    // hearth fire + family
    fire.userData.set(t, cut ? 1 : 0); fireLight.intensity = cut ? 2.2 * (1 + 0.15 * Math.sin(t * 17)) : 0;
    fam.forEach((v, k) => { v.visible = si === 9 || si === 10; v.userData.arms[0].rotation.z = -0.4 + Math.sin(t * 2 + k) * 0.25; });
    // warmth/smoke wisps rising through the floors (S9-S10)
    wisps.visible = si === 9 || si === 10;
    wisps.userData.update(t, (i, tt) => { const f = ((tt * 0.16 + i / 70) % 1); const a = i * 2.4; const sp = 0.3 + f * 2.8; const x = Math.cos(a) * sp * 0.9, y = 1.2 + f * (RIDGE60 - 1.6); const hw = halfAt(y) - 0.2; return [clamp(x, -hw, hw), y, 1.0 + Math.sin(a) * sp * 1.6 + Math.sin(tt + i) * 0.2, 0.12 + f * 0.16]; });
    wisps.userData.mat.color.set(si === 10 ? 0x9a948c : 0xe8dcc8);
    heatMotes.visible = si === 9;
    heatMotes.userData.update(t, (i, tt) => { const f = ((tt * 0.25 + i / 40) % 1); const y = 1.0 + f * 8; const hw = halfAt(y) - 0.3; return [((i * 0.37) % 1 - 0.5) * 2 * hw, y, -6 + ((i * 0.61) % 1) * 12, 1 - f * 0.6]; });
    bugs.visible = si === 10 && t > wInsects - 0.9;
    bugs.userData.update(t, (i, tt) => { const age = tt - (wInsects - 0.9) - (i % 8) * 0.06; if (age < 0) return null; const a = i * 2.39, el = ((i * 0.53) % 1); const r = 1 + age * 4.5; return [Math.cos(a) * r * 0.9 + Math.sin(tt * 20 + i) * 0.08, 5 + el * 5 + age * 1.2 + Math.sin(tt * 17 + i) * 0.1, Math.sin(a) * r, 1]; });
    steamUp.visible = si === 10 && t > wRot - 1.0;
    steamUp.userData.update(t, (i, tt) => { const f = ((tt * 0.4 + i / 40) % 1); const sl = slopeW; const k = (i % 12) / 12; const x = -(HW - k * HW) - 0.6, y = EY + k * HW * Math.tan(60 * D2R) + 0.6; return [x - f * 1.6, y + f * 2.2, -7 + ((i * 0.37) % 1) * 14, 0.35 + f * 0.6]; });

    // drips (S2 leaks): from the eaves + inside under the ridge
    drips.visible = si === 2 && t > wSags - 0.2;
    drips.userData.update(t, (i, tt) => { const f = ((tt * 1.3 + i / 40) % 1); const s = i % 2 ? 1 : -1; const z = -7.5 + ((i * 0.37) % 1) * 15; return [s * (HW + 0.15), EY - 0.1 - f * (EY - 0.2), z, 1]; });
    // rain + runoff (S4)
    rain.visible = si === 4 && t > wRain - 0.3;
    rain.userData.update(t, (i, tt) => { const f = ((tt * 1.6 + i / 220) % 1); const x = -14 + ((i * 0.61) % 1) * 28, z = -12 + ((i * 0.37) % 1) * 26; return [x, 16 - f * 16, z, 1]; });
    runoff.visible = si === 4 && t > wRain;
    runoff.userData.update(t, (i, tt) => { const sl = i % 2 ? slopeE : slopeW; const f = ((tt * 0.9 + i / 60) % 1); tmpV.set(sl.s * (-sl.len / 2 + f * sl.len), BOARD + 0.08, -8 + ((i * 0.37) % 1) * 16); sl.piv.updateMatrixWorld(); sl.piv.localToWorld(tmpV); return [tmpV.x, tmpV.y, tmpV.z, 1]; });
    // protractor (S3)
    const ak = si === 3 ? prog(t, wTilt, 1.0) : 0;
    arc.visible = arcBase.visible = si === 3 && t > wTilt - 0.1;
    arc.scale.setScalar(Math.max(0.01, ak));
    // wind streaks (S6 across, S12 along the valley)
    windM.forEach((m, k) => {
      m.visible = (si === 6) || (si === 12);
      const u = ((t * (si === 6 ? 1.3 : 0.8) + k * 0.137) % 1);
      if (si === 6) { m.position.set(lerp(-16, 16, u), 1 + (k % 8) * 1.4, -8 + ((k * 0.71) % 1) * 18); m.rotation.y = Math.PI / 2; m.scale.z = 2.2 * Math.sin(u * Math.PI) + 0.1; }
      else { const lanes = [-8, 8, -11, 11]; m.position.set(lanes[k % 4] + Math.sin(k) * 0.6, 1.5 + (k % 5) * 2.2, lerp(-30, 40, u)); m.rotation.y = 0; m.scale.z = 3 * Math.sin(u * Math.PI) + 0.1; }
    });
    // sun arc + slope glow (S12)
    sunBall.visible = si === 12;
    const su = si === 12 ? clamp((t - T0(12)) / (T1(12) - T0(12))) : 0;
    { const a = lerp(-1.25, 1.25, su); sunBall.position.set(Math.sin(a) * 34, 12 + Math.cos(a) * 12, -60); }
    glowE.opacity = si === 12 ? 0.55 * clamp(1 - su * 1.8) * (t > wSlope12 - 1.2 ? 1 : 0.6) : 0;
    glowW.opacity = si === 12 ? 0.55 * clamp(su * 1.8 - 0.8) : 0;
    slopeGlow.forEach(g => (g.visible = si === 12));
    // village houses turn to line up (S11)
    vh.forEach((h, k) => { const k2 = si === 11 ? prog(t, wTurn - 0.1 + (k % 6) * 0.12, 1.0, ease.inOut) : si > 11 ? 1 : 0; h.g.rotation.y = h.yaw0 * (1 - k2); });
    compassN.visible = si === 11; kit.popScale(compassN, si === 11 ? popK(t, wNorth - 0.4, 0.35) : 0); compassN.position.set(-4, 6, -30);
    // village folk walk the lane
    vFolk.forEach((f, k) => { f.v.visible = si >= 16; const z = -60 + (((f.z0 + 60 + f.dir * t * 1.3) % 160) + 160) % 160; f.v.position.set(f.x, 0, z); f.v.rotation.y = f.dir > 0 ? -Math.PI / 2 : Math.PI / 2; f.v.userData.walk(t); });

    // hook lane
    laneFolk.forEach((f, k) => { const x = -60 + (((f.x0 + 60 + f.dir * t * 1.5) % 160) + 160) % 160; f.v.position.set(x, 0, f.z); f.v.rotation.y = f.dir > 0 ? 0 : Math.PI; f.v.userData.walk(t * 1.2); f.v.userData.body.rotation.z = -0.2; });
    { const x = -14 + t * 2.0; puller.position.set(x, 0, LZ - 0.7); puller.userData.walk(t); puller.userData.body.rotation.z = -0.3; sledge.position.set(x - 2.0, 0, LZ - 0.7); }

    // farmer (S1-S2): walks to the door
    farmer.visible = si === 1 || si === 2;
    if (farmer.visible) { const k = clamp((t - T0(1)) / (T1(2) - T0(1))); farmer.position.set(lerp(6, 1.6, k), 0, L / 2 + 2.2); farmer.rotation.y = Math.PI; farmer.userData.walk(t, si === 1); if (si === 2) farmer.userData.arms[0].rotation.z = t > wLeaks - 0.4 ? -2.6 + Math.sin(t * 9) * 0.3 : 0; }
    tFarmer.userData.arms[0].rotation.z = -0.5 + Math.sin(t * 2) * 0.2;

    // roof crowd (S14)
    crowd.forEach((v, k) => {
      v.visible = si === 14;
      if (!v.visible) return;
      if (k < 16) {
        const sl = k % 4 === 3 ? slopeW : slopeE, row = k % 8, zc = -7.5 + Math.floor(k / 2) * 2.0;
        const fpos = 0.18 + (row % 4) * 0.2;
        tmpV.set(sl.s * (sl.len / 2 - fpos * sl.len), BOARD + ROWT, zc); sl.piv.updateMatrixWorld(); sl.piv.localToWorld(tmpV);
        const rise = prog(t, wClimb - 0.6 + (k % 6) * 0.12, 0.5, ease.out);
        v.position.set(tmpV.x + sl.s * 0.1, tmpV.y - (1 - rise) * 1.5, tmpV.z); v.rotation.y = sl.s > 0 ? Math.PI : 0; v.userData.body.rotation.z = -0.55;
        v.userData.arms.forEach((a, i) => (a.rotation.z = -1.2 + Math.sin(t * 8 + k + i * 2) * 0.6));
      } else {
        const j = k - 16; v.position.set(8.2 + (j % 3) * 1.2, 0, -7 + j * 1.5); v.rotation.y = Math.PI; v.userData.walk(t * 0.8, true); v.userData.arms[0].rotation.z = -1.8 + Math.sin(t * 6 + j) * 0.4;
      }
    });
    ladders.forEach(l => (l.visible = si === 14 || si === 15));
    pile.visible = si === 14 || si === 15;
    chain.forEach(v => (v.visible = si === 15));
    roofer.visible = si === 15;
    // bundles passed along the chain (S14 + S15)
    const H = [[10.6, 1.0, CHZ], [9.3, 1.25, CHZ - 0.2], [8.0, 1.25, CHZ - 0.2], [6.6, 2.4, CHZ], [5.6, 3.7, CHZ]];
    bundles.forEach((b, k) => {
      b.visible = si === 14 || (si === 15 && t < wHanded - 0.6);
      const per = 2.4, f = ((t / per + k / bundles.length) % 1) * (H.length - 1), i0 = Math.floor(f), u = f - i0;
      const A = H[i0], B = H[Math.min(H.length - 1, i0 + 1)];
      b.position.set(lerp(A[0], B[0], u), lerp(A[1], B[1], u) + Math.sin(u * Math.PI) * 0.25, lerp(A[2], B[2], u)); b.rotation.set(0, Math.PI / 2, 0);
      if (si === 14) b.position.z += -5 + (k % 3) * 5;
    });
    chain.forEach((v, k) => { v.userData.arms.forEach((a, i) => (a.rotation.z = -1.4 + Math.sin(t * 5.2 + k * 1.2 + i) * 0.5)); v.userData.body.rotation.y = Math.sin(t * 5.2 + k) * 0.3; });
    if (si === 15) {
      tmpV.set(slopeE.len / 2 - 1.3, BOARD + ROWT, CHZ + 1.0); slopeE.piv.updateMatrixWorld(); slopeE.piv.localToWorld(tmpV);
      roofer.position.set(tmpV.x + 0.2, tmpV.y - 0.2, tmpV.z + 1.2); roofer.rotation.y = 0; roofer.userData.body.rotation.z = -0.5;
      roofer.userData.arms.forEach((a, i) => (a.rotation.z = -1.6 + Math.sin(t * 6 + i) * 0.4));
    }
  });

  // ---------------- Gus ----------------
  const FP = new THREE.Vector3(9.6, 0, 11.2);   // fence post for the final shot
  const fpost = kit.box(scene, [0.3, 1.25, 0.3], 0x5a4230, [FP.x, 0, FP.z]);
  const fcap = kit.box(scene, [0.46, 0.14, 0.46], 0xf4f6f9, [FP.x, 1.25, FP.z]);
  const fenceH = []; for (let k = 1; k < 8; k++) { fenceH.push({ p: [FP.x, 0.62, FP.z - k * 1.6], s: [0.2, 1.2, 0.2], c: 0x5a4230 }); fenceH.push({ p: [FP.x - k * 1.6, 0.62, FP.z], s: [0.2, 1.2, 0.2], c: 0x5a4230 }); }
  for (const y of [0.45, 0.95]) { fenceH.push({ p: [FP.x, y, FP.z - 5.6], s: [0.08, 0.08, 11.2], c: 0x6a4e38 }); fenceH.push({ p: [FP.x - 5.6, y, FP.z], s: [11.2, 0.08, 0.08], c: 0x6a4e38 }); }
  const fenceM = instBoxes(scene, kit.mat(0xffffff, { unique: true }), fenceH);
  const GTOP = new THREE.Vector3(FP.x, 1.32, FP.z);
  const gq = new THREE.Quaternion(), gq2 = new THREE.Quaternion(), up0 = new THREE.Quaternion();
  const gusHead = new THREE.Vector3();
  const tuft = new THREE.Group(); slopeE.piv.add(tuft); tuft.visible = false;
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.32, 5), vThatch); m.position.set(Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2); m.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); tuft.add(m); }
  on(t => {
    const si = curSi;
    gus.visible = false; tuft.visible = false;
    fpost.visible = fcap.visible = fenceM.visible = si >= 16 || si <= 2;
    if (si === 15) {
      gus.visible = true; gus.quaternion.identity(); gus.rotation.set(0, 0, 0);
      const H1 = new THREE.Vector3(9.3, 0, CHZ + 0.35);
      const tPick = wHanded - 0.45;
      if (t < tPick) {
        // waddles into the chain and stands in line like he's helping
        const k = prog(t, T0(15) - 0.1, Math.max(0.6, wChain - T0(15) + 0.2), ease.out);
        gus.position.set(lerp(12.0, H1.x, k), 0, lerp(CHZ + 2.6, H1.z, k));
        gus.rotation.y = k < 0.98 ? Math.atan2(-(H1.z - (CHZ + 2.6)), H1.x - 12.0) : Math.PI + Math.sin(t * 5) * 0.1;
        gus.position.y = Math.abs(Math.sin(t * 12)) * 0.05 * (k < 0.98 ? 1 : 0.4);
        gus.userData.flap(t, false);
      } else {
        // picked up and handed along: H1 -> hands 2 -> ladder top -> roof spot (embedded, pointing out of the thatch)
        tmpV.set(slopeE.len / 2 - 2.4, BOARD + ROWT - 1.0 * GS, CHZ - 0.4); slopeE.piv.updateMatrixWorld();
        const R = tmpV.clone(); slopeE.piv.localToWorld(R);
        const pts = [[H1.x, 0, H1.z], [9.2, 1.4, CHZ - 0.1], [7.9, 1.5, CHZ - 0.1], [6.6, 2.6, CHZ + 0.1], [5.5, 3.9, CHZ], [R.x, R.y, R.z]];
        const k = prog(t, tPick, Math.max(1.2, wThatched - tPick), ease.inOut) * (pts.length - 1);
        const i0 = Math.min(pts.length - 2, Math.floor(k)), u = k - i0, A = pts[i0], B = pts[i0 + 1];
        gus.position.set(lerp(A[0], B[0], u), lerp(A[1], B[1], u) + Math.sin(u * Math.PI) * 0.2, lerp(A[2], B[2], u));
        const emb = clamp(k - (pts.length - 2));
        slopeE.piv.getWorldQuaternion(gq);
        up0.setFromEuler(new THREE.Euler(0, Math.PI, Math.sin(t * 14) * 0.25 * (1 - emb)));
        gus.quaternion.copy(up0).slerp(gq, emb);
        if (emb >= 1) { const w = Math.sin((t - wThatched) * 9) * 0.18 * Math.exp(-(t - wThatched) * 0.6); gq2.setFromEuler(new THREE.Euler(w, 0, w * 0.5)); gus.quaternion.multiply(gq2); }
        gus.userData.flap(t, emb < 1 && k > 0.3);
        tuft.visible = emb > 0.6; if (tuft.visible) { tuft.position.set(slopeE.len / 2 - 2.4 + 0.25, BOARD + ROWT + 0.02, CHZ - 0.4); kit.popScale(tuft, ease.back(clamp((emb - 0.6) / 0.4))); }
      }
      gus.updateMatrixWorld(); gusHead.set(0.7, 1.25, 0).applyMatrix4(gus.matrixWorld);
    } else if (si === 18) {
      gus.visible = true; gus.quaternion.identity();
      const k = prog(t, T0(18) - 0.1, 0.45, ease.out);
      gus.position.set(GTOP.x + lerp(-0.3, 0, k), GTOP.y + lerp(0.12, 0, k) - Math.sin(k * Math.PI) * 0.08, GTOP.z + lerp(0.1, 0, k));
      gus.rotation.set(0, -0.42 + Math.sin(t * 2.2) * 0.06, 0);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y = GTOP.y + Math.abs(Math.sin(t * 3.2)) * 0.012;
    }
    kit.popScale(bGus, t >= BG.a && t < BG.b ? popK(t, BG.a, 0.3) : 0);
    bGus.position.copy(gusHead).add(new THREE.Vector3(0.15, 0.62, 0.3));
    kit.popScale(bNext, t >= BN.a ? popK(t, BN.a, 0.3) : 0);
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    const snowOn = curSi <= 2 || curSi === 6 || curSi >= 16;
    snow.visible = snowOn;
    if (snowOn) {
      const c = new THREE.Vector3(); cam.getWorldDirection(c); c.multiplyScalar(curSi === 0 ? 3.5 : curSi === 18 ? 4.5 : 6).add(cam.position);
      snow.userData.update(t, c, curSi === 0 ? 8 : curSi === 18 ? 7 : 14, curSi === 0 ? 0.9 : curSi === 18 ? 0.6 : 1.0, curSi === 0 ? [-13, -2.2, 1.5] : curSi === 6 ? [6, -1.5, 0] : [0.8, -1.3, 0.3], 0.5);
    }
    if (curSi === 18) {
      // Next? bubble beside Gus, below the caption band
      _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
      bNext.position.copy(gus.position).addScaledVector(_r, 0.42).addScaledVector(_u, 0.1);
      if (DEBUG_GUS) {
        const b = new THREE.Box3().setFromObject(gus), pts = [];
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z).project(cam));
        const hd = new THREE.Vector3(0.68, 1.47, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bc = new THREE.Vector3(0, 0.6, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bodyPts = [[-1.05, 0.62, 0], [1.1, 1.17, 0], [0, 0.6, 0.46], [0, 0.6, -0.46], [0.68, 1.47, 0]].map(q => new THREE.Vector3(...q).applyMatrix4(gus.matrixWorld).project(cam)); const xs = bodyPts.map(p => p.x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  // S0 hook: fast low run down the snowy lane, fence posts whipping past
  dir.follow(0, (t, u) => { const x = -44 + t * 17; const yaw = 0.1 + Math.sin(t * 1.6) * 0.22; return { pos: [x, 1.05 + Math.sin(t * 3.1) * 0.1, LZ + 1.0], look: [x + 6 * Math.cos(yaw), 0.95, LZ + 1.0 + 6 * Math.sin(yaw)] }; });
  // S1-S2 the naive farmhouse: orbit in while the snow piles up
  dir.follow(T0(1), (t, u) => {
    const k = clamp((t - T0(1)) / (T1(2) - T0(1)));
    const a = lerp(1.45, 0.3, k), R = lerp(23, 24, k);
    return { pos: [Math.sin(a) * R, lerp(3.2, 7.5, k), Math.cos(a) * R], look: [0, lerp(2.2, 3.0, k), 0] };
  });
  // S3 roof tilts up: south-east view of the gable forming
  dir.follow(T0(3), (t, u) => { const a = lerp(1.3, 0.15, u), R = lerp(22, 18, u); return { pos: [Math.sin(a) * R, lerp(2.5, 6.5, u), 6 + Math.cos(a) * R], look: [1.0, lerp(3.5, 6.5, u), 2] }; });
  // S4 snow slides off: low beside the east eave looking up the slope
  dir.follow(T0(4), (t, u) => ({ pos: seg([21, 2.2, 19], [15, 4.4, 3], u), look: seg([3, 5.0, 1], [2.5, 5.8, -2], u) }));
  // S5 thatch rows stack: orbit around the ridge
  dir.follow(T0(5), (t, u) => { const a = lerp(0.45, 1.05, u), R = lerp(25, 21, u); return { pos: [Math.sin(a) * R, lerp(7.5, 9.5, u), Math.cos(a) * R], look: [0, lerp(6.0, 6.8, u), 0] }; });
  // S6 cutaway: the frame gets shoved around (camera shake)
  dir.follow(T0(6), (t, u) => { const sh = Math.sin(t * 37) * 0.06 + Math.sin(t * 23) * 0.05; return { pos: [lerp(17, 14, u) + sh, lerp(7, 6.2, u) + sh, lerp(11, 6, u)], look: [0, 6 + sh * 0.5, 0] }; });
  // S7 close on the lashed apex joint, then pull back as the frame flexes
  dir.follow(T0(7), (t, u) => { const k = ease.inOut(clamp((t - wFlex + 0.9) / 1.4)); return { pos: seg([lerp(5.6, 4.4, u), RIDGE60 - 2.0, ZJ - lerp(3.6, 2.8, u)], [9, 8.5, ZJ + 6.5], k), look: seg([0, RIDGE60 - 0.2, ZJ], [0, 6.5, 1], k) }; });
  // S8 over the tiny terraces, then sweep to the attic floors
  dir.follow(T0(8), (t, u) => { const k = ease.inOut(clamp((t - wFields - 0.2) / 1.5)); return { pos: seg([-11, 7.5, 13], [13.5, 7.5, 9], k), look: seg([-22, 2.0, 1], [0, 6.0, 0], k) }; });
  // S9-S10 from the hearth up through the slatted floors, then out to the soot-dark frame
  dir.follow(T0(9), (t, u) => {
    const k = clamp((t - T0(9)) / (T1(10) - T0(9)));
    const k1 = ease.inOut(clamp(k / 0.5)), k2 = ease.inOut(clamp((k - 0.52) / 0.48));
    const p1 = seg([5.2, 1.5, 5.8], [6.8, 8.0, 6.0], k1), l1 = seg([0, 0.9, 1.0], [0, 7.2, 0.5], k1);
    return { pos: seg(p1, [15, 9, 11], k2), look: seg(l1, [0, 6.8, 0], k2) };
  });
  // S11 aerial: every house turns to line up with the valley
  dir.follow(T0(11), (t, u) => { const a = lerp(1.05, -0.2, u), R = lerp(56, 40, u); return { pos: [Math.sin(a) * R, lerp(46, 34, u), Math.cos(a) * R], look: [-2, 0, lerp(4, -4, u)] }; });
  // S12 from the south along the valley: wind past the gables, sun across both slopes
  dir.follow(T0(12), (t, u) => ({ pos: seg([11.2, 2.2, 47], [3.5, 6.5, 20], u), look: seg([-2, 6.0, -10], [0, 8.5, -12], u) }));
  // S13-S14 close on the weathered eave, then pull back to the crowd re-thatching
  dir.follow(T0(13), (t, u) => {
    const k = clamp((t - T0(13)) / (T1(14) - T0(13))), k2 = ease.inOut(clamp((k - 0.46) / 0.54));
    const p1 = seg([21, 3.5, 18], [13, 7.0, 7], clamp(k / 0.46));
    return { pos: seg(p1, [23, 8, 16], k2), look: seg([2, 6.0, 0], [2, 5.5, 0], k2) };
  });
  // S15 Gus gag: alongside the chain, then tilt up to the roof
  dir.follow(T0(15), (t, u) => { const k = ease.inOut(clamp((t - wHanded + 0.3) / 1.6)); const k2 = ease.inOut(clamp((t - wThatched + 0.15) / 1.0)); return { pos: seg(seg([13.5, 2.0, 9.5], [10.8, 4.0, 8.8], k), [6.9, 5.9, 4.9], k2), look: seg(seg([9.3, 0.9, CHZ], [6.6, 3.3, CHZ], k), [4.75, 5.95, CHZ - 0.4], k2) }; });
  // S16 rising over the snowy village
  dir.follow(T0(16), (t, u) => ({ pos: seg([38, 7, 56], [30, 30, 44], u), look: seg([0, 6, 0], [-4, 2, -8], u) }));
  // S17 golden hero
  dir.follow(T0(17), (t, u) => { const a = lerp(0.95, 0.35, u), R = lerp(34, 24, u); return { pos: [Math.sin(a) * R, lerp(8, 5.5, u), Math.cos(a) * R], look: [0, lerp(7, 6.5, u), 0] }; });
  // S18 Gus on the fence post, camera gliding in alongside
  const gc = new THREE.Vector3(GTOP.x, GTOP.y + 0.6 * GS, GTOP.z);
  dir.follow(T0(18), (t, u) => {
    const a = lerp(0.5, 0.3, u), d = lerp(2.55, 2.48, u);
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.5, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.06, -0.53) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wSnow0, wTwo, wSags, w60, wSlides, wThatch5, wQuakes, wNails, wFlex, wSilk, wDry, wInsects, wNorth, wTwenty, wHundred, wThatched, wWorld, T0(17) + 0.5].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wSags, type: 'thud' }, { t: wSlides + 0.6, type: 'thud' }, { t: wSlides + 0.9, type: 'thud' }, { t: wQuakes, type: 'thud' }, { t: wThatched, type: 'thud' },
    { t: BG.a, type: 'pop' }, { t: BN.a, type: 'pop' }, { t: w60, type: 'ding' }, { t: wNails, type: 'ding' }, { t: wNorth, type: 'ding' }, { t: T0(17) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

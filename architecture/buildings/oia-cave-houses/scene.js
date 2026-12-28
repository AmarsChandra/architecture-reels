// Oia cave houses — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// The caldera centre is at (0,0,R); the town sits on the north rim around u = 0, facing the sea (+z).
import { R, TOP, TIER, NT, YT, TW, sm, W, rotAt, town, topAt, Fbase, F, calderaMesh, inst, setI, vaultGeo, windmill, gulls } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const yTier = k => YT + k * TIER;
  const faceZ = (u, y) => W(u, y, Fbase(u, y)).z;

  // ---------------- sea + caldera ----------------
  camera.far = 9000; camera.updateProjectionMatrix();
  const sea = kit.water(scene, [9000, 9000], [0, 0, R]);
  sea.material = M(P.water, { roughness: 0.3, metalness: 0.1 });
  const cal = calderaMesh(); scene.add(cal);
  const calMat = cal.material;
  // the young volcanic islet in the middle of the bowl
  const islet = new THREE.Mesh(new THREE.IcosahedronGeometry(110, 1), M(0x3e3633, { roughness: 1, flatShading: true }));
  islet.scale.set(1.3, 0.28, 1); islet.position.set(40, -6, R + 60); islet.castShadow = islet.receiveShadow = true; scene.add(islet);
  // whitecaps near the cliff foot
  const rW = rng(12), capsL = [];
  for (let n = 0; n < 2600; n++) {
    const u = -330 + rW() * 660, dd = -(TOP * 0.32) - 4 - Math.pow(rW(), 1.6) * 160;
    const p = W(u, 0.08, dd); capsL.push({ p, s: [1.4 + rW() * 3.4, 0.12, 0.4 + rW() * 0.5], r: rotAt(u) + rW() * 0.5, ph: rW() * 6 });
  }
  const capMesh = inst(scene, M(0xeaf6fb), capsL.length, null, false);
  capsL.forEach((o, i) => setI(capMesh, i, o.p, o.s, o.r));
  // fallen pumice boulders along the cliff foot
  const bouL = [];
  for (let n = 0; n < 1400; n++) { const u = -320 + rW() * 520, dd = F(u, 0) - rW() * 6; bouL.push({ p: W(u, -0.3 + rW() * 0.6, dd), s: [1 + rW() * 2.4, 0.8 + rW() * 1.8, 1 + rW() * 2.4], r: rW() * 3, c: [0x3f3a37, 0x5a4b44, 0x8a8076, 0xcfc6b8][Math.floor(rW() * 4)] }); }
  const bou = inst(scene, M(0xffffff, { flatShading: true }), bouL.length, new THREE.IcosahedronGeometry(0.7, 0));
  { const cc = new THREE.Color(); bouL.forEach((o, i) => { setI(bou, i, o.p, o.s, o.r); bou.setColorAt(i, cc.set(o.c)); }); bou.instanceColor.needsUpdate = true; }
  // boats crossing the caldera
  const boats = [];
  const boat = (col, big = 1) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [8 * big, 1.6, 3 * big], col, [0, -0.7, 0]); kit.box(g, [2.6 * big, 1.4, 2.4 * big], 0xffffff, [1.6 * big, 0.9, 0]); const wk = kit.box(g, [14 * big, 0.05, 2.2 * big], 0xe8f4fa, [-11 * big, -0.75, 0]); wk.castShadow = false; return g; };
  for (let n = 0; n < 8; n++) boats.push({ g: boat([0xffffff, 0x2f6fa8, 0xe8e2d0, 0x3d8a6a, 0xd2553e, 0xf2c14e, 0xffffff, 0x2f6fa8][n], n === 6 ? 3.2 : 1), a0: n * 0.8, rr: 520 - (n % 4) * 40 - (n === 6 ? 120 : 0), w: (n % 2 ? 1 : -1) * (0.012 + n * 0.002) });
  const gullUpd = gulls(scene, kit, 26, rng(4), 0, 60, 40); on(gullUpd);

  // ---------------- the town ----------------
  const rH = rng(21);
  const COLS = [0xf7f5ef, 0xf7f5ef, 0xf4f1ea, 0xf7f5ef, 0xf1ede4, 0xe9b872, 0xe6a493, 0xf7f5ef, 0xd9a35c, 0xf7f5ef, 0xf3e3c6];
  const DOORS = [0x2f6fa8, 0x3a7fc4, 0x3d8a6a, 0x6b4a2e, 0x2f6fa8, 0x8a3b2e];
  const HERO_K = 4, HERO_U = 0;
  const houses = [], stairs = [];
  for (let k = 0; k < NT; k++) {
    let u = -TW + 4 + (k % 2) * 3.5;
    while (u < TW - 4) {
      const w = 5 + rH() * 3.2;
      const uc = u + w / 2;
      const isHero = k === HERO_K && Math.abs(uc - HERO_U) < 6;
      if (k === HERO_K && uc > HERO_U - 9 && uc < HERO_U + 9 && !isHero) { u += 1.2; continue; }
      if (isHero) { u = HERO_U + 3.6 + 0.8; continue; }
      if (rH() < 0.11 && Math.abs(uc) < TW - 10) { stairs.push({ k, u: u + 1.2 }); u += 2.8; continue; }
      if (rH() < 0.06) { u += 2 + rH() * 3; continue; }
      const y = yTier(k), front = Fbase(uc, y) - 0.25;
      houses.push({ k, u: uc, w, y, front, c: COLS[Math.floor(rH() * COLS.length)], dc: DOORS[Math.floor(rH() * DOORS.length)], cap: rH() < 0.45, ph: rH() });
      u += w + 0.35 + (rH() < 0.3 ? 0.8 : 0);
    }
  }
  const HD = 9;                                   // house box depth (most of it buried)
  const hBodyM = M(0xffffff, { transparent: true }), hCapM = M(0xffffff), doorM = M(0xffffff), winM = M(0x2a3440), parM = M(0xf4f1ea);
  const NH = houses.length;
  const hBody = inst(scene, hBodyM, NH), hCap = inst(scene, hCapM, NH, vaultGeo()), hDoor = inst(scene, doorM, NH, null, false), hWin = inst(scene, winM, NH * 2, null, false);
  const hPar = inst(scene, parM, NH, null, true);
  const col = new THREE.Color();
  houses.forEach((o, i) => { hBody.setColorAt(i, col.set(o.c)); hCap.setColorAt(i, col.set(o.c)); hDoor.setColorAt(i, col.set(o.dc)); hPar.setColorAt(i, col.set(0xf4f1ea)); });
  hBody.instanceColor.needsUpdate = hCap.instanceColor.needsUpdate = hDoor.instanceColor.needsUpdate = true;
  // local offset helper: (along, up, out) from a house front-centre
  const loc = (o, along, up, out) => W(o.u + along, o.y + up, o.front - out);
  const setHouse = (i, o, k, tint = null) => {
    const s = Math.max(1e-3, k), r = rotAt(o.u), hh = TIER - 0.12;
    setI(hBody, i, loc(o, 0, hh * s / 2, -HD / 2), [o.w * s, hh * s, HD * s], r);
    if (o.cap) setI(hCap, i, loc(o, 0, hh * s, -1.6), [o.w * 0.92 * s, 1.1 * s, 3.2 * s], r);
    else setI(hCap, i, loc(o, 0, hh * s, 0), [1e-3, 1e-3, 1e-3], r);
    setI(hDoor, i, loc(o, -o.w * 0.18, 1.0 * s, 0.06), [1.1 * s, 2.0 * s, 0.12 * s], r);
    setI(hWin, i * 2, loc(o, o.w * 0.22, 2.2 * s, 0.06), [0.9 * s, 0.9 * s, 0.12 * s], r);
    setI(hWin, i * 2 + 1, loc(o, -o.w * 0.18, 3.25 * s, 0.06), [0.5 * s, 0.4 * s, 0.12 * s], r);
    setI(hPar, i, loc(o, 0, hh * s + 0.35 * s, 0.1), [o.w * s, 0.7 * s, 0.3 * s], r);
    if (tint != null) { hBody.setColorAt(i, col.set(tint)); hCap.setColorAt(i, col); }
  };
  // stairs between houses: small steps climbing to the tier above
  const stepL = [];
  stairs.forEach(st => { const y = yTier(st.k); for (let n = 0; n < 7; n++) { const yy = y + n * (TIER / 7), f = Fbase(st.u, yy) - 0.6; stepL.push({ p: W(st.u, yy + 0.2, f - 0.2), s: [1.6, 0.4, 1.6], r: rotAt(st.u), k: st.k }); } });
  const stepM = inst(scene, M(0xe8e2d6), stepL.length);
  // terrace paving strips (each tier's path runs along the roofs of the tier below)
  const paveL = [];
  for (let k = 1; k < NT; k++) for (let u = -TW + 2; u < TW - 2; u += 4) { const y = yTier(k); paveL.push({ p: W(u + 2, y - 0.08, Fbase(u + 2, y) + 0.4), s: [4.05, 0.16, 3.6], r: rotAt(u + 2), k }); }
  const paveM = inst(scene, M(0xebe5d9), paveL.length, null, false);
  // churches with blue domes (scenery only)
  const domes = [];
  [[7, -38], [3, 46], [9, 22]].forEach(([k, u], n) => {
    const y = yTier(k), f = Fbase(u, y) - 0.4;
    const g = new THREE.Group(); g.position.copy(W(u, y, f)); g.rotation.y = rotAt(u); scene.add(g);
    kit.box(g, [6, 4.6, 6], 0xf7f5ef, [0, 0, -3]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.4, 14), kit.mat(0xf7f5ef)); drum.position.set(0, 5.3, -3); drum.castShadow = true; g.add(drum);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x2f6fbf, { roughness: 0.5 })); dm.position.set(0, 6, -3); dm.castShadow = true; g.add(dm);
    kit.box(g, [1.6, 4, 1.6], 0xf7f5ef, [2.4, 4.6, -0.6]); kit.box(g, [0.8, 1.1, 1.7], 0x2a3440, [2.4, 6.6, -0.6]);
    g.visible = false; domes.push({ g, k });
  });
  // windmills on the west tip of the rim
  const mills = [[-112, 10], [-124, 24], [-102, 34]].map(([u, dd]) => { const top = topAt(u); return windmill(kit, scene, W(u, top - 0.5, Fbase(u, top) + dd), rotAt(u)); });
  // people strolling the terrace paths
  const strollers = [];
  for (let n = 0; n < 46; n++) { const k = 1 + (n % (NT - 1)); const p = kit.person(scene, [0, 0, 0], 1); p.visible = false; strollers.push({ p, k, u0: -TW + ((n * 37) % (2 * TW)), v: (n % 3 ? 1 : -1) * (0.9 + (n % 4) * 0.25) }); }

  // ---------------- naive timber village (sentences 2-3) ----------------
  const naive = [], beamM = M(0x8a5a32), naiveWallM = M(0xd8c9ad, { transparent: true });
  const ztop = faceZ(0, TOP);
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); const x = -42 + n * 13 + (n % 2) * 2, z = ztop - 14 - (n % 3) * 13; g.position.set(x, TOP - 0.5, z); g.rotation.y = (n % 3 - 1) * 0.12; scene.add(g);
    const posts = []; for (const [a, b] of [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]]) posts.push(kit.box(g, [0.45, 4.4, 0.45], 0, [a, 0, b], { material: beamM }));
    const walls = kit.box(g, [6, 4, 5], 0, [0, 0, 0], { material: naiveWallM });
    const beams = []; for (let b = -2; b <= 2; b++) beams.push(kit.box(g, [7.6, 0.4, 0.45], 0, [0, 4.2, b * 1.2], { material: beamM }));
    const roof = kit.box(g, [6.6, 0.35, 5.8], 0xb9a98c, [0, 4.6, 0]);
    naive.push({ g, posts, walls, beams, roof, n });
  }
  // vines and scrub on the plateau behind the rim
  const scrubL = [], rS = rng(31);
  for (let n = 0; n < 900; n++) { const u = -200 + rS() * 400, dd = Fbase(u, TOP) + 6 + rS() * 150; if (Math.abs(u + 112) < 22 && dd < Fbase(u, TOP) + 45) continue; scrubL.push({ p: W(u, topAt(u) - 0.3, dd), s: [1.2 + rS() * 1.4, 0.7 + rS() * 0.6, 1.2 + rS() * 1.4], r: rS() * 3, c: rS() < 0.6 ? 0x7f8f48 : 0x9a8a5a }); }
  const scrub = inst(scene, M(0xffffff, { flatShading: true }), scrubL.length, new THREE.IcosahedronGeometry(0.6, 0));
  scrubL.forEach((o, i) => { setI(scrub, i, o.p, o.s, o.r); scrub.setColorAt(i, col.set(o.c)); }); scrub.instanceColor.needsUpdate = true;
  // the lone timber boat
  const tBoat = boat(0x2f6fa8, 1.2); const tBeam = kit.box(tBoat, [10, 0.5, 0.6], 0, [-1, 0.4, 0], { material: beamM }); kit.person(tBoat, [3, 0.1, 0.6], 1.1);
  tBoat.visible = false;

  // ---------------- hero cave house ----------------
  const HY = yTier(HERO_K), HZ = faceZ(HERO_U, HY) + 0.25;   // front floor centre (u = 0 -> world axes)
  const hero = new THREE.Group(); hero.position.set(0, HY, HZ); scene.add(hero);
  const HW_ = 5.4, RAD = 2.1, SPR = 1.9, DEP = 10;
  // ledge in front (later the roof of the house below)
  const ledgeM = M(0xe3d9c6, { transparent: true });
  kit.box(hero, [14, 0.6, 4.2], 0, [0, -0.6, 2.1], { material: ledgeM });
  // layered rock plug (sentence 4) with the dig hole (sentence 5)
  const plug = new THREE.Group(); hero.add(plug);
  const LAYC = [0x6d625b, 0x9b5a3f, 0xb99d74, 0x7b7169, 0xcdbf9f, 0xe2d8c0];
  const layers = LAYC.map((c, n) => kit.box(plug, [HW_ + 1.6, 0.76, 3.6], c, [0, n * 0.76, -1.8 + 0.3]));
  const holeShape = new THREE.Shape(); holeShape.moveTo(-RAD, 0); holeShape.lineTo(RAD, 0); holeShape.lineTo(RAD, SPR); holeShape.absarc(0, SPR, RAD, 0, Math.PI, false); holeShape.lineTo(-RAD, 0);
  const hole = new THREE.Mesh(new THREE.ShapeGeometry(holeShape, 16), new THREE.MeshBasicMaterial({ color: 0x1c1512 })); hole.position.set(0, 0.02, 0.33); plug.add(hole);
  const ashFall = []; for (let n = 0; n < 60; n++) { const m = kit.box(hero, [0.18, 0.18, 0.18], 0, [0, 0, 0], { material: M(n % 3 ? 0xcfc6b8 : 0x8d8279) }); m.visible = false; ashFall.push({ m, x: (rH() - 0.5) * 9, z: -2 + rH() * 3.5, ph: rH() }); }
  const rubble = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + rH() * 0.2, 0), M(LAYC[n % 6])); m.castShadow = true; hero.add(m); m.visible = false; rubble.push({ m, a: (rH() - 0.5) * 2.2, v: 3 + rH() * 3, ph: rH() }); }
  const rubPile = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1, 9), M(0xa89a86, { flatShading: true })); rubPile.position.set(4.6, 0, 2.2); hero.add(rubPile); rubPile.visible = false;
  const diggers = [-1.2, 1.3].map((x, n) => { const p = kit.person(hero, [x, 0, 1.4], 1.15); p.rotation.y = Math.PI / 2; const arm = new THREE.Group(); arm.position.set(0, 1.25, 0); p.add(arm); kit.box(arm, [0.12, 1.3, 0.12], 0x6d4c30, [0, 0, 0.0]).position.set(0.35, 0.3, 0); kit.box(arm, [0.7, 0.14, 0.14], 0x5d6066, [0.35, 1.25, 0]); p.userData.arm = arm; p.visible = false; return p; });
  // built front block (sentence 6) with door, windows and curved parapet
  const front = new THREE.Group(); hero.add(front);
  const frontM = M(0xd8c3a0, { transparent: true, emissive: 0xff5a1a, emissiveIntensity: 0 });
  const fBody = kit.box(front, [HW_, TIER - 0.12, 3.2], 0, [0, 0, -1.6], { material: frontM });
  const fCap = new THREE.Mesh(vaultGeo(), frontM); fCap.scale.set(HW_ * 0.92, 1.1, 3.2); fCap.position.set(0, TIER - 0.12, -1.6); fCap.castShadow = true; front.add(fCap);
  const fDoor = kit.box(front, [1.2, 2.1, 0.14], 0x2f6fa8, [-1.0, 0, 0.02]);
  const fWin = kit.box(front, [1.0, 1.0, 0.14], 0x2a3440, [1.3, 1.5, 0.02]);
  const fWin2 = kit.box(front, [0.55, 0.45, 0.14], 0x2a3440, [-1.0, 3.0, 0.02]);
  const whiteSheet = kit.box(front, [HW_ + 0.04, TIER - 0.1, 0.06], 0xf7f5ef, [0, 0, 0.06]);
  const whiteCap = new THREE.Mesh(vaultGeo(), M(0xf7f5ef)); whiteCap.scale.set(HW_ * 0.93, 1.12, 0.1); whiteCap.position.set(0, TIER - 0.12, 0.06); front.add(whiteCap);
  const painter = kit.person(hero, [0, 0, 1.0], 1.1); painter.visible = false;
  const brush = kit.box(painter, [0.14, 1.4, 0.14], 0x8a5a32, [0.4, 1.0, 0.2]); kit.box(brush, [0.5, 0.25, 0.3], 0xffffff, [0, 0.6, 0]);
  // interior (x-ray)
  const inner = new THREE.Group(); hero.add(inner); inner.visible = false;
  const inM = M(0xf1e6cf, { side: THREE.DoubleSide });
  kit.box(inner, [RAD * 2, 0.2, DEP], 0, [0, -0.1, -DEP / 2], { material: inM });
  kit.box(inner, [0.25, SPR, DEP], 0, [-RAD - 0.12, 0, -DEP / 2], { material: inM });
  kit.box(inner, [0.25, SPR, DEP], 0, [RAD + 0.12, 0, -DEP / 2], { material: inM });
  const backW = kit.box(inner, [RAD * 2, SPR + RAD, 0.25], 0, [0, 0, -DEP], { material: inM });
  const flatCeil = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * RAD, SPR + 0.8, -DEP / 2); inner.add(g); kit.box(g, [RAD, 0.35, DEP], 0xcfbf9f, [-s * RAD / 2, 0, 0]); return g; });
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD, DEP, 18, 1, true, -Math.PI / 2, Math.PI), M(0xe9dcc0, { side: THREE.DoubleSide }));
  vault.rotation.x = Math.PI / 2; vault.position.set(0, SPR, -DEP / 2); inner.add(vault);
  const family = [kit.person(inner, [-0.9, 0, -4], 1), kit.person(inner, [0.8, 0, -6], 0.8)];
  kit.box(inner, [1.4, 0.7, 2.2], 0x7a4a2a, [1.2, 0, -8]);                    // bed
  kit.box(inner, [1.2, 0.8, 0.8], 0x8a6a4a, [-1.3, 0, -6.5]);                  // table
  const chunks = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + rH() * 0.18, 0), M(0xb9a98c)); m.castShadow = true; inner.add(m); chunks.push({ m, x: (rH() - 0.5) * 3.4, z: -1 - rH() * 8, ph: rH() * 0.6 }); }
  // load-path arrows following the arch into the walls
  const arrowM = M(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const arrows = []; for (let n = 0; n < 10; n++) { const g = new THREE.Group(); inner.add(g); const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 8), arrowM); g.add(c); const r2 = kit.box(g, [0.11, 0.6, 0.11], 0, [0, -0.6, 0], { material: arrowM }); arrows.push({ g, side: n % 2 ? 1 : -1, ph: (n >> 1) / 5 }); }
  // cistern under the floor + roof grooves + rain drops
  const cisWallM = M(0xcfc3ae, { transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  const cis = new THREE.Group(); hero.add(cis); cis.visible = false;
  kit.box(cis, [3.8, 3.2, 6], 0, [0, -3.8, -5], { material: cisWallM });
  const cisWater = kit.box(cis, [3.5, 1, 5.7], 0, [0, -3.7, -5], { material: M(0x3fa9ff, { emissive: 0x1f7fe0, emissiveIntensity: 0.9 }) });
  const grooveM = M(0x5fb3e8, { emissive: 0x2a7fc0, emissiveIntensity: 0.9 });
  const grooves = new THREE.Group(); hero.add(grooves); grooves.visible = false;
  for (const x of [-1.8, 0, 1.8]) kit.box(grooves, [0.22, 0.12, 3.3], 0, [x * 0.8, TIER + 0.05 - Math.abs(x) * 0.18, -1.6], { material: grooveM });
  kit.box(grooves, [HW_ * 0.8, 0.14, 0.24], 0, [0, TIER - 0.55, 0.12], { material: grooveM });
  kit.box(grooves, [0.24, TIER + 3.4, 0.24], 0, [HW_ / 2 - 0.25, -3.1, 0.22], { material: grooveM });
  kit.box(grooves, [0.24, 0.24, 3.0], 0, [HW_ / 2 - 0.6, -2.4, -1.3], { material: grooveM });
  const drops = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), M(0x9ad8ff, { emissive: 0x2a7fc0, emissiveIntensity: 0.7 })); hero.add(m); m.visible = false; drops.push({ m, ph: n / 16, x: [-1.4, 0, 1.4][n % 3] }); }
  // thermometer (sentence 9) + heat shimmer + sun rays (10-11)
  const thermo = new THREE.Group(); hero.add(thermo); thermo.position.set(-0.3, 0.4, -1.6); thermo.scale.setScalar(1.6); thermo.visible = false;
  kit.box(thermo, [0.4, 2.2, 0.2], 0xffffff, [0, 0.3, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), M(0x3a8fe0, { emissive: 0x3a8fe0, emissiveIntensity: 0.4 })); bulb.position.y = 0.3; thermo.add(bulb);
  const tCol = kit.box(thermo, [0.18, 1, 0.24], 0, [0, 0.4, 0], { material: M(0x3a8fe0, { emissive: 0x3a8fe0, emissiveIntensity: 0.4 }) }); tCol.geometry = tCol.geometry.clone(); tCol.geometry.translate(0, 0.5, 0); tCol.position.y = 0.4;
  const shimmer = []; for (let n = 0; n < 30; n++) { const m = kit.box(hero, [0.5, 0.08, 0.08], 0, [0, 0, 0], { material: M(0xffb26b, { emissive: 0xff7a2a, emissiveIntensity: 0.8 }) }); m.castShadow = false; m.visible = false; shimmer.push({ m, x: (rH() - 0.5) * HW_, ph: rH() }); }
  const rayM = M(0xffe27a, { emissive: 0xffc23a, emissiveIntensity: 0.9 });
  const rays = []; for (let n = 0; n < 5; n++) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1), rayM), b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1), rayM); hero.add(a, b); a.visible = b.visible = false; rays.push({ a, b, x: -2 + n, y: 0.8 + (n % 3) * 1.1, ph: n * 0.19 }); }
  // rain clouds + rain (sentence 12-13)
  const clouds = new THREE.Group(); scene.add(clouds); clouds.visible = false;
  for (let n = 0; n < 9; n++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + (n % 3) * 2, 0), M(0x9aa3ad, { flatShading: true })); c.position.set(-30 + n * 7.5, HY + 26 + (n % 2) * 3, HZ - 4 + (n % 3) * 4); c.scale.y = 0.55; clouds.add(c); }
  const rainL = []; const rR = rng(55);
  for (let n = 0; n < 700; n++) rainL.push({ x: (rR() - 0.5) * 60, y: rR() * 50, z: (rR() - 0.5) * 60 });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.4, 0.06), M(0xdbeeff, { transparent: true, opacity: 0.7 }), rainL.length);
  rain.frustumCulled = false; scene.add(rain); rain.visible = false;

  // 300 m rod on the natural cliff west of town
  const ROD_U = -150;
  const rodM = M(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.35 });
  const rod300 = kit.box(scene, [1.6, 1, 1.6], 0, [0, 0, 0], { material: rodM }); rod300.visible = false;
  const rodBase = W(ROD_U, 0, F(ROD_U, 0) - 6);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const GK = 6, GU = 16;
  const GY = yTier(GK), GZd = Fbase(GU, GY) - 1.4;                 // on the path in front of tier-6 houses
  const GP = W(GU, GY, GZd);
  const tour = []; for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0], 1.05); kit.box(p, [0.5, 0.6, 0.3], [0xf2c14e, 0x6cc3a0, 0xe86a5c, 0x9b7fd1][n % 4], [-0.2, 0.75, 0]); p.visible = false; tour.push(p); }
  const flagPole = kit.rod(tour[0], [0.3, 1.2, 0], [0.3, 3.2, 0], 0.04, 0x333333);
  kit.box(tour[0], [0.06, 0.5, 0.8], 0xf2c14e, [0.3, 2.7, 0.4]);
  // final perch: on a parapet, tier 7
  const FU = -6, FK = 7, FY = yTier(FK);
  const fo = houses.filter(o => o.k === FK - 1).sort((a, b) => Math.abs(a.u - FU) - Math.abs(b.u - FU))[0];
  const GUSF = loc(fo, 0, TIER - 0.12 + 0.7, 0.1);

  // ---------------- overlays ----------------
  const bubGus = kit.bubble(scene, 'Rush hour?!', [0, 0, 0], 1); bubGus.visible = false;
  const nxt = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); nxt.visible = false;
  const hud = [];
  const H_ = (text, a, b, yf, hf, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ s, a, b, yf, hf, ar: s.scale.x / s.scale.y }); return s; };
  const B_ = (s, a, b, yf, hf, xf) => { s.visible = false; hud.push({ s, a, b, yf, hf, xf, ar: s.scale.x / s.scale.y }); };
  H_('NO TREES', T0(0) + 1.4, T1(0), 0.2, 0.06);
  H_('CALDERA', T0(1) + 0.4, T0(1) + 2.4, 0.2, 0.06);
  H_('300 m', T0(1) + 2.6, T1(1), 0.2, 0.07);
  H_('NO TIMBER', T0(3) + 1.0, T1(3), 0.2, 0.06);
  H_('ASH + PUMICE', T0(4) + 1.0, T1(4), 0.2, 0.055);
  H_('YPOSKAFA', T0(6) + 0.6, T1(6), 0.2, 0.06);
  H_('CRUMBLE!', T0(7) + 1.2, T1(7), 0.2, 0.06, { color: '#ffd0c4' });
  H_('NO BEAMS', T0(8) + 1.6, T1(8), 0.2, 0.06);
  H_('COOL INSIDE', T0(9) + 2.2, T1(9), 0.2, 0.055, { color: '#cfe9ff' });
  H_('REFLECTS HEAT', T0(11) + 1.6, T1(11), 0.2, 0.05);
  H_('SCARCE WATER', T0(12) + 1.2, T1(12), 0.2, 0.055);
  H_('ROOF  >  CISTERN', T0(13) + 0.6, T1(13), 0.2, 0.045);
  H_('ROOF = TERRACE', T0(14) + 2.2, T1(14), 0.2, 0.05);
  H_('≈ 2 km', T0(16) + 0.8, T1(16), 0.2, 0.065);
  H_('OIA CAVE HOUSES', T0(17) + 0.5, T0(18), 0.15, 0.05);
  H_('Santorini · Greece', T0(17) + 1.0, T0(18), 0.23, 0.032);
  B_(bubGus, T0(15) + 2.6, T1(15), 0.3, 0.05, 0.3);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const xr = t => { // x-ray amount for the hero house
    const a = prog(t, T0(7), 0.4) * (1 - prog(t, T0(9) + 0.2, 0.3));
    const b = prog(t, T0(13), 0.4) * (1 - prog(t, T1(13) - 0.1, 0.3));
    const c = prog(t, T0(9) + 1.7, 0.4) * (1 - prog(t, T1(9) - 0.05, 0.25));
    return Math.max(a, b, c);
  };
  const HERO_NEIGH = houses.map((o, i) => i).filter(i => (houses[i].k === HERO_K || houses[i].k === HERO_K - 1) && Math.abs(houses[i].u) < 24);
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    // shadow camera near the action
    if (t < T0(1)) focusSun(0, 0); else if (t < T0(2)) focusSun(ROD_U * 0.9, 0); else if (t < T0(3)) focusSun(0, -30); else if (t < T0(4)) focusSun(0, 90); else focusSun(0, 0);
    // fog opens for the high caldera view
    const high = t >= T0(1) && t < T0(1) + 2.6;
    scene.fog.near = high ? 1500 : 380; scene.fog.far = high ? 5000 : 1500;
    sea.position.y = t >= T0(1) && t < T0(2) ? lerp(-34, 0, prog(t, T0(1) + 0.1, 2.2, ease.out)) : 0;
    capMesh.visible = sea.position.y > -0.5;
    capMesh.position.y = Math.sin(t * 2) * 0.05; capMesh.position.x = Math.sin(t * 0.7) * 2;
    boats.forEach(b => { const a = b.a0 + b.w * t; b.g.position.set(Math.sin(a) * b.rr, Math.sin(t * 2 + b.a0) * 0.2, R - Math.cos(a) * b.rr); b.g.rotation.y = a + (b.w > 0 ? 0 : Math.PI); });
    mills.forEach((m, n) => (m.userData.hub.rotation.z = t * (1.2 + n * 0.2)));

    // S2-S3 naive village
    naive.forEach(o => {
      const t0 = T0(2) + 0.3 + o.n * 0.22;
      const on2 = t >= T0(2) && t < T1(3); o.g.visible = on2; if (!on2) return;
      const kp = prog(t, t0, 0.4, ease.back), kw = prog(t, t0 + 0.5, 0.4, ease.back), kb = prog(t, t0 + 0.9, 0.4, ease.out);
      o.posts.forEach(p => (p.scale.y = Math.max(1e-3, kp)));
      o.walls.scale.set(1, Math.max(1e-3, kw), 1);
      o.beams.forEach((b, j) => { b.position.y = 4.2 + 10 * (1 - prog(t, t0 + 0.9 + j * 0.08, 0.35, ease.in)); b.visible = t > t0 + 0.9; });
      o.roof.visible = t > t0 + 1.5; o.roof.position.y = 4.6 + 6 * (1 - prog(t, t0 + 1.5, 0.3, ease.in));
      // S3: beams vanish one by one, house sags
      const gone = prog(t, T0(3) + 0.8 + o.n * 0.25, 0.5);
      o.beams.forEach(b => b.scale.setScalar(Math.max(1e-3, 1 - gone)));
      o.roof.rotation.z = gone * 0.35 * (o.n % 2 ? 1 : -1); o.roof.position.y -= gone * 1.6;
      naiveWallM.opacity = 1;
    });
    tBoat.visible = t >= T0(3) && t < T1(3);
    if (tBoat.visible) { const u = (t - T0(3)) / D(3); tBoat.position.set(lerp(-62, 72, u), Math.sin(t * 2) * 0.2, 59); tBoat.rotation.y = 0; tBoat.rotation.z = Math.sin(t * 1.7) * 0.05; }

    // S4 ash layers settle into the plug
    plug.visible = t >= T0(4) && t < T0(6) + 0.3;
    layers.forEach((l, n) => { const k = prog(t, T0(4) + 0.4 + n * 0.45, 0.4, ease.out); l.position.y = n * 0.76 + 0.38 + (1 - k) * 12; l.visible = t > T0(4) + 0.4 + n * 0.45; });
    ashFall.forEach(a => { const onA = t >= T0(4) && t < T1(4); a.m.visible = onA; if (!onA) return; const u = ((t - T0(4)) * 0.6 + a.ph) % 1; a.m.position.set(a.x + Math.sin(t + a.ph * 9) * 0.4, 13 - u * 13, a.z); a.m.rotation.set(t * 2, t, 0); });
    // S5 dig
    const dig = prog(t, T0(5) + 0.3, D(5) - 0.2, ease.out);
    hole.visible = t >= T0(5); hole.scale.setScalar(Math.max(1e-3, dig));
    diggers.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(6) + 0.6; p.userData.arm.rotation.z = Math.sin(t * 9 + n * 2) * 0.9 - 0.4; p.position.x = n ? 1.6 : -1.6; p.rotation.y = n ? Math.PI : 0; });
    rubble.forEach(r => { const onR = t >= T0(5) && t < T0(6) + 0.4; r.m.visible = onR; if (!onR) return; const u = ((t - T0(5)) * 1.3 + r.ph) % 1; r.m.position.set(Math.sin(r.a) * u * 3.4, 1.4 + r.v * u - 9 * u * u + 0.4, 0.4 + Math.cos(r.a) * u * 3); r.m.rotation.set(t * 4, t * 3, 0); });
    rubPile.visible = t >= T0(5) && t < T0(14); rubPile.scale.set(1, Math.max(0.05, 0.3 + dig * 1.2), 1); rubPile.position.y = rubPile.scale.y / 2;
    // S6 front block rises
    const teaser = t < T0(1);
    front.visible = t >= T0(6) || teaser;
    front.scale.y = Math.max(1e-3, prog(t, T0(6) + 0.1, 0.9, ease.out));
    // x-ray
    const x = xr(t);
    frontM.opacity = 1 - 0.85 * x; frontM.depthWrite = x < 0.4;
    [fDoor, fWin, fWin2].forEach(o => (o.visible = x < 0.4));
    calMat.transparent = x > 0; calMat.opacity = 1 - 0.6 * x; calMat.depthWrite = x < 0.4; calMat.wireframe = x > 0.3;
    inner.visible = x > 0.25; ledgeM.opacity = 1 - 0.8 * x; ledgeM.depthWrite = x < 0.4; scrub.visible = x < 0.05;
    hPar.visible = hDoor.visible = hBody.visible = hCap.visible = hWin.visible = x < 0.3; hBodyM.transparent = x > 0; hBodyM.opacity = 1 - 0.8 * x; hBodyM.depthWrite = x < 0.4; paveM.visible = x < 0.3;
    // S7 flat ceiling sags & crumbles; S8 vault
    const sag = prog(t, T0(7) + 0.8, 1.6, ease.in);
    flatCeil.forEach((g, n) => { g.visible = t < T0(8) + 0.3; g.rotation.z = (n ? 1 : -1) * sag * 0.38; });
    chunks.forEach(c => { const onC = t >= T0(7) + 1.2 && t < T0(8) + 0.3; c.m.visible = onC; if (!onC) return; const u = clamp((t - T0(7) - 1.2 - c.ph) / 0.7); c.m.position.set(c.x, SPR + 0.7 - u * (SPR + 0.5), c.z); c.m.rotation.set(t * 5, t * 3, 0); });
    vault.visible = t >= T0(8) + 0.3; vault.scale.set(1, 1, Math.max(1e-3, prog(t, T0(8) + 0.3, 0.6, ease.back)));
    arrows.forEach(a => {
      const onA = t >= T0(8) + 1.0 && t < T0(9); a.g.visible = onA; if (!onA) return;
      const u = ((t - T0(8)) * 0.45 + a.ph) % 1;
      let px, py, ang;
      if (u < 0.6) { const th = Math.PI / 2 * (1 - u / 0.6); px = a.side * Math.cos(th) * (RAD + 0.45); py = SPR + Math.sin(th) * (RAD + 0.45); ang = a.side > 0 ? -(Math.PI / 2 - th) - Math.PI / 2 : (Math.PI / 2 - th) + Math.PI / 2; }
      else { px = a.side * (RAD + 0.45); py = SPR - (u - 0.6) / 0.4 * SPR; ang = Math.PI; }
      a.g.position.set(px, py, -0.4); a.g.rotation.set(0, 0, ang);
    });
    family.forEach((p, n) => { p.position.z = -4 - n * 2 + Math.sin(t * 1.4 + n * 2) * 1.6; p.position.x = (n ? 0.8 : -0.9) + Math.sin(t * 0.9 + n) * 0.4; });
    // S9 quake + thermometer
    const qa = T0(9) + 0.2, qb = T0(9) + 1.8;
    const shake = t > qa && t < qb ? (1 - prog(t, qb - 0.5, 0.5)) : 0;
    hero.position.x = Math.sin(t * 53) * 0.12 * shake; cal.position.x = Math.sin(t * 47) * 0.25 * shake;
    thermo.visible = t >= T0(9) + 1.6 && t < T0(10);
    tCol.scale.y = Math.max(0.05, lerp(1.4, 0.45, prog(t, T0(9) + 2.0, 1.2)));
    // S10 hot wall; S11 whitewash
    const hot = t >= T0(10) && t < T0(11) + 1.2 ? prog(t, T0(10) + 0.3, 1.0) * (1 - prog(t, T0(11) + 0.3, 0.9)) : 0;
    frontM.emissiveIntensity = hot * (0.9 + Math.sin(t * 9) * 0.15); frontM.emissive.setHex(0xff3a0a);
    shimmer.forEach(s => { const onS = hot > 0.2; s.m.visible = onS; if (!onS) return; const u = ((t - T0(10)) * 0.8 + s.ph) % 1; s.m.position.set(s.x + Math.sin(t * 6 + s.ph * 9) * 0.25, 0.5 + u * 5.5, 0.5 + u * 0.6); s.m.scale.x = 1 - u; });
    const wash = prog(t, T0(11) + 0.2, 1.6, ease.inOut);
    whiteSheet.visible = whiteCap.visible = t >= T0(11) + 0.2;
    whiteSheet.scale.x = Math.max(1e-3, wash); whiteSheet.position.x = -HW_ / 2 * (1 - wash);
    whiteCap.scale.x = Math.max(1e-3, HW_ * 0.93 * clamp(wash * 1.4 - 0.4));
    if (t >= T0(11) + 1.8 || teaser) frontM.color.setHex(0xf7f5ef); else frontM.color.setHex(0xd8c3a0);
    painter.visible = t >= T0(11) && t < T1(11); painter.position.set(-HW_ / 2 + wash * HW_, 0, 1.0); brush.rotation.z = Math.sin(t * 10) * 0.5;
    rays.forEach(r => {
      const onR = t >= T0(10) + 0.4 && t < T1(11); r.a.visible = onR; r.b.visible = onR && t >= T0(11) + 1.2; if (!onR) return;
      const P0 = V3(r.x - 6, r.y + 9, 7), P1 = V3(r.x, r.y, 0.15), P2 = V3(r.x + 6, r.y + 9, 7);
      const k = clamp(((t - T0(10)) * 1.6 + r.ph) % 1.2);
      const seg = (m, a, b, kk) => { const e = a.clone().lerp(b, kk); m.position.copy(a).add(e).multiplyScalar(0.5); m.lookAt(e); m.scale.z = Math.max(0.01, a.distanceTo(e)); };
      seg(r.a, P0, P1, 1); seg(r.b, P1, P2, clamp(k * 1.5));
    });
    // neighbours appear tan (S10) and get whitewashed with the hero (S11)
    // S12-13 rain + cistern
    const raining = t >= T0(12) && t < T1(13);
    rain.visible = raining; clouds.visible = raining;
    clouds.position.x = Math.sin(t * 0.4) * 3;
    hemi.intensity = raining ? 1.1 : (t >= T0(17) ? hemi.intensity : 1.5);
    cis.visible = t >= T0(13) && t < T1(13) + 0.2;
    { const k = prog(t, T0(13) + 0.6, D(13) - 0.6, ease.linear); cisWater.scale.y = Math.max(0.05, 0.8 + 2.0 * k); cisWater.position.y = -5.4 + 0.5 + cisWater.scale.y / 2 - 0.5 + 0.1; }
    grooves.visible = t >= T0(12) + 1.2 && t < T1(13);
    grooveM.emissiveIntensity = 0.7 + Math.sin(t * 10) * 0.3;
    drops.forEach(d => {
      const onD = t >= T0(12) + 1.4 && t < T1(13); d.m.visible = onD; if (!onD) return;
      const u = ((t - T0(12)) * 0.55 + d.ph) % 1, xs = HW_ / 2 - 0.25;
      if (u < 0.3) d.m.position.set(d.x * 0.8, TIER + 0.25, -3.2 + u / 0.3 * 3.3);
      else if (u < 0.45) d.m.position.set(lerp(d.x * 0.8, xs, (u - 0.3) / 0.15), TIER - 0.4, 0.15);
      else if (u < 0.85) d.m.position.set(xs, TIER - 0.4 - (u - 0.45) / 0.4 * (TIER + 1.6), 0.25);
      else d.m.position.set(xs - 0.4, -2.4, 0.2 - (u - 0.85) / 0.15 * 3);
    });

    // S14 the town stacks up, tier by tier
    houses.forEach((o, i) => {
      let k;
      if (HERO_NEIGH.includes(i) && t >= T0(10) && t < T0(14)) {
        k = prog(t, T0(10) + 0.2 + Math.abs(o.u) * 0.02, 0.45, ease.back);
        const w2 = prog(t, T0(11) + 0.2 + (o.u + 26) / 52 * 1.6, 0.4);
        setHouse(i, o, k, new THREE.Color(0xd8c3a0).lerp(new THREE.Color(o.c), w2).getHex());
        return;
      }
      k = t < T0(14) ? 0 : prog(t, T0(14) + 0.2 + o.k * 0.32 + (o.u + TW) / (2 * TW) * 0.5, 0.45, ease.back);
      if (HERO_NEIGH.includes(i) && t >= T0(14)) k = 1;
      if (teaser) k = 1;
      setHouse(i, o, k, t >= T0(14) && t < T0(14) + 0.1 ? o.c : null);
    });
    hBody.instanceMatrix.needsUpdate = hCap.instanceMatrix.needsUpdate = hDoor.instanceMatrix.needsUpdate = hWin.instanceMatrix.needsUpdate = hPar.instanceMatrix.needsUpdate = true;
    hBody.instanceColor.needsUpdate = hCap.instanceColor.needsUpdate = true;
    stepL.forEach((o, i) => { const k = teaser ? 1 : t < T0(14) ? 0 : prog(t, T0(14) + 0.4 + o.k * 0.32, 0.4, ease.out); setI(stepM, i, o.p, [o.s[0] * k, o.s[1] * k, o.s[2] * k], o.r); });
    paveL.forEach((o, i) => { const near = Math.abs(o.k - HERO_K) <= 1 && Math.abs(o.p.x) < 28; const k = (near && t >= T0(5)) || teaser ? 1 : (t < T0(14) ? 0 : prog(t, T0(14) + 0.2 + o.k * 0.32, 0.4, ease.out)); setI(paveM, i, o.p, [o.s[0] * k, o.s[1], o.s[2] * k], o.r); });
    stepM.instanceMatrix.needsUpdate = paveM.instanceMatrix.needsUpdate = true;
    domes.forEach(d => { d.g.visible = teaser || t >= T0(14) + 0.3 + d.k * 0.32; if (d.g.visible) kit.popScale(d.g, teaser ? 1 : prog(t, T0(14) + 0.3 + d.k * 0.32, 0.45, ease.back)); });
    strollers.forEach((s, n) => {
      s.p.visible = teaser || t >= T0(14) + 2.4; if (!s.p.visible) return;
      const L = 2 * TW - 8, u = -TW + 4 + (((s.u0 + TW + s.v * t * 1.3) % L) + L) % L, y = yTier(s.k);
      s.p.position.copy(W(u, y + Math.abs(Math.sin(t * 8 + n)) * 0.08, Fbase(u, y) - 1.3 + (n % 2) * 0.5));
      s.p.rotation.y = rotAt(u) + (s.v > 0 ? 0 : Math.PI);
    });

    // S15 Gus gag: the tour group marches over his roof
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(15), 0.7, ease.out);
      // duck each time someone steps over
      let duck = 0;
      tour.forEach((p, n) => {
        const u = GU - 7 + (t - T0(15) - 0.4) * 5 - n * 1.5;
        p.visible = true;
        const hop = Math.max(0, 1 - Math.abs(u - GU) / 1.1);
        p.position.copy(W(u, GY + Math.sin(hop * Math.PI / 2) * 1.2 + Math.abs(Math.sin(t * 8 + n)) * 0.08, GZd + 0.1 - (n % 2) * 0.3));
        p.rotation.y = rotAt(u);
        duck = Math.max(duck, hop);
      });
      const gp = W(GU + lerp(-6, 0, k), GY + lerp(5, 0, k), GZd);
      gus.position.copy(gp); gus.rotation.y = rotAt(GU) + Math.PI / 2 + Math.sin(t * 7) * 0.4 * duck;
      gus.scale.set(1.6 * (1 + 0.25 * duck), 1.6 * (1 - 0.45 * duck), 1.6 * (1 + 0.25 * duck));
      gus.userData.flap(t, k < 0.98);
    } else tour.forEach(p => (p.visible = false));
    if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(3);
      const k = prog(t, T0(18), 0.6, ease.out);
      gus.position.set(GUSF.x + lerp(6, 0, k), GUSF.y + lerp(5, 0, k), GUSF.z);
      gus.rotation.set(0, -0.5 + Math.sin(t * 2.4) * 0.12, 0);
      const u18 = t - T0(18); gus.userData.flap(t, k < 0.98 || (u18 > 1.0 && u18 < 1.35) || (u18 > 2.0 && u18 < 2.35) || (u18 > 2.9 && u18 < 3.2));
      gus.position.y += Math.abs(Math.sin(t * 5)) * 0.25;
    }
    gus.visible = gOn;
    nxt.position.set(GUSF.x - 4.2, GUSF.y + 2.6, GUSF.z + 1.5); vis(nxt, t, T0(18) + 0.5, 1e9); if (nxt.visible) pop(nxt, t, T0(18) + 0.5);

    // S1 rod
    { const on1 = t >= T0(1) + 2.2 && t < T0(2); rod300.visible = on1; const k = prog(t, T0(1) + 2.3, 1.2, ease.out); const h = TOP * Math.max(1e-3, k); rod300.scale.y = h; rod300.position.set(rodBase.x, h / 2, rodBase.z); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.2, drift: 0.4 });
  const Wa = (u, y, d) => W(u, y, d).toArray();
  const fz = (u, y) => F(u, y);
  const hp = V3(0, HY, HZ);
  const kEnd = (timing.duration - T0(18)) / 6, ext = (a, b) => a.map((v, i) => v + (b[i] - v) / kEnd);
  const fromF = [GUSF.x + 22, GUSF.y + 1.8 + 7.6, GUSF.z + 17], endF = [GUSF.x + 3, GUSF.y + 1.8 + 5.6, GUSF.z + 16];
  const lookF0 = [GUSF.x, GUSF.y + 1.8 + 7.4, GUSF.z], lookF1 = [GUSF.x, GUSF.y + 1.8 + 5.4, GUSF.z];
  dir
    // S0 hook: race low along the cliff foot, rock wall filling the frame
    .add({ t0: 0, from: { pos: Wa(-100, TOP + 6, Fbase(-100, TOP) - 12), look: Wa(-75, YT + 22, Fbase(-75, YT + 22)) }, to: { pos: Wa(72, YT + 8, Fbase(72, YT + 8) - 15), look: Wa(96, YT + 14, Fbase(96, YT + 14)) }, ease: ease.linear, push: 0, drift: 0 })
    // S1 high above the bowl, then down to the 300 m rod
    .add({ t0: T0(1), from: { pos: [300, 1500, R + 1100], look: [0, 0, R] }, to: { pos: Wa(ROD_U + 60, 70, fz(ROD_U, 0) - 150), look: Wa(ROD_U, 70, fz(ROD_U, 60)) }, ease: ease.inOut, push: 0, drift: 1.3 })
    // S2 naive village on the rim
    .add({ t0: T0(2), from: { pos: [-40, TOP + 11, ztop - 2], look: [-12, TOP + 2, ztop - 26] }, to: { pos: [34, TOP + 7, ztop - 6], look: [12, TOP + 2, ztop - 28] }, ease: ease.linear, push: 0, drift: 0.4 })
    // S3 boat with the lone beam, cliff behind
    .add({ t0: T0(3), from: { pos: [-75, 6, 70], look: [-50, 12, 40] }, to: { pos: [62, 9, 68], look: [85, 18, 38] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S4 ash layers settling
    .add({ t0: T0(4), from: { pos: [hp.x - 11, hp.y + 10, hp.z + 12], look: [hp.x, hp.y + 3.5, hp.z - 1] }, to: { pos: [hp.x + 8, hp.y + 3.5, hp.z + 8], look: [hp.x, hp.y + 2.5, hp.z - 1] }, ease: ease.linear, push: 0.05, drift: 0.8 })
    // S5-S6 dig + front wall
    .add({ t0: T0(5), from: { pos: [hp.x + 12, hp.y + 3, hp.z + 10], look: [hp.x, hp.y + 2, hp.z] }, to: { pos: [hp.x - 3, hp.y + 4, hp.z + 8], look: [hp.x, hp.y + 2.2, hp.z] }, ease: ease.linear, push: 0.1, drift: 0.7 })
    .add({ t0: T0(6), from: { pos: [hp.x - 9, hp.y + 1.5, hp.z + 7], look: [hp.x, hp.y + 2.2, hp.z] }, to: { pos: [hp.x + 6, hp.y + 5.5, hp.z + 11], look: [hp.x, hp.y + 2.2, hp.z] }, ease: ease.linear, push: 0, drift: 0.7 })
    // S7-S8 x-ray: flat ceiling then vault (front three-quarter, looking into the room)
    .add({ t0: T0(7), from: { pos: [hp.x + 7, hp.y + 5.5, hp.z + 7.5], look: [hp.x, hp.y + 2.2, hp.z - 3] }, to: { pos: [hp.x - 4.5, hp.y + 3.2, hp.z + 5], look: [hp.x, hp.y + 2.4, hp.z - 3] }, ease: ease.linear, push: 0, drift: 1.0 })
    // S9 quake + cool interior
    .add({ t0: T0(9), from: { pos: [hp.x - 15, hp.y + 8, hp.z + 15], look: [hp.x, hp.y + 2, hp.z - 1] }, to: { pos: [hp.x + 3, hp.y + 2.8, hp.z + 6], look: [hp.x - 0.5, hp.y + 1.8, hp.z - 2] }, ease: ease.linear, push: 0, drift: 0.6 })
    // S10 hot wall
    .add({ t0: T0(10), from: { pos: [hp.x + 9, hp.y + 5, hp.z + 16], look: [hp.x, hp.y + 2.4, hp.z] }, to: { pos: [hp.x - 4, hp.y + 2.6, hp.z + 8], look: [hp.x, hp.y + 2.4, hp.z] }, ease: ease.linear, push: 0, drift: 0.6 })
    // S11 whitewash
    .add({ t0: T0(11), from: { pos: [hp.x - 3.5, hp.y + 2.5, hp.z + 10], look: [hp.x, hp.y + 2.3, hp.z] }, to: { pos: [hp.x + 3.5, hp.y + 3.5, hp.z + 11], look: [hp.x + 0.5, hp.y + 2.3, hp.z] }, ease: ease.linear, push: 0.05, drift: 0.2 })
    // S12-S13 rain, then x-ray of grooves and cistern
    .add({ t0: T0(12), from: { pos: [hp.x + 13, hp.y + 13, hp.z + 15], look: [hp.x, hp.y + 3, hp.z - 1] }, to: { pos: [hp.x - 7, hp.y - 0.5, hp.z + 10], look: [hp.x, hp.y - 1.2, hp.z - 3] }, ease: ease.linear, push: 0, drift: 0.9 })
    // S14 stacking: crane up the tiers
    .add({ t0: T0(14), from: { pos: [25, YT - 4, faceZ(0, YT) + 40], look: [0, YT + 8, faceZ(0, YT + 8)] }, to: { pos: [-30, TOP + 6, faceZ(0, TOP) + 48], look: [0, YT + 28, faceZ(0, YT + 28)] }, ease: ease.linear, push: 0, drift: 0.3 })
    // S15 Gus gag
    .add({ t0: T0(15), from: { pos: Wa(GU + 9, GY + 4, GZd - 9), look: Wa(GU, GY + 1, GZd) }, to: { pos: Wa(GU + 4, GY + 2.4, GZd - 6), look: Wa(GU, GY + 1, GZd) }, ease: ease.linear, push: 0, drift: 0.35 })
    // S16 long fly along the rim
    .add({ t0: T0(16), from: { pos: Wa(-110, YT + 22, Fbase(-110, YT) - 38), look: Wa(-70, YT + 18, Fbase(-70, YT + 18)) }, to: { pos: Wa(60, YT + 26, Fbase(60, YT) - 34), look: Wa(100, YT + 20, Fbase(100, YT + 20)) }, ease: ease.linear, push: 0, drift: 0.2 })
    // S17 golden reveal
    .add({ t0: T0(17), from: { pos: [-70, YT + 4, faceZ(0, YT) + 95], look: [-10, YT + 24, faceZ(0, YT + 24)] }, to: { pos: [20, YT + 14, faceZ(0, YT) + 62], look: [5, YT + 24, faceZ(0, YT + 24)] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S18 Gus on a parapet, camera closing in alongside
    .add({ t0: T0(18), from: { pos: fromF, look: lookF0 }, to: { pos: ext(fromF, endF), look: ext(lookF0, lookF1) }, ease: ease.linear, push: 0, drift: 0 });

  // HUD labels locked to the camera + rain around the camera + hook roll
  const ap = dir.apply.bind(dir), _r = V3(0, 0, 0), _u = V3(0, 0, 0), _f = V3(0, 0, 0), _m = new THREE.Matrix4();
  dir.apply = t => {
    const i = ap(t);
    if (t < T0(1)) camera.rotateZ(lerp(0.35, -0.25, clamp(t / T0(1))) + Math.sin(t * 6) * 0.13);
    if ((t >= T0(7) && t < T0(9)) || (t >= T0(12) && t < T0(14))) camera.rotateZ(Math.sin(t * 1.7) * 0.07);
    if (t > T0(9) + 0.2 && t < T0(9) + 1.8) { const a = 1 - prog(t, T0(9) + 1.3, 0.5); camera.position.x += Math.sin(t * 61) * 0.25 * a; camera.position.y += Math.cos(t * 53) * 0.2 * a; }
    camera.updateMatrixWorld(true);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    const Dd = 3, halfW = Dd * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfH = halfW * 16 / 9;
    hud.forEach(h => {
      const on = t >= h.a && t < h.b; h.s.visible = on; if (!on) return;
      const k = prog(t, h.a, 0.4, ease.back), wh = h.hf * 2 * halfH;
      h.s.position.copy(camera.position).addScaledVector(_f, Dd).addScaledVector(_u, (0.5 - h.yf) * 2 * halfH).addScaledVector(_r, ((h.xf ?? 0.5) - 0.5) * 2 * halfW);
      h.s.scale.set(wh * h.ar * Math.max(1e-3, k), wh * Math.max(1e-3, k), 1);
    });
    if (rain.visible) {
      rainL.forEach((o, n) => { const y = ((o.y - t * 38) % 50 + 50) % 50 - 22; _m.makeTranslation(camera.position.x + _f.x * 18 + o.x, camera.position.y + y, camera.position.z + _f.z * 18 + o.z); rain.setMatrixAt(n, _m); });
      rain.instanceMatrix.needsUpdate = true;
    }
    return i;
  };

  // punches on punchlines and numbers
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([at(/^(three|300)/i, T0(1)), T0(3), T0(4), T0(6) + 0.6, T0(7) + 1.2, T0(8), T0(11) + 1.6, T0(14) + 2.2, T0(15) + 2.6, at(/^(two|2)/i, T0(16)), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 1.4, T0(1) + 2.6, T0(3) + 1.0, T0(4) + 1.0, T0(6) + 0.6, T0(8) + 1.6, T0(9) + 2.2, T0(11) + 1.6, T0(12) + 1.2, T0(13) + 0.6, T0(14) + 2.2, T0(15) + 2.6, T0(16) + 0.8, T0(17) + 0.5, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 1.3, type: 'thud' }, { t: T0(9) + 0.2, type: 'thud' }, { t: T0(6) + 0.9, type: 'thud' }, { t: T0(13) + 0.6, type: 'ding' }, { t: T0(8) + 0.9, type: 'ding' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check against the cliff
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear([cal], e.pos, e.look, 2)) console.error(`oia: shot ${i} blocked by cliff`, JSON.stringify(e.pos)); });
  console.error(`oia: ${NH} houses, ${stairs.length} stairs, hero at y ${HY.toFixed(1)} z ${HZ.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

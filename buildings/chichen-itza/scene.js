// Chichen Itza (El Castillo) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { instBoxes, slab, tri, heartGeo, buildPyramid, withFollow, liveLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b, d = 0.45) => { vis(o, t, a, b); if (o.visible) pop(o, t, a, d); };

  // ---------------- world: plaza, jungle, cenote ----------------
  const CEN = { x: 0, z: 312, r: 16, water: -14 };
  const gShape = new THREE.Shape(); gShape.moveTo(-900, -900); gShape.lineTo(900, -900); gShape.lineTo(900, 900); gShape.lineTo(-900, 900); gShape.lineTo(-900, -900);
  const hole = new THREE.Path(); hole.absarc(CEN.x, CEN.z, CEN.r, 0, Math.PI * 2, true); gShape.holes.push(hole);
  const gGeo = new THREE.ShapeGeometry(gShape, 48); gGeo.rotateX(Math.PI / 2);
  const ground = new THREE.Mesh(gGeo, kit.mat(0x86ad5c, { unique: true })); ground.material.side = THREE.DoubleSide; ground.receiveShadow = true; ground.position.y = -0.05; scene.add(ground);
  kit.plane(scene, [300, 290], 0xe9e0c9, [0, 0.0, -5]);                                   // the great plaza (limestone)
  const sacbe = kit.box(scene, [7, 0.5, 158], 0xf1eadb, [0, 0, 140 + 79 - 2]);            // raised white causeway to the cenote
  // cenote: rock wall + water + hanging vines
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(CEN.r, CEN.r - 1.5, 24, 40, 3, true), kit.mat(0xb7a88a, { unique: true }));
  cw.material.side = THREE.BackSide; cw.material.flatShading = true; cw.position.set(CEN.x, -12, CEN.z); cw.receiveShadow = true; scene.add(cw);
  const cWater = new THREE.Mesh(new THREE.CircleGeometry(CEN.r - 0.5, 40), kit.mat(0x2f8f8c, { unique: true, roughness: 0.2, metalness: 0.1 }));
  cWater.rotation.x = -Math.PI / 2; cWater.position.set(CEN.x, CEN.water, CEN.z); scene.add(cWater);
  const vines = []; for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2, L = 4 + (k * 7) % 9; vines.push({ p: [CEN.x + Math.sin(a) * (CEN.r - 0.3), -L / 2, CEN.z + Math.cos(a) * (CEN.r - 0.3)], s: [0.5, L, 0.5] }); }
  instBoxes(scene, kit.mat(0x4f8a3a, { unique: true }), vines, false);
  const ripples = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.1, 32), kit.mat(0xd8f4f0, { unique: true, transparent: true, opacity: 0.6 })); m.rotation.x = -Math.PI / 2; m.position.set(CEN.x + (k - 1.5) * 4, CEN.water + 0.05, CEN.z + (k % 2 ? 3 : -3)); scene.add(m); ripples.push(m); }

  // jungle (instanced trees)
  const rT = rng(11), trunks = [], crownsA = [], crownsB = [];
  for (let n = 0; n < 2400; n++) {
    const x = (rT() - 0.5) * 1300, z = (rT() - 0.5) * 1300;
    const inPlaza = Math.abs(x) < 152 && z > -152 && z < 142;
    const inRoad = Math.abs(x) < 9 && z > 130 && z < 300;
    const inCen = Math.hypot(x - CEN.x, z - CEN.z) < CEN.r + 2;
    if (inPlaza || inRoad || inCen) continue;
    const s = 1.6 + rT() * 2.4;
    trunks.push({ p: [x, s * 0.8, z], s: [0.5 * s, 1.6 * s, 0.5 * s] });
    (rT() < 0.5 ? crownsA : crownsB).push({ p: [x, s * 2.6, z], s: [s * 1.5, s * 1.3, s * 1.5], r: rT() * 6 });
  }
  instBoxes(scene, kit.mat(P.trunk), trunks, false);
  const icoG = new THREE.IcosahedronGeometry(1, 0);
  instBoxes(scene, kit.mat(0x5f9a48, { unique: true }), crownsA, true, icoG);
  instBoxes(scene, kit.mat(0x76ad4f, { unique: true }), crownsB, true, icoG);

  // context: Temple of the Warriors (east), ball court (west), observatory (south)
  const ctxMat = kit.mat(0xd6c9ab, { unique: true }); ctxMat.flatShading = true;
  const WAR = { x: 118, z: 10 };
  for (let i = 0; i < 4; i++) kit.box(scene, [40 - i * 4, 3, 40 - i * 4], 0, [WAR.x, i * 3, WAR.z], { material: ctxMat });
  kit.box(scene, [20, 5, 16], 0, [WAR.x, 12, WAR.z], { material: ctxMat });
  const cols = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 12; b++) cols.push({ p: [WAR.x - 32 + a * 2.6, 1.6, WAR.z - 26 + b * 4.4], s: [0.9, 3.2, 0.9] });
  instBoxes(scene, kit.mat(0xe2d7bd, { unique: true }), cols);
  for (const s of [-1, 1]) { kit.box(scene, [10, 8, 110], 0, [-125 + s * 20, 0, 25], { material: ctxMat }); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.3, 8, 16), ctxMat); ring.rotation.y = Math.PI / 2; ring.position.set(-125 + s * 14.9, 6, 25); scene.add(ring); }
  kit.box(scene, [30, 4, 30], 0, [-40, 0, -125], { material: ctxMat });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.5, 9, 16), ctxMat); tower.position.set(-40, 8.5, -125); tower.castShadow = true; scene.add(tower);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), ctxMat); dome.position.set(-40, 13, -125); dome.castShadow = true; scene.add(dome);

  // market along the south lane
  const LANEZ = -75, stalls = [], poles = [], goods = [];
  const canopy = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), 60);
  const cloth = [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xd98c4a, 0x9b7fd1];
  let nc = 0; const d3 = new THREE.Object3D();
  for (let x = -130; x <= 40; x += 8.5) for (const side of [-1, 1]) {
    const z = LANEZ + side * 7.5;
    d3.position.set(x, 2.8, z); d3.rotation.set(side * 0.12, 0, 0); d3.scale.set(6.4, 0.25, 5); d3.updateMatrix(); canopy.setMatrixAt(nc, d3.matrix); canopy.setColorAt(nc, new THREE.Color(cloth[(nc * 7) % cloth.length])); nc++;
    for (const [dx, dz] of [[-3, -2.3], [3, -2.3], [-3, 2.3], [3, 2.3]]) poles.push({ p: [x + dx, 1.4, z + dz], s: [0.18, 2.8, 0.18] });
    stalls.push({ p: [x, 0.45, z - side * 0.6], s: [5, 0.9, 2.2] });
    for (let k = 0; k < 4; k++) goods.push({ p: [x - 1.8 + k * 1.2, 1.15, z - side * 0.6], s: [0.8, 0.5 + (k % 2) * 0.3, 0.8] });
  }
  canopy.count = nc; canopy.castShadow = true; scene.add(canopy);
  instBoxes(scene, kit.mat(0x8a6a4a), poles); instBoxes(scene, kit.mat(0xa77d55, { unique: true }), stalls);
  const goodsM = instBoxes(scene, kit.mat(0xffffff, { unique: true }), goods); goods.forEach((_, i) => goodsM.setColorAt(i, new THREE.Color([0xf0a040, 0x7cb342, 0xe0583c, 0xf6e7b0][i % 4])));
  const jarMat = kit.mat(0xa0583a, { unique: true }), jarGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const withJar = p => { const j = new THREE.Mesh(jarGeo, jarMat); j.position.y = 1.95; j.castShadow = true; p.add(j); return p; };
  const market = [];
  for (let n = 0; n < 46; n++) { const p = kit.person(scene, [0, 0, 0]); if (n % 3 === 0) withJar(p); market.push({ p, x0: -140 + (n * 37) % 190, z: LANEZ + ((n * 13) % 9 - 4) * 0.7, v: (n % 2 ? 1 : -1) * (0.9 + (n % 5) * 0.25) }); }

  // plaza texture: loose stones, worn patches and grass tufts (gives the camera something to move against)
  { const rp = rng(77), st = [], gr = [], pt = [];
    for (let n = 0; n < 2600; n++) {
      const x = (rp() - 0.5) * 296, z = -150 + rp() * 288;
      if (Math.abs(x) < 33 && Math.abs(z) < 37) continue;                       // under the pyramid
      if (Math.abs(z - LANEZ) < 3 && x < 45 && x > -140) continue;                // keep the market lane clear for the hook
      const k = rp();
      if (k < 0.45) st.push({ p: [x, 0.12, z], s: [0.5 + rp() * 1.2, 0.25, 0.5 + rp() * 1.2], r: rp() * 3 });
      else if (k < 0.75) gr.push({ p: [x, 0.2, z], s: [0.7 + rp(), 0.4, 0.7 + rp()], r: rp() * 3 });
      else pt.push({ p: [x, 0.02, z], s: [2 + rp() * 4, 0.04, 2 + rp() * 4], r: rp() * 3 });
    }
    instBoxes(scene, kit.mat(0xb5a684, { unique: true }), st);
    instBoxes(scene, kit.mat(0x9db46a, { unique: true }), gr.map(o => ({ ...o, s: [o.s[0], 0.22, o.s[2]], p: [o.p[0], 0.11, o.p[2]] })), false);
    instBoxes(scene, kit.mat(0xd2c6aa, { unique: true }), pt, false);
  }
  // ---------------- the pyramid ----------------
  const pyr = buildPyramid(kit, { half0: 27.65, halfTop: 9.75, H: 24, n: 9, steps: 91, stairW: 8.8 });
  scene.add(pyr.group);
  const { H, footD, run } = pyr; const yLine = d => H * (footD - d) / run;
  const inner = buildPyramid(kit, { half0: 16.5, halfTop: 6, H: 17, n: 9, sides: [0], steps: 60, stairW: 6, color: 0xc98a5a });
  scene.add(inner.group); inner.group.visible = false;
  const outerMats = Object.values(pyr.mats);
  const setOuterOpacity = o => outerMats.forEach(m => { const tr = o < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = o; m.depthWrite = o > 0.6; });

  // step markers (one per stair) + glowing top platform
  const markMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb300, emissiveIntensity: 0.9 });
  const markers = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map(a => { const m = new THREE.Mesh(new THREE.BoxGeometry(pyr.stairW + 2.2, 0.16, run / 91 + 0.06), markMat); m.rotation.y = a; m.userData.a = a; scene.add(m); return m; });
  const topGlow = kit.box(scene, [19.6, 0.12, 19.6], 0, [0, H + 0.02, 0], { material: kit.mat(0xffd34a, { unique: true, emissive: 0xffb300, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 }) }); topGlow.castShadow = false;

  // equinox light-and-shadow band on the west side of the north stair
  const XW = -(pyr.stairW / 2 + 1) - 0.06, dTop = pyr.halfTop + 0.6, dBot = footD + 0.4;
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a1d18, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const band = [[XW, yLine(dTop) + 1.6, dTop], [XW, yLine(dBot) + 1.6, dBot], [XW, Math.max(0.05, yLine(dBot) - 1.6), dBot], [XW, yLine(dTop) - 1.6, dTop]];
  tri(scene, [band[0], band[1], band[2]], shadowMat); tri(scene, [band[0], band[2], band[3]], shadowMat);
  const triMat = new THREE.MeshBasicMaterial({ color: 0xffe7a0, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const tris = [];
  for (let k = 0; k < 7; k++) {
    const dA = lerp(dTop, dBot, k / 7 + 0.01), dB = lerp(dTop, dBot, (k + 1) / 7 - 0.01), dm = (dA + dB) / 2, x = XW - 0.04;
    const m = tri(scene, [[x, yLine(dA) + 1.5, dA], [x, yLine(dB) + 1.5, dB], [x, Math.max(0.1, yLine(dm) - 1.4), dm]], triMat.clone()); m.visible = false; tris.push(m);
  }
  const headGlow = pyr.mats.bal.clone(); headGlow.emissive = new THREE.Color(0xffb04a); headGlow.emissiveIntensity = 0;
  pyr.heads.forEach(h => h.traverse(o => { if (o.isMesh && o.material === pyr.mats.bal) o.material = headGlow; }));
  outerMats.push(headGlow);

  // ---------------- props for beats ----------------
  // S1-S3 the naive heap of rubble
  const R = 26, HM = 18, rM = rng(3);
  const moundGeo = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const mp = moundGeo.attributes.position; for (let i = 0; i < mp.count; i++) { const y = mp.getY(i); if (y > 0.02) { const k = 1 + (rM() - 0.5) * 0.08; mp.setXYZ(i, mp.getX(i) * k, y * k, mp.getZ(i) * k); } }
  moundGeo.computeVertexNormals();
  const moundMat = kit.mat(0xb3a68c, { unique: true }); moundMat.flatShading = true;
  const mound = new THREE.Mesh(moundGeo, moundMat); mound.scale.set(R, HM, R); mound.castShadow = mound.receiveShadow = true; scene.add(mound);
  { const rb = [], rq = rng(19);
    for (let n = 0; n < 420; n++) { const a = rq() * Math.PI * 2, el = Math.acos(rq() * 0.97), x = Math.sin(el) * Math.cos(a), z = Math.sin(el) * Math.sin(a), y = Math.cos(el);
      const sz = 0.016 + rq() * 0.026; rb.push({ p: [x, y, z], s: [sz, sz * 1.4, sz], r: rq() * 6 }); }
    const rbm = instBoxes(mound, kit.mat(0x8d8068, { unique: true }), rb, true, new THREE.DodecahedronGeometry(1, 0));
    rb.forEach((_, i) => rbm.setColorAt(i, new THREE.Color(i % 3 === 0 ? 0xd8cdb4 : i % 3 === 1 ? 0x8d8068 : 0xb0a386)));
    rbm.material.color.set(0xffffff); }
  const surfY = r => (r >= R ? 0 : HM * Math.sqrt(1 - (r / R) ** 2));
  const rocks = []; const rockMat = kit.mat(0x9b8f78, { unique: true }); rockMat.flatShading = true;
  for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + rM() * 0.8, 0), rockMat); m.castShadow = true; scene.add(m); rocks.push({ m, a: rM() * Math.PI * 2, r0: 3 + rM() * 10, d0: rM() * 1.6, v: 0.8 + rM() * 0.6 }); }
  const porters = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); const b = kit.box(p, [0.8, 0.45, 0.8], 0x8a6a4a, [0, 1.75, 0]); porters.push({ p, b, a: -0.3 + n * 0.39, ph: n * 0.37 }); }
  const climber = kit.person(scene, [0, 0, 0], 1.2);
  const bSlip = kit.bubble(scene, 'Whoa!', [0, 0, 0], 2.6);

  // S9 rain + thirsty people
  const RAIN = { x: 30, z: 52 };
  const rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 1.8, 0.09), new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.9 }), 700);
  scene.add(rainM); const rainSeed = []; const rr = rng(9); for (let n = 0; n < 700; n++) rainSeed.push([RAIN.x + (rr() - 0.5) * 80, RAIN.z + (rr() - 0.5) * 70, rr() * 30]);
  const splashes = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 16), new THREE.MeshBasicMaterial({ color: 0xbfdcef, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(RAIN.x - 18 + (n % 6) * 6 + (n * 7 % 3), 0.06, RAIN.z - 6 + Math.floor(n / 6) * 4); scene.add(m); splashes.push(m); }
  const thirsty = []; for (let n = 0; n < 9; n++) { const p = withJar(kit.person(scene, [RAIN.x - 12 + (n % 3) * 4 + (n * 1.3) % 2, 0, RAIN.z - 8 + Math.floor(n / 3) * 4])); thirsty.push(p); }
  const bWater = kit.bubble(scene, 'Water?', [RAIN.x - 7.7, 3.3, RAIN.z - 3.4], 1.6);

  // S11 causeway walkers with jars
  const walkers = []; for (let n = 0; n < 34; n++) { const p = withJar(kit.person(scene, [0, 0.5, 0])); walkers.push({ p, x: (n % 2 ? 1.6 : -1.6), z0: (n * 53) % 170, v: n % 2 ? 2.2 : -2.0 }); }
  const swimmers = []; for (let n = 0; n < 3; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), kit.mat(P.person)); scene.add(m); swimmers.push(m); }

  // S12-S14 crowd, tunnel and explorer
  const plazaCrowd = kit.crowd(scene, 26, [-40, 36, 30, 62], 0, 5);
  const bWay = kit.bubble(scene, 'In the way!', [-14, 3.2, 40], 2.4);
  const tunnel = kit.box(scene, [2.6, 2.8, 13], 0x3b2f23, [0, 0, footD - 4.5], { unique: true, emissive: 0x2a1a08, emissiveIntensity: 0.3 });
  const explorer = kit.person(scene, [0, 0, 0], 1.1);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), kit.mat(0xffe18a, { unique: true, emissive: 0xffc23a, emissiveIntensity: 2 })); lamp.position.set(0.35, 1.3, -0.3); explorer.add(lamp);

  // S15-S17 echo: tourist, sound rings, Gus
  const tourist = kit.person(scene, [0.5, 0, 41], 1.0);
  const tourists = kit.crowd(scene, 10, [-14, 44, 14, 56], 0, 21);
  const ringMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
  const ringsOut = [], ringsBack = [];
  for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 40), ringMat(0xffffff)); scene.add(a); ringsOut.push(a); const b = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 6, 40), ringMat(0x5fe3ff)); scene.add(b); ringsBack.push(b); }
  const bChirp = kit.bubble(scene, 'CHIRP!', [-3, 12.5, 22], 3.4);
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GP = new THREE.Vector3(pyr.heads[1].position.x, 2.0, pyr.heads[1].position.z - 0.3);   // on the east serpent head
  const hearts = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(heartGeo(0.32), kit.mat(0xff4f6d, { unique: true, emissive: 0xff2050, emissiveIntensity: 0.4 })); scene.add(m); hearts.push(m); }
  const bGus = kit.bubble(scene, 'Hey cutie!', [GP.x + 0.3, GP.y + 1.9, GP.z], 0.95);
  const bEcho = kit.bubble(scene, 'chirp!', [GP.x - 2.2, GP.y + 3.6, GP.z - 2.5], 0.9);
  const bEnd = kit.bubble(scene, 'Chirp?', [0, 0, 0], 0.9);

  // S18-S20 equinox crowd
  const eqCrowd = kit.crowd(scene, 90, [-60, 44, 20, 95], 0, 31);

  // ---------------- screen-pinned labels (kept above the caption band) ----------------
  const lblTerr = liveLabel(scene, [0, 0, 0], 4, { maxChars: 11 });
  const lbl91 = kit.label(scene, '91 STEPS EACH', [0, 0, 0], 4);
  const lblCount = liveLabel(scene, [0, 0, 0], 4, { maxChars: 11 });
  const lblK = kit.label(scene, 'KUKULCAN', [0, 0, 0], 4);
  const lblRiver = kit.label(scene, 'RIVERS: 0', [0, 0, 0], 4);
  const lbl300 = kit.label(scene, 'ROAD: 300 m', [0, 0, 0], 4);
  const lblCen = kit.label(scene, 'CENOTE', [0, 0, 0], 4);
  const lblOld = kit.label(scene, 'OLDER PYRAMID', [0, 0, 0], 4);
  const lbl1931 = kit.label(scene, 'FOUND 1931', [0, 0, 0], 4);
  const lblEq = kit.label(scene, 'EQUINOX', [0, 0, 0], 4);
  const title = kit.label(scene, 'EL CASTILLO', [0, 0, 0], 4);
  const sub = kit.label(scene, 'Chichen Itza · Mexico', [0, 0, 0], 4);
  const pins = [
    [lblTerr, 0, 0.72, 0.1], [lbl91, 0, 0.72, 0.085], [lblCount, 0, 0.72, 0.1], [lblK, 0, 0.72, 0.085], [lblRiver, 0, 0.72, 0.085],
    [lbl300, 0, 0.72, 0.085], [lblCen, 0, 0.72, 0.085], [lblOld, 0, 0.72, 0.085], [lbl1931, 0, 0.72, 0.085], [lblEq, 0, 0.72, 0.085],
    [title, 0, 0.72, 0.1], [sub, 0, 0.36, 0.05],
  ];
  pins.forEach(([o]) => { o.visible = false; o.renderOrder = 12; });
  [bSlip, bWater, bWay, bChirp, bGus, bEcho, bEnd].forEach(b => (b.visible = false));

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const stairDir = a => [Math.sin(a), Math.cos(a)];

  // ---------------- timeline ----------------
  on(t => {
    const atCen = t >= T0(10) && t < T0(12);
    focusSun(atCen ? CEN.x : 0, atCen ? CEN.z - 60 : 0);
    const gk = prog(t, T0(18), 2.6, ease.inOut); setGolden(gk);
    stage.hemi.intensity = (1.5 - 0.5 * gk) * 0.78;
    if (gk > 0) { sun.target.position.set(0, 0, 0); sun.position.set(lerp(120, -230, gk), lerp(200, 70, gk), lerp(140, 60, gk)); }

    // S0 market
    market.forEach((m, n) => { m.p.visible = t < T0(4); const span = 190; m.p.position.set(-140 + (((m.x0 + m.v * t) % span) + span) % span, Math.abs(Math.sin(t * 8 + n)) * 0.1, m.z); });

    // S1-S3 mound, porters, rolling rocks, climber
    const mg = prog(t, T0(1) + 0.1, 2.2, ease.out), mShrink = prog(t, T0(4), 0.5, ease.in);
    mound.visible = t >= T0(1) && t < T0(4) + 0.5;
    mound.scale.set(R * (0.4 + 0.6 * mg), Math.max(0.01, HM * mg * (1 - mShrink)), R * (0.4 + 0.6 * mg));
    porters.forEach((q, n) => {
      q.p.visible = t >= T0(1) && t < T0(4);
      const c = ((t - T0(1)) * 0.45 + q.ph) % 1, out = c < 0.5 ? c * 2 : 2 - c * 2;   // walk in, walk out
      const r = lerp(R * 0.98, 44, out);
      q.p.position.set(Math.sin(q.a) * r, 0, Math.cos(q.a) * r + 6); q.p.rotation.y = q.a + (c < 0.5 ? Math.PI : 0); q.b.visible = c < 0.5;
    });
    rocks.forEach((q, n) => {
      const t0 = T0(2) + q.d0;
      q.m.visible = t >= T0(1) + 1.2 && t < T0(4) + 0.3;
      const s = Math.max(0, t - t0), r = s > 0 ? q.r0 + 4.5 * q.v * s * s + 3 * s : q.r0;
      const rr = Math.min(r, R + 12), y = surfY(rr) + 0.6;
      q.m.position.set(Math.sin(q.a) * rr, y * Math.min(1, mg + 0.001), Math.cos(q.a) * rr); q.m.rotation.set(s * 6 * q.v, q.a, s * 4);
    });
    climber.visible = t >= T0(2) - 0.05 && t < T0(4);
    { const up = prog(t, T0(2), D(2) + 0.6, ease.linear), slide = prog(t, T0(3) + 0.5, 1.2, ease.in), r = lerp(R + 1, 13, up) + (R + 3 - 13) * slide;
      const ca = 0.25; climber.position.set(Math.sin(ca) * r, surfY(r), Math.cos(ca) * r); climber.rotation.set(slide > 0 && slide < 1 ? -0.9 : 0.25, ca, 0); }
    bSlip.position.set(Math.sin(0.25) * 13 + 0.8, surfY(13) + 2.4, Math.cos(0.25) * 13 + 0.6);
    showPop(bSlip, t, T0(3) + 0.5, T0(4));

    // S4 terraces stack; S12-S14 the outer shell around the older pyramid
    const inOld = t >= T0(12) && t < T0(15);
    pyr.terraces.forEach((tg, i) => {
      const ta = T0(4) + 0.25 + i * 0.4, k = prog(t, ta, 0.4, ease.out);
      tg.visible = t >= ta && !(t >= T0(12) && t < T0(13) + 0.1);
      tg.position.y = i * pyr.th + (1 - k) * 10;
    });
    // stairs grow bottom -> top (S5)
    pyr.stairs.forEach((m, k) => { const g = t < T0(5) ? 0 : prog(t, T0(5) + 0.2 + k * 0.35, 2.4, ease.inOut); m.count = Math.floor(g * 91); m.visible = m.count > 0 && !(t >= T0(12) && t < T0(13) + 0.1); });
    pyr.bal.forEach((b, k) => { b.visible = t >= T0(5) + 2.9 + k * 0.1 && !(t >= T0(12) && t < T0(13) + 0.1); });
    pyr.heads.forEach(h => { h.visible = t >= T0(5) + 3.2 && !(t >= T0(12) && t < T0(13) + 0.1); });
    // temple drops in S8
    pyr.temple.visible = t >= T0(8) + 0.2 && !(t >= T0(12) && t < T0(13) + 0.1);
    pyr.temple.position.y = H + 18 * (1 - prog(t, T0(8) + 0.2, 0.8, ease.in));
    // nesting doll: inner pyramid alone (S12), shell grows around it (S13), x-ray tunnel (S14)
    inner.group.visible = inOld;
    let sc = 1, op = 1;
    if (t >= T0(13) && t < T0(14)) { const k = prog(t, T0(13) + 0.1, D(13) * 0.85, ease.inOut); sc = lerp(0.62, 1, k); op = lerp(0.3, 0.55, k); }
    else if (t >= T0(14) && t < T0(15)) { op = 0.36; }
    pyr.group.scale.set(sc, sc, sc); setOuterOpacity(op);
    if (op < 0.4) { pyr.mats.stair.opacity = 0.1; pyr.mats.bal.opacity = 0.15; }
    vis(tunnel, t, T0(14), T0(15)); tunnel.scale.z = Math.max(0.01, prog(t, T0(14) + 0.2, 1.3, ease.out)); tunnel.position.z = footD + 0.5 - 6.5 * tunnel.scale.z;
    explorer.visible = t >= T0(14) + 0.4 && t < T0(15); explorer.position.set(0, 0.05, lerp(footD + 3, footD - 9.5, prog(t, T0(14) + 0.4, 2.6, ease.inOut))); explorer.rotation.y = Math.PI;
    plazaCrowd.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(14); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    bWay.visible = false;

    // S6-S7 step markers climb, counter, top platform glows
    const climbEnd = T0(7) + D(7) * 0.55, cs = prog(t, T0(6), climbEnd - T0(6), ease.linear);
    const step = Math.min(90, Math.floor(cs * 91));
    markers.forEach(m => {
      m.visible = t >= T0(6) && t < T0(8);
      const [nx, nz] = stairDir(m.userData.a), d = footD - (step + 0.5) * run / 91;
      m.position.set(nx * d, (step + 1) * H / 91 + 0.05, nz * d);
    });
    lblCount.userData.set(t < climbEnd ? String(4 * (step + 1) - (step === 90 ? 0 : 0)) : '365 DAYS');
    showPop(lblCount, t, T0(7), T0(8), 0.3);
    topGlow.visible = t >= climbEnd && t < T0(8) + 0.25; topGlow.material.emissiveIntensity = 0.6 + 0.5 * Math.sin((t - climbEnd) * 10);

    // labels
    const nT = clamp(Math.floor((t - T0(4) - 0.25) / 0.4) + 1, 1, 9);
    lblTerr.userData.set(nT === 9 ? '9 TERRACES' : String(nT));
    showPop(lblTerr, t, T0(4) + 0.3, T0(5), 0.3);
    showPop(lbl91, t, T0(5) + 0.8, T0(6));
    showPop(lblK, t, T0(8) + 1.0, T0(9));
    showPop(lblRiver, t, T0(9) + 1.4, T0(10));
    showPop(lbl300, t, T0(11) + 0.2, T0(11) + 2.6);
    showPop(lblCen, t, T0(11) + 2.6, T0(12));
    showPop(lblOld, t, T0(12) + 0.2, T0(13));
    showPop(lbl1931, t, T0(14) + 0.6, T0(15));
    showPop(lblEq, t, T0(18) + 0.4, T0(19) + 0.6);
    showPop(title, t, T0(20) + 0.4, T0(21));
    showPop(sub, t, T0(20) + 0.9, T0(21));

    // S9 rain
    const rainOn = t >= T0(9) && t < T0(10);
    rainM.visible = rainOn; splashes.forEach(m => (m.visible = rainOn));
    if (rainOn) {
      const o = new THREE.Object3D();
      rainSeed.forEach(([x, z, h], n) => { const y = 30 - ((h + (t - T0(9)) * 28) % 30); o.position.set(x, y, z); o.updateMatrix(); rainM.setMatrixAt(n, o.matrix); });
      rainM.instanceMatrix.needsUpdate = true;
      splashes.forEach((m, n) => { const c = ((t * 2.2 + n * 0.37) % 1); m.scale.setScalar(0.4 + c * 2.5); m.material.opacity = 0.8 * (1 - c); });
    }
    thirsty.forEach((p, n) => { p.visible = t >= T0(9) && t < T0(10); p.rotation.y = Math.sin(t * 3 + n) * 0.6; p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.15; });
    showPop(bWater, t, T0(9) + 0.6, T0(10));

    // S10-S11 causeway + cenote
    walkers.forEach(w => { w.p.visible = t >= T0(10) && t < T0(12); const z = 140 + (((w.z0 + w.v * t) % 150) + 150) % 150; w.p.position.set(w.x, 0.5 + Math.abs(Math.sin(t * 7 + w.z0)) * 0.08, z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    ripples.forEach((m, n) => { const c = (t * 0.6 + n * 0.25) % 1; m.scale.setScalar(1 + c * 5); m.material.opacity = 0.6 * (1 - c); });
    swimmers.forEach((m, n) => { m.visible = atCen; m.position.set(CEN.x + Math.sin(t * 0.5 + n * 2) * 7, CEN.water + 0.1, CEN.z + Math.cos(t * 0.5 + n * 2) * 7); });

    // S15-S16 clap echo
    tourist.visible = t >= T0(15) && t < T0(17);
    tourist.scale.setScalar(1 + 0.08 * Math.max(0, Math.sin((t - T0(16)) * 18)) * (t > T0(16) && t < T0(16) + 1.2 ? 1 : 0));
    tourists.forEach((p, n) => { p.visible = t >= T0(15) && t < T0(18); p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    ringsOut.forEach((m, k) => {
      const t0 = T0(16) + 0.35 + k * 0.28, u = (t - t0) / 1.3;
      m.visible = t >= T0(16) && t < T0(17) && u > 0 && u < 1;
      m.position.set(0.5, 1.6 + u * 4, 40 - u * 12); m.scale.setScalar(0.6 + u * 4.5); m.material.opacity = 0.95 * (1 - u);
    });
    ringsBack.forEach((m, k) => {
      const t0 = T0(16) + 1.6 + k * 0.22, u = (t - t0) / 1.2;
      m.visible = t >= T0(16) && t < T0(17) && u > 0 && u < 1;
      m.position.set(0.5, 6 - u * 4, 27 + u * 12); m.scale.setScalar(5 - u * 3.8); m.material.opacity = 0.95 * Math.min(1, 1.2 - u);
    });
    showPop(bChirp, t, T0(16) + 2.0, T0(17));

    // S17 Gus flirts with the staircase; S20-S21 Gus on top
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17), 1.0, ease.out);
      gus.position.set(GP.x + lerp(10, 0, k), GP.y + lerp(7, 0, k), GP.z + lerp(6, 0, k));
      gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, k < 0.98);
      const bow = t > T0(17) + 1.2 ? Math.max(0, Math.sin((t - T0(17) - 1.2) * 5)) : 0;
      gus.rotation.z = -0.55 * bow; gus.position.y += Math.abs(Math.sin((t - T0(17)) * 6)) * 0.35 * (k >= 1); gus.scale.set(1, 1 + 0.12 * Math.sin(t * 9) * (k >= 1), 1 + 0.25 * (t > T0(17) + 1.2));
    } else if (t >= T0(20)) {
      gOn = true; const k = prog(t, T0(20) + 0.3, 1.8, ease.out), top = H + 6.1;
      gus.position.set(lerp(-14, 0.3, k), top + lerp(10, 0, k), lerp(14, 0.5, k)); gus.rotation.set(0, -Math.PI / 2 + 0.4 + Math.sin(t * 2.4) * 0.25 * (k > 0.98), 0); gus.scale.set(1, 1, 1); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    hearts.forEach((m, k) => { const t0 = T0(17) + 1.5 + k * 0.6, u = (t - t0) / 1.6; m.visible = t >= T0(17) && t < T0(18) && u > 0 && u < 1; m.position.set(GP.x - 0.4 + Math.sin(u * 6 + k) * 0.4, GP.y + 1.4 + u * 2.6, GP.z - 0.6); m.rotation.y = Math.PI / 2 + Math.sin(t * 3) * 0.4; m.scale.setScalar(0.6 + 0.6 * Math.sin(Math.min(1, u * 3) * Math.PI / 2)); });
    showPop(bGus, t, T0(17) + 1.1, T0(17) + 2.8);
    showPop(bEcho, t, T0(17) + 2.8, T0(18));
    pyr.heads.forEach(h => { h.userData.tongue && (h.userData.tongue.scale.z = 1 + 0.4 * Math.sin(t * 8)); });
    bEnd.position.set(gus.position.x + 0.5, gus.position.y + 1.7, gus.position.z); showPop(bEnd, t, T0(21) + 0.5, 1e9);

    // S18-S19 equinox serpent of light
    shadowMat.opacity = t >= T0(18) ? 0.62 * prog(t, T0(18) + 0.8, 2.0) : 0;
    tris.forEach((m, k) => { const t0 = T0(19) + 0.3 + k * 0.5; m.visible = t >= t0 && t >= T0(19); if (m.visible) m.material.opacity = clamp((t - t0) / 0.3) * (0.85 + 0.15 * Math.sin(t * 6 + k)); });
    headGlow.emissiveIntensity = t >= T0(19) ? 1.2 * prog(t, T0(19) + 0.3 + 7 * 0.5, 0.6) : 0;
    eqCrowd.forEach((p, n) => { p.visible = t >= T0(18); p.position.y = Math.abs(Math.sin(t * 4 + n * 1.3)) * 0.1 * (t > T0(19) + 3.8 ? 3 : 1); });
  });

  // pinned labels follow the camera
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  let dir;
  on(t => {
    if (!pins.some(([o]) => o.visible)) return;
    dir.apply(t); camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const tn = Math.tan(camera.fov * Math.PI / 360);
    pins.forEach(([o, sx, sy, frac]) => {
      if (!o.visible) return;
      const worldH = o.userData.baseScale ? o.userData.baseScale.y : o.scale.y, d = worldH / (frac * 2 * tn);
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, sx * d * tn).addScaledVector(_u, sy * d * tn);
    });
  });

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const G = GP;
  dir.add({ t0: 0, from: { pos: [-128, 2.4, LANEZ + 1], look: [-100, 2.6, LANEZ - 1] }, to: { pos: [-62, 3.6, LANEZ + 1], look: [-20, 5, LANEZ + 18] }, ease: ease.linear, push: 0, drift: 0 })   // S0 hook: through the market
    .add({ t0: T0(1), from: { pos: [-74, 6, 84], look: [0, 7, 0] }, to: { pos: [-34, 14, 46], look: [0, 9, 0] }, push: 0.06, drift: 0.45 })                  // S1 heap grows
    .add({ t0: T0(2), orbit: { center: [0, 0, 6], radius: 44, radius2: 34, height: 4, height2: 12, a0: 1.5, a1: -0.15, lookY: 8 }, push: 0 })                  // S2-S3 rocks roll, climber slides
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 70, radius2: 54, height: 12, height2: 28, a0: 0.85, a1: -0.65, lookY: 11 }, push: 0 })            // S4 terraces stack
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 58, radius2: 42, height: 3, height2: 17, a0: 0.25, a1: 1.3, lookY: 10 }, push: 0 });                 // S5 stairs grow
  dir.follow(T0(6), (t, u) => {                                                                                                                                       // S6-S7 race up the north stair with the marker
    const ce = T0(7) + D(7) * 0.55, s = ease.inOut(prog(t, T0(6), ce - T0(6), ease.linear)), d = footD - s * run, y = s * H, after = Math.max(0, t - ce);
    const a = 0.45 + after * 0.18;
    return { pos: [Math.sin(a) * (8 + after * 2.5), y + 4.5 + after * 2.2, d + Math.cos(a) * (8 + after * 2.5) + 2], look: [0, y + 1.2, d - 3 - s * 2] };
  });
  dir.add({ t0: T0(8), orbit: { center: [0, H, 0], radius: 30, radius2: 22, height: 4, height2: 9, a0: -0.7, a1: 0.55, lookY: 3.5 }, push: 0 })                    // S8 temple lands
    .add({ t0: T0(9), from: { pos: [RAIN.x + 14, 7, RAIN.z + 22], look: [RAIN.x - 10, 2.5, RAIN.z - 10] }, to: { pos: [RAIN.x + 1, 5, RAIN.z + 8], look: [RAIN.x - 9, 2.8, RAIN.z - 7] }, push: 0, drift: 0.45 }); // S9 rain soaks away
  dir.follow(T0(10), (t, u) => {                                                                                                                                      // S10-S11 dive along the causeway into the cenote
    const k = prog(t, T0(10), T0(11) + 1.6 - T0(10), ease.inOut), k2 = prog(t, T0(11) + 1.6, T1(11) - T0(11) - 1.2, ease.inOut);
    const A = [10, 16, 150], B = [9, 7, 268], C = [12, 9, 291];
    const pos = k2 > 0 ? B.map((v, i) => lerp(v, C[i], k2)) : A.map((v, i) => lerp(v, B[i], k));
    const look = k2 > 0 ? [lerp(0, -2, k2), lerp(0, CEN.water, k2), lerp(300, CEN.z + 2, k2)] : [0, lerp(0, 0, k), lerp(200, 300, k)];
    return { pos, look };
  });
  dir.add({ t0: T0(12), orbit: { center: [0, 0, 8], radius: 33, radius2: 27, height: 3, height2: 11, a0: -1.45, a1: 0.4, lookY: 8 }, push: 0 })               // S12-S13 old pyramid, new shell wraps it
    .add({ t0: T0(14), orbit: { center: [0, 0, 22], radius: 42, radius2: 31, height: 11, height2: 5, a0: 1.0, a1: 0.3, lookY: 4 }, push: 0 })                // S14 x-ray tunnel
    .add({ t0: T0(15), from: { pos: [-26, 1.9, 76], look: [0, 5, 34] }, to: { pos: [-7, 2.3, 53], look: [0, 7.5, 30] }, push: 0.03, drift: 0.4 })           // S15-S16 clap echo
    ;
  dir.follow(T0(17), (t, u) => { const a = lerp(1.4, 0.1, u), r = lerp(8.5, 5.5, u), g = gus.position;                    // S17 Gus flirts
    return { pos: [G.x + Math.sin(a) * r, 1.4, G.z + Math.cos(a) * r], look: [g.x, Math.max(1.4, g.y - 0.4), g.z] }; });
  dir
    .add({ t0: T0(18), orbit: { center: [-6, 0, 24], radius: 46, radius2: 33, height: 10, height2: 4, a0: -1.3, a1: -0.15, lookY: 9 }, push: 0 });           // S18 sun drops
  dir.follow(T0(19), (t, u) => { const k = ease.inOut(u), d = lerp(dTop + 2, dBot, k), y = yLine(d);                                           // S19 ride down beside the serpent of light
    return { pos: [XW - 13 + 3 * k, y + 4.5 - 1.5 * k, d + 9], look: [XW, y + 0.5, d - 2] }; });
  dir
    .add({ t0: T0(20), from: { pos: [-120, 22, 126], look: [0, 16, 0] }, to: { pos: [-6, H + 8.4, 6.5], look: [0.3, H + 5.9, 0.5] }, ease: ease.inOut, push: 0, drift: 0.35 }); // S20-S21 golden reveal, Gus on top

  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(10), T0(15), at(/^91/), at(/364/), at(/365/), at(/^300/), at(/1931/), T0(17) + 1.2, T0(19) + 3.8, T0(20) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.5, T0(4) + 0.3, T0(5) + 0.8, T0(7), T0(8) + 1.0, T0(9) + 0.6, T0(9) + 1.4, T0(11) + 0.2, T0(11) + 2.6, T0(12) + 0.2, T0(14) + 0.6, T0(16) + 2.0, T0(17) + 1.1, T0(17) + 2.8, T0(18) + 0.4, T0(20) + 0.4, T0(21) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 9; i++) sfx.push({ t: T0(4) + 0.25 + i * 0.4 + 0.35, type: 'thud' });
  sfx.push({ t: T0(8) + 1.0, type: 'thud' }, { t: T0(7) + D(7) * 0.55, type: 'ding' }, { t: T0(19) + 0.3 + 3.5, type: 'ding' }, { t: T0(16) + 0.35, type: 'thud' });

  // labels and bubbles draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder >= 10) o.material.depthTest = false; });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; pyr.group.traverse(o => o.isMesh && !o.isInstancedMesh && occ.push(o));
  [[[G.x + 6, 1.2, G.z + 4.5], [G.x, G.y + 0.6, G.z], 'S17'], [[-38, 5, 50], [XW, 8, 22], 'S18'], [[-8, 2.3, 55], [0.5, 1.5, 41], 'S16']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b)) console.error('blocked shot', n); });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

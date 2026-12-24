// Chand Baori (Abhaneri) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { A, LH, INS, NL, BOT, sOf, levelAt, STEPS, instBoxes, withFollow, hudPlace, liveLabel,
  HOUSE_COLORS, house, autoRickshaw, tractor, camelCart, motorbike, potCarrier, temple, rain } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const occluders = [];
  const occ = m => { m.traverse(x => x.isMesh && occluders.push(x)); return m; };

  // ---------------- ground with a square hole for the pit ----------------
  const SAND = 0xe3c99c, FAR = 700;
  kit.plane(scene, [2 * FAR, FAR - A], SAND, [0, 0, -(A + (FAR - A) / 2)]);
  kit.plane(scene, [2 * FAR, FAR - A], SAND, [0, 0, A + (FAR - A) / 2]);
  kit.plane(scene, [FAR - A, 2 * A], SAND, [A + (FAR - A) / 2, 0, 0]);
  kit.plane(scene, [FAR - A, 2 * A], SAND, [-(A + (FAR - A) / 2), 0, 0]);
  kit.plane(scene, [2 * FAR, 16], 0xd4b98c, [0, 0.02, 65]);                       // village street
  kit.plane(scene, [10, 120], 0xd4b98c, [0, 0.015, 120]);                         // lane to the well

  // ---------------- the pit: 13 levels, each one 1 m narrower per side ----------------
  const pit = new THREE.Group(); scene.add(pit);
  const OUT = A + 3, levels = [];
  for (let k = 0; k < NL; k++) {
    const s = sOf(k), y0 = -(k + 1) * LH, h = LH - (k === 0 ? 0.01 : 0), th = OUT - s;
    const col = k % 2 ? 0xc6ad84 : 0xcfb78d;
    const g = new THREE.Group(); pit.add(g);
    kit.box(g, [2 * OUT, h, th], col, [0, y0, s + th / 2]);
    kit.box(g, [2 * OUT, h, th], col, [0, y0, -(s + th / 2)]);
    kit.box(g, [th, h, 2 * s], col, [s + th / 2, y0, 0]);
    kit.box(g, [th, h, 2 * s], col, [-(s + th / 2), y0, 0]);
    levels.push(g); occ(g);
  }
  const floorMat = kit.mat(0xa88c64, { unique: true });
  const floor = kit.box(scene, [1, 0.3, 1], 0, [0, -0.3, 0], { material: floorMat }); floor.castShadow = false;
  const setFloor = n => { const y = -n * LH, s = n === 0 ? A : sOf(n - 1); floor.position.y = y - 0.15; floor.scale.set(2 * s, 1, 2 * s); };

  // level highlight rings (S10 count-down)
  const rings = [];
  for (let k = 0; k < NL; k++) {
    const s = sOf(k), y = -(k + 1) * LH + 0.04, m = kit.mat(0xffd36b, { unique: true, emissive: 0xffb02e, emissiveIntensity: 1.2 });
    const g = new THREE.Group(); scene.add(g);
    for (const [w, d, x, z] of [[2 * s + 0.4, 0.25, 0, s - 0.1], [2 * s + 0.4, 0.25, 0, -s + 0.1], [0.25, 2 * s, s - 0.1, 0], [0.25, 2 * s, -s + 0.1, 0]]) {
      const b = kit.box(g, [w, 0.08, d], 0, [x, y, z], { material: m }); b.castShadow = false;
    }
    g.visible = false; rings.push(g);
  }

  // ---------------- the stairs: double flights (Λ) on the east, west and south walls ----------------
  const RUN = 0.22, NS = STEPS.n, RISE = LH / NS, DEP = STEPS.depth, LAM = 2 * NS * RUN;
  const SIDES = ['E', 'S', 'W'];
  const steps = [], apexes = {};             // apexes[side+k] = [u...]
  const stepPos = (side, k, u, dd) => {
    const s = sOf(k) - dd;
    return side === 'S' ? [u, s] : side === 'E' ? [s, u] : [-s, u];
  };
  for (let k = 0; k < NL; k++) SIDES.forEach((side, si) => {
    const s = sOf(k), nL = Math.floor((2 * s - 1.8) / LAM), list = [];
    for (let a = 0; a < nL; a++) {
      const u0 = (a - (nL - 1) / 2) * LAM; list.push(u0);
      for (const sg of [-1, 1]) for (let j = 0; j < NS; j++) {
        const u = u0 + sg * (j + 0.5) * RUN, top = -k * LH - j * RISE, bot = -(k + 1) * LH, hh = top - bot;
        const [x, z] = stepPos(side, k, u, DEP / 2);
        const sz = side === 'S' ? [RUN, hh, DEP] : [DEP, hh, RUN];
        steps.push({ x, z, bot, hh, sz, top, k, side, si, a, nL, sg, j, u });
      }
    }
    apexes[side + k] = list;
  });
  // reveal times: one Λ on the east wall pops in S7, the rest sweep down level by level in S8
  const firstA = apexes['E1'].reduce((b, u, i, l) => (Math.abs(u) < Math.abs(l[b]) ? i : b), 0);
  steps.forEach(st => {
    if (st.side === 'E' && st.k === 1 && st.a === firstA) st.rt = T0(7) + 0.1 + st.j * 0.035;
    else st.rt = T0(8) + 0.15 + (st.k / (NL - 1)) * (D(8) - 1.3) + st.si * 0.1 + (st.a / Math.max(1, st.nL)) * 0.35 + st.j * 0.012;
  });
  const stepMat = kit.mat(0xdcc7a1, { unique: true });
  const stepMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stepMat, steps.length);
  stepMesh.castShadow = stepMesh.receiveShadow = true; scene.add(stepMesh);
  const _o = new THREE.Object3D();
  const setStep = (i, k) => {
    const st = steps[i], kk = Math.max(0.001, k);
    _o.position.set(st.x, st.bot + st.hh * kk / 2, st.z); _o.scale.set(st.sz[0], st.hh * kk, st.sz[2]); _o.updateMatrix(); stepMesh.setMatrixAt(i, _o.matrix);
  };
  let stepMode = null;
  // glowing steps at the waterline
  const glowMat = kit.mat(0xffe08a, { unique: true, emissive: 0xffb52e, emissiveIntensity: 1.4 });
  const glow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowMat, 900); glow.count = 0; glow.castShadow = false; scene.add(glow);
  console.error(`chand-baori: ${steps.length} steps`);

  // ---------------- the water ----------------
  const water = kit.water(scene, [1, 1], [0, -10, 0]);
  const WK = [   // [t, y] keyframes; null = hidden. Equal times = hard jump (on a cut)
    [0, null], [T0(4) + 3.9, null], [T0(4) + 3.9, -19.3], [T1(4), -14.2],
    [T0(5) + 0.3, -12.6], [T1(5) - 0.2, -17.0], [T0(9), -17.0], [T0(9), -12.6], [T1(9) - 0.2, -18.1],
    [T0(11) + 0.3, -18.1], [T1(11) - 0.1, -5.2], [T0(14), -5.2], [T0(14), -18.8],
    [T0(18) + 0.2, -18.8], [T1(18), -9.5], [T0(19), -9.5], [T0(19), -12.2], [1e9, -12.2]];
  const waterY = t => {
    let i = 0; while (i < WK.length - 1 && WK[i + 1][0] <= t) i++;
    const [ta, ya] = WK[i], [tb, yb] = WK[Math.min(i + 1, WK.length - 1)];
    if (ya == null) return null; if (yb == null || tb <= ta) return ya;
    return lerp(ya, yb, ease.inOut(clamp((t - ta) / (tb - ta))));
  };

  // ---------------- village around the well ----------------
  const village = new THREE.Group(); scene.add(village);
  const rH = rng(21), houses = [];
  for (let x = -170; x <= 170; x += 13) for (let z = -170; z <= 170; z += 13) {
    const jx = x + (rH() - 0.5) * 4, jz = z + (rH() - 0.5) * 4;
    if (Math.abs(jx) < A + 14 && Math.abs(jz) < A + 14) continue;
    if (jx > 30 && jx < 78 && jz > -30 && jz < 24) continue;                // temple precinct
    if (jz > 54 && jz < 77) continue;                                         // street (houses placed below)
    if (Math.abs(jx) < 9 && jz > 30) continue;                               // lane to the well
    if (rH() > 0.72) continue;
    const w = 7 + rH() * 4, d = 7 + rH() * 4, h = 3.5 + rH() * 3.5;
    houses.push(occ(house(kit, village, [jx, jz], w, d, h, HOUSE_COLORS[Math.floor(rH() * HOUSE_COLORS.length)], Math.floor(rH() * 4) * Math.PI / 2)));
  }
  for (let x = -170; x <= 170; x += 10.5) for (const [z, ry] of [[52.5, 0], [77.5, Math.PI]]) {
    if (Math.abs(x) < 8) continue;
    const w = 8 + rH() * 1.5, h = 4 + rH() * 4;
    houses.push(occ(house(kit, village, [x + (rH() - 0.5) * 1.2, z], w, 7, h, HOUSE_COLORS[Math.floor(rH() * HOUSE_COLORS.length)], ry)));
  }
  const rT = rng(8);
  for (let n = 0; n < 70; n++) {
    const x = -160 + rT() * 320, z = -160 + rT() * 320;
    if ((Math.abs(x) < A + 6 && Math.abs(z) < A + 6) || (z > 56 && z < 74) || (x > 28 && x < 80 && z > -32 && z < 26)) continue;
    kit.tree(village, [x, 0, z], 1.4 + rT() * 1.2);
  }
  // the temple next door (east)
  const TX = 54, TZ = -4;
  const tmp = occ(temple(kit, scene, [TX, TZ]));

  // street traffic
  const traffic = [];
  const addV = (o, z, v, x0) => traffic.push({ o, z, v, x0 });
  addV(camelCart(kit, scene), 61.5, 2.2, 64.5);
  addV(autoRickshaw(kit, scene), 61.5, 7.5, 48.25);
  addV(autoRickshaw(kit, scene), 64.5, -6.5, 69.75);
  addV(tractor(kit, scene), 64.5, -4.2, 240);
  addV(motorbike(kit, scene, 0xe86a5c), 61.5, 9.5, 260);
  addV(motorbike(kit, scene, 0x4f8fd6), 64.5, -8.5, 111.75);
  addV(kit.car(scene, [0, 0, 0], 0xffffff), 61.5, 6, 120);
  addV(camelCart(kit, scene), 64.5, -2.0, 300);
  const walkers = [];
  for (let n = 0; n < 26; n++) {
    const p = potCarrier(kit, scene, [0, 0, 0], 0.95 + (n % 3) * 0.05);
    walkers.push({ p, z: n % 2 ? 58 + (n % 5) * 0.4 : (n % 4 ? 59.5 : 72.5), v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25), x0: (n * 53) % 340 });
  }
  const wrap = (x0, v, t) => -170 + (((x0 + v * t) % 340) + 340) % 340;

  // ---------------- props for the beats ----------------
  // rain cloud + rain
  const cloud = new THREE.Group(); scene.add(cloud);
  const rC = rng(3);
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rC() * 3, 1), kit.mat(0x9aa4ae, { roughness: 1 })); m.position.set((rC() - 0.5) * 16, (rC() - 0.5) * 2.5, (rC() - 0.5) * 9); cloud.add(m); }
  cloud.visible = false;
  const rainM = rain(scene, 700);

  // pond (S1-S3)
  const mud = kit.plane(scene, [26, 26], 0x9c7d5a, [0, 0.03, 0]);
  const pond = kit.water(scene, [24, 24], [0, 0.07, 0]);
  const puffMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, roughness: 1 });
  const puffs = [];
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), puffMat); m.userData = { x: (rC() - 0.5) * 18, z: (rC() - 0.5) * 18, ph: rC() }; m.visible = false; scene.add(m); puffs.push(m); }
  const pondFolk = [potCarrier(kit, scene, [-14.5, 0, 6]), potCarrier(kit, scene, [-14, 0, 9]), potCarrier(kit, scene, [13.5, 0, 11])];
  // the sun
  const sunG = new THREE.Group(); sunG.position.set(95, 46, -95); scene.add(sunG);
  sunG.add(new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd25a, fog: false })));
  const rays = new THREE.Group(); sunG.add(rays);
  for (let n = 0; n < 12; n++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7, 0.4), new THREE.MeshBasicMaterial({ color: 0xffb43a, fog: false })); const a = n / 12 * Math.PI * 2; r.position.set(Math.cos(a) * 14, Math.sin(a) * 14, 0); r.rotation.z = a - Math.PI / 2; rays.add(r); }
  sunG.lookAt(-25, 3, 25); sunG.visible = false;
  const lblEvap = kit.label(scene, 'EVAPORATION', [0, 7.5, 0], 2.4); lblEvap.visible = false;

  // water-table label + arrow (S5)
  const lblWT = kit.label(scene, 'WATER TABLE', [0, 0, 0], 1.9); lblWT.visible = false;
  const arrow = new THREE.Group(); scene.add(arrow);
  const arM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const arC = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 12), arM); arC.rotation.x = Math.PI; arC.position.y = 0.7; arrow.add(arC);
  const arS = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 10), arM); arS.position.y = 2.5; arrow.add(arS);
  arrow.visible = false;

  // villager with rope and bucket (S6): rope drapes down the south terraces
  const VX = 2, VZ = A + 0.7;
  const villager = kit.person(scene, [VX, 0, VZ], 1.0); villager.rotation.y = Math.PI; villager.visible = false;
  const ropePts = [new THREE.Vector3(VX, 1.1, A + 0.35), new THREE.Vector3(VX, 0.05, A - 0.05)];
  for (let k = 0; k < NL - 1; k++) { const s = sOf(k), s1 = sOf(k + 1), y = -(k + 1) * LH + 0.05; ropePts.push(new THREE.Vector3(VX, y, s - 0.05), new THREE.Vector3(VX, y, s1 - 0.05)); }
  const ropeMat = kit.mat(0x8a5a2b, { unique: true });
  const ropeSegs = [], ropeLen = [0];
  for (let i = 0; i < ropePts.length - 1; i++) { ropeSegs.push(kit.rod(scene, ropePts[i].toArray(), ropePts[i + 1].toArray(), 0.11, 0, { material: ropeMat })); ropeLen.push(ropeLen[i] + ropePts[i].distanceTo(ropePts[i + 1])); }
  ropeSegs.forEach(r => (r.visible = false));
  const bucket = kit.box(scene, [0.6, 0.6, 0.6], 0x7a6a5a, [0, 0, 0], { center: true }); bucket.visible = false;
  const nope = kit.bubble(scene, 'Nope.', [VX - 0.3, 2.2, VZ], 1.0); nope.visible = false;
  const ropeAt = L => { for (let i = 0; i < ropeSegs.length; i++) if (L <= ropeLen[i + 1]) return { i, k: (L - ropeLen[i]) / (ropeLen[i + 1] - ropeLen[i]) }; return { i: ropeSegs.length - 1, k: 1 }; };

  // villager walking down the south steps with the waterline (S9)
  const stepTopFor = (side, k, apexIdx, sg, j) => {
    const u = apexes[side + k][apexIdx] + sg * (j + 0.5) * RUN, [x, z] = stepPos(side, k, u, DEP / 2);
    return new THREE.Vector3(x, -k * LH - j * RISE, z);
  };
  const nearestApex = (side, k, u) => apexes[side + k].reduce((b, v, i, l) => (Math.abs(v - u) < Math.abs(l[b] - u) ? i : b), 0);
  const walker9 = potCarrier(kit, scene, [0, 0, 0]); walker9.visible = false;
  const onStepAt = (side, y, u, sg) => {                         // the step whose top sits just above water level y
    const k = levelAt(y + 0.001), j = clamp(Math.floor((-k * LH - y) / RISE) - 0, 0, NS - 1);
    const a = nearestApex(side, k, u); return stepTopFor(side, k, a, sg, j);
  };

  // villager walking down a few flooded steps (S13), west wall level 3
  const fill13 = potCarrier(kit, scene, [0, 0, 0]); fill13.visible = false;
  const a13 = nearestApex('W', 3, 1.5);
  const path13 = [new THREE.Vector3(-15.0, -3 * LH, apexes.W3[a13] + 3.2), new THREE.Vector3(-15.0, -3 * LH, apexes.W3[a13] + 0.15)];
  for (let j = 0; j < 5; j++) path13.push(stepTopFor('W', 3, a13, 1, 0).setY(-3 * LH - j * RISE).setZ(apexes.W3[a13] + (j + 0.5) * RUN));
  const splash = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9 }));
  splash.rotation.x = Math.PI / 2; splash.visible = false; scene.add(splash);

  // people hanging out at the bottom (S15) + cool air + thermometer
  const chill = [], rP = rng(15);
  for (let n = 0; n < 18; n++) {
    const k = 9 + (n % 3), side = ['S', 'E', 'W', 'N'][Math.floor(rP() * 4)], s1 = sOf(k + 1) + 0.25, u = (rP() - 0.5) * 2 * (s1 - 1.2);
    const [x, z] = side === 'S' ? [u, s1] : side === 'N' ? [u, -s1] : side === 'E' ? [s1, u] : [-s1, u];
    const p = n % 4 === 0 ? potCarrier(kit, scene, [x, -(k + 1) * LH, z]) : kit.person(scene, [x, -(k + 1) * LH, z]);
    if (n % 3 === 1) p.scale.y = 0.72;                                    // sitting
    p.visible = false; chill.push(p);
  }
  const coolMat = kit.mat(0x9fd8ff, { unique: true, transparent: true, opacity: 0.45, emissive: 0x6fc4ff, emissiveIntensity: 0.5 });
  const cool = [];
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), coolMat); m.userData = { x: (rP() - 0.5) * 10, z: (rP() - 0.5) * 10, ph: rP() }; m.visible = false; scene.add(m); cool.push(m); }
  const thermo = new THREE.Group(); thermo.position.set(-2.2, -18, -6.0); scene.add(thermo);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 12), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.85 })); tube.position.y = 1.5; thermo.add(tube);
  const liqMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10), liqMat); bulb.position.y = 0.35; thermo.add(bulb);
  const liqGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 10); liqGeo.translate(0, 0.5, 0);
  const liq = new THREE.Mesh(liqGeo, liqMat); liq.position.y = 0.5; thermo.add(liq);
  thermo.visible = false;

  // pavilion + galleries on the north side (S17)
  const pav = new THREE.Group(); scene.add(pav);
  const PS = 0xc4a57c, PD = 0x4a3a2c, pavParts = [];
  const pBlock = kit.box(pav, [18, 13.5, A - 9], PS, [0, -13.5, -(9 + (A - 9) / 2)]);
  pavParts.push({ o: pBlock, t: 0 });
  for (let f = 0; f < 4; f++) {
    const g = new THREE.Group(); pav.add(g); const yb = -13.5 + f * 3.375;
    kit.box(g, [16.4, 2.5, 0.3], PD, [0, yb + 0.35, -9.0]);
    kit.box(g, [18.4, 0.35, 1.6], PS, [0, yb + 2.9, -8.3]);
    for (let x = -8; x <= 8.01; x += 1.6) kit.box(g, [0.42, 2.6, 0.42], 0xd9bf98, [x, yb + 0.3, -8.0]);
    kit.box(g, [3.2, 1.2, 1.4], 0xd9bf98, [0, yb + 1.0, -7.4]);                 // jharokha balcony
    kit.box(g, [3.6, 0.3, 1.8], PS, [0, yb + 2.3, -7.4]);
    pavParts.push({ o: g, t: 0.35 + f * 0.45 });
  }
  const top = new THREE.Group(); pav.add(top);
  kit.box(top, [24, 1.0, 7], PS, [0, 0, -(A + 3.5)]);
  kit.box(top, [22, 5, 5], 0xd2b48a, [0, 1, -(A + 4)]);
  for (let x = -10.5; x <= 10.51; x += 2.1) kit.box(top, [0.5, 4.2, 0.5], 0xe2c9a2, [x, 1, -(A + 0.9)]);
  kit.box(top, [23, 0.6, 2.6], PS, [0, 5.2, -(A + 1.6)]);
  for (const x of [-7, 0, 7]) {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box(top, [0.3, 2, 0.3], 0xe2c9a2, [x + dx, 6, -(A + 4) + dz]);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xe2c9a2)); dome.position.set(x, 8.1, -(A + 4)); dome.castShadow = true; top.add(dome);
    kit.box(top, [3, 0.3, 3], PS, [x, 7.9, -(A + 4)]);
  }
  pavParts.push({ o: top, t: 2.2 });
  occ(pav); pav.visible = false;
  const lblGal = kit.label(scene, 'PILLARED GALLERIES', [0, 3.5, -9], 2.0); lblGal.visible = false;
  const lblTemple = kit.label(scene, 'TEMPLE NEXT DOOR', [TX - 6, 13, TZ + 8], 3.0); lblTemple.visible = false;
  const pilgrims = [];
  for (let n = 0; n < 9; n++) pilgrims.push(kit.person(scene, [0, 0, 0], 0.95 + (n % 3) * 0.05));

  // Gus
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const gusFinal = kit.pigeon(scene, 0.9); gusFinal.visible = false;
  const wings = kit.bubble(scene, '…wings!', [0, 0, 0], 0.75); wings.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.1); next.visible = false;
  // Gus's hop path: down two flights of the east wall, levels 2 and 3
  const hops = [];
  {
    const k = 2, a = nearestApex('E', k, 3);
    hops.push(new THREE.Vector3(sOf(k) + 0.45, -k * LH, apexes['E' + k][a] + 1.0), new THREE.Vector3(sOf(k) + 0.3, -k * LH, apexes['E' + k][a] + 0.2));
    for (let j = 0; j < NS; j++) hops.push(stepTopFor('E', k, a, -1, j));
    const zEnd = hops[hops.length - 1].z, k2 = 3, a2 = nearestApex('E', k2, zEnd - 1.5), xL = sOf(k2) + 0.22;
    hops.push(new THREE.Vector3(xL, -(k + 1) * LH, zEnd - 0.4));
    const z2 = apexes['E' + k2][a2]; const nW = Math.max(1, Math.round(Math.abs(z2 - zEnd) / 0.5));
    for (let q = 1; q <= nW; q++) hops.push(new THREE.Vector3(xL, -(k + 1) * LH, lerp(zEnd - 0.4, z2 + 0.1, q / nW)));
    for (let j = 0; j < NS; j++) hops.push(stepTopFor('E', k2, a2, -1, j));
  }
  const HOP = 0.125, G0 = T0(16) + 0.15, GFLY = Math.max(G0 + hops.length * HOP + 0.35, T1(16) - 1.25);
  const gusAt = t => {          // {pos (with hop arc), base (smooth), dir}
    const f = clamp((t - G0) / HOP, 0, hops.length - 1), i = Math.min(hops.length - 2, Math.floor(f)), k = f - i;
    const a = hops[i], b = hops[i + 1], base = a.clone().lerp(b, k), pos = base.clone(); pos.y += Math.sin(k * Math.PI) * 0.28;
    return { pos, base, dir: b.clone().sub(a) };
  };

  // titles / HUD
  const hud = [];
  const H = (s, ox, oy, D = 12) => { hud.push({ s, ox, oy, D }); s.visible = false; return s; };
  const lbl13 = H(kit.label(scene, '13 LEVELS', [0, 0, 0], 1.25), 0, 0.66);
  const cnt = H(liveLabel(scene, [0, 0, 0], 1.25, { maxChars: 15 }), 0, -0.66);
  const lblCool = H(kit.label(scene, '5–6 °C COOLER', [0, 0, 0], 1.15, { color: '#bfe8ff' }), 0, 0.66);
  const lblYears = H(kit.label(scene, '1,000+ YEARS', [0, 0, 0], 1.25), 0, 0.66);
  const title = H(kit.label(scene, 'CHAND BAORI', [0, 0, 0], 1.6), 0, 0.68);
  const sub = H(kit.label(scene, 'Abhaneri · Rajasthan', [0, 0, 0], 0.75), 0, 0.38);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // traffic + street life
    traffic.forEach(v => { v.o.position.set(wrap(v.x0, v.v, t), 0, v.z); v.o.rotation.y = v.v > 0 ? 0 : Math.PI; v.o.userData.walk && v.o.userData.walk(t); });
    walkers.forEach((w, n) => { w.p.position.set(wrap(w.x0, w.v, t), Math.abs(Math.sin(t * 7 + n)) * 0.06, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    tmp.userData.flag.rotation.y = Math.sin(t * 5) * 0.4;

    // S0-S1 cloud and rain
    const cloudOn = (t < T0(2)) || (t >= T0(11) && t < T0(12)) || (t >= T0(18) && t < T0(19));
    cloud.visible = cloudOn;
    if (t < T0(1)) cloud.position.set(lerp(-34, -6, t / T0(1)), 17, 34);
    else if (t < T0(2)) cloud.position.set(lerp(-4, 4, prog(t, T0(1), D(1), ease.linear)), 19, lerp(2, -2, prog(t, T0(1), D(1))));
    else if (t < T0(12)) cloud.position.set(0, 30, -4);
    else cloud.position.set(lerp(-10, 10, prog(t, T0(18), D(18))), 30, -6);
    if (t < T0(1)) rainM.userData.set(t, [cloud.position.x, cloud.position.z], 9, 0, 16, prog(t, 2.6, 0.8) * (1 - prog(t, T1(0) - 0.4, 0.4)));
    else if (t < T0(2)) rainM.userData.set(t, [0, 0], 14, 0, 18, 1 - prog(t, T1(1) - 0.3, 0.3));
    else if (t >= T0(11) && t < T0(12)) rainM.userData.set(t, [3, -3], 11, -14, 12, 1);
    else if (t >= T0(18) && t < T0(19)) rainM.userData.set(t, [0, 0], 20, -12, 24, 1);
    else rainM.visible = false;

    // S1-S3 pond
    const pondOn = t >= T0(1) && t < T0(4) + 0.25;
    mud.visible = pondOn; pond.visible = pondOn;
    const fill = prog(t, T0(1) + 0.3, D(1) - 0.3, ease.out) * (1 - 0.72 * prog(t, T0(3) + 0.2, D(3) - 0.2, ease.inOut));
    pond.scale.set(Math.max(0.01, fill), Math.max(0.01, fill), 1); pond.visible = pondOn && fill > 0.02;
    pondFolk.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4); p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08; p.rotation.y = Math.sin(t * 2 + n) * 0.6 + (n === 2 ? Math.PI : 0); });
    sunG.visible = t >= T0(2) && t < T0(4); rays.rotation.z = t * 0.8; sunG.scale.setScalar(1 + 0.05 * Math.sin(t * 6));
    puffs.forEach(m => {
      const u = m.userData, life = ((t - T0(3)) * 0.55 + u.ph) % 1;
      m.visible = t >= T0(3) && t < T0(4); if (!m.visible) return;
      const r = Math.sqrt(fill) * 0.95;
      m.position.set(u.x * r, 0.3 + life * 9, u.z * r); m.scale.setScalar(0.4 + life * 1.6);
    });
    puffMat.opacity = 0.7;
    vis(lblEvap, t, T0(3) + 0.7, T0(4)); if (lblEvap.visible) pop(lblEvap, t, T0(3) + 0.7);

    // S4 dig the pit level by level
    let n = 0;
    levels.forEach((g, k) => { const tk = T0(4) + 0.25 + k * 0.27; g.visible = t >= tk; if (g.visible) n = k + 1; });
    setFloor(n);

    // water
    const wy = waterY(t);
    water.visible = wy != null;
    if (wy != null) { const s = sOf(levelAt(wy)) + 0.05; water.position.y = wy; water.scale.set(2 * s, 2 * s, 1); }

    // S5 water table label + arrow
    const wtOn = t >= T0(5) && t < T0(6);
    vis(lblWT, t, T0(5) + 0.4, T0(6)); if (lblWT.visible) { pop(lblWT, t, T0(5) + 0.4); lblWT.position.set(-1.5, (wy ?? -14) + 2.6, -2); }
    arrow.visible = wtOn; arrow.position.set(4.2, (wy ?? -14) + 1.2 - ((t * 1.6) % 1) * 0.6, -2);

    // S6 rope and bucket
    const ropeOn = t >= T0(6) && t < T0(7);
    villager.visible = ropeOn || (t >= T0(5) && t < T0(6));
    villager.rotation.x = ropeOn ? 0.12 + Math.sin(t * 3) * 0.04 : 0;
    const L = ropeOn ? lerp(1.2, ropeLen[ropeLen.length - 1] * 0.86, prog(t, T0(6) + 0.2, D(6) - 0.4, ease.inOut)) : 0;
    const ra = ropeAt(L);
    ropeSegs.forEach((r, i) => kit.growRod(r, !ropeOn ? 0 : i < ra.i ? 1 : i === ra.i ? ra.k : 0));
    bucket.visible = ropeOn;
    if (ropeOn) { const tip = ropePts[ra.i].clone().lerp(ropePts[ra.i + 1], ra.k); bucket.position.set(tip.x, tip.y + 0.3, tip.z + 0.05); bucket.rotation.y = t * 1.2; }
    vis(nope, t, T0(6) + 2.2, T0(7)); if (nope.visible) pop(nope, t, T0(6) + 2.2);

    // stairs
    const mode = t < T0(7) ? 'none' : t < T1(8) + 0.4 ? 'anim' : 'full';
    stepMesh.visible = mode !== 'none';
    if (mode === 'anim' || (mode !== stepMode && mode === 'full')) {
      for (let i = 0; i < steps.length; i++) setStep(i, mode === 'full' ? 1 : prog(t, steps[i].rt, 0.3, ease.back));
      stepMesh.instanceMatrix.needsUpdate = true;
    }
    stepMode = mode;
    // glowing steps at the waterline (S9, S13)
    const glowOn = wy != null && ((t >= T0(9) && t < T0(10)) || (t >= T0(13) && t < T0(14)));
    glow.visible = glowOn;
    if (glowOn) {
      let c = 0; const pulse = 1.04 + 0.03 * Math.sin(t * 10);
      for (const st of steps) if (st.top >= wy - 0.02 && st.top < wy + 0.34 && c < 900) {
        _o.position.set(st.x, st.top - 0.06, st.z); _o.scale.set(st.sz[0] * pulse, 0.14, st.sz[2] * pulse); _o.updateMatrix(); glow.setMatrixAt(c++, _o.matrix);
      }
      glow.count = c; glow.instanceMatrix.needsUpdate = true; glowMat.emissiveIntensity = 1.1 + 0.5 * Math.sin(t * 8);
    }
    // S9 walker follows the waterline
    walker9.visible = t >= T0(9) && t < T0(10);
    if (walker9.visible) { const p = onStepAt('S', wy, -2.5, 1); walker9.position.set(p.x, p.y, p.z - 0.25); walker9.rotation.y = Math.PI / 2 + 0.4; }

    // S10 level rings + counters
    rings.forEach((g, k) => { const tk = T0(10) + 0.3 + k * 0.2; g.visible = t >= tk && t < T0(11); if (g.visible) g.children[0].material.emissiveIntensity = 0.6 + 1.6 * Math.max(0, 1 - (t - tk) / 0.6); });
    vis(lbl13, t, T0(10) + 0.5, T0(11)); if (lbl13.visible) pop(lbl13, t, T0(10) + 0.5);
    vis(cnt, t, T0(10) + 1.2, T0(11));
    if (cnt.visible) { pop(cnt, t, T0(10) + 1.2); const v = Math.round(3500 * prog(t, T0(10) + 1.2, D(10) - 1.6, ease.out) / 10) * 10; cnt.userData.set(`≈ ${v.toLocaleString('en-US')} STEPS`); }

    // S13 walk down a few flooded steps and fill the pot
    fill13.visible = t >= T0(12) && t < T0(14);
    if (fill13.visible) {
      const f = clamp((t - (T0(12) + 0.3)) / 0.42, 0, path13.length - 1), i = Math.min(path13.length - 2, Math.floor(f)), k = f - i;
      const p = path13[i].clone().lerp(path13[i + 1], k); fill13.position.set(p.x + 0.1, p.y + (i > 1 ? Math.sin(k * Math.PI) * 0.06 : Math.abs(Math.sin(t * 7)) * 0.05), p.z);
      fill13.rotation.y = -Math.PI / 2;
      const dip = prog(t, T1(13) - 1.6, 0.5) * (1 - prog(t, T1(13) - 0.7, 0.5));
      fill13.rotation.z = -0.35 * dip; fill13.userData.pot.position.set(0.5 * dip, 1.85 - 1.2 * dip, 0);
      splash.visible = dip > 0.3; splash.position.set(p.x + 0.6, (wy ?? -5.2) + 0.03, p.z); splash.scale.setScalar(1 + ((t * 2) % 1) * 1.5);
    } else splash.visible = false;

    // S14-S15 the cool bottom
    const botOn = t >= T0(14) && t < T0(17);
    chill.forEach((p, n) => { p.visible = botOn; p.rotation.y = Math.sin(t * 1.5 + n) * 0.8; p.position.y = p.position.y; });
    cool.forEach(m => { const u = m.userData; m.visible = t >= T0(15) && t < T0(16); if (!m.visible) return; const life = ((t - T0(15)) * 0.25 + u.ph) % 1; m.position.set(u.x + Math.sin(t + u.ph * 9) * 0.6, -13 - life * 5.5, u.z + Math.cos(t * 0.8 + u.ph * 7) * 0.6); });
    thermo.visible = t >= T0(15) && t < T0(16);
    const cool01 = prog(t, T0(15) + 0.8, 2.6);
    liq.scale.y = lerp(1.9, 0.8, cool01); liqMat.color.setHex(0xe8402f).lerp(new THREE.Color(0x3b8fe0), cool01); liqMat.emissive.copy(liqMat.color);
    vis(lblCool, t, T0(15) + 0.6, T0(16)); if (lblCool.visible) pop(lblCool, t, T0(15) + 0.6);

    // S16 Gus hops down every step, then flies
    gus.visible = t >= T0(16) && t < T0(17);
    if (gus.visible) {
      if (t < GFLY) {
        const g = gusAt(t); gus.position.copy(g.pos); gus.rotation.y = Math.atan2(-g.dir.z, g.dir.x); gus.userData.flap(t, false);
        gus.rotation.z = t > G0 + hops.length * HOP ? 0.25 * Math.sin((t - G0) * 3) : 0;
      } else {
        const end = hops[hops.length - 1], k = prog(t, GFLY, T1(16) - GFLY + 0.1, ease.in);
        gus.position.set(end.x - 2 * k, end.y + 12 * k, end.z - 3 * k); gus.rotation.y = Math.PI * 0.75; gus.rotation.z = 0.5 * k; gus.userData.flap(t, true);
      }
    }
    const gpos = gus.position;
    vis(wings, t, GFLY - 0.55, T0(17)); if (wings.visible) { pop(wings, t, GFLY - 0.55); wings.position.set(gpos.x - 0.3, gpos.y + 0.9, gpos.z + 0.2); }

    // S17 galleries + pilgrims to the temple
    pav.visible = t >= T0(17);
    pavParts.forEach(p => { const k = prog(t, T0(17) + 0.2 + p.t, 0.6, ease.back); p.o.visible = pav.visible && k > 0.01; if (p.o.isMesh) { p.o.scale.y = Math.max(0.01, k); p.o.position.y = -13.5 + 13.5 * Math.max(0.01, k) / 2; } else p.o.scale.set(1, Math.max(0.01, k), 1); });
    vis(lblGal, t, T0(17) + 0.6, T0(17) + 3.7); if (lblGal.visible) pop(lblGal, t, T0(17) + 0.6);
    vis(lblTemple, t, T0(17) + 4.4, T0(18)); if (lblTemple.visible) pop(lblTemple, t, T0(17) + 4.4);
    pilgrims.forEach((p, n) => {
      p.visible = t >= T0(17) && t < T0(19);
      const k = clamp(((t - T0(17)) * 0.12 + n / 9) % 1);
      p.position.set(lerp(A + 1.5, TX - 14, k), Math.abs(Math.sin(t * 7 + n)) * 0.06, lerp(-1 + (n % 3) * 1.2, TZ + 9 + (n % 3) * 1.2, k)); p.rotation.y = -0.1;
    });

    // S19-S20 Gus lands on the rim, titles
    gusFinal.visible = t >= T0(19) + 0.4;
    if (gusFinal.visible) {
      const k = prog(t, T0(19) + 0.4, 1.8, ease.out);
      gusFinal.position.set(lerp(-14, 4, k), lerp(16, 0, k), lerp(A + 10, A + 1.4, k)); gusFinal.rotation.y = lerp(-0.4, 0.9, k) + (k > 0.98 ? Math.sin(t * 2.2) * 0.25 : 0); gusFinal.userData.flap(t, k < 0.97);
    }
    vis(title, t, T0(19) + 0.6, 1e9); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20) + 0.2); if (sub.visible) pop(sub, t, T0(19) + 1.1);
    vis(lblYears, t, T0(18) + 0.6, T0(19)); if (lblYears.visible) pop(lblYears, t, T0(18) + 0.6);
    vis(next, t, T0(20) + 0.3, 1e9); if (next.visible) { pop(next, t, T0(20) + 0.3); next.position.set(gusFinal.position.x + 0.2, 1.9, gusFinal.position.z); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.18, drift: 0.35 }), (t, cam) => hud.forEach(h => h.s.visible && hudPlace(h.s, cam, h.ox, h.oy, h.D)));
  dir.add({ t0: 0, from: { pos: [-132, 3.0, 69.5], look: [-120, 2, 57] }, to: { pos: [-70, 4.5, 69.5], look: [-56, 2, 55] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), from: { pos: [34, 13, 42], look: [0, 2, 0] }, to: { pos: [20, 7, 25], look: [-1, 1, 0] } })
    .add({ t0: T0(2), from: { pos: [-36, 5, 34], look: [0, 3, 0] }, to: { pos: [-13, 2.2, 13], look: [2, 2.5, -2] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(4), orbit: { center: [0, -6, 0], radius: 34, radius2: 22, height: 24, height2: 12, a0: -1.3, a1: 0.5, lookY: -3 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [6, 3, 22], look: [0, -14, -3] }, to: { pos: [-4, -1, 15], look: [0, -16.5, -3] } })
    .add({ t0: T0(6), from: { pos: [VX + 5, 3.8, A + 6.5], look: [VX, -1.5, A - 3] }, to: { pos: [VX + 3.6, 3.4, A + 4.6], look: [VX - 0.2, -1.2, A - 2.2] }, push: 0.04, drift: 0.2 })
    .add({ t0: T0(7), from: { pos: [8.5, -0.8, 9], look: [16, -2.6, 0] }, to: { pos: [3.5, -8.5, 8], look: [13, -12, -2] }, drift: 0.3, ease: ease.linear })
    .add({ t0: T0(9), from: { pos: [-6, -5, -6], look: [-1, -14, 8] }, to: { pos: [-1, -11.5, 0], look: [1, -17.5, 6] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(10), orbit: { center: [0, -8, 0], radius: 40, radius2: 30, height: 30, height2: 16, a0: 1.2, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [-12, 2, 15], look: [4, -10, -6] }, to: { pos: [-8.5, 0.2, 10.5], look: [2, -7, -6] } })
    .add({ t0: T0(12), from: { pos: [-4, -1.8, 9.5], look: [-14, -4.8, 1.5] }, to: { pos: [-10, -3.4, 4.5], look: [-14.3, -4.9, 0.5] }, push: 0.05, drift: 0.6 })
    .follow(T0(14), (t, u) => {
      if (u < 0.3) { const k = ease.inOut(u / 0.3); return { pos: [0, lerp(4, -13, k), lerp(16, 5.5, k)], look: [0, lerp(-14, -17, k), lerp(0, -6, k)] }; }
      const k = (u - 0.3) / 0.7, a = 2.3 * k;
      return { pos: [lerp(5.5, 3.5, k) * Math.sin(a), lerp(-13, -14.2, k), lerp(5.5, 3.5, k) * Math.cos(a)], look: [-6 * Math.sin(a), -17, -6 * Math.cos(a)] };
    })
    .follow(T0(16), (t, u) => {
      if (t < GFLY) { const g = gusAt(t).base; return { pos: [g.x - 3.4, g.y + 1.3, g.z + 2.6 - u * 0.6], look: [g.x, g.y + 0.25, g.z - 0.4] }; }
      const end = hops[hops.length - 1], g = gusAt(GFLY - 0.01).base, k = prog(t, GFLY, T1(16) - GFLY + 0.2, ease.inOut);
      return { pos: [g.x - 3.4 - 1.5 * k, g.y + 1.3 + 1.5 * k, g.z + 2.0 + 2 * k], look: [gus.position.x, gus.position.y + 0.3, gus.position.z] };
    })
    .add({ t0: T0(17), from: { pos: [0, -12, 4], look: [0, -7, -12] }, to: { pos: [14, 13, 28], look: [42, 6, -4] }, push: 0, drift: 0.1 })
    .add({ t0: T0(18), orbit: { center: [0, -8, 0], radius: 54, radius2: 42, height: 40, height2: 28, a0: -2.1, a1: -1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-55, 38, 62], look: [0, -6, 0] }, to: { pos: [11, 3.0, A + 9], look: [3.0, 1.9, A - 0.5] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(7), at(/^13$/), at(/^3$/), T0(12), T0(14), at(/^five$/i), GFLY - 0.5, at(/^1$/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.7, T0(5) + 0.4, T0(6) + 2.2, T0(10) + 0.5, T0(10) + 1.2, T0(15) + 0.6, GFLY - 0.55, T0(17) + 0.6, T0(17) + 4.4, T0(18) + 0.6, T0(19) + 0.6, T0(20) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < NL; k += 3) sfx.push({ t: T0(4) + 0.25 + k * 0.27, type: 'thud' });
  sfx.push({ t: T0(7) + 0.1, type: 'ding' }, { t: T1(10) - 0.4, type: 'ding' }, { t: T1(13) - 1.3, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: warn if a fixed shot's line of sight is blocked (pit walls fully built)
  levels.forEach(g => (g.visible = true)); scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => {
    if (s.fn || s.orbit) return;
    for (const u of [0, 0.5, 1]) {
      const p = s.from.pos.map((v, q) => lerp(v, s.to.pos[q], u)), l = s.from.look.map((v, q) => lerp(v, s.to.look[q], u));
      if (!kit.isClear(occluders, p, l, 2)) console.error(`chand-baori: shot ${i} (t0 ${s.t0.toFixed(1)}) blocked at u=${u}`);
    }
  });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

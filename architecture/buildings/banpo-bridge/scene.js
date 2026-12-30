// Banpo Bridge (Seoul): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Han River flows along X; the bridge runs along Z. Water y = 0 at normal level.
// Lower deck (submersible) top at LTOP, upper deck from UBOT to UTOP, fountain nozzles along both upper edges.
import { BANKZ, GROUND, LTOP, LHALF, UBOT, UTOP, UHALF, UEND, COLX, FZ, NOZX, NOZY, hash, boxes, tourBoat, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, before = 1e9) => (W.find(w => w.s >= after && w.s < before && re.test(w.w)) || {}).s;
  scene.fog.near = 320; scene.fog.far = 1500;
  camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const DM = new THREE.Object3D();
  const hud = (o, d, yF, hF, xF = 0.5) => {
    camera.updateMatrixWorld(); const th = Math.tan(camera.fov * Math.PI / 360), tv = th / camera.aspect;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    o.position.copy(camera.position).addScaledVector(f, d).addScaledVector(up, (0.5 - yF) * 2 * d * tv).addScaledVector(rt, (xF - 0.5) * 2 * d * th);
    const H = hF * 2 * d * tv, b = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const asp = b.x / b.y; b.set(asp * H, H, 1);
  };
  const bump = (t, a, b, r = 0.5) => clamp((t - a) / r) * (1 - clamp((t - b) / r));

  // ---------------- word times ----------------
  const wSimple = at(/simple/i, T0(1)) ?? T0(1) + 0.5;
  const w1976 = at(/1976|nineteen/i, T0(2)) ?? T0(2) + 0.7;
  const w800 = at(/^800|eight/i, T0(2)) ?? T0(2) + 2.2;
  const wLift = at(/lift/i, T0(3)) ?? T0(3) + 2.1;
  const wUnder = at(/underwater/i, T0(4)) ?? T0(4) + 2.3;
  const w62 = at(/^6|six/i, T0(5)) ?? T0(5) + 0.2;
  const wStopped = at(/stopped/i, T0(5)) ?? T0(5) + 2.1;
  const wPours = at(/pours/i, T0(5)) ?? T0(5) + 3.3;
  const wDrops = at(/drops/i, T0(6)) ?? T0(6) + 0.4;
  const wReapp = at(/reappears/i, T0(6)) ?? T0(6) + 1.4;
  const wRolls = at(/rolls/i, T0(6)) ?? T0(6) + 3.4;
  const wGrowing = at(/growing/i, T0(7)) ?? T0(7) + 1.3;
  const w1982 = at(/1982|nineteen/i, T0(8)) ?? T0(8) + 1.2;
  const wStack = at(/stack/i, T0(8)) ?? T0(8) + 2.5;
  const wHalf = at(/half|kilomet/i, T0(9)) ?? T0(9) + 1.4;
  const wDry = at(/dry/i, T0(9)) ?? T0(9) + 3.4;
  const w2009 = at(/2009|two/i, T0(10)) ?? T0(10) + 1.3;
  const wLine = at(/line/i, T0(10)) ?? T0(10) + 2.5;
  const w380 = at(/380|three/i, T0(10)) ?? T0(10) + 3.6;
  const w38 = at(/^38|thirty/i, T0(11)) ?? T0(11) + 0.1;
  const wFire = at(/fire/i, T0(11)) ?? T0(11) + 2.1;
  const w43 = at(/^43|forty/i, T0(11)) ?? T0(11) + 3.8;
  const wWasted = at(/wasted/i, T0(12)) ?? T0(12) + 0.5;
  const w20 = at(/^20|twenty/i, T0(12)) ?? T0(12) + 2.3;
  const wRiver2 = at(/river/i, T0(12)) ?? T0(12) + 4.2;
  const wPopcorn = at(/popcorn/i, T0(13)) ?? T0(13) + 3.4;
  const wBoat = at(/boat/i, T0(14)) ?? T0(14) + 0.8;
  const wBlock = at(/blocking/i, T0(14)) ?? T0(14) + 2.4;
  const wColored = at(/colou?red/i, T0(15)) ?? T0(15) + 1.4;
  const w1140 = at(/^1|1,?140|one/i, T0(15) + 2.5) ?? T0(15) + 4.2;
  const wLongest = at(/longest/i, T0(16)) ?? T0(16) + 0.8;

  // ---------------- state over time ----------------
  const FLOOD = 4.6;
  const wl = t => {   // water level
    if (t < T0(1)) return 3.6;
    if (t < T0(3) + 0.2 || t >= T0(7)) return 0;
    if (t < T0(6)) return FLOOD * ease.inOut(clamp((t - (T0(3) + 0.2)) / Math.max(1, wUnder + 0.3 - (T0(3) + 0.2))));
    return FLOOD * (1 - ease.inOut(clamp((t - (wDrops - 0.2)) / Math.max(0.8, wReapp + 0.4 - wDrops))));
  };
  const floodK = t => clamp(wl(t) / 2.5);
  const rainK = t => (t < T0(1) ? 0.8 : 0) + (t >= T0(3) && t < T0(5) ? 1 : 0);
  const lowBuilt = t => true;
  const segT = k => wSimple + 0.2 + k * 0.075;
  const upStart = w1982 - 0.5;
  const upperOn = t => t >= upStart;
  const nightK = t => (t >= T0(15) && t < T0(17)) ? 1 : 0;
  const jetsOn = t => t >= wFire - 0.35;
  const jetLen = t => jetsOn(t) ? prog(t, wFire - 0.35, 0.9, ease.out) : 0;

  // ---------------- river, banks, park, roads ----------------
  const waterMat = kit.mat(0x3a7aa8, { roughness: 0.35, metalness: 0.1, unique: true });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2 * BANKZ), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const deepWater = new THREE.Color(0x3a7aa8), muddy = new THREE.Color(0x6b5636), nightWater = new THREE.Color(0x1f2f58);
  for (const s of [-1, 1]) {
    kit.box(scene, [4000, GROUND + 4, 1400], 0xb9c7a0, [0, -4, s * (BANKZ + 700)]);
    // stone embankment face + revetment steps
    const list = [];
    for (let x = -1400; x < 1400; x += 8) list.push({ p: [x + 4, GROUND - 1.6, s * (BANKZ + 0.6)], s: [7.8, 3.2, 1.4], c: [0xc9c2b2, 0xbdb6a5, 0xd3ccbc][Math.floor(hash(x, s) * 3)] });
    boxes(scene, list);
    kit.box(scene, [4000, 0.1, 30], 0x9ccf7a, [0, GROUND, s * (BANKZ + 21)]);   // park lawn
    kit.box(scene, [4000, 0.12, 4], 0xc98a5c, [0, GROUND, s * (BANKZ + 8)]);    // cycle path
    kit.box(scene, [4000, 0.12, 22], 0x5d6168, [0, GROUND, s * (BANKZ + 56)]);  // riverside expressway
    { const m = []; for (let x = -1400; x < 1400; x += 12) for (const dz of [-5.5, 0, 5.5]) m.push({ p: [x, GROUND + 0.1, s * (BANKZ + 56) + dz], s: [5, 0.04, 0.3], c: dz ? 0xf4f1e8 : 0xf2c14e }); boxes(scene, m, { shadow: false }); }
    kit.box(scene, [4000, 1.2, 0.6], 0xd9d4cb, [0, GROUND, s * (BANKZ + 44.5)]);
  }
  // trees along the parks
  const trees = []; { const r = rng(5); for (const s of [-1, 1]) for (let x = -700; x < 700; x += 11 + r() * 6) { if (Math.abs(x) < 16) continue; trees.push(kit.tree(scene, [x, GROUND, s * (BANKZ + 18 + r() * 18)], 1.6 + r() * 0.9)); } }
  // people walking / cycling in the parks
  const parkPeople = []; { const r = rng(6); for (let n = 0; n < 70; n++) { const s = n % 2 ? 1 : -1; const p = kit.person(scene, [0, GROUND, 0], 1); parkPeople.push({ p, s, z: s * (BANKZ + 5 + r() * 26), x0: r() * 600, v: (r() < 0.5 ? -1 : 1) * (1.2 + r() * 2.5) }); } }
  // expressway cars along X
  const roadCars = []; { const r = rng(7); for (let n = 0; n < 60; n++) { const s = n % 2 ? 1 : -1, dirx = (n >> 1) % 2 ? 1 : -1; const c = kit.car(scene, [0, GROUND + 0.05, 0], P.cars[n % 7], dirx > 0 ? 0 : Math.PI); roadCars.push({ c, s, z: s * (BANKZ + 56) + dirx * (r() < 0.5 ? 2.8 : 8.2) * -s, x0: r() * 900, v: dirx * (14 + r() * 8) }); } }

  // ---------------- city: low-rise always, apartment slabs rise in S7 ----------------
  for (const s of [-1, 1]) kit.city(scene, s < 0 ? [-900, -1050, 900, -BANKZ - 80] : [-900, BANKZ + 80, 900, 1050], { seed: s < 0 ? 11 : 12, minH: 6, maxH: 22, cell: 26, fill: 0.75 });
  const slabs = []; { const r = rng(13); for (const s of [-1, 1]) for (let z = BANKZ + 100; z < 1000; z += 55 + r() * 20) for (let x = -760; x < 760; x += 62 + r() * 25) { if (Math.abs(x) < 40 || r() > 0.8) continue; const h = 36 + Math.floor(r() * 16) * 2.9; slabs.push({ x: x + r() * 8, z: s * z, w: 44 + r() * 16, d: 13, h, c: [0xf1ede4, 0xe8e2d4, 0xf4efe6, 0xdfe3e8, 0xe9dfcc][Math.floor(r() * 5)], k: 0, ord: hash(Math.round(x), Math.round(z)) }); } }
  const slabM = boxes(scene, slabs.map(b => ({ p: [b.x, GROUND + b.h / 2, b.z], s: [b.w, b.h, b.d], c: b.c })));
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x5a6878, roughness: 0.5, emissive: 0xffc070, emissiveIntensity: 0 });
  const bands = []; slabs.forEach((b, i) => { for (let y = 4; y < b.h - 1.5; y += 2.9) for (const f of [-1, 1]) bands.push({ i, y, p: [b.x, GROUND + y, b.z + f * (b.d / 2 + 0.06)], s: [b.w - 2, 1.0, 0.12] }); });
  const bandM = boxes(scene, bands.map(q => ({ ...q, c: 0xffffff })), { material: bandMat, shadow: false });
  let slabState = -1;
  const setSlabs = (t) => {
    const ks = slabs.map(b => t < T0(7) - 0.05 ? 0 : prog(t, T0(7) + 0.1 + b.ord * 2.2, 0.8, ease.out));
    const sig = ks.reduce((a, k) => a + k, 0); if (Math.abs(sig - slabState) < 1e-4) return; slabState = sig;
    slabs.forEach((b, i) => { const k = Math.max(0.001, ks[i]); DM.position.set(b.x, GROUND + b.h * k / 2, b.z); DM.rotation.set(0, 0, 0); DM.scale.set(b.w, b.h * k, b.d); DM.updateMatrix(); slabM.setMatrixAt(i, DM.matrix); });
    bands.forEach((q, n) => { const b = slabs[q.i], k = ks[q.i], ok = q.y < b.h * k - 1; DM.position.set(...q.p); DM.scale.set(ok ? q.s[0] : 0.001, ok ? q.s[1] : 0.001, q.s[2]); DM.updateMatrix(); bandM.setMatrixAt(n, DM.matrix); });
    slabM.instanceMatrix.needsUpdate = true; bandM.instanceMatrix.needsUpdate = true;
  };
  // distant bridges up and down river
  for (const x of [-1300, 1250]) { kit.box(scene, [22, 2, 2 * BANKZ + 40], 0xcfc9bd, [x, 14, 0]); for (let z = -BANKZ; z <= BANKZ; z += 80) kit.box(scene, [8, 14, 6], 0xbdb7aa, [x, 0, z]); }

  // ---------------- lower deck (submersible): piers + 40 segments of 20 m ----------------
  const NSEG = 40, SEGL = 2 * BANKZ / NSEG;
  const asphalt = kit.mat(0x4d5157, { roughness: 0.9, unique: true });
  const cleanAsphalt = new THREE.Color(0x4d5157), mudC = new THREE.Color(0x7c6545);
  const lowSegs = [];
  for (let k = 0; k < NSEG; k++) {
    const g = new THREE.Group(); scene.add(g); const zc = -BANKZ + (k + 0.5) * SEGL;
    kit.box(g, [2 * LHALF, 1.0, SEGL - 0.1], 0xa9a69e, [0, LTOP - 1.0, 0]);
    kit.box(g, [2 * LHALF - 1.4, 0.06, SEGL - 0.1], 0, [0, LTOP, 0], { material: asphalt });
    for (const s of [-1, 1]) { kit.box(g, [0.6, 0.25, SEGL - 0.1], 0xd9d4cb, [s * (LHALF - 0.4), LTOP, 0]); kit.box(g, [0.22, 0.14, SEGL], 0x8a9099, [s * (LHALF - 0.2), LTOP + 0.92, 0]); }
    for (const x of [-4.4, 4.4]) for (let z = -SEGL / 2 + 2; z < SEGL / 2; z += 6) kit.box(g, [0.18, 0.02, 3], 0xf4f1e8, [x, LTOP + 0.06, z]);
    kit.box(g, [0.3, 0.02, SEGL - 0.1], 0xf2c14e, [0, LTOP + 0.06, 0]);
    for (const sd of [-1, 1]) { kit.box(g, [0.25, 7, 0.25], 0x8e959c, [sd * (LHALF - 0.35), LTOP, 0]); kit.box(g, [1.6, 0.18, 0.3], 0x8e959c, [sd * (LHALF - 1.1), LTOP + 7, 0]); kit.box(g, [0.7, 0.22, 0.45], 0xfff2c8, [sd * (LHALF - 1.7), LTOP + 6.8, 0]); }
    g.position.z = zc; g.userData.zc = zc; lowSegs.push(g);
  }
  const lowPosts = []; for (let z = -BANKZ + 1; z < BANKZ; z += 2.5) for (const s of [-1, 1]) lowPosts.push({ p: [s * (LHALF - 0.2), LTOP + 0.46, z], s: [0.2, 0.9, 0.2], c: 0x4a5058, k: Math.floor((z + BANKZ) / SEGL) });
  const lowPostM = boxes(scene, lowPosts);
  const lowPiers = []; for (let k = 1; k < NSEG; k++) { const z = -BANKZ + k * SEGL; lowPiers.push({ z, k }); }
  const lowPierM = boxes(scene, lowPiers.map(q => ({ p: [0, (LTOP - 1) / 2 - 1, q.z], s: [2 * LHALF - 3, LTOP + 1, 1.6], c: 0xb5b0a4 })));
  // flood gauge on the pier near z = -200
  const gauge = new THREE.Group(); gauge.position.set(-LHALF - 0.2, 0, -200 + 0.9); scene.add(gauge);
  kit.box(gauge, [0.3, 8, 0.9], 0xf4f1e8, [0, -1, 0]);
  for (let y = -1; y < 7; y += 0.5) kit.box(gauge, [0.34, 0.1, y % 1 === 0 ? 0.9 : 0.45], (Math.round(y) % 2 ? 0xd94a3a : 0x222222), [0, y, -0.2]);
  // approach roads + barrier gate at the south end
  for (const s of [-1, 1]) { kit.box(scene, [2 * LHALF - 1.4, 0.1, 120], 0x4d5157, [0, GROUND, s * (BANKZ + 60)]); }
  const gate = new THREE.Group(); gate.position.set(LHALF + 0.6, GROUND, -BANKZ - 4); scene.add(gate);
  kit.box(gate, [0.8, 1.6, 0.8], 0xe0e0e0, [0, 0, 0]);
  const arm = new THREE.Group(); arm.position.set(0, 1.4, 0); gate.add(arm);
  for (let k = 0; k < 8; k++) kit.box(arm, [2.2, 0.3, 0.3], k % 2 ? 0xffffff : 0xd94a3a, [-1.1 - k * 2.2, 0, 0], { center: true });
  const lamp = kit.box(gate, [0.5, 0.5, 0.5], 0xff3020, [0, 1.6, 0]); lamp.material = new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 0 });

  // lower deck cars (4 lanes) + the waiting queue at the south end
  const lowCars = []; { const r = rng(21); for (let n = 0; n < 120; n++) { const lane = [-6.6, -2.3, 2.3, 6.6][n % 4], d = lane > 0 ? 1 : -1; const c = kit.car(scene, [lane, LTOP, 0], P.cars[(n * 3) % 7], d > 0 ? -Math.PI / 2 : Math.PI / 2); lowCars.push({ c, lane, d, z0: r() * 960, v: 11 + r() * 5 }); } }
  const queue = []; for (let n = 0; n < 10; n++) { const lane = n % 2 ? 6.6 : 2.3; queue.push(kit.car(scene, [lane, GROUND + 0.05, -BANKZ - 9 - Math.floor(n / 2) * 7], P.cars[(n * 2 + 1) % 7], -Math.PI / 2)); }
  const bus = new THREE.Group(); scene.add(bus); kit.box(bus, [11, 3, 2.5], 0x3a8a5a, [0, 0.4, 0]); kit.box(bus, [11.1, 1, 2.55], 0x2d3a46, [0, 2.0, 0]); bus.rotation.y = -Math.PI / 2;

  // ---------------- upper deck: column pairs every 60 m, 21 spans ----------------
  const NSP = Math.round(2 * UEND / 60), SPL = 2 * UEND / NSP;
  const piers = []; for (let k = 0; k <= NSP; k++) { const z = -UEND + k * SPL; const g = new THREE.Group(); g.position.set(0, -2, z); scene.add(g);
    for (const s of [-1, 1]) kit.box(g, [2.4, UBOT - 1.5 + 2, 2.4], 0xcfcac0, [s * COLX, 0, 0]);
    kit.box(g, [2 * UHALF, 1.6, 3.2], 0xc6c1b6, [0, UBOT - 1.6 + 2, 0]);
    piers.push({ g, z }); }
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd890, emissiveIntensity: 0.1 });
  const spans = []; for (let k = 0; k < NSP; k++) { const zc = -UEND + (k + 0.5) * SPL; const g = new THREE.Group(); g.position.set(0, 0, zc); scene.add(g);
    kit.box(g, [2 * UHALF, UTOP - UBOT - 0.1, SPL - 0.1], 0xd8d3c8, [0, UBOT, 0]);
    kit.box(g, [2 * UHALF - 2, 0.06, SPL - 0.1], 0x4d5157, [0, UTOP - 0.04, 0]);
    for (const s of [-1, 1]) { kit.box(g, [0.5, 1.4, SPL - 0.1], 0x9aa1aa, [s * (UHALF - 0.1), UBOT - 1.2, 0]); kit.box(g, [0.25, 0.16, SPL], 0x7e8791, [s * (UHALF - 0.3), UTOP + 1.0, 0]); kit.box(g, [0.8, 0.3, SPL - 0.1], 0xd9d4cb, [s * (UHALF - 0.9), UTOP, 0]); }
    for (const x of [-7, -3.5, 3.5, 7]) for (let z = -SPL / 2 + 2; z < SPL / 2; z += 6) kit.box(g, [0.18, 0.02, 3], 0xf4f1e8, [x, UTOP + 0.02, z]);
    kit.box(g, [0.5, 0.9, SPL - 0.1], 0xd9d4cb, [0, UTOP, 0]);
    for (const zz of [-SPL / 4, SPL / 4]) { const side = zz < 0 ? -1 : 1; const lp = new THREE.Group(); lp.position.set(side * (UHALF - 0.8), UTOP, zz); g.add(lp); kit.box(lp, [0.25, 8, 0.25], 0x8e959c, [0, 0, 0]); kit.box(lp, [1.8, 0.2, 0.4], 0x8e959c, [-side * 0.9, 8, 0]); kit.box(lp, [0.8, 0.25, 0.5], 0, [-side * 1.6, 7.8, 0], { material: lampMat }); }
    spans.push({ g, zc }); }
  const upPosts = []; for (let z = -UEND + 1; z < UEND; z += 2.0) for (const s of [-1, 1]) upPosts.push({ p: [s * (UHALF - 0.3), UTOP + 0.5, z], s: [0.14, 1.0, 0.14], c: 0x7e8791 });
  const upPostM = boxes(scene, upPosts); upPostM.visible = false;
  // upper cars
  const upCars = []; { const r = rng(31); for (let n = 0; n < 60; n++) { const lane = [-9, -5.3, -1.8, 1.8, 5.3, 9][n % 6], d = lane > 0 ? 1 : -1; const c = kit.car(scene, [lane, UTOP, 0], P.cars[(n * 5) % 7], d > 0 ? -Math.PI / 2 : Math.PI / 2); upCars.push({ c, lane, d, z0: r() * 1300, v: 14 + r() * 6 }); } }
  // ramps down to the banks
  for (const s of [-1, 1]) { const rp = kit.box(scene, [2 * UHALF, 2.5, 140], 0xd8d3c8, [0, 0, 0], { center: true }); rp.position.set(0, (UTOP + GROUND) / 2 - 1, s * (UEND + 68)); rp.rotation.x = s * Math.atan((UTOP - GROUND) / 140); }

  // ---------------- fountain: nozzles, jets, splashes ----------------
  const NPS = 190, NJ = 2 * NPS, ND = 14;
  const nozzles = []; for (const s of [-1, 1]) for (let i = 0; i < NPS; i++) nozzles.push({ s, z: -FZ + 3 + i * 6 });
  const nozM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.9, 1.1), new THREE.MeshStandardMaterial({ color: 0x2f5f9a, roughness: 0.5, metalness: 0.3 }), NJ); nozM.frustumCulled = false; scene.add(nozM);
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
  const jetM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), jetMat, NJ * ND); jetM.frustumCulled = false; scene.add(jetM);
  const splM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), NJ); splM.frustumCulled = false; scene.add(splM);
  const arcY = (s) => NOZY + 8 * s - (NOZY + 8) * s * s;
  const REACH = 43;
  { const c = new THREE.Color(0xeaf6ff); for (let n = 0; n < NJ * ND; n++) jetM.setColorAt(n, c); for (let n = 0; n < NJ; n++) splM.setColorAt(n, c); }
  const tmpC = new THREE.Color(), dayJet = new THREE.Color(0xe6f5ff), goldJet = new THREE.Color(0xfff1d6);

  // ripples (tile that follows the camera), flood debris, rain
  const NRP = 3200, ripM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: 0xe8f4fa, roughness: 0.5 }), NRP); ripM.frustumCulled = false; scene.add(ripM);
  const ripples = []; { const r = rng(4); for (let n = 0; n < NRP; n++) { const T = n < 1600 ? 80 : 220; ripples.push({ T, u: r() * T, v: r() * T, sp: 0.6 + r() * 1.2, s: 0.6 + r() * 1.6, ph: r() * 6 }); } }
  const NDB = 260, dbM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0x6a4e32, roughness: 1 }), NDB); dbM.frustumCulled = false; scene.add(dbM);
  const debris = []; { const r = rng(8); for (let n = 0; n < NDB; n++) debris.push({ u: r() * 100, z: r() * 100, l: 1.2 + r() * 3.5, ph: r() * 6, v: 4 + r() * 3 }); }
  const NRN = 1300, rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), new THREE.MeshBasicMaterial({ color: 0x8796aa, transparent: true, opacity: 0.75 }), NRN); rainM.frustumCulled = false; scene.add(rainM);
  const rain = []; { const r = rng(9); for (let n = 0; n < NRN; n++) rain.push({ x: r() * 32 - 16, y: r() * 30, z: r() * 32 - 16, v: 22 + r() * 8 }); }

  // small river boats
  const smallBoats = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [8, 1.4, 2.6], [0xf4f1ea, 0xd94a3a, 0x2f5f9a, 0xf2c14e][n], [0, -0.4, 0]); kit.box(g, [3, 1.4, 2], 0xeae6dc, [-0.5, 1.0, 0]); kit.person(g, [1.8, 1.0, 0], 0.9); smallBoats.push(g); }
  const boat = tourBoat(kit, scene); boat.visible = false;

  // labels
  const L = (txt, h = 4, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const lbl1976 = L('1976'), lbl800 = L('800 M'), lbl62 = L('6.2 M', 4, { color: '#ffd84a' }), lbl1982 = L('1982'), lbl15 = L('1.5 KM'), lbl2009 = L('2009'), lbl380 = L('380', 4, { color: '#ffd84a' }), lbl38 = L('38 PUMPS'), lbl43 = L('43 M', 4, { color: '#ffd84a' }), lbl20 = L('20 M', 4, { color: '#ffd84a' }), lbl1140 = L('1,140 M', 4, { color: '#ffd84a' });
  const title = L('BANPO BRIDGE', 5.6), sub = L('Seoul · 1982', 4);

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const tub = new THREE.Group(); scene.add(tub); tub.visible = false;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const st = kit.box(tub, [0.17, 0.62, 0.05], k % 2 ? 0xffffff : 0xd94a3a, [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24]); st.rotation.y = -a + Math.PI / 2; }
  kit.box(tub, [0.4, 0.05, 0.4], 0xffffff, [0, 0.0, 0]);
  { const r = rng(44); for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), kit.mat(k % 3 ? 0xfff4c8 : 0xf2c14e)); m.position.set((r() - 0.5) * 0.36, 0.62 + r() * 0.12, (r() - 0.5) * 0.36); tub.add(m); } }
  const kernel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), kit.mat(0xfff4c8)); scene.add(kernel); kernel.visible = false;
  const bubSeat = kit.bubble(scene, 'Best seat!', [0, 0, 0], 1.0); bubSeat.visible = false;
  const bubFront = kit.bubble(scene, 'Down in front!', [0, 0, 0], 1.0); bubFront.visible = false;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5); bubNext.visible = false;
  const GX = LHALF - 0.2, GY = LTOP + 1.0, GZ = 0;        // Gus on the lower-deck rail
  const GFX = UHALF - 0.3, GFY = UTOP + 1.08, GFZ = 14;  // final: upper-deck rail
  function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } }); }
  function unfold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) c.scale.set(1, 1, 1); }); }
  const FIN_OFF = -1.13;   // ~65 deg from facing the camera

  // night sky
  const skyTex = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const nightSky = skyTex('#2b3470', '#8a6a9e'), nightFog = new THREE.Color('#5a4f84');
  let wasNight = false, dayBg = null;

  // ---------------- timeline ----------------
  on(t => {
    dir.apply(t);
    const nk = nightK(t);
    if (nk > 0) {
      if (!wasNight) { dayBg = scene.background; wasNight = true; }
      scene.background = nightSky; scene.fog.color.copy(nightFog);
      sun.intensity = 0.9; sun.color.setHex(0x9fb0ff); hemi.intensity = 1.05; hemi.color.setHex(0xb8c0ff);
    } else {
      if (wasNight) { scene.background = dayBg; wasNight = false; setGolden(0.5); setGolden(0.4); }
      sun.intensity = 2.6; hemi.color.setHex(0xffffff);
      setGolden(t >= T0(17) - 0.05 ? 1 : 0);
    }
    const lv = wl(t), fk = floodK(t);
    water.position.y = lv;
    waterMat.color.copy(deepWater).lerp(muddy, fk).lerp(nightWater, nk * 0.7);
    lampMat.emissiveIntensity = 0.1 + nk * 2.2; bandMat.emissiveIntensity = nk * 0.9;
    setSlabs(t);

    // ripples tile around the camera; flood makes them stream fast along +x
    { const cx = camera.position.x, cz = camera.position.z, flow = 1 + 5 * fk;
      ripples.forEach((f, n) => { const W0 = (q, c) => c - f.T / 2 + (((q - (c - f.T / 2)) % f.T) + f.T) % f.T; const x = W0(f.u + t * f.sp * flow * 2, cx), z = W0(f.v, cz); const ok = Math.abs(z) < BANKZ - 1 && !(Math.abs(x) < LHALF + 0.3 && Math.abs(z) < BANKZ && lv < LTOP + 0.2);
        DM.position.set(x, lv + 0.03, z); DM.rotation.set(0, Math.sin(f.ph + t) * 0.2, 0); DM.scale.set(ok ? f.s * (1 - 0.3 * fk) : 0.001, 1, ok ? 1 : 0.001); DM.updateMatrix(); ripM.setMatrixAt(n, DM.matrix); });
      ripM.instanceMatrix.needsUpdate = true; ripM.material.color.setHex(fk > 0.3 ? 0xcbb894 : 0xe8f4fa); }
    debris.forEach((d, n) => { const cx = camera.position.x, cz = camera.position.z, W1 = (q, c) => c - 50 + (((q - (c - 50)) % 100) + 100) % 100, x = W1(d.u + t * d.v, cx), z = W1(d.z, cz); DM.position.set(x, lv + 0.12, Math.abs(z) < BANKZ - 2 ? z : 9999); DM.rotation.set(0, d.ph + t * 0.3, 0); DM.scale.set(fk > 0.6 ? d.l : 0.001, 1, 1); DM.updateMatrix(); dbM.setMatrixAt(n, DM.matrix); }); dbM.instanceMatrix.needsUpdate = true;
    { const rk = rainK(t), c = camera.position; rain.forEach((d, n) => { const y = ((d.y - t * d.v) % 30 + 30) % 30; const W2 = (q, cc) => cc - 16 + (((q - (cc - 16)) % 32) + 32) % 32; DM.position.set(W2(d.x, c.x), c.y - 12 + y, W2(d.z, c.z)); DM.rotation.set(0.12, 0, 0.12); DM.scale.setScalar(rk > 0 && c.y - 12 + y > lv ? 1 : 0.001); DM.updateMatrix(); rainM.setMatrixAt(n, DM.matrix); }); rainM.instanceMatrix.needsUpdate = true; }

    // parks + roads
    parkPeople.forEach((w, n) => { const x = -300 + (((w.x0 + w.v * t) % 600) + 600) % 600; w.p.position.set(x, GROUND + Math.abs(Math.sin(t * 7 + n)) * 0.06, w.z); w.p.visible = !(fk > 0.5 && Math.abs(w.z) < BANKZ + 12) && camera.position.distanceTo(w.p.position) > 2.5; });
    roadCars.forEach(rc => { const x = -450 + (((rc.x0 + rc.v * t) % 900) + 900) % 900; rc.c.position.set(x, GROUND + 0.05, rc.z); rc.c.visible = camera.position.distanceTo(rc.c.position) > 5; });

    trees.forEach(tr => { tr.visible = camera.position.distanceTo(tr.position) > 7; });
    // lower deck build (S1) + mud (S6)
    lowSegs.forEach((g, k) => { const kk = t < T0(1) ? 1 : prog(t, segT(k), 0.35, ease.out); g.visible = kk > 0.01; g.position.y = lerp(6, 0, kk); g.position.z = g.userData.zc - (1 - kk) * 12; });
    if (t < T0(2) + 0.2 && t >= T0(1)) { lowPosts.forEach((q, n) => { const kk = t < T0(1) ? 1 : prog(t, segT(q.k) + 0.25, 0.2); DM.position.set(...q.p); DM.scale.set(0.14, Math.max(0.001, 0.9 * kk), 0.14); DM.rotation.set(0, 0, 0); DM.updateMatrix(); lowPostM.setMatrixAt(n, DM.matrix); }); lowPostM.instanceMatrix.needsUpdate = true; lowPostM.userData.done = false; }
    else if (!lowPostM.userData.done) { lowPosts.forEach((q, n) => { DM.position.set(...q.p); DM.scale.set(...q.s); DM.updateMatrix(); lowPostM.setMatrixAt(n, DM.matrix); }); lowPostM.instanceMatrix.needsUpdate = true; lowPostM.userData.done = true; }
    { lowPiers.forEach((q, n) => { const kk = t < T0(1) ? 1 : prog(t, segT(q.k) - 0.3, 0.3, ease.out); DM.position.set(0, (LTOP - 1) / 2 - 1 - (1 - kk) * 4, q.z); DM.scale.set(2 * LHALF - 3, LTOP + 1, kk > 0.01 ? 1.6 : 0.001); DM.rotation.set(0, 0, 0); DM.updateMatrix(); lowPierM.setMatrixAt(n, DM.matrix); }); lowPierM.instanceMatrix.needsUpdate = true; }
    const mud = t >= wReapp - 0.6 && t < T0(7) ? 1 - prog(t, wRolls - 0.4, 1.2) : 0;
    asphalt.color.copy(cleanAsphalt).lerp(mudC, mud);
    gauge.visible = t >= T0(1) && t < T0(8);

    // lower deck traffic
    const lowRun = lowBuilt(t) && t >= T0(2) - 0.3 && (t < T0(3) + 1.2 || (t >= wRolls - 0.5 && t < T0(15)) || t >= T0(15));
    const jam = t >= T0(7) && t < T0(8) ? 0.12 : 1, rollK = t >= wRolls - 0.5 && t < T0(7) ? prog(t, wRolls - 0.5, 1.5) : 1;
    lowCars.forEach((lc, n) => { const span = 960; const tt = t * jam; let z = -480 + (((lc.z0 + lc.d * lc.v * tt * rollK) % span) + span) % span;
      lc.c.visible = lowRun; if (!lowRun) return; lc.c.position.set(lc.lane, LTOP + 0.03 + (Math.abs(z) > BANKZ ? GROUND - LTOP : 0), z);
      if (camera.position.distanceTo(lc.c.position) < 2.0 || (t >= T0(13) && t < T0(15) && Math.abs(z - GZ) < 14 && lc.lane > 4)) lc.c.visible = false; });
    bus.visible = lowRun && t < T0(3); if (bus.visible) { const z = -480 + ((t * 12 + 200) % 960); bus.position.set(6.6, LTOP + 0.03, z); }
    const qOn = t < T0(1) + 0.4 || (t >= T0(5) && t < wRolls - 0.2);
    queue.forEach((c, n) => { c.visible = qOn; if (t < T0(1)) c.position.z = -BANKZ - 9 - Math.floor(n / 2) * 7 - Math.max(0, (3 - t)) * 4 * (n % 3); });
    arm.rotation.z = t >= T0(5) && t < wRolls - 0.2 ? lerp(Math.PI / 2, 0, prog(t, wStopped - 0.6, 0.6, ease.out)) : Math.PI / 2;
    lamp.material.emissiveIntensity = t >= wStopped - 0.6 && t < wRolls - 0.2 ? (Math.sin(t * 12) > 0 ? 2 : 0.2) : 0;

    // upper deck: piers grow then spans drop in (wave out from z = -60)
    const up = upperOn(t);
    piers.forEach(p => { const t0 = upStart + Math.abs(p.z + 60) / UEND * 1.6, kk = prog(t, t0, 0.45, ease.out); p.g.visible = up && kk > 0.01; p.g.scale.set(1, Math.max(0.01, kk), 1); });
    spans.forEach(s => { const t0 = upStart + 0.4 + Math.abs(s.zc + 60) / UEND * 1.6, kk = prog(t, t0, 0.5, ease.out); s.g.visible = up && kk > 0.01; s.g.position.y = lerp(14, 0, kk); });
    upPostM.visible = up && t >= upStart + 2.3;
    const upRun = t >= T0(9) - 0.2;
    upCars.forEach(uc => { const span = 1300; const z = -650 + (((uc.z0 + uc.d * uc.v * t) % span) + span) % span; uc.c.visible = upRun && Math.abs(z) < UEND; if (!uc.c.visible) return; uc.c.position.set(uc.lane, UTOP + 0.03, z); if (camera.position.distanceTo(uc.c.position) < 6) uc.c.visible = false; });

    // nozzles pop along the edges (S10)
    { const t0 = wLine - 0.3; nozzles.forEach((nz, n) => { const kk = t < t0 ? 0 : prog(t, t0 + (nz.z + FZ) / (2 * FZ) * 1.6 + (nz.s > 0 ? 0.05 : 0), 0.3, ease.back); DM.position.set(nz.s * NOZX, NOZY, nz.z); DM.rotation.set(0, 0, 0); DM.scale.setScalar(Math.max(0.001, kk)); DM.updateMatrix(); nozM.setMatrixAt(n, DM.matrix); }); nozM.instanceMatrix.needsUpdate = true; }
    // jets
    { const jl = jetLen(t), colK = t >= wColored - 0.4 && nk > 0 ? prog(t, wColored - 0.4, 0.8) : 0, gold = t >= T0(17) - 0.05;
      let n = 0;
      nozzles.forEach((nz, j) => {
        const wob = 1 + 0.05 * Math.sin(t * 2.2 + nz.z * 0.05);
        let jc = gold ? goldJet : dayJet;
        if (colK > 0) { tmpC.setHSL(((nz.z + FZ) / (2 * FZ) * 1.6 + t * 0.12 + (nz.s > 0 ? 0.5 : 0)) % 1, 0.95, 0.62); jc = tmpC.clone().lerp(nk ? new THREE.Color(0xbfd8ff) : dayJet, 1 - colK); }
        else if (nk > 0) jc = new THREE.Color(0xbfd8ff);
        for (let k = 0; k < ND; k++) {
          const s = ((k + t * 1.6) / ND) % 1, ok = jl > 0 && s < jl;
          const x = nz.s * (NOZX + REACH * wob * s), y = arcY(s) + lv * s * s, dy = 8 - 2 * (NOZY + 8) * s, ang = Math.atan2(dy, REACH);
          DM.position.set(x, y, nz.z); DM.rotation.set(0, 0, nz.s * ang); const th = 0.35 + s * 0.9;
          DM.scale.set(ok ? REACH / ND * 1.35 : 0.001, ok ? th : 0.001, ok ? th : 0.001); DM.updateMatrix(); jetM.setMatrixAt(n, DM.matrix); jetM.setColorAt(n, jc); n++;
        }
        const sk = jl > 0.98 ? 1 : 0; DM.position.set(nz.s * (NOZX + REACH * wob), lv + 0.2, nz.z); DM.rotation.set(0, t + j, 0); const ss = sk * (1.4 + 0.5 * Math.sin(t * 9 + j)); DM.scale.set(Math.max(0.001, ss * 1.4), Math.max(0.001, ss * 0.8), Math.max(0.001, ss * 1.4)); DM.updateMatrix(); splM.setMatrixAt(j, DM.matrix); splM.setColorAt(j, jc);
      });
      jetM.instanceMatrix.needsUpdate = true; jetM.instanceColor.needsUpdate = true; splM.instanceMatrix.needsUpdate = true; splM.instanceColor.needsUpdate = true; }

    // boats
    smallBoats.forEach((b, n) => { const x = (n % 2 ? 1 : -1) * (-300 + ((t * 9 + n * 150) % 600)); b.position.set(x, lv + 0.2, [-260, -120, 150, 280][n]); b.rotation.y = n % 2 ? Math.PI : 0; b.visible = fk < 0.4 && camera.position.distanceTo(b.position) > 8; });
    boat.visible = t >= T0(11) && t < T0(15);
    if (boat.visible) {
      let x = 34, z;
      if (t < T0(14)) { z = 200 - ((t - T0(11)) * 6); x = 90; }
      else { z = lerp(110, 2, ease.out(prog(t, T0(14) - 0.1, wBlock - T0(14) + 0.2))); x = 25; }
      boat.position.set(x, lv + 0.25, z); boat.rotation.y = Math.PI; boat.userData.ppl.forEach((p, i) => { p.position.y = 7.1 + Math.abs(Math.sin(t * 5 + i)) * 0.15; });
    }

    // labels
    const H = (o, a, b, y = 0.2, h = 0.075, d = 30) => { vis(o, t, a, b); if (o.visible) { hud(o, d, y, h); pop(o, t, a); } };
    H(lbl1976, w1976 - 0.1, w800 - 0.1); H(lbl800, w800 - 0.1, T0(3));
    H(lbl62, w62 - 0.1, T0(6));
    H(lbl1982, w1982 - 0.1, T0(9)); H(lbl15, wHalf - 0.2, T0(10), 0.2, 0.07);
    H(lbl2009, w2009 - 0.1, w380 - 0.1); H(lbl380, w380 - 0.1, T0(11), 0.2, 0.085);
    H(lbl38, w38 - 0.1, w43 - 0.15, 0.2, 0.06); H(lbl43, w43 - 0.1, T0(12), 0.2, 0.08);
    H(lbl20, w20 - 0.1, T0(13), 0.2, 0.08);
    H(lbl1140, w1140 - 0.1, T0(16), 0.2, 0.07);
    H(title, T0(17) + 0.2, T0(18), 0.17, 0.06, 40); H(sub, T0(17) + 0.8, T0(18), 0.27, 0.042, 40);

    // S13-S14 Gus on the lower-deck rail with popcorn; the tour boat parks in front
    gus.visible = t >= T0(13) && t < T0(15); tub.visible = gus.visible;
    if (gus.visible) {
      const land = prog(t, T0(13), 0.9, ease.out);
      tub.position.set(GX, GY + 0.07, GZ - 1.0);
      if (land < 1) { gus.position.set(GX + (1 - land) * 5, GY + 0.08 + (1 - land) * 3, GZ + (1 - land) * 3); gus.rotation.set(0, 0, 0); gus.scale.setScalar(1.3); unfold(gus); gus.userData.flap(t, true); }
      else {
        gus.userData.flap(t, false); fold(gus);
        let yaw = 0, peck = 0, dz = 0, stretch = 1;
        if (t < T0(14)) { const ph = (t - T0(13)) % 1.3; peck = ph > 0.9 ? Math.sin((ph - 0.9) / 0.4 * Math.PI) : 0; yaw = peck * 0.9; }
        else { const k = prog(t, wBoat + 0.3, 0.4); stretch = 1 + 0.18 * k; dz = k * 0.35 * Math.sin((t - wBoat) * 7); yaw = -0.25 * k; }
        gus.position.set(GX, GY + 0.08, GZ + dz); gus.rotation.set(0, yaw, -peck * 0.55); gus.scale.set(1.3, 1.3 * stretch, 1.3);
      }
      kernel.visible = t >= T0(13) + 1 && t < T0(14) && ((t - T0(13)) % 1.3) > 0.9;
      if (kernel.visible) { const hp = gus.localToWorld(new THREE.Vector3(1.0, 1.15, 0)); kernel.position.copy(hp); }
    } else kernel.visible = false;
    { const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); gus.updateMatrixWorld(true); const hp = gus.localToWorld(new THREE.Vector3(0.7, 1.4, 0));
      for (const [b, a, e] of [[bubSeat, wPopcorn - 0.2, T0(14)], [bubFront, wBlock - 0.15, T0(15)]]) { vis(b, t, a, e); if (b.visible) { hud(b, 8, 0.36, 0.05, 0.3); pop(b, t, a); } } }

    // S18 final Gus on the upper-deck rail, three-quarter to camera
    gusF.visible = t >= T0(18) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gusF.position.set(GFX + lerp(1.5, 0, k), GFY + lerp(1.5, 0, k), GFZ);
      const d = camera.position.clone().sub(gusF.position), psi = Math.atan2(-d.z, d.x);
      gusF.rotation.set(0, psi + FIN_OFF + Math.sin(t * 2.4) * 0.04, 0);
      if (k < 0.97) { unfold(gusF); gusF.userData.flap(t, true); } else { gusF.userData.flap(t, false); fold(gusF); }
    }
    { gusF.updateMatrixWorld(true); const hp = gusF.localToWorld(new THREE.Vector3(0.7, 1.2, 0)); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.set(hp.x + cr.x * 0.95, hp.y - 0.42, hp.z + cr.z * 0.95); }
    vis(bubNext, t, T0(18) + 0.45, 1e9); if (bubNext.visible) pop(bubNext, t, T0(18) + 0.45);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast skim along the rainy riverside park, then swing out over the empty river crossing
  dir.follow(0, (t, u) => { const z = -330 + t * 44 - Math.max(0, t - 3) * 20, rise = prog(t, 3.1, 1.6, ease.inOut);
    return { pos: [-LHALF - 1.7 - rise * 6, 4.7 + rise * 5 + Math.sin(t * 2.3) * 0.1, z], look: [-5 + rise * 3, 3.9 + rise, z + 22 + rise * 10] }; }, 64);
  // S1: alongside, piers and deck segments shoot out across the river
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u), z = lerp(-392, -250, k); return { pos: [-15, lerp(4.2, 6, k), z], look: [-2, 2.8, z + 40] }; }, 60);
  // S2: down the median at car height
  dir.follow(T0(2), (t, u) => { const z = lerp(-230, -90, ease.cruise(u)); return { pos: [-4.4, LTOP + 1.7 + Math.sin(t * 3) * 0.05, z], look: [-3.6, LTOP + 2.1, z + 30] }; }, 64);
  // S3-S4: close on the flood gauge, water climbs, then the whole deck goes under
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-19, -22, k), lerp(2.4, 3.5, k) + wl(t) * 0.6, lerp(-210, -185, k)], look: [lerp(-LHALF, -4, k), lerp(2.2, 2.5, k) + wl(t) * 0.5, lerp(-200, -160, k)] }; }, 58);
  // S5: south end: barrier drops, queue stops, flood pours over the deck
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-24, -17, k), lerp(8, 7, k), lerp(-BANKZ + 34, -BANKZ + 24, k)], look: [lerp(2, 4, k), 3.8, -BANKZ - 6] }; }, 60);
  // S6: low along the deck as the water drains, mud, traffic rolls
  dir.follow(T0(6), (t, u) => { const z = lerp(-330, -285, ease.cruise(u)); return { pos: [-13.5, lerp(5.6, 6.6, u), z], look: [-1, LTOP + 0.5, z + 24] }; }, 60);
  // S7: over the south park, slab towers rise behind; jam on the deck
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-95, -10, k), lerp(14, 22, k), -BANKZ + 22], look: [lerp(-60, 20, k), 30, -BANKZ - 150] }; }, 60);
  // S8: beside the bridge, rising with the new upper deck
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-46, -36, k), lerp(7, 24, k), lerp(-110, -70, k)], look: [0, lerp(8, 15, k), lerp(-40, -10, k)] }; }, 60);
  // S9: fly between the two decks
  dir.follow(T0(9), (t, u) => { const z = lerp(-180, -40, ease.cruise(u)); return { pos: [-0.5, 9.5 + Math.sin(t * 1.5) * 0.3, z], look: [0.5, 9.2, z + 30] }; }, 66);
  // S10: outside the edge, nozzles popping past
  dir.follow(T0(10), (t, u) => { const z = lerp(-110, -40, ease.cruise(u)); return { pos: [17, lerp(21, 19.8, u), z], look: [NOZX, NOZY - 0.3, z + 11] }; }, 58);
  // S11: jets fire; camera beyond the splash line, looking back at the curtain
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(66, 62, k), lerp(7, 12, k), lerp(-110, -40, k)], look: [lerp(24, 18, k), lerp(9, 11, k), lerp(-80, -10, k)] }; }, 58);
  // S12: follow the arcs down to the river
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(72, 66, k), lerp(24, 3.5, ease.inOut(u)), lerp(-40, 0, k)], look: [56, lerp(15, 1.2, ease.inOut(u)), lerp(-20, 20, k)] }; }, 56);
  // S13-S14: Gus on the lower rail, side view, curtain beyond; the boat slides in
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); const a = lerp(0.8, 0.12, k), r = lerp(6.4, 5.2, k); return { pos: [GX - Math.sin(a) * r, lerp(5.8, 5.6, k), GZ - Math.cos(a) * r], look: [GX - 0.2, 5.3, GZ + 0.6] }; }, 60);
  // S15: night, under the glowing arcs, tracking along the bridge
  dir.follow(T0(15), (t, u) => { const z = lerp(-250, -195, ease.cruise(u)); return { pos: [38, 5.5 + Math.sin(t * 1.3) * 0.3, z], look: [24, 13, z + 40] }; }, 64);
  // S16: rising wide of the whole lit bridge
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(110, 150, k), lerp(22, 58, k), lerp(-250, -190, k)], look: [0, lerp(14, 10, k), lerp(-40, 20, k)] }; }, 56);
  // S17: golden-hour reveal from the west
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-95, -75, k), lerp(24, 36, k), lerp(-150, -95, k)], look: [0, lerp(14, 16, k), lerp(-10, 30, k)] }; }, 58);
  // S18: Gus on the upper rail, camera eases toward him from the deck
  const camA = u => lerp(1.05, 0.5, u);
  dir.follow(T0(18), (t, u) => { const a = camA(ease.cruise(u)), r = lerp(5.65, 5.2, u), g = new THREE.Vector3(GFX, GFY + 0.6, GFZ); return { pos: [g.x - Math.sin(a) * r, g.y + 1.12, g.z - Math.cos(a) * r], look: [g.x, g.y + 1.72, g.z] }; });
  dir.punch([w1976, w62, w1982, wHalf, w380, w43, w20, wBlock, w1140, T0(17) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w1976, w800, w62, w1982, wHalf, w2009, w380, w38, w43, w20, wPopcorn - 0.2, wBlock - 0.15, w1140, T0(17) + 0.2, T0(18) + 0.45].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wStopped - 0.3, type: 'thud' }, { t: wStack, type: 'thud' }, { t: wFire, type: 'ding' }, { t: wBoat + 0.8, type: 'thud' }, { t: wColored, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity checks ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [], band = [], gusLog = [];
    const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
    const v = new THREE.Vector3();
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); const lf = camera.fov; camera.fov = 2 * Math.atan(Math.tan(lf * Math.PI / 360) / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const c = camera.position;
      let why = '';
      if (Math.abs(c.z) > BANKZ && c.y < GROUND + 0.8) why = 'bank';
      if (Math.abs(c.z) < BANKZ && c.y < wl(t) + 0.4) why = 'water';
      if (lowBuilt(t) && Math.abs(c.x) < LHALF + 0.3 && Math.abs(c.z) < BANKZ && c.y < LTOP + 1.2) why = 'lowdeck';
      if (upperOn(t) && Math.abs(c.x) < UHALF + 0.5 && Math.abs(c.z) < UEND && c.y > UBOT - 1.8 && c.y < UTOP + 0.5) why = 'updeck';
      if (upperOn(t) && Math.abs(Math.abs(c.x) - COLX) < 1.8 && c.y < UBOT && Math.abs(((c.z + UEND) % 60 + 60) % 60 - 0) < 2 ) why = 'column';
      if (jetsOn(t) && Math.abs(c.z) < FZ + 1 && Math.abs(c.x) > NOZX && Math.abs(c.x) < NOZX + REACH + 1) { const s = (Math.abs(c.x) - NOZX) / REACH; if (Math.abs(c.y - arcY(s)) < 2.0) why = 'jets'; }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
      const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      for (const o of sprites) {
        let vis2 = o.visible; for (let p = o.parent; p && vis2; p = p.parent) vis2 = p.visible; if (!vis2 || o.scale.x < 0.01) continue;
        o.updateMatrixWorld(); const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), h = o.scale.y, w = o.scale.x;
        const ys = [], xs = [];
        for (const [sx, sy] of [[-o.center.x, -o.center.y], [1 - o.center.x, 1 - o.center.y]]) { v.copy(wp).addScaledVector(R, sx * w).addScaledVector(U, sy * h).project(camera); ys.push((1 - v.y) / 2); xs.push((v.x + 1) / 2); }
        const y0 = Math.min(...ys), y1 = Math.max(...ys);
        if ((y1 > 0.43 && y0 < 0.57) || y0 < 0.03 || Math.min(...xs) < 0 || Math.max(...xs) > 1) band.push(`${t.toFixed(1)}:${o.material.map.image.width}px[y${y0.toFixed(2)}-${y1.toFixed(2)} x${Math.min(...xs).toFixed(2)}-${Math.max(...xs).toFixed(2)}]`);
      }
      if (t >= T0(18)) {
        gusF.updateMatrixWorld(true);
        const body = [[0.675, 0.6, 0], [-0.675, 0.6, 0], [0, 1.05, 0], [0, 0.15, 0], [0, 0.6, 0.45], [0, 0.6, -0.45]].map(q => gusF.localToWorld(new THREE.Vector3(...q)).project(camera));
        const head = gusF.localToWorld(new THREE.Vector3(0.68, 1.47, 0)).project(camera), feet = gusF.localToWorld(new THREE.Vector3(0.05, 0, 0)).project(camera), ctr = gusF.localToWorld(new THREE.Vector3(0, 0.6, 0)).project(camera);
        const xs = body.map(p => (p.x + 1) / 2);
        const fw = new THREE.Vector3(1, 0, 0).applyQuaternion(gusF.quaternion), tc = camera.position.clone().sub(gusF.position).setY(0).normalize();
        gusLog.push(`${t.toFixed(1)}:bw${(Math.max(...xs) - Math.min(...xs)).toFixed(2)} c${((1 - ctr.y) / 2).toFixed(2)} head${((1 - head.y) / 2).toFixed(2)} feet${((1 - feet.y) / 2).toFixed(2)} ang${(Math.acos(clamp(fw.setY(0).normalize().dot(tc), -1, 1)) * 180 / Math.PI).toFixed(0)}`);
      }
    }
    if (bad.length) console.error('banpo: camera inside geometry at ' + bad.join(' '));
    if (band.length) console.error('banpo: overlay in caption band/edge at ' + band.filter((_, i) => i % 2 === 0).join(' '));
    console.error('banpo: gus final ' + gusLog.filter((_, i) => i % 3 === 0).join(' '));
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

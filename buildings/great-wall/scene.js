// Great Wall (Ming wall at Badaling) — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { sm, PASS_Y, SITE_X, zc, hc, heightAt, buildTerrain, inst, reinst, house, cart, watchtower } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const G = heightAt;

  scene.fog.near = 320; scene.fog.far = 1100;

  // ---------------- materials ----------------
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
  const M = {
    brick: std(0xa79a86), cap: std(0x8c8478), stone: std(0x9b9a93), dark: std(0x2d2a27),
    earth: std(0xc9a46e), earth2: std(0xb8925d), wood: std(0x8a6a4a), reed: std(0xcdb86c), twig: std(0x7a5a3a),
    water: std(0x7fc3e6, { roughness: 0.3, transparent: true, opacity: 0.85 }), smoke: std(0x5a5550, { transparent: true, opacity: 0.85 }),
    fire: std(0xff8a2b, { emissive: 0xff6a00, emissiveIntensity: 1.2 }), line: std(0xff4a2e, { emissive: 0xff3a1e, emissiveIntensity: 0.8 }),
    mortar: std(0xeee6d4, { emissive: 0xffd65a, emissiveIntensity: 0 }), iron: std(0x3b3936), soup: std(0xf7f3ea), cloud: std(0xffffff, { roughness: 1 }),
    sight: std(0xffd23f, { emissive: 0xffc400, emissiveIntensity: 0.9 }), scrub: std(0x557d3f), rock: std(0xb2a68e),
  };

  // ---------------- terrain + context ----------------
  buildTerrain(scene);
  const r = rng(1505);
  // desert / plain props along the hook corridor
  const rocks = [], shrubs = [];
  for (let n = 0; n < 380; n++) { const x = -820 + r() * 360, z = (r() - 0.5) * 120; rocks.push({ p: [x, G(x, z) + 0.2, z], s: [0.6 + r() * 1.8, 0.4 + r() * 1.0, 0.6 + r() * 1.6], r: r() * 6 }); }
  const r2 = rng(77);   // extra rocks along the S2-S3 desert camera path
  for (let n = 0; n < 160; n++) { const x = -530 + r2() * 85, z = -8 + r2() * 30; if (Math.abs(z - 15) < 4) continue; rocks.push({ p: [x, G(x, z) + 0.15, z], s: [0.5 + r2() * 1.4, 0.3 + r2() * 0.8, 0.5 + r2() * 1.2], r: r2() * 6 }); }
  inst(scene, M.rock, rocks, new THREE.IcosahedronGeometry(1, 0));
  for (let n = 0; n < 220; n++) { const x = -800 + r() * 500, z = (r() - 0.5) * 140; if (Math.abs(z) < 4) continue; const s = 0.6 + r() * 0.9 + (x > -470 ? 0.8 : 0); shrubs.push({ p: [x, G(x, z) + s * 0.8, z], s: [s * 1.4, s, s * 1.4], r: r() * 6 }); }
  inst(scene, M.scrub, shrubs, new THREE.IcosahedronGeometry(1, 0));
  // scrub on the mountains
  const scrub = [];
  for (let n = 0; n < 1600; n++) {
    const x = -300 + r() * 800, z = (r() - 0.5) * 420;
    if (Math.abs(z - zc(x)) < 11 || (Math.abs(x) < 32 && Math.abs(z) < 20)) continue;
    const y = G(x, z); if (y < 3) continue;
    const s = 1.0 + r() * 1.6; scrub.push({ p: [x, y + s * 0.6, z], s: [s * 1.3, s, s * 1.3], r: r() * 6 });
  }
  inst(scene, M.scrub, scrub, new THREE.IcosahedronGeometry(1, 0));
  // south valley road + village + cars
  const zRoad = x => -108 + 4 * Math.sin(x / 60);
  const road = new THREE.Group(); scene.add(road);
  for (let x = -300; x < 500; x += 8) {
    const A = V3(x, G(x, zRoad(x)) + 0.15, zRoad(x)), B = V3(x + 8, G(x + 8, zRoad(x + 8)) + 0.15, zRoad(x + 8));
    const m = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, A.distanceTo(B) + 0.3), std(0x55595e)); m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(B); m.receiveShadow = true; road.add(m);
  }
  const cars = [];
  for (let n = 0; n < 12; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), x0: n * 67, v: n % 2 ? 11 : -13, lane: n % 2 ? 1.7 : -1.7 });
  on(t => cars.forEach(c => { const x = -300 + (((c.x0 + c.v * t) % 800) + 800) % 800; const z = zRoad(x) + c.lane; c.g.position.set(x, G(x, z) + 0.25, z); c.g.rotation.y = c.v > 0 ? -Math.atan2(zRoad(x + 1) - zRoad(x), 1) : Math.PI - Math.atan2(zRoad(x + 1) - zRoad(x), 1); }));
  for (let n = 0; n < 18; n++) { const x = -90 + (n % 9) * 13 + r() * 3, z = -122 - Math.floor(n / 9) * 10 - r() * 2; house(scene, [x, G(x, z) - 0.3, z], (r() - 0.5) * 0.3); }
  for (let n = 0; n < 12; n++) { const x = -70 + r() * 90, z = -114 - r() * 20; kit.person(scene, [x, G(x, z), z]); }

  // clouds (for the climb to "space")
  const clouds = new THREE.Group(); scene.add(clouds);
  on(t => (clouds.visible = t >= T0(18) && t < T0(20)));
  for (let n = 0; n < 60; n++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), M.cloud);
    c.position.set(-480 + r() * 700, 230 + r() * 160, -600 + r() * 650); c.scale.set(25 + r() * 40, 7 + r() * 6, 18 + r() * 30); clouds.add(c);
  }

  // ---------------- hook line (desert -> plains -> mountains) ----------------
  const HX0 = -780, HX1 = -300, hookSeg = [];
  for (let x = HX0; x < HX1; x += 4) hookSeg.push({ p: [x + 2, G(x + 2, 0) + 0.45, 0], s: [4.1, 0.5, 0.9] });
  const hookLine = inst(scene, M.line, hookSeg, null, false);
  const hookTip = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), M.line); scene.add(hookTip);
  const tipX = t => lerp(HX0, HX1, clamp(t / (T0(1) - 0.05)));

  // ---------------- the Ming wall along the ridge (instanced) ----------------
  const X0 = -330, X1 = 480, STEP = 3.5, NP = Math.floor((X1 - X0) / STEP) + 1, NS = NP - 1;
  const xs = [...Array(NP)].map((_, i) => X0 + i * STEP);
  const Hfin = xs.map(x => { const sl = Math.abs(hc(x + 1.75) - hc(x - 1.75)) / 3.5; const st = Math.abs(x) < 32 ? 0 : sm((sl - 0.28) / 0.3); return 7.5 - 3.9 * st; });
  const segHf = [...Array(NS)].map((_, i) => (Hfin[i] + Hfin[i + 1]) / 2);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const mkI = (m, n) => { const im = new THREE.InstancedMesh(unitBox, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; };
  const iBody = mkI(M.brick, NS), iCap = mkI(M.cap, NS), iMer = mkI(M.brick, NS * 2), iPar = mkI(M.brick, NS);
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _o = new THREE.Object3D(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), ZERO = new THREE.Vector3(1e-4, 1e-4, 1e-4);
  const HERO = 17.5;
  let lastKey = '';
  function poseWall(bend, hk, lift, riseF, heroOn) {
    for (let i = 0; i < NS; i++) {
      const xa = xs[i], xb = xs[i + 1], za = zc(xa) * bend, zb = zc(xb) * bend;
      const A = V3(xa, G(xa, za), za), B = V3(xb, G(xb, zb), zb);
      const rise = riseF(i), xm = (xa + xb) / 2;
      const hide = rise < 0.002 || (heroOn && Math.abs(xm) < HERO);
      const H = lerp(7.5, segHf[i], hk) * rise, len = A.distanceTo(B) + 0.35;
      _o.position.copy(A).add(B).multiplyScalar(0.5); _o.lookAt(B); _q.copy(_o.quaternion);
      const mid = _o.position.clone(); mid.y += lift;
      const put = (im, k, lx, ly, lz, sx, sy, sz) => {
        if (hide) { _m.compose(mid, _q, ZERO); im.setMatrixAt(k, _m); return; }
        _p.set(lx, ly, lz).applyQuaternion(_q).add(mid); _s.set(sx, sy, sz); _m.compose(_p, _q, _s); im.setMatrixAt(k, _m);
      };
      const Hb = H + 1.4;
      put(iBody, i, 0, -1.4 + Hb / 2, 0, 6.0, Hb, len);
      put(iCap, i, 0, H, 0, 6.4, 0.35, len);
      put(iMer, 2 * i, -2.9, H + 0.8 * rise, -len / 4, 0.55, 1.6 * rise, len / 2 - 0.55);
      put(iMer, 2 * i + 1, -2.9, H + 0.8 * rise, len / 4, 0.55, 1.6 * rise, len / 2 - 0.55);
      put(iPar, i, 2.9, H + 0.45 * rise, 0, 0.45, 0.9 * rise, len);
    }
    [iBody, iCap, iMer, iPar].forEach(im => (im.instanceMatrix.needsUpdate = true));
  }
  const wallTopAt = (x, hk = 1) => { const i = clamp(Math.floor((x - X0) / STEP), 0, NS - 1); return G(x, zc(x)) + lerp(7.5, segHf[i], hk); };

  // ---------------- hero section at the pass (Badaling): stone footing, fired bricks, mortar core ----------------
  const hero = new THREE.Group(); scene.add(hero); hero.visible = false;
  const L = 2 * HERO - 0.5, HY0 = PASS_Y - 0.3, TOPY = PASS_Y + 7.5;
  const courses = [];
  for (let k = 0; k < 2; k++) courses.push({ y0: HY0 + k * 0.9, h: 0.84, len: 1.8, stone: true });
  for (let k = 0; k < 15; k++) courses.push({ y0: HY0 + 1.8 + k * 0.4, h: 0.34, len: 0.95, stone: false });
  const units = [];
  courses.forEach((c, k) => {
    const pitch = c.stone ? 1.85 : 1.0, off = k % 2 ? pitch / 2 : 0;
    for (const zs of [-1, 1]) for (let x = -L / 2 + off + pitch / 2; x < L / 2 - pitch / 2 + 0.01; x += pitch)
      units.push({ p: [x, c.y0 + c.h / 2, zs * 3.25], s: [c.len, c.h, c.stone ? 0.7 : 0.45], k, stone: c.stone, c: c.stone ? 0x9c9b95 : [0x9f8f7a, 0xa69682, 0x978773, 0xae9f8b][(units.length * 7) % 4] });
  });
  const iUnits = inst(hero, std(0xffffff), units);
  const core = new THREE.Mesh(new THREE.BoxGeometry(L, 1, 6.25), M.mortar); core.castShadow = core.receiveShadow = true; hero.add(core);
  const pave = kit.box(hero, [L + 0.2, 0.3, 6.9], 0x8c8478, [0, TOPY - 0.05, 0]);
  const heroMer = [];
  for (let x = -L / 2 + 1; x < L / 2; x += 2) heroMer.push(kit.box(hero, [1.0, 1.7, 0.5], 0xa79a86, [x, TOPY + 0.2, 3.2]));
  const heroPar = kit.box(hero, [L, 1.0, 0.45], 0xa79a86, [0, TOPY + 0.2, -3.2]);
  const spoutXs = [-10, -5, 0, 5, 10];
  const spouts = spoutXs.map(x => kit.box(hero, [0.55, 0.45, 1.5], 0x8f8e88, [x, TOPY - 0.75, -3.9]));
  // the stamped brick (course 3, south face) + crack
  const SB = { x: 0.5, y: HY0 + 1.8 + 1 * 0.4 + 0.17, z: -3.5 };
  const stampBrick = kit.box(scene, [0.97, 0.36, 0.08], 0xb07b5e, [SB.x, SB.y, SB.z], { center: true, unique: true });
  const stampMark = kit.box(scene, [0.5, 0.17, 0.04], 0x4a2a1c, [SB.x, SB.y, SB.z - 0.05], { center: true });
  const crack = new THREE.Group(); scene.add(crack);
  [[-0.25, 0.05, 0.6], [0.02, -0.04, -0.7], [0.26, 0.06, 0.5]].forEach(([dx, dy, rz]) => { const c = kit.box(crack, [0.28, 0.035, 0.03], 0x111111, [SB.x + dx, SB.y + dy, SB.z - 0.07], { center: true }); c.rotation.z = rz; });
  const inspector = kit.person(scene, [2.6, PASS_Y, -4.8], 1.05); inspector.rotation.y = Math.PI;
  const lblStamp = kit.label(scene, "MAKER'S STAMP", [SB.x, SB.y + 1.25, SB.z - 0.6], 0.55);
  const bWho = kit.bubble(scene, 'Who made this?!', [2.6, PASS_Y + 2.1, -4.8], 0.42);
  // soldiers (ten abreast)
  const soldiers = [];
  for (let row = 0; row < 3; row++) for (let c = 0; c < 10; c++) soldiers.push({ p: kit.person(scene, [0, 0, 0], 0.95), row, c });
  const lbl10 = kit.label(scene, '10 ABREAST', [0, TOPY + 5.2, 0], 1.6);
  // sticky rice cauldron
  const CA = { x: -7, z: -10 };
  const cauldron = new THREE.Group(); cauldron.position.set(CA.x, PASS_Y, CA.z); scene.add(cauldron);
  { const pot = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.0, 1.3, 14), M.iron); pot.position.y = 1.15; pot.castShadow = true; cauldron.add(pot);
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 14), M.soup); soup.position.y = 1.78; cauldron.add(soup);
    for (let a = 0; a < 3; a++) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.15), M.iron); leg.position.set(Math.cos(a * 2.1) * 0.8, 0.3, Math.sin(a * 2.1) * 0.8); cauldron.add(leg); }
    kit.box(cauldron, [1.6, 0.9, 1.2], 0xf2efe6, [3.2, 0, 1.2]);                // lime pile
    kit.box(cauldron, [0.9, 1.0, 0.9], 0xd8c39a, [-2.6, 0, 1.0]); kit.box(cauldron, [0.9, 0.8, 0.9], 0xd8c39a, [-2.4, 0, 2.1]); }  // rice sacks
  const flames = [0, 1, 2, 3].map(k => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 6), M.fire); f.position.set(Math.cos(k * 1.6) * 0.5, 0.35, Math.sin(k * 1.6) * 0.5); cauldron.add(f); return f; });
  const cook = kit.person(cauldron, [1.9, 0, -0.6], 1.05);
  const paddle = kit.rod(cauldron, [0, 0, 0], [0, 2.6, 0], 0.07, 0x8a6a4a);
  const steam = [...Array(10)].map(() => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), M.cloud); cauldron.add(s); return s; });
  const lblRice = kit.label(scene, 'STICKY RICE + LIME', [CA.x, PASS_Y + 5.6, CA.z], 1.1);
  // rain + spout water
  const rain = [...Array(360)].map(() => ({ p: [-16 + r() * 32, 0, -11 + r() * 13], s: [0.05, 0.9, 0.05], ph: r() }));
  const iRain = inst(scene, M.water, rain, null, false); iRain.frustumCulled = false;
  const jets = []; spoutXs.forEach(x => { for (let n = 0; n < 22; n++) jets.push({ p: [x, 0, 0], s: [0.16, 0.2, 0.16], n, x }); });
  const iJets = inst(scene, M.water, jets, new THREE.SphereGeometry(1, 8, 6), false); iJets.frustumCulled = false;
  const puddle = kit.box(scene, [L - 1, 0.06, 5.6], 0x7fc3e6, [0, TOPY + 0.1, 0], { material: M.water });

  // ---------------- watchtowers ----------------
  const snap = x => { let best = x, bh = -1e9; for (let d = -14; d <= 14; d += 1) { const h = hc(x + d); if (h > bh) { bh = h; best = x + d; } } return best; };
  const TX = [-210, -145, -80, -HERO, HERO, 80, 145, 210, 268, 326, 384, 442].map(x => (Math.abs(x) === HERO ? x : snap(x)));
  const towers = TX.map((x, j) => {
    const z = Math.abs(x) === HERO ? 0 : zc(x), y = Math.abs(x) === HERO ? PASS_Y : G(x, z);
    const hTop = (Math.abs(x) === HERO ? 7.5 : wallTopAt(x) - y) + 5.5;
    const g = watchtower(scene, { brick: M.brick, cap: M.cap, stone: M.stone, dark: M.dark }, hTop, 11);
    g.position.set(x, y - 0.6, z); g.rotation.y = Math.atan2(zc(x + 1) - zc(x - 1), 2) * (Math.abs(x) === HERO ? 0 : 1);
    const top = V3(x, y - 0.6 + g.userData.top, z);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 7), M.fire); fire.position.copy(top).add(V3(0, 0.5, 0)); scene.add(fire);
    const puffs = [...Array(9)].map(() => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), M.smoke); s.castShadow = false; scene.add(s); return s; });
    return { g, x, top, fire, puffs, j };
  });
  const heroE = towers.find(o => o.x === HERO), heroW = towers.find(o => o.x === -HERO);
  const sight = [];
  for (let j = 0; j < towers.length - 1; j++) sight.push(kit.rod(scene, towers[j].top.clone().add(V3(0, 2.5, 0)).toArray(), towers[j + 1].top.clone().add(V3(0, 2.5, 0)).toArray(), 0.8, 0, { material: M.sight }));

  // ---------------- desert: rammed earth site + brick carts ----------------
  const RX = SITE_X, RL = 18, RW = 4, NL = 11, LH = 0.42;
  const site = new THREE.Group(); site.position.set(RX, 0, 0); scene.add(site);
  const layers = [...Array(NL)].map((_, k) => { const m = kit.box(site, [RL, LH, RW], 0, [0, 0, 0], { material: k % 2 ? M.earth : M.earth2 }); return m; });
  const form = new THREE.Group(); site.add(form);
  for (const s of [-1, 1]) { kit.box(form, [RL + 1.2, 1.3, 0.22], 0, [0, 0, s * (RW / 2 + 0.12)], { material: M.wood }); for (let x = -RL / 2; x <= RL / 2; x += 3) kit.box(form, [0.25, 1.9, 0.3], 0, [x, -0.3, s * (RW / 2 + 0.35)], { material: M.wood }); }
  for (const s of [-1, 1]) kit.box(form, [0.22, 1.3, RW + 0.5], 0, [s * (RL / 2 + 0.12), 0, 0], { material: M.wood });
  const rammers = [...Array(7)].map((_, n) => {
    const p = kit.person(site, [-7.5 + n * 2.5, 0, (n % 2 ? 0.8 : -0.8)], 1);
    const pole = kit.rod(site, [0, 0, 0], [0, 1.9, 0], 0.06, 0x8a6a4a); const head = kit.box(site, [0.45, 0.3, 0.45], 0x5a4632, [0, 0, 0], { center: true });
    return { p, pole, head, x: -7.5 + n * 2.5, z: n % 2 ? 0.8 : -0.8, n };
  });
  kit.box(site, [7, 2.2, 6], 0xc29a63, [-3, 0, 9]).rotation.y = 0.3;                         // earth pile
  const carriers = [0, 1, 2].map(n => kit.person(site, [0, 0, 0], 1));
  const reeds = [];
  for (let k = 0; k < NL - 1; k++) for (let x = -RL / 2 + 0.2; x < RL / 2; x += 0.3) reeds.push({ p: [x, 0, 0], s: [1, 1, 1], rx: Math.PI / 2, k, x, c: (Math.round(x * 10) % 3 === 0) ? 0x7a5a3a : 0xcdb86c });
  const iReeds = inst(site, std(0xffffff), reeds, new THREE.CylinderGeometry(0.09, 0.09, RW + 1.4, 5));
  const lblRam = kit.label(scene, 'RAMMED EARTH', [RX, 9.5, 0], 0.9);
  const lblReed = kit.label(scene, 'REEDS + TWIGS', [RX, 9.5, 0], 1.3);
  // brick carts crawling across the desert edge
  const carts = [...Array(5)].map((_, n) => ({ g: cart(scene, kit), x0: -488 - n * 12, n }));
  const bTired = kit.bubble(scene, 'Are we there yet?', [0, 0, 0], 1.1);
  const lblEnd = kit.label(scene, 'NO STONE HERE', [-505, 9, 16], 1.8);

  // ---------------- valley onlookers (S6) ----------------
  const VX = 107, onlook = [];
  for (let n = 0; n < 6; n++) { const x = VX - 8 + n * 3.2, z = 24 + (n % 2) * 3; onlook.push(kit.person(scene, [x, G(x, z), z], 1.6)); }
  const bSee = kit.bubble(scene, 'I can see you!', [VX - 1, G(VX - 1, 24) + 3.6, 24], 4.2);

  // ---------------- labels ----------------
  const lowI = segHf.reduce((b, h, i) => (xs[i] > 60 && xs[i] < 200 && h < segHf[b] ? i : b), Math.floor((100 - X0) / STEP));
  const LX = xs[lowI];
  const lblLow = kit.label(scene, 'LOWER ON STEEP PEAKS', [LX, G(LX, zc(LX)) + 14, zc(LX)], 5);
  const lblDesert = kit.label(scene, 'DESERT', [0, 0, 0], 1), lblPlains = kit.label(scene, 'PLAINS', [0, 0, 0], 1), lblMtn = kit.label(scene, 'MOUNTAINS', [0, 0, 0], 1);
  const lblKm = kit.label(scene, '21,196 KM', [0, 0, 0], 1);
  const lblSpace = kit.label(scene, 'VISIBLE FROM SPACE?', [0, 0, 0], 1);
  const lblMyth = kit.label(scene, 'MYTH', [0, 0, 0], 1, { color: '#ff4a2e', stroke: '#ffffff' });
  const title = kit.label(scene, 'THE GREAT WALL', [0, 0, 0], 1);
  const sub = kit.label(scene, 'Badaling · Beijing · 1505', [0, 0, 0], 1);
  const gus = kit.pigeon(scene, 1.5);
  const bZzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 1.6), bCough = kit.bubble(scene, 'COUGH!', [0, 0, 0], 1.8), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);
  const tourists = [...Array(14)].map((_, n) => ({ p: kit.person(scene, [0, 0, 0], 1), x0: -15 + n * 2.2, z: (n % 3 - 1) * 1.6, v: n % 2 ? 0.9 : -0.7 }));

  // ---------------- timeline ----------------
  const tTen = at(/^ten/i, T0(10)) ?? T0(10) + 3, tKm = at(/^twenty/i, T0(18)) ?? T0(18) + 2.5;
  const focus = [[0, -700, 0], [T0(1), 40, 0], [T0(2), -420, 0], [T0(4), RX, 0], [T0(6), VX, 20], [T0(7), 60, 0], [T0(9), 60, 0], [T0(10), 0, 0], [T0(14), 40, 0], [T0(16), 100, 0], [T0(17), 17, 0], [T0(18), 40, 0], [T0(20), 0, 0]];
  on(t => {
    let f = focus[0]; for (const q of focus) if (t >= q[0]) f = q;
    sun.target.position.set(f[1], 0, f[2]); sun.position.set(f[1] + 120, sun.position.y, f[2] - 140);
    setGolden(prog(t, T0(20) - 0.3, 1.6));

    // S0 hook line
    const tx = tipX(t), hookOn = t < T0(1);
    hookLine.visible = hookTip.visible = hookOn;
    if (hookOn) { reinst(hookLine, o => o.p[0] - 2 < tx); hookTip.position.set(tx, G(tx, 0) + 1.2, 0); }

    // wall: rise (S1), lift + bend (S7-S8), height variation (S9)
    const riseF = i => (t < T0(1) ? 0 : prog(t, T0(1) + 0.15 + (i / NS) * 1.7, 0.45, ease.out));
    const bend = prog(t, T0(8) + 0.05, D(8) - 0.35, ease.inOut);
    const lift = 3.5 * prog(t, T0(7), 0.5, ease.out) * (1 - prog(t, T1(8) - 0.5, 0.45));
    const hk = prog(t, T0(9) + 0.5, 1.6);
    const heroOn = t >= T1(8) - 0.05;
    const riseDone = t > T0(1) + 2.4;
    const key = riseDone ? `${bend.toFixed(4)}|${hk.toFixed(4)}|${lift.toFixed(3)}|${heroOn}` : '';
    if (!riseDone || key !== lastKey) { poseWall(bend, hk, lift, riseF, heroOn); lastKey = key; }

    // hero section: rebuilt course by course in S10
    hero.visible = heroOn;
    const build = t >= T0(10) && t < T0(10) + 3.2;
    const cT = k => T0(10) + 0.1 + k * 0.15;
    let topNow = TOPY;
    if (build) { topNow = HY0; courses.forEach((c, k) => { if (t >= cT(k)) topNow = c.y0 + c.h + (c.stone ? 0.06 : 0.06); }); }
    if (heroOn) {
      reinst(iUnits, (o, i, d) => { if (!build) return; const k = prog(t, cT(o.k), 0.25, ease.out); if (k <= 0) return false; d.position.y += (1 - k) * 2.5; });
      core.scale.y = Math.max(0.01, Math.min(topNow, TOPY) - HY0 - 0.02); core.position.y = HY0 + core.scale.y / 2;
      const done = !build || t > cT(courses.length);
      pave.visible = heroPar.visible = done; heroMer.forEach(m => (m.visible = done)); spouts.forEach(m => (m.visible = done));
    }
    stampBrick.visible = stampMark.visible = heroOn && !build;
    crack.visible = t >= T0(11) + 1.6 && t < T0(13);
    stampBrick.material.emissive.setHex(0xff7a3a); stampBrick.material.emissiveIntensity = t >= T0(11) && t < T0(12) ? 0.25 + 0.25 * Math.sin(t * 8) : 0;
    vis(inspector, t, T0(11), T0(14));
    vis(lblStamp, t, T0(11) + 0.3, T0(11) + 2.2); if (lblStamp.visible) pop(lblStamp, t, T0(11) + 0.3);
    vis(bWho, t, T0(11) + 2.3, T0(12)); if (bWho.visible) pop(bWho, t, T0(11) + 2.3);

    // soldiers march ten abreast on the walkway (S10)
    soldiers.forEach(s => {
      const on = t >= T0(10) + 1.9 && t < T0(11);
      s.p.visible = on; if (!on) return;
      const x = -9 + (t - T0(10) - 1.9) * 2.6 - s.row * 1.3;
      s.p.position.set(x, TOPY + 0.15 + Math.abs(Math.sin(t * 9 + s.c)) * 0.08, -2.6 + s.c * 0.58); s.p.visible = on && x > -16 && x < 16;
    });
    vis(lbl10, t, tTen - 0.1, T0(11)); if (lbl10.visible) { pop(lbl10, t, tTen - 0.1); lbl10.position.x = clamp(-9 + (t - T0(10) - 1.9) * 2.6, -10, 10); }

    // S12 cauldron + glowing mortar
    cauldron.visible = t >= T0(11) && t < T0(14);
    paddle.quaternion.setFromAxisAngle(V3(Math.cos(t * 3), 0, Math.sin(t * 3)), 0.5); paddle.position.set(Math.cos(t * 3) * -0.4, 0.9, Math.sin(t * 3) * -0.4);
    flames.forEach((f, k) => (f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 11 + k * 1.7))));
    steam.forEach((s, k) => { const u = ((t * 0.55 + k / steam.length) % 1); s.position.set(Math.sin(k * 2.3) * 0.5 + u * 1.2, 1.9 + u * 6, Math.cos(k * 1.7) * 0.5); s.scale.setScalar(0.5 + u * 1.8); });
    vis(lblRice, t, T0(12) + 0.3, T0(12) + 2.6); if (lblRice.visible) pop(lblRice, t, T0(12) + 0.3);
    M.mortar.emissiveIntensity = t >= T0(12) + 2.2 && t < T0(13) ? 1.0 + 0.5 * Math.sin((t - T0(12)) * 6) : 0;

    // S13 rain + spouts
    const wet = t >= T0(13) - 0.05 && t < T0(14);
    iRain.visible = iJets.visible = wet; puddle.visible = wet && t < T0(13) + 1.6;
    if (wet) {
      reinst(iRain, (o, i, d) => { d.position.y = PASS_Y + 22 - (((t * 26 + o.ph * 22) % 22)); });
      reinst(iJets, (o, i, d) => { const u = ((t * 1.3 + o.n / 22) % 1); d.position.set(o.x + Math.sin(o.n) * 0.1, TOPY - 0.75 - 7.4 * u * u, -4.7 - u * 2.6); });
      puddle.scale.x = Math.max(0.01, 1 - prog(t, T0(13) + 0.2, 1.4));
    }

    // S14+ watchtowers pop up; S15 sight lines; S16 smoke relay
    const order = j => Math.abs(towers[j].x) / 60;
    towers.forEach((tw, j) => {
      const tp = T0(14) + 0.05 + order(j) * 0.25;
      const k = t < T0(14) ? 0 : prog(t, tp, 0.5, ease.back);
      tw.g.visible = k > 0.001; tw.g.scale.set(1, Math.max(0.001, k), 1);
      // smoke: S16 relay west->east, S17 only the Gus tower, back on for the finale
      let ti = null;
      if (t >= T0(16) && t < T0(17)) ti = T0(16) + 0.2 + j * 0.4;
      else if (t >= T0(17) && t < T0(18) && tw === heroE) ti = T0(17) + 2.0;
      else if (t >= T0(18) && t < T0(20)) ti = T0(18) - 3;
      const lit = ti != null && t >= ti;
      tw.fire.visible = lit; if (lit) tw.fire.scale.set(1, 0.8 + 0.5 * Math.abs(Math.sin(t * 12 + j)), 1);
      tw.puffs.forEach((p, n) => {
        p.visible = lit; if (!lit) return;
        const age = t - ti, u = ((age * 0.45 + n / tw.puffs.length) % 1), born = age * 0.45 >= n / tw.puffs.length * 0.0;
        const grow = clamp(age / 0.8);
        p.position.set(tw.top.x + u * 7 + Math.sin(n * 2.1 + t) * 0.6, tw.top.y + 1.5 + u * 26 * grow, tw.top.z + Math.cos(n * 1.3) * 0.8);
        p.scale.setScalar((1.2 + u * 4.5) * grow * (t >= T0(17) && t < T0(18) ? 0.45 : 1)); p.visible = born;
      });
    });
    sight.forEach((s, j) => kit.growRod(s, t >= T0(15) && t < T0(16) + 0.3 ? prog(t, T0(15) + 0.2 + Math.abs(j - 3.5) * 0.18, 0.5, ease.out) : 0));

    // S2-S3 desert edge carts
    carts.forEach(c => { const x = c.x0 - (t - T0(2)) * 1.4; c.g.position.set(x, G(x, 14 + c.n % 2 * 3), 14 + c.n % 2 * 3); c.g.rotation.y = Math.PI; c.g.userData.wheels.forEach(w => (w.rotation.y = t * 2)); c.g.userData.puller.position.y = Math.abs(Math.sin(t * 5 + c.n)) * 0.1; c.g.visible = t >= T0(2) && t < T0(4); });
    const c0 = carts[2].g.position;
    bTired.position.set(c0.x - 3.7, c0.y + 2.4, c0.z); vis(bTired, t, T0(3) + 0.9, T0(4)); if (bTired.visible) pop(bTired, t, T0(3) + 0.9);
    vis(lblEnd, t, T0(2) + 0.15, T0(3) + 0.9); if (lblEnd.visible) pop(lblEnd, t, T0(2) + 0.15);

    // S4-S5 rammed earth
    const layerT = k => T0(4) + 0.2 + k * 0.3;
    const sep = prog(t, T0(5) + 0.1, 0.6);
    let siteTop = 0;
    layers.forEach((m, k) => {
      const kk = t < T0(4) ? 0 : prog(t, layerT(k), 0.22, ease.out);
      m.visible = kk > 0.01; m.scale.y = Math.max(0.01, kk);
      m.position.y = k * LH + k * 0.16 * sep + (1 - kk) * 1.2 + LH * m.scale.y / 2;
      if (kk > 0.5) siteTop = (k + 1) * LH + k * 0.16 * sep;
    });
    site.visible = t >= T0(4) - 0.1 && t < T0(6);
    form.visible = t < T0(5) + 0.1; form.position.y = Math.max(0, siteTop - 1.0);
    rammers.forEach(o => {
      const on = t < T0(5) + 0.1; o.p.visible = o.pole.visible = o.head.visible = on; if (!on) return;
      const bob = Math.abs(Math.sin(t * 9 + o.n * 1.3));
      o.p.position.set(o.x, siteTop, o.z); o.head.position.set(o.x + 0.55, siteTop + 0.15 + bob * 0.7, o.z); o.pole.position.set(o.x + 0.55, siteTop + 0.3 + bob * 0.7, o.z);
    });
    carriers.forEach((p, n) => { const u = ((t * 0.18 + n / 3) % 1); p.position.set(lerp(-6, 2, u) + n, 0, lerp(7, 2.8, Math.sin(u * Math.PI))); p.visible = t < T0(5); });
    reinst(iReeds, (o, i, d) => {
      const kt = T0(5) + 0.5 + o.k * 0.22 + (o.x + RL / 2) * 0.004; const k = prog(t, kt, 0.4, ease.out);
      if (t < T0(5) || k <= 0) return false;
      d.position.set(o.x, (o.k + 1) * LH + o.k * 0.16 * sep + 0.08, (1 - k) * 9);
    });
    vis(lblRam, t, T0(4) + 0.4, T0(5)); if (lblRam.visible) pop(lblRam, t, T0(4) + 0.4);
    lblRam.position.y = Math.max(6, siteTop + 4.2);
    vis(lblReed, t, T0(5) + 0.6, T0(6)); if (lblReed.visible) pop(lblReed, t, T0(5) + 0.6);

    // S6 onlookers
    onlook.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(7); p.position.y = G(p.position.x, p.position.z) + Math.abs(Math.sin(t * 6 + n)) * 0.5; });
    vis(bSee, t, T0(6) + 1.6, T0(7)); if (bSee.visible) pop(bSee, t, T0(6) + 1.6);

    // S9 label
    vis(lblLow, t, T0(9) + 1.2, T0(10)); if (lblLow.visible) pop(lblLow, t, T0(9) + 1.2);

    // Gus: asleep on the hero-east beacon (S17), lands on the west tower at the end (S21)
    const gt = heroE.top;
    gus.visible = false; [bZzz, bCough, bNext].forEach(b => (b.visible = false));
    if (t >= T0(17) && t < T0(18)) {
      gus.visible = true; const tj = T0(17) + 2.0;
      if (t < tj) { gus.position.set(gt.x, gt.y + 0.2 + Math.sin(t * 2) * 0.04, gt.z); gus.rotation.set(0, -2.2, 0.12); gus.userData.flap(t, false); }
      else { const k = prog(t, tj, 1.6, ease.out); gus.position.set(gt.x - 4 * k, gt.y + 0.2 + 7 * k + Math.sin(k * 9) * 0.6, gt.z - 3 * k); gus.rotation.set(0, -2.2 + Math.sin(t * 7) * 0.3, 0); gus.userData.flap(t, true); }
      bZzz.position.set(gt.x + 0.4, gt.y + 2.2, gt.z); vis(bZzz, t, T0(17) + 0.3, tj); if (bZzz.visible) pop(bZzz, t, T0(17) + 0.3);
      bCough.position.copy(gus.position).add(V3(0.5, 1.8, 0)); vis(bCough, t, tj + 0.4, T0(18)); if (bCough.visible) pop(bCough, t, tj + 0.4);
    }
    const wt = heroW.top;
    if (t >= T0(21)) {
      gus.visible = true; const k = prog(t, T0(21), 1.1, ease.out);
      gus.position.set(wt.x + lerp(-14, 1.5, k), wt.y - 0.1 + lerp(12, 0, k), wt.z + lerp(-14, -3.0, k)); gus.rotation.set(0, -2.0, 0); gus.userData.flap(t, k < 0.98);
      bNext.position.set(gus.position.x + 0.4, gus.position.y + 2.3, gus.position.z); vis(bNext, t, T0(21) + 0.9, 1e9); if (bNext.visible) pop(bNext, t, T0(21) + 0.9);
    }
    // tourists on the hero walkway at the reveal
    tourists.forEach((o, n) => { o.p.visible = t >= T0(20); const x = -15 + (((o.x0 + 15 + o.v * t) % 30) + 30) % 30; o.p.position.set(x, TOPY + 0.15, o.z); });

    // HUD labels
    vis(lblDesert, t, 0.25, 1.9); if (lblDesert.visible) pop(lblDesert, t, 0.25);
    vis(lblPlains, t, 2.0, 3.6); if (lblPlains.visible) pop(lblPlains, t, 2.0);
    vis(lblMtn, t, 3.7, T0(1)); if (lblMtn.visible) pop(lblMtn, t, 3.7);
    vis(lblKm, t, tKm - 0.1, T0(19)); if (lblKm.visible) pop(lblKm, t, tKm - 0.1);
    vis(lblSpace, t, T0(19) + 0.2, T0(20)); if (lblSpace.visible) pop(lblSpace, t, T0(19) + 0.2);
    vis(lblMyth, t, T0(19) + 1.7, T0(20)); if (lblMyth.visible) pop(lblMyth, t, T0(19) + 1.7, 0.35);
    vis(title, t, T0(20) + 0.6, 1e9); if (title.visible) pop(title, t, T0(20) + 0.6);
    vis(sub, t, T0(20) + 1.1, 1e9); if (sub.visible) pop(sub, t, T0(20) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const tg = heroE.top, tw0 = heroW.top;
  // S0 hook: chase the line across desert and plains toward the mountains
  dir.add({ t0: 0, from: { pos: [HX0 - 20, 6, 16], look: [HX0 + 30, 2, 0] }, to: { pos: [HX1 - 50, 13, 22], look: [HX1 + 20, 14, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
  // S1 the naive straight wall rising across the range
    .add({ t0: T0(1), from: { pos: [-150, 110, -240], look: [20, 25, 0] }, to: { pos: [-60, 85, -200], look: [60, 30, 0] }, drift: 0.2 })
  // S2-S3 the wall ends at the desert, brick carts crawling
    .add({ t0: T0(2), from: { pos: [-456, 2.6, 2], look: [-484, 1.8, 15] }, to: { pos: [-514, 3.2, 4], look: [-524, 2, 16] }, ease: ease.linear, push: 0.05, drift: 0.5 })
  // S4 rammed earth formwork
    .add({ t0: T0(4), from: { pos: [RX + 16, 7, -15], look: [RX, 2, 0] }, to: { pos: [RX + 4, 8.5, -11], look: [RX - 2, 3, 0] }, drift: 0.3 })
  // S5 reeds sliding into the layers (side view)
    .add({ t0: T0(5), from: { pos: [RX - 22, 8, 15], look: [RX - 3, 3, 0] }, to: { pos: [RX - 6, 6.5, 12], look: [RX + 2, 3.5, 0] }, push: 0.05 })
  // S6 straight wall down in a valley, people peering over from the slope
    .add({ t0: T0(6), from: { pos: [VX - 52, 18, -9], look: [VX - 22, 24, 20] }, to: { pos: [VX + 18, 19, -9], look: [VX + 14, 26, 22] }, ease: ease.linear, push: 0, drift: 0.2 })
  // S7-S8 lift and bend onto the ridge (wide orbit)
    .add({ t0: T0(7), orbit: { center: [40, 20, 0], radius: 230, radius2: 180, height: 150, height2: 115, a0: Math.PI + 0.7, a1: Math.PI - 0.35, lookY: 20 }, push: 0 })
  // S9 heights vary: along the ridge over steep peaks
    .add({ t0: T0(9), from: { pos: [LX - 70, 84, -45], look: [LX - 5, 50, zc(LX)] }, to: { pos: [LX - 22, 72, -22], look: [LX + 18, 52, zc(LX)] }, drift: 0.5 })
  // S10 bricks course by course, soldiers ten abreast
    .add({ t0: T0(10), from: { pos: [-24, 39, -19], look: [-4, 35.5, -1] }, to: { pos: [-9, 44, -13], look: [2, 37.5, 0] }, push: 0.05 })
  // S11 the stamped brick
    .add({ t0: T0(11), from: { pos: [SB.x + 3.2, SB.y + 0.9, SB.z - 4.6], look: [SB.x, SB.y + 0.4, SB.z] }, to: { pos: [SB.x + 1.0, SB.y + 0.6, SB.z - 4.0], look: [SB.x + 0.8, SB.y + 0.3, SB.z] }, push: 0.05, drift: 0.25 })
  // S12 sticky rice cauldron -> mortar glows
    .add({ t0: T0(12), from: { pos: [CA.x - 6, PASS_Y + 4.5, CA.z - 7], look: [CA.x, PASS_Y + 2, CA.z] }, to: { pos: [CA.x + 9, PASS_Y + 5.5, CA.z - 4.5], look: [CA.x + 8, PASS_Y + 4.5, -3.3] }, push: 0.05 })
  // S13 rain + spouts
    .add({ t0: T0(13), from: { pos: [-10, PASS_Y + 3, -14], look: [-3, TOPY - 1.5, -3.8] }, to: { pos: [5, PASS_Y + 3.5, -13], look: [6, TOPY - 1.5, -3.8] }, push: 0.05 })
  // S14-S15 towers pop, sight lines link them
    .add({ t0: T0(14), from: { pos: [-60, 75, -95], look: [30, 45, 0] }, to: { pos: [110, 95, -95], look: [230, 60, 15] }, drift: 0.15 })
  // S16 smoke relay sweeping along the line
    .add({ t0: T0(16), from: { pos: [-250, 120, -150], look: [-120, 60, 0] }, to: { pos: [170, 130, -170], look: [320, 65, 10] }, push: 0, drift: 0.1 })
  // S17 Gus naps on the beacon
    .add({ t0: T0(17), from: { pos: [tg.x - 4, tg.y + 3.5, tg.z - 11], look: [tg.x, tg.y + 1.2, tg.z] }, to: { pos: [tg.x - 7, tg.y + 6, tg.z - 15], look: [tg.x - 3, tg.y + 5, tg.z - 2] }, push: 0.05, drift: 0.3 })
  // S18-S19 pull back and climb toward "space" through the clouds
    .add({ t0: T0(18), from: { pos: [tg.x - 10, tg.y + 12, -35], look: [tg.x + 40, 40, 0] }, to: { pos: [-260, 420, -480], look: [60, 20, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
  // S20-S21 golden reveal, ending on Gus atop the west tower
    .add({ t0: T0(20), from: { pos: [36, 41, -21], look: [0, 38, 0] }, to: { pos: [tw0.x + 10, tw0.y + 5, tw0.z - 17], look: [tw0.x + 1.5, tw0.y + 6.3, tw0.z - 3] }, push: 0, drift: 0.4 });

  // HUD labels pinned to screen spots, clear of the caption band (42-58 % of frame height)
  const hud = [[lblDesert, 0, 0.66, 0.085], [lblPlains, 0, 0.66, 0.085], [lblMtn, 0, 0.66, 0.085], [lblKm, 0, 0.66, 0.12], [lblSpace, 0, 0.7, 0.07], [lblMyth, 0, -0.55, 0.14], [title, 0, 0.74, 0.11], [sub, 0, 0.42, 0.055]];
  hud.forEach(([o, , , f]) => (o.userData.hudFrac = f));
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const [o, fx, fy] of hud) {
      if (!o.visible) continue;
      const d = 20, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, k = o.scale.x / bs.x, want = o.userData.hudFrac * 2 * half;
      o.scale.set(bs.x / bs.y * want * k, want * k, 1);
    }
    return i;
  };
  dir.punch([T0(2), T0(7), T0(9), tTen, T0(11) + 2.3, T0(14), T0(17) + 2.0, tKm, T0(19) + 1.7, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.25, 2.0, 3.7, T0(2) + 0.15, T0(4) + 0.4, T0(5) + 0.6, T0(9) + 1.2, tTen, T0(11) + 0.3, T0(12) + 0.3, tKm, T0(19) + 0.2, T0(20) + 0.6, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T1(8) - 0.4, type: 'thud' }, { t: T0(10) + 2.6, type: 'thud' }, { t: T0(11) + 1.6, type: 'thud' }, { t: T0(12) + 2.2, type: 'ding' }, { t: T0(17) + 2.0, type: 'thud' }, { t: T0(19) + 1.7, type: 'ding' });

  [hookLine, iUnits, iReeds, iRain, iJets].forEach(m => (m.frustumCulled = false));
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  [lblDesert, lblPlains, lblMtn, lblKm, lblSpace, lblMyth, title, sub, lbl10, lblStamp, lblRice, lblRam, lblReed, lblLow, lblEnd, bWho, bTired, bSee, bZzz, bCough, bNext].forEach(o => (o.visible = false));
  console.error(`LX ${LX.toFixed(0)} y ${G(LX, zc(LX)).toFixed(0)}; great-wall: ${NS} wall segments, ${towers.length} towers, ${units.length} hero units`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

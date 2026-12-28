// Stoos funicular — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// The line runs up the +x axis along a spur. Its gradient changes: flat at both stations, 110% (47.7°) in the
// middle. Track geometry comes from a sampled profile; P(s, along, up, z) gives a world point at arc length s.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, prism } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0) => (WD.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = a => new THREE.Vector3(...a);

  // ---------------- track profile ----------------
  const GMAX = 1.1, THM = Math.atan(GMAX);
  const grad = x => x < 6 ? 0 : x < 30 ? 0.25 * sm(6, 30, x) : x < 72 ? 0.25 + 0.85 * sm(30, 72, x) : x < 178 ? GMAX
    : x < 222 ? GMAX - 0.75 * sm(178, 222, x) : x < 248 ? 0.35 - 0.35 * sm(222, 248, x) : 0;
  const DX = 0.1, X0 = -16, XS = [], YS = [], SS = [];
  { let x = X0, y = 0, s = 0; while (x <= 300) { XS.push(x); YS.push(y); SS.push(s); const g = grad(x + DX / 2); y += g * DX; s += DX * Math.hypot(1, g); x += DX; } }
  const YTOP = YS[YS.length - 1];
  const Y = x => { if (x <= X0) return 0; const i = Math.min(XS.length - 2, Math.floor((x - X0) / DX)); const k = (x - XS[i]) / DX; return lerp(YS[i], YS[i + 1], clamp(k)); };
  const xOfS = s => { let a = 0, b = SS.length - 1; if (s <= 0) return X0 + s; if (s >= SS[b]) return XS[b]; while (b - a > 1) { const m = (a + b) >> 1; if (SS[m] < s) a = m; else b = m; } return lerp(XS[a], XS[b], (s - SS[a]) / (SS[b] - SS[a])); };
  const sOfX = x => { const i = clamp(Math.round((x - X0) / DX), 0, SS.length - 1); return SS[i]; };
  const thAt = x => Math.atan(grad(x));
  const P = (s, al = 0, up = 0, z = 0) => { const x = xOfS(s), y = Y(x), th = thAt(x), c = Math.cos(th), si = Math.sin(th); return [x + al * c - up * si, y + al * si + up * c, z]; };
  const LT = sOfX(264);                       // track end
  const S_BOT = 8, S_TOP = sOfX(256.5);       // car centre at the stations
  const SUM = S_BOT + S_TOP, sB = sA => SUM - sA;
  const LOOP = [SUM / 2 - 19, SUM / 2 + 19], loopW = s => sm(LOOP[0], LOOP[0] + 7, s) * (1 - sm(LOOP[1] - 7, LOOP[1], s));
  const TUN = [[90, 102], [168, 184], [205, 222]], GUL = [146, 160], RIV = [6, 30];

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(x * 0.051 - z * 0.11) * 0.7 + Math.sin(x * 0.23 + z * 0.19) * 0.3;
  const peaks = [[480, -70, 150, 70], [540, 110, 190, 85], [430, 210, 95, 60], [420, -220, 120, 70], [600, -10, 120, 90], [-260, 230, 70, 80], [-250, -240, 80, 80]];
  function Hf(x, z) {
    const az = Math.abs(z), base = x < X0 ? 0 : Y(Math.min(x, 300));
    let fall = Math.max(0, az - 6.5) * 0.62 * (1 - sm(238, 280, x));
    let y = base - 0.5 - fall + nz(x, z) * Math.min(1, Math.max(0, az - 6) / 8) * (x > 40 ? 3.2 : 0.4);
    y = Math.max(y, nz(x, z) * 0.2 * Math.min(1, Math.max(0, az - 10) / 10));
    if (x < X0 - 4) y = Math.abs(z) < 300 ? Math.max(0, y) : y;
    // river channel across the valley
    const ch = 1 - sm(5, 8.5, Math.abs(x - 18));
    y = lerp(y, -3.6, ch);
    // gully across the spur (second bridge)
    const gc = (GUL[0] + GUL[1]) / 2, gb = 1 - sm(4, 9, Math.abs(x - gc));
    y -= 15 * gb * (1 - sm(40, 90, az));
    // tunnel humps (rock spurs over the line)
    for (const [a, b] of TUN) { const hb = sm(a - 1.5, a + 1.5, x) * (1 - sm(b - 1.5, b + 1.5, x)); if (hb > 0 && az < 24) y = Math.max(y, Y(x) + (7.5 - Math.max(0, az - 3) * 0.32) * hb); }
    for (const [px, pz, h, r] of peaks) y += h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * r * r));
    return y;
  }
  const col = { grass: new THREE.Color(0x8cc16b), grass2: new THREE.Color(0x7bb35e), rock: new THREE.Color(0x8f8a84), rock2: new THREE.Color(0xa29c94), bank: new THREE.Color(0xb3a58f), meadow: new THREE.Color(0x9fcf7c) };
  terrain(scene, [-280, -330, 680, 330], 4, Hf, (c, y, sl, x, z) => {
    if (y < -1.5) c.copy(col.bank);
    else if (sl > 1.45) c.copy(col.rock);
    else if (sl > 1.0) c.copy(col.rock2);
    else if (x > 262 && y > 170) c.copy(col.meadow);
    else c.copy((Math.floor(x / 23) + Math.floor(z / 17)) % 2 ? col.grass : col.grass2);
  });
  kit.water(scene, [17, 660], [18, -2.3, 0]);
  const ripples = []; for (let i = 0; i < 40; i++) { const m = kit.box(scene, [0.25, 0.04, 1.6 + (i % 3)], 0xe8f4fa, [12 + (i * 7.3) % 12, -2.26, 0], { center: true }); ripples.push({ m, z0: -300 + i * 15.3, v: 3 + (i % 4) }); }

  // ---------------- track ----------------
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const bedM = kit.mat(0xb9b2a6), sleeperM = kit.mat(0x6b6560), railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), cableM = kit.mat(0x3a3d42);
  function tube(parent, pts, r, m) { const cv = new THREE.CatmullRomCurve3(pts.map(V3)); const t = new THREE.Mesh(new THREE.TubeGeometry(cv, Math.max(4, pts.length * 2), r, 5, false), m); t.castShadow = true; parent.add(t); return t; }
  function buildTrack(parent, s0, s1) {
    const bed = [], sl = [];
    for (let s = s0; s < s1; s += 0.8) {
      const x = xOfS(s + 0.4), th = thAt(x), w = loopW(s + 0.4);
      const p = P(s + 0.4, 0, -0.45, 0); bed.push({ p, s: [0.95, 0.7, 3.4 + 4.4 * w], rz: th });
      for (const br of (w > 0.02 ? [-1, 1] : [0])) { const q = P(s + 0.4, 0, 0.08, br * 2.2 * w); sl.push({ p: q, s: [0.28, 0.14, 2.3], rz: th }); }
    }
    inst(parent, bedM, bed, boxG); inst(parent, sleeperM, sl, boxG);
    for (const br of [-1, 1]) for (const rz of [-0.72, 0.72]) {
      const pts = [];
      for (let s = s0; s <= s1 + 0.01; s += 1.5) { if (br > 0 && !(s > LOOP[0] - 2 && s < LOOP[1] + 2)) continue; pts.push(P(Math.min(s, s1), 0, 0.22, br * 2.2 * loopW(s) + rz)); }
      if (pts.length > 1) tube(parent, pts, 0.07, railM);
    }
    const cp = []; for (let s = s0; s <= s1 + 0.01; s += 2) cp.push(P(Math.min(s, s1), 0, 0.28, -2.2 * loopW(s))); if (cp.length > 1) tube(parent, cp, 0.05, cableM);
  }
  const SB1 = [sOfX(RIV[0]), sOfX(RIV[1])], SB2 = [sOfX(GUL[0] - 2), sOfX(GUL[1] + 2)];
  const trackMain = new THREE.Group(), trackB1 = new THREE.Group(), trackB2 = new THREE.Group(); scene.add(trackMain, trackB1, trackB2);
  buildTrack(trackMain, 0, SB1[0]); buildTrack(trackB1, SB1[0], SB1[1]); buildTrack(trackMain, SB1[1], SB2[0]); buildTrack(trackB2, SB2[0], SB2[1]); buildTrack(trackMain, SB2[1], LT);
  // bridges: deck slab + piers
  const concM = kit.mat(0xd2ccc2);
  function bridge(sa, sb, piers) {
    const g = new THREE.Group(); scene.add(g); const deck = []; const pl = [];
    for (let s = sa; s < sb; s += 0.8) deck.push({ p: P(s + 0.4, 0, -1.2, 0), s: [0.95, 0.9, 4.4], rz: thAt(xOfS(s + 0.4)) });
    inst(g, concM, deck, boxG);
    for (const x of piers) { const top = Y(x) - 1.5, bot = Hf(x, 0) - 1; const m = kit.box(g, [1.6, top - bot, 2.6], 0, [x, bot, 0], { material: concM }); m.geometry = m.geometry.clone(); m.geometry.translate(0, -(top - bot) / 2, 0); m.position.y = bot; pl.push({ m, h: top - bot }); }
    for (const zz of [-2.1, 2.1]) { const pts = []; for (let s = sa; s <= sb; s += 2) pts.push(P(s, 0, 1.0, zz)); tube(g, pts, 0.06, kit.mat(0x5a5f66)); }
    return { g, pl };
  }
  const br1 = bridge(SB1[0], SB1[1], [12, 18, 24]), br2 = bridge(SB2[0], SB2[1], [148.5, 153, 157.5]);
  // tunnel portals with dark mouths
  const darkM = kit.mat(0x14161a);
  const portals = [];
  TUN.forEach(([a, b]) => {
    for (const [x, dirn] of [[a - 1.6, 1], [b + 1.6, -1]]) {
      const s = sOfX(x), g = new THREE.Group(); g.position.set(...P(s)); g.rotation.z = thAt(x); scene.add(g);
      const inner = new THREE.Group(); g.add(inner);
      for (const zz of [-2.7, 2.7]) kit.box(inner, [1.1, 5.6, 0.9], 0, [0, -0.6, zz], { material: concM });
      kit.box(inner, [1.1, 1.0, 6.3], 0, [0, 4.6, 0], { material: concM });
      kit.box(inner, [3.2, 5.0, 4.6], 0, [dirn * 1.9, -0.6, 0], { material: darkM });
      portals.push(inner);
    }
  });

  // ---------------- stations ----------------
  const PLAT = YTOP + 1.9;
  const roofM = kit.mat(0x8a4a3a), wallM = kit.mat(0xe9dcc3), glassM = kit.mat(0x2d3a46, { roughness: 0.3 });
  // valley station (x -18..0)
  kit.box(scene, [20, 0.9, 5.2], 0xd9d4cb, [-8, 0, 4.6]);
  kit.box(scene, [22, 7.5, 3], 0, [-8, 0, -4.6], { material: wallM });
  kit.box(scene, [22.4, 1.2, 3.1], 0, [-8, 4.5, -4.6], { material: glassM });
  kit.box(scene, [23, 0.5, 15], 0, [-8, 7.5, 0], { material: roofM });
  // top station (x 248..266)
  const tg = new THREE.Group(); scene.add(tg);
  kit.box(tg, [17, PLAT - YTOP + 0.5, 6.6], 0xd9d4cb, [257, YTOP - 0.5, 5.1]);
  kit.box(tg, [20, 8, 3], 0, [257, YTOP, -4.6], { material: wallM });
  kit.box(tg, [20.4, 1.4, 3.1], 0, [257, YTOP + 5, -4.6], { material: glassM });
  kit.box(tg, [21, 0.5, 17], 0, [257, YTOP + 8.6, 0.8], { material: roofM });
  for (const x of [248.5, 265.5]) kit.box(tg, [0.4, 8.6 - (PLAT - YTOP), 0.4], 0x6f757c, [x, PLAT, 8.2]);
  // railing on the platform edge (Gus's perch at the end)
  const RAILY = PLAT + 1.1, RAILZ = 8.0;
  kit.box(tg, [17, 0.12, 0.12], 0x4a4e55, [257, RAILY - 0.06, RAILZ]);
  for (let x = 249; x <= 265; x += 2) kit.box(tg, [0.08, 1.1, 0.08], 0x4a4e55, [x, PLAT, RAILZ]);
  kit.box(scene, [3, 0.3, 2], 0xe8402f, [264.8, YTOP, 0]);         // buffer stop

  // ---------------- cars ----------------
  const shellM = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6, side: THREE.DoubleSide });
  const redM = kit.mat(0xd8362b), darkMetal = kit.mat(0x2b2d31), chassisM = kit.mat(0x3b3e44), floorM = kit.mat(0xcdbf9f), capM = kit.mat(0xe7e1d4), winM = kit.mat(0x29384a, { roughness: 0.25 });
  const shellG = new THREE.CylinderGeometry(1.5, 1.5, 3.0, 24, 1, true); shellG.rotateX(Math.PI / 2);
  const bandG = new THREE.CylinderGeometry(1.54, 1.54, 0.22, 24, 1, true); bandG.rotateX(Math.PI / 2);
  const wheelG = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 12); wheelG.rotateX(Math.PI / 2);
  function chassis(g) {
    kit.box(g, [13.6, 0.45, 2.2], 0, [0, 0.62, 0], { material: chassisM });
    const wheels = [];
    for (const x of [-5.4, -4.2, 4.2, 5.4]) for (const z of [-0.72, 0.72]) {
      const w = new THREE.Group(); w.position.set(x, 0.45, z); g.add(w);
      const m = new THREE.Mesh(wheelG, darkMetal); m.castShadow = true; w.add(m);
      w.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.24), redM)); wheels.push(w);
    }
    kit.box(g, [0.5, 0.5, 1.6], 0xf2b632, [6.95, 0.55, 0]); kit.box(g, [0.5, 0.5, 1.6], 0xf2b632, [-6.95, 0.55, 0]);
    return wheels;
  }
  const BX = [-5.1, -1.7, 1.7, 5.1], BY = 2.65;
  function barrelCar() {
    const g = new THREE.Group(); scene.add(g);
    const wheels = chassis(g), barrels = [], ppl = [], wins = [], near = [];
    BX.forEach((bx, i) => {
      for (const zz of [-1.74, 1.74]) { const pl = kit.box(g, [0.3, BY - 0.8, 0.12], 0x6f757c, [bx, 0.8, zz]); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 10), darkMetal); hub.rotation.x = Math.PI / 2; hub.position.set(bx, BY, zz * 1.03); g.add(hub); if (zz > 0) near.push(pl, hub); }
      const b = new THREE.Group(); b.position.set(bx, BY, 0); g.add(b); barrels.push(b);
      const sh = new THREE.Mesh(shellG, shellM); sh.castShadow = true; sh.receiveShadow = true; b.add(sh);
      for (const zz of [-1.38, 1.38]) { const bd = new THREE.Mesh(bandG, redM); bd.position.z = zz; bd.castShadow = true; b.add(bd); }
      for (const a of [25, 62, 98, 135, 170]) { const r = a * Math.PI / 180, w = kit.box(b, [0.95, 0.06, 2.3], 0, [Math.cos(r) * 1.52, Math.sin(r) * 1.52, 0], { material: winM, center: true }); w.rotation.z = r - Math.PI / 2; }
      const roofLamp = kit.box(b, [0.5, 0.2, 0.5], 0xf2b632, [0, 1.58, 0], { center: true });
      const cap = new THREE.Mesh(new THREE.CircleGeometry(1.48, 24), capM); cap.position.z = -1.49; b.add(cap);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.55, 24), redM); ring.position.z = 1.5; b.add(ring);
      kit.box(b, [2.75, 0.14, 2.95], 0, [0, -0.86, 0], { material: floorM, center: true });
      kit.box(b, [2.4, 0.08, 0.08], 0x6f757c, [0, 0.95, 0.6], { center: true });          // grab rail
      const pp = [];
      for (const [px, pz] of [[-0.75, -0.6], [0.1, -0.2], [0.85, -0.7], [-0.3, 0.45]]) pp.push(kit.person(b, [px, -0.79, pz], 0.78));
      ppl.push(pp);
    });
    return { g, wheels, barrels, ppl, near };
  }
  function placeCar(c, s, br, extra = 0) {
    const x = xOfS(s), th = thAt(x); c.g.position.set(x, Y(x), br * 2.2 * loopW(s)); c.g.rotation.z = th;
    c.barrels.forEach(b => (b.rotation.z = -th + extra));
    c.wheels.forEach(w => (w.rotation.z = -s / 0.42));
  }
  const carA = barrelCar(), carB = barrelCar();
  // naive stepped car: compartments fixed at the 47.7° design angle
  const CO = Math.cos(THM), SI = Math.sin(THM), bodyM = kit.mat(0x3f78c0), benchM = kit.mat(0x8a5a3c), wedgeM = kit.mat(0x3b3e44);
  function stepCar() {
    const g = new THREE.Group(); scene.add(g);
    const wheels = chassis(g), comps = [], ppl = [];
    const wx = 3.4 * CO, h2 = (wx / 2) * GMAX, hc = 2.4;
    BX.forEach(bx => {
      const cg = new THREE.Group(); cg.position.set(bx, 0.85, 0); cg.rotation.z = -THM; g.add(cg); comps.push(cg);
      prism(cg, [[-wx / 2, -h2], [wx / 2, h2], [-wx / 2, h2]], 2.9, wedgeM);
      kit.box(cg, [wx, 0.12, 2.9], 0, [0, h2, 0], { material: floorM });
      kit.box(cg, [wx, hc, 0.12], 0, [0, h2, -1.44], { material: bodyM });
      for (const x of [-wx / 2 + 0.06, wx / 2 - 0.06]) kit.box(cg, [0.12, hc, 2.9], 0, [x, h2, 0], { material: bodyM });
      kit.box(cg, [wx + 0.16, 0.16, 3.1], 0xf1ece0, [0, h2 + hc, 0]);
      kit.box(cg, [wx, 0.6, 0.12], 0, [0, h2, 1.44], { material: bodyM });
      kit.box(cg, [wx - 0.4, 0.45, 0.6], 0, [0, h2 + 0.06, -1.05], { material: benchM });
      for (const x of [-0.45, 0.45]) ppl.push(kit.person(cg, [x, h2 + 0.12, -0.4], 0.7));
    });
    return { g, wheels, comps, ppl };
  }
  const stepC = stepCar();
  function flatCar() {
    const g = new THREE.Group(); scene.add(g);
    const wheels = chassis(g);
    kit.box(g, [13, 0.14, 2.9], 0, [0, 0.85, 0], { material: floorM });
    kit.box(g, [13, 2.6, 0.12], 0, [0, 0.85, -1.44], { material: bodyM });
    for (const x of [-6.45, 6.45]) kit.box(g, [0.12, 2.6, 2.9], 0, [x, 0.85, 0], { material: bodyM });
    kit.box(g, [13.2, 0.16, 3.1], 0xf1ece0, [0, 3.45, 0]);
    kit.box(g, [13, 0.55, 0.12], 0, [0, 0.85, 1.44], { material: bodyM });
    const ppl = []; for (let i = 0; i < 10; i++) { const p = kit.person(g, [0, 0.99, 0], 0.8); p.userData.x0 = -5.2 + i * 1.15; p.userData.z0 = (i % 2 ? -0.55 : 0.35); ppl.push(p); }
    return { g, wheels, ppl };
  }
  const flatC = flatCar();
  const placeRigid = (c, s) => { const x = xOfS(s), th = thAt(x); c.g.position.set(x, Y(x), 0); c.g.rotation.z = th; c.wheels.forEach(w => (w.rotation.z = -s / 0.42)); };

  // old 1933 line on a different route (z = -70), shown in S14
  const OLDZ = 70, oldG = new THREE.Group(); scene.add(oldG);
  const oldPts = []; for (let x = -24; x <= 262; x += 2) oldPts.push([x, Hf(x, OLDZ) + 0.35, OLDZ]);
  const oldLen = []; { let L = 0; oldPts.forEach((p, i) => { if (i) L += Math.hypot(p[0] - oldPts[i - 1][0], p[1] - oldPts[i - 1][1]); oldLen.push(L); }); }
  const oldAt = s => { let i = 1; while (i < oldLen.length - 1 && oldLen[i] < s) i++; const k = clamp((s - oldLen[i - 1]) / (oldLen[i] - oldLen[i - 1])); const a = oldPts[i - 1], b = oldPts[i]; return { p: [lerp(a[0], b[0], k), lerp(a[1], b[1], k), OLDZ], th: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  { const sl = []; for (let s = 0; s < oldLen[oldLen.length - 1]; s += 1.2) { const o = oldAt(s); sl.push({ p: o.p, s: [0.3, 0.14, 2.2], rz: o.th }); } inst(oldG, sleeperM, sl, boxG);
    for (const rz of [-0.6, 0.6]) tube(oldG, oldPts.map(p => [p[0], p[1] + 0.12, p[2] + rz]), 0.06, railM); }
  let oldS0 = 0; while (oldS0 < oldLen[oldLen.length - 1] && oldAt(oldS0).p[0] < 95) oldS0 += 2;
  const oldCar = new THREE.Group(); oldG.add(oldCar);
  kit.box(oldCar, [6, 2.6, 2.4], 0x7a4a2c, [0, 0.4, 0]); kit.box(oldCar, [6.05, 0.8, 2.45], 0, [0, 1.6, 0], { material: glassM }); kit.box(oldCar, [6.4, 0.2, 2.7], 0xf1ece0, [0, 3.0, 0]);
  oldG.visible = false;

  // ---------------- context ----------------
  const chalet = (x, z, w, d, h, c = 0xe9dcc3, ry = 0, dark = false) => {
    const g = new THREE.Group(); g.position.set(x, Hf(x, z), z); g.rotation.y = ry; scene.add(g);
    kit.box(g, [w, h + 1, d], c, [0, -1, 0]);
    kit.box(g, [w + 0.1, h * 0.18, d + 0.1], 0x2d3a46, [0, h * 0.45, 0], { roughness: 0.3 });
    if (dark) kit.box(g, [w + 0.12, h * 0.5, d + 0.12], 0x8a5a3c, [0, h * 0.5, 0]);
    const r = prism(g, [[-d / 2 - 0.8, 0], [d / 2 + 0.8, 0], [0, d * 0.45]], w + 1.2, roofM); r.rotation.y = Math.PI / 2; r.position.y = h;
    return g;
  };
  const rv = rng(9), houses = [];
  for (let n = 0; n < 140 && houses.length < 60; n++) {            // Schwyz valley town
    const x = -150 + rv() * 125, z = -150 + rv() * 300;
    if (x > -40 && Math.abs(z) < 26) continue; if (Math.abs(x + 30) < 6) continue;
    if (houses.some(h => Math.hypot(h[0] - x, h[1] - z) < 13)) continue;
    houses.push([x, z]); chalet(x, z, 7 + rv() * 6, 6 + rv() * 4, 4 + rv() * 5, [0xe9dcc3, 0xf4efe6, 0xd8c3a0, 0xe8d6cf][n % 4], rv() * 0.5);
  }
  kit.box(scene, [7, 0.12, 640], 0x55585c, [-30, 0.02, 0]);       // valley road
  const cars = [];
  for (let n = 0; n < 10; n++) { const dz = n % 2 ? 1 : -1; const c = kit.car(scene, [-30 + dz * 1.6, 0.05, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff][n % 5], dz > 0 ? -Math.PI / 2 : Math.PI / 2); cars.push({ c, z0: n * 61, v: 9 + (n % 3) * 2, dz }); }
  const valleyCrowd = kit.crowd(scene, 16, [-17, 3, -1, 6.2], 1.9, 5);
  const streetCrowd = kit.crowd(scene, 18, [-36, -60, -34, 60], 0, 8);
  // Stoos village on the plateau: chalets, paths, strollers, no cars
  const vil = [];
  for (let n = 0; n < 220 && vil.length < 34; n++) {
    const x = 272 + rv() * 120, z = -90 + rv() * 180;
    if (x < 290 && Math.abs(z) < 22) continue; if (Math.abs(z - 14) < 4) continue;
    if (vil.some(h => Math.hypot(h[0] - x, h[1] - z) < 13)) continue;
    vil.push([x, z]); chalet(x, z, 7 + rv() * 5, 6 + rv() * 3, 4 + rv() * 4, [0xf4efe6, 0xe9dcc3, 0xd8c3a0][n % 3], rv() * 0.6, n % 2 === 0);
  }
  kit.box(scene, [130, 0.1, 3.4], 0xd9cdb5, [330, YTOP - 0.45, 14]);   // village footpath
  const topCrowd = []; for (let i = 0; i < 26; i++) topCrowd.push(kit.person(scene, [270 + i * 4.6, YTOP - 0.4, 12.5 + (i % 2) * 2.6]));
  const platCrowd = kit.crowd(scene, 7, [250, 5.5, 263, 7.4], PLAT, 14);

  // trees + rocks
  const tr = rng(21), trees = [], trunks = [], rocks = [];
  for (let n = 0; n < 4000 && trees.length < 900; n++) {
    const x = -160 + tr() * 600, z = -260 + tr() * 520;
    const az = Math.abs(z);
    if (az < 7 && x > -22 && x < 270) continue;
    if (x > -45 && x < 4 && az < 26) continue;
    if (Math.abs(x - 18) < 9) continue;
    if (Math.abs(z - OLDZ) < 4) continue;
    if (x < -25 && houses.some(h => Math.hypot(h[0] - x, h[1] - z) < 7)) continue;
    if (x > 255 && x < 315 && z > -30 && z < 55) continue;
    if (x > 262 && (vil.some(h => Math.hypot(h[0] - x, h[1] - z) < 8) || Math.abs(z - 14) < 4 || (x < 300 && az < 24))) continue;
    if (Math.abs(x + 30) < 5) continue;
    const y = Hf(x, z); if (y > 330) continue;
    const s = 0.8 + tr() * 0.9;
    trees.push({ p: [x, y + 2.9 * s, z], s: [s, s, s], r: tr() * 3 }); trunks.push({ p: [x, y + 0.5 * s, z], s: [s, s, s] });
  }
  inst(scene, kit.mat(0x3f7a44), trees, new THREE.ConeGeometry(1.6, 4.8, 6));
  inst(scene, kit.mat(0x8a6a4a), trunks, new THREE.CylinderGeometry(0.25, 0.3, 1.2, 5));
  for (let n = 0; n < 700; n++) {
    const x = 30 + tr() * 220, z = (tr() < 0.5 ? -1 : 1) * (5 + tr() * 40), sc = 0.4 + tr() * tr() * 2.2;
    rocks.push({ p: [x, Hf(x, z) + sc * 0.3, z], s: [sc * 1.3, sc, sc], r: tr() * 3, rx: tr() });
  }
  // hook corridor: dense rocks and shrubs close to the line so the low chase has detail whipping past
  const shrubs = [];
  for (let n = 0; n < 520; n++) {
    const sx = 30 + tr() * 100, side = tr() < 0.75 ? 1 : -1, z = side * (4.6 + tr() * 6), q = P(sx, 0, 0, 0);
    if (tr() < 0.55) { const sc = 0.25 + tr() * 0.7; rocks.push({ p: [q[0], Hf(q[0], z) + sc * 0.3, z], s: [sc * 1.3, sc, sc], r: tr() * 3, rx: tr() }); }
    else { const sc = 0.35 + tr() * 0.45; shrubs.push({ p: [q[0], Hf(q[0], z) + 1.4 * sc, z], s: [sc, sc, sc], r: tr() * 3 }); }
  }
  inst(scene, kit.mat(0x2f6b3a), shrubs, new THREE.ConeGeometry(1.4, 3.6, 6));
  inst(scene, kit.mat(0x9a948c), rocks, new THREE.IcosahedronGeometry(1, 0));

  // wheelchair + pram for S7
  const wch = new THREE.Group(); scene.add(wch);
  { const seat = kit.person(wch, [0, 0.25, 0], 0.62); seat.rotation.z = 0; kit.box(wch, [0.7, 0.1, 0.7], 0x2b2d31, [0, 0.5, 0]);
    for (const x of [-0.45, 0.45]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 16), darkMetal); w.position.set(x, 0.38, 0); w.rotation.y = Math.PI / 2; wch.add(w); } }
  const pram = new THREE.Group(); scene.add(pram);
  { kit.box(pram, [0.6, 0.45, 0.9], 0x4f8fd6, [0, 0.35, 0]); const hood = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x2f5d8a)); hood.position.set(0, 0.8, -0.25); pram.add(hood);
    for (const x of [-0.28, 0.28]) for (const z of [-0.32, 0.32]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), darkMetal); w.rotation.z = Math.PI / 2; w.position.set(x, 0.13, z); pram.add(w); }
    kit.person(pram, [0, 0, 0.95], 0.85); }
  wch.visible = pram.visible = false;

  // Gus + spirit level
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const lvl = new THREE.Group(); scene.add(lvl); lvl.visible = false;
  kit.box(lvl, [0.9, 0.16, 0.18], 0xf2b632, [0, 0, 0]);
  const vial = kit.box(lvl, [0.34, 0.08, 0.2], 0x9be07a, [0, 0.05, 0]);
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 })); bub.position.set(0, 0.11, 0.1); lvl.add(bub);

  // ---------------- overlays ----------------
  const HUD = [];
  const hud = (text, sx, sy, frac, t0, t1, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.name = text; s.visible = false; HUD.push({ s, sx, sy, frac, t0, t1 }); return s; };
  const w = (re, i, dflt) => at(re, T0(i)) ?? T0(i) + dflt;
  const t48 = w(/^48/, 2, 3.0), tFlat = w(/^flat/, 2, 1.6), tFour = w(/^four/, 5, 2.0), t34 = w(/^34/, 8, 1.2), t136 = w(/^136/, 8, 3.0);
  const tTun = w(/^three/, 10, 0.8), tBri = w(/^two/, 10, 2.4), t90 = w(/^90/, 11, 2.6), t10 = w(/^10$/, 12, 1.6), t744 = w(/^744/, 12, 4.0);
  const t2017 = w(/^2017/, 14, 0.8), t1933 = w(/^1933/, 14, 3.0), tCF = w(/^car/, 15, 2.6), t1300 = w(/^1$|^1,?300/, 15, 3.6);
  hud('110%', 0, 0.8, 0.15, 0.35, T0(1));
  hud('0%', 0, 0.85, 0.12, tFlat, t48 - 0.1);
  hud('≈ 48°', 0, 0.85, 0.12, t48, T0(3));
  hud('4 BARRELS', 0, 0.8, 0.1, tFour, T0(6));
  hud('FLOORS STAY LEVEL', 0, 0.8, 0.08, T0(6) + 1.6, T0(7));
  hud('LEVEL BOARDING', 0, 0.8, 0.09, T0(7) + 0.5, T0(8));
  hud('34 PER BARREL', 0, 1.12, 0.085, t34, T0(9));
  hud('136 PER CAR', 0, 0.8, 0.085, t136, T0(9));
  hud('3 TUNNELS', 0, 1.12, 0.09, tTun, T0(11));
  hud('2 BRIDGES', 0, 0.8, 0.09, tBri, T0(11));
  hud('90 m', 0, 0.8, 0.13, t90, T0(12));
  hud('10 m/s', 0, 1.12, 0.1, t10, T0(13));
  hud('744 m CLIMB', 0, 0.8, 0.09, t744, T0(13));
  hud('2017', 0, 1.12, 0.11, t2017, T0(15));
  hud('1933 LINE', 0, 0.8, 0.09, t1933, T0(15));
  hud('CAR-FREE', 0, 1.12, 0.1, tCF, T0(16));
  hud('1,300 m', 0, 0.8, 0.1, t1300, T0(16));
  hud('STOOS FUNICULAR', 0, 1.05, 0.085, T0(16) + 0.5, END + 1);
  hud('Schwyz · Switzerland · 2017', 0, 0.74, 0.05, T0(16) + 1.0, END + 1);
  const warn = kit.label(scene, '!', [0, 0, 0], 1.6, { color: '#ff4a2e', stroke: '#ffffff' }); warn.name = 'warn'; warn.visible = false;
  const oof = kit.bubble(scene, 'Oof!', [0, 0, 0], 1.6); oof.name = 'oof'; oof.visible = false;
  const hmph = kit.bubble(scene, 'Hmph.', [0, 0, 0], 0.62); hmph.name = 'hmph'; hmph.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9); nextB.name = 'next'; nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);

  // car A arc length by sentence
  const TG = T0(13);
  const sH = t => lerp(40, 114, clamp(t / T0(1)));
  const sA = t => {
    if (t < T0(1)) return sH(t);
    if (inS(t, 5)) return 112;
    if (inS(t, 6)) return lerp(24, 104, prog(t, T0(6) + 0.2, D(6) + 0.2, ease.inOut));
    if (inS(t, 7, 8)) return S_TOP;
    if (inS(t, 11)) return lerp(S_BOT, 54, prog(t, T0(11), D(11) + 0.4, ease.inOut));
    if (inS(t, 12)) return lerp(146, 206, prog(t, T0(12), D(12) + 0.3, ease.linear));
    if (inS(t, 13)) return 200;
    if (inS(t, 14)) return lerp(100, 160, prog(t, T0(14), D(14), ease.linear));
    if (inS(t, 15)) return lerp(S_TOP - 40, S_TOP, prog(t, T0(15), D(15) * 0.85, ease.out));
    if (inS(t, 16)) return lerp(268, 290, prog(t, T0(16), D(16) + 0.4, ease.linear));
    return S_TOP;
  };
  const sStep = t => inS(t, 1) ? lerp(96, 118, prog(t, T0(1), D(1) + 0.2, ease.linear)) : inS(t, 3) ? lerp(17, S_BOT, prog(t, T0(3), 2.0, ease.out)) : inS(t, 4) ? lerp(100, 114, prog(t, T0(4), D(4) + 0.2, ease.linear)) : 0;

  // Gus gag: hop down the four barrels of car A (paused at s = 200)
  const GS = 200;
  const floorPt = i => { const c = P(GS, BX[i], BY, -2.2 * loopW(GS)); return new THREE.Vector3(c[0] - 0.35, c[1] - 0.79, c[2] + 1.15); };
  const HOPS = [TG + 0.2, TG + 1.35, TG + 2.3, TG + 3.15];   // landing on barrel 3, 2, 1, 0
  const gusGag = t => {
    const u = t - TG;
    let p, flap = false, idx = 3;
    if (u < 0.75) { const k = prog(t, TG, 0.75, ease.out); p = floorPt(3).add(new THREE.Vector3(5, 3.5, 4).multiplyScalar(1 - k)); flap = true; }
    else {
      p = floorPt(3);
      for (let j = 1; j < 4; j++) {
        const h0 = HOPS[j] - 0.45;
        if (t >= h0) { const k = prog(t, h0, 0.45, ease.inOut); p = floorPt(4 - j).lerp(floorPt(3 - j), k); p.y += Math.sin(k * Math.PI) * 1.1; flap = k < 1; idx = k < 0.5 ? 4 - j : 3 - j; }
      }
    }
    return { p, flap, idx };
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    ripples.forEach(r => { r.m.position.z = -300 + (((r.z0 + r.v * t) % 600) + 600) % 600; });
    cars.forEach(o => { o.c.position.z = o.dz * (-320 + (((o.z0 + o.v * t) % 640) + 640) % 640); });
    valleyCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -17 + (((x0 + 17) + t * (1 + (n % 3) * 0.4) * (n % 2 ? 1 : -1)) % 16 + 16) % 16; });
    streetCrowd.forEach((p, n) => { const z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z); p.position.z = -60 + (((z0 + 60) + t * (1.2 + (n % 3) * 0.3) * (n % 2 ? 1 : -1)) % 120 + 120) % 120; });
    topCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 268 + (((x0 - 268) + t * (1.0 + (n % 3) * 0.35) * (n % 2 ? 1 : -1)) % 122 + 122) % 122; p.position.y = YTOP - 0.4 + Math.abs(Math.sin(t * 6 + n)) * 0.06; });
    valleyCrowd.forEach(p => (p.visible = !inS(t, 3))); platCrowd.forEach(p => (p.visible = !inS(t, 7, 8) && !inS(t, 17)));
    platCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 250 + (((x0 - 250) + t * 0.8 * (n % 2 ? 1 : -1)) % 13 + 13) % 13; });

    // bridges + portals: hidden in S9, rebuilt in S10 (they exist in every other shot)
    const reb = inS(t, 9, 10);
    const pk = (i) => !reb ? 1 : prog(t, tBri + i * 0.5, 0.9, ease.out);
    [br1, br2].forEach((b, i) => { const k = pk(i); b.pl.forEach(o => { o.m.scale.y = Math.max(0.001, k); o.m.visible = k > 0.01; }); b.g.children.forEach(c => { if (!b.pl.some(o => o.m === c)) c.visible = k > 0.6; }); });
    trackB1.visible = pk(0) > 0.6; trackB2.visible = pk(1) > 0.6;
    portals.forEach((p, i) => { const k = !reb ? 1 : (t < tTun ? 0 : prog(t, tTun + i * 0.18, 0.4, ease.back)); kit.popScale(p, k); });

    // naive stepped car (S1 climbing, S3 tipped at the flat station)
    stepC.g.visible = inS(t, 1) || inS(t, 3);
    if (stepC.g.visible) {
      placeRigid(stepC, sStep(t));
      stepC.ppl.forEach((p, i) => { p.rotation.x = inS(t, 3) ? Math.sin(t * 5 + i) * 0.06 : 0; });
    }
    // flat car (S4): passengers slide into a heap
    flatC.g.visible = inS(t, 4);
    if (flatC.g.visible) {
      placeRigid(flatC, sStep(t));
      flatC.ppl.forEach((p, i) => {
        const k = prog(t, T0(4) + 1.2 + (9 - i) * 0.1, 1.1, ease.in);
        p.position.set(lerp(p.userData.x0, -5.9 + (i % 4) * 0.45, k), 0.99 + (i >= 4 ? k * (i >= 8 ? 1.4 : 0.7) : 0), lerp(p.userData.z0, (i % 2 ? -0.6 : 0.6), k));
        p.rotation.z = lerp(0, 1.2, k); p.rotation.x = Math.sin(t * 6 + i) * 0.05;
      });
    }
    // barrel car A
    carA.g.visible = t < T0(1) || (t >= T0(5) && !inS(t, 9, 10));
    if (carA.g.visible) {
      placeCar(carA, sA(t), -1); carA.near.forEach(m => (m.visible = !inS(t, 13)));
      // S5: barrels pop onto the chassis one by one
      carA.barrels.forEach((b, i) => kit.popScale(b, inS(t, 5) ? prog(t, T0(5) + 0.9 + i * 0.35, 0.45, ease.back) : 1));
      // passengers: S7-S8 fill the barrels
      carA.ppl.forEach((pp, i) => pp.forEach((p, j) => {
        let k = 1;
        if (inS(t, 7)) k = 0;
        else if (inS(t, 8)) k = prog(t, T0(8) + 0.3 + (i * 4 + j) * 0.13, 0.35, ease.back);
        else if (inS(t, 13)) k = 0;
        kit.popScale(p, k);
      }));
    }
    carB.g.visible = inS(t, 12) || inS(t, 16);
    if (carB.g.visible) placeCar(carB, sB(sA(t)), 1);

    // S7: wheelchair + pram roll straight in at the top station
    wch.visible = pram.visible = inS(t, 7);
    if (wch.visible) {
      const k1 = prog(t, T0(7) + 0.4, 1.8, ease.inOut), k2 = prog(t, T0(7) + 1.1, 1.8, ease.inOut);
      const b1 = P(S_TOP, BX[2], 0, 0), b2 = P(S_TOP, BX[1], 0, 0);
      wch.position.set(b1[0], PLAT, lerp(6.6, 0.4, k1)); wch.rotation.y = Math.PI / 2; wch.children.forEach(c => { if (c.geometry && c.geometry.type === 'TorusGeometry') c.rotation.x = -k1 * 12; });
      pram.position.set(b2[0], PLAT, lerp(7.4, 0.9, k2)); pram.rotation.y = 0;
    }

    // old line (S14)
    oldG.visible = inS(t, 14);
    if (oldG.visible) { const o = oldAt(oldS0 + 22 * prog(t, T0(14), D(14), ease.linear)); oldCar.position.set(...o.p); oldCar.rotation.z = o.th; }

    // Gus
    let gOn = false;
    if (inS(t, 13)) {
      gOn = true; gus.scale.setScalar(0.6);
      const g = gusGag(t); gus.position.copy(g.p); gus.userData.flap(t, g.flap);
      const peer = !g.flap ? Math.sin(t * 7) * 0.25 : 0;
      gus.rotation.set(0, -0.45 + peer, g.flap ? 0 : 0.35);
      lvl.visible = t > TG + 0.5;
      const lp = g.p.clone().add(new THREE.Vector3(0.62, 0.08, -0.05)); lvl.position.copy(lp); lvl.rotation.set(0, 0, 0);
      // bubble wobbles after each landing, then sits dead centre
      let wob = 0; HOPS.forEach(h => { const d = t - h; if (d > 0 && d < 0.9) wob = Math.sin(d * 22) * 0.12 * (1 - d / 0.9); });
      bub.position.x = wob;
    } else lvl.visible = false;
    if (t >= T0(17) - 0.05) {
      gOn = true; gus.scale.setScalar(1.15); const k = prog(t, T0(17) - 0.05, 1.1, ease.out);
      const a = new THREE.Vector3(247, RAILY + 5, RAILZ + 6), b = new THREE.Vector3(253, RAILY, RAILZ);
      gus.position.copy(a.lerp(b, k)); if (k > 0.98) gus.position.y += Math.abs(Math.sin(t * 4.5)) * 0.08; gus.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // world overlays
    const st = P(S_BOT, 0, 4.6, 1.2);
    warn.position.set(st[0] + 1, st[1], st[2]); vis(warn, t, T0(3) + 1.0, T0(4)); if (warn.visible) pop(warn, t, T0(3) + 1.0);
    const of = P(sStep(t) || 110, -4.2, 4.6, 1.0); oof.position.set(...of); vis(oof, t, T0(4) + 2.3, T0(5)); if (oof.visible) pop(oof, t, T0(4) + 2.3);
    hmph.position.copy(gus.position).add(new THREE.Vector3(0.05, 0.75, 0.1)); vis(hmph, t, TG + 3.7, T0(14)); if (hmph.visible) pop(hmph, t, TG + 3.7);
    nextB.position.copy(gus.position).add(new THREE.Vector3(1.0, 1.75, 0.2)); vis(nextB, t, T0(17) + 1.0, 1e9); if (nextB.visible) pop(nextB, t, T0(17) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.14, drift: 0.3 }));
  const carPt = (s, al = 0, up = 0, z = 0) => P(s, al, up, z - 2.2 * loopW(s));
  // S0 hook: race low up the empty line, then tilt up the cliff
  dir.follow(0, (t, u) => { const s = sH(t); return { pos: P(s + lerp(-2, 6, u), 0, lerp(1.3, 1.9, u), lerp(3.8, 3.4, u)), look: P(s + lerp(6, 14, u), 0, lerp(0.4, 1.4, u), 0.6) }; });
  // S1 stepped car climbing
  dir.follow(T0(1), (t, u) => { const s = sStep(t); return { pos: P(s + lerp(11, -7, u), 0, lerp(3.5, 6.5, u), lerp(10, 8, u)), look: P(s, 0, 2.5, 0) }; });
  // S2 profile: rise along the side of the spur from the flat station to the steep middle
  dir.follow(T0(2), (t, u) => { const k = ease.inOut(u); const x = lerp(-10, 120, k), ty = Y(x); return { pos: [x - 30, ty + lerp(6, 18, k), 62], look: [x + 18, Y(x + 18) + 4, 0] }; });
  // S3 tipped stepped car at the valley station
  dir.add({ t0: T0(3), orbit: { center: [-8, 2.4, 0], radius: 11.5, radius2: 7.5, height: 3.6, height2: 2.4, a0: 1.5, a1: -0.1, lookY: 0.4 }, push: 0, drift: 0 });
  // S4 flat car on the cliff
  dir.follow(T0(4), (t, u) => { const s = sStep(t); return { pos: P(s + lerp(-10, 5, u), 0, lerp(3.4, 2.4, u), lerp(9.5, 8, u)), look: P(s, 0, 1.8, 0) }; });
  // S5 barrels pop on
  { const c = carPt(112, 0, 2.4); dir.add({ t0: T0(5), orbit: { center: c, radius: 13, radius2: 9, height: 3.5, height2: 2.0, a0: -0.8, a1: 0.05, lookY: 0.3 }, push: 0, drift: 0 }); }
  // S6 follow the car from flat to steep, close on the barrels
  dir.follow(T0(6), (t, u) => { const s = sA(t); return { pos: carPt(s, lerp(7, -3, u), lerp(2.2, 3.6, u), lerp(8.5, 7.5, u)), look: carPt(s, 0, 2.6, 0) }; });
  // S7-S8 top station boarding
  dir.add({ t0: T0(7), from: { pos: [266, PLAT + 2.4, 12.5], look: [258, PLAT + 0.8, 1] }, to: { pos: [256, PLAT + 2.0, 9.5], look: [253, PLAT + 0.8, 0.5] }, push: 0.08, drift: 0.35 });
  dir.add({ t0: T0(8), orbit: { center: [255, PLAT + 0.6, 0], radius: 10, radius2: 6.5, height: 3.4, height2: 2.6, a0: -0.95, a1: 0.65, lookY: 0.3 }, push: 0, drift: 0 });
  // S9-S10 wide of the cliff: river, rock, gully; tunnels pop and bridges grow
  dir.follow(T0(9), (t, u) => { const k = ease.inOut(u); const x = lerp(-35, 175, k); return { pos: [x - 25, Y(Math.max(x, 0)) + lerp(16, 26, k), lerp(55, 42, k)], look: [x + 28, Y(x + 28) + 2, 0] }; });
  // S11 river bridge from the bank
  dir.follow(T0(11), (t, u) => { const s = sA(t), c = carPt(s); return { pos: [lerp(28, 30, u), lerp(2.5, 4.0, u), lerp(11, 9, u)], look: [c[0] - 1, c[1] + 2.5, 0] }; });
  // S12 race: car emerges from the tunnel and passes the other car in the loop
  dir.follow(T0(12), (t, u) => { const s = sA(t); return { pos: P(s + lerp(-12, 12, u), lerp(9, 7, u), lerp(17, 14, u)), look: P(s + 4, 2, 0) }; });
  // S13 Gus gag, close on the barrel ends, tracking him down
  dir.follow(T0(13), (t, u) => { const g = gusGag(t).p; const l = floorPt(3).lerp(floorPt(0), ease.inOut(clamp((t - TG - 0.6) / 3.0))); const L = l.clone().lerp(g, 0.5); return { pos: [L.x + lerp(1.2, -0.4, u), L.y + 1.2, L.z + lerp(4.4, 3.8, u)], look: [L.x, L.y + 0.35, L.z] }; });
  // S14 old line vs new line
  dir.add({ t0: T0(14), from: { pos: [-5, 32, 140], look: [95, 45, 25] }, to: { pos: [60, 78, 118], look: [125, 72, 25] }, ease: ease.inOut, push: 0.05, drift: 0.3, fov: 55 });
  // S15 arriving at car-free Stoos
  dir.add({ t0: T0(15), from: { pos: [250, YTOP + 12, 40], look: [258, YTOP + 2, 0] }, to: { pos: [268, YTOP + 7, 30], look: [300, YTOP + 3, 0] }, ease: ease.inOut, push: 0.06, drift: 0.35 });
  // S16 golden reveal: rise up beside the line
  dir.add({ t0: T0(16), from: { pos: [115, 70, 70], look: [160, 118, 0] }, to: { pos: [178, 145, 62], look: [205, 165, 0] }, ease: ease.inOut, push: 0.04, drift: 0.3, fov: 55 });
  // S17 Gus on the railing
  dir.follow(T0(17), (t, u) => { const g = gus.position; return { pos: [g.x + lerp(5.0, 1.4, u), g.y + lerp(2.9, 2.4, u), g.z + lerp(8.6, 7.4, u)], look: [g.x + 0.2, g.y + 2.3, g.z] }; });

  dir.punch([at(/110/, 0), t48, T0(3) + 1.0, T0(4) + 2.3, tFour, t34, t136, tTun, tBri, t90, t10, t744, TG + 3.7, t2017, t1933, tCF, t1300, T0(16) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + band avoidance after the camera is placed; sun follows the action
  const _f = new THREE.Vector3();
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    [warn, oof, hmph, nextB].forEach(s => avoidBand(cam, s, 0.40, 0.60));
    cam.getWorldDirection(_f); const fx = cam.position.x + _f.x * 30, fz = cam.position.z + _f.z * 30, fy = Math.max(0, cam.position.y - 10);
    const gk = prog(t, T0(16) - 0.3, 1.6);
    sun.target.position.set(fx, fy, fz); sun.position.set(fx + 120 + 120 * gk, fy + 200 - 140 * gk, fz + 140); sun.target.updateMatrixWorld();
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.0, type: 'ding' }, { t: T0(4) + 2.2, type: 'thud' }, { t: TG + 3.7, type: 'pop' }, { t: T0(17) + 1.0, type: 'pop' });
  HOPS.forEach(h => sfx.push({ t: h, type: 'thud' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`stoos: LT=${LT.toFixed(1)} top=${YTOP.toFixed(1)} trees=${trees.length} houses=${houses.length} village=${vil.length}`);
  return { director: dir, update, sfx };
}

// Brusio Spiral Viaduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a valley falling toward +x. The real line comes in from the village (west), crosses at C on the viaduct,
// circles 310 degrees, dives under the viaduct's first arch and leaves east. A separate "pass" diorama sits at PX.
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
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after && re.test(w.w)); return w ? w.s : fb; };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- the line: loop geometry ----------------
  const D2R = Math.PI / 180, R = 70, ANG = 25 * D2R, PH0 = -Math.PI / 2 + ANG, TURN = 2 * Math.PI - 2 * ANG;
  const dIn = [Math.cos(ANG), Math.sin(ANG)], dOut = [Math.cos(-ANG), Math.sin(-ANG)];
  const E = [R * Math.cos(PH0), R * Math.sin(PH0)], X = [R * Math.cos(PH0 + TURN), R * Math.sin(PH0 + TURN)];
  const zC = E[1] - E[0] * Math.tan(ANG);
  const dE = Math.hypot(E[0], E[1] - zC), dX = Math.hypot(X[0], X[1] - zC);
  const LIN = 200, LOUT = 200, GR = 0.045;
  const uUp = LIN, uA = LIN + dE, uB = uA + R * TURN, uLow = uB + dX, UEND = uLow + LOUT;
  const Y0 = GR * uLow + 1;
  function P(u) {
    let x, z, hx, hz;
    if (u < uA) { const k = uA - u; x = E[0] - k * dIn[0]; z = E[1] - k * dIn[1]; hx = dIn[0]; hz = dIn[1]; }
    else if (u < uB) { const ph = PH0 + (u - uA) / R; x = R * Math.cos(ph); z = R * Math.sin(ph); hx = -Math.sin(ph); hz = Math.cos(ph); }
    else { const k = u - uB; x = X[0] + k * dOut[0]; z = X[1] + k * dOut[1]; hx = dOut[0]; hz = dOut[1]; }
    return { x, y: Y0 - GR * u, z, hx, hz };
  }
  const START = P(0), FIN = P(UEND), ZN = START.z;          // naive straight runs along z = ZN
  // viaduct: 9 spans of 11 m (10 m opening + pier), span 0 centred on the crossing
  const NSP = 9, SPL = 11, uV0 = uUp - SPL / 2, uV1 = uV0 + NSP * SPL;

  // ---------------- ground ----------------
  // plane fitted to the track outside the viaduct
  const samp = []; for (let u = 0; u <= UEND; u += 2) samp.push({ u, ...P(u) });
  let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Bv = [0, 0, 0];
  samp.filter(s => s.u < uV0 - 12 || s.u > uV1 + 12).forEach(s => { const r = [1, s.x, s.z]; for (let i = 0; i < 3; i++) { Bv[i] += r[i] * (s.y - 0.6); for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } });
  const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const dA = det3(A), cf = [0, 1, 2].map(k => det3(A.map((row, i) => row.map((v, j) => (j === k ? Bv[i] : v)))) / dA);
  // valley profile: a flat basin around the loop, steeper toward the village (west) and toward Italy (east)
  const plane = (x, z) => 6 - 0.2 * (x - 90 * Math.tanh(x / 90));
  const slope = x => -0.2 * (1 - 1 / Math.cosh(x / 90) ** 2);
  const nz = (x, z) => Math.sin(x * 0.031 + z * 0.017) * 0.6 + Math.sin(x * 0.013 - z * 0.029) * 0.9 + Math.sin(x * 0.071 + z * 0.053) * 0.35;
  const ZR = ZN - 52, ZRD = ZN - 32;                         // river, road
  const MN = 112, MS = ZN - 80;                              // mountain feet (north / south)
  function base(x, z) {
    let y = plane(x, z) + nz(x, z) * 0.6;
    if (z > MN) { const d = z - MN; y += d * 0.95 + nz(x * 1.7, z) * Math.min(1, d / 30) * 22 + 140 * Math.exp(-((x - 60) ** 2 + (z - 330) ** 2) / 2e4) + 120 * Math.exp(-((x + 300) ** 2 + (z - 300) ** 2) / 1.6e4); }
    if (z < MS) { const d = MS - z; y += d * 0.95 + nz(x * 1.5, z) * Math.min(1, d / 30) * 22 + 150 * Math.exp(-((x + 120) ** 2 + (z - MS + 260) ** 2) / 2e4) + 120 * Math.exp(-((x - 260) ** 2 + (z - MS + 230) ** 2) / 1.5e4); }
    y -= 2.6 * Math.exp(-((z - ZR) ** 2) / 40);              // river channel
    return y;
  }
  // berm version: the track sits on embankments, except along the viaduct
  const zoneS = samp.filter(s => s.u >= uV0 - 2 && s.u <= uV1 + 2), offS = samp.filter(s => !(s.u >= uV0 - 2 && s.u <= uV1 + 2));
  function berm(x, z) {
    let y = base(x, z);
    let best = null, bd = 1e9;
    for (const s of offS) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; best = s; } }
    const d = Math.sqrt(bd), yt = best.y - 0.7;
    const wf = 3 + Math.abs(yt - y) * 1.5, w = 1 - smooth(0, 1, (d - 6) / wf);
    y = lerp(y, yt, d < 6 ? 1 : w);
    for (const s of zoneS) { const dd = Math.hypot(s.x - x, s.z - z); if (dd < 40) y = Math.min(y, s.y - 4.5 + Math.max(0, dd - 5) * 0.7); }
    for (const s of offS) { const dd = Math.hypot(s.x - x, s.z - z); if (dd < 40) y = Math.min(y, s.y - 0.7 + Math.max(0, dd - 6.5) * 0.7); }   // cuttings: never above a track bed
    return y;
  }
  const cols = { g1: new THREE.Color(0x8cc16b), g2: new THREE.Color(0x7db55f), rock: new THREE.Color(0x8f8a84), rock2: new THREE.Color(0xa59f97), snow: new THREE.Color(0xf4f6f8), water: new THREE.Color(0x5fa6c9), road: new THREE.Color(0x6d6f73), bed: new THREE.Color(0xa89b86) };
  const colorFn = (c, y, sl, x, z) => {
    if (Math.abs(z - ZR) < 6 && y < plane(x, z) - 0.6) c.copy(cols.water);
    else if (Math.abs(z - ZRD) < 3.2 && Math.abs(x) < 900) c.copy(cols.road);
    else if (y > plane(x, z) + 150) c.copy(cols.snow);
    else if (sl > 1.05 && y < plane(x, z) + 40) c.set(0xb3a58f);
    else if (sl > 1.05) c.copy(cols.rock);
    else if (sl > 0.75 && y > plane(x, z) + 30) c.copy(cols.rock2);
    else c.copy((Math.floor(x / 21) + Math.floor(z / 15)) % 2 ? cols.g1 : cols.g2);
  };
  const PATCH = [-330, MS - 8, 330, MN + 2];
  const inPatch = (x, z) => smooth(0, 12, Math.min(x - PATCH[0], PATCH[2] - x, z - PATCH[1], PATCH[3] - z));
  terrain(scene, [-760, -700, 760, 640], 10, (x, z) => base(x, z) - 3 * inPatch(x, z), colorFn);
  const terrA = terrain(scene, PATCH, 4, base, colorFn);
  const terrB = terrain(scene, PATCH, 4, berm, colorFn);
  terrB.visible = false;
  // river surface + foam flecks (motion on the valley floor)
  const river = []; const foamM = kit.mat(0xe8f4fa);
  for (let x = -700; x < 700; x += 20) { const m = kit.box(scene, [21, 0.1, 9], 0, [x + 10, plane(x + 10, ZR) - 1.7, ZR], { material: kit.mat(0x6fb3d2, { roughness: 0.3 }) }); m.rotation.z = Math.atan(slope(x + 10)); m.castShadow = false; river.push(m); }
  const foam = []; for (let i = 0; i < 70; i++) { const m = kit.box(scene, [2.2, 0.12, 0.5], 0, [0, 0, 0], { material: foamM }); m.castShadow = false; foam.push({ m, x0: -700 + i * 20, dz: ((i * 37) % 7) - 3 }); }
  on(t => foam.forEach(f => { const x = -700 + (((f.x0 + 700) + t * 9) % 1400); f.m.position.set(x, plane(x, ZR) - 1.55, ZR + f.dz); }));

  // ---------------- track builder (instanced, ordered by distance so it can "draw") ----------------
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), sleeperM = kit.mat(0x6b5a4a), bedM = kit.mat(0xa89b86);
  function buildTrack(fn, u0, u1, step = 2) {
    const beds = [], rails = [], sls = [];
    for (let u = u0; u < u1 - 0.01; u += step) {
      const a = fn(u), b = fn(Math.min(u1, u + step));
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, hl = Math.hypot(dx, dz), len = Math.hypot(hl, dy);
      const yaw = Math.atan2(-dz, dx), pit = Math.atan2(dy, hl), nx = -dz / hl, nzz = dx / hl;
      const m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
      beds.push({ p: [m[0], m[1] - 0.3, m[2]], s: [len + 0.05, 0.6, 3.4], r: yaw, rz: pit });
      for (const k of [-0.5, 0.5]) rails.push({ p: [m[0] + nx * k, m[1] + 0.22, m[2] + nzz * k], s: [len + 0.03, 0.14, 0.12], r: yaw, rz: pit });
      for (let q = 0; q < step; q += 1.0) { const f = fn(u + q); sls.push({ p: [f.x, f.y + 0.07, f.z], s: [0.28, 0.14, 2.0], r: Math.atan2(-f.hz, f.hx) }); }
    }
    const g = new THREE.Group(); scene.add(g);
    const parts = [[inst(g, bedM, beds, boxG), beds.length], [inst(g, sleeperM, sls, boxG), sls.length], [inst(g, railM, rails, boxG), rails.length]];
    g.userData.grow = k => parts.forEach(([m, n]) => (m.count = Math.max(0, Math.round(n * clamp(k)))));
    return g;
  }
  // naive straight (follows the bare valley floor)
  const NL = FIN.x - START.x;
  const N = u => { const x = START.x + u; return { x, y: base(x, ZN) + 0.6, z: ZN, hx: 1, hz: 0 }; };
  const naiveTrack = buildTrack(N, 0, NL);
  const trackOff1 = buildTrack(P, 0, uV0);
  const trackZone = buildTrack(P, uV0, uV1);
  const trackOff2 = buildTrack(P, uV1, UEND);
  [trackOff1, trackZone, trackOff2].forEach(g => (g.visible = false));
  const growReal = k => { const u = k * UEND; trackOff1.userData.grow(u / uV0); trackZone.userData.grow((u - uV0) / (uV1 - uV0)); trackOff2.userData.grow((u - uV1) / (UEND - uV1)); };

  // ---------------- viaduct: 9 stone spans + piers + parapets ----------------
  const stoneM = kit.mat(0xb8ab98), stoneM2 = kit.mat(0xa99b87), capM = kit.mat(0xd8cfc0);
  const spans = [];
  for (let k = 0; k < NSP; k++) {
    const ua = uV0 + k * SPL, ub = ua + SPL, a = P(ua), b = P(ub), m = P((ua + ub) / 2);
    const deck = m.y - 0.6;
    const gmin = Math.min(berm(a.x, a.z), berm(b.x, b.z), berm(m.x, m.z), base(m.x, m.z));
    const ybot = gmin - 1.6, Htop = deck - ybot;
    const L = Math.hypot(b.x - a.x, b.z - a.z), hw = L / 2, r = 4.8;
    const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, Htop); sh.lineTo(-hw, Htop); sh.lineTo(-hw, 0);
    const avail = Htop - 1.3 - 0.4;
    const hole = new THREE.Path();
    if (avail > r + 1.6) { const ys = Htop - 1.3 - r; hole.moveTo(-r, 0.4); hole.lineTo(r, 0.4); hole.lineTo(r, ys); hole.absarc(0, ys, r, 0, Math.PI, false); hole.lineTo(-r, 0.4); }
    else { const ry = Math.max(1.2, avail); hole.moveTo(-r, 0.4); hole.lineTo(r, 0.4); hole.absellipse(0, 0.4, r, ry, 0, Math.PI, false); hole.lineTo(-r, 0.4); }
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 4.6, bevelEnabled: false }); geo.translate(0, 0, -2.3);
    const g = new THREE.Group(); g.position.set(m.x, ybot, m.z); g.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); scene.add(g);
    const wall = new THREE.Mesh(geo, k % 2 ? stoneM : stoneM2); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    kit.box(g, [L + 0.4, 0.35, 5.2], 0, [0, Htop - 0.35, 0], { material: capM });                         // cornice
    for (const s of [-2.35, 2.35]) kit.box(g, [L + 0.3, 1.0, 0.35], 0, [0, Htop, s], { material: stoneM2 }); // parapets
    // pier at the start of each span, slightly wider, hides the chord joints
    const pier = kit.box(g, [1.6, Htop - 0.3, 5.0], 0, [-hw, 0, 0], { material: stoneM2 });
    // voussoir ring accent
    if (avail > r + 1.6) { const ys = Htop - 1.3 - r; for (let q = 0; q <= 8; q++) { const an = Math.PI * q / 8; const v = kit.box(g, [0.5, 0.9, 4.75], 0, [Math.cos(an) * (r + 0.4), ys + Math.sin(an) * (r + 0.4) - 0.45, 0], { material: capM }); v.rotation.z = an - Math.PI / 2; } }
    g.visible = false;
    spans.push({ g, k, mid: m, deck, ybot, Htop, a, b, hw, yaw: g.rotation.y });
  }
  const lastPier = (() => { const s = spans[NSP - 1]; const p = kit.box(s.g, [1.6, s.Htop - 0.3, 5.0], 0, [s.hw, 0, 0], { material: stoneM2 }); return p; })();
  const allViaductMeshes = []; spans.forEach(s => s.g.traverse(o => o.isMesh && allViaductMeshes.push(o)));

  // ---------------- train (red mountain railcars) ----------------
  const bodyM = kit.mat(0xc8202f), winM = kit.mat(0x2d3a46, { roughness: 0.3 }), carRoofM = kit.mat(0xe9e5dc), darkM = kit.mat(0x2b2d31), wheelM = kit.mat(0x26282c), spokeM = kit.mat(0xffc94a);
  const CAR = 12, GAP = 0.6;
  function makeTrain(n = 3) {
    const cars = [];
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(); scene.add(g);
      kit.box(g, [CAR, 2.7, 2.6], 0, [0, 1.15, 0], { material: bodyM });
      kit.box(g, [CAR - 0.6, 0.9, 2.64], 0, [0, 2.35, 0], { material: winM });
      kit.box(g, [CAR + 0.05, 0.25, 2.66], 0, [0, 1.75, 0], { material: carRoofM });
      kit.box(g, [CAR - 0.2, 0.3, 2.3], 0, [0, 3.85, 0], { material: carRoofM });
      kit.box(g, [CAR - 2, 0.5, 2.2], 0, [0, 0.62, 0], { material: darkM });
      if (i === 0) { kit.box(g, [0.1, 1.0, 2.0], 0, [CAR / 2 + 0.02, 2.25, 0], { material: winM }); kit.box(g, [0.12, 0.28, 0.5], 0xfff2c0, [CAR / 2 + 0.03, 1.3, 0.75], { emissive: 0xfff2c0, emissiveIntensity: 0.6 }); kit.box(g, [0.12, 0.28, 0.5], 0xfff2c0, [CAR / 2 + 0.03, 1.3, -0.75], { emissive: 0xfff2c0, emissiveIntensity: 0.6 }); }
      if (i === 0) { const pg = new THREE.Group(); pg.position.set(2, 4.15, 0); g.add(pg); kit.rod(pg, [-1, 0, 0], [0.2, 1.0, 0], 0.05, 0x2b2d31); kit.rod(pg, [0.2, 1.0, 0], [-0.6, 1.5, 0], 0.05, 0x2b2d31); kit.box(pg, [0.2, 0.08, 1.6], 0x2b2d31, [-0.6, 1.48, 0]); }
      const wheels = [];
      for (const x of [-CAR / 2 + 1.8, -CAR / 2 + 3.0, CAR / 2 - 3.0, CAR / 2 - 1.8]) for (const z of [-0.62, 0.62]) {
        const wg = new THREE.Group(); wg.position.set(x, 0.45, z); g.add(wg);
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12), wheelM); w.rotation.x = Math.PI / 2; wg.add(w);
        wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.16), spokeM)); wheels.push(wg);
      }
      g.visible = false; cars.push({ g, wheels });
    }
    return { cars, roll: 0 };
  }
  const trainA = makeTrain(3), trainB = makeTrain(3);
  // place a train with its head at u on path fn; spin = wheel angle; jit = shake
  function placeTrain(tr, fn, u, spin = null, jit = 0, t = 0) {
    tr.cars.forEach((c, i) => {
      const uc = u - CAR / 2 - i * (CAR + GAP), f = fn(uc + CAR / 2 - 1.5), r = fn(uc - CAR / 2 + 1.5);
      const dx = f.x - r.x, dy = f.y - r.y, dz = f.z - r.z, hl = Math.hypot(dx, dz);
      c.g.position.set((f.x + r.x) / 2, (f.y + r.y) / 2 + 0.12, (f.z + r.z) / 2);
      c.g.rotation.set(jit ? Math.sin(t * 31 + i) * jit : 0, Math.atan2(-dz, dx), Math.atan2(dy, hl) + (jit ? Math.sin(t * 23 + i * 2) * jit * 0.5 : 0));
      c.g.visible = true;
      const a = spin == null ? -uc / 0.42 : spin; c.wheels.forEach(w => (w.rotation.z = a));
    });
  }
  const hideTrain = tr => tr.cars.forEach(c => (c.g.visible = false));

  // ---------------- context: Brusio village, church, station, road, cars, people, trees ----------------
  const occupied = [];
  const freeAt = (x, z, r) => {
    if (Math.abs(z - ZN) < r + 5 && x > START.x - 20 && x < FIN.x + 20) return false;
    if (Math.abs(z - ZRD) < r + 4 || Math.abs(z - ZR) < r + 7) return false;
    for (const s of samp) if (Math.hypot(s.x - x, s.z - z) < r + 7) return false;
    for (const o of occupied) if (Math.hypot(o[0] - x, o[1] - z) < r + o[2] + 1.5) return false;
    return true;
  };
  const roofM = kit.mat(0x8a5a4a), roofM2 = kit.mat(0x6b6f75);
  const houseFn = (x, z, w, d, h, c, ry) => {
    const y = Math.min(base(x - w / 2, z), base(x + w / 2, z), base(x, z - d / 2), base(x, z + d / 2));
    const g = new THREE.Group(); g.position.set(x, y - 0.5, z); g.rotation.y = ry; scene.add(g);
    kit.box(g, [w, h + 0.5, d], c, [0, 0, 0]);
    for (let yy = 1.6; yy < h; yy += 2.6) for (let xx = -w / 2 + 1.2; xx < w / 2 - 0.6; xx += 2.2) kit.box(g, [0.9, 1.0, d + 0.08], 0x3b4652, [xx + 0.45, yy, 0], { roughness: 0.3 });
    const rf = prism(g, [[-d / 2 - 0.6, 0], [d / 2 + 0.6, 0], [0, d * 0.42]], w + 0.8, Math.abs(Math.round(x * 7 + z)) % 2 ? roofM : roofM2);
    rf.rotation.y = Math.PI / 2; rf.position.y = h + 0.5;
    occupied.push([x, z, Math.max(w, d) / 2]);
    return g;
  };
  const rv = rng(19);
  const VX0 = START.x + 15, VX1 = START.x + 150;        // Brusio village (west end)
  for (let n = 0; n < 400 && occupied.length < 46; n++) {
    const x = VX0 - 60 + rv() * (VX1 - VX0 + 60), z = ZN - 45 + rv() * 120, w = 7 + rv() * 6, d = 6 + rv() * 4;
    if (!freeAt(x, z, Math.max(w, d) / 2)) continue;
    houseFn(x, z, w, d, 4 + rv() * 4, [0xf0e6d2, 0xf6f1e7, 0xe3cfae, 0xdcd3c3][n % 4], (rv() - 0.5) * 0.4);
  }
  // church (tower + nave)
  const CH = [START.x + 70, ZN + 34];
  { const y = base(CH[0], CH[1]) - 0.5, g = new THREE.Group(); g.position.set(CH[0], y, CH[1]); scene.add(g);
    kit.box(g, [18, 9, 10], 0xf4efe6, [0, 0, 0]); const rf = prism(g, [[-5.8, 0], [5.8, 0], [0, 4.5]], 18.8, roofM2); rf.rotation.y = Math.PI / 2; rf.position.y = 9;
    kit.box(g, [4.5, 24, 4.5], 0xf4efe6, [11, 0, 0]); kit.box(g, [4.6, 2, 4.6], 0x3b4652, [11, 18, 0]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(3.4, 8, 4), roofM2); sp.position.set(11, 28, 0); sp.rotation.y = Math.PI / 4; sp.castShadow = true; g.add(sp);
    occupied.push([CH[0] + 4, CH[1], 14]); }
  // station platform + building on the real approach
  const stU = 60, stP = P(stU);
  { const nx = stP.hz, nzz = -stP.hx, yaw = Math.atan2(-stP.hz, stP.hx);
    const g = new THREE.Group(); g.position.set(stP.x + nx * 6, stP.y - 0.6, stP.z + nzz * 6); g.rotation.y = yaw; scene.add(g);
    kit.box(g, [40, 0.9, 4], 0xd9d4cb, [0, 0, 0]); kit.box(g, [12, 5, 6], 0xe8d6b8, [0, 0.9, 4.5]);
    const rf = prism(g, [[-3.6, 0], [3.6, 0], [0, 2.6]], 13, roofM); rf.rotation.y = Math.PI / 2; rf.position.set(0, 5.9, 4.5); }
  // people: villagers walking, spectators at a viewpoint south of the loop
  const walkers = []; const rp = rng(4);
  for (let i = 0; i < 40; i++) { const x = VX0 - 40 + rp() * 150, z = ZRD + (rp() < 0.5 ? -4.6 : 4.6) + (rp() - 0.5); const p = kit.person(scene, [x, base(x, z), z]); walkers.push({ p, x0: x, z, v: (rp() < 0.5 ? -1 : 1) * (1 + rp()) }); }
  on(t => walkers.forEach(w => { const x = VX0 - 60 + (((w.x0 - VX0 + 60) + w.v * t) % 200 + 200) % 200; w.p.position.set(x, base(x, w.z), w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }));
  const VP = [55, zC - 46];
  kit.box(scene, [26, 0.6, 9], 0xd9d4cb, [VP[0], base(VP[0], VP[1]) - 0.2, VP[1]]);
  const fans = kit.crowd(scene, 24, [VP[0] - 12, VP[1] - 3.5, VP[0] + 12, VP[1] + 3.5], base(VP[0], VP[1]) + 0.4, 23);
  on(t => fans.forEach((p, i) => { p.position.y = base(VP[0], VP[1]) + 0.4 + Math.abs(Math.sin(t * 5 + i * 1.3)) * 0.15; }));
  occupied.push([VP[0], VP[1], 14]);
  // cars on the valley road
  const cars = [];
  for (let i = 0; i < 14; i++) { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0); cars.push({ c, x0: i * 101, v: i % 2 ? 13 : -11, lane: i % 2 ? -1.5 : 1.5 }); }
  on(t => cars.forEach(o => { const x = -700 + (((o.x0 + o.v * t) % 1400) + 1400) % 1400, z = ZRD + o.lane; o.c.position.set(x, base(x, z) - 0.05, z); o.c.rotation.set(0, o.v > 0 ? 0 : Math.PI, (o.v > 0 ? 1 : -1) * Math.atan(slope(x))); }));
  // trees (instanced)
  const a5 = P(uV0 + 5.5 * SPL), corridor = (x, z) => { const L2 = a5.x * a5.x + a5.z * a5.z, k = clamp((x * a5.x + z * a5.z) / L2); return Math.hypot(x - a5.x * k, z - a5.z * k); };
  const tr = rng(33), crowns = [], trunks = [];
  for (let n = 0; n < 9000 && crowns.length < 1300; n++) {
    const x = -700 + tr() * 1400, z = MS - 120 + tr() * (MN - MS + 230);
    const inLoop = Math.hypot(x, z) < R - 9;
    if (Math.hypot(x - 0.423 * 32, z - (zC - 0.906 * 32)) < 22) continue;
    if (!inLoop && !freeAt(x, z, 1.5)) continue;
    if (inLoop && (tr() < 0.55 || Math.hypot(x - 0, z - 0) < 14 || corridor(x, z) < 22)) continue;
    const y = base(x, z), sl = Math.abs(base(x + 3, z) - y) / 3 + Math.abs(base(x, z + 3) - y) / 3;
    if (sl > 1.1 || y > plane(x, z) + 140) continue;
    if (Math.abs(x) < 330 && z > MS && z < MN && !inLoop && tr() < 0.6) continue;   // keep the valley floor open-ish
    const s = 0.9 + tr() * 0.9, yy = inLoop ? berm(x, z) : y;
    crowns.push({ p: [x, yy + 1.0 * s + 2.4 * s, z], s: [s, s * (1 + tr() * 0.4), s], r: tr() * 3 }); trunks.push({ p: [x, yy + 0.6 * s, z], s: [s, s, s] });
  }
  const treeM = kit.mat(0x4f8a4a);
  inst(scene, treeM, crowns, new THREE.ConeGeometry(1.7, 5, 6));
  inst(scene, kit.mat(0x8a6a4a), trunks, new THREE.CylinderGeometry(0.25, 0.3, 1.2, 5));
  // catenary poles along the real line (the Bernina line is electric)
  const poleList = [];
  for (let u = 6; u < UEND; u += 24) { if (Math.abs(u - uUp) < 14) continue; const p = P(u), nx = p.hz, nzz = -p.hx, inZone = u > uV0 && u < uV1; const off = 2.6; poleList.push({ u, p: [p.x + nx * off, p.y + (inZone ? 2.9 : 2.9) - 0.6, p.z + nzz * off], s: [0.22, inZone ? 7 : 7, 0.22] }); }
  const poles = inst(scene, kit.mat(0x6f757c), poleList, boxG); poles.visible = false;
  const nPoleList = []; for (let u = 4; u < NL; u += 14) { const p = N(u); nPoleList.push({ p: [p.x, p.y + 2.9, ZN - 2.7], s: [0.22, 7, 0.22] }, { p: [p.x, p.y + 6.2, ZN - 1.4], s: [0.12, 0.12, 2.6] }); }
  const nPoles = inst(scene, kit.mat(0x6f757c), nPoleList, boxG);

  // ---------------- props for single beats ----------------
  // sparks (S3)
  const sparkM = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 1.3 });
  const sparks = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), sparkM); m.visible = false; scene.add(m); sparks.push(m); }
  // gradient triangle (S4): 100 m along, 7 m down — drawn beside the naive track
  const TRX = -40, TRZ = ZN - 14, trY = base(TRX, TRZ) + 12;
  const triM = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.5 }), triM2 = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const triH = kit.rod(scene, [TRX, trY, TRZ], [TRX + 100, trY, TRZ], 0.45, 0, { material: triM });
  const triV = kit.rod(scene, [TRX + 100, trY, TRZ], [TRX + 100, trY - 7, TRZ], 0.45, 0, { material: triM2 });
  const triS = kit.rod(scene, [TRX, trY, TRZ], [TRX + 100, trY - 7, TRZ], 0.3, 0xffffff);
  [triH, triV, triS].forEach(o => (o.visible = false));
  // ghost switchbacks (S5-S6): red rods zig-zagging across the valley into the mountains
  const ghostM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  const zig = [], zx0 = START.x + 40;
  for (let i = 0; i < 6; i++) { const x0 = zx0 + i * 55, x1 = x0 + 55, z0 = i % 2 ? MN + 40 : MS - 40, z1 = i % 2 ? MS - 40 : MN + 40; const y0 = base(x0, ZN) + 1.5, y1 = base(x1, ZN) + 1.5; zig.push(kit.rod(scene, [x0, y0, z0], [x1, y1, z1], 0.9, 0, { material: ghostM })); }
  zig.forEach(o => (o.visible = false));
  const crossX = []; for (let i = 0; i < 6; i++) { const z = i % 2 ? MS - 6 : MN + 6, x = zx0 + i * 55 + 55 * (i % 2 ? (MS - 6 - (MN + 40)) / (MS - 40 - (MN + 40)) : (MN + 6 - (MS - 40)) / (MN + 40 - (MS - 40))); const l = kit.label(scene, 'X', [x, base(x, z) + 10, z], 16, { color: '#ff4a2e', stroke: '#ffffff' }); l.name = 'X' + i; l.visible = false; crossX.push(l); }
  // glowing lap tracer (S14)
  const lapM = kit.mat(0xffc94a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1.2 });
  const lapList = []; for (let u = uUp; u <= uLow; u += 2.5) { const p = P(u); lapList.push({ p: [p.x, p.y + 0.55, p.z], s: [2.6, 0.35, 1.4], r: Math.atan2(-p.hz, p.hx) }); }
  const lap = inst(scene, lapM, lapList, boxG, false); lap.visible = false;
  // radius rod (S12)
  const radM = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const radU = uA + R * (100 * D2R), radP = P(radU);
  const rad = kit.rod(scene, [0, radP.y + 3, 0], [radP.x, radP.y + 3, radP.z], 0.5, 0, { material: radM }); rad.visible = false;
  const hub = kit.box(scene, [2.2, 2.2, 2.2], 0, [0, radP.y + 3, 0], { material: radM, center: true }); hub.visible = false;

  // ---------------- the pass diorama (S16-S17) ----------------
  const PX = 2600;
  const zc = x => 28 * Math.sin((x - PX) / 95);
  const yTop = 140;
  const yt = x => { const l = x - PX; return l < 0 ? yTop - 0.05 * Math.max(0, -l - 40) - 0.0006 * Math.min(40, -l) ** 2 : yTop - 0.07 * Math.max(0, l - 40) - 0.0009 * Math.min(40, l) ** 2; };
  const Q = u => { const x = PX - 320 + u, z = zc(x), x2 = x + 0.5; const dz = zc(x2) - z; const h = Math.hypot(0.5, dz); return { x, y: yt(x), z, hx: 0.5 / h, hz: dz / h }; };
  function Hp(x, z) {
    const l = x - PX, d = z - zc(x), ad = Math.abs(d);
    let y = yt(clamp(x, PX - 330, PX + 440)) - 0.55;
    y += Math.max(0, ad - 6) * 0.28 + nz(x * 2, z * 2) * Math.min(1, Math.max(0, ad - 6) / 10) * 3;
    y += 160 * smooth(110, 260, ad) * (0.7 + 0.3 * Math.sin(x * 0.02 + Math.sign(d))) * (d > 0 ? 1 - smooth(-40, 120, l) : 1);
    for (const [px, pz, h, r] of [[PX - 150, 210, 160, 60], [PX + 60, -230, 190, 70], [PX - 260, -190, 140, 60]]) y += h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * r * r));
    for (const [lx, lz, rx, rz] of [[PX - 130, 62, 70, 30], [PX + 40, -70, 50, 26]]) { const q = ((x - lx) / rx) ** 2 + ((z - lz) / rz) ** 2; if (q < 1.4) y = lerp(y, yTop - 6, smooth(1.4, 0.9, q)); }
    if (l > -20) y -= Math.min(380, (l + 20) * 1.0) * smooth(-2, 40, d);   // the land falls away toward Italy
    return y;
  }
  const pcol = (c, y, sl, x, z) => {
    for (const [lx, lz, rx, rz] of [[PX - 130, 62, 70, 30], [PX + 40, -70, 50, 26]]) if (((x - lx) / rx) ** 2 + ((z - lz) / rz) ** 2 < 0.95 && y < yTop - 3) { c.set(0x5c9fc4); return; }
    if (Math.abs(z - zc(x)) < 3.5 && x < PX + 440) c.copy(cols.bed);
    else if (y > yTop + 70) c.copy(cols.snow);
    else if (sl > 0.9) c.copy(cols.rock);
    else c.set((Math.floor(x / 19) + Math.floor(z / 13)) % 2 ? 0x9cb878 : 0x8daa6c);
  };
  terrain(scene, [PX - 600, -560, PX + 700, 560], 8, Hp, pcol);
  const passTrack = buildTrack(Q, 0, 760);
  { const pl = []; for (let u = 4; u < 760; u += 14) { const p = Q(u); pl.push({ p: [p.x - p.hz * 2.8, p.y + 2.9, p.z + p.hx * 2.8], s: [0.22, 7, 0.22] }); } inst(scene, kit.mat(0x6f757c), pl, boxG);
    const rr = rng(51), rocks = []; for (let n = 0; n < 900; n++) { const x = PX - 450 + rr() * 900, z = -260 + rr() * 520; const d = Math.abs(z - zc(x)); if (d < 12) continue; const sc = 0.4 + rr() * rr() * 2.6; rocks.push({ p: [x, Hp(x, z) + sc * 0.3, z], s: [sc * 1.3, sc, sc], r: rr() * 3, rx: rr() }); }
    inst(scene, kit.mat(0x9a948c), rocks, new THREE.IcosahedronGeometry(1, 0)); }
  const passWater = []; for (const [lx, lz, rx, rz] of [[PX - 130, 62, 70, 30], [PX + 40, -70, 50, 26]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), kit.mat(0x6fb3d2, { roughness: 0.25 })); m.rotation.x = -Math.PI / 2; m.scale.set(rx * 0.97, rz * 0.97, 1); m.position.set(lx, yTop - 4.2, lz); scene.add(m); passWater.push(m); }
  { const rt = rng(77); for (let i = 0; i < 40; i++) { const x = PX + 330 + rt() * 160, z = 150 + rt() * 140, y = Hp(x, z); if (Math.abs(Hp(x + 6, z) - y) > 4) continue; kit.box(scene, [8 + rt() * 6, 5 + rt() * 5, 7 + rt() * 4], [0xf0e6d2, 0xe3cfae, 0xdcd3c3][i % 3], [x, y - 0.5, z]); } }   // the town far below
  const hikers = kit.crowd(scene, 14, [PX - 30, 14, PX + 30, 22], 0, 8);
  hikers.forEach(h => (h.position.y = Hp(h.position.x, h.position.z)));
  { const g = new THREE.Group(); const x = PX - 20, z = zc(x) - 12; g.position.set(x, Hp(x, z) - 0.5, z); scene.add(g); kit.box(g, [16, 7, 9], 0x9a8f80, [0, 0, 0]); kit.box(g, [16.4, 0.6, 9.4], 0x6b6f75, [0, 7, 0]); }

  // ---------------- Gus + overlays ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const HUD = [];
  const hud = (text, sx, sy, frac, t0, t1, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.name = text; s.visible = false; HUD.push({ s, sx, sy, frac, t0, t1 }); return s; };
  const t7 = at(/^7|seven/i, T0(3), T0(3) + 2.2), t100 = at(/hundred|^100/i, T0(4), T0(4) + 2.6);
  const t9 = at(/^nine|^9/i, T0(12), T0(12) + 2.2), t10 = at(/^10|^ten/i, T0(12), T0(12) + 3.0), t70 = at(/^70|seventy/i, T0(12), T0(12) + 4.3);
  const t400 = at(/^400|four/i, T0(14), T0(14) + 1.2), t30 = at(/^30|thirty/i, T0(14), T0(14) + 3.6);
  const t1908 = at(/1908|nineteen/i, T0(16), T0(16) + 0.8), tTun = at(/tunnel/i, T0(16), T0(16) + 4.8);
  const t2253 = at(/^2|two/i, T0(17) + 0.8, T0(17) + 2.2), t1800 = at(/1,?800|eighteen/i, T0(17) + 2, T0(17) + 5.2);
  const t2008 = at(/2008|two/i, T0(18), T0(18) + 0.2);
  const BIG = 0.12, MID = 0.09;
  hud('MAX 7%', 0, 0.72, BIG, t7, T0(4));
  hud('7 m DOWN', 0, 0.72, MID, T0(4) + 0.6, T0(5));
  hud('EVERY 100 m', 0, -0.7, MID, t100, T0(5));
  hud('9 STONE ARCHES', 0, 0.72, MID, t9, t70 - 0.05);
  hud('10 m EACH', 0, -0.7, MID, t10, T0(13));
  hud('RADIUS 70 m', 0, 0.72, MID, t70, T0(13));
  hud('+400 m OF TRACK', 0, 0.72, MID, t400, T0(15));
  hud('≈ 30 m OF HEIGHT', 0, -0.7, MID, t30, T0(15));
  hud('!', 0.1, -0.62, 0.16, T0(10) + 0.8, T0(12), { color: '#ff4a2e', stroke: '#ffffff' });
  hud('1908', 0, 0.72, BIG, t1908, T0(17));
  hud('NO TUNNEL', 0, -0.7, MID, tTun, T0(17));
  hud('2,253 m', 0, 0.72, BIG, t2253, T0(18));
  hud('1,800 m DOWN TO TIRANO', 0, -0.7, 0.07, t1800, T0(18));
  hud('UNESCO WORLD HERITAGE', 0, 0.72, 0.075, T0(18) + 0.2, T0(19));
  hud('2008', 0, -0.7, BIG, t2008, T0(19));
  hud('BRUSIO SPIRAL VIADUCT', 0, 0.74, 0.075, T0(19) + 0.5, END + 1);
  hud('Bernina line · Switzerland · 1908', 0, 0.5, 0.045, T0(19) + 1.0, T0(20));
  const lblBrusio = kit.label(scene, 'BRUSIO', [START.x + 75, base(START.x + 75, ZN + 34) + 40, ZN + 34], 14); lblBrusio.name = 'brusio'; lblBrusio.visible = false;
  const warn = kit.label(scene, '!', [0, 0, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' }); warn.name = 'warn'; warn.visible = false;
  const bOne = kit.bubble(scene, 'One!', [0, 0, 0], 2.2); bOne.name = 'one'; bOne.visible = false;
  const bTwo = kit.bubble(scene, 'Two!?', [0, 0, 0], 2.2); bTwo.name = 'two'; bTwo.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bNext.name = 'next'; bNext.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const side = (u, off, up = 0) => { const p = P(u); return [p.x + p.hz * off, p.y + up, p.z - p.hx * off]; };   // +off = right of travel (outside of the loop)
  const pC = P(uUp), pL = P(uLow);
  const GUSU = uUp + 0.5, gusSeat = () => { const s = side(GUSU, 2.35, -0.6 + 1.0); return V3(s[0], s[1], s[2]); };

  // train paths over time
  const uNaive = t => {
    if (t < T0(1)) return 40 + 15 * t;
    if (t < T0(2)) return 40 + 15 * T0(1) + 9 * (t - T0(1));
    const s0 = 40 + 15 * T0(1) + 9 * D(1);
    const tt = t - T0(2); return s0 + 8 * tt + 3.2 * tt * tt;      // sliding, accelerating
  };
  const uReal = t => {
    if (t < T0(10)) return lerp(uB - 70, uLow + 30, prog(t, T0(9), D(9) + 0.15, ease.linear));
    if (t < T0(12)) return lerp(uUp - 62, uUp + 30, prog(t, T0(10), D(10) + D(11) + 0.1, ease.linear));
    if (t < T0(13)) return uA + 150 + 9 * (t - T0(12));
    if (t < T0(15)) return uA + 40 + 24 * (t - T0(13));
    if (t < T0(16)) { const k = (t - T0(15)) / D(15); return k < 0.3 ? lerp(uUp - 40, uUp + 50, k / 0.3) : k < 0.55 ? lerp(uUp + 50, uLow - 60, (k - 0.3) / 0.25) : lerp(uLow - 60, uLow + 60, (k - 0.55) / 0.45); }
    if (t < T0(18)) return 0;
    if (t < T0(19)) return uUp - 30 + 14 * (t - T0(18));
    return uUp - 40 + 11 * (t - T0(19));
  };
  const uB2 = t => t < T0(19) ? uB - 50 + 12 * (t - T0(18)) : uB - 90 + 10 * (t - T0(19));
  const uPass = t => t < T0(17) ? 230 + 14 * (t - T0(16)) : 345 + 17 * (t - T0(17));

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const real = t >= T0(7);
    terrA.visible = !real; terrB.visible = real;
    naiveTrack.visible = !real; nPoles.visible = !real;
    naiveTrack.userData.grow(t < T0(1) ? 0.42 : lerp(0.42, 1, prog(t, T0(1), D(1), ease.inOut)));
    [trackOff1, trackZone, trackOff2].forEach(g => (g.visible = real));
    if (real) growReal(prog(t, T0(7) + 0.1, D(7) + D(8) - 0.5, ease.inOut));
    poles.visible = t >= T0(9);
    // floating upper track wobbles until the viaduct arrives
    trackZone.position.y = t >= T0(10) && t < T0(12) + 0.6 ? Math.sin(t * 9) * 0.35 * (1 - prog(t, T0(12), 0.6)) : 0;

    // naive train S0-S6
    if (t < T0(7)) {
      const u = uNaive(t), slide = t >= T0(2) + 0.2;
      placeTrain(trainA, N, Math.min(u, NL - 1), slide ? 0.3 : null, slide && t < T0(5) ? 0.012 : 0, t);
    } else if (t >= T0(9) && t < T0(16) || t >= T0(18)) {
      const u = uReal(t), jit = t >= T0(10) && t < T0(12) ? 0.02 : 0;
      placeTrain(trainA, P, u, null, jit, t);
    } else if (t >= T0(16) && t < T0(18)) {
      placeTrain(trainA, Q, uPass(t));
    } else hideTrain(trainA);
    if (t >= T0(18)) placeTrain(trainB, P, uB2(t)); else hideTrain(trainB);

    // sparks under the sliding wheels (S2-S4)
    const sOn = t >= T0(2) + 0.3 && t < T0(5);
    sparks.forEach((m, i) => {
      m.visible = sOn; if (!sOn) return;
      const u = uNaive(t), ph = (t * 2.6 + i / sparks.length) % 1, car = i % 3, wx = (i % 2 ? 1.8 : CAR - 1.8);
      const p = N(u - car * (CAR + GAP) - wx);
      m.position.set(p.x - ph * 3.0, p.y + 0.25 + Math.sin(ph * Math.PI) * 1.0 * (0.5 + (i % 4) * 0.25), p.z + (i % 4 < 2 ? 0.7 : -0.7) * (1 + ph * 1.5));
    });

    // gradient triangle S4
    const tk = t >= T0(4) && t < T0(5) ? 1 : 0;
    kit.growRod(triH, tk * prog(t, T0(4) + 0.1, 0.8, ease.out));
    kit.growRod(triV, tk * prog(t, T0(4) + 0.7, 0.5, ease.out));
    kit.growRod(triS, tk * prog(t, T0(4) + 1.1, 0.6, ease.out));
    triM.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 8);

    // ghost switchbacks S5-S6
    zig.forEach((o, i) => kit.growRod(o, t >= T0(5) && t < T0(7) ? prog(t, T0(5) + 0.15 + i * 0.28, 0.45, ease.out) : 0));
    ghostM.emissiveIntensity = 0.4 + 0.4 * Math.max(0, Math.sin(t * 10));
    crossX.forEach(l => (l.visible = false));
    vis(lblBrusio, t, T0(6) + 1.1, T0(7)); if (lblBrusio.visible) pop(lblBrusio, t, T0(6) + 1.1);

    // viaduct spans rise one by one in S12
    spans.forEach((s, i) => {
      const t0 = T0(12) + 0.15 + i * 0.32, k = t < T0(12) ? 0 : prog(t, t0, 0.55, ease.back);
      s.g.visible = k > 0.001; s.g.scale.set(1, Math.max(0.001, k), 1);
    });
    // warning on the floating track
    warn.visible = false;
    // radius rod S12
    kit.growRod(rad, t >= t70 - 0.1 && t < T0(13) ? prog(t, t70 - 0.1, 0.6, ease.out) : 0); hub.visible = rad.visible;
    // lap tracer S14
    lap.visible = t >= T0(14) && t < T0(15);
    if (lap.visible) lap.count = Math.max(1, Math.round(lapList.length * prog(t, T0(14) + 0.1, 2.6, ease.inOut)));
    lapM.emissiveIntensity = 0.9 + 0.5 * Math.sin(t * 10);

    // Gus
    let gOn = false;
    if (t >= T0(2) - 0.1 && t < T0(4)) {          // lands on the sliding train roof
      gOn = true; gus.scale.setScalar(1.25); const u = uNaive(t), k = prog(t, T0(2) - 0.1, 0.8, ease.out);
      const roof = N(u - 4.5), a = V3(roof.x + 14, roof.y + 12, roof.z + 9), b = V3(roof.x, roof.y + 4.05, roof.z + 0.3);
      gus.position.copy(a.lerp(b, k)); gus.rotation.set(0, Math.PI + (t > T0(3) ? Math.sin(t * 9) * 0.35 : 0), t > T0(3) ? Math.sin(t * 13) * 0.12 : 0);
      gus.userData.flap(t, k < 0.98 || t > T0(3) + 0.2);
    } else if (t >= T0(15) && t < T0(16)) {       // the count
      gOn = true; gus.scale.setScalar(1.8); const s = gusSeat(); gus.position.copy(s);
      const k = (t - T0(15)) / D(15), look = k < 0.42 ? 0.0 : -0.9;
      gus.rotation.set(0, Math.atan2(pC.hx, pC.hz) + look + Math.sin(t * 7) * 0.15, k > 0.42 ? -0.25 : 0);
      gus.position.y += Math.abs(Math.sin(t * 10)) * 0.08; gus.userData.flap(t, (k > 0.2 && k < 0.3) || (k > 0.7 && k < 0.8));
    } else if (t >= T0(20) - 0.1) {               // flies onto the parapet
      gOn = true; gus.scale.setScalar(1.3); const k = prog(t, T0(20) - 0.1, 1.2, ease.out); const s = gusSeat();
      gus.position.copy(V3(s.x + 14, s.y + 9, s.z - 16).lerp(s, k)); gus.rotation.set(0, Math.atan2(pC.hx, pC.hz) + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const gp = gus.position;
    bOne.position.set(gp.x, gp.y + 2.6, gp.z); vis(bOne, t, T0(15) + 0.25 * D(15), T0(15) + 0.62 * D(15)); if (bOne.visible) pop(bOne, t, T0(15) + 0.25 * D(15));
    bTwo.position.set(gp.x, gp.y + 2.6, gp.z); vis(bTwo, t, T0(15) + 0.72 * D(15), T0(16)); if (bTwo.visible) pop(bTwo, t, T0(15) + 0.72 * D(15));
    bNext.position.set(gp.x, gp.y + 2.0, gp.z); vis(bNext, t, T0(20) + 1.0, 1e9); if (bNext.visible) pop(bNext, t, T0(20) + 1.0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  const NT = t => N(uNaive(t));
  const camGround = (x, z) => (Math.abs(x) < 320 && z > MS && z < MN ? berm(x, z) : base(x, z));
  const trainPos = (fn, u) => fn(u - CAR * 0.6);
  // S0 hook: low chase beside the rushing train through the village
  dir.follow(0, (t, u) => { const cx = START.x + 66 - 12 * t, g = N(cx - START.x), tl = N(uNaive(t) - 3 * (CAR + GAP) + 6), k = smooth(0.28, 0.62, u);
    const look = V3(cx - 30, g.y + 2.4, ZN - 1).lerp(V3(tl.x, tl.y + 2, tl.z), k); return { pos: [cx, g.y + 2.4, ZN + 5.0], look: look.toArray() }; });
  // S1 aerial: track unrolls down the valley
  dir.follow(T0(1), (t, u) => { const p = NT(t); return { pos: [p.x - 40 + 40 * u, p.y + 38 - 6 * u, p.z + 62 - 8 * u], look: [p.x + 60 + 40 * u, p.y - 4, p.z] }; });
  // S2-S3: Gus lands, wheels slide
  dir.follow(T0(2), (t, u) => { const p = N(uNaive(t) - 6); const k = smooth(0.12, 0.45, u); return { pos: [p.x + lerp(9, 5.5, k), p.y + lerp(7.5, 1.4, k), p.z + lerp(10, 5.8, k)], look: [p.x - 1, p.y + lerp(3.5, 0.8, k), p.z] }; });
  // S4: gradient triangle
  dir.add({ t0: T0(4), from: { pos: [TRX - 8, trY - 3, TRZ - 28], look: [TRX + 22, trY - 2, TRZ] }, to: { pos: [TRX + 92, trY + 1, TRZ - 24], look: [TRX + 101, trY - 4, TRZ] }, ease: ease.linear, push: 0, drift: 0.12 });
  // S5: switchbacks from above
  dir.add({ t0: T0(5), from: { pos: [zx0 - 70, 175, ZN - 150], look: [zx0 + 120, 0, ZN + 60] }, to: { pos: [zx0 + 30, 140, ZN - 140], look: [zx0 + 160, 0, ZN + 60] }, drift: 0.1 });
  // S6: the village of Brusio squeezed by the valley walls
  dir.add({ t0: T0(6), from: { pos: [START.x - 70, base(START.x, ZN) + 45, ZN - 95], look: [START.x + 90, base(START.x, ZN) + 8, ZN + 30] }, to: { pos: [START.x + 20, base(START.x, ZN) + 30, ZN - 80], look: [START.x + 120, base(START.x, ZN) + 4, ZN + 40] }, drift: 0.15 });
  // S7-S8: the line curls into a loop (aerial orbit)
  dir.add({ t0: T0(7), orbit: { center: [0, Y0 - 25, -25], radius: 175, radius2: 120, height: 125, height2: 80, a0: -0.35, a1: 1.05, lookY: 0 }, push: 0 });
  // S9: chase the train round the curve and under its own track
  dir.follow(T0(9), (t, u) => { const h = uReal(t), p = P(h - 34), q = P(h + 6); const x = p.x - p.hz * lerp(12, 8, u), z = p.z + p.hx * lerp(12, 8, u); return { pos: [x, Math.max(p.y + lerp(9, 6, u), camGround(x, z) + 4), z], look: [q.x, q.y + 2, q.z] }; });
  // S10-S11: close on the floating upper track
  dir.add({ t0: T0(10), from: { pos: side(uUp - 20, 22, -6), look: side(uUp + 6, 0, -2) }, to: { pos: side(uUp + 20, 16, -10), look: side(uUp + 8, 0, -3) }, push: 0.05, drift: 0.12 });
  // S12: the arches rise one by one
  { const m = P(uUp + 45); dir.add({ t0: T0(12), from: { pos: [m.x - 25, m.y - 4, m.z - 62], look: [m.x - 6, m.y - 10, m.z] }, to: { pos: [m.x + 62, m.y + 12, m.z - 46], look: [m.x - 12, m.y - 8, m.z + 12] }, ease: ease.linear, push: 0.08, drift: 0.1 }); }
  // S13-S14: fly through arch 5, then rise over the loop as the lap lights up
  { const s = spans[5], c = V3(s.mid.x, s.ybot + 1.6 + 4.2, s.mid.z), nx = s.mid.hz, nzz = -s.mid.hx;
    dir.follow(T0(13), (t, u) => {
      const k1 = smooth(0, 0.17, u), k2 = smooth(0.1, 0.36, u);
      const a = V3(c.x + nx * 30, c.y + 0.5, c.z + nzz * 30), b = V3(c.x - nx * 30, c.y + 3, c.z - nzz * 30), top = V3(-40, Y0 + 85, -170);
      const hp = P(uReal(t) - 10), pos = a.clone().lerp(b, k1).lerp(top, k2), look = V3(c.x - nx * 60, c.y, c.z - nzz * 60).lerp(V3(hp.x, hp.y, hp.z), smooth(0.08, 0.3, u)).lerp(V3(0, Y0 - 25, 0), smooth(0.55, 0.95, u));
      return { pos: pos.toArray(), look: look.toArray() }; }); }
  // S15: Gus counts trains — start close on Gus, pull back to frame the arch below
  dir.follow(T0(15), (t, u) => { const g = gusSeat(), k = smooth(0.35, 0.7, u); const o = V3(pC.hz, 0, -pC.hx);
    const near = g.clone().addScaledVector(o, 9).add(V3(-pC.hx * 3, 1.5, -pC.hz * 3)), far = g.clone().addScaledVector(o, 40).add(V3(-pC.hx * 6, -8, -pC.hz * 6));
    const pos = near.lerp(far, k), look = g.clone().add(V3(0, 1.9, 0)).lerp(V3(pL.x, g.y - 8, pL.z), k);
    return { pos: pos.toArray(), look: look.toArray() }; });
  // S16: over the open pass; S17: down toward Italy
  dir.follow(T0(16), (t, u) => { const tt = t - T0(16), c = Q(uPass(T0(16)) + 60 - 10 * tt), h = Q(uPass(t) - 3 * (CAR + GAP) + 8), k = smooth(0.3, 0.6, u);
    const pos = V3(c.x, c.y + 2.6 + 4 * u, c.z - 6.5), look = V3(c.x - 30, c.y + 2.5, c.z + 1).lerp(V3(h.x, h.y + 2, h.z), k); return { pos: pos.toArray(), look: look.toArray() }; });
  dir.follow(T0(17), (t, u) => { const p = Q(uPass(t)), k = smooth(0, 1, u);
    const pos = V3(p.x + 12, p.y + 4, p.z - 9).lerp(V3(p.x - 45, p.y + 75, p.z - 60), k), look = V3(p.x - 4, p.y + 1.5, p.z).lerp(V3(p.x + 150, p.y - 120, p.z + 120), smooth(0.1, 0.9, u)); return { pos: pos.toArray(), look: look.toArray() }; });
  // S18: UNESCO orbit around the loop with two trains
  dir.add({ t0: T0(18), orbit: { center: [10, Y0 - 22, -20], radius: 150, radius2: 120, height: 55, height2: 45, a0: 2.6, a1: 1.7, lookY: 0 }, push: 0 });
  // S19: golden hero sweep
  dir.add({ t0: T0(19), from: { pos: [175, Y0 + 42, -215], look: [0, Y0 - 15, -40] }, to: { pos: [52, Y0 - 4, -110], look: [pC.x, pC.y - 6, pC.z] }, ease: ease.linear, push: 0, drift: 0.35 });
  // S20: Gus lands on the parapet as the train loops
  dir.follow(T0(20), (t, u) => { const g = gus.position, o = V3(pC.hz, 0, -pC.hx).applyAxisAngle(V3(0, 1, 0), lerp(-0.9, 0.5, u)); const r = lerp(16, 9, u); return { pos: [g.x + o.x * r, g.y + lerp(4, 2.2, u), g.z + o.z * r], look: [g.x, g.y + 1.4, g.z] }; });

  dir.punch([T0(2), t7, t100, T0(7), T0(11), t9, t10, t70, t400, t30, T0(15) + 0.25 * D(15), T0(15) + 0.72 * D(15), t1908, t2253, t1800, t2008, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + band avoidance after the camera is placed; sun follows the camera target
  const _f = new THREE.Vector3();
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    [warn, bOne, bTwo, bNext, lblBrusio, ...crossX].forEach(s => avoidBand(cam, s, 0.40, 0.60));
    cam.getWorldDirection(_f); const fx = cam.position.x + _f.x * 40, fz = cam.position.z + _f.z * 40, fy = cam.position.y - 20;
    const gk = prog(t, T0(19) - 0.3, 1.6);
    sun.target.position.set(fx, fy, fz); sun.position.set(fx + 120 + 120 * gk, fy + 200 - 140 * gk, fz + 140); sun.target.updateMatrixWorld();
  });

  // framing check for close shots (logs only)
  { const occ = [terrB, ...allViaductMeshes];
    spans.forEach(s => (s.g.visible = true)); terrB.visible = true; scene.updateMatrixWorld(true);
    const g = gusSeat(), o = V3(pC.hz, 0, -pC.hx);
    const checks = { gusNear: [g.clone().addScaledVector(o, 9).add(V3(-pC.hx * 3, 1.5, -pC.hz * 3)), g], vpToArch: [V3(VP[0], base(VP[0], VP[1]) + 2, VP[1]), V3(pL.x, pL.y + 2, pL.z)] };
    for (const [k, [a, b]] of Object.entries(checks)) if (!kit.isClear(occ, a.toArray(), b.toArray(), 1.0)) console.error(`FRAMING blocked: ${k}`);
    spans.forEach(s => (s.g.visible = false)); terrB.visible = false; }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  spans.forEach((s, i) => sfx.push({ t: T0(12) + 0.15 + i * 0.32 + 0.3, type: 'thud' }));
  sfx.push({ t: T0(6) + 0.5, type: 'ding' }, { t: T0(10) + 0.8, type: 'ding' }, { t: T0(15) + 0.25 * D(15), type: 'pop' }, { t: T0(15) + 0.72 * D(15), type: 'pop' }, { t: T0(20) + 1.0, type: 'pop' }, { t: T0(6) + 1.1, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`brusio: plane ${cf.map(v => v.toFixed(3)).join(',')} uUp ${uUp.toFixed(1)} uLow ${uLow.toFixed(1)} clearance ${(GR * (uLow - uUp)).toFixed(1)} m, trees ${crowns.length}, houses ${occupied.length}`);
  return { director: dir, update, sfx };
}

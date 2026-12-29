// Kawazu-Nanadaru Loop Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): a valley running along +x. A plateau (y = 50) ends in a steep step between x = -125 and
// x = -55 (the 45 m drop, with seven little falls on the river at z ~ 62). The spiral is centred on (0, 0):
// entry straight along z = -44 from x = -260, two loops (plan radius 44 -> 36, so the coil is a corkscrew),
// exit straight along z = -36 into a tunnel portal at x ~ 288. Road falls 45 m over 1,064 m.
import { withFollow, placeHud, headPivot, terrain, inst, setInst } from './lib.js';
const CAMCHECK = false, GUSCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- the road: entry straight, two-turn corkscrew, exit straight ----------------
  const L = 1064, YTOP = 54, G = 45 / L, LIN = 260, RA = 44, RB = 36, TURN = 4 * Math.PI;
  const kR = (RA - RB) / TURN;                               // R(th) = RA - kR * th
  const sOf = th => RA * th - kR * th * th / 2;
  const LH = sOf(TURN), LOUT = L - LIN - LH;
  const thOf = s => (RA - Math.sqrt(RA * RA - 2 * kR * s)) / kR;
  function P(u) {
    let x, z, hx, hz, th = null;
    if (u < LIN) { x = -(LIN - u); z = -RA; hx = 1; hz = 0; }
    else if (u < LIN + LH) { th = thOf(u - LIN); const R = RA - kR * th; x = R * Math.sin(th); z = -R * Math.cos(th); hx = Math.cos(th); hz = Math.sin(th); }
    else { x = u - LIN - LH; z = -RB; hx = 1; hz = 0; }
    return { x, y: YTOP - G * u, z, hx, hz, th };
  }
  const right = p => [-p.hz, p.hx];                          // right of travel (for the spiral: toward the centre)
  const U_LOOP1 = LIN + sOf(2 * Math.PI);                    // end of the first turn

  // ---------------- terrain ----------------
  const zr = x => 62 + 5 * Math.sin(x / 45);                 // river centre line
  const F = x => x < -125 ? 50 : x < -55 ? 50 * (1 - sm(-125, -55, x)) : -0.025 * (x + 55);
  const STEPS = [0, 1, 2, 3, 4, 5, 6, 7].map(k => -125 + k * 10);   // 7 falls between these 8 marks
  const bed = x => { if (x <= STEPS[0] || x > STEPS[7]) return F(x) - 1.4; const k = STEPS.findIndex(s => s >= x); return F(STEPS[k]) - 1.4; };
  const nz = (x, z) => Math.sin(x * 0.031 + z * 0.017) * 0.6 + Math.sin(x * 0.013 - z * 0.029) * 0.9 + Math.sin(x * 0.071 + z * 0.053) * 0.35;
  const portalX = 288;
  function base(x, z) {
    let y = F(x) + nz(x, z) * 0.5;
    const d = Math.abs(z - 10), W = 80;
    if (d > W) { const e = d - W; y += e * 1.15 + nz(x * 1.6, z * 1.3) * Math.min(1, e / 25) * 7 + 140 * sm(120, 320, d); }
    if (x < -300) y += (-300 - x) * 0.5;
    y += 44 * sm(portalX - 6, portalX + 4, x) * (1 - sm(5, 30, z));                       // spur with the tunnel
    if (x > portalX + 4) y += (x - portalX - 4) * 0.25 * (1 - sm(5, 30, z));
    const dr = Math.abs(z - zr(x));
    if (dr < 8 && x < portalX + 200) y = Math.min(y, bed(x) + Math.max(0, dr - 4.0) * 2.2);
    return y;
  }
  // road cuts: the plateau approach and the tunnel approach sit on the ground
  function ground(x, z) {
    let y = base(x, z);
    if (x < -118) { const dd = Math.abs(z + RA), ry = YTOP - G * (x + LIN) - 0.25; const w = 1 - sm(5, 14, dd); y = lerp(y, ry, w); }
    if (x > portalX - 40 && x < portalX + 2) { const dd = Math.abs(z + RB); if (dd < 7) y = Math.min(y, YTOP - G * (x + LIN + LH) - 1.6 + Math.max(0, dd - 4.5) * 2); }
    return y;
  }
  const cols = { g1: new THREE.Color(0x8cc16b), g2: new THREE.Color(0x7db55f), forest: new THREE.Color(0x5f9452), rock: new THREE.Color(0x9a8f82), scar: new THREE.Color(0xb59a78), bedc: new THREE.Color(0x7f8d8f) };
  const colorFn = (c, y, sl, x, z) => {
    const dr = Math.abs(z - zr(x));
    if (dr < 5.5) c.copy(cols.bedc);
    else if (x > -127 && x < -53 && Math.abs(z - 10) < 80 && sl > 0.55) c.copy(Math.abs(z + 2) < 34 ? cols.scar : cols.rock);
    else if (y > 150) c.set(0xa0a7a0);
    else if (sl > 1.3) c.copy(cols.rock);
    else if (Math.abs(z - 10) > 82) c.copy(cols.forest);
    else c.copy((Math.floor(x / 17) + Math.floor(z / 13)) % 2 ? cols.g1 : cols.g2);
  };
  const PATCH = [-300, -95, 360, 125];
  const inPatch = (x, z) => sm(0, 10, Math.min(x - PATCH[0], PATCH[2] - x, z - PATCH[1], PATCH[3] - z));
  terrain(scene, [-900, -700, 1100, 700], 12, (x, z) => ground(x, z) - 4 * inPatch(x, z), colorFn);
  const terr = terrain(scene, PATCH, 3, ground, colorFn);

  // river surface, falls, foam
  const waterM = kit.mat(0x6fb3d2, { roughness: 0.25 }), fallM = kit.mat(0xf2f8fb, { emissive: 0xffffff, emissiveIntensity: 0.25 }), foamM = kit.mat(0xffffff);
  const surf = x => bed(x) + 0.75;
  { const list = []; for (let x = -420; x < portalX + 160; x += 5) { const a = x, b = x + 5, za = zr(a), zb = zr(b); list.push({ p: [(a + b) / 2, Math.min(surf(a), surf(b - 0.01)), (za + zb) / 2], s: [5.3, 0.25, 9.5], r: -Math.atan2(zb - za, 5) }); } inst(scene, waterM, list, null, false); }
  const falls = [];
  for (let k = 0; k < 7; k++) { const x = STEPS[k], top = surf(x - 0.1), bot = surf(x + 0.1); const m = kit.box(scene, [0.8, top - bot + 0.4, 8.5], 0, [x, bot - 0.2, zr(x)], { material: fallM }); m.castShadow = false; falls.push({ x, top, bot }); }
  const foam = []; for (let i = 0; i < 84; i++) { const m = kit.box(scene, [0.5, 0.5, 0.5], 0, [0, 0, 0], { material: foamM }); m.castShadow = false; foam.push({ m, k: i % 7, ph: (i * 0.137) % 1, dz: ((i * 37) % 9) - 4 }); }
  on(t => foam.forEach(f => { const fl = falls[f.k], ph = (f.ph + t * 1.1) % 1; f.m.position.set(fl.x + 0.5 + ph * 2.5, lerp(fl.top + 0.2, fl.bot + 0.3, Math.min(1, ph * 1.6)), zr(fl.x) + f.dz * 0.9); f.m.scale.setScalar(0.5 + ph); }));

  // ---------------- road deck (instanced, ordered along u) ----------------
  const DS = 2, NS = Math.ceil(L / DS);
  const asphaltM = kit.mat(0x5d6168), girderM = kit.mat(0xd8d2c6), parM = kit.mat(0xeeeae2), lineM = kit.mat(0xffffff);
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const deckParts = [
    { m: inst(scene, asphaltM, [], boxG, true, NS), s: [DS + 0.08, 0.5, 7.4], lat: 0, dy: -0.25 },
    { m: inst(scene, girderM, [], boxG, true, NS), s: [DS + 0.08, 1.4, 4.2], lat: 0, dy: -1.15 },
    { m: inst(scene, parM, [], boxG, true, NS), s: [DS + 0.08, 1.0, 0.38], lat: 3.5, dy: 0.5 },
    { m: inst(scene, parM, [], boxG, true, NS), s: [DS + 0.08, 1.0, 0.38], lat: -3.5, dy: 0.5 },
    { m: inst(scene, lineM, [], boxG, false, NS), s: [1.1, 0.04, 0.2], lat: 0, dy: 0.02, dash: true },
  ];
  const samp = []; for (let i = 0; i < NS; i++) samp.push({ i, u: i * DS + DS / 2, ...P(i * DS + DS / 2) });
  const STUB = 134;                                         // the old plateau road that already exists
  const PITCH = -Math.atan(G);
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  // deck state: grow (u limit), sag (0..1 toward the ground), unroll (0..1 into a straight line at y = 66)
  const deckState = { grow: L, sag: 0, unroll: 0 };
  function deckPose(s, st = deckState) {
    let x = s.x, y = s.y, z = s.z, yaw = Math.atan2(-s.hz, s.hx), pitch = PITCH;
    if (st.sag > 0 && s.u > STUB && s.u < L - 30) { const k = st.sag * sm(STUB, STUB + 60, s.u); y = lerp(y, Math.max(ground(x, z), -1) + 1.0 + 0.3 * Math.sin(s.u * 0.05), k); pitch = lerp(pitch, 0, k); }
    if (st.unroll > 0) {
      const k = ease.inOut(clamp(st.unroll * 1.7 - 0.7 * s.u / L));
      x = lerp(x, -LIN + s.u, k); z = lerp(z, -RA, k); y = lerp(y, 66, k); yaw = yaw + angDiff(yaw, 0) * k; pitch = lerp(pitch, 0, k);
    }
    return { x, y, z, yaw, pitch, hx: Math.cos(yaw), hz: -Math.sin(yaw) };
  }
  let lastDeckKey = '';
  function updateDeck() {
    const key = `${deckState.grow.toFixed(1)}|${deckState.sag.toFixed(3)}|${deckState.unroll.toFixed(3)}`;
    if (key === lastDeckKey) return; lastDeckKey = key;
    let n = 0;
    for (const s of samp) {
      if (s.u - DS / 2 > deckState.grow) break;
      const q = deckPose(s), rx = -q.hz, rz = q.hx;
      for (const part of deckParts) {
        if (part.dash && s.i % 2) { setInst(part.m, n, 0, -999, 0, 0.001, 0.001, 0.001); continue; }
        setInst(part.m, n, q.x + rx * part.lat, q.y + part.dy, q.z + rz * part.lat, part.s[0], part.s[1], part.s[2], q.yaw, q.pitch);
      }
      n++;
    }
    for (const part of deckParts) { part.m.count = n; part.m.instanceMatrix.needsUpdate = true; part.m.computeBoundingSphere(); }
  }
  // barrier where the plateau road ends (before the bridge exists)
  const barrier = new THREE.Group(); scene.add(barrier);
  { const p = P(STUB); barrier.position.set(p.x + 1, p.y, p.z); for (let k = -2; k <= 2; k++) kit.box(barrier, [0.6, 1.2, 1.3], k % 2 ? 0xf2f2f2 : 0xe8402f, [0, 0, k * 1.35]); kit.box(barrier, [0.3, 1.6, 0.3], 0x444444, [0, 0, 3.4]); kit.box(barrier, [0.3, 1.6, 0.3], 0x444444, [0, 0, -3.4]); }

  // tunnel portal at the bottom end
  { const g = new THREE.Group(); const y = YTOP - G * (portalX + LIN + LH); g.position.set(portalX, y, -RB); scene.add(g);
    kit.box(g, [3, 2, 14], 0xcfc9bd, [0, 7.2, 0]); kit.box(g, [3, 7.4, 2.6], 0xcfc9bd, [0, -0.3, 5.7]); kit.box(g, [3, 7.4, 2.6], 0xcfc9bd, [0, -0.3, -5.7]);
    kit.box(g, [1, 7, 8.8], 0x1d2024, [1.3, 0, 0]); }

  // ---------------- piers (placed on the finished geometry, avoiding the decks below) ----------------
  const piers = [];
  { const lowerConflict = (px, pz, yT) => samp.some(s => {
      if (s.y > yT - 2.5) return false;
      const dx = px - s.x, dz = pz - s.z, lon = dx * s.hx + dz * s.hz, lat = -dx * s.hz + dz * s.hx;
      return Math.abs(lon) < 1.6 && Math.abs(lat) < 3.7 + 1.4;
    });
    for (let u = STUB + 14; u < L - 22; u += 25) {
      const p = P(u), yT = p.y - 1.85, [rx, rz] = right(p);
      for (const off of [0, -2.5, 2.5]) {
        const px = p.x + rx * off, pz = p.z + rz * off, gy = base(px, pz);
        if (yT - gy < 3) break;
        if (lowerConflict(px, pz, yT)) continue;
        piers.push({ u, x: px, z: pz, yB: gy - 1, yT, off, yaw: Math.atan2(-p.hz, p.hx) });
        break;
      }
    }
  }
  const colGeo = new THREE.CylinderGeometry(1.15, 1.35, 1, 10); colGeo.translate(0, 0.5, 0);
  const pierM = kit.mat(0xd3cdc1), capM = kit.mat(0xc6bfb2);
  const pierCols = inst(scene, pierM, [], colGeo, true, piers.length), pierCaps = inst(scene, capM, [], boxG, true, piers.length);
  function setPiers(kf) {
    piers.forEach((p, i) => {
      const k = Math.max(0.001, kf(p, i)), h = (p.yT - p.yB) * k;
      setInst(pierCols, i, p.x, p.yB, p.z, 1, h, 1);
      const cx = p.x + (-Math.sin(-p.yaw)) * 0, capOff = -p.off * 0.45;
      const rr = [Math.sin(p.yaw), Math.cos(p.yaw)];          // right vector from yaw
      setInst(pierCaps, i, p.x + rr[0] * capOff, p.yB + h - 0.45, p.z + rr[1] * capOff, 2.6, 0.9, Math.abs(p.off) > 0 ? 5.6 : 4.6, p.yaw);
    });
    pierCols.instanceMatrix.needsUpdate = true; pierCaps.instanceMatrix.needsUpdate = true; pierCols.computeBoundingSphere(); pierCaps.computeBoundingSphere();
  }
  pierCols.count = pierCaps.count = piers.length;
  setPiers(() => 1);

  // ---------------- old hairpin road + naive ramp + ghost hairpins ----------------
  const xOfH = h => { let a = -125, b = -55; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (F(m) > h) a = m; else b = m; } return (a + b) / 2; };
  const legs = [];
  for (let i = 0; i < 5; i++) { const h0 = 50 - 10 * i, h1 = h0 - 10, za = i % 2 ? 22 : -30, zb = i % 2 ? -30 : 22; legs.push({ xa: xOfH(h0) - (i === 0 ? 6 : 0), xb: xOfH(h1) + (i === 4 ? 6 : 0), za, zb }); }
  const oldSegs = [];
  legs.forEach((lg, li) => { const n = 12; for (let k = 0; k < n; k++) {
    const a = k / n, b = (k + 1) / n, xa = lerp(lg.xa, lg.xb, a), xb = lerp(lg.xa, lg.xb, b), za = lerp(lg.za, lg.zb, a), zb = lerp(lg.za, lg.zb, b);
    const ya = base(xa, za) + 0.35, yb = base(xb, zb) + 0.35, len = Math.hypot(xb - xa, yb - ya, zb - za), hl = Math.hypot(xb - xa, zb - za);
    oldSegs.push({ p: [(xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2], len, yaw: Math.atan2(-(zb - za), xb - xa), pitch: Math.atan2(yb - ya, hl), li, k, a: [xa, ya, za], b: [xb, yb, zb] }); } });
  const oldM = kit.mat(0x6b6e73);
  const oldRoad = inst(scene, oldM, oldSegs.map(s => ({ p: s.p, s: [s.len + 0.3, 0.5, 5], r: s.yaw, rz: s.pitch })), boxG);
  const ghostM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6 });
  const ghosts = oldSegs.map(s => { const r = kit.rod(scene, [s.a[0], s.a[1] + 1.2, s.a[2]], [s.b[0], s.b[1] + 1.2, s.b[2]], 0.7, 0, { material: ghostM }); r.visible = false; return r; });
  // naive straight ramp down the step face (z = -10)
  const RZ = -10, rampSegs = [];
  for (let x = -131; x < -50; x += 3) { const ya = base(x, RZ) + 0.35, yb = base(x + 3, RZ) + 0.35; rampSegs.push({ p: [x + 1.5, (ya + yb) / 2, RZ], s: [Math.hypot(3, yb - ya) + 0.25, 0.5, 7], rz: Math.atan2(yb - ya, 3) }); }
  const ramp = inst(scene, asphaltM, rampSegs, boxG); ramp.visible = false;
  const rampLine = inst(scene, lineM, rampSegs.filter((s, i) => i % 2 === 0).map(s => ({ p: [s.p[0], s.p[1] + 0.27, RZ], s: [1.4, 0.05, 0.22], rz: s.rz })), boxG, false); rampLine.visible = false;

  // rocks (earthquake slide, trickle under the piers)
  const rocks = []; const rR = rng(11);
  const rockGeo = new THREE.IcosahedronGeometry(1, 0), rockM = kit.mat(0x8d8378);
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(rockGeo, rockM); m.castShadow = true; m.visible = false; scene.add(m); rocks.push({ m, z: -34 + rR() * 60, d: rR(), s: 0.7 + rR() * 1.6, sp: 0.7 + rR() * 0.6 }); }
  const placeRock = (r, k) => { const x = lerp(-132, -45, k), y = base(x, r.z) + r.s * 0.7; r.m.position.set(x, y, r.z); r.m.scale.setScalar(r.s); r.m.rotation.set(k * 9, k * 4, k * 7); };

  // ---------------- context: town, trees, people, vehicles ----------------
  const occupied = [];
  const freeAt = (x, z, r) => {
    if (Math.hypot(x, z) < 56 + r) return false;
    if (x < 0 && Math.abs(z + RA) < 10 + r) return false;
    if (x > -10 && x < portalX + 10 && Math.abs(z + RB) < 10 + r) return false;
    if (Math.abs(z - zr(x)) < 9 + r) return false;
    if (x > -180 && x < -40 && z > -52 && z < 36) return false;
    for (const o of occupied) if (Math.hypot(o[0] - x, o[1] - z) < r + o[2] + 1.5) return false;
    return true;
  };
  const roofM = kit.mat(0x4d5560), roofM2 = kit.mat(0x6a5a50);
  const house = (x, z, w, d, h, c, ry) => {
    const y = Math.min(ground(x - w / 2, z), ground(x + w / 2, z), ground(x, z - d / 2), ground(x, z + d / 2));
    const g = new THREE.Group(); g.position.set(x, y - 0.5, z); g.rotation.y = ry; scene.add(g);
    kit.box(g, [w, h + 0.5, d], c, [0, 0, 0]);
    for (let xx = -w / 2 + 1.4; xx < w / 2 - 0.8; xx += 2.4) kit.box(g, [1.1, 1.0, d + 0.08], 0x3b4652, [xx + 0.5, h * 0.45, 0], { roughness: 0.3 });
    const rf = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1, 4), occupied.length % 3 ? roofM : roofM2); rf.rotation.y = Math.PI / 4; rf.scale.set(w * 1.1, h * 0.55, d * 1.1); rf.position.y = h + 0.5 + h * 0.27; rf.castShadow = true; g.add(rf);
    occupied.push([x, z, Math.max(w, d) / 2]);
  };
  const rh = rng(21);
  for (let n = 0; n < 900 && occupied.length < 44; n++) {
    const x = 70 + rh() * 230, z = (rh() < 0.65 ? 40 + rh() * 48 : -78 + rh() * 26), w = 7 + rh() * 6, d = 6 + rh() * 4;
    if (Math.abs(z - 10) > 84) continue;
    if (!freeAt(x, z, Math.max(w, d) / 2)) continue;
    house(x, z, w, d, 3.5 + rh() * 3.5, [0xf3eee4, 0xe9dfcf, 0xdcd3c3, 0xf6f2ea][n % 4], (rh() - 0.5) * 0.3);
  }
  for (let n = 0; n < 300 && occupied.length < 54; n++) {             // a few inns on the plateau
    const x = -290 + rh() * 150, z = -20 + rh() * 60, w = 8 + rh() * 6, d = 7 + rh() * 4;
    if (!freeAt(x, z, Math.max(w, d) / 2)) continue; house(x, z, w, d, 4 + rh() * 3, [0xf3eee4, 0xe3cfae][n % 2], (rh() - 0.5) * 0.3);
  }
  // trees: cedars on the slopes and plateau, blossom trees along the river
  const tr = rng(33), crowns = [], trunks = [], blos = [];
  for (let n = 0; n < 14000 && crowns.length < 1700; n++) {
    const x = -520 + tr() * 1050, z = -260 + tr() * 520;
    if (!freeAt(x, z, 1.5)) continue;
    const y = ground(x, z), sl = (Math.abs(ground(x + 3, z) - y) + Math.abs(ground(x, z + 3) - y)) / 3;
    if (sl > 1.6 || y > 170) continue;
    const valley = Math.abs(z - 10) < 80 && x > -55;
    if (valley && tr() < 0.75) continue;
    const s = 1.0 + tr() * 1.1;
    crowns.push({ p: [x, y + 1.0 * s + 3.0 * s, z], s: [s, s * (1 + tr() * 0.5), s], r: tr() * 3 }); trunks.push({ p: [x, y + 0.6 * s, z], s: [s, s, s] });
  }
  for (let x = -320; x < 280; x += x < -110 ? 4 : 6) for (const sd of [-1, 1]) { const z = zr(x) + sd * (9.5 + tr() * 5); if (tr() < (x < -110 ? 0.1 : 0.35) || !freeAt(x, z, 0.5) && Math.abs(z - zr(x)) < 9) continue; const y = ground(x, z), s = 0.8 + tr() * 0.5; blos.push({ p: [x, y + 2.6 * s, z], s: [1.6 * s, 1.3 * s, 1.6 * s], r: tr() * 3 }); trunks.push({ p: [x, y + 0.8 * s, z], s: [s, 1.4 * s, s] }); }
  inst(scene, kit.mat(0x3f7046), crowns, new THREE.ConeGeometry(1.7, 6, 6));
  inst(scene, kit.mat(0xf3b3c6), blos, new THREE.IcosahedronGeometry(1, 0));
  inst(scene, kit.mat(0x8a6a4a), trunks, new THREE.CylinderGeometry(0.25, 0.3, 1.2, 5));
  // hikers on the waterfall trail (north bank) + a lookout crowd on the plateau edge
  const hikers = []; const rp = rng(4);
  for (let i = 0; i < 26; i++) { const p = kit.person(scene, [0, 0, 0]); hikers.push({ p, x0: -150 + rp() * 300, v: (rp() < 0.5 ? -1 : 1) * (1.1 + rp() * 0.6), o: 10.5 + rp() * 1.5 }); }
  on(t => hikers.forEach(h => { const x = -150 + (((h.x0 + 150) + h.v * t) % 300 + 300) % 300, z = zr(x) + h.o; h.p.position.set(x, ground(x, z) + Math.abs(Math.sin(t * 7 + h.x0)) * 0.08, z); h.p.rotation.y = h.v > 0 ? 0 : Math.PI; }));
  const fans = kit.crowd(scene, 16, [-150, 28, -136, 36], 0, 23);
  fans.forEach(p => (p.position.y = ground(p.position.x, p.position.z)));
  on(t => fans.forEach((p, i) => (p.position.y = ground(p.position.x, p.position.z) + Math.abs(Math.sin(t * 5 + i * 1.3)) * 0.12)));
  // cars on the valley-floor street
  const streetZ = 36, streetCars = [];
  for (let i = 0; i < 8; i++) { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0); streetCars.push({ c, x0: i * 47, v: i % 2 ? 9 : -8, lane: i % 2 ? -1.4 : 1.4 }); }
  kit.box(scene, [260, 0.3, 6.5], 0x7b7e83, [180, -5.3, streetZ]);
  on(t => streetCars.forEach(o => { const x = 60 + (((o.x0 + o.v * t) % 240) + 240) % 240, z = streetZ + o.lane; o.c.position.set(x, Math.max(ground(x, z), -5.1), z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));

  // vehicles on the loop bridge
  const busM = [kit.mat(0xf1ead8), kit.mat(0x5f9e7a), kit.mat(0x2d3a46, { roughness: 0.3 }), kit.mat(0x222222)];
  function makeBus() {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [10, 2.6, 2.5], 0, [0, 0.55, 0], { material: busM[0] });
    kit.box(g, [10.05, 0.5, 2.55], 0, [0, 1.0, 0], { material: busM[1] });
    kit.box(g, [8.6, 0.9, 2.56], 0, [-0.4, 2.05, 0], { material: busM[2] });
    kit.box(g, [0.1, 1.2, 2.2], 0, [5.02, 1.7, 0], { material: busM[2] });
    for (const x of [-3.3, 3.3]) for (const z of [-1.15, 1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), busM[3]); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); }
    return g;
  }
  const veh = [];
  for (let i = 0; i < 22; i++) { const bus = i % 5 === 2; const g = bus ? makeBus() : kit.car(scene, [0, 0, 0], style.PALETTE.cars[(i * 3) % 7], 0); veh.push({ g, u0: (i * 211) % L, v: (i % 2 ? 1 : -1) * (bus ? 8.5 : 10.5 + (i % 3)), bus }); }
  const hero = { g: kit.car(scene, [0, 0, 0], 0xe86a5c, 0) };
  const placeVeh = (g, u, dirSign, laneOff = 1.8) => {
    const p = P(u), [rx, rz] = right(p), lat = dirSign > 0 ? -laneOff : laneOff;
    g.position.set(p.x + rx * lat, p.y, p.z + rz * lat);
    g.rotation.set(0, Math.atan2(-p.hz, p.hx) + (dirSign > 0 ? 0 : Math.PI), dirSign > 0 ? PITCH : -PITCH);
  };
  // bus for the naive ramp (S3)
  const rampBus = makeBus(); rampBus.visible = false;
  { const rs = rng(71), list = []; for (let n = 0; n < 2000 && list.length < 380; n++) { const x = -128 + rs() * 76, z = -62 + rs() * 120; if (Math.abs(z - RZ) < 5.5 || Math.abs(z - zr(x)) < 7) continue; const sc = 0.4 + rs() * rs() * 2.2; list.push({ p: [x, base(x, z) + sc * 0.3, z], s: [sc * 1.3, sc, sc * 1.1], r: rs() * 3, rx: rs() }); }
    for (let n = 0; n < 160; n++) { const x = -330 + rs() * 380, z = zr(x) + (rs() - 0.5) * 7; const sc = 0.4 + rs() * 0.9; list.push({ p: [x, bed(x) + 0.6, z], s: [sc * 1.3, sc, sc], r: rs() * 3 }); }
    inst(scene, kit.mat(0x9b9288), list, new THREE.IcosahedronGeometry(1, 0)); }

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, opts) => kit.label(scene, text, [0, 0, 0], 1, opts);
  const YEL = '#ffd34a', ORG = '#ff8a3d', RED = '#ff4a2e';
  const t45 = at(/^45|forty/i, 0, 1.8), t1978 = at(/1978|nineteen/i, T0(1), T0(1) + 0.1), t80 = at(/^80|eighty/i, T0(6), T0(6) + 1.4);
  const t1064 = at(/1064|thousand/i, T0(11), T0(11) + 2.8), t1981 = at(/1981|nineteen/i, T0(14), T0(14) + 1.9), tAward = at(/award/i, T0(14), T0(14) + 4.6);
  const tTwo = at(/^two/i, T0(8), T0(8) + 2.6), tSteep = at(/steep/i, T0(3), T0(3) + 3.6), tGround = at(/ground/i, T0(9), T0(9) + 2.6);
  const tPiers = at(/piers/i, T0(10), T0(10) + 2.4), tSpins = at(/spins/i, T0(13), T0(13) + 1.4), tFeet = at(/feet/i, T0(13), T0(13) + 3.4);
  const Y1 = 1.18, Y2 = 0.86;
  H(lbl('45 m', { color: YEL }), t45, T0(1), 0, Y1, 0.13);
  H(lbl('1978', { color: ORG }), t1978, T0(2), 0, Y1, 0.13);
  H(lbl('TOO STEEP', { color: RED, stroke: '#ffffff' }), tSteep, T0(4), 0, Y1, 0.1);
  H(lbl('X', { color: RED, stroke: '#ffffff' }), T0(4) + 2.7, T0(5), 0, Y1, 0.16);
  H(lbl('80 m', { color: YEL }), t80, T0(7), 0, Y1, 0.13);
  H(lbl('TOO HIGH', { color: ORG }), T0(7) + 0.3, T0(7) + 1.7, 0, Y1, 0.1);
  H(lbl('+ LOOP 2', { color: YEL }), T0(7) + 1.8, T0(8), 0, Y1, 0.1);
  H(lbl('2 LOOPS', { color: YEL }), tTwo, T0(9), 0, Y1, 0.11);
  H(lbl('!', { color: RED, stroke: '#ffffff' }), tGround, T0(10), 0, Y1, 0.16);
  H(lbl('TALL PIERS', { color: YEL }), tPiers, T0(11), 0, Y1, 0.1);
  H(lbl('1,064 m', { color: YEL }), t1064, T0(12), 0, Y1, 0.13);
  H(kit.bubble(scene, 'Easy.', [0, 0, 0], 1), T0(12) + 1.3, T0(13), 0.05, 0.95, 0.1);
  H(kit.bubble(scene, 'Two loops!', [0, 0, 0], 1), tFeet + 0.25, T0(14), -0.15, 0.95, 0.1);
  H(lbl('1981', { color: ORG }), t1981, T0(15), 0, Y1, 0.13);
  H(lbl('TOP AWARD', { color: YEL }), tAward, T0(15), 0, Y2 - 0.08, 0.09);
  H(lbl('KAWAZU-NANADARU'), T0(15) + 0.4, END + 1, 0, 1.36, 0.075);
  H(lbl('LOOP BRIDGE'), T0(15) + 0.55, END + 1, 0, 1.14, 0.085);
  H(lbl('Izu · Japan · 1981', { color: '#ffe9c2' }), T0(15) + 1.0, T0(16), 0, 0.9, 0.055);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(16) + 0.9, END + 1, 0.36, -0.46, 0.075);
  // dimension lines
  const dimM = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const bar45 = kit.rod(scene, [-50, 1, 44], [-50, 50, 44], 0.7, 0, { material: dimM }); bar45.visible = false;
  const bar45t = kit.box(scene, [5, 0.6, 0.6], 0, [-50, 50, 44], { material: dimM, center: true }), bar45b = kit.box(scene, [5, 0.6, 0.6], 0, [-50, 1, 44], { material: dimM, center: true });
  const dia = kit.rod(scene, [-40, 47, 0], [40, 47, 0], 0.7, 0, { material: dimM }); dia.visible = false;
  const diaA = kit.box(scene, [0.6, 4, 0.6], 0, [-40, 47, 0], { material: dimM, center: true }), diaB = kit.box(scene, [0.6, 4, 0.6], 0, [40, 47, 0], { material: dimM, center: true });

  // ---------------- Gus + hoop ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => { c.rotation.set(0.15 * c.userData.side, 0, 0); c.scale.set(1, 1, 1); });
  const parapetSpot = th => { const s = LIN + sOf(th), p = P(s), [rx, rz] = right(p); return { p, pos: V3(p.x - rx * 3.5, p.y + 1.0, p.z - rz * 3.5), out: V3(-rx, 0, -rz) }; };
  const GAG = parapetSpot(Math.PI * 0.5), FIN = parapetSpot(Math.PI * 1.0);
  const GS1 = 1.15, GS2 = 1.36;
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 8, 28), kit.mat(0xff9a3c, { emissive: 0x7a3000, emissiveIntensity: 0.25 })); hoop.castShadow = true; hoop.visible = false; scene.add(hoop);

  // ---------------- helpers ----------------
  const rampK = t => prog(t, T0(2) + 0.15, D(2) - 0.3, ease.inOut);
  const busPos = t => { const a = prog(t, T0(3), 1.6, ease.out), back = prog(t, T0(3) + 2.7, 1.6, ease.inOut); return lerp(-152, -129.5, a) - 14 * back; };
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- timeline ----------------
  const tQuake = T0(1) + 1.2;
  on(t => {
    setGolden(prog(t, T0(15) - 0.3, 1.6));
    scene.fog.far = t >= T0(11) && t < T0(12) ? 1600 : 900;

    // road deck: plateau stub until S5, then the spiral draws itself
    let grow = STUB;
    if (t >= T0(5)) grow = lerp(STUB, LIN + 70, prog(t, T0(5) + 0.3, D(5) - 0.3, ease.inOut));
    if (t >= T0(6)) grow = lerp(LIN + 70, U_LOOP1, prog(t, T0(6) + 0.1, D(6) - 0.4, ease.inOut));
    if (t >= T0(7)) grow = lerp(U_LOOP1, L, prog(t, T0(7) + 1.6, D(7) - 1.5, ease.inOut));
    if (t >= T0(8)) grow = L;
    deckState.grow = grow;
    deckState.sag = t >= T0(9) && t < T0(10) + 1.5 ? prog(t, T0(9) + 0.5, 1.4, ease.inOut) * (1 - prog(t, T0(10) + 0.2, 1.2, ease.inOut)) : 0;
    deckState.unroll = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.3, 1.9, ease.inOut) * (1 - prog(t, T1(11) - 1.3, 1.2, ease.inOut)) : 0;
    updateDeck();
    barrier.visible = t < T0(5);

    // piers grow in S10
    const pOn = t >= T0(10);
    pierCols.visible = pierCaps.visible = pOn;
    if (pOn && t < T0(10) + 3.5) setPiers((p, i) => prog(t, T0(10) + 0.2 + (p.u / L) * 1.8, 0.6, ease.out));
    else if (pOn) setPiers(() => 1);

    // old road: there until the quake, then slides
    oldRoad.visible = t < T0(2);
    if (oldRoad.visible) {
      oldSegs.forEach((s, i) => {
        const k = t < tQuake ? 0 : prog(t, tQuake + (s.li * 0.15 + (s.k % 4) * 0.08), 1.6, ease.in);
        const sh = t >= tQuake - 0.5 && t < tQuake + 0.6 ? Math.sin(t * 40 + i) * 0.25 : 0;
        const x = s.p[0] + 22 * k + sh, z = s.p[2] + (s.k % 3 - 1) * 4 * k, y = lerp(s.p[1], base(x, z) - 1.0, Math.min(1, k * 1.3)) + sh * 0.5;
        setInst(oldRoad, i, x, y, z, s.len + 0.3, 0.5, 5, s.yaw + k * (s.k % 2 ? 0.6 : -0.5), s.pitch - k * 0.5);
      });
      oldRoad.instanceMatrix.needsUpdate = true; oldRoad.computeBoundingSphere();
    }
    // rocks: big slide in S1, trickle in S10
    rocks.forEach((r, i) => {
      let k = -1;
      if (t >= tQuake && t < T0(2)) k = prog(t, tQuake + r.d * 1.2, 1.8 * r.sp, ease.in);
      else if (((t >= T0(10) && t < T0(11)) || (t >= T0(2) && t < T0(3))) && i % 3 === 0) k = ((t - (t >= T0(10) ? T0(10) : T0(2))) * 0.25 * r.sp + r.d) % 1;
      r.m.visible = k >= 0 && k < 1; if (r.m.visible) placeRock(r, k);
    });

    // naive ramp S2-S4, bus S3
    const rOn = t >= T0(2) && t < T0(5);
    ramp.visible = rampLine.visible = rOn;
    if (rOn) { const k = rampK(t); ramp.count = Math.max(1, Math.round(rampSegs.length * k)); rampLine.count = Math.max(1, Math.round(Math.ceil(rampSegs.length / 2) * k)); }
    rampBus.visible = t >= T0(3) && t < T0(4);
    if (rampBus.visible) {
      const a = prog(t, T0(3), 1.6, ease.out), back = prog(t, T0(3) + 2.7, 1.6, ease.inOut), tip = prog(t, T0(3) + 1.4, 0.5, ease.out) * (1 - back);
      const x = busPos(t);
      rampBus.position.set(x, 50 - 0.35 * tip, RZ - 1.5); rampBus.rotation.set(0, 0, -0.16 * tip + Math.sin(t * 30) * 0.004 * tip);
    }
    // ghost hairpins S4
    ghosts.forEach((g, i) => {
      const s = oldSegs[i], on4 = t >= T0(4) && t < T0(5);
      if (!on4) { g.visible = false; return; }
      kit.growRod(g, prog(t, T0(4) + 0.2 + (s.li * 12 + s.k) * 0.025, 0.3, ease.out));
      const c = prog(t, T0(4) + 2.5 + s.k * 0.03, 0.9, ease.in);
      g.position.set(s.a[0] + 10 * c, s.a[1] + 1.2 - 14 * c, s.a[2]);
    });
    ghostM.emissiveIntensity = 0.5 + 0.4 * Math.sin(t * 9);

    // dimension lines
    const b45 = (t >= t45 - 0.1 && t < T0(1));
    kit.growRod(bar45, b45 ? prog(t, t45 - 0.1, 0.8, ease.out) : 0); bar45t.visible = bar45b.visible = b45;
    const dOn = t >= t80 - 0.2 && t < T0(7);
    kit.growRod(dia, dOn ? prog(t, t80 - 0.2, 0.7, ease.out) : 0); diaA.visible = diaB.visible = dOn;
    dimM.emissiveIntensity = 0.5 + 0.3 * Math.sin(t * 8);

    // vehicles on the bridge (once it stands)
    const busy = (t >= T0(10) + 2.0 && t < T0(11) + 0.3) || (t >= T0(12) && t < END + 1) || (t >= T0(8) && t < T0(9) + 0.4);
    veh.forEach(o => {
      const u = ((o.u0 + o.v * t) % L + L) % L;
      o.g.visible = busy && u > 6 && u < L - 16 && (deckState.unroll === 0);
      if (o.g.visible) placeVeh(o.g, u, Math.sign(o.v), o.bus ? 1.9 : 1.8);
    });
    // plateau stub queue before the bridge exists (cars waiting at the barrier)
    if (t < T0(5)) veh.slice(0, 4).forEach((o, i) => { o.g.visible = true; placeVeh(o.g, STUB - 8 - i * (o.bus ? 12 : 6.5) + Math.sin(t * 2 + i) * 0.05, 1); });
    hero.g.visible = t >= T0(8) && t < T0(9) + 0.4;
    if (hero.g.visible) placeVeh(hero.g, heroU(t), 1);

    // Gus
    let gOn = false; gus.userData.flap(t, false); unfold(); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); hoop.visible = false;
    if (t >= T0(12) && t < T0(14)) {
      gOn = true; gus.scale.setScalar(GS1);
      const land = prog(t, T0(12), 0.7, ease.out);
      gus.position.copy(GAG.pos).addScaledVector(GAG.out, 3 * (1 - land)).add(V3(0, 2.5 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const face = Math.atan2(-GAG.out.z, GAG.out.x) + 0.75;       // three-quarter toward the camera side
      gus.rotation.y = face;
      const cy = GAG.pos.y + 0.6 * GS1;
      if (t >= T0(12) + 0.9) {
        hoop.visible = true;
        const ts = tSpins - 0.6, n = clamp((t - ts) / 1.7) * 2;        // exactly two spins
        const drop = prog(t, ts + 1.75, 0.45, ease.in);
        if (t < ts) {                                                   // holding the hoop up, ready
          hoop.position.set(GAG.pos.x, cy + 0.15 + 0.05 * Math.sin(t * 5), GAG.pos.z); hoop.rotation.set(Math.PI / 2 + 0.1 * Math.sin(t * 3), 0, 0);
          head.rotation.z = 0.15 + 0.08 * Math.sin(t * 4);
        } else {
          const ph = n * Math.PI * 2, wob = 0.16 + 0.12 * (n / 2);
          const y = lerp(cy + 0.05 - n * 0.06, GAG.pos.y + 0.08, drop);
          hoop.position.set(GAG.pos.x + Math.cos(ph) * 0.22 * (1 - drop), y, GAG.pos.z + Math.sin(ph) * 0.22 * (1 - drop));
          hoop.rotation.set(Math.PI / 2 + Math.cos(ph) * wob * (1 - drop) + (drop >= 1 ? 0.04 * Math.sin(t * 14) * Math.exp(-(t - ts - 2.2) * 3) : 0), Math.sin(ph) * wob * (1 - drop), 0);
          gus.position.x -= Math.cos(ph) * 0.12 * (1 - drop); gus.position.z -= Math.sin(ph) * 0.12 * (1 - drop);
          gus.rotation.z = Math.sin(ph) * 0.1 * (1 - drop);
          if (drop >= 1) { head.rotation.z = 0.2 + 0.06 * Math.sin(t * 6); gus.position.y += Math.abs(Math.sin(t * 6)) * 0.05; }
        }
      }
    } else if (t >= T0(16) - 0.01) {
      gOn = true; gus.scale.setScalar(GS2);
      const land = prog(t, T0(16), 0.7, ease.out);
      gus.position.copy(FIN.pos).addScaledVector(FIN.out, 2.5 * (1 - land)).add(V3(0, 2.5 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98); if (land >= 0.98) fold();
      const [dx, dz] = camDirF(t);
      gus.rotation.y = Math.atan2(-dz, dx) + 0.95;
      head.rotation.y = -0.45 + 0.1 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  function heroU(t) { return lerp(LIN + 215, LIN + 400, clamp((t - T0(8)) / (T0(9) + 0.4 - T0(8)))); }
  const finalA = t => lerp(0.72, 0.12, clamp((t - T0(16)) / (END - T0(16))));
  function camDirF(t) { const a = finalA(t), o = FIN.out, ang = Math.atan2(o.x, o.z) + a; return [Math.sin(ang), Math.cos(ang)]; }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }));
  // quake shake + tiny handheld wobble
  dir.post.push((t, cam) => {
    const q = t >= tQuake - 0.4 && t < tQuake + 1.6 ? 0.012 * (1 - clamp((t - tQuake) / 1.6)) : 0;
    cam.rotateZ((t < T0(1) ? 0.11 * Math.sin(t * 1.9) : 0) + q * Math.sin(t * 47));
    cam.rotateX(q * Math.sin(t * 39 + 1) + 0.003 * Math.sin(t * 5.9 + 1)); cam.rotateY(0.004 * Math.sin(t * 4.7));
    cam.updateMatrixWorld();
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    if (!(t >= h.a && t < h.b)) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  // sun follows the camera target so shadows stay sharp near the action
  const _fw = new THREE.Vector3();
  dir.post.push((t, cam) => { cam.getWorldDirection(_fw); const fx = cam.position.x + _fw.x * 60, fz = cam.position.z + _fw.z * 60, fy = 0; const gk = prog(t, T0(15) - 0.3, 1.6);
    sun.target.position.set(fx, fy, fz); sun.position.set(fx + 120 + 120 * gk, fy + 200 - 140 * gk, fz + 140); sun.target.updateMatrixWorld(); });

  const A = v => [v.x, v.y, v.z];
  // S0 hook: skim the plateau, over the edge and dive down the falls
  dir.follow(0, (t, u) => {
    const x = t < 3.2 ? -238 + 56 * t : -58.8 + 38 * (1 - Math.pow(1 - clamp((t - 3.2) / 2.6), 2)) + 6 * (t - 3.2), z = zr(x) - 2 + 1.5 * Math.sin(t * 2.3);
    const y = F(x) + 4.2 + 5 * Math.sin(Math.PI * clamp((x + 135) / 90));
    const lx = x + 24, lz = zr(lx) - 5 + 4 * Math.sin(t * 1.6); return { pos: [x, y, z], look: [lx, F(lx) - 2, lz] };
  }, { fov: 66 });
  // S1 the old zigzag road on the step face, then the quake
  dir.follow(T0(1), (t, u) => ({ pos: [lerp(-30, -42, u), lerp(32, 26, u), lerp(-52, -6, u)], look: [-95, lerp(28, 20, u), lerp(-14, 4, u)] }), { fov: 60 });
  // S2 the straight ramp shoots down the slope
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-22, -70, k), lerp(11, 30, k), lerp(46, 14, k)], look: [lerp(-90, -104, k), lerp(22, 36, k), RZ] }; }, { fov: 60 });
  // S3 the bus at the edge, looking over the lip
  dir.follow(T0(3), (t, u) => { const bx = busPos(t) + 5, a = lerp(1.45, 0.35, u), r = lerp(13, 10, u); return { pos: [bx + Math.sin(a) * r, 51 + lerp(2.5, 4.5, u), RZ - 1.5 + Math.cos(a) * r], look: [bx + 2, 50.5, RZ - 1.5] }; }, { fov: 62 });
  // S4 ghost hairpins crumble
  dir.follow(T0(4), (t, u) => ({ pos: [-70, lerp(24, 30, u), lerp(-50, 32, u)], look: [-100, lerp(26, 22, u), lerp(-38, 42, u)] }), { fov: 62 });
  // S5 the road bends round (aerial orbit)
  dir.add({ t0: T0(5), orbit: { center: [-30, 30, -10], radius: 135, radius2: 110, height: 60, height2: 45, a0: -2.2, a1: -1.4, lookY: 0 }, push: 0, fov: 58 });
  // S6 the first loop draws itself, 80 m across
  dir.add({ t0: T0(6), orbit: { center: [0, 36, 0], radius: 70, radius2: 52, height: 70, height2: 58, a0: 0.2, a1: 1.4, lookY: 0 }, push: 0, fov: 60 });
  // S7 the second loop under the first
  dir.add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 70, radius2: 58, height: 22, height2: 34, a0: 0.9, a1: 2.3, lookY: 28 }, push: 0, fov: 60 });
  // S8 chase the hero car round the lower loop, under its own deck
  dir.follow(T0(8), (t, u) => { const uh = heroU(t), p = P(uh - 13), q = P(uh + 12); return { pos: [p.x, p.y + 3.6, p.z], look: [q.x, q.y + 1.0, q.z] }; }, { fov: 66 });
  // S9 the spiral slumps onto the ground
  dir.add({ t0: T0(9), from: { pos: [120, 40, 90], look: [0, 18, 0] }, to: { pos: [70, 24, 70], look: [0, 12, 0] }, fov: 58 });
  // S10 low among the rising piers
  dir.add({ t0: T0(10), orbit: { center: [0, 2, 0], radius: 66, radius2: 60, height: 4, height2: 9, a0: 0.25, a1: 0.95, lookY: 26 }, push: 0, drift: 0, fov: 64 });
  // S11 unroll: along the ribbon from behind its start
  dir.follow(T0(11), (t, u) => ({ pos: [lerp(-290, 40, ease.cruise(u)), lerp(76, 82, u), -31], look: [lerp(-200, 160, ease.cruise(u)), 62, -44] }), { fov: 60 });
  // S12-S13 Gus and the hoop on the outer railing of the top loop
  const gagCam = (d, a, h) => { const o = GAG.out, ang = Math.atan2(o.x, o.z) + a; return V3(GAG.pos.x + Math.sin(ang) * d, GAG.pos.y + h, GAG.pos.z + Math.cos(ang) * d); };
  dir.follow(T0(12), (t, u) => ({ pos: A(gagCam(lerp(10.5, 7.0, u), lerp(1.0, 0.25, u), lerp(3.2, 1.7, u))), look: [GAG.pos.x, GAG.pos.y + 1.1, GAG.pos.z] }), { fov: 52 });
  dir.follow(T0(13), (t, u) => ({ pos: A(gagCam(lerp(6.6, 5.2, u), lerp(-0.25, 0.35, u), lerp(1.9, 1.3, u))), look: [GAG.pos.x, GAG.pos.y + lerp(1.0, 0.7, u), GAG.pos.z] }), { fov: 52 });
  // S14 traffic streams round the spiral
  dir.add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 72, radius2: 62, height: 30, height2: 42, a0: 2.1, a1: 1.3, lookY: 24 }, push: 0, fov: 60 });
  // S15 golden hero sweep
  dir.add({ t0: T0(15), from: { pos: [130, 50, 66], look: [0, 24, 0] }, to: { pos: [72, 30, 50], look: [0, 27, -4] }, drift: 0.5, push: 0, fov: 58 });
  // S16 Gus on the railing, camera gliding toward and alongside him
  dir.follow(T0(16), (t, u) => {
    const d = lerp(11.6, 10.9, clamp((t - T0(16)) / (END - T0(16)))), cy = FIN.pos.y + 0.6 * GS2;
    const [dx, dz] = camDirF(t);
    return { pos: [FIN.pos.x + dx * d, cy + 0.2 * d, FIN.pos.z + dz * d], look: [FIN.pos.x, cy + 0.2 * d, FIN.pos.z] };
  }, { fov: 34 });

  dir.punch([t45, t1978, tSteep, T0(5), t80, tTwo, tGround, tPiers, t1064, tFeet, t1981, tAward, T0(15) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tQuake, type: 'thud' }, { t: tQuake + 0.7, type: 'thud' }, { t: T0(4) + 2.6, type: 'thud' }, { t: T0(9) + 1.4, type: 'thud' }, { t: T0(10) + 0.8, type: 'ding' }, { t: tFeet + 0.1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));

  // ---------------- debug checks ----------------
  if (CAMCHECK) {
    const bad = new Map(), add = (k, t) => { if (!bad.has(k)) bad.set(k, []); bad.get(k).push(Math.round(t * 10) / 10); };
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); const c = camera.position;
      if (c.y < ground(c.x, c.z) + 1.0) add('terrain', t);
      if (deckState.unroll === 0) for (const s of samp) { if (s.u > deckState.grow) break; const q = deckPose(s); const dx = c.x - q.x, dz = c.z - q.z; const lon = dx * q.hx + dz * q.hz, lat = -dx * q.hz + dz * q.hx;
        if (Math.abs(lon) < 1.8 && Math.abs(lat) < 4.4 && c.y > q.y - 3.4 && c.y < q.y + 1.8) { add('deck', t); break; } }
      if (pierCols.visible) for (const p of piers) if (Math.hypot(c.x - p.x, c.z - p.z) < 2.3 && c.y < p.yT + 1 && c.y > p.yB) { add('pier', t); break; }
    }
    for (const [k, ts] of bad) console.error(`CAMCHECK ${k}: ${ts.join(',')}`);
    if (!bad.size) console.error('CAMCHECK ok');
  }
  if (GUSCHECK) {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / camera.aspect));
    const ext = (m, v) => { const p = m.geometry.attributes.position, r = { x0: 9, x1: -9, y0: 9, y1: -9 }; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(camera); r.x0 = Math.min(r.x0, v.x); r.x1 = Math.max(r.x1, v.x); r.y0 = Math.min(r.y0, v.y); r.y1 = Math.max(r.y1, v.y); } return r; };
    for (const t of [T0(16) + 0.8, T0(16) + 1.5, 76.5, 77.4, END - 0.05]) {
      update(t); dir.apply(t); const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const v = new THREE.Vector3(), b = ext(body, v), hd = ext(headM, v), lg = legs.map(m => ext(m, v));
      const fy = y => ((1 - y) / 2 * 100).toFixed(1);
      console.error(`GUSCHECK t=${t.toFixed(2)} bodyW ${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyCy ${fy((b.y0 + b.y1) / 2)}% headTop ${fy(hd.y1)}% feet ${fy(Math.min(...lg.map(r => r.y0)))}% bodyCx ${((b.x0 + b.x1) / 4 * 100 + 50).toFixed(1)}%`);
      camera.fov = lf; camera.updateProjectionMatrix();
    }
  }
  console.error(`kawazu: LH ${LH.toFixed(1)} LOUT ${LOUT.toFixed(1)} piers ${piers.length} trees ${crowns.length} houses ${occupied.length}`);
  return { director: dir, update, sfx };
}

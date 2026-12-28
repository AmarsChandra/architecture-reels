// Semmering Railway — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a valley floor (z > 55, y ~ 0) with a village; a mountainside rises toward -z. The line runs east along the
// valley floor, climbs in three long legs joined by horseshoe curves (gentle, constant grade), tunnels through two
// spurs, crosses a side gorge on a two-tier stone viaduct and ends in the summit tunnel. A straight naive line runs
// straight up the slope at x = 0. Locomotive trials take place on four parallel ramp lanes on the valley floor.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after - 0.05 && re.test(w.w)); return w && w.s < after + 8 ? w.s : fb; };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const boxG = new THREE.BoxGeometry(1, 1, 1);

  // ---------------- main line ----------------
  const CP = [[-560, 80], [-420, 78], [-300, 76], [-180, 72], [-60, 66], [50, 58], [130, 44], [178, 16], [170, -12], [120, -24], [20, -28], [-80, -32],
    [-160, -40], [-205, -58], [-200, -82], [-160, -92], [-100, -92], [-40, -92], [20, -92], [80, -92], [140, -94], [190, -106], [226, -128], [246, -160]];
  const curve = new THREE.CatmullRomCurve3(CP.map(([x, z]) => V3(x, 0, z)), false, 'centripetal');
  const L = curve.getLength(), NS = Math.ceil(L / 1.5);
  const pts = curve.getSpacedPoints(NS);
  const PX = pts.map(p => p.x), PZ = pts.map(p => p.z);
  const sAtX = (x, s0, s1) => { let best = s0, bd = 1e9; for (let s = s0; s <= s1; s += 0.5) { const p = XZ(s); const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = s; } } return best; };
  function XZ(s) { const f = clamp(s / L) * NS, i = Math.min(NS - 1, Math.floor(f)), k = f - i; return { x: lerp(PX[i], PX[i + 1], k), z: lerp(PZ[i], PZ[i + 1], k) }; }
  function TAN(s) { const a = XZ(s - 1), b = XZ(s + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; }
  // leg boundaries (by x crossings on each leg)
  const sLeg1End = sAtX(178, 300, 900);
  const sClimb = sAtX(-120, 0, 600);
  const sMidStart = sAtX(120, sLeg1End, sLeg1End + 300);
  const sTopStart = sAtX(-160, sMidStart + 300, L);
  const Y0 = 2, YEND = 64, G = (YEND - Y0) / (L - sClimb);
  const Y = s => Y0 + G * Math.max(0, s - sClimb);
  const MP = s => { const p = XZ(s); return { x: p.x, y: Y(s), z: p.z }; };
  // special ranges
  const TA = [sAtX(10, sMidStart, sTopStart), sAtX(-30, sMidStart, sTopStart)];       // tunnel A (middle leg, heading west)
  const TB = [sAtX(-100, sTopStart, L), sAtX(-62, sTopStart, L)];                      // tunnel B (top leg, heading east)
  const VD = [sAtX(-40, sTopStart, L), sAtX(80, sTopStart, L)];                        // viaduct
  const TS = [L - 46, L];                                                               // summit tunnel
  const inR = (s, r) => s >= r[0] && s <= r[1];
  const isTunnel = s => inR(s, TA) || inR(s, TB) || inR(s, TS);
  const inner = r => [r[0] + 7, r[1] - 7];
  const isTunnelT = s => inR(s, inner(TA)) || inR(s, inner(TB)) || s >= TS[0] + 7;
  const DECK = Y((VD[0] + VD[1]) / 2);
  const GX = 20;                                                                        // gorge centre x

  // spatial hash of path samples for nearest-distance queries
  const HC = 20, hash = new Map();
  for (let i = 0; i <= NS; i++) { const k = Math.floor(PX[i] / HC) + ',' + Math.floor(PZ[i] / HC); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(i); }
  function near(x, z) {
    const cx = Math.floor(x / HC), cz = Math.floor(z / HC); let bd = 1e9, bi = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = hash.get((cx + a) + ',' + (cz + b)); if (!l) continue; for (const i of l) { const d = (PX[i] - x) ** 2 + (PZ[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } }
    return bi < 0 ? { d: 1e9, s: -1 } : { d: Math.sqrt(bd), s: bi / NS * L };
  }

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.043 + z * 0.021) * 0.8 + Math.sin(x * 0.017 - z * 0.037) * 1.1 + Math.sin(x * 0.091 + z * 0.067) * 0.4;
  const bump = (x, z, cx, cz, rx, rz, h) => h * Math.exp(-(((x - cx) / rx) ** 2) - (((z - cz) / rz) ** 2));
  function N(x, z) {
    let y = 0.33 * Math.max(0, 55 - z);
    y += Math.max(0, -118 - z) * 0.8 + Math.max(0, -175 - z) * 0.7;                     // the main massif behind
    y += smooth(45, 5, z) * Math.max(0, Math.abs(x - 10) - 330) * 0.4;                   // valley walls left and right
    { const w = smooth(-112, -190, z); y += w * (12 * Math.sin(x * 0.031 + 1.3) + 8 * Math.sin(x * 0.071 + z * 0.05) + 5 * Math.sin(x * 0.13 - z * 0.09)); }
    y += Math.max(0, z - 250) * 0.6;                                                      // far bank of the valley
    y += bump(x, z, -10, -14, 26, 44, 22) + bump(x, z, -80, -82, 22, 30, 22);            // spurs for tunnels A and B
    y += bump(x, z, 330, -40, 60, 60, 40) + bump(x, z, -330, -60, 70, 70, 34);            // side peaks
    y += nz(x, z) * (z < 50 ? 1.6 : 0.5);
    // the side gorge (Kalte Rinne): a V-shaped ravine running down the slope at x = GX, dying out above the middle leg
    const f = 3 + Math.max(0, z + 72) * 1.3 + Math.max(0, -112 - z) * 0.9;
    y = Math.min(y, f + 0.72 * Math.abs(x - GX) + nz(x * 2, z * 2) * 0.6);
    return y;
  }
  function Hcarve(x, z) {
    let y = N(x, z);
    const q = near(x, z); if (q.d > 60) return y;
    const yT = Y(q.s) - 0.35;
    if (isTunnelT(q.s)) return Math.max(y, q.d < 9 ? yT + 9 : y);
    if (inR(q.s, VD)) return y;
    const w = q.d < 4.8 ? 1 : 1 - smooth(0, 1, (q.d - 4.8) / (Math.abs(y - yT) * 0.95 + 1.5));
    return lerp(y, yT, w);
  }
  // trials ramp lanes on the valley floor
  const LANES = [104, 112, 120, 128], LX0 = 110, LX1 = 310, LY = x => 0.6 + 7.5 * clamp((x - LX0) / (LX1 - LX0));
  function H0(x, z) {
    let y = Hcarve(x, z);
    if (x > LX0 - 20 && x < LX1 + 25 && z > 96 && z < 136) {
      const k = smooth(LX0 - 20, LX0, x) * (1 - smooth(LX1 + 5, LX1 + 25, x)) * smooth(96, 100, z) * (1 - smooth(132, 136, z));
      y = Math.max(y, lerp(y, LY(clamp(x, LX0, LX1)) - 0.3, k));
    }
    return y;
  }
  // height grid (same spacing as the terrain mesh) for fast lookups
  const TX0 = -600, TZ0 = -460, TX1 = 600, TZ1 = 380, RES = 5;
  const GW = Math.round((TX1 - TX0) / RES) + 1, GH = Math.round((TZ1 - TZ0) / RES) + 1, grid = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid[j * GW + i] = H0(TX0 + i * RES, TZ0 + j * RES);
  function H(x, z) {
    const fx = clamp((x - TX0) / RES, 0, GW - 1.001), fz = clamp((z - TZ0) / RES, 0, GH - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j;
    const g = (ii, jj) => grid[jj * GW + ii];
    return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b);
  }
  const colorFn = (c, y, sl, x, z) => {
    const q = near(x, z), yT = q.s >= 0 ? Y(q.s) : -99;
    if (q.d < 5.2 && Math.abs(y - yT + 0.35) < 1.2 && !inR(q.s, VD)) c.set(0xa89f90);
    else if (y > 125) c.set(sl > 1.0 ? 0x9b948a : 0xb8b2a6);
    else if (sl > 1.6) c.set(0x9b948a);
    else if (sl > 1.0) c.set((Math.floor(x / 9) + Math.floor(z / 7)) % 3 ? 0x5f8a4a : 0x8a8a78);
    else if (z > 60) c.set((Math.floor(x / 23) + Math.floor(z / 17)) % 3 === 0 ? 0xa6cf7a : (Math.floor(x / 23) + Math.floor(z / 17)) % 3 === 1 ? 0x8cc16b : 0xc2cf86);
    else c.set((Math.floor(x / 17) + Math.floor(z / 13)) % 2 ? 0x7db55f : 0x6f9a52);
  };
  terrain(scene, [TX0, TZ0, TX1, TZ1], RES, H, colorFn);
  // river along the valley floor
  const river = kit.box(scene, [1300, 0.2, 12], 0, [0, -0.3, 168], { material: kit.mat(0x6fb3d2, { roughness: 0.3 }) }); river.castShadow = false;

  // ---------------- track builder (instanced) ----------------
  const railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), sleeperM = kit.mat(0x6b5a4a), bedM = kit.mat(0xa89b86);
  function trackLists(fn, u0, u1, step = 2, bed = true) {
    const beds = [], rails = [], sls = [];
    for (let u = u0; u < u1 - 0.01; u += step) {
      const a = fn(u), b = fn(Math.min(u1, u + step));
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, hl = Math.hypot(dx, dz) || 1e-3, len = Math.hypot(hl, dy);
      const yaw = Math.atan2(-dz, dx), pit = Math.atan2(dy, hl), nx = -dz / hl, nzz = dx / hl;
      const m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
      if (bed) beds.push({ p: [m[0], m[1] - 0.3, m[2]], s: [len + 0.05, 0.6, 3.4], r: yaw, rz: pit });
      for (const k of [-0.72, 0.72]) rails.push({ p: [m[0] + nx * k, m[1] + 0.22, m[2] + nzz * k], s: [len + 0.03, 0.14, 0.12], r: yaw, rz: pit });
      for (let q = 0; q < step - 0.01; q += 1.0) { const f = fn(u + q), g = fn(u + q + 0.5); sls.push({ p: [f.x, f.y + 0.07, f.z], s: [0.28, 0.14, 2.3], r: Math.atan2(-(g.z - f.z), g.x - f.x), rz: Math.atan2(g.y - f.y, Math.hypot(g.x - f.x, g.z - f.z)) }); }
    }
    return { beds, rails, sls };
  }
  function buildTrack(fn, u0, u1, step = 2, bed = true) {
    const Lr = trackLists(fn, u0, u1, step, bed), g = new THREE.Group(); scene.add(g);
    const parts = [[inst(g, bedM, Lr.beds.length ? Lr.beds : [{ p: [0, -999, 0], s: [0.01, 0.01, 0.01] }], boxG), Lr.beds.length], [inst(g, sleeperM, Lr.sls, boxG), Lr.sls.length], [inst(g, railM, Lr.rails, boxG), Lr.rails.length]];
    g.userData.grow = k => parts.forEach(([m, nn]) => (m.count = Math.max(0, Math.round(nn * clamp(k)))));
    return g;
  }
  const trackLeg1 = buildTrack(MP, 0, sMidStart, 2, true);
  const trackUp = buildTrack(MP, sMidStart, VD[0], 2, true);
  const trackVia = buildTrack(MP, VD[0], VD[1], 2, false);
  const trackTop = buildTrack(MP, VD[1], L, 2, true);

  // glowing planned route (S5)
  const glowM = kit.mat(0xff7a2f, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.8 });
  const routeList = []; for (let s = sClimb - 60; s < L - 4; s += 3) { const a = MP(s), b = MP(s + 3); const dx = b.x - a.x, dz = b.z - a.z, hl = Math.hypot(dx, dz); routeList.push({ p: [(a.x + b.x) / 2, (a.y + b.y) / 2 + 4, (a.z + b.z) / 2], s: [hl + 0.3, 2.5, 7.5], r: Math.atan2(-dz, dx), rz: Math.atan2(b.y - a.y, hl) }); }
  const route = inst(scene, glowM, routeList, boxG, false); route.visible = false; const routeN = routeList.length;
  const routeS = i => sClimb - 60 + i * 3;

  // naive straight line up the slope (x = 0) + rack teeth + rope
  const NZ0 = 64, NV = w => ({ x: 0, y: H(0, NZ0 - w) + 0.55, z: NZ0 - w });
  const NVL = 210;
  const naive = buildTrack(NV, 0, NVL, 1.5, true); naive.visible = false;
  const teethList = []; for (let w = 1; w < NVL - 2; w += 0.6) { const a = NV(w), b = NV(w + 0.6); teethList.push({ p: [0, a.y + 0.35, a.z], s: [0.3, 0.45, 0.55], r: Math.PI / 2, rx: 0, rz: 0 }); }
  const teeth = inst(scene, kit.mat(0xffc23a, { metalness: 0.3, emissive: 0x7a5200, emissiveIntensity: 0.6 }), teethList, boxG, false); teeth.visible = false;
  const winch = new THREE.Group(); scene.add(winch);
  { const p = NV(152); winch.position.set(0, p.y - 0.3, p.z - 4); kit.box(winch, [9, 6, 7], 0x9a6b4a, [0, 0, 0]); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.8, 3, 4), kit.mat(0x6b6f75)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.8); rf.position.y = 7.5; winch.add(rf); const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4, 12), kit.mat(0x3c4148)); drum.rotation.z = Math.PI / 2; drum.position.set(0, 2.2, 4.2); winch.add(drum); winch.userData.drum = drum; }
  winch.visible = false;
  const rope = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.22, 0, { material: kit.mat(0xfff0c0, { emissive: 0x806a30, emissiveIntensity: 0.6 }) }); rope.visible = false;

  // ---------------- tunnel portals ----------------
  const portalM = kit.mat(0xc7bba8), headM = kit.mat(0x9d968c), darkM = new THREE.MeshBasicMaterial({ color: 0x111214 });
  const holeShape = (w, h, rad) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.absarc(0, h, rad, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };
  const frameS = (() => { const q = new THREE.Shape(); q.moveTo(-4.6, -0.6); q.lineTo(4.6, -0.6); q.lineTo(4.6, 5.6); q.absarc(0, 5.6, 4.6, 0, Math.PI, false); q.lineTo(-4.6, -0.6); return q; })();
  frameS.holes.push(holeShape(5.6, 4.2, 2.8));
  const frameGeo = new THREE.ExtrudeGeometry(frameS, { depth: 1.6, bevelEnabled: false }); frameGeo.translate(0, 0, -0.6);
  const portals = [];
  function portal(s, outSign) {
    const p = MP(s), t = TAN(s), o = { x: t.x * outSign, z: t.z * outSign };
    const g = new THREE.Group(); g.position.set(p.x, p.y - 0.1, p.z); g.rotation.y = Math.atan2(o.x, o.z); scene.add(g);
    const fr = new THREE.Mesh(frameGeo, portalM); fr.castShadow = fr.receiveShadow = true; g.add(fr);
    kit.box(g, [17, 13, 3], 0, [0, -2, -2.3], { material: headM });
    kit.box(g, [17.6, 0.8, 3.4], 0, [0, 10.6, -2.1], { material: portalM });
    const dk = new THREE.Mesh(new THREE.BoxGeometry(5.5, 6.9, 14), darkM); dk.position.set(0, 3.0, -7.2); g.add(dk);
    kit.box(g, [10, 10.5, 10], 0, [0, -0.5, -8.6], { material: headM });
    portals.push({ g, s }); return g;
  }
  const pA0 = portal(TA[0], -1), pA1 = portal(TA[1], 1), pB0 = portal(TB[0], -1), pB1 = portal(TB[1], 1), pS = portal(TS[0], -1);

  // ---------------- two-tier viaduct ----------------
  const stoneM = kit.mat(0xb3aa9c, { unique: true }), stoneM2 = kit.mat(0xa59c8e, { unique: true }), ringM = kit.mat(0xcfc5b3, { unique: true }), capM = kit.mat(0xd8d0c2);
  const via = new THREE.Group(); scene.add(via);
  const v0 = MP(VD[0]), v1 = MP(VD[1]), VL = Math.hypot(v1.x - v0.x, v1.z - v0.z);
  via.position.set(v0.x, 0, v0.z); via.rotation.y = Math.atan2(-(v1.z - v0.z), v1.x - v0.x);
  const deckAt = lx => lerp(v0.y, v1.y, lx / VL) - 0.35;              // top of masonry under the ballast
  const YM = DECK - 19;                                                // tier line
  const groundAt = lx => { const w = via.localToWorld(V3(lx, 0, 0)); return H(w.x, w.z); };
  via.updateMatrixWorld(true);
  const viaBays = [];
  function bay(parent, lx, pitch, yb, yt, rad, depth, mat, tier) {
    const hw = pitch / 2 + 0.05, pierHalf = hw - rad, yc = yt - rad - (tier === 1 ? 2.2 : 1.6);
    const sh = new THREE.Shape(); sh.moveTo(-hw, yb); sh.lineTo(-rad, yb); sh.lineTo(-rad, yc); sh.absarc(0, yc, rad, Math.PI, 0, true); sh.lineTo(rad, yb); sh.lineTo(hw, yb); sh.lineTo(hw, yt); sh.lineTo(-hw, yt); sh.lineTo(-hw, yb);
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 14 }); geo.translate(0, 0, -depth / 2);
    const g = new THREE.Group(); g.position.x = lx; parent.add(g);
    const wall = new THREE.Mesh(geo, mat); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    const rs = new THREE.Shape(); rs.absarc(0, yc, rad + 0.9, 0, Math.PI, false); rs.lineTo(-rad, yc); rs.absarc(0, yc, rad, Math.PI, 0, true); rs.lineTo(rad + 0.9, yc);
    const rgeo = new THREE.ExtrudeGeometry(rs, { depth: depth + 0.3, bevelEnabled: false, curveSegments: 14 }); rgeo.translate(0, 0, -(depth + 0.3) / 2);
    const ring = new THREE.Mesh(rgeo, ringM); g.add(ring);
    // course lines on both faces
    for (let y = yb + 2; y < yt - 0.6; y += 2.4) for (const zz of [-depth / 2 - 0.04, depth / 2 + 0.04]) {
      if (y < yc) { kit.box(g, [pierHalf - 0.1, 0.14, 0.08], 0x8f877b, [-(hw + rad) / 2, y, zz]); kit.box(g, [pierHalf - 0.1, 0.14, 0.08], 0x8f877b, [(hw + rad) / 2, y, zz]); }
      else { const xs = Math.sqrt(Math.max(0, (rad + 1) ** 2 - (y - yc) ** 2)); const Lw = hw - xs; if (Lw > 0.4) { kit.box(g, [Lw, 0.14, 0.08], 0x8f877b, [-(hw + xs) / 2, y, zz]); kit.box(g, [Lw, 0.14, 0.08], 0x8f877b, [(hw + xs) / 2, y, zz]); } }
    }
    viaBays.push({ g, tier, lx }); return g;
  }
  // lower tier: 5 big arches in the middle of the gorge; upper tier: 10 arches across the whole span
  const NUP = 10, PU = VL / NUP, NLO = 5, PLO = 17;
  const loStart = VL / 2 - NLO * PLO / 2;
  for (let j = 0; j < NLO; j++) { const lx = loStart + (j + 0.5) * PLO; const gy = Math.min(groundAt(lx - PLO / 2), groundAt(lx), groundAt(lx + PLO / 2)); bay(via, lx, PLO, gy - 8, YM, 6.2, 7.4, j % 2 ? stoneM : stoneM2, 0); }
  for (let j = 0; j < NUP; j++) { const lx = (j + 0.5) * PU; const gy = Math.min(groundAt(lx - PU / 2), groundAt(lx + PU / 2)); const yb = lx > loStart - 0.5 && lx < VL - loStart + 0.5 ? YM : Math.min(YM, gy - 6); bay(via, lx, PU, yb, deckAt(lx), 3.9, 5.6, j % 2 ? stoneM : stoneM2, 1); }
  // tier-line cornice over the lower arches
  const corn = kit.box(via, [NLO * PLO + 0.6, 0.7, 8.2], 0, [VL / 2, YM - 0.35, 0], { material: capM }); viaBays.push({ g: corn, tier: 0.5, lx: VL / 2 });
  // deck slab + parapets (sloped with the grade)
  const deckG = new THREE.Group(); via.add(deckG);
  const slope = Math.atan2(v1.y - v0.y, VL);
  { const mid = VL / 2; const slab = kit.box(deckG, [VL + 0.6, 0.6, 6.6], 0, [0, 0, 0], { material: capM, center: true }); slab.position.set(mid, deckAt(mid) - 0.0, 0); slab.rotation.z = slope;
    for (const zz of [-3.05, 3.05]) { const pp = kit.box(deckG, [VL + 0.5, 1.1, 0.45], 0, [0, 0, 0], { material: capM, center: true }); pp.position.set(mid, deckAt(mid) + 0.75, zz); pp.rotation.z = slope; } }

  // ---------------- small stone bridges (S10) ----------------
  const smallBr = [];
  { const list = []; for (let s = sClimb + 40; s < L - 60; s += 38) { if (isTunnel(s) || inR(s, [VD[0] - 20, VD[1] + 20]) || inR(s, [TA[0] - 15, TA[1] + 15]) || inR(s, [TB[0] - 15, TB[1] + 15])) continue; list.push(s); }
    const archS = (() => { const q = new THREE.Shape(); q.moveTo(-4, -3); q.lineTo(4, -3); q.lineTo(4, 1.6); q.lineTo(-4, 1.6); q.lineTo(-4, -3); const h = new THREE.Path(); h.moveTo(-2.2, -3); h.lineTo(2.2, -3); h.lineTo(2.2, -1.2); h.absarc(0, -1.2, 2.2, 0, Math.PI, false); h.lineTo(-2.2, -3); q.holes.push(h); return q; })();
    const ag = new THREE.ExtrudeGeometry(archS, { depth: 1.2, bevelEnabled: false, curveSegments: 10 });
    list.forEach((s, i) => {
      const p = MP(s), t = TAN(s), nrm = { x: -t.z, z: t.x };
      const down = H(p.x + nrm.x * 9, p.z + nrm.z * 9) < H(p.x - nrm.x * 9, p.z - nrm.z * 9) ? 1 : -1;
      const g = new THREE.Group(); g.position.set(p.x + nrm.x * down * 4.4, p.y - 0.6, p.z + nrm.z * down * 4.4); g.rotation.y = Math.atan2(nrm.x * down, nrm.z * down); scene.add(g);
      const m = new THREE.Mesh(ag, kit.mat(0xb9ad98)); m.castShadow = true; g.add(m);
      const dk = new THREE.Mesh(new THREE.CircleGeometry(2.1, 12, 0, Math.PI), darkM); dk.position.set(0, -1.2, 0.05); g.add(dk);
      const dk2 = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.8), darkM); dk2.position.set(0, -2.1, 0.05); g.add(dk2);
      g.visible = false; smallBr.push({ g, i, n: list.length });
    });
  }

  // ---------------- trains ----------------
  const LOCO = 9.5, WAG = 7, GAP = 0.9;
  const wheelGeo = new THREE.CylinderGeometry(1, 1, 0.16, 14), puffGeo = new THREE.IcosahedronGeometry(1, 0);
  function makeTrain(nW, color = 0x2b2f36, accent = 0xc23b2e, smoke = true) {
    const cars = [];
    const bodyM = kit.mat(color, { metalness: 0.2, roughness: 0.5 }), accM = kit.mat(accent), blackM = kit.mat(0x1d1f23), brassM = kit.mat(0xd9a441, { metalness: 0.5, roughness: 0.4 });
    // locomotive (local +x = forward)
    { const g = new THREE.Group(); scene.add(g); const wheels = [];
      kit.box(g, [LOCO, 0.6, 2.4], 0, [0, 0.75, 0], { material: blackM });
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 6.2, 14), bodyM); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.9, 2.25, 0); boiler.castShadow = true; g.add(boiler);
      const sb = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.9, 14), blackM); sb.rotation.z = Math.PI / 2; sb.position.set(4.0, 2.25, 0); g.add(sb);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 1.8, 10), blackM); ch.position.set(3.8, 3.9, 0); g.add(ch);
      const chT = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.5, 10), blackM); chT.position.set(3.8, 4.8, 0); g.add(chT);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), brassM); dome.position.set(1.2, 3.35, 0); g.add(dome);
      kit.box(g, [2.6, 3.0, 2.5], 0, [-2.9, 1.0, 0], { material: bodyM });
      kit.box(g, [2.9, 0.3, 2.8], 0, [-2.9, 4.0, 0], { material: blackM });
      for (const z of [-1.27, 1.27]) kit.box(g, [1.0, 0.9, 0.05], 0x9fc3dc, [-2.7, 2.9, z]);
      kit.box(g, [0.25, 0.5, 2.6], 0, [4.6, 0.9, 0], { material: accM });
      const lamp = kit.box(g, [0.3, 0.5, 0.5], 0xfff2c0, [4.55, 2.4, 0], { emissive: 0xfff2c0, emissiveIntensity: 1 });
      kit.box(g, [6.6, 0.18, 2.7], 0, [0.6, 1.2, 0], { material: accM });
      for (const [x, r] of [[2.6, 0.55], [0.6, 0.95], [-1.4, 0.95]]) for (const z of [-1.08, 1.08]) {
        const wg = new THREE.Group(); wg.position.set(x, r + 0.05, z); g.add(wg);
        const w = new THREE.Mesh(wheelGeo, accM); w.rotation.x = Math.PI / 2; w.scale.set(r, 1, r); wg.add(w);
        const sp = new THREE.Mesh(boxG, blackM); sp.scale.set(r * 1.7, 0.16, 0.2); sp.position.z = Math.sign(z) * 0.1; wg.add(sp);
        wheels.push({ wg, r });
      }
      const rod = kit.box(g, [2.3, 0.14, 0.12], 0x9aa1a8, [0, 0, 0], { center: true }); rod.position.set(-0.4, 0.8, 1.22);
      const puffs = [];
      if (smoke) for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(puffGeo, kit.mat(0xf2f2f2, { unique: true, transparent: true, opacity: 0.8 })); m.castShadow = false; g.add(m); puffs.push(m); }
      cars.push({ g, wheels, len: LOCO, rod, puffs, loco: true });
    }
    const wagM = [kit.mat(0x8a5a3c), kit.mat(0x6f4a32), kit.mat(0x7d8a5a)];
    for (let i = 0; i < nW; i++) { const g = new THREE.Group(); scene.add(g); const wheels = [];
      kit.box(g, [WAG, 0.4, 2.3], 0, [0, 0.8, 0], { material: blackM });
      kit.box(g, [WAG - 0.3, 2.2, 2.4], 0, [0, 1.2, 0], { material: wagM[i % 3] });
      kit.box(g, [WAG - 0.1, 0.3, 2.6], 0, [0, 3.4, 0], { material: kit.mat(0x5a5f66) });
      for (const x of [-WAG / 2 + 1.3, WAG / 2 - 1.3]) for (const z of [-1.0, 1.0]) { const wg = new THREE.Group(); wg.position.set(x, 0.55, z); g.add(wg); const w = new THREE.Mesh(wheelGeo, blackM); w.rotation.x = Math.PI / 2; w.scale.set(0.5, 1, 0.5); wg.add(w); wheels.push({ wg, r: 0.5 }); }
      cars.push({ g, wheels, len: WAG });
    }
    cars.forEach(c => (c.g.visible = false));
    return { cars };
  }
  // place a train with its front at u on fn; spin overrides wheel angle; slip = sparks/jitter
  function placeTrain(tr, fn, u, t, { spin = null, jit = 0, rev = false } = {}) {
    let off = 0;
    tr.cars.forEach((c, i) => {
      const uc = u - off - c.len / 2; off += c.len + GAP;
      const f = fn(uc + c.len / 2 - 1.2), b = fn(uc - c.len / 2 + 1.2);
      const dx = f.x - b.x, dy = f.y - b.y, dz = f.z - b.z, hl = Math.hypot(dx, dz) || 1e-3;
      c.g.position.set((f.x + b.x) / 2, (f.y + b.y) / 2 + 0.2, (f.z + b.z) / 2);
      c.g.rotation.set(jit ? Math.sin(t * 37 + i) * jit : 0, Math.atan2(-dz, dx), Math.atan2(dy, hl), 'YZX');
      c.g.visible = true;
      c.wheels.forEach(w => (w.wg.rotation.z = spin == null ? -uc / w.r : spin / w.r));
      if (c.rod) { const a = spin == null ? -uc / 0.95 : spin / 0.95; c.rod.position.set(-0.4 + Math.cos(a) * 0.45, 0.95 + Math.sin(a) * 0.45, 1.22); }
      if (c.puffs) c.puffs.forEach((m, k) => { const a = ((t * 1.6 + k / c.puffs.length) % 1); m.position.set(3.8 - a * 7, 5.2 + a * 3.2, Math.sin(k * 2.1) * 0.6 * a); m.scale.setScalar(0.5 + a * 1.6); m.material.opacity = 0.85 * (1 - a); });
    });
  }
  const hideTrain = tr => tr.cars.forEach(c => (c.g.visible = false));
  const trainA = makeTrain(3);
  const trainB = makeTrain(2, 0x2b2f36, 0x2e6fc2);
  // trial engines
  const trialCol = [[0x2f7a46, 0xd9a441], [0x8c2f2a, 0x2b2f36], [0x2e5a8c, 0xc23b2e], [0x3a3d42, 0xd9a441]];
  const trial = trialCol.map(([c, a]) => makeTrain(1, c, a));
  // sparks
  const sparkM = kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 1.5 });
  const sparks = []; for (let i = 0; i < 18; i++) { const m = kit.box(scene, [0.14, 0.14, 0.14], 0, [0, 0, 0], { material: sparkM, center: true }); m.castShadow = false; m.visible = false; sparks.push(m); }
  function sparkAt(car, t, on) {
    sparks.forEach((m, i) => {
      m.visible = on; if (!on) return;
      const w = car.wheels[(i % 2) + 2]; const a = ((t * 3.1 + i * 0.137) % 1);
      const lp = V3(w.wg.position.x - a * 2.4, 0.15 + a * 1.4 - a * a * 2.2 + 0.5, w.wg.position.z + Math.sign(w.wg.position.z) * (0.1 + a * 0.8));
      m.position.copy(car.g.localToWorld(lp)); m.scale.setScalar(1.2 - a);
    });
  }

  // ---------------- context: village, trees, road, cars, people ----------------
  const occupied = [];
  const houseM = [kit.mat(0xf1ece2), kit.mat(0xe6dccb), kit.mat(0xf3e3c4)], hRoof = kit.mat(0x6b6f75), hRoof2 = kit.mat(0x9a5a44), hWin = kit.mat(0x4a5a68);
  const rH = rng(11); let nh = 0;
  for (let i = 0; i < 600 && nh < 46; i++) {
    const x = -420 + rH() * 400, z = 96 + rH() * 140;
    if (z > 150 && z < 186) continue;
    if (Math.abs(z - 122) < 7 && x > -200) continue;
    if (Math.abs(x + 133) < 34 && Math.abs(z - 112) < 26) continue;
    if (occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < 13)) continue;
    occupied.push([x, z, 7]); nh++;
    const y = H(x, z), g = new THREE.Group(); g.position.set(x, y - 0.4, z); g.rotation.y = rH() * 0.5 - 0.25; scene.add(g);
    const w = 7 + rH() * 4, d = 8 + rH() * 4, hh = 4.5 + rH() * 4;
    kit.box(g, [w, hh, d], 0, [0, 0, 0], { material: houseM[i % 3] });
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.64, 3.6, 4, 1), i % 3 ? hRoof2 : hRoof); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.position.y = hh + 1.8; roof.castShadow = true; g.add(roof);
    for (const xx of [-w / 4, w / 4]) kit.box(g, [1.2, 1.2, d + 0.1], 0, [xx, hh * 0.55, 0], { material: hWin });
  }
  // station building at the foot of the climb
  { const s = sAtX(-120, 0, 600), p = MP(s), t = TAN(s), g = new THREE.Group(); g.position.set(p.x, H(p.x, p.z - 10), p.z - 10); g.rotation.y = Math.atan2(-t.z, t.x); scene.add(g);
    kit.box(g, [22, 6, 8], 0xefe1c4, [0, 0, 0]); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 13, 3.2, 4), hRoof2); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.42); rf.position.y = 7.6; g.add(rf);
    for (let k = -3; k <= 3; k++) kit.box(g, [1.3, 2.2, 8.1], 0, [k * 3, 2.6, 0], { material: hWin }); occupied.push([g.position.x, g.position.z, 15]); }
  // road + cars along the valley
  const roadM = kit.mat(0x6d6f73), roadZ = x => 140 + Math.sin(x * 0.006) * 6;
  for (let x = -560; x < 560; x += 10) { const z = roadZ(x); const m = kit.box(scene, [10.4, 0.3, 6], 0, [x, H(x, z) + 0.02, z], { material: roadM }); m.castShadow = false; }
  const cars = []; for (let i = 0; i < 8; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), x0: -540 + i * 140, v: i % 2 ? 11 : -9, lane: i % 2 ? 1.4 : -1.4 });
  on(t => cars.forEach(o => { const x = -540 + (((o.x0 + 540) + o.v * t) % 1080 + 1080) % 1080; const z = roadZ(x) + o.lane; o.c.position.set(x, H(x, z) + 0.2, z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  const strollers = []; const rP = rng(5);
  for (let i = 0; i < 26; i++) { const x = -400 + rP() * 360, z = 130 + rP() * 20; strollers.push({ p: kit.person(scene, [x, H(x, z), z]), x, z, ph: rP() * 6, v: (rP() - 0.5) * 2.4 }); }
  on(t => strollers.forEach(o => { const x = o.x + o.v * t; o.p.position.set(x, H(x, o.z) + Math.abs(Math.sin(t * 6 + o.ph)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  // conifers + broadleaf
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1, 5); trunkG.translate(0, 0.5, 0);
  const treeList = [], trunkList = []; const rT = rng(31);
  for (let i = 0; i < 16000 && treeList.length < 3200; i++) {
    const x = -580 + rT() * 1160, z = -440 + rT() * 800;
    const y = H(x, z); if (y > 112) continue;
    const sl = Math.abs(H(x + 2, z) - H(x - 2, z)) / 4 + Math.abs(H(x, z + 2) - H(x, z - 2)) / 4; if (sl > 1.25) continue;
    const q = near(x, z); if (q.d < 8.5) continue;
    if (Math.abs(x) < (z > -70 ? 28 : 8) && z < 66 && z > -150) continue;                 // naive line corridor
    if (z > 60 && z < 250 && rT() > 0.18) continue;                                         // valley floor: sparse
    if (x > LX0 - 30 && x < LX1 + 30 && z > 88 && z < 140) continue;                       // trials ground
    if (Math.abs(x - GX) < 50 && z > -84 && z < -20) continue;                              // ravine camera path
    if (Math.abs(x + 133) < 40 && Math.abs(z - 112) < 40) continue;                          // demo ramp
    if (Math.abs(z - roadZ(x)) < 6 || (z > 155 && z < 182)) continue;
    if (occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 3)) continue;
    const hgt = 8 + rT() * 9, wd = 2.3 + rT() * 1.6;
    treeList.push({ p: [x, y + 1.5, z], s: [wd, hgt, wd], c: rT() > 0.5 ? 0x3f7a45 : 0x4e8a4c });
    trunkList.push({ p: [x, y - 0.5, z], s: [1, 2.2, 1] });
  }
  inst(scene, kit.mat(0xffffff), treeList, coneG); inst(scene, kit.mat(0x7a5a3a), trunkList, trunkG);
  // fence posts close along the valley leg (hook motion) on the camera side (+z)
  const postList = []; for (let s = 40; s < sClimb + 30; s += 3.2) { const p = MP(s), t = TAN(s); postList.push({ p: [p.x - t.z * 4.6, p.y - 0.4, p.z + t.x * 4.6], s: [0.22, 1.6, 0.22] }); }
  inst(scene, kit.mat(0x7a5a3a), postList, boxG);
  const wireList = []; for (let s = 40; s < sClimb + 30; s += 3.2) { const a = MP(s), b = MP(s + 3.2), t = TAN(s); for (const hy of [0.7, 1.1]) wireList.push({ p: [(a.x + b.x) / 2 - t.z * 4.6, a.y - 0.4 + hy, (a.z + b.z) / 2 + t.x * 4.6], s: [3.25, 0.05, 0.05], r: Math.atan2(-(b.z - a.z), b.x - a.x) }); }
  inst(scene, kit.mat(0x5a4a3a), wireList, boxG, false);

  // experts in top hats (S0)
  const hatM = kit.mat(0x1a1a1a);
  const expertBase = (() => { const s = 345, p = MP(s), t = TAN(s); return { x: p.x - t.z * 9, z: p.z + t.x * 9, y: p.y }; })();
  const experts = []; for (let i = 0; i < 4; i++) { const x = expertBase.x + (i - 1.5) * 1.6, z = expertBase.z + (i % 2) * 1.2; const p = kit.person(scene, [x, H(x, z), z], 1.05); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10), hatM); hat.position.y = 1.85; p.add(hat); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 12), hatM); brim.position.y = 1.62; p.add(brim); experts.push(p); }
  on(t => experts.forEach((p, i) => { p.rotation.y = Math.sin(t * 7 + i * 1.3) * 0.5; }));

  // workers at tunnel B entrance (S11)
  const wk = []; const pB0p = MP(TB[0]), tB0 = TAN(TB[0]);
  for (let i = 0; i < 7; i++) {
    const along = -6 - (i % 4) * 2.6, lat = (i % 2 ? 1 : -1) * (1.0 + (i % 3) * 0.7);
    const x = pB0p.x + tB0.x * along - tB0.z * lat, z = pB0p.z + tB0.z * along + tB0.x * lat;
    const p = kit.person(scene, [x, Y(TB[0]) + 0.1, z], 1.05); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 10), kit.mat(0x8a6a3a)); hat.position.y = 1.72; p.add(hat);
    const pick = new THREE.Group(); pick.position.set(0, 1.25, 0.25); p.add(pick); kit.rod(pick, [0, 0, 0], [0.9, 0.5, 0], 0.04, 0x7a5a3a); kit.box(pick, [0.12, 0.6, 0.1], 0x3c4148, [0.9, 0.2, 0]);
    p.rotation.y = Math.atan2(-tB0.z, tB0.x); p.visible = false; wk.push({ p, pick, i });
  }
  const barrow = new THREE.Group(); scene.add(barrow); { const x = pB0p.x - tB0.x * 14 + tB0.z * 2.2, z = pB0p.z - tB0.z * 14 - tB0.x * 2.2; barrow.position.set(x, Y(TB[0]) + 0.3, z); kit.box(barrow, [1.6, 0.7, 1.0], 0x8a5a3c, [0, 0.3, 0]); for (let k = 0; k < 5; k++) kit.box(barrow, [0.45, 0.4, 0.45], 0x8f8a84, [-0.4 + (k % 3) * 0.4, 1.0 + Math.floor(k / 3) * 0.3, (k % 2) * 0.3 - 0.15]); barrow.visible = false; }
  const powder = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(puffGeo, kit.mat(0xd8d2c8, { unique: true, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); powder.push(m); }

  // trials ground: 4 lanes, start banner, finish flag, judges, spectators
  const laneFn = z => x => ({ x, y: LY(x), z });
  const lanes = LANES.map(z => buildTrack(laneFn(z), LX0 - 18, LX1 + 18, 2, true));
  const bannerG = new THREE.Group(); scene.add(bannerG);
  { const x = LX0 + 8; for (const z of [99, 133]) kit.box(bannerG, [0.5, 9, 0.5], 0x7a5a3a, [x, LY(x), z]); kit.box(bannerG, [0.3, 2.4, 34], 0xf4efe6, [x, LY(x) + 7.2, 116]); for (let k = 0; k < 8; k++) kit.box(bannerG, [0.32, 0.6, 2.2], k % 2 ? 0xc23b2e : 0x2e6fc2, [x, LY(x) + 8.7, 101 + k * 4.2]); }
  const flagG = new THREE.Group(); scene.add(flagG);
  { const x = LX1 - 10; flagG.position.set(x, LY(x), 100); kit.box(flagG, [0.3, 10, 0.3], 0xeeeeee, [0, 0, 0]); const fl = new THREE.Group(); fl.position.y = 9.4; flagG.add(fl); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) kit.box(fl, [0.9, 0.7, 0.06], (i + j) % 2 ? 0x111111 : 0xffffff, [0.45 + i * 0.9, -0.35 - j * 0.7, 0]); flagG.userData.fl = fl; }
  on(t => { flagG.userData.fl.rotation.y = Math.sin(t * 5) * 0.25; });
  const judges = []; for (let i = 0; i < 4; i++) { const x = LX0 + 18 + i * 1.8, z = 95; const p = kit.person(scene, [x, H(x, z), z], 1.05); const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 10), hatM); hat.position.y = 1.85; p.add(hat); judges.push(p); }
  const fans = []; const rF = rng(9); for (let i = 0; i < 30; i++) { const x = LX0 + 30 + rF() * 170, z = 90 + rF() * 4; const p = kit.person(scene, [x, H(x, z), z], 1); fans.push({ p, x, z, ph: rF() * 6 }); }
  on(t => { judges.forEach((p, i) => (p.rotation.y = Math.sin(t * 1.5 + i) * 0.5 - Math.PI / 2)); fans.forEach(o => { o.p.position.y = H(o.x, o.z) + Math.abs(Math.sin(t * 6 + o.ph)) * 0.25; }); });

  // ---------------- demo ramp (S4): a hinged track that flattens from steep to gentle ----------------
  const DEMO = { x: -150, z: 106 }, DL = 30;
  const demoG = new THREE.Group(); demoG.position.set(DEMO.x, H(DEMO.x, DEMO.z) + 0.2, DEMO.z); scene.add(demoG);
  const demoArm = new THREE.Group(); demoG.add(demoArm);
  { const tl = trackLists(u => ({ x: u, y: 0, z: 0 }), 0, DL, 2, true); inst(demoArm, bedM, tl.beds, boxG); inst(demoArm, sleeperM, tl.sls, boxG); inst(demoArm, railM, tl.rails, boxG); }
  const wedgeV = kit.rod(demoG, [0, 0, 0], [0, 1, 0], 0.35, 0, { material: glowM }), wedgeH = kit.rod(demoG, [0, 0, 0], [1, 0, 0], 0.35, 0, { material: glowM });
  demoG.visible = false;
  const demoTrain = makeTrain(1);
  let demoAng = 0.4;
  const demoFn = u => { const c = Math.cos(demoAng), s = Math.sin(demoAng); return { x: DEMO.x + u * c, y: demoG.position.y + u * s + 0.1, z: DEMO.z }; };

  // ---------------- Gus, cloth, gleam ----------------
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const cloth = kit.box(scene, [0.7, 0.12, 0.6], 0xff6b3d, [0, 0, 0], { center: true }); cloth.visible = false;
  const gleamM = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 1.6 });
  const gleams = []; for (let i = 0; i < 10; i++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.9, 0.08, 0.08], 0, [0, 0, 0], { material: gleamM, center: true }).castShadow = false; kit.box(g, [0.08, 0.9, 0.08], 0, [0, 0, 0], { material: gleamM, center: true }).castShadow = false; g.visible = false; gleams.push(g); }
  const shinyM = kit.mat(0xf4f8ff, { unique: true, metalness: 0.9, roughness: 0.08, emissive: 0xbfd8ff, emissiveIntensity: 0.0 });
  const GUSL = 0, GX0 = 236;                                                               // Gus works on lane 0, from x = GX0 forward
  const shinyRail = kit.box(scene, [18, 0.15, 0.13], 0, [0, 0, 0], { material: shinyM, center: true }); shinyRail.visible = false;

  // ---------------- labels ----------------
  const lab = (txt, h = 1, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const HUD = [];
  const hud = (txt, t0, t1, sx, sy, frac, opts) => { const s = lab(txt, 1, opts); s.name = txt; HUD.push({ s, t0, t1, sx, sy, frac }); return s; };
  const tThree = at(/^(three|3)/i, T0(4), T0(4) + 2.5), tHund = at(/^(hundred|100)/i, T0(4), T0(4) + 3.5);
  const t190 = at(/190/, T0(5), T0(5) + 4.5), tDozen = at(/^dozen/i, T0(6), T0(6) + 2.9);
  const t16 = at(/^16/, T0(8), T0(8) + 2.1), tStorey = at(/^storeys|^stories/i, T0(8), T0(8) + 3.5);
  const t46 = at(/^46/, T0(9), T0(9) + 2.8), tBr = at(/^(hundred|100)/i, T0(10), T0(10) + 1.4), t41 = at(/^41/, T0(10), T0(10) + 3.6);
  const t20k = at(/^20/, T0(11), T0(11) + 1.3), tDyn = at(/^dynamite/i, T0(11), T0(11) + 3.4), t900 = at(/^900/, T0(12), T0(12) + 2.4);
  const tFour = at(/^(Four|4)/i, T0(14), T0(14) + 0.2), tBav = at(/^Bavaria/i, T0(14), T0(14) + 2.5), tWH = at(/^World/i, T0(16), T0(16) + 3.0);
  const tGleam = at(/^gleam/i, T0(15), T0(15) + 2.2), tSlip = at(/^slips/i, T0(15), T0(15) + 3.6);
  hud('"Impossible!"', T0(0) + 2.2, T0(1), 0, 1.05, 0.11, { color: '#ffe0d0' });
  hud('wheels slip', T0(2) + 0.9, T0(3), 0, 1.0, 0.1, { color: '#ffb0a0' });
  hud('cog rail', T0(3) + 0.2, T0(4), 0, 1.12, 0.085);
  hud('too slow', T0(3) + 2.3, T0(4), 0, 0.78, 0.085, { color: '#ffb0a0' });
  hud('max 3 m rise', tThree, T0(5), 0, 1.12, 0.09);
  hud('per 100 m', tHund, T0(5), 0, 0.82, 0.08, { color: '#ffe6b8' });
  hud('190 m curves', t190, T0(6), 0, 1.05, 0.09);
  hud('12+ tunnels', tDozen, T0(7), 0, 1.05, 0.09);
  hud('16 viaducts', t16, T0(9), 0, 1.12, 0.09);
  hud('two storeys', tStorey, T0(9), 0, 0.82, 0.08, { color: '#ffe6b8' });
  hud('46 m high', t46, T0(10), 0, 1.05, 0.1);
  hud('100+ stone bridges', tBr, T0(11), 0, 1.12, 0.08);
  hud('≈ 41 km', t41, T0(11), 0, 0.82, 0.09, { color: '#ffe6b8' });
  hud('20,000 workers', t20k, T0(12), 0, 1.12, 0.085);
  hud('no dynamite yet', tDyn, T0(12), 0, 0.82, 0.075, { color: '#ffe6b8' });
  hud('≈ 900 m up', t900, T0(13), 0, 1.05, 0.1);
  hud('LOCOMOTIVE TRIALS', T0(13) + 2.4, T0(14), 0, 1.08, 0.085);
  hud('4 engines', tFour, T0(15), 0, 1.12, 0.085);
  hud('BAVARIA WINS', tBav, T0(15), 0, 0.82, 0.095, { color: '#ffe08a' });
  hud('World Heritage', tWH, T0(17), 0, 1.08, 0.095, { color: '#fff1c4' });
  hud('first railway · 1998', tWH + 0.5, T0(17), 0, 0.8, 0.07, { color: '#fff1c4' });
  hud('SEMMERING RAILWAY', T0(17) + 0.1, T0(18), 0, 1.1, 0.1);
  hud('Austria · 1854', T0(17) + 0.6, T0(18), 0, 0.82, 0.07, { color: '#fff1c4' });
  const warn = lab('!', 9, { color: '#ff4a2e', stroke: '#ffffff' }); warn.name = 'warn';
  const bGus = kit.bubble(scene, 'Too shiny?', [0, 0, 0], 1); bGus.visible = false; bGus.name = 'gus';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';
  // radius demo on the east horseshoe
  const hsC = { x: 140, z: 10 };
  const radRods = [0, 1, 2].map(k => { const s = lerp(sLeg1End - 50, sMidStart, k / 2), p = MP(s); return kit.rod(scene, [hsC.x, p.y + 2, hsC.z], [p.x, p.y + 2, p.z], 0.5, 0, { material: kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }) }); });
  radRods.forEach(r => (r.visible = false));
  // height bar beside the viaduct (S9)
  const vMid = via.localToWorld(V3(VL / 2 + PLO * 0.5, 0, 9));
  const hBar = kit.rod(scene, [vMid.x, H(vMid.x, vMid.z), vMid.z], [vMid.x, DECK, vMid.z], 0.6, 0, { material: kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 }) }); hBar.visible = false;

  // ---------------- timeline helpers ----------------
  const uHook = t => 250 + 21 * t;                                          // train on the valley leg
  const uS6 = t => TA[0] - 70 + 17 * (t - T0(6));                          // into tunnel A
  const uS16 = t => VD[0] - 70 + 15 * (t - T0(16));                        // across the viaduct
  const viaPop = (j, t) => {                                               // pop schedule for bays in S8
    const b = viaBays[j]; const ta = T0(8) + 0.2 + (b.tier === 0 ? 0 : b.tier === 0.5 ? 1.25 : 1.5) + (b.tier === 1 ? (b.lx / VL) * 1.8 : b.tier === 0 ? (b.lx / VL) * 1.0 : 0);
    return t < T0(8) ? 0 : prog(t, ta, 0.4, ease.back);
  };
  const gusPos = (x) => V3(x, LY(x) + 0.42, LANES[GUSL] - 0.72);

  on(t => {
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    // main track visibility
    trackUp.visible = t >= T0(6); trackTop.visible = t >= T0(6); trackVia.visible = t >= T0(8) + 3.6;
    route.visible = (t >= T0(5) && t < T0(6)) || (t >= T0(7) && t < T0(8) + 3.6); route.count = t < T0(5) ? 0 : Math.round(routeN * prog(t, T0(5) + 0.1, D(5) * 0.8, ease.inOut));
    if (t >= T0(7) && t < T0(8)) { glowM.emissiveIntensity = 0.8 + 0.6 * Math.abs(Math.sin(t * 7)); } else glowM.emissiveIntensity = 0.8;
    radRods.forEach((m, i) => { m.visible = t >= T0(5) + 1.6 && t < T0(6); if (m.visible) kit.growRod(m, prog(t, T0(5) + 1.6 + i * 0.25, 0.6, ease.out)); });
    // portals pop in S6, stay
    portals.forEach((p, i) => { const k = t < T0(6) ? 0 : prog(t, T0(6) + 0.2 + i * 0.25, 0.45, ease.back); p.g.visible = k > 0.001; p.g.scale.setScalar(Math.max(0.001, k)); });
    // viaduct
    viaBays.forEach((b, j) => { const k = viaPop(j, t); b.g.visible = k > 0.001; b.g.scale.set(1, Math.max(0.001, k), 1); });
    deckG.visible = t >= T0(8) + 3.3;
    warn.visible = t >= T0(7) + 0.5 && t < T0(8); if (warn.visible) { const p = MP((VD[0] + VD[1]) / 2); warn.position.set(p.x, p.y + 12, p.z); kit.popScale(warn, prog(t, T0(7) + 0.5, 0.4, ease.back)); }
    hBar.visible = t >= T0(9) + 0.3 && t < T0(10); if (hBar.visible) kit.growRod(hBar, prog(t, T0(9) + 0.3, 1.0, ease.out));
    smallBr.forEach(b => { const k = t < T0(10) ? 0 : prog(t, T0(10) + 0.3 + b.i * (2.6 / b.n), 0.35, ease.back); b.g.visible = k > 0.001; b.g.scale.setScalar(Math.max(0.001, k)); });
    // naive line + rack + rope
    naive.visible = t >= T0(1) && t < T0(4);
    naive.userData.grow(prog(t, T0(1) + 0.15, 1.6, ease.out));
    teeth.visible = t >= T0(3) && t < T0(4); teeth.count = Math.round(teethList.length * prog(t, T0(3) + 0.1, 1.6, ease.linear));
    winch.visible = t >= T0(3) + 0.9 && t < T0(4); if (winch.visible) { winch.scale.setScalar(Math.max(0.01, prog(t, T0(3) + 0.9, 0.4, ease.back))); winch.userData.drum.rotation.x = t * 1.2; }
    // demo ramp
    demoG.visible = t >= T0(4) && t < T0(5);
    demoAng = lerp(0.42, 0.06, prog(t, (tThree ?? T0(4) + 2.5) - 0.3, 1.1, ease.inOut));
    demoArm.rotation.z = demoAng;
    { const c = Math.cos(demoAng), s = Math.sin(demoAng); wedgeH.position.set(0, 0.1, 1.9); wedgeH.userData.len = DL * c; wedgeH.scale.set(1, DL * c, 1); wedgeH.quaternion.setFromAxisAngle(V3(0, 0, 1), -Math.PI / 2);
      wedgeV.position.set(DL * c, 0.1, 1.9); wedgeV.scale.set(1, Math.max(0.01, DL * s), 1); }
    // workers
    const wkOn = t >= T0(11) && t < T0(12); wk.forEach(o => { o.p.visible = wkOn; o.pick.rotation.z = -0.6 + Math.abs(Math.sin(t * 5 + o.i * 1.1)) * 1.6; }); barrow.visible = wkOn;
    powder.forEach((m, i) => { const a = (t - (T0(11) + 1.3 + i * 0.06)); m.visible = wkOn && a > 0; if (!m.visible) return; const k = clamp(a / 2.2); const dir = V3(-tB0.x, 0, -tB0.z); m.position.set(pB0p.x + dir.x * (1 + k * 9) + Math.sin(i * 2.3) * k * 4, Y(TB[0]) + 3 + k * 5 + Math.cos(i * 1.7) * k * 2, pB0p.z + dir.z * (1 + k * 9) + Math.cos(i * 2.3) * k * 4); m.scale.setScalar(0.5 + k * 2.0); m.material.opacity = 0.85 * (1 - k * 0.7); });

    // --- trains ---
    hideTrain(trainA); hideTrain(trainB); hideTrain(demoTrain); trial.forEach(hideTrain);
    let sparkCar = null;
    if (t < T0(1)) placeTrain(trainA, MP, uHook(t), t);
    else if (t >= T0(2) && t < T0(3)) {                                     // slipping on the naive line
      const a = t - T0(2), u = 62 + Math.min(a, 1.2) * 2.5 - Math.max(0, a - 1.2) * 4.2;
      placeTrain(trainA, NV, u, t, { spin: -t * 9, jit: 0.015 }); sparkCar = trainA.cars[0];
    } else if (t >= T0(3) && t < T0(4)) {                                   // rope-hauled wagon crawling + queue
      const u = 118 + (t - T0(3)) * 1.1; const w = trainB.cars[2]; placeTrain({ cars: [w] }, NV, u, t);
      const top = NV(148); rope.visible = true; rope.position.set(0, w.g.position.y + 1.2, w.g.position.z - 3.4); const dz = top.z - (w.g.position.z - 3.4), dy = top.y + 2.5 - (w.g.position.y + 1.2); rope.userData.len = Math.hypot(dz, dy); rope.scale.set(1, rope.userData.len, 1); rope.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0, dy, dz).normalize());
      hideTrain(trainA);
      trainB.cars[0].g.visible = false; trainB.cars[1].g.visible = false;
    } else if (t >= T0(4) && t < T0(5)) {
      const steep = demoAng > 0.25, a = t - T0(4), tf = (tThree ?? T0(4) + 2.5) + 0.6; const u = steep ? 10 + Math.sin(a * 3) * 0.5 - a * 0.9 : 8 + Math.max(0, t - tf) * 6.5;
      placeTrain(demoTrain, demoFn, Math.min(u, DL - 1), t, steep ? { spin: -t * 9, jit: 0.01 } : {}); if (steep) sparkCar = demoTrain.cars[0];
    } else if (t >= T0(6) && t < T0(7)) placeTrain(trainA, MP, uS6(t), t);
    else if (t >= T0(10) && t < T0(11)) placeTrain(trainA, MP, sMidStart + 40 + 16 * (t - T0(10)), t);
    else if (t >= T0(12) && t < T0(13)) placeTrain(trainA, MP, TS[0] - 64 + 13 * (t - T0(12)), t);
    else if (t >= T0(16)) placeTrain(trainA, MP, uS16(t), t);
    if (t < T0(2) || t >= T0(3)) rope.visible = t >= T0(3) && t < T0(4);
    // trials
    if (t >= T0(13) && t < T0(15)) {
      trial.forEach((tr, k) => {
        const base = LX0 + 16, a = Math.max(0, t - T0(14) - 0.3);
        const v = [9.5, 7.2, 6.4, 5.4][k], x = t < T0(14) ? base + Math.sin(t * 2 + k) * 0.05 : base + Math.min(LX1 - 6 - base, v * a + (k === 0 ? 0.6 * a * a : 0));
        placeTrain(tr, laneFn(LANES[k]), x, t, t < T0(14) ? { spin: 0 } : {});
      });
    }
    // --- Gus gag on lane 0 ---
    const g0 = T0(15); let gOn = false;
    shinyRail.visible = false; gleams.forEach(g => (g.visible = false)); cloth.visible = false;
    if (t >= g0 && t < T0(16)) {
      gOn = true; const a = t - g0, tb = (tSlip ?? g0 + 3.6) - 0.25;
      const rub = clamp(a / 2.1), gx = GX0 + rub * 7;                     // polishes forward along the rail
      gus.scale.setScalar(1.25);
      const flee = prog(t, tb - 0.45, 0.7, ease.out);
      gus.position.copy(gusPos(gx)).add(V3(flee * 1.2, flee * 2.6 + Math.sin(t * 9) * 0.1 * flee, -flee * 1.5));
      gus.rotation.set(0, flee > 0 ? 0.6 : (a < 2.1 ? 0 : lerp(0, 1.1, prog(t, g0 + 2.1, 0.4))), a < 2.1 ? Math.sin(a * 16) * 0.18 - 0.15 : 0);
      gus.userData.flap(t, flee > 0.01);
      cloth.visible = a < 2.2; cloth.position.copy(gusPos(gx + 0.9)).add(V3(Math.sin(a * 16) * 0.35, -0.22, 0)); cloth.rotation.y = Math.sin(a * 16) * 0.3;
      shinyRail.visible = true; const len = Math.max(0.2, rub * 7 + 1); shinyRail.scale.set(len / 18, 1, 1); shinyRail.position.set(GX0 - 0.5 + len / 2, LY(GX0 + len / 2) + 0.24, LANES[GUSL] - 0.72); shinyRail.rotation.z = Math.atan2(7.5, LX1 - LX0);
      shinyM.emissiveIntensity = 0.4 + 0.5 * Math.abs(Math.sin(t * 5));
      gleams.forEach((g, i) => { const x = GX0 + (i / 10) * 7, ta = g0 + (i / 10) * 2.1 + 0.15; const k = clamp((t - ta) / 0.6); g.visible = k > 0 && k < 1; if (!g.visible) return; g.position.set(x, LY(x) + 1.0 + k * 0.6, LANES[GUSL] - 1.0); g.rotation.z = k * 2; g.scale.setScalar(Math.sin(k * Math.PI) * 1.2); });
      // Bavaria arrives, hits the shiny stretch, spins and slides back
      const tr = trial[0];
      let x; if (t < tb) x = GX0 + 4 - 14 * (tb - t); else x = GX0 + 4 - 2.6 * (t - tb) * (t - tb);
      const slipping = t >= tb;
      placeTrain(tr, laneFn(LANES[GUSL]), x, t, slipping ? { spin: -t * 12, jit: 0.012 } : {}); if (slipping) sparkCar = tr.cars[0];
    } else if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(1.8);
      const p = endSeat(); const k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gus.position.copy(V3(p.x - 3, p.y + 3.5, p.z + 3).lerp(p, k));
      const cp = V3(...endCam(t).pos); const face = Math.atan2(-(cp.z - p.z), cp.x - p.x);
      gus.rotation.set(0, face + 0.5 + Math.sin(t * 3.2) * 0.1 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
      gus.children.forEach(c => { if (!c.userData.side) return; const w = c.children[0], f = k >= 0.98; if (f) c.rotation.x = 1.25 * c.userData.side; w.scale.z = f ? 0.62 : 1; w.position.z = (f ? 0.27 : 0.42) * c.userData.side; });
    }
    gus.visible = gOn;
    sparkAt(sparkCar || trainA.cars[0], t, !!sparkCar);
  });
  // Gus's seat on the outer parapet of the viaduct (end shot)
  function endSeat() { const w = via.localToWorld(V3(VL * 0.42, 0, 3.05)); return V3(w.x, deckAt(VL * 0.42) + 1.3, w.z); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const clampCam = (p, m = 2.5) => { p[1] = Math.max(p[1], H(p[0], p[2]) + m); return p; };
  // S0 hook: low beside the train on the valley leg, fence posts flashing past, then rise to the mountain wall
  dir.follow(0, (t, u) => {
    const s = uHook(t) - 6, p = MP(s), tn = TAN(s), k2 = smooth(0.5, 1, u);
    const lat = lerp(6.0, 14, k2), back = lerp(-15, 16, smooth(0, 1, u));
    const pos = [p.x - tn.z * lat - tn.x * back, p.y + lerp(1.8, 10, k2), p.z + tn.x * lat - tn.z * back];
    const look = [lerp(p.x - tn.x * 1, 40, k2), lerp(p.y + 2.2, 42, k2), lerp(p.z - tn.z * 1, -60, k2)];
    return { pos, look };
  });
  // S1: from the valley floor, tilt up the straight naive line as it grows
  dir.follow(T0(1), (t, u) => ({ pos: [lerp(18, 12, u), lerp(7, 24, u), lerp(84, 74, u)], look: [0, lerp(9, 40, u), lerp(46, -40, u)] }));
  // S2: close on the slipping wheels
  dir.follow(T0(2), (t, u) => { const c = trainA.cars[0].g.position; return { pos: clampCam([lerp(7.5, 6.0, u), c.y + lerp(1.0, 2.0, u), c.z + lerp(5, -1, u)], 1.2), look: [0, c.y + 1.2, c.z - 1.5] }; });
  // S3: rack teeth and the rope winch, up the naive line
  dir.follow(T0(3), (t, u) => { const p = NV(lerp(96, 122, u)), q = NV(lerp(112, 140, u)); return { pos: clampCam([lerp(3.5, 15, u), p.y + lerp(2.2, 9, u), p.z + lerp(2, 4, u)], 1.5), look: [0, q.y + 1, q.z] }; });
  // S4: side view of the demo ramp
  dir.follow(T0(4), (t, u) => ({ pos: [DEMO.x + lerp(2, 24, u), demoG.position.y + lerp(3, 7, u), DEMO.z + lerp(22, 32, u)], look: [DEMO.x + lerp(12, 17, u), demoG.position.y + lerp(7, 4, u), DEMO.z] }));
  // S5: high front view, route grows along the slopes
  dir.add({ t0: T0(5), from: { pos: [170, 150, 230], look: [20, 20, -40] }, to: { pos: [-110, 210, 230], look: [0, 24, -50] }, push: 0.12, drift: 0.2, fov: 62 });
  // S6: behind and beside the train as it dives into tunnel A
  dir.follow(T0(6), (t, u) => { const s = uS6(t) - 8, p = MP(s), tn = TAN(s); const lat = lerp(9, 14, u); return { pos: clampCam([p.x - tn.x * 16 + tn.z * lat, p.y + lerp(6, 9, u), p.z - tn.z * 16 - tn.x * lat]), look: [p.x + tn.x * 14, p.y + 2, p.z + tn.z * 14] }; });
  // S7-S8: up the gorge from below, line over the void, then arches pop and the camera rises
  dir.follow(T0(7), (t, u) => { const k = u * 0.6; const c = V3(GX + lerp(-34, 30, k), 0, -92 + lerp(74, 50, k)); return { pos: clampCam([c.x, lerp(74, 50, k), c.z], 4), look: [GX + lerp(-8, 8, k), lerp(24, 30, k), -92] }; });
  // S8: close sweep along the arches as they pop, rising from the gorge floor to the deck
  dir.follow(T0(8), (t, u) => { const c = via.localToWorld(V3(lerp(VL * 0.18, VL * 0.78, u), 0, lerp(24, 32, u))), l = via.localToWorld(V3(lerp(VL * 0.3, VL * 0.66, u), 0, 0)); return { pos: clampCam([c.x, lerp(12, 54, u), c.z], 3), look: [l.x, lerp(16, 44, u), l.z] }; });
  // S9: beside the height bar
  dir.follow(T0(9), (t, u) => { const c = V3(vMid.x + lerp(-30, -8, u), lerp(10, 50, u), vMid.z + lerp(24, 18, u)); return { pos: clampCam(c.toArray(), 3), look: [vMid.x + 4, lerp(12, 44, u), vMid.z - 8] }; });
  // S10: high aerial sweep over the winding line
  dir.add({ t0: T0(10), orbit: { center: [0, 30, -30], radius: 260, radius2: 220, height: 200, height2: 170, a0: 0.55, a1: -0.15, lookY: 0 }, push: 0, drift: 0, fov: 55 });
  // S11: workers at the tunnel face
  dir.follow(T0(11), (t, u) => { const o = V3(-tB0.x, 0, -tB0.z), sd = V3(-tB0.z, 0, tB0.x); const p = pB0p; const d = lerp(20, 13, u), l = lerp(2, 8, u); return { pos: clampCam([p.x + o.x * d + sd.x * l, Y(TB[0]) + lerp(4, 6.5, u), p.z + o.z * d + sd.z * l]), look: [p.x + o.x * 5, Y(TB[0]) + 3, p.z + o.z * 5] }; });
  // S12: climb alongside to the summit portal
  dir.follow(T0(12), (t, u) => { const s = lerp(TS[0] - 60, TS[0] - 14, u), p = MP(s), tn = TAN(s); return { pos: clampCam([p.x - tn.z * 16 - tn.x * 6, p.y + lerp(4, 16, u), p.z + tn.x * 16 - tn.z * 6], 3), look: [lerp(p.x, MP(TS[0]).x, u), p.y + lerp(3, 10, u), lerp(p.z, MP(TS[0]).z, u)] }; });
  // S13-S14: trials, along the lanes from the spectators' side
  dir.follow(T0(13), (t, u) => {
    if (t < T0(14)) { const k = (t - T0(13)) / D(13); return { pos: [LX0 + lerp(2, 18, k), LY(LX0) + lerp(5, 7, k), 96 - lerp(10, 16, k)], look: [LX0 + 22, LY(LX0) + 3, 117] }; }
    const lead = trial[0].cars[0].g.position, k = (t - T0(14)) / D(14);
    return { pos: [lead.x - lerp(4, 10, k), lead.y + lerp(7, 10, k), 80], look: [lead.x + 6, lead.y + 1, 114] };
  });
  // S15: Gus gag, low side view
  dir.follow(T0(15), (t, u) => { const x = lerp(GX0 + 3.5, GX0 + 5, u); return { pos: [x + 1.5, LY(x) + 7.5, LANES[GUSL] - lerp(13.5, 12.5, u)], look: [x, LY(x) + 1.2, LANES[GUSL] + 1] }; });
  // S16-S17: golden orbit around the viaduct as the train crosses
  { const c = via.localToWorld(V3(VL / 2, 0, 0)); dir.add({ t0: T0(16), orbit: { center: [c.x, 26, c.z], radius: 100, radius2: 72, height: 22, height2: 30, a0: 1.0, a1: -0.55, lookY: 8 }, push: 0, drift: 0 }); }
  // S18: Gus on the parapet, camera glides alongside at a steady distance
  dir.follow(T0(18), (t, u) => endCam(t));
  function endCam(t) { const u = clamp((t - T0(18)) / (END - T0(18))); const p = endSeat(), d = 11.5, a = lerp(-0.45, 0.22, u); const out = via.localToWorld(V3(0, 0, 1)).sub(via.localToWorld(V3(0, 0, 0))).normalize(), al = via.localToWorld(V3(1, 0, 0)).sub(via.localToWorld(V3(0, 0, 0))).normalize();
    const dv = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(al, Math.sin(a));
    return { pos: [p.x + dv.x * d, p.y + 1.2, p.z + dv.z * d], look: [p.x, p.y + 4.2, p.z] }; }

  // punches
  dir.punch([T0(1) + 0.4, T0(2), T0(3) + 0.2, tThree, T0(5) + 0.3, t190, tDozen, T0(7), t16, tStorey, t46, t41, t20k, tDyn, t900, T0(13) + 0.3, tFour, tBav, T0(15) + 0.3, tSlip, tWH, T0(17) + 0.2].filter(x => x != null).map(t => ({ t, amount: 8 })));

  // HUD + overlays after the camera is placed
  const _v = new THREE.Vector3();
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = h.t0 != null && t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    if (t >= T0(15) + 3.5 && t < T0(16)) { _v.copy(gus.position).add(V3(0, 1.4, 0)).project(cam); placeHud(bGus, cam, clamp(_v.x + 0.05, -0.7, 0.4), clamp(_v.y * 1.78 + 0.2, 0.45, 1.1), 0.075, prog(t, T0(15) + 3.5, 0.4, ease.back)); } else bGus.visible = false;
    if (t >= T0(18) + 0.6) { _v.copy(gus.position).add(V3(0, 1.5 * gus.scale.y, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.18, -0.6, 0.45), Math.min(_v.y * 1.78 - 0.05, -0.36), 0.075, prog(t, T0(18) + 0.6, 0.4, ease.back)); } else bNext.visible = false;
    avoidBand(cam, warn, 0.40, 0.60);
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  portals.forEach((p, i) => sfx.push({ t: T0(6) + 0.2 + i * 0.25 + 0.2, type: 'thud' }));
  [0, 1, 2, 3, 4].forEach(j => sfx.push({ t: T0(8) + 0.4 + j * 0.2, type: 'thud' }));
  sfx.push({ t: T0(7) + 0.5, type: 'ding' }, { t: T0(11) + 1.3, type: 'thud' }, { t: tBav ?? T0(14) + 2, type: 'ding' }, { t: T0(15) + 3.5, type: 'pop' }, { t: T0(18) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`semmering: L ${L.toFixed(0)}, sClimb ${sClimb.toFixed(0)}, G ${(G * 100).toFixed(1)}%, TA ${TA.map(v => v.toFixed(0))}, TB ${TB.map(v => v.toFixed(0))}, VD ${VD.map(v => v.toFixed(0))} deck ${DECK.toFixed(1)}, gorge ground ${groundAt(VL / 2).toFixed(1)}, trees ${treeList.length}, bridges ${smallBr.length}`);
  return { director: dir, update, sfx };
}

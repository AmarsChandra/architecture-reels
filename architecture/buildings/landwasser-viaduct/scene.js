// Landwasser Viaduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the Landwasser gorge runs along direction r. The line comes south (-z) along a plateau, reaches the rim at S,
// crosses on a curved viaduct (radius 100 m, six 20 m arches, five piers) and enters a tunnel portal at E in a sheer cliff.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst } from './lib.js';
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

  // ---------------- line geometry ----------------
  const R = 100, LV = 136, NSP = 6, PITCH = LV / NSP, DECK = 65, SPRING = 50;
  const SX = 0, SZ = 40;                                   // S: start of the viaduct (gorge rim), heading -z
  // bent path with curvature k/R (k=0 straight, k=1 the real 100 m radius); heading angle th = k*u/R
  function B(u, k = 1) {
    if (u <= 0) return { x: SX, z: SZ - u, hx: 0, hz: -1 };
    if (k < 1e-4) return { x: SX, z: SZ - u, hx: 0, hz: -1 };
    const Rk = R / k, th = u / Rk;
    return { x: SX + Rk * (1 - Math.cos(th)), z: SZ - Rk * Math.sin(th), hx: Math.sin(th), hz: -Math.cos(th) };
  }
  const Ep = B(LV, 1), hE = { x: Ep.hx, z: Ep.hz };          // portal point + heading into the cliff
  const C = { x: SX + R, z: SZ };                            // curve centre
  // train path: approach, viaduct, tunnel
  function P(u) {
    if (u <= LV) { const b = B(u, 1); return { x: b.x, y: DECK, z: b.z, hx: b.hx, hz: b.hz }; }
    const k = u - LV; return { x: Ep.x + hE.x * k, y: DECK, z: Ep.z + hE.z * k, hx: hE.x, hz: hE.z };
  }
  // gorge frame
  const Mb = B(LV / 2), M = { x: Mb.x, z: Mb.z };
  const nl = Math.hypot(Ep.x - SX, Ep.z - SZ), n = { x: (Ep.x - SX) / nl, z: (Ep.z - SZ) / nl }, r = { x: -n.z, z: n.x };
  const sOf = (x, z) => (x - M.x) * n.x + (z - M.z) * n.z, aOf = (x, z) => (x - M.x) * r.x + (z - M.z) * r.z;
  const sEOf = (x, z) => (x - Ep.x) * hE.x + (z - Ep.z) * hE.z;
  const WP = (s, a) => ({ x: M.x + n.x * s + r.x * a, z: M.z + n.z * s + r.z * a });

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.043 + z * 0.021) * 0.8 + Math.sin(x * 0.017 - z * 0.037) * 1.1 + Math.sin(x * 0.091 + z * 0.067) * 0.4;
  const Hn = s => { const q = clamp((-s - 8) / 55); let y = 64 * Math.pow(q, 1.25); if (-s > 93) y = 64 + (-s - 93) * 0.55; return y; };
  const Hs = s => { const q = clamp((s - 8) / 52); let y = 60 * Math.pow(q, 1.5); if (s > 60) y = 60 + (s - 60) * 1.2; return y; };
  function H(x, z) {
    const s = sOf(x, z), as = Math.abs(s);
    let y = as < 8 ? -1.4 : s < 0 ? Hn(s) : Hs(s);
    y += nz(x, z) * (as < 9 ? 0.2 : 1) * (1 + Math.max(0, as - 70) * 0.04);
    if (z > 36) { const d = Math.abs(x - SX), w = smooth(36, 46, z); y = lerp(y, lerp(64, y, smooth(6, 30, d)), w); }   // approach corridor
    const sE = sEOf(x, z); if (sE > 0) y = lerp(y, Math.max(y, 150 + nz(x * 2, z * 2) * 6), smooth(0, 8, sE) * smooth(18, 34, s));
    return y;
  }
  const colorFn = (c, y, sl, x, z) => {
    const s = sOf(x, z), sE = sEOf(x, z);
    if (Math.abs(s) < 8.5) c.set(0xa89f90);
    else if (sE > -2 && y > 60 && s > 16) c.set(0x8e8984);
    else if (sl > 1.9) c.set(0x9b948a);
    else if (sl > 1.1) c.set((Math.floor(x / 9) + Math.floor(z / 7)) % 3 ? 0x5f8a4a : 0x8a8a78);
    else if (sl > 0.7) c.set(0x6f9a52);
    else c.set((Math.floor(x / 17) + Math.floor(z / 13)) % 2 ? 0x8cc16b : 0x7db55f);
  };
  const terr = terrain(scene, [-420, -430, 480, 470], 5, H, colorFn);
  // river + foam
  const waterM = kit.mat(0x6fb3d2, { roughness: 0.3, unique: true });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(1000, 15), waterM); river.rotation.set(-Math.PI / 2, 0, 0);
  const riverG = new THREE.Group(); riverG.add(river); riverG.position.set(M.x, -0.5, M.z); riverG.rotation.y = Math.atan2(-r.z, r.x); scene.add(riverG);
  river.receiveShadow = true;
  const foamM = kit.mat(0xeef7fb), foam = [];
  for (let i = 0; i < 90; i++) { const m = kit.box(riverG, [2.6, 0.12, 0.6], 0, [0, 0, 0], { material: foamM }); m.castShadow = false; foam.push({ m, a0: -450 + i * 10, dz: ((i * 37) % 11) - 5 }); }
  let riverLevel = -0.5;
  on(t => foam.forEach(f => { const a = -450 + (((f.a0 + 450) + t * (11 + (riverLevel + 0.5) * 3)) % 900); f.m.position.set(a, riverLevel + 0.08 + 0.5, f.dz * (1 + (riverLevel + 0.5) * 0.15)); f.m.rotation.y = Math.sin(t * 3 + f.a0) * 0.3; }));

  // ---------------- cliff (vertical face through E, perpendicular to the track) ----------------
  const cliff = new THREE.Group(); cliff.position.set(Ep.x, 0, Ep.z); cliff.rotation.y = Math.atan2(-hE.z, hE.x); scene.add(cliff);
  const rockM = kit.mat(0x8f8a84), rockM2 = kit.mat(0x7d7873), rockM3 = kit.mat(0xa29c94);
  kit.box(cliff, [140, 154, 320], 0, [70, -6, -100], { material: rockM });
  const rr = rng(902), chunks = [], strata = [];
  for (let i = 0; i < 260; i++) {
    const zl = -250 + rr() * 308, y = -4 + rr() * 150, sz = 2.5 + rr() * 6;
    if (Math.hypot(zl, (y - 68) * 0.8) < 11) continue;
    chunks.push({ p: [-rr() * 1.2, y, zl], s: [sz * 0.8, sz * (0.6 + rr() * 0.6), sz], r: rr() * 3, rx: rr() * 3, c: [0x8f8a84, 0x7d7873, 0xa29c94, 0x6f6a66][i % 4] });
  }
  inst(cliff, kit.mat(0xffffff), chunks, new THREE.DodecahedronGeometry(0.6, 0));
  for (let y = 4; y < 148; y += 6.5) for (let zl = -250; zl < 55; zl += 14 + rr() * 16) {
    if (Math.abs(zl) < 14 && y > 56 && y < 80) continue;
    strata.push({ p: [-0.35, y, zl], s: [0.8, 0.9 + rr() * 1.6, 8 + rr() * 16], c: rr() > 0.5 ? 0x9a948c : 0x77726d });
  }
  inst(cliff, kit.mat(0xffffff), strata);
  // ledges with shrubs
  const shrubList = [];
  for (let i = 0; i < 70; i++) { const zl = -240 + rr() * 290, y = 6 + rr() * 140; if (Math.hypot(zl, y - 68) < 14) continue; shrubList.push({ p: [-1.5, y, zl], s: [2.2, 1.5, 2.2], c: rr() > 0.5 ? 0x5f8f48 : 0x6f9f52 }); }
  inst(cliff, kit.mat(0xffffff), shrubList, new THREE.IcosahedronGeometry(1, 0));
  // portal: stone frame + dark opening
  const ow = 5.4, oh = 4.0, orad = ow / 2;
  const holeShape = (w, h, rad) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.absarc(0, h, rad, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };
  const frameS = (() => { const q = new THREE.Shape(); q.moveTo(-4.5, -0.6); q.lineTo(4.5, -0.6); q.lineTo(4.5, 5.4); q.absarc(0, 5.4, 4.5, 0, Math.PI, false); q.lineTo(-4.5, -0.6); return q; })(); frameS.holes.push(holeShape(ow, oh, orad));
  const frameGeo = new THREE.ExtrudeGeometry(frameS, { depth: 1.8, bevelEnabled: false });
  const portalG = new THREE.Group(); portalG.position.set(0, DECK - 0.2, 0); portalG.rotation.y = -Math.PI / 2; cliff.add(portalG);
  const frame = new THREE.Mesh(frameGeo, kit.mat(0xc7bba8)); frame.castShadow = frame.receiveShadow = true; portalG.add(frame);   // extrudes toward local +z = world -heading (out of the face)
  const darkM = new THREE.MeshBasicMaterial({ color: 0x121315 });
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(holeShape(ow, oh, orad)), darkM); dark.position.z = 0.25; portalG.add(dark);
  const portalGlow = kit.box(portalG, [10.5, 0.5, 0.5], 0xffc94a, [0, 11, 1.6], { unique: true, emissive: 0xffa400, emissiveIntensity: 1.2 }); portalGlow.visible = false;

  // ---------------- track builder (instanced) ----------------
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), sleeperM = kit.mat(0x6b5a4a), bedM = kit.mat(0xa89b86);
  function trackLists(fn, u0, u1, step = 2, bed = true) {
    const beds = [], rails = [], sls = [];
    for (let u = u0; u < u1 - 0.01; u += step) {
      const a = fn(u), b = fn(Math.min(u1, u + step));
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, hl = Math.hypot(dx, dz) || 1e-3, len = Math.hypot(hl, dy);
      const yaw = Math.atan2(-dz, dx), pit = Math.atan2(dy, hl), nx = -dz / hl, nzz = dx / hl;
      const m = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
      if (bed) beds.push({ p: [m[0], m[1] - 0.3, m[2]], s: [len + 0.05, 0.6, 3.4], r: yaw, rz: pit });
      for (const k of [-0.55, 0.55]) rails.push({ p: [m[0] + nx * k, m[1] + 0.22, m[2] + nzz * k], s: [len + 0.03, 0.14, 0.12], r: yaw, rz: pit });
      for (let q = 0; q < step; q += 1.0) { const f = fn(u + q), g = fn(u + q + 0.5); sls.push({ p: [f.x, f.y + 0.07, f.z], s: [0.28, 0.14, 2.1], r: Math.atan2(-(g.z - f.z), g.x - f.x) }); }
    }
    return { beds, rails, sls };
  }
  function buildTrack(fn, u0, u1, step = 2, bed = true) {
    const L = trackLists(fn, u0, u1, step, bed), g = new THREE.Group(); scene.add(g);
    const parts = [[inst(g, bedM, L.beds.length ? L.beds : [{ p: [0, -999, 0], s: [0.01, 0.01, 0.01] }], boxG), L.beds.length], [inst(g, sleeperM, L.sls, boxG), L.sls.length], [inst(g, railM, L.rails, boxG), L.rails.length]];
    g.userData.parts = parts;
    g.userData.grow = k => parts.forEach(([m, nn]) => (m.count = Math.max(0, Math.round(nn * clamp(k)))));
    g.userData.refit = fn2 => { const L2 = trackLists(fn2, u0, u1, step, bed); [[parts[0][0], L2.beds], [parts[1][0], L2.sls], [parts[2][0], L2.rails]].forEach(([m, list]) => { list.forEach((o, i) => setInst(m, i, o.p, o.s, o.r || 0, o.rx || 0, o.rz || 0)); m.instanceMatrix.needsUpdate = true; }); };
    return g;
  }
  const approach = buildTrack(u => P(u), -420, -0.5, 2, true);
  const PB = k => u => { const b = B(u, k); return { x: b.x, y: DECK, z: b.z }; };
  const deckTrack = buildTrack(PB(1), 0, LV, 2, false);
  let curK = 1;
  const setK = k => { if (Math.abs(k - curK) < 1e-4) return; curK = k; deckTrack.userData.refit(PB(k)); placeViaduct(k); };

  // ---------------- naive line: down into the gorge and up the other side ----------------
  const NL = nl;
  const N = w => { const x = SX + n.x * w, z = SZ + n.z * w; return { x, y: Math.max(H(x, z) + 0.7, 0.3), z, hx: n.x, hz: n.z }; };
  const naive = buildTrack(N, 0, NL, 1.5, true); naive.visible = false;
  // switchbacks (S3): glowing path zig-zagging down both sides at 35 m per km
  const zigM = kit.mat(0xff7a2f, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.7 });
  function zigPath(side) {
    const pts = []; const legs = 15, top = side < 0 ? 64 : 60;
    const sAtY = y => side < 0 ? -8 - 55 * Math.pow(clamp(y / 64), 0.8) : 8 + 52 * Math.pow(clamp(y / 60), 1 / 1.5);
    const a0 = side < 0 ? -70 : -95, a1 = side < 0 ? 70 : 5;
    for (let j = 0; j < legs; j++) {
      const ya = top * (1 - j / legs), yb = top * (1 - (j + 1) / legs), sa = sAtY(ya), sb = sAtY(yb);
      const fwd = j % 2 === 0;
      for (let q = 0; q <= 24; q++) { const k = q / 24; const a = fwd ? lerp(a0, a1, k) : lerp(a1, a0, k); const s = lerp(sa, sb, k); const p = WP(s, a); pts.push([p.x, H(p.x, p.z) + 0.8, p.z]); }
    }
    return pts;
  }
  const zigs = [-1, 1].map(side => {
    const pts = zigPath(side), list = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hl = Math.hypot(dx, dz) || 1e-3;
      list.push({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [Math.hypot(hl, dy) + 0.4, 1.4, 3.2], r: Math.atan2(-dz, dx), rz: Math.atan2(dy, hl) });
    }
    const m = inst(scene, zigM, list, boxG, false); m.visible = false; return { m, n: list.length };
  });
  const bar65 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.7, 0, { material: kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 }) });
  const barP = WP(-4, -62); bar65.position.set(barP.x, -1, barP.z); bar65.userData.len = 66; bar65.visible = false;

  // ---------------- viaduct ----------------
  const stoneM = kit.mat(0x9c958b, { unique: true }), stoneM2 = kit.mat(0x8c857b, { unique: true }), ringM = kit.mat(0xc2b8a6, { unique: true }), capM = kit.mat(0xd3cbbd);
  const viaduct = new THREE.Group(); scene.add(viaduct);
  // spans: arch walls between pier centres
  const spans = [];
  for (let j = 0; j < NSP; j++) {
    const hw = PITCH / 2 + 0.2, top = DECK - 0.4 - 48, rc = 10, yc = 5.5;
    const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(-rc, 0); sh.lineTo(-rc, yc); sh.absarc(0, yc, rc, Math.PI, 0, true); sh.lineTo(rc, 0); sh.lineTo(hw, 0); sh.lineTo(hw, top); sh.lineTo(-hw, top); sh.lineTo(-hw, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 5.2, bevelEnabled: false, curveSegments: 18 }); geo.translate(0, 0, -2.6);
    const g = new THREE.Group(); viaduct.add(g);
    const wall = new THREE.Mesh(geo, j % 2 ? stoneM : stoneM2); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    // voussoir ring (lighter) on both faces
    const rs = new THREE.Shape(); rs.absarc(0, yc, rc + 1.1, 0, Math.PI, false); rs.lineTo(-rc, yc); rs.absarc(0, yc, rc, Math.PI, 0, true); rs.lineTo(rc + 1.1, yc);
    const rgeo = new THREE.ExtrudeGeometry(rs, { depth: 5.5, bevelEnabled: false, curveSegments: 18 }); rgeo.translate(0, 0, -2.75);
    const ring = new THREE.Mesh(rgeo, ringM); ring.castShadow = true; g.add(ring);
    // deck slab + parapets + cornice
    kit.box(g, [PITCH + 0.5, 0.5, 6.4], 0, [0, top - 0.1, 0], { material: capM });
    for (const zz of [-2.95, 2.95]) kit.box(g, [PITCH + 0.45, 1.05, 0.45], 0, [0, top + 0.35, zz], { material: capM });
    // stone course lines on the spandrels
    for (let y = 1.5; y < top - 1; y += 2.2) for (const zz of [-2.63, 2.63]) { const xs = Math.sqrt(Math.max(0, (rc + 1.2) ** 2 - Math.max(0, y - yc) ** 2)); const yy = y - yc; if (yy < 0) { kit.box(g, [hw - rc - 0.1, 0.12, 0.08], 0x7d766d, [-(hw + rc) / 2 - 0.05, y, zz]); kit.box(g, [hw - rc - 0.1, 0.12, 0.08], 0x7d766d, [(hw + rc) / 2 + 0.05, y, zz]); } else { const L = hw - xs; if (L > 0.4) { kit.box(g, [L, 0.12, 0.08], 0x7d766d, [-(hw + xs) / 2, y, zz]); kit.box(g, [L, 0.12, 0.08], 0x7d766d, [(hw + xs) / 2, y, zz]); } } }
    spans.push({ g, ua: j * PITCH, ub: (j + 1) * PITCH, top });
  }
  // piers: stacked stone courses, tapering; three tallest get an iron tower inside
  const pierFinal = [];
  for (let i = 1; i < NSP; i++) { const b = B(i * PITCH, 1); pierFinal.push({ i, u: i * PITCH, gy: H(b.x, b.z) }); }
  const towerIdx = [...pierFinal].sort((a, b) => a.gy - b.gy).slice(0, 3).map(p => p.i);
  const ironM = kit.mat(0x4b5560, { metalness: 0.4, roughness: 0.55 });
  const piers = pierFinal.map(pf => {
    const g = new THREE.Group(); viaduct.add(g);
    const h = SPRING - pf.gy, CH = 2.4, ncs = Math.ceil(h / CH);
    const courses = [];
    // underground footing so the pier never floats while the line is being bent
    const foot = kit.box(g, [3.2 + (h + 2) * 0.055, 44, 5.6 + (h + 2) * 0.09], 0, [0, -h - 44 + 0.5, 0], { material: stoneM2 });
    for (let c = 0; c < ncs; c++) {
      const y0 = -h + c * CH, y1 = Math.min(0, y0 + CH), d = -(y0 + y1) / 2;
      const m = kit.box(g, [3.2 + d * 0.055, y1 - y0 + 0.02, 5.6 + d * 0.09], 0, [0, y0, 0], { material: c % 2 ? stoneM : stoneM2 });
      m.userData.m0 = m.material; courses.push({ m, y1: y1 + h });
    }
    const capB = kit.box(g, [3.6, 0.6, 6.0], 0, [0, -0.3, 0], { material: capM });
    const out = { ...pf, g, h, courses, foot, capB, tower: null };
    if (towerIdx.includes(pf.i)) {
      // iron lattice tower: 4 posts + braces every 4 m, local y from -h (ground) up
      const tg = new THREE.Group(); g.add(tg); const TW = 1.0, TH = h + 10;
      const posts = [[-TW, -TW], [TW, -TW], [TW, TW], [-TW, TW]].map(([x, z]) => kit.rod(tg, [x, -h, z], [x, -h + TH, z], 0.14, 0, { material: ironM }));
      const braces = [];
      for (let y = 0; y < TH - 0.1; y += 4) for (let f = 0; f < 4; f++) {
        const a = [[-TW, -TW], [TW, -TW], [TW, TW], [-TW, TW]][f], b = [[-TW, -TW], [TW, -TW], [TW, TW], [-TW, TW]][(f + 1) % 4];
        const lo = f % 2 ? y : y + 4, hi = f % 2 ? y + 4 : y;
        braces.push({ m: kit.rod(tg, [a[0], -h + lo, a[1]], [b[0], -h + hi, b[1]], 0.08, 0, { material: ironM }), y: y + 4 });
        braces.push({ m: kit.rod(tg, [a[0], -h + y + 4, a[1]], [b[0], -h + y + 4, b[1]], 0.07, 0, { material: ironM }), y: y + 4 });
      }
      // crane bridge on top: beam across the track, trolley, cable, hook
      const crane = new THREE.Group(); tg.add(crane);
      kit.box(crane, [1.0, 0.8, 20], 0, [0, 0, 0], { material: kit.mat(0xf2b632) });
      kit.box(crane, [0.8, 1.6, 0.8], 0, [0, -1.6, 0], { material: ironM });
      const trolley = kit.box(crane, [1.4, 0.9, 1.4], 0x555b61, [0, -0.9, 8.5]);
      const winch = kit.box(crane, [1.8, 1.2, 1.6], 0x3a3f47, [0, 0.8, -7]);
      const cable = kit.rod(crane, [0, 0, 0], [0, -1, 0], 0.07, 0x222222);
      const masons = [0, 1].map(k => kit.person(g, [0, 0, 0], 1.15));
      out.tower = { tg, posts, braces, crane, trolley, cable, TH, winch, masons };
    }
    return out;
  });
  const pierBy = i => piers.find(p => p.i === i);
  const mainPier = pierBy(towerIdx.slice().sort((a, b) => pierBy(a).h - pierBy(b).h).pop());   // tallest
  // abutments
  const abS = new THREE.Group(); viaduct.add(abS); kit.box(abS, [12, 46, 7.5], 0, [-5, DECK - 0.4 - 46, 0], { material: stoneM2 }); kit.box(abS, [12, 1.05, 0.45], 0, [-5, DECK - 0.15, 2.95], { material: capM }); kit.box(abS, [12, 1.05, 0.45], 0, [-5, DECK - 0.15, -2.95], { material: capM });
  const abE = new THREE.Group(); viaduct.add(abE); kit.box(abE, [10, 46, 7.5], 0, [3, DECK - 0.4 - 46, 0], { material: stoneM2 });
  function placeViaduct(k) {
    for (const s of spans) {
      const a = B(s.ua, k), b = B(s.ub, k), m = B((s.ua + s.ub) / 2, k);
      s.g.position.set(m.x, 48, m.z); s.g.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    }
    for (const p of piers) { const b = B(p.u, k); p.g.position.set(b.x, SPRING, b.z); p.g.rotation.y = Math.atan2(-b.hz, b.hx); }
    const a = B(0, k); abS.position.set(a.x, 0, a.z); abS.rotation.y = Math.atan2(-a.hz, a.hx);
    const e = B(LV, k); abE.position.set(e.x, 0, e.z); abE.rotation.y = Math.atan2(-e.hz, e.hx);
  }
  placeViaduct(1);
  // radius rods (S9)
  const radM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const radRods = [0.15, 0.5, 0.85].map(f => { const b = B(LV * f, 1); return kit.rod(scene, [C.x, DECK + 1, C.z], [b.x, DECK + 1, b.z], 0.6, 0, { material: radM }); });
  const cDot = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), radM); cDot.position.set(C.x, DECK + 1, C.z); scene.add(cDot);
  radRods.forEach(m => (m.visible = false)); cDot.visible = false;
  // timber scaffold that the flood takes (S11)
  const scaf = new THREE.Group(); scene.add(scaf); const woodM = kit.mat(0x9a7448);
  { const b = B(mainPier.u, 1); scaf.position.set(b.x, mainPier.gy, b.z); scaf.rotation.y = Math.atan2(-b.hz, b.hx);
    const W = 7, Hh = 60;
    for (const [x, z] of [[-W, -W], [W, -W], [W, W], [-W, W]]) kit.rod(scaf, [x, 0, z], [x * 0.55, Hh, z * 0.55], 0.35, 0, { material: woodM });
    for (let y = 5; y < Hh; y += 5) { const f = 1 - 0.45 * y / Hh; for (let q = 0; q < 4; q++) { const a = [[-W, -W], [W, -W], [W, W], [-W, W]][q], c = [[-W, -W], [W, -W], [W, W], [-W, W]][(q + 1) % 4]; kit.rod(scaf, [a[0] * f, y, a[1] * f], [c[0] * f, y, c[1] * f], 0.22, 0, { material: woodM }); const f0 = 1 - 0.45 * (y - 5) / Hh; kit.rod(scaf, [a[0] * f0, y - 5, a[1] * f0], [c[0] * f, y, c[1] * f], 0.16, 0, { material: woodM }); } }
    for (let y = 10; y < Hh; y += 10) kit.box(scaf, [14 * (1 - 0.45 * y / Hh), 0.4, 14 * (1 - 0.45 * y / Hh)], 0, [0, y, 0], { material: kit.mat(0xb48b5a) });
  }
  scaf.visible = false;

  // ---------------- iron truss (S4-S5) ----------------
  const truss = new THREE.Group(); scene.add(truss); truss.position.set(SX, DECK - 0.4, SZ); truss.rotation.y = Math.atan2(-n.z, n.x);
  const steelM = kit.mat(0x5b6b7a, { metalness: 0.3, roughness: 0.5 }), rustM = kit.mat(0x9a4a22, { roughness: 0.95 });
  const TL = NL, TP = 20, PL = TL / TP, TH8 = 9;
  for (const z of [-3, 3]) {
    kit.rod(truss, [0, 0, z], [TL, 0, z], 0.35, 0, { material: steelM });
    kit.rod(truss, [PL, TH8, z], [TL - PL, TH8, z], 0.35, 0, { material: steelM });
    kit.rod(truss, [0, 0, z], [PL, TH8, z], 0.3, 0, { material: steelM }); kit.rod(truss, [TL, 0, z], [TL - PL, TH8, z], 0.3, 0, { material: steelM });
    for (let p = 1; p < TP; p++) { kit.rod(truss, [p * PL, 0, z], [p * PL, TH8, z], 0.2, 0, { material: steelM }); if (p < TP - 1) kit.rod(truss, [p * PL, p < TP / 2 ? TH8 : 0, z], [(p + 1) * PL, p < TP / 2 ? 0 : TH8, z], 0.2, 0, { material: steelM }); }
  }
  for (let p = 1; p < TP; p++) kit.rod(truss, [p * PL, TH8, -3], [p * PL, TH8, 3], 0.18, 0, { material: steelM });
  kit.box(truss, [TL, 0.4, 6], 0x6d7680, [TL / 2, -0.3, 0]);
  const rusts = []; const rR = rng(55);
  for (let i = 0; i < 110; i++) { const x = PL + rR() * (TL - 2 * PL), z = rR() > 0.5 ? 3 : -3, y = rR() > 0.5 ? TH8 : rR() * TH8; const m = kit.box(truss, [1 + rR() * 2.2, 0.85, 0.85], 0, [x, y - 0.4, z], { material: rustM }); m.visible = false; rusts.push({ m, t: rR() }); }
  const painters = [0.28, 0.42, 0.58].map((f, i) => { const g = new THREE.Group(); truss.add(g); const p = kit.person(g, [0, -5.5, 0], 1.1); const rope = kit.rod(g, [0, TH8, 0], [0, -3.6, 0], 0.05, 0xe8e2d0); const bucket = kit.box(g, [0.5, 0.5, 0.5], 0x4f8fd6, [0.5, -5.2, 0]); return { g, f, i }; });
  truss.visible = false;

  // ---------------- train ----------------
  const bodyM = kit.mat(0xb8232f), bandM = kit.mat(0xf1e6cf), winM = kit.mat(0x2d3a46, { roughness: 0.3 }), roofM = kit.mat(0x8d949b), bogieM = kit.mat(0x26282c), spokeM = kit.mat(0xffc94a);
  const CARL = 12, GAP = 0.7;
  function makeTrain(nc) {
    const cars = [];
    for (let i = 0; i < nc; i++) {
      const g = new THREE.Group(); scene.add(g);
      kit.box(g, [CARL, 2.6, 2.6], 0, [0, 1.0, 0], { material: bodyM });
      kit.box(g, [CARL + 0.04, 0.3, 2.64], 0, [0, 1.45, 0], { material: bandM });
      for (let w = -CARL / 2 + 1.2; w < CARL / 2 - 1; w += 1.6) kit.box(g, [1.1, 0.8, 2.66], 0, [w + 0.5, 2.1, 0], { material: winM });
      kit.box(g, [CARL - 0.3, 0.35, 2.3], 0, [0, 3.6, 0], { material: roofM });
      kit.box(g, [CARL - 2, 0.5, 2.0], 0, [0, 0.55, 0], { material: bogieM });
      if (i === 0) {
        kit.box(g, [0.1, 1.0, 2.0], 0, [CARL / 2 + 0.03, 2.2, 0], { material: winM });
        for (const z of [-0.75, 0.75]) kit.box(g, [0.12, 0.3, 0.45], 0xfff2c0, [CARL / 2 + 0.04, 1.2, z], { emissive: 0xfff2c0, emissiveIntensity: 0.8 });
        const pg = new THREE.Group(); pg.position.set(1.5, 3.8, 0); g.add(pg); kit.rod(pg, [-1, 0, 0], [0.3, 1.1, 0], 0.05, 0x2b2d31); kit.rod(pg, [0.3, 1.1, 0], [-0.5, 1.6, 0], 0.05, 0x2b2d31); kit.box(pg, [0.2, 0.08, 1.6], 0x2b2d31, [-0.5, 1.58, 0]);
      }
      const wheels = [];
      for (const x of [-CARL / 2 + 1.6, -CARL / 2 + 2.8, CARL / 2 - 2.8, CARL / 2 - 1.6]) for (const z of [-0.6, 0.6]) {
        const wg = new THREE.Group(); wg.position.set(x, 0.42, z); g.add(wg);
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 12), bogieM); w.rotation.x = Math.PI / 2; wg.add(w);
        wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.16), spokeM)); wheels.push(wg);
      }
      g.visible = false; cars.push({ g, wheels });
    }
    return { cars };
  }
  const trainA = makeTrain(3), trainB = makeTrain(3);
  function placeTrain(tr, fn, u, spin = null, jit = 0, t = 0) {
    tr.cars.forEach((c, i) => {
      const uc = u - CARL / 2 - i * (CARL + GAP), f = fn(uc + CARL / 2 - 1.6), b = fn(uc - CARL / 2 + 1.6);
      const dx = f.x - b.x, dy = f.y - b.y, dz = f.z - b.z, hl = Math.hypot(dx, dz) || 1e-3;
      c.g.position.set((f.x + b.x) / 2, (f.y + b.y) / 2 + 0.3, (f.z + b.z) / 2);
      c.g.rotation.set(jit ? Math.sin(t * 31 + i) * jit : 0, Math.atan2(-dz, dx), Math.atan2(dy, hl), 'YZX');
      c.g.visible = true;
      const a = spin == null ? -uc / 0.4 : spin; c.wheels.forEach(w => (w.rotation.z = a));
    });
  }
  const hideTrain = tr => tr.cars.forEach(c => (c.g.visible = false));

  // ---------------- context: village, trees, road, cars, people ----------------
  const occupied = [];
  const nearLine = (x, z, rad) => {
    if (z > SZ - 4 && Math.abs(x - SX) < rad + 8) return true;
    for (let u = 0; u <= LV; u += 4) { const a = B(u, 1), b = B(u, 0); if (Math.hypot(a.x - x, a.z - z) < rad + 9 || Math.hypot(b.x - x, b.z - z) < rad + 9) return true; }
    for (let w = 0; w <= NL; w += 4) { const p = N(w); if (Math.hypot(p.x - x, p.z - z) < rad + 4) return true; }
    return false;
  };
  const houseM = [kit.mat(0xf1ece2), kit.mat(0xe6dccb), kit.mat(0xefe4d2)], hRoof = kit.mat(0x6b6f75), hRoof2 = kit.mat(0x8a5a4a), hWin = kit.mat(0x4a5a68);
  const rH = rng(7);
  const houses = [];
  for (let i = 0; i < 400 && houses.length < 34; i++) {
    const x = -150 + rH() * 120, z = 70 + rH() * 190;
    if (Math.abs(x - SX) < 26 || Math.abs(x + 34) < 6) continue;
    if (occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < 13)) continue;
    const y = H(x, z); if (sOf(x, z) > -70) continue;
    occupied.push([x, z, 6]);
    const g = new THREE.Group(); g.position.set(x, y - 0.5, z); g.rotation.y = rH() * 0.6 - 0.3; scene.add(g);
    const w = 7 + rH() * 4, d = 8 + rH() * 4, hh = 5 + rH() * 4;
    kit.box(g, [w, hh, d], 0, [0, 0, 0], { material: houseM[i % 3] });
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.62, 3.4, 4, 1), i % 3 ? hRoof : hRoof2); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.position.y = hh + 1.7; roof.castShadow = true; g.add(roof);
    for (const xx of [-w / 4, w / 4]) kit.box(g, [1.2, 1.2, d + 0.1], 0, [xx, hh * 0.55, 0], { material: hWin });
    houses.push(g);
  }
  // church
  { const x = -95, z = 150, y = H(x, z); const g = new THREE.Group(); g.position.set(x, y - 0.5, z); scene.add(g); kit.box(g, [9, 9, 18], 0xf4efe6, [0, 0, 0]); kit.box(g, [4.5, 22, 4.5], 0xf4efe6, [0, 0, -10]); const sp = new THREE.Mesh(new THREE.ConeGeometry(3.4, 9, 4), hRoof); sp.position.set(0, 26.5, -10); sp.rotation.y = Math.PI / 4; g.add(sp); occupied.push([x, z, 14]); }
  // road with cars
  const roadM = kit.mat(0x6d6f73);
  for (let z = 30; z < 420; z += 10) { const x = -34 + Math.sin(z * 0.01) * 4; const m = kit.box(scene, [6, 0.3, 10.4], 0, [x, H(x, z) - 0.1, z], { material: roadM }); m.castShadow = false; }
  const cars = []; for (let i = 0; i < 6; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), z0: 40 + i * 62, v: i % 2 ? 9 : -8, lane: i % 2 ? 1.4 : -1.4 });
  on(t => cars.forEach(o => { const z = 40 + (((o.z0 - 40) + o.v * t) % 370 + 370) % 370; const x = -34 + Math.sin(z * 0.01) * 4 + o.lane; o.c.position.set(x, H(x, z) + 0.1, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // conifers
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1, 5); trunkG.translate(0, 0.5, 0);
  const treeList = [], trunkList = []; const rT = rng(31);
  for (let i = 0; i < 9000 && treeList.length < 2400; i++) {
    const x = -400 + rT() * 860, z = -410 + rT() * 860;
    const s = sOf(x, z), sE = sEOf(x, z); if (Math.abs(s) < 11 || (sE > -4 && s > 14)) continue;
    const y = H(x, z); const sl = Math.abs(H(x + 2, z) - H(x - 2, z)) / 4 + Math.abs(H(x, z + 2) - H(x, z - 2)) / 4; if (sl > 1.3) continue;
    if (Math.hypot(x - SX, z - SZ) < 1 || nearLine(x, z, 3)) continue;
    if (Math.abs(x + 34) < 7 && z > 25) continue;
    if (occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 4)) continue;
    const hgt = 9 + rT() * 9, wd = 2.4 + rT() * 1.6;
    treeList.push({ p: [x, y + 1.6, z], s: [wd, hgt, wd], c: rT() > 0.5 ? 0x3f7a45 : 0x4e8a4c });
    trunkList.push({ p: [x, y - 0.5, z], s: [1, 2.3, 1] });
  }
  // a hedge of trees close along the approach for the opening chase
  for (let z = SZ + 20; z < 420; z += 6.5) for (const side of [-1, 1]) { const x = SX + side * (8.5 + ((z * 7) % 5)); const y = H(x, z); treeList.push({ p: [x, y + 1.4, z], s: [2.6, 10 + ((z * 13) % 6), 2.6], c: 0x3f7a45 }); trunkList.push({ p: [x, y - 0.5, z], s: [1, 2, 1] }); }
  inst(scene, kit.mat(0xffffff), treeList, coneG); inst(scene, kit.mat(0x7a5a3a), trunkList, trunkG);
  // viewpoint with tourists on the north rim
  const VPs = WP(-68, -55), vpY = H(VPs.x, VPs.z);
  kit.box(scene, [14, 0.6, 8], 0xb9a98f, [VPs.x, vpY - 0.2, VPs.z]);
  const tourists = []; for (let i = 0; i < 9; i++) tourists.push(kit.person(scene, [VPs.x - 5 + (i % 5) * 2.4, vpY + 0.3, VPs.z - 2 + Math.floor(i / 5) * 2.5], 1.1));
  on(t => tourists.forEach((p, i) => { p.position.y = vpY + 0.3 + Math.abs(Math.sin(t * 5 + i)) * 0.15; p.rotation.y = Math.sin(t * 1.3 + i) * 0.6; }));
  // masons on top of the tower piers (construction)

  // ---------------- Gus + overlays ----------------
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const stoneGag = kit.box(scene, [2.4, 1.4, 1.6], 0, [0, 0, 0], { material: stoneM, center: true }); stoneGag.visible = false;
  const lab = (txt, h = 1, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const HUD = [];
  const hud = (txt, t0, t1, sx, sy, frac, opts) => { const s = lab(txt, 1, opts); s.name = txt; HUD.push({ s, t0, t1, sx, sy, frac }); return s; };
  const t35 = at(/^35/, T0(3), T0(3) + 1.6), t65 = at(/^65/, T0(3), T0(3) + 3.8), t4 = at(/^4$/, T0(3), T0(3) + 5.6);
  const t6 = at(/^six/i, T0(6), T0(6) + 1.3), t20 = at(/^20/, T0(6), T0(6) + 2.5), t5 = at(/^five/i, T0(6), T0(6) + 3.5);
  const t100 = at(/^100/, T0(9), T0(9) + 1.6), t216 = at(/^216/, T0(10), T0(10) + 1.0), tThree = at(/^three/i, T0(13), T0(13) + 1.0);
  const tHund = at(/^hundred/i, T0(18), T0(18) + 2.0), tWH = at(/^World/i, T0(18), T0(18) + 4.5);
  hud('35 m per km', t35, T0(4), 0, 0.72, 0.085);
  hud('65 m deep', t65, T0(4), 0, 0.40, 0.075, { color: '#ffd2c8' });
  hud('≈ 4 km of track', t4, T0(4), 0, -0.68, 0.085, { color: '#ffd9a8' });
  hud('rust · scrape · repaint', T0(5) + 0.9, T0(6), 0, 0.7, 0.075, { color: '#ffcfa8' });
  hud('6 arches', t6, T0(7), 0, 0.72, 0.09);
  hud('20 m spans · 5 piers', t20, T0(7), 0, -0.68, 0.075);
  hud('misses the tunnel!', T0(7) + 1.3, T0(8), 0, -0.66, 0.08, { color: '#ffb0a0' });
  hud('radius 100 m', t100, T0(10), 0, 0.72, 0.09);
  hud('216 m tunnel', t216, T0(11), 0, 0.72, 0.085);
  hud('FLOOD!', T0(11) + 2.2, T0(12), 0, 0.7, 0.11, { color: '#ffb0a0' });
  hud('iron tower inside', tThree, T0(14), 0, 0.72, 0.08);
  hud('stays inside', T0(15) + 1.0, T0(16), 0, -0.68, 0.08);
  hud('100+ years', tHund, T0(19), 0, 0.74, 0.085);
  hud('World Heritage', tWH, T0(19), 0, 0.42, 0.075, { color: '#fff1c4' });
  const title = hud('LANDWASSER VIADUCT', T0(19) + 0.5, T0(20), 0, 0.76, 0.1);
  const sub = hud('Filisur · Switzerland', T0(19) + 1.0, T0(20), 0, 0.44, 0.065, { color: '#fff1c4' });
  const warn = lab('!', 7, { color: '#ff4a2e', stroke: '#ffffff' }); warn.name = 'warn';
  const bMason = kit.bubble(scene, "That's our stone!", [0, 0, 0], 2.0); bMason.visible = false; bMason.name = 'mason';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';
  const lbl20 = lab('20 m', 10); lbl20.name = '20m';

  // ---------------- timeline ----------------
  const tStart = T0(0);
  const uChase = t => -95 + 16 * t;
  // naive train: rolls down, climbs, slides back
  const wNaive = t => {
    const t0 = T0(1) + 0.25, a = t - t0; if (a < 0) return 20;
    const bottom = NL * 0.5 + 15, tb = 2.6;
    if (a < tb) return 20 + (bottom - 20) * ease.in(a / tb) * 0.6 + (bottom - 20) * 0.4 * (a / tb);
    const b = a - tb; const peak = NL * 0.5 + 34;
    return bottom + (peak - bottom) * Math.sin(Math.min(Math.PI / 2, b * 1.2)) - Math.max(0, b - 1.4) * 6 + Math.sin(b * 9) * 0.4 * (b > 1.3);
  };
  const uS10 = t => 62 + 26 * (t - T0(10));
  const uS18 = t => -60 + 22 * (t - T0(18));
  const uS19 = t => -40 + 16 * (t - T0(19));
  const uS20 = t => 104 + 17 * (t - T0(20));
  const gusU = LV - 30, outward = u => { const b = B(u, 1); const dx = b.x - C.x, dz = b.z - C.z, l = Math.hypot(dx, dz); return { x: dx / l, z: dz / l }; };
  const gusSeat = () => { const b = B(gusU, 1), o = outward(gusU); return V3(b.x + o.x * 2.95, DECK + 0.25 + 0.2, b.z + o.z * 2.95); };

  // construction progress per pier (fraction of height built) and tower height
  function buildState(t) {
    if (t >= T0(11) && t < T0(12)) return { prog: 0.03, tower: 0 };
    if (t >= T0(12) && t < T0(14)) { const k = prog(t, T0(13), D(13) * 0.85, ease.inOut); return { prog: 0.05 + 0.08 * k, tower: k }; }
    if (t >= T0(14) && t < T0(15)) { const k = prog(t, T0(14) - 0.1, D(14) + 0.1, ease.linear); return { prog: 0.13 + 0.72 * k, tower: 1, grow: true }; }
    if (t >= T0(17) && t < T0(18)) return { prog: 0.7, tower: 1 };
    return null;
  }
  const gusLift = t => prog(t, T0(17) + 0.2, 2.3, ease.inOut);   // 0..1 rise of the gag stone

  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const gk = prog(t, T0(19) - 0.3, 1.6);
    sun.target.position.set(40, 20, -10); sun.position.set(40 + 120 + 120 * gk, 20 + 200 - 140 * gk, -10 + 140); sun.target.updateMatrixWorld();

    // --- stage visibility ---
    const naiveOn = t >= T0(1) && t < T0(4);
    naive.visible = naiveOn; naive.userData.grow(prog(t, T0(1) + 0.1, 1.2, ease.out));
    const zigOn = t >= T0(3) && t < T0(4);
    zigs.forEach((z, i) => { z.m.visible = zigOn; z.m.count = Math.round(z.n * clamp((t - (t65 ?? T0(3) + 3) - 0.3) / 2.6)); });
    bar65.visible = t >= (t65 ?? 0) - 0.2 && t < T0(4); if (bar65.visible) kit.growRod(bar65, prog(t, t65 - 0.2, 0.6, ease.out));
    truss.visible = t >= T0(4) && t < T0(6);
    if (truss.visible) truss.scale.set(Math.max(0.01, lerp(0.3, 1, prog(t, T0(4), 0.8, ease.out))), 1, 1);
    rusts.forEach(o => { const ta = T0(5) + 0.4 + o.t * 2.6; o.m.visible = truss.visible && t > ta; if (o.m.visible) { const s = prog(t, ta, 0.3, ease.back); o.m.scale.set(Math.max(0.01, s), Math.max(0.01, s), 1.05); } });
    painters.forEach(p => { p.g.visible = t >= T0(5) + 1.5; const x = (p.f + Math.sin(t * 0.9 + p.i) * 0.03 + (t - T0(5)) * 0.012) * TL; p.g.position.set(x, -prog(t, T0(5) + 1.5 + p.i * 0.3, 0.8, ease.out) * 0.0 + (1 - prog(t, T0(5) + 1.5 + p.i * 0.3, 0.8, ease.out)) * 8, (p.i % 2 ? 1 : -1) * 3.6); p.g.rotation.z = Math.sin(t * 2.3 + p.i) * 0.08; });

    const bs = buildState(t);
    const viaOn = t >= T0(6);
    viaduct.visible = viaOn;
    // spans pop one by one in S6; hidden while building
    spans.forEach((s, j) => {
      const ta = T0(6) + 0.25 + j * 0.42;
      if (bs || t < T0(6)) { s.g.visible = false; return; }
      let k = 1;
      if (t < T0(7)) k = prog(t, ta, 0.45, ease.back);
      if (t >= T0(15) && t < T0(16)) k = prog(t, T0(15) + 0.15 + j * 0.12, 0.4, ease.back);
      s.g.visible = k > 0.001; s.g.scale.set(1, Math.max(0.001, k), 1);
    });
    piers.forEach((p, j) => {
      let built = 1;
      if (t >= T0(6) && t < T0(7)) built = prog(t, T0(6) + 0.1 + j * 0.42, 0.45, ease.out);
      if (bs && p.tower) built = bs.prog;
      if (bs && !p.tower) built = 1;
      if (bs && p.tower && t >= T0(17) && p !== mainPier) built = 0.82;
      const hb = built * p.h;
      p.courses.forEach((c, ci) => (c.m.visible = c.y1 <= hb + 0.01 || built >= 0.999));
      p.capB.visible = built >= 0.999; p.foot.visible = true;
      if (p.tower) {
        const T = p.tower, xr = t >= T0(15) && t < T0(16) && p === mainPier;
        const tTop = bs ? (bs.prog >= 0.99 ? p.h - 1 : Math.max(lerp(0, Math.min(p.h - 1, hb + 9), bs.tower), 0)) : p.h - 1;
        T.tg.visible = !!bs || xr;
        T.posts.forEach(m => { m.scale.y = Math.max(0.01, tTop); m.visible = tTop > 0.2; });
        T.braces.forEach(b => (b.m.visible = b.y <= tTop + 0.01));
        const craneOn = !!bs && tTop > 12;
        T.crane.visible = craneOn; T.crane.position.set(0, -p.h + tTop + 0.4, 0);
        T.crane.rotation.y = 0;
        // hoist loop: stone rises beside the pier, trolley pulls it in
        if (craneOn) {
          const per = 2.2, ph = ((t + j * 0.7) % per) / per, depth = tTop + 0.4;
          let drop = lerp(depth - 1.0, 1.5, ease.inOut(clamp(ph / 0.7))), tz = 8.5 - 6.5 * ease.inOut(clamp((ph - 0.7) / 0.25));
          if (p === mainPier && t >= T0(17) && t < T0(18)) { const k = gusLift(t); drop = lerp(depth - 1.0, 3.4, k); tz = 8.5 - 7.0 * prog(t, T0(17) + 2.9, 0.6, ease.inOut); }
          T.trolley.position.set(0, -0.9, tz);
          T.cable.position.set(0, -1.3, tz); T.cable.scale.y = Math.max(0.05, drop - 1.3);
          T.hookStone = T.hookStone || kit.box(T.crane, [2.2, 1.3, 1.5], 0, [0, 0, 0], { material: stoneM, center: true });
          T.hookStone.visible = !(p === mainPier && t >= T0(17) && t < T0(18)); T.hookStone.position.set(0, -drop - 0.65, tz);
        }
        // masons on top of the course work face
        T.masons.forEach((m, k) => { m.visible = !!bs && built < 0.999 && built > 0.04; m.position.set(k ? 0.9 : -0.9, -p.h + hb, (k ? 1.6 : -1.6) + Math.sin(t * 2 + k * 3) * 0.6); m.rotation.y = Math.sin(t * 1.7 + k) * 1.2; });
        // x-ray
        const xk = xr ? prog(t, T0(15) + 0.2, 0.5) : 0;
        p.courses.forEach(c => { if (p === mainPier) { c.m.material = xk > 0.01 ? xrayM : c.m.userData.m0; } });
        if (p === mainPier) { xrayM.opacity = 1 - 0.85 * xk; [...T.posts, ...T.braces.map(b => b.m)].forEach(m => (m.material = xk > 0.01 ? hotM : ironM)); }
      }
    });
    // scaffold + flood
    scaf.visible = t >= T0(11) && t < T0(12);
    const fall = prog(t, T0(11) + 2.1, 1.4, ease.in);
    scaf.rotation.z = -fall * 1.25; scaf.rotation.x = fall * 0.25;
    riverLevel = t >= T0(11) && t < T0(12) ? lerp(-0.5, 5.5, prog(t, T0(11) + 0.3, 2.0, ease.out)) : -0.5;
    riverG.position.y = riverLevel; river.scale.y = 1 + (riverLevel + 0.5) * 0.5;

    // bending: S8-S9
    const kb = t < T0(6) ? 1 : t < T0(8) + 0.25 ? 0 : t < T0(11) ? prog(t, T0(8) + 0.25, 2.6, ease.inOut) : 1;
    setK(kb);
    const sp = !bs && viaOn; deckTrack.visible = sp && t >= T0(6) + 2.4;
    radRods.forEach((m, i) => { m.visible = t >= T0(9) + 0.3 && t < T0(10); if (m.visible) kit.growRod(m, prog(t, T0(9) + 0.3 + i * 0.25, 0.7, ease.out)); });
    cDot.visible = t >= T0(9) + 0.2 && t < T0(10);

    // portal glow while the bridge misses it
    portalGlow.visible = t >= T0(7) + 0.4 && t < T0(10); if (portalGlow.visible) portalGlow.material.emissiveIntensity = 0.6 + 0.8 * Math.abs(Math.sin(t * 6));
    // warning at the straight bridge's dangling end
    const e0 = B(LV, 0); warn.position.set(e0.x, DECK + 9, e0.z); warn.visible = t >= T0(7) + 0.4 && t < T0(8) - 0.4; if (warn.visible) kit.popScale(warn, prog(t, T0(7) + 0.4, 0.45, ease.back));
    const m2 = B(PITCH * 2.5, kb); lbl20.position.set(m2.x, DECK + 8, m2.z); lbl20.visible = false; if (lbl20.visible) kit.popScale(lbl20, prog(t, t20, 0.4, ease.back));

    // --- trains ---
    if (t < T0(1)) placeTrain(trainA, P, uChase(t));
    else if (naiveOn) { const w = wNaive(t); const sl = t > T0(2) ? null : null; placeTrain(trainA, N, w, t > T0(2) ? t * 25 : null, t > T0(2) ? 0.012 : 0, t); }
    else if (t >= T0(10) && t < T0(11)) placeTrain(trainA, P, uS10(t));
    else if (t >= T0(18) && t < T0(19)) placeTrain(trainA, P, uS18(t));
    else if (t >= T0(19) && t < T0(20)) placeTrain(trainA, P, uS19(t));
    else if (t >= T0(20)) placeTrain(trainA, P, uS20(t));
    else hideTrain(trainA);
    hideTrain(trainB);

    // --- Gus ---
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; gus.scale.setScalar(1.0);
      const T = mainPier.tower; T.crane.updateMatrixWorld(true);
      const k = gusLift(t), depth = mainPier.h * 0.7 + 9 + 0.4;
      const drop = lerp(depth - 1.0, 3.4, k), tz = 8.5 - 7.0 * prog(t, T0(17) + 2.9, 0.6, ease.inOut);
      const sw = T.crane.localToWorld(V3(0, -drop - 0.65, tz));
      stoneGag.visible = true; stoneGag.position.copy(sw); stoneGag.rotation.y = mainPier.g.rotation.y + Math.sin(t * 2) * 0.08;
      const shove = prog(t, T0(17) + 3.3, 0.9, ease.out);
      const sideV = V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), mainPier.g.rotation.y);
      gus.position.copy(sw).add(V3(0, 0.7, 0)).addScaledVector(sideV, shove * 5).add(V3(0, shove * 3.5, 0));
      gus.rotation.set(0, mainPier.g.rotation.y + Math.PI / 2 + Math.sin(t * 3) * 0.3 * (shove < 0.01), shove > 0 ? -0.2 : 0);
      gus.userData.flap(t, shove > 0.02);
    } else if (t >= T0(20)) {
      gOn = true; gus.scale.setScalar(1.25); const s = gusSeat(), o = outward(gusU), k = prog(t, T0(20) - 0.05, 0.7, ease.out);
      gus.position.copy(V3(s.x + o.x * 6, s.y + 4, s.z + o.z * 6).lerp(s, k));
      const b = B(gusU, 1); gus.rotation.set(0, Math.atan2(-o.z, o.x) + 0.6 + Math.sin(t * 4.5) * 0.4 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    if (!(t >= T0(17) && t < T0(18))) stoneGag.visible = false;
  });
  const xrayM = kit.mat(0xb9d4e8, { unique: true, transparent: true, opacity: 1 }); xrayM.depthWrite = false;
  const hotM = kit.mat(0xff7a2f, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.8 });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const camGround = (x, z) => H(x, z);
  const clampCam = (p, minAbove = 3) => { p[1] = Math.max(p[1], camGround(p[0], p[2]) + minAbove); return p; };
  const pt = (b, y) => [b.x, y, b.z];
  // S0 hook: chase beside the train between the trees, gorge and cliff ahead
  dir.follow(0, (t, u) => {
    const h = P(uChase(t)); const k = smooth(0, 1, u), k2 = smooth(0.45, 1, u);
    const cz = h.z + lerp(34, -10, k);
    return { pos: [SX - 5.0, DECK + lerp(2.2, 16, k2), cz], look: [lerp(SX + 0.5, M.x, k2), lerp(DECK + 1.8, 30, k2), lerp(cz - 30, M.z, k2)] };
  });
  // S1-S2: profile of the gorge, then close on the struggling train
  const side0 = WP(-18, -105);
  dir.follow(T0(1), (t, u) => {
    const w = wNaive(t), p = N(Math.max(0, w - 15)); const k = smooth(0.62, 0.95, u);
    const wide = [side0.x + r.x * 75 * u + n.x * 35 * u, 46 - 14 * u, side0.z + r.z * 75 * u + n.z * 35 * u], wl = [M.x + n.x * 10, 24, M.z + n.z * 10];
    const close = [p.x - r.x * 16 - n.x * 6, p.y + 6, p.z - r.z * 16 - n.z * 6], cl = [p.x, p.y + 1.5, p.z];
    const pos = wide.map((v, i) => lerp(v, close[i], k)), look = wl.map((v, i) => lerp(v, cl[i], k));
    return { pos: clampCam(pos), look };
  });
  // S3: orbit over the gorge while the switchbacks draw
  { const c0 = WP(55, -120), c1 = WP(30, -10), lk0 = WP(-38, -35), lk1 = WP(-30, 25);
    dir.add({ t0: T0(3), from: { pos: [c0.x, 150, c0.z], look: [lk0.x, 28, lk0.z] }, to: { pos: [c1.x, 110, c1.z], look: [lk1.x, 28, lk1.z] }, push: 0.12, drift: 0.2 }); }
  // S4-S5: the truss snaps across, then close on rust and painters
  dir.follow(T0(4), (t, u) => {
    const mid = { x: SX + n.x * NL * 0.42, z: SZ + n.z * NL * 0.42 }, k = smooth(0.15, 0.7, u);
    const pos = [mid.x - r.x * lerp(48, 15, k) - n.x * lerp(30, 4, k), lerp(34, 57, k), mid.z - r.z * lerp(48, 15, k) - n.z * lerp(30, 4, k)];
    const look = [mid.x + n.x * lerp(6, 8, k) - n.x * 10 * u, lerp(66, 68, k), mid.z + n.z * lerp(6, 8, k) - n.z * 10 * u];
    return { pos: clampCam(pos, 4), look };
  });
  // S6: arches pop along the straight line
  dir.follow(T0(6), (t, u) => { const c = WP(lerp(-30, -12, u), lerp(-150, -120, u)), b = B(LV * lerp(0.3, 0.65, u), 0); return { pos: [c.x, lerp(46, 52, u), c.z], look: [b.x, 50, b.z] }; });
  // S7-S8: from above the deck: the straight end dangles, the portal glows off to the left
  dir.follow(T0(7), (t, u) => { const b = B(LV * lerp(0.1, 0.55, u), 0); return { pos: [b.x - lerp(18, 10, u), DECK + lerp(24, 12, u), b.z + 30], look: [lerp(30, 45, u), DECK - 4, lerp(-75, -78, u)] }; });
  // S9: high orbit over the bending bridge, radius drawn from the centre
  { const ar = Math.atan2(r.x, r.z); dir.add({ t0: T0(9), orbit: { center: [(C.x + M.x) / 2, DECK, (C.z + M.z) / 2], radius: 160, radius2: 130, height: 115, height2: 95, a0: ar - 0.6, a1: ar + 0.2, lookY: -10 }, push: 0, drift: 0 }); }
  // S10: chase the train round the curve, ease to a stop outside the portal as it vanishes
  dir.follow(T0(10), (t, u) => {
    const h = uS10(t), p = P(h - 30), q = P(h + 5), o = outward(Math.min(LV, h - 30)); const k = smooth(0.35, 0.85, u);
    const fol = [p.x + o.x * 13, DECK + 7, p.z + o.z * 13], fl = [q.x, DECK + 1.5, q.z];
    const b = B(LV - 32 + 14 * u, 1), oo = outward(LV - 32 + 14 * u); const fix = [b.x + oo.x * lerp(26, 13, u), DECK + lerp(10, 5, u), b.z + oo.z * lerp(26, 13, u)], fxl = [Ep.x, DECK + 3, Ep.z];
    return { pos: fol.map((v, i) => lerp(v, fix[i], k)), look: fl.map((v, i) => lerp(v, fxl[i], k)) };
  });
  // S11: flood from the riverbank, looking up at the timber scaffold
  { const b = B(mainPier.u, 1); const bw = WP(sOf(b.x, b.z) - 22, aOf(b.x, b.z) - 34), bw2 = WP(sOf(b.x, b.z) - 16, aOf(b.x, b.z) - 22);
    dir.follow(T0(11), (t, u) => ({ pos: clampCam([lerp(bw.x, bw2.x, u), lerp(9, 12, u), lerp(bw.z, bw2.z, u)], 4), look: [b.x, lerp(24, 16, u), b.z] })); }
  // S12-S13: close at the pier foot, then rise with the iron towers
  { const b = B(mainPier.u, 1), o = outward(mainPier.u);
    dir.follow(T0(12), (t, u) => { const T = mainPier, a = Math.atan2(o.x, o.z) - 1.3 + 1.9 * (2 * u - u * u), rr = lerp(13, 30, u); const top = T.gy + lerp(3, 30, smooth(0.1, 1, u)); return { pos: clampCam([b.x + Math.sin(a) * rr, T.gy + lerp(4, 26, u), b.z + Math.cos(a) * rr], 3), look: [b.x, top, b.z] }; }); }
  // S14: orbit the rising pier, camera rides up with the work face
  { const b = B(mainPier.u, 1), o = outward(mainPier.u), a0 = Math.atan2(o.x, o.z) - 0.45;
    dir.follow(T0(14), (t, u) => { const st = buildState(t), top = mainPier.gy + (st ? st.prog : 1) * mainPier.h; const a = a0 + 0.9 * u;
      return { pos: clampCam([b.x + Math.sin(a) * 36, Math.max(top + 7, mainPier.gy + 24), b.z + Math.cos(a) * 36], 4), look: [b.x, top + 1, b.z] }; }); }
  // S15: x-ray of the finished pier
  { const b = B(mainPier.u, 1), o = outward(mainPier.u);
    dir.follow(T0(15), (t, u) => ({ pos: [b.x - o.x * lerp(30, 24, u) + b.hx * lerp(-12, 10, u), lerp(30, 40, u), b.z - o.z * lerp(30, 24, u) + b.hz * lerp(-12, 10, u)], look: [b.x, lerp(28, 36, u), b.z] })); }
  // S16: fly under an arch, crossing the line between the two tallest piers
  { const um = (mainPier.u + (mainPier.i <= 3 ? 1 : -1) * PITCH / 2), b = B(um, 1), o = outward(um);
    dir.follow(T0(16), (t, u) => { const d = lerp(-42, 6, u); return { pos: [b.x + o.x * d, 40 + 2 * u, b.z + o.z * d], look: [b.x + o.x * (d + 26) + b.hx * 4, lerp(50, 56, u), b.z + o.z * (d + 26) + b.hz * 4] }; }); }
  // S17: Gus rides the stone up
  dir.follow(T0(17), (t, u) => {
    const T = mainPier.tower; T.crane.updateMatrixWorld(true);
    const k = gusLift(t), depth = mainPier.h * 0.7 + 9 + 0.4, drop = lerp(depth - 1.0, 3.4, k);
    const sw = T.crane.localToWorld(V3(0, -drop - 0.65, 8.5));
    const sideV = V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), mainPier.g.rotation.y), alongV = V3(1, 0, 0).applyAxisAngle(V3(0, 1, 0), mainPier.g.rotation.y);
    const c = sw.clone().addScaledVector(sideV, 7.5).addScaledVector(alongV, -7).add(V3(0, 2.5, 0));
    return { pos: c.toArray(), look: sw.clone().add(V3(0, 1.0, 0)).addScaledVector(sideV, -2.5 * smooth(0.6, 0.9, u)).toArray() };
  });
  // S18: wide orbit with the train crossing
  dir.add({ t0: T0(18), orbit: { center: [M.x, 40, M.z], radius: 150, radius2: 120, height: 50, height2: 40, a0: -2.6, a1: -1.6, lookY: 15 }, push: 0, drift: 0 });
  // S19: golden hero sweep
  dir.add({ t0: T0(19), from: { pos: [M.x - r.x * 170 - n.x * 40, 40, M.z - r.z * 170 - n.z * 40], look: [M.x, 45, M.z] }, to: { pos: [M.x - r.x * 95 - n.x * 10, 55, M.z - r.z * 95 - n.z * 10], look: [M.x + n.x * 20, 52, M.z + n.z * 20] }, ease: ease.linear, push: 0, drift: 0.4 });
  // S20: Gus on the parapet by the portal; camera moves in toward him
  dir.follow(T0(20), (t, u) => {
    const g = gusSeat(), o = outward(gusU), b = B(gusU, 1);
    const d = lerp(8.0, 5.4, u), al = lerp(-5.5, 2.0, u);
    const pos = [g.x + o.x * d + b.hx * al, g.y + 3.2, g.z + o.z * d + b.hz * al];
    const look = [g.x - o.x * 2 + b.hx * 0.8, g.y + 2.6, g.z - o.z * 2 + b.hz * 0.8];
    return { pos, look };
  });

  // punches on numbers and punchlines
  dir.punch([T0(2), t35, t65, t4, T0(5), t6, t20, T0(8), t100, t216, T0(11) + 2.2, T0(12), tThree, T0(16), T0(17) + 3.3, tHund, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + band avoidance after the camera is placed
  const _v = new THREE.Vector3();
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    // mason bubble near the top of the main pier
    if (t >= T0(17) + 2.5 && t < T0(18)) {
      const p = mainPier; const w = p.g.localToWorld(V3(-0.9, -p.h + p.h * 0.7 + 2.4, -1.6));
      _v.copy(w).project(cam); placeHud(bMason, cam, clamp(_v.x, -0.85, 0.2), clamp(_v.y, -0.8, -0.3), 0.07, prog(t, T0(17) + 2.5, 0.4, ease.back));
    } else bMason.visible = false;
    // "Next?" beside Gus's head (screen-space, kept below the caption band)
    if (t >= T0(20) + 0.6) {
      _v.copy(gus.position).add(V3(0, 1.4 * gus.scale.y, 0)).project(cam);
      placeHud(bNext, cam, clamp(_v.x + 0.2, -0.6, 0.5), Math.min(_v.y - 0.08, -0.36), 0.075, prog(t, T0(20) + 0.6, 0.4, ease.back));
    } else bNext.visible = false;
    [warn, lbl20].forEach(s => avoidBand(cam, s, 0.40, 0.60));
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  spans.forEach((s, j) => sfx.push({ t: T0(6) + 0.25 + j * 0.42 + 0.3, type: 'thud' }));
  sfx.push({ t: T0(4) + 0.9, type: 'thud' }, { t: T0(8) + 0.3, type: 'ding' }, { t: T0(10) + 3.5, type: 'whoosh' }, { t: T0(11) + 2.6, type: 'thud' }, { t: T0(17) + 2.5, type: 'pop' }, { t: T0(17) + 3.3, type: 'pop' }, { t: T0(20) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`landwasser: towers in piers ${towerIdx.join(',')} (main ${mainPier.i}, h ${mainPier.h.toFixed(1)}), pier grounds ${pierFinal.map(p => p.gy.toFixed(1)).join(',')}, trees ${treeList.length}, houses ${houses.length}`);
  return { director: dir, update, sfx };
}

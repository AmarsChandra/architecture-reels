// Tirpitz Museum (Blåvand) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, bandGuard, hud, extrudePoly, tufts, particles, excavator, ribbon, sstep, hash2, clamp01 } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const U = { uTime: { value: 0 }, uGrow: { value: 1 } };

  // ---------------- museum geometry (metres) ----------------
  const Y0 = 7.0;                        // dune / roof level
  const RC = 9, W = 2.6, L = 30, RH = 50, RS = 53;   // courtyard radius, half cut width, gallery edge length, hole radius, sand radius
  const FLOOR = 0.6;
  const ANG = [20, 110, 200, 290].map(a => a * Math.PI / 180);
  const dirA = a => [Math.cos(a), Math.sin(a)], nrmA = a => [-Math.sin(a), Math.cos(a)];
  const add2 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const floorAt = s => FLOOR + (Y0 - 0.1 - FLOOR) * clamp01((s - RC) / (RH - RC));
  const sIn = Math.sqrt(RC * RC - W * W), sOut = Math.sqrt(RS * RS - W * W);
  const edgeA = (k, s) => add2(add2([0, 0], dirA(ANG[k]), s), nrmA(ANG[k]), W);            // left side of sector k (along cut k)
  const edgeB = (k, s) => { const a = ANG[(k + 1) % 4]; return add2(add2([0, 0], dirA(a), s), nrmA(a), -W); };
  const sec = [0, 1, 2, 3].map(k => {
    const P1 = edgeA(k, sIn), P2 = edgeA(k, L), P4 = edgeB(k, L), P5 = edgeB(k, sIn);
    const na = nrmA(ANG[k]), nb = nrmA(ANG[(k + 1) % 4]);
    // P2 + t*na = P4 - u*nb  (back walls perpendicular to the cuts)
    const det = na[0] * nb[1] - na[1] * nb[0];
    const dx = P4[0] - P2[0], dz = P4[1] - P2[1];
    const tt = (dx * nb[1] - dz * nb[0]) / det;
    const P3 = add2(P2, na, tt);
    const kite = [P1, P2, P3, P4, P5];
    const a0 = Math.atan2(edgeA(k, sOut)[1], edgeA(k, sOut)[0]);
    let a1 = Math.atan2(edgeB(k, sOut)[1], edgeB(k, sOut)[0]); while (a1 < a0) a1 += Math.PI * 2;
    const arc = []; for (let q = 0; q <= 14; q++) { const a = lerp(a0, a1, q / 14); arc.push([Math.cos(a) * RS, Math.sin(a) * RS]); }
    const solid = [P1, ...arc, P5];
    const ring = [P2, ...arc, P4, P3];
    const inner = [(P1[0] + P5[0]) / 2, (P1[1] + P5[1]) / 2];
    const bis = (ANG[k] + ANG[(k + 1) % 4] + (k === 3 ? Math.PI * 2 : 0)) / 2;
    return { k, P1, P2, P3, P4, P5, kite, solid, ring, inner, bis, bd: dirA(bis) };
  });

  const gAng = sec[0].bis;
  // ---------------- terrain ----------------
  const BUN = { x: -84, z: -6, w: 30, d: 34, h: 16, y: 1.6 };
  const natural = (x, z) => {
    if (x < -128) return -0.7 + 2.2 * sstep(-160, -128, x);
    const ridge = Math.pow(Math.max(0, Math.sin(x * 0.05 + Math.sin(z * 0.023) * 1.3 + Math.sin(z * 0.061) * 0.4)), 1.6);
    const amp = sstep(-128, -108, x) * (x > 40 ? lerp(6.5, 2.6, sstep(40, 170, x)) : 7.5);
    return 1.5 + amp * ridge + 0.55 * Math.sin(x * 0.21 + z * 0.13) * Math.sin(z * 0.17 - x * 0.07) + 0.35 * Math.sin(z * 0.4 + x * 0.33);
  };
  const H = (x, z) => {
    let h = natural(x, z);
    const r = Math.hypot(x, z);
    h = lerp(Y0 + 0.06, h, sstep(RH + 2, RH + 36, r));
    // flat apron around the bunker and a gap in the foredune toward the sea
    const dx = Math.max(0, Math.abs(x - BUN.x) - BUN.w / 2), dz = Math.max(0, Math.abs(z - BUN.z) - BUN.d / 2);
    const dB = Math.hypot(dx, dz), gap = x < BUN.x && Math.abs(z - BUN.z) < 72 ? sstep(-150, -100, x) : 0;
    const kb = Math.max(1 - sstep(3, 18, dB), gap * (1 - sstep(40, 72, Math.abs(z - BUN.z))));
    if (x > -150) h = lerp(h, BUN.y + 0.6 + (x < BUN.x ? 0 : 0), kb);
    // inland road / parking flat
    if (x > 120) h = lerp(h, 2.2, 1 - sstep(4, 16, Math.abs(x - 150)));
    return h;
  };
  {
    const SZ = 760, N = 216, step = SZ / N, CX = 30;
    const geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2); geo.translate(CX, 0, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i)));
    // remove triangles over the museum hole
    const idx = geo.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 3) {
      const cx = (p.getX(idx[i]) + p.getX(idx[i + 1]) + p.getX(idx[i + 2])) / 3, cz = (p.getZ(idx[i]) + p.getZ(idx[i + 1]) + p.getZ(idx[i + 2])) / 3;
      if (Math.hypot(cx, cz) > RH) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    }
    geo.setIndex(keep);
    const g2 = geo.toNonIndexed(); g2.computeVertexNormals();
    const q = g2.attributes.position, cols = new Float32Array(q.count * 3), c = new THREE.Color();
    const sand = new THREE.Color(0xe9d5a6), dry = new THREE.Color(0xd9c391), grass = new THREE.Color(0xa7b06d), heath = new THREE.Color(0x8f7a7e), wet = new THREE.Color(0xcdb88d);
    for (let i = 0; i < q.count; i += 3) {
      const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3;
      const hh = hash2(Math.floor(x / 9), Math.floor(z / 9)), fine = hash2(x, z);
      if (x < -140) c.copy(wet).lerp(sand, sstep(-150, -138, x));
      else if (x < -122) c.copy(sand);
      else { c.copy(sand).lerp(grass, 0.35 + 0.45 * hh); if (x > -40 && hh > 0.62) c.lerp(heath, 0.7); c.lerp(dry, fine * 0.25); }
      for (let v = 0; v < 3; v++) { cols[(i + v) * 3] = c.r; cols[(i + v) * 3 + 1] = c.g; cols[(i + v) * 3 + 2] = c.b; }
    }
    g2.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const terrain = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);
    kit.plane(scene, [3000, 3000], 0xd8c69c, [0, -2.5, 0]);
  }
  // the sea + moving foam
  kit.water(scene, [1400, 3000], [-860, -0.15, 0]);
  const foam = [];
  for (let n = 0; n < 14; n++) foam.push({ m: kit.box(scene, [1.2, 0.12, 60 + (n % 4) * 25], 0xf7fbff, [0, -0.1, 0]), z: -260 + n * 40, ph: n * 0.37 });
  foam.forEach(f => (f.m.castShadow = false));
  on(t => foam.forEach(f => { const u = ((t * 0.18 + f.ph) % 1); f.m.position.set(-200 + u * 52, -0.1, f.z); f.m.scale.set(1 + u * 2, 1, 1 - u * 0.4); }));

  // grass tufts + heather over the dunes
  {
    const r = rng(42), pts = [];
    const tones = [0x8fa458, 0x9db163, 0x7e9550, 0xb2b677, 0xa9a35f];
    const put = (x, z, s) => { const y = H(x, z); pts.push({ x, y: y - 0.05, z, s, r: r() * 6, c: tones[Math.floor(r() * tones.length)] }); };
    for (let i = 0; i < 9000; i++) {
      const x = -128 + r() * 330, z = -250 + r() * 500;
      if (Math.hypot(x, z) < RH + 1) continue;
      if (Math.abs(x - BUN.x) < BUN.w / 2 + 1 && Math.abs(z - BUN.z) < BUN.d / 2 + 1) continue;
      if (Math.abs(x - 150) < 6) continue;
      put(x, z, 0.6 + r() * 0.7);
    }
    // denser near the hook path and the distant-glide path
    for (let i = 0; i < 2600; i++) { const u = r(); const x = lerp(-18, -64, u) + (r() - 0.5) * 34, z = lerp(98, 36, u) + (r() - 0.5) * 34; if (Math.hypot(x, z) > RH + 1) put(x, z, 0.7 + r() * 0.6); }
    for (let i = 0; i < 1800; i++) { const u = r(); const x = lerp(185, 95, u) + (r() - 0.5) * 30, z = lerp(70, 30, u) + (r() - 0.5) * 30; if (Math.abs(x - 150) > 6) put(x, z, 0.7 + r() * 0.6); }
    tufts(scene, pts, U);
    const hp = [], hg = new THREE.IcosahedronGeometry(0.7, 0);
    for (let i = 0; i < 1600; i++) { const x = -40 + r() * 230, z = -240 + r() * 480; if (Math.hypot(x, z) < RH + 2 || Math.abs(x - 150) < 7) continue; hp.push({ x, y: H(x, z) + 0.1, z, s: 0.6 + r() * 1.1, c: [0x8a5f86, 0x9b6f8f, 0x6f7d4c][Math.floor(r() * 3)] }); }
    tufts(scene, hp, U, hg);
  }

  // the wartime gun bunker
  const bunker = new THREE.Group(); bunker.position.set(BUN.x, BUN.y, BUN.z); scene.add(bunker);
  {
    const cC = 0x9d9a92, cD = 0x85827b;
    kit.box(bunker, [BUN.w, BUN.h, BUN.d], cC, [0, -1, 0]);
    kit.box(bunker, [BUN.w + 3, 2.2, BUN.d + 3], cD, [0, BUN.h - 1.6, 0]);
    kit.box(bunker, [0.6, 4.5, 16], 0x2f3236, [-BUN.w / 2 - 0.05, 7, 0]);            // embrasure (sea side)
    kit.box(bunker, [6, 3, 0.6], 0x3a3d41, [6, 1, BUN.d / 2 + 0.05]);                // doorway
    kit.box(bunker, [12, 1.2, 12], cD, [-2, BUN.h + 0.6, 0]);
    for (let n = 0; n < 7; n++) kit.box(bunker, [0.25, 1.4, 0.25], 0x7a5a44, [-12 + n * 4, BUN.h + 0.6, 15]);     // rebar stubs
    for (let n = 0; n < 5; n++) kit.box(bunker, [3 + n, 0.4 + n * 0.1, 0.2], 0x7d7a74, [-8 + n * 4, 3 + n * 2.1, BUN.d / 2 + 0.12]);   // weathering streaks
  }
  // Blåvand lighthouse in the distance
  { const lh = new THREE.Group(); lh.position.set(-118, H(-118, -230), -230); scene.add(lh);
    kit.box(lh, [5, 34, 5], 0xf4f1ea, [0, 0, 0]); kit.box(lh, [6.5, 1, 6.5], 0x3a3f47, [0, 34, 0]); kit.box(lh, [4, 4, 4], 0xc8e3f0, [0, 35, 0]); kit.box(lh, [5, 1.5, 5], 0xc0392b, [0, 39, 0]); }
  // road, parking, cars, a few houses inland
  kit.box(scene, [8, 0.2, 900], 0x6e7177, [150, 2.1, 0]);
  kit.box(scene, [40, 0.2, 26], 0x8a8d92, [122, 2.1, 20]);
  const r0 = rng(7);
  for (let n = 0; n < 12; n++) kit.car(scene, [108 + (n % 6) * 5.2, 2.2, 13 + Math.floor(n / 6) * 13], P.cars[n % 7], Math.PI / 2);
  const cars = []; for (let n = 0; n < 8; n++) cars.push({ c: kit.car(scene, [0, 2.2, 0], P.cars[(n + 2) % 7], 0), z0: n * 110, v: n % 2 ? 11 : -13, x: n % 2 ? 148 : 152 });
  on(t => cars.forEach(c => { const z = -440 + (((c.z0 + c.v * t) % 880) + 880) % 880; c.c.position.set(c.x, 2.2, z); c.c.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  for (let n = 0; n < 9; n++) { const x = 175 + r0() * 60, z = -120 + n * 30 + r0() * 10, h = H(x, z); kit.box(scene, [8, 4, 6], [0xc96f53, 0xe8e2d4, 0x9b6a4f][n % 3], [x, h - 0.3, z]); kit.box(scene, [8.6, 1.6, 6.6], 0x3e4a52, [x, h + 3.7, z]); }
  // clouds
  const clouds = []; for (let n = 0; n < 9; n++) { const g = new THREE.Group(); scene.add(g); for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(9 + q * 2, 0), kit.mat(0xffffff, { roughness: 1 })); m.position.set(q * 11 - 16, (q % 2) * 4, (q % 3) * 5); m.scale.y = 0.55; g.add(m); } clouds.push({ g, x0: -300 + n * 80, z: -260 + (n * 97) % 520, y: 110 + (n % 3) * 18 }); }
  on(t => clouds.forEach(c => c.g.position.set(c.x0 + t * 3, c.y, c.z)));

  // people: beach walkers, heath walkers
  const beachers = []; for (let n = 0; n < 26; n++) beachers.push({ p: kit.person(scene, [0, 0, 0]), x: -146 + (n % 5) * 3, z0: n * 23, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) });
  on(t => beachers.forEach(b => { const z = -260 + (((b.z0 + b.v * t) % 360) + 360) % 360; b.p.position.set(b.x, H(b.x, z) - 0.05, z); b.p.rotation.y = b.v > 0 ? 0 : Math.PI; b.p.position.y += Math.abs(Math.sin(t * 8 + b.z0)) * 0.1; }));
  const hikers = []; for (let n = 0; n < 18; n++) { const u0 = n / 18; hikers.push({ p: kit.person(scene, [0, 0, 0]), u0, lane: (n % 3 - 1) * 1.4, v: 0.012 + (n % 4) * 0.002 }); }
  const hikeA = [118, 26], hikeB = [RS * Math.cos(ANG[0]) + 2, RS * Math.sin(ANG[0])];
  on(t => hikers.forEach(h => { const u = (h.u0 + t * h.v) % 1, x = lerp(hikeA[0], hikeB[0], u) + h.lane * 0.3, z = lerp(hikeA[1], hikeB[1], u) + h.lane; h.p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 8 + h.u0 * 9)) * 0.1, z); }));

  // ---------------- museum parts ----------------
  const sandC = 0xe6d09d, sandCut = 0xd3b67c, concC = 0xcfcac0;
  const mSandTop = kit.mat(sandC, { roughness: 1 });
  const tuftOn = (parent, poly, n, seed, uniforms = U) => {
    const r = rng(seed), pts = [], xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const tones = [0x8fa458, 0x9db163, 0x7e9550, 0xb2b677, 0x8a5f86];
    for (let a = 0; a < n * 6 && pts.length < n; a++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (!pip([x, z], poly)) continue;
      pts.push({ x, y: Y0 - 0.05, z, s: 0.6 + r() * 0.6, r: r() * 6, c: tones[Math.floor(r() * tones.length)] });
    }
    return tufts(parent, pts, uniforms);
  };
  const pip = ([x, z], pts) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; };

  // pre-cut sand: 4 sector solids + 4 channel fills + courtyard fill
  const solids = sec.map(s => {
    const g = new THREE.Group(); scene.add(g);
    const sideM = kit.mat(sandCut, { unique: true, roughness: 1, transparent: true });
    const topM = kit.mat(sandC, { unique: true, roughness: 1, transparent: true, emissive: 0xff8a2a, emissiveIntensity: 0 });
    g.add(extrudePoly(s.solid, -1, Y0, [topM, sideM]));
    const tf = tuftOn(g, s.solid, 520, 100 + s.k);
    return { g, sideM, topM, tf };
  });
  const fills = [];
  ANG.forEach((a, k) => {
    const d = dirA(a), n = nrmA(a), w = W + 0.02;
    const poly = [add2(add2([0, 0], d, 0), n, w), add2(add2([0, 0], d, RS + 1), n, w), add2(add2([0, 0], d, RS + 1), n, -w), add2(add2([0, 0], d, 0), n, -w)];
    const g = new THREE.Group(); scene.add(g);
    g.add(extrudePoly(poly, -1, Y0 - 0.01, [mSandTop, kit.mat(sandCut)]));
    tuftOn(g, poly, 70, 200 + k);
    const line = kit.box(g, [RS - RC + 2, 0.12, 0.5], 0xff7a2e, [0, Y0 + 0.02, 0], { unique: true, emissive: 0xff5a14, emissiveIntensity: 1.2 });
    line.position.set(d[0] * (RC + RS) / 2, Y0 + 0.02, d[1] * (RC + RS) / 2); line.rotation.y = -a; line.castShadow = false;
    fills.push({ g, line, poly, d, n, a });
  });
  const cFill = new THREE.Group(); scene.add(cFill);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(RC + 0.6, RC + 0.6, Y0 + 1, 32), [kit.mat(sandCut), mSandTop, mSandTop]); m.position.y = (Y0 - 1) / 2; m.receiveShadow = true; cFill.add(m);
    const ringL = new THREE.Mesh(new THREE.TorusGeometry(RC, 0.25, 6, 48), kit.mat(0xff7a2e, { emissive: 0xff5a14, emissiveIntensity: 1.2 })); ringL.rotation.x = Math.PI / 2; ringL.position.y = Y0 + 0.02; cFill.add(ringL);
    const cp = []; for (let q = 0; q < 16; q++) { const a = q / 16 * Math.PI * 2; cp.push([Math.cos(a) * RC, Math.sin(a) * RC]); } tuftOn(cFill, cp, 50, 300); }
  const lines = [...fills.map(f => f.line), cFill.children[1]];

  // cut floors (ramps) + courtyard floor
  const ramps = new THREE.Group(); scene.add(ramps); ramps.visible = false;
  const pathM = kit.mat(0xd8cdb8, { roughness: 0.9 });
  ANG.forEach(a => { const d = dirA(a), n = nrmA(a), smp = []; for (let s = RC - 1; s <= RS + 1; s += 2) smp.push({ x: d[0] * s, y: floorAt(s), z: d[1] * s }); ramps.add(ribbon(smp, W + 0.05, n, pathM)); });
  const court = new THREE.Group(); scene.add(court); court.visible = false;
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(RC + 1, RC + 1, 0.6, 40), kit.mat(0xe1d8c6)); m.position.y = FLOOR - 0.3; m.receiveShadow = true; court.add(m);
    for (let q = 0; q < 24; q++) { const a = q / 24 * Math.PI * 2; const b = kit.box(court, [0.15, 0.04, RC - 1], 0xc9bfac, [Math.cos(a) * RC / 2, FLOOR, Math.sin(a) * RC / 2]); b.rotation.y = -a + Math.PI / 2; b.castShadow = false; }
    for (let q = 0; q < 3; q++) { const a = q * 2.1 + 0.4; const b = kit.box(court, [3, 0.5, 0.8], 0x8b6d4f, [Math.cos(a) * 5.5, FLOOR, Math.sin(a) * 5.5]); b.rotation.y = -a; } }
  const courtPeople = []; for (let n = 0; n < 9; n++) courtPeople.push({ p: kit.person(court, [0, 0, 0]), r: 3 + (n % 3) * 1.6, a0: n * 0.7, v: (n % 2 ? 1 : -1) * (0.18 + (n % 3) * 0.05) });
  const chanPeople = []; for (let n = 0; n < 8; n++) chanPeople.push({ p: kit.person(ramps, [0, 0, 0]), k: n % 4, u0: n * 0.13, side: n % 2 ? 0.9 : -0.9 });

  // pit (the "bury it" beat)
  const pit = new THREE.Group(); scene.add(pit); pit.visible = false;
  const PITR = 20;
  const pitWallM = new THREE.MeshStandardMaterial({ color: 0xcfb37b, roughness: 1, flatShading: true }); pitWallM.side = THREE.DoubleSide;
  const pitGeo = (rb) => { const g = new THREE.CylinderGeometry(PITR, rb, 1, 30, 5, true).toNonIndexed(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > 0.49) continue; const j = 0.07 * Math.sin(x * 1.7 + z * 2.3) + 0.05 * Math.sin(y * 19 + x); p.setXYZ(i, x * (1 + j), y + 0.03 * Math.sin(x * 3 + z), z * (1 + j)); } g.computeVertexNormals(); return g; };
  const pitWall = new THREE.Mesh(pitGeo(7), pitWallM); pitWall.receiveShadow = true; pit.add(pitWall);
  const pitBot = new THREE.Mesh(new THREE.CircleGeometry(7, 36), kit.mat(0xc4a46c)); pitBot.rotation.x = -Math.PI / 2; pit.add(pitBot);
  const ringM = new THREE.Mesh(new THREE.RingGeometry(PITR, RS, 48, 1), mSandTop); ringM.rotation.x = -Math.PI / 2; ringM.position.y = Y0 - 0.01; ringM.receiveShadow = true; pit.add(ringM);
  { const cp = []; for (let q = 0; q < 24; q++) { const a = q / 24 * Math.PI * 2; cp.push([Math.cos(a) * RS, Math.sin(a) * RS]); } const tf = tuftOn(pit, cp, 1700, 400);
    const keep = []; const mm = new THREE.Matrix4(), v = new THREE.Vector3(); for (let i = 0; i < tf.count; i++) { tf.getMatrixAt(i, mm); v.setFromMatrixPosition(mm); if (Math.hypot(v.x, v.z) > PITR + 1.5) keep.push(mm.clone()); } keep.forEach((m, i) => tf.setMatrixAt(i, m)); tf.count = keep.length; }
  { const r = rng(77), pts = [], tones = [0x8fa458, 0x9db163, 0x7e9550, 0xb2b677, 0x8a5f86];
    for (let i = 0; i < 2200; i++) { const a = r() * Math.PI * 2, rr = PITR + 1.2 + Math.pow(r(), 1.6) * 13; pts.push({ x: Math.cos(a) * rr, y: Y0 - 0.05, z: Math.sin(a) * rr, s: 0.6 + r() * 0.6, r: r() * 6, c: tones[Math.floor(r() * 5)] }); }
    tufts(pit, pts, U); }
  const pile = new THREE.Mesh(new THREE.ConeGeometry(9, 7, 9), kit.mat(0xd7bb83)); pile.position.set(-28, Y0, -27); pile.castShadow = true; pit.add(pile);
  const ex = excavator(kit, pit); ex.group.scale.setScalar(1.5); ex.group.position.set(-19, Y0, -13); ex.group.rotation.y = Math.atan2(13, 19) * -1 + Math.PI * 0 - 0.0;
  ex.group.lookAt(0, Y0, 0); ex.group.rotateY(-Math.PI / 2);
  const sandP = particles(scene, 500, 0xd9c08a, 0.7);

  // the naive glass box
  const boxG = new THREE.Group(); scene.add(boxG); boxG.visible = false;
  { const gm = kit.mat(0x9cc4dc, { roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.85 });
    kit.box(boxG, [50, 24, 32], 0, [0, 0, 0], { material: gm });
    for (let x = -25; x <= 25; x += 5) kit.box(boxG, [0.5, 24.2, 32.4], 0x50565e, [x, 0, 0]);
    for (let y = 0; y <= 24; y += 4) kit.box(boxG, [50.4, 0.5, 32.4], 0x50565e, [0, y, 0]);
    kit.box(boxG, [52, 0.8, 34], 0xe8e8e8, [0, 24, 0]); }
  boxG.position.set(0, Y0, 0);

  // galleries: walls, glass, roof (pivot at back corner P3), interior, cables
  const gal = sec.map(s => {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const wallM = kit.mat(concC, { unique: true, transparent: true });
    const wallG = new THREE.Group(); g.add(wallG);
    const seg = (a, b, y0, y1, th, mat) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, y1 - y0, th), mat); m.geometry.translate(0, (y1 - y0) / 2, 0);
      m.position.set((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(dz, dx); m.castShadow = m.receiveShadow = true; return m; };
    wallG.add(seg(s.P2, s.P3, -0.5, Y0 - 0.8, 0.9, wallM), seg(s.P3, s.P4, -0.5, Y0 - 0.8, 0.9, wallM));
    const GL = RC + 13;  // glass runs from the courtyard out along the cuts, concrete beyond
    const PA = edgeA(s.k, GL), PB = edgeB(s.k, GL);
    wallG.add(seg(PA, s.P2, -0.5, Y0 - 0.8, 0.6, wallM), seg(PB, s.P4, -0.5, Y0 - 0.8, 0.6, wallM));
    // floor
    g.add(extrudePoly(s.kite, 0, FLOOR, [kit.mat(0xd7c4a0), kit.mat(0xb9ab92)]));
    // glass
    const glassM = kit.mat(0xa9d2ea, { unique: true, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.42, emissive: 0xffe0a0, emissiveIntensity: 0.0 });
    const glassG = new THREE.Group(); g.add(glassG);
    glassG.add(seg(s.P1, PA, FLOOR, Y0 - 0.8, 0.12, glassM), seg(PB, s.P5, FLOOR, Y0 - 0.8, 0.12, glassM), seg(s.P5, s.P1, FLOOR, Y0 - 0.8, 0.12, glassM));
    const mull = kit.mat(0x5b6168);
    for (const [a, b] of [[s.P1, PA], [PB, s.P5], [s.P5, s.P1]]) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(len / 2.6));
      for (let q = 0; q <= n; q++) { const x = lerp(a[0], b[0], q / n), z = lerp(a[1], b[1], q / n); const m = kit.box(glassG, [0.16, Y0 - 0.8 - FLOOR, 0.2], 0, [x, FLOOR, z], { material: mull }); m.castShadow = false; } }
    // interior exhibits + visitors
    const inG = new THREE.Group(); g.add(inG);
    const r = rng(500 + s.k), cx = (s.P1[0] + s.P2[0] + s.P3[0] + s.P4[0] + s.P5[0]) / 5, cz = (s.P1[1] + s.P2[1] + s.P3[1] + s.P4[1] + s.P5[1]) / 5;
    const exC = [0xf2a63a, 0x6c7a89, 0x9c6b4a, 0x4f8fd6][s.k];
    for (let q = 0; q < 14; q++) { const x = lerp(s.inner[0], cx, r() * 1.6), z = lerp(s.inner[1], cz, r() * 1.6) + (r() - 0.5) * 6; if (!pip([x, z], s.kite)) continue;
      kit.box(inG, [1.4, 1.1, 1.4], 0xf1ece2, [x, FLOOR, z]); kit.box(inG, [0.8, 0.8, 0.8], exC, [x, FLOOR + 1.1, z], s.k === 0 ? { emissive: 0xff8a1a, emissiveIntensity: 0.5 } : {}); }
    for (let q = 0; q < 6; q++) { const x = lerp(s.inner[0], cx, 0.3 + r()), z = lerp(s.inner[1], cz, 0.3 + r()) + (r() - 0.5) * 4; if (pip([x, z], s.kite)) kit.person(inG, [x, FLOOR, z]); }
    const lightM = kit.mat(0xfff1d0, { unique: true, emissive: 0xffd890, emissiveIntensity: 0 });
    const glow = extrudePoly(s.kite, FLOOR + 0.01, FLOOR + 0.03, [lightM, lightM]); glow.castShadow = false; g.add(glow);
    // roof on a pivot at the back corner
    const piv = new THREE.Group(); piv.position.set(s.P3[0], Y0, s.P3[1]); g.add(piv);
    const roofTop = kit.mat(sandC, { unique: true, roughness: 1, transparent: true }), roofSide = kit.mat(concC, { unique: true, transparent: true, emissive: 0xff3b1f, emissiveIntensity: 0 });
    const loc = s.kite.map(p => [p[0] - s.P3[0], p[1] - s.P3[1]]);
    const roof = extrudePoly(loc, -0.85, -0.01, [roofTop, roofSide]); piv.add(roof);
    const roofTf = tuftOn(piv, loc.map(p => p), 300, 600 + s.k, { uTime: U.uTime, uGrow: { value: 0 } });
    roofTf.position.y = -Y0;
    // post-tensioning cables inside the roof
    const cabM = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
    const cables = [];
    for (let q = 0; q <= 6; q++) { const tgt = [lerp(loc[0][0], loc[4][0], q / 6), lerp(loc[0][1], loc[4][1], q / 6)]; cables.push(kit.rod(piv, [0, -0.45, 0], [tgt[0], -0.45, tgt[1]], 0.16, 0, { material: cabM })); }
    for (const q of [1, 3]) { const a = loc[q]; cables.push(kit.rod(piv, [0, -0.3, 0], [a[0] * 0.98, -0.3, a[1] * 0.98], 0.13, 0, { material: cabM })); }
    cables.forEach(c => (c.visible = false));
    // sag axis: horizontal, perpendicular to P3 -> inner
    const toIn = V3(s.inner[0] - s.P3[0], 0, s.inner[1] - s.P3[1]).normalize();
    const axis = V3(0, 1, 0).cross(toIn).normalize();
    // sand ring piece around the gallery (concrete faces line the cuts)
    const ringTop = kit.mat(sandC, { unique: true, roughness: 1, transparent: true }), ringSide = kit.mat(0xc9c3b8, { unique: true, transparent: true });
    const ringG = new THREE.Group(); scene.add(ringG); ringG.visible = false;
    ringG.add(extrudePoly(s.ring, -1, Y0 - 0.02, [ringTop, ringSide]));
    const ringTf = tuftOn(ringG, s.ring, 420, 700 + s.k);
    return { s, g, wallG, wallM, glassG, glassM, inG, lightM, piv, roof, roofTop, roofSide, roofTf, cables, cabM, axis, ringG, ringTop, ringSide, ringTf, toIn };
  });

  // ---------------- overlays ----------------
  const lbl = (text, h, opts) => { const s = kit.label(scene, text, [0, -999, 0], h, opts); s.visible = false; return s; };
  const bub = (text, h) => { const s = kit.bubble(scene, text, [0, -999, 0], h); s.visible = false; return s; };
  const eyesore = bub('Eyesore!', 1.6);
  const lblPark = lbl('PROTECTED DUNES', 9);
  const lbl4 = lbl('4 MUSEUMS', 7);
  const lblWalls = lbl('RETAINING WALLS', 5.5);
  const lbl6 = lbl('6 m', 2.6);
  const lbl36 = lbl('36 m', 7);
  const lbl1100 = lbl('≈ 1,100 t', 4.5, { color: '#ffd2c4' });
  const lblTight = lbl('PULLED TIGHT', 4.2);
  const bubMuseum = bub('Museum?', 1.7);
  const title = lbl('TIRPITZ MUSEUM', 1.0);
  const sub = lbl('Blåvand · Denmark', 0.62);
  const next = bub('Next?', 1);
  const guarded = [eyesore, lblPark, lbl4, lblWalls, lbl6, lbl36, lbl1100, lblTight, bubMuseum];
  // dimension rods
  const dimM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const g0 = gal[0].s;
  const g1c = gal[1].s.P5, r6 = [g1c[0] * 0.93, g1c[1] * 0.93];
  const rod6 = kit.rod(scene, [r6[0], FLOOR, r6[1]], [r6[0], Y0 - 0.8, r6[1]], 0.12, 0, { material: dimM }); rod6.visible = false;
  const g1 = gal[1].s;
  const rod36 = kit.rod(scene, [g1.P3[0], Y0 + 1.2, g1.P3[1]], [g1.inner[0], Y0 + 1.2, g1.inner[1]], 0.25, 0, { material: dimM }); rod36.visible = false;
  // sand-pressure arrows for the walls beat
  const arrows = [];
  const arrM = kit.mat(0xff7a2e, { emissive: 0xff5a14, emissiveIntensity: 0.6 });
  gal.forEach(G => { const s = G.s; for (const [a, b] of [[s.P2, s.P3], [s.P3, s.P4]]) { const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], out = V3(mid[0] - s.inner[0], 0, mid[1] - s.inner[1]).normalize();
    const ar = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 8), arrM); cone.rotation.z = Math.PI / 2; cone.position.x = -1.3; ar.add(cone);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 3, 6), arrM); shaft.rotation.z = Math.PI / 2; shaft.position.x = 1.2; ar.add(shaft);
    ar.position.set(mid[0] + out.x * 6, Y0 + 2.5, mid[1] + out.z * 6); ar.rotation.y = -Math.atan2(out.z, out.x); ar.userData = { out, base: ar.position.clone() }; ar.visible = false; scene.add(ar); arrows.push(ar); } });

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const pointer = kit.person(court, [0, 0, 0], 1.1);
  const arm = kit.box(pointer, [0.12, 0.8, 0.12], P.person, [0, 0, 0]); arm.geometry.translate(0, 0, 0); arm.position.set(0.15, 1.15, 0); arm.rotation.z = -2.3;
  pointer.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const carve = t => prog(t, T0(7) + 0.2, 2.2, ease.inOut);
  const wallsK = t => prog(t, T0(9) + 0.2, 1.6, ease.out);

  // ---------------- timeline ----------------
  on(t => {
    U.uTime.value = t;
    const gold = prog(t, T0(17) - 0.2, 1.4);
    setGolden(gold);
    const fx = t >= T0(15) && t < T0(16) ? 0 : t >= T0(16) && t < T0(17) ? 40 : t < T0(3) ? -40 : 0;
    focusSun(fx, 0);

    const pitOn = t >= T0(4) && t < T0(6);
    const galOn = t >= T0(9);
    // pre-cut sand
    const ck = carve(t);
    solids.forEach((o, k) => {
      const lift = t >= T0(8) && t < T0(9) ? Math.sin(Math.PI * prog(t, T0(8) + 0.35 + k * 0.85, 1.3, ease.inOut)) * 9 : 0;
      o.g.position.y = lift;
      o.topM.emissiveIntensity = lift > 0.2 ? 0.55 * lift / 9 : 0; o.sideM.color.setHex(lift > 0.2 ? 0xe9a35a : sandCut);
      const ghost = galOn ? prog(t, T0(9) + 0.1, 0.6) : 0;
      o.topM.opacity = o.sideM.opacity = 1 - 0.92 * ghost; o.topM.depthWrite = o.sideM.depthWrite = ghost < 0.5;
      o.tf.visible = ghost < 0.3;
      o.g.visible = !pitOn && (!galOn || t < T0(9) + 1.2);
    });
    fills.forEach(f => { f.g.visible = !pitOn && ck < 1; f.g.position.y = -(Y0 + 0.5) * ck; });
    cFill.visible = !pitOn && ck < 1; cFill.position.y = -(Y0 + 0.5) * ck;
    const lineK = t >= T0(6) && t < T0(8) ? prog(t, T0(6) + 0.3, 1.2, ease.out) : 0;
    lines.forEach((m, n) => { m.visible = lineK > 0; m.scale.set(n < 4 ? Math.max(0.01, lineK) : 1, 1, 1); if (n === 4) m.scale.setScalar(Math.max(0.01, lineK)); m.material.emissiveIntensity = 1 + 0.8 * Math.sin(t * 9); });
    ramps.visible = court.visible = t >= T0(7);
    courtPeople.forEach(c => { const a = c.a0 + t * c.v; c.p.position.set(Math.cos(a) * c.r, FLOOR, Math.sin(a) * c.r); c.p.visible = t >= T0(10) && !(t >= T0(15) && t < T0(16)); });
    chanPeople.forEach(c => { const a = ANG[c.k], d = dirA(a), n = nrmA(a), s = RC + ((c.u0 + t * 0.025) % 1) * (RH - RC); c.p.position.set(d[0] * s + n[0] * c.side, floorAt(s), d[1] * s + n[1] * c.side); c.p.visible = t >= T0(10) && !(c.k === 0 && t >= T0(11) && t < T0(12)); });

    // S1-S3 glass box
    boxG.visible = t >= T0(1) && t < T0(4);
    if (boxG.visible) {
      const drop = prog(t, T0(1) + 0.25, 0.7, ease.in), sink = prog(t, T0(3) + 0.6, 2.2, ease.inOut);
      const bounce = t > T0(1) + 0.95 ? Math.abs(Math.sin((t - T0(1) - 0.95) * 10)) * 1.2 * Math.max(0, 1 - (t - T0(1) - 0.95) * 2) : 0;
      boxG.position.y = Y0 + (1 - drop) * 70 + bounce - sink * 25.5;
    }

    // S4-S5 pit + excavator + slump
    pit.visible = pitOn;
    if (pitOn) {
      const dig = prog(t, T0(4) + 0.2, D(4) + 0.2, ease.out), slump = prog(t, T0(5) + 0.3, D(5) - 0.4, ease.inOut);
      const depth = Math.max(0.05, 9 * dig * (1 - 0.72 * slump));
      pitWall.scale.set(1, depth, 1); pitWall.position.y = Y0 - depth / 2;
      const rb = lerp(7, 2, slump); pitWall.geometry.dispose(); pitWall.geometry = pitGeo(rb + (1 - dig) * 12);
      pitBot.scale.setScalar(Math.max(0.05, (rb + (1 - dig) * 12) / 7)); pitBot.position.y = Y0 - depth + 0.02;
      pile.scale.setScalar(0.3 + 0.7 * dig * (1 - 0.6 * slump));
      const cyc = (t * 0.9) % 1;
      ex.boom.rotation.z = -0.15 - 0.45 * Math.sin(cyc * Math.PI * 2) * 0.5 - 0.2;
      ex.stick.rotation.z = 0.5 + 0.5 * Math.sin(cyc * Math.PI * 2);
      ex.bucket.rotation.z = -0.6 + 0.8 * Math.sin(cyc * Math.PI * 2 + 1);
      ex.up.rotation.y = 0.25 * Math.sin(t * 1.3);
    }
    // sand particles: box landing puff, pit slump streams
    const plist = [];
    if (t >= T0(1) + 0.9 && t < T0(2) + 1) { const r = rng(9); for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, sp = 6 + r() * 12; plist.push({ p: [Math.cos(a) * 26, Y0 + 0.5, Math.sin(a) * 17], v: [Math.cos(a) * sp, 4 + r() * 8, Math.sin(a) * sp], t0: T0(1) + 0.95 + r() * 0.15, life: 1.6, floor: Y0, g: 0.6 }); } }
    if (pitOn && t >= T0(5)) { const r = rng(11); for (let i = 0; i < 480; i++) { const a = r() * Math.PI * 2, t0 = T0(5) + r() * D(5); const rr = PITR - 1; plist.push({ p: [Math.cos(a) * rr, Y0 + 0.3, Math.sin(a) * rr], v: [-Math.cos(a) * 5, -1, -Math.sin(a) * 5], t0, life: 1.0, g: 0.5 }); } }
    if (pitOn && t < T0(5)) { const r = rng(13); for (let i = 0; i < 120; i++) { const t0 = T0(4) + r() * D(4); const b = ex.group.position; plist.push({ p: [b.x - 3, Y0 + 5, b.z - 4], v: [-4 + r() * 2, 2 + r() * 2, -5 + r() * 2], t0, life: 0.9 }); } }
    sandP.userData.update(t, plist);

    // galleries
    gal.forEach((G, k) => {
      G.g.visible = galOn; G.ringG.visible = galOn;
      if (!galOn) return;
      const wk = wallsK(t);
      G.wallG.scale.y = Math.max(0.01, wk);
      const slide = prog(t, T0(9) + 1.4, 1.4, ease.out);
      G.piv.position.y = Y0 + (1 - slide) * 8;
      G.piv.visible = slide > 0.001;
      G.ringG.position.y = 0; G.ringTf.visible = t >= T0(10);
      const gk = prog(t, T0(11) + 0.3 + k * 0.25, 1.6, ease.out);
      G.glassG.visible = gk > 0.001; G.glassG.scale.y = Math.max(0.01, gk); G.glassG.position.y = FLOOR * (1 - Math.max(0.01, gk));
      G.lightM.emissiveIntensity = 0.9 * prog(t, T0(11) + 1.2, 1.5);
      G.glassM.emissiveIntensity = (t >= T0(11) ? 0.12 : 0) + (t >= T0(16) && t < T0(17) ? 0.8 + 0.8 * Math.max(0, Math.sin((t - T0(16)) * 3 + k * 1.3)) : 0) + gold * 0.25;
      G.inG.visible = t >= T0(11);
      G.roofTf.material.uniforms; // (uniform set below)
      // x-ray for the cantilever beats (gallery 1 only)
      const xr = k === 1 && t >= T0(12) && t < T0(15) ? prog(t, T0(12), 0.5) * (1 - prog(t, T0(15) - 0.4, 0.4)) : 0;
      G.ringTop.opacity = G.ringSide.opacity = 1 - 0.8 * xr; G.ringTop.depthWrite = G.ringSide.depthWrite = xr < 0.5; G.ringTf.visible = G.ringTf.visible && xr < 0.3;
      const xc = k === 1 && t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.4) * (1 - prog(t, T0(15) - 0.3, 0.3)) : 0;
      G.roofTop.opacity = G.roofSide.opacity = 1 - 0.7 * xc; G.roofTop.depthWrite = G.roofSide.depthWrite = xc < 0.5;
      G.roofSide.emissiveIntensity = k === 1 && t >= T0(13) && t < T0(14) + 0.8 ? 0.5 + 0.3 * Math.sin(t * 10) : 0;
      // sag (S13) and straighten (S14)
      let sag = 0;
      if (k === 1 && t >= T0(13)) sag = 0.065 * prog(t, T0(13) + 0.4, 1.6, ease.inOut) * (1 - prog(t, T0(14) + 0.9, 1.4, ease.inOut)) + (t < T0(14) + 0.9 && t > T0(13) + 2 ? Math.sin(t * 14) * 0.004 : 0);
      G.piv.quaternion.setFromAxisAngle(G.axis, -sag);
      G.cables.forEach((c, n) => kit.growRod(c, k === 1 && t >= T0(14) && t < T0(15) ? clamp(prog(t, T0(14) + 0.2, 1.0) * 1.3 - n * 0.04) : 0));
      G.cabM.emissiveIntensity = 0.4 + 1.6 * Math.max(0, Math.sin(clamp((t - T0(14) - 1.0) / 0.8) * Math.PI));
    });
    // roof heath growth (S10)
    gal.forEach(G => { G.roofTf.visible = t >= T0(10); });
    growU.value = 0.35 + 0.65 * prog(t, T0(10), 2.4, ease.out);

    // arrows (S9)
    arrows.forEach((a, n) => { a.visible = t >= T0(9) + 0.3 && t < T0(10); if (a.visible) { const push = Math.sin((t - T0(9)) * 6 + n) * 0.8; a.position.copy(a.userData.base).addScaledVector(a.userData.out, push); kit.popScale(a, prog(t, T0(9) + 0.3, 0.4, ease.back)); } });

    // labels
    const dt = t;
    gawker.visible = t >= T0(2) && t < T0(3); if (gawker.visible) { const z = 44 - (t - T0(2)) * 0.9; gawker.position.set(-136, H(-136, z), z); gawker.position.y += Math.abs(Math.sin(t * 7)) * 0.1; gawker2.position.set(-135, H(-135, z - 1.4), z - 1.4); } gawker2.visible = gawker.visible;
    vis(eyesore, dt, T0(2) + 0.8, T0(3)); if (eyesore.visible) { const b = gawker.position; eyesore.position.set(b.x + 0.3, b.y + 2.4, b.z); pop(eyesore, dt, T0(2) + 0.8); }
    vis(lblPark, dt, T0(3) + 0.3, T0(4)); if (lblPark.visible) { lblPark.position.set(-10, 48, 0); pop(lblPark, dt, T0(3) + 0.3); }
    vis(lbl4, dt, T0(8) + 0.4, T0(9)); if (lbl4.visible) { lbl4.position.set(0, 26, 0); pop(lbl4, dt, T0(8) + 0.4); }
    const s3 = gal[3].s;
    vis(lblWalls, dt, T0(9) + 0.6, T0(10)); if (lblWalls.visible) { lblWalls.position.set(s3.P3[0], Y0 + 9, s3.P3[1]); pop(lblWalls, dt, T0(9) + 0.6); }
    vis(rod6, dt, T0(11) + 1.6, T0(12)); vis(lbl6, dt, T0(11) + 1.8, T0(12));
    if (lbl6.visible) { lbl6.position.set(r6[0] * 0.85, Y0 + 2.2, r6[1] * 0.85); pop(lbl6, dt, T0(11) + 1.8); }
    vis(rod36, dt, T0(12) + 0.8, T0(13)); if (rod36.visible) kit.growRod(rod36, prog(dt, T0(12) + 0.8, 1.0, ease.out));
    vis(lbl36, dt, T0(12) + 1.4, T0(13)); if (lbl36.visible) { lbl36.position.set((g1.P3[0] + g1.inner[0]) / 2, Y0 + 5.5, (g1.P3[1] + g1.inner[1]) / 2); pop(lbl36, dt, T0(12) + 1.4); }
    vis(lbl1100, dt, T0(13) + 1.0, T0(14)); if (lbl1100.visible) { lbl1100.position.set(lerp(g1.P3[0], g1.inner[0], 0.6), Y0 + 6, lerp(g1.P3[1], g1.inner[1], 0.6)); pop(lbl1100, dt, T0(13) + 1.0); }
    vis(lblTight, dt, T0(14) + 1.4, T0(15)); if (lblTight.visible) { lblTight.position.set(lerp(g1.P3[0], g1.inner[0], 0.6), Y0 + 6, lerp(g1.P3[1], g1.inner[1], 0.6)); pop(lblTight, dt, T0(14) + 1.4); }

    // Gus: gag (S15) and final (S18)
    gus.visible = false; pointer.visible = false; bubMuseum.visible = false;
    const gb = gal[0].s.bd, perch0 = V3(gb[0] * (RC + 0.9), Y0, gb[1] * (RC + 0.9));
    if (t >= T0(15) && t < T0(16)) {
      gus.visible = true; gus.scale.setScalar(2.0);
      const land = T0(15) + D(15) * 0.55, k = prog(t, land - 1.1, 1.1, ease.out);
      const a = (t - T0(15)) * 2.6, cc = V3(gb[0] * 14, 10.2, gb[1] * 14);
      const circ = V3(cc.x + Math.cos(a) * 4.5, cc.y + Math.sin(a * 2) * 0.5, cc.z + Math.sin(a) * 4.5);
      if (t < land - 1.1) { gus.position.copy(circ); gus.rotation.set(0, -a - Math.PI / 2 + Math.PI, 0.25); gus.userData.flap(t, true); }
      else { const from = V3(cc.x + Math.cos((land - 1.1 - T0(15)) * 2.6) * 4.5, cc.y, cc.z + Math.sin((land - 1.1 - T0(15)) * 2.6) * 4.5); gus.position.copy(from.lerp(perch0, k)); gus.rotation.set(0, Math.atan2(gb[1], -gb[0]) + Math.PI, 0); gus.userData.flap(t, k < 0.97); if (k >= 0.97) gus.rotation.y += Math.sin(t * 5) * 0.25; }
      pointer.visible = true; pointer.position.set(gb[0] * 3 + gb[1] * 1.5, FLOOR, gb[1] * 3 - gb[0] * 1.5); pointer.rotation.y = Math.atan2(-gb[1], gb[0]) ;
      arm.rotation.z = -2.5 + 0.15 * Math.sin(t * 6);
      vis(bubMuseum, t, land + 0.2, T0(16)); if (bubMuseum.visible) { bubMuseum.position.set(perch0.x - gb[1] * 1.0, Y0 + 2.2, perch0.z + gb[0] * 1.0); pop(bubMuseum, t, land + 0.2); }
    }
  });
  const growU = { value: 0 };
  gal.forEach(G => { G.roofTf.material.onBeforeCompile = (orig => sh => { orig(sh); sh.uniforms.uGrow = growU; })(G.roofTf.material.onBeforeCompile); G.roofTf.material.customProgramCacheKey = () => 'wind-tuft-grow'; });
  const gawker = kit.person(scene, [0, -50, 0], 1.0), gawker2 = kit.person(scene, [0, -50, 0], 0.9);

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const groundAt = (x, z, t) => {
    const r = Math.hypot(x, z);
    if (r > RH) return H(x, z);
    if (t < T0(7) || (t >= T0(4) && t < T0(6))) return Y0;
    for (const a of ANG) { const d = dirA(a), n = nrmA(a), s = x * d[0] + z * d[1], o = x * n[0] + z * n[1]; if (s > 0 && Math.abs(o) < W) return floorAt(s); }
    if (r < RC) return FLOOR;
    return Y0;
  };
  const camClamp = t => { const c = camera.position, g = groundAt(c.x, c.z, t); if (c.y < g + 1.2) c.y = g + 1.2; };
  const guards = t => {
    guarded.forEach(s => { if (s.visible) bandGuard(camera, s, -0.19, 0.19); });
    if (title.visible) { hud(camera, title, 0, 0.62, 12); hud(camera, sub, 0, 0.34, 12); }
    if (gus.visible && t >= T0(18)) placeFinal(t);
  };
  withFollow(dir, [camClamp, guards]);

  // final shot: Gus held at a fixed screen spot (72% down) while the camera dollies along the ray toward him
  const fb = gal[1].s.bd, perchF = V3(fb[0] * (RC + 1.0), Y0, fb[1] * (RC + 1.0));
  const GS = 2.4, PITCH = 14 * Math.PI / 180;
  const FOV = 50, NY = -0.44, below = Math.atan(-NY * Math.tan(FOV / 2 * Math.PI / 180));
  const viewDir = V3(fb[0], 0, fb[1]).applyAxisAngle(V3(0, 1, 0), 0.35).normalize();   // horizontal look direction
  const camRight = V3(-viewDir.z, 0, viewDir.x), faceV = camRight.clone().multiplyScalar(Math.cos(0.05)).addScaledVector(viewDir, -Math.sin(0.05));
  const faceY = Math.atan2(-faceV.z, faceV.x);
  const finalPose = u => {
    const dist = lerp(26.5, 22.5, u);
    const target = perchF.clone().add(V3(0, 0.73 * GS, 0));
    const ax = V3().crossVectors(viewDir, V3(0, 1, 0)).normalize();
    const fwd = viewDir.clone().applyAxisAngle(ax, -PITCH), ray = viewDir.clone().applyAxisAngle(ax, -PITCH - below);
    const pos = target.clone().addScaledVector(ray, -dist);
    return { pos, look: pos.clone().add(fwd) };
  };
  function placeFinal(t) {
    next.visible = t >= T0(18) + 0.5; if (!next.visible) return;
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const d = gus.position.clone().sub(camera.position).dot(f);
    const half = d * Math.tan(FOV / 2 * Math.PI / 180);
    const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const hN = 0.26;                                     // bubble height in NDC units (13% of the frame)
    next.scale.copy(next.userData.baseScale).multiplyScalar(hN * half * prog(t, T0(18) + 0.5, 0.4, ease.back));
    // anchor (bottom-left tail) right of the head; bottom at NDC -0.58 (79% down), top at about -0.32 (66%)
    next.position.copy(camera.position).addScaledVector(f, d).addScaledVector(r, 0.34 * half).addScaledVector(up, -0.58 * half);
  }
  on(t => {
    if (t >= T0(18)) {
      gus.visible = true; gus.scale.setScalar(GS); gus.position.copy(perchF);
      const k = prog(t, T0(18) - 0.1, 0.9, ease.out);
      gus.position.y = Y0 + (1 - k) * 3;
      gus.rotation.set(0, faceY + Math.sin(t * 3) * 0.06, 0);
      gus.userData.flap(t, k < 0.95);
      title.visible = false; sub.visible = false;
    } else next.visible = false;
    if (t >= T0(17) && t < T0(18)) { title.visible = t >= T0(17) + 0.5; sub.visible = t >= T0(17) + 1.0; if (title.visible) pop(title, t, T0(17) + 0.5); if (sub.visible) pop(sub, t, T0(17) + 1.0); }
    else if (t < T0(17)) { title.visible = sub.visible = false; }
  });

  const b0 = gal[0].s.bd, b1 = gal[1].s.bd, b3 = gal[3].s.bd, b2 = gal[2].s.bd;
  const d0 = dirA(ANG[0]), d2 = dirA(ANG[2]);
  const follow = (t0, fn) => dir.follow(t0, fn);
  // S0 hook: fast and low over the dune grass toward the bunker
  follow(0, (t, u) => {
    const k = ease.linear(u);
    const x = lerp(-12, -60, k), z = lerp(102, 36, k);
    let g = 0; for (let q = 0; q <= 4; q++) g = Math.max(g, H(lerp(-12, -60, Math.min(1, k + q * 0.02)), lerp(102, 36, Math.min(1, k + q * 0.02))));
    return { pos: [x, g + 2.4, z], look: [lerp(-70, BUN.x, k), lerp(4, 8, k), lerp(10, BUN.z, k)] };
  });
  // S1 box drops onto the dune
  dir.add({ t0: T0(1), from: { pos: [78, 30, 82], look: [-12, 12, -2] }, to: { pos: [52, 19, 56], look: [-16, 12, -2] }, drift: 0.25 });
  // S2 from the beach
  follow(T0(2), (t, u) => { const z = lerp(58, 40, u); return { pos: [-146, H(-146, z) + 2.4, z], look: [-50, 13, lerp(2, -4, u)] }; });
  // S3 national park: wide orbit, box sinks
  dir.add({ t0: T0(3), orbit: { center: [-20, 0, 0], radius: 150, radius2: 118, height: 70, height2: 52, a0: 1.15, a1: 0.45, lookY: 4 }, push: 0 });
  // S4-S5 the pit
  dir.add({ t0: T0(4), orbit: { center: [-3, 0, -2], radius: 34, radius2: 25, height: 16, height2: 11.5, a0: 1.55, a1: 0.45, lookY: 2.5 }, push: 0 });
  follow(T0(5), (t, u) => { const a = lerp(-0.2, 0.75, ease.cruise(u)), r = 24.5; return { pos: [Math.sin(a) * r, Y0 + 2.3, Math.cos(a) * r], look: [Math.sin(a + 0.25) * -6, 1.5, Math.cos(a + 0.25) * -6] }; });
  // S6-S7 slice it open
  dir.add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 72, radius2: 46, height: 72, height2: 38, a0: 0.95, a1: 0.05, lookY: 0 }, push: 0 });
  // S8 four galleries lift
  dir.add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 96, radius2: 72, height: 44, height2: 30, a0: -0.5, a1: -1.45, lookY: 4 }, push: 0 });
  // S9 retaining walls (outside view)
  dir.add({ t0: T0(9), from: { pos: [b3[0] * 92 + 30, 60, b3[1] * 92 + 26], look: [b3[0] * 8, 0, b3[1] * 8] }, to: { pos: [b3[0] * 66 - 6, 40, b3[1] * 66 - 10], look: [b3[0] * 6, 0, b3[1] * 6] }, drift: 0.45 });
  // S10 skim over a roof as the heath grows back
  follow(T0(10), (t, u) => { const s = lerp(44, 15, ease.cruise(u)); return { pos: [b2[0] * s + b2[1] * 3, Y0 + 2.8 + (1 - u) * 1.0, b2[1] * s - b2[0] * 3], look: [b2[0] * (s - 22), Y0 - 1.5, b2[1] * (s - 22)] }; });
  // S11 down the cut into the courtyard as the glass rises
  follow(T0(11), (t, u) => { const s = lerp(34, 13.5, ease.cruise(u)); return { pos: [d0[0] * s, floorAt(s) + 2.3, d0[1] * s], look: [d0[0] * (s - 14) + 0.0, floorAt(s - 14) + 2.6, d0[1] * (s - 14)] }; });
  // S12 x-ray of one gallery: two walls, 36 m reach
  dir.add({ t0: T0(12), from: { pos: [b1[0] * 92 + b1[1] * 40, 52, b1[1] * 92 - b1[0] * 40], look: [b1[0] * 26, 3, b1[1] * 26] }, to: { pos: [b1[0] * 70 + b1[1] * 22, 36, b1[1] * 70 - b1[0] * 22], look: [b1[0] * 24, 4, b1[1] * 24] }, drift: 0.25 });
  // S13-S14 sag and fix (along cut 2, looking at gallery 1's flank)
  const n2 = nrmA(ANG[2]);
  dir.add({ t0: T0(13), from: { pos: [d2[0] * 44 + n2[0] * 8, 18, d2[1] * 44 + n2[1] * 8], look: [b1[0] * 13, 5, b1[1] * 13] }, to: { pos: [d2[0] * 30 + n2[0] * 6, 13, d2[1] * 30 + n2[1] * 6], look: [b1[0] * 13, 5, b1[1] * 13] }, drift: 0.2 });
  // S15 Gus gag: from the courtyard looking up at the rim
  follow(T0(15), (t, u) => { const a = gAng + Math.PI + lerp(-0.75, 0.6, ease.cruise(u)), r = lerp(6.8, 5.5, u); return { pos: [Math.cos(a) * r, 1.9 + u * 0.8, Math.sin(a) * r], look: [b0[0] * 8, 4.6, b0[1] * 8] }; });
  // S16 from a distance: just slits in the sand
  follow(T0(16), (t, u) => { const k = ease.cruise(u); const x = lerp(122, 70, k), z = lerp(58, 22, k); let g = 0; for (let q = 0; q <= 5; q++) g = Math.max(g, H(lerp(122, 70, Math.min(1, k + q * 0.03)), lerp(58, 22, Math.min(1, k + q * 0.03)))); return { pos: [x, Math.max(g + 4, 14), z], look: [0, 3, 0] }; });
  // S17 golden reveal orbit
  dir.add({ t0: T0(17), orbit: { center: [-20, 0, -2], radius: 112, radius2: 84, height: 50, height2: 34, a0: 0.75, a1: 0.15, lookY: 4 }, push: 0 });
  // S18 Gus close: dolly along the ray toward him
  follow(T0(18), (t, u) => { const p = finalPose(ease.linear(u)); return { pos: p.pos.toArray(), look: p.look.toArray() }; });

  // punches on punchlines and numbers (none in the final shot)
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), at(/^six/i, T0(11)), at(/^36/, T0(12)), at(/^1$|^1,100|^1100|^eleven/i, T0(13)), T0(14), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.95, type: 'thud' }, { t: T0(6) + 0.3, type: 'ding' }, { t: T0(9) + 2.8, type: 'thud' }, { t: T0(14) + 1.0, type: 'ding' });
  [T0(2) + 0.8, T0(3) + 0.3, T0(8) + 0.4, T0(9) + 0.6, T0(11) + 1.8, T0(12) + 1.4, T0(13) + 1.0, T0(15) + D(15) * 0.55 + 0.2, T0(17) + 0.5, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`tirpitz: sectors ${sec.map(s => s.P3.map(v => v.toFixed(1)).join(',')).join(' | ')}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

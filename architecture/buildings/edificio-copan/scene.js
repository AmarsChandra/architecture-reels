// Edificio Copan, Sao Paulo — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: the slab follows a wavy S centre line C(s), s in [0,1], running along x. Local frame per segment: x = along
// the curve, z = normal ("front" = +normal side, toward the curved avenue). Curved streets run parallel to the slab;
// a filler downtown surrounds the block. The busy downtown street of the hook is far away at OC.
import { instBoxes, instGeo, withFollow, placeHud, local, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xc8553d, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];

  // ---------------- the curve ----------------
  const L = 200, A = 22;
  const NF = 32, FH = 3.4, PH = 6, D = 16, TOP = PH + NF * FH;
  const cx = s => lerp(-L / 2, L / 2, s), cz = s => A * Math.sin(Math.PI * (2 * s - 1));
  const tan = s => { const dx = L, dz = A * Math.PI * 2 * Math.cos(Math.PI * (2 * s - 1)); const l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
  const P = (s, off = 0, y = 0) => { const [tx, tz] = tan(s); return [cx(s) - tz * off, y, cz(s) + tx * off]; };   // normal = (-tz, tx)
  const ang = s => { const [tx, tz] = tan(s); return Math.atan2(-tz, tx); };
  // arc length table
  const NSEG = 64, arc = [0];
  for (let i = 1; i <= 400; i++) { const a = P((i - 1) / 400), b = P(i / 400); arc.push(arc[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2])); }
  const ARC = arc[400];
  const sAtArc = d => { let i = 1; while (i < 400 && arc[i] < d) i++; return (i - 1 + (d - arc[i - 1]) / (arc[i] - arc[i - 1])) / 400; };

  // ---------------- materials ----------------
  const paveM = kit.mat(0xd9d2c4, { unique: true }), lotM = kit.mat(0xe6dfcf, { unique: true }), roadM = kit.mat(0x7f7d78, { unique: true });
  const walkM = kit.mat(0xcfc8b8, { unique: true }), concM = kit.mat(0xf1eee7, { unique: true }), finM = kit.mat(0xf6f4ef, { unique: true });
  const lineM = kit.mat(0xe9e6df, { unique: true }), roofM = kit.mat(0xb9b4aa, { unique: true }), ceilM = kit.mat(0x8f8a82, { unique: true });
  const litM = kit.mat(0xffd98a, { unique: true, emissive: 0xffc060, emissiveIntensity: 0.9 });
  const glassBase = new THREE.Color(0x4d6378), hotC = new THREE.Color(0xff7a3a);
  const BLOCKC = [0x6fb7ff, 0xffb347, 0x7ad37a, 0xff7aa8, 0xc59bff, 0x5fd6d0].map(c => new THREE.Color(c));
  const redM = new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0, depthWrite: false });
  const crownM = kit.mat(0x5f9a4a), trunkM = kit.mat(0x8a6a4a);

  // ---------------- ground, lot, curved streets ----------------
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), paveM); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); }
  // ribbon along the curve between two offsets
  const ribbon = (o0, o1, s0, s1, y, material, n = 120) => {
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), a = P(s, o0, y), b = P(s, o1, y); pos.push(...a, ...b); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; scene.add(m);
    // make sure normals point up
    const nr = g.attributes.normal; if (nr.getY(0) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
    return m;
  };
  const LOTS0 = -0.06, LOTS1 = 1.06;
  ribbon(-19, 19, LOTS0, LOTS1, 0.03, lotM);
  ribbon(19, 23, -0.4, 1.4, 0.05, walkM); ribbon(-23, -19, -0.4, 1.4, 0.05, walkM);
  ribbon(23, 35, -0.4, 1.4, 0.04, roadM); ribbon(-35, -23, -0.4, 1.4, 0.04, roadM);
  ribbon(35, 39, -0.4, 1.4, 0.05, walkM); ribbon(-39, -35, -0.4, 1.4, 0.05, walkM);
  // dashed centre lines
  { const L2 = []; for (let i = 0; i < 160; i++) { const s = -0.4 + i * 1.8 / 160; for (const o of [29, -29]) { const p = P(s, o, 0.06); L2.push({ p, s: [3, 0.04, 0.25], r: ang(s) }); } } instBoxes(scene, kit.mat(0xf6f2e8), L2, false); }
  // cross streets at the lot ends
  for (const s of [LOTS0 - 0.08, LOTS1 + 0.08]) { const p = P(s); const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 200), roadM); m.rotation.x = -Math.PI / 2; m.rotation.z = ang(s); m.position.set(p[0], 0.045, p[2]); scene.add(m); }
  // red "wasted corner" patches: the parts of the lot far from a straight slab (|z| big)
  const wasted = [];
  for (const [s0, s1] of [[0.08, 0.42], [0.58, 0.92]]) wasted.push(ribbon(-19, 19, s0, s1, 0.12, redM, 40));

  // street trees on the outer pavements
  { const L2 = []; for (let i = 0; i < 70; i++) { const s = -0.3 + i * 1.6 / 70; L2.push({ p: P(s, 37, 0), s: [1.3, 1.3, 1.3] }); L2.push({ p: P(s + 0.01, -37, 0), s: [1.2, 1.2, 1.2] }); }
    const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0); const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
    instGeo(scene, tr, trunkM, L2); instGeo(scene, cr, crownM, L2); }

  // ---------------- downtown filler ----------------
  const distCurve = (x, z) => { const s = clamp((x + L / 2) / L, -0.6, 1.6); return Math.abs(z - cz(s)); };
  { const r = rng(5), cols = [0xc3c9d0, 0xb4bcc6, 0xd8cdb8, 0xc9b8a6, 0xa9b3bd], M = cols.map(c => kit.mat(c)), lists = cols.map(() => []), roofs = [], wins = [];
    const cell = 26;
    for (let x = -520; x < 520; x += cell) for (let z = -520; z < 520; z += cell) {
      const xc = x + cell / 2, zc = z + cell / 2;
      if (Math.abs(xc) < 270 && distCurve(xc, zc) < 92) continue;
      if (r() > 0.85) continue;
      const w = cell * (0.6 + r() * 0.25), d = cell * (0.6 + r() * 0.25), rr = Math.hypot(xc, zc), near = rr < 260;
      const h = rr < 200 ? 10 + Math.pow(r(), 1.4) * 20 : (near ? 18 : 12) + Math.pow(r(), 1.6) * (near ? 80 : 70);
      lists[Math.floor(r() * cols.length)].push({ p: [xc, h / 2, zc], s: [w, h, d] });
      roofs.push({ p: [xc, h + 0.6, zc], s: [w * 0.5, 1.2, d * 0.5] });
      if (near) for (let y = 4; y < h - 2; y += 3.4) { wins.push({ p: [xc, y, zc + d / 2 + 0.05], s: [w * 0.86, 1.1, 0.1] }); wins.push({ p: [xc, y, zc - d / 2 - 0.05], s: [w * 0.86, 1.1, 0.1] }); wins.push({ p: [xc + w / 2 + 0.05, y, zc], s: [0.1, 1.1, d * 0.86] }); wins.push({ p: [xc - w / 2 - 0.05, y, zc], s: [0.1, 1.1, d * 0.86] }); }
    }
    lists.forEach((l, k) => instBoxes(scene, M[k], l)); instBoxes(scene, kit.mat(0x8f8a82), roofs, false); instBoxes(scene, kit.mat(0x5a6a7a), wins, false);
  }

  // ---------------- the slab: segments ----------------
  const segs = [];
  const segLen = ARC / NSEG;
  const blockOf = i => Math.min(5, Math.floor(i / (NSEG / 6)));
  const MULL = [4, 4, 3, 2, 1, 1];   // mullions per segment: dense in the studio blocks, sparse in the big-flat blocks
  for (let i = 0; i < NSEG; i++) {
    const s = sAtArc((i + 0.5) * segLen);
    const g = new THREE.Group(); scene.add(g);
    const glass = kit.mat(0x4d6378, { unique: true, roughness: 0.4, metalness: 0.2, emissive: 0x000000 });
    const ch = segLen + 0.5;
    kit.box(g, [ch, NF * FH, D - 1.6], 0, [0, PH, 0], { material: glass });
    kit.box(g, [ch + 0.05, 1.2, D + 1.2], 0, [0, TOP, 0], { material: roofM });
    kit.box(g, [ch + 0.05, 0.5, D + 3], 0, [0, PH - 0.5, 0], { material: concM });
    // floor edge lines (always)
    const ln = []; for (let f = 1; f <= NF; f++) for (const zs of [1, -1]) ln.push({ p: [0, PH + f * FH - 0.35, zs * (D / 2 - 0.6)], s: [ch, 0.35, 0.5] });
    instBoxes(g, lineM, ln, false);
    // brise-soleil fins: ordered by floor so .count grows bottom-up
    const fn = []; for (let f = 0; f < NF; f++) for (const zs of [1, -1]) fn.push({ p: [0, PH + (f + 1) * FH - 0.45, zs * (D / 2 + 0.7)], s: [ch, 0.6, 2.6] });
    const fins = instBoxes(g, finM, fn, false);
    // mullions
    const mullM = kit.mat(0x7c8a99, { unique: true });
    const ml = [], nm = MULL[blockOf(i)]; for (let k = 0; k < nm; k++) { const x = -ch / 2 + (k + 0.5) * ch / nm; for (const zs of [1, -1]) ml.push({ p: [x, PH + NF * FH / 2, zs * (D / 2 - 0.75)], s: [0.16, NF * FH, 0.12] }); }
    instBoxes(g, mullM, ml, false);
    // lit windows (random), shown from S10 on
    const r = rng(100 + i), lw = []; for (let k = 0; k < 26; k++) { const f = Math.floor(r() * NF), x = (r() - 0.5) * (ch - 1.4); lw.push({ p: [x, PH + f * FH + 1.5, (r() > 0.4 ? 1 : -1) * (D / 2 - 0.72)], s: [ch / nm * 0.7, 1.7, 0.12] }); }
    const lit = instBoxes(g, litM, lw, false); lit.count = 0;
    // arcade: pilotis on both faces + shop rows either side of a central passage
    const col = []; for (const zs of [1, -1]) col.push({ p: [0, PH / 2 - 0.25, zs * (D / 2 + 0.6)], s: [0.9, PH - 0.5, 0.9] });
    instBoxes(g, concM, col);
    const shopC = [0xff7a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xd9668a, 0x9b7fd1][i % 6];
    for (const zs of [1, -1]) {
      kit.box(g, [ch - 1.2, 3.4, 4.5], 0, [0, 0, zs * 4.6], { material: concM });
      kit.box(g, [ch - 2.2, 2.4, 0.12], 0, [0, 0.3, zs * 2.3], { material: kit.mat(0xfff0c8, { emissive: 0xffd890, emissiveIntensity: 0.5 }) });
      const aw = kit.box(g, [ch - 2.0, 0.25, 1.4], 0, [0, 3.0, zs * 1.7], { material: kit.mat(shopC) }); aw.rotation.x = zs * 0.25;
    }
    kit.box(g, [ch, 0.2, D - 1.6], 0, [0, PH - 0.7, 0], { material: ceilM });
    const lamp = kit.box(g, [1.2, 0.1, 1.2], 0, [0, PH - 0.85, 0], { material: kit.mat(0xfff6dd, { emissive: 0xfff0c0, emissiveIntensity: 1 }) });
    segs.push({ g, i, s, glass, fins, lit, mullM, blk: blockOf(i), arcPos: (i + 0.5) * segLen });
  }
  const placeSegs = bend => segs.forEach(o => {
    const sx = (o.arcPos - ARC / 2), cp = P(o.s), a = ang(o.s);
    o.g.position.set(lerp(sx, cp[0], bend), 0, lerp(0, cp[2], bend)); o.g.rotation.y = lerp(0, a, bend);
  });

  // ---------------- residents on the fins (S11) ----------------
  const residents = [];
  { const r = rng(61); for (let k = 0; k < 40; k++) { const sg = segs[8 + Math.floor(r() * 48)], f = 2 + Math.floor(r() * 26); const p = local(kit, sg.g, [(r() - 0.5) * 2, PH + (f + 1) * FH - 0.25, D / 2 + 0.6], CLOTH[k % CLOTH.length], 1.1); p.visible = false; residents.push({ p, f, k }); } }

  // ---------------- sun (S5) ----------------
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false })); scene.add(sunDisc);
  const rays = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 10, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd060, fog: false })); scene.add(m); rays.push(m); }
  const heat = []; for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.3, 6, 16), new THREE.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(m); heat.push({ m, s: 0.06 + k * 0.007, y: 10 + (k * 37) % 90, ph: k * 0.7 }); }

  // ---------------- construction (S14) ----------------
  const site = new THREE.Group(); scene.add(site);
  const crane1 = kit.crane(site, [P(0.3, -30)[0], P(0.3, -30)[2]], 140, 60);
  const crane2 = kit.crane(site, [P(0.78, -30)[0], P(0.78, -30)[2]], 140, 60);
  const load = kit.box(site, [5, 1.5, 2.5], 0xd8cfc0, [0, 0, 0]);

  // ---------------- people, cars ----------------
  const walkers = [];
  { const r = rng(17);
    for (let i = 0; i < 60; i++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[i % CLOTH.length]), s0: r() * 1.4 - 0.2, off: (r() > 0.5 ? 1 : -1) * (20 + r() * 2.5), v: (r() > 0.5 ? 1 : -1) * (0.004 + r() * 0.003), ph: r() * 10 });
    for (let i = 0; i < 34; i++) walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(i + 3) % CLOTH.length]), s0: r(), off: (r() > 0.5 ? 1 : -1) * (1.3 + r() * 0.6), v: (r() > 0.5 ? 1 : -1) * (0.003 + r() * 0.002), ph: r() * 10, arcade: true });
  }
  const goers = [];   // S8: people walking in toward the base
  { const r = rng(23); for (let i = 0; i < 46; i++) goers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(i * 3) % CLOTH.length]), s: 0.5 + (r() - 0.5) * 0.22, o0: 22 + r() * 18, ph: r() * 10, d: r() * 1.2 }); }
  goers.forEach(o => o.p.visible = false);
  const cars = [];
  for (let k = 0; k < 22; k++) { const lane = k % 2 ? 26 : 32, dirn = k % 2 ? 1 : -1; const front = k % 4 < 2; const c = kit.car(scene, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][k % 6], 0); cars.push({ c, u0: k / 22 * 1.8 - 0.4, off: front ? lane : -lane, dirn: front ? dirn : -dirn }); }
  const buses = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [12, 3, 2.6], 0, [0, 0.4, 0], { material: kit.mat([0x3a8ad6, 0xe8762e, 0x3a9a6a][k]) }); kit.box(g, [11.4, 1.1, 2.65], 0x2d3a46, [0, 1.9, 0]); buses.push({ g, u0: k * 0.6 - 0.3, off: k % 2 ? 32 : -26, dirn: k % 2 ? -1 : 1 }); }

  // ---------------- hook street (S0) ----------------
  const OC = V3(3000, 0, 0);
  const hook = new THREE.Group(); hook.position.copy(OC); scene.add(hook);
  const hookMove = [];
  { const r = rng(41), W = [], AW = [], cols = [0xc3c9d0, 0xd8cdb8, 0xb4bcc6, 0xc9b8a6, 0xe6dfcf], facM = cols.map(c => kit.mat(c));
    for (const sz of [-1, 1]) for (let x = -360; x < 360; x += 16) {
      const h = 30 + Math.floor(r() * 12) * 6, ci = Math.floor(r() * cols.length);
      kit.box(hook, [16.1, h, 18], 0, [x + 8, 0, sz * 22], { material: facM[ci] });
      for (let y = 4.5; y < h - 2; y += 3.4) W.push({ p: [x + 8, y, sz * (13 - 0.05)], s: [14, 1.3, 0.12] });
      for (let y = 6; y < h - 2; y += 6.8) AW.push({ p: [x + 8, y, sz * 12.6], s: [15, 0.3, 0.9] });
      kit.box(hook, [14, 3.2, 0.4], 0, [x + 8, 0, sz * 12.9], { material: kit.mat([0xff7a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][Math.floor(r() * 4)]) });
    }
    instBoxes(hook, kit.mat(0x4a5a6a), W, false); instBoxes(hook, kit.mat(0xf1eee7), AW, false);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(800, 18), roadM); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; hook.add(m); }
    for (const sz of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(800, 4), walkM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.06, sz * 11); hook.add(m); }
    const T = []; for (let x = -360; x < 360; x += 11) for (const sz of [-1, 1]) T.push({ p: [x, 0, sz * 10], s: [1.2, 1.4, 1.2] });
    const tr = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6); tr.translate(0, 0.8, 0); const cr = new THREE.IcosahedronGeometry(1.3, 0); cr.translate(0, 2.4, 0);
    instGeo(hook, tr, trunkM, T); instGeo(hook, cr, crownM, T);
    for (let i = 0; i < 130; i++) { const sz = r() > 0.5 ? 1 : -1; hookMove.push({ o: local(kit, hook, [0, 0, 0], CLOTH[i % CLOTH.length]), x0: (r() - 0.5) * 700, z: sz * (10.2 + r() * 2), v: (r() > 0.5 ? 1 : -1) * (1 + r()), ph: r() * 10, kind: 'p' }); }
    for (let k = 0; k < 16; k++) { const dirn = k % 2 ? 1 : -1; hookMove.push({ o: kit.car(hook, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff][k % 5], dirn > 0 ? 0 : Math.PI), x0: -350 + k * 45, z: dirn * 2.4 + (k % 4 < 2 ? 0 : dirn * 3.4), v: dirn * 12, kind: 'c' }); }
    for (let k = 0; k < 4; k++) { const g = new THREE.Group(); hook.add(g); kit.box(g, [12, 3, 2.6], 0, [0, 0.4, 0], { material: kit.mat([0x3a8ad6, 0xe8762e][k % 2]) }); kit.box(g, [11.4, 1.1, 2.65], 0x2d3a46, [0, 1.9, 0]); hookMove.push({ o: g, x0: -300 + k * 170, z: k % 2 ? 5.5 : -5.5, v: k % 2 ? 9 : -9, kind: 'c' }); }
  }

  // ---------------- Gus, boomerang, sock ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GS13 = 1.3, GSF = 1.35;
  const GUSG = V3(...P(0.6, 21, 0.05));          // gag spot: front pavement
  const GUSF = V3(...P(0.42, 20.6, 0.05));       // final spot: front pavement
  const boom = new THREE.Group(); scene.add(boom); boom.visible = false;
  { const bm = kit.mat(0xd08a3a); const a = kit.box(boom, [1.4, 0.12, 0.35], 0, [0.55, 0, 0.3], { material: bm, center: true }); a.rotation.y = 0.5; const b = kit.box(boom, [1.4, 0.12, 0.35], 0, [0.55, 0, -0.3], { material: bm, center: true }); b.rotation.y = -0.5; }
  const sock = new THREE.Group(); boom.add(sock); sock.visible = false;
  { const c1 = kit.box(sock, [0.32, 0.9, 0.22], 0, [0.9, -0.55, 0], { material: kit.mat(0xffffff), center: true }); kit.box(sock, [0.34, 0.18, 0.24], 0, [0.9, -0.3, 0], { material: kit.mat(0xc8553d), center: true }); kit.box(sock, [0.34, 0.18, 0.24], 0, [0.9, -0.62, 0], { material: kit.mat(0x2f6fb3), center: true }); kit.box(sock, [0.55, 0.3, 0.24], 0, [1.0, -1.05, 0], { material: kit.mat(0xffffff), center: true }); }
  const [gtx, gtz] = tan(0.6), gnx = -gtz, gnz = gtx;     // gag spot tangent + normal

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.02, Y2 = 0.72;
  const YEL = '#ffd34a', ORG = '#ff7a5c', BLU = '#8fd0ff';
  const wn = {
    thou: wAt(/^thousand/i, 0), sp: wAt(/^(s[aã]o|paulo)/i, 0), plain: wAt(/^plain/i, 1), slab1: wAt(/^slab/i, 1),
    curves: wAt(/^curves/i, 2), corners: wAt(/^corners/i, 2), bend: wAt(/^bend/i, 3), wavy: wAt(/^wavy/i, 3),
    hund: wAt(/^(hundred|100)/i, 4), thirty: wAt(/^(thirty|30)/i, 4), sun5: wAt(/^sun/i, 5), oven: wAt(/^oven/i, 5),
    breakers: wAt(/^(sun|breakers|sunbreakers)/i, 6), floor6: wAt(/^floor/i, 6), shade: wAt(/^shade/i, 6),
    stripes: wAt(/^stripes/i, 7), track: wAt(/^track/i, 7), rich: wAt(/^rich/i, 8), roof: wAt(/^roof/i, 8),
    six: wAt(/^(six|6)/i, 9), tiny: wAt(/^tiny/i, 9), big9: wAt(/^big/i, 9), k1160: wAt(/^(1|one|thousand|1,160)/i, 10), flats10: wAt(/^flats/i, 10),
    five: wAt(/^(5|five|more)/i, 11), post: wAt(/^postcode/i, 11), arcade: wAt(/^arcade/i, 12), base: wAt(/^base/i, 12),
    throws: wAt(/^throws/i, 13), sock: wAt(/^sock/i, 13), curve13: wAt(/^curve/i, 13),
    y52: wAt(/^(1952|nineteen)/i, 14), y66: wAt(/^(1966|sixty)/i, 14), nie: wAt(/^niemeyer/i, 15), symbol: wAt(/^symbol/i, 15),
  };
  const y66b = (() => { const ws = words.filter(w => /^(1966|nineteen|sixty)/i.test(w.w) && w.s >= T0(14) && w.s < T1(14)); return ws.length ? ws[ws.length - 1].s : T0(14) + 3.6; })();
  H(lbl('SÃO PAULO'), 0.12, T0(1), 0, Y1, 0.085);
  H(lbl('THOUSANDS', { color: YEL }), wn.thou ?? 1.2, T0(1), 0, Y2, 0.1);
  H(lbl('PLAIN SLAB'), wn.plain ?? T0(1) + 1.6, T0(2), 0, Y1, 0.09);
  H(lbl('WASTED CORNERS', { color: ORG }), wn.corners ?? T0(2) + 3, T0(3), 0, Y1, 0.075);
  H(lbl('WAVY S', { color: YEL }), wn.wavy ?? T0(3) + 3, T0(4), 0, Y1, 0.12);
  H(lbl('100+ m', { color: YEL }), wn.hund ?? T0(4) + 1.2, T0(5), 0, Y1, 0.11);
  H(lbl('30+ FLOORS'), wn.thirty ?? T0(4) + 2.4, T0(5), 0, Y2, 0.09);
  H(lbl('HOT SUN', { color: ORG }), wn.sun5 ?? T0(5) + 1.2, T0(6), 0, Y1, 0.11);
  H(lbl('SUN BREAKERS', { color: YEL }), wn.breakers ?? T0(6) + 1.2, T0(7), 0, Y1, 0.08);
  H(lbl('EVERY FLOOR'), wn.floor6 ?? T0(6) + 3, T0(7), 0, Y2, 0.08);
  H(lbl('STRIPES', { color: YEL }), wn.stripes ?? T0(7) + 2.2, T0(8), 0, Y1, 0.11);
  H(lbl('RICH + POOR'), wn.rich ?? T0(8) + 2, T0(9), 0, Y1, 0.085);
  H(lbl('ONE ROOF', { color: YEL }), wn.roof ?? T0(8) + 3, T0(9), 0, Y2, 0.1);
  H(lbl('6 BLOCKS', { color: YEL }), wn.six ?? T0(9) + 1.4, T0(10), 0, Y1, 0.1);
  H(lbl('TINY TO BIG', { color: BLU }), wn.tiny ?? T0(9) + 2.4, T0(10), 0, Y2, 0.085);
  H(lbl('1,160 FLATS', { color: YEL }), wn.k1160 ?? T0(10) + 1.5, T0(11), 0, Y1, 0.095);
  H(lbl('5,000+ PEOPLE'), wn.five ?? T0(11) + 0.8, T0(12), 0, Y1, 0.08);
  H(lbl('OWN POSTCODE', { color: YEL }), wn.post ?? T0(11) + 3, T0(12), 0, Y2, 0.08);
  H(lbl('ARCADE', { color: YEL }), wn.arcade ?? T0(12) + 2.6, T0(13), 0, Y1, 0.11);
  H(lbl('SOCK?', { color: ORG }), wn.sock ?? T1(13) - 0.8, T1(13), 0, Y1, 0.12);
  H(lbl('1952'), wn.y52 ?? T0(14) + 2, T0(15), 0, Y1, 0.11);
  H(lbl('1966', { color: YEL }), y66b, T0(15), 0, Y2, 0.11);
  H(lbl('CITY ICON', { color: YEL }), wn.symbol ?? T0(15) + 3.8, T0(16), 0, Y1, 0.1);
  H(lbl('EDIFÍCIO COPAN'), T0(16) + 0.3, END + 1, 0, 1.24, 0.075);
  H(lbl('São Paulo · 1966', { color: '#ffe9c2' }), T0(16) + 0.8, T0(17), 0, 0.98, 0.06);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.5, END + 1, 0.36, -0.3, 0.1);

  // ---------------- timeline ----------------
  const tBend0 = (wn.bend ?? T0(3) + 1.3) - 0.2;
  const tThrow = (wn.throws ?? T0(13) + 0.4) + 0.3, tBack = (wn.sock ?? T1(13) - 0.8) - 0.15;
  const tmp = new THREE.Color();
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    camera.near = 0.3;
    // bend: straight until S3, then into the S
    const bend = t < T0(3) ? 0 : prog(t, tBend0, 2.2, ease.inOut);
    placeSegs(bend);
    wasted.forEach(m => { m.material.opacity = t >= T0(2) && t < T0(3) + 0.3 ? 0.45 * prog(t, (wn.curves ?? T0(2) + 1) - 0.1, 0.4) * (0.7 + 0.3 * Math.sin(t * 9)) * (1 - prog(t, T0(3) + 0.1, 0.25)) : 0; m.visible = m.material.opacity > 0.01; });
    // slab pops up in S1; build height in S14
    let hk = 1;
    if (t < T0(1)) hk = 1; else if (t < T0(2)) hk = prog(t, T0(1) + 0.2, 1.0, ease.back);
    if (t >= T0(14) && t < T0(15)) { const a = wn.y52 ?? T0(14) + 2, b = y66b; hk = t < a ? lerp(0.08, 0.4, prog(t, T0(14) + 0.1, a - T0(14) - 0.2)) : t < b - 1.0 ? 0.4 + 0.04 * prog(t, a, b - a - 1) : lerp(0.44, 1, prog(t, b - 1.0, 1.2)); }
    const finK = t < T0(6) ? 0 : t >= T0(7) ? 1 : prog(t, T0(6) + 0.3, (T1(6) - T0(6)) - 0.8, ease.linear);
    const hot = t >= T0(5) && t < T0(7) ? prog(t, T0(5) + 0.3, 1.0) * (1 - prog(t, T0(6) + 0.5, 2.5)) : 0;
    const blkK = t >= T0(9) && t < T0(10) + 0.4 ? 1 : 0;
    segs.forEach(o => {
      o.g.scale.y = Math.max(0.02, hk);
      o.g.visible = t >= T0(1) - 0.01 || t < 0; if (t < T0(1)) o.g.visible = false;
      const nFl = t < T0(6) ? 0 : t >= T0(7) ? NF : Math.floor(finK * NF);
      o.fins.count = (t >= T0(14) && t < T0(15)) ? Math.floor(NF * Math.min(1, hk)) * 2 : nFl * 2;
      if (t >= T0(14) && t < T0(15)) o.fins.count = NF * 2;
      // glass colour: hot in S5, block colours in S9
      tmp.copy(glassBase);
      if (hot > 0) tmp.lerp(hotC, hot * 0.85);
      const bk = blkK ? prog(t, (wn.six ?? T0(9) + 1.2) - 0.4 + o.blk * 0.22, 0.35) * (1 - prog(t, T0(10) + 0.1, 0.3)) : 0;
      if (bk > 0) tmp.lerp(BLOCKC[o.blk], bk * 0.8);
      o.glass.color.copy(tmp); o.glass.emissive.copy(hot > 0 ? hotC : BLOCKC[o.blk]); o.glass.emissiveIntensity = hot > 0 ? 0.35 * hot : 0.25 * bk;
      o.mullM.color.setHex(bk > 0.5 ? 0xffffff : 0x7c8a99);
      // lit windows: wave across the S in S10, stay on afterwards
      const lk = t < T0(10) ? 0 : prog(t, T0(10) + 0.2 + o.i * 0.03, 0.5);
      o.lit.count = Math.floor(26 * lk);
    });
    residents.forEach(o => { const k = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.2 + o.k * 0.04, 0.4, ease.back) : 0; o.p.visible = k > 0.01; o.p.scale.setScalar(1.1 * Math.max(0.01, k)); o.p.rotation.y = 0.4 * Math.sin(t * 3 + o.k); });
    // sun + heat (S5)
    sunDisc.visible = t >= T0(5) && t < T0(6) + 1.5;
    { const c = P(0.32, 70, 0); sunDisc.position.set(c[0] - 60, 175, c[2] - 160); rays.forEach((m, k) => { const a = k / rays.length * Math.PI * 2 + t * 0.6; m.visible = sunDisc.visible; m.position.set(sunDisc.position.x + Math.cos(a) * 24, sunDisc.position.y + Math.sin(a) * 24, sunDisc.position.z); m.rotation.z = a - Math.PI / 2; }); }
    heat.forEach(o => { const v = t >= T0(5) && t < T0(6) + 1.5 && hot > 0.05; o.m.visible = v; if (!v) return; const yy = o.y + ((t * 6 + o.ph * 10) % 20); const p = P(o.s, D / 2 + 3, yy); o.m.position.set(...p); o.m.rotation.y = ang(o.s); o.m.material.opacity = 0.5 * hot * (1 - ((t * 6 + o.ph * 10) % 20) / 20); o.m.scale.setScalar(1 + 0.3 * Math.sin(t * 5 + o.ph)); });
    // construction site
    site.visible = t >= T0(14) && t < T0(15);
    if (site.visible) { const u = ((t - T0(14)) * 0.5) % 1, p = P(lerp(0.2, 0.45, u), lerp(-22, 0, u), 0); crane1.aim(p[0], 8 + 60 * Math.sin(Math.PI * u) * hk, p[2]); load.position.set(p[0], 6 + 60 * Math.sin(Math.PI * u) * hk, p[2]); const q = P(lerp(0.85, 0.65, u), -10, 0); crane2.aim(q[0], 30 + 40 * hk, q[2]); }
    // walkers
    walkers.forEach(o => { const s = ((o.s0 + t * o.v + 0.2) % 1.4 + 1.4) % 1.4 - 0.2; const ss = o.arcade ? ((s % 1) + 1) % 1 * 0.9 + 0.05 : s; const p = P(ss, o.off, Math.abs(Math.sin(t * 6 + o.ph)) * 0.06); o.p.position.set(...p); o.p.rotation.y = ang(ss) + (o.v > 0 ? Math.PI / 2 : -Math.PI / 2);
      o.p.visible = t >= T0(1) && !(t >= T0(13) && t < T0(14) && Math.hypot(p[0] - GUSG.x, p[2] - GUSG.z) < 5) && !(t >= T0(17) - 0.1 && Math.hypot(p[0] - GUSF.x, p[2] - GUSF.z) < 6); });
    goers.forEach(o => { const v = t >= T0(8) && t < T0(9); o.p.visible = v; if (!v) return; const k = clamp((t - T0(8) + o.d) / 4.5); const p = P(o.s, lerp(o.o0, 9, k), Math.abs(Math.sin(t * 7 + o.ph)) * 0.08); o.p.position.set(...p); o.p.rotation.y = ang(o.s) + Math.PI; });
    // traffic on the curved avenues
    const carStep = (o, speed) => { const u = (((o.u0 + t * speed * o.dirn) + 0.4) % 1.8 + 1.8) % 1.8 - 0.4; const p = P(u, o.off, 0); return { u, p, a: ang(u) + (o.dirn > 0 ? 0 : Math.PI) }; };
    cars.forEach(o => { const r = carStep(o, 0.06); o.c.position.set(...r.p); o.c.rotation.y = r.a; o.c.visible = !(t >= T0(17) - 0.1 && Math.hypot(r.p[0] - GUSF.x, r.p[2] - GUSF.z) < 30) && !(t >= T0(13) && t < T0(14) && Math.hypot(r.p[0] - GUSG.x, r.p[2] - GUSG.z) < 22); });
    buses.forEach(o => { const r = carStep(o, 0.045); o.g.position.set(...r.p); o.g.rotation.y = r.a; o.g.visible = !(t >= T0(17) - 0.1 && Math.hypot(r.p[0] - GUSF.x, r.p[2] - GUSF.z) < 36) && !(t >= T0(13) && t < T0(14) && Math.hypot(r.p[0] - GUSG.x, r.p[2] - GUSG.z) < 26); });
    hook.visible = t < T0(1);
    if (hook.visible) hookMove.forEach(o => { o.o.position.set(((o.x0 + t * o.v + 360) % 720 + 720) % 720 - 360, o.kind === 'p' ? Math.abs(Math.sin(t * 6 + o.ph)) * 0.06 : 0, o.z); if (o.kind === 'p') o.o.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; });

    // Gus: boomerang gag (S13) and the ending (S17)
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.z = 1; });
    const fold = () => wings.forEach(w => { w.rotation.x = w.userData.side * 0.55; w.scale.z = 0.38; });
    boom.visible = false; sock.visible = false;
    if (t >= T0(13) && t < T0(14)) {
      gOn = true; gus.scale.setScalar(GS13);
      gus.position.copy(GUSG);
      // Gus faces along the curve (+tangent), so the boomerang flies off ahead along the facade
      const faceT = Math.atan2(-gtz, gtx);
      gus.rotation.y = faceT + 0.5;
      const wingR = wings.find(w => w.userData.side < 0);
      const hand = () => V3(...P(0.6, 21, 0)).add(V3(gtx * 0.9 * GS13, 1.2 * GS13, gtz * 0.9 * GS13)).add(V3(gnx * 0.6, 0, gnz * 0.6));
      boom.visible = true;
      if (t < tThrow) {
        // wind-up
        const k = clamp((t - T0(13)) / Math.max(0.2, tThrow - T0(13)));
        boom.position.copy(hand()).add(V3(-gtx * 0.8 * k, 0.5 * k, -gtz * 0.8 * k)); boom.rotation.set(0, t * 2, 0);
        if (wingR) wingR.rotation.x = -(0.3 + 1.2 * k);
        head.rotation.z = 0.25 * k;
      } else if (t < tBack) {
        // the flight: out along the curve, up the facade and back on a loop
        const u = clamp((t - tThrow) / (tBack - tThrow)), w = Math.sin(Math.PI * u);
        const s = 0.6 + 0.3 * Math.sin(Math.PI * u) * (u < 0.5 ? 1 : 1);
        const off = lerp(21, 12, w) + (u > 0.5 ? 6 * w : 0), y = 1.6 + 26 * Math.pow(w, 0.8);
        const p = P(lerp(0.6, s, 1), off, y);
        boom.position.set(...p); boom.rotation.set(0.3 * Math.sin(t * 3), t * 22, 0.2);
        sock.visible = u > 0.5;
        if (wingR) wingR.rotation.x = -0.4;
        head.rotation.z = 0.35 * w;
        head.rotation.y = (u < 0.5 ? -0.5 : 0.5) * w;
        gus.position.y += Math.abs(Math.sin(t * 8)) * 0.08;
      } else {
        // caught: boomerang held up, sock dangling; Gus stares at it
        const k = clamp((t - tBack) / 0.3);
        boom.position.copy(hand()).add(V3(0, 0.6 + 0.2 * (1 - k), 0)); boom.rotation.set(0, Math.max(0, 1 - k) * t * 10 + 0.3, 0);
        sock.visible = true; sock.rotation.z = 0.25 * Math.sin(t * 5);
        if (wingR) wingR.rotation.x = -1.3;
        head.rotation.z = 0.3; head.rotation.y = 0.35 * Math.sin(t * 4);
      }
    } else if (t >= T0(17) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(17), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(1.5 * (1 - land), 3 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 0.55;
      head.rotation.y = -0.3 + 0.2 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.04 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const [ftx, ftz] = tan(0.42), fnx = -ftz, fnz = ftx;
  const finalA = t => lerp(0.35, 0.1, clamp((t - T0(17)) / (END - T0(17))));
  // camera direction (in the local tangent/normal frame) at the final shot; Gus turns toward it
  const camDirF = t => { const a = finalA(t); return [fnx * Math.cos(a) + ftx * Math.sin(a), fnz * Math.cos(a) + ftz * Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.18 }));
  dir.post.push((t, cam) => { cam.rotateY(0.004 * Math.sin(t * 4.7) + 0.0025 * Math.sin(t * 11.3)); cam.rotateX(0.0035 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir.post.push((t, cam) => { cars.forEach(o => { if (o.c.visible && o.c.position.distanceTo(cam.position) < 14) o.c.visible = false; }); buses.forEach(o => { if (o.g.visible && o.g.position.distanceTo(cam.position) < 18) o.g.visible = false; }); });
  const ox = OC.x;
  const look = (s, off, y) => P(s, off, y);
  dir
    // S0 hook: fast low flight down a busy downtown street
    .follow(0, (t, u) => { const x = lerp(270, -90, u); return { pos: [ox + x, 2.8 + 2.5 * u, 8.0 + 1.2 * Math.sin(u * 7)], look: [ox + x - 20, 8 + 2 * u, 1.5 + 2 * Math.sin(u * 5)] }; }, { fov: 62 })
    // S1+S2 the plain slab pops up: start low beside it, then rise high to see the curved lot and the wasted corners
    .follow(T0(1), (t, u) => { const c = (T0(2) - T0(1)) / (T1(2) - T0(1));
      if (u < c) { const v = u / c; return { pos: [lerp(-150, -60, v), lerp(6, 40, v), lerp(70, 95, v)], look: [lerp(-60, 0, v), lerp(20, 40, v), 0] }; }
      const v = ease.inOut((u - c) / (1 - c)); return { pos: [lerp(-60, 10, v), lerp(40, 230, v), lerp(95, 150, v)], look: [lerp(0, 0, v), lerp(40, 0, v), lerp(0, 5, v)] }; }, { fov: 56 })
    // S3 the slab bends into the S: high orbit
    .follow(T0(3), (t, u) => { const a = lerp(0.2, 0.9, u), r = lerp(230, 190, u); return { pos: [Math.sin(a) * r, lerp(170, 120, u), Math.cos(a) * r], look: [0, 30, 0] }; }, { fov: 54 })
    // S4 climb the bulging facade, floors ticking past
    .follow(T0(4), (t, u) => { const y = lerp(8, 125, ease.inOut(u)); return { pos: P(0.7, 46, y), look: P(0.76, 0, y + 6) }; }, { fov: 54 })
    // S5 hot sun: low, looking up at the glowing glass with the sun in the sky
    .follow(T0(5), (t, u) => ({ pos: P(lerp(0.12, 0.36, u), 34, lerp(8, 40, u)), look: P(lerp(0.2, 0.44, u), 0, lerp(40, 70, u)) }), { fov: 60 })
    // S6 fins grow floor by floor: rise alongside the facade
    .follow(T0(6), (t, u) => { const y = lerp(10, 110, ease.inOut(u)); return { pos: P(lerp(0.42, 0.5, u), 34, y + 6), look: P(lerp(0.5, 0.56, u), 0, y) }; }, { fov: 56 })
    // S7 fast close track along the stripes
    .follow(T0(7), (t, u) => { const s = lerp(0.08, 0.5, u); return { pos: P(s, 15, lerp(46, 60, u)), look: P(s + 0.08, 4, lerp(52, 58, u)) }; }, { fov: 56 })
    // S8 crowd walking in toward the base
    .follow(T0(8), (t, u) => ({ pos: P(lerp(0.44, 0.47, u), 31, lerp(2.6, 4.2, u)), look: P(0.52, 4, 9) }), { fov: 56 })
    // S9 six blocks light up: wide sweep in front
    .follow(T0(9), (t, u) => ({ pos: P(lerp(0.05, 0.7, u), lerp(170, 150, u), lerp(40, 60, u)), look: P(lerp(0.4, 0.55, u), 0, 50) }), { fov: 54 })
    // S10+S11 windows light up in a wave, residents step out
    .follow(T0(10), (t, u) => ({ pos: P(lerp(0.15, 0.42, u), lerp(70, 48, u), lerp(34, 50, u)), look: P(lerp(0.28, 0.52, u), 0, lerp(46, 56, u)) }), { fov: 52 })
    // S12 glide through the arcade
    .follow(T0(12), (t, u) => { const s = lerp(0.24, 0.42, u); return { pos: P(s, 0.4, 1.9), look: P(s + 0.05, -0.3, 1.8) }; }, { fov: 62 })
    // S13 Gus and the boomerang: low beside Gus, panning to follow the boomerang
    .follow(T0(13), (t, u) => {
      const base = V3(...P(0.577, 28.5, 2.4));
      let tgt = V3(GUSG.x, 1.6, GUSG.z);
      if (t >= tThrow && t < tBack + 0.5) { boom.updateMatrixWorld(); const b = boom.position.clone(); const k = t < tBack ? Math.sin(Math.PI * clamp((t - tThrow) / (tBack - tThrow))) : 0; tgt.lerp(b, 0.5 * k); }
      return { pos: [base.x, base.y + 2 * u, base.z], look: [tgt.x, tgt.y, tgt.z] };
    }, { fov: 56 })
    // S14 construction in stops and starts: orbit with the cranes
    .follow(T0(14), (t, u) => { const a = lerp(-0.9, -0.3, u), r = 210; return { pos: [Math.sin(a) * r, lerp(70, 95, u), -Math.cos(a) * r * 0.9 + 30], look: [0, 50, 0] }; }, { fov: 54 })
    // S15 grand finale: wide flight round the S among the downtown towers
    .follow(T0(15), (t, u) => { const a = lerp(2.1, 0.5, u), r = lerp(240, 200, u); return { pos: [Math.sin(a) * r, lerp(110, 140, u), Math.cos(a) * r], look: [0, 45, 0] }; }, { fov: 54 })
    // S16 golden hour hero: rise up the wavy facade
    .follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: P(lerp(0.5, 0.56, u), lerp(60, 130, k), lerp(8, 120, k)), look: P(0.5, 0, lerp(30, 70, k)) }; }, { fov: 56 })
    // S17 Gus on the arcade pavement, camera gliding toward him
    .follow(T0(17), (t, u) => {
      const d = lerp(11.6, 11.0, clamp((t - T0(17)) / (END - T0(17)))), cy = GUSF.y + 0.75 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.175 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.175 * d, GUSF.z] };
    }, { fov: 34 });
  dir.shots.forEach(s => { if (s.fn && s.fov == null) s.fov = 50; });

  dir.punch([wn.thou, wn.plain, wn.corners, wn.wavy, wn.hund, wn.thirty, wn.oven, wn.breakers, wn.stripes, wn.roof, wn.six, wn.k1160, wn.five, wn.post, wn.arcade, wn.sock, wn.y52, y66b, wn.symbol, T0(16) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.4, type: 'thud' }, { t: tBend0 + 2.0, type: 'thud' }, { t: T0(6) + 0.6, type: 'ding' }, { t: T0(10) + 0.4, type: 'ding' }, { t: tThrow, type: 'whoosh' }, { t: tBack, type: 'ding' }, { t: y66b, type: 'thud' });

  scene.updateMatrixWorld(true);
  placeSegs(1); scene.updateMatrixWorld(true);
  const occ = []; segs.forEach(s => s.g.children.forEach(c => { if (c.isMesh && !c.isInstancedMesh) occ.push(c); }));
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 12, 3.5, GUSF.z + dz * 12], [GUSF.x, 1.0, GUSF.z], 1.0)) console.error('copan: blocked final view'); }
  placeSegs(0);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

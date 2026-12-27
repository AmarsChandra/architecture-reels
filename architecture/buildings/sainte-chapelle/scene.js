// Sainte-Chapelle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HW, XW, XA, RA, H, RIDGE, WY0, WY1, LH, piers, outward, instBoxes, mansardGeo, parisBlocks, arrow, glassTexture, starTexture, pointedShape, checkLabels } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const named = (o, n) => { o.name = n; return o; };

  // =============== Paris: island, Seine, quays, traffic ===============
  kit.water(scene, [3000, 3000], [0, -0.6, 0]);
  kit.box(scene, [900, 1.6, 170], 0xd9cfb8, [0, -1.6, 0]);                    // Ile de la Cite (top at y 0)
  kit.plane(scene, [84, 60], 0xcfc2a6, [0, 0.02, 0]);                         // palace courtyard paving
  for (const s of [1, -1]) {
    kit.plane(scene, [900, 10], 0x8a8d90, [0, 0.04, s * 72]);                 // island quai road
    kit.box(scene, [900, 1.0, 0.8], 0xcdbf9f, [0, 0, s * 84.6]);              // parapet
    kit.box(scene, [1400, 1.6, 300], 0xd9cfb8, [0, -1.6, s * 300]);          // banks
    kit.plane(scene, [1400, 12], 0x8a8d90, [0, 0.04, s * 160]);
    kit.box(scene, [1400, 1.0, 0.8], 0xcdbf9f, [0, 0, s * 151]);
  }
  const rT = rng(5);
  for (let x = -330; x < 330; x += 11) for (const s of [1, -1]) kit.tree(scene, [x + rT() * 3, 0, s * 64], 1.5 + rT() * 0.5);
  for (let x = -600; x < 600; x += 13) for (const s of [1, -1]) kit.tree(scene, [x + rT() * 3, 0, s * 168], 1.5 + rT() * 0.4);
  const cars = [], rC = rng(9);
  for (let n = 0; n < 64; n++) {
    const lane = n % 4, z = [69, 75, -69, -75][lane] * (n % 8 < 4 ? 1 : 1) + (n % 8 >= 4 ? Math.sign([69, 75, -69, -75][lane]) * 88 : 0);
    const v = (lane % 2 ? 1 : -1) * (10 + rC() * 6);
    cars.push({ g: kit.car(scene, [0, 0, z], P.cars[n % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 1000 });
  }
  on(t => cars.forEach(c => { c.g.position.x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; }));
  const boats = [];
  for (let n = 0; n < 10; n++) {
    const g = new THREE.Group(); scene.add(g);
    const L = n % 3 === 0 ? 34 : 14;
    kit.box(g, [L, 1.8, 4.2], [0xffffff, 0x2f4f6f, 0xe8e2d0][n % 3], [0, -0.7, 0]);
    kit.box(g, [L * 0.65, 1.6, 3.4], n % 3 === 0 ? 0xdfe9ef : 0xf4f1ea, [-L * 0.08, 1.1, 0]);
    if (n % 3 === 0) kit.crowd(g, 10, [-L * 0.3, -1.2, L * 0.3, 1.2], 2.7, 30 + n);
    const wake = kit.box(g, [L * 1.2, 0.05, 3], 0xe8f4fa, [-L * 1.05, -0.55, 0]); wake.castShadow = false;
    const s = n % 2 ? 1 : -1;
    boats.push({ g, z: s * (100 + (n % 4) * 8), v: s * (6 + (n % 3) * 2.5), x0: n * 95 });
  }
  on(t => boats.forEach(b => { b.g.position.set(-450 + (((b.x0 + b.v * t) % 900) + 900) % 900, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // city fabric
  parisBlocks(scene, kit, rng, { x0: -340, z0: -56, x1: -72, z1: 50, cell: 28, seed: 3 });
  parisBlocks(scene, kit, rng, { x0: 72, z0: -56, x1: 340, z1: 50, cell: 28, seed: 4 });
  parisBlocks(scene, kit, rng, { x0: -560, z0: 172, x1: 560, z1: 400, cell: 30, seed: 5 });
  parisBlocks(scene, kit, rng, { x0: -560, z0: -400, x1: 560, z1: -180, cell: 30, seed: 6 });
  // Palais de la Cite around the courtyard (open to the south)
  {
    const A = [], R = [], Wn = [];
    const blk = (x0, x1, z0, z1, h) => {
      A.push({ p: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2], s: [x1 - x0, h, z1 - z0] });
      R.push({ p: [(x0 + x1) / 2, h, (z0 + z1) / 2], s: [x1 - x0, 6, z1 - z0] });
      for (let y = 4; y < h - 2; y += 4) Wn.push({ p: [(x0 + x1) / 2, y, (z0 + z1) / 2], s: [x1 - x0 + 0.2, 1.8, (z1 - z0) * 0.86] }, { p: [(x0 + x1) / 2, y, (z0 + z1) / 2], s: [(x1 - x0) * 0.9, 1.8, z1 - z0 + 0.2] });
    };
    blk(-68, 68, -58, -32, 24); blk(-68, -44, -32, 28, 22); blk(44, 68, -32, 28, 22);
    instBoxes(scene, kit.mat(0xe2d6bd, { unique: true }), A);
    instBoxes(scene, kit.mat(0x5f6b7a, { unique: true }), R, true, mansardGeo(0.45));
    instBoxes(scene, kit.mat(0x7f93a6, { unique: true }), Wn, false);
    // gilded railing on the south side
    const posts = [], tips = [];
    for (let x = -43; x <= 43; x += 0.9) { posts.push({ p: [x, 1.2, 31], s: [0.1, 2.4, 0.1] }); tips.push({ p: [x, 2.5, 31], s: [0.22, 0.3, 0.22] }); }
    posts.push({ p: [0, 2.2, 31], s: [86, 0.12, 0.12] }, { p: [0, 0.4, 31], s: [86, 0.12, 0.12] });
    instBoxes(scene, kit.mat(0x1f2633, { unique: true }), posts, false);
    instBoxes(scene, kit.mat(0xe7b53c, { unique: true, metalness: 0.5, roughness: 0.35 }), tips, false);
  }
  const crowd = kit.crowd(scene, 80, [-40, 17, 40, 29], 0, 4);
  const crowdX0 = crowd.map(p => p.position.x);
  on(t => crowd.forEach((p, n) => {
    const v = (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.25);
    p.position.x = -40 + (((crowdX0[n] + 40) + v * t) % 80 + 80) % 80;
    p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1;
  }));

  // =============== the chapel ===============
  const PT = piers(), NP = PT.length;                 // 16 perimeter points, 15 window bays
  const stoneMat = kit.mat(0xeadfc6, { unique: true });
  const roofMat = kit.mat(0x5b6878, { unique: true });
  const wallMat = kit.mat(0xe3d6ba, { unique: true });
  const darkMat = kit.mat(0x3a3a44, { unique: true });
  const goldMat = kit.mat(0xe7b53c, { unique: true, metalness: 0.5, roughness: 0.35, emissive: 0x6b4a10, emissiveIntensity: 0.3 });
  const ironMat = kit.mat(0x2a2a2e, { unique: true, metalness: 0.4, roughness: 0.5 });
  const chainMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.5 });
  const loadMat = kit.mat(0xffa21f, { unique: true, emissive: 0xff8a00, emissiveIntensity: 1.2 });
  const glassTex = [0, 1, 2].map(k => glassTexture(rng, 11 + k));
  const glassMats = glassTex.map(tx => new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.5, roughness: 0.3, side: THREE.DoubleSide }));
  const mesh = (parent, geo, m, [x, y, z] = [0, 0, 0], cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; };
  const boxGeoB = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };   // pivot at bottom

  const upper = new THREE.Group(); scene.add(upper);
  const lower = new THREE.Group(); scene.add(lower);

  // floor + painted vault (seen from inside)
  mesh(upper, boxGeoB(XA - XW, 0.12, 2 * HW), kit.mat(0xb59a72, { unique: true }), [(XA + XW) / 2, 0, 0]);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(RA, RA, 0.12, 14), kit.mat(0xb59a72)); c.position.set(XA, 0.06, 0); upper.add(c); }
  const vaultMat = new THREE.MeshStandardMaterial({ map: starTexture(rng), roughness: 0.8, side: THREE.DoubleSide, emissive: 0x18245a, emissiveIntensity: 0.6 });
  mesh(upper, new THREE.BoxGeometry(XA - XW, 0.3, 2 * HW), vaultMat, [(XA + XW) / 2, H - 0.8, 0], false);
  mesh(upper, new THREE.CylinderGeometry(RA, RA, 0.3, 14), vaultMat, [XA, H - 0.8, 0], false);

  // ---- piers (with lean group + buttress) ----
  const pierObjs = [];
  let bIdx = 0;
  PT.forEach((p, i) => {
    const n = outward(p), g = new THREE.Group(); g.position.set(p.x, 0, p.y); g.rotation.y = Math.atan2(n.x, n.y); upper.add(g);
    const lean = new THREE.Group(); g.add(lean);
    mesh(lean, boxGeoB(1.4, H, 1.4), stoneMat);
    const corner = p.x === XW;
    const o = { g, lean, corner, p, n, b: -1 };
    if (!corner) {
      const bt = new THREE.Group(); lean.add(bt);
      mesh(bt, boxGeoB(1.2, 8, 3.2), stoneMat, [0, 0, 2.3]);
      mesh(bt, boxGeoB(1.2, 7, 2.4), stoneMat, [0, 8, 1.9]);
      mesh(bt, boxGeoB(1.2, 5, 1.6), stoneMat, [0, 15, 1.5]);
      mesh(bt, new THREE.ConeGeometry(0.55, 5, 4), stoneMat, [0, H + 2.5, 1.5]);
      mesh(bt, new THREE.SphereGeometry(0.2, 6, 4), goldMat, [0, H + 5.05, 1.5], false);
      bt.visible = false; o.bt = bt; o.b = bIdx++;
      const ar = arrow(kit, g, 0xe8402f, 5); ar.position.set(0, H - 2, 1.0); ar.visible = false; o.arrow = ar;
      // lower chapel: buttress base
      const lg = new THREE.Group(); lg.position.copy(g.position); lg.rotation.y = g.rotation.y; lower.add(lg);
      mesh(lg, boxGeoB(1.2, LH, 3.2), stoneMat, [0, 0, 2.3]);
    }
    const ball = mesh(upper, new THREE.SphereGeometry(0.75, 10, 8), loadMat, [p.x, 0, p.y], false); ball.visible = false; o.ball = ball;
    pierObjs.push(o);
  });
  const NB = bIdx;

  // ---- bays: wall panels (naive), sills, cornice, glass panes, iron grid ----
  const NR = 7, bays = [];
  for (let i = 0; i < NP - 1; i++) {
    const A = PT[i], B = PT[i + 1], mid = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B);
    const g = new THREE.Group(); g.position.set(mid.x, 0, mid.y); g.rotation.y = Math.atan2(-(B.y - A.y), B.x - A.x); upper.add(g);
    const inner = len - 1.4;
    mesh(g, boxGeoB(len, WY0, 1.0), stoneMat);                                   // sill wall
    mesh(g, boxGeoB(len + 0.2, H - WY1, 1.1), stoneMat, [0, WY1, 0]);           // head + cornice
    mesh(g, boxGeoB(len + 0.6, 0.6, 1.8), stoneMat, [0, H - 0.3, 0.2]);         // eaves cornice
    const wall = mesh(g, boxGeoB(inner, WY1 - WY0, 0.9), wallMat, [0, WY0, 0]);
    const nS = len > 5 ? 2 : 1, slits = [];
    for (let k = 0; k < nS; k++) slits.push(mesh(wall, new THREE.BoxGeometry(0.9, 3.4, 1.0), darkMat, [nS === 2 ? (k ? 1.3 : -1.3) : 0, 8.5, 0], false));
    // glass panes (stacked rows + pointed head)
    const ww = inner - 0.25, rise = 0.866 * ww, h0 = WY1 - WY0 - rise, rowH = h0 / NR, Htot = WY1 - WY0;
    const gm = glassMats[i % 3], panes = [];
    for (let r = 0; r < NR; r++) {
      const geo = new THREE.PlaneGeometry(ww, rowH); const uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setY(k, (r * rowH + uv.getY(k) * rowH) / Htot);
      const m = mesh(g, geo, gm, [0, WY0 + rowH * (r + 0.5), 0], false); m.visible = false; panes.push(m);
    }
    { const geo = new THREE.ShapeGeometry(pointedShape(ww, 0)); const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + ww / 2) / ww, (h0 + pos.getY(k)) / Htot);
      const m = mesh(g, geo, gm, [0, WY0 + h0, 0], false); m.visible = false; m.userData.arch = true; panes.push(m); }
    // stone tracery head over the glass (outer face), dark until glass arrives
    // iron armature: horizontal bars + mullion
    const bars = [];
    for (let r = 0; r <= NR; r++) { const b = mesh(g, new THREE.BoxGeometry(ww + 0.1, 0.16, 0.16), ironMat, [0, WY0 + r * rowH, 0.12], false); b.visible = false; bars.push(b); }
    if (ww > 3) { const b = mesh(g, new THREE.BoxGeometry(0.16, h0, 0.16), ironMat, [0, WY0 + h0 / 2, 0.12], false); b.visible = false; bars.push(b); }
    // cracks (zig-zag) on the naive wall
    const cracks = [];
    if (i <= 3) {
      const r = rng(40 + i); let x = (r() - 0.5) * 1.5, y = 11.5;
      for (let k = 0; k < 6; k++) { const nx = x + (r() - 0.5) * 2.2, ny = y - 1.2 - r() * 1.2; cracks.push(kit.rod(wall, [x, y - WY0, 0.5], [nx, ny - WY0, 0.5], 0.09, 0x2b2b2b)); x = nx; y = ny; }
      cracks.forEach(c => (c.visible = false));
    }
    bays.push({ g, wall, slits, panes, bars, cracks, len, ww, mid, i, h0, rowH });
  }

  // ---- west facade (solid), rose window, corner turrets, roof ----
  {
    const f = new THREE.Group(); f.position.set(XW, 0, 0); upper.add(f);
    mesh(f, boxGeoB(1.4, H, 2 * HW + 1.4), stoneMat);
    const tri = new THREE.Shape(); tri.moveTo(-HW - 1, 0); tri.lineTo(HW + 1, 0); tri.lineTo(0, RIDGE - H); tri.lineTo(-HW - 1, 0);
    const tg = new THREE.ExtrudeGeometry(tri, { depth: 1.2, bevelEnabled: false }); tg.rotateY(-Math.PI / 2); tg.translate(0.6, 0, 0);
    mesh(f, tg, stoneMat, [0, H, 0]);
    const rose = mesh(f, new THREE.CircleGeometry(4.2, 24), glassMats[1], [-0.75, 11.5, 0], false); rose.rotation.y = -Math.PI / 2;
    const ring = mesh(f, new THREE.TorusGeometry(4.3, 0.35, 6, 24), stoneMat, [-0.8, 11.5, 0]); ring.rotation.y = Math.PI / 2;
    for (let k = 0; k < 8; k++) { const sp = mesh(f, new THREE.BoxGeometry(0.2, 8.4, 0.2), stoneMat, [-0.85, 11.5, 0], false); sp.rotation.x = k * Math.PI / 8; }
    mesh(f, new THREE.BoxGeometry(0.3, 5.5, 3.6), darkMat, [-0.6, 3.4, 0], false);           // portal
    mesh(f, new THREE.ConeGeometry(2.2, 3, 4), stoneMat, [-0.8, 7.2, 0]).rotation.y = Math.PI / 4;
    for (const s of [1, -1]) {
      mesh(f, new THREE.CylinderGeometry(1.7, 1.9, H + 7, 8).translate(0, (H + 7) / 2, 0), stoneMat, [-1.2, 0, s * (HW + 0.9)]);
      mesh(f, new THREE.ConeGeometry(1.9, 6, 8), stoneMat, [-1.2, H + 10, s * (HW + 0.9)]);
      mesh(f, new THREE.SphereGeometry(0.3, 6, 4), goldMat, [-1.2, H + 13.1, s * (HW + 0.9)], false);
      mesh(lower, new THREE.CylinderGeometry(1.9, 1.9, LH, 8).translate(0, LH / 2, 0), stoneMat, [XW - 1.2, 0, s * (HW + 0.9)]);
    }
  }
  const roof = mesh(upper, mansardGeo(0.02), roofMat, [(XA + XW) / 2 + 0.3, H, 0]); roof.scale.set(XA - XW - 0.6, RIDGE - H, 2 * HW + 2.6);
  const aroof = mesh(upper, new THREE.ConeGeometry(RA + 1.3, RIDGE - H, 14), roofMat, [XA, H + (RIDGE - H) / 2, 0]);
  mesh(upper, new THREE.BoxGeometry(XA - XW, 0.5, 0.35), goldMat, [(XA + XW) / 2, RIDGE + 0.2, 0], false);
  // spire (19th-c.), grows in the finale
  const spire = new THREE.Group(); spire.position.set(-2, RIDGE - 2.5, 0); upper.add(spire);
  mesh(spire, new THREE.CylinderGeometry(2.0, 2.4, 8, 8).translate(0, 4, 0), roofMat);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; mesh(spire, new THREE.BoxGeometry(0.25, 6, 0.25), goldMat, [Math.cos(a) * 2.05, 4.5, Math.sin(a) * 2.05], false); }
  mesh(spire, new THREE.ConeGeometry(2.0, 27, 8).translate(0, 8 + 13.5, 0), roofMat);
  mesh(spire, new THREE.SphereGeometry(0.45, 8, 6), goldMat, [0, 35.6, 0], false);
  spire.visible = false;

  // ---- lower chapel (grows in the finale) ----
  const lowMat = kit.mat(0xdccfb2, { unique: true });
  mesh(lower, boxGeoB(XA - XW, LH, 2 * HW + 0.6), lowMat, [(XA + XW) / 2, 0, 0]);
  mesh(lower, new THREE.CylinderGeometry(RA + 0.3, RA + 0.3, LH, 14).translate(0, LH / 2, 0), lowMat, [XA, 0, 0]);
  PT.forEach(p => mesh(lower, boxGeoB(1.4, LH, 1.4), stoneMat, [p.x, 0, p.y]));
  bays.forEach(b => {
    const lg = new THREE.Group(); lg.position.copy(b.g.position); lg.rotation.copy(b.g.rotation); lower.add(lg);
    const w = Math.min(2.4, b.len - 2.2), sh = new THREE.ShapeGeometry(pointedShape(w, 2.2));
    mesh(lg, sh, darkMat, [0, 1.6, 0.6], false);
  });
  { // west porch
    const pg = new THREE.Group(); pg.position.set(XW - 4.5, 0, 0); lower.add(pg);
    mesh(pg, boxGeoB(6, LH, 2 * HW + 1), lowMat);
    for (const z of [-5, 0, 5]) mesh(pg, new THREE.ShapeGeometry(pointedShape(2.6, 3)).rotateY(-Math.PI / 2), darkMat, [-3.05, 0.2, z], false);
    mesh(pg, boxGeoB(6.4, 0.6, 2 * HW + 1.6), stoneMat, [0, LH, 0]);
  }
  lower.visible = false;

  // ---- iron chains (two rings through the piers) ----
  const ring = [...PT, PT[0]], chains = [];
  for (const y of [8.5, 16.5]) for (let j = 0; j < ring.length - 1; j++) {
    const a = ring[j], b = ring[j + 1];
    const r = kit.rod(upper, [a.x, y, a.y], [b.x, y, b.y], 0.28, 0, { material: chainMat }); r.userData.j = j; r.visible = false; chains.push(r);
  }
  // wind arrows (blue) for the bowing window
  const windBay = bays[0], windArrows = [];
  for (let k = 0; k < 4; k++) { const a = arrow(kit, scene, 0x4aa8ff, 4.5); a.rotation.y = Math.PI; a.visible = false; windArrows.push(a); }
  // 15 m dimension line inside the central apse window
  const DB = bays[7], dimG = new THREE.Group(); DB.g.add(dimG); dimG.position.set(-DB.ww / 2 - 0.2, 0, -1.2);
  const dimRod = kit.rod(dimG, [0, WY0, 0], [0, WY1, 0], 0.12, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  for (const y of [WY0, WY1]) kit.box(dimG, [1.2, 0.15, 0.15], 0xffffff, [0, y, 0], { center: true });

  // ---- overlays ----
  const warn = named(kit.label(scene, '!', [-7.25, 18.2, 9.5], 3.2, { color: '#ff4a2e', stroke: '#ffffff' }), 'warn');
  const lblIron = named(kit.label(scene, 'HIDDEN IRON', [0, 30, 0], 4.5), 'iron');
  const lblLoad = named(kit.label(scene, 'GLASS LOAD: ZERO', [-2, H + 2, 8], 3.2), 'noload');
  const lbl15 = named(kit.label(upper, '15 m', [0, 0, 0], 2.2), '15m');
  const lbl600 = named(kit.label(scene, '600+ m² OF GLASS', [2, 36.5, 0], 5), '600');
  const lbl1000 = named(kit.label(scene, '1,000+ SCENES', [2, 1, 18], 4), '1000');
  const gusBub = named(kit.bubble(scene, 'No ledge?!', [0.2, 17.6, 9], 2.0), 'gusbub');
  const lbl75 = named(kit.label(scene, '75 m', [3, 80, 0], 6.5), '75m');
  const title = named(kit.label(scene, 'SAINTE-CHAPELLE', [0, 0, 0], 15), 'title');
  const sub = named(kit.label(scene, 'Paris · 1248', [0, 0, 0], 9), 'sub');
  const nextBub = named(kit.bubble(scene, 'Next?', [0, 0, 0], 1.6), 'next');
  [warn, lblIron, lblLoad, lbl15, lbl600, lbl1000, gusBub, lbl75, title, sub, nextBub].forEach(o => (o.visible = false));

  const gus = kit.pigeon(scene, 1.5); gus.visible = false;

  // pinnacle Gus ends on: south buttress at x = -4
  const finPier = pierObjs.find(o => o.p.x === -4 && o.p.y > 0);
  const finTop = V3(finPier.p.x + finPier.n.x * 1.5, LH + H + 5.2, finPier.p.y + finPier.n.y * 1.5);

  // =============== timeline ===============
  const tb = o => T0(7) + 0.25 + o.b * 0.24;            // buttress growth time per pier
  const td = k => T0(4) + 0.45 + k * 0.2;               // wall panel drop time per bay
  const tf = (k, r) => T0(11) + 0.3 + r * 0.42 + k * 0.06; // glass pane fill time
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S1: the box rises (and stays); S17: lifted onto the lower chapel
    upper.visible = t >= T0(1);
    upper.scale.y = Math.max(0.001, prog(t, T0(1) + 0.15, 1.8, ease.out));
    const rise = prog(t, T0(17) + 0.4, 2.4, ease.inOut);
    upper.position.y = LH * rise;
    lower.visible = rise > 0.001; lower.scale.y = Math.max(0.001, rise);

    // X-ray (S8-S10)
    const xr = prog(t, T0(8) + 0.1, 0.5) * (1 - prog(t, T0(10) + D(10) * 0.62, 0.7));
    for (const m of [stoneMat, roofMat]) { m.transparent = xr > 0; m.opacity = 1 - 0.78 * xr; m.depthWrite = xr < 0.5; }
    vaultMat.transparent = xr > 0; vaultMat.opacity = 1 - 0.85 * xr; vaultMat.depthWrite = xr < 0.5;

    // S3: windows widen, cracks, shake; S4: wall panels drop away
    const widen = prog(t, T0(3) + 0.3, 1.4);
    const shake = t >= T0(3) + 2.0 && t < T0(4) + 0.5 ? Math.sin(t * 47) * 0.06 : 0;
    bays.forEach((b, k) => {
      const d = prog(t, td(k), 0.55, ease.in);
      b.wall.visible = d < 0.999; b.wall.scale.y = Math.max(0.001, 1 - d); b.wall.position.x = shake;
      b.slits.forEach(s => s.scale.set(1 + 1.0 * widen, 1 + 1.6 * widen, 1));
      b.cracks.forEach((c, n) => kit.growRod(c, t < T0(4) ? clamp(prog(t, T0(3) + 1.7 + n * 0.12, 0.25)) : 0));
      // glass fill (S12) + bulge (S13) + armature (S14)
      b.panes.forEach((m, r) => {
        const k0 = tf(k, r), s = prog(t, k0, 0.35, ease.back);
        m.visible = t >= k0; if (m.visible) m.scale.set(Math.max(0.01, s), Math.max(0.01, s), 1);
        m.position.z = 0;
      });
      b.bars.forEach((m, r) => { const t0b = T0(14) + 0.35 + r * 0.14 + (b === windBay ? 0 : 0.6 + k * 0.03); m.visible = t >= t0b; });
    });
    const bulge = prog(t, T0(13) + 0.3, 0.9) * (1 - prog(t, T0(14) + 1.6, 1.0));
    windBay.panes.forEach((m, r) => { if (!m.userData.arch) m.position.z = -1.3 * Math.sin(Math.PI * (r + 0.5) / NR) * bulge * (0.85 + 0.15 * Math.sin(t * 11)); });
    windArrows.forEach((a, k) => {
      const on = t >= T0(13) && t < T1(14);
      a.visible = on; if (!on) return;
      const u = ((t - T0(13)) * 0.9 + k * 0.25) % 1;
      a.position.set(windBay.mid.x - 1.6 + (k % 2) * 3.2, 6 + k * 2.6, HW + 10 - 7 * u);
      a.scale.setScalar(0.6 + 0.4 * Math.sin(u * Math.PI));
    });

    // S4-S5 load pulses down the piers; S5 arrows + lean; S7 buttresses snap them back
    pierObjs.forEach((o, n) => {
      const ballOn = t >= T0(4) + 0.8 && t < T0(6);
      o.ball.visible = ballOn;
      if (ballOn) o.ball.position.y = H - (((t - T0(4)) * 11 + n * 3.1) % H);
      if (o.corner) return;
      const lean = 0.08 * prog(t, T0(5) + 0.6, 1.4) * (1 - prog(t, tb(o) + 0.3, 0.35, ease.out));
      o.lean.rotation.x = lean;
      o.arrow.visible = t >= T0(5) + 0.3 && t < tb(o) + 0.3;
      if (o.arrow.visible) { const k = prog(t, T0(5) + 0.3, 0.4, ease.back); o.arrow.scale.setScalar(Math.max(0.01, k)); o.arrow.position.z = 1.0 + 1.2 * Math.abs(Math.sin((t - T0(5)) * 4 + n)); }
      const g = prog(t, tb(o), 0.45, ease.back);
      o.bt.visible = t >= tb(o); o.bt.scale.set(1, Math.max(0.01, g), 1);
    });

    // S9 chains grow around the ring; S10 pulse; hidden afterwards
    const grow = prog(t, T0(9) + 0.3, D(9) * 0.8, ease.linear) * (ring.length - 1);
    chains.forEach(c => kit.growRod(c, t >= T0(9) && t < T0(11) ? clamp(grow - c.userData.j) : 0));
    chainMat.emissiveIntensity = t >= T0(10) ? 0.5 + 1.3 * Math.abs(Math.sin((t - T0(10)) * 4)) : 0.6;
    vis(lblIron, t, T0(9) + 0.4, T0(10)); if (lblIron.visible) pop(lblIron, t, T0(9) + 0.4);
    vis(lblLoad, t, T0(10) + 1.2, T0(10) + 3.6); if (lblLoad.visible) pop(lblLoad, t, T0(10) + 1.2);

    // glass glow
    const glow = 0.45 + 0.5 * prog(t, T0(15), 0.8) * (1 - prog(t, T0(16), 0.6)) + 0.25 * prog(t, T0(19), 1.5);
    glassMats.forEach(m => (m.emissiveIntensity = glow));

    // S12 15 m label
    dimG.visible = t >= T0(12) + 0.6 && t < T0(13);
    const lp = new THREE.Vector3(-DB.ww / 2 - 0.2, WY1 + 1.6, -1.6); DB.g.updateMatrixWorld(); DB.g.localToWorld(lp); upper.worldToLocal(lp);
    lbl15.position.copy(lp);
    vis(lbl15, t, T0(12) + 0.8, T0(13)); if (lbl15.visible) pop(lbl15, t, T0(12) + 0.8);

    // S15 totals
    vis(lbl600, t, T0(15) + 0.3, T0(16)); if (lbl600.visible) pop(lbl600, t, T0(15) + 0.3);
    vis(lbl1000, t, T0(15) + 1.6, T0(16)); if (lbl1000.visible) pop(lbl1000, t, T0(15) + 1.6);

    // S3 warning
    vis(warn, t, T0(3) + 2.0, T0(4)); if (warn.visible) pop(warn, t, T0(3) + 2.0);

    // S17 spire + 75 m
    spire.visible = t >= T0(17) + 2.2; spire.scale.y = Math.max(0.01, prog(t, T0(17) + 2.2, 1.6, ease.out));
    vis(lbl75, t, T0(17) + 3.6, T0(18)); if (lbl75.visible) pop(lbl75, t, T0(17) + 3.6);

    // titles
    title.position.set(-4, 80, 0); sub.position.set(-4, 58, 0);
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);

    // Gus
    let gusOn = false;
    if (t >= T0(2) - 0.2 && t < T0(3)) {                      // lands on the roof ridge
      gusOn = true; const k = prog(t, T0(2) - 0.2, 0.8, ease.out);
      gus.position.set(lerp(25, -6, k), lerp(52, RIDGE + 0.25, k), lerp(30, 0, k)); gus.rotation.y = -0.9; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(16) && t < T0(17)) {                    // tries to perch on the wall, skids down the glass
      gusOn = true; const gx = bays[2].mid.x, z = HW + 0.75;
      const tA = T0(16) + 1.0, k = prog(t, T0(16), 1.0, ease.out), sl = prog(t, tA, 2.3, ease.in);
      if (t < tA) { gus.position.set(lerp(gx + 16, gx, k), lerp(22, 12.5, k), lerp(26, z, k)); gus.rotation.y = -1.2; gus.userData.flap(t, true); }
      else { gus.position.set(gx + Math.sin((t - tA) * 9) * 0.25 * (1 - sl), lerp(12.5, WY0 + 0.05, sl), z); gus.rotation.y = -Math.PI / 2; gus.rotation.z = sl < 1 ? Math.sin(t * 14) * 0.15 : 0; gus.userData.flap(t * 1.6, sl < 1); }
    } else if (t >= T0(20) - 0.1) {                            // lands on a pinnacle
      gusOn = true; const k = prog(t, T0(20) - 0.1, 1.0, ease.out);
      gus.position.set(finTop.x + lerp(-14, 0, k), finTop.y + lerp(10, 0, k), finTop.z + lerp(12, 0, k)); gus.rotation.set(0, -1.4 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    if (!(t >= T0(16) && t < T0(17))) gus.rotation.z = 0;
    gus.visible = gusOn;
    gusBub.position.set(bays[2].mid.x + 0.4, 13.8, HW + 1.6);
    vis(gusBub, t, T0(16) + 1.1, T0(17)); if (gusBub.visible) pop(gusBub, t, T0(16) + 1.1);
    nextBub.position.set(finTop.x + 0.3, finTop.y + 2.2, finTop.z + 0.3);
    vis(nextBub, t, T0(20) + 1.0, 1e9); if (nextBub.visible) pop(nextBub, t, T0(20) + 1.0);
  });

  // =============== camera ===============
  const dir = new Director(camera);
  const gx = bays[2].mid.x, wx = windBay.mid.x, ft = finTop;
  dir.add({ t0: 0, from: { pos: [-235, 6, 93], look: [-185, 5, 82] }, to: { pos: [-28, 15, 92], look: [0, 13, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 72, radius2: 56, height: 12, height2: 22, a0: 0.95, a1: 0.35, lookY: 13 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [16, 12, 40], look: [-6, 26, 4] }, to: { pos: [6, 17, 30], look: [-6, 28, 2] }, push: 0.3 })
    .add({ t0: T0(3), from: { pos: [-24, 5, 27], look: [-8, 11, 7.5] }, to: { pos: [-3, 9, 21], look: [-6, 12, 7.5] }, drift: 0.2 })
    .add({ t0: T0(4), from: { pos: [52, 30, 62], look: [0, 10, 0] }, to: { pos: [26, 16, 40], look: [-2, 10, 0] }, drift: 0.7 })
    .add({ t0: T0(5), from: { pos: [36, 6, 40], look: [-4, 16, 6] }, to: { pos: [12, 14, 22], look: [-6, 17, 6] }, drift: 1.0, push: 0.2 })
    .add({ t0: T0(6), from: { pos: [-40, 6, 34], look: [-10, 10, 6] }, to: { pos: [0, 10, 36], look: [14, 12, 4] }, push: 0, drift: 0.1 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 50, radius2: 36, height: 32, height2: 20, a0: -0.8, a1: 1.35, lookY: 12 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [24, 4, 26], look: [0, 12, 0] }, to: { pos: [-22, 22, 30], look: [0, 12, 0] }, ease: ease.linear, drift: 0, push: 0.1 })
    .add({ t0: T0(12), from: { pos: [-14, 2.5, 1.5], look: [10, 9, 0] }, to: { pos: [6, 7, -2], look: [16, 12, 0] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [wx - 18, 7, 22], look: [wx, 10, HW + 3] }, to: { pos: [wx - 7, 13, 21], look: [wx, 11, HW + 1] }, drift: 0.7, push: 0.2 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 66, radius2: 52, height: 20, height2: 30, a0: 0.75, a1: -0.55, lookY: 14 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [gx + 12, 11, HW + 16], look: [gx, 8.5, HW] }, to: { pos: [gx - 5, 7, HW + 11], look: [gx, 7.5, HW] }, push: 0, drift: 0.3 })
    .add({ t0: T0(17), from: { pos: [-60, 3, 64], look: [0, 22, 0] }, to: { pos: [-32, 10, 46], look: [0, 44, 0] }, drift: 0.5, push: 0.2 })
    .add({ t0: T0(18), from: { pos: [40, 7, 58], look: [0, 14, 0] }, to: { pos: [22, 9, 52], look: [-2, 16, 0] }, drift: 0.15 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 98, radius2: 140, height: 24, height2: 50, a0: 0.2, a1: 0.65, lookY: 42 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: [ft.x, ft.y, ft.z], radius: 12, radius2: 6, height: 4, height2: 1.5, a0: 1.8, a1: -1.0, lookY: 0.8 }, push: 0 });
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(8), T0(11), at(/^15/), at(/^600/), at(/^1$/), at(/^75/), at(/^1248/), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(9) + 0.4, T0(10) + 1.2, T0(12) + 0.8, T0(15) + 0.3, T0(15) + 1.6, T0(16) + 1.1, T0(17) + 3.6, T0(19) + 0.5, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: td(0) + 0.5, type: 'thud' }, { t: td(7) + 0.5, type: 'thud' }, { t: td(14) + 0.5, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T0(10) + 0.3, type: 'ding' }, { t: T0(16) + 3.3, type: 'thud' });

  // labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks: caption band / label gaps, and clear lines of sight on the close Gus shots
  const update = t => updaters.forEach(f => f(t));
  checkLabels(THREE, scene, camera, update, dir, 0, END, 0.2);
  const occ = []; [upper, lower].forEach(g => g.traverse(x => x.isMesh && occ.push(x)));
  for (const t of [T0(16) + 0.9, T0(16) + 2.5, T1(16) - 0.1, T0(20) + 1.0, END - 0.1]) {
    update(t); dir.apply(t); scene.updateMatrixWorld(true);
    const p = gus.position; if (!kit.isClear(occ, camera.position.toArray(), [p.x, p.y + 0.8, p.z], 0.6)) console.error(`ISCLEAR blocked at ${t.toFixed(1)}`);
  }
  console.error(`sainte-chapelle: ${bays.length} bays, ${NB} buttresses, ${chains.length} chain links`);
  return { director: dir, update, sfx };
}

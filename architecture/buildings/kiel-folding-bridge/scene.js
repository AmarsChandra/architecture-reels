// Hoern Bridge (Kiel) - three-section folding footbridge. One block per script sentence (T0(i) = start of sentence i).
// World: harbour end runs along X (water z = -HW..HW, ends at x = XEND), bridge spans along +Z from the south quay at x = 0.
import { QY, HW, SL, DW, MH, withFollow, bandGuard, hud, setRod, sailboat, cruiser } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, i, d = 0) => { const lo = T0(i) - 0.05, hi = T1(i) + 0.05; const w = W.find(w => w.s >= lo && w.s <= hi && re.test(w.w)); return w ? w.s : T0(i) + d; };
  const D2R = Math.PI / 180;
  const XEND = 46;
  const aEnd = t => 1.9 - 0.9 * Math.min(1, Math.max(0, (t - S[18].t0) / 4.2));
  const GX = 23, GZ = HW + 4.5;   // Gus gag spot on the north promenade

  // ---------------- bridge pose over time ----------------
  // a, b, c: absolute angles (deg) of sections A, B, C measured from +z towards +y. swing: root yaw (deg).
  const N_A = 75, N_B = -83, N_C = 75;
  const foldPose = k => ({ a: N_A * k, b: N_B * k, c: N_C * k, swing: 0 });
  const mix = (p, q, k) => ({ a: lerp(p.a, q.a, k), b: lerp(p.b, q.b, k), c: lerp(p.c, q.c, k), swing: lerp(p.swing, q.swing, k) });
  const FLAT = { a: 0, b: 0, c: 0, swing: 0 };
  const SAG = { a: -15, b: 0, c: 15, swing: 0 };
  const foldK = t => {
    if (t < T0(10)) return 0;
    if (t < T0(11)) return 0.06 * prog(t, T0(10) + 1.0, 1.5, ease.inOut);
    if (t < T0(12)) return lerp(0.06, 1, prog(t, T0(11) + 0.2, 3.6, ease.inOut));
    if (t < T0(13)) return 1;
    if (t < T0(14)) return 1 - 0.55 * prog(t, T0(13) + 0.2, 2.6, ease.inOut);
    if (t < T0(15)) return 0.45 + 0.08 * Math.sin((t - T0(14)) * 2.2);
    if (t < T0(16)) return 1;
    if (t < T0(17)) return 1 - prog(t, T0(16) + 0.3, 2.2, ease.inOut) + prog(t, T0(16) + 3.4, 2.4, ease.inOut);
    if (t < T0(18)) return 0.4 + 0.55 * prog(t, T0(17), 3, ease.inOut);
    return 0.95;
  };
  const pose = t => {
    if (t < T0(3)) return FLAT;
    if (t < T0(4)) { const k = prog(t, T0(3) + 0.5, 2.0, ease.inOut); return { a: 72 * k, b: 72 * k, c: 72 * k, swing: 0 }; }
    if (t < T0(5)) {
      const down = 1 - prog(t, T0(4), 0.6, ease.in), sw = prog(t, T0(4) + 0.6, 2.6, ease.inOut) * (1 - prog(t, T1(4) - 0.7, 0.6, ease.inOut));
      return { a: 72 * down, b: 72 * down, c: 72 * down, swing: -80 * sw };
    }
    if (t < T0(6)) return FLAT;
    if (t < T0(7)) { const k = Math.sin(prog(t, T0(6) + 0.4, 3.0) * Math.PI); return mix(FLAT, foldPose(0.5), k * 0.9); }
    if (t < T0(8)) return mix(FLAT, SAG, prog(t, T0(7) + 1.4, 0.9, ease.in));
    if (t < T0(9)) return mix(SAG, FLAT, prog(t, T0(8) + 2.2, 1.0, ease.inOut));
    return foldPose(foldK(t));
  };

  // ---------------- world ----------------
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.3, metalness: 0.1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 2 * HW + 0.6), waterMat); water.rotation.x = -Math.PI / 2; water.position.x = XEND - 700; water.receiveShadow = true; scene.add(water);
  const pave = 0xcfc6b4, granite = 0x8d8a85, brick = 0x9a5040;
  const land = (x0, x1, z0, z1, c = pave, y0 = -4, y1 = QY) => kit.box(scene, [x1 - x0, y1 - y0, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2]);
  land(-800, 800, HW, 600); land(-800, 800, -600, -HW); land(XEND, 800, -HW - 1, HW + 1);
  // quay walls + copings
  for (const s of [-1, 1]) {
    kit.box(scene, [1400, QY + 1, 0.4], granite, [XEND - 700, -1, s * (HW + 0.15)]);
    kit.box(scene, [1400, 0.18, 0.8], 0xe9e4da, [XEND - 700, QY, s * (HW + 0.3)]);
  }
  kit.box(scene, [0.4, QY + 1, 2 * HW], granite, [XEND - 0.15, -1, 0]);
  // bollards + ladders on the quay edges
  for (const s of [-1, 1]) for (let x = -170; x < XEND; x += 7) { if (Math.abs(x) < 5) continue; kit.box(scene, [0.45, 0.6, 0.45], 0x2f3338, [x, QY, s * (HW + 0.75)]); }
  // promenade: lamps, trees, benches
  for (const s of [-1, 1]) for (let x = -190; x <= 190; x += 12) {
    if (Math.abs(x) < 9) continue;
    kit.rod(scene, [x, QY, s * (HW + 3)], [x, QY + 4.6, s * (HW + 3)], 0.07, 0x30353b); kit.box(scene, [0.5, 0.25, 0.9], 0xfff1c9, [x, QY + 4.6, s * (HW + 2.7)]);
    if (Math.abs(x + 6) > 14 && Math.abs(x + 6 - GX) > 5) kit.tree(scene, [x + 6, QY, s * (HW + 6.5)], 1.0 + ((x * 7) & 3) * 0.1);
    kit.box(scene, [1.8, 0.45, 0.6], 0x8a6a4a, [x + 3, QY, s * (HW + 5)]);
  }
  // quayside blocks: brick and glass offices, station hall on the south side
  const rB = rng(17);
  const block = (x, z, w, d, h, c, face) => {
    const g = new THREE.Group(); g.position.set(x, QY, z); scene.add(g);
    kit.box(g, [w, h, d], c, [0, 0, 0]);
    kit.box(g, [w + 0.4, 0.5, d + 0.4], 0xe9e4da, [0, h, 0]);
    const rows = Math.floor((h - 1.5) / 3.2), cols = Math.max(2, Math.floor(w / 2.6));
    for (let r = 0; r < rows; r++) kit.box(g, [w * 0.92, 1.3, 0.12], 0x3f5466, [0, 1.6 + r * 3.2, face * (d / 2 + 0.05)]);
    for (let c2 = 0; c2 <= cols; c2++) kit.box(g, [0.25, h - 1, 0.18], 0xefe9dc, [-w / 2 + c2 * w / cols, 0.5, face * (d / 2 + 0.08)]);
    return g;
  };
  for (const s of [-1, 1]) {
    let x = -220;
    while (x < 220) {
      const w = 12 + Math.floor(rB() * 3) * 4, h = 10 + rB() * 14, d = 14;
      if (!(s < 0 && x > -40 && x < 30)) block(x + w / 2, s * (HW + 18 + d / 2), w, d, h, [brick, 0xc9b79c, 0xb86a4c, 0xd9d4cb, 0x7d6a5a][Math.floor(rB() * 5)], -s);
      x += w + 2;
    }
  }
  // station hall (south, behind the bridge root)
  const hall = new THREE.Group(); hall.position.set(-5, QY, -HW - 34); scene.add(hall);
  kit.box(hall, [64, 14, 22], brick, [0, 0, 0]);
  for (let k = -3; k <= 3; k++) { kit.box(hall, [5, 9, 0.3], 0x3f5466, [k * 8.5, 2, 11.1]); kit.box(hall, [1.2, 14.6, 1.2], 0x7d4034, [k * 8.5 + 4.25, 0, 11.2]); }
  const tow = kit.box(hall, [7, 30, 7], brick, [28, 0, 4]); kit.box(hall, [7.6, 1, 7.6], 0xe9e4da, [28, 30, 4]);
  const roofArc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 62, 18, 1, false, 0, Math.PI), kit.mat(0x5b6f77)); roofArc.rotation.z = Math.PI / 2; roofArc.position.set(-2, 14, 0); hall.add(roofArc);
  for (const s of [-1, 1]) {
    kit.city(scene, s > 0 ? [-460, HW + 40, 460, 460] : [-460, -460, 460, -HW - 60], { seed: 30 + s, minH: 8, maxH: 30, cell: 18, fill: 0.85 }).position.y = QY;
  }
  kit.city(scene, [XEND + 8, -HW - 30, 300, HW + 30], { seed: 44, minH: 8, maxH: 26, cell: 16, fill: 0.8 }).position.y = QY;
  // harbour cranes / ferry far down the fjord (context)
  const ferry = new THREE.Group(); ferry.position.set(-330, 0, 0); scene.add(ferry);
  kit.box(ferry, [70, 6, 11], 0xffffff, [0, -1, 0]); kit.box(ferry, [50, 7, 10], 0xf4f1ea, [-4, 5, 0]); kit.box(ferry, [52, 1.4, 10.4], 0x24476b, [-4, 9, 0]); kit.box(ferry, [6, 6, 6], 0x24476b, [-14, 12, 0]);

  // ripples
  const rR = rng(5), ripples = [];
  for (let n = 0; n < 220; n++) { const m = kit.box(scene, [1.2 + rR() * 1.6, 0.04, 0.25], 0xe6f3fa, [0, 0.02, 0]); m.castShadow = false; ripples.push({ m, x0: rR() * 260, z: -HW + 0.5 + rR() * (2 * HW - 1), v: 0.5 + rR() * 1.1 }); }
  on(t => ripples.forEach(r => { r.m.position.x = XEND - 2 - ((r.x0 + r.v * t) % 260); r.m.position.z = r.z; }));
  // moored boats along both quays (masts = detail for close passes)
  const moored = [];
  const rM = rng(9);
  for (const s of [-1, 1]) for (let x = -150; x < XEND - 8; x += 11 + rM() * 4) {
    if (Math.abs(x) < 16) continue;
    const b = rM() > 0.45 ? sailboat(kit, scene, [0xffffff, 0xf4f1ea, 0x2f5d43, 0x24476b][Math.floor(rM() * 4)]) : cruiser(kit, scene, [0x24476b, 0x7a2f3a, 0x3a3f47][Math.floor(rM() * 3)]);
    b.position.set(x, 0, s * (HW - 2.2)); b.rotation.y = rM() > 0.5 ? 0 : Math.PI; b.children.forEach(c => { if (c.geometry && c.geometry.type === 'BoxGeometry' && c.position.x < -8) c.visible = false; });
    moored.push({ b, ph: rM() * 6 });
  }
  on(t => moored.forEach(m => { m.b.position.y = Math.sin(t * 1.3 + m.ph) * 0.06; m.b.rotation.z = Math.sin(t * 1.1 + m.ph) * 0.025; }));
  // walkers on both promenades
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), side: n % 2 ? 1 : -1, x0: (n * 37) % 150, v: (n % 3 ? 1 : -1) * (1.1 + (n % 5) * 0.15), z: HW + 1.5 + (n % 4) * 0.8 });
  on(t => walkers.forEach(w => { const u = ((w.x0 + w.v * t) % 150 + 150) % 150; let x = -75 + u; if (Math.abs(x) < 4) x += 8 * Math.sign(x || 1); if (w.side < 0 && x > -12 && x < 14) x -= 26; if (w.side > 0 && Math.abs(x - GX) < 6) x += 12; if (w.side > 0 && x > -13 && x < 8) x -= 22; w.p.position.set(x, QY + Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, w.side * w.z); }));
  // kiosk + crowd on the south quay (hit by the swing circle)
  const kiosk = new THREE.Group(); kiosk.position.set(-15, QY, -HW - 7); scene.add(kiosk);
  kit.box(kiosk, [4, 2.8, 3], 0xf2c14e, [0, 0, 0]); kit.box(kiosk, [4.6, 0.3, 3.6], 0xe8402f, [0, 2.8, 0]);
  const quayCrowd = kit.crowd(scene, 26, [-26, -HW - 14, -6, -HW - 3], QY, 11);

  // ---------------- the bridge ----------------
  const deckMat = kit.mat(0xb48a5a, { unique: true });
  const steelMat = kit.mat(0xd8dde2, { unique: true, roughness: 0.5, metalness: 0.2, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const hingeMat = kit.mat(0x3a3f47, { unique: true, emissive: 0xffc94a, emissiveIntensity: 0 });
  const mastMat = kit.mat(0xe8eaec, { unique: true, roughness: 0.5, metalness: 0.2, emissive: 0x2a8cff, emissiveIntensity: 0 });
  const rootG = new THREE.Group(); rootG.position.set(0, QY - 0.05, -HW); scene.add(rootG);
  const rails = [];
  const section = (g, idx) => {
    kit.box(g, [DW, 0.55, SL - 0.08], 0, [0, -0.3, SL / 2], { center: true, material: steelMat });
    kit.box(g, [DW - 0.3, 0.08, SL - 0.1], 0, [0, 0.0, SL / 2], { center: true, material: deckMat });
    for (let z = 0.6; z < SL; z += 1.2) kit.box(g, [DW - 0.3, 0.1, 0.06], 0x8a6a4a, [0, 0.01, z], { center: true });
    for (const s of [-1, 1]) {
      const rg = new THREE.Group(); rg.position.set(s * (DW / 2 - 0.12), 0.05, 0); g.add(rg);
      for (let z = 0.4; z < SL; z += 1.35) kit.box(rg, [0.07, 1.1, 0.07], 0, [0, 0.55, z], { center: true, material: steelMat });
      kit.box(rg, [0.1, 0.1, SL - 0.3], 0, [0, 1.12, SL / 2], { center: true, material: steelMat });
      kit.box(rg, [0.04, 0.04, SL - 0.3], 0, [0, 0.6, SL / 2], { center: true, material: steelMat });
      rails.push({ rg, s, idx });
    }
  };
  const segA = new THREE.Group(); rootG.add(segA); section(segA, 0);
  const h1 = new THREE.Group(); h1.position.z = SL; segA.add(h1); section(h1, 1);
  const h2 = new THREE.Group(); h2.position.z = SL; h1.add(h2); section(h2, 2);
  const hinges = [segA, h1, h2].map(g => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, DW + 0.3, 12), hingeMat); m.rotation.z = Math.PI / 2; m.position.y = -0.3; g.add(m); return m; });
  hinges[0].material = kit.mat(0x3a3f47);
  // portal masts: mast 1 rigid to A at hinge 1, mast 2 rigid to B at hinge 2
  const mastTops = [];
  const portal = (parent) => {
    const g = new THREE.Group(); g.position.z = SL; parent.add(g);
    const tops = [];
    for (const s of [-1, 1]) {
      kit.box(g, [0.35, MH, 0.45], 0, [s * (DW / 2 + 0.3), 0, 0], { material: mastMat });
      const tp = new THREE.Object3D(); tp.position.set(s * (DW / 2 + 0.3), MH, 0); g.add(tp); tops.push(tp);
    }
    kit.box(g, [DW + 1.0, 0.4, 0.5], 0, [0, MH - 0.3, 0], { material: mastMat });
    mastTops.push(tops); return g;
  };
  const mast1 = portal(segA), mast2 = portal(h1);
  const tipPts = [-1, 1].map(s => { const o = new THREE.Object3D(); o.position.set(s * (DW / 2 + 0.3), 0, SL); h2.add(o); return o; });
  const h2Pts = [-1, 1].map(s => { const o = new THREE.Object3D(); o.position.set(s * (DW / 2 + 0.3), 0, 0); h2.add(o); return o; });
  // bank anchors + winch house on the south quay
  const winch = new THREE.Group(); winch.position.set(0, QY, -HW - 7.5); scene.add(winch);
  kit.box(winch, [DW + 3.4, 0.5, 3.4], 0x6f757b, [0, 0, 0]);
  const drums = [-1, 1].map(s => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 14), kit.mat(0x3a3f47, { metalness: 0.3 })); d.rotation.z = Math.PI / 2; d.position.set(s * (DW / 2 + 0.3), 1.35, 0); d.castShadow = true; winch.add(d);
    for (let k = 0; k < 6; k++) { const sp = kit.box(d, [0.12, 1.16, 0.25], 0xf2c14e, [0, 0, 0], { center: true }); sp.rotation.y = 0; sp.position.set(Math.cos(k * 1.047) * 0.7, 0, Math.sin(k * 1.047) * 0.7); sp.rotation.y = -k * 1.047; }
    kit.box(winch, [0.3, 1.5, 1.2], 0xff6b3d, [s * (DW / 2 + 1.05), 0.5, 0]); kit.box(winch, [0.3, 1.5, 1.2], 0xff6b3d, [s * (DW / 2 - 0.45), 0.5, 0]);
    return d; });
  kit.box(winch, [1.4, 1.6, 1.4], 0xff6b3d, [0, 0.5, 0]);
  const anchors = [-1, 1].map(s => V3(s * (DW / 2 + 0.3), QY + 2.05, -HW - 7.5));
  const cableMat = kit.mat(0x2a2f36, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const hotCableMat = kit.mat(0x2a2f36, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const cables = [-1, 1].map((s, n) => ({
    c1: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: n ? hotCableMat : cableMat }),
    c2: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: cableMat }),
    c3: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: cableMat }),
    c4: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0, { material: cableMat }),
  }));
  // naive-phase sweep ring (swing bridge)
  const ring = new THREE.Mesh(new THREE.RingGeometry(SL * 3 - 0.35, SL * 3 + 0.35, 72), kit.mat(0xff3a2a, { unique: true, transparent: true, opacity: 0.9, emissive: 0xff3a2a, emissiveIntensity: 0.6 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(0, QY + 0.08, -HW); scene.add(ring);
  // giant folding ruler (S6), on the north promenade
  const ruler = new THREE.Group(); ruler.position.set(-9, QY + 0.02, HW + 2.2); ruler.scale.setScalar(1.5); scene.add(ruler);
  const rSeg = [];
  { let parent = ruler;
    for (let k = 0; k < 3; k++) {
      const g = new THREE.Group(); if (k) g.position.x = 3.2; parent.add(g);
      kit.box(g, [3.2, 0.12, 0.5], 0xf2c14e, [1.6, 0, 0], { center: true });
      for (let m = 1; m < 8; m++) kit.box(g, [0.04, 0.13, m % 2 ? 0.18 : 0.3], 0x222222, [m * 0.4, 0.01, -0.1], { center: true });
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), kit.mat(0x8e959c)); pin.rotation.x = Math.PI / 2; g.add(pin);
      rSeg.push(g); parent = g;
    } }
  // tension meter (S14) on the winch house
  const meter = new THREE.Group(); meter.position.set(DW / 2 + 3.4, QY, -HW - 5); scene.add(meter);
  kit.box(meter, [0.5, 3.2, 0.3], 0x2f3338, [0, 0, 0]);
  const meterBar = kit.box(meter, [0.34, 1, 0.34], 0, [0, 0, 0.05], { material: kit.mat(0x6cc3a0, { unique: true, emissive: 0x6cc3a0, emissiveIntensity: 0.4 }) });
  meterBar.geometry.translate(0, 0.5, 0); meterBar.position.y = 0.1;

  // ---------------- boats on the move ----------------
  const boatA = sailboat(kit, scene, 0xffffff), boatB = sailboat(kit, scene, 0x2f5d43), boatC = cruiser(kit, scene, 0x7a2f3a), boatD = sailboat(kit, scene, 0x24476b);
  const boatRuns = [
    { b: boatA, from: 0, to: T0(1), x: t => -40 + 9 * t, z: 5 },
    { b: boatB, from: T0(2), to: T0(3), x: t => -28 + 7.5 * Math.min(t - T0(2), 2.4) - 0 * t, z: 4 },
    { b: boatB, from: T0(12), to: T0(13), x: t => -30 + 9 * (t - T0(12)), z: 3.5 },
    { b: boatC, from: T0(16), to: T0(17), x: t => -45 + 8 * (t - T0(16)), z: 4 },
    { b: boatD, from: T0(17), to: DUR + 1, x: t => -40 + 5 * (t - T0(17)), z: 5 },
  ];
  on(t => {
    [boatA, boatB, boatC, boatD].forEach(b => (b.visible = false));
    boatRuns.forEach((r, n) => { if (t >= r.from && t < r.to) { r.b.visible = true; r.b.position.set(r.x(t), Math.sin(t * 2 + n) * 0.05, r.z); r.b.rotation.x = Math.sin(t * 1.7 + n) * 0.02; } });
  });
  // commuters crossing the deck (S9)
  const commuters = [];
  for (let n = 0; n < 12; n++) commuters.push({ p: kit.person(scene, [0, 0, 0]), x: -1.6 + (n % 4) * 1.05, z0: n * 2.3, v: (n % 2 ? 1 : -1) * 1.5 });

  // ---------------- Gus gag props (S15) on the north promenade ----------------
  const gag = new THREE.Group(); gag.position.set(GX, QY + 0.02, GZ); scene.add(gag);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24), kit.mat(0x6fb3d2, { roughness: 0.2 })); puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1.4, 0.8, 1); puddle.position.y = 0.01; gag.add(puddle);
  const mini = new THREE.Group(); mini.position.set(-1.05, 0.08, 0); gag.add(mini);
  const mA = new THREE.Group(); mini.add(mA); kit.box(mA, [0.7, 0.05, 0.28], 0xd9a066, [0.35, 0, 0], { center: true });
  const mB = new THREE.Group(); mB.position.x = 0.7; mA.add(mB); kit.box(mB, [0.7, 0.05, 0.28], 0xd9a066, [0.35, 0, 0], { center: true });
  const mC = new THREE.Group(); mC.position.x = 0.7; mB.add(mC); kit.box(mC, [0.7, 0.05, 0.28], 0xd9a066, [0.35, 0, 0], { center: true });
  const string = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.015, 0xffffff);
  const miniTip = new THREE.Object3D(); miniTip.position.set(0.7, 0.03, 0); mC.add(miniTip);
  const duck = new THREE.Group(); gag.add(duck);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), kit.mat(0xffd84a)); b.scale.set(1.3, 0.85, 1); b.position.y = 0.12; duck.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), kit.mat(0xffd84a)); h.position.set(0.15, 0.28, 0); duck.add(h);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), kit.mat(0xff8a2b)); bk.rotation.z = -Math.PI / 2; bk.position.set(0.28, 0.27, 0); duck.add(bk);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), kit.mat(0x111111)); e.position.set(0.21, 0.31, s * 0.06); duck.add(e); } }
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const gusEnd = kit.pigeon(scene, 1.0); gusEnd.visible = false;
  const bubDuck = kit.bubble(scene, 'Open up!', [0, 0, 0], 0.55); bubDuck.visible = false;
  const bubUh = kit.bubble(scene, 'Uh oh...', [0, 0, 0], 2.2); bubUh.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9); bubNext.visible = false;
  const splash = []; for (let n = 0; n < 16; n++) { const m = kit.box(scene, [0.3, 0.3, 0.3], 0xe8f4fa, [0, 0, 0], { center: true }); m.visible = false; splash.push(m); }

  // ---------------- HUD labels ----------------
  const huds = [];
  const H = (text, t0, t1, ny, frac = 0.06, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; huds.push({ s, t0, t1, nx: 0, ny, frac: frac * 1.9 }); return s; };
  const TOP = 1.0, LOW = 0.7;
  H('KIEL HARBOUR', T0(0) + 0.3, T1(0), TOP);
  H('25.5 m', at(/twenty/i, 1, 2.5), T1(1), TOP, 0.075);
  H('TOO TALL', at(/mast/i, 2, 2.0), T1(2), TOP, 0.065, { color: '#ff4a2e', stroke: '#ffffff' });
  H('BLOCKS THE VIEW', T0(3) + 2.4, T1(3), TOP, 0.055);
  H('NO ROOM', at(/circle/i, 4, 2.5), T1(4), TOP, 0.07, { color: '#ff4a2e', stroke: '#ffffff' });
  H('3 SECTIONS', at(/three/i, 5, 2.0), T1(5), TOP, 0.065);
  H('2 HINGES', at(/hinges/i, 5, 3.0), T1(5), LOW, 0.055);
  H('FOLDING RULER', at(/ruler/i, 6, 2.0), T1(6), TOP, 0.06);
  H('FLOPPY!', at(/sags/i, 7, 2.0), T1(7), TOP, 0.07, { color: '#ff4a2e', stroke: '#ffffff' });
  H('PORTAL MASTS', at(/masts/i, 8, 1.5), T1(8), TOP, 0.06);
  H('STEEL CABLES', at(/cables/i, 8, 3.0), T1(8), LOW, 0.055);
  H('STIFF', T0(9) + 1.2, T1(9), TOP, 0.075);
  H('WINCHES', at(/winches/i, 10, 1.0), T1(10), TOP, 0.07);
  H('N', at(/letter/i, 11, 3.5), T1(11), TOP, 0.12, { color: '#f2c14e', stroke: '#222222' });
  H('~2 MIN', at(/minutes/i, 12, 1.0), T1(12), TOP, 0.07);
  H('22 m GAP', at(/gap/i, 12, 3.0), T1(12), LOW, 0.06);
  H('SELF-FOLDING RAILINGS', T0(13) + 0.8, T1(13), TOP, 0.045);
  H('TIGHT TOLERANCES', at(/length/i, 14, 2.0), T1(14), TOP, 0.05, { color: '#ff4a2e', stroke: '#ffffff' });
  H('OPENED 1997', at(/nineteen/i, 16, 2.5), T1(16), TOP, 0.065);
  H('12× A DAY', at(/twelve/i, 16, 5.0), T1(16), LOW, 0.06);
  H('HOERN BRIDGE', T0(17) + 0.4, T0(18), 1.05, 0.08);
  H('Kiel · 1997', T0(17) + 0.9, T0(18), 0.74, 0.05);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const tmp = new THREE.Vector3();
  const wpos = o => o.getWorldPosition(new THREE.Vector3());
  const applyPose = p => {
    rootG.rotation.y = p.swing * D2R;
    segA.rotation.x = -p.a * D2R; h1.rotation.x = -(p.b - p.a) * D2R; h2.rotation.x = -(p.c - p.b) * D2R;
    rootG.updateMatrixWorld(true);
  };
  // world point on the deck for a given pose: section idx, distance along it, height above deck
  const deckPt = (p, idx, d, y = 0) => { applyPose(p); const g = [segA, h1, h2][idx]; return g.localToWorld(V3(0, y, d)); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const p = pose(t); applyPose(p);
    // deck drops in during S1
    const drop = t < T0(1) ? 0 : prog(t, T0(1) + 0.4, 0.8, ease.in);
    rootG.visible = t >= T0(1) + 0.4;
    rootG.position.y = QY - 0.05 + 9 * (1 - drop);
    // hinges visible from S5
    const hv = t >= T0(5) + 0.6;
    hinges[1].visible = hinges[2].visible = hv;
    hingeMat.emissiveIntensity = t >= T0(5) && t < T0(6) ? 0.6 + 0.5 * Math.sin((t - T0(5)) * 7) : 0;
    // split gap: sections slide slightly apart at the reveal, then close up
    const gap = t >= T0(5) && t < T0(6) ? 0.5 * Math.sin(prog(t, T0(5) + 0.6, 2.4) * Math.PI) : 0;
    h1.position.z = SL + gap; h2.position.z = SL + gap;
    // masts + cables from S8
    const mk = prog(t, at(/masts/i, 8, 1.2), 0.7, ease.back);
    [mast1, mast2].forEach(m => { m.visible = t >= at(/masts/i, 8, 1.2); m.scale.set(1, Math.max(0.01, mk), 1); });
    mastMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? 0.35 * Math.max(0, Math.sin((t - T0(8)) * 5)) : 0;
    const ck = prog(t, at(/cables/i, 8, 2.6), 1.0, ease.out);
    rootG.updateMatrixWorld(true);
    cables.forEach((c, n) => {
      const vis = t >= at(/cables/i, 8, 2.6);
      [c.c1, c.c2, c.c3, c.c4].forEach(r => (r.visible = vis));
      if (!vis) return;
      const A = anchors[n], M1 = wpos(mastTops[0][n]), M2 = wpos(mastTops[1][n]), TP = wpos(tipPts[n]), H2 = wpos(h2Pts[n]);
      setRod(c.c1, A, A.clone().lerp(M1, ck)); setRod(c.c2, M1, M1.clone().lerp(H2, ck)); setRod(c.c3, M1, M1.clone().lerp(M2, ck)); setRod(c.c4, M2, M2.clone().lerp(TP, ck));
    });
    hotCableMat.emissiveIntensity = t >= T0(14) && t < T0(15) ? 0.4 + 0.6 * prog(t, T0(14) + 0.5, 2.5) * (0.7 + 0.3 * Math.sin(t * 12)) : 0;
    steelMat.emissiveIntensity = t >= T0(7) + 1.5 && t < T0(8) ? 0.35 * Math.max(0, Math.sin((t - T0(7)) * 8)) : 0;
    // railings lean in while folding
    const fk = t >= T0(9) ? foldK(t) : 0;
    rails.forEach(r => { r.rg.rotation.z = -r.s * 0.55 * Math.sin(Math.min(1, fk) * Math.PI) * (r.idx === 1 ? 1 : 0.7); });
    // winch drums spin with the fold rate (and during S10)
    const rate = (foldK(t + 0.05) - foldK(t - 0.05)) / 0.1;
    drums.forEach(d => (d.rotation.x = -(foldK(t) * 14 + (t >= T0(10) ? Math.min(t - T0(10), 4) * 3.5 + Math.max(0, t - T0(10) - 4) * 0.6 : 0))));
    // swing ring S4
    ring.visible = t >= T0(4) + 1.2 && t < T0(5);
    if (ring.visible) { const k = prog(t, T0(4) + 1.2, 0.8, ease.out); ring.scale.set(k, k, 1); ring.material.opacity = 0.55 + 0.35 * Math.sin(t * 9); }
    kiosk.position.y = QY + (ring.visible ? Math.abs(Math.sin(t * 14)) * 0.12 : 0);
    // ruler S6
    ruler.visible = t >= T0(6) && t < T0(7);
    if (ruler.visible) {
      const k = 0.5 - 0.5 * Math.cos(prog(t, T0(6) + 0.2, T1(6) - T0(6) - 0.2) * Math.PI * 2.4);
      rSeg[0].rotation.z = 0.15; rSeg[1].rotation.z = -2.9 * k; rSeg[2].rotation.z = 2.9 * k;
      rSeg[0].rotation.z = 0.15 + 1.25 * k;
      kit.popScale(ruler, prog(t, T0(6), 0.4, ease.back) * 1.0);
    }
    // sag splash S7
    const sp = t >= T0(7) + 2.1 && t < T0(7) + 3.4;
    splash.forEach((m, n) => { m.visible = sp; if (sp) { const u = (t - T0(7) - 2.1), a = n * 2.4; m.position.set(Math.cos(a) * (2 + u * 3), 0.2 + u * (5 - n % 4) - 5 * u * u, HW * 0 + Math.sin(a) * (1.5 + u * 2)); } });
    // meter S14
    meter.visible = t >= T0(14) && t < T0(15);
    if (meter.visible) { const k = prog(t, T0(14) + 0.4, 2.6, ease.in); meterBar.scale.y = 0.2 + 2.8 * k; meterBar.material.color.setHex(k > 0.6 ? 0xff3a2a : 0x6cc3a0); meterBar.material.emissive.setHex(k > 0.6 ? 0xff3a2a : 0x6cc3a0); }
    // commuters S9 (+ S16 crowd on the deck before it folds)
    const cOn = (t >= T0(9) + 0.8 && t < T0(10)) || (t >= T0(16) + 2.2 && t < T0(16) + 3.6);
    commuters.forEach(c => { c.p.visible = cOn; if (cOn) { const u = ((c.z0 + c.v * t) % (3 * SL - 1) + 3 * SL - 1) % (3 * SL - 1); const idx = Math.min(2, Math.floor(u / SL)); const q = deckPt(pose(t), idx, u - idx * SL + 0.5, 0.05); c.p.position.set(c.x, q.y + Math.abs(Math.sin(t * 7 + c.z0)) * 0.05, q.z); } });
    applyPose(p);

    // Gus gag S15
    const gOn = t >= T0(15) - 0.05 && t < T0(16);
    gag.visible = t >= T0(15) - 0.05 && t < T0(17);
    string.visible = gOn;
    const mk2 = t < T0(15) + 2.6 ? 0 : prog(t, T0(15) + 2.6, 1.0, ease.inOut);
    mA.rotation.z = 1.36 * mk2; mB.rotation.z = -2.88 * mk2; mC.rotation.z = 2.88 * mk2;
    duck.position.set(lerp(-0.2, 0.0, 0), 0, lerp(-1.6, -0.35, prog(t, T0(15) + 0.4, 1.6, ease.out)) + (mk2 > 0.9 ? -1.2 * prog(t, T0(15) + 3.7, 1.6) * -1 : 0));
    duck.rotation.y = Math.PI / 2 + (mk2 > 0.9 ? Math.PI : 0) * 0 ;
    duck.rotation.y = -Math.PI / 2;
    if (mk2 > 0.9) duck.position.z = -0.35 + 1.4 * prog(t, T0(15) + 3.7, 1.6);
    duck.position.y = Math.sin(t * 5) * 0.015;
    gus.visible = gOn;
    if (gOn) {
      const tug = mk2 > 0 && mk2 < 1 ? 1 : 0;
      gus.position.set(GX - 1.55 - 0.25 * mk2, QY + 0.02, GZ + 0.2);
      gus.rotation.set(0, -0.35, -0.25 * tug * (0.6 + 0.4 * Math.sin(t * 18)));
      gus.userData.flap(t, tug > 0 && Math.sin(t * 3) > 0.3);
      gag.updateMatrixWorld(true); gus.updateMatrixWorld(true);
      const beak = gus.localToWorld(V3(0.98, 1.17, 0));
      setRod(string, beak, wpos(miniTip));
    }
    bubDuck.visible = t >= T0(15) + 1.6 && t < T0(15) + 3.4;
    if (bubDuck.visible) { bubDuck.position.copy(wpos(duck)).add(V3(0.15, 0.45, 0)); pop(bubDuck, t, T0(15) + 1.6); }
    bubUh.visible = t >= T0(2) + 2.0 && t < T0(3);
    if (bubUh.visible) { bubUh.position.copy(boatB.position).add(V3(1, 7.5, 0)); pop(bubUh, t, T0(2) + 2.0); }
    // Gus finale S18
    const eOn = t >= T0(18) - 0.2;
    gusEnd.visible = eOn;
    if (eOn) {
      const fl = prog(t, T0(18) - 0.2, 0.9, ease.out);
      gusEnd.position.set(lerp(0, 7, fl), QY + 0.02 + 3 * (1 - fl) + (fl > 0.99 ? 0.18 * Math.max(0, Math.sin((t - T0(18)) * 7)) : 0), -HW - 2.3);
      gusEnd.rotation.set(0, -aEnd(t) - 0.5 + Math.sin(t * 2.2) * 0.1 * fl, 0);
      gusEnd.userData.flap(t, fl < 0.97);
    }
    bubNext.visible = t >= T0(18) + 0.6;
    if (bubNext.visible) { const ua = aEnd(t); bubNext.position.copy(gusEnd.position).add(V3(Math.sin(ua) * 0.8, 1.15, -Math.cos(ua) * 0.8)); pop(bubNext, t, T0(18) + 0.6); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const cutTo = (t, from, to, o = {}) => dir.add({ t0: t, from: { pos: from[0], look: from[1] }, to: { pos: to[0], look: to[1] }, ...o });
  // S0 hook: fast low skim along the north quay, past moored masts and walkers, towards the gap
  dir.follow(0, (t, u) => { const x = lerp(-120, -30, ease.out(u) * 0.4 + u * 0.6); return { pos: [x, 3.3 + 2.5 * ease.in(u), HW - 1.0 - 3 * ease.in(u)], look: [x + 20, 2.9 + u * 1.5, HW - 3.5 - 9 * ease.in(u)] }; });
  // S1 deck drops in
  dir.add({ t0: T0(1), orbit: { center: [0, QY, 0], radius: 17, radius2: 11, height: 7, height2: 3.5, a0: -0.7, a1: -1.6, lookY: 0.5 }, push: 0 });
  // S2 sailboat mast vs deck
  cutTo(T0(2), [[-20, 3, -4], [-8, 5, 4]], [[-13, 3.5, -5], [-8, 6, 4]], { push: 0.08, drift: 0.6 });
  // S3 drawbridge leaf towers over the quay
  cutTo(T0(3), [[16, 4, -HW - 15], [0, 12, -HW]], [[10, 3, -HW - 10], [0, 16, -HW]], { push: 0.1, drift: 0.6 });
  // S4 swing: high over the quay, ring hits the kiosk and crowd
  cutTo(T0(4), [[-30, 26, -HW - 30], [-4, QY, -HW + 4]], [[-16, 16, -HW - 20], [-6, QY, -HW]], { drift: 0.5 });
  // S5 three sections
  dir.add({ t0: T0(5), orbit: { center: [0, QY, 0], radius: 18, radius2: 11, height: 8, height2: 3.5, a0: -0.6, a1: -2.0, lookY: 0.5 }, push: 0 });
  // S6 ruler
  cutTo(T0(6), [[-13, 6, HW + 9], [-5, QY + 2, HW + 1]], [[-10, 4.5, HW + 7], [-5, QY + 2.5, HW]], { push: 0.1, drift: 0.7 });
  // S7 sag
  dir.follow(T0(7), (t, u) => ({ pos: [lerp(-15, -7, u), lerp(2.6, 1.7, u), lerp(8, -2, u)], look: [0, 0.9 - 0.3 * u, lerp(2, -1, u)] }));
  // S8 masts + cables
  dir.add({ t0: T0(8), orbit: { center: [0, QY + 3, -2], radius: 19, radius2: 12, height: 3, height2: 6, a0: -2.4, a1: -1.0, lookY: 0 }, push: 0 });
  // S9 commuters on the deck
  dir.follow(T0(9), (t, u) => { const z = lerp(HW + 4, -6, u); return { pos: [5.0, QY + 2.1 - 0.3 * u, z], look: [-0.3, QY + 1.3, z - 12] }; });
  // S10 winch close-up
  cutTo(T0(10), [[8, QY + 3.5, -HW - 14], [0, QY + 1.4, -HW - 7.5]], [[4.5, QY + 2.2, -HW - 10.5], [0, QY + 1.3, -HW - 7.5]], { push: 0.05, drift: 0.8 });
  // S11 the fold
  cutTo(T0(11), [[-15, QY + 3.0, -HW + 6], [0, QY + 4.2, -HW + 4]], [[-12.5, QY + 4.2, -HW + 4.8], [0, QY + 4.8, -HW + 3.5]], { push: 0, drift: 0.2 });
  // S12 boat through the gap
  dir.follow(T0(12), (t, u) => { const bx = -30 + 9 * (t - T0(12)); return { pos: [bx - 9, 4 + u, 3.5 + 8 - u * 2], look: [bx + 4, 4, 0] }; });
  // S13 railings close-up
  cutTo(T0(13), [[13, QY + 6, -HW + 8], [0, QY + 3, -HW + 4]], [[9.5, QY + 4.5, -HW + 7], [0, QY + 3.5, -HW + 4]], { push: 0.04, drift: 0.3 });
  // S14 cable + meter
  cutTo(T0(14), [[-8, QY + 3, -HW - 12], [-1, QY + 4, -HW - 4]], [[-6.5, QY + 2.5, -HW - 9.5], [0, QY + 5, -HW - 3]], { push: 0.06, drift: 0.6 });
  // S15 Gus gag (low, close)
  cutTo(T0(15), [[GX + 0.3, QY + 1.4, GZ - 3.4], [GX - 0.7, QY + 0.4, GZ + 0.1]], [[GX + 0.05, QY + 1.0, GZ - 2.4], [GX - 0.7, QY + 0.3, GZ + 0.1]], { push: 0.1, drift: 0.9 });
  // S16 finale: unfold + fold with crowds
  dir.add({ t0: T0(16), orbit: { center: [0, QY + 2, -2], radius: 30, radius2: 18, height: 10, height2: 5, a0: 1.0, a1: -0.7, lookY: 1 }, push: 0 });
  // S17 golden hero
  dir.add({ t0: T0(17), orbit: { center: [0, QY + 4, -HW + 3], radius: 24, radius2: 16, height: 5, height2: 3, a0: -0.6, a1: -1.6, lookY: 3 }, push: 0 });
  // S18 Gus close, moving toward him
  dir.follow(T0(18), (t, u) => { const g = gusEnd.position; const a = aEnd(t), r = 10.3 - u * 1.0, ly = QY + 0.6 + 0.3 * 0.83 * r; return { pos: [g.x + Math.cos(a) * r, QY + 2.2, g.z + Math.sin(a) * r], look: [g.x, ly, g.z] }; });
  dir.punch([at(/twenty/i, 1), at(/mast/i, 2), T0(5), at(/three/i, 5), at(/sags/i, 7), T0(10), at(/letter/i, 11), at(/minutes/i, 12), at(/twenty/i, 12), T0(15) + 1.6, at(/nineteen/i, 16), at(/twelve/i, 16), T0(17) + 0.4].map(t => ({ t, amount: 6 })));

  const base = dir.apply.bind(dir);
  dir.apply = t => {
    const i = base(t); camera.updateMatrixWorld();
    huds.forEach(h => { h.s.visible = t >= h.t0 && t < h.t1; if (h.s.visible) hud(camera, h.s, h.nx, h.ny, h.frac * Math.max(0.001, prog(t, h.t0, 0.35, ease.back)), 30); });
    [bubDuck, bubUh, bubNext].forEach(s => { if (s.visible) { s.updateMatrixWorld(); bandGuard(camera, s); } });
    return i;
  };

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(7) + 2.2, type: 'thud' }, { t: T0(11) + 3.8, type: 'thud' }, { t: T0(15) + 3.6, type: 'ding' },
    { t: T0(2) + 2.0, type: 'pop' }, { t: T0(15) + 1.6, type: 'pop' }, { t: T0(18) + 0.6, type: 'pop' }, { t: T0(17) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const upd = t => updaters.forEach(f => f(t));
  return { director: dir, update: upd, sfx };
}

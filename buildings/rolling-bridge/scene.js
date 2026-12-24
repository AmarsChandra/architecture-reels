// The Rolling Bridge (Paddington Basin) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { QY, HW, PX, DY, SEG, NS, POST, BW, withFollow, setRod, buildChain, narrowboat, office, stationShed } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D_ = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const DEG = Math.PI / 180;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: Paddington Basin. Basin along X (z -40..-14), inlet along +Z (x -HW..HW) ----------------
  kit.water(scene, [2 * HW + 0.2, 420], [0, 0, 196]); kit.water(scene, [800, 26.2], [0, 0, -27]);
  kit.plane(scene, [3000, 3000], 0x6fa0b5, [0, -4, 0]);
  const pave = 0xd6cdbd, wallC = 0xb3a691;
  const qbox = (x0, x1, z0, z1, c = pave) => kit.box(scene, [x1 - x0, QY + 3.5, z1 - z0], c, [(x0 + x1) / 2, -3.5, (z0 + z1) / 2]);
  qbox(-400, -HW, -14, 400);                // west quay
  qbox(HW, 400, 6, 400);                    // east quay north of the bridge
  qbox(HW, 400, -14, -6);                   // east quay south of the bridge
  qbox(14, 400, -6, 6);                     // east quay far part
  qbox(-400, 400, -400, -40);               // south bank of the basin
  // the cut-away block over the pump room (S16)
  const cutMat = kit.mat(pave, { unique: true, transparent: true, opacity: 1 });
  const cutBlock = kit.box(scene, [14 - HW, QY + 3.5, 12], 0, [(HW + 14) / 2, -3.5, 0], { material: cutMat });
  // quay edge copings
  for (const s of [-1, 1]) kit.box(scene, [0.5, 0.12, 54], 0xefe9dc, [s * (HW + 0.25), QY, 13]);
  kit.box(scene, [800, 0.12, 0.5], 0xefe9dc, [0, QY, -40.25]);
  // street furniture: lamps, trees, benches along the inlet
  for (const s of [-1, 1]) for (let z = -10; z <= 38; z += 8) {
    if (Math.abs(z) < 3) continue;
    if (Math.abs(z) > 8) { kit.rod(scene, [s * (HW + 1.2), QY, z], [s * (HW + 1.2), QY + 4, z], 0.07, 0x3a3f47); kit.box(scene, [0.5, 0.3, 0.5], 0xfff1c9, [s * (HW + 1.2), QY + 4, z]); }
    kit.tree(scene, [s * (HW + 6), QY, z + 4], 0.9);
    kit.box(scene, [0.6, 0.45, 1.8], 0x7a5a3e, [s * (HW + 2.6), QY, z + 2]);
  }
  for (let x = -60; x <= 60; x += 10) kit.tree(scene, [x + 5, QY, -45], 1.1);
  // offices around the inlet and basin
  const rO = rng(9);
  for (let z = -8; z < 60; z += 17) { office(kit, scene, [-HW - 16, z + 8], [16, 22 + rO() * 22, 15], 0 + (z & 3)); office(kit, scene, [HW + 22, z + 8], [16, 20 + rO() * 26, 15], 1 + (z & 3)); }
  for (let x = -90; x < 90; x += 22) office(kit, scene, [x, 30 + 42 + rO() * 10], [18, 24 + rO() * 30, 16], 2);
  for (let x = -150; x <= 150; x += 20) office(kit, scene, [x, -56], [14, 12 + rO() * 18, 12], 3 + (x & 1));
  kit.city(scene, [-420, 90, 420, 420], { seed: 31, minH: 12, maxH: 55, cell: 26, fill: 0.85 });
  kit.city(scene, [-420, -420, 420, -170], { seed: 32, minH: 10, maxH: 45, cell: 26, fill: 0.8 });
  stationShed(kit, scene, [0, -112]);

  // ripples (motion over flat water)
  const rR = rng(5), ripples = [];
  for (let n = 0; n < 330; n++) {
    const inInlet = n < 90;
    ripples.push({ m: kit.box(scene, [0.35, 0.05, 1.2 + rR() * 1.2], 0xe6f3fa, [0, 0.03, 0]), x: inInlet ? -HW + 0.4 + rR() * (2 * HW - 0.8) : -60 + rR() * 120, z0: rR() * 60, zr: inInlet ? [-14, 40] : [-40, -14], ph: rR() * 6, inInlet });
  }
  ripples.forEach(r => (r.m.castShadow = false));

  // moored narrowboats
  const moored = [];
  [[2.6, 36, 0x7a2f3a, 0xe8c24a], [2.6, 20, 0x24476b, 0xf0f0f0], [-30, -37.6, 0x2f5d43, 0xc8442f], [-14, -37.6, 0x5a3a6b, 0xe8c24a], [14, -37.6, 0x8a3b2a, 0x2f5d43], [30, -37.6, 0x24476b, 0xe86a5c]].forEach(([x, z, c, tr], n) => {
    const b = narrowboat(kit, scene, c, tr); b.position.set(x, 0, z); if (n >= 2) b.rotation.y = Math.PI / 2; moored.push(b);
  });
  // hero narrowboat
  const boat = narrowboat(kit, scene, 0x2f5d43, 0xc8442f);
  const BXX = -1.6;
  const wake = []; for (let n = 0; n < 10; n++) { const m = kit.box(scene, [0.5, 0.05, 1.6], 0xf2f8fb, [0, 0.04, 0]); m.castShadow = false; wake.push(m); }

  // quay walkers (office workers) and a crowd for S17
  const walkers = [];
  for (let n = 0; n < 46; n++) { const s = n % 2 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, 0, 0]), x: s * (HW + 1.9 + (n % 4) * 1.1), z0: n * 7.3, v: (n % 3 ? 1 : -1) * (1.2 + (n % 4) * 0.25) }); }
  const crowd = [...kit.crowd(scene, 40, [-HW - 9, -9, -HW - 0.8, 9], QY, 41), ...kit.crowd(scene, 36, [HW + 1.2, 3.2, HW + 9, 10], QY, 42), ...kit.crowd(scene, 30, [HW + 1.2, -10, HW + 9, -3.2], QY, 43)]
    .filter(p => { const bad = Math.abs(p.position.z) < 1.4 && p.position.x < -HW && p.position.x > -9; if (bad) p.parent.remove(p); return !bad; });
  crowd.forEach(p => (p.visible = false));
  // pedestrians crossing the flat bridge (S1, S9)
  const crossers = []; for (let n = 0; n < 4; n++) crossers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 3.3, v: n % 2 ? 1.3 : -1.3, z: n % 2 ? 0.35 : -0.35 });

  // ---------------- the naive rigid slab (S1-S6) ----------------
  const slab = new THREE.Group(); slab.position.set(PX, DY, 0); slab.rotation.order = 'YZX'; scene.add(slab);
  const slabIn = new THREE.Group(); slab.add(slabIn);
  kit.box(slabIn, [12, 0.14, 2 * BW], 0x9aa1a7, [-6, 0, 0], { metalness: 0.3, roughness: 0.5 });
  for (const z of [-BW, BW]) {
    kit.box(slabIn, [12, 0.3, 0.1], 0x7d858c, [-6, -0.28, z]);
    kit.rod(slabIn, [0, POST, z], [-12, POST, z], 0.04, 0x7d858c);
    for (let k = 0; k <= 12; k += 1.5) kit.rod(slabIn, [-k, 0, z], [-k, POST, z], 0.035, 0x7d858c);
  }
  const crack = kit.box(slabIn, [0.12, 0.2, 2 * BW + 0.1], 0xff3b1f, [-6, 0.02, 0], { unique: true, emissive: 0xff3b1f, emissiveIntensity: 1 }); crack.visible = false;
  // west landing
  kit.box(scene, [3, 0.25, 2 * BW + 0.4], 0xcfc6b5, [-PX - 9, QY - 0.15, 0]);

  // ---------------- the rolling bridge ----------------
  const CH = buildChain(kit); const root = CH.root; scene.add(root);
  const segs = CH.segs;

  // splash for the sag beat
  const splash = []; for (let n = 0; n < 14; n++) splash.push({ m: kit.box(scene, [0.18, 0.18, 0.18], 0xeaf6fb, [0, 0, 0], { center: true }), v: V3(Math.sin(n * 2.3) * 1.6, 2.5 + (n % 4) * 0.7, Math.cos(n * 1.9) * 1.6) });

  // pump room under the east bank (S16)
  const pump = new THREE.Group(); scene.add(pump); pump.visible = false;
  kit.box(pump, [9, 0.2, 10], 0x8d9399, [9, -3.4, 0]);
  kit.box(pump, [9, 3.2, 0.2], 0xa7adb3, [9, -3.4, -5]);
  const pumpMat = kit.mat(0x3d7fc4, { unique: true, emissive: 0x3d9bff, emissiveIntensity: 0 });
  const pumps = [];
  for (const z of [-2, 0.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 16), pumpMat); c.position.set(9.5, -2.4, z); c.castShadow = true; pump.add(c); pumps.push(c); kit.box(pump, [1.6, 0.3, 1.6], 0x555b61, [9.5, -3.3, z]); }
  kit.box(pump, [2.4, 2.0, 1.6], 0xf2b632, [12, -3.3, 2.6]);
  const pipeA = V3(9.5, -1.6, -2), pipeB = V3(PX + 0.4, -1.2, 0), pipeC = V3(PX + 0.4, DY - 0.3, 0);
  const pipeMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const pipes = [[pipeA, pipeB], [pipeB, pipeC], [V3(9.5, -1.6, 0.6), pipeB]].map(([a, b]) => kit.rod(pump, a.toArray(), b.toArray(), 0.12, 0, { material: pipeMat }));
  const oil = []; for (let n = 0; n < 10; n++) oil.push(kit.box(pump, [0.3, 0.3, 0.3], 0xffd84a, [0, 0, 0], { center: true, emissive: 0xffc400, emissiveIntensity: 0.8 }));

  // ---------------- labels ----------------
  const L_ = (txt, h, o = {}) => { const l = kit.label(scene, txt, [0, 0, 0], h, { depthTest: false, ...o }); l.visible = false; return l; };
  const B_ = (txt, h) => { const b = kit.bubble(scene, txt, [0, 0, 0], h); b.visible = false; b.material.depthTest = false; return b; };
  const lbl12 = L_('12 m', 1.3), dim12 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0xffffff); dim12.visible = false;
  const honk = B_('HONK!', 1.1);
  const lblRigid = L_('ONE RIGID SLAB', 0.9);
  const wall = B_("That's a wall!", 0.7), warn = L_('!', 2.2, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl8 = L_('8 SECTIONS', 1.0);
  const splosh = B_('SPLOSH!', 0.9);
  const lbl14 = L_('14 RAMS', 0.55);
  const lblOct = L_('OCTAGON', 1.0);
  const lblHalf = L_('½ THE INLET', 0.8);
  const hey = B_('Hey!', 0.55);
  const lblPump = L_('PUMP ROOM', 1.2);
  const lbl2004 = L_('2004', 1.8), lblFirst = L_("WORLD'S FIRST CURLING BRIDGE", 0.8), lblFri = L_('FRIDAYS · 12:00', 1.1);
  const title = L_('THE ROLLING BRIDGE', 1.5), sub = L_('Paddington Basin · London', 0.8);
  const next = B_('Next?', 0.85);

  // Gus: rides section 8 in the gag; a second Gus pops out of the octagon at the end
  const gus = kit.pigeon(segs[NS - 1], 0.42); gus.visible = false;
  const gus2 = kit.pigeon(scene, 0.42); gus2.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const t12 = at(/^(12|twelve)/i) ?? T0(1) + 2.2, tHalf1 = at(/^half/i, T0(5)) ?? T0(5) + 5, t8 = at(/^eight/i) ?? T0(7) + 2;
  const t14 = at(/^(14|fourteen)/i) ?? T0(10) + 0.3, tOct = at(/^octagon/i) ?? T0(13) + 4.3, tHalf2 = at(/^half/i, T0(14)) ?? T0(14) + 1.2;
  const tBurrito = at(/^burrito/i) ?? T0(15) + 3.7, t2004 = at(/^2004/) ?? T0(17) + 1.9, tFirst = at(/^first/i, T0(17)) ?? T0(17) + 3.5, tFri = at(/^friday/i) ?? T0(17) + 7.1;
  const tBonk = T0(3) + 0.9;
  const segW = (i, x, y, z) => { root.updateMatrixWorld(true); return segs[i].localToWorld(V3(x, y, z)); };

  // curl angle per joint (degrees) — the star of the show
  const beta = t => {
    if (t < T0(11)) return 0;
    if (t < T0(12)) return 14 * prog(t, T0(11) + 0.4, D_(11) - 0.2, ease.inOut);
    if (t < T0(13)) return 14 + 4 * prog(t, T0(12), D_(12) + 0.1, ease.linear);
    if (t < T0(14)) return 18 + 27 * prog(t, T0(13) + 0.1, 4.0, ease.inOut);
    if (t < T0(15)) return 45 - 1.5 * Math.sin((t - T0(14)) * 1.6) ** 2;
    if (t < T0(16)) return 45 * prog(t, T0(15) + 0.9, 2.6, ease.inOut);
    if (t < T0(17)) return 45 * (1 - prog(t, T0(16) + 0.2, D_(16) - 0.1, ease.inOut));
    if (t < T0(18)) return 45 * prog(t, T0(17) + 1.2, 5.6, ease.inOut);
    if (t < T0(19)) return 45 - 22 * prog(t, T0(18), D_(18) + 0.1, ease.inOut);
    return 23 + 22 * prog(t, T0(19) - 0.05, 1.0, ease.out);
  };
  // sag (S8): free end flops toward the water
  const sag = t => (t >= T0(8) && t < T0(9) ? 8.5 * prog(t, T0(8) + 0.25, 1.3, ease.in) * (1 - prog(t, T1(8) - 0.5, 0.5)) : 0);
  const gap = t => (t >= T0(7) && t < T0(8) ? 0.45 * Math.sin(Math.PI * prog(t, T0(7) + 0.3, D_(7) - 0.4, ease.inOut)) : 0);
  // hero boat z (bow at +7)
  const boatZ = t => {
    if (t < tBonk) return lerp(-34, -8.6, t / tBonk);
    if (t < T0(14)) return -8.6 - 0.5 * Math.sin(Math.min(1, (t - tBonk) / 0.5) * Math.PI) - 0.9 * prog(t, tBonk + 0.4, 1.2);
    if (t < T0(15)) return lerp(-9.5, 10, prog(t, T0(14), D_(14) + 0.2, ease.linear));
    if (t >= T0(17) && t < T0(18)) return lerp(-22, 18, prog(t, T0(17) + 5.0, 3.8, ease.linear));
    return null;
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    sun.target.position.set(0, 0, 0);

    // ambient
    ripples.forEach(r => { const span = r.zr[1] - r.zr[0]; const z = r.zr[0] + (((r.z0 + t * (r.inInlet ? 0.6 : 1.2)) % span) + span) % span; r.m.position.set(r.x + Math.sin(t * 1.4 + r.ph) * 0.3, 0.03 + Math.sin(t * 2.6 + r.ph) * 0.02, z); r.m.scale.x = 0.5 + 0.8 * Math.abs(Math.sin(t * 1.1 + r.ph)); });
    moored.forEach((b, n) => { b.position.y = Math.sin(t * 1.5 + n) * 0.04; b.rotation.z = Math.sin(t * 1.1 + n) * 0.01; });
    walkers.forEach(w => { const z = -12 + (((w.z0 + w.v * t) % 52) + 52) % 52; const blocked = Math.abs(z) < 1.3 && w.x < 0 && w.x > -8.5; w.p.position.set(w.x, QY + Math.abs(Math.sin(t * 8 + w.z0)) * 0.08, z); w.p.visible = !blocked && !(t >= T0(17) && t < T0(19)); });
    crowd.forEach((p, n) => { p.visible = t >= T0(17) && t < T0(19); p.position.y = QY + Math.abs(Math.sin(t * 6 + n)) * 0.25 * (t > T0(17) + 1.5 ? 1 : 0.3); });

    // hero boat
    const bz = boatZ(t);
    boat.visible = bz != null;
    if (bz != null) {
      boat.position.set(BXX, Math.sin(t * 1.8) * 0.04, bz);
      const hit = t >= tBonk && t < tBonk + 1.2 ? Math.exp(-(t - tBonk) * 3) : 0;
      boat.rotation.x = 0.05 * hit * Math.sin((t - tBonk) * 18);
    }
    const moving = bz != null && (t < tBonk || (t >= T0(14) && t < T0(15)) || (t >= T0(17) + 5));
    wake.forEach((m, n) => { m.visible = moving; if (moving) { const k = ((t * 2 + n / wake.length) % 1); m.position.set(BXX + (n % 2 ? 1 : -1) * (0.9 + k * 1.6), 0.04, bz - 6.5 - k * 9); m.rotation.y = (n % 2 ? 1 : -1) * 0.35; m.scale.x = 1 - k * 0.6; } });

    // S1-S6 rigid slab
    const slabOn = t >= T0(1) && t < T0(7);
    slab.visible = slabOn;
    slabIn.scale.x = Math.max(0.001, prog(t, T0(1) + 0.1, 1.5, ease.out));
    const shake = t >= tBonk && t < tBonk + 1.0 ? Math.sin((t - tBonk) * 50) * 0.08 * (1 - (t - tBonk)) : 0;
    const lift = 78 * prog(t, T0(4) + 0.2, 1.5, ease.inOut) * (1 - prog(t, T0(6) - 0.1, 0.7, ease.in));
    const swing = t >= T0(4) && t < T0(5) ? -55 * Math.sin(Math.PI * prog(t, T0(4) + 1.8, D_(4) - 1.8, ease.inOut)) : 0;
    const sway = t >= T0(5) && t < T0(6) ? 3 * Math.sin((t - T0(5)) * 3.2) : 0;
    slab.rotation.set(shake * 0.4, (swing + sway * 1.5) * DEG, -(lift - Math.abs(sway)) * DEG);
    slab.position.y = DY + shake;
    crack.visible = t >= T0(5) + 3.6 && t < T0(6); if (crack.visible) crack.material.emissiveIntensity = 0.6 + 0.6 * Math.sin(t * 14);
    kit.growRod(dim12, t >= T0(1) + 1.2 && t < T0(2) ? prog(t, T0(1) + 1.2, 1.0) : 0);
    dim12.position.set(PX, DY + 1.9, BW + 0.2); dim12.rotation.set(0, 0, Math.PI / 2);
    show(lbl12, t, t12, T0(2)); lbl12.position.set(PX - 6, DY + 2.9, BW);
    show(honk, t, tBonk, T0(4)); honk.position.set(BXX + 0.6, 2.6, -2.5);
    show(lblRigid, t, T0(4) + 0.5, T0(5)); lblRigid.position.set(PX + 1.5, 9.2, 0);
    show(warn, t, tHalf1 - 0.2, T0(6)); warn.position.set(PX - 1.2, 14.2, 0);
    show(wall, t, T0(5) + 1.0, T0(6)); wall.position.set(-HW - 1.2, 3.0, -2.5);

    // the chain
    const chainOn = t >= T0(7);
    root.visible = chainOn;
    const b = beta(t), sg = sag(t), gp = gap(t);
    segs.forEach((g, i) => {
      g.rotation.z = -b * DEG + (i >= 1 ? sg * DEG * (i / 3) : 0);
      if (i > 0) g.position.x = -SEG - gp;
    });
    CH.hingeMat.emissiveIntensity = t >= T0(7) && t < T0(8) ? 0.8 + 0.5 * Math.sin(t * 9) : 0;
    root.updateMatrixWorld(true);
    CH.rams.forEach((r, n) => {
      r.barrel.visible = r.piston.visible = chainOn; if (!chainOn) return;
      const A = segs[r.i].localToWorld(V3(0, POST, r.z)), B = segs[r.i + 1].localToWorld(V3(0, POST, r.z));
      root.worldToLocal(A); root.worldToLocal(B);
      const d = B.clone().sub(A), len = d.length();
      setRod(r.barrel, A, A.clone().addScaledVector(d.normalize(), Math.min(len, SEG * 0.62)));
      setRod(r.piston, A, B);
    });
    // rams light up one by one (S10), then glow while curling
    const lit = t >= T0(10) && t < T0(11) ? Math.floor((t - T0(10) - 0.25) / 0.2) : -1;
    CH.ramMat.emissiveIntensity = t >= T0(10) && t < T0(11) ? clamp(lit / 13) * 0.9 : (t >= T0(11) && t < T0(14) ? 0.4 + 0.3 * Math.sin(t * 6) : 0);
    show(lbl8, t, t8, T0(8)); { const p = segW(4, -SEG / 2, 0, 0); lbl8.position.set(p.x, p.y + 2.6, p.z); }
    show(lbl14, t, t14, T0(11));
    // splash at the free end (S8)
    const endW = segW(NS - 1, -SEG, 0, 0), tSpl = T0(8) + 1.4;
    splash.forEach((s, n) => { const dt = t - tSpl; s.m.visible = dt > 0 && dt < 1.2 && t < T0(9); if (s.m.visible) s.m.position.set(endW.x + s.v.x * dt * 0.5, Math.max(0, 0.1 + s.v.y * dt - 6 * dt * dt), endW.z + s.v.z * dt * 0.5); });
    show(splosh, t, tSpl, T0(9)); splosh.position.set(endW.x + 0.5, 2.2, endW.z + 1.2);

    // crossers on the flat deck
    const crossOn = (t >= T0(1) + 1.5 && t < T0(2)) || (t >= T0(9) && t < T0(11));
    crossers.forEach(c => { c.p.visible = crossOn; if (crossOn) { const x = PX - 0.4 - (((c.x0 + c.v * t) % 11.2) + 11.2) % 11.2; c.p.position.set(x, DY + 0.06 + Math.abs(Math.sin(t * 8 + c.x0)) * 0.06, c.z); } });

    // octagon labels
    const octC = V3(PX + SEG / 2, DY + SEG * (1 + Math.SQRT2) / 2, 0);
    show(lblOct, t, tOct, T0(14)); lblOct.position.set(octC.x, octC.y + 3.0, 0);
    show(lblHalf, t, tHalf2, T0(15)); lblHalf.position.set(octC.x, octC.y + 2.6, 0);

    // Gus gag (S15): sunbathing on section 8, curled up inside
    gus.visible = t >= T0(15) && t < T0(16);
    if (gus.visible) { gus.position.set(-SEG * 0.55, 0.06, 0.1); gus.rotation.set(0, Math.PI * 0.85, 0); gus.userData.flap(t, false); }
    show(hey, t, tBurrito - 0.4, T0(16)); { const p = segW(NS - 1, -SEG * 0.55, 1.2, 0.1); hey.position.set(p.x, p.y, p.z + 0.2); }

    // S16 pump room x-ray
    const xr = t >= T0(16) && t < T0(17) ? prog(t, T0(16), 0.5) * (1 - prog(t, T1(16), 0.2)) : 0;
    cutMat.opacity = 1 - 0.8 * xr; cutMat.depthWrite = xr < 0.5; pump.visible = xr > 0.05;
    pumpMat.emissiveIntensity = 0.3 + 0.5 * Math.abs(Math.sin(t * 5));
    pumps.forEach((c, n) => (c.rotation.y = t * 6 + n));
    oil.forEach((o, n) => { const k = ((t * 0.6 + n / oil.length) % 1); const segK = k < 0.55 ? 0 : 1, kk = segK ? (k - 0.55) / 0.45 : k / 0.55; o.position.copy(segK ? pipeB.clone().lerp(pipeC, kk) : pipeA.clone().lerp(pipeB, kk)); });
    show(lblPump, t, T0(16) + 0.6, T0(17)); lblPump.position.set(10.5, 0.4, 0);

    // S17 opening day + Friday noon
    show(lbl2004, t, t2004, tFri - 0.2); lbl2004.position.set(0.5, 9.4, 0);
    show(lblFirst, t, tFirst, T0(18)); lblFirst.position.set(0.5, 7.0, 0);
    show(lblFri, t, tFri, T0(18)); lblFri.position.set(0.5, 9.4, 0);

    // S18 title, S19 Gus pops out
    show(title, t, T0(18) + 0.4, T0(19)); title.position.set(1.2, 8.2, 0);
    show(sub, t, T0(18) + 0.9, T0(19)); sub.position.set(1.2, 6.5, 0);
    gus2.visible = t >= T0(19) + 0.5;
    if (gus2.visible) { const k = prog(t, T0(19) + 0.5, 0.5, ease.back), top = octC.y + SEG * 1.207 + 0.12; gus2.position.set(octC.x, top - 0.6 + 0.6 * k + (t > T0(19) + 1.1 ? Math.abs(Math.sin((t - T0(19)) * 5)) * 0.25 : 0), 0); gus2.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.4, 0); gus2.userData.flap(t, t > T0(19) + 1.1 && t < T0(19) + 1.6); }
    show(next, t, T0(19) + 1.0, 1e9); next.position.set(octC.x + 0.2, octC.y + SEG * 1.207 + 1.0, 0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const octC = V3(PX + SEG / 2, DY + SEG * (1 + Math.SQRT2) / 2, 0);
  // S0 hook: ride alongside the narrowboat as it pushes into the basin
  dir.follow(0, (t, u) => { const z = boatZ(t), a = lerp(-1.0, 1.0, u), r = lerp(6.5, 8, u); return { pos: [BXX + Math.sin(a) * r, 2.0 + 1.2 * u, z + 4 + Math.cos(a) * r], look: [BXX, 1.1, z + 2.5] }; })
    .add({ t0: T0(1), from: { pos: [-7, 4.2, 13], look: [-1, 1.4, 0] }, to: { pos: [2, 3.4, 10], look: [0.5, 1.6, 0] }, drift: 0.25 })
    .follow(T0(2), (t, u) => { const z = boatZ(t); return { pos: [BXX + 3.0 - 1.2 * u, 1.9 + 0.4 * u, 5.5 - 1.5 * u], look: [BXX + 0.4, 1.2, Math.min(z + 6, -0.5)] }; })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 21, radius2: 17, height: 4, height2: 9, a0: 2.4, a1: 1.6, lookY: 4.5 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [PX, 0, 0], radius: 15, radius2: 11, height: 2.2, height2: 3.2, a0: -2.5, a1: -1.2, lookY: 6.5 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-9, 4.6, 7.5], look: [-3, 1.2, 0] }, to: { pos: [3.5, 4.0, 6.2], look: [1, 1.3, 0] }, drift: 0.15, push: 0.05 })
    .add({ t0: T0(8), from: { pos: [2.5, 1.3, 6.5], look: [-5.5, 0.6, 0] }, to: { pos: [0.5, 1.0, 5.2], look: [-6.5, 0.5, 0] }, drift: 0.15, push: 0.05 })
    .follow(T0(9), (t, u) => { const x = lerp(PX + 0.5, -5.5, ease.cruise(u)); return { pos: [x, DY + 2.1, 2.7], look: [x - 2.2, DY + 1.0, BW] }; })
    .follow(T0(11), (t, u) => { const p = segW(3, 0, POST, BW); return { pos: [p.x + 1.6 - 1.0 * u, p.y + 0.5 + 0.4 * u, p.z + 3.0 - 0.5 * u], look: [p.x, p.y - 0.3, p.z] }; })
    .add({ t0: T0(12), orbit: { center: [octC.x, 0, 0], radius: 11, radius2: 8.5, height: 3.0, height2: 4.2, a0: -0.25, a1: -0.95, lookY: 2.4 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [0.6, 3.4, 12.5], look: [3.0, 2.4, -0.5] }, to: { pos: [0.2, 3.1, 9.8], look: [3.2, 2.5, -0.5] }, drift: 0.12, push: 0 })
    .follow(T0(15), (t, u) => { const g = segW(NS - 1, -SEG * 0.55, 0.3, 0); return { pos: [g.x + 1.2 - 0.4 * u, g.y + 1.0 + 0.4 * u, 3.6 - 0.7 * u], look: [g.x, g.y, 0] }; })
    .add({ t0: T0(16), from: { pos: [14.5, 5.5, 7.5], look: [8.5, -2, 0] }, to: { pos: [11.2, 4.4, 6.4], look: [8.0, -2, 0] }, drift: 0.3, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0.5, 0, 0], radius: 18, radius2: 14, height: 4.5, height2: 7.5, a0: 1.05, a1: -0.55, lookY: 4.5 }, push: 0, ease: ease.linear })
    .add({ t0: T0(18), from: { pos: [-3.2, 3.3, 14], look: [1.5, 4.8, 0] }, to: { pos: [-1.6, 3.4, 10.5], look: [1.5, 5.0, 0] }, ease: ease.linear, drift: 0.3, push: 0 })
    .follow(T0(19), (t, u) => { const a = 0.5 - 1.0 * u, r = lerp(9.5, 7.5, u); return { pos: [octC.x + Math.sin(a) * r, octC.y + 2.6 + 0.4 * u, Math.cos(a) * r], look: [octC.x, octC.y + 1.6, 0] }; });

  // visibility checks for close shots
  const occ = []; root.traverse(x => x.isMesh && occ.push(x)); scene.updateMatrixWorld(true);
  console.error(`rolling-bridge: chain meshes ${occ.length}`);

  // punch-zooms on punchlines and numbers
  dir.punch([t12, tBonk, tHalf1, t8, T0(9), t14, T0(12), tOct, tHalf2, tBurrito, t2004, tFri, T0(18) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: tBonk, type: 'thud' }, { t: T0(8) + 1.4, type: 'thud' }, { t: T0(13) + 4.1, type: 'thud' }, { t: T0(15) + 3.4, type: 'thud' });
  [t12, T0(4) + 0.5, tHalf1, t8, t14, tOct, tHalf2, T0(16) + 0.6, t2004, tFirst, tFri, T0(19) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + 2.9, type: 'ding' }, { t: T0(18) + 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const people = [...walkers.map(w => w.p), ...crowd, ...crossers.map(c => c.p)];
  on(t => { dir.apply(t); const c = camera.position;
    if (lbl14.visible) { const f = new THREE.Vector3(); camera.getWorldDirection(f); lbl14.position.copy(c).addScaledVector(f, 4.0); lbl14.position.y += 0.9; }
    people.forEach(p => { if (p.visible && p.position.distanceTo(c) < (t >= T0(15) && t < T0(16) ? 14 : 6)) p.visible = false; }); });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

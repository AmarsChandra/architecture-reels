// Absolute Towers — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- world: Mississauga ----------------
  kit.plane(scene, [3000, 3000], 0xcdd1c9, [0, 0, 0]);
  kit.box(scene, [180, 0.12, 120], 0xd9d4c8, [30, 0, 0]);               // plaza
  kit.box(scene, [3000, 0.12, 30], 0x5d6168, [0, 0, 80]);
  for (let x = -1500; x < 1500; x += 12) for (const z of [74, 86]) kit.box(scene, [5, 0.14, 0.4], 0xffffff, [x, 0, z]);
  kit.box(scene, [3000, 0.2, 1.2], 0xbfc3c7, [0, 0.4, 80]);
  const cars = [];
  for (let n = 0; n < 50; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 31, v: d * (22 + (n % 5) * 4), z: 80 + d * (3 + (n % 3) * 4) }); }
  const rB = rng(61), boxes = [];
  // plain box towers (the suburb)
  for (let n = 0; n < 22; n++) {
    const x = -420 + rB() * 840, z = -320 + rB() * 300; if (Math.abs(x - 30) < 90 && z > -120) continue;
    const h = 60 + rB() * 90, w = 22 + rB() * 10;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [w, h, w], 0xb5bcc2, [0, 0, 0]); for (let y = 4; y < h; y += 6) kit.box(g, [w + 0.3, 0.5, w + 0.3], 0xe6e8ea, [0, y, 0]);
    boxes.push(g);
  }
  for (let n = 0; n < 16; n++) { const x = -300 + n * 40, h = 50 + rB() * 70; const g = new THREE.Group(); g.position.set(x, 0, 140 + rB() * 30); scene.add(g); kit.box(g, [24, h, 24], 0xbcc2c7, [0, 0, 0]); for (let y = 4; y < h; y += 6) kit.box(g, [24.3, 0.5, 24.3], 0xe6e8ea, [0, y, 0]); boxes.push(g); }
  kit.city(scene, [-900, -900, 900, -360], { seed: 62, minH: 8, maxH: 40, cell: 36, fill: 0.6 });
  kit.city(scene, [-900, 200, 900, 900], { seed: 63, minH: 6, maxH: 25, cell: 36, fill: 0.6 });
  const rT = rng(9);
  for (let n = 0; n < 60; n++) { const x = -120 + rT() * 300, z = 40 + rT() * 22; kit.tree(scene, [x, 0, z], 1.8 + rT()); }
  const plazaPeople = [];
  for (let n = 0; n < 40; n++) plazaPeople.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 7.3, z: 30 + (n % 6) * 2.5, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3) });
  const pointers = kit.crowd(scene, 16, [0, 22, 40, 30], 0, 13);
  const client = kit.person(scene, [-60, 0, 66], 1.1);
  const cBub = kit.bubble(scene, 'No more boxes!', [-60, 2.6, 66], 1.4); cBub.visible = false;
  const yawn = kit.bubble(scene, 'Yawn…', [-70, 90, -40], 14); yawn.visible = false;

  // competition models (S1)
  const comp = new THREE.Group(); comp.position.set(-70, 0, 12); scene.add(comp); comp.visible = false;
  kit.box(comp, [40, 1, 5], 0xf2efe8, [0, 0, 0]);
  const models = [];
  for (let n = 0; n < 7; n++) {
    const x = -17 + n * 5.6, g = new THREE.Group(); g.position.set(x, 1, 0); comp.add(g);
    if (n === 4) { for (let f = 0; f < 14; f++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.35, 20), kit.mat(0xffd84a, { emissive: 0xffaa00, emissiveIntensity: 0.4 })); m.scale.set(1.3, 1, 0.85); m.position.y = f * 0.4 + 0.2; m.rotation.y = f * 0.25; g.add(m); } }
    else kit.box(g, [1.6 + (n % 3) * 0.5, 3 + (n * 7 % 5), 1.6 + (n % 2) * 0.6], [0xc9ced2, 0xb0b8bf, 0xd8d2c6][n % 3], [0, 0, 0]);
    models.push(g);
  }
  const lblWin = kit.label(scene, 'WINNER', [-70 + 5.4, 12, 12], 3, { color: '#ffd84a' }); lblWin.visible = false;

  // ---------------- towers ----------------
  const glassGeo = new THREE.CylinderGeometry(1, 1, 1, 36); glassGeo.translate(0, 0.5, 0);
  const slabGeo = new THREE.CylinderGeometry(1, 1, 0.4, 36); slabGeo.translate(0, 0.2, 0);
  const glassMat = kit.mat(0x6f95b3, { unique: true, roughness: 0.15, metalness: 0.45, emissive: 0xff7a30, emissiveIntensity: 0 });
  const slabMat = kit.mat(0xf6f6f2, { unique: true, roughness: 0.5 });
  const railMat = kit.mat(0xdfe6ea, { unique: true, roughness: 0.3, metalness: 0.4 });
  const railGeo = new THREE.TorusGeometry(1, 0.012, 4, 48); railGeo.rotateX(Math.PI / 2);
  const makeTower = (NF, Htot, A, B, total, seed, cx, cz) => {
    const FH = Htot / NF, g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const r = rng(seed), inc = []; let sum = 0;
    for (let f = 0; f < NF; f++) { const v = 1 + 7 * (0.5 + 0.5 * Math.sin(f * 0.23 + seed)) * (0.6 + 0.4 * r()); inc.push(v); sum += v; }
    let acc = 0; const floors = [];
    for (let f = 0; f < NF; f++) {
      acc += inc[f] / sum * total;
      const s = 1 - 0.07 * Math.sin(Math.PI * f / (NF - 1)) + 0.03 * Math.sin(f * 0.4);
      const fg = new THREE.Group(); fg.position.y = f * FH; g.add(fg);
      const gl = new THREE.Mesh(glassGeo, glassMat); gl.scale.set(A * s, FH - 0.4, B * s); gl.position.y = 0.4; gl.castShadow = gl.receiveShadow = true;
      const sl = new THREE.Mesh(slabGeo, slabMat); sl.scale.set(A * s, 1, B * s); sl.castShadow = sl.receiveShadow = true;
      const bal = new THREE.Group(); fg.add(bal);
      const bs = new THREE.Mesh(slabGeo, slabMat); bs.scale.set(A * s * 1.16, 1, B * s * 1.2); bs.castShadow = bs.receiveShadow = true; bal.add(bs);
      const rail = new THREE.Mesh(railGeo, railMat); rail.scale.set(A * s * 1.16, 1, B * s * 1.2); rail.position.y = 1.4; bal.add(rail);
      fg.add(gl, sl);
      floors.push({ fg, bal, f, ang: acc * Math.PI / 180, y: f * FH, s });
    }
    const roof = new THREE.Mesh(slabGeo, slabMat); roof.scale.set(A * 0.95, 1, B * 0.95); floors[NF - 1].fg.add(roof); roof.position.y = FH;
    return { g, floors, FH, NF, Htot, A, B };
  };
  const TA = makeTower(56, 170, 21, 13.5, 209, 1.3, 0, 0);
  const TB = makeTower(50, 150, 20, 13, 200, 4.1, 62, -34);

  // overlays
  const lbl56 = kit.label(scene, '56 STOREYS', [0, 200, 0], 14); lbl56.visible = false;
  const lbl170 = kit.label(scene, '170 m', [42, 90, 10], 14); lbl170.visible = false;
  const dim170 = kit.rod(scene, [30, 0, 10], [30, 170, 10], 0.6, 0xffffff); dim170.visible = false;
  const lbl209 = kit.label(scene, '209°', [0, 205, 0], 26, { color: '#ffd84a' }); lbl209.visible = false;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(30, 0.8, 8, 64, Math.PI * 209 / 180), kit.mat(0xffd84a, { emissive: 0xffaa00, emissiveIntensity: 0.6 })); arc.rotation.x = Math.PI / 2; arc.position.y = 182; scene.add(arc); arc.visible = false;
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false })); sunBall.position.set(200, 260, -160); scene.add(sunBall); sunBall.visible = false;
  const lblHot = kit.label(scene, 'HOT!', [0, 120, 30], 16, { color: '#ff4a2e', stroke: '#ffffff' }); lblHot.visible = false;
  const heat = [], rH = rng(8);
  for (let n = 0; n < 26; n++) { const m = kit.box(scene, [0.6, 10, 0.6], 0xff8a3c, [0, 0, 0], { unique: true, transparent: true, opacity: 0.7 }); m.castShadow = false; heat.push({ m, a: rH() * 6.28, y0: rH() * 170, ph: rH() * 6 }); m.visible = false; }
  const rays = [];
  for (let n = 0; n < 8; n++) { const r = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.3, 0xffe066, { unique: true, emissive: 0xffc400, emissiveIntensity: 0.8 }); rays.push(r); r.visible = false; }
  const lblShade = kit.label(scene, 'SHADE', [0, 120, 34], 12, { color: '#ffd84a' }); lblShade.visible = false;
  const lblBal = kit.label(scene, 'WRAP-AROUND BALCONIES', [0, 196, 0], 10); lblBal.visible = false;
  const cloud = new THREE.Group(); scene.add(cloud);
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(8 + k % 2 * 3, 12, 8), kit.mat(0xffffff, { roughness: 1 })); m.position.set((k - 2) * 9, (k % 2) * 3, 0); m.scale.y = 0.6; cloud.add(m); }
  cloud.visible = false;
  const lblLonely = kit.label(scene, '…', [0, 190, 0], 20); lblLonely.visible = false;
  const lbl50 = kit.label(scene, '50 STOREYS', [62, 178, -34], 14); lbl50.visible = false;
  const lblM1 = kit.label(scene, 'THE MARILYN MONROE', [30, 216, -16], 14, { color: '#ff8fc8' }); lblM1.visible = false;
  const lblM2 = kit.label(scene, 'TOWERS', [30, 196, -16], 14, { color: '#ff8fc8' }); lblM2.visible = false;
  const trophy = new THREE.Group(); scene.add(trophy); trophy.visible = false;
  { const gm = kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 }); const cup = new THREE.Mesh(new THREE.CylinderGeometry(6, 2.5, 9, 24, 1, true), gm); cup.position.y = 10; trophy.add(cup); const st = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5, 12), gm); st.position.y = 3.5; trophy.add(st); const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 2, 24), gm); trophy.add(base); }
  const lblBest = kit.label(scene, 'BEST TALL BUILDING', [30, 196, -16], 11, { color: '#ffd84a' }); lblBest.visible = false;
  const lblAm = kit.label(scene, 'AMERICAS 2012', [30, 180, -16], 8); lblAm.visible = false;
  const confetti = [], rCf = rng(77), CC = [0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a, 0xf28a2f, 0xff8fc8];
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [1, 1, 0.12], CC[n % 6], [0, 0, 0], { center: true }); confetti.push({ m, x: -10 + rCf() * 80, z: -40 + rCf() * 40, y0: 170 + rCf() * 30, ph: rCf() * 6, v: 6 + rCf() * 6 }); m.visible = false; }
  const title = kit.label(scene, 'ABSOLUTE TOWERS', [30, 262, -16], 18); title.visible = false;
  const sub = kit.label(scene, 'Mississauga · 2012', [30, 238, -16], 9); sub.visible = false;

  // Gus on a balcony of tower A, floor GF
  const GF = 24, gfl = TA.floors[GF];
  const balPt = (a, k = 1.1) => { const lx = Math.cos(a) * TA.A * gfl.s * k, lz = Math.sin(a) * TA.B * gfl.s * k; const c = Math.cos(gfl.ang), s = Math.sin(gfl.ang); return new THREE.Vector3(lx * c + lz * s, gfl.y + 0.4, -lx * s + lz * c); };
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const again = kit.bubble(scene, '…again?', [0, 0, 0], 2.6); again.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  const ga = t => 1.2 + (t - T0(16)) / D(16) * Math.PI * 2.05;
  const FA = 1.0, fp = balPt(FA, 1.13);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    cars.forEach(c => { const x = -600 + (((c.x0 + c.v * t) % 1200) + 1200) % 1200; c.g.position.set(x, 0, c.z); });
    plazaPeople.forEach(w => { const x = -60 + (((w.x0 + w.v * t) % 180) + 180) % 180; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    pointers.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08; p.rotation.x = t >= T0(15) && t < T0(16) ? -0.25 : 0; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // S1 competition
    comp.visible = t >= T0(1) && t < T0(2);
    models.forEach((m, n) => { const k = prog(t, T0(1) + 0.2 + n * 0.2, 0.4, ease.back); m.scale.setScalar(Math.max(0.01, k)); if (n === 4) m.rotation.y = t * 1.5; });
    show(lblWin, t, T0(1) + 2.8, T0(2));

    // tower A: S2 stack, S6 rotate, S10 balconies, glass heat S8
    const rot = (f, n) => prog(t, T0(6) + 0.2 + f.f * (D(6) * 0.6 / n), 0.6, ease.inOut);
    TA.g.visible = t >= T0(2);
    TA.floors.forEach(f => {
      const td = T0(2) + 0.2 + f.f * (D(2) * 0.55 / 56), dk = prog(t, td, 0.25, ease.in);
      f.fg.visible = t >= td; f.fg.position.y = f.y + 18 * (1 - dk);
      f.fg.rotation.y = f.ang * rot(f, 56);
      const tb = T0(10) + 0.3 + f.f * (D(10) * 0.6 / 56); f.bal.visible = t >= tb; if (f.bal.visible) f.bal.scale.setScalar(Math.max(0.01, prog(t, tb, 0.35, ease.back)));
    });
    // tower B: S13 spin up
    TB.g.visible = t >= T0(13);
    TB.floors.forEach(f => {
      const td = T0(13) + 0.2 + f.f * (D(13) * 0.55 / 50), dk = prog(t, td, 0.3, ease.out);
      f.fg.visible = t >= td; f.fg.position.y = f.y; f.fg.rotation.y = f.ang + (1 - dk) * 3; f.fg.scale.setScalar(Math.max(0.01, dk)); f.bal.visible = true;
    });
    kit.growRod(dim170, t >= T0(2) + 1.5 && t < T0(3) ? prog(t, T0(2) + 1.5, 2) : 0);
    show(lbl56, t, at(/^56|fifty/, T0(2)) ?? T0(2) + 1.8, T0(3));
    show(lbl170, t, at(/^170|hundred/, T0(2)) ?? T0(2) + 3, T0(3));
    // S4 boxes + yawn
    boxes.forEach((g, n) => { const k = t >= T0(4) && t < T0(5) ? 1 + 0.08 * Math.max(0, Math.sin((t - T0(4)) * 6 - n)) : 1; g.scale.y = k; });
    show(yawn, t, T0(4) + 1.5, T0(5));
    // S7 209
    arc.visible = t >= T0(7) + 1.0 && t < T0(8); if (arc.visible) { arc.rotation.z = -t * 0.8; kit.popScale(arc, prog(t, T0(7) + 1.0, 0.5, ease.back)); }
    show(lbl209, t, at(/^209|hundred/, T0(7)) ?? T0(7) + 1.5, T0(8));
    // S8 heat
    sunBall.visible = t >= T0(8) && t < T0(12);
    const hot = t >= T0(8) && t < T0(10) ? prog(t, T0(8) + 0.6, 1.5) : 0;
    glassMat.emissiveIntensity = hot * 0.5;
    heat.forEach(h => { h.m.visible = t >= T0(8) + 0.5 && t < T0(9) + 0.5; const y = (h.y0 + t * 25) % 175; h.m.position.set(Math.cos(h.a) * 26 + Math.sin(t * 4 + h.ph), y, Math.sin(h.a) * 18); });
    show(lblHot, t, T0(8) + 1.8, T0(9));
    show(lblBal, t, T0(10) + 1.2, T0(11));
    // S11 rays to balcony edges
    rays.forEach((r, n) => {
      const ta = T0(11) + 0.3 + n * 0.15, k = prog(t, ta, 0.4); r.visible = t >= ta && t < T0(12);
      if (r.visible) { const f = TA.floors[14 + n * 4], a = 0.5; const lx = Math.cos(a) * TA.A * f.s * 1.16, lz = Math.sin(a) * TA.B * f.s * 1.2, c = Math.cos(f.ang), s = Math.sin(f.ang); const B = new THREE.Vector3(lx * c + lz * s, f.y + 0.4, -lx * s + lz * c), A = B.clone().add(new THREE.Vector3(60, 70, -40)), dv = B.clone().sub(A); r.position.copy(A); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize()); r.scale.y = dv.length() * k; }
    });
    show(lblShade, t, T0(11) + 1.5, T0(12));
    // S12 lonely cloud
    cloud.visible = t >= T0(12) && t < T0(13) + 0.5; cloud.position.set(-60 + (t - T0(12)) * 18, 150, -20);
    show(lbl50, t, at(/^50|fifty/, T0(13)) ?? T0(13) + 2, T0(14));
    // S15 nickname
    show(lblM1, t, at(/^marilyn|^maryland|^monroe/i, T0(15)) ?? T0(15) + 2.5, T0(16));
    show(lblM2, t, (at(/^marilyn|^maryland|^monroe/i, T0(15)) ?? T0(15) + 2.5) + 0.3, T0(16));

    // S16 Gus loops the balcony
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const a = ga(t), p = balPt(a), p2 = balPt(a + 0.05);
      gus.position.copy(p); gus.position.y += Math.abs(Math.sin(t * 10)) * 0.12; gus.lookAt(p2.x * 2 - p.x, p.y, p2.z * 2 - p.z); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, false);
    } else if (t >= T0(19) - 0.2) { gOn = true; gus.position.set(fp.x, fp.y + 1.5, fp.z); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    again.position.set(gus.position.x, gus.position.y + 3, gus.position.z); show(again, t, T0(16) + D(16) * 0.7, T0(17));
    next.position.set(fp.x, fp.y + 4.6, fp.z); show(next, t, T0(19) + 0.3, 1e9);

    // S17 trophy
    trophy.visible = t >= T0(17) + 0.3 && t < T0(18);
    if (trophy.visible) { trophy.position.set(30, 150, -16); trophy.rotation.y = t * 2.5; kit.popScale(trophy, prog(t, T0(17) + 0.3, 0.5, ease.back) * 1.6); }
    show(lblBest, t, at(/^best/, T0(17)) ?? T0(17) + 1.5, T0(18));
    show(lblAm, t, at(/^americas/i, T0(17)) ?? T0(17) + 3, T0(18));
    confetti.forEach(c => { c.m.visible = t >= T0(17) + 0.5 && t < T0(18); if (c.m.visible) { const k = t - T0(17) - 0.5; c.m.position.set(c.x + Math.sin(t * 2 + c.ph) * 2, c.y0 - c.v * k, c.z); c.m.rotation.set(t * 4 + c.ph, t * 3, 0); } });
    show(title, t, T0(18) + 0.6, T0(19));
    show(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-360, -66, k); return { pos: [x, lerp(10, 3.4, k), lerp(98, 74, k)], look: [x + lerp(60, 6, k), lerp(8, 2.4, k), lerp(70, 66, k)] }; })
    .add({ t0: T0(1), orbit: { center: [-70, 1, 12], radius: 20, radius2: 12, height: 5, height2: 3.5, a0: 0.9, a1: -1.2, lookY: 3 }, push: 0 })
    .follow(T0(2), (t, u) => { const h = 170 * prog(t, T0(2) + 0.2, D(2) * 0.55, ease.inOut), a = 0.2 + 1.4 * u, r = lerp(110, 190, u); return { pos: [Math.sin(a) * r, h * 0.5 + 12, Math.cos(a) * r], look: [0, h * 0.75, 0] }; })
    .add({ t0: T0(3), orbit: { center: [0, 170, 0], radius: 70, radius2: 55, height: -10, height2: 4, a0: 0.4, a1: 1.4, lookY: -8 }, push: 0 })
    .follow(T0(4), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-260, 80, k), lerp(22, 30, k), lerp(98, 90, k)], look: [lerp(-120, 20, k), 80, -40] }; })
    .add({ t0: T0(5), from: { pos: [70, 60, 80], look: [0, 90, 0] }, to: { pos: [60, 70, 66], look: [0, 95, 0] }, push: 0 })
    .follow(T0(6), (t, u) => { const h = lerp(20, 170, ease.inOut(u)), a = 0.4 + 1.6 * u; return { pos: [Math.sin(a) * 75, h + 10, Math.cos(a) * 75], look: [0, h, 0] }; })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 210, radius2: 160, height: 60, height2: 140, a0: -0.6, a1: 1.0, lookY: 130 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 80, radius2: 60, height: 50, height2: 110, a0: 2.0, a1: 0.2, lookY: 110 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [40, 98, 36], look: [0, 100, 0] }, to: { pos: [34, 104, 28], look: [0, 102, 0] }, push: 0 })
    .follow(T0(10), (t, u) => { const h = lerp(10, 170, prog(t, T0(10) + 0.3, D(10) * 0.65, ease.inOut)), a = 1.0 + 1.4 * u; return { pos: [Math.sin(a) * 55, h + 8, Math.cos(a) * 55], look: [0, h, 0] }; })
    .add({ t0: T0(11), orbit: { center: [0, 90, 0], radius: 60, radius2: 45, height: 30, height2: 10, a0: 0.2, a1: 1.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 240, radius2: 200, height: 40, height2: 70, a0: 2.4, a1: 1.6, lookY: 110 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [30, 0, -16], radius: 200, radius2: 160, height: 50, height2: 100, a0: 0.2, a1: 1.3, lookY: 100 }, push: 0 })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, 32, k), lerp(20, 120, k), lerp(80, -30, k)], look: [31, lerp(80, 150, k), -18] }; })
    .add({ t0: T0(15), from: { pos: [5, 70, 150], look: [30, 130, -16] }, to: { pos: [20, 100, 125], look: [30, 150, -16] }, push: 0 })
    .follow(T0(16), (t, u) => { const a = ga(t), p = balPt(a), o = balPt(a, 1.9); return { pos: [o.x, p.y + 4, o.z], look: [p.x, p.y + 0.8, p.z] }; })
    .add({ t0: T0(17), orbit: { center: [30, 150, -16], radius: 75, radius2: 55, height: 8, height2: 18, a0: 0.3, a1: 1.7, lookY: 6 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [30, 0, -16], radius: 105, radius2: 90, height: 25, height2: 60, a0: 1.2, a1: -0.4, lookY: 175 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [fp.x, fp.y + 1.5, fp.z], radius: 7.5, radius2: 5, height: 3.4, height2: 2.2, a0: FA - 0.6, a1: FA + 1.6, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(3), T0(5), T0(9), T0(14), at(/^56|fifty/, T0(2)), at(/^209|hundred/, T0(7)), at(/^50|fifty/, T0(13)), T0(1) + 2.8, T0(17) + 0.3, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let f = 0; f < 56; f += 8) sfx.push({ t: T0(2) + 0.45 + f * (D(2) * 0.55 / 56), type: 'thud' });
  [0.6, T0(1) + 2.8, T0(4) + 1.5, T0(8) + 1.8, T0(10) + 1.2, T0(11) + 1.5, T0(15) + 2.5, T0(16) + D(16) * 0.7, T0(18) + 0.6, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(17) + 0.3, type: 'ding' }, { t: T0(9) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

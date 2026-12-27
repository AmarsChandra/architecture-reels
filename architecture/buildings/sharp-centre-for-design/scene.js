// Sharp Centre for Design — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- dimensions ----------------
  const BX = 84, BZ = 31, BH = 9, YB = 26, CZ = -6;      // box size, underside height, centre z
  const FINAL = new THREE.Vector3(0, YB, CZ);

  // ---------------- world: McCaul Street + Grange Park ----------------
  kit.plane(scene, [3000, 3000], 0xcfcac0, [0, 0, 0]);
  const park = kit.plane(scene, [240, 120], 0x7fb35a, [0, 0.05, -82]);
  kit.box(scene, [3, 0.1, 110], 0xd9cfb8, [0, 0.06, -82]); kit.box(scene, [230, 0.1, 3], 0xd9cfb8, [0, 0.06, -70]);
  const rT = rng(17), trees = [];
  for (let n = 0; n < 70; n++) { const x = -110 + rT() * 220, z = -135 + rT() * 100; if (Math.abs(x) < 4 || Math.abs(z + 70) < 4) continue; trees.push(kit.tree(scene, [x, 0, z], 2.4 + rT() * 1.6)); }
  const parkPeople = [];
  for (let n = 0; n < 40; n++) parkPeople.push({ p: kit.person(scene, [0, 0, 0]), a: rT() * 6.28, r: 10 + rT() * 60, v: (rT() - 0.5) * 0.3, cz: -82 });
  kit.box(scene, [3000, 0.1, 14], 0x5d6168, [0, 0, 32]);
  for (let x = -1000; x < 1000; x += 12) kit.box(scene, [5, 0.12, 0.4], 0xffffff, [x, 0, 32]);
  kit.box(scene, [3000, 0.15, 5], 0xd8d3c8, [0, 0, 24]);
  const cars = [];
  for (let n = 0; n < 24; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 53, v: d * (12 + (n % 4) * 3), z: 32 + d * 3.2 }); }
  // Victorian row houses across the street
  const rH = rng(5);
  for (let x = -260; x < 260; x += 9) {
    const h = 8 + rH() * 3, c = [0xb5654a, 0xc98b5e, 0x9e5a47, 0xd8b48c][Math.floor(rH() * 4)];
    kit.box(scene, [8.6, h, 12], c, [x, 0, 46]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.2, 4, 4, 1), kit.mat(0x5b5450)); roof.rotation.y = Math.PI / 4; roof.scale.set(0.7, 1, 1); roof.position.set(x, h + 2, 46); scene.add(roof);
  }
  kit.city(scene, [-700, 60, 700, 700], { seed: 51, minH: 10, maxH: 50, cell: 32, fill: 0.7 });
  kit.city(scene, [-700, -500, -125, 22], { seed: 52, minH: 12, maxH: 60, cell: 32, fill: 0.7 });
  kit.city(scene, [125, -500, 700, 22], { seed: 53, minH: 12, maxH: 60, cell: 32, fill: 0.7 });
  kit.city(scene, [-125, -500, 125, -150], { seed: 54, minH: 20, maxH: 90, cell: 32, fill: 0.6 });
  // neighbouring campus buildings
  kit.box(scene, [40, 18, 40], 0xb9b2a6, [-85, 0, 0]); kit.box(scene, [40, 15, 40], 0xa9a29a, [85, 0, 0]);
  // the old campus building (brick)
  const old = new THREE.Group(); scene.add(old);
  kit.box(old, [30, 13, 18], 0xa4553f, [0, 0, 0]);
  kit.box(old, [31, 1, 19], 0xe0d6c4, [0, 13, 0]);
  for (let x = -12; x <= 12; x += 4) for (const y of [3, 8]) kit.box(old, [2, 2.6, 0.2], 0x3d4a57, [x, y, 9.05]);
  kit.box(old, [5, 4, 0.3], 0x5a3b2c, [0, 0, 9.1]);
  const students = kit.crowd(scene, 30, [-14, 12, 14, 20], 0, 9);
  const client = kit.person(scene, [3, 0, 18], 1.1);
  const cBub = kit.bubble(scene, 'We need more room!', [3, 2.5, 18], 1.4); cBub.visible = false;

  // ---------------- the box ----------------
  const boxG = new THREE.Group(); scene.add(boxG);
  const boxMat = kit.mat(0x8d9399, { unique: true, roughness: 0.6 });
  const boxM = new THREE.Mesh(new THREE.BoxGeometry(BX, BH, BZ), boxMat); boxM.position.y = BH / 2; boxM.castShadow = boxM.receiveShadow = true; boxG.add(boxM);
  // window strips
  for (const z of [BZ / 2 + 0.05, -BZ / 2 - 0.05]) kit.box(boxG, [BX - 6, 1.4, 0.1], 0x3d5a73, [0, 4, z], { center: false });
  // pixel cladding (instanced black squares, revealed in random order)
  const pix = [], rP = rng(23), C = 2.3;
  for (let i = 0; i < Math.floor(BX / C); i++) for (let j = 0; j < Math.floor(BH / C); j++) for (const sz of [1, -1]) if (rP() < 0.42) pix.push({ p: [-BX / 2 + C * (i + 0.5), C * (j + 0.5) + 0.3, sz * (BZ / 2 + 0.08)], r: [0, 0, 0] });
  for (let i = 0; i < Math.floor(BX / C); i++) for (let j = 0; j < Math.floor(BZ / C); j++) if (rP() < 0.4) pix.push({ p: [-BX / 2 + C * (i + 0.5), -0.08, -BZ / 2 + C * (j + 0.5)], r: [Math.PI / 2, 0, 0] });
  for (let j = 0; j < Math.floor(BZ / C); j++) for (let k = 0; k < Math.floor(BH / C); k++) for (const sx of [1, -1]) if (rP() < 0.42) pix.push({ p: [sx * (BX / 2 + 0.08), C * (k + 0.5) + 0.3, -BZ / 2 + C * (j + 0.5)], r: [0, Math.PI / 2, 0] });
  pix.forEach(q => (q.k = rP()));
  pix.sort((a, b) => a.k - b.k);
  const pixMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(C * 0.96, C * 0.96), new THREE.MeshStandardMaterial({ color: 0x151515, side: THREE.DoubleSide, roughness: 0.7 }), pix.length);
  boxG.add(pixMesh);
  const dummy = new THREE.Object3D();
  const setPix = k => {
    const n = Math.floor(k * pix.length);
    pix.forEach((q, i) => { const s = i < n ? Math.min(1, (k * pix.length - i) / 25) : 0.0001; dummy.position.set(...q.p); dummy.rotation.set(...q.r); dummy.scale.setScalar(Math.max(0.0001, s)); dummy.updateMatrix(); pixMesh.setMatrixAt(i, dummy.matrix); });
    pixMesh.instanceMatrix.needsUpdate = true; pixMesh.visible = n > 0;
  };
  setPix(0);
  // interior (x-ray, S14)
  const inside = new THREE.Group(); boxG.add(inside); inside.visible = false;
  kit.box(inside, [BX - 2, 0.3, BZ - 2], 0xe8e4dc, [0, 0.2, 0]);
  for (let n = 0; n < 12; n++) { const x = -36 + (n % 6) * 6, z = n < 6 ? 6 : 10; kit.rod(inside, [x, 0.5, z], [x, 2.4, z - 0.6], 0.08, 0x8a6a4a); kit.box(inside, [1.2, 0.9, 0.08], [0xffd84a, 0xff6a5a, 0x5ab0ff, 0x7ad37a][n % 4], [x, 1.6, z - 0.4], { center: true }); kit.person(inside, [x + 0.9, 0.5, z + 0.5], 1); }
  for (let s = 0; s < 6; s++) { kit.box(inside, [22, 0.6 + s * 0.5, 2], 0xb07a52, [16, 0.5, -10 + s * 2]); for (let k = 0; k < 7; k++) kit.person(inside, [7 + k * 3, 1.1 + s * 0.5, -10 + s * 2], 0.9); }
  kit.box(inside, [12, 6, 0.2], 0xffffff, [16, 1.5, -12.5]);

  // legs (unit rods placed each frame)
  const LEGC = [0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a, 0xf28a2f, 0x8e44ad];
  const legs = [], rL = rng(41);
  const XS = [-38, -30, -20, 20, 30, 38];
  XS.forEach((x, n) => {
    for (const s of [-1, 1]) {
      const top = new THREE.Vector3(x, YB, CZ + s * 11);
      const footV = new THREE.Vector3(x, 0, CZ + s * 11);
      const footS = new THREE.Vector3(x + (n < 3 ? -1 : 1) * (4 + rL() * 8) * (s > 0 ? 1 : 0.4), 0, CZ + s * (11 + 3 + rL() * 8) - (s < 0 ? 6 : 0));
      if (s < 0) footS.z = CZ - 26 - rL() * 6;
      const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 1.2, LEGC[(n * 2 + (s > 0)) % 6], { unique: true, emissive: 0xff2200, emissiveIntensity: 0 });
      const tipC = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.6, 10), kit.mat(0xe9c99a)); tipC.rotation.x = Math.PI; scene.add(tipC);
      legs.push({ m, top, footV, footS, tip: tipC, k: n * 2 + (s > 0) });
    }
  });
  const placeLeg = (L, foot, top, grow) => {
    const dv = top.clone().sub(foot), len = dv.length();
    L.m.position.copy(top); L.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().negate().normalize()); L.m.scale.y = Math.max(0.01, len * grow);
    const end = top.clone().addScaledVector(dv.clone().normalize(), -len * grow);
    L.tip.position.copy(end).addScaledVector(dv.clone().normalize(), 1.3); L.tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dv.clone().negate().normalize());
  };

  // overlays
  const noBubs = [[-30, 6, -60], [25, 6, -95], [0, 7, -80]].map(p => { const b = kit.bubble(scene, 'No!', p, 6); b.visible = false; return b; });
  const warn = kit.label(scene, '!', [70, 30, 10], 14, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const dim26 = kit.rod(scene, [BX / 2 + 8, 0, CZ + 18], [BX / 2 + 8, YB, CZ + 18], 0.4, 0xffffff); dim26.visible = false;
  const lbl26 = kit.label(scene, '26 m', [BX / 2 + 16, YB * 0.5, CZ + 18], 8); lbl26.visible = false;
  const lbl84 = kit.label(scene, '84 m', [0, YB + BH + 9, CZ + BZ / 2], 9); lbl84.visible = false;
  const lbl31 = kit.label(scene, '31 m', [BX / 2 + 4, YB + BH / 2 - 8, CZ], 7); lbl31.visible = false;
  const lbl12 = kit.label(scene, '12 LEGS', [0, YB + BH + 10, CZ], 10, { color: '#ffd84a' }); lbl12.visible = false;
  const lblBuck = kit.label(scene, 'BUCKLE!', [-30, YB + BH + 9, CZ + 11], 7, { color: '#ff4a2e', stroke: '#ffffff' }); lblBuck.visible = false;
  const lblTilt = kit.label(scene, 'TILTED = STRONGER', [0, YB + BH + 10, CZ], 8, { color: '#ffd84a' }); lblTilt.visible = false;
  const lblStudio = kit.label(scene, 'STUDIOS', [-24, YB + BH + 6, CZ + 8], 5); lblStudio.visible = false;
  const lblLect = kit.label(scene, 'LECTURE HALL', [16, YB + BH + 6, CZ - 10], 5); lblLect.visible = false;
  const arrows = [];
  for (let n = 0; n < 4; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 10), kit.mat(0xff5a3c)); c.rotation.x = Math.PI; scene.add(c); arrows.push(c); c.visible = false; }
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false;
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 1.2, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); d.rotation.x = Math.PI / 2; medal.add(d); kit.box(medal, [3, 8, 0.6], 0x2f6fe6, [-2, 6, 0]); kit.box(medal, [3, 8, 0.6], 0xe6392f, [2, 6, 0]); }
  const lblAward = kit.label(scene, 'INTERNATIONAL AWARD', [0, YB + BH + 34, CZ], 7, { color: '#ffd84a' }); lblAward.visible = false;
  const confetti = [], rCf = rng(77);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [0.8, 0.8, 0.1], LEGC[n % 6], [0, 0, 0], { center: true }); confetti.push({ m, x: -40 + rCf() * 80, z: CZ - 15 + rCf() * 30, y0: YB + 40 + rCf() * 20, ph: rCf() * 6, v: 4 + rCf() * 4 }); m.visible = false; }
  const title = kit.label(scene, 'SHARP CENTRE', [0, YB + BH + 40, CZ], 14); title.visible = false;
  const sub = kit.label(scene, 'for Design · Toronto · 2004', [0, YB + BH + 22, CZ], 6); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const chairs = kit.bubble(scene, 'Where are the chairs?', [0, 0, 0], 2.6); chairs.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  const GC = new THREE.Vector3(-30, 0, CZ - 14);
  const gusPos = t => { const u = t - T0(15); const a = -0.4 + u * 0.9; return new THREE.Vector3(GC.x + Math.cos(a) * 9, 0, GC.z + 4 + Math.sin(a) * 9); };
  const GT = new THREE.Vector3(BX / 2 - 3, YB + BH, CZ + BZ / 2 - 3);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); });
    parkPeople.forEach(w => { const a = w.a + w.v * t; w.p.position.set(Math.cos(a) * w.r, Math.abs(Math.sin(t * 8 + w.a)) * 0.1, w.cz + Math.sin(a) * w.r * 0.6); w.p.rotation.y = -a; });
    students.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // box path: S1 drop beside (no room), S3 over the park, S5 lift into place
    let p = FINAL.clone(), shake = 0;
    if (t < T0(1)) boxG.visible = false;
    else {
      boxG.visible = true;
      const NB = new THREE.Vector3(72, 14, CZ), PK = new THREE.Vector3(0, 9, -82);
      if (t < T0(3)) { const k = prog(t, T0(1) + 0.2, 1.0, ease.in); p.set(NB.x, lerp(90, NB.y, k), NB.z); shake = t > T0(1) + 1.2 ? 0.4 : 0; }
      else if (t < T0(5)) { const k = prog(t, T0(3) + 0.2, 1.8, ease.inOut); p.copy(NB).lerp(PK, k); }
      else { const k1 = prog(t, T0(5) + 0.2, 1.5, ease.inOut), k2 = prog(t, T0(5) + 1.5, 2.0, ease.inOut); p.set(0, lerp(9, YB + 6, k1), -82); p.lerp(FINAL, k2); }
    }
    // sag/wobble S7 (before legs)
    let rz = 0, dy = 0;
    if (t >= T0(7) && t < T0(9) + 0.5) { rz = 0.03 * Math.sin((t - T0(7)) * 5) * (t < T0(9) ? 1 : 0); dy = -2 * prog(t, T0(7) + 0.4, 2) * (1 - prog(t, T0(9) + 0.3, 0.3)); }
    boxG.position.set(p.x + Math.sin(t * 40) * shake, p.y + dy, p.z); boxG.rotation.z = rz;
    show(warn, t, T0(1) + 1.3, T0(3)); warn.position.set(p.x, p.y + 22, p.z);
    noBubs.forEach((b, n) => show(b, t, T0(3) + 1.6 + n * 0.4, T0(4)));
    kit.growRod(dim26, t >= T0(5) + 3 && t < T0(6) ? prog(t, T0(5) + 3, 1) : 0);
    show(lbl26, t, at(/^26|twenty/, T0(5)) ?? T0(5) + 2, T0(6));
    show(lbl84, t, at(/^84|eighty/, T0(6)) ?? T0(6) + 1.5, T0(7));
    show(lbl31, t, at(/^31|thirty/, T0(6)) ?? T0(6) + 3, T0(7));

    // legs: S9 shoot down; S10 buckle; S11 tilt
    const tilt = prog(t, T0(11) + 0.3, D(11) * 0.6, ease.inOut);
    legs.forEach(L => {
      const tl = T0(9) + 0.4 + L.k * (D(9) * 0.6 / 12), grow = prog(t, tl, 0.3, ease.out);
      const on = t >= tl; L.m.visible = L.tip.visible = on;
      if (!on) return;
      const foot = L.footV.clone().lerp(L.footS, tilt);
      const top = L.top.clone(); top.y += boxG.position.y - YB;
      placeLeg(L, foot, top, grow);
      const buck = L.k === 1 && t >= T0(10) && t < T0(11) ? prog(t, T0(10) + 0.5, 1.5) : 0;
      L.m.material.emissiveIntensity = buck * (0.5 + 0.3 * Math.sin(t * 12));
      if (buck > 0) { L.m.position.x += Math.sin(t * 15) * 0.6 * buck; }
    });
    show(lbl12, t, at(/^12|twelve/, T0(9)) ?? T0(9) + 1.5, T0(10));
    show(lblBuck, t, T0(10) + 1.2, T0(11));
    arrows.forEach((c, n) => { c.visible = t >= T0(10) + 0.4 && t < T0(11); c.position.set(-38 + n * 2.5 - 3.5, YB + BH + 6 - ((t * 12 + n * 3) % 8), CZ - 11); });
    show(lblTilt, t, T0(11) + 1.8, T0(12));

    // S13 pixels
    const white = t >= T0(13) + 1.2;
    boxMat.color.setHex(white ? 0xf4f4f2 : 0x8d9399);
    setPix(t < T0(13) + 1.4 ? 0 : prog(t, T0(13) + 1.4, D(13) * 0.65, ease.linear));
    // S14 x-ray
    const xr = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.4) : 0;
    setT(boxMat, xr > 0.01); boxMat.opacity = 1 - 0.8 * xr; boxMat.depthWrite = xr < 0.5;
    pixMesh.material.transparent = false; inside.visible = xr > 0.01; if (xr > 0.01) pixMesh.visible = false;
    show(lblStudio, t, T0(14) + 0.8, T0(15));
    show(lblLect, t, at(/^lecture/, T0(14)) ?? T0(14) + 1.8, T0(15));

    // S15 Gus searching
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) { gOn = true; const q = gusPos(t), q2 = gusPos(t + 0.05); gus.position.copy(q); gus.position.y = Math.abs(Math.sin(t * 10)) * 0.15; gus.lookAt(q2.x * 2 - q.x, 0, q2.z * 2 - q.z); gus.rotateY(-Math.PI / 2); gus.rotateY(Math.sin(t * 4) * 0.5); gus.userData.flap(t, false); }
    else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(GT); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    chairs.position.set(gus.position.x, 3.2, gus.position.z); show(chairs, t, T0(15) + 0.8, T0(16));
    next.position.set(GT.x, GT.y + 3.2, GT.z); show(next, t, T0(18) + 0.3, 1e9);

    // S16 medal + confetti
    medal.visible = t >= T0(16) + 0.4 && t < T0(17);
    if (medal.visible) { medal.position.set(0, YB + BH + 18, CZ); medal.rotation.y = t * 2.5; kit.popScale(medal, prog(t, T0(16) + 0.4, 0.5, ease.back)); }
    show(lblAward, t, at(/^international/, T0(16)) ?? T0(16) + 1.5, T0(17));
    confetti.forEach(c => { c.m.visible = t >= T0(16) + 0.6 && t < T0(17); if (c.m.visible) { const k = t - T0(16) - 0.6; c.m.position.set(c.x + Math.sin(t * 2 + c.ph) * 2, c.y0 - c.v * k, c.z); c.m.rotation.set(t * 4 + c.ph, t * 3, 0); } });
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-260, -6, k); return { pos: [x, lerp(9, 3.2, k), lerp(28, 30, k)], look: [x + lerp(50, 9, k), lerp(4, 2.2, k), lerp(26, 18, k)] }; })
    .add({ t0: T0(1), orbit: { center: [72, 0, CZ], radius: 95, radius2: 80, height: 30, height2: 22, a0: 0.2, a1: 1.1, lookY: 18 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [90, 22, 45], look: [72, 18, CZ] }, to: { pos: [84, 20, 36], look: [72, 18, CZ] }, push: 0.1, drift: 0.6 })
    .follow(T0(3), (t, u) => { const k = prog(t, T0(3) + 0.2, 1.8, ease.inOut), a = -0.3 + 1.2 * u; const cx = lerp(72, 0, k), cz = lerp(CZ, -82, k); return { pos: [cx + Math.sin(a) * 70, 8, cz + Math.cos(a) * 70], look: [cx, 8, cz] }; })
    .add({ t0: T0(4), from: { pos: [-40, 4, -40], look: [0, 10, -82] }, to: { pos: [-30, 3, -50], look: [0, 12, -82] }, push: 0 })
    .follow(T0(5), (t, u) => { const k2 = prog(t, T0(5) + 1.5, 2.0, ease.inOut), a = 0.9 - 0.8 * u; const cz = lerp(-82, CZ, k2); return { pos: [Math.sin(a) * 95, 22 + 10 * u, cz + Math.cos(a) * 95], look: [0, 20, cz] }; })
    .add({ t0: T0(6), orbit: { center: [0, YB, CZ], radius: 85, radius2: 68, height: -8, height2: 3, a0: 0.3, a1: 1.7, lookY: 4 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-60, 20, 40], look: [0, YB, CZ] }, to: { pos: [-48, 16, 30], look: [0, YB - 2, CZ] }, drift: 0.8 })
    .add({ t0: T0(8), from: { pos: [70, 16, 45], look: [10, YB, CZ] }, to: { pos: [62, 14, 38], look: [10, YB, CZ] }, push: 0 })
    .follow(T0(9), (t, u) => { const a = -0.6 + 1.6 * u; return { pos: [Math.sin(a) * 80, 30 + 6 * u, CZ + Math.cos(a) * 80], look: [0, 16, CZ] }; })
    .add({ t0: T0(10), orbit: { center: [-38, 12, CZ + 11], radius: 22, radius2: 16, height: 2, height2: 6, a0: 0.4, a1: 1.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, CZ], radius: 85, radius2: 65, height: 6, height2: 14, a0: 2.4, a1: 0.9, lookY: 16 }, push: 0 })
    .follow(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-70, 50, k), lerp(19, 16, k), lerp(42, 28, k)], look: [lerp(-20, 30, k), YB, CZ] }; })
    .add({ t0: T0(13), orbit: { center: [0, YB, CZ], radius: 80, radius2: 62, height: 2, height2: 12, a0: 0.2, a1: 1.5, lookY: 4 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [-40, YB + 22, 35], look: [-6, YB + 2, CZ] }, to: { pos: [20, YB + 18, 30], look: [8, YB + 2, CZ] }, push: 0 })
    .follow(T0(15), (t, u) => { const q = gusPos(t), b = 0.6 + 2.2 * u; return { pos: [q.x + Math.cos(b) * 8, 2.6, q.z + Math.sin(b) * 8], look: [q.x, 1.4, q.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, YB, CZ], radius: 75, radius2: 60, height: 14, height2: 24, a0: -0.4, a1: 1.0, lookY: 14 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, CZ], radius: 120, radius2: 95, height: 14, height2: 26, a0: 0.9, a1: -0.7, lookY: 34 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [GT.x, GT.y, GT.z], radius: 7.5, radius2: 5, height: 3.4, height2: 2.2, a0: 0.1, a1: 3.0, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(12), at(/^26|twenty/, T0(5)), at(/^84|eighty/, T0(6)), at(/^12|twelve/, T0(9)), T0(16) + 0.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' });
  for (let n = 0; n < 12; n += 2) sfx.push({ t: T0(9) + 0.7 + n * (D(9) * 0.6 / 12), type: 'thud' });
  [0.6, T0(3) + 1.6, T0(3) + 2.0, T0(3) + 2.4, T0(10) + 1.2, T0(11) + 1.8, T0(14) + 0.8, T0(15) + 0.8, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(16) + 0.4, type: 'ding' }, { t: T0(8) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

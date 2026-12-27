// Unité d'Habitation, Marseille — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1947; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  const LX = 66, DZ = 12, NF = 12, FH = 2.4, HH = NF * FH, PY = 6, NC = 22;

  // ---------------- city, park, sea ----------------
  kit.plane(scene, [3000, 3000], 0x8fb860, [0, -0.03, 0]);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1200), new THREE.MeshStandardMaterial({ color: 0x3f8fbf, roughness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.0, -760); scene.add(sea);
  kit.plane(scene, [400, 10], 0x9a9a9a, [0, 0.0, 34]); kit.plane(scene, [10, 400], 0x9a9a9a, [-56, 0.005, 0]);
  for (let n = 0; n < 40; n++) kit.box(scene, [2.4, 0.04, 0.4], 0xffffff, [-150 + n * 8, 0.01, 34]);
  for (let n = 0; n < 9; n++) { const a = -1.4 + n * 0.35, r = 260; const m = new THREE.Mesh(new THREE.SphereGeometry(45 + rnd() * 20, 12, 8), kit.mat([0xb8b0a0, 0xa8a090, 0xc0b8a8][n % 3])); m.position.set(Math.sin(a) * r, -12, Math.cos(a) * r); m.scale.y = 0.6; scene.add(m); }
  const houses = []; { const roofC = [0xc86a42, 0xb85a3a, 0xd87a4a], wallC = [0xf2e2c8, 0xe8d2b0, 0xf4ead8, 0xe8c8a0];
    for (let n = 0; n < 90; n++) { const a = rnd() * 6.283, r = 52 + rnd() * 90; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 34) < 7 || Math.abs(x + 56) < 7) continue; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.round(rnd() * 4) * Math.PI / 2; scene.add(g); const w = 4 + rnd() * 4, h = 3 + rnd() * 5, d = 4 + rnd() * 3; kit.box(g, [w, h, d], wallC[n % 4], [0, 0, 0]); const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 2, 4), kit.mat(roofC[n % 3])); rf.position.y = h + 1; rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); g.add(rf); houses.push(g); } }
  const trees = []; for (let n = 0; n < 120; n++) { const a = rnd() * 6.283, r = 18 + rnd() * 120; const x = Math.cos(a) * r * 1.4, z = Math.sin(a) * r; if (Math.abs(z - 34) < 6) continue; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6), kit.mat(0x7a5a3a)); tk.position.y = 1.2; g.add(tk); const cr = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rnd(), 8, 6), kit.mat(n % 2 ? 0x4f8a3a : 0x5f9a42)); cr.position.y = 3.4; g.add(cr); trees.push(g); }
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), tm = [kit.mat(0x6fa84a), kit.mat(0x8ab85a)], fg = new THREE.SphereGeometry(0.18, 6, 4), fm = [kit.mat(0xffffff), kit.mat(0xf2d23a), kit.mat(0xe87aa0)];
    for (let n = 0; n < 1400; n++) { const x = (rnd() - 0.5) * 160, z = -60 + rnd() * 120; if (Math.abs(z - 34) < 6) continue; const fl = n % 6 === 0; const m = new THREE.Mesh(fl ? fg : tg, fl ? fm[n % 3] : tm[n % 2]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m); } }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 60 + (n % 3) * 7, -110 + (n % 4) * 60); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 16; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0xffffff, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 50 + (n % 4) * 9, h: 44 + (n % 5) * 3, s: 0.2 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const cars = []; for (let n = 0; n < 6; n++) { const c = kit.car(scene, [0, 0, 0], [0xd84a3a, 0x3a7ad8, 0xf2c33a, 0x4ab86a][n % 4]); c.userData.n = n; cars.push(c); }
  const LAMP = V3(14, 0, 38); kit.rod(scene, [LAMP.x, 0, LAMP.z], [LAMP.x, 5, LAMP.z], 0.12, 0x333333); kit.box(scene, [0.9, 0.35, 0.9], 0x333333, [LAMP.x, 5, LAMP.z]);
  const GLAMP = V3(LAMP.x, 5.4, LAMP.z);

  // ---------------- the block ----------------
  const blk = new THREE.Group(); scene.add(blk);
  const conc = kit.mat(0xb8b2a6), conc2 = kit.mat(0xa8a296);
  // plain slab floors (S1-S5)
  const floors = []; for (let f = 0; f < NF; f++) { const g = new THREE.Group(); g.position.y = f * FH; blk.add(g); kit.box(g, [LX, FH, DZ], 0xb8b2a6, [0, 0, 0]); for (const zs of [-1, 1]) kit.box(g, [LX - 2, 0.9, 0.1], 0x2a3242, [0, 0.8, zs * (DZ / 2 + 0.02)]); g.visible = false; floors.push(g); }
  // frame (S5+)
  const frame = new THREE.Group(); blk.add(frame); frame.visible = false;
  { kit.box(frame, [LX, HH, DZ - 4], 0xa8a296, [0, 0, 0]); for (const zs of [-1, 1]) { for (let c = 0; c <= NC; c++) kit.box(frame, [0.35, HH, 1.4], 0xc0baae, [-LX / 2 + c * (LX / NC), 0, zs * (DZ / 2 - 0.4)]); for (let r = 0; r <= NF; r++) kit.box(frame, [LX, 0.28, 1.4], 0xc0baae, [0, r * FH - (r === NF ? 0.28 : 0), zs * (DZ / 2 - 0.4)]); }
    for (const xs of [-1, 1]) kit.box(frame, [0.6, HH + 0.6, DZ], 0xc8c2b6, [xs * (LX / 2 + 0.3), 0, 0]); }
  const CW = LX / NC;
  const SHOP = [6, 7];
  // apartment cells: glass + coloured side wall (instanced)
  const cells = []; for (const zs of [-1, 1]) for (let c = 0; c < NC; c++) for (let r = 0; r < NF; r++) if (!SHOP.includes(r)) cells.push({ zs, c, r, k: rnd() });
  const glassI = new THREE.InstancedMesh(new THREE.BoxGeometry(CW - 0.4, FH - 0.3, 0.12), new THREE.MeshStandardMaterial({ color: 0x2c3a4c, roughness: 0.25, metalness: 0.2 }), cells.length);
  const colI = new THREE.InstancedMesh(new THREE.BoxGeometry(CW * 0.42, FH - 0.35, 0.14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), cells.length);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(CW - 0.4, 0.7, 0.1), new THREE.MeshStandardMaterial({ color: 0xd2ccc0 }), cells.length);
  const PAL = [0xd8402e, 0xf2c22a, 0x3a8a4a, 0x2f6ab8, 0xf2f0ea, 0xf2f0ea];
  const cellCol = cells.map(({ k }) => new THREE.Color(PAL[Math.floor(k * 6)]));
  const dullC = new THREE.Color(0xd2ccc0);
  blk.add(glassI, colI, rail); glassI.visible = colI.visible = rail.visible = false;
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), tmpC = new THREE.Color();
  const setCells = (t) => { const a0 = T0(5) + 0.3; cells.forEach((cl, i) => { const { zs, c, r } = cl; const a = a0 + (c / NC) * 1.8 + (r / NF) * 0.5; const k = prog(t, a, 0.5, ease.out); const slide = (1 - k) * 16; const x = -LX / 2 + (c + 0.5) * CW, y = r * FH + FH / 2 + 0.05;
      pv.set(x, y, zs * (DZ / 2 - 1.4 - 0.06 + slide)); sv.set(1, Math.max(0.01, k), 1); mtx.compose(pv, q, sv); glassI.setMatrixAt(i, mtx);
      pv.set(x - CW * 0.22, y, zs * (DZ / 2 - 1.28 + slide)); mtx.compose(pv, q, sv); colI.setMatrixAt(i, mtx);
      pv.set(x, r * FH + 0.65, zs * (DZ / 2 + 0.25 + slide)); mtx.compose(pv, q, sv); rail.setMatrixAt(i, mtx);
      const ck = prog(t, T0(5) + 0.8 + (c / NC), 0.6) * (0.75 + 0.25 * prog(t, T0(14), 1.2)); tmpC.copy(dullC).lerp(cellCol[i], ck); colI.setColorAt(i, tmpC); });
    glassI.instanceMatrix.needsUpdate = colI.instanceMatrix.needsUpdate = rail.instanceMatrix.needsUpdate = true; if (colI.instanceColor) colI.instanceColor.needsUpdate = true; };
  setCells(0);
  // shopping street band
  const shopM = new THREE.MeshStandardMaterial({ color: 0x3a3a38, emissive: 0xffc860, emissiveIntensity: 0 });
  const shopBand = new THREE.Group(); blk.add(shopBand); shopBand.visible = false;
  for (const zs of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(LX - 0.4, FH * 2 - 0.3, 0.12), shopM); m.position.set(0, SHOP[0] * FH + FH, zs * (DZ / 2 - 1.4)); shopBand.add(m); for (let k = 0; k < 88; k++) kit.box(shopBand, [0.14, FH * 2 - 0.3, 0.9], 0xc0baae, [-LX / 2 + 0.4 + k * (LX - 0.8) / 87, SHOP[0] * FH + 0.15, zs * (DZ / 2 - 0.8)]); }
  // roof
  const roof = new THREE.Group(); roof.position.y = HH; blk.add(roof); roof.visible = false;
  const track = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 48), kit.mat(0xb8584a)); track.rotation.x = -Math.PI / 2; track.scale.set(28, 4.6, 1); track.position.y = 0.06; roof.add(track);
  { const st = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, 7, 16), conc); st.position.set(10, 3.5, 0); st.castShadow = true; roof.add(st); const st2 = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.6, 2.4, 16), conc); st2.position.set(10, 8.2, 0); roof.add(st2);
    const kg = new THREE.Group(); kg.position.set(-16, 0, 0); roof.add(kg); kit.box(kg, [10, 3.2, 6], 0xe8e2d4, [0, 0, 0]); const kr = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 10, 16, 1, false, 0, Math.PI), conc); kr.rotation.z = Math.PI / 2; kr.rotation.y = 0; kr.position.y = 3.2; kr.scale.set(1, 1, 0.5); kg.add(kr); for (let k = 0; k < 4; k++) kit.box(kg, [1.4, 1.4, 0.1], [0xd8402e, 0xf2c22a, 0x3a8a4a, 0x2f6ab8][k], [-3.4 + k * 2.3, 0.9, 3.02]);
    const pool = kit.box(roof, [7, 0.4, 4], 0x5ab8e8, [0, 0, 0]); pool.position.set(-2, 0.02, 0); kit.box(roof, [7.6, 0.25, 4.6], 0xe8e2d4, [-2, 0, 0]);
    kit.box(roof, [6, 2.2, 3.4], 0xe8e2d4, [22, 0, 0]); }
  const STACKTOP = V3(10, PY + HH + 9.4 + 0.1, 0);
  const kids = []; for (let n = 0; n < 9; n++) { const p = kit.person(roof, [0, 0, 0], 0.6); p.visible = false; p.userData.n = n; kids.push(p); }
  // pilotis
  const legs = new THREE.Group(); scene.add(legs);
  for (const zs of [-1, 1]) for (let j = 0; j < 9; j++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.7, PY, 8), conc2); l.scale.z = 0.55; l.position.set(-LX / 2 + 3 + j * (LX - 6) / 8, PY / 2, zs * 3.4); l.castShadow = true; legs.add(l); }
  kit.box(legs, [LX + 1, 0.8, DZ + 0.6], 0x9a9488, [0, PY - 0.8, 0]);
  legs.visible = false;
  const garden = []; for (let n = 0; n < 24; n++) { const g = new THREE.Group(); g.position.set(-30 + (n % 12) * 5.4 + (rnd() - 0.5) * 2, 0, n < 12 ? -1 : 2 + (rnd() - 0.5)); const cr = new THREE.Mesh(new THREE.SphereGeometry(0.8 + rnd() * 0.5, 7, 5), kit.mat(n % 2 ? 0x4f9a3a : 0x6aaa4a)); cr.position.y = 0.7; g.add(cr); g.visible = false; scene.add(g); garden.push(g); }

  // ---------------- duplex interior ----------------
  const IC = V3(500, 0, 0);
  { const g = new THREE.Group(); g.position.copy(IC); scene.add(g); const wM = new THREE.MeshStandardMaterial({ color: 0xf0ece2, side: THREE.DoubleSide });
    kit.box(g, [6, 0.3, 22], 0xb88a5a, [0, -0.3, 0]); kit.box(g, [6, 0.3, 22], 0xa8a296, [0, 4.8, 0]); const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.1), wM); back.rotation.y = Math.PI / 2; back.position.set(-3, 2.25, 0); g.add(back);
    kit.box(g, [6, 0.25, 13], 0xb88a5a, [0, 2.3, 4.5]); kit.box(g, [0.1, 0.9, 4.0], 0x333333, [2.9, 2.55, -1.5]);
    for (let k = 0; k < 8; k++) kit.box(g, [1.6, 0.18, 0.5], 0x8a6a4a, [-1.8, k * 0.3, -2.4 + k * 0.5]);
    for (const zs of [-1, 1]) { kit.box(g, [6, 0.3, 2.2], 0xa8a296, [0, zs > 0 ? 2.3 : -0.3, zs * 12.1]); kit.box(g, [6, 0.9, 0.12], zs > 0 ? 0xf2c22a : 0xd8402e, [0, zs > 0 ? 2.6 : 0, zs * 13.15]); const gl = new THREE.Mesh(new THREE.PlaneGeometry(6, zs > 0 ? 2.3 : 4.8), new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide })); gl.position.set(0, zs > 0 ? 3.45 : 2.25, zs * 11); g.add(gl); }
    kit.box(g, [2.4, 0.9, 1.0], 0x3a6ab8, [-1.6, 0, -6.5]); kit.box(g, [1.6, 0.8, 1.6], 0x8a5a3a, [0.4, 0, -6.5]); kit.box(g, [2, 0.5, 3], 0xffffff, [-1.4, 2.45, 7]); kit.box(g, [1.6, 1, 0.6], 0xd8402e, [-2.2, 0, -9]);
    const fam = [kit.person(g, [1, 0, -4], 0.85), kit.person(g, [0.5, 2.45, 3], 0.85), kit.person(g, [1.2, 0, -8.5], 0.6)]; }

  // ---------------- story props ----------------
  const village = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); g.position.set(LX / 2 + 10, n * 4.2, 14); kit.box(g, [5, 3.4, 4], [0xf2e2c8, 0xe8d2b0, 0xf4ead8][n % 3], [0, 0, 0]); const rf = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.6, 4), kit.mat(0xc86a42)); rf.position.y = 4.2; rf.rotation.y = Math.PI / 4; rf.scale.set(1, 0.5, 0.8); g.add(rf); kit.box(g, [1, 1.6, 0.1], 0x5a3a22, [0, 0, 2.05]); g.visible = false; scene.add(g); village.push(g); }
  const locals = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [-12 + n * 5, 0, 26 + (n % 2) * 2], 0.95); p.rotation.y = Math.PI; p.visible = false; locals.push(p); }
  const angry = locals.map((p, n) => L(n % 2 ? '!!' : '?!', [0, 0, 0], 1.2, { color: '#ff5a4a' }));
  const families = []; for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0], n % 3 === 2 ? 0.6 : 0.9); p.visible = false; p.userData.n = n; families.push(p); }
  const copies = []; for (let n = 0; n < 5; n++) { const g = new THREE.Group(); g.position.set(96 + n * 14, 0, (n % 2 ? 1 : -1) * (8 + n * 3)); g.rotation.y = Math.PI / 2; kit.box(g, [22, 12, 5], 0xb8b2a6, [0, 2.5, 0]); for (let k = 0; k < 6; k++) kit.box(g, [0.6, 2.5, 0.6], 0x9a9488, [-9 + k * 3.6, 0, 0]); for (let k = 0; k < 8; k++) kit.box(g, [2.2, 1.0, 0.1], [0xd8402e, 0xf2c22a, 0x3a8a4a, 0x2f6ab8][k % 4], [-8 + k * 2.3, 6 + (k % 3) * 3, 2.55]); g.visible = false; scene.add(g); copies.push(g); }
  const FIRE = { c0: 13, c1: 17, r0: 2, r1: 5 };
  const flames = []; const flameM = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), flameM2 = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 6), n % 3 ? flameM : flameM2); m.position.set(-LX / 2 + (FIRE.c0 + rnd() * (FIRE.c1 - FIRE.c0)) * CW, PY + (FIRE.r0 + rnd() * (FIRE.r1 - FIRE.r0)) * FH, DZ / 2 + 0.6); m.visible = false; m.userData = { n, b: m.position.y }; scene.add(m); flames.push(m); }
  const smoke = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0x555555, transparent: true, opacity: 0.6 })); m.visible = false; m.userData.n = n; scene.add(m); smoke.push(m); }
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  { const x0 = -LX / 2 + FIRE.c0 * CW - 1, x1 = -LX / 2 + FIRE.c1 * CW + 1, y0 = PY + FIRE.r0 * FH - 1, y1 = PY + FIRE.r1 * FH + 2, z = DZ / 2 + 1.6; for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 5) kit.rod(scaff, [x, y0, z], [x, y1, z], 0.08, 0xc08a3a); for (let y = y0; y <= y1 + 0.01; y += 2.4) kit.rod(scaff, [x0, y, z], [x1, y, z], 0.07, 0xc08a3a); }
  const sparks = []; for (let n = 0; n < 22; n++) sparks.push(L('✦', [0, 0, 0], 1.0, { color: '#ffffff' }));

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1947: L('1947', [GLAMP.x - 0.5, GLAMP.y + 4.2, GLAMP.z], 2.0), mars: L('MARSEILLE', [GLAMP.x - 0.5, GLAMP.y + 2.7, GLAMP.z], 0.9, { color: '#ffd23a' }),
    village: L('A VERTICAL VILLAGE', [0, 0, 0], 2.2, { color: '#ffd23a' }), legsL: L('ON CONCRETE LEGS', [0, 0, 0], 2.2, { color: '#ffffff' }),
    apts: L('337 APARTMENTS', [0, 0, 0], 2.4, { color: '#ffffff' }), types: L('23 TYPES', [0, 0, 0], 2.0, { color: '#ffd23a' }),
    duplex: L('2 FLOORS', [0, 0, 0], 2.4, { color: '#ffffff' }), balc: L('BALCONY AT EACH END', [0, 0, 0], 1.6, { color: '#ffd23a' }),
    shop: L('SHOPPING STREET', [0, 0, 0], 2.4, { color: '#ffd23a' }), roofL: L('ROOFTOP PLAYGROUND', [0, 0, 0], 2.2, { color: '#7fff9a' }),
    mad: L("THE MADMAN'S HOUSE!", [0, 0, 0], 2.0, { color: '#ff5a4a' }), model: L('COPIED WORLDWIDE', [0, 0, 0], 2.2, { color: '#7fd8ff' }),
    y2012: L('2012', [0, 0, 0], 3.0), fire: L('FIRE!', [0, 0, 0], 2.4, { color: '#ff7a3a' }), y2016: L('2016', [0, 0, 0], 3.0), heritage: L('WORLD HERITAGE', [0, 0, 0], 2.0, { color: '#7fff9a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.3), hmB = B('Hmm…', [0, 0, 0], 1.0);
  const title = L("UNITÉ D'HABITATION", [0, 0, 0], 2.6), sub = L('Marseille, France · 1952', [0, 0, 0], 1.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tLift = T0(4) + 0.3, tFire = T0(12) + 0.5;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r * 0.7); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 11 + n) * 0.6; }); });
    cars.forEach(c => { const n = c.userData.n, dir = n % 2 ? 1 : -1; const x = ((t * 9 * dir + n * 47 + 400) % 300) - 150; c.position.set(x, 0, 34 + dir * 2); c.rotation.y = dir > 0 ? 0 : Math.PI; });
    trees.forEach((g, n) => { g.rotation.z = Math.sin(t * 1.2 + n) * 0.02; });
    show(lbl.y1947, t, 0.5, T0(1)); show(lbl.mars, t, 1.3, T0(1));
    // plain floors grow
    floors.forEach((g, f) => { const a = T0(1) + 0.3 + f * 0.2; g.visible = t >= a && t < T0(5) + 0.8; if (g.visible) { g.scale.set(1, Math.max(0.01, prog(t, a, 0.35, ease.back)), 1); } });
    village.forEach((g, n) => { show(g, t, T0(3) + 0.4 + n * 0.25, T0(4) + 0.3); });
    show(lbl.village, t, T0(3) + 1.0, T0(4));
    // lift onto legs
    const lk = prog(t, tLift, 1.4, ease.inOut); blk.position.y = PY * lk; legs.visible = t >= tLift; if (legs.visible) legs.scale.set(1, Math.max(0.01, lk), 1);
    garden.forEach((g, n) => { show(g, t, tLift + 1.0 + n * 0.04, 1e9); });
    show(lbl.legsL, t, tLift + 1.0, T0(5));
    // frame + apartments
    frame.visible = t >= T0(5) + 0.2; if (frame.visible) frame.scale.set(1, Math.min(1, prog(t, T0(5) + 0.2, 0.5, ease.out) + 0.01), 1);
    glassI.visible = colI.visible = rail.visible = t >= T0(5) + 0.3; if (glassI.visible) setCells(t);
    shopBand.visible = t >= T0(5) + 1.5; shopM.emissiveIntensity = t >= T0(8) ? 0.15 + 0.6 * prog(t, T0(8) + 0.2, 0.6) * (t < T0(9) ? 1 : 0.4) : 0.05;
    roof.visible = t >= T0(5) + 1.8;
    show(lbl.apts, t, T0(5) + 0.8, T0(6)); show(lbl.types, t, T0(5) + 2.2, T0(6));
    show(lbl.duplex, t, T0(6) + 0.6, T0(7)); show(lbl.balc, t, T0(6) + 2.0, T0(7));
    show(lbl.shop, t, T0(8) + 0.6, T0(9)); show(lbl.roofL, t, T0(9) + 0.8, T0(10));
    kids.forEach(p => { const n = p.userData.n; p.visible = (t >= T0(9) && t < T0(10) + 0.5) || t >= T0(14); if (p.visible) { const a = t * 0.5 + n * 0.7; p.position.set(Math.cos(a) * 29, 0.06, Math.sin(a) * 4.9); p.rotation.y = -a; } });
    locals.forEach((p, n) => { show(p, t, T0(10) + n * 0.1, T0(11)); if (p.visible) p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.3; });
    angry.forEach((a, n) => { a.visible = locals[n].visible && t > T0(10) + 0.6; if (a.visible) a.position.copy(locals[n].position).add(V3(0, 3.2 + Math.sin(t * 6 + n) * 0.2, 0)); });
    show(lbl.mad, t, T0(10) + 1.4, T0(11));
    families.forEach(p => { const n = p.userData.n; p.visible = t >= T0(11) && t < T0(12); if (p.visible) { const k = ((t - T0(11)) * 0.18 + n / 10) % 1; p.position.set(-14 + n * 3, 0, lerp(30, 0, k)); p.rotation.y = Math.PI; } });
    copies.forEach((g, n) => { show(g, t, T0(11) + 1.2 + n * 0.25, T0(12)); });
    show(lbl.model, t, T0(11) + 1.6, T0(12));
    const fireOn = t >= tFire && t < T0(13) + 0.6;
    flames.forEach(m => { const { n, b } = m.userData; m.visible = fireOn && t >= tFire + (n % 8) * 0.06; if (m.visible) { const s = (0.7 + 0.5 * Math.abs(Math.sin(t * 9 + n * 1.7))) * (t > T0(13) ? 1 - prog(t, T0(13), 0.6) : 1); m.scale.set(s, s * (1 + 0.3 * Math.sin(t * 13 + n)), s); m.position.y = b + Math.sin(t * 7 + n) * 0.2; } });
    smoke.forEach(m => { const n = m.userData.n; const a = tFire + 0.3 + n * 0.2; m.visible = t >= a && t < T0(13) + 1.5; if (m.visible) { const u = ((t - a) % 3); m.position.set(-LX / 2 + 15 * CW + Math.sin(n * 2.1) * 3 + u * 1.5, PY + 5 * FH + u * 5, DZ / 2 + 2 + u); m.scale.setScalar(1 + u); m.material.opacity = 0.6 * (1 - u / 3); } });
    show(lbl.y2012, t, T0(12) + 0.2, T0(13)); show(lbl.fire, t, tFire + 0.2, T0(13));
    scaff.visible = t >= T0(13) + 0.1 && t < T0(14); if (scaff.visible) scaff.scale.set(1, 1, 1);
    show(lbl.y2016, t, T0(13) + 1.6, T0(14)); show(lbl.heritage, t, T0(13) + 2.0, T0(14));
    sparks.forEach((s, n) => { s.visible = t >= T0(14) + 0.4 && t < T0(15); if (s.visible) { const a = n * 0.3 + t * 0.4; s.position.set(Math.cos(a) * 40, PY + 4 + (n % 6) * 5 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * 14); } });
    // Gus
    gus.visible = false; nextB.visible = false; hmB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GLAMP); gus.rotation.set(0, Math.PI + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(2) && t < T0(3) + 0.3) { gus.visible = true; gus.position.set(4, HH + 0.1, DZ / 2 - 0.5); gus.rotation.set(0, 0, 0); gus.userData.flap(t, false); hmB.position.copy(gus.position).add(V3(0.5, 1.9, 0)); show(hmB, t, T0(2) + 0.2, T0(3) + 0.3); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(STACKTOP).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const MY = PY + HH / 2;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GLAMP.x, GLAMP.y + 0.4, GLAMP.z], radius: 5, radius2: 16, height: 0.8, height2: 4, a0: 0.4, a1: 2.6, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 12, 0], radius: 84, radius2: 64, height: 6, height2: 14, a0: 0.9, a1: -0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [4, HH - 2, DZ / 2], radius: 18, radius2: 12, height: 3, height2: 4, a0: -0.4, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [20, 14, 6], radius: 70, radius2: 56, height: 2, height2: 8, a0: 1.0, a1: 0.1, lookY: 2 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 8, 0], radius: 56, radius2: 40, height: -3, height2: 0, a0: -0.8, a1: 0.6, lookY: 3 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, MY, 0], radius: 78, radius2: 58, height: 4, height2: 10, a0: 1.0, a1: -0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [IC.x, 2.2, IC.z], radius: 26, radius2: 17, height: 7, height2: 3, a0: 0.85, a1: 2.15, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, MY, 0], radius: 100, radius2: 76, height: 34, height2: 16, a0: 0.7, a1: -0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, PY + 7 * FH, DZ / 2], radius: 40, radius2: 28, height: 0, height2: 2, a0: -0.7, a1: 0.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, PY + HH + 2, 0], radius: 50, radius2: 38, height: 16, height2: 12, a0: 0.8, a1: -0.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 6, 26], radius: 26, radius2: 20, height: 4, height2: 6, a0: -0.9, a1: 0.3, lookY: 4 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [60, 10, 0], radius: 150, radius2: 125, height: 26, height2: 32, a0: 1.25, a1: 1.85, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [-LX / 2 + 15 * CW, PY + 4 * FH, DZ / 2], radius: 40, radius2: 30, height: 2, height2: 6, a0: -0.8, a1: 0.4, lookY: 2 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [-LX / 2 + 15 * CW, PY + 4 * FH, DZ / 2], radius: 34, radius2: 42, height: 4, height2: 8, a0: 0.6, a1: -0.4, lookY: 3 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, MY, 0], radius: 82, radius2: 62, height: 4, height2: 14, a0: -1.0, a1: 0.7, lookY: 4 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, MY + 4, 0], radius: 110, radius2: 96, height: 6, height2: 8, a0: 0.6, a1: -0.2, lookY: 10 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [STACKTOP.x, STACKTOP.y, STACKTOP.z], radius: 7, radius2: 4.5, height: 1.6, height2: 1.0, a0: -0.2, a1: 2.6, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.village, 12.5], [lbl.legsL, 12.5], [lbl.apts, 12.5], [lbl.types, 9.2], [lbl.duplex, 12.5], [lbl.balc, 9.4], [lbl.shop, 12.5], [lbl.roofL, 12.5], [lbl.mad, 12.5], [lbl.model, 12.5], [lbl.y2012, 12.5], [lbl.fire, 9.0], [lbl.y2016, 12.5], [lbl.heritage, 9.0]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), T0(3) + 1.0, tLift + 1.0, T0(5) + 0.8, T0(6) + 0.6, T0(8) + 0.6, T0(10) + 1.4, tFire + 0.2, T0(13) + 1.6].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.4, T0(1) + 1.2, T0(3) + 1.0, T0(5) + 0.8, T0(5) + 2.2, T0(6) + 0.6, T0(6) + 2.0, T0(8) + 0.6, T0(9) + 0.8, T0(10) + 1.4, T0(11) + 1.6, T0(12) + 0.2, T0(13) + 1.6, T0(13) + 2.0, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tLift + 1.3, type: 'thud' }, { t: tFire, type: 'thud' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

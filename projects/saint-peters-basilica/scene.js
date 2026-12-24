// Saint Peter's Basilica, Rome — scene + shot list. One block per script sentence (T0(i) = start of sentence i). Units: metres.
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
  camera.near = 0.1; camera.far = Math.max(camera.far, 5000); camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 1, far: 800 }); sun.shadow.camera.updateProjectionMatrix();
  const TRAV = 0xeee3cc, ROOF = 0x9aa3a8;
  const DR = 21, DY = 74, DH = 1.0;        // dome radius, springing height
  const LEAD = 0x8e9aa3;

  // ---------------- Rome ----------------
  kit.plane(scene, [6000, 6000], 0xc9b48e, [0, -0.05, 0]);
  const sq = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(0xd8cdb8)); sq.rotation.x = -Math.PI / 2; sq.scale.set(110, 90, 1); sq.position.set(0, 0.02, 210); sq.receiveShadow = true; scene.add(sq);
  kit.city(scene, [-900, -900, -140, 900], { seed: 21, minH: 10, maxH: 26, cell: 26, fill: 0.85 });
  kit.city(scene, [140, -900, 900, 900], { seed: 22, minH: 10, maxH: 26, cell: 26, fill: 0.85 });
  kit.city(scene, [-140, -900, 140, -170], { seed: 23, minH: 10, maxH: 22, cell: 26, fill: 0.8 });
  for (let n = 0; n < 24; n++) kit.tree(scene, [-130 + (n % 6) * 12, 0, -130 - Math.floor(n / 6) * 12], 6);
  const obel = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 25, 4), kit.mat(0xd9c9a8)); obel.rotation.y = Math.PI / 4; obel.position.set(0, 12.5, 210); obel.castShadow = true; scene.add(obel);
  const FT = V3(42, 0, 205);
  { const bs = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 1.2, 24), kit.mat(0xe6dccb)); bs.position.copy(FT).setY(0.6); scene.add(bs); kit.water(scene, [7, 7], [FT.x, 1.0, FT.z]);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 3.4, 12), kit.mat(0xe6dccb)); col.position.copy(FT).setY(2.3); scene.add(col);
    const bowlF = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 0.8, 0.8, 16), kit.mat(0xe6dccb)); bowlF.position.copy(FT).setY(4.2); scene.add(bowlF); }
  const spray = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), new THREE.MeshBasicMaterial({ color: 0xbfe6ff })); scene.add(m); spray.push(m); }
  on(t => spray.forEach((m, n) => { const u = ((t * 0.9) + n / 10) % 1, a = n * 0.63; m.position.copy(FT).add(V3(Math.cos(a) * u * 2.2, 4.6 + u * 2.4 - u * u * 3.4, Math.sin(a) * u * 2.2)); }));
  const crowd = new THREE.Group(); scene.add(crowd); kit.crowd(crowd, 70, [-70, 160, 70, 260], 0, 9); crowd.children.forEach(p => p.scale.setScalar(2.2)); crowd.visible = false;

  // ---------------- church body ----------------
  const church = new THREE.Group(); scene.add(church);
  const body = (w, h, d, x, z) => { kit.box(church, [w, h, d], TRAV, [x, 0, z]); const r = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 * 1.02, w / 2 * 1.02, d, 3, 1), kit.mat(ROOF)); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI; r.scale.set(1, 1, 1); r.position.set(x, h + w / 4 * 0.55, z); r.scale.set(1, 1, 1); r.scale.y = 1; r.scale.x = 1; r.geometry.scale(1, 1, 1); r.scale.set(1, 0.55, 1); church.add(r); return r; };
  // Greek cross core (Michelangelo) + arms
  kit.box(church, [100, 46, 100], TRAV, [0, 0, 0]);
  for (const [x, z, w, d] of [[0, 62, 56, 24], [0, -62, 56, 24], [62, 0, 24, 56], [-62, 0, 24, 56]]) { kit.box(church, [w, 44, d], TRAV, [x, 0, z]); const ap = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 44, 24, 1, false, 0, Math.PI), kit.mat(TRAV)); ap.position.set(x * 1.2, 22, z * 1.2); ap.rotation.y = Math.atan2(x, z) - Math.PI / 2; ap.castShadow = true; church.add(ap); }
  kit.box(church, [102, 4, 102], 0xe2d6bd, [0, 46, 0]);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; const c = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 18, 12), kit.mat(TRAV)); c.position.set(Math.cos(a) * 44, 59, Math.sin(a) * 44); church.add(c); const cd = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(LEAD)); cd.position.set(Math.cos(a) * 44, 68, Math.sin(a) * 44); church.add(cd); }
  // nave + facade (Maderno, finale)
  const nave = new THREE.Group(); scene.add(nave); nave.visible = false;
  kit.box(nave, [60, 44, 80], TRAV, [0, 0, 112]); const nroof = new THREE.Mesh(new THREE.CylinderGeometry(31, 31, 80, 3), kit.mat(ROOF)); nroof.rotation.x = Math.PI / 2; nroof.position.set(0, 44 + 7, 112); nroof.scale.set(1, 1, 1); nroof.scale.x = 1; nroof.scale.set(1.0, 1.0, 1.0); nroof.rotation.y = 0; nroof.rotation.z = Math.PI / 2; nroof.scale.set(0.46, 1, 1); nave.add(nroof);
  const facade = new THREE.Group(); facade.position.set(0, 0, 154); nave.add(facade);
  kit.box(facade, [116, 46, 6], 0xeadcc0, [0, 0, 0]); kit.box(facade, [118, 4, 7], 0xe2d6bd, [0, 46, 0]); kit.box(facade, [60, 8, 6], 0xeadcc0, [0, 50, 0]);
  for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 40, 14), kit.mat(0xf6efe0)); c.position.set(-48 + k * 13.7, 22, 3.6); c.castShadow = true; facade.add(c); }
  for (let k = 0; k < 5; k++) kit.box(facade, [6, 10, 0.4], 0x3a3026, [-28 + k * 14, 0, 3.1]);
  for (let k = 0; k < 13; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 4.2, 8), kit.mat(0xf6efe0)); st.position.set(-54 + k * 9, 52.1, 0); facade.add(st); }
  // ---------------- drum + dome ----------------
  const drum = new THREE.Group(); scene.add(drum);
  const drumC = new THREE.Mesh(new THREE.CylinderGeometry(DR + 2, DR + 2, 22, 48), kit.mat(TRAV)); drumC.position.y = 50 + 11; drumC.castShadow = true; drum.add(drumC);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const b = kit.box(drum, [2.6, 22, 3], 0xf6efe0, [Math.cos(a) * (DR + 3), 50, Math.sin(a) * (DR + 3)]); b.rotation.y = -a; const w = kit.box(drum, [3, 8, 0.4], 0x3a3026, [Math.cos(a + 0.2) * (DR + 2.1), 57, Math.sin(a + 0.2) * (DR + 2.1)]); w.rotation.y = -a - 0.2 + Math.PI / 2; }
  kit.box(drum, [0.1, 0.1, 0.1], TRAV, [0, 0, 0]);
  const attic = new THREE.Mesh(new THREE.CylinderGeometry(DR + 1.2, DR + 2.4, 3, 48), kit.mat(0xe2d6bd)); attic.position.y = DY - 1.5; drum.add(attic);
  const dome = new THREE.Group(); dome.position.y = DY; scene.add(dome);
  const domeM = new THREE.MeshStandardMaterial({ color: LEAD, roughness: 0.55, side: THREE.DoubleSide });
  const outerF = new THREE.Mesh(new THREE.SphereGeometry(DR, 40, 16, 0, Math.PI, 0, Math.PI / 2), domeM);   // front (z>0) half
  const outerB = new THREE.Mesh(new THREE.SphereGeometry(DR, 40, 16, Math.PI, Math.PI, 0, Math.PI / 2), domeM);
  [outerF, outerB].forEach(m => { m.castShadow = true; dome.add(m); });
  const innerM = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.7, side: THREE.DoubleSide });
  const inner = new THREE.Mesh(new THREE.SphereGeometry(DR - 3, 40, 14, Math.PI, Math.PI, 0, Math.PI / 2), innerM); inner.scale.y = 0.85; dome.add(inner); inner.visible = false;
  const ribs = new THREE.Group(); dome.add(ribs);
  for (let k = 0; k < 16; k++) { const ph = k / 16 * Math.PI * 2; const pts = []; for (let j = 0; j <= 10; j++) { const th = j / 10 * Math.PI / 2 * 0.93; pts.push(V3(Math.cos(ph) * Math.sin(th) * (DR + 0.4), Math.cos(th) * (DR + 0.4), Math.sin(ph) * Math.sin(th) * (DR + 0.4))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.6, 5), kit.mat(0xeadcc0)); m.userData.ph = ph; ribs.add(m); }
  const lantern = new THREE.Group(); scene.add(lantern);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.6, 10, 16), kit.mat(TRAV)); c.position.y = 5; lantern.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(4.6, 5, 16), kit.mat(LEAD)); cap.position.y = 12.5; lantern.add(cap);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe0b84a, metalness: 0.8, roughness: 0.3 })); ball.position.y = 15.6; lantern.add(ball);
    kit.box(lantern, [0.4, 3.4, 0.4], 0xe0b84a, [0, 16.4, 0]); kit.box(lantern, [1.8, 0.4, 0.4], 0xe0b84a, [0, 18.4, 0]); }
  // iron chains (Michelangelo) and new rings (1743)
  const ironM = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.5, metalness: 0.5, emissive: 0xff6a2a, emissiveIntensity: 0 });
  const chains = [0.05, 0.16, 0.27].map(f => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), ironM); m.rotation.x = Math.PI / 2; m.userData.f = f; m.visible = false; scene.add(m); return m; });
  const ringM = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.4, metalness: 0.6, emissive: 0xffd23a, emissiveIntensity: 0 });
  const rings = [0.1, 0.22, 0.34, 0.46, 0.58].map(f => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), ringM); m.rotation.x = Math.PI / 2; m.userData.f = f; m.visible = false; scene.add(m); return m; });
  // cracks (lines on the dome surface)
  const crackM = new THREE.MeshBasicMaterial({ color: 0x1b1b1b });
  const cracks = []; for (let k = 0; k < 10; k++) { const ph = 0.2 + k * 0.33 - Math.PI * 0.1; const pts = []; for (let j = 0; j <= 8; j++) { const th = Math.PI / 2 - j * 0.11; pts.push(V3(Math.cos(ph + Math.sin(j * 1.7 + k) * 0.05) * Math.sin(th), Math.cos(th), Math.sin(ph + Math.sin(j * 1.7 + k) * 0.05) * Math.sin(th))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 4), crackM); m.visible = false; dome.add(m); m.userData.k = k; cracks.push(m); }
  // push arrows + scaffold
  const arrows = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const g = new THREE.Group(); const sh = kit.box(g, [8, 1.6, 1.6], 0xff6a4a, [4, 0, 0], { center: true }); const hd = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 10), kit.mat(0xff6a4a)); hd.rotation.z = -Math.PI / 2; hd.position.x = 10; g.add(hd); g.position.set(Math.cos(a) * (DR + 6), DY + 2, Math.sin(a) * (DR + 6)); g.rotation.y = -a; g.visible = false; scene.add(g); arrows.push(g); }
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; kit.rod(scaff, V3(Math.cos(a) * (DR + 6), 48, Math.sin(a) * (DR + 6)), V3(Math.cos(a) * (DR + 6), 92, Math.sin(a) * (DR + 6)), 0.3, 0x8a5a30); }
  for (const y of [60, 72, 84]) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = (k + 1) / 12 * Math.PI * 2; kit.rod(scaff, V3(Math.cos(a) * (DR + 6), y, Math.sin(a) * (DR + 6)), V3(Math.cos(b) * (DR + 6), y, Math.sin(b) * (DR + 6)), 0.2, 0x8a5a30); }
  // labels
  const names = ['BRAMANTE', 'RAPHAEL', 'SANGALLO', 'MICHELANGELO'].map(n => L(n, [0, 0, 0], 20, { color: '#ffd23a' }));
  const l1506 = L('1506', [0, 160, 30], 28), crossL = L('CROSS PLAN', [0, 120, 40], 22, { color: '#ffd23a' });
  const pushL = L('PUSHES OUT!', [0, DY + 50, 0], 13, { color: '#ff8a6a' });
  const barW = kit.box(scene, [1, 1.4, 1.4], 0xffd23a, [0, DY + 2, DR + 8], { unique: true, center: true }); const l42 = L('42 M', [0, DY + 10, DR + 10], 9);
  const dblL = L('DOUBLE SHELL', [0, DY + 40, 10], 12, { color: '#9fe3ff' }), chainL = L('IRON CHAINS', [0, DY + 38, 10], 12, { color: '#ffb07a' });
  const portaL = L('DELLA PORTA', [0, DY + 52, 0], 12, { color: '#ffd23a' }), tallL = L('TALLER!', [0, DY + 40, 18], 11, { color: '#9fe3ff' });
  const barH = kit.box(scene, [2.5, 1, 2.5], 0xffd23a, [70, 0, 70], { unique: true }); const l138 = L('138 M', [70, 122, 70], 24), l1590 = L('1590', [0, 135, 0], 28);
  const crackL = L('CRACKS!', [0, DY + 42, 14], 12, { color: '#ff6a4a' }), l1743 = L('1743', [0, DY + 70, 0], 18), mathL = L('MATH → RINGS', [0, DY + 54, 0], 11, { color: '#ffd23a' });
  const l1626 = L('1626', [0, 175, 60], 28, { color: '#ffd23a' });
  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const hugB = B('Almost… there…', [0, 0, 0], 1.0), shortB = B('Wings too short!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L("SAINT PETER'S BASILICA", [0, 0, 0], 2.8), sub = L('Vatican City, Rome · 1626', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  let domeSY = 1;
  const domeTop = () => DY + DR * domeSY;
  const onDome = (th, ph, out = 0.5) => V3(Math.cos(ph) * Math.sin(th) * (DR + out), DY + Math.cos(th) * (DR + out) * domeSY, Math.sin(ph) * Math.sin(th) * (DR + out));
  on(t => {
    sun.target.position.set(0, 40, 40); sun.position.set(-160, 260, 220);
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    // build-up (S1)
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.2, 1.4, ease.out);
    church.visible = drum.visible = rise > 0.01; church.scale.set(1, Math.max(0.01, rise), 1); drum.scale.set(1, Math.max(0.01, rise), 1); drum.position.y = 0;
    show(crossL, t, T0(1) + 1.2, T0(2));
    // the dome exists in S1-S7 (design), vanishes in S8 (Michelangelo dies), returns taller in S9+
    const domeOn = (t >= T0(1) + 1.0 && t < T0(8) + 0.3) || t >= T0(9) + 0.3;
    const dk = t < T0(8) ? prog(t, T0(1) + 1.0, 0.8, ease.back) : prog(t, T0(9) + 0.3, 0.8, ease.back);
    dome.visible = domeOn; dome.scale.set(Math.max(0.01, dk), 1, Math.max(0.01, dk));
    domeSY = t < T0(9) ? 1.0 : lerp(1.0, 1.28, prog(t, T0(9) + 1.0, 1.4, ease.inOut));
    dome.children.forEach(c => { if (c !== inner) c.scale.y = domeSY; }); inner.scale.y = 0.85 * domeSY; dome.scale.y = Math.max(0.01, dk);
    lantern.visible = domeOn && (t < T0(8) || t >= T0(10) + 0.6); lantern.position.y = DY + DR * domeSY * Math.max(0.01, dk) - 0.5; if (t >= T0(10) + 0.6 && t < T0(11)) pop(lantern, t, T0(10) + 0.6);
    // names (S2)
    names.forEach((l, k) => { const a = T0(2) + 1.1 + k * (D(2) - 1.1) / 4; l.position.set(0, 128, 40); show(l, t, a, a + (D(2) - 1.1) / 4); });
    show(l1506, t, T0(2) + 0.1, T0(2) + 1.1);
    // push (S4)
    arrows.forEach((g, k) => { g.visible = t >= T0(4) + 0.3 && t < T0(5); if (!g.visible) return; const u = prog(t, T0(4) + 0.3 + k * 0.05, 0.6, ease.back); g.scale.setScalar(Math.max(0.01, u) * (1 + Math.sin(t * 8) * 0.06)); });
    const wob = t >= T0(4) && t < T0(5) ? Math.sin(t * 10) * 0.025 * prog(t, T0(4) + 0.5, 0.5) : 0; drumC.scale.set(1 + wob, 1, 1 + wob);
    show(pushL, t, T0(4) + 0.8, T0(5));
    // 42 M (S5)
    const bw = t >= T0(5) && t < T0(6) ? prog(t, T0(5) + 0.3, 0.9, ease.out) : 0; barW.visible = bw > 0.01; barW.scale.set(Math.max(0.01, bw * 2 * DR), 1, 1);
    show(l42, t, T0(5) + 1.0, T0(6));
    // cracks: briefly in S5 (threat), properly in S11-S12
    cracks.forEach((m, k) => { const a = t >= T0(5) + 1.6 && t < T0(6) ? 1 : t >= T0(11) + 0.4 && t < T0(12) + 2.0 ? 1 : 0; m.visible = a > 0 && k < (t < T0(6) ? 4 : Math.ceil(prog(t, T0(11) + 0.4, 1.8) * 10)); m.scale.set(DR + 0.55, (DR + 0.55) * domeSY, DR + 0.55); });
    show(crackL, t, T0(11) + 1.0, T0(12));
    // double shell cutaway (S6)
    const cut = t >= T0(6) + 0.4 && t < T0(7) + 0.2; outerF.visible = !cut; inner.visible = cut; ribs.children.forEach(r => r.visible = !(cut && Math.sin(r.userData.ph) > -0.05));
    show(dblL, t, T0(6) + 1.0, T0(7));
    // chains (S7) / rings (S12)
    chains.forEach((m, k) => { const st = T0(7) + 0.4 + k * 0.35; m.visible = domeOn && t >= st && t < T0(8) + 0.3 || (t >= T0(9) + 0.3 && t >= st); const th = Math.PI / 2 - m.userData.f; const r = Math.sin(th) * (DR + 0.9); const sq = 1 + (1 - prog(t, st, 0.5, ease.out)) * 0.4; m.scale.set(r * sq, r * sq, 22); m.position.y = DY + Math.cos(th) * (DR + 0.9) * domeSY; });
    ironM.emissiveIntensity = t >= T0(7) && t < T0(8) ? 0.4 : 0;
    show(chainL, t, T0(7) + 1.0, T0(8));
    rings.forEach((m, k) => { const st = T0(12) + D(12) * 0.45 + k * 0.3; m.visible = t >= st; const th = Math.PI / 2 - m.userData.f; const r = Math.sin(th) * (DR + 1.1); const sq = 1 + (1 - prog(t, st, 0.5, ease.out)) * 0.5; m.scale.set(r * sq, r * sq, 26); m.position.y = DY + Math.cos(th) * (DR + 1.1) * domeSY; });
    ringM.emissiveIntensity = t >= T0(12) && t < T0(13) ? 0.5 : 0;
    show(l1743, t, T0(12) + 0.2, T0(13)); show(mathL, t, T0(12) + 1.4, T0(13));
    // S8 scaffold, S9 della Porta
    scaff.visible = t >= T0(8) + 0.3 && t < T0(10);
    show(portaL, t, T0(9) + 0.2, T0(9) + 1.5); show(tallL, t, T0(9) + 1.6, T0(10));
    // 138 M (S10)
    const bh = t >= T0(10) && t < T0(11) ? prog(t, T0(10) + 0.4, 1.2, ease.out) : 0; barH.visible = bh > 0.01; barH.scale.set(1, Math.max(0.01, bh * 138), 1);
    show(l1590, t, T0(10) + 0.2, T0(10) + D(10) * 0.5); show(l138, t, T0(10) + D(10) * 0.5, T0(11));
    // finale: nave + facade + crowd
    nave.visible = t >= T0(16) + 0.4; if (nave.visible) { const k = prog(t, T0(16) + 0.4, 1.4, ease.out); nave.scale.set(1, Math.max(0.01, k), 1); }
    crowd.visible = t >= T0(16) + 1.2;
    show(l1626, t, T0(16) + D(16) * 0.4, T0(17));
    // Gus
    gus.visible = false;
    const fountainTop = FT.clone().setY(4.65);
    if (t < T0(1)) { gus.visible = true; gus.position.copy(fountainTop).add(V3(1.6, 0, 0)); gus.rotation.set(0, Math.PI + 0.3, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(16)) { gus.visible = true;
      const lt = V3(0.9, domeTop() + 16.2, 0);
      if (t < T0(14)) { gus.position.copy(fountainTop).add(V3(1.6, 0, 0)); gus.rotation.set(0, Math.PI + 0.3, 0); gus.userData.flap(t, t > T0(14) - 0.4); }
      else if (t < T0(15)) { const k = prog(t, T0(14), D(14), ease.inOut); const s0 = fountainTop.clone().add(V3(1.6, 0, 0)); gus.position.copy(s0).lerp(lt, k); gus.position.y += Math.sin(k * Math.PI) * 40; gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, k < 0.98); }
      else { const p = onDome(0.62, Math.PI / 2, 0.3); gus.position.copy(p); gus.rotation.set(-0.5, 0, 0); gus.userData.flap(t, t > T0(15) + D(15) * 0.5); } }
    else if (t >= T0(18) - 0.3) { gus.visible = true; const k = prog(t, T0(18) - 0.3, 1.0, ease.out); const top = V3(0.9, domeTop() + 16.2, 0); gus.position.copy(top).add(V3(lerp(-7, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    hugB.position.copy(gus.position).add(V3(0.3, 2.4, 1.0)); show(hugB, t, T0(15) + 0.3, T0(15) + D(15) * 0.5);
    shortB.position.copy(gus.position).add(V3(0.3, 2.4, 1.0)); show(shortB, t, T0(15) + D(15) * 0.5, T0(16));
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(18) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  domeSY = 1.28; const gd = onDome(0.62, Math.PI / 2, 0.3); domeSY = 1;
  dir.add({ t0: 0, orbit: { center: [FT.x + 1.6, 4.4, FT.z], radius: 3.2, radius2: 22, height: 0.6, height2: 11, a0: -1.8, a1: 2.6, lookY: 1.2 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 210.0, radius2: 154.0, height: 60, height2: 120, a0: -0.36, a1: 2.36, lookY: 40 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 0, 0], radius: 168.0, radius2: 133.0, height: 50, height2: 80, a0: 2.17, a1: -1.06, lookY: 70 }, push: 0 })
    .add({ t0: T0(3), from: { pos: [120, 50, 90], look: [0, 80, 0] }, to: { pos: [-40, 95, 80], look: [0, 84, 0] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, DY - 10, 0], radius: 84.0, radius2: 63.0, height: 40, height2: 20, a0: -1.53, a1: 1.53, lookY: 14 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, DY, 0], radius: 70.0, radius2: 53.2, height: 10, height2: 22, a0: 1.29, a1: -1.09, lookY: 6 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, DY, 0], radius: 63.0, radius2: 44.8, height: 26, height2: 12, a0: -1.19, a1: 1.19, lookY: 10 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, DY, 0], radius: 67.2, radius2: 50.4, height: 6, height2: 20, a0: 1.5, a1: -1.4, lookY: 6 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 50, 0], radius: 105.0, radius2: 77.0, height: 50, height2: 30, a0: -1.52, a1: 1.02, lookY: 20 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, DY, 0], radius: 84.0, radius2: 66.5, height: 10, height2: 24, a0: 1.49, a1: -0.89, lookY: 16 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [20, 0, 20], radius: 231.0, radius2: 175.0, height: 30, height2: 70, a0: -1.02, a1: 1.52, lookY: 70 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, DY, 0], radius: 56.0, radius2: 42.0, height: 30, height2: 18, a0: 0.82, a1: -1.22, lookY: 10 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, DY, 0], radius: 77.0, radius2: 56.0, height: 14, height2: 34, a0: -1.36, a1: 1.36, lookY: 14 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [FT.x + 14, 10, FT.z + 16], look: [FT.x + 1.6, 5, FT.z] }, to: { pos: [FT.x + 5, 6, FT.z + 4.5], look: [FT.x + 1.6, 5, FT.z] }, push: 0 })
    .add({ t0: T0(14), from: { pos: [FT.x + 40, 20, FT.z + 50], look: [FT.x, 15, FT.z] }, to: { pos: [26, DY + DR * 1.28 + 22, 50], look: [0, DY + DR * 1.28 + 12, 4] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(15), orbit: { center: [gd.x, gd.y, gd.z], radius: 8, radius2: 13, height: 2.5, height2: 4, a0: -0.5, a1: 0.6, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 120], radius: 224.0, radius2: 168.0, height: 40, height2: 80, a0: -1.05, a1: 1.15, lookY: 50 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 80], radius: 238.0, radius2: 196.0, height: 30, height2: 50, a0: 0.95, a1: -0.75, lookY: 60 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0.9, DY + DR * 1.28 + 16, 0], radius: 9, radius2: 6, height: 2.6, height2: 1.4, a0: 0.2, a1: 2.6, lookY: 0.3 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 1.2, at(/^1506/), T0(4) + 0.8, T0(5) + 1.0, T0(6) + 0.4, T0(7) + 0.4, T0(9) + 1.6, at(/^1590/), T0(11) + 1.0, at(/^1743/), T0(15) + D(15) * 0.5, T0(16) + 0.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.2, T0(2) + 0.1, T0(4) + 0.8, T0(5) + 1.0, T0(6) + 1.0, T0(7) + 1.0, T0(9) + 0.2, T0(9) + 1.6, T0(10) + 0.2, T0(10) + D(10) * 0.5, T0(11) + 1.0, T0(12) + 0.2, T0(12) + 1.4, T0(15) + 0.3, T0(15) + D(15) * 0.5, T0(16) + D(16) * 0.4, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 4; k++) sfx.push({ t: T0(2) + 0.6 + k * (D(2) - 0.6) / 4, type: 'ding' });
  for (let k = 0; k < 5; k++) sfx.push({ t: T0(12) + D(12) * 0.45 + k * 0.3, type: 'thud' });
  for (let k = 0; k < 3; k++) sfx.push({ t: T0(7) + 0.4 + k * 0.35, type: 'thud' });
  const flock = []; for (let k = 0; k < 14; k++) { const p = kit.pigeon(scene, 0.8); p.visible = false; flock.push(p); }
  on(t => flock.forEach((p, k) => { p.visible = t < T0(1); if (!p.visible) return; const u = (t * 0.35 + k / 14) % 1; const a = k * 0.45;
    p.position.set(FT.x - 20 + u * 40 + Math.sin(a) * 4, 3 + (k % 5) * 1.6 + Math.sin(t * 3 + k) * 0.5, FT.z - 6 + (k % 7) * 2); p.rotation.set(0, -Math.PI / 2, 0); p.userData.flap(t + k, true); }));
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

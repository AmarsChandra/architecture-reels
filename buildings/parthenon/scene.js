// Parthenon, Athens — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Refinements (floor curve, column belly, corner thickening, lean) are exaggerated so they read on a phone.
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
  camera.near = 0.05; camera.far = Math.max(camera.far, 3000); camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); sun.shadow.camera.updateProjectionMatrix();
  const MARBLE = 0xefe7d6;

  // ---------------- Acropolis + Athens ----------------
  kit.plane(scene, [4000, 4000], 0xcdbf9c, [0, -30.05, 0]);
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(95, 115, 30.5, 11), kit.mat(0xb59c76)); hill.scale.z = 0.55; hill.position.y = -15.2; hill.receiveShadow = true; scene.add(hill);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(95, 95, 0.1, 11), kit.mat(0xd9cbac)); top.scale.z = 0.55; top.position.y = -0.04; top.receiveShadow = true; scene.add(top);
  for (let n = 0; n < 14; n++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2 + (n % 3) * 0.6), kit.mat(0xa58d68)); const a = n * 2.1; r.position.set(Math.cos(a) * (52 + (n % 4) * 8), 0.2, Math.sin(a) * 30); scene.add(r); }
  const cityG = new THREE.Group(); cityG.position.y = -30; scene.add(cityG);
  kit.city(cityG, [-420, -320, 420, 320], { seed: 11, minH: 3, maxH: 10, cell: 16, fill: 0.75 });
  for (const [x, z, r, h] of [[-420, -700, 260, 90], [300, -800, 320, 70], [800, 100, 200, 80], [-850, 200, 260, 60]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8f9a6a)); m.scale.set(r, h, r * 0.7); m.position.set(x, -30, z); scene.add(m); }
  kit.water(scene, [4000, 900], [0, -30.6, 1600]);
  // little Erechtheion
  const ere = new THREE.Group(); ere.position.set(-12, 0, -34); scene.add(ere);
  kit.box(ere, [22, 1, 12], MARBLE, [0, 0, 0]); kit.box(ere, [16, 8, 9], 0xe3d9c5, [0, 1, 0]); kit.box(ere, [17, 1.2, 10], MARBLE, [0, 9, 0]);
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 8, 10), kit.mat(MARBLE)); c.position.set(10.5, 5, -4 + k * 1.6); ere.add(c); }

  // ---------------- temple geometry ----------------
  const LX = 34.7, LZ = 15.4, STY = 1.5, CH = 10.4;
  let amp = 0;
  const cv = (x, z) => amp * ((1 - (x / LX) ** 2) * 0.75 + (1 - (z / LZ) ** 2) * 0.25);
  const curved = [];
  const cbox = (parent, [w, h, d], color, [x, y, z], segs = [28, 1, 12]) => {
    const g = new THREE.BoxGeometry(w, h, d, ...segs); g.translate(x, y + h / 2, z);
    const m = new THREE.Mesh(g, color.isMaterial ? color : kit.mat(color)); m.castShadow = true; m.receiveShadow = true; parent.add(m);
    m.userData.orig = g.attributes.position.array.slice(); curved.push(m); return m; };
  const applyCurve = () => curved.forEach(m => { const a = m.geometry.attributes.position, o = m.userData.orig;
    for (let i = 0; i < a.count; i++) a.array[i * 3 + 1] = o[i * 3 + 1] + cv(o[i * 3], o[i * 3 + 2]); a.needsUpdate = true; m.geometry.computeVertexNormals(); });
  const temple = new THREE.Group(); scene.add(temple);
  for (let k = 0; k < 3; k++) cbox(temple, [2 * LX + 2.4 - k * 0.8 + 0.8, 0.5, 2 * LZ + 2.4 - k * 0.8 + 0.8], MARBLE, [0, k * 0.5, 0]);
  // columns: shared lathe geometry rebuilt when the profile changes
  let colGeo = null, lastKey = '';
  const colMat = new THREE.MeshStandardMaterial({ color: MARBLE, roughness: 0.75 });
  const cornerMat = new THREE.MeshStandardMaterial({ color: MARBLE, roughness: 0.75, emissive: 0x9fd0ff, emissiveIntensity: 0 });
  const colProf = (pinch, bulge, tp) => { const pts = []; for (let k = 0; k <= 14; k++) { const yn = k / 14; const r = lerp(0.85, 0.98 - 0.24 * yn, tp) + 0.26 * Math.sin(Math.PI * yn) * (bulge - pinch); pts.push(new THREE.Vector2(Math.max(0.2, r), yn * CH)); } return pts; };
  const cols = [];
  const addCol = (x, z, corner) => { const g = new THREE.Group(); g.position.set(x, STY, z); temple.add(g);
    const shaft = new THREE.Mesh(new THREE.BufferGeometry(), corner ? cornerMat : colMat); shaft.castShadow = true; g.add(shaft);
    const ech = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.8, 0.45, 18), kit.mat(MARBLE)); ech.position.y = CH + 0.22; g.add(ech);
    const aba = kit.box(g, [2.3, 0.4, 2.3], MARBLE, [0, CH + 0.45, 0]);
    g.userData = { shaft, corner, x, z }; cols.push(g); };
  const XS = [], ZS = []; for (let k = 0; k < 17; k++) XS.push(-32.8 + k * 4.1); for (let k = 0; k < 8; k++) ZS.push(-13.4 + k * 3.83);
  for (const x of XS) for (const z of [ZS[0], ZS[7]]) addCol(x, z, Math.abs(x) > 32);
  for (const x of [XS[0], XS[16]]) for (let k = 1; k < 7; k++) addCol(x, ZS[k], false);
  const ENT = STY + CH + 0.85;
  const ringPieces = (y, h, color, out) => { const res = [];
    for (const [a, b] of [[-34.85, -10.2], [-10.2, 10.2], [10.2, 34.85]]) for (const z of [-1, 1]) res.push(cbox(temple, [b - a, h, 2.6 + out], color, [(a + b) / 2, y, z * (LZ - 1.0 + out / 2)], [10, 1, 1]));
    for (const x of [-1, 1]) res.push(cbox(temple, [2.6 + out, h, 2 * LZ - 4.6], color, [x * (LX - 1.15 + out / 2), y, 0], [1, 1, 8]));
    return res; };
  const ents = ringPieces(ENT, 3.3, MARBLE, 0), band = ringPieces(ENT + 1.6, 0.5, 0x5f86b0, 0.1);
  // cella walls in 3 pieces each side
  const cella = []; const CW = 9.5, CL = 24;
  for (const [a, b] of [[-CL, -8], [-8, 8], [8, CL]]) for (const z of [-CW, CW]) cella.push(cbox(temple, [b - a, 11.2, 0.9], 0xe2d8c3, [(a + b) / 2, STY, z], [6, 1, 1]));
  for (const x of [-CL, CL]) { cella.push(cbox(temple, [0.9, 11.2, 2 * CW], 0xe2d8c3, [x, STY, 0], [1, 1, 6])); }
  const doorM = kit.box(temple, [0.3, 7, 4], 0x4a3a2a, [CL + 0.5, STY + 0.5, 0]);
  // roof: two end pediments + two slopes
  const RTOP = ENT + 3.3, RH = 4.3;
  const ps = new THREE.Shape(); ps.moveTo(-LZ - 0.3, 0); ps.lineTo(LZ + 0.3, 0); ps.lineTo(0, RH); ps.lineTo(-LZ - 0.3, 0);
  const peds = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(ps, { depth: 1.0, bevelEnabled: false }), kit.mat(MARBLE)); m.rotation.y = Math.PI / 2; m.position.set(s * 34.3 - 0.5, RTOP, 0); m.castShadow = true; temple.add(m); return m; });
  const roof = new THREE.Group(); temple.add(roof);
  const sl = Math.atan2(RH, LZ); const slen = Math.hypot(RH, LZ) + 0.5;
  for (const s of [-1, 1]) { const r = kit.box(roof, [70, 0.5, slen], 0xd9a58a, [0, 0, 0], { center: true }); r.position.set(0, RTOP + RH / 2, s * LZ / 2); r.rotation.x = s * sl; }
  // ---------------- Athena ----------------
  const GOLD = new THREE.MeshStandardMaterial({ color: 0xe9b93a, metalness: 0.7, roughness: 0.3, emissive: 0x3a2600 });
  const IVORY = kit.mat(0xf6ead2);
  const athena = new THREE.Group(); athena.position.set(-4, STY, 0); temple.add(athena); athena.visible = false;
  { kit.box(athena, [4, 1.2, 4], 0x8a7a64, [0, 0, 0]);
    const gown = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.1, 6.4, 16), GOLD); gown.position.y = 4.4; athena.add(gown);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 2.4, 14), GOLD); torso.position.y = 8.8; athena.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), IVORY); head.position.y = 10.6; athena.add(head);
    const helm = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 14), GOLD); helm.position.y = 11.5; athena.add(helm);
    const crest = kit.box(athena, [0.2, 0.6, 1.4], 0xd9473a, [0, 11.9, 0], { center: true });
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 24), GOLD); shield.rotation.z = Math.PI / 2; shield.position.set(1.8, 3.4, 1.6); shield.rotation.y = 0.0; athena.add(shield);
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.6, 8), IVORY); armL.position.set(0.3, 8.6, -1.6); armL.rotation.x = -1.2; athena.add(armL);
    kit.rod(athena, V3(0.3, 1.2, 1.4), V3(0.3, 12.4, 1.4), 0.12, 0xb38a3a);
    const nike = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.0, 10), GOLD); nike.position.set(0.3, 9.2, -2.9); athena.add(nike); }
  const barH = kit.box(scene, [0.4, 1, 0.4], 0xffd23a, [0, STY, 0], { unique: true });
  // ---------------- props ----------------
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  for (const [x, z] of [[24, LZ + 3], [30, LZ + 3], [36.5, LZ + 3], [36.5, 9], [-24, LZ + 3], [-30, LZ + 3]]) { kit.rod(scaff, V3(x, 0, z), V3(x, 18, z), 0.15, 0x9a6a3c); }
  for (const y of [5, 10, 15]) { kit.rod(scaff, V3(24, y, LZ + 3), V3(36.5, y, LZ + 3), 0.12, 0x9a6a3c); kit.rod(scaff, V3(36.5, y, LZ + 3), V3(36.5, y, 9), 0.12, 0x9a6a3c); kit.rod(scaff, V3(-24, y, LZ + 3), V3(-30, y, LZ + 3), 0.12, 0x9a6a3c); }
  kit.rod(scaff, V3(44, 0, 8), V3(40, 24, 0), 0.3, 0x8a5a30); kit.rod(scaff, V3(44, 0, -8), V3(40, 24, 0), 0.3, 0x8a5a30); kit.rod(scaff, V3(40, 24, 0), V3(30, 22, 0), 0.25, 0x8a5a30);
  const liftBlock = kit.box(scene, [2.2, 1.2, 2.2], MARBLE, [0, 0, 0], { center: true }); liftBlock.visible = false;
  const rope = kit.box(scene, [0.08, 1, 0.08], 0x5a4a3a, [0, 0, 0], { unique: true }); rope.visible = false;
  const workers = new THREE.Group(); scene.add(workers); kit.crowd(workers, 16, [20, LZ + 5, 46, LZ + 14], 0, 4); workers.visible = false;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), kit.mat(0x2b2b2b)); ball.visible = false; scene.add(ball);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.9 })); flash.visible = false; scene.add(flash);
  const debris = []; for (let n = 0; n < 40; n++) { const m = kit.box(scene, [1 + (n % 3) * 0.7, 0.8 + (n % 2), 1 + (n % 4) * 0.4], n % 5 ? MARBLE : 0xd9a58a, [0, 0, 0], { center: true }); m.visible = false; m.userData.v = V3(Math.cos(n * 2.4) * (8 + n % 7), 14 + (n * 7) % 16, Math.sin(n * 2.4) * (8 + n % 5)); debris.push(m); }
  const smokeP = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 10), new THREE.MeshStandardMaterial({ color: 0x8a8580, transparent: true, opacity: 0.6, depthWrite: false })); m.visible = false; scene.add(m); smokeP.push(m); }
  // finale lines
  const APEX = V3(0, 380, 0);
  const lineM = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  const lineGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); lineGeo.translate(0, 0.5, 0);
  const lines = cols.map(c => { const m = new THREE.Mesh(lineGeo, lineM); const a = V3(c.userData.x, STY + CH, c.userData.z); m.position.copy(a); const d = APEX.clone().sub(a); m.userData.len = d.length(); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.visible = false; scene.add(m); return m; });
  const apexStar = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a0 })); apexStar.position.copy(APEX); apexStar.visible = false; scene.add(apexStar);
  // labels
  const lbl8 = L('8 COLUMNS', [LX + 3, 19, 0], 2.6), sagL = L('SAGGY?', [0, 22, LZ + 4], 3.2, { color: '#ff8a6a' }), curveL = L('CURVED UP', [0, 22, LZ + 4], 3.2, { color: '#9fe3ff' });
  const pinchL = L('PINCHED?', [20, 18, LZ + 4], 2.6, { color: '#ff8a6a' }), bellyL = L('~1 INCH BELLY', [20, 18, LZ + 4], 2.6, { color: '#ffd23a' });
  const skinnyL = L('SKINNY?', [33, 17.5, LZ + 3], 2.4, { color: '#9fd0ff' }), fatL = L('FATTER', [33, 17.5, LZ + 3], 2.4, { color: '#ffd23a' }), leanL = L('LEANS IN', [LX + 2, 22, 0], 2.8, { color: '#ffd23a' });
  const l447 = L('447 BC', [0, 30, 8], 7), l438 = L('438 BC', [0, 30, 8], 7), l12 = L('12 M', [-4, 16.5, 4], 2.6), l1687 = L('1687', [0, 34, 8], 8, { color: '#ff8a6a' });
  const kmL = L('KILOMETERS UP!', [0, 0, 0], 3.2, { color: '#ffd23a' }), exL = L('(exaggerated)', [0, 0, 0], 1.6, { color: '#ffffff' });
  // Gus + ruler
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const ruler = new THREE.Group(); scene.add(ruler); ruler.visible = false;
  const rseg = []; for (let k = 0; k < 8; k++) { const m = kit.box(ruler, [0.42, 0.12, 0.2], 0xf2c230, [0, 0, 0], { center: true }); rseg.push(m); }
  const hmB = B('Hmm… curved.', [0, 0, 0], 1.0), noB = B('Not ONE straight line?!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L('THE PARTHENON', [0, 0, 0], 3.4), sub = L('Athens, Greece · 447 BC', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const tBoom = T0(12) + 1.4;
  const PIN = (o, f, u) => { camera.updateMatrixWorld(); const fw = V3(0, 0, 0); camera.getWorldDirection(fw); const up = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1); o.position.copy(camera.position).addScaledVector(fw, f).addScaledVector(up, u); };
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(-60, 120, 90);
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    // refinement parameters
    const sag = t >= T0(3) && t < T0(4) + 0.3 ? prog(t, T0(3) + 0.3, 1.0, ease.inOut) * (1 - prog(t, T0(4), 0.4)) : 0;
    const up = t >= T0(4) ? prog(t, T0(4) + 0.3, 1.2, ease.back) : 0;
    amp = -2.6 * sag + (t < T0(5) ? 2.2 * up : lerp(2.2, 0.9, prog(t, T0(5), 1.0)));
    const pinch = t >= T0(5) && t < T0(6) + 0.6 ? prog(t, T0(5) + 0.3, 1.0, ease.inOut) * (1 - prog(t, T0(6), 0.6)) : 0;
    const bulge = t >= T0(6) ? prog(t, T0(6) + 0.3, 1.0, ease.back) * (t < T0(7) ? 1 : lerp(1, 0.55, prog(t, T0(7), 1.0))) : 0;
    const tp = t >= T0(6) ? prog(t, T0(6) + 0.3, 1.0) : 0;
    const key = [pinch, bulge, tp].map(v => v.toFixed(3)).join();
    if (key !== lastKey) { lastKey = key; if (colGeo) colGeo.dispose(); colGeo = new THREE.LatheGeometry(colProf(pinch, bulge, tp), 20); cols.forEach(c => c.userData.shaft.geometry = colGeo); }
    applyCurve();
    const fat = t >= T0(8) ? 1 + 0.28 * prog(t, T0(8) + 0.3, 0.8, ease.back) : 1;
    cornerMat.emissiveIntensity = t >= T0(7) && t < T0(8) + 0.5 ? 0.55 + Math.sin(t * 8) * 0.2 : 0;
    const lean = t >= T0(9) ? 0.055 * prog(t, T0(9) + 0.3, 1.2, ease.out) : 0;
    // build-up in S10
    const tb = T0(10), tbE = T0(10) + D(10) * 0.62;
    const building = t >= tb && t < T0(11);
    cols.forEach((c, n) => { const ud = c.userData; const dl = Math.hypot(ud.x, ud.z) || 1; const a = lean;
      c.position.set(ud.x, STY + cv(ud.x, ud.z), ud.z); c.rotation.set(-(ud.z / dl) * a, 0, (ud.x / dl) * a);
      const sc = ud.corner ? fat : 1; let gy = 1;
      if (building) { const st = tb + 0.2 + ((ud.x + 34) / 68) * (tbE - tb - 1.2); gy = prog(t, st, 0.6, ease.out); }
      c.scale.set(sc, Math.max(0.01, gy), sc);
      c.visible = !(t >= tBoom && Math.abs(ud.x) < 9.5 && Math.abs(ud.z) > 10) && (!building || gy > 0.02); });
    const entOn = !building || t >= tbE; const entK = building ? prog(t, tbE, 0.5, ease.back) : 1;
    ents.concat(band).forEach((m, i) => { const j = i % 8; m.visible = entOn && !(t >= tBoom && (j === 2 || j === 3)); m.scale.y = 1; m.position.y = building ? (1 - entK) * 6 : 0; });
    cella.forEach((m, i) => { m.visible = !(t >= tBoom && (i === 2 || i === 3)); m.position.y = building ? -11.2 * (1 - prog(t, tb + 0.3, 1.5, ease.out)) : 0; m.scale.y = 1; });
    doorM.visible = !building || t > tb + 1.8;
    const roofK = building ? prog(t, tbE + 0.6, 0.5, ease.back) : 1;
    peds.forEach(p => { p.visible = !building || t >= tbE + 0.4; p.position.y = RTOP + cv(34, 0) * 0; });
    // roof lifts off for Athena (S11), gone after the blast
    const lift = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.1, 0.9, ease.inOut) : 0;
    roof.visible = t < tBoom && (!building || t >= tbE + 0.6) && lift < 0.98;
    roof.position.y = lift * 40 + (building ? (1 - roofK) * 8 : 0) + amp * 0.75;
    scaff.visible = workers.visible = building;
    liftBlock.visible = rope.visible = building; if (building) { const u = ((t - tb) * 0.45) % 1; liftBlock.position.set(30, 1 + u * 18, 0); rope.position.set(30, 1.6 + u * 18, 0); rope.scale.y = Math.max(0.01, 22 - (1.6 + u * 18)); }
    show(l447, t, tb + 0.2, tb + D(10) * 0.55); show(l438, t, tb + D(10) * 0.58, T0(11));
    // Athena
    athena.visible = t >= T0(11) + 0.7 && t < tBoom; if (athena.visible) { const k = prog(t, T0(11) + 0.7, 1.2, ease.out); athena.scale.setScalar(1); athena.position.y = STY - 13 * (1 - k); athena.position.x = -4; }
    const bk = t >= T0(11) + 2.0 && t < T0(12) ? prog(t, T0(11) + 2.0, 0.8, ease.out) : 0; barH.visible = bk > 0.01; barH.position.set(-4, STY, 3.8); barH.scale.set(1, Math.max(0.01, bk * 12), 1);
    show(l12, t, T0(11) + 2.6, T0(12));
    // 1687
    show(l1687, t, T0(12) + 0.2, T0(13));
    ball.visible = t >= T0(12) + 0.2 && t < tBoom; if (ball.visible) { const k = prog(t, T0(12) + 0.2, tBoom - T0(12) - 0.2); ball.position.set(lerp(-160, 0, k), lerp(20, 8, k) + Math.sin(k * Math.PI) * 40, lerp(120, 0, k)); }
    flash.visible = t >= tBoom && t < tBoom + 0.9; if (flash.visible) { const u = (t - tBoom) / 0.9; flash.position.set(0, 8, 0); flash.scale.setScalar(4 + u * 22); flash.material.opacity = 0.9 * (1 - u); }
    debris.forEach(m => { const u = t - tBoom; m.visible = u > 0 && u < 2.6; if (!m.visible) return; const v = m.userData.v; m.position.set(v.x * u, Math.max(0.4, 8 + v.y * u - 14 * u * u), v.z * u); m.rotation.set(u * 4, u * 3, 0); });
    smokeP.forEach((m, n) => { const u = t - tBoom - 0.1; m.visible = u > 0 && u < 3.2; if (!m.visible) return; m.position.set(Math.cos(n * 1.9) * 6, 8 + u * (3 + n % 3), Math.sin(n * 1.9) * 4); m.scale.setScalar(1 + u * 0.9); m.material.opacity = 0.6 * (1 - u / 3.2); });
    // labels
    show(lbl8, t, T0(1) + 1.2, T0(2) + 0.4); show(sagL, t, T0(3) + 0.9, T0(4)); show(curveL, t, T0(4) + 0.7, T0(5));
    show(pinchL, t, T0(5) + 0.9, T0(6)); show(bellyL, t, T0(6) + 1.0, T0(7)); show(skinnyL, t, T0(7) + 1.4, T0(8)); show(fatL, t, T0(8) + 0.8, T0(9)); show(leanL, t, T0(9) + 1.0, T0(10));
    // finale lines
    lines.forEach((m, n) => { const k = prog(t, T0(16) + 0.3 + (n % 8) * 0.06, 2.2, ease.inOut); m.visible = t >= T0(16) + 0.3 && t < T0(17); m.scale.set(1, Math.max(0.01, k * m.userData.len), 1); });
    apexStar.visible = t >= T0(16) + 2.4 && t < T0(17); if (apexStar.visible) pop(apexStar, t, T0(16) + 2.4, 0.6);
    // Gus
    gus.visible = false; ruler.visible = false;
    const step = (x, z) => V3(x, 1.5 + cv(x, z), z);
    if (t < T0(1)) { gus.visible = true; gus.position.set(40, 0, 10); gus.rotation.set(0, -0.9, 0); gus.userData.flap(t, false); gus.position.y += Math.abs(Math.sin(t * 5)) * 0.08; }
    else if (t >= T0(13) && t < T0(16)) { gus.visible = true; const k = prog(t, T0(13), D(13) + 0.6, ease.inOut);
      const x = lerp(24, 16, k); gus.position.copy(step(x, LZ + 0.6)); gus.position.y += Math.abs(Math.sin(t * 9)) * 0.1; gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, t < T0(13) + 0.8);
      if (t < T0(13) + 0.8) gus.position.y += (1 - prog(t, T0(13), 0.8)) * 6;
      ruler.visible = t >= T0(14) - 0.2; ruler.position.copy(gus.position).add(V3(-0.9, 0.5, 0.3));
      const bend = t >= T0(15) ? prog(t, T0(15) + 0.4, 1.0, ease.back) * 1.4 : 0;
      let px = 0, py = 0, ang = 0; rseg.forEach((m, i) => { ang = bend * (i - 3.5) / 8; m.position.set(-1.7 + i * 0.42, Math.abs(i - 3.5) ** 2 * 0.04 * bend * 2.5, 0); m.rotation.z = -ang * 2; }); }
    else if (t >= T0(18) - 0.3) { gus.visible = true; const k = prog(t, T0(18) - 0.3, 1.0, ease.out); const pk = V3(34.4, RTOP + RH + 0.05, 0); gus.position.copy(pk).add(V3(lerp(8, 0, k), lerp(5, 0, k), lerp(7, 0, k))); gus.rotation.set(0, 1.2, 0); gus.userData.flap(t, k < 0.98); }
    hmB.position.copy(gus.position).add(V3(0.2, 2.3, 0.4)); show(hmB, t, T0(14) + 0.8, T0(15));
    noB.position.copy(gus.position).add(V3(0.2, 2.3, 0.4)); show(noB, t, T0(15) + 1.0, T0(16));
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(18) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [40, 0.8, 10], radius: 4, radius2: 13, height: 1.0, height2: 10, a0: -0.6, a1: 2.4, lookY: 1.0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [6, 0, 0], radius: 70, radius2: 46, height: 12, height2: 16, a0: 0.4, a1: 2.60, lookY: 8 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [70, 6, 40], look: [30, 8, 0] }, to: { pos: [46, 12, 14], look: [32, 8, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 70, radius2: 48, height: 3, height2: 4, a0: -0.25, a1: 0.75, lookY: 6 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 66, radius2: 45, height: 2.5, height2: 5, a0: 0.35, a1: -1.05, lookY: 6 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [18, 0, LZ], radius: 22, radius2: 13, height: 5, height2: 7, a0: -0.6, a1: 1.60, lookY: 7 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [16, 0, LZ], radius: 18, radius2: 11, height: 7, height2: 6, a0: 0.6, a1: -1.40, lookY: 7 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [32.8, 0, LZ - 1], radius: 26, radius2: 14, height: 4, height2: 3, a0: 0.2, a1: 2.00, lookY: 9 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [32.8, 0, LZ - 1], radius: 20, radius2: 19, height: 6, height2: 8, a0: 1.3, a1: -0.50, lookY: 7 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [30, 0, 0], radius: 34, radius2: 26, height: 4, height2: 8, a0: 0.9, a1: 2.6, lookY: 9 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [10, 0, 6], radius: 80, radius2: 50, height: 22, height2: 18, a0: 0.2, a1: 2.20, lookY: 6 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-4, 0, 0], radius: 26, radius2: 12, height: 30, height2: 21, a0: 1.2, a1: -0.80, lookY: 6 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 72, radius2: 48, height: 18, height2: 28, a0: -1.0, a1: 1.2, lookY: 8 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [34, 12, LZ + 22], look: [20, 2, LZ] }, to: { pos: [26, 5, LZ + 10], look: [19, 2, LZ] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [16, 1.5, LZ + 0.6], radius: 6, radius2: 4.5, height: 1.8, height2: 1.4, a0: 1.0, a1: -0.6, lookY: 0.8 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [15.4, 1.5, LZ + 0.6], radius: 6, radius2: 4.0, height: 1.6, height2: 2.6, a0: -1.0, a1: 1.1, lookY: 1.0 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 120, radius2: 640, height: 10, height2: 120, a0: -1.2, a1: 2.2, lookY: 30, lookY2: 190 }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 82, radius2: 56, height: 10, height2: 14, a0: 0.9, a1: -0.50, lookY: 9 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [34.4, RTOP + RH, 0], radius: 8, radius2: 5.5, height: 2.4, height2: 1.4, a0: 1.0, a1: 2.6, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { const k = prog(t, T0(16), D(16) * 0.8, ease.inOut); camera.lookAt(0, lerp(30, 200, k), 0); }
    camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    if (t >= T0(16) && t < T0(17)) { PIN(kmL, 40, 12.5); PIN(exL, 40, -12); }
    if (t >= T0(17) && t < T0(18)) { PIN(title, 40, 12.5); PIN(sub, 40, 8.8); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); show(kmL, t, T0(16) + 2.6, T0(17)); show(exL, t, T0(16) + 3.0, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 1.2, T0(3) + 0.9, T0(4) + 0.7, T0(6) + 1.0, T0(8) + 0.8, at(/^447/), at(/^438/), T0(11) + 0.7, tBoom, T0(15) + 0.4, T0(16) + 2.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.2, T0(3) + 0.9, T0(4) + 0.7, T0(5) + 0.9, T0(6) + 1.0, T0(7) + 1.4, T0(8) + 0.8, T0(9) + 1.0, T0(10) + 0.2, T0(11) + 2.6, T0(12) + 0.2, T0(14) + 0.8, T0(15) + 1.0, T0(16) + 2.6, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tBoom, type: 'thud' }, { t: tBoom + 0.15, type: 'thud' }, { t: T0(11) + 0.7, type: 'ding' }, { t: T0(16) + 2.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

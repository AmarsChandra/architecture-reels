// Kunsthaus Graz — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 1, far: 800 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- old town + river ----------------
  kit.plane(scene, [3000, 3000], 0xcfc6b4, [0, -0.02, 0]);
  kit.water(scene, [3000, 46], [0, 0.02, 52]);
  kit.box(scene, [3000, 0.6, 3], 0xb8ad98, [0, -0.3, 28]); kit.box(scene, [3000, 0.6, 3], 0xb8ad98, [0, -0.3, 76]);
  kit.box(scene, [10, 1.2, 52], 0xa89f8d, [-90, 0, 52]); for (const x of [-95, -85]) kit.box(scene, [0.4, 1.2, 52], 0x555b61, [x, 1.2, 52]);
  const roofC = [0xb5523a, 0xa6472f, 0xc0603f, 0x9c4430];
  const wallC = [0xf1e6cf, 0xe8d8b8, 0xf3efe4, 0xe9cfa8, 0xdcd3c2];
  const rH = rng(12);
  const house = (x, z, w, d, h, rot = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    kit.box(g, [w, h, d], wallC[Math.floor(rH() * 5)], [0, 0, 0]);
    const R = d / 2 * 1.15, rg = new THREE.CylinderGeometry(R, R, w + 0.6, 3); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2);
    const r = new THREE.Mesh(rg, kit.mat(roofC[Math.floor(rH() * 4)])); r.scale.set(1, 0.6, 1); r.position.y = h + R * 0.3; r.castShadow = true; g.add(r);
    for (let k = 0; k < Math.floor(w / 4); k++) for (let f = 0; f < Math.floor(h / 4); f++) kit.box(g, [1.1, 1.5, 0.1], 0x3c4a58, [-w / 2 + 2 + k * 4, 1.6 + f * 4, d / 2 + 0.02]);
    return g; };
  // across the river (old town) and on our bank
  for (let z = 92; z < 260; z += 22) for (let x = -260; x < 260; x += 0) { const w = 12 + rH() * 14; house(x + w / 2, z + rH() * 4, w, 14, 10 + rH() * 10, Math.PI); x += w + 2; }
  for (let z = -60; z > -240; z -= 22) for (let x = -260; x < 260; x += 0) { const w = 12 + rH() * 14; if (!(Math.abs(x + w / 2) < 60 && z > -80)) house(x + w / 2, z, w, 14, 10 + rH() * 10); x += w + 2; }
  for (let x = -260; x < 260; x += 0) { const w = 12 + rH() * 12; if (x + w < -46 || x > 48) house(x + w / 2, 8, w, 14, 10 + rH() * 8); x += w + 2; }
  // the castle hill with a clock tower
  const hill = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(P.grass)); hill.scale.y = 0.55; hill.position.set(120, 0, 300); scene.add(hill);
  kit.box(scene, [9, 16, 9], 0xf1e6cf, [120, 58, 300]); const cRoof = new THREE.Mesh(new THREE.ConeGeometry(7, 8, 4), kit.mat(0x6b4a2a)); cRoof.rotation.y = Math.PI / 4; cRoof.position.set(120, 78, 300); scene.add(cRoof);
  for (let n = 0; n < 30; n++) kit.tree(scene, [120 + Math.cos(n * 2.4) * (40 + (n % 4) * 15), 0, 300 + Math.sin(n * 2.4) * (40 + (n % 4) * 15)], 3);
  const peds = []; for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.userData.n = n; peds.push(p); }
  // night sky dome
  const domeC = document.createElement('canvas'); domeC.width = 4; domeC.height = 256; const dg = domeC.getContext('2d');
  const dgr = dg.createLinearGradient(0, 0, 0, 256); dgr.addColorStop(0, '#060b1e'); dgr.addColorStop(0.5, '#14244a'); dgr.addColorStop(1, '#2b3c66'); dg.fillStyle = dgr; dg.fillRect(0, 0, 4, 256);
  const domeT = new THREE.CanvasTexture(domeC); domeT.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2200, 24, 16), new THREE.MeshBasicMaterial({ map: domeT, side: THREE.BackSide, fog: false, transparent: true, opacity: 0, depthWrite: false }));
  dome.renderOrder = -5; scene.add(dome);

  // ---------------- the polite box ----------------
  const box = new THREE.Group(); scene.add(box); box.visible = false;
  kit.box(box, [56, 22, 36], 0xe8dcc4, [0, 0, 0]);
  for (let k = 0; k < 9; k++) for (let f = 0; f < 4; f++) kit.box(box, [3, 3, 0.2], 0x3c4a58, [-24 + k * 6, 3 + f * 5, 18.05]);
  const brg = new THREE.CylinderGeometry(20, 20, 56.6, 3); brg.rotateZ(Math.PI / 2); brg.rotateX(-Math.PI / 2); const bRoof = new THREE.Mesh(brg, kit.mat(0xb5523a)); bRoof.scale.set(1, 0.45, 1); bRoof.position.y = 22 + 20 * 0.225; box.add(bRoof);

  // ---------------- the blob ----------------
  const A = 32, BH = 17, C = 22, CY = 12.5;
  const blob = new THREE.Group(); blob.position.y = CY; scene.add(blob);
  const bG = new THREE.SphereGeometry(1, 72, 40); const pa = bG.attributes.position.array;
  for (let i = 0; i < pa.length; i += 3) { if (pa[i + 1] < -0.3) pa[i + 1] = -0.3 + (pa[i + 1] + 0.3) * 0.22; const x = pa[i]; pa[i + 1] += 0.08 * Math.sin(x * 2.4) * Math.max(0, pa[i + 1]); }
  bG.computeVertexNormals();
  const skinM = new THREE.MeshStandardMaterial({ color: 0x2e5fa8, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 1 });
  const skin = new THREE.Mesh(bG, skinM); skin.scale.set(A, BH, C); skin.castShadow = skin.receiveShadow = true; blob.add(skin);
  const panels = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(1.004, 30, 14)), new THREE.LineBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.55 }));
  panels.scale.set(A, BH, C); blob.add(panels);
  // glass ground floor
  const gGlass = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48), new THREE.MeshStandardMaterial({ color: 0x9fc6dc, roughness: 0.15, transparent: true, opacity: 0.55 }));
  gGlass.scale.set(A * 0.82, 7.2, C * 0.82); gGlass.position.y = 3.6; scene.add(gGlass);
  // interior (cutaway)
  const inside = new THREE.Group(); blob.add(inside); inside.visible = false;
  const fl = new THREE.Mesh(new THREE.CircleGeometry(1, 40), kit.mat(0xe9e4da)); fl.rotation.x = -Math.PI / 2; fl.scale.set(A * 0.9, C * 0.9, 1); fl.position.y = -3; inside.add(fl);
  const paint = new THREE.Group(); inside.add(paint);
  kit.box(paint, [6, 4, 0.3], 0x6b4a2a, [0, 0, 0], { center: true }); kit.box(paint, [5.2, 3.2, 0.35], 0xe8402f, [0, 0, 0], { center: true }); kit.box(paint, [2, 1.6, 0.4], 0xffd23a, [-0.8, 0.4, 0], { center: true });
  const visitors = []; for (let n = 0; n < 10; n++) { const p = kit.person(inside, [-18 + n * 4, -3, (n % 3 - 1) * 5], 1); visitors.push(p); }
  const xWall = L('✕', [0, 0, 0], 8, { color: '#ff4a2e', stroke: '#ffffff' });
  // nozzles
  const surf = (x, z) => { const q = 1 - (x / A) ** 2 - (z / C) ** 2; return q > 0 ? BH * Math.sqrt(q) * (1 + 0.08 * Math.sin(x / A * 2.4)) : 0; };
  const nozzles = [], beams = [];
  const nozM = new THREE.MeshStandardMaterial({ color: 0x2e5fa8, roughness: 0.22, metalness: 0.35 });
  const capM = new THREE.MeshStandardMaterial({ color: 0xdff3ff, emissive: 0xbfe8ff, emissiveIntensity: 0.6, side: THREE.DoubleSide });
  const nzPos = [[-20, -4], [-14, 4], [-8, -8], [-4, 2], [2, -6], [8, 3], [13, -9], [17, 1], [-17, -11], [21, -6], [4, 9], [-10, 10]];
  nzPos.forEach(([x, z], n) => { const y = surf(x, z) - 1.2, len = n === 4 ? 12 : 6 + (n % 3) * 1.5;
    const g = new THREE.Group(); g.position.set(x, y, z); blob.add(g);
    const dirZ = n === 4 ? -1 : -0.6 + (n % 4) * 0.25, dirX = (n % 5 - 2) * 0.15;
    const pts = [V3(0, 0, 0), V3(0, len * 0.5, 0), V3(dirX * len * 0.5, len * 0.85, dirZ * len * 0.45), V3(dirX * len, len * 0.95, dirZ * len)];
    const curve = new THREE.CatmullRomCurve3(pts); const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 1.6, 14), nozM); tube.castShadow = true; g.add(tube);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), capM); cap.position.copy(pts[3]); cap.lookAt(pts[3].clone().add(curve.getTangent(1))); g.add(cap);
    g.userData = { tip: pts[3].clone().add(g.position) }; nozzles.push(g);
    const bm = new THREE.Mesh(new THREE.ConeGeometry(3.2, 14, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
    bm.position.set(x, y - 7, z); blob.add(bm); bm.visible = false; beams.push(bm); });
  // the Needle
  const needle = new THREE.Group(); blob.add(needle);
  const nG = new THREE.Mesh(new THREE.BoxGeometry(5, 3.6, 26), new THREE.MeshStandardMaterial({ color: 0xbfe3f5, roughness: 0.1, transparent: true, opacity: 0.5 })); nG.position.z = 13; needle.add(nG);
  for (const [y, x] of [[-1.8, -2.5], [-1.8, 2.5], [1.8, -2.5], [1.8, 2.5]]) kit.box(needle, [0.25, 0.25, 26], 0xdfe6ea, [x, y, 13], { center: true });
  const needleFolk = [0, 1, 2].map(n => kit.person(needle, [0, -1.8, 8 + n * 5], 0.9));
  const NX = -22, NY = surf(-22, 6) - 4;
  // BIX: 56 x 25 ring lamps on the river face
  const NC = 56, NR = 25, nI = NC * NR;
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.33, 0.07, 5, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), nI);
  const lampOK = new Uint8Array(nI); const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), zAx = V3(0, 0, 1), one = V3(1, 1, 1), zero = V3(0.001, 0.001, 0.001);
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const i = r * NC + c, x = (-0.8 + 1.6 * c / (NC - 1)) * A, y = (-0.12 + 0.9 * r / (NR - 1)) * BH;
    const k = 1 - (x / A) ** 2 - (y / BH) ** 2; if (k < 0.05) { mtx.compose(V3(0, 0, 0), q, zero); rings.setMatrixAt(i, mtx); continue; }
    lampOK[i] = 1; const z = C * Math.sqrt(k) + 0.25, nrm = V3(x / (A * A), y / (BH * BH), z / (C * C)).normalize(); q.setFromUnitVectors(zAx, nrm); mtx.compose(V3(x, y, z), q, one); rings.setMatrixAt(i, mtx); }
  rings.instanceMatrix.needsUpdate = true; blob.add(rings);
  const cOff = new THREE.Color(0x24497f), cOn = new THREE.Color(0xfff6e2), cTmp = new THREE.Color();
  for (let i = 0; i < nI; i++) rings.setColorAt(i, cOff);
  const FONT = { G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'], U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'], ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'] };
  const msg = 'GUS! GUS! '; const msgCols = []; for (const ch of msg) { for (let k = 0; k < 5; k++) msgCols.push(FONT[ch].map(row => row[k] === '#')); msgCols.push([0, 0, 0, 0, 0, 0, 0].map(() => false)); }

  // ---------------- labels / props ----------------
  const nicks = [['HIPPO?', -30, 34], ['SEA SLUG?', 26, 30], ['WHALE?', 0, 40]].map(([s, x, y]) => L(s, [x, y, 6], 6.5, { color: '#cfe3ff' }));
  const alien = L('FRIENDLY ALIEN', [0, 48, 6], 6, { color: '#ffd23a' });
  const lbl930 = L('930 LAMPS', [0, 0, 0], 4.8), lbl900 = L('900 M²', [0, 0, 0], 4.2), lbl56 = L('56 × 25 PX', [0, 0, 0], 4.6);
  const lbl2003 = L('2003', [0, 0, 0], 8);
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gusB = B('Finally, fame.', [0, 0, 0], 3.6), zzz = B('Zzz…', [0, 0, 0], 2.2), nextB = B('Next?', [0, 0, 0], 2.2);
  const title = L('KUNSTHAUS GRAZ', [0, 0, 0], 3.4), sub = L('Graz, Austria · 2003', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const fogDay = scene.fog.color.clone(), fogNight = new THREE.Color(0x1a2a4c);
  const nozTip = nozzles[3].userData.tip; // Gus's nozzle (world = blob-local + CY)
  on(t => {
    sun.target.position.set(0, 0, 0);
    const gk = prog(t, T0(16) - 0.2, 1.6); setGolden(gk);
    const night = clamp(prog(t, T0(9), 1.0) - prog(t, T0(15) - 0.6, 1.2));
    dome.material.opacity = night; sun.intensity = 2.6 * (1 - 0.85 * night); hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.7 * night);
    if (night > 0) scene.fog.color.copy(fogDay).lerp(fogNight, night); else if (gk === 0) scene.fog.color.copy(fogDay);
    // pedestrians: on the bridge in S3 walking away; elsewhere strolling the quay
    peds.forEach(p => { const n = p.userData.n; if (t >= T0(3) && t < T0(4)) { p.position.set(-90 + ((n % 3) - 1) * 1.5, 1.2, 30 + ((n * 3.1 + (t - T0(3)) * 3) % 46)); p.rotation.y = 0; }
      else { const d = n % 2 ? 1 : -1; p.position.set(d * (-80 + ((n * 11 + t * 1.3) % 160)), 0, 24 + (n % 3)); p.rotation.y = d * Math.PI / 2; }
      p.position.y += Math.abs(Math.sin(t * 7 + n)) * 0.08; });
    // S1-S4 polite box then splat
    box.visible = t >= T0(1) && t < T0(4) + 0.8;
    if (box.visible) { const k = prog(t, T0(1) + 0.1, 0.6, ease.back), sq = prog(t, T0(4) + 0.3, 0.5, ease.in); box.scale.set(1 + sq * 0.3, Math.max(0.01, k * (1 - sq)), 1 + sq * 0.3); }
    zzz.position.set(-90, 5, 56); show(zzz, t, T0(3) + 1.2, T0(4));
    const blobOn = t < T0(1) ? false : t >= T0(4) + 0.6;
    blob.visible = blobOn; gGlass.visible = blobOn;
    if (blobOn) { const u = t - (T0(4) + 0.6), dropK = prog(t, T0(4) + 0.6, 0.5, ease.in);
      blob.position.y = CY + (1 - dropK) * 60; const w = u > 0.5 ? Math.exp(-(u - 0.5) * 2.2) * Math.sin((u - 0.5) * 14) * 0.18 : 0;
      blob.scale.set(1 + w, 1 - w, 1 + w); }
    // S5 nicknames
    nicks.forEach((l, n) => show(l, t, T0(5) + 0.3 + n * 0.6, T0(6)));
    show(alien, t, T0(5) + 2.6, T0(6));
    // S6 cutaway, S7 nozzles grow + light beams
    const cut = (t >= T0(6) && t < T0(8)) ? prog(t, T0(6), 0.6) : 0;
    skinM.opacity = 1 - 0.72 * cut; skinM.depthWrite = cut < 0.1; inside.visible = cut > 0.05;
    const slide = prog(t, T0(6) + 1.5, 1.6, ease.in); paint.position.set(6 + slide * 6, 6 - slide * 8.5, -10 + slide * 2); paint.rotation.set(0, 0, -0.7 - slide * 0.8);
    xWall.position.set(6, CY + 9, -6); show(xWall, t, T0(6) + 2.9, T0(7));
    nozzles.forEach((g, n) => { const k = t < T0(7) ? 0 : prog(t, T0(7) + 0.2 + n * 0.12, 0.6, ease.back); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.01; });
    beams.forEach((b, n) => { b.visible = t >= T0(7) + 1.8 + n * 0.08 && t < T0(8); });
    // S8 panels
    const pk = t >= T0(8) && t < T0(9) ? prog(t, T0(8) + 0.2, 2.8, ease.inOut) : 0;
    panels.visible = pk > 0; panels.geometry.setDrawRange(0, Math.floor(panels.geometry.attributes.position.count * pk));
    // needle
    const nk = prog(t, T0(15) + 0.4, 2.0, ease.inOut);
    needle.visible = t >= T0(15); needle.position.set(NX, NY, lerp(-14, 6, nk)); needleFolk.forEach((p, n) => { p.visible = nk > 0.9; p.position.y = -1.8 + Math.abs(Math.sin(t * 6 + n)) * 0.06; });
    // BIX
    const bixOn = t >= T0(10);
    rings.visible = t >= T0(9) || t < 0;
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const i = r * NC + c; if (!lampOK[i]) continue; let v = 0;
      if (t >= T0(10) && t < T0(11)) v = ((Math.sin(i * 12.9898) * 43758.5) % 1 + 1) % 1 < prog(t, T0(10), 1.6) ? (Math.sin(t * 30 + i) > 0 ? 1 : 0.4) : 0;
      else if (t >= T0(11) && t < T0(12)) v = c < prog(t, T0(11) + 0.2, 2.2) * NC ? 0.85 : 0;
      else if (t >= T0(12) && t < T0(14)) { const cx = NC / 2 + Math.sin(t * 1.3) * 18, cy = NR / 2 + Math.cos(t * 1.7) * 6, d = Math.hypot(c - cx, (r - cy) * 1.4); v = 0.5 + 0.5 * Math.sin(d * 0.7 - t * 6); v = v > 0.6 ? 1 : v * 0.3; }
      else if (t >= T0(14) && t < T0(15) + 0.6) { const sc = Math.floor((t - T0(14)) * 12) + 0, col = (c + sc) % msgCols.length, row = NR - 1 - Math.floor((NR - 7) / 2) - r; v = row >= 0 && row < 7 && msgCols[col][row] ? 1 : 0.05; }
      else if (t >= T0(15) + 0.6) { v = 0.5 + 0.5 * Math.sin(c * 0.25 + r * 0.3 - t * 3); v = v > 0.75 ? 0.9 : 0; }
      if (!bixOn) v = 0;
      cTmp.copy(cOff).lerp(cOn, v); rings.setColorAt(i, cTmp); }
    rings.instanceColor.needsUpdate = true;
    lbl930.position.set(-24, CY + 22, 22); show(lbl930, t, T0(11) + 0.8, T0(12)); lbl900.position.set(24, CY + 22, 22); show(lbl900, t, T0(11) + 3.0, T0(12));
    lbl56.position.set(0, CY + 24, 20); show(lbl56, t, T0(12) + 2.6, T0(13));
    // Gus
    gus.visible = false;
    const tip = V3(nozTip.x, nozTip.y + CY, nozTip.z);
    const roofSpot = V3(0, CY + surf(0, 8) + 0.1, 8);
    if (t >= T0(13) && t < T0(15)) { gus.visible = true; const k = prog(t, T0(13), 1.0, ease.out);
      gus.position.copy(roofSpot).add(V3(lerp(-20, 0, k), lerp(14, 0, k), lerp(10, 0, k))); gus.rotation.set(0, t >= T0(14) + 1.5 ? 0 : 0.6, 0); gus.userData.flap(t, k < 0.98 || (t > T0(14) + 1.5 && Math.sin(t * 5) > 0.7)); }
    else if (t >= T0(18) - 0.3) { gus.visible = true; const k = prog(t, T0(18) - 0.3, 1.0, ease.out); gus.position.copy(tip).add(V3(lerp(-10, 0, k), lerp(8, 1.1, k), lerp(6, 0, k))); gus.rotation.set(0, 0.5, 0); gus.userData.flap(t, k < 0.98); }
    gusB.position.copy(roofSpot).add(V3(0.6, 3.2, 0.4)); show(gusB, t, T0(14) + 1.8, T0(15));
    nextB.position.copy(tip).add(V3(0.4, 3.6, 0.3)); show(nextB, t, T0(18) + 0.6, 1e9);
    lbl2003.position.set(-24, CY + 26, 10); show(lbl2003, t, T0(16) + 0.4, T0(17));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [0, 0, 0], radius: 150, radius2: 70, height: 70, height2: 26, a0: -2.2, a1: -0.4, lookY: 6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), from: { pos: [70, 22, 100], look: [0, 8, 0] }, to: { pos: [40, 14, 66], look: [0, 10, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(2), from: { pos: [34, 10, 56], look: [0, 10, 0] }, to: { pos: [14, 9, 36], look: [0, 10, 0] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-66, 7, 84], look: [-90, 3, 44] }, to: { pos: [-112, 12, 84], look: [-90, 3, 48] }, push: 0, drift: 0.4 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 100, radius2: 72, height: 22, height2: 30, a0: -0.8, a1: 0.5, lookY: 14 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 105, radius2: 85, height: 30, height2: 22, a0: 0.9, a1: -0.2, lookY: 22 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 72, radius2: 44, height: 30, height2: 20, a0: 1.0, a1: 0.1, lookY: 11 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 88, radius2: 66, height: 52, height2: 62, a0: -0.5, a1: 0.9, lookY: 24 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 80, radius2: 58, height: 34, height2: 26, a0: 1.6, a1: 0.6, lookY: 18 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 86, radius2: 74, height: 26, height2: 16, a0: -0.7, a1: 0.3, lookY: 16 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [-8, 7, 86], look: [0, 18, 0] }, to: { pos: [10, 12, 72], look: [0, 20, 0] }, push: 0 })
    .add({ t0: T0(11), from: { pos: [-50, 8, 88], look: [0, 18, 0] }, to: { pos: [44, 14, 82], look: [0, 20, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 92, radius2: 72, height: 10, height2: 20, a0: -0.6, a1: 0.6, lookY: 20 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [26, CY + 34, 52], look: [0, CY + 18, 8] }, to: { pos: [14, CY + 26, 36], look: [0, CY + 17, 8] }, push: 0, drift: 0.5 })
    .add({ t0: T0(14), from: { pos: [-10, CY + 10, 70], look: [0, CY + 12, 0] }, to: { pos: [6, CY + 14, 50], look: [0, CY + 15, 6] }, push: 0, drift: 0.4 })
    .add({ t0: T0(15), orbit: { center: [NX, 0, 0], radius: 80, radius2: 56, height: 34, height2: 26, a0: 1.3, a1: 0.1, lookY: 24 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [-100, 7, 84], look: [0, 14, 0] }, to: { pos: [-48, 12, 80], look: [0, 16, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 100, radius2: 84, height: 30, height2: 44, a0: 0.7, a1: -0.3, lookY: 14 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [nozTip.x, nozTip.y + CY, nozTip.z], radius: 9, radius2: 7, height: 3.5, height2: 2.5, a0: 0.2, a1: 1.4, lookY: 1.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 1.1, T0(5) + 2.6, T0(6) + 2.9, T0(10), at(/^930/), at(/^900/), at(/^56/), T0(14) + 1.8, at(/^2003/), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.1, T0(3) + 1.2, T0(5) + 0.3, T0(5) + 0.9, T0(5) + 1.5, T0(5) + 2.6, T0(6) + 2.9, T0(11) + 0.8, T0(11) + 3.0, T0(12) + 2.6, T0(14) + 1.8, T0(16) + 0.4, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 12; n += 3) sfx.push({ t: T0(7) + 0.4 + n * 0.12, type: 'pop' });
  sfx.push({ t: T0(4) + 1.1, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}

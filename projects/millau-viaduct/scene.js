// Millau Viaduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { XA, PX, PH, TX, XJ, DW, DD, MAST, deckY, deckZ, deckP, tangent, normal, groundAt, height, riverX, TOWN, STREET_X, terrain, forest, withFollow, setRod, segBox, frustum, roadTexture, miniCar, truck, satellite, eiffel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D_ = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 520; scene.fog.far = 2300;
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- world: Tarn valley ----------------
  terrain(kit, scene);
  kit.water(scene, [3000, 3000], [0, 0.8, 0]);
  const rT = rng(9);
  // trees on the slopes and plateaus (not on the bridge line, roads or the town)
  const trees = [];
  for (let tries = 0; trees.length < 5200 && tries < 40000; tries++) {
    const x = -620 + rT() * 1200, z = -460 + rT() * 760;
    const clump = Math.sin(x * 0.021 + 1.3) * Math.sin(z * 0.027) + Math.sin(x * 0.007 - z * 0.011) * 0.6;
    if (clump < 0.05 && rT() > 0.12) continue;
    if (Math.abs(z - deckZ(x)) < 9 && Math.abs(x) < 330) continue;
    if (PX.some(px => Math.hypot(x - px, z - deckZ(px)) < 9)) continue;
    if (Math.abs(x - riverX(z)) < 13) continue;
    if (x > TOWN[0] - 6 && x < TOWN[2] + 6 && z > TOWN[1] - 6 && z < TOWN[3] + 6) continue;
    if (z > -168 && z < -92 && x > -350 && x < 350) continue;      // zigzag road band
    if (Math.hypot(x + 171, z - 72) < 22 || Math.hypot(x + 152, z - 48) < 22) continue;
    trees.push([x, height(x, z) - 0.3, z, 1.3 + rT() * 1.4]);
  }
  forest(kit, scene, trees);
  // river ripples (motion on flat water)
  const ripples = [];
  for (let n = 0; n < 70; n++) { const m = kit.box(scene, [0.5, 0.08, 2.6], 0xe6f3fa, [0, 0.85, 0]); m.castShadow = false; ripples.push({ m, o: rT() * 900, dx: (rT() - 0.5) * 12, ph: rT() * 6 }); }

  // ---------------- the town of Millau ----------------
  const town = new THREE.Group(); scene.add(town);
  const rH = rng(21), roofGeo = new THREE.ConeGeometry(1, 1, 4); roofGeo.rotateY(Math.PI / 4);
  const wallCols = [0xf1e4c8, 0xe9d3ad, 0xf4ead8, 0xdcc39b, 0xeadcc0];
  for (let x = TOWN[0] + 2; x < TOWN[2]; x += 8) for (let z = TOWN[1] + 2; z < TOWN[3]; z += 8) {
    const cx = x + (rH() - 0.5) * 2, cz = z + (rH() - 0.5) * 2;
    if (Math.abs(cx - STREET_X) < 5.5 || Math.abs(cx - riverX(cz)) < 15 || rH() < 0.22) continue;
    const w = 4 + rH() * 2.2, d = 4 + rH() * 2.2, h = 2.5 + rH() * 3.5;
    kit.box(town, [w, h, d], wallCols[Math.floor(rH() * 5)], [cx, 2.5, cz]);
    const roof = new THREE.Mesh(roofGeo, kit.mat(rH() > 0.3 ? 0xc8643c : 0xb5552f)); roof.scale.set(w * 0.75, 1.6, d * 0.75); roof.position.set(cx, 2.5 + h + 0.8, cz); roof.castShadow = true; town.add(roof);
  }
  kit.box(town, [5, 0.1, 210], 0x6b7076, [STREET_X, 2.5, -285]);                       // main street (old A75)
  for (let z = TOWN[1]; z < TOWN[3]; z += 3) kit.box(town, [0.12, 0.12, 1.4], 0xf4f4f0, [STREET_X, 2.6, z]);
  for (let z = TOWN[1] + 4; z < TOWN[3]; z += 11) for (const s of [-1, 1]) { kit.rod(town, [STREET_X + s * 2.9, 2.5, z], [STREET_X + s * 2.9, 4.6, z], 0.06, 0x3a3f47); kit.tree(town, [STREET_X + s * 3.6, 2.5, z + 5], 0.55); }
  // a church tower as a landmark
  kit.box(town, [3, 12, 3], 0xe2cfa8, [-150, 2.5, -250]); const spire = new THREE.Mesh(roofGeo, kit.mat(0x8e959c)); spire.scale.set(2.2, 5, 2.2); spire.position.set(-150, 17, -250); town.add(spire);
  // old bridge over the Tarn in town
  kit.box(town, [26, 1, 4], 0xd9cdb4, [riverX(-300), 2.2, -300]);
  // jammed cars on the main street (two lanes)
  const streetCars = [], cRng = rng(5);
  for (let n = 0; n < 110; n++) { const lane = n % 2 ? 1 : -1; const c = miniCar(kit, town, P.cars[Math.floor(cRng() * 7)]); streetCars.push({ c, lane, z0: TOWN[1] + 4 + Math.floor(n / 2) * 3.4 + cRng() * 0.6, ph: cRng() * 6 }); }
  const honks = ['HONK!', 'BEEP!', 'HONK!'].map(s => { const b = kit.bubble(scene, s, [0, 0, 0], 1.3); b.visible = false; b.material.depthTest = false; return b; });

  // ---------------- naive zigzag road ----------------
  const ZZ = [[-340, -160], [-300, -100], [-275, -160], [-250, -100], [-225, -160], [-200, -100], [-165, -130], [-92, -130], [-60, -160], [-10, -100], [40, -160], [100, -100], [160, -160], [220, -100], [290, -160], [345, -130]];
  const roadPts = [];
  for (let i = 0; i < ZZ.length - 1; i++) { const [ax, az] = ZZ[i], [bx, bz] = ZZ[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3); for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); roadPts.push(V3(x, Math.max(height(x, z), 3.0) + 0.3, z)); } }
  roadPts.push(V3(ZZ.at(-1)[0], height(...ZZ.at(-1)) + 0.3, ZZ.at(-1)[1]));
  const cum = [0]; for (let i = 1; i < roadPts.length; i++) cum.push(cum[i - 1] + roadPts[i].distanceTo(roadPts[i - 1]));
  const roadLen = cum.at(-1);
  const roadAt = s => { s = clamp(s, 0, roadLen - 0.01); let i = 1; while (cum[i] < s) i++; const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return { p: roadPts[i - 1].clone().lerp(roadPts[i], k), d: roadPts[i].clone().sub(roadPts[i - 1]).normalize() }; };
  const road = new THREE.Group(); scene.add(road);
  const roadSegs = [];
  for (let i = 0; i < roadPts.length - 1; i++) { const m = segBox(road, kit, roadPts[i], roadPts[i + 1], 2.2, 0.6, 0x6b7076, { extra: 0.6 }); m.userData.s = cum[i] / roadLen; m.castShadow = false; roadSegs.push(m); }
  kit.box(road, [6, 1.2, 3], 0xd9cdb4, [XJ, 2.6, -130]);  // small river bridge
  const zzCars = [];
  for (let n = 0; n < 120; n++) { const c = miniCar(kit, road, P.cars[n % 7]); zzCars.push({ c, s0: (n / 120) * roadLen + (n % 3) * 0.7 }); }
  const lbl20 = kit.label(scene, '20 KM JAM', [0, 0, 0], 4.2, { depthTest: false }); lbl20.visible = false;
  const honk2 = kit.bubble(scene, 'Are we there yet?', [0, 0, 0], 2.2); honk2.visible = false; honk2.material.depthTest = false;

  // ---------------- the jump line + dimensions (S4) ----------------
  const dashes = [];
  for (let k = 0; k < 48; k++) { const x0 = -XA + (2 * XA) * (k + 0.15) / 48, x1 = -XA + (2 * XA) * (k + 0.7) / 48; const m = kit.rod(scene, deckP(x0, 1).toArray(), deckP(x1, 1).toArray(), 2.4, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.7 }); m.userData.k = Math.abs((k + 0.5) / 48 - 0.5) * 2; dashes.push(m); }
  const dimV = kit.rod(scene, [XJ, 0.8, deckZ(XJ) + 6], [XJ, deckY(XJ), deckZ(XJ) + 6], 2.0, 0xffffff); dimV.visible = false;
  const lbl2460 = kit.label(scene, '2,460 m', [0, 0, 0], 48, { depthTest: false }); lbl2460.visible = false;
  const lbl270 = kit.label(scene, '270 m', [0, 0, 0], 50, { depthTest: false }); lbl270.visible = false;

  // ---------------- piers ----------------
  const pierMat = kit.mat(0xe4e1da, { roughness: 0.8, unique: true, emissive: 0xff5533, emissiveIntensity: 0 });
  const piers = PX.map((x, i) => {
    const H = PH[i], gy = groundAt(i), Ssplit = Math.min(22.5, 0.78 * H), Hl = H - Ssplit;
    const wx0 = 4.2 + 0.045 * H, wz0 = 2.6 + 0.035 * H;
    const g = new THREE.Group(); g.position.set(x, gy, deckZ(x)); g.rotation.y = -Math.atan(x / 5000); scene.add(g);
    const lower = new THREE.Mesh(frustum(wx0, wz0, 4, 2.6, Hl + 0.05), pierMat); lower.castShadow = lower.receiveShadow = true; g.add(lower);
    kit.box(g, [wx0 + 1.5, 1.2, wz0 + 1.5], 0xcfc8ba, [0, -0.6, 0]);   // footing
    const legs = [-1, 1].map(s => {
      const piv = new THREE.Group(); piv.position.set(0, Hl, 0); g.add(piv);
      const m = new THREE.Mesh(frustum(1, 2.6, 1, 2.2, Ssplit), pierMat); m.castShadow = m.receiveShadow = true; piv.add(m);
      return { piv, m, s };
    });
    // cracks at the foot (S7)
    const cracks = [];
    for (let k = 0; k < 5; k++) { const y0 = 1 + k * 1.6; const c = kit.rod(g, [-wx0 / 2 - 0.05, y0, wz0 / 2 + 0.06], [-wx0 / 2 + 0.6 + (k % 2) * 0.5, y0 + 1.5, wz0 / 2 + 0.06], 0.12, 0xd02a1a, { emissive: 0xd02a1a, emissiveIntensity: 0.6 }); cracks.push(c); }
    for (let k = 0; k < 5; k++) { const y0 = 1 + k * 1.6; const c = kit.rod(g, [wx0 / 2 + 0.05, y0 + 0.4, wz0 / 2 + 0.06], [wx0 / 2 - 0.5 - (k % 2) * 0.4, y0 + 1.7, wz0 / 2 + 0.06], 0.12, 0xd02a1a, { emissive: 0xd02a1a, emissiveIntensity: 0.6 }); cracks.push(c); }
    // launcher on top (yellow block + piston)
    const launcher = new THREE.Group(); launcher.position.set(0, H - 0.5, 0); g.add(launcher);
    kit.box(launcher, [2.2, 0.5, 1.6], 0xf2b632, [0, 0, 0]);
    const piston = kit.box(launcher, [1.6, 0.18, 0.3], 0xe8ecef, [0.6, 0.18, 0], { metalness: 0.6, roughness: 0.3 });
    return { x, i, H, gy, Ssplit, Hl, g, lower, legs, cracks, launcher, piston };
  });
  const people = kit.crowd(scene, 14, [-180, 12, -160, 22], 0, 3).map(p => { p.scale.setScalar(0.55); p.position.y = height(p.position.x, p.position.z); return p; });
  const dimP = kit.rod(scene, [-171 - 7, groundAt(1), deckZ(-171)], [-171 - 7, deckY(-171) - DD, deckZ(-171)], 0.35, 0xffffff); dimP.visible = false;
  const lbl245 = kit.label(scene, '245 m', [0, 0, 0], 7, { depthTest: false }); lbl245.visible = false;
  const crack = kit.bubble(scene, 'CRACK!', [0, 0, 0], 20); crack.visible = false; crack.material.depthTest = false;
  const lbl90 = kit.label(scene, '90 m', [0, 0, 0], 3.4, { depthTest: false }); lbl90.visible = false;
  const dim90 = kit.rod(scene, [-171 - 4.2, piers[1].gy + piers[1].Hl, deckZ(-171) + 2.5], [-171 - 4.2, piers[1].gy + piers[1].H, deckZ(-171) + 2.5], 0.16, 0xffffff); dim90.visible = false;
  const lblFlex = kit.label(scene, 'FLEX!', [0, 0, 0], 3.4, { depthTest: false, color: '#9dff8a' }); lblFlex.visible = false;

  // temporary towers (red lattice)
  const towers = TX.map(x => {
    const top = deckY(x) - DD, gy = height(x, deckZ(x)) - 0.5, g = new THREE.Group(); g.position.set(x, gy, deckZ(x)); scene.add(g);
    const h = top - gy, w = 2.4, red = 0xd8402f;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.rod(g, [sx * w, 0, sz * w], [sx * w * 0.6, h, sz * w * 0.6], 0.22, red, { shadow: true });
    for (let y = 0; y < h - 3; y += 6) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      const f0 = 1 - 0.4 * y / h, f1 = 1 - 0.4 * (y + 6) / h;
      kit.rod(g, [a[0] * w * f0, y, a[1] * w * f0], [b[0] * w * f1, Math.min(y + 6, h), b[1] * w * f1], 0.1, red);
    }
    const launcher = new THREE.Group(); launcher.position.set(0, h - 0.5, 0); g.add(launcher);
    kit.box(launcher, [2.0, 0.5, 1.6], 0xf2b632, [0, 0, 0]);
    const piston = kit.box(launcher, [1.5, 0.18, 0.3], 0xe8ecef, [0.6, 0.18, 0], { metalness: 0.6, roughness: 0.3 });
    return { x, g, h, launcher, piston };
  });

  // ---------------- deck: two halves, launched from each rim ----------------
  const roadTex = roadTexture();
  const topMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 });
  const deckMat = kit.mat(0xeeeeea, { roughness: 0.6, unique: true, emissive: 0xff4a1a, emissiveIntensity: 0 });
  const SEG = 8.55;
  const mkSeg = (parent) => {
    const g = new THREE.Group(); parent.add(g);
    const body = new THREE.Mesh(new THREE.BoxGeometry(SEG + 0.04, DD, DW - 2), deckMat); body.position.y = -DD / 2 - 0.05; body.castShadow = body.receiveShadow = true; g.add(body);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(SEG + 0.04, 0.25, 1.2), deckMat); w.position.set(0, -0.2, s * (DW / 2 - 0.6)); w.castShadow = true; g.add(w); }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(SEG + 0.04, DW), topMat); top.rotation.x = -Math.PI / 2; top.position.y = 0.01; top.receiveShadow = true; g.add(top);
    for (const s of [-1, 1]) kit.box(g, [SEG + 0.04, 0.28, 0.12], 0xb9bec4, [0, 0, s * (DW / 2 - 0.06)]);   // edge barrier
    return g;
  };
  const halves = [{ dir: 1, from: -XA, to: XJ }, { dir: -1, from: XA, to: XJ }].map(h => {
    const len = Math.abs(h.to - h.from), n = Math.round(len / SEG), segs = [];
    for (let k = 0; k < n; k++) segs.push({ g: mkSeg(scene), d: len - (k + 0.5) * (len / n) });   // d = final distance behind the nose
    const nose = new THREE.Group(); scene.add(nose);
    kit.box(nose, [6, 0.5, 2.6], 0xd8402f, [-3, -0.9, 0]);  // launching nose (avant-bec)
    for (const s of [-1, 1]) segBox(nose, kit, V3(-6, -0.6, s * 1.1), V3(0, -1.6, s * 0.6), 0.35, 0.8, 0xd8402f);
    return { ...h, len, segs, nose };
  });
  const placeOn = (g, x, yaw = 0) => { const p = deckP(x); g.position.copy(p); g.rotation.set(0, -Math.atan(x / 5000) + yaw, Math.atan(0.03)); };
  // ground deck section + toy crane for S10
  const gDeck = new THREE.Group(); scene.add(gDeck);
  for (let k = 0; k < 6; k++) { const s = mkSeg(gDeck); s.position.set(-30 + k * SEG, 0, 0); }
  const GDX = -152, GDZ = 48, GDY = Math.max(height(GDX, GDZ), 1.2) + 1.1; gDeck.position.set(GDX, GDY, GDZ); gDeck.rotation.y = Math.PI / 2 + 0.05;
  const craneG = new THREE.Group(); craneG.position.set(-166, height(-166, 40), 40); craneG.scale.setScalar(0.32); scene.add(craneG);
  const crane = kit.crane(craneG, [0, 0], 55, 45);
  const lbl36 = kit.label(scene, '36,000 t', [0, 0, 0], 6, { depthTest: false }); lbl36.visible = false;
  const nope = kit.bubble(scene, 'Nope.', [0, 0, 0], 3); nope.visible = false; nope.material.depthTest = false;
  const lbl600 = kit.label(scene, '600 mm', [0, 0, 0], 4.2, { depthTest: false }); lbl600.visible = false;
  const arrows = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 4), kit.mat(0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.5 })); m.rotation.z = -Math.PI / 2; m.visible = false; scene.add(m); return m; });
  const sat = satellite(kit, scene); sat.visible = false;
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), kit.mat(0x6fe0ff, { emissive: 0x6fe0ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.9, unique: true })); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); return m; });
  const lblGPS = kit.label(scene, 'GPS', [0, 0, 0], 3, { depthTest: false, color: '#6fe0ff' }); lblGPS.visible = false;
  const lblTowers = kit.label(scene, 'TEMPORARY TOWER', [0, 0, 0], 2.6, { depthTest: false }); lblTowers.visible = false;
  const lbl2004 = kit.label(scene, 'MAY 2004', [0, 0, 0], 6, { depthTest: false }); lbl2004.visible = false;
  const clunk = kit.bubble(scene, 'CLUNK!', [0, 0, 0], 4.5); clunk.visible = false; clunk.material.depthTest = false;

  // ---------------- traffic on the deck, truck, wind ----------------
  const deckCars = [];
  for (let n = 0; n < 34; n++) { const lane = [-2.9, -1.5, 1.5, 2.9][n % 4]; const c = miniCar(kit, scene, P.cars[(n * 3) % 7]); deckCars.push({ c, lane, x0: -300 + (n / 34) * 600 + (n % 5) * 3, v: lane > 0 ? 9 : -9 }); }
  const trk = truck(kit, scene);
  const lblCurve = kit.label(scene, 'GENTLE CURVE', [0, 0, 0], 2.4, { depthTest: false }); lblCurve.visible = false;
  const lblSlope = kit.label(scene, 'SLIGHT SLOPE', [0, 0, 0], 2.4, { depthTest: false }); lblSlope.visible = false;
  const guide = []; for (let k = 0; k < 30; k++) { const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.09, 0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.8 }); m.visible = false; guide.push(m); }
  const screenMat = kit.mat(0x8fcbe8, { transparent: true, opacity: 0.6, roughness: 0.15, metalness: 0.1, unique: true });
  const screens = [];
  for (let k = 0; k < 72; k++) {
    const x = -XA + (k + 0.5) * (2 * XA / 72);
    for (const s of [-1, 1]) { const g = new THREE.Group(); const p = deckP(x, 0, s * (DW / 2 - 0.1)); g.position.copy(p); g.rotation.set(0, -Math.atan(x / 5000), Math.atan(0.03)); scene.add(g);
      const m = new THREE.Mesh(new THREE.BoxGeometry(2 * XA / 72 + 0.05, 0.85, 0.08), screenMat); m.position.y = 0.42; g.add(m);
      kit.rod(g, [-(XA / 72), 0, 0], [-(XA / 72), 0.9, 0], 0.05, 0x7a8288);
      screens.push({ g, x, s }); }
  }
  const gusts = [];
  const rG = rng(33);
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [0.06, 0.06, 3 + rG() * 3], 0xffffff, [0, 0, 0], { center: true, transparent: true, opacity: 0.7, emissive: 0xffffff, emissiveIntensity: 0.5 }); m.castShadow = false; gusts.push({ m, dx: (rG() - 0.5) * 30, dy: rG() * 4 - 0.5, ph: rG(), sp: 18 + rG() * 10 }); }
  const lblHalf = kit.label(scene, 'HALF THE WIND', [0, 0, 0], 2.2, { depthTest: false, color: '#9dff8a' }); lblHalf.visible = false;
  const lbl3m = kit.label(scene, '3 m SCREENS', [0, 0, 0], 2.0, { depthTest: false }); lbl3m.visible = false;
  const whoa = kit.bubble(scene, 'WHOA!', [0, 0, 0], 1.6); whoa.visible = false; whoa.material.depthTest = false;

  // ---------------- masts + cables ----------------
  const mastMat = kit.mat(0xf2f2ee, { roughness: 0.6 });
  const masts = PX.map((x, i) => {
    const g = new THREE.Group(); placeOn(g, x); g.position.y = deckY(x); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    for (const s of [-1, 1]) segBox(inner, kit, V3(s * 1.4, 0, 0), V3(0, 9.5, 0), 0.9, 1.1, 0xf2f2ee, { material: mastMat });
    const m = new THREE.Mesh(frustum(0.9, 1.1, 0.5, 0.7, MAST - 9.5), mastMat); m.position.y = 9.5; m.castShadow = true; inner.add(m);
    const cables = [];
    for (let k = 0; k < 11; k++) for (const s of [-1, 1]) {
      const ya = 12.5 + k * 0.95, xd = s * (5 + k * 3.4);
      cables.push({ m: kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0xd8d8d2), a: V3(0, ya, 0), b: V3(xd, 0.2, 0), k });
    }
    return { x, g, inner, cables };
  });
  const eT = eiffel(kit, scene); eT.position.set(-171, groundAt(1), 72); eT.visible = false;
  const tipLine = kit.rod(scene, [-171, groundAt(1) + 81, deckZ(-171) - 4], [-171, groundAt(1) + 81, 78], 0.4, 0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.7 }); tipLine.visible = false;
  const lbl343 = kit.label(scene, '343 m', [0, 0, 0], 16, { depthTest: false }); lbl343.visible = false;
  const lblEif = kit.label(scene, 'EIFFEL TOWER', [0, 0, 0], 11, { depthTest: false }); lblEif.visible = false;
  const lbl11 = kit.label(scene, '11 PAIRS', [0, 0, 0], 12, { depthTest: false }); lbl11.visible = false;
  const title1 = kit.label(scene, 'MILLAU VIADUCT', [0, 0, 0], 22, { depthTest: false }); title1.visible = false;
  const sub = kit.label(scene, 'Tarn valley, France · 2004', [0, 0, 0], 9, { depthTest: false }); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const oof = kit.bubble(scene, 'OOF!', [0, 0, 0], 2.4); oof.visible = false; oof.material.depthTest = false;
  const wee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 1.4); wee.visible = false; wee.material.depthTest = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.3); next.visible = false; next.material.depthTest = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = (re, after = 0, fb) => { const w = W.find(w => w.s >= after && re.test(w.w)); return w && w.s < after + 9 ? w.s : fb; };
  const t20 = at(/^20/, T0(3), T0(3) + 1.6), t2460 = at(/^2/, T0(4) + 1, T0(4) + 2.6), t270 = at(/^270/, T0(4), T0(4) + 5.2);
  const t245 = at(/^245/, T0(5), T0(5) + 3.2), t90 = at(/^90/, T0(9), T0(9) + 1.6), tFlex = at(/^flex/i, T0(9), T0(9) + 4.6);
  const t36 = at(/^36/, T0(10), T0(10) + 1.9), t600 = at(/^600/, T0(11), T0(11) + 4.3), tGPS = at(/^GPS/, T0(12), T0(12) + 4.6);
  const tTow = at(/^towers/i, T0(12), T0(12) + 3.4), t2004 = at(/^2004/, T0(14), T0(14) + 0.7), tMeet = at(/^meet/i, T0(14), T0(14) + 2.2);
  const tCurve = at(/^curve/i, T0(15), T0(15) + 3.7), tSlope = at(/^slope/i, T0(15), T0(15) + 4.2), tScreens = at(/^(wind|screen)/i, T0(16) + 3, T0(16) + 3.5), tHalf = at(/^half/i, T0(16), T0(16) + 4.4);
  const tBounce = at(/^bounced/i, T0(17), T0(17) + 2.5), t11 = at(/^11|^eleven/i, T0(18), T0(18) + 2.9), tTip = at(/^tallest/i, T0(18), T0(18) + 4.6), tEif = at(/^Eiffel/i, T0(18), T0(18) + 5.4);
  const tCrack = T0(7) + 2.6;

  // launch: both noses reach XJ at tMeet, moving in hydraulic pulses
  const tL0 = T0(11) + 0.3;
  const launchU = t => { const r = clamp((t - tL0) / (tMeet - tL0)), n = 16, f = r * n, i = Math.floor(f), fr = f - i; return Math.min(1, (i + 0.35 * fr + 0.65 * fr * fr * (3 - 2 * fr)) / n); };
  const deckMode = t => (t < T0(7) ? 'none' : t < T0(10) ? 'full' : t < T0(11) ? 'none' : t < tMeet ? 'launch' : 'full');
  const noseX = (h, t) => { const u = deckMode(t) === 'launch' ? launchU(t) : 1; return h.from + h.dir * h.len * u; };
  // thermal stretch + flex (S7-S9)
  const heat = t => (t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 0.5, 2.4) : t >= T0(8) && t < T0(8) + 0.6 ? 1 - prog(t, T0(8), 0.5) : 0);
  const sway = t => (t >= T0(9) + 1.2 && t < T0(10) ? Math.sin((t - T0(9) - 1.2) * 3.2) * prog(t, T0(9) + 1.2, 0.8) : 0);
  const splitK = t => prog(t, T0(9) + 0.3, 1.1);
  // truck + gus paths
  const truckX = t => -60 + (t - T0(16)) * 11;
  const tHit = tBounce - 0.15;
  const gusX = -20;
  const gusP = t => {
    const zS = deckZ(gusX) - DW / 2 - 0.4;
    if (t < tHit) { const k = prog(t, T0(17), tHit - T0(17), ease.linear); return V3(gusX - 6 + 6 * k, deckY(gusX) + 3.5 - 2.6 * k + Math.sin(t * 5) * 0.3, lerp(zS - 32, zS - 0.5, k)); }
    const d = t - tHit; return V3(gusX + d * 0.6, deckY(gusX) + 0.9 + 3.2 * d - 6 * d * d, zS - 0.5 - 5 * d);
  };
  const g20 = groundAt(3);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.2, 1.4));
    // shadows follow the camera's view
    dir.apply(t); const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const foc = camera.position.clone().addScaledVector(f, 70), gk = prog(t, T0(19) - 0.2, 1.4);
    sun.target.position.copy(foc); sun.position.copy(foc).add(V3(120 + 120 * gk, 200 - 140 * gk, 140)); sun.target.updateMatrixWorld();

    // ambient: river ripples
    ripples.forEach(r => { const z = -420 + ((r.o + t * 4) % 900); r.m.position.set(riverX(z) + r.dx * 0.5 + Math.sin(t * 1.4 + r.ph) * 0.5, 0.85, z); r.m.scale.x = 0.6 + 0.8 * Math.abs(Math.sin(t + r.ph)); });

    // S0 town jam
    const townOn = t < T0(4);
    town.visible = townOn;
    streetCars.forEach(s => { const crawl = Math.max(0, Math.sin(t * 1.6 + s.ph)) * 0.25 + t * 0.35; const z = s.lane > 0 ? s.z0 + crawl : s.z0 - crawl; s.c.position.set(STREET_X + s.lane * 1.1, 2.55, z); s.c.rotation.y = s.lane > 0 ? -Math.PI / 2 : Math.PI / 2; });
    honks.forEach((b, n) => { show(b, t, 0.5 + n * 1.3, 0.5 + n * 1.3 + 1.6); const z = -330 + t * 22 + 9 + n * 4; b.position.set(STREET_X + (n % 2 ? 1.5 : -1.5), 4.6, z); });

    // S1-S3 zigzag road
    const roadOn = t >= T0(1) && t < T0(4) + 1.6;
    road.visible = roadOn;
    const rk = prog(t, T0(1) + 0.2, D_(1) - 0.6, ease.inOut), fade = prog(t, T0(4) + 0.2, 1.2);
    roadSegs.forEach(m => { m.visible = m.userData.s <= rk; m.position.y = m.userData.y0 ?? (m.userData.y0 = m.position.y); m.position.y = m.userData.y0 - fade * 3; });
    zzCars.forEach((c, n) => {
      const jam = t >= T0(2) ? 1 : 0, s = (c.s0 + (jam ? 1.5 + Math.sin(t * 2 + n) * 0.3 : 18) * (t - T0(1))) % roadLen;
      const { p, d } = roadAt(s); c.c.visible = roadOn && c.s0 / roadLen < rk - 0.02 && fade < 0.5;
      c.c.position.copy(p).add(V3(-d.z * 0.5, 0.3, d.x * 0.5)); c.c.rotation.y = Math.atan2(-d.z, d.x);
    });
    const hp = roadAt(roadLen * 0.18).p;
    show(lbl20, t, t20, T0(4)); lbl20.position.set(-262, hp.y + 13, -128);
    show(honk2, t, T0(3) + 2.2, T0(4)); honk2.position.set(-290, hp.y + 8, -150);

    // S4 jump line
    const jOn = t >= T0(4) && t < T0(5);
    const jk = prog(t, T0(4) + 0.4, 1.6, ease.out);
    dashes.forEach(m => { m.visible = jOn && 1 - m.userData.k <= jk + 0.001; });
    kit.growRod(dimV, jOn && t > t270 - 0.4 ? prog(t, t270 - 0.4, 0.8) : 0);
    show(lbl2460, t, t2460, T0(5)); lbl2460.position.set(-20, 118, 0);
    show(lbl270, t, t270, T0(5)); lbl270.position.set(XJ - 45, 34, deckZ(XJ) + 6);

    // piers: P2 grows at S5, the rest at S7, split from S9
    const sk = splitK(t), sw = sway(t), hk = heat(t);
    piers.forEach((p, i) => {
      const grow = i === 1 ? prog(t, T0(5) + 0.1, 2.2, ease.out) : prog(t, T0(7) - 0.05 + Math.abs(i - 1) * 0.08, 0.5, ease.out);
      p.g.visible = grow > 0.01;
      p.g.scale.y = Math.max(0.01, grow);
      const lean = Math.atan(p.x * 0.019 * hk / p.H);                       // stiff piers dragged by the hot deck
      p.g.rotation.z = -lean;
      p.legs.forEach(L => {
        const w = lerp(2.0, 1.25, sk), off = lerp(1.0, 1.42, sk);
        L.m.scale.set(w, 1, 1); L.piv.position.x = L.s * off; L.piv.rotation.z = -sw * 0.045;
      });
      p.cracks.forEach((c, k) => kit.growRod(c, t >= tCrack - 0.4 + k * 0.05 && t < T0(8) + 0.2 ? prog(t, tCrack - 0.4 + k * 0.05, 0.3) : 0));
      const launching = deckMode(t) === 'launch';
      p.launcher.visible = t >= T0(10);
      p.piston.position.x = 0.6 + (launching ? 0.5 * Math.abs(Math.sin(t * Math.PI * 16 / (tMeet - tL0))) : 0);
    });
    pierMat.emissiveIntensity = 0;
    people.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(7); p.position.x += 0; p.rotation.y = t * (n % 2 ? 1 : -1); });
    kit.growRod(dimP, t >= T0(5) + 0.5 && t < T0(7) ? prog(t, T0(5) + 0.5, 2.0, ease.out) : 0);
    show(lbl245, t, t245, T0(7)); lbl245.position.set(-171 - 13, 45, deckZ(-171) + 4);
    show(crack, t, tCrack, T0(8)); crack.position.set(-171 + 8, groundAt(1) + 22, deckZ(-171) + 6);
    const P2 = piers[1], splitY = P2.gy + P2.Hl;
    kit.growRod(dim90, t >= T0(9) + 0.4 && t < T0(10) ? prog(t, T0(9) + 0.4, 0.8) : 0);
    show(lbl90, t, t90, T0(10)); lbl90.position.set(-171 - 7.5, splitY + 12, deckZ(-171) + 3);
    show(lblFlex, t, tFlex, T0(10)); lblFlex.position.set(-171 + 7.5, splitY + 6, deckZ(-171) + 3);

    // towers
    towers.forEach((tw, n) => { const k = prog(t, T0(11) - 0.2 + n * 0.06, 0.7, ease.out); tw.g.visible = t >= T0(11) - 0.2 && t < T0(15) && k > 0.01; tw.g.scale.y = Math.max(0.01, k);
      tw.piston.position.x = 0.6 + (deckMode(t) === 'launch' ? 0.5 * Math.abs(Math.sin(t * Math.PI * 16 / (tMeet - tL0))) : 0); });

    // deck halves
    const mode = deckMode(t);
    const stretch = 1 + 0.019 * hk, dx = sw * 1.0;
    deckMat.emissiveIntensity = 0.55 * hk;
    halves.forEach(h => {
      const nx = noseX(h, t);
      h.segs.forEach(s => { const x = (nx - h.dir * s.d) * stretch + dx; s.g.visible = mode !== 'none'; if (s.g.visible) placeOn(s.g, x); });
      h.nose.visible = mode === 'launch'; if (h.nose.visible) placeOn(h.nose, nx, h.dir > 0 ? 0 : Math.PI);
    });
    // S10 deck on the ground + crane
    const gOn = t >= T0(10) && t < T0(11);
    gDeck.visible = gOn; craneG.visible = gOn;
    const lift = gOn ? Math.max(0, Math.sin(clamp((t - T0(10) - 0.6) / 1.4) * Math.PI)) * 0.5 : 0;
    gDeck.position.y = GDY + lift; gDeck.rotation.z = lift * 0.02;
    crane.top.rotation.y = 0;
    crane.aim((GDX - (-166)) / 0.32, (GDY + 1 + lift - craneG.position.y) / 0.32, (GDZ + 4 - 40) / 0.32);
    crane.top.rotation.z = gOn ? Math.sin(t * 18) * 0.01 * (lift > 0.05 ? 1 : 0) : 0;
    show(lbl36, t, t36, T0(11)); lbl36.position.set(GDX, GDY + 9, GDZ + 4);
    show(nope, t, T0(10) + 1.9, T0(11)); nope.position.set(-166 + 2, craneG.position.y + 19, 40);
    // S11 600 mm + arrows on the north nose
    const nN = noseX(halves[0], t);
    show(lbl600, t, t600, T0(12)); lbl600.position.set(nN - 4, deckY(nN) + 6, deckZ(nN));
    arrows.forEach((a, n) => { a.visible = t >= T0(11) && t < T0(12); const k = ((t * 1.4 + n / 3) % 1); a.position.copy(deckP(nN - 12 + k * 10, 2.2)); a.scale.setScalar(0.5 + 0.5 * Math.sin(k * Math.PI)); });
    // S12 GPS
    const sOn = t >= T0(12) && t < T0(13);
    sat.visible = sOn; sat.position.set(-214 + (t - T0(12)) * 1.5, 86, -10); sat.rotation.y = t * 0.4;
    rings.forEach((r, n) => { const k = ((t - T0(12)) * 0.8 + n / 3) % 1; r.visible = sOn && t > tGPS - 0.6; const tp = deckP(nN, 0.5); r.position.copy(sat.position.clone().lerp(tp, k)); r.scale.setScalar(1 + k * 5); r.material.opacity = 0.9 * (1 - k); });
    show(lblGPS, t, tGPS, T0(13)); lblGPS.position.set(sat.position.x, sat.position.y - 5, sat.position.z);
    show(lblTowers, t, tTow, T0(13)); lblTowers.position.set(TX[1] + 3, deckY(TX[1]) - 14, deckZ(TX[1]) + 4);
    // S14 meet
    show(lbl2004, t, t2004, tMeet); lbl2004.position.set(XJ, deckY(XJ) + 10, deckZ(XJ));
    show(clunk, t, tMeet, T0(15)); clunk.position.set(XJ + 2, deckY(XJ) + 3, deckZ(XJ) + 2);

    // traffic from S15
    const trafficOn = t >= T0(15);
    deckCars.forEach(c => { c.c.visible = trafficOn; if (!trafficOn) return; const x = -XA + 3 + (((c.x0 + XA + c.v * (t - T0(15))) % (2 * XA - 6)) + (2 * XA - 6)) % (2 * XA - 6); const p = deckP(x, 0.18, c.lane); c.c.position.copy(p); c.c.rotation.set(0, -Math.atan(x / 5000) + (c.v > 0 ? 0 : Math.PI), (c.v > 0 ? 1 : -1) * Math.atan(0.03)); if (Math.abs(x - truckX(t)) < 6 && Math.abs(c.lane - 2.9) < 0.1 && t > T0(16) && t < T0(17)) c.c.visible = false; });
    // curve guide (S15)
    const gOn15 = t >= T0(15) && t < T0(16);
    guide.forEach((m, k) => { const x0 = -40 + k * 12, x1 = x0 + 7; m.visible = gOn15 && t > tCurve - 0.5 + k * 0.03; if (m.visible) setRod(m, deckP(x0, 0.1, -0.2), deckP(x1, 0.1, -0.2)); });
    show(lblCurve, t, tCurve, T0(16)); const cp = deckP(80, 0, 0); lblCurve.position.set(cp.x, cp.y + 6, cp.z);
    show(lblSlope, t, tSlope, T0(16)); const sp = deckP(140, 0, 0); lblSlope.position.set(sp.x, sp.y + 10, sp.z);
    // truck + wind (S16)
    const trOn = t >= T0(16) && t < T0(17);
    trk.visible = trOn;
    if (trOn) {
      const x = truckX(t); placeOn(trk, x); trk.position.copy(deckP(x, 0.2, 2.9));
      const calm = 1 - 0.75 * prog(t, tScreens + 0.3, 0.8);
      trk.userData.body.rotation.x = (Math.sin(t * 7) * 0.09 + Math.sin(t * 11.3) * 0.05 + 0.05) * calm;
    }
    const sk16 = t >= T0(16) ? prog(t, tScreens - 0.1, 0.9, ease.out) : 0;
    screens.forEach(s => { const d = Math.abs(s.x - (t < T0(17) ? truckX(Math.min(t, T0(17))) : -20)); const k = t >= T0(17) ? 1 : clamp(sk16 * 3 - d / 120); s.g.visible = k > 0.01; s.g.scale.y = Math.max(0.01, ease.back(clamp(k))); });
    const gustOn = t >= T0(16) && t < T0(18);
    const gx = t < T0(17) ? truckX(t) : gusX;
    gusts.forEach(g => { g.m.visible = gustOn; if (!gustOn) return; const k = ((t * g.sp / 40 + g.ph) % 1); const behind = t >= T0(17) ? 0 : 0; const zS = deckZ(gx) - 26 + k * 48; const blocked = sk16 > 0.6 && t < T0(17) && zS > deckZ(gx) - DW / 2; g.m.visible = !blocked || g.dy > 1.5; g.m.position.set(gx + g.dx, deckY(gx) + 0.6 + g.dy, zS); });
    show(whoa, t, T0(16) + 1.0, tScreens); { const p = deckP(truckX(t), 0, 2.9); whoa.position.set(p.x + 1, p.y + 2.6, p.z); }
    show(lbl3m, t, tScreens, T0(17)); { const p = deckP(truckX(t) + 6, 0, -DW / 2); lbl3m.position.set(p.x, p.y + 2.4, p.z); }
    show(lblHalf, t, tHalf, T0(17)); { const p = deckP(truckX(t), 0, 2.9); lblHalf.position.set(p.x, p.y + 3.6, p.z); }

    // Gus (S17 surf + crash, S20 on a mast)
    const g17 = t >= T0(17) && t < T0(18), g20on = t >= T0(20);
    gus.visible = g17 || g20on;
    if (g17) {
      const p = gusP(t); gus.position.copy(p);
      if (t < tHit) { gus.rotation.set(Math.sin(t * 3) * 0.2, -Math.PI / 2, -0.15); gus.userData.flap(t, false); gus.children.forEach(() => {}); }
      else { const d = t - tHit; gus.rotation.set(d * 9, -Math.PI / 2, d * 4); gus.userData.flap(t, true); }
    }
    show(wee, t, T0(17) + 0.4, tHit); { const p = gusP(t); wee.position.set(p.x + 0.5, p.y + 1.5, p.z); }
    show(oof, t, tHit, T0(18)); { const p = deckP(gusX, 0, -DW / 2); oof.position.set(p.x + 1.2, p.y + 2.2, p.z - 0.8); }
    const topP = deckP(0, MAST + 0.1);
    if (g20on) { gus.position.copy(topP); gus.rotation.set(0, Math.PI * 0.3 + Math.sin(t * 2) * 0.4, 0); gus.position.y += Math.abs(Math.sin((t - T0(20)) * 5)) * 0.25 * (t > T0(20) + 0.4 ? 1 : 0); gus.userData.flap(t, t < T0(20) + 0.5); }
    show(next, t, T0(20) + 0.5, 1e9); next.position.set(topP.x + 0.3, topP.y + 1.4, topP.z);

    // masts + cables (S18)
    masts.forEach((m, i) => {
      const order = [3, 2, 4, 1, 5, 0, 6].indexOf(i);
      const k = t >= T0(18) ? prog(t, T0(18) + 0.4 + order * 0.3, 0.7, ease.out) : 0;
      m.g.visible = k > 0.01; m.g.scale.y = Math.max(0.01, k);
      m.g.updateMatrixWorld(true);
      m.cables.forEach(c => { const ck = t >= T0(18) ? prog(t, T0(18) + 0.9 + order * 0.3 + c.k * 0.05, 0.5) : 0; c.m.visible = ck > 0.01; if (c.m.visible) { const A = m.g.localToWorld(c.a.clone()), B = m.g.localToWorld(c.b.clone()); setRod(c.m, A, A.clone().lerp(B, ck)); } });
    });
    show(lbl11, t, t11, tTip); { const p = deckP(-85.5, 16); lbl11.position.set(p.x + 14, p.y, p.z + 3); }
    const eK = prog(t, tEif - 0.6, 1.2, ease.out);
    eT.visible = t >= tEif - 0.6 && t < T0(19); eT.scale.set(1, Math.max(0.01, eK), 1);
    const p2top = deckY(-171) + MAST, eTop = groundAt(1) + 81;
    kit.growRod(tipLine, t >= tEif + 0.6 && t < T0(19) ? prog(t, tEif + 0.6, 0.6) : 0);
    show(lbl343, t, tTip, T0(19)); lbl343.position.set(-171, p2top + 8, deckZ(-171) - 4);
    show(lblEif, t, tEif + 0.3, T0(19)); lblEif.position.set(-171, eTop + 8, 76);
    show(title1, t, T0(19) + 0.4, T0(20)); title1.position.set(-150, 118, 10);
    show(sub, t, T0(19) + 0.9, T0(20)); sub.position.set(-150, 103, 10);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.4 }));
  const tp = (x, y = 0, off = 0) => deckP(x, y, off).toArray();
  const hp = roadAt(roadLen * 0.18).p;
  dir.follow(0, (t, u) => { const z = -334 + t * 22; return { pos: [STREET_X + 2.2 - 1.2 * u, 5.6 + 1.5 * u, z], look: [STREET_X - 0.4, 2.8, z + 12] }; })
    .add({ t0: T0(1), from: { pos: [-70, 85, 10], look: [-175, 30, -135] }, to: { pos: [-10, 72, -20], look: [-100, 28, -135] }, drift: 0.6 })
    .add({ t0: T0(2), from: { pos: [hp.x + 12, hp.y + 6, hp.z + 14], look: [hp.x, hp.y, hp.z] }, to: { pos: [hp.x + 44, hp.y + 26, hp.z + 40], look: [hp.x - 6, hp.y + 2, hp.z - 6] }, drift: 0.7, push: 0 })
    .add({ t0: T0(4), from: { pos: [-90, 150, 420], look: [-20, 52, 0] }, to: { pos: [20, 160, 390], look: [-20, 55, 0] }, drift: 0.5, push: 0.15, fov: 66 })
    .add({ t0: T0(5), from: { pos: [-152, 5, 30], look: [-171, 12, deckZ(-171)] }, to: { pos: [-140, 14, 52], look: [-171, 58, deckZ(-171)] }, ease: ease.inOut, drift: 0.8, push: 0.05 })
    .add({ t0: T0(6), from: { pos: [-150, 10, 26], look: [-171, 22, deckZ(-171)] }, to: { pos: [-135, 38, 78], look: [-182, 28, 0] }, drift: 1.1, push: 0 })
    .add({ t0: T0(8), from: { pos: [-146, 64, 34], look: [-171, 46, deckZ(-171)] }, to: { pos: [-157, 62, 24], look: [-171, 50, deckZ(-171)] }, drift: 0.8, push: 0.1 })
    .add({ t0: T0(10), from: { pos: [-128, 7, 88], look: [-156, 8, 46] }, to: { pos: [-124, 12, 96], look: [-158, 12, 44] }, drift: 0.8 })
    .follow(T0(11), (t, u) => { const x = noseX(halves[0], t); const a = lerp(1.0, -0.2, u); return { pos: [x - 6 + Math.sin(a) * 30, deckY(x) + 11 - 3 * u, deckZ(x) + Math.cos(a) * 30], look: [x - 6, deckY(x) - 3, deckZ(x)] }; })
    .add({ t0: T0(12), from: { pos: [-188, 66, 44], look: [-214, 56, -1] }, to: { pos: [-184, 70, 50], look: [-210, 66, -4] }, drift: 0.6, push: 0.08 })
    .follow(T0(13), (t, u) => { const a = noseX(halves[0], t), b = noseX(halves[1], t), mid = (a + b) / 2, d = clamp((b - a) * 1.2, 22, 240); const c = deckP(mid, 3 + d * 0.18, d); return { pos: [c.x + 6 - 8 * u, c.y, c.z], look: deckP(mid, -1).toArray() }; })
    .follow(T0(15), (t, u) => { const x = -90 + u * 120; return { pos: tp(x, 3.2 + 1.5 * u, 9 - 2 * u), look: tp(x + 34, -3, 0) }; })
    .follow(T0(16), (t, u) => { const x = truckX(t), p = deckP(x - 7 + 3 * u, 2.4 + u, 10 - 2 * u); return { pos: p.toArray(), look: tp(x + 1, 0.8, 1.5) }; })
    .follow(T0(17), (t, u) => { const g = gusP(Math.min(t, tHit + 0.02)); return { pos: [g.x - 6 + 2 * u, g.y + 2.2 - 0.6 * u, g.z - 5 + 1.5 * u], look: [g.x, g.y + 0.3, g.z + 4] }; })
    .follow(T0(18), (t, u) => { const k = ease.inOut(clamp(u / 0.72)), a = lerp(0.35, 1.57, k) + 0.05 * clamp((u - 0.72) / 0.28), r = lerp(150, 165, k) - 6 * u; return { pos: [-171 + Math.sin(a) * r, lerp(60, 74, k), 36 + Math.cos(a) * r], look: [-171, lerp(62, 52, k), lerp(0, 34, k)] }; })
    .add({ t0: T0(19), from: { pos: [-280, 40, 150], look: [-150, 72, 0] }, to: { pos: [-170, 52, 175], look: [-140, 80, 0] }, ease: ease.inOut, drift: 0.5 })
    .follow(T0(20), (t, u) => { const c = deckP(0, MAST + 0.6), a = 0.4 + 1.6 * u, r = lerp(6.5, 4.2, u); return { pos: [c.x + Math.sin(a) * r, c.y + 1.4 - 0.4 * u, c.z + Math.cos(a) * r], look: [c.x, c.y, c.z] }; });

  // visibility checks for close shots (deck in final position)
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => o.isMesh && !o.material.transparent && occ.push(o));
  let blocked = 0;
  const chk = (a, b) => { if (!kit.isClear(occ, a, b, 1.0)) { blocked++; console.error('millau: blocked ' + a.map(v => v.toFixed(0)).join(',')); } };
  chk([-188, 66, 44], [-214, 56, -1]); chk([-128, 7, 88], [-156, 8, 46]); chk([-146, 64, 34], [-171, 46, deckZ(-171)]);
  console.error(`millau: blocked close-shot samples = ${blocked}`);

  // punch-zooms on punchlines and numbers
  dir.punch([1.7, T0(2), t20, t2460, t270, t245, tCrack, t90, t36, t600, tGPS, tMeet, tScreens, tHit, t11, tTip, T0(19) + 0.4].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: tCrack, type: 'thud' }, { t: tMeet, type: 'thud' }, { t: tHit, type: 'thud' }, { t: T0(10) + 2.0, type: 'thud' });
  [0.5, 1.8, 3.1, t20, t2460, t270, t245, t90, tFlex, t36, t600, tGPS, tTow, t2004, tCurve, tSlope, tScreens, tHalf, t11, tTip, tEif, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.3, type: 'ding' }, { t: T0(19) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

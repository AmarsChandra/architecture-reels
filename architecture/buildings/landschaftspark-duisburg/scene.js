// Landschaftspark Duisburg-Nord — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): Blast Furnace 5 at the origin (top deck at 70 m), its hot-blast stoves behind it (-z), the casthouse
// canopy in front (+z). Furnace 1 at x = -58. Ore bunker row south (z 40–52), polluted ground patch south of the bunkers,
// gasometer east at (110, -10), the old sewer canal north at z = -80 with a pipe trench beside it (z -100..-92).
import { withFollow, hudPlace, aimAt, soldier, instBoxes, grassTexture, gravelTexture, waterTexture, rustTexture, concreteTexture, toxicTexture, checkTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const LAST = S.length - 1, TITLE = S.length - 2;
  const R = rng(11);

  // ---------------- key word times ----------------
  const wIron = wAt(/iron/i, 0, 0.5), wShut = wAt(/shut/i, 0, 1.8), wPark = wAt(/park/i, 0, 4.0);
  const wCold = wAt(/cold/i, 1, 1.6), w1985 = wAt(/1985|nineteen/i, 1, 2.0), w180 = wAt(/180|hundred/i, 1, 3.6), wRust = wAt(/rust/i, 1, 5.2);
  const wBull = wAt(/bulldoze/i, 2, 1.8), wLot = wAt(/lot/i, 2, 2.4);
  const wExperts = wAt(/experts/i, 3, 1.0), wKnock = wAt(/knocking/i, 3, 2.0), wCost = wAt(/cost/i, 3, 3.0), wKeeping = wAt(/keeping/i, 3, 4.0);
  const wTwist = wAt(/twist/i, 4, 0.4), wKeep = wAt(/keep/i, 4, 1.0), wPeople = wAt(/people/i, 4, 3.0);
  const wDecades = wAt(/decades/i, 5, 0.7), wSoil = wAt(/soil/i, 5, 2.6), wPolluted = wAt(/polluted/i, 5, 2.9);
  const wWorst = wAt(/worst/i, 6, 0.4), wLocked = wAt(/locked/i, 6, 1.1), wBunkers6 = wAt(/bunkers/i, 6, 2.0), wPlants = wAt(/plants/i, 6, 3.0), wClean = wAt(/clean/i, 6, 3.8);
  const wGardens = wAt(/gardens/i, 7, 2.0), wWalls = wAt(/walls/i, 7, 3.2), wClimb = wAt(/climbing/i, 7, 4.0);
  const wTank = wAt(/tank/i, 8, 0.9), wEmpty = wAt(/empty/i, 8, 1.9), wDrum = wAt(/drum/i, 8, 2.7);
  const wFill = wAt(/fill/i, 9, 0.8), wMillion = wAt(/million|21/i, 9, 2.0), wWater = wAt(/water/i, 9, 2.6), wDiving = wAt(/diving/i, 9, 3.6), w13 = wAt(/13|thirteen/i, 9, 4.6);
  const wBoat = wAt(/boat/i, 10, 1.1), wPlane = wAt(/plane/i, 10, 1.8), wReef = wAt(/reef/i, 10, 2.5);
  const wCanal = wAt(/canal/i, 11, 1.0), wSewer = wAt(/sewer/i, 11, 1.8);
  const wPipe = wAt(/pipe/i, 12, 1.2), wUnder = wAt(/underground/i, 12, 1.8), wRain = wAt(/rain/i, 12, 3.4);
  const wFun = wAt(/fun/i, 13, 0.4), wClimb13 = wAt(/climb/i, 13, 1.4), wDeck = wAt(/deck/i, 13, 2.8), w70 = wAt(/70|seventy/i, 13, 3.2);
  const wShift = wAt(/shift/i, 14, 1.2), wHat = wAt(/hat/i, 14, 2.4), wHanded = wAt(/handed/i, 14, 3.0), wBlanket = wAt(/blanket/i, 14, 4.0), wInstead = wAt(/instead/i, 14, 4.5);
  const wFinale = wAt(/finale/i, 15, 0.6), wLight = wAt(/light/i, 15, 1.6), wColour = wAt(/colou?r/i, 15, 3.0);
  const wOpened = wAt(/opened/i, 16, 1.4), w1994 = wAt(/1994|nineteen/i, 16, 2.4);

  // ---------------- materials ----------------
  const rustBase = rustTexture();
  const rustT = (rx, ry) => { const t = rustBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; };
  const rustM = (rx, ry, color = 0xffffff) => new THREE.MeshStandardMaterial({ map: rustT(rx, ry), color, roughness: 0.85, metalness: 0.25, emissive: 0x000000 });
  const concBase = concreteTexture();
  const concT = (rx, ry) => { const t = concBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; };
  const concM = (rx, ry) => new THREE.MeshStandardMaterial({ map: concT(rx, ry), color: 0xffffff, roughness: 0.95 });
  const grassTex = grassTexture(); grassTex.repeat.set(1 / 6, 1 / 6);
  const groundMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 });
  const gravelTex = gravelTexture(); gravelTex.repeat.set(1 / 4, 1 / 4);
  const gravelMat = new THREE.MeshStandardMaterial({ map: gravelTex, color: 0xc9b9a0, roughness: 1 });
  const toxTex = toxicTexture(); toxTex.repeat.set(1 / 5, 1 / 5);
  const waterTex = waterTexture(); waterTex.repeat.set(1 / 8, 1 / 8);
  // emissive groups for the night light show (separate materials)
  const shellMat = rustM(8, 5), stoveMat = rustM(6, 4, 0xdcc8b8), pipeMat = rustM(10, 1), frameMat = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 0.8, metalness: 0.3 });
  const stairMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.7, metalness: 0.3 });
  const dark = kit.mat(0x2a2522);
  const NIGHT_MATS = [[shellMat, 0xff2a3a], [stoveMat, 0x22c46a], [pipeMat, 0x2a6aff], [frameMat, 0xd040ff]];

  // ================= GROUND =================
  const ground = new THREE.Group(); scene.add(ground);
  const gPlane = (x0, x1, z0, z1, mat = groundMat, y = 0) => { const w = x1 - x0, d = z1 - z0; const g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / 40)), Math.max(1, Math.round(d / 40)));
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + (x0 + x1) / 2, p.getY(i) - (z0 + z1) / 2);
    const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; ground.add(m); return m; };
  const CZ0 = -87, CZ1 = -73, TZ0 = -100, TZ1 = -92;            // canal and pipe trench strips
  gPlane(-2500, 2500, -2500, TZ0); gPlane(-2500, 2500, TZ1, CZ0); gPlane(-2500, 2500, CZ1, 2500);
  const lid = gPlane(-2500, 2500, TZ0, TZ1);                     // soil cover over the trench
  // rust-gravel yard around the furnaces + paths
  gPlane(-95, 95, -45, 30, gravelMat, 0.03);
  gPlane(-8, 8, 30, 120, gravelMat, 0.035); gPlane(-150, 150, 56, 62, gravelMat, 0.035); gPlane(60, 150, 18, 24, gravelMat, 0.035);
  // polluted patch south of the bunkers (S5–S6), fades to grass
  const toxMat = new THREE.MeshStandardMaterial({ map: toxTex, color: 0xffffff, roughness: 1, transparent: true });
  const TOX = { x0: 14, x1: 70, z0: 64, z1: 96 };
  const toxPlane = gPlane(TOX.x0, TOX.x1, TOX.z0, TOX.z1, toxMat, 0.05);
  // warning markers pulsing on the toxic ground
  const warn = [];
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0xb04ad0, emissive: 0x9a2ad0, emissiveIntensity: 1 })); m.position.set(lerp(TOX.x0 + 4, TOX.x1 - 4, R()), 0.12, lerp(TOX.z0 + 3, TOX.z1 - 3, R())); scene.add(m); warn.push(m); }
  // trees + birches all around; city ring for context
  const treeList = [];
  { const rt = rng(5);
    for (let k = 0; k < 260; k++) { const a = rt() * 6.283, Rr = 150 + rt() * 220; const x = Math.cos(a) * Rr, z = Math.sin(a) * Rr * 0.9; if (z > CZ0 - 22 && z < CZ1 + 6) continue; if (Math.hypot(x - 110, z + 10) < 34) continue; kit.tree(scene, [x, 0, z], 2.4 + rt() * 2.2); }
    for (let k = 0; k < 40; k++) kit.tree(scene, [-150 + k * 7.5 + rt() * 3, 0, 66 + rt() * 4], 1.8 + rt());
  }
  kit.city(scene, [-900, -900, 900, -420], { seed: 9, minH: 10, maxH: 46, cell: 30, fill: 0.55 });
  kit.city(scene, [-900, 420, 900, 900], { seed: 12, minH: 10, maxH: 40, cell: 30, fill: 0.5 });
  kit.city(scene, [-900, -420, -440, 420], { seed: 13, minH: 10, maxH: 36, cell: 30, fill: 0.5 });
  kit.city(scene, [440, -420, 900, 420], { seed: 14, minH: 10, maxH: 36, cell: 30, fill: 0.5 });
  // birches that sprout on the cleaned ground (S6)
  const birches = [];
  for (let k = 0; k < 26; k++) { const g = new THREE.Group(); g.position.set(lerp(TOX.x0 + 3, TOX.x1 - 3, R()), 0, lerp(TOX.z0 + 2, TOX.z1 - 2, R())); scene.add(g);
    kit.box(g, [0.35, 5, 0.35], 0xeeeae0, [0, 0, 0]); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 0), kit.mat(k % 2 ? 0x7ab84a : 0x95c95a, { flatShading: true })); c.position.y = 5.6; c.scale.set(1, 1.4, 1); c.castShadow = true; g.add(c); g.userData.d = R(); birches.push(g); }
  const grassTufts = [];
  for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 5), kit.mat([0x6aa84a, 0x8cc060, 0xc8b450][k % 3], { flatShading: true })); m.position.set(lerp(TOX.x0 + 1, TOX.x1 - 1, R()), 0.8, lerp(TOX.z0 + 1, TOX.z1 - 1, R())); m.userData.d = R(); scene.add(m); grassTufts.push(m); }

  // ================= BLAST FURNACES =================
  const furnaceG = new THREE.Group(); scene.add(furnaceG);
  const lathe = (pts, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const occluders = [];
  function furnace(parent, x, z, s, hero) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    const body = lathe([[0, 0], [7.5, 0], [7.5, 9], [8.6, 12], [9.2, 26], [7.2, 38], [5.2, 41], [5.2, 44], [0, 44]], shellMat, 24); g.add(body); occluders.push(body);
    // banding rings
    for (const y of [6, 12, 18, 24, 30, 36]) { const r = y < 12 ? 7.7 : y < 27 ? 9.35 : 8.6 - (y - 26) * 0.18; const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.3, 6, 28), frameMat); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
    // bustle pipe and tuyeres
    { const ring = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.9, 8, 28), pipeMat); ring.rotation.x = Math.PI / 2; ring.position.y = 10.5; g.add(ring);
      for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; kit.rod(g, [Math.cos(a) * 10.5, 10.5, Math.sin(a) * 10.5], [Math.cos(a) * 7.6, 7.5, Math.sin(a) * 7.6], 0.35, 0, { material: pipeMat }); } }
    // four gas uptakes rising and joining, downcomer to the dust catcher
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.785; kit.rod(g, [Math.cos(a) * 4, 43, Math.sin(a) * 4], [Math.cos(a) * 4.6, 58, Math.sin(a) * 4.6], 1.0, 0, { material: pipeMat, shadow: true }); }
    const top = lathe([[0, 56], [6, 56], [6, 60], [3, 63], [0, 63]], pipeMat, 16); g.add(top);
    kit.rod(g, [-4, 60, 0], [-22, 12, 0], 1.6, 0, { material: pipeMat, shadow: true });
    const dc = lathe([[0, 6], [5, 10], [5, 22], [2.5, 27], [0, 27]], stoveMat, 16); dc.position.x = -24; g.add(dc);
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) kit.box(g, [0.6, 10, 0.6], 0, [dx - 24, 0, dz], { material: frameMat });
    // steel frame around the top + deck at 70 m (hero only gets the full deck)
    const fh = hero ? 70 : 62;
    for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) kit.box(g, [0.9, fh - 40, 0.9], 0, [dx, 40, dz], { material: frameMat });
    for (let y = 44; y <= fh; y += 6.5) for (const [a, b] of [[[-9, -9], [9, -9]], [[9, -9], [9, 9]], [[9, 9], [-9, 9]], [[-9, 9], [-9, -9]]]) { kit.rod(g, [a[0], y, a[1]], [b[0], y, b[1]], 0.25, 0, { material: frameMat }); kit.rod(g, [a[0], y, a[1]], [b[0], Math.min(fh, y + 6.5), b[1]], 0.18, 0, { material: frameMat }); }
    kit.box(g, [20, 0.6, 20], 0, [0, fh, 0], { material: stairMat });
    for (const [a, b] of [[[-10, -10], [10, -10]], [[10, -10], [10, 10]], [[10, 10], [-10, 10]], [[-10, 10], [-10, -10]]]) kit.rod(g, [a[0], fh + 1.3, a[1]], [b[0], fh + 1.3, b[1]], 0.1, 0xd8d0c0);
    if (hero) for (let k = -10; k <= 10; k += 2) for (const sd of [-10, 10]) { kit.box(g, [0.08, 1.3, 0.08], 0xd8d0c0, [k, fh + 0.3, sd]); kit.box(g, [0.08, 1.3, 0.08], 0xd8d0c0, [sd, fh + 0.3, k]); }
    kit.box(g, [6, 4, 6], 0, [0, fh + 0.6, 0], { material: frameMat });
    // skip hoist: inclined bridge from the stock house to the top
    kit.rod(g, [-46, 2, 6], [-6, 56, 6], 1.1, 0, { material: frameMat, shadow: true });
    kit.rod(g, [-46, 2, -6], [-6, 56, -6], 1.1, 0, { material: frameMat, shadow: true });
    for (let k = 0; k <= 10; k++) { const f = k / 10; kit.rod(g, [lerp(-46, -6, f), lerp(2, 56, f), 6], [lerp(-46, -6, f), lerp(2, 56, f), -6], 0.25, 0, { material: frameMat }); if (k < 10) kit.box(g, [0.5, lerp(2, 56, f), 0.5], 0, [lerp(-46, -6, f), 0, 6.5], { material: frameMat }).visible = k % 3 === 0; }
    // hot-blast stoves behind (-z)
    for (let k = -1; k <= 1; k++) { const st = lathe([[0, 0], [4.6, 0], [4.6, 34], [3.6, 38], [2, 39.6], [0, 40]], stoveMat, 18); st.position.set(k * 12, 0, -24); g.add(st); occluders.push(st);
      for (const y of [8, 16, 24, 32]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(4.75, 0.2, 5, 20), frameMat); ring.rotation.x = Math.PI / 2; ring.position.set(k * 12, y, -24); g.add(ring); } }
    kit.rod(g, [-18, 26, -24], [18, 26, -24], 1.3, 0, { material: pipeMat, shadow: true });
    kit.rod(g, [0, 26, -24], [0, 11, -10], 1.3, 0, { material: pipeMat, shadow: true });
    // chimney
    const ch = lathe([[0, 0], [3.2, 0], [2.2, 60], [0, 60]], stoveMat, 14); ch.position.set(26, 0, -30); g.add(ch);
    return g;
  }
  const F5 = furnace(furnaceG, 0, 0, 1, true);
  const F1 = furnace(furnaceG, -62, -4, 0.85, false);
  // casthouse canopy in front of F5 (open sides, roof at 15 m)
  const castG = new THREE.Group(); furnaceG.add(castG);
  { for (const x of [-14, 14]) for (const z of [8, 30]) kit.box(castG, [0.8, 15, 0.8], 0, [x, 0, z], { material: frameMat });
    const roof = kit.box(castG, [30, 0.6, 24], 0, [0, 15, 19], { material: rustM(6, 4) }); roof.castShadow = true; occluders.push(roof);
    kit.box(castG, [30, 0.8, 24], 0, [0, 0, 19], { material: concM(4, 3) }); }
  // iron runner: tap hole -> trough -> ladle car
  const ironMat = new THREE.MeshStandardMaterial({ color: 0xffb040, emissive: 0xff7a10, emissiveIntensity: 2.2 });
  const runner = []; { const pts = [[0, 2.6, 7.6], [0, 1.0, 12], [3, 1.0, 18], [10, 1.0, 24], [18, 1.0, 28]]; for (let i = 1; i < pts.length; i++) runner.push(kit.rod(scene, pts[i - 1], pts[i], 0.6, 0, { material: ironMat })); }
  const ladle = new THREE.Group(); ladle.position.set(21, 0, 29); scene.add(ladle);
  { const b = lathe([[0, 1], [2.4, 1], [3, 4.5], [0, 4.5]], dark, 14); ladle.add(b); const top = new THREE.Mesh(new THREE.CircleGeometry(2.9, 14), ironMat); top.rotation.x = -Math.PI / 2; top.position.y = 4.4; ladle.add(top); kit.box(ladle, [7, 1, 4], 0x333333, [0, 0, 0]); }
  const glow = new THREE.PointLight(0xff8a30, 0, 60, 1.4); glow.position.set(2, 4, 16); scene.add(glow);
  // sparks (instanced) and smoke puffs
  const SPK = 160, sparkI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xffd070 }), SPK); scene.add(sparkI);
  const spk = []; for (let k = 0; k < SPK; k++) spk.push({ vx: (R() - 0.5) * 9, vy: 3 + R() * 7, vz: (R() - 0.3) * 8, ph: R(), src: k % 3 });
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0x8a8680, roughness: 1, flatShading: true, transparent: true, opacity: 0.85 });
  const smoke = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), smokeMat); scene.add(m); smoke.push({ m, ph: R(), ox: (R() - 0.5) * 6, oz: (R() - 0.5) * 6 }); }
  // workers at the casthouse (S0)
  const workers = [0, 1, 2].map(k => soldier(kit, scene, [-6 + k * 5, 0.85, 14 + k * 3], 0x3a4a5a, k, { hat: true }));

  // stair tower beside F5 (+x) with zigzag flights to 70 m and a bridge to the deck
  const stairG = new THREE.Group(); scene.add(stairG);
  const ST = { x: 17, z: 4 }, FLH = 3.5;
  const flights = [];
  { for (const [dx, dz] of [[-2.5, -3], [2.5, -3], [-2.5, 3], [2.5, 3]]) kit.box(stairG, [0.45, 70, 0.45], 0, [ST.x + dx, 0, ST.z + dz], { material: frameMat });
    for (let y = 0; y < 70 - 0.1; y += FLH) { const odd = Math.round(y / FLH) % 2; const a = [ST.x + (odd ? 2 : -2), y, ST.z - 1.4 * (odd ? -1 : 1)], b = [ST.x + (odd ? -2 : 2), y + FLH, ST.z - 1.4 * (odd ? -1 : 1)];
      { const dx = b[0] - a[0], dy = b[1] - a[1]; const fl = kit.box(stairG, [Math.hypot(dx, dy), 0.3, 1.4], 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]], { material: stairMat, center: true }); fl.rotation.z = Math.atan2(dy, dx); } flights.push([a, b]);
      kit.box(stairG, [5.4, 0.25, 6.4], 0, [ST.x, y + FLH - 0.1, ST.z], { material: stairMat }).visible = Math.round(y / FLH) % 4 === 3; }
    kit.box(stairG, [8, 0.5, 2.6], 0, [ST.x - 6, 69.7, ST.z], { material: stairMat }); }
  // climbers on the stairs (S13+) and deck visitors
  const stairPath = []; flights.forEach(([a, b]) => { stairPath.push([a[0], a[1] + 0.5, a[2]], [b[0], b[1] + 0.5, b[2]]); });
  const climbers = [0, 1, 2, 3, 4, 5, 6].map(k => soldier(kit, scene, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a4a, 0x2a9ad0][k], k, { hat: false }));
  const deckPeople = [0, 1, 2, 3, 4].map(k => soldier(kit, scene, [-8 + k * 3.6, 70.3, 9.4], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff][k], k + 3, { hat: false }));
  deckPeople.forEach((p, k) => (p.rotation.y = -Math.PI / 2));

  // ================= PIPE RACKS + demolition target =================
  const pipeG = new THREE.Group(); scene.add(pipeG);
  for (const z of [-40, -44]) kit.rod(pipeG, [-110, 12, z], [86, 12, z], 1.2, 0, { material: pipeMat, shadow: true });
  for (let x = -105; x <= 85; x += 14) { kit.box(pipeG, [0.7, 12, 0.7], 0, [x, 0, -38.5], { material: frameMat }); kit.box(pipeG, [0.7, 12, 0.7], 0, [x, 0, -45.5], { material: frameMat }); kit.box(pipeG, [0.6, 0.6, 8], 0, [x, 11, -42], { material: frameMat }); }
  // pipe bridge that topples (pivot at its foot)
  const bridgeP = new THREE.Group(); bridgeP.position.set(44, 0, 22); scene.add(bridgeP);
  { kit.box(bridgeP, [1, 14, 1], 0, [0, 0, -3], { material: frameMat }); kit.box(bridgeP, [1, 14, 1], 0, [0, 0, 3], { material: frameMat });
    kit.rod(bridgeP, [0, 14.5, -2], [0, 14.5, 2], 0.3, 0, { material: frameMat });
    kit.rod(bridgeP, [-18, 15, 0], [18, 15, 0], 1.4, 0, { material: pipeMat, shadow: true }); }
  const bridgeStatic = new THREE.Group(); scene.add(bridgeStatic);
  for (const x of [26, 62]) { kit.box(bridgeStatic, [1, 14, 1], 0, [x, 0, 19], { material: frameMat }); kit.box(bridgeStatic, [1, 14, 1], 0, [x, 0, 25], { material: frameMat }); }
  // bulldozers + wrecking crane (S2, reverse out in S4)
  function dozer(x, z, ry, col = 0xf2b632) {
    const g = new THREE.Group(); scene.add(g); const b = new THREE.Group(); g.add(b);
    kit.box(b, [5.6, 1.3, 3.6], 0x2a2a2a, [0, 0, 0]); kit.box(b, [4.2, 1.6, 2.8], col, [-0.2, 1.3, 0]); kit.box(b, [2, 1.9, 2.4], col, [-1, 2.9, 0]); kit.box(b, [2.05, 1.2, 2.2], 0x2d3a46, [-1, 3.3, 0]);
    kit.box(b, [0.5, 2.2, 4.4], 0x9a9a9a, [3.5, 0, 0]); kit.rod(b, [1.5, 1.8, 1.2], [3.3, 1.2, 1.2], 0.18, 0x777777); kit.rod(b, [1.5, 1.8, -1.2], [3.3, 1.2, -1.2], 0.18, 0x777777);
    kit.box(b, [0.25, 1.2, 0.25], 0x333333, [-2, 2.9, 0.8]);
    g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(1.5); g.userData.b = b; return g;
  }
  const dozers = [dozer(30, 46 + 20, Math.PI / 2 + 0.3), dozer(56, 48 + 20, Math.PI / 2 - 0.2, 0xf2a032), dozer(10, 40 + 30, Math.PI / 2 + 0.05)];
  const DZ0 = dozers.map(d => d.position.clone());
  const wreck = new THREE.Group(); wreck.position.set(66, 0, 40); scene.add(wreck);
  const wreckTop = new THREE.Group(); wreck.add(wreckTop);
  { kit.box(wreck, [8, 1.4, 5], 0x2a2a2a, [0, 0, 0]); kit.box(wreckTop, [6, 3, 4], 0xe8402f, [0, 1.4, 0]); kit.box(wreckTop, [2.4, 2.4, 2.4], 0x2d3a46, [2, 4.4, 1]); kit.rod(wreckTop, [1, 4, 0], [-14, 30, 0], 0.7, 0xe8402f, { shadow: true }); }
  const swing = new THREE.Group(); swing.position.set(-14, 30, 0); wreckTop.add(swing);
  kit.rod(swing, [0, 0, 0], [0, -16, 0], 0.08, 0x222222); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), kit.mat(0x2a2a2a, { metalness: 0.5, roughness: 0.4 })); ball.position.y = -17; ball.castShadow = true; swing.add(ball);
  wreckTop.rotation.y = 2.3;
  const dust = []; for (let k = 0; k < 24; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0xb8a68a, roughness: 1, flatShading: true, transparent: true, opacity: 0.8 })); scene.add(m); dust.push({ m, ph: R(), ox: (R() - 0.5) * 30, oz: (R() - 0.5) * 8 }); }

  // ================= COIN STACKS (S3) =================
  const coinG = new THREE.Group(); scene.add(coinG);
  const coinMat = kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.35 });
  const coinGeo = new THREE.CylinderGeometry(2.4, 2.4, 0.5, 20);
  const CA = V3(-46, 0, 86), CB = V3(-34, 0, 86);   // A = demolish (tall), B = keep (short)
  const coinsA = [], coinsB = [];
  for (let k = 0; k < 44; k++) { const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true; m.position.set(CA.x + (R() - 0.5) * 0.4, 0.25 + k * 0.52, CA.z + (R() - 0.5) * 0.4); coinG.add(m); coinsA.push(m); }
  for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true; m.position.set(CB.x + (R() - 0.5) * 0.4, 0.25 + k * 0.52, CB.z + (R() - 0.5) * 0.4); coinG.add(m); coinsB.push(m); }
  const plinthA = kit.box(coinG, [7, 0.5, 7], 0xd85a4a, [CA.x, -0.25, CA.z]), plinthB = kit.box(coinG, [7, 0.5, 7], 0x5ac46a, [CB.x, -0.25, CB.z]);

  // ================= ORE BUNKERS =================
  const bunkerG = new THREE.Group(); scene.add(bunkerG);
  const BZ0 = 38, BZ1 = 52, BH = 10, CELL = 10, BX0 = -80, NC = 13;
  const wallM = concM(2, 2), wallM2 = concM(1, 2);
  for (let i = 0; i <= NC; i++) kit.box(bunkerG, [1.2, BH, BZ1 - BZ0], 0, [BX0 + i * CELL, 0, (BZ0 + BZ1) / 2], { material: wallM2 });
  for (const z of [BZ0, BZ1]) kit.box(bunkerG, [NC * CELL + 1.2, BH, 1.2], 0, [BX0 + NC * CELL / 2, 0, z], { material: wallM });
  // gantry rail on top
  kit.box(bunkerG, [NC * CELL + 4, 0.8, 1.2], 0, [BX0 + NC * CELL / 2, BH + 4, (BZ0 + BZ1) / 2], { material: frameMat });
  for (let i = 0; i <= NC; i += 2) kit.box(bunkerG, [0.6, 4, 0.6], 0, [BX0 + i * CELL, BH, (BZ0 + BZ1) / 2], { material: frameMat });
  const cellX = i => BX0 + (i + 0.5) * CELL;
  // gardens inside cells 0..8 (hedges, flowers, small trees); polluted-soil cell = 10 (lid)
  const gardenItems = [];
  { const fl = [], hedges = [];
    for (let i = 0; i < 9; i++) { const cx = cellX(i), cz = (BZ0 + BZ1) / 2;
      gPlane(cx - 4.4, cx + 4.4, BZ0 + 0.6, BZ1 - 0.6, groundMat, 0.06);
      for (let k = 0; k < 4; k++) hedges.push({ p: [cx - 3 + (k % 2) * 6, 0.6, cz - 3.5 + Math.floor(k / 2) * 7], s: [2, 1.2, 1.2], c: 0x3e7a34 });
      for (let k = 0; k < 70; k++) fl.push({ p: [cx + (R() - 0.5) * 7.5, 0.3, cz + (R() - 0.5) * 10], s: [0.35, 0.6, 0.35], ry: R() * 3, c: [0xe8504a, 0xf2c14e, 0xffffff, 0xb06ae0, 0x5ac46a, 0xff8ac0][k % 6] });
      if (i % 2 === 0) { const tr = kit.tree(bunkerG, [cx + 2, 0, cz + 1], 1.6); gardenItems.push(tr); }
    }
    gardenItems.push(instBoxes(bunkerG, kit.mat(0xffffff, { unique: true }), fl, false), instBoxes(bunkerG, kit.mat(0xffffff, { unique: true, flatShading: true }), hedges));
  }
  // climbing holds + climbers on cell walls 3..6 (south face of the north wall, facing +z)
  const holds = [];
  for (let i = 2; i <= 7; i++) for (let k = 0; k < 26; k++) holds.push({ p: [cellX(i) - 4 + R() * 8, 0.5 + R() * 9, BZ0 + 0.7], s: [0.3, 0.3, 0.25], c: [0xff5a3a, 0x3ac4ff, 0xffd23a, 0x6ad04a][k % 4] });
  gardenItems.push(instBoxes(bunkerG, kit.mat(0xffffff, { unique: true }), holds, false));
  const wallClimbers = [];
  for (let k = 0; k < 6; k++) { const i = 2 + k; const p = soldier(kit, scene, [cellX(i) - 2 + (k % 2) * 3, 2, BZ0 + 1.0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a4a][k], k, { hat: false }); p.rotation.y = Math.PI / 2; p.userData.rope = kit.rod(scene, [p.position.x, 10.6, BZ0 + 1.2], [p.position.x, 0, BZ0 + 1.2], 0.04, 0xff3a3a); wallClimbers.push(p); }
  // polluted-soil bunker (cell 10): soil blocks fly in, concrete lid slides shut
  const TOXC = 10, toxBlocks = [];
  const toxBlockMat = new THREE.MeshStandardMaterial({ map: toxTex, color: 0xffffff, roughness: 1 });
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 2.4), toxBlockMat); m.castShadow = true; scene.add(m);
    m.userData.a = V3(lerp(TOX.x0 + 4, TOX.x0 + 30, R()), 0.8, lerp(TOX.z0 + 3, TOX.z0 + 16, R())); m.userData.b = V3(cellX(TOXC) - 3 + (k % 3) * 3, 0.9 + Math.floor(k / 9) * 1.6, BZ0 + 3 + (Math.floor(k / 3) % 3) * 3.6); toxBlocks.push(m); }
  const lidC = kit.box(scene, [CELL - 0.6, 0.8, BZ1 - BZ0 - 0.4], 0, [cellX(TOXC), BH, (BZ0 + BZ1) / 2], { material: concM(2, 2) });

  // ================= GASOMETER =================
  const GZ = V3(110, 0, -10), GR = 22, GH = 20;
  const gasG = new THREE.Group(); gasG.position.copy(GZ); scene.add(gasG);
  const gasWall = new THREE.Mesh(new THREE.CylinderGeometry(GR, GR, GH, 40, 1, true), rustM(14, 3)); gasWall.position.y = GH / 2; gasWall.castShadow = true; gasWall.receiveShadow = true; gasG.add(gasWall);
  const gasIn = new THREE.Mesh(new THREE.CylinderGeometry(GR - 0.3, GR - 0.3, GH, 40, 1, true), new THREE.MeshStandardMaterial({ map: rustT(14, 3), color: 0x8a8a8a, roughness: 0.9, side: THREE.BackSide })); gasIn.position.y = GH / 2; gasG.add(gasIn);
  for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; kit.box(gasG, [1.0, GH + 1, 1.0], 0, [Math.cos(a) * (GR + 0.4), 0, Math.sin(a) * (GR + 0.4)], { material: frameMat }); }
  for (const y of [7, 14, GH]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(GR + 0.5, 0.35, 6, 48), frameMat); ring.rotation.x = Math.PI / 2; ring.position.y = y; gasG.add(ring); }
  { const rim = new THREE.Mesh(new THREE.RingGeometry(GR - 0.3, GR + 2, 48), stairMat); rim.rotation.x = -Math.PI / 2; rim.position.y = GH + 0.05; gasG.add(rim); }
  const gasFloor = new THREE.Mesh(new THREE.CircleGeometry(GR - 0.3, 40), new THREE.MeshStandardMaterial({ map: concT(6, 6), color: 0x9a9a9a, roughness: 1 })); gasFloor.rotation.x = -Math.PI / 2; gasFloor.position.y = 0.15; gasG.add(gasFloor);
  // water (rises in S9)
  const gWaterMat = new THREE.MeshStandardMaterial({ map: waterTex.clone(), color: 0x8fd6f0, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
  gWaterMat.map.needsUpdate = true; gWaterMat.map.repeat.set(5, 5);
  const gWater = new THREE.Mesh(new THREE.CircleGeometry(GR - 0.35, 40), gWaterMat); gWater.rotation.x = -Math.PI / 2; gasG.add(gWater);
  const WL = 13.5;
  const pour = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 1, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x9ad8f0, transparent: true, opacity: 0.75, emissive: 0x2a6a8a, emissiveIntensity: 0.4 })); gasG.add(pour);
  kit.rod(gasG, [GR + 6, 0, -6], [GR + 6, GH + 4, -6], 1.2, 0, { material: pipeMat }); kit.rod(gasG, [GR + 6, GH + 4, -6], [GR - 4, GH + 4, -4], 1.2, 0, { material: pipeMat });
  const splash = []; for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.8 })); gasG.add(m); splash.push({ m, ph: R(), a: R() * 6.283, v: 2 + R() * 4 }); }
  // underwater set: boat, plane, reef, divers, bubbles, light shafts
  const uwG = new THREE.Group(); gasG.add(uwG);
  const boat = new THREE.Group(); boat.position.set(-6, 0.2, 4); boat.rotation.set(0.12, 0.6, 0.18); uwG.add(boat);
  { kit.box(boat, [11, 2.4, 4], 0xf4f0e6, [0, 0, 0]); kit.box(boat, [3, 1.2, 4], 0xf4f0e6, [6.6, 0.6, 0]).rotation.y = 0; kit.box(boat, [4.5, 2.2, 3], 0x3a6a8a, [-1, 2.4, 0]); kit.box(boat, [11.2, 0.4, 4.1], 0x2a4a6a, [0, 0.4, 0]); kit.box(boat, [0.2, 3.5, 0.2], 0x666666, [-1, 4.6, 0]); }
  const plane = new THREE.Group(); plane.position.set(9, 1.2, -6); plane.rotation.set(0, -0.8, 0.1); uwG.add(plane);
  { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.5, 8, 10), kit.mat(0xf2f2f2)); f.rotation.z = Math.PI / 2; plane.add(f); kit.box(plane, [1.8, 0.2, 11], 0xe8402f, [0.6, 0.5, 0]); kit.box(plane, [1.2, 0.15, 3.6], 0xe8402f, [-3.6, 0.2, 0]); kit.box(plane, [1.2, 1.6, 0.15], 0xe8402f, [-3.6, 0.2, 0]); kit.box(plane, [0.3, 2.2, 0.15], 0x333333, [4.2, -1.1, 0]); }
  { const reef = []; const rr = rng(21); for (let k = 0; k < 90; k++) { const a = rr() * 6.283, d = 3 + rr() * 5; const s = 0.4 + rr() * 1.3; reef.push({ p: [-8 + Math.cos(a) * d * 0.7, s * 0.5, -10 + Math.sin(a) * d * 0.5], s: [s, s * (1 + rr() * 2), s], ry: rr() * 3, rx: rr() * 0.4, c: [0xff7a5a, 0xffb43a, 0xd060c0, 0x4ac0a0, 0xf4e04a, 0x5a8ad0][k % 6] }); }
    instBoxes(uwG, kit.mat(0xffffff, { unique: true, flatShading: true }), reef); }
  const divers = [0, 1, 2].map(k => { const g = new THREE.Group(); uwG.add(g); const s = soldier(kit, g, [0, 0, 0], [0x1a1a1a, 0x222a3a, 0x2a1a1a][k], k, { hat: false, skin: 0x1a1a1a }); s.rotation.z = -Math.PI / 2 + 0.25; s.position.y = 0.8;
    kit.box(s, [0.35, 0.8, 0.3], 0xf2c14e, [-0.35, 0.65, 0]); for (const z of [0.11, -0.11]) kit.box(s, [0.5, 0.06, 0.25], 0xf2c14e, [0.2, -0.05, z]); g.userData.s = s; return g; });
  const bubbles = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); uwG.add(m); bubbles.push({ m, ph: R(), d: k % 3 }); }
  const shafts = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.4, WL, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); m.position.set(-12 + k * 5, WL / 2, -4 + (k % 3) * 5); m.rotation.z = 0.25; uwG.add(m); shafts.push(m); }
  const fish = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 6), kit.mat(k % 2 ? 0xf2a03a : 0xc8d0d8)); m.rotation.z = -Math.PI / 2; uwG.add(m); fish.push({ m, ph: R() }); }

  // ================= CANAL + PIPE TRENCH =================
  const canalG = new THREE.Group(); scene.add(canalG);
  const CB0 = -4.5;
  for (const z of [CZ0, CZ1]) kit.box(canalG, [5000, 4.6, 0.8], 0, [0, CB0 - 0.1, z + (z === CZ0 ? 0.4 : -0.4)], { material: concM(800, 1) });
  { const bed = new THREE.Mesh(new THREE.PlaneGeometry(5000, CZ1 - CZ0), concM(600, 2)); bed.rotation.x = -Math.PI / 2; bed.position.set(0, CB0, (CZ0 + CZ1) / 2); bed.receiveShadow = true; canalG.add(bed); }
  const cWaterMat = new THREE.MeshStandardMaterial({ map: waterTex.clone(), color: 0xa07a48, roughness: 0.4, metalness: 0.05 });
  cWaterMat.map.needsUpdate = true; cWaterMat.map.repeat.set(400, 1.2);
  const cWater = new THREE.Mesh(new THREE.PlaneGeometry(5000, CZ1 - CZ0 - 1.6), cWaterMat); cWater.rotation.x = -Math.PI / 2; cWater.position.set(0, -1.6, (CZ0 + CZ1) / 2); canalG.add(cWater);
  const BROWN = new THREE.Color(0xa07a48), BLUE = new THREE.Color(0x6fc0e0);
  const scum = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0x5a4a2a)); canalG.add(m); scum.push({ m, x: -60 + R() * 120, z: CZ0 + 1.5 + R() * 11, ph: R() }); }
  const reeds = []; for (let k = 0; k < 120; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.6, 4), kit.mat(k % 2 ? 0x5a9a3a : 0x7ab04a, { flatShading: true })); const side = k % 2 ? CZ1 + 1.3 : CZ0 - 1.3; m.position.set(-70 + R() * 140, 1.3, side + (R() - 0.5) * 1.4); m.userData.d = R(); scene.add(m); reeds.push(m); }
  // trench (open in S12 until covered) and pipe segments
  const trenchG = new THREE.Group(); scene.add(trenchG);
  { const tb = new THREE.Mesh(new THREE.PlaneGeometry(5000, TZ1 - TZ0), kit.mat(0x6a4a30, { unique: true })); tb.rotation.x = -Math.PI / 2; tb.position.set(0, -6, (TZ0 + TZ1) / 2); trenchG.add(tb);
    for (const z of [TZ0, TZ1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(5000, 6), kit.mat(0x7a5a3a, { unique: true })); w.position.set(0, -3, z); w.rotation.y = z === TZ0 ? 0 : Math.PI; trenchG.add(w); } }
  const pipeSegs = []; const PSL = 10;
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, PSL - 0.3, 18, 1, false), concM(2, 1)); m.rotation.z = Math.PI / 2; m.castShadow = true; m.position.set(-70 + k * PSL, -2.9, (TZ0 + TZ1) / 2); scene.add(m); pipeSegs.push(m); }
  const lidStrip = gPlane(-200, 200, TZ0, TZ1, groundMat, 0.04);    // soil sliding over the trench
  const RAIN = 500, rainI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.6 }), RAIN); scene.add(rainI);
  const rainD = []; for (let k = 0; k < RAIN; k++) rainD.push([R() * 120 - 60, R() * 40, CZ0 - 20 + R() * 40]);

  // ================= VISITORS =================
  const vCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a4a, 0xffffff, 0x2a9ad0, 0xd0508a];
  const visitors = []; for (let k = 0; k < 34; k++) { const p = soldier(kit, scene, [0, 0, 0], vCols[k % vCols.length], k, { hat: false, pants: [0x2a2a2a, 0x3a4a6a, 0x6a5a4a][k % 3] }); p.userData.lane = k % 4; p.userData.ph = R(); visitors.push(p); }
  const bikes = []; for (let k = 0; k < 6; k++) { const g = new THREE.Group(); scene.add(g); for (const x of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 16), kit.mat(0x222222)); w.position.set(x, 0.55, 0); g.add(w); }
    kit.rod(g, [-0.8, 0.55, 0], [0.2, 1.1, 0], 0.05, vCols[k]); kit.rod(g, [0.8, 0.55, 0], [0.2, 1.1, 0], 0.05, vCols[k]); const r = soldier(kit, g, [-0.1, 0.4, 0], vCols[(k + 3) % vCols.length], k, { hat: false }); r.userData.legs.forEach(l => (l.rotation.z = 0.6)); g.userData.r = r; bikes.push(g); }
  // gates (S4)
  const gateG = new THREE.Group(); gateG.position.set(0, 0, 110); scene.add(gateG);
  const gates = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 8, 0, 0); gateG.add(piv); for (let k = 0; k < 9; k++) kit.box(piv, [0.15, 3.4, 0.15], 0x3a3a3a, [-s * (0.5 + k * 0.9), 0, 0]); kit.box(piv, [8, 0.2, 0.2], 0x3a3a3a, [-s * 4, 3.2, 0]); kit.box(piv, [8, 0.2, 0.2], 0x3a3a3a, [-s * 4, 0.4, 0]); gates.push(piv); }
  for (const s of [-1, 1]) kit.box(gateG, [1, 4.5, 1], 0x7a5a4a, [s * 8.5, 0, 0]);
  for (const s of [-1, 1]) for (let k = 0; k < 30; k++) kit.box(gateG, [0.12, 2.6, 0.12], 0x4a4a4a, [s * (10 + k * 2), 0, 0]);
  for (const s of [-1, 1]) kit.box(gateG, [60, 0.12, 0.12], 0x4a4a4a, [s * 39, 2.4, 0]);

  // ================= GUS =================
  const GS = 0.62;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  // hard hat on his head + lunchbox under a wing
  const hat = new THREE.Group(); hat.position.set(0.66, 1.66, 0); gus.add(hat);
  { const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 8, 0, 6.283, 0, Math.PI / 2), kit.mat(0xf2c12e, { roughness: 0.4 })); hat.add(dome); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16), kit.mat(0xf2c12e, { roughness: 0.4 })); brim.position.set(0.06, 0.01, 0); hat.add(brim); kit.box(hat, [0.42, 0.06, 0.06], 0xe0a020, [0, 0.2, 0]); }
  const lunch = new THREE.Group(); lunch.position.set(0.1, 0.55, 0.62); gus.add(lunch);
  { kit.box(lunch, [0.5, 0.32, 0.22], 0x3a6ad0, [0, -0.16, 0]); kit.box(lunch, [0.06, 0.14, 0.04], 0x222222, [0, 0.16, 0]); }
  const bShift = kit.bubble(scene, 'Shift starts?', [0, 0, 0], 0.75), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.42);
  [bShift, bNext].forEach(b => (b.visible = false));
  const GG = V3(-6, 0.8, 24);     // on the casthouse slab, under the canopy
  const BL = V3(GG.x + 0.2, 0.83, GG.z + 0.2);   // blanket spot
  const blanketMat = new THREE.MeshStandardMaterial({ map: checkTexture(), color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
  const blanket = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7, 6, 4), blanketMat); blanket.rotation.x = -Math.PI / 2; scene.add(blanket);
  const ranger = soldier(kit, scene, [GG.x + 1.7, 0.8, GG.z - 0.3], 0x4a8a4a, 2, { hat: false });
  ranger.rotation.y = Math.PI - 0.2;

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUEL = { color: '#bfe8ff' }, GRN = { color: '#b8f5c0' };
  const UP = 1.05, LO = 0.66;
  H('IRONWORKS', wIron - 0.15, wShut - 0.1, UP, 1.15, 0, GOLD);
  H('SHUT DOWN', wShut - 0.1, T0(1), UP, 1.15, 0, RED);
  H('LAST FURNACE: 1985', w1985 - 0.15, T0(2), UP, 0.9, 0, GOLD);
  H('≈180 HECTARES', w180 - 0.15, T0(2), LO, 1.0);
  H('DEMOLISH IT ALL?', wBull - 0.2, T0(3), UP, 0.95, 0, RED);
  H('DEMOLISH', wKnock - 0.2, T0(4), UP, 0.8, -0.42, RED);
  H('KEEP', wKeeping - 0.2, T0(4), LO, 0.8, 0.42, GRN);
  H('KEEP IT ALL', wKeep - 0.15, T0(5), UP, 1.1, 0, GOLD);
  H('POLLUTED SOIL', wSoil - 0.2, T0(6), UP, 1.0, 0, RED);
  H('LOCKED IN A BUNKER', wLocked - 0.15, wPlants - 0.1, UP, 0.85, 0, GOLD);
  H('PLANTS CLEAN THE REST', wPlants - 0.1, T0(7), UP, 0.8, 0, GRN);
  H('BUNKER GARDENS', wGardens - 0.2, T0(8), UP, 0.9, 0, GRN);
  H('CLIMBING WALLS', wWalls - 0.1, T0(8), LO, 0.9, 0, GOLD);
  H('EMPTY GAS TANK', wTank - 0.1, T0(9), UP, 0.95, 0, RED);
  H('21 MILLION LITRES', wMillion - 0.2, T0(10), UP, 0.9, 0, BLUEL);
  H('13 M DEEP', w13 - 0.15, T0(10), LO, 1.0, 0, GOLD);
  H('BOAT · PLANE · REEF', wBoat - 0.2, T0(11), UP, 0.85, 0, BLUEL);
  H('OPEN SEWER', wSewer - 0.2, T0(12), UP, 1.05, 0, RED);
  H('SEWAGE INTO A PIPE', wPipe - 0.2, wRain - 0.1, UP, 0.95, 0, GOLD);
  H('RAINWATER ONLY', wRain - 0.1, T0(13), UP, 0.95, 0, BLUEL);
  H('70 M VIEWING DECK', wDeck - 0.3, T0(14), UP, 0.9, 0, GOLD);
  H('LIGHT ART', wLight - 0.15, T0(16), UP, 1.1, 0, { color: '#ffb0f0' });
  H('OPENED 1994', wOpened - 0.15, T0(17), UP, 1.0, 0, GOLD);
  H('LANDSCHAFTSPARK', T0(TITLE) + 0.4, T0(LAST), UP, 0.82, 0, GOLD);
  H('DUISBURG-NORD', T0(TITLE) + 0.6, T0(LAST), 0.84, 0.82, 0, GOLD);
  H('Duisburg, Germany', T0(TITLE) + 1.0, T0(LAST), 0.62, 0.55);

  // ---------------- timeline ----------------
  let curSi = 0, nightOn = false;
  const nightBg = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0a0f2a'); gr.addColorStop(0.6, '#1c2050'); gr.addColorStop(1, '#2a2a5a'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const uwBg = new THREE.Color(0x2a7a96);
  let savedBg = null; const savedFog = { c: new THREE.Color(), near: 260, far: 900 };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const setMode = mode => {   // 'day' | 'night' | 'under'
    if (mode !== 'day' && !savedBg) { savedBg = scene.background; savedFog.c.copy(scene.fog.color); }
    if (mode === 'day') { if (savedBg) { scene.background = savedBg; scene.fog.color.copy(savedFog.c); savedBg = null; } scene.fog.near = 260; scene.fog.far = 900; }
    else if (mode === 'night') { scene.background = nightBg; scene.fog.color.set(0x1c2050); scene.fog.near = 200; scene.fog.far = 700; }
    else { scene.background = uwBg; scene.fog.color.copy(uwBg); scene.fog.near = 4; scene.fog.far = 48; }
  };
  on(t => {
    const si = sidx(t); curSi = si;
    const gold = si >= 16 ? prog(t, T0(16) - 0.2, 1.4) : 0;
    setMode('day');
    setGolden(gold);
    const night = si === 15, under = si === 10;
    setMode(night ? 'night' : under ? 'under' : 'day');
    const nk = night ? prog(t, T0(15) - 0.1, 0.8) : 0;
    hemi.intensity = night ? lerp(1.5, 0.28, nk) : under ? 1.2 : 1.5 - 0.5 * gold;
    sun.intensity = night ? lerp(2.6, 0.15, nk) : 2.6;
    NIGHT_MATS.forEach(([m, c], k) => { const cyc = 0.5 + 0.5 * Math.sin(t * 2.2 + k * 1.6); m.emissive.setHex(c); m.emissiveIntensity = night ? nk * (0.55 + 0.45 * cyc) * (prog(t, wLight - 0.6 + k * 0.25, 0.4)) * 1.4 : 0; });

    // --- S0: the working furnace, then shutdown ---
    const live = si === 0 ? 1 - prog(t, wShut + 0.1, 1.2) : 0;
    ironMat.emissiveIntensity = 2.4 * live + 0.0; ironMat.color.setHex(live > 0.1 ? 0xffb040 : 0x3a3030);
    runner.forEach(r => (r.visible = si === 0));
    glow.intensity = 260 * live;
    sparkI.visible = si === 0 && live > 0.02;
    if (sparkI.visible) { const srcs = [V3(0, 2.6, 8), V3(5, 1.2, 20), V3(21, 4.6, 29)]; for (let k = 0; k < SPK; k++) { const d = spk[k], u = (t * 1.3 + d.ph) % 1, b = srcs[d.src]; _p.set(b.x + d.vx * u, b.y + d.vy * u - 9 * u * u, b.z + d.vz * u); _m.compose(_p, _q, _s.setScalar(live * (1 - u * 0.6))); sparkI.setMatrixAt(k, _m); } sparkI.instanceMatrix.needsUpdate = true; }
    smoke.forEach((p, k) => { p.m.visible = si <= 0; if (!p.m.visible) return; const u = (t * 0.32 + p.ph) % 1; const src = k % 2 ? V3(0, 64, 0) : V3(26, 60, -30); p.m.position.set(src.x + p.ox + u * 18, src.y + u * 26, src.z + p.oz + u * 6); p.m.scale.setScalar((0.6 + u * 2.4) * (0.3 + 0.7 * live)); p.m.rotation.set(t * 0.4 + p.ph * 6, t * 0.3, 0); });
    smokeMat.opacity = 0.85 * (0.2 + 0.8 * live);
    workers.forEach((w, k) => { w.visible = si === 0; w.userData.walk(t, true, 6); w.position.x = -6 + k * 5 + Math.sin(t * 0.9 + k) * 1.5; w.rotation.y = Math.cos(t * 0.9 + k) > 0 ? 0 : Math.PI; });

    // --- S2–S4: demolition attempt, coins, reversing out ---
    const demo = si >= 2 && si <= 3;
    dozers.forEach((d, k) => { d.visible = demo; if (!demo) return; let f = si === 2 ? prog(t, T0(2) + k * 0.2, 2.6, ease.out) : 1; let back = si === 4 ? prog(t, wTwist - 0.1, 2.2, ease.in) : 0;
      const dir = V3(Math.sin(d.rotation.y), 0, Math.cos(d.rotation.y)); d.position.copy(DZ0[k]).addScaledVector(dir, -18 + 18 * f - 30 * back); d.userData.b.position.y = Math.abs(Math.sin(t * 14 + k)) * 0.08; });
    wreck.visible = demo; if (demo) { const sw = si === 2 ? Math.sin((t - T0(2)) * 2.6) * 0.9 : Math.sin(t * 1.2) * 0.25; swing.rotation.z = sw; wreck.position.z = 40 + (si === 4 ? 40 * prog(t, wTwist, 2.4, ease.in) : 0); }
    { const top = si === 2 ? prog(t, wLot - 0.2, 0.9, ease.in) : 0; bridgeP.rotation.z = top * 1.45; bridgeP.visible = si <= 3 || si >= 4; if (si === 3 || (si === 4 && t < wTwist)) bridgeP.rotation.z = 1.45; if (si === 4 && t >= wTwist) bridgeP.rotation.z = 1.45 * (1 - prog(t, wTwist, 1.2, ease.out)); }
    dust.forEach(p => { p.m.visible = si === 2 && t > wLot; if (!p.m.visible) return; const u = clamp((t - wLot) / 1.6); p.m.position.set(44 + p.ox * (0.4 + u), 1 + u * 6 + p.ph * 3, 22 + p.oz * (0.4 + u)); p.m.scale.setScalar(0.5 + u * 2.4); p.m.material.opacity = 0.8 * (1 - u * 0.6); });
    coinG.visible = si === 3;
    if (si === 3) { coinsA.forEach((c, k) => { const a = wKnock - 0.3 + k * 0.045; c.visible = t > a; c.position.y = 0.25 + k * 0.52 + (t < a + 0.25 ? (1 - (t - a) / 0.25) * 6 : 0); });
      coinsB.forEach((c, k) => { const a = wKeeping - 0.5 + k * 0.06; c.visible = t > a; c.position.y = 0.25 + k * 0.52 + (t < a + 0.25 ? (1 - (t - a) / 0.25) * 6 : 0); }); }
    gates.forEach((g, k) => { const o = si >= 4 ? (si === 4 ? prog(t, wKeep, 1.0, ease.out) : 1) : 0; g.rotation.y = (k ? -1 : 1) * o * 1.7; });

    // --- visitors from S4 on ---
    const vis = si >= 4 && si !== 5 && si !== 10;
    visitors.forEach((p, k) => { p.visible = vis; if (!vis) return; const u = p.userData;
      if (si === 4) { const s = clamp((t - wKeep + 0.3 - k * 0.08) * 3.2, -10, 60); p.position.set(-6 + (k % 6) * 2.2, 0.03, 112 - s); p.rotation.y = Math.PI / 2; p.userData.walk(t, true, 7); return; }
      const L = 140, s = (((t * 1.3 + k * 11.3) % L) + L) % L; const dirn = k % 2 ? 1 : -1;
      if (u.lane === 0) { p.position.set(-6 + (k % 3) * 1.4, 0.03, 120 - s * dirn * 0.6 - (dirn < 0 ? 84 : 0)); p.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else if (u.lane === 1) { p.position.set(-70 + s * 1.0 * (dirn > 0 ? 1 : -1) + (dirn > 0 ? 0 : 140), 0.03, 58.5 + (k % 3) * 1.3); p.rotation.y = dirn > 0 ? 0 : Math.PI; }
      else if (u.lane === 2) { p.position.set(-30 + s * 0.5 * (dirn > 0 ? 1 : -1) + (dirn > 0 ? 0 : 70), 0.9, 12 + (k % 4) * 4); p.rotation.y = dirn > 0 ? 0 : Math.PI; }
      else { p.position.set(64 + s * 0.6 * (dirn > 0 ? 1 : -1) + (dirn > 0 ? 0 : 84), 0.03, 20 + (k % 3) * 1.3); p.rotation.y = dirn > 0 ? 0 : Math.PI; }
      if (si === 14 && Math.hypot(p.position.x - GG.x, p.position.z - GG.z) < 6) p.visible = false;
      p.userData.walk(t, true, 7); });
    bikes.forEach((b, k) => { b.visible = vis && si !== 14; if (!b.visible) return; const L = 300, s = (((t * 6 + k * 50) % L) + L) % L - 150; b.position.set(s * (k % 2 ? 1 : -1), 0.03, 60 + (k % 2) * 1.6 - 3); b.rotation.y = k % 2 ? 0 : Math.PI; b.children.filter(c => c.geometry && c.geometry.type === 'TorusGeometry').forEach(w => (w.rotation.z = -t * 8)); });

    // --- S5–S6: polluted ground, blocks into the bunker, plants ---
    const toxShow = si <= 6;
    const clean = si === 6 ? prog(t, wPlants - 0.2, 1.6) : si > 6 ? 1 : 0;
    toxMat.opacity = 1 - clean; toxPlane.visible = clean < 0.999;
    warn.forEach((m, k) => { m.visible = si === 5 || (si === 6 && t < wPlants); m.material.emissiveIntensity = 0.6 + 0.8 * Math.abs(Math.sin(t * 4 + k)); m.scale.setScalar(1 + 0.3 * Math.abs(Math.sin(t * 4 + k))); });
    toxBlocks.forEach((m, k) => { const a = wWorst - 0.1 + k * 0.12; const f = si === 6 ? prog(t, a, 0.7, ease.inOut) : si > 6 ? 1 : 0; m.visible = (si >= 5 && si <= 6) || (si > 6 && false); const A = m.userData.a, B = m.userData.b; m.position.copy(A).lerp(B, f); m.position.y += Math.sin(f * Math.PI) * 14; m.rotation.set(f * 3, f * 2, 0); if (si < 5) m.visible = false; });
    { const sl = si === 6 ? prog(t, wBunkers6 + 0.2, 0.6, ease.out) : si > 6 ? 1 : 0; lidC.position.x = cellX(TOXC) - (1 - sl) * (CELL + 2); lidC.visible = si >= 6; }
    birches.forEach(b => { const k = si === 6 ? prog(t, wPlants - 0.2 + b.userData.d * 1.0, 0.5, ease.back) : si > 6 ? 1 : 0; b.visible = k > 0.01; b.scale.setScalar(Math.max(0.01, k)); });
    grassTufts.forEach(m => { const k = si === 6 ? prog(t, wPlants - 0.4 + m.userData.d * 1.2, 0.4, ease.back) : si > 6 ? 1 : 0; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });

    // --- S7: gardens + climbers; gardens appear in S7 and stay ---
    const gk = si === 7 ? prog(t, wGardens - 0.6, 0.6, ease.back) : si > 7 ? 1 : 0;
    gardenItems.forEach(o => { o.visible = gk > 0.01; o.scale.set(1, Math.max(0.01, gk), 1); });
    wallClimbers.forEach((p, k) => { const on7 = si >= 7 && si !== 10; p.visible = on7 && (si > 7 || t > wWalls - 0.4); p.userData.rope.visible = p.visible; const h = 1.5 + ((t * 0.7 + k * 1.3) % 7.5); p.position.y = h; p.userData.arms.forEach((a, i) => (a.rotation.z = Math.PI + Math.sin(t * 6 + i * Math.PI + k) * 0.5)); p.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 6 + i * Math.PI + k) * 0.5)); });

    // --- S8–S10: gasometer ---
    const lvl = si < 9 ? 0 : si === 9 ? lerp(0.2, WL, prog(t, wFill - 0.1, wDiving - wFill + 0.6, ease.inOut)) : WL;
    gWater.position.y = Math.max(0.2, lvl); gWater.visible = si >= 9;
    gWaterMat.opacity = under ? 0.55 : 0.85; gWaterMat.map.offset.set(t * 0.02, t * 0.015);
    gasIn.material.color.setHex(si === 8 ? 0x4a4a4a : 0x8a8a8a);
    pour.visible = si === 9 && t < wDiving + 0.8; if (pour.visible) { const top = GH + 4, bot = Math.max(0.2, lvl); pour.scale.set(1, top - bot, 1); pour.position.set(GR - 4, (top + bot) / 2, -4); }
    splash.forEach(p => { p.m.visible = pour.visible; if (!p.m.visible) return; const u = (t * 1.6 + p.ph) % 1; p.m.position.set(GR - 4 + Math.cos(p.a) * p.v * u, lvl + 3 * u - 4 * u * u + 0.3, -4 + Math.sin(p.a) * p.v * u); });
    uwG.visible = si >= 9;
    divers.forEach((d, k) => { const a = t * 0.3 + k * 2.1, r = 5 + k * 2.2; d.position.set(Math.cos(a) * r, 3 + k * 1.5 + Math.sin(t * 0.8 + k) * 0.6, Math.sin(a) * r); d.rotation.y = -a - Math.PI / 2 + Math.PI; d.userData.s.userData.walk(t, true, 5); });
    bubbles.forEach(b => { b.m.visible = under; if (!under) return; const d = divers[b.d], u = (t * 0.5 + b.ph) % 1; b.m.position.set(d.position.x + Math.sin(b.ph * 30 + t * 2) * 0.4, d.position.y + 1.2 + u * (WL - d.position.y - 1), d.position.z + Math.cos(b.ph * 30) * 0.4); b.m.scale.setScalar(0.6 + u); });
    fish.forEach((f, k) => { const a = t * 0.6 + f.ph * 6.283, r = 3 + (k % 4); f.m.position.set(-8 + Math.cos(a) * r, 2 + (k % 5) * 0.8, -10 + Math.sin(a) * r * 0.6); f.m.rotation.set(0, -a, -Math.PI / 2); });
    shafts.forEach((m, k) => { m.visible = under; m.material.opacity = 0.1 + 0.05 * Math.sin(t * 1.5 + k); });

    // --- S11–S12: canal, pipe, rain ---
    const pipeIn = k => si === 12 ? prog(t, wPipe - 0.7 + k * 0.1, 0.5, ease.out) : si > 12 ? 1 : 0;
    pipeSegs.forEach((m, k) => { const f = pipeIn(k); m.visible = si === 12; m.position.y = lerp(26, -2.9, f); });
    const cover = si === 12 ? prog(t, wUnder + 0.1, 1.0, ease.inOut) : si > 12 ? 1 : 0;
    lidStrip.visible = si === 12 && cover > 0.01; lidStrip.scale.x = Math.max(0.001, cover); lidStrip.position.x = -200 + 200 * cover;
    lid.visible = si !== 12; trenchG.visible = si === 12;
    const blueK = si === 12 ? prog(t, wRain - 0.2, 1.0) : si > 12 ? 1 : 0;
    const drain = si === 12 ? Math.sin(Math.PI * prog(t, wPipe, wRain - wPipe + 0.4, ease.inOut)) : 0;
    cWater.position.y = -1.6 - drain * 2.4; cWaterMat.color.copy(BROWN).lerp(BLUE, blueK); cWaterMat.map.offset.set(t * 0.05, 0);
    scum.forEach(p => { p.m.visible = (si === 11 || (si === 12 && blueK < 0.5)); if (!p.m.visible) return; const u = (t * 0.8 + p.ph) % 1; p.m.position.set(p.x + t * 0.8 % 4, cWater.position.y + 0.05 + Math.sin(u * Math.PI) * 0.3, p.z); p.m.scale.setScalar(0.4 + u); });
    reeds.forEach(m => { const k = si === 12 ? prog(t, wRain + m.userData.d * 0.8, 0.4, ease.back) : si > 12 ? 1 : 0; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); m.rotation.z = Math.sin(t * 2 + m.userData.d * 9) * 0.1; });
    rainI.visible = si === 12 && t > wRain - 0.5;
    if (rainI.visible) { for (let k = 0; k < RAIN; k++) { const d = rainD[k]; const y = ((d[1] - t * 30) % 40 + 40) % 40 - 4; _p.set(d[0] + camera.position.x * 0.0, y, d[2]); _m.compose(_p, _q, _s.set(1, 1, 1)); rainI.setMatrixAt(k, _m); } rainI.instanceMatrix.needsUpdate = true; }

    // --- S13+: stair climbers and deck visitors ---
    climbers.forEach((p, k) => { p.visible = si >= 13 && si !== 14 || (si === 14 && k > 3); if (!p.visible) return; const n = stairPath.length / 2; const f = (((t * 0.06 + k / climbers.length) % 1) + 1) % 1; const fi = f * n, j = Math.floor(fi), u = fi - j; const a = stairPath[j * 2], b = stairPath[j * 2 + 1]; p.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)); p.rotation.y = b[0] > a[0] ? 0 : Math.PI; p.userData.walk(t, true, 8); });
    deckPeople.forEach((p, k) => { p.visible = si >= 13; p.userData.arms[0].rotation.z = k % 2 ? -2.6 + Math.sin(t * 5 + k) * 0.3 : 0; });

    // --- Gus (S14 gag, final) ---
    gus.visible = si === 14 || si === LAST; hat.visible = lunch.visible = gus.visible;
    ranger.visible = si === 14;
    blanket.visible = si === 14 ? t > wHanded - 0.2 : si === LAST;
    if (si === 14) {
      const walkIn = prog(t, T0(14), 1.4, ease.out);
      foldWings();
      gus.scale.setScalar(GS);
      const step = walkIn < 1 ? Math.abs(Math.sin(t * 12)) * 0.12 : 0;
      // march in from the left, stop, look at the ranger; after the blanket lands, hop onto it and shrug
      const hopOn = prog(t, wInstead - 0.1, 0.45, ease.out);
      gus.position.set(lerp(GG.x - 4, GG.x - 1.0, walkIn) + 1.2 * hopOn, GG.y + step + Math.sin(hopOn * Math.PI) * 0.5, GG.z);
      const look = t > wHanded - 0.4 ? 0.35 : 0;
      gus.rotation.set(0, look + (hopOn > 0.99 ? 0.9 : 0), Math.sin(t * 12) * 0.05 * (walkIn < 1 ? 1 : 0));
      lunch.visible = t < wBlanket + 0.2;
      if (hopOn > 0.99) { unfoldWings(); gusWings.forEach(w => (w.rotation.x = (0.5 + 0.4 * Math.abs(Math.sin(t * 6))) * w.userData.side)); }
      // ranger hands the blanket: it flies out and flaps down
      ranger.userData.walk(t, false); const hand = prog(t, wHanded - 0.3, 0.4); ranger.userData.arms.forEach(a => (a.rotation.z = -1.4 * hand));
      const fly = prog(t, wHanded - 0.1, 0.9, ease.out);
      blanket.position.set(lerp(ranger.position.x - 0.5, BL.x, fly), BL.y + Math.sin(fly * Math.PI) * 1.4 + (1 - fly) * 1.1, lerp(ranger.position.z, BL.z, fly));
      blanket.rotation.set(-Math.PI / 2 + (1 - fly) * 1.2 + Math.sin(t * 9) * 0.1 * (1 - fly), 0, fly * 0.3);
      blanket.scale.setScalar(lerp(0.3, 1, fly));
    } else if (si === LAST) {
      gus.scale.setScalar(GS);
      blanket.position.copy(BL); blanket.rotation.set(-Math.PI / 2, 0, 0.3); blanket.scale.setScalar(1);
      lunch.visible = false;
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(BL.x, BL.y + 0.02 + Math.sin(k * Math.PI) * 0.4, BL.z);
      gus.rotation.set(0, gusYaw(t), 0);
      foldWings();
    }
  });

  // ---------------- camera ----------------
  const gc = new THREE.Vector3(BL.x, BL.y + 0.86 * GS, BL.z);
  const finA = t => lerp(0.35, 1.05, clamp((t - T0(LAST)) / (END - T0(LAST))));   // camera azimuth around Gus in the final shot
  function gusYaw(t) { return finA(t) - Math.PI / 2 - 0.55 + Math.sin(t * 2.0) * 0.05; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bShift, curSi === 14 && t > wShift - 0.2 && t < wHanded ? popK(t, wShift - 0.2, 0.25) : 0);
    bShift.position.copy(gus.position).addScaledVector(_u, 1.2).addScaledVector(_r, 0.3);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.75).addScaledVector(_u, 0.62);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.66, 1.95, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6 + Math.sin(t * 7.1) * A * 0.2, r.pos[2] + Math.cos(t * 1.6) * A + Math.cos(t * 5.7) * A * 0.3], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const E = ease;
  const span = (i, j) => (t) => clamp((t - T0(i)) / ((S[j + 1] ? T0(j + 1) : END) - T0(i)));
  // S0 hook: fast low sweep through the sparks along the iron runner, rising up the furnace
  dir.follow(0, (t, u) => ({ pos: seg([30, 3, 34.5], [-16, 12, 34.5], E.inOut(u)), look: seg([8, 2.0, 20], [0, 30, 0], E.inOut(u)) }), 1.3);
  // S1: crane-up over the rusty site
  dir.follow(T0(1), (t, u) => { const a = lerp(0.2, 0.75, u), Rr = lerp(80, 150, u); return { pos: [20 + Math.sin(a) * Rr, lerp(30, 95, E.inOut(u)), 30 + Math.cos(a) * Rr], look: [20, lerp(25, 10, u), 10] }; });
  // S2: low beside the bulldozers, wrecking ball, the pipe bridge topples
  dir.follow(T0(2), (t, u) => ({ pos: seg([10, 9, 100], [62, 15, 94], E.inOut(u)), look: seg([30, 4, 60], [46, 10, 30], E.inOut(u)) }));
  // S3: the coin stacks
  dir.follow(T0(3), (t, u) => ({ pos: seg([-34, 7, 112], [-38, 20, 108], E.inOut(u)), look: seg([-40, 5, 86], [-40, 13, 86], E.inOut(u)) }));
  // S4: through the open gates, crowd streams in toward the furnaces
  dir.follow(T0(4), (t, u) => ({ pos: seg([3, 2.5, 128], [2, 6, 115], E.inOut(u)), look: seg([0, 4, 100], [0, 18, 40], E.inOut(u)) }));
  // S5–S6: polluted ground, blocks fly into the bunker, plants sprout
  dir.follow(T0(5), (t, u) => { const k = span(5, 6)(t); return { pos: seg([44, 6, 112], [36, 26, 108], E.inOut(k)), look: seg([42, 1, 82], [36, 3, 62], E.inOut(k)) }; });
  // S7: down into the bunker gardens, climbers on the walls
  dir.follow(T0(7), (t, u) => ({ pos: seg([-55, 22, 64], [-20, 15, 60], E.inOut(u)), look: seg([-45, 2, 45], [-12, 3, 42], E.inOut(u)) }));
  // S8–S9: fly over the gasometer rim and look down as it fills
  dir.follow(T0(8), (t, u) => { const k = span(8, 9)(t); const p = V3(GZ.x - 46, 16, GZ.z + 34).lerp(V3(GZ.x - 12, 34, GZ.z + 14), E.out(clamp(k * 1.6))); const a = clamp((k - 0.5) * 2); p.add(V3(Math.sin(a * 0.8) * 8, 0, -a * 4)); return { pos: [p.x, p.y, p.z], look: [GZ.x + 2, lerp(6, 4, k), GZ.z - 2] }; });
  // S10: under water inside the tank
  dir.follow(T0(10), (t, u) => ({ pos: seg([GZ.x + 11, 4, GZ.z + 10], [GZ.x + 1, 5, GZ.z + 7], E.linear(u)), look: seg([GZ.x - 4, 2.5, GZ.z + 1], [GZ.x - 7, 3, GZ.z - 7], E.linear(u)) }), 0.9);
  // S11–S12: low along the canal, rising as the pipe drops in and the rain clears it
  dir.follow(T0(11), (t, u) => { const k = span(11, 12)(t); return { pos: seg([-40, 3, -72], [10, 16, -62], E.inOut(k)), look: seg([0, -1.5, -80], [30, -2, -92], E.inOut(k)) }; });
  // S13: up the stair tower to the deck
  dir.follow(T0(13), (t, u) => { const y = lerp(8, 78, E.inOut(u)); return { pos: [ST.x + 16, y, ST.z + 18], look: [ST.x - 2, y - lerp(2, 8, u), ST.z] }; });
  // S14: Gus gag, close
  dir.follow(T0(14), (t, u) => { const a = lerp(0.15, -0.2, u), d = lerp(4.0, 3.3, u); const c = V3(GG.x + 0.3, GG.y + 0.6, GG.z); return { pos: [c.x + Math.sin(a) * d, c.y + 0.5, c.z + Math.cos(a) * d], look: [c.x, c.y, c.z] }; }, 0.5);
  // S15: night light show orbit
  dir.follow(T0(15), (t, u) => { const a = lerp(0.9, 0.2, u), Rr = lerp(90, 70, u); return { pos: [Math.sin(a) * Rr, lerp(18, 30, u), Math.cos(a) * Rr], look: [0, 30, -8] }; });
  // S16: golden-hour sweep along the promenade with families and bikes
  dir.follow(T0(16), (t, u) => ({ pos: seg([-60, 14, 80], [-20, 18, 76], E.linear(u)), look: seg([-30, 6, 50], [10, 22, 10], E.linear(u)) }));
  // TITLE: golden-hour hero orbit of the furnaces and gasometer
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(0.95, 0.45, u), Rr = lerp(170, 140, u); return { pos: [30 + Math.sin(a) * Rr, lerp(40, 30, u), Math.cos(a) * Rr], look: [30, 24, -4] }; });
  // LAST: Gus on his picnic blanket, camera gliding alongside at constant distance
  dir.follow(T0(LAST), (t, u) => {
    const a = finA(t), d = 4.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.2, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.12, -0.72) };
  }, 0.6);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wIron, wShut, w1985, w180, wBull, wCost, wTwist, wPolluted, wLocked, wGardens, wClimb, wEmpty, wMillion, w13, wBoat, wSewer, wPipe, wRain, wFun, w70, wHat, wBlanket, wColour, w1994, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wShut + 0.1, type: 'thud' }, { t: wLot, type: 'thud' }, { t: wKnock, type: 'pop' }, { t: wBunkers6 + 0.6, type: 'thud' }, { t: wPipe, type: 'thud' }, { t: wShift, type: 'pop' }, { t: wHanded, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// NEMO Science Museum, Amsterdam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): harbour (IJ) to the north = -z, city to the south = +z. A road runs north along x = 0, dives down a
// ramp (z 100 -> 56) into the tunnel portal at z = 56 and on under the water. The museum sits on top of the tunnel:
// a copper hull from z = 50 (low end, street level) rising north to a 22 m terrace and a bow leaning out over the water.
// Peninsula x in [-30, 30], z in [0, 100]; old-town canal houses on the west quay (x = -110), city east and north.
// Detached set: the roof crate cutaway at x = 420.
import { withFollow, hudPlace, aimAt, soldier, instBoxes, pavingTexture, roadTexture, panelTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  if (stage.renderer) stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150 }); sun.shadow.camera.updateProjectionMatrix();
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
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const LAST = S.length - 1, TITLE = S.length - 2;

  // ---------------- key word times ----------------
  const wAms = wAt(/amsterdam/i, 0, 1.4), wTun0 = wAt(/tunnel/i, 0, 4.0);
  const wBox = wAt(/box/i, 1, 1.6), wHarb1 = wAt(/harbo/i, 1, 2.6);
  const wUnder = wAt(/underneath/i, 2, 1.2), wDives = wAt(/dives/i, 2, 2.2), wTun2 = wAt(/tunnel/i, 2, 3.2);
  const wBlock = wAt(/block/i, 3, 1.2), wPiles = wAt(/piles/i, 3, 3.0);
  const wTwist = wAt(/twist/i, 4, 0.5), wPiano = wAt(/piano/i, 4, 1.6), wFollow = wAt(/follows/i, 4, 2.2), wRamp = wAt(/ramp/i, 4, 2.6);
  const wDown = wAt(/down/i, 5, 1.0), wUp = wAt(/^up/i, 5, 2.2), wOpp = wAt(/opposite/i, 5, 3.2);
  const w1997 = wAt(/1997|nineteen/i, 6, 0.8), wBow = wAt(/bow/i, 6, 2.6), wShip = wAt(/ship/i, 6, 3.4);
  const wBlank = wAt(/blank/i, 7, 0.9), wGrim = wAt(/grim/i, 7, 2.0);
  const wFix = wAt(/fix/i, 8, 0.4), wCopper = wAt(/copper/i, 8, 1.6), wGreen = wAt(/green/i, 8, 2.3), wTough = wAt(/tough/i, 8, 2.9);
  const wFun = wAt(/fun/i, 9, 0.5), wRoof9 = wAt(/roof/i, 9, 1.6), wSquare = wAt(/square/i, 9, 3.2);
  const wSteps = wAt(/steps/i, 10, 0.4), wFree = wAt(/free/i, 10, 2.8);
  const w22 = wAt(/22|twenty/i, 11, 1.0), wHigh = wAt(/highest/i, 11, 2.0);
  const wFlat = wAt(/flat/i, 12, 0.6), wView = wAt(/view/i, 12, 1.9);
  const wGus = wAt(/gus/i, 13, 0.1), wMount = wAt(/mountaineer/i, 13, 1.6), wPlants = wAt(/plants/i, 13, 2.6), wFlag = wAt(/flag/i, 13, 3.0), wSummit = wAt(/summit/i, 13, 3.6), wTod = wAt(/toddler/i, 13, 4.4), wPast = wAt(/past/i, 13, 5.2);
  const wGreen14 = wAt(/green/i, 14, 1.0), w75 = wAt(/75|seventy/i, 14, 2.2);
  const wRain = wAt(/rain/i, 15, 0.2), wCrate = wAt(/crate/i, 15, 1.4), wThirsty = wAt(/thirsty/i, 15, 2.6), wLower = wAt(/lower/i, 15, 3.2);
  const wFin = wAt(/finale/i, 16, 0.6), w300 = wAt(/300|three/i, 16, 1.4), wYear = wAt(/year/i, 16, 3.4);

  // ---------------- textures ----------------
  const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const R0 = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  const harbourTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = R0(31);
    g.fillStyle = '#3f6f86'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(20,60,80,${0.15 + R() * 0.2})`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 20 + R() * 40, 6 + R() * 10, 0, 0, 6.3); g.fill(); }
    g.strokeStyle = 'rgba(220,240,250,0.55)'; g.lineWidth = 2;
    for (let k = 0; k < 120; k++) { const x = R() * 256, y = R() * 256, r = 4 + R() * 12; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y - 3, x + r, y); g.stroke(); }
    return mkTex(c); })();
  // canal-house facade: windows on a mid-grey base (tinted per instance)
  const facadeTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) { const x = 10 + k * 40, y = 14 + r * 48; g.fillStyle = '#f4f4f0'; g.fillRect(x - 3, y - 3, 30, 38); g.fillStyle = '#2c3440'; g.fillRect(x, y, 24, 32); g.fillStyle = '#f4f4f0'; g.fillRect(x + 11, y, 2, 32); g.fillRect(x, y + 14, 24, 2); }
    return mkTex(c); })();
  const copperTex = panelTexture('#8fd2bc', 'rgba(40,90,80,0.5)', 4, 3, 11);
  const crateTex = panelTexture('#9fd6ee', 'rgba(255,255,255,0.9)', 6, 3, 2);

  // ---------------- materials ----------------
  const pavTex = pavingTexture('#bdb6aa', 5); pavTex.repeat.set(200, 200);
  const pavMat = new THREE.MeshStandardMaterial({ map: pavTex, roughness: 0.95 });
  const quayMat = kit.mat(0x8a6a58, { unique: true });
  const roadTex = roadTexture(); roadTex.repeat.set(1, 40);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 });
  const rampTex = roadTexture(); rampTex.repeat.set(1, 8);
  const rampMat = new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.9 });
  const waterMat = new THREE.MeshStandardMaterial({ map: harbourTex, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 1 });
  harbourTex.repeat.set(120, 120);
  const concrete = kit.mat(0xb9b6ae, { unique: true });
  const wallMat = new THREE.MeshStandardMaterial({ map: panelTexture('#bdb9b0', 'rgba(70,70,70,0.6)', 3, 2, 4), roughness: 0.9 }); wallMat.map.repeat.set(12, 1);
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0d0f12 });
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: 0, depthWrite: false });
  const greyMat = new THREE.MeshStandardMaterial({ map: panelTexture('#9ea2a6', 'rgba(60,62,66,0.5)', 4, 3, 3), roughness: 0.9, transparent: true, opacity: 1 });
  const zc = { v: -45 };
  const planeG = new THREE.Plane(new THREE.Vector3(0, 0, -1), -45), planeS = new THREE.Plane(new THREE.Vector3(0, 0, 1), 45);
  const copperMat = new THREE.MeshStandardMaterial({ map: copperTex, color: 0xffffff, roughness: 0.55, metalness: 0.2, clippingPlanes: [planeG], side: THREE.DoubleSide });
  const hullGreyMat = new THREE.MeshStandardMaterial({ map: panelTexture('#a6a49e', 'rgba(70,70,70,0.55)', 4, 3, 11), roughness: 0.8, clippingPlanes: [planeS], side: THREE.DoubleSide });
  copperTex.repeat.set(1 / 5, 1 / 4);
  hullGreyMat.map.repeat.set(1 / 5, 1 / 4);
  const stepMat = new THREE.MeshStandardMaterial({ map: pavingTexture('#c9b79a', 7), roughness: 0.9 });
  stepMat.map.repeat.set(4, 1);
  const wood = kit.mat(0x9a7450);

  // ---------------- water, bed, land ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -1.2; water.receiveShadow = true; water.renderOrder = 1; scene.add(water);
  const bedMat = kit.mat(0x5a5546, { unique: true }); { const b = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), bedMat); b.rotation.x = -Math.PI / 2; b.position.y = -13; scene.add(b); }
  const land = (x0, x1, z0, z1, parent = scene) => { const g = new THREE.Group(); parent.add(g);
    kit.box(g, [x1 - x0, 4, z1 - z0], 0, [(x0 + x1) / 2, -4, (z0 + z1) / 2], { material: quayMat });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), pavMat); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2); p.receiveShadow = true; g.add(p); return g; };
  land(-500, 500, 100, 700);                 // city to the south
  land(-30, -7.2, 0, 100);                   // peninsula, west half
  const landE = land(7.2, 30, 0, 100);       // peninsula, east half (hidden in x-ray shots)
  land(-600, -110, -260, 100);               // old town, west quay
  land(115, 600, -260, 100);                 // east docks
  land(-900, 900, -1100, -330);              // north bank
  // main road (y = 0) south of the ramp
  { const r = new THREE.Mesh(new THREE.PlaneGeometry(14, 600), roadMat); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.03, 400); r.receiveShadow = true; scene.add(r); }
  // the ramp: from (z 100, y 0) down to the portal (z 56, y -5.5)
  const RZ0 = 100, RZ1 = 56, RY1 = -5.5;
  { const len = Math.hypot(RZ0 - RZ1, RY1); const r = new THREE.Mesh(new THREE.PlaneGeometry(14.4, len), rampMat); r.rotation.x = -Math.PI / 2 - Math.atan2(-RY1, RZ0 - RZ1); r.position.set(0, RY1 / 2 + 0.03, (RZ0 + RZ1) / 2); r.receiveShadow = true; scene.add(r); }
  const trenchW = kit.box(scene, [0.5, 6.6, RZ0 - RZ1], 0, [7.2, -5.8, (RZ0 + RZ1) / 2], { material: wallMat });
  kit.box(scene, [0.5, 6.6, RZ0 - RZ1], 0, [-7.2, -5.8, (RZ0 + RZ1) / 2], { material: wallMat });
  { const bl = []; for (let z = 101; z < 360; z += 2.2) for (const x of [-7.6, 7.6]) bl.push({ p: [x, 0.45, z], s: [0.22, 0.9, 0.22], c: (Math.round(z / 2.2) % 2) ? 0x7a2a22 : 0x2e3238 }); for (let z = 104; z < 360; z += 9) for (const x of [-8.8, 8.8]) bl.push({ p: [x, 0.35, z], s: [0.9, 0.7, 2.4], c: 0x6a5040 }, { p: [x, 0.85, z], s: [0.8, 0.5, 2.2], c: [0xe86a5c, 0xf2c14e, 0xb58ad6, 0x6aa84a][Math.round(z) % 4] });
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), bl, false); }
  for (const x of [7.2, -7.2]) kit.box(scene, [0.15, 0.9, RZ0 - RZ1], 0x6a6f75, [x, 0.8, (RZ0 + RZ1) / 2]);
  // portal headwall + dark tunnel mouth
  const slab = kit.box(scene, [15, 0.8, 56], 0, [0, -0.8, 28], { material: concrete });
  const mouth = kit.box(scene, [14.2, 5.6, 55.8], 0, [0, -6.2, 28], { material: blackMat });
  kit.box(scene, [16, 1.2, 0.6], 0, [0, -0.6, 56.2], { material: concrete });
  // glowing tunnel tube (x-ray shots)
  const tube = new THREE.Mesh(new THREE.BoxGeometry(15, 5.4, 470), tubeMat); tube.position.set(0, -7.4, 56 - 235); tube.renderOrder = 2; scene.add(tube);
  const tubeEdge = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.25, 470), new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: 0, depthWrite: false })); tubeEdge.position.set(0, -4.6, 56 - 235); scene.add(tubeEdge);
  // street trees + lamp posts along the road and quays (close detail for the hook)
  const rT = rng(41);
  for (let z = 104; z < 420; z += 7) for (const x of [-10, 10]) kit.tree(scene, [x + (rT() - 0.5) * 0.6, 0, z + rT() * 2], 0.8 + rT() * 0.4);
  for (let z = 60; z < 100; z += 8) for (const x of [-12, 12, -26, 26]) kit.tree(scene, [x + (rT() - 0.5), 0, z + rT() * 2], 0.7 + rT() * 0.3);
  { const posts = []; for (let z = 30; z < 420; z += 14) for (const x of [-8.4, 8.4]) { posts.push({ p: [x, 3, z], s: [0.16, 6, 0.16], c: 0x40454b }); posts.push({ p: [x * 0.92, 6, z], s: [1.4, 0.16, 0.3], c: 0x40454b }); }
    for (let z = 0; z < 100; z += 10) for (const x of [-29.4, 29.4]) posts.push({ p: [x, 0.5, z], s: [0.12, 1.0, 0.12], c: 0x2e3238 }), posts.push({ p: [x, 1.0, z + 5], s: [0.06, 0.06, 10], c: 0x2e3238 });
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), posts); }
  // bicycles parked along the road (Amsterdam detail): low bars
  { const bikes = []; const rb = rng(8); for (let z = 104; z < 300; z += 1.1) { if (rb() < 0.35) continue; for (const x of [-12.6, 12.6]) { const c = [0x222222, 0x3a5a8a, 0x8a2a2a, 0xdedede, 0x2f6a4a][Math.floor(rb() * 5)]; bikes.push({ p: [x, 0.45, z], s: [1.7, 0.08, 0.06], c }, { p: [x - 0.6, 0.35, z], s: [0.06, 0.7, 0.7], c: 0x1a1a1a }, { p: [x + 0.6, 0.35, z], s: [0.06, 0.7, 0.7], c: 0x1a1a1a }, { p: [x + 0.55, 0.9, z], s: [0.08, 0.6, 0.5], c }); } }
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), bikes, false); }

  // ---------------- canal houses + city ----------------
  const houses = [], gables = [];
  const HC = [0x8a4a3a, 0x6a3a30, 0x5a5048, 0xd8cdb8, 0x7a6a5a, 0x4a5a5a, 0x9a5a40, 0xe6dccb, 0x3e3a3a, 0xb07050];
  const row = (x, z0, z1, face, seed) => { const r = rng(seed); let z = z0; while (z < z1) { const w = 5 + r() * 2.5, h = 11 + r() * 8, d = 12, c = HC[Math.floor(r() * HC.length)];
      houses.push({ p: [x - face * d / 2, h / 2, z + w / 2], s: [d, h, w], c });
      gables.push({ p: [x - face * 0.8, h + 1.6, z + w / 2], s: [1.2, 3.2, w * 0.6], c }); gables.push({ p: [x - face * 0.8, h + 3.6, z + w / 2], s: [1.2, 0.8, w * 0.3], c: 0xf4f0e6 });
      z += w + 0.15; } };
  row(-110, -250, 96, 1, 3); row(-124, -250, 96, -1, 4); row(-150, -250, 96, 1, 5);
  row(115, -250, 96, -1, 6); row(130, -250, 96, 1, 7);
  { const hm = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.85 }); instBoxes(scene, hm, houses); instBoxes(scene, kit.mat(0xffffff, { unique: true }), gables); }
  // a row of canal houses along the south quay too (seen behind the low end)
  { const sh = [], r = rng(19); let x = -100; while (x < 100) { const w = 5 + r() * 2.5, h = 11 + r() * 8, c = HC[Math.floor(r() * HC.length)]; if (Math.abs(x) > 18) { sh.push({ p: [x + w / 2, h / 2, 128], s: [w, h, 12], c }); } x += w + 0.15; }
    instBoxes(scene, new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.85 }), sh); }
  const cityG = new THREE.Group(); scene.add(cityG);
  kit.city(cityG, [-420, 140, -20, 500], { seed: 3, minH: 10, maxH: 26, cell: 14, fill: 0.85 });
  kit.city(cityG, [20, 140, 420, 500], { seed: 5, minH: 10, maxH: 30, cell: 14, fill: 0.85 });
  kit.city(cityG, [-560, -250, -170, 90], { seed: 8, minH: 10, maxH: 24, cell: 14, fill: 0.85 });
  kit.city(cityG, [150, -250, 560, 90], { seed: 9, minH: 12, maxH: 40, cell: 16, fill: 0.8 });
  kit.city(cityG, [-700, -900, 700, -350], { seed: 12, minH: 8, maxH: 70, cell: 22, fill: 0.7 });

  // ---------------- boats ----------------
  const boats = [];
  const boat = (len, col, glass) => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [len, 1.2, 3.4], col, [0, -1.6, 0]); kit.box(g, [len * 0.96, 0.25, 3.2], 0xf1ede4, [0, -0.45, 0]);
    if (glass) kit.box(g, [len * 0.8, 1.4, 3.0], 0, [0, -0.2, 0], { material: kit.mat(0x9fcfe0, { unique: true, transparent: true, opacity: 0.7, roughness: 0.1 }) });
    else { kit.box(g, [len * 0.3, 1.4, 2.4], 0xffffff, [-len * 0.15, -0.2, 0]); kit.box(g, [0.15, 3, 0.15], 0x333333, [-len * 0.1, 1.2, 0]); }
    return g; };
  [[22, 0x2d4a6a, 1, -60, 0.0, 5], [18, 0x1f3a2a, 1, -95, 0.3, -4], [9, 0xb03a2a, 0, -48, 0.6, 3.5], [12, 0xffffff, 0, -140, 0.1, -6], [20, 0x2d4a6a, 1, -180, 0.8, 4], [8, 0xe2a33a, 0, -40, 0.45, -3]]
    .forEach(([len, c, gl, z, off, sp]) => boats.push({ g: boat(len, c, gl), z, off, sp }));
  const boatsAt = t => boats.forEach((b, i) => { const x = ((b.off * 400 + t * b.sp) % 400 + 400) % 400 - 200; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.sp > 0 ? 0 : Math.PI; b.g.rotation.z = Math.sin(t * 1.3 + i) * 0.02; });
  // a moored houseboat line along the west quay
  for (let z = -200; z < 80; z += 16) { const g = boat(13, [0x3a5a4a, 0x5a3a2a, 0x2a3a5a][Math.abs(z) % 3], 0); g.position.set(-104, 0, z); g.rotation.y = Math.PI / 2; }

  // ---------------- cars ----------------
  // path coordinate s: z = 330 - s for the north-bound (in) lane; out lane reversed
  const carY = z => (z >= RZ0 ? 0 : z >= RZ1 ? RY1 * (RZ0 - z) / (RZ0 - RZ1) : Math.max(-9, RY1 - (RZ1 - z) * 0.07));
  const carP = z => (z >= RZ0 || z < 0 ? 0 : z >= RZ1 ? Math.atan2(-RY1, RZ0 - RZ1) : 0.07);
  const cars = [];
  { const rc = rng(3); for (let k = 0; k < 34; k++) { const lane = k % 2; const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[k % 7], 0); cars.push({ c, lane, off: rc() * 420, sp: 13 + rc() * 3 }); } }
  // extra cars in the hook lane, spaced so the camera passes them
  { for (let k = 0; k < 10; k++) { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[(k + 3) % 7], 0); cars.push({ c, lane: 0, off: ((100 + k * 14) % 420), sp: 14 }); } }
  let xray = 0;
  const carsAt = t => cars.forEach(o => {
    const s = ((o.off + t * o.sp) % 420 + 420) % 420; const z = o.lane === 0 ? 330 - s : -90 + s; const x = o.lane === 0 ? -3.4 : 3.4;
    o.c.position.set(x, carY(z) + 0.05, z); const p = carP(z);
    if (o.lane === 0) o.c.rotation.set(0, Math.PI / 2, -p); else o.c.rotation.set(0, -Math.PI / 2, p);
    o.c.visible = z > 55.5 || xray > 0.05;
  });

  // ---------------- the museum ----------------
  const ZS = 50, ZT = -20, YT = 22, ZB = -34;            // low end, top of the steps, terrace height, bow tip
  const flare = y => lerp(0.7, 1.0, clamp((y + 1.2) / 25));
  const pinch = z => 1 - 0.4 * ease.smooth(clamp((-16 - z) / 18));
  const halfW = (y, z) => 18 * flare(y) * pinch(z);
  const roofY = z => (z >= ZT ? 1.2 + (ZS - z) / (ZS - ZT) * (YT - 1.2) : YT);
  const NSTEP = 35, RUN = (ZS - ZT) / NSTEP, RISE = (YT - 1.2) / NSTEP;
  const stepTop = z => (z >= ZS ? 0 : z <= ZT ? YT : 1.2 + Math.ceil((ZS - z) / RUN - 1e-6) * RISE);
  const nemo = new THREE.Group(); scene.add(nemo);
  const hullGeo = (() => {
    const pts = [[ZS, -1.2], [ZS, 1.2]];
    for (let z = ZS - 2; z > ZT; z -= 2) pts.push([z, roofY(z)]);
    pts.push([ZT, YT], [-24, YT], [-28, YT], [-29, YT + 0.4], [-31.5, YT + 1.4], [ZB, YT + 2.2], [-33.6, 19], [-32.4, 14], [-30.6, 9], [-28.4, 4], [-26.6, 0], [-26, -1.2]);
    for (let z = -20; z < ZS; z += 6) pts.push([z, -1.2]);
    const sh = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(-z, y) : sh.moveTo(-z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 36, bevelEnabled: false, steps: 1 });
    g.rotateY(Math.PI / 2); g.translate(-18, 0, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setX(i, x * flare(y) * pinch(z)); }
    g.computeVertexNormals(); return g; })();
  const hullG = new THREE.Mesh(hullGeo, copperMat); hullG.castShadow = true; hullG.receiveShadow = true; nemo.add(hullG);
  const hullS = new THREE.Mesh(hullGeo, hullGreyMat); hullS.castShadow = true; hullS.receiveShadow = true; nemo.add(hullS);
  // the steps
  const steps = [];
  for (let k = 0; k < NSTEP; k++) { const z1 = ZS - k * RUN, z0 = z1 - RUN, top = 1.2 + (k + 1) * RISE, bot = 1.2 + k * RISE - 0.7, hw = halfW(top, z0) - 0.6;
    steps.push({ p: [0, (top + bot) / 2, (z0 + z1) / 2], s: [hw * 2, top - bot, RUN] }); }
  instBoxes(nemo, stepMat, steps);
  // terrace deck + side upstands + benches
  const deckMat = new THREE.MeshStandardMaterial({ map: pavingTexture('#cbb796', 13), roughness: 0.9 }); deckMat.map.repeat.set(14, 4);
  kit.box(nemo, [halfW(YT, -24) * 2 - 1.2, 0.3, 9], 0, [0, YT - 0.2, -24.4], { material: deckMat });
  { const up = []; for (let k = 0; k < NSTEP; k++) { const z = ZS - (k + 0.5) * RUN, y = roofY(z); for (const s of [-1, 1]) up.push({ p: [s * (halfW(y, z) - 0.3), y + 0.6, z], s: [0.6, 1.4, RUN + 0.05], c: 0x6fae98 }); }
    instBoxes(nemo, new THREE.MeshStandardMaterial({ map: copperTex, color: 0xe0fff4, roughness: 0.55, metalness: 0.2 }), up); }
  const benches = new THREE.Group(); nemo.add(benches);
  for (let k = 0; k < 4; k++) kit.box(benches, [3.4, 0.5, 0.8], 0, [[-15, -10, 10, 15][k], YT, -24.2], { material: wood });
  // glass balustrade along the bow edge of the terrace
  kit.box(nemo, [halfW(YT, -28.6) * 2 - 1, 1.1, 0.08], 0, [0, YT + 0.2, -28.6], { material: kit.mat(0xcfeaf2, { unique: true, transparent: true, opacity: 0.45 }) });
  // piles under the bow (S3)
  const piles = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 14, 10), concrete); m.position.set(s * (4 + i * 2.4) * 0 + s * 12, -6, 40 - i * 13); m.castShadow = true; scene.add(m); piles.push(m); }
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 14, 10), concrete); m.position.set(-8 + i * 4, -6, -24); scene.add(m); piles.push(m); }

  // the naive box (S1–S4)
  const oldBox = new THREE.Group(); scene.add(oldBox);
  kit.box(oldBox, [34, 14, 76], 0, [0, 0, 12], { material: greyMat });
  kit.box(oldBox, [6, 5, 0.4], 0x30343a, [0, 0, 50.2]);

  // guide lines (S4–S5): ramp/tunnel line (down) and roof line (up)
  const lineMat = kit.mat(0xff7a3d, { unique: true }), upMat = kit.mat(0xffd24a, { unique: true });
  const lnA = kit.rod(scene, [19, 0.2, RZ0], [19, RY1 + 0.2, RZ1], 0.35, 0xff7a3d), lnB = kit.rod(scene, [19, RY1 + 0.2, RZ1], [19, -9, 0], 0.35, 0xff7a3d), lnC = kit.rod(scene, [19, -9, 0], [19, -9, -40], 0.35, 0xff7a3d);
  const lnU = kit.rod(scene, [21, 2.2, ZS], [21, YT + 1, ZT], 0.45, 0xffd24a);
  const arrD = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 10), lineMat); scene.add(arrD);
  const arrU = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, 10), upMat); scene.add(arrU);
  // dimension line for 22 m (S11)
  const dim = kit.rod(scene, [21, -1.2, -27], [21, YT, -27], 0.3, 0xffd24a);
  const dimEnds = [kit.box(scene, [2.4, 0.3, 0.3], 0xffd24a, [21, -1.35, -27]), kit.box(scene, [2.4, 0.3, 0.3], 0xffd24a, [21, YT - 0.15, -27])];

  // ---------------- roof plants (S14 on) ----------------
  const plantList = [];
  { const rp = rng(77); const PC = [0x4f8a3a, 0x6aa84a, 0x3e6e2e, 0x88b85a, 0xb58ad6, 0xf2c14e, 0x5d9a4a, 0xe88aa0];
    for (let k = 0; k < NSTEP; k++) { const z = ZS - (k + 0.5) * RUN, y = 1.2 + (k + 1) * RISE; for (const s of [-1, 1]) { const hw = halfW(y, z) - 1.0;
      for (let j = 0; j < 3; j++) { const dry = k / NSTEP; plantList.push({ x: s * (hw - 0.4 - j * 1.1 - rp() * 0.3), y, z: z + (rp() - 0.5) * RUN * 0.7, r: lerp(0.95, 0.45, dry) * (0.7 + rp() * 0.5), c: PC[Math.floor(rp() * PC.length)], d: rp() }); } } }
    for (let j = 0; j < 30; j++) { const s = j % 2 ? 1 : -1; plantList.push({ x: s * (5 + rp() * 9), y: YT, z: -26.5 + rp() * 1.2, r: 0.6 + rp() * 0.4, c: PC[Math.floor(rp() * PC.length)], d: rp() }); } }
  const plantMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff, { unique: true }), plantList.length);
  plantList.forEach((p, i) => plantMesh.setColorAt(i, new THREE.Color(p.c))); plantMesh.instanceColor.needsUpdate = true; plantMesh.castShadow = true; nemo.add(plantMesh);
  const _d = new THREE.Object3D();
  const plantsAt = (t, k0) => { plantList.forEach((p, i) => { const k = typeof k0 === 'number' ? k0 : k0(p); const sc = Math.max(0.001, p.r * k); _d.position.set(p.x, p.y + sc * 0.6, p.z); _d.rotation.set(0, p.d * 6, 0); _d.scale.set(sc, sc * (1.1 + Math.sin(t * 2 + p.d * 9) * 0.04), sc); _d.updateMatrix(); plantMesh.setMatrixAt(i, _d.matrix); }); plantMesh.instanceMatrix.needsUpdate = true; };

  // ---------------- crate cutaway set (S15, x = 420) ----------------
  const CX = 1600, crateG = new THREE.Group(); crateG.position.set(CX, 0, 0); scene.add(crateG);
  const NC = 5, CT = 4.2, CR = 1.8;    // tread, rise
  const crateWater = [], cratePlants = [];
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), kit.mat(0x7fb35a, { unique: true })); g.rotation.x = -Math.PI / 2; g.position.y = -0.02; crateG.add(g); }
  for (let k = 0; k < 14; k++) kit.tree(crateG, [-40 + k * 7, 0, -26 - (k % 3) * 5], 1.6);
  const cMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.3, transparent: true, opacity: 0.55, depthWrite: false });
  for (let k = 0; k < NC; k++) { // k = 0 highest (left), stepping down to the right
    const x0 = -NC * CT / 2 + k * CT, top = (NC - k) * CR;
    kit.box(crateG, [CT, top - 1.3, 6], 0, [x0 + CT / 2, 0, -1], { material: hullGreyMat.clone() }).material.clippingPlanes = [];
    kit.box(crateG, [CT - 0.2, 0.08, 6], 0x3a3f47, [x0 + CT / 2, top - 1.3, -1]);
    const cr = new THREE.Mesh(new THREE.BoxGeometry(CT - 0.2, 0.75, 6), cMat); cr.position.set(x0 + CT / 2, top - 0.9, -1); cr.renderOrder = 3; crateG.add(cr);
    const wm = new THREE.Mesh(new THREE.BoxGeometry(CT - 0.3, 1, 5.9), new THREE.MeshStandardMaterial({ color: 0x2f8fd6, roughness: 0.2, transparent: true, opacity: 0.85 })); wm.position.set(x0 + CT / 2, top - 1.25, -1); crateG.add(wm); crateWater.push({ m: wm, base: top - 1.25 });
    kit.box(crateG, [CT - 0.2, 0.45, 6], 0x6b4a2c, [x0 + CT / 2, top - 0.5, -1]);
    for (let j = 0; j < 4; j++) { const r = lerp(0.28, 0.85, k / (NC - 1)) * (0.8 + 0.2 * Math.sin(j * 3 + k)); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat([0x88a87a, 0x6aa84a, 0x4f8a3a, 0x3e7e2e][Math.min(3, Math.floor(k / 1.3))])); m.scale.set(r, r * 1.2, r); m.position.set(x0 + 0.6 + j * 1.0, top + r * 0.8, -1 + Math.sin(j * 2.3) * 1.2); m.castShadow = true; crateG.add(m); cratePlants.push(m); }
  }
  const drops = [];
  { const dm = new THREE.MeshStandardMaterial({ color: 0x5ab8ff, roughness: 0.1, emissive: 0x1a4a7a }); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), dm); crateG.add(m); drops.push(m); } }
  const rain = [];
  { const rm = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.8 }); const rr = rng(5); for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), rm); crateG.add(m); rain.push({ m, x: (rr() - 0.5) * 30, z: -4 + rr() * 15, ph: rr() }); } }

  // ---------------- people ----------------
  const CLOTH = [0x2e3440, 0xf4efe4, 0x5a7a9a, 0x3e5a7a, 0xc0563f, 0x6a8a5a, 0xe6dcc6, 0x44506a, 0xe2a33a, 0x8a6ab0];
  const SKIN = [0xe8c4a0, 0xd9a77a, 0xc89a72, 0xf0d0b0, 0x8a5a3a];
  const NP = 80, folk = [];
  for (let n = 0; n < NP; n++) { const w = soldier(kit, scene, [0, 0, 0], CLOTH[n % CLOTH.length], n * 0.9, { hat: false, pants: CLOTH[(n * 3 + 1) % CLOTH.length], skin: SKIN[n % SKIN.length] }); w.visible = false; folk.push(w); }
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };
  const put = (w, x, z, head, walking, t, y = 0, sp = 7) => { w.visible = true; w.scale.setScalar(1); w.position.set(x, y, z); w.rotation.y = head; resetPose(w.userData); w.userData.walk(t, walking, sp); };
  const RF = rng(99), FR = Array.from({ length: NP }, () => [RF(), RF(), RF(), RF()]);
  // toddler with an ice cream (S13)
  const tod = soldier(kit, scene, [0, 0, 0], 0xe88aa0, 1.3, { hat: false, pants: 0x3e5a7a, skin: 0xf0d0b0 }); tod.visible = false;
  { const arm = tod.userData.arms[0]; const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 8), kit.mat(0xd9a45a)); c.rotation.z = Math.PI; c.position.set(0, -0.62, 0); arm.add(c); const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), kit.mat(0xfbe3ef)); s.position.set(0, -0.45, 0); arm.add(s); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;
  const gHead = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.x - 0.68) < 0.01);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const pack = new THREE.Group(); gus.add(pack);
  kit.box(pack, [0.5, 0.5, 0.62], 0x8a5a2c, [-0.25, 0.85, 0]); kit.box(pack, [0.36, 0.14, 0.66], 0x5a3a1c, [-0.25, 1.32, 0]);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 14), kit.mat(0xf2b632)); coil.position.set(-0.52, 1.0, 0); coil.rotation.y = Math.PI / 2; pack.add(coil);
  const flag = new THREE.Group(); scene.add(flag);
  kit.box(flag, [0.05, 1.3, 0.05], 0x5a3a1c, [0, 0, 0]); kit.box(flag, [0.04, 0.4, 0.6], 0xf2c14e, [0, 0.9, 0.32]);
  const gulls = [];
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.7, 0.2, 0.22], 0xf6f6f2, [0, -0.1, 0]); kit.box(g, [0.2, 0.08, 0.2], 0xf2b632, [0.42, -0.04, 0]); const ws = []; for (const sd of [1, -1]) { const pv = new THREE.Group(); pv.position.set(0, 0.05, 0.1 * sd); g.add(pv); kit.box(pv, [0.35, 0.04, 0.9], 0xdfe3e6, [0, 0, 0.45 * sd]); pv.userData.sd = sd; ws.push(pv); } g.visible = false; gulls.push({ g, ws, ph: i * 0.37, r: 9 + (i % 4) * 3.5, h: 3 + (i % 3) * 2.2, sp: 0.35 + (i % 3) * 0.08 }); }
  const GS = 0.5, GSF = 0.55;
  const GX = 9.5;                                      // S13: Gus climbs the steps on this line
  const GF = new THREE.Vector3(0, YT + 0.05, -23.4); // LAST: Gus on the terrace
  const bHmph = kit.bubble(scene, 'Hmph.', [0, 0, 0], 0.5); bHmph.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.36); bNext.visible = false;

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 1.05, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' }, GREEN = { color: '#b8f5c8' };
  const UP = 1.05, LO = 0.6;
  H('AMSTERDAM', 0.15, wTun0 - 0.2, UP, 1.15, 0, GOLD);
  H('ROAD TUNNEL', wTun0 - 0.2, T0(1), UP, 1.05);
  H('PLAIN BOX', wBox - 0.1, T0(2), UP, 1.1);
  H('TUNNEL', wTun2 - 0.3, T0(3), UP, 1.15, 0, BLUE);
  H("DON'T BLOCK", wBlock - 0.1, wPiles - 0.1, UP, 1.05, 0, RED);
  H('PILES', wPiles - 0.1, T0(4), UP, 1.15, 0, GOLD);
  H('FOLLOW THE RAMP', wFollow - 0.1, T0(5), UP, 0.9, 0, GOLD);
  H('ROAD DOWN', wDown - 0.1, T0(6), LO, 0.95, 0, { color: '#ffb48a' });
  H('BUILDING UP', wUp - 0.1, T0(6), UP, 0.95, 0, GOLD);
  H('1997', w1997 - 0.1, wBow - 0.1, UP, 1.3, 0, GOLD);
  H("SHIP'S BOW", wBow - 0.1, T0(7), UP, 1.1);
  H('GRIM', wGrim - 0.15, T0(8), UP, 1.25, 0, RED);
  H('GREEN COPPER', wCopper - 0.1, T0(9), UP, 1.0, 0, GREEN);
  H('ROOF = SQUARE', wSquare - 0.3, T0(10), UP, 0.95, 0, GOLD);
  H('FREE', wFree - 0.1, T0(11), UP, 1.3, 0, BLUE);
  H('22 M', w22 - 0.1, T0(12), UP, 1.3, 0, GOLD);
  H('HIGHEST SQUARE', wHigh - 0.1, T0(12), LO, 0.85);
  H('FLAT CITY', wFlat - 0.1, T0(13), UP, 1.1);
  H('75+ PLANTS', w75 - 0.1, T0(15), UP, 1.15, 0, GREEN);
  H('CRATE TO CRATE', wCrate - 0.1, T0(16), UP, 0.9, 0, BLUE);
  H('300,000', w300 - 0.1, T0(TITLE), UP, 1.25, 0, GOLD);
  H('IN ONE YEAR', wYear - 0.2, T0(TITLE), LO, 0.95);
  H('NEMO, AMSTERDAM', T0(TITLE) + 0.3, T0(LAST), UP, 0.95, 0, GOLD);
  H('SCIENCE MUSEUM', T0(TITLE) + 0.6, T0(LAST), LO, 0.8);

  // ---------------- per-frame update ----------------
  let curSi = 0;
  on(t => {
    const si = sidx(t); curSi = si;
    xray = si === 2 ? prog(t, wUnder - 0.4, 0.8) : (si === 4 || si === 5) ? 1 : 0;
    carsAt(t); boatsAt(t);
    harbourTex.offset.set(t * 0.012, t * 0.02);
    setGolden(si >= TITLE ? prog(t, T0(TITLE) - 0.2, 0.8) : 0);
    // x-ray: see-through water, glowing tube, hide the near peninsula half
    waterMat.opacity = 1 - 0.8 * xray; bedMat.color.setHex(xray > 0.05 ? 0x1c2836 : 0x5a5546); waterMat.depthWrite = xray < 0.05;
    tubeMat.opacity = 0.75 * xray; tubeEdge.material.opacity = 0.8 * xray;
    landE.visible = trenchW.visible = !(si === 4 || si === 5); mouth.visible = slab.visible = xray < 0.5;
    // naive box
    const drop = si === 1 ? ease.in(clamp((t - (wBox - 0.45)) / 0.45)) : 1;
    const lift = si === 3 ? prog(t, wPiles - 0.2, 0.6) : 0;
    const shrink = si === 4 ? prog(t, wFollow - 0.3, 1.2) : 0;
    oldBox.visible = si >= 1 && si <= 4 && shrink < 0.99 && !(si === 1 && t < wBox - 0.45);
    oldBox.position.y = (1 - drop) * 40 + lift * 5; oldBox.scale.set(1, Math.max(0.01, 1 - shrink), 1);
    greyMat.opacity = si === 2 ? 1 - 0.7 * xray : 1;
    piles.forEach((p, i) => { const k = si === 3 ? prog(t, wBlock + 0.1 + i * 0.07, 0.35, ease.in) : 0; p.visible = si === 3 && k > 0; p.position.y = lerp(16, -2, k); });
    // the hull
    const grow = si < 4 ? 0 : si === 4 ? prog(t, wFollow - 0.2, 1.4, ease.out) : 1;
    nemo.visible = grow > 0.01; nemo.scale.set(1, Math.max(0.01, grow), 1);
    zc.v = si < 8 ? -45 : si === 8 ? lerp(-45, 60, prog(t, wCopper - 0.3, 2.0, ease.inOut)) : 60;
    planeG.constant = zc.v; planeS.constant = -zc.v;
    // guide lines + arrows (S4–S5)
    const kA = si === 4 ? prog(t, wRamp - 0.5, 0.9) : si === 5 ? 1 : 0;
    kit.growRod(lnA, clamp(kA * 3)); kit.growRod(lnB, clamp(kA * 3 - 1)); kit.growRod(lnC, clamp(kA * 3 - 2));
    const kU = si === 5 ? prog(t, wUp - 0.5, 0.9) : 0; kit.growRod(lnU, kU);
    arrD.visible = si === 5; arrD.position.set(19, -9, -42); arrD.rotation.set(-Math.PI / 2, 0, 0);
    arrU.visible = kU > 0.95; arrU.position.set(21, YT + 1.6, ZT - 1.0); arrU.rotation.set(-Math.PI / 2 + Math.atan2(YT - 1.2, ZS - ZT) * -1 + 0, 0, 0);
    arrU.rotation.set(-(Math.PI / 2 - Math.atan2(YT - 1.2, ZS - ZT)), 0, 0);
    // 22 m dimension
    const kd = si === 11 ? prog(t, w22 - 0.6, 0.8, ease.out) : 0; kit.growRod(dim, kd); dimEnds.forEach(e => (e.visible = kd > 0.02));
    // plants
    if (si < 14) plantMesh.visible = false;
    else { plantMesh.visible = true; if (si === 14) plantsAt(t, p => prog(t, wGreen14 - 0.4 + p.d * 1.4 + 0.0, 0.5, ease.back)); else plantsAt(t, 1); }
    // crate set
    crateG.visible = si === 15;
    if (si === 15) {
      crateWater.forEach((c, k) => { const f = prog(t, wRain + 0.2 + k * 0.55, 0.8); c.m.scale.y = Math.max(0.02, 0.1 + 0.55 * f); c.m.position.y = c.base - 0.35 + 0.5 * Math.max(0.02, 0.1 + 0.55 * f) / 2 + 0.25; });
      drops.forEach((m, i) => { const k = i % (NC - 1), ph = ((t - T0(15)) * 0.9 + i / drops.length * 3) % 1; const x0 = -NC * CT / 2 + (k + 1) * CT - 0.15, top = (NC - k) * CR;
        const x = x0 + ph * 0.8, y = top - 0.9 - ph * ph * CR; m.position.set(x, y, 2.1 + ((i * 7) % 5) * 0.2 - 0.5); m.visible = t > wCrate - 0.6; });
      rain.forEach(r => { const ph = ((t * 1.6 + r.ph) % 1); r.m.position.set(r.x, 16 - ph * 15, r.z); });
      cratePlants.forEach((m, i) => (m.rotation.y = Math.sin(t * 2 + i) * 0.15));
    }

    // --- people ---
    folk.forEach(w => (w.visible = false)); tod.visible = false;
    const F = i => folk[i];
    if (si === 0 || si === 1 || si === 3 || si === 7) {
      // pedestrians on the pavements and quays
      for (let i = 0; i < 44; i++) { const [a, b, c] = FR[i], dirn = i % 2 ? 1 : -1;
        if (i < 28) { const x = (i % 4 < 2 ? -11.6 : 11.6) + (c - 0.5) * 0.8, z = 100 + ((a * 260 + t * 1.4 * dirn) % 260 + 260) % 260; put(F(i), x, z, dirn > 0 ? -Math.PI / 2 : Math.PI / 2, true, t); }
        else { const x = (i % 2 ? -21 : 21) + (c - 0.5) * 6, z = 2 + ((a * 96 + t * 1.3 * dirn) % 96 + 96) % 96; put(F(i), x, z, dirn > 0 ? -Math.PI / 2 : Math.PI / 2, true, t); } }
    } else if (si === 9 || si === 10 || si === 16) {
      // people walking up the steps (S16: time-lapse swarm)
      const n = si === 9 ? 22 : si === 10 ? 50 : 78, spd = si === 16 ? 6.5 : 1.25;
      for (let i = 0; i < n; i++) { const [a, b, c, d] = FR[i]; const dn = i % 5 === 0 ? -1 : 1;
        const L = ZS + 6 - ZT; const s = ((a * L + (t - T0(9)) * spd * (0.8 + 0.4 * b) * dn) % L + L) % L; const z = ZS + 6 - s;
        const x = (c - 0.5) * 2 * (halfW(roofY(z), z) - 2.2); const y = stepTop(z);
        put(F(i), x, z, dn > 0 ? Math.PI / 2 : -Math.PI / 2, true, t * (si === 16 ? 3 : 1), y, 7); }
      if (si === 16) for (let i = 0; i < 0; i++);
    } else if (si === 11 || si === 12 || si === TITLE) {
      // people on the terrace and the upper steps, a few at the balustrade
      for (let i = 0; i < 26; i++) { const [a, b, c] = FR[i]; const x = -13 + a * 26, z = i < 12 ? -27.7 : -20.4 - b * 0.6; const walking = i >= 12;
        put(F(i), walking ? x + Math.sin(t * 0.4 + i) * 2 : x, z, i < 12 ? Math.PI / 2 : (i % 2 ? 0 : Math.PI), walking, t, YT);
        if (!walking) { F(i).userData.arms[0].rotation.z = i % 3 === 0 ? -2.3 + Math.sin(t * 3 + i) * 0.2 : 0; } }
      for (let i = 26; i < 50; i++) { const [a, b, c] = FR[i]; const L = ZS - ZT; const s = ((a * L + t * 1.2) % L + L) % L; const z = ZS - s; put(F(i), (c - 0.5) * 2 * (halfW(roofY(z), z) - 2.4), z, Math.PI / 2, true, t, stepTop(z)); }
    } else if (si === 13) {
      // a few people on the terrace; the toddler strolls past Gus
      for (let i = 0; i < 6; i++) { const [a] = FR[i]; put(F(i), -12 + a * 10, -27.6, Math.PI / 2, false, t, YT); }
      const k = clamp((t - (wTod - 1.0)) / 3.0); if (t > wTod - 1.0) { tod.visible = true; tod.position.set(lerp(GX - 5, GX + 4, k), YT, ZT - 2.4); tod.rotation.y = 0; tod.scale.setScalar(0.56); resetPose(tod.userData); tod.userData.walk(t, true, 9); tod.userData.arms[0].rotation.z = 1.25; }
    } else if (si === LAST) {
      for (let i = 0; i < 10; i++) { const [a, b] = FR[i]; const x = (i % 2 ? 1 : -1) * (3.8 + a * 9), z = -20.6 - b * 1.8; put(F(i), x + Math.sin(t * 0.7 + i) * 1.6, z, i % 2 ? 0 : Math.PI, true, t, YT); }
      for (let i = 10; i < 40; i++) { const [a, b, c] = FR[i]; const L = ZS - ZT; const s2 = ((a * L + t * 1.3) % L + L) % L; const z = ZT + s2; if (z < ZT + 3) continue; put(F(i), (c - 0.5) * 2 * (halfW(roofY(z), z) - 2.4), z, i % 3 ? -Math.PI / 2 : Math.PI / 2, true, t, stepTop(z)); }
    }

    // --- Gus ---
    gulls.forEach((o, i) => { o.g.visible = si === LAST || si === 12; if (!o.g.visible) return; const a = (i % 2 ? 1 : -1) * (t * o.sp) + o.ph * 6; const cx = si === LAST ? GF.x : 0, cz = si === LAST ? GF.z + 14 : -60;
      o.g.position.set(cx + Math.cos(a) * o.r * 1.4, YT + o.h + Math.sin(t * 1.5 + i) * 0.4, cz + Math.sin(a) * o.r * 0.6); o.g.rotation.y = Math.atan2(-Math.cos(a) * (i % 2 ? 1 : -1) * 0.6, -Math.sin(a) * (i % 2 ? 1 : -1) * 1.4); o.ws.forEach(w => (w.rotation.x = Math.sin(t * 9 + i) * 0.7 * w.userData.sd)); });
    gus.visible = si === 13 || si === LAST; flag.visible = si === 13;
    pack.visible = si === 13;
    if (gHead) gHead.rotation.set(0, 0, 0);
    if (si === 13) {
      // determined hops up the steps, one step per hop, then a flag at the summit
      const tA = T0(13) + 0.1, tStop = wPlants - 0.25, hop = 0.36;
      const tt = Math.min(t, tStop) - tA, n = Math.floor(tt / hop), f = (tt % hop) / hop;
      const k0 = 22, nH = Math.max(1, Math.floor((tStop - tA) / hop)); const kk = Math.min(NSTEP - k0, n);
      const k = k0 + kk, zA = ZS - (k + 0.5) * RUN, zB = ZS - (k + 1.5) * RUN;
      const done = t >= tStop || k >= NSTEP - 1;
      let gz, gy;
      if (!done) { const e = ease.inOut(f); gz = lerp(zA, zB, e); gy = lerp(1.2 + (k + 1) * RISE, 1.2 + (k + 2) * RISE, e) + Math.sin(Math.PI * f) * 0.35; }
      else { gz = ZT - 0.9; gy = YT; }
      gus.position.set(GX, gy + 0.02, gz); gus.scale.setScalar(GS);
      gus.rotation.set(0, Math.PI / 2, done ? 0 : -0.25 + Math.sin(Math.PI * f) * 0.1);
      foldWings();
      if (done && t > wTod - 0.3) gus.rotation.y = Math.PI / 2 + prog(t, wTod - 0.3, 0.4) * 1.2;  // turns to watch the toddler
      if (t > wPast + 0.2 && gHead) gHead.rotation.z = 0.15;
      // flag: on his back while climbing, planted beside him at "flag"
      const pl = prog(t, wFlag - 0.15, 0.3, ease.out);
      if (t < wFlag - 0.15) { gus.updateMatrixWorld(); const p = new THREE.Vector3(-0.3, 1.2, 0.15).applyMatrix4(gus.matrixWorld); flag.position.copy(p); flag.rotation.set(0, Math.PI / 2, 0.25); flag.scale.setScalar(0.5); }
      else { flag.position.set(GX - 0.5, YT + lerp(0.9, 0.5, pl), ZT - 0.9 + 0.1); flag.rotation.set(0, Math.PI / 2 + Math.sin(t * 6) * 0.08, 0); flag.scale.setScalar(lerp(0.5, 0.75, pl)); }
    } else if (si === LAST) {
      gus.position.copy(GF); gus.scale.setScalar(GSF); foldWings(); gus.rotation.z = 0; gus.rotation.x = 0;
      if (gHead) gHead.rotation.z = Math.sin(t * 2.2) * 0.1;
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bHmph, curSi === 13 && t > wPast + 0.1 ? popK(t, wPast + 0.1, 0.25) : 0);
    bHmph.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, 0.25);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.4 ? popK(t, T0(LAST) + 0.4, 0.3) : 0);
    if (curSi === LAST) {
      gus.rotation.y = Math.atan2(-(cam.position.z - GF.z), cam.position.x - GF.x) + 0.5;
      bNext.position.copy(gus.position).addScaledVector(_u, 0.42).addScaledVector(_r, 0.62);
      if (DEBUG_GUS) {
        gus.updateMatrixWorld(true); const Rr = 0.5625;
        const P = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(gus.matrixWorld).project(cam);
        const bc = P(0, 0.6, 0), hdp = P(0.68, 1.47, 0), ft = P(0.05, 0, 0); const xs = [];
        for (let k = 0; k < 24; k++) { const q = k / 24 * 6.283; xs.push(P(Math.cos(q) * 0.675, 0.6, Math.sin(q) * 0.45).x); }
        bNext.updateMatrixWorld(); const bp = bNext.position.clone().project(cam);
        console.error(`[gus] t=${t.toFixed(2)} bodyW=${((Math.max(...xs) - Math.min(...xs)) / 2 * Rr * 100).toFixed(1)}% bodyY=${((1 - bc.y * Rr) / 2 * 100).toFixed(1)}% headTopY=${((1 - hdp.y * Rr) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y * Rr) / 2 * 100).toFixed(1)}% bubbleBaseY=${((1 - bp.y * Rr) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // gentle low-frequency sway on follow shots (smooth, no jitter)
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.04 * Math.min(d, 60) * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.3) * A, r.pos[1] + Math.sin(t * 1.7 + 1) * A * 0.5, r.pos[2] + Math.cos(t * 1.1) * A], look: r.look };
  });
  const orb = (c, a, R0, h) => [c[0] + Math.sin(a) * R0, c[1] + h, c[2] + Math.cos(a) * R0];
  // S0 hook: chase low and fast behind the in-bound traffic, swoop down the ramp, then lift over the empty spot
  dir.follow(0, (t, u) => {
    const k = clamp(t / D(0)), m = clamp(k / 0.72), e = ease.inOut(clamp((k - 0.62) / 0.38));
    const z = lerp(250, 62, m * (1.25 - 0.25 * m)), y0 = carY(z) + 1.25;
    const pos = [lerp(-5.4, 26, e), lerp(y0, 30, e * e), lerp(z, 92, e)];
    const look = [lerp(-4.2, 0, e), lerp(carY(z - 14) + 1.0, 4, e), lerp(z - 16, 10, e)];
    return { pos, look };
  }, 0.35);
  // S1: the box drops on the peninsula tip — orbit from over the water
  dir.follow(T0(1), (t, u) => ({ pos: orb([0, 0, 12], lerp(0.45, -0.25, ease.inOut(u)) + Math.PI * 0.75, lerp(66, 52, u), lerp(20, 13, u)), look: [0, 4, 12] }));
  // S2: x-ray — high side view of ramp + glowing tube under the box
  dir.follow(T0(2), (t, u) => ({ pos: seg([42, 42, 40], [34, 32, -6], ease.inOut(u)), look: seg([0, -7, 8], [0, -7, -34], ease.inOut(u)) }));
  // S3: low at the water under the bow end, piles punch down
  dir.follow(T0(3), (t, u) => ({ pos: seg([30, 1.5, -54], [40, 3.0, -26], ease.inOut(u)), look: seg([0, 5, -16], [0, 6, -4], ease.inOut(u)) }));
  // S4–S5: side elevation, tracking from the ramp up to the bow
  dir.follow(T0(4), (t, u) => { const k = clamp((t - T0(4)) / (D(4) + D(5))), e = ease.inOut(k);
    return { pos: [lerp(62, 58, e), lerp(36, 38, e), lerp(78, -4, e)], look: [0, lerp(-5, 2, e), lerp(62, -8, e)] }; });
  // S6: low over the water toward the prow, looking up
  dir.follow(T0(6), (t, u) => ({ pos: seg([46, 4, -92], [34, 7, -62], ease.out(u)), look: seg([0, 9, -18], [0, 12, -18], u) }));
  // S7: slide along the grey east wall, close
  dir.follow(T0(7), (t, u) => ({ pos: seg([31, 3.5, 34], [33, 6, -6], ease.linear(u)), look: seg([16, 6, 18], [16, 9, -20], u) }));
  // S8: three-quarter orbit as the copper wave sweeps along the hull
  dir.follow(T0(8), (t, u) => ({ pos: orb([0, 0, 5], lerp(2.2, 1.5, u), lerp(60, 50, u), lerp(12, 18, u)), look: [0, 7, 4] }));
  // S9–S10: from the street at the low end, rise and glide up the steps behind the climbers
  dir.follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (D(9) + D(10))), e = ease.inOut(k);
    const z = lerp(84, 22, e); return { pos: [lerp(3, 2.5, e), lerp(2.2, roofY(z) + 5, e), z], look: [lerp(-2, 0, e), lerp(9, roofY(z - 26) + 2, e), z - 40] }; });
  // S11: rise beside the bow from the water to the terrace
  dir.follow(T0(11), (t, u) => ({ pos: seg([58, 4, -62], [48, 22, -52], ease.inOut(u)), look: seg([5, 8, -26], [5, 13, -26], ease.inOut(u)) }));
  // S12: glide along the terrace past people, view west over the old town and the harbour
  dir.follow(T0(12), (t, u) => ({ pos: seg([7, YT + 2.0, -22.5], [-6, YT + 2.4, -26], ease.linear(u)), look: seg([-60, YT - 4, -90], [-120, YT - 6, -20], u) }));
  // S13: Gus climbing — low beside him on the steps, moving up with him
  dir.follow(T0(13), (t, u) => { const zg = gus.position.z, yg = gus.position.y;
    return { pos: [GX + 2.4, yg + 0.9, zg + 1.3], look: [GX - 0.3, yg + 0.35, zg - 0.6] }; }, 0.15);
  // S14: high orbit over the roof as the plants sprout
  dir.follow(T0(14), (t, u) => ({ pos: orb([0, 10, 10], lerp(0.9, 0.2, u), lerp(52, 42, u), lerp(36, 28, u)), look: [0, 12, 8] }));
  // S15: crate cutaway — slide down the section with the water
  dir.follow(T0(15), (t, u) => ({ pos: [CX + lerp(-11, 9, ease.cruise(u)), lerp(12, 5.5, ease.cruise(u)), lerp(19, 15, u)], look: [CX + lerp(-6, 5, ease.cruise(u)), lerp(7.5, 4.5, ease.cruise(u)), -1] }));
  // S16: crowds swarm up — orbit rising
  dir.follow(T0(16), (t, u) => ({ pos: orb([0, 8, 15], lerp(0.3, -0.6, u), lerp(46, 70, u), lerp(14, 34, u)), look: [0, 11, 12] }));
  // S17: golden-hour hero from over the harbour
  dir.follow(T0(TITLE), (t, u) => ({ pos: orb([0, 0, 0], lerp(2.7, 1.9, u), lerp(80, 66, u), lerp(12, 18, u)), look: [0, 8, 0] }));
  // LAST: Gus on the terrace, camera gliding alongside at a constant distance (city and steps behind him)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.6 * GSF, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = Math.PI + lerp(-1.25, 1.05, u), d = 2.7;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.32, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.12, -0.65) };
  }, 0.7);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wTun0, wBox, wTun2, wPiles, wFollow, wUp, w1997, wBow, wGrim, wCopper, wSquare, wFree, w22, wFlag, wPast, w75, wCrate, w300, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 4 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wBox, type: 'thud' }, { t: wPiles, type: 'thud' }, { t: wFix, type: 'ding' }, { t: wFlag, type: 'pop' }, { t: wPast + 0.1, type: 'pop' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.4, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

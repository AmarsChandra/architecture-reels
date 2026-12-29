// 21st Century Museum, Kanazawa — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z. The museum sits at the origin: a low glass drum (R = 56.25) on a lawn,
// roads on three sides (east x = 86, west x = -86, north z = -86), a park of trees to the south, low city beyond.
// Inside: 14 white gallery boxes on a loose grid with corridors at x/z = 0, ±18.5 and four glass courts.
// Detached set: the courtyard pool cutaway at x = 420.
import { withFollow, hudPlace, aimAt, soldier, instBoxes, lawnTexture, pavingTexture, roadTexture, panelTexture, rippleTexture, booksTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130 }); sun.shadow.camera.updateProjectionMatrix();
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
  const wKan = wAt(/kanazawa/i, 0, 1.6), wThree = wAt(/three|3/i, 0, 3.4);
  const wBox = wAt(/box/i, 1, 1.4), wDoor = wAt(/door/i, 1, 2.4), wQueue = wAt(/queue/i, 1, 3.4);
  const wStreets = wAt(/streets/i, 2, 1.6), wBlank = wAt(/blank/i, 2, 2.6), wWall = wAt(/wall/i, 2, 3.4);
  const wFix = wAt(/fix/i, 3, 3.6), wFront = wAt(/front/i, 3, 4.2), wBack3 = wAt(/back/i, 3, 4.9);
  const wCircle = wAt(/circle/i, 4, 1.4), w112 = wAt(/112|hundred/i, 4, 2.0), wAcross = wAt(/across/i, 4, 3.2);
  const wStroll = wAt(/stroll/i, 5, 0.8), wSide = wAt(/side/i, 5, 1.6), wPark = wAt(/park/i, 5, 2.6);
  const wArt = wAt(/art/i, 6, 0.7), wWalls = wAt(/walls/i, 6, 1.4), wNone = wAt(/none/i, 6, 2.6);
  const wDrop = wAt(/drop/i, 7, 0.6), w14 = wAt(/14|fourteen/i, 7, 2.2), wSize = wAt(/size/i, 7, 3.4);
  const wTwist = wAt(/twist/i, 8, 0.5), w4 = wAt(/^4|four/i, 8, 1.8), w12 = wAt(/12|twelve/i, 8, 2.4), wRoof = wAt(/roof/i, 8, 3.6), wSugar = wAt(/sugar/i, 8, 4.2);
  const wCorr = wAt(/corridor/i, 9, 0.9), wCourts = wAt(/courts/i, 9, 2.0), wDay = wAt(/daylight/i, 9, 2.8);
  const wEvery = wAt(/everyone/i, 10, 1.0), wTick10 = wAt(/ticket/i, 10, 2.6);
  const wFree = wAt(/free/i, 11, 0.6), wTick = wAt(/ticket/i, 11, 2.0), wLib = wAt(/library/i, 11, 3.0), wCafe = wAt(/cafe/i, 11, 3.8);
  const wPool = wAt(/pool/i, 12, 2.0), wUnder = wAt(/under/i, 12, 2.8), wWav = wAt(/waving/i, 12, 3.4), wAbove = wAt(/above/i, 12, 4.4);
  const wGus = wAt(/gus/i, 13, 0.1), wTip = wAt(/tiptoe/i, 13, 1.0), wSneak = wAt(/sneak/i, 13, 1.8), wNoBack = wAt(/^no$/i, 13, 3.0), wFreeG = wAt(/free/i, 13, 4.2);
  const w2004 = wAt(/2004|thousand/i, 14, 0.8), wMil = wAt(/million/i, 14, 2.6), w247 = wAt(/247|hundred/i, 14, 3.6), wDays = wAt(/days/i, 14, 4.6);
  const wFin = wAt(/finale/i, 15, 0.6), wBusy = wAt(/busiest/i, 15, 1.4), w25 = wAt(/two|2/i, 15, 2.2), wMil2 = wAt(/million/i, 15, 3.0);

  // ---------------- materials ----------------
  const lawnTex = lawnTexture(); lawnTex.repeat.set(40, 40);
  const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 1 });
  const pavTex = pavingTexture('#b9b5ad'); pavTex.repeat.set(160, 160);
  const pavMat = new THREE.MeshStandardMaterial({ map: pavTex, roughness: 0.95 });
  const floorTex = pavingTexture('#ecebe6', 8); floorTex.repeat.set(1 / 4, 1 / 4);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.8 });
  const roadTex = roadTexture(); roadTex.repeat.set(1, 60);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 });
  const roofTex = panelTexture('#f7f7f4', 'rgba(130,135,140,0.45)', 2, 2, 5); roofTex.repeat.set(1 / 6, 1 / 6);
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, color: 0xc4c6c2, roughness: 0.85 });
  const galTex = panelTexture('#fbfbf8', 'rgba(140,145,150,0.4)', 4, 3, 7);
  const galMat = new THREE.MeshStandardMaterial({ map: galTex, roughness: 0.75, emissive: 0x000000 });
  const GAL_EM = 0x1a1a18;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe6ef, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
  const mullMat = kit.mat(0xd8dde0, { roughness: 0.4, metalness: 0.4 });
  const darkMat = kit.mat(0x30343a, { roughness: 0.5 });
  const greyBox = new THREE.MeshStandardMaterial({ map: panelTexture('#a9acb0', 'rgba(60,62,66,0.5)', 6, 3, 2), roughness: 0.9 });
  const wood = kit.mat(0x9a7450);

  // ---------------- ground, roads, park, city ----------------
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), pavMat); pavTex.repeat.set(2400 / 6, 2400 / 6); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); }
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(156, 156), lawnMat); lawnTex.repeat.set(156 / 5, 156 / 5);
  lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.02; lawn.receiveShadow = true; scene.add(lawn);
  // park south of the museum (Kenroku-en side): lawn + many trees
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), lawnMat); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.015, 240); p.receiveShadow = true; scene.add(p); }
  const roads = [];
  const road = (x, z, len, alongX) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(12, len), roadMat); m.rotation.x = -Math.PI / 2; if (alongX) m.rotation.z = Math.PI / 2; m.position.set(x, 0.04, z); m.receiveShadow = true; scene.add(m); roads.push(m); };
  road(86, -60, 600, false); road(-86, -60, 600, false); road(0, -86, 700, true);
  // kerbs
  for (const x of [79.6, 92.4, -79.6, -92.4]) kit.box(scene, [0.4, 0.18, 600], 0xcfcac0, [x, 0, -60]);
  for (const z of [-79.6, -92.4]) kit.box(scene, [700, 0.18, 0.4], 0xcfcac0, [0, 0, z]);
  // street trees + lamp posts along the three roads (close detail for the hook)
  const rT = rng(41);
  for (let z = -330; z < 80; z += 9) for (const x of [77.5, 94.5, -77.5, -94.5]) { if (Math.abs(z + 86) < 10) continue; kit.tree(scene, [x + (rT() - 0.5), 0, z + rT() * 2], 0.9 + rT() * 0.4); }
  for (let x = -330; x < 330; x += 9) for (const z of [-77.5, -94.5]) { if (Math.abs(Math.abs(x) - 86) < 10) continue; kit.tree(scene, [x + rT() * 2, 0, z + (rT() - 0.5)], 0.9 + rT() * 0.4); }
  { const posts = []; for (let z = -320; z < 80; z += 18) for (const x of [80.6, 91.4, -80.6, -91.4]) posts.push({ p: [x, 2.6, z + 4], s: [0.16, 5.2, 0.16], c: 0x4a4f55 }), posts.push({ p: [x + (x > 0 === Math.abs(x) < 86 ? 0.5 : -0.5) * (x > 0 ? 1 : -1), 5.2, z + 4], s: [1.2, 0.18, 0.3], c: 0x4a4f55 });
    instBoxes(scene, kit.mat(0xffffff, { unique: true }), posts); }
  // park trees
  { const rp = rng(12); for (let k = 0; k < 260; k++) { const x = -200 + rp() * 400, z = 84 + rp() * 220; if (Math.abs(x) < 70 && z < 92) continue; kit.tree(scene, [x, 0, z], 1.3 + rp() * 1.6); } }
  // low city beyond the roads (Kanazawa is a low-rise city)
  const cityG = new THREE.Group(); scene.add(cityG);
  kit.city(cityG, [100, -420, 400, 90], { seed: 3, minH: 6, maxH: 30, cell: 16, fill: 0.85 });
  kit.city(cityG, [-400, -420, -100, 90], { seed: 5, minH: 6, maxH: 28, cell: 16, fill: 0.85 });
  kit.city(cityG, [-100, -420, 100, -100], { seed: 8, minH: 6, maxH: 34, cell: 16, fill: 0.85 });
  // dark tiled roof caps on some city blocks (Kanazawa roofs)
  { const blocks = []; cityG.traverse(o => { if (o.isMesh && o.geometry.parameters && rT() < 0.35) blocks.push(o); }); for (const o of blocks) { const p = o.geometry.parameters; const cap = new THREE.Mesh(new THREE.BoxGeometry(p.width + 0.6, 0.8, p.depth + 0.6), kit.mat(0x4a4e58)); cap.position.set(o.position.x, o.position.y + p.height / 2 + 0.4, o.position.z); cap.castShadow = true; o.parent.add(cap); } }

  // ---------------- cars on the roads ----------------
  const cars = [];
  { const rc = rng(3);
    for (let k = 0; k < 36; k++) { const road = k % 3, dirn = k % 2 ? 1 : -1; const col = style.PALETTE.cars[k % 7];
      const c = kit.car(scene, [0, 0, 0], col, 0); cars.push({ c, road, dirn, off: rc() * 600, sp: 9 + rc() * 5 }); } }
  // extra traffic on the east street around the hook
  { const rc = rng(17); for (let k = 0; k < 12; k++) { const dirn = k % 2 ? 1 : -1, sp = 10 + rc() * 4, zt = -30 + k * 11 + rc() * 4, sAt = dirn > 0 ? zt + 60 : -60 - zt;
      const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[(k + 2) % 7], 0); cars.push({ c, road: 0, dirn, off: ((sAt + 300 - 1.5 * sp) % 600 + 600) % 600, sp }); } }
  const carsAt = t => cars.forEach(o => {
    const s = ((o.off + t * o.sp) % 600) - 300;
    if (o.road === 2) { o.c.position.set(s * o.dirn, 0.05, -86 + o.dirn * 3); o.c.rotation.y = o.dirn > 0 ? 0 : Math.PI; }
    else { const x = o.road === 0 ? 86 : -86; o.c.position.set(x - o.dirn * 3, 0.05, -60 + s * o.dirn); o.c.rotation.y = o.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  });

  // ---------------- the museum ----------------
  const R = 56.25, RH = 4.2, RT = 0.4;
  const museum = new THREE.Group(); scene.add(museum);
  // interior floor
  { const f = new THREE.Mesh(new THREE.CircleGeometry(R, 96), floorMat); f.rotation.x = -Math.PI / 2; f.position.y = 0.06; f.receiveShadow = true; museum.add(f); }
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.5, R - 0.3, 96), new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0, depthWrite: false }));
  floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.1; museum.add(floorRing);
  // glass drum (revealed by drawRange) + mullions
  const glassGeo = new THREE.CylinderGeometry(R, R, RH, 144, 1, true); glassGeo.translate(0, RH / 2, 0);
  const glass = new THREE.Mesh(glassGeo, glassMat); glass.renderOrder = 2; museum.add(glass);
  const glassIdx = glassGeo.index.count;
  const NM = 176, mulls = [];
  { const list = []; for (let i = 0; i < NM; i++) { const a = i / NM * Math.PI * 2; list.push({ p: [Math.sin(a) * R, RH / 2, Math.cos(a) * R], s: [0.09, RH, 0.16], ry: a }); }
    const m = instBoxes(museum, mullMat, list, false); mulls.push(m); }
  // roof: thin white disc with holes over the four courts
  const GAP = 3.2;
  const cols = [[-34, -20.1], [-16.9, -2.1], [2.1, 16.9], [20.1, 34]];
  const rows = cols;
  const cell = (c, r) => ({ x0: cols[c][0], x1: cols[c][1], z0: rows[r][0], z1: rows[r][1] });
  const courts = [
    { ...cell(0, 0), x0: -30, z0: -30, tree: true },
    { x0: -16.9, x1: -2.1, z0: -8.5, z1: -2.1, tree: false },
    { ...cell(1, 3), tree: true },
    { ...cell(3, 1), pool: true },
  ];
  { const sh = new THREE.Shape(); sh.absarc(0, 0, R + 0.35, 0, Math.PI * 2, false);
    for (const c of courts) { const h = new THREE.Path(); h.moveTo(c.x0, -c.z0); h.lineTo(c.x0, -c.z1); h.lineTo(c.x1, -c.z1); h.lineTo(c.x1, -c.z0); h.closePath(); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: RT, bevelEnabled: false, curveSegments: 96 }); g.rotateX(-Math.PI / 2);
    var roof = new THREE.Mesh(g, roofMat); roof.position.y = RH; roof.castShadow = false; roof.receiveShadow = true; museum.add(roof); }
  // galleries: 14 white boxes on the loose grid (x0,x1,z0,z1,h)
  const GAL = [
    [-16.9, -3.0, -34, -21.5, 10], [2.1, 15.0, -32, -20.1, 7], [20.1, 32.0, -30, -20.1, 8.5],
    [-34, -20.1, -16.9, -2.1, 7.5], [-16.9, -2.1, -16.9, -11.0, 6], [2.1, 16.9, -16.9, -2.1, 15],
    [-33, -20.1, 2.1, 16.9, 11], [-16.9, -2.1, 2.1, 16.9, 8], [2.1, 8.4, 2.1, 16.9, 13], [10.6, 16.9, 2.1, 14.0, 6.5],
    [20.1, 34, 2.1, 16.9, 9.5], [-30, -20.1, 20.1, 31.0, 6.8], [2.1, 16.9, 20.1, 34, 12], [20.1, 30.5, 20.1, 29.5, 7.2],
  ];
  const galGeo = new THREE.BoxGeometry(1, 1, 1); galGeo.translate(0, 0.5, 0);
  const gals = GAL.map(([x0, x1, z0, z1, h], i) => { const m = new THREE.Mesh(galGeo, galMat); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.userData = { w: x1 - x0, d: z1 - z0, h, i }; m.scale.set(x1 - x0, h, z1 - z0); m.castShadow = true; m.receiveShadow = true; museum.add(m); return m; });
  // court glass walls, floors, trees, the pool surface in the museum model
  const courtG = new THREE.Group(); museum.add(courtG);
  for (const c of courts) {
    const w = c.x1 - c.x0, d = c.z1 - c.z0, cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
    for (const [px, pz, sw, sd] of [[cx, c.z0, w, 0.05], [cx, c.z1, w, 0.05], [c.x0, cz, 0.05, d], [c.x1, cz, 0.05, d]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(sw, RH, sd), glassMat); m.position.set(px, RH / 2, pz); m.renderOrder = 2; courtG.add(m); }
    for (let k = 0; k <= w; k += 2) for (const z of [c.z0, c.z1]) kit.box(courtG, [0.08, RH, 0.12], 0, [c.x0 + k, 0, z], { material: mullMat });
    for (let k = 0; k <= d; k += 2) for (const x of [c.x0, c.x1]) kit.box(courtG, [0.12, RH, 0.08], 0, [x, 0, c.z0 + k], { material: mullMat });
    if (c.pool) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, d - 4), new THREE.MeshStandardMaterial({ map: rippleTexture(), roughness: 0.2, metalness: 0.1 })); p.rotation.x = -Math.PI / 2; p.position.set(cx, 0.95, cz); museum.add(p); c.surf = p; kit.box(courtG, [w - 3, 0.9, d - 3], 0xe9e6de, [cx, 0, cz]); }
    else { const gz = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lawnMat); gz.rotation.x = -Math.PI / 2; gz.position.set(cx, 0.09, cz); courtG.add(gz); if (c.tree) kit.tree(courtG, [cx, 0, cz], 1.4); }
  }
  // sunbeams through the courts (S9)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beams = [];
  for (const c of courts.slice(1, 3)) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9, 0.2), beamMat); m.position.set(c.x1 + 1.5 + k * 0.4, 3.0, lerp(c.z0, c.z1, (k + 0.5) / 3)); m.rotation.set(0, 0.2, 0.55); museum.add(m); beams.push(m); }
  // doors: four entrances spaced round the ring, each with a paved path out to the streets
  const DOORS = [0.25, 1.85, 3.4, 4.95];
  const doorPanels = [];
  const ang = a => [Math.sin(a), Math.cos(a)];
  for (const a of DOORS) {
    const [sx, sz] = ang(a), g = new THREE.Group(); g.position.set(sx * R, 0, sz * R); g.rotation.y = a; museum.add(g);
    kit.box(g, [0.25, RH, 0.35], 0, [-2.1, 0, 0], { material: darkMat }); kit.box(g, [0.25, RH, 0.35], 0, [2.1, 0, 0], { material: darkMat }); kit.box(g, [4.4, 0.3, 0.35], 0, [0, 2.7, 0], { material: darkMat });
    const ps = []; for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.6, 0.06), kit.mat(0x9fd0de, { unique: true, transparent: true, opacity: 0.45, roughness: 0.1 })); p.position.set(s * 1.0, 1.35, 0.25); g.add(p); ps.push({ p, s }); }
    doorPanels.push(ps);
    // path out to the edge of the lawn
    const path = new THREE.Mesh(new THREE.PlaneGeometry(4, 30), pavMat); path.rotation.x = -Math.PI / 2; path.rotation.z = a; path.position.set(sx * (R + 15), 0.035, sz * (R + 15)); path.receiveShadow = true; scene.add(path);
  }
  // ticket gate just inside door 2 (S10)
  const gateA = DOORS[2], [gsx, gsz] = ang(gateA);
  const gateG = new THREE.Group(); gateG.position.set(gsx * (R - 5), 0, gsz * (R - 5)); gateG.rotation.y = gateA; museum.add(gateG);
  kit.box(gateG, [0.5, 1.0, 1.2], 0x3a3f47, [-1.2, 0, 0]); kit.box(gateG, [0.5, 1.0, 1.2], 0x3a3f47, [1.2, 0, 0]);
  const gateBar = new THREE.Group(); gateBar.position.set(-0.95, 0.9, 0); gateG.add(gateBar); kit.box(gateBar, [1.9, 0.12, 0.12], 0xf2b632, [0.95, -0.06, 0]);
  // library shelves + cafe tables + benches in the free zone (S11, S13)
  const booksMat = new THREE.MeshStandardMaterial({ map: booksTexture(), roughness: 0.9 });
  const furniture = new THREE.Group(); museum.add(furniture);
  { for (let k = 0; k < 6; k++) { const a = 2.3 + k * 0.05, r = R - 6; const m = kit.box(furniture, [3.2, 2.0, 0.5], 0, [Math.sin(a) * r, 0, Math.cos(a) * r], { material: booksMat }); m.rotation.y = a; }
    const tables = (a0, n, r) => { for (let k = 0; k < n; k++) { const a = a0 + k * 0.045, x = Math.sin(a) * r, z = Math.cos(a) * r; kit.box(furniture, [1.0, 0.75, 1.0], 0xffffff, [x, 0, z]); for (const s of [-1, 1]) kit.box(furniture, [0.45, 0.45, 0.45], 0xf2c14e, [x + Math.cos(a) * 0.9 * s, 0, z - Math.sin(a) * 0.9 * s]); } };
    tables(0.32, 6, R - 4.5); tables(0.36, 5, R - 8);
    for (let k = 0; k < 8; k++) { const a = 4.0 + k * 0.09, r = R - 3; const b = kit.box(furniture, [2.4, 0.45, 0.6], 0, [Math.sin(a) * r, 0, Math.cos(a) * r], { material: wood }); b.rotation.y = a; } }

  // the old naive box (S1–S3)
  const oldBox = new THREE.Group(); scene.add(oldBox);
  kit.box(oldBox, [76, 13, 76], 0, [0, 0, 0], { material: greyBox });
  kit.box(oldBox, [10, 8, 0.6], 0, [0, 0, -38.1], { material: darkMat });
  kit.box(oldBox, [14, 0.8, 4], 0x8a8f95, [0, 8.5, -40]);
  const dimRod = kit.rod(scene, [-R, RH + 2, 0], [R, RH + 2, 0], 0.35, 0xff6b3d);
  const dimEnds = [kit.box(scene, [0.5, 3, 0.5], 0xff6b3d, [-R, RH + 0.5, 0]), kit.box(scene, [0.5, 3, 0.5], 0xff6b3d, [R, RH + 0.5, 0])];

  // ---------------- the pool set (detached, x = 420) ----------------
  const PX = 420, poolG = new THREE.Group(); poolG.position.set(PX, 0, 0); scene.add(poolG);
  const PW = 9, PD = 7, PH = 3.2;             // room under the pool (inside), deck at y = PH + 0.3
  const tileTex = panelTexture('#a9dcec', 'rgba(255,255,255,0.8)', 8, 8, 9); tileTex.repeat.set(2, 1);
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.4 });
  kit.box(poolG, [PW + 0.4, 0.1, PD + 0.4], 0, [0, 0, 0], { material: tileMat });
  kit.box(poolG, [PW + 0.4, PH, 0.3], 0, [0, 0, -PD / 2 - 0.15], { material: tileMat });
  kit.box(poolG, [0.3, PH, PD + 0.4], 0, [-PW / 2 - 0.15, 0, 0], { material: tileMat });
  kit.box(poolG, [0.3, PH, PD + 0.4], 0, [PW / 2 + 0.15, 0, 0], { material: tileMat });
  // deck around the pool (cut away at the front so we see the room below)
  const deckMat = new THREE.MeshStandardMaterial({ map: pavingTexture('#e6e2d8', 3), roughness: 0.9 });
  kit.box(poolG, [PW + 12, 0.3, 4], 0, [0, PH, -PD / 2 - 2.3], { material: deckMat });
  kit.box(poolG, [5.6, 0.3, PD + 0.6], 0, [-PW / 2 - 3.1, PH, 0], { material: deckMat });
  kit.box(poolG, [5.6, 0.3, PD + 0.6], 0, [PW / 2 + 3.1, PH, 0], { material: deckMat });
  kit.box(poolG, [5.6, PH, PD + 4.6], 0, [-PW / 2 - 3.1, 0, -2], { material: galMat });
  kit.box(poolG, [5.6, PH, PD + 4.6], 0, [PW / 2 + 3.1, 0, -2], { material: galMat });
  kit.box(poolG, [PW + 12, PH, 4], 0, [0, 0, -PD / 2 - 2.3], { material: galMat });
  // white gallery walls behind (context)
  kit.box(poolG, [PW + 12, 9, 1], 0, [0, PH, -PD / 2 - 4.8], { material: galMat });
  kit.box(poolG, [1, 7, PD + 6], 0, [-PW / 2 - 6.4, PH, -1], { material: galMat });
  kit.box(poolG, [1, 7, PD + 6], 0, [PW / 2 + 6.4, PH, -1], { material: galMat });
  // pool rim + ladder
  for (const [w, d, x, z] of [[PW + 0.6, 0.3, 0, -PD / 2], [PW + 0.6, 0.3, 0, PD / 2], [0.3, PD, -PW / 2, 0], [0.3, PD, PW / 2, 0]]) kit.box(poolG, [w, 0.35, d], 0xf4f2ec, [x, PH + 0.05, z]);
  for (const s of [-0.35, 0.35]) kit.box(poolG, [0.06, 1.4, 0.06], 0xdfe6ea, [s + 2, PH - 1.2, -PD / 2 + 0.15]);
  for (let k = 0; k < 4; k++) kit.box(poolG, [0.7, 0.05, 0.06], 0xdfe6ea, [2, PH - 1.1 + k * 0.3, -PD / 2 + 0.15]);
  // the water: a thin layer over a glass sheet (top ripples + translucent sheet seen from below)
  const ripTex = rippleTexture(); ripTex.repeat.set(2, 1.6);
  const waterTop = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: ripTex, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
  waterTop.rotation.x = -Math.PI / 2; waterTop.position.y = PH + 0.12; waterTop.renderOrder = 3; poolG.add(waterTop);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.1, PD), new THREE.MeshStandardMaterial({ color: 0x7fd0ea, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false }));
  sheet.position.y = PH; sheet.renderOrder = 3; poolG.add(sheet);
  const poolLight = new THREE.PointLight(0x9fe8ff, 0, 14); poolLight.position.set(0, PH - 0.4, 0); poolG.add(poolLight);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), lawnMat); g.rotation.x = -Math.PI / 2; g.position.y = 0.03; poolG.add(g); }
  for (let k = 0; k < 14; k++) kit.tree(poolG, [-30 + (k % 7) * 10, 0, -22 - Math.floor(k / 7) * 9], 1.6);

  // ---------------- people ----------------
  const CLOTH = [0x2e3440, 0xf4efe4, 0x5a7a9a, 0x3e5a7a, 0xc0563f, 0x6a8a5a, 0xe6dcc6, 0x44506a, 0xe2a33a, 0x8a6ab0];
  const SKIN = [0xe8c4a0, 0xd9a77a, 0xc89a72, 0xf0d0b0, 0x8a5a3a];
  const NP = 96, folk = [];
  for (let n = 0; n < NP; n++) { const w = soldier(kit, scene, [0, 0, 0], CLOTH[n % CLOTH.length], n * 0.9, { hat: false, pants: CLOTH[(n * 3 + 1) % CLOTH.length], skin: SKIN[n % SKIN.length] }); w.visible = false; folk.push(w); }
  const resetPose = ud => { ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.legs.forEach(l => l.rotation.set(0, 0, 0)); ud.body.rotation.set(0, 0, 0); ud.body.position.y = 0; };
  const put = (w, x, z, head, walking, t, y = 0) => { w.visible = true; w.scale.setScalar(1); w.position.set(x, y, z); w.rotation.y = head; resetPose(w.userData); w.userData.walk(t, walking); };
  const hd = (dx, dz) => Math.atan2(-dz, dx);
  const RF = rng(99), FR = Array.from({ length: NP }, () => [RF(), RF(), RF(), RF()]);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;
  const gHead = gus.children.find(o => o.isMesh && o.geometry.type === 'SphereGeometry' && Math.abs(o.position.x - 0.68) < 0.01);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const GS = 0.5, GSF = 0.55;
  const GA = DOORS[0];                                 // S13: Gus sneaks round the glass towards door 0
  const GFA = 0.95, GFR = R + 7;                        // S17: Gus on the lawn
  const GF = new THREE.Vector3(Math.sin(GFA) * GFR, 0.03, Math.cos(GFA) * GFR);
  const bOh = kit.bubble(scene, 'Oh.', [0, 0, 0], 0.5); bOh.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.36); bNext.visible = false;

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 1.05, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  const UP = 1.05, LO = 0.6;
  H('KANAZAWA', 0.15, wThree - 0.1, UP, 1.15, 0, GOLD);
  H('3 STREETS', wThree - 0.1, T0(1), UP, 1.1);
  H('BIG BOX', wBox - 0.1, wDoor - 0.1, UP, 1.1);
  H('FRONT DOOR', wDoor - 0.1, T0(2), UP, 1.0);
  H('BACK WALL', wBlank - 0.2, T0(3), UP, 1.1, 0, RED);
  H('NO FRONT', wFront - 0.15, T0(4), UP, 1.15, 0, GOLD);
  H('NO BACK', wBack3 - 0.1, T0(4), LO, 1.0);
  H('112.5 M', w112 - 0.1, T0(5), UP, 1.3, 0, GOLD);
  H('ANY SIDE', wSide - 0.15, T0(6), UP, 1.1);
  H('NO WALLS', wWalls - 0.1, T0(7), UP, 1.1, 0, RED);
  H('14 GALLERIES', w14 - 0.1, T0(8), UP, 1.0, 0, GOLD);
  H('4 TO 12 M', w4 - 0.1, wSugar - 0.1, UP, 1.15, 0, GOLD);
  H('SUGAR CUBES', wSugar - 0.1, T0(9), UP, 1.0);
  H('LIGHT COURTS', wCourts - 0.1, T0(10), UP, 1.0, 0, GOLD);
  H('TICKETS ONLY?', wTick10 - 0.3, T0(11), UP, 0.95, 0, RED);
  H('FREE', wFree - 0.1, T0(12), UP, 1.2, 0, BLUE);
  H('TICKETS', wTick - 0.1, T0(12), LO, 1.0, 0, GOLD);
  H('STAND UNDER', wUnder - 0.15, T0(13), UP, 1.05, 0, BLUE);
  H('FREE', wFreeG - 0.3, T0(14), UP, 1.2, 0, BLUE);
  H('2004', w2004 - 0.1, wMil - 0.1, UP, 1.3, 0, GOLD);
  H('1,000,000', wMil - 0.1, T0(15), UP, 1.15, 0, GOLD);
  H('IN 247 DAYS', w247 - 0.1, T0(15), LO, 1.0);
  H('2.5 MILLION', w25 - 0.1, T0(TITLE), UP, 1.15, 0, GOLD);
  H('A YEAR', wMil2 - 0.1, T0(TITLE), LO, 1.0);
  H('21ST CENTURY', T0(TITLE) + 0.3, T0(LAST), UP, 1.2, 0, GOLD);
  H('MUSEUM, KANAZAWA', T0(TITLE) + 0.6, T0(LAST), LO, 0.85);

  // ---------------- per-frame update ----------------
  let curSi = 0;
  const panelsOpen = (i, k) => doorPanels[i].forEach(({ p, s }) => (p.position.x = s * (1.0 + k * 1.9)));
  on(t => {
    const si = sidx(t); curSi = si;
    carsAt(t);
    setGolden(si >= TITLE ? prog(t, T0(TITLE) - 0.2, 0.8) : 0);
    // --- naive box (S1–S3)
    const boxIn = si === 1 ? ease.out(clamp((t - (wBox - 0.4)) / 0.5)) : (si === 2 ? 1 : 0);
    const sink = si === 3 ? prog(t, T0(3) + 0.6, Math.max(0.6, wFix - T0(3) - 0.4), ease.in) : 0;
    oldBox.visible = (si === 1 && boxIn > 0) || si === 2 || (si === 3 && sink < 1);
    oldBox.position.y = si === 1 ? (1 - boxIn) * 40 : 0; oldBox.scale.set(1, Math.max(0.01, 1 - sink), 1);
    // --- drum (from S3)
    const rev = si < 3 ? 0 : si === 3 ? prog(t, wFix - 0.5, 1.8, ease.inOut) : 1;
    museum.visible = rev > 0;
    glassGeo.setDrawRange(0, Math.max(6, Math.floor(rev * glassIdx / 6) * 6));
    mulls[0].count = Math.max(1, Math.floor(rev * NM));
    roof.scale.set(Math.max(0.01, rev), 1, Math.max(0.01, rev)); roof.visible = rev > 0.02 && si !== 11 && !(si === 15 && false);
    floorRing.material.opacity = si === 11 ? 0.55 * prog(t, wFree - 0.2, 0.5) : 0;
    // --- galleries: drop in (S7), rise (S8)
    gals.forEach((g, i) => {
      const ud = g.userData; let y = 0, h = RH + 0.5, vis = si >= 7;
      if (si === 7) { const ta = wDrop - 0.1 + i * 0.16, k = clamp((t - ta) / 0.45); vis = t >= ta; y = (1 - k * k) * 30; }
      if (si === 8) h = lerp(RH + 0.5, ud.h, prog(t, w4 - 0.3 + (i % 7) * 0.16 + Math.floor(i / 7) * 0.08, 0.9, ease.back));
      else if (si > 8) h = ud.h;
      g.visible = vis; g.position.y = y; g.scale.y = h;
    });
    galMat.emissive.setHex(si === 11 && t > wTick - 0.2 ? 0x6a4a10 : GAL_EM);
    courtG.visible = si >= 7; furniture.visible = si >= 9;
    beamMat.opacity = si === 9 ? 0.5 * prog(t, wCourts - 0.4, 0.8) : 0;
    if (courts[3].surf) courts[3].surf.material.map.offset.set(t * 0.03, t * 0.02);
    // dimension line (S4)
    const dk = si === 4 ? prog(t, w112 - 0.5, 0.9, ease.out) : 0;
    dimRod.visible = dimEnds[0].visible = dimEnds[1].visible = dk > 0.01;
    dimRod.position.set(-R, RH + 2, 0); kit.growRod(dimRod, dk);
    // doors: open as people arrive / for Gus
    for (let i = 0; i < 4; i++) panelsOpen(i, si === 13 && i === 0 ? prog(t, wFreeG - 0.5, 0.5) : (si === 5 || si === 14 || si === 15 || si === 16) ? 1 : 0);
    gateBar.rotation.z = si === 10 ? -Math.PI / 2 * (1 - prog(t, T0(10) + 0.5, 0.5)) : -Math.PI / 2;
    // pool set
    poolG.visible = si === 12;
    ripTex.offset.set(t * 0.16, Math.sin(t * 0.9) * 0.12);
    poolLight.intensity = si === 12 ? 6 : 0;

    // --- people ---
    folk.forEach(w => (w.visible = false));
    const F = (i) => folk[i];
    if (si === 0 || si === 3) {
      // pedestrians on the east and north pavements
      for (let i = 0; i < 40; i++) { const [a, b, c] = FR[i], dirn = i % 2 ? 1 : -1;
        if (i < 26) { const x = (i % 4 < 2 ? 81.5 : 90.5) + (c - 0.5) * 0.6, z = -200 + ((a * 300 + t * 1.4 * dirn) % 300 + 300) % 300; put(F(i), x, z, dirn > 0 ? -Math.PI / 2 : Math.PI / 2, true, t); }
        else { const z = (i % 2 ? -81.5 : -90.5), x = -120 + ((a * 240 + t * 1.4 * dirn) % 240 + 240) % 240; put(F(i), x, z, dirn > 0 ? 0 : Math.PI, true, t); } }
    } else if (si === 1) {
      // queue from the front door out to the north pavement, shuffling
      for (let i = 0; i < 30; i++) { const k = popK(t, wQueue - 0.6 + i * 0.03, 0.3); if (k <= 0.01) continue; const s = i * 1.25 - ((t * 0.5) % 1.25);
        let x, z, hh; if (s < 36) { x = 0.8 * Math.sin(i), z = -40 - s; hh = Math.PI / 2; } else { x = (s - 36) * (i % 2 ? 1 : 1); z = -78.5 + Math.sin(i) * 0.3; hh = Math.PI; }
        put(F(i), x, z, hh, true, t * 0.6); F(i).scale.setScalar(k); }
    } else if (si === 2) {
      // people from the west street walk up to the blank wall, stop, turn back
      for (let i = 0; i < 12; i++) { const [a, b] = FR[i]; const zz = -13 + i * 2.4 + (a - 0.5) * 1.2; const tStop = T0(2) + 0.3 + (wBlank - T0(2)) * (0.8 + b * 0.4);
        const back = t > wWall + 0.2 + b * 0.6; const tt = Math.min(t, tStop) - T0(2);
        let x = -72 + tt * 5.5 + (a - 0.5) * 5; x = Math.min(x, -42 - a * 3);
        if (back) { const tb = t - (wWall + 0.2 + b * 0.6); put(F(i), x - tb * 3.5, zz, Math.PI, true, t); }
        else { put(F(i), x, zz, 0, t < tStop && x < -42 - a * 3, t); if (t >= tStop) { const ud = F(i).userData; ud.arms.forEach(r => (r.rotation.x = 0.6 * (i % 2 ? 1 : -1))); ud.body.rotation.z = 0.05; } }
        F(i).scale.setScalar(1); }
    } else if (si === 4 || si === 5) {
      // crowds on the lawn edges; in S5 they stroll in from every side towards the four doors
      for (let i = 0; i < 64; i++) { const [a, b, c] = FR[i]; const door = DOORS[i % 4], [dx, dz] = ang(door + (a - 0.5) * 0.5);
        const k = si === 5 ? clamp((t - T0(5) - b * 0.6) / (D(5) + 0.4)) : 0; const r0 = R + 14 + c * 9 + (si === 4 ? 0 : 0);
        const r = lerp(r0, R - 6, k); const fa = door + (a - 0.5) * 0.5 * (1 - k); const [ex, ez] = ang(fa);
        put(F(i), ex * r, ez * r, hd(-ex, -ez), si === 5, t); F(i).scale.setScalar(1); }
    } else if (si === 6) {
      for (let i = 0; i < 4; i++) { const a = 0.9 + i * 0.05 + t * 0.012; put(F(i), Math.sin(a) * (R - 10), Math.cos(a) * (R - 10), hd(Math.cos(a), -Math.sin(a)), true, t); }
    } else if (si === 9) {
      // visitors walking the central corridor (x = 0)
      for (let i = 0; i < 12; i++) { const [a, b] = FR[i], dirn = i % 2 ? -1 : 1; const z = -38 + ((a * 76 + t * 1.2 * dirn) % 76 + 76) % 76; put(F(i), (b - 0.5) * 2.2, z, dirn > 0 ? -Math.PI / 2 : Math.PI / 2, true, t); }
      for (let i = 12; i < 20; i++) { const [a, b] = FR[i], dirn = i % 2 ? -1 : 1; const x = -38 + ((a * 76 + t * 1.2 * dirn) % 76 + 76) % 76; put(F(i), x, 18.5 + (b - 0.5) * 2, dirn > 0 ? 0 : Math.PI, true, t); }
    } else if (si === 10) {
      // a family stopped at the gate; more people outside at the glass
      const gp = new THREE.Vector3(), fwd = [gsx, gsz], side = [gsz, -gsx];
      for (let i = 0; i < 3; i++) { const r = R - 2.8 + (i === 2 ? 0.6 : 0), off = (i - 1) * 0.8; const x = gsx * r + side[0] * off, z = gsz * r + side[1] * off; put(F(i), x, z, hd(-gsx, -gsz), false, t); F(i).scale.setScalar(i === 2 ? 0.65 : 1); if (t > wTick10 - 0.4) F(i).userData.body.rotation.z = -0.08; }
      for (let i = 3; i < 16; i++) { const [a, b] = FR[i]; const aa = gateA + (i - 9.5) * 0.028, r = R + 1.2 + b * 2.5; put(F(i), Math.sin(aa) * r, Math.cos(aa) * r, hd(-Math.sin(aa), -Math.cos(aa)), false, t); F(i).scale.setScalar(1); const ud = F(i).userData; ud.arms.forEach(r2 => (r2.rotation.z = -2.2 + Math.sin(t * 3 + i) * 0.2)); }
    } else if (si === 11) {
      // the free zone ring is busy: people circulate round the galleries, readers at the shelves
      for (let i = 0; i < 70; i++) { const [a, b, c] = FR[i], dirn = i % 2 ? 1 : -1; const aa = a * 6.283 + t * 0.03 * dirn, r = 40 + b * 12; put(F(i), Math.sin(aa) * r, Math.cos(aa) * r, hd(Math.cos(aa) * dirn, -Math.sin(aa) * dirn), true, t); F(i).scale.setScalar(1); }
    } else if (si === 12) {
      // pool set: people below waving up, people on the deck peering down
      const below = [[-2.6, -1.0], [-0.6, 0.6], [1.4, -0.6], [3.0, 1.2], [-3.4, 1.8]];
      below.forEach(([x, z], i) => { put(F(i), PX + x, z, Math.PI / 2 + i, false, t, 0.05); F(i).scale.setScalar(1); const ud = F(i).userData; const wv = t > wWav - 0.6; ud.arms[0].rotation.x = wv ? -2.7 + Math.sin(t * 9 + i) * 0.35 : 0; ud.arms[1].rotation.x = wv && i % 2 ? 2.7 + Math.sin(t * 9 + i) * 0.35 : 0; });
      const top = [[-3, -4.4, 1], [0.5, -4.6, 1], [3.5, -4.3, 1], [-6.2, -1.5, 0], [6.3, 0.8, 2]];
      top.forEach(([x, z, f], i) => { const hh = f === 1 ? -Math.PI / 2 : f === 0 ? 0 : Math.PI; put(F(5 + i), PX + x, z, hh, false, t, PH + 0.3); F(5 + i).scale.setScalar(1); const ud = F(5 + i).userData; ud.body.rotation.z = -0.35; ud.arms[i % 2].rotation.z = t > wAbove - 0.5 ? -2.4 + Math.sin(t * 8 + i) * 0.3 : -0.4; });
    } else if (si === 13) {
      // cafe-goers just inside door 0
      for (let i = 0; i < 8; i++) { const [a, b] = FR[i]; const aa = 0.33 + (i % 6) * 0.045 + (i > 5 ? 0.02 : 0), r = R - 4.5 - (i > 5 ? 3.5 : 0) + (i % 2 ? 0.9 : -0.9) * 0; const x = Math.sin(aa) * r + Math.cos(aa) * (i % 2 ? 0.9 : -0.9), z = Math.cos(aa) * r - Math.sin(aa) * (i % 2 ? 0.9 : -0.9);
        put(F(i), x, z, aa + (i % 2 ? Math.PI : 0), false, t, -0.35); F(i).scale.setScalar(1); F(i).userData.arms[0].rotation.z = -1.2 + Math.sin(t * 2 + i) * 0.3; }
    } else if (si === 14 || si === 15) {
      // opening crowds: streams pour in through all four doors, then swirl round the ring
      for (let i = 0; i < NP; i++) { const [a, b, c] = FR[i]; const door = DOORS[i % 4];
        const ph = ((t - T0(14)) * 0.07 + a) % 1; const r = lerp(R + 40, R - 3, ph); const swirl = (1 - ph) * (0.9 + b * 0.4) * (si === 15 ? 1.4 : 1);
        const aa = door + swirl + (c - 0.5) * 0.12; put(F(i), Math.sin(aa) * r, Math.cos(aa) * r, hd(-Math.sin(aa) + Math.cos(aa) * 0.6, -Math.cos(aa) - Math.sin(aa) * 0.6), true, t); F(i).scale.setScalar(1); }
    } else if (si === TITLE || si === LAST) {
      for (let i = 0; i < 36; i++) { const [a, b, c] = FR[i], dirn = i % 2 ? 1 : -1; const aa = a * 6.283 + t * 0.02 * dirn, r = R + 4 + b * 14; if (si === LAST && Math.hypot(Math.sin(aa) * r - GF.x, Math.cos(aa) * r - GF.z) < 7) continue; put(F(i), Math.sin(aa) * r, Math.cos(aa) * r, hd(Math.cos(aa) * dirn, -Math.sin(aa) * dirn), true, t); F(i).scale.setScalar(1); }
    }

    // --- Gus ---
    gus.visible = si === 13 || si === LAST;
    if (gHead) gHead.rotation.y = 0;
    if (si === 13) {
      // big sneaky tiptoe steps round the curve towards door 0, glancing left and right
      const tt = t - T0(13), step = 0.62, n = Math.floor(tt / step), f = (tt % step) / step;
      const stop = t > wFreeG - 0.5; const nEff = stop ? Math.floor((wFreeG - 0.5 - T0(13)) / step) : n;
      const adv = (stop ? nEff + 1 : n + ease.inOut(clamp((f - 0.5) / 0.5))) * 0.0105;
      const a = GA + 0.115 - adv, r = R + 1.4;
      gus.scale.setScalar(GS); gus.position.set(Math.sin(a) * r, 0.03 + (!stop ? Math.sin(Math.PI * clamp((f - 0.5) / 0.5)) * 0.22 : 0), Math.cos(a) * r);
      const tang = hd(-Math.cos(a), Math.sin(a));
      gus.rotation.set(0, tang, stop ? 0 : -0.18 + Math.sin(Math.PI * clamp((f - 0.5) / 0.5)) * 0.12);
      if (!stop && f < 0.5 && gHead) gHead.rotation.y = Math.sin(f * Math.PI * 2) * 0.9;
      if (stop) gus.rotation.y = tang + prog(t, wFreeG - 0.3, 0.4) * 1.9;
      foldWings();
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
    kit.popScale(bOh, curSi === 13 && t > wFreeG + 0.1 ? popK(t, wFreeG + 0.1, 0.25) : 0);
    bOh.position.copy(gus.position).addScaledVector(_u, 0.95).addScaledVector(_r, 0.3);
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
  // S0 hook: skim low and fast up the middle of the east street between the traffic, then lift and swing to the empty block
  dir.follow(0, (t, u) => {
    const k = clamp(t / D(0)), e = ease.inOut(clamp((k - 0.55) / 0.45));
    const z = lerp(125, -30, clamp(k / 0.9) * (1.15 - 0.15 * clamp(k / 0.9))), x = lerp(86, 104, e), y = lerp(1.2, 30, e * e);
    const look = [lerp(85 + lerp(-10, 10, ease.inOut(clamp(k / 0.6))), 0, e), lerp(1.1, 0, e), lerp(z - 13, 0, e)];
    return { pos: [x, y, z], look };
  }, 0.5);
  // S1: box drops, the queue forms at the front door (north)
  dir.follow(T0(1), (t, u) => ({ pos: orb([0, 0, -40], lerp(Math.PI + 1.5, Math.PI - 0.6, ease.inOut(u)), lerp(35, 23, u), lerp(12, 4.5, u)), look: [0, lerp(6, 3, u), -48] }));
  // S2: west street — people meet the blank wall (low dolly behind them)
  dir.follow(T0(2), (t, u) => ({ pos: seg([-84, 2.6, 18], [-55, 1.5, -2], ease.inOut(u)), look: seg([-40, 3.0, -10], [-38, 4.5, 8], ease.inOut(u)) }));
  // S3: orbit while the box sinks and the glass ring sweeps round
  dir.follow(T0(3), (t, u) => ({ pos: orb([0, 0, 0], lerp(-1.2, 2.1, u), lerp(92, 70, u), lerp(48, 30, u)), look: [0, 0, 0] }));
  // S4: fast track along the outside of the glass, mullions racing past, rising to see the diameter line
  dir.follow(T0(4), (t, u) => { const a = lerp(3.0, 1.6, u); return { pos: orb([0, 0, 0], a, lerp(R + 4.5, R + 16, ease.in(u)), lerp(1.8, 14, ease.in(u))), look: orb([0, 0, 0], a - 0.55, R - 6, lerp(2.5, 3, u)) }; });
  // S5: low on the lawn, people strolling in from every side
  dir.follow(T0(5), (t, u) => { const a = lerp(1.25, 1.85, u); return { pos: orb([0, 0, 0], a, lerp(R + 18, R + 10, u), lerp(2.4, 1.8, u)), look: [Math.sin(1.85) * (R - 4), 1.5, Math.cos(1.85) * (R - 4)] }; });
  const PA = 0.9, [pax, paz] = ang(PA);
  const frame = new THREE.Group(); museum.add(frame);
  kit.box(frame, [2.2, 1.6, 0.1], 0x2a2a2a, [0, -0.8, 0]); kit.box(frame, [1.9, 1.3, 0.12], 0xe2a33a, [0, -0.65, 0]); kit.box(frame, [0.9, 0.7, 0.14], 0x3e5a7a, [0.2, -0.55, 0]);
  on(t => { const si = curSi; frame.visible = si === 6; if (si !== 6) return; const s = prog(t, wWalls - 0.2, 0.9, ease.in), tip = prog(t, wWalls + 0.6, 0.35, ease.in);
    const r = R - 0.15 - tip * 0.9; frame.position.set(pax * r, lerp(3.2, 1.6, s) - tip * 0.0, paz * r); frame.rotation.set(0, PA + Math.PI, 0); frame.rotateX(-tip * 1.45); });
  dir.follow(T0(6), (t, u) => { const a = lerp(PA + 0.62, PA + 0.0, ease.inOut(u)), r = R - 4.5; return { pos: [Math.sin(a) * r, lerp(1.4, 1.1, u), Math.cos(a) * r], look: [pax * (R - 0.5), lerp(2.2, 1.3, u), paz * (R - 0.5)] }; });
  // S7: above the roof — boxes drop in
  dir.follow(T0(7), (t, u) => ({ pos: orb([0, 0, 0], lerp(0.1, 1.8, u), lerp(58, 48, u), lerp(25, 17, u)), look: [0, 3, 0] }));
  // S8: roof level round the free-zone ring as the boxes rise like sugar cubes
  dir.follow(T0(8), (t, u) => { const a = lerp(-1.1, 2.3, ease.inOut(u)); return { pos: orb([0, 0, 0], a, lerp(51, 50, u), lerp(6.4, 7.0, u)), look: orb([0, 0, 0], a - 0.5, 14, lerp(7, 9, u)) }; });
  // S9: fly down the central corridor (x = 0) between the boxes and light courts
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(0.6, -0.2, u), lerp(1.6, 2.4, u), lerp(50, 0, ease.linear(u))], look: [lerp(-3.5, -7, u), lerp(2.0, 3.2, u), lerp(32, -20, u)] }));
  // S10: slide along the inside of the glass to the ticket gate, crowd outside
  dir.follow(T0(10), (t, u) => { const a = lerp(gateA + 0.42, gateA + 0.03, ease.inOut(u)), r = R - 6.5; return { pos: [Math.sin(a) * r, lerp(1.5, 1.0, u), Math.cos(a) * r], look: [gsx * (R + 1), 1.4, gsz * (R + 1)] }; });
  // S11: plan view without the roof, turning as it descends
  dir.follow(T0(11), (t, u) => { const a = lerp(0.0, 2.6, u); return { pos: [Math.sin(a) * 18, lerp(112, 84, ease.inOut(u)), Math.cos(a) * 18], look: [0, 0, 0] }; });
  // S12: pool cutaway — crane from above the water down to the room below, swinging sideways
  dir.follow(T0(12), (t, u) => { const e = ease.inOut(clamp((t - T0(12) - 0.3) / (D(12) - 0.3)));
    return { pos: [PX + lerp(10.0, -6.5, e), lerp(PH + 7.5, 1.3, e), lerp(2.5, 8.5, e)], look: [PX + lerp(0.5, 0, e), lerp(PH, 1.6, e), lerp(-0.6, -0.8, e)] }; });
  // S13: Gus tiptoeing round the glass — camera low beside him, moving with him
  dir.follow(T0(13), (t, u) => { const a = GA + 0.13 - u * 0.11, r = R + 3.6; const g = [Math.sin(a - 0.01) * (R + 1.4), 0.5, Math.cos(a - 0.01) * (R + 1.4)];
    return { pos: [Math.sin(a + 0.04) * r, lerp(0.7, 1.0, u), Math.cos(a + 0.04) * r], look: [g[0], lerp(0.75, 0.95, u), g[2]] }; });
  // S14–S15: opening crowds — orbit rising, then wide over the swirling ring
  dir.follow(T0(14), (t, u) => { const k = clamp((t - T0(14)) / (D(14) + D(15))), e = ease.inOut(k);
    return { pos: orb([0, 0, 0], lerp(-0.05, 4.0, k), lerp(R + 10, 104, e), lerp(2.2, 70, e * e)), look: [lerp(Math.sin(0.25) * R, 0, e), lerp(2.2, 0, e), lerp(Math.cos(0.25) * R, 0, e)] }; });
  // S16: golden-hour hero
  dir.follow(T0(TITLE), (t, u) => ({ pos: orb([0, 0, 0], lerp(-0.3, 1.9, u), lerp(88, 72, u), lerp(27, 19, u)), look: [0, 6, 0] }));
  // LAST: Gus on the lawn, camera gliding alongside at a constant distance
  const gc = new THREE.Vector3(GF.x, GF.y + 0.6 * GSF, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const out = Math.atan2(GF.x, GF.z);           // direction pointing away from the drum
    const a = out + lerp(-1.3, 1.1, u), d = 2.7;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.32, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.12, -0.65) };
  }, 0.7);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wThree, wBox, wBlank, wFront, w112, wSide, wWalls, w14, w4, w12, wCourts, wFree, wPool, wFreeG, w2004, wMil, w247, w25, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 4 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wBox, type: 'thud' }, { t: wFix, type: 'ding' }, { t: w14, type: 'thud' }, { t: wFreeG, type: 'ding' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.4, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

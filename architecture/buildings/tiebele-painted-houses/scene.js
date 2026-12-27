// Painted houses of Tiébélé — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { groundTexture, withFollow, screenPlace, toScreen, inst, baobab, acacia, donkeyCart, bike, paintTexture, earthTexture, thatchTexture, wallPiece, roundWall } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();

  // ---------------- materials ----------------
  const paintClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), -0.1);     // court paint shows below y = constant
  const paintTex = [0, 1, 2, 3].map(paintTexture);
  const villagePaint = paintTex.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  const courtPaint = paintTex.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, clippingPlanes: [paintClip], transparent: true }));
  const earthTex = earthTexture();
  const bareMat = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.95 });
  const h1Bare = new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.95, transparent: true });
  const nvMat = new THREE.MeshStandardMaterial({ map: earthTexture('#9a6240'), roughness: 0.95, emissive: 0xff3a10, emissiveIntensity: 0 });
  const roofMat = kit.mat(0x8f5d3b);
  const doorMat = kit.mat(0x1c120d);
  const thatchMat = new THREE.MeshStandardMaterial({ map: thatchTexture(), roughness: 0.95 });

  // ---------------- world: red laterite savanna ----------------
  const gTex = groundTexture(); gTex.repeat.set(3000 / 9, 3000 / 9);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  kit.plane(scene, [3000, 9], 0xa96f45, [0, 0.03, 44]);                       // dirt road

  // village house (always painted later; bare until the painting beat)
  const village = [];
  const vHouse = (x, z, r) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6.28; scene.add(g);
    const pm = villagePaint[Math.floor(r() * 4)], kind = r();
    const meshes = [];
    if (kind < 0.55) {
      const w = 4 + r() * 2.2, d = 3.4 + r() * 1.6, h = 2.5 + r() * 0.5;
      const gb = new THREE.BoxGeometry(w, h, d); const uv = gb.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 3);
      const m = new THREE.Mesh(gb, bareMat); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m); meshes.push(m);
      kit.box(g, [w + 0.3, 0.25, d + 0.3], 0, [0, h, 0], { material: roofMat });
      kit.box(g, [0.75, 0.95, 0.1], 0, [w * 0.2, 0, d / 2 + 0.02], { material: doorMat });
    } else {
      const rr = 1.6 + r() * 0.7, h = 2.4 + r() * 0.4, two = kind > 0.82;
      for (const dx of two ? [-rr * 0.8, rr * 0.8] : [0]) {
        const gb = new THREE.CylinderGeometry(rr, rr * 1.03, h, 16); const uv = gb.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
        const m = new THREE.Mesh(gb, bareMat); m.position.set(dx, h / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); meshes.push(m);
        const rf = new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.12, rr + 0.12, 0.25, 16), roofMat); rf.position.set(dx, h + 0.12, 0); rf.castShadow = true; g.add(rf);
      }
      kit.box(g, [0.7, 0.9, 0.1], 0, [0, 0, rr - 0.02], { material: doorMat });
    }
    village.push({ meshes, pm });
    return g;
  };
  const granary = (parent, x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.75, 1.9, 12), bareMat); b.position.y = 1.15; b.castShadow = true; g.add(b);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.3, 12), thatchMat); c.position.y = 2.7; c.castShadow = true; g.add(c);
    for (const [dx, dz] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) kit.box(g, [0.15, 0.3, 0.15], 0x6b4a2e, [dx, 0, dz]);
    return g;
  };
  const rv = rng(23);
  const free = (x, z) => Math.hypot(x, z + 2) > 38 && Math.abs(z - 44) > 7 && !(x < -150 && x > -320 && Math.abs(z) < 10) && Math.hypot(x + 100, z) > 16;
  for (let x = -320; x < 320; x += 17) for (let z = -150; z < 130; z += 17) {
    const px = x + (rv() - 0.5) * 8, pz = z + (rv() - 0.5) * 8;
    if (rv() < 0.55 && free(px, pz)) { vHouse(px, pz, rv); if (rv() < 0.4 && free(px + 4, pz + 4)) granary(scene, px + 4.5, pz + 3.5, 0.9); }
  }
  // the alley (hook): dense houses both sides
  for (let x = -315; x < -160; x += 6.5) for (const sd of [1, -1]) { if (rv() < 0.85) { const g = vHouse(x + rv() * 2, sd * (6.2 + rv() * 1.5), rv); } else granary(scene, x + 2, sd * 5.5, 1); }
  const tr = rng(5);
  for (let i = 0; i < 24; i++) { const x = -320 + tr() * 640, z = -150 + tr() * 280; if (free(x, z)) baobab(kit, scene, [x, z], 0.9 + tr() * 0.6); }
  for (let i = 0; i < 110; i++) { const x = -320 + tr() * 640, z = -150 + tr() * 280; if (free(x, z)) acacia(kit, scene, [x, z], 0.9 + tr() * 0.7); }
  baobab(kit, scene, [-30, -26], 1.3); acacia(kit, scene, [28, 20], 1.2); baobab(kit, scene, [32, -24], 1.1); acacia(kit, scene, [-30, 22], 1.0);
  // ground detail: grass tufts and pebbles along the alley and around the court (instanced)
  { const gr = rng(41), NT = 3200, tuft = inst(scene, new THREE.ConeGeometry(0.07, 0.28, 5).translate(0, 0.14, 0), kit.mat(0x8a8a3e), NT, false), peb = inst(scene, new THREE.DodecahedronGeometry(0.12, 0), kit.mat(0x8e6a4c), NT, false);
    for (let i = 0; i < NT; i++) {
      const zone = i % 3, x = zone === 0 ? -315 + gr() * 160 : zone === 1 ? -32 + gr() * 64 : -116 + gr() * 32, z = zone === 0 ? (gr() - 0.5) * 9 : zone === 1 ? -26 + gr() * 52 : -16 + gr() * 32; if (zone === 2 && Math.abs(x + 100) < 3.4 && Math.abs(z) < 2.9) { dm.scale.setScalar(1e-4); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix); peb.setMatrixAt(i, dm.matrix); continue; }
      dm.position.set(x, 0, z); dm.rotation.set(0, gr() * 6, 0); dm.scale.setScalar(0.5 + gr() * 0.8); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix);
      dm.position.set(x + (gr() - 0.5) * 2, 0.04, z + (gr() - 0.5) * 2); dm.scale.set(1 + gr(), 0.6, 1 + gr()); dm.updateMatrix(); peb.setMatrixAt(i, dm.matrix);
    } }
  // hill behind the court
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x9c7a52)); hill.scale.set(120, 38, 70); hill.position.set(30, 0, -230); scene.add(hill);

  // alley life + road traffic
  const alley = [];
  for (let n = 0; n < 44; n++) { const kid = n % 3 === 0; alley.push({ p: kit.person(scene, [0, 0, 0], kid ? 0.6 : 0.95), x0: -305 + n * 3.4 + rv() * 2, z: (n % 2 ? 1 : -1) * (1.2 + rv() * 0.7), v: kid ? 3.0 : -1.2, kid }); }
  alley.forEach((a, n) => { if (!a.kid && n % 2) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), kit.mat(0xb8643a)); j.position.y = 1.95; a.p.add(j); } });
  const goats = [];
  for (let n = 0; n < 8; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.8, 0.4, 0.3], 0xeae2d2, [0, 0.4, 0]); kit.box(g, [0.25, 0.25, 0.22], 0x3a2e24, [0.48, 0.75, 0]); for (const [dx, dz] of [[0.3, 0.1], [0.3, -0.1], [-0.3, 0.1], [-0.3, -0.1]]) kit.box(g, [0.07, 0.4, 0.07], 0x3a2e24, [dx, 0, dz]); goats.push({ g, x0: -295 + n * 17, z: (n % 2 ? 2.4 : -2.5) }); }
  const traffic = [];
  for (let n = 0; n < 16; n++) {
    const kind = n % 4, g = kind === 0 ? donkeyCart(kit, scene) : kind === 3 ? kit.person(scene, [0, 0, 0]) : bike(kit, scene, P.cars[n % 7]);
    traffic.push({ g, v: (n % 2 ? 1 : -1) * (kind === 0 ? 1.6 : kind === 3 ? 1.2 : 4 + (n % 3)), x0: n * 41, z: 44 + (n % 2 ? -2 : 2) });
  }
  on(t => traffic.forEach(c => { const x = -330 + (((c.x0 + c.v * t) % 660) + 660) % 660; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));

  // ---------------- S1-S2, S13: the naive mud box ----------------
  const NV = V3(-100, 0, 0);
  const naive = new THREE.Group(); naive.position.copy(NV); scene.add(naive);
  const nWalls = [];
  for (const [w, d, x, z] of [[6, 0.3, 0, -2.4], [0.3, 4.8, 2.85, 0], [0.3, 4.8, -2.85, 0], [1.6, 0.3, -2.2, 2.4], [1.6, 0.3, 2.2, 2.4], [2.8, 0.3, 0, 2.4]]) {
    const piv = new THREE.Group(); piv.position.set(x, 0, z); naive.add(piv);
    const lintel = w === 2.8;
    const m = kit.box(piv, [w, lintel ? 0.4 : 2.7, d], 0, [0, lintel ? 2.3 : 0, 0], { material: nvMat });
    nWalls.push({ piv, m, out: V3(Math.sign(x), 0, Math.sign(z)) });
  }
  const nRoof = kit.box(naive, [6.4, 0.25, 5.2], 0, [0, 2.7, 0], { material: roofMat });
  const nFloor = kit.box(naive, [5.4, 0.05, 4.5], 0, [0, 0.01, 0], { material: nvMat });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  beam.position.set(NV.x, 1.15, NV.z + 3.4); beam.rotation.x = -0.35; scene.add(beam);
  const nPeople = []; for (let k = 0; k < 3; k++) nPeople.push(kit.person(scene, [NV.x - 1.2 + k * 1.2, 0, NV.z - 0.6 + (k % 2) * 0.7], 1));
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 32), kit.mat(0x5a3720, { roughness: 0.25 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(NV.x, 0.05, NV.z); scene.add(puddle);
  const heatWaves = [];
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.18, 8, 1), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.6, side: THREE.DoubleSide, fog: false, depthWrite: false })); scene.add(m); heatWaves.push({ m, x: (n % 4) * 1.5 - 2.2, z: Math.floor(n / 4) * 1.2 - 1.8, ph: n * 0.23 }); }

  // ---------------- the royal court ----------------
  const court = new THREE.Group(); scene.add(court);
  const courtPaintMeshes = [];
  // H1: the hero rectangle (hollow walls, real door opening)
  const H1 = V3(0, 0, 6), HW = 6, HD = 4.6, HH = 2.8, TH = 0.3;
  const h1 = new THREE.Group(); h1.position.copy(H1); court.add(h1);
  const h1Walls = new THREE.Group(); h1.add(h1Walls);
  const zf = HD / 2 - TH / 2;
  const addP = o => { if (o.p) courtPaintMeshes.push(o.p); return o; };
  addP(wallPiece(h1Walls, [HW, HH, TH], [0, 0, -zf], h1Bare, courtPaint[0]));
  addP(wallPiece(h1Walls, [TH, HH, HD - 2 * TH], [HW / 2 - TH / 2, 0, 0], h1Bare, courtPaint[0]));
  addP(wallPiece(h1Walls, [TH, HH, HD - 2 * TH], [-HW / 2 + TH / 2, 0, 0], h1Bare, courtPaint[0]));
  // front wall: left / right / lintel rebuilt by setDoor
  const unitGeo = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const front = ['L', 'R', 'T'].map(() => {
    const b = new THREE.Mesh(unitGeo(), h1Bare); b.castShadow = b.receiveShadow = true; h1Walls.add(b);
    const gp = unitGeo(); const uv = gp.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.9);
    const p = new THREE.Mesh(gp, courtPaint[0]); p.receiveShadow = true; h1Walls.add(p); courtPaintMeshes.push(p);
    return { b, p };
  });
  const doorDark = kit.box(h1Walls, [1, 1, 0.05], 0, [0, 0, zf - 0.35], { material: doorMat });
  let doorW = 1.6, doorH = 2.2;
  const setDoor = (w, h) => {
    doorW = w; doorH = h;
    const side = (HW - w) / 2;
    front[0].b.position.set(-HW / 2 + side / 2, 0, zf); front[0].b.scale.set(side, HH, TH);
    front[1].b.position.set(HW / 2 - side / 2, 0, zf); front[1].b.scale.set(side, HH, TH);
    front[2].b.position.set(0, h, zf); front[2].b.scale.set(w + 0.02, HH - h, TH);
    front.forEach(f => { f.p.position.copy(f.b.position); f.p.scale.copy(f.b.scale).add(V3(0.03, 0, 0.03)); });
    doorDark.position.set(0, 0, zf - 0.35); doorDark.scale.set(w + 0.2, h + 0.1, 1);
  };
  setDoor(1.6, 2.2);
  const h1Roof = new THREE.Group(); h1.add(h1Roof);
  kit.box(h1Roof, [HW + 0.4, 0.28, HD + 0.4], 0, [0, HH, 0], { material: roofMat });
  for (const [w, d, x, z] of [[HW + 0.4, 0.2, 0, HD / 2 + 0.1], [HW + 0.4, 0.2, 0, -HD / 2 - 0.1], [0.2, HD + 0.4, HW / 2 + 0.1, 0], [0.2, HD + 0.4, -HW / 2 - 0.1, 0]]) kit.box(h1Roof, [w, 0.45, d], 0, [x, HH + 0.28, z], { material: roofMat });
  for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), kit.mat(0x6b4a2e)); b.rotation.x = Math.PI / 2; b.position.set(-2.5 + k, HH + 0.15, HD / 2 + 0.3); h1Roof.add(b); }   // beam ends
  const coolBox = new THREE.Mesh(new THREE.BoxGeometry(HW - 0.7, HH - 0.2, HD - 0.7), new THREE.MeshBasicMaterial({ color: 0x6fc7ff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  coolBox.position.set(H1.x, HH / 2, H1.z); scene.add(coolBox);
  const dimBar = kit.box(scene, [0.06, 0.06, TH + 0.5], 0xff4a2e, [H1.x - HW / 2 + 0.15 + 1.2, HH + 0.06, H1.z + zf], { unique: true, emissive: 0xff3a10, emissiveIntensity: 0.6 }); dimBar.visible = false;

  // H2: figure-eight grandparents' house
  const H2 = V3(11, 0, 4), R2 = 2.0, OFF2 = 1.6, HH2 = 2.6;
  const h2 = new THREE.Group(); court.add(h2);
  for (const dx of [-OFF2, OFF2]) {
    addP(roundWall(h2, R2, HH2, [H2.x + dx, H2.z], bareMat, courtPaint[2]));
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(R2 + 0.15, R2 + 0.15, 0.28, 20), roofMat); rf.position.set(H2.x + dx, HH2 + 0.14, H2.z); rf.castShadow = true; h2.add(rf);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R2 + 0.08, 0.12, 6, 24), roofMat); lip.rotation.x = Math.PI / 2; lip.position.set(H2.x + dx, HH2 + 0.32, H2.z); h2.add(lip);
  }
  kit.box(h2, [0.65, 0.85, 0.12], 0, [H2.x + OFF2, 0, H2.z + R2 + 0.02], { material: doorMat });
  const h2Pos = H2.clone();

  // other court houses (pop in at the twist)
  const others = [];
  const rectH = (x, z, w, d, ry, pv) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; court.add(g);
    addP(wallPiece(g, [w, 2.7, d], [0, 0, 0], bareMat, courtPaint[pv]));
    kit.box(g, [w + 0.35, 0.28, d + 0.35], 0, [0, 2.7, 0], { material: roofMat });
    kit.box(g, [w + 0.35, 0.4, 0.18], 0, [0, 2.98, d / 2 + 0.08], { material: roofMat });
    kit.box(g, [0.7, 0.9, 0.12], 0, [w * 0.2, 0, d / 2 + 0.03], { material: doorMat });
    return g;
  };
  const roundH = (x, z, r, two, ry, pv) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; court.add(g);
    for (const dx of two ? [-r * 0.8, r * 0.8] : [0]) {
      addP(roundWall(g, r, 2.5, [dx, 0], bareMat, courtPaint[pv]));
      const rf = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.14, r + 0.14, 0.26, 18), roofMat); rf.position.set(dx, 2.63, 0); rf.castShadow = true; g.add(rf);
    }
    kit.box(g, [0.65, 0.85, 0.12], 0, [two ? r * 0.8 : 0, 0, r + 0.02], { material: doorMat });
    return g;
  };
  [[rectH, -9, 1.5, 5, 4, 0.15, 1], [roundH, -15, -4, 2, false, 0.3, 3], [roundH, -6, -9, 1.9, true, 0.5, 2], [rectH, 3, -6, 6, 4, -0.1, 3],
   [roundH, -17, 6.5, 1.8, false, 0, 1], [rectH, 18, -6, 5, 4.5, 0.3, 0], [roundH, 20, 4.5, 1.9, false, 0, 3], [roundH, 9, -14, 1.9, true, -0.3, 1],
   [rectH, -14, -15, 5, 4, 0.1, 2], [roundH, 15, -15, 1.7, false, 0, 0], [rectH, -1, -16, 5.5, 4, 0, 1], [roundH, 22, -12, 1.8, false, 0, 2]]
    .forEach(([f, ...a]) => others.push(f(...a)));
  others.push(granary(court, -3.5, -0.5), granary(court, 5.5, -1.5, 0.9), granary(court, -20, -10, 1), granary(court, 24, -2, 0.9));
  // low courtyard walls (painted)
  const lowWalls = new THREE.Group(); court.add(lowWalls);
  addP(wallPiece(lowWalls, [5, 1.2, 0.3], [5.3, 0, 12.3], bareMat, courtPaint[1]));
  addP(wallPiece(lowWalls, [7.5, 1.2, 0.3], [-8.3, 0, 9.5], bareMat, courtPaint[3]));
  addP(wallPiece(lowWalls, [0.3, 1.2, 4], [7.95, 0, 10.2], bareMat, courtPaint[1]));
  const GP = V3(4.3, 1.2, 12.3);   // Gus's perch in the finale

  // ladders (Y-shaped forked log) + millet on the terraces
  const ladder = (x, z, h, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const lm = kit.mat(0x6b4a2e);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, h, 6), lm); s.position.set(0, h / 2, 0); s.rotation.x = -0.28; g.add(s);
    for (const sd of [1, -1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 6), lm); f.position.set(sd * 0.18, h + 0.1, -h * 0.28 / 2 - 0.25); f.rotation.set(-0.28, 0, -sd * 0.45); g.add(f); }
    for (let k = 1; k < 5; k++) kit.box(g, [0.24, 0.06, 0.12], 0x4a3220, [0, k * h / 5 - 0.03, -k * h / 5 * 0.29 + 0.12]);
    return g;
  };
  const ladders = [ladder(H1.x - HW / 2 - 0.95, H1.z + 0.6, 3.2, -Math.PI / 2), ladder(H2.x + OFF2 + 1.2, H2.z + R2 + 0.8, 3.0, 0.3), ladder(-9 - 1.2, 1.5 + 2.6, 3.0, 0.15)];
  const millet = [];
  const milletOn = (parent, x, y, z, w, d) => { const m = kit.box(parent, [w, 0.08, d], 0xe2b84a, [x, y, z]); m.visible = false; millet.push(m); return m; };
  milletOn(scene, H1.x - 1.2, HH + 0.3, H1.z - 0.6, 2.6, 2.4); milletOn(scene, H1.x + 1.6, HH + 0.3, H1.z + 0.4, 1.8, 2.6);
  milletOn(scene, H2.x - OFF2, HH2 + 0.29, H2.z, 2.2, 2.2); milletOn(scene, H2.x + OFF2, HH2 + 0.29, H2.z, 1.8, 1.8);
  milletOn(scene, -9, 3.0, 1.5, 3.6, 2.6);
  const roofPeople = [kit.person(scene, [H1.x + 0.5, HH + 0.28, H1.z - 1], 1), kit.person(scene, [H2.x - OFF2, HH2 + 0.28, H2.z + 0.6], 1), kit.person(scene, [-8.4, 2.98, 1.6], 1)];
  const climber = kit.person(scene, [0, 0, 0], 1);

  // ---------------- people of the court ----------------
  const wrapCols = [0xe0a42e, 0x2f7fb8, 0xc2402e, 0x3f9a62, 0x8a4fb0];
  const dressed = (x, z, n, s = 1) => {
    const p = kit.person(scene, [x, 0, z], s);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, 0.8, 8), kit.mat(wrapCols[n % 5])); wrap.position.y = 0.42; p.add(wrap);
    const arm = new THREE.Group(); arm.position.set(0, 1.15, 0.18); p.add(arm);
    const a = kit.box(arm, [0.09, 0.09, 0.6], 0x161616, [0, 0, 0.28]); a.position.y = 0;
    p.userData.arm = arm; return p;
  };
  // pit mixing (S3)
  const WK = V3(-9, 0, 15);
  const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.35, 20), kit.mat(0x7a4a2c)); pit.position.set(WK.x, 0.17, WK.z); pit.castShadow = true; scene.add(pit);
  const mixTop = new THREE.Group(); mixTop.position.set(WK.x, 0.36, WK.z); scene.add(mixTop);
  for (let k = 0; k < 10; k++) { const c = kit.box(mixTop, [0.5, 0.1, 0.5], [0x8f5a36, 0xd8b860, 0x5a4026][k % 3], [Math.cos(k) * 1.0, 0, Math.sin(k) * 1.0]); c.rotation.y = k; }
  const piles = [[0x9c5a34, -3.4, 1.2, 'earth'], [0xdcc070, -2.0, 3.0, 'straw'], [0x4a3624, 0.6, 3.0, 'dung']].map(([c, dx, dz]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 10), kit.mat(c)); m.position.set(WK.x + dx, 0.5, WK.z + dz); m.castShadow = true; scene.add(m); return m; });
  const clumps = []; for (let n = 0; n < 12; n++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), kit.mat([0x9c5a34, 0xdcc070, 0x4a3624][n % 3])); scene.add(c); clumps.push(c); }
  const stompers = [dressed(WK.x - 0.5, WK.z, 0), dressed(WK.x + 0.6, WK.z - 0.4, 2)];
  const builders = [dressed(-4.2, 9.6, 3), dressed(3.6, 9.0, 1), dressed(-3.8, 3.0, 4)];
  // visitors / intruder (S5-S7)
  const visitors = [0, 1, 2].map(n => dressed(0, 0, n + 1));
  const intruder = dressed(0, 0, 4);
  const sentry = dressed(-1.6, 9.0, 0);
  const couple = [dressed(-1.0, 9.6, 1), dressed(1.0, 9.6, 2)];
  const elder = dressed(H2.x + OFF2 + 0.3, H2.z + R2 + 1.3, 3), child = dressed(H2.x + OFF2 + 1.0, H2.z + R2 + 1.2, 0, 0.6);
  // painters (S14, S17)
  const painters = [
    dressed(-1.6, H1.z + HD / 2 + 0.55, 0), dressed(1.9, H1.z + HD / 2 + 0.55, 2), dressed(-HW / 2 - 0.55, H1.z + 0.6, 1),
    dressed(H2.x - OFF2 - 0.5, H2.z + R2 + 0.5, 3), dressed(H2.x + OFF2 + 0.9, H2.z + R2 + 0.3, 4), dressed(-6.6, 9.5 + 0.55, 2), dressed(5.3, 12.3 + 0.55, 1)];
  painters[2].rotation.y = -Math.PI / 2;
  painters.forEach(p => { if (p !== painters[2]) p.rotation.y = Math.PI; });
  // burnishing stones (S15)
  const stones = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), kit.mat(0x4c4c4c, { roughness: 0.4 })); s.scale.set(1.3, 0.8, 0.7); scene.add(s); return s; });
  const hands = [0, 1].map(() => kit.box(scene, [0.09, 0.09, 0.5], 0x161616, [0, 0, 0]));
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  scene.add(shine);
  // varnish (S16): pot of boiling pods + gloss sweep + beading drops
  const POT = V3(-5.4, 0, 11.6);
  for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), kit.mat(0x6a6a66)); s.position.set(POT.x + Math.cos(k * 2.1) * 0.62, 0.18, POT.z + Math.sin(k * 2.1) * 0.62); scene.add(s); }
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), kit.mat(0x5b3424)); pot.position.set(POT.x, 0.95, POT.z); pot.rotation.x = Math.PI; pot.castShadow = true; scene.add(pot);
  const brew = new THREE.Mesh(new THREE.CircleGeometry(0.58, 20), kit.mat(0x7a3d1a, { roughness: 0.2 })); brew.rotation.x = -Math.PI / 2; brew.position.set(POT.x, 1.25, POT.z); scene.add(brew);
  const flames = []; for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.55, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffb02e : 0xff6a1a, fog: false })); scene.add(f); flames.push(f); }
  const pods = []; for (let k = 0; k < 7; k++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 3, 6), kit.mat(0x4a2a16)); scene.add(p); pods.push(p); }
  const steam = []; for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); scene.add(s); steam.push(s); }
  const varnishClip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -10);
  const varnishMat = new THREE.MeshStandardMaterial({ color: 0xffe2b0, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.32, clippingPlanes: [varnishClip], depthWrite: false });
  const varnish = new THREE.Mesh(new THREE.PlaneGeometry(HW, HH), varnishMat); varnish.position.set(H1.x, HH / 2, H1.z + HD / 2 + 0.05); scene.add(varnish);
  const brush = dressed(0, 0, 3); brush.rotation.y = Math.PI;
  const drops = []; for (let k = 0; k < 26; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 })); d.scale.set(1, 1.5, 1); scene.add(d); drops.push({ d, x: -2.7 + (k % 13) * 0.45, ph: k * 0.37 }); }

  // court life: villagers on loops through the court, chickens pecking
  const walkers = [];
  for (let n = 0; n < 18; n++) walkers.push({ p: dressed(0, 0, n, n % 4 === 0 ? 0.62 : 1), r: 15 + (n % 5) * 2.2, a0: n * 0.37, v: (n % 2 ? 1 : -1) * (0.11 + (n % 3) * 0.03), cz: 2 });
  const chickens = [];
  for (let n = 0; n < 14; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.32, 0.24, 0.2], n % 3 ? 0xf2ece0 : 0x9a5a32, [0, 0.16, 0]); kit.box(g, [0.12, 0.14, 0.12], 0xc8392b, [0.18, 0.36, 0]); chickens.push({ g, x: -14 + (n * 7.3) % 30, z: 9 + (n * 3.1) % 9, ph: n }); }
  // ---------------- rain + storm clouds ----------------
  const NR = 1600, rainG = new THREE.BoxGeometry(0.03, 0.9, 0.03);
  const rainMesh = inst(scene, rainG, new THREE.MeshBasicMaterial({ color: 0xc8dcf0, transparent: true, opacity: 0.75, fog: false }), NR, false);
  const RR = []; { const r = rng(77); for (let i = 0; i < NR; i++) RR.push([r(), r(), r()]); }
  const setRain = (t, cx, cy, cz, sx, sz, h) => { for (let i = 0; i < NR; i++) { const [a, b, c] = RR[i]; dm.position.set(cx + (a - 0.5) * sx, cy + h - ((t * 1.3 + c) % 1) * h, cz + (b - 0.5) * sz); dm.rotation.set(0, 0, 0.12); dm.scale.set(1, 1, 1); dm.updateMatrix(); rainMesh.setMatrixAt(i, dm.matrix); } rainMesh.instanceMatrix.needsUpdate = true; };
  const clouds = new THREE.Group(); scene.add(clouds);
  { const r = rng(9); for (let k = 0; k < 44; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(7 + r() * 7, 0), kit.mat(0x8c949e)); c.position.set((r() - 0.5) * 90, 34 + r() * 10, -10 + (r() - 0.5) * 60); c.scale.y = 0.45; clouds.add(c); } }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    heat: lab('SCORCHING HEAT', { color: '#ffcf7a' }), rain: lab('POUNDING RAIN', { color: '#bfe3ff' }), box: lab('PLAIN MUD BOX'), oven: lab('OVEN!', { color: '#ff7a4a' }),
    mix: lab('EARTH + STRAW + DUNG'), cm: lab('30 CM THICK'), cool: lab('COOL INSIDE', { color: '#9fdcff' }), door: lab('UNDER 1 M'), duck: lab('DUCK!', { color: '#ffcf7a' }),
    couple: lab('YOUNG COUPLES'), grand: lab('GRANDPARENTS'), eight: lab('FIGURE EIGHT'), terr: lab('ROOF TERRACES'), enemy: lab('ENEMY: RAIN', { color: '#bfe3ff' }), wash: lab('WASHING AWAY', { color: '#ff9a7a' }),
    paint: lab('RED · BLACK · WHITE'), burn: lab('STONE BURNISHED'), varn: lab('NÉRÉ POD VARNISH'), renew: lab('REPAINT BEFORE RAINS'),
    title: lab('TIÉBÉLÉ'), sub: lab('Painted houses · Burkina Faso'),
  };
  const B = { visit: kit.bubble(scene, 'Knock knock!', [0, 0, 0], 3), smug: kit.bubble(scene, 'Too easy.', [0, 0, 0], 3), oof: kit.bubble(scene, 'Oof…', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false })); scene.add(sunDisc);
  const sunRays = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 5), new THREE.MeshBasicMaterial({ color: 0xffc23a, fog: false, side: THREE.DoubleSide })); scene.add(m); sunRays.push(m); }

  // ---------------- timeline ----------------
  const station = t => t < T0(1) ? [-235, 0] : t < T0(3) ? [NV.x, NV.z] : (t >= T0(12) && t < T0(14)) ? [NV.x, NV.z] : [0, 4];
  const wallsT0 = T0(3) + 1.2, wallsT1 = T1(3) - 0.4;
  const doorShrink = wt(/shrink/i, 6, 0.6);
  const twistT = T0(9) + 0.3;
  const coupleT = T0(10) + 0.2, grandT = wt(/grandparents/i, 10, 1.6);
  const paintT0 = T0(14) + 0.4, paintT1 = T1(14) + 0.2;
  const villageT = T0(14) + 1.5;
  const varnT0 = wt(/varnish/i, 16, 1.2), varnT1 = varnT0 + 2.6;
  let skyTex = null; const stormCol = new THREE.Color(), skyCol = new THREE.Color(P.skyHorizon), stormDark = new THREE.Color(0x6a7480);
  let villagePainted = null;
  const walkTo = (p, a, b, k) => { p.position.set(lerp(a[0], b[0], k), 0, lerp(a[1], b[1], k)); p.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); };
  on(t => {
    const [sx, sz] = station(t); sun.target.position.set(sx, 0, sz);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(prog(t, T0(18) - 0.3, 1.4));
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.position.set(sx + 120 + 120 * prog(t, T0(18) - 0.3, 1.4), sun.position.y, sz + 140);
    const rainHook = t >= wt(/pounding/i, 0, 3.0) - 0.1 && t < T0(1);
    const storm = rainHook ? 0.8 : (t >= T0(12) && t < T0(14)) ? prog(t, T0(12) + 0.2, 1.0) : (t >= T0(17) && t < T0(17) + 1.9) ? 0.7 : (t >= varnT0 + 1.2 && t < T0(17)) ? 0.45 : 0;
    if (t < T0(18) - 0.3) {
      if (storm > 0.01) { scene.background = stormCol.copy(skyCol).lerp(stormDark, storm); scene.fog.color.copy(scene.background); }
      else { scene.background = skyTex; scene.fog.color.set(P.skyHorizon); }
    }
    const flash = (t > T0(12) + 1.3 && t < T0(12) + 1.5) || (rainHook && t > T0(1) - 0.45 && t < T0(1) - 0.3) ? 1 : 0;
    hemi.intensity = (1.5 - 0.5 * prog(t, T0(18) - 0.3, 1.4)) * (1 - 0.45 * storm) + flash * 1.5;
    sun.intensity = 2.6 * (1 - 0.6 * storm) + flash * 2;

    // hook alley life
    if (t < T0(1) + 0.2) {
      alley.forEach((a, n) => a.p.position.set(a.x0 + a.v * t, a.kid ? Math.abs(Math.sin(t * 10 + n)) * 0.12 : 0, a.z));
      goats.forEach((g, n) => { g.g.position.set(g.x0 + Math.sin(t * 0.8 + n) * 1.2, 0, g.z); g.g.rotation.y = Math.sin(t * 0.8 + n) > 0 ? 0 : Math.PI; });
    }

    // S1-S2 naive box, S13 it washes away
    const nk = prog(t, T0(1) + 0.15, 0.7, ease.back);
    const slump = t >= T0(13) ? prog(t, T0(13) + 0.6, D(13) - 0.7, ease.inOut) : 0;
    nWalls.forEach(w => { w.piv.scale.set(1 + 0.7 * slump, Math.max(0.01, nk * (1 - 0.75 * slump)), 1 + 0.7 * slump); w.piv.rotation.set(w.out.z * 0.3 * slump, 0, -w.out.x * 0.3 * slump); w.piv.visible = t >= T0(1) && t < T0(14); });
    const rk = prog(t, T0(1) + 0.9, 0.5, ease.in);
    nRoof.visible = t >= T0(1) + 0.9 && t < T0(14); nRoof.position.y = 2.7 * Math.max(0.01, 1 - 0.75 * slump) + 0.12 + 10 * (1 - rk); nRoof.rotation.z = 0.12 * slump;
    nFloor.visible = t >= T0(1) && t < T0(14);
    const ovenK = t >= T0(2) && t < T0(3) ? prog(t, T0(2) + 0.6, 1.8) : 0;
    nvMat.emissiveIntensity = ovenK * (0.35 + 0.15 * Math.sin(t * 7));
    beam.material.opacity = t >= T0(2) && t < T0(3) ? 0.32 * prog(t, T0(2) + 0.2, 0.6) * (0.85 + 0.15 * Math.sin(t * 9)) : 0; beam.visible = beam.material.opacity > 0.01;
    nPeople.forEach((p, n) => { p.visible = t >= T0(1) + 1.2 && t < T0(3); p.rotation.z = t >= T0(2) ? Math.sin(t * 5 + n) * 0.12 : 0; p.position.y = 0; });
    heatWaves.forEach(h => { const k = ((t * 0.9 + h.ph) % 1); h.m.visible = ovenK > 0.05; h.m.position.set(NV.x + h.x + Math.sin(t * 3 + h.ph * 9) * 0.3, 3.0 + k * 3.5, NV.z + h.z); h.m.rotation.set(0, Math.sin(t + h.ph) * 0.5, Math.sin(t * 4 + h.ph * 7) * 0.2); h.m.material.opacity = 0.65 * (1 - k) * ovenK; });
    puddle.visible = t >= T0(13) && t < T0(14); puddle.scale.setScalar(2.5 + 6 * slump);

    // rain
    const rainNV = t >= T0(12) + 1.0 && t < T0(14), rainCourt = (t >= varnT0 + 1.2 && t < T0(17)) || (t >= T0(17) && t < T0(17) + 1.9);
    rainMesh.visible = rainHook || rainNV || rainCourt;
    if (rainHook) setRain(t, -170, 0, 0, 60, 16, 14);
    else if (rainNV) setRain(t, NV.x, 0, NV.z, 22, 22, 16);
    else if (rainCourt) setRain(t, 2, 0, 8, 28, 22, 14);
    clouds.visible = t >= T0(12) && t < T0(14);
    clouds.position.set(NV.x + lerp(35, 0, prog(t, T0(12), 2.0, ease.out)), 0, NV.z - 10);
    clouds.children.forEach((c, n) => (c.rotation.y = t * 0.1 + n));

    // S3 mixing + walls rise; S4 x-ray
    const mixOn = t >= T0(3) - 0.05 && t < T0(4);
    mixTop.rotation.y = t * 1.6;
    clumps.forEach((c, n) => { const s = ((t * 1.2 + n / 12) % 1), src = piles[n % 3].position; c.visible = mixOn; c.position.set(lerp(src.x, WK.x, s), 0.9 + Math.sin(s * Math.PI) * 1.4, lerp(src.z, WK.z, s)); c.rotation.set(t * 3 + n, t * 2, 0); });
    stompers.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n * 1.5)) * 0.18 + 0.35; p.position.x = WK.x + Math.cos(t * 0.9 + n * 3) * 0.7; p.position.z = WK.z + Math.sin(t * 0.9 + n * 3) * 0.7; p.rotation.y = -t * 0.9 - n * 3; p.visible = t < T0(5); });
    const rise = t < T0(3) ? 0 : prog(t, wallsT0, wallsT1 - wallsT0, ease.inOut);
    h1.visible = t >= T0(3);
    h1Walls.scale.y = Math.max(0.01, rise);
    h1Roof.visible = t >= wallsT1 - 0.05; h1Roof.position.y = 3 * (1 - prog(t, wallsT1 - 0.05, 0.4, ease.out));
    builders.forEach((p, n) => { p.visible = t >= T0(3) && t < T0(5); p.userData.arm.rotation.x = -0.6 + Math.sin(t * 5 + n) * 0.6; p.rotation.y = Math.atan2(H1.x - p.position.x, H1.z - p.position.z); });
    dimBar.visible = t >= wt(/thirty|30/i, 3, 3.2) - 0.1 && t < T0(4); dimBar.scale.z = Math.max(0.01, pk(t, wt(/thirty|30/i, 3, 3.2) - 0.1));
    const xr = t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 0.2, 0.5) * (1 - prog(t, T1(4) - 0.2, 0.2)) : 0;
    h1Bare.opacity = 1 - 0.7 * xr; h1Bare.depthWrite = xr < 0.5; h1Roof.visible = h1Roof.visible && xr < 0.5;
    coolBox.material.opacity = 0.45 * xr * (0.8 + 0.2 * Math.sin(t * 4)); coolBox.visible = xr > 0.01;
    if (t >= T0(4) && t < T0(5)) heatWaves.forEach((h, n) => { const k = ((t * 0.9 + h.ph) % 1); h.m.visible = true; const a = n / 16 * Math.PI * 2; h.m.position.set(H1.x + Math.cos(a) * 5.2, 0.4 + k * 3.6, H1.z + Math.sin(a) * 4.4); h.m.rotation.set(0, -a + Math.PI / 2, Math.sin(t * 4 + h.ph * 7) * 0.2); h.m.material.opacity = 0.7 * (1 - k); });

    // S5-S6 visitors and the shrinking door
    const sh = prog(t, doorShrink, 1.0, ease.back);
    setDoor(lerp(1.6, 0.8, sh), lerp(2.2, 0.95, sh));
    const dzF = H1.z + HD / 2;
    visitors.forEach((v, n) => {
      v.visible = t >= T0(5) && t < T0(7);
      const k = prog(t, T0(5) + 0.3 + n * 0.5, 3.0, ease.linear);
      const blocked = t >= doorShrink && n > 0;
      const zz = lerp(dzF + 12 + n * 2, blocked ? dzF + 1.4 + n * 0.6 : dzF - 0.8, Math.min(1, k * (blocked ? 1.2 : 1)));
      const sx = blocked ? lerp(n * 0.6 - 0.6, n === 1 ? -1.7 : -2.7, prog(t, doorShrink + 0.2, 0.8)) : n * 0.6 - 0.6; walkTo(v, [sx, dzF + 12], [sx, zz], 1); v.rotation.y = Math.PI; v.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.05;
      if (n === 0 && zz < dzF - 0.3) v.visible = false;
      if (blocked && k * 1.2 > 1) v.rotation.y = Math.PI + Math.sin(t * 3 + n) * 0.6;
    });
    // S7 the intruder ducks
    { const on7 = t >= T0(7) && t < T0(8); intruder.visible = on7;
      const k = prog(t, T0(7) + 0.2, D(7) - 0.4, ease.linear), z = lerp(dzF + 3.5, dzF - 0.8, k), stoop = clamp((dzF + 1.6 - z) / 1.0);
      intruder.position.set(0, -0.35 * stoop, z); intruder.rotation.set(-1.0 * stoop, Math.PI, 0); if (z < dzF - 0.6) intruder.visible = false;
      sentry.visible = on7 || (t >= T0(8) && t < T0(9)); sentry.rotation.y = 0.6; sentry.userData.arm.rotation.x = Math.sin(t * 3) * 0.3; }

    // S9-S10 the court pops up, couple + elder
    others.forEach((g, n) => { const ta = twistT + n * 0.12; const k = pk(t, ta, 0.5); g.visible = t >= ta; if (g.visible) g.scale.set(1, Math.max(0.01, k), 1); });
    lowWalls.visible = t >= twistT;
    const gk = pk(t, grandT - 0.3, 0.6); h2.visible = t >= grandT - 0.3; h2.scale.set(1, Math.max(0.01, gk), 1); h2.position.set(0, 0, 0);
    couple.forEach((p, n) => { p.visible = t >= coupleT && t < T0(11); p.rotation.y = n ? -0.3 : 0.3; p.position.y = Math.abs(Math.sin(t * 4 + n)) * 0.04; });
    elder.visible = child.visible = t >= grandT && t < T0(11); child.position.y = Math.abs(Math.sin(t * 8)) * 0.1;
    // S11 terraces: millet spreads, people climb
    const terr = t >= T0(11) - 0.05;
    millet.forEach((m, n) => { const k = prog(t, T0(11) + 0.4 + n * 0.25, 0.8, ease.out); m.visible = terr && k > 0.01; m.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
    ladders.forEach(l => (l.visible = t >= twistT + 0.6));
    roofPeople.forEach((p, n) => { p.visible = t >= T0(11) && t < T0(12) + 0.1; p.rotation.y = t * 0.8 + n; p.position.y = [HH + 0.28, HH2 + 0.28, 2.98][n] + Math.abs(Math.sin(t * 3 + n)) * 0.04; });
    { const k = prog(t, T0(11) + 0.2, D(11), ease.linear); climber.visible = t >= T0(11) && t < T0(12); climber.position.set(H1.x - HW / 2 - 1.15 + k * 0.85, k * 2.9, H1.z + 0.6); climber.rotation.y = Math.PI / 2; }

    // court life
    const life = t >= T0(5) && !(t >= T0(12) && t < T0(14)) && !(t >= T0(15) && t < T0(16)) && t < T0(19);
    walkers.forEach((w, n) => { w.p.visible = life; if (!life) return; const a = w.a0 + w.v * t; w.p.position.set(Math.sin(a) * w.r * 1.2, Math.abs(Math.sin(t * 7 + n)) * 0.05, w.cz + Math.cos(a) * w.r * 0.85); w.p.rotation.y = a + (w.v > 0 ? Math.PI / 2 : -Math.PI / 2); });
    chickens.forEach(c => { const on = t >= T0(3) && !(t >= T0(12) && t < T0(14)); c.g.visible = on; if (!on) return; const k = (t * 0.25 + c.ph * 0.13) % 1, x = c.x + Math.sin(k * 6.28) * 1.6, z = c.z + Math.cos(k * 6.28 * 2) * 0.8; c.g.position.set(x, 0, z); c.g.rotation.set(0, -k * 6.28, Math.max(0, Math.sin(t * 9 + c.ph)) * 0.5); });

    // S14 painting + S17 renewal
    let clipY = -0.1, fade = 1;
    if (t >= paintT0) clipY = lerp(-0.1, 3.4, prog(t, paintT0, paintT1 - paintT0, ease.inOut));
    if (t >= T0(17)) { fade = 1 - 0.65 * prog(t, T0(17) + 0.2, 1.6); const re = T0(17) + 2.0; if (t >= re) { clipY = lerp(-0.1, 3.4, prog(t, re, T1(17) - re - 0.1, ease.inOut)); fade = 1; } }
    paintClip.constant = clipY;
    courtPaint.forEach(m => { m.opacity = fade; m.transparent = fade < 0.999; });
    courtPaintMeshes.forEach(m => (m.visible = t >= paintT0 - 0.05));
    const paintOn = (t >= T0(14) && t < T0(15)) || (t >= T0(17) + 1.6 && t < T0(18));
    painters.forEach((p, n) => { p.visible = paintOn; p.userData.arm.rotation.x = -0.9 - 0.6 * Math.abs(Math.sin(t * 5 + n * 0.8)) + (clipY > 2.2 ? -0.5 : 0); p.position.y = 0; });
    const vp = t >= villageT;
    if (vp !== villagePainted) { villagePainted = vp; village.forEach(v => v.meshes.forEach(m => (m.material = vp ? v.pm : bareMat))); }

    // S15 burnishing close-up on H1 front left
    const bOn = t >= T0(15) && t < T0(16);
    const fz = H1.z + HD / 2 + 0.07;
    stones.forEach((s, n) => { s.visible = bOn; const cx = -2.0 + n * 0.7 + Math.sin(t * 0.9) * 0.3, cy = 1.35 + n * 0.25; s.position.set(cx + Math.cos(t * 9 + n * 2) * 0.16, cy + Math.sin(t * 9 + n * 2) * 0.12, fz); s.rotation.z = t * 6; });
    hands.forEach((h, n) => { h.visible = bOn; const s = stones[n].position; h.position.set(s.x, s.y - 0.02, s.z + 0.27); });
    shine.visible = bOn; shine.position.set(lerp(-2.9, -0.5, ((t - T0(15)) * 0.55) % 1), 1.35, fz + 0.02); shine.material.opacity = bOn ? 0.22 + 0.08 * Math.sin(t * 8) : 0;
    // S16 pot + varnish sweep + drops
    const pOn = t >= T0(16) - 0.05 && t < T0(17);
    flames.forEach((f, n) => { f.visible = pOn; const a = n * 1.26; f.position.set(POT.x + Math.cos(a) * 0.3, 0.3 + Math.abs(Math.sin(t * 11 + n)) * 0.1, POT.z + Math.sin(a) * 0.3); f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 13 + n * 2)); });
    pods.forEach((p, n) => { p.visible = pOn; const a = t * 1.8 + n * 0.9, r = 0.25 + (n % 3) * 0.1; p.position.set(POT.x + Math.cos(a) * r, 1.27 + Math.sin(t * 7 + n) * 0.03, POT.z + Math.sin(a) * r); p.rotation.set(Math.PI / 2, 0, a); });
    steam.forEach((s, n) => { const k = (t * 0.7 + n / 8) % 1; s.visible = pOn; s.position.set(POT.x + Math.sin(n * 2 + t) * 0.3, 1.4 + k * 2.2, POT.z + Math.cos(n * 3) * 0.2); s.scale.setScalar(0.6 + k * 1.6); s.material.opacity = 0.45 * (1 - k); });
    brew.visible = pot.visible = true;
    const vk = prog(t, varnT0, varnT1 - varnT0, ease.inOut);
    varnishClip.constant = t >= varnT0 ? H1.x - HW / 2 + vk * HW : -100;
    varnish.visible = t >= varnT0 && t < T0(17);
    brush.visible = t >= varnT0 - 0.3 && t < varnT1 + 0.3; brush.position.set(H1.x - HW / 2 + vk * HW, 0, fz + 0.55); brush.userData.arm.rotation.x = -1.2 + Math.sin(t * 9) * 0.5;
    drops.forEach((d, n) => { const k = (t * 0.8 + d.ph) % 1; d.d.visible = t >= varnT0 + 1.2 && t < T0(17); d.d.position.set(H1.x + d.x, lerp(HH - 0.1, 0.1, k), fz + 0.06 + (k > 0.92 ? (k - 0.92) * 4 : 0)); });

    // Gus: the door gag (S8) and the finale (S19)
    let gOn = false;
    gus.scale.setScalar(0.55);
    if (t >= T0(8) && t < T0(9)) {
      gOn = true; const k = prog(t, T0(8) + 0.1, D(8) * 0.6, ease.linear), z = lerp(dzF + 3.2, dzF - 0.05, k), walking = k < 1;
      gus.position.set(0.1, walking ? Math.abs(Math.sin(t * 11)) * 0.05 : 0, z);
      gus.rotation.set(0, walking ? Math.PI / 2 : lerp(Math.PI / 2, -0.4, prog(t, T0(8) + 0.1 + D(8) * 0.6, 0.4)), walking ? -0.12 + Math.sin(t * 11) * 0.06 : -0.18);
      gus.userData.flap(t, false);
    }
    if (t >= T0(19)) {
      gOn = true;
      const k = prog(t, T0(19), 0.75, ease.out); gus.scale.setScalar(0.55);
      gus.position.set(GP.x + lerp(-3, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(19) + 1.2 && ((t - T0(19) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays (after the camera is placed) ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const _f = V3(), _r = V3(), _u = V3(), sunPos = V3(), ASP = 9 / 16;
  const nearHead = (o, cam, obj, local, t, t0, dx = 0.08, frac = 0.085) => {
    const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(local));
    const [hx, hy] = toScreen(hd, cam);
    // screen units of screenPlace: x in half-widths, y in half-widths too (frame height = ±1.78); keep bubbles above the caption band
    screenPlace(o, cam, clamp(hx * ASP + dx, -0.75, 0.35), clamp(hy + 0.15, 0.32, 0.95), frac, pk(t, t0));
  };
  const post = (t, cam) => {
    const sunOn = (t < wt(/pounding/i, 0, 3.0) - 0.1) || (t >= T0(2) && t < T0(3)) || (t >= T0(4) && t < T0(5));
    sunDisc.visible = sunOn; sunRays.forEach(m => (m.visible = sunOn));
    if (sunOn) {
      cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
      sunPos.copy(cam.position).addScaledVector(_f, 120).addScaledVector(_u, 52).addScaledVector(_r, 30);
      const pulse = 1 + 0.1 * Math.sin(t * 7);
      sunDisc.position.copy(sunPos); sunDisc.quaternion.copy(cam.quaternion); sunDisc.scale.setScalar(pulse);
      sunRays.forEach((m, n) => { const a = n / 12 * Math.PI * 2 + t * 0.9; m.position.copy(sunPos).addScaledVector(_r, Math.cos(a) * 14 * pulse).addScaledVector(_u, Math.sin(a) * 14 * pulse).addScaledVector(_f, 0.5); m.quaternion.copy(cam.quaternion); m.rotateZ(a - Math.PI / 2); });
    }
    const TOP = 1.05, TOP2 = 0.6;
    shown(Lb.heat, t, wt(/scorching/i, 0, 1.8) - 0.1, wt(/pounding/i, 0, 3.0) - 0.1, 0, TOP, 0.123, cam);
    shown(Lb.rain, t, wt(/pounding/i, 0, 3.0) - 0.1, T0(1), 0, TOP, 0.123, cam);
    shown(Lb.box, t, T0(1) + 0.5, T0(2), 0, TOP, 0.116, cam);
    shown(Lb.oven, t, wt(/oven/i, 2, 3.0) - 0.1, T0(3), 0, TOP, 0.13, cam);
    shown(Lb.mix, t, wt(/straw/i, 3, 1.0) - 0.1, wt(/thirty|30/i, 3, 3.2) - 0.1, 0, TOP, 0.085, cam);
    shown(Lb.cm, t, wt(/thirty|30/i, 3, 3.2) - 0.1, T0(4), 0, TOP, 0.123, cam);
    shown(Lb.cool, t, wt(/cool/i, 4, 2.5) - 0.3, T0(5), 0, TOP, 0.123, cam);
    if (t >= T0(5) + 1.6 && t < doorShrink) nearHead(B.visit, cam, visitors[1], V3(0, 1.9, 0), t, T0(5) + 1.6, 0.0, 0.08); else B.visit.visible = false;
    shown(Lb.door, t, wt(/less|metre|meter/i, 6, 1.6) - 0.1, T0(7), 0, TOP, 0.13, cam);
    shown(Lb.duck, t, wt(/duck/i, 7, 1.5) - 0.1, T0(8), 0, TOP, 0.13, cam);
    if (t >= T0(7) + 2.4 && t < T0(8)) nearHead(B.oof, cam, sentry, V3(0, 1.9, 0), t, T0(7) + 2.4, -0.05, 0.075); else B.oof.visible = false;
    const smugT = T0(8) + 0.3 + D(8) * 0.6; if (t >= smugT && t < T0(9)) nearHead(B.smug, cam, gus, V3(0.68, 1.4, 0), t, smugT, 0.0, 0.08); else B.smug.visible = false;
    shown(Lb.couple, t, coupleT + 0.2, grandT - 0.1, 0, TOP, 0.116, cam);
    shown(Lb.grand, t, grandT - 0.1, T0(11), 0, TOP, 0.116, cam);
    shown(Lb.eight, t, wt(/eight/i, 10, 3.6) - 0.1, T0(11), 0, TOP2, 0.094, cam);
    shown(Lb.terr, t, T0(11) + 0.5, T0(12), 0, TOP, 0.116, cam);
    shown(Lb.enemy, t, wt(/enemy/i, 12, 1.0) - 0.1, T0(13), 0, TOP, 0.123, cam);
    shown(Lb.wash, t, wt(/washing/i, 13, 2.0) - 0.1, T0(14), 0, TOP, 0.123, cam);
    shown(Lb.paint, t, wt(/red/i, 14, 2.2) - 0.1, T0(15), 0, TOP, 0.102, cam);
    shown(Lb.burn, t, wt(/burnish/i, 15, 0.6) - 0.1, T0(16), 0, TOP, 0.109, cam);
    shown(Lb.varn, t, varnT0 - 0.1, T0(17), 0, TOP, 0.102, cam);
    shown(Lb.renew, t, wt(/repaint/i, 17, 2.0) - 0.1, T0(18), 0, TOP, 0.087, cam);
    shown(Lb.title, t, T0(18) + 0.5, T0(19), 0, 1.12, 0.13, cam);
    shown(Lb.sub, t, T0(18) + 1.0, T0(19), 0, 0.8, 0.06, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy - 0.06, -0.37), 0.09, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const span = (i, j) => T0(j) - T0(i);
  // S0 hook: fast low run down the alley between the houses
  dir.follow(0, (t, u) => { const x = lerp(-305, -190, u); return { pos: [x, 1.5 + Math.sin(t * 2.6) * 0.2, Math.sin(t * 1.9) * 0.7], look: [x + 12, 2.6, Math.sin(t * 1.9 + 0.6) * 1.3] }; });
  // S1 naive box builds
  dir.follow(T0(1), orbitF(NV.x, 0, NV.z, 12, 8.5, 5.5, 3.6, -0.2, 1.4, 1.2));
  // S2 push into the sun-baked doorway
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [NV.x + lerp(7, -1.2, k), lerp(4.6, 1.8, k), NV.z + lerp(10, 5.0, k)], look: [NV.x + lerp(1.5, 0, k), lerp(1.2, 1.1, k), NV.z] }; });
  // S3 from the mixing pit to the rising thick walls
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(WK.x + 4.5, -6.5, k), lerp(2.6, 5.2, k), lerp(WK.z + 5.0, H1.z + 6.5, k)], look: [lerp(WK.x - 0.5, -2.0, k), lerp(0.6, 2.2, k), lerp(WK.z, H1.z + 1.8, k)] }; });
  // S4 x-ray: orbit the house, heat outside, cool inside
  dir.follow(T0(4), orbitF(H1.x, 0, H1.z, 11, 8, 7.0, 4.5, 1.4, -0.6, 1.2));
  // S5-S6 behind the visitors walking up to the door, door shrinks
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(clamp((t - T0(5)) / span(5, 7))); const a = lerp(1.25, 0.3, k), r = lerp(11, 5.8, k); return { pos: [Math.sin(a) * r, lerp(3.2, 1.6, k), H1.z + HD / 2 + Math.cos(a) * r], look: [lerp(-1.2, -0.2, k), lerp(1.0, 0.8, k), H1.z + HD / 2] }; });
  // S7 low side view of the intruder ducking
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(5.0, 1.9, k), lerp(1.6, 0.9, k), lerp(H1.z + 6.5, H1.z + 3.9, k)], look: [0, 0.7, lerp(H1.z + 4.2, H1.z + 2.4, k)] }; });
  // S8 Gus waddles in
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-3.0, -0.9, k), lerp(1.2, 0.6, k), lerp(H1.z + 6.8, H1.z + 3.6, k)], look: [0.1, 0.5, lerp(H1.z + 4.4, H1.z + 2.4, k)] }; });
  // S9-S10 orbit while the court pops up
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(clamp((t - T0(9)) / span(9, 11))); const a = lerp(-1.1, 1.2, k), r = lerp(26, 15, k); return { pos: [5 + Math.sin(a) * r, lerp(11, 4.5, k), 4 + Math.cos(a) * r], look: [lerp(0, 8, k), lerp(0, 1.6, k), lerp(-2, 5, k)] }; });
  // S11 rise up the ladder to the terraces
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4.5, -6.5, k), lerp(2.0, 7.5, k), lerp(H1.z + 7, H1.z + 8.5, k)], look: [lerp(-1.5, 2, k), lerp(2.2, 2.6, k), lerp(H1.z + 2, H1.z - 1, k)] }; });
  // S12-S13 storm rolls in over the naive box, it melts
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(clamp((t - T0(12)) / span(12, 14))); return { pos: [NV.x + lerp(14, 7, k), lerp(4, 4.2, k), NV.z + lerp(16, 9, k)], look: [NV.x + lerp(4, 0, k), lerp(10, 1.2, ease.inOut(clamp((t - T0(12)) / span(12, 14) * 1.3))), NV.z + lerp(-6, 0, k)] }; });
  // S14 painting the court
  dir.follow(T0(14), orbitF(4.5, 0, 6, 12.5, 8.5, 4.5, 3.0, 1.0, -0.8, 1.2));
  // S15 close burnish
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2.6, -0.6, k), lerp(1.7, 1.5, k), H1.z + HD / 2 + lerp(2.0, 1.6, k)], look: [lerp(-1.9, -1.2, k), 1.45, H1.z + HD / 2] }; });
  // S16 pot to the varnished wall
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), m = ease.inOut(clamp((t - T0(16)) / 1.6)); return { pos: [lerp(POT.x + 1.4, 2.8, m) + k * -1.6, lerp(2.6, 2.0, m), lerp(POT.z + 1.7, H1.z + HD / 2 + 3.6, m)], look: [lerp(POT.x, 0, m), lerp(1.1, 1.4, m), lerp(POT.z, H1.z + HD / 2, m)] }; });
  // S17 rain then renewal
  dir.follow(T0(17), orbitF(3, 0, 6, 14, 10, 6.5, 4.0, -0.9, 0.8, 1.2));
  // S18 golden hero over the whole court
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); const a = lerp(1.4, -0.4, k), r = lerp(36, 22, k); return { pos: [3 + Math.sin(a) * r, lerp(18, 7, k), 0 + Math.cos(a) * r], look: [3, lerp(0, 2, k), 0] }; });
  // S19 Gus on the painted low wall, camera pushes toward him
  const FIN_A0 = 0.75, FIN_A1 = 0.3, FIN_E = 0.33;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.8; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(19), (t, u) => {
    const G = GP.clone(); G.y += 0.33;
    const k = ease.linear(u), d = lerp(5.0, 3.6, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    const pos = G.clone().addScaledVector(fw, d);
    const toG = G.clone().sub(pos).normalize();
    const right = toG.clone().cross(V3(0, 1, 0)).normalize();
    const look = pos.clone().addScaledVector(toG.applyAxisAngle(right, 0.25), 10);
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const punchT = [wt(/scorching/i, 0, 1.8), T0(2) + 0.1, wt(/oven/i, 2, 3.0), wt(/thirty|30/i, 3, 3.2), wt(/cool/i, 4, 2.5), doorShrink + 0.4, wt(/one|metre|meter/i, 6, 2.0), wt(/duck/i, 7, 1.5), wt(/smug/i, 8, 2.6), T0(9) + 0.1, grandT, wt(/eight/i, 10, 3.6), wt(/enemy/i, 12, 1.0), wt(/washing/i, 13, 2.0), T0(14) + 0.1, wt(/shines/i, 15, 2.6), varnT0, wt(/rain/i, 16, 4.6), wt(/repaint/i, 17, 2.0), T0(18) + 0.5];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wt(/scorching/i, 0, 1.8), wt(/pounding/i, 0, 3.0), T0(1) + 0.5, wt(/oven/i, 2, 3.0), wt(/straw/i, 3, 1.0), wt(/thirty|30/i, 3, 3.2), wt(/cool/i, 4, 2.5), T0(5) + 1.6, wt(/less|metre|meter/i, 6, 1.6), wt(/duck/i, 7, 1.5), wt(/smug/i, 8, 2.6), coupleT + 0.2, grandT, T0(11) + 0.5, wt(/enemy/i, 12, 1.0), wt(/red/i, 14, 2.2), wt(/burnish/i, 15, 0.6), varnT0, wt(/repaint/i, 17, 2.0), T0(18) + 0.5, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.4, type: 'thud' }, { t: doorShrink + 0.5, type: 'thud' }, { t: T0(12) + 1.3, type: 'thud' }, { t: wallsT1, type: 'thud' }, { t: wt(/shines/i, 15, 2.6), type: 'ding' }, { t: T0(9), type: 'ding' });
  for (let i = 0; i < 6; i++) sfx.push({ t: twistT + i * 0.36, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: the door shots must see the doorway
  scene.updateMatrixWorld(true);
  const occ = []; court.traverse(o => o.isMesh && occ.push(o)); lowWalls.traverse(o => o.isMesh && occ.push(o));
  if (!kit.isClear(occ, [-2.2, 0.9, H1.z + 6.2], [0.1, 0.55, H1.z + HD / 2], 0.3)) console.error('tiebele: Gus door shot blocked');
  if (!kit.isClear(occ, [GP.x + 5, GP.y + 2, GP.z + 4], [GP.x, GP.y + 0.4, GP.z], 0.3)) console.error('tiebele: finale shot blocked');
  console.error(`tiebele: ${village.length} village houses, ${others.length} court buildings, ${courtPaintMeshes.length} painted skins`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

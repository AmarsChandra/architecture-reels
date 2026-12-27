// Tacoma Narrows Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X, strait along Z. 1940 + 1950 bridges at z = 0, the 2007 twin at z = Z2.
import { SPAN, XT, XA, SHORE, DY, TY, Z2, cableY, height, terrain, rippleTexture, chop, bake, setRod, unitRod, ferry, twistArrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, fb) => { const w = W.find(w => re.test(w.w)); return w ? w.s : fb; };
  scene.fog.near = 520; scene.fog.far = 2300;
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();
  scene.add(camera);
  const sm = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

  // ---------------- materials ----------------
  const M = {
    st40: kit.mat(0x8c9a90, { unique: true }), st50: kit.mat(0x5f8a72, { unique: true }), st07: kit.mat(0x7f9c8e, { unique: true }),
    road: kit.mat(0x4d5257, { unique: true }), line: kit.mat(0xf2c14e, { unique: true }), white: kit.mat(0xf4f4f0, { unique: true }),
    conc: kit.mat(0xcfc8bb, { unique: true }), cable: kit.mat(0x3c4247, { unique: true }), lamp: kit.mat(0xfff2c4, { unique: true, emissive: 0xffe08a, emissiveIntensity: 0.4 }),
    walk: kit.mat(0xb9b3a8, { unique: true }),
  };

  // ---------------- world ----------------
  const sea0 = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, map: rippleTexture() }));
  sea0.rotation.x = -Math.PI / 2; sea0.position.y = -0.6; sea0.receiveShadow = true; scene.add(sea0);
  const sea = chop(scene, 0x67acd0, 240, 60); sea.position.y = -0.45;
  terrain(scene);
  const rT = rng(4);
  // forests on both bluffs (baked into a couple of meshes)
  const forest = new THREE.Group(); scene.add(forest);
  for (let n = 0; n < 900; n++) {
    const sx = rT() < 0.5 ? -1 : 1, x = sx * (SHORE + 14 + Math.pow(rT(), 1.4) * 420), z = -760 + rT() * 1520;
    if (Math.abs(z) < 22 || Math.abs(z - Z2) < 22) continue;
    const h = height(x, z); if (h < 4) continue;
    kit.tree(forest, [x, h - 0.3, z], 2.4 + rT() * 1.8);
  }
  bake(forest);
  // houses on the Tacoma side (and a few on the west side)
  const town = new THREE.Group(); scene.add(town);
  for (let n = 0; n < 160; n++) {
    const sx = n % 5 ? 1 : -1, x = sx * (SHORE + 170 + rT() * 420), z = -620 + rT() * 1240;
    if (Math.abs(z) < 30 || Math.abs(z - Z2) < 30) continue;
    const h = height(x, z), w = 8 + rT() * 6, d = 7 + rT() * 5;
    kit.box(town, [w, 5 + rT() * 3, d], [0xe9e2d4, 0xd9c8b0, 0xc7d3da, 0xe6d3c2][n % 4], [x, h - 1, z]);
    const roof = kit.box(town, [w + 0.8, 1.6, d + 0.8], [0x8a5a44, 0x5d6470, 0x7a4a3a][n % 3], [x, h + 5.5, z]); roof.rotation.y = 0;
  }
  bake(town);
  // approach roads, anchorages, piers
  const fixed = new THREE.Group(); scene.add(fixed);
  for (const s of [-1, 1]) {
    kit.box(fixed, [700, 0.6, 14], 0x5b6066, [s * (XA + 340), DY - 0.6, 0]);
    kit.box(fixed, [700, 0.05, 0.3], 0xf2c14e, [s * (XA + 340), DY, 0]);
    kit.box(fixed, [34, 16, 30], 0xcfc8bb, [s * XA, DY - 14, 0]);
    kit.box(fixed, [16, 22, 34], 0xcfc8bb, [s * XT, -14, 0]);
  }
  bake(fixed);
  const fixed2 = new THREE.Group(); scene.add(fixed2);
  for (const s of [-1, 1]) {
    kit.box(fixed2, [700, 0.6, 18], 0x5b6066, [s * (XA + 340), DY - 0.6, Z2]);
    kit.box(fixed2, [34, 16, 32], 0xcfc8bb, [s * XA, DY - 14, Z2]);
    kit.box(fixed2, [16, 22, 34], 0xcfc8bb, [s * XT, -14, Z2]);
  }
  const twinFixed = bake(fixed2);

  // swaying foreground trees on the Tacoma bluff (S6)
  const swayTrees = [];
  for (let n = 0; n < 22; n++) { const x = 640 + rT() * 90, z = 28 + rT() * 90; swayTrees.push(kit.tree(scene, [x, height(x, z) - 0.3, z], 2.6 + rT() * 1.5)); }

  // ferry crossing the strait + gulls (hook)
  const fer = ferry(kit, scene);
  for (let n = 0; n < 6; n++) kit.car(fer, [-8 + (n % 3) * 5.2 + 8, 0, n < 3 ? -2.2 : 2.2], P.cars[n % 7]).scale.setScalar(0.9);
  const gulls = [];
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.3, 0.38, 0.42], 0xffffff, [0, 0, 0], { center: true });
    kit.box(g, [0.35, 0.12, 0.2], 0xf2b632, [0.75, 0, 0], { center: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.2; g.add(pv); kit.box(pv, [0.55, 0.06, 1.5], 0xe9edf0, [0, 0, s * 0.75], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wings, r: 7 + (n % 5) * 2.4, h: 6 + (n % 4) * 1.8, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });
  }
  // dashed "?" line across the gap (hook)
  const dashes = [];
  for (let n = 0; n < 48; n++) { const x = -XA + (n + 0.5) * (2 * XA / 48); dashes.push(kit.box(scene, [18, 1.6, 1.6], 0xff4a2e, [x, DY, 0], { center: true })); }

  // ---------------- 1940 bridge ----------------
  const NS = 64, SEG = SPAN / NS;
  function tower(parent, x, z, half, color, strutY) {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    for (const s of [-1, 1]) {
      kit.box(g, [5, TY - 6, 4.5], 0, [0, 6, s * half], { material: color });
      kit.box(g, [6, 2.4, 3.4], 0, [0, TY - 0.2, s * half], { material: color });
    }
    for (const y of strutY) kit.box(g, [3.2, 3.6, half * 2], 0, [0, y, 0], { material: color });
    return bake(g);
  }
  const towers40 = [-1, 1].map(s => tower(scene, s * XT, 0, 7.5, M.st40, [DY - 5, 96, TY - 4]));
  // deck segment builder (1940: two 8 ft solid plate girders)
  function seg40(parent, len, withLamp) {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [len - 0.04, 0.45, 11.6], 0, [0, -0.45, 0], { material: M.road });
    kit.box(g, [len * 0.45, 0.03, 0.25], 0, [0, 0, 0], { material: M.line });
    for (const s of [-1, 1]) {
      kit.box(g, [len, 2.44, 0.3], 0, [0, -1.9, s * 6], { material: M.st40 });
      kit.box(g, [len, 0.25, 1.3], 0, [0, -0.2, s * 5.1], { material: M.walk });
      kit.box(g, [len, 0.12, 0.12], 0, [0, 1.0, s * 5.85], { material: M.white });
      if (withLamp) { kit.box(g, [0.2, 5.4, 0.2], 0, [0, 0, s * 5.5], { material: M.white }); kit.box(g, [0.9, 0.3, 0.5], 0, [0, 5.4, s * 5.2], { material: M.lamp }); }
    }
    kit.box(g, [0.5, 0.6, 11.8], 0, [0, -1.6, 0], { material: M.st40 });
    return bake(g);
  }
  const b40 = new THREE.Group(); scene.add(b40);
  const segs40 = [];
  for (let i = 0; i < NS; i++) { const g = seg40(b40, SEG, i % 2 === 0); g.position.set(-XT + (i + 0.5) * SEG, DY, 0); segs40.push({ g, x: g.position.x, i }); }
  // side spans (static)
  const side40 = [];
  for (const s of [-1, 1]) {
    const grp = new THREE.Group(); b40.add(grp);
    const n = 25, L = (XA - XT) / n;
    for (let k = 0; k < n; k++) { const g = seg40(grp, L, k % 2 === 0); g.position.set(s * (XT + (k + 0.5) * L), DY, 0); }
    side40.push(grp);
  }
  // cables: main span dynamic rods, side spans static
  const cab40 = [], cabPts = NS + 1;
  for (const zs of [-7.5, 7.5]) { const arr = []; for (let k = 0; k < NS; k++) arr.push(unitRod(b40, 0.42, M.cable)); cab40.push({ zs, arr }); }
  const sideCab = new THREE.Group(); b40.add(sideCab);
  for (const zs of [-7.5, 7.5]) for (const s of [-1, 1]) {
    const n = 24; for (let k = 0; k < n; k++) { const xa = s * (XT + (k / n) * (XA - XT)), xb = s * (XT + ((k + 1) / n) * (XA - XT)); kit.rod(sideCab, [xa, cableY(xa), zs], [xb, cableY(xb), zs], 0.42, 0, { material: M.cable }); }
    for (let k = 0; k < n; k++) { const x = s * (XT + ((k + 0.5) / n) * (XA - XT)); kit.rod(sideCab, [x, cableY(x), zs], [x, DY + 0.4, zs * 0.8], 0.07, 0, { material: M.cable }); }
  }
  const sideCabB = bake(sideCab);
  const hang40 = [];
  for (const s of [-1, 1]) for (let i = 0; i < NS; i++) hang40.push({ m: unitRod(b40, 0.08, M.cable), i, s });

  // 1940 deck motion: vertical waves (S3-S7) then torsion (S6-S8)
  const motion40 = (x, t) => {
    const u = (x + XT) / SPAN; if (u <= 0 || u >= 1) return { w: 0, th: 0 };
    const env = Math.sin(Math.PI * u);
    const aF = 4.5 * prog(t, T0(3) + 0.1, 1.2) * (1 - prog(t, T0(5), 0.6));
    const aW = 3.4 * prog(t, T0(5), 0.8) * (1 - prog(t, T0(7) + 0.4, 1.4));
    const w = aF * env * Math.sin((t - T0(3)) * 3.4) + aW * env * Math.sin(2 * Math.PI * 3 * u - t * 4.4);
    const Th = 0.08 * prog(t, T0(6) + 1.2, 2) + 0.74 * prog(t, T0(7) + 0.1, 2.2, ease.inOut);
    return { w, th: Th * Math.sin(2 * Math.PI * u) * Math.sin((t - T0(6)) * 3.1) };
  };
  // collapse: the middle 50 segments let go, centre first
  const G = 36, tFall = i => T0(8) + 0.45 + (Math.abs(i - 31.5) / 25) * 1.5;
  const falls = i => Math.abs(i - 31.5) < 25;
  const fall0 = new Map();
  const segPose = (sg, t) => {
    if (falls(sg.i) && t >= tFall(sg.i)) {
      const tf = tFall(sg.i); if (!fall0.has(sg.i)) fall0.set(sg.i, motion40(sg.x, tf));
      const m0 = fall0.get(sg.i), dt = t - tf;
      return { x: sg.x + Math.sin(sg.i * 1.7) * dt * 2, y: DY + m0.w - 0.5 * G * dt * dt, th: m0.th + dt * 1.3 * (m0.th >= 0 ? 1 : -1), rz: Math.sin(sg.i * 2.3) * dt * 0.35, gone: DY + m0.w - 0.5 * G * dt * dt < -4, fallen: true };
    }
    const m = motion40(sg.x, t), wa = motion40(sg.x + 2, t).w, wb = motion40(sg.x - 2, t).w; return { x: sg.x, y: DY + m.w, th: m.th, rz: Math.atan((wa - wb) / 4), gone: false, fallen: false };
  };
  // splash particles (instanced)
  const splashGeo = new THREE.IcosahedronGeometry(1, 0);
  const NSPL = 50 * 8, splash = new THREE.InstancedMesh(splashGeo, kit.mat(0xf6fbff, { unique: true, roughness: 0.6 }), NSPL);
  splash.frustumCulled = false; scene.add(splash);
  const spl = [], rS = rng(9);
  for (let i = 0; i < NS; i++) if (falls(i)) for (let k = 0; k < 8; k++) spl.push({ i, dx: (rS() - 0.5) * 12, dz: (rS() - 0.5) * 9, vx: (rS() - 0.5) * 8, vy: 12 + rS() * 14, vz: (rS() - 0.5) * 8, s: 1.2 + rS() * 1.6 });
  const tLand = i => { const tf = tFall(i); const m0 = fall0.get(i) || motion40(-XT + (i + 0.5) * SEG, tf); return tf + Math.sqrt(2 * (DY + m0.w + 1) / G); };

  // 1940 cars (two lanes) leave before the storm
  const cars40 = [];
  for (let n = 0; n < 12; n++) cars40.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7]), lane: n % 2 ? 2.7 : -2.7, v: (n % 2 ? -1 : 1) * (19 + (n % 3) * 2.5), x0: n * 131 });

  // ---------------- 1950 + 2007 truss bridges ----------------
  const NS2 = 40, SEG2 = SPAN / NS2, NSIDE = 16;
  function trussBridge(z0, steel) {
    const root = new THREE.Group(); scene.add(root);
    const tw = [-1, 1].map(s => tower(root, s * XT, z0, 10.5, steel, [DY - 13, 98, TY - 4]));
    const cab = new THREE.Group(); root.add(cab);
    for (const zs of [-9.8, 9.8]) {
      const xs = []; for (let k = 0; k <= 80; k++) xs.push(-XA + (k / 80) * 2 * XA);
      xs.push(-XT, XT); xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k++) if (xs[k + 1] - xs[k] > 0.5) kit.rod(cab, [xs[k], cableY(xs[k]), z0 + zs], [xs[k + 1], cableY(xs[k + 1]), z0 + zs], 0.5, 0, { material: M.cable });
    }
    const cables = bake(cab);
    const segs = [];
    const mk = (xc, len, main) => {
      const g = new THREE.Group(); root.add(g);
      kit.box(g, [len - 0.04, 0.5, 18.4], 0, [0, -0.5, 0], { material: M.road });
      kit.box(g, [len * 0.9, 0.03, 0.3], 0, [0, 0, 0], { material: M.line });
      for (const lz of [-4.6, 4.6]) kit.box(g, [len * 0.4, 0.03, 0.18], 0, [0, 0, lz], { material: M.white });
      for (const s of [-1, 1]) {
        const z = s * 9.5;
        kit.box(g, [len, 1.0, 0.25], 0, [0, 0, s * 9.25], { material: steel });
        kit.box(g, [len, 0.8, 0.8], 0, [0, -1.4, z], { material: steel });
        kit.box(g, [len, 0.8, 0.8], 0, [0, -10.6, z], { material: steel });
        kit.rod(g, [-len / 2, -1.2, z], [0, -10.2, z], 0.28, 0, { material: steel });
        kit.rod(g, [0, -10.2, z], [len / 2, -1.2, z], 0.28, 0, { material: steel });
        kit.rod(g, [-len / 2, -10.2, z], [-len / 2, -1.2, z], 0.22, 0, { material: steel });
      }
      kit.box(g, [0.6, 0.9, 19], 0, [-len / 2 + 0.3, -1.6, 0], { material: steel });
      const deck = bake(g); deck.position.set(xc, DY, z0);
      const br = new THREE.Group(); deck.add(br);
      for (const y of [-1.9, -10.2]) { kit.rod(br, [-len / 2, y, -9.5], [len / 2, y, 9.5], 0.2, 0, { material: steel }); kit.rod(br, [-len / 2, y, 9.5], [len / 2, y, -9.5], 0.2, 0, { material: steel }); }
      const brace = bake(br, { cast: false });
      const hg = new THREE.Group(); root.add(hg);
      for (const s of [-1, 1]) for (const dx of main ? [-len / 4, len / 4] : [0]) { const x = xc + dx; kit.rod(hg, [x, cableY(x), z0 + s * 9.8], [x, DY - 1.0, z0 + s * 9.5], 0.09, 0, { material: M.cable }); }
      const hang = bake(hg, { cast: false });
      segs.push({ deck, brace, hang, x: xc, main });
    };
    for (let i = 0; i < NS2; i++) mk(-XT + (i + 0.5) * SEG2, SEG2, true);
    for (const s of [-1, 1]) for (let k = 0; k < NSIDE; k++) { const L = (XA - XT) / NSIDE; mk(s * (XT + (k + 0.5) * L), L, false); }
    const cars = [];
    for (let n = 0; n < 16; n++) cars.push({ c: kit.car(root, [0, 0, 0], P.cars[(n + 3) % 7]), lane: [-6.8, -2.4, 2.4, 6.8][n % 4], v: (n % 4 < 2 ? -1 : 1) * (20 + (n % 3) * 3), x0: n * 97 });
    return { root, tw, cables, segs, cars, z0 };
  }
  const b50 = trussBridge(0, M.st50), b07 = trussBridge(Z2, M.st07);
  // build-up animation for a truss bridge: towers rise at tT, segments rise from barges from tS over dur
  const animTruss = (B, t, tT, tS, dur) => {
    const on = t >= tT; B.root.visible = on; if (!on) return;
    const r = prog(t, tT, 0.7, ease.out); B.tw.forEach(w => (w.scale.y = Math.max(0.01, r)));
    B.cables.visible = t >= tT + 0.5;
    B.segs.forEach(sg => {
      const order = sg.main ? Math.min(Math.abs(sg.x + XT), Math.abs(sg.x - XT)) / XT : 0;
      const ta = tS + (sg.main ? 0.25 + order * 0.75 : 0) * dur;
      const k = prog(t, ta, 0.7, ease.out);
      sg.deck.visible = t >= ta; sg.deck.position.y = lerp(4, DY, k); sg.hang.visible = k >= 0.98;
    });
  };
  const carOn = (B, t, t0) => B.cars.forEach(cr => {
    const span = 2 * XA + 500, s = ((cr.x0 + cr.v * (t - t0)) % span + span) % span - span / 2;
    cr.c.visible = t >= t0; cr.c.position.set(s, DY, B.z0 + cr.lane); cr.c.rotation.y = cr.v > 0 ? 0 : Math.PI;
  });

  // ---------------- the lab (cross-sections + wind tunnel) ----------------
  const LX = 0, LZ = 1750, SY = 12, SECX = LX - 30, WX = LX + 40;
  const lab = new THREE.Group(); scene.add(lab);
  const pad = new THREE.Group(); lab.add(pad);
  kit.box(pad, [240, 2, 180], 0x56636e, [LX, -2, LZ]);
  for (let k = -12; k <= 12; k++) { kit.box(pad, [240, 0.05, 0.25], 0x6f7d89, [LX, 0, LZ + k * 7.5]); kit.box(pad, [0.25, 0.05, 180], 0x6f7d89, [LX + k * 10, 0, LZ]); }
  kit.box(pad, [1.4, SY - 3.4, 1.4], 0x9aa1a8, [SECX, 0, LZ]);
  for (let n = 0; n < 6; n++) kit.box(pad, [4, 1.2, 2], [0xf2b632, 0x4f8fd6, 0xe86a5c][n % 3], [SECX - 40 + n * 13, 0, LZ - 30 + (n % 2) * 60]);
  bake(pad);
  // H section of the 1940 deck
  const secH = new THREE.Group(); secH.position.set(SECX, SY, LZ); scene.add(secH);
  { const g = new THREE.Group(); secH.add(g);
    kit.box(g, [5, 0.45, 11.6], 0, [0, -0.45, 0], { material: M.road });
    for (const s of [-1, 1]) { kit.box(g, [5, 2.44, 0.35], 0, [0, -1.9, s * 6], { material: M.st40 }); kit.box(g, [5, 0.25, 1.3], 0, [0, -0.2, s * 5.1], { material: M.walk }); }
    kit.box(g, [5, 0.03, 0.25], 0, [0, 0, 0], { material: M.line }); bake(g); }
  kit.car(secH, [0, 0, 2.6], P.cars[1], 0);
  const arrows = [twistArrow(kit, scene, 8.5, P.accent), twistArrow(kit, scene, 8.5, P.accent)];
  arrows.forEach((a, n) => { a.position.set(SECX + 3, SY - 0.8, LZ); a.children[0].rotation.z = n * Math.PI + 0.5; });
  // wing-shaped box section (S19)
  const wing = new THREE.Shape([[-7.4, 0], [-5.4, 1.15], [5.4, 1.15], [7.4, 0], [5.0, -1.25], [-5.0, -1.25]].map(([a, b]) => new THREE.Vector2(a, b)));
  const wingGeo = new THREE.ExtrudeGeometry(wing, { depth: 5, bevelEnabled: false }); wingGeo.translate(0, 0, -2.5); wingGeo.rotateY(Math.PI / 2);
  const secB = new THREE.Group(); secB.position.set(SECX, SY, LZ); scene.add(secB);
  const wingMesh = new THREE.Mesh(wingGeo, kit.mat(0x9aa8b0, { unique: true })); wingMesh.castShadow = wingMesh.receiveShadow = true; secB.add(wingMesh);
  kit.box(secB, [5.02, 0.03, 0.3], 0, [0, 1.16, 0], { material: M.line });
  kit.car(secB, [0, 1.15, -2.6], P.cars[2], Math.PI);
  // wind tunnel with the 54 ft model
  const tun = new THREE.Group(); scene.add(tun);
  kit.box(tun, [0.8, 11, 52], 0xd6dadf, [WX - 13, 0, LZ]);
  kit.box(tun, [26, 0.5, 52], 0xb8bec4, [WX, 0, LZ]);
  kit.box(tun, [18, 2.6, 2.4], 0x7d6a55, [WX, 0.5, LZ]);
  kit.box(tun, [26, 11, 0.8], 0x6f7c88, [WX, 0, LZ - 26.5]);
  const tunS = bake(tun);
  const fanHub = new THREE.Group(); fanHub.position.set(WX, 5.5, LZ - 24); scene.add(fanHub);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.45, 8, 32), kit.mat(0x3f4347)); ring.position.copy(fanHub.position); scene.add(ring);
  kit.box(fanHub, [1.4, 1.4, 1.2], 0x2b2b2b, [0, 0, 0], { center: true });
  for (let k = 0; k < 4; k++) { const b = kit.box(fanHub, [1.1, 4.6, 0.25], 0xf2b632, [0, 0, 0], { center: true }); b.geometry = b.geometry.clone(); b.geometry.translate(0, 2.6, 0); b.rotation.z = k * Math.PI / 2; b.rotation.y = 0.35; }
  const model = new THREE.Group(); model.position.set(WX, 4.6, LZ); scene.add(model);
  for (const s of [-1, 1]) { kit.box(model, [0.25, 3.4, 0.25], 0x8c9a90, [s * 4.5, -1.6, -0.5]); kit.box(model, [0.25, 3.4, 0.25], 0x8c9a90, [s * 4.5, -1.6, 0.5]); }
  const mSegs = [];
  for (let k = 0; k < 18; k++) { const g = new THREE.Group(); model.add(g); g.position.x = -4.5 + (k + 0.5) * 0.5; kit.box(g, [0.49, 0.06, 0.9], 0x4d5257, [0, -0.03, 0]); kit.box(g, [0.49, 0.2, 0.04], 0x8c9a90, [0, -0.17, -0.46]); kit.box(g, [0.49, 0.2, 0.04], 0x8c9a90, [0, -0.17, 0.46]); mSegs.push(g); }
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const g = new THREE.Group(); model.add(g); g.position.x = s * (4.5 + (k + 0.5) * 0.5); kit.box(g, [0.49, 0.06, 0.9], 0x4d5257, [0, -0.03, 0]); }
  for (const zs of [-0.5, 0.5]) { const pts = []; for (let k = 0; k <= 16; k++) { const x = -8 + k; const ax = Math.abs(x); pts.push([x, ax <= 4.5 ? 0.2 + 1.6 * (ax / 4.5) ** 2 : 1.8 - 1.6 * (ax - 4.5) / 3.5, zs]); } for (let k = 0; k < 16; k++) kit.rod(model, pts[k], pts[k + 1], 0.03, 0x333333); }
  const scientists = [kit.person(scene, [WX - 7, 0.25, LZ + 6], 1), kit.person(scene, [WX + 3, 0.25, LZ + 7], 1), kit.person(scene, [WX + 8, 0.25, LZ + 5], 1)];
  const clip = new THREE.Group(); clip.position.set(WX + 6, 0.25, LZ + 7); scene.add(clip); kit.box(clip, [0.5, 0.7, 0.08], 0xf4f1ea, [0.35, 1.0, 0.3]);

  // ---------------- wind streaks (instanced, re-aimed per shot) ----------------
  const NW = 240, windGeo = new THREE.CylinderGeometry(1, 1, 1, 5); windGeo.translate(0, 0.5, 0);
  const wind = new THREE.InstancedMesh(windGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false }), NW);
  wind.frustumCulled = false; scene.add(wind);
  const rW = rng(21), wr = []; for (let i = 0; i < NW; i++) wr.push([rW(), rW(), rW(), rW()]);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0);
  function windSet(t, cfg) {
    if (!cfg) { wind.visible = false; return; }
    wind.visible = true;
    const { c, size, speed, len, r = 0.06, dy = null, n = NW } = cfg;
    for (let i = 0; i < NW; i++) {
      const q = wr[i];
      if (i >= n) { _m.makeScale(0, 0, 0); wind.setMatrixAt(i, _m); continue; }
      const x = c[0] + (q[0] - 0.5) * size[0], y0 = c[1] + (q[1] - 0.5) * size[1];
      const zz = ((q[2] * size[2] + speed * (1 + q[3] * 0.4) * t) % size[2]);
      const z = c[2] - size[2] / 2 + zz, l = len * (0.6 + q[3] * 0.8);
      const fade = Math.min(1, zz / 8, (size[2] - zz) / 8);
      const yA = y0 + (dy ? dy(z, y0, i, t) : 0), yB = y0 + (dy ? dy(z + l, y0, i, t) : 0);
      _a.set(x, yA, z); _b.set(x, yB, z + l).sub(_a); const L = _b.length();
      _q.setFromUnitVectors(_u, _b.normalize()); _s.set(r * fade, L * Math.max(0.01, fade), r * fade);
      _m.compose(_a, _q, _s); wind.setMatrixAt(i, _m);
    }
    wind.instanceMatrix.needsUpdate = true;
  }
  const yc = SY - 0.8;
  const dyH = (z, y, i, t) => { const dz = z - LZ, e = Math.exp(-(((y - yc) / 4.5) ** 2)); return Math.sign(y - yc || 1) * 3.4 * Math.exp(-((dz / 7) ** 2)) * e + (dz > 0 ? Math.sin(t * 9 + i * 1.3 + dz * 0.4) * 1.8 * sm(0, 6, dz) * Math.exp(-dz / 30) * e : 0) + Math.sin(t * 5 + i) * 0.4 * secH.rotation.x * 3 * e; };
  const dyB = (z, y) => { const dz = z - LZ; return Math.sign(y - SY || 1) * 1.7 * Math.exp(-((dz / 9) ** 2)) * Math.exp(-(((y - SY) / 3) ** 2)); };

  // ---------------- Gus + overlays ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const GP = V3(-120, DY + 1.0, 9.25);                       // Gus's railing spot on the 1950 deck
  const GT = V3(XT, TY + 2.2, 10.5);                         // tower top for the outro
  const bub1 = kit.bubble(scene, "Surf's up?", [GP.x, GP.y + 3.4, GP.z], 1.5), bub2 = kit.bubble(scene, 'Boring.', [GP.x, GP.y + 3.4, GP.z], 1.5);
  const bubNext = kit.bubble(scene, 'Next?', [GT.x, GT.y + 3.4, GT.z], 1.6);
  [bub1, bub2, bubNext].forEach(b => (b.visible = false));

  // HUD labels: fixed screen rows above/below the caption band (fy = centre, as a fraction of frame height from the top)
  const huds = [];
  const HUD = (text, fy, h, t0, t1, o = {}) => { const s = kit.label(camera, text, [0, 0, -10], h, o); s.visible = false; huds.push({ s, fy, t0, t1, base: s.scale.clone() }); sfx.push({ t: t0, type: 'pop' }); return s; };
  HUD('1940', 0.2, 1.3, at(/^1940/, 0.2), T0(1));
  HUD('2,800 FT SPAN', 0.17, 0.85, at(/^2$/, T0(1) + 1.8), T0(2));
  HUD('8 FT DEEP', 0.81, 0.85, at(/^deep/, T0(1) + 4) - 0.6, T0(2));
  HUD('SOLID STEEL PLATES', 0.17, 0.72, T0(2) + 0.4, T0(3));
  HUD('$ SAVED', 0.81, 0.85, at(/^fortune/, T0(2) + 2.4), T0(3));
  HUD('350 : 1', 0.18, 1.2, at(/^350/, T0(4) + 0.6), T0(5));
  HUD('GALLOPING GERTIE', 0.18, 0.78, T0(5) + 2.6, T0(6));
  HUD('NOV 7, 1940', 0.17, 0.8, T0(6) + 0.6, T0(7));
  HUD('40 MPH', 0.81, 1.0, at(/^40$/, T0(6) + 2), T0(7));
  HUD('28 FT', 0.18, 1.2, at(/^28$/, T0(7) + 2.2), T0(8));
  HUD('FLUTTER', 0.18, 1.1, T0(11) + 1.6, T0(12));
  HUD('54 FT MODEL', 0.17, 0.9, at(/^54$/, T0(12) + 0.2), T0(13));
  HUD('1950', 0.17, 1.1, at(/^1950/, T0(14) + 0.1), T0(15));
  HUD('33 FT DEEP TRUSS', 0.81, 0.78, at(/^33$/, T0(14) + 2.6), T0(15));
  HUD('4\u00d7 DEEPER', 0.17, 1.0, T0(15) + 0.4, T0(16));
  HUD('2007', 0.17, 1.2, at(/^2007/, T0(17) + 0.1), T0(18));
  HUD('WING-SHAPED BOX', 0.17, 0.8, T0(19) + 1.6, T0(20));
  HUD('SEVERN BRIDGE \u00b7 1966', 0.81, 0.62, at(/^Severn/, T0(19) + 4.5) - 0.3, T0(20));
  HUD('TACOMA NARROWS BRIDGE', 0.13, 0.7, T0(20) + 0.6, T0(21));
  HUD('Tacoma \u00b7 1940 \u00b7 1950 \u00b7 2007', 0.82, 0.52, T0(20) + 1.1, T0(21), { weight: 700 });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const era40 = t < T0(13), era50 = t >= T0(13);

    // ferry + gulls + dashes (hook)
    fer.position.set(70 - 7 * t, 0, 300); fer.rotation.y = Math.PI; fer.position.y = Math.sin(t * 2.2) * 0.4; fer.rotation.z = Math.sin(t * 1.7) * 0.03;
    gulls.forEach(g => { const a = t * g.w + g.ph; g.g.visible = t < T0(1); g.g.position.set(fer.position.x + Math.cos(a) * g.r, g.h + Math.sin(t * 1.3 + g.ph), 300 + Math.sin(a) * g.r); g.g.rotation.y = -a + (g.w > 0 ? -Math.PI / 2 : Math.PI / 2); g.wings.forEach(w => (w.rotation.x = Math.sin(t * 9 + g.ph) * 0.6 * w.userData.s)); });
    dashes.forEach((d, n) => { const ta = 1.6 + Math.abs(n - 23.5) * 0.04; d.visible = t >= ta && t < T0(1); if (d.visible) { kit.popScale(d, prog(t, ta, 0.35, ease.back)); d.position.y = DY + Math.sin(t * 6 + n * 0.5) * 0.6; } });

    // trees sway in the gale (S6)
    swayTrees.forEach((tr, n) => { const a = t >= T0(6) && t < T0(8) ? 0.09 + 0.05 * Math.sin(t * 7 + n) : 0.02 * Math.sin(t * 2 + n); tr.rotation.z = a; tr.rotation.x = a * 0.5; });

    // ---- 1940 bridge ----
    b40.visible = era40;
    const build = T0(1);
    towers40.forEach(w => { w.visible = era40 && t >= build; w.scale.y = Math.max(0.01, prog(t, build, 1.1, ease.out)); });
    if (era40) {
      const cabK = prog(t, build + 0.9, 1.1);
      sideCabB.visible = cabK > 0.05;
      cab40.forEach(({ zs, arr }) => arr.forEach((m, k) => {
        const xa = -XT + k * SEG, xb = xa + SEG;
        const ma = motion40(xa, t), mb = motion40(xb, t);
        const ya = cableY(xa) + 0.8 * ma.w - 0.55 * zs * Math.sin(ma.th), yb = cableY(xb) + 0.8 * mb.w - 0.55 * zs * Math.sin(mb.th);
        const reach = Math.abs(k + 0.5 - NS / 2) / (NS / 2); m.visible = t >= build && 1 - reach < cabK * 1.02;
        setRod(m, V3(xa, ya, zs), V3(xb, yb, zs));
      }));
      const segT = i => build + 2.0 + (1 - Math.abs(i + 0.5 - NS / 2) / (NS / 2)) * 2.2;
      side40.forEach(g => (g.visible = t >= build + 1.7));
      segs40.forEach(sg => {
        const p = segPose(sg, t), ta = segT(sg.i);
        sg.g.visible = t >= ta && !p.gone;
        const rise = prog(t, ta, 0.4, ease.out);
        sg.g.position.set(p.x, p.y - (1 - rise) * 12, 0); sg.g.rotation.set(p.th, 0, p.rz);
        sg.pose = p;
      });
      hang40.forEach(h => {
        const sg = segs40[h.i], p = sg.pose, xc = sg.x, zs = h.s * 7.5;
        const m = motion40(xc, t), top = V3(xc, cableY(xc) + 0.8 * m.w - 0.55 * zs * Math.sin(m.th), zs);
        h.m.visible = sg.g.visible || p.fallen;
        if (p.fallen) { const sw = Math.sin(t * 3.2 + h.i) * 3.5; setRod(h.m, top, V3(xc + sw, top.y - Math.min(9, top.y - DY), zs + sw * 0.4)); return; }
        const z = h.s * 5.9, y = 0.3;
        const ey = p.y + y * Math.cos(p.th) - z * Math.sin(p.th), ez = y * Math.sin(p.th) + z * Math.cos(p.th);
        setRod(h.m, top, V3(xc, ey, ez));
      });
      cars40.forEach(cr => {
        const span = 2 * XA + 600, s0 = cr.x0 + cr.v * t, s = ((s0 % span) + span) % span - span / 2;
        const onDeck = Math.abs(s) < XA;
        cr.c.visible = t >= build + 4.2 && t < T0(7) - 1.2 + (cr.v > 0 ? 0 : 0) && !(Math.abs(s) < XT && t > T0(6) + 1.5);
        const m = motion40(s, t), th = m.th;
        cr.c.position.set(s, DY + m.w - (cr.lane) * Math.sin(th), cr.lane * Math.cos(th)); cr.c.rotation.set(th, cr.v > 0 ? 0 : Math.PI, 0);
        if (!onDeck) cr.c.position.y = DY;
      });
    }
    // splashes
    let si = 0;
    spl.forEach(p => {
      const tl = tLand(p.i), dt = t - tl, life = 1.8;
      if (dt < 0 || dt > life || t > T0(10)) { _m.makeScale(0, 0, 0); splash.setMatrixAt(si++, _m); return; }
      const x = -XT + (p.i + 0.5) * SEG + p.dx + p.vx * dt, y = p.vy * dt - 0.5 * 22 * dt * dt, z = p.dz + p.vz * dt;
      const s = p.s * (1 - dt / life) * (1 + dt);
      _m.compose(_a.set(x, Math.max(-1, y), z), _q.identity(), _s.set(s, s, s)); splash.setMatrixAt(si++, _m);
    });
    splash.instanceMatrix.needsUpdate = true;

    // ---- 1950 bridge ----
    animTruss(b50, t, era50 ? T0(13) + 0.05 : 1e9, T0(14) + 0.2, 2.6);
    const braceStart = T0(15) + 0.2;
    b50.segs.forEach(sg => { const k = prog(t, braceStart + ((sg.x + XA) / (2 * XA)) * 1.8, 0.4, ease.out); sg.brace.visible = k > 0.01; sg.brace.scale.set(1, 1, Math.max(0.01, k)); });
    carOn(b50, t, T0(16));
    // ---- 2007 twin ----
    animTruss(b07, t, T0(17) + 0.2, T0(17) + 0.9, 1.6);
    twinFixed.visible = t >= T0(17);
    carOn(b07, t, T0(17) + 3.0);

    // ---- lab ----
    secH.visible = t >= T0(10) - 0.01 && t < T0(12); secB.visible = t >= T0(19) && t < T0(20);
    const A = 0.05 + 0.55 * prog(t, T0(11), D(11), ease.in);
    const th = A * Math.sin((t - T0(10)) * 4.2), om = Math.cos((t - T0(10)) * 4.2);
    secH.rotation.x = th;
    secB.rotation.x = 0.015 * Math.sin(t * 2);
    arrows.forEach((a, n) => { a.visible = t >= T0(11) && t < T0(12); const k = prog(t, T0(11), 0.5, ease.back) * (0.55 + A * 0.9); a.scale.setScalar(Math.max(0.01, k)); a.rotation.y = Math.PI / 2 + (om > 0 ? 0 : Math.PI); a.position.x = SECX + (om > 0 ? 3 : -3); });
    fanHub.rotation.z = -t * 9;
    const mA = 0.55 * prog(t, T0(12) + 0.3, 1.6);
    mSegs.forEach((g, k) => { const u = (k + 0.5) / 18; g.rotation.x = mA * Math.sin(2 * Math.PI * u) * Math.sin(t * 5.5); });
    scientists.forEach((p, n) => (p.rotation.y = Math.sin(t * 1.5 + n) * 0.3));

    // ---- Gus ----
    let gusOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gusOn = true; const k = prog(t, T0(18), 1.2, ease.out), land = k >= 0.98;
      gus.position.set(GP.x + lerp(-26, 0, k), GP.y + lerp(14, 0, k), GP.z + lerp(16, 0, k));
      gus.rotation.set(0, land ? -0.9 : -0.6, land ? Math.sin(t * 7) * 0.18 : 0);
      if (land) { gus.children.filter(o => o.isGroup).forEach(w => (w.rotation.x = Math.sin(t * 7) * 0.25 * w.userData.side)); gus.position.y = GP.y + Math.abs(Math.sin(t * 7)) * 0.25 * (t < T0(18) + 2.6 ? 1 : 0); }
      else gus.userData.flap(t, true);
    } else if (t >= T0(21) - 0.05) {
      gusOn = true; const k = prog(t, T0(21) - 0.05, 1.0, ease.out);
      gus.position.set(GT.x + lerp(-22, 0, k), GT.y + lerp(12, 0, k), GT.z + lerp(14, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(bub1, t, T0(18) + 1.3, T0(18) + 2.7); if (bub1.visible) pop(bub1, t, T0(18) + 1.3);
    vis(bub2, t, T0(18) + 2.7, T0(19)); if (bub2.visible) pop(bub2, t, T0(18) + 2.7);
    vis(bubNext, t, T0(21) + 0.9, 1e9); if (bubNext.visible) pop(bubNext, t, T0(21) + 0.9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const shot = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  const qx = -XT + 0.25 * SPAN;
  shot(0, [100, 3.5, 328], [62, 3, 298], [18, 18, 215], [0, 52, 0], { ease: ease.linear, push: 0, drift: 0.3 });                 // A hook
  shot(T0(1), [-540, 64, 70], [-330, 62, 0], [-470, 92, 42], [-100, 62, 0], { drift: 0.3 });                                       // B build
  shot(T0(2), [-262, DY + 5, 17], [-205, DY, 5], [-205, DY + 3, 15], [-140, DY - 0.5, 4], { push: 0.05 });                          // C plates
  shot(T0(3), [-400, DY + 12, 34], [-100, DY, 0], [-330, DY + 8, 26], [-20, DY, 0]);                                                  // D 350:1
  shot(T0(5), [-262, DY + 7, 3.5], [-150, DY + 1, 0], [-215, DY + 6, 2.5], [-100, DY + 1, 0], { push: 0.04, drift: 0.12 });        // E waves
  shot(T0(6), [715, 72, 85], [300, DY + 4, 0], [690, 68, 60], [240, DY + 4, 0], { push: 0.06 });                                    // F gale
  shot(T0(7), [-30, DY + 14, 26], [qx, DY - 2, 0], [-60, DY + 11, 22], [qx - 20, DY - 2, 0], { push: 0.1 });                              // G twist
  shot(T0(8), [-60, 6, 135], [0, 40, 0], [25, 20, 82], [0, 30, 0], { push: 0.05, drift: 0.35 });                                               // H collapse + twist line
  dir.add({ t0: T0(10), orbit: { center: [SECX, SY - 0.6, LZ], radius: 22, radius2: 15, height: 2.5, height2: 4, a0: Math.PI / 2 + 0.4, a1: Math.PI / 2 - 0.25, lookY: 0 }, push: 0 });   // J flutter
  shot(T0(12), [WX + 15, 9, LZ + 17], [WX, 4, LZ], [WX + 6, 6.5, LZ + 10.5], [WX - 1, 4, LZ], { push: 0.05 });                    // K tunnel
  shot(T0(13), [-560, DY + 46, 70], [-330, DY + 10, 0], [-470, DY + 8, 38], [-250, DY - 5, 0], { drift: 0.15 });                   // L 1950 truss
  shot(T0(15), [-210, DY - 24, 34], [-150, DY - 8, 0], [-120, DY - 21, 28], [-60, DY - 8, 0], { push: 0.04 });                     // M bracing
  shot(T0(16), [-170, DY + 80, 150], [0, DY, -40], [-60, DY + 48, 120], [70, DY, -40]);                                             // N twin
  shot(T0(18), [GP.x + 15, GP.y + 2.5, GP.z + 13], [GP.x, GP.y - 1.6, GP.z], [GP.x + 8, GP.y + 1.6, GP.z + 9], [GP.x, GP.y - 1.4, GP.z], { push: 0, drift: 0.25 });   // O Gus
  dir.add({ t0: T0(19), orbit: { center: [SECX, SY, LZ], radius: 20, radius2: 13, height: 5, height2: 2, a0: Math.PI / 2 - 0.75, a1: Math.PI / 2 + 0.55, lookY: 0 }, push: 0 });   // P box deck
  shot(T0(20), [-420, DY + 12, Z2 / 2], [-100, DY + 22, Z2 / 2], [-200, DY + 18, Z2 / 2 + 6], [150, DY + 32, Z2 / 2], { ease: ease.linear, push: 0, drift: 0.1 });   // Q golden
  dir.add({ t0: T0(21), orbit: { center: [GT.x, GT.y - 2.6, GT.z], radius: 15, radius2: 11, height: 1.5, height2: 4.5, a0: 0.1, a1: 1.9, lookY: 0 }, push: 0 });   // R outro

  // after the camera moves: HUD rows, sun/shadow focus, choppy water under the camera
  const base = dir.apply.bind(dir);
  const fwd = new THREE.Vector3();
  let lastShot = -1;
  dir.apply = t => {
    const i = base(t);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), half = 10 * tanH, fs = tanH / Math.tan(THREE.MathUtils.degToRad(25));
    for (const h of huds) {
      h.s.visible = t >= h.t0 && t < h.t1;
      if (!h.s.visible) continue;
      const k = prog(t, h.t0, 0.4, ease.back);
      h.s.position.set(0, (1 - 2 * h.fy) * half, -10); h.s.scale.copy(h.base).multiplyScalar(Math.max(0.001, k) * fs);
    }
    camera.getWorldDirection(fwd);
    if (i !== lastShot) {
      lastShot = i; const s = dir.shots[i];
      const c = s.orbit ? V3(...s.orbit.center) : V3(...s.from.look).lerp(V3(...s.to.look), 0.5);
      sun.target.position.set(c.x, 0, c.z); sun.position.set(c.x + 120 + 120 * prog(t, T0(20) - 0.3, 1.6), sun.position.y, c.z + 140);
    }
    sea.position.set(Math.round(camera.position.x / 4) * 4 + fwd.x * 80, -0.45, Math.round(camera.position.z / 4) * 4 + fwd.z * 80);
    sea.position.x = Math.round(sea.position.x / 4) * 4; sea.position.z = Math.round(sea.position.z / 4) * 4;
    sea.visible = camera.position.y < 90 && Math.abs(camera.position.x) < SHORE + 60 && camera.position.z < LZ - 200;
    if (sea.visible) sea.userData.update(t, (t < T0(1) ? 1.5 : 0.9) + 0.8 * prog(t, T0(6), 2) * (t < T0(10) ? 1 : 0));
    // wind per shot
    let w = null;
    if (t < T0(1)) w = { c: [40, 14, 300], size: [120, 28, 300], speed: 44, len: 14, r: 0.14 };
    else if (t < T0(2)) w = { c: [-490, 66, 40], size: [140, 50, 120], speed: 36, len: 12, r: 0.12, n: 160 };
    else if (t >= T0(5) && t < T0(6)) w = { c: [-180, DY + 5, 0], size: [120, 14, 90], speed: 22, len: 8, r: 0.06, n: 90 };
    else if (t >= T0(6) && t < T0(8)) w = t < T0(7) ? { c: [640, 70, 30], size: [200, 40, 160], speed: 48, len: 16, r: 0.12 } : { c: [qx, DY, 0], size: [90, 30, 120], speed: 40, len: 12, r: 0.08 };
    else if (t >= T0(10) && t < T0(12)) w = { c: [SECX, yc, LZ], size: [6, 16, 80], speed: 20, len: 3.2, r: 0.07, dy: dyH, n: 200 };
    else if (t >= T0(12) && t < T0(13)) w = { c: [WX, 4.5, LZ], size: [18, 7, 46], speed: 16, len: 2.5, r: 0.035, n: 160 };
    else if (t >= T0(14) + 2.0 && t < T0(16)) w = { c: [t < T0(15) ? -330 : -110, DY - 6, 0], size: [160, 20, 110], speed: 30, len: 9, r: 0.08, n: 180 };
    else if (t >= T0(19) && t < T0(20)) w = { c: [SECX, SY, LZ], size: [8, 14, 80], speed: 26, len: 3.2, r: 0.08, dy: dyB };
    else if (t >= T0(21)) w = { c: [GT.x, GT.y, GT.z], size: [40, 20, 80], speed: 24, len: 6, r: 0.06, n: 120 };
    else if (t >= T0(8) && t < T0(10)) w = { c: [0, 30, 60], size: [160, 50, 160], speed: 30, len: 10, r: 0.12, n: 160 };
    windSet(t, w);
    return i;
  };

  const pt = [T0(3), T0(9), T0(13), at(/^2$/), at(/^350/), at(/^40$/), at(/^28$/), at(/^54$/), at(/^33$/), at(/^2007/), T0(20) + 0.6].filter(x => x != null);
  dir.punch(pt.map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(8) + 2.1, type: 'thud' }, { t: T0(8) + 3.0, type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T0(18) + 1.3, type: 'pop' }, { t: T0(18) + 2.7, type: 'pop' }, { t: T0(21) + 0.9, type: 'pop' }, { t: T0(1) + 0.3, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

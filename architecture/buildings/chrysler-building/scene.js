// Chrysler Building — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. Footprints ~1:1 m, heights compressed (~0.72) so the needle tip sits at y = 230.
// The lot is x,z in [-28, 28]; Lexington Ave runs north-south just west of it, 42nd St east-west just south of it.
// The rival (40 Wall Street, "downtown") stands at RX, RZ.
import { withFollow, instBoxes, cab, oldCar, eagle, radiatorCap } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  renderer.localClippingEnabled = true;

  // ---------------- streets ----------------
  const ASPH = 0x5f6368, WALK = 0xd6d2ca;
  const AVES = [-360, -200, -41, 120, 280];               // avenue centre x (Lexington = -41)
  const STREETS = [-280, -200, -120, -40, 40, 120, 200, 280, 360, 440];   // street centre z (42nd = 40)
  const AW = 14, SW = 12;
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  pl(-1200, -1200, 1200, 1200, 0.0, WALK);
  for (const x of AVES) { pl(x - AW / 2, -1200, x + AW / 2, 1200, 0.04, ASPH); pl(x - 0.2, -1200, x + 0.2, 1200, 0.06, 0xf2c14e); }
  for (const z of STREETS) pl(-1200, z - SW / 2, 1200, z + SW / 2, 0.05, ASPH);
  const zebra = [];
  for (const x of AVES) for (const z of STREETS) for (let k = 0; k < 6; k++) {
    zebra.push({ p: [x - AW / 2 + 1.2 + k * 2.2, 0.08, z - SW / 2 - 1.4], s: [1.2, 0.02, 2.4] });
    zebra.push({ p: [x + AW / 2 + 1.4, 0.08, z - SW / 2 + 1.2 + k * 1.9], s: [2.4, 0.02, 1.0] });
  }
  instBoxes(scene, kit.mat(0xffffff), zebra, false);

  // ---------------- filler Manhattan (1929-ish masonry blocks with window bands) ----------------
  const RX = 40, RZ = 250;                                // rival lot centre
  const cityA = [], cityB = [], cityG = [], rC = rng(1930);
  const ax = [-700, ...AVES, 700], sz = [-560, ...STREETS, 700];
  for (let i = 0; i < ax.length - 1; i++) for (let j = 0; j < sz.length - 1; j++) {
    const bx0 = ax[i] + AW / 2 + 6, bx1 = ax[i + 1] - AW / 2 - 6, bz0 = sz[j] + SW / 2 + 6, bz1 = sz[j + 1] - SW / 2 - 6;
    if (bx1 - bx0 < 10 || bz1 - bz0 < 10) continue;
    for (let x = bx0; x < bx1 - 6;) {
      const w = Math.min(bx1 - x, 14 + rC() * 20), cx = x + w / 2, cz = (bz0 + bz1) / 2, d = bz1 - bz0;
      x += w + 1;
      if (cx - w / 2 < 34 && cx + w / 2 > -34 && Math.abs(cz) < 34) continue;               // Chrysler lot
      if (Math.abs(cx - RX) < 36 + w / 2 && Math.abs(cz - RZ) < 30) continue;                // rival lot
      const dist = Math.hypot(cx, cz), down = Math.hypot(cx - RX, cz - RZ);
      let h = 12 + Math.pow(rC(), 2.0) * (dist < 200 ? 62 : 90);
      if (down < 160) h = 18 + Math.pow(rC(), 1.4) * 95;
      if (cz >= 60 && cz < 160 && cx > -120 && cx < 110) h = Math.min(h, 40);
      if (cz > -40 && cz < 40 && cx < -48 && cx > -210) h = Math.min(h, 22);                 // keep the hero shots open
      if (cx > 90 && cz > 60 && cz < 320) h = Math.min(h, 45);                              // S5-S6 camera path
      (rC() > 0.5 ? cityA : cityB).push({ p: [cx, h / 2, cz], s: [w - 1, h, d] });
      if (h > 14) for (let y = 4; y < h - 2; y += 3.6) cityG.push({ p: [cx, y, cz], s: [w - 0.4, 1.3, d + 0.4] });
      if (h > 50 && rC() < 0.5) cityA.push({ p: [cx, h + 4, cz], s: [w * 0.6, 8, d * 0.6] });
    }
  }
  const cityGrp = new THREE.Group(); scene.add(cityGrp);
  instBoxes(cityGrp, kit.mat(0xd2c8b6), cityA); instBoxes(cityGrp, kit.mat(0xb9b2a6), cityB);
  instBoxes(cityGrp, kit.mat(0x5d7590, { roughness: 0.35 }), cityG, false);
  // water towers on a few roofs for texture
  const rW = rng(77);
  cityA.concat(cityB).filter(() => rW() < 0.08).forEach(o => {
    const top = o.p[1] + o.s[1] / 2;
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 10), kit.mat(0x8a6a4a)); tw.position.set(o.p[0], top + 3.5, o.p[2]); tw.castShadow = true; scene.add(tw);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.4, 10), kit.mat(0x6b5240)); cone.position.set(o.p[0], top + 5.7, o.p[2]); scene.add(cone);
    kit.box(scene, [2.4, 2, 2.4], 0x444444, [o.p[0], top, o.p[2]]);
  });

  // ---------------- traffic + people ----------------
  const cars = [], rCar = rng(29);
  const carColors = [0x1f3a5a, 0x2b2b2b, 0x7a2a2a, 0x2f5a3a, 0xd9cfb8];
  const addCar = (axis, lane, dir, v, ph, range) => {
    const g = rCar() < 0.6 ? cab(kit, scene) : oldCar(kit, scene, carColors[Math.floor(rCar() * carColors.length)]);
    cars.push({ g, axis, lane, dir, v, ph, range });
  };
  for (let n = 0; n < 26; n++) addCar('z', -41 + [-4.5, -1.5, 1.5, 4.5][n % 4], 1, 11 + rCar() * 5, n * 37, [-420, 520]);      // Lexington (southbound)
  for (let n = 0; n < 16; n++) addCar('x', 40 + [-3, 3][n % 2], n % 2 ? 1 : -1, 9 + rCar() * 5, n * 61, [-460, 460]);           // 42nd
  for (const x of [-200, 120, 280]) for (let n = 0; n < 9; n++) addCar('z', x + [-4, 0, 4][n % 3], x === 120 ? -1 : 1, 10 + rCar() * 4, n * 90, [-420, 520]);
  for (const z of [-40, 120, 280]) for (let n = 0; n < 7; n++) addCar('x', z + [-3, 3][n % 2], n % 2 ? 1 : -1, 9 + rCar() * 4, n * 120, [-460, 460]);
  const wrap = (v, [a, b]) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  on(t => cars.forEach(c => {
    const s = wrap(c.ph + c.dir * c.v * t, c.range);
    if (c.axis === 'z') { c.g.position.set(c.lane, 0, s); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { c.g.position.set(s, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
  }));
  const walkers = [], rP = rng(55);
  for (let n = 0; n < 70; n++) {
    const side = n % 4;
    const lane = [-31, -51, 31, 49][side], axis = side < 2 ? 'z' : 'x';
    walkers.push({ p: kit.person(scene, [0, 0, 0]), axis, lane: lane + (rP() - 0.5) * 2.5, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.7), ph: rP() * 300 });
  }
  on(t => walkers.forEach((w, n) => {
    const s = wrap(w.ph + w.v * t, [-150, 150]), bob = Math.abs(Math.sin(t * 8 + n)) * 0.08;
    if (w.axis === 'z') w.p.position.set(w.lane, bob, s); else w.p.position.set(s, bob, w.lane);
  }));

  // ---------------- the empty lot (S0) ----------------
  const lot = new THREE.Group(); scene.add(lot);
  kit.box(lot, [56, 0.12, 56], 0xa58a68, [0, 0, 0]);
  for (let k = 0; k < 28; k++) for (const [fx, fz, rot] of [[-28, -26 + k * 2, 0], [28, -26 + k * 2, 0], [-26 + k * 2, -28, 1], [-26 + k * 2, 28, 1]]) {
    if (k % 7 === 3) continue;
    kit.box(lot, rot ? [1.9, 2.4, 0.15] : [0.15, 2.4, 1.9], k % 2 ? 0x2f5a3a : 0x355f40, [fx, 0, fz]);
  }
  const lotWorkers = kit.crowd(lot, 12, [-20, -20, 20, 20], 0.12, 3);
  for (let k = 0; k < 9; k++) kit.box(lot, [4, 1.2, 4], 0x8d7a60, [-18 + (k % 3) * 18, 0.1, -18 + Math.floor(k / 3) * 18]);   // footings
  const lotCrane = kit.crane(lot, [12, -10], 26, 22);

  // ---------------- the tower: setback segments that start "fat" ----------------
  const FH = 2.5;
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);     // keeps y <= constant
  const TM = (c, o = {}) => { const m = kit.mat(c, { unique: true, ...o }); m.clippingPlanes = [clip]; return m; };
  const brickMat = TM(0xf1ede4, { roughness: 0.9 }), winMat = TM(0x24323f, { roughness: 0.3 }), bandMat = TM(0x6e747b);
  const baseMat = TM(0x2a2c30, { roughness: 0.5 });
  const towerMats = [brickMat, winMat, bandMat, baseMat];
  const segs = [];
  function makeSeg(y0, y1, wFinal, n) {
    const g = new THREE.Group(); g.position.y = y0; scene.add(g);
    const h = y1 - y0;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), brickMat); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
    const wins = [];
    for (let y = 0.9; y + 1.9 <= h + 0.01; y += FH) for (let i = 0; i < n; i++) {
      const u = -0.5 + (i + 0.5) / n, ww = 0.48 / n;
      wins.push({ p: [0.503, y + 0.85, u], s: [0.008, 1.7, ww] }, { p: [-0.503, y + 0.85, u], s: [0.008, 1.7, ww] });
      wins.push({ p: [u, y + 0.85, 0.503], s: [ww, 1.7, 0.008] }, { p: [u, y + 0.85, -0.503], s: [ww, 1.7, 0.008] });
    }
    instBoxes(g, winMat, wins, false);
    const cor = new THREE.Mesh(new THREE.BoxGeometry(1.012, 0.8, 1.012), bandMat); cor.position.y = h - 0.4; g.add(cor);
    const s = { g, y0, y1, h, wFinal, top: y1 }; segs.push(s); return s;
  }
  const seg0 = makeSeg(0, 40, 56, 14), seg1 = makeSeg(40, 55, 50, 12), seg2 = makeSeg(55, 77.5, 42, 10), shaft = makeSeg(77.5, 152.5, 30, 8), cap = makeSeg(152.5, 200, 30, 8);
  // dark granite base + Lexington entrance
  const base = new THREE.Group(); scene.add(base);
  kit.box(base, [56.6, 7, 56.6], 0, [0, 0, 0], { material: baseMat });
  kit.box(base, [0.6, 12, 9], 0, [-28.4, 0, 0], { material: baseMat });
  kit.box(base, [0.7, 9, 6], 0, [-28.5, 0, 0], { material: TM(0xd9a441, { emissive: 0x7a5410, emissiveIntensity: 0.4 }) });
  base.visible = false;
  const setW = (s, w, top = s.y1) => { s.g.scale.set(Math.max(0.01, w), Math.max(0.001, (top - s.y0) / s.h), Math.max(0.01, w)); s.g.visible = w > 0.3 && top > s.y0 + 0.01; s.top = top; };

  // zoning envelope ghost (S3)
  const ghost = new THREE.Group(); scene.add(ghost);
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.22, depthWrite: false });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xff6b1d });
  for (const [y0, y1, w] of [[0, 40, 57], [40, 55, 51], [55, 77.5, 43], [77.5, 152.5, 31], [152.5, 195, 20]]) {
    const geo = new THREE.BoxGeometry(w, y1 - y0, w); geo.translate(0, (y1 + y0) / 2, 0);
    ghost.add(new THREE.Mesh(geo, ghostMat), new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
  }
  ghost.visible = false;

  // ---------------- crown: seven stacked cross-vaults, sunburst trim, triangle windows ----------------
  const crownMatte = TM(0xe4e0d8, { roughness: 0.85 });
  const steelMat = TM(0xe3e9ef, { metalness: 0.45, roughness: 0.28, emissive: 0x5a6878, emissiveIntensity: 0.25 });
  const trimMat = TM(0x3a4450, { roughness: 0.4 });
  const triMat = TM(0x22303c, { emissive: 0xffd27a, emissiveIntensity: 0 });
  triMat.side = THREE.DoubleSide; trimMat.side = THREE.DoubleSide;
  const crown = new THREE.Group(); scene.add(crown);
  const CB = 152.5, tiers = [], crownBodies = [];
  for (let k = 0; k < 7; k++) {
    const r = 15 - k * 1.8, yc = CB + 4 + k * 5.2;
    const tg = new THREE.Group(); crown.add(tg);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2 * r * 0.97, yc - CB, 2 * r * 0.97), crownMatte); box.position.y = CB + (yc - CB) / 2; tg.add(box); crownBodies.push(box);
    for (const ry of [0, Math.PI / 2]) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2 * r, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), crownMatte);
      v.rotation.y = ry; v.position.y = yc; v.castShadow = true; tg.add(v); crownBodies.push(v);
    }
    for (let f = 0; f < 4; f++) {
      const a = f * Math.PI / 2;
      const face = new THREE.Group(); face.rotation.y = a; face.position.y = yc; tg.add(face);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.9, r + 0.05, 24, 1, 0, Math.PI), trimMat); ring.position.z = r + 0.06; face.add(ring);
      const nT = Math.max(3, 9 - k);
      for (let q = 0; q < nT; q++) {
        const th = Math.PI * (q + 0.5) / nT, rr = r - 2.0;
        const tri = new THREE.Mesh(new THREE.CircleGeometry(Math.min(1.0, r * 0.11), 3), triMat);
        tri.position.set(Math.cos(th) * rr, Math.sin(th) * rr, r + 0.07); tri.rotation.z = th; face.add(tri);
      }
    }
    tiers.push({ g: tg, r, yc });
  }
  const crownTop = tiers[6].yc + tiers[6].r;

  // ---------------- the secret spire: five sections ----------------
  const needleMat = TM(0xe9eef3, { metalness: 0.45, roughness: 0.25, emissive: 0xff7a2a, emissiveIntensity: 0 });
  const needle = new THREE.Group(); scene.add(needle);
  const NL = 42, NS = 5, needleSecs = [];
  for (let i = 0; i < NS; i++) {
    const rb = 1.5 * (1 - i / NS) + 0.06, rt = 1.5 * (1 - (i + 1) / NS) + 0.06;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, NL / NS, 8), needleMat); m.position.y = (i + 0.5) * NL / NS; m.castShadow = true; needle.add(m); needleSecs.push(m);
  }
  const NB0 = 146, NB1 = 188;                       // needle base hidden / raised; tip 188 -> 230
  const TIP = NB1 + NL;

  // ---------------- ornaments: radiator caps (31st floor), hubcap frieze (30th), eagles (61st) ----------------
  const frieze = new THREE.Group(); scene.add(frieze); frieze.visible = false;
  kit.box(frieze, [42.5, 3.2, 42.5], 0, [0, 72.2, 0], { material: bandMat });
  const discs = [];
  const discMat = TM(0xf4f6f8, { metalness: 0.4, roughness: 0.3, emissive: 0x8090a0, emissiveIntensity: 0.3 });
  for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) {
    const a = f * Math.PI / 2, u = -21 + 2.333 + i * 4.667;
    const d = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 14), discMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.45, 10), trimMat); d.add(hub);
    const g = new THREE.Group(); g.rotation.y = a; frieze.add(g);
    d.rotation.x = Math.PI / 2; d.position.set(u, 73.8, 21.35); g.add(d); discs.push(d);
  }
  const caps = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const c = radiatorCap(kit, scene, steelMat); c.position.set(sx * 19, 77.5, sz * 19); c.rotation.y = Math.atan2(sx, sz) + Math.PI / 2; c.scale.setScalar(1.6); c.visible = false; caps.push(c);
  }
  const eagles = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const e = eagle(kit, scene, steelMat); const dir = new THREE.Vector3(sx, 0, sz).normalize();
    e.rotation.y = Math.atan2(-sz, sx); e.visible = false; eagles.push({ e, dir, corner: new THREE.Vector3(sx * 15, 150, sz * 15) });
  }
  const EG = eagles[0];                               // SE eagle (+x,+z) for the Gus gag
  const eHead = EG.corner.clone().addScaledVector(EG.dir, 4.6).setY(150 + 0.55 + 1.15);

  // ---------------- the rival: 40 Wall Street (downtown) ----------------
  const rival = new THREE.Group(); rival.position.set(RX, 0, RZ); scene.add(rival);
  const rStone = kit.mat(0xcdbfa6), rWin = kit.mat(0x2e3b48, { roughness: 0.3 }), copper = kit.mat(0x6fae95, { roughness: 0.6 });
  const rWins = [];
  for (const [y0, y1, w, d] of [[0, 60, 50, 40], [60, 120, 36, 36], [120, 165, 26, 26]]) {
    kit.box(rival, [w, y1 - y0, d], 0, [0, y0, 0], { material: rStone });
    for (let y = y0 + 1.2; y < y1 - 1.5; y += 2.6) {
      rWins.push({ p: [0, y + 0.8, d / 2 + 0.05], s: [w - 3, 1.5, 0.1] }, { p: [0, y + 0.8, -d / 2 - 0.05], s: [w - 3, 1.5, 0.1] });
      rWins.push({ p: [w / 2 + 0.05, y + 0.8, 0], s: [0.1, 1.5, d - 3] }, { p: [-w / 2 - 0.05, y + 0.8, 0], s: [0.1, 1.5, d - 3] });
    }
    for (let x = -w / 2 + 3; x <= w / 2 - 3; x += 3) { rWins.push({ p: [x, (y0 + y1) / 2, d / 2 + 0.12], s: [0.5, y1 - y0 - 2, 0.12] }, { p: [x, (y0 + y1) / 2, -d / 2 - 0.12], s: [0.5, y1 - y0 - 2, 0.12] }); }
  }
  instBoxes(rival, rWin, rWins.filter(o => o.s[0] > 0.4 || o.s[2] > 0.4).map(o => o), false);
  const pyr = new THREE.Mesh(new THREE.ConeGeometry(18.4, 23, 4), copper); pyr.rotation.y = Math.PI / 4; pyr.position.y = 165 + 11.5; pyr.castShadow = true; rival.add(pyr);
  kit.box(rival, [4, 7, 4], 0, [0, 186, 0], { material: copper });
  const pole = kit.rod(rival, [0, 193, 0], [0, 204, 0], 0.35, 0xdfe5ea);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(5, 3, 8, 1), new THREE.MeshStandardMaterial({ color: 0xe8402f, side: THREE.DoubleSide, roughness: 0.8 }));
  flag.geometry.translate(2.5, 0, 0); flag.position.set(0, 202, 0); rival.add(flag);
  const flagBase = flag.geometry.attributes.position.array.slice();
  const confetti = [], rCf = rng(927);
  for (let n = 0; n < 90; n++) {
    const m = kit.box(scene, [0.6, 0.6, 0.12], [0xe8402f, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xffffff][n % 5], [0, 0, 0], { center: true });
    m.castShadow = false; m.visible = false;
    confetti.push({ m, x: RX + (rCf() - 0.5) * 50, z: RZ + (rCf() - 0.5) * 50, y0: 200 + rCf() * 25, v: 3 + rCf() * 4, s: rCf() * 6 });
  }

  // ---------------- construction kit (S18) ----------------
  const deck = new THREE.Group(); scene.add(deck); deck.visible = false;
  const deckCols = new THREE.Group(); deck.add(deckCols);
  const steelRed = kit.mat(0xb0503a, { roughness: 0.7 });
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const m = kit.box(deckCols, [0.03, 6, 0.03], 0, [-0.5 + i / 4, 0, -0.5 + j / 4], { material: steelRed }); m.castShadow = false; }
  for (let i = 0; i <= 4; i++) { kit.box(deckCols, [1, 0.5, 0.025], 0, [0, 5.6, -0.5 + i / 4], { material: steelRed }); kit.box(deckCols, [0.025, 0.5, 1], 0, [-0.5 + i / 4, 5.6, 0], { material: steelRed }); }
  const slab = kit.box(deckCols, [1.0, 0.5, 1.0], 0x9a958c, [0, -0.2, 0]); slab.castShadow = false;
  const deckWorkers = []; for (let n = 0; n < 12; n++) deckWorkers.push(kit.person(deck, [0, 0, 0], 1.1));
  const dCrane = kit.crane(deck, [6, 6], 14, 22);
  const wAt = y => (y < 40 ? 56 : y < 55 ? 50 : y < 77.5 ? 42 : y < 152.5 ? 30 : Math.max(8, 2 * (15 - (y - 152.5) * 0.35)));

  // ---------------- overlays ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const B = (txt, p, h) => { const s = kit.bubble(scene, txt, p, h); s.visible = false; return s; };
  const bubSun = B('My sun?!', [-32, 2.3, 30], 3);
  const sunGuy = kit.person(scene, [-32.5, 0, 30.5]); sunGuy.rotation.y = 0.4;
  const lblZoning = L('ZONING LIMIT', [-30, 72, 30], 7, { color: '#ffb36b' });
  const lblRival = L('RIVAL', [RX, 0, RZ], 16, { color: '#ffd0c4' });
  const lblYou = L('YOU', [0, 0, 0], 28);
  const lblRival2 = L('RIVAL', [RX, 0, RZ], 28, { color: '#ffd0c4' });
  const lbl185 = L('185 FT SPIRE', [-21, 178, 12], 7);
  const lbl927 = L('927 FT', [RX, 216, RZ], 6);
  const bubWin = B('We win!', [RX + 6, 178, RZ - 10], 4);
  const lbl90 = L('90 MIN', [-22, 214, 10], 9);
  const lbl1046 = L('1,046 FT', [0, 247, 0], 10);
  const lbl1000 = L('1,000 FT', [0, 222, 0], 7, { color: '#ffd27a' });
  const bubPlain = B('So plain…', [0, 0, 0], 2.2);
  const heroCar = oldCar(kit, scene, 0x8a1f1f); heroCar.visible = false;
  const lbl31 = L('31ST FLOOR', [24, 92, 27], 3);
  const lbl61 = L('61ST FLOOR', [27, 166, 29], 4.4);
  const bubWhoa = B('Whoa!', [0, 0, 0], 1.3);
  const lblPace = L('4 FLOORS / WEEK', [0, 0, 0], 9);
  const lblBricks = L('4 MILLION BRICKS', [0, 0, 0], 9);
  const title = L('CHRYSLER BUILDING', [0, 268, 0], 18);
  const sub = L('New York · 1930', [0, 239, 0], 9);
  const bubNext = B('Next?', [1.2, TIP + 3.2, 0.5], 2.2);

  // 1,000 ft ring
  const ring = new THREE.Group(); ring.position.y = TIP * 1000 / 1046; scene.add(ring); ring.visible = false;
  const ringM = new THREE.Mesh(new THREE.RingGeometry(18, 19.5, 64), new THREE.MeshBasicMaterial({ color: 0xffc94a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  const discM = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshBasicMaterial({ color: 0xffe2a0, side: THREE.DoubleSide, transparent: true, opacity: 0.18, depthWrite: false }));
  ringM.rotation.x = discM.rotation.x = -Math.PI / 2; ring.add(ringM, discM);
  lbl1000.position.set(26, ring.position.y + 1.5, 0);

  const gus = kit.pigeon(scene, 1.4); gus.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z, off = [120, 200, 140]) => { sun.target.position.set(x, 0, z); sun.position.set(x + off[0], off[1], z + off[2]); };

  // key times
  const t185 = at(/185/, T0(8), T0(8) + 1.4), t927 = at(/927/, T0(9), T0(9) + 1.6), t90 = at(/^90/, T0(10), T0(10) + 1.0);
  const t27 = at(/^27/, T0(10), T0(10) + 2.5), t1046 = at(/1046|1,046/, T0(10), T0(11)), t1000 = at(/^1000|^1,000/, T0(11), T0(11) + 3.2);
  const t31 = at(/31/, T0(14), T0(14) + 0.5), t61 = at(/61/, T0(16), T0(16) + 0.5), tCrown = at(/crown/i, T0(16), T0(16) + 2.6);
  const tFour = at(/^four/i, T0(18), T0(18) + 1.8), tMillion = at(/million/i, T0(18), T0(18) + 3.6);
  const tEagle = at(/eagle/i, T0(17), T0(17) + 1.7), tSlide = at(/slides/i, T0(17), T0(17) + 2.4);

  // tower state over time --------------------------------------------------------------
  const W0 = 56;
  const carveK = (t, d0, dur) => prog(t, T0(4) + d0, dur, ease.inOut);
  const shaftTopAt = t => {
    if (t < T0(4)) return 152.5;
    if (t < T0(6)) return lerp(152.5, 118, carveK(t, 0.7, 1.3));
    return lerp(118, 152.5, prog(t, T0(6) + 0.2, 0.9, ease.out));
  };
  const crownRiseAt = t => (t < T0(6) ? 0 : prog(t, T0(6) + 1.7, 1.0, ease.out));
  const rivalHAt = t => {
    if (t < T0(5)) return 0;
    let h = 150 * prog(t, T0(5) + 0.3, 2.6, ease.out);
    if (t >= T0(6)) h = lerp(150, 172, prog(t, T0(6) + 1.0, 0.7)) ;
    if (t >= T0(6) + 2.2) h = lerp(172, 195, prog(t, T0(6) + 2.2, 0.7));
    return h;
  };
  const buildH = t => (t >= T0(18) && t < T0(19) ? lerp(4, crownTop + 2, prog(t, T0(18) + 0.2, D(18) - 0.6, ease.inOut)) : null);

  // ---------------- timeline ----------------
  on(t => {
    // sun / golden hour
    if (t >= T0(2) && t < T0(4)) focusSun(0, 0, [260, 110, -30]);
    else if ((t >= T0(5) && t < T0(6)) || (t >= T0(9) && t < T0(10))) focusSun(RX, RZ);
    else focusSun(0, 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0 lot, S1 rise (clip plane)
    lot.visible = t < T0(1) + 0.6;
    lotWorkers.forEach((p, n) => { p.position.x += Math.sin(t * 1.3 + n) * 0.02; });
    lotCrane.top.rotation.y = t * 0.6;
    const rise = prog(t, T0(1) + 0.15, D(1) - 0.3, ease.inOut);
    const bh = buildH(t);
    clip.constant = t < T0(1) ? -1 : t < T1(1) ? 200 * rise + 0.01 : bh != null ? bh : 1e5;

    // segment widths
    const fatW = (d0, dur, wf) => (t < T0(4) ? W0 : lerp(W0, wf, carveK(t, d0, dur)));
    setW(seg0, W0); setW(seg1, fatW(2.0, 1.0, 50)); setW(seg2, fatW(1.4, 1.0, 42));
    const sTop = shaftTopAt(t);
    setW(shaft, fatW(0.7, 1.3, 30), sTop);
    const capK = t < T0(4) ? 0 : carveK(t, 0.15, 0.8);
    setW(cap, lerp(W0, 0, capK), 200);
    cap.g.visible = capK < 0.98;
    base.visible = t >= T0(4) + 2.6;
    [seg0, seg1, seg2, shaft, cap].forEach(s => { if (t < T0(1)) s.g.visible = false; });

    // S3-S4 zoning ghost
    ghost.visible = t >= T0(3) + 1.0 && t < T0(4) + 3.0;
    if (ghost.visible) { const k = prog(t, T0(3) + 1.0, 1.0, ease.out); ghost.scale.set(1, Math.max(0.01, k), 1); ghostMat.opacity = 0.24 * (1 - prog(t, T0(4) + 2.2, 0.8)); }
    show(bubSun, t, T0(3) + 0.3, T0(4));
    show(lblZoning, t, T0(3) + 1.4, T0(4) + 0.4);

    // crown: hidden until the race, rises out of the shaft, later restacks in steel (S16)
    const cr = crownRiseAt(t);
    const restack = t >= tCrown - 0.1;
    crown.visible = cr > 0.001 || t >= T0(7);
    crown.position.y = (sTop - 152.5) - 42 * (1 - cr);
    tiers.forEach((tr, k) => {
      let dy = 0;
      if (t >= T0(16) && t < T0(17)) { const kk = prog(t, tCrown - 0.1 + k * 0.28, 0.45, ease.out); dy = 14 * (1 - kk); tr.g.visible = kk > 0.01 || t < tCrown - 0.1; }
      else tr.g.visible = true;
      tr.g.position.y = dy;
    });
    crownBodies.forEach(m => (m.material = restack || t >= T0(17) ? steelMat : crownMatte));
    steelMat.emissiveIntensity = 0.25 + (t >= tCrown && t < T0(17) ? 0.9 * Math.max(0, Math.sin(clamp((t - tCrown - 1.6) / 1.2) * Math.PI)) : 0);
    triMat.emissiveIntensity = t >= tCrown + 1.0 ? 0.6 + 0.6 * prog(t, T0(19), 1.5) : 0;

    // S8 x-ray + spire assembly; S10 hoist
    const xr = t >= T0(8) && t < T0(9) ? prog(t, T0(8), 0.4) : 0;
    for (const m of [crownMatte, brickMat, winMat, bandMat]) { if (m.transparent !== xr > 0) { m.transparent = xr > 0; m.needsUpdate = true; } m.opacity = 1 - 0.9 * xr; m.depthWrite = xr < 0.5; }
    needleMat.emissiveIntensity = xr > 0 ? 2.6 : 0; needleMat.emissive.setHex(0xff5a1a); needleMat.color.setHex(xr > 0 ? 0xff6b3d : 0xe9eef3);
    needle.visible = t >= T0(8) || t >= T0(19);
    const nb = t < T0(10) ? NB0 : lerp(NB0, NB1, prog(t, t90 + 0.1, D(10) - (t90 - T0(10)) - 0.6, ease.inOut));
    needle.position.y = nb + crown.position.y;
    needleSecs.forEach((m, i) => { const ti = T0(8) + 0.4 + i * 0.6; const k = t < T0(9) ? prog(t, ti, 0.55, ease.out) : 1; m.visible = k > 0.01; m.position.y = (i + 0.5) * NL / NS + 26 * (1 - k); });
    show(lbl185, t, t185, T0(9));
    show(lbl90, t, t90, T0(11));

    // S5-S9 rival
    const rh = rivalHAt(t);
    rival.visible = rh > 0.5; rival.scale.y = Math.max(0.001, rh / 195);
    const poleK = t < T0(9) ? 0 : prog(t, T0(9) + 0.2, 1.0, ease.out);
    pole.visible = poleK > 0.01; pole.scale.y = Math.max(0.001, pole.userData.len * poleK);
    flag.visible = poleK > 0.95;
    if (flag.visible) { const pa = flag.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = flagBase[i * 3]; pa.setZ(i, Math.sin(x * 1.3 - t * 9) * 0.35 * (x / 5)); } pa.needsUpdate = true; }
    confetti.forEach(c => { c.m.visible = t >= t927 && t < T0(10); if (!c.m.visible) return; const tt = t - t927; c.m.position.set(c.x + Math.sin(tt * 2 + c.s) * 3, c.y0 - c.v * tt, c.z + Math.cos(tt * 1.7 + c.s) * 3); c.m.rotation.set(tt * 5 + c.s, tt * 3, 0); });
    lblRival.position.set(RX, rh + 7, RZ); show(lblRival, t, T0(5) + 0.9, T0(6));
    lblRival2.position.set(RX, rh + 22, RZ); show(lblRival2, t, T0(6), T0(7));
    lblYou.position.set(0, (cr > 0.5 ? crownTop + crown.position.y : sTop) + 22, 0); show(lblYou, t, T0(6) + 0.2, T0(7));
    show(lbl927, t, t927, T0(10));
    show(bubWin, t, t927 + 0.7, T0(10));

    // S11 1,000 ft ring
    ring.visible = t >= T0(11) && t < T0(12);
    if (ring.visible) { const k = prog(t, t1000 - 0.3, 0.5, ease.back); ring.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); ringM.rotation.z = t * 0.3; }
    show(lbl1046, t, t1046, T0(12));
    show(lbl1000, t, t1000, T0(12));

    // S12 plain
    heroCar.visible = t >= T0(12) && t < T0(13);
    if (heroCar.visible) { const k = (t - T0(12)) / (T0(13) - T0(12)); heroCar.position.set(lerp(-128, -80, k), 0, 40); heroCar.rotation.y = 0; }
    bubPlain.position.set(heroCar.position.x + 0.5, 2.6, 40);
    show(bubPlain, t, T0(12) + 1.2, T0(13));

    // S14 frieze + caps
    frieze.visible = t >= T0(14);
    discs.forEach((d, n) => { const k = t < T0(14) ? 0 : prog(t, T0(14) + 1.6 + (n % 9) * 0.12, 0.35, ease.back); d.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); d.visible = k > 0.01; });
    caps.forEach((c, n) => { c.visible = t >= t31 + 0.3; if (c.visible) { const k = prog(t, t31 + 0.3 + n * 0.1, 0.5, ease.back); c.scale.setScalar(1.6 * Math.max(0.01, k)); } });
    show(lbl31, t, t31, T0(15));

    // S16 eagles
    eagles.forEach(({ e, dir, corner }, n) => {
      const k = t < T0(16) ? 0 : prog(t, t61 + 0.2 + n * 0.12, 0.7, ease.out);
      e.visible = k > 0.01; e.position.copy(corner).addScaledVector(dir, -6 * (1 - k));
    });
    show(lbl61, t, t61, T0(17));

    // S17 Gus on the eagle; S20 Gus on the needle
    gus.visible = false;
    if (t >= T0(17) && t < T0(18)) {
      gus.visible = true;
      const land = tEagle + 0.2, slide = tSlide;
      const side = new THREE.Vector3(-EG.dir.z, 0, EG.dir.x);
      if (t < land) { const k = prog(t, T0(17), land - T0(17), ease.out); gus.position.copy(eHead).addScaledVector(side, -16 * (1 - k)).add(new THREE.Vector3(0, 8 * (1 - k), 0)); gus.userData.flap(t, true); }
      else if (t < slide) { gus.position.copy(eHead).add(new THREE.Vector3(0, Math.abs(Math.sin((t - land) * 10)) * 0.1, 0)); gus.userData.flap(t, false); }
      else {
        const s = t - slide, sl = Math.min(s, 0.45);
        gus.position.copy(eHead).addScaledVector(EG.dir, 3.4 * sl / 0.45).add(new THREE.Vector3(0, -1.2 * sl / 0.45 - (s > 0.45 ? 9 * (s - 0.45) * (s - 0.45) * 2.4 : 0), 0));
        if (s > 1.1) gus.position.add(new THREE.Vector3(0, 14 * (s - 1.1) * (s - 1.1), 0)).addScaledVector(side, 6 * (s - 1.1));
        gus.userData.flap(t, s > 0.5);
      }
      gus.rotation.set(0, Math.atan2(-EG.dir.z, EG.dir.x) + (t > slide ? 0 : -0.4), t > slide && t < slide + 0.6 ? -0.5 : 0);
    } else if (t >= T0(20) - 0.2) {
      gus.visible = true; const k = prog(t, T0(20) - 0.2, 1.1, ease.out);
      gus.position.set(lerp(-14, 0, k), TIP + lerp(9, -0.1, k), lerp(10, 0, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    bubWhoa.position.copy(eHead).add(new THREE.Vector3(0.5, 2.2, 0.5)); show(bubWhoa, t, tSlide, T0(18));
    show(bubNext, t, T0(20) + 1.0, 1e9);

    // S18 construction
    const riseH = t >= T0(1) && t < T1(1) ? 200 * rise : null, dh = bh ?? riseH;
    deck.visible = dh != null && dh > 1;
    if (deck.visible) {
      const w = bh != null ? wAt(bh - 0.5) : W0;
      deck.position.y = dh - 0.6; deckCols.scale.set(w, 1, w);
      deckWorkers.forEach((p, n) => { const a = n * 2.4 + t * (n % 2 ? 0.6 : -0.5); p.position.set(Math.cos(a) * w * 0.33, 0.1, Math.sin(a) * w * 0.33); });
      dCrane.top.rotation.y = t * 1.1; dCrane.group.position.set(Math.min(6, w * 0.3), 0, Math.min(6, w * 0.3));
      lblPace.position.set(0, dh + 16, 0); lblBricks.position.set(0, dh + 16, 0);
    }
    show(lblPace, t, tFour, tMillion - 0.15);
    show(lblBricks, t, tMillion, T0(19));

    // S19 titles
    show(title, t, T0(19) + 0.6, T0(20));
    show(sub, t, T0(19) + 1.1, T0(20));
  });

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const mv = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, ...o });
  // S0 hook: low and fast up Lexington against the southbound traffic, ending on the empty lot
  mv(0, [-43, 3.2, 175], [-40, 3, 120], [-46, 9, 42], [-6, 8, 2], { ease: ease.linear, push: 0, drift: 0.12 });
  // S1 the fat box rises
  mv(T0(1), [-41, 50, 120], [0, 40, 0], [-62, 140, 150], [0, 130, 0], { push: 0.1 });
  // S2-S3 push on the box, then drop into the shadowed street
  mv(T0(2), [-75, 205, 95], [0, 185, 0], [-43, 4, 88], [-25, 28, 0], { push: 0.05, drift: 0.12 });
  // S4 carve into setbacks
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 185, radius2: 150, height: 75, height2: 125, a0: -0.85, a1: 0.25, lookY: 95 }, push: 0 });
  // S5-S6 the rival rises downtown, pull back to see both
  mv(T0(5), [118, 30, RZ + 45], [RX, 55, RZ], [112, 75, RZ + 25], [RX, 125, RZ], { push: 0.05, drift: 0.25 });
  dir.add({ t0: T0(6), orbit: { center: [20, 0, 125], radius: 320, radius2: 295, height: 150, height2: 172, a0: 1.15, a1: 0.95, lookY: 112 }, push: 0 });
  // S7-S8 into the crown, x-ray spire assembly
  mv(T0(7), [78, 205, 92], [0, 178, 0], [30, 178, 40], [0, 172, 0], { push: 0.08, drift: 0.3 });
  // S9 the rival's party
  dir.add({ t0: T0(9), orbit: { center: [RX, 0, RZ], radius: 58, radius2: 44, height: 200, height2: 192, a0: 2.55, a1: 1.75, lookY: 194 }, push: 0 });
  // S10 hoist
  mv(T0(10), [58, 172, 78], [0, 188, 0], [44, 222, 60], [0, 212, 0], { push: 0.06, drift: 0.25 });
  // S11 orbit the needle tip and the 1,000 ft ring
  dir.add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 70, radius2: 88, height: 236, height2: 214, a0: 0.6, a1: 2.1, lookY: 220 }, push: 0 });
  // S12 street level: a sedan on 42nd St, the plain shaft above
  mv(T0(12), [-140, 4.5, 40], [-20, 14, 18], [-96, 4.5, 40], [-5, 62, 5], { push: 0, drift: 0.08 });
  // S13-S14 close on the 31st floor corner
  mv(T0(13), [66, 96, 70], [20, 76, 20], [36, 84, 46], [16, 76, 19], { push: 0.05, drift: 0.3 });
  // S15-S16 fly up the shaft to the 61st floor and the crown
  mv(T0(15), [52, 84, 58], [14, 98, 14], [50, 166, 58], [0, 166, 0], { push: 0, drift: 0.3 });
  // S17 Gus vs the eagle
  dir.follow(T0(17), (t, u) => {
    const a = Math.atan2(EG.dir.z, EG.dir.x) + 0.75 - 0.5 * u, r = 13 - 2 * u;
    return { pos: [eHead.x + Math.cos(a) * r, eHead.y + 3.5 - 1.5 * u, eHead.z + Math.sin(a) * r], look: [eHead.x, eHead.y - 1.2 - 1.5 * u, eHead.z] };
  });
  // S18 build-up at four floors a week: camera rides the rising deck
  dir.follow(T0(18), (t, u) => {
    const h = buildH(t) ?? crownTop, a = 0.55 + 1.3 * u, r = 100 - 30 * u;
    return { pos: [Math.sin(a) * r, h + 20, Math.cos(a) * r], look: [0, h - 2, 0] };
  });
  // S19 golden-hour hero
  mv(T0(19), [-125, 95, 150], [0, 160, 0], [-80, 165, 100], [0, 222, 0], { ease: ease.inOut, push: 0, drift: 0.3 });
  // S20 Gus on the needle
  dir.add({ t0: T0(20), orbit: { center: [0, 0, 0], radius: 30, radius2: 20, height: TIP + 6, height2: TIP + 2, a0: 2.0, a1: 3.4, lookY: TIP + 0.5 }, push: 0 });

  dir.punch([T0(2), T0(7), t185, t927, t90, t27, t1046, t1000, T0(13), t31, t61, T0(15), tFour, tMillion, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.3, T0(3) + 1.4, T0(5) + 0.9, t185, t927, t90, t1046, t1000, t31, t61, tSlide, tFour, tMillion, T0(19) + 0.6, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < NS; i++) sfx.push({ t: T0(8) + 0.95 + i * 0.6, type: 'thud' });
  sfx.push({ t: T1(10) - 0.4, type: 'thud' }, { t: t1046, type: 'ding' }, { t: tCrown + 1.6, type: 'ding' }, { t: tEagle + 0.2, type: 'thud' });

  console.error(`chrysler: crownTop ${crownTop.toFixed(1)}, tip ${TIP}, cars ${cars.length}, city ${cityA.length + cityB.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

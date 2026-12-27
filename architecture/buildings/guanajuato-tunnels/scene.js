// Guanajuato tunnels: a flooding ravine city that moves its traffic into the old riverbed and the hills.
// One block per script sentence (T0(i) = start of sentence i). Ravine along X, back slope z < 0, front slope z > 0.
import { Hs, withFollow, withScreenOverlays, iboxes, forest, glowTube, slopeCar } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const sIdx = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t) i = k; return i; };

  // ---------------- terrain ----------------
  const X0 = -900, X1 = 900;
  const EARTH = [new THREE.Color(0xb59b74), new THREE.Color(0xa58c66), new THREE.Color(0x9fae6a), new THREE.Color(0x8fa25c)];
  const COBBLE = new THREE.Color(0xc2b296);
  const r0 = rng(3);
  for (const side of [1, -1]) {
    const geo = new THREE.PlaneGeometry(X1 - X0, 415, 180, 83); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + (X0 + X1) / 2, z = side * (pos.getZ(i) + 207.5 + 5);
      pos.setX(i, x); pos.setZ(i, z); pos.setY(i, Hs(z));
      const a = Math.abs(z), c = a <= 13.2 ? COBBLE : EARTH[(Math.floor(r0() * 4))].clone().lerp(EARTH[a > 120 ? 3 : 0], 0.3);
      cols.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    if (side < 0) geo.index.array.reverse();          // keep faces pointing up after the mirror
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide }));
    m.receiveShadow = true; scene.add(m);
  }
  kit.box(scene, [X1 - X0, 0.2, 10.6], 0x8c7a62, [0, -0.2, 0]);                   // riverbed

  // ---------------- channel walls (earth banks -> stone) ----------------
  const wallMat = kit.mat(0x9c8a70, { unique: true, transparent: true });
  const walls = [];
  for (const s of [1, -1]) walls.push(kit.box(scene, [X1 - X0, 5, 0.6], 0, [0, 0, s * 5.3], { material: wallMat }));
  const stoneMat = kit.mat(0xb7a690, { unique: true, transparent: true });
  const stone = new THREE.Group(); scene.add(stone);
  const CX0 = -172, CX1 = 172;                                                        // covered city stretch
  for (const s of [1, -1]) {
    kit.box(stone, [CX1 - CX0, 5.2, 0.5], 0, [0, 0, s * 4.75], { material: stoneMat });
    for (let x = CX0 + 2.5; x < CX1; x += 5) kit.box(stone, [0.9, 5.2, 0.4], 0, [x, 0, s * 4.4], { material: stoneMat });
  }
  stone.scale.y = 0.001; stone.visible = false;
  const frontStone = []; stone.traverse(o => o.isMesh && o.position.z > 0 && frontStone.push(o));

  // arches + deck over the channel
  const ribGeo = (() => { const R = 7, half = Math.asin(5 / R); const g = new THREE.TorusGeometry(R, 0.35, 4, 10, half * 2); g.rotateZ(Math.PI / 2 - half); g.translate(0, -2.4, 0); g.rotateY(Math.PI / 2); return g; })();
  const ribs = new THREE.InstancedMesh(ribGeo, kit.mat(0xa8977f, { unique: true, transparent: true }), 70);
  { const M = new THREE.Matrix4(); let k = 0; for (let x = CX0 + 2.5; x < CX1 && k < 70; x += 5) { M.makeTranslation(x, 0, 0); ribs.setMatrixAt(k++, M); } ribs.count = k; }
  ribs.castShadow = true; scene.add(ribs); ribs.visible = false;
  const deckMat = kit.mat(0xc9b89c, { unique: true, transparent: true });
  const deck = kit.box(scene, [CX1 - CX0, 0.6, 10.2], 0, [0, 4.6, 0], { material: deckMat }); deck.castShadow = false;
  deck.geometry.translate((CX1 - CX0) / 2, 0, 0); deck.position.x = CX0; deck.visible = false;

  // deck houses (built right over the river)
  const rD = rng(41), deckList = [];
  for (let x = CX0 + 4; x < CX1 - 4;) {
    const w = 6 + rD() * 5;
    const skip = (x > 48 && x < 172) || (x > -4 && x < 30) || (x > -62 && x < -20) || rD() < 0.15;
    if (!skip) deckList.push({ x: x + w / 2, y: 5.2, z: (rD() - 0.5) * 1.5, w: w - 0.6, h: 4 + rD() * 5, d: 6.5, c: 0xffffff });
    x += w;
  }
  const deckHouseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true });
  const deckHouses = iboxes(scene, deckList, { material: deckHouseMat, cast: false }); deckHouses.visible = false;

  // ---------------- houses on the slopes ----------------
  const BRIGHT = [0xf2b632, 0x2f7fc1, 0x3fae7a, 0xe86fa8, 0xf08a3c, 0x7c5cc4, 0x35b5b0, 0xe85a4f, 0xf6e7c1, 0x9ccf4a].map(h => new THREE.Color(h));
  const DUST = new THREE.Color(0xcbbda4);
  const rH = rng(67), houses = [];
  const LANE_X = 40, ALLEY_X = -40, PORTAL_X = 100, MINE_X = -200, GUS_X = 12;
  const blocked = (x, zf, w) => {
    const s = Math.sign(zf), a = Math.abs(zf), x0 = x - w / 2, x1 = x + w / 2;
    if (s < 0 && x1 > LANE_X - 9 && x0 < LANE_X + 9 && a < 112) return true;
    if (s < 0 && x1 > ALLEY_X - 11 && x0 < ALLEY_X + 11 && a < 40) return true;
    if (s < 0 && x1 > PORTAL_X - 12 && x0 < PORTAL_X + 12 && a < 24) return true;
    if (s < 0 && x1 > GUS_X - 9 && x0 < GUS_X + 9 && a < 18) return true;
    if (s < 0 && x1 > MINE_X - 14 && x0 < MINE_X + 14 && a < 26) return true;
    if (s < 0 && x1 > -40 && x0 < 0 && a > 112) return true;                   // mine on the ridge
    return false;
  };
  for (const s of [1, -1]) for (let r = 0; r < 15; r++) {
    const zf = s * (14 + 7 * r);
    for (let x = -300 + (r % 2) * 3; x < 300;) {
      const w = 5 + rH() * 3.5, ax = Math.abs(x);
      const fill = ax < 175 ? 0.9 : ax < 260 ? 0.35 : 0.12;
      if (rH() < fill && !blocked(x + w / 2, zf, w)) houses.push({ x: x + w / 2, zf, s, r, w: w - 0.5, d: 4.5 + rH() * 1.5, h: 3.5 + rH() * (r < 4 ? 6 : 4.5), ci: Math.floor(rH() * BRIGHT.length) });
      x += w;
    }
  }
  // lane-side houses (steep lane at LANE_X) and the special houses
  for (let r = 0; r < 14; r++) for (const sd of [-1, 1]) {
    const zf = -(14 + 7 * r), w = 7.2;
    houses.push({ x: LANE_X + sd * (1.3 + w / 2), zf, s: -1, r, w, d: 6.3, h: 4.5 + rH() * 3, ci: Math.floor(rH() * BRIGHT.length) });
  }
  const houseList = [], winList = [], capList = [];
  const muted = h => BRIGHT[h.ci].clone().lerp(DUST, 0.62);
  houses.forEach(h => {
    const g = Hs(h.zf), zc = h.zf + h.s * h.d / 2;
    h.base = g; h.top = g + h.h; h.zc = zc;
    houseList.push({ x: h.x, y: g - 7, z: zc, w: h.w, h: h.h + 7, d: h.d, c: muted(h) });
    capList.push({ x: h.x, y: h.top, z: zc, w: h.w + 0.3, h: 0.35, d: h.d + 0.3, c: [0xd2c2a8, 0xc98a62, 0xb9a58c, 0xa9785a, 0xd8cdb8][h.ci % 5] });
    const storeys = Math.max(1, Math.floor(h.h / 3)), nw = h.w > 6.5 ? 3 : 2;
    for (let q = 0; q < storeys; q++) for (let k = 0; k < nw; k++)
      winList.push({ x: h.x + (k - (nw - 1) / 2) * (h.w / nw), y: g + 1.1 + q * 3, z: h.zf - h.s * 0.06, w: 0.9, h: 1.4, d: 0.14, c: q === 0 && k === 0 ? 0x6b4a32 : 0x2f3f4f });
  });
  const houseMesh = iboxes(scene, houseList);
  const capMesh = iboxes(scene, capList, { cast: false });
  const winMesh = iboxes(scene, winList, { cast: false });
  const setHouseColors = k => { const c = new THREE.Color(); houses.forEach((h, i) => { houseMesh.setColorAt(i, c.copy(muted(h)).lerp(BRIGHT[h.ci], k(h))); }); houseMesh.instanceColor.needsUpdate = true; };
  const deckSetColors = k => { const c = new THREE.Color(); deckList.forEach((b, i) => deckHouses.setColorAt(i, c.copy(BRIGHT[i % BRIGHT.length]).lerp(DUST, 0.62 * (1 - k)))); deckHouses.instanceColor.needsUpdate = true; };
  deckSetColors(0);

  // the steep lane surface
  { const g = new THREE.BufferGeometry(), za = -13, zb = -112, w = 1.3;
    g.setAttribute('position', new THREE.Float32BufferAttribute([LANE_X - w, Hs(za) + 0.06, za, LANE_X + w, Hs(za) + 0.06, za, LANE_X - w, Hs(zb) + 0.06, zb, LANE_X + w, Hs(zb) + 0.06, zb], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals();
    const m = new THREE.Mesh(g, kit.mat(0x9d8f7c, { roughness: 1 })); m.material.side = THREE.DoubleSide; m.receiveShadow = true; scene.add(m);
    for (let z = -16; z > -110; z -= 2.2) kit.box(scene, [2.5, 0.06, 0.12], 0x7f7262, [LANE_X, Hs(z) + 0.04, z]);
  }

  // the narrow alley (two houses 0.68 m apart, balconies nearly touching)
  const AZ = -22, AG = Hs(AZ), AB = AG - 2, AH = 14, GAP = 0.68;
  const alley = new THREE.Group(); scene.add(alley);
  const aCols = [0xf2b632, 0x2f7fc1];
  [-1, 1].forEach((sd, n) => {
    const x0 = ALLEY_X + sd * GAP / 2, xc = x0 + sd * 3.2;
    kit.box(alley, [6.4, AH, 12], aCols[n], [xc, AB, AZ - 6]);
    kit.box(alley, [6.8, 0.4, 12.4], 0xf3ece0, [xc, AB + AH, AZ - 6]);
    for (let q = 0; q < 3; q++) for (const dx of [-1.6, 1.6]) kit.box(alley, [1.0, 1.5, 0.14], 0x2f3f4f, [xc + dx, AG + 1.4 + q * 3.3, AZ + 0.04]);
    for (let q = 0; q < 3; q++) for (const dx of [-1.6, 1.6]) {
      kit.box(alley, [1.35, 1.85, 0.08], 0xf3ece0, [xc + dx, AG + 1.22 + q * 3.3, AZ + 0.02]);
      kit.box(alley, [0.4, 1.6, 0.1], [0x3fae7a, 0xe85a4f][n], [xc + dx - 0.95, AG + 1.35 + q * 3.3, AZ + 0.06]);
      kit.box(alley, [0.4, 1.6, 0.1], [0x3fae7a, 0xe85a4f][n], [xc + dx + 0.95, AG + 1.35 + q * 3.3, AZ + 0.06]);
      kit.box(alley, [1.3, 0.15, 0.4], 0xe9e1d2, [xc + dx, AG + 1.2 + q * 3.3, AZ + 0.2]);
      kit.box(alley, [1.0, 0.3, 0.3], 0x5f9a48, [xc + dx, AG + 1.35 + q * 3.3, AZ + 0.25]);
    }
    kit.box(alley, [6.8, 0.6, 0.3], 0xf3ece0, [xc, AG + 10.6, AZ + 0.15]);
    for (const by of [AG + 4.3, AG + 7.6]) {                                         // balconies into the gap
      kit.box(alley, [0.26, 0.18, 2.6], 0xe9e1d2, [x0 - sd * 0.13, by, AZ - 2.2]);
      kit.box(alley, [0.05, 0.75, 2.6], 0x3a3a3a, [x0 - sd * 0.25, by + 0.18, AZ - 2.2]);
      kit.box(alley, [0.2, 0.3, 0.3], 0x5f9a48, [x0 - sd * 0.12, by + 0.18, AZ - 1.4]);
      kit.box(alley, [0.05, 1.6, 0.9], 0x6b4a32, [x0 + sd * 0.02, by + 0.18, AZ - 2.9]);   // balcony door
    }
  });
  const alleyMeshes = []; alley.traverse(o => o.isMesh && alleyMeshes.push(o));

  // house Gus stands on at the end
  const GH = { x: GUS_X, zf: -15, top: 11.2 };
  kit.box(scene, [10, GH.top - 1, 6.5], 0xe86fa8, [GH.x, 1, GH.zf - 3.25]);
  kit.box(scene, [10.3, 0.55, 0.4], 0xf3ece0, [GH.x, GH.top, GH.zf - 0.2]);
  kit.box(scene, [10.3, 0.3, 6.8], 0xf3ece0, [GH.x, GH.top - 0.3, GH.zf - 3.25]);
  for (const dx of [-3, 0, 3]) for (const y of [Hs(GH.zf) + 1, Hs(GH.zf) + 3.8]) kit.box(scene, [1.0, 1.5, 0.14], 0x2f3f4f, [GH.x + dx, y, GH.zf + 0.04]);
  const gusSpot = new THREE.Vector3(GH.x, GH.top + 0.55, GH.zf - 0.2);
  // papel picado (cut-paper bunting) strung behind Gus's roof for the ending
  const flags = [], bunting = new THREE.Group(); scene.add(bunting); bunting.visible = false;
  const flagGeo = new THREE.PlaneGeometry(0.8, 0.95).translate(0, -0.48, 0);
  const flagCols = [0xe86fa8, 0xf2b632, 0x35b5b0, 0x7c5cc4, 0xf08a3c, 0x3fae7a, 0x2f7fc1];
  for (let j = 0; j < 3; j++) {
    const z = GH.zf - 5 - j * 4.5, y = GH.top + 4.2 + j * 1.8, xa = GH.x - 15, xb = GH.x + 15;
    kit.rod(bunting, [xa, y, z], [xb, y, z], 0.03, 0x444444);
    for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(flagGeo, kit.mat(flagCols[(i + j * 3) % 7], { unique: false })); m.material.side = THREE.DoubleSide; m.position.set(xa + 0.75 + i * 1.5, y - 0.02, z); bunting.add(m); flags.push({ m, i, j }); }
  }

  // tunnel portal (traffic into the hill) and the mine portal (miners come out)
  const portal = (x, label) => {
    const g = new THREE.Group(); g.position.set(x, 5, -13.4); scene.add(g);
    kit.box(g, [18, 8, 1.2], 0xa8977f, [0, 0, -0.4]);
    kit.box(g, [6.4, 4.6, 0.3], 0x14110e, [0, 0, 0.3]);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.45, 4, 12, Math.PI), kit.mat(0xd8c9ae)); arch.position.set(0, 4.4, 0.35); g.add(arch);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 16, 0, Math.PI), kit.mat(0x14110e)); disc.position.set(0, 4.4, 0.3); g.add(disc);
    return g;
  };
  portal(PORTAL_X); portal(MINE_X);

  // ---------------- forest / ridge ----------------
  const rT = rng(9), trees = [];
  for (let n = 0; n < 900; n++) {
    const s = rT() < 0.5 ? 1 : -1, z = s * (118 + rT() * 80), x = -600 + rT() * 1100;
    if (s < 0 && x > -45 && x < 5 && Math.abs(z) < 140) continue;
    trees.push([x, Hs(z), z, 1.6 + rT() * 1.6]);
  }
  for (let n = 0; n < 260; n++) { const s = rT() < 0.5 ? 1 : -1, z = s * (16 + rT() * 100), x = (rT() < 0.5 ? -1 : 1) * (180 + rT() * 380); trees.push([x, Hs(z), z, 1.3 + rT()]); }
  forest(scene, trees);

  // ---------------- the mine on the ridge ----------------
  const MZ = -126, MG = Hs(MZ), MX = -20;
  const mine = new THREE.Group(); mine.position.set(MX, MG, MZ); scene.add(mine);
  kit.box(mine, [14, 7, 10], 0x9a5b3c, [-10, 0, 0]);
  kit.box(mine, [15, 0.6, 11], 0x5a4a3c, [-10, 7, 0]);
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) kit.rod(mine, [x, 0, z], [x * 0.25, 22, z * 0.25], 0.35, 0x6b4a32);
  kit.box(mine, [3, 0.6, 3], 0x6b4a32, [0, 21.5, 0]);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 6, 18), kit.mat(0x3a3a3a)); wheel.position.set(0, 23.5, 0); mine.add(wheel);
  for (let k = 0; k < 4; k++) { const sp = kit.box(wheel, [5.2, 0.15, 0.15], 0x3a3a3a, [0, 0, 0], { center: true }); sp.rotation.z = k * Math.PI / 4; }
  kit.box(mine, [40, 0.3, 1.6], 0x5a4a3c, [14, 0, 6]);                               // rails
  const carts = []; for (let k = 0; k < 4; k++) { const c = new THREE.Group(); mine.add(c); kit.box(c, [2.2, 1.2, 1.4], 0x4a4f55, [0, 0.3, 0]); kit.box(c, [2, 0.5, 1.2], 0x8a8f96, [0, 1.3, 0]); carts.push(c); }
  const ingots = []; for (let k = 0; k < 24; k++) { const L = Math.floor(k / 8), q = k % 8; ingots.push(kit.box(mine, [1.4, 0.5, 0.7], 0xdfe6ee, [10 + (q % 4) * 1.6 + (L % 2) * 0.4, L * 0.5, 12 + Math.floor(q / 4) * 0.9], { metalness: 0.7, roughness: 0.25, unique: true, emissive: 0x556070, emissiveIntensity: 0.3 })); }
  const mineWorkers = []; for (let k = 0; k < 6; k++) mineWorkers.push(kit.person(mine, [6 + k * 3, 0, 9]));

  // ---------------- dam upstream ----------------
  const DAM_X = -262;
  const dam = kit.box(scene, [9, 34, 124], 0xcfc8bb, [DAM_X, -1, 0]); dam.scale.y = 0.001; dam.visible = false;
  const damTop = kit.box(scene, [10, 1, 124], 0xe8e2d6, [DAM_X, 33, 0]); damTop.visible = false;
  const reservoir = kit.water(scene, [640, 130], [DAM_X - 325, 1, 0]); reservoir.visible = false;

  // ---------------- water ----------------
  const riverMat = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true, transparent: true, opacity: 0.95 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 10), riverMat); river.rotation.x = -Math.PI / 2; scene.add(river);
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 44), kit.mat(0x7f9b98, { roughness: 0.35, unique: true })); flood.rotation.x = -Math.PI / 2; flood.visible = false; scene.add(flood);
  const ripples = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.05, 0.25), kit.mat(0xeaf6fb, { roughness: 0.4 }), 260);
  const ripData = []; { const r = rng(12); for (let k = 0; k < 260; k++) ripData.push({ x: X0 * 0.5 + r() * 900, z: (r() - 0.5) * 8.6, v: 6 + r() * 3 }); }
  scene.add(ripples); ripples.frustumCulled = false;
  const rainN = 700, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 1.4, 0.04), new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0.7 }), rainN);
  const rainData = []; { const r = rng(21); for (let k = 0; k < rainN; k++) rainData.push({ x: -25 + r() * 60, z: -14 + r() * 30, y0: r() * 26, v: 20 + r() * 8 }); }
  rain.visible = false; rain.frustumCulled = false; scene.add(rain);

  // ---------------- streets: cars + people ----------------
  const bankCars = [];
  for (let n = 0; n < 16; n++) { const dirn = n % 2 ? 1 : -1; bankCars.push({ g: kit.car(scene, [0, 5, 0], P.cars[n % P.cars.length]), z: dirn > 0 ? 7.5 : -7.5, v: dirn * (5 + (n % 4)), x0: n * 41 }); }
  const walkers = [];
  { const r = rng(5); for (let n = 0; n < 70; n++) { const s = r() < 0.5 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, 5, 0]), z: s * (10.5 + r() * 2.2), x0: -170 + r() * 340, v: (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.8) }); } }
  const plaza = [];
  { const r = rng(15); for (let n = 0; n < 46; n++) plaza.push({ p: kit.person(scene, [0, 5.2, 0]), cx: 52 + r() * 44, cz: (r() - 0.5) * 9, a: r() * 6.28, rr: 0.6 + r() * 2.2, w: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.35) }); }
  plaza.forEach(o => (o.p.visible = false));
  const stall = new THREE.Group(); scene.add(stall); stall.position.set(70, 5.2, 0);
  kit.box(stall, [3, 1, 1.6], 0x8a6a4a, [0, 0, 0]); kit.box(stall, [3.6, 0.15, 2.2], 0xe85a4f, [0, 2.4, 0]);
  for (const [x, z] of [[-1.6, -1], [1.6, -1], [-1.6, 1], [1.6, 1]]) kit.box(stall, [0.1, 2.4, 0.1], 0x5a4a3c, [x, 0, z]);
  stall.visible = false;
  const paving = []; for (let x = 50; x < 170; x += 3) paving.push({ x, y: 5.2, z: 0, w: 0.35, h: 0.03, d: 10, c: 0xa89478 });
  for (const z of [-3, 0, 3]) paving.push({ x: 110, y: 5.2, z, w: 120, h: 0.03, d: 0.3, c: 0xa89478 });
  for (let k = 0; k < 6; k++) paving.push({ x: 58 + k * 18, y: 5.2, z: 3.8, w: 1.2, h: 0.9, d: 1.2, c: 0x8a6a4a });
  const pavMesh = iboxes(scene, paving, { cast: false }); pavMesh.visible = false;

  // miners leaving the mine portal
  const miners = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.person(g, [0, 0, 0], 1);
    kit.box(g, [0.5, 0.18, 0.5], 0xf2b632, [0, 1.62, 0]);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1a8 })); lamp.position.set(0, 1.66, 0.26); g.add(lamp);
    const arm = new THREE.Group(); arm.position.set(0.25, 1.15, 0); g.add(arm);
    kit.box(arm, [0.06, 1.0, 0.06], 0x6b4a32, [0, -0.1, 0.2]); kit.box(arm, [0.7, 0.08, 0.08], 0x555b61, [0, 0.85, 0.2]);
    g.userData.arm = arm; g.visible = false; miners.push(g);
  }

  // ---------------- drainage tunnel + road tunnels (x-ray) ----------------
  const drain = glowTube(scene, [[-218, 1, -3], [-205, -1, -14], [-130, -6, -50], [0, -8, -62], [130, -6, -50], [215, -1, -14], [230, 1, -3]], 6, 0x5fe0ff);
  drain.userData.grow(0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.9, depthTest: false, fog: false })); head.renderOrder = 6; scene.add(head); head.visible = false;
  const NET = [
    [[-172, 1.5, 0], [0, 1.5, 0], [172, 1.5, 0]],
    [[100, 6, -14], [60, 8, -45], [-20, 12, -62], [-120, 9, -45], [-165, 6, -14]],
    [[-130, 6, 14], [-60, 9, 45], [40, 11, 56], [140, 6, 14]],
    [[150, 6, -14], [200, 14, -60], [255, 26, -100]],
    [[-100, 6, 14], [-150, 18, 70], [-225, 30, 110]],
    [[20, 6, 14], [70, 16, 75], [60, 30, 120]],
  ].map(p => glowTube(scene, p, 3.2, 0xffb347));
  NET.forEach(m => m.userData.grow(0));
  const netCars = [];
  for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, fog: false })); m.renderOrder = 7; m.visible = false; scene.add(m); netCars.push({ m, k: n % NET.length, ph: (n * 0.37) % 1, v: 0.12 + (n % 3) * 0.05 }); }

  // ---------------- underground street (in the old channel) ----------------
  const road = kit.box(scene, [CX1 - CX0 + 160, 0.1, 9.2], 0x4a4d52, [0, 0.02, 0]); road.geometry.translate(-(CX1 - CX0 + 160) / 2, 0, 0); road.position.x = CX1 + 160; road.visible = false;
  const dashes = []; for (let x = CX0; x < CX1 + 160; x += 6) dashes.push({ x, y: 0.13, z: 0, w: 2.6, h: 0.02, d: 0.2, c: 0xf6f0dc });
  const dashMesh = iboxes(scene, dashes, { cast: false, recv: false }); dashMesh.visible = false; dashMesh.frustumCulled = false;
  const lamps = []; for (let x = CX0 + 5; x < CX1; x += 10) for (const s of [1, -1]) lamps.push({ x, y: 3.1, z: s * 4.15, w: 0.9, h: 0.3, d: 0.3, c: 0xffd27a });
  const lampMesh = iboxes(scene, lamps, { cast: false, recv: false, material: new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb347, emissiveIntensity: 1.4 }) }); lampMesh.visible = false;
  const tunnelCars = [];
  for (let n = 0; n < 12; n++) { const dirn = n % 3 === 0 ? 1 : -1; tunnelCars.push({ g: kit.car(scene, [0, 0.05, 0], P.cars[(n + 2) % P.cars.length], dirn > 0 ? 0 : Math.PI), z: dirn > 0 ? -2.3 : 2.3, v: dirn * (8 + (n % 4)), x0: 200 - n * 23 }); }
  tunnelCars.forEach(c => (c.g.visible = false));

  // lane car + portal cars
  const laneCar = slopeCar(kit, scene, 0x4f8fd6); laneCar.visible = false;
  const laneZ = t => -14 - Math.max(0, t - T0(11) + 0.6) * 3.6;
  const portalCars = []; for (let n = 0; n < 7; n++) portalCars.push(kit.car(scene, [0, 5, 0], P.cars[(n + 4) % P.cars.length]));
  portalCars.forEach(c => (c.visible = false));
  const portalPos = (s) => s < 80 ? { x: PORTAL_X + 80 - s, z: -9, ry: Math.PI } : { x: PORTAL_X, z: -9 - (s - 80), ry: Math.PI / 2 };

  // ---------------- Gus + loaf ----------------
  const GS = 1.3;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const loaf = new THREE.Group(); gus.add(loaf); loaf.position.set(0.25, 0.15, 0);
  kit.box(loaf, [0.5, 0.36, 2.6 / GS], 0xa8642a, [0, 0, 0], { center: true });
  for (let k = -2; k <= 2; k++) kit.box(loaf, [0.52, 0.06, 0.12], 0xf3d9a8, [0, 0.17, k * 0.36], { center: true });
  loaf.visible = false;
  const crumbs = []; for (let k = 0; k < 14; k++) crumbs.push(kit.box(scene, [0.12, 0.1, 0.12], 0xe0b070, [0, 0, 0], { center: true }));
  crumbs.forEach(c => (c.visible = false));
  const GUSF = 1.5, gusF = kit.pigeon(scene, GUSF); gusF.visible = false;

  // ---------------- overlays (pinned to the frame) ----------------
  const mk = (text, h, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.userData.aspect = s.scale.x / s.scale.y; s.visible = false; return s; };
  const lbl1700 = mk('1700s', 1), lbl1905 = mk('1905', 1), lbl1908 = mk('1908', 1), lbl1964 = mk('1964', 1), lbl68 = mk('68 cm', 1), lbl9 = mk('9+ KM', 1);
  const lblSilver = mk('SILVER', 1, { color: '#e8eef5' });
  const title = mk('GUANAJUATO', 1), sub = mk('Mexico · streets under the city', 1);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.userData.aspect = next.scale.x / next.scale.y; next.visible = false;
  const overlays = [
    { sprite: lbl1700, fx: 0.5, fy: 0.2, fh: 0.075 }, { sprite: lblSilver, fx: 0.5, fy: 0.3, fh: 0.04 },
    { sprite: lbl1905, fx: 0.5, fy: 0.21, fh: 0.08 }, { sprite: lbl1908, fx: 0.5, fy: 0.21, fh: 0.08 },
    { sprite: lbl1964, fx: 0.5, fy: 0.21, fh: 0.08 }, { sprite: lbl68, fx: 0.5, fy: 0.2, fh: 0.07 }, { sprite: lbl9, fx: 0.5, fy: 0.2, fh: 0.08 },
    { sprite: title, fx: 0.5, fy: 0.17, fh: 0.075 }, { sprite: sub, fx: 0.5, fy: 0.27, fh: 0.034 },
    { sprite: next, fx: 0.72, fy: 0.6, fh: 0.065 },
  ];
  const showPop = (s, t, a, b) => { s.visible = t >= a && t < b; s.userData.popK = s.visible ? prog(t, a, 0.45, ease.back) : 0; };

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(1, 1, 1);
  const wrap = (x, a, b) => a + (((x - a) % (b - a)) + (b - a)) % (b - a);
  let lastColorK = -1;
  // Gus gag geometry
  const GZ0 = AZ + 0.5 + 0.25 * GS + 0.05;          // Gus z when the loaf jams on the facades
  const GY = AG + 3.0, tJam = T0(14) + 1.5;

  // ---------------- timeline ----------------
  on(t => {
    const si = sIdx(t);
    const focus = [[-40, -40], [MX, MZ], [0, 0], [0, 0], [0, 0], [0, 0], [-150, -20], [-60, -40], [DAM_X, 0], [150, 0], [100, 0], [LANE_X, -40], [ALLEY_X, -25], [0, -20], [ALLEY_X, -25], [0, -40], [80, 0], [0, -30], [GUS_X, -15]][si];
    focusSun(focus[0], focus[1]);
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // water levels
    let wl = 1.2;
    if (si === 3) wl = lerp(1.2, 7.0, prog(t, T0(3) + 0.3, D(3) * 0.8));
    if (si === 5) wl = lerp(1.2, 4.7, prog(t, T0(5) + 0.3, D(5) * 0.75));
    if (si === 6) wl = 4.7;
    if (si === 7) wl = lerp(4.7, 1.6, prog(t, T0(7) + 1.2, D(7) - 1.2));
    if (si === 8) wl = lerp(1.6, 0.05, prog(t, T0(8) + 1.0, D(8) - 1.2));
    const dry = si >= 9 || (si === 8 && wl < 0.1);
    flood.visible = si === 3 && wl > 5; flood.position.y = wl;
    river.visible = !dry; river.position.y = Math.min(wl, 4.95);
    riverMat.opacity = si === 5 ? 0.85 : 0.95;
    ripples.visible = !dry && si !== 3;
    if (ripples.visible) { ripData.forEach((r, k) => { V3.set(wrap(r.x + r.v * t, -600, 400), river.position.y + 0.04, r.z); M4.compose(V3, Q4.identity(), S3); ripples.setMatrixAt(k, M4); }); ripples.instanceMatrix.needsUpdate = true; }
    rain.visible = si === 3 || (si === 2 && t > T1(2) - 0.2);
    if (rain.visible) { rainData.forEach((r, k) => { V3.set(r.x, 5 + wrap(r.y0 - r.v * t, 0, 26), r.z); M4.compose(V3, Q4.identity(), S3); rain.setMatrixAt(k, M4); }); rain.instanceMatrix.needsUpdate = true; }

    // stone walls, arches, deck, deck houses (S4)
    const sw = prog(t, T0(4) + 0.1, 1.2, ease.out);
    stone.visible = t >= T0(4); stone.scale.y = Math.max(0.001, sw);
    wallMat.color.setHex(t >= T0(4) ? 0xb7a690 : 0x9c8a70);
    const dk = prog(t, T0(4) + 0.9, 1.6, ease.inOut);
    deck.visible = t >= T0(4) + 0.9; deck.scale.x = Math.max(0.001, dk);
    ribs.visible = deck.visible;
    deckHouses.visible = t >= T0(4) + 1.6;
    if (deckHouses.visible) { const k = prog(t, T0(4) + 1.6, 1.2, ease.back); deckHouses.scale.y = Math.max(0.01, k); deckHouses.position.y = 5.2 * (1 - Math.max(0.01, k)); }
    // x-ray of the channel (S5)
    const xr = si === 5 ? prog(t, T0(5), 0.4) : 0;
    [wallMat, stoneMat, deckMat, deckHouseMat, ribs.material].forEach(m => { m.opacity = 1; m.depthWrite = true; });
    if (xr > 0) {
      deckMat.opacity = 1 - 0.75 * xr; deckHouseMat.opacity = 1 - 0.8 * xr; ribs.material.opacity = 1 - 0.6 * xr;
      stoneMat.opacity = 1 - 0.85 * xr; wallMat.opacity = 1 - 0.85 * xr;
      [deckMat, deckHouseMat, stoneMat, wallMat].forEach(m => (m.depthWrite = xr < 0.5));
    }

    // house colours: muted until S15, then a sweep up the slopes row by row
    const ck = t < T0(15) ? 0 : clamp((t - T0(15) - 0.2) / 2.6);
    if (Math.abs(ck - lastColorK) > 1e-3 || lastColorK < 0) {
      setHouseColors(h => prog(t, T0(15) + 0.2 + h.r * 0.17 + (h.s > 0 ? 0.1 : 0), 0.4));
      deckSetColors(prog(t, T0(15) + 0.1, 0.5)); lastColorK = ck;
    }

    // mine (S1): wheel spins, carts roll, ingots stack
    wheel.rotation.z = -t * 3;
    carts.forEach((c, k) => { c.position.set(-4 + wrap(t * 6 + k * 10, 0, 36), 0.2, 6); });
    ingots.forEach((g, k) => { const ta = T0(1) + 0.4 + k * 0.1; g.visible = t > ta || si > 1; g.position.y = Math.floor(k / 8) * 0.5 + 0.25 + 5 * (1 - prog(t, ta, 0.3, ease.in)) * (si === 1 ? 1 : 0); });
    mineWorkers.forEach((p, k) => { p.position.x = 6 + k * 3 + Math.sin(t * 2 + k) * 1.2; p.position.y = Math.abs(Math.sin(t * 8 + k)) * 0.1; });

    // bank cars + walkers
    bankCars.forEach(c => {
      const x = wrap(c.x0 + c.v * t, -320, 320);
      let y = 5;
      if (flood.visible && wl > 5.6) y = wl - 0.55 + Math.sin(t * 3 + c.x0) * 0.15;
      c.g.position.set(x, y, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI;
      c.g.rotation.z = flood.visible && wl > 5.6 ? Math.sin(t * 2.3 + c.x0) * 0.12 : 0;
      c.g.visible = !(Math.abs(x - PORTAL_X) < 10 && si === 16);
    });
    walkers.forEach((w, n) => { const x = wrap(w.x0 + w.v * t, -175, 175); w.p.position.set(x, 5 + Math.abs(Math.sin(t * 7 + n)) * 0.08, w.z); w.p.visible = !(si === 3 && wl > 5.3); });

    // miners (S6-S7)
    miners.forEach((g, n) => {
      const ta = T0(6) - 0.3 + n * 0.32, k = Math.max(0, t - ta);
      g.visible = t >= ta && si >= 6 && si <= 7;
      g.position.set(MINE_X - 3 + (n % 3) * 3, 5 + Math.abs(Math.sin(t * 8 + n)) * 0.08, -14 + Math.min(k * 2.2, 8 + (n % 3)));
      g.userData.arm.rotation.x = Math.sin(t * 6 + n) * 0.6;
    });

    // drainage tunnel (S7) grows; river diverts
    const dg = si >= 7 ? prog(t, T0(7) + 0.4, D(7) - 0.6, ease.inOut) : 0;
    drain.userData.grow(si >= 7 && si <= 8 ? dg : si === 13 || si === 17 ? 1 : 0);
    drain.material.opacity = si >= 17 ? 0.35 * prog(t, T0(17) + 1.0, 1.0) : 0.9;
    head.visible = si === 7 && dg > 0.01 && dg < 0.99;
    if (head.visible) { head.position.copy(drain.userData.curve.getPointAt(dg)); head.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(t * 14))); }

    // dam (S8)
    const dmk = prog(t, T0(8) + 0.1, 1.6, ease.out);
    dam.visible = t >= T0(8); dam.scale.y = Math.max(0.001, dmk); damTop.visible = dmk > 0.98;
    reservoir.visible = t >= T0(8) + 0.8; reservoir.position.y = lerp(1, 26, prog(t, T0(8) + 0.8, D(8) * 0.8));

    // underground street (S9+)
    const rk = prog(t, T0(9) + 0.3, 2.2, ease.out);
    road.visible = dashMesh.visible = t >= T0(9); road.scale.x = Math.max(0.001, rk);
    dashMesh.scale.x = 1; dashMesh.visible = t >= T0(9) + 0.3;
    if (dashMesh.visible) { const cut = CX1 + 160 - rk * (CX1 - CX0 + 160); dashMesh.count = dashes.filter(d => d.x > cut).length; }
    lampMesh.visible = t >= T0(9); lampMesh.material.emissiveIntensity = t >= T0(9) ? 0.4 + 1.0 * prog(t, T0(9) + 1.0, 1.0) : 0;
    tunnelCars.forEach(c => { c.g.visible = t >= T0(9) + 2.4 && si <= 10; c.g.position.set(wrap(c.x0 + c.v * (t - T0(9)), -170, 240), 0.05, c.z); });

    // lane car (S11)
    laneCar.visible = si === 11;
    if (laneCar.visible) { const z = laneZ(t); laneCar.position.set(LANE_X + Math.sin(t * 9) * 0.04, Hs(z) + 0.02, z); laneCar.rotation.y = Math.PI / 2; laneCar.userData.inner.rotation.z = z < -13 ? Math.atan(0.65) : 0; }

    // tunnel network (S13) + reveal glow
    NET.forEach((m, k) => { const g = si === 13 ? prog(t, T0(13) + 0.2 + k * 0.25, 1.4, ease.out) : si === 17 ? prog(t, T0(17) + 1.0, 1.2) : 0; m.userData.grow(g); m.material.opacity = si >= 17 ? 0.4 : 0.9; });
    netCars.forEach(c => { c.m.visible = si === 13 && t > T0(13) + 1.6; if (c.m.visible) c.m.position.copy(NET[c.k].userData.curve.getPointAt(wrap(c.ph + c.v * t, 0, 1))); });

    // Gus gag (S14)
    const g14 = si === 14;
    gus.visible = g14; loaf.visible = g14;
    if (g14) {
      const k = prog(t, T0(14), tJam - T0(14), ease.linear);
      if (t < tJam) { gus.position.set(ALLEY_X + lerp(0.8, 0, k), GY + Math.sin(k * Math.PI) * 0.4, lerp(AZ + 18, GZ0, k)); gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, true); loaf.scale.set(1, 1, 1); }
      else {
        const f = t - tJam, shake = Math.exp(-f * 3) * Math.sin(f * 40) * 0.08;
        gus.position.set(ALLEY_X, GY - Math.min(f, 1.2) * 0.25, GZ0 + 0.05 * Math.exp(-f * 5) + shake);
        gus.rotation.set(Math.sin(f * 30) * 0.12 * Math.exp(-f * 2), Math.PI / 2 + (f > 1.2 ? Math.sin((f - 1.2) * 3) * 0.35 : 0), 0);
        gus.userData.flap(t * 1.6, true);
        loaf.scale.set(1, 1 - 0.25 * Math.exp(-f * 4), 1);
      }
    }
    crumbs.forEach((c, n) => { const f = t - tJam; c.visible = g14 && f > 0 && f < 2.2; if (!c.visible) return; const a = n * 2.4, sp = 1.2 + (n % 4) * 0.4;
      c.position.set(ALLEY_X + Math.cos(a) * sp * f * 0.8 + (n % 2 ? 1.1 : -1.1), GY + 0.2 + 2.2 * f - 4.9 * f * f, AZ + 0.6 + Math.sin(a) * 0.5 * f); c.rotation.set(f * 9 + n, f * 7, 0); });

    // portal cars + plaza (S16)
    portalCars.forEach((c, n) => { const s = (t - T0(16) + 0.4) * 12 - n * 12; const p = portalPos(Math.max(0, s)); c.visible = si === 16 && s > 0 && p.z > -13.6; c.position.set(p.x, 5, p.z); c.rotation.y = p.ry; });
    const plazaOn = si >= 16;
    plaza.forEach((o, n) => { o.p.visible = plazaOn; if (!plazaOn) return; const a = o.a + o.w * t; o.p.position.set(o.cx + Math.cos(a) * o.rr, 5.2 + Math.abs(Math.sin(t * 6 + n)) * 0.08, o.cz + Math.sin(a) * o.rr * 0.5); });
    stall.visible = plazaOn; pavMesh.visible = deck.visible && dk > 0.99;

    // final Gus + bunting
    bunting.visible = si >= 17; if (bunting.visible) flags.forEach(f => { f.m.rotation.x = Math.sin(t * 3.2 + f.i * 0.7 + f.j) * 0.5; f.m.rotation.y = Math.sin(t * 2.1 + f.i) * 0.3; });
    gusF.visible = si === 18 || (si === 17 && t > T1(17) - 0.05);
    if (gusF.visible) { gusF.position.copy(gusSpot); const fa = finA(clamp((t - T0(18)) / (DUR - T0(18)))) + 0.9; gusF.rotation.y = Math.atan2(-Math.cos(fa), Math.sin(fa)) + Math.sin(t * 2.2) * 0.12; gusF.userData.flap(t, false); gusF.position.y += Math.abs(Math.sin(t * 4)) * 0.03; }

    // overlays
    showPop(lbl1700, t, tw1700 ?? T0(1) + 2.5, T1(1)); showPop(lblSilver, t, T0(1) + 0.8, T1(1));
    showPop(lbl1905, t, tw1905 ?? T0(3) + 1.5, T1(3)); showPop(lbl1908, t, tw1908 ?? T0(7) + 2.5, T1(7));
    showPop(lbl1964, t, tw1964 ?? T0(10) + 0.3, T1(10)); showPop(lbl68, t, tw68 ?? T0(12) + 1.2, T1(12));
    showPop(lbl9, t, tw9 ?? T0(13) + 2.5, T1(13));
    showPop(title, t, T0(17) + 0.6, T1(17) + 0.1); showPop(sub, t, T0(17) + 1.1, T1(17) + 0.1);
    showPop(next, t, T0(18) + 0.6, 1e9);
  });

  // word times for numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const tw1700 = at(/^1700/), tw1905 = at(/^1905/), tw1908 = at(/^1908/), tw1964 = at(/^1964/), tw68 = at(/^68/), tw9 = at(/^nine/i, T0(13));

  // final Gus facing: three-quarter toward the camera
  const finA = u => lerp(0.95, -0.25, ease.cruise(u));

  // ---------------- camera ----------------
  const dir = withScreenOverlays(withFollow(new Director(camera)), overlays);
  const L = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const C = (u) => ease.cruise(u);
  const shot = (t0, p0, l0, p1, l1, e = C, fov) => dir.follow(t0, (t, u) => ({ pos: L(p0, p1, e(u)), look: L(l0, l1, e(u)) }), fov);

  // S0 hook: plunge down the stacked slope to the river
  shot(0, [-130, 84, -104], [-60, 30, -30], [55, 7.5, -1.5], [110, 3, 0], u => 1 - Math.pow(1 - u, 1.6));
  // S1 mine on the ridge (orbit)
  dir.follow(T0(1), (t, u) => { const a = lerp(0.6, -0.5, C(u)), r = lerp(34, 22, C(u)), h = lerp(9, 20, C(u)); return { pos: [MX + Math.sin(a) * r, MG + h, MZ + Math.cos(a) * r], look: [MX + 2, MG + 11, MZ + 2] }; });
  // S2 naive town
  shot(T0(2), [150, 30, 11], [60, 6, -12], [55, 20, 11], [-30, 8, -14]);
  // S3 flood, low on the bank in the rain
  shot(T0(3), [24, 10.5, 11.6], [-2, 6.5, -8], [-4, 13, 12.2], [-26, 6, -8]);
  // S4 walls + deck
  shot(T0(4), [60, 26, 9], [-10, 2, 0], [22, 18, 8], [-50, 3, 0]);
  // S5 x-ray of the channel filling
  shot(T0(5), [30, 10, 7], [5, 1.5, -1], [2, 9, 6.5], [-20, 1.5, -1]);
  // S6-S7 miners at the mine portal, then pull out high to watch the drainage tunnel bore through the hill
  dir.follow(T0(6), (t) => {
    const pA = [MINE_X + 10, 7.2, 4], lA = [MINE_X - 1, 6, -12];
    const pB = [MINE_X + 3, 9, 12], lB = [MINE_X - 2, 6, -10];
    const pC = [300, 240, -10], lC = [-40, 0, -35];
    if (t < T0(7)) { const k = C((t - T0(6)) / D(6)); return { pos: L(pA, pB, k), look: L(lA, lB, k) }; }
    const k = ease.inOut(clamp((t - T0(7)) / (T0(8) - T0(7)))) * 0.85 + 0.15 * clamp((t - T0(7)) / (T0(8) - T0(7)));
    return { pos: L(pB, pC, k), look: L(lB, lC, k) };
  });
  // S8 dam rising upstream
  shot(T0(8), [-150, 13, 9.5], [DAM_X, 14, 0], [-218, 34, 10], [DAM_X - 20, 18, 0]);
  // S9-S10 dive into the dry channel and ride the new underground street
  dir.follow(T0(9), (t) => {
    if (t < T0(10)) { const k = C((t - T0(9)) / D(9)), k2 = ease.inOut((t - T0(9)) / D(9));
      return { pos: [lerp(260, 176, k), lerp(26, 2.4, k2), lerp(8, 0, k2)], look: [lerp(200, 120, k), lerp(0, 2.0, k2), 0] }; }
    const x = 176 - (t - T0(10)) * 21; return { pos: [x, 2.4, 0.2], look: [x - 30, 1.9, 0] };
  });
  // S11 steep lane: follow the car up from behind
  dir.follow(T0(11), (t, u) => { const z = laneZ(t); return { pos: [LANE_X + lerp(0.6, -0.4, u), Hs(z + 8.5) + 2.3, z + 8.5], look: [LANE_X, Hs(z - 6) + 1.4, z - 6] }; });
  // S12 narrow alley: vertical rise in front of it
  shot(T0(12), [ALLEY_X + 4.5, AG + 1.0, AZ + 9], [ALLEY_X, AG + 2.5, AZ - 2], [ALLEY_X - 3.5, AG + 12, AZ + 6.2], [ALLEY_X, AG + 9.5, AZ - 2]);
  // S13 tunnel network x-ray (high orbit)
  dir.follow(T0(13), (t, u) => { const a = lerp(0.35, -0.2, C(u)), r = lerp(120, 95, C(u)); return { pos: [Math.sin(a) * r, lerp(250, 215, C(u)), Math.cos(a) * r - 10], look: [0, 0, -25] }; });
  // S14 Gus and the loaf
  dir.follow(T0(14), (t, u) => { const k = C(u), a = lerp(0.95, -0.75, k), r = lerp(9, 5.2, k), h = lerp(2.2, 0.5, k);
    const gz = Math.max(GZ0, lerp(AZ + 18, GZ0, clamp((t - T0(14)) / (tJam - T0(14))))), G = [ALLEY_X, GY + 0.6, gz];
    return { pos: [G[0] + Math.sin(a) * r, G[1] + h, G[2] + Math.cos(a) * r], look: [G[0], G[1], G[2] - 0.6] }; });
  // S15 colours: rise up the slope
  shot(T0(15), [8, 13, 19], [0, 16, -30], [-12, 62, 10], [-14, 64, -70]);
  // S16 cars into the hill, then the plaza
  shot(T0(16), [130, 15, 10], [PORTAL_X, 5, -10], [88, 13, 10], [64, 5.5, -1]);
  // S17 reveal: golden crane up the ravine
  shot(T0(17), [150, 12, 10], [20, 22, -30], [250, 120, 95], [-30, 26, -40], ease.inOut);
  // S18 final: toward Gus
  dir.follow(T0(18), (t, u) => {
    const k = ease.cruise(u), d = lerp(16, 12, k), a = finA(u);
    const bc = gusSpot.y + 0.65 * GUSF, tanV = Math.tan(THREE.MathUtils.degToRad(25)) / camera.aspect;
    return { pos: [gusSpot.x + Math.sin(a) * d, bc + 1.0, gusSpot.z + Math.cos(a) * d], look: [gusSpot.x, bc + 0.3 * d * tanV + 0.15, gusSpot.z] };
  });

  dir.punch([T0(3), T0(5), T0(6), tJam, tw1700, tw1905, tw1908, tw1964, tw68, tw9, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tw1700, tw1905, tw1908, tw1964, tw68, tw9, T0(17) + 0.6, T0(18) + 0.6, T0(1) + 0.8].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.2, type: 'thud' }, { t: T0(8) + 1.6, type: 'thud' }, { t: tJam, type: 'thud' }, { t: T0(7) + 0.5, type: 'thud' }, { t: T0(15) + 0.2, type: 'ding' }, { t: T0(13) + 0.3, type: 'ding' });
  sfx.sort((a, b) => a.t - b.t);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // self-check: camera never under the ground
  const bad = [];
  for (let t = 0; t < DUR; t += 0.1) { updaters.forEach(f => f(t)); dir.apply(t); const p = camera.position, a = Math.abs(p.z);
    const g = a < 5 ? 0 : Hs(p.z); if (p.y < g + 0.4) bad.push(t.toFixed(1)); }
  if (bad.length) console.error('CAMERA UNDERGROUND', bad.join(' '));
  console.error(`guanajuato: ${houses.length} houses, ${winList.length} windows, ${deckList.length} deck houses, ${trees.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

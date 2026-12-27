// Ollantaytambo — scene + shot list. One block of actions per script sentence (T0(i) = start of sentence i).
// 0 hook street · 1 scattered houses · 2 grid · 3 cancha · 4 bucket uphill · 5 channels + 3,000 · 6 food rots
// 7 storehouses on the cliff · 8 cold wind under the floor · 9 Gus gag · 10 monolith · 11 quarry 5 km · 12 drag up ramp
// 13 river theory · 14 80 abandoned blocks · 15 terraces · 16 reveal · 17 Gus outro
import { H, sm, TOP, SLOPE, WX0, EX0, RIVER_Z, FLOOD_Y, stdMat, inst, reinst, gableGeo, llama, terrainMesh, hud, makeDirector, stoneTex, groundTex, waterTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const atW = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) + 0.05 && re.test(x.w)); return w ? w.s : fb; };

  // ---------------- materials ----------------
  const M = {
    stone: stdMat(0xcdbfa6, { map: stoneTex() }),
    stoneDark: stdMat(0xa89a84, { map: stoneTex() }),
    thatch: stdMat(0xd9b46a, { map: groundTex(), flat: true }),
    pave: stdMat(0xc9bba3, { map: stoneTex() }),
    dark: stdMat(0x3a3029),
    door: stdMat(0x3a3029, { emissive: 0xffb24a, ei: 0 }),
    pink: stdMat(0xd9a08f, { map: stoneTex(), flat: true }),
    grass: stdMat(0x8fbf62, { map: groundTex() }),
    wood: stdMat(0x8a6a4a),
    rope: stdMat(0xe9d9b0),
    dash: stdMat(0xff6b3d, { emissive: 0xff6b3d, ei: 0.6 }),
    wind: stdMat(0xffffff, { emissive: 0xdff4ff, ei: 0.9, transparent: true, opacity: 0.85 }),
  };

  // ---------------- terrain ----------------
  const TOWN = [-86, -32, 86, 32];
  const inTown = (x, z, m = 0) => x > TOWN[0] - m && x < TOWN[2] + m && z > TOWN[1] - m && z < TOWN[3] + m;
  terrainMesh(scene, -620, 620, -560, 640, 5, (x, z, y, c) => {
    if (inTown(x, z, 3)) return c.set(0xc4b49a);
    if (y > 235) return c.set(0xf4f4f2);                                   // snow caps
    if (y > 75) return c.set(y > 150 ? 0x9a948c : 0x8f8a74);               // rock
    if (x > EX0 + 4 && y > 4) return c.set(0x9c8f7a).lerp(new THREE.Color(0x8c9a5c), 0.25 * Math.sin(x * 0.2 + z * 0.3) + 0.25);   // Pinkuylluna rock face
    if (y > 8) return c.set(0x8c9a5c).lerp(new THREE.Color(0x8f8a74), sm((y - 8) / 60));
    const f = (Math.floor((x + 600) / 22) + Math.floor((z + 600) / 17)) % 4;     // field patchwork on the valley floor
    return c.set([0x9cc86e, 0x86b85e, 0xb7c77a, 0xa7b968][f]);
  });

  // river ribbon (rebuilt each frame for the "move the river" theory beat)
  const RX0 = -620, RX1 = 620, RSEG = 248, RHALF = 12;
  const rGeo = new THREE.PlaneGeometry(RX1 - RX0, RHALF * 2, RSEG, 1); rGeo.rotateX(-Math.PI / 2);
  const wTex = waterTex(); wTex.repeat.set(60, 1.2);
  const river = new THREE.Mesh(rGeo, stdMat(0xffffff, { map: wTex, roughness: 0.35 })); river.receiveShadow = true; scene.add(river);
  const rBase = Float32Array.from(rGeo.attributes.position.array);
  const CROSS_X = -120;
  const bend = (x, k) => 34 * k * Math.exp(-Math.pow((x - CROSS_X) / 30, 2));
  function setRiver(k) {
    const p = rGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = rBase[i * 3], z = rBase[i * 3 + 2]; p.setXYZ(i, x, FLOOD_Y + 0.35, RIVER_Z + z + bend(x, k)); }
    p.needsUpdate = true; rGeo.computeVertexNormals();
  }
  setRiver(0);

  // ---------------- the town grid ----------------
  const COLS = 6, ROWS = 3, BW = 24, BD = 16, ST = 4;
  const colX = c => -70 + c * (BW + ST), rowZ = r => -20 + r * (BD + ST);
  const longZ = [-30, -10, 10, 30], crossX = [-84, -56, -28, 0, 28, 56, 84];
  const rooms = [], walls = [], doors = [];
  const rr = rng(31);
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) for (const h of [-1, 1]) {
    const cx = colX(c) + h * 6, cz = rowZ(r), blk = c * ROWS + r;
    const add = (dx, dz, s, rot) => rooms.push({ p: [cx + dx, 1.3, cz + dz], s, r: rot, fin: [cx + dx, cz + dz], rot, blk,
      scat: [-80 + rr() * 160, -36 + rr() * 72], srot: rr() * Math.PI, ord: rr() });
    add(0, -5.6, [10.4, 2.6, 3.4], 0); add(0, 5.6, [10.4, 2.6, 3.4], 0);
    add(h * 4.1, 0, [6.0, 2.6, 3.0], Math.PI / 2); add(-h * 4.1, 0, [6.0, 2.6, 3.0], Math.PI / 2);
    for (const [dx, dz, w, d] of [[0, -7.75, 12, 0.5], [0, 7.75, 12, 0.5], [-5.75, 0, 0.5, 16], [5.75, 0, 0.5, 16]]) walls.push({ p: [cx + dx, 1.6, cz + dz], s: [w, 3.2, d], blk });
    const dz = h < 0 ? -8.05 : 8.05; doors.push({ p: [cx, 1.1, cz + dz], s: [1.5, 2.2, 0.3], blk, fz: dz });
  }
  rooms.sort((a, b) => a.ord - b.ord);
  const roomM = inst(scene, M.stone, rooms);
  const GABLE = gableGeo();
  const roofList = rooms.map(o => ({ p: [o.p[0], 2.6, o.p[2]], s: o.rot ? [o.s[0] + 0.8, 1.9, o.s[2] + 0.8] : [o.s[0] + 0.8, 1.9, o.s[2] + 0.8], r: o.rot }));
  const roofM = inst(scene, M.thatch, roofList, GABLE);
  const wallM = inst(scene, M.stoneDark, walls);
  const doorM = inst(scene, M.door, doors, null, false);
  // streets: paving + stone water channels (with curbs) along the four long streets
  const chanTex = waterTex(); chanTex.repeat.set(30, 1);
  const chanMat = stdMat(0xffffff, { map: chanTex, roughness: 0.3, emissive: 0x2a6f95, ei: 0.25 });
  const channels = [];
  for (const z of longZ) {
    const g = new THREE.Group(); g.position.set(0, 0, z); scene.add(g);
    const water = new THREE.Mesh(new THREE.BoxGeometry(172, 0.12, 0.7), chanMat); water.position.y = 0.06; water.receiveShadow = true; g.add(water);
    for (const s of [-1, 1]) kit.box(g, [172, 0.3, 0.3], 0, [0, 0, s * 0.5], { material: M.stoneDark });
    channels.push({ g, water });
  }
  // the town's open plaza edge + modern edge houses toward the river (tin roofs)
  const modern = [];
  const rM = rng(9);
  for (let n = 0; n < 26; n++) { const x = -80 + n * 6.4 + rM() * 2, z = 42 + rM() * 10; modern.push({ p: [x, 1.6, z], s: [4.5, 3.2 + rM() * 2, 5], c: [0xe6dccb, 0xd8c3a5, 0xf0e6d6][n % 3] }); }
  const modernM = inst(scene, stdMat(0xffffff, { map: stoneTex() }), modern);
  const tinM = inst(scene, stdMat(0xffffff, { roughness: 0.5 }), modern.map((o, n) => ({ p: [o.p[0], o.s[1] + 0.12, o.p[2]], s: [5.1, 0.24, 5.6], c: [0xb5543c, 0x7f9db3, 0xc98b4a][n % 3] })));

  // trees on the valley floor (not in the town)
  const rT = rng(5);
  for (let n = 0; n < 90; n++) {
    const x = -300 + rT() * 600, z = -70 + rT() * 230;
    if (inTown(x, z, 14) || Math.abs(z - RIVER_Z) < 20 || (x < -88 && z < 60) || x > 96 || (z > 38 && z < 56 && Math.abs(x) < 86)) continue;
    kit.tree(scene, [x, H(x, z), z], 1.4 + rT() * 1.4);
  }

  // people on the streets, llamas, mototaxis
  const walkers = [];
  const rP = rng(12);
  for (let n = 0; n < 80; n++) {
    const longS = n % 3 !== 0;
    const p = kit.person(scene, [0, 0, 0], 0.95);
    walkers.push({ p, longS, lane: longS ? longZ[n % 4] + (rP() < 0.5 ? -1.5 : 1.5) : crossX[n % 7] + (rP() < 0.5 ? -1.2 : 1.2), o: rP() * 200, v: (rP() < 0.5 ? -1 : 1) * (1.1 + rP() * 0.6) });
  }
  const llamas = [0, 1, 2, 3].map(n => { const l = llama(scene, n % 2 ? 0xf2ebdd : 0x8a6a4a); return { l, lane: longZ[(n + 1) % 4] - 1.4, o: n * 41, v: n % 2 ? 1.0 : -1.0 }; });
  const taxis = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.4, 1.1, 1.3], [0xe8402f, 0x4f8fd6, 0xf2c14e][n % 3], [0, 0.35, 0]);
    kit.box(g, [1.6, 0.9, 1.25], 0x2d3a46, [-0.2, 1.45, 0]);
    for (const [dx, dz] of [[0.9, 0], [-0.8, 0.55], [-0.8, -0.55]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.3, dz); g.add(w); }
    taxis.push({ g, lane: n < 3 ? 30 + 0.9 : 10 - 0.9, o: n * 57, v: n % 2 ? 4.5 : -4.5 });
  }
  // train along the north bank
  const train = new THREE.Group(); scene.add(train);
  for (let k = 0; k < 5; k++) { kit.box(train, [11, 3, 2.8], k === 0 ? 0x2f5d8a : 0x3f78ad, [k * -12, 0.6, 0]); kit.box(train, [11.2, 0.8, 2.9], 0xf2c14e, [k * -12, 2.4, 0]); }
  const TRAIN_Z = 110;
  kit.box(scene, [1240, 0.3, 3.2], 0x6b625a, [0, FLOOD_Y - 0.1, TRAIN_Z]);

  // ---------------- S4: water carrier ----------------
  const carrier = kit.person(scene, [0, 0, 0], 1);
  const bucket = new THREE.Group(); carrier.add(bucket); bucket.position.set(0.35, 0.65, 0.1);
  kit.box(bucket, [0.45, 0.5, 0.45], 0x8a6a4a, [0, -0.25, 0]); kit.box(bucket, [0.38, 0.05, 0.38], 0x5ea9cf, [0, 0.0, 0]);
  const lost = kit.person(scene, [0, 0, 0], 1);

  // ---------------- S6: rotting food ----------------
  const FOOD = V3(44, 0, 74); FOOD.y = H(FOOD.x, FOOD.z);
  const food = new THREE.Group(); food.position.copy(FOOD); scene.add(food);
  const sackMat = stdMat(0xd9c08a, { map: groundTex(), unique: true }), cobMat = stdMat(0xf2c43a, { flat: true });
  const rF = rng(4);
  for (let n = 0; n < 16; n++) { const s = kit.box(food, [1.4, 1.0, 1.0], 0, [(n % 4) * 1.5 - 2.2, Math.floor(n / 8) * 0.95, (Math.floor(n / 4) % 2) * 1.2 - 0.6], { material: sackMat }); s.rotation.y = rF() * 0.4; }
  const cobs = [];
  for (let n = 0; n < 26; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.7, 6), cobMat); c.rotation.z = Math.PI / 2; c.rotation.y = rF() * 3; c.position.set(-3 + rF() * 6, 0.12 + rF() * 0.1, 1.5 + rF() * 1.5); c.castShadow = true; food.add(c); cobs.push(c); }
  const flies = []; for (let n = 0; n < 14; n++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0x111111)); food.add(f); flies.push(f); }

  // ---------------- S7-S9: storehouses (qollqas) on Pinkuylluna ----------------
  const qollqas = [];
  const QZ = [-16, 0, 16], QXF = [108, 113, 118];
  QZ.forEach((z, n) => {
    const base = H(QXF[n] - 2, z) + 0.2, xf = QXF[n] - 8;           // building stands out in front of the cliff on its ledge
    const g = new THREE.Group(); g.position.set(xf, base, z); scene.add(g);
    kit.box(g, [16, 30, 19], 0, [4, -30, 0], { material: M.stoneDark });           // terrace ledge built into the cliff
    kit.box(g, [6, 0.9, 14], 0, [3, 0, 0], { material: M.stoneDark });            // raised floor (vents underneath)
    kit.box(g, [6, 5.0, 14], 0, [3, 0.9, 0], { material: M.stone });
    const roof = new THREE.Mesh(GABLE, M.thatch); roof.rotation.y = Math.PI / 2; roof.scale.set(15.2, 2.6, 7.2); roof.position.set(3, 5.9, 0); roof.castShadow = true; g.add(roof);
    kit.box(g, [0.3, 2.3, 1.6], 0, [-0.05, 0.9, 0], { material: M.dark });         // door (west face)
    for (const dz of [-4.5, 4.5]) kit.box(g, [0.3, 0.9, 0.9], 0, [-0.05, 3.4, dz], { material: M.dark });   // windows
    for (const dz of [-5.5, -2.5, 2.5, 5.5]) kit.box(g, [0.3, 0.45, 1.0], 0, [-0.05, 0.25, dz], { material: M.dark });  // floor vents
    g.userData = { base, xf, z };
    qollqas.push(g);
  });
  const Q = qollqas[1].userData;            // the gag storehouse
  const winds = [];
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.07, 0.07), M.wind); m.renderOrder = 2; scene.add(m); winds.push({ m, ph: n * 0.137 % 1, dz: ((n * 7) % 13) / 13 }); }

  // Gus + his new hairstyle (crest of ruffled feathers)
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const crest = new THREE.Group(); crest.position.set(0.62, 1.42, 0); gus.add(crest);
  const crestM = kit.mat(0x6f7785);
  for (let n = 0; n < 6; n++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.55, 5), crestM); f.position.set(-0.12 + n * 0.05, 0.22, (n - 2.5) * 0.06); f.rotation.set((n - 2.5) * 0.18, 0, 0.25 - n * 0.12); crest.add(f); }

  // ---------------- S10-S14: temple top, quarry, route, ramp ----------------
  const MON = [];
  const monG = new THREE.Group(); monG.position.set(-182, TOP, 0); scene.add(monG);
  kit.box(monG, [10, 0.6, 22], 0, [3, -0.3, 0], { material: M.stoneDark });
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); g.position.set(0, 0, -6.25 + n * 2.5); monG.add(g);
    kit.box(g, [1.7, 3.8, 2.2], 0, [0, 0, 0], { material: M.pink });
    if (n < 5) kit.box(monG, [1.5, 3.8, 0.3], 0, [0.05, 0, -6.25 + n * 2.5 + 1.25], { material: M.pink });
    MON.push(g);
  }
  const scaleMan = kit.person(scene, [-179.6, TOP, 9.2], 1);
  const dimRod = kit.rod(scene, [-180.2, TOP, 7.2], [-180.2, TOP + 3.8, 7.2], 0.07, 0xffffff);
  const temple = new THREE.Group(); temple.position.set(-185, TOP, 22); scene.add(temple);     // unfinished temple walls behind
  kit.box(temple, [14, 3, 1.2], 0, [0, 0, 0], { material: M.stone }); kit.box(temple, [1.2, 3, 10], 0, [-6.4, 0, -5], { material: M.stone });

  // route quarry -> river -> ramp -> temple top
  const QUARRY = V3(-215, 0, 262); QUARRY.y = H(QUARRY.x, QUARRY.z);
  const ctrl = [[-215, 262], [-196, 236], [-170, 214], [-140, 190], [-124, 168], CROSS_X === -120 ? [-120, 150] : null, [-117, 128], [-110, 100], [-97, 66], [-130, 64], [-165, 64], [-174, 50], [-178, 22]].filter(Boolean);
  const route = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const [ax, az] = ctrl[i], [bx, bz] = ctrl[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 5));
    for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); route.push(V3(x, Math.max(H(x, z), FLOOD_Y + 0.4), z)); }
  }
  route.push(V3(-178, TOP, 22));
  const dashes = route.map((p, i) => {
    const q = route[Math.min(route.length - 1, i + 1)], m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 3.2), M.dash);
    m.position.copy(p).setY(p.y + 1.0); m.lookAt(q.x, q.y + 1.0, q.z); m.visible = false; scene.add(m); return m;
  });
  // ramp strip on the temple hill's south flank
  for (let x = -96; x > -166; x -= 2) kit.box(scene, [2.3, 0.6, 7], 0, [x, H(x, 64) - 0.1, 64], { material: M.stoneDark });
  // quarry rockfall
  const rQ = rng(21);
  for (let n = 0; n < 40; n++) { const x = QUARRY.x - 25 + rQ() * 50, z = QUARRY.z - 12 + rQ() * 40, s = 1 + rQ() * 3.5; const b = kit.box(scene, [s * 1.4, s, s], 0, [x, H(x, z) - 0.3, z], { material: M.pink }); b.rotation.set(rQ(), rQ() * 3, rQ() * 0.5); }
  // abandoned blocks along the route
  const abandoned = [];
  for (let n = 0; n < 34; n++) {
    const i = 2 + Math.floor((n / 34) * (route.length - 14)), p = route[i], q = route[i + 1];
    const side = n % 2 ? 1 : -1, dx = q.z - p.z, dz = -(q.x - p.x), L = Math.hypot(dx, dz) || 1, off = 4 + (n * 1.7) % 4;
    const x = p.x + dx / L * off * side, z = p.z + dz / L * off * side, s = 1.6 + (n * 0.37) % 1.4;
    const b = kit.box(scene, [s * 1.8, s, s * 1.2], 0, [x, Math.max(H(x, z), FLOOD_Y) - 0.15, z], { material: M.pink }); b.rotation.y = n * 0.7; b.rotation.z = (n % 3 - 1) * 0.08;
    abandoned.push(b);
  }

  // drag crews: a block on a wooden sled, pulled by two lines of haulers on ropes
  function makeCrew(n) {
    const g = new THREE.Group(); scene.add(g);
    const blk = kit.box(g, [3.6, 2.2, 2.0], 0, [0, 0.5, 0], { material: M.pink });
    kit.box(g, [4.4, 0.4, 2.6], 0, [0, 0.1, 0], { material: M.wood });
    const men = [], ropes = [];
    for (let k = 0; k < n; k++) { men.push(kit.person(scene, [0, 0, 0], 1)); ropes.push(kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.05, 0, { material: M.rope })); }
    return { g, blk, men, ropes };
  }
  const setRod = (m, A, B) => { m.position.copy(A); const d = B.clone().sub(A), L = d.length(); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };
  const crewRamp = makeCrew(14), crewRiver = makeCrew(8);
  function poseCrew(cr, x, z, dirx, dirz, t, pulling, groundAt) {
    const y = groundAt(x, z); cr.g.position.set(x, y, z); cr.g.rotation.y = Math.atan2(-dirz, dirx);
    const slopeAng = Math.atan2(groundAt(x + dirx, z + dirz) - y, 1); cr.g.rotation.z = slopeAng;
    const front = V3(x + dirx * 2.2, y + 1.0 + Math.sin(slopeAng) * 2.2, z + dirz * 2.2);
    cr.men.forEach((m, k) => {
      const row = Math.floor(k / 2), side = k % 2 ? 1 : -1, d = 5 + row * 1.8;
      const mx = x + dirx * d - dirz * side * 1.1, mz = z + dirz * d + dirx * side * 1.1;
      const bob = pulling ? Math.abs(Math.sin(t * 6 + k)) * 0.12 : 0;
      m.position.set(mx, groundAt(mx, mz) + bob, mz); m.rotation.set(pulling ? 0.25 : 0, 0, 0);
      m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(dirx, dirz); m.rotation.x = pulling ? 0.25 : 0;
      setRod(cr.ropes[k], front, V3(mx, m.position.y + 1.0, mz));
    });
  }
  const rampY = (x, z) => H(x, 64) + 0.2;
  const flatY = () => FLOOD_Y;

  // ---------------- S15: terraces on the temple hill ----------------
  const terraces = [];
  const TW = 5 / SLOPE;
  for (let k = 1; k <= 11; k++) {
    const g = new THREE.Group(); const x = WX0 - TW * (k - 0.5), bottom = 5 * (k - 1) - 1.5, half = 46 - k * 1.6;
    g.position.set(x, bottom, 0); scene.add(g);
    kit.box(g, [TW + 0.25, 5 * k - bottom - 0.3, half * 2], 0, [0, 0, 0], { material: M.stone });
    kit.box(g, [TW - 0.3, 0.3, half * 2 - 0.6], 0, [-0.25, 5 * k - bottom - 0.3, 0], { material: M.grass });
    g.visible = false; terraces.push({ g, k, top: 5 * k, x });
  }
  const T2 = terraces[1], GUS_END = V3(WX0 - TW - 1.4, 10, 3);

  // ---------------- labels (screen-anchored) ----------------
  const L = {};
  const mk = (key, text, o = {}) => { L[key] = kit.label(scene, text, [0, 0, 0], 1, o); L[key].visible = false; };
  mk('y500', '500 YEARS LATER?'); mk('s4', '4 LONG STREETS'); mk('s7', '7 CROSS STREETS'); mk('cancha', 'CANCHA'); mk('door', '2 HOMES · 1 DOOR EACH');
  mk('p3000', '3,000 PEOPLE'); mk('rot', 'WARM = ROT', { color: '#ffd9a8' }); mk('wind', 'COLD WIND', { color: '#dff4ff' }); mk('y2', 'UP TO 2 YEARS');
  mk('m4', '≈ 4 m'); mk('t50', '≈ 50 t'); mk('km5', '≈ 5 km'); mk('ramp', 'RAMP'); mk('theory', 'THEORY', { color: '#ffe08a' });
  mk('b80', '≈ 80 LEFT BEHIND'); mk('terr', 'TERRACES'); mk('title', 'OLLANTAYTAMBO'); mk('sub', 'Sacred Valley · Peru');
  const bub = {};
  for (const [k, txt] of [['q', '?'], ['heavy', 'Uphill… again?'], ['fresh', 'Fresh look!'], ['next', 'Next?']]) { bub[k] = kit.bubble(scene, txt, [0, 0, 0], 1); bub[k].visible = false; }
  const hudQ = [];
  const hudAt = (o, t, a, b, sx, sy, frac) => { if (t >= a && t < b) hudQ.push([o, sx, sy, frac, prog(t, a, 0.35, ease.back)]); else o.visible = false; };
  const bubAt = (o, t, a, b, wp, frac, dx = 0.04, dy = 0.08, ymin = 0.3) => { if (t >= a && t < b) hudQ.push([o, null, null, frac, prog(t, a, 0.35, ease.back), wp, dx, dy, ymin]); else o.visible = false; };

  // ---------------- word times ----------------
  const t500 = atW(/500/, 0, T0(0) + 2.5), tFour = atW(/^four/i, 2, T0(2) + 1.6), tSeven = atW(/^seven/i, 2, T0(2) + 2.4);
  const t3000 = atW(/^3/, 5, T0(5) + 3.5), tTwo = atW(/^two/i, 8, T0(8) + 3.6), tM4 = atW(/^four/i, 10, T0(10) + 2.6), tT50 = atW(/^50/, 10, T0(10) + 3.8);
  const tKm = atW(/^five/i, 11, T0(11) + 2.4), t80 = atW(/^80/, 14, T0(14) + 1.8);

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * goldK, 200 - 140 * goldK, z + 140); };
  let goldK = 0;
  const townOn = t => t < T0(1) || t >= T0(5);

  // ---------------- timeline ----------------
  on(t => {
    hudQ.length = 0;
    goldK = prog(t, T0(16) - 0.3, 1.6); setGolden(goldK);
    const sh = t < T0(6) ? [0, 0] : t < T0(10) ? [110, 0] : t < T0(15) ? [-140, 120] : [-60, 0];
    focusSun(...sh);

    // houses: final (hook) -> scattered pop (S1) -> fly into the grid (S2)
    const N = rooms.length;
    const place = (o, i) => {
      if (t < T0(1)) return [o.fin[0], 0, o.fin[1], o.rot, 1];
      const ta = T0(1) + 0.2 + (i / N) * 2.6;
      if (t < ta) return null;
      const ps = prog(t, ta, 0.35, ease.back);
      const tb = T0(2) + 0.25 + (i / N) * 1.8, k = prog(t, tb, 0.9, ease.inOut);
      const x = lerp(o.scat[0], o.fin[0], k), z = lerp(o.scat[1], o.fin[1], k), y = Math.sin(k * Math.PI) * 6;
      return [x, y, z, lerp(o.srot, o.rot, k), ps];
    };
    const poses = rooms.map(place);
    reinst(roomM, (o, i, d) => { const p = poses[i]; if (!p) return false; d.position.set(p[0], 1.3 * p[4] + p[1], p[2]); d.rotation.y = p[3]; d.scale.y *= p[4]; });
    reinst(roofM, (o, i, d) => { const p = poses[i]; if (!p) return false; d.position.set(p[0], 2.6 * p[4] + p[1], p[2]); d.rotation.y = p[3]; d.scale.multiplyScalar(p[4]); });
    const wallK = blk => (t < T0(1) ? 1 : prog(t, T0(3) + 0.2 + (blk % 6) * 0.08 + Math.floor(blk / 6) * 0.05, 0.7, ease.out));
    reinst(wallM, (o, i, d) => { const k = wallK(o.blk); if (k <= 0.001) return false; d.scale.y = 3.2 * k; d.position.y = 1.6 * k; });
    reinst(doorM, (o, i, d) => { const k = wallK(o.blk); if (k < 0.6) return false; });
    M.door.emissiveIntensity = t >= T0(3) + 1.8 && t < T0(4) ? 0.9 + 0.5 * Math.sin((t - T0(3)) * 7) : 0;
    // channels: present in the hook, gone while you plan, flow back in S5
    channels.forEach((c, n) => { const k = t < T0(1) ? 1 : prog(t, T0(5) + 0.3 + n * 0.25, 1.4, ease.out); c.g.visible = t < T0(1) || t >= T0(5); c.water.scale.x = Math.max(0.001, k); c.water.position.x = 86 * (1 - k); });
    chanTex.offset.x = -t * 1.6; wTex.offset.x = -t * 0.25;
    modernM.visible = townOn(t); tinM.visible = modernM.visible;

    // street life
    const showLife = townOn(t);
    walkers.forEach((w, n) => {
      w.p.visible = showLife; if (!showLife) return;
      const u = ((w.o + w.v * t) % 168 + 168) % 168 - 84, span = w.longS ? 168 : 60;
      if (w.longS) w.p.position.set(u, Math.abs(Math.sin(t * 7 + n)) * 0.06, w.lane);
      else w.p.position.set(w.lane, Math.abs(Math.sin(t * 7 + n)) * 0.06, ((w.o + w.v * t) % 60 + 60) % 60 - 30);
      w.p.rotation.y = w.longS ? (w.v > 0 ? Math.PI / 2 : -Math.PI / 2) : (w.v > 0 ? 0 : Math.PI);
    });
    llamas.forEach((l, n) => { l.l.visible = showLife; const u = ((l.o + l.v * t) % 168 + 168) % 168 - 84; l.l.position.set(u, 0, l.lane); l.l.rotation.y = l.v > 0 ? 0 : Math.PI; });
    taxis.forEach(tx => { tx.g.visible = showLife; const u = ((tx.o + tx.v * t) % 172 + 172) % 172 - 86; tx.g.position.set(u, Math.abs(Math.sin(t * 13)) * 0.05, tx.lane); tx.g.rotation.y = tx.v > 0 ? 0 : Math.PI; });
    train.position.set(((t * 16 + 200) % 1240) - 620, FLOOD_Y, TRAIN_Z);

    // S1 lost villager zig-zags between scattered houses
    lost.visible = t >= T0(1) && t < T0(2);
    if (lost.visible) { const u = t - T0(1), x = -6 + u * 2.2, z = 6 + Math.sin(u * 2.4) * 5; lost.position.set(x, Math.abs(Math.sin(u * 8)) * 0.08, z); lost.rotation.y = Math.atan2(2.2, Math.cos(u * 2.4) * 12) ; }
    bubAt(bub.q, t, T0(1) + 1.8, T0(2), lost.position.clone().setY(2.2), 0.11);

    // S4 water carrier trudging up from the river
    carrier.visible = t >= T0(4) && t < T0(5);
    if (carrier.visible) { const u = prog(t, T0(4), D(4), ease.linear), z = lerp(80, 73.5, u), x = 0.9; carrier.position.set(x, H(x, z) + Math.abs(Math.sin(t * 5)) * 0.06, z); carrier.rotation.set(0, Math.PI, 0); carrier.rotation.order = 'YXZ'; carrier.rotation.x = -0.18; bucket.rotation.z = Math.sin(t * 5) * 0.15; }
    bubAt(bub.heavy, t, T0(4) + 0.9, T0(5), carrier.position.clone().setY(carrier.position.y + 2.0), 0.1);

    // S6 food rots: colours slide, flies buzz
    food.visible = t >= T0(6) - 0.05 && t < T0(7);
    const rot = prog(t, T0(6) + 0.6, D(6) - 0.6, ease.inOut);
    sackMat.color.set(0xd9c08a).lerp(new THREE.Color(0x6b6a3a), rot); cobMat.color.set(0xf2c43a).lerp(new THREE.Color(0x5e6b2e), rot);
    flies.forEach((f, n) => { const a = t * (3 + n * 0.3) + n; f.visible = rot > 0.15 + n * 0.03; f.position.set(Math.cos(a) * (1.5 + (n % 3)), 1.6 + Math.sin(a * 1.7) * 0.6 + (n % 2), Math.sin(a) * (1.5 + (n % 4) * 0.6)); });

    // S7-S9 storehouses pop up the cliff, wind through the vents and the door
    qollqas.forEach((g, n) => { const k = t < T0(7) ? 0 : prog(t, T0(7) + 0.6 + n * 0.55, 0.5, ease.back); g.visible = k > 0.001; g.scale.setScalar(Math.max(0.001, k)); });
    const ventOn = t >= T0(8) && t < T0(9), doorBlast = t >= T0(9) + 1.3 && t < T0(9) + 3.0, windOn = ventOn || doorBlast || (t >= T0(17) - 99 && false);
    winds.forEach((w, n) => {
      w.m.visible = windOn; if (!windOn) return;
      const u = ((t * 1.1 + w.ph) % 1);
      const z = ventOn ? qollqas[n % 3].userData.z + (w.dz - 0.5) * 12 : Q.z + (w.dz - 0.5) * 1.4;
      const q = ventOn ? qollqas[n % 3].userData : Q;
      const y = ventOn ? q.base + 0.25 + (n % 3) * 0.1 : q.base + 0.6 + (n % 5) * 0.4;
      w.m.position.set(q.xf + 3 - u * 16, y, z); w.m.scale.x = 0.6 + Math.sin(u * Math.PI) * 1.2;
    });

    // Gus: gag (S9) + outro (S17)
    gus.visible = false; crest.visible = t >= T0(9) + 2.0;
    if (t >= T0(9) && t < T0(10)) {
      gus.visible = true; gus.scale.setScalar(1.0);
      const u = t - T0(9), gx0 = Q.xf - 0.9;
      let x = gx0, z = Q.z, yaw = 0, hop = 0;
      if (u < 1.2) { z = Q.z - 4 + u / 1.2 * 4; yaw = -Math.PI / 2; hop = Math.abs(Math.sin(u * 9)) * 0.12; }
      else if (u < 3.0) { yaw = Math.PI; x = gx0 + Math.sin(u * 40) * 0.04; }
      else { const k = prog(u, 3.0, 2.0, ease.out); x = gx0 - k * 1.8; z = Q.z - k * 0.6; yaw = Math.PI - 0.5; hop = Math.abs(Math.sin(u * 8)) * 0.1; }
      gus.position.set(x, Q.base + 0.9 + hop, z); gus.rotation.set(0, yaw, 0);
      gus.userData.flap(t, u > 1.4 && u < 2.8);
      const ck = prog(u, 2.0, 0.4, ease.back); crest.scale.set(1, Math.max(0.01, ck), 1); crest.rotation.z = u < 3.0 ? Math.sin(u * 30) * 0.2 : 0.1;
    }
    bubAt(bub.fresh, t, T0(9) + 3.2, T0(10), gus.position.clone().setY(gus.position.y + 1.9), 0.1, 0.06, 0.14);
    if (t >= T0(17) - 0.01) {
      gus.visible = true; gus.scale.setScalar(1.0); crest.scale.set(1, 1, 1);
      const k = prog(t, T0(17), 0.8, ease.out);
      gus.position.set(GUS_END.x, GUS_END.y + Math.abs(Math.sin(t * 5)) * 0.04 * (k > 0.99), GUS_END.z);
      gus.rotation.set(0, 0.55 + Math.sin(t * 2.2) * 0.12, 0); gus.userData.flap(t, t < T0(17) + 0.5 || Math.sin(t * 3) > 0.85);
      crest.rotation.z = 0.1 + Math.sin(t * 4) * 0.08;
    }

    // S10 monoliths
    monG.visible = t >= T0(10) && t < T0(15); temple.visible = monG.visible; scaleMan.visible = monG.visible && t < T0(11);
    MON.forEach((g, n) => { const k = n === 5 ? prog(t, T0(10) + 0.4, 1.6, ease.out) : 1; g.scale.y = Math.max(0.001, k); });
    kit.growRod(dimRod, t >= tM4 - 0.3 && t < T0(11) ? prog(t, tM4 - 0.3, 0.6) : 0);

    // S11 route draws quarry -> temple
    const rk = t < T0(11) ? 0 : prog(t, T0(11) + 0.3, D(11) - 0.5, ease.inOut);
    dashes.forEach((m, i) => { const visI = i % 2 === 0; m.visible = visI && t >= T0(11) && t < T0(15) && !(t >= T0(12) && t < T0(13)) && i / dashes.length <= (t < T1(11) ? rk : 1); });

    abandoned.forEach(b => (b.visible = t >= T0(14) || t < T0(11)));
    // S12 crew drags a block up the ramp ; S13 crew waits at the river while the river is moved
    crewRamp.g.visible = t >= T0(12) && t < T0(13); crewRamp.men.forEach(m => (m.visible = crewRamp.g.visible)); crewRamp.ropes.forEach(m => (m.visible = crewRamp.g.visible));
    if (crewRamp.g.visible) { const x = lerp(-104, -116, prog(t, T0(12), D(12), ease.linear)); poseCrew(crewRamp, x, 64, -1, 0, t, true, rampY); }
    const rvOn = t >= T0(13) && t < T0(14);
    crewRiver.g.visible = rvOn; crewRiver.men.forEach(m => (m.visible = rvOn)); crewRiver.ropes.forEach(m => (m.visible = rvOn));
    if (rvOn) poseCrew(crewRiver, CROSS_X, 156, 0, -1, t, false, flatY);
    setRiver(rvOn ? prog(t, T0(13) + 0.8, D(13) - 1.2, ease.inOut) : 0);

    // S15 terraces rise step by step
    terraces.forEach((tr, n) => { const k = t < T0(15) ? 0 : prog(t, T0(15) + 0.3 + n * 0.3, 0.6, ease.out); tr.g.visible = k > 0.001; tr.g.scale.y = Math.max(0.001, k); });

    // labels
    hudAt(L.y500, t, t500 - 0.1, T0(1), 0, 1.25, 0.104);
    hudAt(L.s4, t, tFour - 0.1, T0(3), 0, 1.25, 0.104);
    hudAt(L.s7, t, tSeven - 0.1, T0(3), 0, 0.85, 0.104);
    hudAt(L.cancha, t, T0(3) + 0.5, T0(4), 0, 1.25, 0.12);
    hudAt(L.door, t, T0(3) + 2.0, T0(4), 0, 0.85, 0.08);
    hudAt(L.p3000, t, t3000 - 0.1, T0(6), 0, 1.25, 0.112);
    hudAt(L.rot, t, T0(6) + 1.6, T0(7), 0, 1.25, 0.112);
    hudAt(L.wind, t, T0(8) + 0.4, T0(9), 0, 1.25, 0.112);
    hudAt(L.y2, t, tTwo - 0.1, T0(9), 0, 0.85, 0.112);
    hudAt(L.m4, t, tM4 - 0.1, T0(11), 0, 1.25, 0.12);
    hudAt(L.t50, t, tT50 - 0.1, T0(11), 0, 0.85, 0.12);
    hudAt(L.km5, t, tKm - 0.1, T0(12), 0, 1.25, 0.12);
    hudAt(L.ramp, t, T0(12) + 0.6, T0(13), 0, 1.25, 0.112);
    hudAt(L.theory, t, T0(13) + 0.3, T0(14), 0, 1.25, 0.12);
    hudAt(L.b80, t, t80 - 0.1, T0(15), 0, 1.25, 0.104);
    hudAt(L.terr, t, T0(15) + 1.2, T0(16), 0, 1.25, 0.112);
    hudAt(L.title, t, T0(16) + 0.5, T0(17), 0, 1.28, 0.12);
    hudAt(L.sub, t, T0(16) + 1.0, T0(17), 0, 0.92, 0.072);
    if (t >= T0(17) + 0.5) hudQ.push([bub.next, null, null, 0.09, prog(t, T0(17) + 0.5, 0.35, ease.back), gus.localToWorld(V3(0.7, 1.3, 0)), 0.1, -0.03, -0.6]); else bub.next.visible = false;

    // position HUD sprites against this frame's camera
    dir.apply(t);
    for (const [o, sx, sy, frac, k, wp, dx, dy, ymin] of hudQ) {
      if (wp) { const p = wp.clone().project(camera); hud(o, camera, clamp(p.x + dx, -0.8, 0.45), clamp(p.y + dy, ymin, 0.78), frac, k); }
      else hud(o, camera, sx, sy, frac, k);
    }
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = makeDirector(anim, camera);
  const P = (x, y, z) => [x, y, z];
  // S0 hook: race down a long street past people and the flowing channel, then lift toward the valley
  dir.add({ t0: 0, path: (u) => { const x = lerp(78, 8, u), y = 2.2 + 9 * sm((u - 0.6) / 0.4); return { pos: [x, y, -10 + 1.6 + Math.sin(u * 6) * 0.3], look: [x - 22, 1.2 + 4 * sm((u - 0.6) / 0.4), -10.5] }; }, push: 0, drift: 0 });
  // S1 scattered houses + lost villager
  dir.add({ t0: T0(1), orbit: { center: [2, 0, 6], radius: 30, radius2: 22, height: 15, height2: 10, a0: 0.5, a1: -0.4, lookY: 1 }, push: 0, drift: 0 });
  // S2 crane up while the houses fly into the grid
  dir.add({ t0: T0(2), from: { pos: P(48, 14, 52), look: P(-2, 0, 0) }, to: { pos: P(24, 50, 66), look: P(-6, 0, -2) }, push: 0, drift: 0.25 });
  // S3 one block: walls rise, doors glow
  dir.add({ t0: T0(3), orbit: { center: [colX(2), 0, rowZ(1)], radius: 26, radius2: 17, height: 17, height2: 11, a0: 0.9, a1: 0.1, lookY: 0.5 }, push: 0, drift: 0 });
  // S4 water carrier: look down past him to the river
  dir.add({ t0: T0(4), from: { pos: P(6.5, 4.6, 64.5), look: P(0.3, -1.4, 81) }, to: { pos: P(1.8, 2.4, 70.2), look: P(0.6, -1.0, 78.5) }, push: 0, drift: 0.35 });
  // S5 low along a street as the channel fills, crowd walking
  dir.add({ t0: T0(5), path: (u) => { const x = lerp(-70, -22, u); return { pos: [x, 1.7 + u * 4.5, 10 + 2.1], look: [x + 18, 0.6 + u * 1.2, 9.6] }; } });
  // S6 food going off
  dir.add({ t0: T0(6), orbit: { center: [FOOD.x, FOOD.y, FOOD.z], radius: 10, radius2: 6.5, height: 5, height2: 2.6, a0: -0.4, a1: 0.5, lookY: 0.8 }, push: 0, drift: 0 });
  // S7-S8 rise up the cliff face to the storehouses, then in to the vents
  dir.add({ t0: T0(7), path: (u) => { const k = ease.inOut(u);
    const qy = Q.base, a = V3(62, 12, 30), b = V3(Q.xf - 36, qy + 8, Q.z + 16), pos = a.clone().lerp(b, k);
    const la = V3(104, 3, 0), lb = V3(Q.xf + 3, qy + 2, Q.z), look = la.lerp(lb, k); return { pos: pos.toArray(), look: look.toArray() }; } });
  dir.add({ t0: T0(8), path: (u) => { const k = ease.cruise(u);
    const pos = V3(Q.xf - lerp(18, 8, k), Q.base + lerp(6, 2.2, k), Q.z + lerp(-12, -6, k)); return { pos: pos.toArray(), look: [Q.xf + 0.5, Q.base + lerp(2, 0.8, k), Q.z - 1.5] }; } });
  // S9 Gus gag in the doorway
  dir.add({ t0: T0(9), path: (u) => { const k = ease.cruise(u);
    const pos = V3(Q.xf - lerp(8.5, 6.2, k), Q.base + lerp(3.0, 2.4, k), Q.z + lerp(-4.5, 1.0, k)); return { pos: pos.toArray(), look: [Q.xf - 0.6, Q.base + 2.0, Q.z - 0.3] }; } });
  // S10-S11 monolith close-up, then pull out over the valley to the quarry
  dir.add({ t0: T0(10), path: (u) => { const k = ease.cruise(u);
    const pos = V3(lerp(-173, -169.5, k), TOP + lerp(2.2, 3.2, k), lerp(11.5, 15, k)); return { pos: pos.toArray(), look: [-181, TOP + 2.0, lerp(6.5, 4, k)] }; } });
  dir.add({ t0: T0(11), path: (u) => { const k = ease.inOut(u);
    const pos = V3(lerp(-166, -205, k), lerp(64, 125, k), lerp(14, -70, k)); const look = V3(-180, TOP + 1, 4).lerp(V3(-165, 15, 185), k); return { pos: pos.toArray(), look: look.toArray() }; } });
  // S12 alongside the haulers on the ramp
  dir.add({ t0: T0(12), path: (u) => { const x = lerp(-100, -116, u); return { pos: [x + 6, H(x, 64) + 5.5, 64 + 13], look: [x - 5, H(x - 5, 64) + 1.5, 64] }; } });
  // S13 high over the crossing while the river moves
  dir.add({ t0: T0(13), orbit: { center: [CROSS_X, FLOOD_Y, 160], radius: 58, radius2: 46, height: 46, height2: 36, a0: -0.25, a1: 0.45, lookY: 0 }, push: 0, drift: 0 });
  // S14 skim the route past abandoned blocks
  const rA = route[6], rB = route[22];
  dir.add({ t0: T0(14), path: (u) => { const i = lerp(4, 24, ease.cruise(u)), a = route[Math.floor(i)], b = route[Math.min(route.length - 1, Math.floor(i) + 4)];
    return { pos: [a.x + 9, a.y + 7, a.z + 4], look: [b.x, b.y + 1, b.z] }; } });
  // S15 terraces rise on the temple hill
  dir.add({ t0: T0(15), from: { pos: P(-40, 24, 62), look: P(-120, 22, 0) }, to: { pos: P(-58, 34, 40), look: P(-128, 28, 0) }, push: 0.05, drift: 0.2 });
  // S16 golden-hour hero over the town toward the temple hill
  dir.add({ t0: T0(16), from: { pos: P(60, 34, 90), look: P(-50, 20, -6) }, to: { pos: P(5, 62, 115), look: P(-70, 24, -4) }, ease: ease.linear, push: 0, drift: 0.12 });
  // S17 push in on Gus on the terrace edge (Gus below the caption band)
  dir.add({ t0: T0(17), path: (u) => { const g = GUS_END, d = lerp(10.5, 6.8, u), a = lerp(0.25, 1.05, u);
    const pos = V3(g.x + Math.cos(a) * d, g.y + 1.2 - u * 0.3, g.z + Math.sin(a) * d); return { pos: pos.toArray(), look: [g.x, g.y + 3.2 - u * 0.3, g.z] }; } });

  dir.punch([t500, tFour, tSeven, T0(3) + 0.5, t3000, T0(7), tTwo, T0(9) + 2.0, tM4, tT50, tKm, T0(13) + 0.3, t80, T0(16) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t500, tFour, tSeven, T0(3) + 0.5, t3000, T0(6) + 1.6, T0(8) + 0.4, tTwo, tM4, tT50, tKm, T0(13) + 0.3, t80, T0(16) + 0.5, T0(17) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.2, type: 'thud' }, { t: T0(9) + 2.0, type: 'ding' }, { t: T0(10) + 1.8, type: 'thud' }, { t: T0(15) + 3.3, type: 'thud' });

  // ---------------- camera sanity check ----------------
  const probs = [];
  for (let t = 0; t < DUR; t += 0.1) { dir.apply(t); const p = camera.position; if (p.y < H(p.x, p.z) + 0.8) probs.push(`${t.toFixed(1)} ground`); }
  if (probs.length) console.error('CAMERA: ' + probs.slice(0, 40).join(', '));
  console.error(`ollantaytambo: ${rooms.length} rooms, ${route.length} route pts, ${abandoned.length} abandoned blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

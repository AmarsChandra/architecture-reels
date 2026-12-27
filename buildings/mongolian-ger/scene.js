// Mongolian ger — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the main ger at the origin, door facing +z. Hook herd run along z = 60. Blizzard herder at
// (-60, 90). Naive tent at (-40, -40), naive log hut at (45, -40). Lattice demo at (0, 16). Gus's spare lattice
// beside the ger at (4.6, 3.2). New camp (S17) at (26, 4). Valley gers scattered around the origin (S18).
import { instBoxes, withFollow, hudPlace, aimAt, particleCloud, puffs, horse, sheep, camel, herder } from './lib.js';
import { GER, makeGer, makeKhana } from './ger.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const { R, HW, HC, RC } = GER;

  // ---------------- key word times ----------------
  const wMove = wAt(/move/i, 0, 1.6), wForty = wAt(/40|forty/i, 1, 1.2), wWind = wAt(/wind/i, 1, 2.2);
  const wTent = wAt(/tent/i, 2, 1.8), wGust = wAt(/gust/i, 3, 1.4), wRips = wAt(/rips/i, 3, 1.7), wCold = wAt(/cold/i, 3, 2.6);
  const wHut = wAt(/hut/i, 4, 1.4), wGrass = wAt(/grass/i, 5, 1.0), wFollow5 = wAt(/follow/i, 5, 2.4);
  const wLattice = wAt(/lattice/i, 6, 1.9), wOpens = wAt(/opens/i, 6, 2.9), wFive = wAt(/five/i, 7, 0.1), wDoor = wAt(/door/i, 7, 2.3);
  const wPoles = wAt(/poles/i, 8, 0.6), wCrown8 = wAt(/crown/i, 8, 2.2);
  const wPush = wAt(/push/i, 9, 0.8), wShove = wAt(/shove/i, 9, 2.1);
  const wFix = wAt(/fix/i, 10, 0.3), wBand = wAt(/band/i, 10, 1.3), wSpread = wAt(/spread/i, 10, 3.2);
  const wFelt = wAt(/felt/i, 11, 1.2), wCanvas = wAt(/canvas/i, 11, 2.3);
  const wSlide = wAt(/slide/i, 12, 1.6);
  const wStove = wAt(/stove/i, 13, 1.4), wChimney = wAt(/chimney/i, 13, 2.6);
  const wLight = wAt(/light/i, 14, 0.8), wSunbeam = wAt(/sunbeam/i, 14, 2.0), wClock = wAt(/clock/i, 14, 3.4);
  const wWinter = wAt(/winter/i, 15, 0.2), wSummer = wAt(/summer/i, 15, 1.8), wRoll = wAt(/roll/i, 15, 2.4);
  const wPerch = wAt(/perches/i, 16, 1.0), wOpens16 = wAt(/opens/i, 16, 2.6), wLegs = wAt(/legs/i, 16, 3.6);
  const wNails = wAt(/nails/i, 17, 1.3), wCamels = wAt(/camels/i, 17, 3.4), wHour = wAt(/hour/i, 17, 5.2);
  const wTen = wAt(/10|ten/i, 18, 1.4);

  // ---------------- palette / ground ----------------
  const C = { green: new THREE.Color(0x9dbd66), snow: new THREE.Color(0xeef2f6), brown: new THREE.Color(0xb89c63), dirt: 0x8a6a48 };
  const groundMat = kit.mat(0xffffff, { unique: true, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // rolling hills (share the ground colour) + far mountains
  const rH = rng(11);
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * Math.PI * 2 + rH() * 0.15, Rr = 170 + rH() * 260;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), groundMat); m.scale.set(60 + rH() * 70, 12 + rH() * 22, 50 + rH() * 60);
    m.position.set(Math.sin(a) * Rr, -4, Math.cos(a) * Rr); m.receiveShadow = true; scene.add(m);
  }
  const mountMat = kit.mat(0x8f9fb0, { unique: true, roughness: 1 }), capMat = kit.mat(0xf4f7fa, { unique: true });
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2 + rH() * 0.2, Rr = 620 + rH() * 200, h = 90 + rH() * 90, r = 110 + rH() * 70;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountMat); m.position.set(Math.sin(a) * Rr, h / 2 - 5, Math.cos(a) * Rr); m.rotation.y = rH() * 3; scene.add(m);
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, h * 0.3, 6), capMat); c.position.set(m.position.x, h - 5 - h * 0.15 + 0.5, m.position.z); c.rotation.y = m.rotation.y; scene.add(c);
  }
  // grass tufts: dense strips where the camera runs close to the ground
  const tuftMat = kit.mat(0xffffff, { unique: true, roughness: 1 });
  const tuftGeo = new THREE.ConeGeometry(0.09, 0.38, 4);
  const tuftPos = []; const rT = rng(5);
  for (let i = 0; i < 5200; i++) tuftPos.push([-70 + rT() * 160, 49 + rT() * 22]);           // hook strip
  for (let i = 0; i < 2600; i++) { const a = rT() * 6.283, r = 3.6 + Math.pow(rT(), 0.7) * 26, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - 1.6, z - 4.6) < 1.3) continue; tuftPos.push([x, z]); }   // around the ger
  for (let i = 0; i < 900; i++) tuftPos.push([-78 + rT() * 36, 74 + rT() * 30]);            // blizzard spot
  for (let i = 0; i < 1500; i++) tuftPos.push([-60 + rT() * 40, -55 + rT() * 30]);          // tent
  for (let i = 0; i < 1500; i++) tuftPos.push([25 + rT() * 40, -55 + rT() * 30]);           // hut
  for (let i = 0; i < 1600; i++) tuftPos.push([10 + rT() * 30, -8 + rT() * 24]);            // new camp
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftPos.length);
  { const o = new THREE.Object3D(), col = new THREE.Color(); tuftPos.forEach(([x, z], i) => { o.position.set(x, 0.15, z); o.rotation.set((rT() - 0.5) * 0.5, rT() * 3, (rT() - 0.5) * 0.5); o.scale.setScalar(0.6 + rT() * 1.1); o.updateMatrix(); tufts.setMatrixAt(i, o.matrix); tufts.setColorAt(i, col.setHSL(0, 0, 0.82 + rT() * 0.18)); }); tufts.instanceColor.needsUpdate = true; }
  tufts.receiveShadow = true; scene.add(tufts);
  // stones scattered (small detail near the ger + hook)
  const stones = [], rS = rng(9);
  for (let i = 0; i < 260; i++) { const x = -70 + rS() * 160, z = 48 + rS() * 24; stones.push({ p: [x, 0.05, z], s: [0.2 + rS() * 0.5, 0.12 + rS() * 0.2, 0.2 + rS() * 0.4], ry: rS() * 3, c: [0x9a948a, 0x7d786f, 0xb0aa9e][i % 3] }); }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), stones);

  // ---------------- herd (hook) ----------------
  const herd = [];
  const horseCols = [0x7a4b2a, 0x5a3a22, 0xc89a6a, 0x3a2a20, 0xe8e0d0, 0x8a5a3a];
  for (let k = 0; k < 16; k++) {
    const rider = k === 3 || k === 9 ? { robe: k === 3 ? 0x2f5d8a : 0x8a2f3a, hat: 0xc0392b } : null;
    const h = horse(kit, scene, horseCols[k % 6], 0x221510, rider);
    herd.push({ g: h, x0: -40 + k * 5.2 + (k % 3) * 1.7, z: 54.0 + (k % 4) * 1.3 + (k % 2) * 0.4, v: 11.2 + (k % 5) * 0.35, ph: k * 1.3 });
  }
  const flock = [];
  for (let k = 0; k < 26; k++) flock.push({ g: sheep(kit, scene, k % 7 === 0 ? 0x3a302a : 0xf1ece0), x0: -30 + k * 2.6, z: 59.0 + (k % 3) * 0.7, v: 7.5 + (k % 4) * 0.3, ph: k });

  // ---------------- blizzard herder (S1) ----------------
  const BZ = new THREE.Vector3(-60, 0, 90);
  const bzHerder = herder(kit, scene, 0x2f5d8a, 0xc0392b); bzHerder.position.copy(BZ);
  const bzHorse = horse(kit, scene, 0x5a3a22); bzHorse.position.set(BZ.x - 1.6, 0, BZ.z - 0.6);
  const bzSheep = []; for (let k = 0; k < 8; k++) { const s = sheep(kit, scene); s.position.set(BZ.x - 4 - (k % 4) * 1.2, 0, BZ.z + 1.2 - Math.floor(k / 4) * 1.3); bzSheep.push(s); }

  // ---------------- naive tent (S2-S3) ----------------
  const TP = new THREE.Vector3(-40, 0, -40);
  const tent = new THREE.Group(); tent.position.copy(TP); scene.add(tent);
  const tentMat = kit.mat(0x7fa3b8, { unique: true }); tentMat.side = THREE.DoubleSide;
  const tentL = new THREE.Group(), tentR = new THREE.Group(); tentL.position.y = 1.3; tentR.position.y = 1.3; tent.add(tentL, tentR);
  const clothL = kit.box(tentL, [2.4, 0.03, 1.55], 0, [0, 0, 0.78], { material: tentMat, center: true }); tentL.rotation.x = 0.98;
  const clothR = kit.box(tentR, [2.4, 0.03, 1.55], 0, [0, 0, -0.78], { material: tentMat, center: true }); tentR.rotation.x = -0.98;
  const tentPoles = [kit.box(tent, [0.05, 1.32, 0.05], 0x6b4a2e, [-1.15, 0, 0]), kit.box(tent, [0.05, 1.32, 0.05], 0x6b4a2e, [1.15, 0, 0])];
  const family = [herder(kit, scene, 0x8a2f3a, 0x2f5d8a), herder(kit, scene, 0x3a6a3a, 0xc0392b), herder(kit, scene, 0x6a4a8a, 0xf2b632)];
  family.forEach((p, k) => { p.position.set(TP.x - 3.6 + k * 1.1, 0, TP.z + 1.6 + (k % 2) * 0.3); p.rotation.y = -Math.PI / 2 + (k - 1) * 0.3; });
  family[2].scale.setScalar(0.7);
  const mallet = kit.box(scene, [0.1, 0.35, 0.1], 0x5a3a22, [0, 0, 0]);

  // ---------------- naive log hut (S4-S5) ----------------
  const HP = new THREE.Vector3(45, 0, -40);
  const hut = new THREE.Group(); hut.position.copy(HP); scene.add(hut);
  const logMat = kit.mat(0x8a5a32, { unique: true }), logEnd = kit.mat(0xc8955a);
  const logs = [];
  const logGeo = new THREE.CylinderGeometry(0.17, 0.17, 1, 7);
  for (let l = 0; l < 9; l++) for (let sd = 0; sd < 4; sd++) {
    const alongX = sd < 2, len = alongX ? 4.6 : 3.8, off = sd % 2 ? -1 : 1;
    const m = new THREE.Mesh(logGeo, logMat); m.scale.y = len; m.castShadow = m.receiveShadow = true;
    if (alongX) { m.rotation.z = Math.PI / 2; m.position.set(0, 0.17 + l * 0.32 + (sd < 2 ? 0 : 0.16), off * 1.75); }
    else { m.rotation.x = Math.PI / 2; m.position.set(off * 2.15, 0.33 + l * 0.32, 0); }
    hut.add(m); logs.push({ m, y: m.position.y, idx: l * 4 + sd });
  }
  const hutRoof = new THREE.Group(); hutRoof.position.y = 3.05; hut.add(hutRoof);
  for (const s of [1, -1]) { const r = kit.box(hutRoof, [5.2, 0.15, 2.6], 0x6b4a2e, [0, 0, s * 1.0], { center: true }); r.rotation.x = s * 0.55; r.position.y = 0.6; }
  const hutDoor = kit.box(hut, [0.9, 1.7, 0.1], 0x4a3020, [0.6, 0, 1.92]);
  const hutChim = kit.box(hut, [0.45, 1.6, 0.45], 0x8a8480, [-1.4, 2.6, -0.6]);
  const hutHerder = herder(kit, scene, 0x2f5d8a, 0xc0392b); hutHerder.position.set(HP.x + 1.8, 0, HP.z + 3.2);
  const hutHerd = [];
  for (let k = 0; k < 14; k++) hutHerd.push({ g: k % 3 ? sheep(kit, scene) : horse(kit, scene, horseCols[k % 6]), x0: HP.x + 2 + (k % 5) * 1.4, z: HP.z + 5 + Math.floor(k / 5) * 1.6, ph: k });

  // ---------------- the main ger + spare lattices ----------------
  const ger = makeGer(kit, scene);
  const demo = makeKhana(kit, scene, { n: 12 }); demo.group.position.set(-2.2, 0, 16);
  const demoHerder = herder(kit, scene, 0x8a2f3a, 0x2f5d8a);
  const spare = makeKhana(kit, scene, { n: 10 }); spare.group.position.set(3.2, 0, 4.6); spare.group.rotation.y = -0.35;
  const spareHerder = herder(kit, scene, 0x2f5d8a, 0xc0392b);
  // builders around the ger during assembly
  const builders = [herder(kit, scene, 0x2f5d8a, 0xc0392b), herder(kit, scene, 0x8a2f3a, 0xf2b632), herder(kit, scene, 0x3a6a3a, 0xc0392b)];
  // camp props: tethered horses, cart
  const campHorses = [0, 1, 2].map(k => { const h = horse(kit, scene, horseCols[k + 1]); h.position.set(-6.5 + k * 1.2, 0, -2 + k * 0.6); h.rotation.y = 0.4; return h; });
  const cart = new THREE.Group(); cart.position.set(6.5, 0, -3.5); cart.rotation.y = 0.6; scene.add(cart);
  kit.box(cart, [2.2, 0.12, 1.2], 0x8a5a32, [0, 0.6, 0]); kit.box(cart, [2.2, 0.3, 0.06], 0x8a5a32, [0, 0.66, 0.6]); kit.box(cart, [2.2, 0.3, 0.06], 0x8a5a32, [0, 0.66, -0.6]);
  for (const z of [0.66, -0.66]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 12), kit.mat(0x5a3a22)); wh.rotation.x = Math.PI / 2; wh.position.set(0, 0.5, z); cart.add(wh); }
  kit.rod(cart, [1.1, 0.6, 0.3], [2.6, 0.3, 0.3], 0.04, 0x5a3a22); kit.rod(cart, [1.1, 0.6, -0.3], [2.6, 0.3, -0.3], 0.04, 0x5a3a22);

  // ---------------- caravan + new camp (S17) ----------------
  const NC = new THREE.Vector3(26, 0, 4);
  const camels = [0, 1, 2].map(k => camel(kit, scene, [0xb98a55, 0xa87a48, 0xc69a62][k]));
  const bundleMat = kit.mat(0xcfc3ad, { unique: true }), bundleMat2 = kit.mat(0xc9622b, { unique: true });
  const bundles = [];
  camels.forEach((c, k) => {
    for (let b = 0; b < 3; b++) {
      const m = b === 1 ? kit.box(c.userData.load, [0.3, 0.3, 1.5], 0, [0, 0.18, 0], { material: bundleMat2 }) : new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 10), bundleMat);
      if (b !== 1) { m.rotation.x = Math.PI / 2; m.position.set(b ? 0.4 : -0.45, 0.42, 0); m.castShadow = true; c.userData.load.add(m); }
      else m.position.set(0, 0.05, 0);
      bundles.push({ m, k, b });
    }
  });
  const camp = makeGer(kit, scene, { interior: false }); camp.group.position.copy(NC); camp.group.rotation.y = -0.5;
  const caravanLead = herder(kit, scene, 0x8a2f3a, 0x2f5d8a);

  // ---------------- valley of gers (S18) ----------------
  const VAL = [], rV = rng(38);
  for (let k = 0; k < 46; k++) {
    let x, z; do { const a = rV() * 6.283, r = 16 + Math.pow(rV(), 0.8) * 150; x = Math.sin(a) * r; z = Math.cos(a) * r; } while (Math.abs(z - 60) < 14 && x > -80 && x < 90);
    VAL.push({ x, z, s: 0.8 + rV() * 0.35, ry: rV() * 0.6 - 0.3 });
  }
  const valley = new THREE.Group(); scene.add(valley);
  const vWall = new THREE.InstancedMesh(new THREE.CylinderGeometry(R + 0.1, R + 0.1, HW, 20), kit.mat(0xf5f3ee, { unique: true }), VAL.length);
  const vRoof = new THREE.InstancedMesh(new THREE.CylinderGeometry(RC + 0.08, R + 0.32, HC - HW + 0.1, 20), kit.mat(0xf0ede6, { unique: true }), VAL.length);
  const vEave = new THREE.InstancedMesh(new THREE.CylinderGeometry(R + 0.12, R + 0.32, 0.22, 20), kit.mat(0x2f6fb0, { unique: true }), VAL.length);
  const vDoor = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 1.45, 0.12), kit.mat(0xe0862f, { unique: true }), VAL.length);
  const vTop = new THREE.InstancedMesh(new THREE.CylinderGeometry(RC + 0.1, RC + 0.1, 0.12, 12), kit.mat(0x5a3a22, { unique: true }), VAL.length);
  { const o = new THREE.Object3D(); VAL.forEach((v, i) => {
    const put = (m, y, dz = 0) => { o.position.set(v.x + Math.sin(v.ry) * dz * v.s, y * v.s, v.z + Math.cos(v.ry) * dz * v.s); o.rotation.set(0, v.ry, 0); o.scale.setScalar(v.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
    put(vWall, HW / 2); put(vRoof, HW + (HC - HW) / 2); put(vEave, HW + 0.04); put(vDoor, 0.73, R + 0.12); put(vTop, HC + 0.06);
  }); }
  [vWall, vRoof, vEave, vDoor, vTop].forEach(m => { m.castShadow = true; m.receiveShadow = true; valley.add(m); });
  const valSheep = []; for (let k = 0; k < 40; k++) { const s = sheep(kit, valley, k % 6 ? 0xf1ece0 : 0x3a302a); valSheep.push({ g: s, x0: -30 + (k % 10) * 1.6, z0: 26 + Math.floor(k / 10) * 1.5, ph: k }); }
  const valHorses = []; for (let k = 0; k < 8; k++) { const h = horse(kit, valley, horseCols[k % 6], 0x221510, k === 2 ? { robe: 0x2f5d8a, hat: 0xc0392b } : null); valHorses.push({ g: h, ph: k, x0: 30 + k * 3, z0: -20 + (k % 3) * 2 }); }

  // ---------------- particles: snow, wind streaks, smoke ----------------
  const snow = particleCloud(scene, 1100, [0xffffff, 0xf2f6ff], 5, new THREE.BoxGeometry(0.06, 0.06, 0.06));
  const streakMat = new THREE.MeshBasicMaterial({ color: 0x4f9be8, transparent: true, opacity: 0.85, fog: false });
  const NSTR = 90;
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.035, 0.035), streakMat, NSTR); streaks.frustumCulled = false; scene.add(streaks);
  const _o = new THREE.Object3D();
  const setStreaks = (fn) => { let k = 0; for (let i = 0; i < NSTR; i++) { const r = fn(i); if (!r) continue; _o.position.set(r[0], r[1], r[2]); _o.rotation.set(0, r[3], r[5] || 0); _o.scale.set(r[4], 1, 1); _o.updateMatrix(); streaks.setMatrixAt(k++, _o.matrix); } streaks.count = k; streaks.instanceMatrix.needsUpdate = true; };
  const chimSmoke = puffs(scene, 30, 0xd8d4cf);
  const hutSmoke = puffs(scene, 18, 0xbab6b0);
  const valSmoke = puffs(scene, 60, 0xe6e2dc);
  const dust = puffs(scene, 40, 0xc9b48a);
  // sunbeam (S14)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.28, depthWrite: false, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1, 16, 1, true), beamMat); scene.add(beam);
  const patchMat = new THREE.MeshBasicMaterial({ color: 0xfff2b8, transparent: true, opacity: 0.95, depthWrite: false });
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), patchMat); patch.rotation.x = -Math.PI / 2; patch.renderOrder = 2; scene.add(patch);
  // push arrows (S9)
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
  const arrows = [];
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.39; const g = new THREE.Group(); g.position.set(Math.sin(a) * (R + 0.4), HW + 0.1, Math.cos(a) * (R + 0.4)); g.rotation.y = a; scene.add(g);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.8), arrowMat); sh.position.z = 0.4; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 8), arrowMat); hd.rotation.x = Math.PI / 2; hd.position.z = 0.95; g.add(hd); arrows.push(g); }
  // in-ring squeeze arrows on the crown (S10)
  const crownArrows = [];
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.78; const g = new THREE.Group(); g.rotation.y = a; scene.add(g);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), new THREE.MeshBasicMaterial({ color: 0x3fa9ff })); hd.rotation.x = -Math.PI / 2; hd.position.z = RC + 0.35; g.add(hd); crownArrows.push(g); }

  // ---------------- Gus ----------------
  const GS = 0.4;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gusLegs = gus.children.filter(o => o.isMesh && o.geometry.type === 'CylinderGeometry' && Math.abs(o.geometry.parameters.radiusTop - 0.04) < 1e-6);
  gusLegs.forEach(l => { l.userData.p0 = l.position.clone(); });
  const resetLegs = () => gusLegs.forEach(l => { l.position.copy(l.userData.p0); l.quaternion.identity(); l.scale.set(1, 1, 1); });

  // ---------------- HUD overlays ----------------
  const hud = [];
  const addHud = (text, ox, oy, a, b, h = 0.95, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color }); hud.push({ s, ox, oy, a, b }); return s; };
  addHud('ALWAYS ON THE MOVE', 0, 0.74, wMove - 0.1, T1(0) + 0.1, 0.85, '#fff4dc');
  addHud('−40 °C', 0, 0.72, wForty - 0.05, T1(1) + 0.1, 1.25, '#cfe9ff');
  addHud('NONSTOP WIND', 0, -0.7, wWind - 0.05, T1(1) + 0.1, 0.9, '#ffffff');
  addHud('BLOWN AWAY', 0, 0.74, wRips + 0.1, T1(3) + 0.1, 0.95, '#ffd2c2');
  addHud('CAN’T MOVE', 0, 0.74, wFollow5 - 0.3, T1(5) + 0.1, 0.95, '#ffd2c2');
  addHud('FOLDING LATTICE', 0, 0.74, wLattice - 0.05, T1(6) + 0.1, 0.95, '#ffe2b8');
  addHud('5 WALLS', 0, 0.74, wFive - 0.05, T1(7) + 0.1, 1.1, '#ffe2b8');
  addHud('CROWN RING', 0, 0.74, wCrown8 - 0.05, T1(8) + 0.1, 1.0, '#ffe2b8');
  addHud('PUSH!', 0, 0.74, wPush - 0.05, T1(9) + 0.1, 1.15, '#ffb0a0');
  addHud('TENSION BAND', 0, 0.74, wBand - 0.05, T1(10) + 0.1, 0.95, '#ffc890');
  addHud('WOOL FELT', 0, 0.74, wFelt - 0.05, wCanvas - 0.1, 1.0, '#fff4dc');
  addHud('WATERPROOF CANVAS', 0, 0.74, wCanvas - 0.05, T1(11) + 0.1, 0.85, '#ffffff');
  addHud('WIND SLIDES AROUND', 0, 0.74, wSlide - 0.3, T1(12) + 0.1, 0.85, '#cfe9ff');
  addHud('STOVE IN THE MIDDLE', 0, 0.74, wStove - 0.05, T1(13) + 0.1, 0.85, '#ffd2a0');
  addHud('LIGHT + AIR', 0, 0.74, wLight - 0.05, wClock - 0.1, 1.0, '#fff0a0');
  addHud('SUN CLOCK', 0, 0.74, wClock - 0.05, T1(14) + 0.1, 1.0, '#ffe08a');
  addHud('WINTER: MORE FELT', 0, 0.74, wWinter + 0.1, wSummer - 0.1, 0.85, '#cfe9ff');
  addHud('SUMMER: ROLL UP', 0, 0.74, wSummer + 0.1, T1(15) + 0.1, 0.85, '#ffe2b8');
  addHud('NO NAILS · NO FOUNDATIONS', 0, 0.74, wNails - 0.05, wHour - 0.15, 0.78, '#fff4dc');
  addHud('3 CAMELS', 0, -0.7, wCamels - 0.1, wHour - 0.15, 0.9, '#ffe2b8');
  addHud('UP IN 1–2 HOURS', 0, 0.74, wHour - 0.05, T1(17) + 0.1, 0.85, '#ffe2b8');
  addHud('4 IN 10 HOUSEHOLDS', 0, 0.74, wTen - 0.3, T1(18) + 0.1, 0.85, '#fff4dc');
  addHud('MONGOLIAN GER', 0, 0.74, T0(19) + 0.5, T1(19) + 0.1, 1.2, '#fff4e0');
  addHud('Mongolia', 0, 0.36, T0(19) + 1.0, T1(19) + 0.1, 0.7, '#ffe2b8');
  const bBrr = kit.bubble(scene, 'Brrr!', [0, 0, 0], 0.55);
  const bWait = kit.bubble(scene, 'Wait!', [0, 0, 0], 0.6);
  const bOw = kit.bubble(scene, 'Ow!', [0, 0, 0], 0.32);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.26);

  // ---------------- per-frame state ----------------
  let curSi = 0;
  const groundCol = new THREE.Color();
  on(t => {
    const si = sidx(t); curSi = si;
    // seasons
    let sk = 0, bk = 0;                         // snow amount, brown amount
    if (si >= 1 && si <= 4) sk = 1;
    if (si === 5) bk = prog(t, wGrass - 0.2, 0.9);
    if (si === 12 || si === 13 || si === 14) sk = 1;
    if (si === 15) sk = 1 - prog(t, wSummer - 0.1, 0.6);
    groundCol.copy(C.green).lerp(C.brown, bk).lerp(C.snow, sk);
    groundMat.color.copy(groundCol); ground.visible = !(si === 13 || si === 14);   // camera inside: the huge ground quad z-fights with the rug
    tuftMat.color.copy(groundCol).multiplyScalar(sk > 0.5 ? 0.92 : 0.82);
    const goldK = prog(t, T0(19) - 0.2, 1.4, ease.inOut);
    setGolden(goldK);
    hemi.intensity = (1.5 - 0.5 * goldK) * (sk > 0.5 && si !== 13 && si !== 14 ? 0.92 : 1);

    // sun focus
    const F = si === 0 ? [-20 + t * 14, 60] : si === 1 ? [BZ.x, BZ.z] : si <= 3 ? [TP.x, TP.z] : si <= 5 ? [HP.x, HP.z] : si === 6 ? [0, 14] : si === 17 ? [12, 4] : [0, 0];
    sun.target.position.set(F[0], 0, F[1]);
    sun.position.set(F[0] + 120 + 120 * goldK, 200 - 140 * goldK, F[1] + 140);
    if (si === 18) { Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160 }); } else { Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 }); }
    sun.shadow.camera.updateProjectionMatrix();

    // --- hook herd ---
    herd.forEach(h => { const vis = si === 0; h.g.visible = vis; if (!vis) return; h.g.position.set(h.x0 + h.v * t, 0, h.z); h.g.rotation.y = 0; h.g.userData.run(t, 1, h.ph); });
    flock.forEach(f => { const vis = si === 0; f.g.visible = vis; if (!vis) return; f.g.position.set(f.x0 + f.v * t, 0, f.z); f.g.userData.run(t, 1, f.ph); });
    dust.visible = si === 0;
    if (si === 0) dust.userData.update(t, (i, tt) => { const h = herd[i % herd.length]; const age = ((tt * 1.6 + i * 0.37) % 1); const x = h.x0 + h.v * (tt - age * 0.6) - 0.8; return [x, 0.15 + age * 0.6, h.z + Math.sin(i) * 0.4, 0.25 + age * 0.5]; });

    // --- blizzard herder ---
    const bzOn = si === 1;
    bzHerder.visible = bzHorse.visible = bzOn; bzSheep.forEach(s => (s.visible = bzOn));
    if (bzOn) {
      const dx = (t - T0(1)) * 1.1;
      bzHerder.position.set(BZ.x + dx, 0, BZ.z); bzHerder.userData.walk(t * 0.8); bzHerder.userData.body.rotation.z = -0.3; bzHerder.rotation.y = 0;
      bzHerder.userData.arms[0].rotation.z = -0.9; bzHerder.userData.arms[0].rotation.x = 0.4;
      bzHorse.position.set(BZ.x - 1.7 + dx, 0, BZ.z - 0.5); bzHorse.userData.walk(t, 0.5);
      bzSheep.forEach((s, k) => { s.position.x = BZ.x - 4 - (k % 4) * 1.2 + dx; s.userData.run(t * 0.4, 0.6, k); });
    }

    // --- tent ---
    const tentOn = si === 2 || si === 3;
    tent.visible = tentOn; family.forEach(p => (p.visible = tentOn)); mallet.visible = si === 2;
    if (tentOn) {
      const up = si === 2 ? prog(t, T0(2) + 0.35, 0.9, ease.back) : 1;
      tent.scale.set(1, Math.max(0.01, up), 1);
      let flapA = 0, fly = 0;
      if (si === 3) {
        flapA = prog(t, T0(3), 0.6) * (Math.sin(t * 23) * 0.22 + Math.sin(t * 37) * 0.1);
        fly = prog(t, wRips - 0.05, 1.6, ease.in);
      } else flapA = Math.sin(t * 6) * 0.03;
      tentL.rotation.x = 0.98 + flapA; tentR.rotation.x = -0.98 + flapA * 0.8;
      clothL.rotation.z = flapA * 0.5; clothR.rotation.z = -flapA * 0.6;
      tent.position.set(TP.x + fly * 26, fly * 9 + Math.sin(fly * 9) * fly * 1.5, TP.z - fly * 4);
      tent.rotation.set(fly * 3.4, fly * 1.2, fly * 5.0);
      tentPoles.forEach(p => (p.visible = fly < 0.05));
      family.forEach((p, k) => {
        p.userData.walk(0, false);
        const shiver = si === 3 && t > wRips ? Math.sin(t * 40 + k) * 0.05 : 0;
        p.position.x = TP.x - 3.6 + k * 1.1 + shiver; p.userData.body.rotation.z = si === 3 && t > wCold - 0.3 ? -0.25 : 0;
        p.userData.arms.forEach((a, i) => (a.rotation.x = si === 3 && t > wCold - 0.3 ? (i ? -1 : 1) * 1.1 : 0));
        if (si === 2 && k === 0) { p.userData.arms[0].rotation.z = -1.2 + Math.abs(Math.sin(t * 9)) * 1.0; }
      });
      if (si === 2) { const a = family[0].userData.arms[0]; mallet.position.set(TP.x - 3.6 + 0.35, 0.65 + Math.abs(Math.sin(t * 9)) * 0.4, TP.z + 1.6 + 0.24); }
    }

    // --- hut ---
    const hutOn = si === 4 || si === 5;
    hut.visible = hutOn; hutHerder.visible = hutOn; hutHerd.forEach(h => (h.g.visible = hutOn));
    if (hutOn) {
      logs.forEach(l => { const a = T0(4) + 0.15 + l.idx * 0.045; const k = si > 4 ? 1 : prog(t, a, 0.3, ease.out); l.m.visible = si > 4 || t > a; l.m.position.y = l.y + (1 - k) * 3; });
      const rk = si > 4 ? 1 : prog(t, T0(4) + 0.15 + 36 * 0.045, 0.4, ease.back);
      hutRoof.visible = rk > 0.01; hutRoof.scale.setScalar(Math.max(0.01, rk));
      hutChim.visible = hutDoor.visible = rk > 0.5;
      hutHerder.rotation.y = si === 5 ? Math.PI : -Math.PI / 2;
      hutHerder.userData.walk(t, false);
      hutHerder.userData.arms[0].rotation.z = si === 5 && t > wFollow5 - 0.5 ? -2.4 + Math.sin(t * 12) * 0.3 : 0;
      hutHerd.forEach((h, k) => {
        const go = si === 5 ? Math.max(0, t - (T0(5) + 0.3)) : 0;
        h.g.position.set(h.x0 + 2 + go * 3.2, 0, h.z + go * 0.6); h.g.rotation.y = 0;
        if (go > 0) { if (h.g.userData.walk) h.g.userData.walk(t, h.ph); else h.g.userData.run(t * 0.5, 0.6, h.ph); }
        else if (h.g.userData.walk) h.g.userData.walk(0); else h.g.userData.run(0, 0);
      });
    }
    hutSmoke.visible = hutOn && t > T0(4) + 2.0;
    hutSmoke.userData.update(t, (i, tt) => { const f = ((tt * 0.4 + i / 18) % 1); return [HP.x - 1.4 + f * 1.2, 4.3 + f * 3, HP.z - 0.6 + Math.sin(i + tt) * 0.2, 0.2 + f * 0.6]; });

    // --- main ger state per beat ---
    const st = ger.st;
    const gerOn = si >= 7 && si !== 17 || (si === 17);
    ger.group.visible = si >= 7;
    for (let p = 0; p < 5; p++) st.rise[p] = si < 7 ? 0 : si === 7 ? prog(t, wFive - 0.1 + p * 0.38, 0.55, ease.out) : 1;
    st.door = si < 7 ? 0 : si === 7 ? popK(t, wDoor - 0.15, 0.35) : 1;
    st.crown = si < 8 ? 0 : si === 8 ? prog(t, T0(8) + 0.05, 0.8, ease.out) : 1;
    st.posts = st.crown;
    st.poles = si < 8 ? 0 : si === 8 ? prog(t, wPoles - 0.1, Math.max(1.2, T1(8) - wPoles - 0.2), ease.linear) : 1;
    st.bulge = si === 9 ? prog(t, wPush, 0.9, ease.out) : si === 10 ? 1 - prog(t, wBand + 0.4, 0.8, ease.inOut) : 0;
    st.wob = si === 9 ? Math.sin(t * 18) * prog(t, wShove - 0.3, 0.4) : 0;
    st.band = si < 10 ? 0 : si === 10 ? prog(t, wBand - 0.2, 0.9, ease.linear) : 1;
    st.bandGlow = si === 10 ? 1.4 * Math.max(0, Math.sin(clamp((t - wBand - 0.6) / 1.6) * Math.PI)) : 0;
    st.felt = si < 11 ? 0 : si === 11 ? prog(t, wFelt - 0.3, 1.0, ease.linear) : 1;
    st.canvas = si < 11 ? 0 : si === 11 ? (t > wCanvas - 0.25 ? 1 : 0) : 1;
    st.canvasDrop = si === 11 ? 1 - prog(t, wCanvas - 0.25, 0.7, ease.out) : 0;
    st.deco = 1;
    st.extra = si === 15 ? prog(t, wWinter + 0.2, 0.9, ease.out) * (1 - prog(t, wSummer, 0.4)) : 0;
    st.roll = si === 15 ? prog(t, wRoll - 0.2, 0.8, ease.inOut) : 0;
    st.flap = si === 14 ? prog(t, T0(14) + 0.1, 0.8, ease.out) : 0;
    st.interior = si >= 11;
    st.fire = si === 13 || si === 14 ? (prog(t, wStove - 0.4, 0.5) * 0.9 + Math.sin(t * 17) * 0.12) : 0;
    ger.fireWin.material.color.setRGB(1, 0.5 + 0.1 * Math.sin(t * 19), 0.15);
    // packing (S17): parts collapse in reverse order
    if (si === 17) {
      const pk = prog(t, T0(17) + 0.1, 2.0, ease.linear);
      st.canvas = pk < 0.2 ? 1 : 0; st.felt = clamp(1 - (pk - 0.15) / 0.25); st.canvasDrop = pk < 0.2 ? pk / 0.2 * 0.6 : 0;
      st.band = clamp(1 - (pk - 0.35) / 0.15); st.poles = clamp(1 - (pk - 0.45) / 0.25); st.crown = clamp(1 - (pk - 0.65) / 0.2); st.posts = st.crown;
      for (let p = 0; p < 5; p++) st.rise[p] = clamp(1 - (pk - 0.7 - p * 0.05) / 0.12);
      st.door = clamp(1 - (pk - 0.9) / 0.1); st.interior = pk < 0.3; st.flap = 0;
    }
    ger.apply();
    ger.group.visible = si >= 7 && !(si === 17 && t > T0(17) + 2.2);

    // builders (S7-S11)
    builders.forEach((b, k) => {
      b.visible = si >= 7 && si <= 8; if (!b.visible) return;
      const a = Math.PI + (k - 1) * 0.95 + (t - T0(7)) * 0.12 * (k % 2 ? -1 : 1), r = R + 1.0 + (k % 2) * 0.4;
      b.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); b.rotation.y = a + Math.PI / 2 * (k % 2 ? 1 : -1); b.userData.walk(t, true, k);
      b.userData.arms.forEach((ar, i) => (ar.rotation.z = (si === 8 || si === 11) ? -2.2 + Math.sin(t * 6 + k + i) * 0.3 : ar.rotation.z));
    });
    campHorses.forEach((h, k) => { h.visible = si >= 7 && si !== 13 && si !== 14 && si !== 17; h.userData.walk(t * 0.3, k); });
    cart.visible = si >= 7 && si !== 17 && si !== 13 && si !== 14;

    // arrows
    arrows.forEach((a, k) => { a.visible = si === 9 && t > wPush; const kk = popK(t, wPush + k * 0.04, 0.3); a.scale.setScalar(Math.max(0.01, kk * (1 + 0.15 * Math.sin(t * 12 + k)))); a.position.y = HW + 0.1; const aa = a.rotation.y; const rr = R + 0.4 + st.bulge * 0.5; a.position.x = Math.sin(aa) * rr; a.position.z = Math.cos(aa) * rr; });
    crownArrows.forEach((a, k) => { a.visible = si === 10 && t > wSpread - 1.4; a.position.y = HC + 0.25; const kk = popK(t, wSpread - 1.4, 0.3); a.scale.setScalar(Math.max(0.01, kk)); a.children[0].position.z = RC + 0.45 - 0.12 * Math.abs(Math.sin(t * 7)); });

    // lattice demo (S6)
    const demoOn = si === 6;
    demo.group.visible = demoOn; demoHerder.visible = demoOn;
    if (demoOn) {
      const th = lerp(0.07, Math.PI / 4, prog(t, wLattice - 0.3, Math.max(1.2, wOpens - wLattice + 0.9), ease.inOut));
      const r = demo.set(th);
      demoHerder.position.set(-2.2 + r.width + 0.3, 0, 15.6); demoHerder.rotation.y = Math.PI; demoHerder.userData.walk(t, th < Math.PI / 4 - 0.01);
      demoHerder.userData.arms.forEach(a => (a.rotation.z = 1.3));
    }
    // spare lattice + Gus gag (S16)
    const spareOn = si === 16;
    spare.group.visible = spareOn; spareHerder.visible = spareOn;
    let spR = null;
    if (spareOn) {
      const th = lerp(0.1, 0.78, prog(t, wOpens16 - 0.35, 1.0, ease.inOut));
      spR = spare.set(th);
      const ex = spR.width + 0.3; const c = Math.cos(-0.35), s_ = Math.sin(-0.35);
      spareHerder.position.set(3.2 + ex * c - 0.45 * s_, 0, 4.6 - ex * s_ - 0.45 * c); spareHerder.rotation.y = Math.PI - 0.35; spareHerder.userData.walk(t, th > 0.11 && th < 0.77);
      spareHerder.userData.arms.forEach(a => (a.rotation.z = 1.3));
    }

    // camp ger + caravan (S17)
    const camOn = si === 17;
    camels.forEach(c => (c.visible = camOn)); caravanLead.visible = camOn;
    camp.group.visible = camOn;
    if (camOn) {
      const walk = prog(t, T0(17) + 1.8, 2.8, ease.inOut);
      camels.forEach((c, k) => {
        const x = lerp(-1.5 - k * 2.6, NC.x - 6 - k * 2.6, walk), z = 6.8 + k * 0.5;
        c.position.set(x, 0, z); c.rotation.y = 0; c.userData.walk(t * (walk > 0 && walk < 1 ? 2.2 : 0.4), k, 1);
      });
      caravanLead.position.set(lerp(1.0, NC.x - 3.5, walk), 0, 7.2); caravanLead.rotation.y = 0; caravanLead.userData.walk(t * 1.6, walk > 0 && walk < 1);
      bundles.forEach(b => { const a = T0(17) + 0.5 + b.k * 0.25 + b.b * 0.12; kit.popScale(b.m, popK(t, a, 0.3)); });
      const ck = prog(t, wHour - 1.4, 1.6, ease.linear), cs = camp.st;
      for (let p = 0; p < 5; p++) cs.rise[p] = clamp(ck / 0.25 - p * 0.15);
      cs.door = clamp((ck - 0.2) / 0.1); cs.crown = clamp((ck - 0.3) / 0.12); cs.posts = cs.crown; cs.poles = clamp((ck - 0.35) / 0.2); cs.band = clamp((ck - 0.5) / 0.1);
      cs.felt = clamp((ck - 0.6) / 0.15); cs.canvas = ck > 0.8 ? 1 : 0; cs.canvasDrop = ck > 0.8 ? 1 - clamp((ck - 0.8) / 0.15) : 0; cs.flap = 0;
      camp.apply();
    }

    // valley (S18)
    valley.visible = si === 18;
    if (si === 18) {
      valSheep.forEach(v => { const x = v.x0 + ((t * 0.9 + v.ph * 0.13) % 6); v.g.position.set(x, 0, v.z0 + Math.sin(t + v.ph) * 0.2); v.g.userData.run(t * 0.5, 0.5, v.ph); });
      valHorses.forEach(v => { v.g.position.set(v.x0 + (t - T0(18)) * 6, 0, v.z0); v.g.userData.run(t, 1, v.ph); });
    }
    valSmoke.visible = si === 18;
    if (si === 18) valSmoke.userData.update(t, (i, tt) => { const v = VAL[i % 20]; const f = ((tt * 0.35 + i / 60 * 3) % 1); return [v.x + f * 1.5, (HC + 0.6) * v.s + f * 4, v.z - f * 0.5, 0.3 + f * 0.8]; });

    // chimney smoke from the main ger
    const chimOn = (si >= 13 && si <= 16) || si === 18 || si >= 19;
    chimSmoke.visible = chimOn;
    if (chimOn) chimSmoke.userData.update(t, (i, tt) => { const f = ((tt * 0.4 + i / 30) % 1); if (si === 13 && tt < wChimney - 0.3 + f * 2) return null; return [-0.12 + f * 1.6 + Math.sin(i * 3 + tt) * 0.12, HC + 0.8 + f * 3.4, -0.05 - f * 0.5, 0.12 + f * 0.5]; });

    // sunbeam (S14): sweeps around the floor like a clock hand
    const beamOn = si === 14 && t > wLight - 0.2;
    beam.visible = patch.visible = beamOn;
    if (beamOn) {
      const ang = lerp(-1.4, 1.6, prog(t, wLight - 0.2, T1(14) - wLight + 0.2, ease.linear));
      const px = Math.sin(ang) * 1.6, pz = Math.cos(ang) * 1.6;
      const top = new THREE.Vector3(0, HC, 0), bot = new THREE.Vector3(px, 0.1, pz);
      beam.position.copy(top).add(bot).multiplyScalar(0.5); beam.scale.set(1, top.distanceTo(bot), 1);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
      patch.position.copy(bot); patch.scale.set(1.25, 1, 1); patch.rotation.z = -ang;
      beamMat.opacity = 0.2 + 0.04 * Math.sin(t * 3);
    }

    // speech bubbles in the world
    kit.popScale(bBrr, si === 3 && t > wCold ? popK(t, wCold, 0.3) : 0); bBrr.position.set(TP.x - 2.6, 2.2, TP.z + 1.8);
    kit.popScale(bWait, si === 5 && t > wFollow5 - 0.3 ? popK(t, wFollow5 - 0.3, 0.3) : 0); bWait.position.set(HP.x + 1.9, 2.1, HP.z + 3.3);

    // --- Gus ---
    gus.visible = false; resetLegs(); gus.rotation.set(0, 0, 0);
    kit.popScale(bOw, 0); kit.popScale(bNext, 0);
    if (si === 16 && spR) {
      gus.visible = true;
      // feet on the tops of two laths; as the lattice opens the feet slide apart
      const ua = 3 * spR.s + spR.w, ub = 6 * spR.s + spR.w, h = spR.height;
      const land = prog(t, T0(16) - 0.05, 0.9, ease.out);
      spare.group.updateMatrixWorld(); const m = spare.group.matrixWorld;
      const A = new THREE.Vector3(ua, h, 0).applyMatrix4(m), B = new THREE.Vector3(ub, h, 0).applyMatrix4(m);
      const mid = A.clone().add(B).multiplyScalar(0.5), sep = A.distanceTo(B);
      const spread = clamp((sep - 0.25) / 1.0);
      gus.rotation.y = -Math.PI / 2 - 0.35;                       // faces the camera; legs (local z) run along the lattice
      const sink = spread * 0.16;
      gus.position.set(mid.x + lerp(-1.8, 0, land), mid.y + lerp(1.6, 0, land) + (0.02 - sink * 0.3), mid.z + lerp(1.0, 0, land));
      gus.userData.flap(t, land < 0.97 || (t > wLegs - 0.2 && t < wLegs + 0.5));
      // stretch legs from hips to the feet (local coords: legs along local z)
      if (land > 0.97) {
        const halfSepL = (sep / 2) / GS, footY = (mid.y - gus.position.y) / GS;
        gusLegs.forEach(l => {
          const sgn = Math.sign(l.userData.p0.z);
          const hip = new THREE.Vector3(0.05, 0.3, 0.15 * sgn), foot = new THREE.Vector3(0.05, footY, halfSepL * sgn);
          const len = hip.distanceTo(foot);
          l.position.copy(hip).add(foot).multiplyScalar(0.5);
          l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hip.clone().sub(foot).normalize());
          l.scale.set(1.6, len / 0.3, 1.6);
        });
        gus.rotation.z = Math.sin(t * 30) * 0.05 * spread;
      }
      kit.popScale(bOw, t > wLegs - 0.25 ? popK(t, wLegs - 0.25, 0.3) : 0);
      bOw.position.set(mid.x + 0.25, mid.y + 0.75, mid.z + 0.1);
    }
    if (si === 20) {
      gus.visible = true;
      const k = prog(t, T0(20) - 0.05, 0.7, ease.out);
      gus.position.set(GF.x + lerp(-1.5, 0, k), GF.y + lerp(1.2, 0, k), GF.z + lerp(0.6, 0, k));
      gus.rotation.set(0, GF_ROT + Math.sin(t * 2.6) * 0.14, 0);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y = GF.y + Math.abs(Math.sin(t * 3.4)) * 0.01;
      kit.popScale(bNext, t > T0(20) + 0.5 ? popK(t, T0(20) + 0.5, 0.3) : 0);
    }
  });
  const GF = new THREE.Vector3(1.6, 0.5, 4.6), GF_ROT = -0.3;
  const stool = new THREE.Group(); stool.position.set(1.6, 0, 4.6); stool.rotation.y = 0.3; scene.add(stool);
  kit.box(stool, [0.75, 0.42, 0.55], 0xd9772e, [0, 0, 0]); kit.box(stool, [0.8, 0.08, 0.6], 0xb85a22, [0, 0.42, 0]); kit.box(stool, [0.5, 0.18, 0.02], 0x2f6fb0, [0, 0.12, 0.28]);
  on(t => (stool.visible = curSi >= 11 && curSi !== 13 && curSi !== 14 && curSi !== 17));

  // ---------------- camera ----------------
  const snowCfg = () => {
    const si = curSi;
    if (si === 1) return [9, 1.2, [-12, -2.5, 2]];
    if (si === 2) return [12, 1.0, [-2, -1.4, 0.3]];
    if (si === 3) return [10, 1.2, [-14, -2.0, 1.0]];
    if (si === 4) return [12, 1.0, [-1.5, -1.3, 0.3]];
    if (si === 12) return [12, 1.2, [-12, -1.6, 0]];
    if (si === 15) return [12, 1.0, [-1.5, -1.2, 0.3]];
    return null;
  };
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    const cfg = snowCfg();
    const snowOn = !!cfg && !(curSi === 15 && t > wSummer);
    snow.visible = snowOn;
    if (snowOn) { const c = new THREE.Vector3(); cam.getWorldDirection(c); c.multiplyScalar(5).add(cam.position); snow.userData.update(t, c, cfg[0], cfg[1], cfg[2], 0.5); }
    // wind streaks
    const si = curSi;
    const stOn = si === 1 || si === 3 || si === 12 || (si === 15 && t > wRoll - 0.1);
    streaks.visible = stOn;
    if (stOn) {
      if (si === 12 || si === 15) {
        setStreaks(i => {
          const lane = (i % 30) / 29 * 2 - 1, layer = Math.floor(i / 30);
          const z0 = lane * (R + 2.2), y = si === 15 ? 0.25 + (i % 4) * 0.12 : 0.3 + layer * 1.05 + (i % 3) * 0.12;
          const sp = si === 15 ? 3 : 7, u = ((t * sp * 0.08 + i * 0.137) % 1), x = lerp(-14, 14, u);
          let z = z0;
          if (si === 12) { const rr = R + 0.6 + (y > HW ? -(y - HW) * 0.9 : 0); const push = Math.max(0, rr - Math.abs(z0)) * Math.exp(-(x * x) / (rr * rr * 1.1)); z = z0 + Math.sign(z0 || 0.01) * push; }
          else { if (Math.abs(z0) > R + 0.5) return null; }
          const dz = si === 12 ? (-2 * x / (R * R * 1.1)) * (z - z0) : 0;
          return [x, y, z, -Math.atan(dz), 0.9];
        });
      } else {
        const c = new THREE.Vector3(); cam.getWorldDirection(c); c.multiplyScalar(6).add(cam.position);
        setStreaks(i => { const u = ((t * 1.6 + i * 0.173) % 1); return [c.x + 9 - u * 18, c.y - 2 + ((i * 0.37) % 1) * 4.5, c.z - 4 + ((i * 0.61) % 1) * 8, 0, 1.4]; });
      }
    }
  });
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const orbit = (c, a, r, y) => [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];

  // S0 hook: fast low run alongside the galloping herd, grass whipping past
  dir.follow(0, (t, u) => { const x = -26 + t * 14.2; return { pos: [x, 1.25 + Math.sin(t * 7) * 0.06, 61.8], look: [x + 7, 1.0, 55.5] }; });
  // S1 blizzard: herder leaning into the wind
  dir.follow(T0(1), (t, u) => { const dx = (t - T0(1)) * 1.1; return { pos: seg([BZ.x + 7 + dx, 1.4, BZ.z + 5.5], [BZ.x + 3.2 + dx, 1.1, BZ.z + 3.6], u), look: [BZ.x - 1 + dx, 1.0, BZ.z] }; });
  // S2-S3 tent pitched, then torn away
  dir.follow(T0(2), (t, u) => {
    const k = clamp((t - T0(2)) / (T1(3) - T0(2)));
    const k2 = clamp((t - T0(2)) / (T1(2) - T0(2)));
    const a = t < T0(3) ? lerp(2.5, 1.35, k2) : lerp(1.3, 0.85, ease.inOut(clamp((t - T0(3)) / (T1(3) - T0(3)))));
    const r = t < T0(3) ? lerp(7.0, 5.0, k2) : lerp(6.6, 6.0, k), y = t < T0(3) ? lerp(3.0, 1.5, k2) : lerp(2.4, 1.9, k);
    const fly = prog(t, wRips, 1.6, ease.in);
    return { pos: orbit([TP.x - 1.2, 0, TP.z], a, r, y), look: [TP.x - 1.2 - fly * 1.0, 1.0 + fly * 0.8, TP.z + 0.6 + fly * 0.6] };
  });
  // S4-S5 the log hut rises, then the herd leaves it behind
  dir.follow(T0(4), (t, u) => {
    const k = clamp((t - T0(4)) / (T1(5) - T0(4)));
    if (t < T0(5)) { const a = lerp(-0.9, -0.1, k * 2); return { pos: orbit([HP.x, 0, HP.z], a, 9.5, 4.0), look: [HP.x, 1.6, HP.z] }; }
    const v = clamp((t - T0(5)) / (T1(5) - T0(5)));
    return { pos: [HP.x - 6 + v * 2.5, 3.0 - v * 0.6, HP.z + 13 - v * 1.0], look: [HP.x + 2.5 + v * 3.5, 1.2, HP.z + 2.5] };
  });
  // S6 the lattice opens like a gate
  dir.follow(T0(6), (t, u) => ({ pos: seg([-3.2, 1.7, 20.6], [1.6, 1.45, 20.3], ease.inOut(u)), look: seg([-1.4, 1.1, 16], [0.6, 0.95, 16], ease.inOut(u)) }));
  // S7 five walls stand into a ring
  dir.follow(T0(7), (t, u) => ({ pos: orbit([0, 0, 0], lerp(0.6, -0.4, u), lerp(8.5, 7.0, u), lerp(4.8, 3.6, u)), look: [0, 0.8, 0] }));
  // S8 crown up, poles slot in (from low inside the door, looking up)
  dir.follow(T0(8), (t, u) => ({ pos: orbit([0, 0, 0], lerp(-0.5, 0.5, u), lerp(5.6, 4.4, u), lerp(2.0, 2.6, u)), look: [0, lerp(2.0, 2.4, u), 0] }));
  // S9-S10 walls bulge, the band ties them back (orbit around the wall top)
  dir.follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (T1(10) - T0(9))); return { pos: orbit([0, 0, 0], lerp(1.2, -0.5, ease.inOut(k)), lerp(7.4, 6.6, k), lerp(4.4, 3.7, k)), look: [0, lerp(1.7, 1.9, k), 0] }; });
  // S11 felt wraps, canvas drops
  dir.follow(T0(11), (t, u) => ({ pos: orbit([0, 0, 0], lerp(-0.8, 0.15, u), lerp(9.0, 7.0, u), lerp(3.0, 2.4, u)), look: [0, 1.5, 0] }));
  // S12 wind slides around (from the side, streaks curving round)
  dir.follow(T0(12), (t, u) => ({ pos: seg([-9, 5.2, 8.5], [-4.5, 3.6, 8.0], u), look: seg([0.5, 0.8, 0], [1.5, 1.0, 0], u) }));
  // S13-S14 interior: stove + chimney, then the sunbeam sweeping round
  dir.follow(T0(13), (t, u) => {
    const k = clamp((t - T0(13)) / (T1(14) - T0(13)));
    if (t < T0(14)) { const v = clamp((t - T0(13)) / (T1(13) - T0(13))); const a = lerp(0.35, -0.35, v); return { pos: [Math.sin(a) * 2.3, lerp(1.05, 1.35, v), Math.cos(a) * 2.3], look: [0, lerp(0.7, 2.2, ease.inOut(v)), 0] }; }
    const v = clamp((t - T0(14)) / (T1(14) - T0(14))); const a = lerp(2.6, 3.6, v);
    return { pos: [Math.sin(a) * 2.45, lerp(1.9, 1.6, v), Math.cos(a) * 2.45], look: [0, lerp(1.6, 0.5, ease.inOut(clamp(v * 1.6))), 0] };
  });
  // S15 seasons: felt layers stack on, then the skirt rolls up
  dir.follow(T0(15), (t, u) => ({ pos: orbit([0, 0, 0], lerp(0.75, -0.15, u), lerp(7.6, 6.2, u), lerp(2.2, 1.3, u)), look: [0, lerp(1.3, 0.9, u), 0] }));
  // S16 Gus on the spare lattice: close, front three-quarter
  const gusMid = new THREE.Vector3(4.2, 1.9, 4.6);
  on(t => { if (curSi === 16 && gus.visible) gusMid.copy(gus.position); });
  dir.follow(T0(16), (t, u) => { const a = lerp(-0.5, -0.2, u), r = lerp(3.6, 2.7, u); const m = gusMid; return { pos: [m.x + Math.sin(a) * r, m.y + lerp(0.5, 0.25, u), m.z + Math.cos(a) * r], look: [m.x, m.y - 0.05, m.z] }; });
  // S17 pack up onto three camels, walk, the new camp goes up
  dir.follow(T0(17), (t, u) => { const walk = prog(t, T0(17) + 1.8, 2.8, ease.inOut); const mid = lerp(-4.1, NC.x - 8.6, walk); const lk = lerp(mid + 2.2, NC.x - 3.5, prog(t, wHour - 1.8, 1.4)); return { pos: [lk - 1.0 + (t - T0(17)) * 0.3, lerp(3.2, 3.6, u), lerp(12.5, 16.0, u)], look: [lk, 1.4, lerp(3.5, 4.5, u)] }; });
  // S18 high fly over the valley of gers
  dir.follow(T0(18), (t, u) => ({ pos: seg([-34, 15, 44], [-9, 7.5, 21], ease.inOut(u)), look: seg([4, 0, -6], [0, 1.5, 0], u) }));
  // S19 golden hero orbit
  dir.follow(T0(19), (t, u) => { const a = lerp(-0.9, 0.3, u), r = lerp(13, 8.2, u); return { pos: [Math.sin(a) * r, lerp(5.5, 2.4, u), Math.cos(a) * r], look: [0, lerp(1.8, 1.7, u), 0] }; });
  // S20 Gus by the door, camera gliding in alongside him
  const gc = GF.clone().add(new THREE.Vector3(0, 0.6 * GS, 0));
  dir.follow(T0(20), (t, u) => {
    const d = lerp(4.6, 3.5, u), a = lerp(1.15, 0.15, u);
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.65, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.02, -0.46) };
  });
  // "Next?" bubble beside Gus's head, placed after the camera moves each frame
  const baseApply = dir.apply.bind(dir);
  dir.apply = t => {
    const i = baseApply(t);
    if (curSi === 20) {
      const head = new THREE.Vector3(0.68, 1.25, 0).multiplyScalar(GS).applyEuler(gus.rotation).add(gus.position);
      const rgt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      bNext.position.copy(head).addScaledVector(rgt, 0.22).addScaledVector(up, -0.06);
    }
    return i;
  };

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wMove, wForty, wRips, wFollow5, wOpens, wFive, wPush, wFix, wCanvas, wSlide, wStove, wClock, wLegs, wCamels, wHour, wTen, T0(19) + 0.5].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wRips, type: 'whoosh' }, { t: wCold, type: 'pop' }, { t: wFollow5 - 0.3, type: 'pop' }, { t: wDoor - 0.15, type: 'thud' }, { t: wBand + 0.6, type: 'ding' },
    { t: wCanvas, type: 'thud' }, { t: wLegs - 0.25, type: 'pop' }, { t: wHour, type: 'ding' }, { t: T0(19) + 0.5, type: 'ding' }, { t: T0(20) + 0.5, type: 'pop' });
  for (let p = 0; p < 5; p++) sfx.push({ t: wFive - 0.1 + p * 0.38 + 0.5, type: 'thud' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

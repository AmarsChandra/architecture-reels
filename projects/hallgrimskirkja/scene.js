// Hallgrímskirkja — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, liveLabel, hexPrism, house, statue, church } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- world: Reykjavík on its hill ----------------
  const HY = 10, R0 = 85, R1 = 205;                 // hill height, flat top radius, foot radius
  const hillY = (x, z) => { const r = Math.hypot(x, z); return r < R0 ? HY : r < R1 ? HY * (1 - (r - R0) / (R1 - R0)) : 0; };
  kit.plane(scene, [3200, 1700], 0xcfd3bf, [0, -0.05, 520]);
  kit.water(scene, [3200, 1600], [0, -0.6, -1100]);
  kit.box(scene, [900, 1.6, 14], 0xb9b4aa, [0, -0.9, -306]);                  // harbour edge
  const hill = new THREE.Mesh(new THREE.CylinderGeometry(R0, R1, HY, 48, 1), kit.mat(0xc9ceb8));
  hill.position.y = HY / 2 - 0.02; hill.receiveShadow = true; scene.add(hill);
  kit.box(scene, [70, 0.2, 90], 0xdcd7cc, [0, HY - 0.05, 10]);                // plaza in front of the church
  for (let x = -34; x <= 34; x += 4) { const m = kit.box(scene, [0.35, 0.06, 90], 0xb9b2a5, [x, HY + 0.05, 10]); m.castShadow = false; }
  for (let z = -34; z <= 54; z += 4) { const m = kit.box(scene, [70, 0.06, 0.35], 0xb9b2a5, [0, HY + 0.05, z]); m.castShadow = false; }
  // Esja across the bay
  const rM = rng(3);
  for (let i = 0; i < 9; i++) {
    const h = 110 + rM() * 90, rr = 180 + rM() * 140, x = -900 + i * 230;
    const m = new THREE.Mesh(new THREE.ConeGeometry(rr, h, 6), kit.mat(0x7d8c9c)); m.position.set(x, h / 2 - 2, -1250 - rM() * 120); scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rr * 0.28, h * 0.28, 6), kit.mat(0xf4f6f8)); cap.position.set(x, h - h * 0.14 - 1, m.position.z); scene.add(cap);
  }
  // the street up the hill (x = 0, from the south) as a strip that follows the slope
  const strip = (x0, w, z0, z1, color, dy) => {
    const g = new THREE.PlaneGeometry(w, z1 - z0, 1, 60); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + x0, z = p.getZ(i) + (z0 + z1) / 2; p.setY(i, hillY(x, z) + dy); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, kit.mat(color)); m.position.set(x0, 0, (z0 + z1) / 2); m.position.x = 0;
    g.translate(x0, 0, 0); m.receiveShadow = true; scene.add(m); return m;
  };
  strip(0, 10, 55, 520, 0x55595e, 0.12);
  strip(-6.6, 3, 55, 520, 0xe2ddd3, 0.18); strip(6.6, 3, 55, 520, 0xe2ddd3, 0.18);
  for (let z = 70; z < 520; z += 9) strip(0, 0.35, z, z + 4, 0xf4f1ea, 0.16);   // centre dashes
  kit.box(scene, [900, 0.12, 10], 0x55595e, [0, 0, 245]);                       // cross street
  // houses
  const rH = rng(64), houses = [];
  for (let x = -340; x <= 340; x += 17) for (let z = -290; z <= 380; z += 17) {
    const r = Math.hypot(x, z);
    if (r < R0 + 4) continue;
    if (Math.abs(x) < 14 && z > 0) continue;
    if (Math.abs(z - 245) < 11) continue;
    if (rH() > 0.72) continue;
    const near = Math.abs(x) < 40;
    const hx = x + (rH() - 0.5) * 4, hz = z + (rH() - 0.5) * 4;
    const rot = near ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.floor(rH() * 4) * Math.PI / 2;
    houses.push(house(kit, scene, [hx, hillY(hx, hz) - 0.6, hz], rot, rH));
  }
  // a few downtown blocks to the north (towards the harbour)
  kit.city(scene, [-360, -295, 360, -235], { seed: 9, minH: 5, maxH: 12, cell: 22, fill: 0.7 });
  // cars on the street and the cross street
  const cars = [];
  for (let n = 0; n < 14; n++) {
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ c, lane: n % 2 ? 2.4 : -2.4, v: (n % 2 ? -1 : 1) * (9 + (n % 3) * 2), s0: n * 37, cross: n >= 10 });
  }
  on(t => cars.forEach(o => {
    if (o.cross) { const x = -420 + (((o.s0 * 3 + o.v * 1.4 * t) % 840) + 840) % 840; o.c.position.set(x, 0, 245 + o.lane); o.c.rotation.set(0, o.v > 0 ? 0 : Math.PI, 0); return; }
    const z = 60 + (((o.s0 - o.v * t) % 440) + 440) % 440, y = hillY(o.lane, z);
    const sl = Math.atan2(hillY(o.lane, z - 1) - hillY(o.lane, z + 1), 2);
    o.c.position.set(o.lane, y + 0.1, z); o.c.rotation.set(0, o.v > 0 ? Math.PI / 2 : -Math.PI / 2, 0); o.c.rotateZ(o.v > 0 ? sl : -sl);
  }));
  // pedestrians on the sidewalks and the plaza
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene), x: (n % 2 ? 1 : -1) * (6.2 + (n % 3) * 0.4), z0: 60 + n * 11, v: (n % 3 ? 1.3 : -1.1) });
  on(t => walkers.forEach(w => { const z = 60 + (((w.z0 - 60) - w.v * t) % 440 + 440) % 440; w.p.position.set(w.x, hillY(w.x, z) + 0.15, z); w.p.position.y += Math.abs(Math.sin(t * 8 + w.z0)) * 0.08; }));
  const plazaCrowd = kit.crowd(scene, 70, [-30, 14, 30, 60], HY, 21);
  on(t => plazaCrowd.forEach((p, n) => { const a = t * (0.15 + (n % 4) * 0.05) + n; const r0 = p.userData.r0 ?? (p.userData.r0 = [p.position.x, p.position.z]); p.position.x = r0[0] + Math.sin(a) * 3; p.position.z = r0[1] + Math.cos(a * 0.8) * 2.5; }));
  // boats in the harbour
  const boats = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [11, 2, 3.8], [0xffffff, 0x2f5f8a, 0xc8453b][n % 3], [0, -0.8, 0]);
    kit.box(g, [3.6, 2.6, 3], 0xf4f1ea, [-2, 1.2, 0]);
    kit.box(g, [0.3, 6, 0.3], 0x444444, [2.5, 1.2, 0]);
    const wake = kit.box(g, [16, 0.05, 2.6], 0xe8f4fa, [-13, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, z: -340 - (n % 4) * 12, v: [7, -6, 8, -9, 5, -7, 10, 6, -8][n], x0: n * 95 });
  }
  on(t => boats.forEach(b => { const x = -400 + (((b.x0 + b.v * t) % 800) + 800) % 800; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.z = Math.sin(t * 2 + b.x0) * 0.03; }));
  // gulls circling for life in the sky
  const gulls = [];
  for (let n = 0; n < 7; n++) { const g = kit.pigeon(scene, 1.1); g.traverse(o => o.isMesh && o.material.color && o.material === o.material && 0); gulls.push(g); }
  on(t => gulls.forEach((g, n) => { const a = t * 0.5 + n * 0.9, r = 40 + n * 9; g.position.set(Math.sin(a) * r, HY + 32 + n * 4 + Math.sin(t + n) * 3, Math.cos(a) * r + 10); g.rotation.y = -a; g.userData.flap(t + n); }));

  // ---------------- the naive little church ----------------
  const small = new THREE.Group(); small.position.set(0, HY, 0); scene.add(small);
  kit.box(small, [10, 7, 18], 0xf6f3ec, [0, 0, -4]);
  const sroof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 7.6, 4.2, 4, 1), kit.mat(0xc8453b)); sroof.rotation.y = Math.PI / 4; sroof.scale.set(0.72, 1, 1.55); sroof.position.set(0, 9.1, -4); sroof.castShadow = true; small.add(sroof);
  kit.box(small, [3.6, 12, 3.6], 0xf6f3ec, [0, 0, 6.2]);
  const scap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 6, 4), kit.mat(0xc8453b)); scap.rotation.y = Math.PI / 4; scap.position.set(0, 15, 6.2); scap.castShadow = true; small.add(scap);
  kit.box(small, [0.25, 2, 0.25], 0xf2c14e, [0, 18, 6.2]);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) kit.box(small, [0.2, 2.2, 1.2], 0x4a6378, [s * 5.05, 2.8, -10 + i * 4]);
  kit.box(small, [1.6, 2.6, 0.2], 0x6b4a3a, [0, 0, 8.05]);
  small.visible = false;
  const where = kit.label(scene, '?', [0, HY + 48, 0], 46, { color: '#ffcf3d' }); where.visible = false;

  // ---------------- Hallgrímskirkja ----------------
  const matC = kit.mat(0xe9e6df, { unique: true, roughness: 0.92 });
  const matT = kit.mat(0xe9e6df, { unique: true, roughness: 0.92, transparent: true });
  const CH = church(kit, scene, matC, matT);
  CH.group.position.set(0, HY, 0);
  const TOPY = HY + CH.TOP;
  // stained old skin on the wing columns (rain / cracks beat) and the fresh layer that replaces it
  const skinMat = kit.mat(0x8f8f8a, { unique: true, transparent: true });
  const shells = CH.cols.map(c => {
    const p = c.mesh.position, g = c.mesh.geometry.parameters;
    const m = kit.box(CH.group, [g.width + 0.35, c.h, g.depth + 0.35], 0, [p.x, 0, p.z], { material: skinMat });
    m.visible = false; m.userData = { x: p.x, z: p.z, c }; return m;
  });
  // cracks: zig-zag red rods on the front of the wing columns
  const cracks = [], rC = rng(83);
  const crackMat = kit.mat(0xd33a2a, { unique: true, emissive: 0xd33a2a, emissiveIntensity: 0.4 });
  CH.cols.filter((c, i) => i % 2 === 0).forEach(c => {
    const zf = c.side === 0 ? 1.3 : 0.72;
    let y = 2 + rC() * 6, x = c.mesh.position.x;
    for (let s = 0; s < 4 && y < c.h - 4; s++) {
      const y2 = y + 3 + rC() * 4, x2 = c.mesh.position.x + (rC() - 0.5) * 1.4;
      cracks.push(kit.rod(CH.group, [x, y, zf], [x2, y2, zf], 0.2, 0, { material: crackMat })); y = y2; x = x2;
    }
  });
  cracks.forEach(c => (c.visible = false));
  // rain
  const NR = 1100, rr = rng(7);
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 3, 0.16), kit.mat(0xbfd9ee, { emissive: 0x6f9fc4, emissiveIntensity: 0.4 }), NR);
  const drops = []; for (let i = 0; i < NR; i++) drops.push([(rr() - 0.5) * 110, rr() * 90, -25 + rr() * 85, 30 + rr() * 15]);
  rain.frustumCulled = false; scene.add(rain); rain.visible = false;
  const dO = new THREE.Object3D();
  // scaffolding + crane + coin jar + architect + year counter (construction beats)
  const scaf = new THREE.Group(); scene.add(scaf); scaf.position.set(0, HY, 0);
  const scafMat = kit.mat(0x9a7b52);
  for (let z = -12; z >= -70; z -= 6) for (const s of [1, -1]) for (let y = 0; y < 26; y += 5) {
    kit.box(scaf, [0.3, 5, 0.3], 0, [s * 15, y, z], { material: scafMat });
    kit.box(scaf, [0.25, 0.25, 6], 0, [s * 15, y + 5, z - 3], { material: scafMat });
    kit.box(scaf, [1.6, 0.2, 6], 0x7c6a52, [s * 14.2, y + 5, z - 3]);
  }
  const workers = []; for (let n = 0; n < 12; n++) workers.push(kit.person(scaf, [(n % 2 ? 1 : -1) * 14.2, 5 + (n % 5) * 5 + 0.2, -15 - n * 4.5]));
  scaf.visible = false;
  const cr = kit.crane(scene, [30, -40], HY + 62, 46); cr.group.position.y = HY; cr.group.visible = false;
  const crLoad = kit.box(scene, [6, 2, 6], 0xb9b3a7, [0, 0, 0], { center: true }); crLoad.visible = false;
  const jar = new THREE.Group(); jar.position.set(-26, HY, 30); scene.add(jar);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 7, 20, 1, true), kit.mat(0xcfe8f5, { unique: true, transparent: true, opacity: 0.35, roughness: 0.1 }));
  glass.material.side = THREE.DoubleSide; glass.position.y = 3.5; jar.add(glass);
  kit.box(jar, [6.2, 0.3, 6.2], 0x8a6a4a, [0, 0, 0]);
  const coins = []; for (let n = 0; n < 26; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.22, 14), kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.35 })); c.castShadow = true; jar.add(c); coins.push(c); }
  const lblKr = kit.label(scene, 'BUILD FUND', [-26, HY + 9.5, 30], 2.2); lblKr.visible = false;
  jar.visible = false;
  const archi = kit.person(scene, [16, HY, 26], 1.25); archi.visible = false;
  const hat = kit.box(archi, [0.7, 0.35, 0.7], 0x222222, [0, 1.68, 0]);
  const arm = kit.box(archi, [0.18, 0.9, 0.18], P.person, [0.35, 1.0, 0]);
  const bye = kit.bubble(scene, 'Finish it!', [16, HY + 4.6, 26], 2.6); bye.visible = false;
  const years = liveLabel(scene, [0, TOPY + 10, -30], 12, { maxChars: 5 }); years.visible = false;
  // dimension rod + labels
  const dimRod = kit.rod(scene, [-34, HY, 0], [-34, TOPY, 0], 0.5, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 }); dimRod.visible = false;
  const lblH = kit.label(scene, '74.5 m', [-42, TOPY - 8, 0], 7, { color: '#ffcf3d' }); lblH.visible = false;
  const lblTall = kit.label(scene, "ICELAND'S TALLEST CHURCH", [0, TOPY + 11, 0], 7.5); lblTall.visible = false;
  const lbl150 = kit.label(scene, '150 mm', [-18, HY + 30, 8], 5, { color: '#ffcf3d' }); lbl150.visible = false;
  const sweep = kit.box(CH.group, [62, 1.2, 9], 0xffffff, [0, 0, -1.8], { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, opacity: 0.7 }); sweep.visible = false;
  // elevator + lookout + bells (x-ray beat)
  const lift = kit.box(CH.group, [2.6, 3, 2.6], 0xf2c14e, [0, 0, -4.5], { unique: true, emissive: 0xffa400, emissiveIntensity: 0.4 });
  const shaftM = kit.box(CH.group, [3.2, 52, 3.2], 0x5a6068, [0, 0, -4.5], { unique: true, transparent: true, opacity: 0.3 });
  lift.visible = shaftM.visible = false;
  const deckPeople = []; for (let n = 0; n < 6; n++) deckPeople.push(kit.person(CH.group, [-3 + (n % 3) * 3, 52.2, -2 - Math.floor(n / 3) * 4.5], 0.9));
  deckPeople.forEach(p => (p.visible = false));
  const bells = [];
  for (let n = 0; n < 29; n++) {
    const sz = n < 3 ? 1.3 - n * 0.15 : 0.45 + (29 - n) / 29 * 0.4;
    const piv = new THREE.Group(); const row = n < 3 ? 0 : 1 + Math.floor((n - 3) / 9);
    piv.position.set(n < 3 ? (n - 1) * 2.4 : (((n - 3) % 9) - 4) * 0.85, 56.4 + row * 1.6 + (n < 3 ? 0 : 0.5), -4.5 + (n < 3 ? 0 : (row - 2) * 1.1));
    const b = new THREE.Mesh(new THREE.CylinderGeometry(sz * 0.45, sz, sz * 1.3, 10, 1, true), kit.mat(0xd9a441, { metalness: 0.55, roughness: 0.35 }));
    b.material.side = THREE.DoubleSide; b.position.y = -sz * 0.7; piv.add(b); CH.group.add(piv); bells.push(piv); piv.visible = false;
  }
  const lblBells = kit.label(scene, '29 BELLS', [14, TOPY - 13, -4.5], 4); lblBells.visible = false;
  const lblLook = kit.label(scene, 'LOOKOUT', [-13, HY + 50, 0], 3.6); lblLook.visible = false;
  // Leif Erikson out front
  const leif = statue(kit, scene, [0, HY, 46]);
  const lblLeif = kit.label(scene, 'LEIF ERIKSON', [0, HY + 20, 46], 3.4); lblLeif.visible = false;
  const lblGift = kit.label(scene, 'GIFT FROM THE USA', [0, HY + 16.6, 46], 2.4, { color: '#ffcf3d' }); lblGift.visible = false;
  // titles
  const title = kit.label(scene, 'HALLGRÍMSKIRKJA', [0, TOPY + 14, 0], 11); title.visible = false;
  const sub = kit.label(scene, 'Reykjavík · 1986', [0, TOPY + 5, 0], 6); sub.visible = false;

  // ---------------- basalt studio (Svartifoss) far east ----------------
  const BX = 1500, BZ = 0, basalt = new THREE.Group(); basalt.position.set(BX, 0, BZ); scene.add(basalt);
  kit.box(basalt, [160, 0.4, 160], 0x5d6a52, [0, -0.2, 0]);
  const hexGeoCache = new Map(); const hg = (r, h) => { const k = r + ',' + h; if (!hexGeoCache.has(k)) hexGeoCache.set(k, hexPrism(r, h)); return hexGeoCache.get(k); };
  const darkB = kit.mat(0x2f3236, { roughness: 0.75 }), darkB2 = kit.mat(0x3d4146, { roughness: 0.75 });
  const rB = rng(31);
  // cliff of hanging columns in an arc
  for (let a = -1.1; a <= 1.1; a += 0.055) for (let row = 0; row < 3; row++) {
    const R = 46 + row * 2.6, x = Math.sin(a) * R, z = -Math.cos(a) * R;
    const h = 18 + rB() * 10 + row * 4, bottom = 16 - Math.cos(a * 1.4) * 6 + rB() * 3;
    const m = new THREE.Mesh(hg(1.3, h), rB() > 0.5 ? darkB : darkB2); m.position.set(x, bottom, z); m.castShadow = m.receiveShadow = true; basalt.add(m);
  }
  kit.box(basalt, [120, 12, 30], 0x41474c, [0, 0, -62]);
  kit.box(basalt, [130, 18, 20], 0x6f7f5a, [0, 40, -62]);
  // waterfall: falling white streaks
  const fallMat = kit.mat(0xffffff, { emissive: 0xd8eef9, emissiveIntensity: 0.4 });
  const streaks = []; for (let n = 0; n < 60; n++) { const m = kit.box(basalt, [0.25 + rB() * 0.35, 6, 0.3], 0, [-3 + rB() * 6, 0, -43 + rB() * 1.5], { material: fallMat }); streaks.push({ m, o: rB() * 40, v: 22 + rB() * 8 }); }
  const pool = kit.water(basalt, [36, 14], [0, 0.05, -40]);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(7, 44), kit.mat(0xeaf6fc, { transparent: true, opacity: 0.55 })); sheet.position.set(0, 22, -43.6); basalt.add(sheet);
  on(t => streaks.forEach(s => { s.m.position.y = 44 - ((s.o + s.v * t) % 44); }));
  // lava field that cools into hex columns
  const lava = [], lavaHot = new THREE.Color(0xff5a1f), lavaCold = new THREE.Color(0x34383d);
  for (let i = -9; i <= 9; i++) for (let j = 0; j <= 7; j++) {
    const x = i * 2.6 + (j % 2) * 1.3, z = -4 - j * 2.25;
    const h = 2 + rB() * 2 + (7 - j) * 0.2 + Math.max(0, 6 - Math.abs(i)) * 0.6;
    const m = new THREE.Mesh(hg(1.25, h), kit.mat(0xff5a1f, { unique: true, emissive: 0xff3a00, emissiveIntensity: 1 })); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; basalt.add(m);
    lava.push({ m, d: Math.hypot(x, z + 10) });
  }
  const lblHex = kit.label(scene, 'COOLED LAVA', [BX, 9, BZ - 6], 3.6); lblHex.visible = false;

  // ---------------- interior set (nave + organ) far west ----------------
  const IX = -1500, IZ = 0, inn = new THREE.Group(); inn.position.set(IX, 0, IZ); scene.add(inn);
  const IW = 26, IL = 80, IH = 30;
  const wallM = kit.mat(0xf3f1ec);
  const nb = (s, c, p) => { const m = kit.box(inn, s, c, p); m.castShadow = false; return m; };
  nb([IW + 2, 0.4, IL], 0xd8d0c2, [0, -0.2, 0]);
  for (const s of [1, -1]) {
    for (let k = 0; k < 10; k++) {
      const z = -IL / 2 + 4 + k * 8;
      nb([1.2, IH, 2.4], 0xf3f1ec, [s * IW / 2, 0, z]);                         // pillar
      nb([0.6, IH - 6, 5.6], 0xa9cbe3, [s * (IW / 2 + 0.6), 3, z + 4]);         // tall lancet window
      const tipM = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4, 4), kit.mat(0xa9cbe3)); tipM.scale.set(0.2, 1, 1); tipM.position.set(s * (IW / 2 + 0.6), IH - 1, z + 4); inn.add(tipM);
    }
    nb([1, IH + 4, IL], 0xf3f1ec, [s * (IW / 2 + 1.3), 0, 0]);
  }
  nb([IW + 4, 1, IL], 0xeeebe4, [0, IH + 3, 0]);
  for (const e of [1, -1]) nb([IW + 4, IH + 4, 1], 0xf3f1ec, [0, 0, e * (IL / 2 + 0.5)]);
  // pews with people
  const pewPeople = [];
  for (let k = 0; k < 11; k++) for (const s of [1, -1]) {
    const z = -IL / 2 + 26 + k * 3.6;
    nb([9, 0.9, 1.1], 0x9a6b45, [s * 6.5, 0, z]); nb([9, 1.6, 0.25], 0x8a5d3b, [s * 6.5, 0, z + 0.6]);
    if ((k + (s > 0)) % 2 === 0) for (let q = 0; q < 3; q++) pewPeople.push(kit.person(inn, [s * 6.5 + (q - 1) * 2.4, 0.3, z + 0.1], 0.95));
  }
  // organ on the back wall (z = +IL/2), facing -z
  const OZ = IL / 2 - 5, organ = new THREE.Group(); organ.position.set(0, 7, OZ); inn.add(organ);
  kit.box(organ, [24, 2.2, 7], 0x9a6b45, [0, -1.2, 0]);                     // balcony
  kit.box(organ, [21, 3, 3], 0xe9e5dc, [0, 1, 1.2]);                        // case
  const pipeMat = kit.mat(0xe4e8ec, { metalness: 0.3, roughness: 0.35 });
  const pipeMouth = kit.mat(0x30353a);
  const pipes = [];
  const pipeCols = [];
  for (let i = -15; i <= 15; i++) {
    const a = Math.abs(i);
    const h = a >= 13 ? 15 - (15 - a) * 0.3 : a >= 8 ? 11 - (a - 8) * 0.9 + (a === 8 ? 1 : 0) : 6 + Math.abs(Math.sin(i * 0.9)) * 4;
    const r = 0.22 + h * 0.022;
    pipeCols.push({ x: i * 0.68, h: Math.min(15, h), r });
  }
  pipeCols.forEach((pc, n) => {
    const g = new THREE.Group(); g.position.set(pc.x, 2.5, 0); organ.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(pc.r, pc.r, pc.h, 10), pipeMat); m.position.y = pc.h / 2; m.castShadow = true; g.add(m);
    const foot = new THREE.Mesh(new THREE.ConeGeometry(pc.r, 1.2, 10), pipeMat); foot.rotation.x = Math.PI; foot.position.y = -0.6; g.add(foot);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(pc.r * 1.2, 0.5, 0.1), pipeMouth); mouth.position.set(0, 0.9, -pc.r * 0.95); g.add(mouth);
    pipes.push({ g, h: pc.h, n });
  });
  // back row of smaller pipes
  for (let i = -18; i <= 18; i++) {
    const h = 4 + Math.abs(Math.cos(i * 0.5)) * 5;
    const g = new THREE.Group(); g.position.set(i * 0.55, 3.5, 1.8); organ.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, h, 8), pipeMat); m.position.y = h / 2; g.add(m);
    pipes.push({ g, h, n: 40 + Math.abs(i) });
  }
  const big = pipes.filter(p => p.g.position.x > 0 && p.n < 40).reduce((a, b) => (b.h >= a.h ? b : a));   // biggest pipe, right tower
  const bigTop = new THREE.Vector3(IX + big.g.position.x, 7 + 2.5 + big.h, IZ + OZ);
  const cnt = liveLabel(scene, [IX, 32 - 4, IZ + OZ - 4], 5.5, { maxChars: 6, color: '#ffcf3d' }); cnt.visible = false;
  const lblOrg = kit.label(scene, '15 m · 25 t', [IX, 32 - 9.5, IZ + OZ - 4], 3.6); lblOrg.visible = false;
  const toot = kit.bubble(scene, 'TOOOT!', [bigTop.x + 4.5, bigTop.y + 3.2, bigTop.z - 2], 2.2); toot.visible = false;
  const feathers = []; for (let n = 0; n < 18; n++) { const f = kit.box(scene, [0.5, 0.05, 0.25], 0x9aa1ab, [0, 0, 0], { center: true }); f.visible = false; feathers.push(f); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3); next.visible = false;
  const steepleTop = new THREE.Vector3(0, HY + 18.0, 6.2);

  // ---------------- helpers ----------------
  const focusSun = (x, z, back = false) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + (back ? -140 : 140)); };
  const colTop = c => c.mesh.position.y + c.h / 2;
  const setCol = (c, k) => { const s = Math.max(0.001, k); c.mesh.scale.y = s; c.mesh.position.y = c.h * s / 2; };

  // ---------------- timeline ----------------
  on(t => {
    const inBasalt = t >= T0(4) && t < T0(6), inInterior = t >= T0(14) && t < T0(16);
    focusSun(inBasalt ? BX : inInterior ? IX : 0, inBasalt ? BZ : inInterior ? IZ : 0, inInterior);
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // S1-S6 small church
    const smallOn = t >= T0(1) && t < T0(6) + 1.2;
    small.visible = smallOn;
    if (smallOn) { const k = prog(t, T0(1) + 0.2, 0.6, ease.back) * (1 - prog(t, T0(6) + 0.1, 1.0, ease.in)); small.scale.set(1, Math.max(0.001, k), 1); small.position.y = HY - (1 - k) * 0.5; }
    showPop(where, t, T0(3) + 0.8, T0(4));

    // S6+ the real church rises: tower, then columns in waves
    const chOn = t >= T0(6);
    CH.group.visible = chOn;
    const towerK = prog(t, T0(6) + 0.3, D(6) * 0.75, ease.out);
    CH.tower.scale.y = Math.max(0.001, towerK);
    CH.cols.forEach(c => setCol(c, prog(t, T0(6) + 0.5 + c.k * D(6) * 0.9, 1.1, ease.out)));
    // nave grows during the 41 years (S9)
    const naveK = prog(t, T0(9) + 0.2, D(9) - 0.2, ease.inOut);
    CH.nave.visible = t >= T0(9); CH.nave.scale.set(1, Math.max(0.001, Math.min(1, naveK * 1.6)), Math.max(0.001, naveK));
    CH.clockHand.rotation.z = -t * 2.2;

    // S7 height
    vis(dimRod, t, T0(7), T0(8)); kit.growRod(dimRod, t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 0.2, 1.0, ease.out) : 0);
    showPop(lblH, t, T0(7) + 1.1, T0(8));
    showPop(lblTall, t, T0(7) + 0.4, T0(8));

    // S8-S9 construction: scaffold, crane, coin jar, year counter, architect
    const conOn = t >= T0(8) && t < T0(10);
    scaf.visible = conOn; cr.group.visible = conOn; crLoad.visible = conOn;
    workers.forEach((w, n) => { w.position.z = -15 - n * 4.5 + Math.sin(t * 1.5 + n) * 1.5; });
    if (conOn) { const a = (t - T0(8)) * 0.6; const px = 14 + Math.sin(a) * 18, pz = -40 + Math.cos(a) * 18; const py = HY + 30 + Math.sin(a * 2) * 8; cr.aim(px, py, pz); crLoad.position.set(px, py - 1, pz); }
    jar.visible = conOn; showPop(lblKr, t, T0(8) + 0.4, T0(10));
    coins.forEach((c, n) => { const ta = T0(8) + 0.5 + n * 0.17; const k = prog(t, ta, 0.4, ease.in); const yy = 0.3 + Math.floor(n / 3) * 0.24; c.visible = t > ta; c.position.set(Math.sin(n * 2.4) * 1.3, lerp(12, yy, k), Math.cos(n * 2.4) * 1.3); c.rotation.x = (1 - k) * 6; });
    vis(years, t, T0(9), T0(10)); if (years.visible) { pop(years, t, T0(9)); years.userData.set(String(Math.round(lerp(1945, 1986, prog(t, T0(9) + 0.2, D(9) - 0.4, ease.linear))))); }
    const archOn = t >= T0(9) && t < T0(10);
    archi.visible = archOn && prog(t, T0(9) + D(9) * 0.55, 0.6) < 1;
    if (archOn) { const f = prog(t, T0(9) + D(9) * 0.55, 0.6, ease.in); archi.scale.setScalar(1.25 * Math.max(0.001, 1 - f)); arm.rotation.z = 2.6 + Math.sin(t * 9) * 0.5; arm.position.set(0.5, 1.55, 0); }
    showPop(bye, t, T0(9) + 0.4, T0(9) + D(9) * 0.6);

    // S10-S12 rain, frost, cracks, re-skin
    const rainOn = t >= T0(10) && t < T0(12);
    rain.visible = rainOn;
    if (rainOn) { drops.forEach((d, i) => { const y = HY + 90 - ((d[1] + d[3] * (t - T0(10))) % 90); dO.position.set(d[0], y, d[2]); dO.updateMatrix(); rain.setMatrixAt(i, dO.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    const frost = t >= T0(10) && t < T0(12) ? Math.max(0, Math.sin((t - T0(10)) * 5)) * 0.8 : 0;
    matC.emissive.setHex(0x6fc0ff); matC.emissiveIntensity = frost * 0.35; skinMat.emissive.setHex(0x6fc0ff); skinMat.emissiveIntensity = frost * 0.5;
    const peel = prog(t, T0(12) + 0.2, Math.min(1.6, D(12) * 0.45), ease.in);
    shells.forEach((m, n) => {
      const c = m.userData.c; m.visible = t >= T0(10) && t < T0(12) + 0.25 + Math.min(1.6, D(12) * 0.45) + 0.3;
      m.scale.y = c.mesh.scale.y; m.position.y = c.mesh.position.y;
      const pk = clamp(peel * 1.5 - (n % 7) * 0.07);
      m.position.z = m.userData.z + pk * 6; m.position.y -= pk * pk * 30; m.rotation.x = pk * 0.6;
    });
    skinMat.opacity = 1 - peel * 0.6;
    const crk = prog(t, T0(10) + D(10) * 0.45, D(10) * 0.5, ease.out);
    cracks.forEach((c, n) => kit.growRod(c, t >= T0(10) && t < T0(12) + 0.4 ? clamp(crk * 2.2 - (n % 4) * 0.25) : 0));
    const fresh = prog(t, T0(12) + 0.4 + Math.min(1.6, D(12) * 0.45), D(12) * 0.45, ease.inOut);
    sweep.visible = t >= T0(12) + 0.3 && fresh < 1 && t < T0(13); sweep.position.y = 1 + fresh * 44;
    matC.color.setHex(t >= T0(12) + 1.5 ? 0xf6f4ef : 0xe9e6df);
    showPop(lbl150, t, T0(12) + 0.5, T0(13));

    // S16 elevator x-ray
    const xr = t >= T0(16) && t < T0(17) ? prog(t, T0(16), 0.4) : 0;
    matT.opacity = 1 - 0.75 * xr; matT.depthWrite = xr < 0.5;
    lift.visible = shaftM.visible = xr > 0; const lk = prog(t, T0(16) + 0.3, D(16) * 0.55, ease.inOut);
    lift.position.y = 1.5 + lk * 49.5;
    deckPeople.forEach(p => (p.visible = xr > 0 && lk > 0.9));
    bells.forEach((b, n) => { b.visible = xr > 0 || (t >= T0(17) && n < 3); b.rotation.x = Math.sin(t * (3 + (n % 5) * 0.4) + n) * (t >= T0(16) + D(16) * 0.5 ? 0.45 : 0.06); });
    showPop(lblBells, t, T0(16) + D(16) * 0.55, T0(17));
    showPop(lblLook, t, T0(16) + D(16) * 0.4, T0(17));

    // S17 statue labels
    showPop(lblLeif, t, T0(17) + 0.4, T0(18));
    showPop(lblGift, t, T0(17) + D(17) * 0.5, T0(18));
    // S18 titles
    showPop(title, t, T0(18) + 0.6, T0(19));
    showPop(sub, t, T0(18) + 1.1, T0(19));

    // S4-S5 basalt studio: lava cools and columns grow
    lava.forEach(L => {
      const ta = T0(5) + 0.2 + L.d * 0.04;
      const cool = prog(t, ta, 1.4, ease.inOut), grow = prog(t, ta + 0.2, 1.2, ease.out);
      L.m.material.color.copy(lavaHot).lerp(lavaCold, cool); L.m.material.emissiveIntensity = (1 - cool) * (0.8 + 0.2 * Math.sin(t * 9 + L.d));
      L.m.scale.y = 0.15 + grow * (1 + 0.35 * L.m.position.x * 0) ; L.m.position.y = -0.1;
    });
    showPop(lblHex, t, T0(5) + D(5) * 0.5, T0(6));

    // S14 organ pipes rise in a wave + counter
    pipes.forEach(p => { const k = prog(t, T0(14) + 0.2 + p.n * 0.035, 0.6, ease.back); p.g.scale.y = t < T0(14) ? 1 : Math.max(0.01, k); p.g.visible = t >= T0(14); });
    vis(cnt, t, T0(14) + 0.5, T0(15)); if (cnt.visible) { pop(cnt, t, T0(14) + 0.5); cnt.userData.set(Math.round(5275 * prog(t, T0(14) + 0.5, D(14) * 0.6, ease.out)).toLocaleString('en-US')); }
    showPop(lblOrg, t, T0(14) + 0.7, T0(15));
    pewPeople.forEach((p, n) => (p.rotation.y = Math.sin(t * 0.8 + n) * 0.3));
    const bl = t - (T0(15) + D(15) * 0.55); pipes.forEach(p => { if (t >= T0(15) && t < T0(16)) p.g.rotation.z = bl > 0 && bl < 1.5 ? Math.sin(bl * 40 + p.n) * 0.03 * (1.5 - bl) : 0; });

    // Gus
    let gusOn = false;
    if (t >= T0(2) - 0.35 && t < T0(3)) {                                       // lands on the cute steeple
      gusOn = true; const k = prog(t, T0(2) - 0.35, 0.9, ease.out);
      gus.position.set(steepleTop.x + lerp(22, 0, k), steepleTop.y + lerp(10, 0, k) + 0.1, steepleTop.z + lerp(14, 0, k)); gus.rotation.y = -0.6; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(15) && t < T0(16)) {                                      // organ pipe gag
      gusOn = true; const u = t - T0(15), blast = T0(15) + D(15) * 0.55;
      if (t < blast) { const k = prog(t, T0(15), 1.0, ease.out); gus.position.set(bigTop.x + lerp(-9, 0, k), bigTop.y + lerp(6, 0, k) + Math.abs(Math.sin(u * 7)) * 0.3 * (k > 0.99), bigTop.z + lerp(-6, 0, k)); gus.rotation.set(0, Math.PI / 2 + Math.sin(u * 3) * 0.4, 0); gus.userData.flap(t, k < 0.98); }
      else { const b = t - blast; gus.position.set(bigTop.x - b * 2.2, bigTop.y + b * 7 - b * b * 1.2, bigTop.z - b * 2.5); gus.rotation.set(b * 9, 0, b * 6); gus.userData.flap(t, true); }
      const bt = t - blast;
      feathers.forEach((f, n) => { f.visible = bt > 0 && bt < 2.5; if (f.visible) { const a = n * 2.1; f.position.set(bigTop.x + Math.cos(a) * bt * 3, bigTop.y + bt * (6 + (n % 4) * 2) - bt * bt * 3.5, bigTop.z + Math.sin(a) * bt * 3); f.rotation.set(bt * 5 + n, bt * 3, n); } });
      showPop(toot, t, blast - 0.05, T0(16));
    } else if (t >= T0(18) + 0.6) {                                             // perched on the cross
      gusOn = true; const k = prog(t, T0(18) + 0.6, 1.8, ease.out);
      const top = new THREE.Vector3(0, TOPY + 0.9, -4.5);
      gus.position.set(top.x + lerp(-30, 0, k), top.y + lerp(16, 0, k), top.z + lerp(30, 0, k)); gus.rotation.set(0, -0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    if (!(t >= T0(15) && t < T0(16))) { feathers.forEach(f => (f.visible = false)); toot.visible = false; }
    gus.visible = gusOn;
    next.position.set(1.2, TOPY + 3.4, -4.5); showPop(next, t, T0(19) + 0.5, END + 1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: race up the street between cars and houses to the empty hilltop
  dir.add({ t0: 0, from: { pos: [3.5, 4.2, 300], look: [0, 3, 230] }, to: { pos: [-2, HY + 7, 112], look: [0, HY + 6, 20] }, ease: ease.linear, push: 0, drift: 0.12 })
  // S1 little church pops up: fast low orbit with the plaza crowd and houses sweeping past
    .add({ t0: T0(1), orbit: { center: [0, HY, 0], radius: 36, radius2: 28, height: 6, height2: 12, a0: 2.2, a1: -0.5, lookY: 7 }, push: 0, drift: 0 })
  // S2 Gus lands on the steeple
    .add({ t0: T0(2) - 0.35, from: { pos: [16, HY + 22, 28], look: [0, HY + 17, 6] }, to: { pos: [7, HY + 19.5, 16], look: [0, HY + 18, 6] }, push: 0.05, drift: 0.5 })
  // S3 from the harbour: track low past the boats, the church a speck on the hill
    .add({ t0: T0(3), from: { pos: [-130, 26, -420], look: [-50, 4, -180] }, to: { pos: [100, 30, -420], look: [30, HY + 4, -40] }, ease: ease.linear, push: 0, drift: 0 })
  // S4-S5 Svartifoss basalt + lava field
    .add({ t0: T0(4), from: { pos: [BX + 22, 12, BZ + 8], look: [BX, 24, BZ - 44] }, to: { pos: [BX - 14, 22, BZ - 10], look: [BX, 26, BZ - 46] }, push: 0, drift: 0.4 })
    .add({ t0: T0(5), orbit: { center: [BX, 0, BZ - 10], radius: 26, radius2: 17, height: 16, height2: 10, a0: 1.1, a1: -1.2, lookY: 2 }, push: 0, drift: 0 })
  // S6 columns rise: low orbit spiralling up the tower, town sweeping behind
    .add({ t0: T0(6), orbit: { center: [0, HY, 0], radius: 78, radius2: 56, height: 6, height2: 52, a0: 1.6, a1: -1.1, lookY: 26 }, push: 0, drift: 0 })
  // S7 tallest church: big orbit over town
    .add({ t0: T0(7), orbit: { center: [0, HY, 0], radius: 140, radius2: 105, height: 75, height2: 50, a0: 0.6, a1: -1.1, lookY: 34 }, push: 0, drift: 0 })
  // S8-S9 construction
    .add({ t0: T0(8), from: { pos: [-30, HY + 6, 52], look: [-24, HY + 4, 28] }, to: { pos: [-62, HY + 20, 30], look: [-6, HY + 12, -6] }, push: 0, drift: 0.5 })
    .add({ t0: T0(9), orbit: { center: [0, HY, -30], radius: 90, radius2: 70, height: 50, height2: 32, a0: -1.1, a1: 0.7, lookY: 18 }, push: 0, drift: 0 })
  // S10 rain + frost + cracks: tight orbit across the wing columns
    .add({ t0: T0(10), orbit: { center: [0, HY, 0], radius: 44, radius2: 34, height: 10, height2: 28, a0: 1.35, a1: -0.95, lookY: 18 }, push: 0, drift: 0 })
  // S11-S12 close on a cracked column, then pull out for the re-skin
    .add({ t0: T0(11), from: { pos: [-22, HY + 12, 16], look: [-10, HY + 14, 0] }, to: { pos: [-56, HY + 26, 66], look: [-6, HY + 22, 0] }, push: 0, drift: 0.45 })
  // S13 fly through the front door, past the plaza crowd
    .add({ t0: T0(13), from: { pos: [14, HY + 3, 78], look: [0, HY + 3, 0] }, to: { pos: [0, HY + 3, 3], look: [0, HY + 3, -2] }, ease: ease.linear, push: 0, drift: 0 })
  // S14 nave + organ
    .add({ t0: T0(14), from: { pos: [IX + 6, 4, IZ - 34], look: [IX, 12, IZ + OZ] }, to: { pos: [IX - 4, 14, IZ + 10], look: [IX, 15, IZ + OZ] }, push: 0, drift: 0.3 });
  // S15 Gus vs the biggest pipe: swing round the pipe top
  dir.add({ t0: T0(15), from: { pos: [bigTop.x - 21, bigTop.y - 9, bigTop.z - 19], look: [bigTop.x - 9, bigTop.y - 5, bigTop.z] }, to: { pos: [bigTop.x + 1, bigTop.y + 1, bigTop.z - 9], look: [bigTop.x - 1, bigTop.y + 3, bigTop.z] }, ease: ease.linear, push: 0, drift: 0 });
  // S16 elevator: follow the car up the x-rayed tower
  dir.follow(T0(16), (t, u) => { const y = HY + 1.5 + prog(t, T0(16) + 0.3, D(16) * 0.55, ease.inOut) * 49.5; const a = 0.9 - u * 1.5; return { pos: [Math.sin(a) * 28, y + 6, -4.5 + Math.cos(a) * 28], look: [0, y + 2 + u * 3, -4.5] }; });
  // S17 statue first, then rise over it to the church
  dir.add({ t0: T0(17), from: { pos: [6, HY + 6, 56], look: [0, HY + 10, 46] }, to: { pos: [40, HY + 24, 104], look: [0, HY + 30, 8] }, ease: ease.cruise, push: 0, drift: 0.9 });
  // S18-S19 golden hour hero, ending on Gus at the top
  dir.add({ t0: T0(18), orbit: { center: [0, HY, 0], radius: 135, radius2: 105, height: 12, height2: 36, a0: -1.3, a1: 0.45, lookY: 40 }, push: 0, drift: 0 });
  dir.follow(T0(19), (t, u) => { const a = -0.7 + u * 1.3, r = 16 - u * 4; return { pos: [Math.sin(a) * r, TOPY + 2 + u * 2, -4.5 + Math.cos(a) * r], look: [0, TOPY + 0.5, -4.5] }; });

  // punches on punchlines and numbers
  const W = words || [];
  const at = (i, re) => (W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), T0(11), T0(13), at(6, /sevent|^7/i), at(9, /fort|^4/i), at(12, /hundred|^15/i), at(14, /thousand|^5/i), at(14, /fifteen|^15/i), at(15, /ten|^10/i), at(16, /twenty|^29/i), T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(3) + 0.8, T0(7) + 0.4, T0(9), T0(12) + 0.5, T0(14) + 0.5, T0(16) + D(16) * 0.55, T0(17) + 0.4, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.5, type: 'thud' }, { t: T0(11), type: 'ding' }, { t: T0(15) + D(15) * 0.55, type: 'thud' }, { t: T0(16) + D(16) * 0.6, type: 'ding' });

  // framing checks
  const occ = []; scene.updateMatrixWorld(true);
  [CH.group, small].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.5)) console.error(`hallgrimskirkja: shot ${name} may be blocked`); };
  chk('S2', [7, HY + 19.5, 16], [0, HY + 18, 6.2]);
  chk('S19', [Math.sin(0.4) * 12, TOPY + 4, -4.5 + Math.cos(0.4) * 12], [0, TOPY + 0.9, -4.5]);
  console.error(`hallgrimskirkja: ${houses.length} houses, ${CH.cols.length} columns, ${pipes.length} pipes`);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10 && o.material) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Palacio de Bellas Artes — the sinking palace. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Main site at the origin: palace centred on (0,0,0), front facing +Z toward the plaza and avenue.
// The palace sits in a pit whose floor (the forecourt) moves with it, so as it sinks the pit walls and the
// steps down from the plaza appear. A soil cutaway diorama ("studio") sits far away at z = DZ.
import { hash, bandTexture, withFollow, withBandGuard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W_ = words || [];
  const at = (re, after = 0) => (W_.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.add(camera);
  const sentAt = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 <= t) i = k; return i; };

  const MARBLE = 0xf1ede4, MARBLE2 = 0xe3dccd, DOME = 0xe8952f, GOLD = 0xf2c14e, DARK = 0x3a4652, STONE = 0xd8cfbe, PITWALL = 0xb7ab97;

  // =============== main site: ground with a pit for the palace ===============
  const PW = 64, PD = 44;                       // palace body footprint
  const PX = 40, PZ0 = -30, PZ1 = 40;           // pit: x in [-PX, PX], z in [PZ0, PZ1]
  const G = 8;                                  // ground slab thickness (pit wall depth)
  const groundMat = kit.mat(STONE);
  const gbox = (x0, x1, z0, z1, m = groundMat) => kit.box(scene, [x1 - x0, G, z1 - z0], 0, [(x0 + x1) / 2, -G, (z0 + z1) / 2], { material: m });
  // patch hole for the "50 cm a year" beat: x 50..66, z 44..60
  const HX0 = 50, HX1 = 66, HZ0 = 44, HZ1 = 60;
  { const hm = kit.mat(0x7d6a52);
    kit.box(scene, [HX1 - HX0, G, 0.1], 0, [(HX0 + HX1) / 2, -G, HZ0 + 0.05], { material: hm }); kit.box(scene, [HX1 - HX0, G, 0.1], 0, [(HX0 + HX1) / 2, -G, HZ1 - 0.05], { material: hm });
    kit.box(scene, [0.1, G, HZ1 - HZ0], 0, [HX0 + 0.05, -G, (HZ0 + HZ1) / 2], { material: hm }); kit.box(scene, [0.1, G, HZ1 - HZ0], 0, [HX1 - 0.05, -G, (HZ0 + HZ1) / 2], { material: hm }); }
  gbox(-700, 700, -700, PZ0); gbox(-700, -PX, PZ0, PZ1); gbox(PX, 700, PZ0, PZ1);
  gbox(-700, 700, PZ1, HZ0); gbox(-700, 700, HZ1, 700); gbox(-700, HX0, HZ0, HZ1); gbox(HX1, 700, HZ0, HZ1);
  // pit retaining walls (darker stone facing)
  const wallM = kit.mat(PITWALL);
  kit.box(scene, [2 * PX, G, 0.1], 0, [0, -G, PZ0 + 0.05], { material: wallM });
  kit.box(scene, [2 * PX, G, 0.1], 0, [0, -G, PZ1 - 0.05], { material: wallM });
  kit.box(scene, [0.1, G, PZ1 - PZ0], 0, [-PX + 0.05, -G, (PZ0 + PZ1) / 2], { material: wallM });
  kit.box(scene, [0.1, G, PZ1 - PZ0], 0, [PX - 0.05, -G, (PZ0 + PZ1) / 2], { material: wallM });
  // course lines on the pit walls (detail as they appear)
  for (let y = -0.7; y > -G; y -= 0.7) {
    kit.box(scene, [2 * PX, 0.08, 0.06], 0x9d917e, [0, y, PZ1 - 0.1]);
    kit.box(scene, [0.06, 0.08, PZ1 - PZ0], 0x9d917e, [PX - 0.1, y, (PZ0 + PZ1) / 2]);
    kit.box(scene, [0.06, 0.08, PZ1 - PZ0], 0x9d917e, [-PX + 0.1, y, (PZ0 + PZ1) / 2]);
  }
  // plaza paving pattern around the pit
  { const r = rng(3);
    for (let x = -100; x < 100; x += 4) for (let z = 40; z < 62; z += 4) { if (x >= HX0 - 2 && x < HX1 + 2 && z >= HZ0 - 2 && z < HZ1 + 2) continue; if (r() < 0.45) kit.box(scene, [3.7, 0.04, 3.7], r() < 0.5 ? 0xcfc5b2 : 0xe4dccb, [x + 2, 0, z + 2]); }
    for (let x = 40; x < 80; x += 4) for (let z = -30; z < 40; z += 4) if (r() < 0.45) kit.box(scene, [3.7, 0.04, 3.7], r() < 0.5 ? 0xcfc5b2 : 0xe4dccb, [x + 2, 0, z + 2]);
  }
  // balustrade along the pit edge (gap for the stairs)
  for (let x = -PX; x <= PX; x += 2) { if (Math.abs(x) < 13) continue; kit.box(scene, [0.3, 1.0, 0.3], MARBLE2, [x, 0, PZ1 + 0.4]); }
  kit.box(scene, [PX - 13, 0.25, 0.5], MARBLE, [-(PX + 13) / 2, 1.0, PZ1 + 0.4]); kit.box(scene, [PX - 13, 0.25, 0.5], MARBLE, [(PX + 13) / 2, 1.0, PZ1 + 0.4]);
  for (let z = PZ0; z <= PZ1; z += 2) for (const s of [-1, 1]) kit.box(scene, [0.3, 1.0, 0.3], MARBLE2, [s * (PX + 0.4), 0, z]);
  for (const s of [-1, 1]) kit.box(scene, [0.5, 0.25, PZ1 - PZ0], MARBLE, [s * (PX + 0.4), 1.0, (PZ0 + PZ1) / 2]);

  // roads
  kit.box(scene, [1400, 0.06, 20], 0x4a4f55, [0, 0, 72]);                    // south avenue (z 62..82)
  for (let x = -600; x < 600; x += 8) kit.box(scene, [4, 0.08, 0.3], 0xf4f1ea, [x, 0, 72]);
  kit.box(scene, [16, 0.06, 1400], 0x4a4f55, [92, 0, 0]);                    // east avenue (x 84..100)
  for (let z = -600; z < 62; z += 8) kit.box(scene, [0.3, 0.08, 4], 0xf4f1ea, [92, 0, z]);
  for (let x = -600; x < 600; x += 6) kit.box(scene, [3, 0.07, 3], 0xf4f1ea, [x, 0, 84.5]);   // crossing stripes feel
  // Alameda park to the west
  kit.box(scene, [240, 0.05, 160], P.grass, [-180, 0, -10]);
  const parkTrees = [];
  { const r = rng(8); for (let n = 0; n < 150; n++) { const x = -300 + r() * 240, z = -90 + r() * 140; if (Math.abs(z + 10) < 3 || Math.abs(x + 180) < 3) continue; parkTrees.push(kit.tree(scene, [x, 0, z], 1.6 + r() * 1.2)); } }
  // tree row + lamps along the avenue (hook flies past these)
  const rowTrees = [];
  for (let x = -260; x <= 260; x += 9) { if (x > HX0 - 4 && x < HX1 + 4) continue; rowTrees.push(kit.tree(scene, [x, 0, 61], 1.5 + hash(x, 2) * 0.6)); }
  for (let x = -255; x <= 255; x += 18) { kit.box(scene, [0.25, 6, 0.25], 0x3a3f47, [x, 0, 63.5]); kit.box(scene, [1.4, 0.3, 0.5], 0x3a3f47, [x, 6, 63.5]); }
  // city blocks
  kit.city(scene, [-320, 92, 320, 420], { seed: 4, minH: 10, maxH: 55, cell: 22, fill: 0.85 });
  kit.city(scene, [-320, -420, 320, -60], { seed: 9, minH: 10, maxH: 70, cell: 22, fill: 0.85 });
  kit.city(scene, [104, -60, 360, 60], { seed: 12, minH: 10, maxH: 45, cell: 22, fill: 0.85 });
  kit.city(scene, [-520, -100, -310, 100], { seed: 13, minH: 10, maxH: 45, cell: 22, fill: 0.85 });
  // cars
  const cars = [];
  for (let n = 0; n < 30; n++) { const lane = n % 4, z = [65, 69, 75, 79][lane], dirn = lane < 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, z], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), x0: n * 41 % 600, v: dirn * (10 + (n % 3) * 2.5), z }); }
  for (let n = 0; n < 12; n++) { const lane = n % 2, x = [88, 96][lane], dirn = lane ? -1 : 1; cars.push({ g: kit.car(scene, [x, 0, 0], P.cars[(n + 3) % P.cars.length], dirn > 0 ? -Math.PI / 2 : Math.PI / 2), x0: n * 57 % 400, v: dirn * 11, x, ns: true }); }
  on(t => cars.forEach(c => { const u = (((c.x0 + c.v * t) % 600) + 600) % 600 - 300; if (c.ns) c.g.position.set(c.x, 0, Math.min(u, 55) - (u > 55 ? 0 : 0)); else c.g.position.set(u, 0, c.z); if (c.ns) c.g.visible = u < 55; }));
  // plaza people
  const walkers = [];
  { const r = rng(21); for (let n = 0; n < 90; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x0: -110 + r() * 220, z: 43 + r() * 17, v: (r() < 0.5 ? -1 : 1) * (1.1 + r() * 0.6), ph: r() * 6 }); } }
  for (let n = 0; n < 40; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x0: 0, z: -28 + (n * 1.7) % 66, v: 1.2 + (n % 4) * 0.2, ph: n, east: true }); }

  // =============== palace builder (used for the real one and the diorama model) ===============
  function makePalace(parent, { clad = true } = {}) {
    const root = new THREE.Group(); parent.add(root);
    const wallMat = kit.mat(clad ? MARBLE : 0x9c8f80, { unique: true });
    const body = new THREE.Group(); root.add(body);
    kit.box(body, [PW + 2, 2, PD + 2], MARBLE2, [0, 0, 0]);                        // plinth
    kit.box(body, [PW, 16, PD], 0, [0, 2, 0], { material: wallMat });
    const pil = [], win = [];
    for (let x = -28; x <= 28; x += 4) {
      if (Math.abs(x) < 11) continue;
      for (const y of [5, 11]) win.push(kit.box(body, [2.0, 3.4, 0.3], DARK, [x + 2, y, PD / 2 + 0.05]));
      pil.push(kit.box(body, [1.0, 15, 0.8], MARBLE, [x, 2.5, PD / 2 + 0.3]));
    }
    for (let z = -18; z <= 18; z += 4) for (const s of [-1, 1]) {
      for (const y of [5, 11]) win.push(kit.box(body, [0.3, 3.4, 2.0], DARK, [s * (PW / 2 + 0.05), y, z + 2]));
      pil.push(kit.box(body, [0.8, 15, 1.0], MARBLE, [s * (PW / 2 + 0.3), 2.5, z]));
    }
    kit.box(body, [PW + 2, 1.2, PD + 2], MARBLE, [0, 18, 0]);                     // cornice
    kit.box(body, [PW - 4, 3, PD - 4], 0, [0, 19.2, 0], { material: wallMat });      // attic
    // corner pavilions with small domes
    const domes = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      kit.box(body, [12, 21, 12], 0, [sx * 26, 0, sz * 16], { material: wallMat });
      kit.box(body, [13, 1, 13], MARBLE, [sx * 26, 21, sz * 16]);
      const d = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(DOME)); d.position.set(sx * 26, 22, sz * 16); d.scale.y = 1.3; d.castShadow = true; body.add(d); domes.push(d);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), kit.mat(GOLD, { metalness: 0.5, roughness: 0.4 })); tip.position.set(sx * 26, 28, sz * 16); body.add(tip);
    }
    // front portico with three arches
    kit.box(body, [22, 19, 4], 0, [0, 2, PD / 2 + 2], { material: wallMat });
    for (const x of [-6.5, 0, 6.5]) {
      kit.box(body, [4.4, 9, 0.4], 0x2b333c, [x, 2, PD / 2 + 4.05]);
      const a = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 16, 1, false, 0, Math.PI), kit.mat(0x2b333c)); a.rotation.x = Math.PI / 2; a.rotation.y = Math.PI / 2; a.rotation.z = 0; a.position.set(x, 11, PD / 2 + 4.05); a.rotation.set(Math.PI / 2, 0, -Math.PI / 2); body.add(a);
      kit.box(body, [1.2, 17, 1.2], MARBLE, [x - 3.25, 2, PD / 2 + 4.4]);
    }
    kit.box(body, [1.2, 17, 1.2], MARBLE, [9.75, 2, PD / 2 + 4.4]);
    kit.box(body, [24, 1.6, 5], MARBLE, [0, 19.4, PD / 2 + 2.2]);
    const sculpt = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), kit.mat(0xd9cdb0)); sculpt.position.set(0, 22.4, PD / 2 + 3); body.add(sculpt);
    // central dome
    const dome = new THREE.Group(); dome.position.y = 22.2; root.add(dome);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.5, 5, 24), kit.mat(MARBLE)); drum.position.y = 2.5; drum.castShadow = true; dome.add(drum);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const w = kit.box(dome, [1.6, 2.4, 0.3], DARK, [Math.sin(a) * 11.4, 1.3, Math.cos(a) * 11.4]); w.rotation.y = a; }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(DOME)); cap.position.y = 5; cap.scale.y = 1.2; cap.castShadow = true; dome.add(cap);
    for (let k = 0; k < 12; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(11.05, 0.22, 4, 24, Math.PI / 2), kit.mat(GOLD, { metalness: 0.5, roughness: 0.4 })); rib.position.y = 5; rib.scale.y = 1.2; rib.rotation.y = k / 12 * Math.PI * 2; rib.rotation.order = 'YXZ'; dome.add(rib); rib.rotation.set(0, k / 12 * Math.PI * 2, 0); rib.scale.set(1, 1.2, 1); }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.4, 4, 12), kit.mat(GOLD, { metalness: 0.5, roughness: 0.4 })); lantern.position.y = 5 + 13.2 + 1.6; dome.add(lantern);
    const top = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), kit.mat(GOLD, { metalness: 0.6, roughness: 0.35 })); top.position.y = 5 + 13.2 + 4.5; dome.add(top);
    return { root, body, dome, wallMat, pil, win, domes };
  }

  // the real palace, with its forecourt (pit floor) attached so they sink together
  const palG = new THREE.Group(); scene.add(palG);
  kit.box(palG, [2 * PX, 0.6, PZ1 - PZ0], 0xe0d7c5, [0, -0.6, (PZ0 + PZ1) / 2]);
  { const r = rng(5); for (let x = -PX + 2; x < PX; x += 4) for (let z = PZ0 + 2; z < PZ1; z += 4) if (Math.abs(x) > PW / 2 + 1 || z > PD / 2 + 5 || z < -PD / 2 - 1) if (r() < 0.5) kit.box(palG, [3.7, 0.04, 3.7], r() < 0.5 ? 0xcfc5b2 : 0xeee6d6, [x, 0, z]); }
  const pal = makePalace(palG, { clad: false });
  const steelGrey = new THREE.Color(0x9c8f80), marbleC = new THREE.Color(MARBLE);
  const forePeople = [];
  for (let n = 0; n < 14; n++) forePeople.push(kit.person(palG, [-30 + n * 4.4, 0, 31 + (n % 3) * 2]));
  // scaffolding + crane on the unfinished roof
  const scaff = new THREE.Group(); palG.add(scaff);
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; kit.rod(scaff, [Math.sin(a) * 13, 22, Math.cos(a) * 13], [Math.sin(a) * 13, 38, Math.cos(a) * 13], 0.15, 0x8e959c); }
  for (let y = 24; y <= 38; y += 3.5) { const ring = new THREE.Mesh(new THREE.TorusGeometry(13, 0.14, 4, 40), kit.mat(0x8e959c)); ring.rotation.x = Math.PI / 2; ring.position.y = y; scaff.add(ring); }
  const cr = kit.crane(palG, [36, -24], 62, 46);
  // weight arrows (S3)
  const arrows = [];
  for (const [x, z] of [[-20, 0], [0, 6], [20, 0], [-10, -12], [10, -12]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 10), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 })); c.rotation.x = Math.PI; c.userData.home = [x, z]; scene.add(c); arrows.push(c); }
  // ghost palace for the hook
  const ghostMat = kit.mat(0xa9d6f5, { unique: true, transparent: true, opacity: 0.9 });
  const ghost = new THREE.Group(); scene.add(ghost);
  kit.box(ghost, [PW, 22, PD], 0, [0, 0, 0], { material: ghostMat });
  const gd = new THREE.Mesh(new THREE.SphereGeometry(11, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat); gd.position.y = 22; gd.scale.y = 1.3; ghost.add(gd);
  // splash droplets
  const dropMat = kit.mat(0x4aa8e8, { emissive: 0x2a78c8, emissiveIntensity: 0.35, roughness: 0.3 });
  const dropGeo = new THREE.SphereGeometry(1, 10, 8);
  const splash = [];
  { const r = rng(31); for (let n = 0; n < 70; n++) { const a = r() * Math.PI * 2, m = new THREE.Mesh(dropGeo, dropMat); m.scale.setScalar(0.5 + r() * 0.5); scene.add(m); splash.push({ m, a, sp: 8 + r() * 14, up: 8 + r() * 10, ex: (Math.cos(a) * PW / 2), ez: (Math.sin(a) * PD / 2) }); } }

  // steps from plaza down into the sunken forecourt (rebuilt each frame from the sink depth)
  const NST = 10, TREAD = 0.75;
  const steps = []; for (let k = 0; k < NST; k++) steps.push(kit.box(scene, [24, 1, TREAD], k % 2 ? MARBLE : 0x9d917e, [0, 0, 0]));
  const stepPeople = []; for (let n = 0; n < 12; n++) stepPeople.push(kit.person(scene, [0, 0, 0]));

  // measuring pole (S6-S7) and the marker that rides the palace down
  const pole = new THREE.Group(); scene.add(pole); pole.position.set(-37.5, 0, 42.2);
  for (let k = 0; k < 18; k++) kit.box(pole, [0.5, 0.5, 0.5], k % 2 ? 0xffffff : 0xe8402f, [0, -6 + k * 0.5, 0]);
  const marker = kit.box(palG, [4.2, 0.18, 0.4], 0xffd23f, [-37.6, 0.02, 40.3], { emissive: 0xffb400, emissiveIntensity: 0.4 });
  marker.material = kit.mat(0xffd23f, { unique: true, emissive: 0xffb400, emissiveIntensity: 0.5 });
  // original-level ring + dimension bar (S15)
  const ringMat = kit.mat(0xff8a2b, { unique: true, transparent: true, opacity: 0.85, emissive: 0xff6a00, emissiveIntensity: 0.6 });
  const ring = new THREE.Group(); scene.add(ring);
  kit.box(ring, [2 * PX - 1, 0.25, 0.25], 0, [0, -0.15, PZ1 - 0.6], { material: ringMat });
  kit.box(ring, [0.25, 0.25, PZ1 - PZ0 - 1], 0, [PX - 0.6, -0.15, (PZ0 + PZ1) / 2], { material: ringMat });
  const dimBar = kit.box(scene, [1.3, 1, 1.3], 0, [PX - 1.4, 0, PZ1 - 1.4], { material: ringMat });

  // the "50 cm a year" sidewalk patch with an old well casing that stays put
  const patch = new THREE.Group(); scene.add(patch);
  kit.box(patch, [HX1 - HX0, G, HZ1 - HZ0], 0xcfc5b2, [(HX0 + HX1) / 2, -G, (HZ0 + HZ1) / 2]);
  for (let x = HX0 + 1; x < HX1; x += 2) for (let z = HZ0 + 1; z < HZ1; z += 2) if (hash(x, z) < 0.5) kit.box(patch, [1.9, 0.04, 1.9], 0xe4dccb, [x, 0, z]);
  kit.box(patch, [0.25, 5, 0.25], 0x3a3f47, [HX0 + 3, 0, HZ0 + 3]); kit.box(patch, [1.4, 0.3, 0.5], 0x3a3f47, [HX0 + 3.5, 5, HZ0 + 3]);
  kit.box(patch, [3, 0.5, 0.8], 0x8a6a4a, [HX1 - 4, 0.45, HZ0 + 4]); kit.box(patch, [0.3, 0.45, 0.6], 0x3a3f47, [HX1 - 5.3, 0, HZ0 + 4]); kit.box(patch, [0.3, 0.45, 0.6], 0x3a3f47, [HX1 - 2.7, 0, HZ0 + 4]);
  const patchPeople = [kit.person(patch, [HX0 + 5, 0, HZ1 - 4]), kit.person(patch, [HX0 + 9, 0, HZ1 - 6]), kit.person(patch, [HX1 - 4, 0.45, HZ0 + 4.2], 0.95)];
  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 8.6, 14), kit.mat(0x7d848b, { metalness: 0.4, roughness: 0.5 })); casing.position.set((HX0 + HX1) / 2 + 1, -4, (HZ0 + HZ1) / 2); casing.castShadow = true; scene.add(casing);
  const casingCap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 14), kit.mat(0x5d6470)); casingCap.position.set(casing.position.x, 0.45, casing.position.z); scene.add(casingCap);

  // Gus + bathroom scale
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const bscale = new THREE.Group(); scene.add(bscale);
  kit.box(bscale, [1.7, 0.26, 1.7], 0xf6f6f2, [0, 0, 0]);
  kit.box(bscale, [0.4, 0.03, 1.4], 0x9fb3c2, [-0.55, 0.26, 0]);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20), kit.mat(0xffffff)); dial.position.set(0.25, 0.29, 0.2); bscale.add(dial);
  const needleP = new THREE.Group(); needleP.position.set(0.25, 0.34, 0.2); bscale.add(needleP);
  const needle = kit.box(needleP, [0.09, 0.06, 0.46], 0xe8402f, [0, 0, -0.2]);
  const flyNeedle = kit.box(scene, [0.09, 0.06, 0.46], 0xe8402f, [0, 0, 0]); flyNeedle.visible = false;
  bscale.visible = false;

  // =============== soil cutaway studio ===============
  const DZ = -1500, FL = -70;
  const studio = new THREE.Group(); studio.position.set(0, 0, DZ); scene.add(studio);
  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#d3dce2'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#a7b7c3'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    g.fillStyle = '#7f909c'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 0, 2, 64);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(200, 200); tx.anisotropy = 4;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.y = FL; fl.receiveShadow = true; studio.add(fl); }
  { const r = rng(2); for (let n = 0; n < 160; n++) kit.box(studio, [6, 0.05, 6], r() < 0.5 ? 0xbfc9d0 : 0xd8e0e5, [-200 + Math.floor(r() * 60) * 7, FL, -120 + Math.floor(r() * 40) * 7]); }
  const BW = 140, BD = 40, CT = -2, CB = -38, NC = 14, CW = BW / NC, CH0 = CT - CB;
  const aqTex = bandTexture(['#c9a56e', '#bf9b62', '#cfae7a', '#b89662'], { bands: 8, specks: 1400, speck: '#5d87a8', seed: 4 });
  const aquifer = kit.box(studio, [BW, CB - FL, BD], 0, [0, FL, 0], { material: new THREE.MeshStandardMaterial({ map: aqTex, roughness: 0.95 }) });
  const clayTex = bandTexture(['#8a6f4e', '#7d6a52', '#93785a', '#6f5d47', '#86704f'], { bands: 12, specks: 900, speck: '#4c3d2c', seed: 7 });
  const clayMat = new THREE.MeshStandardMaterial({ map: clayTex, roughness: 0.95 });
  const cols = [];
  const palCols = i => (i >= 5 && i <= 8 ? 1 : (i === 4 || i === 9 ? 0.45 : 0));
  for (let i = 0; i < NC; i++) {
    const x = -BW / 2 + CW * (i + 0.5);
    const clay = new THREE.Mesh(new THREE.BoxGeometry(CW, 1, BD), clayMat); clay.castShadow = clay.receiveShadow = true; studio.add(clay); clay.position.x = x;
    const top = new THREE.Group(); studio.add(top); top.position.x = x;
    kit.box(top, [CW, 2, BD], 0x8d9296, [0, -2, 0]); kit.box(top, [CW, 0.1, BD], 0xa9aeb2, [0, 0, 0]);
    const blds = [];
    if (!palCols(i)) { const r = rng(40 + i); for (let k = 0; k < 3; k++) { const h = 4 + r() * 12; blds.push(kit.box(top, [CW * (0.3 + r() * 0.25), h, 6 + r() * 6], r() < 0.5 ? P.building : P.buildingAlt, [(r() - 0.5) * 3, 0, -12 + k * 11])); } }
    const drops = [];
    const r = rng(90 + i);
    for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(dropGeo, dropMat); m.scale.setScalar(0.85); studio.add(m); drops.push({ m, fx: (r() - 0.5) * (CW - 2), fy: 0.06 + r() * 0.88, th: (k + 0.5) / 12, sx: r() < 0.5 ? -1 : 1 }); }
    drops.sort((a, b) => b.fy - a.fy);           // upper droplets squeeze out first
    drops.forEach((d, k) => (d.th = (k + 0.5) / 12));
    cols.push({ x, clay, top, blds, drops, w: palCols(i) });
  }
  const mini = makePalace(studio, { clad: true }); mini.root.scale.setScalar(0.55);
  const lake = kit.box(studio, [BW, 10, BD], 0, [0, CT, 0], { material: kit.mat(0x5fa8cf, { unique: true, transparent: true, opacity: 0.8, roughness: 0.2 }) });
  const lakeRipples = []; for (let k = 0; k < 10; k++) lakeRipples.push(kit.box(studio, [8, 0.15, 1], 0xd8eef8, [-60 + k * 13, CT + 10, -15 + (k % 4) * 9]));
  const origLine = kit.box(studio, [BW + 6, 0.5, 0.5], 0, [0, -0.25, BD / 2 + 0.6], { material: ringMat });
  // grout pipes + blobs
  const groutPipes = [], groutBlobs = [];
  for (const s of [-1, 1]) for (const [x0, x1, y1] of [[36, 12, -20], [30, 6, -27]]) groutPipes.push(kit.rod(studio, [s * x0, 6, BD / 2 + 0.6], [s * x1, y1, BD / 2 + 0.6], 0.5, 0x5d6470));
  const groutMat = kit.mat(0x9aa1a8, { roughness: 0.7 });
  for (const s of [-1, 1]) for (const [x, y] of [[12, -20], [6, -27], [16, -14], [2, -22], [9, -31]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), groutMat); m.position.set(s * x, y, BD / 2 + 0.3); studio.add(m); groutBlobs.push(m); }
  const downArrow = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5, 10), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.3 })); downArrow.rotation.x = Math.PI; studio.add(downArrow);
  // wells
  const wells = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); studio.add(g);
    kit.box(g, [6, 1, 3], 0x3a3f47, [0, 0, 0]);
    kit.box(g, [1, 6, 1], 0x5d6470, [0, 1, 0]);
    const beam = new THREE.Group(); beam.position.y = 7; g.add(beam);
    kit.box(beam, [9, 0.8, 0.8], 0xf2b632, [0, -0.4, 0]); kit.box(beam, [1.6, 2.4, 1], 0xe8402f, [-4.6, -1.6, 0]);
    const pipe = kit.rod(studio, [s * 60, 0, BD / 2 + 0.7], [s * 60, -56, BD / 2 + 0.7], 0.7, 0x5d6470);
    const flow = []; for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(dropGeo, dropMat); m.scale.setScalar(0.8); studio.add(m); flow.push(m); }
    wells.push({ g, beam, pipe, flow, s });
  }
  // sponge (S5)
  const SPX = -150;
  const sponge = new THREE.Group(); studio.add(sponge); sponge.position.set(SPX, FL, 10);
  kit.box(sponge, [18, 8, 12], 0xf5d84a, [0, 0, 0]);
  { const r = rng(55); for (let k = 0; k < 40; k++) kit.box(sponge, [0.9 + r(), 0.7 + r() * 0.6, 0.2], 0xc9a62c, [-8 + r() * 16, 0.6 + r() * 6.6, 6.02]); for (let k = 0; k < 20; k++) kit.box(sponge, [0.2, 0.7 + r() * 0.6, 0.9 + r()], 0xc9a62c, [9.02, 0.6 + r() * 6.6, -5 + r() * 10]); }
  const press = kit.box(studio, [20, 10, 14], 0, [SPX, 0, 10], { material: new THREE.MeshStandardMaterial({ map: bandTexture(['#f1ede4', '#e2dbcd', '#f6f2ea'], { bands: 9, specks: 700, speck: '#8e8a84', seed: 11 }), roughness: 0.6 }) });
  const spongeDrops = []; { const r = rng(66); for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(dropGeo, dropMat); m.scale.setScalar(0.5 + r() * 0.4); studio.add(m); spongeDrops.push({ m, a: r() * Math.PI * 2, v: 6 + r() * 9, up: 4 + r() * 7, d0: r() * 0.4, y0: 1 + r() * 5 }); } }

  // =============== HUD labels (pinned to the camera, upper part of the frame) ===============
  const hud = (text, frac, h, opts) => {
    const d = 10, half = d * Math.tan(THREE.MathUtils.degToRad(25)) / camera.aspect;
    const s = kit.label(camera, text, [0, (1 - 2 * frac) * half, -d], h, opts); s.material.depthTest = false; s.visible = false; return s;
  };
  const Llake = hud('OLD LAKEBED', 0.17, 1.15), Lwater = hud('CLAY = MOSTLY WATER', 0.27, 0.8, { color: '#9fd8ff' });
  const L1904 = hud('1904', 0.18, 1.7), Lheavy = hud('HEAVY MARBLE', 0.2, 1.1, { color: '#ffb27a' });
  const Lsqueeze = hud('SQUEEZE!', 0.2, 1.3, { color: '#9fd8ff' });
  const Lsponge = hud('LIKE A SPONGE', 0.2, 1.1);
  const Lyears = hud('YEARS GO BY…', 0.17, 1.0), L18 = hud('1.8 m DOWN', 0.27, 1.2, { color: '#ffd23f' });
  const Lgrout = hud('CEMENT + LIME', 0.18, 1.1), Lstill = hud('STILL SINKING', 0.27, 0.9, { color: '#ff8a7a' });
  const L1934 = hud('OPENED 1934', 0.2, 1.1);
  const Lcity = hud('THE WHOLE CITY SINKS', 0.17, 0.85), Lwells = hud('WELLS PUMP WATER OUT', 0.27, 0.8, { color: '#9fd8ff' });
  const L50 = hud('UP TO 50 cm A YEAR', 0.2, 0.9, { color: '#ffd23f' });
  const Ldeeper = hud('HEAVY = DEEPER', 0.18, 1.0), L4 = hud('≈ 4 m', 0.27, 1.6, { color: '#ffb27a' });
  const Lsteps = hud('STEP DOWN TO ENTER', 0.2, 0.9);
  const title = hud('PALACIO DE BELLAS ARTES', 0.17, 0.72), sub = hud('Mexico City · 1904–1934', 0.26, 0.6);
  const bDiet = kit.bubble(scene, 'Diet?', [0, 0, 0], 1.0); bDiet.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5); nextB.visible = false;

  // =============== helpers & timeline ===============
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t18 = at(/^1\.8|^one$/i, T0(7) + 1) ?? T0(7) + 2.2;
  const sink = t => {
    let s = 1.8 * prog(t, T0(6) + 0.3, t18 - T0(6) - 0.3, ease.inOut);
    s += 0.5 * prog(t, T0(10), D(10), ease.linear);
    s += 1.7 * prog(t, T0(14) + 0.4, T0(15) + 1.0 - T0(14) - 0.4, ease.inOut);
    return s;
  };
  const palSq = t => 6 * prog(t, T0(4) + 0.5, D(4) - 0.4, ease.inOut) + 1.6 * prog(t, T0(8) + 0.5, T1(9) - T0(8) - 0.5, ease.out) + 1.2 * prog(t, T0(11), T1(12) - T0(11), ease.linear);
  const citySq = t => 3 * prog(t, T0(11) + 0.4, D(11), ease.inOut) + 2.5 * prog(t, T0(12) + 0.3, D(12), ease.inOut);
  const GX = -30.5, GZ = 26.5;   // Gus gag spot (forecourt, front-left corner)
  const FGX = -5, FGZ = 43.2;    // Gus final spot (plaza, top of the steps)

  on(t => {
    const si = sentAt(t);
    const sk = sink(t);
    // golden hour from the finale
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    const inStudio = si === 1 || si === 4 || si === 5 || si === 8 || si === 9 || si === 11 || si === 12;
    if (t < T0(18) - 0.2) {
      const tl = si === 6 || si === 7 ? Math.sin((t - T0(6)) * 2.2) * 130 : 0;   // time-lapse sun swing
      const cx = inStudio ? 0 : 0, cz = inStudio ? DZ : 0;
      sun.target.position.set(cx, 0, cz); sun.position.set(cx + 120 + tl, 200, cz + 140);
    } else { sun.target.position.set(0, 0, 0); }

    // ---- palace build, cladding, dome, sink ----
    palG.position.y = -sk;
    const rise = t < T0(2) ? 0 : prog(t, T0(2) + 0.2, D(2) - 0.4, ease.out);
    pal.body.scale.y = Math.max(0.001, rise); pal.body.visible = rise > 0.002;
    const clad = prog(t, T0(3), D(3) * 0.8);
    pal.wallMat.color.copy(steelGrey).lerp(marbleC, clad);
    pal.pil.forEach((m, k) => { const kk = prog(t, T0(3) + (k / pal.pil.length) * D(3) * 0.7, 0.3, ease.back); m.scale.set(1, Math.max(0.001, kk), 1); m.visible = kk > 0.01; });
    const domeK = t < T0(10) ? 0 : prog(t, T0(10) + 1.0, 2.2, ease.out);
    pal.dome.visible = domeK > 0.01; pal.dome.scale.setScalar(Math.max(0.01, domeK)); pal.dome.position.y = 22.2;
    scaff.visible = rise > 0.95 && t < T0(10) + 3.4; cr.group.visible = t >= T0(2) && t < T0(11);
    if (cr.group.visible) { const u = t < T0(10) ? (t - T0(2)) * 0.15 : 0; cr.aim(10 * Math.cos(u * 3), 36 + 6 * (1 - domeK) + 3 * Math.sin(u * 4), 10 * Math.sin(u * 3)); }
    forePeople.forEach((p, n) => { p.visible = t >= T0(10) && si !== 17; p.position.x = -36 + ((n * 5.1 + t * (1 + n % 3 * 0.3)) % 72); });
    arrows.forEach((c, n) => { c.visible = si === 3 && t > T0(3) + 0.8; const [x, z] = c.userData.home; c.position.set(x, 30 - sk + 3 * Math.abs(Math.sin(t * 5 + n)), z); });
    // hook ghost + splash
    const slam = T0(0) + 2.0;
    ghost.visible = si === 0 && t > slam - 0.6; if (ghost.visible) { const k = prog(t, slam - 0.6, 0.6, ease.in); ghost.position.y = 60 * (1 - k); const sq = t > slam ? 1 - 0.18 * Math.sin(Math.min(1, (t - slam) / 0.5) * Math.PI) : 1; ghost.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); }
    splash.forEach(s => { const u = t - slam; s.m.visible = si === 0 && u > 0 && u < 1.6; if (!s.m.visible) return; s.m.position.set(s.ex + Math.cos(s.a) * s.sp * u, s.up * u - 9.8 * u * u * 1.1 + 0.5, s.ez + Math.sin(s.a) * s.sp * u); });

    // ---- steps ----
    const dep = Math.max(sk, 0);
    steps.forEach((m, k) => {
      m.visible = dep > 0.25;
      const topY = -(k + 1) * dep / NST, bot = -dep - 0.3, h = Math.max(0.05, topY - bot);
      m.scale.y = h; m.position.set(0, bot + h / 2, PZ1 - (k + 0.5) * TREAD);
    });
    stepPeople.forEach((p, n) => {
      p.visible = si === 16 || si === 15;
      const u = ((t - T0(15)) * 0.11 + (n * 0.37) % 1) % 1, z = PZ1 + 3 - u * 15, x = -10 + (n * 7.3) % 20;
      const zz = Math.min(PZ1 + 3, z), sd = clamp((PZ1 - zz) / (NST * TREAD));
      p.position.set(x, -dep * sd, zz); p.rotation.y = Math.PI;
      p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08;
    });
    walkers.forEach(w => {
      if (w.east) { const z = -28 + (((w.z + 28) + w.v * t) % 66); w.p.position.set(78 + (w.ph % 3) * 1.5, Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, z); return; }
      const spd = si === 6 || si === 7 ? 9 : 1;
      let x = -110 + ((((w.x0 + 110) + w.v * spd * (t - (si >= 6 ? T0(6) : 0))) % 220) + 220) % 220;
      if (x > HX0 - 1 && x < HX1 + 1 && w.z > HZ0 - 1 && w.z < HZ1 + 1) x = HX0 - 1.5;
      w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, w.z); w.p.visible = !(si === 20 && Math.abs(x - FGX) < 4 && w.z < 47) && !((si === 15 || si === 14) && x > 40 && x < 56 && w.z < 54) && !(si === 16 && Math.abs(x) < 12 && w.z < 52);
    });
    // time-lapse: park trees grow
    const grow = si < 6 ? 0.75 : 0.75 + 0.45 * prog(t, T0(6), D(6) + D(7), ease.linear);
    parkTrees.forEach((tr, n) => { const b = tr.userData.s0 ?? (tr.userData.s0 = tr.scale.x); tr.scale.setScalar(b * grow); });

    // ---- pole / marker / ring / dim bar ----
    pole.visible = si === 6 || si === 7; marker.visible = pole.visible;
    marker.material.emissiveIntensity = 0.4 + 0.5 * Math.abs(Math.sin(t * 6));
    ring.visible = si === 14 || si === 15; dimBar.visible = si === 15;
    if (dimBar.visible) { const k = prog(t, T0(15) + 0.2, 0.8, ease.out), L = Math.max(0.01, dep * k); dimBar.scale.y = L; dimBar.position.y = -dep + L / 2; }

    // ---- 50 cm patch ----
    let pd = 0; if (si === 13) for (let k = 0; k < 4; k++) pd += 0.5 * prog(t, T0(13) + 0.5 + k * 0.62, 0.22, ease.in);
    patch.position.y = -pd; casing.visible = si >= 12 && si <= 14; casingCap.visible = casing.visible;

    // ---- studio: clay columns ----
    const pq = palSq(t), cq = citySq(t);
    const lakeK = t < T0(1) ? 0 : prog(t, T0(1) + 0.2, 1.5, ease.inOut);
    lake.visible = t < T0(1) + 1.7; lake.scale.y = Math.max(0.01, 1 - lakeK); lake.position.y = CT;
    lakeRipples.forEach((m, k) => { m.visible = lake.visible && lakeK < 0.9; m.position.y = CT + 10 * (1 - lakeK) + 0.05; m.position.x = -60 + k * 13 + Math.sin(t * 2 + k) * 2; });
    cols.forEach((c, i) => {
      const comp = pq * c.w + cq, h = CH0 - comp;
      c.clay.scale.y = h; c.clay.position.y = CB + h / 2;
      c.top.position.y = -comp;
      c.blds.forEach((b, k) => { const kk = prog(t, T0(1) + 1.6 + i * 0.08 + k * 0.1, 0.4, ease.back); b.scale.set(1, Math.max(0.001, kk), 1); b.visible = kk > 0.01; });
      c.drops.forEach(d => {
        const e = clamp((comp - d.th * 9) / 1.4);
        d.m.visible = e < 1;
        if (!d.m.visible) return;
        const y = CB + d.fy * h;
        d.m.position.set(c.x + d.fx + d.sx * e * 5, y + 4 * e - 22 * e * e, BD / 2 + 0.2 + e * 9);
        d.m.scale.setScalar(0.85 * (1 - e * 0.5) * (1 + 0.08 * Math.sin(t * 6 + d.fx)));
      });
    });
    const cmid = pq + cq;
    const dropIn = t < T0(4) ? 1 : prog(t, T0(4), 0.5, ease.in);
    mini.root.visible = t >= T0(4); mini.root.position.set(0, -cmid + 30 * (1 - dropIn), 0);
    origLine.visible = si >= 4;
    groutPipes.forEach((m, k) => kit.growRod(m, si === 8 || si === 9 ? prog(t, T0(8) + 0.4 + k * 0.15, 0.9, ease.out) : 0));
    groutBlobs.forEach((m, k) => { const g = si === 8 || si === 9 ? prog(t, T0(8) + 1.4 + k * 0.12, 0.8, ease.back) : 0; m.visible = g > 0.01; m.scale.setScalar(Math.max(0.01, g * (2.2 + (k % 3) * 0.6))); m.position.y = [-20, -27, -14, -22, -31][k % 5] - (pq - 6) * 0.5; });
    downArrow.visible = si === 9; downArrow.position.set(0, 31 - cmid + 1.5 * Math.abs(Math.sin(t * 4)), 0);
    wells.forEach(w => {
      w.g.visible = si === 12 || si === 11; w.g.position.set(w.s * 60, -cq, 0); w.pipe.visible = w.g.visible;
      w.beam.rotation.z = Math.sin(t * 4 + w.s) * 0.35;
      w.flow.forEach((m, k) => { m.visible = si === 12; const u = ((t - T0(12)) * 0.9 + k / w.flow.length) % 1; m.position.set(w.s * 60, lerp(-54, 2 - cq, u), BD / 2 + 1.6); if (u > 0.92) m.position.x += w.s * (u - 0.92) * 60; });
    });
    // sponge
    const PC = 1.05, pu = t - (T0(5) + 0.5), pk = si === 5 && pu > 0 ? (0.55 + 0.45 * prog(t, T0(5) + 0.5, 2.5, ease.linear)) * Math.abs(Math.sin(Math.PI * pu / PC)) : 0;
    const sh = 8 * (1 - 0.5 * pk);
    sponge.scale.set(1 + 0.08 * pk, 1 - 0.5 * pk, 1 + 0.08 * pk);
    press.position.y = FL + sh + 5 + (si === 5 ? (pu < 0 ? 6 * (1 - prog(t, T0(5), 0.5, ease.in)) : 0) : 12);
    spongeDrops.forEach(d => { const u = pu < 0 ? -1 : ((pu - d.d0 * 0.5) % PC + PC) % PC; d.m.visible = si === 5 && pu > 0.1 && u > 0 && u < PC; if (!d.m.visible) return; d.m.position.set(SPX + Math.cos(d.a) * (9 + d.v * u), FL + d.y0 * (1 - 0.5 * pk) + d.up * u - 9.8 * u * u, 10 + Math.sin(d.a) * (6 + d.v * u)); if (d.m.position.y < FL + 0.3) d.m.position.y = FL + 0.3; });

    // ---- Gus ----
    gus.visible = false; bscale.visible = false; flyNeedle.visible = false;
    if (si === 17) {
      gus.visible = true; bscale.visible = true;
      const u = t - T0(17), push = prog(t, T0(17) + 0.3, 1.4, ease.inOut);
      const sx = GX, sz = lerp(GZ + 0.2, PD / 2 + 1.4, push);
      bscale.position.set(sx, -dep, sz); bscale.rotation.y = 0;
      gus.scale.setScalar(0.9); gus.rotation.y = Math.PI / 2 * (1 - 2 * prog(t, T0(17) + 3.3, 0.7));
      gus.position.set(sx, -dep + Math.abs(Math.sin(u * 9)) * 0.15 * (push < 1), sz + 1.55);
      const spinT = T0(17) + 1.9, spin = Math.max(0, t - spinT);
      needleP.rotation.y = -spin * spin * 9;
      const off = T0(17) + 3.1;
      needle.visible = t < off;
      if (t >= off) { const v = t - off; flyNeedle.visible = v < 1.6; flyNeedle.position.set(sx + v * 1.2, -dep + 0.35 + 6 * v - 4.9 * v * v * 1.5, sz + 0.5 + v * 0.8); flyNeedle.rotation.set(v * 20, v * 14, 0); }
      gus.userData.flap(t, (push > 0 && push < 1 && Math.sin(u * 5) > 0.2) || (t > off && t < off + 0.8));
      bDiet.visible = t > off + 0.4; if (bDiet.visible) { bDiet.position.set(gus.position.x + 0.3, gus.position.y + 1.6, gus.position.z); pop(bDiet, t, off + 0.4); }
    } else if (si === 20) {
      gus.visible = true; const u = t - T0(20);
      gus.scale.setScalar(0.55);
      gus.position.set(FGX, (u < 0.4 ? 0.6 * (1 - prog(t, T0(20), 0.4, ease.out)) : 0), FGZ);
      gus.rotation.y = -Math.PI / 2 + 0.75 + Math.sin(u * 2.4) * 0.12; gus.userData.flap(t, u < 0.4 || (u > 1.3 && u < 1.8));
    }
    if (si !== 17) bDiet.visible = false;
    nextB.visible = si === 20 && t > T0(20) + 0.5;
    if (nextB.visible) { const rt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); nextB.position.set(FGX, 0.62, FGZ).addScaledVector(rt, 0.7); pop(nextB, t, T0(20) + 0.5); }

    // ---- HUD ----
    show(Llake, t, T0(1) + 0.3, T0(2)); show(Lwater, t, at(/water/i, T0(1)) ?? T0(1) + 3, T0(2));
    show(L1904, t, at(/nineteen|1904/i, T0(2)) ?? T0(2) + 2.2, T0(3)); show(Lheavy, t, at(/heavy/i, T0(3)) ?? T0(3) + 2, T0(4));
    show(Lsqueeze, t, at(/squeeze/i, T0(4)) ?? T0(4) + 2.5, T0(5)); show(Lsponge, t, T0(5) + 0.3, T0(6));
    show(Lyears, t, T0(6) + 0.6, T0(7)); show(L18, t, t18, T0(8));
    show(Lgrout, t, at(/cement/i, T0(8)) ?? T0(8) + 2.4, T0(9)); show(Lstill, t, T0(9) + 1.2, T0(10));
    show(L1934, t, at(/nineteen|1934/i, T0(10) + 1.5) ?? T0(10) + 3.2, T0(11));
    show(Lcity, t, T0(11) + 0.8, T0(13)); show(Lwells, t, T0(12) + 0.3, T0(13));
    show(L50, t, at(/fifty|^50/i, T0(13)) ?? T0(13) + 2, T0(14));
    show(Ldeeper, t, at(/deeper/i, T0(14)) ?? T0(14) + 2, T0(15)); show(L4, t, at(/four|^4/i, T0(15)) ?? T0(15) + 1.5, T0(16));
    show(Lsteps, t, at(/steps/i, T0(16)) ?? T0(16) + 1.5, T0(17));
    show(title, t, T0(19) + 0.5, T0(20)); show(sub, t, T0(19) + 1.0, T0(20));
  });

  // =============== camera ===============
  const dir = withBandGuard(withFollow(new Director(camera)), scene);
  { const f0 = dir.follow;   // gentle hand-held sway, scaled by distance to the subject
    dir.follow = (t0, fn, fov, amp = 0.024) => f0(t0, (t, u) => { const r = fn(t, u), [x, y, z] = r.pos, [a, b, c] = r.look;
      const d = Math.hypot(x - a, y - b, z - c) * amp; return { pos: [x + Math.sin(t * 2.3) * d, y + Math.sin(t * 3.1 + 1) * d * 0.5, z + Math.cos(t * 1.9) * d], look: r.look }; }, fov); }
  const V = (x, y, z) => [x, y, z];
  const st = (x, y, z) => [x, y, z + DZ];
  // S0 hook: fast low run along the avenue tree row, then the ghost palace slams down and splashes
  dir.follow(0, (t, u) => { const k = 0.75 * u + 0.25 * ease.out(u); const x = -118 + 112 * k; return { pos: V(x, 2.6 + 9 * k * k, 66 + 14 * k * k), look: V(x * 0.35 + 8 * k, 4 + 6 * k, 10) }; }, 58);
  // S1 studio: lake drains off the cutaway, push in on the wet clay
  dir.follow(T0(1), (t, u) => ({ pos: st(lerp(44, 14, u), lerp(4, -8, u), lerp(88, 64, u)), look: st(lerp(10, 2, u), lerp(-6, -12, u), 20) }));
  // S2-S3 palace rises and gets its marble: tightening orbit
  dir.follow(T0(2), (t, u) => { const a = 0.95 - 1.25 * u, r = 82 - 22 * u; return { pos: V(Math.sin(a) * r, 14 + 12 * u, Math.cos(a) * r + 6), look: V(0, 10 + 4 * u, 0) }; });
  // S4 studio: palace drops on the clay; water squeezes out
  dir.follow(T0(4), (t, u) => ({ pos: st(lerp(-34, -12, u), lerp(-2, -10, u), lerp(76, 60, u)), look: st(lerp(-4, 0, u), lerp(-6, -10, u), 20) }));
  // S5 sponge press
  dir.follow(T0(5), (t, u) => { const a = 1.2 - 2.2 * u, r = 36 - 7 * u; return { pos: st(SPX + Math.sin(a) * r, FL + 13 - 4 * u, 10 + Math.cos(a) * r), look: st(SPX, FL + 5, 10) }; });
  // S6-S7 time-lapse sinking, ending close on the measuring pole
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: V(lerp(-92, -47, k), lerp(16, 3.6, k), lerp(78, 54, k)), look: V(lerp(-24, -36, k), lerp(4, -1.4, k), lerp(20, 39, k)) }; });
  // S8-S9 studio: grout pipes
  dir.follow(T0(8), (t, u) => ({ pos: st(lerp(52, -26, u), lerp(2, -10, u), lerp(68, 56, u)), look: st(lerp(14, -6, u), lerp(-8, -14, u), 20) }));
  // S10 dome rises: climb past the cornice
  dir.follow(T0(10), (t, u) => ({ pos: V(lerp(52, 26, u), lerp(16, 40, u) - sink(t), lerp(66, 44, u)), look: V(0, 24 - sink(t) + 8 * u, 0) }));
  // S11-S12 studio: whole city sinks, wells pump
  dir.follow(T0(11), (t, u) => ({ pos: st(lerp(46, -62, u), lerp(-2, -8, u), lerp(84, 70, u)), look: st(lerp(20, -52, u), lerp(-12, -14, u), 20) }));
  // S13 street patch drops in steps around the well casing
  dir.follow(T0(13), (t, u) => ({ pos: V(lerp(34, 49, u), lerp(7, 3.4, u), lerp(30, 43, u)), look: V(lerp(55, 59, u), -1.2, lerp(48, 52, u)) }));
  // S14-S15 palace sinks below the plaza: east side, down at the pit corner
  dir.follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: V(lerp(84, 49, k), lerp(14, 3.2, k), lerp(78, 49, k)), look: V(lerp(20, 34, k), lerp(4, -2.5, k), lerp(14, 32, k)) }; });
  // S16 down the steps with the visitors
  dir.follow(T0(16), (t, u) => ({ pos: V(lerp(23, 15, u), lerp(2.6, 0.4, u), lerp(41, 37, u)), look: V(lerp(2, 0, u), lerp(-2.2, -2.6, u), lerp(36, 35, u)) }));
  // S17 Gus and the bathroom scale
  dir.follow(T0(17), (t, u) => { const y = -sink(t), a = 1.35 - 2.25 * u, r = 3.3 - 0.5 * u, cz = lerp(GZ + 0.2, PD / 2 + 1.4, prog(t, T0(17) + 0.3, 1.4, ease.inOut)) + 0.8; return { pos: V(GX + Math.sin(a) * r, y + 2.1 - 0.6 * u, Math.max(cz + Math.cos(a) * r, 25.2)), look: V(GX, y + 0.45, cz) }; });
  // S18 golden orbit
  dir.follow(T0(18), (t, u) => { const a = -0.7 + 1.3 * u, r = 118 - 28 * u; return { pos: V(Math.sin(a) * r, 34 - 12 * u, Math.cos(a) * r), look: V(0, 12, 0) }; });
  // S19 hero rise from the plaza
  dir.follow(T0(19), (t, u) => ({ pos: V(lerp(-46, -18, u), lerp(2.5, 14, u), lerp(96, 74, u)), look: V(0, 16, 0) }));
  // S20 Gus close: arcing in toward him
  dir.follow(T0(20), (t, u) => { const d = 5.6 - 0.7 * u, a = 1.5 - 1.6 * u; return { pos: V(FGX + Math.sin(a) * d, 1.15, FGZ + Math.cos(a) * d), look: V(FGX + 0.1, 1.4, FGZ) }; });

  const PU = [T0(0) + 2.0, T0(4), T0(6), t18, at(/nineteen|1904/i, T0(2)), at(/heavy/i, T0(3)), at(/nineteen|1934/i, T0(10) + 1.5), T0(11), at(/fifty|^50/i, T0(13)), T0(14), at(/four|^4/i, T0(15)), T0(17) + 3.1, T0(19) + 0.5];
  dir.punch(PU.filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.3, at(/nineteen|1904/i, T0(2)), at(/heavy/i, T0(3)), at(/squeeze/i, T0(4)), t18, at(/cement/i, T0(8)), T0(11) + 0.8, at(/fifty|^50/i, T0(13)), at(/four|^4/i, T0(15)), T0(17) + 3.5, T0(19) + 0.5, T0(20) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(0) + 2.0, type: 'thud' }, { t: T0(4) + 0.5, type: 'thud' }, { t: T0(5) + 0.6, type: 'thud' }, { t: T0(17) + 3.1, type: 'ding' }, { t: T0(10) + 3.2, type: 'ding' });
  for (let k = 0; k < 4; k++) sfx.push({ t: T0(13) + 0.72 + k * 0.62, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

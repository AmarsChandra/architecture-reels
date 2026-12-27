// Tropical Islands (former airship hangar, south of Berlin) — scene + shot list. One block per sentence.
import { withFollow, H, insideHall, airship, trussArch, palm, pine, deckChair, latticeTower, snowField } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, NS = S.length;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const inS = (t, i) => t >= T0(i) && (i + 1 >= NS ? true : t < T0(i + 1));
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const atS = (re, i) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w.toLowerCase())); return w ? w.s : null; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const { R, CY, XC, AX } = H;

  scene.fog.near = 380; scene.fog.far = 1500;

  // ---------------- world: snowy former airfield ----------------
  kit.plane(scene, [5000, 5000], 0xe9eef3, [0, 0, 0]);
  kit.plane(scene, [560, 330], 0xcfd4d8, [0, 0.04, 0]);                         // old apron
  kit.box(scene, [1600, 0.1, 60], 0xbcc2c8, [0, 0.02, -330]);                   // old runway
  for (let x = -760; x < 760; x += 40) kit.box(scene, [18, 0.12, 1.6], 0xf4f6f8, [x, 0.03, -330]);
  kit.plane(scene, [440, 90], 0xa9b0b7, [0, 0.06, 195]);                        // parking
  for (let x = -210; x <= 210; x += 6) for (const z of [160, 182, 208, 230]) kit.box(scene, [0.25, 0.1, 6], 0xf4f6f8, [x, 0.07, z]);
  kit.box(scene, [1600, 0.12, 14], 0x8f979f, [0, 0.03, 268]);                   // road
  const rc = rng(21), parked = [];
  for (let n = 0; n < 150; n++) {
    const x = -207 + Math.floor(rc() * 70) * 6, z = [163, 179, 211, 227][n % 4];
    if (rc() < 0.25) continue;
    parked.push(kit.car(scene, [x, 0, z], P.cars[n % P.cars.length], Math.PI / 2));
  }
  const movers = [];
  for (let n = 0; n < 10; n++) movers.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % P.cars.length], n % 2 ? Math.PI : 0), z: n % 2 ? 271 : 265, v: (n % 2 ? -1 : 1) * (14 + n), x0: n * 160 });
  on(t => movers.forEach(m => { const x = -800 + (((m.x0 + m.v * t) % 1600) + 1600) % 1600; m.c.position.set(x, 0, m.z); }));
  const rp = rng(33);
  for (let n = 0; n < 360; n++) {
    const a = rp() * Math.PI * 2, r = 330 + rp() * 420, x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r;
    if (z > 140 && z < 300 && Math.abs(x) < 520) continue;
    if (Math.abs(z + 330) < 45) continue;
    pine(kit, scene, [x, 0, z], 1.6 + rp() * 1.4);
  }
  for (let n = 0; n < 40; n++) pine(kit, scene, [-300 + n * 15 + rp() * 6, 0, 300 + rp() * 25], 1.4 + rp());
  const visitors = kit.crowd(scene, 50, [-180, 150, 180, 240], 0, 5);

  // ---------------- snow ----------------
  const snow = snowField(scene, 6000, [180, 120, 180], 0.8);
  let hallClosed = false;   // snow is hidden inside the hall once the skin exists

  // ---------------- construction site (hook) ----------------
  const site = new THREE.Group(); scene.add(site);
  const scaff = [], rs = rng(4), scM = kit.mat(0xd9a441);
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(), side = n % 2 ? 1 : -1, x = -100 + n * 25, z = side * 40, h = 24 + rs() * 34;
    g.position.set(x, 0, z); site.add(g);
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) kit.rod(g, [dx, 0, dz], [dx, h, dz], 0.3, 0, { material: scM });
    for (let y = 6; y < h; y += 6) { kit.box(g, [7, 0.4, 7], 0x8a6b45, [0, y, 0]); kit.rod(g, [-3, y - 6, -3], [3, y, -3], 0.18, 0, { material: scM }); }
    const ws = []; for (let k = 0; k < 2; k++) ws.push(kit.person(g, [0, 6 * (1 + Math.floor(rs() * Math.max(1, (h - 6) / 6))) + 0.2, 0], 1.3));
    scaff.push({ g, ws, h });
  }
  const siteCrew = kit.crowd(site, 40, [-130, -60, 130, 60], 0, 12).filter(p => Math.abs(p.position.z) > 22);
  const cranes = [kit.crane(scene, [-30, -85], 105, 60), kit.crane(scene, [70, -80], 105, 60), kit.crane(scene, [-150, 125], 140, 70), kit.crane(scene, [150, -130], 140, 70)];
  const lifts = cranes.map(() => kit.box(scene, [10, 2, 6], 0xd3d9e1, [0, 0, 0], { center: true }));

  // ---------------- the airship ----------------
  const ship = airship(kit, scene);
  const shipMats = []; ship.group.traverse(o => o.isMesh && shipMats.push(o));

  // ---------------- naive options ----------------
  const colM = kit.mat(0x8b939b);
  const bumpCol = kit.box(scene, [6, 110, 6], 0, [152, 0, 0], { material: colM });
  const warn = kit.label(scene, '!', [0, 0, 0], 22, { color: '#ff4a2e', stroke: '#ffffff' });
  // flat roof: tiles + perimeter posts + interior columns
  const roof = new THREE.Group(); scene.add(roof);
  const tiles = [], RY = 95;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
    const x = -165 + i * 30, z = -90 + j * 30;
    const m = kit.box(roof, [29.6, 4, 29.6], (i + j) % 2 ? 0xb9c0c7 : 0xaeb6bf, [x, 0, z]);
    m.userData = { x, z, d: Math.min(1, Math.hypot(x / 180, z / 105)) };
    tiles.push(m);
  }
  const posts = [], cols = [];
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 7; j++) {
    const x = -180 + i * 30, z = -105 + j * 30, edge = i === 0 || i === 12 || j === 0 || j === 7;
    if (!edge && Math.abs(z) < 40 && Math.abs(x) < 130) continue;   // keep the airship's own footprint clear
    const m = kit.box(scene, [3.2, RY, 3.2], 0, [x, 0, z], { material: colM });
    (edge ? posts : cols).push(m);
  }
  const lblStuck = kit.label(scene, 'STUCK!', [0, 0, 0], 16, { color: '#ff4a2e' });
  // heavy frame
  const heavy = new THREE.Group(); scene.add(heavy);
  const hvM = kit.mat(0x5d656d, { metalness: 0.3, roughness: 0.6 });
  const portals = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); g.position.x = -180 + n * 60; heavy.add(g);
    kit.box(g, [9, 30, 222], 0, [0, RY, 0], { material: hvM });
    for (let k = -5; k <= 5; k++) kit.box(g, [9.4, 30, 1.2], 0x454c53, [0, RY, k * 20]);
    for (const z of [-106, 106]) kit.box(g, [12, RY, 12], 0, [0, 0, z], { material: hvM });
    portals.push(g);
  }
  for (let n = 0; n < 6; n++) kit.box(heavy, [60, 10, 6], 0x4b5259, [-150 + n * 60, RY + 20, 106]);
  const cracks = new THREE.Group(); scene.add(cracks);
  const rk = rng(8);
  portals.forEach(p => { for (const z of [-106, 106]) for (let k = 0; k < 6; k++) { const m = kit.box(cracks, [24 + rk() * 14, 0.15, 1.4], 0x3a3f45, [p.position.x, 0.08, z]); m.rotation.y = k / 6 * Math.PI * 2 + rk(); m.position.x += Math.cos(m.rotation.y) * 12; m.position.z -= Math.sin(m.rotation.y) * 12; } });
  const dust = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 0), kit.mat(0xd8d2c6, { transparent: true, opacity: 0.7, unique: true })); m.position.set(-180 + (n % 7) * 60, 3, n < 7 ? 112 : -112); scene.add(m); dust.push(m); }
  const lblHeavy = kit.label(scene, 'TOO HEAVY', [0, 0, 0], 16, { color: '#ff4a2e' });

  // ---------------- the real thing: arches, bracing, skin, gates ----------------
  const arches = AX.map(x => { const g = new THREE.Group(); g.position.set(x, CY, 0); scene.add(g); trussArch(kit, g, R); return g; });
  const feet = [], footM = kit.mat(0xb9b2a6, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0 });
  AX.forEach(x => [-1, 1].forEach(s => feet.push(kit.box(scene, [12, 7, 14], 0, [x, 0, s * (R + 1)], { material: footM }))));
  // glowing curve (the twist)
  const glowM = kit.mat(0xffa43a, { unique: true, emissive: 0xff8a1a, emissiveIntensity: 1.2 });
  const glow = [];
  for (let k = 0; k < 24; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + 1, 1.6, 6, 6, Math.PI / 24 + 0.01), glowM); t.rotation.order = 'YXZ'; t.rotation.y = Math.PI / 2; t.rotation.x = 0; t.position.set(0, CY, 0); t.rotation.z = 0; t.userData.k = k; scene.add(t); glow.push(t); }
  glow.forEach(g => { const k = g.userData.k; g.geometry.rotateZ(k * Math.PI / 24); });
  // load arrows
  const arrowM = kit.mat(0xff5a2a, { unique: true, emissive: 0xff5a2a, emissiveIntensity: 0.8 });
  const arrows = [];
  for (let n = 0; n < 5; n++) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(3.4, 8, 8), arrowM); scene.add(m); arrows.push({ m, n, s, k }); }
  const lblLoad = kit.label(scene, 'INTO THE GROUND', [0, 0, 0], 7);
  // bracing
  const braceM = kit.mat(0x8e959c, { metalness: 0.3 });
  const braces = [];
  for (let n = 0; n < 4; n++) for (let k = 0; k < 12; k++) {
    const a0 = (k + 0.5) / 13 * Math.PI, a1 = (k + 1.5) / 13 * Math.PI, rr = R - 1.5;
    const p = (x, a) => [x, CY + Math.sin(a) * rr, -Math.cos(a) * rr];
    braces.push(kit.rod(scene, p(AX[n] + 1.5, a0), p(AX[n + 1] - 1.5, a1), 0.45, 0, { material: braceM }));
    braces.push(kit.rod(scene, p(AX[n] + 1.5, a1), p(AX[n + 1] - 1.5, a0), 0.45, 0, { material: braceM }));
  }
  // skin strips (4 bays x 12 strips over the half-circle); strip j: theta in [j, j+1] * PI/12, j < 6 = front (+z)
  const skinM = kit.mat(0xf1f3f5, { unique: true, roughness: 0.8 }); skinM.side = THREE.DoubleSide;
  const skinM2 = kit.mat(0xe3e8ec, { unique: true, roughness: 0.8 }); skinM2.side = THREE.DoubleSide;
  const foilM = kit.mat(0xbfe6ff, { unique: true, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 1 }); foilM.side = THREE.DoubleSide;
  const BAYS = [[-XC, -35], [-35, 0], [0, 35], [35, XC]], strips = [];
  BAYS.forEach(([x0, x1], b) => {
    for (let j = 0; j < 12; j++) {
      const foil = (b === 1 || b === 2) && j >= 1 && j <= 3;
      const geo = new THREE.CylinderGeometry(R - 1, R - 1, x1 - x0, 6, 1, true, j * Math.PI / 12, Math.PI / 12); geo.rotateZ(Math.PI / 2);
      const m = new THREE.Mesh(geo, (j + b) % 2 ? skinM : skinM2); m.position.set((x0 + x1) / 2, CY, 0); m.castShadow = true; m.receiveShadow = true;
      m.userData = { b, j, front: j < 6, foil, base: m.material }; scene.add(m); strips.push(m);
    }
  });
  // foil cushion grid (shown when the foil goes clear)
  const foilGrid = new THREE.Group(); scene.add(foilGrid);
  const gridM = kit.mat(0xffffff, { roughness: 0.4 });
  for (let x = -35; x <= 35; x += 7) { const pts = []; for (let k = 0; k <= 12; k++) { const a = (1 + 3 * k / 12) * Math.PI / 12; pts.push(new THREE.Vector3(x, CY + Math.sin(a) * (R - 0.6), Math.cos(a) * (R - 0.6))); } foilGrid.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.25, 4), gridM)); }
  for (let k = 0; k <= 6; k++) { const a = (1 + 3 * k / 6) * Math.PI / 12; kit.rod(foilGrid, [-35, CY + Math.sin(a) * (R - 0.6), Math.cos(a) * (R - 0.6)], [35, CY + Math.sin(a) * (R - 0.6), Math.cos(a) * (R - 0.6)], 0.25, 0, { material: gridM }); }
  // gates: 2 ends x 8 shell segments (quarter sphere), segments slide behind the outermost one on each side
  const gateM = kit.mat(0xe9edf0, { unique: true, roughness: 0.75 }); gateM.side = THREE.DoubleSide;
  const gateM2 = kit.mat(0xdde3e8, { unique: true, roughness: 0.75 }); gateM2.side = THREE.DoubleSide;
  const ribM = kit.mat(0x7d858e, { metalness: 0.3 });
  const wedges = [];
  for (const end of [1, -1]) for (let k = 0; k < 8; k++) {
    const piv = new THREE.Group(); piv.position.set(end * XC, CY, 0); scene.add(piv);
    const ph0 = (end > 0 ? Math.PI / 2 : -Math.PI / 2) + k * Math.PI / 8;
    const geo = new THREE.SphereGeometry(R - 1, 5, 10, ph0, Math.PI / 8, 0, Math.PI / 2);
    const m = new THREE.Mesh(geo, k % 2 ? gateM : gateM2); m.castShadow = true; m.receiveShadow = true; piv.add(m);
    const pts = []; for (let s = 0; s <= 12; s++) { const th = s / 12 * Math.PI / 2, rr = R - 0.3; pts.push(new THREE.Vector3(-rr * Math.cos(ph0) * Math.sin(th), rr * Math.cos(th), rr * Math.sin(ph0) * Math.sin(th))); }
    piv.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.7, 5), ribM));
    const zMid = Math.sin(ph0 + Math.PI / 16);
    const steps = k <= 3 ? -k : 7 - k;
    wedges.push({ piv, end, k, front: zMid > 0, steps });
  }
  // track rails on the ground at each end (detail for the door shots)
  for (const end of [1, -1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R + 2, 0.8, 4, 48, Math.PI), kit.mat(0x5a6168)); t.rotation.x = -Math.PI / 2; t.rotation.z = end > 0 ? -Math.PI / 2 : Math.PI / 2; t.position.set(end * XC, 0.4, 0); scene.add(t); }

  // dimension lines
  const dimM = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const dimL = kit.rod(scene, [-XC - R, 3, 140], [XC + R, 3, 140], 1.2, 0, { material: dimM });
  const dimW = kit.rod(scene, [-XC - R - 30, 3, -R], [-XC - R - 30, 3, R], 1.2, 0, { material: dimM });
  const dimH = kit.rod(scene, [-XC - 10, 0, 128], [-XC - 10, CY + R, 128], 1.2, 0, { material: dimM });
  const lbl360 = kit.label(scene, '360 m', [0, 22, 150], 30), lbl210 = kit.label(scene, '210 m', [-XC - R - 30, 24, 20], 30), lbl107 = kit.label(scene, '107 m', [-XC - 10, CY + R + 22, 128], 30);

  // door crew at the east end
  const doorCrew = new THREE.Group(); scene.add(doorCrew);
  const crewP = kit.crowd(doorCrew, 26, [185, 15, 235, 95], 0, 61);
  const tugs = [kit.car(doorCrew, [200, 0, 40], 0xf2b632, 0.4), kit.car(doorCrew, [215, 0, 75], 0xe86a5c, -0.3), kit.car(doorCrew, [192, 0, 62], 0x4f8fd6, 1.2)];
  tugs.forEach(c => c.scale.setScalar(1.6));
  for (let k = 0; k < 6; k++) { const g = new THREE.Group(); g.position.set(182 + k * 9, 0, 100 - k * 14); doorCrew.add(g); kit.box(g, [2, 1, 2], 0xff6b3d, [0, 0, 0]); kit.box(g, [0.6, 1.2, 0.6], 0xffffff, [0, 1, 0]); }
  // lattice tower lying down
  const tower = new THREE.Group(); scene.add(tower); latticeTower(kit, tower, 300, 60, 0x6e5a48); tower.position.set(-130, 36, 0);
  const lblTower = kit.label(scene, 'EIFFEL TOWER', [10, 100, 30], 12); lblTower.visible = false;

  // ---------------- the resort inside ----------------
  const resort = new THREE.Group(); scene.add(resort);
  const floorM = kit.mat(0xd9cfb8);
  kit.box(resort, [2 * XC, 0.3, 2 * R - 2], 0, [0, 0.06, 0], { material: floorM });
  for (const end of [1, -1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(R - 1, 32, end > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), floorM); c.rotation.x = -Math.PI / 2; c.position.set(end * XC, 0.2, 0); c.receiveShadow = true; resort.add(c); }
  kit.box(resort, [150, 0.5, 70], 0xf0dcae, [-40, 0.1, 62]);                    // sand
  const lagoon = kit.box(resort, [80, 0.4, 36], 0x4fc3d9, [-42, 0.3, 52], { roughness: 0.2 });
  const sea2 = kit.box(resort, [36, 0.4, 26], 0x5fd0e0, [40, 0.3, 30], { roughness: 0.2 });
  const islands = [[-50, 52, 6], [-20, 48, 4]].map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1, 1.2, 10), kit.mat(0xf0dcae)); m.position.set(x, 0.4, z); resort.add(m); return m; });
  const palms = [], rpl = rng(17);
  const palmSpots = [];
  for (let n = 0; n < 9; n++) palmSpots.push([-108 + n * 17 + rpl() * 5, 80 + rpl() * 4]);
  for (let n = 0; n < 10; n++) palmSpots.push([-105 + n * 15 + rpl() * 5, 26 + rpl() * 6]);
  palmSpots.push([-50, 52], [-20, 48]);
  palmSpots.forEach(([x, z], n) => { if (!insideHall(x, 16, z, -6)) return; palms.push(palm(kit, resort, [x, 0.3, z], 0.95 + rpl() * 0.4, n)); });
  // rainforest: dense crowns at the back and the east end
  const forest = [], rf = rng(23), fM = [0x2f7a3f, 0x3f9a4a, 0x2a6b3a, 0x58b257].map(c => kit.mat(c));
  for (let n = 0; n < 230; n++) {
    const x = -150 + rf() * 300, z = -95 + rf() * 120;
    const xx = n % 3 === 0 ? 70 + rf() * 80 : x, zz = n % 3 === 0 ? -40 + rf() * 100 : z;
    const s = 4 + rf() * 6;
    if (!insideHall(xx, s * 2.6, zz, -8) || (zz > 15 && xx < 55)) continue;
    const g = new THREE.Group(); g.position.set(xx, 0, zz); resort.add(g);
    kit.rod(g, [0, 0, 0], [0, s * 1.6, 0], s * 0.08, 0x7a5a3a);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), fM[n % 4]); c.position.y = s * 1.9; c.castShadow = true; g.add(c);
    forest.push(g);
  }
  // tropical village huts
  for (let n = 0; n < 6; n++) { const x = 60 + n * 13, z = 70 - (n % 2) * 10; kit.box(resort, [8, 5, 8], 0xd8b98a, [x, 0, z]); const r = new THREE.Mesh(new THREE.ConeGeometry(7.5, 6, 4), kit.mat(0xa8763e)); r.position.set(x, 8, z); r.rotation.y = Math.PI / 4; r.castShadow = true; resort.add(r); }
  const swimmers = [], rsw = rng(31);
  for (let n = 0; n < 30; n++) { const p = kit.person(resort, [-80 + rsw() * 76, -0.6, 36 + rsw() * 32], 1.2); swimmers.push(p); }
  const strollers = kit.crowd(resort, 40, [-110, 70, 40, 94], 0.35, 41).filter(p => insideHall(p.position.x, 2, p.position.z, -2));
  const chairs = [];
  for (let n = 0; n < 14; n++) chairs.push(deckChair(kit, resort, [-100 + n * 9, 0.35, 90 + (n % 2) * 2], n % 3 ? 0xe8402f : 0x4f8fd6, n % 2 === 0));
  const CH = [18, 0.35, 95];
  const gusChair = deckChair(kit, resort, CH, 0xf2c14e, true);
  const drink = new THREE.Group(); resort.add(drink); drink.position.set(CH[0] - 0.9, 0.35, CH[2] + 0.4);
  kit.box(drink, [0.5, 0.6, 0.5], 0x7d6a55, [0, 0, 0]);
  kit.box(drink, [0.35, 0.5, 0.35], 0xff8a3d, [0, 0.6, 0]);
  { const u = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.2, 6), kit.mat(0xff6bb5)); u.position.set(0.1, 1.45, 0); drink.add(u); kit.rod(drink, [0, 0.9, 0], [0.1, 1.4, 0], 0.03, 0xffffff); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), kit.mat(0xff5a5a)); ball.position.set(-60, 1, 80); resort.add(ball);
  const lbl26 = kit.label(scene, '≈ 26 °C', [0, 0, 0], 10, { color: '#ffd35a' });
  // sunbeams through the foil
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false });
  const beams = [];
  for (let n = 0; n < 5; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 13, 70, 10, 1, true), beamM); m.position.set(-28 + n * 14, 38, 62 + (n % 2) * 6); m.rotation.x = 0.35; scene.add(m); beams.push(m); }
  const lblFoil = kit.label(scene, '20,000 m² CLEAR FOIL', [0, 0, 0], 13);

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const bubGus = kit.bubble(scene, 'Never leaving!', [0, 0, 0], 2.4);
  const title = kit.label(scene, 'TROPICAL ISLANDS', [0, 0, 0], 8);
  const sub = kit.label(scene, 'Brandenburg · Germany', [0, 0, 0], 4.2, { weight: 700 });
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6);
  const GUS_TOP = [0, CY + R + 1.7, 0];

  [warn, lblStuck, lblHeavy, lblLoad, lbl360, lbl210, lbl107, lbl26, lblFoil, bubGus, title, sub, nextB].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const tSkin0 = T0(9) + D(9) * 0.35, tSkin1 = T1(9) - 0.5;
  const gateT = T0(14) + 0.3, gateD = Math.min(2.6, D(14) * 0.5);
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    // ----- site + airship assembly (S0) -----
    site.visible = t < T0(1);
    scaff.forEach((s, n) => s.ws.forEach((p, k) => { p.position.x = Math.sin(t * 1.6 + n + k * 2) * 2.4; }));
    siteCrew.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -130 + (((x0 + 130) + t * (2 + (n % 4) * 0.6)) % 260); });
    cranes.forEach((c, n) => {
      const craneOn = n < 2 ? t < T0(1) : (t >= T0(6) && t < T0(10));
      c.group.visible = craneOn; lifts[n].visible = craneOn;
      if (!craneOn) return;
      const ph = Math.sin(t * 0.9 + n), sg = n % 2 ? -1 : 1;
      const tx = n < 2 ? [-40, 40][n] + 25 * ph : sg * (-110 + 30 * ph), ty = n < 2 ? 80 + 6 * ph : 116 + 4 * ph, tz = n < 2 ? -36 : sg * 70;
      c.aim(tx, ty + 3, tz); lifts[n].position.set(tx, ty, tz); lifts[n].rotation.y = t * 0.3;
    });
    const asm = prog(t, 0.1, Math.max(1, T1(0) - 0.6), ease.linear);
    ship.bays.forEach((b, n) => { const k = clamp(asm * (ship.bays.length + 2) - n); b.visible = t >= T0(1) || k > 0.01; if (t < T0(1)) { const s = 0.85 + 0.15 * ease.back(k); b.scale.set(1, s, s); } else b.scale.set(1, 1, 1); });

    ship.fins.forEach(f => (f.visible = t > 3.6));
    // airship placement per beat
    let sv = false, sx = 0, sy = 40, rz = 0, sop = 1;
    if (t < T0(5)) {
      sv = true;
      if (inS(t, 1)) { const k = prog(t, T0(1) + 0.15, D(1) * 0.55, ease.in), back = prog(t, T0(1) + 0.15 + D(1) * 0.55, 0.7, ease.out); sx = 28 * k - 8 * back; sy = 40 + 6 * k; rz = Math.sin(clamp((t - T0(1) - 0.15 - D(1) * 0.55) / 0.9) * Math.PI * 3) * 0.06 * (k > 0.99 ? 1 : 0); }
      if (inS(t, 4)) { const u = t - T0(4) - 0.9; sx = u > 0 ? Math.sin(u * 3.2) * 12 : 0; rz = u > 0 ? Math.sin(u * 6.4) * 0.03 : 0; }
    } else if (t >= T0(12) && t < T0(15)) {
      sv = true; sy = 45;
      const bump = prog(t, T0(12) + 0.2, D(12) * 0.6, ease.in);
      sx = 46 * bump - 6 * prog(t, T0(12) + 0.2 + D(12) * 0.6, 0.6, ease.out);
      if (t >= T0(14)) sx = 40 + 300 * prog(t, gateT + gateD * 0.55, T1(14) - gateT - gateD * 0.55 + 0.6, ease.inOut);
      rz = t < T0(14) ? Math.sin(clamp((t - T0(12) - 0.2 - D(12) * 0.6) / 1) * Math.PI * 3) * 0.04 : 0;
    } else if (inS(t, 15) || inS(t, 16)) {
      const k = prog(t, T0(15), D(15) + D(16), ease.linear);
      sv = k < 0.98; sx = 420 + 240 * k; sy = 70 + 140 * k; rz = 0.06; sop = 1 - k;
    }
    ship.group.visible = sv; ship.group.position.set(sx, sy, 0); ship.group.rotation.z = rz;

    // ----- S1 column bump -----
    bumpCol.visible = inS(t, 1); bumpCol.scale.y = Math.max(0.01, prog(t, T0(1), 0.5, ease.back));
    const tHit = T0(1) + 0.15 + D(1) * 0.55;
    vis(warn, t, tHit, T0(2)); warn.position.set(150, 82, 12); if (warn.visible) pop(warn, t, tHit);
    // ----- S2-S4 flat roof -----
    const roofOn = t >= T0(2) && t < T0(5);
    roof.visible = roofOn; posts.forEach(p => (p.visible = roofOn));
    const drop = prog(t, T0(2) + 0.2, 0.9, ease.in), sag = prog(t, T0(3) - 0.2, 0.8, ease.out) * (1 - prog(t, T0(4) + 0.5, 0.5));
    tiles.forEach(m => { const d = m.userData.d; m.position.y = RY + (1 - drop) * 220 - sag * 22 * Math.max(0, 1 - d * d) - (t >= T0(3) && t < T0(4) + 1 ? Math.sin((t - T0(3)) * 9) * 0.6 * (1 - d) : 0); });
    cols.forEach((c, n) => { const ta = T0(4) + 0.1 + (n % 23) * 0.04; c.visible = t >= ta && t < T0(5); c.scale.y = Math.max(0.01, prog(t, ta, 0.35, ease.back)); });
    vis(lblStuck, t, T0(4) + 1.6, T0(5)); lblStuck.position.set(0, RY + 20, 60); if (lblStuck.visible) pop(lblStuck, t, T0(4) + 1.6);
    // ----- S5 heavy frame -----
    heavy.visible = inS(t, 5);
    const hv = prog(t, T0(5) + 0.1, 0.8, ease.in), sink = prog(t, T0(5) + 1.4, 1.6, ease.out);
    heavy.position.y = (1 - hv) * 160 - sink * 7 + (t > T0(5) + 0.9 && t < T0(5) + 3 ? Math.sin(t * 40) * 0.6 : 0);
    portals.forEach((p, n) => (p.rotation.x = sink * 0.012 * (n % 2 ? 1 : -1)));
    cracks.visible = inS(t, 5) && t > T0(5) + 1.4; cracks.scale.setScalar(Math.max(0.01, prog(t, T0(5) + 1.4, 0.8, ease.out)));
    dust.forEach((m, n) => { const k = prog(t, T0(5) + 0.9 + (n % 3) * 0.1, 2.0, ease.out); m.visible = inS(t, 5) && k > 0; m.scale.setScalar(0.5 + 3 * k); m.material.opacity = 0.7 * (1 - k); m.position.y = 3 + 10 * k; });
    vis(lblHeavy, t, T0(5) + 1.7, T0(6)); lblHeavy.position.set(-60, RY + 50, 106); if (lblHeavy.visible) pop(lblHeavy, t, T0(5) + 1.7);

    // ----- S6 glow arc, S7 arches -----
    glow.forEach((g, k) => { g.visible = t >= T0(6) + k * 0.025 && t < T0(7) + 2.2 && t >= T0(6); });
    glowM.emissiveIntensity = 1.2 + 0.8 * Math.sin(t * 12);
    arches.forEach((a, n) => { const ta = T0(7) + 0.25 + n * Math.min(0.75, D(7) / 6); a.visible = t >= ta; a.scale.set(1, Math.max(0.01, prog(t, ta, 0.8, ease.back)), 1); });
    feet.forEach((f, n) => { const ta = T0(7) + 0.25 + Math.floor(n / 2) * Math.min(0.75, D(7) / 6) - 0.2; f.visible = t >= ta; });
    // ----- S8 loads -----
    const loadOn = inS(t, 8);
    arrows.forEach(a => {
      a.m.visible = loadOn; if (!loadOn) return;
      const ph = ((t - T0(8)) * 0.45 + a.k / 4) % 1, ang = Math.PI / 2 + a.s * ph * (Math.PI / 2 - 0.08), rr = R + 7;
      a.m.position.set(AX[a.n], CY + Math.sin(ang) * rr, -Math.cos(ang) * rr);
      const tang = new THREE.Vector3(0, -Math.cos(ang) * a.s, -Math.sin(ang) * a.s);   // downhill tangent
      a.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
    });
    footM.emissiveIntensity = loadOn ? 0.5 + 0.5 * Math.sin((t - T0(8)) * 7) : 0;
    vis(lblLoad, t, T0(8) + 0.8, T0(9)); lblLoad.position.set(14, 16, 118); if (lblLoad.visible) pop(lblLoad, t, T0(8) + 0.8);
    // ----- S9 bracing + skin + gates -----
    braces.forEach((b, n) => kit.growRod(b, t < T0(9) ? 0 : prog(t, T0(9) + 0.1 + (n % 24) * 0.03, 0.6, ease.out)));
    hallClosed = t >= tSkin1;
    const cut = (t >= T0(11) && t < T0(13) + 0.1) || (t >= T0(17) && t < T0(19));
    const xray = inS(t, 16) ? prog(t, T0(16) + 0.2, 0.8) : 0;
    skinM.transparent = skinM2.transparent = xray > 0; skinM.opacity = skinM2.opacity = 1 - 0.7 * xray; skinM.depthWrite = skinM2.depthWrite = xray < 0.5;
    const restoreSkin = T0(13) + 0.1;
    strips.forEach(m => {
      const U = m.userData, ta = tSkin0 + (U.j < 6 ? U.j : 11 - U.j) / 6 * (tSkin1 - tSkin0 - 0.4) + U.b * 0.06;
      let v = t >= ta && !(cut && U.front);
      m.visible = v;
      let k = prog(t, ta, 0.4, ease.back); if (t >= restoreSkin && t < restoreSkin + 0.6 && U.front) k = Math.min(k, prog(t, restoreSkin + (5 - U.j) * 0.05, 0.35, ease.back));
      m.scale.set(1, Math.max(0.01, 0.6 + 0.4 * k), Math.max(0.01, 0.6 + 0.4 * k));
      if (U.foil) { const clear = prog(t, T0(19), 0.6); m.material = clear > 0 ? foilM : U.base; foilM.opacity = 1 - 0.82 * clear; m.castShadow = clear < 0.5; }
    });
    foilGrid.visible = t >= T0(19) && !cut;
    const gatesIn = T1(9) - 0.9;
    const gOpen = t < T0(14) ? 0 : prog(t, gateT, gateD, ease.inOut) * (1 - prog(t, T0(15), 0.01));
    wedges.forEach(w => {
      w.piv.visible = t >= gatesIn + (w.k % 4) * 0.08 && !(cut && w.front) && !inS(t, 11);
      w.piv.scale.setScalar(1 + 0.006 * Math.abs(w.steps) * (gOpen > 0 ? 1 : 0));
      w.piv.rotation.y = w.steps * Math.PI / 8 * gOpen;
    });
    // ----- S10 dimensions -----
    const d10 = inS(t, 10);
    const tL = atS(/^360|^three/, 10) ?? T0(10) + 0.5, tW = atS(/^210|^two/, 10) ?? T0(10) + 2.3, tH = atS(/^107|^one/, 10) ?? T0(10) + 3.8;
    kit.growRod(dimL, d10 ? prog(t, tL - 0.3, 0.7, ease.out) : 0);
    kit.growRod(dimW, d10 ? prog(t, tW - 0.3, 0.7, ease.out) : 0);
    kit.growRod(dimH, d10 ? prog(t, tH - 0.3, 0.7, ease.out) : 0);
    vis(lbl360, t, tL, d10 ? tW : 0); if (lbl360.visible) pop(lbl360, t, tL);
    vis(lbl210, t, tW, d10 ? tH : 0); if (lbl210.visible) pop(lbl210, t, tW);
    vis(lbl107, t, tH, T0(11)); if (lbl107.visible) pop(lbl107, t, tH);
    // ----- S11 tower slides in -----
    tower.visible = inS(t, 11);
    tower.position.x = -130 + 460 * (1 - prog(t, T0(11) + 0.1, D(11) * 0.6, ease.out));
    const tE = atS(/^eiffel/, 11) ?? T0(11) + 3; vis(lblTower, t, tE, T0(12)); if (lblTower.visible) pop(lblTower, t, tE);
    doorCrew.visible = t >= T0(12) && t < T0(15);
    crewP.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 1.3 + n) * 3; });
    tugs.forEach((c, n) => { c.position.x = [200, 215, 192][n] + Math.sin(t * 0.8 + n * 2) * 6; });
    // ----- S16+ resort -----
    resort.visible = t >= T0(16);
    palms.forEach((p, n) => { const ta = T0(16) + 0.9 + (n % 20) * 0.1; p.visible = t >= ta; if (p.visible) p.scale.setScalar(Math.max(0.01, prog(t, ta, 0.5, ease.back)) * (p.userData.s0 ?? (p.userData.s0 = p.scale.x))); p.userData.crown.rotation.z = Math.sin(t * 1.4 + n) * 0.06; });
    forest.forEach((f, n) => { const ta = T0(16) + 1.2 + (n % 30) * 0.06; f.visible = t >= ta; const s = Math.max(0.01, prog(t, ta, 0.5, ease.back)); f.scale.set(s, s, s); });
    swimmers.forEach((p, n) => { p.position.y = -0.7 + Math.sin(t * 2.4 + n) * 0.25; p.position.x += Math.sin(t * 0.8 + n) * 0.03; });
    strollers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -110 + (((x0 + 110) + t * (1.2 + (n % 4) * 0.4) * (n % 2 ? 1 : -1)) % 150 + 150) % 150; p.position.y = 0.35 + Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    lagoon.position.y = 0.3 + Math.sin(t * 2) * 0.06; sea2.position.y = 0.3 + Math.sin(t * 2 + 1) * 0.06;
    { const u = (t * 0.6) % 1; ball.position.set(-60 + Math.sin(t * 1.1) * 14, 1 + Math.abs(Math.sin(t * 3.4)) * 6, 80 + Math.cos(t * 0.9) * 4); }
    const t26 = atS(/^26|^twenty/, 17) ?? T0(17) + 3.6;
    vis(lbl26, t, t26 - 0.1, T0(18)); lbl26.position.set(-40, 34, 52); if (lbl26.visible) pop(lbl26, t, t26 - 0.1);
    // ----- S19 foil light -----
    const lit = inS(t, 19) || t >= T0(20) ? prog(t, T0(19) + 0.3, 1.0) : 0;
    beamM.opacity = 0.28 * lit * (inS(t, 19) ? 1 : 0) * (0.85 + 0.15 * Math.sin(t * 5));
    beams.forEach(b => (b.visible = inS(t, 19)));
    const tF = atS(/^20|^twenty/, 19) ?? T0(19) + 2.8;
    vis(lblFoil, t, tF, T0(20)); lblFoil.position.set(-20, 6, 150); if (lblFoil.visible) pop(lblFoil, t, tF);

    // ----- Gus -----
    let gOn = false;
    if (inS(t, 18)) {
      gOn = true; const k = prog(t, T0(18) + 0.1, Math.min(2.2, D(18) * 0.45), ease.out);
      gus.position.set(lerp(CH[0] + 2, CH[0] + 0.1, k), lerp(38, CH[1] + 0.75, k), lerp(CH[2] + 45, CH[2] + 0.3, k));
      gus.rotation.y = lerp(-1.0, -Math.PI / 2 + 0.35, k) + (k > 0.98 ? Math.sin(t * 2.5) * 0.18 : 0);
      gus.userData.flap(t, k < 0.98 || (t > T0(18) + D(18) * 0.62 && t < T0(18) + D(18) * 0.62 + 0.5));
    } else if (inS(t, 21) || (inS(t, 20) && t > T1(20) - 0.01)) {
      gOn = true; gus.position.set(...GUS_TOP); gus.rotation.y = 0.25 + Math.sin(t * 2.2) * 0.12;
      gus.userData.flap(t, (t - T0(21)) % 0.8 < 0.4);
    }
    gus.visible = gOn;
    const tLeave = atS(/^never|^leav/, 18) ?? T0(18) + D(18) * 0.6;
    vis(bubGus, t, tLeave - 0.3, T0(19)); bubGus.position.set(CH[0] + 1.2, CH[1] + 4.6, CH[2] + 0.6); if (bubGus.visible) pop(bubGus, t, tLeave - 0.3);
    vis(title, t, T0(20) + 0.5, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.5);
    vis(sub, t, T0(20) + 1.0, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.0);
    vis(nextB, t, T0(21) + 0.5, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 0.5);
    visitors.forEach((p, n) => { p.visible = t >= T0(16); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -180 + (((x0 + 180) + t * 1.3 * (n % 2 ? 1 : -1)) % 360 + 360) % 360; });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const V3 = (a) => new THREE.Vector3(...a);
  const fol = (t0, a, b, la, lb, e = ease.cruise) => dir.follow(t0, (t, u) => { const k = e(u); return { pos: V3(a).lerp(V3(b), k).toArray(), look: V3(la).lerp(V3(lb), k).toArray() }; });
  // S0 hook: race along the airship between the scaffolds
  fol(0, [-150, 14, 62], [70, 24, 58], [-90, 30, 10], [130, 36, 0], ease.linear);
  // S1 column bump
  fol(T0(1), [60, 28, 150], [110, 48, 115], [135, 45, 0], [150, 50, 0]);
  // S2-S3 roof drops, then sags
  fol(T0(2), [-260, 40, 250], [-120, 58, 150], [0, 70, 0], [0, 75, 0]);
  // S4 forest of columns
  fol(T0(4), [-120, 28, 140], [90, 40, 130], [-60, 45, 0], [110, 50, 0], ease.linear);
  // S5 heavy frame
  fol(T0(5), [-250, 10, 190], [-170, 22, 165], [-90, 60, 106], [-40, 70, 100]);
  // S6-S7 twist + arches rise one by one
  fol(T0(6), [-270, 22, 125], [-205, 55, 195], [-20, 62, 0], [20, 55, 0], ease.linear);
  // S8 loads into a concrete foot
  fol(T0(8), [-75, 12, 160], [-38, 32, 140], [0, 42, 98], [0, 50, 88]);
  // S9-S10 skin then dimensions (orbit)
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(-0.95, 0.5, k), r = lerp(260, 430, k), y = lerp(55, 120, k); return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, lerp(55, 30, k), 0] }; });
  // S11 tower slides in (cutaway from the front)
  fol(T0(11), [-60, 170, 260], [40, 135, 215], [20, 25, 0], [10, 30, 0]);
  // S12-S13 airship stuck, then close on the door
  fol(T0(12), [40, 55, 245], [255, 9, 140], [100, 45, 0], [200, 14, 55]);
  // S14 shell doors slide open, airship glides out
  fol(T0(14), [330, 18, 210], [255, 52, 140], [180, 45, 30], [215, 52, 0], ease.linear);
  // S15-S16 fly over the roof, x-ray, palms appear
  fol(T0(15), [-200, 138, 75], [30, 126, 88], [-70, 95, 10], [150, 75, 0], ease.linear);
  // S17 resort cutaway, snow in front
  fol(T0(17), [-100, 40, 150], [20, 30, 132], [-70, 4, 50], [25, 6, 55], ease.linear);
  // S18 Gus flies in, follow him
  dir.follow(T0(18), (t, u) => { const g = gus.position, k = ease.cruise(u); return { pos: [g.x - lerp(9, 5, k), lerp(14, 5.4, k), Math.max(111, g.z + lerp(24, 15, k))], look: [g.x + 0.5, g.y + 1.8, g.z] }; });
  // S19 above the clear foil
  fol(T0(19), [-150, 215, 235], [-75, 175, 190], [0, 35, 45], [5, 40, 50]);
  // S20 golden hero
  const s20cam = (t, u) => { const k = ease.cruise(u), a = lerp(1.05, 0.3, k), r = lerp(420, 310, k); return { pos: [Math.sin(a) * r, lerp(80, 55, k), Math.cos(a) * r], look: [0, 50, 0] }; };
  dir.follow(T0(20), s20cam);
  // S21 push in on Gus on the roof crest (Gus kept low in frame, below the caption band)
  const s21cam = (t, u) => {
    const k = ease.cruise(u), cen = V3(GUS_TOP).add(new THREE.Vector3(0, 1.3, 0));
    const d = lerp(15, 9.5, k), sw = lerp(-1.0, 0.6, k);
    const dv = new THREE.Vector3(1, 0.2, 0.35).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), sw);
    const pos = cen.clone().addScaledVector(dv, d);
    const back = dv.clone().negate(), right = new THREE.Vector3().crossVectors(back, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, back);
    const look = cen.clone().addScaledVector(up, d * Math.tan(THREE.MathUtils.degToRad(11.5)));
    return { pos: pos.toArray(), look: look.toArray() };
  };
  dir.follow(T0(21), s21cam);

  // ---------------- post-camera: fov creep, snow, labels out of the caption band ----------------
  const band = [0.4, 0.6];
  const hideSnow = (x, y, z) => hallClosed && insideHall(x, y, z, 1);
  { const ap = dir.apply.bind(dir);
    dir.apply = t => {
      const i = ap(t), s0 = dir.shots[i], t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : END, u = clamp((t - s0.t0) / (t1 - s0.t0));
      if (i < dir.shots.length - 1) { camera.fov -= 6 * u; camera.updateProjectionMatrix(); }
      if ((inS(t, 2) && t > T0(2) + 1.05 && t < T0(2) + 1.5) || (inS(t, 5) && t > T0(5) + 0.9 && t < T0(5) + 1.6) || (inS(t, 1) && t > tHitC && t < tHitC + 0.4)) { const q = rng(Math.floor(t * 30) + 1); camera.position.x += (q() - 0.5) * 1.6; camera.position.y += (q() - 0.5) * 1.6; }
      camera.updateMatrixWorld();
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      snow.userData.update(t, camera.position.clone().addScaledVector(fwd, 70), hideSnow, inS(t, 21) ? 1.8 : inS(t, 20) ? 1.3 : 1);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      scene.traverseVisible(o => {
        if (!o.isSprite || o.renderOrder !== 10 || o === nextB || o === title || o === sub) return;
        const rel = o.position.clone().sub(camera.position), dd = rel.dot(fwd); if (dd <= 1) return;
        const half = dd * tanH, y = rel.dot(up), h = o.scale.y;
        const top = 0.5 - (y + (1 - o.center.y) * h) / (2 * half), bot = 0.5 - (y - o.center.y * h) / (2 * half);
        if (bot <= band[0] || top >= band[1]) return;
        const goUp = (top + bot) / 2 < 0.5;
        o.position.addScaledVector(up, goUp ? (bot - band[0]) * 2 * half : -(band[1] - top) * 2 * half);
      });
      return i;
    }; }
  const tHitC = T0(1) + 0.15 + D(1) * 0.55;

  // title + subtitle ride with the S20 camera (upper third)
  on(t => {
    if (!inS(t, 20)) return;
    const c = s20cam(t, clamp((t - T0(20)) / (T0(21) - T0(20)))), P0 = V3(c.pos), f = V3(c.look).sub(P0).normalize();
    const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    title.position.copy(P0).addScaledVector(f, 60).addScaledVector(u, 16); sub.position.copy(P0).addScaledVector(f, 60).addScaledVector(u, 10.5);
  });
  // Next? bubble beside Gus's head in the final shot
  on(t => {
    if (!inS(t, 21)) return;
    const c = s21cam(t, clamp((t - T0(21)) / (END - T0(21)))), P0 = V3(c.pos), f = V3(c.look).sub(P0).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
    nextB.position.set(GUS_TOP[0], GUS_TOP[1] + 3.6, GUS_TOP[2]).addScaledVector(r, 2.6);
  });

  dir.punch([0.9, tHitC, T0(3), T0(6), atS(/^five/, 7), atS(/^360|^three/, 10), atS(/^210|^two/, 10), atS(/^107|^one/, 10), atS(/^eiffel/, 11), T0(13), atS(/^200|^two/, 14), T0(15), atS(/^26|^twenty/, 17), tLeaveC(), atS(/^20|^twenty/, 19), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));
  function tLeaveC() { return atS(/^never|^leav/, 18); }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tHitC, T0(4) + 1.6, T0(5) + 1.7, T0(8) + 0.8, atS(/^360|^three/, 10), atS(/^210|^two/, 10), atS(/^107|^one/, 10), atS(/^26|^twenty/, 17), atS(/^never|^leav/, 18), atS(/^20|^twenty/, 19), T0(20) + 0.5, T0(21) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.1, type: 'thud' }, { t: T0(5) + 0.9, type: 'thud' }, { t: tHitC, type: 'thud' }, { t: T0(12) + 0.2 + D(12) * 0.6, type: 'thud' }, { t: T0(6) + 0.1, type: 'ding' }, { t: T0(13), type: 'ding' }, { t: T0(20) + 0.4, type: 'ding' });
  AX.forEach((x, n) => sfx.push({ t: T0(7) + 0.25 + n * Math.min(0.75, D(7) / 6), type: 'thud' }));

  // ---------------- framing checks ----------------
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

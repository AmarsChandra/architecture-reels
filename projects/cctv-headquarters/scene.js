// CCTV Headquarters: scene + shot list. One block per script sentence (T0(i) = start of sentence i). 1 unit = 1 m.
import { segment, tvCamera, thermometer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: Beijing CBD ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, 0, 0]);
  kit.plane(scene, [250, 250], 0xd9d3c7, [-10, 0.05, -10]);                       // plaza
  const ROAD = 140;
  for (const s of [-1, 1]) {
    kit.plane(scene, [1600, 22], 0x55595f, [0, 0.08, s * ROAD]);
    kit.plane(scene, [22, 1600], 0x55595f, [s * ROAD, 0.09, 0]);
    for (let x = -780; x < 780; x += 14) { kit.plane(scene, [6, 0.6], 0xf2efe6, [x, 0.12, s * ROAD]); kit.plane(scene, [0.6, 6], 0xf2efe6, [s * ROAD, 0.12, x]); }
  }
  // street lamps along the north ring road (parallax for the hook)
  for (let x = 100; x < 420; x += 16) for (const z of [ROAD - 12.5, ROAD + 12.5]) {
    kit.rod(scene, [x, 0, z], [x, 7, z], 0.18, 0x4a4f55);
    kit.box(scene, [2.2, 0.35, 0.5], 0x4a4f55, [x, 7, z + (z < ROAD ? 0.9 : -0.9)]);
  }
  const cityG = new THREE.Group(); scene.add(cityG);
  kit.city(cityG, [-640, -640, 640, -165], { seed: 21, minH: 15, maxH: 150, cell: 32, fill: 0.85 });
  kit.city(cityG, [-640, 165, 640, 640], { seed: 22, minH: 15, maxH: 150, cell: 32, fill: 0.85 });
  kit.city(cityG, [-640, -165, -165, 165], { seed: 23, minH: 15, maxH: 130, cell: 32, fill: 0.85 });
  kit.city(cityG, [165, -165, 640, 165], { seed: 24, minH: 15, maxH: 130, cell: 32, fill: 0.85 });
  // keep the ring roads clear of filler blocks
  cityG.children.slice().forEach(g => g.children.slice().forEach(m => {
    const b = new THREE.Box3().setFromObject(m);
    const hit = r => (b.min.z < r + 14 && b.max.z > r - 14) || (b.min.x < r + 14 && b.max.x > r - 14);
    if (hit(ROAD) || hit(-ROAD)) g.remove(m);
  }));
  // a few taller CBD towers in the distance
  for (const [x, z, h] of [[-330, -260, 300], [-420, -120, 210], [260, -380, 240], [-200, 380, 190]]) {
    kit.box(cityG, [44, h, 44], 0x9fb1c2, [x, 0, z], { roughness: 0.35 });
    kit.box(cityG, [30, 20, 30], 0x8597a8, [x, h, z]);
  }
  const rT = rng(5);
  for (let n = 0; n < 70; n++) { const s = n % 4, u = -500 + rT() * 1000; const pos = s === 0 ? [u, 0, ROAD + 16] : s === 1 ? [u, 0, -ROAD - 16] : s === 2 ? [ROAD + 16, 0, u] : [-ROAD - 16, 0, u]; if (Math.abs(u) < ROAD + 20) continue; kit.tree(scene, pos, 1.4 + rT() * 0.6); }
  for (let n = 0; n < 24; n++) { const a = n / 24 * Math.PI * 2; kit.tree(scene, [-10 + Math.cos(a) * 118, 0, -10 + Math.sin(a) * 118], 1.3); }

  // traffic
  const cars = [], rC = rng(9);
  for (let n = 0; n < 170; n++) {
    const road = n % 4, lane = (n >> 2) % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    cars.push({ c, road, lane, u0: rC() * 1200, v: (12 + rC() * 8) * lane });
  }
  on(t => cars.forEach(k => {
    const u = -600 + (((k.u0 + k.v * t) % 1200) + 1200) % 1200;
    const side = k.road < 2 ? (k.road ? 1 : -1) : (k.road === 3 ? 1 : -1);
    if (k.road < 2) { k.c.position.set(u, 0.1, side * ROAD + k.lane * 5); k.c.rotation.y = k.v > 0 ? 0 : Math.PI; }
    else { k.c.position.set(side * ROAD + k.lane * 5, 0.1, u); k.c.rotation.y = k.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));

  // plaza people (under the overhang corner + by the road)
  const walkers = [], rW = rng(12);
  for (let n = 0; n < 90; n++) {
    const p = kit.person(scene, [0, 0, 0], 1.4);
    walkers.push({ p, x0: 5 + rW() * 110, z0: 5 + rW() * 110, a: rW() * 6.28, v: 1.2 + rW() * 1.2 });
  }
  on(t => walkers.forEach((w, n) => {
    const r = 6 + (n % 5) * 2;
    w.p.position.set(w.x0 + Math.cos(w.a + t * w.v / r) * r, Math.abs(Math.sin(t * 8 + n)) * 0.15, w.z0 + Math.sin(w.a + t * w.v / r) * r);
  }));

  // TV crew on the empty site (hook)
  const crew = new THREE.Group(); crew.position.set(70, 0, 76); scene.add(crew);
  // satellite TV van
  const van = new THREE.Group(); van.position.set(12, 0, 30); van.rotation.y = 0.6; crew.add(van);
  kit.box(van, [7.5, 3.2, 2.6], 0xf4f4f2, [0, 0.5, 0]); kit.box(van, [2.2, 2.2, 2.5], 0xf4f4f2, [4.6, 0.5, 0]);
  kit.box(van, [2.25, 1.0, 2.55], 0x2d3a46, [4.7, 1.6, 0]); kit.box(van, [7.6, 0.5, 2.65], 0xe8402f, [0, 2.0, 0]);
  for (const [dx, dz] of [[2.8, 1.3], [-2.8, 1.3], [2.8, -1.3], [-2.8, -1.3], [4.6, 1.3], [4.6, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); van.add(w); }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), kit.mat(0xe9edf0)); dish.position.set(-1.5, 4.3, 0); van.add(dish);
  kit.rod(van, [-1.5, 3.7, 0], [-1.5, 4.4, 0], 0.15, 0x888888);
  const cam1 = tvCamera(crew, kit, [32, 0, 32], Math.PI * 0.75);
  const cam2 = tvCamera(crew, kit, [44, 0, 22], Math.PI * 0.9);
  const crewP = [kit.person(crew, [33.5, 0, 33.5], 1.2), kit.person(crew, [45.5, 0, 23], 1.2), kit.person(crew, [22, 0, 18], 1.2)];
  kit.rod(crew, [22, 0, 18], [22, 4, 18], 0.06, 0x333333);
  const boom = kit.box(crew, [3, 0.4, 0.4], 0x333333, [23.5, 4, 18]);
  const lamp = kit.box(crew, [1.6, 1.2, 1.2], 0xfff3c4, [28, 3.5, 14], { emissive: 0xffe08a, emissiveIntensity: 0.8 });
  kit.rod(crew, [28, 0, 14], [28, 3.5, 14], 0.07, 0x333333);
  const lblHQ = kit.bubble(scene, 'One HQ. All of it.', [70 + 32, 4, 76 + 33], 2.6);

  // ---------------- the naive tower ----------------
  const NT = new THREE.Group(); NT.position.set(-10, 0, -10); scene.add(NT);
  const ntMat = kit.mat(0xb7c3cf, { unique: true, transparent: true, roughness: 0.4 });
  const ntBody = kit.box(NT, [50, 234, 50], 0, [0, 0, 0], { material: ntMat });
  const ntBands = new THREE.Group(); NT.add(ntBands);
  for (let y = 4; y < 232; y += 7) kit.box(ntBands, [50.4, 2.2, 50.4], 0x5d7891, [0, y, 0], { roughness: 0.3 });
  const ntIn = new THREE.Group(); NT.add(ntIn); ntIn.visible = false;
  kit.box(ntIn, [5, 234, 5], 0x8a8f96, [0, 0, 0]);
  const lift = kit.box(ntIn, [9, 8, 9], 0xffc94a, [0, 0, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 0.7 });
  for (const y of [40, 180]) { kit.box(ntIn, [48, 0.8, 48], 0x8a8f96, [0, y, 0]); for (let n = 0; n < 8; n++) kit.person(ntIn, [-18 + n * 5, y + 0.8, 14 - (n % 2) * 6], 4); }
  const lblNews = kit.label(scene, 'NEWS', [22, 14, 22], 10), lblEdit = kit.label(scene, 'EDITING', [22, 222, 22], 10);
  const bubLo = kit.bubble(scene, 'Anyone up there?', [16, 50, 16], 13), bubHi = kit.bubble(scene, 'Who are you?', [16, 190, 16], 13);

  // ---------------- the loop ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const over = new THREE.Group(); bld.add(over);
  const YT = 165, TOP = 234, c = 33;
  const heavy = [V3(33, 165, -44), V3(-44, 165, 33), V3(48, 50, -62), V3(-62, 50, 48), V3(-62, 30, -62)];
  const dens = p => {
    let m = 0; for (const h of heavy) m = Math.max(m, Math.exp(-Math.pow(p.distanceTo(h) / 42, 2)));
    const tip = Math.max(0, 1 - V3(c, TOP, c).distanceTo(p) / 70);
    return Math.max(0.45, 0.75 + 1.5 * m - 0.35 * tip - (p.y > 200 ? 0.15 : 0));
  };
  const GL = 0x4e5966;
  const segs = {
    podX: segment(bld, kit, { size: [150, 50, 40], pos: [-7, 0, -62], color: 0x5b6672, dens, step: 12, cols: 8 }),
    podZ: segment(bld, kit, { size: [40, 50, 110], pos: [-62, 0, 13], color: 0x5b6672, dens, step: 12, cols: 8 }),
    towA: segment(bld, kit, { size: [40, YT + 2, 40], pos: [48, 0, -62], shear: [-15 / YT, 18 / YT], color: GL, dens, step: 15, cols: 3 }),
    towB: segment(bld, kit, { size: [40, YT + 2, 40], pos: [-62, 0, 48], shear: [18 / YT, -15 / YT], color: GL, dens, step: 15, cols: 3 }),
    armA: segment(over, kit, { size: [40, TOP - YT, 77], pos: [c, YT, -64], zStart: true, color: GL, dens, step: 13, cols: 4 }),
    armB: segment(over, kit, { size: [77, TOP - YT, 40], pos: [-64, YT, c], xStart: true, color: GL, dens, step: 13, cols: 4 }),
    corner: segment(over, kit, { size: [40, TOP - YT, 40], pos: [c, YT, c], color: GL, dens, step: 13, cols: 3 }),
  };
  const ALL = Object.values(segs);
  // glass floor inside the corner (local coords of the corner segment: origin at its bottom centre)
  const floorG = new THREE.Group(); segs.corner.g.add(floorG); floorG.visible = false;
  const holes = [[-8, -6], [6, -8], [0, 8]];
  const sh = new THREE.Shape(); sh.moveTo(-19.5, -19.5); sh.lineTo(19.5, -19.5); sh.lineTo(19.5, 19.5); sh.lineTo(-19.5, 19.5); sh.lineTo(-19.5, -19.5);
  holes.forEach(([x, z]) => { const h = new THREE.Path(); h.absarc(x, z, 3.6, 0, Math.PI * 2, true); sh.holes.push(h); });
  const slabGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false, curveSegments: 24 }); slabGeo.rotateX(Math.PI / 2);
  const slab = new THREE.Mesh(slabGeo, kit.mat(0xe9e4da)); slab.position.y = 1.6; slab.receiveShadow = true; floorG.add(slab);
  const glassMat = kit.mat(0x9fdcff, { unique: true, transparent: true, opacity: 0.35, emissive: 0x6ec8ff, emissiveIntensity: 0.5 });
  const discs = holes.map(([x, z]) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 24), glassMat); d.position.set(x, 1.1, z); floorG.add(d);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.25, 6, 24), kit.mat(0xffffff)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.1, z); floorG.add(ring);
    return d;
  });
  const visitors = [];
  for (let n = 0; n < 14; n++) visitors.push({ p: kit.person(floorG, [0, 1.1, 0], 1.0), a: n / 14 * 6.28, r: 12 + (n % 3) * 3 });
  const onDisc = holes.map(([x, z], n) => kit.person(floorG, [x + 1.2, 1.1, z + 0.6], 1.0));
  const wow = kit.bubble(scene, 'Whoa…', [0, 0, 0], 2.2);
  const lblGlass = kit.label(scene, 'GLASS FLOOR', [0, 0, 0], 3.4);

  // ---------------- props for later beats ----------------
  // S6 lean: plumb line + leaning edge on tower A's outer corner
  const plumb = kit.rod(scene, [68, 0, -82], [68, YT, -82], 0.6, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const leanEdge = kit.rod(scene, [68.5, 0, -82.5], [53.5, YT, -64.5], 0.9, P.accent, { emissive: P.accent, emissiveIntensity: 0.6 });
  const lbl6 = kit.label(scene, '6°', [76, 125, -66], 16);
  const lbl6b = kit.label(scene, 'BOTH WAYS', [72, 102, -70], 7);
  // S7: 75 m dimension under arm A
  const dimMat = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dim = kit.rod(scene, [c + 21, YT - 2, -24], [c + 21, YT - 2, c + 20], 0.7, 0, { material: dimMat });
  const ticks = [kit.rod(scene, [c + 21, YT - 7, -24], [c + 21, YT + 3, -24], 0.5, 0, { material: dimMat }), kit.rod(scene, [c + 21, YT - 7, c + 20], [c + 21, YT + 3, c + 20], 0.5, 0, { material: dimMat })];
  const lbl75 = kit.label(scene, '75 m', [c + 22, YT - 16, 14], 14);
  const lookers = []; for (let n = 0; n < 16; n++) lookers.push(kit.person(scene, [70 + (n % 4) * 3.5, 0, 62 + Math.floor(n / 4) * 3.2], 1.4));
  const bubLook = kit.bubble(scene, 'Nothing under it?!', [74, 6, 66], 3);
  // S8 quake
  const warn = kit.label(scene, '!', [c + 45, 205, c + 45], 26, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblSeis = kit.label(scene, 'SEISMIC ZONE', [40, 40, 70], 13, { color: '#ffd9cf' });
  // S10 labels
  const lblDbl = kit.label(scene, 'DOUBLED', [62, 150, -10], 10, { color: '#ffb4a8' });
  const lblHalf = kit.label(scene, 'HALVED', [c + 14, TOP + 12, c + 12], 10, { color: '#bfe6ff' });
  const lbl2500 = kit.label(scene, '2,500-YEAR QUAKE', [-7, TOP + 18, -7], 22);
  // S12-S14: sun, thermometers, stress
  const sunG = new THREE.Group(); sunG.position.set(150, 330, -60); scene.add(sunG);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), kit.mat(0xffd34a, { emissive: 0xffb000, emissiveIntensity: 1.2 })); sunG.add(sunBall);
  const rays = new THREE.Group(); sunG.add(rays);
  for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2; kit.rod(rays, [Math.cos(a) * 22, Math.sin(a) * 22, 0], [Math.cos(a) * 34, Math.sin(a) * 34, 0], 2.2, 0xffd34a, { emissive: 0xffb000, emissiveIntensity: 1 }); }
  const lblHot = kit.label(scene, 'HOT', [c + 26, TOP + 14, -30], 12, { color: '#ff7a5c' });
  const lblCool = kit.label(scene, 'COOL', [-30, TOP + 14, c + 26], 12, { color: '#bfe6ff' });
  const lblFight = kit.label(scene, 'LOCKED-IN STRESS!', [c + 5, TOP + 30, c + 5], 13, { color: '#ff4a2e', stroke: '#ffffff' });
  const crack = []; { let p = [c - 20.5, TOP - 4, c - 18], s = 1; for (let n = 0; n < 7; n++) { const q = [p[0] - 0.5, p[1] - 9, p[2] + 6 * s]; crack.push(kit.rod(scene, p, q, 0.9, 0xff3b2a, { emissive: 0xff2a1a, emissiveIntensity: 1.2 })); p = q; s = -s; } }
  const thA = thermometer(scene, kit, [c + 8, TOP, -40], 14), thB = thermometer(scene, kit, [-40, TOP, c + 8], 14);
  const lblSame = kit.label(scene, 'SAME TEMPERATURE', [-6, TOP + 34, -6], 12, { color: '#d6ecff' });
  const lblDate = kit.label(scene, 'DEC 26, 2007', [c + 10, TOP + 22, c + 10], 13);
  // S18 loop chase
  const path = [V3(48, 26, -62), V3(-62, 26, -62), V3(-62, 26, 48), V3(-44, 200, 33), V3(c, 200, c), V3(c, 200, -44), V3(48, 26, -62)];
  const segL = []; let totL = 0; for (let i = 0; i < path.length - 1; i++) { const l = path[i].distanceTo(path[i + 1]); segL.push(l); totL += l; }
  const along = s => { s = ((s % totL) + totL) % totL; for (let i = 0; i < segL.length; i++) { if (s <= segL[i]) return path[i].clone().lerp(path[i + 1], s / segL[i]); s -= segL[i]; } return path[0].clone(); };
  const dotMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1.4 });
  const dots = []; for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8), dotMat); scene.add(m); dots.push(m); }
  const lblLoopNews = kit.label(scene, 'NEWS', [80, 110, -60], 22, { depthTest: false }), lblLoopProd = kit.label(scene, 'PRODUCTION', [-20, 38, -90], 22, { depthTest: false }), lblLoopOff = kit.label(scene, 'OFFICES', [-70, 150, 70], 22, { depthTest: false });
  const h234 = kit.rod(scene, [c + 30, 0, c + 30], [c + 30, TOP, c + 30], 0.9, 0, { material: dimMat });
  const lbl234 = kit.label(scene, '234 m', [c + 34, 118, c + 34], 18);
  // Gus + titles
  const gus = kit.pigeon(scene, 3.2);
  const bubGus = kit.bubble(scene, 'Nice pants!', [0, 0, 0], 3.6);
  const lblPants = kit.label(scene, '"BIG PANTS"', [-7, TOP + 26, -7], 22, { color: '#ffe08a' });
  const title = kit.label(scene, 'CCTV HEADQUARTERS', [-7, TOP + 62, -7], 26);
  const sub = kit.label(scene, 'Beijing · 2012', [-7, TOP + 36, -7], 14);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6);

  const overlays = [lblHQ, lblNews, lblEdit, bubLo, bubHi, wow, lblGlass, lbl6, lbl6b, lbl75, bubLook, warn, lblSeis, lblDbl, lblHalf, lbl2500, lblHot, lblCool, lblFight, lblSame, lblDate, lblLoopNews, lblLoopProd, lblLoopOff, lbl234, bubGus, lblPants, title, sub, bubNext];
  overlays.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const loopStart = T0(5);
  let heatK = -1;
  const setHeat = k => { k = Math.round(k * 20) / 20; if (k === heatK) return; heatK = k; ALL.forEach(s => s.setHeat(k)); };
  const xray = (s, k) => { const tr = k > 0; if (s.bodyMat.transparent !== tr) { s.bodyMat.transparent = tr; s.bodyMat.needsUpdate = true; } s.bodyMat.opacity = 1 - 0.8 * k; s.bodyMat.depthWrite = k < 0.5; };
  const defaultSun = new THREE.Color(0xfff6e8), coldSun = new THREE.Color(0xa9c6ff);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const cold = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.5) : 0;
    if (t < T0(19) - 0.3) sun.color.copy(defaultSun).lerp(coldSun, cold);
    sun.intensity = 2.6 - 0.9 * cold;

    // S0 crew
    crew.visible = t < T0(4);
    cam1.userData.head.rotation.y = Math.sin(t * 1.3) * 0.5; cam2.userData.head.rotation.y = -0.3 + Math.sin(t * 0.9 + 1) * 0.4;
    cam1.userData.red.material.emissiveIntensity = Math.sin(t * 6) > 0 ? 1.4 : 0.1;
    boom.rotation.y = Math.sin(t * 1.6) * 0.5;
    crewP[2].position.x = 22 + Math.sin(t * 2) * 1.5;
    show(lblHQ, t, 1.4, T0(1));

    // S1-S4 naive tower
    const ntRise = prog(t, T0(1) + 0.2, 1.8, ease.out), ntDrop = prog(t, T0(4) + 0.05, 0.6, ease.in);
    NT.visible = t >= T0(1) && ntDrop < 0.999;
    NT.scale.y = Math.max(0.001, ntRise * (1 - ntDrop));
    const ntx = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.4) : 0;
    ntMat.opacity = 1 - 0.62 * ntx; ntMat.color.setHex(ntx > 0.3 ? 0x3d5a78 : 0xb7c3cf); ntMat.depthWrite = ntx < 0.5; ntBands.visible = ntx < 0.5; ntIn.visible = ntx > 0.3;
    lift.position.y = 41 + (0.5 - 0.5 * Math.cos((t - T0(3)) * 2.4)) * 139;
    show(lblNews, t, T0(1) + 1.6, T0(3)); show(lblEdit, t, T0(1) + 2.4, T0(3));
    show(bubLo, t, T0(3) + 0.6, T0(4)); show(bubHi, t, T0(3) + 1.8, T0(4));

    // S5 the loop assembles: podium -> towers -> arms -> corner
    const kPod = prog(t, loopStart + 0.1, 0.8, ease.out), kTow = prog(t, loopStart + 0.7, 1.4, ease.out);
    let kArm = prog(t, loopStart + 2.0, 1.0, ease.out), cornerY = 120 * (1 - prog(t, loopStart + 2.9, 0.8, ease.out));
    // S12-S14 replay: towers built separately
    if (t >= T0(12) && t < T0(15)) {
      kArm = prog(t, T0(12) + 0.2, 1.6, ease.out);
      const drop1 = prog(t, T0(13) + 0.6, 0.5, ease.in), lift1 = prog(t, T1(13) - 0.35, 0.35);
      const drop2 = prog(t, T0(14) + 1.0, 2.6, ease.inOut);
      cornerY = t < T0(14) ? 45 * (1 - drop1) + 45 * lift1 : 45 * (1 - drop2);
    }
    const quake = t >= T0(8) && t < T1(8) ? Math.sin(clamp((t - T0(8)) / D(8)) * Math.PI) : 0;
    const test = t >= T0(11) + 1.0 && t < T1(11) ? Math.sin(clamp((t - T0(11) - 1) / (D(11) - 1)) * Math.PI) * 0.6 : 0;
    const fight = t >= T0(13) + 1.1 && t < T1(13) - 0.35 ? 1 : 0;
    const shk = quake + test + fight * 0.4;
    bld.position.set(Math.sin(t * 37) * 0.9 * shk, 0, Math.cos(t * 31) * 0.7 * shk);
    over.position.set(Math.sin(t * 9) * 3.5 * quake, Math.sin(t * 7) * 2.5 * quake, Math.cos(t * 9) * 3.5 * quake);
    segs.podX.place(kPod); segs.podZ.place(kPod);
    segs.towA.place(kTow); segs.towB.place(kTow);
    if (t < loopStart) ALL.forEach(s => s.place(0));
    else {
      segs.armA.place(1, [0, 0, 0], [1, Math.max(0.001, kArm)]);
      segs.armB.place(1, [0, 0, 0], [Math.max(0.001, kArm), 1]);
      segs.corner.place(1, [0, cornerY, 0]); segs.corner.g.visible = cornerY < 119 && t >= loopStart + 2.9;
      if (t >= T0(12) && t < T0(15)) segs.corner.g.visible = true;
    }
    // ground shake: cars & people hop
    if (quake > 0.05) cars.forEach((k, n) => (k.c.position.y = 0.1 + Math.abs(Math.sin(t * 30 + n)) * 0.6 * quake));
    show(warn, t, T0(8) + 0.5, T0(9)); show(lblSeis, t, T0(8) + 1.0, T0(9));
    if (warn.visible) warn.position.y = 205 + Math.sin(t * 12) * 2;

    // S6 lean
    const leanOn = t >= T0(6) && t < T0(7);
    kit.growRod(plumb, leanOn ? prog(t, T0(6) + 0.1, 0.8) : 0); kit.growRod(leanEdge, leanOn ? prog(t, T0(6) + 0.5, 0.8) : 0);
    show(lbl6, t, at(/^six/i, T0(6)) ?? T0(6) + 0.8, T0(7)); show(lbl6b, t, at(/^two/i, T0(6)) ?? T0(6) + 1.8, T0(7));
    // S7 75 m
    const dOn = t >= T0(7) && t < T0(8);
    kit.growRod(dim, dOn ? prog(t, T0(7) + 0.6, 1.2, ease.out) : 0); ticks.forEach(r => kit.growRod(r, dOn ? 1 : 0));
    show(lbl75, t, at(/^75|seventy/i, T0(7)) ?? T0(7) + 1.5, T0(8));
    lookers.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(9); p.rotation.y = Math.sin(t * 2 + n) * 0.4; });
    show(bubLook, t, T0(7) + 2.4, T0(8));

    // S9-S11 diagrid draws on, then heat map
    const kF = t >= T0(15) - 0.01 && t < T0(17) ? 0 : prog(t, T0(9) + 0.3, D(9) + D(10) * 0.75, ease.inOut);
    ALL.forEach(s => s.setFrame(kF));
    if (t >= T0(15) && t < T0(17)) { segs.podX.setFrame(1); segs.podZ.setFrame(1); segs.towA.setFrame(1); segs.towB.setFrame(1); }
    setHeat(t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.1, 0.8) : 0);
    show(lblDbl, t, at(/doubled/i, T0(10)) ?? T0(10) + 2.5, T0(11)); show(lblHalf, t, at(/halved/i, T0(10)) ?? T0(10) + 4, T0(11));
    show(lbl2500, t, at(/^2/, T0(11) + 1) ?? T0(11) + 3, T0(12));

    // S12-S14 sun, heat, joining
    sunG.visible = t >= T0(12) && t < T0(14);
    rays.rotation.z = t * 0.8; sunBall.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    const hotA = t >= T0(12) && t < T0(14) ? prog(t, T0(12) + 1.2, 0.8) : 0;
    segs.armA.bodyMat.emissive.setHex(0xff4020); segs.armA.bodyMat.emissiveIntensity = 0.55 * hotA;
    segs.armB.bodyMat.emissive.setHex(0x3080ff); segs.armB.bodyMat.emissiveIntensity = 0.3 * hotA;
    segs.corner.bodyMat.emissive.setHex(0xff2010); segs.corner.bodyMat.emissiveIntensity = fight ? 0.4 + 0.4 * Math.abs(Math.sin(t * 10)) : 0;
    show(lblHot, t, T0(12) + 1.4, T0(14)); show(lblCool, t, T0(12) + 1.9, T0(14));
    show(lblFight, t, T0(13) + 1.2, T1(13) - 0.35);
    crack.forEach((r, n) => kit.growRod(r, fight ? clamp((t - T0(13) - 1.1) * 4 - n * 0.4) : 0));
    const thOn = t >= T0(12) + 1 && t < T0(15);
    thA.visible = thB.visible = thOn;
    thA.userData.setLevel(t < T0(14) ? 0.95 : lerp(0.95, 0.35, prog(t, T0(14) + 0.2, 1.2)));
    thB.userData.setLevel(t < T0(14) ? 0.45 : lerp(0.45, 0.35, prog(t, T0(14) + 0.2, 1.2)));
    show(lblSame, t, T0(14) + 1.4, T0(14) + 3.6); show(lblDate, t, T0(14) + 3.7, T0(15));

    // S15-S16 public loop + glass floor (x-ray the overhang)
    const xk = t >= T0(15) && t < T0(17) ? prog(t, T0(15) + 0.2, 0.6) : 0;
    [segs.armA, segs.armB, segs.corner].forEach(s => { xray(s, xk); if (xk > 0) s.setFrame(0); });
    floorG.visible = xk > 0.3;
    visitors.forEach((v, n) => { const a = v.a + t * 0.25 * (n % 2 ? 1 : -1); v.p.position.set(Math.cos(a) * 15, 1.6, Math.sin(a) * 15); });
    onDisc.forEach((p, n) => { p.rotation.y = t * 0.5 + n; p.position.y = 1.2 + Math.abs(Math.sin(t * 3 + n)) * 0.2; });
    glassMat.emissiveIntensity = 0.4 + 0.3 * Math.sin(t * 4);
    const cw = segs.corner.g.matrixWorld;
    wow.position.set(c - 8 + 1.2, YT + 6, c - 6 + 0.6); show(wow, t, T0(16) + 2.5, T0(17));
    lblGlass.position.set(c + 4, YT + 10, c + 2); show(lblGlass, t, T0(16) + 0.4, T0(16) + 2.3);

    // S17 Gus flies through the legs
    let gusOn = false;
    const gs = prog(t, T0(17) - 0.1, D(17) + 0.1, ease.linear);
    const gStart = V3(110, 95, 110), gEnd = V3(-55, 100, -55);
    if (t >= T0(17) - 0.1 && t < T0(18)) {
      gusOn = true; const p = gStart.clone().lerp(gEnd, gs); p.y += Math.sin(gs * Math.PI * 3) * 4;
      gus.position.copy(p); gus.rotation.set(0, Math.PI * 0.75, 0); gus.userData.flap(t, true);
    } else if (t >= T0(19) + 0.6) {
      gusOn = true; const k = prog(t, T0(19) + 0.6, 2.2, ease.out);
      gus.position.set(lerp(140, c + 12, k), TOP + lerp(60, 0, k), lerp(120, c + 14, k)); gus.rotation.set(0, -2.4 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    bubGus.position.copy(gus.position).add(V3(-2, 5, 0)); show(bubGus, t, T0(17) + 1.2, T0(18));
    show(lblPants, t, T0(17) + 0.2, T0(17) + 1.6);

    // S18 the loop as one circuit
    const chase = t >= T0(18) && t < T0(19);
    dots.forEach((m, n) => { m.visible = chase; if (chase) m.position.copy(along(n / dots.length * totL * 0.45 + (t - T0(18)) * 140)); });
    [segs.podX, segs.podZ, segs.towA, segs.towB, segs.armA, segs.armB, segs.corner].forEach(s => { if (chase) { xray(s, 0.55); } else if (!(t >= T0(15) && t < T0(17))) xray(s, 0); });
    show(lblLoopNews, t, T0(18) + 1.0, T0(19)); show(lblLoopProd, t, T0(18) + 1.6, T0(19)); show(lblLoopOff, t, T0(18) + 2.2, T0(19));
    kit.growRod(h234, chase ? prog(t, T0(18) + 3.0, 1.0, ease.out) : 0); show(lbl234, t, at(/^234/, T0(18)) ?? T0(18) + 4, T0(19));

    // S19-S20 titles
    show(title, t, T0(19) + 0.6, T0(20) - 0.2); show(sub, t, T0(19) + 1.1, T0(20) - 0.2);
    bubNext.position.copy(gus.position).add(V3(-1, 4.5, 0)); show(bubNext, t, T0(20) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gusAt = u => V3(110, 95, 110).lerp(V3(-55, 100, -55), u);
  dir.add({ t0: 0, from: { pos: [330, 1.6, 140], look: [260, 2.4, 134] }, to: { pos: [128, 3.0, 138], look: [102, 2.5, 108] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), from: { pos: [170, 25, 190], look: [-10, 60, -10] }, to: { pos: [130, 130, 160], look: [-10, 150, -10] } })
    .add({ t0: T0(2), from: { pos: [62, 110, 66], look: [-10, 115, -10] }, to: { pos: [44, 118, 48], look: [-10, 120, -10] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [95, 30, 105], look: [-10, 60, -10] }, to: { pos: [105, 170, 85], look: [-10, 160, -10] }, drift: 0.7 })
    .add({ t0: T0(4), orbit: { center: [-7, 0, -7], radius: 250, radius2: 225, height: 50, height2: 140, a0: 0.75, a1: -0.45, lookY: 110 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [150, 8, -150], look: [58, 80, -72] }, to: { pos: [100, 60, -128], look: [52, 125, -68] }, drift: 0.4 })
    .add({ t0: T0(7), from: { pos: [94, 4.5, 84], look: [74, 3, 66] }, to: { pos: [66, 26, 74], look: [30, 160, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [140, 30, 125], look: [-7, 115, -7] }, to: { pos: [95, 95, 140], look: [0, 150, 0] }, drift: 0.4 })
    .add({ t0: T0(9), from: { pos: [140, 115, 70], look: [40, 160, -15] }, to: { pos: [88, 180, 32], look: [33, 175, -10] }, drift: 0.3 })
    .add({ t0: T0(11), orbit: { center: [-7, 0, -7], radius: 300, radius2: 270, height: 90, height2: 150, a0: -0.2, a1: 0.9, lookY: 125 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [190, 290, 190], look: [5, 200, 5] }, to: { pos: [150, 265, 150], look: [10, 205, 10] }, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [130, 225, 150], look: [25, 225, 25] }, to: { pos: [98, 245, 112], look: [28, 222, 28] } })
    .add({ t0: T0(15), from: { pos: [110, 215, 118], look: [c, YT, c] }, to: { pos: [c + 12, YT + 11, c + 14], look: [c - 3, YT, c - 2] }, ease: ease.inOut, push: 0, drift: 0.7 })
    .add({ t0: T0(17), from: { pos: gusAt(0).add(V3(12, 4, 6)).toArray(), look: gusAt(0.25).toArray() }, to: { pos: gusAt(0.85).add(V3(9, 3, 5)).toArray(), look: gusAt(1.05).toArray() }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [-7, 0, -7], radius: 330, radius2: 300, height: 210, height2: 170, a0: 1.0, a1: 1.8, lookY: 110 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [340, 150, 250], look: [-7, 170, -7] }, to: { pos: [c + 34, TOP + 15, c + 38], look: [c + 12, TOP + 4, c + 14] }, ease: ease.inOut, push: 0, drift: 0.3 });

  dir.punch([T0(2), T0(4), at(/^six/i, T0(6)), at(/^75|seventy/i, T0(7)), T0(9), at(/doubled/i, T0(10)), at(/^2/, T0(11) + 1), at(/christmas/i, T0(14)), T0(15), at(/pants/i, T0(17)), at(/^234/, T0(18)), T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(1) + 1.6, T0(3) + 0.6, T0(3) + 1.8, at(/^six/i, T0(6)), at(/^75|seventy/i, T0(7)), T0(8) + 0.5, at(/doubled/i, T0(10)), at(/halved/i, T0(10)), T0(12) + 1.4, T0(16) + 1.0, T0(17) + 1.2, T0(18) + 1.0, T0(19) + 0.6]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: loopStart + 3.6, type: 'thud' }, { t: T0(13) + 1.1, type: 'thud' }, { t: T0(14) + 3.6, type: 'ding' }, { t: T0(11) + 0.3, type: 'ding' });

  // framing check: warn when a close shot is blocked
  const occ = []; [bld, cityG].forEach(o => o.traverse(x => x.isMesh && !x.isInstancedMesh && occ.push(x)));
  const check = (name, tt, target) => {
    for (const f of updaters) f(tt); dir.apply(tt); scene.updateMatrixWorld(true);
    if (!kit.isClear(occ, camera.position.toArray(), target, 2)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`);
  };
  check('lean', T0(6) + 1, [62, 90, -78]); check('75', T0(7) + 2, [c + 21, YT - 2, 20]); check('grid', T0(10) + 2, [40, 165, -20]);
  check('join', T0(14) + 2, [c + 20, TOP, c + 20]); check('gus', T0(17) + 2, gusAt(0.5).toArray());
  console.error(`cctv: rods ${ALL.map(s => s.rods.length).join('/')}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

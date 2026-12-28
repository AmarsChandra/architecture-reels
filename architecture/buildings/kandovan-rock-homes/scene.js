// Kandovan rock homes — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a valley of tuff cones on the slopes of Mount Sahand (far -z). The hero cone stands at the origin;
// its cutaway (rooms carved floor by floor) faces +z. Hook lane at z = 60, people lane at z = 26,
// hut at HUT, honey stall at STALL, winding steps at WS, finale wall at WALL.
import { withFollow, placeHud, checkLabels, inst, setInst, tuffTexture, cutTexture, plasterTexture, groundTexture, coneProfile, coneGeometry, sheep, donkey, poplar } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const TAU = Math.PI * 2;
  const boxG = new THREE.BoxGeometry(1, 1, 1);

  // ---------------- materials ----------------
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);   // keeps z <= constant (cutaway removes the front half)
  const C = { clippingPlanes: [clipPlane], clipShadows: true };
  const tuffT = tuffTexture(); tuffT.repeat.set(3, 3);
  const tuffMat = new THREE.MeshStandardMaterial({ map: tuffT, roughness: 0.95, flatShading: true });
  const tuffT2 = tuffTexture('#c2ab90', 8); tuffT2.repeat.set(2, 2);
  const tuffMat2 = new THREE.MeshStandardMaterial({ map: tuffT2, roughness: 0.95, flatShading: true });
  const heroT = tuffTexture('#bda78d', 5); heroT.repeat.set(4, 3);
  const heroMat = new THREE.MeshStandardMaterial({ map: heroT, roughness: 0.95, flatShading: true, side: THREE.DoubleSide, ...C });
  const cutT = cutTexture(); cutT.repeat.set(0.35, 0.35);
  const cutMat = new THREE.MeshStandardMaterial({ map: cutT, roughness: 0.9, side: THREE.DoubleSide });
  const plT = plasterTexture(); plT.repeat.set(2, 1);
  const roomMat = new THREE.MeshStandardMaterial({ map: plT, roughness: 0.9, side: THREE.BackSide, emissive: 0xff9a40, emissiveIntensity: 0, ...C });
  const darkMat = kit.mat(0x2a1d14);
  const woodMat = kit.mat(0x7a5434);
  const doorMat = kit.mat(0x3f7fb8);
  const doorMat2 = kit.mat(0x4f9a7a);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd0ee, roughness: 0.15, metalness: 0.2, emissive: 0xffb050, emissiveIntensity: 0 });
  const frameMat = kit.mat(0xf1ead8);

  // ---------------- world: valley ----------------
  const gTex = groundTexture(); gTex.repeat.set(3000 / 10, 3000 / 10);
  const groundMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // Mount Sahand: broad volcano with a snow cap, plus foothills around the valley
  const sahand = new THREE.Group(); sahand.position.set(-60, 0, -470); scene.add(sahand);
  { const m = new THREE.Mesh(new THREE.ConeGeometry(330, 230, 9, 3), kit.mat(0x9c8f86, { roughness: 1 })); m.position.y = 115 - 4; m.geometry.computeVertexNormals(); sahand.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(95, 66, 9), kit.mat(0xf4f6f8, { roughness: 0.7 })); cap.position.y = 230 - 33 - 4 + 0.5; sahand.add(cap); }
  { const r = rng(2), mm = kit.mat(0xa89a8a, { roughness: 1 }), mm2 = kit.mat(0x96897d, { roughness: 1 });
    for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, d = 520 + r() * 220; if (Math.abs(a - Math.PI * 1.5) < 0.35) continue; const h = 50 + r() * 100, w = 90 + r() * 110; const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6), k % 2 ? mm : mm2); m.position.set(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m); } }
  // stream with a little bridge, poplars along it
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(900, 3.2), kit.mat(0x6fa7c0, { roughness: 0.25 })); stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.03, 44); scene.add(stream);
  { const r = rng(6); for (let x = -330; x < 330; x += 8 + r() * 6) { if (x > -150 && x < -40) continue; poplar(kit, scene, [x, 47.5 + (r() - 0.5) * 1.5], 0.9 + r() * 0.4); } }
  kit.box(scene, [3, 0.4, 5], 0, [8, 0, 44], { material: woodMat });
  // road with cars on the valley floor
  const road = new THREE.Mesh(new THREE.PlaneGeometry(900, 7), kit.mat(0x8e8a84, { roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.025, 96); road.receiveShadow = true; scene.add(road);
  const cars = [0, 1, 2, 3, 4, 5].map(k => ({ g: kit.car(scene, [0, 0, 0], P.cars[k % P.cars.length], 0), x0: -300 + k * 110, v: k % 2 ? 10 : -9, z: k % 2 ? 94.5 : 97.5 }));

  // ---------------- key places ----------------
  const HUT = V3(17, 0, 19), STALL = V3(-15, 0, 15), WS = V3(42, 0, -10), WALL = V3(6, 0, 17.5);
  const HOOKZ = 60, LANEZ = 26;

  // ---------------- cones ----------------
  const cones = [];   // {x, z, R, H, prof, mesh}
  const geoCache = [];
  for (let v = 0; v < 7; v++) { const prof = coneProfile(v + 2, 0.7 + (v % 3) * 0.12); geoCache.push({ prof, geo: coneGeometry(prof, 1, 1, 14, 14, 0.07) }); }
  const addCone = (x, z, R, H, v) => {
    const g = geoCache[v % geoCache.length];
    const m = new THREE.Mesh(g.geo, v % 2 ? tuffMat : tuffMat2); m.scale.set(R, H, R); m.position.set(x, 0, z); m.rotation.y = v * 1.3; m.castShadow = m.receiveShadow = true; scene.add(m);
    const c = { x, z, R, H, prof: g.prof, mesh: m }; cones.push(c); return c;
  };
  const keepOut = (x, z, R) => Math.hypot(x, z) < 14 + R || Math.hypot(x - HUT.x, z - HUT.z) < 7 + R || Math.hypot(x - STALL.x, z - STALL.z) < 6 + R ||
    Math.hypot(x - WS.x, z - WS.z) < 14 + R || (Math.abs(z - LANEZ) < 3 + R && x > -70 && x < 70) || Math.abs(z - 44) < 3 + R || Math.abs(z - 96) < 6 + R ||
    (x > -2 && x < 14 && z > 12 && z < 24) || (Math.abs(z - HOOKZ) < 2.6 + R);
  { const r = rng(11);
    // hook lane: dense cones close on both sides
    for (let x = -175; x < -30; x += 7 + r() * 4) { const R = 3.2 + r() * 2.5; addCone(x, HOOKZ + 3.4 + R * 0.8 + r() * 1.5, R, 9 + r() * 9, Math.floor(r() * 7)); }
    for (let x = -172; x < -30; x += 8 + r() * 5) { const R = 3 + r() * 2.2; addCone(x, HOOKZ - 3.4 - R * 0.8 - r() * 1.5, R, 8 + r() * 8, Math.floor(r() * 7)); }
    // people lane
    for (let x = -66; x < 66; x += 9 + r() * 6) { const R = 3 + r() * 2.5; if (!keepOut(x, LANEZ + 5 + R, 0.1)) addCone(x, LANEZ + 3.2 + R * 0.9, R, 9 + r() * 8, Math.floor(r() * 7)); }
    // winding-steps trio
    addCone(WS.x - 7, WS.z - 5, 5, 15, 1); addCone(WS.x + 6, WS.z + 3, 4.5, 13, 3); addCone(WS.x - 2, WS.z + 9, 4, 11, 5);
    // scatter
    let tries = 0;
    while (cones.length < 150 && tries++ < 6000) {
      const x = -190 + r() * 380, z = -190 + r() * 280, R = 3 + r() * 4.5;
      if (keepOut(x, z, R)) continue;
      if (cones.some(c => Math.hypot(c.x - x, c.z - z) < (c.R + R) * 0.95)) continue;
      addCone(x, z, R, R * (2.1 + r() * 1.2), Math.floor(r() * 7));
    }
  }
  // carved windows + doors on village cones (instanced)
  const surf = (c, a, y) => { const v = y / c.H, rr = c.R * c.prof(v) * 0.97; return V3(c.x + Math.sin(a) * rr, y, c.z + Math.cos(a) * rr); };
  const slope = (c, y) => { const v = y / c.H, d = 0.02; return Math.atan2(c.R * (c.prof(v) - c.prof(v + d)), c.H * d); };
  const winL = [], frL = [], doorL = [];
  { const r = rng(23);
    cones.forEach((c, ci) => {
      const nf = Math.max(1, Math.min(4, Math.floor(c.H / 4.5)));
      const aDoor = 0.6 + (r() - 0.5) * 1.2;   // doors face +x/+z, away from the westerly wind
      const pd = surf(c, aDoor, 0.95); doorL.push({ p: [pd.x, pd.y, pd.z], s: [1.0, 1.9, 0.5], r: aDoor, rx: -slope(c, 1) * 0.5, c: r() > 0.5 ? 0x3f7fb8 : 0x4f9a7a });
      for (let f = 0; f < nf; f++) { const y = 3.0 + f * 3.4; if (y > c.H * 0.62) break; const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) { const a = aDoor + (k - (n - 1) / 2) * 0.9 + (r() - 0.5) * 0.3; const p = surf(c, a, y); const sl = -slope(c, y);
          winL.push({ p: [p.x, p.y, p.z], s: [0.75, 0.9, 0.5], r: a, rx: sl }); frL.push({ p: [p.x, p.y - 0.5, p.z], s: [0.95, 0.12, 0.62], r: a, rx: sl }); } }
    });
  }
  const winM = inst(scene, darkMat, winL, boxG, false), frM = inst(scene, frameMat, frL, boxG, false), doorM = inst(scene, kit.mat(0xffffff), doorL, boxG, false);
  winM.geometry = boxG;
  // glass panes on most village windows (they glow warm in winter)
  const glL = winL.filter((w, i) => i % 3 !== 0).map(w => ({ p: w.p, s: [0.62, 0.74, 0.56], r: w.r, rx: w.rx }));
  const glassM = inst(scene, glassMat, glL, boxG, false);

  // ---------------- hero cone with cutaway rooms ----------------
  const HR = 7.5, HH = 19, hp = coneProfile(1, 0.8);
  const rad = y => HR * hp(clamp(y / HH, 0, 0.985));
  const hero = new THREE.Mesh(coneGeometry(hp, HR, HH, 40, 30, 0), heroMat); hero.castShadow = hero.receiveShadow = true; scene.add(hero);
  const ROOMS = [[0.15, 2.9], [3.6, 6.1], [6.8, 9.1], [9.8, 11.8]].map(([y0, y1]) => { const hw = Math.min(4.3, rad(y1) - 1.25); const dz = Math.min(2.6, 0.8 * Math.sqrt(Math.max(0.5, rad(y1) ** 2 - hw * hw))); return { y0, y1, hw, dz }; });
  const outline = () => { const pts = []; for (let k = 0; k <= 40; k++) { const v = k / 40 * 0.985; pts.push([HR * hp(v), v * HH]); } pts.push([0.001, HH]); return pts; };
  const OL = outline();
  const capFor = n => {
    const sh = new THREE.Shape(); sh.moveTo(HR * 1.08, -1); OL.forEach(([x, y]) => sh.lineTo(x, y)); for (let k = OL.length - 1; k >= 0; k--) sh.lineTo(-OL[k][0], OL[k][1]); sh.lineTo(-HR * 1.08, -1); sh.closePath();
    for (let k = 0; k < n; k++) { const r = ROOMS[k], h = new THREE.Path(); h.moveTo(-r.hw, r.y0); h.lineTo(r.hw, r.y0); h.lineTo(r.hw, r.y1); h.lineTo(-r.hw, r.y1); h.closePath(); sh.holes.push(h); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), cutMat); m.position.z = 0.002; m.receiveShadow = true; scene.add(m); m.visible = false; return m;
  };
  const caps = [0, 1, 2, 3, 4].map(capFor);
  const roomBoxes = ROOMS.map(r => { const m = new THREE.Mesh(boxG, roomMat); m.scale.set(2 * r.hw, r.y1 - r.y0, 2 * r.dz); m.position.set(0, (r.y0 + r.y1) / 2, 0); m.receiveShadow = true; scene.add(m); m.visible = false; return m; });
  const plugs = ROOMS.map(r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r.hw, r.y1 - r.y0), cutMat); m.position.set(0, (r.y0 + r.y1) / 2, 0.01); scene.add(m); m.visible = false; return m; });
  // floors (rugs) inside rooms
  const rugs = ROOMS.map((r, k) => { const m = kit.box(scene, [2 * r.hw - 0.6, 0.05, r.dz * 0.9], 0, [0, r.y0, -r.dz * 0.5], { material: kit.mat([0xc9b48a, 0xb5403a, 0x9b3a5a, 0xc9b48a][k]) }); m.visible = false; return m; });
  // hero door + front windows (exterior)
  const heroDoorHole = kit.box(scene, [1.4, 2.3, 1.2], 0, [1.2, 0, rad(1.2) - 0.35], { material: darkMat }); heroDoorHole.visible = false;
  const heroDoor = kit.box(scene, [1.2, 2.1, 0.12], 0, [1.2, 0, rad(1.2) + 0.12], { material: doorMat }); heroDoor.visible = false;
  const heroWins = [];
  { const spots = [[-0.55, 1.6, 0], [0.2, 4.7, 1], [-0.35, 4.9, 1], [0.6, 5.0, 1], [-0.2, 7.9, 2], [0.4, 8.1, 2], [0.05, 10.8, 3], [-0.9, 7.6, 2], [0.95, 2.0, 0]];
    spots.forEach(([a, y, f], k) => { const rr = rad(y) * 0.985, g = new THREE.Group(); g.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr); g.rotation.set(0, a, 0); g.rotateX(-Math.atan2(rad(y) - rad(y + 0.4), 0.4) * 0.8); scene.add(g);
      const hole = kit.box(g, [0.9, 1.1, 0.9], 0, [0, -0.55, 0], { material: darkMat });
      const fr = kit.box(g, [1.15, 0.14, 0.5], 0, [0, -0.68, 0.3], { material: frameMat });
      const gl = kit.box(g, [0.78, 0.96, 0.1], 0, [0, -0.48, 0.48], { material: glassMat });
      const pop = new THREE.Group(); g.userData = { hole, fr, gl, k }; heroWins.push(g); g.visible = false; }); }
  // section-cut wall-thickness marker (S12)
  const thick = new THREE.Group(); scene.add(thick); thick.visible = false;
  { const r = ROOMS[1], y = (r.y0 + r.y1) / 2, x0 = r.hw, x1 = rad(y); const m = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
    const bar = kit.box(thick, [x1 - x0, 0.16, 0.16], 0, [(x0 + x1) / 2, y, 0.15], { material: m, center: true }); thick.userData.bar = bar;
    for (const x of [x0, x1]) kit.box(thick, [0.12, 0.8, 0.16], 0, [x, y, 0.15], { material: m, center: true }); }

  // ---------------- interior props ----------------
  const R0 = ROOMS[0], R1 = ROOMS[1], R2 = ROOMS[2], R3 = ROOMS[3];
  const flock = [[-2.2, -1.0], [-0.6, -1.5], [1.0, -0.9]].map(([x, z], k) => { const s = sheep(kit, scene, 1); s.position.set(x, R0.y0, z); s.rotation.y = k * 1.2 + 0.3; s.visible = false; return s; });
  const hay = kit.box(scene, [1.2, 0.5, 0.8], 0, [-3.2, R0.y0, -1.6], { material: kit.mat(0xd9b65a) }); hay.visible = false;
  const fam = [[-1.6, R1, -1.2, 1], [0.4, R1, -1.6, 0.85], [-0.6, R2, -1.2, 1]].map(([x, r, z, s]) => { const p = kit.person(scene, [x, r.y0, z], s); p.visible = false; return p; });
  const table = kit.box(scene, [1.1, 0.4, 0.7], 0, [1.6, R1.y0, -1.3], { material: woodMat }); table.visible = false;
  const sacks = [[-1.0, -1.0], [-0.2, -1.4], [0.6, -0.9], [-0.6, -1.9]].map(([x, z], k) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.8, 8), kit.mat(k % 2 ? 0xcdb48a : 0xb89a6a)); m.position.set(x, R3.y0 + 0.4, z); m.castShadow = true; scene.add(m); m.visible = false; return m; });
  // stairs: steps in rooms 0-2 rising to a shaft into the room above
  const stairs = [];
  for (let k = 0; k < 3; k++) { const a = ROOMS[k], b = ROOMS[k + 1]; const sx = Math.min(a.hw, b.hw) - 0.75; const n = 6;
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.0, b.y0 - a.y1 + 0.02), darkMat); shaft.position.set(sx, (a.y1 + b.y0) / 2, 0.012); scene.add(shaft); shaft.visible = false;
    const steps = []; for (let j = 0; j < n; j++) { const h = (a.y1 - a.y0) * (j + 1) / n; const m = kit.box(scene, [0.5, h, 1.0], 0, [sx - (n - 1 - j) * 0.45, a.y0, -0.6], { material: cutMat }); m.material = new THREE.MeshStandardMaterial({ map: cutT, roughness: 0.9, ...C }); m.visible = false; steps.push(m); }
    stairs.push({ shaft, steps, sx }); }
  const climber = kit.person(scene, [0, 0, 0], 0.95); climber.visible = false;
  // digger with a pick
  const digger = kit.person(scene, [0, 0, 0], 1); digger.visible = false;
  const pick = new THREE.Group(); pick.position.set(0, 1.15, 0.15); digger.add(pick);
  kit.box(pick, [0.07, 0.07, 1.0], 0, [0, 0, 0.45], { material: woodMat, center: true });
  kit.box(pick, [0.06, 0.5, 0.08], 0, [0, 0, 0.95], { material: kit.mat(0x555b61), center: true });

  // ---------------- naive hut ----------------
  const hut = new THREE.Group(); hut.position.copy(HUT); scene.add(hut);
  const hutBlocks = [];
  { const r = rng(31), stone = [kit.mat(0xa59a8c), kit.mat(0x8f8679), kit.mat(0xb5ab9c)];
    for (let row = 0; row < 5; row++) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; if (row < 3 && (k === 4)) continue; const m = kit.box(hut, [0.9, 0.48, 0.55], 0, [Math.sin(a) * 1.8, row * 0.5, Math.cos(a) * 1.8], { material: stone[(row + k) % 3] }); m.rotation.y = a; m.userData.home = m.position.clone(); m.userData.rv = [r() - 0.5, r(), r() - 0.5]; hutBlocks.push(m); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.2, 10), kit.mat(0x9a7a50)); roof.position.y = 3.1; roof.castShadow = true; hut.add(roof); roof.userData.home = roof.position.clone(); roof.userData.rv = [0.3, 1, 0.2]; hutBlocks.push(roof); }
  const shiver = kit.person(scene, [HUT.x + 1.8, 0, HUT.z + 2.4], 1); shiver.visible = false;
  const scarf = kit.box(shiver, [0.5, 0.12, 0.5], 0, [0, 1.25, 0], { material: kit.mat(0xd9443a) });

  // ---------------- people, donkey, sheep outside ----------------
  const walkers = []; { const r = rng(41);
    for (let k = 0; k < 14; k++) { const p = kit.person(scene, [0, 0, 0], 0.95 + r() * 0.1); walkers.push({ p, lane: k < 8 ? 'hook' : 'lane', x0: (k < 8 ? -170 : -60) + r() * (k < 8 ? 130 : 120), v: (r() > 0.5 ? 1 : -1) * (1.0 + r() * 0.5), dz: (r() - 0.5) * 2.4 }); } }
  const crowd = []; { const r = rng(43); for (let k = 0; k < 22; k++) { const p = kit.person(scene, [0, 0, 0], 0.95 + r() * 0.1); crowd.push({ p, x0: -40 + r() * 50, v: (r() > 0.5 ? 1 : -1) * (1.0 + r() * 0.6), dz: (r() - 0.5) * 3 }); p.visible = false; } }
  const dk = donkey(kit, scene); const dk2 = donkey(kit, scene);
  const flockOut = [0, 1, 2, 3, 4].map(k => sheep(kit, scene, 0.9));

  // ---------------- honey stall + Gus ----------------
  const stall = new THREE.Group(); stall.position.copy(STALL); scene.add(stall);
  kit.box(stall, [2.6, 0.9, 1.1], 0, [0, 0, 0], { material: woodMat });
  kit.box(stall, [2.8, 0.06, 1.25], 0, [0, 0.9, 0], { material: kit.mat(0x9a6a40) });
  for (const [x, z] of [[-1.35, -0.6], [1.35, -0.6]]) kit.box(stall, [0.08, 2.4, 0.08], 0, [x, 0, z], { material: woodMat });
  const canopy = kit.box(stall, [3.0, 0.08, 1.6], 0, [0, 2.4, -0.1], { material: kit.mat(0xe0a33a) }); canopy.rotation.x = 0.15;
  const honeyMat = new THREE.MeshStandardMaterial({ color: 0xe8a020, roughness: 0.3, transparent: true, opacity: 0.92 });
  const jarGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.32, 12), lidMat = kit.mat(0xf2ede2);
  const mkJar = parent => { const g = new THREE.Group(); const j = new THREE.Mesh(jarGeo, honeyMat); j.position.y = 0.16; j.castShadow = true; g.add(j); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), lidMat); l.position.y = 0.34; g.add(l); parent.add(g); g.userData.lid = l; return g; };
  [[-1.15, 0.25], [-0.85, 0.3], [1.0, 0.25], [1.2, -0.05], [-1.0, -0.25], [0.95, -0.3], [-0.6, -0.35], [0.6, -0.4]].forEach(([x, z]) => { const j = mkJar(stall); j.position.set(x, 0.93, z); });
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.4), kit.mat(0xf2b632)); comb.position.set(0.1, 0.97, -0.35); stall.add(comb);
  const gusJar = mkJar(scene); gusJar.userData.lid.visible = false;
  const vendor = kit.person(scene, [STALL.x + 0.2, 0, STALL.z - 1.1], 1);
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;
  // finale wall
  const wallStone = new THREE.MeshStandardMaterial({ map: (() => { const t = tuffTexture('#a8987f', 12); t.repeat.set(2, 0.5); return t; })(), roughness: 0.95 });
  kit.box(scene, [7, 1.0, 0.9], 0, [WALL.x, 0, WALL.z], { material: wallStone });

  // ---------------- winding steps (wind break) ----------------
  const stepsW = [];
  { for (let k = 0; k < 26; k++) { const u = k / 25, a = -1.6 + u * 4.2; const x = WS.x - 12 + u * 20 + Math.sin(a) * 4, z = WS.z + 8 - u * 6 + Math.cos(a) * 5; const m = kit.box(scene, [1.8, 0.25 + u * 2.6, 1.2], 0, [x, 0, z], { material: wallStone }); m.rotation.y = -a; stepsW.push(m); } }

  // ---------------- ash slab (S1-S2) + volcano puffs ----------------
  const ashMat = new THREE.MeshStandardMaterial({ map: (() => { const t = tuffTexture('#a99b8c', 21); t.repeat.set(60, 60); return t; })(), roughness: 1 });
  const ash = new THREE.Mesh(boxG, ashMat); ash.scale.set(520, 1, 400); ash.receiveShadow = true; scene.add(ash); ash.visible = false;
  const puffs = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(k % 2 ? 0x6e6660 : 0x8a817a, { roughness: 1 })); m.visible = false; scene.add(m); puffs.push(m); }

  // ---------------- particles: flakes (ash/snow/chips) and streaks (rain/wind) ----------------
  const NP = 700;
  const flakeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), flakeMat, NP); flakes.frustumCulled = false; scene.add(flakes);
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), streakMat, NP); streaks.frustumCulled = false; scene.add(streaks);
  const pr = []; { const r = rng(77); for (let i = 0; i < NP; i++) pr.push([r(), r(), r(), r(), r()]); }
  const dm = new THREE.Object3D();
  const hideP = (m, i) => { dm.position.set(0, -100, 0); dm.scale.setScalar(0.001); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); };
  // volume around c: half-sizes [sx, sy, sz]; velocity v per second; wraps
  const field = (m, t, c, [sx, sy, sz], v, size, n, spin = 0) => {
    for (let i = 0; i < NP; i++) {
      if (i >= n) { hideP(m, i); continue; }
      const [a, b, cc, d, e] = pr[i];
      const w = (x, L) => ((x % (2 * L)) + 2 * L) % (2 * L) - L;
      dm.position.set(c.x + w(a * 2 * sx + v[0] * t, sx), c.y + w(b * 2 * sy + v[1] * t, sy), c.z + w(cc * 2 * sz + v[2] * t, sz));
      dm.rotation.set(spin * t * (d + 0.3), spin * t * e, 0);
      dm.scale.set(size[0] * (0.6 + d * 0.8), size[1] * (0.6 + d * 0.8), size[2] * (0.6 + e * 0.8)); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  const NCH = 60, chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), kit.mat(0xd9c7a8), NCH); chips.frustumCulled = false; scene.add(chips);
  const chipBurst = (t, p, dirx, dirz, on) => {
    for (let i = 0; i < NCH; i++) { if (!on) { hideP(chips, i); continue; } const [a, b, c, d] = pr[i]; const ph = ((t * 1.6 + a) % 1); dm.position.set(p.x + (dirx * (1.2 + b) + (c - 0.5) * 1.2) * ph, p.y + (0.3 + d * 0.8) * ph * 3 - 4.9 * ph * ph * 0.6, p.z + (dirz * (1.2 + b) + (a - 0.5) * 1.2) * ph); dm.rotation.set(t * 5 + i, t * 3, 0); dm.scale.setScalar(0.8 + b); dm.updateMatrix(); chips.setMatrixAt(i, dm.matrix); }
    chips.instanceMatrix.needsUpdate = true;
  };

  // ---------------- key times ----------------
  const coneT = wt(/cones/i, 0, 2.5), termT = wt(/termite/i, 0, 3.6);
  const sahT = wt(/sahand/i, 1, 0.9), ashWT = wt(/hundred|metres/i, 1, 2.6);
  const tuffT_ = wt(/tuff/i, 2, 2.0), rainT = wt(/rain/i, 2, 2.6), spireT = wt(/spires/i, 2, 4.0);
  const hutT = wt(/hut/i, 3, 2.2), winT = wt(/winters/i, 4, 1.0), windT4 = wt(/wind/i, 4, 2.8);
  const colT = T0(5) + 0.35, carveT = wt(/carve/i, 5, 1.6), pickT = wt(/picks/i, 5, 3.0);
  const roofT = wt(/roof/i, 6, 2.4);
  const c0 = T0(6) + 0.05, c1 = wt(/going|up/i, 7, 2.0) - 0.4, c2 = wt(/two/i, 8, 1.0) - 0.2, c3 = wt(/four/i, 8, 1.4) - 0.2;
  const carveTimes = [c0, c1, c2, c3], carveDur = [0.9, 1.0, 0.6, 0.6];
  const twoT = wt(/two/i, 8, 1.0), stairT = wt(/stairs/i, 9, 2.6);
  const aniT = wt(/animals/i, 10, 0.2), famT = wt(/family/i, 10, 1.6), stoT = wt(/storage/i, 10, 2.9);
  const winDT = wt(/windows/i, 11, 2.2), glassT = wt(/glass/i, 11, 4.2);
  const blankT = wt(/blanket/i, 12, 2.8), thickT = wt(/thick/i, 12, 1.5);
  const coolT = wt(/cool/i, 13, 0.7), warmT = wt(/winter/i, 13, 2.0);
  const honeyT = wt(/honey/i, 14, 2.0), gluedT = wt(/glued/i, 14, 3.4);
  const windT = wt(/wind/i, 15, 2.4), yrsT = wt(/seven|hundred/i, 16, 2.4);
  const CUT = t => (t >= T0(6) && t < T0(11)) || (t >= T0(12) && t < T0(13));

  // ---------------- per-frame update ----------------
  let skyTex = null;
  const snowC = new THREE.Color(0xf4f6f8), grC = new THREE.Color(0xffffff);
  on(t => {
    // sun / golden
    const focus = t < T0(1) ? V3(-100, 0, HOOKZ) : t < T0(3) ? V3(0, 0, 0) : t >= T0(14) && t < T0(15) ? STALL : t >= T0(15) && t < T0(16) ? WS : t >= T0(16) && t < T0(17) ? V3(-10, 0, LANEZ) : V3(4, 0, 8);
    sun.target.position.copy(focus);
    const gold = prog(t, T0(17) - 0.3, 1.4);
    setGolden(gold);
    sun.position.set(focus.x + 110 + 90 * gold, sun.position.y, focus.z + 140);
    const winter = (t >= T0(4) && t < T0(5)) ? 1 : (t >= T0(12) && t < T0(13)) ? 1 : (t >= T0(13) && t < T0(14)) ? prog(t, warmT - 0.4, 0.8) : 0;
    groundMat.color.copy(grC).lerp(snowC, 0.0).multiplyScalar(1); groundMat.color.setRGB(1, 1, 1).lerp(new THREE.Color(1.6, 1.65, 1.75), winter * 0.6);
    hemi.intensity = (1.5 - 0.5 * gold) * (1 - 0.15 * winter);
    glassMat.emissiveIntensity = Math.max(winter * 0.9, gold * 0.6);
    roomMat.emissiveIntensity = (t >= T0(12) && t < T0(13)) ? 0.25 * prog(t, blankT - 0.6, 0.8) : 0;

    // cars, walkers, animals
    cars.forEach(c => { const x = -450 + ((((c.x0 + 450) + c.v * t) % 900) + 900) % 900; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { const z = w.lane === 'hook' ? HOOKZ : LANEZ, span = w.lane === 'hook' ? 150 : 130, base = w.lane === 'hook' ? -180 : -65; const x = base + ((((w.x0 - base) + w.v * t) % span) + span) % span; w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, z + w.dz); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    crowd.forEach(w => { w.p.visible = t >= T0(15); const x = -45 + ((((w.x0 + 45) + w.v * (t - T0(16))) % 60) + 60) % 60; w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, LANEZ + w.dz); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    dk.position.set(-150 + t * 3.2, 0, HOOKZ - 1.2); dk.userData.walk(t);
    dk2.position.set(-30 + (t - T0(16)) * 1.6, 0, LANEZ + 1.4); dk2.userData.walk(t);
    flockOut.forEach((s, k) => { s.position.set(-95 + k * 1.6 + Math.sin(t * 0.6 + k) * 0.8, 0, HOOKZ + 1.2 + (k % 2) * 0.9); s.rotation.y = Math.sin(t + k) * 0.5; s.userData.head.position.y = 0.78 - Math.abs(Math.sin(t * 2 + k)) * 0.2; });

    // S1-S2 ash slab: rises during S1, erodes away during S2
    const ashY = t < T0(1) ? 0 : t < T0(2) ? 23 * prog(t, sahT - 0.3, Math.max(1, T1(1) - sahT), ease.inOut) : t < T0(3) ? 23 * (1 - prog(t, T0(2) + 0.3, D(2) - 0.4, ease.inOut)) : 0;
    ash.visible = ashY > 0.05; ash.scale.y = Math.max(0.01, ashY); ash.position.set(0, ashY / 2 - 0.01, -60);
    puffs.forEach((m, k) => { const on = t >= T0(1) && t < T0(2); m.visible = on; if (!on) return; const ph = ((t - T0(1)) * 0.25 + k / 14) % 1; m.position.set(sahand.position.x + Math.sin(k * 2.3) * 30 * ph, 226 + ph * 160, sahand.position.z + Math.cos(k * 1.7) * 20 * ph); m.scale.setScalar(20 + ph * 60); });

    // S3-S5 hut: pops up, shakes in the wind, collapses
    hut.visible = t >= T0(3) + 0.5 && t < T0(5) + 1.6;
    { const s = pk(t, T0(3) + 0.5, 0.5), shake = t >= winT && t < T0(5) ? 0.05 : 0;
      hut.scale.setScalar(Math.max(0.01, s)); hut.rotation.z = Math.sin(t * 31) * shake * 0.4;
      const f = clamp((t - colT) / 1.0);
      hutBlocks.forEach(b => { const [rx, ry, rz] = b.userData.rv, h = b.userData.home; b.position.set(h.x + rx * 3 * f, Math.max(0.2, h.y + ry * 1.5 * f - 6 * f * f), h.z + rz * 3 * f); b.rotation.x = rx * 3 * f; }); }
    shiver.visible = t >= winT - 0.6 && t < T0(5); shiver.position.x = HUT.x + 1.8 + Math.sin(t * 40) * 0.04; scarf.rotation.y = Math.sin(t * 9) * 0.6;

    // cutaway state
    const cut = CUT(t); clipPlane.constant = cut ? 0 : 1000;
    const nCarved = carveTimes.filter(c => t >= c).length;
    caps.forEach((m, k) => (m.visible = cut && k === nCarved));
    roomBoxes.forEach((m, k) => (m.visible = cut && k < nCarved));
    plugs.forEach((m, k) => { const f = prog(t, carveTimes[k], carveDur[k], ease.out); m.visible = cut && t >= carveTimes[k] && f < 1; m.scale.set(Math.max(0.01, 1 - f), Math.max(0.01, 1 - f), 1); });
    rugs.forEach((m, k) => (m.visible = cut && t >= carveTimes[k] + carveDur[k]));
    heroWins.forEach(g => { const tk = winDT - 0.2 + g.userData.k * 0.12; const on = !cut && t >= T0(11) - 0.01 && t >= tk; g.visible = on; g.scale.setScalar(Math.max(0.01, pk(t, tk, 0.4))); g.userData.gl.visible = t >= glassT + g.userData.k * 0.08; g.userData.fr.visible = g.userData.gl.visible; });
    heroDoorHole.visible = !cut && t >= carveT - 0.1; heroDoorHole.scale.set(1, Math.max(0.01, prog(t, carveT - 0.1, 1.2, ease.out)), 1);
    heroDoor.visible = !cut && t >= glassT; heroDoor.scale.setScalar(Math.max(0.01, pk(t, glassT + 0.3, 0.4)));
    thick.visible = cut && t >= thickT - 0.2 && t < T0(13); thick.scale.set(1, Math.max(0.01, pk(t, thickT - 0.2)), 1);
    // props
    flock.forEach((s, k) => { const tk = aniT + k * 0.15; s.visible = cut && t >= tk; s.scale.setScalar(Math.max(0.01, pk(t, tk))); s.userData.head.position.y = 0.78 - Math.abs(Math.sin(t * 2.5 + k)) * 0.18; });
    hay.visible = cut && t >= aniT;
    fam.forEach((p, k) => { const tk = famT + k * 0.15; p.visible = cut && t >= tk; p.scale.setScalar(Math.max(0.01, pk(t, tk)) * (k === 1 ? 0.85 : 1)); p.rotation.y = Math.sin(t * 1.5 + k) * 0.5; });
    table.visible = cut && t >= famT;
    sacks.forEach((m, k) => { const tk = stoT + k * 0.12; m.visible = cut && t >= tk; m.scale.setScalar(Math.max(0.01, pk(t, tk))); });
    stairs.forEach((s, k) => { const t0 = stairT - 0.6 + k * 0.45; s.shaft.visible = cut && t >= t0; s.steps.forEach((m, j) => { const tj = t0 + j * 0.06; m.visible = cut && t >= tj; m.scale.y = Math.max(0.01, prog(t, tj, 0.3, ease.out)); }); });
    { const on = cut && t >= T0(9) && t < T0(10); climber.visible = on; if (on) { const s = stairs[1], f = clamp((t - (stairT - 0.2)) / 2.2), j = f * 6; climber.position.set(s.sx - 5 * 0.45 + f * 5 * 0.45, R1.y0 + (R1.y1 - R1.y0) * Math.min(6, Math.floor(j) + 1) / 6 * (f > 0 ? 1 : 0), -0.6); climber.rotation.y = 0; } }
    // digger: at the door (S5), then in the room being carved (S6-S8)
    { let on = false, p = null, dx = 0, dz = 1;
      if (t >= carveT - 0.4 && t < T0(6)) { on = true; p = V3(1.2, 0, rad(1.2) + 1.2); digger.rotation.y = Math.PI; dz = 1; }
      else if (t >= T0(6) && t < T0(9)) { const k = Math.max(0, nCarved - 1), r = ROOMS[k]; on = true; p = V3(-r.hw * 0.45, r.y0, -r.dz * 0.4); digger.rotation.y = -Math.PI / 2 + 0.4; dx = -1; dz = 0.3; }
      digger.visible = on; if (on) digger.position.copy(p);
      pick.rotation.x = -0.9 + Math.abs(Math.sin(t * 6)) * 1.5;
      const burst = on && (t < T0(6) ? t >= carveT : carveTimes.some((c, k) => t >= c && t < c + carveDur[k] + 0.8));
      chipBurst(t, on ? (t < T0(6) ? V3(1.2, 1.2, rad(1.2) + 0.3) : V3(p.x - 0.8, p.y + 1.0, p.z)) : V3(), t < T0(6) ? 0.6 : -1, t < T0(6) ? 0.8 : 0.3, burst); }

    // Gus: honey gag (S14) and finale (S18)
    let gOn = false; gusJar.visible = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(0.5);
      const land = prog(t, T0(14), 0.8, ease.out), G = V3(STALL.x - 0.15, 0.93, STALL.z + 0.3);
      const dip = t < gluedT ? prog(t, honeyT + 0.1, 0.35, ease.out) * (1 - prog(t, honeyT + 0.9, 0.3, ease.inOut)) : 0;
      const stuck = t >= gluedT - 0.35;
      gus.position.set(G.x - 2.5 * (1 - land), G.y + 2.0 * (1 - land) * (1 - land), G.z + 1.0 * (1 - land));
      const tug = stuck ? Math.sin((t - gluedT) * 14) : 0;
      gus.rotation.set(0, stuck ? 0.25 + tug * 0.35 : 0.25, -0.75 * dip + (stuck ? 0.25 + Math.abs(tug) * 0.15 : 0));
      gus.userData.flap(t, land < 1 || (stuck && t > gluedT + 0.2));
      gus.updateMatrixWorld();
      if (!stuck) { gusJar.visible = true; gusJar.position.set(G.x + 0.5, 0.93, G.z); gusJar.rotation.set(0, 0, 0); }
      else { gusJar.visible = true; const bk = V3(1.12, 1.17, 0); gus.localToWorld(bk); gusJar.position.set(bk.x, bk.y - 0.26, bk.z); gusJar.rotation.set(tug * 0.3, 0, -0.5 + tug * 0.25); }
    }
    if (t >= T0(18) - 0.05) {
      gOn = true; gus.scale.setScalar(0.8);
      const k = prog(t, T0(18) - 0.05, 0.7, ease.out), G = V3(WALL.x - 1.2, 1.0, WALL.z + 0.05);
      gus.position.set(G.x - 3 * (1 - k), G.y + 2.5 * (1 - k), G.z - 2 * (1 - k));
      gus.rotation.set(0, -0.55 + Math.sin(t * 3) * 0.18 * (k > 0.98), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.4 && ((t - T0(18) - 1.4) % 1.3) < 0.4;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // particles are placed relative to the camera, so they run after the camera is set
  const particles = (t, cam) => {
    const c = cam.position.clone(), f = new THREE.Vector3(); cam.getWorldDirection(f); c.addScaledVector(f, 7);
    let fl = 0, st = 0;
    if (t >= T0(1) && t < T0(2)) { flakeMat.color.setHex(0x7a726b); field(flakes, t, c, [9, 7, 9], [0.6, -2.2, 0.3], [0.12, 0.05, 0.12], 500, 2); fl = 1; }
    else if ((t >= T0(4) && t < T0(5)) || (t >= T0(12) && t < T0(13)) || (t >= warmT - 0.3 && t < T0(14))) {
      flakeMat.color.setHex(0xffffff); const ww = t < T0(5) ? 7 : 1.2; const cc = t >= T0(12) && t < T0(13) ? c.clone().add(V3(0, 0, 3.5)) : c; field(flakes, t, cc, [8, 7, 6], [ww, -2.6, 0.4], [0.09, 0.09, 0.09], 600, 3); fl = 1; }
    if (t >= T0(2) && t < T0(3)) { streakMat.color.setHex(0xcfe4f6); streakMat.opacity = 0.55; field(streaks, t, c, [9, 7, 9], [0.8, -26, 0.4], [0.03, 1.1, 0.03], 650); st = 1; }
    else if ((t >= windT4 - 0.2 && t < T0(5)) || (t >= T0(15) && t < T0(16))) {
      streakMat.color.setHex(0xffffff); streakMat.opacity = 0.55;
      if (t < T0(5)) field(streaks, t, c, [10, 4, 7], [24, 0, 0], [2.4, 0.04, 0.04], 220);
      else { // wind gusts hit the winding steps and break up
        for (let i = 0; i < NP; i++) { if (i >= 260) { hideP(streaks, i); continue; } const [a, b, cc2, d] = pr[i]; const ph = (t * 0.55 + a) % 1; const x = WS.x - 30 + ph * 34, broken = clamp((x - (WS.x - 10)) / 8); const z = WS.z - 8 + cc2 * 22 + Math.sin(ph * 20 + i) * broken * 3; const y = 0.5 + b * 7 + Math.sin(ph * 15 + i) * broken * 2; dm.position.set(x, y, z); dm.rotation.set(0, Math.sin(ph * 10 + i) * broken, 0); dm.scale.set(2.6 * (1 - 0.75 * broken), 0.05, 0.05); dm.updateMatrix(); streaks.setMatrixAt(i, dm.matrix); }
        streaks.instanceMatrix.needsUpdate = true; }
      st = 1; }
    flakes.visible = !!fl; streaks.visible = !!st;
  };

  // ---------------- overlays ----------------
  const lab = (txt, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opts); s.visible = false; s.name = txt; return s; };
  const HUD = [];
  const SY = f => (1 - 2 * f) * 16 / 9;          // frame fraction from the top -> placeHud sy
  const hud = (txt, t0, t1, f, frac, opts) => { const s = lab(txt, opts); const a = s.userData.baseScale.x / s.userData.baseScale.y; HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac: Math.min(frac, 0.84 / a) }); return s; };
  const L1 = 0.19, L2 = 0.3;
  hud('STONE CONES', coneT - 0.15, T0(1), L1, 0.125);
  hud('termite mounds?', termT - 0.1, T0(1), L2, 0.085, { color: '#ffe08a' });
  hud('MOUNT SAHAND', sahT - 0.1, T0(2), L1, 0.125);
  hud('100+ m of ash', ashWT - 0.1, T0(2), L2, 0.09, { color: '#ffd9a0' });
  hud('SOFT TUFF', tuffT_ - 0.1, T0(3), L1, 0.125);
  hud('rain + frost', rainT - 0.1, T0(3), L2, 0.09, { color: '#bfe3ff' });
  hud('STONE HUT', hutT - 0.1, T0(4), L1, 0.125);
  hud('LONG, COLD WINTERS', winT - 0.1, T0(5), L1, 0.11, { color: '#bfe3ff' });
  hud('wind!', windT4 - 0.1, T0(5), L2, 0.09, { color: '#ffffff' });
  hud('CARVED BY HAND', pickT - 0.3, T0(6), L1, 0.11);
  hud('FREE ROCK ROOF', roofT - 0.3, T0(7), L1, 0.11, { color: '#ffe08a' });
  hud('GO UP', c1, T0(8), L1, 0.125);
  hud('2–4 FLOORS', twoT - 0.1, T0(9), L1, 0.12, { color: '#ffe08a' });
  hud('CARVED STAIRS', stairT - 0.2, T0(10), L1, 0.11);
  hud('ANIMALS', aniT - 0.1, famT - 0.1, L1, 0.125, { color: '#c6ff9a' });
  hud('FAMILY', famT - 0.1, stoT - 0.1, L1, 0.125, { color: '#ffd9a0' });
  hud('STORAGE', stoT - 0.1, T0(11), L1, 0.125, { color: '#bfe3ff' });
  hud('WINDOWS + DOORS', winDT - 0.2, T0(12), L1, 0.11);
  hud('now with glass', glassT - 0.1, T0(12), L2, 0.085, { color: '#bfe3ff' });
  hud('THICK ROCK WALLS', thickT - 0.2, T0(13), L1, 0.11);
  hud('= a blanket', blankT - 0.1, T0(13), L2, 0.085, { color: '#ffd9a0' });
  hud('COOL IN SUMMER', coolT - 0.1, warmT - 0.1, L1, 0.11, { color: '#bfe3ff' });
  hud('WARM IN WINTER', warmT - 0.1, T0(14), L1, 0.11, { color: '#ffc68a' });
  hud('little heating', warmT + 0.8, T0(14), L2, 0.085, { color: '#ffffff' });
  hud('VILLAGE HONEY', honeyT - 0.1, gluedT + 0.05, L1, 0.11, { color: '#ffd27a' });
  hud('WIND BREAK', windT - 0.4, T0(16), L1, 0.125);
  hud('said: ~700 years', yrsT - 0.3, T0(17), L1, 0.085, { color: '#ffe08a' });
  hud('KANDOVAN', T0(17) + 0.5, T0(18), 0.11, 0.15);
  hud('rock homes · Iran', T0(17) + 1.0, T0(18), 0.225, 0.075, { color: '#fff2c8' });
  hud('carved into volcanic tuff', T0(17) + 1.5, T0(18), 0.32, 0.06, { color: '#fff2c8' });
  const bMm = kit.bubble(scene, 'Mmmf!', [0, 0, 0], 1); bMm.visible = false; bMm.name = 'Mmmf';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'Next';
  [bMm, bNext].forEach(b => (b.userData.baseScale = b.scale.clone()));

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0, drift: 0 }));
  const span = (i, j) => T0(j) - T0(i);
  // S0 hook: race low down the cone lane, looking diagonally into the cones so they stream past
  dir.follow(0, (t, u) => { const x = -168 + 21 * t; return { pos: [x, 2.0 + Math.sin(t * 3) * 0.25, HOOKZ - 0.8 + Math.sin(t * 1.4) * 0.6], look: [x + 7, 3.2 + 2.2 * u, HOOKZ + 6.5 - 2 * u] }; });
  // S1: the volcano erupts, ash buries the valley; camera dives forward as ash falls past
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-20, -8, k), lerp(46, 30, k), lerp(130, 70, k)], look: [lerp(-50, -20, k), lerp(120, 22, k), lerp(-420, -120, k)] }; });
  // S2: rain erodes the slab into cones; camera descends with the surface
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, 0.2, k), r = lerp(46, 30, k); const ay = t < T0(2) + 0.3 ? 23 : 23 * (1 - prog(t, T0(2) + 0.3, D(2) - 0.4, ease.inOut)); return { pos: [Math.sin(a) * r, ay + lerp(14, 6, k), Math.cos(a) * r + 10], look: [0, ay * 0.6 + 4, 0] }; });
  // S3-S4: the hut on the open slope, orbiting close; snow and wind in S4
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(clamp((t - T0(3)) / span(3, 5))), a = lerp(1.6, 0.2, k), r = lerp(10, 7, k); return { pos: [HUT.x + Math.sin(a) * r, lerp(3.2, 2.4, k), HUT.z + Math.cos(a) * r], look: [HUT.x, 1.6, HUT.z] }; });
  // S5: the hut collapses, swing to the hero cone where the door is carved
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(clamp(u * 1.4)); return { pos: [lerp(HUT.x + 5, 4.5, k), lerp(3.0, 2.4, k), lerp(HUT.z + 8, rad(1.2) + 6.5, k)], look: [lerp(HUT.x, 1.0, k), lerp(1.6, 1.6, k), lerp(HUT.z, rad(1.2), k)] }; });
  // S6: cutaway, first room hollowed under its rock roof
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(7, -5, k), lerp(2.6, 4.6, k), lerp(10.5, 9.5, k)], look: [lerp(0.8, -0.8, k), lerp(1.8, 3.4, k), -0.8] }; });
  // S7-S8: rooms stack upward; camera rises then pulls back for the whole stack
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(clamp((t - T0(7)) / span(7, 9))), m = ease.inOut(clamp((t - T0(8)) / D(8))); return { pos: [lerp(-6, 6, k), lerp(4, 8.5, k) + m * 1.5, lerp(10, 12, k) + m * 8], look: [lerp(-0.6, 0.6, k), lerp(3.6, 7, k), -0.5] }; });
  // S9: close on the carved stairs, climbing with the climber
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(6, 3.0, k), lerp(4.0, 8.5, k), lerp(8.5, 7.0, k)], look: [lerp(2.0, 1.2, k), lerp(4.2, 8.2, k), -0.6] }; });
  // S10: tilt from the animals up to the store
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-4.5, -2.5, k), lerp(2.2, 11.6, k), lerp(9, 8, k)], look: [lerp(-0.5, 0, k), lerp(1.4, 10.6, k), -0.8] }; });
  // S11: outside, orbiting the face as windows and doors appear
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(-0.6, 0.45, k), r = lerp(17, 13.5, k); return { pos: [Math.sin(a) * r, lerp(4.5, 8, k), Math.cos(a) * r], look: [0, lerp(4.5, 6.5, k), 0] }; });
  // S12: cutaway in a snowstorm, the thick wall glowing warm inside
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(8.5, 3.5, k), lerp(5.8, 5.0, k), lerp(10.5, 8.5, k)], look: [lerp(3.2, 3.8, k), 5.0, -0.3] }; });
  // S13: summer to winter, wide orbit with the village
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(0.75, -0.25, k), r = lerp(24, 18, k); return { pos: [Math.sin(a) * r, lerp(4, 7.5, k), Math.cos(a) * r], look: [0, 6.5, 0] }; });
  // S14: Gus at the honey stall
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [STALL.x + lerp(1.3, -0.3, k), lerp(2.3, 2.0, k), STALL.z + lerp(3.4, 2.7, k)], look: [STALL.x + 0.1, 1.45, STALL.z + 0.3] }; });
  // S15: winding steps break the wind
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [WS.x + lerp(-20, -6, k), lerp(5, 8, k), WS.z + lerp(16, 20, k)], look: [WS.x + lerp(-8, 0, k), 3, WS.z + 2] }; });
  // S16: low along the people lane
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), x = lerp(-34, -12, k); return { pos: [x, lerp(1.7, 2.6, k), LANEZ - 2.2], look: [x + 6, lerp(2.4, 5, k), LANEZ + 4.5] }; });
  // S17: golden hero orbit
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(1.0, -0.2, k), r = lerp(36, 27, k); return { pos: [Math.sin(a) * r, lerp(5, 13, k), Math.cos(a) * r], look: [0, lerp(11, 9, k), 0] }; });
  // S18: Gus on the wall, camera moves in alongside
  dir.follow(T0(18), (t, u) => { const G = V3(WALL.x - 1.2, 1.0, WALL.z), k = ease.linear(u), d = lerp(6.6, 5.7, k), a = lerp(0.6, -0.1, k);
    return { pos: [G.x + Math.sin(a) * d, G.y + 2.15, G.z + Math.cos(a) * d], look: [G.x + 0.15, G.y + 2.0, G.z] }; });
  dir.punch([coneT, termT, sahT, ashWT, tuffT_, hutT, winT, colT, pickT, roofT, c1, twoT, c3, stairT, aniT, famT, stoT, winDT, glassT, thickT, blankT, coolT, warmT, honeyT, gluedT, windT, yrsT, T0(17) + 0.5].map(t => ({ t, amount: 6 })));

  // HUD + bubbles after the camera is placed
  const _v = new THREE.Vector3();
  dir.post.push((t, cam) => {
    particles(t, cam);
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    if (t >= gluedT + 0.1 && t < T0(15)) { gus.updateMatrixWorld(); _v.copy(gus.localToWorld(V3(0.6, 1.4, 0))).project(cam); placeHud(bMm, cam, clamp(_v.x + 0.08, -0.8, 0.3), clamp(_v.y * 16 / 9 + 0.35, SY(0.36), SY(0.2)), 0.1, prog(t, gluedT + 0.1, 0.4, ease.back)); }
    else bMm.visible = false;
    if (t >= T0(18) + 0.6) { _v.copy(gus.position).add(V3(0, 1.0, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.3, -0.6, 0.6), Math.min(_v.y * 16 / 9 + 0.05, SY(0.62)), 0.09, prog(t, T0(18) + 0.6, 0.4, ease.back)); }
    else bNext.visible = false;
  });

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: colT + 0.3, type: 'thud' }, { t: carveT, type: 'thud' }, { t: c0 + 0.5, type: 'thud' }, { t: c1 + 0.5, type: 'thud' }, { t: gluedT, type: 'ding' }, { t: T0(18) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o !== ash && o.geometry && o.visible) occ.push(o); });
  if (!kit.isClear(occ, [STALL.x + 1, 1.7, STALL.z + 3.4], [STALL.x, 1.2, STALL.z + 0.3], 0.5)) console.error('kandovan: honey shot blocked');
  if (!kit.isClear(occ, [WALL.x - 1.2 + 2.5, 3.1, WALL.z + 6.8], [WALL.x - 1.2, 1.5, WALL.z], 0.6)) console.error('kandovan: finale shot blocked');
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`kandovan: ${cones.length} cones, ${winL.length} windows`);
  return { director: dir, update, sfx };
}

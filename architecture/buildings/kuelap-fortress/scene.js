// Kuelap, Chachapoya walled city on a ridge, northern Peru — scene + shot list. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, grassTexture, limestoneTexture, friezeTexture, thatchTexture, rockTexture, cabin } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = T1(S.length - 1) + 0.7;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;

  // ---------------- terrain: analytic mounds so props can sit on them ----------------
  const MOUNDS = [
    { c: [0, 0], A: 150, B: 46, H: 46, ridge: true },   // the Kuelap ridge (long axis = x)
    { c: [0, 285], A: 330, B: 72, H: 72 },              // slope across the river (watchers)
    { c: [0, -175], A: 360, B: 95, H: 115 },            // big mountain behind the ridge
    { c: [-270, 40], A: 125, B: 170, H: 85 },
    { c: [300, 70], A: 115, B: 160, H: 95 },
    { c: [-200, 330], A: 160, B: 90, H: 120 }, { c: [230, 330], A: 170, B: 90, H: 110 },
  ];
  const hAt = (x, z) => { let h = 0; for (const m of MOUNDS) { const s = ((x - m.c[0]) / m.A) ** 2 + ((z - m.c[1]) / m.B) ** 2; if (s < 1) h = Math.max(h, m.H * Math.sqrt(1 - s)); } return h; };
  const gT = grassTexture(4, '#6f9a4e'); gT.repeat.set(300, 300);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const mT = grassTexture(8, '#5f8a45'); mT.repeat.set(30, 14);
  const rT = rockTexture(17); rT.repeat.set(16, 8);
  for (const m of MOUNDS) {
    const g = new THREE.SphereGeometry(1, 64, 32, 0, TAU, 0, Math.PI / 2);
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: m.ridge ? rT : mT, roughness: 1, color: m.ridge ? 0xb8b0a0 : 0xffffff }));
    mesh.scale.set(m.A, m.H, m.B); mesh.position.set(m.c[0], -0.3, m.c[1]); mesh.receiveShadow = true; mesh.castShadow = !!m.ridge; scene.add(mesh); m.mesh = mesh;
  }
  // river along x in the valley
  const river = kit.water(scene, [2400, 18], [0, 0.08, 201]);
  // ridge spine rocks (S4 lumpy top), later buried by the fill
  { const r = rng(5), N = 320, rm = inst(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ map: rT, color: 0xa49c8c, roughness: 1 }), N);
    for (let i = 0; i < N; i++) { let x, z; do { x = (r() * 2 - 1) * 108; z = (r() * 2 - 1) * 24; } while ((x / 108) ** 2 + (z / 24) ** 2 > 1 || (Math.abs(x - 30) < 8 && z > -3));
      const h = hAt(x, z), s = Math.min(1.5 + r() * 3.5, 48.6 - h + 0.6); dm.position.set(x, h - 0.6, z); dm.rotation.set(0, r() * 3, 0); dm.scale.set(s * (1 + r()), s, s * (0.8 + r() * 0.6)); dm.updateMatrix(); rm.setMatrixAt(i, dm.matrix); }
    rm.instanceMatrix.needsUpdate = true; }

  // ---------------- cloud forest ----------------
  const WA = 110, WB = 28;                    // wall centre-line ellipse
  const insideWall = (x, z, pad = 0) => (x / (WA + pad)) ** 2 + (z / (WB + pad)) ** 2 < 1;
  const TRAIL_X = -70;
  const VS = V3(150, 0, 168), US = V3(104, 0, 22); US.y = hAt(US.x, US.z);   // cable car stations
  const TOWER = V3(128, 0, 95); TOWER.y = hAt(TOWER.x, TOWER.z);
  const treeOK = (x, z) => {
    if (insideWall(x, z, 14)) return false;
    if (z > 189 && z < 214) return false;                              // river
    if (Math.hypot(x, z - 180) < 52) return false;                     // valley town
    if (Math.abs(x - TRAIL_X) < 4 && z > 30 && z < 175) return false;  // hook trail
    if (Math.abs(x - 30) < 12 && z > 20 && z < 60) return false;       // entrance approach
    if (x > 112 && x < 210 && z > -75 && z < 75) return false;         // east-end wall shot
    { const ax = 104, az = 22, bx = 150, bz = 168, vx = bx - ax, vz = bz - az, f = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); if (Math.hypot(x - ax - f * vx, z - az - f * vz) < 17) return false; }  // cable line
    return true;
  };
  const TREES = [];
  { const r = rng(9);
    for (let k = 0; k < 4200 && TREES.length < 2600; k++) { const x = (r() * 2 - 1) * 420, z = -320 + r() * 650; if (!treeOK(x, z)) continue; TREES.push([x, z, 0.8 + r() * 0.9, r()]); }
    for (let z = 32; z < 178; z += 2.4) for (const s of [-1, 1]) { const x = TRAIL_X + s * (3.6 + r() * 5); TREES.push([x, z + r() * 2, 0.7 + r() * 0.5, r()]); }
  }
  { const NT = TREES.length;
    const trunks = inst(scene, new THREE.CylinderGeometry(0.25, 0.4, 1, 6), kit.mat(0x6a5038), NT);
    const crowns = inst(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95 }), NT);
    const crowns2 = inst(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95 }), NT);
    const col = new THREE.Color(), greens = [0x4f8a3e, 0x5e9a48, 0x3f7a3a, 0x6aa452, 0x4a8050];
    TREES.forEach(([x, z, s, v], i) => { const y = hAt(x, z) - 0.4, th = 6 * s;
      dm.position.set(x, y + th / 2, z); dm.rotation.set(0, 0, 0); dm.scale.set(s, th, s); dm.updateMatrix(); trunks.setMatrixAt(i, dm.matrix);
      dm.position.set(x, y + th + 1.2 * s, z); dm.rotation.set(v * 3, v * 5, 0); dm.scale.set(3.2 * s, 2.4 * s, 3.2 * s); dm.updateMatrix(); crowns.setMatrixAt(i, dm.matrix);
      dm.position.set(x + 1.2 * s, y + th + 2.6 * s, z - 0.8 * s); dm.rotation.set(v * 2, v * 4, 1); dm.scale.set(2.2 * s, 1.8 * s, 2.2 * s); dm.updateMatrix(); crowns2.setMatrixAt(i, dm.matrix);
      crowns.setColorAt(i, col.setHex(greens[Math.floor(v * 5)])); crowns2.setColorAt(i, col.setHex(greens[Math.floor(v * 37) % 5]));
    });
    [trunks, crowns, crowns2].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    // bromeliad / fern tufts along the trail (close detail for the hook)
    const r = rng(12), NF = 1600, ferns = inst(scene, new THREE.ConeGeometry(0.35, 1.2, 4), kit.mat(0x5d9443), NF, false);
    for (let i = 0; i < NF; i++) { const s = r() < 0.5 ? -1 : 1; dm.position.set(TRAIL_X + s * (1.9 + r() * 4), 0.5, 30 + r() * 150); dm.rotation.set((r() - 0.5) * 0.8, r() * 3, (r() - 0.5) * 0.8); dm.scale.setScalar(0.6 + r() * 1.2); dm.updateMatrix(); ferns.setMatrixAt(i, dm.matrix); }
    ferns.instanceMatrix.needsUpdate = true;
  }
  const trailTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8f6f4c'; g.fillRect(0, 0, 128, 512); const r = rng(77);
    for (let k = 0; k < 700; k++) { const v = 90 + r() * 90; g.fillStyle = `rgb(${v + 20},${v},${v - 25})`; g.beginPath(); g.ellipse(r() * 128, r() * 512, 1.5 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 40; k++) { g.strokeStyle = 'rgba(70,45,25,0.8)'; g.lineWidth = 3 + r() * 4; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(40, y + 10, 80, y - 10, 128, y + r() * 20); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 20); return t; })();
  const trailM = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 150), new THREE.MeshStandardMaterial({ map: trailTex, roughness: 1 })); trailM.rotation.x = -Math.PI / 2; trailM.position.set(TRAIL_X, 0.05, 102); trailM.receiveShadow = true; scene.add(trailM);

  // clouds (big soft puffs around the ridge flanks) + low mist in the forest
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.82, depthWrite: false });
  const NC = 70, clouds = inst(scene, new THREE.IcosahedronGeometry(1, 1), cloudMat, NC, false);
  const CL = []; { const r = rng(21); while (CL.length < NC) { const a = r() * TAU, rad = 1.0 + r() * 0.5; const x = Math.cos(a) * 165 * rad, z = Math.sin(a) * 75 * rad; if (x > -70 && x < 175 && z > 25 && z < 215) continue; CL.push([a, rad, 16 + r() * 16, 10 + r() * 14, r()]); } }
  const NM = 40, mist = inst(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xf4f6f4, roughness: 1, transparent: true, opacity: 0.3, depthWrite: false }), NM, false);
  const MI = []; { const r = rng(23); for (let i = 0; i < NM; i++) { const s = r() < 0.5 ? -1 : 1; MI.push([TRAIL_X + s * (7 + r() * 10), 1.5 + r() * 4, 40 + r() * 130, 2 + r() * 2.5]); } }

  // ---------------- materials for the city ----------------
  const wallTex = limestoneTexture(5); wallTex.repeat.set(1, 1);
  const wallClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, clippingPlanes: [wallClip], clipShadows: true });
  const sideTex = limestoneTexture(6); sideTex.repeat.set(1 / 3.4, 1 / 24);
  const fillSide = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.95 });
  const topTex = grassTexture(14, '#8a9a5a'); topTex.repeat.set(1 / 9, 1 / 9);
  const fillTop = new THREE.MeshStandardMaterial({ map: topTex, roughness: 1 });
  const hTex = limestoneTexture(7, 256, 64, 4); hTex.repeat.set(3, 1);
  const houseWallPlain = new THREE.MeshStandardMaterial({ map: hTex, roughness: 0.95 });
  const fTex = friezeTexture(9); fTex.repeat.set(2, 1);
  const houseWallFrieze = new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.95 });
  const thT = thatchTexture(13); thT.repeat.set(3, 1);
  const thatchMat = new THREE.MeshStandardMaterial({ map: thT, roughness: 1 });
  const baseTex = limestoneTexture(11, 256, 64, 3, [150, 142, 126]); baseTex.repeat.set(4, 1);
  const baseMat = new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.95 });
  const darkMat = kit.mat(0x1c1612);

  // ---------------- the wall: segments around the ellipse ----------------
  const WALL_BOT = 24, WALL_TOP = 50.5, PT = 49;   // platform top
  const E1 = { x: 30 };                            // detailed entrance on the +z side
  const segs = [];
  { let th = 0; const P = a => [WA * Math.cos(a), WB * Math.sin(a)];
    while (th < TAU - 1e-6) { const [x0, z0] = P(th); let th2 = th + 0.005; while (th2 < TAU && Math.hypot(P(th2)[0] - x0, P(th2)[1] - z0) < 3.3) th2 += 0.003; th2 = Math.min(th2, TAU); const [x1, z1] = P(th2);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (!(mz > 0 && Math.abs(mx - E1.x) < 3.6)) segs.push({ p: [mx, (WALL_BOT + WALL_TOP) / 2, mz], s: [Math.hypot(x1 - x0, z1 - z0) + 0.2, WALL_TOP - WALL_BOT, 2.6], ry: -Math.atan2(z1 - z0, x1 - x0) }); th = th2; } }
  const wall = instBoxes(scene, wallMat, segs);
  // two more entrances as tall narrow dark slots (one more on +z, one on -z)
  const slots = [[-55, 1], [-5, -1]].map(([x, s]) => { const z = s * WB * Math.sqrt(1 - (x / WA) ** 2); const m = kit.box(scene, [1.3, 10, 0.6], 0, [x, hAt(x, z * 1.07) + 1, z + s * 1.15], { material: darkMat }); return m; });
  // entrance corridor (E1): flanking walls outside the line + ramp with steps
  const zE = WB * Math.sqrt(1 - (E1.x / WA) ** 2);   // ~26.9
  const RAMP0 = V3(E1.x, hAt(E1.x, zE + 5) + 0.2, zE + 5), RAMP1 = V3(E1.x, PT, 8);
  const flank = [-1, 1].map(s => { const m = kit.box(scene, [1.4, WALL_TOP - 26, 5.5], 0, [E1.x + s * 3.0, 26, zE + 2.3], { material: wallMat }); return m; });
  const steps = []; { const N = 34; for (let k = 0; k < N; k++) { const f = k / (N - 1), p = RAMP0.clone().lerp(RAMP1, f), w = lerp(4.6, 1.0, clamp((zE + 1 - p.z) / (zE + 1 - 8))); steps.push({ p: [p.x, p.y - 0.25, p.z], s: [w + 0.3, 0.5, 0.9] }); } }
  const stepM = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xb2a890, roughness: 1 }), steps);
  // the fill/platform: extruded ellipse with a funnel notch at E1
  const FA = WA - 1.2, FB = WB - 1.2, FILL_BOT = 26;
  const fill = (() => {
    const pts = []; const notch = [[E1.x + 3.4, null], [E1.x + 0.45, 8], [E1.x - 0.45, 8], [E1.x - 3.4, null]];
    let inserted = false;
    for (let k = 0; k <= 240; k++) { const a = k / 240 * TAU; const x = FA * Math.cos(a), z = FB * Math.sin(a);
      if (z > 0 && Math.abs(x - E1.x) < 3.4) { if (!inserted) { inserted = true; for (const [nx, nz] of notch) pts.push(new THREE.Vector2(nx, -(nz ?? FB * Math.sqrt(1 - (nx / FA) ** 2)))); } continue; }
      if (k < 240) pts.push(new THREE.Vector2(x, -z)); }
    const sh = new THREE.Shape(pts);
    const g = new THREE.ExtrudeGeometry(sh, { depth: PT - FILL_BOT, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, [fillTop, fillSide]); m.position.y = FILL_BOT; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  })();
  // parapet on the notch edges
  const notchPar = [-1, 1].map(s => { const a = V3(E1.x + s * 3.4, PT, zE - 0.6), b = V3(E1.x + s * 0.45, PT, 8); const len = a.distanceTo(b); const m = kit.box(scene, [0.8, 1.2, len], 0, [(a.x + b.x) / 2, PT, (a.z + b.z) / 2], { material: wallMat }); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return m; });

  // rubble that rains into the enclosure (S6)
  const NR = 260, rub = inst(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9c9280, roughness: 1 }), NR);
  const RB = []; { const r = rng(31); for (let i = 0; i < NR; i++) { let x, z; do { x = (r() * 2 - 1) * 100; z = (r() * 2 - 1) * 22; } while (!insideWall(x, z, -8)); RB.push([x, z, r(), 0.8 + r() * 1.4]); } }
  // height rod + pressure arrows at the east (+x) end
  const dimMat = kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.6 });
  const RODX = WA + 4, ROD0 = hAt(RODX, 0);
  const rod19 = kit.rod(scene, [RODX, ROD0, 3], [RODX, WALL_TOP, 3], 0.35, 0, { material: dimMat });
  const rodEnds = [ROD0, WALL_TOP].map(y => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), dimMat); m.position.set(RODX, y, 3); scene.add(m); return m; });
  const lenRod = kit.rod(scene, [-WA, WALL_TOP + 3, WB + 6], [WA, WALL_TOP + 3, WB + 6], 0.9, 0, { material: dimMat });
  const arrows = []; for (let k = 0; k < 9; k++) { const g = new THREE.Group(); const mm = kit.mat(0xff5a3c, { emissive: 0x551100, emissiveIntensity: 0.5 }); const c = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 10), mm); c.rotation.z = -Math.PI / 2; c.position.x = 2.0; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.6, 8), mm); st.rotation.z = Math.PI / 2; g.add(c, st); scene.add(g); arrows.push(g); }

  // ---------------- houses ----------------
  const HH = V3(-24, PT, 4);   // hero house (friezes close-up + Gus gag)
  const HOUSES = [];
  { const r = rng(41);
    for (let k = 0; k < 6000 && HOUSES.length < 210; k++) { const x = (r() * 2 - 1) * 104, z = (r() * 2 - 1) * 24;
      if (!insideWall(x, z, -6.5)) continue; if (Math.abs(x - E1.x) < 6 && z > 3) continue; if (Math.hypot(x - HH.x, z - HH.z) < 13) continue;
      if (HOUSES.some(h => Math.hypot(h[0] - x, h[1] - z) < 6.6)) continue; HOUSES.push([x, z, 0.85 + r() * 0.3, r() * TAU]); } }
  const NH = HOUSES.length;
  const hBase = inst(scene, new THREE.CylinderGeometry(3.0, 3.1, 1.0, 18), baseMat, NH);
  const hWall = inst(scene, new THREE.CylinderGeometry(2.5, 2.5, 2.8, 20), houseWallPlain, NH);
  const hRoof = inst(scene, new THREE.ConeGeometry(3.3, 5.2, 16), thatchMat, NH);
  const hDoor = inst(scene, new THREE.BoxGeometry(0.5, 1.6, 0.9), darkMat, NH, false);
  const swX = E1.x, swZ = 8;                      // house wave starts at the entrance
  const hDist = HOUSES.map(([x, z]) => Math.hypot(x - swX, z - swZ));
  const maxD = Math.max(...hDist);
  // generic house builder (valley + hero + test house)
  const mkHouse = (parent, s = 1, wallMatX = houseWallPlain) => {
    const g = new THREE.Group(); parent.add(g);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.1, 1.0, 18), baseMat); b.position.y = 0.5; const w = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 2.8, 20), wallMatX); w.position.y = 2.4;
    const rf = new THREE.Mesh(new THREE.ConeGeometry(3.3, 5.2, 16), thatchMat); rf.position.y = 6.4; const d = kit.box(g, [0.9, 1.6, 0.5], 0, [0, 1.0, 2.45], { material: darkMat });
    [b, w, rf].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); }); g.scale.setScalar(s); g.userData = { b, w, rf, d }; return g;
  };
  // valley-floor town (S1-S2)
  const valley = []; { const r = rng(51); const P = [];
    for (let k = 0; k < 400 && P.length < 16; k++) { const x = (r() * 2 - 1) * 42, z = 160 + r() * 30; if (Math.abs(x) < 7 || P.some(p => Math.hypot(p[0] - x, p[1] - z) < 8.5)) continue; P.push([x, z]); }
    P.forEach(([x, z], k) => { const h = mkHouse(scene, 0.95); h.position.set(x, 0, z); h.rotation.y = r() * TAU; h.userData.k = k; valley.push(h); }); }
  const puddles = []; { const r = rng(53); for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 16), kit.mat(0x5a4330, { roughness: 0.4 })); m.rotation.x = -Math.PI / 2; m.position.set(-9 + r() * 18, 0.08 + k * 0.002, 166 + r() * 16); m.userData.s = 2 + r() * 2.5; scene.add(m); puddles.push(m); } }
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(48, 40), kit.mat(0xa08462, { roughness: 1 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.04, 178); plaza.receiveShadow = true; scene.add(plaza);
  // test house on the lumpy ridge (S4)
  const testH = mkHouse(scene, 1); testH.position.set(-8, hAt(-8, 1) + 0.6, 1);
  // hero house with individual frieze diamonds that light up
  const hero = mkHouse(scene, 1, houseWallPlain); hero.position.copy(HH);
  hero.userData.b.geometry = new THREE.CylinderGeometry(3.35, 3.45, 1.2, 24); hero.userData.b.position.y = 0.6;
  const ND = 12, diamonds = [];
  for (let k = 0; k < ND; k++) { const a = k / ND * TAU; const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.12), new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 0.9, emissive: 0xffc04a, emissiveIntensity: 0 }));
    m.position.set(Math.sin(a) * 2.53, 2.05, Math.cos(a) * 2.53); m.rotation.set(0, a, Math.PI / 4); hero.add(m); diamonds.push(m); }
  const zig = new THREE.Mesh(new THREE.CylinderGeometry(2.52, 2.52, 0.35, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 0.9 })); zig.position.y = 3.15; hero.add(zig);
  const drops = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0xbfe4ff, { emissive: 0x335577, emissiveIntensity: 0.5 })); scene.add(m); drops.push(m); }

  // ---------------- people ----------------
  const tunics = [0xb0402e, 0xe8dcc0, 0x8a6a48, 0x3f6f9a, 0xc8903a, 0x6f7f5a];
  const porters = []; for (let k = 0; k < 7; k++) { const f = folk(kit, scene, tunics[k % 6], k * 1.3); const load = kit.box(f.userData.body, [0.7, 0.8, 0.6], 0x8a6a3a, [-0.42, 0.9, 0]); f.userData.load = load; porters.push(f); }
  const villagers = []; for (let k = 0; k < 10; k++) villagers.push(folk(kit, scene, tunics[k % 6], k * 0.9));
  const watchers = []; for (let k = 0; k < 7; k++) watchers.push(folk(kit, scene, [0x5a4a6a, 0x6a3a2a, 0x3a4a3a][k % 3], k));
  const file1 = []; for (let k = 0; k < 6; k++) file1.push(folk(kit, scene, tunics[(k + 2) % 6], k * 1.1));
  const town = []; for (let k = 0; k < 22; k++) town.push(folk(kit, scene, tunics[k % 6], k * 0.7));
  const TOWN = []; { const r = rng(61); for (let k = 0; k < 22; k++) { let x, z; do { x = (r() * 2 - 1) * 90; z = (r() * 2 - 1) * 18; } while (!insideWall(x, z, -8) || Math.hypot(x - HH.x, z - HH.z) < 12 || HOUSES.some(h => Math.hypot(h[0] - x, h[1] - z) < 4.5)); TOWN.push([x, z, r() * TAU, 2 + r() * 3]); } }
  const tourists = []; for (let k = 0; k < 6; k++) tourists.push(folk(kit, scene, [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xffffff][k], k * 0.5, { legsC: 0x2d3a46 }));

  // rain streaks
  const NRn = 500, rain = inst(scene, new THREE.BoxGeometry(0.05, 1.1, 0.05), kit.mat(0xeef6ff, { transparent: true, opacity: 0.75 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }

  // ---------------- cable car ----------------
  const cableMat = kit.mat(0x2a2e33);
  const cc = new THREE.Group(); scene.add(cc);
  const stLo = kit.box(cc, [10, 7, 8], 0xd8d4cc, [VS.x, 0, VS.z]); kit.box(cc, [11, 0.8, 9], 0x7a4a2a, [VS.x, 7, VS.z]);
  const stHi = kit.box(cc, [9, 6, 8], 0xd8d4cc, [US.x, US.y - 1, US.z]); kit.box(cc, [10, 0.8, 9], 0x7a4a2a, [US.x, US.y + 5, US.z]);
  const towerM = kit.box(cc, [1.4, 30, 1.4], 0x8e959c, [TOWER.x, TOWER.y - 1, TOWER.z]); kit.box(cc, [1, 1, 8], 0x8e959c, [TOWER.x, TOWER.y + 28.5, TOWER.z]);
  const CA = V3(VS.x, 9, VS.z), CB = V3(TOWER.x, TOWER.y + 29, TOWER.z), CC = V3(US.x, US.y + 6.5, US.z);
  const cablePath = new THREE.CatmullRomCurve3([CA, CA.clone().lerp(CB, 0.5).add(V3(0, -2.5, 0)), CB, CB.clone().lerp(CC, 0.5).add(V3(0, -2.5, 0)), CC]);
  for (const dx of [-1.6, 1.6]) { const pts = cablePath.getPoints(60).map(p => p.clone().add(V3(dx * 0.6, 0, dx))); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.12, 5, false); cc.add(new THREE.Mesh(g, cableMat)); }
  const NCAB = 7, cabins = []; for (let k = 0; k < NCAB; k++) cabins.push(cabin(kit, scene, [0xe8eef2, 0xf2c14e, 0xe8eef2, 0x6cc3a0, 0xe8eef2, 0x4f8fd6, 0xe8eef2][k]));
  const cabU = (t, k) => ((t * 0.012 + k / NCAB) % 1 + 1) % 1;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    peru: lab('NORTHERN PERU', { color: '#bfe3ff' }), cloud: lab('THE CLOUD PEOPLE', { color: '#fff2c8' }),
    valley: lab('VALLEY FLOOR', { color: '#c8ff8a' }), mud: lab('MUD', { color: '#ffb07a' }), exposed: lab('EXPOSED', { color: '#ff9a7a' }),
    alt: lab('≈ 3,000 M UP', { color: '#ffcf7a' }), lumpy: lab('NARROW + LUMPY', { color: '#ff9a7a' }),
    box: lab('A GIANT STONE BOX', { color: '#fff2c8' }), len: lab('≈ 600 M LONG', { color: '#ffcf7a' }),
    fill: lab('600,000 CUBIC M', { color: '#ffcf7a' }), fill2: lab('OF RUBBLE FILL', { color: '#fff2c8' }),
    ret: lab('RETAINING WALL', { color: '#fff2c8' }), h19: lab('UP TO 19 M', { color: '#ffcf7a' }),
    three: lab('JUST 3 ENTRANCES', { color: '#fff2c8' }), one: lab('ONE AT A TIME', { color: '#9effa8' }),
    h400: lab('400+ ROUND HOUSES', { color: '#ffcf7a' }), frieze: lab('ZIGZAG + DIAMONDS', { color: '#fff2c8' }), thatch: lab('THATCH CONES', { color: '#ffe08a' }),
    lap1: lab('LAP 1', { color: '#ffffff' }), lap2: lab('LAP 2', { color: '#ffe08a' }), lap3: lab('LAP 3', { color: '#ff9a7a' }),
    yrs: lab('≈ 1,500 YEARS AGO', { color: '#ffcf7a' }), mp: lab('CENTURIES BEFORE MACHU PICCHU', { color: '#fff2c8' }),
    cab: lab('CABLE CAR · 2017', { color: '#bfe3ff' }), min: lab('≈ 20 MINUTES', { color: '#ffcf7a' }),
    title: lab('KUÉLAP'), sub: lab('Amazonas, northern Peru'), sub2: lab('walled city of the Chachapoya', { color: '#fff2c8' }),
  };
  const B = { again: kit.bubble(scene, 'Again?!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.again, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const peruT = wt(/peru/i, 0, 3.5), cloudT = wt(/cloud/i, 0, 2.4);
  const valT = wt(/valley/i, 1, 1.0);
  const mudT = wt(/mud/i, 2, 2.0), slopeT = wt(/slopes/i, 2, 3.2);
  const altT = wt(/3|thousand/i, 3, 3.6);
  const lumpT = wt(/lumpy/i, 4, 1.8);
  const boxT = wt(/box/i, 5, 1.6), lenT = wt(/600|six/i, 5, 2.8);
  const fillT = wt(/600|six/i, 6, 0.6), rubT = wt(/rubble/i, 6, 2.0);
  const retT = wt(/retaining/i, 7, 1.6), h19T = wt(/19|nineteen/i, 7, 2.8);
  const threeT = wt(/three/i, 8, 2.4), funT = wt(/funnel/i, 8, 3.6), oneT = wt(/^one$/i, 8, 4.2);
  const h400T = wt(/400|four/i, 9, 1.6), baseT = wt(/base/i, 9, 4.6);
  const frzT = wt(/zigzag/i, 10, 0.2), roofT = wt(/thatched/i, 10, 2.4);
  const gusT = T0(11), endGT = wt(/never/i, 11, 3.6);
  const yrsT = wt(/1|fifteen/i, 12, 3.0), mpT = wt(/centuries/i, 12, 4.0);
  const cabT = wt(/2017|seventeen/i, 13, 1.8), minT = wt(/20|twenty/i, 13, 4.6);
  const HOP0 = gusT + 0.35, HOPDT = 0.19;
  const nHops = t => Math.max(0, Math.floor((t - HOP0) / HOPDT));

  let skyTex = null;
  const GP = V3(-10, WALL_TOP, WB * Math.sqrt(1 - (10 / WA) ** 2));  // finale perch on the wall top
  on(t => {
    // light: day → fast "time sweep" in S12 → golden for the reveal
    const gold = prog(t, T0(14) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    const rainy = t >= T0(2) && t < T0(3);
    sun.intensity = rainy ? 1.2 : 2.6; hemi.intensity = (rainy ? 1.2 : 1.5) - 0.5 * gold;
    if (rainy) { scene.fog.color.set('#c9d2da'); scene.fog.near = 60; scene.fog.far = 420; } else { scene.fog.near = 260; scene.fog.far = 900; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, 0, 0];
    if (t < T0(1)) focus = [TRAIL_X, 0, lerp(150, 70, t / T0(1))]; else if (t < T0(3)) focus = [0, 0, 180]; else if (t >= T0(13) && t < T0(14)) focus = [120, 10, 90];
    sun.target.position.set(...focus);
    if (t >= T0(12) && t < T0(13)) { const a = lerp(-1.2, 1.2, prog(t, T0(12), D(12), ease.inOut)); sun.position.set(focus[0] + Math.sin(a) * 240, 60 + Math.cos(a) * 160, focus[2] + 120); }
    else sun.position.set(focus[0] + 120 + 120 * gold, 200 - 140 * gold, focus[2] + 140);

    // clouds drift around the ridge flanks; mist drifts along the trail
    for (let i = 0; i < NC; i++) { const [a0, rk, y, s, v] = CL[i], a = a0 + Math.sin(t * 0.05 + i) * 0.03; const x = Math.cos(a) * 165 * rk, z = Math.sin(a) * 75 * rk; dm.position.set(x, y + Math.sin(t * 0.3 + i) * 1.5, z); dm.rotation.set(0, a, 0); dm.scale.set(s * 1.8, s * 0.45, s); dm.updateMatrix(); clouds.setMatrixAt(i, dm.matrix); }
    clouds.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NM; i++) { const [x, y, z, s] = MI[i]; dm.position.set(x + Math.sin(t * 0.5 + i) * 2, y, z - t * 0.6); dm.rotation.set(0, i, 0); dm.scale.set(s * 2, s * 0.6, s * 1.4); dm.updateMatrix(); mist.setMatrixAt(i, dm.matrix); }
    mist.instanceMatrix.needsUpdate = true; mist.visible = t < T0(1);

    // S0 porters walk the trail (camera overtakes them)
    porters.forEach((p, k) => { p.visible = t < T0(1); if (!p.visible) return; p.position.set(TRAIL_X + (k % 2 ? 0.6 : -0.6), 0, 150 - k * 13 - t * 1.4); p.rotation.y = Math.PI / 2; p.userData.walk(t, true); p.userData.arms.forEach(a => (a.rotation.z = Math.PI * 0.8)); });
    // S1-S2 valley town
    const vOn = t >= T0(1) - 0.05 && t < T0(3);
    valley.forEach((h, k) => { h.visible = vOn; if (!vOn) return; const s = pk(t, T0(1) + 0.15 + k * 0.12, 0.5); h.scale.set(0.95, 0.95 * Math.max(0.01, s), 0.95); });
    villagers.forEach((p, k) => { p.visible = vOn; if (!vOn) return; const c = ((t * 0.08 + k * 0.1) % 1); const run = t >= T0(2) ? 1.8 : 1; p.position.set(lerp(-30, 30, c) * (k % 2 ? 1 : -1), 0, 168 + (k % 5) * 5); p.rotation.y = k % 2 ? 0 : Math.PI; p.userData.walk(t, true, 7 * run); });
    puddles.forEach((m, k) => { m.visible = t >= T0(2) && t < T0(3); const s = m.userData.s * prog(t, mudT - 1.2 + k * 0.08, 1.4, ease.out); m.scale.setScalar(Math.max(0.01, s)); });
    watchers.forEach((p, k) => { p.visible = t >= T0(2) && t < T0(3); if (!p.visible) return; const x = -15 + k * 5, z = 216.5 + (k % 2) * 1.5; p.position.set(x, hAt(x, z) - 0.2, z); p.rotation.y = Math.PI / 2; p.userData.walk(t, false); p.userData.body.rotation.z = 0.35 * prog(t, slopeT - 0.8, 0.6); p.userData.arms[0].rotation.z = Math.PI * 0.6 * (k % 2) * prog(t, slopeT - 0.5, 0.5); p.scale.setScalar(2.6); });
    // rain around the camera in S2 and around the hero house in S10
    const rainOn = rainy || (t >= roofT - 0.4 && t < T0(11));
    rain.visible = rainOn;
    if (rainOn) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 10, cy = c.y, cz = c.z + look.z * 10;
      for (let i = 0; i < NRn; i++) { const [rx, ry, rz] = RN[i]; const y = cy + 12 - (((ry * 24 + t * 22) % 24)); let px = cx + rx * 16, pz = cz + rz * 16; const dx = px - c.x, dz = pz - c.z, dd = Math.hypot(dx, dz); if (dd < 10) { px = c.x + dx / dd * 10; pz = c.z + dz / dd * 10; } dm.position.set(px, y, pz); dm.rotation.set(0, 0, 0.12); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true; }

    // S4 test house wobbles on the rocks; ridge rocks visible until the fill covers them
    testH.visible = t >= T0(4) && t < T0(5); if (testH.visible) { testH.rotation.set(0.22 * Math.sin(t * 5.5), 0.3, 0.18 + 0.2 * Math.sin(t * 4.1 + 1)); }

    // S5 the wall rises course by course
    const lvl = t < T0(5) ? -100 : t >= T0(5) + 3.2 ? 200 : WALL_BOT + 6 + Math.ceil(prog(t, T0(5) + 0.1, 3.0, ease.linear) * 12) / 12 * (WALL_TOP - WALL_BOT - 6);
    wallClip.constant = lvl; wall.visible = t >= T0(5); flank.forEach(m => (m.visible = t >= T0(5))); slots.forEach(m => (m.visible = t >= T0(5) + 3)); notchPar.forEach(m => (m.visible = t >= T0(7)));
    // S6 rubble pours, fill rises
    const fk = t < T0(6) ? 0 : prog(t, T0(6) + 0.2, D(6) - 0.4, ease.inOut);
    fill.visible = t >= T0(6); fill.scale.y = Math.max(0.01, lerp(14 / (PT - FILL_BOT), 1, fk));
    const fillTopY = FILL_BOT + fill.scale.y * (PT - FILL_BOT);
    rub.visible = t >= T0(6) - 0.3 && t < T0(7);
    if (rub.visible) { for (let i = 0; i < NR; i++) { const [x, z, ph, s] = RB[i]; const c = ((t - T0(6) + 0.3) * 0.9 + ph) % 1; dm.position.set(x, lerp(fillTopY + 40, fillTopY, c * c), z); dm.rotation.set(t * 3 + i, i, 0); dm.scale.setScalar(s); dm.updateMatrix(); rub.setMatrixAt(i, dm.matrix); } rub.instanceMatrix.needsUpdate = true; }
    stepM.visible = t >= T0(7);
    // dimension rods
    const gl = prog(t, lenT - 0.3, 0.9, ease.out); kit.growRod(lenRod, t >= T0(5) && t < T0(6) ? gl : 0);
    lenRod.position.x = -WA; lenRod.scale.y = Math.max(1e-3, 2 * WA * gl);
    const g19 = prog(t, h19T - 0.6, 0.8, ease.out), r19 = t >= T0(7) && t < T0(8); kit.growRod(rod19, r19 ? g19 : 0);
    rodEnds.forEach((m, k) => { m.visible = r19 && g19 > 0.05; }); rodEnds[1].position.y = lerp(ROD0, WALL_TOP, g19);
    arrows.forEach((g, k) => { const v = t >= retT - 0.5 && t < T0(8); g.visible = v; if (!v) return; const z = -12 + (k % 3) * 12, y = 34 + Math.floor(k / 3) * 5; const x = WA * Math.sqrt(Math.max(0, 1 - (z / WB) ** 2)) + 1.8 + 0.8 * Math.sin(t * 7 + k); g.position.set(x, y, z); g.rotation.set(0, -Math.atan2(z / WB ** 2, x / WA ** 2) * 0, 0); g.scale.setScalar(pk(t, retT - 0.5 + k * 0.05)); });
    // S8 single file up the funnel
    file1.forEach((p, k) => { p.visible = t >= T0(8) && t < T0(9); if (!p.visible) return; const f = clamp(((t - T0(8)) * 0.085 + k * 0.1)); const q = RAMP0.clone().lerp(RAMP1, f); p.position.set(q.x, q.y, q.z); p.rotation.y = Math.PI / 2; p.userData.walk(t, true, 8); });
    // S9 houses pop up in a wave from the entrance; S10 friezes + roofs
    const hOn = t >= T0(9);
    const show = (m, n) => { m.visible = hOn; m.count = n; };
    if (hOn) {
      const waveT = h400T - 0.9, roofK0 = roofT - 0.5;
      for (let i = 0; i < NH; i++) { const [x, z, s, ry] = HOUSES[i]; const ti = waveT + hDist[i] / maxD * 2.6, k = pk(t, ti, 0.5); const ks = Math.max(0.001, k);
        dm.rotation.set(0, ry, 0);
        dm.position.set(x, PT + 0.5 * ks * s, z); dm.scale.set(s, ks * s, s); dm.updateMatrix(); hBase.setMatrixAt(i, dm.matrix);
        dm.position.set(x, PT + (1.0 + 1.4 * ks) * s, z); dm.scale.set(s, Math.max(0.001, prog(t, ti + 0.15, 0.4, ease.back)) * s, s); dm.updateMatrix(); hWall.setMatrixAt(i, dm.matrix);
        dm.position.set(x + Math.sin(ry) * 2.45 * s, PT + 1.8 * s, z + Math.cos(ry) * 2.45 * s); dm.rotation.set(0, ry + Math.PI / 2, 0); dm.scale.set(s, prog(t, ti + 0.3, 0.3) * s + 0.001, s); dm.updateMatrix(); hDoor.setMatrixAt(i, dm.matrix);
        const rk = t < T0(10) ? 0 : prog(t, roofK0 + (x + 110) / 220 * 1.6, 0.45, ease.out); dm.rotation.set(0, ry, 0);
        dm.position.set(x, PT + (6.4 + (1 - rk) * 14) * s, z); dm.scale.setScalar(Math.max(0.001, rk > 0.001 ? s : 0.001)); dm.updateMatrix(); hRoof.setMatrixAt(i, dm.matrix); }
      [hBase, hWall, hDoor, hRoof].forEach(m => (m.instanceMatrix.needsUpdate = true));
    }
    show(hBase, NH); show(hWall, NH); show(hDoor, NH); show(hRoof, NH);
    hWall.material = t >= frzT - 0.2 ? houseWallFrieze : houseWallPlain;
    // hero house
    hero.visible = t >= T0(9);
    if (hero.visible) { const k = pk(t, h400T - 0.4, 0.5); hero.scale.set(1, Math.max(0.01, k), 1);
      hero.userData.w.material = t >= frzT - 0.2 ? houseWallFrieze : houseWallPlain;
      const rk = t < T0(10) ? 0 : prog(t, roofT - 0.4, 0.6, ease.out); hero.userData.rf.visible = rk > 0.001; hero.userData.rf.position.y = 6.4 + (1 - rk) * 12;
      const fz = t >= frzT - 0.2; diamonds.forEach(d => (d.visible = fz)); zig.visible = fz;
      // Gus lights diamonds as he lands (lit set resets each lap)
      const n = t >= HOP0 && t < T0(12) ? nHops(t) : -1;
      diamonds.forEach((d, k) => { let lit = 0; if (n >= 0) { const lapStart = Math.floor(n / ND) * ND; const idx = (k - 0 + ND) % ND; if (idx <= n - lapStart) lit = 1; } d.material.emissiveIntensity = lit * 1.4; });
    }
    // rain drops sliding down the hero roof and off the eave (S10)
    drops.forEach((m, k) => { const v = t >= roofT && t < T0(11); m.visible = v; if (!v) return; const a = k / drops.length * TAU + 0.3, c = ((t - roofT) * 0.9 + k * 0.137) % 1;
      if (c < 0.7) { const f = c / 0.7, r = lerp(0.2, 3.35, f); m.position.set(HH.x + Math.sin(a) * r, HH.y + lerp(8.9, 3.85, f), HH.z + Math.cos(a) * r); }
      else { const f = (c - 0.7) / 0.3; m.position.set(HH.x + Math.sin(a) * (3.4 + f * 0.4), HH.y + 3.8 - f * f * 4, HH.z + Math.cos(a) * (3.4 + f * 0.4)); } });
    // townsfolk walk the platform from S9 to the finale
    town.forEach((p, k) => { const [x, z, a0, rr] = TOWN[k]; p.visible = t >= T0(9) + 1 && t < T0(13); if (!p.visible) return; const a = a0 + t * 0.35 * (k % 2 ? 1 : -1); p.position.set(x + Math.cos(a) * rr * 0.4, PT, z + Math.sin(a) * rr * 0.4); p.rotation.y = -a + (k % 2 ? -Math.PI / 2 : Math.PI / 2); p.userData.walk(t, true); });
    tourists.forEach((p, k) => { p.visible = t >= T0(14); if (!p.visible) return; const c = ((t - T0(14)) * 0.05 + k * 0.17) % 1; p.position.set(t >= T0(15) ? GP.x - 14 + c * 26 : lerp(-60, 40, c), PT, t >= T0(15) ? GP.z - 5.5 - (k % 3) * 2.5 : -6 + (k % 3) * 4); p.rotation.y = 0; p.userData.walk(t, true); });
    // cable cabins
    cc.visible = t >= T0(13);
    cabins.forEach((cb, k) => { const v = t >= T0(13); cb.visible = v; if (!v) return; const u = t < T0(14) ? cabU((t - T0(13)) * 2.4 + 2, k) : cabU(t, k); const p = cablePath.getPointAt(u), tg = cablePath.getTangentAt(u); cb.position.copy(p); cb.rotation.set(0, Math.atan2(-tg.z, tg.x), 0); cb.children.forEach(c => (c.rotation.z = 0)); cb.rotation.z = 0.04 * Math.sin(t * 2 + k); });

    // Gus: hopscotch round the hero house base ledge (S11); finale on the wall top (S15)
    let gOn = false;
    if (t >= gusT - 0.6 && t < T0(12)) {
      gOn = true; gus.scale.setScalar(0.5);
      const land = prog(t, gusT - 0.6, 0.9, ease.out), R = 2.98, Y = HH.y + 1.2;
      const n = nHops(t), f = t < HOP0 ? 0 : ((t - HOP0) / HOPDT) % 1;
      const phi = t < HOP0 ? -TAU / ND * 0.5 : (n + ease.inOut(f)) * TAU / ND;
      const hop = t < HOP0 ? 0 : Math.sin(f * Math.PI) * 0.55;
      const px = HH.x + Math.sin(phi) * R, pz = HH.z + Math.cos(phi) * R;
      gus.position.set(px + (1 - land) * 4, Y + hop + (1 - land) * 4, pz + (1 - land) * 3);
      gus.rotation.set(0, phi, -0.25 * Math.cos(f * Math.PI) * (t >= HOP0 ? 1 : 0));
      gus.userData.flap(t, land < 1);
    }
    if (t >= T0(15)) {
      gOn = true; gus.scale.setScalar(0.5);
      const k = prog(t, T0(15), 0.75, ease.out);
      gus.position.set(GP.x + lerp(-2.5, 0, k), GP.y + lerp(1.8, 0, k), GP.z + lerp(1.2, 0, k));
      gus.rotation.set(0, -0.55 + Math.sin(t * 2.1) * 0.1 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(15) + 1.0 && ((t - T0(15) - 1.0) % 0.9) < 0.35;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOP = 1.05, T2 = TOP - 0.42;
    shown(Lb.peru, t, 0.2, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.cloud, t, cloudT - 0.1, T0(1), 0, T2, 0.085, cam);
    shown(Lb.valley, t, valT - 0.2, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.mud, t, mudT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.exposed, t, slopeT - 0.1, T0(3), 0, T2, 0.1, cam);
    shown(Lb.alt, t, altT - 0.2, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.lumpy, t, lumpT - 0.3, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.box, t, boxT - 0.2, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.len, t, lenT - 0.1, T0(6), 0, T2, 0.1, cam);
    shown(Lb.fill, t, fillT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.fill2, t, rubT - 0.2, T0(7), 0, T2, 0.08, cam);
    shown(Lb.ret, t, retT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.h19, t, h19T - 0.1, T0(8), 0, T2, 0.1, cam);
    shown(Lb.three, t, threeT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.one, t, oneT - 0.2, T0(9), 0, T2, 0.1, cam);
    shown(Lb.h400, t, h400T - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.frieze, t, frzT - 0.05, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.thatch, t, roofT - 0.1, T0(11), 0, T2, 0.1, cam);
    const lap = t >= HOP0 && t < T0(12) ? Math.floor(nHops(t) / ND) : -1;
    shown(Lb.lap1, t, lap === 0 ? HOP0 : 1e9, 1e9, 0, TOP, 0.1, cam); if (lap !== 0) Lb.lap1.visible = false;
    if (lap === 1) screenPlace(Lb.lap2, cam, 0, TOP, fit(Lb.lap2, 0.1), 1); else Lb.lap2.visible = false;
    if (lap >= 2) screenPlace(Lb.lap3, cam, 0, TOP, fit(Lb.lap3, 0.1), 1); else Lb.lap3.visible = false;
    if (t >= endGT - 0.2 && t < T0(12)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.again, cam, clamp(hx * ASP + 0.05, -0.75, 0.2), clamp(hy * 1.78 + 0.25, 0.3, 0.62), fit(B.again, 0.09), pk(t, endGT - 0.2)); } else B.again.visible = false;
    shown(Lb.yrs, t, yrsT - 0.2, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.mp, t, mpT - 0.1, T0(13), 0, T2, 0.07, cam);
    shown(Lb.cab, t, cabT - 0.3, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.min, t, minT - 0.2, T0(14), 0, T2, 0.1, cam);
    shown(Lb.title, t, T0(14) + 0.3, T0(15), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(14) + 0.8, T0(15), 0, 0.9, 0.06, cam);
    shown(Lb.sub2, t, T0(14) + 1.3, T0(15), 0, 0.64, 0.05, cam);
    if (t >= T0(15) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(15) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  // S0 hook: fast low flight along the forest trail, overtaking porters, through mist
  dir.follow(0, (t, u) => { const z = lerp(176, 62, u); return { pos: [TRAIL_X + Math.sin(t * 1.9) * 1.1, 1.5 + Math.sin(t * 2.6) * 0.25, z], look: [TRAIL_X + Math.sin(t * 1.9 + 0.7) * 1.6, 0.9, z - 11] }; });
  // S1 over the river toward the valley town as it pops up
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-42, -14, k), lerp(14, 8, k), lerp(226, 206, k)], look: [lerp(-2, 4, k), 2, lerp(178, 176, k)] }; });
  // S2 in the rainy street, tilting up to the watchers on the slope
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [Math.sin(t * 0.9) * 0.4, lerp(2.0, 3.6, k), lerp(160, 178, k)], look: [lerp(-2, 0, k), lerp(0.5, 24, k), lerp(172, 217, k)] }; });
  // S3 climb from the valley up through the clouds to the ridge
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(48, 34, k), lerp(6, 64, k), lerp(140, 62, k)], look: [lerp(10, 0, k), lerp(16, 46, k), lerp(70, 0, k)] }; });
  // S4 skim along the jagged spine
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-44, -20, k), lerp(52, 51, k), lerp(14, 10, k)], look: [lerp(-14, -6, k), 47, lerp(2, 1, k)] }; });
  // S5 wide diagonal: the wall rises around the ridge
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-125, -95, k), lerp(72, 64, k), lerp(98, 88, k)], look: [lerp(-30, -10, k), 42, 0] }; });
  // S6 over the enclosure: rubble rains in, the fill rises
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(70, 40, k), lerp(78, 66, k), lerp(62, 46, k)], look: [lerp(-5, -15, k), 46, 0] }; });
  // S7 climb the east end wall beside the 19 m rod, arrows pushing out
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(152, 142, k), lerp(38, 58, k), lerp(-40, -32, k)], look: [lerp(108, 106, k), lerp(38, 44, k), lerp(-2, 2, k)] }; });
  // S8 up the funnel entrance behind the single file
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [E1.x + Math.sin(t * 0.8) * 0.3, lerp(40, 50.5, k), lerp(46, 13, k)], look: [E1.x, lerp(38, 50, k), lerp(26, 0, k)] }; });
  // S9 sweep over the platform as the houses pop up in a wave
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(60, 10, k), lerp(70, 64, k), lerp(46, 50, k)], look: [lerp(10, -25, k), 49, lerp(0, -4, k)] }; });
  // S10 close orbit on the hero house: friezes, roof drops, rain runs off
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(0.9, -0.2, k), r = lerp(11, 8, k); return { pos: [HH.x + Math.sin(a) * r, HH.y + lerp(3.5, 6.5, k), HH.z + Math.cos(a) * r], look: [HH.x, HH.y + lerp(2.5, 4.5, k), HH.z] }; });
  // S11 follow Gus round the house
  dir.follow(T0(11), (t, u) => { const n = nHops(t), f = t < HOP0 ? 0 : ((t - HOP0) / HOPDT) % 1; const phi = t < HOP0 ? -TAU / ND * 0.5 : (n + f) * TAU / ND; const a = phi + 0.55, r = 7.2; return { pos: [HH.x + Math.sin(a) * r, HH.y + 2.6, HH.z + Math.cos(a) * r], look: [HH.x + Math.sin(phi) * 1.8, HH.y + 1.6, HH.z + Math.cos(phi) * 1.8] }; });
  // S12 high over the city while the sun sweeps
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, 1.3, k); return { pos: [Math.sin(a) * 120, lerp(90, 75, k), Math.cos(a) * 110], look: [lerp(10, -10, k), 44, 0] }; });
  // S13 ride beside a cabin as it climbs
  dir.follow(T0(13), (t, u) => { const k0 = 0, uu = cabU((t - T0(13)) * 2.4 + 2, k0), p = cablePath.getPointAt(uu); const pa = cablePath.getPointAt(Math.min(1, uu + 0.08)); return { pos: [p.x - 12, p.y + 1.5, p.z + 9], look: [lerp(p.x, pa.x, 0.35), p.y - 3, lerp(p.z, pa.z, 0.35)] }; });
  // S14 golden hero orbit of the walled ridge
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(1.2, 0.8, k), r = lerp(175, 150, k); return { pos: [Math.sin(a) * r, lerp(88, 74, k), Math.cos(a) * r], look: [0, 40, 0] }; });
  // S15 Gus on the wall top, camera pushes toward him
  dir.follow(T0(15), (t, u) => {
    const G = GP.clone(); G.y += 0.3;
    const k = ease.linear(u), d = lerp(5.3, 4.7, k), a = lerp(0.62, 0.02, k), e = 0.4;
    const fw = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.2, 0)).toArray() };
  });

  const punchT = [peruT, mudT, slopeT, altT, lumpT, lenT, fillT, h19T, threeT, oneT, h400T, frzT, roofT, endGT, yrsT, mpT, cabT, minT, T0(14) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [peruT, cloudT, valT, mudT, slopeT, altT, lumpT, boxT, lenT, fillT, rubT, retT, h19T, threeT, oneT, h400T, frzT, roofT, yrsT, mpT, cabT, minT, T0(14) + 0.3, T0(15) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(5) + 0.3 + i * 0.5, type: 'thud' });
  for (let i = 0; i < 5; i++) sfx.push({ t: T0(6) + 0.4 + i * 0.6, type: 'thud' });
  for (let i = 0; i < 3; i++) sfx.push({ t: HOP0 + ND * HOPDT * (i + 1), type: 'ding' });
  sfx.push({ t: endGT, type: 'pop' }, { t: roofT + 0.3, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  void END;
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Markthal Rotterdam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Arch long axis = z (ends at z = ±60, glass at +z is the "hero" end). Cube houses to the east (+x).
import { withFollow, A, outerAt, innerFinal, innerHalf, normal2, archMesh, rodGeo, setRodInst, stall, cubeHouse, cyclist, muralTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, renderer, setGolden, sun, hemi } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const dummy = new THREE.Object3D(), M4 = new THREE.Matrix4();

  // ---------------- ground: earth blocks (so the parking can be cut open in S17) ----------------
  const soil = kit.mat(0x8a6a4a), topM = kit.mat(P.ground), soilDark = kit.mat(0x6e5238);
  const earth = (x0, x1, z0, z1, y0 = -20, y1 = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), [soil, soil, topM, soil, soil, soil]);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m;
  };
  const E = 1500;
  earth(-E, -30, -E, E); earth(-30, 30, -E, -55); earth(-30, 30, 55, E); earth(-30, 30, -55, 55, -24, -19.2);
  earth(75, E, -E, E); earth(30, 75, -E, -62); earth(30, 75, 62, E);
  const trench = earth(30, 75, -62, 62);
  const pave = kit.box(scene, [60, 0.6, 110], 0xcfc6b4, [0, -0.58, 0]);           // market floor slab over the parking
  kit.plane(scene, [70, 60], 0xd8cfbd, [0, 0.03, 95]);                             // Binnenrotte square (north)
  kit.plane(scene, [70, 40], 0xd8cfbd, [0, 0.03, -80]);
  for (const [w, d, x, z] of [[14, 900, -55, 0], [900, 14, 0, 140], [900, 14, 0, -110]]) kit.plane(scene, [w, d], 0x5d6166, [x, 0.04, z]);
  for (let z = -440; z < 440; z += 12) kit.box(scene, [0.4, 0.03, 5], 0xf4f2ec, [-55, 0.05, z]);
  // filler city (no Rotterdam tower is the hero, so keep it mid-height and far)
  for (const r of [[-520, -560, 520, -200], [-520, 200, 520, 560], [-520, -200, -90, 200], [150, -200, 520, 200]]) kit.city(scene, r, { seed: 9 + r[0] + r[1], minH: 10, maxH: 70, cell: 26, fill: 0.75 });
  const rT = rng(4);
  for (let i = 0; i < 40; i++) kit.tree(scene, [-63 + (i % 2) * 16, 0, -160 + i * 8], 1 + rT() * 0.4);
  for (let i = 0; i < 18; i++) kit.tree(scene, [-30 + rT() * 60, 0, 118 + rT() * 10], 1 + rT() * 0.4);

  // context: Piet Blom cube houses (east), the Pencil, Blaak station disc, library
  const cubes = [];
  for (let n = 0; n < 9; n++) cubes.push(cubeHouse(kit, scene, [86 + n * 7.6, -32 + n * 7.6], 7.2));
  for (let n = 0; n < 6; n++) cubes.push(cubeHouse(kit, scene, [100 + n * 7.6, -46 + n * 7.6], 7.2));
  { const pen = new THREE.Group(); pen.position.set(92, 0, -58); scene.add(pen);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 62, 8), kit.mat(0xd9d4cb)); b.position.y = 31; b.castShadow = true; pen.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(7.2, 16, 8), kit.mat(0x3a3f47)); r.position.y = 70; r.castShadow = true; pen.add(r); }
  { const g = new THREE.Group(); g.position.set(10, 0, -170); scene.add(g);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 2.5, 32), kit.mat(0xe9e2d4)); disc.position.y = 24; disc.rotation.x = 0.14; disc.castShadow = true; g.add(disc);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; kit.box(g, [1.2, 22, 1.2], 0x8e959c, [Math.cos(a) * 16, 0, Math.sin(a) * 16]); } }
  { kit.box(scene, [46, 28, 36], 0xb4bcc6, [-75, 0, -150]); for (let k = 0; k < 6; k++) kit.box(scene, [1.2, 1.2, 37], 0xf2c14e, [-98.5, 6 + k * 4, -150]); }

  // ---------------- the market: stalls + shoppers (outdoors first, then under the arch) ----------------
  const stalls = [];
  const ROWS = [[-14, 0], [-5, Math.PI], [5, 0], [14, Math.PI]];
  ROWS.forEach(([x, ry], ri) => {
    for (let k = 0; k < 13; k++) {
      const z = -45 + k * 7.5;
      const fish = (ri === 2 && k === 8) || (ri === 3 && k === 8);
      const s = stall(kit, scene, [x, z], ri * 13 + k, fish); s.g.rotation.y = ry; stalls.push(s);
    }
  });
  const fishHook = stalls[2 * 13 + 8].g.position;            // x=5, z=15 (faces +x... the aisle at x=9.5)
  const shoppers = [];
  const rp = rng(31);
  for (let n = 0; n < 70; n++) {
    const p = kit.person(scene, [0, 0, 0], 0.95 + rp() * 0.1);
    shoppers.push({ p, x: [-9.5, 0, 9.5, -18.5, 18.5][n % 5] + (rp() - 0.5) * 2.4, z0: rp() * 100, v: (rp() > 0.5 ? 1 : -1) * (0.9 + rp() * 0.8) });
  }
  const shopperAt = (s, t) => { const z = -50 + (((s.z0 + s.v * t) % 100) + 100) % 100; return z; };
  const plaza = kit.crowd(scene, 40, [-30, 68, 30, 115], 0, 12);
  plaza.forEach(p => (p.userData.home = p.position.clone()));
  // cyclists on the roads
  const bikes = [];
  for (let n = 0; n < 10; n++) { const c = cyclist(kit, scene, P.cars[n % 6]); bikes.push({ g: c, n, v: 6 + (n % 3) * 1.5, s0: n * 61 }); }
  const cars = [];
  for (let n = 0; n < 8; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7]), s0: n * 97, v: 11 + (n % 3) * 2 });

  // ban sign over the fish stall (S0)
  const ban = new THREE.Group(); scene.add(ban);
  const banMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.26, 10, 32), banMat); ban.add(ring);
  const bar = kit.box(ban, [3.1, 0.5, 0.3], 0, [0, 0, 0], { material: banMat, center: true }); bar.rotation.z = -Math.PI / 4;
  const banFish = kit.box(ban, [1.8, 0.7, 0.2], 0x8fa2b0, [0, 0, -0.1], { center: true });
  ban.position.set(fishHook.x + 1.2, 5.6, fishHook.z); ban.visible = false;
  const lblBan = kit.label(scene, 'NO FISH OUTDOORS', [fishHook.x + 1.2, 8.1, fishHook.z], 1.1);

  // ---------------- naive version: a shed roof (S1-S3) ----------------
  const shed = new THREE.Group(); scene.add(shed);
  kit.box(shed, [54, 1.6, 112], 0x9aa0a6, [0, 11, 0]);
  kit.box(shed, [54.4, 2.4, 0.4], 0x7d848b, [0, 10.4, 56]); kit.box(shed, [54.4, 2.4, 0.4], 0x7d848b, [0, 10.4, -56]);
  for (let z = -54; z <= 54; z += 12) for (const x of [-26, 26]) kit.box(shed, [0.6, 11, 0.6], 0x6b7178, [x, 0, z]);
  shed.visible = false;
  const closed = kit.bubble(scene, 'Closed.', [0, 0, 0], 2.6); closed.visible = false;

  // ---------------- the arch ----------------
  const archG = new THREE.Group(); scene.add(archG);
  const archMat = kit.mat(0xbab6ad, { unique: true }); archMat.side = THREE.DoubleSide;
  const arch = archMesh(archMat); archG.add(arch.mesh);
  // apartment windows on the outside (instanced; follow the bend)
  const WR = 36, WC = 30, winList = [];
  for (let r = 0; r < WR; r++) for (let c = 0; c < WC; c++) winList.push({ s: 0.025 + 0.95 * r / (WR - 1), z: -56 + c * 112 / (WC - 1) });
  const winMat = kit.mat(0xffffff, { unique: true, roughness: 0.35 });
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 1.8, 0.35), winMat, winList.length);
  wins.castShadow = false; wins.receiveShadow = true; archG.add(wins);
  const cDark = new THREE.Color(0x6a7b8b), cLit = new THREE.Color(0xffd98a), cTmp = new THREE.Color();
  winList.forEach((w, n) => { w.lit = ((n * 7919) % 100) / 100; wins.setColorAt(n, cDark); });
  let winK = -1;
  const setWins = k => {
    if (Math.abs(k - winK) < 1e-4) return; winK = k;
    winList.forEach((w, n) => {
      const p = outerAt(w.s, k), nn = normal2(outerAt, w.s, k);
      const e = 0.002, q0 = outerAt(Math.max(0, w.s - e), k), q1 = outerAt(Math.min(1, w.s + e), k), tl = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
      M4.makeBasis(V3((q1[0] - q0[0]) / tl, (q1[1] - q0[1]) / tl, 0), V3(0, 0, -1), V3(nn[0], nn[1], 0)).setPosition(p[0] + nn[0] * 0.1, p[1] + nn[1] * 0.1, w.z);
      wins.setMatrixAt(n, M4);
    });
    wins.instanceMatrix.needsUpdate = true;
  };
  let winC = -2;
  const setWinColors = t => {
    const t0 = T0(6) + 0.2, key = t < t0 ? -1 : t > t0 + 3.2 ? 1e9 : Math.round(t * 30);
    if (key === winC) return; winC = key;
    winList.forEach((w, n) => {
      const ta = t0 + (1 - Math.abs(w.s - 0.5) * 2) * 2.2 + w.lit * 0.6;           // sweeps from the ground up over the top
      const k = t >= ta ? (t > t0 + 3.2 || key === 1e9 ? (w.lit < 0.45 ? 1 : 0.25) : 1) : 0;
      wins.setColorAt(n, cTmp.copy(cDark).lerp(cLit, k));
    });
    wins.instanceColor.needsUpdate = true;
  };

  // mural tiles on the inner vault (flip from grey to the Horn of Plenty)
  const mural = muralTexture(7);
  const muralMat = new THREE.MeshStandardMaterial({ map: mural, emissiveMap: mural, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.8 });
  const greyMat = kit.mat(0x9aa0a6);
  const NS = 14, NZ = 20, tiles = [];
  const nIn = s => { const e = 0.002, a = innerFinal(Math.max(0, s - e)), b = innerFinal(Math.min(1, s + e)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  for (let i = 0; i < NS; i++) for (let j = 0; j < NZ; j++) {
    const s0 = i / NS, s1 = (i + 1) / NS, p0 = innerFinal(s0), p1 = innerFinal(s1), zc = -60 + (j + 0.5) * 120 / NZ, h = 120 / NZ;
    const w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), tx = (p1[0] - p0[0]) / w, ty = (p1[1] - p0[1]) / w;
    const g = new THREE.Group(); scene.add(g);
    const c = [(p0[0] + p1[0]) / 2 + ty * 0.15, (p0[1] + p1[1]) / 2 - tx * 0.15, zc];
    M4.makeBasis(V3(tx, ty, 0), V3(0, 0, 1), V3(ty, -tx, 0)).setPosition(...c); g.applyMatrix4(M4);
    const piv = new THREE.Group(); g.add(piv);
    const geo = new THREE.PlaneGeometry(w - 0.12, h - 0.12), uv = geo.attributes.uv, ps = geo.attributes.position;
    for (let v = 0; v < uv.count; v++) uv.setXY(v, (zc + ps.getY(v) + 60) / 120, s0 + (ps.getX(v) / w + 0.5) * (s1 - s0));
    const front = new THREE.Mesh(geo, muralMat), back = new THREE.Mesh(geo, greyMat);
    front.receiveShadow = back.receiveShadow = true; piv.add(front, back);
    tiles.push({ g, piv, front, back, i, j, zc, n: [ty, -tx] });
  }
  // glass bay windows from the apartments into the hall (both haunches)
  const bays = [];
  const glassMat = kit.mat(0xbfe0f2, { unique: true, transparent: true, opacity: 0.3, roughness: 0.1 });
  const bayGlow = kit.mat(0xfff1c4, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0.8 });
  for (const sx of [1, -1]) for (const z of [-30, -6, 15, 38]) {
    const g = new THREE.Group(); g.position.set(sx * 16.8, 22, z); scene.add(g);
    const fx = -sx * 2.2;                                                    // front face offset (into the hall)
    kit.box(g, [4.6, 0.25, 4.2], 0, [0, 0, 0], { material: glassMat }).castShadow = false;          // glass floor
    kit.box(g, [4.6, 0.3, 4.4], 0x5a6470, [0, 3.4, 0]);
    for (const dz of [-2.1, 2.1]) kit.box(g, [0.25, 3.5, 0.25], 0x5a6470, [fx, 0, dz]);
    const fg = kit.box(g, [0.1, 3.4, 4.2], 0, [fx, 0, 0], { material: glassMat }); fg.castShadow = false;
    kit.box(g, [0.2, 3.4, 4.2], 0, [sx * 2.2, 0, 0], { material: bayGlow });
    const res = kit.person(g, [-sx * 0.8, 0.12, 0.6], 1.05);
    bays.push({ g, res, sx, z });
  }

  // ---------------- glass end walls on a cable net ----------------
  const NXn = 28, NYn = 24, nodeX = i => -A.iRx + 2 * A.iRx * i / (NXn - 1), nodeY = j => 34 * j / (NYn - 1);
  const inside = (x, y) => Math.abs(x) <= innerHalf(y) + 0.02;
  const vSeg = [], hSeg = [], cells = [];
  for (let i = 1; i < NXn - 1; i++) for (let j = 0; j < NYn - 1; j++) if (inside(nodeX(i), nodeY(j)) && inside(nodeX(i), nodeY(j + 1))) vSeg.push([i, j, i, j + 1]);
  for (let j = 1; j < NYn - 1; j++) for (let i = 0; i < NXn - 1; i++) if (inside(nodeX(i), nodeY(j)) && inside(nodeX(i + 1), nodeY(j))) hSeg.push([i, j, i + 1, j]);
  for (let i = 0; i < NXn - 1; i++) for (let j = 0; j < NYn - 1; j++) if ([[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].every(([a, b]) => inside(nodeX(a), nodeY(b)))) cells.push([i, j]);
  const cellW = 2 * A.iRx / (NXn - 1), cellH = 34 / (NYn - 1);
  const paneMat = kit.mat(0xcfe8f6, { unique: true, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.1 });
  const cableMat = kit.mat(0xdfe3e6, { unique: true, metalness: 0.4, roughness: 0.4 });
  const ends = [1, -1].map(sg => {
    const panes = new THREE.InstancedMesh(new THREE.BoxGeometry(cellW - 0.1, cellH - 0.1, 0.06), paneMat, cells.length); panes.castShadow = false; scene.add(panes);
    const cab = new THREE.InstancedMesh(rodGeo(0.07, 5), cableMat, vSeg.length + hSeg.length); cab.castShadow = false; scene.add(cab);
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, n) => { const p = innerFinal(n / 59); return V3(p[0], p[1], sg * 59.6); })), 80, 0.45, 6), kit.mat(0x5a6470));
    scene.add(rim);
    const frames = new THREE.Group(); scene.add(frames);
    for (const x of [-14, -7, 0, 7, 14]) { let hh = 0; while (inside(x, hh + 0.2) && hh < 34) hh += 0.2; kit.box(frames, [0.9, hh, 1.1], 0x3a3f47, [x, 0, sg * 59.4]); }
    for (const y of [6, 12, 18, 24, 30]) kit.box(frames, [2 * innerHalf(y), 0.9, 1.1], 0x3a3f47, [0, y, sg * 59.4]);
    return { sg, panes, cab, rim, frames };
  });
  // tennis racket prop (S10)
  const racket = new THREE.Group(); scene.add(racket);
  { const hoop = new THREE.Mesh(new THREE.TorusGeometry(3, 0.3, 8, 40), kit.mat(0xff6b3d)); hoop.scale.set(1, 1.3, 1); racket.add(hoop);
    kit.box(racket, [0.7, 5, 0.7], 0x3a3f47, [0, -8.8, 0]);
    kit.box(racket, [0.5, 1.6, 0.5], 0xff6b3d, [0, -4.6, 0]);
    for (let k = -2; k <= 2; k++) { const hx = 3 * Math.sqrt(1 - Math.pow(k * 1.2 / 3.9, 2)); kit.rod(racket, [-hx, k * 1.2, 0], [hx, k * 1.2, 0], 0.06, 0xf4f2ec); const hy = 3.9 * Math.sqrt(1 - Math.pow(k * 1.0 / 3, 2)); kit.rod(racket, [k * 1.0, -hy, 0], [k * 1.0, hy, 0], 0.06, 0xf4f2ec); }
  }
  racket.visible = false;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), kit.mat(0xd8f04a)); scene.add(ball); ball.visible = false;

  // wind streaks + rain (S7, S11)
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false });
  const streaks = []; const rs = rng(77);
  for (let n = 0; n < 34; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 9), streakMat); scene.add(m); m.visible = false; streaks.push({ m, x: (rs() - 0.5) * 34, y: 2 + rs() * 24, o: rs() * 200, v: 38 + rs() * 20 }); }
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), new THREE.MeshBasicMaterial({ color: 0xa9c7dd, transparent: true, opacity: 0.8 }), 360);
  rain.visible = false; scene.add(rain);
  const rainP = Array.from({ length: 360 }, () => [(rs() - 0.5) * 70, rs() * 50, 20 + rs() * 90]);

  // ---------------- Gus (S12) ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const boing = kit.bubble(scene, 'BOING!', [0, 0, 0], 2.2); boing.visible = false;
  const tHit = at(/^bounce/i, T0(12), T0(12) + 3.6) - 0.05;
  const HIT = { x: -3, y: 9 };
  const gusPos = t => {
    if (t < tHit) { const k = clamp((t - T0(12)) / (tHit - T0(12))); return V3(lerp(-14, HIT.x, k), lerp(14, HIT.y, k) + Math.sin(t * 6) * 0.3, lerp(110, 61.2, k)); }
    const d = t - tHit; return V3(HIT.x + d * 1.8, Math.max(0.9, HIT.y + 6 * d - 9 * d * d), 61.2 + 12 * d - 2.2 * d * d);
  };

  // ---------------- sound rings (S15), smell waves (S16) ----------------
  const ringMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.5 });
  const sRings = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 28), ringMat); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); sRings.push({ m, x: [-9.5, 0, 9.5][n % 3], z: -16 + (n % 4) * 5, ph: n / 12 }); }
  const smellMat = kit.mat(0x8fd14f, { unique: true, emissive: 0x6cc33a, emissiveIntensity: 0.5 });
  const smells = [0, 1, 2].map(n => {
    const pts = Array.from({ length: 16 }, (_, k) => V3(Math.sin(k * 0.9 + n) * 0.6, k * 0.45, Math.cos(k * 0.7) * 0.3));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.12, 5), smellMat); m.visible = false; scene.add(m); return m;
  });
  const noSmell = kit.bubble(scene, 'No fish smell!', [0, 0, 0], 2.0); noSmell.visible = false;

  // ---------------- parking cut-away (S17) ----------------
  const park = new THREE.Group(); park.visible = false; scene.add(park);
  const LV = [-4.6, -9.2, -13.8, -18.4];
  const levels = LV.map(y => { const g = new THREE.Group(); park.add(g); kit.box(g, [60, 0.5, 110], 0xbfb8ab, [0, y - 0.5, 0]); kit.box(g, [0.6, 0.12, 110], 0xf4f2ec, [18, y + 0.01, 0]); kit.box(g, [0.6, 0.12, 110], 0xf4f2ec, [8, y + 0.01, 0]); for (let z = -50; z <= 50; z += 12.5) for (const x of [-12, 2, 28]) kit.box(g, [0.8, 4.1, 0.8], 0x9a948a, [x, y, z]); return g; });
  kit.box(park, [0.6, 19, 110], 0x7a6f62, [-29.7, -19, 0]);
  const parked = [];
  LV.forEach((y, li) => { for (let z = -48; z <= 48; z += 6) for (const x of [23.5, 13]) { const c = kit.car(levels[li], [x, y, z], P.cars[(li * 5 + z / 6 + x) % 7 | 0], Math.PI / 2); c.scale.setScalar(0.95); parked.push({ c, li }); } });
  const movers = LV.map((y, li) => { const c = kit.car(levels[li], [5, y, 0], P.cars[(li + 2) % 7], 0); c.rotation.y = li % 2 ? Math.PI / 2 : -Math.PI / 2; return c; });
  const farm = new THREE.Group(); farm.position.set(25, -18.4, -2); park.add(farm);
  kit.box(farm, [8, 0.6, 8], 0x7a5a3a, [0, -0.3, 0]);
  kit.box(farm, [4.2, 1.6, 2.6], 0xc8a878, [0, 0, 0]);
  { const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 4.6, 3), kit.mat(0xd8b44a)); roof.rotation.z = Math.PI / 2; roof.position.y = 2.3; roof.castShadow = true; farm.add(roof); }
  for (let k = 0; k < 8; k++) kit.box(farm, [0.12, 0.8, 0.12], 0x6b4a2e, [-3.5 + k, 0, 3.3]);
  const digger = kit.person(farm, [2.6, 0, 1.5], 0.9); kit.person(farm, [-2.6, 0, -1.8], 0.9);
  farm.visible = false;

  // ---------------- labels ----------------
  const L = (txt, p, h, o = {}) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lbl228 = L('228 HOMES', [0, 62, 0], 12, { depthTest: false });
  const lbl11 = L('11 FLOORS', [0, 52, 0], 7.5, { color: '#ffd35a', depthTest: false });
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dim = kit.rod(scene, [38, 0, 62], [38, 40, 62], 0.45, 0, { material: dimMat }); dim.visible = false;
  const lbl40 = L('40 m', [38, 45, 62], 6.5, { depthTest: false });
  const lbl3442 = L('34 × 42 m', [0, 38, 61], 6, { depthTest: false });
  const lblRacket = L('LIKE A TENNIS RACKET', [-9, 15.6, 63], 1.3, { depthTest: false });
  const lbl96 = L('96 STALLS', [-11, 7, 40], 4, { depthTest: false });
  const lbl11k = L('11,000 m²', [-1, 27, -38], 6, { depthTest: false });
  const lbl4k = L('4,000 PANELS', [-1, 21.5, -38], 4.3, { color: '#ffd35a', depthTest: false });
  const lblHoles = L('SOAKS UP NOISE', [0, 17, -10], 2.4, { depthTest: false });
  const lblTriple = L("TRIPLE GLAZED", [12, 17.5, 13], 2.6, { depthTest: false });
  const lblLv = L('4 LEVELS', [27, -2.5, 2], 3.2, { depthTest: false });
  const lbl1200 = L('1,200 SPACES', [27, -6.8, 0], 3.2, { color: '#ffd35a', depthTest: false });
  const lblFarm = L('10TH-CENTURY FARM', [27, -12.6, -3], 2.4, { depthTest: false });
  const title = L('MARKTHAL', [0, 62, 0], 16);
  const sub = L('Rotterdam · 2014', [0, 51, 0], 8);
  const gusTop = kit.pigeon(scene, 1.9); gusTop.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.9); nextB.visible = false;
  const GT = V3(4, A.oHs + A.oRy, 44);                                // top of the arch near the +z end

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const tBend0 = T0(5) + 0.35, tBend1 = T0(5) + 2.9;
  const bendK = t => prog(t, tBend0, tBend1 - tBend0, ease.inOut);
  const tBan = at(/^ban/i, 0, 2.6);
  const tCable = at(/^cable/i, T0(10), T0(10) + 3.2);
  const tRacket = at(/^tennis/i, T0(10), T0(10) + 4.2) - 0.5;
  const t228 = at(/^228/, T0(6), T0(6) + 0.3), t11 = at(/^11$/, T0(6), T0(6) + 1.8), t40 = at(/^40/, T0(6), T0(6) + 2.8);
  const t34 = at(/^34/, T0(9), T0(9) + 2.2), t96 = at(/^96/, T0(12), T0(12) + 0.6);
  const t11k = at(/^11/, T0(14), T0(14) + 2.6), t4k = at(/^4/, T0(14) + 3, T0(14) + 5.2);
  const tLv = at(/^4$/, T0(17), T0(17) + 1.6), t1200 = at(/^1$/, T0(17), T0(17) + 3), tFarm = at(/^10th/i, T0(17), T0(17) + 5.4);
  const tGlass = at(/^triple/i, T0(16), T0(16) + 2.8);

  // cable net state
  const node = (sg, i, j, t, out) => {
    const x = nodeX(i), y = nodeY(j);
    let b = 0;
    const hw = innerHalf(y);
    if (hw > 0.5) {
      const shape = Math.max(0, 1 - Math.pow(x / hw, 2)) * Math.sin(Math.PI * y / 34);
      if (t >= T0(11) && t < T0(12)) { const u = clamp((t - T0(11)) / D(11)); b += 3.0 * shape * Math.sin(u * Math.PI) * (0.75 + 0.25 * Math.sin(t * 9)); }
      if (sg > 0 && t >= tHit && t < tHit + 2.5) { const d = t - tHit, r2 = (x - HIT.x) ** 2 + (y - HIT.y) ** 2; b += 1.4 * Math.exp(-r2 / 26) * Math.exp(-d * 2.2) * Math.cos(d * 13) * Math.max(0, 1 - (x / hw) ** 2); }
    }
    return out.set(x, y, sg * (59.4 - b));
  };
  const _a = V3(0, 0, 0), _b = V3(0, 0, 0);
  let netKey = '';
  const setNet = t => {
    const tp = T0(9) + 0.5, frameK = t < T0(9) + 0.1 ? 0 : (t < T0(10) + 0.4 ? prog(t, T0(9) + 0.1, 0.5, ease.back) : 1 - prog(t, T0(10) + 0.4, 0.7, ease.in));
    const grow = prog(t, tCable - 0.2, 1.8, ease.out);
    const dyn = (t >= tp && t < tp + 2.6) || (t >= tCable - 0.3 && t < tCable + 1.8) || (t >= T0(11) && t < T0(12)) || (t >= tHit && t < tHit + 2.5);
    const key = dyn ? 'd' + Math.round(t * 30) : 's' + (t >= tp + 2.6 ? 1 : t >= tp ? 0.5 : 0) + (grow > 0.999 ? 1 : 0) + (t < T0(9) ? 'h' : '');
    ends.forEach(e => { e.frames.visible = frameK > 0.001; e.frames.scale.set(1, 1, 1); e.frames.children.forEach(c => { c.scale.x = Math.max(0.01, frameK); c.scale.z = Math.max(0.01, frameK); }); });
    if (key === netKey) return; netKey = key;
    ends.forEach(e => {
      const vis = t >= T0(9); e.panes.visible = vis; e.cab.visible = vis && grow > 0.001; e.rim.visible = vis;
      if (!vis) return;
      cells.forEach(([i, j], n) => {
        const x = nodeX(i) + cellW / 2, y = nodeY(j) + cellH / 2;
        const k = prog(t, tp + (y / 34) * 1.6 + Math.abs(x) * 0.01, 0.35, ease.back);
        node(e.sg, i, j, t, _a); node(e.sg, i + 1, j + 1, t, _b);
        dummy.position.set(x, y, (_a.z + _b.z) / 2); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(k < 0.01 ? 0.001 : k); dummy.updateMatrix();
        e.panes.setMatrixAt(n, dummy.matrix);
      });
      e.panes.instanceMatrix.needsUpdate = true;
      let n = 0;
      vSeg.forEach(([i, j, i2, j2]) => { const kk = clamp(grow * 1.15 * 34 / cellH - j); setRodInst(e.cab, n++, node(e.sg, i, j, t, _a), node(e.sg, i2, j2, t, _b), kk); });
      hSeg.forEach(([i, j, i2, j2]) => { const kk = clamp(grow * 1.15 * (NXn / 2) - Math.abs(i + 0.5 - (NXn - 1) / 2) + 0.5); setRodInst(e.cab, n++, node(e.sg, i, j, t, _a), node(e.sg, i2, j2, t, _b), kk); });
      e.cab.instanceMatrix.needsUpdate = true;
    });
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(18) - 0.2, 1.6);
    setGolden(gk);
    const dimK = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.4, 1.4) : 0;
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.5 * dimK); sun.intensity = 2.6 * (1 - 0.55 * dimK);

    // traffic, cyclists, plaza people
    bikes.forEach(b => {
      const s = ((b.s0 + b.v * t) % 800 + 800) % 800;
      if (b.n % 2) { b.g.position.set(-52, 0.05, -400 + s); b.g.rotation.y = -Math.PI / 2; }
      else { b.g.position.set(-400 + s, 0.05, 136); b.g.rotation.y = 0; }
    });
    cars.forEach((c, n) => { const s = ((c.s0 + c.v * t) % 800 + 800) % 800; if (n % 2) { c.g.position.set(-58, 0.05, 400 - s); c.g.rotation.y = Math.PI / 2; } else { c.g.position.set(400 - s, 0.05, 143); c.g.rotation.y = Math.PI; } });
    plaza.forEach((p, n) => { const h = p.userData.home; p.position.set(h.x + Math.sin(t * 0.5 + n) * 2.5, Math.abs(Math.sin(t * 8 + n)) * 0.1, h.z + Math.cos(t * 0.4 + n * 1.7) * 2.5); });

    // market: shoppers walk; in S3 they leave; stalls fold up at night
    const leave = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.2, 3.2, ease.in) : 0;
    shoppers.forEach((s, n) => {
      const z = shopperAt(s, t);
      s.p.position.set(s.x, Math.abs(Math.sin(t * 8 + n)) * 0.1, z + leave * (z > 0 ? 70 : -70));
      s.p.visible = !(t >= T0(17) && t < T0(18));
    });
    const fold = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 1.2, 1.2) : 0;
    const flap = t >= T0(7) && t < T0(8) ? 1 : 0;
    stalls.forEach((s, n) => {
      s.awning.rotation.z = fold * 1.25 + flap * Math.sin(t * 18 + n) * 0.22;
      s.goods.visible = fold < 0.6;
    });
    closed.position.set(8, 4.4, 44); showPop(closed, t, T0(3) + 2.0, T0(4));

    // S0 ban sign
    ban.visible = t >= tBan && t < T0(1); if (ban.visible) { const k = prog(t, tBan, 0.4, ease.back); ban.scale.setScalar(Math.max(0.001, k)); ban.rotation.y = Math.sin(t * 3) * 0.25; }
    showPop(lblBan, t, tBan + 0.35, T0(1));

    // S1 shed slams down, S4 flies off
    const drop = prog(t, T0(1) + 0.4, 0.55, ease.in);
    shed.visible = t >= T0(1) + 0.4 && t < T0(4) + 0.8;
    shed.position.y = t < T0(4) ? lerp(60, 0, drop) + (drop >= 1 ? Math.max(0, Math.sin((t - T0(1) - 0.95) * 18) * 0.6 * Math.exp(-(t - T0(1) - 0.95) * 5)) : 0) : prog(t, T0(4), 0.7, ease.in) * 90;

    // S4 the slab rises, S5 it bends into the arch
    const rise = prog(t, T0(4) + 0.25, 0.5, ease.back);
    archG.visible = t >= T0(4) + 0.25; archG.scale.y = Math.max(0.001, rise);
    const k = bendK(t); arch.set(k); setWins(k);
    setWinColors(t);
    const done = t >= tBend1;
    tiles.forEach(tl => {
      tl.g.visible = done;
      if (!done) return;
      const ta = at(/^cover/i, T0(14), T0(14) + 0.4) + (60 - tl.zc) / 120 * 3.2 + Math.abs(tl.i - NS / 2) * 0.07;
      const f = t < T0(14) ? 0 : prog(t, ta, 0.5, ease.inOut);
      tl.piv.scale.x = Math.max(0.03, Math.abs(Math.cos(Math.PI * f)));
      tl.front.visible = f >= 0.5; tl.back.visible = f < 0.5;
      const o = Math.sin(Math.PI * f) * 1.2; tl.piv.position.z = o;
    });
    bays.forEach(b => (b.g.visible = done));

    // S6 labels + dimension line
    showPop(lbl228, t, t228, T0(7)); showPop(lbl11, t, t11, T0(7));
    dim.visible = t >= T0(6) && t < T0(7); kit.growRod(dim, dim.visible ? prog(t, T0(6) + 0.3, Math.max(0.4, t40 - T0(6) - 0.3), ease.out) : 0);
    showPop(lbl40, t, t40, T0(7));

    // S7 + S11 wind, S7 rain
    const windOn = (t >= T0(7) && t < T0(8)) || (t >= T0(11) && t < T0(12));
    streaks.forEach(s => {
      s.m.visible = windOn; if (!windOn) return;
      const zz = 110 - ((s.o + s.v * t) % 200);
      const inS11 = t >= T0(11);
      s.m.position.set(s.x, s.y, inS11 ? Math.max(61, zz * 0.3 + 50) : zz);
      s.m.visible = !inS11 || zz > 30;
      if (inS11) s.m.position.z = 61 + ((s.o + s.v * t * 0.5) % 30);
    });
    rain.visible = t >= T0(7) && t < T0(8);
    if (rain.visible) {
      rainP.forEach(([x, y, z], n) => { const fy = ((y - t * 26) % 50 + 50) % 50, dz = -((t * 18 + n) % 40); dummy.position.set(x, fy, z + dz); dummy.rotation.set(0.55, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); rain.setMatrixAt(n, dummy.matrix); });
      rain.instanceMatrix.needsUpdate = true;
    }

    // S9-S12 glass + cable net
    setNet(t);
    showPop(lbl3442, t, t34, T0(10));
    racket.visible = t >= tRacket - 0.15 && t < T0(11);
    if (racket.visible) { const kr = prog(t, tRacket - 0.15, 0.45, ease.back); racket.scale.setScalar(Math.max(0.001, kr) * 0.6); racket.position.set(-11, 10, 63); racket.rotation.set(0, -0.5 + Math.sin(t * 2.2) * 0.35, 0.18); }
    ball.visible = racket.visible; if (ball.visible) { const ph = ((t - tRacket) * 1.4) % 1; ball.position.set(-11 + Math.sin(ph * Math.PI * 2) * 0.3, 10 + Math.abs(Math.sin(ph * Math.PI)) * 2.6, 64); }
    showPop(lblRacket, t, tRacket, T0(11));

    // S12 Gus
    const inGus = t >= T0(12) && t < T0(13);
    gus.visible = inGus;
    if (inGus) {
      const g = gusPos(t); gus.position.copy(g);
      if (t < tHit) { gus.rotation.set(0, Math.PI / 2, 0.15); gus.userData.flap(t, true); }
      else { const d = t - tHit; gus.rotation.set(d * 9, -Math.PI / 2, 0); gus.userData.flap(t, d > 0.9); if (g.y <= 0.91) gus.rotation.set(0, -Math.PI / 2 + 0.4, 0); }
    }
    { const gp = gusPos(Math.min(t, T1(12))); boing.position.set(gp.x - 0.4, gp.y + 1.9, gp.z + 0.5); } showPop(boing, t, tHit + 0.05, T0(13));
    showPop(lbl96, t, t96, T0(13));

    // S14 mural labels
    showPop(lbl11k, t, t11k, T0(15)); showPop(lbl4k, t, t4k, T0(15));

    // S15 sound rings
    const inS15 = t >= T0(15) && t < T0(16);
    sRings.forEach(r => {
      r.m.visible = inS15; if (!inS15) return;
      const ph = ((t - T0(15)) * 0.7 + r.ph) % 1;
      r.m.position.set(r.x, 3 + ph * 24, r.z); r.m.scale.setScalar(1 + ph * 5 * (1 - ph * 0.7)); r.m.material.opacity = 0.85 * (1 - ph);
    });
    showPop(lblHoles, t, T0(15) + 0.5, T0(16));

    // S16 bay windows, resident, smell waves bounce off the glass
    const inS16 = t >= T0(16) && t < T0(17);
    bayGlow.emissiveIntensity = inS16 ? 1.2 : 0.6;
    bays.forEach((b, n) => { b.res.rotation.y = Math.sin(t * 1.5 + n) * 0.6; b.res.position.y = 0.12 + (inS16 && n === 2 ? Math.abs(Math.sin(t * 5)) * 0.15 : 0); });
    smells.forEach((m, n) => {
      m.visible = inS16; if (!inS16) return;
      const ph = ((t - T0(16)) * 0.45 + n / 3) % 1;
      const up = ph < 0.6 ? ph / 0.6 : 1 - (ph - 0.6) / 0.4 * 0.7;
      m.position.set(14.8 - n * 0.5 + up * 0.6, 3 + up * 11.5, 15 + (n - 1) * 1.3); m.rotation.z = ph < 0.6 ? 0 : Math.PI;
      m.scale.setScalar(1);
    });
    noSmell.position.set(13.5, 24.6, 10.5); showPop(noSmell, t, T0(16) + 3.6, T0(17));
    showPop(lblTriple, t, tGlass, T0(17));

    // S17 parking cut-away
    const inPark = t >= T0(17) && t < T0(18);
    park.visible = inPark; trench.visible = !inPark;
    if (inPark) {
      levels.forEach((g, li) => { const kk = prog(t, T0(17) + 0.15 + li * 0.25, 0.5, ease.back); g.position.y = (1 - kk) * -12; g.visible = kk > 0.01; });
      parked.forEach(({ c, li }, n) => { const kk = prog(t, t1200 - 0.4 + (n % 36) * 0.03 + li * 0.08, 0.4, ease.out); c.visible = kk > 0.01; c.position.x = (n % 2 ? 13 : 23.5) + (1 - kk) * 14; });
      movers.forEach((c, li) => { c.position.z = ((t * 9 + li * 30) % 110) - 55; if (li % 2) c.position.z *= -1; });
      farm.visible = t >= tFarm - 0.1; if (farm.visible) { farm.scale.setScalar(Math.max(0.001, prog(t, tFarm - 0.1, 0.5, ease.back))); digger.position.y = Math.abs(Math.sin(t * 7)) * 0.3; }
    }
    showPop(lblLv, t, tLv, T0(18)); showPop(lbl1200, t, t1200, T0(18)); showPop(lblFarm, t, tFarm, T0(18));

    // S18-S19 titles + Gus on top
    showPop(title, t, T0(18) + 0.3, T0(19)); showPop(sub, t, T0(18) + 0.8, T0(19));
    const gk2 = prog(t, T0(18) + 1.4, 1.6, ease.out);
    gusTop.visible = t >= T0(18) + 1.4;
    gusTop.position.set(GT.x + lerp(-30, 0, gk2), GT.y + 0.2 + lerp(18, 0, gk2), GT.z + lerp(25, 0, gk2)); gusTop.rotation.y = 0.6 + Math.sin(t * 2) * 0.25 * (gk2 > 0.98); gusTop.userData.flap(t, gk2 < 0.98);
    nextB.position.set(GT.x + 0.4, GT.y + 3.4, GT.z); showPop(nextB, t, T0(19) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [8.6, 2.6, 56], look: [7.0, 2.6, 36] }, to: { pos: [9.2, 3.6, 25], look: [6.4, 4.8, 11] }, ease: ease.linear, push: 0, drift: 0.32 })     // S0 through the open-air market
    .add({ t0: T0(1), from: { pos: [64, 18, 96], look: [0, 6, 14] }, to: { pos: [78, 34, 112], look: [0, 10, 0] }, drift: 0.25 })                                        // S1 shed slams down
    .add({ t0: T0(2), from: { pos: [36, 9, 84], look: [6, 9, 40] }, to: { pos: [20, 5, 60], look: [0, 4, 30] }, ease: ease.out, push: 0.05, drift: 0.15 })               // S2-3 push in, everyone leaves
    .follow(T0(4), (t, u) => { const k = ease.out(clamp((t - T0(4)) / 1.6)), a = 0.62 + u * 0.35, r = lerp(55, 140, k); return { pos: [Math.sin(a) * r, lerp(10, 44, k) - u * 8, Math.cos(a) * r], look: [0, lerp(8, 14, k), 0] }; })                                       // S4-5 slab rises and bends
    .add({ t0: T0(6), orbit: { center: [0, 18, 0], radius: 125, radius2: 105, height: 18, height2: 30, a0: 1.0, a1: 0.5, lookY: 16 }, push: 0 })                         // S6 facade, windows light up
    .add({ t0: T0(7), from: { pos: [-10, 4, 84], look: [-2, 9, 20] }, to: { pos: [8, 8, 70], look: [0, 12, 0] }, drift: 0.2 })                                          // S7 wind + rain through the tunnel
    .follow(T0(8), (t, u) => { const k = ease.out(u); return { pos: [lerp(36, 12, k), lerp(8, 17, k), lerp(150, 100, k)], look: [lerp(4, 0, k), lerp(14, 17, k), 60] }; })   // S8-9 rush to the open end, glass goes in
    .add({ t0: T0(10), from: { pos: [-20, 6, 86], look: [-10, 13, 60] }, to: { pos: [-4, 11, 80], look: [-6, 14, 60] }, drift: 0.15 })                                  // S10 frames out, cables in, racket
    .add({ t0: T0(11), from: { pos: [34, 5, 84], look: [0, 13, 58] }, to: { pos: [26, 8, 76], look: [-2, 15, 57] }, drift: 0.2 })                                      // S11 storm flex
    .follow(T0(12), (t, u) => { const g = gusPos(t), d = Math.max(0, t - tHit); return { pos: [g.x + 7 + d * 0.6, g.y + 2.4 + d * 0.8, Math.max(g.z, 61.2) + 12 + d * 2.4], look: [g.x - 0.5, g.y + 0.4, g.z - 5 + d * 4] }; })   // S12 Gus
    .add({ t0: T0(13), from: { pos: [0, 5, 58], look: [0, 12, 20] }, to: { pos: [0, 15, 22], look: [0, 28, -20] }, ease: ease.linear, push: 0, drift: 0.25 })            // S13 fly in under the bare vault
    .follow(T0(14), (t, u) => ({ pos: [lerp(-7, 6, u), lerp(6, 9, u), lerp(34, -10, u)], look: [lerp(2, -2, u), 24, lerp(-10, -48, u)] }))                              // S14 mural flips on
    .add({ t0: T0(15), from: { pos: [-12, 3.5, 6], look: [0, 12, -10] }, to: { pos: [-6, 9, -4], look: [0, 18, -14] }, drift: 0.22 })                                     // S15 sound rings
    .follow(T0(16), (t, u) => { const z = lerp(-14, 8, u); return { pos: [lerp(-17, -14, u), lerp(4, 7, u), z], look: [15, 13.5, z + 12] }; })                                     // S16 windows into the market
    .add({ t0: T0(17), from: { pos: [70, -2, 42], look: [16, -11, -2] }, to: { pos: [56, 0, 26], look: [18, -12, -4] }, drift: 0.16 })                                     // S17 parking cut-away
    .follow(T0(18), (t, u) => {                                                                                                                                         // S18-19 golden hero -> Gus on top
      const k = ease.inOut(clamp((u - 0.5) / 0.5)), a = 0.95 - u * 0.8;
      const far = V3(Math.sin(a) * 160, 44 - u * 8, Math.cos(a) * 160);
      const near = V3(GT.x + Math.sin(a + 1.5) * 9, GT.y + 3.4, GT.z + Math.cos(a + 1.5) * 9);
      const lk = V3(0, 30, 0).lerp(V3(GT.x, GT.y + 1.4, GT.z), k);
      return { pos: far.lerp(near, k).toArray(), look: lk.toArray() };
    });

  // punch-zooms on punchlines and numbers
  dir.punch([tBan, T0(2), T0(4), T0(8), T0(13), t228, t40, t34, tRacket, t96, tHit, t11k, t4k, tGlass, t1200, tFarm, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // visibility checks (logged, not fatal)
  scene.updateMatrixWorld(true);
  const occ = []; [archG, shed].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const check = (name, tt, target) => { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  check('bays', T0(16) + 1, [15, 23, 15]); check('bays2', T1(16) - 0.2, [15, 23, 15]);
  for (const tt of [T0(12) + 0.5, tHit, T0(13) - 0.2]) check('gus', tt, gusPos(tt).toArray());
  check('park', T0(17) + 2, [20, -10, 0]);
  check('gusTop', T1(19) - 0.1, GT.toArray());
  updaters.forEach(f => f(0));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.95, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(14) + 0.4, type: 'ding' }, { t: tHit, type: 'thud' }, { t: T0(18) + 0.3, type: 'ding' });
  [tBan, T0(3) + 2.0, t228, t11, t40, t34, tRacket, t96, tHit + 0.05, t11k, t4k, T0(15) + 0.5, tGlass, T0(16) + 3.6, tLv, t1200, tFarm, T0(19) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  console.error(`markthal: ${winList.length} windows, ${tiles.length} tiles, ${cells.length} panes/end, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

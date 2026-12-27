// Puente Nuevo (Ronda) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Gorge along Z, bridge along X at z = 0. Town level y = 0, river y = FLOOR (-118), piers stand on SHELF (-98).
import { FLOOR, SHELF, BZ, ZR, sm, xc, widen, aWall, height, terrain, houses, trees, mountains, mule, cart, withFollow } from './lib.js';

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
  scene.fog.near = 500; scene.fog.far = 3000;
  camera.far = 6000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 1200 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const UP = new THREE.Vector3(0, 1, 0);
  const setRod = (m, A, B) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.y = Math.max(1e-3, L); m.userData.len = L; m.visible = L > 0.01; };

  // word times
  const w120 = at(/^120|hundred/i) ?? 2.8;
  const wZig = at(/zigzag/i, T0(1)) ?? T0(1) + 3;
  const wSix = at(/^six|^6/i, T0(4)) ?? T0(4) + 3.5;
  const wForever = at(/forever/i, T0(8)) ?? T0(8) + 2.8;
  const wPulley = at(/pulley/i, T0(10)) ?? T0(10) + 3.8;
  const w66 = at(/^66|sixty/i, T0(11)) ?? T0(11) + 1.8;
  const wSmall = at(/small/i, T0(12)) ?? T0(12) + 1.2;
  const wTall = at(/tall/i, T0(12)) ?? T0(12) + 4.2;
  const w60 = at(/^60|sixty/i, T0(14)) ?? T0(14) + 3;
  const wMuseum = at(/museum/i, T0(15)) ?? T0(15) + 2.4;
  const wTicket = at(/ticket/i, T0(16)) ?? T0(16) + 4.5;
  const wBuy = (at(/museum/i, T0(16)) ?? wTicket - 1.2) + 0.1;
  const w34 = at(/^34|thirty/i, T0(17)) ?? T0(17) + 2.2;
  const wJoins = at(/joins/i, T0(17)) ?? T0(17) + 4.6;
  const w98 = at(/^98|ninety/i, T0(18)) ?? T0(18) + 2.2;

  // ---------------- world ----------------
  const ground = terrain(scene);
  mountains(scene, 5);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(12, 3000, 1, 300), kit.mat(P.water, { roughness: 0.3, metalness: 0.1 }));
  riv.rotation.x = -Math.PI / 2; riv.position.set(0, FLOOR, 0); scene.add(riv);
  { const p = riv.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = -p.getY(i); p.setX(i, p.getX(i) * widen(z) * 0.8 + xc(z)); } }
  const flecks = [];
  for (let n = 0; n < 140; n++) { const m = kit.box(scene, [1.3, 0.12, 0.6], 0xeaf6fb, [0, FLOOR + 0.1, 0]); m.castShadow = false; flecks.push({ m, z0: (n * 37) % 700 - 350, dx: ((n * 13) % 9 - 4) * 0.9 }); }
  on(t => flecks.forEach(f => { const z = -350 + (((f.z0 + 350) + t * 7) % 700); f.m.position.set(xc(z) + f.dx * widen(z) * 0.8, FLOOR + 0.1, z); }));

  // town: roads, plazas, white houses, trees
  const roadMat = kit.mat(0x9b938a);
  for (const s of [-1, 1]) { const m = kit.box(scene, [300, 0.3, 9], 0, [s * 186, height(s * 186, 0) - 0.05, 0], { material: roadMat }); m.receiveShadow = true; }
  for (const s of [-1, 1]) kit.box(scene, [40, 0.25, 44], 0xd8ccb4, [s * 56, -0.05, 0]);
  const rH = rng(21), hl = [];
  for (const s of [-1, 1]) for (let x = 36; x < 330; x += 8.5) for (let z = -400; z < 400; z += 8.5) {
    if (rH() > 0.64) { rH(); rH(); continue; }
    const jx = s * (x + rH() * 2.5), jz = z + rH() * 2.5, w = 4.5 + rH() * 3.2, d = 4.5 + rH() * 3.2, h = 4 + Math.pow(rH(), 1.6) * 6;
    if (Math.abs(jz) < 10 || (Math.abs(jx) < 78 && Math.abs(jz) < 25)) continue;
    const ys = [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]].map(([a, b]) => height(jx + a, jz + b));
    if (Math.min(...ys) < -0.8) continue;
    hl.push([jx, Math.min(...ys) - 0.2, jz, w, h, d, (rH() - 0.5) * 0.15]);
  }
  houses(scene, hl);
  // church-like tower on each side for a skyline
  for (const [x, z] of [[-95, -60], [110, 70]]) { kit.box(scene, [8, 26, 8], 0xf3eee2, [x, 0, z]); kit.box(scene, [6, 6, 6], 0xe2d6bd, [x, 26, z]); const r = new THREE.Mesh(new THREE.ConeGeometry(4.8, 6, 4), kit.mat(0xc0623b)); r.rotation.y = Math.PI / 4; r.position.set(x, 35, z); r.castShadow = true; scene.add(r); }
  const tl = [], rT = rng(8);
  for (let n = 0; n < 2600; n++) {
    const z = -420 + rT() * 840, s = rT() < 0.5 ? -1 : 1, a = 9.5 + rT() * 7, x = xc(z) + s * a * widen(z);
    if (Math.abs(z) < 16 || (s < 0 && z > 6 && z < 80 && a < 17.5)) continue;
    if (n < 1500) { tl.push([x, height(x, z), z, 1.2 + rT() * 1.0, 0]); continue; }
    const X = s * (40 + rT() * 290), Z = -400 + rT() * 800, hy = height(X, Z);
    if (hy < -0.6 || Math.abs(Z) < 12 || (Math.abs(X) < 80 && Math.abs(Z) < 26)) continue;
    if (hl.some(hh => Math.abs(hh[0] - X) < hh[3] / 2 + 1.5 && Math.abs(hh[2] - Z) < hh[5] / 2 + 1.5)) continue;
    tl.push([X, hy, Z, 1.2 + rT() * 0.8, rT() < 0.3 ? 1 : 0]);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) tl.push([s * (40 + k * 6.5), 0, s * 21, 1.4, 1]);
  trees(scene, tl);

  // plaza crowds + carts on the main roads
  const crowds = [-1, 1].map((s, n) => kit.crowd(scene, 26, [s * 40, -18, s * 72, 18], 0, 3 + n));
  crowds.flat().forEach(p => (p.userData.p0 = p.position.clone()));
  const carts = [];
  for (let n = 0; n < 4; n++) { const c = cart(kit, scene, [0xc9b28e, 0xa8c27a, 0xd9a35e, 0xc9b28e][n]); carts.push({ c, s: n < 2 ? -1 : 1, x0: n * 37, z: n % 2 ? 2.2 : -2.2 }); }

  // ---------------- old route: zigzag down to the river, low bridge, zigzag up ----------------
  const route = [];
  { const zz = [ZR - 16, ZR + 16], w = widen(ZR), cx = xc(ZR), N = 8;
    const side = (s) => { const pts = []; for (let k = 0; k <= N; k++) { const y = lerp(-1, SHELF + 1, k / N), a = aWall(y) * w + 3, x = cx + s * a, z = zz[k % 2]; pts.push([x, z]); } return pts; };
    const A = side(-1), B = side(1).reverse();
    const pts2 = [...A, [cx - 9 * w - 1, ZR], [cx + 9 * w + 1, ZR], ...B];
    // densify and drape over the terrain
    for (let i = 0; i < pts2.length - 1; i++) {
      const [x0, z0] = pts2[i], [x1, z1] = pts2[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 2));
      for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / n), z = lerp(z0, z1, k / n); route.push(new THREE.Vector3(x, Math.max(height(x, z), Math.abs(x - cx) < 9 * w + 1.5 ? SHELF + 2.5 : -1e9) + 0.35, z)); }
    }
    const [xe, ze] = pts2[pts2.length - 1]; route.push(new THREE.Vector3(xe, height(xe, ze) + 0.35, ze));
  }
  const rLen = [0]; for (let i = 1; i < route.length; i++) rLen.push(rLen[i - 1] + route[i].distanceTo(route[i - 1]));
  const RL = rLen[rLen.length - 1];
  const routeAt = f => { const d = clamp(f) * RL; let i = 1; while (i < rLen.length - 1 && rLen[i] < d) i++; const k = (d - rLen[i - 1]) / Math.max(1e-6, rLen[i] - rLen[i - 1]); return route[i - 1].clone().lerp(route[i], clamp(k)); };
  const pathMat = kit.mat(0xa58f6c);
  const ribbon = (a, b, wd, th, mat, dy) => { const L = a.distanceTo(b) + 0.15, m = new THREE.Mesh(new THREE.BoxGeometry(wd, th, L), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.position.y += dy; m.lookAt(b.x, b.y + dy, b.z); m.receiveShadow = true; scene.add(m); return m; };
  for (let i = 0; i < route.length - 1; i++) ribbon(route[i], route[i + 1], 2.4, 0.5, pathMat, -0.3);
  // low old bridge over the river
  { const w = widen(ZR), cx = xc(ZR); kit.box(scene, [18 * w + 4, 2, 4], 0xb7a789, [cx, SHELF + 0.5, ZR]); kit.box(scene, [8, SHELF + 0.5 - FLOOR + 1, 4.4], 0xa8977a, [cx, FLOOR - 1, ZR]); }
  const traceMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.7 });
  const trace = []; for (let i = 0; i < route.length - 1; i += 1) trace.push(ribbon(route[i], route[i + 1], 1.1, 0.3, traceMat, 0.1));
  trace.forEach(m => (m.visible = false));
  const walkers = [];
  for (let n = 0; n < 9; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); walkers.push({ p, f0: n / 9, v: (n % 2 ? 1 : -1) * 0.012 }); }
  const routeMules = [0.18, 0.62].map(f => ({ m: mule(kit, scene, 1.25), f0: f }));
  routeMules.forEach(r => { const b = kit.box(r.m, [0.9, 0.5, 0.75], 0xcbb89a, [0, 1.33, 0]); r.load = b; });
  const lblSlow = kit.label(scene, 'TOO SLOW', [0, 0, 0], 1.3, { color: '#ffd84a' }); lblSlow.visible = false;

  // ---------------- the failed single arch (S2-S4) ----------------
  const FA = { c: 28.3, f: 22, yS: -25 }; FA.R = (FA.c ** 2 + FA.f ** 2) / (2 * FA.f); FA.cy = -3 - FA.R; FA.th = Math.asin(FA.c / FA.R);
  const faMat = kit.mat(0xd8c9ab, { unique: true, emissive: 0xff3b1f, emissiveIntensity: 0 }), faMat0 = kit.mat(0xd8c9ab, { unique: true });
  const faSegs = [], NF = 18;
  for (let i = 0; i < NF; i++) {
    const a0 = -FA.th + (2 * FA.th) * i / NF, a1 = -FA.th + (2 * FA.th) * (i + 1) / NF, am = (a0 + a1) / 2, r = FA.R + 1.3;
    const m = new THREE.Mesh(new THREE.BoxGeometry(FA.R * (a1 - a0) * 1.04 + 0.2, 2.6, 9), Math.abs(i - (NF - 1) / 2) < 1.5 ? faMat : faMat0); m.castShadow = m.receiveShadow = true;
    const p0 = new THREE.Vector3(Math.sin(am) * r, FA.cy + Math.cos(am) * r, 0); m.position.copy(p0); m.rotation.z = -am; scene.add(m); m.visible = false;
    const deck = kit.box(m, [FA.R * (a1 - a0) * 1.04 + 0.2, 0.6, 9.6], 0xc9b99a, [0, 1.3, 0]);
    faSegs.push({ m, i, p0, r0: -am, side: Math.sign(am), d: Math.abs(i - (NF - 1) / 2) });
  }
  const splashes = [];
  for (let n = 0; n < 10; n++) { const m = kit.box(scene, [3, 1, 3], 0xf4fbff, [0, FLOOR, 0], { center: true }); m.castShadow = false; m.visible = false; splashes.push(m); }
  const crack = kit.rod(scene, [0, -3.2, 4.6], [0.6, 0.8, 4.6], 0.18, 0x2b211a); crack.visible = false;

  // ---------------- Puente Nuevo: courses of stone blocks ----------------
  const LR = 11, LSP = -86, CR = 12, CSP = -32, SXc = 20, SHW = 2.5, SB = -48, SSP = -36, CHX = 9.5, CHY0 = -16, CHY1 = -4;
  function openAt(x, y) {
    const ax = Math.abs(x);
    if (ax < LR && (y < LSP || x * x + (y - LSP) ** 2 < LR * LR)) return 1;
    if (ax < CR && y >= -64 && (y < CSP || x * x + (y - CSP) ** 2 < CR * CR)) return 1;
    if (Math.abs(ax - SXc) < SHW && y >= SB && (y < SSP || (ax - SXc) ** 2 + (y - SSP) ** 2 < SHW * SHW)) return 1;
    if (ax < CHX && y > CHY0 && y < CHY1) return 2;
    return 0;
  }
  const xLim = y => aWall(y) + 3;
  const blocks = [], STONE = [0xcdb996, 0xc2ad8a, 0xd6c4a3, 0xb9a583, 0xc8b28f];
  for (let k = 0, y0 = SHELF; y0 < -2 - 1e-6; k++, y0 += 2) {
    const ym = y0 + 1, xl = xLim(ym), runs = []; let cur = null;
    for (let x = -xl; x <= xl + 1e-6; x += 0.25) {
      const solid = !openAt(x, ym) && height(x, 0) < y0 + 2.2;
      if (solid && !cur) cur = [x, x]; else if (solid) cur[1] = x; else if (cur) { runs.push(cur); cur = null; }
    }
    if (cur) runs.push(cur);
    runs.forEach(([a, b]) => {
      const L = b - a + 0.25, n = Math.max(1, Math.round(L / 3.4)), off = (k % 2) * 0.5;
      const cuts = [a - 0.125]; for (let i = 1; i < n; i++) cuts.push(a - 0.125 + (i + (n > 2 ? off - 0.25 : 0)) * L / n); cuts.push(b + 0.125);
      for (let i = 0; i < cuts.length - 1; i++) { const x0 = cuts[i], x1 = cuts[i + 1]; blocks.push({ x: (x0 + x1) / 2, len: x1 - x0, y0, thr: y0 + 1.4 * (1 - Math.min(1, Math.abs((x0 + x1) / 2) / 30)), col: STONE[(k * 3 + i * 7 + Math.floor(Math.abs(x0))) % STONE.length] }); }
    });
  }
  const NB = blocks.length;
  const blockMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), NB);
  blockMesh.castShadow = blockMesh.receiveShadow = true; scene.add(blockMesh);
  { const c = new THREE.Color(); blocks.forEach((b, i) => blockMesh.setColorAt(i, c.setHex(b.col))); }
  blockMesh.frustumCulled = false;
  // voussoir rings over the arches
  const ringMats = [0, 1].map(() => kit.mat(0xe2d3b4, { unique: true, emissive: 0xffc04a, emissiveIntensity: 0 }));
  const rings = [];
  const addRing = (cx, cy, r, th, n, mi) => { for (let i = 0; i < n; i++) { const a = Math.PI * (i + 0.5) / n, rr = r + th / 2; const m = new THREE.Mesh(new THREE.BoxGeometry(th, Math.PI * r / n * 1.12 + 0.15, 2 * BZ + 0.3), ringMats[mi]); m.position.set(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0); m.rotation.z = a; m.castShadow = true; scene.add(m); rings.push({ m, thr: m.position.y - 0.5, mi }); } };
  addRing(0, LSP, LR, 1.7, 13, 0); addRing(0, CSP, CR, 1.8, 15, 1);
  for (const s of [-1, 1]) addRing(s * SXc, SSP, SHW, 0.9, 5, 0);
  // the chamber above the central arch: shell with a removable front wall
  const chamber = new THREE.Group(); scene.add(chamber);
  const shellMat = kit.mat(0xc8b391), innerMat = kit.mat(0xeadfc8);
  const shell = [];
  const sh = (sz, pos, mat = shellMat, parent = chamber) => { const m = kit.box(parent, sz, 0, pos, { material: mat }); shell.push({ m, thr: pos[1] }); return m; };
  sh([2 * CHX, 2, 2 * BZ], [0, -16, 0]);
  sh([2 * CHX, 4, 2 * BZ], [0, -8, 0]);
  sh([2 * CHX, 6, 5], [0, -14, -4.5]);
  for (const s of [-1, 1]) sh([2, 6, 4], [s * (CHX - 1), -14, 0]);
  kit.box(chamber, [15, 0.1, 4], 0x9b7b5a, [0, -14, 0]);                           // wooden floor
  kit.box(chamber, [14.6, 5.8, 0.1], 0xeadfc8, [0, -14, -1.95]);                   // plastered back wall
  const panels = [-5, -1.7, 1.7, 5].map((x, n) => kit.box(chamber, [2.6, 1.9, 0.12], [0x6d8ea8, 0xc0623b, 0x86a85a, 0xd9a35e][n], [x, -11.9, -1.85]));
  for (const x of [-4, 0, 4]) { kit.box(chamber, [1.6, 1.0, 1.0], 0x7a5a40, [x, -14, 0.6]); kit.box(chamber, [1.5, 0.5, 0.9], 0xbfe0ee, [x, -13, 0.6], { transparent: true, opacity: 0.6 }); kit.box(chamber, [0.5, 0.4, 0.4], [0xd9a35e, 0x86a85a, 0xc0623b][(x + 4) / 4], [x, -13, 0.6]); }
  for (const x of [-6, -2, 2, 6]) { kit.box(chamber, [0.05, 1.2, 0.05], 0x333333, [x, -9.2, 0]); kit.box(chamber, [0.6, 0.3, 0.6], 0xffe08a, [x, -9.5, 0], { emissive: 0xffc04a, emissiveIntensity: 0.8 }); }
  const visitors = [-5.5, -3, 0.6, 3.4, 5.6].map((x, n) => { const p = kit.person(chamber, [x, -13.95, -0.2 + (n % 2) * 0.9], 1.0); p.userData.x0 = x; return p; });
  const front = new THREE.Group(); chamber.add(front);
  const frontMat = kit.mat(0xc8b391, { unique: true, transparent: true, opacity: 1 }), frontMat2 = kit.mat(0xa48e6a, { unique: true, transparent: true, opacity: 1 });
  const fw = (sz, pos) => { const m = kit.box(front, sz, 0, pos, { material: frontMat }); shell.push({ m, thr: pos[1] }); return m; };
  fw([2 * CHX, 1.5, 5], [0, -14, 4.5]); fw([2 * CHX, 1.5, 5], [0, -9.5, 4.5]);
  for (const x of [-8.25, -2.25, 2.25, 8.25]) fw([x === -8.25 || x === 8.25 ? 2.5 : 2.5, 3, 5], [x, -12.5, 4.5]);
  for (const x of [-5.25, 5.25]) fw([3.5, 3, 5], [x, -12.5, 4.5]);
  for (const y of [-12.9, -11.0, -9.1]) for (const s2 of [-1, 1]) kit.box(front, [8.4, 0.12, 0.12], 0xa48e6a, [s2 * 5.25, y, 7.02], { material: frontMat2 });
  for (let x = -9; x < 9.5; x += 2.3) if (Math.abs(x) > 1.4) kit.box(front, [0.12, 1.75, 0.12], 0xa48e6a, [x + (Math.round(x) % 2 ? 0.6 : 0), -12.75, 7.02], { material: frontMat2 });
  const guard = kit.person(chamber, [0, -12.5, 5.2], 1.0); guard.visible = false;
  // deck, parapets, road
  const deck = new THREE.Group(); scene.add(deck);
  const XD = aWall(0) + 3;
  kit.box(deck, [2 * XD, 2, 2 * BZ + 1], 0xc8b391, [0, -2, 0]);
  kit.box(deck, [2 * XD + 0.2, 0.08, 9], 0x8f8880, [0, 0, 0]);
  const parapets = [];
  for (const s of [-1, 1]) { parapets.push(kit.box(deck, [2 * XD, 1.2, 0.7], 0xd6c4a3, [0, 0, s * (BZ + 0.15)])); for (let x = -XD + 3; x < XD; x += 9) kit.box(deck, [0.9, 1.6, 0.9], 0xcbb896, [x, 0, s * (BZ + 0.15)]); }
  deck.visible = false;

  // ---------------- construction kit: quarry, derricks, treadwheels, hoisted blocks ----------------
  const quarry = new THREE.Group(); scene.add(quarry);
  const QX = -14, QZ = 32, QY = height(QX, QZ);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3 - (i % 2); j++) kit.box(quarry, [1.5, 1.1, 1.3], STONE[(i * 2 + j) % 5], [QX - 3 + i * 1.6, QY - 0.4 + j * 1.15, QZ + 5 + (j % 2) * 0.3]);
  const qMore = []; for (let n = 0; n < 10; n++) { const x = QX - 3 + (n % 5) * 1.7, z = QZ - 4 - Math.floor(n / 5) * 2.2; qMore.push(kit.box(quarry, [1.4, 0.9, 1.1], STONE[(n + 2) % 5], [x, height(x, z), z])); }
  const qBlocks = []; for (let n = 0; n < 7; n++) qBlocks.push(kit.box(quarry, [1.6, 1.0, 1.2], STONE[n % 5], [QX + 2.6 - (n % 3) * 1.8, height(QX + 2.6 - (n % 3) * 1.8, QZ - 2 + Math.floor(n / 3) * 1.6) + Math.floor(n / 6) * 1.0, QZ - 2 + Math.floor(n / 3) * 1.6]));
  const qWorkers = [[QX - 2.5, QZ + 1.5], [QX + 1.5, QZ + 3], [QX - 0.5, QZ - 1], [QX + 3.5, QZ + 0.5], [QX - 1.5, QZ - 6], [QX + 2, QZ - 7], [QX + 4, QZ - 3]].map(([x, z]) => { const p = kit.person(quarry, [x, height(x, z), z], 1.15); p.userData.y0 = p.position.y; return p; });
  const qWorkers2 = [[13.5, QZ - 4], [15, QZ], [12, QZ + 2]].map(([x, z]) => { const p = kit.person(quarry, [x, height(x, z), z], 1.15); p.userData.y0 = p.position.y; return p; });
  const timber = kit.mat(0x8a6a4a);
  const derricks = [-1, 1].map(s => {
    const g = new THREE.Group(); const bx = s * 38, bz = 12; g.position.set(bx, height(bx, bz), bz); scene.add(g);
    kit.box(g, [1.2, 16, 1.2], 0, [0, 0, 0], { material: timber });
    const jib = new THREE.Group(); jib.position.y = 15; g.add(jib);
    const L = Math.abs(bx - s * 13.5);
    const j = kit.rod(jib, [0, 0, 0], [-s * L, 3, 0], 0.45, 0, { material: timber });
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.4, 12), kit.mat(0x6e5236)); wheel.rotation.x = Math.PI / 2; wheel.position.set(-s * L, 3, 0); jib.add(wheel);
    const tw = new THREE.Group(); tw.position.set(s * 5, 3.6, 0); g.add(tw);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 6, 18), timber); tw.add(ring);
    for (let k = 0; k < 4; k++) { const sp = kit.box(tw, [0.2, 6.4, 0.2], 0x6e5236, [0, 0, 0], { center: true }); sp.rotation.z = k * Math.PI / 4; }
    const walker = kit.person(g, [s * 5, 0.5, 0], 1.0);
    const rope = kit.rod(scene, [0, 0, 0], [0, -1, 0], 0.09, 0x3a2f25);
    g.visible = false; rope.visible = false;
    return { g, jib, wheel, tw, walker, rope, tip: new THREE.Vector3(s * 13.5, height(bx, bz) + 18, bz), s };
  });
  const hoist = [0, 1, 2, 3].map(n => { const m = kit.box(scene, [1.6, 1.0, 1.2], STONE[n], [0, 0, 0], { center: true }); m.visible = false; return m; });

  // labels
  const dim120 = kit.rod(scene, [0, FLOOR, 0], [0, 0, 0], 0.7, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 }); dim120.visible = false;
  const lbl120 = kit.label(scene, '120 m', [0, 0, 0], 12); lbl120.visible = false;
  const dim66 = kit.rod(scene, [-aWall(0), 1.2, 2], [aWall(0), 1.2, 2], 0.6, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 }); dim66.visible = false;
  const ends66 = [-1, 1].map(s => { const m = kit.box(scene, [0.8, 5, 0.8], 0xffd84a, [s * aWall(0), -1.3, 2], { emissive: 0xffb400, emissiveIntensity: 0.6 }); m.visible = false; return m; });
  const lbl66 = kit.label(scene, '66 m', [0, 0, 0], 9); lbl66.visible = false;
  const lbl60 = kit.label(scene, '≈ 60 m²', [0, 0, 0], 3.2); lbl60.visible = false;
  const lbl98 = kit.label(scene, '98 m', [0, 0, 0], 9); lbl98.visible = false;
  const lbl34 = kit.label(scene, '34+ YEARS', [0, 0, 0], 6, { color: '#ffd84a' }); lbl34.visible = false;
  const lblOld = kit.label(scene, 'OLD TOWN', [0, 0, 0], 7); lblOld.visible = false;
  const lblNew = kit.label(scene, 'NEW TOWN', [0, 0, 0], 7); lblNew.visible = false;
  const title = kit.label(scene, 'PUENTE NUEVO', [0, 0, 0], 17); title.visible = false;
  const sub = kit.label(scene, 'Ronda · Spain · 1793', [0, 0, 0], 8); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const bubTicket = kit.bubble(scene, 'Ticket, please!', [0, 0, 0], 1.3); bubTicket.visible = false;
  const gusF = kit.pigeon(scene, 1.6); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.95); bubNext.visible = false;
  // modern traffic for "today"
  const traffic = [];
  for (let n = 0; n < 12; n++) { const g = kit.car(scene, [0, 0, 0], P.cars[(n * 2) % P.cars.length], 0); g.visible = false; traffic.push({ g, x0: n * 23, v: n % 2 ? -11 : 11 }); }
  const deckPeople = [];
  for (let n = 0; n < 14; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; deckPeople.push({ p, x0: n * 9.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3), z: (n % 2 ? 1 : -1) * (5.6 + (n % 3) * 0.3) }); }

  // ---------------- build progress ----------------
  const KB = [[T0(6) + 0.6, SHELF - 1.5], [T1(6), -93], [T0(7), -92], [T1(7) + 0.1, -64], [T1(10), -44], [T1(11), -36], [T0(12) + 0.3, -36], [T1(12), -17], [T0(13), -17], [T0(14) + 1.2, -3.5], [T0(17) + 0.2, -3.5], [T0(17) + 1.6, -1.5]];
  const buildY = t => { if (t < KB[0][0]) return -200; for (let i = 1; i < KB.length; i++) if (t < KB[i][0]) return lerp(KB[i - 1][1], KB[i][1], (t - KB[i - 1][0]) / (KB[i][0] - KB[i - 1][0])); return KB[KB.length - 1][1]; };
  const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V0 = new THREE.Vector3(), S0 = new THREE.Vector3();
  // the block each derrick is hoisting
  const hoistPos = (t, n) => {
    const d = derricks[n % 2], period = 3.6, ph = ((t - T0(8) + n * 0.9) % period + period) % period / period;
    const top = Math.max(buildY(t) + 1.5, -90), bot = QY + 0.6, x = d.s * 13.5;
    const y = ph < 0.8 ? lerp(bot, top, ease.inOut(ph / 0.8)) : top;
    return new THREE.Vector3(x, y, ph < 0.8 ? lerp(QZ - 6, 12, ease.inOut(ph / 0.8)) : lerp(12, 7, (ph - 0.8) / 0.2));
  };

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, -50, z); sun.position.set(x + 150, sun.position.y, z + 170); };
  on(t => {
    focusSun(t < T0(2) ? 0 : 0, t >= T0(1) && t < T0(2) || (t >= T0(8) && t < T0(9)) ? ZR : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // town life
    crowds.flat().forEach((p, n) => { const a = t * (0.5 + (n % 5) * 0.12) + n; p.position.set(p.userData.p0.x + Math.sin(a) * 3, Math.abs(Math.sin(t * 8 + n)) * 0.1, p.userData.p0.z + Math.cos(a * 0.8) * 3); });
    const deckOpen = t >= wJoins - 0.2;
    carts.forEach((c, n) => {
      let x;
      if (!deckOpen) { const u = ((c.x0 + t * 4.5) % 180) / 180; x = c.s * (95 + 160 * Math.abs(u * 2 - 1)); c.c.rotation.y = (u < 0.5) === (c.s > 0) ? 0 : Math.PI; }
      else { const v = c.s > 0 ? -4.5 : 4.5; x = -150 + (((c.x0 * 3 + v * (t - wJoins) + (c.s > 0 ? 300 : 0)) % 300) + 300) % 300; c.c.rotation.y = v > 0 ? 0 : Math.PI; }
      c.c.position.set(x, Math.abs(x) < XD ? 0.05 : height(x, c.z) + 0.1, c.z); c.c.userData.walk(t + n, true);
    });

    // S0 hook dimension
    const dOn = t >= 1.2 && t < T0(1);
    dim120.visible = dOn; if (dOn) kit.growRod(dim120, prog(t, 1.2, 1.4, ease.out));
    lbl120.position.set(0, -18, 2); vis(lbl120, t, w120 - 0.1, T0(1)); if (lbl120.visible) pop(lbl120, t, w120 - 0.1);

    // S1 old route: trace + walkers + mules (route people stay for S8)
    const routeOn = t >= T0(1) && t < T0(10);
    const tk = prog(t, T0(1) + 0.2, D(1) - 0.4, ease.linear);
    trace.forEach((m, i) => { const on2 = t >= T0(1) && t < T0(2) && i < tk * trace.length; m.visible = on2; });
    walkers.forEach((w, n) => { w.p.visible = routeOn; if (!routeOn) return; const f = ((w.f0 + w.v * (t - T0(1))) % 1 + 1) % 1; const p = routeAt(f); w.p.position.copy(p); w.p.position.y += Math.abs(Math.sin(t * 7 + n)) * 0.08 - 0.3; });
    routeMules.forEach((r, n) => {
      r.m.visible = routeOn; if (!routeOn) return;
      const f = r.f0 + 0.006 * (t - T0(1)), p = routeAt(f), q = routeAt(f + 0.003);
      r.m.position.copy(p).add(new THREE.Vector3(0, -0.3, 0)); r.m.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x); r.m.userData.walk(t, true);
    });
    { const mp = routeMules[0].m.position; lblSlow.position.set(mp.x, mp.y + 3.0, mp.z); }
    vis(lblSlow, t, wForever - 0.2, T0(9)); if (lblSlow.visible) pop(lblSlow, t, wForever - 0.2);

    // S2-S4 failed arch: grows from both rims, cracks, falls
    const faOn = t >= T0(2) && t < T0(5);
    const grow = prog(t, T0(2) + 0.05, D(2) - 0.4, ease.linear);
    const fallT = T0(4) + 0.9;
    faMat.emissiveIntensity = t >= T0(3) && t < fallT ? 0.35 + 0.3 * Math.sin(t * 30) : 0;
    crack.visible = t >= T0(3) + 0.15 && t < fallT;
    faSegs.forEach(f => {
      const order = (NF / 2 - f.d - 0.5) / (NF / 2);
      f.m.visible = faOn && grow > order + 0.001 * 0;
      if (!f.m.visible) return;
      f.m.position.copy(f.p0); f.m.rotation.set(0, 0, f.r0);
      if (t >= T0(3) && t < fallT) { f.m.position.x += Math.sin(t * 40 + f.i) * 0.06; f.m.position.y -= 0.25 * prog(t, T0(3), 1.2) * (1 - f.d / 9); }
      const tt = t - (fallT + f.d * 0.07);
      if (tt > 0) {
        const y = f.p0.y - 30 * tt * tt;
        const tl = Math.min(tt, Math.sqrt((f.p0.y - FLOOR - 1) / 30));
        f.m.position.set(f.p0.x * (1 - 0.05 * tl) + f.side * tl * 1.5, Math.max(FLOOR + 0.6, y), f.p0.z + (f.i % 3 - 1) * tl * 2.5);
        f.m.rotation.set(tl * (f.i % 2 ? 1.2 : -0.9), tl * 0.5, f.r0 + tl * f.side * 1.4);
      }
    });
    splashes.forEach((m, n) => { const ts = fallT + 2.0 + n * 0.08, k = (t - ts) / 0.9; m.visible = t >= ts && k < 1 && t < T0(5); if (m.visible) { m.position.set(xc(0) + (n - 5) * 1.6, FLOOR + 1 + k * 6, (n % 3 - 1) * 2.5); m.scale.set(1 + k * 2, 1 + k * 4, 1 + k * 2); } });

    // S6+ the bridge rises course by course
    const by = buildY(t);
    blocks.forEach((b, i) => {
      const k = clamp((by - b.thr) / 1.3);
      if (k <= 0) { S0.set(0, 0, 0); V0.set(b.x, b.y0, 0); }
      else { const e = ease.out(k); S0.set(b.len - 0.1, 1.9 * (0.5 + 0.5 * e), 2 * BZ); V0.set(b.x, b.y0 + 1 + (1 - e) * 2.2, 0); }
      M4.compose(V0, Q0, S0); blockMesh.setMatrixAt(i, M4);
    });
    blockMesh.instanceMatrix.needsUpdate = true;
    rings.forEach(r => { const k = clamp((by - r.thr) / 1.2); r.m.visible = k > 0.01; if (r.m.visible) r.m.scale.setScalar(0.4 + 0.6 * ease.back(k)); });
    ringMats[0].emissiveIntensity = t >= wSmall - 0.1 && t < T0(13) ? 0.55 + 0.35 * Math.sin((t - wSmall) * 6) : 0;
    ringMats[1].emissiveIntensity = t >= wTall - 0.1 && t < T0(13) ? 0.55 + 0.35 * Math.sin((t - wTall) * 6) : 0;
    shell.forEach(s => { const k = clamp((by - s.thr) / 1.2); s.m.visible = k > 0.01; });
    const chamberOn = by > -15; chamber.visible = by > -16.5;
    [...panels, ...visitors].forEach(o => (o.visible = chamberOn));
    // S14-S15 cutaway: the front wall slides out and fades, comes back for S16
    const cut = t >= T0(14) && t < T0(16) + 0.2 ? prog(t, T0(14) + 0.25, 0.9) * (1 - prog(t, T0(16) - 0.5, 0.6)) : 0;
    front.position.set(0, cut * 4, cut * 7); frontMat.opacity = 1 - cut; frontMat2.opacity = 1 - cut; frontMat.depthWrite = cut < 0.5;
    front.visible = cut < 0.9;
    visitors.forEach((p, n) => { p.position.x = p.userData.x0 + Math.sin(t * 0.8 + n * 2) * 1.3; p.position.y = -13.95 + Math.abs(Math.sin(t * 6 + n)) * 0.06; });
    lbl60.position.set(0, -1.4, 9); vis(lbl60, t, w60 - 0.1, T0(15)); if (lbl60.visible) pop(lbl60, t, w60 - 0.1);

    // construction kit visible while building
    const building = t >= T0(6) && t < T0(17);
    quarry.visible = t >= T0(6) && t < T0(17);
    qWorkers.concat(qWorkers2).forEach((p, n) => { p.position.y = p.userData.y0 + Math.abs(Math.sin(t * 7 + n * 1.3)) * 0.35; p.rotation.y = Math.sin(t * 2 + n) * 0.6; });
    derricks.forEach((d, n) => {
      d.g.visible = building && t >= T0(8) - 0.01;
      d.rope.visible = d.g.visible;
      d.wheel.rotation.y = 0; d.wheel.rotation.z = t * 3 * d.s;
      d.tw.rotation.z = t * 1.3 * d.s;
      d.walker.position.y = 0.5 + Math.abs(Math.sin(t * 6)) * 0.12;
      if (d.g.visible) { const hp = hoistPos(t, n); setRod(d.rope, [d.tip.x, d.tip.y + 3, d.tip.z], [hp.x, hp.y + 0.5, hp.z]); }
    });
    hoist.forEach((m, n) => { m.visible = building && t >= T0(8) && n < 2; if (m.visible) { m.position.copy(hoistPos(t, n)); m.rotation.y = Math.sin(t * 1.5 + n) * 0.3; } });

    // S11 66 m
    const d66 = t >= T0(11) + 0.2 && t < T0(12);
    dim66.visible = d66; if (d66) kit.growRod(dim66, prog(t, T0(11) + 0.2, 0.9, ease.out));
    ends66.forEach(e => vis(e, t, T0(11) + 0.2, T0(12)));
    lbl66.position.set(0, 9, 2); vis(lbl66, t, w66 - 0.1, T0(12)); if (lbl66.visible) pop(lbl66, t, w66 - 0.1);

    // S16 Gus at the chamber window
    const gOn = t >= T0(16) && t < T0(17);
    gus.visible = gOn; guard.visible = gOn;
    const sill = new THREE.Vector3(0.2, -12.5, 7.35);
    if (gOn) {
      const k = prog(t, T0(16), 1.6, ease.out);
      gus.position.set(lerp(-26, sill.x, k), sill.y + lerp(9, 0, k) + (k > 0.99 ? 0 : Math.sin(t * 6) * 0.3), lerp(22, sill.z, k));
      const bump = t > wBuy + 0.5 ? prog(t, wBuy + 0.5, 0.5, ease.out) : 0;
      gus.position.z += bump * 0.7; gus.position.y += bump * 0.6;
      gus.rotation.y = k < 0.99 ? -0.6 : -Math.PI / 2 + 0.5 + Math.sin(t * 2.5) * 0.2 + bump * 1.5; gus.userData.flap(t, k < 0.99 || bump > 0);
      guard.position.set(-0.6, -12.5, 5.6 + prog(t, T0(16) + 1.2, 0.6) * 0.8);
    }
    bubTicket.position.set(-1.9, -10.0, 7.6); vis(bubTicket, t, wBuy, T0(17)); if (bubTicket.visible) pop(bubTicket, t, wBuy);

    // S17 deck closes, town to town
    deck.visible = t >= T0(17) + 1.0;
    if (deck.visible) { const k = prog(t, T0(17) + 1.0, wJoins - T0(17) - 1.0, ease.inOut); deck.scale.set(Math.max(0.02, k), 1, 1); }
    deckPeople.forEach((d, n) => { d.p.visible = t >= wJoins; if (!d.p.visible) return; const x = -60 + (((d.x0 + d.v * (t - wJoins) * 2.2) % 120) + 120) % 120; d.p.position.set(x, Math.abs(x) < XD ? 0.08 : height(x, d.z), d.z); });
    lbl34.position.set(0, 16, 0); vis(lbl34, t, w34 - 0.1, wJoins); if (lbl34.visible) pop(lbl34, t, w34 - 0.1);
    lblOld.position.set(-55, 30, 0); vis(lblOld, t, wJoins, T0(18)); if (lblOld.visible) pop(lblOld, t, wJoins);
    lblNew.position.set(55, 20, 0); vis(lblNew, t, wJoins + 0.25, T0(18)); if (lblNew.visible) pop(lblNew, t, wJoins + 0.25);
    // S18+ today: cars
    traffic.forEach(c => { const on2 = t >= T0(18); c.g.visible = on2; if (!on2) return; const x = -140 + (((c.x0 + c.v * t) % 280) + 280) % 280; c.g.position.set(x, Math.abs(x) < XD ? 0.05 : height(x, c.v > 0 ? -2.2 : 2.2) + 0.1, c.v > 0 ? -2.2 : 2.2); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    lbl98.position.set(4, -40, 6.5); vis(lbl98, t, w98 - 0.1, T0(19)); if (lbl98.visible) pop(lbl98, t, w98 - 0.1);

    // titles
    title.position.set(0, 46, 0); vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    sub.position.set(0, 22, 0); vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);

    // S20 Gus on the parapet
    const GP = new THREE.Vector3(-8, 1.2, BZ + 0.15);
    gusF.visible = t >= T0(20) - 0.05;
    if (gusF.visible) { const k = prog(t, T0(20) - 0.05, 0.6, ease.out); gusF.position.set(GP.x + lerp(-3, 0, k), GP.y + lerp(2.5, 0, k), GP.z); gusF.rotation.y = finA(clamp((t - T0(20)) / (timing.duration - T0(20)))) - 0.15 + Math.sin(t * 2.5) * 0.1; gusF.userData.flap(t, k < 0.97); }
    { gusF.updateMatrixWorld(true); const a = finA(clamp((t - T0(20)) / (timing.duration - T0(20)))), hp = gusF.localToWorld(new THREE.Vector3(1.0, 1.15, 0)); bubNext.position.set(hp.x + Math.cos(a) * 0.5, hp.y - 0.15, hp.z - Math.sin(a) * 0.5); } vis(bubNext, t, T0(20) + 0.45, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 0.45);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const finA = u => lerp(1.1, -0.1, u);
  // S0 hook: race down the gorge toward the empty gap
  dir.follow(0, (t, u) => {
    const k = t / T0(1), turn = prog(t, 2.2, T0(1) - 2.2, ease.inOut), z = lerp(-270, -75, k);
    return { pos: [lerp(58, 40, k), lerp(17, 12, k), z], look: [lerp(xc(z + 110) - 6, 0, turn), lerp(-38, -45, turn), lerp(z + 110, 0, turn)] };
  });
  // S1: chase the yellow trace along the old route
  dir.follow(T0(1), (t, u) => {
    const tip = routeAt(clamp(prog(t, T0(1) + 0.2, D(1) - 0.4, ease.linear)) * 0.999), cx = xc(ZR);
    return { pos: [cx + (tip.x - cx) * 0.25, lerp(tip.y, -40, 0.5) + 14, ZR + 58 - u * 8], look: [tip.x, tip.y - 2, tip.z] };
  });
  dir.add({ t0: T0(2), from: { pos: [32, 8, 50], look: [12, -12, 0] }, to: { pos: [-16, -2, 34], look: [-6, -12, 0] }, push: 0, drift: 0.15 });
  dir.follow(T0(3), (t, u) => {
    const fall = prog(t, T0(4) + 0.8, T1(4) - T0(4) - 0.6, ease.cruise), sw = prog(t, T0(3), D(3) + 0.8, ease.cruise);
    return { pos: [lerp(16, 7, sw) + fall * 10, lerp(9, 4, sw) - fall * 26, lerp(26, 17, sw) + fall * 30], look: [fall * 4, lerp(-4, -95, fall), 0] };
  });
  dir.follow(T0(5), (t, u) => {
    const dive = prog(t, T0(5), 1.7, ease.inOut), up = prog(t, T0(6) + 0.2, D(6) - 0.1, ease.cruise);
    return { pos: [lerp(12, 8, dive) - up * 10, lerp(-8, -82, dive) - up * 4, lerp(45, 34, dive) - up * 8], look: [lerp(0, -3, dive), lerp(-40, -97, dive) + up * 2, 0] };
  });
  dir.follow(T0(7), (t, u) => { const y = buildY(t); return { pos: [lerp(-6, 8, u), y + 9, lerp(46, 38, u)], look: [lerp(-8, -2, u), y - 4, 0] }; });
  // S8: the mule on the endless path, camera pulls along and away
  dir.follow(T0(8), (t, u) => { const p = routeMules[0].m.position; const r = lerp(5.5, 7.5, u), a = lerp(0.6, 2.7, u); return { pos: [p.x + Math.sin(a) * r, p.y + 3 + r * 0.3, p.z + Math.cos(a) * r], look: [p.x, p.y + 1, p.z] }; });
  // S9-S10: quarry, then ride up with a hoisted block
  dir.follow(T0(9), (t, u) => {
    const hp = hoistPos(t, 0), ride = prog(t, T0(10) + 0.3, 1.4);
    const sl = prog(t, T0(9), 1.3, ease.linear), q = [lerp(3, -8, sl), QY + 4 - sl * 1.2, lerp(42, 36, sl)], c = [hp.x + 13, hp.y + 4, hp.z + 25];
    return { pos: q.map((v, i) => lerp(v, c[i], ride)), look: [lerp(QX, hp.x, ride), lerp(QY + 0.5, hp.y, ride), lerp(QZ, hp.z, ride)] };
  });
  dir.add({ t0: T0(11), from: { pos: [-28, 16, 78], look: [-3, -12, 0] }, to: { pos: [24, 12, 66], look: [3, -14, 0] }, push: 0, drift: 0.1 });
  dir.add({ t0: T0(12), orbit: { center: [0, -52, 0], radius: 72, radius2: 54, height: -8, height2: 6, a0: 0.42, a1: -0.38, lookY: 0 }, push: 0, drift: 0 });
  dir.follow(T0(13), (t, u) => { const k = prog(t, T0(13), 1.2, ease.inOut), s = prog(t, T0(14) + 0.2, D(14) - 0.1, ease.cruise); return { pos: [lerp(8, 10 - s * 20, k), lerp(-38, -10, k), lerp(36, 24 - s * 7, k)], look: [lerp(0, 3 - s * 6, k), lerp(-30, -11.5, k), 0] }; });
  dir.add({ t0: T0(15), from: { pos: [-8.5, -9.8, 10.5], look: [-6, -12.2, -1] }, to: { pos: [8.5, -10.8, 9.8], look: [6, -12.4, -1] }, ease: ease.linear, push: 0, drift: 0 });
  dir.follow(T0(16), (t, u) => {
    const g = gus.position, k = prog(t, T0(16), 1.8, ease.inOut);
    return { pos: [lerp(g.x + 7, 16 - u * 14, k), lerp(g.y + 2, -7 - u * 2.5, k), lerp(g.z + 11, 18 - u * 4, k)], look: [lerp(g.x, -1.5, k), lerp(g.y, -11.3, k), lerp(g.z, 6.5, k)] };
  });
  dir.add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 50, radius2: 36, height: 24, height2: 14, a0: 1.0, a1: -0.1, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 });
  // S18 vertigo: out over the parapet, looking straight down, slow spin
  dir.follow(T0(18), (t, u) => {
    const k = ease.inOut(clamp(u * 1.5)), a = -0.25 + 0.7 * u;
    return { pos: [4, lerp(5, 7, k), lerp(9.5, 15.5, k)], look: [4 + 0.6 * k, lerp(-40, -118, k), lerp(26, 16.2, k)], up: [Math.sin(a) * k, 1 - k, -Math.cos(a) * k] };
  });
  dir.add({ t0: T0(19), from: { pos: [36, -74, 235], look: [0, -40, 0] }, to: { pos: [10, -54, 168], look: [0, -36, 0] }, push: 0, drift: 0.16 });
  dir.follow(T0(20), (t, u) => {
    const g = new THREE.Vector3(-8, 1.2 + 1.2, BZ + 0.15), a = finA(u), r = lerp(14.5, 12.5, u);
    return { pos: [g.x + Math.sin(a) * r, g.y + 0.38 * r, g.z + Math.cos(a) * r], look: [g.x, g.y + 0.218 * r, g.z] };
  });
  dir.punch([w120, T0(3), T0(5), T0(9), w66, wTall, w60, wTicket, w34, w98, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w120, wForever - 0.2, w66, w60, wBuy, w34, wJoins, w98, T0(19) + 0.5, T0(20) + 0.45].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.9, type: 'thud' }, { t: T0(4) + 2.9, type: 'thud' }, { t: T1(7) - 0.2, type: 'thud' }, { t: wJoins, type: 'ding' }, { t: wTall, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity checks: camera never inside rock or stone; overlays out of the caption band ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [], band = [], gusLog = [];
    const inBridge = (c, t) => {
      const by = buildY(t);
      if (Math.abs(c.z) < BZ + 1.2 && c.y > SHELF - 1 && c.y < Math.min(by, -2) + 1 && Math.abs(c.x) < xLim(c.y) && openAt(c.x, c.y) !== 1) return 'bridge';
      if (t >= T0(17) + 1 && Math.abs(c.z) < BZ + 1.2 && Math.abs(c.x) < XD && c.y > -3.5 && c.y < 1.6) return 'deck';
      if (t >= T0(2) && t < T0(4) + 0.9) { const r = Math.hypot(c.x, c.y - FA.cy); if (Math.abs(c.z) < 6 && r > FA.R - 1 && r < FA.R + 4 && Math.abs(Math.atan2(c.x, c.y - FA.cy)) < FA.th) return 'old arch'; }
      return '';
    };
    const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
    const v = new THREE.Vector3();
    for (let t = 0; t < timing.duration; t += 0.1) {
      update(t); dir.apply(t); camera.updateMatrixWorld(); const c = camera.position;
      let why = c.y < height(c.x, c.z) + 1.5 ? 'terrain' : inBridge(c, t);
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
      const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const spans = [];
      for (const o of sprites) {
        let vis2 = o.visible; for (let p = o.parent; p && vis2; p = p.parent) vis2 = p.visible; if (!vis2 || o.scale.x < 0.01) continue;
        o.updateMatrixWorld(); const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), h = o.scale.y, w = o.scale.x;
        const ys = [], xs = [];
        for (const [sx, sy] of [[-o.center.x, -o.center.y], [1 - o.center.x, 1 - o.center.y]]) { v.copy(wp).addScaledVector(R, sx * w).addScaledVector(U, sy * h).project(camera); ys.push((1 - v.y) / 2); xs.push((v.x + 1) / 2); }
        const y0 = Math.min(...ys), y1 = Math.max(...ys);
        if (y1 > 0.42 && y0 < 0.58) band.push(`${t.toFixed(1)}:${o.material.map.image.width}px[${y0.toFixed(2)}-${y1.toFixed(2)}]`);
        spans.push([y0, y1]);
      }
      if (t >= T0(20)) { gusF.updateMatrixWorld(true); const cs = [[1.1, 1.17, 0], [-1.05, 0.62, 0], [0, 0, 0], [0.68, 1.47, 0], [0, 0.6, 0.45], [0, 0.6, -0.45]].map(q => gusF.localToWorld(new THREE.Vector3(...q)).project(camera)); const xs = cs.map(p => (p.x + 1) / 2), ys = cs.map(p => (1 - p.y) / 2); gusLog.push(`${t.toFixed(1)}:w${(Math.max(...xs) - Math.min(...xs)).toFixed(2)} y${Math.min(...ys).toFixed(2)}-${Math.max(...ys).toFixed(2)} cam${c.distanceTo(gusF.position).toFixed(1)}`); }
    }
    if (bad.length) console.error('puente: camera inside geometry at ' + bad.join(' '));
    if (band.length) console.error('puente: overlay in caption band at ' + band.join(' '));
    console.error('puente: gus final ' + gusLog.filter((_, i) => i % 4 === 0).join(' '));
  }
  console.error(`puente: ${NB} blocks, ${hl.length} houses, ${tl.length} trees, route ${RL.toFixed(0)} m`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

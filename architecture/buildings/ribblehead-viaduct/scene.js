// Ribblehead Viaduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The line runs along X across a boggy moor; the viaduct spans x = -200..200 at z = 0,
// 24 arches on 23 piers, rail level DECK = 32 m above the moor. King piers are piers 6, 12 and 18.
// South is +z (the camera side for most shots). A cross-section "trench" diorama sits far away at DX.
import { withFollow, placeHud, checkLabels, terrain, inst, setInst } from './lib.js';
const LABELCHECK = false, CAMCHECK = false, ENDCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after && re.test(w.w)); return w ? w.s : fb; };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  scene.fog.near = 380; scene.fog.far = 1800;
  camera.far = 4000; camera.updateProjectionMatrix();

  // ---------------- dimensions ----------------
  const DECK = 32, DTOP = 31.6, SPRING = 22.6, DW = 8.4, NSP = 24, LV = 400, PITCH = LV / NSP, X0 = -LV / 2;
  const KING = [6, 12, 18], WT = 3.0, WK = 5.6;
  const pierX = i => X0 + i * PITCH;
  const wTop = i => (i === 0 || i === NSP) ? 0 : KING.includes(i) ? WK : WT;
  const PZ = DW / 2 - 0.25, PTOP = DTOP + 1.2;   // parapet centre z and top y

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.031 + z * 0.017) * 1.1 + Math.sin(x * 0.013 - z * 0.029) * 1.6 + Math.sin(x * 0.071 + z * 0.053) * 0.45;
  const mtn = (x, z, cx, cz, rx, rz, h, flat = 1) => { const d = Math.hypot((x - cx) / rx, (z - cz) / rz); return h * Math.min(flat, Math.pow(clamp(1 - d), 0.85)) / flat; };
  function H(x, z) {
    const ax = Math.abs(x), az = Math.abs(z);
    let y = nz(x, z) * 0.8;
    y += 31.2 * smooth(150, 228, ax) * (1 - smooth(60, 260, az));
    y += 20 * smooth(280, 760, Math.hypot(x * 0.8, z));
    y += mtn(x, z, -250, -1050, 760, 300, 300, 0.75) + mtn(x, z, -1000, 700, 400, 400, 290, 0.55) + mtn(x, z, 760, 950, 360, 300, 220, 0.7) + mtn(x, z, 650, -820, 460, 320, 170, 0.8);
    if (ax > 196) { const w = smooth(196, 214, ax) * (1 - smooth(6, 18, az)); y = lerp(y, DECK - 0.8, w); }
    return y;
  }
  const colorFn = (c, y, sl, x, z) => {
    const h = (Math.floor(x / 23) * 7 + Math.floor(z / 19) * 3) % 5;
    if (y > 160) c.set(sl > 0.5 ? 0x9a978e : 0x8f8a6e);
    else if (sl > 0.9) c.set(0x9d9a91);                                     // limestone scars
    else if (sl > 0.45) c.set(h % 2 ? 0x8a8a5a : 0x7f8450);
    else c.set([0x8f9a5a, 0x7d8a4c, 0x96935c, 0x6f6a42, 0x88955a][h]);       // moor grass, rush, peat hags
  };
  terrain(scene, [-1300, -1300, 1300, 1300], 9, H, colorFn);

  // bog pools, heather, rushes, stone walls, limestone boulders
  const rB = rng(5);
  const nearLine = (x, z, pad) => Math.abs(z) < pad && Math.abs(x) < 230;
  { const pools = [];
    for (let i = 0; i < 260; i++) { const x = -420 + rB() * 840, z = -300 + rB() * 700; if (nearLine(x, z, 14) || H(x, z) > 6) continue; const s = 2 + rB() * 7; pools.push({ p: [x, H(x, z) + 0.06, z], s: [s, 0.05, s * (0.5 + rB() * 0.6)], r: rB() * 3 }); }
    inst(scene, kit.mat(0x6a8fa0, { roughness: 0.25, metalness: 0.15 }), pools, new THREE.CylinderGeometry(1, 1, 1, 10), false); }
  const heath = [], rush = [];
  const addHeath = (x, z, s) => { if (Math.abs(z - (120 + Math.sin(x * 0.005) * 18)) < 5.5) return; const y = H(x, z); heath.push({ p: [x, y + 0.15 * s, z], s: [s * 1.1, s * 0.55, s], r: rB() * 3, c: [0x6b4f5e, 0x7a5a64, 0x5d6a3a, 0x8a7a4a, 0x6a5a3e][Math.floor(rB() * 5)] }); };
  for (let i = 0; i < 16000; i++) { const x = -600 + rB() * 1200, z = -500 + rB() * 1000; if (nearLine(x, z, 7)) continue; addHeath(x, z, 0.5 + rB() * 0.8); }
  // dense corridor for the hook run (x ~ -30..30, z 120..360) and the hero foreground
  for (let i = 0; i < 11000; i++) { const x = -45 + rB() * 90, z = 100 + rB() * 280; addHeath(x, z, 0.3 + rB() * 0.5); }
  for (let i = 0; i < 4000; i++) { const x = -130 + rB() * 150, z = 38 + rB() * 26; addHeath(x, z, 0.3 + rB() * 0.5); }
  for (let i = 0; i < 2500; i++) { const x = 10 + rB() * 50, z = 46 + rB() * 30; addHeath(x, z, 0.3 + rB() * 0.45); }
  for (let i = 0; i < 7000; i++) { const x = -500 + rB() * 1000, z = -300 + rB() * 700; if (nearLine(x, z, 7)) continue; const y = H(x, z); rush.push({ p: [x, y + 0.45, z], s: [0.35, 0.9 + rB() * 0.6, 0.35], r: rB() * 3, c: rB() > 0.5 ? 0xa8a45a : 0x8f9a4e }); }
  for (let i = 0; i < 3000; i++) { const x = -40 + rB() * 80, z = 110 + rB() * 260; const y = H(x, z); rush.push({ p: [x, y + 0.45, z], s: [0.35, 0.9 + rB() * 0.6, 0.35], r: rB() * 3, c: rB() > 0.5 ? 0xa8a45a : 0x8f9a4e }); }
  inst(scene, kit.mat(0xffffff), heath, new THREE.IcosahedronGeometry(1, 0));
  inst(scene, kit.mat(0xffffff), rush, new THREE.ConeGeometry(1, 1, 5), false);
  { const walls = [], rW = rng(9);
    const wallLine = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 1.6); for (let k = 0; k < n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz, k / n); if (nearLine(x, z, 8)) continue; const y = H(x, z); walls.push({ p: [x, y + 0.6, z], s: [1.7, 1.3 + rW() * 0.2, 0.8], r: Math.atan2(-(bz - az), bx - ax) + (rW() - 0.5) * 0.08, c: [0xb8b4aa, 0xa7a39a, 0xc4c0b5][k % 3] }); } };
    wallLine(-600, 70, 600, 95); wallLine(-80, 95, -140, 420); wallLine(60, 95, 120, 400); wallLine(-600, -80, 600, -60); wallLine(-260, -60, -300, -400); wallLine(220, -60, 260, -420); wallLine(-500, 260, 400, 300);
    inst(scene, kit.mat(0xffffff), walls, boxG); }
  { const rocks = [], rR = rng(14);
    for (let i = 0; i < 500; i++) { const x = -500 + rR() * 1000, z = -400 + rR() * 800; if (nearLine(x, z, 10) || Math.hypot(x - 34, z - 46) < 16) continue; const s = 0.5 + rR() * 1.6; rocks.push({ p: [x, H(x, z), z], s: [s * 1.4, s * 0.6, s], r: rR() * 3, c: [0xc9c5ba, 0xb7b3a8][i % 2] }); }
    inst(scene, kit.mat(0xffffff), rocks, new THREE.DodecahedronGeometry(1, 0)); }

  // road with cars, farm, station house, walkers
  const roadZ = x => 120 + Math.sin(x * 0.005) * 18;
  { const roadM = kit.mat(0x6d6f73); for (let x = -1100; x < 1100; x += 8) { const z = roadZ(x), y = H(x, z); const m = kit.box(scene, [8.4, 0.3, 6], 0, [x, y - 0.1, z], { material: roadM }); m.castShadow = false; m.rotation.y = -Math.atan(0.005 * 18 * Math.cos(x * 0.005)); } }
  const cars = []; for (let i = 0; i < 9; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), x0: -1000 + i * 230, v: i % 2 ? 13 : -11, lane: i % 2 ? 1.4 : -1.4 });
  on(t => cars.forEach(o => { const x = -1000 + (((o.x0 + 1000) + o.v * t) % 2000 + 2000) % 2000, z = roadZ(x) + o.lane; o.c.position.set(x, H(x, z) + 0.1, z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  const stoneHouse = (x, z, w, d, h, r = 0) => { const g = new THREE.Group(); g.position.set(x, H(x, z) - 0.3, z); g.rotation.y = r; scene.add(g); kit.box(g, [w, h, d], 0xb5ae9f, [0, 0, 0]); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1), kit.mat(0x4e5458)); rf.rotation.y = Math.PI / 4; rf.scale.set(w * 0.74, 3.2, d * 0.74); rf.position.y = h + 1.6; rf.castShadow = true; g.add(rf); for (let k = -1; k <= 1; k += 2) kit.box(g, [1.0, 1.2, 0.1], 0x2d3a46, [k * w * 0.25, h * 0.45, d / 2 + 0.02]); kit.box(g, [0.8, 1.4, 0.6], 0x9a948a, [w * 0.4, h + 0.4, 0]); return g; };
  stoneHouse(-150, 150, 14, 8, 6); stoneHouse(-130, 162, 9, 7, 5, 0.3); stoneHouse(265, -26, 16, 7, 6); stoneHouse(245, 135, 18, 9, 7, -0.1); stoneHouse(-420, -40, 12, 8, 5, 0.6); stoneHouse(380, 220, 12, 7, 5);
  const walkers = []; { const rP = rng(41); for (let k = 0; k < 16; k++) { const p = kit.person(scene, [0, 0, 0], 1); walkers.push({ p, x0: -150 + rP() * 300, z: 26 + rP() * 30, v: (rP() > 0.5 ? 1 : -1) * (1.1 + rP() * 0.5) }); } }
  on(t => walkers.forEach((o, k) => { const x = -160 + (((o.x0 + 160) + o.v * t) % 320 + 320) % 320; o.p.position.set(x, H(x, o.z) + Math.abs(Math.sin(t * 6 + k)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; o.p.visible = !(t >= T0(14) && t < T0(16)) && !(t >= T0(18) - 0.2 && Math.abs(x - 34) < 20); }));

  // ---------------- track ----------------
  const TZ = [2.0, -2.0];
  const trackV = new THREE.Group(); scene.add(trackV);
  { const rails = [], sls = [], beds = [];
    for (let x = -1300; x < 1300; x += 2) {
      const onV = Math.abs(x) < 200;
      for (const tz of TZ) { for (const k of [-0.72, 0.72]) rails.push({ p: [x + 1, DECK + 0.2, tz + k], s: [2.02, 0.15, 0.12] }); sls.push({ p: [x + 1, DECK + 0.06, tz], s: [0.3, 0.14, 2.4] }); }
      if (!onV) beds.push({ p: [x + 1, DECK - 0.55, 0], s: [2.05, 0.9, 8.6] });
    }
    const split = (l) => [l.filter(o => Math.abs(o.p[0]) >= 200), l.filter(o => Math.abs(o.p[0]) < 200)];
    const [rO, rI] = split(rails), [sO, sI] = split(sls);
    const railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), slM = kit.mat(0x5e4f42);
    inst(scene, railM, rO, boxG, false); inst(scene, slM, sO, boxG); inst(scene, kit.mat(0xa39886), beds, boxG);
    inst(trackV, railM, rI, boxG, false); inst(trackV, slM, sI, boxG);
    kit.box(trackV, [400, 0.3, DW - 1.2], 0xa39886, [0, DTOP - 0.2, 0]); }

  // ---------------- the viaduct ----------------
  const stoneM = kit.mat(0x8c877d, { unique: true }), stoneM2 = kit.mat(0x96907f, { unique: true }), ringM = kit.mat(0xb7ad99, { unique: true }), brickM = kit.mat(0x9c5a44, { unique: true }), capM = kit.mat(0xa59d8c, { unique: true });
  const kingM = kit.mat(0x8f897d, { unique: true });
  const wetC = new THREE.Color(0x55524c), baseC = new Map([[stoneM, stoneM.color.clone()], [stoneM2, stoneM2.color.clone()], [kingM, kingM.color.clone()], [ringM, ringM.color.clone()]]);
  const spans = [];
  for (let j = 0; j < NSP; j++) {
    const x0 = pierX(j), x1 = pierX(j + 1), xL = x0 + wTop(j) / 2, xR = x1 - wTop(j + 1) / 2, xc = (xL + xR) / 2, r = (xR - xL) / 2;
    const g = new THREE.Group(); g.position.set(xc, SPRING, 0); scene.add(g);
    const top = DTOP - SPRING;
    const sh = new THREE.Shape(); sh.moveTo(x0 - xc, 0); sh.lineTo(-r - 0.3, 0); sh.absarc(0, 0, r + 0.3, Math.PI, 0, true); sh.lineTo(x1 - xc, 0); sh.lineTo(x1 - xc, top); sh.lineTo(x0 - xc, top); sh.lineTo(x0 - xc, 0);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: DW - 0.4, bevelEnabled: false, curveSegments: 18 }); wg.translate(0, 0, -(DW - 0.4) / 2);
    const wall = new THREE.Mesh(wg, j % 2 ? stoneM : stoneM2); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    const ringShape = (a, b) => { const s = new THREE.Shape(); s.absarc(0, 0, b, 0, Math.PI, false); s.lineTo(-a, 0); s.absarc(0, 0, a, Math.PI, 0, true); s.lineTo(b, 0); return s; };
    const bg = new THREE.ExtrudeGeometry(ringShape(r, r + 0.32), { depth: DW - 0.45, bevelEnabled: false, curveSegments: 18 }); bg.translate(0, 0, -(DW - 0.45) / 2);
    const brick = new THREE.Mesh(bg, brickM); brick.receiveShadow = true; g.add(brick);
    const vg = new THREE.ExtrudeGeometry(ringShape(r + 0.3, r + 1.15), { depth: DW - 0.15, bevelEnabled: false, curveSegments: 18 }); vg.translate(0, 0, -(DW - 0.15) / 2);
    const ring = new THREE.Mesh(vg, ringM); ring.castShadow = true; g.add(ring);
    const cap = kit.box(g, [x1 - x0 + 0.1, 0.4, DW + 0.3], 0, [(x0 + x1) / 2 - xc, top - 0.4, 0], { material: capM });
    const par = [-1, 1].map(s => kit.box(g, [x1 - x0 + 0.05, 1.2, 0.5], 0, [(x0 + x1) / 2 - xc, top, s * PZ], { material: capM }));
    spans.push({ j, g, wall, brick, ring, cap, par, xc, r, x0, x1 });
  }
  // tapered piers: unit box with the top narrower than the base
  const taper = (wB, dB, wT2, dT, h) => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const top = p.getY(k) > 0.5; p.setX(k, p.getX(k) * (top ? wT2 : wB)); p.setZ(k, p.getZ(k) * (top ? dT : dB)); p.setY(k, p.getY(k) * h); } g.computeVertexNormals(); return g; };
  const piers = [];
  for (let i = 1; i < NSP; i++) {
    const x = pierX(i), gy = H(x, 0), king = KING.includes(i), h = SPRING - gy + 3;
    const g = new THREE.Group(); g.position.set(x, gy - 3, 0); scene.add(g);
    const wT2 = king ? WK : WT, wB = king ? 7.9 : 4.0;
    const body = new THREE.Mesh(taper(wB, DW + 1.4, wT2, DW - 0.3, h), king ? kingM : (i % 2 ? stoneM2 : stoneM)); body.castShadow = body.receiveShadow = true; g.add(body);
    const imp = kit.box(g, [wT2 + 0.5, 0.6, DW + 0.1], 0, [0, h - 0.6, 0], { material: capM });
    piers.push({ i, x, gy, h, g, body, imp, king, wT2 });
  }
  const pierBy = i => piers.find(p => p.i === i);
  const abut = [-1, 1].map(s => kit.box(scene, [16, DTOP + 10, DW + 1.0], 0, [s * (LV / 2 + 8), -10, 0], { material: stoneM2 }));
  // gold markers above the king piers (S9)
  const goldM = kit.mat(0xffc53a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.9 });
  const markers = KING.map(i => { const g = new THREE.Group(); g.position.set(pierX(i), DECK + 7, PZ + 2.5); scene.add(g); const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3, 4), goldM); c.rotation.x = Math.PI; g.add(c); g.visible = false; return g; });
  // damp streaks (S14) on the south faces
  const damp = []; { const rD = rng(3); piers.forEach(p => { for (let k = 0; k < 5; k++) damp.push({ i: p.i, x: p.x + (rD() - 0.5) * (p.wT2 - 0.6), z: (DW + 0.6) / 2 + 0.1, w: 0.25 + rD() * 0.4, L: 6 + rD() * 12 }); }); }
  const dampM = new THREE.InstancedMesh(boxG, kit.mat(0x3d3b37, { unique: true }), damp.length); dampM.castShadow = false; dampM.frustumCulled = false; scene.add(dampM);

  // scaffolding on piers 10-14 (S16)
  const scafM = kit.mat(0xc7cbd0, { metalness: 0.4, roughness: 0.5 });
  const scafs = [10, 11, 13, 14].map(i => { const p = pierBy(i), g = new THREE.Group(); g.position.set(p.x, p.gy, 0); scene.add(g); const zf = (DW + 1.4) / 2 + 1.0, hw = 3.4;
    const list = []; for (let y = 0; y <= SPRING - p.gy - 1; y += 2.2) list.push({ p: [0, y, zf], s: [hw * 2, 0.12, 0.12] }, { p: [0, y, zf + 1.2], s: [hw * 2, 0.12, 0.12] }, { p: [0, y + 0.05, zf + 0.6], s: [hw * 2, 0.06, 1.2] });
    for (const x of [-hw, 0, hw]) for (const z of [zf, zf + 1.2]) list.push({ p: [x, (SPRING - p.gy) / 2, z], s: [0.12, SPRING - p.gy, 0.12] });
    inst(g, scafM, list, boxG); g.visible = false; return g; });

  // ---------------- earth bank (S1-S2) ----------------
  const bank = new THREE.Group(); bank.position.set(X0, 0, 0); scene.add(bank);
  { const s = new THREE.Shape(); s.moveTo(-34, -6); s.lineTo(34, -6);
    for (let k = 1; k <= 14; k++) s.lineTo(lerp(34, 4.6, k / 14), lerp(-6, 31.2, k / 14));
    s.lineTo(0, 31.4);
    for (let k = 0; k <= 14; k++) s.lineTo(lerp(-4.6, -34, k / 14), lerp(31.2, -6, k / 14));
    const g0 = new THREE.ExtrudeGeometry(s, { depth: LV, steps: 110, bevelEnabled: false }); g0.rotateY(Math.PI / 2);
    const g = g0.toNonIndexed(), q = g.attributes.position;
    const bump = (x, y, z) => Math.sin(x * 0.9 + z * 0.7) * 0.25 + Math.sin(x * 0.37 - y * 0.8 + z * 1.3) * 0.3;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); if (y > -5.9) q.setY(i, y + bump(x, y, z)); }
    const col = [], c = new THREE.Color(), BR = [0x8b6b4a, 0x7a5c3e, 0x96754f, 0x6f5236, 0x9c8058, 0x7d8a4c];
    for (let i = 0; i < q.count; i += 3) { const cx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, cy = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3; const h = Math.abs(Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453) % 1; c.setHex(BR[Math.min(5, Math.floor(h * (h > 0.93 ? 6 : 5)))]); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); m.castShadow = m.receiveShadow = true; bank.add(m); }
  const bankDeco = new THREE.Group(); scene.add(bankDeco);
  const halfW = y => 34 - (y + 6) * (34 - 4.6) / 37.2, slopeA = Math.atan2(37.2, 34 - 4.6);
  const bankItems = []; { const r = rng(12); for (let x = X0 + 2; x < -X0; x += 5) { for (let y = 2; y < 30; y += 3.2) for (const sg of [-1, 1]) if (r() < 0.75) bankItems.push({ p: [x + r() * 2, y, sg * (halfW(y) + 0.1)], s: [5 + r() * 4, 0.9, 0.7], rx: -sg * (Math.PI / 2 - slopeA), c: [0x5f452c, 0x6a4c30, 0x4f3a26][Math.floor(r() * 3)] });
      for (let k = 0; k < 4; k++) { const y = r() * 30, sg = r() < 0.5 ? -1 : 1; bankItems.push({ p: [x + r() * 5, y, sg * halfW(y)], s: [1.4 + r() * 1.4, 0.9 + r() * 0.8, 1.4 + r() * 1.4], r: r() * 3, c: [0x8a7a5a, 0x5a4330, 0x9a9488][k % 3] }); } } }
  bankItems.sort((a, b) => a.p[0] - b.p[0]);
  const bankDecoM = inst(bankDeco, kit.mat(0xffffff), bankItems, boxG);
  const tippers = []; for (let k = 0; k < 4; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [3.2, 0.5, 2.0], 0x3a3f47, [0, 0.4, 0]); const bin = new THREE.Group(); bin.position.set(-1.4, 1.0, 0); g.add(bin); kit.box(bin, [3.0, 1.4, 2.0], 0x9a6a3a, [1.5, 0, 0]); kit.box(bin, [2.6, 0.5, 1.7], 0x8b6b4a, [1.5, 1.2, 0]); for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.35, z); g.add(w); } tippers.push({ g, bin }); }
  const bankCrew = []; for (let k = 0; k < 6; k++) bankCrew.push(kit.person(scene, [0, 0, 0], 1.05));
  const spillM = kit.mat(0x7d5f40);
  const spill = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 0), spillM); m.castShadow = true; scene.add(m); spill.push(m); }
  const bubM = kit.mat(0x5a4a3a, { roughness: 0.3 });
  const bubs = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), bubM); scene.add(m); m.visible = false; bubs.push({ m, x: -60 + (k * 37) % 120, z: 36 + (k * 13) % 9 }); }

  // ---------------- 32 m pole (S0) ----------------
  const poleM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const pole = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.7, 0, { material: poleM }); pole.position.set(0, H(0, 0) - 0.2, 0); pole.userData.len = DECK; pole.visible = false;
  const poleCap = kit.box(scene, [6, 0.5, 0.5], 0, [0, DECK, 0], { material: poleM, center: true }); poleCap.visible = false;

  // ---------------- trench diorama (S4-S6) ----------------
  const DX = 3000;
  const dio = new THREE.Group(); dio.position.set(DX, 0, 0); scene.add(dio);
  const L_TURF = [0, -0.6, 0x7d8a4c], L_PEAT = [-0.6, -3.6, 0x4a3426], L_CLAY = [-3.6, -7.5, 0xb39467], L_ROCK = [-7.5, -40, 0x9c9a92];
  const LAY = [L_TURF, L_PEAT, L_CLAY, L_ROCK];
  const SHW = 3.2, SHD = 8;     // shaft half-width, shaft depth (z)
  const layBox = (x0, x1, z0, z1, L) => kit.box(dio, [x1 - x0, L[0] - L[1], z1 - z0], L[2], [(x0 + x1) / 2, L[1], (z0 + z1) / 2]);
  for (const L of LAY) {
    layBox(-1500, -SHW, -1500, 0, L); layBox(SHW, 1500, -1500, 0, L); layBox(-SHW, SHW, -1500, -SHD, L);   // behind the face (shaft column cut out)
    layBox(-1500, -30, 0, 40, L); layBox(30, 1500, 0, 40, L); layBox(-1500, 1500, 40, 1500, L);                 // trench sides and far side
  }
  layBox(-30, 30, 0, 40, [-13, -40, 0x8f8d86]);                                                       // trench floor = top of the bedrock
  // the shaft column: peat + clay blocks that get dug away
  layBox(-SHW, SHW, -SHD, 0, L_ROCK);
  { const r = rng(19), list = [], VAR = { [L_PEAT[2]]: [0x2e1f16, 0x5e4433, 0x3a2a1e], [L_CLAY[2]]: [0x9a7a50, 0xc9ab7c, 0x8a8478], [L_ROCK[2]]: [0x7f7d76, 0xb3b1aa, 0x8a8880], [L_TURF[2]]: [0x5d6a3a, 0x9aa65a] };
    for (const L of LAY) { const y0 = L[0], y1 = Math.max(L[1], -13), cols = VAR[L[2]];
      const n = Math.round((y0 - y1) * 36);
      for (let k = 0; k < n; k++) { const y = y1 + r() * (y0 - y1), sz = 0.2 + r() * (L === L_ROCK ? 1.2 : 0.6), c = cols[Math.floor(r() * cols.length)];
        const x = -30 + r() * 60; if (Math.abs(x) > SHW + 0.3) list.push({ p: [x, y, 0.03], s: [sz * (1 + r()), sz * 0.6, 0.12], rz: (r() - 0.5) * 0.6, c });
        const z = r() * 40; for (const sg of [-1, 1]) if (r() < 0.6) list.push({ p: [sg * 29.97, y, z], s: [0.12, sz * 0.6, sz * (1 + r())], rx: (r() - 0.5) * 0.6, c }); } }
    inst(dio, kit.mat(0xffffff), list, boxG, false); }
  const shaftCol = [L_TURF, L_PEAT, L_CLAY].map(L => ({ L, m: layBox(-SHW, SHW, -SHD, 0, L) }));
  const dioHeath = []; { const r = rng(8); for (let i = 0; i < 9400; i++) { const x = i < 2400 ? -160 + r() * 320 : -45 + r() * 90, z = i < 2400 ? -160 + r() * 200 : -45 + r() * 44; if (z > -1 && Math.abs(x) < 32) continue; if (z > -2 && z < 41 && Math.abs(x) < 31) continue; const s = 0.5 + r() * 0.9; dioHeath.push({ p: [x, 0.12 * s, z], s: [s * 1.1, s * 0.5, s], r: r() * 3, c: [0x6b4f5e, 0x5d6a3a, 0x8a7a4a][i % 3] }); } inst(dio, kit.mat(0xffffff), dioHeath, new THREE.IcosahedronGeometry(1, 0)); }
  { const r = rng(2); const st = []; for (let i = 0; i < 60; i++) { const x = -29 + r() * 58, z = 1 + r() * 38; st.push({ p: [x, -13, z], s: [0.5 + r(), 0.3, 0.5 + r()], r: r() * 3, c: 0x7f7d76 }); } inst(dio, kit.mat(0xffffff), st, new THREE.DodecahedronGeometry(1, 0)); }
  // naive pier standing on the peat (S4)
  const naive = new THREE.Group(); naive.position.set(0, 0, -SHD / 2); dio.add(naive);
  kit.box(naive, [4, 9, SHD - 0.3], 0, [0, 0, 0], { material: stoneM }); kit.box(naive, [4.6, 0.6, SHD], 0, [0, 9, 0], { material: capM });
  // dig crew, tripod + bucket (S5)
  const digCrew = [0, 1, 2].map(k => { const g = new THREE.Group(); dio.add(g); kit.person(g, [0, 0, 0], 1.0); const arm = new THREE.Group(); arm.position.set(0.25, 1.25, 0); g.add(arm); kit.rod(arm, [0, 0, 0], [0.9, 0.5, 0], 0.06, 0x5a4030); kit.box(arm, [0.5, 0.12, 0.12], 0x666666, [0.9, 0.5, 0]); return { g, arm, x: -1.8 + k * 1.8, z: -SHD / 2 + (k - 1) * 1.6 }; });
  const tripod = new THREE.Group(); tripod.position.set(0, 0, -SHD / 2); dio.add(tripod);
  for (const [x, z] of [[-4.2, -3.5], [4.2, -3.5], [0, 4.8]]) kit.rod(tripod, [x, 0, z], [0, 6, 0], 0.14, 0, { material: kit.mat(0x8a6a44) });
  const rope = kit.rod(tripod, [0, 6, 0], [0, 5, 0], 0.04, 0x333333); rope.quaternion.set(1, 0, 0, 0);
  const bucket = kit.box(tripod, [0.9, 0.9, 0.9], 0x6b5a48, [0, 0, 0], { center: true });
  const depthRod = kit.rod(dio, [0, 0, 0], [0, -1, 0], 0.22, 0, { material: poleM }); depthRod.position.set(SHW + 1.2, 0, 0.4); depthRod.userData.len = 7.5;
  const surfCrew = [kit.person(dio, [-6, 0, -12], 1.0), kit.person(dio, [6.5, 0, -10], 1.0), kit.person(dio, [9, 0, -14], 1.0)];
  const spoil = []; { const r = rng(6); for (let k = 0; k < 14; k++) spoil.push(kit.box(dio, [1.6 + r(), 0.7 + r() * 0.8, 1.4 + r()], [0x4a3426, 0xb39467][k % 2], [-10 - r() * 6, 0, -6 - r() * 10])); }
  // new pier from the bedrock up (S6)
  const newBlocks = []; { let c = 0; for (let y = -7.5; y < 13; y += 1.2, c++) for (let b = 0; b < 2; b++) newBlocks.push({ m: kit.box(dio, [2.45, 1.16, SHD - 0.6], 0, [(b - 0.5) * 2.5 + (c % 2 ? 0.25 : -0.25), y, -SHD / 2], { material: [stoneM, stoneM2, ringM][(c + b) % 3] }), y, c }); }
  const NCOURSE = newBlocks[newBlocks.length - 1].c + 1;
  const derrick = new THREE.Group(); derrick.position.set(-9, 0, -5); dio.add(derrick);
  kit.rod(derrick, [0, 0, 0], [0, 17, 0], 0.3, 0, { material: kit.mat(0x7a5a3a) });
  const jib = new THREE.Group(); jib.position.y = 15; derrick.add(jib);
  kit.rod(jib, [0, 0, 0], [12, 3, 0], 0.22, 0, { material: kit.mat(0x8a6a44) });
  const jibRope = kit.rod(jib, [12, 3, 0], [12, -2, 0], 0.04, 0x333333);
  const jibBlock = kit.box(jib, [2.4, 1.1, 2.4], 0, [12, -3, 0], { material: stoneM2, center: true });

  // ---------------- centring + brick ring (S7) ----------------
  const CJ = 13, cS = spans[CJ];
  const woodM = kit.mat(0x9a7448), wood2 = kit.mat(0xb48b5a);
  const cent = new THREE.Group(); cent.position.copy(cS.g.position); scene.add(cent);
  { const r = cS.r - 0.05; for (const zz of [-2.6, 2.6]) { for (let k = 0; k < 12; k++) { const a0 = Math.PI * k / 12, a1 = Math.PI * (k + 1) / 12; kit.rod(cent, [Math.cos(a0) * r, Math.sin(a0) * r, zz], [Math.cos(a1) * r, Math.sin(a1) * r, zz], 0.16, 0, { material: woodM }); }
      for (const x of [-3.5, 0, 3.5]) kit.rod(cent, [x, -SPRING + H(cS.xc, 0) - 0.5, zz], [x, Math.sqrt(Math.max(0, r * r - x * x)) - 0.2, zz], 0.16, 0, { material: wood2 }); } }
  const NB = 34, NR = 9, brickList = [];
  for (let k = 0; k < NB; k++) for (let m = 0; m < NR; m++) { const a = Math.PI * (k + 0.5) / NB, rr = cS.r + 0.16; brickList.push({ a, m, ord: Math.min(k, NB - 1 - k) * NR + m }); }
  brickList.sort((p, q) => p.ord - q.ord);
  const bricks = new THREE.InstancedMesh(boxG, brickM, brickList.length); bricks.castShadow = true; cS.g.add(bricks);
  brickList.forEach((b, n) => { const rr = cS.r + 0.16; setInst(bricks, n, [Math.cos(b.a) * rr, Math.sin(b.a) * rr, -(DW - 0.6) / 2 + (b.m + 0.5) * (DW - 0.6) / NR], [0.32, Math.PI * rr / NB * 0.92, (DW - 0.6) / NR * 0.92], 0, 0, b.a); });
  bricks.instanceMatrix.needsUpdate = true; bricks.visible = false;
  const crewArch = [0, 1, 2, 3].map(k => kit.person(scene, [0, 0, 0], 1.05));

  // ---------------- collapse helper (S8, S10) ----------------
  const fallT = new Map(), tiltT = new Map();   // span j -> start time; pier i -> [start, dir]
  function setCollapse(t) {
    fallT.clear(); tiltT.clear();
    if (t >= T0(8) && t < T0(9)) {
      const t1 = tIfFell;
      for (let j = 0; j < NSP; j++) fallT.set(j, t1 + Math.abs(j - 11) * 0.3);
      for (let i = 1; i < NSP; i++) { const a = fallT.get(i - 1), b = fallT.get(i); tiltT.set(i, [Math.min(a, b) + 0.1, a < b ? -1 : 1]); }
    } else if (t >= T0(10) && t < T0(11)) {
      const t1 = tFails;
      for (let j = 6; j <= 11; j++) fallT.set(j, t1 + Math.abs(j - 8) * 0.25);
      for (let i = 7; i <= 11; i++) { const a = fallT.get(i - 1), b = fallT.get(i); tiltT.set(i, [Math.min(a, b) + 0.1, a < b ? -1 : 1]); }
    }
  }

  // ---------------- trains ----------------
  const bodyM = kit.mat(0x3c4a5a), blackM = kit.mat(0x222428), winM = kit.mat(0x2d3a46, { roughness: 0.3 }), yelM = kit.mat(0xf2c14e), roofM = kit.mat(0x6d737a), paxM = kit.mat(0xe4e0d6), bandM = kit.mat(0x4f7f9a);
  function loco(body) { const g = new THREE.Group(); scene.add(g); kit.box(g, [18, 3.4, 2.8], 0, [0, 1.0, 0], { material: body }); kit.box(g, [18.2, 0.3, 2.9], 0, [0, 4.4, 0], { material: roofM }); kit.box(g, [0.1, 1.4, 2.2], 0, [9.02, 3.2, 0], { material: winM }); kit.box(g, [0.1, 1.2, 2.82], 0, [9.0, 1.4, 0], { material: yelM }); kit.box(g, [16, 0.8, 2.4], 0, [0, 0.2, 0], { material: blackM }); g.visible = false; return { g, L: 18 }; }
  const freight = [loco(bodyM)];
  const carWag = []; for (let k = 0; k < 6; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [14, 0.5, 2.7], 0, [0, 0.9, 0], { material: blackM }); kit.box(g, [12, 0.6, 2.2], 0, [0, 0.2, 0], { material: blackM }); for (const s of [-1, 1]) kit.box(g, [14, 0.6, 0.12], 0, [0, 1.6, s * 1.3], { material: kit.mat(0x8e959c) }); const cs = [-3.4, 3.4].map((x, n) => { const c = kit.car(g, [x, 1.4, 0], style.PALETTE.cars[(k * 2 + n) % 7], 0); c.scale.setScalar(0.78); return c; }); g.visible = false; carWag.push({ g, L: 14, cs }); freight.push(carWag[k]); }
  const pax = [loco(paxM)]; for (let k = 0; k < 4; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [20, 3.3, 2.8], 0, [0, 1.0, 0], { material: paxM }); kit.box(g, [20.04, 0.5, 2.84], 0, [0, 1.4, 0], { material: bandM }); for (let w = -8.5; w < 9; w += 2.2) kit.box(g, [1.5, 0.9, 2.86], 0, [w, 2.5, 0], { material: winM }); kit.box(g, [19.8, 0.4, 2.6], 0, [0, 4.3, 0], { material: roofM }); kit.box(g, [16, 0.7, 2.2], 0, [0, 0.2, 0], { material: blackM }); g.visible = false; pax.push({ g, L: 20 }); }
  pax[0].g.children[0].material = paxM;
  function placeTrain(tr, xf, dir = 1, z = TZ[0]) { let off = 0; tr.forEach(c => { c.g.visible = true; c.g.position.set(xf - dir * (off + c.L / 2), DECK + 0.3, z); c.g.rotation.y = dir > 0 ? 0 : Math.PI; off += c.L + 0.8; }); }
  const hideTrain = tr => tr.forEach(c => (c.g.visible = false));
  // blown car (S11)
  const flyCar = kit.car(scene, [0, 0, 0], style.PALETTE.cars[2], 0); flyCar.scale.setScalar(0.78); flyCar.visible = false;
  const BW = 3, BC = 1;   // wagon index, car index on that wagon
  // wind streaks
  const NWS = 160, windM = new THREE.InstancedMesh(boxG, kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.55, emissive: 0xffffff, emissiveIntensity: 0.3 }), NWS); windM.castShadow = false; windM.frustumCulled = false; scene.add(windM);
  const windP = []; { const r = rng(21); for (let k = 0; k < NWS; k++) windP.push({ x: (r() - 0.5) * 90, y: 26 + r() * 18, z0: r() * 70, v: 38 + r() * 20, L: 3 + r() * 5 }); }
  // rain
  const NRN = 900, rainM = new THREE.InstancedMesh(boxG, kit.mat(0xcfd8e2, { unique: true, transparent: true, opacity: 0.6 }), NRN); rainM.castShadow = false; rainM.frustumCulled = false; scene.add(rainM);
  const rainP = []; { const r = rng(23); for (let k = 0; k < NRN; k++) { const x = (r() - 0.5) * 60, z = (r() - 0.5) * 60; if (Math.hypot(x, z - 15) < 4) continue; rainP.push({ x, z, y0: r() * 40, v: 24 + r() * 8 }); } }

  // ---------------- sheep ----------------
  function makeSheep(parent) {
    const g = new THREE.Group(); parent.add(g);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), kit.mat(0xeee8da)); b.scale.set(1.3, 0.9, 0.85); b.position.y = 0.85; b.castShadow = true; g.add(b);
    const hp = new THREE.Group(); hp.position.set(0.55, 1.0, 0); g.add(hp);
    kit.box(hp, [0.42, 0.34, 0.3], 0x2a2622, [0.24, -0.17, 0]); for (const s of [-1, 1]) kit.box(hp, [0.1, 0.06, 0.22], 0x2a2622, [0.1, 0.08, s * 0.2]);
    for (const [x, z] of [[0.35, 0.2], [0.35, -0.2], [-0.35, 0.2], [-0.35, -0.2]]) kit.box(g, [0.12, 0.6, 0.12], 0x2a2622, [x, 0, z]);
    return { g, hp };
  }
  const flock = []; { const r = rng(55); for (let k = 0; k < 16; k++) { const x = -14 + r() * 28, z = 14 + r() * 20; const s = makeSheep(scene); s.g.position.set(x, H(x, z), z); s.g.rotation.y = Math.atan2(-(PZ + 0 - z), 0 - x) + (r() - 0.5) * 0.8; s.ph = r() * 6; flock.push(s); } }
  { const rS = rng(66), bodies = [], heads = []; for (let k = 0; k < 220; k++) { const x = -500 + rS() * 1000, z = -350 + rS() * 750; if (nearLine(x, z, 12) || Math.hypot(x - 34, z - 46) < 16) continue; const y = H(x, z), r = rS() * 6; bodies.push({ p: [x, y + 0.85, z], s: [1.3, 0.9, 0.85], r }); heads.push({ p: [x + Math.cos(r) * 0.75, y + 0.65, z - Math.sin(r) * 0.75], s: [0.42, 0.34, 0.3], r }); }
    inst(scene, kit.mat(0xeee8da), bodies, new THREE.IcosahedronGeometry(0.5, 1)); inst(scene, kit.mat(0x2a2622), heads, boxG); }

  // ---------------- crowd (S15) ----------------
  const crowd = []; { const r = rng(71); for (let k = 0; k < 46; k++) { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1.0); const hasSign = k % 2 === 0; let sign = null; if (hasSign) { sign = new THREE.Group(); sign.position.set(0.3, 0, 0); g.add(sign); kit.rod(sign, [0, 1.1, 0], [0, 2.5, 0], 0.04, 0x6b5a4a); kit.box(sign, [1.0, 0.7, 0.06], [0xffffff, 0xfff1c4, 0xd9f0ff][k % 3], [0, 2.4, 0]); } const x = -34 + r() * 68, z = 12 + r() * 20; crowd.push({ g, sign, x, z, from: (r() > 0.5 ? 1 : -1) * (40 + r() * 30), d: r() * 1.2, ph: r() * 6 }); g.visible = false; } }

  // ---------------- Gus + crown ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const wings = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wings.forEach(c => c.scale.set(1, 1, 1));
  const crown = new THREE.Group(); scene.add(crown); crown.visible = false;
  { const cm = kit.mat(0xffc53a, { unique: true, emissive: 0xd08a00, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.35 }); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.13, 10, 1, true), cm); band.material.side = THREE.DoubleSide; crown.add(band); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), cm); c.position.set(Math.cos(a) * 0.19, 0.12, Math.sin(a) * 0.19); crown.add(c); } const gem = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), kit.mat(0xe8402f)); gem.position.set(0.2, 0.0, 0); crown.add(gem); }
  const cape = kit.box(scene, [0.8, 0.06, 0.95], 0x8a2f5a, [0, 0, 0], { center: true }); cape.visible = false;
  const sparkM = kit.mat(0xfff2a0, { emissive: 0xffd24a, emissiveIntensity: 1.2 });
  const sparks = []; for (let k = 0; k < 12; k++) { const m = kit.box(scene, [0.08, 0.08, 0.08], 0, [0, 0, 0], { material: sparkM }); m.castShadow = false; m.visible = false; sparks.push(m); }
  const KP = pierBy(12);
  const GKING = V3(KP.x + 0.6, PTOP, PZ);        // Gus on the parapet above king pier 12
  // final perch: a dry-stone wall on the moor, 40 m south of the viaduct
  const GWZ = 44, GWX = 34, wallBase = x => H(x, GWZ) - 0.15;
  { const list = [], r = rng(77), SC = [0xb8b4aa, 0xa7a39a, 0xc4c0b5, 0x9d998f];
    for (let x = GWX - 30; x < GWX + 30; x += 0.9) { const y0 = wallBase(x);
      for (let c = 0; c < 2; c++) list.push({ p: [x + (c ? 0.45 : 0), y0 + 0.3 + c * 0.6, GWZ + (r() - 0.5) * 0.08], s: [0.85 + r() * 0.2, 0.55 + r() * 0.08, 0.95 - c * 0.15], r: (r() - 0.5) * 0.1, c: SC[Math.floor(r() * 4)] });
      list.push({ p: [x, y0 + 1.36, GWZ], s: [0.88, 0.28, 0.85], r: (r() - 0.5) * 0.06, c: SC[Math.floor(r() * 4)] }); }
    inst(scene, kit.mat(0xffffff), list, boxG); }
  const GFIN = V3(GWX, wallBase(GWX) + 1.5, GWZ);

  // ---------------- labels (HUD) ----------------
  const lab = (txt, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opts); s.visible = false; s.name = txt; return s; };
  const HUD = [];
  const SY = f => (1 - 2 * f) * 16 / 9;
  const hud = (txt, t0, t1, f, frac, opts) => { const s = lab(txt, opts); HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac }); return s; };
  const YEL = { color: '#fff1c4' }, RED = { color: '#ffd2c8' }, GOLD = { color: '#ffd76a' };
  const w32 = at(/^32|thirty/i, 0, 3.0), w24 = at(/^24|twenty/i, T0(3), T0(3) + 2.6), w400 = at(/^400|four/i, T0(3) + 2.5, T1(3) - 1.2);
  const w1870 = at(/^1870|eighteen/i, T0(5), T0(5) + 0.6), w75 = at(/^7|seven/i, T0(5) + 1.2, T0(5) + 2.6), w1874 = at(/^1874|eighteen/i, T0(7), T0(7) + 0.4), w14 = at(/^14|fourteen/i, T0(7) + 1, T0(7) + 2.8);
  const tIfFell = at(/fell/i, T0(8), T0(8) + 2.6), wFollow = at(/follow/i, T0(8), T0(8) + 3.6), wSixth = at(/sixth/i, T0(9), T0(9) + 0.6), wKing = at(/king/i, T0(9) + 1.2, T1(9) - 0.7);
  const tFails = at(/fails/i, T0(10), T0(10) + 0.8), wSix = at(/^six|^6/i, T0(10) + 1, T1(10) - 0.8), wWind = at(/wind/i, T0(11), T0(11) + 1.4), wRep = at(/reportedly/i, T0(11), T0(11) + 2.6), wBlew = at(/blew/i, T0(11), T0(11) + 3.4);
  const wClimbs = at(/climbs/i, T0(12), T0(12) + 0.8), wCrowns = at(/crowns/i, T0(12), T0(12) + 1.8), wBow = at(/bow/i, T0(13), T0(13) + 1.0), wEat = at(/eating/i, T0(13), T1(13) - 0.8);
  const w1980 = at(/^1980|nineteen/i, T0(14), T0(14) + 0.6), wClosed = at(/closed/i, T0(14), T1(14) - 0.4), w1989 = at(/^1989|nineteen/i, T0(15), T1(15) - 1.4), wSaved = at(/saved/i, T0(15), T1(15) - 0.3), wRepaired = at(/repaired/i, T0(16), T0(16) + 2.2);
  hud('32 m', w32 - 0.05, T0(1), 0.2, 0.13, YEL);
  hud('EARTH BANK', T0(1) + 0.4, T0(2), 0.2, 0.09);
  hud('SOFT PEAT', at(/peat/i, T0(2), T0(2) + 2), T0(3), 0.2, 0.09);
  hud('sinking...', at(/sink/i, T0(2), T1(2) - 0.6), T0(3), 0.31, 0.075, RED);
  hud('24 ARCHES', w24, T0(4), 0.2, 0.1);
  hud('≈ 400 m', w400, T0(4), 0.31, 0.09, YEL);
  hud('LEANS!', at(/lean/i, T0(4), T1(4) - 0.6), T0(5), 0.2, 0.1, RED);
  hud('1870', w1870, T0(6), 0.2, 0.1);
  hud('7.5 m to rock', w75, T0(6), 0.31, 0.08, YEL);
  hud('BEDROCK', T0(6) + 0.3, T0(7), 0.2, 0.09);
  hud('limestone', at(/limestone/i, T0(6), T1(6) - 0.4), T0(7), 0.31, 0.075, YEL);
  hud('1874', w1874, T0(8), 0.2, 0.1);
  hud('≈ 14 m span', w14, T0(8), 0.31, 0.08, YEL);
  hud('WHAT IF...', T0(8) + 0.3, T0(9), 0.2, 0.09);
  hud('CHAIN REACTION', wFollow, T0(9), 0.31, 0.075, RED);
  hud('EVERY 6TH PIER', wSixth, T0(10), 0.2, 0.08);
  hud('KING PIER', wKing, T0(10), 0.31, 0.09, GOLD);
  hud('ONLY 6 FALL', wSix, T0(11), 0.2, 0.09, GOLD);
  hud('WIND!', wWind, T0(12), 0.2, 0.11);
  hud('(reportedly)', wRep, T0(12), 0.31, 0.065, YEL);
  hud('KING OF THE MOOR', wCrowns + 0.2, T0(13), 0.2, 0.075, GOLD);
  hud('...just grazing', wEat, T0(14), 0.2, 0.08, YEL);
  hud('1980s', w1980, T0(15), 0.2, 0.1);
  hud('NEARLY CLOSED', wClosed, T0(15), 0.31, 0.075, RED);
  hud('1989', w1989, T0(16), 0.2, 0.1);
  hud('SAVED!', wSaved, T0(16), 0.31, 0.09, YEL);
  hud('REPAIRED', wRepaired, T0(17), 0.2, 0.09);
  hud('RIBBLEHEAD VIADUCT', T0(17) + 0.5, T0(18), 0.17, 0.08);
  hud('Yorkshire Dales · 1874', T0(17) + 1.0, T0(18), 0.28, 0.058, YEL);
  const bBow = kit.bubble(scene, 'Bow!', [0, 0, 0], 1); bBow.visible = false; bBow.name = 'bow';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';

  // ---------------- timeline ----------------
  const xFront = t => X0 + 400 * prog(t, T0(1) - 0.2, D(1) + 0.4, ease.linear);   // bank front
  const SUNC = t => t >= T0(4) && t < T0(7) ? V3(DX, 0, 0) : t < T0(1) ? V3(0, 0, 160) : t >= T0(17) && t < T0(18) ? V3(0, 0, 70) : V3(0, 0, 40);
  on(t => {
    const gk = prog(t, T0(17) - 0.2, 1.4);
    setGolden(gk);
    const sc = SUNC(t);
    sun.target.position.copy(sc); sun.position.set(sc.x + 140 + 80 * gk, 220 - 150 * gk, sc.z + 160); sun.target.updateMatrixWorld();
    // rain dims the light in S14
    const rainK = t >= T0(14) && t < T0(15) ? prog(t, T0(14), 0.6) : 0;
    sun.intensity = 2.6 - 1.6 * rainK; hemi.intensity = (1.5 - 0.5 * gk) - 0.5 * rainK;

    // ---- pole (S0) ----
    pole.visible = t >= w32 - 0.35 && t < T0(1); if (pole.visible) kit.growRod(pole, prog(t, w32 - 0.35, 0.55, ease.out));
    poleCap.visible = t >= w32 + 0.15 && t < T0(1);

    // ---- bank (S1-S2) ----
    const bankOn = t >= T0(1) && t < T0(3);
    bank.visible = bankOn;
    const xf = xFront(t), sink = prog(t, at(/peat/i, T0(2), T0(2) + 1.5), 3.2, ease.inOut);
    bank.scale.x = Math.max(0.001, (xf - X0) / LV); bank.position.y = -20 * sink; bank.rotation.x = 0.05 * sink;
    bankDeco.visible = bankOn; bankDeco.position.y = bank.position.y; bankDeco.rotation.x = bank.rotation.x; { let n = 0; while (n < bankItems.length && bankItems[n].p[0] < xf - 1) n++; bankDecoM.count = n; }
    tippers.forEach((tp, k) => { tp.g.visible = t >= T0(1) && t < T0(3); tp.g.position.y = 0; const x = xf - 3 - k * 4.4; tp.g.position.set(Math.min(x, t < T0(2) ? 1e9 : X0 + 300 - k * 4.4), DTOP - 0.4 - 20 * sink, k % 2 ? 1.8 : -1.6); tp.bin.rotation.z = k === 0 ? 0.9 * Math.abs(Math.sin(t * 2.2)) : 0; });
    bankCrew.forEach((p, k) => { p.visible = bankOn; const x = (t < T0(2) ? xf : X0 + 260) - 8 - k * 5; p.position.set(x, DTOP - 0.4 - 20 * sink + Math.abs(Math.sin(t * 6 + k)) * 0.1, (k % 3 - 1) * 2.6); p.rotation.y = t * (k % 2 ? 1 : -1); });
    spill.forEach((m, k) => { m.visible = t >= T0(1) && t < T0(2); const ph = (t * 1.3 + k / 18) % 1; m.position.set(xf + 1 + ph * 3, DTOP - ph * ph * 28, (k % 5 - 2) * 1.6 + ph * (k % 3 - 1) * 6); m.rotation.set(t * 3 + k, t * 2, 0); });
    bubs.forEach((b, k) => { const on2 = t >= T0(2) + 0.8 && t < T0(3); b.m.visible = on2; if (!on2) return; const ph = ((t - T0(2)) * 0.8 + k * 0.137) % 1; const bx = -100 + ((b.x + 60) * 1.0); b.m.position.set(bx, H(bx, b.z) + 0.1 + ph * 0.3, b.z); b.m.scale.setScalar(0.2 + ph * 0.9); });

    // ---- viaduct visibility per beat ----
    const before = t < T0(3), inDio = t >= T0(4) && t < T0(7);
    let spanK = () => 1, pierK = () => 1;
    if (before || inDio) { spanK = () => 0; pierK = () => 0; }
    else if (t < T0(4)) { const t3 = T0(3) + 0.6; pierK = i => prog(t, t3 + Math.abs(i - 12) * 0.13, 0.45, ease.out); spanK = j => prog(t, t3 + 0.3 + Math.abs(j - 11.5) * 0.13, 0.45, ease.back); }
    setCollapse(t);
    spans.forEach(s => {
      const k = spanK(s.j); s.g.visible = k > 0.001; s.g.scale.set(1, Math.max(0.001, k), 1);
      const f0 = fallT.get(s.j), f = f0 != null ? prog(t, f0, 0.9, ease.in) : 0;
      s.g.position.set(s.xc + (s.j - 11.5) * 0.06 * f, SPRING - (SPRING - H(s.xc, 0) - 2) * f, 0); s.g.rotation.set(0.08 * f, 0, (s.j % 2 ? 0.25 : -0.25) * f);
      const building = t >= T0(7) && t < T0(8) && s.j === CJ;
      s.wall.visible = s.cap.visible = !building || t >= T0(7) + 3.6; s.par.forEach(p => (p.visible = s.wall.visible)); s.ring.visible = s.wall.visible; s.brick.visible = !building || t >= T0(7) + 3.6;
    });
    piers.forEach(p => {
      const k = pierK(p.i); p.g.visible = k > 0.001; p.g.position.set(p.x, p.gy - 3 - (1 - k) * (SPRING - p.gy + 3), 0);
      const tt = tiltT.get(p.i), f = tt ? prog(t, tt[0], 1.0, ease.in) : 0; p.g.rotation.z = tt ? tt[1] * 0.6 * f : 0;
      if (p.king) { const thin = (t >= T0(8) && t < T0(9)) ? 1 : t >= T0(9) && t < T0(10) ? 1 - prog(t, wSixth - 0.1, 0.9, ease.back) : 0; p.g.scale.x = lerp(1, WT / WK, thin); }
    });
    kingM.emissive.setHex(0xffa400); kingM.emissiveIntensity = t >= T0(9) && t < T0(11) ? 0.35 + 0.25 * Math.sin(t * 7) : 0;
    abut.forEach(a => (a.visible = !before && !inDio));
    trackV.visible = t >= T0(3) + 2.6 && !inDio && !(t >= T0(8) && t < T0(9)) && !(t >= T0(10) && t < T0(11));
    markers.forEach((m, k) => { m.visible = t >= wSixth && t < T0(11); if (m.visible) { kit.popScale(m, prog(t, wSixth + k * 0.2, 0.4, ease.back)); m.position.y = DECK + 7 + Math.sin(t * 5 + k) * 0.6; } });
    // wet piers (S14-S15)
    const wet = t >= T0(14) && t < T0(16) ? prog(t, T0(14) + 0.4, 2.4) : t >= T0(16) ? 1 - prog(t, wRepaired - 0.3, 1.2) : 0;
    for (const [m, c] of baseC) m.color.copy(c).lerp(wetC, 0.6 * wet);
    dampM.visible = wet > 0.01;
    if (dampM.visible) { damp.forEach((d, n) => { const p = pierBy(d.i), L = d.L * clamp(wet * 1.4 - (n % 5) * 0.08); setInst(dampM, n, [d.x, SPRING - 0.3 - L / 2, d.z], [d.w, Math.max(0.01, L), 0.08]); }); dampM.instanceMatrix.needsUpdate = true; }
    scafs.forEach((g, k) => { g.visible = t >= T0(16) && t < T0(17); if (g.visible) { const d = prog(t, wRepaired + k * 0.25, 0.8, ease.in); g.position.y = pierBy([10, 11, 13, 14][k]).gy - 30 * d; g.visible = d < 0.99; } });

    // ---- diorama (S4-S6) ----
    dio.visible = inDio;
    if (inDio) {
      const lean = prog(t, T0(4) + 0.5, 2.4, ease.inOut);
      naive.visible = t < T0(5) + 0.6; naive.position.y = -2.2 * lean - (t >= T0(5) ? 30 * prog(t, T0(5), 0.6, ease.in) : 0); naive.rotation.z = -0.32 * lean;
      const dig = prog(t, T0(5) + 0.5, D(5) - 0.9, ease.inOut);   // 0..1 dig depth (0 to 7.5 m)
      const yDig = -7.5 * dig;
      shaftCol.forEach(({ L, m }) => { const top = Math.min(L[0], yDig), hh = top - L[1]; m.visible = hh > 0.01; if (m.visible) { m.scale.y = hh / (L[0] - L[1]); m.position.y = L[1] + hh / 2; } });
      if (t >= T0(6)) shaftCol.forEach(({ m }) => (m.visible = false));
      digCrew.forEach((c, k) => { c.g.visible = t >= T0(5) + 0.3 && t < T0(6) + 0.6; c.g.position.set(c.x, Math.min(0, yDig) + Math.abs(Math.sin(t * 5 + k)) * 0.06, c.z); c.g.rotation.y = 1.2 + k; c.arm.rotation.z = -0.9 + 1.4 * Math.abs(Math.sin(t * 5 + k * 1.3)); });
      tripod.visible = t >= T0(5) && t < T0(6) + 0.3;
      const by = lerp(Math.min(-0.5, yDig + 0.8), 4.5, 0.5 + 0.5 * Math.sin(t * 2.6)); bucket.position.set(0, by, 0); rope.position.set(0, 6, 0); rope.scale.y = Math.max(0.05, 6 - by);
      depthRod.visible = t >= T0(5) + 0.5 && t < T0(6); depthRod.scale.y = Math.max(0.01, 7.5 * dig);
      surfCrew.forEach((p, k) => { p.rotation.y = t * (k ? 0.7 : -0.9); p.position.y = Math.abs(Math.sin(t * 4 + k)) * 0.08; });
      spoil.forEach((s, k) => (s.visible = t >= T0(5) + 0.8 + k * 0.25));
      const cK = t >= T0(6) ? prog(t, T0(6) + 0.2, D(6) - 0.5, ease.linear) * NCOURSE : 0;
      newBlocks.forEach(b => { b.m.visible = b.c < cK; if (b.m.visible) { const k = clamp(cK - b.c); b.m.position.y = b.y + 0.58 + (1 - ease.out(k)) * 3; } });
      derrick.visible = t >= T0(6); jib.rotation.y = 0.5 + Math.sin(t * 1.6) * 0.8; jibBlock.position.y = -3 + Math.sin(t * 3.2) * 1.2; jibRope.scale.y = Math.max(0.1, 2 - Math.sin(t * 3.2) * 1.2 + 1);
    }

    // ---- centring + bricks (S7) ----
    const s7 = t >= T0(7) && t < T0(8);
    cent.visible = s7 && t < T0(7) + 4.2; cent.position.y = SPRING - 9 * prog(t, T0(7) + 3.6, 0.7, ease.in);
    bricks.visible = s7 && t < T0(7) + 3.6; bricks.count = Math.floor(brickList.length * prog(t, T0(7) + 0.3, 2.9, ease.linear));
    crewArch.forEach((p, k) => { p.visible = s7; const x = cS.xc - 6 + k * 4, z = 9 + (k % 2) * 3; p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 6 + k)) * 0.1, z); p.rotation.y = Math.PI / 2 + Math.sin(t * 2 + k) * 0.6; });

    // ---- trains ----
    hideTrain(freight); hideTrain(pax); flyCar.visible = false;
    carWag.forEach(w => w.cs.forEach(c => (c.visible = true)));
    if (t >= T0(11) && t < T0(12)) {
      const xf = -150 + 14 * (t - T0(11)); placeTrain(freight, xf);
      const blew = wBlew - 0.1;
      if (t >= blew) {
        const w = carWag[BW], c = w.cs[BC]; c.visible = false; flyCar.visible = true;
        const dt = t - blew, base = w.g.localToWorld(c.position.clone());
        w.g.updateMatrixWorld(); const p0 = carWag[BW].g.position.clone().add(V3(c.position.x, 1.4, 0));
        const xx = p0.x - 14 * 0 + 9 * dt - 0, zz = TZ[0] + Math.min(dt, 3) * 6.5, gy = H(xx, zz) + 0.2;
        const yy = Math.max(gy, p0.y + 7 * dt - 9.8 * dt * dt * 0.7);
        flyCar.position.set(xx, yy, zz); flyCar.rotation.set(yy > gy + 0.01 ? dt * 3.2 : 1.6, dt * 0.6, yy > gy + 0.01 ? dt * 1.4 : 0.2);
      }
    } else if (t >= T0(16) && t < T0(18)) { placeTrain(pax, -110 + 17 * (t - T0(16))); }
    else if (t >= T0(14) && t < T0(15)) { /* no trains in the rain */ }
    // wind streaks
    windM.visible = t >= T0(11) && t < T0(12);
    if (windM.visible) { const cx = -120 + 14 * (t - T0(11)); windP.forEach((w, n) => { const z = -30 + ((w.z0 + w.v * t) % 70); setInst(windM, n, [cx + w.x, w.y, z], [0.06, 0.06, w.L]); }); windM.instanceMatrix.needsUpdate = true; }

    // ---- flock (S12-S13) ----
    flock.forEach((s, k) => {
      let a = -0.15 + Math.sin(t * 1.3 + s.ph) * 0.1;
      if (t >= T0(13)) { const bow = prog(t, wBow - 0.1 + k * 0.04, 0.5, ease.out); a = lerp(a, -1.05, bow) + (t > wBow + 0.8 ? Math.sin(t * 9 + s.ph) * 0.12 : 0); }
      else a = -1.0 + 0.85 * smooth(-1, 1, Math.sin(t * 0.9 + s.ph));
      s.hp.rotation.z = a; s.g.visible = !(t >= T0(15) && t < T0(16));
    });

    // ---- crowd (S15) ----
    crowd.forEach((c, k) => { const on3 = t >= T0(15) && t < T0(16); c.g.visible = on3; if (!on3) return; const k2 = prog(t, T0(15) + c.d * 0.8, 1.6, ease.out); const x = c.x + c.from * (1 - k2); c.g.position.set(x, H(x, c.z) + Math.abs(Math.sin(t * 7 + c.ph)) * 0.12 * (1 - k2 * 0.5), c.z); c.g.rotation.y = c.from > 0 ? Math.PI : 0; if (k2 > 0.95) c.g.rotation.y = -Math.PI / 2 + Math.sin(t + c.ph) * 0.3; if (c.sign) c.sign.position.y = t > wSaved ? Math.abs(Math.sin(t * 8 + c.ph)) * 0.5 : Math.abs(Math.sin(t * 3 + c.ph)) * 0.15; });

    // ---- Gus ----
    let gOn = false; unfold(); gus.rotation.set(0, 0, 0); crown.visible = false; cape.visible = false;
    if (t >= T0(12) && t < T0(14)) {
      gOn = true; gus.scale.setScalar(1.0);
      const up = prog(t, T0(12) + 0.05, 1.3, ease.out);
      gus.position.set(GKING.x - 2 * (1 - up), lerp(H(GKING.x, 10) + 1, GKING.y, up), GKING.z + 6 * (1 - up));
      gus.rotation.y = t < T0(13) ? -0.55 + Math.sin(t * 3) * 0.05 : -Math.PI / 2 + 0.25 + Math.sin(t * 2) * 0.05;   // faces camera-ish, then turns to address the flock (+z)
      gus.userData.flap(t, up < 0.98); if (up >= 0.98) fold();
      if (t >= T0(13)) { const slump = prog(t, wEat + 0.1, 0.6, ease.out); gus.rotation.z = -0.25 * slump; }
      // crown drops onto the head
      const ck = prog(t, wCrowns - 0.2, 0.5, ease.out);
      if (t >= wCrowns - 0.2) {
        crown.visible = true; gus.updateMatrixWorld(true);
        const hp = gus.localToWorld(V3(0.68, 1.46, 0));
        crown.position.copy(hp).add(V3(0, 2.5 * (1 - ck), 0)); crown.rotation.set(0, gus.rotation.y, (1 - ck) * 2);
        if (t >= T0(13)) { const sl = prog(t, wEat + 0.1, 0.5, ease.out); crown.position.copy(gus.localToWorld(V3(0.72 + 0.06 * sl, 1.46 - 0.12 * sl, 0))); crown.rotation.set(0, gus.rotation.y, -0.5 * sl); }
        cape.visible = true; cape.position.copy(gus.localToWorld(V3(-0.25, 0.95, 0))); cape.rotation.set(0, gus.rotation.y, 0.35);
      }
      sparks.forEach((m, k) => { const d = t - (wCrowns + 0.25); m.visible = d > 0 && d < 0.8; if (m.visible) { const a = k * 0.52 * Math.PI; m.position.copy(crown.position).add(V3(Math.cos(a) * d * 1.6, 0.1 + d * 1.2 - d * d, Math.sin(a) * d * 1.6)); } });
    } else sparks.forEach(m => (m.visible = false));
    if (t >= T0(18) - 0.05) {
      gOn = true; gus.scale.setScalar(1.0);
      const k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gus.position.set(GFIN.x - 2.5 * (1 - k), GFIN.y + 2.2 * (1 - k), GFIN.z + 1.5 * (1 - k));
      camera.updateMatrixWorld();
      gus.userData.flap(t, k < 0.98); if (k >= 0.98) fold();
    }
    gus.visible = gOn;
  });
  // Gus faces the camera at a fixed three-quarter turn in the final shot (runs after the camera is placed)
  const GTURN = 1.12;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const clampCam = (p, m = 1.8) => { p[1] = Math.max(p[1], H(p[0], p[2]) + m); return p; };
  // S0: skim low and fast over the heather toward the valley, rise to meet the 32 m pole
  dir.follow(0, (t, u) => { const z = 285 - 50 * t, k = smooth(0.55, 1, u); const x = -6 + Math.sin(t * 1.4) * 4 * (1 - k);
    return { pos: clampCam([x, lerp(2.2, 14, k) + H(x, z) * (1 - k), z], 1.8), look: [lerp(x * 0.5, 0, k), lerp(H(x, z - 30) + 1, 17, k), z - lerp(26, 60, k)] }; });
  // S1: side view tracking the bank front
  dir.follow(T0(1), (t, u) => { const xf = xFront(t), cx = lerp(-172, -30, u); return { pos: clampCam([cx, lerp(22, 15, u), lerp(58, 50, u)], 3), look: [(cx + Math.min(xf, cx + 60)) / 2 + 10, 17, 0] }; });
  // S2: low along the bank flank as it sinks, bog bubbles in front
  { const xb = xFront(T0(2)) - 230; dir.follow(T0(2), (t, u) => ({ pos: clampCam([lerp(-110, 0, u), lerp(5, 4, u), lerp(54, 50, u)], 3), look: [lerp(-80, 30, u), lerp(13, 9, u), 8] })); }
  // S3: arches pop out from the middle; camera rises and pulls back from under the line
  dir.follow(T0(3), (t, u) => ({ pos: clampCam([lerp(-12, -70, u), lerp(6, 48, u), lerp(30, 160, u)]), look: [lerp(-5, 0, u), lerp(18, 22, u), 0] }));
  // S4-S5: trench face; pier leans, then the shaft is dug to rock
  dir.follow(T0(4), (t, u) => {
    const orb = a => [DX + Math.sin(a) * 13, 0, -4 + Math.cos(a) * 13];
    if (t < T0(5)) { const k = (t - T0(4)) / D(4), p = orb(lerp(-1.0, 0.5, k)); return { pos: [p[0], lerp(9, 7, k), p[2]], look: [DX, 1, -3] }; }
    const k = ease.cruise((t - T0(5)) / D(5)), p = orb(0.5); return { pos: [lerp(p[0], DX + 13, k), lerp(7, -5, k), lerp(p[2], 13, k)], look: [DX + lerp(0, 2, k), lerp(1, -4.5, k), lerp(-3, -2, k)] }; });
  // S6: the pier climbs out of the shaft; camera tilts up with it
  dir.follow(T0(6), (t, u) => ({ pos: [DX + lerp(13, -11, u), lerp(-7, 7, u), lerp(14, 20, u)], look: [DX, lerp(-5, 7, u), -3] }));
  // S7: under the arch being bricked over its centring
  dir.follow(T0(7), (t, u) => ({ pos: [cS.xc + lerp(-18, 11, u), lerp(10, 15, u), lerp(20, 16, u)], look: [cS.xc, lerp(26, 27, u), 0] }));
  // S8: what-if chain reaction, tracking along the falling line
  const chainX = t => { const jF = 11 - clamp((t - tIfFell) / 0.3, 0, 11); return X0 + (jF + 0.5) * PITCH; };
  dir.follow(T0(8), (t, u) => { const lx = Math.min(5 - 10 * u, chainX(t - 0.6) + 22); return { pos: clampCam([lx + 14, lerp(12, 18, u), lerp(78, 92, u)]), look: [lx, 16, 0] }; });
  // S9-S10: king piers swell; then one set of six falls between two king piers
  dir.follow(T0(9), (t, u) => { const tt = (t - T0(9)) / (T0(11) - T0(9)); return { pos: clampCam([lerp(25, -85, tt), lerp(10, 20, tt), lerp(80, 104, tt)]), look: [lerp(-10, -55, tt), lerp(18, 16, tt), 0] }; });
  // S11: alongside the freight train in the wind
  dir.follow(T0(11), (t, u) => { const xf = -150 + 14 * (t - T0(11)); return { pos: [xf - 74 + 8 * u, lerp(44, 40, u), lerp(22, 26, u)], look: [xf - 64, DECK + 1.5, 6] }; });
  // S12: Gus flaps up the king pier face; crown lands
  dir.follow(T0(12), (t, u) => { const up = prog(t, T0(12) + 0.05, 1.3, ease.out); return { pos: [GKING.x + lerp(-6.0, 2.6, u), lerp(H(GKING.x, 10) + 3, GKING.y + 1.5, up), GKING.z + lerp(8.0, 4.6, u)], look: [GKING.x, lerp(H(GKING.x, 10) + 1.5, GKING.y + 1.0, up), GKING.z] }; });
  // S13: over Gus's shoulder down to his "subjects"
  dir.follow(T0(13), (t, u) => { const k = smooth(T0(13) + 0.15, wBow - 0.05, t);
    const pa = [GKING.x + 3.5, GKING.y + 1.6, GKING.z + 6.5], pb = [lerp(6, 2, u), 5.5, lerp(46, 41, u)];
    const la = [GKING.x, GKING.y + 0.9, GKING.z], lb = [0, 1.2, 22];
    const e = ease.inOut(k); return { pos: [lerp(pa[0], pb[0], e), lerp(pa[1], pb[1], e), lerp(pa[2], pb[2], e)], look: [lerp(la[0], lb[0], e), lerp(la[1], lb[1], e), lerp(la[2], lb[2], e)] }; });
  // S14: rain, under the arches looking up at the soaking piers
  dir.follow(T0(14), (t, u) => ({ pos: clampCam([lerp(-26, 6, u), lerp(5, 9, u), lerp(24, 9, u)]), look: [lerp(-10, 12, u), 20, 0] }));
  // S15: low over the crowd gathering under the arches
  dir.follow(T0(15), (t, u) => ({ pos: clampCam([lerp(24, -16, u), lerp(5.5, 7.5, u), lerp(48, 40, u)], 4.5), look: [lerp(10, -8, u), 9, 6] }));
  // S16: repaired; passenger train crossing, wide orbit
  dir.add({ t0: T0(16), orbit: { center: [-10, 0, 0], radius: 100, radius2: 78, height: 22, height2: 34, a0: 0.95, a1: 0.1, lookY: 22 }, push: 0, drift: 0 });
  // S17: golden hour hero, low over the heather
  dir.follow(T0(17), (t, u) => ({ pos: clampCam([lerp(90, 20, u), lerp(4, 11, u), lerp(195, 150, u)], 3), look: [lerp(-50, -30, u), lerp(24, 22, u), 0], fov: 55 }));
  // S18: Gus on the parapet; camera eases in alongside him
  const finCam = (t, u) => { const a = lerp(-0.98, -0.36, u), d = lerp(5.55, 5.2, u); const c = V3(GFIN.x, GFIN.y + 0.6, GFIN.z);
    return { pos: [c.x + Math.sin(a) * d, c.y + 0.95, c.z + Math.cos(a) * d], look: [c.x + 0.2, c.y + 1.75, c.z - 0.2] }; };
  dir.follow(T0(18), finCam);

  dir.punch([w32, w24, w400, at(/lean/i, T0(4), T1(4)), w1870, w75, w1874, w14, wFollow, wSixth, wKing, wSix, wWind, wBlew, wCrowns, wEat, w1980, w1989, wSaved, wRepaired, T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + bubbles + Gus final orientation after the camera is placed
  const toScreen = (w, cam) => { const p = w.clone().applyMatrix4(cam.matrixWorldInverse), th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); return { sx: p.x / (-p.z * th), sy: p.y / (-p.z * th), d: -p.z }; };
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    if (t >= T0(18) - 0.05) { const dx = cam.position.x - gus.position.x, dz = cam.position.z - gus.position.z; gus.rotation.y = Math.atan2(-dz, dx) + GTURN; gus.updateMatrixWorld(true); }
    // "Bow!" bubble above Gus at the end of S12
    if (t >= wCrowns + 0.7 && t < T0(13) + 0.9) { const s = toScreen(gus.localToWorld(V3(0.7, 1.7, 0)), cam); placeHud(bBow, cam, clamp(s.sx + 0.1, -0.75, 0.4), clamp(s.sy + 0.15, SY(0.36), SY(0.14)), 0.075, prog(t, wCrowns + 0.7, 0.4, ease.back)); }
    else bBow.visible = false;
    // "Next?" beside Gus's head, kept below the caption band
    if (t >= T0(18) + 0.5) { const s = toScreen(gus.localToWorld(V3(0.7, 1.25, 0)), cam); placeHud(bNext, cam, clamp(s.sx + 0.2, -0.5, 0.55), Math.min(s.sy - 0.05, SY(0.6)), 0.08, prog(t, T0(18) + 0.5, 0.4, ease.back)); }
    else bNext.visible = false;
  });

  // rain follows the camera (S14)
  on(t => { rainM.visible = t >= T0(14) && t < T0(15); });
  dir.post.push((t, cam) => { if (!rainM.visible) return; rainM.count = rainP.length; rainP.forEach((r, n) => { const y = cam.position.y + 20 - ((r.y0 + r.v * t) % 40); setInst(rainM, n, [cam.position.x + r.x, y, cam.position.z + r.z - 15], [0.035, 1.3, 0.035]); }); rainM.instanceMatrix.needsUpdate = true; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: wCrowns + 0.25, type: 'ding' }, { t: tFails + 0.9, type: 'thud' }, { t: tIfFell + 0.9, type: 'thud' }, { t: tIfFell + 2.2, type: 'thud' }, { t: wBlew + 1.0, type: 'thud' }, { t: T0(5) + 1.5, type: 'thud' }, { t: T0(18) + 0.5, type: 'pop' }, { t: wBow, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  if (CAMCHECK) {   // camera inside geometry / too close: raycast 6 directions with double-sided materials
    const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isSprite && o.material && !o.material.transparent) meshes.push(o); });
    const sides = new Map(); meshes.forEach(m => { sides.set(m, m.material.side); m.material.side = THREE.DoubleSide; });
    const rc = new THREE.Raycaster(), dirs = [V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0), V3(0, -1, 0), V3(0, 0, 1), V3(0, 0, -1)], bad = [];
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); scene.updateMatrixWorld(true);
      const vis = meshes.filter(m => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
      let inside = false, near = 99, inName = '';
      for (const d of dirs) { rc.set(camera.position, d); rc.far = 200; const h = rc.intersectObjects(vis, false)[0]; if (!h) continue; near = Math.min(near, h.distance); const n = h.face.normal.clone(); if (h.instanceId != null) { const im = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, im); n.transformDirection(im); } n.transformDirection(h.object.matrixWorld); if (n.dot(d) > 0.05 && h.object.geometry.type !== 'PlaneGeometry') { inside = true; inName = h.object.geometry.type + (h.object.isInstancedMesh ? 'I' : ''); } }
      if (inside || near < 0.5) bad.push(`${t.toFixed(1)}${inside ? 'IN:' + inName : ''}(${near.toFixed(2)})`);
    }
    meshes.forEach(m => (m.material.side = sides.get(m)));
    console.error('CAMCHECK ' + (bad.length ? bad.join(' ') : 'ok'));
  }
  if (ENDCHECK) {
    for (const t of [T0(18) + 0.6, T0(18) + 1.5, T0(18) + 2.5, END - 0.05]) {
      update(t); dir.apply(t); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = []; for (let a = 0; a < 24; a++) for (let b = 1; b < 12; b++) { const th = a / 24 * Math.PI * 2, ph = b / 12 * Math.PI; pts.push(V3(Math.sin(ph) * Math.cos(th) * 0.675, 0.6 + Math.cos(ph) * 0.45, Math.sin(ph) * Math.sin(th) * 0.45)); }
      const sc = pts.map(p => toScreen(gus.localToWorld(p), camera));
      const xs = sc.map(s => 0.5 + s.sx / 2), ys = sc.map(s => 0.5 - s.sy * 9 / 32);
      const head = toScreen(gus.localToWorld(V3(0.68, 1.47, 0)), camera), feet = toScreen(gus.localToWorld(V3(0.05, 0, 0)), camera), cen = toScreen(gus.localToWorld(V3(0, 0.6, 0)), camera);
      const all = []; gus.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) all.push(toScreen(o.localToWorld(V3(x, y, z)), camera)); } });
      const axs = all.map(s => 0.5 + s.sx / 2);
      console.error(`ENDCHECK t=${t.toFixed(2)} bodyW=${((Math.max(...xs) - Math.min(...xs)) * 100).toFixed(1)}% fullW=${((Math.max(...axs) - Math.min(...axs)) * 100).toFixed(1)}% centreY=${((0.5 - cen.sy * 9 / 32) * 100).toFixed(1)}% headTop=${((0.5 - head.sy * 9 / 32) * 100).toFixed(1)}% feetY=${((0.5 - feet.sy * 9 / 32) * 100).toFixed(1)}% centreX=${((0.5 + cen.sx / 2) * 100).toFixed(1)}% yawRel=${(GTURN * 180 / Math.PI).toFixed(0)}`);
    }
  }
  return { director: dir, update, sfx };
}

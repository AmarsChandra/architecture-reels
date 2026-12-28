// Bahla Fort, Oman: a mud-brick fort on stone foundations in a walled, falaj-watered oasis. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, sandTexture, rockTexture, palms } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + Math.min(fb, D(i) - 0.3); };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;
  const seeded = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  const mkTex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  scene.fog.near = 300; scene.fog.far = 1500;

  // ---------------- textures ----------------
  const plasterTex = (seed, base = [200, 160, 116]) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = seeded(seed);
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 160; k++) { const v = (R() - 0.5) * 34; g.fillStyle = `rgba(${base[0] + v},${base[1] + v * 0.9},${base[2] + v * 0.8},0.45)`; g.beginPath(); g.ellipse(R() * 256, R() * 256, 6 + R() * 26, 4 + R() * 14, R() * 3, 0, 7); g.fill(); }
    for (let k = 0; k < 30; k++) { g.strokeStyle = 'rgba(110,80,55,0.35)'; g.lineWidth = 1; g.beginPath(); let x = R() * 256, y = R() * 256; g.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (R() - 0.5) * 20; y += R() * 14; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 700; k++) { const v = R() * 60; g.fillStyle = `rgba(${130 + v},${100 + v},${70 + v},0.5)`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
    return mkTex(c); };
  const streakTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), R = seeded(77);
    for (let k = 0; k < 70; k++) { const x = R() * 256, w = 2 + R() * 7, l = 60 + R() * 196; const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(92,60,36,0.95)'); gr.addColorStop(1, 'rgba(92,60,36,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 0.4 + (R() - 0.5) * 6, l); g.closePath(); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
  const waterTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), R = seeded(5);
    g.fillStyle = '#3f8fae'; g.fillRect(0, 0, 64, 256);
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(220,245,255,${0.3 + R() * 0.5})`; g.fillRect(R() * 64, R() * 256, 4 + R() * 18, 2 + R() * 3); }
    return mkTex(c, 1, 1); })();
  const earthTex = sandTexture(4, [150, 118, 82], false); earthTex.repeat.set(160, 160);
  const desertTex = sandTexture(6, [206, 176, 130], false); desertTex.repeat.set(600, 600);
  const rT = rockTexture(17, [150, 132, 110]);
  const stoneMat = new THREE.MeshStandardMaterial({ map: rockTexture(23, [150, 138, 118]), roughness: 1 });
  const plaster = new THREE.MeshStandardMaterial({ map: plasterTex(3), roughness: 0.95 });
  const plaster2 = new THREE.MeshStandardMaterial({ map: plasterTex(8, [190, 150, 108]), roughness: 0.95 });
  const freshMat = new THREE.MeshStandardMaterial({ map: plasterTex(11, [214, 178, 134]), roughness: 0.9 });
  const darkMat = kit.mat(0x2a1f17);
  const woodMat = kit.mat(0x6a4a30);
  const fortMats = [plaster, plaster2];

  // ---------------- ground, oasis, mountains ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: desertTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const RW = a => 262 + 22 * Math.sin(3 * a) + 13 * Math.sin(5 * a + 1);          // oasis wall radius
  const wallPt = a => [Math.sin(a) * RW(a), Math.cos(a) * RW(a)];
  const oasisG = new THREE.Mesh(new THREE.CircleGeometry(1, 128), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 1 }));
  { const P = oasisG.geometry.attributes.position; for (let i = 1; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getY(i)); const r = RW(a) + 6; P.setXY(i, Math.sin(a) * r, Math.cos(a) * r); } }
  oasisG.rotation.x = -Math.PI / 2; oasisG.scale.set(1, -1, 1); oasisG.position.y = 0.03; oasisG.receiveShadow = true; scene.add(oasisG);
  // mountains to the north
  { const r = rng(31), N = 46, mg = new THREE.ConeGeometry(1, 1, 7, 3); mg.translate(0, 0.5, 0);
    { const P = mg.attributes.position, rr = rng(2); for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > 0.02 && y < 0.98) { P.setX(i, P.getX(i) * (0.85 + rr() * 0.35)); P.setZ(i, P.getZ(i) * (0.85 + rr() * 0.35)); P.setY(i, y + (rr() - 0.5) * 0.08); } } mg.computeVertexNormals(); }
    const mt = rockTexture(41, [146, 124, 100]); mt.repeat.set(4, 2);
    const mts = inst(scene, mg, new THREE.MeshStandardMaterial({ map: mt, roughness: 1, flatShading: true }), N, false);
    for (let i = 0; i < N; i++) { const x = (r() * 2 - 1) * 1100, z = -470 - r() * 520 - Math.abs(x) * 0.15; dm.position.set(x, -2, z); dm.rotation.set(0, r() * 3, 0); const s = 110 + r() * 170; dm.scale.set(s * (1.2 + r()), 90 + r() * 200, s); dm.updateMatrix(); mts.setMatrixAt(i, dm.matrix); }
    mts.instanceMatrix.needsUpdate = true; }
  // scattered rocks around the fort mound
  { const r = rng(12), N = 260, rocks = inst(scene, new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ map: rT, roughness: 1 }), N);
    for (let i = 0; i < N; i++) { const a = r() * TAU, rr = 46 + r() * 22; dm.position.set(Math.sin(a) * rr, 0.1, Math.cos(a) * rr); dm.rotation.set(r() * 3, r() * 3, 0); dm.scale.set(0.5 + r() * 1.6, 0.4 + r() * 0.8, 0.5 + r() * 1.4); dm.updateMatrix(); rocks.setMatrixAt(i, dm.matrix); }
    rocks.instanceMatrix.needsUpdate = true; }

  // ---------------- falaj ----------------
  const FX = -60, PORTAL = -120, FZ1 = 236;
  const CUL0 = 43.5, CUL1 = 46.5, HOLEZ = 45;                         // the gag culvert
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1.2, FZ1 - PORTAL), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.2, metalness: 0.1 }));
  waterTex.repeat.set(1, (FZ1 - PORTAL) / 6);
  water.rotation.x = -Math.PI / 2; water.position.set(FX, 0.33, (FZ1 + PORTAL) / 2); scene.add(water);
  const chanStone = kit.mat(0xa08868);
  for (const s of [-1, 1]) kit.box(scene, [0.32, 0.5, FZ1 - PORTAL], 0, [FX + s * 0.76, 0, (FZ1 + PORTAL) / 2], { material: chanStone });
  kit.box(scene, [1.25, 0.25, FZ1 - PORTAL], 0, [FX, 0, (FZ1 + PORTAL) / 2], { material: kit.mat(0x6a5844) });
  // portal where the underground stretch comes out
  const portal = new THREE.Group(); scene.add(portal); portal.position.set(FX, 0, PORTAL);
  kit.box(portal, [3.2, 2.2, 1.4], 0, [0, 0, -0.7], { material: stoneMat }); kit.box(portal, [1.3, 1.1, 0.3], 0, [0, 0, 0.02], { material: darkMat });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 1 })); mound.scale.set(4, 2.4, 3); mound.position.set(0, 0, -2.4);
  // access shafts above the underground stretch
  const SH = []; for (let z = PORTAL - 16; z > -430; z -= 17) SH.push(z);
  { const ring = inst(scene, new THREE.TorusGeometry(0.95, 0.45, 6, 12), kit.mat(0x9a8264), SH.length); const hole = inst(scene, new THREE.CircleGeometry(0.62, 12), darkMat, SH.length, false);
    SH.forEach((z, i) => { dm.position.set(FX, 0.2, z); dm.rotation.set(-Math.PI / 2, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); ring.setMatrixAt(i, dm.matrix); dm.position.y = 0.32; dm.updateMatrix(); hole.setMatrixAt(i, dm.matrix); });
    ring.instanceMatrix.needsUpdate = hole.instanceMatrix.needsUpdate = true; }
  // x-ray tunnel (S2 only)
  const xr = new THREE.Group(); scene.add(xr);
  const tubeMat = new THREE.MeshBasicMaterial({ color: 0x3fb0ff, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false });
  const tA = V3(FX, -4.5, -440), tB = V3(FX, 0.2, PORTAL);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, tA.distanceTo(tB), 10), tubeMat); m.position.copy(tA).lerp(tB, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), tB.clone().sub(tA).normalize()); m.renderOrder = 5; xr.add(m);
    SH.forEach(z => { const f = (z - tA.z) / (tB.z - tA.z), y = lerp(tA.y, tB.y, f); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, -y + 0.2, 6), new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false })); s.position.set(FX, y / 2, z); s.renderOrder = 5; xr.add(s); }); }
  const NFP = 70, flowP = inst(xr, new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe8fbff, depthTest: false, depthWrite: false, transparent: true }), NFP, false); flowP.renderOrder = 6;

  // fields along the channel
  { const r = rng(14), N = 140, fields = inst(scene, new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), N, false); const col = new THREE.Color(); let n = 0;
    for (let k = 0; k < 2000 && n < N; k++) { const x = FX + (r() < 0.5 ? -1 : 1) * (4 + r() * 70), z = -100 + r() * 330; if (Math.hypot(x, z) < 75 || Math.hypot(x, z) > RW(Math.atan2(x, z)) - 14) continue; if (Math.abs(z - HOLEZ) < 10 && Math.abs(x - FX) < 12) continue;
      dm.position.set(x, 0.06, z); dm.rotation.set(0, (r() - 0.5) * 0.2, 0); dm.scale.set(6 + r() * 8, 1, 4 + r() * 6); dm.updateMatrix(); fields.setMatrixAt(n, dm.matrix); fields.setColorAt(n, col.setHSL(0.22 + r() * 0.08, 0.45, 0.32 + r() * 0.12)); n++; }
    fields.count = n; fields.instanceMatrix.needsUpdate = true; fields.instanceColor.needsUpdate = true; }

  // ---------------- palms + houses ----------------
  const HZ = { x0: 14, x1: 170, z0: 72, z1: 200 };
  const palmOK = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(x, z);
    if (r < 72 || r > RW(a) - 10) return false;
    if (Math.abs(x - FX) < 2.2) return false;
    if (Math.abs(x) < 9 && z > 0) return false;
    if (x > HZ.x0 - 4 && x < HZ.x1 + 4 && z > HZ.z0 - 4 && z < HZ.z1 + 4) return false;
    if (Math.abs(x - FX) < 9 && Math.abs(z - HOLEZ) < 9) return false;
    return true;
  };
  const PALMS = []; { const r = rng(9); for (let k = 0; k < 12000 && PALMS.length < 1050; k++) { const x = (r() * 2 - 1) * 290, z = (r() * 2 - 1) * 290; if (!palmOK(x, z)) continue; PALMS.push([x, 0, z, 7 + r() * 6, r()]); }
    for (let z = 60; z < 232; z += 3.4) for (const s of [-1, 1]) { const x = FX + s * (2.6 + r() * 5); if (Math.abs(z - HOLEZ) < 9) continue; PALMS.push([x, 0, z + r() * 2, 6 + r() * 6, r()]); } }
  palms(scene, kit, PALMS, dm);
  const HOUSES = []; { const r = rng(44); for (let x = HZ.x0; x < HZ.x1; x += 9) for (let z = HZ.z0; z < HZ.z1; z += 9) { if (r() < 0.18 || (x - HZ.x0) % 27 < 2) continue; const h = r() < 0.4 ? 6.4 : 3.6; HOUSES.push({ p: [x + r() * 2, h / 2, z + r() * 2], s: [6 + r() * 2, h, 6 + r() * 2], ry: (r() - 0.5) * 0.1 }); } }
  instBoxes(scene, plaster2, HOUSES);
  instBoxes(scene, darkMat, HOUSES.filter((_, i) => i % 2 === 0).map(h => ({ p: [h.p[0], h.s[1] * 0.6, h.p[2] + h.s[2] / 2 + 0.02], s: [0.9, 1.1, 0.06] })), false);

  // road + cars through the south gate
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 420), kit.mat(0x8a8276)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.06, 270); scene.add(road);
  const cars = []; for (let k = 0; k < 6; k++) cars.push(kit.car(scene, [0, 0, 0], style.PALETTE.cars[k % 7], 0));

  // ---------------- oasis wall (sur): segments, 15 gates, 132 towers ----------------
  const GATES = []; for (let g = 0; g < 15; g++) GATES.push(((g / 15) * TAU + (g ? Math.sin(g * 7.1) * 0.08 : 0)));
  const nearGate = a => GATES.some(g => { let d = Math.abs(((a - g) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); return d * RW(a) < 4.5; });
  const SEG = []; { const n = 760; for (let j = 0; j < n; j++) { const a = j / n * TAU, a2 = (j + 1) / n * TAU; const [x1, z1] = wallPt(a), [x2, z2] = wallPt(a2); if (nearGate((a + a2) / 2)) continue;
    SEG.push({ a, p: [(x1 + x2) / 2, 0, (z1 + z2) / 2], L: Math.hypot(x2 - x1, z2 - z1) + 0.3, ry: Math.atan2(-(z2 - z1), x2 - x1) }); } }
  const sw1 = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), freshMat, SEG.length), sw0 = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), stoneMat, SEG.length);
  const TW = []; { for (let k = 0; k < 132; k++) { const a = (k + 0.5) / 132 * TAU; TW.push({ a, gate: false }); } GATES.forEach(g => { TW.push({ a: g - 5.2 / RW(g), gate: true }); TW.push({ a: g + 5.2 / RW(g), gate: true }); }); }
  const towG = new THREE.CylinderGeometry(2.4, 2.9, 1, 10).translate(0, 0.5, 0);
  const tw = inst(scene, towG, plaster2, TW.length), twCap = inst(scene, new THREE.CylinderGeometry(2.7, 2.7, 0.6, 10), plaster, TW.length);
  const setOasisWall = (grow, towerK) => {
    SEG.forEach((s, i) => { const k = grow(s.a); dm.position.set(...s.p); dm.rotation.set(0, s.ry, 0); dm.scale.set(s.L, Math.max(0.001, 6.0 * k), 2.6); dm.updateMatrix(); sw1.setMatrixAt(i, dm.matrix); dm.scale.set(s.L, Math.max(0.001, 1.4 * k), 3.2); dm.updateMatrix(); sw0.setMatrixAt(i, dm.matrix); });
    TW.forEach((w, i) => { const k = towerK(w); const [x, z] = wallPt(w.a); const h = w.gate ? 11 : 9.5; dm.position.set(x, 0, z); dm.rotation.set(0, 0, 0); const s = Math.max(0.001, k); dm.scale.set(s * (w.gate ? 1.25 : 1), h * s, s * (w.gate ? 1.25 : 1)); dm.updateMatrix(); tw.setMatrixAt(i, dm.matrix); dm.position.y = h * s + 0.2; dm.scale.set(s, s, s); dm.updateMatrix(); twCap.setMatrixAt(i, dm.matrix); });
    sw1.instanceMatrix.needsUpdate = sw0.instanceMatrix.needsUpdate = tw.instanceMatrix.needsUpdate = twCap.instanceMatrix.needsUpdate = true;
  };

  // ---------------- the fort ----------------
  const VERTS = [[-34, 22], [10, 34], [36, 10], [28, -26], [-8, -34], [-36, -8]];
  const PL_H = 2.6, WL_H = 8, TOPY = PL_H + WL_H;
  const fort = new THREE.Group(); scene.add(fort);
  const fortParts = [];                                    // { obj, t-order } to rise
  const EDGES = VERTS.map((v, i) => { const w = VERTS[(i + 1) % VERTS.length]; const dx = w[0] - v[0], dz = w[1] - v[1], L = Math.hypot(dx, dz); const c = [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2]; let nx = dz / L, nz = -dx / L; if (nx * c[0] + nz * c[1] < 0) { nx = -nx; nz = -nz; } return { v, w, L, c, ry: Math.atan2(-dz, dx), n: [nx, nz], d: [dx / L, dz / L] }; });
  const wallMeshes = [];
  EDGES.forEach((e, i) => {
    const g = new THREE.Group(); fort.add(g); g.position.set(e.c[0], 0, e.c[1]); g.rotation.y = e.ry;
    const pl = kit.box(g, [e.L, PL_H, 3.4], 0, [0, 0, 0], { material: stoneMat });
    const wl = kit.box(g, [e.L, WL_H, 2.6], 0, [0, PL_H, 0], { material: fortMats[i % 2] });
    wallMeshes.push(pl, wl); e.g = g; fortParts.push(g);
  });
  // merlons on every wall top (outer edge)
  const MER = []; EDGES.forEach((e, ei) => { const n = Math.floor((e.L - 8) / 1.7); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; const x = lerp(e.v[0], e.w[0], f) * 1 + 0, z = lerp(e.v[1], e.w[1], f); const ox = e.n[0] * 0.95, oz = e.n[1] * 0.95; MER.push({ ei, f, p: [x + ox, z + oz], ry: e.ry, v: (k * 37 % 11) / 11 }); } });
  const merM = inst(fort, new THREE.BoxGeometry(0.95, 1.2, 0.55).translate(0, 0.6, 0), plaster, MER.length);
  // corner towers
  const TOW_R = 4.4, TOW_H = 13;
  const towers = VERTS.map((v, i) => { const g = new THREE.Group(); fort.add(g); g.position.set(v[0], 0, v[1]); return g; });
  const HT_I = 2, CT_I = 1;
  const capRing = (g, y, r, n = 14) => { for (let k = 0; k < n; k++) { const a = k / n * TAU; kit.box(g, [0.9, 1.1, 0.6], 0, [Math.sin(a) * r, y, Math.cos(a) * r], { material: plaster }).rotation.y = a; } };
  const CT_DRUMS = [];
  towers.forEach((g, i) => {
    if (i !== HT_I) { const p = new THREE.Mesh(new THREE.CylinderGeometry(TOW_R + 0.8, TOW_R + 1.0, PL_H + 0.4, 18), stoneMat); p.position.y = (PL_H + 0.4) / 2; p.castShadow = p.receiveShadow = true; g.add(p); wallMeshes.push(p); }
    if (i === HT_I) return;
    if (i === CT_I) { for (let k = 0; k < 4; k++) { const d = new THREE.Group(); g.add(d); const m = new THREE.Mesh(new THREE.CylinderGeometry(TOW_R - 0.2 * (k + 1), TOW_R - 0.2 * k, TOW_H / 4, 16), plaster2); m.castShadow = m.receiveShadow = true; d.add(m); if (k === 3) capRing(d, TOW_H / 8, TOW_R - 0.7, 12); d.userData.base = V3(0, PL_H + 0.4 + TOW_H / 8 + k * TOW_H / 4, 0); d.position.copy(d.userData.base); CT_DRUMS.push(d); } return; }
    const m = new THREE.Mesh(new THREE.CylinderGeometry(TOW_R - 0.8, TOW_R, TOW_H, 18), i % 2 ? plaster : plaster2); m.position.y = PL_H + 0.4 + TOW_H / 2; m.castShadow = m.receiveShadow = true; g.add(m); wallMeshes.push(m);
    capRing(g, PL_H + 0.4 + TOW_H, TOW_R - 1.1);
    kit.box(g, [0.7, 1.2, 0.2], 0, [0, PL_H + 7, TOW_R - 0.25], { material: darkMat });
  });
  // keep + tall inner tower + rooms
  const inner = new THREE.Group(); fort.add(inner);
  kit.box(inner, [20, PL_H, 24], 0, [-6, 0, -6], { material: stoneMat });
  const keep = kit.box(inner, [18, 15, 22], 0, [-6, PL_H, -6], { material: plaster }); wallMeshes.push(keep);
  for (let k = 0; k < 4; k++) { kit.box(inner, [0.8, 1.4, 0.2], 0, [-12 + k * 4, PL_H + 10, 5.05], { material: darkMat }); kit.box(inner, [0.2, 1.4, 0.8], 0, [3.05, PL_H + 10, -14 + k * 5], { material: darkMat }); }
  { const it = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5, 25, 18), plaster2); it.position.set(10, 12.5, -12); it.castShadow = it.receiveShadow = true; inner.add(it); wallMeshes.push(it); }
  { const g = new THREE.Group(); inner.add(g); g.position.set(10, 0, -12); capRing(g, 25, 3.5); }
  const ROOMS = [[14, 4, 8], [-20, 12, 7], [4, 18, 6], [20, -6, 7], [-16, -20, 6]].map(([x, z, s]) => ({ p: [x, 2.5, z], s: [s, 5, s * 0.8] }));
  instBoxes(inner, plaster2, ROOMS);
  const roofs = ROOMS.map(r => { const g = new THREE.Group(); inner.add(g); g.position.set(r.p[0], 5.05, r.p[2]); for (let k = 0; k < 6; k++) kit.box(g, [r.s[0] + 0.4, 0.22, r.s[2] / 6 - 0.05], 0, [0, 0, -r.s[2] / 2 + (k + 0.5) * r.s[2] / 6], { material: woodMat }); return g; });
  const court = new THREE.Mesh(new THREE.CircleGeometry(34, 24), kit.mat(0xb89a74)); court.rotation.x = -Math.PI / 2; court.position.y = 0.05; inner.add(court);
  // drains (spouts) on wall tops
  const drains = []; EDGES.forEach(e => { for (const f of [0.3, 0.7]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.6, 8), woodMat); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); m.position.z = 0.8; fort.add(g); g.position.set(lerp(e.v[0], e.w[0], f) + e.n[0] * 1.3, TOPY - 0.6, lerp(e.v[1], e.w[1], f) + e.n[1] * 1.3); g.rotation.y = Math.atan2(e.n[0], e.n[1]); drains.push(g); } });
  // gate on the south face (edge 0)
  { const e = EDGES[0]; kit.box(e.g, [3.2, 4.2, 0.3], 0, [6, PL_H - 2.2, 1.75], { material: woodMat }); }

  // ---------------- hero tower demo (S3-S5) ----------------
  const HTP = V3(...[VERTS[HT_I][0], 0, VERTS[HT_I][1]]);
  const ht = towers[HT_I];
  const brickMat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  const NB_C = 22, NV_C = 14, NR_C = 20;                  // bricks per course, naive courses, real courses
  const brickGeo = new THREE.BoxGeometry(1.2, 0.48, 0.7);
  const naive = inst(ht, brickGeo, brickMat, NB_C * NV_C), real = inst(ht, brickGeo, brickMat, NB_C * NR_C);
  const BRV = []; { const r = rng(7); for (let i = 0; i < NB_C * Math.max(NV_C, NR_C); i++) BRV.push(r()); }
  { const col = new THREE.Color(); for (let i = 0; i < NB_C * NR_C; i++) { real.setColorAt(i, col.setHSL(0.07, 0.42, 0.36 + BRV[i] * 0.12)); if (i < NB_C * NV_C) naive.setColorAt(i, col.setHSL(0.07, 0.42, 0.36 + BRV[i] * 0.12)); } real.instanceColor.needsUpdate = naive.instanceColor.needsUpdate = true; }
  const stonesM = inst(ht, new THREE.BoxGeometry(1.5, 0.52, 1.0), stoneMat, 20 * 5);
  const htPlaster = new THREE.Mesh(new THREE.CylinderGeometry(TOW_R - 0.6, TOW_R + 0.2, 1, 20).translate(0, 0.5, 0), plaster); htPlaster.castShadow = htPlaster.receiveShadow = true; ht.add(htPlaster); htPlaster.position.y = PL_H + 0.4;
  const htCap = new THREE.Group(); ht.add(htCap); capRing(htCap, 0, TOW_R - 1.0); htCap.position.y = PL_H + 0.4 + NR_C * 0.5 + 0.55;
  const wetPatch = new THREE.Mesh(new THREE.CircleGeometry(7, 24), new THREE.MeshBasicMaterial({ color: 0x3a2a1a, transparent: true, opacity: 0, depthWrite: false })); wetPatch.rotation.x = -Math.PI / 2; wetPatch.position.y = 0.08; ht.add(wetPatch);
  const piles = new THREE.Group(); scene.add(piles); piles.position.copy(HTP);
  { const r = rng(55), L = [], LS = [];
    for (let p = 0; p < 16; p++) { const a = r() * TAU, rr = 7 + r() * 6; const cx = Math.sin(a) * rr, cz = Math.cos(a) * rr, ry = r() * 3;
      if (p % 4 === 3) { LS.push({ p: [cx, 0.35, cz], s: [1.6, 0.7, 1.0], ry, c: 0xd8c070 }); continue; }
      for (let k = 0; k < 12; k++) { const lx = (k % 3) * 0.72 - 0.72, ly = Math.floor(k / 6) * 0.3 + 0.15, lz = (Math.floor(k / 3) % 2) * 0.45; const c = Math.cos(ry), sn = Math.sin(ry);
        L.push({ p: [cx + lx * c + lz * sn, ly, cz - lx * sn + lz * c], s: [0.68, 0.28, 0.42], ry, c: new THREE.Color().setHSL(0.07, 0.42, 0.34 + r() * 0.12).getHex() }); } }
    instBoxes(piles, new THREE.MeshStandardMaterial({ roughness: 0.95 }), L); instBoxes(piles, new THREE.MeshStandardMaterial({ roughness: 1 }), LS); }
  const NCR = 24, crumbs = inst(ht, new THREE.DodecahedronGeometry(0.3, 0), kit.mat(0x6a4a30), NCR, false);

  // ---------------- erosion / repair props ----------------
  const E1 = EDGES[1], E0 = EDGES[0];
  const streakMat = new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0, depthWrite: false });
  const streaks = EDGES.map(e => { const m = new THREE.Mesh(new THREE.PlaneGeometry(e.L - 2, WL_H), streakMat); m.position.set(0, PL_H + WL_H / 2, 1.33 * Math.sign(e.n[0] * Math.sin(-e.ry) * 0 + 1)); e.g.add(m); return m; });
  // make each streak plane face outward: the group's local +z points to world (sin ry?) -> fix by testing
  EDGES.forEach((e, i) => { const lz = V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), e.ry); const s = lz.x * e.n[0] + lz.z * e.n[1] > 0 ? 1 : -1; e.out = s; streaks[i].position.z = 1.33 * s; streaks[i].rotation.y = s > 0 ? 0 : Math.PI; });
  const fresh = new THREE.Mesh(new THREE.PlaneGeometry(1, WL_H).translate(0.5, 0, 0), freshMat); E1.g.add(fresh); fresh.position.set(-(E1.L - 2) / 2, PL_H + WL_H / 2, 1.36 * E1.out); fresh.rotation.y = E1.out > 0 ? 0 : Math.PI; if (E1.out < 0) fresh.position.x = (E1.L - 2) / 2;
  const NDR = 40, drips = inst(E1.g, new THREE.SphereGeometry(0.07, 6, 5), kit.mat(0x6a4830), NDR, false);
  const ladders = [], plasterers = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); E1.g.add(g); const x = -8 + k * 8; g.position.set(x, 0, 2.4 * E1.out); g.rotation.x = -0.18 * E1.out;
    for (const s of [-0.45, 0.45]) kit.box(g, [0.12, 9, 0.12], 0, [s, 0, 0], { material: woodMat }); for (let r = 0; r < 12; r++) kit.box(g, [0.9, 0.08, 0.08], 0, [0, 0.5 + r * 0.72, 0], { material: woodMat });
    ladders.push(g); const f = folk(kit, scene, [0xf2f0ea, 0xe8e4d8, 0xd8cfb8][k], k, { legsC: 0xe8e4d8 }); plasterers.push(f); }
  const CEM = []; { const r = rng(91); for (let k = 0; k < 9; k++) CEM.push({ x: (r() - 0.5) * (E0.L - 8), y: PL_H + 1 + r() * (WL_H - 2.5), w: 1.6 + r() * 2.6, h: 1.2 + r() * 1.8, stone: k % 3 === 2 }); }
  const cement = CEM.map(c => { const m = kit.box(E0.g, [c.w, c.h, 0.25], 0, [c.x, c.y - c.h / 2, 1.38 * E0.out], { material: c.stone ? stoneMat : kit.mat(0x9a9a98) }); m.position.y = c.y; m.geometry.translate(0, -c.h / 2, 0); return m; });
  const dust = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xc8a882, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); dust.push(m); }

  // storm clouds + rain (from Shali)
  const NC = 60, clouds = inst(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x5f6670, roughness: 1, transparent: true, opacity: 0.92, depthWrite: false }), NC, false);
  const CL = []; { const r = rng(21); for (let i = 0; i < NC; i++) CL.push([(r() * 2 - 1) * 170, 52 + r() * 18, (r() * 2 - 1) * 150, 14 + r() * 14, r()]); }
  const NRn = 600, rain = inst(scene, new THREE.BoxGeometry(0.05, 1.3, 0.05), kit.mat(0xdfeaf4, { transparent: true, opacity: 0.75 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const stormTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#59616b'); gr.addColorStop(0.6, '#8d949b'); gr.addColorStop(1, '#9aa0a5'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  // ---------------- people ----------------
  const robes = [0xf2f0ea, 0xe8e4d8, 0xd8cfb8, 0x8a6a48, 0x6f7f8a, 0xf6f3ec, 0xc8b89a];
  const farmers = []; for (let k = 0; k < 6; k++) farmers.push(folk(kit, scene, robes[k % 7], k * 1.3, { legsC: robes[k % 7] }));
  const walkers = []; for (let k = 0; k < 10; k++) walkers.push(folk(kit, scene, robes[(k + 2) % 7], k * 0.9, { legsC: robes[(k + 2) % 7] }));
  const crew = []; for (let k = 0; k < 4; k++) crew.push(folk(kit, scene, robes[(k + 4) % 7], k, { legsC: robes[(k + 4) % 7] }));
  const carriers = []; for (let k = 0; k < 5; k++) { const f = folk(kit, scene, robes[k % 7], k * 1.4, { legsC: robes[k % 7] }); kit.box(f.userData.body, [0.7, 0.3, 0.5], 0x8a6040, [0, 1.8, 0]); f.userData.arms.forEach(a => (a.rotation.z = Math.PI * 0.9)); carriers.push(f); }

  // ---------------- Gus + leaf boat ----------------
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const boat = new THREE.Group(); scene.add(boat);
  { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6fa040, roughness: 0.8, side: THREE.DoubleSide })); m.scale.set(0.55, 0.5, 1.4); m.rotation.x = Math.PI; m.position.y = 0.12; m.castShadow = true; boat.add(m);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 5), woodMat); mast.position.y = 0.3; boat.add(mast);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.26), new THREE.MeshStandardMaterial({ color: 0xf6efe0, side: THREE.DoubleSide })); sail.position.set(0, 0.34, 0.02); sail.rotation.y = Math.PI / 2; boat.add(sail); }
  const cover = kit.box(scene, [2.3, 0.45, CUL1 - CUL0], 0, [FX, 0.5, (CUL0 + CUL1) / 2], { material: stoneMat });
  kit.box(scene, [8, 0.42, CUL1 - CUL0 - 0.6], 0, [FX - 5.2, 0.03, (CUL0 + CUL1) / 2], { material: new THREE.MeshStandardMaterial({ map: earthTex, roughness: 1 }) });   // footpath
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), darkMat); hole.rotation.x = -Math.PI / 2; hole.position.set(FX, 0.96, HOLEZ); scene.add(hole);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 6, 16), stoneMat); rim.rotation.x = -Math.PI / 2; rim.position.set(FX, 0.97, HOLEZ); scene.add(rim);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    oman: lab('OMAN', { color: '#ffe2a8' }), mud: lab('A FORT OF MUD?', { color: '#ffcf7a' }),
    bahla: lab('BAHLA OASIS', { color: '#c8ff8a' }), mtns: lab('FOOT OF THE MOUNTAINS', { color: '#fff2c8' }),
    falaj: lab('FALAJ', { color: '#9fe0ff' }), grav: lab('FLOWS BY GRAVITY', { color: '#fff2c8' }),
    quick: lab('THE QUICK PLAN', { color: '#fff2c8' }), dirt: lab('BRICKS ON BARE DIRT', { color: '#ffcf7a' }),
    damp: lab('DAMP SOAKS UP', { color: '#9fe0ff' }), crum: lab('CRUMBLES', { color: '#ff9a7a' }),
    stone: lab('STONE BASE', { color: '#e8e8e8' }), brick: lab('MUD + STRAW BRICK', { color: '#ffcf7a' }), plas: lab('MUD PLASTER', { color: '#fff2c8' }),
    whole: lab('THE WHOLE OASIS', { color: '#c8ff8a' }), km: lab('≈ 12 KM WALL', { color: '#ffcf7a' }),
    gates: lab('15 GATES', { color: '#fff2c8' }), towers: lab('132 WATCHTOWERS', { color: '#ffcf7a' }),
    rare: lab('RAIN IS RARE…', { color: '#bfe3ff' }), heavy: lab('…BUT HEAVY', { color: '#ff9a7a' }),
    wash: lab('MUD WASHES OFF', { color: '#ff9a7a' }), slump: lab('TOPS SLUMP', { color: '#ff9a7a' }),
    skin: lab('SACRIFICIAL SKIN', { color: '#ffcf7a' }), renew: lab('RENEWED AGAIN & AGAIN', { color: '#fff2c8' }),
    y88: lab('1988', { color: '#ffcf7a' }), danger: lab('ENDANGERED LIST', { color: '#ff7a6a' }),
    crash: lab('TOWER DOWN', { color: '#ff9a7a' }),
    cem: lab('CEMENT + STONE', { color: '#e0e0e0' }), wrong: lab('WRONG FIX', { color: '#ff7a6a' }),
    y95: lab('1995', { color: '#ffcf7a' }), earth: lab('EARTH ONLY', { color: '#c8ff8a' }), rd: lab('NEW ROOFS + DRAINS', { color: '#fff2c8' }),
    y04: lab('2004', { color: '#ffcf7a' }), off: lab('OFF THE DANGER LIST', { color: '#9effa8' }),
    title: lab('BAHLA FORT'), sub: lab('Bahla, Oman'), sub2: lab('mud brick on stone', { color: '#fff2c8' }),
  };
  const B = { hey: kit.bubble(scene, 'Hey!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.hey, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const omanT = wt(/oman/i, 0, 1.9), mudT = wt(/mud/i, 0, 4.0);
  const bahT = wt(/bahla/i, 1, 0.5), mtT = wt(/mountain/i, 1, 2.8);
  const falT = wt(/falaj|phal/i, 2, 1.0), undT = wt(/underground/i, 2, 2.2), gravT = wt(/gravity/i, 2, 4.2);
  const quickT = wt(/quick/i, 3, 0.3), stackT = wt(/stack/i, 3, 1.0), dirtT = wt(/dirt/i, 3, 2.6);
  const dampT = wt(/damp/i, 4, 1.4), soakT = wt(/soak/i, 4, 2.2), crumT = wt(/crumbl/i, 4, 3.2);
  const stoneT = wt(/stone/i, 5, 0.8), brickT = wt(/brick/i, 5, 2.4), plasT = wt(/coated|plaster/i, 5, 3.4);
  const wholeT = wt(/whole/i, 6, 1.4), kmT = wt(/twelve|12/i, 6, 2.8);
  const gatesT = wt(/fifteen|15/i, 7, 0.4), towT = wt(/hundred|132/i, 7, 1.4);
  const launchT = wt(/launch/i, 8, 0.4), duckT = wt(/ducks/i, 8, 2.2), wrongT = wt(/wrong/i, 8, 3.8);
  const rareT = wt(/rare/i, 9, 1.4), stormT = wt(/storm/i, 9, 2.6);
  const washT = wt(/wash/i, 10, 0.6), slumpT = wt(/slump/i, 10, 2.6);
  const skinT = wt(/sacrificial/i, 11, 1.2), renewT = wt(/renewed/i, 11, 2.6);
  const y88T = wt(/nineteen|1988/i, 12, 1.6), dangerT = wt(/endangered/i, 12, 3.6);
  const crashT = wt(/crash/i, 13, 2.2);
  const cemT = wt(/cement/i, 14, 1.0), wrongFixT = wt(/wrong/i, 14, 3.4);
  const y95T = wt(/nineteen|1995/i, 15, 0.5), earthT = wt(/earth/i, 15, 1.8), roofT = wt(/roofs/i, 15, 3.6);
  const y04T = wt(/two|2004/i, 16, 1.2), offT = wt(/endangered|off/i, 16, 3.2);
  const RAIN0 = T0(9) + 0.5, RAIN1 = T0(11) + 0.2;
  const RAINB0 = T0(13) - 0.1, RAINB1 = crashT + 0.4;
  const HT0 = T0(3) + 0.15;                     // naive build start
  const fortRise0 = T0(5) + D(5) - 1.3;

  let skyTex = null;
  const GP = V3(-6, 1.1, 47);                    // Gus's boulder in front of the south face
  const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ map: rT, roughness: 1 })); boulder.scale.set(1.4, 0.75, 1.2); boulder.position.set(GP.x, 0.35, GP.z); boulder.castShadow = boulder.receiveShadow = true; scene.add(boulder);
  GP.y = 1.02;

  on(t => {
    // ----- light: day, storm, golden -----
    const gold = prog(t, T0(17) - 0.3, 1.4);
    if (skyTex && scene.background !== skyTex) scene.background = skyTex;
    setGolden(gold);
    skyTex = scene.background;
    const sA = t >= T0(9) && t < T0(11) + 0.6 ? clamp(Math.min(prog(t, T0(9), 1.2), 1 - prog(t, T0(11) - 0.2, 0.8))) : 0;
    const sB = t >= T0(13) && t < T0(14) ? clamp(Math.min(prog(t, T0(13), 0.6), 1 - prog(t, crashT + 0.5, 0.6))) : 0;
    const stormK = Math.max(sA, sB);
    if (stormK > 0.5) scene.background = stormTex;
    sun.intensity = lerp(2.6, 0.5, stormK); hemi.intensity = lerp(1.5 - 0.5 * gold, 0.95, stormK);
    if (stormK > 0) { scene.fog.color.set('#8f969c').lerp(new THREE.Color(style.PALETTE.skyHorizon), 1 - stormK); scene.fog.near = lerp(300, 70, stormK); scene.fog.far = lerp(1500, 520, stormK); }
    else { scene.fog.near = 300; scene.fog.far = 1500; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, 0, 0];
    if (t < T0(1)) focus = [FX, 0, 180]; else if (t < T0(2)) focus = [-40, 0, 40]; else if (t < T0(3)) focus = [FX, 0, -180]; else if (t >= T0(8) && t < T0(9)) focus = [FX, 0, HOLEZ]; else if (t >= T0(6) && t < T0(8)) focus = [0, 0, 120];
    sun.target.position.set(...focus);
    sun.position.set(focus[0] + 120 + 120 * gold, 200 - 140 * gold, focus[2] + 140);

    // ----- water + x-ray flow -----
    waterTex.offset.y = -t * 0.9;
    xr.visible = t >= T0(2) && t < T0(3);
    if (xr.visible) { const k = prog(t, T0(2) + 0.3, 0.8); tubeMat.opacity = 0.8 * k; for (let i = 0; i < NFP; i++) { const f = ((i / NFP) + t * 0.08) % 1; dm.position.copy(tA).lerp(tB, f); dm.rotation.set(0, 0, 0); dm.scale.setScalar(k); dm.updateMatrix(); flowP.setMatrixAt(i, dm.matrix); } flowP.instanceMatrix.needsUpdate = true; }

    // ----- farmers along the channel, walkers on lanes, cars on the road -----
    farmers.forEach((p, k) => { const v = t < T0(3) || (t >= T0(6) && t < T0(9)) || t >= T0(16); p.visible = v; if (!v) return; const z = 200 - k * 26 - ((t * 1.1 + k * 7) % 22); p.position.set(FX + (k % 2 ? 1.6 : -1.6), 0, z); p.rotation.y = -Math.PI / 2; p.userData.walk(t, true); });
    walkers.forEach((p, k) => { const v = t >= T0(6); p.visible = v; if (!v) return; const c = ((t * 0.012 + k / 10) % 1); const z = lerp(60, 300, k % 2 ? c : 1 - c); p.position.set(k % 2 ? 4.2 : -4.2, 0, z); p.rotation.y = k % 2 ? -Math.PI / 2 : Math.PI / 2; p.userData.walk(t, true); });
    cars.forEach((c, k) => { const dirn = k % 2 ? 1 : -1, c0 = ((t * 0.035 + k / 6) % 1); c.position.set(dirn * 1.7, 0, dirn > 0 ? lerp(70, 470, c0) : lerp(470, 70, c0)); c.rotation.y = dirn > 0 ? -Math.PI / 2 : Math.PI / 2; });

    // ----- oasis wall -----
    const wallOn = t >= T0(6);
    sw1.visible = sw0.visible = tw.visible = twCap.visible = wallOn;
    if (wallOn) {
      const gk = t >= T0(7) ? 1 : prog(t, T0(6) + 0.3, kmT - T0(6) + 0.6, ease.inOut);
      const tpop = w => { const rel = ((w.a + 0.15) % TAU + TAU) % TAU / TAU; return T0(7) + 0.1 + rel * 3.2; };
      setOasisWall(a => { const rel = ((a - 1.6) % TAU + TAU) % TAU / TAU; return clamp((gk * 1.08 - rel) / 0.08); }, w => (w.gate ? (t >= T0(6) ? Math.min(1, gk * 3 > 1 ? 1 : 0.001) * (((w.a - 1.6) % TAU + TAU) % TAU / TAU < gk ? 1 : 0.001) : 0.001) : (t >= T0(7) ? pk(t, tpop(w), 0.4) : (t >= T0(8) ? 1 : 0.001))));
    }

    // ----- hero tower demo -----
    const naiveOn = t >= T0(3) && t < T0(5);
    naive.visible = naiveOn; crumbs.visible = naiveOn && t > crumT - 0.2;
    if (naiveOn) {
      const sag = prog(t, crumT + 0.1, 1.1, ease.in), dampH = 3.6 * prog(t, dampT - 0.2, crumT - dampT + 0.4);
      const col = new THREE.Color();
      for (let c = 0; c < NV_C; c++) for (let j = 0; j < NB_C; j++) { const i = c * NB_C + j; const tc = HT0 + c * ((dirtT + 0.3 - HT0) / NV_C) + BRV[i] * 0.12; const k = t < tc ? 0 : clamp((t - tc) / 0.18);
        const a = (j + (c % 2) * 0.5) / NB_C * TAU; let r = TOW_R, y = 0.25 + c * 0.5, s = k;
        if (c < 3) { const ck = prog(t, crumT - 0.1 + BRV[i] * 0.5, 0.6, ease.in); r += ck * 2.5; y -= ck * 0.3; s *= 1 - ck * 0.9; } else { y -= sag * 1.4 + 0.25 * sag * Math.sin(a + 0.7); }
        const tilt = sag * 0.12 * y;
        dm.position.set(Math.sin(a) * r + tilt, y, Math.cos(a) * r); dm.rotation.set(0, a, (c >= 3 ? sag * 0.1 : 0)); dm.scale.setScalar(Math.max(0.001, s)); dm.updateMatrix(); naive.setMatrixAt(i, dm.matrix);
        naive.setColorAt(i, col.setHSL(0.08, 0.38, (0.36 + BRV[i] * 0.12) * (y < dampH ? 0.5 : 1))); }
      naive.instanceMatrix.needsUpdate = true; naive.instanceColor.needsUpdate = true;
      wetPatch.material.opacity = 0.55 * prog(t, dampT - 0.4, 1.0);
      for (let i = 0; i < NCR; i++) { const f = clamp((t - crumT - BRV[i] * 0.6) / 0.9); const a = i / NCR * TAU; dm.position.set(Math.sin(a) * (TOW_R + f * 3), Math.max(0.15, 1.2 - f * f * 1.4 + f * 0.8 - f), Math.cos(a) * (TOW_R + f * 3)); dm.rotation.set(f * 5, i, 0); dm.scale.setScalar(f > 0 ? 1 : 0.001); dm.updateMatrix(); crumbs.setMatrixAt(i, dm.matrix); }
      crumbs.instanceMatrix.needsUpdate = true;
    } else wetPatch.material.opacity = 0;
    const realOn = t >= T0(5);
    stonesM.visible = real.visible = htPlaster.visible = htCap.visible = realOn;
    if (realOn) {
      const sEnd = brickT - 0.15;
      for (let c = 0; c < 5; c++) for (let j = 0; j < 20; j++) { const i = c * 20 + j; const tc = T0(5) + 0.2 + (c / 5) * (sEnd - T0(5) - 0.3) + BRV[i] * 0.1; const k = pk(t, tc, 0.3); const a = (j + (c % 2) * 0.5) / 20 * TAU;
        dm.position.set(Math.sin(a) * (TOW_R + 0.6), 0.26 + c * 0.52, Math.cos(a) * (TOW_R + 0.6)); dm.rotation.set(0, a, 0); dm.scale.setScalar(Math.max(0.001, k)); dm.updateMatrix(); stonesM.setMatrixAt(i, dm.matrix); }
      stonesM.instanceMatrix.needsUpdate = true;
      const pK = prog(t, plasT - 0.1, 1.0, ease.inOut);
      const showBricks = pK < 1;
      real.visible = showBricks;
      if (showBricks) { for (let c = 0; c < NR_C; c++) for (let j = 0; j < NB_C; j++) { const i = c * NB_C + j; const tc = brickT - 0.1 + (c / NR_C) * Math.max(0.6, plasT - brickT - 0.2) + BRV[i] * 0.08; const k = t < tc ? 0 : clamp((t - tc) / 0.15); const a = (j + (c % 2) * 0.5) / NB_C * TAU; const rr = TOW_R - c * 0.035;
        dm.position.set(Math.sin(a) * rr, PL_H + 0.4 + 0.25 + c * 0.5, Math.cos(a) * rr); dm.rotation.set(0, a, 0); dm.scale.setScalar(Math.max(0.001, k)); dm.updateMatrix(); real.setMatrixAt(i, dm.matrix); }
        real.instanceMatrix.needsUpdate = true; }
      htPlaster.scale.y = Math.max(0.001, NR_C * 0.5 * pK); htPlaster.visible = pK > 0.001;
      htCap.scale.setScalar(Math.max(0.001, pk(t, plasT + 1.0, 0.4)));
    }

    // ----- rest of the fort rises at the end of S5 -----
    const fk = t >= T0(6) ? 1 : prog(t, fortRise0, 1.2, ease.out);
    const fortOn = t >= fortRise0;
    [...EDGES.map(e => e.g), ...towers.filter((_, i) => i !== HT_I), inner].forEach(g => { g.visible = fortOn; g.scale.y = Math.max(0.001, fk); });
    merM.visible = fortOn;

    // merlon state: slump on E1 (S10-S11), missing (S12-S14)
    const slumpK = t >= T0(10) && t < T0(12) ? prog(t, slumpT - 0.6, 1.2) : 0;
    const raggedK = t >= T0(12) && t < T0(15) + 1.2 ? (t < T0(15) ? 1 : 1 - prog(t, earthT - 0.3, 1.2)) : 0;
    const restoreX = t >= T0(11) ? prog(t, T0(11) + 0.3, D(11) - 0.6, ease.inOut) : 0;
    MER.forEach((m, i) => { let sy = 1, sx = 1;
      if (m.ei === 1 && slumpK > 0) { const restored = t >= T0(11) && (E1.out > 0 ? m.f : 1 - m.f) < restoreX; const k = restored ? 0 : slumpK; sy = 1 - 0.65 * k; sx = 1 + 0.4 * k; }
      if (raggedK > 0 && m.v < 0.4) { sy = Math.max(0.001, 1 - raggedK); }
      dm.position.set(m.p[0], TOPY, m.p[1]); dm.rotation.set(0, m.ry, 0); dm.scale.set(sx, sy, sx); dm.updateMatrix(); merM.setMatrixAt(i, dm.matrix); });
    merM.instanceMatrix.needsUpdate = true;

    // streaks
    const streakE1 = t >= T0(10) && t < T0(12) ? prog(t, washT - 0.3, 1.4) : 0;
    streakMat.opacity = Math.max(streakE1, raggedK * 0.85);
    streaks.forEach((m, i) => { m.visible = (i === 1 && streakE1 > 0) || raggedK > 0; });
    // fresh plaster sweep (S11)
    fresh.visible = t >= T0(11) && t < T0(12); if (fresh.visible) fresh.scale.x = Math.max(0.001, (E1.L - 2) * restoreX);
    drips.visible = t >= T0(10) && t < T0(11);
    if (drips.visible) { for (let i = 0; i < NDR; i++) { const f = ((t * 0.7 + i / NDR * 3.1) % 1); dm.position.set((((i * 37) % 100) / 100 - 0.5) * (E1.L - 4), TOPY - f * WL_H, 1.45 * E1.out); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1.8, 1); dm.updateMatrix(); drips.setMatrixAt(i, dm.matrix); } drips.instanceMatrix.needsUpdate = true; }
    const ladOn = t >= T0(11) && t < T0(12);
    ladders.forEach((g, k) => { g.visible = ladOn; });
    plasterers.forEach((p, k) => { p.visible = ladOn; if (!ladOn) return; const lp = V3(-8 + k * 8 + 0.0, 4.2 + k * 0.8, 2.75 * E1.out).applyAxisAngle(V3(0, 1, 0), E1.ry).add(E1.g.position); p.position.copy(lp); p.rotation.y = E1.ry + (E1.out > 0 ? Math.PI / 2 : -Math.PI / 2); p.userData.walk(t, false); p.userData.arms[0].rotation.z = 1.6 + 0.6 * Math.sin(t * 7 + k); p.userData.arms[0].rotation.x = 0.5 * Math.sin(t * 5 + k); });

    // fort tint while ragged
    const tint = 1 - 0.18 * raggedK; plaster.color.setScalar(tint); plaster2.color.setScalar(tint);

    // ----- tower collapse (S13) and rebuild (S15) -----
    const colK = t >= T0(13) && t < T0(15) ? prog(t, crashT - 0.25, 1.0, ease.in) : 0;
    const rebK = t >= T0(15) ? prog(t, roofT - 1.2, 1.3, ease.out) : 1;
    CT_DRUMS.forEach((d, k) => { const b = d.userData.base; if (t >= T0(15)) { const kk = clamp(rebK * 4 - k); d.visible = kk > 0.01; d.position.copy(b); d.rotation.set(0, 0, 0); d.scale.setScalar(Math.max(0.001, kk)); return; }
      d.visible = true; d.scale.setScalar(1); const f = clamp(colK * 1.3 - (3 - k) * 0.1); const fall = f * f; d.position.set(b.x + fall * (2 + k * 2.2), Math.max(1.2, b.y - fall * b.y), b.z + fall * (2.5 + k * 1.5)); d.rotation.set(fall * 1.1 * (k % 2 ? 1 : -0.6), 0, -fall * (0.6 + k * 0.25)); });
    dust.forEach((m, k) => { const dk = t >= T0(13) && t < T0(14) ? clamp((t - crashT - 0.15) / 1.6) : 0; m.visible = dk > 0 && dk < 1; if (!m.visible) return; const a = k / dust.length * TAU; const base = towers[CT_I].position; m.position.set(base.x + Math.sin(a) * (3 + dk * 8), 1.5 + dk * 4 + (k % 3), base.z + Math.cos(a) * (3 + dk * 8) + 3); m.scale.setScalar(2 + dk * 5); m.material.opacity = 0.75 * (1 - dk); });

    // ----- cement patches (S14-S15) -----
    cement.forEach((m, k) => { const v = t >= T0(14) && t < T0(16); m.visible = v; if (!v) return; const kin = pk(t, cemT - 0.1 + k * 0.12, 0.35), kout = t >= T0(15) ? 1 - prog(t, earthT - 0.4 + k * 0.08, 0.5) : 1; m.scale.set(Math.max(0.001, kin * kout), Math.max(0.001, kin * kout), 1); });
    roofs.forEach((g, k) => { const v = t >= T0(15); g.visible = v; if (v) g.scale.setScalar(Math.max(0.001, pk(t, roofT - 0.2 + k * 0.1, 0.4))); });
    drains.forEach((g, k) => { const v = t >= T0(15); g.visible = v; if (v) g.scale.setScalar(Math.max(0.001, pk(t, roofT + 0.3 + k * 0.05, 0.4))); });
    crew.forEach((p, k) => { const v = t >= T0(15) && t < T0(17); p.visible = v; if (!v) return; const e = EDGES[(k + 2) % 6]; const f = 0.3 + 0.12 * k + 0.04 * Math.sin(t + k); p.position.set(lerp(e.v[0], e.w[0], f) + e.n[0] * 3.2, 0, lerp(e.v[1], e.w[1], f) + e.n[1] * 3.2); p.rotation.y = Math.atan2(e.n[1], -e.n[0]) + Math.PI; p.userData.walk(t, false); p.userData.arms[0].rotation.z = 1.2 + 0.6 * Math.sin(t * 6 + k); });

    piles.visible = t >= T0(3) && t < T0(6);
    carriers.forEach((p, k) => { const v = t >= T0(3) && t < T0(6); p.visible = v; if (!v) return; const a = -t * 0.32 + k / 5 * TAU, r = 7.8 + (k % 2) * 1.6; p.position.set(HTP.x + Math.sin(a) * r, 0, HTP.z + Math.cos(a) * r); p.rotation.y = a + Math.PI; p.userData.walk(t, true, 8); p.userData.arms.forEach(q => { q.rotation.z = Math.PI * 0.9; }); });
    // ----- S8 Gus + leaf boat -----
    let gOn = false;
    const gag = t >= T0(8) - 0.1 && t < T0(9);
    boat.visible = gag; cover.visible = true;
    if (gag) {
      gOn = true; gus.scale.setScalar(0.45);
      const pushT = launchT + 0.2, enterT = duckT, hopT = duckT + 0.3, exitT = duckT + 1.3;
      // boat path: from the launch spot (z=40.5) to the culvert (44), hidden, out at 50 and away
      let bz; if (t < pushT) bz = 42.0; else if (t < enterT + 0.2) bz = lerp(42.0, CUL0 + 0.4, clamp((t - pushT) / (enterT + 0.2 - pushT))); else if (t < exitT) bz = lerp(CUL0 + 0.4, CUL1 - 0.4, clamp((t - enterT - 0.2) / (exitT - enterT - 0.2))); else bz = CUL1 - 0.4 + (t - exitT) * 1.3;
      boat.position.set(FX, 0.33 + Math.sin(t * 6) * 0.015, bz); boat.rotation.set(Math.sin(t * 4) * 0.05, 0, Math.sin(t * 5) * 0.06);
      // Gus: launch from the bank, hop onto the cover, stare into the hole (facing upstream), then turn around
      if (t < hopT) { const P = V3(FX + 0.85, 0.5, 41.4 + clamp((t - pushT) / 0.6) * 0.4); gus.position.copy(P); gus.rotation.set(0, Math.PI / 2 + 0.25, t < pushT ? 0 : -0.25 * Math.max(0, Math.sin((t - pushT) * 9))); gus.userData.flap(t, t > enterT - 0.3); }
      else { const hk = prog(t, hopT, 0.5, ease.inOut); const P0 = V3(FX + 0.85, 0.5, 41.8), P1 = V3(FX + 0.55, 0.95, HOLEZ + 0.15); const P = P0.clone().lerp(P1, hk); P.y += Math.sin(hk * Math.PI) * 0.8; gus.position.copy(P);
        const turn = prog(t, wrongT - 0.05, 0.3, ease.out);
        const peer = hk >= 1 && turn < 1 ? 0.35 + 0.1 * Math.sin(t * 7) : 0;
        gus.rotation.set(0, lerp(Math.PI * 0.5 + 0.6, -Math.PI * 0.35, turn) + (hk < 1 ? 0 : 0), -peer);
        gus.userData.flap(t, hk < 1 || (turn > 0 && turn < 1)); }
    }

    // ----- S18 Gus on the boulder, turned toward the lens -----
    if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(0.5);
      const k = prog(t, T0(18), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-2.0, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(1.0, 0, k));
      const c = camera.position; const yaw = Math.atan2(-(c.z - GP.z), c.x - GP.x);
      gus.rotation.set(0, yaw + 0.55 + Math.sin(t * 2.1) * 0.08 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.0 && t < timing.duration - 1.0 && ((t - T0(18) - 1.0) % 0.9) < 0.3;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;

    // ----- storm clouds + rain -----
    clouds.visible = stormK > 0.01;
    if (clouds.visible) { for (let i = 0; i < NC; i++) { const [x, y, z, s, v] = CL[i]; const xx = x + lerp(-200, 0, clamp(stormK * 1.2)) + t * 1.5; dm.position.set(xx, y, z); dm.rotation.set(0, v * 3, 0); dm.scale.set(s * 1.8, s * 0.5, s); dm.updateMatrix(); clouds.setMatrixAt(i, dm.matrix); } clouds.instanceMatrix.needsUpdate = true; }
    const rainOn = (t >= RAIN0 && t < RAIN1) || (t >= RAINB0 && t < RAINB1);
    rain.visible = rainOn;
    if (rainOn) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 12, cy = c.y, cz = c.z + look.z * 12;
      for (let i = 0; i < NRn; i++) { const [rx, ry, rz] = RN[i]; const y = cy + 14 - (((ry * 28 + t * 26) % 28)); let px = cx + rx * 18, pz = cz + rz * 18; const dx = px - c.x, dz = pz - c.z, dd = Math.hypot(dx, dz); if (dd < 5) { px = c.x + dx / dd * 5; pz = c.z + dz / dd * 5; } dm.position.set(px, y, pz); dm.rotation.set(0, 0, 0.1); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true; }
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac * 1.2), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TY = 1.05, T2 = TY - 0.42;
    shown(Lb.oman, t, Math.max(0.15, omanT - 0.2), T0(1), 0, TY, 0.1, cam);
    shown(Lb.mud, t, mudT - 0.2, T0(1), 0, T2, 0.09, cam);
    shown(Lb.bahla, t, bahT - 0.1, T0(2), 0, TY, 0.1, cam);
    shown(Lb.mtns, t, mtT - 0.2, T0(2), 0, T2, 0.08, cam);
    shown(Lb.falaj, t, falT - 0.1, T0(3), 0, TY, 0.1, cam);
    shown(Lb.grav, t, gravT - 0.3, T0(3), 0, T2, 0.085, cam);
    shown(Lb.quick, t, quickT - 0.1, T0(4), 0, TY, 0.1, cam);
    shown(Lb.dirt, t, dirtT - 0.4, T0(4), 0, T2, 0.085, cam);
    shown(Lb.damp, t, dampT - 0.1, T0(5), 0, TY, 0.1, cam);
    shown(Lb.crum, t, crumT - 0.1, T0(5), 0, T2, 0.1, cam);
    shown(Lb.stone, t, stoneT - 0.1, plasT - 0.15, 0, TY, 0.1, cam);
    shown(Lb.brick, t, brickT - 0.2, T0(6), 0, T2, 0.085, cam);
    shown(Lb.plas, t, plasT - 0.1, T0(6), 0, TY, 0.1, cam);
    shown(Lb.whole, t, wholeT - 0.2, T0(7), 0, TY, 0.1, cam);
    shown(Lb.km, t, kmT - 0.1, T0(7), 0, T2, 0.1, cam);
    shown(Lb.gates, t, gatesT - 0.1, T0(8), 0, TY, 0.1, cam);
    shown(Lb.towers, t, towT - 0.1, T0(8), 0, T2, 0.1, cam);
    if (t >= wrongT + 0.15 && t < T0(9)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.hey, cam, clamp(hx * ASP - 0.05, -0.75, 0.35), clamp(hy * 1.78 + 0.3, 0.35, 0.8), fit(B.hey, 0.12), pk(t, wrongT + 0.15)); } else B.hey.visible = false;
    shown(Lb.rare, t, rareT - 0.2, T0(10), 0, TY, 0.1, cam);
    shown(Lb.heavy, t, stormT - 0.1, T0(10), 0, T2, 0.1, cam);
    shown(Lb.wash, t, washT - 0.1, T0(11), 0, TY, 0.1, cam);
    shown(Lb.slump, t, slumpT - 0.2, T0(11), 0, T2, 0.1, cam);
    shown(Lb.skin, t, skinT - 0.1, T0(12), 0, TY, 0.1, cam);
    shown(Lb.renew, t, renewT - 0.2, T0(12), 0, T2, 0.08, cam);
    shown(Lb.y88, t, y88T - 0.1, T0(13), 0, TY, 0.11, cam);
    shown(Lb.danger, t, dangerT - 0.2, T0(13), 0, T2, 0.1, cam);
    shown(Lb.crash, t, crashT, T0(14), 0, TY, 0.1, cam);
    shown(Lb.cem, t, cemT - 0.1, T0(15), 0, TY, 0.1, cam);
    shown(Lb.wrong, t, wrongFixT - 0.2, T0(15), 0, T2, 0.1, cam);
    shown(Lb.y95, t, y95T - 0.1, earthT - 0.15, 0, TY, 0.11, cam);
    shown(Lb.earth, t, earthT - 0.1, T0(16), 0, TY, 0.1, cam);
    shown(Lb.rd, t, roofT - 0.2, T0(16), 0, T2, 0.085, cam);
    shown(Lb.y04, t, y04T - 0.1, T0(17), 0, TY, 0.11, cam);
    shown(Lb.off, t, offT - 0.2, T0(17), 0, T2, 0.09, cam);
    shown(Lb.title, t, T0(17) + 0.3, T0(18), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(17) + 0.8, T0(18), 0, 0.9, 0.06, cam);
    shown(Lb.sub2, t, T0(17) + 1.3, T0(18), 0, 0.64, 0.07, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.45), 0.1, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const fol = (t0, fn) => dir.follow(t0, fn);
  const htW = (x, y, z) => [HTP.x + x, y, HTP.z + z];
  // S0 hook: fast low flight along the falaj between palm trunks
  fol(0, (t, u) => { const z = lerp(232, 150, u); return { pos: [FX + 1.0 + Math.sin(t * 2.0) * 0.5, 1.25 + Math.sin(t * 2.7) * 0.25, z], look: [FX + Math.sin(t * 2.0 + 0.8) * 2.2, 0.9, z - 12] }; });
  // S1 rise over the palms toward the mountains
  fol(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-52, -70, k), lerp(5, 62, k), lerp(140, 205, k)], look: [lerp(-56, -20, k), lerp(5, 30, k), lerp(100, -300, k)] }; });
  // S2 alongside the underground falaj (x-ray), toward the portal
  fol(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-51, -53.5, k), lerp(6.5, 4.6, k), lerp(-215, -136, k)], look: [FX, lerp(-1.5, 0.3, k), lerp(-192, -110, k)] }; });
  // S3-S4 orbit the naive tower on the dirt
  fol(T0(3), (t, u) => { const k = ease.linear(u), a = lerp(2.6, 0.1, k), r = t < T0(4) ? lerp(9.5, 10.5, (t - T0(3)) / D(3)) : lerp(10.5, 11, k); return { pos: htW(Math.sin(a) * r, t < T0(4) ? lerp(2.4, 3.4, (t - T0(3)) / D(3)) : lerp(3.4, 3.8, k), Math.cos(a) * r), look: htW(0, lerp(1.6, 2.2, k), 0) }; });
  // S5 rise up the new tower: stone base, bricks, plaster; fort walls rise around it
  fol(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(0.6, 2.0, k), r = lerp(12, 21, k); return { pos: htW(Math.sin(a) * r, lerp(3.5, 15, k), Math.cos(a) * r), look: htW(lerp(0, -8, k), lerp(2.5, 9, k), lerp(0, -4, k)) }; });
  // S6 high orbit while the oasis wall snakes around
  fol(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(2.7, 1.75, k), r = lerp(330, 300, k); return { pos: [Math.sin(a) * r, lerp(150, 120, k), Math.cos(a) * r], look: [0, 0, lerp(-20, 0, k)] }; });
  // S7 fly along the wall top past the south gate, towers popping up
  fol(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(-0.16, 0.2, k); const [x, z] = wallPt(a), [lx, lz] = wallPt(a + 0.07); return { pos: [x + Math.sin(a) * 6, 9.5, z + Math.cos(a) * 6], look: [lx, 4.5, lz] }; });
  // S8 Gus at the culvert, side view
  fol(T0(8), (t, u) => { const k = ease.cruise(u), lz = lerp(42.6, 45.2, prog(t, duckT - 0.2, 1.0, ease.inOut)) + 0.7 * prog(t, duckT + 1.2, 0.8, ease.inOut); return { pos: [FX + lerp(4.8, 3.9, k), lerp(1.4, 1.1, k), lz - 1.4 + 2.0 * k], look: [FX - 0.2, 0.75, lz] }; });
  // S9 storm rolls over the fort
  fol(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 0.9, k), r = lerp(95, 75, k); return { pos: [Math.sin(a) * r, lerp(38, 26, k), Math.cos(a) * r], look: [0, 9, 0] }; });
  // S10 close on the east wall face: streaks, slumping merlons
  const e1W = (along, out, y) => { const p = V3(along, y, out * E1.out).applyAxisAngle(V3(0, 1, 0), E1.ry).add(E1.g.position); return p.toArray(); };
  fol(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: e1W(lerp(-14, -4, k), lerp(9, 7.5, k), lerp(12.5, 11.5, k)), look: e1W(lerp(-8, 2, k), 0, lerp(9.5, 9, k)) }; });
  // S11 plasterers on ladders, fresh coat sweeps across
  fol(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: e1W(lerp(-12, 6, k), lerp(14, 12, k), lerp(6, 8, k)), look: e1W(lerp(-6, 6, k), 0, 6.5) }; });
  // S12-S13 the ragged fort, then a tower crashes down
  fol(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(-0.25, 0.35, k), r = lerp(70, 54, k); return { pos: [Math.sin(a) * r, lerp(30, 16, k), Math.cos(a) * r + 10], look: [lerp(0, 8, k), lerp(8, 7, k), lerp(5, 28, k)] }; });
  // S14 close on the south face: cement and stone patches
  const e0W = (along, out, y) => V3(along, y, out * E0.out).applyAxisAngle(V3(0, 1, 0), E0.ry).add(E0.g.position).toArray();
  fol(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: e0W(lerp(12, -6, k), lerp(17, 13, k), lerp(9, 7, k)), look: e0W(lerp(6, -6, k), 0, 6.5) }; });
  // S15 orbit: patches go, tower rebuilt, roofs + drains
  fol(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(0.65, 0.05, k), r = lerp(62, 50, k); return { pos: [Math.sin(a) * r, lerp(34, 26, k), Math.cos(a) * r], look: [lerp(4, 0, k), 7, lerp(16, 6, k)] }; });
  // S16 rising reveal of the whole clean fort
  fol(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-0.7, -0.2, k); return { pos: [Math.sin(a) * lerp(60, 80, k), lerp(8, 40, k), Math.cos(a) * lerp(60, 80, k)], look: [0, lerp(12, 8, k), 0] }; });
  // S17 golden hero orbit
  fol(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(0.95, 0.35, k), r = lerp(95, 80, k); return { pos: [Math.sin(a) * r, lerp(40, 30, k), Math.cos(a) * r], look: [0, 10, 0] }; });
  // S18 Gus on the boulder; camera slides alongside (constant distance, never pulls away)
  fol(T0(18), (t, u) => {
    const G = GP.clone(); G.y += 0.3;
    const k = ease.linear(u), d = 4.9, a = lerp(0.55, 0.15, k), e = 0.28;
    const fw = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.0, 0)).toArray() };
  });

  const punchT = [omanT, mudT, bahT, falT, gravT, dirtT, crumT, stoneT, plasT, kmT, gatesT, towT, wrongT + 0.15, stormT, slumpT, skinT, y88T, dangerT, crashT, cemT, wrongFixT, y95T, earthT, y04T, offT, T0(17) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [omanT, mudT, bahT, mtT, falT, gravT, quickT, dirtT, dampT, crumT, stoneT, brickT, plasT, wholeT, kmT, gatesT, towT, rareT, stormT, washT, slumpT, skinT, renewT, y88T, dangerT, crashT, cemT, wrongFixT, y95T, earthT, roofT, y04T, offT, T0(17) + 0.3, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: HT0 + i * (dirtT - HT0) / 6, type: 'thud' });
  for (let i = 0; i < 6; i++) sfx.push({ t: brickT + i * 0.2, type: 'thud' });
  sfx.push({ t: crumT + 0.2, type: 'thud' }, { t: wrongT + 0.15, type: 'ding' }, { t: crashT, type: 'thud' }, { t: crashT + 0.3, type: 'thud' }, { t: offT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

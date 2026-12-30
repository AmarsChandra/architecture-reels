// Silk Road caravanserai (generic square desert inn; numbers from a large 13th-century Anatolian han).
// Hook along a camel caravan, camping in the open, wind / cold / thieves, the blank square box, one tall gate,
// doors barred at sunset, courtyard + well, the ring of arched rooms, storerooms and stables, rooftop beds,
// the winter hall, Gus on the merchant's balance (Big-boned!), a chain of inns a day apart, three free nights,
// the big Anatolian example, golden reveal and Gus on the well rim. One block per script sentence (T0(i)).
import { canvasTex, rnd, instBoxes, withFollow, placeHud, headPivot, bayGeo, camel, miniSerai } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const SN = { hook: 0, camp: 1, prob: 2, walls: 3, gate: 4, shut: 5, court: 6, arches: 7, cargo: 8, stores: 9, roof: 10, hall: 11, gag1: 12, gag2: 13, twist: 14, chain: 15, free: 16, finale: 17, reveal: 18, follow: 19 };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : END + 1);

  // ---------------- constants ----------------
  const HW = 20, WT = 1.6, WH = 7.5, IN = HW - WT, RF = 13.4, RH = 5.2, SLAB = 0.5;
  const PW = 5.5, PD0 = IN, PD1 = HW + 2.4, PH = 11;        // portal half-width, z range, height
  const GW = 2.6, GS = 5.6, GA = 7.8;                      // gate half-width, spring, apex
  const PASS = 2.75;                                       // passage half-width through the room ring
  const HALL = { x: 13, z0: -HW - 22, z1: -HW, h: 7 };
  const roadPt = s => V3(14 * Math.sin(s / 55) * clamp((s - 6) / 50), 0, PD1 + s);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -80; sun.shadow.camera.right = sun.shadow.camera.top = 80; sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.25;

  // ---------------- textures / materials (low contrast) ----------------
  const sandTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(11); g.fillStyle = '#dcbc88'; g.fillRect(0, 0, w, h); for (let n = 0; n < 1800; n++) { g.fillStyle = r() > 0.5 ? 'rgba(150,110,65,0.16)' : 'rgba(255,240,210,0.18)'; g.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 2); } g.strokeStyle = 'rgba(150,108,62,0.26)'; g.lineWidth = 4; for (let y = 8; y < h; y += 22) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + 4 * Math.sin(x / 20 + y)); g.stroke(); } });
  sandTex.repeat.set(140, 140);
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 });
  const stoneTex = canvasTex(256, 256, (g, w, h) => { const r = rnd(5); g.fillStyle = '#9c7c56'; g.fillRect(0, 0, w, h); for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = (row % 2) * -32; x < w; x += 64) { const v = r() * 26 - 13; g.fillStyle = `rgb(${208 + v},${178 + v},${136 + v})`; g.fillRect(x + 3, y + 3, 58, 26); } });
  const stoneMat = (rx, ry) => { const t = stoneTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); };
  const wallMatL = stoneMat(1, 1);
  const pavTex = canvasTex(128, 128, (g, w, h) => { const r = rnd(9); g.fillStyle = '#a88a64'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = r() * 24 - 12; g.fillStyle = `rgb(${212 + v},${186 + v},${146 + v})`; g.fillRect(x + 3, y + 3, 26, 26); } });
  pavTex.repeat.set(9, 9);
  const pavMat = new THREE.MeshStandardMaterial({ map: pavTex, roughness: 1 });
  const woodMat = kit.mat(0x6e4a2c), woodDark = kit.mat(0x4e341f), ironMat = kit.mat(0x3a3836, { metalness: 0.4 });
  const plainStone = kit.mat(0xd6bc94), darkRoom = kit.mat(0x8a7458);
  // box with world-scaled UVs (stone courses stay the same size on every wall)
  const uvBox = (w, h, d, tw = 6, th = 3) => { const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); } return geo; };
  const sbox = (parent, w, h, d, x, y, z, m = wallMatL) => { const mm = new THREE.Mesh(uvBox(w, h, d), m); mm.position.set(x, y + h / 2, z); mm.castShadow = true; mm.receiveShadow = true; parent.add(mm); return mm; };

  // ---------------- desert ----------------
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), sandMat); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; scene.add(p); }
  // road: slightly darker packed track
  { const list = []; for (let s = -2; s < 1000; s += 1.2) { const a = roadPt(s), b = roadPt(s + 1.2); list.push({ p: [a.x, 0.015, a.z], s: [5.2, 0.02, 1.5], ry: Math.atan2(b.x - a.x, b.z - a.z), c: 0xd2b07c }); } instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), list, false); }
  // dunes
  const duneMat = new THREE.MeshStandardMaterial({ color: 0xe6c690, roughness: 1, flatShading: true });
  const dunes = [];
  { const r = rng(21); let n = 0; while (dunes.length < 90 && n < 4000) { n++; const x = (r() - 0.5) * 1400, z = (r() - 0.5) * 1400 + 200; const rp = roadPt(Math.max(0, z - PD1)); if (Math.abs(x - rp.x) < 45 && z > -10) continue; if (Math.hypot(x, z + 10) < 85) continue; const sx = 18 + r() * 40, sy = 3 + r() * 7, sz = 10 + r() * 22; dunes.push({ x, z, sx, sy, sz, ry: r() * 0.6 - 0.3 }); }
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), duneMat, dunes.length); const o = new THREE.Object3D();
    dunes.forEach((d, i) => { o.position.set(d.x, -0.3, d.z); o.scale.set(d.sx, d.sy, d.sz); o.rotation.set(0, d.ry, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; im.castShadow = true; im.frustumCulled = false; scene.add(im); }
  // far hills
  { const hm = new THREE.MeshStandardMaterial({ color: 0xc9a77c, roughness: 1, flatShading: true }); const r = rng(91); for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hm); m.scale.set(140 + r() * 140, 35 + r() * 45, 90 + r() * 60); const a = n / 18 * Math.PI * 2; m.position.set(Math.cos(a) * (900 + r() * 150), -10, 250 + Math.sin(a) * (900 + r() * 150)); scene.add(m); } }
  // scrub bushes and stones (texture near the ground)
  const scrub = [];
  { const r = rng(33); for (let n = 0; n < 1800; n++) { const a = r() * Math.PI * 2, R = 24 + Math.pow(r(), 1.2) * 260; const x = Math.cos(a) * R, z = Math.sin(a) * R + 60; const rp = roadPt(Math.max(0, z - PD1)); if (Math.abs(x - rp.x) < 3.2 && z > PD1) continue; if (Math.abs(x) < HW + 6 && z < PD1 + 4 && z > -HW - 26) continue; const s = 0.3 + r() * 0.6; scrub.push({ p: [x, s * 0.35, z], s: [s * 1.3, s * 0.7, s * 1.2], ry: r() * 3, c: [0x6f7a3e, 0x5f6a36, 0x8a7a50, 0x7a6248][n % 4] }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), scrub, true, new THREE.IcosahedronGeometry(1, 0)); }

  // ---------------- the caravanserai ----------------
  const walls = new THREE.Group(); scene.add(walls);
  sbox(walls, 2 * HW, WH, WT, 0, 0, -HW + WT / 2);
  sbox(walls, WT, WH, 2 * HW, -HW + WT / 2, 0, 0); sbox(walls, WT, WH, 2 * HW, HW - WT / 2, 0, 0);
  sbox(walls, HW - PW, WH, WT, -(HW + PW) / 2, 0, HW - WT / 2); sbox(walls, HW - PW, WH, WT, (HW + PW) / 2, 0, HW - WT / 2);
  // parapet strip + corner and mid towers
  const towerMat = stoneMat(3, 2);
  for (const [x, z] of [[-HW, -HW], [HW, -HW], [-HW, HW], [HW, HW]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, WH + 1.4, 8), towerMat); c.position.set(x, (WH + 1.4) / 2, z); c.castShadow = c.receiveShadow = true; walls.add(c); }
  const midT = [];
  for (const k of [-1, 1]) { midT.push([HW + 0.3, k * 9], [-HW - 0.3, k * 9], [k * 9, -HW - 0.3], [k * 12.7, HW + 0.3]); }
  midT.forEach(([x, z]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, WH + 0.3, 8), towerMat); c.position.set(x, (WH + 0.3) / 2, z); c.castShadow = c.receiveShadow = true; walls.add(c); });
  walls.scale.y = 0.001;
  const filler = sbox(scene, 2 * PW, WH, WT, 0, 0, HW - WT / 2);   // closes the south wall until the gate is cut
  // portal with the pointed gate arch
  const portal = new THREE.Group(); scene.add(portal);
  { const g = bayGeo(2 * PW, PH, 2 * GW, GS, GA, PD1 - PD0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 2);
    const m = new THREE.Mesh(g, wallMatL); m.position.set(0, 0, (PD0 + PD1) / 2); m.castShadow = m.receiveShadow = true; portal.add(m);
    // carved frame band and a shallow niche hood
    const fr = kit.mat(0xe4cfa8); kit.box(portal, [2 * PW + 0.3, 0.5, 0.4], null, [0, PH - 0.5, PD1 + 0.1], { material: fr });
    for (const s of [-1, 1]) kit.box(portal, [0.5, PH - 0.5, 0.4], null, [s * (PW - 0.05), 0, PD1 + 0.1], { material: fr });
    kit.box(portal, [2 * GW + 1.6, 0.35, 0.4], null, [0, GA + 0.9, PD1 + 0.1], { material: fr });
    kit.box(portal, [2 * GW, GA - GS + 0.2, 0.4], null, [0, GS, PD0 + 0.25], { material: plainStone }); }
  portal.scale.y = 0.001;
  // doors (inward-opening leaves, hinged at the jambs)
  const doors = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * GW, 0, PD0 + 0.6); scene.add(piv); kit.box(piv, [GW, GS, 0.28], null, [-s * GW / 2, 0, 0], { material: woodMat }); for (const y of [1.1, 2.8, 4.5]) kit.box(piv, [GW * 0.92, 0.16, 0.34], null, [-s * GW / 2, y, 0], { material: ironMat }); doors.push({ piv, s }); }
  const bar = kit.box(scene, [2 * GW + 0.6, 0.32, 0.36], null, [0, 2.6, PD0 + 0.2], { material: woodDark });

  // room ring: bays around the courtyard, corner blocks, gate passage
  const ring = new THREE.Group(); scene.add(ring);
  const bays = [];
  const sideDefs = [
    { key: 'N', ry: 0, at: s => [s, -RF - 0.35] },
    { key: 'S', ry: Math.PI, at: s => [s, RF + 0.35] },
    { key: 'E', ry: -Math.PI / 2, at: s => [RF + 0.35, s] },
    { key: 'W', ry: Math.PI / 2, at: s => [-RF - 0.35, s] },
  ];
  const facMat = stoneMat(1, 1), roofMat = kit.mat(0xd8c29c);
  const rugCols = [0x9a3b2e, 0x2f5f7a, 0x8a6a2a, 0x5a3a6a, 0x3f6f4a];
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa640, emissiveIntensity: 0 });
  const addBay = (side, s, b, wFrac) => {
    const g = new THREE.Group(); const [x, z] = side.at(s); g.position.set(x, 0, z); g.rotation.y = side.ry; ring.add(g);
    const geo = bayGeo(b, RH - SLAB, b * wFrac, 2.5, 3.9, 0.7); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 2);
    const f = new THREE.Mesh(geo, facMat); f.castShadow = f.receiveShadow = true; g.add(f);
    const back = 5.0 + 0.35;
    const p = new THREE.Mesh(uvBox(0.4, RH - SLAB, back - 0.35), facMat); p.position.set(-b / 2, (RH - SLAB) / 2, -back / 2 - 0.17); p.castShadow = true; g.add(p);
    const rf = new THREE.Mesh(new THREE.BoxGeometry(b, SLAB, back + 0.35), roofMat); rf.position.set(0, RH - SLAB / 2, -back / 2 + 0.17); rf.castShadow = rf.receiveShadow = true; g.add(rf);
    const fl = kit.box(g, [b - 0.5, 0.35, back - 0.6], null, [0, 0, -back / 2 - 0.1], { material: darkRoom });
    const rug = kit.box(g, [b * 0.55, 0.04, 2.2], rugCols[bays.length % 5], [0, 0.35, -2.6]);
    const lan = kit.box(g, [0.22, 0.32, 0.22], null, [0, 3.0, -0.8], { material: lanternMat });
    const o = { g, side: side.key, s, b, ry: side.ry, x, z, n: bays.length }; bays.push(o); return o;
  };
  for (const side of sideDefs) {
    if (side.key === 'S') { const b = (RF - PASS) / 4; for (let i = 0; i < 4; i++) { addBay(side, -RF + b * (i + 0.5), b, 0.62); addBay(side, PASS + b * (i + 0.5), b, 0.62); } }
    else { const b = 2 * RF / 9; for (let i = 0; i < 9; i++) addBay(side, -RF + b * (i + 0.5), b, side.key === 'E' ? 0.76 : 0.62); }
  }
  // order bays around the ring for the pop-in
  const sideOrd = { N: 0, E: 1, S: 2, W: 3 }; bays.sort((a, b) => sideOrd[a.side] - sideOrd[b.side] || (a.side === 'N' ? a.x - b.x : a.side === 'E' ? a.z - b.z : a.side === 'S' ? b.x - a.x : b.z - a.z));
  const nN = bays.filter(o => o.side === 'N').length; bays.forEach((o, i) => { o.f = i < nN ? 0.55 * i / nN : 0.55 + 0.45 * (i - nN) / (bays.length - nN); });
  const ringFixed = new THREE.Group(); ring.add(ringFixed);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { sbox(ringFixed, IN - RF, RH - SLAB, IN - RF, sx * (RF + IN) / 2, 0, sz * (RF + IN) / 2, facMat); kit.box(ringFixed, [IN - RF + 0.4, SLAB, IN - RF + 0.4], null, [sx * (RF + IN) / 2, RH - SLAB, sz * (RF + IN) / 2], { material: roofMat }); }
  for (const s of [-1, 1]) sbox(ringFixed, 0.4, RH - SLAB, IN - RF + 0.7, s * PASS, 0, (RF + IN) / 2 - 0.35, facMat);
  kit.box(ringFixed, [2 * PASS + 0.4, SLAB, IN - RF + 0.7], null, [0, RH - SLAB, (RF + IN) / 2 - 0.35], { material: roofMat });
  // courtyard paving and the well
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(2 * IN, 2 * IN), pavMat); pave.rotation.x = -Math.PI / 2; pave.position.y = 0.03; pave.receiveShadow = true; scene.add(pave);
  const WR = 1.35, WELLH = 0.95;
  const well = new THREE.Group(); scene.add(well);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(WR, WR + 0.08, WELLH, 18), stoneMat(1.5, 0.5)); c.position.y = WELLH / 2; c.castShadow = c.receiveShadow = true; well.add(c);
    const wtr = new THREE.Mesh(new THREE.CircleGeometry(WR - 0.32, 20), new THREE.MeshStandardMaterial({ color: 0x2f5a6a, roughness: 0.2, metalness: 0.2 })); wtr.rotation.x = -Math.PI / 2; wtr.position.y = WELLH + 0.005; well.add(wtr);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(WR - 0.16, 0.17, 6, 24), kit.mat(0xe0cba4)); rim.rotation.x = Math.PI / 2; rim.position.y = WELLH; well.add(rim); }
  // the winter hall behind the north wall
  const hall = new THREE.Group(); scene.add(hall);
  { const zc = (HALL.z0 + HALL.z1) / 2, L = HALL.z1 - HALL.z0;
    sbox(hall, 2 * HALL.x, HALL.h, WT, 0, 0, HALL.z0 + WT / 2); sbox(hall, WT, HALL.h, L, -HALL.x + WT / 2, 0, zc); sbox(hall, WT, HALL.h, L, HALL.x - WT / 2, 0, zc);
    kit.box(hall, [2 * HALL.x, 0.5, L], null, [0, HALL.h - 0.5, zc], { material: roofMat });
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, L - 0.4, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), stoneMat(4, 4)); vault.scale.y = 0.6; vault.position.set(0, HALL.h, zc); vault.castShadow = true; hall.add(vault);
    for (const s of [-1, 1]) { const v2 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, L - 0.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), stoneMat(3, 3)); v2.scale.y = 0.6; v2.position.set(s * 8.6, HALL.h, zc); v2.castShadow = true; hall.add(v2); }
    for (const [x, z] of [[-HALL.x, HALL.z0], [HALL.x, HALL.z0]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, HALL.h + 1, 8), towerMat); c.position.set(x, (HALL.h + 1) / 2, z); c.castShadow = true; hall.add(c); }
    for (const s of [-1, 1]) for (const z of [-26, -34]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, HALL.h, 8), towerMat); c.position.set(s * (HALL.x + 0.2), HALL.h / 2, z); hall.add(c); } }
  hall.scale.y = 0.001; hall.visible = false;
  const snowIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xffffff }), 160); snowIM.frustumCulled = false; scene.add(snowIM);
  const snows = []; { const r = rnd(77); for (let n = 0; n < 160; n++) snows.push({ x: (r() - 0.5) * 46, z: -HW - 30 + (r() - 0.5) * 40, y0: r() * 22, v: 1.6 + r() * 1.2, ph: r() * 6 }); }

  // ---------------- camp (S1-S2) ----------------
  const camp = new THREE.Group(); scene.add(camp);
  const tents = [];
  [[4.5, 1.5, 0.3], [-3.5, 3.5, 1.1], [-4.0, -3.0, 0.7], [2.5, -4.5, 0.2]].forEach(([x, z, ry], i) => { const tg = new THREE.Group(); tg.position.set(x, 0, z); tg.rotation.y = ry; camp.add(tg); const col = [0x5a4636, 0x7a5a40, 0x4e3e32, 0x6a5038][i];
    const tc = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 3.0, 3, 1), kit.mat(col)); tc.rotation.set(0, 0, Math.PI / 2); tc.rotation.order = 'ZYX'; tc.position.y = 0.62; tc.scale.set(1, 1, 1.5); tc.castShadow = true; tg.add(tc);
    for (const z of [-1.5, 1.5]) { const pole = kit.box(tg, [0.08, 1.95, 0.08], 0x3a2a1a, [0, 0, z]); } kit.box(tg, [0.1, 0.1, 3.4], 0x3a2a1a, [0, 1.9, 0]); tents.push(tg); });
  const fire = new THREE.Group(); camp.add(fire);
  { for (let k = 0; k < 6; k++) { const l = kit.box(fire, [0.12, 0.12, 1.1], 0x5a3a22, [0, 0.06, 0]); l.rotation.y = k; }
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35 - k * 0.08, 1.0 - k * 0.2, 6), new THREE.MeshBasicMaterial({ color: [0xff8a2a, 0xffb43a, 0xffe07a][k] })); f.position.y = 0.5; fire.add(f); } }
  const campCamels = [];
  [[8, 2, -1.9], [6.5, -5.5, -2.6], [-1.5, 8, -0.2], [-8, 1, 1.4], [1, -8.5, 3.1]].forEach(([x, z, ry], i) => { const c = camel(kit, camp, [0xc99c64, 0xb88a54, 0xd4aa72][i % 3], [0x9a5a3a, 0x6a7a8a, 0x8a6a3a][i % 3]); c.position.set(x, 0, z); c.rotation.y = ry; c.userData.kneel(1); campCamels.push(c); });
  const campBales = []; { const r = rnd(4); for (let n = 0; n < 14; n++) { const a = n / 14 * Math.PI * 2, R = 6 + r() * 1.5; campBales.push(kit.box(camp, [0.9, 0.7, 0.7], [0x9a5a3a, 0x6a7a8a, 0x8a6a3a, 0xa87a4a][n % 4], [Math.cos(a) * R, 0, Math.sin(a) * R])); } }
  const merchCols = [0x2f5f8a, 0x9a3b2e, 0x3f7a5a, 0xb08a3a, 0x6a4a8a, 0xe8e0d0];
  const merchant = (parent, p, col, sc = 1) => { const m = kit.person(parent, p, sc); m.children[0].material = kit.mat(col); const tb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 6), kit.mat(0xf2ead8)); tb.scale.set(1, 0.7, 1); tb.position.y = 1.66; m.add(tb); return m; };
  const campPeople = []; [[1.6, 0.6], [-1.4, 1.2], [0.4, -1.7]].forEach(([x, z], i) => { const m = merchant(camp, [x, -0.35, z], merchCols[i]); m.lookAt(0, -0.35, 0); campPeople.push(m); });
  // thieves (hooded figures; only ever kept out)
  const thieves = [];
  for (let i = 0; i < 3; i++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat(0x4a3c34); p.children[1].material = kit.mat(0x4a3c34); const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 8), kit.mat(0x3a2e28)); hood.position.y = 1.72; p.add(hood); thieves.push(p); }
  // wind streaks and blown sand
  const windIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }), 70); windIM.frustumCulled = false; scene.add(windIM);
  const sandIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshBasicMaterial({ color: 0x8a6438 }), 220); sandIM.frustumCulled = false; scene.add(sandIM);
  const frostIM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xdff2ff }), 90); frostIM.frustumCulled = false; scene.add(frostIM);
  const wR = rnd(55), winds = Array.from({ length: 220 }, () => ({ a: wR(), b: wR(), c: wR(), v: 0.6 + wR() * 0.8 }));

  // ---------------- caravan (road) ----------------
  const caravan = [];
  for (let i = 0; i < 8; i++) { const c = camel(kit, scene, [0xc99c64, 0xb88a54, 0xd4aa72, 0xc09060][i % 4], [0x9a5a3a, 0x6a7a8a, 0x8a6a3a, 0x7a4a5a][i % 4]); c.visible = false; caravan.push(c); }
  const endCamel = camel(kit, scene, 0xc09060, 0x2a4a7a); endCamel.visible = false;
  const drivers = []; for (let i = 0; i < 4; i++) { const m = merchant(scene, [0, 0, 0], merchCols[i + 1]); m.visible = false; drivers.push(m); }
  // place a camel at distance s along the road (walking toward the gate when dir=-1)
  const onRoad = (o, s, dir = -1, side = 0) => { const a = roadPt(s), b = roadPt(s + 0.5 * dir); o.position.set(a.x + side, 0, a.z); o.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); };
  // path inside the gate: s<0 continues straight into the courtyard
  const roadOrIn = s => s >= 0 ? roadPt(s) : V3(0, 0, PD1 + s);
  const walkPath = (o, s, dir = -1, side = 0) => { const a = roadOrIn(s), b = roadOrIn(s + 0.5 * dir); o.position.set(a.x + side, 0, a.z); o.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); };

  // ---------------- courtyard life (S8-S9, S16-S19) ----------------
  const yard = new THREE.Group(); scene.add(yard);
  const yardBales = []; { const r = rnd(8); for (let n = 0; n < 16; n++) { const x = -5.5 - (n % 4) * 1.0 + r() * 0.2, z = -3 + Math.floor(n / 4) * 1.6 + (n % 2) * 0.3; const b = kit.box(yard, [0.9, 0.7, 0.75], [0x9a5a3a, 0x6a7a8a, 0x8a6a3a, 0xa87a4a, 0x5a7a5a][n % 5], [x, 0, z]); b.rotation.y = r() * 0.4; yardBales.push({ b, x, z, n }); } }
  const sacks = []; { const r = rnd(18); for (let n = 0; n < 10; n++) { const x = -2.5 + (n % 5) * 0.9, z = -7.2 + Math.floor(n / 5) * 0.9; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.8, 8), kit.mat([0xd9822b, 0xb8432a, 0xe0b23a, 0x8a5a2a, 0xc86a3a][n % 5])); s.position.set(x, 0.4, z); s.castShadow = true; yard.add(s); const top = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.25, 8), kit.mat([0xe89a3a, 0xc8533a, 0xf0c24a, 0x9a6a3a, 0xd87a4a][n % 5])); top.position.set(x, 0.92, z); yard.add(top); sacks.push({ s, top, x, z }); } }
  const yardCamels = []; [[5, -4, 0.4], [7.5, 0.5, -0.3], [5.5, 4.5, 2.6]].forEach(([x, z, ry], i) => { const c = camel(kit, yard, [0xc99c64, 0xb88a54, 0xd4aa72][i], [0x9a5a3a, 0x6a7a8a, 0x8a6a3a][i]); c.position.set(x, 0, z); c.rotation.y = ry; yardCamels.push({ c, x, z, ry, tz: [-2.98, 0, 2.98][i] }); });
  const yardPeople = []; [[-3.5, 2.5], [2.5, -2.5], [-2.5, 8.5], [-6.5, 10], [-8, 4.5]].forEach(([x, z], i) => { const m = merchant(yard, [x, 0, z], merchCols[i]); yardPeople.push({ m, x, z, i }); });
  // roof sleepers (S10)
  const roofBeds = new THREE.Group(); scene.add(roofBeds);
  { const r = rnd(12); const spots = []; for (let k = 0; k < 7; k++) spots.push([-11 + k * 3.4 + r(), RF + 2.4], [RF + 2.4, -10 + k * 3.2 + r()]);
    spots.forEach(([x, z], i) => { const bx = kit.box(roofBeds, [0.9, 0.14, 2.1], rugCols[i % 5], [x, RH, z]); const along = Math.abs(z) > Math.abs(x) && z > RF; bx.rotation.y = along ? 1.3 + r() * 0.3 : 0.2 * r(); const p = merchant(roofBeds, [0, 0, 0], merchCols[i % 6]); p.rotation.set(-Math.PI / 2, 0, 0); const pr = new THREE.Group(); pr.add(p); p.position.set(0, 0.25, 0.85); pr.position.set(x, RH + 0.05, z); pr.rotation.y = bx.rotation.y + Math.PI; roofBeds.add(pr); }); }
  const stars = (() => { const pts = [], r = rnd(91); for (let n = 0; n < 700; n++) { const a = r() * Math.PI * 2, e = 0.12 + r() * 1.3; pts.push(Math.cos(a) * Math.cos(e) * 1500, Math.sin(e) * 1500, Math.sin(a) * Math.cos(e) * 1500); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 })); scene.add(m); return m; })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(30, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf6f0d8, fog: false })); moon.position.set(-500, 520, -900); scene.add(moon);

  // ---------------- the balance scale and the gag (S12-S13) ----------------
  const SC = V3(5.2, 0, 6.2);
  const scale = new THREE.Group(); scale.position.copy(SC); scene.add(scale);
  const brass = kit.mat(0xc9a040, { metalness: 0.55, roughness: 0.45 });
  kit.box(scale, [0.9, 0.25, 0.9], null, [0, 0, 0], { material: woodDark });
  kit.box(scale, [0.14, 2.5, 0.14], null, [0, 0.25, 0], { material: brass });
  const beam = new THREE.Group(); beam.position.set(0, 2.75, 0); scale.add(beam);
  kit.box(beam, [3.2, 0.1, 0.1], null, [0, -0.05, 0], { material: brass });
  const pointer = kit.box(beam, [0.06, 0.55, 0.06], null, [0, 0, 0], { material: brass });
  const pans = [];
  for (const s of [-1, 1]) { const pg = new THREE.Group(); scale.add(pg); const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 0.12, 18), brass); pan.castShadow = true; pg.add(pan); const ch = []; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 4), ironMat); pg.add(rr); ch.push({ rr, a }); } pans.push({ pg, s, ch }); }
  const silkCols = [0x2aa8a0, 0xc8304a, 0xe8b830, 0x7a4ab8, 0x3a7ad8, 0xe86a9a];
  const bolts = []; for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.95, 10), kit.mat(silkCols[k])); b.rotation.z = Math.PI / 2; b.castShadow = true; b.visible = false; scale.add(b); bolts.push(b); }
  const bigBale = new THREE.Group(); scale.add(bigBale); kit.box(bigBale, [1.15, 0.85, 0.95], 0xb04a6a, [0, 0, 0]); for (const x of [-0.3, 0.3]) kit.box(bigBale, [0.08, 0.9, 1.0], 0x6a3a22, [x, -0.02, 0]); bigBale.visible = false;
  const scaleMerch = merchant(scene, [SC.x + 2.7, 0, SC.z + 0.6], 0x2f5f8a); scaleMerch.visible = false;
  const wn = {
    one13: wAt(/^one/i, 13, T0(13) + 0.1), five: wAt(/^five/i, 13, T0(13) + 1.0), bale: wAt(/^bale/i, 13, T0(13) + 1.9), budge: wAt(/^budge/i, 13, T1(13) - 0.4),
    hops: wAt(/^hops/i, 12, T0(12) + 2.4), pan: wAt(/^pan/i, 12, T1(12) - 0.4), scaleW: wAt(/^scale/i, 12, T0(12) + 1.8),
  };

  // ---------------- chain of inns (S14-S15) ----------------
  const chainMat = new THREE.MeshStandardMaterial({ color: 0xd8bc90, roughness: 0.95 });
  const chain = [190, 380, 570, 760, 950].map((s, i) => { const p = roadPt(s), g = miniSerai(kit, scene, chainMat); g.position.set(p.x + 30 * (i % 2 ? -1 : 1), 0, p.z); g.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; g.visible = false; return { g, s }; });
  const roadDots = (() => { const list = [], r = rnd(66); for (let n = 0; n < 60; n++) list.push({ s: r() * 950, side: (r() - 0.5) * 2, v: (r() > 0.5 ? 1 : -1) * (2 + r()) }); return list; })();
  const dotIM = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 2.4, 1.2), new THREE.MeshStandardMaterial({ color: 0x9a6a40 }), roadDots.length); dotIM.frustumCulled = false; scene.add(dotIM);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const GFT = V3(0.0, WELLH + 0.15, WR - 0.16);              // Gus on the south rim of the well

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB2 = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    camels0: wAt(/^camels/i, 0, 1.8), silk0: wAt(/^silk/i, 0, 3.0),
    camps: wAt(/^camps/i, 1, T0(1) + 1.8),
    wind: wAt(/^wind/i, 2, T0(2) + 1.4), freez: wAt(/^freezing/i, 2, T0(2) + 1.9), thieves: wAt(/^thieves/i, 2, T0(2) + 2.7),
    build: wAt(/^build/i, 3, T0(3) + 0.9), blank: wAt(/^blank/i, 3, T0(3) + 2.5),
    add: wAt(/^add/i, 4, T0(4) + 1.6), gate4: wAt(/^gate/i, 4, T0(4) + 2.1), loaded: wAt(/^loaded/i, 4, T1(4) - 0.8),
    sunset: wAt(/^sunset/i, 5, T0(5) + 0.1), shut: wAt(/^shut/i, 5, T0(5) + 1.8), barred: wAt(/^barred/i, 5, T0(5) + 2.4),
    court: wAt(/^courtyard/i, 6, T0(6) + 1.5), well: wAt(/^well/i, 6, T1(6) - 0.9),
    arches: wAt(/^arches/i, 7, T0(7) + 1.2), room: wAt(/^room/i, 7, T0(7) + 2.7),
    precious: wAt(/^precious/i, 8, T0(8) + 1.7), beds: wAt(/^beds/i, 8, T1(8) - 0.7),
    locked: wAt(/^locked/i, 9, T0(9) + 0.5), stables: wAt(/^stables/i, 9, T0(9) + 2.6),
    reportedly10: wAt(/^reportedly/i, 10, T0(10) + 1.3), roof: wAt(/^roof/i, 10, T1(10) - 0.5),
    winter: wAt(/^winter/i, 11, T0(11) + 0.2), hall: wAt(/^hall/i, 11, T0(11) + 2.2),
    next: wAt(/^next/i, 14, T0(14) + 1.5), march: wAt(/^march/i, 14, T1(14) - 0.6),
    km: wAt(/^(40|forty)/i, 15, T0(15) + 0.7), chainW: wAt(/^chain/i, 15, T1(15) - 0.9),
    three: wAt(/^three/i, 16, T0(16) + 1.5), free: wAt(/^free/i, 16, T0(16) + 2.7), trade: wAt(/^trade/i, 16, T1(16) - 0.6),
    biggest: wAt(/^biggest/i, 17, T0(17) + 1.7), y1229: wAt(/^(1229|twelve)/i, 17, T0(17) + 2.3), m2: wAt(/^(4|forty)/i, 17, T0(17) + 4.1),
  });
  Hh(lbl('DESERT HOTEL', YEL), 0.15, T0(1), 0, YA, 0.13);
  Hh(lbl('CAMELS + MERCHANTS + SILK', WRM), wn.camels0 - 0.1, T0(1), 0, YB2, 0.075);
  Hh(lbl('CAMP OUT?', WRM), wn.camps - 0.3, T0(2), 0, YA, 0.13);
  Hh(lbl('WIND', WRM), wn.wind - 0.1, T0(3), -0.5, YA, 0.11);
  Hh(lbl('COLD', BLU), wn.freez - 0.1, T0(3), 0.5, YA, 0.11);
  Hh(lbl('THIEVES', ORG), wn.thieves - 0.1, T0(3), 0, YB2, 0.12);
  Hh(lbl('ONE BIG SQUARE BOX', YEL), wn.build - 0.1, T0(4), 0, YA, 0.09);
  Hh(lbl('BLANK WALLS', WRM), wn.blank - 0.1, T0(4), 0, YB2, 0.11);
  Hh(lbl('ONE GATE', YEL), wn.gate4 - 0.2, T0(5), 0, YA, 0.13);
  Hh(lbl('CAMEL-HIGH', WRM), wn.loaded - 0.2, T0(5), 0, YB2, 0.11);
  Hh(lbl('SHUT AT NIGHT', ORG), wn.shut - 0.2, T0(6), 0, YA, 0.12);
  Hh(lbl('COURTYARD', YEL), wn.court - 0.1, T0(7), 0, YA, 0.12);
  Hh(lbl('WELL', BLU), wn.well - 0.1, T0(7), 0, YB2, 0.13);
  Hh(lbl('ARCHED ROOMS', YEL), wn.arches - 0.1, T0(8), 0, YA, 0.11);
  Hh(lbl('1 PER MERCHANT', WRM), wn.room - 0.1, T0(8), 0, YB2, 0.1);
  Hh(lbl('PRECIOUS CARGO', ORG), wn.precious - 0.2, T0(9), 0, YA, 0.1);
  Hh(lbl('STOREROOMS', YEL), wn.locked - 0.1, T0(10), 0, YA, 0.11);
  Hh(lbl('STABLES', GRN), wn.stables - 0.1, T0(10), 0, YB2, 0.12);
  Hh(lbl('ROOFTOP BEDS', YEL), wn.reportedly10 - 0.1, T0(11), 0, YA, 0.11);
  Hh(lbl('WINTER HALL', BLU), wn.hall - 0.3, T0(12), 0, YA, 0.12);
  Hh(lbl('1 BOLT', WRM), wn.one13 - 0.05, wn.five - 0.1, 0, YA, 0.12);
  Hh(lbl('5 BOLTS', WRM), wn.five - 0.05, wn.bale - 0.1, 0, YA, 0.12);
  Hh(lbl('WHOLE BALE', ORG), wn.bale - 0.05, wn.budge - 0.1, 0, YA, 0.12);
  Hh(kit.bubble(scene, 'Big-boned!', [0, 0, 0], 1), wn.budge - 0.05, T0(14), -0.35, 0.62, 0.14);
  Hh(lbl("1 DAY'S MARCH", YEL), wn.march - 0.3, T0(15), 0, YA, 0.11);
  Hh(lbl('≈ 30–40 KM', YEL), wn.km - 0.1, T0(16), 0, YA, 0.13);
  Hh(lbl('A CHAIN OF INNS', WRM), wn.chainW - 0.1, T0(16), 0, YB2, 0.1);
  Hh(lbl('FIRST 3 NIGHTS FREE', GRN), wn.free - 0.3, T0(17), 0, YA, 0.085);
  Hh(lbl('(REPORTEDLY)', WRM), wn.free + 0.1, T0(17), 0, YB2, 0.08);
  Hh(lbl('1229', YEL), wn.y1229 - 0.1, T0(18), 0, YA, 0.14);
  Hh(lbl('≈ 4,900 M²', WRM), wn.m2 - 0.1, T0(18), 0, YB2, 0.12);
  Hh(lbl('SILK ROAD CARAVANSERAI'), T0(18) + 0.3, END + 1, 0, 1.3, 0.075);
  Hh(lbl('Roadside inns · Anatolia', WRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.07);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- sky: day / dusk / night on top of setGolden ----------------
  const skyTex = (top, hor) => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const C = h => new THREE.Color(h);
  const dayTop = C('#cfe4f6'), dayHor = C('#f2f6f9'), duskTop = C('#6a7fb8'), duskHor = C('#f4a874'), nTop = C('#0e1834'), nHor = C('#33406a');
  let skyKey = '', myBg = null;
  const goldTop = C('#e08a58'), goldHor = C('#ffd49a'), dTop = C('#4f8fd0'), dHor = C('#cfe0ee');
  const nightK = t => inS(t, SN.shut) ? 0.35 * prog(t, T0(SN.shut), 0.7) + 0.6 * prog(t, wn.shut - 0.3, 1.4) : inS(t, SN.roof) ? 1 : 0;
  function sky(t) {
    const gk = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gk);
    const n = nightK(t), key = Math.round(n * 40) + '|' + Math.round(gk * 40);
    if (key !== skyKey || scene.background !== myBg) {
      skyKey = key; const k = Math.round(n * 40) / 40, g = Math.round(gk * 40) / 40;
      let top = dTop.clone().lerp(goldTop, g), hor = dHor.clone().lerp(goldHor, g);
      if (k > 0) { top = k < 0.5 ? top.lerp(duskTop, k * 2) : duskTop.clone().lerp(nTop, (k - 0.5) * 2); hor = k < 0.5 ? hor.lerp(duskHor, k * 2) : duskHor.clone().lerp(nHor, (k - 0.5) * 2); }
      if (scene.background && scene.background.dispose) scene.background.dispose();
      myBg = scene.background = skyTex('#' + top.getHexString(), '#' + hor.getHexString()); scene.fog.color.copy(hor);
    }
    hemi.intensity = (1.05 - 0.3 * gk) * (1 - 0.6 * n); sun.intensity = 3.3 * (1 - 0.8 * n);
    hemi.color.set(0xffffff).lerp(C('#8aa0e0'), n); hemi.groundColor.set(0x9a8060);
    stars.visible = n > 0.55; stars.material.opacity = clamp((n - 0.55) * 2.5);
    moon.visible = n > 0.7;
    lanternMat.emissiveIntensity = 1.6 * n;
  }

  // ---------------- state over time ----------------
  const _o = new THREE.Object3D();
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 50, y + 80, z + 60); sun.target.updateMatrixWorld(); };
  const wallsK = t => t < T0(SN.walls) ? 0 : prog(t, wn.build - 0.2, Math.max(1.4, wn.blank - wn.build + 0.3), ease.inOut);
  const gateK = t => t < T0(SN.gate) ? 0 : prog(t, wn.add - 0.15, 0.6, ease.out);
  const bayK = (t, i) => t < T0(SN.arches) ? 0 : clamp((t - (T0(SN.arches) + 0.2 + bays[i].f * (wn.room - T0(SN.arches) - 0.1))) / 0.35);
  const doorOpenK = t => {
    if (t < T0(SN.gate)) return 0;
    if (inS(t, SN.gate)) return prog(t, wn.add + 0.3, 0.7);
    if (inS(t, SN.shut)) return 1 - prog(t, wn.shut - 0.4, 0.9);
    return 1;
  };
  on(t => {
    sky(t);
    scene.fog.near = 220; scene.fog.far = inS(t, SN.twist, SN.chain) ? 1700 : 1100;
    if (inS(t, SN.twist, SN.chain)) { sun.shadow.camera.left = sun.shadow.camera.bottom = -300; sun.shadow.camera.right = sun.shadow.camera.top = 300; focusSun(0, 0, 200); }
    else if (t < T0(SN.camp)) { sun.shadow.camera.left = sun.shadow.camera.bottom = -60; sun.shadow.camera.right = sun.shadow.camera.top = 60; focusSun(0, 0, 95); }
    else { sun.shadow.camera.left = sun.shadow.camera.bottom = -60; sun.shadow.camera.right = sun.shadow.camera.top = 60; focusSun(0, 0, -6); }
    if (t >= T0(SN.reveal)) sun.position.set(sun.target.position.x + 90, sun.target.position.y + 45, sun.target.position.z + 30);
    sun.shadow.camera.updateProjectionMatrix();

    // walls rise around the camp
    const wk = wallsK(t); walls.scale.y = Math.max(0.001, wk); walls.visible = wk > 0.002;
    filler.scale.y = Math.max(0.001, wk * (1 - gateK(t))); filler.position.y = 0; filler.visible = wk > 0.002 && gateK(t) < 0.999;
    const gk = gateK(t); portal.scale.y = Math.max(0.001, ease.back(gk)); portal.visible = gk > 0.002;
    const dk = doorOpenK(t); doors.forEach(d => { d.piv.visible = gk > 0.5; d.piv.rotation.y = d.s * -1.45 * dk; });
    const barK = inS(t, SN.shut) ? prog(t, wn.barred - 0.2, 0.4, ease.out) : 0; bar.visible = barK > 0.01; bar.position.y = 2.6 + 3 * (1 - barK);
    // camp
    const campOn = t >= T0(SN.camp) && t < T0(SN.court);
    camp.visible = campOn;
    if (campOn) {
      const pk = t => ease.back(prog(t, T0(SN.camp) + 0.1, 0.5, x => x));
      tents.forEach((tg, i) => { const k = clamp(pk(t - i * 0.25)); tg.scale.set(1, Math.max(0.01, k), 1); const wind = inS(t, SN.prob) ? 0.06 * Math.sin(t * 13 + i) : 0; tg.rotation.z = wind; });
      fire.children.forEach((f, k) => { if (k >= 6) { f.scale.set(1, 0.8 + 0.3 * Math.sin(t * 17 + k * 2), 1); f.rotation.y = t * 3; } });
      campBales.forEach((b, i) => { b.visible = true; });
      campPeople.forEach((m, i) => { m.children[1].position.y = 1.5 + 0.03 * Math.sin(t * 3 + i); });
      campCamels.forEach((c, i) => { c.userData.neck.rotation.z = 0.12 * Math.sin(t * 1.5 + i); });
    }
    // thieves: sneak toward the camp (S2), then turned away by the shut gate (S5)
    thieves.forEach((p, i) => {
      if (inS(t, SN.prob)) { const k = prog(t, T0(SN.prob) + 0.3, D(SN.prob), ease.linear); const a = -2.1 + i * 0.22; const R = lerp(22, 10.5, k); p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); p.lookAt(0, 0, 0); p.scale.set(1, 0.82 + 0.04 * Math.sin(t * 9 + i), 1); p.visible = true; }
      else if (inS(t, SN.shut)) { const k = prog(t, T0(SN.shut), wn.barred - T0(SN.shut) + 0.2, ease.linear), back = prog(t, wn.barred + 0.3, 1.2); const x = (i - 1) * 1.6, z = lerp(PD1 + 12, PD1 + 3.5, k) + back * 4; p.position.set(x + Math.sin(t * 2 + i) * 0.1, 0, z); p.rotation.set(0, back > 0.05 ? Math.PI * 0.5 + 0.5 * (i - 1) - Math.PI : -Math.PI / 2 + (i - 1) * 0.2 - Math.PI / 2 * 0, 0); if (back <= 0.05) p.lookAt(0, 0, PD0); else p.lookAt(x * 4, 0, z + 20); p.scale.set(1, 0.85, 1); p.visible = true; }
      else p.visible = false;
    });
    // wind, sand and frost (S2)
    const windOn = inS(t, SN.prob);
    windIM.visible = sandIM.visible = windOn; frostIM.visible = windOn && t > wn.freez - 0.3;
    if (windOn) {
      winds.forEach((w, i) => {
        if (i < 70) { const ph = (w.a + t * w.v * 0.9) % 1; _o.position.set(-30 + ph * 60, 0.4 + w.b * 5, -30 + w.c * 42); _o.rotation.set(0, 0, 0); _o.scale.set(1.5 + w.v * 1.5, 1, 1); _o.updateMatrix(); windIM.setMatrixAt(i, _o.matrix); }
        const ph = (w.b + t * w.v * 1.2) % 1; _o.position.set(-26 + ph * 46, 0.15 + w.c * 1.6 + 0.3 * Math.sin(t * 5 + i), -28 + w.a * 36); _o.scale.setScalar(1); _o.updateMatrix(); sandIM.setMatrixAt(i, _o.matrix);
        if (i < 90) { const f = (w.c + t * 0.25 * w.v) % 1; _o.position.set(-16 + w.a * 26 + Math.sin(t + i) * 0.5, 6 - f * 6, -26 + w.b * 30); _o.rotation.set(t + i, i, 0); _o.updateMatrix(); frostIM.setMatrixAt(i, _o.matrix); }
      });
      windIM.instanceMatrix.needsUpdate = sandIM.instanceMatrix.needsUpdate = frostIM.instanceMatrix.needsUpdate = true;
    }
    // caravan on the road
    caravan.forEach(c => c.visible = false); drivers.forEach(d => d.visible = false);
    if (t < T0(SN.camp)) { const s0 = 95 - t * 2.4; caravan.forEach((c, i) => { onRoad(c, s0 + i * 4.6); c.visible = true; c.userData.walk(t + i * 0.7); c.position.y = 0.04 * Math.abs(Math.sin(t * 4.2 + i)); c.userData.neck.rotation.z = 0.08 * Math.sin(t * 4.2 + i); }); drivers.forEach((d, i) => { onRoad(d, s0 - 2.8 + i * 9.2, -1, -1.6); d.rotation.y += Math.PI / 2; d.visible = true; d.position.y = 0.05 * Math.abs(Math.sin(t * 7 + i)); }); }
    if (inS(t, SN.gate)) { const s0 = 14 - (t - T0(SN.gate)) * 3.0; caravan.slice(0, 3).forEach((c, i) => { walkPath(c, s0 + i * 5.2); c.visible = true; c.userData.walk(t + i); }); drivers[0].visible = true; walkPath(drivers[0], s0 - 2.2, -1, 1.3); drivers[0].rotation.y += Math.PI / 2; }
    if (inS(t, SN.free)) { const u = t - T0(SN.free); caravan.forEach((c, i) => { const s = i < 5 ? 16 - u * 3.2 + i * 5.2 : 2 + u * 3.0 - (i - 5) * 5.2; const dir = i < 5 ? -1 : 1; walkPath(c, s, dir, i < 5 ? -1.0 : 1.2); c.visible = s > -14; c.userData.walk(t + i * 0.6); }); drivers.forEach((d, i) => { walkPath(d, 12 - u * 3.2 + i * 6.5, -1, -2.2); d.rotation.y += Math.PI / 2; d.visible = true; }); }
    if (t >= T0(SN.reveal) && t < T0(SN.follow)) { const u = t - T0(SN.reveal); caravan.slice(0, 5).forEach((c, i) => { onRoad(c, 60 - u * 2.6 + i * 4.8); c.visible = true; c.userData.walk(t + i * 0.6); }); }
    // courtyard: paving + well + yard life
    const courtOn = t >= T0(SN.court);
    pave.visible = courtOn; well.visible = courtOn;
    if (courtOn) { const k = inS(t, SN.court) ? ease.back(prog(t, wn.well - 0.25, 0.5, x => x)) : 1; well.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); }
    ring.visible = t >= T0(SN.arches);
    ringFixed.visible = t >= T0(SN.arches);
    bays.forEach((o, i) => { const k = ease.back(bayK(t, i)); o.g.visible = k > 0.005; o.g.scale.set(1, Math.max(0.01, k), 1); });
    hall.visible = t >= T0(SN.hall); if (hall.visible) { const k = inS(t, SN.hall) ? prog(t, T0(SN.hall) + 0.3, Math.max(1.2, wn.hall - T0(SN.hall) - 0.2), ease.out) : 1; hall.scale.y = Math.max(0.001, k); }
    snowIM.visible = inS(t, SN.hall);
    if (snowIM.visible) { snows.forEach((s, i) => { const y = 22 - ((s.y0 + (t - T0(SN.hall)) * s.v) % 22); _o.position.set(s.x + 0.6 * Math.sin(t * 1.3 + s.ph), y, s.z); _o.rotation.set(t + i, i, 0); _o.scale.setScalar(1); _o.updateMatrix(); snowIM.setMatrixAt(i, _o.matrix); }); snowIM.instanceMatrix.needsUpdate = true; }
    const yardOn = inS(t, SN.cargo, SN.stores) || inS(t, SN.gag1, SN.gag2) || t >= T0(SN.free);
    yard.visible = yardOn;
    if (yardOn) {
      const pk = inS(t, SN.cargo) ? prog(t, T0(SN.cargo) + 0.2, 1.6, ease.linear) : 1;
      const stK = inS(t, SN.stores) ? prog(t, wn.locked - 0.2, 1.6, ease.inOut) : (t >= T0(SN.roof) ? 1 : 0);
      yardBales.forEach(o => { const k = clamp(pk * 1.6 - o.n * 0.04); const drop = (1 - ease.out(k)) * 3; const tx = -RF - 2.2, tz = -6 + (o.n % 6) * 2.98 * 0.5 + Math.floor(o.n / 6) * 0.0; const dK = clamp(stK * 1.4 - (o.n % 4) * 0.1); o.b.position.set(lerp(o.x, tx - (o.n % 2) * 0.9, dK), drop + 0, lerp(o.z, -8.9 + Math.floor(o.n / 2) * 2.98 * 0.66, dK)); o.b.visible = k > 0.01; });
      sacks.forEach((o, i) => { const k = ease.back(clamp(pk * 1.5 - 0.3 - i * 0.05)); o.s.scale.setScalar(Math.max(0.01, k)); o.top.scale.setScalar(Math.max(0.01, k)); const dK = clamp(stK * 1.4 - 0.2 - (i % 3) * 0.1); o.s.position.x = o.top.position.x = lerp(o.x, -RF - 1.6 - (i % 2) * 0.8, dK); o.s.position.z = o.top.position.z = lerp(o.z, -9 - (i % 5) * 0.9 + 3.8, dK); });
      yardCamels.forEach((o, i) => { const sk = clamp(stK * 1.3 - i * 0.15); const tx = RF + 2.1, tz = o.tz; let x = o.x, z = o.z, ry = o.ry + 0.2 * Math.sin(t * 0.7 + i);
        if (sk > 0) { const p1 = V3(RF - 3.5, 0, tz); const k1 = clamp(sk * 2), k2 = clamp(sk * 2 - 1); x = lerp(lerp(o.x, p1.x, k1), tx, k2); z = lerp(lerp(o.z, p1.z, k1), tz, k2); ry = k2 > 0 ? 0 : Math.atan2(-(p1.z - o.z), p1.x - o.x); }
        if (t >= T0(SN.gag1)) { x = tx; z = tz; ry = Math.PI; }
        o.c.position.set(x, 0, z); o.c.rotation.y = ry; o.c.userData.walk(t + i, sk > 0 && sk < 1); o.c.userData.neck.rotation.z = 0.1 * Math.sin(t * 1.8 + i); });
      yardPeople.forEach(o => { o.m.position.set(o.x + 0.4 * Math.sin(t * 0.8 + o.i), 0.04 * Math.abs(Math.sin(t * 6 + o.i)), o.z + 0.4 * Math.cos(t * 0.7 + o.i)); o.m.rotation.y = t * 0.5 + o.i; });
    }
    roofBeds.visible = inS(t, SN.roof);
    endCamel.visible = t >= T0(SN.follow); if (endCamel.visible) { const u = t - T0(SN.follow); endCamel.position.set(-17 + u * 1.6, 0, -11 + u * 0.3); endCamel.rotation.y = -0.18; endCamel.userData.walk(t); endCamel.userData.neck.rotation.z = 0.08 * Math.sin(t * 4.2); }
    // scale + gag
    const scaleOn = inS(t, SN.gag1, SN.gag2);
    scale.visible = scaleOn; scaleMerch.visible = scaleOn;
    let tilt = 0.0, gOn = false;
    if (scaleOn) {
      const land = prog(t, wn.hops, 0.45, ease.inOut);
      const add = [wn.one13, wn.five, wn.bale].map(x => t - x);
      const kick = add.reduce((a, d) => a + (d > 0 && d < 0.6 ? Math.sin(d * 22) * 0.06 * (1 - d / 0.6) : 0), 0);
      tilt = lerp(0.0 + 0.03 * Math.sin(t * 2), 0.26, ease.out(land)) + (t > wn.hops ? kick : 0);
      const budgeK = t - wn.budge; if (budgeK > 0 && budgeK < 0.5) tilt += -0.06 * Math.sin(budgeK * Math.PI / 0.5);
      beam.rotation.z = tilt;
      pans.forEach(o => { const ex = o.s * 1.5 * Math.cos(tilt), ey = 2.7 + o.s * 1.5 * Math.sin(tilt); o.pg.position.set(ex, ey - 1.35, 0); o.ch.forEach(c => { const bx = Math.cos(c.a) * 0.6, bz = Math.sin(c.a) * 0.6; const a = V3(0, 1.35, 0), b = V3(bx, 0.05, bz); c.rr.position.copy(a.clone().add(b).multiplyScalar(0.5)); c.rr.scale.y = a.distanceTo(b); const dir = a.clone().sub(b).normalize(); c.rr.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); }); });
      const R = pans[1].pg.position;
      const nb = t < wn.one13 ? 0 : t < wn.five ? 1 : 6;
      bolts.forEach((b, k) => { b.visible = k < nb && t < wn.bale + 0.1; const lay = k === 0 ? 0 : k; b.position.set(R.x + (k % 3 - 1) * 0.28 * (k > 0), R.y + 0.18 + Math.floor(k / 3) * 0.26 + (k === 0 ? 0 : 0) - (k === 0 && nb > 1 ? 0 : 0), R.z + (k === 0 ? 0 : 0)); const dropT = k === 0 ? wn.one13 : wn.five + (k - 1) * 0.06; b.position.y += 0.8 * (1 - ease.out(clamp((t - dropT) / 0.25))); });
      bigBale.visible = t >= wn.bale; bigBale.position.set(R.x, R.y + 0.5 + 1.2 * (1 - ease.out(clamp((t - wn.bale) / 0.3))), R.z);
      scaleMerch.rotation.y = Math.PI + 0.3 * Math.sin(t * 2); scaleMerch.position.y = 0.04 * Math.abs(Math.sin(t * 6));
      // Gus: waddles up, hops onto the left pan, smug head bob
      gOn = true; gus.scale.setScalar(0.5); fold();
      const L = pans[0].pg.position, start = V3(SC.x - 3.2, 0.02, SC.z + 0.9);
      const panTop = V3(SC.x + L.x, L.y + 0.07, SC.z + L.z);
      if (t < wn.hops) { const k = prog(t, T0(SN.gag1) + 0.1, wn.hops - T0(SN.gag1) - 0.2, ease.linear); gus.position.copy(start.clone().lerp(V3(SC.x - 2.3, 0.02, SC.z + 0.5), k)); gus.position.y += 0.05 * Math.abs(Math.sin(t * 10)); gus.rotation.set(0, 0.4, 0); }
      else { const k = land; gus.position.copy(V3(SC.x - 2.3, 0.02, SC.z + 0.5).lerp(panTop, k)); gus.position.y += 1.0 * Math.sin(k * Math.PI); gus.rotation.set(0, lerp(0.4, -0.7, k), 0); if (k < 1) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } }
      head.rotation.set(0, 0, t > wn.budge ? 0.25 + 0.1 * Math.sin(t * 7) : 0.12 * Math.sin(t * 6));
    }
    // chain of inns
    chain.forEach((o, i) => { const tt = i === 0 ? wn.next - 0.1 : wn.km - 0.2 + (i - 1) * 0.45; const k = inS(t, SN.twist, SN.chain) ? ease.back(prog(t, tt, 0.5, x => x)) : 0; o.g.visible = k > 0.01; o.g.scale.set(1, Math.max(0.01, k), 1); });
    dotIM.visible = inS(t, SN.twist, SN.chain);
    if (dotIM.visible) { roadDots.forEach((d, i) => { const s = ((d.s + t * d.v) % 950 + 950) % 950; const p = roadPt(s); _o.position.set(p.x + d.side * 1.4, 1.2, p.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1); _o.updateMatrix(); dotIM.setMatrixAt(i, _o.matrix); }); dotIM.instanceMatrix.needsUpdate = true; }

    // Gus at the end: on the well rim
    if (!scaleOn && t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(GFT).add(V3(1.4 * (1 - landK), 0.6 * Math.sin(landK * Math.PI), 0.8 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(1.05, 1.4, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));   // camera bearing from Gus (radians, from +x toward +z)
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const cr = u => 0.55 * u + 0.45 * ease.cruise(u);
  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 2.4 : 1; cam.rotateY(end * hk * (0.02 * Math.sin(t * 4.7) + 0.008 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.016 * Math.sin(t * 5.9 + 1) + 0.005 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.1 * Math.sin(t * 3.6)); const bd = t - wn.budge; if (bd > 0 && bd < 0.5) cam.rotateX(0.04 * Math.sin(bd * 40) * (1 - bd * 2)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  const rp = s => roadPt(s);
  dir
    // S0 hook: fast low pass along the caravan walking toward the camera's start
    .follow(T0(0), (t, u) => { const s0 = 95 - t * 2.4; const sc = lerp(s0 - 12, s0 + 40, 1 - Math.pow(1 - u, 1.3)); const p = rp(sc), q = rp(sc + 7); return { pos: [p.x + lerp(2.5, 2.2, u), lerp(1.15, 1.9, u) + 0.25 * Math.sin(u * 13), p.z], look: [q.x - 1.0 + 2.4 * Math.sin(u * 8.5), lerp(2.8, 2.2, u), q.z + lerp(5, 3, u)] }; }, { fov: 64 })
    // S1 camp: orbit as tents pop up
    .follow(T0(1), (t, u) => { const k = cr(u), a = lerp(-0.6, 0.7, k), R = lerp(15, 11.5, k); return { pos: [Math.sin(a) * R, lerp(5.5, 3.6, k), Math.cos(a) * R], look: [0, 0.8, 0] }; }, { fov: 60 })
    // S2 low among the tents: wind, frost, thieves creeping in
    .follow(T0(2), (t, u) => { const k = cr(u), R = lerp(22, 10.5, prog(t, T0(2) + 0.3, D(2), ease.linear)), a = -2.1 + 0.22 + lerp(0.85, 0.05, k), Rc = R + lerp(5, 3.2, k); return { pos: [Math.cos(a) * Rc, lerp(1.9, 2.7, k), Math.sin(a) * Rc], look: [lerp(-4, 0, k), 1.0, lerp(-7, -1, k)] }; }, { fov: 64 })
    // S3 walls rise around the camp: camera rises with them outside the south-east corner
    .follow(T0(3), (t, u) => { const k = cr(u), a = lerp(0.2, 1.25, k), R = lerp(32, 27.5, k); return { pos: [Math.cos(a) * R, lerp(2.0, 16, k), Math.sin(a) * R], look: [0, lerp(2.5, 3.5, k), 0] }; }, { fov: 60 })
    // S4 outside the south face: gate punched, a loaded camel walks through
    .follow(T0(4), (t, u) => { const k = cr(u); return { pos: [lerp(12, 5.0, k), lerp(4.2, 2.6, k), lerp(46, PD1 + 9, k)], look: [lerp(-2, -0.5, k), lerp(4.5, 3.8, k), PD0] }; }, { fov: 62 })
    // S5 sunset: doors swing shut, bar drops; thieves turn away
    .follow(T0(5), (t, u) => { const k = cr(u), a = lerp(-0.5, 0.35, k); return { pos: [Math.sin(a) * 15, lerp(2.2, 4.2, k), PD1 + Math.cos(a) * 15], look: [0, 3.6, PD1] }; }, { fov: 60 })
    // S6 fly in through the gate to the courtyard and the well
    .follow(T0(6), (t, u) => { const k = 0.35 * u + 0.65 * ease.inOut(u); const z = lerp(PD1 + 10, 2.5, k); return { pos: [0.4 * Math.sin(u * 3), lerp(3.0, 4.2, clamp((PD0 - z) / 12)), z], look: [0, lerp(3.0, 0.6, k), z - 12] }; }, { fov: 64 })
    // S7 arches pop around the courtyard: low orbit around the well
    .follow(T0(7), (t, u) => { const k = cr(u); return { pos: [lerp(-9, 6, k), lerp(2.6, 3.4, k), lerp(-RF + 5.5, -RF + 6.5, k)], look: [lerp(-1, 14, k), 2.2, -RF - 1] }; }, { fov: 66 })
    // S8-S9 cargo in the yard, then into stores and stables
    .follow(T0(8), (t, u) => { const k = cr(u); return { pos: [lerp(-1.5, 8, k), lerp(2.8, 3.4, k), lerp(5.5, 7.5, k)], look: [lerp(-7, 15, k), lerp(0.7, 1.6, k), lerp(-1.5, 0, k)] }; }, { fov: 64 })
    // S10 night: glide along the roof over the sleepers
    .follow(T0(10), (t, u) => { const k = cr(u); return { pos: [lerp(20.8, 19.4, k), lerp(11.2, 10.2, k), lerp(-15, 6, k)], look: [lerp(14.0, 13.6, k), RH + 0.3, lerp(-6, 15, k)] }; }, { fov: 64 })
    // S11 the winter hall rises behind the north wall
    .follow(T0(11), (t, u) => { const k = cr(u), a = lerp(-2.1, -1.2, k); return { pos: [Math.cos(a) * 34, lerp(26, 16, k), -26 + Math.sin(a) * 34 * 0.9], look: [0, 4, -28] }; }, { fov: 60 })
    // S12-S13 the gag at the balance scale
    .follow(T0(12), (t, u) => { const k = cr(u), a = lerp(2.3, 1.3, k), R = lerp(7.4, 6.0, k); return { pos: [SC.x + Math.cos(a) * R, lerp(2.9, 2.5, k), SC.z + Math.sin(a) * R], look: [SC.x + lerp(-0.8, 0.1, k), lerp(1.5, 1.7, k), SC.z] }; }, { fov: 58 })
    // S14-S15 rise high: the road and the chain of inns
    .follow(T0(14), (t, u) => { const k = cr(u); return { pos: [lerp(14, 34, k), lerp(14, 72, Math.min(1, k * 1.6)), lerp(-10, 420, k * k)], look: [lerp(0, 10, k), 0, lerp(30, 640, k)] }; }, { fov: 60 })
    // S16 back at the gate: caravans streaming in and out
    .follow(T0(16), (t, u) => { const k = cr(u); return { pos: [lerp(-9, -4.2, k), lerp(2.0, 3.2, k), lerp(PD1 + 22, PD1 + 6.5, k)], look: [lerp(1.5, 0, k), 3.2, PD1 - 4] }; }, { fov: 62 })
    // S17 high orbit over the whole complex
    .follow(T0(17), (t, u) => { const k = cr(u), a = lerp(0.6, 2.2, k), R = lerp(52, 42, k); return { pos: [Math.cos(a) * R, lerp(36, 24, k), -12 + Math.sin(a) * R], look: [0, 2, -12] }; }, { fov: 58 })
    // S18 golden-hour orbit with the caravan arriving
    .follow(T0(18), (t, u) => { const k = cr(u), a = lerp(1.5, 0.55, k), R = lerp(62, 50, k); return { pos: [Math.cos(a) * R, lerp(19, 12, k), -6 + Math.sin(a) * R], look: [0, 3, -8] }; }, { fov: 58 })
    // S19 Gus on the well rim, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(8.8, 8.45, clamp((t - T0(19)) / (END - T0(19)))), cy = GFT.y + 2.2;
      const [dx, dz] = camDirF(t);
      return { pos: [GFT.x + dx * d, cy, GFT.z + dz * d], look: [GFT.x, cy, GFT.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.silk0, wn.thieves, wn.blank, wn.gate4, wn.barred, wn.well, wn.room, wn.stables, wn.roof, wn.hall, wn.budge, wn.march, wn.km, wn.free, wn.y1229, wn.m2, T0(SN.reveal) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.build, type: 'thud' }, { t: wn.add, type: 'thud' }, { t: wn.barred, type: 'thud' }, { t: wn.well, type: 'ding' }, { t: wn.bale + 0.25, type: 'thud' }, { t: wn.free, type: 'ding' }, { t: T0(SN.reveal) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const inBox = (p, x0, x1, y0, y1, z0, z1, m = 0.35) => p.x > x0 - m && p.x < x1 + m && p.y > y0 - m && p.y < y1 + m && p.z > z0 - m && p.z < z1 + m;
  const blocked = (p, t) => {
    if (p.y < 0.5) return 'ground';
    for (const d of dunes) { const q = ((p.x - d.x) / d.sx) ** 2 + ((p.z - d.z) / d.sz) ** 2; if (q < 1 && p.y < d.sy * Math.sqrt(1 - q) + 0.6) return 'dune'; }
    const wk = wallsK(t), gk = gateK(t);
    if (wk > 0.01) {
      const wh = WH * wk + 0.4, inGate = Math.abs(p.x) < GW - 0.5 && p.y < GS - 0.4 && gk > 0.99 && doorOpenK(t) > 0.95;
      if (p.y < wh && Math.abs(p.x) < HW + 0.4 && Math.abs(p.z) < HW + 0.4 && !(Math.abs(p.x) < IN - 0.4 && Math.abs(p.z) < IN - 0.4)) { if (!(inGate && p.z > 0)) return 'wall'; }
      for (const [x, z] of [[-HW, -HW], [HW, -HW], [-HW, HW], [HW, HW], ...midT]) if (Math.hypot(p.x - x, p.z - z) < 3.1 && p.y < WH * wk + 1.8) return 'tower';
    }
    if (gk > 0.01 && inBox(p, -PW, PW, 0, PH * gk, PD0, PD1) && !(Math.abs(p.x) < GW - 0.5 && p.y < GS - 0.4 && doorOpenK(t) > 0.95)) return 'portal';
    if (gk > 0.5 && doorOpenK(t) < 0.95 && inBox(p, -GW, GW, 0, GS, PD0 - 2.8, PD0 + 1)) return 'doors';
    if (t >= T0(SN.arches)) {
      const ax = Math.abs(p.x), az = Math.abs(p.z);
      if (p.y < RH + 0.4 && ax < IN && az < IN && (ax > RF - 0.4 || az > RF - 0.4)) { if (!(p.z > 0 && ax < PASS - 0.5 && p.y < RH - SLAB - 0.4)) return 'rooms'; }
    }
    if (hall.visible && inBox(p, -HALL.x - 2, HALL.x + 2, 0, HALL.h + 9 * hall.scale.y, HALL.z0 - 2, HALL.z1)) return 'hall';
    if (t >= T0(SN.court) && Math.hypot(p.x, p.z) < WR + 0.5 && p.y < WELLH + 0.6) return 'well';
    if (scale.visible && Math.hypot(p.x - SC.x, p.z - SC.z) < 2.3 && p.y < 3.2) return 'scale';
    for (const c of [...caravan, ...yardCamels.map(o => o.c), endCamel]) { if (!c.visible || (c.parent === yard && !yard.visible)) continue; const l = c.worldToLocal(p.clone()); if (l.x > -1.8 && l.x < 2.8 && Math.abs(l.z) < 1.6 && l.y < 3.6) return 'camel'; }
    if (camp.visible) { for (const tg of tents) if (Math.hypot(p.x - tg.position.x, p.z - tg.position.z) < 2.3 && p.y < 2.8) return 'tent'; for (const c of campCamels) if (Math.hypot(p.x - c.position.x, p.z - c.position.z) < 2.3 && p.y < 2.2) return 'camel'; }
    for (const o of chain) if (o.g.visible && Math.abs(p.x - o.g.position.x) < 24 && Math.abs(p.z - o.g.position.z) < 24 && p.y < 12) return 'chain';
    if (gus.visible && p.distanceTo(gus.position) < 1.0 * gus.scale.x) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`silk-road-caravanserai: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`silk-road-caravanserai: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16)
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`silk-road-caravanserai: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

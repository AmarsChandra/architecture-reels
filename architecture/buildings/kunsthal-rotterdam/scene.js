// Kunsthal, Rotterdam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (1 unit = 1 m): the dike runs along x at the back (z < -25, top at y 6, river beyond), the park is in front (z > 0, y 0).
// The box covers x -25..25, z -25..25, roof at y 16. The service road runs along x through it at park level (z -7.5..-0.5,
// clear height 5.5). The public ramp runs along z through the middle (slot x -3..3): flat at dike level over the road,
// then sloping down to the park at z 25. Cutaway shots hide the outer shell of one half and show its interior
// (east half: halls + tilting floors + route; west half: auditorium over the restaurant), so the camera never enters walls.
import { instBoxes, canvasTex, withFollow, placeHud, local, headPivot, pboxMM } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f4f7a, 0x8a3b4a, 0xd9a441, 0x3f6e5a, 0xe8e2d4, 0x6a4f8a, 0xc06a3a, 0x30343a];
  const occ = [];

  // ---------------- site constants ----------------
  const HB = 25, SL = 3, RZ0 = -7.5, RZ1 = -0.5, RH = 5.5, TOP = 16, DK = 6;
  const rampY = z => z <= RZ1 ? DK : Math.max(0, DK * (1 - (z - RZ1) / (HB - RZ1)));
  const slopeY = z => z < -25 ? DK : z > -9 ? 0 : DK * (-9 - z) / 16;     // dike embankment

  // ---------------- textures + materials ----------------
  const glassTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#41566a'; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(190,220,240,0.35)'); gr.addColorStop(1, 'rgba(40,60,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9dde0'; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillRect(62, 0, 4, h);
    const r = rng(3); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,230,190,${0.15 + r() * 0.25})`; g.fillRect(8 + r() * 100, 70 + r() * 40, 12, 40); }
  });
  const glassM = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.3, metalness: 0.2, emissive: 0xffc890, emissiveMap: glassTex, emissiveIntensity: 0 });
  const stoneTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d8ccb4'; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let k = 0; k < 600; k++) { const v = 190 + r() * 40 | 0; g.fillStyle = `rgba(${v},${v - 12},${v - 30},0.5)`; g.fillRect(r() * w, r() * h, 3 + r() * 8, 1 + r() * 2); }
    g.fillStyle = 'rgba(120,105,85,0.5)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); for (let y = 0; y < h; y += 32) g.fillRect(((y / 32) % 2) * 32 + 16, y, 2, 32);
  });
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 });
  const corrTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9d3cf'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(70,90,90,0.25)'; g.fillRect(x + 4, 0, 2, h); }
    g.fillStyle = 'rgba(60,70,70,0.5)'; g.fillRect(0, 0, w, 3);
  });
  const corrM = new THREE.MeshStandardMaterial({ map: corrTex, roughness: 0.5, emissive: 0xffd9a0, emissiveMap: corrTex, emissiveIntensity: 0 });
  const concTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#a9a7a2'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let k = 0; k < 500; k++) { const v = 140 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},0.4)`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = 'rgba(80,80,80,0.4)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    for (let x = 16; x < w; x += 32) for (let y = 16; y < h; y += 32) { g.fillStyle = 'rgba(70,70,70,0.5)'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  });
  const concM = new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.95 });
  const roofM = kit.mat(0x8d8f8f), floorM = kit.mat(0xd9d4cb), darkM = kit.mat(0x2d3238);
  const groundTex = (base, seed, kind) => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    if (kind === 'grass') { for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x, 0, 16, h); }
      for (let k = 0; k < 900; k++) { const v = r(); g.fillStyle = v > 0.5 ? `rgba(40,90,30,${0.25 + r() * 0.3})` : `rgba(230,250,190,${0.2 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 5); }
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(250,240,150,${0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 1.6, 0, 7); g.fill(); } }
    else { for (let k = 0; k < 900; k++) { const v = 50 + r() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.55)`; g.fillRect(r() * w, r() * h, 2, 2); }
      for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(25,25,28,0.5)'; g.fillRect(r() * w, r() * h, 20 + r() * 30, 2); } }
  });
  const tiled = (tex, rx, ry, extra = {}) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, ...extra }); };
  const gT = groundTex('#8fc46e', 61, 'grass'), aT = groundTex('#4f5257', 62, 'asph'), dT = groundTex('#86b862', 63, 'grass');
  const grassM = tiled(gT, 150, 67), dikeM = tiled(dT, 1 / 5, 1 / 5);
  const asphM = tiled(aT, 150, 3), asph2M = tiled(aT, 150, 1.4), paveM = kit.mat(0xc8c0b2);
  const orangeM = kit.mat(0xf07a2a, { emissive: 0x5a2000, emissiveIntensity: 0.4 });
  const rampM = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#9a9590'; g.fillRect(0, 0, w, h); g.fillStyle = '#857f78'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); }), roughness: 0.95 });

  // ---------------- ground: park, dike, river ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  kit.box(scene, [900, 2.0, 900], 0, [0, -2.2, 0], { material: kit.mat(0x6b5440) });
  flat(900, 400, 0, 0, 191, grassM);                                   // park z -9..391
  // dike profile (z, y) extruded along x
  { const sh = new THREE.Shape([new THREE.Vector2(-8.5, -0.3), new THREE.Vector2(-9, 0), new THREE.Vector2(-25, DK), new THREE.Vector2(-70, DK), new THREE.Vector2(-86, 0.2), new THREE.Vector2(-86, -0.3)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 900, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(450, 0, 0);
    const m = new THREE.Mesh(g, dikeM); m.receiveShadow = true; m.castShadow = true; scene.add(m); occ.push(m); }
  flat(900, 18, 0, DK + 0.08, -39, asphM);                             // dike road z -48..-30
  flat(900, 5, 0, DK + 0.08, -27.5, tiled(concTex, 300, 1.7, { color: 0xe8e2d6 }));                            // dike pavement z -30..-25
  { const L = []; for (let x = -450; x < 450; x += 6) for (const z of [-34.5, -43.5]) L.push({ p: [x, DK + 0.1, z], s: [3, 0.03, 0.18] }); instBoxes(scene, kit.mat(0xf0eee6), L, false); }
  kit.box(scene, [900, 0.5, 0.8], 0, [0, DK, -39], { material: kit.mat(0xb8b4ac) });   // central reservation
  kit.water(scene, [900, 400], [0, 0.15, -286]);
  flat(900, 8, 0, 0.06, -4, asph2M);                                    // service road z -8..0
  { const L = []; for (let x = -450; x < 450; x += 6) L.push({ p: [x, 0.08, -4], s: [3, 0.03, 0.15] }); instBoxes(scene, kit.mat(0xf0eee6), L, false); }
  flat(900, 1.0, 0, 0.07, -8.4, paveM);
  // park paths: along the ramp axis and across
  flat(7, 130, 0, 0.06, 90, paveM); flat(260, 5, 0, 0.06, 40, paveM); flat(5, 120, -60, 0.06, 100, paveM);
  // pond
  { const p = new THREE.Mesh(new THREE.CircleGeometry(18, 28), kit.mat(0x6fb3d2, { roughness: 0.3 })); p.rotation.x = -Math.PI / 2; p.position.set(40, 0.05, 80); scene.add(p); }
  // trees in the park (keep the ramp axis and near-building zone clear)
  const parkTrees = [];
  { const r = rng(21); for (let k = 0; k < 140; k++) { const x = -200 + r() * 400, z = 30 + r() * 170;
      if (Math.abs(x) < 9 || Math.abs(z - 40) < 5 || Math.hypot(x - 40, z - 80) < 21 || (Math.abs(x) < 45 && z < 50) || (Math.abs(x) < 22 && z < 80)) continue;
      parkTrees.push(kit.tree(scene, [x, 0, z], 1.4 + r() * 0.9)); } }
  // trees along the foot of the dike + at the sides of the building
  for (let x = -200; x <= 200; x += 13) if (Math.abs(x) > 34 && !(x > -80 && x < -30)) kit.tree(scene, [x, 0, 6], 1.5 + (Math.abs(x) % 3) * 0.2);
  // dike top: trees on the river side, lamps (none near the hook path)
  for (let x = -440; x <= 440; x += 16) kit.tree(scene, [x, DK, -55], 1.4);
  for (let x = -440; x <= 440; x += 16) if (Math.abs(x) > 60) kit.tree(scene, [x + 8, DK, -27.2], 1.2);
  { const LP = []; for (let x = -440; x < 440; x += 25) { if (x < -40 || x > 40) LP.push({ p: [x, DK + 3.5, -29.4], s: [0.14, 7, 0.14] }); LP.push({ p: [x + 12, DK + 3.5, -48.6], s: [0.14, 7, 0.14] }); } instBoxes(scene, darkM, LP, false); }
  // neighbouring museum blocks around the park
  { const B = [[-110, 20, -70, 70, 18, stoneM], [70, 30, 120, 60, 14, glassM], [-160, -8, -120, 40, 24, concM], [140, 70, 190, 120, 20, stoneM], [-40, 170, 20, 200, 16, glassM]];
    B.forEach(([x0, z0, x1, z1, h, m]) => occ.push(pboxMM(scene, [x0, 0, z0], [x1, h, z1], [m, m, roofM, roofM, m, m], 4))); }
  kit.city(scene, [-450, 220, 450, 420], { seed: 5, minH: 14, maxH: 70, cell: 26, fill: 0.7 });
  kit.city(scene, [-450, -430, 450, -330], { seed: 9, minH: 20, maxH: 150, cell: 30, fill: 0.75 });
  kit.city(scene, [-450, -6, -230, 200], { seed: 13, minH: 12, maxH: 45, cell: 24, fill: 0.7 });
  kit.city(scene, [230, -6, 450, 200], { seed: 17, minH: 12, maxH: 45, cell: 24, fill: 0.7 });

  // ---------------- vehicles ----------------
  const truck = (color) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7.2, 3.4, 2.5], color, [-1.4, 0.6, 0]); kit.box(g, [2.4, 2.6, 2.4], 0xe8e2d4, [3.4, 0.5, 0]); kit.box(g, [0.1, 1.0, 2.0], 0x2d3a46, [4.62, 1.8, 0]);
    for (const [dx, dz] of [[3.4, 1.1], [3.4, -1.1], [-0.5, 1.1], [-0.5, -1.1], [-3.6, 1.1], [-3.6, -1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); g.add(w); }
    return g;
  };
  const dikeCars = []; { const cc = [0x2f4f7a, 0xe8e2d4, 0x3a3f47, 0x7a8a95, 0xd9a441, 0x5a7a5a, 0x1e8a6a, 0xf2f2f2];
    const lanes = [[-33, 1], [-36.5, 1], [-41.5, -1], [-45, -1]];
    for (let k = 0; k < 72; k++) { const [z, d] = lanes[k % 4]; const c = k % 7 === 3 ? truck(0xd9a441) : kit.car(scene, [0, 0, 0], cc[k % cc.length], 0); c.rotation.y = d > 0 ? 0 : Math.PI; dikeCars.push({ c, z, x0: -300 + Math.floor(k / 4) * 33 + (k % 4) * 9, v: d * (16 + (k % 4) * 1.5) }); } }
  const roadVeh = []; [[0xf2f2f2, 1], [0x3f6e5a, -1], [0xd9a441, 1], [0x2f4f7a, -1]].forEach(([c, d], k) => {
    const o = k % 2 ? kit.car(scene, [0, 0, 0], c, 0) : truck(c); o.rotation.y = d > 0 ? 0 : Math.PI; roadVeh.push({ c: o, z: d > 0 ? -2.3 : -5.7, x0: -150 + k * 75, v: d * 11 }); });
  const truck0 = truck(0x2f6fb0); truck0.visible = false;                // the truck that meets the naive box
  const truckG = truck(0xd9a441); truckG.rotation.y = Math.PI; truckG.visible = false;   // the gag truck (westbound)
  const truckT = truck(0xe8e2d4); truckT.rotation.y = Math.PI; truckT.visible = false;   // tunnel shot truck
  // people on the dike + park
  const dikeWalk = []; { const r = rng(18); for (let k = 0; k < 40; k++) dikeWalk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), z: -26 - r() * 3, x0: -200 + r() * 400, v: (r() > 0.5 ? 1 : -1) * (1.0 + r() * 0.6), ph: r() * 9 }); }
  const parkWalk = []; { const r = rng(19); for (let k = 0; k < 30; k++) { const alongX = k % 2; parkWalk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[(k + 3) % 8], 1), alongX, c: alongX ? 40 + (r() - 0.5) * 3 : (r() - 0.5) * 4, s0: alongX ? -120 + r() * 240 : 30 + r() * 100, v: (r() > 0.5 ? 1 : -1) * (1 + r() * 0.5), ph: r() * 9 }); } }

  // ---------------- naive box (S1-S2) ----------------
  const naive = pboxMM(scene, [-HB, 0, -HB], [HB, TOP, HB], [concM, concM, roofM, roofM, concM, concM], 4); naive.visible = false;

  // ---------------- the building shell ----------------
  const uppers = new THREE.Group(), lowers = new THREE.Group(); scene.add(uppers, lowers);
  const E = {}, W = {};
  E.up = pboxMM(uppers, [SL, RH, -HB], [HB, TOP, HB], [stoneM, glassM, roofM, concM, glassM, corrM], 4);
  E.s = pboxMM(lowers, [SL, 0, -HB], [HB, RH, RZ0], [concM, concM, roofM, concM, concM, concM], 4);
  E.n = pboxMM(lowers, [SL, 0, RZ1], [HB, RH, HB], [glassM, glassM, roofM, concM, glassM, concM], 4);
  W.up = pboxMM(uppers, [-HB, RH, -HB], [-SL, TOP, HB], [glassM, corrM, roofM, concM, stoneM, corrM], 4);
  W.s = pboxMM(lowers, [-HB, 0, -HB], [-SL, RH, RZ0], [concM, concM, roofM, concM, concM, concM], 4);
  W.n = pboxMM(lowers, [-HB, 0, RZ1], [-SL, RH, HB], [glassM, concM, roofM, concM, glassM, concM], 4);
  const slotUp = pboxMM(uppers, [-SL, RH, -HB], [SL, TOP, HB], [concM, concM, roofM, concM, concM, concM], 4);
  const slotLo = [pboxMM(lowers, [-SL, 0, -HB], [SL, RH, RZ0], [concM, concM, roofM, concM, concM, concM], 4), pboxMM(lowers, [-SL, 0, RZ1], [SL, RH, HB], [concM, concM, roofM, concM, concM, concM], 4)];
  occ.push(E.up, E.s, E.n, W.up, W.s, W.n);
  // roof furniture: an orange steel beam along the top, skylights, plant boxes
  const roofE = new THREE.Group(), roofW = new THREE.Group(); uppers.add(roofE, roofW);
  kit.box(roofE, [0.8, 1.6, 44], 0, [HB - 2, TOP, 0], { material: orangeM });
  for (let z = -20; z <= 20; z += 8) kit.box(roofE, [10, 0.6, 4], 0, [14, TOP, z], { material: glassM });
  for (let z = -18; z <= 18; z += 12) kit.box(roofW, [8, 0.6, 5], 0, [-14, TOP, z], { material: glassM });
  kit.box(roofW, [3, 3.2, 3], 0, [-20, TOP, -18], { material: concM }); kit.box(roofW, [2.2, 2.0, 2.2], 0, [-9, TOP, 18], { material: kit.mat(0xb7bcc0) });
  // lintel ledge over the west road mouth (Gus perches here in S14)
  const ledge = kit.box(uppers, [1.4, 0.3, 7.6], 0, [-HB - 0.7, RH - 0.3, -4], { material: concM });
  // tunnel ceiling lamps + side wall stripes
  const tunLampM = kit.mat(0xfff2c8, { emissive: 0xffe0a0, emissiveIntensity: 1.3 });
  { const L = []; for (let x = -24; x <= 24; x += 4) L.push({ p: [x, RH - 0.15, -4], s: [1.4, 0.1, 0.4] }); instBoxes(uppers, tunLampM, L, false); }
  { const L = []; for (let x = -24; x <= 24; x += 2) for (const z of [RZ0 + 0.06, RZ1 - 0.06]) L.push({ p: [x, 1.2, z], s: [0.9, 0.25, 0.05] }); instBoxes(scene, kit.mat(0xf2c14e), L, false); }

  // ---------------- the ramp (S5 on) ----------------
  const ramp = new THREE.Group(); scene.add(ramp); ramp.visible = false;
  { // ramp body in three pieces (z, y profiles extruded across the slot) so the road void under the deck stays open
    const mk = pts => { const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: 2 * SL, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(SL, 0, 0); const m = new THREE.Mesh(g, rampM); m.castShadow = m.receiveShadow = true; ramp.add(m); return m; };
    mk([[-HB, -0.2], [-HB, DK], [RZ0, DK], [RZ0, -0.2]]);
    mk([[RZ0, RH], [RZ0, DK], [RZ1, DK], [RZ1, RH]]);
    mk([[RZ1, -0.2], [RZ1, DK], [HB, 0.02], [HB, -0.2]]);
  }
  // railings
  for (const s of [-1, 1]) {
    const pts = []; for (let z = -HB; z <= HB; z += 2.5) pts.push([s * (SL - 0.15), rampY(z), z]);
    pts.forEach(([x, y, z]) => kit.rod(ramp, [x, y, z], [x, y + 1.05, z], 0.03, 0, { material: kit.mat(0xd9dde0) }));
    for (let k = 0; k < pts.length - 1; k++) kit.rod(ramp, [pts[k][0], pts[k][1] + 1.05, pts[k][2]], [pts[k + 1][0], pts[k + 1][1] + 1.05, pts[k + 1][2]], 0.04, 0, { material: kit.mat(0xd9dde0) });
  }
  // front door on the east slot wall, halfway down
  const DZ = 12, DY = rampY(DZ);
  const doorFrame = kit.box(scene, [0.25, 2.9, 3.4], 0, [SL + 0.02, DY - 0.1, DZ], { material: darkM }); doorFrame.visible = false;
  const doorL = kit.box(scene, [0.08, 2.6, 1.5], 0, [SL - 0.08, DY, DZ - 0.78], { material: kit.mat(0x9fc3d8, { emissive: 0x405870, emissiveIntensity: 0.6 }) });
  const doorR = kit.box(scene, [0.08, 2.6, 1.5], 0, [SL - 0.08, DY, DZ + 0.78], { material: kit.mat(0x9fc3d8, { emissive: 0x405870, emissiveIntensity: 0.6 }) });
  const doorGlow = kit.box(scene, [0.05, 2.6, 3.0], 0, [SL + 0.06, DY, DZ], { material: kit.mat(0xffe3b0, { emissive: 0xffd08a, emissiveIntensity: 1.2 }) });
  [doorL, doorR, doorGlow].forEach(o => o.visible = false);
  // ramp walkers
  const rampWalk = []; { const r = rng(31); for (let k = 0; k < 16; k++) rampWalk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), x: (r() - 0.5) * 3.6, z0: r() * 70, v: (k % 3 ? 1 : -1) * (1.1 + r() * 0.4), ph: r() * 9 }); }
  const doorPair = [0, 1].map(i => local(kit, scene, [0, 0, 0], [0x8a3b4a, 0xd9a441][i], 1));

  // ---------------- east interior (S8-S11) ----------------
  const intE = new THREE.Group(); scene.add(intE); intE.visible = false;
  kit.box(intE, [HB - SL, 0.06, HB - RZ1], 0, [(HB + SL) / 2, 0, (HB + RZ1) / 2], { material: floorM });
  kit.box(intE, [0.3, TOP - RH, 2 * HB], 0, [SL + 0.15, RH, 0], { material: glassM });
  kit.box(intE, [0.3, RH, HB - RZ1], 0, [SL + 0.15, 0, (HB + RZ1) / 2], { material: glassM });
  kit.box(intE, [HB - SL, TOP, 0.3], 0, [(HB + SL) / 2, 0, -HB + 0.15], { material: concM });
  kit.box(intE, [HB - SL, RH, 0.3], 0, [(HB + SL) / 2, 0, RZ1 + 0.15], { material: concM });
  kit.box(intE, [HB - SL, RH, HB + RZ0], 0, [(HB + SL) / 2, 0, (RZ0 - HB) / 2], { material: concM });   // solid base under the dike side
  // columns
  { const L = []; for (const x of [10, 18]) for (const z of [6, 14, 22]) L.push({ p: [x, RH / 2 - 0.3, z], s: [0.35, RH - 0.6, 0.35] }); instBoxes(intE, kit.mat(0xe8e4dc), L); }
  // tilting slabs (pivot at z = 0)
  const slab = (y, z0, z1) => { const g = new THREE.Group(); g.position.set(0, y, 0); intE.add(g); kit.box(g, [HB - SL - 0.3, 0.4, Math.abs(z1 - z0)], 0, [(HB + SL) / 2 + 0.15, -0.4, (z0 + z1) / 2], { material: floorM }); return g; };
  const B1 = slab(RH + 0.4, -HB, 0), B2 = slab(RH + 0.4, 0, HB), C1 = slab(10.9, -HB, 0), C2 = slab(10.9, 0, HB);
  // art: blank coloured panels on walls + crates (no real artworks)
  const PANEL = [0xff9a5c, 0x5fb0e8, 0xffd34a, 0x8fd08a, 0xd9c2ff, 0xf27f9b];
  const panels = [];
  [[RH + 0.4, -HB + 0.32, 4], [10.9, -HB + 0.32, 4], [0, RZ1 + 0.32, 4]].forEach(([y, z, n], j) => { for (let k = 0; k < n; k++) { const m = kit.box(intE, [2.6, 1.8, 0.08], 0, [6.5 + k * 5, y + 1.3, z], { material: kit.mat(PANEL[(k + j) % 6], { emissive: PANEL[(k + j) % 6], emissiveIntensity: 0.25 }) }); panels.push(m); } });
  const crates = []; for (let k = 0; k < 5; k++) { const c = new THREE.Group(); intE.add(c); kit.box(c, [1.8, 1.4, 1.4], 0xc79a62, [0, 0, 0]); kit.box(c, [1.85, 0.15, 1.45], 0x8a6a48, [0, 0.6, 0]); crates.push(c); }
  const pedestals = []; for (let k = 0; k < 4; k++) { const p = new THREE.Group(); intE.add(p); kit.box(p, [0.9, 1.0, 0.9], 0xf2f0ea, [0, 0, 0]); kit.box(p, [0.5, 0.6, 0.5], PANEL[k], [0, 1.0, 0]); pedestals.push(p); }
  // visitors on the slabs (tilt with them)
  const slabPeople = [];
  [[B1, -14], [B1, -6], [B2, 8], [B2, 17], [C1, -16], [C1, -5], [C2, 9], [C2, 19]].forEach(([g, z], k) => { const p = local(kit, g, [9 + (k % 3) * 5, 0, z], CLOTH[k % 8], 1); slabPeople.push(p); });
  const hallPeople = []; for (let k = 0; k < 6; k++) hallPeople.push(local(kit, intE, [8 + (k % 3) * 6, 0.05, 8 + Math.floor(k / 3) * 9], CLOTH[(k + 2) % 8], 1));
  // hall glow volumes (S9)
  const hallGlow = [[0.1, RH, RZ1 + 0.4, HB - 0.2], [RH + 0.45, 10.4, -HB + 0.4, HB - 0.2], [10.95, TOP - 0.2, -HB + 0.4, HB - 0.2]].map(([y0, y1, z0, z1]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(HB - SL - 0.8, y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set((HB + SL) / 2, (y0 + y1) / 2, (z0 + z1) / 2); intE.add(m); return m; });
  // the spiral route: a glowing tube that draws itself (S11)
  const route = new THREE.CatmullRomCurve3([V3(SL + 0.6, DY + 0.5, DZ), V3(9, 0.6, 16), V3(20, 0.6, 21), V3(23, 1.2, 24), V3(22, RH + 1.4 - 2.3, 22),
    V3(18, RH + 1.0, 2), V3(17, RH + 0.9, -18), V3(8, RH + 0.9, -22), V3(6, 8.9, -22), V3(7, 11.4, -2), V3(14, 11.4, 18), V3(22, 11.4, 22),
    V3(25.8, 9, 14), V3(25.8, 4, 6), V3(25.8, 1.0, 2), V3(17, 0.6, 7), V3(9, 0.6, 12)]);
  const tubeGeo = new THREE.TubeGeometry(route, 400, 0.28, 8, false);
  const tubeM = new THREE.MeshBasicMaterial({ color: 0xffd34a });
  const tube = new THREE.Mesh(tubeGeo, tubeM); intE.add(tube);
  const tubeN = tubeGeo.index.count;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), kit.mat(0xffffff, { emissive: 0xffe08a, emissiveIntensity: 1.5 })); intE.add(dot);
  const routeWalk = []; for (let k = 0; k < 7; k++) routeWalk.push(local(kit, intE, [0, 0, 0], CLOTH[k % 8], 1));

  // ---------------- west interior: auditorium over the restaurant (S12) ----------------
  const intW = new THREE.Group(); scene.add(intW); intW.visible = false;
  kit.box(intW, [HB - SL, 0.06, HB - RZ1], 0, [-(HB + SL) / 2, 0, (HB + RZ1) / 2], { material: kit.mat(0xc79a62) });
  kit.box(intW, [0.3, TOP - RH, 2 * HB], 0, [-SL - 0.15, RH, 0], { material: glassM });
  kit.box(intW, [0.3, RH, HB - RZ1], 0, [-SL - 0.15, 0, (HB + RZ1) / 2], { material: glassM });
  kit.box(intW, [HB - SL, TOP, 0.3], 0, [-(HB + SL) / 2, 0, -HB + 0.15], { material: concM });
  kit.box(intW, [HB - SL, RH, 0.3], 0, [-(HB + SL) / 2, 0, RZ1 + 0.15], { material: concM });
  kit.box(intW, [HB - SL, 0.4, HB + 0.5], 0, [-(HB + SL) / 2, RH, (-HB + 0.5) / 2], { material: floorM });   // hall floor over the road
  kit.box(intW, [HB - SL, 0.4, 2 * HB], 0, [-(HB + SL) / 2, 10.5, 0], { material: floorM });             // top hall floor
  // auditorium: stepped rows rising to the north
  const ROWS = 10, rowD = 2.2;
  const seatsL = [], stepsL = [], aud = [];
  for (let k = 0; k < ROWS; k++) {
    const z0 = 2 + k * rowD, yTop = RH + 0.4 + k * 0.42;
    stepsL.push({ p: [-(HB + SL) / 2, RH + 0.4 + (yTop - RH - 0.4) / 2 - 0.2, z0 + rowD / 2], s: [HB - SL - 0.4, yTop - RH - 0.4 + 0.4, rowD] });
    for (let x = -23; x <= -5; x += 1.2) seatsL.push({ p: [x, yTop + 0.3, z0 + 1.2], s: [0.9, 0.6, 0.7] });
    if (k % 2 === 0) for (let x = -21; x <= -6; x += 3.7) aud.push([x + (k % 4) * 0.4, yTop, z0 + 1.0]);
  }
  instBoxes(intW, kit.mat(0x7a5a44), stepsL); instBoxes(intW, kit.mat(0x2f4f7a), seatsL);
  aud.forEach(([x, y, z], i) => { const p = local(kit, intW, [x, y, z], CLOTH[i % 8], 0.9); p.rotation.y = Math.PI; });
  const screen = kit.box(intW, [14, 3.6, 0.15], 0, [-14, RH + 1.4, 0.9], { material: kit.mat(0xdfefff, { emissive: 0xa8d0ff, emissiveIntensity: 0.9 }) });
  // restaurant under the slope
  const tables = []; { const r = rng(44); for (let k = 0; k < 12; k++) { const g = new THREE.Group(); g.position.set(-22 + (k % 4) * 5, 0, 4 + Math.floor(k / 4) * 6); intW.add(g);
      kit.box(g, [1.2, 0.06, 1.2], 0xf2f0ea, [0, 0.8, 0]); kit.box(g, [0.12, 0.8, 0.12], 0x30343a, [0, 0, 0]);
      kit.box(g, [0.25, 0.25, 0.25], [0xffd34a, 0xff9a5c, 0x8fd08a][k % 3], [0.2, 0.86, 0.1]);
      for (const s of [-1, 1]) local(kit, g, [s * 0.95, 0, 0], CLOTH[(k * 2 + (s > 0)) % 8], 0.85).rotation.y = s * Math.PI / 2;
      tables.push(g); } }
  { const L = []; for (let x = -22; x <= -6; x += 4) for (let z = 4; z <= 18; z += 6) L.push({ p: [x, 4.9, z], s: [0.5, 0.15, 0.5] }); instBoxes(intW, kit.mat(0xfff2c8, { emissive: 0xffd08a, emissiveIntensity: 1.4 }), L, false); }

  // ---------------- measuring bar (S0) + detour dots (S4) + plan strips (S6) ----------------
  const barM = kit.mat(0xffd34a, { emissive: 0x806000 });
  const bar = new THREE.Group(); scene.add(bar); bar.position.set(-4, 0, -8.6);
  const barRod = kit.box(bar, [0.35, 1, 0.35], 0, [0, 0, 0], { material: barM }); const barTick = [0, 1].map(i => kit.box(bar, [2.2, 0.3, 0.3], 0, [0, i * DK, 0], { material: barM, center: true }));
  const topLine = kit.box(scene, [0.25, 0.25, 16.6], 0, [-4, DK, -16.9], { material: barM, center: true });
  const dotM = kit.mat(0xff9a5c, { emissive: 0xff6a20, emissiveIntensity: 0.9 });
  const detour = new THREE.CatmullRomCurve3([V3(-8, DK + 0.6, -27), V3(-40, DK + 0.6, -27), V3(-70, DK + 0.6, -27), V3(-80, DK + 0.6, -24), V3(-80, 3.5, -16), V3(-80, 0.6, -9), V3(-80, 0.6, 2), V3(-70, 0.6, 12), V3(-40, 0.6, 14), V3(-10, 0.6, 30)]);
  const ND = 60, dDots = []; for (let k = 0; k < ND; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), dotM); m.position.copy(detour.getPoint(k / (ND - 1))); scene.add(m); m.visible = false; dDots.push(m); }
  const stripY = TOP + 2.2;
  const roadStrip = kit.box(scene, [90, 0.3, RZ1 - RZ0], 0, [0, stripY, (RZ0 + RZ1) / 2], { material: kit.mat(0xffd34a, { emissive: 0xb08000, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 }) });
  const rampStrip = kit.box(scene, [2 * SL, 0.3, 90], 0, [0, stripY + 0.4, 0], { material: kit.mat(0x5fb0e8, { emissive: 0x2060a0, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 }) });
  roadStrip.visible = rampStrip.visible = false;

  // ---------------- Gus + pinwheel (S14), ending (S18) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GSP = 0.55, GP = V3(-HB - 0.75, RH, -2.3);          // on the ledge, facing +z (toward the park edge of the ledge)
  const pin = new THREE.Group(); scene.add(pin); pin.visible = false;
  { kit.box(pin, [0.3, 0.28, 0.3], 0x8a5a3a, [0, 0, 0]); kit.rod(pin, [0, 0.25, 0], [0, 1.05, 0], 0.022, 0, { material: kit.mat(0xe8e2d4) }); }
  const hub = new THREE.Group(); hub.position.set(0, 1.05, 0); pin.add(hub);
  const blades = new THREE.Group(); hub.add(blades);
  [0xffd34a, 0x5fb0e8, 0xff9a5c, 0x8fd08a].forEach((c, k) => { const b = new THREE.Group(); b.rotation.z = k * Math.PI / 2; blades.add(b);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 3), kit.mat(c)); tri.rotation.z = -Math.PI / 2; tri.position.set(0.22, 0.05, 0); tri.scale.set(1, 1, 0.25); b.add(tri); });
  kit.box(hub, [0.07, 0.07, 0.07], 0xffffff, [0, 0, 0.03], { center: true });
  const puffs = []; for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); scene.add(m); m.visible = false; puffs.push(m); }
  const GSF = 0.62, GUSF = V3(6.0, 0.035, 34);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const YA = 1.1, YB = 0.66;
  const YEL = '#ffd34a', ORG = '#ff9a5c', BLU = '#8fd0ff', PUR = '#d9c2ff';
  const wn = {
    six: wAt(/^(6|six)/i, 0), lower: wAt(/^lower/i, 0),
    box1: wAt(/^box/i, 1), dike1: wAt(/^dike/i, 1),
    road2: wAt(/^road/i, 2), trucks2: wAt(/^truck/i, 2),
    lift: wAt(/^lift/i, 3), through3: wAt(/^through/i, 3),
    dike4: wAt(/^dike/i, 4), detour: wAt(/^detour/i, 4),
    ramp5: wAt(/^ramp/i, 5), park5: wAt(/^park/i, 5),
    road6: wAt(/^road/i, 6), ramp6: wAt(/^ramp/i, 6),
    door7: wAt(/^door/i, 7), wander: wAt(/^wander/i, 7),
    perm: wAt(/^permanent/i, 8), change: wAt(/^change/i, 8),
    three: wAt(/^(3|three)/i, 9), together: wAt(/^together/i, 9), one9: wAt(/^one/i, 9),
    twist: wAt(/^twist/i, 10), tilt: wAt(/^tilt/i, 10),
    spiral: wAt(/^spiral/i, 11), down11: wAt(/^down/i, 11),
    audit: wAt(/^auditorium/i, 12), rest: wAt(/^restaurant/i, 12),
    trucks13: wAt(/^truck/i, 13), art13: wAt(/^(art|arc)/i, 13),
    pin: wAt(/^pinwheel/i, 14), truck14: wAt(/^truck/i, 14), whirls: wAt(/^whirl/i, 14),
    n3300: wAt(/^(3|three)/i, 15), n25: wAt(/^(25|twenty)/i, 15),
    n1992: wAt(/^(1992|nineteen)/i, 16), shortcut: wAt(/^shortcut/i, 16),
  };
  const tDrop = (wn.box1 ?? T0(1) + 2.0) - 0.4;
  const tTruckStop = (wn.trucks2 ?? T0(2) + 3) - 1.6;
  const tLift = (wn.lift ?? T0(3) + 1.6) - 0.3, tThrough = (wn.through3 ?? T0(3) + 3) - 0.6;
  const tDetour = (wn.detour ?? T0(4) + 3) - 1.4;
  const tRamp = (wn.ramp5 ?? T0(5) + 1.3) - 0.3;
  const tRoadS = (wn.road6 ?? T0(6) + 2.5) - 0.3, tRampS = (wn.ramp6 ?? T0(6) + 3.4) - 0.3;
  const tDoor = (wn.door7 ?? T0(7) + 1.6) - 0.3;
  const tSwap = (wn.change ?? T0(8) + 2.5) - 0.8;
  const tHall = (wn.three ?? T0(9) + 0.7) - 0.1;
  const tTilt = (wn.tilt ?? T0(10) + 3.4) - 0.5;
  const tRoute = T0(11) + 0.2;
  const tWhoosh = (wn.truck14 ?? T0(14) + 3.6) + 0.15;
  H(lbl('6 M', { color: YEL }), (wn.six ?? 3.8) - 0.1, T0(1), 0, YA, 0.13);
  H(lbl('BIG BOX'), tDrop + 0.4, T0(2), 0, YA, 0.1);
  H(lbl('ROAD BLOCKED', { color: ORG }), tTruckStop + 1.4, T0(3), 0, YA, 0.085);
  H(lbl('ROAD THROUGH', { color: YEL }), tThrough + 0.3, T0(4), 0, YA, 0.085);
  H(lbl('DETOUR', { color: ORG }), tDetour + 0.6, T0(5), 0, YA, 0.1);
  H(lbl('PUBLIC RAMP', { color: BLU }), tRamp + 1.0, T0(6), 0, YA, 0.09);
  H(lbl('ROAD', { color: YEL }), tRoadS + 0.3, T0(7), 0, YA, 0.1);
  H(lbl('RAMP', { color: BLU }), tRampS + 0.3, T0(7), 0, YB, 0.1);
  H(lbl('FRONT DOOR', { color: YEL }), tDoor + 0.3, T0(8), 0, YA, 0.09);
  H(lbl('NO COLLECTION', { color: ORG }), (wn.perm ?? T0(8) + 1.2) - 0.1, T0(9), 0, YA, 0.08);
  H(lbl('3 HALLS', { color: YEL }), tHall, T0(10), 0, YA, 0.12);
  H(lbl('TILTED FLOORS', { color: YEL }), tTilt + 0.4, T0(11), 0, YA, 0.085);
  H(lbl('ONE LOOP', { color: YEL }), (wn.spiral ?? T0(11) + 1.6) - 0.1, T0(12), 0, YA, 0.1);
  H(lbl('AUDITORIUM', { color: PUR }), (wn.audit ?? T0(12) + 0.6) - 0.1, T0(13), 0, YA, 0.09);
  H(lbl('RESTAURANT', { color: YEL }), (wn.rest ?? T0(12) + 2.8) - 0.1, T0(13), 0, YB, 0.08);
  H(lbl('ART ABOVE', { color: PUR }), (wn.art13 ?? T0(13) + 3.4) - 0.2, T0(14), 0, YA, 0.09);
  H(lbl('WHOOSH!', { color: YEL }), tWhoosh + 0.15, T0(15), 0, YA, 0.11);
  H(kit.bubble(scene, 'Nailed it!', [0, 0, 0], 1), tWhoosh + 0.9, T0(15), 0.0, -0.62, 0.11);
  H(lbl('3,300 M²', { color: YEL }), (wn.n3300 ?? T0(15) + 1) - 0.1, T0(16), 0, YA, 0.12);
  H(lbl('25 SHOWS A YEAR', { color: BLU }), (wn.n25 ?? T0(15) + 3.4) - 0.1, T0(16), 0, YB, 0.08);
  H(lbl('1992', { color: YEL }), (wn.n1992 ?? T0(16) + 2.2) - 0.1, T0(17), 0, YA, 0.13);
  H(lbl('KUNSTHAL'), T0(17) + 0.3, END + 1, 0, 1.3, 0.1);
  H(lbl('Rotterdam', { color: '#ffe9c2' }), T0(17) + 0.8, T0(18), 0, 0.9, 0.07);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.5, END + 1, 0.4, -0.52, 0.085);

  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const cutE = t => t >= T0(8) && t < T0(12);
  const cutW = t => t >= T0(12) && t < T0(13);
  const loopX = (x0, v, t, L = 300) => ((x0 + t * v + L) % (2 * L) + 2 * L) % (2 * L) - L;

  on(t => {
    const gold = t < T0(16) ? 0 : t < T0(17) ? 0.55 * prog(t, T0(16), 2.5) : lerp(0.55, 1, prog(t, T0(17), 1.2));
    setGolden(gold);
    camera.near = 0.1;
    glassM.emissiveIntensity = 0.12 + 0.6 * gold; corrM.emissiveIntensity = 0.45 * gold;
    // dike traffic + walkers
    dikeCars.forEach(o => o.c.position.set(loopX(o.x0, o.v, t), DK + 0.08, o.z));
    dikeWalk.forEach(o => { const x = loopX(o.x0, o.v, t, 200); o.p.position.set(x, DK + 0.1 + Math.abs(Math.sin(t * 7 + o.ph)) * 0.06, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; o.p.visible = !(t < T0(1) && Math.abs(x + 20) < 12); });
    parkWalk.forEach(o => { const s = o.s0 + ((t * o.v) % 60 + 60) % 60 - 30; const x = o.alongX ? s : o.c, z = o.alongX ? o.c : s; o.p.position.set(x, 0.05 + Math.abs(Math.sin(t * 7 + o.ph)) * 0.06, z); o.p.rotation.y = o.alongX ? (o.v > 0 ? Math.PI / 2 : -Math.PI / 2) : (o.v > 0 ? 0 : Math.PI); o.p.visible = !(t >= T0(18) - 0.01 && Math.hypot(x - GUSF.x, z - GUSF.z) < 9); });
    // building state
    const built = t >= T0(3);
    naive.visible = t >= T0(1) && t < T0(3);
    if (naive.visible) { const d = prog(t, tDrop, 0.5, ease.in); naive.position.y = TOP / 2 + 40 * (1 - d) - 0.25 * Math.sin(Math.PI * clamp((t - tDrop - 0.5) / 0.3)) * (t > tDrop + 0.5); }
    const lift = built ? prog(t, tLift, 1.1, ease.inOut) : 0;
    uppers.visible = lowers.visible = built;
    uppers.position.y = -RH * (1 - lift); lowers.scale.y = Math.max(0.001, lift);
    const slotK = t < T0(5) ? 0 : prog(t, tRamp - 0.6, 0.9, ease.in);
    slotUp.visible = built && slotK < 0.999; slotUp.position.y = (TOP + RH) / 2 + 30 * slotK;
    slotLo.forEach(m => m.visible = built && t < tRamp + 0.1);
    const rampK = t < T0(5) ? 0 : prog(t, tRamp, 0.8, ease.out);
    ramp.visible = rampK > 0.001; ramp.position.y = 14 * (1 - rampK);
    // cutaways
    const ce = cutE(t), cw = cutW(t);
    [E.up, E.s, E.n, roofE].forEach(m => m.visible = !ce); intE.visible = ce;
    [W.up, W.n, roofW].forEach(m => m.visible = !cw); intW.visible = cw;
    // road vehicles
    roadVeh.forEach(o => { o.c.visible = built && !(t >= T0(13) && t < T0(15)); o.c.position.set(loopX(o.x0, o.v, t, 150), 0.02, o.z); });
    truck0.visible = t >= T0(2) && t < T0(4);
    if (truck0.visible) { const a = prog(t, T0(2), tTruckStop - T0(2) + 1.0, ease.out); let x = lerp(-90, -31.5, a); if (t > tThrough) x = -31.5 + 70 * prog(t, tThrough, 3.5, ease.in) ** 1; truck0.position.set(x + (t > tTruckStop + 1 && t < tLift ? 0.04 * Math.sin(t * 40) : 0), 0.02, -2.3); }
    truckT.visible = t >= T0(13) && t < T0(14);
    if (truckT.visible) truckT.position.set(lerp(40, -60, (t - T0(13)) / (T1(13) - T0(13) + 0.4)), 0.02, -5.7);
    truckG.visible = t >= T0(14) && t < T0(15);
    if (truckG.visible) truckG.position.set(-HB + 12 - 15 * (t - tWhoosh + 0.8), 0.02, -5.7);
    // ramp walkers + the pair at the door
    rampWalk.forEach(o => { const z = ((o.z0 + t * o.v) % 70 + 70) % 70 - 35; o.p.position.set(o.x, (Math.abs(z) <= HB ? rampY(z) : z < 0 ? DK : 0) + 0.05 + Math.abs(Math.sin(t * 7 + o.ph)) * 0.05, z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI;
      o.p.visible = ramp.visible && !(t >= T0(7) && t < T0(8) && z > DZ - 6) && !(t >= T0(16) && t < T0(17) && z > 16) && !(t >= T0(18) - 0.01 && z > 28); });
    const dOn = t >= T0(7) && t < T0(8);
    [doorFrame, doorL, doorR, doorGlow].forEach(o => o.visible = ramp.visible && !ce);
    { const k = dOn ? prog(t, tDoor, 0.6, ease.out) : t >= T0(8) ? 1 : 0; doorL.position.z = DZ - 0.78 - 1.3 * k; doorR.position.z = DZ + 0.78 + 1.3 * k; doorGlow.visible = doorGlow.visible && k > 0.2; }
    doorPair.forEach((p, i) => { p.visible = dOn; if (!dOn) return; const w = prog(t, tDoor + 0.6 + i * 0.4, 1.6, ease.inOut); const z0 = DZ + 3 + i * 1.2;
      const z = lerp(z0, DZ + (i ? 0.5 : -0.5), clamp(w * 1.4)), x = lerp(-1 + i * 0.8, SL + 1.2, clamp(w * 1.6 - 0.6));
      p.position.set(x, rampY(z) + 0.05 + Math.abs(Math.sin(t * 7 + i)) * 0.05, z); p.rotation.y = w < 0.6 ? Math.PI : Math.PI / 2; });
    // S0 measuring bar
    const bk = t < T0(1) ? prog(t, (wn.six ?? 3.8) - 0.9, 0.7, ease.out) : 0;
    bar.visible = bk > 0.001; barRod.scale.y = Math.max(0.01, DK * bk); barTick[1].position.y = DK * bk; topLine.visible = bk > 0.98;
    // S4 detour dots
    dDots.forEach((m, k) => { const v = t >= T0(4) && t < T0(5); m.visible = v && prog(t, tDetour, 1.6, ease.linear) * ND > k; if (m.visible) m.scale.setScalar(0.8 + 0.4 * Math.sin(t * 8 - k * 0.5)); });
    // S6 strips
    roadStrip.visible = t >= T0(6) && t < T0(7) && t > tRoadS; rampStrip.visible = t >= T0(6) && t < T0(7) && t > tRampS;
    if (roadStrip.visible) roadStrip.scale.x = Math.max(0.01, prog(t, tRoadS, 0.6, ease.out));
    if (rampStrip.visible) rampStrip.scale.z = Math.max(0.01, prog(t, tRampS, 0.6, ease.out));
    // east interior: crates/panels swap (S8), halls glow (S9), tilt (S10), route (S11)
    if (ce) {
      crates.forEach((c, k) => { const ph = (t - tSwap) * 0.5 + k * 0.2; const inK = t < tSwap ? 0.5 : (ph % 1); c.position.set(lerp(30, 7 + k * 3.5, clamp(Math.sin(Math.PI * inK) * 1.6)), 0.05, 5 + (k % 2) * 6 + k); });
      panels.forEach((m, k) => { const sw = t > tSwap && t < T0(9) ? Math.floor((t - tSwap) * 2 + k) : k; m.material = kit.mat(PANEL[sw % 6], { emissive: PANEL[sw % 6], emissiveIntensity: 0.25 }); m.scale.y = t > tSwap && t < T0(9) ? 0.6 + 0.4 * Math.abs(Math.cos((t - tSwap) * 3.1 + k)) : 1; });
      pedestals.forEach((p, k) => { p.position.set(8 + k * 4.5, RH + 0.4, -18 + (k % 2) * 4); p.rotation.y = t * 0.8 + k; });
      hallGlow.forEach((m, k) => { const a = t >= T0(9) && t < T0(10) ? prog(t, tHall + k * 0.55, 0.3) * (0.55 + 0.2 * Math.sin(t * 6 + k)) : 0; m.material.opacity = 0.4 * a; m.visible = a > 0.01; });
      const tk = t < T0(10) ? 0 : prog(t, tTilt, 1.0, ease.inOut);
      B2.rotation.x = 0.1 * tk; C1.rotation.x = -0.1 * tk;
      const rk = t < T0(11) ? 0 : prog(t, tRoute, T1(11) - tRoute - 0.3, ease.linear);
      tube.visible = rk > 0.001; tubeGeo.setDrawRange(0, Math.floor(tubeN * rk / 3) * 3);
      dot.visible = rk > 0.001 && rk < 1; if (dot.visible) dot.position.copy(route.getPoint(rk));
      routeWalk.forEach((p, k) => { p.visible = t >= T0(11); if (!p.visible) return; const u = ((t - T0(11)) * 0.05 + k / 7) % 1; const q = route.getPoint(u); p.position.set(q.x, q.y - 0.55, q.z); const d = route.getTangent(u); p.rotation.y = Math.atan2(d.x, d.z); });
      hallPeople.forEach((p, k) => { p.position.x = 8 + (k % 3) * 6 + Math.sin(t * 0.7 + k) * 1.5; });
    }
    if (cw) { screen.material.emissiveIntensity = 0.7 + 0.25 * Math.sin(t * 5); tables.forEach((g, k) => g.children.slice(-2).forEach((p, j) => p.position.y = Math.abs(Math.sin(t * 3 + k + j)) * 0.04)); }

    // ---------------- Gus ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    pin.visible = false; puffs.forEach(p => p.visible = false);
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; gus.scale.setScalar(GSP); gus.position.copy(GP); gus.rotation.y = -Math.PI / 2 - 0.25;
      pin.visible = true; pin.scale.setScalar(GSP * 1.3); pin.position.set(GP.x + 0.1, GP.y, GP.z + 0.95 * GSP + 0.45);
      pin.rotation.y = -0.25;
      const blow = t < tWhoosh - 0.2;
      if (blow) {
        // huff and puff: head lunges, cheeks of air
        const c = (t * 1.6) % 1, lunge = Math.sin(Math.PI * clamp(c / 0.35));
        head.rotation.z = -0.35 * lunge; gus.position.y += 0.03 * lunge;
        puffs.forEach((p, k) => { const u = (c - 0.1 - k * 0.04); if (u < 0 || u > 0.4) return; p.visible = true; const q = u / 0.4;
          p.position.set(GP.x + 0.08, GP.y + 1.15 * GSP - 0.1 * q, GP.z + 0.95 * GSP + q * 0.45); p.scale.setScalar(1 + q * 1.5); p.material.opacity = 0.8 * (1 - q); });
        blades.rotation.z = 0.15 * Math.sin(t * 2);
        fold();
      } else {
        const s = t - tWhoosh; blades.rotation.z = 0.15 - (s > 0 ? 30 * s + 25 * s * s : 0);
        gus.userData.flap(t, s > 0 && s < 0.6); if (!(s > 0 && s < 0.6)) fold();
        if (s > 0 && s < 0.6) gus.position.x -= 0.15 * Math.sin(Math.PI * s / 0.6);
        if (s > 0.8) { gus.rotation.y = lerp(-Math.PI / 2 - 0.25, -Math.PI / 2 - 1.0, prog(t, tWhoosh + 0.8, 0.4)); head.rotation.y = 0.2 * Math.sin(t * 3); gus.position.y += 0.03 * Math.abs(Math.sin(t * 6)); }
      }
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.7, ease.out);
      gus.position.copy(GUSF).add(V3(-1.2 * (1 - land), 2.2 * (1 - land), 0));
      gus.userData.flap(t, land < 0.98);
      if (land >= 0.98) fold();
      gus.rotation.y = finalFace(t) + 1.15;
      head.rotation.y = -0.45 + 0.12 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const finalA = t => lerp(0.62, 0.42, clamp((t - T0(18)) / (END - T0(18))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const hookP = new THREE.CatmullRomCurve3([V3(-190, 7.9, -39), V3(-120, 7.9, -39), V3(-60, 8.0, -39), V3(-30, 8.6, -33), V3(-18, 8.0, -20), V3(-12, 5.2, -4), V3(-9, 3.4, 8)]);
  const hookL = new THREE.CatmullRomCurve3([V3(-150, -8, -39), V3(-90, -8, -38), V3(-35, 0, -31), V3(-8, 4.5, -20), V3(-4, 3.2, -10), V3(-4, 3.0, -9)]);

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.0045 * Math.sin(t * 11.3)); cam.rotateX(0.0065 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  const orbitPos = (cx, cy, cz, r, a, h) => [cx + Math.sin(a) * r, cy + h, cz + Math.cos(a) * r];
  dir
    // S0 hook: fast along the dike traffic, then over the edge and down to the park
    .follow(0, (t, u) => { const k = clamp(0.5 * u + 0.5 * ease.out(u)); return { pos: P(hookP.getPoint(k)), look: P(hookL.getPoint(Math.min(1, k + 0.03))) }; }, { fov: 66 })
    // S1 the naive box drops onto the park
    .follow(T0(1), (t, u) => ({ pos: orbitPos(0, 0, 0, lerp(62, 46, u), lerp(-1.35, -0.35, u), lerp(9, 22, u)), look: [0, lerp(9, 6, u), 0] }), { fov: 62 })
    // S2-S3 the truck meets the box, the box lifts, the road runs through (from the north-west, park level)
    .follow(T0(2), (t, u) => { const k = clamp((t - T0(2)) / (T0(4) - T0(2))), e = ease.inOut(k);
      return { pos: [lerp(-84, -45, e), lerp(9, 7.2, e), lerp(12, 3.5, e)], look: [lerp(-30, -16, e), lerp(3, 4.5, e), -4] }; }, { fov: 64 })
    // S4 the detour: high over the north-west corner
    .follow(T0(4), (t, u) => ({ pos: [lerp(-5, -40, u), lerp(78, 52, u), lerp(52, 40, u)], look: [lerp(-30, -45, u), 0, -8] }), { fov: 62 })
    // S5 the ramp drops into the slot: from the park, on the ramp axis
    .follow(T0(5), (t, u) => ({ pos: [lerp(16, 3, u), lerp(11, 6.5, u), lerp(64, 36, u)], look: [0, lerp(6, 4.5, u), -10] }), { fov: 62 })
    // S6 top-down: the two crossings
    .follow(T0(6), (t, u) => ({ pos: orbitPos(0, 0, 0, 12, lerp(0.2, 1.4, u), lerp(105, 72, u)), look: [0, 0, 0] }), { fov: 58 })
    // S7 the front door, halfway down the ramp
    .follow(T0(7), (t, u) => ({ pos: [lerp(-1.6, -1.2, u), lerp(DY + 2.8, DY + 2.3, u), lerp(DZ + 13, DZ + 8.5, u)], look: [SL, DY + 1.0, DZ - 0.5] }), { fov: 66 })
    // S8-S9 east cutaway: close on hall A, pulling back to show all three halls
    .follow(T0(8), (t, u) => { const k = clamp((t - T0(8)) / (T0(10) - T0(8))), e = ease.inOut(k);
      return { pos: orbitPos(14, 0, 4, lerp(26, 40, e), lerp(0.55, 1.75, e), lerp(3.5, 11, e)), look: [lerp(14, 13, e), lerp(2.5, 7.5, e), lerp(10, 2, e)] }; }, { fov: 64 })
    // S10-S11 floors tilt, the spiral draws itself: slow orbit outside the east side
    .follow(T0(10), (t, u) => { const k = clamp((t - T0(10)) / (T0(12) - T0(10))), e = ease.inOut(k);
      return { pos: orbitPos(14, 0, 0, lerp(40, 32, e), lerp(2.1, 0.35, e), lerp(12, 22, e) + 2 * Math.sin(k * 6)), look: [14, lerp(7, 6, e), 0] }; }, { fov: 64 })
    // S12 west cutaway: auditorium over the restaurant
    .follow(T0(12), (t, u) => ({ pos: [lerp(-36, -33, u), lerp(5, 10, u), lerp(32, 4, u)], look: [-14, lerp(5, 7, u), lerp(16, 6, u)] }), { fov: 66 })
    // S13 inside the road tunnel, low, a truck coming through
    .follow(T0(13), (t, u) => ({ pos: [lerp(-34, -27, u), lerp(2.2, 2.6, u), lerp(-1.6, -1.8, u)], look: [10, lerp(2.4, 3.2, u), -4.4] }), { fov: 72, push: 0.05, drift: 0.04 })
    // S14 Gus on the ledge over the west mouth
    .follow(T0(14), (t, u) => ({ pos: [lerp(-28.4, -27.9, u), lerp(RH + 0.9, RH + 0.6, u), lerp(0.3, -0.3, u)], look: [GP.x + 0.1, RH - 0.4, GP.z - 0.6] }), { fov: 60, push: 0.06, drift: 0.1 })
    // S15 rise over the building
    .follow(T0(15), (t, u) => ({ pos: orbitPos(0, 0, 0, lerp(52, 64, u), lerp(2.4, 2.0, u), lerp(24, 52, u)), look: [0, 6, 0] }), { fov: 60 })
    // S16 evening: people stream down the ramp, from the park end of the slot
    .follow(T0(16), (t, u) => ({ pos: [lerp(1.2, -0.8, u), lerp(2.4, 3.6, u), lerp(36, 27, u)], look: [0, lerp(4.5, 5.5, u), -12] }), { fov: 66 })
    // S17 golden-hour swoop along the dike edge, past the glowing box
    .follow(T0(17), (t, u) => ({ pos: orbitPos(0, 0, 0, lerp(64, 46, u), lerp(-1.5, -0.4, u), lerp(30, 18, u)), look: [0, lerp(8, 6, u), 0] }), { fov: 62 })
    // S18 Gus on the park path, camera gliding toward him
    .follow(T0(18), (t, u) => {
      const d = lerp(5.5, 5.05, clamp((t - T0(18)) / (END - T0(18)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.2 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.2 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.six, tDrop + 0.5, wn.trucks2, wn.through3, wn.detour, wn.ramp5, wn.road6, wn.ramp6, wn.door7, wn.perm, wn.three, wn.tilt, wn.spiral, wn.audit, wn.trucks13, tWhoosh + 0.1, wn.n3300, wn.n25, wn.n1992, T0(17) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tDrop + 0.5, type: 'thud' }, { t: tLift + 1.1, type: 'thud' }, { t: tRamp + 0.8, type: 'thud' }, { t: tTilt + 1.0, type: 'thud' },
    { t: tHall, type: 'ding' }, { t: tWhoosh, type: 'whoosh' }, { t: tWhoosh + 0.9, type: 'ding' }, { t: (wn.n1992 ?? T0(16) + 2.2), type: 'ding' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 5.05, GUSF.y + 1.2, GUSF.z + dz * 5.05], [GUSF.x, GUSF.y + 0.4, GUSF.z], 0.5)) console.error('kunsthal: blocked final view'); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

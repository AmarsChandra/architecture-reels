// Keret House, Warsaw — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (1 unit = 1 m): the street runs along x in front (z > 0). The gap opens at z = 0 between a tenement (left, x < 0)
// and an apartment block (right, x > 0) and runs back to z = -10, tapering from 1.52 m to 0.92 m.
// The house sits in the gap from z = -0.2 to -8.6, raised on two arched footings; floor L1 at y 1.8, L2 at y 4.1, roof 6.4.
// Section shots hide a 5.5 m slice of the right building and the house's right wall ("remove a wall") so the camera never
// has to enter the walls.
import { instBoxes, canvasTex, withFollow, placeHud, local, headPivot, pbox, pboxMM } from './lib.js';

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

  // ---------------- gap geometry ----------------
  const GAPD = 10, ZF = -0.2, ZB = -8.6;
  const gh = z => lerp(0.76, 0.46, clamp(-z / GAPD));          // half-width of the gap
  const hh = z => gh(z) - 0.025;                                 // half-width of the house (outer)
  const YU = 1.7, Y1 = 1.8, Y2 = 4.1, YR = 6.4;                   // underside, floor 1, floor 2, roof
  const TH = Math.atan2(0.3, GAPD);                               // wall slant

  // ---------------- textures + materials ----------------
  const facadeTex = (base, trim, seed) => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 6);
    g.fillStyle = trim; g.fillRect(34, 22, 60, 84);
    g.fillStyle = '#2b333b'; g.fillRect(40, 28, 48, 72);
    g.fillStyle = '#8aa0b2'; g.fillRect(43, 31, 19, 30); g.fillRect(66, 31, 19, 30); g.fillRect(43, 64, 19, 33); g.fillRect(66, 64, 19, 33);
    g.fillStyle = trim; g.fillRect(30, 100, 68, 7);
  });
  const FAC = [['#d9c7a3', '#f1e8d6'], ['#b9b2a4', '#e6e0d4'], ['#c99a74', '#efe0cc'], ['#a8b6a0', '#e4eadf'], ['#e2d6bc', '#b89f78'], ['#9fa8b2', '#e9ecef'], ['#d4b48a', '#f3e6cf']]
    .map(([a, b], i) => new THREE.MeshStandardMaterial({ map: facadeTex(a, b, 7 + i * 13), roughness: 0.9 }));
  const brickTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8f5a44'; g.fillRect(0, 0, w, h); const r = rng(3);
    for (let row = 0; row < 16; row++) for (let c = -1; c < 5; c++) {
      const x = c * 32 + (row % 2) * 16, y = row * 8, v = r();
      g.fillStyle = `rgb(${150 + v * 40 | 0},${88 + v * 25 | 0},${64 + v * 18 | 0})`; g.fillRect(x + 1, y + 1, 30, 6);
    }
    for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(230,220,200,${0.15 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 10 + r() * 30, 6 + r() * 16); }
  });
  const brickM = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 });
  const plasterTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let k = 0; k < 700; k++) { const v = 170 + r() * 50 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},0.5)`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(120,110,100,${0.2 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 20 + r() * 40, 3); }
  });
  const plasterM = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.95 });
  const roofM = kit.mat(0x8f8a84), cutM = kit.mat(0x5e5852);
  const panelTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9c4bb'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(0, 63, w, 2);
    const r = rng(9); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(200,190,170,${r() * 0.2})`; g.fillRect(r() * w, r() * h, 2, 30); }
  });
  const skinM = new THREE.MeshStandardMaterial({ map: panelTex, color: 0xf4f0e8, roughness: 0.6, emissive: 0xffd9a0, emissiveMap: panelTex, emissiveIntensity: 0, side: THREE.DoubleSide });
  const innerM = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.8, emissive: 0xffe2b8, emissiveIntensity: 0 });
  const steelM = kit.mat(0xe8692e, { emissive: 0x5a1a00, emissiveIntensity: 0.5 });
  const woodM = kit.mat(0xc79a62), darkM = kit.mat(0x2d3238);
  const barM = kit.mat(0xffd34a, { emissive: 0x806000 });
  const pipeM = new THREE.MeshStandardMaterial({ color: 0xd0d4d8, emissive: 0xff5a1a, emissiveIntensity: 0, roughness: 0.4, metalness: 0.3 });
  const footM = kit.mat(0x9a948c);

  // ---------------- ground, street, city ----------------
  const flat = (w, d, x, y, z, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  kit.box(scene, [600, 2.0, 600], 0, [0, -3.2, 0], { material: kit.mat(0x6b5440) });     // soil under everything
  flat(600, 300, 0, 0, 150, kit.mat(0xb7b0a4));                                            // pavements + street zone
  flat(600, 260, 0, 0, -154, kit.mat(0xb7b0a4));                                           // behind the blocks
  flat(600, 8, 0, 0.01, 7, kit.mat(0x55575c));                                             // road z 3..11
  for (const z of [6.6, 7.4]) kit.box(scene, [600, 0.04, 0.08], 0, [0, 0.01, z], { material: kit.mat(0x9ea3a8) });   // tram rails
  { const L = []; for (let x = -300; x < 300; x += 5) for (const z of [5, 9]) L.push({ p: [x, 0.015, z], s: [2.4, 0.02, 0.15] }); instBoxes(scene, kit.mat(0xf0eee6), L, false); }
  for (const z of [2.9, 11.1]) kit.box(scene, [600, 0.14, 0.25], 0, [0, 0, z], { material: kit.mat(0xd8d2c6) });
  // pavement slabs near the gap (detail for close shots)
  { const L = []; for (let x = -20; x < 20; x += 1.0) for (let z = 0.2; z < 2.8; z += 1.0) L.push({ p: [x + 0.5, 0.012, z + 0.5], s: [0.96, 0.02, 0.96] }); instBoxes(scene, kit.mat(0xc6bfb2), L, false); }
  // gap floor (x-ray in S4-S5) + the floor under the right slice
  const gapGroundM = new THREE.MeshStandardMaterial({ color: 0x8c8378, roughness: 1, transparent: true, opacity: 1 });
  const gapGround = flat(1.6, GAPD, 0, 0.005, -GAPD / 2, gapGroundM);
  const sliceGround = flat(5.8, 12, 3.6, 0.004, -6, gapGroundM);
  // heating pipes under the gap (run along z, out under the street)
  const pipes = [-0.22, 0.22].map(x => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 26, 14), pipeM); m.rotation.x = Math.PI / 2; m.position.set(x, -0.55, -4); scene.add(m); return m; });
  const pipeGlowM = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const pulses = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), pipeGlowM); m.scale.set(1, 1, 3); scene.add(m); pulses.push({ m, x: k % 2 ? 0.22 : -0.22, ph: k * 0.1 }); }

  // buildings: a pivot at the gap corner, rotated so the inner wall follows the taper
  const bld = (side, parts) => { const g = new THREE.Group(); g.position.set(side * 0.76, 0, 0); g.rotation.y = side * TH; scene.add(g); return g; };
  const L = bld(-1), R = bld(1);
  const fm = i => FAC[i % FAC.length];
  // left: pre-war tenement, 15 m, blank brick party wall on the gap
  occ.push(pboxMM(L, [-14, 0, -24], [0, 15, 0], [brickM, fm(0), roofM, roofM, fm(0), fm(0)], 3.2));
  kit.box(L, [14.3, 0.5, 24.3], 0, [-7, 15, -12], { material: kit.mat(0x6f6a64) });
  // right: apartment block, 21 m. slice next to the gap (hidden in section shots) + the rest
  const slice = new THREE.Group(); R.add(slice);
  const SW = 5.5;
  occ.push(pboxMM(slice, [0, 0, -12], [SW, 21, 0], [fm(5), plasterM, roofM, roofM, fm(5), fm(5)], 3.2));
  kit.box(slice, [SW, 0.4, 12], 0, [SW / 2, 21, -6], { material: kit.mat(0x6f6a64) });
  occ.push(pboxMM(R, [SW, 0, -24], [16, 21, 0], [fm(5), cutM, roofM, roofM, fm(5), cutM], 3.2));
  occ.push(pboxMM(R, [0, 0, -24], [SW, 21, -12], [cutM, plasterM, roofM, roofM, cutM, fm(5)], 3.2));
  kit.box(R, [16, 0.4, 24], 0, [8, 21, -12], { material: kit.mat(0x6f6a64) });
  // back of the gap
  occ.push(pboxMM(scene, [-1.4, 0, -24], [1.4, 13, -GAPD], [plasterM, plasterM, roofM, roofM, plasterM, plasterM], 3.2));
  // roof clutter (chimneys) for the top-down shot
  { const C = []; const r = rng(41); for (let k = 0; k < 18; k++) C.push({ p: [-13 + r() * 12, 15.25 + 0.6, -2 - r() * 20], s: [0.7, 1.2, 0.9] }); instBoxes(scene, kit.mat(0x8a6a58), C); }
  { const C = []; const r = rng(42); for (let k = 0; k < 10; k++) C.push({ p: [2 + r() * 13, 21.2 + 0.7, -2 - r() * 20], s: [1.2, 1.4, 1.2] }); instBoxes(scene, kit.mat(0x7a7d80), C); }
  // the rest of the street (row buildings both sides)
  { const r = rng(4); let k = 1;
    const row = (x0, x1, z0, z1, h) => { const m = fm(k++); occ.push(pboxMM(scene, [x0, 0, z0], [x1, h, z1], [m, m, roofM, roofM, m, m], 3.2)); kit.box(scene, [x1 - x0 + 0.3, 0.45, z1 - z0 + 0.3], 0, [(x0 + x1) / 2, h, (z0 + z1) / 2], { material: kit.mat(0x6f6a64) }); };
    let x = -14.6; while (x > -160) { const w = 10 + Math.floor(r() * 3) * 4; row(x - w, x, -24, 0, 12 + Math.floor(r() * 4) * 3.2); x -= w; }
    x = 16.4; while (x < 160) { const w = 10 + Math.floor(r() * 3) * 4; row(x, x + w, -24, 0, 12 + Math.floor(r() * 4) * 3.2); x += w; }
    x = -160; while (x < 160) { const w = 10 + Math.floor(r() * 3) * 4; row(x, x + w, 14, 32, 12 + Math.floor(r() * 4) * 3.2); x += w; }
  }
  { const r = rng(9), A = [], B = []; for (let x = -300; x < 300; x += 24) for (let z = -300; z < 300; z += 24) {
      if (z > -40 && z < 40) continue;
      const h = 10 + r() * 16; A.push({ p: [x + 12, h / 2, z + 12], s: [19, h, 19] }); B.push({ p: [x + 12, h + 0.3, z + 12], s: [19.4, 0.6, 19.4] }); }
    instBoxes(scene, kit.mat(0xd8cdb8), A); instBoxes(scene, kit.mat(0x8a8580), B); }
  // street trees + lamps (none right at the gap)
  { const TL = []; for (let x = -150; x < 150; x += 11) for (const z of [11.6]) TL.push([x + 5, z]);
    TL.forEach(([x, z], i) => kit.tree(scene, [x, 0, z], 1.1 + (i % 3) * 0.15));
    const LP = []; for (let x = -150; x < 150; x += 17) if (Math.abs(x - 8) > 5) LP.push({ p: [x + 8, 2.5, 2.7], s: [0.12, 5, 0.12] }, { p: [x + 2, 2.5, 11.3], s: [0.12, 5, 0.12] }); instBoxes(scene, kit.mat(0x2a2d30), LP, false); }
  const walkers = []; { const r = rng(18); for (let k = 0; k < 46; k++) { const side = k % 2; walkers.push({ p: local(kit, scene, [0, 0, 0], CLOTH[k % 8], 1), z: side ? 12.0 + r() * 1.6 : 0.8 + r() * 1.4, x0: -150 + r() * 300, v: (r() > 0.5 ? 1 : -1) * (1.0 + r() * 0.8), ph: r() * 9 }); } }
  const cars = []; { const cc = [0x2f4f7a, 0xe8e2d4, 0x3a3f47, 0x7a8a95, 0xd9a441, 0x5a7a5a, 0x1e8a6a, 0xf2f2f2]; for (let k = 0; k < 14; k++) { const dirn = k % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], cc[k % cc.length], dirn > 0 ? 0 : Math.PI); cars.push({ c, z: dirn > 0 ? 4.6 : 9.4, x0: -150 + k * 21, v: dirn * (9 + (k % 3) * 2) }); } }
  // tram (yellow and red-free: cream and deep yellow)
  const tram = new THREE.Group(); scene.add(tram);
  { kit.box(tram, [26, 2.6, 2.4], 0xf2c14e, [0, 0.4, 0]); kit.box(tram, [26.1, 0.9, 2.42], 0x2d3640, [0, 1.6, 0]); kit.box(tram, [26.2, 0.4, 2.44], 0xf6efe0, [0, 2.6, 0]);
    for (let x = -12; x <= 12; x += 2) kit.box(tram, [0.15, 0.9, 2.46], 0xf2c14e, [x, 1.6, 0]);
    kit.box(tram, [0.1, 1.0, 0.1], 0x333333, [0, 3.0, 0]); }

  // ---------------- naive shed (S1-S2) ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  const planks = []; for (let k = 0; k < 6; k++) planks.push(kit.box(naive, [1.62, 0.08, 0.5], 0, [0, 3.2, -0.3 - k * 0.52], { material: woodM }));
  const door = new THREE.Group(); door.position.set(0, 0, 0.05); naive.add(door);
  kit.box(door, [0.9, 2.1, 0.06], 0x6a4a34, [0, 0, 0]); kit.box(door, [0.08, 0.08, 0.08], 0xd9b24a, [0.32, 1.0, 0.05]);
  const doorFrame = [kit.box(naive, [0.1, 3.2, 0.12], 0, [-0.7, 0, 0.05], { material: woodM }), kit.box(naive, [0.1, 3.2, 0.12], 0, [0.7, 0, 0.05], { material: woodM })];
  const neigh = [[-2.4, 6.6, 0.4, 0x8a3b4a], [2.6, 9.8, 0.4, 0x3f6e5a]].map(([x, y, z, c]) => { const p = local(kit, scene, [x, y, z], c, 1); p.visible = false; return p; });

  // ---------------- the house ----------------
  const house = new THREE.Group(); scene.add(house);
  // steel cage (slides in S3, settles S5)
  const cage = new THREE.Group(); house.add(cage);
  const zs = []; for (let k = 0; k <= 7; k++) zs.push(lerp(ZF, ZB, k / 7));
  for (const s of [-1, 1]) {
    zs.forEach(z => kit.rod(cage, [s * (hh(z) - 0.05), YU, z], [s * (hh(z) - 0.05), YR, z], 0.035, 0, { material: steelM, shadow: true }));
    for (const y of [YU, Y2 - 0.1, YR]) kit.rod(cage, [s * (hh(ZF) - 0.05), y, ZF], [s * (hh(ZB) - 0.05), y, ZB], 0.035, 0, { material: steelM });
    if (s < 0) for (let k = 0; k < 7; k++) kit.rod(cage, [s * (hh(zs[k]) - 0.05), YU, zs[k]], [s * (hh(zs[k + 1]) - 0.05), Y2 - 0.1, zs[k + 1]], 0.025, 0, { material: steelM });
  }
  zs.forEach(z => { for (const y of [YU, YR]) kit.rod(cage, [-(hh(z) - 0.05), y, z], [hh(z) - 0.05, y, z], 0.03, 0, { material: steelM }); });
  // footings: two arches straddling the pipes (S5)
  const feet = [-1.4, -7.2].map(z => { const g = new THREE.Group(); g.position.z = z; scene.add(g);
    const w = gh(z) - 0.06;
    kit.box(g, [0.24, 2.9, 0.5], 0, [-w + 0.12, -1.2, 0], { material: footM }); kit.box(g, [0.24, 2.9, 0.5], 0, [w - 0.12, -1.2, 0], { material: footM });
    kit.box(g, [2 * w, 0.24, 0.5], 0, [0, YU - 0.24, 0], { material: footM });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(w - 0.24, 0.1, 6, 16, Math.PI), footM); arch.position.y = 0.25; g.add(arch);
    return g; });
  // tapered slab between z0..z1 (shape in plan), from y0 to y0+t
  const slab = (parent, y0, t, z0, z1, inset, m) => {
    const sh = new THREE.Shape([new THREE.Vector2(-(hh(z0) - inset), -z0), new THREE.Vector2(hh(z0) - inset, -z0), new THREE.Vector2(hh(z1) - inset, -z1), new THREE.Vector2(-(hh(z1) - inset), -z1)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  // slanted side wall (side = -1 left, +1 right)
  const wall = (parent, side, z0, z1, y0, y1, t, m, inset = 0) => {
    const xa = side * (hh(z0) - inset - t / 2), xb = side * (hh(z1) - inset - t / 2), len = Math.hypot(xb - xa, z1 - z0);
    const geo = new THREE.BoxGeometry(t, y1 - y0, len), uv = geo.attributes.uv;
    const dims = [[len, y1 - y0], [len, y1 - y0], [t, len], [t, len], [t, y1 - y0], [t, y1 - y0]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 1.2, uv.getY(i) * dims[f][1] / 1.2); }
    const mesh = new THREE.Mesh(geo, m); mesh.position.set((xa + xb) / 2, (y0 + y1) / 2, (z0 + z1) / 2); mesh.rotation.y = Math.atan2(xb - xa, z1 - z0);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const skin = new THREE.Group(); house.add(skin);
  const WT = 0.12;
  const wallL = wall(skin, -1, ZF, ZB, YU, YR, WT, skinM);
  const wallR = wall(skin, 1, ZF, ZB, YU, YR, WT, skinM);
  const roof = slab(skin, YR, 0.12, ZF, ZB, 0, skinM);
  const front = pbox(skin, [2 * hh(ZF), YR - YU, WT], [0, YU, ZF - WT / 2], skinM, 1.2);
  const backW = pbox(skin, [2 * hh(ZB), YR - YU, WT], [0, YU, ZB + WT / 2], skinM, 1.2);
  const winF = kit.box(skin, [0.9, 0.7, 0.04], 0, [0, 4.9, ZF + 0.01], { material: kit.mat(0x9fc3d8, { emissive: 0x2a4050, emissiveIntensity: 0.6 }) });
  // floors
  const STZ0 = -2.5, STZ1 = -0.35;                               // stair flap occupies z -2.5..-0.35 of floor 1
  slab(house, YU, Y1 - YU, STZ0, ZB + 0.1, WT, innerM);
  slab(house, YU, Y1 - YU, ZF - 0.1, STZ1, WT, innerM);
  const floor2 = slab(house, Y2 - 0.12, 0.12, ZF - 0.1, -2.62, WT, innerM);   // hole for the ladder
  slab(house, Y2 - 0.12, 0.12, -3.38, ZB + 0.1, WT, innerM);
  // the folding stair: hinge at STZ0, flap toward the street
  const stair = new THREE.Group(); stair.position.set(0, Y1, STZ0); house.add(stair);
  const SL = STZ1 - STZ0, SWD = 2 * hh(-1.4) - 2 * WT - 0.08;
  kit.box(stair, [SWD, 0.1, SL], 0, [0, -0.1, SL / 2], { material: woodM });
  const treads = []; for (let k = 0; k < 6; k++) treads.push(kit.box(stair, [SWD - 0.1, 0.05, 0.08], 0, [0, -0.17, 0.2 + k * 0.33], { material: kit.mat(0x8a6a48) }));
  const STAIR_OPEN = Math.asin((Y1 - 0.02) / SL);
  // ladder L1 -> L2 (back, left side)
  const ladder = new THREE.Group(); ladder.position.set(-(hh(-3.0) - WT - 0.07), Y1, -3.0); ladder.rotation.y = Math.PI / 2; house.add(ladder);
  const ladM = kit.mat(0x9aa3ab, { emissive: 0xffc04a, emissiveIntensity: 0 });
  for (const x of [-0.22, 0.22]) kit.rod(ladder, [x, 0, 0], [x, Y2 - Y1 + 0.9, 0.05], 0.025, 0, { material: ladM });
  for (let k = 1; k < 10; k++) kit.rod(ladder, [-0.22, k * 0.3, k * 0.005], [0.22, k * 0.3, k * 0.005], 0.018, 0, { material: ladM });
  // bed on L2 (slides in at S11)
  const bed = new THREE.Group(); house.add(bed);
  kit.box(bed, [0.6, 0.28, 1.9], 0xe9e4da, [0, 0, 0]); kit.box(bed, [0.58, 0.1, 1.2], 0x5f86b8, [0, 0.28, 0.3]); kit.box(bed, [0.5, 0.12, 0.35], 0xffffff, [0, 0.28, -0.7]);
  // kitchen strip (L1, left wall), bathroom pod (L2 front), water tank (L2 middle)
  const kitchen = new THREE.Group(); house.add(kitchen);
  { const x = -hh(-4.2) + WT + 0.2; kitchen.position.set(x, Y1, -4.2);
    kit.box(kitchen, [0.4, 0.9, 1.6], 0xdcd6cc, [0, 0, 0]); kit.box(kitchen, [0.42, 0.04, 1.62], 0x3a3f46, [0, 0.9, 0]);
    kit.box(kitchen, [0.3, 0.02, 0.4], 0x222222, [0, 0.93, -0.4]); kit.box(kitchen, [0.25, 0.3, 0.3], 0xd9a441, [0.02, 0.92, 0.4]);
  }
  const bath = new THREE.Group(); house.add(bath);
  { bath.position.set(0, Y2, -1.2); const w = 2 * hh(-1.2) - 2 * WT - 0.06;
    kit.box(bath, [w, 2.1, 0.06], 0, [0, 0, -0.75], { material: kit.mat(0x9fd0d8) }); kit.box(bath, [0.4, 0.42, 0.5], 0xffffff, [0.15, 0, -0.2]); kit.box(bath, [0.34, 0.15, 0.3], 0xffffff, [-0.2, 0.85, 0.3]);
    kit.box(bath, [0.06, 0.6, 0.06], 0xb0b6bc, [-0.2, 1.7, 0.4]); }
  const tank = new THREE.Group(); house.add(tank); tank.position.set(0.05, Y2, -6.0);
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.4, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8e6ee, transparent: true, opacity: 0.45, side: THREE.DoubleSide })); sh.position.y = 0.7; tank.add(sh); }
  const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 16), kit.mat(0x2f8fd0, { emissive: 0x0a3a6a, emissiveIntensity: 0.5 })); tankWater.position.y = 0.05; tank.add(tankWater);
  // living room props on the stair flap
  const chair = new THREE.Group(); house.add(chair);
  kit.box(chair, [0.42, 0.45, 0.42], 0xd9a441, [0, 0, 0]); kit.box(chair, [0.42, 0.5, 0.08], 0xd9a441, [0, 0.45, -0.18]);
  const lamp = kit.box(house, [0.12, 0.12, 0.12], 0xfff2c8, [0, Y2 - 0.3, -2.0], { material: kit.mat(0xfff2c8, { emissive: 0xffe0a0, emissiveIntensity: 1.2 }) });
  // interior lights + light shafts (S13 on)
  const inL = [V3(0, 3.2, -2.5), V3(0, 5.4, -4.5), V3(0, 3.2, -6.5)].map(p => { const l = new THREE.PointLight(0xffe6c0, 0, 6, 1.4); l.position.copy(p); house.add(l); return l; });
  const shaftM = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const shafts = []; for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.18), shaftM); m.position.set(0, k % 2 ? 5.2 : 2.9, -1.2 - k * 1.5); m.rotation.set(0.5, 0, 0.3); house.add(m); shafts.push(m); }
  // people: resident (S7 arms, S8-10 climber), writer (S17)
  const res = local(kit, house, [0, 0, 0], 0x2f4f7a, 1); res.visible = false;
  const arms = [-1, 1].map(s => { const a = kit.box(res, [0.6, 0.1, 0.1], 0, [s * 0.32, 1.22, 0], { material: kit.mat(0x161616), center: true }); a.visible = false; return a; });
  const writer = local(kit, scene, [0, 0, 0], 0x8a3b4a, 1); writer.visible = false;
  const books = kit.box(writer, [0.32, 0.28, 0.24], 0x3f6e5a, [0, 0.9, 0.3]);
  // measuring bar
  const bar = new THREE.Group(); scene.add(bar); const barRod = kit.box(bar, [1, 0.11, 0.11], 0, [0, 0, 0], { material: barM, center: true });
  const barEnds = [-1, 1].map(s => kit.box(bar, [0.05, 0.35, 0.05], 0, [0, 0, 0], { material: barM, center: true }));
  const setBar = (z, y, k, wfn = hh, inset = 0) => { bar.visible = k > 0.01; if (!bar.visible) return; const w = 2 * (wfn(z) - inset) * k; barRod.scale.x = Math.max(0.01, w); barRod.position.set(0, 0, 0); barEnds[0].position.x = -w / 2; barEnds[1].position.x = w / 2; bar.position.set(0, y, z); };

  // ---------------- Gus + basketball (S15) ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const GSB = 0.42, GB = V3(0.2, Y1, -3.75);
  const HOOP = V3(0.0, 3.15, ZB + 0.28);
  const hoop = new THREE.Group(); hoop.position.copy(HOOP); house.add(hoop);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 20), kit.mat(0xff7a1a)); ring.rotation.x = Math.PI / 2; ring.position.z = 0.18; hoop.add(ring);
    kit.box(hoop, [0.5, 0.36, 0.03], 0xffffff, [0, -0.05, 0], { center: true }); kit.box(hoop, [0.2, 0.15, 0.035], 0xff7a1a, [0, 0.02, 0.0], { center: true });
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.09, 0.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true })); net.position.set(0, -0.1, 0.18); hoop.add(net); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), kit.mat(0xff7a1a, { emissive: 0x7a2a00, emissiveIntensity: 0.8 })); scene.add(ball); ball.visible = false;
  const GSF = 0.62, GUSF = V3(0.9, 0.035, 0.9);

  // ---------------- overlays ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const YA = 1.1, YB = 0.62;
  const YEL = '#ffd34a', ORG = '#ff9a5c', BLU = '#8fd0ff', PUR = '#d9c2ff';
  const wn = {
    n92: wAt(/^(92|ninety)/i, 0), home: wAt(/^home/i, 0),
    roof: wAt(/^roof/i, 1), door: wAt(/^door/i, 1), lean: wAt(/^lean/i, 1),
    neigh2: wAt(/^neighbo/i, 2), notyou: wAt(/^you/i, 2),
    slide: wAt(/^slide/i, 3), cage: wAt(/^cage/i, 3), feet3: wAt(/^feet/i, 3),
    heating: wAt(/^heating/i, 4), under4: wAt(/^under/i, 4),
    two5: wAt(/^(two|2)$/i, 5), tunnel: wAt(/^tunnel/i, 5), pass: wAt(/^pass/i, 5),
    n72: wAt(/^(72|seventy)/i, 6), narrow: wAt(/^narrow/i, 6),
    wide: wAt(/^wide/i, 7), n122: wAt(/^(122|hundred|one)/i, 7), touch: wAt(/^touch/i, 7),
    door8: wAt(/^door/i, 8), stairs8: wAt(/^stairs/i, 8),
    climb: wAt(/^climb/i, 9), under9: wAt(/^underneath/i, 9), fold: wAt(/^fold/i, 9),
    closed: wAt(/^closed/i, 10), stair10: wAt(/^staircase/i, 10), floor10: wAt(/^floor/i, 10),
    ladder: wAt(/^ladder/i, 11), bed: wAt(/^bed/i, 11),
    face: wAt(/^face/i, 12), windows: wAt(/^windows/i, 12),
    transl: wAt(/^translucent/i, 13), glows: wAt(/^glows/i, 13),
    kitchen: wAt(/^kitchen/i, 14), bathroom: wAt(/^bathroom/i, 14), water: wAt(/^water/i, 14),
    basket: wAt(/^basketball/i, 15), every: wAt(/^every/i, 15), walls15: wAt(/^walls/i, 15), in15: wAt(/^in\.?$/i, 15),
    n14: wAt(/^(14|fourteen)/i, 16), code: wAt(/^code/i, 16), art: wAt(/^art/i, 16),
    writer: wAt(/^(writer|rider)/i, 17), n2012: wAt(/^(2012|twenty)/i, 17),
  };
  const tRoof = (wn.roof ?? T0(1) + 1.4) - 0.3, tDoor = (wn.door ?? T0(1) + 2.8) - 0.2;
  const tShake = (wn.neigh2 ?? T0(2) + 2) - 0.3, tSlideOff = (wn.notyou ?? T0(2) + 2.6) - 0.3;
  const tCage = (wn.slide ?? T0(3) + 0.9) - 0.1;
  const tPipes = (wn.heating ?? T0(4) + 1.3) - 0.3;
  const tFeet = (wn.two5 ?? T0(5) + 1) - 0.2, tSettle = (wn.pass ?? T0(5) + 3) - 0.6;
  const tSkin = T0(6) + 0.05;
  const t72 = (wn.n72 ?? T0(6) + 1.9) - 0.35, t122 = (wn.n122 ?? T0(7) + 1) - 0.5, tTouch = (wn.touch ?? T0(7) + 2.7) - 0.3;
  const tStairDn = (wn.climb ?? T0(9) + 1.1) - 0.6, tClimb = tStairDn + 0.7, tFold = (wn.fold ?? T0(9) + 3.1) - 0.2;
  const tChair = (wn.stair10 ?? T0(10) + 1.2) - 0.4;
  const tLadder = (wn.ladder ?? T0(11) + 0.7) - 0.2, tBed = (wn.bed ?? T0(11) + 1.9) - 0.4;
  const tGlow = (wn.transl ?? T0(13) + 1.7) - 0.4;
  const tKit = (wn.kitchen ?? T0(14) + 1.5) - 0.3, tBath = (wn.bathroom ?? T0(14) + 2.5) - 0.3, tWater = (wn.water ?? T0(14) + 3.4) - 0.3;
  const tShot1 = (wn.basket ?? T0(15) + 1.5) - 0.2, tShot2 = (wn.every ?? T0(15) + 2.8) + 0.2, FLY = 1.15;
  const tArt = (wn.art ?? T0(16) + 4.6) - 0.15;
  H(lbl('92 CM', { color: YEL }), wn.n92 ?? 2.5, T0(1), 0, YA, 0.13);
  H(lbl('LEAN ON IT?'), (wn.lean ?? T0(1) + 3.2) - 0.1, T0(2), 0, YA, 0.085);
  H(lbl('NOT YOURS', { color: ORG }), wn.neigh2 ?? T0(2) + 2, T0(3), 0, YA, 0.1);
  H(lbl('OWN STEEL CAGE', { color: ORG }), wn.cage ?? T0(3) + 1.9, T0(4), 0, YA, 0.08);
  H(lbl('HEATING PIPES', { color: ORG }), wn.heating ?? T0(4) + 1.3, T0(5), 0, YA, 0.085);
  H(lbl('TUNNEL FEET', { color: YEL }), wn.tunnel ?? T0(5) + 1.3, T0(6), 0, YA, 0.09);
  H(lbl('72 CM', { color: YEL }), wn.n72 ?? T0(6) + 1.9, T0(7), 0, YA, 0.13);
  H(lbl('122 CM', { color: YEL }), wn.n122 ?? T0(7) + 1, T0(8), 0, YA, 0.13);
  H(lbl('DOOR?', { color: BLU }), wn.door8 ?? T0(8) + 0.6, T0(9), 0, YA, 0.11);
  H(lbl('FOLDING STAIR', { color: YEL }), (wn.fold ?? T0(9) + 3.1) - 0.1, T0(10), 0, YA, 0.085);
  H(lbl('STAIRS = FLOOR', { color: YEL }), wn.stair10 ?? T0(10) + 1.2, T0(11), 0, YA, 0.085);
  H(lbl('LADDER', { color: BLU }), wn.ladder ?? T0(11) + 0.7, tBed + 0.3, 0, YA, 0.1);
  H(lbl('BED', { color: PUR }), tBed + 0.3, T0(12), 0, YA, 0.1);
  H(lbl('NO WINDOWS', { color: ORG }), wn.windows ?? T0(12) + 3.6, T0(13), 0, YA, 0.1);
  H(lbl('DAYLIGHT IN', { color: YEL }), wn.glows ?? T0(13) + 3, T0(14), 0, YA, 0.1);
  H(lbl('KITCHEN', { color: YEL }), wn.kitchen ?? T0(14) + 1.5, tBath + 0.3, 0, YA, 0.1);
  H(lbl('BATHROOM', { color: BLU }), tBath + 0.3, tWater + 0.3, 0, YA, 0.1);
  H(lbl('OWN WATER', { color: BLU }), tWater + 0.3, T0(15), 0, YA, 0.1);
  H(lbl('SWISH!', { color: YEL }), tShot1 + FLY, tShot2, 0, YA, 0.11);
  H(lbl('2 FOR 2', { color: YEL }), tShot2 + FLY, T0(16), 0, YA, 0.11);
  H(kit.bubble(scene, "Can't miss!", [0, 0, 0], 1), tShot2 + FLY + 0.1, T0(16), -0.3, -0.62, 0.1);
  H(lbl('14 M²', { color: YEL }), wn.n14 ?? T0(16) + 0.7, T0(17), 0, YA, 0.12);
  H(lbl('OFFICIALLY ART', { color: PUR }), tArt, T0(17), 0, YB, 0.085);
  H(lbl('2012', { color: YEL }), wn.n2012 ?? T0(17) + 3.4, T0(18), 0, YA, 0.13);
  H(lbl('KERET HOUSE'), T0(18) + 0.3, END + 1, 0, 1.3, 0.085);
  H(lbl('Warsaw', { color: '#ffe9c2' }), T0(18) + 0.8, T0(19), 0, 0.92, 0.065);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.5, END + 1, 0.42, -0.5, 0.085);

  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const sectionOn = t => (t >= T0(5) && t < T0(12)) || (t >= T0(13) && t < T0(17));
  const cutWallOn = t => (t >= T0(6) && t < T0(8)) || (t >= T0(9) && t < T0(12)) || (t >= T0(13) && t < T0(17));
  // ball path: zig-zag from Gus to the hoop, bouncing off both walls
  const ballAt = u => {
    const z = lerp(GB.z - 0.3, HOOP.z + 0.18, u);
    const xs = [GB.x], n = 4; for (let k = 0; k < n; k++) xs.push((k % 2 ? -1 : 1) * 1); xs.push(HOOP.x);
    const f = u * (xs.length - 1), k = Math.min(xs.length - 2, Math.floor(f)), r = f - k;
    const w = hh(z) - WT - 0.12;
    const xa = k === 0 ? xs[0] : xs[k] * w, xb = k + 1 === xs.length - 1 ? xs[k + 1] : xs[k + 1] * w;
    const y = lerp(Y1 + 0.75, HOOP.y + 0.12, u) + 0.55 * Math.sin(Math.PI * u) + 0.1 * Math.sin(Math.PI * r);
    return V3(lerp(xa, xb, r), y, z);
  };

  on(t => {
    const gold = t < T0(17) ? 0 : t < T0(18) ? 0.5 * prog(t, T0(17), 3) : lerp(0.5, 1, prog(t, T0(18), 1.2));
    setGolden(gold);
    camera.near = 0.05;
    // street life
    const quietGap = t >= T0(19) - 0.01;
    cars.forEach(o => { const x = ((o.x0 + t * o.v + 150) % 300 + 300) % 300 - 150; o.c.position.set(x, 0, o.z); });
    walkers.forEach(o => { const x = ((o.x0 + t * o.v + 150) % 300 + 300) % 300 - 150; o.p.position.set(x, 0.15 + Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, o.z); o.p.rotation.y = o.v > 0 ? Math.PI / 2 : -Math.PI / 2; const nearGap = t < T0(1) || (t >= T0(4) && t < T0(6)) || (t >= T0(8) && t < T0(11)) || (t >= T0(17) && t < T0(18)) || quietGap; o.p.visible = !(nearGap && Math.abs(x - 1) < 8 && o.z < 4); });
    { const x = ((t * 7 + 60) % 240 + 240) % 240 - 120; tram.position.set(t < 4 ? 22 - t * 6.5 : x, 0.02, 7); tram.visible = t < T0(1) || (t >= T0(3) && t < T0(17)); }
    // naive shed (S1-S2)
    naive.visible = t >= T0(1) && t < T0(3);
    if (naive.visible) {
      planks.forEach((p, k) => { const d = prog(t, tRoof + k * 0.07, 0.45, ease.in); const off = t > tSlideOff ? prog(t, tSlideOff + k * 0.05, 0.9, ease.in) : 0;
        p.position.set(0, 3.2 + 6 * (1 - d) - 3.1 * off, -0.3 - k * 0.52 + 1.6 * off); p.rotation.x = -1.1 * off; p.rotation.z = 0.4 * off * (k % 2 ? 1 : -1); });
      const dk = prog(t, tDoor, 0.35, ease.back); door.scale.setScalar(Math.max(0.01, dk)); doorFrame.forEach(f => f.scale.y = Math.max(0.01, dk));
      const topple = t > tSlideOff ? prog(t, tSlideOff + 0.3, 0.7, ease.in) : 0; door.rotation.x = 1.4 * topple; doorFrame.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * 0.5 * topple; });
    }
    const shake = t >= tShake && t < tShake + 1.2 ? 0.05 * Math.sin(t * 60) * (1 - prog(t, tShake, 1.2)) : 0;
    L.position.x = -0.76 + shake; R.position.x = 0.76 - shake;
    neigh.forEach((p, i) => { const v = t >= T0(2) && t < T0(3); p.visible = v; if (v) { const k = prog(t, tShake - 0.2 + i * 0.15, 0.4, ease.back); p.position.z = lerp(-0.6, 0.35, k); p.rotation.z = 0.15 * Math.sin(t * 9 + i); } });
    // section mode
    const sec = sectionOn(t);
    slice.visible = !sec;
    // ground x-ray + pipes (S4-S5)
    const xr = t >= T0(4) && t < T0(6) ? prog(t, tPipes, 0.7) : 0;
    gapGroundM.opacity = 1 - 0.72 * xr; gapGroundM.depthWrite = xr < 0.05;
    pipeM.emissiveIntensity = xr * (0.6 + 0.3 * Math.sin(t * 6));
    pipeGlowM.opacity = 0.7 * xr;
    pulses.forEach(p => { p.m.visible = xr > 0.01; const u = (t * 0.25 + p.ph) % 1; p.m.position.set(p.x, -0.55, lerp(4, -14, u)); });
    pipes.forEach(p => p.visible = t >= T0(4) - 0.01 && t < T0(6));
    // house assembly
    const cageK = t < T0(3) ? 0 : prog(t, tCage, 1.6, ease.out);
    const settle = t < T0(5) ? 0 : prog(t, tSettle, 0.7, ease.in);
    house.visible = cageK > 0.001;
    house.position.y = 22 * (1 - cageK) + 0.7 * (1 - settle) + (t >= T0(3) ? 0.04 * Math.sin(t * 3) * (1 - settle) : 0);
    feet.forEach((f, i) => { const k = t < T0(5) ? 0 : prog(t, tFeet + i * 0.25, 0.6, ease.out); f.visible = k > 0.001; f.position.y = 9 * (1 - k); });
    const skinK = t < T0(6) ? 0 : prog(t, tSkin, 0.5, ease.out);
    skin.visible = skinK > 0.001; skin.scale.y = Math.max(0.01, skinK); skin.position.y = YU * (1 - skinK);
    wallR.visible = !cutWallOn(t);
    roof.visible = !(t >= T0(6) && t < T0(8));
    const interiorOn = t >= T0(6);
    floor2.parent.children.forEach(c => { if (c.geometry && c.geometry.type === 'ExtrudeGeometry' && c !== roof) c.visible = interiorOn; });
    // stair: hangs open before S9, then folds
    const dn = t < T0(9) ? 0 : prog(t, tStairDn, 0.6, ease.out), up = t < T0(9) ? 0 : prog(t, tFold, 0.7, ease.inOut);
    stair.visible = interiorOn; stair.rotation.x = STAIR_OPEN * dn * (1 - up);
    ladder.visible = interiorOn;
    ladM.emissiveIntensity = t >= T0(11) && t < T0(12) ? 0.9 * prog(t, tLadder, 0.3) * (0.7 + 0.3 * Math.sin(t * 8)) : 0;
    const bedK = t < T0(11) ? 0 : prog(t, tBed, 0.6, ease.back);
    bed.visible = bedK > 0.001; bed.position.set(lerp(2.4, 0.02, bedK), Y2, -4.35);
    const kitK = t < T0(14) ? 0 : prog(t, tKit, 0.45, ease.back); kitchen.visible = kitK > 0.001; kitchen.scale.setScalar(Math.max(0.01, kitK));
    const bathK = t < T0(14) ? 0 : prog(t, tBath, 0.45, ease.back); bath.visible = bathK > 0.001; bath.scale.setScalar(Math.max(0.01, bathK));
    const tankK = t < T0(14) ? 0 : prog(t, tWater - 0.3, 0.35, ease.back); tank.visible = tankK > 0.001; tank.scale.setScalar(Math.max(0.01, tankK));
    { const f = t < T0(14) ? 0 : 0.05 + 1.25 * prog(t, tWater, 1.2); tankWater.scale.y = Math.max(0.02, f); tankWater.position.y = 0.05 + f / 2; }
    const chK = t < T0(10) ? 0 : prog(t, tChair, 0.5, ease.out); chair.visible = chK > 0.001; chair.position.set(lerp(1.8, 0.05, chK), Y1, -1.5); chair.rotation.y = Math.PI;
    lamp.visible = interiorOn;
    // light: panels glow from S13; dim in S12
    const glow = t < T0(13) ? 0 : prog(t, tGlow, 1.4);
    skinM.emissiveIntensity = (t >= T0(17) ? 0.75 + 0.1 * Math.sin(t * 2) : 0.75 * glow);
    innerM.emissiveIntensity = t >= T0(13) ? 0.45 * glow : 0.06;
    inL.forEach((l, i) => l.intensity = (t >= T0(17) ? 6 : 5 * clamp(glow * 3 - i * 0.6)));
    shaftM.opacity = t >= T0(13) && t < T0(17) ? glow * (0.12 + 0.04 * Math.sin(t * 2.3)) : 0;
    shafts.forEach((m, k) => { m.position.x = 0.15 * Math.sin(t * 0.9 + k); });
    // measuring bar: S0 across the gap mouth, S6 narrow end (L2), S7 slides to the wide end
    if (t < T0(1)) setBar(0.12, 2.8, prog(t, (wn.n92 ?? 2.5) - 0.5, 0.6, ease.out), gh);
    else if (t >= T0(6) && t < T0(8)) {
      const zz = t < T0(7) ? ZB + 0.5 : lerp(ZB + 0.5, ZF - 0.5, prog(t, t122 - 0.5, 0.8, ease.inOut));
      setBar(zz, Y2 + 0.35, prog(t, t72 - 0.3, 0.5, ease.out), hh, WT);
    } else bar.visible = false;
    // resident: S7 arms out on L2 front; S8 under the house looking up; S9 climbs in; S10 stands on the stair-floor
    res.visible = false; arms.forEach(a => a.visible = false); res.rotation.set(0, 0, 0);
    if (t >= T0(7) && t < T0(8)) {
      res.visible = true; res.position.set(0, Y2 - 0.12 - YU * 0, -0.9); res.position.y = Y2; res.rotation.y = 0;
      const k = prog(t, tTouch, 0.4, ease.out); arms.forEach((a, i) => { a.visible = k > 0.01; const reach = (hh(-0.9) - WT) - 0.2; a.scale.x = Math.max(0.05, k * reach / 0.6 * 1.0); a.position.x = (i ? 1 : -1) * (0.15 + reach * k / 2); });
    } else if (t >= T0(8) && t < T0(11)) {
      res.visible = true;
      if (t < tClimb) { res.position.set(0.05, 0.15, 0.6 - 1.2 * prog(t, T0(8), 1.6)); res.rotation.x = -0.2 * prog(t, T0(8) + 1, 0.4); res.rotation.y = 0.3 * Math.sin(t * 2); }
      else {
        const k = prog(t, tClimb, tFold - tClimb - 0.05, ease.inOut);
        // stair (open) runs from ground at z = STZ1-ish up to the hinge; walk up it
        const zg = STZ0 + SL * Math.cos(STAIR_OPEN), z = lerp(zg + 0.2, STZ0 - 0.35, k);
        res.position.set(0.05, lerp(0.05, Y1, k) + Math.abs(Math.sin(t * 9)) * 0.05 * (k < 1), z); res.rotation.y = Math.PI;
        if (t > tFold) res.position.set(0.15, Y1, STZ0 - 0.35);
      }
    }
    res.position.y += house.position.y;
    // writer (S17): climbs the open stair at dusk
    writer.visible = t >= T0(17) && t < T0(18);
    if (writer.visible) { const zg = STZ0 + SL * Math.cos(STAIR_OPEN) + 0.15;
      const w1 = prog(t, T0(17) + 0.2, 1.4, ease.linear), w2 = prog(t, T0(17) + 1.6, 2.2, ease.inOut);
      writer.position.set(0.0, lerp(0.15, Y1 - 0.25, w2), t < T0(17) + 1.6 ? lerp(2.6, zg, w1) : lerp(zg, STZ0 + 0.1, w2)); writer.rotation.y = Math.PI; writer.position.y += Math.abs(Math.sin(t * 7)) * 0.05; }
    if (t >= T0(17) && t < T0(18)) stair.rotation.x = STAIR_OPEN;

    // ---------------- Gus: basketball (S15), ending (S19) ----------------
    let gOn = false; gus.userData.flap(t, false); gus.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
    wings.forEach(w => { w.rotation.set(w.userData.side * 0.15, 0, 0); w.scale.set(1, 1, 1); });
    ball.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(GSB); gus.position.copy(GB); gus.rotation.y = t < tShot2 + FLY + 0.3 ? Math.PI / 2 + 0.2 : lerp(Math.PI / 2 + 0.2, -0.7, prog(t, tShot2 + FLY + 0.3, 0.5));   // beak toward the hoop, then turns to camera
      const shots = [tShot1, tShot2];
      let bp = null;
      for (const s of shots) if (t >= s && t < s + FLY) bp = ballAt((t - s) / FLY);
      const holding = !bp && !(t >= tShot1 + FLY && t < tShot2) && !(t >= tShot2 + FLY);
      if (bp) { ball.visible = true; ball.position.copy(bp); }
      else if (holding || (t >= tShot1 + FLY && t < tShot2)) { ball.visible = true; ball.position.set(GB.x, GB.y + 0.62 + 0.04 * Math.sin(t * 10), GB.z - 0.32); }
      else { ball.visible = true; const u = clamp((t - tShot2 - FLY) / 0.8); ball.position.set(HOOP.x, lerp(HOOP.y - 0.1, Y1 + 0.1, ease.in(u)) + (u >= 1 ? Math.abs(Math.sin(t * 6)) * 0.08 * Math.exp(-(t - tShot2 - FLY - 0.8)) : 0), HOOP.z + 0.25); }
      // throw pose: head flick + hop
      const near = shots.map(s => t - s).filter(d => d > -0.25 && d < 0.3);
      if (near.length) { gus.position.y += 0.08 * Math.sin(Math.PI * clamp((near[0] + 0.25) / 0.55)); head.rotation.z = 0.5 * Math.sin(Math.PI * clamp((near[0] + 0.25) / 0.55)); }
      if (t >= tShot2 + FLY) { gus.userData.flap(t, t < tShot2 + FLY + 0.7); gus.position.y += t < tShot2 + FLY + 0.7 ? 0.12 * Math.abs(Math.sin(t * 9)) : 0; head.rotation.y = 0.3 * Math.sin(t * 3); }
      else fold();
    } else if (t >= T0(19) - 0.01) {
      gOn = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(19), 0.7, ease.out);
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
  const finalA = t => lerp(1.25, 1.02, clamp((t - T0(19)) / (END - T0(19))));
  const camDirF = t => { const a = finalA(t); return [Math.sin(a), Math.cos(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  // hook: low and fast along the pavement, then swing in to face the gap
  const hookP = new THREE.CatmullRomCurve3([V3(-44, 2.4, 1.45), V3(-24, 2.4, 1.45), V3(-9, 2.5, 1.7), V3(-2.6, 2.7, 3.0), V3(0.3, 2.9, 3.4)]);
  const hookL = new THREE.CatmullRomCurve3([V3(-32, 2.3, -0.4), V3(-13, 2.3, -0.4), V3(-2, 2.5, -0.2), V3(0, 2.8, -2.5), V3(0, 3.2, -5)]);

  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }));
  dir.post.push((t, cam) => { cam.rotateY(0.008 * Math.sin(t * 4.7) + 0.0045 * Math.sin(t * 11.3)); cam.rotateX(0.0065 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const P = v => [v.x, v.y, v.z];
  dir
    // S0 hook
    .follow(0, (t, u) => { const k = clamp(0.5 * u + 0.5 * ease.out(u)); return { pos: P(hookP.getPoint(k)), look: P(hookL.getPoint(Math.min(1, k + 0.04))) }; }, { fov: 64 })
    // S1-S2 the naive shed, from the pavement, rising
    .follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T0(3) - T0(1))); const e = ease.inOut(k); return { pos: [lerp(3.2, -2.6, e) + 0.3 * Math.sin(t * 1.7), lerp(2.2, 4.6, k), lerp(4.6, 3.0, k)], look: [0, lerp(2.8, 4.2, k), -1.5] }; }, { fov: 66 })
    // S3 the cage slides down: high, looking into the gap from the front
    .follow(T0(3), (t, u) => ({ pos: [lerp(3.2, 2.0, u), lerp(13, 8.5, u), lerp(7.5, 6.0, u)], look: [0, lerp(8, 3.4, u), -4] }), { fov: 62 })
    // S4 low over the gap floor: pipes under the x-ray ground
    .follow(T0(4), (t, u) => ({ pos: [lerp(0.9, 0.35, u), lerp(1.4, 1.1, u), lerp(4.2, 1.2, u)], look: [0, -0.5, lerp(-3, -6, u)] }), { fov: 70 })
    // S5 side section: the feet drop in, the cage settles
    .follow(T0(5), (t, u) => ({ pos: [lerp(4.2, 2.4, u), lerp(0.7, 1.6, u), lerp(0.6, -3.4, u)], look: [0, lerp(0.4, 1.4, u), lerp(-3.4, -6.2, u)] }), { fov: 72 })
    // S6-S7 above the cut-open house, roof off: measuring (narrow end, then the wide end)
    .follow(T0(6), (t, u) => { const k = clamp((t - T0(6)) / (T0(8) - T0(6))), e = ease.inOut(k);
      return { pos: [0.02 * Math.sin(t), lerp(10.5, 8.6, k), lerp(-6.2, -3.2, e)], look: [0, Y2, lerp(-6.0, -3.0, e) - 0.25] }; }, { fov: 60 })
    // S8 under the raised house, side section, low
    .follow(T0(8), (t, u) => ({ pos: [lerp(3.4, 2.0, u), lerp(0.5, 1.0, u), lerp(2.8, -0.6, u)], look: [0, lerp(1.3, 2.0, u), lerp(-1.6, -2.8, u)] }), { fov: 70 })
    // S9-S10 the stair: section view, close
    .follow(T0(9), (t, u) => { const k = clamp((t - T0(9)) / (T0(11) - T0(9))); const e = ease.inOut(k); return { pos: [lerp(3.4, 2.3, e), lerp(0.8, 2.7, e), lerp(1.2, -1.4, e)], look: [0, lerp(1.0, 2.2, e), lerp(-1.6, -3.0, e)] }; }, { fov: 70 })
    // S11 tilt up: ladder and bed
    .follow(T0(11), (t, u) => ({ pos: [lerp(2.7, 2.4, u), lerp(2.4, 5.4, u), lerp(-1.6, -3.4, u)], look: [0, lerp(2.8, 4.5, ease.inOut(u)), lerp(-3.4, -6.4, u)] }), { fov: 70 })
    // S12 from above the roofs, dropping toward the dark slot
    .follow(T0(12), (t, u) => ({ pos: [0, lerp(30, 15.5, ease.inOut(u)), lerp(-3.0, -4.2, u)], look: [0, 6, lerp(-3.3, -4.6, u)] }), { fov: 64, push: 0, drift: 0.6 })
    // S13 section: panels light up
    .follow(T0(13), (t, u) => ({ pos: [lerp(3.6, 2.2, u), lerp(5.2, 3.2, u), lerp(1.6, -4.4, u)], look: [0, lerp(4.0, 3.4, u), lerp(-3.5, -7.6, u)] }), { fov: 72 })
    // S14 kitchen, bathroom, tank: rise from L1 to L2
    .follow(T0(14), (t, u) => ({ pos: [lerp(2.6, 2.4, u), lerp(2.6, 5.2, u), lerp(-1.6, -0.6, u)], look: [0, lerp(2.6, 4.9, ease.inOut(u)), lerp(-4.4, -2.6, u)] }), { fov: 70 })
    // S15 Gus basketball: along the living room from the cut side
    .follow(T0(15), (t, u) => ({ pos: [lerp(1.9, 1.2, u), lerp(2.6, 3.1, u), lerp(-0.2, -2.2, u)], look: [0, lerp(2.5, 2.8, u), lerp(-4.4, -6.4, u)] }), { fov: 66 })
    // S16 pull out of the section
    .follow(T0(16), (t, u) => ({ pos: [lerp(3.0, 5.6, u), lerp(3.6, 11.5, u), lerp(-1.0, 13.0, u)], look: [0, lerp(3.6, 5.0, u), lerp(-4.5, -3.5, u)] }), { fov: 66 })
    // S17 dusk, from the street: the writer climbs in
    .follow(T0(17), (t, u) => ({ pos: [lerp(-2.6, 0.9, u), lerp(1.3, 2.3, u), lerp(3.3, 1.4, u)], look: [0, lerp(1.4, 2.6, u), -2.0] }), { fov: 68 })
    // S18 golden-hour swoop up the street to the glowing sliver
    .follow(T0(18), (t, u) => ({ pos: [lerp(-22, 3.5, u), lerp(3.6, 7.5, u), lerp(8.0, 9.8, u)], look: [lerp(-6, 0, u), lerp(4, 4.6, u), -1] }), { fov: 62 })
    // S19 Gus on the pavement, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(5.5, 5.05, clamp((t - T0(19)) / (END - T0(19)))), cy = GUSF.y + 0.6 * GSF;
      const [dx, dz] = camDirF(t);
      return { pos: [GUSF.x + dx * d, cy + 0.2 * d, GUSF.z + dz * d], look: [GUSF.x, cy + 0.2 * d, GUSF.z] };
    }, { fov: 34 });

  dir.punch([wn.n92, wn.lean, wn.neigh2, wn.cage, wn.heating, wn.tunnel, wn.n72, wn.n122, wn.door8, wn.fold, wn.stair10, wn.ladder, wn.windows, wn.glows, wn.water, tShot1 + FLY, tShot2 + FLY, wn.n14, wn.art, wn.n2012, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: tRoof + 0.45, type: 'thud' }, { t: tDoor + 0.2, type: 'thud' }, { t: tSlideOff + 0.9, type: 'thud' }, { t: tCage + 1.4, type: 'thud' }, { t: tSettle + 0.7, type: 'thud' },
    { t: tFold + 0.7, type: 'thud' }, { t: tGlow + 0.6, type: 'ding' }, { t: tShot1 + FLY, type: 'ding' }, { t: tShot2 + FLY, type: 'ding' }, { t: tArt, type: 'thud' });

  scene.updateMatrixWorld(true);
  { const [dx, dz] = camDirF(END); if (!kit.isClear(occ, [GUSF.x + dx * 5.05, GUSF.y + 1.2, GUSF.z + dz * 5.05], [GUSF.x, GUSF.y + 0.4, GUSF.z], 0.5)) console.error('keret: blocked final view'); }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

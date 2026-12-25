// Dujiangyan — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World layout (metres-ish, stylised): the Min River comes down a mountain valley along +z.
//   z < 0           upstream river  x[-34,34]
//   z = 0           Fish Mouth levee tip; levee x[-5,5] runs to z=225
//   outer river     x[-34,-5]  z >= 0 (keeps going south past the ridge)
//   inner river     x[5,30]    z 0..225, then the Bottle-Neck cut x[12,22] through the ridge z 225..265, then x[10,24] to the plain
//   Flying Sand Weir = low section of the levee z 110..170
//   ridge (Mount Yulei) z 225..265, x[-5,300]
//   plain + fields  z > 265 ; work site on the west bank x[-62,-38] z[30,62]
import { waveWater, withFollow, basketTexture, mountain, house, oxcart, raft } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const sst = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  // keyframed value: list of [t, v], smoothstep between keys
  const kf = (t, list) => {
    if (t <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (t < list[i][0]) { const [a, va] = list[i - 1], [b, vb] = list[i]; return lerp(va, vb, sst((t - a) / (b - a))); }
    return list[list.length - 1][1];
  };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 320; scene.fog.far = 1100;

  const dir = withFollow(new Director(camera, { drift: 0.3, push: 0.16 }));
  const huds = [];
  const HL = (text, x, y, frac, o) => { const s = kit.label(scene, text, [0, 0, 0], 1, o); s.visible = false; dir.hud(s, x, y, frac); huds.push(s); return s; };
  const HB = (text, x, y, frac) => { const s = kit.bubble(scene, text, [0, 0, 0], 1); s.visible = false; dir.hud(s, x, y, frac); huds.push(s); return s; };
  const show = (o, t, a, b, dur = 0.4) => { o.visible = t >= a && t < b; o.userData.k = o.visible ? Math.max(0.01, prog(t, a, dur, ease.back)) : 0; };

  // ---------------- materials ----------------
  const bedC = 0xb7a98f, landC = 0x9cc27a, rockC = 0x8d877c, rockTop = 0x7fa064;
  const waterMat = kit.mat(P.water, { roughness: 0.3, metalness: 0.1, unique: true });

  // ---------------- terrain blocks (top y=0, bottom -4) ----------------
  kit.box(scene, [1600, 0.5, 1800], bedC, [0, -4.5, 100]);       // river bed everywhere
  const land = (x0, x1, z0, z1, c = landC, h = 4) => kit.box(scene, [x1 - x0, h, z1 - z0], c, [(x0 + x1) / 2, -4, (z0 + z1) / 2]);
  const landBlocks = [
    land(-800, -34, -800, 1000), land(34, 800, -800, 0), land(30, 800, 0, 225),
    land(-5, 10, 265, 1000), land(24, 800, 265, 1000), land(300, 800, 225, 265),
  ];
  const plug1 = land(5, 30, 0, 225, 0xa9c98a);                  // inner channel before it is dug
  const plug2 = land(10, 24, 265, 1000, 0xa9c98a);              // inner canal below the ridge before it is opened
  // ridge (Mount Yulei) with the bottle-neck still closed
  const ridge = new THREE.Group(); scene.add(ridge);
  kit.box(ridge, [17, 28, 40], rockC, [3.5, -4, 245]); kit.box(ridge, [278, 28, 40], rockC, [161, -4, 245]);
  kit.box(ridge, [17.2, 1.2, 40.2], rockTop, [3.5, 24, 245]); kit.box(ridge, [278.2, 1.2, 40.2], rockTop, [161, 24, 245]);
  for (let i = 0; i < 9; i++) mountain(ridge, [60 + i * 28, 245 + (i % 2) * 6], 18 + (i % 3) * 9, 20, 0x7f9a6a, i + 3).position.y += 24;
  for (const [x, z, h, r] of [[-1, 236, 16, 6.5], [0, 256, 22, 7], [34, 234, 18, 7.5], [36, 256, 26, 8.5], [48, 245, 20, 9]]) mountain(ridge, [x, z], h, r, 0x86a06c, x + z).position.y += 24;
  // plug in the cut: 2x2x4 rock chunks, removed top-down
  const chunks = [];
  for (let L = 0; L < 4; L++) for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 2; iz++) {
    const c = kit.box(scene, [5, 7, 20], [0xa89c86, 0x9d917c][(L + ix + iz) % 2], [14.5 + ix * 5, -4 + L * 7, 235 + iz * 20], { unique: true });
    c.userData = { L, ix, iz, p0: c.position.clone() }; chunks.push(c);
  }
  // cracks on chunk tops
  const cracks = [];
  for (let L = 2; L < 4; L++) for (let n = 0; n < 6; n++) {
    const cr = kit.box(scene, [0.35, 0.15, 6 + (n % 3) * 3], 0x2d2a26, [13 + (n % 3) * 3, -4 + (L + 1) * 7 + 0.05, 230 + n * 6], {});
    cr.rotation.y = (n % 2 ? 0.5 : -0.4); cr.userData.L = L; cr.visible = false; cracks.push(cr);
  }

  // mountains along the valley
  const rM = rng(21);
  for (let z = -760; z < -40; z += 34) for (const side of [-1, 1]) {
    const h = 35 + rM() * 110 * clamp((-z - 30) / 200, 0.25, 1), rad = 30 + rM() * 30;
    const x = side * (34 + rad * 0.9 + 6 + rM() * 50);
    mountain(scene, [x, z + rM() * 20], h, rad, [0x7f9a6a, 0x8aa574, 0x6f8c5e][Math.floor(rM() * 3)], z * 0.1 + side);
  }
  for (let n = 0; n < 14; n++) mountain(scene, [-700 + n * 100, -820 - (n % 3) * 40], 160 + (n % 4) * 40, 90, 0x8fa0a8, n);

  // ---------------- water ----------------
  const wav = (a, f) => (x, z, t) => a * (Math.sin(x * 0.35 + z * 0.12 - t * 5.5) * 0.5 + Math.sin(z * 0.27 - t * 7.3 + x * 0.1) * 0.35 + Math.sin((x + z) * 0.6 - t * 9) * 0.15) * f;
  const Wup1 = waveWater(scene, P.water, [-34, -800, 34, -80], [24, 180], wav(0.45, 1));
  const Wup2 = waveWater(scene, P.water, [-34, -80, 34, 0], [24, 26], wav(0.45, 1));
  const Wgap = waveWater(scene, P.water, [-5, 0, 5, 225], [3, 50], wav(0.35, 1));
  const Wout = waveWater(scene, P.water, [-34, 0, -5, 225], [10, 70], wav(0.4, 1));
  const Wout2 = waveWater(scene, P.water, [-34, 225, -5, 1000], [8, 160], wav(0.4, 1));
  const Win = waveWater(scene, P.water, [5, 0, 30, 225], [9, 70], wav(0.35, 1));
  const cutGeo = new THREE.PlaneGeometry(1, 1); cutGeo.rotateX(-Math.PI / 2); cutGeo.translate(0, 0, 0.5);
  const Win2 = new THREE.Mesh(cutGeo, waterMat); Win2.receiveShadow = true; scene.add(Win2);   // cut + canal to the plain, grows with the water front
  const floodMat = kit.mat(0x7ab8d4, { transparent: true, opacity: 0.88, roughness: 0.3, unique: true });
  const floodPlain = new THREE.Mesh(new THREE.PlaneGeometry(1600, 760), floodMat); floodPlain.rotation.x = -Math.PI / 2; floodPlain.position.set(0, -1, 640); scene.add(floodPlain);
  const floodEast = new THREE.Mesh(new THREE.PlaneGeometry(240, 225), floodMat); floodEast.rotation.x = -Math.PI / 2; floodEast.position.set(150, -1, 112); scene.add(floodEast);
  // waterfall over the naive dam
  const fallMat = kit.mat(0xd8eef7, { transparent: true, opacity: 0.85, unique: true });
  const fall = kit.box(scene, [68, 7.4, 1.2], 0, [0, -4, -76.4], { material: fallMat });

  // ---------------- water levels ----------------
  const Tflood6 = at(/^40/, T0(6)) ?? T0(6) + D(6) * 0.6;
  const WLo = t => kf(t, [[0, -0.6], [2.4, -0.6], [4.2, -3.2], [T0(1) - 0.2, -3.2], [T0(1) + 0.3, -1.6], [T0(6), -1.6], [T0(6) + 0.6, -2.6], [Tflood6 - 0.4, -2.6], [Tflood6 + 0.6, 0.3], [T0(10), 0.3], [T0(10) + 0.6, -1.6]]);
  const WLin = t => {
    const base = kf(t, [[T0(5), -4], [T0(5) + 1.2, -1.6], [T0(6), -1.6], [T0(6) + 0.6, -2.4], [Tflood6 - 0.4, -2.4], [Tflood6 + 0.6, -0.4], [T0(7) + 0.3, -0.4], [T0(7) + 1.6, 0.5], [T0(8) + 0.9, 0.5], [T0(8) + 2.2, -0.5], [T0(10), -0.5], [T0(10) + 0.6, -1.6], [T0(17) - 0.01, -1.6], [T0(17), -3.75], [T1(17), -3.75], [T1(17) + 0.01, -1.6]]);
    return base;
  };
  const damUp = t => prog(t, T0(1) + 0.1, 1.2, ease.out) * (1 - prog(t, T0(4) + 0.1, 0.9, ease.inOut));
  const lake = t => kf(t, [[T0(2), -1.6], [T0(3) + 0.3, -0.5], [T0(3) + D(3) * 0.62, 3.35], [T0(4) + 0.1, 3.35], [T0(4) + 0.9, -1.6]]);
  const overtop = t => t > T0(3) + D(3) * 0.6 && t < T0(4) + 0.6;

  // ---------------- naive dam + gravel ----------------
  const dam = kit.box(scene, [68, 7, 6], 0x9b958a, [0, -4, -80]);
  for (let i = 0; i < 11; i++) kit.box(dam, [0.3, 0.15, 6.05], 0x77736d, [-30 + i * 6, 0.49, 0]).scale.y = 1 / 7;
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const gravel = new THREE.InstancedMesh(rockGeo, kit.mat(0xa29a8c, { unique: true }), 520); gravel.castShadow = true; gravel.receiveShadow = true; gravel.frustumCulled = false; scene.add(gravel);
  const rG = rng(5), gravelD = [];
  for (let i = 0; i < 520; i++) gravelD.push({ x: -32 + rG() * 64, z: -84 - Math.pow(rG(), 1.4) * 140, h: rG(), s: 1.2 + rG() * 1.6, r: rG() * 6 });
  const col = new THREE.Color(); gravelD.forEach((g, i) => gravel.setColorAt(i, col.setHex([0xa29a8c, 0x8f877a, 0xb8af9f, 0x7d766b][i % 4])));
  const o3 = new THREE.Object3D();

  // boulders along the banks (close detail for the river shots)
  const NBO = 240, boulders = new THREE.InstancedMesh(rockGeo, kit.mat(0x9a9285, { unique: true }), NBO); boulders.castShadow = true; boulders.receiveShadow = true; boulders.frustumCulled = false; scene.add(boulders);
  const rBo = rng(61);
  for (let i = 0; i < NBO; i++) {
    const z = -620 + rBo() * 1300, west = rBo() < 0.6;
    const x = west ? -33 + rBo() * 3 : (z < 0 ? 33 - rBo() * 3 : (z > 265 ? -7 - rBo() * 2 : -7 - rBo() * 2));
    const sc = 1.1 + rBo() * 1.3; o3.position.set(x, -1.9 + sc * 0.4, z); o3.rotation.set(rBo() * 3, rBo() * 3, rBo() * 3); o3.scale.set(sc * 1.3, sc, sc); o3.updateMatrix(); boulders.setMatrixAt(i, o3.matrix);
    boulders.setColorAt(i, col.setHex([0x9a9285, 0x8a8478, 0xaaa294][i % 3]));
  }

  // ---------------- the levee: zhulong baskets ----------------
  const bTex = basketTexture(); bTex.repeat.set(3, 4);
  const bMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.9 });
  const bGeo = new THREE.CylinderGeometry(0.8, 0.8, 1, 10, 1); bGeo.rotateX(Math.PI / 2);
  const baskets = [];
  const LAY = [{ y: -3.2, xs: [-3.4, -1.7, 0, 1.7, 3.4] }, { y: -1.8, xs: [-2.55, -0.85, 0.85, 2.55] }, { y: -0.4, xs: [-1.7, 0, 1.7] }, { y: 1.0, xs: [-0.85, 0.85] }];
  const SEG = 10.2, NSEG = 22, SWAP = { L: 3, x: -0.85, seg: 5 };
  for (let s = 0; s < NSEG; s++) {
    const z = s * SEG + SEG / 2;
    LAY.forEach((ly, L) => ly.xs.forEach(x => {
      if (L === SWAP.L && x === SWAP.x && s === SWAP.seg) return;
      const weirTop = L >= 2 && z > 108 && z < 172;
      baskets.push({ x, y: ly.y, z, len: SEG - 0.3, L, weirTop });
    }));
  }
  // tapered fish-mouth tip, z -26..0
  for (let j = 0; j < 5; j++) {
    const z = -26 + j * 5.2 + 2.6, half = 0.9 + j * 0.75;
    LAY.forEach((ly, L) => ly.xs.forEach(x => { if (Math.abs(x) <= half - L * 0.15) baskets.push({ x, y: ly.y, z, len: 5.0, L, tip: true }); }));
  }
  const NB = baskets.length;
  const levee = new THREE.InstancedMesh(bGeo, bMat, NB); levee.castShadow = true; levee.receiveShadow = true; levee.frustumCulled = false; scene.add(levee);
  baskets.forEach(b => (b.appear = T0(5) + 0.15 + ((b.z + 26) / 251) * Math.min(2.4, D(5) * 0.7) + b.L * 0.08));
  // macha tripods in the water near the tip
  const tripods = [];
  for (const [x, z] of [[-8, -10], [9, -6], [-10, 20], [11, 26], [-9, 60], [10, 90]]) {
    const g = new THREE.Group(); g.position.set(x, -4, z); scene.add(g);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; const r = kit.rod(g, [Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], [0, 6.2, 0], 0.12, 0x6b4a32, { shadow: true }); }
    kit.box(g, [1.2, 1.2, 1.2], 0x8f8c86, [0, 0.2, 0]);
    g.visible = false; tripods.push(g);
  }
  // the swap basket pair (S15) + work-site basket (S14, S16)
  const oldMat = new THREE.MeshStandardMaterial({ map: bTex, color: 0x8a7a68, roughness: 1 });
  const oldB = new THREE.Mesh(bGeo, oldMat); oldB.scale.set(1, 0.82, SEG - 0.3); oldB.castShadow = true; scene.add(oldB);
  const newB = new THREE.Mesh(bGeo, bMat); newB.scale.set(1, 1, SEG - 0.3); newB.castShadow = true; scene.add(newB);
  const SWZ = SWAP.seg * SEG + SEG / 2;

  // ---------------- flow streaks ----------------
  const NP = 900, VF = 30, ZS = -700, LEN = 1600;
  const foam = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.12, 2.6), kit.mat(0xf4fbff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.15 }), NP);
  foam.frustumCulled = false; scene.add(foam);
  const rP = rng(77), parts = [];
  for (let i = 0; i < NP; i++) parts.push({ ph: rP() * LEN, l: rP(), r: rP(), v: VF * (0.85 + rP() * 0.3) });
  const share = tc => (tc < T0(5) + 0.4 ? 0 : tc < Tflood6 ? 0.6 : tc < T0(10) ? 0.4 : 0.55);
  const Topen = T0(12) + 0.7;
  const front = t => 215 + 85 * Math.max(0, t - Topen);
  const leveeIn = t => t > T0(5) + 0.4;

  // spill over the weir + gravel over the weir
  const NS = 160;
  const spill = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.14, 0.4), kit.mat(0xeaf6fb, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.2 }), NS);
  spill.frustumCulled = false; scene.add(spill);
  const spD = []; for (let i = 0; i < NS; i++) spD.push({ z: 110 + rP() * 60, ph: rP(), sp: 0.7 + rP() * 0.5 });
  const NR = 40;
  const wRocks = new THREE.InstancedMesh(rockGeo, kit.mat(0x9a9285, { unique: true }), NR); wRocks.castShadow = true; wRocks.frustumCulled = false; scene.add(wRocks);
  const wrD = []; for (let i = 0; i < NR; i++) wrD.push({ z: 118 + rP() * 44, ph: rP(), s: 0.5 + rP() * 0.7 });
  // splashes (dam overtop, Gus, dousing)
  const NSP = 120;
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9 }), NSP);
  spray.frustumCulled = false; scene.add(spray);
  const sprD = []; for (let i = 0; i < NSP; i++) sprD.push({ a: rP() * 6.283, v: 3 + rP() * 5, u: 4 + rP() * 6, ph: rP(), x: rP() });

  // ---------------- land dressing: fields, villages, trees, people ----------------
  const fields = [];
  const addFields = (x0, x1, z0, z1, cw, cd) => { for (let x = x0; x + cw <= x1; x += cw) for (let z = z0; z + cd <= z1; z += cd) fields.push({ x: x + cw / 2, z: z + cd / 2, w: cw - 1.4, d: cd - 1.4 }); };
  addFields(30, 430, 285, 740, 34, 22); addFields(-420, -40, 240, 740, 36, 24); addFields(40, 300, 12, 215, 32, 22);
  const fieldIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1), kit.mat(0xffffff, { unique: true }), fields.length); fieldIM.receiveShadow = true; fieldIM.frustumCulled = false; scene.add(fieldIM);
  const rF = rng(9);
  fields.forEach((f, i) => { o3.position.set(f.x, 0.15, f.z); o3.scale.set(f.w, 1, f.d); o3.rotation.set(0, 0, 0); o3.updateMatrix(); fieldIM.setMatrixAt(i, o3.matrix); f.g = [0x8fc76a, 0x9fcf6e, 0x7dbb5e, 0xb3d27a][Math.floor(rF() * 4)]; f.dry = [0xc9ae7a, 0xbfa06a, 0xd2b886][Math.floor(rF() * 3)]; });
  const cG = new THREE.Color(), cD = new THREE.Color();
  const fieldWet = (f, t) => {
    if (f.z < 230) return 1;                                         // east-mid fields stay green
    const dryK = prog(t, 3.0, 1.2);                                  // S0: drought after the flood
    const greenK = prog(t, T0(18) + 0.3 + ((f.z - 280) / 460) * 2.6 + Math.abs(f.x) / 600, 0.6);
    return t < T0(18) ? 1 - dryK : greenK;
  };
  // irrigation canals (S18)
  const canals = [];
  for (const z of [330, 420, 510, 600, 690]) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 3), waterMat); g.geometry.translate(0.5, 0, 0); g.position.set(24, 0.12, z); scene.add(g); canals.push({ m: g, side: 1, z });
    const g2 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 3), waterMat); g2.geometry.translate(-0.5, 0, 0); g2.position.set(-34, 0.12, z - 40); scene.add(g2); canals.push({ m: g2, side: -1, z });
  }
  // trees (instanced crowns)
  const trees = [], rT = rng(31);
  for (let z = -520; z < 760; z += 7) { if (rT() < 0.55) trees.push([-38 - rT() * 8, z]); if (rT() < 0.55 && (z < 0 || z > 265)) trees.push([z < 0 ? 38 + rT() * 8 : 28 + rT() * 6, z]); }
  for (let z = 0; z < 225; z += 9) if (rT() < 0.6) trees.push([34 + rT() * 6, z]);
  for (let n = 0; n < 260; n++) { const x = (rT() - 0.5) * 900, z = 270 + rT() * 480; if (Math.abs(x - 17) > 30 && Math.abs(x + 20) > 30) trees.push([x, z]); }
  const treesF = trees.filter(([x, z]) => !(x < -30 && x > -70 && z > 10 && z < 210));
  trees.length = 0; trees.push(...treesF);
  const crownIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.4, 0), kit.mat(P.tree), trees.length);
  const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.28, 1.8, 5), kit.mat(P.trunk), trees.length);
  crownIM.castShadow = trunkIM.castShadow = true; crownIM.frustumCulled = trunkIM.frustumCulled = false;
  trees.forEach(([x, z], i) => {
    const s = 1.1 + rT() * 1.1; o3.rotation.set(0, rT() * 6, 0);
    o3.position.set(x, 2.6 * s, z); o3.scale.set(s, s * 1.25, s); o3.updateMatrix(); crownIM.setMatrixAt(i, o3.matrix);
    o3.position.set(x, 0.9 * s, z); o3.scale.setScalar(s); o3.updateMatrix(); trunkIM.setMatrixAt(i, o3.matrix);
    crownIM.setColorAt(i, col.setHex([0x6faa55, 0x5e9a48, 0x7fb35a, 0x4f8a3e][i % 4]));
  });
  scene.add(crownIM, trunkIM);
  // villages
  const rH = rng(44);
  for (const [cx, cz, n] of [[90, 60, 10], [180, 150, 8], [70, 330, 12], [210, 470, 14], [-120, 300, 10], [-200, 520, 10], [330, 620, 10]]) {
    for (let k = 0; k < n; k++) house(kit, scene, [cx + (rH() - 0.5) * 50, 0, cz + (rH() - 0.5) * 40], 6 + rH() * 3, 5 + rH() * 2, 3.2 + rH(), Math.floor(rH() * 4) * Math.PI / 2, 0xf1e6cf, [0x4a4f57, 0x5a4a42, 0x3d4650][k % 3]);
  }
  // farmers in fields (S0) + east-mid (S7)
  const farmers = [];
  for (let n = 0; n < 40; n++) { const p = kit.person(scene, [40 + rH() * 160, 0.3, 280 + rH() * 140]); p.userData.ph = rH() * 6; farmers.push(p); }
  for (let n = 0; n < 16; n++) { const p = kit.person(scene, [-60 - rH() * 100, 0.3, 250 + rH() * 120]); p.userData.ph = rH() * 6; farmers.push(p); }
  for (let n = 0; n < 18; n++) { const p = kit.person(scene, [40 + rH() * 90, 0.3, 30 + rH() * 160]); p.userData.ph = rH() * 6; farmers.push(p); }
  farmers.forEach(p => (p.userData.y0 = p.position.y));
  // walkers on the west bank path, carts
  const walkers = []; for (let n = 0; n < 24; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z0: -300 + n * 45, v: (n % 2 ? 1.4 : -1.2), x: -40 - (n % 3) * 1.4 });
  const carts = []; for (let n = 0; n < 6; n++) { const c = oxcart(kit, scene); carts.push({ c, z0: -200 + n * 160, v: n % 2 ? 3 : -3, x: n % 2 ? -44 : -47 }); }
  const rafts = []; for (let n = 0; n < 7; n++) { const r = raft(kit, scene); rafts.push({ r, z0: -600 + n * 220, x: n % 2 ? -22 : -14, v: 9 + (n % 3) * 2 }); }
  // modern city far south + road with cars (S18)
  kit.city(scene, [60, 770, 560, 960], { seed: 8, minH: 10, maxH: 48, cell: 22, fill: 0.75 });
  kit.box(scene, [1200, 0.25, 8], 0x5a5f66, [0, 0, 752]);
  const cars = []; for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0.2, 750 + (n % 2 ? 2 : -2)], P.cars[n % P.cars.length], n % 2 ? 0 : Math.PI), x0: n * 70, v: n % 2 ? 14 : -14 });

  // ---------------- bottle-neck work crew (S11) ----------------
  const ridgeCrew = [], fires = [], buckets = [];
  for (let n = 0; n < 6; n++) { const p = kit.person(scene, [n < 3 ? 9 : 25, 24.6, 232 + (n % 3) * 9], 1.3); ridgeCrew.push(p); const b = kit.box(p, [0.5, 0.45, 0.5], 0x6b4a32, [n < 3 ? 0.45 : -0.45, 0.9, 0]); buckets.push(b); }
  const flameMats = [kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 1.2 }), kit.mat(0xffd24a, { unique: true, emissive: 0xffb000, emissiveIntensity: 1.3 })];
  for (let n = 0; n < 10; n++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 6), flameMats[n % 2]); f.userData = { x: 13.2 + (n % 5) * 1.9, z: 233 + Math.floor(n / 5) * 22 + (n % 3) * 2, ph: n * 1.3 };
    scene.add(f); fires.push(f);
  }
  const logs = []; for (let n = 0; n < 8; n++) { const l = kit.box(scene, [3.2, 0.5, 0.5], 0x5a3d28, [13.5 + (n % 4) * 2.2, 0, 236 + Math.floor(n / 4) * 20]); l.rotation.y = n * 0.7; logs.push(l); }
  const smoke = []; for (let n = 0; n < 14; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), kit.mat(0xf2f2f0, { unique: true, transparent: true, opacity: 0.8 })); s.userData.ph = n / 14; s.userData.x = 13 + (n % 5) * 2.2; s.userData.z = 234 + (n % 4) * 8; scene.add(s); smoke.push(s); }
  const debris = new THREE.InstancedMesh(rockGeo, kit.mat(rockC), 60); debris.castShadow = true; debris.frustumCulled = false; scene.add(debris);
  const debD = []; for (let i = 0; i < 60; i++) debD.push({ x: 12.5 + rP() * 9, z: 228 + rP() * 34, vx: (rP() - 0.5) * 8, vz: (rP() - 0.5) * 6, s: 0.6 + rP() * 1.1, L: 2 + (i % 2) });

  // ---------------- work site on the west bank (S13-S16) ----------------
  const WS = { x: -48, z: 45 };
  const site = new THREE.Group(); scene.add(site);
  const stonePile = new THREE.Mesh(new THREE.ConeGeometry(4, 3, 7), kit.mat(0x9a9285)); stonePile.position.set(-56, 1.5, 38); stonePile.castShadow = true; site.add(stonePile);
  for (let n = 0; n < 12; n++) { const s = new THREE.Mesh(rockGeo, kit.mat(0x8f877a)); s.scale.setScalar(0.5 + (n % 3) * 0.2); s.position.set(-56 + Math.cos(n) * 4.5, 0.4, 38 + Math.sin(n) * 4.5); site.add(s); }
  for (let n = 0; n < 9; n++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 12, 5), kit.mat(0xc9b26a)); b.rotation.x = Math.PI / 2; b.rotation.z = 0.05 * n; b.position.set(-58 + n * 0.3, 0.3 + (n % 3) * 0.25, 56); site.add(b); }
  for (let n = 0; n < 3; n++) { const sb = new THREE.Mesh(bGeo, bMat); sb.scale.set(1, 1, 8); sb.position.set(-60 + n * 1.7, 0.8, 47); sb.castShadow = true; site.add(sb); }
  const siteCrew = [];
  for (const [x, z] of [[-51, 42], [-51, 48], [-45, 50], [-53, 38], [-44, 40]]) { const p = kit.person(scene, [x, 0, z], 1.15); siteCrew.push(p); p.userData.p0 = p.position.clone(); }
  const workB = new THREE.Mesh(bGeo, bMat); workB.castShadow = true; scene.add(workB);
  const dropStones = []; for (let n = 0; n < 8; n++) { const s = new THREE.Mesh(rockGeo, kit.mat(0x8f877a)); s.scale.setScalar(0.35); scene.add(s); dropStones.push(s); }
  // levee crew for the swap (S15)
  const swapCrew = []; for (let n = 0; n < 3; n++) swapCrew.push(kit.person(scene, [0.85, 1.75, SWZ - 3 + n * 3], 1.1));
  // dredging crew (S17)
  const dredge = [], piles = [];
  for (let n = 0; n < 12; n++) { const p = kit.person(scene, [9 + (n % 4) * 5, -3.9, 150 + Math.floor(n / 4) * 18 + (n % 2) * 3], 1.15); const sh = kit.box(p, [0.12, 1.4, 0.12], 0x6b4a32, [0.4, 0.4, 0]); sh.rotation.z = 0.6; p.userData.sh = sh; dredge.push(p); }
  for (let n = 0; n < 7; n++) { const pl = new THREE.Mesh(new THREE.ConeGeometry(3, 2.2, 7), kit.mat(0xa29a8c)); pl.position.set(10 + (n % 3) * 8, -3.9 + 1.1, 145 + n * 10); pl.castShadow = true; scene.add(pl); piles.push(pl); }
  const dredgeCarts = []; for (let n = 0; n < 3; n++) { const c = oxcart(kit, scene); dredgeCarts.push(c); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;

  // ---------------- overlays (screen-anchored, kept above/below the caption band) ----------------
  const lbl256 = HL('256 BC', 0, 0.72, 0.11);
  const warn1 = HL('!', 0, 0.7, 0.15, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblIn = HL('INNER', -0.55, -0.72, 0.07), lblOut = HL('OUTER', 0.55, -0.72, 0.07);
  const lbl60 = HL('LOW WATER: 60% INNER', 0, 0.74, 0.075), lbl40 = HL('FLOOD: 40% INNER', 0, 0.74, 0.075);
  const warn2 = HL('!', 0, 0.7, 0.15, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblWeir = HL('FLYING SAND WEIR', 0, 0.8, 0.075), lbl200 = HL('200 m', 0, 0.42, 0.09);
  const lblBottle = HL('BOTTLE-NECK CHANNEL', 0, 0.8, 0.07), lbl20 = HL('≈ 20 m WIDE', 0, 0.42, 0.085);
  const lblZhu = HL('ZHULONG', 0, 0.76, 0.1);
  const coo = HB('Coo?!', 0.25, 0.55, 0.1);
  const lblHa = HL('≈ 670,000 HECTARES', 0, 0.76, 0.075);
  const title = HL('DUJIANGYAN', 0, 0.76, 0.13), sub = HL('Sichuan · since 256 BC', 0, 0.4, 0.07);

  const tG0 = T0(16), splashT = tG0 + 2.45;
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ======================= timeline =======================
  on(t => {
    // sun / golden hour
    const sc = t < T0(1) ? [0, 120] : t < T0(6) ? [0, -60] : t < T0(10) ? [0, 100] : t < T0(13) ? [20, 240] : t < T0(17) ? [-30, 50] : t < T0(18) ? [15, 170] : t < T0(19) ? [150, 470] : [0, 20];
    focusSun(sc[0], sc[1]);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // ---- water planes ----
    const wo = WLo(t), wi = WLin(t), d = damUp(t);
    const damBlock = t > T0(1) + 0.4 && t < T0(4) + 0.4;
    Wup1.position.y = d > 0.05 ? Math.max(wo, lake(t)) : wo;
    Wup2.position.y = damBlock && !overtop(t) ? lerp(wo, -3.6, prog(t, T0(1) + 0.4, 1.0)) : wo;
    const levK = leveeIn(t);
    Wgap.visible = !levK; Wgap.position.y = wo;
    Wout.position.y = wo; Wout2.position.y = wo;
    Win.visible = t > T0(5) + 0.1; Win.position.y = wi;
    plug1.position.y = -4 - 4.3 * prog(t, T0(5) + 0.1, 0.9);
    plug1.visible = plug1.position.y > -8.2;
    plug2.position.y = -4 - 4.3 * prog(t, T0(12) + 0.4, 0.6);
    plug2.visible = plug2.position.y > -8.2;
    const fr = front(t);
    Win2.visible = t > Topen && fr > 226; Win2.position.set(17, t > T0(17) && t < T1(17) ? -3.6 : -1.6, 225);
    Win2.scale.set(12, 1, Math.max(0.1, Math.min(fr, 1000) - 225));
    [Wup1, Wup2, Wgap, Wout, Wout2, Win].forEach(w => w.userData.update(t));
    floodPlain.position.y = kf(t, [[0, -1], [0.5, -0.4], [2.2, 0.6], [2.8, 0.6], [3.9, -1]]); floodPlain.visible = floodPlain.position.y > -0.5 && t < T0(1);
    floodEast.position.y = kf(t, [[T0(7) + 0.4, -0.6], [T0(7) + 2.0, 0.42], [T0(8) + 1.2, 0.42], [T0(8) + 2.6, -0.6]]); floodEast.visible = floodEast.position.y > -0.5 && t < T0(10);

    // ---- dam + gravel + overtop ----
    dam.visible = d > 0.01; dam.scale.y = Math.max(0.01, d);
    const fill = prog(t, T0(2) - 0.2, D(2) + D(3) * 0.65, ease.inOut) * (1 - prog(t, T0(4) + 0.1, 0.9));
    gravel.visible = fill > 0.01;
    if (gravel.visible) {
      gravelD.forEach((g, i) => {
        const on = g.h < fill; const k = on ? clamp((fill - g.h) * 8) : 0;
        o3.position.set(g.x, -4 + g.h * 6.6 + (1 - k) * 4, g.z); o3.rotation.set(g.r, g.r * 2, 0); o3.scale.setScalar(on ? g.s * k : 0.001); o3.updateMatrix(); gravel.setMatrixAt(i, o3.matrix);
      });
      gravel.instanceMatrix.needsUpdate = true;
    }
    fall.visible = overtop(t) && d > 0.3; fall.position.z = -76.4 + Math.sin(t * 20) * 0.05;

    // ---- levee baskets ----
    baskets.forEach((b, i) => {
      let k = t < T0(5) ? 0 : prog(t, b.appear, 0.45, ease.back), y = b.y, x = b.x;
      if (b.weirTop) { const w = prog(t, T0(8) + 0.2 + ((b.z - 108) / 64) * 1.2, 0.6, ease.in); y += w * 4; k *= 1 - w; }
      if (t >= T0(19) - 0.01) k = 1 * (b.weirTop ? 0 : 1);
      o3.position.set(x, y + (1 - Math.min(1, k)) * -1.5, b.z); o3.rotation.set(0, 0, 0); o3.scale.set(Math.max(0.001, k), Math.max(0.001, k), b.len * Math.max(0.001, Math.min(1.1, k)));
      o3.updateMatrix(); levee.setMatrixAt(i, o3.matrix);
    });
    levee.instanceMatrix.needsUpdate = true;
    tripods.forEach((g, n) => { g.visible = t > T0(5) + 0.4 + n * 0.15; g.scale.y = g.visible ? Math.max(0.01, prog(t, T0(5) + 0.4 + n * 0.15, 0.5, ease.back)) : 1; });
    // swap basket pair
    const swapAt = T0(15) + 0.15;
    const oldK = prog(t, swapAt, 1.3, ease.in);
    oldB.visible = t > T0(5) + 0.6 && oldK < 1;
    oldB.position.set(lerp(-0.85, -5.5, oldK), 1.0 + Math.sin(oldK * Math.PI) * 1.2 - (oldK > 0.75 ? (oldK - 0.75) * 10 : 0), SWZ); oldB.rotation.z = oldK * 4;
    if (t < swapAt) { const k = t < T0(5) ? 0 : prog(t, T0(5) + 0.15 + (SWZ + 26) / 251 * 2.4 + 0.24, 0.45, ease.back); oldB.scale.set(Math.max(0.001, k), Math.max(0.001, k * 0.82), (SEG - 0.3) * Math.max(0.001, k)); oldB.visible = k > 0.01; }
    const newK = prog(t, swapAt + 0.9, 0.9, ease.out);
    newB.visible = t > swapAt + 0.85; newB.position.set(-0.85, lerp(6.5, 1.0, newK), SWZ); newB.rotation.z = (1 - newK) * 0.6;
    swapCrew.forEach((p, n) => { p.visible = t > T0(15) - 0.01 && t < T1(15) + 0.05; p.position.y = 1.75 + Math.abs(Math.sin(t * 7 + n)) * 0.15; });

    // ---- flow streaks ----
    const wiNow = wi, woNow = wo, upY = Wup2.position.y, lakeY = Wup1.position.y;
    for (let i = 0; i < NP; i++) {
      const p = parts[i];
      const s = (p.ph + p.v * t) % LEN, z = ZS + s;
      let x, y, vis = true;
      const tc = t - z / p.v;                                     // when this streak passed the split (z=0)
      const inner = z > 0 && leveeIn(tc) && p.r < share(tc);
      const laneUp = lerp(-30, 30, p.l);
      if (z < 0) { x = laneUp; y = z < -80 ? lakeY : upY; }
      else if (!inner) { const tgt = leveeIn(tc) || z > 215 ? lerp(-31, -8, p.l) : lerp(-31, 2, p.l); x = lerp(laneUp, tgt, sst(z / 40)); y = woNow; }
      else {
        if (z < 215) x = lerp(laneUp, lerp(8, 27, p.l), sst(z / 40));
        else if (z < 265) x = lerp(lerp(8, 27, p.l), lerp(13.5, 20.5, p.l), sst((z - 215) / 15));
        else x = lerp(13.5, 20.5, p.l) + (z - 265 > 0 ? lerp(0, (p.l - 0.5) * -2, sst((z - 265) / 30)) : 0);
        y = z < 225 ? wiNow : Win2.position.y;
        if (z > 210 && z > front(t) - 2) vis = false;
        if (t > T0(17) && t < T1(17)) vis = false;
      }
      // dam: river below it runs dry unless overtopping
      if (damBlock && z > -80 && !overtop(t - (z + 80) / p.v)) vis = false;
      if (damBlock && z < -80) { // slow lake behind the dam
        if (z > -85) vis = false;
      }
      if (y < -3.9) vis = false;
      o3.position.set(x, y + 0.12, z); o3.rotation.set(0, Math.sin(i + t) * 0.05, 0);
      o3.scale.setScalar(vis ? 1 : 0.001); if (inner && z > 0 && z < 40) o3.rotation.y = (lerp(8, 27, p.l) - laneUp) / 40 * -0.8;
      o3.updateMatrix(); foam.setMatrixAt(i, o3.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;

    // spill over the weir (S6 flood half, S8, S9)
    const weirLow = prog(t, T0(8) + 0.4, 1.2);
    const spillOn = weirLow > 0.3 && wi > -1.2 && t < T0(10) + 0.3;
    spill.visible = spillOn;
    if (spillOn) {
      spD.forEach((sd, i) => {
        const k = ((t * sd.sp + sd.ph) % 1);
        const x = lerp(26, -30, k), crest = -1.0;
        const yy = x > 4 ? wi : x > -4 ? lerp(wi, crest, 0) + 0.25 : lerp(crest + 0.2, wo, clamp((-4 - x) / 6));
        o3.position.set(x, Math.max(yy, wo) + 0.16, sd.z + k * 6); o3.rotation.set(0, 0.2, x < -4 && x > -10 ? -0.4 : 0); o3.scale.setScalar(1); o3.updateMatrix(); spill.setMatrixAt(i, o3.matrix);
      });
      spill.instanceMatrix.needsUpdate = true;
    }
    // gravel flung over the weir (S9)
    const rockOn = t > T0(9) - 0.3 && t < T0(10);
    wRocks.visible = rockOn;
    if (rockOn) {
      wrD.forEach((r, i) => {
        const k = ((t - T0(9)) * 0.75 + r.ph) % 1;
        const x = lerp(24, -26, k), y = (x > 0 ? wi - 0.2 : -1.0) + Math.sin(clamp((14 - x) / 30) * Math.PI) * 3.2 - (x < -16 ? (-16 - x) * 0.25 : 0);
        o3.position.set(x, Math.max(y, wo - 0.2), r.z + k * 8); o3.rotation.set(t * 5 + i, t * 3, 0); o3.scale.setScalar(r.s); o3.updateMatrix(); wRocks.setMatrixAt(i, o3.matrix);
      });
      wRocks.instanceMatrix.needsUpdate = true;
    }

    // ---- spray (dam overtop / dousing / Gus splash) ----
    let sprayOn = false;
    if (fall.visible) {
      sprayOn = true;
      sprD.forEach((s, i) => { const k = (t * 1.4 + s.ph) % 1; o3.position.set(-32 + s.x * 64, -3.5 + Math.sin(k * Math.PI) * s.u * 0.6, -74 + k * s.v * 1.2); o3.scale.setScalar(0.6 + (1 - k)); o3.rotation.set(0, 0, 0); o3.updateMatrix(); spray.setMatrixAt(i, o3.matrix); });
    } else if (t > T0(11) + 1.2 && t < T0(11) + 3.0 || (t > T0(11) + 3.6 && t < T0(12) + 0.2)) {
      sprayOn = true; const t0 = t < T0(11) + 3.0 ? T0(11) + 1.2 : T0(11) + 3.6, LY = t < T0(11) + 3.0 ? 24 : 17;
      sprD.forEach((s, i) => { const side = i % 2 ? 1 : -1, k = ((t - t0) * 1.6 + s.ph) % 1; const x0 = side > 0 ? 25 : 9;
        o3.position.set(lerp(x0, 17, k), LY + 0.8 + Math.sin(k * Math.PI) * 3, 232 + (i % 6) * 6); o3.scale.setScalar(0.45); o3.rotation.set(0, 0, 0); o3.updateMatrix(); spray.setMatrixAt(i, o3.matrix); });
    } else if (t > splashT && t < splashT + 1.3) {
      sprayOn = true; const k = (t - splashT) / 1.3;
      sprD.forEach((s, i) => { o3.position.set(-30 + Math.cos(s.a) * s.v * k * 0.9, -1.6 + s.u * k - 9 * k * k, WS.z + Math.sin(s.a) * s.v * k * 0.9); o3.scale.setScalar(0.4 * (1 - k) + 0.05); o3.updateMatrix(); spray.setMatrixAt(i, o3.matrix); });
    }
    spray.material.color.setHex(t > T0(11) && t < T0(12) + 0.3 ? 0x6fc0ea : 0xffffff); spray.visible = sprayOn; if (sprayOn) spray.instanceMatrix.needsUpdate = true;

    // ---- fields ----
    fields.forEach((f, i) => { const k = fieldWet(f, t); fieldIM.setColorAt(i, cG.setHex(f.dry).lerp(cD.setHex(f.g), k)); });
    fieldIM.instanceColor.needsUpdate = true;
    canals.forEach((c, n) => { const k = prog(t, T0(18) + 0.2 + ((c.z - 330) / 360) * 2.4, 1.4, ease.out); c.m.visible = k > 0.01; c.m.scale.x = Math.max(0.01, k * (c.side > 0 ? 400 : 380)); });

    // ---- people, carts, rafts, cars ----
    farmers.forEach((p, n) => { p.position.y = p.userData.y0 + Math.abs(Math.sin(t * 3 + p.userData.ph)) * 0.25; p.rotation.y = t * 0.3 + p.userData.ph; });
    walkers.forEach(w => { const z = -320 + (((w.z0 + 320 + w.v * t) % 1000) + 1000) % 1000; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + w.z0)) * 0.12, z); });
    carts.forEach(c => { const z = -300 + (((c.z0 + 300 + c.v * t) % 1000) + 1000) % 1000; c.c.position.set(c.x, 0, z); c.c.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; c.c.userData.wheels.forEach(w => (w.rotation.y = t * 4)); });
    rafts.forEach(r => { const z = -700 + (((r.z0 + 700 + r.v * t) % 1500) + 1500) % 1500; r.r.position.set(r.x, wo + 0.1 + Math.sin(t * 3 + r.z0) * 0.1, z); r.r.rotation.z = Math.sin(t * 2.2 + r.z0) * 0.05; r.r.visible = !(damBlock && z > -82 && z < 225) || z < -82; });
    cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.c.position.x = x; });

    // ---- bottle-neck: fire, water, cracks, crumble ----
    const crumble = L => L === 3 ? T0(11) + 2.8 : L === 2 ? T0(11) + 4.4 : L === 1 ? T0(12) + 0.1 : T0(12) + 0.6;
    chunks.forEach(c => {
      const { L, ix, iz, p0 } = c.userData; const k = prog(t, crumble(L) + (ix + iz) * 0.12, 0.7, ease.in);
      c.visible = k < 1; c.position.set(p0.x + (ix ? 1 : -1) * k * 2, p0.y - k * 6, p0.z + (iz ? 1 : -1) * k * 3);
      c.rotation.set(k * (iz ? 0.6 : -0.6), 0, k * (ix ? -0.5 : 0.5)); c.scale.setScalar(1 - k * 0.6);
    });
    cracks.forEach((cr, n) => { const t0 = cr.userData.L === 3 ? T0(11) + 1.9 : T0(11) + 3.9; cr.visible = t > t0 + n % 6 * 0.08 && t < crumble(cr.userData.L); cr.scale.z = prog(t, t0 + (n % 6) * 0.08, 0.5); });
    const fireOn = (t > T0(11) - 0.05 && t < T0(11) + 1.8) ? 24 : (t > T0(11) + 3.0 && t < T0(11) + 3.9) ? 17 : null;
    fires.forEach(f => { f.visible = fireOn != null; if (f.visible) { const u = f.userData; f.position.set(u.x, fireOn + 1.6 + 0.3 * Math.sin(t * 13 + u.ph), u.z); f.scale.set(1 + 0.25 * Math.sin(t * 17 + u.ph), 0.8 + 0.35 * Math.abs(Math.sin(t * 11 + u.ph)), 1); f.rotation.y = t * 3 + u.ph; } });
    logs.forEach(l => { l.visible = fireOn != null; if (l.visible) l.position.y = fireOn + 0.05; });
    const steamOn = t > T0(11) + 1.3 && t < T0(12) + 1.0;
    smoke.forEach((s, n) => { const k = ((t * 0.7 + s.userData.ph) % 1); s.visible = steamOn || fireOn != null; s.position.set(s.userData.x + k * 3, (t < T0(11) + 3.0 ? 24 : 17) + 2 + k * 14, s.userData.z); s.scale.setScalar(0.6 + k * 2.2); s.material.opacity = 0.75 * (1 - k); s.material.color.setHex(steamOn ? 0xffffff : 0x9a9a9a); });
    ridgeCrew.forEach((p, n) => { p.visible = t > T0(10) && t < T0(12) + 1.5; p.rotation.y = n < 3 ? -Math.PI / 2 : Math.PI / 2; p.position.y = 24.6 + Math.abs(Math.sin(t * 6 + n)) * 0.2; buckets[n].rotation.z = (t > T0(11) + 1.2 && t < T0(11) + 3.0) || (t > T0(11) + 3.6 && t < T0(12)) ? Math.sin(t * 8 + n) * 0.8 : 0; });
    const debOn = [3, 2, 1, 0].some(L => t > crumble(L) && t < crumble(L) + 1.4);
    debris.visible = debOn;
    if (debOn) { debD.forEach((r, i) => { const L = t > crumble(1) ? (i % 2 ? 1 : 0) : t > crumble(2) ? 2 : 3; const k = clamp((t - crumble(L)) / 1.4); o3.position.set(r.x + r.vx * k, -4 + (L + 1) * 7 + 4 * Math.sin(k * Math.PI) * 0.8 - k * k * 12, r.z + r.vz * k); o3.rotation.set(t * 4 + i, t * 3, 0); o3.scale.setScalar(r.s * (1 - k * 0.5)); o3.updateMatrix(); debris.setMatrixAt(i, o3.matrix); }); debris.instanceMatrix.needsUpdate = true; }

    // ---- work site: weaving + stones (S13-S14), Gus roll (S16) ----
    const weave = prog(t, T0(14) + 0.1, D(14) - 0.4, ease.inOut);
    const rollK = prog(t, tG0 + 0.9, 1.3, ease.in);
    let bx = WS.x, by = 0.8, rz = 0;
    if (t >= tG0) { bx = lerp(WS.x, -34.5, rollK); rz = -(bx - WS.x) / 0.8; if (t > tG0 + 2.2) { const f = clamp((t - tG0 - 2.2) / 0.4); bx = -34.5 + f * 4; by = lerp(0.8, -1.4, f * f); } }
    workB.visible = t > T0(13) && t < T0(17);
    workB.position.set(bx, by, WS.z); workB.rotation.set(0, 0, rz);
    workB.scale.set(1, 1, Math.max(0.05, t < T0(15) ? weave * 8 : 8));
    dropStones.forEach((s, n) => { const k = ((t - T0(14)) * 1.3 + n / 8) % 1; s.visible = t > T0(14) && t < T1(14); s.position.set(WS.x + 0.2, 4 - k * 3.4, WS.z - 3 + n * 0.8); });
    siteCrew.forEach((p, n) => {
      const p0 = p.userData.p0; p.visible = t > T0(13) - 0.5 && t < T0(17);
      if (t > tG0 + 0.6 && n < 2) { p.position.set(lerp(p0.x, -37.5, rollK) - 1.2, Math.abs(Math.sin(t * 9 + n)) * 0.15, p0.z); }
      else p.position.set(p0.x, Math.abs(Math.sin(t * 6 + n * 1.7)) * 0.2, p0.z);
      p.rotation.y = Math.sin(t * 2 + n) * 0.6;
    });
    // ---- Gus ----
    let gusOn = false;
    if (t >= tG0 - 0.2 && t < T0(17)) {
      gusOn = true;
      if (t < tG0 + 0.8) { const k = prog(t, tG0 - 0.2, 1.0, ease.out); gus.position.set(lerp(WS.x - 14, WS.x, k), lerp(12, 1.55, k), lerp(WS.z + 18, WS.z, k)); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, k < 0.97); }
      else if (t < tG0 + 2.2) { gus.position.set(bx, 1.55 + Math.abs(Math.sin(t * 14)) * 0.2, WS.z); gus.rotation.set(0, Math.PI, Math.sin(t * 14) * 0.25); gus.userData.flap(t, true); }
      else if (t < splashT + 0.2) { const k = clamp((t - tG0 - 2.2) / 0.45); gus.position.set(-34.5 + k * 5, lerp(1.55, -1.6, k * k), WS.z); gus.rotation.set(0, Math.PI, k * 5); gus.userData.flap(t, true); }
      else { const k = t - splashT - 0.2; gus.position.set(-29.5, -2.0 + Math.sin(t * 4) * 0.12, WS.z + k * 3.5); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 2) * 0.3, 0.15 * Math.sin(t * 3)); gus.userData.flap(t, false); }
    } else if (t >= T0(20) - 0.4) {
      gusOn = true; const k = prog(t, T0(20) - 0.4, 1.4, ease.out);
      gus.position.set(lerp(-24, 0, k), lerp(16, 1.0 + 0.8 + 0.02, k), lerp(-60, -18.4, k)); gus.rotation.set(0, Math.PI / 2 + 0.3 * Math.sin(t * 2) * (k > 0.98), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gusOn;

    // ---- dredging (S17) ----
    const dOn = t > T0(17) - 0.01 && t < T1(17);
    dredge.forEach((p, n) => { p.visible = dOn; p.position.y = -3.9 + Math.abs(Math.sin(t * 5 + n)) * 0.15; p.userData.sh.rotation.z = 0.6 + Math.sin(t * 6 + n) * 0.5; });
    piles.forEach((pl, n) => { pl.visible = dOn; const k = 1 - 0.7 * prog(t, T0(17) + n * 0.3, 3); pl.scale.set(k, k, k); pl.position.y = -3.9 + 1.1 * k; });
    dredgeCarts.forEach((c, n) => { c.visible = dOn; c.position.set(36 + n * 2, 0, 140 + ((t * 4 + n * 30) % 90)); c.rotation.y = -Math.PI / 2; c.userData.wheels.forEach(w => (w.rotation.y = t * 4)); });

    // ---- overlays ----
    show(lbl256, t, (at(/^256/) ?? T0(1) + 0.4) - 0.1, T0(2));
    show(warn1, t, T0(3) + D(3) * 0.62, T0(4));
    show(lblIn, t, T0(5) + 1.2, T0(6)); show(lblOut, t, T0(5) + 1.3, T0(6));
    show(lbl60, t, (at(/^60/, T0(6)) ?? T0(6) + 1) - 0.15, Tflood6 - 0.2); show(lbl40, t, Tflood6 - 0.1, T0(7));
    show(warn2, t, T0(7) + 1.4, T0(8));
    show(lblWeir, t, T0(8) + 0.5, T0(9)); show(lbl200, t, (at(/^200/, T0(8)) ?? T0(8) + 2) - 0.1, T0(9));
    show(lblBottle, t, T0(12) + 1.0, T0(13)); show(lbl20, t, (at(/^20$/, T0(12)) ?? T0(12) + 2.5) - 0.1, T0(13));
    show(lblZhu, t, (at(/^julu|zhu/i, T0(14)) ?? T1(14) - 1) - 0.4, T0(15));
    show(coo, t, splashT + 0.3, T0(17));
    show(lblHa, t, (at(/^670/, T0(18)) ?? T0(18) + 3) - 0.15, T0(19));
    show(title, t, T0(19) + 0.6, 1e9, 0.5); show(sub, t, T0(19) + 1.2, 1e9);
  });

  // ======================= camera =======================
  dir.follow(0, (t, u) => {
    const z = lerp(-330, 300, u);
    return { pos: [-29 + 2 * Math.sin(u * 7), 3.0 + 1.5 * u + 0.4 * Math.sin(u * 13), z], look: [lerp(-22, 30, sst((u - 0.6) / 0.4)), lerp(0.5, -1, u), z + 50] };
  });
  dir.add({ t0: T0(1), from: { pos: [40, 9, -52], look: [6, 0, -82] }, to: { pos: [-26, 6, -60], look: [-6, 0, -84] }, drift: 0.35 })
    .add({ t0: T0(2), from: { pos: [44, 16, -170], look: [0, 0, -105] }, to: { pos: [10, 6, -96], look: [-4, 2, -84] }, ease: ease.linear, drift: 0.5 })
    .add({ t0: T0(4), from: { pos: [-27, 5, -58], look: [0, -1, -8] }, to: { pos: [17, 8, -30], look: [2, -1, 40] }, ease: k => 0.6 * k + 0.4 * (1 - Math.pow(1 - k, 2)), drift: 0.5, push: 0.08 })
    .add({ t0: T0(6), orbit: { center: [0, -1, -6], radius: 42, radius2: 26, height: 12, height2: 7, a0: 2.55, a1: 3.75, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [22, 5, 20], look: [70, 1, 50] }, to: { pos: [26, 6, 110], look: [80, 1, 130] }, drift: 0.2 })
    .add({ t0: T0(8), from: { pos: [-60, 16, 92], look: [2, -1, 132] }, to: { pos: [-38, 10, 178], look: [0, -1, 146] }, drift: 0.3 })
    .add({ t0: T0(9), from: { pos: [-17, 2.2, 124], look: [6, -0.5, 142] }, to: { pos: [-15, 3.2, 156], look: [6, -0.5, 146] }, drift: 0.1, push: 0.05 })
    .add({ t0: T0(10), from: { pos: [18, 0.5, 140], look: [17, 3, 225] }, to: { pos: [19, 30, 168], look: [17, 14, 245] }, ease: ease.inOut, drift: 0.05, push: 0 })
    .add({ t0: T0(11), from: { pos: [31, 33, 221], look: [16, 23, 246] }, to: { pos: [27, 30.5, 226], look: [16, 20, 248] }, drift: 0.25 });
  dir.follow(T0(12), (t, u) => {
    const z = lerp(196, 330, sst(u * 1.05)), y = lerp(9, 4, clamp(u * 2)) + 26 * sst((u - 0.55) / 0.45);
    return { pos: [17, y, z], look: [17 + 25 * sst((u - 0.5) / 0.5), lerp(3, -2, u), z + 55] };
  });
  dir.follow(T0(13), (t, u) => {
    const a = sst(u * 1.3);
    const pos = [lerp(-2, -40, a), lerp(6, 4.2, a), lerp(-10, 58, a)];
    const look = [lerp(0, -48, sst(u * 1.6)), lerp(0, 1, a), lerp(60, 44, a)];
    return { pos: [pos[0] - 4 * sst((u - 0.6) / 0.4), pos[1], pos[2] + 3 * sst((u - 0.6) / 0.4)], look };
  });
  dir.add({ t0: T0(15), from: { pos: [-16, 4.5, SWZ + 14], look: [-1, 1.5, SWZ] }, to: { pos: [-12, 3.2, SWZ - 9], look: [-1, 1.5, SWZ] }, drift: 0.1, push: 0.05 })
    .add({ t0: T0(16), from: { pos: [-50, 3.4, WS.z + 12], look: [-47, 1, WS.z] }, to: { pos: [-31, 2.4, WS.z + 11], look: [-31, -0.5, WS.z + 1] }, drift: 0.25, push: 0.05 })
    .add({ t0: T0(17), from: { pos: [27, -1.8, 128], look: [14, -3.2, 158] }, to: { pos: [27, -1.0, 178], look: [10, -3, 200] }, drift: 0.35 })
    .add({ t0: T0(18), orbit: { center: [120, 0, 420], radius: 120, radius2: 80, height: 48, height2: 26, a0: -0.7, a1: 0.6, lookY: 0 }, push: 0, drift: 0 })
    .add({ t0: T0(19), from: { pos: [-70, 46, -110], look: [0, 0, 30] }, to: { pos: [9, 4.5, -30], look: [0, 1.4, -18] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(7) + 0.1, T0(13), at(/^256/), at(/^60/, T0(6)), at(/^40/, T0(6)), at(/^200/, T0(8)), at(/^20$/, T0(12)), at(/^2$/, T0(18)), at(/^670/, T0(18)), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^256/), T0(5) + 1.2, at(/^60/, T0(6)), Tflood6, T0(8) + 0.5, at(/^200/, T0(8)), T0(12) + 1.0, at(/^20$/, T0(12)), T1(14) - 1, splashT + 0.3, at(/^670/, T0(18)), T0(19) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.0, type: 'thud' }, { t: T0(3) + D(3) * 0.62, type: 'ding' }, { t: T0(7) + 1.4, type: 'ding' }, { t: T0(11) + 2.8, type: 'thud' }, { t: T0(11) + 4.4, type: 'thud' }, { t: T0(12) + 0.3, type: 'thud' }, { t: splashT, type: 'thud' });

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: warn if static terrain blocks a shot's look line
  const occ = []; [...landBlocks, ridge].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => {
    if (s.fn || s.orbit) return;
    for (const k of [0, 0.5, 1]) {
      const p = s.from.pos.map((v, j) => lerp(v, s.to.pos[j], k)), l = s.from.look.map((v, j) => lerp(v, s.to.look[j], k));
      if (!kit.isClear(occ, p, l, 2)) console.error(`dujiangyan: shot ${i} (t0 ${s.t0.toFixed(1)}) blocked at k=${k}`);
    }
  });
  console.error(`dujiangyan: ${NB} baskets, ${fields.length} fields, ${trees.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

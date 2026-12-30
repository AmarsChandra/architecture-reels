// Pixel Building (Carlton, Melbourne): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Building |x| < HW, |z| < HD, four storeys of FH, roof deck at RT. The sunny (north) facade faces +z, toward the street.
// The sun-angle diagram (S5-S8) is a separate one-storey section model at x = DX, seen side-on from -x.
import { HW, HD, FH, NF, ROOF, FOFF, STREETZ0, STREETZ1, DX, sm, withFollow, placeHud, boxes, trees, tram, TREE_TOP, TREE_R } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const DUR = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 320; scene.fog.far = 1500;
  camera.far = 4000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 600 }); sun.shadow.camera.updateProjectionMatrix();
  const RT = ROOF + 0.2;                                   // roof deck
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- word times ----------------
  const wPower = at(/^power/i) ?? 2.4, wWater = at(/^water/i, wPower) ?? 3.4;
  const wGlass = at(/^glass/i, T0(1)) ?? T0(1) + 1.2, wPanels = at(/^panels/i, T0(1)) ?? T0(1) + 2.2;
  const wOven = at(/^oven/i, T0(2)) ?? T0(2) + 3.2, wSummer2 = at(/^summer/i, T0(2)) ?? T0(2) + 1.6;
  const wFour = at(/^(four|4)/i, T0(3)) ?? T0(3) + 1.6, wFins = at(/^fins/i, T0(3)) ?? T0(3) + 3.6;
  const wSpot = at(/^spot/i, T0(4)) ?? T0(4) + 2.5;
  const wHigh = at(/^high/i, T0(5)) ?? T0(5) + 1.0, wGlass5 = at(/^glass/i, T0(5)) ?? T0(5) + 3.6;
  const wLow = at(/^low/i, T0(6)) ?? T0(6) + 1.0, wDesks = at(/^desks/i, T0(6)) ?? T0(6) + 3.2;
  const wGloomy = at(/^gloomy/i, T0(7)) ?? T0(7) + 1.6, wLights = at(/^lights/i, T0(7)) ?? T0(7) + 2.6;
  const wBounce = at(/^bounce/i, T0(8)) ?? T0(8) + 0.8, wBlinds = at(/^blinds/i, T0(8)) ?? T0(8) + 3.6;
  const wStation = at(/^station/i, T0(9)) ?? T0(9) + 2.4;
  const wThree = at(/^(three|3)/i, T0(10)) ?? T0(10) + 0.1, wSolar = at(/^solar/i, T0(10)) ?? T0(10) + 3.2;
  const wGrass = at(/^grasses/i, T0(11)) ?? T0(11) + 2.6, wFilter = at(/^filter/i, T0(11)) ?? T0(11) + 3.4;
  const wTanks = at(/^tanks/i, T0(12)) ?? T0(12) + 1.0, wDrink = at(/^drink/i, T0(12)) ?? T0(12) + 2.9;
  const wOne = at(/^(one|1)/i, T0(13)) ?? T0(13) + 2.4, wSix = at(/^(six|6)/i, T0(13)) ?? T0(13) + 3.2;
  const wGas = at(/^gas/i, T0(14)) ?? T0(14) + 2.0, wShowers = at(/^showers/i, T0(14)) ?? T0(14) + 2.8;
  const wGreen = at(/^green/i, T0(15)) ?? T0(15) + 2.3, wScreen = at(/^screen/i, T0(15)) ?? T0(15) + 3.6, wBeak = at(/^beak/i, T0(15)) ?? T0(15) + 5.2;
  const w2010 = at(/^(two|2010)/i, T0(16)) ?? T0(16) + 1.6, wPoints = at(/^points/i, T0(16)) ?? T0(16) + 5.2;
  const wHundred = at(/^hundred/i, T0(17)) ?? T0(17) + 0.8, wFive = at(/^(five|5)/i, T0(17)) ?? T0(17) + 1.6;

  // ---------------- materials ----------------
  const concM = kit.mat(0xd9d4cb, { roughness: 0.92 });
  const concD = kit.mat(0xb9b2a6, { roughness: 0.95 });
  const glassM = kit.mat(0x3f5f78, { roughness: 0.18, metalness: 0.35 });
  const steelM = kit.mat(0x5b6670, { roughness: 0.5, metalness: 0.4 });
  const roadM = kit.mat(0x4a4d52, { roughness: 0.95 });
  const paveM = kit.mat(0xd8cdb8, { roughness: 0.95 });
  const grassM = kit.mat(0x8cc06a, { roughness: 0.95 });
  const reedM = kit.mat(0x6aa84f, { roughness: 0.9 });
  const PIX = [0xf2c230, 0xe8452c, 0xf07a1e, 0xe5458f, 0x2f9bd6, 0x37b34a, 0x55c6c0, 0x9b6fd1, 0xf2c230, 0xe5458f];

  const canvasTex = (draw, rep) => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep, rep); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; };
  const lawnTex = canvasTex(g => { const r = rng(71); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#93c86f' : '#a6d681'; g.fillRect(k * 32, 0, 32, 256); }
    for (let n = 0; n < 900; n++) { g.fillStyle = r() > 0.5 ? 'rgba(70,120,50,0.5)' : 'rgba(220,240,170,0.5)'; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3); } }, 18);
  const paveTex = canvasTex(g => { const r = rng(72); g.fillStyle = '#d6cbb6'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 64) { g.fillStyle = ['#cfc3ac', '#ddd2bd', '#c8bca5', '#e2d8c4'][Math.floor(r() * 4)]; g.fillRect(x + ((y / 32) % 2) * 32 + 2, y + 2, 60, 28); } }, 6);
  // ---------------- ground, street, plaza ----------------
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), kit.mat(0xcfc6b2, { roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = -0.02; g.receiveShadow = true; scene.add(g); }
  const flat = (w, d, x, z, m, y = 0.01) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
  flat(900, STREETZ1 - STREETZ0, 0, (STREETZ0 + STREETZ1) / 2, roadM);
  flat(900, 3.2, 0, STREETZ0 - 1.6, paveM, 0.06); flat(900, 3.2, 0, STREETZ1 + 1.6, paveM, 0.06);
  flat(30, 7.5, 0, 10.2, new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 }), 0.04);
  { const lines = []; for (let x = -450; x < 450; x += 7) lines.push([x, 0.03, (STREETZ0 + STREETZ1) / 2, 3, 0.02, 0.18]); boxes(scene, lines, kit.mat(0xf2f0e8), false);
    const rails = []; for (const z of [22, 26]) for (const d of [-0.72, 0.72]) rails.push([0, 0.04, z + d, 900, 0.04, 0.1]); boxes(scene, rails, kit.mat(0x9aa0a6, { metalness: 0.5 }), false);
    const kerb = []; for (const z of [STREETZ0, STREETZ1]) kerb.push([0, 0.08, z, 900, 0.16, 0.3]); boxes(scene, kerb, concD, false); }
  // tram wires and poles
  const lampXs = []; for (let x = -192; x <= 192; x += 16) lampXs.push(x);
  { const pl = []; for (const x of lampXs) { pl.push([x, 3.3, STREETZ0 - 0.4, 0.22, 6.6, 0.22]); pl.push([x, 3.3, STREETZ1 + 0.4, 0.22, 6.6, 0.22]); } boxes(scene, pl, steelM);
    const arm = []; for (const x of lampXs) arm.push([x, 6.4, (STREETZ0 + STREETZ1) / 2, 0.08, 0.08, STREETZ1 - STREETZ0 + 0.8]); boxes(scene, arm, steelM, false);
    const wire = []; for (const z of [22, 26]) wire.push([0, 4.75, z, 900, 0.05, 0.05]); boxes(scene, wire, kit.mat(0x333333), false);
    const lamp = []; for (const x of lampXs) lamp.push([x, 6.5, STREETZ0 + 0.5, 0.5, 0.18, 1.4]); boxes(scene, lamp, kit.mat(0xeeeeee), false); }

  // ---------------- neighbours ----------------
  const solids = [];                                       // [x0,x1,y1,z0,z1] camera-forbidden boxes
  const nb = rng(5), neighMats = [0xe9e2d0, 0xc98a6a, 0xd7b98a, 0x9fb4c8, 0xb5523b, 0xe6e0d6, 0x8fa39a].map(c => kit.mat(c));
  const winM = kit.mat(0x3b4a58, { roughness: 0.3 }), awnM = [0x2f6fae, 0xd9534a, 0x3d7a4a, 0x333333].map(c => kit.mat(c));
  const shopRow = (x0, x1, zf, dirZ, seed) => { const r = rng(seed); let x = x0;
    while (x < x1 - 5) { const w = Math.min(7 + r() * 7, x1 - x), h = 6 + r() * 12, d = 12; const cx = x + w / 2, cz = zf - dirZ * d / 2;
      kit.box(scene, [w - 0.3, h, d], 0, [cx, 0, cz], { material: neighMats[Math.floor(r() * neighMats.length)] });
      const fz = zf + dirZ * 0.02; const wl = [];
      for (let y = 3.6; y < h - 1; y += 3.2) for (let k = -w / 2 + 1.2; k < w / 2 - 1; k += 1.8) wl.push([cx + k + 0.45, y + 0.8, fz, 0.9, 1.5, 0.12]);
      wl.push([cx, 1.3, fz, w - 1.6, 2.2, 0.12]); boxes(scene, wl, winM, false);
      const aw = kit.box(scene, [w - 1, 0.18, 1.4], 0, [cx, 2.7, zf + dirZ * 0.7], { material: awnM[Math.floor(r() * 4)] }); aw.rotation.x = -dirZ * 0.18;
      solids.push([x, x + w, h + 0.6, Math.min(zf, zf - dirZ * d) - 0.5, Math.max(zf, zf - dirZ * d) + 0.5 + 1.4]);
      x += w; } };
  shopRow(-170, -14, 13, 1, 11); shopRow(28, 170, 13, 1, 12); shopRow(-170, 170, 35, -1, 13);
  kit.city(scene, [-260, -260, 230, -16], { seed: 5, minH: 8, maxH: 40, cell: 22, fill: 0.6 });
  kit.city(scene, [-260, 50, 230, 300], { seed: 6, minH: 8, maxH: 40, cell: 22, fill: 0.6 });
  solids.push([-260, 230, 41, -262, -15], [-260, 230, 41, 49, 302]);
  // a few towers on the skyline
  for (const [x, z, h] of [[-120, -150, 90], [-60, -210, 120], [40, -180, 100], [110, -130, 75]]) { kit.box(scene, [18, h, 18], 0, [x, 0, z], { material: kit.mat(0xb9c4cf) }); }
  // clouds
  { const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 30; n++) { const a = cr() * 6.28, d = 600 + cr() * 600, gg = new THREE.Group(); gg.position.set(Math.cos(a) * d, 120 + cr() * 160, Math.sin(a) * d); scene.add(gg);
      for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(20 + cr() * 22, 0), cm); m.position.set((k - 2) * 26 + cr() * 10, cr() * 10, cr() * 20); m.scale.y = 0.55; gg.add(m); } gg.lookAt(0, gg.position.y, 0); } }

  // ---------------- the empty lot (S0) ----------------
  const lot = new THREE.Group(); scene.add(lot);
  { kit.box(lot, [19, 0.12, 14], 0xa98d6a, [0, 0, 0]); const fz = []; for (let x = -9.6; x <= 9.6; x += 2.4) fz.push([x, 0.9, 7.4, 0.08, 1.8, 0.08]); boxes(lot, fz, steelM, false);
    kit.box(lot, [19.4, 0.05, 0.05], 0x777777, [0, 1.7, 7.4]); kit.box(lot, [19.4, 0.05, 0.05], 0x777777, [0, 0.4, 7.4]); }

  // ---------------- the building ----------------
  const bld = new THREE.Group(); scene.add(bld);
  const floors = [];
  for (let k = 0; k <= NF; k++) { const s = kit.box(bld, [2 * HW + 0.5, 0.4, 2 * HD + 0.5], 0, [0, k * FH - 0.2, 0], { material: concM }); floors.push({ m: s, k, slab: true }); }
  for (let k = 0; k < NF; k++) { const gl = kit.box(bld, [2 * HW - 0.4, FH - 0.4, 2 * HD - 0.4], 0, [0, k * FH + 0.2, 0], { material: glassM }); floors.push({ m: gl, k, slab: false });
    // window mullions on the glass
    const mu = []; for (let x = -HW + 0.6; x < HW; x += 1.2) mu.push([x, k * FH + FH / 2, HD - 0.18, 0.08, FH - 0.4, 0.06]);
    for (let z = -HD + 0.6; z < HD; z += 1.2) { mu.push([HW - 0.18, k * FH + FH / 2, z, 0.06, FH - 0.4, 0.08]); mu.push([-HW + 0.18, k * FH + FH / 2, z, 0.06, FH - 0.4, 0.08]); }
    const mi = boxes(bld, mu, kit.mat(0x2b3a46), false); floors.push({ m: mi, k, slab: false }); }
  // pixel frame: posts and rails on all faces
  { const fr = []; for (let x = -HW; x <= HW + 0.01; x += 1.2) { fr.push([x, ROOF / 2, HD + FOFF, 0.1, ROOF, 0.1]); fr.push([x, ROOF / 2, -HD - FOFF, 0.1, ROOF, 0.1]); }
    for (let z = -HD; z <= HD + 0.01; z += 1.3) { fr.push([HW + FOFF, ROOF / 2, z, 0.1, ROOF, 0.1]); fr.push([-HW - FOFF, ROOF / 2, z, 0.1, ROOF, 0.1]); }
    for (let k = 1; k <= NF; k++) { fr.push([0, k * FH - 0.05, HD + FOFF, 2 * HW + 1.6, 0.1, 0.1], [0, k * FH - 0.05, -HD - FOFF, 2 * HW + 1.6, 0.1, 0.1], [HW + FOFF, k * FH - 0.05, 0, 0.1, 0.1, 2 * HD + 1.6], [-HW - FOFF, k * FH - 0.05, 0, 0.1, 0.1, 2 * HD + 1.6]); }
    floors.push({ m: boxes(bld, fr, steelM), k: NF, slab: false }); }
  // reed planters on every slab edge (north and east)
  { const pl = [], rd = [], rr = rng(31);
    for (let k = 1; k <= NF; k++) { pl.push([0, k * FH + 0.15, HD + 0.45, 2 * HW, 0.3, 0.5], [HW + 0.45, k * FH + 0.15, 0, 0.5, 0.3, 2 * HD]);
      for (let x = -HW + 0.2; x < HW; x += 0.35) rd.push([x + rr() * 0.1, k * FH + 0.5, HD + 0.45 + (rr() - 0.5) * 0.25, 0.06, 0.45 + rr() * 0.35, 0.06]);
      for (let z = -HD + 0.2; z < HD; z += 0.35) rd.push([HW + 0.45 + (rr() - 0.5) * 0.25, k * FH + 0.5, z, 0.06, 0.45 + rr() * 0.35, 0.06]); }
    floors.push({ m: boxes(bld, pl, concD, false), k: NF, slab: false }, { m: boxes(bld, rd, reedM, false), k: NF, slab: false }); }
  // entrance canopy
  kit.box(bld, [5, 0.25, 2.2], 0x333333, [-3, 3.0, HD + 1.1]);
  // parapet
  { const pp = []; pp.push([0, RT + 0.5, HD - 0.1, 2 * HW + 0.5, 1.0, 0.2], [0, RT + 0.5, -HD + 0.1, 2 * HW + 0.5, 1.0, 0.2], [HW - 0.1, RT + 0.5, 0, 0.2, 1.0, 2 * HD], [-HW + 0.1, RT + 0.5, 0, 0.2, 1.0, 2 * HD]); boxes(bld, pp, kit.mat(0x8e959c), true); }

  // ---------------- the pixel fins (instanced, per-instance colour) ----------------
  const faces = [
    { o: V3(0, 0, HD + FOFF), t: V3(1, 0, 0), n: V3(0, 0, 1), half: HW, step: 1.2, seed: 1, k0: 0 },
    { o: V3(HW + FOFF, 0, 0), t: V3(0, 0, -1), n: V3(1, 0, 0), half: HD, step: 1.3, seed: 2, k0: 1 },
    { o: V3(-HW - FOFF, 0, 0), t: V3(0, 0, 1), n: V3(-1, 0, 0), half: HD, step: 1.3, seed: 3, k0: 3 },
    { o: V3(0, 0, -HD - FOFF), t: V3(-1, 0, 0), n: V3(0, 0, -1), half: HW, step: 1.2, seed: 4, k0: 2 },
  ];
  const fins = [];
  for (const f of faces) {
    const r = rng(f.seed * 17), qFace = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.t, V3(0, 1, 0), f.n));
    for (let s = -f.half + f.step / 2; s < f.half; s += f.step) for (let k = 0; k < NF; k++) {
      const pick = r(); if (k === 0 && pick > 0.55) continue;
      let type, size, y, ang;
      if (pick < 0.42) { type = 'fin'; const h = 1.0 + r() * (FH - 1.3); size = [0.12, h, 0.7 + r() * 0.5]; y = k * FH + 0.3 + h / 2 + r() * (FH - 0.5 - h); ang = (r() > 0.5 ? 1 : -1) * (0.2 + r() * 0.55); }
      else if (pick < 0.78) { type = 'blade'; size = [f.step - 0.12, 0.1, 0.6 + r() * 0.5]; y = k * FH + 0.6 + r() * (FH - 1.0); ang = 0.1 + r() * 0.45; }
      else if (pick < 0.93) { type = 'flat'; const hh = 0.6 + r() * 1.4; size = [f.step - 0.15, hh, 0.07]; y = k * FH + 0.3 + hh / 2 + r() * (FH - 0.6 - hh); ang = (r() - 0.5) * 0.5; }
      else continue;
      const pos = f.o.clone().addScaledVector(f.t, s).setY(y);
      const col = PIX[Math.floor(r() * PIX.length)];
      fins.push({ pos, qFace, type, size, ang, col, s, k, face: f, delay: ((s + f.half) / (2 * f.half)) * 0.55 + k * 0.12 + f.k0 * 0.07, north: f.k0 === 0 });
    }
  }
  const finMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.15 });
  const finIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), finMat, fins.length); finIM.castShadow = true; finIM.receiveShadow = true; scene.add(finIM);
  { const c = new THREE.Color(); fins.forEach((f, i) => finIM.setColorAt(i, c.setHex(f.col))); }
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _S = new THREE.Vector3(), _E = new THREE.Euler();
  const tFinIn = T0(3) + 0.9;
  function finsAt(t) {
    finIM.visible = t >= tFinIn;
    if (!finIM.visible) return;
    const s4 = t >= T0(4) && t < T1(4) + 0.05; const xf = lerp(-HW - 3, HW + 3, prog(t, T0(4) + 0.15, T1(4) - T0(4) - 0.5, ease.linear));
    fins.forEach((f, i) => {
      const p = prog(t, tFinIn + f.delay * 2.4, 0.5, ease.back);
      let a = f.ang, sz = 1;
      if (s4 && f.north) { const k = 1 - sm(xf - 1.2, xf + 1.2, f.pos.x); a = f.ang * k; sz = 0.55 + 0.45 * k + 0.25 * Math.sin(Math.PI * clamp((xf - f.pos.x) / 2.4)); }
      if (f.type === 'fin') _E.set(0, a + (1 - p) * Math.PI, 0); else if (f.type === 'blade') _E.set(a + (1 - p) * Math.PI, 0, 0); else _E.set(0, a + (1 - p) * Math.PI, 0);
      _Q.copy(f.qFace).multiply(_q2.setFromEuler(_E));
      _S.set(f.size[0] * sz, f.size[1] * sz, f.size[2] * sz).multiplyScalar(Math.max(0.001, p));
      _M.compose(f.pos, _Q, _S); finIM.setMatrixAt(i, _M);
    });
    finIM.instanceMatrix.needsUpdate = true;
  }

  // ---------------- roof: green roof, solar rows, three turbines, gag screen ----------------
  const roofParts = [];
  const grass = new THREE.Group(); grass.position.set(-4.6, RT, 1.4); scene.add(grass); roofParts.push({ o: grass, d: 0.0 });
  { kit.box(grass, [8.2, 0.25, 9.0], 0, [0, 0, 0], { material: grassM }); const tf = [], gr = rng(41); for (let n = 0; n < 260; n++) tf.push([(gr() - 0.5) * 7.8, 0.4, (gr() - 0.5) * 8.6, 0.07, 0.3 + gr() * 0.35, 0.07]); boxes(grass, tf, kit.mat(0x6f9a4a), false);
    const fl = []; for (let n = 0; n < 40; n++) fl.push([(gr() - 0.5) * 7.6, 0.62, (gr() - 0.5) * 8.4, 0.14, 0.14, 0.14]); boxes(grass, fl, kit.mat(0xf2d04a), false); }
  const solarRows = [];
  for (let n = 0; n < 4; n++) { const g = new THREE.Group(); g.position.set(4.7, RT + 0.7, -4.2 + n * 2.6); scene.add(g); roofParts.push({ o: g, d: 0.25 + n * 0.1 });
    kit.box(g, [0.15, 0.7, 0.15], 0, [-2.6, -0.7, 0], { material: steelM }); kit.box(g, [0.15, 0.7, 0.15], 0, [2.6, -0.7, 0], { material: steelM });
    const pan = new THREE.Group(); g.add(pan); kit.box(pan, [7.0, 0.08, 1.7], 0, [0, 0, 0], { material: kit.mat(0x1f3550, { roughness: 0.25, metalness: 0.4 }) });
    const gl = []; for (let x = -3.3; x <= 3.3; x += 0.875) gl.push([x, 0.05, 0, 0.03, 0.02, 1.7]); gl.push([0, 0.05, 0, 7, 0.02, 0.03]); boxes(pan, gl, kit.mat(0xb8c7d6), false);
    solarRows.push(pan); }
  const TURB = [[-6.4, 5.4], [-1.2, 5.4], [4.0, 5.4]];
  const rotors = [];
  TURB.forEach(([x, z], n) => { const g = new THREE.Group(); g.position.set(x, RT, z); scene.add(g); roofParts.push({ o: g, d: 0.45 + n * 0.12 });
    kit.box(g, [0.22, 4.2, 0.22], 0, [0, 0, 0], { material: kit.mat(0x4a525c) });
    const rot = new THREE.Group(); rot.position.y = 5.6; g.add(rot);
    const bm = kit.mat(0x5d6d7e, { roughness: 0.4 });
    for (let b = 0; b < 3; b++) { const a = b * Math.PI * 2 / 3; for (let s = 0; s < 4; s++) { const y = -1.2 + s * 0.8, aa = a + s * 0.35; const bl = kit.box(rot, [0.12, 0.86, 0.55], 0, [Math.cos(aa) * 0.8, y, Math.sin(aa) * 0.8], { material: bm, center: true }); bl.rotation.y = -aa; } }
    kit.box(rot, [0.14, 3.4, 0.14], 0, [0, 0, 0], { material: kit.mat(0xcccccc), center: true });
    for (const y of [-1.55, 1.55]) for (let b = 0; b < 3; b++) { const a = b * Math.PI * 2 / 3; const sp = kit.box(rot, [0.85, 0.06, 0.06], 0, [Math.cos(a) * 0.42, y, Math.sin(a) * 0.42], { material: kit.mat(0xcccccc), center: true }); sp.rotation.y = -a; }
    rotors.push(rot); });
  // gag screen boards along the back roof edge (the green ones are the "green screen")
  const BOARDS = [[-7.8, 0xe5458f], [-6.6, 0x2f9bd6], [-5.4, 0x37b34a], [-4.2, 0x37b34a], [-3.0, 0x37b34a], [-1.8, 0xf2c230]];
  const screenG = new THREE.Group(); scene.add(screenG); roofParts.push({ o: screenG, d: 0.7 });
  for (const [x, c] of BOARDS) kit.box(screenG, [1.15, 2.7, 0.12], c, [x, RT + 0.15, -HD + 0.7]);
  kit.box(screenG, [7.4, 0.1, 0.1], 0, [-4.8, RT + 2.85, -HD + 0.62], { material: steelM });
  kit.box(screenG, [7.4, 0.06, 1.6], 0, [-4.8, RT + 0.03, -HD + 1.6], { material: kit.mat(0xb9b2a6) });
  // tripod camera for Gus's forecast
  const tripod = new THREE.Group(); tripod.position.set(-1.8, RT, -2.3); tripod.rotation.y = 0.55; scene.add(tripod); tripod.visible = false;
  { for (let k = 0; k < 3; k++) { const a = k * 2.09; kit.rod(tripod, [Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35], [0, 1.15, 0], 0.025, 0x333333); }
    kit.box(tripod, [0.32, 0.26, 0.42], 0x2b2b2b, [0, 1.12, 0]); const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10), kit.mat(0x111111)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.25, -0.3); tripod.add(lens); }
  const recLight = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), kit.mat(0xff3b30, { emissive: 0xff3b30, emissiveIntensity: 1.5 })); recLight.position.set(0.1, 1.42, 0); tripod.add(recLight);
  // weather props: a little sun and a cloud on sticks
  const wSun = new THREE.Group(); wSun.position.set(-7.0, RT + 2.3, -HD + 1.2); scene.add(wSun); wSun.visible = false;
  { const m = kit.mat(0xffd84a, { emissive: 0xffc23a, emissiveIntensity: 0.7 }); wSun.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), m));
    for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), m); const a = k * Math.PI / 4; c.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0); c.rotation.z = a - Math.PI / 2; wSun.add(c); } }
  const rainPipe = kit.mat(0x5b6670, { unique: true, emissive: 0x3ab0ff, emissiveIntensity: 0 });
  const pipeRun = [kit.box(scene, [0.22, 0.22, 4.4], 0, [-8.75, RT + 0.15, -1.2], { material: rainPipe }), kit.box(scene, [0.22, RT, 0.22], 0, [-HW - FOFF - 0.35, 0, -3.4], { material: rainPipe })];
  pipeRun[0].visible = false; pipeRun[1].visible = false;

  // ---------------- yard: rain tank, toilet jugs, digester, heater ----------------
  const yard = new THREE.Group(); scene.add(yard);
  { const yt = paveTex.clone(); yt.needsUpdate = true; yt.repeat.set(4, 4); flat(13, 13, 18, 0.5, new THREE.MeshStandardMaterial({ map: yt, roughness: 0.95 }), 0.03); }
  const TK = [15.6, -3.0], TKR = 1.8, TKH = 4.4;
  const tankShell = new THREE.Mesh(new THREE.CylinderGeometry(TKR, TKR, TKH, 22, 1, true), kit.mat(0xdfe8ee, { unique: true, transparent: true, opacity: 0.35 })); tankShell.position.set(TK[0], TKH / 2, TK[1]); tankShell.material.depthWrite = false; yard.add(tankShell);
  const tankRings = []; for (const y of [0.05, 1.5, 3.0, TKH]) { const r = new THREE.Mesh(new THREE.TorusGeometry(TKR + 0.02, 0.07, 6, 24), steelM); r.rotation.x = Math.PI / 2; r.position.set(TK[0], y, TK[1]); yard.add(r); tankRings.push(r); }
  const tankLid = new THREE.Mesh(new THREE.ConeGeometry(TKR + 0.15, 0.6, 22), kit.mat(0x8e959c)); tankLid.position.set(TK[0], TKH + 0.3, TK[1]); yard.add(tankLid);
  const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(TKR - 0.08, TKR - 0.08, 1, 22).translate(0, 0.5, 0), kit.mat(0x3f9fd6, { emissive: 0x1f6f9f, emissiveIntensity: 0.3 })); tankWater.position.set(TK[0], 0.06, TK[1]); yard.add(tankWater);
  const filt = new THREE.Group(); filt.position.set(TK[0] + 2.6, 0, TK[1] + 1.2); yard.add(filt); for (let k = 0; k < 3; k++) kit.box(filt, [0.45, 1.6, 0.45], 0xe9e2d0, [k * 0.6 - 0.6, 0, 0]);
  kit.box(yard, [0.7, 0.85, 0.7], 0xb9b2a6, [TK[0], 0, TK[1] + 2.4]);
  kit.box(yard, [0.12, 0.12, 0.7], 0x8e959c, [TK[0], 1.2, TK[1] + TKR + 0.3], { center: true });
  const glassCup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.4, 14, 1, true), kit.mat(0xe8f6ff, { unique: true, transparent: true, opacity: 0.45 })); glassCup.position.set(TK[0], 1.05, TK[1] + 2.4); yard.add(glassCup);
  const cupWater = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1, 14).translate(0, 0.5, 0), kit.mat(0x5fb6e8, { emissive: 0x2f86b8, emissiveIntensity: 0.3 })); cupWater.position.set(TK[0], 0.87, TK[1] + 2.4); yard.add(cupWater);
  const tapDrops = []; for (let n = 0; n < 5; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), kit.mat(0x7fd0ff, { emissive: 0x3fa0e0, emissiveIntensity: 0.6 })); d.visible = false; yard.add(d); tapDrops.push(d); }
  // jugs: 6 L (big) vs 1 L (small), scaled up as props
  const jugM = kit.mat(0xe8f6ff, { unique: true, transparent: true, opacity: 0.35 }); jugM.depthWrite = false;
  const J6 = [20.4, -3.4], J1 = [22.6, -3.4];
  kit.box(yard, [4.4, 0.4, 2.2], 0xb9b2a6, [21.4, 0, -3.4]);
  kit.box(yard, [1.4, 2.6, 1.4], 0, [J6[0], 0.4, J6[1]], { material: jugM }); kit.box(yard, [0.75, 0.95, 0.75], 0, [J1[0], 0.4, J1[1]], { material: jugM });
  const jugW6 = kit.box(yard, [1.28, 1, 1.28], 0, [J6[0], 0.42, J6[1]], { material: kit.mat(0x3f9fd6, { emissive: 0x1f6f9f, emissiveIntensity: 0.3 }) });
  const jugW1 = kit.box(yard, [0.66, 1, 0.66], 0, [J1[0], 0.42, J1[1]], { material: kit.mat(0x3f9fd6, { emissive: 0x1f6f9f, emissiveIntensity: 0.3 }) });
  const jugBase = jugW6.position.y;
  // digester and heater
  const DG = [16.0, 3.8];
  const digShell = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 20, 1, true), kit.mat(0xd8dee2, { unique: true, transparent: true, opacity: 0.4 })); digShell.material.depthWrite = false; digShell.position.set(DG[0], 1.1, DG[1]); yard.add(digShell);
  const digDome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7d8a6a)); digDome.position.set(DG[0], 2.2, DG[1]); yard.add(digDome);
  const digSludge = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 1.6, 20), kit.mat(0x6b5a3a)); digSludge.position.set(DG[0], 0.85, DG[1]); yard.add(digSludge);
  const bubbles = []; for (let n = 0; n < 16; n++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09 + (n % 3) * 0.03, 8, 6), kit.mat(0xe6f2b0, { emissive: 0xc0d060, emissiveIntensity: 0.4 })); yard.add(b); bubbles.push(b); }
  const gasM = kit.mat(0x8e959c, { unique: true, emissive: 0xffa23a, emissiveIntensity: 0 });
  const HT = [21.6, 4.2];
  kit.box(yard, [0.22, 1.4, 0.22], 0, [DG[0], 3.2, DG[1]], { material: gasM });
  kit.box(yard, [HT[0] - DG[0], 0.22, 0.22], 0, [(DG[0] + HT[0]) / 2, 4.5, DG[1]], { material: gasM });
  kit.box(yard, [0.22, 0.22, HT[1] - DG[1] + 0.2], 0, [HT[0], 4.5, (DG[1] + HT[1]) / 2], { material: gasM });
  kit.box(yard, [0.22, 2.2, 0.22], 0, [HT[0], 2.4, HT[1]], { material: gasM });
  const heater = kit.box(yard, [1.4, 2.4, 1.0], 0, [HT[0], 0, HT[1]], { material: kit.mat(0xf2f0ea, { unique: true, emissive: 0xff5a2a, emissiveIntensity: 0 }) });
  kit.box(yard, [0.9, 0.3, 0.05], 0xd9534a, [HT[0], 1.6, HT[1] + 0.52]);
  kit.box(yard, [0.12, 2.8, 0.12], 0x8e959c, [HT[0] + 1.6, 0, HT[1]]); kit.box(yard, [0.7, 0.1, 0.1], 0x8e959c, [HT[0] + 1.3, 2.75, HT[1]]);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.08, 0.16, 12), kit.mat(0xcccccc)); head.position.set(HT[0] + 1.0, 2.7, HT[1]); yard.add(head);
  const steam = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7 })); m.visible = false; yard.add(m); steam.push(m); }
  const showerDrops = []; for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), kit.mat(0x9fd8ff)); m.visible = false; yard.add(m); showerDrops.push(m); }
  solids.push([13.6, 17.6, 5.2, -5.0, -1.0], [17.5, 19.3, 1.9, -2.3, -1.2], [15.0, 16.2, 1.4, -1.0, 0.0], [19.0, 23.8, 3.2, -4.7, -2.1],
    [14.3, 17.7, 3.9, 2.1, 5.5], [15.8, 21.9, 4.9, 3.5, 4.5], [20.7, 22.5, 2.7, 3.5, 4.9], [22.0, 23.5, 3.0, 3.7, 4.7]);

  // ---------------- ghost glass box (S1-S2) ----------------
  const ghostM = kit.mat(0xcfe8ff, { unique: true, transparent: true, opacity: 0.5, emissive: 0x9fc4ff, emissiveIntensity: 0.25, roughness: 0.15 }); ghostM.depthWrite = false;
  const ghosts = []; for (let k = 0; k < NF; k++) { const g = kit.box(scene, [2 * HW, FH - 0.1, 2 * HD], 0, [0, k * FH, 0], { material: ghostM }); g.renderOrder = 4; g.castShadow = false; g.visible = false; ghosts.push(g); }
  const ghostEdges = []; { const em = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }); for (let k = 0; k <= NF; k++) { const e = kit.box(scene, [2 * HW + 0.1, 0.12, 2 * HD + 0.1], 0, [0, k * FH - 0.06, 0], { material: em }); e.visible = false; ghostEdges.push(e); } }
  const ghostPanels = []; for (let n = 0; n < 3; n++) { const p = kit.box(scene, [3.2, 0.1, 1.8], 0, [0, 0, 0], { material: kit.mat(0x1f3550, { roughness: 0.25, metalness: 0.4 }), center: true }); p.rotation.x = 0.4; p.visible = false; ghostPanels.push(p); }
  // hot sun rays and shimmer for S2
  const rayM = kit.mat(0xffd84a, { emissive: 0xffb43a, emissiveIntensity: 1.0 });
  const hotRays = []; for (let n = 0; n < 7; n++) { const tx = -7 + n * 2.3, ty = 2 + (n % 3) * 4; const r = kit.rod(scene, [tx + 8, ty + 34, HD + 30], [tx, ty, HD + 0.05], 0.12, 0, { material: rayM }); r.visible = false; hotRays.push(r); }
  const shimmerM = kit.mat(0xffe2b0, { unique: true, transparent: true, opacity: 0.35, emissive: 0xffa040, emissiveIntensity: 0.4 }); shimmerM.depthWrite = false; shimmerM.side = THREE.DoubleSide;
  const shimmer = []; for (let n = 0; n < 8; n++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5, 6, 1), shimmerM); p.visible = false; scene.add(p); shimmer.push(p); }
  const thermo = new THREE.Group(); thermo.position.set(HW + 4.5, 0, HD + 2.5); scene.add(thermo); thermo.visible = false;
  { const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 9, 14), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.6 })); tube.position.y = 6; thermo.add(tube);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), kit.mat(0xe8452c, { emissive: 0xe8452c, emissiveIntensity: 0.4 })); bulb.position.y = 1.4; thermo.add(bulb);
    for (let k = 0; k < 6; k++) kit.box(thermo, [0.5, 0.08, 0.08], 0x333333, [-0.55, 3 + k * 1.4, 0]); }
  const merc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10).translate(0, 0.5, 0), kit.mat(0xe8452c, { emissive: 0xe8452c, emissiveIntensity: 0.4 })); merc.position.y = 1.8; thermo.add(merc);

  // ---------------- sun-angle section model (S5-S8), at x = DX ----------------
  const dg = new THREE.Group(); dg.position.set(DX, 0, 0); scene.add(dg);
  const roomFloor = kit.mat(0xcfc8b8, { unique: true }), roomWall = kit.mat(0xf2efe6, { unique: true }), roomCeil = kit.mat(0xe8e4da, { unique: true });
  const FL = 3.4, CE = 7.0;                                     // room floor and ceiling heights, glass at z = 0
  kit.box(dg, [8, 3.0, 9], 0, [0, 0, -3.5], { material: concD });                       // storey below (cut)
  { const bw = []; for (let z = -7; z <= 0; z += 1.4) bw.push([-3.98, 1.5, z - 0.6, 0.05, 1.8, 1.0]); boxes(dg, bw, glassM, false); }
  kit.box(dg, [8, 0.4, 9.5], 0, [0, 3.0, -2.25], { material: concM });                  // floor slab (extends to the planter)
  kit.box(dg, [8, 0.02, 7], 0, [0, FL, -3.5], { material: roomFloor });
  kit.box(dg, [8, 0.4, 9.5], 0, [0, CE, -2.25], { material: concM });                   // ceiling slab
  kit.box(dg, [8, 0.02, 7], 0, [0, CE - 0.02, -3.5], { material: roomCeil });
  kit.box(dg, [8, 2.4, 9], 0, [0, CE + 0.4, -3.5], { material: concD });                // storey above (cut)
  { const bw = []; for (let z = -7; z <= 0; z += 1.4) bw.push([-3.98, CE + 1.6, z - 0.6, 0.05, 1.6, 1.0]); boxes(dg, bw, glassM, false); }
  kit.box(dg, [8, CE - FL, 0.3], 0, [0, FL, -7.15], { material: roomWall });            // back wall
  kit.box(dg, [0.3, CE - FL, 7.3], 0, [4.0, FL, -3.5], { material: roomWall });         // far side wall
  const paneM = kit.mat(0xa8d8f0, { unique: true, transparent: true, opacity: 0.3, roughness: 0.05 }); paneM.depthWrite = false;
  kit.box(dg, [8, CE - FL, 0.06], 0, [0, FL, 0], { material: paneM });
  kit.box(dg, [8, 0.12, 0.14], 0x2b3a46, [0, CE - 0.12, 0]); kit.box(dg, [8, 0.12, 0.14], 0x2b3a46, [0, FL, 0]);
  // fins on the section: the big top blade (light shelf) and coloured side fins
  const BLY = 6.55, BLZ0 = 0.25, BLZ1 = 2.0;
  const blade = kit.box(dg, [8, 0.14, BLZ1 - BLZ0], 0xf2c230, [0, BLY - 0.07, (BLZ0 + BLZ1) / 2]); blade.rotation.x = 0.06;
  for (const [x, c, h] of [[3.6, 0xe5458f, 2.6]]) kit.box(dg, [0.12, h, 1.0], c, [x, CE - 0.3 - h, 0.9]);
  { const fr = []; for (const x of [-4, -1.2, 1.2, 4]) fr.push([x, (FL + CE) / 2, 0.85, 0.1, CE - FL + 0.4, 0.1]); boxes(dg, fr, steelM); }
  kit.box(dg, [8, 0.3, 0.6], 0, [0, FL, 2.0], { material: concD });
  { const rd = [], rr = rng(77); for (let x = -3.9; x < 4; x += 0.3) rd.push([x, FL + 0.55, 2.0 + (rr() - 0.5) * 0.3, 0.06, 0.5 + rr() * 0.3, 0.06]); boxes(dg, rd, reedM, false); }
  // desks, screens, people
  const deskTops = [], deskM = kit.mat(0xb88b5a, { unique: true, emissive: 0xffb040, emissiveIntensity: 0 });
  for (const [x, z] of [[-1.5, -2.6], [1.6, -2.6], [-1.5, -5.2], [1.6, -5.2]]) { const d = kit.box(dg, [1.8, 0.08, 0.9], 0, [x, FL + 0.74, z], { material: deskM }); deskTops.push(d);
    for (const sx of [-0.8, 0.8]) kit.box(dg, [0.06, 0.74, 0.8], 0x555b61, [x + sx, FL, z]);
    kit.box(dg, [0.7, 0.45, 0.05], 0x222831, [x, FL + 0.95, z - 0.3]); }
  const roomPeople = [kit.person(dg, [-1.5, FL, -1.8]), kit.person(dg, [1.6, FL, -4.4]), kit.person(dg, [0, FL, -3.9])];
  roomPeople[0].rotation.y = Math.PI; roomPeople[1].rotation.y = Math.PI;
  // ceiling lamps and their cones
  const lampM = kit.mat(0xfff6d0, { unique: true, emissive: 0xfff2b0, emissiveIntensity: 0 });
  const coneM = kit.mat(0xfff2b0, { unique: true, transparent: true, opacity: 0, emissive: 0xffe08a, emissiveIntensity: 0.5 }); coneM.depthWrite = false;
  const lampCones = [];
  for (const [x, z] of [[-1.5, -2.6], [1.6, -2.6], [-1.5, -5.2], [1.6, -5.2]]) { kit.box(dg, [1.2, 0.08, 0.3], 0, [x, CE - 0.12, z], { material: lampM });
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.0, CE - FL - 0.9, 16, 1, true), coneM); c.position.set(x, (CE + FL + 0.75) / 2, z); c.renderOrder = 3; dg.add(c); lampCones.push(c); }
  // sun, sun path, rays and photons
  const SP = V3(0, 5.6, 1.0), SR = 8.6;
  const sunM = kit.mat(0xffd84a, { emissive: 0xffc23a, emissiveIntensity: 1.0 });
  const dSun = new THREE.Group(); dg.add(dSun); dSun.visible = false;
  dSun.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), sunM));
  for (let k = 0; k < 10; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 6), sunM); const a = k * Math.PI / 5; c.position.set(0, Math.sin(a) * 1.08, Math.cos(a) * 1.08); c.rotation.x = a - Math.PI / 2; dSun.add(c); }
  const arcDots = []; for (let k = 0; k <= 16; k++) { const el = THREE.MathUtils.degToRad(18 + k * 4.4); const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 })); d.position.set(-0.3, SP.y + Math.sin(el) * SR, SP.z + Math.cos(el) * SR); d.visible = false; dg.add(d); arcDots.push(d); }
  const sunPos = el => V3(0, SP.y + Math.sin(el) * SR, SP.z + Math.cos(el) * SR);
  const EL_S = THREE.MathUtils.degToRad(72), EL_W = THREE.MathUtils.degToRad(27);
  const dirOf = el => V3(0, -Math.sin(el), -Math.cos(el));
  // summer: rays hit the top blade / planter; winter: rays pass under the blade onto the floor
  const mkRays = (el, targets, col) => { const d = dirOf(el), m = kit.mat(col, { emissive: col, emissiveIntensity: 1.0 });
    return targets.map(([x, y, z]) => { const b = V3(x, y, z), a = b.clone().addScaledVector(d, -(SR - 1.0)); const r = kit.rod(dg, a.toArray(), b.toArray(), 0.07, 0, { material: m }); r.visible = false;
      const ph = [0, 1, 2].map(() => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), m); p.visible = false; dg.add(p); return p; }); return { r, a, b, ph }; }); };
  const floorHit = (yg, x) => { const tn = Math.tan(EL_W); return [x, FL + 0.02, -(yg - FL) / tn]; };
  const sRays = mkRays(EL_S, [[-2.6, BLY + 0.02, 0.6], [-0.2, BLY + 0.06, 1.2], [2.2, BLY + 0.1, 1.8], [1.0, FL + 0.7, 2.1]], 0xffb43a);
  const wTargets = [[-2.4, 3.9], [0.0, 4.6], [2.4, 5.3]].map(([x, yg]) => { const [, , zf] = floorHit(yg, x); return [x, FL + 0.03, zf]; });
  const wRays = mkRays(EL_W, wTargets, 0xffe27a);
  const sparkM = kit.mat(0xffffff, { emissive: 0xffe08a, emissiveIntensity: 1.2 });
  const sparks = sRays.map(r => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), sparkM); s.position.copy(r.b); s.visible = false; dg.add(s); return s; });
  const patchM = kit.mat(0xffe9a0, { unique: true, transparent: true, opacity: 0.85, emissive: 0xffd870, emissiveIntensity: 0.8 }); patchM.depthWrite = false;
  const patches = wRays.map(r => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), patchM); p.rotation.x = -Math.PI / 2; p.position.copy(r.b).setY(FL + 0.04); p.visible = false; dg.add(p); return p; });
  // daylight bounce paths (S8): sky -> top of blade -> ceiling -> deep desk
  const bounceM = kit.mat(0xfff3b0, { emissive: 0xffe680, emissiveIntensity: 1.1 });
  const bounces = [[-2.2, 0.9, -3.6, -5.2], [0.4, 1.3, -2.8, -4.6], [2.6, 1.7, -4.4, -6.0]].map(([x, zb, zc, zd]) => {
    const p0 = V3(x, BLY + 0.08, zb), pS = p0.clone().addScaledVector(dirOf(THREE.MathUtils.degToRad(48)), -6.5), p1 = V3(x, CE - 0.04, zc), p2 = V3(x, FL + 0.8, zd);
    const segs = [[pS, p0], [p0, p1], [p1, p2]].map(([a, b]) => { const r = kit.rod(dg, a.toArray(), b.toArray(), 0.06, 0, { material: bounceM }); r.visible = false; return { r, a, b }; });
    const ph = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bounceM); m.visible = false; dg.add(m); return m; });
    return { segs, ph }; });
  solids.push([DX - 4.3, DX + 4.6, 9.9, -7.6, 2.6]);

  // ---------------- street life: trams, cars, people, trees ----------------
  const trams = [{ g: tram(kit, scene, 0x3f8f5a), z: 22, v: 9, x0: 140 }, { g: tram(kit, scene, 0xe8b23a), z: 26, v: -8, x0: -60 }, { g: tram(kit, scene, 0x3f8f5a), z: 22, v: 9, x0: -150 }];
  const tramX = (tr, t) => { const span = 420; let x = tr.x0 - tr.v * t; x = ((x + span / 2) % span + span) % span - span / 2; return x; };
  const cars = []; for (let n = 0; n < 22; n++) { const dirn = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0.02, dirn > 0 ? 19.2 : 28.8], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47][n % 7], dirn > 0 ? 0 : Math.PI); cars.push({ c, dirn, x0: n * 37.3 }); }
  const carX = (o, t) => { const span = 420; let x = o.x0 + o.dirn * 11 * t; x = ((x + span / 2) % span + span) % span - span / 2; return x; };
  const walkers = []; { const pr = rng(23); for (let n = 0; n < 46; n++) { const far = n % 3 === 0; let x0 = -170 + pr() * 340; if (!far && Math.abs(x0) < 30) x0 += x0 < 0 ? -32 : 32;
    const z = far ? STREETZ1 + 0.8 + pr() * 1.8 : 14.6 + pr() * 1.4; const p = kit.person(scene, [x0, 0.06, z]); walkers.push({ p, x0, z, v: (pr() > 0.5 ? 1 : -1) * (1.1 + pr() * 0.5), ph: pr() * 6 }); } }
  const plaza = []; for (const [x, z, ry] of [[6, 9.2, 0.4], [7.2, 10.4, -2.4], [10.5, 12.6, 1.2], [-11.5, 12.8, 2.0], [3.0, 12.2, 3.0], [13.0, 9.0, -1]]) { const p = kit.person(scene, [x, 0.06, z]); p.rotation.y = ry; plaza.push({ p, x, z }); }
  // planters/benches in the plaza (the ending bench is one of them)
  const EX = -4.0, EZ = 10.6, EY = 0.8;
  kit.box(scene, [2.6, EY, 1.0], 0, [EX, 0, EZ], { material: concM });
  for (const [x, z] of [[4.5, 11.5], [-12, 9.5], [12, 9.5]]) { kit.box(scene, [2.6, 0.7, 1.4], 0, [x, 0, z], { material: concD }); kit.box(scene, [2.4, 0.2, 1.2], 0, [x, 0.7, z], { material: grassM }); }
  solids.push([EX - 1.5, EX + 1.5, EY + 0.6, EZ - 0.7, EZ + 0.7]);
  const treeList = []; { const tr = rng(11);
    for (let x = -180; x < 180; x += 9) { if (tr() > 0.85) continue; treeList.push([x + tr() * 2, 0.06, STREETZ1 + 2.2, 0.75 + tr() * 0.25]); }
    treeList.push([-13.5, 0.06, 11.5, 0.8], [13.8, 0.06, 12.4, 0.8], [27, 0.06, -9, 0.9], [-16, 0.06, -10, 0.9]);
    // park trees around the section model
    for (let n = 0; n < 110; n++) { const a = tr() * 6.28, d = 16 + tr() * 50; const x = DX + 10 + Math.cos(a) * d, z = Math.sin(a) * d; if (x < DX + 8 && Math.abs(z) < 30) continue; treeList.push([x, 0, z, 0.9 + tr() * 0.4]); } }
  // the section model sits in a small park
  flat(140, 140, DX + 30, 0, new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 1 }), 0.02);
  { const fl = [], fr = rng(73); for (let n = 0; n < 700; n++) { const x = DX - 30 + fr() * 70, z = -35 + fr() * 70; if (x > DX - 5 && x < DX + 5 && z > -8 && z < 3) continue; fl.push([x, 0.15, z, 0.25, 0.3, 0.25]); } boxes(scene, fl, kit.mat(0xf2c230), false);
    const fl2 = []; for (let n = 0; n < 500; n++) { const x = DX - 30 + fr() * 70, z = -35 + fr() * 70; if (x > DX - 5 && x < DX + 5 && z > -8 && z < 3) continue; fl2.push([x, 0.2, z, 0.12, 0.4, 0.12]); } boxes(scene, fl2, kit.mat(0x4f8a3d), false); }

  // ---------------- Gus (S15) on the roof, and the ending Gus ----------------
  const GZ = -HD + 2.0, GY = RT + 0.06;
  const gusHop = t => prog(t, wGreen - 0.45, 0.8, ease.inOut), gusX = t => lerp(-6.6, -4.2, gusHop(t));
  const gus = kit.pigeon(scene, 0.85); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup);
  const keyed = gus.children.filter(c => c.isGroup || (c.isMesh && ((c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius > 0.1) || c.geometry.type === 'BoxGeometry')));
  const pointer = kit.rod(gus, [0.35, 0.95, -0.35], [0.9, 1.9, -0.9], 0.03, 0x8a5a2a);
  const pointerTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), kit.mat(0xffffff)); pointerTip.position.set(0.9, 1.9, -0.9); gus.add(pointerTip);
  const bubWhere = kit.bubble(scene, "Where'd I go?", [0, 0, 0], 0.9); bubWhere.visible = false;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup);
  const headParts = gusF.children.filter(c => c.isMesh && c.position.x > 0.45 && c.position.y > 0.9).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.85); bubNext.visible = false;
  const birds = []; for (let n = 0; n < 4; n++) { const bg = new THREE.Group(); scene.add(bg); const m = kit.mat(0x3a3f47); const bd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), m); bd.scale.set(1.6, 0.8, 0.8); bg.add(bd); for (const sd of [-1, 1]) { const w = kit.box(bg, [0.45, 0.05, 0.9], 0, [0, 0, sd * 0.5], { material: m, center: true }); w.userData.sd = sd; } bg.visible = false; birds.push({ g: bg, n }); }

  // ---------------- HUD labels ----------------
  const hudList = [];
  const TOP = 1.3, LOW = 0.78;
  const hud = (text, a, b, ny, h = 0.11, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('POWER', wPower - 0.1, T0(1), TOP, 0.12, { color: '#ffd84a' });
  hud('+ WATER', wWater - 0.1, T0(1), LOW, 0.12, { color: '#7fd0ff' });
  hud('GLASS BOX?', wGlass - 0.1, T0(2), TOP, 0.1);
  hud('OVEN!', wOven - 0.15, T0(3), TOP, 0.14, { color: '#ff7a3c' });
  hud('4 STOREYS', wFour - 0.1, T0(4), TOP, 0.11);
  hud('FINS', wFins - 0.1, T0(4), LOW, 0.11, { color: '#ffd84a' });
  hud('MADE TO FIT', wSpot - 0.6, T0(5), TOP, 0.1, { color: '#ffd84a' });
  hud('SUMMER', T0(5) + 0.3, T0(6), TOP, 0.12, { color: '#ffb43a' });
  hud('BLOCKED', wGlass5 - 0.5, T0(6), LOW, 0.11, { color: '#ff7a5c' });
  hud('WINTER', T0(6) + 0.3, T0(7), TOP, 0.12, { color: '#7fd0ff' });
  hud('LET IN', wDesks - 0.4, T0(7), LOW, 0.11, { color: '#ffd84a' });
  hud('LIGHTS ON?', wLights - 0.1, T0(8), TOP, 0.1, { color: '#ffd84a' });
  hud('NO BLINDS', wBlinds - 0.15, T0(9), TOP, 0.1);
  hud('POWER STATION', wStation - 0.4, T0(10), TOP, 0.085, { color: '#ffd84a' });
  hud('3 TURBINES', wThree - 0.05, T0(11), TOP, 0.1);
  hud('+ SOLAR', wSolar - 0.1, T0(11), LOW, 0.1, { color: '#ffd84a' });
  hud('FILTERED', wFilter - 0.1, T0(12), TOP, 0.1, { color: '#7fd0ff' });
  hud('DRINKABLE', wDrink - 0.2, T0(13), TOP, 0.1, { color: '#7fd0ff' });
  hud('1 L', wOne - 0.1, T0(14), TOP, 0.13, { color: '#7fe08a' });
  hud('NOT 6 L', wSix - 0.1, T0(14), LOW, 0.11, { color: '#ff7a5c' });
  hud('GAS', wGas - 0.1, T0(15), TOP, 0.12, { color: '#ffb43a' });
  hud('HOT SHOWERS', wShowers - 0.2, T0(15), LOW, 0.095, { color: '#ffd84a' });
  hud('2010', w2010 - 0.1, T0(17), TOP, 0.12);
  hud('105 POINTS', wPoints - 0.6, T0(17), LOW, 0.11, { color: '#7fe08a' });
  hud('100', wHundred - 0.1, T0(18), TOP, 0.13);
  hud('+ 5 BONUS', wFive - 0.1, T0(18), LOW, 0.11, { color: '#7fe08a' });
  hud('PIXEL BUILDING', T0(18) + 0.4, T0(19), TOP, 0.085);
  hud('Carlton, Melbourne', T0(18) + 0.9, T0(19), LOW + 0.18, 0.06);

  // ---------------- per-frame ----------------
  let dir = null;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const roomBase = { f: new THREE.Color(0xcfc8b8), w: new THREE.Color(0xf2efe6), c: new THREE.Color(0xe8e4da) }, dark = new THREE.Color(0x56606e);
  on(t => {
    const gold = prog(t, T0(16) + 0.3, 2.5);
    setGolden(gold);
    const inDiag = t >= T0(5) && t < T0(9);
    const st = sun.target.position; st.set(inDiag ? DX : 0, 0, 0);
    sun.position.set(st.x + 50 - 110 * gold, 150 - 95 * gold, st.z + 120 + 10 * gold);

    // lot / ghost / building
    lot.visible = t < T0(3) + 0.6;
    const ghostOn = t >= T0(1) && t < T0(3) + 0.6;
    ghosts.forEach((g, k) => { g.visible = ghostOn; if (!ghostOn) return; const p = prog(t, T0(1) + 0.1 + k * 0.28, 0.4, ease.back); g.scale.set(1, Math.max(0.01, p), 1); g.position.y = k * FH; });
    ghostEdges.forEach((e, k) => { e.visible = ghostOn && t >= T0(1) + 0.1 + Math.max(0, k - 1) * 0.28 + 0.3; });
    const heat = t >= T0(2) && t < T0(3) + 0.6 ? prog(t, T0(2) + 0.6, 2.2, ease.inOut) : 0;
    ghostM.color.setHex(0xcfe8ff).lerp(new THREE.Color(0xff9a50), heat); ghostM.emissive.setHex(0x9fc4ff).lerp(new THREE.Color(0xff5a1a), heat); ghostM.emissiveIntensity = 0.25 + 0.9 * heat * (0.85 + 0.15 * Math.sin(t * 9));
    ghostM.opacity = t < T0(3) ? 0.5 : 0.5 * (1 - prog(t, T0(3), 0.6));
    ghostPanels.forEach((p, n) => { p.visible = ghostOn && t >= wPanels - 0.5 && t < T0(3); if (!p.visible) return; const k = prog(t, wPanels - 0.5 + n * 0.15, 0.5, ease.out); p.position.set(-4.5 + n * 4.5, ROOF + 0.5 + 8 * (1 - k), -1 + n * 0.5); });
    hotRays.forEach((r, n) => { const k = t >= T0(2) && t < T0(3) ? prog(t, T0(2) + 0.2 + n * 0.12, 0.5, ease.out) : 0; kit.growRod(r, k); if (k > 0) r.scale.x = r.scale.z = 1 + 0.25 * Math.sin(t * 14 + n); });
    shimmer.forEach((p, n) => { p.visible = heat > 0.05 && t < T0(3); if (!p.visible) return; const u = (t * 0.6 + n / shimmer.length) % 1; p.position.set(-6 + (n % 4) * 4, 2 + u * 15, HD + 0.6 + (n % 2) * 0.4); p.material.opacity = 0.4 * Math.sin(u * Math.PI) * heat; const pa = p.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, 0.15 * Math.sin(pa.getX(i) * 3 + t * 8 + n)); pa.needsUpdate = true; });
    thermo.visible = t >= T0(2) + 0.3 && t < T0(3); if (thermo.visible) { kit.popScale(thermo, prog(t, T0(2) + 0.3, 0.4, ease.back)); merc.scale.y = 0.5 + 8 * prog(t, T0(2) + 0.6, wOven - T0(2) - 0.3, ease.inOut); }

    const built = t >= T0(3) + 0.05;
    bld.visible = built;
    floors.forEach(f => { const k = prog(t, T0(3) + 0.05 + f.k * 0.16, 0.35, ease.out); f.m.visible = built && k > 0.01; });
    finsAt(t);
    // roof parts pop in S9
    roofParts.forEach(rp => { const k = prog(t, T0(9) + 0.8 + rp.d * 2.2, 0.5, ease.back); rp.o.visible = k > 0.01; rp.o.scale.set(1, Math.max(0.01, k), 1); });
    rotors.forEach((r, n) => (r.rotation.y = t * (3.2 + n * 0.4)));
    solarRows.forEach((p, n) => (p.rotation.x = 0.35 + 0.25 * Math.sin(t * 0.5 + n * 0.3)));
    // rain on the green roof S11 handled below; pipes glow
    const rainOn = t >= T0(11) && t < T0(12) + 0.2;
    rainPipe.emissiveIntensity = t >= wFilter - 0.2 && t < T0(12) + 0.2 ? 0.6 + 0.4 * Math.sin(t * 9) : 0; pipeRun.forEach(p => (p.visible = t >= T0(11)));

    // yard
    tankWater.scale.y = Math.max(0.01, t < T0(12) ? 1.2 : lerp(1.2, TKH - 0.3, prog(t, T0(12) + 0.2, 2.2, ease.inOut)));
    cupWater.scale.y = Math.max(0.01, 0.34 * prog(t, wDrink - 0.6, 1.0, ease.out));
    tapDrops.forEach((d, n) => { d.visible = t >= wDrink - 0.8 && t < T0(13) + 1.5; if (!d.visible) return; const u = (t * 2.4 + n / 5) % 1; d.position.set(TK[0], 1.13 - u * 0.25, TK[1] + 2.4); });
    { const k6 = prog(t, wSix - 0.2, 1.4, ease.inOut), k1 = prog(t, wOne - 0.1, 0.9, ease.out); jugW6.scale.y = Math.max(0.01, 2.4 * (t < wSix - 0.2 ? 1 : 1 - k6 * 0.96)); jugW1.scale.y = Math.max(0.01, 0.85 * (t < T0(13) ? 1 : 1 - (k1 > 0 && k1 < 1 ? 0.6 * Math.sin(k1 * Math.PI) : 0))); jugW6.position.y = jugBase; jugW1.position.y = jugBase; }
    bubbles.forEach((b, n) => { const u = (t * 0.55 + n / bubbles.length) % 1; const a = n * 2.4; b.position.set(DG[0] + Math.cos(a) * 0.9 * (n % 4) / 3, 0.3 + u * 1.9, DG[1] + Math.sin(a) * 0.9 * (n % 4) / 3); b.visible = u < 0.95; });
    gasM.emissiveIntensity = t >= wGas - 0.3 && t < T0(15) + 0.2 ? 0.7 + 0.3 * Math.sin(t * 10) : 0;
    heater.material.emissiveIntensity = t >= wGas && t < T0(15) + 0.2 ? 0.35 * prog(t, wGas, 0.6) : 0;
    steam.forEach((m, n) => { m.visible = t >= wShowers - 0.6 && t < T0(15) + 0.2; if (!m.visible) return; const u = (t * 0.7 + n / steam.length) % 1; m.position.set(HT[0] + 1.0 + Math.sin(n * 3 + t) * 0.4 * u, 2.2 - u * 1.4 + u * u * 2.6, HT[1] + Math.cos(n * 2) * 0.4 * u); m.scale.setScalar(0.6 + u * 2.2); m.material.opacity = 0.7 * (1 - u); });
    showerDrops.forEach((m, n) => { m.visible = t >= wShowers - 0.6 && t < T0(15) + 0.2; if (!m.visible) return; const u = (t * 2.2 + n / showerDrops.length) % 1; m.position.set(HT[0] + 1.0 + Math.cos(n * 2.3) * 0.2 * (1 + u), 2.55 - u * 2.4, HT[1] + Math.sin(n * 2.3) * 0.2 * (1 + u)); });

    // section model S5-S8
    const dSumm = t >= T0(5) && t < T0(6), dWint = t >= T0(6) && t < T0(7), dGloom = t >= T0(7) && t < T0(8), dBounce = t >= T0(8) && t < T0(9);
    let el = EL_S;
    if (dSumm) el = lerp(THREE.MathUtils.degToRad(45), EL_S, prog(t, T0(5), 1.0, ease.out));
    if (dWint) el = lerp(EL_S, EL_W, prog(t, T0(6), 1.1, ease.inOut));
    dSun.visible = dSumm || dWint; dSun.position.copy(sunPos(el)); dSun.rotation.x = t * 0.8;
    arcDots.forEach(d => (d.visible = dSumm || dWint));
    const rayShow = (set, vis, t0) => set.forEach((r, n) => { const k = vis ? prog(t, t0 + n * 0.12, 0.55, ease.out) : 0; kit.growRod(r.r, k);
      r.ph.forEach((p, j) => { p.visible = k >= 1; if (!p.visible) return; const u = (t * 0.9 + j / 3 + n * 0.1) % 1; p.position.copy(r.a).lerp(r.b, u); }); });
    rayShow(sRays, dSumm, wHigh + 0.1);
    rayShow(wRays, dWint, Math.max(wLow, T0(6) + 1.1));
    sparks.forEach((s, n) => { const k = dSumm ? prog(t, wHigh + 0.75 + n * 0.12, 0.3, ease.back) : 0; s.visible = k > 0.01; if (s.visible) s.scale.setScalar(k * (0.8 + 0.3 * Math.sin(t * 16 + n))); });
    patches.forEach((p, n) => { const k = dWint ? prog(t, Math.max(wLow, T0(6) + 1.1) + 0.6 + n * 0.12, 0.5, ease.out) : 0; p.visible = k > 0.01; if (p.visible) p.scale.set(k, k * (1 + 0.6 * k), 1); });
    deskM.emissiveIntensity = dWint ? 0.45 * prog(t, wDesks - 0.4, 0.6) : (dBounce ? 0.3 * prog(t, wBounce + 1.6, 0.8) : 0);
    // room light: gloomy in S7, back to bright in S8
    const gloom = dGloom ? prog(t, T0(7) + 0.3, 0.8) : (dBounce ? 1 - prog(t, wBounce + 1.0, 1.0) : 0);
    roomFloor.color.copy(roomBase.f).lerp(dark, gloom * 0.75); roomWall.color.copy(roomBase.w).lerp(dark, gloom * 0.75); roomCeil.color.copy(roomBase.c).lerp(dark, gloom * 0.8);
    const lamps = dGloom ? prog(t, wGloomy + 0.2, 0.3) * (t > wLights - 0.3 ? 1 : 0.6 + 0.4 * (Math.sin(t * 30) > 0 ? 1 : 0)) : (dBounce ? 1 - prog(t, wBounce + 1.0, 0.4) : 0);
    lampM.emissiveIntensity = 1.4 * lamps; coneM.opacity = 0.3 * lamps; lampCones.forEach(c => (c.visible = lamps > 0.02));
    bounces.forEach((b, n) => { b.segs.forEach((s, j) => kit.growRod(s.r, dBounce ? prog(t, wBounce - 0.2 + n * 0.2 + j * 0.4, 0.45, ease.out) : 0));
      b.ph.forEach((p, j) => { p.visible = dBounce && t > wBounce + 1.2 + n * 0.2; if (!p.visible) return; const u = (t * 0.6 + j / 2 + n * 0.17) % 1, seg = b.segs[Math.min(2, Math.floor(u * 3))], f = u * 3 - Math.floor(u * 3); p.position.copy(seg.a).lerp(seg.b, f); }); });
    roomPeople[2].position.z = -3.9 + 1.8 * Math.sin(t * 0.7); roomPeople[2].position.x = 0.0 + 0.3 * Math.cos(t * 0.7); roomPeople[2].rotation.y = Math.cos(t * 0.7) > 0 ? 0 : Math.PI;
    roomPeople[0].position.y = FL + 0.02 * Math.sin(t * 3);

    // street life
    trams.forEach(tr => { tr.g.position.set(tramX(tr, t), 0.06, tr.z); });
    cars.forEach(o => { o.c.position.x = carX(o, t); });
    walkers.forEach(w => { const a = (t + w.ph * 3) * Math.abs(w.v) / 10, x = w.x0 + 10 * Math.sin(a), vx = Math.cos(a) * Math.sign(w.v); w.p.position.set(x, 0.06 + Math.abs(Math.sin(t * 6 + w.ph)) * 0.05, w.z); w.p.rotation.y = vx > 0 ? Math.PI / 2 : -Math.PI / 2; });
    plaza.forEach((o, n) => { o.p.position.y = 0.06 + Math.abs(Math.sin(t * 2 + n)) * 0.03; });

    if (dir) dir.apply(t);

    // ---------------- S15 Gus forecasts the weather in front of the green boards ----------------
    const gOn = t >= T0(15) - 0.05 && t < T0(16);
    gus.visible = gOn; tripod.visible = gOn || (t >= T0(9) + 2 && t < T0(16)); wSun.visible = tripod.visible;
    recLight.visible = Math.sin(t * 6) > 0;
    wSun.rotation.z = t * 0.6; wSun.position.y = RT + 2.3 + 0.08 * Math.sin(t * 2);
    if (gOn) {
      const hop = gusHop(t);
      const gx = gusX(t), gy = GY + Math.sin(hop * Math.PI) * 0.55;
      const face = -Math.PI / 2 + (hop > 0 && hop < 1 ? 0.6 : 0.45) + 0.1 * Math.sin(t * 2);
      gus.position.set(gx, gy, GZ); gus.rotation.set(0, face, 0);
      // pointer waves at the little sun
      const wave = 0.18 * Math.sin(t * 5);
      pointer.parent.updateMatrixWorld();
      pointer.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0.55, 0.95 + wave, -0.55).normalize()); pointerTip.position.copy(V3(0.35, 0.95, -0.35)).add(V3(0.55, 0.95 + wave, -0.55).normalize().multiplyScalar(pointer.userData.len));
      if (hop > 0 && hop < 1) { gus.userData.flap(t, true); gusWings.forEach(wg => wg.scale.set(1, 1, 1)); }
      else { gus.userData.flap(t, false); gusWings.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); }
      // keying: flicker, then everything but beak, eyes, feet and pointer vanishes
      const tk = wScreen - 0.1; let show = true;
      if (t >= tk && t < tk + 0.55) show = Math.floor((t - tk) / 0.09) % 2 === 1; else if (t >= tk + 0.55) show = false;
      keyed.forEach(c => (c.visible = show));
      // after vanishing, the beak and feet look around
      if (t >= tk + 0.55) gus.position.y = GY + Math.abs(Math.sin((t - tk) * 5)) * 0.12;
    }
    bubWhere.visible = false;
    if (gOn && t >= wBeak - 0.3) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubWhere.position.copy(gus.position).addScaledVector(cr, 0.35).add(V3(0, 1.55, 0)); pop(bubWhere, t, wBeak - 0.3); }

    // rain S11
    rainDrops.forEach((d, n) => { d.visible = rainOn; if (!rainOn) return; const u = (t * 1.3 + d.ph) % 1; d.position.set(d.x, RT + 0.3 + (1 - u) * 11, d.z); });
    splashes.forEach((s, n) => { s.visible = rainOn; if (!rainOn) return; const u = (t * 2.0 + n / splashes.length) % 1; s.position.set(s.userData.x, RT + 0.35, s.userData.z); s.scale.set(0.2 + u * 1.3, 1, 0.2 + u * 1.3); s.material.opacity = 0.7 * (1 - u); });
    soilDrops.forEach((d, n) => { d.visible = t >= wFilter - 0.3 && rainOn; if (!d.visible) return; const u = (t * 0.8 + n / soilDrops.length) % 1; const x = lerp(d.userData.x, -8.75, u), z = lerp(d.userData.z, -1.2, u); d.position.set(x, RT + 0.15, z); });

    // ---------------- ending Gus ----------------
    gusF.visible = t >= T0(19) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(19) - 0.05, 0.45, ease.out);
      gusF.position.set(EX, EY + lerp(1.4, 0, k), EZ);
      const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const bb = Math.max(0, Math.sin(t * 7)) * 0.12; headParts.forEach(o => (o.m.position.x = o.x0 + bb)); }
    }
    bubNext.visible = false;
    if (t >= T0(19) + 0.35) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(cr, 0.9).add(V3(0, 0.8, 0)); kit.popScale(bubNext, prog(t, T0(19) + 0.35, 0.45, ease.back)); }
    birds.forEach(({ g: bg, n }) => { bg.visible = t >= T0(19) - 0.1; if (!bg.visible) return; const tt = t - T0(19); bg.position.set(EX - 30 + tt * 5 + n * 4, 22 + (n % 3) * 2 + Math.sin(tt * 2 + n) * 0.4, -30 - n * 3); bg.rotation.y = 0.2; bg.children.forEach(c => { if (c.userData.sd) c.rotation.x = c.userData.sd * Math.sin(tt * 9 + n) * 0.6; }); });

    // HUD
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // rain drops (S11)
  const rainM = kit.mat(0x5fa8e8, { emissive: 0x3f88d8, emissiveIntensity: 0.6 });
  const rainDrops = []; { const rr = rng(61); for (let n = 0; n < 140; n++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.07), rainM); d.x = -8.4 + rr() * 8.0; d.z = -3.0 + rr() * 9.0; d.ph = rr(); d.visible = false; scene.add(d); rainDrops.push(d); } }
  const rainCloud = new THREE.Group(); rainCloud.position.set(-4.4, RT + 12.5, 1.4); scene.add(rainCloud); rainCloud.visible = false;
  { const cm = kit.mat(0x8a96a6, { roughness: 1 }); const cr = rng(64); for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + cr() * 1.4, 0), cm); m.position.set((k - 4) * 1.3, cr() * 0.8, (cr() - 0.5) * 4); m.scale.y = 0.6; rainCloud.add(m); } }
  on(t => { rainCloud.visible = t >= T0(11) && t < T0(12); if (rainCloud.visible) { kit.popScale(rainCloud, prog(t, T0(11), 0.5, ease.back)); rainCloud.position.x = -4.4 + 0.6 * Math.sin(t); } });
  const splashes = []; { const rr = rng(62); for (let n = 0; n < 24; n++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 4, 12), kit.mat(0xe8f8ff, { unique: true, transparent: true, opacity: 0.7 })); s.rotation.x = Math.PI / 2; s.userData.x = -8 + rr() * 7.2; s.userData.z = -2.6 + rr() * 8.2; s.visible = false; scene.add(s); splashes.push(s); } }
  const soilDrops = []; { const rr = rng(63); for (let n = 0; n < 14; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), kit.mat(0x4fc3ff, { emissive: 0x2fa3ef, emissiveIntensity: 0.8 })); d.userData.x = -7.5 + rr() * 6; d.userData.z = -2 + rr() * 7; d.visible = false; scene.add(d); soilDrops.push(d); } }

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera));
  const looks = [];
  const F = (t0, fn, fov) => dir.follow(t0, (t, u) => { const r = fn(t, u); looks.push(r.look); dir.lastLook = r.look; return r; }, fov);
  // S0 hook: race low along the footpath past shopfronts, lamp posts, trams and cars, then rise and swing to the empty lot
  F(0, (t, u) => { const k = 0.6 * u + 0.4 * ease.inOut(u), x = lerp(-118, -20, k), y = 2.3 + 8.5 * sm(0.55, 1, u), z = 15.7 + 1.8 * sm(0.5, 1, u);
    const sw = sm(0.45, 1, u), lx = lerp(x + 30, 0, sw), ly = lerp(2.2, 5, sw), lz = lerp(15.2, 0, sw); return { pos: [x, y, z], look: [lx, ly, lz] }; }, 56);
  // S1 ghost glass box rises
  F(T0(1), (t, u) => ({ pos: [-25 + 7 * u, 5 + 7 * u, 30 - 3 * u], look: [0, 6 + 2 * u, 0] }), 52);
  // S2 hot glass, thermometer
  F(T0(2), (t, u) => ({ pos: [18 - 5 * u, 5.6 + 2.6 * u, 21.5 - 2.5 * u], look: [2 + u, 7, 3] }), 56);
  // S3 fins flip on: arc across the facade
  F(T0(3), (t, u) => { const a = lerp(-0.75, 0.05, ease.inOut(u) * 0.6 + u * 0.4), r = lerp(27, 22, u); return { pos: [Math.sin(a) * r, 4 + 6 * u, Math.cos(a) * r], look: [0, 7.5, 0] }; }, 54);
  // S4 close track along the north fins
  F(T0(4), (t, u) => { const x = lerp(-6, 3, u); return { pos: [x, 6.0 + 1.5 * u, HD + 8.8], look: [x + 3.0, 6.6 + 1.0 * u, HD] }; }, 54);
  // S5 section model, summer
  F(T0(5), (t, u) => { const a = lerp(-0.3, 0.5, u), R = lerp(13.5, 11.5, u); return { pos: [DX - R * Math.cos(a), 5.8 + 3.0 * u, 0.6 + R * Math.sin(a)], look: [DX, 8.2, 0.6] }; }, 58);
  // S6 section model, winter (lower angle, sun to the right)
  F(T0(6), (t, u) => { const a = lerp(0.95, 0.0, u), R = lerp(12, 10.5, u); return { pos: [DX - R * Math.cos(a), 6.6 - 2.2 * u, 2.4 + R * Math.sin(a)], look: [DX, 5.4, 2.4] }; }, 64);
  // S7 into the gloomy room
  F(T0(7), (t, u) => { const a = lerp(-0.75, 0.2, u), R = lerp(10, 8.2, u); return { pos: [DX - R * Math.cos(a), 6.8 - 1.8 * u, -3.2 + R * Math.sin(a)], look: [DX, 5.0, -3.2] }; }, 54);
  // S8 daylight bounces in
  F(T0(8), (t, u) => { const a = lerp(0.75, -0.25, u), R = lerp(11.5, 9.5, u); return { pos: [DX - R * Math.cos(a), 7.6 - 2.2 * u, -2.0 + R * Math.sin(a)], look: [DX, 5.4, -2.0] }; }, 56);
  // S9 rise up the facade to the roof
  F(T0(9), (t, u) => { const k = 0.5 * u + 0.5 * ease.inOut(u), y = lerp(2.5, RT + 6.5, k); return { pos: [7 - 4 * u, y, HD + 11 - 1.5 * u], look: [0, y - 0.5 - 2 * k, 0] }; }, 54);
  // S10 turbines and solar
  F(T0(10), (t, u) => ({ pos: [-5 + 6 * u, RT + 7.5 + 0.8 * u, 14.5 - 1.4 * u], look: [-1.0 + 2 * u, RT + 3.4, 3.0] }), 56);
  // S11 rain on the grass roof
  F(T0(11), (t, u) => ({ pos: [-12.2 + 2.0 * u, RT + 7.0 - 1.0 * u, 11.5 - 2.5 * u], look: [-4.4, RT + 1.6, 0.6 - 0.8 * u] }), 54);
  // S12 tank, then S13 jugs (one shot)
  F(T0(12), (t, u) => { const k = sm(0.38, 0.62, u);
    const p0 = [10.6 + 2.6 * u, 4.8 - 1.4 * u, 2.6 - 1.2 * u], p1 = [19.2 + 2.6 * u, 3.0, 1.4 - 0.8 * u]; const l0 = [TK[0], 2.0, TK[1] + 0.6], l1 = [21.4, 1.3, -3.4];
    const pos = p0.map((v, i) => lerp(v, p1[i], k) + (i === 1 ? 1.4 * Math.sin(k * Math.PI) : 0)), look = l0.map((v, i) => lerp(v, l1[i], k)); return { pos, look }; }, 54);
  // S14 digester and heater
  F(T0(14), (t, u) => ({ pos: [26.5 - 4 * u, 3.2 + 1.2 * u, 11 - 2.5 * u], look: [18.8 + 0.8 * u, 1.8, 4.0] }), 54);
  // S15 Gus on the roof in front of the boards
  F(T0(15), (t, u) => { const cx = lerp(-6.4, -4.4, sm(0, 1, (t - wGreen + 0.6) / 1.2)), a = lerp(-0.45, 0.35, u), R = lerp(3.7, 3.2, u); return { pos: [cx + R * Math.sin(a), RT + 1.9 - 0.5 * u, GZ + R * Math.cos(a)], look: [cx, RT + 1.0, GZ - 0.3] }; }, 52);
  // S16-S17 golden: wide rising orbit
  F(T0(16), (t, u) => { const a = lerp(-0.95, -0.25, u), r = lerp(46, 33, u), h = lerp(6, 21, 0.5 * u + 0.5 * ease.inOut(u)); return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, 8 + 2 * u, 0] }; }, 52);
  // S18 hero with title
  F(T0(18), (t, u) => { const a = lerp(0.78, 0.45, u), r = lerp(40, 31, u), h = lerp(6, 14, u); return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, 9, 0] }; }, 52);
  // S19 ending: slide alongside Gus on the plaza bench, facade behind
  F(T0(19), (t, u) => { const a = lerp(-0.42, 0.18, u), r = 5.8, fl = 0.3 * (1 - Math.cos((t - T0(19)) * 4.4)) / 2;
    return { pos: [EX + Math.sin(a) * r, EY + 1.0 + fl, EZ + Math.cos(a) * r], look: [EX, EY + 2.22 + fl, EZ] }; });
  dir.punch([wPower, wWater, wOven, wFour, wFins, wHigh, wLow, wLights, wBlinds, wThree, wDrink, wOne, wSix, wGas, wScreen, w2010, wPoints, wHundred, wFive, T0(18) + 0.4].filter(x => x != null).map(t => ({ t, amount: 5 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: wOven, type: 'thud' }, { t: wHigh + 0.75, type: 'thud' }, { t: wLow + 1.2, type: 'ding' }, { t: wScreen - 0.1, type: 'pop' }, { t: wBeak - 0.3, type: 'pop' }, { t: wPoints, type: 'ding' }, { t: T0(19) + 0.35, type: 'pop' });

  // ---------------- cull trees that touch or block the camera ----------------
  {
    const samp = [], fw = new THREE.Vector3();
    for (let t = 0; t < DUR; t += 0.05) { dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fw); samp.push([camera.position.clone(), fw.clone()]); }
    const blocks = (x, z, y0, y1, r) => { for (const [c, f] of samp) {
        if (Math.hypot(c.x - x, c.z - z) < r + 2 && c.y < y1 + 2) return true;
        for (let d = 2; d < 24; d += 2) { const px = c.x + f.x * d, py = c.y + f.y * d, pz = c.z + f.z * d; if (py > y0 - 0.5 && py < y1 + 0.5 && Math.hypot(px - x, pz - z) < r + 0.3) return true; }
      } return false; };
    const keep = treeList.filter(([x, y, z, s]) => !blocks(x, z, y, y + TREE_TOP * s, TREE_R * s));
    treeList.length = 0; treeList.push(...keep);
    trees(scene, treeList);
  }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity + framing checks ----------------
  {
    const bad = [], blocked = [];
    const occl = []; bld.traverse(o => { if (o.isMesh && !o.isInstancedMesh) occl.push(o); });
    for (let t = 0; t < DUR; t += 0.1) {
      updaters.forEach(f => f(t));
      const c = camera.position; let why = '';
      if (c.y < 0.6) why = 'ground';
      const builtNow = t >= T0(1);
      if (!why && builtNow && Math.abs(c.x) < HW + FOFF + 0.8 && Math.abs(c.z) < HD + FOFF + 0.8 && c.y < (t >= T0(9) + 0.8 ? RT + 0.8 : RT + 1.2)) why = 'building';
      if (!why && t >= T0(9)) { for (const [x, z] of TURB) if (Math.hypot(c.x - x, c.z - z) < 1.8 && c.y < RT + 7.5 && c.y > RT - 1) why = 'turbine';
        if (c.x > -8.8 && c.x < -0.8 && c.z < -HD + 1.4 && c.z > -HD - 1 && c.y < RT + 3.2) why = 'screen';
        if (Math.hypot(c.x - tripod.position.x, c.z - tripod.position.z) < 0.8 && c.y < RT + 1.8 && c.y > RT - 1) why = 'tripod'; }
      if (!why) for (const [x0, x1, y1, z0, z1] of solids) if (c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1 && c.y < y1) { why = 'solid'; break; }
      if (!why) for (const [x, y, z, s] of treeList) if (Math.hypot(c.x - x, c.z - z) < TREE_R * s + 0.8 && c.y < y + TREE_TOP * s + 1) { why = 'tree'; break; }
      if (!why) for (const tr of trams) if (Math.abs(c.x - tr.g.position.x) < 12.6 && Math.abs(c.z - tr.z) < 1.9 && c.y < 4.8) { why = 'tram'; break; }
      if (!why) for (const o of cars) if (Math.abs(c.x - o.c.position.x) < 2.8 && Math.abs(c.z - o.c.position.z) < 1.6 && c.y < 2.4) { why = 'car'; break; }
      if (!why && c.z > STREETZ0 - 0.9 && c.z < STREETZ0 + 0.1 && lampXs.some(x => Math.abs(c.x - x) < 0.5) && c.y < 7) why = 'lamp';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
      // the building must not block the look target in close roof/plaza shots
      if (dir.lastLook && bld.visible && !kit.isClear(occl, c.toArray(), dir.lastLook, 1.0) && !(t >= T0(5) && t < T0(9))) blocked.push(t.toFixed(1));
    }
    if (bad.length) console.error('pixel: camera inside geometry at ' + bad.join(' '));
    if (blocked.length) console.error('pixel: look target blocked at ' + blocked.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(19) + 0.6, T0(19) + 2, DUR - 0.05]) {
      updaters.forEach(f => f(t)); updaters.forEach(f => f(t));
      const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const bx = pts.map(p => p.x);
      const legs = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const hd = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = hd.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * 1.1; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`pixel ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...bx) - Math.min(...bx)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...legs.map(p => p.y))) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  console.error(`pixel: ${fins.length} fins, ${treeList.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

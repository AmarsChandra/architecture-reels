// Rakotzbruecke (Kromlau Park, Saxony): a thin, steep stone half-ring whose reflection in the still lake closes the circle.
// One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): water level y = 0. The lake runs along z, narrowest at z = 0 (half-width 10), where the bridge
// crosses along x. The ring is centred on the origin in the x-y plane, outer radius RO, deck width DW (along z).
// Everything that should be reflected is built inside group R; at the end R is cloned into M (scale.y = -1) and
// M is synced to R every frame (plus a wobble when the wind blows). The water plane is translucent so M shows through.
// The lava diorama (S9) lives far away at X2.
import { withFollow, placeHud, checkLabels, terrain, inst, setInst, grassTexture, rockTexture } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, i, fb = 0.5) => { const w = WD.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + Math.min(fb, D(i) - 0.3); };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const TAU = Math.PI * 2;
  scene.fog.near = 220; scene.fog.far = 900;

  // ---------------- constants ----------------
  const RO = 9, RT = 1.1, RI = RO - RT, RM = RO - RT / 2, DW = 2.6;
  const wHalf = z => Math.min(60, 10 + 0.004 * z * z);
  const R = new THREE.Group(); scene.add(R);                       // reflected world

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.11 + z * 0.07) * 0.5 + Math.sin(x * 0.05 - z * 0.09) * 0.7 + Math.sin(x * 0.23 + z * 0.19) * 0.2;
  function H(x, z) {
    const d = Math.abs(x) - wHalf(z);
    if (d < 0) return lerp(0.45, -3, smooth(0, -2.2, d));
    return 0.45 + nz(x, z) * 0.45 * smooth(0, 8, d) + Math.max(0, d - 45) * 0.14 + smooth(0, 1.2, d) * 0.15;
  }
  const colorFn = (c, y, sl, x, z) => {
    const d = Math.abs(x) - wHalf(z);
    if (y < -1.2) c.set(0x7e9fae);
    else if (d < 1.4) c.set(0x7f7a66);
    else c.set((Math.floor(x / 5) + Math.floor(z / 4)) % 2 ? 0x7fae5a : 0x76a453);
  };
  // drop the lake-bed triangles: below the water there is only the mirrored world (M) over the sky backdrop
  const cutLake = m => { const g = m.geometry, P = g.attributes.position, C = g.attributes.color, N = g.attributes.normal, p = [], c = [], n = [];
    for (let i = 0; i < P.count; i += 3) { if (Math.max(P.getY(i), P.getY(i + 1), P.getY(i + 2)) < -0.6) continue; for (let k = 0; k < 3; k++) { p.push(P.getX(i + k), P.getY(i + k), P.getZ(i + k)); c.push(C.getX(i + k), C.getY(i + k), C.getZ(i + k)); n.push(N.getX(i + k), N.getY(i + k), N.getZ(i + k)); } }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ng.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); ng.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); m.geometry = ng; };
  cutLake(terrain(scene, [-70, -100, 70, 100], 1.0, H, colorFn));
  cutLake(terrain(scene, [-700, -700, 700, 700], 8, (x, z) => (Math.abs(x) < 69 && Math.abs(z) < 99 ? H(x, z) - 1.5 : H(x, z) - 0.15), colorFn));
  // translucent water: the mirrored world (M) shows through it
  const waterM = new THREE.MeshStandardMaterial({ color: 0x2c5866, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.34 });
  waterM.depthWrite = false;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), waterM); water.rotation.x = -Math.PI / 2; water.position.y = 0.01; water.renderOrder = 2; scene.add(water);
  // ripple texture on the water (gives the eye something to track)
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#c4cfd3'; g.fillRect(0, 0, 256, 256); const rW = rng(19);
    for (let k = 0; k < 90; k++) { const y = rW() * 256, x = rW() * 256, w = 20 + rW() * 60; g.strokeStyle = rW() > 0.5 ? 'rgba(255,255,255,1)' : 'rgba(120,150,165,0.9)'; g.lineWidth = 1.5 + rW() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke(); }
    for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(150,180,195,0.5)'; g.beginPath(); g.ellipse(rW() * 256, rW() * 256, 10 + rW() * 20, 2 + rW() * 3, 0, 0, 7); g.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(180, 180); waterM.map = tx; waterM.color.setHex(0x5a95a8); waterM.needsUpdate = true;
    on(t => { tx.offset.set(t * 0.004, t * 0.0025); }); }
  // clouds
  { const cl = [], rC = rng(23); for (let k = 0; k < 70; k++) { const a = rC() * TAU, r = 120 + rC() * 380, cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = 70 + rC() * 70; for (let b = 0; b < 4; b++) cl.push({ p: [cx + (b - 1.5) * 9 + rC() * 4, cy + rC() * 4, cz + rC() * 6], s: [10 + rC() * 8, 5 + rC() * 4, 8 + rC() * 5], r: rC() * 6 }); }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.35, flatShading: true, fog: false });
    const clouds = inst(R, cm, cl, new THREE.IcosahedronGeometry(1, 0), false); on(t => { clouds.position.x = t * 1.2; }); }
  // shore paths (gravel) on both banks
  { const list = []; for (const s of [-1, 1]) for (let z = -96; z < 96; z += 1.2) { const x = s * (wHalf(z) + 5); list.push({ p: [x, H(x, z) + 0.03, z], s: [1.8, 0.1, 1.5], r: Math.atan(0.008 * z) * s }); } inst(scene, kit.mat(0xd8c9a6), list, boxG, false); }

  // ---------------- vegetation ----------------
  const RH = [0xe86a9a, 0xc2408a, 0x9b6ad1, 0xf3e4ee, 0xd9474f, 0xf08fb8, 0xb35fd0];
  const icoG = new THREE.IcosahedronGeometry(1, 0);
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.18, 0.25, 1, 5); trunkG.translate(0, 0.5, 0);
  const rV = rng(11);
  const bushes = [], bloom = [], canopy = [], trunks = [], pines = [];
  const bank = (s, z, d) => s * (wHalf(z) + d);
  const nearOwner = (x, z) => x < -8 && x > -26 && z > 3 && z < 22;
  for (let k = 0; k < 1600 && bushes.length < 520; k++) {
    const s = rV() < 0.5 ? -1 : 1, z = -95 + rV() * 190, d = 0.8 + Math.pow(rV(), 1.6) * 16, x = bank(s, z, d);
    if (Math.abs(z) < 3.4 && d < 6) continue;                                      // keep the bridge abutments clear
    if (s > 0 && z > 6.5 && z < 11 && d < 3.2) continue;                           // final Gus spot
    if (Math.abs(d - 5) < 1.4) continue;                                           // path
    if (nearOwner(x, z)) continue;
    const r = 0.9 + rV() * 1.4, y = H(x, z);
    bushes.push({ p: [x, y + r * 0.55, z], s: [r * 1.2, r * 0.85, r * 1.1], r: rV() * 6, c: 0x3f6e3c });
    for (let b = 0; b < 4; b++) { const a = rV() * TAU, q = r * (0.5 + rV() * 0.45); bloom.push({ p: [x + Math.cos(a) * q, y + r * (0.7 + rV() * 0.6), z + Math.sin(a) * q], s: [0.42, 0.36, 0.42], r: rV() * 6, c: RH[(k + b) % RH.length] }); }
  }
  for (let k = 0; k < 3000 && canopy.length < 900; k++) {
    const s = rV() < 0.5 ? -1 : 1, z = -150 + rV() * 300, d = 7 + Math.pow(rV(), 1.3) * 60, x = bank(s, z, d);
    if (Math.abs(d - 5) < 2) continue;
    if (nearOwner(x, z)) continue;
    if (Math.abs(z) < 8 && d < 16 && x < 0 && z > 0) continue;                    // final Gus spot sightline
    const h = 4 + rV() * 6, y = H(x, z);
    if (rV() < 0.3) { pines.push({ p: [x, y + 1, z], s: [1.6 + rV(), h * 1.5, 1.6 + rV()], c: rV() > 0.5 ? 0x3f7a45 : 0x356b3f }); trunks.push({ p: [x, y, z], s: [1, 1.4, 1] }); continue; }
    trunks.push({ p: [x, y, z], s: [1, h * 0.6, 1] });
    for (let b = 0; b < 3; b++) canopy.push({ p: [x + (rV() - 0.5) * 2, y + h * 0.65 + b * 1.1, z + (rV() - 0.5) * 2], s: [2.4 + rV(), 2 + rV() * 0.8, 2.4 + rV()], r: rV() * 6, c: [0x5f9a48, 0x6fa852, 0x4f8a45, 0x7ab35a][(k + b) % 4] });
  }
  inst(R, kit.mat(0xffffff), bushes, icoG); inst(R, kit.mat(0xffffff, { roughness: 0.7 }), bloom, icoG);
  inst(R, kit.mat(0xffffff), canopy, icoG); inst(R, kit.mat(0x7a5a3a), trunks, trunkG); inst(R, kit.mat(0xffffff), pines, coneG);
  // far forest ring (not reflected)
  { const far = [], ft = []; const rF = rng(21); for (let k = 0; k < 2600; k++) { const x = (rF() - 0.5) * 1100, z = (rF() - 0.5) * 1100; const d = Math.abs(x) - wHalf(z); if (d < 60 && Math.abs(z) < 160) continue; if (d < 0) continue; if (Math.abs(x - 135) < 10) continue; const y = H(x, z), h = 8 + rF() * 8; far.push({ p: [x, y + h * 0.4, z], s: [3.5 + rF() * 2, h * 0.7, 3.5 + rF() * 2], c: [0x4f8a45, 0x5f9a48, 0x3f7a45][k % 3] }); ft.push({ p: [x, y, z], s: [1.5, h * 0.5, 1.5] }); } inst(scene, kit.mat(0xffffff), far, icoG); inst(scene, kit.mat(0x7a5a3a), ft, trunkG); }
  // lily pads (detail on the water for the hook) and reeds
  const lilies = [], lilyFl = [];
  // keep pads away from where the camera skims the water (S3, S11, S13 and the final shot)
  const LOWP = [[17, 12, -3, 11], [-4, 33, 3, 19], [2, 21, -9, 19], [-9, 19, -8, 17], [5, 18, 1, 9.5]];
  const lowPath = (x, z) => LOWP.some(([x0, z0, x1, z1]) => { const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz, k = clamp(((x - x0) * dx + (z - z0) * dz) / L); return Math.hypot(x - x0 - k * dx, z - z0 - k * dz) < 2.6; });
  { const rL = rng(5);
    for (let k = 0; k < 1700; k++) {
      let x, z;
      if (k < 1220) { z = 6 + rL() * 40; x = -16 + rL() * 26; if (Math.abs(x) > wHalf(z) - 0.8) continue; if (Math.abs(x) < 10 && z < 13) continue; if (lowPath(x, z)) continue; }
      else { z = -95 + rL() * 190; const s = rL() < 0.5 ? -1 : 1; x = s * (wHalf(z) - 0.6 - rL() * 5); }
      if (Math.abs(z) < 5) continue;
      const r = 0.35 + rL() * 0.5; lilies.push({ p: [x, 0.04, z], s: [r, 0.03, r], r: rL() * 6 });
      if (rL() < 0.3) lilyFl.push({ p: [x + 0.1, 0.12, z], s: [0.16, 0.12, 0.16], r: rL() * 6, c: rL() > 0.5 ? 0xf6eef2 : 0xf08fb8 });
    } }
  const padG = new THREE.CylinderGeometry(1, 1, 1, 9);
  const lilyI = inst(scene, kit.mat(0x5d9a48), lilies, padG, false); inst(scene, kit.mat(0xffffff), lilyFl, icoG, false);
  on(t => { lilies.forEach((l, i) => setInst(lilyI, i, [l.p[0], 0.04 + Math.sin(t * 2 + i) * 0.015, l.p[2]], l.s, l.r + Math.sin(t * 0.7 + i) * 0.1)); lilyI.instanceMatrix.needsUpdate = true; });
  { const reeds = []; const rr = rng(8); for (let k = 0; k < 700; k++) { const s = rr() < 0.5 ? -1 : 1, z = -95 + rr() * 190; if (Math.abs(z) < 4) continue; const x = s * (wHalf(z) - 0.2 + rr() * 0.8); reeds.push({ p: [x, -0.2, z], s: [0.06, 1.2 + rr() * 1.2, 0.06], rz: (rr() - 0.5) * 0.3, c: rr() > 0.5 ? 0x7c9a4a : 0x9aa95a }); } inst(R, kit.mat(0xffffff), reeds, boxG, false); }

  // ---------------- context: village roofs, road + cars, strollers ----------------
  { const rH = rng(4), houses = [], roofs = []; const roofG = new THREE.CylinderGeometry(0.01, 1, 1, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, 0.5, 0);
    for (let k = 0; k < 60; k++) { const x = (k % 2 ? 1 : -1) * (100 + rH() * 80), z = -200 + rH() * 400, w = 7 + rH() * 4, d = 9 + rH() * 4, h = 5 + rH() * 3, y = H(x, z); houses.push({ p: [x, y + h / 2, z], s: [w, h, d], c: rH() > 0.5 ? 0xf1ece2 : 0xe8dcc4 }); roofs.push({ p: [x, y + h, z], s: [w * 0.75, 3.4, d * 0.75], c: rH() > 0.3 ? 0xb5563f : 0x6b5f5a }); }
    inst(scene, kit.mat(0xffffff), houses, boxG); inst(scene, kit.mat(0xffffff), roofs, roofG); }
  { const road = kit.box(scene, [8, 0.3, 1400], 0x6d6f73, [135, H(135, 0) + 0.1, 0]); road.castShadow = false; }
  const cars = []; for (let i = 0; i < 8; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), z0: -500 + i * 125, v: i % 2 ? 11 : -9, lane: i % 2 ? 1.6 : -1.6 });
  on(t => cars.forEach(o => { const z = -500 + (((o.z0 + 500) + o.v * t) % 1000 + 1000) % 1000; o.c.position.set(135 + o.lane, H(135, z) + 0.3, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  const shirt = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a3d, 0xf6f4ee];
  const strollers = [];
  for (let k = 0; k < 30; k++) { const p = kit.person(scene, [0, 0, 0], 1.0); kit.box(p, [0.48, 0.5, 0.36], shirt[k % 7], [0, 0.62, 0]); strollers.push({ p, s: k % 2 ? 1 : -1, z0: -90 + k * 6.2, v: (k % 3 ? 1 : -1) * (0.9 + (k % 4) * 0.15) }); }
  on(t => strollers.forEach((o, k) => { const z = ((o.z0 + 90 + o.v * t) % 180 + 180) % 180 - 90; const x = o.s * (wHalf(z) + 5 + (o.v > 0 ? 0.4 : -0.4)); o.p.position.set(x, H(x, z) + Math.abs(Math.sin(t * 7 + k)) * 0.08, z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; o.p.visible = Math.abs(z) > 4 || true; }));

  // ---------------- ducks ----------------
  function duck(parent) {
    const g = new THREE.Group(); parent.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), kit.mat(0x8a6a4a)); b.scale.set(1.5, 0.7, 0.9); b.position.y = 0.12; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), kit.mat(0x2f7a4a)); h.position.set(0.36, 0.42, 0); g.add(h);
    const bk = kit.box(g, [0.18, 0.05, 0.1], 0xf2b632, [0.55, 0.37, 0]); bk.castShadow = false;
    kit.box(g, [0.2, 0.06, 0.4], 0xf3efe6, [-0.42, 0.18, 0]);
    return g;
  }
  const ducks = [duck(R), duck(R), duck(R)];
  on(t => ducks.forEach((d, k) => {
    let x, z, ry;
    if (k === 0) { x = lerp(-6, 6, clamp((t - T0(2)) / 7)); z = 6.5; ry = 0; }
    else { const a = t * 0.12 + k * 2; x = Math.cos(a) * 5; z = 30 + k * 10 + Math.sin(a) * 4; ry = -a - Math.PI / 2; }
    d.position.set(x, Math.sin(t * 3 + k) * 0.03, z); d.rotation.y = ry;
  }));

  // ---------------- materials for the bridge ----------------
  const rockTex = rockTexture(17, [128, 122, 112]); rockTex.repeat.set(0.6, 0.6);
  const FIELD = [0xd8cdb8, 0xe6dccb, 0xc9bca6, 0xefe6d6, 0xcfc4ae, 0xddd0b8];
  const fieldM = FIELD.map(c => new THREE.MeshStandardMaterial({ color: c, map: rockTex, roughness: 0.95 }));
  const basaltM = new THREE.MeshStandardMaterial({ color: 0x9a9ca6, map: rockTex, roughness: 0.8 });
  const basalt2 = new THREE.MeshStandardMaterial({ color: 0x80838e, map: rockTex, roughness: 0.8 });
  const glowGold = kit.mat(0xffd060, { unique: true, emissive: 0xffb020, emissiveIntensity: 1.2 });
  const redM = kit.mat(0xff5a40, { unique: true, emissive: 0xff3a1a, emissiveIntensity: 1.0 });

  // ---------------- the ring ----------------
  const ringG = new THREE.Group(); R.add(ringG);
  const NV = 35, vs = [];
  const rS = rng(31);
  for (let k = 0; k < NV; k++) {
    const a = Math.PI * (k + 0.5) / NV, chord = Math.PI * RM / NV * 0.95, bas = k % 4 === 1 || k % 7 === 3;
    const m = new THREE.Mesh(boxG, bas ? basaltM : fieldM[k % FIELD.length]);
    m.scale.set(RT * (0.92 + rS() * 0.16), chord, DW * (0.94 + rS() * 0.08)); m.castShadow = m.receiveShadow = true;
    m.position.set(Math.cos(a) * RM, Math.sin(a) * RM, (rS() - 0.5) * 0.08); m.rotation.z = a;
    m.userData = { a, home: m.position.clone(), bas, k }; ringG.add(m); vs.push(m);
  }
  // rough extrados (walking surface) + parapet stones
  const deck = [], para = [];
  { const n = 56; for (let k = 0; k < n; k++) { const a = Math.PI * (k + 0.5) / n, r = RO + 0.17;
      const m = new THREE.Mesh(boxG, k % 5 === 2 ? basalt2 : fieldM[(k * 3) % FIELD.length]); m.scale.set(0.34, Math.PI * r / n * 0.98, DW - 0.6); m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.rotation.z = a; m.castShadow = true; m.userData = { a }; ringG.add(m); deck.push(m);
      for (const s of [-1, 1]) { const q = new THREE.Mesh(icoG, k % 3 === 0 ? basaltM : fieldM[(k + (s > 0 ? 2 : 4)) % FIELD.length]); const rr = RO + 0.42; q.scale.set(0.34 + rS() * 0.12, 0.3 + rS() * 0.12, 0.3); q.position.set(Math.cos(a) * rr, Math.sin(a) * rr, s * (DW / 2 - 0.2)); q.rotation.set(rS() * 3, rS() * 3, a); q.castShadow = true; q.userData = { a }; ringG.add(q); para.push(q); } } }
  // abutment rock heaps at both ends
  const heaps = [];
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) { const q = new THREE.Mesh(icoG, k % 3 ? fieldM[k % FIELD.length] : basaltM); const r = 0.5 + rS() * 0.6; q.scale.setScalar(r); q.position.set(s * (RI + 0.4 + rS() * 2.8), -0.4 + rS() * 1.2, (rS() - 0.5) * 3.4); q.rotation.set(rS() * 3, rS() * 3, rS() * 3); q.castShadow = true; R.add(q); heaps.push(q); }

  // ---------------- basalt columns: end spires + the "organ" in the water ----------------
  const hexG = new THREE.CylinderGeometry(1, 1, 1, 6); hexG.translate(0, 0.5, 0);
  function cluster(cx, cz, baseY, n, hMin, hMax, seed, spread = 1) {
    const rr = rng(seed), out = [];
    const cells = [[0, 0]]; for (let ring = 1; cells.length < n; ring++) for (let k = 0; k < 6 * ring && cells.length < n; k++) { const a = k / (6 * ring) * TAU; cells.push([Math.cos(a) * ring, Math.sin(a) * ring]); }
    cells.forEach(([u, v], i) => {
      const r = 0.3 + rr() * 0.1, x = cx + u * 0.64 * spread + (rr() - 0.5) * 0.1, z = cz + v * 0.64 * spread + (rr() - 0.5) * 0.1;
      const f = 1 - Math.hypot(u, v) / 4, h = lerp(hMin, hMax, clamp(f * 0.8 + rr() * 0.35));
      const m = new THREE.Mesh(hexG, i % 3 ? basaltM : basalt2); m.position.set(x, baseY, z); m.rotation.y = rr(); m.castShadow = m.receiveShadow = true;
      m.userData = { h: h - baseY + 0.45, r, d: i }; m.scale.set(r, m.userData.h, r); R.add(m); out.push(m);
    });
    return out;
  }
  const spireL = cluster(-RO - 2.2, -0.3, -0.5, 17, 3, 9.5, 41), spireR = cluster(RO + 2.2, 0.3, -0.5, 17, 3, 9.0, 42);
  const organ = cluster(-6.2, 7.6, -4, 14, 1.2, 4.6, 43);
  const allCols = [...spireL, ...spireR];

  // ---------------- plank footbridge (S2-S4) ----------------
  const plankM = kit.mat(0xa77b4c, { unique: true }), postM = kit.mat(0x7a5634, { unique: true });
  const pb = new THREE.Group(); R.add(pb);
  const NP = 36, planks = [];
  for (let k = 0; k < NP; k++) { const x = -11 + (k + 0.5) * 22 / NP; const m = kit.box(pb, [22 / NP * 0.86, 0.14, 2.0], 0, [x, 0.9, 0], { material: plankM, center: true }); m.userData = { x }; planks.push(m); }
  const pposts = []; for (let x = -8; x <= 8; x += 4) for (const s of [-1, 1]) pposts.push(kit.box(pb, [0.2, 2.2, 0.2], 0, [x, -1.2, s * 0.9], { material: postM }));
  const prail = [-1, 1].map(s => kit.box(pb, [22, 0.1, 0.1], 0, [0, 1.8, s * 0.95], { material: postM, center: true }));
  pb.visible = false;
  const crossers = [kit.person(R, [0, 0, 0], 1.0), kit.person(R, [0, 0, 0], 1.0)];
  crossers.forEach((p, k) => kit.box(p, [0.48, 0.5, 0.36], shirt[k + 1], [0, 0.62, 0]));
  const climber = kit.person(R, [0, 0, 0], 1.0); kit.box(climber, [0.48, 0.5, 0.36], 0xe86a5c, [0, 0.62, 0]); kit.box(climber, [0.42, 0.55, 0.28], 0x4f8fd6, [0, 0.75, -0.3]);

  // ---------------- hook: floating gold ring ----------------
  const NG = 40, gold = [], RCY = 10.2;
  for (let k = 0; k < NG; k++) { const a = TAU * (k + 0.5) / NG; const m = kit.box(R, [0.85, Math.PI * 2 * RM / NG * 0.9, 0.85], 0, [0, 0, 0], { material: glowGold, center: true }); m.userData = { a }; gold.push(m); }
  const splashM = kit.mat(0xf4fafc, { unique: true, transparent: true, opacity: 0.9 }); splashM.depthWrite = false;
  const splashes = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 24), splashM); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); splashes.push(m); }
  // closing ring outline (S5, S13): thin gold torus at the ring's mid radius, front face
  const halo = new THREE.Mesh(new THREE.TorusGeometry(RO + 0.12, 0.13, 6, 72), kit.mat(0xffe27a, { unique: true, emissive: 0xffc030, emissiveIntensity: 1.4, transparent: true, opacity: 0 }));
  halo.position.set(0, 0, DW / 2 + 0.35); halo.material.depthWrite = false; scene.add(halo);

  // ---------------- estate owner + gardeners (S1) ----------------
  const OW = { x: -15.5, z: 9 };
  const owner = kit.person(scene, [OW.x, H(OW.x, OW.z), OW.z], 1.05);
  kit.box(owner, [0.56, 0.9, 0.42], 0x2d3440, [0, 0.45, 0]); kit.box(owner, [0.42, 0.05, 0.42], 0x161616, [0, 1.7, 0]); kit.box(owner, [0.26, 0.34, 0.26], 0x161616, [0, 1.74, 0]);
  const ownerArm = new THREE.Group(); ownerArm.position.set(0, 1.2, 0.26); owner.add(ownerArm); kit.rod(ownerArm, [0, 0, 0], [0.75, 0.1, 0.1], 0.06, 0x2d3440);
  const garden = [kit.person(scene, [OW.x - 3, H(OW.x - 3, OW.z + 4), OW.z + 4], 1.0), kit.person(scene, [OW.x - 6, H(OW.x - 6, OW.z - 2), OW.z - 2], 1.0)];
  garden.forEach(g => kit.box(g, [0.5, 0.55, 0.38], 0x6b7d4a, [0, 0.55, 0]));
  const spades = garden.map(g => { const s = new THREE.Group(); s.position.set(0.3, 0.9, 0.2); g.add(s); kit.rod(s, [0, 0, 0], [0.2, -0.9, 0], 0.04, 0x7a5a3a); kit.box(s, [0.22, 0.28, 0.04], 0x9aa0a6, [0.22, -1.05, 0]); return s; });
  const newPlants = [];
  { const rP = rng(77); for (let k = 0; k < 22; k++) { const x = -18 - rP() * 8, z = 3 + rP() * 16; if (Math.hypot(x - OW.x, z - OW.z) < 1.6) continue; const g = new THREE.Group(); g.position.set(x, H(x, z), z); scene.add(g); const tree = k % 4 === 0;
      if (tree) { kit.box(g, [0.3, 2.6, 0.3], 0x7a5a3a, [0, 0, 0]); const c = new THREE.Mesh(icoG, kit.mat([0x5f9a48, 0x6fa852][k % 2])); c.scale.set(1.6, 1.5, 1.6); c.position.y = 3.2; c.castShadow = true; g.add(c); }
      else { const b = new THREE.Mesh(icoG, kit.mat(0x3f6e3c)); b.scale.set(1.0, 0.7, 0.9); b.position.y = 0.55; b.castShadow = true; g.add(b); for (let f = 0; f < 4; f++) { const q = new THREE.Mesh(icoG, kit.mat(RH[(k + f) % RH.length], { roughness: 0.7 })); q.scale.setScalar(0.32); q.position.set(Math.cos(f * 1.7) * 0.6, 0.9 + (f % 2) * 0.3, Math.sin(f * 1.7) * 0.5); g.add(q); } }
      g.userData.t = k * 0.17; newPlants.push(g); } }

  // ---------------- wind: streaks on the water, leaves, mist ----------------
  const streakM = kit.mat(0xeaf4f8, { unique: true, transparent: true, opacity: 0.8 }); streakM.depthWrite = false;
  const streaks = []; for (let k = 0; k < 70; k++) { const m = kit.box(scene, [3 + (k % 4), 0.04, 0.12], 0, [0, 0, 0], { material: streakM, center: true }); m.castShadow = false; m.visible = false; streaks.push(m); }
  const leaves = []; for (let k = 0; k < 50; k++) { const m = kit.box(scene, [0.22, 0.03, 0.15], [0xe8a040, 0x7ab35a, 0xd96a3a, 0xf08fb8][k % 4], [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; leaves.push(m); }
  const mistM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const mists = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), mistM); m.position.set(-24 + k * 5, 0.8 + (k % 3) * 0.5, 4 + (k % 4) * 3); m.visible = false; scene.add(m); mists.push(m); }

  // ---------------- Gus + drawing compass (S14-S15) ----------------
  const gus = kit.pigeon(R, 1.2); gus.visible = false;
  for (const sd of [1, -1]) { const f = kit.box(gus, [0.26, 0.06, 0.13], 0xe0705a, [0.14, 0, 0.15 * sd]); f.castShadow = false; }
  const gusWings = []; gus.traverse(o => { if (o.userData && o.userData.side) gusWings.push(o); });
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(0.9, 1, 0.45); });
  const ZC = DW / 2 + 1.8, CY = 0.6, RTR = RO + 0.55, LEG = 6.2;   // trace circle centre (0, CY, ZC), radius RTR
  const compM = kit.mat(0xc9ced4, { metalness: 0.5, roughness: 0.4 }), compDark = kit.mat(0x3a3f47);
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 8); cylG.translate(0, 0.5, 0);
  const legA = new THREE.Mesh(cylG, compM), legB = new THREE.Mesh(cylG, compM), hinge = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), compDark), pencil = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), kit.mat(0xf2c14e));
  [legA, legB, hinge, pencil].forEach(m => { m.castShadow = true; m.visible = false; R.add(m); });
  const _up = V3(0, 1, 0);
  const orient = (m, a, b, r) => { const d = b.clone().sub(a); m.position.copy(a); m.quaternion.setFromUnitVectors(_up, d.clone().normalize()); m.scale.set(r, d.length(), r); };
  const NT = 64, trace = [];
  for (let k = 0; k < NT; k++) { const a = Math.PI * (k + 0.5) / NT; const m = kit.box(R, [0.18, Math.PI * RTR / NT * 1.02, 0.18], 0, [0, 0, 0], { material: glowGold, center: true }); m.position.set(Math.cos(a) * RTR, CY + Math.sin(a) * RTR, ZC); m.rotation.z = a; m.castShadow = false; m.visible = false; m.userData = { a }; trace.push(m); }
  const traceTop = trace.filter(m => Math.abs(m.userData.a - Math.PI / 2) < 0.2);

  // ---------------- restoration scaffold (S16) ----------------
  const scaf = new THREE.Group(); R.add(scaf);
  const scafM = kit.mat(0xb9bec4, { metalness: 0.4, roughness: 0.5 });
  for (let x = -8; x <= 8; x += 2) { const top = Math.sqrt(Math.max(0, (RO + 1.4) ** 2 - x * x)) + 0.6; for (const s of [-1, 1]) kit.box(scaf, [0.1, top + 1, 0.1], 0, [x, -1, s * (DW / 2 + 0.7)], { material: scafM }); for (let y = 1.5; y < top; y += 2) kit.box(scaf, [0.08, 0.08, DW + 1.5], 0, [x, y, 0], { material: scafM, center: true }); }
  for (const s of [-1, 1]) for (let y = 1.5; y < RO + 1.5; y += 2) { const xm = Math.sqrt(Math.max(0, (RO + 1.4) ** 2 - y * y)); kit.box(scaf, [2 * Math.min(8, xm), 0.08, 0.08], 0, [0, y, s * (DW / 2 + 0.7)], { material: scafM, center: true }); }
  for (let x = -6; x <= 6; x += 2) { const y = Math.sqrt(Math.max(0, (RO + 1.2) ** 2 - x * x)); kit.box(scaf, [2, 0.1, DW + 1.4], 0xa77b4c, [x, y - 0.2, 0], { center: true }); }
  scaf.visible = false;
  const workers = [kit.person(R, [0, 0, 0], 1.0), kit.person(R, [0, 0, 0], 1.0), kit.person(R, [0, 0, 0], 1.0)];
  workers.forEach(w => { kit.box(w, [0.5, 0.55, 0.38], 0xff8a3d, [0, 0.62, 0]); kit.box(w, [0.36, 0.14, 0.36], 0xf2c14e, [0, 1.72, 0]); w.visible = false; });
  const swapIdx = [8, 17, 26];
  const newStones = swapIdx.map(k => { const m = new THREE.Mesh(boxG, fieldM[3]); m.scale.copy(vs[k].scale); m.rotation.z = vs[k].userData.a; m.castShadow = true; m.visible = false; R.add(m); return m; });

  // ---------------- barrier + visitors (S17) ----------------
  const barrier = new THREE.Group(); scene.add(barrier);
  const ropeM = kit.mat(0xd9474f);
  for (const s of [-1, 1]) { const pts = []; for (let z = -6; z <= 6; z += 2) { const x = s * (wHalf(z) + 1.6); pts.push([x, H(x, z), z]); kit.box(barrier, [0.14, 1.0, 0.14], 0x6b5f5a, [x, H(x, z), z]); } for (let k = 0; k < pts.length - 1; k++) kit.rod(barrier, [pts[k][0], pts[k][1] + 0.85, pts[k][2]], [pts[k + 1][0], pts[k + 1][1] + 0.85, pts[k + 1][2]], 0.04, 0, { material: ropeM }); }
  barrier.visible = false;
  const visitors = [];
  [[-12.6, 2], [-12.9, 4.5], [-13.4, -1.5], [-12.4, 7], [12.8, -2], [13.2, 3], [13.4, -4.5]].forEach(([x, z], k) => {
    const p = kit.person(scene, [x, H(x, z), z], 1.0); kit.box(p, [0.48, 0.5, 0.36], shirt[(k + 3) % 7], [0, 0.62, 0]);
    const arm = new THREE.Group(); arm.position.set(0, 1.25, 0); p.add(arm); kit.rod(arm, [0, 0, 0], [0.45, 0.15, 0], 0.05, 0x161616); kit.box(arm, [0.06, 0.24, 0.14], 0x22262c, [0.5, 0.08, 0]);
    p.rotation.y = x < 0 ? Math.atan2(z, -x) * 0.4 : Math.PI - Math.atan2(z, x) * 0.4; p.userData = { arm }; p.visible = false; visitors.push(p);
  });

  // ---------------- lava diorama (S9) ----------------
  const X2 = 3000;
  const dio = new THREE.Group(); dio.position.set(X2, 0, 0); scene.add(dio);
  kit.box(dio, [900, 1, 900], 0xd9cfb8, [0, -1, 0]);
  kit.box(dio, [30, 3, 20], 0x6b5a4a, [0, 0, 0]);
  const cells = []; { const r0 = 0.9, w = r0 * Math.sqrt(3); for (let a = -7; a <= 7; a++) for (let b = -5; b <= 5; b++) { const x = a * w + (b % 2 ? w / 2 : 0), z = b * r0 * 1.5; if (Math.abs(x) < 12.5 && Math.abs(z) < 8) cells.push({ x, z, ph: Math.abs(Math.sin(a * 12.9 + b * 78.2)) }); } }
  const lavaM = new THREE.MeshStandardMaterial({ color: 0x5c5e66, roughness: 0.8, emissive: 0xff5a10, emissiveIntensity: 1.5 });
  const lavaHex = new THREE.InstancedMesh(hexG, lavaM, cells.length); lavaHex.castShadow = true; lavaHex.receiveShadow = true; dio.add(lavaHex);
  const vent = []; for (let k = 0; k < 24; k++) { const m = kit.box(dio, [0.25, 0.25, 0.25], 0, [0, 0, 0], { material: kit.mat(0xd9d4cb, { unique: true, transparent: true, opacity: 0.7 }), center: true }); m.castShadow = false; vent.push(m); }
  const crackM = kit.mat(0xffb040, { unique: true, emissive: 0xff8a20, emissiveIntensity: 1.4 });
  const crackBase = kit.box(dio, [25, 0.4, 16], 0, [0, 1.6, 0], { material: crackM }); crackBase.castShadow = false;
  // backdrop cliff of columns behind the diorama
  { const bk = []; for (let k = 0; k < 60; k++) { const a = -1.1 + k * 0.037; bk.push({ p: [Math.sin(a) * 120, -1, -Math.cos(a) * 120], s: [5, 30 + Math.abs(Math.sin(k * 1.7)) * 30, 5], r: k }); } inst(dio, kit.mat(0x55575c), bk, hexG); }
  dio.visible = false;

  const hookCam = t => { const e = clamp(t / T0(1)), k = 1 - Math.pow(1 - e, 1.1), a = lerp(-0.85, 0.06, k), r = lerp(31, 17.5, k); return { pos: [Math.sin(a) * r, lerp(8.5, 2.2, k), Math.cos(a) * r], look: [lerp(-1, 0, k), lerp(-0.5, RCY - 1.2, Math.pow(k, 1.7)), lerp(Math.cos(a) * r - 4, 0, Math.pow(k, 0.85))] }; };
  // petals blowing past the lens in the hook
  const petals = []; { const rp = rng(99); for (let k = 0; k < 70; k++) { const m = kit.box(scene, [0.09, 0.012, 0.07], [0xf08fb8, 0xf6eef2, 0xe86a9a, 0xc2408a][k % 4], [0, 0, 0], { center: true }); m.castShadow = false; m.userData = { ox: (rp() - 0.5) * 3.2, oy: (rp() - 0.5) * 3.2, ph: rp(), sp: 0.8 + rp() * 0.8 }; petals.push(m); } }
  const _F = new THREE.Vector3(), _R = new THREE.Vector3(), _U = new THREE.Vector3();
  function petalsPost(t, cam) {
    const n = t < T0(1) ? 70 : (t >= T0(12) && t < T0(13)) ? 60 : (t >= T0(9) && t < T0(10)) ? 0 : t >= T0(19) ? 10 : 22, near = t < T0(1) ? 0.6 : 1.5;
    cam.getWorldDirection(_F); _R.setFromMatrixColumn(cam.matrixWorld, 0); _U.setFromMatrixColumn(cam.matrixWorld, 1);
    petals.forEach((m, k) => { m.visible = k < n; if (!m.visible) return; const d = m.userData, ph = (t * d.sp + d.ph) % 1, dist = lerp(6.5, near, ph);
      m.position.copy(cam.position).addScaledVector(_F, dist).addScaledVector(_R, d.ox * dist * 0.45 + Math.sin(t * 3 + k) * 0.2 - (ph - 0.5) * 1.2).addScaledVector(_U, d.oy * dist * 0.6 + Math.cos(t * 2 + k) * 0.15); m.rotation.set(t * 5 + k, t * 3 + k, t * 4); });
  }
  // final spot: a flat stone in the water in front of the ring, so Gus sits inside the circle
  const FIN = { x: 1.6, z: 9.5, y: 0.42 };
  const fd = V3(0.22, 0, 1).normalize();
  const finRock = new THREE.Mesh(icoG, fieldM[2]); finRock.scale.set(1.1, 0.5, 0.95); finRock.position.set(FIN.x, -0.15, FIN.z); finRock.castShadow = true; R.add(finRock);
  const finalCam = u => { const d = lerp(7.2, 6.5, u), side = lerp(-2.6, 1.4, u); const px = FIN.x + fd.x * d + fd.z * side, pz = FIN.z + fd.z * d - fd.x * side; return { pos: [px, FIN.y + 1.25, pz], look: [FIN.x - fd.x * 1.0, FIN.y + 2.72, FIN.z - fd.z * 1.0] }; };
  // ---------------- mirror world ----------------
  scene.updateMatrixWorld(true);
  const M = R.clone(true); M.scale.y = -1; scene.add(M);
  const pairs = [];
  (function walk(a, b) { pairs.push([a, b]); if (b.isMesh) { b.castShadow = false; b.receiveShadow = false; } if (a.isInstancedMesh) { b.instanceMatrix = a.instanceMatrix; b.instanceColor = a.instanceColor; } for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); })(R, M);
  const wobbleSet = new Set([ringG, ...allCols, ...organ, ...heaps, gus, climber, ...trace, legA, legB, hinge, pencil, scaf].map(o => o.uuid));
  const wob = pairs.filter(([a]) => wobbleSet.has(a.uuid) || (a.parent === ringG));
  let windK = 0;
  function syncMirror(t) {
    for (const [a, b] of pairs) { if (a === R) continue; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); b.visible = a.visible; if (a.isInstancedMesh) b.count = a.count; }
    if (windK > 0.001) for (const [a, b] of wob) { const y = a.parent === ringG ? a.position.y : a.position.y + 2; b.position.x += windK * 0.9 * Math.sin(y * 2.1 + t * 9) ; b.position.z += windK * 0.3 * Math.sin(y * 1.3 + t * 7); }
    M.scale.set(1 + windK * 0.05 * Math.sin(t * 6), -1 + windK * 0.06 * Math.sin(t * 4.3), 1);
  }

  // ---------------- overlays ----------------
  const HUD = [];
  const SY = f => (1 - 2 * f) * 16 / 9;
  const hud = (txt, t0, t1, f, frac, opts) => { const s = kit.label(scene, txt, [0, 0, 0], 1, opts); s.visible = false; s.name = txt; HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac }); return s; };
  const tHalf = at(/^half/i, 0, 3.2), t1860 = at(/^1860/, 1, 0.5), tFree = at(/^free/i, 5, 2.6), tSteep = at(/^steep/i, 6, 3.8);
  const tField = at(/^fieldstone/i, 7, 1.4), tBas = at(/^basalt/i, 7, 2.6), tCols = at(/^columns/i, 8, 3.0), tPipes = at(/^organ/i, 10, 0.8);
  const tCalm = at(/^calm/i, 11, 2.4), tGust = at(/^gust/i, 12, 0.6), tShat = at(/^shatters/i, 12, 2.4), tSnap = at(/^snaps/i, 13, 2.4);
  const tFlat = at(/^flat/i, 15, 1.0), tPerch = at(/^perches/i, 15, 2.0), t2021 = at(/^2021/, 16, 3.8);
  hud('FULL RING?', 0.5, tHalf - 0.1, 0.15, 0.1);
  hud('ONLY HALF', tHalf - 0.05, T0(1), 0.15, 0.1, { color: '#ffd2c8' });
  hud('1860s', t1860 - 0.1, T0(2), 0.15, 0.1);
  hud('Kromlau, Saxony', t1860 + 0.6, T0(2), 0.29, 0.066, { color: '#fff1c4' });
  hud('flat footbridge', T0(2) + 0.6, T0(3), 0.15, 0.09);
  hud('dull, flat stripe', T0(3) + 0.9, T0(4), 0.15, 0.09, { color: '#ffd2c8' });
  hud('build the top half', T0(4) + 1.4, T0(5), 0.15, 0.085);
  hud('lake: bottom half', T0(5) + 0.3, T0(6), 0.15, 0.085);
  hud('FREE', tFree - 0.05, T0(6), 0.29, 0.08, { color: '#fff1c4' });
  hud('STEEP!', tSteep - 0.05, T0(7), 0.15, 0.1, { color: '#ffd2c8' });
  hud('fieldstone', tField - 0.05, T0(8), 0.15, 0.09);
  hud('+ dark basalt', tBas - 0.05, T0(8), 0.29, 0.068, { color: '#fff1c4' });
  hud('basalt columns', tCols - 0.3, T0(9), 0.15, 0.09);
  hud('cooled lava', T0(9) + 0.3, T0(10), 0.15, 0.09);
  hud('cracks into columns', T0(9) + 2.0, T0(10), 0.29, 0.066, { color: '#fff1c4' });
  hud('organ pipes', tPipes - 0.05, T0(11), 0.15, 0.09);
  hud('calm water only', tCalm - 0.3, T0(12), 0.15, 0.09);
  hud('one ripple...', tGust, T0(13), 0.15, 0.09, { color: '#ffd2c8' });
  hud('still morning', T0(13) + 0.5, T0(14), 0.15, 0.09);
  hud('SNAP!', tSnap, T0(14), 0.29, 0.08, { color: '#fff1c4' });
  hud('flat on top?', tFlat - 0.05, T0(15) + 2.2, 0.15, 0.09, { color: '#ffd2c8' });
  hud('restored', T0(16) + 1.0, T0(17), 0.15, 0.09);
  hud('2021', t2021 - 0.1, T0(17), 0.29, 0.08, { color: '#fff1c4' });
  hud('protected monument', T0(17) + 0.4, T0(18), 0.15, 0.085);
  hud('look, don\'t walk', T0(17) + 1.6, T0(18), 0.29, 0.068, { color: '#fff1c4' });
  hud('RAKOTZBRÜCKE', T0(18) + 0.3, T0(19), 0.17, 0.095);
  hud('Kromlau, Saxony · 1860s', T0(18) + 0.8, T0(19), 0.3, 0.058, { color: '#fff1c4' });
  const bGus = kit.bubble(scene, 'Perfect now.', [0, 0, 0], 1); bGus.visible = false; bGus.name = 'gus';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';

  // ---------------- timeline ----------------
  const ringK = new Array(NV).fill(1);
  on(t => {
    const gk = prog(t, T0(18) - 0.3, 1.6); setGolden(gk);
    const sc = t >= T0(9) && t < T0(10) ? V3(X2, 0, 0) : V3(0, 0, 0);
    sun.target.position.copy(sc); sun.position.set(sc.x + 120 + 60 * gk, sc.y + 200 - 130 * gk, sc.z + 140); sun.target.updateMatrixWorld();
    const s9 = t >= T0(9) && t < T0(10);

    // ---- hook gold ring (S0) ----
    const tDrop = tHalf - 0.25;
    gold.forEach((m, k) => {
      const a = m.userData.a, low = Math.sin(a) < -0.05; let x = Math.cos(a) * RM, y = RCY + Math.sin(a) * RM;
      const spin = TAU * 2.25 * (1 - prog(t, 0, Math.max(0.5, tHalf - 0.35), ease.out));
      const pop = pk(t, 0.05 + k * 0.012, 0.3);
      m.visible = t < T0(1) && pop > 0.01;
      if (low && t > tDrop) { const d = t - tDrop - Math.abs(Math.cos(a)) * 0.12; if (d > 0) { y -= 14 * d * d; x *= 1 + d * 0.15; } if (y < -0.3) m.visible = false; }
      const settle = prog(t, tHalf + 0.25, 0.9, ease.inOut); if (!low) y -= settle * (RCY - 0.0) * 0;
      m.position.set(x * Math.cos(spin), y, -x * Math.sin(spin)); m.rotation.set(0, spin, a, 'YXZ'); m.scale.setScalar(Math.max(0.01, pop));
    });
    splashes.forEach((m, k) => { const a = Math.PI + (k + 0.5) / splashes.length * Math.PI, d = t - (tDrop + 0.33 + Math.abs(Math.cos(a)) * 0.12); m.visible = t < T0(1) && d > 0 && d < 1.4; if (m.visible) { m.position.set(Math.cos(a) * RM * 1.15, 0.05, (k % 2 - 0.5) * 1.2); m.scale.setScalar(0.4 + d * 2.2); splashM.opacity = 0.9 * (1 - d / 1.4); } });

    // ---- S1: owner points, gardeners dig, plants pop in ----
    ownerArm.rotation.z = 0.2 + Math.sin(t * 2.2) * 0.25; owner.rotation.y = -0.6 + Math.sin(t * 0.8) * 0.3;
    spades.forEach((s, k) => (s.rotation.z = Math.sin(t * 6 + k * 1.5) * 0.5));
    newPlants.forEach(g => { const k = t < T0(1) ? 0 : pk(t, T0(1) + 0.3 + g.userData.t, 0.5); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });

    // ---- plank bridge (S2-S4) ----
    const pOn = t >= T0(2) && t < T0(4) + 1.6;
    pb.visible = pOn;
    if (pOn) {
      planks.forEach((m, k) => {
        const tin = T0(2) + 0.15 + k * 0.045, kin = prog(t, tin, 0.35, ease.out), fly = prog(t, T0(4) + 0.15 + (k % 6) * 0.08, 1.0, ease.in);
        m.visible = t >= tin; m.position.set(m.userData.x, 0.9 + (1 - kin) * 4 + fly * (8 + (k % 5) * 3), (1 - kin) * (k % 2 ? 3 : -3) + fly * (k % 2 ? 6 : -6)); m.rotation.set(fly * (k % 3) * 2, 0, fly * (k % 2 ? 1.5 : -1.5));
      });
      const pg = prog(t, T0(2) + 0.1, 0.5, ease.out), fall = prog(t, T0(4) + 0.3, 0.8, ease.in);
      pposts.forEach(p => { p.scale.y = Math.max(0.01, pg); p.position.y = -1.2 - fall * 6; });
      prail.forEach(r => (r.visible = t > T0(2) + 1.8 && t < T0(4) + 0.3));
    }
    crossers.forEach((p, k) => { const on2 = t > T0(2) + 1.9 && t < T0(4) + 0.1; p.visible = on2; if (on2) { const f = (t - T0(2) - 1.9) * 1.25; p.position.set(k ? 9 - f : -9 + f, 0.97 + Math.abs(Math.sin(t * 7 + k)) * 0.08, k ? -0.45 : 0.45); p.rotation.y = k ? -Math.PI / 2 : Math.PI / 2; } });

    // ---- the ring: build (S4), hop wave (S7), swap (S16) ----
    const ringOn = t >= T0(4);
    const vsStart = T0(4) + 0.6, vsDur = 2.6;
    vs.forEach((m, k) => {
      const mid = (NV - 1) / 2, rank = k <= mid ? k * 2 : (NV - 1 - k) * 2 + 1, t0 = vsStart + (rank / (NV - 1)) * vsDur;
      const kk = ringOn ? prog(t, t0, 0.3, ease.out) : 0;
      m.visible = ringOn && t >= t0 && !(swapIdx.includes(k) && t > T0(16) + 1.3 && t < T0(16) + 2.2);
      let lift = (1 - kk) * 5;
      if (t >= T0(7) && t < T0(8)) { const w = (t - T0(7) - 0.2) * 1.6 - (1 - m.userData.a / Math.PI); const hop = Math.max(0, Math.sin(clamp(w, 0, 1) * Math.PI)); lift += hop * 0.8 * (m.userData.bas && t > tBas - 0.1 ? 1.6 : 1); }
      const sw = swapIdx.indexOf(k); if (sw >= 0 && t > T0(16) + 0.9 && t < T0(16) + 1.3) lift += prog(t, T0(16) + 0.9 + sw * 0.1, 0.35) * 2;
      const r = RM + lift; m.position.set(Math.cos(m.userData.a) * r, Math.sin(m.userData.a) * r, m.userData.home.z);
      ringK[k] = kk;
    });
    const deckOn = t >= vsStart + vsDur;
    deck.forEach((m, k) => { const kk = deckOn ? pk(t, vsStart + vsDur + k * 0.012, 0.3) : 0; m.visible = kk > 0.01; m.scale.x = 0.34 * Math.max(0.01, kk); });
    para.forEach((m, k) => (m.visible = deckOn && t >= vsStart + vsDur + 0.3 + (k >> 1) * 0.012));
    heaps.forEach((m, k) => (m.visible = t >= T0(4) + 0.3 + k * 0.03));
    // basalt columns rise (S8), organ (S10)
    allCols.forEach((m, k) => { const t0 = T0(8) + 0.6 + (m.userData.d % 9) * 0.1 + (k >= spireL.length ? 0.25 : 0); const kk = t < T0(8) ? 0 : prog(t, t0, 0.5, ease.back); m.visible = kk > 0.01; m.scale.y = Math.max(0.01, kk * m.userData.h); });
    organ.forEach((m, k) => { const t0 = T0(10) + 0.2 + m.userData.d * 0.12; const kk = t < T0(10) ? 0 : prog(t, t0, 0.55, ease.back); m.visible = kk > 0.01; m.scale.y = Math.max(0.01, kk * m.userData.h); });
    // halo
    let ho = 0; if (t >= T0(5) && t < T0(6)) ho = prog(t, T0(5) + 0.2, 0.5) * (0.65 + 0.35 * Math.sin(t * 7)); if (t >= tSnap - 0.1 && t < T0(14)) ho = (1 - prog(t, tSnap + 0.4, 0.9)) * 1.0;
    halo.material.opacity = ho; halo.visible = ho > 0.01 && !s9; halo.scale.setScalar(1 + (t >= tSnap - 0.1 && t < T0(14) ? (1 - prog(t, tSnap - 0.1, 0.4, ease.out)) * 0.25 : 0));

    // ---- climber (S6) ----
    climber.visible = t >= T0(6) && t < T0(7);
    if (climber.visible) {
      const u = t - T0(6), try1 = prog(u, 0.2, 1.8, ease.inOut), slip = prog(u, 2.2, 0.6, ease.in), try2 = prog(u, 3.0, 1.6, ease.inOut);
      const a = Math.PI * (0.83 - 0.13 * try1 + 0.12 * slip - 0.09 * try2), r = RO + 0.32;
      climber.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.2); climber.rotation.set(0, 0, a - Math.PI / 2 - (slip > 0 && slip < 1 ? 0.5 : 0.25)); climber.rotation.order = 'YXZ';
    }

    // ---- wind (S12) and calm (S13) ----
    windK = t >= T0(12) && t < T0(13) ? prog(t, tGust - 0.1, 0.5) : t >= T0(13) && t < T0(14) ? (1 - prog(t, T0(13) + 0.2, Math.max(0.6, tSnap - T0(13) - 0.2), ease.inOut)) : 0;
    streaks.forEach((m, k) => { m.visible = windK > 0.02; if (m.visible) { const z = -10 + (k % 14) * 2.2 + Math.floor(k / 14) * 0.7, x = ((k * 7.3 + t * 14) % 60) - 30; m.position.set(x, 0.05, z); m.scale.x = windK; } });
    leaves.forEach((m, k) => { m.visible = windK > 0.05 && t < T0(13) + 0.6; if (m.visible) { const ph = ((t - T0(12)) * 0.55 + k / 50) % 1; m.position.set(lerp(-16, 22, ph), 1 + (k % 7) * 0.9 + Math.sin(t * 5 + k) * 0.6, 4 + (k % 9) * 1.8); m.rotation.set(t * 6 + k, t * 4, k); } });
    waterM.opacity = 0.34 + windK * 0.2;
    const mo = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.1, 0.8) * 0.35 : 0; mistM.opacity = mo;
    mists.forEach((m, k) => { m.visible = mo > 0.01; m.position.x = -24 + k * 5 + (t - T0(13)) * 0.8; m.lookAt(camera.position.x, m.position.y, camera.position.z); });

    // ---- Gus + compass (S14-S15), final (S19) ----
    const cOn = t >= T0(14) && t < T0(16);
    [legA, legB, hinge, pencil].forEach(m => (m.visible = cOn));
    if (!cOn) trace.forEach(m => (m.visible = false));
    let gOn = false;
    gusWings.forEach(w => w.scale.set(1, 1, 1));
    if (cOn) {
      const phi = Math.PI * (1 - prog(t, T0(14) + 0.5, D(14) - 0.6, ease.inOut));
      const C = V3(0, CY, ZC), P = V3(Math.cos(phi) * RTR, CY + Math.sin(phi) * RTR, ZC);
      const Hn = C.clone().add(P).multiplyScalar(0.5).add(V3(0, 0, Math.sqrt(Math.max(0.1, LEG * LEG - (RTR / 2) ** 2))));
      orient(legA, C, Hn, 0.14); orient(legB, P, Hn, 0.14); hinge.position.copy(Hn); pencil.position.copy(P).add(V3(0, 0, 0.1)); pencil.quaternion.setFromUnitVectors(V3(0, -1, 0), C.clone().sub(Hn).normalize().negate().multiplyScalar(-1));
      trace.forEach(m => { m.visible = m.userData.a >= phi - 0.01; m.material = glowGold; });
      if (t >= T0(15)) { const fl = t > tFlat - 0.1; traceTop.forEach(m => (m.material = fl && Math.sin(t * 12) > -0.3 ? redM : glowGold)); }
      gOn = true;
      if (t < T0(15)) {
        gus.position.copy(P).add(V3(0, 0.4, 0.5)); gus.rotation.set(0, 0, 0); gus.rotation.y = phi < Math.PI / 2 ? Math.PI : 0;
        gus.rotation.y = -Math.PI / 2 + 0.0; gus.rotation.set(0, Math.PI / 2 + (phi - Math.PI / 2) * 0.6 - Math.PI, 0);
        gus.userData.flap(t, true); gus.scale.set(1.2, 1.2, 1.2);
      } else {
        const f = prog(t, tPerch - 0.3, 0.8, ease.inOut), A = V3(RTR, CY + 0.4, ZC + 0.5), B = V3(0.3, RO + 0.5, 0.3);
        gus.position.copy(A.clone().lerp(B, f)).add(V3(0, Math.sin(Math.PI * f) * 2.2, 0));
        gus.rotation.set(0, lerp(Math.PI, Math.PI * 1.5 + 0.35, f), 0);
        gus.userData.flap(t, f > 0.02 && f < 0.98); if (f >= 0.98) foldWings();
        const st = prog(t, tPerch + 0.6, 0.4, ease.back); gus.scale.set(1.2, 1.2 * (1 + 0.35 * st), 1.2);
        if (f >= 1) gus.position.y += Math.abs(Math.sin(t * 5)) * 0.04;
      }
    }
    if (t >= T0(19) - 0.05) {
      gOn = true; const k = prog(t, T0(19) - 0.05, 0.7, ease.out);
      gus.scale.setScalar(1.2);
      gus.position.set(FIN.x + 3 * (1 - k), FIN.y + 2.5 * (1 - k), FIN.z - 1.5 * (1 - k));
      // face the camera (three-quarter view)
      const cp = finalCam(clamp((t - T0(19)) / Math.max(0.1, END - T0(19)))).pos, dx = cp[0] - gus.position.x, dz = cp[2] - gus.position.z;
      gus.rotation.set(0, Math.atan2(-dz, dx) - 0.55 + Math.sin(t * 3) * 0.12 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98); if (k >= 0.98) foldWings();
    }
    gus.visible = gOn;
    finRock.visible = t >= T0(19) - 0.1;

    // ---- restoration (S16) ----
    const rOn = t >= T0(16) && t < T0(17);
    const sUp = prog(t, T0(16) + 0.05, 0.6, ease.out), sDn = prog(t, T1(16) - 0.9, 0.7, ease.in);
    scaf.visible = rOn; scaf.position.y = -(1 - sUp) * 12 - sDn * 14;
    workers.forEach((w, k) => { w.visible = rOn && sDn < 0.3; const a = vs[swapIdx[k]].userData.a, r = RO + 1.25; w.position.set(Math.cos(a) * r + (k - 1) * 0.3, Math.sin(a) * r - 0.2 + scaf.position.y, DW / 2 + 0.4); w.rotation.y = Math.sin(t * 2 + k) * 0.8 - Math.PI / 2; });
    newStones.forEach((m, k) => { const s0 = vs[swapIdx[k]]; const d = prog(t, T0(16) + 2.0 + k * 0.2, 0.45, ease.in); m.visible = rOn && t > T0(16) + 1.9 || (t >= T0(17) && false); if (t >= T0(16) + 1.9) m.visible = true; m.position.copy(s0.userData.home).add(V3(0, (1 - d) * 4, 0)); m.position.z = s0.userData.home.z; });
    newStones.forEach((m, k) => { if (t < T0(16) + 1.9) m.visible = false; });
    // keep the restored stones in place for the rest of the film, hide the old ones under them
    if (t >= T0(16) + 2.2) swapIdx.forEach(k => (vs[k].visible = false));
    barrier.visible = t >= T0(17);
    visitors.forEach((p, k) => { p.visible = t >= T0(17); p.userData.arm.rotation.z = 0.4 + Math.sin(t * 1.5 + k) * 0.15; });

    // ---- diorama (S9) ----
    dio.visible = s9;
    if (s9) {
      const u = t - T0(9), cool = prog(u, 0.1, 1.3, ease.inOut), crack = prog(u, 0.9, 0.8, ease.inOut), rise = prog(u, 1.7, 1.6, ease.out);
      lavaM.emissiveIntensity = 1.6 * (1 - cool); 
      cells.forEach((c, i) => { const s = 0.9 * (1 - 0.14 * crack), h = 1.6 + rise * (1 + c.ph * 5) * (Math.hypot(c.x, c.z) < 6 ? 1.4 : 0.8); setInst(lavaHex, i, [c.x, 1.5, c.z], [s * 1.02, h, s * 1.02], Math.PI / 6); });
      lavaHex.instanceMatrix.needsUpdate = true;
      crackM.emissiveIntensity = 1.6 * (1 - cool * 0.8); crackBase.visible = crack > 0.02;
      vent.forEach((m, k) => { const ph = (u * 0.7 + k / 24) % 1; m.position.set(((k * 7) % 22) - 11, 3 + ph * 8, ((k * 5) % 14) - 7); m.scale.setScalar(0.5 + ph * 2); m.visible = cool < 0.95; });
    }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: skim low over the lily pads toward the floating ring
  dir.follow(0, (t, u) => hookCam(t));
  // S1: past the gardeners to the estate owner
  dir.follow(T0(1), (t, u) => { const a = lerp(0.1, 1.5, u), r = lerp(7.5, 5.5, u); return { pos: [OW.x + Math.sin(a) * r, lerp(2.0, 2.9, u), OW.z + Math.cos(a) * r], look: [OW.x - 1, 1.4, OW.z] }; });
  // S2-S3: plank bridge goes in, the camera sinks to the water line
  dir.follow(T0(2), (t, u) => { const tt = clamp((t - T0(2)) / (T0(4) - T0(2))); return { pos: [lerp(17, -3, tt), lerp(6, 0.6, ease.inOut(tt)), lerp(12, 11, tt)], look: [lerp(-2, 0, tt), lerp(1, 0.3, tt), 0] }; });
  // S4-S5: the half ring climbs out of the planks, its reflection closes the circle
  dir.follow(T0(4), (t, u) => { const tt = clamp((t - T0(4)) / (T0(6) - T0(4))), a = lerp(0.4, -0.45, tt), r = lerp(22, 19, tt); return { pos: [Math.sin(a) * r, lerp(3.2, 0.7, tt), Math.cos(a) * r], look: [0, lerp(4, 0.2, tt), 0] }; });
  // S6: side-on to the climber on the steep crown
  dir.follow(T0(6), (t, u) => { const a0 = Math.PI * 0.76, c = V3(Math.cos(a0) * RO, Math.sin(a0) * RO, 0), a = lerp(-0.6, 0.8, u), r = lerp(8, 6.5, u); return { pos: [c.x + Math.sin(a) * r, c.y + lerp(0.2, 2.0, u), Math.cos(a) * r], look: [c.x + 0.6, c.y + 0.4, 0] }; });
  // S7: tracking along the stones of the ring
  dir.follow(T0(7), (t, u) => { const a = Math.PI * lerp(0.86, 0.4, u); const p = V3(Math.cos(a) * RO, Math.sin(a) * RO, 0); return { pos: [p.x * 1.25, p.y * 1.12 + 0.6, 4.6], look: [p.x, p.y, 0] }; });
  // S8: basalt columns shoot up at the right end
  dir.follow(T0(8), (t, u) => ({ pos: [lerp(4.5, 6.5, u), lerp(1.2, 4.5, u), lerp(10, 7.5, u)], look: [RO + 2, lerp(2.5, 5, u), 0] }));
  // S9: diorama orbit
  dir.add({ t0: T0(9), orbit: { center: [X2, 2, 0], radius: 25, radius2: 19, height: 9, height2: 6, a0: -0.7, a1: 0.5, lookY: 2 }, push: 0, drift: 0 });
  // S10: glide past the organ in the water
  dir.follow(T0(10), (t, u) => ({ pos: [lerp(0, -11, u), lerp(1.2, 2.2, u), lerp(15, 12, u)], look: [lerp(-6, -3, u), lerp(2, 3, u), lerp(7, 2, u)] }));
  // S11: dead-on at the water line: the perfect circle
  dir.follow(T0(11), (t, u) => ({ pos: [lerp(-4, 3, u), lerp(0.6, 0.38, u), lerp(33, 19, u)], look: [lerp(-1, 0.5, u), 0.2, 0] }));
  // S12-S13: wind breaks the mirror, then calm locks it again
  dir.follow(T0(12), (t, u) => { const tt = clamp((t - T0(12)) / (T0(14) - T0(12))); return { pos: [lerp(10, -9, tt), lerp(2.0, 0.8, tt), lerp(22, 19, tt)], look: [lerp(1, -1, tt), lerp(1.2, 0.3, tt), 0] }; });
  // S14: Gus swings the compass over the ring
  dir.follow(T0(14), (t, u) => ({ pos: [lerp(9, -5, u), lerp(4.5, 6.5, u), lerp(21, 19, u)], look: [lerp(-1, 1, u), lerp(4.5, 5.5, u), ZC] }));
  // S15: up at the crown, Gus fills the gap
  dir.follow(T0(15), (t, u) => { const a = lerp(1.1, -0.1, u), r = lerp(9, 6.5, u); return { pos: [Math.sin(a) * r, lerp(10.4, 11.6, u), Math.cos(a) * r + 0.5], look: [lerp(3, 0.3, u), RO + 0.9, 0.5] }; });
  // S16: the restoration scaffold
  dir.follow(T0(16), (t, u) => ({ pos: [lerp(12, 6, u), lerp(4, 7, u), lerp(15, 12, u)], look: [0, lerp(5, 6, u), 0] }));
  // S17: behind the visitors at the rope
  dir.follow(T0(17), (t, u) => ({ pos: [lerp(3, 9, u), lerp(2.6, 2.0, u), lerp(15, 8.5, u)], look: [lerp(11, 13, u), lerp(2.2, 1.8, u), lerp(1, 3, u)] }));
  // S18: golden sweep
  dir.add({ t0: T0(18), orbit: { center: [0, 2, 0], radius: 31, radius2: 26, height: 2.5, height2: 6, a0: 0.33, a1: -0.42, lookY: 2.2 }, push: 0, drift: 0, ease: ease.linear });
  // S19: Gus on the bank, the camera eases in beside him
  dir.follow(T0(19), (t, u) => finalCam(u));

  dir.punch([tHalf, t1860, tFree, tSteep, tBas, tCols, tCalm, tShat, tSnap, tPerch, t2021, T0(18) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + bubbles after the camera is placed
  const _v = new THREE.Vector3();
  dir.post.push((t, cam) => {
    syncMirror(t); petalsPost(t, cam);
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    if (t >= tPerch + 0.9 && t < T0(16)) { _v.copy(gus.position).add(V3(0, 2.0, 0)).project(cam); placeHud(bGus, cam, clamp(_v.x + 0.08, -0.8, 0.3), clamp(_v.y * 16 / 9 + 0.15, SY(0.36), SY(0.2)), 0.07, prog(t, tPerch + 0.9, 0.4, ease.back)); }
    else bGus.visible = false;
    if (t >= T0(19) + 0.6) { _v.copy(gus.position).add(V3(0, 1.4, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.16, -0.6, 0.55), SY(0.655), 0.08, prog(t, T0(19) + 0.6, 0.4, ease.back)); }
    else bNext.visible = false;
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  [0, 1, 2, 3, 4].forEach(k => sfx.push({ t: tHalf + 0.1 + k * 0.08, type: 'thud' }));
  sfx.push({ t: T0(4) + 0.6 + 2.6, type: 'ding' }, { t: tFree, type: 'ding' }, { t: tSnap, type: 'ding' }, { t: T0(8) + 0.7, type: 'thud' }, { t: T0(10) + 0.4, type: 'pop' }, { t: tPerch + 0.9, type: 'pop' }, { t: T0(16) + 2.2, type: 'thud' }, { t: T0(19) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`rakotz: pairs ${pairs.length}, bushes ${bushes.length}, canopy ${canopy.length}, lilies ${lilies.length}`);
  return { director: dir, update, sfx };
}

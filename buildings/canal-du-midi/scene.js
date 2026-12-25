// Canal du Midi — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sets live far apart along x (fog hides each from the others):
//  SEA  (S0)            ship sailing round Spain
//  LAND (S1-S4, S7)     ditch over a hill, water draining, the summit feeder channel from the Montagne Noire
//  MTN  (S5-S6)         mountain streams, contour channel, Saint-Ferréol dam + reservoir
//  LOCK (S8-S11)        a single lock: fill, walls buckle, oval walls
//  CNL  (S12, S19)      long canal under plane trees with locks
//  STR  (S13-S14, S20-21) Fonserannes staircase at Béziers
//  TUN  (S15-S17)       Malpas Tunnel + Gus gag
//  AQ   (S18)           aqueduct over a river
import { vnoise, fbm, sstep, withFollow, movRod, setRod, heightfield, forest, waveWater, barge, sailship, chamber, mitreGate, house } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  scene.fog.near = 420; scene.fog.far = 1500;
  const overlays = [];
  const L = (parent, text, pos, h, o) => { const s = kit.label(parent, text, pos, h, o); s.visible = false; overlays.push(s); return s; };
  const B = (parent, text, pos, h) => { const s = kit.bubble(parent, text, pos, h); s.visible = false; overlays.push(s); return s; };
  const grp = (x) => { const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g); return g; };
  const W = (g, x, y, z) => [g.position.x + x, y, z];
  const fieldCol = (x, z, c) => { const n = hash2(Math.floor(x / 55), Math.floor(z / 45)); return c.setHex([0x9ccf7a, 0xb9cf6e, 0xd8c67a, 0x8fbf68, 0xa7c76f, 0xc9b886][Math.min(5, Math.floor(n * 6))]); };
  function hash2(i, j) { return (vnoise(i * 3.17 + 0.5, j * 5.31 + 0.5) + 1) / 2 % 1; }

  on(() => overlays.forEach(o => (o.visible = false)));

  // =====================================================================
  // SEA (S0)
  // =====================================================================
  const SEA = grp(-6000);
  const seaW = waveWater(SEA, P.water, [520, 360], [110, 76], (x, z, t) => 0.9 * (Math.sin(x * 0.13 + t * 2.6 + z * 0.05) * 0.55 + Math.sin(z * 0.21 - t * 2.1 + x * 0.06) * 0.35 + Math.sin((x - z) * 0.31 + t * 3.9) * 0.22));
  const ship = sailship(kit, SEA);
  const cliffs = new THREE.Group(); SEA.add(cliffs);
  const rC = rng(12);
  for (let x = -260; x < 520; x += 9) {
    const h = 18 + rC() * 26, w = 8 + rC() * 10;
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), kit.mat([0xc9b48f, 0xb79f7a, 0xd4c3a0][Math.floor(rC() * 3)]));
    r.scale.set(w, h, 14 + rC() * 8); r.position.set(x, h * 0.35, -52 - rC() * 10); r.rotation.y = rC() * 3; r.castShadow = r.receiveShadow = true; cliffs.add(r);
    if (rC() < 0.6) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x6faa55)); c.scale.set(w * 0.8, 3, 10); c.position.set(x, h * 1.2, -56); cliffs.add(c); }
    if (rC() < 0.25) house(kit, cliffs, [x, h * 1.15, -68], 6, 5, 4, rC() * 3, 0xf6f1e6, 0xd9823b);
  }
  // lighthouse
  kit.box(cliffs, [4, 22, 4], 0xf4f1ea, [120, 30, -58]); kit.box(cliffs, [4.2, 3, 4.2], 0xe8402f, [120, 52, -58]);
  const gulls = []; for (let n = 0; n < 9; n++) { const g = new THREE.Group(); SEA.add(g); const b = kit.box(g, [0.9, 0.5, 0.6], 0xffffff, [0, 0, 0]); const wL = kit.box(g, [0.5, 0.1, 2.2], 0xffffff, [0, 0.3, 0]); g.userData = { wL, ph: n * 1.7, dz: -10 + n * 5, dy: 14 + (n % 3) * 4 }; gulls.push(g); }
  const lblSpain = L(SEA, 'THE LONG WAY ROUND', [0, 0, 0], 6);
  const shipX = t => -40 + t * 15;
  on(t => {
    if (t > T0(1) + 0.5) return;
    const x = shipX(t);
    ship.position.set(x, Math.sin(t * 2.2) * 0.4, 0); ship.rotation.x = Math.sin(t * 1.7) * 0.05; ship.rotation.z = Math.sin(t * 2.3) * 0.03;
    ship.userData.sails.forEach((s, i) => (s.scale.z = 1 + 0.06 * Math.sin(t * 5 + i)));
    seaW.position.set(x + 120, 0, 0); seaW.userData.update(t);
    gulls.forEach(g => { const d = g.userData; g.position.set(x + 30 + Math.sin(t * 0.8 + d.ph) * 20, d.dy + Math.sin(t * 3 + d.ph), d.dz + 10); d.wL.rotation.x = Math.sin(t * 12 + d.ph) * 0.6; });
    lblSpain.position.set(x + 8, 27, -10);
    showPop(lblSpain, t, 1.2, T0(1));
  });

  // =====================================================================
  // LAND (S1-S4, S7): ditch over the watershed hill
  // =====================================================================
  const LAND = grp(0);
  const Hs = x => 45 * Math.exp(-Math.pow(x / 260, 2));
  const rigX = z => 14 * Math.sin(z / 95);                       // feeder channel path (x as function of z, z<0)
  const M = (x, z) => 175 * sstep((-z - 380) / 360) * (0.65 + 0.35 * (fbm(x / 160, z / 160) + 1) / 2);
  const stL = { R: 700 };                                        // dig: trench exists where |x| > R
  const trenchW = z => sstep((10 - Math.abs(z)) / 2.5);
  const hL0 = (x, z) => {
    const nearT = sstep((Math.abs(z) - 12) / 30), nearR = z < 0 ? sstep((Math.abs(x - rigX(z)) - 5) / 20) : 1;
    return Hs(x) + 5 * fbm(x / 70, z / 70) * nearT * nearR + M(x, z) + 1.5;
  };
  const rigMask = (x, z) => (z < -8 && z > -720 ? sstep((3.2 - Math.abs(x - rigX(z))) / 1.2) : 0);
  const hL = (x, z) => {
    let h = hL0(x, z);
    const dug = sstep((Math.abs(x) - stL.R) / 12);
    h = lerp(h, Hs(x) - 3.5, trenchW(z) * dug);
    return h;
  };
  const terrL = heightfield(LAND, [-760, -980, 760, 520], 6, hL, (x, z, y, c) => {
    if (trenchW(z) > 0.05 && Math.abs(x) > stL.R - 6) return c.setHex(Math.abs(z) < 8 ? 0x9a7148 : 0xb08a5e);
    if (y > 120) return c.setHex(0x5b8a49);
    if (y > 70) return c.setHex(0x6f9f52);
    return fieldCol(x, z, c);
  });
  let lastR = stL.R;
  // forest on the mountains + hedgerow trees
  const rL = rng(31), treesL = [];
  for (let n = 0; n < 7000; n++) { const x = -740 + rL() * 1480, z = -960 + rL() * 640; const y = hL0(x, z); if (y > 60 && Math.abs(x - rigX(z)) > 7) treesL.push({ x, y, z, s: 1.4 + rL() * 1.4 }); }
  for (let n = 0; n < 900; n++) { const x = -740 + rL() * 1480, z = -380 + rL() * 880; if (Math.abs(z) < 16 || Math.abs(x - rigX(z)) < 8) continue; if (hash2(Math.floor(x / 55), Math.floor(z / 45)) > 0.3 && (x % 55 + 55) % 55 > 6) continue; treesL.push({ x, y: hL0(x, z), z, s: 1 + rL() }); }
  forest(LAND, treesL, rng);
  // villages
  const rV = rng(77);
  for (const [vx, vz] of [[-420, 70], [330, -90], [-180, -120], [520, 110], [120, 160]]) for (let n = 0; n < 9; n++) {
    const x = vx + (rV() - 0.5) * 50, z = vz + (rV() - 0.5) * 40; house(kit, LAND, [x, hL0(x, z) - 0.5, z], 6 + rV() * 4, 5 + rV() * 3, 4 + rV() * 2, rV() * 3);
  }
  // Riquet obelisk at the summit
  kit.box(LAND, [3, 18, 3], 0xe9e2d4, [18, Hs(18) - 1, -22]);
  const obTop = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3, 4), kit.mat(0xe9e2d4)); obTop.position.set(18, Hs(18) + 18.5, -22); obTop.rotation.y = Math.PI / 4; LAND.add(obTop);
  // spoil heaps along the trench rims (appear as the trench is dug)
  const heapIM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), kit.mat(0xa07a50), 240), heapO = new THREE.Object3D(), heapD = [];
  { const r = rng(99); for (let x = -690; x < 690 && heapD.length < 240; x += 11.5) for (const sd of [-1, 1]) if (heapD.length < 240) { const xx = x + r() * 4; heapD.push({ x: xx, z: sd * (12.5 + r() * 3), sx: 3 + r() * 2, sy: 1.4 + r(), sz: 2.5 + r(), ry: r() * 3 }); } }
  heapIM.count = heapD.length; heapIM.castShadow = heapIM.receiveShadow = true; heapIM.frustumCulled = false; LAND.add(heapIM);
  let lastHeapR = -1e9;
  const updHeaps = () => { if (Math.abs(lastHeapR - stL.R) < 1) return; lastHeapR = stL.R; heapD.forEach((h, i) => { const k = Math.abs(h.x) > stL.R + 4 ? 1 : 1e-3; heapO.position.set(h.x, Hs(h.x) + 0.3, h.z); heapO.rotation.set(0, h.ry, 0); heapO.scale.set(h.sx * k, h.sy * k, h.sz * k); heapO.updateMatrix(); heapIM.setMatrixAt(i, heapO.matrix); }); heapIM.instanceMatrix.needsUpdate = true; };
  updHeaps();
  // diggers + carts along the trench
  const diggers = [];
  for (let n = 0; n < 70; n++) {
    const sd = n % 2 ? 1 : -1, x = sd * (30 + ((n * 37) % 640)), z = (n % 4 < 2 ? 1 : -1) * (3 + (n % 3));
    const p = kit.person(LAND, [x, Hs(x) - 3, z], 1.1); diggers.push({ p, x, z, ph: n * 0.7 });
    const sh = kit.box(p, [0.12, 1.4, 0.12], 0x6b4a32, [0.3, 0.6, 0]); sh.rotation.z = 0.6;
  }
  const carts = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); LAND.add(g);
    kit.box(g, [3.2, 1.2, 2], 0x8a6a4a, [0, 0.8, 0]); kit.box(g, [3, 0.6, 1.8], 0x9c7a55, [0, 2, 0]);
    for (const dz of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 8), kit.mat(0x3a3f47)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.7, dz); g.add(w); }
    const horse = kit.box(g, [2.6, 1.6, 0.9], 0x6b4a32, [3.4, 1, 0]); kit.box(horse, [0.9, 0.9, 0.6], 0x5a3d28, [1.3, 0.5, 0]);
    carts.push({ g, x0: -700 + n * 100, v: (n % 2 ? 1 : -1) * 6, z: n % 2 ? 11 : -11 });
  }
  // water parcels (drain away, S3; feed both ways, S7)
  const NWP = 260, wpIM = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.4, 3), kit.mat(0x5fb0e0, { unique: true, emissive: 0x2a7fb8, emissiveIntensity: 0.6, roughness: 0.3 }), NWP);
  wpIM.frustumCulled = false; LAND.add(wpIM);
  const wpO = new THREE.Object3D(), rW = rng(5);
  const wps = Array.from({ length: NWP }, (_, i) => ({ sd: i % 2 ? 1 : -1, tb: rW(), z: (rW() - 0.5) * 7, v: 9 + rW() * 6 }));
  const pools = [-1, 1].map(s => kit.box(LAND, [80, 1, 14], 0x5fb0e0, [s * 640, Hs(640) - 3.2, 0], { roughness: 0.3 }));
  // trench water skin (S7)
  const skin = []; for (let x = -632; x <= 632; x += 8) { const m = kit.box(LAND, [8.6, 0.5, 15], 0x6fb3d2, [x, Hs(x) - 2.4, 0], { roughness: 0.3 }); m.rotation.z = Math.atan2(Hs(x + 4) - Hs(x - 4), 8); m.visible = false; m.userData.x = x; skin.push(m); }
  // feeder channel water (S7) along rigX
  const rig = []; for (let z = -712; z <= -12; z += 6) { const x = rigX(z), y = Math.max(hL0(x, z - 3), hL0(x, z + 3), hL0(x - 3, z), hL0(x + 3, z)); const ry = Math.atan2(rigX(z + 3) - rigX(z - 3), 6); for (const dx of [-3, 3]) { const e = kit.box(LAND, [1.2, 1.6, 6.4], 0xbfae8c, [x + dx, y - 0.6, z]); e.rotation.y = ry; } const m = kit.box(LAND, [5, 0.6, 6.4], 0x5fb0e0, [x, y - 0.1, z], { roughness: 0.3, emissive: 0x2a7fb8, emissiveIntensity: 0.5 }); m.rotation.y = ry; m.visible = false; m.userData.z = z; rig.push(m); }
  const arrows = [-1, 1].map(s => { const a = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6, 8), kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.4 })); a.rotation.z = -s * Math.PI / 2; a.visible = false; LAND.add(a); return a; });
  const wsum = kit.person(LAND, [3, Hs(3) - 3, -4], 1.1); wsum.visible = false;
  const bucket = kit.box(LAND, [1, 1, 1], 0x6b4a32, [4, 0, -3.5]); bucket.visible = false;
  const bubWhere = B(LAND, "Where'd it go?", [3, Hs(3) + 3, -4], 6);
  const lblSummit = L(LAND, 'SUMMIT ≈ 190 m', [0, 62, -10], 9);
  const lblNoire = L(LAND, 'MONTAGNE NOIRE', [0, 260, -700], 60);

  on(t => {
    if (t < T0(1) - 0.2 || t > T0(8)) return;
    // dig fronts move in from both ends during S1
    stL.R = lerp(700, -30, prog(t, T0(1) + 0.1, D(1) * 0.95, ease.linear));
    if (Math.abs(stL.R - lastR) > 0.5) { terrL.userData.update(); lastR = stL.R; }
    updHeaps();
    diggers.forEach(d => { d.p.visible = Math.abs(d.x) > stL.R - 4 && t < T0(4); d.p.position.y = Hs(d.x) - 3 + Math.abs(Math.sin(t * 6 + d.ph)) * 0.35; d.p.rotation.y = Math.sin(t * 3 + d.ph) * 0.6; });
    carts.forEach(c => { const x = -700 + (((c.x0 + 700) + c.v * t) % 1400 + 1400) % 1400; c.g.position.set(x, hL0(x, c.z) - 0.4, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    // S3: water dumped at the summit drains both ways; S7: continuous feed both ways
    const s3 = t >= T0(3) && t < T0(5), s7 = t >= T0(7) && t < T0(8);
    const feedT = T0(7) + D(7) * 0.45;
    wps.forEach((w, i) => {
      let x = 9999;
      if (s3) { const tb = T0(3) + 0.3 + w.tb * 2.2, a = t - tb; if (a > 0) x = w.sd * (w.v * a + 4 * a * a); }
      else if (s7 && t > feedT) { const a = ((t - feedT) + w.tb * 3) % 3; x = w.sd * (w.v * a + 6 * a * a); }
      const on = Math.abs(x) < 630;
      wpO.position.set(on ? x : 0, on ? Hs(x) - 2.6 + (s7 ? 0.8 : 0) : -500, w.z); wpO.rotation.set(0, 0, -w.sd * 0.1); wpO.scale.setScalar(on ? 1 : 1e-3); wpO.updateMatrix(); wpIM.setMatrixAt(i, wpO.matrix);
    });
    wpIM.instanceMatrix.needsUpdate = true;
    pools.forEach(p => { p.visible = t > T0(3) + 1.2; p.scale.y = 1 + 2 * prog(t, T0(3) + 1.2, 2.5); });
    wsum.visible = bucket.visible = t >= T0(3) && t < T0(5);
    bucket.position.set(4, Hs(4) - 1.5 + 1.2 * (1 - prog(t, T0(3), 0.4)), -3.5); bucket.rotation.z = -1.2 * prog(t, T0(3), 0.4);
    showPop(bubWhere, t, T0(3) + 2.4, T0(4) + 0.4);
    showPop(lblNoire, t, T0(4) + 0.2, T0(5));
    // S7 feeder channel fills from the mountains, then the trench fills both ways
    const fz = lerp(-720, -10, prog(t, T0(7), D(7) * 0.45, ease.linear));
    rig.forEach(m => (m.visible = s7 && m.userData.z < fz));
    const fx = 632 * prog(t, feedT, D(7) * 0.5, ease.out);
    skin.forEach(m => (m.visible = s7 && Math.abs(m.userData.x) < fx));
    arrows.forEach((a, i) => { const s = i ? 1 : -1, x = s * (20 + fx * 0.6); a.visible = s7 && t > feedT; a.position.set(x, Hs(x) + 8, 0); });
    showPop(lblSummit, t, feedT, T0(8));
  });

  // =====================================================================
  // MTN (S5-S6): mountain streams, contour channel, Saint-Ferréol dam
  // =====================================================================
  const MTN = grp(-3000);
  const hM0 = (x, z) => 15 + 0.0016 * z * z + Math.max(0, -x) * 0.06 - Math.max(0, x) * 0.03 + 10 * fbm(x / 60 + 3, z / 60);
  const CHZ = -150;
  const chanMask = (x, z) => (x < -40 && x > -480 ? sstep((3 - Math.abs(z - CHZ)) / 1.2) : 0);
  const hM = (x, z) => hM0(x, z) - 1.4 * chanMask(x, z);
  const terrM = heightfield(MTN, [-560, -330, 420, 330], 7, hM, (x, z, y, c) => c.setHex(y > 95 ? 0x5b8a49 : y > 50 ? 0x6f9f52 : 0x86b862));
  const rM = rng(41), treesM = [];
  for (let n = 0; n < 6500; n++) { const x = -550 + rM() * 960, z = -320 + rM() * 640, y = hM0(x, z); if ((x < 0 && y < 50) || Math.abs(z - CHZ) < 6 || (x > -20 && x < 40)) continue; treesM.push({ x, y, z, s: 1.3 + rM() * 1.5 }); }
  forest(MTN, treesM, rng);
  // contour channel stone edges
  for (let x = -476; x < -40; x += 8) for (const dz of [-3.4, 3.4]) kit.box(MTN, [8.2, 0.8, 0.8], 0xbfae8c, [x + 4, hM0(x + 4, CHZ + dz) - 0.6, CHZ + dz]);
  // streams: dashes flowing down the slope then along the channel into the reservoir
  const streams = [-430, -360, -290, -220, -150].map((xs, i) => { const pts = []; for (let k = 0; k <= 20; k++) { const u = k / 20, z = lerp(-318, CHZ - 3, u), x = xs + 26 * u + 8 * Math.sin(u * 7 + i); pts.push([x, hM0(x, z) + 1.0, z]); } return pts; });
  const chanPts = []; for (let x = -480; x <= -30; x += 10) chanPts.push([x, hM0(x, CHZ) - 0.6, CHZ]);
  chanPts.push([-5, 46, CHZ + 20]);
  const ND = 420, dIM = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 1.3, 3.2), kit.mat(0x8fd8ff, { unique: true, emissive: 0x3aa0e0, emissiveIntensity: 1.0 }), ND);
  dIM.frustumCulled = false; MTN.add(dIM);
  const polyAt = (pts, u) => { const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), lerp(pts[i][2], pts[i + 1][2], k)]; };
  const dO = new THREE.Object3D();
  // dam + reservoir
  const damGeo = new THREE.BoxGeometry(70, 1, 320); damGeo.translate(0, 0.5, 0);
  { const p = damGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5) p.setX(i, p.getX(i) * 0.18); damGeo.computeVertexNormals(); }
  const dam = new THREE.Mesh(damGeo, kit.mat(0xc9b48a, { roughness: 0.95 })); dam.position.set(0, 12, 0); dam.castShadow = dam.receiveShadow = true; MTN.add(dam);
  const crest = kit.box(MTN, [7, 1.2, 320], 0xd9cfb8, [0, 44, 0]);
  const resW = waveWater(MTN, P.water, [520, 420], [60, 50], (x, z, t) => 0.25 * Math.sin(x * 0.2 + t * 2 + z * 0.1));
  resW.position.set(-262, 0, 0);
  const stM = { lvl: 20 };
  const damWorkers = kit.crowd(MTN, 26, [-3, -120, 3, 120], 0, 6);
  const dimMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.4 });
  const dim32 = movRod(MTN, dimMat, 0.7); dim32.visible = false;
  const lbl32 = L(MTN, '32 m', [40, 58, -70], 13);
  const lblSF = L(MTN, 'SAINT-FERRÉOL DAM', [-40, 100, 20], 14);
  on(t => {
    if (t < T0(5) - 0.2 || t > T0(7)) { return; }
    const lit = prog(t, T0(5) + 0.2, 1.0);
    let n = 0;
    streams.forEach((pts, si) => { for (let k = 0; k < 44; k++, n++) { const u = ((t * 0.32 + k / 44 + si * 0.13) % 1); const p = polyAt(pts, u); dO.position.set(...p); dO.scale.setScalar(u < lit ? 1 : 1e-3); dO.updateMatrix(); dIM.setMatrixAt(n, dO.matrix); } });
    for (let k = 0; n < ND; k++, n++) { const u = ((t * 0.14 + k / (ND - 220)) % 1); const p = polyAt(chanPts, u); dO.position.set(...p); dO.scale.setScalar(lit > 0.5 ? 1 : 1e-3); dO.updateMatrix(); dIM.setMatrixAt(n, dO.matrix); }
    dIM.instanceMatrix.needsUpdate = true;
    const rise = t < T0(6) ? 0 : prog(t, T0(6) + 0.1, D(6) * 0.45, ease.out);
    dam.scale.y = Math.max(0.001, 32 * rise); dam.position.y = 15 - 3; dam.visible = rise > 0.01;
    crest.visible = rise > 0.98; crest.position.y = 12 + 32 * rise + 0.3;
    stM.lvl = 17 + 27 * (t < T0(6) ? 0 : prog(t, T0(6) + D(6) * 0.3, D(6) * 0.6, ease.inOut));
    resW.position.y = stM.lvl; resW.userData.update(t);
    damWorkers.forEach((p, i) => { p.visible = rise > 0.98; p.position.set(-1 + (i % 3), 15 + 32 * rise - 0.1, -120 + ((i * 9.3 + t * 3 * (i % 2 ? 1 : -1)) % 240 + 240) % 240); });
    if (t > T0(6) + 1.2) { setRod(dim32, [40, 12, -70], [40, 44, -70], prog(t, T0(6) + 1.2, 0.6)); } else dim32.visible = false;
    showPop(lbl32, t, T0(6) + 1.5, T0(7));
    showPop(lblSF, t, T0(6) + 0.4, T0(7));
  });

  // =====================================================================
  // LOCK (S8-S11)
  // =====================================================================
  const LOCK = grp(3000);
  const Lc = 46, hw = 6.2, HL = 10, WOUT = 15;
  kit.box(LOCK, [700, 6, 600], 0x9ccf7a, [0, -6, 300 + WOUT]);
  kit.box(LOCK, [700, 6, 600], 0x9ccf7a, [0, -6, -300 - WOUT]);
  for (const s of [-1, 1]) {
    kit.box(LOCK, [330, 10, WOUT - hw], 0x9ccf7a, [s * (Lc / 2 + 165), -10, (hw + WOUT) / 2]);
    kit.box(LOCK, [330, 10, WOUT - hw], 0x9ccf7a, [s * (Lc / 2 + 165), -10, -(hw + WOUT) / 2]);
    for (const zz of [hw + 0.4, -hw - 0.4]) kit.box(LOCK, [330, 0.4, 0.8], 0xd8c3a0, [s * (Lc / 2 + 165), -0.2, zz]);
  }
  kit.box(LOCK, [330, 1, 2 * hw], 0x7d8a8f, [-(Lc / 2 + 165), -4, 0]);
  kit.box(LOCK, [330, 1, 2 * hw], 0x7d8a8f, [(Lc / 2 + 165), -HL, 0]);
  kit.box(LOCK, [330, 0.3, 2 * hw], 0x6fb3d2, [-(Lc / 2 + 165), -1.3, 0], { roughness: 0.3 });
  const lowW = kit.box(LOCK, [330, 0.3, 2 * hw], 0x6fb3d2, [(Lc / 2 + 165), -7, 0], { roughness: 0.3 });
  const ch = chamber(kit, LOCK, { Lc, hw, H: HL, Wout: WOUT, N: 18 });
  const wallMats = ch.walls.segs.map(m => m.material);
  const gUp = mitreGate(kit, LOCK, -Lc / 2, hw, HL, -1), gDn = mitreGate(kit, LOCK, Lc / 2, hw, HL, 1);
  const lockBarge = barge(kit, LOCK, 0x2f4a6b, 30, 5);
  // lock keeper's house, keeper, onlookers, plane trees
  house(kit, LOCK, [-12, 0, 24], 10, 7, 6, 0, 0xf1e6cf, 0xc4643c);
  const keeper = kit.person(LOCK, [-Lc / 2 + 1, 0, hw + 3]);
  const lookers = kit.crowd(LOCK, 10, [-14, hw + 3.5, 16, hw + 6], 0, 13);
  for (let x = -150; x <= 150; x += 14) for (const z of [-20, 22]) { if (Math.abs(x + 12) < 10 && z > 0) continue; const g = new THREE.Group(); LOCK.add(g); kit.box(g, [0.9, 9, 0.9], 0xb8a888, [0, 0, 0]); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(4.4, 0), kit.mat(0x5f9a48)); c.position.y = 11; c.scale.y = 1.2; c.castShadow = true; g.add(c); g.position.set(x, 0, z); }
  const foam = []; for (let n = 0; n < 16; n++) foam.push(kit.box(LOCK, [1.2, 0.6, 1.2], 0xf4fbff, [0, 0, 0]));
  const pushArrows = [];
  for (const s of [1, -1]) for (const u of [0.3, 0.5, 0.7]) { const a = new THREE.Mesh(new THREE.ConeGeometry(1.3, 4, 8), kit.mat(0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 })); a.rotation.x = s * Math.PI / 2; a.userData = { s, u }; a.visible = false; LOCK.add(a); pushArrows.push(a); }
  const warn = L(LOCK, '!', [0, 14, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblOval = L(LOCK, 'OVAL LOCK', [0, 20, 0], 5);
  const redC = new THREE.Color(0xe88a70), wallC = new THREE.Color(0xd8c3a0);
  on(t => {
    if (t < T0(8) - 0.2 || t > T0(12)) return;
    // S8 fill: water -7 -> -1.3, barge rides up, upper gate opens
    const fill = t < T0(9) ? prog(t, T0(8) + 0.3, D(8) * 0.65) : 0;
    const lvl = lerp(-7, -1.3, fill);
    lockBarge.visible = t < T0(9);
    lockBarge.position.set(4 - 2 * prog(t, T0(8) + D(8) * 0.85, 0.6), lvl, 0); lockBarge.rotation.z = Math.sin(t * 2) * 0.01;
    gDn.userData.open(0); gUp.userData.open(t < T0(9) ? prog(t, T0(8) + D(8) * 0.82, 0.6) : 0);
    foam.forEach((f, i) => { f.visible = t < T0(9) && fill > 0.02 && fill < 0.98; f.position.set(-Lc / 2 + 2 + (i % 4) * 1.6, lvl + 0.2 + Math.abs(Math.sin(t * 9 + i)) * 0.6, -4 + (i >> 2) * 2.6); });
    keeper.rotation.y = t * 3;
    lookers.forEach((p, i) => (p.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.15));
    // S9-S10 buckle, S11 morph to oval
    const bk = t >= T0(9) ? prog(t, T0(9) + 0.3, 1.4, ease.out) : 0;
    const ov = t >= T0(11) ? prog(t, T0(11) + 0.2, 1.6, ease.inOut) : 0;
    const wob = t >= T0(9) && t < T0(11) ? 0.04 * Math.sin(t * 14) : 0;
    const shape = u => 1 - (0.3 * bk + wob) * (1 - ov) * Math.sin(Math.PI * u) + 0.42 * ov * Math.sin(Math.PI * u);
    ch.set(shape, 0.14 * bk * (1 - ov));
    ch.water.position.y = t < T0(9) ? lvl : lerp(-7, -2, prog(t, T0(11) + 1.2, 1.5));
    const col = wallC.clone().lerp(redC, bk * (1 - ov)); wallMats.forEach(m => m.color.copy(col));
    pushArrows.forEach((a, i) => {
      const { s, u } = a.userData; a.visible = t >= T0(9) + 0.2 && t < T0(12);
      const zw = hw * shape(u) + 1.6, bounce = ov > 0 ? 1.5 * Math.abs(Math.sin(t * 7 + i)) * ov : 0;
      const push = ov > 0 ? 0 : 2 * Math.abs(Math.sin(t * 5 + i));
      a.position.set(-Lc / 2 + u * Lc, 1.8, s * (zw + 3.5 + push + bounce));
    });
    showPop(warn, t, T0(9) + 0.6, T0(11));
    showPop(lblOval, t, T0(11) + 1.4, T0(12));
  });

  // =====================================================================
  // CNL (S12, S19): long canal under plane trees
  // =====================================================================
  const CNL = grp(6000);
  for (const s of [1, -1]) kit.box(CNL, [2800, 2, 445], 0x9ccf7a, [0, -2, s * (9.5 + 222.5)]);
  kit.box(CNL, [2800, 1, 20], 0x7d8a8f, [0, -4, 0]);
  kit.box(CNL, [2600, 0.4, 19], 0x6fb3d2, [0, -0.9, 0], { roughness: 0.3 });
  kit.box(CNL, [2600, 0.2, 4], 0xd9c7a0, [0, 0, 12]); kit.box(CNL, [2600, 0.2, 4], 0xd9c7a0, [0, 0, -12]);
  for (const z of [9.2, -9.2]) kit.box(CNL, [2600, 0.6, 0.6], 0xc8b48c, [0, -0.3, z]);
  // fields beyond
  for (let i = 0; i < 70; i++) { const x = -1300 + (i % 14) * 190, z = (i < 35 ? 1 : -1) * (60 + Math.floor((i % 35) / 14) * 120); kit.box(CNL, [180, 0.2, 110], [0xb9cf6e, 0xd8c67a, 0x8fbf68, 0xc9b886][i % 4], [x, 0.02, z]); }
  // instanced plane trees
  const ptX = []; for (let x = -1290; x <= 1290; x += 10) for (const z of [-15.5, 15.5]) ptX.push([x + (z > 0 ? 5 : 0), z]);
  const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.6, 10, 6), kit.mat(0xb8a888), ptX.length);
  const crownIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(4.6, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), ptX.length);
  { const o = new THREE.Object3D(), c = new THREE.Color(), r = rng(8); ptX.forEach(([x, z], i) => { o.position.set(x, 5, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); trunkIM.setMatrixAt(i, o.matrix); o.position.set(x, 12.5 + r() * 1.5, z * 0.92); o.rotation.set(r(), r() * 3, 0); o.scale.set(1.1, 1.15, 1.1); o.updateMatrix(); crownIM.setMatrixAt(i, o.matrix); crownIM.setColorAt(i, c.setHex([0x5f9a48, 0x6faa55, 0x4f8a3e, 0x74ad55][Math.floor(r() * 4)])); }); }
  [trunkIM, crownIM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; CNL.add(m); });
  // mini locks
  const miniLocks = [];
  for (let x = -1000; x <= 1000; x += 150) {
    const g = new THREE.Group(); g.position.set(x, 0, 0); CNL.add(g);
    for (const s of [1, -1]) { kit.box(g, [30, 1.2, 1.4], 0xd8c3a0, [0, -0.6, s * 9.5]); }
    for (const gx of [-15, 15]) for (const s of [1, -1]) { const b = kit.box(g, [0.8, 2.4, 9.6], 0x6b4a32, [gx, -1.2, s * 4.6]); b.rotation.y = s * 0.25 * Math.sign(gx); kit.box(g, [6, 0.5, 0.5], 0x5a3d28, [gx - 3 * Math.sign(gx), 1.4, s * 9]); }
    house(kit, g, [0, 0, -22.5], 8, 5.5, 5, 0, 0xf1e6cf, 0xc4643c);
    const pin = kit.box(g, [1.4, 1.4, 1.4], 0xff6b3d, [0, 9, -22.5], { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.6 });
    g.userData.pin = pin; miniLocks.push(g);
  }
  const cBarges = [[0x2f4a6b, -900, 6, 4], [0x7a2f2f, -700, -5, -4], [0x2f6b4a, -420, 5, 4], [0x3a3f47, 380, -4, -4], [0x6b4a2f, 520, 5, 4], [0x2f4a6b, 700, -6, -4], [0x9b7fd1, 220, 4, 4]].map(([c, x0, v, z]) => { const b = barge(kit, CNL, c, 26, 4.8); b.userData = { ...b.userData, x0, v, z }; return b; });
  const cyclists = []; for (let n = 0; n < 24; n++) { const g = new THREE.Group(); CNL.add(g); kit.person(g, [0, 0.8, 0], 1); kit.box(g, [1.8, 0.8, 0.2], [0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 3], [0, 0, 0]); g.userData = { x0: -1200 + n * 100, v: (n % 2 ? 1 : -1) * (4 + (n % 3)), z: n % 2 ? 12 : -12 }; cyclists.push(g); }
  const lbl63 = L(CNL, '63 LOCKS', [0, 0, 0], 4.2), lbl240 = L(CNL, '240 km', [0, 0, 0], 4.2);
  const lbl1681 = L(CNL, 'OPENS 1681', [0, 0, 0], 4.2), lblUN = L(CNL, 'UNESCO 1996', [0, 0, 0], 4.2);
  const camXcnl = t => (t < T0(19) ? lerp(-1000, -300, prog(t, T0(12), D(12), ease.linear)) : lerp(250, 560, prog(t, T0(19), D(19), ease.linear)));
  on(t => {
    if (!((t >= T0(12) - 0.2 && t < T0(13)) || (t >= T0(19) - 0.2 && t < T0(20)))) return;
    const cx = camXcnl(t);
    cBarges.forEach(b => { const d = b.userData; b.position.set(-1250 + (((d.x0 + 1250) + d.v * t) % 2500 + 2500) % 2500, -0.4, d.z); b.rotation.y = d.v > 0 ? 0 : Math.PI; });
    cyclists.forEach(g => { const d = g.userData; g.position.set(-1250 + (((d.x0 + 1250) + d.v * t) % 2500 + 2500) % 2500, 0.3, d.z); g.rotation.y = d.v > 0 ? 0 : Math.PI; g.position.y = 0.3 + Math.abs(Math.sin(t * 8 + d.x0)) * 0.08; });
    miniLocks.forEach(g => { const tp = t < T0(19) ? T0(12) + (g.position.x - (-1000) - 60) / 700 * D(12) : -1; const k = tp < 0 ? 1 : prog(t, tp, 0.4, ease.back); g.scale.set(1, Math.max(0.01, k), 1); g.userData.pin.visible = t < T0(19); g.userData.pin.position.y = 9 + Math.sin(t * 4 + g.position.x) * 0.6; });
    // labels ride ahead of the camera, above the canal
    lbl63.position.set(cx + 40, 17.5, -6); lbl240.position.set(cx + 40, 8.5, -6);
    showPop(lbl63, t, T0(12) + 0.5, T0(13)); showPop(lbl240, t, T0(12) + 1.6, T0(13));
    lbl1681.position.set(cx + 34, 16, -4); lblUN.position.set(cx + 34, 7, -4);
    showPop(lbl1681, t, T0(19) + 0.9, T0(20)); showPop(lblUN, t, T0(19) + 2.6, T0(20));
  });

  // =====================================================================
  // STR (S13-S14, S20-S21): Fonserannes staircase, Béziers
  // =====================================================================
  const STR = grp(9000);
  const TOP = 21.5, NCH = 8, CL = 30, GX0 = -120, DROP = TOP / 9, shw = 5.2, SWO = 15;
  const lvlK = k => TOP - DROP * (k + 1);                     // chamber k water level
  const topK = k => TOP - DROP * k + 1.4;                      // chamber k wall top
  const stS = { k: 0 };
  const smooth = x => lerp(TOP + 1.4, 1.4, sstep((x + 135) / 270));
  const stepH = x => { if (x < GX0) return TOP + 1.4; if (x >= GX0 + NCH * CL) return 1.4; return topK(Math.floor((x - GX0) / CL)); };
  const hS0 = (x, z) => {
    let base = smooth(x) + 2.5 * fbm(x / 50, z / 50) * sstep((Math.abs(z) - 25) / 20);
    const town = 52 * Math.exp(-(Math.pow((x - 240) / 150, 2) + Math.pow((z + 260) / 120, 2)));
    return base + town;
  };
  const hS = (x, z) => {
    let h = hS0(x, z);
    const near = sstep((26 - Math.abs(z)) / 8);
    h = lerp(h, lerp(smooth(x), stepH(x), stS.k), near);
    if (stS.k > 0.01 && x > GX0 - 1 && x < GX0 + NCH * CL + 1) h = lerp(h, -6, sstep((13.5 - Math.abs(z)) / 1));
    // canal channels
    if (x < GX0 + 2) h = lerp(h, TOP - 3, sstep((6.5 - Math.abs(z)) / 1.5));
    if (x > GX0 + NCH * CL - 2 && x < 300) h = lerp(h, -2.5, sstep((6.5 - Math.abs(z)) / 1.5));
    // river Orb along z at x ~ 300
    h = lerp(h, -3, sstep((22 - Math.abs(x - 320)) / 8));
    return h;
  };
  const terrS = heightfield(STR, [-420, -420, 520, 300], 4, hS, (x, z, y, c) => (Math.abs(z) < 17 && x > GX0 - 2 && x < GX0 + NCH * CL + 2 && stS.k > 0.5 ? c.setHex(0xd9cfb8) : Math.abs(z) < 30 && x > GX0 - 2 && x < GX0 + NCH * CL + 2 ? c.setHex(0x9ccf7a) : y > 30 ? c.setHex(0xa7c76f) : fieldCol(x, z, c)));
  let lastSk = -1;
  kit.box(STR, [600, 0.4, 13], 0x6fb3d2, [GX0 - 300, TOP - 0.2, 0], { roughness: 0.3 });
  kit.box(STR, [80, 0.4, 13], 0x6fb3d2, [GX0 + NCH * CL + 40, -0.2, 0], { roughness: 0.3 });
  const orb = waveWater(STR, 0x5fa3c6, [44, 720], [8, 90], (x, z, t) => -0.6 + 0.25 * Math.sin(z * 0.15 - t * 4));
  orb.position.set(320, 0, -60);
  const chambers = [];
  for (let k = 0; k < NCH; k++) {
    const g = new THREE.Group(); g.position.set(GX0 + CL * (k + 0.5), topK(k), 0); STR.add(g);
    const Hk = topK(k) - (lvlK(k) - 3.2);
    const c = chamber(kit, g, { Lc: CL, hw: shw, H: Hk, Wout: SWO, N: 12, top: 0xd9cfb8 });
    c.set(u => 1 + 0.4 * Math.sin(Math.PI * u)); c.water.position.y = lvlK(k) - topK(k);
    mitreGate(kit, g, -CL / 2, shw, Hk, -1);
    chambers.push(g);
  }
  const lastGate = new THREE.Group(); lastGate.position.set(GX0 + NCH * CL, topK(NCH - 1), 0); STR.add(lastGate); mitreGate(kit, lastGate, 0, shw, 6, 1);
  // Béziers: houses on the hill + cathedral
  const rB = rng(66);
  for (let n = 0; n < 120; n++) { const x = 150 + rB() * 200, z = -360 + rB() * 200, y = hS0(x, z); if (y < 12) continue; house(kit, STR, [x, y - 0.6, z], 6 + rB() * 5, 5 + rB() * 4, 5 + rB() * 4, rB() * 3, [0xf1e6cf, 0xeadbc0, 0xf6efe0][n % 3], [0xc4643c, 0xd9823b, 0xb5553a][n % 3]); }
  { const cxp = 250, czp = -255, cy = hS0(cxp, czp) - 1; kit.box(STR, [44, 20, 18], 0xd8c3a0, [cxp, cy, czp]); kit.box(STR, [14, 44, 14], 0xd8c3a0, [cxp + 20, cy, czp]); kit.box(STR, [15, 2, 15], 0xbfae8c, [cxp + 20, cy + 44, czp]); }
  const rS = rng(17), treesS = [];
  for (let n = 0; n < 1600; n++) { const x = -410 + rS() * 920, z = -410 + rS() * 700; if (Math.abs(z) < 30 || Math.abs(x - 320) < 30 || (x > 140 && x < 360 && z < -150)) continue; treesS.push({ x, y: hS0(x, z), z, s: 1 + rS() * 1.2 }); }
  forest(STR, treesS, rng);
  const sBarge = barge(kit, STR, 0x7a2f2f, 24, 4.4);
  const sBarge2 = barge(kit, STR, 0x2f6b4a, 24, 4.4);
  const tourists = kit.crowd(STR, 60, [GX0, 16, GX0 + NCH * CL, 22], 0, 21);
  const tourists2 = kit.crowd(STR, 40, [GX0, -22, GX0 + NCH * CL, -16], 0, 22);
  const dim21 = movRod(STR, dimMat, 0.8); dim21.visible = false;
  const lbl21 = L(STR, '21.5 m', [0, 0, 0], 24);
  const uh = B(STR, 'Uh oh…', [0, 0, 0], 5);
  const lbl8 = L(STR, '8 LOCKS', [0, 0, 0], 8), lbl9 = L(STR, '9 GATES', [0, 0, 0], 8);
  const title = L(STR, 'CANAL DU MIDI', [0, 0, 0], 20), sub = L(STR, 'Southern France · 1681', [0, 0, 0], 11);
  const bubNext = B(scene, 'Next?', [0, 0, 0], 2.6);
  const lvlAt = x => (x < GX0 ? TOP : x >= GX0 + NCH * CL ? 0 : lvlK(Math.floor((x - GX0) / CL)));
  const bargeAt = x => { const g = Math.round((x - GX0) / CL), gx = GX0 + g * CL, f = sstep((x - gx + 4) / 8); return lerp(lvlAt(gx - 1), lvlAt(gx + 1), f) - 0.4; };
  on(t => {
    if (!((t >= T0(13) - 0.2 && t < T0(15)) || t >= T0(20) - 0.2)) return;
    const s14 = t >= T0(14);
    stS.k = t >= T0(20) ? 1 : s14 ? prog(t, T0(14), 1.4) : 0;
    if (Math.abs(stS.k - lastSk) > 0.02 || lastSk < 0) { terrS.userData.update(); lastSk = stS.k; }
    chambers.forEach((g, k) => { const tp = T0(14) + 0.1 + k * 0.17; const kk = t >= T0(20) ? 1 : s14 ? prog(t, tp, 0.5, ease.back) : 0; g.visible = kk > 0.01; g.scale.set(1, Math.max(0.01, kk), 1); });
    lastGate.visible = s14;
    // barge: S13 waits at the top edge; S14 descends the staircase; S20+ climbs
    let bx;
    if (!s14) bx = GX0 - 18 + 3 * Math.sin(t);
    else if (t < T0(15)) bx = lerp(GX0 - 16, GX0 + CL * 3.5, prog(t, T0(14) + 1.6, D(14) - 1.4, ease.inOut));
    else bx = lerp(GX0 + CL * 6.5, GX0 + CL * 4.5, prog(t, T0(20), D(20) + D(21), ease.inOut));
    sBarge.position.set(bx, bargeAt(bx), 0); sBarge.rotation.y = 0;
    sBarge2.visible = t >= T0(20); const b2x = GX0 + CL * 1.5; sBarge2.position.set(b2x, lvlK(1) - 0.4, 0); sBarge2.rotation.y = Math.PI;
    tourists.forEach((p, i) => { p.visible = stS.k > 0.9; p.position.y = stepH(p.position.x) + Math.abs(Math.sin(t * 4 + i)) * 0.1; });
    tourists2.forEach((p, i) => { p.visible = stS.k > 0.9; p.position.y = stepH(p.position.x); });
    // S13 drop dimension
    if (t >= T0(13) + 0.6 && t < T0(14)) setRod(dim21, [GX0 + NCH * CL + 30, 0, 12], [GX0 + NCH * CL + 30, TOP, 12], prog(t, T0(13) + 0.6, 0.6)); else dim21.visible = false;
    lbl21.position.set(GX0 + NCH * CL + 30, TOP + 16, 12); showPop(lbl21, t, T0(13) + 1.0, T0(14));
    uh.position.set(GX0 - 26, TOP + 9, 2); showPop(uh, t, T0(13) + 0.5, T0(14));
    lbl8.position.set(GX0 + 40, 42, -30); lbl9.position.set(GX0 + 40, 28, -30);
    showPop(lbl8, t, T0(14) + 1.6, T0(15)); showPop(lbl9, t, T0(14) + 2.6, T0(15));
    title.position.set(GX0 + 120, 72, -10); sub.position.set(GX0 + 120, 46, -10);
    showPop(title, t, T0(20) + 0.6, T0(21)); showPop(sub, t, T0(20) + 1.1, T0(21));
  });

  // =====================================================================
  // TUN (S15-S17): Malpas Tunnel
  // =====================================================================
  const TUN = grp(12000);
  const PX = -58;                                              // west portal x
  const stT = { tube: 0 };
  const hT0 = (x, z) => 2 + 44 * Math.exp(-(Math.pow(x / 95, 2) + Math.pow(z / 150, 2))) + 3 * fbm(x / 40, z / 40);
  const hT = (x, z) => { let h = hT0(x, z); if (x < PX + 1 || x > -PX - 1) { h = lerp(h, 0.5, sstep((15 - Math.abs(z)) / 3)); h = lerp(h, -3, sstep((6.5 - Math.abs(z)) / 1.2)); } return h; };
  const terrT = heightfield(TUN, [-500, -300, 500, 300], 4, hT, (x, z, y, c) => (y > 25 ? c.setHex(0x86b862) : y < -0.5 ? c.setHex(0xa9825a) : fieldCol(x, z, c)));
  const hillMat = terrT.material; hillMat.transparent = true;
  kit.box(TUN, [440, 0.3, 13], 0x6fb3d2, [PX - 220, -1, 0], { roughness: 0.3 });
  kit.box(TUN, [440, 0.3, 13], 0x6fb3d2, [-PX + 220, -1, 0], { roughness: 0.3 });
  const rT = rng(23), treesT = [];
  for (let n = 0; n < 2600; n++) { const x = -490 + rT() * 980, z = -290 + rT() * 580; if (Math.abs(z) < 18 || (x < PX + 20 && x > -330 && z > 0 && z < 130)) continue; treesT.push({ x, y: hT0(x, z), z, s: 1 + rT() * 1.3 }); }
  for (let x = -480; x < -210; x += 11) for (const z of [-19, 19]) treesT.push({ x, y: hT0(x, z), z, s: 2.4 });
  const forestT = forest(TUN, treesT, rng); forestT.material.transparent = true;
  // portal (stone facade with arch) + tunnel tube
  const portal = new THREE.Group(); portal.position.set(PX, 0, 0); TUN.add(portal);
  kit.box(portal, [3, 22, 9], 0xcbb58f, [0, -3, 11]); kit.box(portal, [3, 22, 9], 0xcbb58f, [0, -3, -11]);
  kit.box(portal, [3, 9, 31], 0xcbb58f, [0, 9, 0]);
  for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; const v = kit.box(portal, [3.2, 1.4, 2.4], 0xb79f7a, [0, 3.2 + Math.sin(a) * 6.6, Math.cos(a) * 6.6], { center: true }); v.rotation.x = a - Math.PI / 2; }
  for (const s of [1, -1]) kit.box(portal, [3.1, 3.2 + 0.0, 2.4], 0xb79f7a, [0, 0, s * 6.6]);
  const tubeGeo = new THREE.CylinderGeometry(6.6, 6.6, 1, 16, 1, true, 0, Math.PI); tubeGeo.rotateZ(Math.PI / 2); tubeGeo.rotateX(-Math.PI / 2); tubeGeo.translate(0.5, 0, 0);
  const tube = new THREE.Mesh(tubeGeo, new THREE.MeshStandardMaterial({ color: 0x2a2420, side: THREE.DoubleSide, roughness: 1, emissive: 0xff8a3d, emissiveIntensity: 0.05 }));
  tube.position.set(PX, 3.2, 0); TUN.add(tube);
  const tubeWater = kit.box(TUN, [1, 0.3, 12.6], 0x3f6f86, [PX + 0.5, -1.1, 0]); tubeWater.geometry.translate(0.5, 0, 0);
  const tBarge = barge(kit, TUN, 0x2f6b4a, 22, 4.4);
  const lblMal = L(TUN, 'MALPAS TUNNEL', [PX - 6, 40, 0], 7);
  const drill = []; for (let n = 0; n < 10; n++) drill.push(kit.person(TUN, [0, 0, 0], 1));
  // Gus gag
  const gus = kit.pigeon(scene, 2); gus.visible = false;
  const GP = W(TUN, PX - 4.5, 0.5, -8.2);
  const bCoo = B(scene, 'COO!', [GP[0] + 0.4, GP[1] + 5.2, GP[2]], 3);
  const bEcho = B(scene, 'coo…', [GP[0] + 5, GP[1] + 6.5, GP[2] + 7], 2.6);
  const bHey = B(scene, 'Says who?!', [GP[0] + 0.4, GP[1] + 5.2, GP[2]], 3);
  const bEcho2 = B(scene, 'SAYS WHO?!', [GP[0] + 5, GP[1] + 6.5, GP[2] + 7], 2.6);
  on(t => {
    if (!(t >= T0(15) - 0.2 && t < T0(18))) { gus.visible = gus.visible && t >= T0(20); return; }
    const bore = t >= T0(16) ? prog(t, T0(16) + 0.3, D(16) * 0.55, ease.inOut) : 0;
    const xray = t >= T0(16) && t < T0(17) ? prog(t, T0(16), 0.4) : 0;
    hillMat.opacity = 1 - 0.45 * xray; hillMat.depthWrite = xray < 0.5; forestT.material.opacity = 1 - 0.75 * xray; forestT.material.depthWrite = xray < 0.5;
    const tl = 2 * Math.abs(PX) * bore;
    tube.material.emissiveIntensity = 0.05 + 1.1 * xray; tube.visible = bore > 0.01; tube.scale.x = Math.max(0.01, tl); tubeWater.visible = tube.visible; tubeWater.scale.x = Math.max(0.01, tl);
    portal.visible = t >= T0(16) + 0.4; portal.scale.setScalar(prog(t, T0(16) + 0.4, 0.5, ease.back) || 0.001);
    drill.forEach((p, i) => { p.visible = bore > 0.01 && bore < 0.99; p.position.set(PX + tl - 1 - (i % 3) * 1.4, -0.8 + Math.abs(Math.sin(t * 8 + i)) * 0.3, -3 + (i % 4) * 2); });
    const bx = t < T0(16) ? lerp(PX - 160, PX - 60, prog(t, T0(15) - 0.2, D(15) + 1.2, ease.out)) : t < T0(17) ? lerp(PX - 60, PX + 18, prog(t, T0(16) + D(16) * 0.6, D(16) * 0.45, ease.inOut)) : PX + 14 - (t - T0(17)) * 5;
    tBarge.position.set(bx, -0.5, 0); tBarge.rotation.y = t >= T0(17) ? Math.PI : 0; tBarge.visible = t >= T0(17) || bx < PX + 16;
    showPop(lblMal, t, T0(16) + D(16) * 0.55, T0(17));
    // S17 Gus
    const g0 = T0(17);
    gus.visible = t >= g0;
    if (gus.visible) {
      const k = prog(t, g0, 1.0, ease.out);
      const angry = prog(t, g0 + 2.5, 0.3);
      gus.position.set(GP[0] + lerp(-14, 0, k), GP[1] + lerp(9, 0, k) + (angry > 0 ? Math.abs(Math.sin(t * 14)) * 0.25 : 0), GP[2] + lerp(-8, 0, k));
      gus.rotation.y = lerp(0.6, -1.0, k) + angry * 0.25 * Math.sin(t * 10);
      gus.scale.setScalar(2 * (1 + 0.15 * angry));
      gus.userData.flap(t, k < 0.98 || angry > 0);
    }
    showPop(bCoo, t, g0 + 1.0, g0 + 1.8); showPop(bEcho, t, g0 + 1.8, g0 + 2.5);
    showPop(bHey, t, g0 + 2.5, g0 + 3.1); showPop(bEcho2, t, g0 + 3.1, T0(18));
  });

  // =====================================================================
  // AQ (S18): aqueduct over a river
  // =====================================================================
  const AQ = grp(15000);
  const hA0 = (x, z) => -22 + 22 * sstep((Math.abs(x) - 22) / 55) + 2.5 * fbm(x / 40, z / 40) * sstep((Math.abs(x) - 30) / 30);
  const hA = (x, z) => (Math.abs(x) > 72 ? lerp(hA0(x, z), -3, sstep((6.5 - Math.abs(z)) / 1.5)) : hA0(x, z));
  heightfield(AQ, [-460, -360, 460, 360], 5, hA, (x, z, y, c) => (y < -18 ? c.setHex(0xd9c7a0) : fieldCol(x, z, c)));
  kit.box(AQ, [400, 0.3, 13], 0x6fb3d2, [-75 - 200, -1, 0], { roughness: 0.3 }); kit.box(AQ, [400, 0.3, 13], 0x6fb3d2, [75 + 200, -1, 0], { roughness: 0.3 });
  const river = waveWater(AQ, 0x5fa3c6, [40, 720], [8, 120], (x, z, t) => -20.4 + 0.35 * Math.sin(z * 0.2 - t * 5) + 0.15 * Math.sin(x * 0.6 + z * 0.1 - t * 3));
  const stoneC = 0xd2b98e;
  const aq = new THREE.Group(); AQ.add(aq);
  kit.box(aq, [152, 6, 14], stoneC, [0, -5.2, 0]);                                  // deck
  for (const s of [1, -1]) kit.box(aq, [152, 2.2, 1.6], 0xc8ad80, [0, 0.8, s * 7.6]);    // parapets / towpath walls
  kit.box(aq, [152, 0.3, 11], 0x6fb3d2, [0, -0.9, 0], { roughness: 0.3 });
  for (const px of [-51, -17, 17, 51]) kit.box(aq, [4, 20, 14], stoneC, [px, -25, 0]);
  for (const xc of [-34, 0, 34]) {
    for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12; const v = kit.box(aq, [2.6, 2.2, 14.2], 0xbfa274, [xc + Math.cos(a) * 14.2, -20 + Math.sin(a) * 14.2, 0], { center: true }); v.rotation.z = a + Math.PI / 2; }
    for (const s of [1, -1]) for (const dx of [9.5, 12, 14]) { const yb = -20 + Math.sqrt(Math.max(0, 15.2 * 15.2 - dx * dx)); kit.box(aq, [2.6, -5.2 - yb + 0.2, 14], stoneC, [xc + s * dx, yb, 0]); }
  }
  const aBarge = barge(kit, AQ, 0x2f4a6b, 24, 4.4);
  const rowboats = [0, 1, 2].map(i => { const g = new THREE.Group(); AQ.add(g); kit.box(g, [5, 1, 2], [0xe86a5c, 0xf2c14e, 0xffffff][i], [0, -0.5, 0]); kit.person(g, [0, 0, 0], 0.9); return g; });
  const walkersA = []; for (let n = 0; n < 6; n++) walkersA.push(kit.person(AQ, [0, 0, 0]));
  const rAq = rng(91), treesA = [];
  for (let n = 0; n < 2200; n++) { const x = -450 + rAq() * 900, z = -350 + rAq() * 700; if (Math.abs(z) < 14 || Math.abs(x) < 14) continue; treesA.push({ x, y: hA0(x, z), z, s: 1 + rAq() * 1.4 }); }
  forest(AQ, treesA, rng);
  const lblAq = L(AQ, 'CANAL OVER RIVER', [-10, 10, 0], 5);
  on(t => {
    if (!(t >= T0(18) - 0.2 && t < T0(19))) return;
    river.userData.update(t);
    const bx = lerp(-110, 80, prog(t, T0(18), D(18) + 0.3, ease.linear)); aBarge.position.set(bx, -0.5, 0);
    rowboats.forEach((g, i) => { const z = -300 + (((i * 200 + t * 9) % 600) + 600) % 600; g.position.set(-6 + i * 6, -20.3, z); g.rotation.y = Math.PI / 2; });
    walkersA.forEach((p, i) => p.position.set(-80 + ((i * 30 + t * 1.6 * (i % 2 ? 1 : -1)) % 160 + 160) % 160, 1.9, (i % 2 ? 1 : -1) * 7.6));
    showPop(lblAq, t, T0(18) + 0.8, T0(19));
  });

  // final: Gus on the barge roof at the staircase
  on(t => {
    if (t < T0(20)) return;
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const bp = sBarge.position, len = 24;
    const top = [STR.position.x + bp.x - len * 0.36, bp.y + 3.9, bp.z];
    const k = prog(t, T0(21) - 0.2, 1.3, ease.out);
    gus.visible = t >= T0(21) - 0.2;
    gus.scale.setScalar(1.6);
    gus.position.set(top[0] + lerp(-20, 0, k), top[1] + lerp(16, 0, k), top[2] + lerp(14, 0, k)); gus.rotation.y = 0.5 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    bubNext.position.set(top[0] + 0.6, top[1] + 2.6, top[2]); showPop(bubNext, t, T0(21) + 0.9, 1e9);
  });
  on(t => { if (t < T0(20)) setGolden(0); });

  // sun follows the active set
  const setX = t => t < T0(1) - 0.05 ? SEA.position.x + shipX(t) : t < T0(5) ? 0 : t < T0(7) ? MTN.position.x : t < T0(8) ? 0 : t < T0(12) ? LOCK.position.x : t < T0(13) ? CNL.position.x + camXcnl(t) + 120 : t < T0(15) ? STR.position.x : t < T0(18) ? TUN.position.x : t < T0(19) ? AQ.position.x : t < T0(20) ? CNL.position.x + camXcnl(t) + 120 : STR.position.x;
  on(t => { const x = setX(t); sun.target.position.set(x, 0, 0); sun.position.set(x + (t >= T0(15) && t < T0(18) ? -240 : 0) + 120 + (t >= T0(20) ? 120 * prog(t, T0(20) - 0.3, 1.6) : 0), sun.position.y, 140); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // =====================================================================
  // camera
  // =====================================================================
  const dir = withFollow(new Director(camera));
  const sx = SEA.position.x, mx = MTN.position.x, lx = LOCK.position.x, cn = CNL.position.x, st = STR.position.x, tn = TUN.position.x, aqx = AQ.position.x;
  // S0 chase alongside the ship
  dir.follow(0, (t, u) => { const x = sx + shipX(t), a = lerp(-1.7, 0.85, ease.out(u)), R = lerp(30, 46, u); return { pos: [x + R * Math.sin(a), lerp(5, 11, u), R * Math.cos(a)], look: [x + 2, lerp(7, 10, u), -6] }; });
  // S1 sweep along the ditch as the dig fronts race in
  dir.follow(T0(1), (t, u) => { const R = lerp(700, 70, prog(t, T0(1) + 0.1, D(1) + 0.15, ease.linear)); return { pos: [-R - 55, Hs(-R) + 16, 26], look: [-R + 25, Hs(-R + 25) - 1, 0] }; });
  // S2-S4: low inside the trench toward the summit, rising, tilting to the mountains
  dir.follow(T0(2), (t, u) => {
    if (t < T0(3)) { const k = prog(t, T0(2), D(2) + 0.12, ease.linear), x = -90 + 55 * k; return { pos: [x, Hs(x) + 4.5, 19], look: [x + 30, Hs(x + 30), 0] }; }
    if (t < T0(4)) { const k = prog(t, T0(3), D(3), ease.cruise); return { pos: [lerp(-35, 18, k), lerp(Hs(-35) + 4.5, 64, k), lerp(19, 48, k)], look: [lerp(-5, 4, k), lerp(Hs(-5), 42, k), 0] }; }
    const k = prog(t, T0(4), D(4) + 0.1, ease.cruise); return { pos: [lerp(18, 10, k), lerp(64, 90, k), lerp(48, 60, k)], look: [0, lerp(42, 150, k), lerp(0, -650, k)] };
  });
  // S5 streams on the Montagne Noire slopes
  dir.add({ t0: T0(5), from: { pos: [mx - 440, 92, -90], look: [mx - 360, 66, -210] }, to: { pos: [mx - 250, 84, -80], look: [mx - 180, 60, -190] }, push: 0.05, drift: 0.1 });
  // S6 dam rising, reservoir filling
  dir.add({ t0: T0(6), orbit: { center: [mx - 20, 20, 0], radius: 190, radius2: 150, height: 70, height2: 50, a0: 1.05, a1: 0.45, lookY: 18 }, push: 0 });
  // S7 follow the water down the feeder channel to the summit
  dir.follow(T0(7), (t, u) => {
    const kf = prog(t, T0(7), D(7) * 0.45, ease.linear), fz = lerp(-720, -8, kf);
    if (u < 0.45) { const x = rigX(fz); return { pos: [x + 22, hL0(x, fz) + 13, fz + 34], look: [x, hL0(x, fz), fz - 8] }; }
    const k = prog(u, 0.45, 0.55, ease.cruise); return { pos: [lerp(26, 70, k), lerp(Hs(0) + 18, 95, k), lerp(32, 170, k)], look: [0, lerp(Hs(0), 30, k), lerp(-18, 0, k)] };
  });
  // S8 lock fills
  dir.add({ t0: T0(8), from: { pos: [lx + 50, 20, 14], look: [lx + 4, -4, 0] }, to: { pos: [lx + 8, 10, 12], look: [lx - 8, -2, 0] }, push: 0.05, drift: 0.3 });
  // S9-S10 walls buckle
  dir.add({ t0: T0(9), from: { pos: [lx - 56, 38, 30], look: [lx - 4, -5, 0] }, to: { pos: [lx - 8, 18, 15], look: [lx + 4, -6, 0] }, push: 0.05, drift: 0.4 });
  // S11 oval
  dir.add({ t0: T0(11), orbit: { center: [lx, -4, 0], radius: 38, radius2: 30, height: 46, height2: 36, a0: 0.4, a1: -0.9, lookY: 0 }, push: 0 });
  // S12 fly along the canal under the plane trees
  dir.follow(T0(12), (t, u) => { const x = cn + camXcnl(t); return { pos: [x, 6.5, 3], look: [x + 40, 4, -1] }; });
  // S13 at the top edge looking down the slope
  dir.add({ t0: T0(13), from: { pos: [st - 215, 38, 6], look: [st + 40, 2, -8] }, to: { pos: [st - 150, 26, 30], look: [st + 70, 0, -4] }, push: 0.06, drift: 0.3 });
  // S14 staircase forms; side tracking up the flight
  dir.add({ t0: T0(14), from: { pos: [st + 70, 44, 44], look: [st - 10, 8, 0] }, to: { pos: [st - 60, 40, 46], look: [st - 60, 12, 0] }, push: 0.04, drift: 0.1 });
  // S15-S16 rush toward the hill; x-ray boring; barge into the portal
  dir.follow(T0(15), (t, u) => {
    if (t < T0(16)) { const k = prog(t, T0(15), D(15) + 0.15, ease.linear); return { pos: [tn + lerp(-330, -250, k), 8, 4], look: [tn + PX, 14, 0] }; }
    const k = prog(t, T0(16), D(16), ease.cruise); return { pos: [tn + lerp(80, -150, k), lerp(62, 40, k), lerp(90, 70, k)], look: [tn + lerp(10, -50, k), 0, 0] };
  });
  // S17 Gus at the portal
  dir.add({ t0: T0(17), orbit: { center: [tn + PX - 4, 0, -4], radius: 26, radius2: 15, height: 12, height2: 6, a0: -2.0, a1: -0.75, lookY: 3.2 }, push: 0, drift: 0 });
  // S18 aqueduct
  dir.add({ t0: T0(18), from: { pos: [aqx + 30, -13, 56], look: [aqx, -2, 0] }, to: { pos: [aqx - 32, -9, 30], look: [aqx - 20, -3, 0] }, push: 0, drift: 0.3 });
  // S19 canal, years
  dir.follow(T0(19), (t, u) => { const x = cn + camXcnl(t); return { pos: [x, 4.5 + 2 * u, -5], look: [x + 40, 4.5, 2] }; });
  // S20-S21 golden reveal over the staircase, ending on Gus
  dir.follow(T0(20), (t, u) => {
    const bp = sBarge.position, gx = st + bp.x - 24 * 0.36;
    if (t < T0(21)) { const k = prog(t, T0(20), D(20) + 0.1, ease.cruise); return { pos: [st + lerp(150, 70, k), lerp(20, 42, k), lerp(55, 95, k)], look: [st + lerp(20, -10, k), lerp(14, 28, k), 0] }; }
    const k = prog(t, T0(21), D(21) + 0.8, ease.cruise); return { pos: [gx + lerp(34, 10, k), bp.y + lerp(20, 8, k), lerp(36, 13, k)], look: [gx, bp.y + 4.5, 0] };
  });

  // keep labels/bubbles out of the caption band (42-58% of frame height)
  const baseApply = dir.apply.bind(dir);
  const fwd = new THREE.Vector3(), upv = new THREE.Vector3(), v = new THREE.Vector3();
  dir.apply = t => {
    overlays.forEach(o => { const U = o.userData; if (U._sp && o.position.equals(U._sp)) o.position.copy(U._bp); U._sp = null; });
    const i = baseApply(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(fwd); upv.setFromMatrixColumn(camera.matrixWorld, 1);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    if (globalThis.__dbg) console.error('guard', overlays.filter(o => o.visible).length);
    overlays.forEach(o => {
      if (!o.visible) return;
      let p = o.parent; let vis = true; while (p) { if (!p.visible) vis = false; p = p.parent; } if (!vis) return;
      o.updateWorldMatrix(true, false); const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      v.copy(wp).sub(camera.position); const d = v.dot(fwd); if (d <= 0.5) return;
      const half = d * tanH, y = v.dot(upv), h = new THREE.Vector3().setFromMatrixScale(o.matrixWorld).y;
      const bot = y - o.center.y * h, top = bot + h, band = 0.17 * half;
      if (globalThis.__dbg) console.error('chk', (bot/half).toFixed(2), (top/half).toFixed(2), d.toFixed(1), h);
      if (top < -band || bot > band) return;
      const up = band - bot + 0.02 * half, down = top + band + 0.02 * half;
      const dy = (bot + top) / 2 >= -0.05 * half || up < down ? up : -down;
      const U = o.userData; U._bp = o.position.clone();
      const off = upv.clone().multiplyScalar(dy);
      if (o.parent) { const s = new THREE.Vector3().setFromMatrixScale(o.parent.matrixWorld); off.divide(s); }
      o.position.add(off); U._sp = o.position.clone(); o.updateMatrixWorld();
      if (globalThis.__dbg) console.error('moved', dy.toFixed(2));
    });
    return i;
  };

  // punches
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => re.test(w.w) && w.s >= after) || {}).s;
  dir.punch([T0(2), T0(4), T0(10), T0(15), at(/^32/), at(/^190/), at(/^63/), at(/^240/), at(/^20\b/, T0(13)), at(/^eight/i, T0(14)), at(/^nine/i, T0(14)), at(/^1681/), at(/^1996/), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sfx
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.2, T0(3) + 2.4, T0(6) + 1.5, T0(7) + D(7) * 0.45, T0(11) + 1.4, T0(12) + 0.5, T0(12) + 1.6, T0(13) + 1.0, T0(14) + 1.6, T0(14) + 2.6, T0(17) + 1.0, T0(17) + 1.8, T0(17) + 2.5, T0(17) + 3.1, T0(18) + 0.8, T0(19) + 0.9, T0(19) + 2.6, T0(20) + 0.6, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 0.1 + D(6) * 0.45, type: 'thud' }, { t: T0(9) + 0.6, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(16) + D(16) * 0.55, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Pilatus Railway — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
// The line is built in a "track frame" TF: local x runs up the 48% grade, local y is normal to the track.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, gear, prism } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0) => (WD.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- line geometry ----------------
  const GR = 0.48, TH = Math.atan(GR), CO = Math.cos(TH), SI = Math.sin(TH);
  const L = 360, XT = L * CO, YT = L * SI;
  const W = (s, y = 0, z = 0) => [s * CO - y * SI, s * SI + y * CO, z];
  const TF = new THREE.Group(); TF.rotation.z = TH; scene.add(TF);
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const LOOP0 = 168, LOOP1 = 228;

  // ---------------- terrain ----------------
  const base = x => x < 0 ? 0 : x < XT ? x * GR : x < XT + 45 ? YT : YT - (x - XT - 45) * 0.55;
  const nz = (x, z) => Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(x * 0.051 - z * 0.11) * 0.7 + Math.sin(x * 0.23 + z * 0.19) * 0.3;
  const peaks = [[XT + 12, -55, 48, 16], [XT - 60, -78, 72, 28], [XT + 65, -64, 55, 22], [XT - 165, -110, 64, 38], [XT + 150, -45, 42, 35], [XT - 260, -120, 50, 45]];
  function Hf(x, z) {
    let y;
    const zMin = x < 0 ? -26 : x < XT ? lerp(-26, -3, smooth(0, 30, x)) : -30;
    const inLoop = x > LOOP0 * CO - 4 && x < LOOP1 * CO + 4;
    const zMax = x >= XT ? 30 : inLoop ? 9.5 : 3;
    const b = x < 0 ? 0 : base(x) - 0.45;
    if (z < zMin) { const d = zMin - z; y = b + d * 0.75 + nz(x, z) * Math.min(1, d / 6) * 5; }
    else if (x < 0) y = Math.abs(z) > 8 ? nz(x, z) * 0.25 * Math.min(1, (Math.abs(z) - 8) / 10) : 0;
    else if (z > zMax) { const d = z - zMax; y = Math.max(b - d * 0.5, 0) + nz(x, z) * Math.min(1, d / 6) * 2.5; }
    else y = b;
    for (const [px, pz, h, r] of peaks) y += h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * r * r)) * smooth(-12, -30, z);
    if (x < -80) y = lerp(y, -4, smooth(-80, -94, x));
    return y;
  }
  const col = { grass: new THREE.Color(0x8cc16b), grass2: new THREE.Color(0x7bb35e), rock: new THREE.Color(0x8f8a84), rock2: new THREE.Color(0xaaa49c), sand: new THREE.Color(0xd9c9a3), bed: new THREE.Color(0xb3a58f) };
  terrain(scene, [-260, -380, 660, 300], 6, Hf, (c, y, sl, x, z) => {
    if (x < -84 && y < 0.5) c.copy(col.sand);
    else if (sl > 1.0) c.copy(col.rock);
    else if (y > 150 && sl > 0.45) c.copy(col.rock2);
    else c.copy((Math.floor(x / 23) + Math.floor(z / 17)) % 2 ? col.grass : col.grass2);
  });
  kit.water(scene, [900, 1200], [-420, -0.5, 0]);

  // ---------------- track builder (in any parent whose local x runs along the track) ----------------
  const sleeperM = kit.mat(0x6b5a4a), railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 });
  const rackM = kit.mat(0x6f757c, { metalness: 0.4, roughness: 0.5 }), toothM = kit.mat(0xb9bfc5, { metalness: 0.5, roughness: 0.4 });
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const barGeo = (h, w) => { const g = new THREE.BoxGeometry(1, h, w); g.translate(0.5, 0, 0); return g; };
  const vRackTeeth = [], vRackBars = [], lRack = [];
  function track(parent, s0, s1, z = 0, { bed = true, rackV = false, rackL = false } = {}) {
    const len = s1 - s0, cx = (s0 + s1) / 2;
    if (bed) kit.box(parent, [len, 0.5, 4.2], 0xa89b86, [cx, -0.5, z]);
    const sl = []; for (let s = s0 + 0.45; s < s1; s += 0.9) sl.push({ p: [s, 0.075, z], s: [0.32, 0.15, 3.6] });
    inst(parent, sleeperM, sl, boxG);
    for (const zz of [-1.4, 1.4]) kit.box(parent, [len, 0.16, 0.16], 0, [cx, 0.15, z + zz], { material: railM });
    const sp = []; for (let s = s0 + 0.45; s < s1; s += 1.8) sp.push({ p: [s, 0.285, z], s: [0.3, 0.27, 0.3] });
    if (rackV || rackL) inst(parent, rackM, sp, boxG);
    if (rackV) {
      const tl = []; for (let s = s0 + 0.3; s < s1 - 0.1; s += 0.4) tl.push({ p: [s, 0.79, z], s: [0.2, 0.22, 0.16] });
      const m = inst(parent, toothM, tl, boxG); vRackTeeth.push({ m, list: tl });
      const bar = new THREE.Mesh(barGeo(0.36, 0.16), rackM); bar.position.set(s0, 0.5, z); bar.castShadow = true; parent.add(bar);
      vRackBars.push({ bar, s0, len });
    }
    if (rackL) {
      const tl = []; for (let s = s0 + 0.3; s < s1 - 0.1; s += 0.4) for (const k of [-1, 1]) tl.push({ p: [s, 0.5, z + k * 0.29], s: [0.2, 0.16, 0.22] });
      const m = inst(parent, toothM, tl, boxG);
      const bar = new THREE.Mesh(barGeo(0.16, 0.36), rackM); bar.position.set(s0, 0.5, z); bar.scale.x = len; bar.castShadow = true; parent.add(bar);
      lRack.push(m, bar);
    }
  }
  // main line on the slope, with holes for the demo rack segment, the traverser and the drum
  const DECK = [171.5, 182.5], DRUM = [214, 224];
  for (const [a, b] of [[0, 57], [63, DECK[0]], [DECK[1], DRUM[0]], [DRUM[1], L]]) track(TF, a, b, 0, { rackV: true, rackL: true });
  track(TF, 57, 63, 0, {});
  kit.box(TF, [DECK[1] - DECK[0], 0.5, 4.2], 0xa89b86, [(DECK[0] + DECK[1]) / 2, -0.5, 0]);
  track(TF, DECK[1], DRUM[0], 5, { rackL: true });                                             // passing loop
  kit.box(TF, [L - 0, 0.5, 4.2], 0xa89b86, [L / 2, -0.75, 0]);                                  // bed skirt
  // flat yard at the bottom (Alpnachstad)
  const yard = new THREE.Group(); scene.add(yard);
  track(yard, -70, 0, 0, {});
  kit.box(yard, [0.8, 1.3, 3.2], 0xe8402f, [-70.3, 0, 0]);
  kit.box(TF, [0.8, 1.3, 3.2], 0xe8402f, [L + 0.3, 0, 0]);                                       // buffer stop at the top

  // demo rack segment that turns on its side (s = 57..63)
  const seg = new THREE.Group(); seg.position.set(60, 0.5, 0); TF.add(seg);
  kit.box(seg, [6, 0.36, 0.16], 0, [0, 0, 0], { material: rackM, center: true });
  for (let x = -2.8; x < 2.9; x += 0.4) kit.box(seg, [0.2, 0.22, 0.16], 0, [x, 0.29, 0], { material: toothM, center: true });
  const seg2 = new THREE.Group(); seg.add(seg2);
  for (let x = -2.8; x < 2.9; x += 0.4) kit.box(seg2, [0.2, 0.22, 0.16], 0, [x, -0.29, 0], { material: toothM, center: true });
  for (let x = -2.25; x < 3; x += 1.8) kit.box(TF, [0.3, 0.27, 0.3], 0, [60 + x, 0.15, 0], { material: rackM });

  // traverser deck at the bottom of the passing loop
  kit.box(TF, [11.6, 0.2, 9.4], 0x3d3a36, [177, -0.45, 2.5]);
  const deck = new THREE.Group(); deck.position.set(177, 0, 0); TF.add(deck);
  const deckM = kit.mat(0xf2b632, { unique: true, emissive: 0xf2b632, emissiveIntensity: 0 });
  kit.box(deck, [11, 0.3, 4.2], 0, [0, -0.3, 0], { material: deckM });
  track(deck, -5.5, 5.5, 0, { bed: false, rackL: true });
  for (const z of [-1, 4.2]) kit.box(TF, [11.4, 0.12, 0.2], 0x2b2d31, [177, -0.3, z]);       // traverser runners
  // rotating drum at the top of the loop
  kit.box(TF, [10.6, 0.2, 9.4], 0x3d3a36, [219, -1.6, 2.5]);
  const drum = new THREE.Group(); drum.position.set(219, -0.7, 2.5); TF.add(drum);
  const drumM = kit.mat(0xf2b632, { unique: true, emissive: 0xf2b632, emissiveIntensity: 0 });
  kit.box(drum, [10, 1.4, 8.6], 0, [0, 0, 0], { material: drumM, center: true });
  const faceA = new THREE.Group(); faceA.position.y = 0.7; drum.add(faceA); track(faceA, -5, 5, -2.5, { bed: false, rackL: true });
  const faceB = new THREE.Group(); faceB.position.y = -0.7; faceB.rotation.x = Math.PI; drum.add(faceB);
  const fb2 = new THREE.Group(); fb2.rotation.y = Math.atan(0.5); faceB.add(fb2); track(fb2, -5.6, 5.6, 0, { bed: false, rackL: true });
  // ghost "normal switch" (S10): diverging rails that would cross the rack
  const ghost = new THREE.Group(); TF.add(ghost);
  const ghostM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  for (const zz of [-1.4, 1.4]) kit.rod(ghost, [170, 0.32, zz], [190, 0.32, zz + 5], 0.1, 0, { material: ghostM });
  const clash = []; for (const [s, z] of [[175, 0], [180.6, 1.4], [178.2, 0.95]].slice(0, 2)) clash.push(kit.box(ghost, [0.7, 0.7, 0.7], 0, [s, 0.35, z], { material: ghostM, center: true }));
  ghost.visible = false;

  // ---------------- cars ----------------
  const axleM = kit.mat(0x2b2d31), spokeM = kit.mat(0xe8402f);
  function underframe(g, len, type, cx = 0) {
    kit.box(g, [len, 0.3, 2.9], 0x3b3e44, [cx, 2.05, 0]);
    const wheels = [];
    for (const x of [cx - len / 2 + 1.6, cx + len / 2 - 1.6]) for (const z of [-1.4, 1.4]) {
      const wg = new THREE.Group(); wg.position.set(x, 0.8, z); g.add(wg);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 14), axleM); w.rotation.x = Math.PI / 2; w.castShadow = true; wg.add(w);
      wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.2), spokeM)); wheels.push(wg);
      kit.box(g, [0.6, 1.25, 0.22], 0x4a4e55, [x, 0.8, z * 1.14]);
    }
    for (const x of [cx - len / 2 - 0.1, cx + len / 2 + 0.1]) kit.box(g, [0.3, 0.5, 2.4], 0x2b2d31, [x, 1.85, 0]);
    const cogs = [];
    if (type === 'v') { const c = gear(kit, g, 0.5, 16, 0.16, 0xc9ced3); c.g.position.set(0, 1.36, 0); c.g.rotation.x = Math.PI / 2; cogs.push(c); }
    if (type === 'l') for (const z of [-0.76, 0.76]) { const c = gear(kit, g, 0.42, 14, 0.16, 0xc9ced3); c.g.position.set(0, 0.5, z); cogs.push(c); kit.rod(g, [0, 0.5, z], [0, 2.05, z], 0.08, 0x4a4e55); }
    return { wheels, cogs };
  }
  const roofM = kit.mat(0xf1ece0), winM = kit.mat(0x2d3a46, { roughness: 0.3 }), wedgeM = kit.mat(0x3b3e44), floorM = kit.mat(0xd9cdb5), benchM = kit.mat(0x8a5a3c);
  function stepCar({ color = 0xc8372d, cut = false, steam = false, panto = false } = {}) {
    const g = new THREE.Group(); TF.add(g);
    const len = 10, n = 4, Lc = len / n, wx = Lc * CO, h2 = (wx / 2) * GR, hc = 2.4;
    const uf = steam ? underframe(g, 13, 'l', -1.5) : underframe(g, len, 'l');
    const bodyM = kit.mat(color);
    const fronts = [], ppl = [], comps = [];
    for (let i = 0; i < n; i++) {
      const cg = new THREE.Group(); cg.position.set(-len / 2 + Lc * (i + 0.5), 2.35, 0); cg.rotation.z = -TH; g.add(cg); comps.push(cg);
      prism(cg, [[-wx / 2, -h2], [wx / 2, h2], [-wx / 2, h2]], 2.9, wedgeM);
      kit.box(cg, [wx, 0.12, 2.9], 0, [0, h2, 0], { material: floorM });
      kit.box(cg, [wx, hc, 0.12], 0, [0, h2, -1.44], { material: bodyM });
      for (const x of [-wx / 2 + 0.06, wx / 2 - 0.06]) kit.box(cg, [0.12, hc, 2.9], 0, [x, h2, 0], { material: bodyM });
      kit.box(cg, [wx + 0.16, 0.16, 3.1], 0, [0, h2 + hc, 0], { material: roofM });
      const fw = new THREE.Group(); cg.add(fw);
      kit.box(fw, [wx, 0.9, 0.12], 0, [0, h2, 1.44], { material: bodyM });
      kit.box(fw, [wx, 0.5, 0.12], 0, [0, h2 + hc - 0.5, 1.44], { material: bodyM });
      kit.box(fw, [wx - 0.3, hc - 1.4, 0.1], 0, [0, h2 + 0.9, 1.44], { material: winM });
      fronts.push(fw); if (cut) fw.visible = false;
      kit.box(cg, [wx - 0.4, 0.45, 0.6], 0, [0, h2 + 0.06, -1.05], { material: benchM });
      for (const x of [-0.45, 0.45]) ppl.push(kit.person(cg, [x, h2 + 0.25, -1.0], 0.62));
    }
    let chimney = null, pant = null;
    if (steam) {
      const bg = new THREE.Group(); bg.position.set(-6.5, 2.35, 0); bg.rotation.z = -TH; g.add(bg);
      const bw = 2.7 * CO, bh = (bw / 2) * GR;
      prism(bg, [[-bw / 2, -bh], [bw / 2, bh], [-bw / 2, bh]], 2.9, wedgeM);
      kit.box(bg, [bw, 0.12, 2.9], 0x2b2d31, [0, bh, 0]);
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.6, 14), kit.mat(0x26282c)); boiler.position.set(-0.1, bh + 1.4, 0); boiler.castShadow = true; bg.add(boiler);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.18, 14), kit.mat(0xc9a040)); band.position.set(-0.1, bh + 1.9, 0); bg.add(band);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.3, 10), kit.mat(0x26282c)); ch.position.set(-0.1, bh + 3.3, 0); bg.add(ch);
      chimney = { up: bh + 4.0 };
    }
    if (panto) {
      pant = new THREE.Group(); g.add(pant);
      const xc = len / 2 - Lc / 2 + 1.2;
      for (const z of [-0.5, 0.5]) { kit.rod(pant, [xc - 0.8, 5.2, z], [xc, 5.9, z], 0.05, 0x2b2d31); kit.rod(pant, [xc, 5.9, z], [xc - 0.5, 6.25, z], 0.05, 0x2b2d31); }
      kit.box(pant, [0.2, 0.08, 1.6], 0x2b2d31, [xc - 0.5, 6.22, 0]);
    }
    g.visible = false;
    return { g, ...uf, fronts, ppl, comps, chimney, pant };
  }
  function naiveCar() {
    const g = new THREE.Group(); TF.add(g);
    const uf = underframe(g, 9, 'v');
    kit.box(g, [9, 2.5, 3.0], 0x3f78c0, [0, 2.35, 0]);
    kit.box(g, [9.05, 0.85, 3.05], 0x2d3a46, [0, 3.35, 0], { roughness: 0.3 });
    kit.box(g, [9.3, 0.25, 3.2], 0xf1ece0, [0, 4.85, 0]);
    g.visible = false;
    return { g, ...uf };
  }
  function flatCar() {
    const g = new THREE.Group(); TF.add(g);
    const uf = underframe(g, 10, 'l');
    const bm = kit.mat(0x3f78c0);
    kit.box(g, [10, 0.12, 2.9], 0, [0, 2.35, 0], { material: floorM });
    kit.box(g, [10, 2.6, 0.12], 0, [0, 2.35, -1.44], { material: bm });
    for (const x of [-4.94, 4.94]) kit.box(g, [0.12, 2.6, 2.9], 0, [x, 2.35, 0], { material: bm });
    kit.box(g, [10.2, 0.16, 3.1], 0, [0, 4.95, 0], { material: roofM });
    kit.box(g, [10, 0.5, 0.12], 0, [0, 2.35, 1.44], { material: bm });
    const ppl = []; for (let i = 0; i < 8; i++) { const p = kit.person(g, [0, 2.47, 0], 0.8); p.userData.x0 = -3.6 + i * 1.0; p.userData.z0 = (i % 2 ? -0.5 : 0.4); ppl.push(p); }
    g.visible = false;
    return { g, ...uf, ppl };
  }
  const naive = naiveCar();
  const redA = stepCar({ panto: true });
  const redB = stepCar();
  const redS = stepCar({ cut: true });
  const steamC = stepCar({ color: 0x2f5d3a, steam: true });
  const flat = flatCar();
  // cars on the traverser ride with the deck
  TF.remove(redB.g); deck.add(redB.g);

  // ---------------- context: base station, lake, village ----------------
  kit.box(scene, [46, 0.6, 3], 0xd9d4cb, [-27, 0, -4.4]);
  const chalet = (x, z, w, d, h, c = 0xe9dcc3, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, Hf(x, z), z); g.rotation.y = ry; scene.add(g);
    kit.box(g, [w, h, d], c, [0, 0, 0]);
    kit.box(g, [w + 0.1, h * 0.18, d + 0.1], 0x2d3a46, [0, h * 0.45, 0], { roughness: 0.3 });
    const r = prism(g, [[-d / 2 - 0.8, 0], [d / 2 + 0.8, 0], [0, d * 0.45]], w + 1.2, kit.mat(0x8a4a3a)); r.rotation.y = Math.PI / 2; r.position.y = h;
    return g;
  };
  chalet(-28, -12, 22, 8, 6);
  const rv = rng(9);
  for (let n = 0; n < 26; n++) {
    const x = -75 + rv() * 125, z = 22 + rv() * 100;
    if (x > 0 && z < 40) continue;
    chalet(x, z, 6 + rv() * 5, 5 + rv() * 3, 3 + rv() * 3, [0xe9dcc3, 0xf4efe6, 0xd8c3a0][n % 3], rv() * 0.6);
  }
  const crowd = kit.crowd(scene, 26, [-48, -5.6, -6, -3.4], 0.6, 5);
  const boats = [];
  for (let n = 0; n < 5; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3.2, 1.4, 9], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.box(g, [2.6, 1.6, 3.5], 0xf4efe6, [0, 0.8, -1]);
    boats.push({ g, x: -120 - n * 28, v: [6, -5, 7, -4, 5][n], z0: n * 90 });
  }
  on(t => boats.forEach(b => { const z = -200 + (((b.z0 + b.v * t) % 400) + 400) % 400; b.g.position.set(b.x, 0, z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // summit: hotel, round building, terrace, station canopy
  const PY = YT - 0.45;
  { const g = new THREE.Group(); g.position.set(XT + 20, PY, -17); scene.add(g);
    kit.box(g, [26, 12, 14], 0xe9dcc3, [0, 0, 0]);
    for (let y = 2; y < 11; y += 3) kit.box(g, [26.1, 1.1, 14.1], 0x2d3a46, [0, y, 0], { roughness: 0.3 });
    const r = prism(g, [[-8, 0], [8, 0], [0, 5]], 27, kit.mat(0x8a4a3a)); r.rotation.y = Math.PI / 2; r.position.y = 12; }
  { const g = new THREE.Group(); g.position.set(XT + 24, PY, 15); scene.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 8, 20), kit.mat(0xf4efe6)); c.position.y = 4; c.castShadow = c.receiveShadow = true; g.add(c);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(8.05, 8.05, 2, 20), kit.mat(0x2d3a46, { roughness: 0.3 })); b.position.y = 5; g.add(b);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 0.6, 20), kit.mat(0x8a4a3a)); r.position.y = 8.3; g.add(r); }
  const topCrowd = kit.crowd(scene, 22, [XT + 6, 2, XT + 34, 7], PY, 12);
      kit.box(TF, [14, 0.9, 2.2], 0xd9d4cb, [L - 7, 0, -3.3]);

  // trees + rocks
  const tr = rng(21), trees = [], trunks = [], rocks = [];
  for (let n = 0; n < 1400 && trees.length < 520; n++) {
    const x = -84 + tr() * (XT + 60), z = -150 + tr() * 300;
    if (x < 0 && z > -24 && z < 22) continue;
    if (x >= 0 && z > -9 && z < (x > LOOP0 * CO - 8 && x < LOOP1 * CO + 8 ? 15 : 9)) continue;
    if (x > XT - 6 && Math.abs(z) < 34) continue;
    const y = Hf(x, z), sl = Math.abs(Hf(x + 2, z) - y) / 2 + Math.abs(Hf(x, z + 2) - y) / 2;
    if (sl > 0.9 || y > YT - 15 || y < 0.2 && x < -70) continue;
    const s = 0.8 + tr() * 0.8;
    trees.push({ p: [x, y + 1.0 * s + 2.2 * s, z], s: [s, s, s], r: tr() * 3 }); trunks.push({ p: [x, y + 0.6 * s, z], s: [s, s, s] });
  }
  inst(scene, kit.mat(0x4f8a4a), trees, new THREE.ConeGeometry(1.6, 4.5, 6));
  inst(scene, kit.mat(0x8a6a4a), trunks, new THREE.CylinderGeometry(0.25, 0.3, 1.2, 5));
  for (let n = 0; n < 420; n++) {
    const s = 3 + tr() * (L - 6), side = tr() < 0.6 ? -1 : 1, z = side * (4.6 + tr() * 9);
    const sw = W(s); if (side > 0 && s > LOOP0 - 8 && s < LOOP1 + 8) continue;
    const sc = 0.35 + tr() * tr() * 1.4;
    rocks.push({ p: [sw[0], Hf(sw[0], z) + sc * 0.4, z], s: [sc * 1.3, sc, sc], r: tr() * 3, rx: tr() });
  }
  inst(scene, kit.mat(0x9a948c), rocks, new THREE.IcosahedronGeometry(1, 0));

  // catenary (S18)
  const poles = [], wires = [], arms = [];
  let prevTop = null;
  for (let s = 6; s < L - 8; s += 15) {
    const g0 = W(s, 0, -2.7), wire = W(s, 6.3, 0), top = [g0[0], wire[1] + 0.9, -2.7];
    poles.push({ m: kit.rod(scene, g0, top, 0.13, 0x6f757c), s });
    arms.push({ m: kit.rod(scene, top, [wire[0], wire[1] + 0.9, 0], 0.06, 0x6f757c), s });
    if (prevTop) wires.push({ m: kit.rod(scene, prevTop, wire, 0.04, 0x2b2d31), s });
    prevTop = wire;
  }
  [...poles, ...wires, ...arms].forEach(o => (o.m.visible = false));

  // smoke puffs (S17)
  const smokeM = kit.mat(0xeeeeee, { unique: true });
  const puffs = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), smokeM); m.visible = false; scene.add(m); puffs.push(m); }
  // sparks (S3)
  const sparkM = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 1.2 });
  const sparks = []; for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), sparkM); m.visible = false; TF.add(m); sparks.push(m); }

  // Gus + crumb
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const crumb = kit.box(scene, [0.14, 0.1, 0.14], 0xf2c14e, [0, 0, 0], { center: true }); crumb.visible = false;

  // ---------------- overlays ----------------
  const HUD = [];
  const hud = (text, sx, sy, frac, t0, t1, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.name = text; s.visible = false; HUD.push({ s, sx, sy, frac, t0, t1 }); return s; };
  const tLoch = T0(8) + 0.7, t1889 = at(/1889/, T0(17)) ?? T0(17) + 1.0, t46 = at(/^4/, T0(17) + 1.5) ?? T0(17) + 3.2;
  const t1937 = at(/1937/, T0(18)) ?? T0(18) + 1.2, t1600 = at(/1,?600|^1$/, T0(18) + 2) ?? T0(18) + 4.5;
  hud('48%', 0, 0.7, 0.16, 0.5, T0(1));
  hud('LOCHER RACK', 0, 0.72, 0.1, tLoch, T0(9));
  hud('TRAVERSER', 0, 0.72, 0.1, T0(12) + 0.4, T0(12) + 2.4);
  hud('ROTATING DRUM', 0, 0.72, 0.1, T0(12) + 2.5, T0(13));
  hud('SEATS STAY LEVEL', 0, 0.72, 0.09, T0(15) + 1.6, T0(16));
  hud('1889', 0, 0.72, 0.12, t1889, T0(18));
  hud('4.6 km', 0, -0.68, 0.1, t46, T0(18));
  hud('1937', 0, 0.72, 0.12, t1937, T0(19));
  hud('1,635 m CLIMB', 0, -0.68, 0.09, t1600, T0(19));
  hud('PILATUS RAILWAY', 0, 0.74, 0.1, T0(19) + 0.6, END + 1);
  hud('Switzerland · 1889', 0, 0.42, 0.06, T0(19) + 1.1, END + 1);
  const warn = kit.label(scene, '!', [0, 0, 0], 1.0, { color: '#ff4a2e', stroke: '#ffffff' }); warn.name = 'warn'; warn.visible = false;
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 2.2); whoa.name = 'whoa'; whoa.visible = false;
  const xLbl = kit.label(scene, 'X', [0, 0, 0], 2.4, { color: '#ff4a2e', stroke: '#ffffff' }); xLbl.name = 'x'; xLbl.visible = false;
  const rude = kit.bubble(scene, 'Rude!', [0, 0, 0], 0.75); rude.name = 'rude'; rude.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.2); nextB.name = 'next'; nextB.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const place = (o, s, y = 0, z = 0) => o.position.set(...W(s, y, z));
  const spinCar = (c, s, extra = 0) => { c.wheels.forEach(w => (w.rotation.z = -s / 0.5 - extra)); c.cogs.forEach((cg, i) => (cg.rot.rotation.y = (i % 2 ? -1 : 1) * s / 0.45)); };

  // motion paths
  const slip = t => 16 * clamp(t - T0(2) - 0.2, 0, T0(4) - T0(2) - 0.2);
  const sN = t => {
    if (t < T0(3)) return 5 + 6.5 * prog(t, T0(1) + 0.2, D(1) + 0.8, ease.inOut);
    if (t < T0(4)) return 11.5 - 8 * prog(t, T0(3) + 0.3, D(3) - 0.2, ease.inOut);
    if (t < T0(5)) return 4.5 + 25 * prog(t, T0(4) + 0.6, D(4) + 0.2, ease.inOut);
    if (t < T0(6)) return 29.5 + 1.5 * prog(t, T0(5), 1.2, ease.out);
    return 31 - 29 * prog(t, T0(6) + 0.2, D(6), ease.in);
  };
  const SG = 80.6, TC = T0(16) + 3.0;
  const sA = t => {
    if (t < T0(9)) return 46;
    if (t < T0(16)) return 46 + 20 * prog(t, T0(9), D(9) + 0.4, ease.linear);
    if (t < T0(18)) return t < TC ? lerp(67, SG - 0.3, prog(t, T0(16), 3.0, ease.linear)) : SG - 0.3 + 0.7 * (t - TC);
    if (t < T0(19)) return 200 + 75 * prog(t, T0(18), D(18) + 0.5, ease.linear);
    return L - 45 + 39 * prog(t, T0(19), D(19) + 0.4, ease.out);
  };
  const sSt = t => 150 + 45 * prog(t, T0(17), D(17) + 0.4, ease.linear);
  const chimneyW = s => { const Y = steamC.chimney.up; return new THREE.Vector3(...W(s - 6.5 + Y * SI, 2.35 + Y * CO, 0)); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    crowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -48 + (((x0 + 48) + t * (1.2 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 42 + 42) % 42; });
    topCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = XT + 6 + (((x0 - XT - 6) + t * (0.8 + (n % 3) * 0.3)) % 28 + 28) % 28; });

    // racks: vertical rack grows in S4, Locher rack from S7
    const front = t < T0(4) ? -1 : L * prog(t, T0(4), 1.6, ease.in);
    const vOn = t < T0(7) + 0.9;
    vRackTeeth.forEach(({ m, list }) => { m.visible = vOn && front > 0; m.count = Math.max(0, list.filter(o => o.p[0] < front).length); });
    vRackBars.forEach(({ bar, s0, len }) => { const k = clamp((front - s0) / len); bar.visible = vOn && k > 0; bar.scale.x = Math.max(0.01, len * k); });
    lRack.forEach(m => (m.visible = !vOn));
    seg.visible = front > 60 || !vOn;
    seg.rotation.x = Math.PI / 2 * prog(t, T0(7) + 0.05, 0.9, ease.inOut);
    seg2.visible = t >= T0(8) + 0.1; seg2.scale.set(1, Math.max(0.01, prog(t, T0(8) + 0.1, 0.6, ease.back)), 1);

    // naive car S1-S6
    naive.g.visible = t >= T0(1) && t < T0(7);
    if (naive.g.visible) {
      const s = sN(t); naive.g.position.set(s, 0, 0);
      naive.wheels.forEach(w => (w.rotation.z = -s / 0.5 - slip(t)));
      const cg = naive.cogs[0]; cg.g.visible = t >= T0(4) + 0.3; kit.popScale(cg.g, prog(t, T0(4) + 0.3, 0.4, ease.back)); cg.g.rotation.x = Math.PI / 2;
      cg.rot.rotation.y = s / 0.55;
      const lift = t >= T0(5) ? prog(t, T0(5) + 1.0, 1.4, ease.inOut) * 0.55 * (t < T0(6) + 0.3 ? 1 : 1) : 0;
      cg.g.position.y = 1.36 + lift + (lift > 0.05 && t < T0(6) ? Math.sin(t * 45) * 0.05 : 0);
      naive.g.rotation.z = t >= T0(5) && t < T0(6) ? Math.sin(t * 38) * 0.012 * prog(t, T0(5) + 1.2, 0.5) : 0;
    }
    // sparks at the wheel/rail contact while slipping
    sparks.forEach((m, i) => {
      const on = t >= T0(2) + 0.3 && t < T0(4); m.visible = on;
      if (!on) return;
      const ph = ((t * 2.4 + i / sparks.length) % 1), s = sN(t);
      const wx = [3.4, -3.4][i % 2] * (i % 4 < 2 ? 1 : 1), zz = i % 4 < 2 ? 1.4 : -1.4;
      m.position.set(s + wx - 0.4 - ph * 2.2, 0.32 + Math.sin(ph * Math.PI) * 0.9 * (0.5 + (i % 3) * 0.3), zz + (i % 2 ? 1 : -1) * ph * 0.6);
    });

    // red car A: S7-S16 Locher demo + Gus gag, S18-S20 electric
    redA.g.visible = (t >= T0(7) && t < T0(17)) || t >= T0(18);
    if (redA.g.visible) { const s = sA(t); redA.g.position.set(s, 0, 0); spinCar(redA, s); }
    redA.pant.visible = t >= T0(18);
    // red car B on the traverser (S10-S12)
    redB.g.visible = t >= T0(12) && t < T0(13);
    if (redB.g.visible) spinCar(redB, 0);
    const dz = t >= T0(12) && t < T0(13) ? 5 * prog(t, T0(12) + 0.3, 1.8, ease.inOut) : 0;
    deck.position.z = dz;
    drum.rotation.x = t >= T0(12) && t < T0(13) ? Math.PI * prog(t, T0(12) + 2.5, 2.6, ease.inOut) : 0;
    deckM.emissiveIntensity = t >= T0(11) && t < T0(13) ? 0.25 + 0.25 * Math.sin((t - T0(11)) * 9) : 0;
    drumM.emissiveIntensity = t >= T0(12) + 2.3 && t < T0(13) ? 0.3 : 0;
    ghost.visible = t >= T0(10) + 0.3 && t < T0(12);
    ghostM.emissiveIntensity = 0.3 + 0.5 * Math.max(0, Math.sin((t - T0(10)) * 8));
    clash.forEach((c, i) => { c.visible = t >= T0(10) + 1.0 + i * 0.4; c.scale.setScalar(1 + 0.25 * Math.sin(t * 10 + i)); });

    // flat car (S13-S14): passengers slide into a pile
    flat.g.visible = t >= T0(13) && t < T0(15);
    if (flat.g.visible) {
      flat.g.position.set(120, 0, 0);
      flat.ppl.forEach((p, i) => {
        const k = prog(t, T0(14) + 0.6 + (7 - i) * 0.12, 1.1, ease.in);
        p.position.set(lerp(p.userData.x0, -4.4 + (i % 4) * 0.45, k), 2.47 + (i >= 4 ? k * 0.7 : 0), lerp(p.userData.z0, (i % 2 ? -0.6 : 0.6), k));
        p.rotation.z = lerp(0, 1.25, k); p.rotation.x = Math.sin(t * 6 + i) * 0.05;
      });
    }
    // stepped cut-away car (S15)
    redS.g.visible = t >= T0(15) && t < T0(16);
    if (redS.g.visible) {
      redS.g.position.set(120, 0, 0);
      redS.comps.forEach((c, i) => kit.popScale(c, prog(t, T0(15) + 0.2 + i * 0.3, 0.45, ease.back)));
      redS.ppl.forEach((p, i) => { p.position.y = (p.userData.y0 ?? (p.userData.y0 = p.position.y)) + Math.abs(Math.sin(t * 5 + i)) * 0.04; });
    }
    // steam car (S17) + smoke
    steamC.g.visible = t >= T0(17) && t < T0(18);
    if (steamC.g.visible) { const s = sSt(t); steamC.g.position.set(s, 0, 0); spinCar(steamC, s); }
    puffs.forEach((m, i) => {
      const life = 3.6, age = ((t - T0(17)) - i * life / puffs.length);
      const a = ((age % life) + life) % life, tb = t - a;
      m.visible = steamC.g.visible && tb >= T0(17);
      if (!m.visible) return;
      const p = chimneyW(sSt(tb)); m.position.set(p.x - 1.0 * a, p.y + 2.0 * a, p.z + 0.5 * a + Math.sin(i) * 0.3 * a);
      m.scale.setScalar((0.6 + a * 0.9) * (1 - smooth(life * 0.7, life, a)));
    });
    // catenary grows (S18+)
    const cat = s => prog(t, T0(18) + 0.2 + (s / L) * 2.4, 0.35, ease.out);
    poles.forEach(o => kit.growRod(o.m, t >= T0(18) ? cat(o.s) : 0));
    arms.forEach(o => kit.growRod(o.m, t >= T0(18) ? cat(o.s + 3) : 0));
    wires.forEach(o => kit.growRod(o.m, t >= T0(18) ? cat(o.s + 6) : 0));

    // Gus
    let gOn = false;
    if (t >= T0(2) - 0.1 && t < T0(4)) {
      gOn = true; gus.scale.setScalar(0.9); const s = sN(t), k = prog(t, T0(2) - 0.1, 0.8, ease.out);
      const a = new THREE.Vector3(...W(s + 12, 7, 7)), b = new THREE.Vector3(...W(s + 4.65, 2.36, 0.9));
      gus.position.copy(a.lerp(b, k)); gus.position.y += t > T0(3) ? Math.abs(Math.sin(t * 14)) * 0.12 : 0;
      gus.rotation.set(0, -Math.PI / 2 + (t > T0(3) ? Math.sin(t * 9) * 0.3 : 0), 0); gus.userData.flap(t, k < 0.98 || t > T0(3) + 0.3);
    } else if (t >= T0(16) && t < T0(17)) {
      gOn = true; gus.scale.setScalar(0.6);
      const base = new THREE.Vector3(...W(SG, 0.58, 0));
      if (t < TC) {
        gus.position.copy(base); gus.rotation.set(0, -Math.PI / 2, (Math.sin(t * 11) > 0.2 ? -0.45 : 0)); gus.userData.flap(t, false);
      } else {
        const k1 = prog(t, TC, 0.35, ease.out), k2 = prog(t, TC + 0.45, 1.3, ease.out);
        const p = base.clone(); p.z += 0.9 * k1; const up = new THREE.Vector3(...W(SG - 1.0, 0.05, 2.1));
        gus.position.copy(p.lerp(up, k2)); gus.rotation.set(0, -Math.PI / 2 + k1 * 0.8, -0.3 * k1 * (1 - k2)); gus.userData.flap(t, k2 > 0.01 && k2 < 0.95);
      }
      crumb.visible = t < TC; crumb.position.set(...W(SG, 0.63, 0.32));
    } else if (t >= T0(20) - 0.05) {
      gOn = true; gus.scale.setScalar(1.3); const k = prog(t, T0(20) - 0.05, 1.3, ease.out);
      const a = new THREE.Vector3(...W(L - 30, 14, 12)), b = new THREE.Vector3(...W(L - 3.26, 5.07, 0.6));
      gus.position.copy(a.lerp(b, k)); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    if (!(t >= T0(16) && t < T0(17))) crumb.visible = false;
    gus.visible = gOn;

    // world-anchored overlays
    const sn = sN(t);
    warn.position.set(...W(sn - 0.3, 2.7, 0.9)); vis(warn, t, T0(5) + 1.2, T0(6)); if (warn.visible) pop(warn, t, T0(5) + 1.2);
    whoa.position.set(...W(sn + 1, 5.6, 1.0)); vis(whoa, t, T0(6) + 0.5, T0(7)); if (whoa.visible) pop(whoa, t, T0(6) + 0.5);
    xLbl.position.set(...W(176, 2.6, 0.7)); vis(xLbl, t, T0(10) + 1.0, T0(12)); if (xLbl.visible) pop(xLbl, t, T0(10) + 1.0);
    rude.position.copy(gus.position).add(new THREE.Vector3(0.1, 0.8, 0)); vis(rude, t, TC + 0.5, T0(17)); if (rude.visible) pop(rude, t, TC + 0.5);
    nextB.position.copy(gus.position).add(new THREE.Vector3(0.2, 1.0, 0)); vis(nextB, t, T0(20) + 1.1, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.2 }));
  const fw = (fn) => (t, u) => fn(t, u);
  dir.add({ t0: 0, from: { pos: W(4, 2.2, 3.2), look: W(30, 2.6, 0) }, to: { pos: W(60, 3.4, 3.8), look: W(98, 5, 0) }, ease: ease.linear, push: 0, drift: 0.08 })
    .add({ t0: T0(1), from: { pos: [-28, 7, 26], look: W(12, 3, 0) }, to: { pos: [-13, 9.5, 20], look: W(16, 4, 0) }, drift: 0.25 });
  dir.follow(T0(2), (t, u) => { const s = sN(t); return { pos: W(s + lerp(8.2, 4.6, u), lerp(1.4, 2.0, u), lerp(7.0, 4.6, u)), look: W(s + 3.0, 1.2, 0.9) }; });
  dir.follow(T0(4), (t, u) => { const s = sN(t); return { pos: W(s - lerp(9, 7, u), lerp(3.4, 2.6, u), lerp(7.8, 5.8, u)), look: W(s + 1.5, 1.3, 0) }; });
  dir.follow(T0(5), (t, u) => { const s = sN(t); return { pos: W(s + lerp(3.8, 0.6, u), lerp(1.1, 1.7, u), lerp(4.6, 3.2, u)), look: W(s, 1.45, 0) }; });
  dir.follow(T0(6), (t, u) => { const s = sN(t); return { pos: W(s + lerp(9, 5, u), lerp(4.5, 4, u), lerp(10.5, 8.5, u)), look: W(s, 2.6, 0) }; });
  dir.add({ t0: T0(7), from: { pos: W(58.6, 1.6, 3.2), look: W(60, 0.55, 0) }, to: { pos: W(65.2, 2.3, 0.7), look: W(59.4, 0.5, 0) }, push: 0.05, drift: 0.2 });
  dir.follow(T0(9), (t, u) => { const s = sA(t); return { pos: W(s + lerp(1.6, -0.6, u), lerp(1.05, 1.25, u), lerp(4.0, 3.6, u)), look: W(s, 0.55, 0) }; });
  dir.add({ t0: T0(10), from: { pos: W(164, 6.5, 12), look: W(177, 0.6, 1.5) }, to: { pos: W(171, 3.4, 6.8), look: W(177, 0.5, 0.6) }, drift: 0.15 })
        .add({ t0: T0(13), from: { pos: W(100, 3.0, 5.0), look: W(120, 3, 0) }, to: { pos: W(117.5, 4.4, 9.6), look: W(120, 3.4, 0) }, push: 0, drift: 0.15 })
    .add({ t0: T0(15), from: { pos: W(111, 5.8, 10.5), look: W(120, 3.9, 0) }, to: { pos: W(128, 4.4, 8.2), look: W(120, 3.9, 0) }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(16), from: { pos: W(85.2, 1.5, 4.9), look: W(80.4, 0.95, 0.3) }, to: { pos: W(83.4, 1.8, 3.9), look: W(80.6, 1.0, 0.6) }, push: 0, drift: 0.12 });
  dir.follow(T0(12), (t, u) => { const k = smooth(0.32, 0.7, u), V3 = a => new THREE.Vector3(...a);
    const pos = V3(W(167 + u * 5, 12, 19)).lerp(V3(W(203 + u * 9, 10 - u * 3, 16 - u * 5)), k), look = V3(W(177.5, 2, 2.5)).lerp(V3(W(219, 0.5, 2.5)), k);
    return { pos: pos.toArray(), look: look.toArray() }; });
  dir.follow(T0(17), (t, u) => { const s = sSt(t); return { pos: W(s + lerp(10, -2, u), lerp(5, 11, u), lerp(11, 24, u)), look: W(s + lerp(-2, 4, u), 3.5, 0) }; });
  dir.follow(T0(18), (t, u) => { const s = sA(t); return { pos: W(s + lerp(-20, 4, u), lerp(9, 15, u), lerp(24, 30, u)), look: W(s + 10, 4, 0) }; });
  dir.add({ t0: T0(19), from: { pos: W(L - 66, 6, 20), look: W(L - 14, 7, 0) }, to: { pos: W(L - 26, 13, 28), look: W(L - 4, 9, -6) }, ease: ease.inOut, push: 0, drift: 0.2 });
  dir.follow(T0(20), (t, u) => { const g = gus.position; return { pos: [g.x - lerp(15, 8, u), g.y + lerp(4.5, 3.2, u), g.z + lerp(15, 10, u)], look: [g.x, g.y + 3.4, g.z] }; });

  dir.punch([T0(2), at(/48/, 0), at(/48/, T0(5)), T0(7), T0(11), TC, t1889, t46, t1937, t1600, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + band avoidance after the camera is placed; sun follows the action
  const _f = new THREE.Vector3();
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    [warn, whoa, xLbl, rude, nextB].forEach(s => avoidBand(cam, s, 0.40, 0.60));
    cam.getWorldDirection(_f); const fx = cam.position.x + _f.x * 30, fz = cam.position.z + _f.z * 30, fy = Math.max(0, cam.position.y - 10);
    const gk = prog(t, T0(19) - 0.3, 1.6);
    sun.target.position.set(fx, fy, fz); sun.position.set(fx + 120 + 120 * gk, fy + 200 - 140 * gk, fz + 140); sun.target.updateMatrixWorld();
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(5) + 1.2, type: 'ding' }, { t: T0(10) + 1.0, type: 'pop' }, { t: TC, type: 'thud' }, { t: TC + 0.5, type: 'pop' }, { t: T0(20) + 1.1, type: 'pop' }, { t: T0(12) + 2.1, type: 'thud' }, { t: T0(12) + 4.3, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`pilatus: ${trees.length} trees, ${rocks.length} rocks, ${poles.length} poles`);
  return { director: dir, update, sfx };
}

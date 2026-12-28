// Bastei Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): the Elbe runs along z at x 75..195 (water y≈0). West of it a wooded slope climbs to the
// rock zone (gorge floors y≈125, x -78..-10), studded with sandstone needles; a high plateau (y 165) lies beyond x<-90.
// The stone bridge runs along z at x = BX, deck at y = DECK (165), 7 arches over the Mardertelle gorge, 76 m long,
// strung between tower A (z<-38) and tower B (z>38). Neurathen's castle rocks sit beyond tower B (z 80..130).
// The sandstone diorama (S12) lives far away at X2.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, setInst } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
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

  // ---------------- constants ----------------
  const BX = -40, DECK = 165, GF = 125, DW = 3.4;
  const W = [7, 8, 9, 15, 9, 8, 7], PW = 2.2, RT = 0.9;
  const LEN = W.reduce((a, b) => a + b, 0) + PW * (W.length - 1), Z0 = -LEN / 2;
  const spanZ = [], pierZ = [];
  { let z = Z0; W.forEach((w, j) => { spanZ.push(z + w / 2); z += w; if (j < W.length - 1) { pierZ.push(z + PW / 2); z += PW; } }); }
  const ysOf = j => DECK - 0.7 - RT - W[j] / 2;                    // springing height of arch j
  const pierTop = i => Math.max(ysOf(i), ysOf(i + 1));
  const needleTop = i => Math.min(ysOf(i), ysOf(i + 1)) - 2.6;

  const PATHPTS = [[66, -118], [40, -104], [30, -128], [12, -106], [2, -126], [-12, -112]];
  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.043 + z * 0.021) * 0.8 + Math.sin(x * 0.017 - z * 0.037) * 1.3 + Math.sin(x * 0.091 + z * 0.067) * 0.45;
  function H(x, z) {
    if (x >= 62 && x <= 205) return x < 75 || x > 195 ? 1.2 : -2.5;
    if (x > 205) return 1.2 + Math.max(0, x - 430) * 0.5 + smooth(430, 520, x) * nz(x, z) * 6;
    if (x > -10) { const k = smooth(62, -10, x); return 1.2 + 124 * Math.pow(k, 0.85) + nz(x, z) * 2.5 * Math.sin(Math.PI * k); }
    if (x > -80) return GF + nz(x, z) * 1.2;
    return lerp(GF, DECK, smooth(-80, -94, x)) + nz(x, z) * 0.8 * smooth(-94, -130, x);
  }
  const colorFn = (c, y, sl, x, z) => {
    if (x > 74 && x < 196) c.set(0x7f9aa6);
    else if (sl > 1.5) c.set([0xd2bf98, 0xc4ad85, 0xb89f78, 0xd9c8a4, 0xc9b28a, 0xaf9672][((Math.floor(y / 3.2) % 6) + 6) % 6]);
    else if (sl > 0.9) c.set((Math.floor(x / 9) + Math.floor(z / 7)) % 3 ? 0x6f8a4c : 0xa89272);
    else if (y > 100) c.set((Math.floor(x / 13) + Math.floor(z / 11)) % 2 ? 0x6e8f4a : 0x7d9a52);
    else c.set((Math.floor(x / 17) + Math.floor(z / 13)) % 2 ? 0x8fb866 : 0x84ad5e);
  };
  terrain(scene, [-760, -760, 900, 760], 7, H, colorFn);
  const waterM = kit.mat(0x6fa9c4, { roughness: 0.3, metalness: 0.1, unique: true });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(122, 1600), waterM); river.rotation.x = -Math.PI / 2; river.position.set(135, -0.3, 0); river.receiveShadow = true; scene.add(river);
  // ripples (detail on the water for the hook)
  const ripM = kit.mat(0xe6f2f7, { unique: true });
  const rip = []; const rR = rng(5);
  for (let i = 0; i < 260; i++) rip.push({ x: 78 + rR() * 114, z: -220 + rR() * 440, l: 1.5 + rR() * 3, ph: rR() * 6 });
  const ripI = inst(scene, ripM, rip.map(r => ({ p: [r.x, -0.2, r.z], s: [0.25, 0.05, r.l] })), boxG, false);
  on(t => { rip.forEach((r, i) => { const z = -220 + (((r.z + 220) + t * 1.6) % 440); setInst(ripI, i, [r.x + Math.sin(t + r.ph) * 0.4, -0.2, z], [0.25, 0.05, r.l * (0.7 + 0.3 * Math.sin(t * 2 + r.ph))]); }); ripI.instanceMatrix.needsUpdate = true; });

  // ---------------- sandstone needles (instanced segments) ----------------
  const SAND = [0xd2bf98, 0xc4ad85, 0xb89f78, 0xd9c8a4, 0xc9b28a, 0xaf9672];
  const segs = [], needles = [];
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 7); cylG.translate(0, 0.5, 0);
  function needle(x, z, y0, y1, r, { seed = 1, taper = 0.7, pines = 0, lean = 0.1 } = {}) {
    const rr = rng(seed); let y = y0, k = (seed * 7) % 5;
    while (y < y1 - 0.01) {
      const h = Math.min(y1 - y, 2.6 + rr() * 3.6), f = (y - y0) / Math.max(1, y1 - y0);
      const rad = r * (1 - (1 - taper) * f) * (0.9 + rr() * 0.2);
      const dark = rr() < 0.12;
      segs.push({ p: [x + (rr() - 0.5) * r * lean, y, z + (rr() - 0.5) * r * lean], s: [rad, h + 0.04, rad * (0.85 + rr() * 0.3)], r: rr() * 6, c: dark ? 0x8f7c62 : SAND[k++ % SAND.length] });
      y += h;
    }
    const rt = r * taper;
    segs.push({ p: [x, y1, z], s: [rt * 0.9, 0.7, rt * 0.85], r: rr() * 6, c: 0x8d9460 });
    const n = { x, z, y0, y1, r, rt, pines };
    needles.push(n); return n;
  }
  // tower A (bridge's west/south end) + the viewpoint spur, joined to the plateau
  const TA = [[BX, -52, 12.5], [BX - 15, -60, 11], [BX - 30, -56, 12], [BX - 46, -62, 13], [BX + 17, -60, 10], [-8, -64, 9.5], [BX - 8, -76, 10]];
  TA.forEach(([x, z, r], k) => needle(x, z, H(x, z) - 3, DECK - 0.72, r, { seed: 11 + k, taper: 0.86, pines: k <= 1 || k === 5 ? 0 : 4 }));
  // tower B
  const TB = [[BX, 52, 12.5], [BX - 15, 60, 11], [BX - 30, 57, 12], [BX - 46, 63, 13], [BX + 15, 58, 9]];
  TB.forEach(([x, z, r], k) => needle(x, z, H(x, z) - 3, DECK - 0.72, r, { seed: 31 + k, taper: 0.86, pines: k === 0 ? 0 : 4 }));
  // Neurathen castle rocks
  const NR = [[-45, 90, 10, 159], [-27, 99, 8, 154], [-58, 106, 9.5, 161], [-38, 120, 9, 152], [-19, 84, 7, 150], [-52, 130, 9, 156]];
  const castleRocks = NR.map(([x, z, r, top], k) => needle(x, z, H(x, z) - 3, top, r, { seed: 51 + k, taper: 0.8, pines: k % 2 ? 2 : 0 }));
  // pier needles (under the bridge)
  const pierNeedles = pierZ.map((z, i) => needle(BX + (i % 2 ? 0.3 : -0.3), z, GF - 2, needleTop(i), 4.2, { seed: 71 + i, taper: 0.42, lean: 0.04 }));
  // filler needles: rock zone + slope
  // a wall of broad towers along the foot of the high plateau (hides the plain terrain step)
  { const rW = rng(61); for (let z = -330; z < 330; z += 9 + rW() * 6) { const x = -86 + (rW() - 0.5) * 10, r = 7 + rW() * 5; if (Math.abs(z + 60) < 16 || Math.abs(z - 60) < 14) continue; needle(x, z, GF - 3, 156 + rW() * 12, r, { seed: 300 + Math.round(z), taper: 0.75 + rW() * 0.15, pines: 2 }); } }
  const rN = rng(91);
  const clearOf = (x, z, pad) => {
    if (Math.abs(x - BX) < 26 + pad && Math.abs(z) < 50) return false;                  // the gorge under the bridge
    for (const n of needles) if (Math.hypot(n.x - x, n.z - z) < n.r + pad) return false;
    return true;
  };
  for (let i = 0; i < 2600 && needles.length < 230; i++) {
    const x = -78 + rN() * 70, z = -320 + rN() * 640, r = 4 + rN() * 6;
    if (!clearOf(x, z, r + 2)) continue;
    if (z > -135 && z < -95 && x > -30) continue;                                           // painter's path
    needle(x, z, H(x, z) - 3, 136 + rN() * 30, r, { seed: 200 + i, taper: 0.6 + rN() * 0.25, pines: rN() > 0.5 ? 2 : 0 });
  }
  for (let i = 0; i < 2600 && needles.length < 290; i++) {
    const x = -8 + rN() * 54, z = -320 + rN() * 640, r = 3 + rN() * 4;
    if (z > -12 && z < 34) continue;                                                         // the hook corridor
    if (z > -138 && z < -92) continue;                                                       // painter's path
    if (!clearOf(x, z, r + 2)) continue;
    const g = H(x, z); needle(x, z, g - 3, g + 14 + rN() * 30, r, { seed: 500 + i, taper: 0.55 + rN() * 0.3, pines: 1 });
  }
  // two slender needles flanking the hook corridor (they stream past the rising camera)
  needle(30, -16, H(30, -16) - 3, H(30, -16) + 48, 4.5, { seed: 901, taper: 0.6, pines: 1 });
  needle(14, 40, H(14, 40) - 3, H(14, 40) + 46, 5, { seed: 902, taper: 0.6, pines: 1 });
  inst(scene, kit.mat(0xffffff), segs, cylG);

  // ---------------- pines ----------------
  const pathSamples = new THREE.CatmullRomCurve3(PATHPTS.map(([x, z]) => V3(x, H(x, z), z))).getSpacedPoints(200);
  const nearPath = (x, z) => pathSamples.some(q => Math.abs(q.x - x) < 3.5 && Math.abs(q.z - z) < 3.5);
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1, 5); trunkG.translate(0, 0.5, 0);
  const treeList = [], trunkList = []; const rT = rng(31);
  const addTree = (x, y, z, hgt, wd) => { treeList.push({ p: [x, y + 1.2, z], s: [wd, hgt, wd], c: rT() > 0.5 ? 0x3f7a45 : 0x4e8a4c }); trunkList.push({ p: [x, y - 0.3, z], s: [1, 1.8, 1] }); };
  const inNeedle = (x, z) => needles.some(n => Math.hypot(n.x - x, n.z - z) < n.r + 0.5);
  for (let i = 0; i < 26000 && treeList.length < 3600; i++) {
    const x = -700 + rT() * 1500, z = -700 + rT() * 1400;
    if (x > 60 && x < 200) continue;
    if (x > 200 && x < 345 && Math.abs(z) < 300) { if (rT() > 0.15) continue; }
    if (Math.abs(x - 208) < 7) continue;
    if (Math.abs(x - BX) < 30 && Math.abs(z) < 48) continue;
    if (inNeedle(x, z)) continue;
    if (x > -10 && x < 62 && z > -8 && z < 30 && rT() < 0.4) continue;
    const y = H(x, z); addTree(x, y, z, 7 + rT() * 8, 2 + rT() * 1.4);
  }
  for (let i = 0; i < 9000 && treeList.length < 5600; i++) { const x = -10 + rT() * 72, z = -400 + rT() * 800; if (inNeedle(x, z)) continue; if (z > -138 && z < -92 && nearPath(x, z)) continue; if (z > -8 && z < 30 && x > 20 && rT() < 0.5) continue; addTree(x, H(x, z), z, 6 + rT() * 7, 1.8 + rT() * 1.2); }
  needles.forEach((n, k) => { for (let p = 0; p < n.pines; p++) { const a = k * 1.3 + p * 2.1, d = n.rt * (0.25 + 0.45 * ((p * 37 + k) % 5) / 5); addTree(n.x + Math.cos(a) * d, n.y1 + 0.3, n.z + Math.sin(a) * d, 5 + ((k + p) % 4) * 1.5, 1.6); } });
  // pines on the gorge floor under the bridge (seen when looking down)
  for (let i = 0; i < 70; i++) { const x = BX - 22 + rT() * 44, z = -40 + rT() * 80; if (inNeedle(x, z)) continue; addTree(x, H(x, z), z, 6 + rT() * 6, 1.8); }
  inst(scene, kit.mat(0xffffff), treeList, coneG); inst(scene, kit.mat(0x7a5a3a), trunkList, trunkG);

  // ---------------- valley context: village, road, cars, boats ----------------
  const rV = rng(4);
  const roofM = kit.mat(0xb5563f), roofM2 = kit.mat(0x6b5f5a), wallM = kit.mat(0xf1ece2), wallM2 = kit.mat(0xe8dcc4);
  const roofG = new THREE.CylinderGeometry(0.01, 1, 1, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, 0.5, 0);
  const houses = [], roofs = [];
  for (let k = 0; k < 140; k++) {
    const x = 218 + rV() * 120, z = -260 + rV() * 520; if (k % 3 === 0 && x > 300) continue;
    const w = 7 + rV() * 4, d = 9 + rV() * 5, h = 5 + rV() * 4;
    houses.push({ p: [x, 1.2 + h / 2, z], s: [w, h, d], c: rV() > 0.5 ? 0xf1ece2 : 0xe8dcc4 });
    roofs.push({ p: [x, 1.2 + h, z], s: [w * 0.75, 3.2 + rV(), d * 0.75], c: rV() > 0.3 ? 0xb5563f : 0x6b5f5a });
  }
  inst(scene, kit.mat(0xffffff), houses, boxG); inst(scene, kit.mat(0xffffff), roofs, roofG);
  // west-bank houses of the little resort under the rocks
  for (let k = 0; k < 10; k++) { const z = -140 + k * 30 + rV() * 8; if (z > -14 && z < 36) continue; kit.box(scene, [6, 6, 9], 0xf1ece2, [68, 1.2, z]); const r = new THREE.Mesh(roofG, roofM); r.scale.set(4.6, 3.4, 6.6); r.position.set(68, 7.2, z); scene.add(r); }
  { const road = kit.box(scene, [8, 0.3, 1600], 0x6d6f73, [208, 1.1, 0]); road.castShadow = false; }
  const cars = []; for (let i = 0; i < 12; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), z0: -600 + i * 100, v: i % 2 ? 11 : -9, lane: i % 2 ? 1.6 : -1.6 });
  on(t => cars.forEach(o => { const z = -600 + (((o.z0 + 600) + o.v * t) % 1200 + 1200) % 1200; o.c.position.set(208 + o.lane, 1.3, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // paddle steamer (white hull, yellow funnel) + a small ferry
  function steamer() {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6.4, 1.6, 34], 0x2d3440, [0, -0.6, 0]); kit.box(g, [6.6, 1.4, 34.2], 0xf6f4ee, [0, 0.9, 0]);
    kit.box(g, [5.2, 2.2, 20], 0xf6f4ee, [0, 2.3, -2]); kit.box(g, [5.4, 0.3, 21], 0x8a5a3a, [0, 4.5, -2]);
    for (let w = -10; w < 8; w += 2.2) for (const s of [-1, 1]) kit.box(g, [0.1, 0.9, 1.2], 0x2d3a46, [s * 2.62, 3.1, w]);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 4.2, 12), kit.mat(0xf2b632)); f.position.set(0, 6.6, 1); f.castShadow = true; g.add(f);
    kit.box(g, [1.9, 0.5, 1.9], 0x2d3440, [0, 8.6, 1]);
    const wheels = [];
    for (const s of [-1, 1]) {
      kit.box(g, [1.6, 3.4, 5.6], 0xf6f4ee, [s * 3.9, 0, 3]);
      const wh = new THREE.Group(); wh.position.set(s * 4.9, 0.6, 3); g.add(wh);
      for (let k = 0; k < 6; k++) { const b = kit.box(wh, [0.3, 5, 0.5], 0xb5563f, [0, 0, 0], { center: true }); b.rotation.x = k * Math.PI / 6; }
      wheels.push(wh);
    }
    const pax = []; for (let k = 0; k < 14; k++) pax.push(kit.person(g, [-2 + (k % 4) * 1.3, 4.6, -8 + Math.floor(k / 4) * 2.6], 0.95));
    return { g, wheels, pax };
  }
  const boat = steamer(), boat2 = steamer();
  on(t => {
    const z = 4 + 5.2 * t; boat.g.position.set(92, 0, z); boat.wheels.forEach(w => (w.rotation.x = -t * 3));
    const z2 = 260 - 4.5 * t; boat2.g.position.set(170, 0, z2); boat2.g.rotation.y = Math.PI; boat2.wheels.forEach(w => (w.rotation.x = t * 3));
    boat.pax.forEach((p, k) => (p.rotation.y = Math.sin(t * 2 + k) * 1.2));
  });
  // wake foam behind the hook steamer
  const wakeM = kit.mat(0xf4fafc, { unique: true });
  const wake = []; for (let k = 0; k < 40; k++) { const m = kit.box(scene, [1.2, 0.12, 2.2], 0, [0, 0, 0], { material: wakeM }); m.castShadow = false; wake.push(m); }
  on(t => wake.forEach((m, k) => { const age = (k % 20) * 0.35 + ((t * 2) % 0.35), s = k < 20 ? -1 : 1; const z = 4 + 5.2 * (t - age) - 17; m.position.set(92 + s * (3.6 + age * 1.6), -0.15, z); m.scale.set(1 + age * 0.5, 1, 1); m.visible = age < 6.5; }));

  // ---------------- the stone bridge ----------------
  const stoneM = kit.mat(0xcdb994, { unique: true }), stone2 = kit.mat(0xc0aa84, { unique: true }), ringM = kit.mat(0xb59d77, { unique: true }), keyM = kit.mat(0xe8d6ae, { unique: true }), capM = kit.mat(0x9f8b68, { unique: true });
  const glowM = kit.mat(0xffa040, { unique: true, transparent: true, opacity: 0.0, emissive: 0xff7a1a, emissiveIntensity: 1.3 }); glowM.depthWrite = false;
  const spans = W.map((w, j) => {
    const r = w / 2, ys = ysOf(j), hw = w / 2 + PW / 2 + 0.03, top = DECK - 0.6 - ys;
    const g = new THREE.Group(); g.position.set(BX, ys, spanZ[j]); g.rotation.y = -Math.PI / 2; scene.add(g);   // local x -> world z
    const sh = new THREE.Shape(); sh.moveTo(-hw, 0); sh.lineTo(-(r + RT), 0); sh.absarc(0, 0, r + RT, Math.PI, 0, true); sh.lineTo(hw, 0); sh.lineTo(hw, top); sh.lineTo(-hw, top); sh.lineTo(-hw, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: DW - 0.3, bevelEnabled: false, curveSegments: 18 }); geo.translate(0, 0, -(DW - 0.3) / 2);
    const fillG = new THREE.Group(); g.add(fillG);
    const wall = new THREE.Mesh(geo, j % 2 ? stoneM : stone2); wall.castShadow = wall.receiveShadow = true; fillG.add(wall);
    // coursing lines on the spandrel faces
    const lines = [];
    for (let y = 0.9; y < top - 0.3; y += 0.9) for (const zz of [-1, 1]) { const xs = y < r + RT ? Math.sqrt((r + RT) ** 2 - y * y) : 0, L = hw - xs; if (L > 0.3) for (const sg of [-1, 1]) lines.push({ p: [sg * (xs + L / 2), y, zz * ((DW - 0.3) / 2 + 0.03)], s: [L, 0.07, 0.05] }); if (!xs) lines.push({ p: [0, y, zz * ((DW - 0.3) / 2 + 0.03)], s: [2 * hw, 0.07, 0.05] }); }
    inst(fillG, capM, lines, boxG, false);
    kit.box(fillG, [2 * hw + 0.05, 0.6, DW + 0.5], 0, [0, top, 0], { material: capM });
    for (const zz of [-1, 1]) { kit.box(fillG, [2 * hw + 0.04, 1.0, 0.36], 0, [0, top + 0.6, zz * (DW / 2 + 0.1)], { material: stoneM }); kit.box(fillG, [2 * hw + 0.06, 0.16, 0.46], 0, [0, top + 1.6, zz * (DW / 2 + 0.1)], { material: capM }); }
    // voussoirs
    const n = Math.max(9, Math.round(Math.PI * (r + RT / 2) / 1.05) | 1), vs = [];
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (k + 0.5) / n, rm = r + RT / 2, chord = Math.PI * rm / n * 0.94, key = k === (n - 1) / 2;
      const m = kit.box(g, [RT, chord, DW + (key ? 0.2 : 0)], 0, [0, 0, 0], { material: key ? keyM : ringM, center: true });
      m.position.set(Math.cos(a) * rm, Math.sin(a) * rm, 0); m.rotation.z = a; m.userData.home = m.position.clone(); m.userData.a = a;
      vs.push(m);
    }
    return { j, g, fillG, vs, r, ys, hw, top, n, z: spanZ[j] };
  });
  // masonry piers on the needle tops
  const piers = pierZ.map((z, i) => {
    const yb = needleTop(i) - 0.4, yt = pierTop(i);
    const g = new THREE.Group(); g.position.set(BX, yb, z); scene.add(g);
    const body = kit.box(g, [DW + 0.5, yt - yb + 0.3, PW + 0.1], 0, [0, 0, 0], { material: i % 2 ? stone2 : stoneM });
    kit.box(g, [DW + 0.9, 0.5, PW + 0.5], 0, [0, 0, 0], { material: capM });
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 7).translate(0, -0.5, 0), glowM); glow.position.set(0, 0.3, 0); glow.visible = false; g.add(glow);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.22, 6, 20), kit.mat(0xffd060, { unique: true, emissive: 0xffb020, emissiveIntensity: 1.4, transparent: true })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; ring.visible = false; g.add(ring);
    return { i, z, g, body, glow, ring, yb, yt, h: yb - GF };
  });
  // deck walkway surface on the end towers (so walkers don't float)
  for (const s of [-1, 1]) kit.box(scene, [DW + 0.4, 0.3, 18], 0xb8a27e, [BX, DECK - 0.3, s * (LEN / 2 + 8)]);
  // railings on the viewpoint spur and the tower tops
  const railM = kit.mat(0x4a4f55, { metalness: 0.4, roughness: 0.5 });
  const railAround = (cx, cz, rad, a0, a1, y) => { const N = Math.ceil((a1 - a0) * rad / 2.2); for (let k = 0; k <= N; k++) { const a = lerp(a0, a1, k / N); kit.rod(scene, [cx + Math.cos(a) * rad, y, cz + Math.sin(a) * rad], [cx + Math.cos(a) * rad, y + 1.1, cz + Math.sin(a) * rad], 0.05, 0, { material: railM }); if (k < N) { const b = lerp(a0, a1, (k + 1) / N); kit.rod(scene, [cx + Math.cos(a) * rad, y + 1.05, cz + Math.sin(a) * rad], [cx + Math.cos(b) * rad, y + 1.05, cz + Math.sin(b) * rad], 0.05, 0, { material: railM }); } } };
  railAround(-8, -64, 7.4, -1.9, 1.5, DECK);

  // ---------------- wooden bridge (S3-S5) ----------------
  const woodM = kit.mat(0xa77b4c, { unique: true }), wood2 = kit.mat(0x8a6540, { unique: true });
  const wb = new THREE.Group(); scene.add(wb);
  const NPL = 120, plankL = [];
  for (let k = 0; k < NPL; k++) plankL.push({ p: [BX, DECK - 0.15, Z0 - 1 + (k + 0.5) * (LEN + 2) / NPL], s: [DW, 0.16, (LEN + 2) / NPL * 0.86] });
  const planks = inst(wb, woodM, plankL, boxG);
  const stringers = [-1, 1].map(s => kit.box(wb, [0.35, 0.6, LEN + 2], 0, [BX + s * 1.3, DECK - 0.85, 0], { material: wood2 }));
  const posts = [];
  pierNeedles.forEach((n, i) => { for (const s of [-1, 1]) posts.push(kit.rod(wb, [BX + s * 1.1, n.y1, pierZ[i]], [BX + s * 1.3, DECK - 0.6, pierZ[i]], 0.2, 0, { material: wood2 })); });
  const wRails = []; for (const s of [-1, 1]) { wRails.push(kit.box(wb, [0.12, 0.12, LEN + 2], 0, [BX + s * (DW / 2), DECK + 1.0, 0], { material: wood2 })); for (let z = Z0 - 1; z <= -Z0 + 1; z += 3.2) wRails.push(kit.box(wb, [0.12, 1.1, 0.12], 0, [BX + s * (DW / 2), DECK - 0.05, z], { material: wood2 })); }
  const fallPlank = kit.box(scene, [DW, 0.16, 0.55], 0, [0, 0, 0], { material: woodM, center: true }); fallPlank.visible = false;
  wb.visible = false;

  // ---------------- quarry on tower A (S5) ----------------
  const QY = DECK, QX = BX - 14, QZ = -59;
  const quarry = new THREE.Group(); quarry.position.set(QX, QY, QZ); scene.add(quarry);
  kit.box(quarry, [9, 4.2, 2.2], 0xc4ad85, [0, 0, -4.2]);                                   // cut face
  for (let y = 0.7; y < 4.2; y += 0.7) kit.box(quarry, [9.02, 0.06, 0.06], 0x8f7c62, [0, y, -3.08]);
  const qBlock = kit.box(quarry, [1.6, 0.8, 1.0], 0, [0, 0, 0], { material: stoneM, center: true });
  const masons = [kit.person(quarry, [-2.2, 0, -1.2], 1.05), kit.person(quarry, [2.0, 0, -1.6], 1.05), kit.person(quarry, [0.6, 0, 1.8], 1.05)];
  const chisel = new THREE.Group(); chisel.position.set(-2.0, 1.25, -1.2); quarry.add(chisel);
  kit.rod(chisel, [0, 0, 0], [0.8, 0, -0.5], 0.07, 0x161616); kit.box(chisel, [0.3, 0.3, 0.3], 0x4b5560, [0.85, -0.15, -0.55]);
  const pile = []; for (let k = 0; k < 8; k++) pile.push(kit.box(quarry, [1.5, 0.75, 0.95], 0, [3.6 + (k % 2) * 1.6, Math.floor(k / 2) * 0.77, 1.0], { material: k % 2 ? stoneM : stone2 }));
  const flyers = []; for (let k = 0; k < 7; k++) { const m = kit.box(scene, [1.5, 0.75, 0.95], 0, [0, 0, 0], { material: k % 2 ? stoneM : stone2, center: true }); m.visible = false; flyers.push(m); }
  const sparkM = kit.mat(0xffd24a, { emissive: 0xffb000, emissiveIntensity: 1.4 });
  const sparks = []; for (let k = 0; k < 12; k++) { const m = kit.box(quarry, [0.12, 0.12, 0.12], 0, [0, 0, 0], { material: sparkM }); m.castShadow = false; sparks.push(m); }

  // ---------------- stone slab that snaps (S6) ----------------
  const sp2 = pierZ[2], sp3 = pierZ[3], slabY = needleTop(2) + 0.45, slabL = sp3 - sp2 + 1.6;
  const slabA = new THREE.Group(), slabB = new THREE.Group(); scene.add(slabA, slabB);
  slabA.position.set(BX, slabY, sp2 - 0.8); slabB.position.set(BX, slabY, sp3 + 0.8);
  kit.box(slabA, [DW, 0.9, slabL / 2], 0, [0, -0.45, slabL / 4], { material: stoneM }); kit.box(slabB, [DW, 0.9, slabL / 2], 0, [0, -0.45, -slabL / 4], { material: stoneM });
  const crackM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.9 });
  const crack = kit.box(scene, [DW + 0.1, 0.95, 0.18], 0, [BX, slabY - 0.47, (sp2 + sp3) / 2], { material: crackM, center: true }); crack.castShadow = false;
  const dustM = kit.mat(0xe2d6bd, { unique: true, transparent: true, opacity: 0.85 }); dustM.depthWrite = false;
  const dust = []; for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustM); m.visible = false; scene.add(m); dust.push(m); }
  slabA.visible = slabB.visible = crack.visible = false;

  // ---------------- centring for the big arch (S8-S10) ----------------
  const BIG = 3, bS = spans[BIG];
  const cent = new THREE.Group(); scene.add(cent);
  const centIn = new THREE.Group(); centIn.position.set(BX, bS.ys, bS.z); centIn.rotation.y = -Math.PI / 2; cent.add(centIn);
  const woodC = kit.mat(0xb48b5a, { unique: true });
  for (const zz of [-1.2, 1.2]) {
    for (let k = 0; k < 14; k++) { const a0 = Math.PI * k / 14, a1 = Math.PI * (k + 1) / 14, rr2 = bS.r - 0.25; kit.rod(centIn, [Math.cos(a0) * rr2, Math.sin(a0) * rr2, zz], [Math.cos(a1) * rr2, Math.sin(a1) * rr2, zz], 0.2, 0, { material: woodC }); }
    for (const x of [-6, -3, 0, 3, 6]) kit.rod(centIn, [x, GF - bS.ys, zz], [x, Math.sqrt(Math.max(0, (bS.r - 0.4) ** 2 - x * x)), zz], 0.18, 0, { material: wood2 });
    for (const [a, b] of [[-6, 3], [6, -3], [-3, 0], [3, 0]]) kit.rod(centIn, [a, 0, zz], [b, Math.sqrt(Math.max(0, (bS.r - 0.5) ** 2 - b * b)) * 0.9, zz], 0.12, 0, { material: wood2 });
  }
  for (let k = 0; k <= 14; k++) { const a = Math.PI * k / 14; kit.box(centIn, [0.4, 0.16, DW], 0, [Math.cos(a) * (bS.r - 0.05), Math.sin(a) * (bS.r - 0.05), 0], { material: woodM, center: true }).rotation.z = a + Math.PI / 2; }
  cent.visible = false;
  const builders = [kit.person(scene, [BX + 0.6, DECK - 6, pierZ[2] + 0.2], 1.05), kit.person(scene, [BX - 0.6, DECK - 6, pierZ[3] - 0.2], 1.05)];
  builders.forEach(b => (b.visible = false));

  // ---------------- people ----------------
  const packCols = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a3d];
  const walkers = []; for (let k = 0; k < 52; k++) { const p = kit.person(scene, [0, 0, 0], 1.0); if (k % 3 !== 2) kit.box(p, [0.42, 0.55, 0.28], packCols[k % 6], [0, 0.75, -0.3]); p.visible = false; walkers.push(p); }
  const hideWalkers = (from = 0) => walkers.forEach((p, k) => k >= from && (p.visible = false));
  const walkerOn = (k, x, y, z, ry, t, bob = 1) => { const p = walkers[k]; p.visible = true; p.position.set(x, y + Math.abs(Math.sin(t * 7 + k * 1.7)) * 0.1 * bob, z); p.rotation.y = ry; };
  // painter (S1) at the rim, with an easel
  function easel(parent) {
    const g = new THREE.Group(); parent.add(g);
    for (const [x, z] of [[-0.45, 0.3], [0.45, 0.3], [0, -0.5]]) kit.rod(g, [x, 0, z], [x * 0.4, 2.1, z * 0.2], 0.04, 0, { material: wood2 });
    kit.box(g, [1.2, 0.08, 0.16], 0, [0, 0.95, 0.15], { material: wood2 });
    return g;
  }
  const PP = { x: -14, z: -112 }; const ppY = H(PP.x, PP.z);
  const painter = new THREE.Group(); painter.position.set(PP.x, ppY, PP.z); scene.add(painter);
  kit.person(painter, [0, 0, 0], 1.0); kit.box(painter, [0.6, 0.12, 0.6], 0x3a3f47, [0, 1.68, 0]);
  const pe = easel(painter); pe.position.set(1.2, 0, 0); pe.rotation.y = Math.PI / 2;
  const pCanvas = kit.box(pe, [1.3, 1.0, 0.06], 0xf6f2e8, [0, 1.0, 0.2]);
  // path from the river bank up to the rim (S1)
  const pathPts = PATHPTS.map(([x, z]) => V3(x, H(x, z), z));
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  { const pts = pathCurve.getSpacedPoints(120); const list = []; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; const m = a.clone().add(b).multiplyScalar(0.5); list.push({ p: [m.x, Math.max(H(m.x, m.z), m.y) + 0.05, m.z], s: [1.6, 0.25, a.distanceTo(b) + 0.2], r: Math.atan2(b.x - a.x, b.z - a.z) }); } inst(scene, kit.mat(0xc9b48a), list, boxG, false); }
  // two hikers waving on the separate towers (S2)
  const wavers = [kit.person(scene, [BX + 4, DECK, -48], 1.05), kit.person(scene, [BX + 4, DECK, 48], 1.05)];
  const waveArms = wavers.map(w => { const a = new THREE.Group(); a.position.set(0.25, 1.25, 0); w.add(a); kit.rod(a, [0, 0, 0], [0, 0.75, 0], 0.07, 0x161616); return a; });
  wavers.forEach(w => (w.visible = false));

  // ---------------- Neurathen: ghost halls, beam slots, iron walkways (S13) ----------------
  const ghostM = kit.mat(0xffb060, { unique: true, transparent: true, opacity: 0.0, emissive: 0xff9030, emissiveIntensity: 0.9 }); ghostM.depthWrite = false;
  const ghostRoofM = kit.mat(0xd0703a, { unique: true, transparent: true, opacity: 0.0, emissive: 0xb05020, emissiveIntensity: 0.8 }); ghostRoofM.depthWrite = false;
  const halls = new THREE.Group(); scene.add(halls);
  const gableG = new THREE.CylinderGeometry(1, 1, 1, 3); gableG.rotateZ(Math.PI / 2); gableG.translate(0, 0.25, 0);
  castleRocks.slice(0, 5).forEach((n, k) => {
    const w = n.rt * 1.2, d = n.rt * 1.0, h = 5 + (k % 2) * 2;
    const b = new THREE.Mesh(boxG, ghostM); b.scale.set(w, h, d); b.position.set(n.x, n.y1 + h / 2, n.z); halls.add(b);
    const r = new THREE.Mesh(gableG, ghostRoofM); r.scale.set(w + 0.8, 3.2, d * 0.62); r.position.set(n.x, n.y1 + h, n.z); r.rotation.y = Math.PI / 2; halls.add(r);
  });
  const slotM = kit.mat(0x2a2420, { unique: true, emissive: 0x000000, emissiveIntensity: 1 });
  const slots = [];
  castleRocks.slice(0, 5).forEach((n, k) => { for (let s = 0; s < 6; s++) { const a = 0.2 + s * 0.35 - 1.0, y = n.y1 - 1.2 - (s % 2) * 2.2; const rr2 = n.rt * (1.02); const m = kit.box(scene, [0.7, 0.7, 0.5], 0, [n.x + Math.cos(a) * rr2, y, n.z - Math.sin(a) * rr2 * 0.2 + (a > 0 ? 0 : 0)], { material: slotM, center: true }); m.position.set(n.x + Math.cos(a) * rr2, y, n.z + Math.sin(a) * rr2); m.rotation.y = -a; slots.push(m); } });
  const rooms = castleRocks.slice(0, 4).map(n => { const m = kit.box(scene, [1.6, 2.2, 1.2], 0, [n.x + n.rt * 0.95, n.y1 - 6, n.z], { material: slotM, center: true }); return m; });
  const ironM = kit.mat(0x3c4146, { metalness: 0.5, roughness: 0.45 });
  const walks = [];
  [[0, 1], [0, 4], [1, 3], [0, 2]].forEach(([a, b]) => { const A = castleRocks[a], B = castleRocks[b]; const y = Math.min(A.y1, B.y1) - 0.2; const g = new THREE.Group(); scene.add(g); const L = Math.hypot(B.x - A.x, B.z - A.z); g.position.set((A.x + B.x) / 2, y, (A.z + B.z) / 2); g.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); kit.box(g, [1.4, 0.18, L], 0, [0, 0, 0], { material: ironM }); for (const s of [-1, 1]) { kit.box(g, [0.07, 0.07, L], 0, [s * 0.7, 1.05, 0], { material: ironM }); for (let z = -L / 2; z <= L / 2; z += 1.6) kit.box(g, [0.06, 1.05, 0.06], 0, [s * 0.7, 0, z], { material: ironM }); } walks.push({ g, L }); });
  // ladders on one rock
  const lad = new THREE.Group(); scene.add(lad); { const n = castleRocks[1]; lad.position.set(n.x + n.rt * 1.05, n.y1 - 14, n.z + 1); for (const s of [-0.4, 0.4]) kit.box(lad, [0.08, 14, 0.08], 0, [0, 0, s], { material: ironM }); for (let y = 0.4; y < 14; y += 0.5) kit.box(lad, [0.06, 0.06, 0.8], 0, [0, y, 0], { material: ironM }); }
  const castleVisitors = []; for (let k = 0; k < 8; k++) castleVisitors.push(kit.person(scene, [0, 0, 0], 1.0));

  // ---------------- diorama: from sea floor to sandstone towers (S12) ----------------
  const X2 = 3000, Z2 = 0;
  const dio = new THREE.Group(); dio.position.set(X2, 0, Z2); scene.add(dio);
  kit.box(dio, [900, 1, 900], 0xd9cfb8, [0, -1, 0]);
  kit.box(dio, [40, 3, 28], 0x6b5a4a, [0, 0, 0]);                                           // table
  const TW = 32, TD = 20, TH = 26;
  const glassM = kit.mat(0xcfe7f2, { unique: true, transparent: true, opacity: 0.16, roughness: 0.1 }); glassM.depthWrite = false;
  for (const [w, d, x, z] of [[TW, 0.3, 0, TD / 2], [0.3, TD, TW / 2, 0], [0.3, TD, -TW / 2, 0]]) { const m = kit.box(dio, [w, TH, d], 0, [x, 3, z], { material: glassM }); m.castShadow = false; }
  for (const [x, z] of [[-TW / 2, -TD / 2], [TW / 2, -TD / 2], [-TW / 2, TD / 2], [TW / 2, TD / 2]]) kit.box(dio, [0.5, TH, 0.5], 0x4a4f55, [x, 3, z]);
  const seaM = kit.mat(0x3f8fc0, { unique: true, transparent: true, opacity: 0.45, roughness: 0.2 }); seaM.depthWrite = false;
  const sea = kit.box(dio, [TW - 0.4, 1, TD - 0.4], 0, [0, 3, 0], { material: seaM }); sea.castShadow = false;
  const LAYC = [0xdcc9a2, 0xc6ae86, 0xd6c29a, 0xbca37c, 0xe0cfaa, 0xc9b38c, 0xb79e78, 0xd3be96];
  const NL = 8, LH = 2.0, layers = LAYC.map((c, k) => kit.box(dio, [TW - 0.6, LH, TD - 0.6], c, [0, 3 + k * LH, 0]));
  const grains = []; const gM = kit.mat(0xe8d6ae); for (let k = 0; k < 40; k++) { const m = kit.box(dio, [0.35, 0.35, 0.35], 0, [0, 0, 0], { material: gM, center: true }); m.castShadow = false; grains.push(m); }
  // eroded version: a grid of banded columns (8 bands each)
  const GX = 8, GZ = 5, cw = (TW - 0.6) / GX, cd = (TD - 0.6) / GZ;
  const keep = new Set(); const rK = rng(17); for (let a = 0; a < GX; a++) for (let b = 0; b < GZ; b++) if (rK() < 0.34 || (a === 3 && b === 2) || (a === 5 && b === 1)) keep.add(a * GZ + b);
  const colList = [], colMeta = [];
  for (let a = 0; a < GX; a++) for (let b = 0; b < GZ; b++) for (let k = 0; k < NL; k++) { colList.push({ p: [0, 0, 0], s: [1, 1, 1], c: LAYC[k] }); colMeta.push({ a, b, k, keep: keep.has(a * GZ + b), ph: rK() }); }
  const cols = inst(dio, kit.mat(0xffffff), colList, boxG); cols.visible = false;
  const dioPines = []; [...keep].forEach((id, k) => { const a = Math.floor(id / GZ), b = id % GZ; const t = new THREE.Group(); t.position.set(-TW / 2 + 0.3 + (a + 0.5) * cw, 3 + NL * LH, -TD / 2 + 0.3 + (b + 0.5) * cd); dio.add(t); const c = new THREE.Mesh(coneG, kit.mat(0x3f7a45)); c.scale.set(0.9, 2.6, 0.9); t.add(c); dioPines.push(t); });
  const rainM = kit.mat(0x9fd0ea, { unique: true, emissive: 0x4fa0d0, emissiveIntensity: 0.4 });
  const rain = []; for (let k = 0; k < 50; k++) { const m = kit.box(dio, [0.12, 1.4, 0.12], 0, [0, 0, 0], { material: rainM, center: true }); m.castShadow = false; rain.push(m); }
  // a few real-size needles behind the diorama so the backdrop isn't empty
  const dioSeg0 = segs.length;
  for (let k = 0; k < 9; k++) { const a = -1.2 + k * 0.3, x = X2 + Math.sin(a) * 280, z = Z2 - Math.cos(a) * 280; needle(x, z, -2, 90 + (k % 3) * 30, 16 + (k % 2) * 6, { seed: 700 + k, taper: 0.7 }); }
  inst(scene, kit.mat(0xffffff), segs.slice(dioSeg0), cylG);
  dio.visible = false;

  // ---------------- Gus, easel + canvas, sandwich ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GE = { x: -6.5, z: -62 };                                                           // easel on the viewpoint spur
  const gEasel = easel(scene); gEasel.position.set(GE.x, DECK, GE.z); gEasel.rotation.y = -Math.PI / 2;
  const canvasPivot = new THREE.Group(); canvasPivot.position.set(GE.x, DECK + 1.25, GE.z); scene.add(canvasPivot);
  const cnv = document.createElement('canvas'); cnv.width = 512; cnv.height = 384;
  { const g = cnv.getContext('2d');
    g.fillStyle = '#f7f1e3'; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#cfe4f6'; g.fillRect(14, 14, 484, 150);
    g.fillStyle = '#e8d4a8'; g.beginPath(); g.ellipse(256, 236, 200, 58, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6cb04a'; g.beginPath(); for (let x = 60; x <= 452; x += 28) { g.ellipse(x, 214, 22, 14, 0, 0, Math.PI * 2); } g.fill();
    g.fillStyle = '#d9473a'; for (const x of [150, 256, 362]) { g.beginPath(); g.ellipse(x, 202, 40, 14, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(90, 196); g.lineTo(430, 196); g.lineTo(400, 222); g.lineTo(120, 222); g.fill();
    g.fillStyle = '#d6a866'; g.beginPath(); g.ellipse(256, 176, 196, 50, 0, Math.PI, Math.PI * 2); g.lineTo(452, 196); g.lineTo(60, 196); g.fill();
    g.fillStyle = '#f7ead0'; for (const [x, y] of [[180, 160], [250, 150], [320, 162], [210, 175], [290, 178]]) { g.beginPath(); g.ellipse(x, y, 7, 4, 0.4, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#8a6540'; g.lineWidth = 18; g.strokeRect(9, 9, 494, 366);
    g.fillStyle = '#3a3f47'; g.font = 'bold 30px Poppins'; g.fillText('Gus', 410, 350); }
  const cTex = new THREE.CanvasTexture(cnv); cTex.colorSpace = THREE.SRGBColorSpace;
  const canvasBoard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 1.6), [kit.mat(0xf6f2e8, { unique: true }), kit.mat(0xd8cdb8, { unique: true }), kit.mat(0xd8cdb8), kit.mat(0xd8cdb8), kit.mat(0xd8cdb8), kit.mat(0xd8cdb8)]);
  canvasBoard.material[0] = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.9 });   // +x face = painting
  canvasBoard.material[1] = kit.mat(0xd9ccb2, { unique: true });                              // -x face = raw back
  canvasBoard.castShadow = true; canvasPivot.add(canvasBoard);
  const brush = new THREE.Group(); scene.add(brush); kit.rod(brush, [0, 0, 0], [0.55, 0, 0], 0.03, 0x8a6540); kit.box(brush, [0.12, 0.08, 0.08], 0xe8402f, [0.6, -0.04, 0]);
  const hiker = kit.person(scene, [GE.x + 1.7, DECK, GE.z - 1.5], 1.05); kit.box(hiker, [0.42, 0.55, 0.28], 0x4f8fd6, [0, 0.75, -0.3]);
  const sandwich = new THREE.Group(); hiker.add(sandwich); sandwich.position.set(0.0, 1.12, 0.38);
  kit.box(sandwich, [0.5, 0.08, 0.32], 0xd6a866, [0, 0, 0]); kit.box(sandwich, [0.54, 0.05, 0.36], 0x6cb04a, [0, 0.08, 0]); kit.box(sandwich, [0.5, 0.05, 0.3], 0xf2c14e, [0, 0.13, 0]); kit.box(sandwich, [0.5, 0.09, 0.32], 0xd6a866, [0, 0.18, 0]);
  const spurPeople = [kit.person(scene, [GE.x - 3, DECK, GE.z - 5], 1.0), kit.person(scene, [GE.x + 0.5, DECK, GE.z - 6], 1.0), kit.person(scene, [GE.x - 4.5, DECK, GE.z + 3.5], 1.0)];

  // ---------------- overlays ----------------
  const lab = (txt, h = 1, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const HUD = [];
  const SY = f => (1 - 2 * f) * 16 / 9;
  const hud = (txt, t0, t1, f, frac, opts) => { const s = lab(txt, 1, opts); s.name = txt; HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac }); return s; };
  const t200 = at(/^200/, 0, 2.4), t40 = at(/^40/, T0(2), T0(2) + 3.6), t1824 = at(/^1824/, T0(3), T0(3) + 0.6), t1851 = at(/^1851/, T0(5), T0(5) + 0.8);
  const t7 = at(/^seven/i, T0(11), T0(11) + 1.0), t76 = at(/^76/, T0(11), T0(11) + 1.9), t175 = at(/^175/, T0(16), T0(16) + 2.8);
  const tKey = at(/^keystone/i, T0(9), T0(9) + 2.9), tSnap = at(/^snap/i, T0(6), T0(6) + 2.6), tCanvas = at(/^portrait/i, T0(15), T0(15) + 2.6);
  hud('194 m', t200 - 0.15, T0(1), 0.15, 0.1);
  hud('above the Elbe', t200 + 0.35, T0(1), 0.31, 0.068, { color: '#fff1c4' });
  hud('THE VIEW', T0(1) + 0.5, T0(2), 0.15, 0.1);
  hud('40 m deep', t40 - 0.1, T0(3), 0.15, 0.1);
  hud('1824', t1824, T0(4), 0.15, 0.1);
  hud('wooden bridge', t1824 + 0.5, T0(4), 0.31, 0.068, { color: '#fff1c4' });
  hud('weathers fast', T0(4) + 1.2, T0(5), 0.15, 0.09, { color: '#ffd2c8' });
  hud('more visitors', T0(4) + 2.6, T0(5), 0.31, 0.068, { color: '#fff1c4' });
  hud('1851', t1851, T0(6), 0.15, 0.1);
  hud('local sandstone', t1851 + 0.6, T0(6), 0.31, 0.068, { color: '#fff1c4' });
  hud('SNAP!', tSnap - 0.05, T0(7), 0.15, 0.1, { color: '#ffb0a0' });
  hud('rock needles = piers', T0(7) + 1.4, T0(8), 0.15, 0.085);
  hud('timber centring', T0(8) + 1.0, T0(9), 0.15, 0.09);
  hud('KEYSTONE', tKey, T0(10), 0.15, 0.1, { color: '#fff1c4' });
  hud('push into the rock', T0(10) + 1.6, T0(11), 0.15, 0.09);
  hud('7 arches', t7, T0(12), 0.15, 0.1);
  hud('≈ 76 m long', t76, T0(12), 0.31, 0.068, { color: '#fff1c4' });
  hud('ancient sea floor', T0(12) + 0.4, T0(12) + 2.4, 0.15, 0.085);
  hud('water + weather', T0(12) + 2.5, T0(13), 0.15, 0.085);
  hud('NEURATHEN', T0(13) + 2.0, T0(14), 0.15, 0.1);
  hud('medieval rock castle', T0(13) + 2.6, T0(14), 0.31, 0.068, { color: '#fff1c4' });
  hud('still in use', T0(16) + 1.2, T0(17), 0.15, 0.09);
  hud('since 1851', T0(16) + 1.8, T0(17), 0.31, 0.068, { color: '#fff1c4' });
  const title = hud('BASTEI BRIDGE', T0(17) + 0.5, T0(18), 0.17, 0.1);
  const sub = hud('Saxon Switzerland · 1851', T0(17) + 1.0, T0(18), 0.32, 0.06, { color: '#fff1c4' });
  const bGus = kit.bubble(scene, 'Masterpiece!', [0, 0, 0], 1); bGus.visible = false; bGus.name = 'gus';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';
  const rodM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const rod40 = kit.rod(scene, [BX + 3.5, DECK, 0], [BX + 3.5, GF, 0], 0.35, 0, { material: rodM }); rod40.visible = false;

  // ---------------- timeline ----------------
  const ordJ = [3, 2, 4, 1, 5, 0, 6];
  const pathLen = pathCurve.getLength();
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    const sc = t >= T0(12) && t < T0(13) ? V3(X2, 0, Z2) : V3(BX + 40, 120, 0);
    sun.target.position.copy(sc); sun.position.set(sc.x + 120 + 60 * gk, sc.y + 200 - 130 * gk, sc.z + 140); sun.target.updateMatrixWorld();

    // ---- hook rod ----
    // ---- painter + hikers (S1) ----
    painter.visible = t < T0(2);
    pCanvas.rotation.y = 0;
    // ---- S2 wavers + rod ----
    const s2 = t >= T0(2) && t < T0(3);
    wavers.forEach((w, k) => { w.visible = s2; waveArms[k].rotation.z = Math.sin(t * 9 + k) * 0.6; });
    rod40.visible = s2 && t >= t40 - 0.5; if (rod40.visible) kit.growRod(rod40, prog(t, t40 - 0.5, 0.7, ease.out));

    // ---- wooden bridge (S3-S5) ----
    const wOn = t >= T0(3) && t < T0(5) + 1.3;
    wb.visible = wOn;
    if (wOn) {
      const build = prog(t, T0(3) + 0.2, 2.0, ease.linear), rot = prog(t, T0(4) + 0.6, 2.6, ease.inOut), drop = prog(t, T0(5) + 0.1, 1.1, ease.in);
      woodM.color.setHex(0xa77b4c).lerp(new THREE.Color(0x4f4a34), rot); wood2.color.setHex(0x8a6540).lerp(new THREE.Color(0x3f3a2a), rot);
      plankL.forEach((pl, k) => {
        const z = pl.p[2], f = (z - Z0) / LEN, vis = k / NPL <= build, gone = k === 62 && t >= T0(4) + 1.6;
        const sag = rot * 0.8 * Math.sin(Math.PI * clamp(f)) + Math.sin(t * 9 + k * 0.4) * 0.03 * rot;
        setInst(planks, k, [pl.p[0], pl.p[1] - sag - drop * 50 * (0.6 + 0.4 * Math.sin(k)), z], vis && !gone ? pl.s : [0.001, 0.001, 0.001], 0, drop * (k % 2 ? 0.8 : -0.8));
      });
      planks.instanceMatrix.needsUpdate = true;
      stringers.forEach(s => (s.position.y = DECK - 0.85 - rot * 0.4 - drop * 50)); wRails.forEach(r => (r.visible = build > 0.95 && drop < 0.05)); posts.forEach(p => (p.visible = drop < 0.3));
      stringers.forEach(s => (s.visible = build > 0.1));
    }
    fallPlank.visible = t >= T0(4) + 1.6 && t < T0(5);
    if (fallPlank.visible) { const d = t - (T0(4) + 1.6); fallPlank.position.set(BX, DECK - 0.9 - 9.8 * d * d, plankL[62].p[2]); fallPlank.rotation.set(d * 3, 0, d * 2); }

    // ---- quarry (S5) ----
    quarry.visible = t >= T0(5) && t < T0(6);
    chisel.rotation.z = lerp(0.6, -0.3, ease.in(clamp(1 - Math.abs(((t - T0(5)) % 0.45) / 0.225 - 1))));
    sparks.forEach((m, k) => { const d = ((t - T0(5)) % 0.45); m.visible = quarry.visible && d < 0.3; if (m.visible) { const a = k * 2.4, v = 2.5 + (k % 4); m.position.set(-1.1 + Math.cos(a) * v * d, 1.1 + v * d - 9 * d * d, -2.0 + Math.sin(a) * v * d * 0.6); } });
    qBlock.position.set(0, 0.4, lerp(-3.4, -1.6, prog(t, T0(5) + 0.4, 1.0, ease.out)));
    masons.forEach((p, k) => (p.rotation.y = Math.sin(t * 3 + k) * 0.6));
    flyers.forEach((m, k) => {
      const t0 = T0(5) + 0.9 + k * 0.32, d = prog(t, t0, 1.3, ease.linear); m.visible = quarry.visible && t >= t0 && d < 1;
      if (!m.visible) return;
      const A = V3(QX + 4.4, QY + 1.2, QZ + 1), B = V3(BX, needleTop(k % 6) + 1, pierZ[k % 6]);
      m.position.copy(A.clone().lerp(B, d)).add(V3(0, Math.sin(Math.PI * d) * 14, 0)); m.rotation.set(d * 5, d * 3, 0);
    });

    // ---- slab snap (S6) ----
    const s6 = t >= T0(6) && t < T0(7);
    slabA.visible = slabB.visible = s6;
    const tc = (tSnap ?? T0(6) + 2.0) - 0.15, br = prog(t, tc, 0.9, ease.in), fl = Math.max(0, t - tc - 0.6);
    crack.visible = s6 && t >= tc - 0.5 && t < tc + 0.15; if (crack.visible) crack.scale.y = prog(t, tc - 0.5, 0.45);
    slabA.rotation.x = br * 0.9; slabB.rotation.x = -br * 0.9;
    slabA.position.y = slabB.position.y = slabY - 4.9 * fl * fl;
    dust.forEach((m, k) => { const d = t - tc; m.visible = s6 && d > 0 && d < 1.2; if (m.visible) { const a = k * 0.52 * Math.PI; m.position.set(BX + Math.cos(a) * d * 3, slabY - d * 2 + Math.sin(k) * 0.5, (sp2 + sp3) / 2 + Math.sin(a) * d * 3); m.scale.setScalar(0.4 + d * 1.2); } });
    dustM.opacity = 0.85;

    // ---- stone bridge visibility ----
    piers.forEach((p, i) => {
      const k = t < T0(7) ? 0 : t < T0(8) ? prog(t, T0(7) + 0.5 + i * 0.32, 0.45, ease.back) : 1;
      p.g.visible = k > 0.001 && !(t >= T0(12) && t < T0(13)); p.body.scale.y = Math.max(0.001, k);
      p.ring.visible = t >= T0(7) + 0.2 + i * 0.32 && t < T0(8); if (p.ring.visible) { const q = prog(t, T0(7) + 0.2 + i * 0.32, 0.4, ease.back); p.ring.scale.setScalar(Math.max(0.01, q)); p.ring.material.opacity = 1; }
    });
    const vsStart = T0(9) + 0.1, vsDur = Math.max(0.5, (tKey ?? T0(9) + 3) - 0.35 - vsStart);
    spans.forEach(s => {
      let fillK = 0, vsK = 0;
      if (t >= T0(13) || (t >= T0(11) && t < T0(12))) {
        const o = ordJ.indexOf(s.j), t0 = T0(11) + 0.2 + o * 0.36;
        vsK = s.j === BIG || t >= T0(13) ? 1 : prog(t, t0, 0.4, ease.back);
        fillK = t >= T0(13) ? 1 : prog(t, t0 + (s.j === BIG ? 0 : 0.15), 0.45, ease.back);
      } else if (s.j === BIG && t >= T0(9) && t < T0(11)) vsK = 2;
      s.g.visible = (vsK > 0.001 || fillK > 0.001);
      s.fillG.visible = fillK > 0.001; s.fillG.scale.set(1, Math.max(0.001, fillK), 1);
      if (vsK === 2) {
        // drop in alternately from both springings, keystone last
        s.vs.forEach((m, k) => {
          const mid = (s.n - 1) / 2, rank = k <= mid ? k * 2 : (s.n - 1 - k) * 2 + 1, key = k === mid;
          const t0 = key ? (tKey ?? vsStart + vsDur) - 0.25 : vsStart + (rank / (s.n - 1)) * vsDur;
          const d = prog(t, t0, key ? 0.25 : 0.3, ease.in);
          m.visible = t >= t0; m.position.copy(m.userData.home).add(V3(0, (1 - d) * (key ? 7 : 5), 0));
        });
      } else s.vs.forEach(m => { m.visible = vsK > 0.001; m.position.copy(m.userData.home).multiplyScalar(1); m.scale.setScalar(1); });
      if (vsK > 0.001 && vsK < 1) s.g.scale.set(1, vsK, 1); else s.g.scale.set(1, 1, 1);
    });
    // centring (S8-S10)
    cent.visible = t >= T0(8) && t < T0(11);
    cent.position.y = -14 * (1 - prog(t, T0(8) + 0.1, 1.3, ease.out)) - 30 * prog(t, T0(10) + 0.3, 1.2, ease.in);
    builders.forEach((b, k) => { b.visible = t >= T0(9) && t < T0(11); b.position.y = pierTop(k ? 3 : 2) + 0.3; b.rotation.y = Math.sin(t * 2 + k) * 0.8 + (k ? Math.PI : 0); });
    // glow pours down through the rock (S10)
    const gOn = t >= T0(10) + 1.0 && t < T0(11) + 0.4;
    ringM.emissive.setHex(0xff7a1a); ringM.emissiveIntensity = gOn ? 0.5 * (0.6 + 0.4 * Math.sin(t * 8)) * (1 - prog(t, T0(11), 0.4)) : 0;
    glowM.opacity = gOn ? 0.55 * (1 - prog(t, T0(11), 0.4)) : 0;
    piers.forEach((p, i) => { const near = i === 2 || i === 3 || i === 1 || i === 4; p.glow.visible = gOn && near; if (p.glow.visible) { const k = prog(t, T0(10) + 1.0 + (i === 2 || i === 3 ? 0 : 0.5), 1.6, ease.out); const n = pierNeedles[i]; p.glow.scale.set(n.rt * 1.35 + 0.6, Math.max(0.01, k * (p.yb - GF + 1)), n.rt * 1.35 + 0.6); } });

    // ---- diorama (S12) ----
    const dOn = t >= T0(12) && t < T0(13);
    dio.visible = dOn;
    if (dOn) {
      const u = t - T0(12), fillK2 = prog(u, 0.0, 2.0, ease.out), drain = prog(u, 2.1, 0.7, ease.inOut), ero = prog(u, 2.6, 1.7, ease.inOut);
      sea.scale.y = Math.max(0.01, (TH - 1) * (1 - drain)); sea.position.y = 3; sea.visible = drain < 0.99;
      layers.forEach((l, k) => { const kk = clamp(fillK2 * NL - k); l.visible = kk > 0.001 && u < 2.6; l.scale.y = Math.max(0.01, kk); });
      grains.forEach((m, k) => { const ph = (u * 1.4 + k / 40) % 1; m.visible = u < 2.0; m.position.set(-TW / 2 + 2 + ((k * 37) % 28), 3 + TH - ph * (TH - fillK2 * NL * LH), -TD / 2 + 2 + ((k * 13) % 16)); });
      cols.visible = u >= 2.6;
      if (cols.visible) { colMeta.forEach((c, i) => { const x = -TW / 2 + 0.3 + (c.a + 0.5) * cw, z = -TD / 2 + 0.3 + (c.b + 0.5) * cd; let hk = 1; if (!c.keep) hk = 1 - clamp(ero * 1.25 - c.ph * 0.25); const topK = NL * hk; const band = clamp(topK - c.k); setInst(cols, i, [x, 3 + c.k * LH + band * LH / 2, z], band > 0.001 ? [cw * (c.keep ? 0.86 - 0.1 * ero * (c.k % 2) : 0.98), band * LH, cd * (c.keep ? 0.86 : 0.98)] : [0.001, 0.001, 0.001]); }); cols.instanceMatrix.needsUpdate = true; }
      dioPines.forEach((p, k) => { const q = prog(u, 3.6 + k * 0.04, 0.4, ease.back); p.visible = q > 0.01; p.scale.setScalar(Math.max(0.01, q)); });
      rain.forEach((m, k) => { const ph = (u * 2.2 + k / 50) % 1; m.visible = u > 2.6; m.position.set(-TW / 2 + 1 + ((k * 29) % 30), 3 + TH + 2 - ph * (TH + 2 - 3), -TD / 2 + 1 + ((k * 11) % 18)); });
    }

    // ---- Neurathen (S13) ----
    const nOn = t >= T0(13) && t < T0(14);
    const ga = prog(t, T0(13) + 0.3, 0.8) * (1 - prog(t, T0(13) + 2.6, 0.9));
    ghostM.opacity = 0.5 * ga; ghostRoofM.opacity = 0.6 * ga; halls.visible = nOn && ga > 0.01;
    const sl = nOn ? prog(t, T0(13) + 2.6, 0.6) : 0; slotM.emissive.setHex(0xff9a40); slotM.emissiveIntensity = sl * (0.6 + 0.4 * Math.sin(t * 7));
    walks.forEach(w => (w.g.visible = t >= T0(13)));
    castleVisitors.forEach((p, k) => { const w = walks[k % walks.length], f = ((t * 0.08 + k * 0.29) % 1) - 0.5; p.visible = t >= T0(13); const dirc = new THREE.Vector3(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)); p.position.copy(w.g.position).addScaledVector(dirc, f * w.L * 0.9).add(V3(0, 0.1 + Math.abs(Math.sin(t * 7 + k)) * 0.08, 0)); p.rotation.y = w.g.rotation.y; });

    // ---- walkers ----
    hideWalkers();
    if (t < T0(2)) {
      // S0-S1: hikers climbing the path up from the river
      for (let k = 0; k < 14; k++) { const f = clamp(0.08 + k * 0.055 + (t - T0(1)) * 0.045, 0, 0.995), p = pathCurve.getPointAt(f), q = pathCurve.getPointAt(Math.min(1, f + 0.01)); walkerOn(k, p.x, H(p.x, p.z), p.z, Math.atan2(q.x - p.x, q.z - p.z), t); }
    } else if (t >= T0(3) && t < T0(5)) {
      const build = prog(t, T0(3) + 0.2, 2.0, ease.linear), rot = prog(t, T0(4) + 0.6, 2.6, ease.inOut);
      const n = t < T0(4) ? 6 : Math.round(lerp(6, 34, prog(t, T0(4) + 0.4, 3.0, ease.linear)));
      for (let k = 0; k < n; k++) { const dirn = k % 2 ? 1 : -1, sp = 1.2 + (k % 5) * 0.12; let z = ((k * 13.7 + dirn * sp * (t - T0(3)) * 1.0) % (LEN + 4) + LEN + 4) % (LEN + 4) + Z0 - 2; const f = (z - Z0) / LEN; if (f > build + 0.02) continue; walkerOn(k, BX + (dirn > 0 ? 0.7 : -0.7), DECK - 0.07 - rot * 0.8 * Math.sin(Math.PI * clamp(f)), z, dirn > 0 ? 0 : Math.PI, t); }
    } else if (t >= T0(16)) {
      for (let k = 0; k < 46; k++) { const dirn = k % 2 ? 1 : -1, sp = 1.1 + (k % 5) * 0.12, span = LEN + 30; const z = ((k * span / 46 + dirn * sp * t) % span + span) % span - span / 2; walkerOn(k, BX + (dirn > 0 ? 0.75 : -0.75) + Math.sin(k) * 0.15, DECK, z, dirn > 0 ? 0 : Math.PI, t); }
    }
    // spur visitors + hiker with sandwich
    const spurOn = t >= T0(14) && t < T0(16);
    hiker.visible = spurPeople[0].visible = spurPeople[1].visible = spurPeople[2].visible = spurOn;
    spurPeople.forEach((p, k) => { if (k < 2) { const f = ((t * 0.55 + k * 0.5) % 1); p.position.set(GE.x - 4.2 + k * 1.2, DECK + Math.abs(Math.sin(t * 7 + k)) * 0.1, GE.z - 6 + f * 12); p.rotation.y = 0; } else p.rotation.y = Math.sin(t * 0.9 + k) * 1.2; });
    hiker.rotation.y = -0.9 + Math.sin(t * 1.3) * 0.2; sandwich.position.y = 1.12 + Math.sin(t * 2.2) * 0.05;
    gEasel.visible = canvasPivot.visible = spurOn;

    // ---- Gus ----
    let gOnB = false;
    if (spurOn) {
      gOnB = true;
      const turn = prog(t, T0(15) + 0.5, 0.7, ease.inOut), hop = prog(t, T0(15) + 0.2, 0.5, ease.out);
      canvasPivot.rotation.y = Math.PI * (1 - turn);                                           // front (+x face) points at Gus (-x) before the turn
      const gx = lerp(GE.x - 1.4, GE.x + 0.3, hop), gz = lerp(GE.z + 1.1, GE.z + 1.5, hop);
      gus.position.set(gx, DECK + Math.abs(Math.sin(t * 6)) * 0.05 + (hop > 0 && hop < 1 ? Math.sin(Math.PI * hop) * 0.6 : 0), gz);
      gus.rotation.set(0, t < T0(15) + 0.2 ? 0.67 + Math.sin(t * 3) * 0.1 : lerp(0.67, -0.5, hop), 0);
      const dab = t < T0(15) ? Math.max(0, Math.sin(t * 7)) : 0;
      gus.userData.flap(t, false);
      gus.traverse(o => { if (o.userData && o.userData.side) o.rotation.x = (t < T0(15) ? 0.15 + 0.5 * dab : 0.2 + 1.0 * prog(t, T0(15) + 1.2, 0.3)) * o.userData.side; });
      // brush held at the beak tip
      const bp = gus.localToWorld(V3(1.0, 1.15, 0)); brush.position.copy(bp); brush.rotation.set(0, gus.rotation.y, -0.2 - dab * 0.3); brush.visible = true;
      if (t < T0(15)) brush.position.x += dab * 0.12;
    } else brush.visible = false;
    if (t >= T0(18) - 0.05) {
      gOnB = true; const s = finalSeat(), k = prog(t, T0(18) - 0.05, 0.7, ease.out);
      gus.position.set(s.x + 5 * (1 - k), s.y + 3 * (1 - k), s.z);
      gus.rotation.set(0, -0.55 + Math.sin(t * 4) * 0.25 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOnB;
  });
  function finalSeat() { return V3(BX + DW / 2 + 0.1, DECK + 1.16, spanZ[5] - 1.5); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const clampCam = (p, m = 3) => { p[1] = Math.max(p[1], H(p[0], p[2]) + m); return p; };
  // S0 hook: from the water beside the steamer, rocket up the cliff to the needles and the gap
  dir.follow(0, (t, u) => {
    const e = ease.inOut(clamp(t / 4.6)), x = lerp(104, 16, e), z = lerp(22, 12, e), y = lerp(3.5, 176, Math.pow(e, 1.15));
    const p = clampCam([x, y, z], 9);
    return { pos: p, look: [lerp(70, BX, smooth(0.2, 1, e)), lerp(10, 158, smooth(0.15, 1, e)), lerp(8, 0, e)] };
  });
  // S1: alongside the hikers on the path, rising to the painter at the rim
  dir.follow(T0(1), (t, u) => {
    const f = clamp(0.08 + 7 * 0.055 + (t - T0(1)) * 0.045), p = pathCurve.getPointAt(f);
    return { pos: clampCam([p.x + lerp(9, 4, u), H(p.x, p.z) + lerp(4, 7, u), p.z + lerp(10, 12, u)], 3), look: [lerp(p.x, PP.x, u * 0.8), lerp(H(p.x, p.z) + 1.2, ppY + 1.5, u * 0.8), lerp(p.z, PP.z, u * 0.8)] };
  });
  // S2: hanging between the towers, looking down into the gorge as the 40 m line grows
  dir.follow(T0(2), (t, u) => ({ pos: [BX + lerp(20, 11, u), lerp(178, 152, u), lerp(-16, 10, u)], look: [BX, lerp(150, 132, u), lerp(-4, 4, u)] }));
  // S3-S4: wooden bridge goes in, then weathers and fills with people
  dir.follow(T0(3), (t, u) => { const tt = clamp((t - T0(3)) / (T0(5) - T0(3))); return { pos: [BX + lerp(30, 12, tt), lerp(172, 165.5, tt), lerp(-42, 18, tt)], look: [BX, DECK - lerp(3, 1, tt), lerp(-10, 14, tt)] }; });
  // S5: close on the masons at the quarry, blocks lobbing toward the gorge
  dir.follow(T0(5), (t, u) => ({ pos: [QX + lerp(-5, -1, u), QY + lerp(2.6, 4.2, u), QZ + lerp(6.5, 9.5, u)], look: [lerp(QX - 0.5, BX - 2, smooth(0.25, 1, u)), lerp(QY + 1.2, QY - 4, smooth(0.25, 1, u)), lerp(QZ - 1.5, -28, smooth(0.25, 1, u))] }));
  // S6: side-on to the slab across the big gap
  dir.follow(T0(6), (t, u) => ({ pos: [BX + lerp(15, 10, u), slabY - lerp(2.0, 5.0, u), (sp2 + sp3) / 2 + lerp(-8, 6, u)], look: [BX, slabY + lerp(1.5, -2.5, u), (sp2 + sp3) / 2] }));
  // S7: tracking along the needle tops as the pier caps pop on
  dir.follow(T0(7), (t, u) => ({ pos: [BX + lerp(16, 12, u), DECK + lerp(4, 1, u), lerp(-34, 26, u)], look: [BX, needleTop(2) + 1, lerp(-22, 32, u)] }));
  // S8-S9: the big arch: centring rises, voussoirs climb, keystone
  dir.follow(T0(8), (t, u) => { const tt = clamp((t - T0(8)) / (T0(10) - T0(8))); return { pos: [BX + lerp(26, 13, tt), lerp(148, 161, tt), bS.z + lerp(-15, 10, tt)], look: [BX, lerp(152, bS.ys + 5.5, tt), bS.z] }; });
  // S10: low under the arch, looking up then down the glowing needles
  dir.follow(T0(10), (t, u) => ({ pos: [BX + lerp(16, 20, u), lerp(146, 134, u), bS.z + lerp(9, -7, u)], look: [BX, lerp(156, 142, u), bS.z] }));
  // S11: flyby down the length of the bridge as the arches pop
  dir.follow(T0(11), (t, u) => ({ pos: [BX + lerp(34, 40, u), lerp(160, 168, u), lerp(-50, 34, u)], look: [BX, 158, lerp(-14, 8, u)] }));
  // S12: diorama orbit
  dir.add({ t0: T0(12), orbit: { center: [X2, 8, Z2], radius: 42, radius2: 33, height: 28, height2: 20, a0: -0.8, a1: 0.8, lookY: 5 }, push: 0, drift: 0 });
  // S13: from the end of the bridge toward the castle rocks
  dir.follow(T0(13), (t, u) => ({ pos: [lerp(-10, 6, u), lerp(181, 171, u), lerp(46, 80, u)], look: [-40, lerp(158, 150, u), lerp(98, 110, u)] }));
  // S14: Gus at his easel on the viewpoint spur
  dir.follow(T0(14), (t, u) => { const a = lerp(0.15, 1.25, u), r = lerp(5.4, 4.0, u); return { pos: [GE.x - 1 + Math.cos(a) * r, DECK + lerp(2.2, 1.9, u), GE.z + 0.6 + Math.sin(a) * r], look: [GE.x - 0.9, DECK + 1.1, GE.z + 0.6] }; });
  // S15: the reveal — push in on the painting, the hiker and his sandwich beside it
  dir.follow(T0(15), (t, u) => { const a = lerp(-0.6, 0.15, u), r = lerp(6.0, 4.5, u); return { pos: [GE.x + Math.cos(a) * r, DECK + lerp(2.2, 1.9, u), GE.z - 0.3 + Math.sin(a) * r], look: [GE.x + 0.8, DECK + 1.2, GE.z - 0.3] }; });
  // S16: alongside the walkers at deck level
  dir.follow(T0(16), (t, u) => ({ pos: [BX + lerp(5.5, 4.2, u), DECK + lerp(2.6, 1.8, u), lerp(-34, 12, u)], look: [BX, DECK + 1.1, lerp(-20, 24, u)] }));
  // S17: golden sweep round the bridge from the valley side
  dir.add({ t0: T0(17), orbit: { center: [BX, 152, 0], radius: 56, radius2: 44, height: 8, height2: 18, a0: 0.55, a1: 1.75, lookY: 6 }, push: 0, drift: 0, ease: ease.linear });
  // S18: Gus on the parapet, camera moves in
  dir.follow(T0(18), (t, u) => { const g = finalSeat(); const d = lerp(6.4, 4.6, u), al = lerp(-4.5, 2.0, u); return { pos: [g.x + d, g.y + 2.4, g.z + al], look: [g.x - 1.4, g.y + 2.2, g.z + 0.5] }; });

  dir.punch([t200, t40, t1824, t1851, tSnap, tKey, t7, t76, tCanvas, t175, T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + bubbles after the camera is placed
  const _v = new THREE.Vector3();
  const bubbleAt = (b, w, t0, t1, t, dx = 0.12, dy = 0.1, frac = 0.07) => {
    if (t >= t0 && t < t1) { _v.copy(w).project(camera); placeHud(b, camera, clamp(_v.x + dx, -0.8, 0.35), clamp(_v.y * 16 / 9 + dy, SY(0.36), SY(0.16)), frac, prog(t, t0, 0.4, ease.back)); }
    else b.visible = false;
  };
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    bubbleAt(bGus, gus.position.clone().add(V3(0, 1.6, 0)), T0(15) + 1.3, T0(16), t, -0.1, 0.3, 0.075);
    if (t >= T0(18) + 0.6) { _v.copy(gus.position).add(V3(0, 1.3, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.3, -0.6, 0.62), Math.min(_v.y * 16 / 9 - 0.02, SY(0.62)), 0.075, prog(t, T0(18) + 0.6, 0.4, ease.back)); }
    else bNext.visible = false;
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  piers.forEach((p, i) => sfx.push({ t: T0(7) + 0.5 + i * 0.32, type: 'pop' }));
  spans.forEach(s => s.j !== BIG && sfx.push({ t: T0(11) + 0.2 + ordJ.indexOf(s.j) * 0.36 + 0.2, type: 'pop' }));
  [0, 1, 2, 3, 4, 5].forEach(k => sfx.push({ t: T0(5) + 0.2 + k * 0.45, type: 'ding' }));
  sfx.push({ t: (tSnap ?? T0(6) + 2) - 0.1, type: 'thud' }, { t: (tKey ?? T0(9) + 3), type: 'thud' }, { t: T0(10) + 1.4, type: 'thud' }, { t: T0(4) + 1.9, type: 'thud' }, { t: T0(15) + 0.9, type: 'whoosh' }, { t: T0(18) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`bastei: len ${LEN.toFixed(1)}, needles ${needles.length}, segs ${segs.length}, trees ${treeList.length}, pierTops ${pierZ.map((z, i) => needleTop(i).toFixed(1)).join(',')}`);
  return { director: dir, update, sfx };
}

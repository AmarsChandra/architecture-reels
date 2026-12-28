// Glenfinnan Viaduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the River Finnan runs along +z down the glen into a loch (z > 300). The line crosses the glen on a
// 380 m mass-concrete viaduct of 21 arches, curved on a ~241 m radius (curve centre on the loch side, +z),
// deck about 30 m above the river. A second, smaller viaduct "down the line" sits in its own diorama at X2.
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

  // ---------------- line geometry ----------------
  const R = 241, LV = 380, HALF = LV / 2, NSP = 21, PITCH = LV / NSP, DECK = 30, AR = 7.5, SPRING = DECK - 9.6, DW = 5.2;
  function P(u) {   // track centreline at rail level; straight tangents beyond the viaduct ends
    const uu = clamp(u, -HALF, HALF), a = uu / R, hx = Math.cos(a), hz = Math.sin(a), k = u - uu;
    return { x: R * Math.sin(a) + hx * k, y: DECK, z: R * (1 - Math.cos(a)) + hz * k, hx, hz };
  }
  const outw = u => { const a = clamp(u, -HALF, HALF) / R; return { x: Math.sin(a), z: -Math.cos(a) }; };   // away from the loch
  const yaw = p => Math.atan2(-p.hz, p.hx);
  const EP = P(HALF), EM = P(-HALF);

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.043 + z * 0.021) * 0.8 + Math.sin(x * 0.017 - z * 0.037) * 1.3 + Math.sin(x * 0.091 + z * 0.067) * 0.45;
  const rayDist = (x, z, E, sgn) => { const hx = E.hx * sgn, hz = E.hz * sgn; const k = Math.max(0, (x - E.x) * hx + (z - E.z) * hz); return Math.hypot(x - E.x - hx * k, z - E.z - hz * k); };
  function H(x, z) {
    const ax = Math.abs(x), w = 52 + Math.max(0, z - 110) * 0.38;
    let y = 30 * Math.pow(smooth(w, w + 150, ax), 1.25) + Math.max(0, ax - (w + 150)) * 0.62;
    y += Math.max(0, -z - 30) * 0.42 * (0.6 + 0.4 * smooth(0, 120, ax));
    y += nz(x, z) * (1 + y * 0.03);
    if (ax < 10 && z > -90) y = lerp(y, lerp(-1.5, y, smooth(6.5, 10, ax)), smooth(-90, -60, z));
    if (z > 300 && ax < w + 30) y = lerp(y, -3.5, smooth(300, 322, z) * (1 - smooth(w + 5, w + 30, ax)));
    // railway formation on both approaches
    for (const [E, sg] of [[EP, 1], [EM, -1]]) {
      const kk = (x - E.x) * E.hx * sg + (z - E.z) * E.hz * sg; if (kk < -12) continue;
      const d = rayDist(x, z, E, sg), wgt = smooth(-12, 8, kk) * (1 - smooth(5, 22, d));
      if (wgt > 0) y = lerp(y, kk < 0 ? Math.min(y, DECK - 0.7) : DECK - 0.7, wgt);
    }
    return y;
  }
  const colorFn = (c, y, sl, x, z) => {
    if (Math.abs(x) < 9 && y < 0) c.set(0x9c9585);
    else if (y < -1.5 && z > 290) c.set(0xb9a98a);
    else if (sl > 1.4) c.set(0x8b8780);
    else if (sl > 0.8) c.set((Math.floor(x / 11) + Math.floor(z / 9)) % 3 ? 0x7d8a52 : 0x8f7f62);
    else if (y > 70) c.set((Math.floor(x / 13) + Math.floor(z / 11)) % 2 ? 0x94876a : 0x8a9160);
    else c.set((Math.floor(x / 17) + Math.floor(z / 13)) % 2 ? 0x8fb866 : 0x7fae5b);
  };
  terrain(scene, [-720, -620, 720, 720], 6, H, colorFn);
  const loch = kit.water(scene, [1400, 460], [0, -0.7, 540]);
  // river + foam
  const waterM = kit.mat(0x6fb3d2, { roughness: 0.3, unique: true });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(14, 400), waterM); river.rotation.x = -Math.PI / 2; river.position.set(0, -0.6, 120); river.receiveShadow = true; scene.add(river);
  const foam = []; const foamM = kit.mat(0xf2f8fb);
  for (let i = 0; i < 160; i++) { const m = kit.box(scene, [0.7, 0.12, 2.4], 0, [0, 0, 0], { material: foamM }); m.castShadow = false; foam.push({ m, z0: -340 + i * 4.2, x: ((i * 37) % 11 - 5) * 1.0 }); }
  on(t => foam.forEach(f => { const z = -80 + (((f.z0 + 340) + t * 9) % 390); f.m.position.set(f.x * 0.9 + Math.sin(t * 2 + f.z0) * 0.4, -0.5, z); f.m.visible = z < 310; }));
  // boulders in and beside the river (detail for the low hook)
  const rr = rng(77), rocks = [];
  for (let i = 0; i < 420; i++) { const z = -120 + rr() * 440, x = (rr() - 0.5) * 30; const s = 0.6 + rr() * 2.0; rocks.push({ p: [x, H(x, z) - 0.1, z], s: [s * 1.3, s * 0.8, s], r: rr() * 3, rx: rr() * 2, c: [0x8f8a84, 0x7d7873, 0xa29c94][i % 3] }); }
  inst(scene, kit.mat(0xffffff), rocks, new THREE.DodecahedronGeometry(0.6, 0));

  // ---------------- track (instanced, in pieces) ----------------
  const railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), sleeperM = kit.mat(0x6b5a4a), bedM = kit.mat(0xa89b86);
  function trackGroup(parent, u0, u1, bed) {
    const beds = [], rails = [], sls = [];
    for (let u = u0; u < u1 - 0.01; u += 2) {
      const a = P(u), b = P(Math.min(u1, u + 2)), m = [(a.x + b.x) / 2, DECK, (a.z + b.z) / 2], len = Math.hypot(b.x - a.x, b.z - a.z), r = Math.atan2(-(b.z - a.z), b.x - a.x);
      const nx = -(b.z - a.z) / len, nzz = (b.x - a.x) / len;
      if (bed) beds.push({ p: [m[0], DECK - 0.35, m[2]], s: [len + 0.05, 0.6, 3.6], r });
      for (const k of [-0.72, 0.72]) rails.push({ p: [m[0] + nx * k, DECK + 0.2, m[2] + nzz * k], s: [len + 0.03, 0.15, 0.12], r });
      for (const q of [0, 1]) { const f = P(u + q); sls.push({ p: [f.x, DECK + 0.06, f.z], s: [0.3, 0.14, 2.4], r }); }
    }
    const g = new THREE.Group(); parent.add(g);
    if (beds.length) inst(g, bedM, beds, boxG); inst(g, sleeperM, sls, boxG); inst(g, railM, rails, boxG);
    return g;
  }
  trackGroup(scene, -520, -HALF - 6, true); trackGroup(scene, HALF + 6, 520, true);

  // ---------------- the viaduct ----------------
  const conM = kit.mat(0xc9c5bc, { unique: true }), conM2 = kit.mat(0xbdb8ae, { unique: true }), liftM = kit.mat(0xa29d93), capM = kit.mat(0xd8d3c9);
  const xrayM = kit.mat(0xb9d4e8, { unique: true, transparent: true, opacity: 0.28 }); xrayM.depthWrite = false;
  const topW = DECK - 0.6 - SPRING;
  const spanGeo = (() => {
    const hw = PITCH / 2 + 0.04, sh = new THREE.Shape();
    sh.moveTo(-hw, 0); sh.lineTo(-AR, 0); sh.absarc(0, 0, AR, Math.PI, 0, true); sh.lineTo(hw, 0); sh.lineTo(hw, topW); sh.lineTo(-hw, topW); sh.lineTo(-hw, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: DW - 0.4, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -(DW - 0.4) / 2); return g;
  })();
  const ringGeo = (() => {
    const s = new THREE.Shape(); s.absarc(0, 0, AR + 0.9, 0, Math.PI, false); s.lineTo(-AR, 0); s.absarc(0, 0, AR, Math.PI, 0, true); s.lineTo(AR + 0.9, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: DW - 0.2, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -(DW - 0.2) / 2); return g;
  })();
  const spans = [];
  for (let j = 0; j < NSP; j++) {
    const uc = -HALF + (j + 0.5) * PITCH, p = P(uc);
    const g = new THREE.Group(); g.position.set(p.x, SPRING, p.z); g.rotation.y = yaw(p); scene.add(g);
    const wall = new THREE.Mesh(spanGeo, j % 2 ? conM : conM2); wall.castShadow = wall.receiveShadow = true; g.add(wall);
    const ring = new THREE.Mesh(ringGeo, capM); ring.castShadow = true; g.add(ring);
    kit.box(g, [PITCH + 0.12, 0.6, DW + 0.4], 0, [0, topW, 0], { material: capM });
    for (const zz of [-1, 1]) kit.box(g, [PITCH + 0.1, 1.0, 0.38], 0, [0, topW + 0.5, zz * (DW / 2 + 0.01)], { material: capM });
    // pour lines on the spandrels
    const lines = [];
    for (let y = 1.2; y < topW - 0.5; y += 1.5) for (const zz of [-1, 1]) {
      const xs = y < AR + 0.9 ? Math.sqrt((AR + 0.9) ** 2 - y * y) : 0, L = PITCH / 2 - xs;
      if (L > 0.5) for (const sg of [-1, 1]) lines.push({ p: [sg * (xs + L / 2), y, zz * ((DW - 0.4) / 2 + 0.04)], s: [L, 0.1, 0.06] });
      if (xs === 0) lines.push({ p: [0, y, zz * ((DW - 0.4) / 2 + 0.04)], s: [PITCH, 0.1, 0.06] });
    }
    inst(g, liftM, lines, boxG, false);
    const tg = new THREE.Group(); scene.add(tg); trackGroup(tg, -HALF + j * PITCH, -HALF + (j + 1) * PITCH, false);
    spans.push({ j, g, wall, ring, tg, uc, p });
  }
  const KING = [7, 14];
  const piers = [];
  for (let i = 1; i < NSP; i++) {
    const u = -HALF + i * PITCH, p = P(u), gy = H(p.x, p.z), h = SPRING - gy, king = KING.includes(i);
    const g = new THREE.Group(); g.position.set(p.x, SPRING, p.z); g.rotation.y = yaw(p); scene.add(g);
    const wA = PITCH - 2 * AR + 0.1, dA = king ? DW + 2.6 : DW - 0.4;
    const body = kit.box(g, [wA, h + 30, dA], 0, [0, -h - 30, 0], { material: i % 2 ? conM2 : conM });
    if (king) { kit.box(g, [wA + 0.6, 1.0, dA + 0.6], 0, [0, -0.6, 0], { material: capM }); kit.box(g, [wA + 0.3, 1.4, dA - 0.3], 0, [0, topW + 0.3, 0], { material: capM }); }
    const lines = [];
    for (let y = -h + 1.2; y < -0.2; y += 1.5) for (const zz of [-1, 1]) lines.push({ p: [0, y, zz * (dA / 2 + 0.03)], s: [wA + 0.02, 0.1, 0.06] });
    inst(g, liftM, lines.length ? lines : [{ p: [0, -999, 0], s: [0.01, 0.01, 0.01] }], boxG, false);
    piers.push({ i, u, p, gy, h, g, body, king, wA, dA });
  }
  const pierBy = i => piers.find(q => q.i === i);
  const abut = [EM, EP].map((E, k) => { const g = new THREE.Group(); g.position.set(E.x, 0, E.z); g.rotation.y = yaw(E); scene.add(g); kit.box(g, [10, DECK - 0.6 + 20, DW + 1.4], 0, [k ? 4 : -4, -20, 0], { material: conM2 }); return g; });

  // ---------------- naive stone piers (S1-S3) ----------------
  const stoneMs = [kit.mat(0x9a8f80), kit.mat(0x8a8072), kit.mat(0xa89c8a)];
  const stonePiers = [];
  for (let i = 6; i <= 15; i++) {
    const pr = pierBy(i), g = new THREE.Group(); g.position.copy(pr.g.position).setY(pr.gy - 0.4); g.rotation.y = pr.g.rotation.y; scene.add(g);
    const blocks = []; let c = 0;
    for (let y = 0; y < pr.h + 0.4; y += 1.3, c++) for (let b = 0; b < 2; b++) {
      const m = kit.box(g, [3.6, 1.24, 2.7], 0, [0, y, (b - 0.5) * 2.78 + (c % 2 ? 0.3 : -0.3) * 0], { material: stoneMs[(c + b + i) % 3] });
      blocks.push({ m, y: y + 1.3 });
    }
    stonePiers.push({ g, blocks, h: pr.h, i });
  }

  // ---------------- mason yard (S2), mixer (S3) ----------------
  const YARD = { x: -40, z: 46 }; const yg = H(YARD.x, YARD.z);
  const yard = new THREE.Group(); yard.position.set(YARD.x, yg, YARD.z); scene.add(yard);
  kit.box(yard, [2.2, 0.9, 1.4], 0x7a5a3a, [0, 0, 0]);                                   // bench
  const block = new THREE.Group(); block.position.set(0, 0.9, 0); yard.add(block);
  const flakes = []; for (let k = 0; k < 6; k++) flakes.push(kit.box(block, [1.3, 0.16, 0.95], 0, [0, 0.08 + k * 0.17, 0], { material: stoneMs[k % 3] }));
  const mason = kit.person(yard, [-1.6, 0, 0.2], 1.05); mason.rotation.y = 0;
  const armG = new THREE.Group(); armG.position.set(-1.45, 1.25, 0.2); yard.add(armG);
  kit.rod(armG, [0, 0, 0], [0.9, 0, 0], 0.07, 0x161616); kit.box(armG, [0.35, 0.3, 0.3], 0x4b5560, [0.95, -0.15, 0]);
  const sparkM = kit.mat(0xffd24a, { emissive: 0xffb000, emissiveIntensity: 1.4 });
  const sparks = []; for (let k = 0; k < 14; k++) { const m = kit.box(yard, [0.12, 0.12, 0.12], 0, [0, 0, 0], { material: sparkM }); m.castShadow = false; sparks.push(m); }
  const pile = []; for (let k = 0; k < 9; k++) pile.push(kit.box(yard, [1.2, 0.8, 0.9], 0, [2.4 + (k % 3) * 1.25, Math.floor(k / 3) * 0.82, -1.6], { material: stoneMs[k % 3] }));
  const yardMasons = [kit.person(yard, [3.5, 0, 1.8], 1.05), kit.person(yard, [-3.5, 0, -2], 1.05)];
  // mixer + mould
  const MIX = { x: -24, z: 52 }; const mg = H(MIX.x, MIX.z);
  const mixer = new THREE.Group(); mixer.position.set(MIX.x, mg, MIX.z); scene.add(mixer);
  kit.box(mixer, [3.2, 1.0, 2.2], 0x4f8fd6, [0, 0, 0]);
  const drum = new THREE.Group(); drum.position.set(0, 2.3, 0); drum.rotation.z = 0.5; mixer.add(drum);
  const dm = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.4, 10), kit.mat(0xf2b632)); dm.castShadow = true; drum.add(dm);
  for (let k = 0; k < 4; k++) { const fin = kit.box(drum, [0.15, 2.0, 0.3], 0xd08a1a, [0, -1.0, 0]); fin.position.set(Math.cos(k * 1.57) * 1.25, -1.0 + 1.0, Math.sin(k * 1.57) * 1.25); }
  const chute = kit.box(mixer, [2.8, 0.2, 0.6], 0x8a8f96, [2.3, 1.5, 0]); chute.rotation.z = -0.45;
  const greyM = kit.mat(0x9e9a92, { roughness: 0.6 });
  const stream = kit.box(mixer, [0.45, 1, 0.45], 0, [3.6, 0, 0], { material: greyM }); stream.castShadow = false;
  const mould = new THREE.Group(); mould.position.set(4.6, 0, 0); mixer.add(mould);
  const woodM = kit.mat(0x9a7448), wood2 = kit.mat(0xb48b5a);
  for (const [w, d, x, z] of [[4, 0.2, 0, 1.6], [4, 0.2, 0, -1.6], [0.2, 3.2, 2, 0], [0.2, 3.2, -2, 0]]) kit.box(mould, [w, 1.8, d], 0, [x, 0, z], { material: woodM });
  const fill = kit.box(mould, [3.8, 1, 3.0], 0, [0, 0, 0], { material: greyM });
  const mixCrew = [kit.person(mixer, [-2.2, 0, 1.6], 1.05), kit.person(mixer, [5.5, 0, 2.4], 1.05), kit.person(mixer, [6.2, 0, -2.2], 1.05)];
  const gravel = kit.box(mixer, [3, 1.2, 2.4], 0x8b8378, [-4.2, 0, -0.5]); const sand = kit.box(mixer, [2.4, 0.9, 2.0], 0xd9c28e, [-4.2, 0, 2.2]);

  // ---------------- test rig (S4-S5) ----------------
  const RIG = { x: 64, z: 52 }; const rgY = H(RIG.x, RIG.z);
  const rig = new THREE.Group(); rig.position.set(RIG.x, rgY, RIG.z); scene.add(rig);
  kit.box(rig, [16, 0.4, 7], 0x8d9399, [0, 0, 0]);
  for (const x of [-6, 6]) kit.box(rig, [1.4, 2.6, 2.4], 0x6d7680, [x, 0.4, 0]);
  const beamL = new THREE.Group(), beamR = new THREE.Group(); beamL.position.set(-6.5, 3.0, 0); beamR.position.set(6.5, 3.0, 0); rig.add(beamL, beamR);
  kit.box(beamL, [6.5, 1.0, 2.0], 0, [3.25, 0, 0], { material: conM }); kit.box(beamR, [6.5, 1.0, 2.0], 0, [-3.25, 0, 0], { material: conM });
  const crackM = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.8 });
  const cracks = [[-0.3, 0.2], [0.4, -0.25], [-1.2, 0.1], [1.1, 0.15], [0, 0]].map(([x, r]) => { const m = kit.box(rig, [0.14, 1, 2.06], 0, [x, 2.5, 0], { material: crackM }); m.rotation.z = r; m.castShadow = false; return m; });
  const wght = new THREE.Group(); rig.add(wght); kit.box(wght, [3.2, 2.4, 2.4], 0x3a3f47, [0, 0, 0]); 
  const archRig = new THREE.Group(); archRig.position.set(0, 3.4, 0); rig.add(archRig);
  { const s = new THREE.Shape(); const ro = 6.7, ri = 5.4; s.absarc(0, 0, ro, 0, Math.PI, false); s.lineTo(-ri, 0); s.absarc(0, 0, ri, Math.PI, 0, true); s.lineTo(ro, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 2.0, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -1); const m = new THREE.Mesh(g, conM); m.castShadow = true; archRig.add(m); archRig.position.y = 0.4; }
  const arrowM = kit.mat(0xff7a2f, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.8 });
  const arrows = [];
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * (k + 0.5) / 7, g = new THREE.Group(); rig.add(g);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 6), arrowM); sh.position.y = 1.1; g.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 8), arrowM); hd.rotation.x = Math.PI; hd.position.y = 0.0; g.add(hd);
    arrows.push({ g, a });
  }

  // ---------------- load-flow dots (S6) ----------------
  const flowM = kit.mat(0xff9a2f, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 1.2 });
  const flow = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), flowM); scene.add(m); m.visible = false; flow.push(m); }

  // ---------------- timber centring (S9) ----------------
  const CJ = 13, cS = spans[CJ];
  const cent = new THREE.Group(); cent.position.copy(cS.g.position); cent.rotation.y = cS.g.rotation.y; scene.add(cent);
  for (const zz of [-1.9, 0, 1.9]) {
    for (let k = 0; k < 12; k++) { const a0 = Math.PI * k / 12, a1 = Math.PI * (k + 1) / 12; kit.rod(cent, [Math.cos(a0) * (AR - 0.2), Math.sin(a0) * (AR - 0.2), zz], [Math.cos(a1) * (AR - 0.2), Math.sin(a1) * (AR - 0.2), zz], 0.18, 0, { material: woodM }); }
    for (const x of [-5.5, -2.5, 0, 2.5, 5.5]) kit.rod(cent, [x, -SPRING + cS.p.y - DECK + H(cS.p.x, cS.p.z) - 0, zz], [x, Math.sqrt(Math.max(0, (AR - 0.3) ** 2 - x * x)), zz], 0.16, 0, { material: wood2 });
  }
  for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12; kit.box(cent, [0.5, 0.18, DW - 0.6], 0, [Math.cos(a) * (AR - 0.05), Math.sin(a) * (AR - 0.05), 0], { material: wood2 }).rotation.z = a + Math.PI / 2; }
  cent.visible = false;

  // ---------------- workers + Concrete Bob (S10) ----------------
  const WP = pierBy(9); const wpos = { x: WP.p.x, z: WP.p.z + 9 }; const wgY = H(wpos.x, wpos.z);
  const crew = []; const rC = rng(12);
  for (let k = 0; k < 28; k++) { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0], 1.05); kit.box(g, [0.5, 0.45, 0.5], 0x8a8f96, [0.42, 0.55, 0]); crew.push({ g, x0: -16 + rC() * 32, z0: -4 + rC() * 12, v: (rC() > 0.5 ? 1 : -1) * (1.6 + rC()) }); }
  const bob = kit.person(scene, [wpos.x - 1, wgY, wpos.z + 2], 1.2); kit.box(bob, [0.62, 0.12, 0.62], 0x3a3f47, [0, 1.72, 0]); kit.box(bob, [0.4, 0.28, 0.4], 0x3a3f47, [0, 1.8, 0]);
  const mixers2 = [-9, 8].map(dx => { const g = new THREE.Group(); g.position.set(wpos.x + dx, H(wpos.x + dx, wpos.z - 3), wpos.z - 3); scene.add(g); kit.box(g, [2.6, 0.9, 1.8], 0x4f8fd6, [0, 0, 0]); const d = new THREE.Group(); d.position.set(0, 2.0, 0); d.rotation.z = 0.5; g.add(d); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 2.0, 10), kit.mat(0xf2b632)); m.castShadow = true; d.add(m); kit.box(d, [0.15, 1.6, 0.25], 0xd08a1a, [1.0, -0.8, 0]); return { g, d }; });

  // ---------------- king pier legend (S11-S12) ----------------
  const KP = pierBy(7);
  const hollow = new THREE.Group(); hollow.position.set(KP.p.x, KP.gy, KP.p.z); hollow.rotation.y = KP.g.rotation.y; scene.add(hollow);
  const hw = KP.wA, hd = KP.dA, wt = 0.9, hollowWalls = [];
  for (const [w, d, x, z] of [[hw, wt, 0, hd / 2 - wt / 2], [hw, wt, 0, -hd / 2 + wt / 2], [wt, hd, hw / 2 - wt / 2, 0], [wt, hd, -hw / 2 + wt / 2, 0]]) hollowWalls.push(kit.box(hollow, [w, 1, d], 0, [x, 0, z], { material: conM2, unique: false }));
  const hollowDark = kit.box(hollow, [hw - 2 * wt, 0.2, hd - 2 * wt], 0x2a2b2e, [0, 0, 0]);
  const lid = kit.box(hollow, [hw, 1.2, hd], 0, [0, KP.h - 1.2, 0], { material: xrayM }); lid.visible = false;
  // scaffold + plank leading to the open top
  const scaf = new THREE.Group(); hollow.add(scaf);
  for (const [x, z] of [[-1.2, 6.5], [1.2, 6.5], [-1.2, 10], [1.2, 10]]) kit.rod(scaf, [x, 0, z], [x, 15.2, z], 0.16, 0, { material: woodM });
  kit.box(scaf, [3.0, 0.3, 4.2], 0, [0, 15.2, 8.3], { material: wood2 });
  const plank = kit.box(scaf, [2.6, 0.25, 3.4], 0, [0, 15.2, 4.6], { material: wood2 });
  // horse and cart (cartoon)
  const horseM = kit.mat(0x7a5236), maneM = kit.mat(0x3a2a1e), cartM = kit.mat(0xa06a3a);
  const hc = new THREE.Group(); scene.add(hc);
  const horse = new THREE.Group(); hc.add(horse);
  kit.box(horse, [0.8, 0.9, 1.9], 0, [0, 0.9, 0], { material: horseM });
  for (const [x, z] of [[-0.28, 0.7], [0.28, 0.7], [-0.28, -0.7], [0.28, -0.7]]) kit.box(horse, [0.18, 0.9, 0.18], 0, [x, 0, z], { material: horseM });
  const neckH = kit.box(horse, [0.45, 0.9, 0.5], 0, [0, 1.4, 1.0], { material: horseM }); neckH.rotation.x = 0.5;
  kit.box(horse, [0.42, 0.42, 0.8], 0, [0, 2.0, 1.45], { material: horseM }); kit.box(horse, [0.1, 0.5, 0.7], 0, [0, 1.7, 0.85], { material: maneM });
  const cart = new THREE.Group(); cart.position.set(0, 0, -2.4); hc.add(cart);
  kit.box(cart, [1.6, 0.6, 1.8], 0, [0, 0.55, 0], { material: cartM }); kit.box(cart, [1.3, 0.5, 1.4], 0x8b8378, [0, 1.15, 0]);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 12), kit.mat(0x5a3a22)); w.rotation.z = Math.PI / 2; w.position.set(s * 0.88, 0.5, 0); cart.add(w); }
  for (const s of [-1, 1]) kit.rod(cart, [s * 0.35, 0.6, 0.9], [s * 0.35, 0.8, 2.0], 0.05, 0x5a3a22);
  hc.visible = false;
  const dustM = kit.mat(0xd9d0bf, { unique: true, transparent: true, opacity: 0.85 });
  const dust = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), dustM); m.visible = false; scene.add(m); dust.push(m); }
  const probeG = new THREE.Group(); scene.add(probeG);
  const probeCable = kit.rod(probeG, [0, 0, 0], [0, -1, 0], 0.06, 0x222222);
  const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), kit.mat(0x3a3f47)); probeG.add(probe);
  const probeLight = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 12, 1, true), kit.mat(0xfff2c0, { unique: true, transparent: true, opacity: 0.35, emissive: 0xfff2c0, emissiveIntensity: 0.8 })); probeLight.material.depthWrite = false; probeG.add(probeLight);
  probeG.visible = false;

  // ---------------- the other viaduct "down the line" (S13) ----------------
  const X2 = 2200, Z2 = 0;
  const v2 = new THREE.Group(); v2.position.set(X2, 0, Z2); scene.add(v2);
  const H2 = (x, z) => { const ax = Math.abs(x); return 26 * Math.pow(smooth(40, 120, ax), 1.1) + Math.max(0, ax - 120) * 0.5 + Math.max(0, -z - 40) * 0.5 + nz(x + 900, z) * 1.2 - 3.5 * (1 - smooth(30, 60, ax)) * smooth(-10, 40, z); };
  terrain(v2, [-420, -380, 420, 420], 7, H2, (c, y, sl, x, z) => { if (y < -1.5) c.set(0xb9a98a); else if (sl > 1.2) c.set(0x8b8780); else c.set((Math.floor(x / 15) + Math.floor(z / 12)) % 2 ? 0x86b35f : 0x7aa758); });
  kit.water(v2, [840, 520], [0, -1.0, 180]);
  const v2deck = 24, v2n = 8, v2p = 16;
  const v2piers = [];
  for (let k = 0; k <= v2n; k++) {
    const x = -v2n * v2p / 2 + k * v2p, gy = H2(x, 0), big = k === v2n / 2;
    const w = big ? 7 : 2.6, d = big ? 8 : 4.6;
    const m = kit.box(v2, [w, v2deck - 6 - gy + 20, d], 0, [x, gy - 20, 0], { material: big ? kit.mat(0xc9c5bc, { unique: true, transparent: true }) : conM2 });
    v2piers.push({ m, x, big, gy });
  }
  for (let k = 0; k < v2n; k++) {
    const x = -v2n * v2p / 2 + (k + 0.5) * v2p, s = new THREE.Shape(), hw2 = v2p / 2 + 0.05, r2 = 6.0, tp = 6.5;
    s.moveTo(-hw2, 0); s.lineTo(-r2, 0); s.absarc(0, 0, r2, Math.PI, 0, true); s.lineTo(hw2, 0); s.lineTo(hw2, tp); s.lineTo(-hw2, tp); s.lineTo(-hw2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 4.4, bevelEnabled: false, curveSegments: 16 }); g.translate(x, v2deck - 6.5, -2.2);
    const m = new THREE.Mesh(g, k % 2 ? conM : conM2); m.castShadow = m.receiveShadow = true; v2.add(m);
    kit.box(v2, [v2p + 0.1, 0.9, 0.3], 0, [x, v2deck, 2.3], { material: capM }); kit.box(v2, [v2p + 0.1, 0.9, 0.3], 0, [x, v2deck, -2.3], { material: capM });
  }
  const v2big = v2piers.find(q => q.big);
  const ghostM = kit.mat(0xffa43a, { unique: true, emissive: 0xff8a1a, emissiveIntensity: 1.2, transparent: true, opacity: 0.95 });
  const ghost = new THREE.Group(); ghost.position.set(0, 9, 0); v2.add(ghost);
  { const h = new THREE.Group(); ghost.add(h); kit.box(h, [1.9, 0.9, 0.8], 0, [0.6, 0.9, 0], { material: ghostM }); for (const [x, z] of [[0, 0.3], [1.2, 0.3], [0, -0.3], [1.2, -0.3]]) kit.box(h, [0.18, 0.9, 0.18], 0, [x, 0, z], { material: ghostM }); kit.box(h, [0.7, 0.45, 0.42], 0, [1.75, 1.85, 0], { material: ghostM });
    kit.box(ghost, [1.8, 0.7, 1.5], 0, [-1.6, 0.4, 0], { material: ghostM }); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12), ghostM); w.rotation.x = Math.PI / 2; w.position.set(-1.6, 0.4, 0.82); ghost.add(w); }
  ghost.visible = false;
  const beamM = kit.mat(0x7fe0ff, { unique: true, transparent: true, opacity: 0.32, emissive: 0x5fd0ff, emissiveIntensity: 0.9 }); beamM.depthWrite = false;
  const scanBeam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 40, 14), beamM); scanBeam.position.set(0, 12, 0); v2.add(scanBeam); scanBeam.visible = false;
  const scanVan = new THREE.Group(); v2.add(scanVan); kit.box(scanVan, [4.4, 2.0, 2.0], 0xf6f2e8, [0, 0, 0]); kit.box(scanVan, [1.6, 1.0, 1.9], 0x2d3a46, [1.2, 1.6, 0]);
  // a few cottages by the shore
  const rV = rng(4); for (let k = 0; k < 9; k++) { const x = -150 + rV() * 300, z = 40 + rV() * 50; if (Math.abs(x) < 80) continue; const y = H2(x, z); kit.box(v2, [6, 4, 8], 0xf1ece2, [x, y - 0.3, z]); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.4, 2.6, 4), kit.mat(0x6b6f75)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 1.4); rf.position.set(x, y + 4.9, z); v2.add(rf); }

  // ---------------- context: monument, visitor area, road, cars, trees, people ----------------
  const MON = { x: -42, z: 292 }; const monY = H(MON.x, MON.z);
  { const g = new THREE.Group(); g.position.set(MON.x, monY - 0.3, MON.z); scene.add(g);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 18, 14), kit.mat(0xb7ab96)); tw.position.y = 9; tw.castShadow = tw.receiveShadow = true; g.add(tw);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 1.0, 14), kit.mat(0xa89c86)); cap.position.y = 18.4; g.add(cap);
    kit.person(g, [0, 18.9, 0], 1.6); kit.box(g, [10, 1, 10], 0xb9ad98, [0, 0, 0]); }
  const roadM = kit.mat(0x6d6f73);
  const roadZ = x => 205 + Math.sin(x * 0.006) * 12;
  for (let x = -700; x < 700; x += 8) { const z = roadZ(x), y = Math.max(H(x, z), 0.4); const m = kit.box(scene, [8.4, 0.3, 6.5], 0, [x, y - 0.12, z], { material: roadM }); m.castShadow = false; m.rotation.y = -Math.atan(0.006 * 12 * Math.cos(x * 0.006)); }
  const cars = []; for (let i = 0; i < 10; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), x0: -650 + i * 130, v: i % 2 ? 12 : -10, lane: i % 2 ? 1.5 : -1.5 });
  on(t => cars.forEach(o => { const x = -650 + (((o.x0 + 650) + o.v * t) % 1300 + 1300) % 1300, z = roadZ(x) + o.lane; o.c.position.set(x, Math.max(H(x, z), 0.4) + 0.05, z); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }));
  const VC = { x: -70, z: 236 }; const vcY = H(VC.x, VC.z);
  kit.box(scene, [26, 6, 12], 0xe9e2d4, [VC.x, vcY - 0.3, VC.z]); kit.box(scene, [27, 0.8, 13], 0x6b6f75, [VC.x, vcY + 5.6, VC.z]);
  kit.box(scene, [30, 0.3, 18], 0x9a9da2, [VC.x + 2, vcY - 0.1, VC.z - 18]);
  for (let k = 0; k < 8; k++) kit.car(scene, [VC.x - 10 + k * 3.2, vcY, VC.z - 18], style.PALETTE.cars[(k + 3) % 7], Math.PI / 2);
  const visitors = kit.crowd(scene, 40, [VC.x - 20, VC.z + 8, VC.x + 30, VC.z + 22], vcY, 9);
  on(t => visitors.forEach((p, i) => { p.position.y = vcY + Math.abs(Math.sin(t * 5 + i)) * 0.12; p.rotation.y = Math.sin(t * 0.8 + i) * 1.2; }));
  // pines (instanced)
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1, 5); trunkG.translate(0, 0.5, 0);
  const treeList = [], trunkList = []; const rT = rng(31);
  const nearViaduct = (x, z, pad) => { const dx = x, dz = z - R, d = Math.abs(Math.hypot(dx, dz) - R); const a = Math.atan2(dx, -dz); return d < pad && Math.abs(a) < HALF / R + 0.08; };
  const nearRoad = (x, z) => Math.abs(z - roadZ(x)) < 8;
  const addTree = (x, z, hgt, wd) => { const y = H(x, z); treeList.push({ p: [x, y + 1.4, z], s: [wd, hgt, wd], c: rT() > 0.5 ? 0x3f7a45 : 0x4e8a4c }); trunkList.push({ p: [x, y - 0.5, z], s: [1, 2.2, 1] }); };
  for (let i = 0; i < 14000 && treeList.length < 2600; i++) {
    const x = -700 + rT() * 1400, z = -600 + rT() * 900;
    const y = H(x, z); if (y < 0.3 || z > 300) continue;
    if (Math.abs(x) < 12 || nearViaduct(x, z, 9) || nearRoad(x, z)) continue;
    if (Math.min(rayDist(x, z, EP, 1), rayDist(x, z, EM, -1)) < 9) continue;
    if (Math.hypot(x - VC.x, z - VC.z) < 30 || Math.hypot(x - MON.x, z - MON.z) < 14 || Math.hypot(x - YARD.x, z - YARD.z) < 14 || Math.hypot(x - MIX.x, z - MIX.z) < 14 || Math.hypot(x - RIG.x, z - RIG.z) < 16 || Math.hypot(x - wpos.x, z - wpos.z) < 20) continue;
    const sl = Math.abs(H(x + 2, z) - H(x - 2, z)) / 4 + Math.abs(H(x, z + 2) - H(x, z - 2)) / 4; if (sl > 1.2) continue;
    if (rT() < 0.35 && Math.abs(x) < 120 && z > 20) continue;
    addTree(x, z, 8 + rT() * 9, 2.2 + rT() * 1.6);
  }
  // dense banks along the river for the hook
  for (let z = 60; z < 320; z += 3.0) for (const s of [-1, 1]) { const x = s * (10.5 + ((z * 7.3) % 5)); if (nearRoad(x, z)) continue; addTree(x, z, 9 + ((z * 13) % 7), 2.6); if ((z | 0) % 3 === 0) addTree(s * (20 + ((z * 3.1) % 8)), z + 2, 10 + ((z * 5) % 6), 2.8); }
  inst(scene, kit.mat(0xffffff), treeList, coneG); inst(scene, kit.mat(0x7a5a3a), trunkList, trunkG);
  // heather/shrub dots on open slopes
  const shrubs = []; const rS = rng(8);
  for (let i = 0; i < 2500; i++) { const x = -500 + rS() * 1000, z = -300 + rS() * 590; const y = H(x, z); if (y < 0.5 || nearViaduct(x, z, 6) || nearRoad(x, z) || Math.abs(x) < 9) continue; shrubs.push({ p: [x, y + 0.2, z], s: [1.6, 0.8, 1.6], c: rS() > 0.5 ? 0x8a6a8a : 0x6f8f4a }); }
  inst(scene, kit.mat(0xffffff), shrubs, new THREE.IcosahedronGeometry(1, 0));

  // ---------------- steam train ----------------
  const bodyM = kit.mat(0x2c4a3a), blackM = kit.mat(0x222428), coachM = kit.mat(0x7a2430), creamM = kit.mat(0xe9dcc0), winM = kit.mat(0x2d3a46, { roughness: 0.3 }), roofM = kit.mat(0x6d737a), brassM = kit.mat(0xd9a63a, { metalness: 0.4 });
  const CARL = 13, LOCOL = 12, GAP = 0.8;
  const cars2 = [];
  { // loco
    const g = new THREE.Group(); scene.add(g);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.4, 14), bodyM); boiler.rotation.z = Math.PI / 2; boiler.position.set(1.6, 2.3, 0); boiler.castShadow = true; g.add(boiler);
    kit.box(g, [LOCOL, 0.5, 2.6], 0, [0, 0.75, 0], { material: blackM });
    kit.box(g, [3.0, 3.0, 2.7], 0, [-3.8, 1.0, 0], { material: bodyM }); kit.box(g, [3.2, 0.3, 2.9], 0, [-3.8, 4.1, 0], { material: blackM });
    kit.box(g, [1.2, 0.9, 2.74], 0, [-3.6, 2.7, 0], { material: winM });
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 1.5, 10), blackM); ch.position.set(4.6, 3.9, 0); g.add(ch);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), brassM); dome.position.set(2.2, 3.45, 0); g.add(dome);
    kit.box(g, [0.2, 1.8, 2.4], 0, [5.4, 1.5, 0], { material: blackM }); kit.box(g, [0.3, 0.4, 0.5], 0xfff2c0, [5.55, 2.6, 0], { emissive: 0xfff2c0, emissiveIntensity: 0.8 });
    const wheels = [];
    for (const x of [-2.2, 0, 2.2]) for (const z of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 14), kit.mat(0x8a2f2a)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.85, z); g.add(w); const sp = kit.box(g, [1.5, 0.16, 0.24], 0, [x, 0.85, z * 1.05], { material: brassM, center: true }); wheels.push(sp); }
    g.visible = false; cars2.push({ g, L: LOCOL, wheels, loco: true });
  }
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [CARL, 2.6, 2.7], 0, [0, 1.0, 0], { material: coachM });
    kit.box(g, [CARL + 0.04, 0.9, 2.74], 0, [0, 2.0, 0], { material: creamM });
    for (let w = -CARL / 2 + 1.0; w < CARL / 2 - 0.8; w += 1.5) kit.box(g, [1.0, 0.65, 2.78], 0, [w + 0.4, 2.05, 0], { material: winM });
    kit.box(g, [CARL - 0.2, 0.4, 2.5], 0, [0, 3.6, 0], { material: roofM });
    kit.box(g, [CARL - 2, 0.6, 2.0], 0, [0, 0.4, 0], { material: blackM });
    g.visible = false; cars2.push({ g, L: CARL, wheels: [] });
  }
  const smokeM = kit.mat(0xeeeeee, { unique: true, transparent: true, opacity: 0.8 }); smokeM.depthWrite = false;
  const smoke = []; for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), smokeM); m.visible = false; scene.add(m); smoke.push(m); }
  function placeTrain(u, n = cars2.length) {
    let off = 0;
    cars2.forEach((c, i) => {
      if (i >= n) { c.g.visible = false; return; }
      const uc = u - off - c.L / 2, f = P(uc + c.L / 2 - 1.5), b = P(uc - c.L / 2 + 1.5);
      c.g.position.set((f.x + b.x) / 2, DECK + 0.25, (f.z + b.z) / 2); c.g.rotation.set(0, Math.atan2(-(f.z - b.z), f.x - b.x), 0); c.g.visible = true;
      c.wheels.forEach(w => (w.rotation.z = -uc / 0.85));
      off += c.L + GAP;
    });
  }
  const hideTrain = () => cars2.forEach(c => (c.g.visible = false));
  const chimney = u => { const p = P(u - LOCOL / 2 + 4.6 + LOCOL / 2 - LOCOL / 2); return V3(p.x, DECK + 0.25 + 4.6, p.z); };
  function puff(trainU, t, tA) {   // trainU(t) gives the loco nose u; puffs trail behind the chimney
    smoke.forEach((m, k) => {
      const age = ((t * 2.6 + k * 0.37) % 2.4), ts = t - age;
      if (ts < tA) { m.visible = false; return; }
      const c = chimney(trainU(ts) - 1.0); m.visible = true;
      m.position.set(c.x + Math.sin(k * 1.7) * age * 0.8, c.y + age * 3.2, c.z + Math.cos(k * 2.3) * age * 0.8 + age * 1.5);
      m.scale.setScalar(0.45 + age * 0.75);
    });
  }
  const hideSmoke = () => smoke.forEach(m => (m.visible = false));

  // ---------------- Gus + overlays ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const GJ = 11, gS = spans[GJ];
  const gusSeat = (sc = 1) => { const p = P(gS.uc), o = outw(gS.uc); return V3(p.x - o.x * (DW / 2 + 0.01), DECK + 0.9, p.z - o.z * (DW / 2 + 0.01)); };   // loch-side parapet top
  const GF = 17, fS = spans[GF];
  const finalSeat = () => { const p = P(fS.uc), o = outw(fS.uc); return V3(p.x - o.x * (DW / 2 + 0.01), DECK + 0.9, p.z - o.z * (DW / 2 + 0.01)); };
  const lab = (txt, h = 1, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const HUD = [];
  const SY = f => (1 - 2 * f) * 16 / 9;          // frame fraction from the top -> placeHud sy
  const hud = (txt, t0, t1, f, frac, opts) => { const s = lab(txt, 1, opts); s.name = txt; HUD.push({ s, t0, t1, sx: 0, sy: SY(f), frac }); return s; };
  const t30 = at(/^30/, 0, 2.8), t21 = at(/^21/, T0(7), T0(7) + 0.5), t380 = at(/^380/, T0(7), T0(7) + 2.1), t1987 = at(/^1987/, T0(12), T0(12) + 0.1);
  hud('30 m', t30 - 0.1, T0(1), 0.2, 0.13);
  hud('CARVED STONE', T0(1) + 0.5, T0(2), 0.2, 0.09);
  hud('MICA SCHIST', T0(2) + 1.0, T0(3), 0.2, 0.09);
  hud('too hard to carve', T0(2) + 2.3, T0(3), 0.31, 0.075, { color: '#ffd2c8' });
  hud('CONCRETE', T0(3) + 0.5, T0(4), 0.2, 0.1);
  hud('cheap · poured', T0(3) + 1.4, T0(4), 0.31, 0.075, { color: '#fff1c4' });
  hud('no steel bars', T0(4) + 0.6, T0(5), 0.2, 0.09);
  hud('CRACK!', T0(4) + 2.2, T0(5), 0.31, 0.1, { color: '#ffb0a0' });
  hud('SQUEEZE = STRONG', T0(5) + 1.4, T0(6), 0.2, 0.09);
  hud('pure compression', T0(6) + 0.8, T0(7), 0.2, 0.085);
  hud('21 arches', t21, T0(8), 0.2, 0.1);
  hud('≈ 380 m long', t380, T0(8), 0.31, 0.085, { color: '#fff1c4' });
  hud('follows the valley', T0(8) + 1.8, T0(9), 0.2, 0.085);
  hud('timber centring', T0(9) + 0.5, T0(10), 0.2, 0.085);
  hud('"CONCRETE BOB"', T0(10) + 1.4, T0(11), 0.2, 0.1, { color: '#fff1c4' });
  hud('LEGEND', T0(11) + 0.8, T0(12), 0.2, 0.1);
  hud('1987', t1987, T0(13), 0.2, 0.1);
  hud('nothing inside', T0(12) + 2.4, T0(13), 0.31, 0.08, { color: '#ffd2c8' });
  hud('a different viaduct', T0(13) + 1.6, T0(14), 0.2, 0.085);
  hud('(reportedly)', T0(13) + 2.4, T0(14), 0.31, 0.06, { color: '#fff1c4' });
  hud('arch: totally fine', T0(15) + 2.4, T0(16), 0.7, 0.085);
  hud("Scotland's longest", T0(16) + 1.8, T0(17), 0.2, 0.085);
  hud('concrete railway bridge', T0(16) + 2.4, T0(17), 0.31, 0.075, { color: '#fff1c4' });
  const title = hud('GLENFINNAN VIADUCT', T0(17) + 0.5, T0(18), 0.17, 0.1);
  const sub = hud('Scottish Highlands · 1901', T0(17) + 1.0, T0(18), 0.29, 0.065, { color: '#fff1c4' });
  const bGus = kit.bubble(scene, "I've got it!", [0, 0, 0], 1); bGus.visible = false; bGus.name = 'gus';
  const bBob = kit.bubble(scene, 'Morning, Concrete Bob!', [0, 0, 0], 1); bBob.visible = false; bBob.name = 'bob';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';
  const bQ = kit.bubble(scene, '?', [0, 0, 0], 1); bQ.visible = false; bQ.name = 'q';
  const rod30 = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.5, 0, { material: kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 }) });
  rod30.position.set(0, -0.6, 0); rod30.userData.len = DECK + 0.6; rod30.visible = false;
  const ghostLineM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 });
  // straight-line ghost (S8): from the west end straight on along its tangent, into the far hillside
  const ghostLine = new THREE.Group(); scene.add(ghostLine);
  for (let k = 0; k < 30; k += 1) { if (k % 2) continue; const a = EM, L = 13; const x = a.x + a.hx * (k * L + 6), z = a.z + a.hz * (k * L + 6); const m = kit.box(ghostLine, [L, 3, 6], 0, [x, DECK - 1, z], { material: ghostLineM }); m.rotation.y = yaw(a); m.castShadow = false; }
  ghostLine.visible = false;
  const xMark = lab('X', 40, { color: '#ff4a2e', stroke: '#ffffff' }); xMark.name = 'x';
  const xPos = (() => { for (let k = 6; k < 600; k += 3) { const x = EM.x + EM.hx * k, z = EM.z + EM.hz * k; if (H(x, z) > DECK + 4) return V3(x, DECK + 14, z); } return V3(EM.x + EM.hx * 300, DECK + 14, EM.z + EM.hz * 300); })();

  // ---------------- timeline ----------------
  const uS6 = t => 6 + 2.2 * (t - T0(6));
  const uS8 = t => -150 + 42 * (t - T0(8));
  const tPass = T0(15) + 0.2, uS15 = t => gS.uc - 75 + 38 * (t - tPass);
  const uS16 = t => -260 + 34 * (t - T0(16));
  const uS17 = t => -120 + 18 * (t - T0(17));
  const spanOrder = j => Math.abs(j - 10);
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    const gk = prog(t, T0(17) - 0.3, 1.6);
    const sc = t >= T0(13) && t < T0(14) ? V3(X2, 0, Z2) : V3(0, 0, 60);
    sun.target.position.copy(sc); sun.position.set(sc.x + 140 - 60 * gk, 220 - 150 * gk, sc.z + 160); sun.target.updateMatrixWorld();

    // ---- viaduct visibility per beat ----
    let spanK = j => 0, pierK = i => 0;
    if (t >= T0(6) && t < T0(7)) { spanK = j => (j === 10 ? 1 : 0); pierK = i => (i === 10 || i === 11 ? 1 : 0); }
    else if (t >= T0(7) && t < T0(8)) { spanK = j => j === 10 ? 1 : prog(t, T0(7) + 0.15 + spanOrder(j) * 0.2, 0.4, ease.back); pierK = i => (i === 10 || i === 11) ? 1 : prog(t, T0(7) + 0.05 + Math.min(Math.abs(i - 10), Math.abs(i - 11)) * 0.2, 0.4, ease.out); }
    else if (t >= T0(8) && t < T0(9)) { spanK = () => 1; pierK = () => 1; }
    else if (t >= T0(9) && t < T0(10)) { spanK = j => j === CJ ? prog(t, T0(9) + 0.9, 1.6, ease.out) : 1; pierK = () => 1; }
    else if (t >= T0(10) && t < T0(11)) { spanK = j => (j < 6 || j > 13 ? 1 : 0); pierK = i => (i <= 6 || i >= 14 ? 1 : i === 7 || i === 13 ? 0.6 : i === 8 || i === 12 ? 0.45 : 0.3); }
    else if (t >= T0(11) && t < T0(12)) { spanK = j => (j <= 5 || j >= 8 ? 1 : 0); pierK = i => (i === 7 ? 0 : 1); }
    else if (t >= T0(12) && t < T0(13)) { spanK = j => (j === 6 || j === 7) ? prog(t, T0(12) + 0.1, 0.4, ease.back) : 1; pierK = i => (i === 7 ? 0 : 1); }
    else if (t >= T0(14)) { spanK = () => 1; pierK = () => 1; }
    spans.forEach(s => { const k = spanK(s.j); s.g.visible = k > 0.001; s.g.scale.set(1, Math.max(0.001, k), 1); s.tg.visible = k > 0.98 && !(t >= T0(9) && t < T0(10) && s.j === CJ); });
    piers.forEach(p => { const k = pierK(p.i); p.g.visible = k > 0.001; const hb = k * p.h; p.g.position.y = p.gy + hb; p.g.scale.y = 1; p.body.scale.y = 1; });
    // piers grow by sliding up out of their buried footing
    abut.forEach(a => (a.visible = t >= T0(7)));
    rod30.visible = t >= t30 - 0.3 && t < T0(1); if (rod30.visible) kit.growRod(rod30, prog(t, t30 - 0.3, 0.5, ease.out));

    // ---- stone piers (S1-S2), sink in S3 ----
    stonePiers.forEach((sp, k) => {
      const on1 = t >= T0(1) && t < T0(3) + 1.2;
      sp.g.visible = on1;
      if (!on1) return;
      const grow = prog(t, T0(1) + 0.1 + k * 0.08, 2.8, ease.out) * 0.75;
      sp.blocks.forEach(b => (b.m.visible = b.y <= grow * sp.h + 0.01));
      sp.g.position.y = pierBy(sp.i).gy - 0.4 - 30 * prog(t, T0(3) + 0.1 + k * 0.05, 0.9, ease.in);
    });
    // ---- mason (S2) ----
    yard.visible = t >= T0(1) && t < T0(4);
    const hits = [T0(2) + 0.6, T0(2) + 1.5, T0(2) + 2.4];
    let sw = 0; for (const h of hits) { const d = t - h; if (d > -0.35 && d < 0.25) sw = d < 0 ? 1 + d / 0.35 * -1 : 1 - d / 0.25; }
    armG.rotation.z = t >= T0(2) && t < T0(3) ? -1.2 + 1.4 * (1 - clamp(sw)) - 0.2 : -0.6;
    armG.rotation.z = t >= T0(2) && t < T0(3) ? lerp(0.9, -0.25, ease.in(clamp(1 - Math.abs(((t - T0(2) - 0.25) % 0.9) / 0.45 - 1)))) : 0.3;
    const lastHit = hits.filter(h => t >= h).pop();
    sparks.forEach((m, k) => { const d = lastHit != null && t < T0(3) ? t - lastHit : 9; m.visible = d < 0.5; if (m.visible) { const a = k * 2.4, v = 3 + (k % 4); m.position.set(Math.cos(a) * v * d, 1.9 + v * d - 9 * d * d, Math.sin(a) * v * d * 0.8); } });
    const split = prog(t, hits[2], 0.8, ease.out);
    flakes.forEach((f, k) => { const s = k - 2.5; f.position.set(s * 0.7 * split, 0.08 + k * 0.17 + split * (1.5 - Math.abs(s) * 0.4) * (1 - split) * 2, s * 0.3 * split); f.rotation.set(s * 0.6 * split, k * split, s * 0.5 * split); });
    yardMasons.forEach((p, k) => { p.rotation.y = t * (k ? 0.8 : -0.6); p.position.y = Math.abs(Math.sin(t * 4 + k)) * 0.1; });
    // ---- mixer (S3) ----
    mixer.visible = t >= T0(2) && t < T0(4);
    drum.rotation.y = t * 4.0;
    const pour = t >= T0(3) + 0.6 && t < T0(4);
    stream.visible = pour; stream.scale.y = 2.2; stream.position.y = 0.9 + Math.sin(t * 30) * 0.03;
    const fk = prog(t, T0(3) + 0.6, D(3) - 0.6, ease.linear); fill.scale.y = Math.max(0.01, fk * 1.6); fill.visible = t >= T0(3) + 0.6;
    mixCrew.forEach((p, k) => { p.rotation.y = Math.sin(t * 2 + k) * 0.8; p.position.y = Math.abs(Math.sin(t * 6 + k)) * 0.12; });

    // ---- test rig (S4-S5) ----
    rig.visible = t >= T0(3) && t < T0(6);
    const drop1 = prog(t, T0(4) + 0.7, 0.5, ease.in), bend = prog(t, T0(4) + 1.2, 0.9, ease.out) * (t < T0(5) ? 1 : 0);
    const beamOn = t < T0(5) + 0.3;
    beamL.visible = beamR.visible = beamOn; beamL.rotation.z = -0.16 * bend; beamR.rotation.z = 0.16 * bend;
    cracks.forEach((m, k) => { m.visible = beamOn && t >= T0(4) + 1.5 + k * 0.18; m.position.y = 2.6 - bend * 1.0; m.scale.y = 0.5 + 0.5 * prog(t, T0(4) + 1.5 + k * 0.18, 0.3); });
    archRig.visible = t >= T0(5) + 0.3; if (archRig.visible) kit.popScale(archRig, prog(t, T0(5) + 0.3, 0.5, ease.back));
    if (t < T0(5)) wght.position.set(0, lerp(10, 3.5, drop1) - bend * 1.05 + (t >= T0(4) + 2.4 ? -3 * prog(t, T0(4) + 2.4, 0.5, ease.in) : 0), 0);
    else wght.position.set(0, lerp(14, 10.1, prog(t, T0(5) + 0.9, 0.45, ease.in)) + Math.sin(Math.max(0, t - T0(5) - 1.35) * 25) * 0.08 * (1 - prog(t, T0(5) + 1.35, 0.6)), 0);
    arrows.forEach((ar, k) => { const on2 = t >= T0(5) + 1.4; ar.g.visible = on2; if (!on2) return; const ph = ((t - T0(5)) * 1.4 + k * 0.13) % 1, d = lerp(3.4, 0.6, ph); ar.g.position.set(Math.cos(ar.a) * (6.7 + d) , 3.8 + Math.sin(ar.a) * (6.7 + d), 0); ar.g.rotation.z = ar.a - Math.PI / 2; });

    // ---- load flow (S6) ----
    const flowOn = t >= T0(6) + 0.6 && t < T0(7);
    const s10 = spans[10], p10 = pierBy(10), p11 = pierBy(11);
    flow.forEach((m, k) => {
      m.visible = flowOn; if (!flowOn) return;
      const side = k % 2 ? 1 : -1, ph = ((t - T0(6)) * 0.55 + (k >> 1) / 20) % 1;
      let lx, ly;
      if (ph < 0.55) { const a = Math.PI / 2 - side * (Math.PI / 2) * (ph / 0.55); lx = Math.cos(a) * (AR + 0.45); ly = Math.sin(a) * (AR + 0.45); }
      else { lx = side * (AR + 1.3); ly = -(ph - 0.55) / 0.45 * (side > 0 ? p11.h : p10.h); }
      const w = s10.g.localToWorld(V3(lx, ly, DW / 2 + 0.3)); m.position.copy(w);
    });

    // ---- centring (S9) ----
    cent.visible = t >= T0(9) && t < T0(10);
    cent.position.y = cS.g.position.y - 6 * prog(t, T0(9) + 2.7, 0.8, ease.in) ; cent.position.y = SPRING - 9 * prog(t, T0(9) + 2.7, 0.9, ease.in);

    // ---- crew + Bob (S10) ----
    const crewOn = t >= T0(10) && t < T0(11);
    crew.forEach((c, k) => { c.g.visible = crewOn; if (!crewOn) return; const x = wpos.x - 16 + (((c.x0 + 16) + c.v * t) % 32 + 32) % 32, z = wpos.z + c.z0; c.g.position.set(x, H(x, z) + Math.abs(Math.sin(t * 7 + k)) * 0.12, z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    bob.visible = crewOn; bob.rotation.y = Math.PI * 0.5 + Math.sin(t * 1.5) * 0.4;
    mixers2.forEach(m => { m.g.visible = crewOn; m.d.rotation.y = t * 4; });

    // ---- king pier legend (S11-S12) ----
    const legendOn = t >= T0(11) && t < T0(13);
    hollow.visible = legendOn;
    const hh = t < T0(12) ? KP.h * 0.72 : KP.h;
    hollowWalls.forEach(w => { w.scale.y = hh; w.position.y = hh / 2; w.material = t >= T0(12) ? xrayM : conM2; });
    hollowDark.position.y = hh - 0.6; hollowDark.visible = t < T0(12);
    scaf.visible = t < T0(12); scaf.position.y = hh - 15.4;
    lid.visible = t >= T0(12);
    const hcOn = t >= T0(11) + 0.2 && t < T0(12);
    hc.visible = hcOn;
    if (hcOn) {
      const walk = prog(t, T0(11) + 0.2, 1.8, ease.linear), fall = prog(t, T0(11) + 2.0, 0.7, ease.in);
      const base = hollow.localToWorld(V3(0, hh + 0.05, lerp(9.5, 1.6, walk)));
      hc.position.copy(base).add(V3(0, -fall * 9, 0)); hc.rotation.set(-fall * 1.3, hollow.rotation.y + Math.PI, 0);
      horse.position.y = Math.abs(Math.sin(t * 9)) * 0.12 * (1 - fall);
      hc.visible = fall < 0.75;
    }
    dust.forEach((m, k) => { const d = t - (T0(11) + 2.5); m.visible = d > 0 && d < 1.3 && t < T0(12); if (m.visible) { const a = k * 0.63 * Math.PI; const w = hollow.localToWorld(V3(Math.cos(a) * d * 2.5, hh + 0.5 + d * 3.5, Math.sin(a) * d * 2.5)); m.position.copy(w); m.scale.setScalar(0.6 + d * 1.6); dustM.opacity = 0.85 * (1 - d / 1.3); } });
    probeG.visible = t >= T0(12) && t < T0(13);
    if (probeG.visible) {
      const top = hollow.localToWorld(V3(0, KP.h + 6, 0)), dep = lerp(0, KP.h + 1, prog(t, T0(12) + 0.4, 2.6, ease.inOut));
      probeG.position.copy(top); probeCable.scale.y = Math.max(0.05, dep); probe.position.y = -dep - 0.45; probeLight.position.y = -dep - 2.9; probe.rotation.y = t * 2;
    }
    // ---- other viaduct (S13) ----
    const v2On = t >= T0(13) && t < T0(14);
    v2.visible = v2On;
    const sx = lerp(-80, 80, prog(t, T0(13) + 0.3, 3.4, ease.inOut));
    scanBeam.visible = v2On; scanBeam.position.x = sx; scanVan.position.set(sx, v2deck + 1.2, 0);
    const found = v2On && Math.abs(sx - v2big.x) < 7 || (v2On && sx > v2big.x);
    ghost.visible = found; ghost.position.set(v2big.x, v2big.gy + 5, 0); ghost.rotation.y = 0.3;
    v2big.m.material.opacity = found ? 0.35 : 1; v2big.m.material.transparent = true; v2big.m.material.depthWrite = !found;
    ghostM.emissiveIntensity = 0.9 + 0.6 * Math.abs(Math.sin(t * 5));

    // ---- S8 ghost line ----
    ghostLine.visible = t >= T0(8) + 0.2 && t < T0(8) + 2.8;
    xMark.visible = t >= T0(8) + 0.9 && t < T0(8) + 2.8; if (xMark.visible) { xMark.position.copy(xPos); kit.popScale(xMark, prog(t, T0(8) + 0.9, 0.4, ease.back)); }

    // ---- trains ----
    hideSmoke();
    if (t >= T0(6) && t < T0(7)) { placeTrain(uS6(t), 1); puff(uS6, t, T0(6)); }
    else if (t >= T0(8) && t < T0(9)) { placeTrain(uS8(t)); puff(uS8, t, T0(8)); }
    else if (t >= tPass && t < T0(16)) { placeTrain(uS15(t)); puff(uS15, t, tPass); }
    else if (t >= T0(16) && t < T0(17)) { placeTrain(uS16(t)); puff(uS16, t, T0(16) - 2.5); }
    else if (t >= T0(17) && t < T0(18)) { placeTrain(uS17(t)); puff(uS17, t, T0(17) - 2.5); }
    else hideTrain();

    // ---- Gus ----
    let gOn = false;
    if (t >= T0(14) - 0.05 && t < T0(16)) {
      gOn = true; gus.scale.setScalar(1.0);
      const s = gusSeat(), o = outw(gS.uc), p = P(gS.uc), land = prog(t, T0(14) - 0.05, 0.8, ease.out);
      const flee = prog(t, tPass + 1.3, 1.4, ease.out);
      gus.position.set(s.x - o.x * 6 * (1 - land) + p.hx * 3 * flee, s.y + 5 * (1 - land) + flee * 7 + Math.sin(t * 30) * 0.03 * (land > 0.99 && flee < 0.01), s.z - o.z * 6 * (1 - land) + p.hz * 3 * flee - o.z * flee * -4);
      gus.rotation.set(0, Math.atan2(o.z, -o.x) + 0.45 + flee * 1.6, flee * 0.5 + Math.sin(t * 2) * 0.05);
      // braced: wings stiff and spread wide (strongman), flapping when he flees
      if (flee > 0.01 || land < 0.99) gus.userData.flap(t, true);
      else { gus.traverse(w => { if (w.userData && w.userData.side) w.rotation.x = -1.25 * w.userData.side + Math.sin(t * 28) * 0.06; }); }
    } else if (t >= T0(18) - 0.05) {
      gOn = true; gus.scale.setScalar(1.0); const s = finalSeat(), o = outw(fS.uc), k = prog(t, T0(18) - 0.05, 0.7, ease.out);
      gus.position.set(s.x - o.x * 5 * (1 - k), s.y + 3 * (1 - k), s.z - o.z * 5 * (1 - k));
      const p = P(fS.uc);
      gus.rotation.set(0, Math.atan2(o.z, -o.x) + 0.55 + Math.sin(t * 4) * 0.25 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const clampCam = (p, m = 2.5) => { p[1] = Math.max(p[1], H(p[0], p[2]) + m); return p; };
  const pv = (p, y) => [p.x, y, p.z];
  // S0 hook: race low up the river between the pines, then rise to see the empty valley and the 30 m line
  dir.follow(0, (t, u) => {
    const z = 300 - 58 * t, k = smooth(0.62, 1, u), sw = 1 - k;
    // look diagonally into the bank pines so they stream across the frame, then swing forward and rise
    return { pos: [-3.5 * sw, lerp(4.0, 16, k), z], look: [lerp(-28, 0, k) + Math.sin(t * 2.2) * 3 * sw, lerp(3.5, 18, k), z - lerp(14, 45, k)] };
  });
  // S1: stone piers rising, camera low between them
  { const a = pierBy(8).p, b = pierBy(12).p;
    dir.follow(T0(1), (t, u) => ({ pos: clampCam([lerp(-30, 10, u), lerp(6, 14, u), 34 - 4 * u]), look: [lerp(a.x, b.x, u * 0.6), lerp(6, 12, u), 4] })); }
  // S2: close on the mason
  dir.follow(T0(2), (t, u) => { const a = 0.4 + 0.9 * u, r = lerp(7, 4.6, u); return { pos: [YARD.x + Math.sin(a) * r, yg + lerp(3.2, 2.4, u), YARD.z + Math.cos(a) * r], look: [YARD.x - 0.2, yg + 1.5, YARD.z] }; });
  // S3: mixer and pour
  dir.follow(T0(3), (t, u) => { const a = -0.3 + 0.9 * u, r = lerp(13, 8.5, u); return { pos: [MIX.x + 2 + Math.sin(a) * r, mg + lerp(5.5, 4, u), MIX.z + Math.cos(a) * r], look: [MIX.x + 2.5, mg + 1.6, MIX.z] }; });
  // S4-S5: test rig
  dir.follow(T0(4), (t, u) => { const a = -0.9 + 1.5 * u, r = lerp(19, 14, u); return { pos: [RIG.x + Math.sin(a) * r, rgY + lerp(5, 7, u), RIG.z + Math.cos(a) * r], look: [RIG.x, rgY + 4.2, RIG.z] }; });
  // S6: side-on to the single arch, loco rolling over, load dots flowing
  { const s = spans[10]; const c = s.p, o = outw(s.uc);
    dir.follow(T0(6), (t, u) => ({ pos: [c.x - o.x * lerp(34, 26, u) + c.hx * lerp(-8, 6, u), lerp(14, 22, u), c.z - o.z * lerp(34, 26, u) + c.hz * lerp(-8, 6, u)], look: [c.x, lerp(14, 20, u), c.z] })); }
  // S7: arches pop out from the middle; camera rises and pulls back over the river
  dir.follow(T0(7), (t, u) => ({ pos: [lerp(-14, 12, u), lerp(20, 62, u), lerp(46, 175, u)], look: [0, lerp(22, 24, u), lerp(10, 25, u)] }));
  // S8: high aerial over the curve, train running round, ghost straight line into the hill
  dir.add({ t0: T0(8), orbit: { center: [0, 0, 20], radius: 175, radius2: 140, height: 125, height2: 100, a0: 0.4, a1: -0.35, lookY: 22 }, push: 0, drift: 0 });
  // S9: close on the centring
  { const c = cS.p, o = outw(cS.uc); dir.follow(T0(9), (t, u) => ({ pos: [c.x - o.x * lerp(22, 15, u) + c.hx * lerp(10, -4, u), lerp(16, 20, u), c.z - o.z * lerp(22, 15, u) + c.hz * lerp(10, -4, u)], look: [c.x, 22, c.z] })); }
  // S10: crew around the rising piers, Bob
  dir.follow(T0(10), (t, u) => ({ pos: clampCam([wpos.x + lerp(7, -3, u), wgY + lerp(3.4, 2.8, u), wpos.z + lerp(10, 8, u)]), look: [wpos.x - 1, wgY + 1.8, wpos.z + 1.5] }));
  // S11-S12: king pier top (cart), then x-ray with the probe
  { const kp = KP.p, o = outw(KP.u); dir.follow(T0(11), (t, u) => {
      const tt = (t - T0(11)) / (T0(13) - T0(11)), hh = KP.gy + KP.h * 0.72;
      const a = 0.9 - 1.2 * tt, r = lerp(14, 27, smooth(0.45, 0.6, tt));
      const lk = lerp(hh + 0.5, KP.gy + KP.h * 0.55, smooth(0.45, 0.6, tt));
      return { pos: [kp.x - o.x * Math.cos(a) * r + kp.hx * Math.sin(a) * r, lerp(hh + 3.5, KP.gy + KP.h * 0.6 + 4, smooth(0.45, 0.6, tt)), kp.z - o.z * Math.cos(a) * r + kp.hz * Math.sin(a) * r], look: [kp.x, lk, kp.z] }; }); }
  // S13: the other viaduct by the sea, scanner sweeping
  dir.follow(T0(13), (t, u) => ({ pos: [X2 + lerp(-62, 30, u), lerp(13, 16, u), Z2 + lerp(24, 30, u)], look: [X2 + lerp(-30, 8, u), 13, Z2] }));
  // S14-S15: Gus braced on the parapet; the train thunders by behind him
  { const s = gusSeat(), o = outw(gS.uc), p = P(gS.uc);
    dir.follow(T0(14), (t, u) => { const tt = (t - T0(14)) / (T0(16) - T0(14)); const d = lerp(6.0, 9.5, smooth(0.5, 1, tt)), al = lerp(-5, 5, tt);
      return { pos: [s.x - o.x * d + p.hx * al, s.y + lerp(0.6, 2.2, tt), s.z - o.z * d + p.hz * al], look: [s.x + p.hx * 0.3, s.y + lerp(1.1, 2.2, smooth(0.5, 1, tt)), s.z + p.hz * 0.3] }; }); }
  // S16: steam train across the whole curve, orbit from the loch side
  dir.add({ t0: T0(16), orbit: { center: [0, 20, 40], radius: 150, radius2: 125, height: 22, height2: 34, a0: -0.65, a1: 0.15, lookY: 6 }, push: 0, drift: 0 });
  // S17: golden hero sweep past the monument
  dir.add({ t0: T0(17), from: { pos: [MON.x - 30, 22, MON.z + 30], look: [0, 26, 20] }, to: { pos: [MON.x + 30, 32, MON.z - 60], look: [0, 30, 10] }, ease: ease.linear, push: 0, drift: 0.2 });
  // S18: Gus on the parapet, camera moves in
  { dir.follow(T0(18), (t, u) => { const g = finalSeat(), o = outw(fS.uc), p = P(fS.uc); const d = lerp(8.4, 6.0, u), al = lerp(-4.5, 1.8, u);
      return { pos: [g.x - o.x * d + p.hx * al, g.y + 2.6, g.z - o.z * d + p.hz * al], look: [g.x + o.x * 1.5 + p.hx * 0.6, g.y + 2.1, g.z + o.z * 1.5 + p.hz * 0.6] }; }); }

  dir.punch([t30, T0(2) + 2.4, T0(4) + 2.2, T0(5), t21, t380, T0(8) + 0.9, T0(10) + 1.4, T0(11) + 2.4, t1987, T0(13) + 1.6, T0(15), T0(17) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD + bubbles after the camera is placed
  const _v = new THREE.Vector3();
  const bubbleAt = (b, w, t0, t1, t, dx = 0.12, dy = 0.1, frac = 0.07) => {
    if (t >= t0 && t < t1) { _v.copy(w).project(camera); placeHud(b, camera, clamp(_v.x * 1 + dx, -0.8, 0.35), clamp(_v.y * 16 / 9 + dy, SY(0.36), SY(0.16)), frac, prog(t, t0, 0.4, ease.back)); }
    else b.visible = false;
  };
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    bubbleAt(bGus, gus.position.clone().add(V3(0, 1.6, 0)), T0(14) + 0.9, tPass + 1.2, t, 0.05, 0.25, 0.09);
    bubbleAt(bBob, bob.position.clone().add(V3(0, 2.4, 0)), T0(10) + 0.4, T0(11), t, -0.3, 0.3, 0.075);
    bubbleAt(bQ, hollow.localToWorld(V3(0, KP.h + 2, 0)), T0(12) + 2.6, T0(13), t, 0.1, 0.2, 0.06);
    // "Next?" beside Gus's head, kept below the caption band
    if (t >= T0(18) + 0.6) { _v.copy(gus.position).add(V3(0, 1.3, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.38, -0.6, 0.62), Math.min(_v.y * 16 / 9 - 0.02, SY(0.62)), 0.075, prog(t, T0(18) + 0.6, 0.4, ease.back)); }
    else bNext.visible = false;
    avoidBand(cam, xMark, 0.40, 0.60);
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  [T0(2) + 0.6, T0(2) + 1.5, T0(2) + 2.4].forEach(t => sfx.push({ t, type: 'ding' }));
  spans.forEach(s => s.j !== 10 && sfx.push({ t: T0(7) + 0.15 + spanOrder(s.j) * 0.2 + 0.25, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.2, type: 'thud' }, { t: T0(5) + 1.35, type: 'thud' }, { t: T0(9) + 2.7, type: 'thud' }, { t: T0(11) + 2.5, type: 'thud' }, { t: tPass + 1.0, type: 'whoosh' }, { t: T0(18) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`glenfinnan: piers ${piers.length}, king ${KING.join(',')}, pier h ${piers.map(p => p.h.toFixed(0)).join(',')}, trees ${treeList.length}`);
  return { director: dir, update, sfx };
}

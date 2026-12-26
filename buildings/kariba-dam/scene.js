// Kariba Dam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sets:
//  1. GORGE (main world, 1 unit = 2 m): river along +x (downstream), thin arch dam (crown upstream face at x = 0),
//     reservoir basin opening up at -x. Six sluices near the crest, crest road, gantry crane. Camera checked against Hm.
//  2. SECTION MODEL (z ≈ DZ = 3000): the river bed cut along its axis, seen from outside (camera always z > DZ).
//     Rock, dam section, lake, tailwater and plunge pool are extruded from 2D profiles; the pool profile is rebuilt as it
//     scours, creeps toward the toe and is reshaped downstream.
import {
  H, RW, LAKE, R, hw, thick, off, theta, zc, Hm, DZ, SW, SH, ST, TOE, FND, SLAKE, STW, SLUICE, dsFace, PC, COF,
  reshaped, bed, heightfield, speckleTex, grid, withFollow, bandGuard, instBoxes, arrow, makeBlock, colorGroup, matC, truck, excavator, sm,
} from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && w.s < after + 8 && re.test(w.w)) || {}).s ?? fb;
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
  scene.fog.near = 420; scene.fog.far = 1350;
  const _o = new THREE.Object3D();
  const labels = [];
  const L = (text, p, h, o) => { const s = kit.label(scene, text, p, h, o); s.visible = false; labels.push(s); return s; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const glow = (c, e, i = 0.6) => kit.mat(c, { unique: true, emissive: e, emissiveIntensity: i });

  // =====================================================================================
  // 1. GORGE
  // =====================================================================================
  const ROCKC = [0x9a8573, 0x8b7766, 0xa8927c, 0x8f7f70, 0xb09a82], VEGC = [0x7d8a4a, 0x8a9455, 0x6f7f40, 0x94985c, 0x768544];
  const terrainColor = (c, y, ny, x, z) => {
    const h = hash(Math.round(x * 3) / 3, Math.round(z * 3) / 3);
    if (y < RW + 1.5) { if (x < -30 && Math.abs(z - zc(x)) > 26) { c.set(VEGC[Math.floor(hash(z * 1.3, x) * VEGC.length)]); return; } c.set(h < 0.5 ? 0xc9b48f : 0xb8a27e); return; }
    if (x < 30 && y < LAKE + 3 && y > LAKE - 6 && Math.abs(z - zc(x)) > 60) { c.set(h < 0.5 ? 0xcdb78f : 0xbfa983); return; }   // lake shore
    const pr = clamp((0.84 - ny) / 0.24);
    if (h < pr) c.set(ROCKC[Math.floor(hash(z, x) * ROCKC.length)]); else c.set(VEGC[Math.floor(hash(z * 1.3, x) * VEGC.length)]);
  };
  const zsM = (() => { const o = []; for (let z = -820; z < -340; z += 20) o.push(z); for (let z = -340; z < -170; z += 8) o.push(z); for (let z = -170; z < 170; z += 4) o.push(z); for (let z = 170; z < 340; z += 8) o.push(z); for (let z = 340; z <= 820; z += 20) o.push(z); return o; })();
  heightfield(scene, grid(300, 5, 940, 20), zsM, Hm, terrainColor);

  // river ribbon + foam
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.3, metalness: 0.1 });
  {
    const pos = [], idx = []; let n = 0;
    for (let x = -940; x <= 940; x += 6) { const z = zc(x), w = 19; pos.push(x, RW, z - w, x, RW, z + w); if (n) { const a = 2 * (n - 1); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; scene.add(m);
  }
  const rF = rng(9);
  const foamN = 1600, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.5 }), foamN);
  const foamD = []; for (let n = 0; n < foamN; n++) foamD.push({ x0: rF() * 1880, dz: (rF() - 0.5) * 30, v: 14 + rF() * 18, w: 3 + rF() * 6, d: 0.5 + rF() * 0.9 });
  scene.add(foam);
  // plunge pool churn (main world)
  const churnN = 160, churn = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.6, transparent: true, opacity: 0.9 }), churnN);
  churn.frustumCulled = false; scene.add(churn);
  const chD = []; for (let n = 0; n < churnN; n++) chD.push({ ph: rF(), dz: (rF() - 0.5) * 34, dx: (rF() - 0.5) * 22, s: 0.8 + rF() * 1.6 });

  // lake: strip whose downstream edge follows the dam's upstream face
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x3f8ab4, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide });
  const NZ = 80, ZW = 480;
  const lakeGeo = new THREE.BufferGeometry(); {
    const pos = new Float32Array((NZ + 1) * 6), nor = new Float32Array((NZ + 1) * 6), idx = [];
    for (let i = 0; i <= NZ; i++) { const z = -ZW + 2 * ZW * i / NZ; pos.set([-940, 0, z, Math.min(off(z, 1), 60) - 0.3, 0, z], i * 6); nor.set([0, 1, 0, 0, 1, 0], i * 6); if (i < NZ) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    lakeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lakeGeo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); lakeGeo.setIndex(idx);
  }
  const lake = new THREE.Mesh(lakeGeo, lakeMat); lake.receiveShadow = true; scene.add(lake); lake.visible = false;
  const ripN = 1100, rip = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshStandardMaterial({ color: 0xe6f6ff, roughness: 0.5 }), ripN); scene.add(rip);
  rip.frustumCulled = false;
  const ripD = []; for (let n = 0; n < ripN; n++) ripD.push({ x0: rF() * 260, z: (rF() - 0.5) * 200, v: 6 + rF() * 8, w: 2.5 + rF() * 4 });
  // houseboats + fishing boats
  const boats = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    if (n % 3 === 0) { colorGroup(g, [{ s: [9, 1.4, 3.6], p: [0, 0.2, 0], c: 0xf4f1ea }, { s: [6, 2.2, 3.2], p: [-0.6, 1.7, 0], c: 0xe8e2d4 }, { s: [6.4, 0.3, 3.6], p: [-0.6, 2.9, 0], c: 0x4f8fd6 }]); }
    else colorGroup(g, [{ s: [4.5, 0.9, 1.6], p: [0, 0.2, 0], c: [0xe86a5c, 0xffffff, 0xf2c14e][n % 3] }, { s: [1.2, 1.0, 1.2], p: [-0.8, 1.0, 0], c: 0xf4f1ea }]);
    const wake = kit.box(g, [10, 0.06, 1.8], 0xe8f4fa, [-8, 0.05, 0]); wake.castShadow = false;
    boats.push({ g, x0: -90 - n * 37, z0: (n % 2 ? 1 : -1) * (30 + (n * 23) % 110), v: (n % 2 ? 1 : -1) * (2.5 + (n % 4)), r: 30 + (n * 13) % 40 });
  }

  // savanna trees, boulders, Kariba town on the north hills
  {
    const rT = rng(21), crowns = [], trunks = [], rocks = [], walls = [], roofs = [];
    const slope = (x, z) => { const e = 2; const dx = (Hm(x + e, z) - Hm(x - e, z)) / (2 * e), dz = (Hm(x, z + e) - Hm(x, z - e)) / (2 * e); return 1 / Math.sqrt(1 + dx * dx + dz * dz); };
    for (let n = 0; n < 12000 && crowns.length < 3000; n++) {
      const x = -640 + rT() * 1280, z = -560 + rT() * 1120, y = Hm(x, z), d = Math.abs(z - zc(x));
      if (y < 5 || d < 20) continue;
      if (x < 60 && y < LAKE + 3) continue;
      if (Math.abs(x) < 50 && Math.abs(z) < hw(H) + 14 && y < H + 10) continue;     // keep abutments clean
      if (slope(x, z) < 0.62 + rT() * 0.15) continue;
      const s = 0.8 + rT() * 1.0;
      crowns.push({ p: [x, y + 3.2 * s, z], s: [2.4 * s, 1.1 * s, 2.4 * s], r: rT() * 3, c: VEGC[Math.floor(rT() * 5)] });
      trunks.push({ p: [x, y + 1.3 * s, z], s: [0.35 * s, 2.6 * s, 0.35 * s], c: 0x6b5340 });
    }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), crowns, true, new THREE.IcosahedronGeometry(1, 0));
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), trunks, false);
    for (let n = 0; n < 5000 && rocks.length < 900; n++) {
      const x = -400 + rT() * 900, side = rT() < 0.5 ? -1 : 1, dd = 19 + Math.pow(rT(), 1.6) * 60, z = zc(x) + side * dd, y = Hm(x, z);
      if (Math.abs(x) < 50 || (x < 60 && y < LAKE + 2)) continue;
      const s = 1 + rT() * 3;
      rocks.push({ p: [x, y + s * 0.3, z], s: [s * (0.8 + rT() * 0.6), s * (0.6 + rT() * 0.5), s * (0.8 + rT() * 0.6)], r: rT() * 3, rx: rT(), c: ROCKC[Math.floor(rT() * 5)] });
    }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), rocks, true, new THREE.IcosahedronGeometry(1, 0));
    for (let n = 0; n < 4000 && walls.length < 140; n++) {
      const x = -170 + rT() * 230, z = 150 + rT() * 150, y = Hm(x, z);
      if (y < LAKE + 12 || slope(x, z) < 0.9) continue;
      const w = 4 + rT() * 3, dpt = 3 + rT() * 2, ry = rT() * 3;
      walls.push({ p: [x, y + 1.2, z], s: [w, 2.6, dpt], r: ry, c: [0xf4f1ea, 0xe8e2d4, 0xf2e6cf][n % 3] });
      roofs.push({ p: [x, y + 2.9, z], s: [w + 0.6, 0.8, dpt + 0.6], r: ry, c: [0xb5523b, 0x8a5a3c, 0x6b7f8f][n % 3] });
    }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), walls);
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), roofs);
  }
  // viewpoint with visitors on the north bank, just downstream
  const VPX = 34, VPZ = hw(H) - 8, VPY = Hm(VPX, VPZ);
  kit.box(scene, [16, 1, 10], 0xd9d4cb, [VPX, VPY - 0.6, VPZ]);
  const visitors = kit.crowd(scene, 14, [VPX - 7, VPZ - 4, VPX + 7, VPZ + 4], VPY + 0.4, 5);
  visitors.forEach(p => p.scale.setScalar(0.55));

  // ---------------- the dam: blocks (columns × lifts) ----------------
  const NL = 12, LH = H / NL, BW = 8;
  const concTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#e6dfd1'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(150,138,120,${0.08 + r() * 0.12})`; g.fillRect(r() * 256, 0, 6 + r() * 26, 256); }
    for (let k = 0; k < 2600; k++) { g.fillStyle = r() < 0.5 ? 'rgba(140,128,110,0.45)' : 'rgba(255,252,244,0.6)'; g.fillRect(r() * 256, r() * 256, 2, 2); }
    g.strokeStyle = 'rgba(120,108,92,0.85)'; g.lineWidth = 7; g.strokeRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(140,128,110,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const concMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: concTex, roughness: 0.85 });
  const freshMat = kit.mat(0xf2ece0, { unique: true, emissive: 0xffe0b0, emissiveIntensity: 0.15 });
  const ghostMat = kit.mat(0xffb347, { unique: true, transparent: true, opacity: 0.45, emissive: 0xff8a2b, emissiveIntensity: 0.5 });
  const blocks = [];
  for (let l = 0; l < NL; l++) {
    const y0 = l * LH, t = thick(y0 + LH / 2), lim = hw(y0 + LH);
    const nC = Math.ceil((lim + BW / 2) / BW);
    for (let c = -nC; c < nC; c++) {
      const zz = (c + 0.5) * BW;
      if (Math.abs(zz) - BW / 2 > lim) continue;
      const m = makeBlock(t, LH, BW, concMat); m.visible = false; scene.add(m);
      blocks.push({ m, l, c, zc: zz, y0, t, stag: (Math.abs(c) % 2) * 0.55 + ((c + 40) % 3) * 0.2 });
    }
  }
  blocks.forEach(b => b.m.userData.taper(1));
  blocks.forEach(b => {
    const th = theta(b.zc, 1), nx = Math.cos(th), nz = -Math.sin(th), half = b.t / 2;
    b.m.position.set(off(b.zc, 1) + nx * half, b.y0 + LH / 2, b.zc + nz * half); b.m.rotation.set(0, th, 0);
  });
  const crestLim = hw(H) - 2;
  const crest = new THREE.Group(); scene.add(crest);
  { const rail = matC(0xf4f1ea);
    for (const xo of [0.25, thick(H) - 0.25]) for (let z = -crestLim; z < crestLim; z += 6)
      kit.box(crest, [0.35, 0.8, 6.1], 0, [off(z + 3, 1) + xo, H, z + 3], { material: rail }).rotation.y = theta(z + 3, 1);
    for (let z = -crestLim; z < crestLim; z += 6) kit.box(crest, [thick(H) - 1.2, 0.12, 6.1], 0x5b5f63, [off(z + 3, 1) + thick(H) / 2, H, z + 3]).rotation.y = theta(z + 3, 1);
  }
  crest.visible = false;
  // crest traffic (cars + trucks cross the gorge on the crest road)
  const traffic = [];
  for (let n = 0; n < 10; n++) {
    const dirn = n % 2 ? 1 : -1;
    const g = n % 4 === 3 ? truck(scene, [0xf2b632, 0xe86a5c][n % 2], 0x9aa0a6) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    g.scale.setScalar(n % 4 === 3 ? 0.55 : 0.5); g.visible = false;
    traffic.push({ g, dirn, z0: (n * 53) % (2 * crestLim), v: 6 + (n % 3) * 1.5, lane: dirn > 0 ? thick(H) * 0.36 : thick(H) * 0.64 });
  }
  const tourists = []; for (let n = 0; n < 16; n++) tourists.push({ p: kit.person(crest, [0, 0, 0], 0.55), z0: -crestLim + ((n * 37) % 200), v: (n % 2 ? 1 : -1) * (0.8 + (n % 4) * 0.25), xo: n % 2 ? 0.9 : thick(H) - 0.9 });

  // sluices: six openings near the crest (downstream face), piers, gate plates
  const ZS = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5], SLY = 52;   // opening centre height
  const faceX = (z, y) => off(z, 1) + thick(y);
  const darkMat = matC(0x23272b), steelMat = new THREE.MeshStandardMaterial({ color: 0x7d8790, metalness: 0.5, roughness: 0.45 });
  const pierMat = kit.mat(0xd9d1c2, { unique: true });
  const crackMat = glow(0xff7a2b, 0xff5a00, 0);
  const sluices = ZS.map(z => {
    const th = theta(z, 1), x = faceX(z, SLY);
    const g = new THREE.Group(); g.position.set(x, SLY, z); g.rotation.y = th; scene.add(g);
    kit.box(g, [0.8, 4.6, 4.6], 0, [0.1, -2.3, 0], { material: darkMat });
    kit.box(g, [2.2, 0.6, 5.2], 0, [0.9, -2.9, 0], { material: pierMat });            // lip
    const plate = kit.box(g, [0.5, 4.8, 4.9], 0, [0.55, -2.4, 0], { material: steelMat });
    return { g, z, plate, x, th };
  });
  const piers = [];
  for (const z of [-21, -14, -7, 0, 7, 14, 21]) {
    const th = theta(z, 1), x = faceX(z, SLY);
    const g = new THREE.Group(); g.position.set(x, SLY, z); g.rotation.y = th; scene.add(g);
    kit.box(g, [2.6, 9, 1.8], 0, [1.1, -4.5, 0], { material: pierMat });
    // cracks on the pier faces (glow in S15)
    const cr = [];
    for (let k = 0; k < 5; k++) { const c = kit.box(g, [0.12, 0.9 + (k % 3) * 0.5, 0.12], 0, [2.45, -1.5 - k * 1.4, (k % 2 ? 0.4 : -0.4)], { material: crackMat }); c.rotation.x = (k % 2 ? 0.6 : -0.5); c.castShadow = false; cr.push(c); }
    const fresh = kit.box(g, [2.75, 9.1, 1.95], 0, [1.1, -4.55, 0], { material: freshMat }); fresh.visible = false;
    piers.push({ g, z, cr, fresh });
  }
  // hydro-demolition cradle (S15) at the pier between sluice 2 and 3 (z = -7)
  const cradle = new THREE.Group(); scene.add(cradle); cradle.visible = false;
  { const p = piers[2], x = faceX(p.z, SLY) + 4.2;
    cradle.position.set(x, SLY - 6.5, p.z + 2.6); cradle.rotation.y = theta(p.z, 1);
    colorGroup(cradle, [{ s: [2.2, 0.3, 3.2], p: [0, 0, 0], c: 0xf2b632 }, { s: [2.2, 1.0, 0.15], p: [0, 0.6, 1.6], c: 0xf2b632 }, { s: [2.2, 1.0, 0.15], p: [0, 0.6, -1.6], c: 0xf2b632 }]);
    kit.rod(cradle, [0, 0.3, 1.5], [0, 12, 1.5], 0.06, 0x333333); kit.rod(cradle, [0, 0.3, -1.5], [0, 12, -1.5], 0.06, 0x333333);
    const w1 = kit.person(cradle, [0.2, 0.15, 0.6], 0.55), w2 = kit.person(cradle, [-0.3, 0.15, -0.7], 0.55);
    cradle.userData.workers = [w1, w2];
  }
  const hdN = 160, hdJet = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 0.18), new THREE.MeshStandardMaterial({ color: 0xe8f7ff, emissive: 0x7fc8f0, emissiveIntensity: 0.6 }), hdN);
  hdJet.frustumCulled = false; scene.add(hdJet);
  const debN = 50, debris = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: 0xcfc6b5, flatShading: true }), debN);
  debris.frustumCulled = false; scene.add(debris);

  // jets (main world)
  const outlets = sluices.map(s => new THREE.Vector3(s.x + 1.9, SLY - 2.5, s.z));
  const JV = 13, JG = 30;
  const spN = 2000, spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xf2fbff, roughness: 0.4, emissive: 0x8fc8e8, emissiveIntensity: 0.3, transparent: true, opacity: 0.88 }), spN);
  spray.frustumCulled = false; scene.add(spray);
  const spD = []; const rSp = rng(77); for (let n = 0; n < spN; n++) spD.push({ o: n % 6, ph: rSp(), vx: JV * (0.9 + rSp() * 0.2), vz: (rSp() - 0.5) * 1.6, dy: (rSp() - 0.5) * 2.8, s: 0.6 + rSp() * 0.9 });
  const mistN = 240, mist = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.32, depthWrite: false }), mistN);
  mist.frustumCulled = false; scene.add(mist);
  const miD = []; for (let n = 0; n < mistN; n++) miD.push({ ph: rSp(), dz: (rSp() - 0.5) * 40, dx: rSp() * 26, up: 3 + rSp() * 6, g: 3 + rSp() * 5 });
  const impactX = outlets[0].x + JV * Math.sqrt(2 * (outlets[0].y - RW) / JG);
  // overtopping sheet (S8)
  const ovN = 1400, over = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: 0xdff3ff, emissive: 0x6fb0e0, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }), ovN);
  over.frustumCulled = false; scene.add(over);
  const ovD = []; for (let n = 0; n < ovN; n++) ovD.push({ z: (rSp() - 0.5) * 2 * (n % 3 ? 45 : crestLim - 6), ph: rSp(), s: 0.7 + rSp() * 0.8 });

  // gantry crane on the crest + emergency gate
  const gantry = new THREE.Group(); scene.add(gantry); gantry.visible = false;
  const GT = thick(H), GH = 11;
  colorGroup(gantry, [
    { s: [1.0, GH, 1.0], p: [0.6, GH / 2, -3], c: 0xf2b632 }, { s: [1.0, GH, 1.0], p: [0.6, GH / 2, 3], c: 0xf2b632 },
    { s: [1.0, GH, 1.0], p: [GT - 0.6, GH / 2, -3], c: 0xf2b632 }, { s: [1.0, GH, 1.0], p: [GT - 0.6, GH / 2, 3], c: 0xf2b632 },
    { s: [GT + 7, 1.4, 1.2], p: [GT / 2 - 3.5, GH, -3], c: 0xf2b632 }, { s: [GT + 7, 1.4, 1.2], p: [GT / 2 - 3.5, GH, 3], c: 0xf2b632 },
    { s: [1.2, 0.8, 7.2], p: [GT - 0.6, GH, 0], c: 0xf2b632 }, { s: [1.2, 0.8, 7.2], p: [-6.5, GH, 0], c: 0xf2b632 },
    { s: [1.4, 1.2, 7.2], p: [0.6, 1.0, 0], c: 0x3a3f47 }, { s: [1.4, 1.2, 7.2], p: [GT - 0.6, 1.0, 0], c: 0x3a3f47 },
  ]);
  const trolley = colorGroup(gantry, [{ s: [3, 1.2, 6.4], p: [0, 0, 0], c: 0x3a3f47 }]); trolley.position.set(-3.5, GH + 1.1, 0);
  const hookRope = [kit.rod(gantry, [0, 0, 0], [0, -1, 0], 0.08, 0x222222), kit.rod(gantry, [0, 0, 0], [0, -1, 0], 0.08, 0x222222)];
  const eGate = colorGroup(scene, [{ s: [0.8, 5.6, 5.6], p: [0, 0, 0], c: 0xe8402f }, { s: [1.0, 0.4, 5.8], p: [0, 2.9, 0], c: 0x3a3f47 }, { s: [1.0, 0.4, 5.8], p: [0, -2.9, 0], c: 0x3a3f47 }, { s: [1.0, 5.8, 0.4], p: [0, 0, 0], c: 0x3a3f47 }]);
  eGate.visible = false;
  const GZ0 = -70, GZS = ZS[1];                       // crane start, stop over sluice 2
  const gantryZ = t => {
    if (t < T0(16)) return GZ0;
    if (t < T0(17)) return lerp(GZ0, -40, (t - T0(16)) / D(16));
    return lerp(-40, GZS, prog(t, T0(17), 1.4, ease.out));
  };
  const placeGantry = z => { gantry.position.set(off(z, 1), H, z); gantry.rotation.y = theta(z, 1); };

  // ghost bar + labels (main)
  const yMat = glow(0xffd23f, 0xffb020, 0.6);
  const hBar = kit.rod(scene, [thick(0) + 14, RW, -34], [thick(0) + 14, H, -34], 1.0, 0, { material: yMat }); hBar.visible = false;
  const lbl128 = L('128 m', [thick(0) + 14, H + 14, -34], 14, { color: '#ffd23f' });
  const lbl180 = L('180 km³ OF WATER', [-150, LAKE + 20, 10], 9, { color: '#8fd8ff' });
  const lblFlood = L('FLOOD!', [-4, H + 9, 6], 4.5, { color: '#ff5a3c' });
  const lbl6 = L('6 FLOODGATES', [12, H + 12, 0], 7, { color: '#ffd23f' });
  const lblOver = L('OVERTOPPED!', [10, H + 11, -6], 5, { color: '#ff5a3c' });
  const lblJam = L('SWELLING CONCRETE', [0, 0, 0], 2.4, { color: '#ffb07a' });
  const lblFresh = L('FRESH CONCRETE', [0, 0, 0], 2.4, { color: '#ffd23f' });
  const lblGate = L('EMERGENCY GATE', [0, 0, 0], 3.6, { color: '#ffd23f' });

  // =====================================================================================
  // 2. SECTION MODEL
  // =====================================================================================
  // cut-face texture: gneiss strata + the fault, x in [-520, 520], y in [-110, 70]
  const FX = 52;                                      // fault crosses the pool floor at x ≈ 52
  const texFace = (() => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 1024; const g = c.getContext('2d');
    const X0 = -520, X1 = 520, Y0 = -110, Y1 = 70, sx = c.width / (X1 - X0), sy = c.height / (Y1 - Y0);
    const px = x => (x - X0) * sx, py = y => (Y1 - y) * sy;
    let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#a69486'; g.fillRect(0, 0, c.width, c.height);
    for (let k = 0; k < 120; k++) {
      const y = Y0 + r() * (Y1 - Y0), h = 0.6 + r() * 3.5, a = 2 + r() * 6, f = 20 + r() * 50;
      g.fillStyle = r() < 0.5 ? 'rgba(96,82,74,0.32)' : 'rgba(222,206,190,0.32)';
      g.beginPath(); g.moveTo(px(X0), py(y));
      for (let x = X0; x <= X1; x += 4) g.lineTo(px(x), py(y + a * Math.sin(x / f)));
      for (let x = X1; x >= X0; x -= 4) g.lineTo(px(x), py(y + h + a * Math.sin(x / f)));
      g.fill();
    }
    for (let k = 0; k < 40000; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0), rr = 0.12 + r() * 0.45, q = r();
      g.fillStyle = q < 0.45 ? 'rgba(70,60,56,0.5)' : q < 0.8 ? 'rgba(240,228,214,0.55)' : 'rgba(160,110,96,0.5)'; g.beginPath(); g.ellipse(px(x), py(y), rr * sx, rr * sy * (0.5 + r() * 0.5), r(), 0, Math.PI * 2); g.fill(); }
    // fault: dark crushed seam dipping downstream
    g.strokeStyle = 'rgba(60,40,34,0.9)'; g.lineWidth = 10;
    for (let q = 0; q < 2; q++) { let x = FX - 1 + q * 2.2, y = -40; g.beginPath(); g.moveTo(px(x), py(y)); while (y > Y0) { x += 0.4 + r() * 0.9; y -= 2 + r() * 2.5; g.lineTo(px(x + (r() - 0.5) * 1.2), py(y)); } g.stroke(); }
    const gr = g.createLinearGradient(0, py(0), 0, py(Y0)); gr.addColorStop(0, 'rgba(40,30,22,0)'); gr.addColorStop(1, 'rgba(40,30,22,0.35)'); g.fillStyle = gr; g.fillRect(0, py(0), c.width, c.height - py(0));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.repeat.set(1 / (X1 - X0), 1 / (Y1 - Y0)); t.offset.set(-X0 / (X1 - X0), -Y0 / (Y1 - Y0)); return t;
  })();
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texFace, roughness: 0.92 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, map: speckleTex({ base: '#9c8878', specks: [{ n: 900, r0: 2, r1: 7, color: '#7d6a5c', alpha: 0.6 }, { n: 700, r0: 1.5, r1: 5, color: '#c9b8a4', alpha: 0.6 }, { n: 200, r0: 5, r1: 12, color: '#8a7766', alpha: 0.5 }], seed: 4, period: 18 }) });
  const damTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#e2dbcc'; g.fillRect(0, 0, 256, 1024);
    let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 5000; k++) { g.fillStyle = r() < 0.5 ? 'rgba(150,140,125,0.35)' : 'rgba(255,255,250,0.5)'; g.fillRect(r() * 256, r() * 1024, 2, 2); }
    g.strokeStyle = 'rgba(120,110,96,0.6)'; g.lineWidth = 4; for (let y = 0; y < 1024; y += 1024 / 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / 16, 1 / 64); t.offset.set(0, -FND / 64); return t;
  })();
  const damFaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: damTex, roughness: 0.85 });
  const XL = -520, XR = 520, YB = -110;
  const sec = new THREE.Group(); scene.add(sec);
  // rock body (rebuilt when the pool changes)
  let rockMesh = null, rockKey = '';
  const bedXs = (() => { const o = []; for (let x = XL; x < 0; x += 10) o.push(x); for (let x = 0; x <= 150; x += 0.75) o.push(x); for (let x = 160; x <= XR; x += 10) o.push(x); return o; })();
  const buildRock = (s, c, k) => {
    const key = `${s.toFixed(3)}|${c.toFixed(3)}|${k.toFixed(3)}`; if (key === rockKey) return; rockKey = key;
    const sh = new THREE.Shape(); sh.moveTo(XL, YB); sh.lineTo(XR, YB);
    for (let i = bedXs.length - 1; i >= 0; i--) sh.lineTo(bedXs[i], bed(bedXs[i], s, c, k));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: SW, bevelEnabled: false, steps: 1 }); geo.translate(0, 0, DZ - SW);
    if (rockMesh) { rockMesh.geometry.dispose(); rockMesh.geometry = geo; }
    else { rockMesh = new THREE.Mesh(geo, [faceMat, sideMat]); rockMesh.receiveShadow = true; rockMesh.castShadow = true; sec.add(rockMesh); }
  };
  buildRock(0, 0, 0);
  // back wall of the cut channel (closes the pool trench) + far gorge wall
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(XR - XL, -YB), sideMat); m.position.set((XL + XR) / 2, YB / 2, DZ - SW + 0.02); m.receiveShadow = true; sec.add(m); }
  const Hb = (x, z) => {
    const dz = Math.max(0, DZ - SW - z), up = sm((-x - 20) / 160);
    const base = dz * lerp(1.45, 0.5, up);
    const M = lerp(120, 70, up) + 14 * Math.sin(x / 41 + z / 37) * Math.sin(z / 29 - x / 53);
    return Math.min(base + sm(dz / 30) * (5 * Math.sin(x / 9.3 + dz / 7.1) * Math.sin(dz / 11 + x / 13)), M);
  };
  const xsB = (() => { const o = []; for (let x = -620; x <= 620; x += 6) o.push(x); return o; })();
  const zsB = (() => { const o = []; for (let z = DZ - SW - 420; z < DZ - SW - 120; z += 12) o.push(z); for (let z = DZ - SW - 120; z <= DZ - SW; z += 4) o.push(z); return o; })();
  heightfield(sec, xsB, zsB, Hb, (c, y, ny, x, z) => { const h = hash(Math.round(x * 3) / 3, Math.round(z * 3) / 3); const pr = clamp((0.84 - ny) / 0.24); c.set(h < pr ? ROCKC[Math.floor(hash(z, x) * 5)] : VEGC[Math.floor(hash(z * 1.3, x) * 5)]); });
  { const rT = rng(44), cr = [];
    for (let n = 0; n < 3000 && cr.length < 900; n++) { const x = -600 + rT() * 1200, z = DZ - SW - 6 - rT() * 380, y = Hb(x, z); if (y < (x < 0 ? SLAKE + 2 : 10)) continue; const s = 0.8 + rT(); cr.push({ p: [x, y + 3 * s, z], s: [2.4 * s, 1.1 * s, 2.4 * s], r: rT() * 3, c: VEGC[Math.floor(rT() * 5)] }); }
    instBoxes(sec, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), cr, true, new THREE.IcosahedronGeometry(1, 0)); }
  // dam section: lower + upper parts (sluice tunnel between), filler behind the front sluice
  const DB = DZ - SW - 90;
  const extr = (pts, z0, z1) => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return g; };
  for (const pts of [[[0, FND], [TOE, FND], [dsFace(SLUICE.y0), SLUICE.y0], [0, SLUICE.y0]], [[0, SLUICE.y1], [dsFace(SLUICE.y1), SLUICE.y1], [ST, 50], [ST, SH], [0, SH]]]) {
    const m = new THREE.Mesh(extr(pts, DB, DZ), [damFaceMat, kit.mat(0xd9d1c2)]); m.castShadow = m.receiveShadow = true; sec.add(m);
  }
  { const m = new THREE.Mesh(extr([[0, SLUICE.y0], [dsFace(SLUICE.y0), SLUICE.y0], [dsFace(SLUICE.y1), SLUICE.y1], [0, SLUICE.y1]], DB, DZ - 5), kit.mat(0xd9d1c2)); sec.add(m); }
  { const m = kit.box(sec, [ST + 0.2, 0.12, DZ - DB], 0x5b5f63, [ST / 2, SH, (DZ + DB) / 2]); m.castShadow = false; }
  const secGate = kit.box(sec, [0.9, SLUICE.y1 - SLUICE.y0 + 0.4, 5.2], 0, [0.8, SLUICE.y0 - 0.2, DZ - 2.6], { material: steelMat });
  // lake (front face + surface) and the tailwater (rebuilt)
  const sLakeMat = new THREE.MeshStandardMaterial({ color: 0x3f8ab4, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.9 });
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(-XL, SLAKE), sLakeMat); f.position.set(XL / 2, SLAKE / 2, DZ + 0.02); sec.add(f);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(-XL - 100, 520), sLakeMat); top.rotation.x = -Math.PI / 2; top.position.set(XL / 2 - 50, SLAKE, DZ - 260); sec.add(top); }
  const twMat = new THREE.MeshStandardMaterial({ color: 0x4f9cc8, roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.55, depthWrite: false });
  let waterMesh = null, waterKey = '';
  const waterPoly = (xa, xb, lvl, s, c, k) => {
    const xs = []; for (let x = xa; x <= xb; x += 0.75) xs.push(x);
    const wet = xs.filter(x => bed(x, s, c, k) < lvl - 0.05); if (wet.length < 2) return null;
    const pts = [[wet[0], lvl]]; wet.forEach(x => pts.push([x, bed(x, s, c, k)])); pts.push([wet[wet.length - 1], lvl]);
    return pts;
  };
  const buildWater = (s, c, k, lvl, cofH) => {
    const key = `${rockKey}|${lvl.toFixed(2)}|${cofH.toFixed(2)}`; if (key === waterKey) return; waterKey = key;
    const shapes = [];
    const edge = cofH > 0.5 ? COF : XR;
    const a = waterPoly(TOE, edge, cofH > 0.5 ? lvl : STW, s, c, k); if (a) shapes.push(a);
    if (cofH > 0.5) { const b = [[COF + 4, 0], [XR, 0], [XR, STW], [COF + 4, STW]]; shapes.push(b); }
    const geos = shapes.map(pts => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: SW - 0.1, bevelEnabled: false }); g.translate(0, 0, DZ - SW + 0.05); return g; });
    if (waterMesh) { sec.remove(waterMesh); waterMesh.children.forEach(m => m.geometry.dispose()); }
    waterMesh = new THREE.Group(); geos.forEach(g => waterMesh.add(new THREE.Mesh(g, twMat))); sec.add(waterMesh);
  };
  // section jet: from the sluice exit, falling to the tailwater, then plunging to the pool floor
  const JX0 = dsFace(42) + 0.3, JY0 = 42.2, SJV = 16, SJG = 30;
  const sjN = 900, sjet = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.45, 0.45), new THREE.MeshStandardMaterial({ color: 0xeaf8ff, emissive: 0x8fd0ff, emissiveIntensity: 0.45, roughness: 0.3, transparent: true, opacity: 0.92 }), sjN);
  sjet.frustumCulled = false; sec.add(sjet);
  const sjD = []; const rJ = rng(31); for (let n = 0; n < sjN; n++) sjD.push({ ph: rJ(), z: DZ - 0.5 - rJ() * 4.2, dy: (rJ() - 0.5) * 3.6, v: SJV * (0.93 + rJ() * 0.14), s: 0.7 + rJ() * 0.8, sp: (rJ() - 0.5) });
  const bubN = 260, bubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0.4 }), bubN);
  bubs.frustumCulled = false; sec.add(bubs);
  const buD = []; for (let n = 0; n < bubN; n++) buD.push({ ph: rJ(), a: rJ() * Math.PI * 2, r: rJ(), z: DZ - 1 - rJ() * (SW - 2), s: 0.4 + rJ() * 0.9 });
  const tLand = Math.sqrt(2 * (JY0 - STW) / SJG), XI = JX0 + SJV * tLand;      // impact x on the tailwater
  // rock chunks ripped from the pool (S6) + loose boulders (S9)
  const chN = 70, chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0x8f7f70, flatShading: true }), chN);
  chunks.frustumCulled = false; sec.add(chunks);
  const blN = 36, bould = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 0), new THREE.MeshStandardMaterial({ color: 0x9a8a7a, flatShading: true }), blN);
  bould.frustumCulled = false; sec.add(bould);
  const blD = []; const rB = rng(8); for (let n = 0; n < blN; n++) blD.push({ tk: n % 2, z: DZ - 4 - rB() * (SW - 8), bx: PC - 14 + rB() * 30, td: rB() * 0.9, vx: 12 + rB() * 20, vy: 38 + rB() * 16, s: 0.7 + rB() * 0.8, sp: rB() * 6 });
  const DKZ = DZ - SW - 7;
  const dumpers = [0, 1].map(n => { const tr = truck(sec, n ? 0xe86a5c : 0xf2b632, 0x9a8a7a); tr.scale.setScalar(1.5); return tr; });
  // ghost outline of the reshaped pool (S10)
  const ghostLine = new THREE.Group(); sec.add(ghostLine); ghostLine.visible = false;
  const ghostLMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb020, emissiveIntensity: 1.0, transparent: true, opacity: 1 });
  { let px = PC, py = reshaped(PC), n = 0;
    for (let x = PC + 1; x <= 128; x += 1) { const y = reshaped(x); if (y !== py) { if (n++ % 2 === 0) kit.rod(ghostLine, [px, py, DZ + 0.6], [x, py, DZ + 0.6], 0.55, 0, { material: ghostLMat }); kit.rod(ghostLine, [x, py, DZ + 0.6], [x, y, DZ + 0.6], 0.55, 0, { material: ghostLMat }); px = x; py = y; } }
    for (let x = px; x < 128; x += 6) kit.rod(ghostLine, [x, py, DZ + 0.6], [Math.min(x + 3.5, 128), py, DZ + 0.6], 0.55, 0, { material: ghostLMat });
    for (let x = PC; x < 62; x += 6) kit.rod(ghostLine, [x, -40, DZ + 0.6], [x + 3.5, -40, DZ + 0.6], 0.55, 0, { material: ghostLMat }); }
  // cofferdam + pumps (S11)
  const cof = new THREE.Group(); sec.add(cof); cof.visible = false;
  { const cm = matC(0x9aa0a6), steel = matC(0x6b7f8f);
    kit.box(cof, [4, 1, SW], 0, [COF + 2, 0, DZ - SW / 2], { material: cm }).scale.y = 15;
    for (let z = DZ - SW + 2; z < DZ; z += 4) kit.box(cof, [4.4, 15.4, 0.4], 0, [COF + 2, 0, z], { material: steel });
  }
  const pumps = [0, 1, 2].map(n => { const g = colorGroup(sec, [{ s: [3, 2, 2.4], p: [0, 1, 0], c: 0x4f8fd6 }, { s: [1, 0.8, 1], p: [0.8, 2.4, 0], c: 0x3a3f47 }]); g.position.set(COF + 2, 15, DZ - 6 - n * 13); return g; });
  const hoses = pumps.map(p => kit.rod(sec, [COF - 20, -30, p.position.z], [COF + 0.5, 16, p.position.z], 0.35, 0x2a2d31));
  const pwN = 120, pw = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0xd8f2ff, emissive: 0x6fb0e0, emissiveIntensity: 0.5 }), pwN);
  pw.frustumCulled = false; sec.add(pw);
  // excavation kit (S12): trucks on the benches, excavator, blasts + dust
  const benchTrucks = [0, 1, 2].map(n => { const tr = truck(sec, [0xf2b632, 0xe86a5c, 0x4f8fd6][n], 0x9a8a7a); tr.scale.setScalar(1.2); return tr; });
  const exc = excavator(sec, 0.9);
  const blastN = 5, blasts = [];
  for (let n = 0; n < blastN; n++) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff8a2b, emissiveIntensity: 1.4, transparent: true, opacity: 0.9 }));
    const d = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xc8bba8, roughness: 1, transparent: true, opacity: 0.7, depthWrite: false }));
    sec.add(f, d); blasts.push({ f, d });
  }
  // rubble on the freshly cut benches + crew on the floor (S12-S13)
  const rbList = []; { const rR = rng(66); for (let n = 0; n < 160; n++) { const x = PC + 2 + rR() * 92; rbList.push({ x, z: DZ - 2 - rR() * (SW - 4), s: 0.4 + rR() * 1.1, r: rR() * 6 }); } }
  const rubble = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8f7f70, flatShading: true }), rbList.length); rubble.frustumCulled = false; sec.add(rubble);
  const crew = kit.crowd(sec, 9, [40, DZ - 30, 64, DZ - 6], -40, 17); crew.forEach(p => (p.visible = false));
  // fault crack glow + slab (S13)
  const faultGlow = kit.box(sec, [1.4, 0.15, SW - 0.4], 0, [FX, -39.95, DZ - SW / 2], { material: glow(0xff5a3c, 0xff2a00, 1.2) }); faultGlow.castShadow = false;
  const slab = kit.box(sec, [24, 1.6, 1], 0, [FX - 2, -40, 0], { material: freshMat }); slab.visible = false;
  // spreading arrows (S14) + creep arrow (S7)
  const redMat = glow(0xff4a2e, 0xff2000, 0.8), yelMat = glow(0xffc21a, 0xff9a00, 0.8), grnMat = glow(0x5fd38a, 0x20a050, 0.7);
  const creepArrow = arrow(sec, [PC + 6, -24, DZ + 1.5], [TOE + 3, -12, DZ + 1.5], 1.3, redMat); creepArrow.visible = false;
  const fanArrows = [[[PC + 2, -30], [80, -33]], [[PC + 4, -18], [104, -12]], [[PC + 6, -6], [124, 3]]].map(([a, b]) => arrow(sec, [a[0], a[1], DZ + 1.5], [b[0], b[1], DZ + 1.5], 1.2, yelMat));
  fanArrows.forEach(a => (a.visible = false));
  const toeGlow = kit.box(sec, [TOE + 4, 1.4, 0.4], 0, [TOE / 2 + 2, FND - 1.4, DZ + 0.3], { material: kit.mat(0xff3b2e, { unique: true, transparent: true, opacity: 0.0, emissive: 0xff2000, emissiveIntensity: 1 }) }); toeGlow.castShadow = false;
  // section labels + bars
  const bar90 = kit.rod(sec, [-9, STW, DZ + 1], [-9, SLAKE, DZ + 1], 0.6, 0, { material: yMat }); bar90.visible = false;
  const tick90 = [STW, SLAKE].map(y => kit.rod(sec, [-12, y, DZ + 1], [-6, y, DZ + 1], 0.5, 0, { material: yMat })); tick90.forEach(m => (m.visible = false));
  const lbl90 = L('90 m DROP', [-30, 31, DZ + 1], 6, { color: '#ffd23f' });
  const bar80 = kit.rod(sec, [PC + 30, 0, DZ + 1], [PC + 30, -40, DZ + 1], 0.6, 0, { material: yMat }); bar80.visible = false;
  const lbl80 = L('80 m', [PC + 44, -20, DZ + 1], 7, { color: '#ffd23f' });
  const lblToe = L('FOUNDATION', [TOE - 2, -20, DZ + 1], 3.6, { color: '#ff5a3c' });
  const lblLoose = L('WASHED OUT', [PC + 14, 26, DZ + 1], 6, { color: '#ff5a3c' });
  const lblNew = L('NEW SHAPE', [92, 18, DZ + 1], 9, { color: '#ffd23f' });
  const lblCof = L('COFFERDAM', [COF - 6, 32, DZ + 1], 8, { color: '#ffd23f' });
  const lbl300 = L('300,000 m³', [92, 20, DZ + 1], 7.5, { color: '#ffd23f' });
  const lblFault = L('CRACKED ROCK', [FX, -26, DZ + 1], 3.4, { color: '#ff7a5c' });
  const lblSlab = L('CONCRETE SLAB', [FX, -26, DZ + 1], 3.4, { color: '#ffd23f' });
  const lblSafe = L('DAM SAFE', [TOE + 16, 24, DZ + 1], 8, { color: '#7fe0a0' });

  // Gus
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const bubRide = kit.bubble(scene, 'Faster!', [0, 0, 0], 2.6); bubRide.visible = false; labels.push(bubRide);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); bubNext.visible = false; labels.push(bubNext);
  // titles (screen-anchored in the after hook)
  const title = kit.label(scene, 'KARIBA DAM', [0, 0, 0], 4.2); title.visible = false;
  const sub = kit.label(scene, 'Zambezi River · Kariba Gorge', [0, 0, 0], 1.7); sub.visible = false;

  // =====================================================================================
  // TIMELINE
  // =====================================================================================
  let golden = 0;
  // section state
  const sState = t => {
    const s = t < T0(6) ? 0 : prog(t, T0(6) + 0.2, D(6) - 0.2, ease.inOut);
    const c = t < T0(7) ? 0 : prog(t, T0(7) + 0.3, D(7) - 0.5, ease.inOut);
    const k = t < T0(12) ? 0 : prog(t, T0(12) + 0.2, D(12) - 0.3, ease.inOut);
    const cofH = t < T0(11) ? 0 : t < T0(14) ? prog(t, T0(11) + 0.1, 1.0, ease.out) : 1 - prog(t, T0(14) + 0.1, 0.9, ease.inOut);
    const lvl = t < T0(11) ? STW : t < T0(14) ? lerp(STW, -40.6, prog(t, T0(11) + 1.1, D(11) - 1.2, ease.inOut)) : lerp(-40.6, STW, prog(t, T0(14) + 0.2, 1.6, ease.inOut));
    const jet = (t < T0(11) + 0.8 || t >= T0(14) + 0.6) ? 1 : 0;
    return { s, c, k, cofH, lvl, jet };
  };
  on(t => {
    golden = prog(t, T0(18) - 0.3, 1.6); setGolden(golden);

    // ---------------- main world ----------------
    let lakeY = LAKE, lakeOn = t >= T0(2);
    if (inS(t, 2)) lakeY = lerp(RW + 6, LAKE, prog(t, T0(2) + 0.1, D(2) + 0.1, ease.inOut));
    else if (inS(t, 3)) lakeY = lerp(LAKE, H - 1.2, prog(t, T0(3), D(3), ease.inOut));
    else if (inS(t, 4)) lakeY = H - 1.2 - 2 * prog(t, T0(4) + 1.2, 2.5);
    else if (inS(t, 8)) lakeY = lerp(LAKE + 2, H + 1.6, prog(t, T0(8) + 0.3, 1.4, ease.out));
    lakeY += 0.15 * Math.sin(t * 2.1);
    lake.visible = lakeOn; lake.position.y = lakeY;
    const damOn = t >= T0(1);
    foamD.forEach((f, n) => {
      const x = wrap(f.x0 + f.v * t, -940, 940);
      const hide = (lakeOn && x < off(0, 1) + 2) || (damOn && x > -8 && x < 20);
      _o.position.set(x, RW + 0.06, zc(x) + f.dz); _o.rotation.set(0, -Math.atan2(zc(x + 1) - zc(x - 1), 2), 0); _o.scale.set(hide ? 1e-3 : f.w, 1, hide ? 1e-3 : f.d); _o.updateMatrix(); foam.setMatrixAt(n, _o.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
    ripD.forEach((r, n) => { const x = -8 - wrap(r.x0 + r.v * t, 0, 260), z = r.z; const ok = lakeOn && Hm(x, z) < lakeY - 1 && x < off(z, 1) - 3;
      _o.position.set(x, lakeY + 0.06, z); _o.rotation.set(0, 0, 0); _o.scale.set(ok ? r.w * (inS(t, 3) ? 1.5 : 1) : 1e-3, 1, ok ? (inS(t, 3) ? 1.2 : 0.7) : 1e-3); _o.updateMatrix(); rip.setMatrixAt(n, _o.matrix); });
    rip.instanceMatrix.needsUpdate = true;
    boats.forEach(b => { const a = (t * b.v) / b.r; const x = b.x0 + Math.cos(a) * b.r * 0.6, z = b.z0 + Math.sin(a) * b.r;
      b.g.visible = lakeOn && lakeY > LAKE - 6 && Hm(x, z) < lakeY - 2; b.g.position.set(x, lakeY, z); b.g.rotation.y = -a - (b.v > 0 ? Math.PI / 2 : -Math.PI / 2); });

    // dam
    const ghost = t < T0(1), pourT0 = T0(1) + 0.15, pourDur = D(1) - 0.3;
    blocks.forEach(b => {
      b.m.material = ghost ? ghostMat : concMat;
      let sy = 1;
      if (ghost) sy = prog(t, 1.3 + b.l * 0.08, 0.5, ease.out);
      else if (t < T1(1) + 0.1) { const tp = pourT0 + ((b.l + b.stag * 0.9) / (NL + 1)) * pourDur; sy = prog(t, tp, 0.35, ease.out); if (sy > 0 && sy < 1) b.m.material = freshMat; }
      b.m.visible = sy > 0.01; b.m.scale.y = Math.max(0.01, sy); b.m.position.y = b.y0 + LH * sy / 2;
    });
    const built = t >= T1(1) - 0.3;
    crest.visible = built;
    sluices.forEach(s => (s.g.visible = built)); piers.forEach(p => (p.g.visible = built));
    traffic.forEach(c => {
      const z = wrap(c.z0 + c.dirn * c.v * t, -crestLim + 3, crestLim - 3);
      c.g.visible = built && t >= T0(2); c.g.position.set(off(z, 1) + c.lane, H + 0.1, z); c.g.rotation.y = theta(z, 1) + (c.dirn > 0 ? -Math.PI / 2 : Math.PI / 2);
    });
    tourists.forEach(tt => { const z = wrap(tt.z0 + tt.v * t * 2, -crestLim + 6, crestLim - 6); tt.p.position.set(off(z, 1) + tt.xo, H, z); tt.p.visible = t >= T0(2); });
    visitors.forEach((p, n) => (p.position.y = VPY + 0.4 + Math.abs(Math.sin(t * 5 + n)) * 0.15));
    hBar.visible = inS(t, 1); if (hBar.visible) kit.growRod(hBar, prog(t, T0(1) + 0.2, D(1) - 0.6, ease.inOut));
    showPop(lbl128, t, at(/128/, T0(1), T0(1) + 1.6), T0(2));
    showPop(lbl180, t, at(/180/, T0(2), T0(2) + 2.2), T0(3));
    showPop(lblFlood, t, T0(3) + 0.9, T0(4));
    showPop(lbl6, t, at(/six/i, T0(4), T0(4) + 0.8), T0(5));
    showPop(lblOver, t, T0(8) + 1.6, T0(9));

    // gates + jets
    let gOpen = 0;
    if (inS(t, 4)) gOpen = prog(t, T0(4) + 0.5, 0.8);
    else if (inS(t, 5, 7)) gOpen = 1;
    else if (inS(t, 8)) gOpen = 1 - prog(t, T0(8) + 0.05, 0.4);
    else if (t >= T0(18)) gOpen = prog(t, T0(18) + 0.2, 0.8);
    sluices.forEach((s, n) => { s.plate.position.y = -2.4 + 5.2 * clamp(gOpen * 1.15 - n * 0.03); });
    const jetAmt = gOpen;
    const LF = 2.2, jt0 = inS(t, 4) ? T0(4) + 0.8 : inS(t, 8) ? -10 : T0(18) + 0.5;
    spD.forEach((p, n) => {
      const age = ((t + p.ph * LF) % LF); let vis = jetAmt > 0.3 && (t - jt0 > age || inS(t, 8)) && (n / spN) < jetAmt;
      const o = outlets[p.o];
      const x = o.x + p.vx * age, y = o.y + p.dy * 0.3 - 0.5 * JG * age * age, z = o.z + p.vz * age;
      if (y < RW) vis = false;
      _o.position.set(x, y, z); _o.rotation.set(0, 0, Math.atan2(-JG * age, p.vx)); const sc = vis ? p.s * (1.1 + age * 0.9) : 1e-3; _o.scale.set(sc * 2.4, sc * 1.2, sc * 1.8); _o.updateMatrix(); spray.setMatrixAt(n, _o.matrix);
    });
    spray.instanceMatrix.needsUpdate = true;
    const mOn = jetAmt > 0.5;
    miD.forEach((m, n) => {
      const ML = 3.6, age = ((t + m.ph * ML) % ML);
      const x = impactX - 6 + m.dx + 5 * age, y = RW + 1 + m.up * age, z = m.dz * (1 + age * 0.25), s = (0.5 * m.g + 1.6 * age) * (1 - Math.pow(age / ML, 3));
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(mOn ? Math.max(1e-3, s) : 1e-3); _o.updateMatrix(); mist.setMatrixAt(n, _o.matrix);
    });
    mist.instanceMatrix.needsUpdate = true;
    chD.forEach((c, n) => { const a = (t * 1.3 + c.ph) % 1; _o.position.set(impactX + c.dx + a * 8, RW + 0.3 + Math.sin(a * Math.PI) * 1.4, c.dz); _o.rotation.set(n, t + n, 0); _o.scale.setScalar(mOn ? c.s * (1 - a * 0.5) : 1e-3); _o.updateMatrix(); churn.setMatrixAt(n, _o.matrix); });
    churn.instanceMatrix.needsUpdate = true;
    // overtopping sheet
    const ovOn = inS(t, 8) && lakeY > H + 0.2;
    ovD.forEach((p, n) => {
      const LFo = 1.9, age = ((t + p.ph * LFo) % LFo), z = p.z, y = H + 0.6 - 0.5 * JG * age * age;
      const yy = Math.max(y, 0), x = off(z, 1) + thick(clamp(yy, 0, H)) + 0.6 + 3 * age;
      const vis = ovOn && y > RW && (n / ovN) < 0.5 * prog(t, T0(8) + 1.3, 0.8);
      _o.position.set(x, yy, z); _o.rotation.set(0, theta(z, 1), 0.3); _o.scale.set(vis ? p.s * 1.2 : 1e-3, vis ? p.s * (1.2 + 2.5 * age) : 1e-3, vis ? p.s * 1.2 : 1e-3); _o.updateMatrix(); over.setMatrixAt(n, _o.matrix);
    });
    over.instanceMatrix.needsUpdate = true;

    // S15: swelling concrete, hydro-demolition, fresh concrete
    const s15 = inS(t, 15);
    crackMat.emissiveIntensity = s15 ? 1.6 * prog(t, T0(15) + 0.2, 0.6) * (0.7 + 0.3 * Math.sin(t * 9)) * (1 - prog(t, T0(15) + 3.0, 0.6)) : 0;
    piers.forEach((p, n) => {
      p.cr.forEach(c => (c.visible = s15 && t < T0(15) + 3.4));
      const fk = s15 ? prog(t, T0(15) + 2.6 + Math.abs(n - 2) * 0.15, 0.8, ease.out) : (t >= T0(16) ? 1 : 0);
      p.fresh.visible = fk > 0.01 && t < T0(18); p.fresh.scale.y = Math.max(0.01, fk); p.fresh.position.y = -9.1 + 4.55 * fk;
    });
    cradle.visible = s15; cradle.userData.workers.forEach((w, n) => (w.rotation.y = Math.sin(t * 3 + n) * 0.4));
    const hdOn = s15 && t > T0(15) + 0.9 && t < T0(15) + 2.8;
    { const nz = new THREE.Vector3(-1, 0.25, -0.6).normalize(), o = cradle.position.clone().add(new THREE.Vector3(-0.6, 1.4, -0.6));
      for (let n = 0; n < hdN; n++) { const a = ((t * 2.2 + n / hdN) % 1), d = a * 3.2; _o.position.copy(o).addScaledVector(nz, d); _o.position.y += Math.sin(n) * 0.2; _o.rotation.set(0, Math.atan2(nz.z, -nz.x), 0); _o.scale.setScalar(hdOn ? 1 : 1e-3); _o.updateMatrix(); hdJet.setMatrixAt(n, _o.matrix); }
      hdJet.instanceMatrix.needsUpdate = true;
      for (let n = 0; n < debN; n++) { const a = ((t * 0.8 + n / debN) % 1); _o.position.set(o.x - 1.6 + (n % 5) * 0.3 + a * 1.5, o.y + 0.5 - a * a * 14, o.z - 1.8 + (n % 7) * 0.25); _o.rotation.set(n, t * 4, n); _o.scale.setScalar(hdOn ? 0.6 + (n % 3) * 0.3 : 1e-3); _o.updateMatrix(); debris.setMatrixAt(n, _o.matrix); }
      debris.instanceMatrix.needsUpdate = true; }
    { const p = piers[2], px = faceX(p.z, SLY) + 3; lblJam.position.set(px, SLY + 3.4, p.z + 1); lblFresh.position.set(px, SLY + 3.4, p.z + 1); }
    showPop(lblJam, t, T0(15) + 0.5, T0(15) + 2.6); showPop(lblFresh, t, T0(15) + 2.8, T0(16));

    // gantry crane + emergency gate
    gantry.visible = t >= T0(16) - 0.05 && t < T0(18) || t >= T0(19);
    const gz = t >= T0(19) ? GZS : gantryZ(t);
    placeGantry(gz);
    const gateDrop = inS(t, 17) ? prog(t, T0(17) + 1.5, D(17) - 1.6, ease.inOut) : t >= T0(19) ? 1 : 0;
    const gateY = lerp(GH - 3.8, SLY - 2.4 - H, gateDrop);
    eGate.visible = gantry.visible; eGate.position.set(off(gz, 1) - 2.6, H + gateY, gz); eGate.rotation.y = theta(gz, 1);
    hookRope.forEach((r, n) => { r.position.set(-3.5 + 0.3, GH + 0.5, n ? 1.8 : -1.8); r.quaternion.identity(); r.scale.set(1, Math.max(0.1, GH + 0.5 - gateY - 2.9), 1); r.rotation.x = Math.PI; });
    trolley.position.x = -3.5 + 0.12 * Math.sin(t * 6) * (inS(t, 16) ? 1 : 0); trolley.visible = t < T0(19); hookRope.forEach(r => (r.visible = t < T0(19)));
    lblGate.position.set(off(gz, 1) - 6, H + 16, gz + 4); showPop(lblGate, t, T0(17) + 2.0, T0(18));

    // ---------------- section ----------------
    const st = sState(t), secOn = (t >= T0(5) && t < T0(8)) || (t >= T0(9) && t < T0(15));
    sec.visible = secOn;
    if (secOn) {
      buildRock(st.s, st.c, st.k);
      buildWater(st.s, st.c, st.k, st.lvl, st.cofH);
      secGate.position.y = SLUICE.y0 - 0.2 + (st.jet ? 5 : 0);
      // jet particles
      sjD.forEach((p, n) => {
        const LFj = 2.0, a = ((t + p.ph * LFj) % LFj);
        let x, y, vis = st.jet > 0;
        const ta = a * (p.v / SJV);
        if (ta < tLand) { x = JX0 + p.v * ta; y = JY0 + p.dy * 0.25 - 0.5 * SJG * ta * ta; }
        else { const u = (ta - tLand); const b = bed(XI, st.s, st.c, st.k); x = XI + 6 * u + p.sp * 8 * u; y = STW - u * 50; if (y < b + 1) { y = b + 1 + (b + 1 - y) * 0.1; x += (STW - u * 50 - b) * -0.3; } if (u > 0.7 || st.lvl < STW - 1) vis = vis && false; }
        _o.position.set(x, y, p.z); _o.rotation.set(0, 0, Math.atan2(-SJG * Math.min(ta, tLand), p.v)); const sc = vis ? p.s : 1e-3; _o.scale.set(sc * 2.2, sc, sc); _o.updateMatrix(); sjet.setMatrixAt(n, _o.matrix);
      });
      sjet.instanceMatrix.needsUpdate = true;
      buD.forEach((b, n) => { const a = (t * 0.7 + b.ph) % 1; const yb = bed(XI, st.s, st.c, st.k); const y = lerp(yb + 2, st.lvl - 0.5, a), x = XI + Math.cos(b.a) * (4 + b.r * 18) * (0.4 + a); const ok = st.jet && st.lvl > STW - 1 && y < st.lvl - 0.3;
        _o.position.set(x, y, b.z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(ok ? b.s * (0.5 + a) : 1e-3); _o.updateMatrix(); bubs.setMatrixAt(n, _o.matrix); });
      bubs.instanceMatrix.needsUpdate = true;
      // chunks ripped out while scouring (S6)
      const chOn = inS(t, 6, 7);
      for (let n = 0; n < chN; n++) { const ph = (n * 0.137) % 1, a = ((t * 0.8 + ph) % 1); const b = bed(PC, st.s, st.c, st.k); const vx = 4 + (n % 7) * 2.5, vy = 18 + (n % 5) * 4;
        const x = PC - 4 + (n % 9) + vx * a * 1.4, y = b + 1 + vy * a * 1.4 - 0.5 * 30 * (a * 1.4) ** 2, z = DZ - 1 - (n % 11) * 3.4;
        _o.position.set(x, Math.max(b + 0.6, y), z); _o.rotation.set(n, t * 3 + n, 0); _o.scale.setScalar(chOn ? 0.6 + (n % 3) * 0.35 : 1e-3); _o.updateMatrix(); chunks.setMatrixAt(n, _o.matrix); }
      chunks.instanceMatrix.needsUpdate = true;
      // loose boulders (S9): dumped in, then flung out
      const s9 = inS(t, 9), tDump = T0(9) + 0.3, tFling = at(/flings/i, T0(9), T0(9) + 2.2) - 0.1;
      dumpers.forEach((d, n) => { d.visible = s9; const x = 30 + n * 16 + 3 * (1 - prog(t, T0(9), 0.5)); d.position.set(x, Hb(x, DKZ) + 0.1, DKZ - n * 2); d.rotation.set(0, Math.PI / 2, 0); });
      blD.forEach((b, n) => {
        let x, y, vis = s9 && t > tDump + b.td;
        const yb = bed(b.bx, st.s, st.c, st.k);
        if (t < tFling) { const a = clamp((t - tDump - b.td) / 0.9), sx = 30 + b.tk * 16; x = lerp(sx, b.bx, a); y = lerp(Hb(sx, DKZ) + 3, yb + 1.4, a) + Math.sin(a * Math.PI) * 6; _o.position.z = lerp(DKZ + 3, b.z, a); }
        else { const a = t - tFling; x = b.bx + b.vx * a; y = yb + 1.4 + b.vy * a - 22 * a * a; if (y < -20 && a > 1) vis = false; }
        _o.position.set(x, y, t < tFling ? lerp(DKZ + 3, b.z, clamp((t - tDump - b.td) / 0.9)) : b.z); _o.rotation.set(b.sp + t * 3, b.sp, 0); _o.scale.setScalar(vis ? b.s : 1e-3); _o.updateMatrix(); bould.setMatrixAt(n, _o.matrix);
      });
      bould.instanceMatrix.needsUpdate = true;
      // ghost outline
      ghostLine.visible = inS(t, 10, 12) && st.k < 0.98; ghostLMat.opacity = 0.65 + 0.35 * Math.sin(t * 6);
      // cofferdam + pumps
      cof.visible = st.cofH > 0.01; cof.scale.y = Math.max(0.01, st.cofH);
      pumps.forEach(p => (p.visible = st.cofH > 0.95 && t < T0(14))); hoses.forEach(h => (h.visible = st.cofH > 0.95 && t < T0(14)));
      const pumping = inS(t, 11, 12) && st.cofH > 0.95;
      for (let n = 0; n < pwN; n++) { const p = pumps[n % 3].position, a = ((t * 1.5 + n / pwN) % 1); _o.position.set(p.x + 1.5 + a * 9, p.y + 2.4 + a * 3 - a * a * 14, p.z + (n % 4 - 1.5) * 0.4); _o.rotation.set(0, 0, -a); _o.scale.setScalar(pumping ? 1 : 1e-3); _o.updateMatrix(); pw.setMatrixAt(n, _o.matrix); }
      pw.instanceMatrix.needsUpdate = true;
      // excavation
      const exOn = inS(t, 12, 13), xf = lerp(PC, 128, st.k);
      benchTrucks.forEach((tr, n) => {
        tr.visible = exOn && st.k > 0.12;
        const range = Math.max(4, xf - 66), x = 62 + wrap(n * 17 + t * (5 + n) * (n % 2 ? 1 : -1), 0, range);
        tr.position.set(x, reshaped(x) + 0.05, DZ - 8 - n * 10); tr.rotation.y = (n % 2 ? 0 : Math.PI);
      });
      exc.visible = exOn; exc.position.set(Math.max(PC + 6, xf - 10), reshaped(Math.max(PC + 6, xf - 10)), DZ - 22); exc.rotation.y = 0; exc.userData.arm.rotation.z = 0.25 * Math.sin(t * 2.4);
      blasts.forEach((b, n) => {
        const tb = T0(12) + 0.4 + n * (D(12) - 0.8) / blastN, a = (t - tb) / 1.1, on12 = inS(t, 12) && a >= 0 && a < 1;
        const bx = lerp(PC, 128, prog(tb, T0(12) + 0.2, D(12) - 0.3, ease.inOut)), by = Math.max(-38, reshaped(bx - 3) + 3);
        b.f.visible = on12 && a < 0.35; b.d.visible = on12;
        b.f.position.set(bx, by, DZ - 14); b.f.scale.setScalar(2 + a * 30); b.f.material.opacity = 0.9 * (1 - a / 0.35);
        b.d.position.set(bx - 2 + a * 4, by + a * 12, DZ - 14); b.d.scale.setScalar(3 + a * 14); b.d.material.opacity = 0.7 * (1 - a);
      });
      // rubble + crew
      rbList.forEach((r, n) => { const ok = exOn && r.x < xf - 2; _o.position.set(r.x, reshaped(r.x) + r.s * 0.4, r.z); _o.rotation.set(r.r, r.r * 2, 0); _o.scale.setScalar(ok ? r.s : 1e-3); _o.updateMatrix(); rubble.setMatrixAt(n, _o.matrix); });
      rubble.instanceMatrix.needsUpdate = true;
      crew.forEach((p, n) => { p.visible = inS(t, 13); p.position.y = -40 + Math.abs(Math.sin(t * 5 + n)) * 0.15; });
      // fault + slab
      faultGlow.visible = inS(t, 12, 13) && st.k > 0.3 && t < T0(13) + 2.2; faultGlow.material.emissiveIntensity = 0.8 + 0.6 * Math.sin(t * 8);
      const sk = inS(t, 13) ? prog(t, T0(13) + 1.4, 1.6, ease.inOut) : t >= T0(14) ? 1 : 0;
      slab.visible = sk > 0.01; slab.scale.z = Math.max(0.01, (SW - 0.4) * sk); slab.position.z = DZ - SW + 0.2 + (SW - 0.4) * sk / 2;
      // arrows + glows
      creepArrow.userData.setK(inS(t, 7) ? prog(t, T0(7) + 0.4, 1.2, ease.out) : 0);
      fanArrows.forEach((a, n) => a.userData.setK(inS(t, 14) ? prog(t, T0(14) + 1.4 + n * 0.3, 0.8, ease.out) : 0));
      toeGlow.material.opacity = inS(t, 7) ? 0.55 * prog(t, T0(7) + 1.2, 0.5) * (0.6 + 0.4 * Math.sin(t * 10)) : 0; toeGlow.visible = toeGlow.material.opacity > 0.01;
      bar90.visible = inS(t, 5); if (bar90.visible) kit.growRod(bar90, prog(t, T0(5) + 0.6, 1.0, ease.out)); tick90.forEach(m => (m.visible = inS(t, 5)));
      bar80.visible = inS(t, 6); if (bar80.visible) kit.growRod(bar80, st.s);
      showPop(lbl90, t, at(/^90/, T0(5), T0(5) + 1.5), T0(6));
      showPop(lbl80, t, at(/^80/, T0(6), T0(6) + 2.6), T0(7));
      showPop(lblToe, t, T0(7) + 1.4, T0(8));
      showPop(lblLoose, t, tFling + 0.2, T0(10));
      showPop(lblNew, t, T0(10) + 1.0, T0(11));
      showPop(lblCof, t, at(/cofferdam/i, T0(11), T0(11) + 0.6), T0(12));
      showPop(lbl300, t, at(/^300/, T0(12), T0(12) + 1.0), T0(13));
      showPop(lblFault, t, T0(13) + 0.3, T0(13) + 1.6); showPop(lblSlab, t, T0(13) + 1.7, T0(14));
      showPop(lblSafe, t, T0(14) + 2.2, T0(15));
    } else [lbl90, lbl80, lblToe, lblLoose, lblNew, lblCof, lbl300, lblFault, lblSlab, lblSafe].forEach(l => (l.visible = false));

    // ---------------- Gus ----------------
    gus.visible = false;
    const gzP = () => new THREE.Vector3(off(gz, 1) + thick(H) / 2 - 1.2, H + GH + 0.7, gz - 3);    // on the downstream-side beam top
    if (inS(t, 16, 17) || t >= T0(19)) {
      const p = gzP(); gus.visible = true; gus.scale.setScalar(2.6);
      if (inS(t, 16)) {
        const k = prog(t, T0(16) - 0.05, 1.1, ease.out);
        gus.position.set(p.x + lerp(40, 0, k), p.y + lerp(22, 0, k), p.z + lerp(-30, 0, k)); gus.userData.flap(t, k < 0.98);
        gus.rotation.set(0, k < 0.98 ? 2.4 : 1.6 + 0.12 * Math.sin(t * 3), k > 0.98 ? 0.08 * Math.sin(t * 7) : 0);
      } else if (inS(t, 17)) {
        gus.position.copy(p); gus.userData.flap(t, false);
        gus.rotation.set(0, lerp(1.6, Math.PI, prog(t, T0(17) + 1.2, 0.8)), lerp(0, -0.5, prog(t, T0(17) + 1.6, 0.6)) * (1 - prog(t, T1(17) - 0.6, 0.5)));   // peers down at the gate
      } else {
        const ruffle = t < T0(19) + 0.5;
        gus.position.copy(p).add(new THREE.Vector3(0, ruffle ? 0.2 * Math.abs(Math.sin(t * 9)) : 0, 0));
        gus.rotation.set(0, -Math.PI / 2 - 0.45 + 0.15 * Math.sin(t * 2.4), 0); gus.userData.flap(t, ruffle);
      }
    }
    bubRide.position.copy(gzP()).add(new THREE.Vector3(-1, 4.6, 0));
    showPop(bubRide, t, T0(16) + 1.5, T0(17));
  });

  // =====================================================================================
  // CAMERA
  // =====================================================================================
  const dir = withFollow(new Director(camera));
  // S0 hook: fast low flight up the gorge, hugging the rocky bank, sweeping across to the ghost arch
  dir.follow(0, (t, u) => {
    const e = ease.cruise(u), x = lerp(470, 150, e), y = lerp(7, 34, sm((u - 0.35) / 0.65));
    const lk = sm((u - 0.3) / 0.6), lx = lerp(x - 50, 0, lk);
    const zz = zc(x) + lerp(-9, 4, e) + 3 * Math.sin(u * 9);
    return { pos: [x, y, zz], look: [lx, lerp(7, 40, lk), lerp(zc(x - 50) + 22 * Math.sin(u * 5.5 + 0.6), 0, lk)] };
  });
  // S1 the arch pours: orbit downstream
  dir.add({ t0: T0(1), orbit: { center: [10, 0, 0], radius: 150, radius2: 105, height: 74, height2: 50, a0: 0.8, a1: 2.3, lookY: 30 }, push: 0.15, drift: 0 });
  // S2 lake rises (fly in low over the water), S3 tracking along the crest
  dir.add({ t0: T0(2), from: { pos: [-240, 92, 170], look: [-30, 40, 0] }, to: { pos: [-70, 67, 30], look: [0, 57, -10] }, ease: ease.linear, push: 0.2, drift: 0.6 });
  dir.add({ t0: T0(3), from: { pos: [-28, 72, 96], look: [6, 62, 46] }, to: { pos: [-26, 71, -26], look: [6, 63, -50] }, push: 0.08, drift: 0.2 });
  // S4 gates open: sweep across the downstream face
  dir.add({ t0: T0(4), orbit: { center: [16, 40, 0], radius: 96, radius2: 64, height: 18, height2: 10, a0: 0.75, a1: 2.3, lookY: 8 }, ease: ease.linear, push: 0.15, drift: 0 });
  // S5-S6 section: the jet falls, the hole digs in
  dir.add({ t0: T0(5), from: { pos: [-50, 52, DZ + 112], look: [20, 18, DZ - 10] }, to: { pos: [80, -4, DZ + 70], look: [38, -8, DZ - 10] }, ease: ease.linear, push: 0.25, drift: 0.45 });
  // S7 close on the toe
  dir.add({ t0: T0(7), from: { pos: [70, 20, DZ + 56], look: [24, -14, DZ - 8] }, to: { pos: [16, -6, DZ + 36], look: [18, -14, DZ - 8] }, push: 0.18, drift: 0.3 });
  // S8 overtopping (main, downstream side)
  dir.add({ t0: T0(8), from: { pos: [120, 80, -60], look: [6, 54, 0] }, to: { pos: [50, 72, -58], look: [6, 58, -10] }, push: 0.22, drift: 0.6 });
  // S9 loose rock in the hole
  dir.add({ t0: T0(9), from: { pos: [100, 36, DZ + 74], look: [40, -2, DZ - 20] }, to: { pos: [30, 20, DZ + 58], look: [40, 2, DZ - 20] }, push: 0.15, drift: 0.3 });
  // S10-S11 wide: new shape, cofferdam, pumping
  dir.add({ t0: T0(10), from: { pos: [-10, 40, DZ + 112], look: [64, -10, DZ - 10] }, to: { pos: [176, 16, DZ + 84], look: [112, -12, DZ - 10] }, ease: ease.linear, push: 0.22, drift: 0.35 });
  // S12-S13 blasting, then down to the floor: fault + slab
  dir.add({ t0: T0(12), from: { pos: [140, 30, DZ + 100], look: [96, -16, DZ - 10] }, to: { pos: [62, -10, DZ + 50], look: [50, -36, DZ - 16] }, ease: ease.linear, push: 0.2, drift: 0.55 });
  // S14 refill + energy spreads (wide, gliding)
  dir.add({ t0: T0(14), from: { pos: [160, 30, DZ + 112], look: [80, -8, DZ - 10] }, to: { pos: [0, 18, DZ + 84], look: [56, -6, DZ - 10] }, push: 0.25, drift: 0.5 });
  // S15 close on a pier: cracks, hydro-demolition, fresh concrete
  { const p = piers[2], x = faceX(p.z, SLY);
    dir.add({ t0: T0(15), from: { pos: [x + 26, SLY + 8, p.z + 30], look: [x + 1, SLY - 4, p.z + 2] }, to: { pos: [x + 15, SLY - 3, p.z - 16], look: [x + 1, SLY - 4, p.z - 2] }, push: 0.12, drift: 0.2 }); }
  // S16 the gantry crane rolls with Gus aboard (orbiting follow)
  dir.follow(T0(16), (t, u) => {
    const z = gantryZ(t), x = off(z, 1);
    const ang = lerp(1.1, -0.9, u), d = lerp(30, 20, u);
    return { pos: [x + 3 + d * Math.cos(ang), H + 20 - 6 * u, z + d * Math.sin(ang)], look: [x, H + 9, z] };
  });
  // S17 the emergency gate goes down (upstream side)
  { const gx = off(GZS, 1); dir.add({ t0: T0(17), from: { pos: [gx - 50, H + 18, GZS + 40], look: [gx - 2, H + 2, GZS] }, to: { pos: [gx - 24, H + 6, GZS - 6], look: [gx - 2, H - 1, GZS] }, push: 0.1, drift: 0.3 }); }
  // S18 golden reveal
  dir.add({ t0: T0(18), from: { pos: [250, 140, -170], look: [10, 50, 0] }, to: { pos: [104, 92, -40], look: [4, 56, 0] }, ease: ease.inOut, push: 0.05, drift: 0.35 });
  // S19 Gus on the crane, camera glides in (Gus low in frame, below the caption band)
  const gusC = () => new THREE.Vector3(off(GZS, 1) + thick(H) / 2 - 1.2 + 0.5, H + GH + 0.7 + 2.2, GZS - 3);
  dir.follow(T0(19), (t, u) => {
    const g = gusC(), d = lerp(18, 12, ease.cruise(u)), ph = lerp(0.55, -0.25, u);
    return { pos: [g.x - d * Math.cos(ph), g.y + 0.36 * d, g.z - d * Math.sin(ph)], look: [g.x, g.y + 0.2 * d, g.z] };
  });

  // punches
  dir.punch([at(/128/), at(/180/), T0(3), at(/six/i, T0(4)), at(/^90/, T0(5)), at(/^80/, T0(6)), T0(7), T0(8) + 1.6, at(/flings/i, T0(9)), T0(10), at(/^300/, T0(12)), T0(13), T0(15), T0(17) + 2, T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // after camera: sun follows the shot, screen-anchored titles, bubble beside Gus, band guard
  const fwd = new THREE.Vector3(), upv = new THREE.Vector3(), rgt = new THREE.Vector3();
  dir.after(t => {
    camera.getWorldDirection(fwd); upv.setFromMatrixColumn(camera.matrixWorld, 1); rgt.setFromMatrixColumn(camera.matrixWorld, 0);
    const p = camera.position, dio = p.z > 1500;
    const look = p.clone().addScaledVector(fwd, dio ? 80 : 140);
    const tx = Math.round(look.x / 40) * 40, tz = dio ? DZ : Math.round(look.z / 40) * 40;
    sun.target.position.set(tx, 0, tz); sun.position.set(tx + 120 + 120 * golden, 200 - 140 * golden, tz + 140);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), dd = 30;
    const place = (s, ny) => s.position.copy(p).addScaledVector(fwd, dd).addScaledVector(upv, ny * dd * tanH);
    title.visible = inS(t, 18) && t > T0(18) + 0.5; sub.visible = inS(t, 18) && t > T0(18) + 1.0;
    if (title.visible) { place(title, 0.62); pop(title, t, T0(18) + 0.5); }
    if (sub.visible) { place(sub, 0.4); pop(sub, t, T0(18) + 1.0); }
    bubNext.visible = t >= T0(19) + 0.5;
    if (bubNext.visible) {
      const g = gusC(), v = g.clone().sub(p), dist = v.dot(fwd), half = dist * tanH;
      const gy = v.dot(upv) / half, gx = v.dot(rgt) / half;
      const s = 0.11 * 2 * half;
      bubNext.userData.baseScale = new THREE.Vector3(s * bubNext.material.map.image.width / bubNext.material.map.image.height, s, 1);
      bubNext.position.copy(p).addScaledVector(fwd, dist).addScaledVector(rgt, (gx + 0.36) * half).addScaledVector(upv, -0.44 * half);
      pop(bubNext, t, T0(19) + 0.5);
    }
  });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  dir.after(bandGuard(camera, labels.filter(l => l !== bubNext), 0.2));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/128/), at(/180/), T0(3) + 0.9, at(/six/i, T0(4)), at(/^90/, T0(5)), at(/^80/, T0(6)), T0(7) + 1.4, at(/cofferdam/i, T0(11)), at(/^300/, T0(12)), T0(13) + 1.7, T0(15) + 2.8, T0(16) + 1.5, T0(18) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(8) + 0.1, type: 'thud' }, { t: T0(12) + 0.5, type: 'thud' }, { t: T0(12) + 2.0, type: 'thud' }, { t: T0(14) + 2.2, type: 'ding' }, { t: T0(17) + 3.4, type: 'thud' });

  // ---------- self-check: camera never inside rock / dam / water volumes ----------
  {
    const bad = [];
    for (let t = 0; t < END; t += 0.05) {
      dir.apply(t); const p = camera.position;
      if (p.z > 1500) {
        if (p.z < DZ + 3) bad.push(`${t.toFixed(2)} behind cut plane`);
      } else {
        const h = Hm(p.x, p.z); if (p.y < h + 3) bad.push(`${t.toFixed(2)} terrain ${p.y.toFixed(1)}<${h.toFixed(1)}+3 at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
        if (t >= T0(2) && p.x < off(p.z, 1) && h < LAKE + 6 && p.y < (inS(t, 2) ? LAKE + 5 : H + 4)) bad.push(`${t.toFixed(2)} under lake`);
        if (t >= T0(1) && Math.abs(p.z) < hw(H) + 2 && p.y < H + 14 && p.x > off(p.z, 1) - 4 && p.x < off(p.z, 1) + thick(clamp(p.y, 0, H)) + 5) bad.push(`${t.toFixed(2)} near dam`);
      }
    }
    if (bad.length) console.error('CAMERA CHECK:', bad.length, bad.slice(0, 30).join(' | ')); else console.error('camera check ok');
  }
  console.error(`kariba: ${blocks.length} blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

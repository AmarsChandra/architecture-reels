// Kurobe Dam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sets:
//  1. GORGE (main world, 1 unit = 2 m): river along +x (downstream), arch dam crown upstream face at x = 0, lake at -x.
//     Gorge railway on a ledge on the -z wall downstream. Camera always above the analytic terrain Hm (checked below).
//  2. DIORAMA (z ≈ DZ = 2000): a mountain cut along the plane z = DZ. Opaque rock face; the supply tunnel, drain tunnel,
//     power cavern and penstock are open channels in the face. Undug parts are covered by plugs of the same rock face.
//     Camera always at z > DZ (in front of the face).
import {
  H, RW, LAKE, R, hw, thick, off, theta, zc, Hm, DZ, XA, XB, prof, Hd, heightfield, grid, withFollow, bandGuard, speckleTex,
  instBoxes, arrow, makeBlock, rectMesh, polyMesh, colorGroup, matC, truck, drillRig, loco, wagon, excavator, sm,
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

  // =====================================================================================
  // 1. GORGE
  // =====================================================================================
  const ROCKC = [0x8c877e, 0x9a948a, 0x7d786f, 0xa59f93, 0x857f75], FORC = [0x5c8a4a, 0x6b9a52, 0x507d42, 0x628f4c];
  const c1 = new THREE.Color();
  const terrainColor = (c, y, ny, x, z) => {
    const h = hash(Math.round(x * 3) / 3, Math.round(z * 3) / 3);
    const snow = 222 + 14 * Math.sin(x / 31 + z / 23);
    if (y > snow) { c.set(ny > 0.55 ? 0xf2f5f8 : 0xcfd3d8); return; }
    if (y < RW + 1.2) { c.set(h < 0.5 ? 0xb9b2a5 : 0xa8a194); return; }
    const pr = clamp((0.86 - ny) / 0.22) + (y > 200 ? 0.3 : 0);
    if (h < pr) c.set(ROCKC[Math.floor(hash(z, x) * ROCKC.length)]); else c.set(FORC[Math.floor(hash(z * 1.3, x) * FORC.length)]);
  };
  const xsM = grid(460, 6, 940, 20), zsM = (() => { const o = []; for (let z = -820; z < -340; z += 20) o.push(z); for (let z = -340; z < -160; z += 8) o.push(z); for (let z = -160; z < 160; z += 4) o.push(z); for (let z = 160; z < 340; z += 8) o.push(z); for (let z = 340; z <= 820; z += 20) o.push(z); return o; })();
  heightfield(scene, xsM, zsM, Hm, terrainColor);

  // river ribbon
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.3, metalness: 0.1 });
  {
    const pos = [], idx = []; let n = 0;
    for (let x = -940; x <= 940; x += 6) { const z = zc(x); pos.push(x, RW, z - 15, x, RW, z + 15); if (n) { const a = 2 * (n - 1); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; scene.add(m);
  }
  const rF = rng(9);
  const foamN = 520, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.5 }), foamN);
  const foamD = []; for (let n = 0; n < foamN; n++) foamD.push({ x0: rF() * 1880, dz: (rF() - 0.5) * 24, v: 14 + rF() * 18, w: 3 + rF() * 6, d: 0.5 + rF() * 0.9 });
  scene.add(foam);

  // lake: strip whose downstream edge follows the dam's upstream face
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x3f8ab4, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide });
  const NZ = 60, ZW = 230;
  const lakeGeo = new THREE.BufferGeometry(); {
    const pos = new Float32Array((NZ + 1) * 6), nor = new Float32Array((NZ + 1) * 6), idx = [];
    for (let i = 0; i <= NZ; i++) { const z = -ZW + 2 * ZW * i / NZ; pos.set([-940, 0, z, off(z, 1) - 0.3, 0, z], i * 6); nor.set([0, 1, 0, 0, 1, 0], i * 6); if (i < NZ) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    lakeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lakeGeo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); lakeGeo.setIndex(idx);
  }
  const lake = new THREE.Mesh(lakeGeo, lakeMat); lake.receiveShadow = true; scene.add(lake); lake.visible = false;
  const ripN = 260, rip = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshStandardMaterial({ color: 0xe6f6ff, roughness: 0.5 }), ripN); scene.add(rip);
  const ripD = []; for (let n = 0; n < ripN; n++) ripD.push({ x0: rF() * 520, z: (rF() - 0.5) * 200, v: 8 + rF() * 8, w: 3 + rF() * 5 });

  // trees (instanced cones) and boulders
  {
    const rT = rng(21), trees = [], rocks = [];
    const slope = (x, z) => { const e = 2; const dx = (Hm(x + e, z) - Hm(x - e, z)) / (2 * e), dz = (Hm(x, z + e) - Hm(x, z - e)) / (2 * e); return 1 / Math.sqrt(1 + dx * dx + dz * dz); };
    for (let n = 0; n < 9000 && trees.length < 2600; n++) {
      const x = -620 + rT() * 1240, z = -520 + rT() * 1040, y = Hm(x, z), d = Math.abs(z - zc(x));
      if (y < 6 || y > 205 || d < 15) continue;
      if (x < 70 && y < LAKE + 2) continue;
      if (Math.abs(x) < 80 && d < 140 && y < H + 6) continue;          // keep the dam abutments clean
      if (x > 80 && z < zc(x) && d < 52) continue;                     // keep the railway ledge clear
      if (slope(x, z) < 0.66 + rT() * 0.12) continue;
      const s = 0.8 + rT() * 0.9;
      trees.push({ p: [x, y + 2.6 * s, z], s: [s, s, s], r: rT() * 3, c: FORC[Math.floor(rT() * 4)] });
    }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), trees, true, new THREE.ConeGeometry(1.9, 6.5, 6));
    for (let n = 0; n < 6000 && rocks.length < 1100; n++) {
      const x = -600 + rT() * 1200, side = rT() < 0.5 ? -1 : 1, d = 13 + Math.pow(rT(), 1.6) * 60, z = zc(x) + side * d, y = Hm(x, z);
      if (Math.abs(x) < 75) continue;
      if (side < 0 && x > 85 && d > 16 && d < 33) continue;
      if (x < 70 && y < LAKE + 2) { if (rT() < 0.8) continue; }
      const s = 1 + rT() * 3;
      rocks.push({ p: [x, y + s * 0.3, z], s: [s * (0.8 + rT() * 0.6), s * (0.6 + rT() * 0.5), s * (0.8 + rT() * 0.6)], r: rT() * 3, rx: rT(), c: ROCKC[Math.floor(rT() * 5)] });
    }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), rocks, true, new THREE.IcosahedronGeometry(1, 0));
  }

  // ---------------- gorge railway on a ledge (-z wall), x in [90, 560] ----------------
  const TD = 24, TYL = 14;                                   // track offset from river axis, ledge top
  const trackP = x => new THREE.Vector3(x, TYL, zc(x) - TD);
  const trackAng = x => -Math.atan2(zc(x + 1) - zc(x - 1), 2);
  const ledgeMat = matC(0x8f897f);
  for (let x = 94; x < 600; x += 8) { const m = kit.box(scene, [8.8, TYL + 4, 11], 0, [x, -4, zc(x) - TD], { material: ledgeMat }); m.rotation.y = trackAng(x); }
  { const sl = [], rl = []; for (let x = 92; x < 600; x += 1.6) { const p = trackP(x); sl.push({ p: [p.x, TYL + 0.08, p.z], s: [0.3, 0.16, 1.8], r: trackAng(x), c: 0x6d5a48 }); }
    for (let x = 92; x < 600; x += 4) for (const s of [-0.55, 0.55]) { const p = trackP(x + 2); rl.push({ p: [p.x, TYL + 0.25, p.z + s], s: [4.05, 0.14, 0.12], r: trackAng(x + 2), c: 0x5b5f63 }); }
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff }), sl, false); instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.4 }), rl, false); }
  // end-of-line platform with the pile the railway can't handle
  const PX = 116, PZ = zc(116) - 28;
  kit.box(scene, [48, TYL, 24], 0, [PX, 0, PZ], { material: ledgeMat });
  const pile = new THREE.Group(); scene.add(pile);
  const exc = excavator(pile, 1.25); exc.position.set(PX - 6, TYL, PZ - 3); exc.rotation.y = 0.5;
  const bigTrucks = [0, 1].map(n => { const tr = truck(pile, n ? 0xe86a5c : 0xf2b632); tr.scale.setScalar(1.6); tr.position.set(PX + 10 + n * 2, TYL, PZ - 7 + n * 9); tr.rotation.y = 0.2 - n * 0.4; return tr; });
  { const sacks = []; const rS = rng(5);
    for (let l = 0; l < 7; l++) for (let i = 0; i < 9 - l; i++) for (let j = 0; j < 5 - Math.floor(l / 2); j++) sacks.push({ p: [PX + 2 + (i - (8 - l) / 2) * 1.35, TYL + 0.3 + l * 0.6, PZ + 6 + (j - 2) * 0.95], s: [1.25, 0.55, 0.85], r: (rS() - 0.5) * 0.2, c: rS() < 0.5 ? 0xe8e2d4 : 0xd8cfbe });
    instBoxes(pile, new THREE.MeshStandardMaterial({ color: 0xffffff }), sacks); }
  const pileWorkers = kit.crowd(pile, 8, [PX - 18, PZ + 1, PX - 8, PZ + 9], TYL, 4);
  const lblSmall = L('TOO SMALL!', [PX + 4, TYL + 13, PZ + 4], 5, { color: '#ffd23f' });
  // train
  const train = [loco(scene)]; for (let n = 0; n < 6; n++) train.push(wagon(scene));
  const smoke = []; for (let n = 0; n < 8; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 1, transparent: true, opacity: 0.8 })); scene.add(m); smoke.push(m); }
  const locoX = t => 300 - 6 * (t - T0(1));

  // ---------------- the dam: blocks (columns × lifts) ----------------
  const NL = 12, LH = H / NL, BW = 8;
  const concMat = kit.mat(0xe4ddcf, { unique: true });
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
  let taperK = -1;
  const poseBlocks = (k, sx = 1) => {
    if (Math.abs(k - taperK) > 1e-4) { blocks.forEach(b => b.m.userData.taper(k)); taperK = k; }
    blocks.forEach(b => {
      const th = theta(b.zc, k), nx = Math.cos(th), nz = -Math.sin(th), half = b.t * sx / 2;
      b.m.position.set(off(b.zc, k) + nx * half, b.y0 + LH / 2, b.zc + nz * half);
      b.m.rotation.set(0, th, 0); b.m.scale.set(sx, 1, 1);
    });
  };
  poseBlocks(1);
  const crestLim = hw(H) - 2;
  // crest parapets + walkway people
  const crest = new THREE.Group(); scene.add(crest);
  { const rail = matC(0xf4f1ea);
    for (const xo of [0.25, thick(H) - 0.25]) for (let z = -crestLim; z < crestLim; z += 6) { const a = [off(z, 1) + xo, H, z], b = [off(z + 6, 1) + xo, H, z + 6];
      kit.box(crest, [0.35, 0.7, 6.1], 0, [(a[0] + b[0]) / 2, H, z + 3], { material: rail }).rotation.y = theta(z + 3, 1); } }
  const tourists = []; for (let n = 0; n < 26; n++) tourists.push({ p: kit.person(crest, [0, 0, 0], 0.55), z0: -crestLim + ((n * 37) % 200), v: (n % 2 ? 1 : -1) * (0.8 + (n % 4) * 0.25), xo: 1.2 + (n % 3) * 0.7 });
  crest.visible = false;

  // ghost dam for the hook + height bar
  const lbl186 = L('186 m', [6, H + 16, 0], 16, { color: '#ffd23f' });
  const hBar = kit.rod(scene, [-3, 0.5, -40], [-3, H, -40], 0.7, 0, { material: kit.mat(0xffd23f, { unique: true, emissive: 0xffb020, emissiveIntensity: 0.6 }) }); hBar.visible = false;

  // arrows (S12)
  const blueMat = kit.mat(0x2f7fe0, { unique: true, emissive: 0x1050c0, emissiveIntensity: 0.5 });
  const yelMat = kit.mat(0xffc21a, { unique: true, emissive: 0xff9a00, emissiveIntensity: 0.6 });
  const waterArrows = [-84, -56, -28, 0, 28, 56, 84].map((z, n) => ({ g: arrow(scene, [off(z, 1) - 46, LAKE + 2, z], [off(z, 1) - 3, LAKE + 2, z], 1.6, blueMat), n }));
  const thrustArrows = [];
  for (const s of [-1, 1]) for (const [z0, len] of [[22, 36], [58, 38], [92, 30]]) {
    const z = s * z0, x = off(z, 1) + thick(H) / 2, tz = s, tx = Math.abs(z) / R, nrm = Math.hypot(tx, tz);
    thrustArrows.push({ g: arrow(scene, [x, H + 9, z], [x + tx / nrm * len, H + 9, z + tz / nrm * len], 2.6, yelMat), k: z0 / 92 });
  }
  [...waterArrows, ...thrustArrows].forEach(a => (a.g.visible = false));

  // slice labels + dimension rods (S13)
  const SL = 40, SY = 80;                                   // slice lift-out offset
  const lbl40 = L('40 m', [0, 0, 0], 13), lbl8 = L('8 m', [0, 0, 0], 13);
  const dimMat = kit.mat(0xffd23f, { unique: true, emissive: 0xffb020, emissiveIntensity: 0.6 });
  const dimBase = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.5, 0, { material: dimMat }), dimTop = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.5, 0, { material: dimMat });
  dimBase.visible = dimTop.visible = false;

  // cableway for pouring (S14-S15)
  const cw = new THREE.Group(); scene.add(cw); cw.visible = false;
  const cwX = [14, 40], cwH = 30, cwTop = [];
  for (const x of cwX) for (const s of [-1, 1]) {
    const z = s * 150, y = Hm(x, z);
    kit.box(cw, [3, cwH, 3], P.crane, [x, y - 2, z]); kit.box(cw, [6, 2, 6], 0x555b61, [x, y + cwH - 2, z]);
    cwTop.push([x, y + cwH - 1, z]);
  }
  const cables = [kit.rod(cw, cwTop[0], cwTop[1], 0.25, 0x333333), kit.rod(cw, cwTop[2], cwTop[3], 0.25, 0x333333)];
  const buckets = [0, 1, 2, 3].map(n => { const b = kit.box(cw, [3.4, 3, 3.4], 0x6b6f73, [0, 0, 0], { center: true }); const rope = kit.rod(cw, [0, 0, 0], [0, -1, 0], 0.1, 0x333333); return { b, rope, n }; });
  const lblVol = L('1.6 MILLION m³', [24, H + 34, 0], 9, { color: '#ffd23f' });
  const lbl1963 = L('1963', [0, H + 16, 0], 11, { color: '#ffd23f' });

  // spray (S19+)
  const outlets = [-8, 0, 8].map(z => new THREE.Vector3(off(z, 1) + thick(50) + 0.5, 50, z));
  const spN = 1500, spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xf2fbff, roughness: 0.4, emissive: 0x8fc8e8, emissiveIntensity: 0.3, transparent: true, opacity: 0.85 }), spN);
  spray.frustumCulled = false; scene.add(spray);
  const spD = []; const rSp = rng(77); for (let n = 0; n < spN; n++) spD.push({ o: n % 3, ph: rSp(), vx: 18 + rSp() * 16, vy: 2 + rSp() * 7, vz: (rSp() - 0.5) * 8, s: 0.6 + rSp() * 0.9 });
  const mistN = 200, mist = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.32, depthWrite: false }), mistN);
  mist.frustumCulled = false; scene.add(mist);
  const miD = []; for (let n = 0; n < mistN; n++) miD.push({ ph: rSp(), dz: (rSp() - 0.5) * 30, dx: rSp() * 30, up: 3 + rSp() * 5, g: 3 + rSp() * 5 });

  // =====================================================================================
  // 2. DIORAMA (cut mountain)
  // =====================================================================================
  const TR = 5, TY = 5;                                     // supply tunnel radius / axis height (band y in [0, 10])
  const FX0 = -12, FX1 = 12;                                // fault zone band
  const DR = 2.5, DY = -7, DXA = -48, DXB = 30;              // drain tunnel
  const CAV = { x0: 196, x1: 236, y0: 20, y1: 38 };
  const PA = new THREE.Vector2(150, 132), PB = new THREE.Vector2(204, CAV.y1);
  const pu = PB.clone().sub(PA).normalize(), pn = new THREE.Vector2(-pu.y, pu.x), PW = 2.2;
  const atY = (base, y) => { const s = (y - base.y) / pu.y; return base.x + s * pu.x; };
  const pPlus = PA.clone().addScaledVector(pn, PW), pMinus = PA.clone().addScaledVector(pn, -PW);
  const xPlus = atY(pPlus, CAV.y1), xMinus = atY(pMinus, CAV.y1);

  // face texture: x in [-330, 330], y in [-200, 240]
  const texFace = (() => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 2730; const g = c.getContext('2d');
    const X0 = -330, X1 = 330, Y0 = -200, Y1 = 240, sx = c.width / (X1 - X0), sy = c.height / (Y1 - Y0);
    const px = x => (x - X0) * sx, py = y => (Y1 - y) * sy;
    let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#b3a998'; g.fillRect(0, 0, c.width, c.height);
    // gently folded strata
    for (let k = 0; k < 90; k++) {
      const y = Y0 + r() * (Y1 - Y0), h = 1 + r() * 6, a = 4 + r() * 10, f = 40 + r() * 80;
      g.fillStyle = r() < 0.5 ? 'rgba(120,104,86,0.28)' : 'rgba(225,214,196,0.3)';
      g.beginPath(); g.moveTo(px(X0), py(y));
      for (let x = X0; x <= X1; x += 6) g.lineTo(px(x), py(y + a * Math.sin(x / f)));
      for (let x = X1; x >= X0; x -= 6) g.lineTo(px(x), py(y + h + a * Math.sin(x / f)));
      g.fill();
    }
    for (let k = 0; k < 30000; k++) { const x = X0 + r() * (X1 - X0), y = Y0 + r() * (Y1 - Y0), rr = 0.15 + r() * 0.6, q = r();
      g.fillStyle = q < 0.45 ? 'rgba(80,68,56,0.5)' : q < 0.8 ? 'rgba(245,238,226,0.55)' : 'rgba(130,108,86,0.5)'; g.beginPath(); g.ellipse(px(x), py(y), rr * sx, rr * sy * (0.5 + r() * 0.5), r(), 0, Math.PI * 2); g.fill(); }
    // fault zone: crushed, rusty band with cracks
    g.fillStyle = '#8a6448'; g.fillRect(px(FX0), 0, px(FX1) - px(FX0), c.height);
    for (let k = 0; k < 1400; k++) { const x = FX0 + r() * (FX1 - FX0), y = Y0 + r() * (Y1 - Y0), w = 0.6 + r() * 2.6;
      g.fillStyle = ['#6e4c36', '#a37a58', '#5a3e2c', '#b58c66'][Math.floor(r() * 4)]; g.beginPath(); g.moveTo(px(x), py(y)); g.lineTo(px(x + w), py(y + r() * w)); g.lineTo(px(x + w * 0.4), py(y + w)); g.fill(); }
    g.strokeStyle = 'rgba(40,28,20,0.8)'; g.lineWidth = 5;
    for (let k = 0; k < 40; k++) { let x = FX0 + r() * (FX1 - FX0), y = Y0 + r() * (Y1 - Y0); g.beginPath(); g.moveTo(px(x), py(y)); for (let q = 0; q < 6; q++) { x = clamp(x + (r() - 0.5) * 5, FX0 - 2, FX1 + 2); y += 2 + r() * 4; g.lineTo(px(x), py(y)); } g.stroke(); }
    g.strokeStyle = 'rgba(50,36,26,0.9)'; g.lineWidth = 8;
    for (const fx of [FX0, FX1]) { g.beginPath(); let x = fx; g.moveTo(px(x), py(Y1)); for (let y = Y1; y > Y0; y -= 5) { x = fx + (r() - 0.5) * 1.6; g.lineTo(px(x), py(y - 5)); } g.stroke(); }
    const gr = g.createLinearGradient(0, py(30), 0, py(Y0)); gr.addColorStop(0, 'rgba(40,30,22,0)'); gr.addColorStop(1, 'rgba(40,30,22,0.35)'); g.fillStyle = gr; g.fillRect(0, py(30), c.width, c.height - py(30));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / (X1 - X0), 1 / (Y1 - Y0)); t.offset.set(-X0 / (X1 - X0), -Y0 / (Y1 - Y0)); return t;
  })();
  const faceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texFace, roughness: 0.92 });
  const xsD = [...new Set([...grid(330, 3, 900, 20), XA - 1.5, XA - 0.5, XB + 0.5, XB + 1.5, XB + 2.5].map(v => Math.round(v * 10) / 10))].sort((a, b) => a - b);
  const zsD = (() => { const o = []; for (let z = DZ - 640; z < DZ - 120; z += 20) o.push(z); for (let z = DZ - 120; z <= DZ; z += 4) o.push(z); return o; })();
  const dColor = (c, y, ny, x, z) => {
    const h = hash(Math.round(x * 3) / 3, Math.round(z * 3) / 3);
    if (y > 205 + 12 * Math.sin(x / 29 + z / 31)) { c.set(ny > 0.5 ? 0xf2f5f8 : 0xcfd3d8); return; }
    if (y < 0.5 && Math.abs(x) > XB) { c.set(0x9ccf7a); return; }
    const pr = clamp((0.85 - ny) / 0.3);
    c.set(h < pr ? ROCKC[Math.floor(hash(z, x) * 5)] : FORC[Math.floor(hash(z * 1.3, x) * 4)]);
  };
  heightfield(scene, xsD, zsD, (x, z) => (z >= DZ - 0.01 ? prof(x) : Hd(x, z)), dColor);
  {
    const sh = new THREE.Shape();
    sh.moveTo(xsD[0], -200); sh.lineTo(xsD[xsD.length - 1], -200);
    for (let i = xsD.length - 1; i >= 0; i--) sh.lineTo(xsD[i], prof(xsD[i]));
    const tun = new THREE.Path();
    [[XA, 0], [DXA, 0], [DXA, DY - DR], [DXB, DY - DR], [DXB, DY + DR], [DXA + 4, DY + DR], [DXA + 4, 0], [XB, 0], [XB, 2 * TR], [XA, 2 * TR]].forEach(([x, y], i) => (i ? tun.lineTo(x, y) : tun.moveTo(x, y)));
    const cav = new THREE.Path();
    [[CAV.x0, CAV.y0], [CAV.x1, CAV.y0], [CAV.x1, CAV.y1], [xPlus, CAV.y1], [pPlus.x, pPlus.y], [pMinus.x, pMinus.y], [xMinus, CAV.y1], [CAV.x0, CAV.y1]].forEach(([x, y], i) => (i ? cav.lineTo(x, y) : cav.moveTo(x, y)));
    sh.holes.push(tun, cav);
    const face = new THREE.Mesh(new THREE.ShapeGeometry(sh), faceMat); face.position.z = DZ; face.receiveShadow = true; scene.add(face);
  }
  // valley slabs in front of the face beyond the portals
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x9ccf7a, roughness: 0.95 }), slabRock = new THREE.MeshStandardMaterial({ color: 0x9a8f80, roughness: 0.95 });
  for (const s of [-1, 1]) {
    const x0 = XB + 0.5, x1 = 900, m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 200, 340), [slabRock, slabRock, grassMat, slabRock, slabRock, slabRock]);
    m.position.set(s * (x0 + x1) / 2, -100, DZ + 170); m.receiveShadow = true; scene.add(m);
  }
  // camp + road at the west portal, trees on the slabs
  const camp = new THREE.Group(); scene.add(camp);
  { const rC = rng(31);
    for (let n = 0; n < 9; n++) kit.box(camp, [8, 4, 5], [0xd8cfbe, 0xc3c9d0, 0xb4bcc6][n % 3], [XA - 30 - (n % 3) * 14, 0, DZ + 18 + Math.floor(n / 3) * 12]);
    kit.box(camp, [160, 0.15, 7], 0x6b6f73, [XA - 80, 0, DZ + 4]); kit.box(camp, [160, 0.15, 7], 0x6b6f73, [XB + 80, 0, DZ + 4]);
    const tl = []; for (let n = 0; n < 220; n++) { const s = rC() < 0.5 ? -1 : 1, x = s * (XB + 12 + rC() * 300), z = DZ + 12 + rC() * 260; if (s < 0 && x > XA - 75 && z < DZ + 50) continue; const k = 0.7 + rC() * 0.7; tl.push({ p: [x, 2.6 * k, z], s: [k, k, k], r: rC() * 3, c: FORC[Math.floor(rC() * 4)] }); }
    instBoxes(camp, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }), tl, true, new THREE.ConeGeometry(1.9, 6.5, 6));
    kit.crowd(camp, 14, [XA - 60, DZ + 8, XA - 10, DZ + 40], 0, 12);
  }
  // tunnel interiors
  const liningMat = new THREE.MeshStandardMaterial({ color: 0x6f675c, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x2a2018, emissiveIntensity: 0.4 });
  const halfTubeX = (len, r) => { const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true, Math.PI / 2, Math.PI); g.rotateZ(-Math.PI / 2); return g; };
  { const m = new THREE.Mesh(halfTubeX(XB - XA, TR), liningMat); m.position.set((XA + XB) / 2, TY, DZ); m.receiveShadow = true; scene.add(m); }
  kit.box(scene, [XB - XA, 0.6, TR], 0x7d776e, [(XA + XB) / 2, 0, DZ - TR / 2]);
  { const lamps = []; for (let x = XA + 4; x < XB; x += 8) lamps.push({ p: [x, 2 * TR - 1.3, DZ - 2.2], s: [1.4, 0.3, 0.5], c: 0xfff1b0 });
    instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd36b, emissiveIntensity: 1.2 }), lamps, false); }
  { const m = new THREE.Mesh(halfTubeX(DXB - DXA, DR), liningMat); m.position.set((DXA + DXB) / 2, DY, DZ); scene.add(m);
    const cb = kit.box(scene, [4, 0 - (DY + DR) + 0.2, 2], 0, [DXA + 2, DY + DR - 0.1, DZ - 3.2], { material: liningMat }); cb.castShadow = false;
    for (const x of [DXA, DXA + 4]) { const w = kit.box(scene, [0.3, 0 - (DY + DR) + 0.2, 3.4], 0, [x, DY + DR - 0.1, DZ - 1.7], { material: liningMat }); w.castShadow = false; }
    for (const [x, r, y] of [[DXA, DR, DY], [DXB, DR, DY]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 16, Math.PI / 2, Math.PI), liningMat); c.rotation.y = -Math.PI / 2; c.position.set(x, y, DZ); scene.add(c); } }
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(1800, 400), slabRock); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -199, DZ + 200); scene.add(fl); }
  // portals
  for (const [x, dir] of [[XA, 1], [XB, -1]]) colorGroup(scene, [{ s: [1.6, 3.5, 8], p: [x - dir * 0.6, 2 * TR + 1.7, DZ - 3.6], c: 0xcfc9bd }, { s: [1.6, 2 * TR, 1.6], p: [x - dir * 0.6, TR, DZ - 7.2], c: 0xcfc9bd }]);
  // plugs (undug rock, same face texture)
  const plug = rectMesh(scene, faceMat, DZ + 0.03), drainPlug = rectMesh(scene, faceMat, DZ + 0.03), connPlug = rectMesh(scene, faceMat, DZ + 0.03);
  const cavPlug = rectMesh(scene, faceMat, DZ + 0.03);
  const penPlug = polyMesh(scene, faceMat, [[xMinus - 0.6, CAV.y1 - 0.01], [xPlus + 0.6, CAV.y1 - 0.01], [pPlus.x + 0.5, pPlus.y + 0.5], [pMinus.x - 0.5, pMinus.y + 0.5]], DZ + 0.03);
  // grout overlays on the fault band (avoid the holes)
  const groutMat = new THREE.MeshStandardMaterial({ color: 0x8fa6ad, roughness: 0.8, transparent: true, opacity: 0, emissive: 0x2f6f7f, emissiveIntensity: 0.3, depthWrite: false });
  const grout = [[2 * TR, 70], [DY + DR, 0], [-60, DY - DR]].map(([y0, y1]) => { const m = rectMesh(scene, groutMat, DZ + 0.06); m.userData.set(FX0 - 1, FX1 + 1, y0, y1); m.visible = false; return m; });
  // heading kit: drill rig, muck carts, falling chunks, water
  const rig = drillRig(scene); rig.scale.setScalar(0.95);
  const carts = [0, 1, 2].map(() => colorGroup(scene, [{ s: [3.2, 1.6, 2.2], p: [0, 1.3, 0], c: 0x6b5a48 }, { s: [3, 0.5, 2], p: [0, 2.2, 0], c: 0x7d6a55 }]));
  const chunkN = 60, chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: 0x8a6448, flatShading: true }), chunkN); chunks.frustumCulled = false; scene.add(chunks);
  const wN = 420, wjet = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x6fc0f0, emissive: 0x2a8ad0, emissiveIntensity: 0.45, roughness: 0.3 }), wN); wjet.frustumCulled = false; scene.add(wjet);
  const rW = rng(13), wD = []; for (let n = 0; n < wN; n++) wD.push({ ph: rW(), y: 1.5 + rW() * 7, z: -0.8 - rW() * 3.6, v: 14 + rW() * 14, vy: (rW() - 0.3) * 3, s: 0.6 + rW() });
  const waterFloor = kit.box(scene, [1, 0.5, TR - 0.4], 0, [0, 0.5, DZ - TR / 2], { material: kit.mat(0x5fb0e0, { unique: true, emissive: 0x2a7ab0, emissiveIntensity: 0.4, roughness: 0.2 }) });
  const drainWater = kit.box(scene, [1, 0.4, DR], 0, [0, DY - DR + 0.3, DZ - 1.4], { material: kit.mat(0x5fb0e0, { unique: true, emissive: 0x2a7ab0, emissiveIntensity: 0.4, roughness: 0.2 }) });
  const holeMat = kit.mat(0x2a2522, { unique: true, emissive: 0x3a7a8a, emissiveIntensity: 0 });
  const drillHoles = [[6, 9], [9, 3], [13, -2], [7, -4], [12, 12], [16, 6]].map(([dx, y]) => ({ m: kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.32, 0, { material: holeMat }), dx, y }));
  const supplyTrucks = [0xf2b632, 0xe86a5c, 0x4f8fd6, 0xf2b632, 0x6cc3a0].map(c => { const tr = truck(scene, c, 0xb9b2a5); tr.scale.setScalar(0.95); return tr; });
  const lblFault = L('FAULT ZONE', [0, 17, DZ + 1], 3.4, { color: '#ffd23f' });
  const lbl660 = L('660 L/s', [-30, 13.5, DZ + 1], 4.2, { color: '#8fd8ff' });
  const lbl80 = L('80 m', [0, 20, DZ + 1], 5, { color: '#ffd23f' });
  const lbl54 = L('5.4 km', [0, -14, DZ + 1], 9, { color: '#ffd23f' });
  const bracket = new THREE.Group(); scene.add(bracket); bracket.visible = false;
  kit.rod(bracket, [XA, -4, DZ + 0.6], [XB, -4, DZ + 0.6], 0.5, 0, { material: dimMat });
  for (const x of [XA, XB]) kit.rod(bracket, [x, -7, DZ + 0.6], [x, -1, DZ + 0.6], 0.5, 0, { material: dimMat });
  const lblDrain = L('DRAIN TUNNEL', [-10, -16, DZ + 1], 3.2, { color: '#8fd8ff' });
  // power cavern interior
  const cavern = new THREE.Group(); scene.add(cavern);
  { const wall = new THREE.MeshStandardMaterial({ color: 0xd9d4cb, roughness: 0.85, emissive: 0x3a352c, emissiveIntensity: 0.3 });
    const { x0, x1, y0, y1 } = CAV, dep = 16;
    kit.box(cavern, [x1 - x0, y1 - y0, 0.6], 0, [(x0 + x1) / 2, y0, DZ - dep], { material: wall });
    kit.box(cavern, [x1 - x0, 0.6, dep], 0, [(x0 + x1) / 2, y0 - 0.6, DZ - dep / 2], { material: matC(0x9aa0a6) });
    kit.box(cavern, [x1 - x0, 0.6, dep], 0, [(x0 + x1) / 2, y1, DZ - dep / 2], { material: wall });
    for (const x of [x0, x1]) kit.box(cavern, [0.6, y1 - y0, dep], 0, [x, y0, DZ - dep / 2], { material: wall });
    const lam = []; for (let x = x0 + 3; x < x1; x += 6) lam.push({ p: [x, y1 - 0.4, DZ - 8], s: [2.4, 0.3, 0.8], c: 0xfff1b0 });
    instBoxes(cavern, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd36b, emissiveIntensity: 1.2 }), lam, false);
    // penstock pipe along the shaft
    const A3 = [PA.x, PA.y, DZ - 2.5], B3 = [PB.x, PB.y - 2, DZ - 2.5];
    kit.rod(cavern, A3, B3, 1.6, 0, { material: new THREE.MeshStandardMaterial({ color: 0x6b7f8f, metalness: 0.4, roughness: 0.5 }) });
    const shaftBack = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wall); const len = PA.distanceTo(PB); shaftBack.scale.set(PW * 2 + 0.4, len + 2, 1);
    shaftBack.position.set((PA.x + PB.x) / 2, (PA.y + PB.y) / 2, DZ - 4.6); shaftBack.rotation.z = Math.atan2(pu.y, pu.x) - Math.PI / 2; cavern.add(shaftBack);
  }
  const gens = [204, 216, 228].map(x => {
    const g = new THREE.Group(); g.position.set(x, CAV.y0, DZ - 8); cavern.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 3, 16), matC(0x4f8fd6)); base.position.y = 1.5; base.castShadow = true; g.add(base);
    const rotor = new THREE.Group(); rotor.position.y = 3.3; g.add(rotor);
    rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.2, 16), matC(0xf2b632)));
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, 0.8), matC(0xe86a5c)); b.position.y = 0.7; b.rotation.y = k * Math.PI / 4; rotor.add(b); }
    return rotor;
  });
  const craneBeam = kit.box(cavern, [2, 1.2, 15], 0xf2b632, [210, CAV.y1 - 3, DZ - 8]);
  const cavWorkers = kit.crowd(cavern, 7, [CAV.x0 + 3, DZ - 4, CAV.x1 - 3, DZ - 2], CAV.y0, 19);
  const flowN = 40, flow = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0x8fd8ff, emissive: 0x3aa0e0, emissiveIntensity: 0.8 }), flowN); flow.frustumCulled = false; scene.add(flow);
  const lblPower = L('POWER STATION', [216, 52, DZ + 1], 5, { color: '#ffd23f' });
  // Gus perch on the slope right of the cavern
  const GX = 254, GY = prof(254) + 0.2, GZ = DZ - 2.2;
  kit.box(scene, [9, 3, 5], 0, [GX, GY - 3, GZ], { material: matC(0x8c877e) });
  const gus = kit.pigeon(scene, 4.2); gus.visible = false;
  const bubLet = kit.bubble(scene, 'Let me in!', [0, 0, 0], 6); bubLet.visible = false; labels.push(bubLet);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); bubNext.visible = false; labels.push(bubNext);

  // titles (screen-anchored in the after hook)
  const title = kit.label(scene, 'KUROBE DAM', [0, 0, 0], 4.2); title.visible = false;
  const sub = kit.label(scene, 'Toyama · Japan · 1963', [0, 0, 0], 1.9); sub.visible = false;

  // =====================================================================================
  // TIMELINE
  // =====================================================================================
  let golden = 0, lakeY = RW;
  on(t => {
    golden = prog(t, T0(20) - 0.3, 1.6); setGolden(golden);

    // ---- river foam + lake ----
    const lakeOn = (t >= T0(12) && t < T0(13)) || t >= T0(16);
    lakeY = t >= T0(16) ? lerp(RW + 6, LAKE, prog(t, T0(16) + 0.1, D(16) - 0.4, ease.inOut)) : LAKE;
    lake.visible = lakeOn; lake.position.y = lakeY;
    const damOn = t >= T0(10);
    foamD.forEach((f, n) => {
      const x = wrap(f.x0 + f.v * t, -940, 940);
      const hide = (lakeOn && x < off(0, 1) + 2) || (damOn && x > -6 && x < 30);
      _o.position.set(x, RW + 0.06, zc(x) + f.dz); _o.rotation.set(0, -Math.atan2(zc(x + 1) - zc(x - 1), 2), 0); _o.scale.set(hide ? 1e-3 : f.w, 1, hide ? 1e-3 : f.d); _o.updateMatrix(); foam.setMatrixAt(n, _o.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
    ripD.forEach((r, n) => { const x = -10 - wrap(r.x0 + r.v * t, 0, 520), z = zc(x) + r.z; const ok = lakeOn && Math.abs(z - zc(x)) < hw(lakeY) - 6 && x < off(z, 1) - 4;
      _o.position.set(x, lakeY + 0.06, z); _o.rotation.set(0, 0, 0); _o.scale.set(ok ? r.w : 1e-3, 1, ok ? 0.8 : 1e-3); _o.updateMatrix(); rip.setMatrixAt(n, _o.matrix); });
    rip.instanceMatrix.needsUpdate = true;

    // ---- railway ----
    const lx = t < T0(4) ? locoX(t) : locoX(T0(4));
    train.forEach((c, n) => { const x = lx + n * 4.3, p = trackP(x); c.position.set(p.x, TYL + 0.15 + (n === 0 ? 0 : Math.abs(Math.sin(t * 9 + n)) * 0.05), p.z); c.rotation.y = trackAng(x) + Math.PI; });
    smoke.forEach((m, n) => { const a = ((t * 1.6 + n / smoke.length) % 1), p = trackP(lx - 1.5 + a * 3); m.position.set(p.x + a * 4, TYL + 2.8 + a * 5, p.z + a * 1.5); m.scale.setScalar(0.6 + a * 2.2); m.material.opacity = 0.85 * (1 - a); m.visible = t < T0(4); });
    pile.visible = t < T0(4);
    exc.userData.arm.rotation.z = 0.15 * Math.sin(t * 2.2);
    pileWorkers.forEach((p, n) => (p.position.y = TYL + Math.abs(Math.sin(t * 6 + n)) * 0.25));
    showPop(lblSmall, t, at(/track/i, T0(3), T0(3) + 2.2), T0(4));

    // ---- dam ----
    let k = 1, sx = 1, mode = 'none';
    if (t < T0(1)) mode = 'ghost';
    else if (t >= T0(10) && t < T0(14)) { mode = 'built'; k = prog(t, T0(11) + 0.2, D(11) * 0.75, ease.inOut); sx = lerp(3.2, 1, k); }
    else if (t >= T0(14) && t < T0(16)) mode = 'pour';
    else if (t >= T0(16)) mode = 'built';
    poseBlocks(k, sx);
    const rise = t < T0(11) ? prog(t, T0(10) - 0.05, 0.7, ease.out) : 1;
    const pourT0 = T0(14) + 0.25, pourDur = T1(15) - T0(14) - 0.6;
    blocks.forEach(b => {
      b.m.material = mode === 'ghost' ? ghostMat : concMat;
      if (mode === 'none') { b.m.visible = false; return; }
      let sy = 1;
      if (mode === 'ghost') sy = prog(t, 1.7 + b.l * 0.08, 0.5, ease.out);
      else if (mode === 'built' && t < T0(11)) sy = rise;
      else if (mode === 'pour') { const tp = pourT0 + ((b.l + b.stag * 0.9) / (NL + 1)) * pourDur; sy = prog(t, tp, 0.35, ease.out); if (sy > 0 && sy < 1) b.m.material = freshMat; }
      b.m.visible = sy > 0.01; b.m.scale.y = Math.max(0.01, sy);
      b.m.position.y = mode === 'built' && t < T0(11) ? (b.y0 + LH / 2) * sy : b.y0 + LH * sy / 2;
      if (t >= T0(13) && t < T0(14) && (b.c === -1 || b.c === 0)) { const kq = prog(t, T0(13) + 0.1, 1.0, ease.inOut); b.m.position.x += SL * kq; b.m.position.y += SY * kq; }
    });
    crest.visible = t >= T0(16);
    tourists.forEach(tt => { const z = wrap(tt.z0 + tt.v * t * 2, -crestLim + 6, crestLim - 6); tt.p.position.set(off(z, 1) + tt.xo, H, z); tt.p.visible = t >= T0(19); });
    // hook ghost + bar
    showPop(lbl186, t, at(/186/, 0, 1.2), T0(1)); hBar.visible = t < T0(1) && t > 1.5; if (hBar.visible) kit.growRod(hBar, prog(t, 1.5, 1.2, ease.out));

    // arrows
    waterArrows.forEach(a => a.g.userData.setK(t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.2 + a.n * 0.06, 0.6, ease.out) : 0));
    thrustArrows.forEach(a => a.g.userData.setK(t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 1.4 + a.k * 0.9, 0.7, ease.out) : 0));
    // slice labels
    const sOn = t >= T0(13) && t < T0(14), kq = prog(t, T0(13) + 0.1, 1.0, ease.inOut), slide = SL * kq;
    const bx = slide, by = SY * kq, tb = thick(LH / 2), tt8 = thick(H - LH / 2);
    dimBase.visible = dimTop.visible = sOn && slide > SL * 0.9;
    if (dimBase.visible) {
      dimBase.position.set(bx, by + 1.5, 9); dimBase.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); dimBase.scale.set(1, tb, 1);
      dimTop.position.set(bx, by + H + 1.5, 9); dimTop.quaternion.copy(dimBase.quaternion); dimTop.scale.set(1, tt8, 1);
    }
    lbl40.position.set(bx + tb + 18, by + 8, 12); lbl8.position.set(bx + tt8 + 16, by + H - 8, 12);
    showPop(lbl40, t, at(/^40/, T0(13), T0(13) + 1.2), T0(14)); showPop(lbl8, t, at(/eight/i, T0(13), T0(13) + 2.4), T0(14));
    // cableway + buckets
    cw.visible = t >= T0(14) - 0.05 && t < T0(16);
    if (cw.visible) {
      const topY = clamp((t - pourT0) / pourDur) * H;
      buckets.forEach(b => {
        const ci = b.n % 2, cx = cwX[ci], ph = t * (1.1 + b.n * 0.17) + b.n * 1.7;
        const z = Math.sin(ph) * 70, cy = lerp(cwTop[ci * 2][1], cwTop[ci * 2 + 1][1], (z + 150) / 300);
        const by = lerp(cy - 6, Math.max(topY + 8, 10), 0.5 + 0.5 * Math.sin(ph * 1.9));
        b.b.position.set(cx, by, z);
        b.rope.position.set(cx, by + 1.5, z); b.rope.quaternion.identity(); b.rope.scale.set(1, Math.max(0.1, cy - by - 1.5), 1);
      });
    }
    showPop(lblVol, t, at(/^1/, T0(15) + 1.5, T0(15) + 2.5), T0(16));
    showPop(lbl1963, t, at(/1963/, T0(16), T0(16) + 0.8), T0(17));
    // spray
    const spOn = t >= T0(19) + 0.1;
    const st = t - (T0(19) + 0.1), LF = 2.7;
    spD.forEach((p, n) => {
      const age = ((t + p.ph * LF) % LF); let vis = spOn && age < st;
      const o = outlets[p.o], a = age;
      const x = o.x + p.vx * a, y = o.y + p.vy * a - 11 * a * a, z = o.z + p.vz * a;
      if (y < RW) vis = false;
      _o.position.set(x, y, z); _o.rotation.set(0, -Math.atan2(p.vz, p.vx), Math.atan2(p.vy - 22 * a, p.vx)); const sc = vis ? p.s * (0.6 + a * 0.9) : 1e-3; _o.scale.set(sc * 2.6, sc, sc); _o.updateMatrix(); spray.setMatrixAt(n, _o.matrix);
    });
    spray.instanceMatrix.needsUpdate = true;
    miD.forEach((m, n) => {
      const ML = 3.6, age = ((t + m.ph * ML) % ML), vis = spOn && age < st - 1.4;
      const x = 74 + m.dx + 7 * age, y = RW + 2 + m.up * age, z = m.dz * (1 + age * 0.3), s = (m.g + 4 * age) * (1 - Math.pow(age / ML, 3));
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(vis ? Math.max(1e-3, s) : 1e-3); _o.updateMatrix(); mist.setMatrixAt(n, _o.matrix);
    });
    mist.instanceMatrix.needsUpdate = true;

    // ---- diorama: tunnel heading ----
    let hx;
    if (t < T0(4)) hx = XA;
    else if (t < T0(5)) hx = lerp(XA, FX0, prog(t, T0(4) + 0.15, D(4) - 0.2, ease.cruise));
    else if (t < T0(9)) hx = FX0 + 1.5 * prog(t, T0(5), D(5), ease.out);
    else hx = lerp(FX0 + 1.5, XB, prog(t, T0(9) + 0.2, 2.2, ease.inOut));
    plug.userData.set(hx, XB, -0.02, 2 * TR + 0.02);
    const dHead = t < T0(8) ? DXA + 4 : lerp(DXA + 4, DXB, prog(t, T0(8) + 0.1, D(8) * 0.55, ease.out));
    drainPlug.userData.set(dHead, DXB, DY - DR - 0.02, DY + DR + 0.02);
    connPlug.userData.set(DXA, DXA + 4.02, DY + DR - 0.02, 0.02); connPlug.visible = t < T0(8) + 0.1;
    const carve = t < T0(17) ? 0 : prog(t, T0(17) + 0.2, 0.9, ease.inOut);
    cavPlug.userData.set(CAV.x0 - 0.02, CAV.x1 + 0.02, CAV.y0 - 0.02, lerp(CAV.y1 + 0.02, CAV.y0 - 0.02, carve)); cavPlug.visible = carve < 0.99;
    penPlug.visible = t < T0(17) + 0.7;
    // rig + carts follow the heading
    const rigOn = t >= T0(4) && t < T0(9) + 1.2;
    rig.visible = rigOn; rig.position.set(Math.min(hx, XB) - 6.6, 0.6, DZ - 2.6);
    rig.userData.booms.forEach((b, n) => { b.bit.position.x = 3.9 + 0.5 * Math.sin(t * 14 + n * 1.3); b.piv.rotation.z = 0.06 * Math.sin(t * 3 + n); });
    carts.forEach((c, n) => { c.visible = rigOn; c.position.set(rig.position.x - 7 - n * 4 - 8 * (0.5 + 0.5 * Math.sin(t * 1.4)), 0.6, DZ - 2.6); });
    // falling chunks (S5)
    const chOn = t >= T0(5) + 0.4 && t < T0(7);
    for (let n = 0; n < chunkN; n++) {
      const ph = (n * 0.137) % 1, a = ((t * 0.9 + ph) % 1), x = hx - 1 - (n % 7) * 0.9, y = 9.2 - a * a * 9, z = DZ - 0.8 - (n % 5) * 0.8;
      _o.position.set(x, Math.max(0.9, y), z); _o.rotation.set(n, t * 3 + n, 0); _o.scale.setScalar(chOn ? 0.5 + (n % 3) * 0.3 : 1e-3); _o.updateMatrix(); chunks.setMatrixAt(n, _o.matrix);
    }
    chunks.instanceMatrix.needsUpdate = true;
    // water burst (S6) -> drains (S8)
    const wStart = at(/Icy/i, T0(6) - 0.2, T0(6)), wAmt = t < wStart ? 0 : prog(t, wStart, 0.4) * (1 - prog(t, T0(8) + D(8) * 0.45, 1.6));
    wD.forEach((w, n) => {
      const LF2 = 1.3, a = ((t + w.ph * LF2) % LF2), vis = wAmt > (n / wN) && t > wStart;
      const x = hx - 0.6 - w.v * a, y = Math.max(0.9, w.y + w.vy * a - 7 * a * a), z = DZ + w.z;
      _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(vis ? w.s * 1.6 : 1e-3, vis ? w.s : 1e-3, vis ? w.s : 1e-3); _o.updateMatrix(); wjet.setMatrixAt(n, _o.matrix);
    });
    wjet.instanceMatrix.needsUpdate = true;
    const wLen = t < wStart ? 0 : Math.min(hx - XA - 2, 90 * prog(t, wStart, 2.5, ease.out)) * (1 - prog(t, T0(8) + D(8) * 0.4, 1.8));
    waterFloor.visible = wLen > 0.5 && t < T0(9); waterFloor.scale.x = Math.max(0.01, wLen); waterFloor.position.x = hx - wLen / 2;
    const dLen = dHead - DXA; drainWater.visible = t >= T0(8) + 0.6 && t < T0(9) + 1; drainWater.scale.x = Math.max(0.01, dLen * prog(t, T0(8) + 0.6, 1.2)); drainWater.position.x = DXA + drainWater.scale.x / 2;
    drainWater.position.y = DY - DR + 0.3 + 0.05 * Math.sin(t * 8);
    // drill holes + grout (S8)
    drillHoles.forEach((h, n) => { const on8 = t >= T0(8) && t < T0(9) + 0.3; const kk = on8 ? prog(t, T0(8) + 0.2 + n * 0.12, 0.6, ease.out) : 0;
      h.m.position.set(FX0 - 0.5, 5, DZ + 0.15); const v = new THREE.Vector3(h.dx, h.y - 5, 0); h.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); h.m.scale.set(1, Math.max(0.01, v.length() * kk), 1); h.m.visible = kk > 0.01; });
    holeMat.emissiveIntensity = t >= T0(8) ? 1.2 * prog(t, T0(8) + 1.4, 1.0) : 0;
    const gk = t >= T0(8) ? prog(t, T0(8) + 1.4, 1.4) : 0; groutMat.opacity = 0.6 * gk; grout.forEach(m => (m.visible = gk > 0.01 && t < T0(10)));
    // trucks roll through (S9) / wait at the portal (S4-S8)
    supplyTrucks.forEach((tr, n) => {
      let x;
      if (t >= T0(9)) x = -62 - n * 13 + 44 * Math.max(0, t - T0(9) - 0.3);
      else x = XA - 22 - n * 12 + 1.5 * Math.sin(t * 0.8 + n);
      x = Math.min(x, XB + 160); tr.position.set(x, x > XA && x < XB ? 0.6 : 0, x > XA - 4 && x < XB + 4 ? DZ - 2.6 : DZ + 4); tr.rotation.y = 0;
    });
    // labels
    lbl54.visible = bracket.visible = inS(t, 4); if (lbl54.visible) { pop(lbl54, t, at(/^5/, T0(4), T0(4) + 2.5)); lbl54.position.x = hx - 14; }
    showPop(lblFault, t, at(/fault/i, T0(5), T0(5) + 2), T0(6));
    showPop(lbl660, t, at(/660/, T0(6), T0(6) + 1.2), T0(7));
    showPop(lblDrain, t, T0(8) + 0.5, T0(9));
    showPop(lbl80, t, at(/^80/, T0(9), T0(9) + 2.2), T0(10));
    // cavern
    gens.forEach((g, n) => (g.rotation.y = t * (5 + n * 0.4)));
    craneBeam.position.x = 212 + 10 * Math.sin(t * 0.7);
    cavWorkers.forEach((p, n) => (p.position.x = CAV.x0 + 3 + wrap(n * 5 + t * 2.2 * (n % 2 ? 1 : -1), 0, 34)));
    for (let n = 0; n < flowN; n++) { const a = ((t * 0.9 + n / flowN) % 1), p = PA.clone().lerp(PB, a); const vis = t >= T0(17) + 0.6 && t < T0(19);
      _o.position.set(p.x, p.y - 1.5, DZ - 1); _o.rotation.set(0, 0, Math.atan2(pu.y, pu.x)); _o.scale.setScalar(vis ? 1 : 1e-3); _o.updateMatrix(); flow.setMatrixAt(n, _o.matrix); }
    flow.instanceMatrix.needsUpdate = true;
    showPop(lblPower, t, T0(17) + 0.9, T0(18));

    // ---- Gus ----
    gus.visible = false;
    if (inS(t, 18)) {
      gus.visible = true; gus.scale.setScalar(7);
      const kk = prog(t, T0(18) - 0.1, 1.0, ease.out);
      gus.position.set(GX + lerp(30, 0, kk), GY + lerp(26, 0, kk), GZ + lerp(10, 0, kk));
      gus.rotation.set(0, Math.PI, kk > 0.98 ? -0.5 * Math.max(0, Math.sin(t * 11)) : 0);    // faces -x (the cavern), pecks
      gus.userData.flap(t, kk < 0.98);
    }
    showPop(bubLet, t, T0(18) + 1.3, T0(19));
    bubLet.position.set(GX - 5, GY + 11, GZ + 2);
    if (t >= T0(21) - 0.05) {
      gus.visible = true; gus.scale.setScalar(2.4);
      const ruffle = t < T0(21) + 0.7;
      gus.position.set(thick(H) / 2, H + 0.1 + (ruffle ? 0.25 * Math.abs(Math.sin(t * 9)) : 0), 0);
      gus.rotation.set(0, 0.75 + 0.15 * Math.sin(t * 2.4), 0); gus.userData.flap(t, ruffle);
    }
  });

  // =====================================================================================
  // CAMERA
  // =====================================================================================
  const dir = withFollow(new Director(camera));
  const tg = (x, y, dz = 0) => [x, y, zc(x) + dz];
  // S0 hook: fast low flight up the gorge, rising toward the ghost dam
  dir.follow(0, (t, u) => {
    const e = ease.cruise(u), x = lerp(440, 150, e), y = lerp(9, 34, sm((u - 0.35) / 0.65));
    const lk = sm((u - 0.3) / 0.6), lx = lerp(x - 70, 0, lk);
    return { pos: [x, y, zc(x) + 3 * Math.sin(u * 5)], look: [lx, lerp(10, 48, lk), lerp(zc(x - 70), 0, lk)] };
  });
  // S1 railway: alongside the little train
  dir.follow(T0(1), (t, u) => { const x = locoX(t), cx = x + 52 - 46 * ease.cruise(u); return { pos: [cx, 20 - 3 * u, zc(cx) - 9], look: [cx - 14, TYL + 1.5, zc(cx - 14) - TD] }; });
  // S2-S3: from the straining loco forward to the pile at the end of the line
  dir.follow(T0(2), (t, u) => {
    const x0 = locoX(T0(2)) + 10, e = ease.cruise(u), x = lerp(x0, PX + 30, e);
    const lkx = lerp(locoX(t) - 3, PX + 2, sm(u * 1.4));
    return { pos: [x, lerp(19, TYL + 15, e), lerp(zc(x) - 6, PZ + 26, e)], look: [lkx, TYL + lerp(2, 5, e), lerp(zc(lkx) - TD, PZ + 1, sm(u * 1.4))] };
  });
  // S4 diorama: the tunnel grows across the mountain
  const hxAt = t => lerp(XA, FX0, prog(t, T0(4) + 0.15, D(4) - 0.2, ease.cruise));
  dir.follow(T0(4), (t, u) => { const h = hxAt(t); return { pos: [h - 34 + 8 * u, 24 - 6 * u, DZ + 80 - 16 * u], look: [h + 4, 4, DZ] }; });
  // S5-S6 heading close-up
  dir.add({ t0: T0(5), from: { pos: [-92, 24, DZ + 46], look: [-30, 6, DZ] }, to: { pos: [-22, 8, DZ + 22], look: [-12, 5, DZ - 1] }, push: 0.05, drift: 0.25 });
  // S7-S8 drain + grout
  dir.add({ t0: T0(7), from: { pos: [-74, 6, DZ + 68], look: [-14, 0, DZ] }, to: { pos: [-24, -3, DZ + 40], look: [-6, -1, DZ] }, push: 0.05, drift: 0.12 });
  // S9 track the trucks to the far portal
  dir.follow(T0(9), (t, u) => { const tx = -62 + 44 * Math.max(0, t - T0(9) - 0.3); return { pos: [tx - 14 + 6 * u, 11 + 3 * u, DZ + 34 - 4 * u], look: [tx + 12, 4, DZ - 2] }; });
  // S10-S11 fat wall -> thin arch (orbit downstream, high)
  dir.add({ t0: T0(10), orbit: { center: [20, 40, 0], radius: 215, radius2: 165, height: 92, height2: 70, a0: 0.85, a1: 1.75, lookY: 4 }, push: 0, drift: 0 });
  // S12 top-down: arrows
  dir.add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 80, radius2: 36, height: 230, height2: 165, a0: 2.6, a1: 1.1, lookY: 70 }, push: 0, drift: 0 });
  // S13 the slice slides out (side view from downstream +z)
  dir.add({ t0: T0(13), from: { pos: [118, 134, 150], look: [46, 124, 0] }, to: { pos: [36, 148, 146], look: [54, 128, 0] }, fov: 60, push: 0.06, drift: 0.15 });
  // S14-S15 pouring the blocks
  dir.add({ t0: T0(14), orbit: { center: [16, 10, 0], radius: 120, radius2: 170, height: 36, height2: 100, a0: 1.25, a1: 2.1, lookY: 26 }, push: 0, drift: 0 });
  // S16 lake rises (upstream side)
  dir.add({ t0: T0(16), from: { pos: [-195, 140, 104], look: [0, 52, 0] }, to: { pos: [-74, 114, 32], look: [0, 80, 0] }, push: 0.05, drift: 0.45 });
  // S17 power cavern
  dir.add({ t0: T0(17), from: { pos: [150, 78, DZ + 118], look: [200, 52, DZ] }, to: { pos: [212, 36, DZ + 44], look: [216, 29, DZ] }, push: 0.05, drift: 0.12 });
  // S18 Gus pecking
  dir.add({ t0: T0(18), from: { pos: [180, 90, DZ + 84], look: [226, 42, DZ] }, to: { pos: [242, 50, DZ + 60], look: [236, 44, DZ] }, push: 0.06, drift: 0.32 });
  // S19 spray (downstream, low)
  dir.add({ t0: T0(19), from: { pos: [152, 118, 86], look: [52, 30, 0] }, to: { pos: [90, 86, 52], look: [44, 38, 0] }, push: 0.05, drift: 0.45 });
  // S20 golden reveal
  dir.add({ t0: T0(20), from: { pos: [255, 150, 165], look: [10, 78, 0] }, to: { pos: [95, 122, 60], look: [0, 84, 0] }, ease: ease.inOut, push: 0, drift: 0.1 });
  // S21 Gus on the crest, camera glides in (Gus low in frame, below the caption band)
  const gusC = () => new THREE.Vector3(thick(H) / 2 + 0.3, H + 0.1 + 0.85 * 2.4, 0);
  dir.follow(T0(21), (t, u) => {
    const g = gusC(), d = lerp(27, 11.5, ease.cruise(u)), ph = lerp(0.85, 0.25, u);
    return { pos: [g.x + d * Math.cos(ph), g.y + 0.18 * d, g.z + d * Math.sin(ph)], look: [g.x, g.y + 0.205 * d, g.z] };
  });

  // punches
  dir.punch([T0(2), at(/186/), at(/^5/, T0(4)), at(/660/), T0(7), at(/^80/, T0(9)), T0(10), at(/^40/, T0(13)), at(/eight/i, T0(13)), T0(14), at(/^1/, T0(15) + 1.5), at(/1963/), at(/^15/, T0(19)), T0(20) + 0.6]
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
    title.visible = inS(t, 20) && t > T0(20) + 0.5; sub.visible = inS(t, 20) && t > T0(20) + 1.0;
    if (title.visible) { place(title, 0.62); pop(title, t, T0(20) + 0.5); }
    if (sub.visible) { place(sub, 0.4); pop(sub, t, T0(20) + 1.0); }
    // Next? bubble beside Gus's head, kept below the caption band
    bubNext.visible = t >= T0(21) + 0.7;
    if (bubNext.visible) {
      const g = gusC(), dist = g.distanceTo(p), half = dist * tanH;
      const v = g.clone().sub(p); const gy = v.dot(upv) / (v.dot(fwd) * tanH);
      const s = 0.13 * 2 * half;                      // bubble height = 13% of frame
      bubNext.userData.baseScale = new THREE.Vector3(s * bubNext.material.map.image.width / bubNext.material.map.image.height, s, 1);
      const ny = Math.min(gy + 0.02, -0.34) - 0.26 * 0;             // bottom edge of bubble
      bubNext.position.copy(p).addScaledVector(fwd, v.dot(fwd)).addScaledVector(rgt, v.dot(rgt) + 0.17 * 2 * half).addScaledVector(upv, (ny - 0.26) * half);
      pop(bubNext, t, T0(21) + 0.7);
    }
  });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  dir.after(bandGuard(camera, labels.filter(l => l !== bubNext), 0.2));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/186/), at(/^5/, T0(4)), at(/660/), at(/^80/, T0(9)), at(/^40/, T0(13)), at(/1963/), T0(17) + 0.9, T0(18) + 1.3, T0(20) + 0.5].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 0.4, type: 'thud' }, { t: T0(9) + 1.6, type: 'ding' }, { t: T0(14) + 0.3, type: 'thud' }, { t: T0(12) + 1.4, type: 'ding' });

  // ---------- self-check: camera never inside rock / dam / slabs ----------
  {
    const bad = [];
    for (let t = 0; t < END; t += 0.05) {
      dir.apply(t); const p = camera.position;
      if (p.z > 1500) {
        if (p.z < DZ + 2 && p.y < Hd(p.x, p.z) + 2) bad.push(`${t.toFixed(2)} in diorama rock`);
        if (Math.abs(p.x) > XB && p.z > DZ && p.y < 2) bad.push(`${t.toFixed(2)} in slab`);
      } else {
        const lk = (t >= T0(12) && t < T0(13)) || t >= T0(16);
        if (lk && p.x < off(p.z, 1) && Hm(p.x, p.z) < LAKE && p.y < LAKE + 3) bad.push(`${t.toFixed(2)} under lake`);
        const h = Hm(p.x, p.z); if (p.y < h + 3) bad.push(`${t.toFixed(2)} terrain ${p.y.toFixed(1)}<${h.toFixed(1)}+3 at ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
        if (t >= T0(10) && Math.abs(p.z) < hw(H) && p.y < H + 1 && p.x > off(p.z, 1) - 3 && p.x < off(p.z, 1) + thick(Math.max(0, p.y)) * 3.3 + 3) bad.push(`${t.toFixed(2)} near dam`);
      }
    }
    if (bad.length) console.error('CAMERA CHECK:', bad.length, bad.slice(0, 30).join(' | ')); else console.error('camera check ok');
  }
  console.error(`kurobe: ${blocks.length} blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

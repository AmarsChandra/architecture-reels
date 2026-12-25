// Seikan Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Three sets:
//  1. The strait diorama: x runs Honshu (−) -> Hokkaido (+), 12 units per km; vertical 1 unit = 4 m.
//     Cut face is the plane z = 0, ground continues back to z = −300. Sea surface y = 0, stormy waves on top.
//     Main tunnel axis z = ZT, pilot tunnel 8 units below it.
//  2. INT: a full-size (metres) tunnel interior far away at z = IZ: work face, flood, station, dual-gauge track.
//  3. BARS: a floating comparison infographic (Channel vs Seikan) at (BX, BY, BZ).
import { withFollow, bandGuard, liveLabel, colorMesh, vcMat, ferry, speckleTex, bulletCar, freightCar, drillJumbo, signBoard } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 900; scene.fog.far = 2600;

  // =====================================================================================
  // 1. STRAIT DIORAMA
  // =====================================================================================
  const PH = -330, CH = -167, CK = 113, PK = 317;            // portals + coasts (12 units / km)
  const LH = 14, LK = 10, ZT = -14, R = 2.6, RP = 1.7, XM = -25;
  const seabed = x => { const u = clamp((x - CH) / (CK - CH)); return -2 - 33 * Math.pow(Math.sin(Math.PI * u), 0.6) + 1.5 * Math.sin(x / 9) * Math.sin(Math.PI * u); };
  const landTop = x => x < CH
    ? LH + 6 * sm((CH - 20 - x) / 150) + 3 * Math.sin(x / 23) * clamp((CH - x) / 30) * clamp((x - PH - 10) / 30)
    : LK + 5 * sm((x - CK - 20) / 150) + 3 * Math.sin(x / 19) * clamp((x - CK) / 30) * clamp((PK - 10 - x) / 30);
  const top = x => (x < CH || x > CK) ? landTop(x) : seabed(x);
  const GH = landTop(PH - 5), GK = landTop(PK + 5);           // flat ground at the portals
  const yPH = GH + R * 0.7 - 0.25, yPK = GK + R * 0.7 - 0.25, DEEP = -60, XL = -120, XR = 70;
  const ty = x => x <= PH ? yPH : x < XL ? lerp(yPH, DEEP, sm((x - PH) / (XL - PH))) : x <= XR ? DEEP : x < PK ? lerp(DEEP, yPK, sm((x - XR) / (PK - XR))) : yPK;
  const tyP = x => ty(x) - 8;
  const slope = (f, x) => (f(x + 0.5) - f(x - 0.5));
  const floorY = x => ty(x) - R * 0.7 + 0.25;
  // smoothed "just under the seabed" line for the naive tube and the rock layers
  const X0 = -900, X1 = 900, STEP = 2, NS = (X1 - X0) / STEP + 1;
  const aMin = new Float32Array(NS), bAvg = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { const x = X0 + i * STEP; let m = 1e9; for (let d = -16; d <= 16; d += 2) m = Math.min(m, top(x + d)); aMin[i] = m; }
  for (let i = 0; i < NS; i++) { let s = 0, n = 0; for (let d = -5; d <= 5; d++) { const j = i + d; if (j >= 0 && j < NS) { s += aMin[j]; n++; } } bAvg[i] = s / n; }
  const base = x => { const f = (clamp(x, X0, X1) - X0) / STEP, i = Math.min(NS - 2, Math.floor(f)); return lerp(bAvg[i], bAvg[i + 1], f - i); };
  const tyN = x => Math.max(ty(x), base(x) - 6);
  const b1 = x => base(x) - 14 + 3 * Math.sin(x / 37);
  const b2 = x => b1(x) - 26 + 4 * Math.sin(x / 53);

  function profile(x0, x1, bot, topF, step = 4) {
    const sh = new THREE.Shape(), xs = [];
    for (let x = x0; x < x1; x += step) xs.push(x); xs.push(x1);
    sh.moveTo(xs[0], bot(xs[0])); xs.forEach(x => sh.lineTo(x, bot(x)));
    for (let i = xs.length - 1; i >= 0; i--) sh.lineTo(xs[i], topF(xs[i]));
    return sh;
  }
  const topSharp = x => (x < CH + 0.01 ? landTop(Math.min(x, CH - 0.01)) : x > CK - 0.01 ? landTop(Math.max(x, CK + 0.01)) : seabed(x));
  function slab(shape, z0, z1, material) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, steps: 1 });
    g.translate(0, 0, z0);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
  }
  const texTuff = speckleTex({ base: '#cfae82', seed: 3, period: 22, bands: [{ color: '#b8946a', n: 12, h: 9, alpha: 0.6 }],
    specks: [{ color: '#8a6a4a', n: 260, r0: 2, r1: 7, flat: 0.6 }, { color: '#e6cfa8', n: 260, r0: 2, r1: 5 }, { color: '#6d4f38', n: 70, r0: 4, r1: 10, flat: 0.5 }] });
  const texGreen = speckleTex({ base: '#98ad86', seed: 5, period: 20, bands: [{ color: '#7d9470', n: 16, h: 8, alpha: 0.7 }, { color: '#b5c7a2', n: 10, h: 6, alpha: 0.6 }],
    specks: [{ color: '#5e7356', n: 240, r0: 2, r1: 6, flat: 0.5 }, { color: '#d4dfc4', n: 160, r0: 2, r1: 5 }] });
  const texAnd = speckleTex({ base: '#8f8a98', seed: 7, period: 26, bands: [{ color: '#7a7584', n: 14, h: 9, alpha: 0.7 }],
    specks: [{ color: '#c4bfcc', n: 300, r0: 2, r1: 6, flat: 0.6 }, { color: '#5a5664', n: 200, r0: 2, r1: 7 }] });
  const mkMat = (map, o = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.92, transparent: true, opacity: 1, ...o });
  const tuffF = mkMat(texTuff), greenF = mkMat(texGreen), andF = mkMat(texAnd);
  const tuffB = mkMat(texTuff, { transparent: false, color: 0xf0f0f0 }), greenB = mkMat(texGreen, { transparent: false, color: 0xeeeeee }), andB = mkMat(texAnd, { transparent: false, color: 0xeeeeee });
  const shT = profile(X0, X1, b1, x => Math.max(b1(x) + 0.5, topSharp(x)));
  const shG = profile(X0, X1, b2, b1);
  const shA = profile(X0, X1, () => -460, b2);
  const front = new THREE.Group(); scene.add(front);
  front.add(slab(shT, -40, 0, tuffF), slab(shG, -40, 0, greenF), slab(shA, -40, 0, andF));
  scene.add(slab(shT, -300, -40, tuffB), slab(shG, -300, -40, greenB), slab(shA, -300, -40, andB));
  // grass on land
  const texGrass = speckleTex({ base: '#9ccf7a', seed: 11, period: 18, specks: [{ color: '#7fb55e', n: 500, r0: 3, r1: 9 }, { color: '#b9e096', n: 300, r0: 2, r1: 6 }, { color: '#5f9a46', n: 120, r0: 2, r1: 5 }] });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGrass, roughness: 0.95 });
  scene.add(slab(profile(X0, CH, landTop, x => landTop(x) + 0.8, 4), -300, 0, grassMat));
  scene.add(slab(profile(CK, X1, landTop, x => landTop(x) + 0.8, 4), -300, 0, grassMat));
  const gplane = (w, d, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), grassMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * w + x, (uv.getY(i) - 0.5) * d - z); scene.add(m); return m; };
  gplane(1500, 1400, X0 - 750, landTop(X0) + 0.8, -700); gplane(1500, 1400, X1 + 750, landTop(X1) + 0.8, -700);
  gplane(1200, 1400, -1500, landTop(X0) + 0.8, -1000); gplane(1200, 1400, 1500, landTop(X1) + 0.8, -1000);
  gplane(700, 1000, X0 + 350 + 60, landTop(X0) + 0.8, -800); gplane(700, 1000, X1 - 350 + 210, landTop(X1) + 0.8, -800);
  // cut-face sea + back sea
  const texWater = speckleTex({ base: '#5fa7c9', seed: 13, period: 30, specks: [{ color: '#a9d6ea', n: 220, r0: 4, r1: 14, flat: 0.25 }, { color: '#3f87aa', n: 160, r0: 4, r1: 12, flat: 0.25 }] });
  const waterF = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false });
  const waterB = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.9 });
  const shW = profile(CH, CK, seabed, () => 0, 4);
  front.add(slab(shW, -40, 0, waterF)); scene.add(slab(shW, -300, -40, waterB));
  // the sea surface: animated low-poly waves (storm amplitude early on)
  const WVX = CK - CH + 8, WVZ = 900, WSX = 120, WSZ = 300;
  const wavesGeo = new THREE.PlaneGeometry(WVX, WVZ, WSX, WSZ);
  const wavesMat = new THREE.MeshStandardMaterial({ color: 0x5aa5cc, roughness: 0.3, metalness: 0.15, flatShading: true });
  const waves = new THREE.Mesh(wavesGeo, wavesMat); waves.rotation.x = -Math.PI / 2; waves.position.set((CH + CK) / 2, 0.2, -WVZ / 2); waves.receiveShadow = true; scene.add(waves);
  const wPos = wavesGeo.attributes.position, wBase = Float32Array.from(wPos.array);
  // local plane coords: lx -> world x - cx ; ly -> -(world z - cz)
  const wcx = (CH + CK) / 2, wcz = -WVZ / 2;
  const waveH = (x, z, t, A) => A * (0.9 * Math.sin(0.21 * x + 1.6 * t) + 0.65 * Math.sin(0.27 * z - 1.25 * t + 0.04 * x) + 0.4 * Math.sin(0.6 * x + 0.45 * z + 2.7 * t));
  let stormA = 1;
  on(t => {
    const A = stormA;
    for (let i = 0; i < wPos.count; i++) {
      const lx = wBase[i * 3], ly = wBase[i * 3 + 1];
      wPos.array[i * 3 + 2] = waveH(lx + wcx, -ly + wcz, t, A);
    }
    wPos.needsUpdate = true;
    texWater.offset.set(t * 0.006, t * 0.003);
  });
  // fish in the cut-face sea
  const fishN = 160, rF = rng(31);
  const fish = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.8, 0.5), new THREE.MeshStandardMaterial({ color: 0xffa24a, emissive: 0x7a3a00, emissiveIntensity: 0.4 }), fishN);
  const fishD = []; for (let n = 0; n < fishN; n++) fishD.push({ x0: CH + rF() * (CK - CH), f: 0.15 + rF() * 0.7, z: -3 - rF() * 34, v: (rF() < 0.5 ? -1 : 1) * (5 + rF() * 6), ph: rF() * 6 });
  fish.frustumCulled = false; scene.add(fish);
  const _o = new THREE.Object3D();
  on(t => fishD.forEach((d, n) => {
    const x = wrap(d.x0 + d.v * t, CH + 6, CK - 6), y = lerp(seabed(x) + 2, -2.5, d.f) + Math.sin(t * 2 + d.ph) * 0.6;
    _o.position.set(x, y, d.z); _o.rotation.set(0, d.v > 0 ? 0 : Math.PI, Math.sin(t * 9 + d.ph) * 0.2); _o.scale.setScalar(1); _o.updateMatrix(); fish.setMatrixAt(n, _o.matrix);
  }) || (fish.instanceMatrix.needsUpdate = true));

  // ---------------- tunnels ----------------
  class PathCurve extends THREE.Curve {
    constructor(xa, xb, f, z) { super(); this.xa = xa; this.xb = xb; this.f = f; this.z = z; }
    getPoint(u, out = new THREE.Vector3()) { const x = lerp(this.xa, this.xb, u); return out.set(x, this.f(x), this.z); }
  }
  const liningMat = kit.mat(0xe2ddd2, { unique: true }); liningMat.side = THREE.DoubleSide;
  const pilotMat = kit.mat(0xf2c14e, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.25 }); pilotMat.side = THREE.DoubleSide;
  const naiveMat = kit.mat(0xe2ddd2, { unique: true }); naiveMat.side = THREE.DoubleSide;
  const ringMat = kit.mat(0x9a9588, { unique: true }), lightMat = kit.mat(0xfff1b0, { unique: true, emissive: 0xffd36b, emissiveIntensity: 1.4 });
  const floorMat = kit.mat(0x6e6a63, { unique: true });
  const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _t = new THREE.Vector3();
  function tubeSeg(xa, xb, f, z, Rr, mat, { floor = true, step = 3 } = {}) {
    const g = new THREE.Group(); scene.add(g);
    const nSeg = Math.max(4, Math.round(Math.abs(xb - xa) / 2)), RAD = 16;
    const geo = new THREE.TubeGeometry(new PathCurve(xa, xb, f, z), nSeg, Rr, RAD, false);
    const tube = new THREE.Mesh(geo, mat); tube.frustumCulled = false; g.add(tube);
    const dir = Math.sign(xb - xa), xs = []; for (let x = xa; dir * (xb - x) > 0; x += dir * step) xs.push(x);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(Rr - 0.02, 0.14, 4, 18), ringMat, xs.length);
    const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.16, 0.45), lightMat, xs.length);
    const flo = floor ? new THREE.InstancedMesh(new THREE.BoxGeometry(step + 0.1, 0.4, Rr * 1.35), floorMat, xs.length) : null;
    xs.forEach((x, i) => {
      _t.set(1, slope(f, x), 0).normalize(); _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _t);
      ring.setMatrixAt(i, _m4.compose(_p.set(x, f(x), z), _q, _s));
      const qz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan(slope(f, x)));
      lights.setMatrixAt(i, _m4.compose(_p.set(x, f(x) + Rr * 0.86, z), qz, _s));
      if (flo) flo.setMatrixAt(i, _m4.compose(_p.set(x, f(x) - Rr * 0.7, z), qz, _s));
    });
    [ring, lights, flo].filter(Boolean).forEach(m => { m.frustumCulled = false; g.add(m); });
    const seg = { g, xa, xb, set(xr) {
      const k = clamp((xr - xa) / (xb - xa)); g.visible = k > 0.002;
      geo.setDrawRange(0, Math.floor(nSeg * k) * RAD * 6);
      const n = Math.floor(xs.length * k); ring.count = n; lights.count = n; if (flo) flo.count = n;
    } };
    seg.set(xb); return seg;
  }
  const naive = tubeSeg(PH, PK, tyN, ZT, R, naiveMat);
  const mainH = tubeSeg(PH, XM, ty, ZT, R, liningMat), mainK = tubeSeg(PK, XM, ty, ZT, R, liningMat);
  const pilotH = tubeSeg(CH - 30, XM, tyP, ZT, RP, pilotMat, { floor: false, step: 4 }), pilotK = tubeSeg(CK + 30, XM, tyP, ZT, RP, pilotMat, { floor: false, step: 4 });

  // portals + mounds + surface track
  const portal = (x, ground, dirX) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2, 13, 30], 0xcfc9bd, [x, ground, ZT]);
    kit.box(g, [44, 9, 34], 0, [x + dirX * 23, ground, ZT], { material: grassMat });
    kit.box(g, [0.4, 5.4, 5.6], 0x1d2227, [x - dirX * 1.05, ground, ZT]);
    kit.box(g, [2.4, 1.2, 30.4], 0xb8b1a3, [x, ground + 13, ZT]);
    return g;
  };
  portal(PH, GH, 1); portal(PK, GK, -1);
  const surf = [];
  for (const [xa, xb, gy] of [[-1400, PH, GH], [PK, 1400, GK]]) {
    surf.push({ s: [xb - xa, 0.5, 4], p: [(xa + xb) / 2, gy + 0.25, ZT], c: 0x8b8378 });
    for (const dz of [-0.6, 0.6]) surf.push({ s: [xb - xa, 0.18, 0.16], p: [(xa + xb) / 2, gy + 0.6, ZT + dz], c: 0x5b5f63 });
    for (let x = xa + 1; x < xb; x += 1.6) if (Math.abs(x) < 1000) surf.push({ s: [0.4, 0.15, 2.4], p: [x, gy + 0.5, ZT], c: 0x6d5a48 });
    for (let x = xa + 6; x < xb; x += 14) if (Math.abs(x) < 1000) {
      surf.push({ s: [0.35, 6.5, 0.35], p: [x, gy + 3.25, ZT + 2.8], c: 0x8e959c });
      surf.push({ s: [0.25, 0.25, 3.0], p: [x, gy + 6.3, ZT + 1.4], c: 0x8e959c });
    }
    surf.push({ s: [xb - xa, 0.08, 0.08], p: [(xa + xb) / 2, gy + 5.9, ZT], c: 0x333333 });
  }
  colorMesh(scene, surf);
  // towns, trees
  { const g = kit.city(scene, [-880, -290, -400, -40], { seed: 21, minH: 5, maxH: 26, cell: 18, fill: 0.6 }); g.position.y = GH + 0.8; }
  { const g = kit.city(scene, [370, -290, 860, -40], { seed: 23, minH: 6, maxH: 30, cell: 18, fill: 0.6 }); g.position.y = GK + 0.8; }
  const rT = rng(9);
  for (let i = 0; i < 70; i++) { const x = PH + 10 + rT() * (CH - PH - 30), z = -60 + rT() * 56; if (Math.abs(z - ZT) > 5) kit.tree(scene, [x, landTop(x) + 0.8, z], 1.2 + rT()); }
  for (let i = 0; i < 70; i++) { const x = CK + 15 + rT() * (PK - CK - 30), z = -60 + rT() * 56; if (Math.abs(z - ZT) > 5) kit.tree(scene, [x, landTop(x) + 0.8, z], 1.2 + rT()); }
  // lighthouse on the Honshu cape (rotating beam)
  const LHX = CH - 14, LHZ = -84, LHY = landTop(LHX) + 0.8;
  colorMesh(scene, [{ s: [3.2, 14, 3.2], p: [LHX, LHY + 7, LHZ], c: 0xf6f6f2 }, { s: [3.4, 2.2, 3.4], p: [LHX, LHY + 5, LHZ], c: 0xd84a3a }, { s: [3.4, 2.2, 3.4], p: [LHX, LHY + 10, LHZ], c: 0xd84a3a }, { s: [4.2, 0.6, 4.2], p: [LHX, LHY + 14.3, LHZ], c: 0x3a3f47 }]);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); lamp.position.set(LHX, LHY + 15.8, LHZ); scene.add(lamp);
  const beamGeo = new THREE.ConeGeometry(7, 110, 16, 1, true); beamGeo.translate(0, -55, 0); beamGeo.rotateZ(Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.copy(lamp.position); scene.add(beam);
  // ferries
  const F1 = ferry(scene, 0x2f5fa8), F2 = ferry(scene, 0xe86a5c), F3 = ferry(scene, 0x3f7d6e);
  const ferries = [{ g: F1, x0: -150, v: 4.5, z: -150, ph: 0 }, { g: F2, x0: -122, v: 2.0, z: -92, ph: 1.7 }, { g: F3, x0: 60, v: -5, z: -260, ph: 3.1 }];
  const ferryPose = (fr, t) => {
    const x = wrap(fr.x0 + fr.v * t, CH + 30, CK - 30), A = stormA;
    fr.g.position.set(x, waveH(x, fr.z, t, A) * 0.6 - 0.2, fr.z);
    fr.g.rotation.set(0.05 * A * Math.sin(t * 1.3 + fr.ph), fr.v > 0 ? 0 : Math.PI, 0.07 * A * Math.sin(t * 1.7 + fr.ph));
    return x;
  };
  // storm clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0x8792a0, roughness: 1, flatShading: true });
  const clouds = []; const rCl = rng(44);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(18 + rCl() * 16, 0), cloudMat); m.scale.set(2.2, 0.55, 1.4); m.userData = { x0: -400 + rCl() * 800, y: 55 + rCl() * 30, z: -60 - rCl() * 420, v: 4 + rCl() * 4 }; scene.add(m); clouds.push(m); }
  // rain (positioned around the camera after it moves)
  const rainN = 900, rR = rng(5);
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 2.6, 0.07), new THREE.MeshBasicMaterial({ color: 0xe8f0f8, transparent: true, opacity: 0.55, fog: false }), rainN);
  rain.frustumCulled = false; scene.add(rain);
  const rainD = []; for (let n = 0; n < rainN; n++) rainD.push([rR() * 70 - 35, rR() * 40, rR() * 70 - 35, 0.8 + rR() * 0.5]);
  // spray bursts at ferry bows + general spray pool (reused by leaks/drills/flood in the diorama)
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fd8ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
  const sprayN = 260, spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 6, 5), sprayMat, sprayN); spray.frustumCulled = false; scene.add(spray);

  // ---------------- props for the beats ----------------
  // cracks from the seabed down to the naive tube (S3-S4)
  const crackX = [-125, -95, -62, -30, 2, 34, 64, 92];
  const crackL = [], leakSeg = [];
  const rC = rng(77);
  crackX.forEach(x0 => {
    let x = x0, y = seabed(x0) - 0.3; const yEnd = tyN(x0) + R - 0.2;
    for (let k = 0; k < 4; k++) {
      const y2 = lerp(seabed(x0), yEnd, (k + 1) / 4), x2 = x0 + (rC() - 0.5) * 7;
      const len = Math.hypot(x2 - x, y2 - y), ang = Math.atan2(y2 - y, x2 - x);
      crackL.push({ s: [len + 0.5, 0.55, 0.6], p: [(x + x2) / 2, (y + y2) / 2, -6], c: 0xffffff, rz: ang });
      leakSeg.push({ x: (x + x2) / 2, y: (y + y2) / 2, len: len + 0.6, ang, k, x0 });
      x = x2; y = y2;
    }
  });
  const crackMat = vcMat({ transparent: true }); crackMat.emissive = new THREE.Color(0xff7a2b); crackMat.emissiveIntensity = 0; crackMat.color = new THREE.Color(0x4a3a30);
  const cracks = colorMesh(scene, crackL, crackMat); cracks.castShadow = false;
  const leakMat = new THREE.MeshStandardMaterial({ color: 0x3f9be0, emissive: 0x1d6fd0, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 });
  const leaks = leakSeg.map(w => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.0, 1.2), leakMat); m.position.set(w.x, w.y, -6); m.rotation.z = w.ang; m.userData = w; scene.add(m); return m; });
  // faults: slanted dark bands across the cut face
  const faultX = [-150, -88, -20, 40, 100];
  const faultMat = new THREE.MeshStandardMaterial({ color: 0x4a3a30, emissive: 0xff4a1a, emissiveIntensity: 0, transparent: true, opacity: 0.45, depthWrite: false });
  const faults = faultX.map((fx, n) => {
    const y0 = top(fx) - 0.5, y1 = -120, a = 0.22 + (n % 3) * 0.06, len = (y0 - y1) / Math.cos(a);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, len, 0.3), faultMat);
    m.position.set(fx + Math.tan(a) * (y0 - y1) / 2, (y0 + y1) / 2, 0.2); m.rotation.z = a; scene.add(m); return m;
  });
  // dimension bars (S6)
  const XD = -35, dimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dimV = (x, y0, y1, z) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x, y0, z], [x, y1, z], 0.35, 0, { material: dimMat }); kit.rod(g, [x - 2, y0, z], [x + 2, y0, z], 0.35, 0, { material: dimMat }); kit.rod(g, [x - 2, y1, z], [x + 2, y1, z], 0.35, 0, { material: dimMat }); return g; };
  const dim100 = dimV(XD - 7, seabed(XD - 7), ty(XD - 7), 2), dim240 = dimV(XD + 9, 0, ty(XD + 9), 2);
  // pilot drills (S8-S9)
  const drillMat = new THREE.MeshStandardMaterial({ color: 0xffb347, roughness: 0.4, emissive: 0xff7a1a, emissiveIntensity: 0.6 });
  const drills = [0, 1, 2].map(() => kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.5, 0, { material: drillMat }));
  const setRod = (m, A, B) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, Math.max(0.01, len), 1); };
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  const sparks = []; for (let n = 0; n < 18; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), sparkMat); scene.add(m); sparks.push(m); }
  // water-filled cracks ahead (S9-S11), around the main line at x in [-66,-30]
  const wcL = [], rW = rng(88);
  for (let n = 0; n < 14; n++) {
    const cx = -64 + n * 2.6 + rW() * 2, cy = DEEP + (rW() - 0.5) * 16, ang = (rW() - 0.5) * 2.4, len = 4 + rW() * 6;
    wcL.push({ s: [len, 0.45, 0.5], p: [cx, cy, ZT + 4.5], c: 0xffffff, rz: ang });
  }
  const wcMat = vcMat({ transparent: true }); wcMat.color = new THREE.Color(0x2f7fd0); wcMat.emissive = new THREE.Color(0x2f9bff); wcMat.emissiveIntensity = 0.9;
  const wcracks = colorMesh(scene, wcL, wcMat); wcracks.castShadow = false;
  // grout halo + hoses (S10-S11)
  const groutMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 });
  const grout = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 38, 24, 1, true), groutMat); grout.rotation.z = Math.PI / 2; grout.position.set(-49, DEEP, ZT); scene.add(grout);
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x2f2f33 });
  const hoses = [-1, 0, 1].map(() => kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.3, 0, { material: hoseMat }));
  const groutBlobs = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshStandardMaterial({ color: 0xa9adb2, roughness: 0.9 })); scene.add(m); groutBlobs.push(m); }
  // face machines + work lights (S13-S14), breakthrough flash
  const faceH = drillJumbo(scene), faceK = drillJumbo(scene); faceH.scale.setScalar(0.32); faceK.scale.setScalar(0.32);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.55, depthWrite: false });
  const glowH = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 10), glowMat), glowK = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 10), glowMat); scene.add(glowH, glowK);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.9 })); scene.add(flash); flash.visible = false;
  // brackets (S15)
  const dimH = (x1, x2, y, z) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x1, y, z], [x2, y, z], 1.0, 0, { material: dimMat }); kit.rod(g, [x1, y - 5, z], [x1, y + 5, z], 1.0, 0, { material: dimMat }); kit.rod(g, [x2, y - 5, z], [x2, y + 5, z], 1.0, 0, { material: dimMat }); return g; };
  const br54 = dimH(PH, PK, 82, 4), br23 = dimH(CH, CK, 22, 4);
  // undersea stations (S17): lit caverns + inclined escape shafts + blinking exit signs
  const XS1 = -140, XS2 = 86;
  const stShell = new THREE.MeshStandardMaterial({ color: 0xf4efe4, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const stations = [XS1, XS2].map((xs, n) => {
    const g = new THREE.Group(); scene.add(g); g.position.set(xs, ty(xs), ZT); g.rotation.z = Math.atan(slope(ty, xs));
    const sh = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 13), stShell); sh.position.y = 1.4; g.add(sh);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(sh.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })); e.position.copy(sh.position); g.add(e);
    colorMesh(g, [{ s: [30, 1.0, 3.4], p: [0, -1.4, 4.2], c: 0xd9d4cb }, { s: [30, 0.2, 0.4], p: [0, -0.85, 2.6], c: 0xf2c14e }, { s: [30, 1.0, 3.4], p: [0, -1.4, -4.2], c: 0xd9d4cb }]);
    const lamps = []; for (let k = 0; k < 6; k++) { const m = kit.box(g, [3, 0.3, 0.7], 0, [-12.5 + k * 5, 4.8, 4.2], { material: lightMat }); lamps.push(m); }
    const signs = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.3), new THREE.MeshStandardMaterial({ color: 0x1fd16b, emissive: 0x1fd16b, emissiveIntensity: 1 })); m.position.set(-10 + k * 10, 3.2, 6.6); g.add(m); signs.push(m); }
    const ppl = []; for (let k = 0; k < 6; k++) ppl.push(kit.person(g, [-12 + k * 5, -0.9, 4.2], 0.9));
    // inclined escape shaft to the nearest shore
    const sx = n === 0 ? CH - 34 : CK + 34;
    const shaft = kit.rod(scene, [xs + (n === 0 ? -14 : 14), ty(xs) + 2, ZT - 3], [sx, landTop(sx) + 1, ZT - 3], 1.3, 0, { material: kit.mat(0xb9b3a7) });
    const hut = kit.box(scene, [6, 5, 6], 0xe8e4da, [sx, landTop(sx) + 0.5, ZT - 3]);
    return { g, signs, ppl, shaft, hut };
  });
  // diorama trains (bullet, 4 cars at 1/4 scale)
  const mkBullet = (parent, n, sc) => { const cars = []; for (let i = 0; i < n; i++) { const c = bulletCar(parent, { front: i === 0, back: i === n - 1 }); c.scale.setScalar(sc); cars.push(c); } return cars; };
  const trainD = mkBullet(scene, 4, 0.25), CARD = 25.2 * 0.25;
  function poseTrain(cars, headX, dir, f, z, gap) {
    cars.forEach((c, i) => {
      const x = headX - dir * (i * gap + gap / 2);
      c.visible = true; c.position.set(x, f(x), z);
      c.rotation.set(0, dir > 0 ? 0 : Math.PI, dir * Math.atan(slope(f, x)));
    });
  }
  const hideTrain = cars => cars.forEach(c => (c.visible = false));
  // Gus (diorama scale for the finale; INT scale set per shot)
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const ticket = colorMesh(gus, [{ s: [0.42, 0.05, 0.28], p: [1.12, 1.12, 0], c: 0xffffff }, { s: [0.43, 0.06, 0.08], p: [1.12, 1.125, 0.06], c: 0xff8a2b }]);
  ticket.castShadow = false;

  // =====================================================================================
  // 2. INT: full-size tunnel interior (metres), far away at z = IZ
  // =====================================================================================
  const IZ = 2600, IR = 5.5, IAY = 3.0, IXA = -230, IXB = 170, FACE = 60;
  const int = new THREE.Group(); int.position.set(0, 0, IZ); scene.add(int);
  const texLin = speckleTex({ base: '#dcd6ca', seed: 17, period: 6, bands: [{ color: '#c9c2b4', n: 8, h: 14, alpha: 0.6 }], specks: [{ color: '#b3ab9c', n: 220, r0: 2, r1: 6 }, { color: '#efe9dd', n: 160, r0: 2, r1: 5 }] });
  texLin.repeat.set(30, 3);
  const linM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texLin, roughness: 0.9, side: THREE.DoubleSide });
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(IR, IR, IXB - IXA, 28, 1, true), linM); c.rotation.z = Math.PI / 2; c.position.set((IXA + IXB) / 2, IAY, 0); c.receiveShadow = true; int.add(c);
    for (const x of [IXA, IXB]) { const d = new THREE.Mesh(new THREE.CircleGeometry(IR, 28), kit.mat(0x6b6258)); d.rotation.y = Math.PI / 2; d.position.set(x, IAY, 0); int.add(d); } }
  const IW = 2 * Math.sqrt(IR * IR - IAY * IAY);
  kit.box(int, [IXB - IXA, 0.4, IW], 0x9a9488, [(IXA + IXB) / 2, -0.4, 0]);
  const iRings = [], iLights = [];
  { const xs = []; for (let x = IXA + 1; x < IXB; x += 2.5) xs.push(x);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(IR - 0.05, 0.12, 4, 28), kit.mat(0xb8b1a3), xs.length);
    xs.forEach((x, i) => ring.setMatrixAt(i, _m4.compose(_p.set(x, IAY, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), _s)));
    int.add(ring); iRings.push(ring);
    const xl = []; for (let x = IXA + 3; x < IXB; x += 6) xl.push(x);
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.18, 0.5), lightMat, xl.length * 2);
    xl.forEach((x, i) => { lm.setMatrixAt(2 * i, _m4.compose(_p.set(x, IAY + 4.4, 3.0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.6), _s)); lm.setMatrixAt(2 * i + 1, _m4.compose(_p.set(x, IAY + 4.4, -3.0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.6), _s)); });
    int.add(lm); iLights.push(lm); }
  colorMesh(int, [{ s: [IXB - IXA, 0.35, 0.5], p: [(IXA + IXB) / 2, 5.2, 4.7], c: 0xe86a5c }, { s: [IXB - IXA, 0.35, 0.5], p: [(IXA + IXB) / 2, 5.2, -4.7], c: 0x8e959c }, { s: [IXB - IXA, 0.2, 0.3], p: [(IXA + IXB) / 2, 4.4, -4.9], c: 0x3a3f47 }]);
  // rails: shared rail, narrow-gauge rail, standard-gauge rail (dual gauge) + sleepers
  const ZS0 = -0.7175, ZN1 = ZS0 + 1.067, ZS1 = 0.7175, ZNC = (ZS0 + ZN1) / 2;
  const railShared = new THREE.MeshStandardMaterial({ color: 0x8e959c, metalness: 0.6, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0 });
  const railStd = new THREE.MeshStandardMaterial({ color: 0x8e959c, metalness: 0.6, roughness: 0.35, emissive: 0x2fd18b, emissiveIntensity: 0 });
  const railNar = new THREE.MeshStandardMaterial({ color: 0x8e959c, metalness: 0.6, roughness: 0.35, emissive: 0xff8a2b, emissiveIntensity: 0 });
  const rl = (z, m) => { const r = new THREE.Mesh(new THREE.BoxGeometry(IXB - IXA, 0.17, 0.09), m); r.position.set((IXA + IXB) / 2, 0.29, z); int.add(r); return r; };
  rl(ZS0, railShared); const rN = rl(ZN1, railNar), rS = rl(ZS1, railStd);
  { const xs = []; for (let x = IXA + 0.5; x < IXB; x += 0.7) xs.push(x);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.16, 2.4), kit.mat(0x7a6a58), xs.length);
    xs.forEach((x, i) => sl.setMatrixAt(i, _m4.compose(_p.set(x, 0.12, 0), new THREE.Quaternion(), _s))); int.add(sl); }
  // --- work face set ---
  const work = new THREE.Group(); int.add(work);
  const texFace = speckleTex({ base: '#93a07f', seed: 19, period: 4, bands: [{ color: '#7d8c6c', n: 10, h: 18, alpha: 0.6 }], specks: [{ color: '#5d6a50', n: 300, r0: 3, r1: 9 }, { color: '#c6cfb3', n: 200, r0: 2, r1: 6 }] });
  texFace.repeat.set(0.25, 0.25);
  const faceDisk = new THREE.Mesh(new THREE.CircleGeometry(IR + 0.05, 28), new THREE.MeshStandardMaterial({ map: texFace, roughness: 0.95 }));
  faceDisk.rotation.y = -Math.PI / 2; faceDisk.position.set(FACE, IAY, 0); work.add(faceDisk);
  const faceCrM = new THREE.MeshStandardMaterial({ color: 0x2f7fd0, emissive: 0x2f9bff, emissiveIntensity: 0 });
  const faceCr = []; const rFc = rng(12);
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6 + rFc() * 2.4, 0.16), faceCrM); m.position.set(FACE - 0.08, IAY + (rFc() - 0.5) * 6, (rFc() - 0.5) * 7.5); m.rotation.x = (rFc() - 0.5) * 2.2; work.add(m); faceCr.push(m); }
  const jumbo = drillJumbo(work); jumbo.position.set(FACE - 12.6, 0, 0);
  const workers = []; for (let k = 0; k < 6; k++) { const p = kit.person(work, [FACE - 6 - k * 3.2, 0, (k % 2 ? 1 : -1) * (2.4 + (k % 3) * 0.4)], 1); kit.box(p, [0.5, 0.28, 0.5], 0xff8a2b, [0, 1.66, 0]); kit.box(p, [0.5, 0.25, 0.46], 0xf2c14e, [0, 0.95, 0]); workers.push(p); }
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 120, 12), kit.mat(0xf2c14e)); duct.rotation.z = Math.PI / 2; duct.position.set(FACE - 64, 7.2, -2.6); work.add(duct);
  const muck = []; for (let k = 0; k < 5; k++) muck.push(colorMesh(work, [{ s: [3.2, 1.4, 1.5], p: [0, 1.1, ZNC], c: 0x5b6470 }, { s: [3.0, 0.5, 1.3], p: [0, 2.0, ZNC], c: 0x7a6a58 }]));
  const beamsM = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const lampBeams = [-1, 1].map(s => { const gg = new THREE.ConeGeometry(1.6, 12, 12, 1, true); gg.translate(0, -6, 0); gg.rotateZ(Math.PI / 2); const m = new THREE.Mesh(gg, beamsM); m.position.set(FACE - 9, 2.3 * 0.32 / 0.32, s * 1.2); work.add(m); return m; });
  const beacons = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa400 })); m.position.set(FACE - 8 - k * 9, 5.4, k % 2 ? 4.6 : -4.6); work.add(m); beacons.push(m); }
  const pump = colorMesh(work, [{ s: [2.2, 1.4, 1.4], p: [FACE - 22, 0.7, 3.2], c: 0x4f8fd6 }, { s: [0.8, 0.6, 0.8], p: [FACE - 22, 1.7, 3.2], c: 0x2a2d31 }]);
  const pumpHose = kit.rod(work, [FACE - 22, 1.2, 3.2], [FACE - 70, 1.2, 3.8], 0.18, 0x2a2d31);
  // flood: water sheet, jets, debris
  const texFl = speckleTex({ base: '#4f9fd0', seed: 23, period: 5, specks: [{ color: '#bfe6f8', n: 240, r0: 4, r1: 12, flat: 0.25 }, { color: '#2f7fb0', n: 140, r0: 4, r1: 10, flat: 0.3 }] });
  texFl.repeat.set(0.3, 0.3);
  const floodSheet = new THREE.Mesh(new THREE.PlaneGeometry(140, IW + 0.6), new THREE.MeshStandardMaterial({ map: texFl, transparent: true, opacity: 0.85, roughness: 0.2, metalness: 0.1, emissive: 0x0e3d66, emissiveIntensity: 0.3 }));
  floodSheet.rotation.x = -Math.PI / 2; floodSheet.position.set(FACE - 70, 0.2, 0); work.add(floodSheet);
  const jetN = 420, jets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 4), sprayMat, jetN); jets.frustumCulled = false; work.add(jets);
  const jetSrc = []; for (let n = 0; n < 6; n++) jetSrc.push([FACE - 0.2, IAY + (rFc() - 0.3) * 5, (rFc() - 0.5) * 7]);
  const jetR = []; for (let n = 0; n < jetN; n++) jetR.push([rFc(), rFc(), rFc(), rFc()]);
  const debrisM = kit.mat(0x6f6a62);
  const debris = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + rFc() * 0.3, 0), debrisM); m.castShadow = true; m.userData.r = [rFc(), rFc(), rFc()]; work.add(m); debris.push(m); }
  // --- station set ---
  const stn = new THREE.Group(); int.add(stn);
  const PZ0 = 1.9, PZ1 = 4.9, PY = 1.1, SX0 = -120, SX1 = -20;
  colorMesh(stn, [
    { s: [SX1 - SX0, PY, PZ1 - PZ0], p: [(SX0 + SX1) / 2, PY / 2, (PZ0 + PZ1) / 2], c: 0xd9d4cb },
    { s: [SX1 - SX0, 0.04, 0.35], p: [(SX0 + SX1) / 2, PY + 0.02, PZ0 + 0.3], c: 0xf2c14e },
    ...[-100, -80, -60, -40].map(x => ({ s: [3.2, 0.5, 0.7], p: [x + 4, PY + 0.45, PZ1 - 0.7], c: 0x4f8fd6 })),
    ...[-100, -80, -60, -40].map(x => ({ s: [0.3, 1.2, 0.3], p: [x + 4, PY + 0.6, PZ1 - 0.7], c: 0x6b6f73 })),
  ]);
  signBoard(stn, 'TAPPI-KAITEI', [-56, 4.1, 4.4], 5.2, { ry: Math.PI });
  signBoard(stn, 'TAPPI-KAITEI', [-86, 4.1, 4.4], 5.2, { ry: Math.PI });
  const exitSigns = [-110, -72, -32].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.12), new THREE.MeshStandardMaterial({ color: 0x1fd16b, emissive: 0x1fd16b, emissiveIntensity: 1 })); m.position.set(x, 4.9, 4.2); m.rotation.x = -0.3; stn.add(m); return m; });
  // INT trains: bullet (4 cars + noses) and freight (loco + 5 wagons)
  const trainI = mkBullet(int, 4, 1), CARI = 25.2;
  const freight = [freightCar(int, { loco: true })]; for (let k = 0; k < 5; k++) freight.push(freightCar(int, { seed: 3 + k * 7 }));
  const CARF = 20.4;
  const flat0 = () => 0;
  const poseI = (cars, headX, dir, z, gap) => cars.forEach((c, i) => { const x = headX - dir * (i * gap + gap / 2); c.visible = true; c.position.set(x, 0.38, z); c.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); });

  // =====================================================================================
  // 3. BARS: Channel vs Seikan infographic (4 units per km)
  // =====================================================================================
  const BX = 1500, BY = 60, BZ = 2600;
  const bars = new THREE.Group(); bars.position.set(BX, BY, BZ); scene.add(bars);
  const barWaterM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.3, emissive: 0x1d5fb0, emissiveIntensity: 0.15 });
  const barLandM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGrass, roughness: 0.9 });
  const barRingM = kit.mat(0xf4f1ea);
  const BL = -112;
  function bar(y, parts) {     // parts: [[lenKm, 'sea'|'land'], ...]
    const g = new THREE.Group(); bars.add(g); let x = BL; const segs = [];
    for (const [km, kind] of parts) {
      const L = km * 4, m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, L, 20), kind === 'sea' ? barWaterM.clone() : barLandM);
      m.rotation.z = Math.PI / 2; m.position.set(x + L / 2, y, 0); g.add(m); segs.push({ m, kind, x0: x, x1: x + L });
      x += L;
    }
    for (let xx = BL + 2; xx < x - 1; xx += 4) { const r = new THREE.Mesh(new THREE.TorusGeometry(4.05, 0.28, 4, 20), barRingM); r.rotation.y = Math.PI / 2; r.position.set(xx, y, 0); g.add(r); }
    return { g, segs, x1: x, y };
  }
  const barCh = bar(26, [[6.35, 'land'], [37.9, 'sea'], [6.2, 'land']]);          // 50.45 km total (land split approx.)
  const barSe = bar(-26, [[13.55, 'land'], [23.3, 'sea'], [17.0, 'land']]);       // 53.85 km total
  const trainB1 = mkBullet(bars, 3, 0.45), trainB2 = mkBullet(bars, 3, 0.45);
  const bClouds = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(10 + (n % 4) * 4, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true })); m.scale.set(2, 0.6, 1.2); m.userData = { x0: -360 + n * 30, y: (n % 3 - 1) * 62 + (n % 2) * 14, z: -70 - (n % 5) * 25 }; bars.add(m); bClouds.push(m); }
  const glowSe = new THREE.Mesh(new THREE.BoxGeometry(53.85 * 4 + 4, 11, 11), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.0, depthWrite: false })); glowSe.position.set(BL + 53.85 * 2, -26, 0); bars.add(glowSe);

  // =====================================================================================
  // labels + bubbles
  // =====================================================================================
  const lbl1954 = kit.label(scene, '1954', [0, 0, 0], 9);
  const lblLeak = kit.label(scene, 'LEAKS!', [-20, 16, 0], 0.85, { color: '#ffe14a' });
  const lbl100 = kit.label(scene, '100 m', [0, 0, 0], 5.5);
  const lbl240 = kit.label(scene, '240 m', [0, 0, 0], 5.5, { color: '#ffe14a' });
  const lblQ = kit.label(int, '?', [FACE - 1, 7.0, 0], 2.4, { color: '#ffe14a' });
  const lblPilot = kit.label(scene, 'PILOT TUNNEL', [0, 0, 0], 4.2, { color: '#ffd24a' });
  const lblGrout = kit.label(scene, 'GROUT', [-49, DEEP + 15, ZT + 6], 6);
  const lbl2mo = kit.label(int, '2 MONTHS', [FACE - 3, 6.6, 0], 1.3, { color: '#ffe14a' });
  const lblYear = liveLabel(scene, [0, 0, 0], 1.0, { maxChars: 4 });
  const lbl54 = kit.label(scene, '54 km', [(PH + PK) / 2, 108, 4], 36);
  const lbl23 = kit.label(scene, '23 km under sea', [(CH + CK) / 2, 42, 4], 26, { color: '#bfe6ff' });
  const lblCh = kit.label(bars, 'CHANNEL · 38 km under sea', [-4, 40, 0], 9);
  const lblSe = kit.label(bars, 'SEIKAN · longest end to end', [-4, -40, 0], 9, { color: '#ffe14a' });
  const lblT = kit.label(scene, 'TAPPI-KAITEI', [XS1, ty(XS1) + 13, ZT + 6], 5.5);
  const lblY = kit.label(scene, 'YOSHIOKA-KAITEI', [XS2, ty(XS2) + 13, ZT + 6], 5.5);
  const lblDual = kit.label(scene, 'DUAL GAUGE', [0, 0, 0], 0.7);
  const title = kit.label(scene, 'SEIKAN TUNNEL', [0, 0, 0], 0.9);
  const sub = kit.label(scene, 'Honshu – Hokkaido · 1988', [0, 0, 0], 0.48);
  const gusBubble = kit.bubble(scene, 'Any minute now…', [0, 0, 0], 0.75);
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2);
  const allLabels = [lbl1954, lblLeak, lbl100, lbl240, lblQ, lblPilot, lblGrout, lbl2mo, lblYear, lbl54, lbl23, lblCh, lblSe, lblT, lblY, lblDual, title, sub, gusBubble, nextBubble];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const intShot = t => inS(t, 7) || inS(t, 12) || inS(t, 18, 19);

  // timing anchors
  const t1954 = at(/1954/, T0(1), T0(1) + 3.5);
  const t100 = at(/^100/, T0(6), T0(6) + 1.2), t240 = at(/^240/, T0(6), T0(6) + 3.2);
  const t1971 = at(/1971/, T0(14), T0(14) + 1.8), tTouch = at(/1985/, T0(14), T0(14) + 3.6);
  const t54 = at(/^54/, T0(15), T0(15) + 2.4), t23 = at(/^23/, T0(15), T0(15) + 3.8);
  const t38 = at(/^38/, T0(16), T0(16) + 2.5), tLonger = at(/^seikan/i, T0(16) + 2, T0(16) + 4.5);
  const t2016 = at(/2016/, T0(19), T0(19) + 3);
  const tTwo = at(/^two$/i, T0(12), T0(12) + 2.6);
  const driveP = t => { const u = clamp((t - (T0(13) + 0.2)) / (tTouch - (T0(13) + 0.2))); return 1 - Math.pow(1 - u, 1.8); };
  const pilotX = t => inS(t, 8) ? lerp(-175, -78, prog(t, T0(8), D(8), ease.out)) : -78;
  const mainX = t => inS(t, 8, 9) ? -150 : inS(t, 10, 11) ? lerp(-80, -44, prog(t, T0(11) + D(11) * 0.45, D(11) * 0.55, ease.inOut)) : XM;
  const trainX = t => lerp(PH - 30, PK + 40, prog(t, T0(15), D(15) + 0.2, ease.linear));
  const stX = t => lerp(XS1, XS2, sm(prog(t, T0(17) + 1.5, 1.4)));
  const stormDay = new THREE.Color(0x5aa5cc), stormSea = new THREE.Color(0x4a7f9a);
  const dayHor = new THREE.Color(P.skyHorizon);
  const stormTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#7f8c9b'); gr.addColorStop(0.55, '#b4bec8'); gr.addColorStop(1, '#b4bec8'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  let dayTex = null;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    const storm = t < T0(2);
    stormA = storm ? 2.2 : 1;
    if (storm) { if (scene.background !== stormTex) { dayTex = scene.background; scene.background = stormTex; } scene.fog.color.set(0xb4bec8); }
    else if (scene.background === stormTex) { scene.background = dayTex; scene.fog.color.copy(dayHor); }
    wavesMat.color.copy(storm ? stormSea : stormDay);
    cloudMat.color.set(storm ? 0x7d8794 : 0xf4f6f8);
    clouds.forEach(c => { const u = c.userData; c.position.set(wrap(u.x0 + u.v * t, -500, 500), u.y, u.z); c.visible = storm || t >= T0(20); });

    // x-ray of the cut face during underground beats
    const xr = (t >= T0(2) && !storm && !inS(t, 21)) ? 1 : 0;
    tuffF.opacity = lerp(1, 0.2, xr); greenF.opacity = lerp(1, 0.3, xr); andF.opacity = lerp(1, 0.38, xr); waterF.opacity = lerp(0.72, 0.32, xr);
    [tuffF, greenF, andF].forEach(m => (m.depthWrite = xr < 0.5));
    const lin = (inS(t, 15) || inS(t, 17) || inS(t, 20)) ? 0.4 : 1;
    [liningMat, naiveMat].forEach(m => { m.opacity = lin; m.transparent = lin < 1; m.depthWrite = lin >= 1; });
    focusSun(intShot(t) ? 0 : inS(t, 16) ? BX : storm ? -100 : inS(t, 21) ? PH : 0, intShot(t) ? IZ : inS(t, 16) ? BZ : storm ? -120 : -40);
    beam.rotation.y = t * 1.6; beam.visible = storm || t >= T0(20);

    // ferries
    ferries.forEach(fr => ferryPose(fr, t));
    // ferry bow spray (storm) — instanced pool
    let si = 0;
    if (storm) {
      for (const fr of ferries.slice(0, 2)) {
        const bow = new THREE.Vector3(26, 1, 0).applyMatrix4(fr.g.matrixWorld);
        for (let k = 0; k < 90; k++, si++) {
          const ph = ((t * 1.3 + k / 90 + fr.ph) % 1), a = k * 2.399, sp = 6 + (k % 7);
          _o.position.set(bow.x + Math.cos(a) * sp * ph * 0.5 + 6 * ph, bow.y + 9 * ph - 14 * ph * ph, bow.z + Math.sin(a) * sp * ph);
          _o.scale.setScalar(1.4 * (1 - ph) + 0.2); _o.rotation.set(0, 0, 0); _o.updateMatrix(); spray.setMatrixAt(si, _o.matrix);
        }
      }
    }

    // --- tubes ---
    const naiveOn = t >= T0(2) && t < T0(5);
    naive.set(naiveOn ? lerp(PH, PK, prog(t, T0(2) + 0.1, D(2) * 0.9, ease.inOut)) : PH);
    const fk = inS(t, 4) ? prog(t, T0(4) + 1.6, 2.4) : 0;
    naiveMat.color.set(0xe2ddd2).lerp(new THREE.Color(0x3a8fe0), fk);
    let mH = PH, mK = PK, pH = CH - 30, pK = CK + 30;
    if (t >= T0(5) && t < T0(8)) { const g = inS(t, 5, 6) ? prog(t, T0(5) + 0.15, 1.8, ease.inOut) : 1; mH = lerp(PH, XM, g); mK = lerp(PK, XM, g); pH = CH - 30; pK = CK + 30; }
    else if (t >= T0(8) && t < T0(12)) { mH = mainX(t); mK = PK; pH = pilotX(t); pK = CK + 30; }
    else if (t >= T0(13) && t < T0(15)) { const p = driveP(t); mH = lerp(PH, XM, p); mK = lerp(PK, XM, p); pH = XM; pK = XM; }
    else if (t >= T0(15)) { mH = XM; mK = XM; pH = XM; pK = XM; }
    mainH.set(mH); mainK.set(mK); pilotH.set(pH); pilotK.set(pK);
    if (t < T0(2) || t >= T0(20)) { pilotH.set(CH - 30); pilotK.set(CK + 30); }

    // --- S3-S4 cracks, faults, leaks ---
    const crk = inS(t, 3, 4) ? prog(t, T0(3) + 0.1, 0.5) : 0;
    cracks.visible = inS(t, 2, 4); crackMat.emissiveIntensity = crk * (0.8 + 0.4 * Math.sin(t * 9));
    faultMat.emissiveIntensity = inS(t, 4) ? 0.7 * prog(t, T0(4) + 0.4, 0.4) * (0.7 + 0.3 * Math.sin(t * 7)) : 0;
    faults.forEach((f, n) => { f.position.y = (top(faultX[n]) - 0.5 - 120) / 2 + (inS(t, 4) ? Math.sin(t * 13 + n) * 0.25 : 0); });
    leaks.forEach(m => { const w = m.userData, ka = inS(t, 4) ? prog(t, T0(4) + 0.6 + w.k * 0.22 + (w.x0 + 130) / 900, 0.35, ease.out) : 0;
      m.visible = ka > 0.01; m.scale.set(w.len * ka, 1 + 0.3 * Math.sin(t * 20 + w.x0), 1); });
    if (inS(t, 4) && t > T0(4) + 1.0) {
      for (let k = 0; k < 120 && si < sprayN; k++, si++) {
        const x0 = crackX[k % crackX.length], ph = ((t * 1.7 + k * 0.137) % 1);
        _o.position.set(x0 + Math.sin(k * 3.1) * 2.4 * ph, tyN(x0) + R - 0.4 - ph * (R * 1.7), ZT + Math.cos(k * 1.7) * 2.2);
        _o.scale.setScalar(0.7 * (1 - ph * 0.5)); _o.updateMatrix(); spray.setMatrixAt(si, _o.matrix);
      }
    }

    // --- S6 dims ---
    dim100.visible = t >= t100 - 0.1 && inS(t, 6); dim240.visible = t >= t240 - 0.1 && inS(t, 6);
    lbl100.position.set(XD - 16, (seabed(XD - 7) + ty(XD - 7)) / 2, 4); showPop(lbl100, t, t100, T0(7));
    lbl240.position.set(XD + 19, -24, 4); showPop(lbl240, t, t240, T0(7));

    // --- S8-S9 pilot + drills ---
    const xp = pilotX(t), drillOn = inS(t, 8, 9);
    const reach = inS(t, 8) ? prog(t, T0(8) + D(8) * 0.55, D(8) * 0.5, ease.out) : 1;
    drills.forEach((m, n) => {
      m.visible = drillOn;
      if (!drillOn) return;
      const a = [xp + 1, tyP(xp) + (n - 1) * 0.5, ZT], tipX = lerp(xp + 2, -38 - n * 6, reach), tipY = lerp(tyP(xp), DEEP + (n - 1) * 5, clamp((tipX - xp) / 40));
      setRod(m, a, [tipX + Math.sin(t * 40 + n) * 0.15, tipY, ZT + (n - 1) * 1.2]);
      m.userData.tip = [tipX, tipY, ZT + (n - 1) * 1.2];
    });
    sparks.forEach((m, n) => { const d = drills[n % 3]; m.visible = drillOn && !!d.userData.tip; if (!m.visible) return; const [x, y, z] = d.userData.tip, ph = (t * 5 + n * 0.37) % 1; m.position.set(x - ph * 3 + Math.sin(n * 7) * ph, y + Math.cos(n * 5) * 2 * ph, z + Math.sin(n * 3) * 2 * ph); m.scale.setScalar(1 - ph); });
    const wcOn = inS(t, 9, 11);
    wcracks.visible = wcOn || inS(t, 8);
    const gk = inS(t, 11) ? prog(t, T0(11) + 0.2, D(11) * 0.5, ease.out) : inS(t, 10) ? 0 : 0;
    wcMat.emissiveIntensity = inS(t, 8) ? 0.3 : (0.9 + 0.4 * Math.sin(t * 10)) * (1 - gk);
    wcMat.color.set(0x2f7fd0).lerp(new THREE.Color(0x9a9ea3), gk);
    if (inS(t, 9)) {
      for (let k = 0; k < 110 && si < sprayN; k++, si++) {
        const d = drills[k % 3].userData.tip || [0, 0, 0], ph = ((t * 1.5 + k * 0.071) % 1);
        _o.position.set(lerp(d[0], xp + 2, ph), lerp(d[1], tyP(xp), ph) + Math.sin(k * 2.3) * 1.6 * (1 - ph), d[2] + Math.cos(k * 1.9) * 1.6);
        _o.scale.setScalar(0.65); _o.updateMatrix(); spray.setMatrixAt(si, _o.matrix);
      }
    }
    showPop(lblPilot, t, T0(8) + 0.5, T0(9));
    lblPilot.position.set(xp - 4, tyP(xp) - 9, ZT + 6);
    // --- S10-S11 grout ---
    grout.visible = inS(t, 10, 11);
    if (grout.visible) { const k = inS(t, 10) ? 0.25 * prog(t, T0(10), D(10)) : lerp(0.25, 1, prog(t, T0(11), D(11) * 0.6, ease.out)); grout.scale.set(lerp(2.8, 9, k), 1, lerp(2.8, 9, k)); }
    hoses.forEach((h, n) => { h.visible = inS(t, 10, 11); if (h.visible) { const mx = mainX(t); setRod(h, [mx - 1, DEEP + n * 1.2, ZT + n], [-60 + n * 10 + Math.sin(t * 6 + n) * 0.4, DEEP + n * 5.5, ZT + 3]); } });
    groutBlobs.forEach((b, n) => { b.visible = inS(t, 10, 11); if (!b.visible) return; const ph = ((t * 0.9 + n / groutBlobs.length) % 1), mx = mainX(t), hn = (n % 3) - 1; b.position.set(lerp(mx - 1, -60 + (hn + 1) * 10, ph), lerp(DEEP + (hn + 1) * 1.2, DEEP + (hn + 1) * 5.5, ph), lerp(ZT + hn + 1, ZT + 3, ph)); });
    showPop(lblGrout, t, T0(11) + 0.3, T0(12));

    // --- S13-S14 faces + year counter + flash ---
    const facesOn = t >= T0(13) && t < tTouch + 0.1;
    [[faceH, glowH, mH, 1], [faceK, glowK, mK, -1]].forEach(([j, gl, x, d]) => {
      j.visible = facesOn; gl.visible = facesOn;
      if (!facesOn) return;
      const xx = x - d * 3.2; j.position.set(xx, floorY(xx) + Math.sin(t * 30) * 0.05, ZT); j.rotation.set(0, d > 0 ? 0 : Math.PI, d * Math.atan(slope(ty, xx)));
      gl.position.set(x, ty(x), ZT); gl.scale.setScalar(0.8 + 0.3 * Math.sin(t * 17 + d));
    });
    flash.visible = t >= tTouch && t < tTouch + 0.8;
    if (flash.visible) { const k = (t - tTouch) / 0.8; flash.position.set(XM, DEEP, ZT); flash.scale.setScalar(0.5 + 4 * k); flash.material.opacity = 0.85 * (1 - k); }
    lblYear.userData.set(String(Math.round(lerp(1971, 1985, driveP(t)))));

    // --- S15 train + brackets ---
    hideTrain(trainD);
    if (inS(t, 15)) poseTrain(trainD, trainX(t), 1, floorY, ZT, CARD);
    if (inS(t, 20)) poseTrain(trainD, lerp(-200, 60, prog(t, T0(20), D(20) + 0.6, ease.linear)), 1, floorY, ZT, CARD);
    if (inS(t, 21)) poseTrain(trainD, lerp(PH - 70, PH + 8, prog(t, T0(21), 1.9, ease.out)), 1, x => floorY(x), ZT, CARD);
    br54.visible = t >= t54 - 0.1 && inS(t, 15); br23.visible = t >= t23 - 0.1 && inS(t, 15);
    showPop(lbl54, t, t54, T0(16)); showPop(lbl23, t, t23, T0(16));

    // --- S16 bars ---
    bars.visible = inS(t, 16);
    if (bars.visible) {
      const pB = (cars, b, off) => { const L = b.x1 - BL, hx = BL + wrap(off + t * 70, 0, L + 40) - 10; cars.forEach((c, i) => { const x = hx - i * 25.2 * 0.45 - 6; c.visible = x > BL - 4 && x < b.x1 + 4; c.position.set(x, b.y + 4.0, 0); c.rotation.set(0, 0, 0); }); };
      pB(trainB1, barCh, 0); pB(trainB2, barSe, 90);
      bClouds.forEach(c => { const u = c.userData; c.position.set(wrap(u.x0 - t * 34, -360, 360), u.y, u.z); });
      const seaCh = barCh.segs[1].m.material; seaCh.emissiveIntensity = t >= t38 ? 0.25 + 0.35 * Math.max(0, Math.sin((t - t38) * 6)) : 0.15;
      glowSe.material.opacity = t >= tLonger - 0.3 ? 0.3 * prog(t, tLonger - 0.3, 0.4) * (0.7 + 0.3 * Math.sin(t * 8)) : 0;
    }
    showPop(lblCh, t, t38 - 0.2, T0(17)); showPop(lblSe, t, tLonger - 0.4, T0(17));

    // --- S17 stations ---
    stations.forEach((s, n) => {
      const on17 = t >= T0(17);
      s.g.visible = on17; s.shaft.visible = on17; s.hut.visible = on17;
      s.signs.forEach((m, k) => (m.material.emissiveIntensity = Math.sin(t * 8 + k) > 0 ? 1.4 : 0.15));
      s.ppl.forEach((p, k) => { p.visible = inS(t, 17); p.position.x = -12 + k * 5 + Math.sin(t * 2 + k) * 1.2; });
      if (inS(t, 17)) { const k = prog(t, T0(17) + 0.2 + n * 1.6, 0.5, ease.back); s.shaft.scale.y = Math.max(0.01, s.shaft.userData.len * k); }
    });
    showPop(lblT, t, T0(17) + 0.3, T0(17) + 1.9); showPop(lblY, t, T0(17) + 2.8, T0(18));

    // --- INT sets ---
    int.visible = intShot(t);
    const workOn = inS(t, 7) || inS(t, 12);
    work.visible = workOn; stn.visible = inS(t, 18, 19) && !inS(t, 19);
    rS.visible = !workOn;
    hideTrain(trainI); hideTrain(freight);
    if (workOn) {
      const flood = inS(t, 12);
      jumbo.userData.bits.forEach((b, n) => (b.position.x = 6.2 + (flood ? 0 : 0.25 * Math.sin(t * 30 + n))));
      jumbo.userData.booms.forEach((b, n) => (b.rotation.y = flood ? 0 : 0.08 * Math.sin(t * 2.4 + n * 2)));
      lampBeams.forEach((m, n) => { m.rotation.set(0, (n ? -1 : 1) * 0.15 + 0.35 * Math.sin(t * 2.2 + n * 1.7), 0.18 * Math.sin(t * 1.7 + n)); });
      muck.forEach((m, k) => { m.position.x = flood ? FACE - 40 - k * 3.6 : wrap(FACE - 50 + k * 3.6 - t * 2.2, FACE - 90, FACE - 18); });
      faceCrM.emissiveIntensity = flood ? 1.2 + 0.6 * Math.sin(t * 12) : (inS(t, 7) ? 0.15 * prog(t, T0(7) + 1.2, 1) : 0);
      const fp = flood ? prog(t, T0(12) + 0.2, 2.6, ease.out) : 0;
      floodSheet.visible = flood; floodSheet.position.y = 0.15 + 1.0 * fp; texFl.offset.set(t * 0.8, t * 0.05);
      workers.forEach((p, k) => { const x0 = FACE - 6 - k * 3.2; p.position.x = flood ? x0 - (t - T0(12)) * (3.5 + k * 0.3) : x0 + Math.sin(t * 1.5 + k) * 0.6; p.position.y = flood ? Math.abs(Math.sin(t * 10 + k)) * 0.15 : 0; });
      beacons.forEach((b, k) => (b.visible = flood && Math.sin(t * 12 + k * 1.3) > 0));
      pump.visible = flood; pumpHose.visible = flood;
      jets.visible = flood;
      if (flood) {
        for (let n = 0; n < jetN; n++) {
          const r = jetR[n], src = jetSrc[n % jetSrc.length], ph = ((t * (0.9 + r[0] * 0.5) + r[1]) % 1), tt = ph * 1.3;
          const vx = -(6 + r[2] * 8), vy = 1 + r[3] * 3, vz = (r[0] - 0.5) * 4;
          _o.position.set(src[0] + vx * tt, Math.max(0.2, src[1] + vy * tt - 4.9 * tt * tt), src[2] + vz * tt);
          _o.scale.setScalar(1.6 - ph); _o.rotation.set(0, 0, 0); _o.updateMatrix(); jets.setMatrixAt(n, _o.matrix);
        }
        jets.instanceMatrix.needsUpdate = true;
      }
      debris.forEach((m, n) => { const r = m.userData.r, ph = ((t * (0.6 + r[0] * 0.5) + r[1]) % 1), tt = ph * 1.6; m.visible = flood;
        m.position.set(FACE - 0.4 - (4 + r[2] * 6) * tt, Math.max(0.3 + 1.0 * fp, IAY + (r[0] - 0.5) * 4 + (2 + r[1] * 2) * tt - 4.9 * tt * tt), (r[2] - 0.5) * 7 + (r[1] - 0.5) * 2 * tt); m.rotation.set(t * 5 + n, t * 4, n); });
      showPop(lblQ, t, T0(7) + 0.5, T0(8));
      showPop(lbl2mo, t, tTwo, T0(13));
    } else { lblQ.visible = false; lbl2mo.visible = false; }
    // station: bullet trains blast past Gus without stopping
    railStd.emissiveIntensity = 0; railNar.emissiveIntensity = 0; railShared.emissiveIntensity = 0;
    if (inS(t, 18)) {
      const a = t - T0(18);
      if (a > 0.4 && a < 2.6) poseI(trainI, lerp(-300, 240, (a - 0.4) / 2.2), 1, 0, CARI);
      else if (a > 2.7) poseI(trainI, lerp(200, -320, (a - 2.7) / 2.0), -1, 0, CARI);
    }
    if (inS(t, 19)) {
      const a = t - T0(19);
      if (a < 2.5) { poseI(trainI, lerp(-150, 170, a / 2.5), 1, 0, CARI); railStd.emissiveIntensity = 0.9; railShared.emissiveIntensity = 0.5; }
      else { poseI(freight, lerp(-110, 70, clamp((a - 2.6) / 3.0)), 1, ZNC, CARF); railNar.emissiveIntensity = 0.9; railShared.emissiveIntensity = 0.5; }
      exitSigns.forEach(m => (m.visible = false));
    } else exitSigns.forEach((m, k) => { m.visible = true; m.material.emissiveIntensity = Math.sin(t * 6 + k) > 0 ? 1.4 : 0.3; });

    // --- Gus ---
    let gusOn = false;
    ticket.visible = false;
    if (inS(t, 18)) {
      gusOn = true; ticket.visible = true; gus.scale.setScalar(0.85);
      const a = t - T0(18), passing = (a > 0.9 && a < 2.4) || (a > 3.0);
      gus.position.set(-60, PY, IZ + 2.6);
      gus.rotation.set(passing ? 0.12 * Math.sin(t * 40) : 0, -Math.PI / 2 + 0.25 * Math.sin(t * 1.3), passing ? -0.15 : 0);
      gus.userData.flap(t, passing && Math.sin(t * 7) > 0.2);
      gusBubble.position.set(-60.2, PY + 2.1, IZ + 2.7);
      showPop(gusBubble, t, T0(18) + 1.0, T0(19));
    } else gusBubble.visible = false;
    if (inS(t, 21)) {
      gusOn = true; gus.scale.setScalar(2.4); const k = prog(t, T0(21) - 0.1, 0.9, ease.out);
      const px = PH + 0.2, py = GH + 14.2, pz = ZT + 4;
      gus.position.set(px + lerp(-30, 0, k), py + lerp(18, 0, k), pz + lerp(16, 0, k)); gus.rotation.set(0, 0.5 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      nextBubble.position.set(px - 1, py + 4.6, pz + 1); showPop(nextBubble, t, T0(21) + 0.5, 1e9);
    } else nextBubble.visible = false;
    gus.visible = gusOn;

    // finish the spray pool
    for (; si < sprayN; si++) { _o.position.set(0, -9999, 0); _o.scale.setScalar(0.001); _o.updateMatrix(); spray.setMatrixAt(si, _o.matrix); }
    spray.instanceMatrix.needsUpdate = true; fish.instanceMatrix.needsUpdate = true;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const F1x = t => wrap(-150 + 4.5 * t, CH + 30, CK - 30);
  // A: hook — skim the storm waves past a pitching ferry
  dir.follow(0, (t, u) => { const fx = F1x(t); return { pos: [fx - 62 + 92 * u, 5 + 3 * u, -150 + 30 - 6 * u], look: [fx + 6 + 10 * u, 3, -150] }; });
  // B: ferry in the storm, lighthouse sweeping
  dir.add({ t0: T0(1), orbit: { center: [-110, 2, -92], radius: 58, radius2: 40, height: 14, height2: 8, a0: 1.15, a1: 0.25, lookY: 4 }, push: 0, drift: 0 });
  // C: naive tube grows (front view of the cut)
  dir.follow(T0(2), (t, u) => { const fx = lerp(PH, PK, prog(t, T0(2) + 0.1, D(2) * 0.9, ease.inOut)); const cx = clamp(fx, -230, 160) * 0.75 + lerp(-60, 40, u) * 0.25; return { pos: [cx - 40 + 20 * u, 2 - 6 * u, 96 - 16 * u], look: [cx + 8, -22, ZT] }; });
  // D: cracks + leaks
  dir.add({ t0: T0(3), from: { pos: [-95, -8, 34], look: [-70, -24, ZT] }, to: { pos: [30, -18, 26], look: [52, -27, ZT] }, ease: ease.linear, push: 0.05, drift: 0.3 });
  // E: go deep, dims
  dir.add({ t0: T0(5), from: { pos: [XD + 70, 2, 40], look: [XD + 30, -22, ZT] }, to: { pos: [XD - 30, -44, 46], look: [XD + 4, -40, ZT] }, ease: ease.linear, push: 0.04, drift: 0.3 });
  // F: work face (INT)
  dir.add({ t0: T0(7), from: { pos: [FACE - 40, 3.6, IZ + 2.6], look: [FACE, 3.4, IZ] }, to: { pos: [FACE - 22, 2.9, IZ + 1.6], look: [FACE, 3.6, IZ - 0.4] }, push: 0, drift: 0.12 });
  // G: pilot tunnel + drills
  dir.follow(T0(8), (t, u) => { const xp = pilotX(t), lx = lerp(xp - 1, -52, prog(t, T0(9) - 0.4, 1.0, ease.inOut)); return { pos: [lx - 12 + 6 * u, tyP(xp) + 8 - 2 * u, 26 - 3 * u], look: [lx + 4, tyP(xp) + 3, ZT] }; });
  // H: grout halo
  dir.add({ t0: T0(10), from: { pos: [-14, DEEP + 12, 28], look: [-44, DEEP + 1, ZT] }, to: { pos: [-84, DEEP + 5, 24], look: [-54, DEEP, ZT] }, ease: ease.linear, push: 0.04, drift: 0.3 });
  // I: flood (INT) — handheld, retreating
  dir.follow(T0(12), (t, u) => { const sh = Math.sin(t * 23) * 0.07 + Math.sin(t * 37) * 0.05; return { pos: [FACE - 20 - 14 * u + sh, 3.0 + sh, IZ + 3.6 - 0.4 * u], look: [FACE, 2.8 + sh * 2, IZ - 0.8] }; });
  // J: both shores dig toward each other, push to the breakthrough
  dir.add({ t0: T0(13), from: { pos: [-120, 30, 360], look: [-20, -30, ZT] }, to: { pos: [XM + 22, DEEP + 8, 44], look: [XM, DEEP, ZT] }, ease: ease.inOut, push: 0, drift: 0.25 });
  // K: train run — close follow, then pull back to the brackets
  dir.follow(T0(15), (t, u) => {
    const hx = trainX(t), e = sm((u - 0.25) / 0.55);
    const close = { pos: [hx + 13, floorY(hx + 13) + 3.2, ZT + 10], look: [hx - 3, floorY(hx - 3) + 0.8, ZT] };
    const wide = { pos: [-7 + 20 * u, 20, 560], look: [-7, -45, ZT] };
    return { pos: close.pos.map((v, i) => lerp(v, wide.pos[i], e)), look: close.look.map((v, i) => lerp(v, wide.look[i], e)) };
  });
  // L: comparison bars
  dir.add({ t0: T0(16), from: { pos: [BX - 190, BY + 8, BZ + 100], look: [BX - 70, BY, BZ] }, to: { pos: [BX + 90, BY - 6, BZ + 112], look: [BX + 40, BY, BZ] }, ease: ease.linear, push: 0, drift: 0.25 });
  // M: undersea stations sweep
  dir.follow(T0(17), (t, u) => { const x = stX(t); return { pos: [x - 22 + 6 * Math.sin(u * 3), ty(x) + 11, 36], look: [x + 2, ty(x) + 1, ZT] }; });
  // N: Gus on the platform (INT)
  dir.add({ t0: T0(18), from: { pos: [-66.5, 2.7, IZ + 5.3], look: [-60.6, 2.6, IZ + 0.6] }, to: { pos: [-63.5, 2.45, IZ + 4.9], look: [-60.4, 2.5, IZ + 1.0] }, push: 0, drift: 0.22 });
  // O: dual gauge (INT), low by the rails
  dir.add({ t0: T0(19), from: { pos: [40, 1.1, IZ + 3.0], look: [5, 0.6, IZ - 0.4] }, to: { pos: [12, 0.8, IZ + 2.8], look: [-20, 0.7, IZ - 0.4] }, push: 0, drift: 0.1 });
  // P: golden hero cutaway
  dir.add({ t0: T0(20), from: { pos: [-230, 10, 190], look: [-80, -36, ZT] }, to: { pos: [70, -6, 170], look: [30, -42, ZT] }, ease: ease.linear, push: 0, drift: 0.3 });
  // Q: Gus on the portal, bullet train dives in
  dir.add({ t0: T0(21), orbit: { center: [PH, GH + 15.5, ZT + 4], radius: 15, radius2: 10, height: 6, height2: 2.5, a0: 1.0, a1: -1.2, lookY: 0 }, push: 0, drift: 0 });

  // rain follows the camera; HUD labels
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const hud = (s, ndcY, dist = 10) => {
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, ndcY * dist * tanH());
  };
  dir.after(t => {
    const storm = t < T0(2);
    rain.visible = storm;
    if (storm) {
      const c = camera.position;
      rainD.forEach((d, n) => { const y = c.y + 22 - wrap(d[1] + t * 38 * d[3], 0, 40); _o.position.set(c.x + d[0] + y * 0.15, y, c.z + d[2]); _o.rotation.set(0, 0, 0.15); _o.scale.setScalar(1); _o.updateMatrix(); rain.setMatrixAt(n, _o.matrix); });
      rain.instanceMatrix.needsUpdate = true;
    }
    // 1954 above the ferry
    const f2 = F2.position; lbl1954.position.set(f2.x - 4, f2.y + 17, f2.z); showPop(lbl1954, t, t1954, T0(2));
    if (inS(t, 4) && t >= T0(4) + 1.2) { pop(lblLeak, t, T0(4) + 1.2); hud(lblLeak, 0.62); } else lblLeak.visible = false;
    if (inS(t, 14) && t >= t1971 - 0.2 && t < tTouch + 0.9) { pop(lblYear, t, t1971 - 0.2); hud(lblYear, 0.68); } else lblYear.visible = false;
    if (inS(t, 19) && t >= t2016 - 0.2) { pop(lblDual, t, t2016 - 0.2); hud(lblDual, 0.68); } else lblDual.visible = false;
    if (inS(t, 20) && t >= T0(20) + 0.5) { pop(title, t, T0(20) + 0.5); pop(sub, t, T0(20) + 1.0); hud(title, 0.72); hud(sub, 0.5); } else { title.visible = false; sub.visible = false; }
  });
  dir.after(bandGuard(camera, allLabels.filter(l => ![title, sub, lblYear, lblDual, lblLeak].includes(l)), 0.2));

  // keep close shots clear: check the Gus platform shot and the work-face shot
  scene.updateMatrixWorld(true);
  { const occ = []; int.traverse(o => o.isMesh && !o.isInstancedMesh && o !== faceDisk && occ.push(o));
    trainI.forEach(c => c.traverse(o => { if (o.isMesh) occ.splice(occ.indexOf(o), occ.indexOf(o) >= 0 ? 1 : 0); }));
    freight.forEach(c => c.traverse(o => { if (o.isMesh) occ.splice(occ.indexOf(o), occ.indexOf(o) >= 0 ? 1 : 0); }));
    const g0 = [-60, PY + 0.8, IZ + 2.6];
    for (const c of [[-66.5, 2.7, IZ + 5.3], [-63.5, 2.45, IZ + 4.9]]) if (!kit.isClear(occ.filter(o => !gus.children.includes(o)), c, g0, 0.3)) console.error('seikan: Gus shot blocked from', c);
  }

  // punch-zooms on punchlines and numbers
  dir.punch([t1954, T0(3), T0(5), t100, t240, T0(10), t1971, tTouch, at(/1988/, T0(15), T0(15) + 0.8), t54, t23, t38, tLonger, at(/^two$/i, T0(17), T0(17) + 1.2), t2016, T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t1954, T0(4) + 1.2, t100, t240, T0(7) + 0.5, T0(8) + 0.5, T0(11) + 0.3, tTwo, t54, t23, t38, tLonger - 0.4, T0(17) + 0.3, T0(17) + 2.8, T0(18) + 1.0, t2016 - 0.2, T0(20) + 0.5, T0(21) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tTouch, type: 'ding' }, { t: T0(12) + 0.2, type: 'thud' }, { t: T0(18) + 0.9, type: 'whoosh' }, { t: T0(18) + 3.1, type: 'whoosh' }, { t: T0(19) + 0.4, type: 'whoosh' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`seikan-tunnel: ty(XM)=${ty(XM).toFixed(1)} seabed(XD)=${seabed(XD).toFixed(1)} GH=${GH.toFixed(1)} GK=${GK.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

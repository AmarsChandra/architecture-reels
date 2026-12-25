// Channel Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a cutaway diorama. x runs England (−) -> France (+); the cut face is the plane z = 0 and the
// ground continues back to z = −300. Vertical scale is exaggerated about 10x against horizontal.
// Tunnels (axes): rail A z=-10, service z=-22, rail B z=-34.
import { withFollow, bandGuard, liveLabel, colorMesh, vcMat, ship, ferry, trainCar, tbm, speckleTex } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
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
  scene.fog.near = 520; scene.fog.far = 1900;
  renderer.localClippingEnabled = true;

  // ---------------- geology + tunnel profile ----------------
  const ZA = -10, ZS = -22, ZB = -34, RA = 3.8, RS = 2.4;
  const COAST_UK = -270, COAST_FR = 270, LAND_UK = 14, LAND_FR = 3;
  const PORTAL_UK = -500, PORTAL_FR = 500, SHAFT_UK = -300, SHAFT_FR = 300;
  const XC = -140, XC2 = 120;                                   // crossover caverns
  const gbase = x => { const u = clamp((x - COAST_UK) / (COAST_FR - COAST_UK)); return -4 - 26 * Math.pow(Math.sin(Math.PI * u), 0.7); };
  const seabed = x => gbase(x) + (Math.abs(x) < COAST_FR - 10 ? 1.2 * Math.sin(x / 13) * Math.sin(Math.PI * clamp((x - COAST_UK) / 540)) : 0);
  const top = x => x < COAST_UK ? LAND_UK : x > COAST_FR ? LAND_FR : seabed(x);
  const mc = x => gbase(x) - 38 + 5 * Math.sin((x + 30) / 70) - 0.01 * x;        // middle of the chalk marl
  const MH = 8;                                                                  // marl half-thickness
  const ramp = (x, xa, ya, xb, yb) => lerp(ya, yb, sm((x - xa) / (xb - xa)));
  const ty = x => x <= PORTAL_UK ? LAND_UK + 2.9 : x < SHAFT_UK ? ramp(x, PORTAL_UK, LAND_UK + 2.9, SHAFT_UK, mc(SHAFT_UK))
    : x <= SHAFT_FR ? mc(x) : x < PORTAL_FR ? ramp(x, SHAFT_FR, mc(SHAFT_FR), PORTAL_FR, LAND_FR + 2.9) : LAND_FR + 2.9;
  const tyS = x => ty(x) - 10 * Math.exp(-Math.pow((x - XC) / 30, 2)) - 10 * Math.exp(-Math.pow((x - XC2) / 30, 2));
  const NAIVE_Y = -40;
  const tyN = x => x <= PORTAL_UK ? LAND_UK + 2.9 : x < -250 ? ramp(x, PORTAL_UK, LAND_UK + 2.9, -250, NAIVE_Y)
    : x <= 250 ? NAIVE_Y : x < PORTAL_FR ? ramp(x, 250, NAIVE_Y, PORTAL_FR, LAND_FR + 2.9) : LAND_FR + 2.9;
  const slope = (f, x) => (f(x + 0.5) - f(x - 0.5));
  const floorY = x => ty(x) - RA * 0.7 + 0.25;

  // ---------------- strata (extruded cross-section profiles) ----------------
  const X0 = -900, X1 = 900;
  function profile(x0, x1, bot, topF, step = 4) {
    const sh = new THREE.Shape(), xs = [];
    for (let x = x0; x < x1; x += step) xs.push(x); xs.push(x1);
    sh.moveTo(xs[0], bot(xs[0])); xs.forEach(x => sh.lineTo(x, bot(x)));
    for (let i = xs.length - 1; i >= 0; i--) sh.lineTo(xs[i], topF(xs[i]));
    return sh;
  }
  // cliff: make the land top step sharply at the coasts
  const topSharp = x => (x < COAST_UK + 0.01 ? LAND_UK : x > COAST_FR - 0.01 ? LAND_FR : seabed(x));
  function slab(shape, z0, z1, material) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, steps: 1 });
    g.translate(0, 0, z0);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
  }
  const C_CHALK = 0xeeeadf, C_MARL = 0xb4a27e, C_GAULT = 0x5d6672;
  const texChalk = speckleTex({ base: '#efebe0', seed: 3, period: 22, bands: [{ color: '#d9d3c4', n: 10, h: 10, alpha: 0.6 }],
    specks: [{ color: '#5f5a52', n: 260, r0: 2, r1: 7, flat: 0.6 }, { color: '#a8a296', n: 300, r0: 2, r1: 5 }, { color: '#3e3a35', n: 60, r0: 4, r1: 10, flat: 0.5 }] });
  const texMarl = speckleTex({ base: '#b8a682', seed: 5, period: 20, bands: [{ color: '#8f7d5a', n: 16, h: 8, alpha: 0.75 }, { color: '#d6c7a2', n: 10, h: 6, alpha: 0.7 }],
    specks: [{ color: '#6d5f45', n: 220, r0: 2, r1: 6, flat: 0.5 }, { color: '#e4d8b8', n: 160, r0: 2, r1: 5 }] });
  const texGault = speckleTex({ base: '#5d6672', seed: 7, period: 26, bands: [{ color: '#4a525d', n: 14, h: 9, alpha: 0.7 }],
    specks: [{ color: '#9aa3ae', n: 280, r0: 2, r1: 6, flat: 0.6 }, { color: '#2f353d', n: 200, r0: 2, r1: 7 }] });
  const mkMat = (map, o = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.92, transparent: true, opacity: 1, ...o });
  const chalkF = mkMat(texChalk), marlF = mkMat(texMarl, { emissive: 0xffb347, emissiveIntensity: 0 }), gaultF = mkMat(texGault);
  const chalkB = mkMat(texChalk, { transparent: false, color: 0xf2f0ea }), marlB = mkMat(texMarl, { transparent: false, color: 0xeeeeee }), gaultB = mkMat(texGault, { transparent: false, color: 0xeeeeee });
  const shChalk = profile(X0, X1, x => mc(x) + MH, x => Math.max(mc(x) + MH + 0.5, topSharp(x)));
  const shMarl = profile(X0, X1, x => mc(x) - MH, x => mc(x) + MH);
  const shGault = profile(X0, X1, () => -420, x => mc(x) - MH);
  const front = new THREE.Group(); scene.add(front);                 // the x-ray-able slab z∈[-60,0]
  const chalkG = new THREE.Group(), gaultG = new THREE.Group(); front.add(chalkG, gaultG);
  chalkG.add(slab(shChalk, -60, 0, chalkF)); front.add(slab(shMarl, -60, 0, marlF)); gaultG.add(slab(shGault, -60, 0, gaultF));
  scene.add(slab(shChalk, -300, -60, chalkB), slab(shMarl, -300, -60, marlB), slab(shGault, -300, -60, gaultB));
  // grass on land
  const texGrass = speckleTex({ base: '#9ccf7a', seed: 11, period: 18, specks: [{ color: '#7fb55e', n: 500, r0: 3, r1: 9 }, { color: '#b9e096', n: 300, r0: 2, r1: 6 }, { color: '#5f9a46', n: 120, r0: 2, r1: 5 }] });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texGrass, roughness: 0.95 });
  scene.add(slab(profile(X0, COAST_UK, () => LAND_UK, () => LAND_UK + 0.8, 40), -300, 0, grassMat));
  scene.add(slab(profile(COAST_FR + 8, X1, () => LAND_FR, () => LAND_FR + 0.6, 40), -300, 0, grassMat));
  scene.add(slab(profile(COAST_FR, COAST_FR + 8, () => LAND_FR - 0.5, () => LAND_FR + 0.3, 4), -300, 0, kit.mat(0xe9d9a8)));
  const gplane = (w, d, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), grassMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * w + x, (uv.getY(i) - 0.5) * d - z); scene.add(m); return m; };
  gplane(1400, 1400, X0 - 700, LAND_UK + 0.8, -700); gplane(1400, 1400, X1 + 700, LAND_FR + 0.6, -700);
  gplane(2400, 1300, -1000, LAND_UK + 0.8, -950); gplane(2400, 1300, 1000, LAND_FR + 0.6, -950);
  // sea
  const texWater = speckleTex({ base: '#6fb3d2', seed: 13, period: 30, specks: [{ color: '#a9d6ea', n: 220, r0: 4, r1: 14, flat: 0.25 }, { color: '#4f97ba', n: 160, r0: 4, r1: 12, flat: 0.25 }] });
  const waterF = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.8, depthWrite: false });
  const waterB = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.88 });
  const shWater = profile(COAST_UK, COAST_FR, seabed, () => 0, 4);
  front.add(slab(shWater, -60, 0, waterF)); scene.add(slab(shWater, -300, -60, waterB));
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(COAST_FR - COAST_UK, 1400), new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.35, metalness: 0.1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, -0.02, -1000); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * 540, (uv.getY(i) - 0.5) * 1400 + 1000); scene.add(m); }
  // detail on the cut face: flints in the chalk, bedding lines in the marl, dark specks in the gault
  const rD = rng(41), chalkDots = [], marlLines = [], gaultDots = [];
  for (let x = X0 + 4; x < X1; x += 5) {
    const tp = top(x), cb = mc(x) + MH;
    for (let k = 0; k < 3; k++) { const y = lerp(cb + 1, tp - 1, rD()); if (tp - cb > 3) chalkDots.push({ s: [0.9 + rD(), 0.5 + rD() * 0.5, 0.3], p: [x + rD() * 3, y, 0.12], c: 0x77736b }); }
    marlLines.push({ s: [5.2, 0.3, 0.3], p: [x + 2.5, mc(x) + MH * (rD() * 1.6 - 0.8), 0.12], c: 0x8d7d5e, rz: Math.atan(slope(mc, x)) });
    gaultDots.push({ s: [0.8, 0.5, 0.3], p: [x + rD() * 3, lerp(-145, mc(x) - MH - 1, rD()), 0.12], c: 0x3e454e });
  }
  const dotMat = vcMat({ transparent: true });
  const dotsChalk = colorMesh(chalkG, chalkDots, dotMat), dotsMarl = colorMesh(front, marlLines, dotMat), dotsGault = colorMesh(gaultG, gaultDots, dotMat);
  [dotsChalk, dotsMarl, dotsGault].forEach(m => (m.castShadow = false));

  // ---------------- tunnels ----------------
  class PathCurve extends THREE.Curve {
    constructor(xa, xb, f, z) { super(); this.xa = xa; this.xb = xb; this.f = f; this.z = z; }
    getPoint(u, out = new THREE.Vector3()) { const x = lerp(this.xa, this.xb, u); return out.set(x, this.f(x), this.z); }
  }
  const liningMat = kit.mat(0xd8d3c8, { unique: true }); liningMat.side = THREE.DoubleSide;
  const servMat = kit.mat(0xa9cbe0, { unique: true }); servMat.side = THREE.DoubleSide;
  const naiveMat = kit.mat(0xd8d3c8, { unique: true, emissive: 0x2a7fd4, emissiveIntensity: 0 }); naiveMat.side = THREE.DoubleSide;
  const ringMat = kit.mat(0x9a9588, { unique: true }), lightMat = kit.mat(0xfff1b0, { unique: true, emissive: 0xffd36b, emissiveIntensity: 1.2 });
  const floorMat = kit.mat(0x6e6a63, { unique: true });
  const tubeMats = [liningMat, servMat, ringMat, lightMat, floorMat];
  const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _t = new THREE.Vector3();
  function tubeSeg(xa, xb, f, z, R, mat, { floor = true } = {}) {
    const g = new THREE.Group(); scene.add(g);
    const nSeg = Math.max(4, Math.round(Math.abs(xb - xa) / 2)), RAD = 16;
    const geo = new THREE.TubeGeometry(new PathCurve(xa, xb, f, z), nSeg, R, RAD, false);
    const tube = new THREE.Mesh(geo, mat); tube.frustumCulled = false; g.add(tube);
    const dir = Math.sign(xb - xa), xs = []; for (let x = xa; dir * (xb - x) > 0; x += dir * 3) xs.push(x);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(R - 0.02, 0.16, 4, 18), ringMat, xs.length);
    const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.16, 0.5), lightMat, xs.length);
    const flo = floor ? new THREE.InstancedMesh(new THREE.BoxGeometry(3.1, 0.5, R * 1.35), floorMat, xs.length) : null;
    xs.forEach((x, i) => {
      _t.set(1, slope(f, x), 0).normalize(); _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _t);
      ring.setMatrixAt(i, _m4.compose(_p.set(x, f(x), z), _q, _s));
      const qz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan(slope(f, x)));
      lights.setMatrixAt(i, _m4.compose(_p.set(x, f(x) + R * 0.88, z), qz, _s));
      if (flo) flo.setMatrixAt(i, _m4.compose(_p.set(x, f(x) - R * 0.7, z), qz, _s));
    });
    [ring, lights, flo].filter(Boolean).forEach(m => { m.frustumCulled = false; g.add(m); });
    const idx = geo.index.count;
    const seg = { g, xa, xb, set(xr) {               // draw from xa up to x = xr
      const k = clamp((xr - xa) / (xb - xa)); g.visible = k > 0.002;
      geo.setDrawRange(0, Math.floor(nSeg * k) * RAD * 6);
      const n = Math.floor(xs.length * k); ring.count = n; lights.count = n; if (flo) flo.count = n;
    } };
    seg.set(xb); return seg;
  }
  const lanes = { A: { z: ZA, f: ty, R: RA, mat: liningMat }, S: { z: ZS, f: tyS, R: RS, mat: servMat }, B: { z: ZB, f: ty, R: RA, mat: liningMat } };
  const segs = {};
  for (const [k, L] of Object.entries(lanes)) segs[k] = {
    ukL: tubeSeg(SHAFT_UK, PORTAL_UK, L.f, L.z, L.R, L.mat, { floor: k !== 'S' }),
    ukS: tubeSeg(SHAFT_UK, 0, L.f, L.z, L.R, L.mat, { floor: k !== 'S' }),
    frS: tubeSeg(SHAFT_FR, 0, L.f, L.z, L.R, L.mat, { floor: k !== 'S' }),
    frL: tubeSeg(SHAFT_FR, PORTAL_FR, L.f, L.z, L.R, L.mat, { floor: k !== 'S' }),
  };
  const setLane = (k, reach) => { const s = segs[k]; s.ukL.set(reach.ukL); s.ukS.set(reach.ukS); s.frS.set(reach.frS); s.frL.set(reach.frL); };
  const FULL = { ukL: PORTAL_UK, ukS: 0, frS: 0, frL: PORTAL_FR }, NONE = { ukL: SHAFT_UK, ukS: SHAFT_UK, frS: SHAFT_FR, frL: SHAFT_FR };
  const naive = tubeSeg(PORTAL_UK, PORTAL_FR, tyN, ZA, RA, naiveMat);
  // clipping hole for the UK crossover cavern (rail lining only, from the cavern beat on)
  const cavPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), XC - 28), new THREE.Plane(new THREE.Vector3(1, 0, 0), -(XC + 28))];
  // cavern only covers the rail lanes; clip by z too
  cavPlanes.push(new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ZB - 6)), new THREE.Plane(new THREE.Vector3(0, 0, -1), ZA + 6));
  const clipMats = [liningMat, ringMat, lightMat, floorMat];
  clipMats.forEach(m => (m.clipIntersection = true));

  // portals, shafts
  const portal = (x, ground, dirX) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2, 13, 42], 0xcfc9bd, [x, ground, ZS]);
    kit.box(g, [50, 10, 46], 0, [x - dirX * 26, ground, ZS], { material: grassMat });
    for (const z of [ZA, ZB]) kit.box(g, [0.4, 7.2, 7.4], 0x1d2227, [x + dirX * 1.05, ground, z]);
    kit.box(g, [2.4, 1.2, 42.4], 0xb8b1a3, [x, ground + 13, ZS]);
    return g;
  };
  portal(PORTAL_UK, LAND_UK + 0.8, 1); portal(PORTAL_FR, LAND_FR + 0.6, -1);
  const shaft = (x, ground, R) => {
    const g = new THREE.Group(); scene.add(g);
    const yb = ty(x) - 6, h = ground + 2 - yb;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 24, 1, true), kit.mat(0xb9b3a7, { unique: true })); m.material.side = THREE.DoubleSide;
    m.position.set(x, yb + h / 2, ZS); g.add(m);
    kit.box(g, [R * 2 + 4, 1, 3], 0x8e959c, [x, ground + 2, ZS - R - 2]);
    kit.box(g, [3, 10, 3], P.crane, [x + R + 3, ground, ZS - R - 4]);
    return g;
  };
  shaft(SHAFT_UK, LAND_UK, 9); shaft(SHAFT_FR, LAND_FR, 13);

  // surface tracks + catenary (UK approach, and France exit)
  const surf = [];
  for (const [xa, xb, gy] of [[-1500, PORTAL_UK, LAND_UK + 0.8], [PORTAL_FR, 1500, LAND_FR + 0.6]]) for (const z of [ZA, ZB]) {
    surf.push({ s: [xb - xa, 0.5, 5], p: [(xa + xb) / 2, gy + 0.25, z], c: 0x8b8378 });
    for (const dz of [-0.75, 0.75]) surf.push({ s: [xb - xa, 0.18, 0.16], p: [(xa + xb) / 2, gy + 0.6, z + dz], c: 0x5b5f63 });
    for (let x = xa + 1; x < xb; x += 1.6) if (Math.abs(x) > 480 && Math.abs(x) < 1100) surf.push({ s: [0.4, 0.15, 2.6], p: [x, gy + 0.5, z], c: 0x6d5a48 });
    for (let x = xa + 6; x < xb; x += 14) if (Math.abs(x) < 1100) {
      surf.push({ s: [0.35, 7.5, 0.35], p: [x, gy + 3.75, z + 3.2], c: 0x8e959c });
      surf.push({ s: [0.25, 0.25, 3.4], p: [x, gy + 7.2, z + 1.6], c: 0x8e959c });
    }
    surf.push({ s: [xb - xa, 0.08, 0.08], p: [(xa + xb) / 2, gy + 6.8, z], c: 0x333333 });
  }
  colorMesh(scene, surf);

  // towns, terminal, trees
  { const g = kit.city(scene, [-880, -300, -560, -70], { seed: 21, minH: 5, maxH: 22, cell: 18, fill: 0.55 }); g.position.y = LAND_UK + 0.8; }
  { const g = kit.city(scene, [-470, -300, -330, -120], { seed: 22, minH: 5, maxH: 16, cell: 18, fill: 0.5 }); g.position.y = LAND_UK + 0.8; }
  { const g = kit.city(scene, [360, -300, 700, -70], { seed: 23, minH: 6, maxH: 26, cell: 18, fill: 0.6 }); g.position.y = LAND_FR + 0.6; }
  const rT = rng(9);
  for (let i = 0; i < 70; i++) { const x = -880 + rT() * 560, z = -60 + rT() * 52; if (Math.abs(z - ZA) > 6 && Math.abs(z - ZB) > 6) kit.tree(scene, [x, LAND_UK + 0.8, z], 1 + rT()); }
  for (let i = 0; i < 40; i++) { const x = 540 + rT() * 300, z = -60 + rT() * 52; if (Math.abs(z - ZA) > 6 && Math.abs(z - ZB) > 6) kit.tree(scene, [x, LAND_FR + 0.6, z], 1 + rT()); }
  // shuttle terminal near Folkestone: canopy + queue of cars and trucks
  const term = new THREE.Group(); scene.add(term); term.position.set(-700, LAND_UK + 0.8, 0);
  kit.box(term, [80, 0.4, 18], 0x9aa1a8, [0, 0, -56]);
  kit.box(term, [80, 0.6, 20], 0xe8e4da, [0, 7, -56]);
  for (let x = -38; x <= 38; x += 12) kit.box(term, [0.6, 7, 0.6], 0x7d848b, [x, 0, -47]);
  const queue = []; for (let n = 0; n < 16; n++) queue.push(kit.car(term, [0, 0.2, -50 - (n % 2) * 4], P.cars[n % P.cars.length], 0));
  const crowd = kit.crowd(term, 16, [-30, -62, 30, -58], 0.4, 4);

  // ships on the strait
  const ships = [];
  { const s = ferry(scene, 0x2f5fa8); ships.push({ g: s, z: -95, v: 9, x0: -150, along: 'x' }); }
  { const s = ferry(scene, 0xe86a5c); ships.push({ g: s, z: -170, v: -8, x0: 120, along: 'x' }); }
  { const s = ship(scene, { L: 70, seed: 3 }); ships.push({ g: s, x: -60, v: 6, z0: -260, along: 'z' }); }
  { const s = ship(scene, { L: 62, seed: 8, hull: 0x7a2e2a }); ships.push({ g: s, x: 90, v: -5, z0: -120, along: 'z' }); }
  { const s = ship(scene, { L: 54, seed: 12, hull: 0x2f5a4a }); ships.push({ g: s, x: 200, v: 7, z0: -200, along: 'z' }); }
  on(t => { texWater.offset.set(t * 0.004, t * 0.002); });
  on(t => ships.forEach(s => {
    if (s.along === 'x') { s.g.position.set(wrap(s.x0 + s.v * t, -230, 230), 0, s.z); s.g.rotation.y = s.v > 0 ? 0 : Math.PI; }
    else { s.g.position.set(s.x, 0, wrap(s.z0 + s.v * t, -290, -80)); s.g.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));

  // ---------------- props for the beats ----------------
  // S2-S3 cracks + leaking water above the naive tube
  const crackX = [-95, -62, -30, 4, 38, 70, 104];
  const crackL = [], waterL = [];
  const rC = rng(77);
  crackX.forEach(x0 => {
    let x = x0, y = seabed(x0) + 0.5;
    const yEnd = NAIVE_Y + RA - 0.2;
    for (let k = 0; k < 4; k++) {
      const y2 = lerp(seabed(x0), yEnd, (k + 1) / 4), x2 = x0 + (rC() - 0.5) * 6;
      const len = Math.hypot(x2 - x, y2 - y), ang = Math.atan2(y2 - y, x2 - x);
      crackL.push({ s: [len + 0.6, 0.6, 14], p: [(x + x2) / 2, (y + y2) / 2, -6], c: 0x5b564c, rz: ang });
      waterL.push({ x: (x + x2) / 2, y: (y + y2) / 2, len: len + 0.8, ang, k, x0 });
      x = x2; y = y2;
    }
  });
  const cracks = colorMesh(chalkG, crackL, vcMat({ transparent: true })); cracks.castShadow = false;
  const leakMat = new THREE.MeshStandardMaterial({ color: 0x3f9be0, emissive: 0x1d6fd0, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
  const leaks = waterL.map(w => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 8), leakMat); m.position.set(w.x, w.y, ZA + 3.5); m.rotation.z = w.ang; m.userData = w; scene.add(m); return m; });
  const floodMat = new THREE.MeshStandardMaterial({ color: 0x3f9be0, emissive: 0x1d5fb0, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 });
  const flood = new THREE.Mesh(new THREE.BoxGeometry(260, RA * 2 - 0.6, RA * 2 - 0.8), floodMat); flood.position.set(0, NAIVE_Y, ZA); scene.add(flood);
  const sprays = []; for (let n = 0; n < 28; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), leakMat); scene.add(m); sprays.push(m); }

  // TBMs: 11 machines (UK: 3 seaward + 3 landward, FR: 3 seaward + 2 landward)
  const TB = [];
  const mkT = (lane, from, to, color) => { const L = lanes[lane]; const g = tbm(scene, L.R, color); const sp = new THREE.Mesh(new THREE.SphereGeometry(L.R * 1.25, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.6, depthWrite: false })); g.add(sp); sp.position.x = 1.3; const o = { g, lane, from, to, sp }; TB.push(o); return o; };
  const UK_C = 0xf2b632, FR_C = 0x4f8fd6;
  const tUA = mkT('A', SHAFT_UK, -30, UK_C), tUS = mkT('S', SHAFT_UK, -0.35, UK_C), tUB = mkT('B', SHAFT_UK, -30, UK_C);
  const tULA = mkT('A', SHAFT_UK, PORTAL_UK + 8, UK_C), tULS = mkT('S', SHAFT_UK, PORTAL_UK + 30, UK_C), tULB = mkT('B', SHAFT_UK, PORTAL_UK + 8, UK_C);
  const tFA = mkT('A', SHAFT_FR, 30, FR_C), tFS = mkT('S', SHAFT_FR, 0.35, FR_C), tFB = mkT('B', SHAFT_FR, 30, FR_C);
  const tFLA = mkT('A', SHAFT_FR, PORTAL_FR - 8, FR_C), tFLB = mkT('B', SHAFT_FR, PORTAL_FR - 8, FR_C);
  const placeT = (o, x, extraRot = 0, dy = 0) => {
    const L = lanes[o.lane], dir = Math.sign(o.to - o.from);
    o.g.position.set(x, L.f(x) + dy, L.z);
    o.g.rotation.set(0, dir > 0 ? 0 : Math.PI, dir * Math.atan(slope(L.f, x)) + extraRot);
  };
  const lasers = TB.map(o => { const m = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.5, 0, { material: new THREE.MeshBasicMaterial({ color: 0xff3b2a }) }); return m; });
  const setRod = (m, A, B) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), len = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.scale.set(1, Math.max(0.01, len), 1); };
  const fill = kit.box(scene, [16, 12, 9], 0x8f8a80, [0, 0, ZS], { center: true }); fill.visible = false;
  const flash = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.9 })); scene.add(flash); flash.visible = false;

  // trains
  const mkTrain = (n, open = -1) => {
    const cars = []; for (let i = 0; i < n; i++) cars.push(trainCar(scene, { front: i === 0, open: i === open, livery: 0xf2c14e, body: 0xf6f6f2, dark: 0x22303c }));
    return cars;
  };
  const train1 = mkTrain(5), train2 = mkTrain(4);
  const CAR = 12.4;
  const zDefault = lane => () => lanes[lane].z;
  function poseTrain(cars, headX, dir, zOf, yOf = floorY) {
    cars.forEach((c, i) => {
      const x = headX - dir * (i * CAR + 6.2), z = zOf(x);
      c.visible = true; c.position.set(x, yOf(x), z);
      const dz = zOf(x + 0.5 * dir) - zOf(x - 0.5 * dir);
      c.rotation.set(0, (dir > 0 ? 0 : Math.PI) - Math.atan2(dz, 1) * dir, dir * Math.atan(slope(yOf, x)));
    });
  }
  const hideTrain = cars => cars.forEach(c => (c.visible = false));
  // stuck-train warning lights + passengers
  const hazard = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2a })); scene.add(hazard);
  // piston-effect air arrows
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9fd8ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 });
  const arrows = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 10), arrowMat); m.rotation.z = -Math.PI / 2; scene.add(m); arrows.push(m); }

  // cross passages (every "375 m") and piston relief ducts (every "250 m") — compressed spacing
  const passMat = kit.mat(0xb5c4cf, { unique: true, emissive: 0x7fd0ff, emissiveIntensity: 0 });
  const passX = []; for (let x = -280; x <= 280; x += 24) if (Math.abs(x - XC) > 40 && Math.abs(x - XC2) > 40) passX.push(x);
  const passages = passX.map(x => [kit.rod(scene, [x, ty(x) - 1.5, ZA], [x, tyS(x) - 0.5, ZS], 1.0, 0, { material: passMat }), kit.rod(scene, [x, tyS(x) - 0.5, ZS], [x, ty(x) - 1.5, ZB], 1.0, 0, { material: passMat })]);
  const ductMat = kit.mat(0xd9823b, { unique: true, emissive: 0xff8a2b, emissiveIntensity: 0 });
  const ductX = []; for (let x = -268; x <= 268; x += 16) if (Math.abs(x - XC) > 40 && Math.abs(x - XC2) > 40 && !passX.includes(x)) ductX.push(x);
  const ducts = ductX.map(x => {
    const y0 = ty(x) + RA - 0.6, y1 = ty(x) + RA + 4.5;
    return [kit.rod(scene, [x, y0, ZA], [x, y1, ZA - 3], 0.75, 0, { material: ductMat }), kit.rod(scene, [x, y1, ZA - 3], [x, y1, ZB + 3], 0.75, 0, { material: ductMat }), kit.rod(scene, [x, y1, ZB + 3], [x, y0, ZB], 0.75, 0, { material: ductMat })];
  });
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const puffs = ductX.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), puffMat); scene.add(m); return m; });
  // dimension brackets
  const dimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dim = (x1, x2, y, z) => { const g = new THREE.Group(); scene.add(g); kit.rod(g, [x1, y, z], [x2, y, z], 0.25, 0, { material: dimMat }); kit.rod(g, [x1, y - 1.5, z], [x1, y + 1.5, z], 0.25, 0, { material: dimMat }); kit.rod(g, [x2, y - 1.5, z], [x2, y + 1.5, z], 0.25, 0, { material: dimMat }); g.visible = false; return g; };
  const P1 = passX.find(x => x >= -60), P2 = P1 + 24, CUT_G = P2 + 8;
  const dim375 = dim(P1, P2, Math.max(ty(P1), ty(P2)) + RA + 3, ZA + 2);
  const D1 = ductX.find(x => x >= -30), D2 = ductX.find(x => x > D1), CUT_I = D2 + 8;
  const dim250 = dim(D1, D2, Math.max(ty(D1), ty(D2)) + RA + 8, ZA - 3);

  // crossover cavern (UK) + simple French one
  const cav = new THREE.Group(); scene.add(cav);
  const cy = ty(XC), cs = Math.atan(slope(ty, XC));
  cav.position.set(XC, cy, (ZA + ZB) / 2); cav.rotation.z = cs;
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(56, 13, 34), shellMat); m.position.y = 2.2; cav.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })); e.position.copy(m.position); cav.add(e); }
  colorMesh(cav, [
    { s: [56, 0.6, 34], p: [0, -RA * 0.7, 0], c: 0x6e6a63 },
    { s: [56, 0.1, 2.2], p: [0, -RA * 0.7 + 0.35, ZA - (ZA + ZB) / 2], c: 0x3a3a3a }, { s: [56, 0.1, 2.2], p: [0, -RA * 0.7 + 0.35, ZB - (ZA + ZB) / 2], c: 0x3a3a3a },
    { s: Math.hypot(36, 24) > 0 ? [Math.hypot(36, 24), 0.1, 2.2] : [1, 1, 1], p: [0, -RA * 0.7 + 0.36, 0], c: 0x3a3a3a, ry: Math.atan2(24, 36) },
    ...[-26, 26].flatMap(x => [{ s: [1.2, 13, 1.2], p: [x, 2.2, 16.4], c: 0xbab3a6 }, { s: [1.2, 13, 1.2], p: [x, 2.2, -16.4], c: 0xbab3a6 }]),
  ]);
  const doors = [kit.box(cav, [0.8, 8, 9], 0xe86a5c, [0, 0, 0], { center: true }), kit.box(cav, [0.8, 8, 9], 0xe86a5c, [0, 0, 0], { center: true })];
  const barrier = new THREE.Group(); scene.add(barrier);
  for (let k = 0; k < 4; k++) kit.box(barrier, [0.5, 1.2, 0.5], 0xffffff, [0, 0.6 + k * 0.01, -1.6 + k * 1.05]);
  kit.box(barrier, [0.4, 0.5, 4.2], 0xe86a5c, [0, 1.3, 0]);
  const worker = kit.person(barrier, [3, 0, 0.8], 1); kit.box(worker, [0.5, 0.3, 0.5], 0xff8a2b, [0, 1.7, 0]);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa400 })); beacon.position.set(0, 2.1, 0); barrier.add(beacon);
  const cav2 = new THREE.Mesh(new THREE.BoxGeometry(50, 12, 34), shellMat); cav2.position.set(XC2, ty(XC2) + 2, (ZA + ZB) / 2); cav2.rotation.z = Math.atan(slope(ty, XC2)); scene.add(cav2);

  // Samphire Hoe: spoil becomes new land at the foot of the cliffs
  const hoe = new THREE.Group(); scene.add(hoe);
  const HX0 = COAST_UK, HX1 = COAST_UK + 46, HZ0 = -175, HZ1 = -70;
  const hoeFill = kit.box(hoe, [HX1 - HX0, 10, HZ1 - HZ0], 0xeeeadf, [(HX0 + HX1) / 2, -8, (HZ0 + HZ1) / 2]);
  const hoeGrass = kit.box(hoe, [HX1 - HX0 - 3, 0.6, HZ1 - HZ0 - 4], P.grass, [(HX0 + HX1) / 2 - 1.5, 2, (HZ0 + HZ1) / 2]);
  const seaWall = kit.box(hoe, [2.2, 7.5, HZ1 - HZ0 + 2], 0xb8b1a3, [HX1 + 1, -5, (HZ0 + HZ1) / 2]);
  const hoeTrees = []; for (let n = 0; n < 14; n++) hoeTrees.push(kit.tree(hoe, [HX0 + 6 + (n * 13) % 34, 2.4, HZ0 + 8 + (n * 23) % 90], 0.9 + (n % 3) * 0.3));
  const conv = kit.rod(scene, [SHAFT_UK + 4, LAND_UK + 3, ZS - 14], [HX0 + 20, 4, -120], 0.6, 0x6b6f73);
  const lumps = []; for (let n = 0; n < 16; n++) lumps.push(kit.box(scene, [1.6, 1.2, 1.6], 0xeeeadf, [0, 0, 0], { center: true }));
  const dumpers = []; for (let n = 0; n < 3; n++) { const g = new THREE.Group(); hoe.add(g); colorMesh(g, [{ s: [5, 2, 2.6], p: [0, 1.4, 0], c: 0xf2c14e }, { s: [1.8, 2.2, 2.4], p: [3.2, 1.5, 0], c: 0xf2c14e }, { s: [6, 0.6, 2.6], p: [0.5, 0.3, 0], c: 0x333333 }]); dumpers.push(g); }

  // Gus
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const gusBubble = kit.bubble(scene, 'Sea view?', [0, 0, 0], 1.0); gusBubble.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextBubble.visible = false;

  // labels
  const lbl50 = kit.label(scene, '50 km', [PORTAL_UK + 20, LAND_UK + 30, ZS], 9);
  const lblLeak = kit.label(scene, 'LEAKS!', [-20, seabed(-20) + 14, 0], 9, { color: '#ffe14a' });
  const lblMarl = kit.label(scene, 'CHALK MARL', [0, 0, 2], 10);
  const lblStuck = kit.label(scene, 'NO WAY OUT', [0, 0, 0], 4.2, { color: '#ff6b5a' });
  const lbl375 = kit.label(scene, '375 m', [(P1 + P2) / 2, 0, ZA + 2], 5);
  const lbl250 = kit.label(scene, '250 m', [(D1 + D2) / 2, 0, ZA - 3], 4.5);
  const lbl11 = kit.label(scene, '11 MACHINES', [0, 0, 0], 0.85);
  const lbl1990 = kit.label(scene, '1990', [0, 0, 0], 3.2);
  const lbl35 = kit.label(scene, '35 cm', [0, 0, 0], 2.6, { color: '#ffe14a' });
  const lblX = kit.label(scene, 'CROSSOVER', [XC, cy + 14, ZA + 4], 6);
  const lblRep = kit.label(scene, 'REPAIRS', [0, 0, 0], 4, { color: '#ffb347' });
  const lblHoe = kit.label(scene, '4.9 million m³', [(HX0 + HX1) / 2, 34, -110], 9);
  const title = kit.label(scene, 'CHANNEL TUNNEL', [0, 0, 0], 0.9);
  const sub = kit.label(scene, 'Folkestone – Calais · 1994', [0, 0, 0], 0.5);
  const allLabels = [lbl50, lblLeak, lblMarl, lblStuck, lbl375, lbl250, lbl11, lbl1990, lbl35, lblX, lblRep, lblHoe, title, sub];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { if (t >= a && t < b) pop(o, t, a); else o.visible = false; };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // timing anchors
  const tLaunch = T0(12) + 0.2, tTouch = at(/touch/i, T0(14), T0(14) + 2.2);
  const driveP = t => { const u = clamp((t - tLaunch) / (tTouch - tLaunch)); return 1 - Math.pow(1 - u, 2.4); };
  const tDig = T0(15) + 0.2;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // x-ray amount: underground beats
    const xr = (t >= T0(1) && t < T0(18)) || (t >= T0(19) && t < T0(20)) ? 1 : 0;
    chalkF.opacity = lerp(1, 0.16, xr); marlF.opacity = lerp(1, 0.42, xr); gaultF.opacity = lerp(1, 0.4, xr); waterF.opacity = lerp(0.8, 0.3, xr);
    dotMat.opacity = lerp(1, 0.2, xr); cracks.material.opacity = lerp(1, 0.7, xr);
    [chalkF, marlF, gaultF].forEach(m => (m.depthWrite = xr < 0.5));
    const lin = xr > 0.5 && !inS(t, 16) ? 0.45 : 1;
    [liningMat, servMat, naiveMat].forEach(m => { m.opacity = lin; m.transparent = lin < 1; m.depthWrite = lin >= 1; });
    // camera-area sun
    const sx = t < T0(1) ? -600 : (t >= T0(18) && t < T0(19)) ? -250 : (t >= T0(20)) ? -520 : 0;
    focusSun(sx, -40);

    // --- tube states ---
    const naiveOn = t >= T0(1) && t < T0(4);
    naive.set(naiveOn ? lerp(PORTAL_UK, PORTAL_FR, prog(t, T0(1) + 0.15, D(1) * 0.85, ease.inOut)) : PORTAL_UK);
    const fk = prog(t, T0(3) + 1.0, 1.6);
    naiveMat.emissiveIntensity = 0; naiveMat.color.set(0xd8d3c8).lerp(new THREE.Color(0x4aa3e8), inS(t, 3) ? fk : 0);
    let rA = FULL, rS = FULL, rB = FULL;
    if (t < T0(1)) { rA = FULL; rS = FULL; rB = FULL; }
    else if (t < T0(6)) { rA = NONE; rS = NONE; rB = NONE; }
    else if (t < T0(8)) {
      const tx = inS(t, 6) ? lerp(-250, -60, prog(t, T0(6), D(6) + 0.3, ease.linear)) - 11 : 0;
      rA = { ukL: PORTAL_UK, ukS: tx, frS: inS(t, 6) ? SHAFT_FR : 0, frL: PORTAL_FR }; rS = NONE; rB = NONE;
    } else if (t < T0(10)) {
      const g = prog(t, T0(8) + 0.1, 0.9, ease.out);
      rA = { ukL: PORTAL_UK, ukS: CUT_G, frS: SHAFT_FR, frL: PORTAL_FR };
      rS = { ukL: PORTAL_UK, ukS: lerp(SHAFT_UK, CUT_G, g), frS: SHAFT_FR, frL: PORTAL_FR }; rB = rS;
    } else if (t < T0(11)) { rA = FULL; rS = FULL; rB = FULL;
    } else if (t < T0(12)) {
      rA = { ukL: PORTAL_UK, ukS: CUT_I, frS: SHAFT_FR, frL: PORTAL_FR }; rS = rA; rB = rA;
    } else if (t < T0(15) + 0.2) {
      const p = driveP(t);
      const rx = (o) => { const x = lerp(o.from, o.to, p), d = Math.sign(o.to - o.from); return d > 0 ? Math.max(o.from, x - 11) : Math.min(o.from, x + 11); };
      rA = { ukL: rx(tULA), ukS: rx(tUA), frS: rx(tFA), frL: rx(tFLA) };
      rS = { ukL: rx(tULS), ukS: rx(tUS), frS: rx(tFS), frL: SHAFT_FR };
      rB = { ukL: rx(tULB), ukS: rx(tUB), frS: rx(tFB), frL: rx(tFLB) };
    }
    setLane('A', rA); setLane('S', rS); setLane('B', rB);
    if (t >= T0(15) + 0.2 && t < T0(16)) setLane('S', FULL);
    const clipOn = t >= T0(17);
    clipMats.forEach(m => { const want = clipOn ? cavPlanes : null; if (m.clippingPlanes !== want) { m.clippingPlanes = want; m.needsUpdate = true; } });

    // --- S2-S3 leaks + flood ---
    const leakOn = t >= T0(2) && t < T0(4) + 0.4;
    leaks.forEach(m => {
      const w = m.userData, ka = prog(t, T0(2) + 0.25 + w.k * 0.22 + (w.x0 + 100) / 600, 0.35, ease.out);
      m.visible = leakOn && ka > 0.01; m.scale.set(w.len * ka, 1 + 0.25 * Math.sin(t * 20 + w.x0), 1);
    });
    sprays.forEach((m, n) => {
      const x0 = crackX[n % crackX.length], ph = ((t * 1.8 + n * 0.37) % 1);
      m.visible = leakOn && t > T0(2) + 1.0;
      m.position.set(x0 + Math.sin(n * 3.1) * 2.5 * ph, NAIVE_Y + RA - 0.6 - ph * (RA * 1.6), ZA + Math.cos(n * 1.7) * 1.8);
      m.scale.setScalar(1 - ph * 0.5);
    });
    flood.visible = inS(t, 3) && fk > 0.01;
    if (flood.visible) { flood.scale.set(fk, Math.max(0.05, fk), 1); flood.position.set(0, NAIVE_Y - (RA - 0.3) * (1 - fk), ZA); }
    cracks.visible = t >= T0(1) && t < T0(6);
    cracks.material.opacity = t >= T0(2) ? lerp(1, 0.75, xr) : 0.35;

    // --- S4-S5 layers part, marl glows ---
    const split = inS(t, 4, 5) ? prog(t, T0(4) + 0.05, 0.6, ease.out) * (1 - prog(t, T0(5) + 0.9, 0.8, ease.inOut)) : 0;
    chalkG.position.y = 9 * split; gaultG.position.y = -9 * split;
    marlF.emissiveIntensity = inS(t, 4, 6) ? (inS(t, 4) ? 0.45 * prog(t, T0(4) + 0.3, 0.5) : 0.35 + 0.15 * Math.sin(t * 5)) : (inS(t, 19) ? 0.15 : 0);
    const mx = 0;
    lblMarl.position.set(mx, mc(mx) + MH + 10 + 9 * split, 2);
    showPop(lblMarl, t, T0(5) + 0.9, T0(6));

    // --- TBMs ---
    TB.forEach((o, n) => { o.g.visible = false; lasers[n].visible = false; });
    if (inS(t, 6)) {
      const tx = lerp(-250, -60, prog(t, T0(6), D(6) + 0.3, ease.linear));
      tUA.g.visible = true; placeT(tUA, tx);
      tUA.g.userData.head.rotation.x = t * 6; tUA.sp.material.opacity = 0.35 + 0.3 * Math.sin(t * 30);
    }
    if (t >= tLaunch && t < T0(16)) {
      const p = driveP(t);
      TB.forEach((o, n) => {
        const st = tLaunch + n * 0.12; if (t < st) return;
        if (t >= tDig + 3.4 && (o === tFS || o === tUS)) return;
        let x = lerp(o.from, o.to, p);
        o.g.visible = true; placeT(o, x);
        const moving = p < 0.999;
        o.g.userData.head.rotation.x = moving ? t * 7 : o.g.userData.head.rotation.x;
        o.sp.visible = moving; o.sp.material.opacity = 0.3 + 0.3 * Math.sin(t * 30 + n);
        if (moving) { lasers[n].visible = t < T0(15); const L = lanes[o.lane], dir = Math.sign(o.to - o.from); setRod(lasers[n], [o.from, L.f(o.from) + 1.5, L.z], [x - dir * 12, L.f(x - dir * 12) + 1.5, L.z]); }
      });
      // S15: the British service machine backs off, dives under the tunnel and gets buried
      if (t >= tDig) {
        const k1 = prog(t, tDig, 0.7, ease.inOut), k2 = prog(t, tDig + 0.7, 1.9, ease.inOut);
        const x = -0.35 - 14 * k1 + 10 * k2;
        placeT(tUS, x, -0.75 * Math.sin(Math.PI * 0.5 * k2), -15 * k2);
        tUS.g.userData.head.rotation.x = t * 7; tUS.sp.visible = k2 > 0 && k2 < 1;
        tFS.g.visible = t < tDig + 0.4;
      }
    }
    fill.visible = t >= tDig + 2.5 && t < T0(16);
    if (fill.visible) { const k = prog(t, tDig + 2.5, 0.6, ease.back); fill.scale.set(1, Math.max(0.01, k), 1); fill.position.set(-4, tyS(-4) - 15, ZS); }
    flash.visible = t >= tTouch && t < tTouch + 0.7;
    if (flash.visible) { const k = (t - tTouch) / 0.7; flash.position.set(0, tyS(0), ZS); flash.scale.setScalar(0.4 + 2.2 * k); flash.material.opacity = 0.9 * (1 - k); }

    // --- trains ---
    hideTrain(train1); hideTrain(train2); hazard.visible = false;
    if (t < T0(1)) poseTrain(train1, lerp(-700, -505, prog(t, 0, T0(1), ease.linear)), 1, zDefault('A'));
    if (t < T0(1)) poseTrain(train2, lerp(-480, -760, prog(t, 0, T0(1), ease.linear)), -1, zDefault('B'));
    if (inS(t, 7)) {
      const hx = -60 + 6 * (1 - prog(t, T0(7), 0.6, ease.out)); poseTrain(train1, hx, 1, zDefault('A'));
      hazard.visible = Math.sin(t * 14) > 0; hazard.position.set(hx + 1.5, floorY(hx) + 3.3, ZA + 1.2);
    }
    if (inS(t, 10)) {
      const hx = lerp(-95, -10, prog(t, T0(10), D(10) + 0.2, ease.linear)); poseTrain(train1, hx, 1, zDefault('A'));
      arrows.forEach((m, n) => {
        const ph = ((t * 1.6 + n / arrows.length) % 1), x = hx + 4 + ph * 26;
        m.visible = true; m.position.set(x, ty(x) + (n % 3 - 1) * 1.6, ZA + (n % 2 ? 1 : -1) * 1.2); m.rotation.z = -Math.PI / 2 + Math.atan(slope(ty, x));
        m.scale.setScalar(0.6 + 0.6 * (1 - ph) * prog(t, T0(10) + 0.2, 0.6));
      });
    } else arrows.forEach(m => (m.visible = false));
    if (inS(t, 11)) poseTrain(train1, lerp(CUT_I - 75, CUT_I - 16, prog(t, T0(11), D(11), ease.linear)), 1, zDefault('A'));
    // S16 Gus rides the nose of the first train
    let gusOn = false;
    if (inS(t, 16)) {
      const hx = lerp(-125, -40, prog(t, T0(16), D(16) + 0.2, ease.linear)); poseTrain(train1, hx, 1, zDefault('A'));
      const nx = hx + 1.9, ny = floorY(nx) + 1.95;
      gusOn = true; gus.scale.setScalar(0.95); gus.position.set(nx, ny, ZA + 0.2); gus.rotation.set(0, 0.35 + Math.sin(t * 3) * 0.35, Math.atan(slope(ty, nx)));
      gus.userData.flap(t, Math.sin(t * 2.3) > 0.6);
      gusBubble.position.set(nx - 0.6, ny + 2.2, ZA + 0.4);
      showPop(gusBubble, t, T0(16) + 1.2, T0(17));
    } else gusBubble.visible = false;
    // S17 crossover
    const xa = XC - 18, xb = XC + 18;
    const zX = x => lerp(ZA, ZB, sm((x - xa) / (xb - xa)));
    if (inS(t, 17)) {
      const hx = lerp(XC - 70, XC + 72, prog(t, T0(17), D(17) * 0.85, ease.inOut)); poseTrain(train1, hx, 1, zX);
      poseTrain(train2, lerp(XC + 140, XC + 40, prog(t, T0(17), D(17), ease.out)), -1, zDefault('B'));
    }
    cav.visible = t >= T0(17); cav2.visible = t >= T0(17);
    const dk = prog(t, T0(17) + D(17) * 0.62, 0.8, ease.inOut);
    doors[0].position.set(0, lerp(9.5, 1.5, dk), lerp(-9, -4.5, 0)); doors[1].position.set(0, lerp(9.5, 1.5, dk), 4.5);
    barrier.visible = t >= T0(17) + D(17) * 0.66; barrier.position.set(XC + 34, floorY(XC + 34), ZA); barrier.rotation.z = Math.atan(slope(ty, XC + 34));
    beacon.visible = Math.sin(t * 12) > 0;
    showPop(lblX, t, T0(17) + 0.3, T0(17) + D(17) * 0.66);
    lblRep.position.set(XC + 34, floorY(XC + 34) + 9, ZA + 3); showPop(lblRep, t, T0(17) + D(17) * 0.7, T0(18));
    // S19-S20 hero trains
    if (inS(t, 19)) { poseTrain(train1, lerp(-200, -80, prog(t, T0(19), D(19), ease.linear)), 1, zDefault('A')); poseTrain(train2, lerp(140, 30, prog(t, T0(19), D(19), ease.linear)), -1, zDefault('B')); }
    if (t >= T0(20)) poseTrain(train1, lerp(-610, -470, prog(t, T0(20), 2.4, ease.linear)), 1, zDefault('A'));

    // --- passages + ducts ---
    const passOn = (t >= T0(9) && t < T0(12)) || (t >= T0(16) && t < T0(17)) || (t >= T0(19) && t < T0(20));
    passages.forEach((pr, n) => {
      const k = inS(t, 9) ? prog(t, T0(9) + 0.4 + Math.abs(passX[n] - P1) / 140, 0.4, ease.out) : 1;
      const okx = !inS(t, 8, 9) || passX[n] < CUT_G - 2;
      pr.forEach(r => kit.growRod(r, passOn && okx ? k : 0));
    });
    passMat.emissiveIntensity = inS(t, 9) ? 0.5 + 0.4 * Math.sin(t * 6) : 0;
    const ductOn = (t >= T0(11) && t < T0(12)) || (t >= T0(19) && t < T0(20));
    ducts.forEach((d, n) => {
      const k = inS(t, 11) ? prog(t, T0(11) + 0.2 + Math.abs(ductX[n] - D1) / 160, 0.6, ease.out) : 1;
      const okd = !inS(t, 11) || ductX[n] < CUT_I - 2;
      d.forEach((r, j) => kit.growRod(r, ductOn && okd ? clamp(k * 3 - j) : 0));
      const pf = puffs[n], ph = ((t - T0(11)) * 0.9 + n * 0.13) % 1;
      pf.visible = inS(t, 11) && t > T0(11) + 1.3 && okd;
      if (pf.visible) {
        const x = ductX[n], y0 = ty(x) + RA - 0.6, y1 = ty(x) + RA + 4.5;
        const pts = [[x, y0, ZA], [x, y1, ZA - 3], [x, y1, ZB + 3], [x, y0, ZB]], s3 = ph * 3, i = Math.min(2, Math.floor(s3)), f = s3 - i;
        pf.position.set(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f), lerp(pts[i][2], pts[i + 1][2], f));
      }
    });
    ductMat.emissiveIntensity = inS(t, 11) ? 0.3 + 0.3 * Math.sin(t * 6) : 0;
    dim375.visible = t >= at(/375|three/i, T0(9) + 2, T0(9) + 3) - 0.1 && t < T0(10);
    lbl375.position.y = Math.max(ty(P1), ty(P2)) + RA + 7.5;
    showPop(lbl375, t, at(/375|three/i, T0(9) + 2, T0(9) + 3), T0(10));
    dim250.visible = t >= at(/250|two/i, T0(11) + 1, T0(11) + 2) - 0.1 && t < T0(12);
    lbl250.position.y = Math.max(ty(D1), ty(D2)) + RA + 12.5;
    showPop(lbl250, t, at(/250|two/i, T0(11) + 1, T0(11) + 2), T0(12));

    // --- S12-S14 labels ---
    lbl1990.position.set(-3, tyS(0) + 6.5, ZS + 2); showPop(lbl1990, t, T0(14) + 0.15, tTouch + 0.2);
    lbl35.position.set(0, tyS(0) + 6.5, ZS + 2); showPop(lbl35, t, at(/^35|thirty/i, tTouch - 0.5, tTouch + 0.6), T0(15));

    // --- S7 label ---
    lblStuck.position.set(-80, floorY(-80) + 11, ZA + 2); showPop(lblStuck, t, T0(7) + 0.9, T0(8));
    // --- S3 leak label ---
    showPop(lblLeak, t, T0(3) + 0.4, T0(4));
    // --- S0 label ---
    { const hx = lerp(-700, -505, clamp(t / T0(1))); lbl50.position.set(hx - 14, LAND_UK + 15, ZA - 6); }
    showPop(lbl50, t, at(/^50|fifty/i, 0, 1.0), T0(1));

    // --- S18 Samphire Hoe ---
    const hk = inS(t, 18) ? prog(t, T0(18) + 0.3, D(18) * 0.75, ease.inOut) : t >= T0(19) ? 1 : 0;
    hoe.visible = t >= T0(18);
    hoeFill.scale.y = Math.max(0.01, hk); hoeFill.position.y = -8 + 5 * hk;   // bottom stays at -8, top rises to 2
    hoeGrass.visible = hk > 0.85; hoeGrass.scale.set(1, 1, Math.max(0.01, prog(t, T0(18) + D(18) * 0.7, 0.8)));
    hoeTrees.forEach((tr, n) => { const k = prog(t, T0(18) + D(18) * 0.75 + n * 0.08, 0.4, ease.back); tr.visible = hk > 0.9 && k > 0.01; tr.scale.setScalar(Math.max(0.01, k) * (0.9 + (n % 3) * 0.3)); });
    seaWall.visible = hoe.visible;
    conv.visible = inS(t, 18);
    lumps.forEach((b, n) => { const u = ((t * 0.35 + n / lumps.length) % 1); b.visible = conv.visible; b.position.set(lerp(SHAFT_UK + 4, HX0 + 20, u), lerp(LAND_UK + 4, 5, u), lerp(ZS - 14, -120, u)); b.rotation.y = n; });
    dumpers.forEach((g, n) => { const u = ((t * 0.12 + n / 3) % 1); g.visible = hk > 0.3; g.position.set(HX0 + 12 + n * 9, -3.5 + 5.5 * hk, lerp(HZ0 + 12, HZ1 - 12, n % 2 ? u : 1 - u)); g.rotation.y = (n % 2 ? -1 : 1) * Math.PI / 2; });
    showPop(lblHoe, t, at(/million|five/i, T0(18) + 1, T0(18) + 2.2), T0(19));

    // --- Gus finale ---
    if (t >= T0(20) - 0.2) {
      gusOn = true; const k = prog(t, T0(20) - 0.2, 1.3, ease.out);
      const px = PORTAL_UK + 0.2, py = LAND_UK + 0.8 + 14.2, pz = ZA - 2;
      gus.scale.setScalar(2.2); gus.position.set(px + lerp(-40, 0, k), py + lerp(24, 0, k), pz + lerp(20, 0, k));
      gus.rotation.set(0, -0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      nextBubble.position.set(px - 1, py + 4.2, pz + 1);
      showPop(nextBubble, t, T0(20) + 0.6, 1e9);
    } else nextBubble.visible = false;
    gus.visible = gusOn;

    // terminal life
    queue.forEach((c, n) => { c.position.x = wrap(-36 + (n >> 1) * 9 + t * 3.5, -40, 40); });
    crowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = wrap(x0 + t * (1.2 + (n % 4) * 0.3) * (n % 2 ? 1 : -1), -30, 30); });
    // titles
    title.visible = false; sub.visible = false;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const hdr = x => [x, ty(x), 0];
  // A: hook — camera rides ahead of the train, looking back at its nose
  dir.follow(0, (t, u) => { const hx = lerp(-700, -505, clamp(t / T0(1))); return { pos: [hx + lerp(26, 15, u), LAND_UK + lerp(6.5, 4.8, u), ZA + lerp(12, 8, u)], look: [hx - 6, LAND_UK + 3.2, ZA - 2] }; });
  // B: naive tube grows across (front view of the cut)
  dir.follow(T0(1), (t, u) => { const fx = lerp(PORTAL_UK, PORTAL_FR, prog(t, T0(1) + 0.15, D(1) * 0.85, ease.inOut)); const cx = clamp(fx, -300, 300); return { pos: [cx - 55, -12, 125], look: [cx + 5, -40, -20] }; });
  // C: leaks
  dir.add({ t0: T0(2), from: { pos: [-62, -14, 70], look: [-18, -30, -10] }, to: { pos: [-26, -26, 44], look: [-10, -33, -10] }, push: 0.05, drift: 0.2 });
  // D: layers part, marl
  dir.add({ t0: T0(4), from: { pos: [55, -26, 125], look: [0, -50, -30] }, to: { pos: [22, -48, 70], look: [-6, mc(-6) + 5, -30] }, push: 0.05, drift: 0.25 });
  // E: TBM follows the layer
  dir.follow(T0(6), (t, u) => { const tx = lerp(-250, -60, prog(t, T0(6), D(6) + 0.3, ease.linear)); return { pos: [tx - 30 + 10 * u, ty(tx) + 8, 36], look: [tx - 7, ty(tx) + 5, ZA] }; });
  // F: stuck train
  dir.add({ t0: T0(7), from: { pos: [-34, ty(-70) + 10, 44], look: [-75, floorY(-75) + 7, ZA] }, to: { pos: [-58, ty(-70) + 6, 25], look: [-78, floorY(-78) + 5, ZA] }, push: 0.05, drift: 0.2 });
  // G: three tunnels, seen from their open ends + cross passages
  dir.add({ t0: T0(8), from: { pos: [CUT_G + 34, ty(CUT_G) + 15, 34], look: [CUT_G - 18, ty(CUT_G) + 4, ZS] }, to: { pos: [CUT_G + 16, ty(CUT_G) + 11, 22], look: [CUT_G - 24, ty(CUT_G) + 4, ZS] }, push: 0.05, drift: 0.3 });
  // H: piston effect — follow the train
  dir.follow(T0(10), (t, u) => { const hx = lerp(-95, -10, prog(t, T0(10), D(10) + 0.2, ease.linear)); return { pos: [hx + 6, ty(hx) + 5, 19], look: [hx + 12, ty(hx + 12) + 3.5, ZA] }; });
  // I: relief ducts, from the open ends
  dir.add({ t0: T0(11), from: { pos: [CUT_I + 30, ty(CUT_I) + 16, 20], look: [CUT_I - 16, ty(CUT_I) + 7, ZS] }, to: { pos: [CUT_I + 16, ty(CUT_I) + 12, 6], look: [CUT_I - 22, ty(CUT_I) + 7, ZS] }, push: 0.05, drift: 0.3 });
  // J: machines launch (follow the British trio, pull back toward mid-channel)
  dir.follow(T0(12), (t, u) => { const xU = lerp(SHAFT_UK, 0, driveP(t)), e = u * u; return { pos: [xU + 4 + 150 * e, ty(xU) + 12 + 40 * e, 46 + 240 * e], look: [xU + 10 + 120 * e, ty(xU) + 6 + 8 * e, ZS] }; });
  // K: breakthrough close-up (service tunnel at mid-channel)
  dir.add({ t0: T0(14), from: { pos: [-10, tyS(0) + 7, 30], look: [0, tyS(0) + 4, ZS] }, to: { pos: [4, tyS(0) + 4, 18], look: [0, tyS(0) + 2.5, ZS] }, push: 0.03, drift: 0.25 });
  // L: British machine buried
  dir.add({ t0: T0(15), from: { pos: [-30, tyS(-6) + 4, 40], look: [-8, tyS(-6) - 3, ZS] }, to: { pos: [-20, tyS(-6) - 2, 28], look: [-6, tyS(-6) - 6, ZS] }, push: 0.03, drift: 0.2 });
  // M: Gus on the train nose, inside the tunnel
  dir.follow(T0(16), (t, u) => {
    const hx = lerp(-125, -40, prog(t, T0(16), D(16) + 0.2, ease.linear)), nx = hx + 1.9, cxp = nx + lerp(7.5, 5.5, u);
    return { pos: [cxp, ty(cxp) + 0.4, ZA + 1.9], look: [nx, floorY(nx) + 2.6, ZA] };
  });
  // N: crossover cavern
  dir.add({ t0: T0(17), from: { pos: [XC - 48, cy + 18, 46], look: [XC - 4, cy + 5, (ZA + ZB) / 2] }, to: { pos: [XC + 22, cy + 13, 36], look: [XC + 10, cy + 5, (ZA + ZB) / 2] }, push: 0.03, drift: 0.2 });
  // O: Samphire Hoe
  dir.add({ t0: T0(18), from: { pos: [-150, 40, -20], look: [-250, 0, -120] }, to: { pos: [-190, 22, -55], look: [-252, 2, -118] }, push: 0.03, drift: 0.25 });
  // P: golden hero cutaway
  dir.add({ t0: T0(19), from: { pos: [-390, 15, 330], look: [-60, -45, -20] }, to: { pos: [-170, -8, 220], look: [0, -45, -20] }, ease: ease.inOut, push: 0, drift: 0.1 });
  // Q: Gus on the portal, train dives in
  dir.add({ t0: T0(20), from: { pos: [PORTAL_UK - 24, LAND_UK + 21, ZA + 16], look: [PORTAL_UK, LAND_UK + 15.5, ZA - 2] }, to: { pos: [PORTAL_UK - 13, LAND_UK + 19.5, ZA + 8], look: [PORTAL_UK, LAND_UK + 16, ZA - 2] }, push: 0, drift: 0.3 });

  // HUD title (screen-fixed, top of frame) after the camera is placed
  const tanH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const hud = (s, ndcY, dist = 10) => {
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    s.position.copy(camera.position).addScaledVector(f, dist).addScaledVector(up, ndcY * dist * tanH());
  };
  dir.after(t => {
    if (t >= T0(19) + 0.5 && t < T0(20)) {
      pop(title, t, T0(19) + 0.5); pop(sub, t, T0(19) + 1.0);
      hud(title, 0.70); hud(sub, 0.46);
    } else { title.visible = false; sub.visible = false; }
    const t11 = at(/^11|eleven/i, T0(13), T0(13));
    if (t >= t11 && t < T0(14)) { pop(lbl11, t, t11); hud(lbl11, 0.66); } else lbl11.visible = false;
  });
  dir.after(bandGuard(camera, allLabels.filter(l => l !== title && l !== sub && l !== lbl11).concat([gusBubble, nextBubble]), 0.2));

  // punch-zooms on the punchlines and the numbers
  dir.punch([at(/^50|fifty/i, 0, 1), T0(2), T0(4), at(/375|three/i, T0(9) + 2), at(/250|two/i, T0(11) + 1), at(/^11|eleven/i, T0(13)), at(/^35|thirty/i, T0(14)), at(/million|five/i, T0(18) + 1), T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^50|fifty/i, 0, 1), T0(3) + 0.4, T0(5) + 0.9, T0(7) + 0.9, at(/375|three/i, T0(9) + 2), at(/250|two/i, T0(11) + 1), at(/^11|eleven/i, T0(13)), T0(17) + 0.3, at(/million|five/i, T0(18) + 1), T0(19) + 0.5, T0(16) + 1.2, T0(20) + 0.6]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tTouch, type: 'ding' }, { t: tDig + 2.5, type: 'thud' }, { t: T0(17) + D(17) * 0.62 + 0.8, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`channel-tunnel: ${passX.length} passages, ${ductX.length} ducts, mc(0)=${mc(0).toFixed(1)}, ty(XC)=${cy.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

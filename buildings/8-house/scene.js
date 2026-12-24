// 8 House (8Tallet), Ørestad, Copenhagen — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, G, pinchF, deform, tiltD, Htilt, Hof, makeSlices, place, metroCar, bike, bird } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const { AX, AZ, DP, FL } = G;

  // ---------------- world: Ørestad edge — metro, streets, canal, Kalvebod Fælled marsh ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, -0.05, 0]);
  kit.plane(scene, [3000, 800], 0xa6c477, [0, 0.0, 530]);                    // Kalvebod Fælled
  kit.plane(scene, [32, 3000], P.water, [-135, 0.04, 0]);                     // canal
  kit.plane(scene, [3000, 14], 0x5d6166, [0, 0.03, -122]);                    // north street
  kit.plane(scene, [14, 520], 0x5d6166, [85, 0.03, -130]);                     // east street
  kit.plane(scene, [3000, 6], 0xcfc6b4, [0, 0.02, -111]);                     // sidewalk
  for (let x = -790; x < 800; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.04, -122]);
  for (let z = -380; z < 120; z += 12) kit.box(scene, [0.4, 0.04, 5], 0xf4f2ec, [85, 0.04, z]);
  kit.city(scene, [-520, -700, 520, -190], { seed: 8, minH: 12, maxH: 45, cell: 26, fill: 0.85 });
  kit.city(scene, [112, -175, 520, -60], { seed: 9, minH: 8, maxH: 30, cell: 26, fill: 0.7 });
  kit.city(scene, [-700, -500, -160, 100], { seed: 10, minH: 8, maxH: 26, cell: 26, fill: 0.6 });
  // marsh ponds, reeds
  const rp = rng(21);
  for (let n = 0; n < 9; n++) { const m = kit.plane(scene, [20 + rp() * 40, 12 + rp() * 25], 0x79b5c9, [-250 + rp() * 500, 0.03, 170 + rp() * 250]); m.rotation.z = rp() * 3; }
  { const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 2.4, 5), kit.mat(0x7f9a4a), 700), d = new THREE.Object3D(), rr = rng(33);
    for (let n = 0; n < 700; n++) { d.position.set(-320 + rr() * 640, 1.1, 128 + rr() * 260); d.scale.setScalar(0.6 + rr() * 0.9); d.updateMatrix(); reeds.setMatrixAt(n, d.matrix); }
    scene.add(reeds); }
  const rT = rng(5);
  for (let x = -300; x < 300; x += 14) kit.tree(scene, [x + rT() * 4, 0, -106], 1.0 + rT() * 0.4);
  for (let z = -100; z < 110; z += 14) kit.tree(scene, [70, 0, z + rT() * 4], 1.0 + rT() * 0.4);
  for (let z = -300; z < 300; z += 16) kit.tree(scene, [-112, 0, z + rT() * 6], 1.1 + rT() * 0.4);
  for (let n = 0; n < 40; n++) kit.tree(scene, [-150 + rT() * 300, 0, 118 + rT() * 30], 1.0 + rT() * 0.6);

  // elevated metro (viaduct + two trains)
  const VZ = -145, VY = 8;
  kit.box(scene, [1800, 1.2, 11], 0xcfcac0, [0, VY - 1.2, VZ]);
  for (let x = -880; x < 900; x += 36) kit.box(scene, [2, VY - 1.2, 4], 0xbdb7ac, [x, 0, VZ]);
  for (const z of [VZ - 5.2, VZ + 5.2]) kit.box(scene, [1800, 1.0, 0.3], 0xa8a39a, [0, VY, z]);
  const trains = [{ z: VZ - 2.4, v: 24, x0: -34, dir: 1 }, { z: VZ + 2.4, v: -21, x0: 22, dir: -1 }].map(tr => {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 4; k++) { const c = metroCar(kit, g); c.position.set(-k * 18.6, VY + 0.2, 0); }
    if (tr.dir < 0) g.rotation.y = Math.PI;
    return { ...tr, g };
  });
  on(t => trains.forEach(tr => { const x = tr.x0 + tr.v * t; const L = 1100; tr.g.position.set(((x + L / 2) % L + L) % L - L / 2, 0, tr.z); }));

  // cars on the two streets
  const cars = [];
  for (let n = 0; n < 18; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7]), lane: n % 2, s0: n * 47, v: 11 + (n % 3) * 2, st: 'N' });
  for (let n = 0; n < 10; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % 7]), lane: n % 2, s0: n * 53, v: 10 + (n % 3) * 2, st: 'E' });
  on(t => cars.forEach(c => {
    const s = ((c.s0 + c.v * t) % 520 + 520) % 520;
    if (c.st === 'N') { const x = c.lane ? 260 - s : -260 + s; c.g.position.set(x, 0, c.lane ? -118.5 : -125.5); c.g.rotation.y = c.lane ? Math.PI : 0; }
    else { const z = c.lane ? -380 + s : 120 - s; c.g.position.set(c.lane ? 88.5 : 81.5, 0, z); c.g.rotation.y = c.lane ? -Math.PI / 2 : Math.PI / 2; }
  }));
  // sidewalk walkers
  const walkers = kit.crowd(scene, 36, [-200, -113, 200, -109], 0, 4).map((p, n) => ({ p, x0: p.position.x, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.3) }));
  on(t => walkers.forEach((w, n) => { w.p.position.x = ((w.x0 + w.v * t + 200) % 400 + 400) % 400 - 200; w.p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));
  const eastWalk = kit.crowd(scene, 16, [62, -90, 74, 90], 0, 14).map((p, n) => ({ p, z0: p.position.z, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3) }));
  on(t => eastWalk.forEach((w, n) => { w.p.position.z = ((w.z0 + w.v * t + 100) % 200 + 200) % 200 - 100; w.p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));
  // canal boats
  const boats = [0, 1, 2].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [3, 0.6, 7], [0xe86a5c, 0xffffff, 0x4f8fd6][n], [0, 0, 0]); kit.person(g, [0, 0.5, 0.5], 0.9); return { g, z0: n * 160, v: n % 2 ? -4 : 5 }; });
  on(t => boats.forEach((b, n) => { b.g.position.set(-135 + (n - 1) * 7, 0.05, ((b.z0 + b.v * t + 300) % 600 + 600) % 600 - 300); }));
  // birds over the marsh
  const birds = [];
  for (let n = 0; n < 12; n++) { const b = bird(kit, scene); b.g.scale.setScalar(1.6); birds.push({ ...b, c: [-60 + (n % 4) * 40, 150 + (n % 3) * 40], r: 12 + (n % 5) * 5, y: 16 + (n % 4) * 4, w: 0.35 + (n % 3) * 0.1 }); }
  on(t => birds.forEach((b, n) => { const a = t * b.w + n; b.g.position.set(b.c[0] + Math.cos(a) * b.r, b.y + Math.sin(t + n) * 1.5, b.c[1] + Math.sin(a) * b.r); b.g.rotation.y = -a; b.wings.forEach(w => (w.rotation.x = Math.sin(t * 9 + n) * 0.6 * w.userData.s)); }));

  // the empty lot (S0)
  const lot = kit.plane(scene, [130, 216], 0xb59a78, [0, 0.06, 0]);
  const stakes = [];
  for (let n = 0; n < 24; n++) { const k = n / 24, per = k * 4; const e = Math.floor(per), f = per - e; const pts = [[-62, -105], [62, -105], [62, 105], [-62, 105], [-62, -105]]; const x = lerp(pts[e][0], pts[e + 1][0], f), z = lerp(pts[e][1], pts[e + 1][1], f); stakes.push(kit.box(scene, [0.4, 1.6, 0.4], 0xff6b3d, [x, 0, z])); }

  // ---------------- the block: wall slices (instanced) ----------------
  const slices = makeSlices(), NSL = slices.length;
  const inPassage = s => !s.corner && (s.side === 'E' || s.side === 'W') && Math.abs(s.c0[1]) < 4.6;
  const inKnot = s => !s.corner && (s.side === 'E' || s.side === 'W') && Math.abs(s.c0[1]) < 14;
  const greenRoof = s => (s.side === 'S' && s.c0[0] < 20) || (s.side === 'W' && s.c0[1] > -20) || s.name === 'SW';
  const glassMat = kit.mat(0x5f7d96, { unique: true, roughness: 0.3, metalness: 0.2 });
  const officeMat = kit.mat(0x5f7d96, { unique: true, roughness: 0.3, metalness: 0.2, emissive: 0x6fc3e8, emissiveIntensity: 0 });
  const bandMat = kit.mat(0xf1eee7, { unique: true });
  const capMat = kit.mat(0xffffff, { unique: true });
  const balMat = kit.mat(0xe2ddd3, { unique: true });
  const MAXF = 11;
  const mkI = (geo, m, n) => { const im = new THREE.InstancedMesh(geo, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; };
  const gHigh = mkI(new THREE.BoxGeometry(1, 1, 1), glassMat, NSL);
  const gLow = mkI(new THREE.BoxGeometry(1, 1, 1), officeMat, NSL);
  const bands = mkI(new THREE.BoxGeometry(1, 1, 1), bandMat, NSL * MAXF);
  const caps = mkI(new THREE.BoxGeometry(1, 1, 1), capMat, NSL);
  const capCol = new THREE.Color(0x9a9da1), greenCol = new THREE.Color(0x6f9e48), tmpC = new THREE.Color();
  for (let i = 0; i < NSL; i++) caps.setColorAt(i, capCol);
  const rb = rng(88), bals = [];
  slices.forEach(s => { if (s.corner) return; for (let f = 2; f < MAXF; f++) for (const sd of [1, -1]) if (rb() < 0.33) bals.push({ s, f, sd, off: (rb() - 0.5) * 1.2 }); });
  const balI = mkI(new THREE.BoxGeometry(2.6, 0.35, 1.5), balMat, bals.length);
  // sedum tufts on the green roofs
  const tuftList = [];
  slices.forEach(s => { if (greenRoof(s)) for (let n = 0; n < 4; n++) tuftList.push({ s, a: (n - 1.5) / 4, v: ((n * 7) % 5 - 2) * 2 }); });
  const tufts = mkI(new THREE.IcosahedronGeometry(0.9, 0), kit.mat(0x5d8f3c), tuftList.length);
  const dmy = new THREE.Object3D(); dmy.rotation.order = 'YZX';
  const zeroM = new THREE.Matrix4().compose(new THREE.Vector3(0, -600, 0), new THREE.Quaternion(), new THREE.Vector3(1e-4, 1e-4, 1e-4));
  const setI = (im, i, x, y, z, th, pitch, sx, sy, sz) => { dmy.position.set(x, y, z); dmy.rotation.set(0, th, pitch); dmy.scale.set(sx, sy, sz); dmy.updateMatrix(); im.setMatrixAt(i, dmy.matrix); };
  const state = { pinch: 0, tilt: 0, pass: 0, rise: [], green: [], tuft: 0 };
  const visH = new Float32Array(NSL);
  let lastKey = '';
  function layout() {
    const key = [state.pinch, state.tilt, state.pass, state.riseKey, state.greenKey].map(v => typeof v === 'number' ? v.toFixed(4) : v).join('|');
    if (key === lastKey) return; lastKey = key;
    slices.forEach((s, i) => {
      const pl = place(s, state.pinch), H = Hof(s.c0[0], s.c0[1], state.tilt), vh = H * state.rise[i]; visH[i] = vh; s.pl = pl;
      if (vh < 0.05) { gHigh.setMatrixAt(i, zeroM); gLow.setMatrixAt(i, zeroM); caps.setMatrixAt(i, zeroM); for (let f = 0; f < MAXF; f++) bands.setMatrixAt(i * MAXF + f, zeroM); return; }
      const dep = s.corner ? DP : DP - 0.7, len = s.corner ? DP - 0.7 : pl.len;
      const lowTop = Math.min(vh, 2 * FL);
      const pas = inPassage(s) ? state.pass : 0;
      const lowB = lowTop * pas;
      if (lowTop - lowB > 0.02) setI(gLow, i, pl.x, (lowB + lowTop) / 2, pl.z, pl.th, 0, len, lowTop - lowB, dep); else gLow.setMatrixAt(i, zeroM);
      const hb = 2 * FL + FL * pas;
      if (vh > hb) setI(gHigh, i, pl.x, (hb + vh) / 2, pl.z, pl.th, 0, len, vh - hb, dep); else gHigh.setMatrixAt(i, zeroM);
      for (let f = 0; f < MAXF; f++) {
        const y = (f + 1) * FL;
        if (y > vh - 0.6 || (pas > 0.5 && f <= 1)) { bands.setMatrixAt(i * MAXF + f, zeroM); continue; }
        setI(bands, i * MAXF + f, pl.x, y, pl.z, pl.th, 0, (s.corner ? DP + 0.5 : pl.len) + 0.02, 0.75, (s.corner ? DP + 0.5 : DP + 0.5));
      }
      let pitch = 0;
      if (!s.corner) { const Ha = Hof(s.a[0], s.a[1], state.tilt) * state.rise[i], Hb = Hof(s.b[0], s.b[1], state.tilt) * state.rise[i]; pitch = Math.atan2(Hb - Ha, pl.len - 0.3); }
      setI(caps, i, pl.x, vh, pl.z, pl.th, pitch, (s.corner ? DP + 0.6 : pl.len / Math.cos(pitch) + 0.2), 0.8, DP + 0.6);
      caps.setColorAt(i, tmpC.copy(capCol).lerp(greenCol, state.green[i] || 0));
    });
    bals.forEach((b, n) => {
      const i = b.s.i, pl = b.s.pl, y = (b.f + 1) * FL - 0.2;
      if (y > visH[i] - 1.2) { balI.setMatrixAt(n, zeroM); return; }
      const o = DP / 2 + 0.6;
      setI(balI, n, pl.x + pl.nx * o * b.sd + pl.tx * b.off, y, pl.z + pl.nz * o * b.sd + pl.tz * b.off, pl.th, 0, 1, 1, 1);
    });
    tuftList.forEach((tf, n) => {
      const s = tf.s, i = s.i, pl = s.pl, k = state.green[i] || 0;
      if (k < 0.3) { tufts.setMatrixAt(n, zeroM); return; }
      const ox = s.corner ? tf.a * 8 : (pl.tx || 1) * tf.a * pl.len, oz = s.corner ? tf.v : (pl.tz || 0) * tf.a * pl.len;
      const nx = s.corner ? 0 : pl.nx * tf.v, nz = s.corner ? 0 : pl.nz * tf.v;
      const Ha = s.corner ? visH[i] : lerp(Hof(s.a[0], s.a[1], state.tilt), Hof(s.b[0], s.b[1], state.tilt), tf.a + 0.5) * state.rise[i];
      setI(tufts, n, pl.x + ox + nx, Ha + 0.5, pl.z + oz + nz, 0, 0, k, k * 0.6, k);
    });
    [gHigh, gLow, bands, caps, balI, tufts].forEach(m => { m.instanceMatrix.needsUpdate = true; });
    caps.instanceColor.needsUpdate = true;
  }

  // courtyard ground + shadow overlays (deformed with the pinch)
  const IX = AX - DP / 2, IZ = AZ - DP / 2;
  const mkYard = (z0, z1, material, y) => {
    const g = new THREE.PlaneGeometry(2 * IX, z1 - z0, 24, 40); g.rotateX(-Math.PI / 2); g.translate(0, y, (z0 + z1) / 2);
    const orig = g.attributes.position.array.slice(); const m = new THREE.Mesh(g, material); m.receiveShadow = true; scene.add(m);
    let lk = -1;
    m.userData.setPinch = k => { if (Math.abs(k - lk) < 1e-4) return; lk = k; const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i] = orig[i] * (1 - k * pinchF(orig[i + 2])); g.attributes.position.needsUpdate = true; };
    return m;
  };
  const yard = mkYard(-IZ, IZ, kit.mat(0x93c46e, { unique: true }), 0.08);
  const shadeMat = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0x0d1626, transparent: true, opacity: 0, depthWrite: false }));
  const shadeN = mkYard(-IZ, 0, shadeMat[0], 0.16), shadeS = mkYard(0, IZ, shadeMat[1], 0.17);
  shadeN.receiveShadow = shadeS.receiveShadow = false;
  const sunlitMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sunlit = mkYard(0, IZ, sunlitMat, 0.18);
  // yard trees (pinch with the yard) + paths
  const ytrees = [];
  { const ry = rng(61); for (let n = 0; n < 22; n++) { const z = (n % 2 ? 1 : -1) * (34 + ry() * 44), x = (ry() < 0.5 ? -1 : 1) * (14 + ry() * (IX - 24)); ytrees.push({ o: kit.tree(scene, [x, 0, z], 1.1 + ry() * 0.5), x, z }); } }
  // courtyard residents (S2-S3) and sun-bathers (S10)
  const yardCrowd = kit.crowd(scene, 22, [-28, -40, 28, 50], 0, 9).map((p, n) => ({ p, h: p.position.clone() }));
  const whoIdx = yardCrowd.reduce((bi, c, i) => (c.h.distanceTo(V3(-2, 0, -6)) < yardCrowd[bi].h.distanceTo(V3(-2, 0, -6)) ? i : bi), 0);
  const who = kit.bubble(scene, 'Who are you?', [0, 0, 0], 1.5); who.visible = false;
  const sunCrowd = kit.crowd(scene, 14, [-22, 30, 22, 70], 0, 19);
  sunCrowd.forEach(p => (p.visible = false));
  const brrIdx = sunCrowd.reduce((bi, p, i) => (p.position.distanceTo(V3(0, 0, 62)) < sunCrowd[bi].position.distanceTo(V3(0, 0, 62)) ? i : bi), 0);
  const brr = kit.bubble(scene, 'Brrr...', [0, 0, 0], 1.6); brr.visible = false;
  // the "sun" disc for the shade beats (S7-S10)
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0xffe7a0, fog: false }));
  sunDisc.position.set(-10, 50, 320); scene.add(sunDisc); sunDisc.visible = false;
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(20, 32), new THREE.MeshBasicMaterial({ color: 0xfff3cf, fog: false, transparent: true, opacity: 0.35 }));
  sunHalo.position.set(-10, 50, 321); scene.add(sunHalo); sunHalo.visible = false;
  sunDisc.lookAt(0, 0, 0); sunHalo.lookAt(0, 0, 0);

  const pave = kit.plane(scene, [240, 9], 0xd8cdb8, [0, 0.1, 0]); pave.visible = false;
  // passage traffic (S6 onward)
  const passWalk = [];
  for (let n = 0; n < 16; n++) passWalk.push({ p: kit.person(scene, [0, 0, 0]), z: -3 + (n % 5) * 1.5, x0: -40 + n * 6, v: 1.3 + (n % 3) * 0.25 });
  const passBikes = [0, 1, 2, 3].map(n => ({ ...bike(kit, scene, P.cars[n]), z: n % 2 ? 2.2 : -2.2, x0: -80 + n * 40, v: n % 2 ? -5 : 5 }));

  // ---------------- final geometry (pinch 1, tilt 1): ramp, knot, labels ----------------
  const finalPl = slices.map(s => place(s, 1));
  const Hfin = s => Htilt(s.c0[0], s.c0[1]);
  const NEi = slices.findIndex(s => s.name === 'NE');
  const rampPts = [];
  for (let i = 1; i < NEi; i++) {
    const s = slices[i]; if (s.corner) continue;
    const pl = finalPl[i], o = DP / 2 + 1.7;
    rampPts.push({ p: V3(pl.x - pl.nx * o, Math.max(0.35, Hfin(s) - 3.4), pl.z - pl.nz * o), inw: V3(-pl.nx, 0, -pl.nz), s });
  }
  let acc = 0; rampPts.forEach((r, k) => { if (k) acc += r.p.distanceTo(rampPts[k - 1].p); r.L = acc; });
  const RL = acc;
  const rampAt = L => {
    L = clamp(L, 0, RL); let k = 1; while (k < rampPts.length - 1 && rampPts[k].L < L) k++;
    const a = rampPts[k - 1], b = rampPts[k], f = (L - a.L) / Math.max(1e-6, b.L - a.L);
    return { p: a.p.clone().lerp(b.p, f), inw: a.inw.clone().lerp(b.inw, f).normalize(), tan: b.p.clone().sub(a.p).normalize() };
  };
  const rampSeg = [];
  const rampMat = kit.mat(0xc9a77a, { unique: true }), railMat = kit.mat(0x5a6470, { unique: true });
  for (let k = 1; k < rampPts.length; k++) {
    const a = rampPts[k - 1].p, b = rampPts[k].p, d = b.clone().sub(a), len = d.length() + 0.3;
    const g = new THREE.Group(); g.position.copy(a.clone().add(b).multiplyScalar(0.5)); g.rotation.order = 'YZX';
    g.rotation.y = Math.atan2(-d.z, d.x); g.rotation.z = Math.atan2(d.y, Math.hypot(d.x, d.z)); scene.add(g);
    kit.box(g, [len, 0.35, 3.2], 0, [0, -0.35, 0], { material: rampMat });
    kit.box(g, [len, 1.0, 0.12], 0, [0, 0, 1.6], { material: railMat }).position.z = 0;
    const rail = g.children[g.children.length - 1];
    rail.position.set(0, 0.5, 0); rail.userData.side = 1;
    rampSeg.push({ g, L: rampPts[k].L, rail, inw: rampPts[k].inw });
  }
  rampSeg.forEach(r => { const n = r.inw; const lx = new THREE.Vector3(n.x, 0, n.z); // rail on the courtyard side: local z axis maps to world (sinθ, 0, cosθ)
    const th = r.g.rotation.y, lz = V3(Math.sin(th), 0, Math.cos(th)); r.rail.position.z = 1.55 * Math.sign(lz.dot(lx) || 1); });
  // front doors + plants along the ramp
  const doorCols = [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0x9b7fd1];
  const doors = [];
  rampPts.forEach((r, k) => { if (k % 2) return; const d = kit.box(scene, [1.3, 2.3, 0.3], doorCols[k % 5], [r.p.x - r.inw.x * 1.75, r.p.y, r.p.z - r.inw.z * 1.75]); d.rotation.y = Math.atan2(r.inw.x, r.inw.z); doors.push({ d, L: r.L });
    const pot = kit.tree(scene, [r.p.x - r.inw.x * 1.2 + 1.2, r.p.y, r.p.z - r.inw.z * 1.2], 0.35); doors.push({ d: pot, L: r.L }); });
  const ramp = { segs: rampSeg, doors };
  // cyclists on the ramp
  const rampBikes = [0, 1, 2, 3, 4, 5, 6].map(n => ({ ...bike(kit, scene, P.cars[n % 7]), L0: 20 + n * 38, v: 6 + (n % 3) * 0.8 }));
  // knot: warm glow boxes + roof terrace with people (S18)
  const knotGlowMat = kit.mat(0xffd9a0, { unique: true, emissive: 0xffb347, emissiveIntensity: 0 });
  const knotGlow = [];
  slices.forEach((s, i) => { if (!inKnot(s) || inPassage(s)) return; const pl = finalPl[i], H = Hfin(s); const b = kit.box(scene, [pl.len - 0.2, H - 2 * FL - 0.8, DP - 0.4], 0, [pl.x, 2 * FL + 0.2, pl.z], { material: knotGlowMat }); b.rotation.y = pl.th; b.visible = false; knotGlow.push(b); });
  const westKnot = slices.filter(s => s.side === 'W' && Math.abs(s.c0[1]) < 10);
  const terraceY = Math.max(...westKnot.map(Hfin)) + 0.45;
  const terrace = kit.crowd(scene, 14, [-11, -9, -2, 9], terraceY, 31).map((p, n) => ({ p, h: p.position.clone() }));
  terrace.forEach(c => (c.p.visible = false));
  const tables = [-6, 0, 6].map(z => { const tb = kit.box(scene, [2.4, 0.9, 1.2], 0xc9a77a, [-6, terraceY, z]); tb.visible = false; return tb; });

  // rain over the green roofs (S17)
  const NR = 500, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 2.8, 0.2), new THREE.MeshBasicMaterial({ color: 0xa9d4f5, transparent: true, opacity: 0.85 }), NR);
  rain.frustumCulled = false; scene.add(rain); rain.visible = false;
  const rr2 = rng(17), drops = [];
  for (let n = 0; n < NR; n++) drops.push({ x: -70 + rr2() * 110, z: 20 + rr2() * 95, ph: rr2() });

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const gusB = kit.bubble(scene, 'Wait... I can fly?!', [0, 0, 0], 1.7); gusB.visible = false;
  const gusTop = kit.pigeon(scene, 1.6); gusTop.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); nextB.visible = false;

  // labels
  const NEc = finalPl[NEi], NEtop = Hfin(slices[NEi]);
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dim = kit.rod(scene, [AX + 9, 0, -AZ - 9], [AX + 9, NEtop, -AZ - 9], 0.7, 0, { material: dimMat }); dim.visible = false;
  const dimP = kit.rod(scene, [-16, 8, -4.5], [-16, 8, 4.5], 0.3, 0, { material: dimMat }); dimP.visible = false;
  const lbl476 = kit.label(scene, '476 HOMES', [0, 30, 0], 22);
  const lbl9 = kit.label(scene, '9 m', [-16, 11.5, 0], 3.2);
  const lbl10 = kit.label(scene, '10 FLOORS', [AX + 9, NEtop + 9, -AZ - 9], 11);
  const lblOff = kit.label(scene, 'OFFICES + SHOPS', [AX + 14, 3.4, -46], 3.2, { color: '#bfeaff' });
  const lblHome = kit.label(scene, 'HOMES', [AX + 14, 22, -46], 4.6, { color: '#ffe2a8' });
  const top0 = rampAt(RL);
  const lbl10th = kit.label(scene, '10th FLOOR', [top0.p.x + top0.inw.x * 3, top0.p.y + 5.5, top0.p.z + top0.inw.z * 3], 3.4);
  const lbl1700 = kit.label(scene, '1,700 m² GREEN ROOF', [0, 0, 0], 3.0);
  const lbl30 = kit.label(scene, '30°', [0, 0, 0], 4.2, { color: '#d8ffb0' });
  const lbl80 = kit.label(scene, '80% OF RAIN HELD', [-20, 36, 72], 7);
  const lbl500 = kit.label(scene, '500 m² SHARED', [-4, 38, 0], 6);
  const title = kit.label(scene, '8 HOUSE', [0, 80, 0], 24);
  const sub = kit.label(scene, 'Copenhagen · 2010', [0, 56, 0], 8);
  const allLbl = [lbl476, lbl9, lbl10, lblOff, lblHome, lbl10th, lbl1700, lbl30, lbl80, lbl500, title, sub];
  allLbl.forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t476 = at(/^476/, 0, 0.3), t9 = at(/^nine/i, T0(6), T0(6) + 1.5), t10 = at(/^10$/, T0(9), T0(9) + 3.3);
  const t10th = at(/^10th/, T0(13), T0(13) + 3.6), t1700 = at(/^1$/, T0(16), T0(16) + 0.9), t30 = at(/^30/, T0(16), T0(16) + 4.6);
  const t80 = at(/^80/, T0(17), T0(17) + 2.3), t500 = at(/^500/, T0(18), T0(18) + 2.5);
  const tRemember = at(/^remembers/i, T0(14), T0(14) + 2.8), tFly = at(/^fly/i, T0(14), T1(14) - 0.4);
  const gusWalk = t => { const k = prog(Math.min(t, tRemember - 0.2), T0(14), tRemember - 0.2 - T0(14), ease.linear); return lerp(RL - 42, RL - 16, k); };
  const tPinch = T0(5) + 0.25, tTilt = T0(9) + 0.3, tPass = T0(6) + 0.3;
  // camera param for the ramp fly-through (S12-S13)
  const camRampL = t => lerp(4, RL - 14, ease.inOut(clamp((t - T0(12)) / (T0(14) - T0(12) - 0.2))));
  // green wave (S16): from high east end of the south roof to the SW corner and up the west roof
  const greenOrder = s => s.side === 'S' ? (20 - s.c0[0]) / 70 : s.side === 'W' ? 1 + (s.c0[1] - 95) / -115 : 1;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // massing state
    state.pinch = prog(t, tPinch, 2.6, ease.inOut);
    state.tilt = prog(t, tTilt, 2.6, ease.inOut);
    state.pass = prog(t, tPass, 1.0, ease.inOut);
    const riseDone = t > T0(1) + 3.2;
    state.riseKey = riseDone ? 1 : t < T0(1) ? 0 : t;
    slices.forEach((s, i) => (state.rise[i] = t < T0(1) ? 0 : prog(t, T0(1) + 0.05 + s.u * 1.9, 1.0, ease.out)));
    const gOn = t >= T0(16);
    state.greenKey = !gOn ? 0 : t > T0(16) + 4 ? 1 : t;
    slices.forEach((s, i) => (state.green[i] = !greenRoof(s) ? 0 : prog(t, T0(16) + 0.15 + greenOrder(s) * 2.2, 0.5, ease.out)));
    layout();
    [yard, shadeN, shadeS, sunlit].forEach(m => m.userData.setPinch(state.pinch));
    ytrees.forEach(tr => { tr.o.position.x = tr.x * (1 - state.pinch * pinchF(tr.z)); tr.o.visible = t >= T0(1) + 1.5; tr.o.scale.setScalar(Math.max(0.001, prog(t, T0(1) + 1.5 + Math.abs(tr.z) / 200, 0.5, ease.back)) * 1.2); });
    yard.visible = t >= T0(1) + 0.8;
    lot.visible = t < T0(1) + 1.0; stakes.forEach(s => (s.visible = t < T0(1) + 0.3));

    // shade: whole yard dark in S3-S5, north lifts with the pinch, south until S10
    const dark = prog(t, T0(3) - 0.1, 0.8);
    shadeMat[0].opacity = 0.45 * dark * (1 - prog(t, T0(6), 1.0));
    shadeMat[1].opacity = 0.45 * dark * (1 - prog(t, T0(10) + 0.2, 1.6));
    shadeN.visible = shadeMat[0].opacity > 0.01; shadeS.visible = shadeMat[1].opacity > 0.01;
    sunlitMat.opacity = t >= T0(10) && t < T0(11) ? 0.22 * prog(t, T0(10) + 0.4, 1.4) : 0; sunlit.visible = sunlitMat.opacity > 0.01;
    sunDisc.visible = sunHalo.visible = t >= T0(7) && t < T0(11);
    sunHalo.scale.setScalar(1 + 0.06 * Math.sin(t * 5));

    // S0 label
    showPop(lbl476, t, Math.max(1.9, t476), T0(1));
    // S2-S3 courtyard crowd
    yardCrowd.forEach((c, n) => {
      c.p.visible = t >= T0(1) + 2 && t < T0(4);
      const a = t * (0.5 + (n % 3) * 0.15) + n;
      c.p.position.set(c.h.x + Math.sin(a) * 4, Math.abs(Math.sin(t * 8 + n)) * 0.1, c.h.z + Math.cos(a * 0.7) * 4);
      c.p.rotation.y = a;
    });
    { const wp = yardCrowd[whoIdx].p.position; who.position.set(wp.x + 0.3, 2.1, wp.z); showPop(who, t, T0(3) + 0.9, T0(4)); }
    // S6 passage
    pave.visible = t >= tPass;
    dimP.visible = t >= t9 && t < T0(7); showPop(lbl9, t, t9, T0(7));
    passWalk.forEach((w, n) => { w.p.visible = t >= tPass + 0.6; const x = ((w.x0 + w.v * (t - tPass) + 90) % 180 + 180) % 180 - 90; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z); w.p.rotation.y = 0; });
    passBikes.forEach((b, n) => { b.g.visible = t >= tPass + 0.4; const x = ((b.x0 + b.v * (t - tPass) + 110) % 220 + 220) % 220 - 110; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.wheels.forEach(w => (w.rotation.z = -t * 8)); });
    // S9 dimension
    dim.visible = t >= tTilt && t < T0(10); kit.growRod(dim, dim.visible ? prog(t, tTilt + 0.3, 2.4, ease.out) : 0);
    showPop(lbl10, t, Math.max(t10, tTilt + 1.6), T0(10));
    // S10 sunbathers
    { const bp = sunCrowd[brrIdx].position; brr.position.set(bp.x + 0.3, 2.2, bp.z); showPop(brr, t, T0(7) + 0.5, T0(9)); }
    sunCrowd.forEach((p, n) => { p.visible = t >= T0(7) && t < T0(12); p.position.y = Math.max(0, Math.sin(t * 6 + n)) * 0.25; p.userData.bx ??= p.position.x; p.position.x = p.userData.bx + (t < T0(10) ? Math.sin(t * 40 + n) * 0.06 : 0); });
    // S11 offices / homes
    const offOn = t >= T0(11) + 0.2 && t < T0(12);
    officeMat.emissiveIntensity = offOn ? 0.7 * prog(t, T0(11) + 0.2, 0.8) : 0;
    officeMat.color.setHex(offOn ? 0x7fb4d6 : 0x5f7d96);
    showPop(lblOff, t, T0(11) + 0.4, T0(12)); showPop(lblHome, t, T0(11) + 2.0, T0(12));
    glassMat.emissive.setHex(0xffc070); glassMat.emissiveIntensity = t >= T0(11) + 1.8 && t < T0(12) ? 0.25 * prog(t, T0(11) + 1.8, 0.6) : 0;
    // S12-S13 ramp unrolls, cyclists ride
    const rampL = t < T0(12) ? -1 : lerp(0, RL + 5, prog(t, T0(12) + 0.05, 2.2, ease.out));
    ramp.segs.forEach(r => (r.g.visible = r.L <= rampL));
    ramp.doors.forEach(d => (d.d.visible = d.L <= rampL));
    rampBikes.forEach((b, n) => {
      const L = b.L0 + b.v * (t - T0(12)); b.g.visible = t >= T0(12) + 0.5 && L < rampL && L < RL - 2 && t < T0(14);
      if (!b.g.visible) return; const r = rampAt(L); b.g.position.copy(r.p).addScaledVector(r.inw, n % 2 ? 0.6 : -0.6); b.g.rotation.y = Math.atan2(-r.tan.z, r.tan.x); b.wheels.forEach(w => (w.rotation.z = -t * 9));
    });
    showPop(lbl10th, t, t10th, T0(14));
    // S14 Gus walks the ramp, then flies
    const inGus = t >= T0(14) && t < T0(15);
    gus.visible = inGus;
    if (inGus) {
      const L = gusWalk(t), r = rampAt(L), fk = Math.max(0, t - tFly);
      gus.position.copy(r.p).addScaledVector(r.inw, 0.6); gus.position.y += Math.abs(Math.sin(t * 12)) * 0.15 * (t < tRemember) + fk * fk * 4 + fk * 3;
      gus.position.addScaledVector(r.inw, fk * 5);
      gus.rotation.set(0, Math.atan2(-r.tan.z, r.tan.x) + (t >= tRemember - 0.2 && fk === 0 ? 1.3 : 0) + Math.sin(t * 12) * 0.15 * (t < tRemember), Math.sin(t * 12) * 0.1 * (t < tRemember));
      gus.userData.flap(t, fk > 0);
      gusB.position.set(gus.position.x + r.inw.x * 0.5, r.p.y + 2.6, gus.position.z + r.inw.z * 0.5); showPop(gusB, t, tRemember - 0.1, tFly + 0.6);
    } else gusB.visible = false;
    // S16 green roof labels (placed relative to the roof camera)
    { const k = ease.cruise(rcT(t)), b = roofCam(Math.min(1, k + 0.22)); lbl1700.position.set(b.x - 4, b.y + 8, AZ - 2); lbl30.position.set(b.x - 4, b.y + 0.8, AZ - 2); }
    showPop(lbl1700, t, t1700, T0(17)); showPop(lbl30, t, Math.max(t30, t1700 + 1.0), T0(17));
    // S17 rain
    rain.visible = t >= T0(17) && t < T0(18);
    if (rain.visible) drops.forEach((d, n) => { const ph = ((t * 1.3 + d.ph) % 1); dmy.position.set(d.x, 46 - ph * 46, d.z); dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1, 1); dmy.updateMatrix(); rain.setMatrixAt(n, dmy.matrix); });
    rain.instanceMatrix.needsUpdate = true;
    showPop(lbl80, t, t80, T0(18));
    // S18 knot
    const kn = t >= T0(18);
    knotGlow.forEach(b => (b.visible = kn)); knotGlowMat.emissiveIntensity = kn ? 0.9 * prog(t, T0(18) + 0.2, 1.0) : 0;
    terrace.forEach((c, n) => { c.p.visible = kn && t >= T0(18) + 0.6 + n * 0.1; c.p.position.set(c.h.x + Math.sin(t * 0.8 + n) * 0.8, terraceY + Math.abs(Math.sin(t * 7 + n)) * 0.12, c.h.z + Math.cos(t * 0.6 + n) * 0.8); });
    tables.forEach(tb => (tb.visible = kn));
    showPop(lbl500, t, t500, T0(19));
    // S19-S20 titles, Gus on the NE top
    showPop(title, t, T0(19) + 0.4, T0(20) + 0.3); showPop(sub, t, T0(19) + 0.9, T0(20) + 0.3);
    const gt = V3(NEc.x - 2, NEtop + 0.45, NEc.z + 2);
    const gk = prog(t, T0(20) - 0.6, 1.3, ease.out);
    gusTop.visible = t >= T0(20) - 0.6;
    gusTop.position.set(gt.x + lerp(-30, 0, gk), gt.y + lerp(22, 0, gk), gt.z + lerp(26, 0, gk)); gusTop.rotation.y = 0.9 + Math.sin(t * 2) * 0.2 * (gk > 0.98); gusTop.userData.flap(t, gk < 0.98);
    nextB.position.set(gt.x, gt.y + 3.2, gt.z); showPop(nextB, t, T0(20) + 0.7, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const A = v => v.toArray();
  const roofCam = u => { const x = lerp(30, -40, u); return { x, y: Htilt(x, AZ) }; };      // S15-S16 slide down the south roof
  const rcT = t => clamp((t - T0(16)) / (T0(17) - T0(16)));
  dir.add({ t0: 0, from: { pos: [-26, 9.5, -166], look: [5, 6, -20] }, to: { pos: [10, 34, -158], look: [0, 4, 10] }, ease: ease.linear, push: 0, drift: 0.3 })     // S0 metro + empty lot
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 190, radius2: 165, height: 70, height2: 95, a0: 2.3, a1: 1.75, lookY: 8 }, push: 0 })                       // S1 rectangle stacks up
    .add({ t0: T0(2), from: { pos: [24, 30, 122], look: [0, 0, 20] }, to: { pos: [-12, 3.6, 14], look: [8, 2.0, -30] }, ease: ease.cruise, push: 0.04, drift: 0.25 })        // S2-3 into the shadowy yard
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 125, radius2: 95, height: 150, height2: 125, a0: 1.05, a1: -0.05, lookY: 0 }, push: 0 })                     // S4-5 the pinch
    .add({ t0: T0(6), from: { pos: [-105, 7, 12], look: [0, 4.2, 0] }, to: { pos: [-32, 4.4, 1.5], look: [30, 3.6, 0] }, ease: ease.linear, push: 0.03, drift: 0.12 })                   // S6 passage
    .add({ t0: T0(7), from: { pos: [24, 3.2, 36], look: [-6, 14, 95] }, to: { pos: [-18, 5, 52], look: [-14, 16, 95] }, ease: ease.linear, push: 0.04, drift: 0.1 })                      // S7-8 south yard in shade
    .add({ t0: T0(9), from: { pos: [170, 30, 170], look: [10, 12, -40] }, to: { pos: [95, 55, 95], look: [10, 14, -40] }, ease: ease.linear, drift: 0.25 })                          // S9 tilt
    .add({ t0: T0(10), from: { pos: [8, 3.5, 40], look: [-6, 16, 95] }, to: { pos: [-8, 32, 78], look: [-10, 6, 300] }, ease: ease.inOut, push: 0, drift: 0.12 })    // S10 sun + marsh
    .add({ t0: T0(11), from: { pos: [128, 8, 4], look: [AX, 12, -40] }, to: { pos: [108, 16, -66], look: [AX, 13, -40] }, push: 0.05, drift: 0.12 })                  // S11 offices / homes
    .follow(T0(12), (t, u) => { const L = camRampL(t), c = rampAt(L), f = rampAt(L + 16); const p = c.p.clone().addScaledVector(c.inw, 7.5).add(V3(0, 4.2, 0)); return { pos: A(p), look: A(f.p.clone().add(V3(0, 1.2, 0))) }; })   // S12-13 fly up the ramp
    .follow(T0(14), (t, u) => { const L = gusWalk(t), r = rampAt(L), fk = Math.max(0, t - tFly); const p = r.p.clone().addScaledVector(r.inw, 7.5).addScaledVector(r.tan, -5 + u * 3).add(V3(0, 4.6 + fk * 2.5, 0)); return { pos: A(p), look: A(gus.visible ? gus.position.clone().add(V3(0, 1.4, 0)) : r.p) }; })   // S14 Gus
    .add({ t0: T0(15), from: { pos: [36, Htilt(36, AZ) + 3.5, AZ + 12], look: [22, Htilt(22, AZ) - 3, AZ] }, to: { pos: [4, Htilt(4, AZ) + 3.5, AZ + 12], look: [-10, Htilt(-10, AZ) - 3, AZ] }, ease: ease.linear, push: 0, drift: 0.15 })   // S15 bare grey roof edge
    .follow(T0(16), (t, u) => { const k = ease.cruise(rcT(t)), a = roofCam(k), b = roofCam(Math.min(1, k + 0.2)); return { pos: [a.x + 6, a.y + 5.5, AZ + 13], look: [b.x - 6, b.y + 1, AZ - 2] }; })   // S15-16 roof slides by, turns green
    .add({ t0: T0(17), orbit: { center: [-20, 8, 70], radius: 78, radius2: 66, height: 26, height2: 34, a0: -1.2, a1: -0.4, lookY: 10 }, push: 0 })                 // S17 rain on the roof
    .add({ t0: T0(18), orbit: { center: [-4, 14, 0], radius: 62, radius2: 52, height: 22, height2: 30, a0: -1.95, a1: -1.25, lookY: 6 }, push: 0 })               // S18 knot
    .follow(T0(19), (t, u) => {                                                                                                                                      // S19-20 golden hero -> Gus on top
      const k = ease.inOut(clamp((u - 0.5) / 0.5)), a = -0.6 + u * 1.0;
      const far = V3(Math.sin(a) * 230, 105 - u * 20, Math.cos(a) * 230);
      const g = V3(NEc.x - 2, NEtop, NEc.z + 2), near = V3(g.x - 6 + Math.sin(u * 3) * 1.5, g.y + 3.6, g.z + 8);
      const lk = V3(0, 36, 0).lerp(g.clone().add(V3(0, 1.6, 0)), k);
      return { pos: A(far.lerp(near, k)), look: A(lk) };
    });

  dir.punch([T0(2), T0(4), T0(8), T0(12), t476, t9, t10, t10th, t1700, t30, t80, t500, tRemember, T0(19) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- framing checks (logged, not fatal) ----------------
  const occ = [gHigh, gLow, bands, caps];
  const check = (name, tt, target) => { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true); occ.forEach(m => m.computeBoundingSphere()); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  for (const tt of [T0(14) + 0.5, tRemember, T1(14) - 0.2]) check('gus', tt, gus.position.toArray());
  for (const tt of [T0(12) + 1, T0(13) + 2, T0(14) - 0.3]) check('ramp', tt, rampAt(camRampL(tt) + 16).p.toArray());
  for (const tt of [T0(6) + 1, T0(7) - 0.3]) check('passage', tt, [-12, 3, 0]);
  check('yard', T0(3) + 1.5, yardCrowd[whoIdx].p.position.toArray());
  check('gusTop', T1(20) - 0.1, [NEc.x - 2, NEtop + 1, NEc.z + 2]);
  updaters.forEach(f => f(0)); lastKey = '';

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.0, type: 'thud' }, { t: tPinch + 2.6, type: 'thud' }, { t: tTilt + 2.6, type: 'thud' }, { t: T0(10) + 0.5, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });
  [Math.max(2.4, t476), T0(3) + 0.9, t9, t10, T0(11) + 0.4, T0(11) + 2.0, t10th, tRemember, t1700, t30, t80, t500, T0(19) + 0.4, T0(20) + 0.7]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  console.error(`8-house: ${NSL} slices, ramp ${RL.toFixed(0)} m, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

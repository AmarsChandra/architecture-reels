// Selfridges Birmingham — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  renderer.localClippingEnabled = true;

  // ---------------- dimensions ----------------
  const A = 55, B = 16, C = 21, CY = 16;          // blob half-length, half-height, half-depth, centre height
  const ZR = 40;                                 // road centre line

  // ---------------- world: Bullring streets ----------------
  kit.plane(scene, [3000, 3000], 0xd3cec4, [0, 0, 0]);
  kit.box(scene, [3000, 0.1, 12], 0x5d6168, [0, 0, ZR]);
  for (let x = -1000; x < 1000; x += 12) kit.box(scene, [5, 0.12, 0.4], 0xffffff, [x, 0, ZR]);
  kit.box(scene, [3000, 0.15, 4], 0xe4ded2, [0, 0, ZR - 8]); kit.box(scene, [3000, 0.15, 4], 0xe4ded2, [0, 0, ZR + 8]);
  const cars = [];
  for (let n = 0; n < 22; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 57, v: d * (11 + (n % 4) * 3), z: ZR + d * 2.8 }); }
  kit.city(scene, [-900, 150, 900, 800], { seed: 91, minH: 15, maxH: 60, cell: 32, fill: 0.75 });
  kit.city(scene, [-900, -800, 900, -95], { seed: 92, minH: 20, maxH: 80, cell: 32, fill: 0.75 });
  kit.city(scene, [-900, -95, -170, 30], { seed: 93, minH: 15, maxH: 50, cell: 32, fill: 0.7 });
  kit.city(scene, [170, -95, 900, 30], { seed: 94, minH: 15, maxH: 50, cell: 32, fill: 0.7 });
  // car park across the street
  const CP = new THREE.Vector3(62, 0, 72);
  for (let d = 0; d < 5; d++) { kit.box(scene, [44, 0.6, 26], 0xbdb7ab, [CP.x, d * 3.4, CP.z]); for (let x = -20; x <= 20; x += 8) for (const z of [-12, 12]) kit.box(scene, [0.7, 3.4, 0.7], 0xa9a397, [CP.x + x, d * 3.4, CP.z + z]); }
  for (let n = 0; n < 16; n++) kit.car(scene, [CP.x - 18 + (n % 8) * 5, 0.6 + Math.floor(n / 8) * 6.8, CP.z - 6 + (n % 3) * 6], P.cars[n % 7], 0);
  // St Martin's church (spire) to the west
  const ch = new THREE.Group(); ch.position.set(-95, 0, 8); scene.add(ch);
  kit.box(ch, [34, 13, 14], 0x9b7b62, [0, 0, 0]);
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 10.5, 7, 4, 1), kit.mat(0x5b5450)); r.rotation.y = Math.PI / 4; r.scale.set(1.7, 1, 0.65); r.position.set(0, 16.5, 0); ch.add(r); }
  kit.box(ch, [8, 26, 8], 0x8e6f58, [20, 0, 0]);
  { const sp = new THREE.Mesh(new THREE.ConeGeometry(4.6, 30, 8), kit.mat(0x7b6150)); sp.position.set(20, 41, 0); sp.castShadow = true; ch.add(sp); }
  const rT = rng(31);
  for (let n = 0; n < 26; n++) kit.tree(scene, [-140 + rT() * 70, 0, -40 + rT() * 40], 2 + rT());
  const shoppers = kit.crowd(scene, 60, [-70, ZR - 9.5, 70, ZR - 6.5], 0, 19);
  const shoppers2 = kit.crowd(scene, 30, [-60, ZR + 6.5, 30, ZR + 9.5], 0, 23);
  // the old shopping district: grey boxes, cleared once the new store arrives
  const oldG = new THREE.Group(); scene.add(oldG);
  { const r = rng(8); for (let x = -340; x < -70; x += 22) { const h = 10 + r() * 8; kit.box(oldG, [20, h, 18], [0x9c9c98, 0x8f918f, 0xa7a49d][Math.floor(r() * 3)], [x, 0, ZR - 20]); kit.box(oldG, [20.4, 1.2, 0.3], [0xd04a3a, 0x3a72c4, 0xe0b43a][Math.floor(r() * 3)], [x, h - 3, ZR - 10.9]); } }
  const client = kit.person(scene, [-62, 0, ZR - 8], 1.1);
  const cBub = kit.bubble(scene, 'Make it pop!', [-62, 2.5, ZR - 8], 1.4); cBub.visible = false;

  // ---------------- the blob: one sphere-param mesh morphing box -> blob ----------------
  const SU = 160, SV = 80;
  const base = new THREE.SphereGeometry(1, SU, SV);
  const dirs = base.attributes.position.array.slice();
  const boxPt = (dx, dy, dz, out) => { const s = 1 / Math.max(Math.abs(dx) / 50, Math.abs(dy) / 16, Math.abs(dz) / 19); out.set(dx * s, Math.max(0, dy * s + 16), dz * s); return out; };
  const e = 0.78, sg = (v) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const blobPt = (dx, dy, dz, out) => {
    const x = A * sg(dx), bul = 1 + 0.1 * Math.sin(x * 0.07 + 0.6) - 0.05 * Math.cos(x * 0.13);
    let y = B * sg(dy) * bul + CY, z = C * sg(dz) * bul;
    z += 9 * (1 - (x / A) ** 2) - 6;                // banana curve in plan, following the street
    y = Math.max(0, y * (1 + 0.15 * (1 - (x / A) ** 2)));
    out.set(x, y, z); return out;
  };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const setBlob = (g, m) => {
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      boxPt(dirs[i], dirs[i + 1], dirs[i + 2], _a); blobPt(dirs[i], dirs[i + 1], dirs[i + 2], _b);
      p[i] = lerp(_a.x, _b.x, m); p[i + 1] = lerp(_a.y, _b.y, m); p[i + 2] = lerp(_a.z, _b.z, m);
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  const blobGeo = base.clone(); setBlob(blobGeo, 0);
  let lastM = 0;
  const glassMat = kit.mat(0x9fc6dc, { unique: true, roughness: 0.1, metalness: 0.3 }); glassMat.transparent = true; glassMat.opacity = 0.22; glassMat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(blobGeo, glassMat); shell.castShadow = true; scene.add(shell);
  // steel frame + concrete (clipped sweep) + blue paint (clipped sweep)
  const frameMat = new THREE.MeshBasicMaterial({ color: 0x4a4f57, wireframe: true });
  const frame = new THREE.Mesh(blobGeo, frameMat); scene.add(frame); frame.visible = false;
  const clipC = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), clipB = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const concMat = kit.mat(0x9a9894, { unique: true, roughness: 0.9 }); concMat.clippingPlanes = [clipC];
  const conc = new THREE.Mesh(blobGeo, concMat); conc.castShadow = true; conc.receiveShadow = true; scene.add(conc); conc.visible = false;
  const blueMat = kit.mat(0x1d3aa8, { unique: true, roughness: 0.55 }); blueMat.clippingPlanes = [clipB];
  const blue = new THREE.Mesh(blobGeo, blueMat); blue.scale.setScalar(1.004); blue.castShadow = true; scene.add(blue); blue.visible = false;
  // floors + clothes racks inside the glass box (S1-S3)
  const inside = new THREE.Group(); scene.add(inside);
  for (let f = 0; f < 4; f++) kit.box(inside, [98, 0.5, 36], 0xe8e4dc, [0, f * 8, -1]);
  const clothes = [], rC = rng(4), CL = [0xe6392f, 0xf2c230, 0x2f6fe6, 0x3cb35a, 0xf28a2f, 0x8e44ad, 0xff7fb0];
  for (let n = 0; n < 72; n++) { const f = n % 4, x = -44 + rC() * 88, z = -14 + rC() * 26; const m = kit.box(inside, [2.6, 3.2, 0.8], CL[n % 7], [x, f * 8 + 0.5, z], { unique: true }); m.userData.c0 = new THREE.Color(CL[n % 7]); clothes.push(m); }
  const rays = [];
  for (let n = 0; n < 7; n++) { const r = kit.box(scene, [3, 90, 3], 0xfff1a0, [0, 0, 0], { unique: true, center: true }); r.material.transparent = true; r.material.opacity = 0.35; r.material.depthWrite = false; r.visible = false; rays.push(r); }
  const lblBright = kit.label(scene, 'TOO BRIGHT!', [0, 44, 10], 8, { color: '#ff4a2e', stroke: '#ffffff' }); lblBright.visible = false;

  // ---------------- discs: Poisson-spread over the final blob ----------------
  const discs = [];
  {
    const rD = rng(57), cell = 1.3, hash = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    const q = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3();
    for (let n = 0; n < 60000 && discs.length < 9000; n++) {
      const u = rD() * 2 - 1, th = rD() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const dx = s * Math.cos(th), dy = u, dz = s * Math.sin(th);
      blobPt(dx, dy, dz, q); if (q.y < 0.8) continue;
      let ok = true;
      const cx = Math.floor(q.x / cell), cy = Math.floor(q.y / cell), cz = Math.floor(q.z / cell);
      for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) for (let k = -1; k <= 1 && ok; k++) { const L = hash.get(`${cx + i},${cy + j},${cz + k}`); if (L) for (const o of L) if (o.distanceToSquared(q) < cell * cell) { ok = false; break; } }
      if (!ok) continue;
      const kk = key(q.x, q.y, q.z); if (!hash.has(kk)) hash.set(kk, []); hash.get(kk).push(q.clone());
      // numeric normal
      const ex = 0.002, t1 = new THREE.Vector3(-dz, 0, dx).normalize(), t2 = new THREE.Vector3(dx, dy, dz).cross(t1).normalize();
      blobPt(dx + t1.x * ex, dy, dz + t1.z * ex, q1); blobPt(dx + t2.x * ex, dy + t2.y * ex, dz + t2.z * ex, q2);
      const nrm = q1.clone().sub(q).cross(q2.clone().sub(q)).normalize();
      if (nrm.dot(new THREE.Vector3(dx, dy, dz)) < 0) nrm.negate();
      discs.push({ p: q.clone().addScaledVector(nrm, 0.25), n: nrm });
    }
    discs.sort((a, b) => a.p.x - b.p.x);
  }
  const discMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.3, side: THREE.DoubleSide });
  const discMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.55, 12), discMat, discs.length); scene.add(discMesh);
  const dm = new THREE.Object3D(), Z1 = new THREE.Vector3(0, 0, 1), dCol = new THREE.Color();
  discs.forEach((d, i) => { d.q = new THREE.Quaternion().setFromUnitVectors(Z1, d.n); discMesh.setColorAt(i, dCol.setHex(0xe8eef4)); });
  const setDiscs = (k, t, sparkle) => {
    const n = k * discs.length;
    discs.forEach((d, i) => {
      const s = i < n ? Math.min(1, (n - i) / 300) : 0.0001;
      dm.position.copy(d.p); dm.quaternion.copy(d.q); dm.scale.setScalar(Math.max(0.0001, s)); dm.updateMatrix(); discMesh.setMatrixAt(i, dm.matrix);
      if (sparkle > 0) { const w = Math.sin(d.p.x * 0.25 - t * 7 + d.p.y * 0.3); const g = Math.max(0, w) ** 8; dCol.setRGB(0.82 + 0.18 * g * sparkle, 0.86 + 0.14 * g * sparkle, 0.9 + 0.1 * g * sparkle); discMesh.setColorAt(i, dCol); }
    });
    discMesh.instanceMatrix.needsUpdate = true; if (discMesh.instanceColor) discMesh.instanceColor.needsUpdate = true; discMesh.visible = n > 0.5;
  };
  setDiscs(0, 0, 0);
  const glints = [];
  for (let n = 0; n < 40; n++) { const g = kit.label(scene, '✦', [0, 0, 0], 2.2, { color: '#ffffff', stroke: 'rgba(255,255,255,0.2)' }); g.visible = false; glints.push({ g, d: discs[Math.floor((n * 7919) % discs.length)] }); }

  // ---------------- props ----------------
  const coins = new THREE.Group(); coins.position.set(-72, 0, 22); scene.add(coins);
  const coinL = [];
  for (let s = 0; s < 4; s++) for (let n = 0; n < 12; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.8, 20), kit.mat(0xf2c230, { metalness: 0.6, roughness: 0.3 })); c.position.set((s % 2) * 5.5 - 2.75, n * 0.85 + 0.4, Math.floor(s / 2) * 5.5 - 2.75); coins.add(c); coinL.push({ c, k: s * 12 + n }); }
  const tag = kit.label(scene, '£££££', [-72, 20, 22], 7, { color: '#ffd84a' }); tag.visible = false;
  const nozzle = new THREE.Group(); scene.add(nozzle); nozzle.visible = false;
  kit.rod(nozzle, [0, 0, 0], [0, 0, 5], 0.6, 0x3a3f46); kit.rod(nozzle, [0, 0, 5], [0, 30, 14], 0.35, 0x222222);
  const spray = [];
  for (let n = 0; n < 50; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), kit.mat(0x8f8d88)); scene.add(m); m.visible = false; spray.push({ m, ph: n / 50, ox: (n * 37 % 11) / 11 - 0.5, oy: (n * 53 % 13) / 13 - 0.5 }); }
  const lblCheap = kit.label(scene, 'ANY SHAPE, NORMAL PRICE', [0, 46, 4], 6, { color: '#ffd84a' }); lblCheap.visible = false;
  const lblGum = kit.label(scene, 'CHEWING GUM?', [0, 44, 4], 8); lblGum.visible = false;
  const painting = new THREE.Group(); painting.position.set(-74, 22, 18); scene.add(painting); painting.visible = false;
  kit.box(painting, [17, 13, 0.6], 0xc9a24a, [0, 0, 0], { center: true }); kit.box(painting, [15, 11, 0.8], 0x1d3aa8, [0, 0, 0], { center: true });
  const lblBlue = kit.label(scene, 'ART BLUE', [-74, 33, 18], 5, { color: '#7fa7ff' }); lblBlue.visible = false;
  const roller = new THREE.Group(); scene.add(roller); roller.visible = false;
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 44, 16), kit.mat(0x1d3aa8)); r.rotation.x = Math.PI / 2; roller.add(r); }
  const lbl15k = kit.label(scene, '15,000 DISCS', [0, 46, 4], 8, { color: '#ffd84a' }); lbl15k.visible = false;
  const polisher = new THREE.Group(); polisher.position.set(-70, 0, 26); scene.add(polisher); polisher.visible = false;
  kit.box(polisher, [6, 8, 6], 0x6b7078, [0, 0, 0]);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.6, 24), kit.mat(0xe8eef4, { metalness: 0.7, roughness: 0.15 })); hub.position.set(0, 8.6, 0); polisher.add(hub);
  for (let n = 0; n < 6; n++) { const sp = kit.box(hub, [0.5, 0.7, 3], 0x8a9099, [0, 0.3, 0], { center: true }); sp.rotation.y = n * Math.PI / 3; }
  const lblHub = kit.label(scene, 'HUBCAP POLISHER', [-70, 16, 26], 4); lblHub.visible = false;

  // bridge: steel box girder curving from car park to store
  const brCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(CP.x - 14, 13.6, CP.z - 13), new THREE.Vector3(50, 14.5, 52), new THREE.Vector3(36, 14.2, 38), new THREE.Vector3(30, 13.4, 22)]);
  const brGeo = new THREE.TubeGeometry(brCurve, 60, 2.2, 8, false);
  const bridge = new THREE.Mesh(brGeo, kit.mat(0xe9edf0, { roughness: 0.3, metalness: 0.3 })); bridge.castShadow = true; scene.add(bridge);
  bridge.scale.set(1, 0.7, 1); bridge.position.y = 13.6 * 0.3;
  const brTris = brGeo.index.count;
  const brWalk = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 0.9); p.visible = false; brWalk.push(p); }
  // medal + confetti
  const medal = new THREE.Group(); scene.add(medal); medal.visible = false;
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 1.2, 32), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.25, emissive: 0xffaa00, emissiveIntensity: 0.3 })); d.rotation.x = Math.PI / 2; medal.add(d); kit.box(medal, [3, 8, 0.6], 0x2f6fe6, [-2, 6, 0]); kit.box(medal, [3, 8, 0.6], 0xe6392f, [2, 6, 0]); }
  const lblAward = kit.label(scene, 'TOP UK AWARD', [0, 66, 4], 7, { color: '#ffd84a' }); lblAward.visible = false;
  const confetti = [], rCf = rng(77);
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [0.8, 0.8, 0.1], CL[n % 7], [0, 0, 0], { center: true }); confetti.push({ m, x: -40 + rCf() * 80, z: -10 + rCf() * 30, y0: 70 + rCf() * 20, ph: rCf() * 6, v: 5 + rCf() * 4 }); m.visible = false; }
  const title = kit.label(scene, 'SELFRIDGES', [0, 62, 4], 13); title.visible = false;
  const sub = kit.label(scene, 'Birmingham · 2003', [0, 51, 4], 5.5); sub.visible = false;

  // Gus + reflection pigeons (S15), Gus on the bridge (S18)
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const GD = discs.filter(d => d.p.z > 8 && d.p.y > 3 && d.p.y < 6 && d.p.x > -14 && d.p.x < 14).sort((a, b) => b.n.z - a.n.z)[0] || discs[0];
  const GP = GD.p.clone().addScaledVector(GD.n, 2.4); GP.y = 0;
  const refl = [];
  const RD = discs.filter(d => d.p.distanceTo(GD.p) < 7 && d.p.distanceTo(GD.p) > 1.5 && d.n.z > 0.3).slice(0, 10);
  RD.forEach(d => { const g = kit.pigeon(scene, 0.42); g.position.copy(d.p).addScaledVector(d.n, 0.12); g.position.y -= 0.45; g.lookAt(g.position.clone().add(d.n)); g.rotateY(-Math.PI / 2); g.visible = false; refl.push(g); });
  const uhOh = kit.bubble(scene, 'Uh oh...', [GP.x, 3.4, GP.z], 1.6); uhOh.visible = false;
  const peck = kit.bubble(scene, 'Hey you!', [GP.x, 3.4, GP.z], 1.6); peck.visible = false;
  const GT = brCurve.getPoint(0.35); GT.y += 2.2 * 0.7 + 13.6 * 0 - 0.2;
  const next = kit.bubble(scene, 'Next?', [GT.x, GT.y + 3, GT.z], 2.2); next.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const tmpV = new THREE.Color(1, 1, 1);
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); });
    shoppers.forEach((p, n) => { p.position.x = -70 + (((n * 2.3 + t * (n % 2 ? 1.4 : -1.2)) % 140) + 140) % 140; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12; });
    shoppers2.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // S1 glass box rises; S4 opaque; S5 morph
    const rise = prog(t, T0(1) + 0.1, D(1) * 0.75, ease.out);
    const m = prog(t, T0(5) + 0.4, D(5) * 0.7, ease.inOut);
    if (Math.abs(m - lastM) > 1e-4) { setBlob(blobGeo, m); lastM = m; }
    const yS = t < T0(1) ? 0.001 : Math.max(0.001, rise);
    [shell, frame, conc, blue].forEach(o => o.scale.y = yS * (o === blue ? 1.004 : 1));
    shell.visible = t >= T0(1) && t < T0(8) + 1.2;
    inside.visible = t >= T0(1) && t < T0(4) + 0.6; inside.scale.y = yS;
    const opq = prog(t, T0(4) + 0.1, 0.6);
    setT(glassMat, opq < 1); glassMat.opacity = lerp(0.22, 1, opq); glassMat.color.setRGB(lerp(0.62, 0.78, opq), lerp(0.78, 0.78, opq), lerp(0.86, 0.76, opq)); glassMat.depthWrite = opq > 0.5;
    // S3 sun floods in
    const glare = t >= T0(2) && t < T0(4) ? prog(t, T0(2) + 0.1, 0.8) : 0;
    rays.forEach((r, n) => { r.visible = glare > 0; if (r.visible) { r.position.set(-40 + n * 13, 30, 6); r.rotation.set(0.5, 0, -0.45); r.material.opacity = 0.4 + 0.15 * Math.sin(t * 9 + n); r.scale.set(1, glare, 1); } });
    clothes.forEach(c => c.material.color.copy(c.userData.c0).lerp(tmpV, 0.85 * prog(t, T0(3) + 0.3, 1.5)));
    show(lblBright, t, T0(3) + 1.2, T0(4));
    oldG.visible = t < T0(5) + 1.0;

    // S6 coins + price; S8 frame + spray concrete; S10 blue paint
    coinL.forEach(o => { o.c.visible = t >= T0(6) + 0.3 + o.k * 0.04 && t < T0(8); });
    show(tag, t, T0(6) + 1.0, T0(8));
    frame.visible = t >= T0(8) && t < T0(10) + D(10);
    const sp = prog(t, T0(8) + 0.5, D(8) * 0.8, ease.inOut);
    const spX = lerp(-A - 4, A + 4, sp);
    clipC.constant = spX; conc.visible = t >= T0(8) + 0.5;
    const nozOn = t >= T0(8) + 0.3 && t < T0(9);
    nozzle.visible = spray[0].m.visible = nozOn;
    if (nozOn) { nozzle.position.set(spX + 3, 8 + 10 * Math.sin(t * 3), 34); nozzle.rotation.set(0.15, 0, 0); }
    spray.forEach(s => { s.m.visible = nozOn; if (nozOn) { const k = (s.ph + t * 2.2) % 1; s.m.position.set(spX + 3 + s.ox * 4 * k, 8 + 10 * Math.sin(t * 3) + s.oy * 5 * k, lerp(34, 18, k)); } });
    show(lblCheap, t, T0(8) + 2.2, T0(9));
    show(lblGum, t, T0(9) + 1.2, T0(10));
    const pb = prog(t, T0(10) + 0.4, D(10) * 0.75, ease.inOut), pbX = lerp(-A - 4, A + 4, pb);
    clipB.constant = pbX; blue.visible = t >= T0(10) + 0.4;
    roller.visible = t >= T0(10) + 0.3 && pb < 1; roller.position.set(pbX, 18, 4); roller.rotation.z = t * 6;
    show(painting, t, T0(10) + 0.8, T0(11)); painting.rotation.y = Math.sin(t * 2) * 0.2;
    show(lblBlue, t, T0(10) + 1.4, T0(11));
    if (t >= T0(10) + 0.4 + D(10) * 0.75) { conc.visible = false; frame.visible = false; }

    // S12 discs, S13 sparkle
    const dk = prog(t, T0(12) + 0.3, D(12) * 0.8, ease.linear);
    const spk = t >= T0(13) ? 1 : 0;
    if (t >= T0(12)) setDiscs(dk, t, spk); else discMesh.visible = false;
    show(lbl15k, t, at(/^15|fifteen/, T0(12)) ?? T0(12) + 0.8, T0(13));
    show(polisher, t, at(/^hubcap|car$/, T0(12)) ?? T0(12) + 2.5, T0(13)); hub.rotation.y = t * 14;
    show(lblHub, t, at(/^hubcap|car$/, T0(12)) ?? T0(12) + 2.5, T0(13));
    glints.forEach((g, n) => { const on = t >= T0(13) && t < T0(14) + D(14) && discMesh.visible; g.g.visible = on; if (on) { const ph = (t * 1.3 + n * 0.37) % 1; g.g.position.copy(g.d.p).addScaledVector(g.d.n, 0.8); kit.popScale(g.g, Math.sin(ph * Math.PI) ** 3); } });

    // S14 bridge grows, shoppers walk it
    const bk = t < T0(14) ? 0 : prog(t, T0(14) + 0.5, D(14) * 0.6, ease.out);
    bridge.visible = bk > 0.001; brGeo.setDrawRange(0, Math.floor(brTris * bk / 3) * 3);
    brWalk.forEach((p, n) => { p.visible = bk >= 1 && t < T0(18) - 0.3; if (p.visible) { const u = ((t * 0.08 + n / 6) % 1); const q = brCurve.getPoint(u); p.position.set(q.x, q.y * 0.7 + 13.6 * 0.3 + 1.5, q.z); } });

    // S15 Gus vs reflections
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const u = t - T0(15);
      gus.position.set(GP.x, Math.abs(Math.sin(t * 9)) * 0.1, GP.z); gus.lookAt(GD.p.x, 0, GD.p.z); gus.rotateY(-Math.PI / 2);
      const pk = u < 2.2 ? Math.max(0, Math.sin(u * 10)) : 0; gus.position.addScaledVector(GD.n.clone().setY(0).normalize(), -pk * 0.5);
      gus.userData.flap(t, u > 2.4 && u < 3.0);
    } else if (t >= T0(18) - 0.2) { gOn = true; gus.position.copy(GT); gus.rotation.set(0, Math.PI * 0.8 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    show(peck, t, T0(15) + 0.4, T0(15) + 2.2);
    refl.forEach((g, n) => { const ta = T0(15) + 2.2 + n * 0.08; g.visible = t >= ta && t < T0(16); if (g.visible) kit.popScale(g, prog(t, ta, 0.3, ease.back)); });
    show(uhOh, t, T0(15) + 2.6, T0(16));
    next.position.set(GT.x, GT.y + 2.6, GT.z); show(next, t, T0(18) + 0.3, 1e9);

    // S16 medal
    medal.visible = t >= T0(16) + 0.4 && t < T0(17);
    if (medal.visible) { medal.position.set(0, 52, 4); medal.rotation.y = t * 2.5; kit.popScale(medal, prog(t, T0(16) + 0.4, 0.5, ease.back)); }
    show(lblAward, t, at(/^british|award/, T0(16)) ?? T0(16) + 1.5, T0(17));
    confetti.forEach(c => { c.m.visible = t >= T0(16) + 0.6 && t < T0(17); if (c.m.visible) { const k = t - T0(16) - 0.6; c.m.position.set(c.x + Math.sin(t * 2 + c.ph) * 2, c.y0 - c.v * k, c.z); c.m.rotation.set(t * 4 + c.ph, t * 3, 0); } });
    show(title, t, T0(17) + 0.6, T0(18));
    show(sub, t, T0(17) + 1.1, T0(18));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-330, -74, k); return { pos: [x, lerp(5, 3, k), lerp(ZR - 2, ZR - 3, k)], look: [x + lerp(50, 12, k), lerp(3, 2.4, k), lerp(ZR - 5, ZR - 8, k)] }; })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 95, radius2: 78, height: 10, height2: 24, a0: -0.9, a1: 0.2, lookY: 14 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-30, 30, 70], look: [0, 16, 0] }, to: { pos: [-22, 26, 58], look: [0, 16, 0] }, push: 0.1, drift: 0.6 })
    .follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-70, 50, k), 22, 74], look: [lerp(-30, 40, k), 12, -2] }; })
    .add({ t0: T0(4), from: { pos: [-70, 5, 84], look: [0, 14, 0] }, to: { pos: [-30, 16, 44], look: [0, 15, 0] }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 100, radius2: 75, height: 8, height2: 22, a0: -0.9, a1: 0.35, lookY: 15 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [-40, 0, 10], radius: 70, radius2: 55, height: 10, height2: 16, a0: 0.1, a1: -0.7, lookY: 12 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-60, 12, 62], look: [-10, 14, 0] }, to: { pos: [-50, 10, 52], look: [-10, 14, 0] }, push: 0 })
    .follow(T0(8), (t, u) => { const k = prog(t, T0(8) + 0.5, D(8) * 0.8, ease.inOut), x = lerp(-A - 4, A + 4, k); return { pos: [x - 22, 16, 62], look: [x + 4, 13, 4] }; })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 105, radius2: 85, height: 30, height2: 16, a0: -0.6, a1: 0.5, lookY: 14 }, push: 0 })
    .follow(T0(10), (t, u) => { const k = prog(t, T0(10) + 0.4, D(10) * 0.75, ease.inOut), x = lerp(-A - 4, A + 4, k); return { pos: [x - 30, 10, 66], look: [x, 14, 4] }; })
    .add({ t0: T0(11), from: { pos: [70, 40, 80], look: [0, 14, 0] }, to: { pos: [40, 14, 46], look: [0, 14, 0] }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 72, radius2: 52, height: 6, height2: 14, a0: -0.8, a1: 0.6, lookY: 14 }, push: 0 })
    .follow(T0(13), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-48, 40, k), lerp(4, 9, k), lerp(40, 44, k)], look: [lerp(-30, 26, k), 15, 0] }; })
    .add({ t0: T0(14), orbit: { center: [44, 12, 44], radius: 46, radius2: 36, height: 2, height2: 8, a0: -1.25, a1: -0.2, lookY: 0 }, push: 0 })
    .follow(T0(15), (t, u) => { const b = -0.9 + 1.5 * u, r = lerp(7, 5, u); return { pos: [GP.x + Math.sin(b) * r, 2.2, GP.z + Math.cos(b) * r + 2], look: [GP.x, 1.6, GP.z - 1.2] }; })
    .add({ t0: T0(16), orbit: { center: [0, 20, 0], radius: 90, radius2: 76, height: 22, height2: 32, a0: -0.5, a1: 0.7, lookY: 22 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [-20, 0, 0], radius: 120, radius2: 100, height: 10, height2: 22, a0: -0.25, a1: 0.65, lookY: 30 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(18), orbit: { center: [GT.x, GT.y, GT.z], radius: 6, radius2: 4.5, height: 2.6, height2: 1.8, a0: 0.2, a1: 2.8, lookY: 1.1 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(7), T0(11), at(/^15|fifteen/, T0(12)), T0(15) + 2.2, T0(16) + 0.4, T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(3) + 1.2, T0(6) + 1.0, T0(8) + 2.2, T0(9) + 1.2, T0(10) + 0.8, T0(15) + 0.4, T0(15) + 2.2, T0(15) + 2.6, T0(17) + 0.6, T0(18) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(16) + 0.4, type: 'ding' }, { t: T0(7) + 0.2, type: 'ding' }, { t: T0(13) + 0.2, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

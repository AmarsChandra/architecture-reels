// G-Cans (Metropolitan Area Outer Underground Discharge Channel) — scene + shot list.
// World: a cutaway diorama. Ground surface y = 0; the cut face is the plane z = 0 (camera side is +z).
// x runs west (-) -> east (+): five small rivers, the silos and the tunnel under the suburbs, then the
// surge tank, the pump station and the Edo River. Horizontal distances are compressed; depths are real metres.
import { instBoxes, withFollow, hudPlace, liveLabel, streakTex, waterMat, halfPipe, umbrellaPerson, rain } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R = rng(2006);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- layout ----------------
  const X0 = -520, X1 = 720, ZB = -700, YB = -110, ZX = -89.8;   // diorama extents; ZX = back of the x-ray slab
  const RIV = [-350, -290, -235, -145, -55], RW = 14, TR = -5;   // rivers (x), width, trench floor
  const SILO = [{ x: -320, n: 5 }, { x: -205, n: 4 }, { x: -115, n: 3 }, { x: -25, n: 2 }, { x: 45, n: 1 }];
  const SZ = -22, SR = 15, SD = -70;                              // silo centre z, radius, bottom
  const feed = [0, 0, 1, 2, 3];                                   // river i -> silo index
  const TY = -52, TRad = 5;                                       // tunnel centre y, radius
  const TK = { x0: 64, x1: 241, y0: -40, y1: -22, z0: -80, z1: -2 };   // surge tank (177 x 78 x 18)
  const EDO = { x0: 330, x1: 520, bot: -12, top: -2 };
  const PH = { x0: 244, x1: 296, y0: -42, z0: -64 };              // pump hall
  const POOL = { x: 205, z: -114 };

  // ---------------- ground: x-ray slab (z in [ZX,0]) + solid back block, trenches for rivers + Edo ----------------
  const segs = [];  // [x0,x1,top]
  { const cuts = [...RIV.map(x => [x - RW / 2, x + RW / 2, TR]), [EDO.x0, EDO.x1, EDO.bot]].sort((a, b) => a[0] - b[0]);
    let x = X0; for (const c of cuts) { segs.push([x, c[0], 0]); segs.push(c); x = c[1]; } segs.push([x, X1, 0]); }
  const soilMat = kit.mat(0x9a7752, { unique: true, transparent: true, opacity: 1 });
  const backMat = kit.mat(0x8c6a48);
  const xr = [];
  for (const [a, b, top] of segs) {
    const m = kit.box(scene, [b - a, top - YB, -ZX], 0, [(a + b) / 2, YB, ZX / 2], { material: soilMat }); m.castShadow = false; xr.push(m);
    const k = kit.box(scene, [b - a, top - YB, ZX - ZB], 0, [(a + b) / 2, YB, (ZX + ZB) / 2], { material: backMat }); k.castShadow = false;
    if (top === 0) kit.plane(scene, [b - a, -ZB], 0xcfc6b0, [(a + b) / 2, 0.02, ZB / 2]);
    else kit.plane(scene, [b - a, -ZB], 0x7d7466, [(a + b) / 2, top + 0.02, ZB / 2]);
  }
  kit.plane(scene, [4000, 4000], 0x6f5a44, [0, YB - 0.1, 0]);       // table under the diorama
  kit.plane(scene, [4000, 2400], 0xb9b3a2, [0, -0.1, ZB - 1150]);   // far land
  // strata bands + water table on the back face of the x-ray slab
  const strata = new THREE.Group(); scene.add(strata);
  [[-8, 0x8a6a4a], [-24, 0x7f5f40], [-46, 0x93734f], [-70, 0x7a5a3c], [-92, 0x86664a]].forEach(([y, c], n) =>
    kit.box(strata, [X1 - X0, 3 + n, 0.3], c, [(X0 + X1) / 2, y, ZX - 0.05]));
  kit.box(strata, [X1 - X0, 1.2, 0.3], 0x4f9ac8, [(X0 + X1) / 2, -14, ZX - 0.02], { emissive: 0x2a6f9e, emissiveIntensity: 0.3 });
  const speck = []; for (let n = 0; n < 900; n++) speck.push({ p: [X0 + R() * (X1 - X0), -2 - R() * 100, ZX + 0.25], s: [1 + R() * 2.5, 0.5 + R(), 0.1] });
  instBoxes(strata, kit.mat(0x6e5236), speck, false);

  // ---------------- rivers: trench water (flowing), bank walls with weirs ----------------
  const riverTex = streakTex(3, { base: '#4a8fb8', n: 90 }); riverTex.repeat.set(1, 40);
  const riverMat = waterMat(riverTex);
  const rivers = RIV.map((x, i) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(RW, 1, -ZB), riverMat); w.position.set(x, TR, ZB / 2); w.receiveShadow = true; scene.add(w);
    const geo = w.geometry; geo.translate(0, 0.5, 0);
    const side = Math.sign(SILO[feed[i]].x - x);
    const walls = [], weir = [];
    for (const s of [-1, 1]) for (const [za, zb] of [[ZB, -147], [-133, -69], [-55, -34], [-34, -10], [-10, 0]]) {
      const g = new THREE.BoxGeometry(1.2, 1, zb - za); g.translate(0, 0.5, 0);
      const isWeir = s === side && za === -34;
      const m = new THREE.Mesh(g, isWeir ? kit.mat(0xf2c14e, { unique: true }) : kit.mat(0xb7b2a6)); m.castShadow = m.receiveShadow = true;
      m.position.set(x + s * (RW / 2 + 0.6), 0, (za + zb) / 2); scene.add(m);
      (isWeir ? weir : walls).push(m);
    }
    return { x, w, walls, weir, side };
  });
  // intake channel + spill sheet from each weir to its silo
  const sheetTex = streakTex(5, { base: '#6aaed6', n: 60, horiz: true }); sheetTex.repeat.set(2, 1);
  const sheetMat = waterMat(sheetTex, { opacity: 0.9, side: THREE.DoubleSide });
  const intakes = rivers.map((r, i) => {
    const s = SILO[feed[i]], xa = r.x + r.side * (RW / 2 + 1.2), xb = s.x - r.side * (SR - 1);
    const len = Math.abs(xb - xa), cx = (xa + xb) / 2;
    kit.box(scene, [len, 0.4, 24], 0x8f8a80, [cx, -1.4, -22]);
    kit.box(scene, [len, 1.4, 0.8], 0xb7b2a6, [cx, -1.0, -34.4]); kit.box(scene, [len, 1.4, 0.8], 0xb7b2a6, [cx, -1.0, -9.6]);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(len + 2, 23), sheetMat); sh.rotation.x = -Math.PI / 2; sh.position.set(cx, -0.7, -22); sh.visible = false; scene.add(sh);
    return { sh, xa, xb, cx };
  });

  // ---------------- suburbs: instanced houses, roads, field, trees, far city ----------------
  const free = (x, z, m = 0) => {
    if (RIV.some(rx => Math.abs(x - rx) < 12.5 + m)) return false;
    if (x > 300 - m) return false;
    if (SILO.some(s => Math.hypot(x - s.x, z - SZ) < 22 + m)) return false;
    if (x > TK.x0 - 8 && x < 300 && z > -92) return false;
    if (Math.abs(x - POOL.x) < 26 && Math.abs(z - POOL.z) < 18) return false;
    if (Math.abs(z + 62) < 7.5 || Math.abs(z + 140) < 7.5) return false;
    return true;
  };
  const wallsA = [], wallsB = [], roofs = [[], [], []], hs = [];
  for (let x = X0 + 30; x < 300; x += 12) for (let z = -7; z > -420; z -= 12) {
    const jx = x + (R() - 0.5) * 2.5, jz = z + (R() - 0.5) * 2;
    if (!free(jx, jz) || R() < 0.08) continue;
    const w = 6 + R() * 3, d = 6 + R() * 2.5, h = 3 + R() * 3.2, ry = R() < 0.5 ? 0 : Math.PI / 2;
    (R() < 0.6 ? wallsA : wallsB).push({ p: [jx, h / 2, jz], s: [w, h, d], ry });
    roofs[Math.floor(R() * 3)].push({ p: [jx, h, jz], s: [w + 0.6, d, d], ry });
    hs.push([jx, jz]);
  }
  instBoxes(scene, kit.mat(0xf1ece2), wallsA); instBoxes(scene, kit.mat(0xe0d5c2), wallsB);
  // gable roofs: triangular prism, instanced
  const prism = new THREE.CylinderGeometry(0.62, 0.62, 1, 3, 1); prism.rotateZ(Math.PI / 2); prism.rotateX(Math.PI / 6); prism.translate(0, 0.3, 0);
  [0x4a5563, 0x8b4a3d, 0x3f6b78].forEach((c, k) => {
    const L = roofs[k], m = new THREE.InstancedMesh(prism, kit.mat(c), Math.max(1, L.length)), d = new THREE.Object3D();
    L.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.ry, 0); d.scale.set(o.s[0], o.s[1] * 0.45, o.s[2]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.count = L.length; m.castShadow = m.receiveShadow = true; scene.add(m);
  });
  // roads (+ bridges)
  for (const zr of [-62, -140]) {
    kit.box(scene, [300 - X0, 0.12, 9], 0x4b4f55, [(X0 + 300) / 2, 0, zr]);
    for (let x = X0 + 10; x < 300; x += 8) kit.box(scene, [3, 0.13, 0.25], 0xf4f1ea, [x, 0, zr]);
    RIV.forEach(rx => kit.box(scene, [RW + 3, 1.2, 10], 0x9a958b, [rx, -1.1, zr]));
  }
  // sports field above the surge tank
  kit.box(scene, [TK.x1 - TK.x0, 0.1, TK.z1 - TK.z0], 0x8cc56b, [(TK.x0 + TK.x1) / 2, 0, (TK.z0 + TK.z1) / 2]);
  kit.box(scene, [TK.x1 - TK.x0 - 20, 0.12, 0.4], 0xffffff, [(TK.x0 + TK.x1) / 2, 0, -41]);
  for (let n = 0; n < 40; n++) kit.tree(scene, [TK.x0 + R() * (TK.x1 - TK.x0), 0, -86 - R() * 6], 1.4 + R());
  for (let n = 0; n < 90; n++) { const x = X0 + R() * (300 - X0), z = -10 - R() * 400; if (free(x, z, 2)) kit.tree(scene, [x, 0, z], 1 + R() * 0.8); }
  kit.city(scene, [-700, -1150, 760, -760], { seed: 16, minH: 20, maxH: 160, cell: 34, fill: 0.85 });

  // street life: cars (with spray) and umbrella people on the hook street
  const cars = [];
  for (let n = 0; n < 22; n++) {
    const zr = n < 14 ? -62 : -140, dirn = n % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0.06, zr + dirn * 2.1], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI);
    const spray = []; for (const s of [-1, 1]) { const b = kit.box(c, [1.2, 0.9, 0.5], 0xeaf4fb, [-2.4, 0, s * 1.1], { unique: true, transparent: true, opacity: 0.75 }); b.castShadow = false; spray.push(b); }
    cars.push({ c, zr, dirn, x0: n * 61, v: 9 + (n % 4) * 2, spray });
  }
  const walkers = [];
  for (let n = 0; n < 34; n++) {
    const p = umbrellaPerson(kit, scene, [0, 0, -62 + (n % 2 ? 5.6 : -5.6)], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x222831, 0x6cc3a0][n % 5]);
    walkers.push({ p, x0: -300 + R() * 200, v: (n % 3 ? 1 : -1) * (1.1 + R() * 0.6), ph: R() * 6 });
  }

  // flood sheet over the streets (storm beats)
  const floodTex = streakTex(7, { base: '#6f9fb8', streak: 'rgba(225,240,250,0.55)', n: 120, len: 22 }); floodTex.repeat.set(40, 30);
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(860, 440), waterMat(floodTex, { opacity: 0.88 }));
  flood.rotation.x = -Math.PI / 2; flood.position.set(-90, -0.6, -220); scene.add(flood);
  const flood2 = new THREE.Mesh(new THREE.PlaneGeometry(70, 180), flood.material); flood2.rotation.x = -Math.PI / 2; flood2.position.set(-40, -0.6, -95); scene.add(flood2);
  const rainM = rain(scene, 1500);

  // ---------------- naive pumps (S5-S6) ----------------
  const jetSets = [];
  // particles along a curve fn(u)->Vector3
  const mkJet = (fn, n, speed, size, color = 0xd8ecf8) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), kit.mat(color, { roughness: 0.3 }), n); m.frustumCulled = false; scene.add(m);
    const base = []; for (let i = 0; i < n; i++) base.push([R(), (R() - 0.5) * size * 3, (R() - 0.5) * size * 3]);
    const d = new THREE.Object3D(); const o = { m, on: false };
    o.update = t => { m.visible = o.on; if (!o.on) return; for (let i = 0; i < n; i++) { const b = base[i], u = (b[0] + t * speed) % 1, p = fn(u); d.position.set(p.x + b[1], p.y + b[2], p.z + b[1]); d.rotation.set(u * 9, u * 7, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); } m.instanceMatrix.needsUpdate = true; };
    jetSets.push(o); return o;
  };
  const pumps = RIV.map((x, i) => {
    const g = new THREE.Group(); g.position.set(x + 11, 0, -100); scene.add(g);
    kit.box(g, [6, 4.5, 6], 0xff6b3d, [0, 0, 0]); kit.box(g, [6.4, 0.6, 6.4], 0x3a3f47, [0, 4.5, 0]);
    const to = i < 4 ? RIV[i + 1] : RIV[3];
    const A = V3(x, 2, -100), B = V3(to, 2, -100), H = 16;
    const arc = u => V3(lerp(A.x, B.x, u), lerp(A.y, B.y, u) + H * 4 * u * (1 - u), -100);
    const pipe = []; for (let k = 0; k < 12; k++) pipe.push(kit.rod(g, arc(k / 12).sub(g.position).toArray(), arc((k + 1) / 12).sub(g.position).toArray(), 0.7, 0x8e959c));
    pipe.forEach(p => (p.castShadow = true));
    const jet = mkJet(u => arc(u).add(V3(0, 1.2, 0)), 60, 0.9, 0.9);
    g.visible = false; return { g, jet, to };
  });

  // ---------------- underground: silos, tunnel, tank, pump hall ----------------
  const concrete = kit.mat(0xd3d0c8, { unique: true }); concrete.side = THREE.DoubleSide;
  const concreteIn = kit.mat(0xb9b5ac, { unique: true }); concreteIn.side = THREE.DoubleSide;
  const interiorOnly = [];   // closing geometry used only for the inside shots
  const fallTex = streakTex(11, { base: '#5aa2cf', n: 110, len: 70 }); fallTex.repeat.set(4, 2);
  const fallMat = waterMat(fallTex, { opacity: 0.8, side: THREE.DoubleSide });
  const poolTex = streakTex(13, { base: '#3f86b3', n: 80, len: 18, streak: 'rgba(230,245,255,0.6)' }); poolTex.repeat.set(3, 3);
  const swirlMat = waterMat(poolTex);
  const silos = SILO.map((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, SZ); scene.add(g);
    const body = halfPipe(g, SR, -SD, concrete, 'y'); body.position.y = SD / 2;
    const front = halfPipe(g, SR, -SD, concreteIn, 'y', true); front.position.y = SD / 2; interiorOnly.push(front);
    for (let y = -8; y > SD; y -= 10) { const ring = new THREE.Mesh(new THREE.TorusGeometry(SR - 0.3, 0.35, 6, 40, Math.PI), kit.mat(0x9b978f)); ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI; ring.position.y = y; g.add(ring); }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(SR, 40), concrete); floor.rotation.x = -Math.PI / 2; floor.position.y = SD; g.add(floor);
    // falling water curtain + swirling pool at the bottom
    const fall = new THREE.Mesh(new THREE.CylinderGeometry(SR - 1.2, SR - 3.5, -SD - 6, 32, 1, true), fallMat); fall.position.y = (SD + 6) / 2 - 0.5; g.add(fall);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(SR - 0.4, SR - 0.4, 1, 32), swirlMat); pool.position.y = SD; g.add(pool);
    // surface cap: ring wall + grate
    const cap = new THREE.Group(); g.add(cap);
    const capRing = new THREE.Mesh(new THREE.CylinderGeometry(SR + 1, SR + 1, 2.4, 40, 1, true), concrete); capRing.position.y = 1.0; cap.add(capRing);
    const top = new THREE.Mesh(new THREE.RingGeometry(SR, SR + 1.6, 40), kit.mat(0xe6e2da)); top.rotation.x = -Math.PI / 2; top.position.y = 2.2; cap.add(top);
    const grate = new THREE.Group(); cap.add(grate);
    for (let k = -SR + 2; k < SR; k += 2.5) { const L = 2 * Math.sqrt(SR * SR - k * k); kit.box(grate, [0.35, 0.35, L], 0x3a3f47, [k, 0.1, 0]); }
    kit.box(grate, [2 * SR, 0.3, 0.5], 0x3a3f47, [0, 0.1, 0]);
    g.visible = true;
    return { ...s, g, body, front, fall, pool, cap, grate, under: [body, front, floor, fall, pool, ...g.children.filter(o => o.geometry && o.geometry.type === 'TorusGeometry')] };
  });
  // tunnel segments between silos
  const tunTex = streakTex(17, { base: '#4b93c2', n: 120, len: 50, horiz: true }); tunTex.repeat.set(30, 1);
  const tunWaterMat = waterMat(tunTex, { emissive: 0x6f9fc4, ei: 0.45 });
  const tunnel = new THREE.Group(); scene.add(tunnel);
  const lampMat = kit.mat(0xfff1c4, { emissive: 0xffe6a0, emissiveIntensity: 1.6 });
  const tunSegs = [];
  for (let i = 0; i < 4; i++) {
    const a = SILO[i].x + SR - 0.5, b = SILO[i + 1].x - SR + 0.5, L = b - a, cx = (a + b) / 2;
    const back = halfPipe(tunnel, TRad, L, concrete, 'x'); back.position.set(cx, TY, SZ);
    const front = halfPipe(tunnel, TRad, L, concreteIn, 'x', true); front.position.set(cx, TY, SZ); interiorOnly.push(front);
    for (let x = a + 3; x < b; x += 7) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(TRad - 0.15, 0.28, 5, 24), kit.mat(0x8f8b83)); rib.rotation.y = Math.PI / 2; rib.position.set(x, TY, SZ); tunnel.add(rib);
      kit.box(tunnel, [1.2, 0.3, 0.5], 0, [x + 3.5, TY + TRad - 0.9, SZ - 1.5], { material: lampMat });
    }
    const w = new THREE.Mesh(new THREE.BoxGeometry(L, 1, 8.4), tunWaterMat); w.geometry.translate(0, 0.5, 0); w.position.set(cx, TY - 4.3, SZ); tunnel.add(w);
    tunSegs.push({ a, b, w });
  }
  // connection from silo 1 to the tank
  kit.box(scene, [8, 8, 20], 0, [TK.x0 - 4, TK.y0 + 0.5, SZ], { material: concrete });
  // surge: high water + foam front
  const surgeMat = waterMat(tunTex.clone(), { opacity: 0.92 }); surgeMat.map.needsUpdate = true; surgeMat.map.repeat.set(30, 1);
  const surge = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 9.2), surgeMat); surge.geometry.translate(-0.5, 0.5, 0); surge.position.set(0, TY - 4.6, SZ); scene.add(surge);
  const foam = new THREE.Group(); scene.add(foam);
  for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + R() * 1.4, 0), kit.mat(0xf4fbff, { roughness: 0.6 })); b.position.set(-R() * 6, -3 + R() * 7, (R() - 0.5) * 8); b.userData.ph = R() * 6; foam.add(b); }

  // surge tank
  const tank = new THREE.Group(); scene.add(tank);
  const tankIn = new THREE.Group(); tank.add(tankIn);
  const TW = TK.x1 - TK.x0, TD = TK.z1 - TK.z0, TH = TK.y1 - TK.y0, tcx = (TK.x0 + TK.x1) / 2, tcz = (TK.z0 + TK.z1) / 2;
  kit.box(tankIn, [TW + 2, 1.2, TD + 2], 0, [tcx, TK.y0 - 1.2, tcz], { material: concrete });
  kit.box(tankIn, [TW + 2, TH, 1.2], 0, [tcx, TK.y0, TK.z0 - 0.6], { material: concrete });
  kit.box(tankIn, [1.2, TH, TD], 0, [TK.x0 - 0.6, TK.y0, tcz], { material: concrete });
  kit.box(tankIn, [1.2, TH, TD], 0, [TK.x1 + 0.6, TK.y0, tcz], { material: concrete });
  const roof = kit.box(tankIn, [TW + 2, 1.5, TD + 2], 0, [tcx, TK.y1, tcz], { material: concreteIn });
  const tankFront = kit.box(tankIn, [TW + 2, TH, 1.2], 0, [tcx, TK.y0, TK.z1 + 0.6], { material: concreteIn }); interiorOnly.push(tankFront);
  // wall lamps along the back wall
  for (let x = TK.x0 + 8; x < TK.x1; x += 16) kit.box(tankIn, [2.2, 0.5, 0.4], 0, [x, TK.y1 - 3, TK.z0 + 0.3], { material: lampMat });
  // 59 pillars (7 m along x, 2 m along z, 18 m tall): 12 columns x 5 rows minus one at the inlet
  const pilMat = kit.mat(0xcfcac0, { unique: true }), pilHot = kit.mat(0xff8a4a, { unique: true, emissive: 0xff5a1f, emissiveIntensity: 0.45 });
  const pillars = [];
  const rowZ = r => TK.z1 - TD * (r + 0.5) / 5, colX = c => TK.x0 + TW * (c + 0.5) / 12;
  for (let c = 0; c < 12; c++) for (let r = 0; r < 5; r++) {
    if (c === 0 && r === 2) continue;
    const m = kit.box(tankIn, [7, TH, 2], 0, [colX(c), TK.y0, rowZ(r)], { material: pilMat }); m.userData.cr = [c, r]; pillars.push(m);
  }
  pillars.sort((a, b) => a.userData.cr[0] - b.userData.cr[0] || b.userData.cr[1] - a.userData.cr[1]);
  // water in the tank
  const tankTex = streakTex(19, { base: '#3c86b6', n: 140, len: 30, horiz: true }); tankTex.repeat.set(14, 8);
  const tankWater = new THREE.Mesh(new THREE.PlaneGeometry(TW, TD), waterMat(tankTex, { emissive: 0x6f9fc4, ei: 0.4 })); tankWater.rotation.x = -Math.PI / 2; tankWater.position.set(tcx, TK.y0 + 0.4, tcz); tankIn.add(tankWater);
  // light shafts from roof openings + skylight squares + dust motes
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beams = [];
  const skyl = [[92, -20], [128, -62], [160, -30], [196, -56], [224, -18]];
  skyl.forEach(([x, z]) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 7.5, TH, 4, 1, true), beamMat); b.rotation.y = Math.PI / 4; b.position.set(x + 2, (TK.y0 + TK.y1) / 2, z); b.rotation.z = 0.12;
    tankIn.add(b); beams.push(b); interiorOnly.push(b);
    kit.box(tankIn, [6, 0.2, 6], 0xfff6dc, [x, TK.y1 - 0.15, z], { emissive: 0xfff1c8, emissiveIntensity: 1.5 });
  });
  const motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false }), 500); motes.frustumCulled = false; tankIn.add(motes); interiorOnly.push(motes);
  const moteBase = []; for (let i = 0; i < 500; i++) { const s = skyl[i % 5]; moteBase.push([s[0] + (R() - 0.5) * 12, R(), s[1] + (R() - 0.5) * 12, R() * 6]); }
  const tankLights = [[100, -45], [160, -40], [215, -45]].map(([x, z]) => { const l = new THREE.PointLight(0xffe2b8, 0, 90, 1.1); l.position.set(x, TK.y1 - 4, z); tankIn.add(l); return l; });
  const tunLight = new THREE.PointLight(0xffe6b0, 0, 60, 1.1); scene.add(tunLight);
  // buoyancy arrows under the tank
  const arrows = [];
  for (let x = TK.x0 + 15; x < TK.x1; x += 24) {
    const g = new THREE.Group(); g.position.set(x, TK.y0 - 14, TK.z1 - 6); scene.add(g);
    kit.box(g, [1.4, 7, 1.4], 0x4fb3ff, [0, 0, 0], { emissive: 0x1f7fd6, emissiveIntensity: 0.6 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.5, 8), kit.mat(0x4fb3ff, { emissive: 0x1f7fd6, emissiveIntensity: 0.6 })); cone.position.y = 8.7; g.add(cone);
    g.visible = false; arrows.push(g);
  }

  // pump hall + turbines + outlet pipes to the Edo
  const hall = new THREE.Group(); scene.add(hall);
  kit.box(hall, [PH.x1 - PH.x0, 1, -PH.z0], 0, [(PH.x0 + PH.x1) / 2, PH.y0 - 1, PH.z0 / 2], { material: concrete });
  kit.box(hall, [PH.x1 - PH.x0, -PH.y0, 1], 0, [(PH.x0 + PH.x1) / 2, PH.y0, PH.z0], { material: concrete });
  kit.box(hall, [1, -PH.y0, -PH.z0], 0, [PH.x1, PH.y0, PH.z0 / 2], { material: concrete });
  const station = new THREE.Group(); scene.add(station);
  kit.box(station, [PH.x1 - PH.x0, 13, 50], 0xf1f3f4, [(PH.x0 + PH.x1) / 2, 0, -37]);
  kit.box(station, [PH.x1 - PH.x0 + 0.2, 2, 50.2], 0x3f7fc0, [(PH.x0 + PH.x1) / 2, 9, -37]);
  for (let k = 0; k < 4; k++) kit.box(station, [2.4, 9, 2.4], 0xa9b0b6, [252 + 12 * k, 13, -52]);
  const turbines = [], outJets = [];
  for (let k = 0; k < 4; k++) {
    const x = 252 + 12 * k, z = -14 - 10 * k;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 7, 24), kit.mat(0x3f7fc0)); drum.rotation.x = Math.PI / 2; drum.position.set(x, -34, z); drum.castShadow = true; hall.add(drum);
    const wheel = new THREE.Group(); wheel.position.set(x, -34, z + 3.7); hall.add(wheel);
    for (let b = 0; b < 6; b++) { const arm = new THREE.Group(); arm.rotation.z = b * Math.PI / 3; wheel.add(arm); kit.box(arm, [0.9, 3.6, 0.35], 0xf2c14e, [0, 0.2, 0]); }
    kit.box(wheel, [1.4, 1.4, 0.5], 0x222831, [0, -0.7, 0.1]);
    turbines.push(wheel);
    kit.rod(hall, [x, -30, z], [x, 7, z], 1.3, 0x8e959c, { shadow: true });
    kit.rod(hall, [x, 7, z], [EDO.x0 + 4, 7, z], 1.3, 0x8e959c, { shadow: true });
    const A = V3(EDO.x0 + 4, 7, z);
    outJets.push(mkJet(u => V3(A.x + u * 34, A.y + 4 * u - 13 * u * u, z), 90, 1.4, 1.1, 0xe6f4fc));
  }
  // Edo River: trench water, levees, barges
  const edoTex = streakTex(23, { base: '#3d7fae', n: 140, len: 40 }); edoTex.repeat.set(8, 40);
  const edo = new THREE.Mesh(new THREE.BoxGeometry(EDO.x1 - EDO.x0, EDO.top - EDO.bot, -ZB), waterMat(edoTex)); edo.position.set((EDO.x0 + EDO.x1) / 2, (EDO.top + EDO.bot) / 2, ZB / 2); scene.add(edo);
  for (const x of [EDO.x0 - 6, EDO.x1 + 6]) { kit.box(scene, [12, 8, -ZB], 0x8fbf6a, [x, 0, ZB / 2]); kit.box(scene, [6, 0.3, -ZB], 0x9a958b, [x, 8, ZB / 2]); }
  const foamOut = []; for (let k = 0; k < 4; k++) { const f = kit.box(scene, [10, 0.6, 7], 0xf4fbff, [EDO.x0 + 38, EDO.top - 0.2, -14 - 10 * k], { unique: true }); f.visible = false; foamOut.push(f); }
  const barges = [0, 1].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [9, 2.2, 30], n ? 0x3a3f47 : 0xe86a5c, [0, -0.6, 0]); kit.box(g, [7, 3, 6], 0xf4f1ea, [0, 1.6, 10]); return g; });

  // spill particles: over each weir, across the intake, down through the grate
  const spills = [];
  intakes.forEach((it, i) => [-28, -22, -16].forEach(z => {
    const sx = SILO[feed[i]].x;
    spills.push(mkJet(u => u < 0.45 ? V3(lerp(it.xa - (it.xb - it.xa) * 0.15, it.xa + (it.xb - it.xa) * 0.4, u / 0.45), 1.6 - 2.4 * (u / 0.45) ** 2, z) :
      V3(lerp(it.xa + (it.xb - it.xa) * 0.4, sx, (u - 0.45) / 0.55), -0.8 - 6 * ((u - 0.45) / 0.55) ** 2, z + (u - 0.45) * 4), 26, 0.8, 0.8, 0xe2f2fc));
  }));
  // route line for the twist (S7-S8)
  const route = kit.rod(scene, [SILO[0].x, TY, SZ], [EDO.x0 + 30, TY, SZ], 3.6, 0, { material: kit.mat(0x3fb0ff, { unique: true, emissive: 0x2196f3, emissiveIntensity: 0.9 }) });
  let routeK = 0;
  const routeJet = mkJet(u => V3(lerp(SILO[0].x, EDO.x0 + 30, u * routeK), TY + 4.5, SZ + 3), 160, 0.25, 1.3, 0xbfe8ff);
  const routeUp = kit.rod(scene, [EDO.x0 + 30, TY, SZ], [EDO.x0 + 30, EDO.bot, SZ], 3.6, 0, { material: route.material });

  // dimension rods for the silo (S10)
  const dimMat = kit.mat(0xffd84a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const dimW = kit.rod(scene, [-130, 3.5, -7], [-100, 3.5, -7], 0.45, 0, { material: dimMat });
  const dimH = kit.rod(scene, [-97, 0, -9], [-97, SD, -9], 0.45, 0, { material: dimMat });

  // swimming pool (S19)
  const poolG = new THREE.Group(); poolG.position.set(POOL.x, 0, POOL.z); scene.add(poolG);
  kit.box(poolG, [33, 0.4, 20], 0xeef0f2, [0, 0, 0]);
  kit.box(poolG, [25, 0.3, 12.5], 0x9fd3ea, [0, 0.2, 0]);
  for (let k = -2; k <= 2; k++) kit.box(poolG, [25, 0.2, 0.15], 0xf2c14e, [0, 0.55, k * 2.4]);
  const poolTexB = streakTex(29, { base: '#49b4e6', n: 60, len: 18, horiz: true }); poolTexB.repeat.set(3, 2);
  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(25, 1, 12.5), waterMat(poolTexB)); poolWater.geometry.translate(0, 0.5, 0); poolWater.position.y = 0.4; poolG.add(poolWater);
  const vortex = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.5, 6, 20), kit.mat(0xf4fbff)); vortex.rotation.x = Math.PI / 2; vortex.position.y = 0.7; poolG.add(vortex);
  const ladder = kit.box(poolG, [0.3, 2, 1.4], 0xa9b0b6, [12.6, 0.4, 3]);
  const poolKids = []; for (let k = 0; k < 6; k++) poolKids.push(kit.person(poolG, [-14 + k * 1.4, 0.4, 8 + (k % 2)], 0.75));

  // Gus + HUD
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const echoRings = []; for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(4, 0.35, 6, 32), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.6 })); r.rotation.x = Math.PI / 2; r.visible = false; scene.add(r); echoRings.push(r); }

  const hud = [];
  const H = (text, oy, t0, t1, opts = {}) => {
    const s = opts.bubble ? kit.bubble(scene, text, [0, 0, 0], opts.h ?? 1.3) : kit.label(scene, text, [0, 0, 0], opts.h ?? 0.95, { color: opts.color ?? '#ffffff' });
    s.material.depthTest = false; s.visible = false;
    const e = { s, ox: opts.ox ?? 0, oy, t0, t1 }; hud.push(e); return e;
  };
  const TOP = 0.7, BOT = -0.66;
  H('TYPHOON SEASON', TOP, 0.25, T0(1));
  H('LOW, FLAT BASIN', TOP, T0(1) + 0.3, T0(2));
  H('HIGHER BANKS', TOP, T0(2) + 0.4, T0(3));
  H('NO ROOM TO WIDEN', TOP, T0(4) + 0.5, T0(5));
  H('A PUMP ON EVERY RIVER', TOP, T0(5) + 0.3, T0(6));
  H('ALREADY FULL!', TOP, T0(6) + 1.6, T0(7), { color: '#ff5a3c' });
  H('EDO RIVER', TOP, T0(8) + 2.6, T0(9));
  H('LOWERED BANK', TOP, T0(9) + 0.9, T0(10));
  const n30 = wordAt(/^30/, T0(10)) ?? T0(10) + 1.6, n70 = wordAt(/^70/, T0(10)) ?? T0(10) + 2.6;
  H('30 m WIDE', TOP, n30, T0(11));
  H('70 m DEEP', BOT, n70, T0(11));
  const n63 = wordAt(/^6/, T0(11)) ?? T0(11) + 1.6, n50 = wordAt(/^50/, T0(11)) ?? T0(11) + 3.4;
  H('6.3 km LONG', TOP, n63, T0(12));
  H('50 m UNDERGROUND', BOT, n50, T0(12));
  H('SURGE!', TOP, T0(12) + 1.4, T0(13), { color: '#ff5a3c' });
  const n177 = wordAt(/^177/, T0(14)) ?? T0(14) + 1.8;
  H('SURGE TANK · 177 m', TOP, n177, T0(15));
  const n59 = wordAt(/^59/, T0(15)) ?? T0(15) + 3.2, n500 = wordAt(/^500/, T0(15)) ?? T0(15) + 4.2;
  const pilCount = liveLabel(scene, 0.95); pilCount.visible = false; hud.push({ s: pilCount, ox: 0, oy: TOP, t0: n59 - 0.2, t1: T0(16) });
  H('≈ 500 t EACH', BOT, n500, T0(16));
  const n200 = wordAt(/^200/, T0(17)) ?? T0(17) + 3.4;
  H('4 PUMPS', TOP, T0(17) + 0.4, n200);
  H('200 m³ PER SECOND', TOP, n200, T0(18));
  H('→ EDO RIVER', BOT, n200 + 0.6, T0(18));
  const coo = H('coo…', 0.42, T0(18) + 1.9, T0(18) + 2.6, { bubble: true, ox: -0.35, h: 1.1 });
  const COO = H('COO! COO!', 0.42, T0(18) + 2.6, T0(18) + 3.4, { bubble: true, ox: -0.25, h: 1.4 });
  H('1 POOL EVERY SECOND', TOP, T0(19) + 1.0, T0(20));
  const poolCount = liveLabel(scene, 0.95, { color: '#9fe3ff' }); poolCount.visible = false; hud.push({ s: poolCount, ox: 0, oy: BOT, t0: T0(19) + 1.0, t1: T0(20) });
  H('G-CANS', 0.68, T0(20) + 0.5, T0(21), { h: 1.7 });
  H('Saitama, near Tokyo · 2006', -0.68, T0(20) + 1.0, T0(21), { h: 0.7 });
  H('Next?', 0.42, T0(21) + 0.4, 1e9, { bubble: true, ox: -0.1, h: 1.3 });

  // ---------------- helpers ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const stormBg = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7d8794'); gr.addColorStop(0.6, '#b4bcc4'); gr.addColorStop(1, '#b4bcc4'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const dayBg = scene.background, dayFog = scene.fog.color.clone();
  const inSent = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);
  const surgeX = t => lerp(-150, SILO[4].x, prog(t, T0(12), D(12) + 0.5, ease.in));

  // ---------------- timeline ----------------
  on(t => {
    const storm = t < T0(7);
    const interior = inSent(t, 11) || inSent(t, 14) || inSent(t, 16);
    // sky / light mood
    const gk = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gk);
    if (t >= T0(20) - 0.3) { hemi.intensity = 1.5 - 0.5 * gk; sun.intensity = 2.6; }
    else {
      scene.background = storm ? stormBg : dayBg;
      scene.fog.color.copy(storm ? new THREE.Color('#b4bcc4') : dayFog);
      hemi.intensity = interior ? 0.55 : storm ? 1.05 : 1.5;
      sun.intensity = interior ? 0.6 : storm ? 1.3 : 2.6;
    }
    scene.fog.near = t >= T0(20) ? 500 : 260; scene.fog.far = t >= T0(20) ? 2200 : 900;
    tankLights.forEach(l => (l.intensity = interior && !inSent(t, 11) ? 110 : 0));
    tunLight.intensity = inSent(t, 11) ? 70 : 0;

    // x-ray slab
    const xa = interior ? 0 : prog(t, T0(7) + 0.1, 0.7) * (t >= T0(19) && t < T0(20) ? 0 : 1);
    soilMat.opacity = 1 - 0.8 * xa; soilMat.depthWrite = xa < 0.5;
    interiorOnly.forEach(o => (o.visible = interior));
    xr.forEach(m => (m.visible = !interior));

    // rain + flood
    rainM.visible = storm;
    const lvl = t < T0(2) ? lerp(-2, 1.4, prog(t, 0.3, 3.2)) : t < T0(4) ? 1.4 : t < T0(7) ? lerp(1.4, 3.7, prog(t, T0(4) + 0.3, D(4) - 0.4)) : 2.3;
    const wallH = t < T0(2) + 0.3 ? 1.0 : lerp(1.0, 4.2, prog(t, T0(2) + 0.3, 1.6, ease.out));
    rivers.forEach((r, i) => {
      let L = lvl;
      if (i === 4 && t >= T0(6) && t < T0(7)) L = lerp(3.7, 4.8, prog(t, T0(6) + 0.4, 1.5));
      r.w.scale.y = L - TR;
      r.walls.forEach(m => (m.scale.y = wallH));
      r.weir.forEach(m => { m.scale.y = t >= T0(9) + 0.3 ? lerp(wallH, 1.0, prog(t, T0(9) + 0.3, 0.8)) : wallH; m.material.color.setHex(t >= T0(9) ? 0xf2c14e : 0xb7b2a6); });
    });
    riverTex.offset.y = t * 0.35; edoTex.offset.y = -t * 0.12;
    const fy = t < T0(2) ? lerp(-0.6, 0.45, prog(t, 0.6, 3.0)) : lerp(0.45, -0.6, prog(t, T0(2) + 0.4, 1.4));
    flood.position.y = fy; flood.visible = fy > -0.55 && storm; floodTex.offset.set(t * 0.05, t * 0.25);
    flood2.position.y = lerp(-0.6, 0.6, prog(t, T0(6) + 1.0, 1.4)); flood2.visible = t >= T0(6) + 1.0 && storm;
    cars.forEach(c => {
      const x = X0 + 20 + (((c.x0 + c.dirn * c.v * t) % 780) + 780) % 780;
      c.c.position.x = x; c.c.position.y = 0.06 + (RIV.some(rx => Math.abs(x - rx) < 9) ? 0.3 : 0);
      const sp = storm && fy > -0.1 ? 1 : 0;
      c.spray.forEach((b, k) => { b.visible = sp > 0; b.scale.set(1 + 0.4 * Math.sin(t * 20 + k), 1 + 0.6 * Math.abs(Math.sin(t * 17 + k * 2)), 1); });
    });
    walkers.forEach(w => { const x = w.x0 + w.v * t; w.p.position.x = x; w.p.position.y = Math.abs(Math.sin(t * 6 + w.ph)) * 0.1; w.p.visible = storm; });

    // naive pumps
    pumps.forEach((p, i) => {
      const ta = T0(5) + 0.2 + i * 0.3;
      p.g.visible = t >= ta && storm; if (p.g.visible) kit.popScale(p.g, prog(t, ta, 0.4, ease.back));
      p.jet.on = t >= ta + 0.4 && storm;
    });

    // route line (S7-S8)
    const rk = prog(t, T0(7) + 0.3, D(7) + 0.4, ease.linear) * 0.2 + prog(t, T0(8), D(8) - 1.8, ease.inOut) * 0.8;
    kit.growRod(route, inSent(t, 7, 8) ? rk : 0);
    routeJet.on = inSent(t, 7, 8); routeK = clamp(rk);
    kit.growRod(routeUp, inSent(t, 7, 8) ? prog(t, T0(8) + D(8) - 1.8, 0.6) : 0);

    // intakes spilling (from S9)
    intakes.forEach((it, i) => { it.sh.visible = t >= T0(9) + 0.9; });
    spills.forEach(j => (j.on = t >= T0(9) + 1.0 && !inSent(t, 19)));
    sheetTex.offset.x = -t * 1.2;

    // silos: visible underground from S9 on (x-ray); water falling while it floods
    const silosOn = t >= T0(9);
    silos.forEach((s, i) => {
      s.under.forEach(o => (o.visible = silosOn && (o !== s.front || interior)));
      s.fall.visible = silosOn && t >= T0(9) + 1.2 && i < 4 && !inSent(t, 18);
      s.pool.position.y = SD + (inSent(t, 18) ? 1 : 2 + 1.2 * Math.sin(t * 3 + i));
      s.pool.rotation.y = t * 1.5;
      s.grate.visible = !(inSent(t, 18) && i === 2);
      s.cap.visible = t >= T0(9) - 0.01;
    });
    if (inSent(t, 13) || inSent(t, 12)) silos[4].fall.visible = t > T0(13) - 0.3;
    fallTex.offset.y = t * 1.4; poolTex.offset.set(t * 0.3, t * 0.2);
    // tunnel from S10 on
    tunnel.visible = t >= T0(10);
    tunTex.offset.x = -t * 4.5;
    // surge (S12-S13)
    const sx = surgeX(t), surgeOn = inSent(t, 12, 13);
    surge.visible = surgeOn; foam.visible = surgeOn && sx < SILO[4].x - 2;
    surge.scale.set(Math.max(0.01, sx - SILO[0].x), 8.6, 1); surge.position.x = sx;
    surgeMat.map.offset.x = -t * 4;
    foam.position.set(sx, TY - 1, SZ); foam.children.forEach((b, k) => { b.position.y = -3 + ((t * 8 + b.userData.ph) % 7); b.rotation.set(t * 3 + k, t * 2, 0); });

    // tank: pops in on "Easy fix"
    const tkOn = t >= T0(13);
    tank.visible = tkOn; tank.scale.y = tkOn ? Math.max(0.01, prog(t, T0(13), 0.6, ease.back)) : 1;
    tank.position.y = tkOn ? (1 - tank.scale.y) * TK.y0 : 0;
    // buoyancy wobble (S15) then pillars pin it
    const pinK = prog(t, n59 - 0.2, 2.2, ease.linear);
    if (inSent(t, 15)) {
      const lift = Math.max(0, Math.sin(clamp((t - T0(15)) / (n59 - T0(15))) * Math.PI * 0.5)) * 3.5 * (1 - prog(t, n59 + 1.6, 0.5, ease.in));
      tank.position.y = lift + Math.sin(t * 9) * 0.35 * (1 - pinK);
      arrows.forEach((a, k) => { a.visible = true; a.position.y = TK.y0 - 16 + ((t * 6 + k * 1.7) % 4); });
    } else arrows.forEach(a => (a.visible = false));
    const nPin = inSent(t, 15) ? Math.min(59, Math.floor(pinK * 59.99)) : 0;
    pillars.forEach((p, k) => (p.material = k < nPin ? pilHot : pilMat));
    pilCount.userData.set(`${Math.max(1, nPin)} PILLARS`);
    tankWater.position.y = TK.y0 + 0.4 + (t >= T0(14) ? lerp(0, 2.5, prog(t, T0(14), D(14))) : 0);
    tankTex.offset.set(-t * 0.5, Math.sin(t) * 0.05);
    beams.forEach((b, k) => (beamMat.opacity = 0.14 + 0.04 * Math.sin(t * 2.3)));
    { const d = new THREE.Object3D(); moteBase.forEach((b, i) => { const y = TK.y0 + ((b[1] * TH + t * 0.8) % TH); d.position.set(b[0] + Math.sin(t * 0.7 + b[3]) * 1.5, y, b[2] + Math.cos(t * 0.6 + b[3]) * 1.5); d.updateMatrix(); motes.setMatrixAt(i, d.matrix); }); motes.instanceMatrix.needsUpdate = true; }

    // pump hall + outflow (S16 on)
    const pumpsOn = t >= T0(16);
    hall.visible = pumpsOn || t >= T0(13);
    turbines.forEach((w, k) => (w.rotation.z = t * (pumpsOn ? 9 + k : 0.5)));
    outJets.forEach((j, k) => (j.on = t >= T0(17) + 0.6 + k * 0.25));
    foamOut.forEach((f, k) => { f.visible = t >= T0(17) + 1.2 + k * 0.25; f.scale.set(1 + 0.25 * Math.sin(t * 7 + k), 1, 1 + 0.25 * Math.cos(t * 6 + k)); });
    barges.forEach((b, n) => b.position.set(EDO.x0 + 70 + n * 60, EDO.top, -40 - (((n * 300 + t * (n ? 6 : -5)) % 600) + 600) % 600));

    // dimension rods
    kit.growRod(dimW, inSent(t, 10) ? prog(t, n30, 0.6) : 0);
    kit.growRod(dimH, inSent(t, 10) ? prog(t, n70, 0.8) : 0);

    // pool (S19): drains every second
    poolG.visible = true;
    const pc = t - (T0(19) + 1.0), ph = pc - Math.floor(pc);
    poolWater.scale.y = inSent(t, 19) && pc > 0 ? Math.max(0.03, 1.4 * (1 - ease.in(clamp(ph / 0.85)))) : 1.4;
    vortex.visible = inSent(t, 19) && pc > 0 && ph < 0.85; vortex.rotation.z = t * 12; vortex.position.y = 0.4 + poolWater.scale.y * 0.95;
    vortex.scale.setScalar(0.6 + ph * 1.2);
    poolTexB.offset.x = t * 0.6;
    poolCount.userData.set(`× ${Math.max(1, Math.floor(pc) + 1)}`);

    // HUD visibility + pop
    hud.forEach(e => { e.s.visible = t >= e.t0 && t < e.t1; if (e.s.visible) kit.popScale(e.s, prog(t, e.t0, 0.35, ease.back)); });

    // Gus: silo gag (S18) and perch (S21)
    gus.visible = false; echoRings.forEach(r => (r.visible = false));
    if (inSent(t, 18)) {
      const u = (t - T0(18)) / D(18), s3 = SILO[2];
      gus.visible = true;
      let y;
      if (u < 0.4) y = lerp(8, SD + 6, ease.out(u / 0.4));
      else if (u < 0.62) y = SD + 6 + Math.sin(t * 30) * 0.15;
      else y = lerp(SD + 6, 14, ease.in(clamp((u - 0.62) / 0.36)));
      gus.position.set(s3.x + Math.sin(t * 2) * 2, y, SZ + 5);
      gus.rotation.set(u >= 0.62 ? -0.0 : 0, u < 0.4 ? -0.6 : u < 0.62 ? 0.4 + Math.sin(t * 14) * 0.25 : -0.3, u >= 0.62 ? 1.1 : u < 0.4 ? -0.6 : 0);
      gus.userData.flap(t * (u >= 0.62 ? 1.6 : 1), u < 0.4 || u >= 0.62);
      if (u > 0.4 && u < 0.85) echoRings.forEach((r, k) => { const a = ((t - T0(18) - D(18) * 0.4) * 1.4 + k / 3) % 1; r.visible = true; r.position.set(s3.x, SD + 6 + a * 55, SZ); r.scale.setScalar(1 + a * 2.6); r.material.opacity = 0.85 * (1 - a); });
    } else if (t >= T0(20) + 1.5) {
      const k = prog(t, T0(20) + 1.5, 1.8, ease.out), s1 = SILO[4];
      gus.visible = true; gus.position.set(s1.x + lerp(-30, 0, k), 2.4 + lerp(25, 0, k), SZ + SR + 0.6 + lerp(10, 0, k));
      gus.rotation.set(0, -Math.PI / 2 + 0.3 + Math.sin(t * 2.2) * 0.25 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }

    jetSets.forEach(j => j.update(t));
    // sun follows the action
    const fx = t < T0(7) ? -150 : t < T0(12) ? -60 : t < T0(18) ? 170 : t < T0(19) ? -115 : t < T0(20) ? POOL.x : 100;
    focusSun(fx, -30);
  });

  // ---------------- camera ----------------
  const hudPost = (t, cam) => {
    hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy));
    if (rainM.visible) rainM.userData.update(t, cam);
    { const f = new THREE.Vector3(); cam.getWorldDirection(f); tunLight.position.copy(cam.position).addScaledVector(f, 14); }
  };
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.16 }), hudPost);
  const s3 = SILO[2], s1 = SILO[4];
  // 0 hook: down the flooded street toward the overflowing river
  dir.follow(0, (t, u) => { const x = lerp(-262, -168, u); return { pos: [x, 2.6 + Math.sin(t * 1.7) * 0.3, -57.5], look: [x + 22, 0.6, -66 + Math.sin(t * 0.8) * 2] }; });
  // 1 aerial over the pooled basin
  dir.add({ t0: T0(1), from: { pos: [-250, 46, 40], look: [-170, 0, -110] }, to: { pos: [-110, 62, 30], look: [-150, 0, -140] } });
  // 2 along the river as the walls go up
  dir.add({ t0: T0(2), from: { pos: [-128, 10, 4], look: [-145, 1, -55] }, to: { pos: [-158, 7, -30], look: [-145, 1, -100] }, drift: 0.2 });
  // 3 cut-face cross-section of the walled river
  dir.add({ t0: T0(4), from: { pos: [-176, 5, 26], look: [-150, 0, -10] }, to: { pos: [-122, 4, 20], look: [-142, 0, -12] }, push: 0.05 });
  // 4 pumps along the rivers, ending on the overflowing one
  dir.add({ t0: T0(5), from: { pos: [-385, 42, 10], look: [-310, 2, -100] }, to: { pos: [-60, 24, -36], look: [-50, 2, -110] }, ease: ease.inOut, push: 0.05 });
  // 5 the twist: drop below ground, chase the route line to the Edo
  dir.follow(T0(7), (t, u) => {
    if (t < T0(8)) { const k = ease.inOut(clamp((t - T0(7)) / D(7))); return { pos: [lerp(-150, -170, k), lerp(16, -30, k), lerp(40, 120, k)], look: [-160, lerp(0, -45, k), -20] }; }
    const hx = SILO[0].x + (EDO.x0 + 30 - SILO[0].x) * clamp(0.2 + 0.8 * ease.inOut(clamp((t - T0(8)) / (D(8) - 1.8))));
    const k = clamp((t - T0(8)) / D(8));
    return { pos: [hx - 45 + k * 15, -12 + k * 6, 78 + k * 30], look: [hx + 20, -36, -20] };
  });
  // 6 weir close-up
  dir.follow(T0(9), (t, u) => { const k = ease.inOut(clamp((u - 0.55) / 0.45)); return { pos: [lerp(-147.5, -121, k), lerp(5.6, 13, k) + Math.sin(t * 2.2) * 0.25, lerp(-120, -48, Math.min(u, 0.62) / 0.62) + k * 48], look: [lerp(-139, -129, k), lerp(0.5, -1, k), lerp(-24, -25, k)] }; });
  // 7 x-ray silo, descending
  dir.add({ t0: T0(10), from: { pos: [-95, 0, 44], look: [-115, -12, -22] }, to: { pos: [-128, -56, 38], look: [-115, -52, -22] }, ease: ease.inOut, push: 0.05 });
  // 8 inside the tunnel
  dir.follow(T0(11), (t, u) => { const x = lerp(-99, -52, u); return { pos: [x, TY - 0.6 + Math.sin(t * 2) * 0.3, SZ + 1.6], look: [x + 20, TY - 1.5, SZ - 0.4 + Math.sin(t * 1.3) * 0.8] }; });
  // 9 surge chase (x-ray), tank pops in on "Easy fix"
  dir.follow(T0(12), (t, u) => { const x = Math.min(surgeX(t), SILO[4].x) + 22 + Math.max(0, t - T0(13)) * 30; return { pos: [x, -40, 62 + Math.max(0, t - T0(13)) * 50], look: [x - 16 + Math.max(0, t - T0(13)) * 25, -46, -22] }; });
  // 10 inside the surge tank
  dir.follow(T0(14), (t, u) => { const x = lerp(74, 160, u); return { pos: [x, lerp(-35.5, -32, u), rowZ(2.5) + Math.sin(t * 0.9) * 1.2], look: [x + 24, -33, lerp(rowZ(2.5) + 4, rowZ(1.5), u)] }; });
  // 11 buoyancy: tank from outside
  dir.add({ t0: T0(15), from: { pos: [84, -33, 40], look: [110, -34, -30] }, to: { pos: [196, -37, 34], look: [184, -33, -30] }, push: 0.03, drift: 0.1 });
  // 12 fast between the pillars
  dir.follow(T0(16), (t, u) => { const x = lerp(118, 182, u); return { pos: [x, -36.5, (rowZ(1) + rowZ(2)) / 2], look: [x + 20, -35, (rowZ(1) + rowZ(2)) / 2 + 2] }; });
  // 13 pumps, then up the pipes to the Edo
  dir.add({ t0: T0(17), from: { pos: [258, -24, 52], look: [268, -32, -30] }, to: { pos: [338, 14, 62], look: [352, -1, -30] }, ease: ease.inOut, push: 0.04, drift: 0.1 });
  // 14 Gus in the silo
  dir.follow(T0(18), (t, u) => { const gy = gus.position.y; return { pos: [s3.x + 12, gy + 5, SZ + 30 - Math.sin(u * Math.PI) * 6], look: [s3.x, gy - 1, SZ] }; });
  // 15 the swimming pool
  dir.add({ t0: T0(19), orbit: { center: [POOL.x, 0, POOL.z], radius: 26, radius2: 19, height: 11, height2: 6, a0: -0.7, a1: 0.5, lookY: 0 }, push: 0 });
  // 16 golden reveal: the whole cutaway, then in to Gus on silo 1
  dir.add({ t0: T0(20), from: { pos: [0, -6, 165], look: [85, -34, -30] }, to: { pos: [s1.x + 9, 5, SZ + SR + 14], look: [s1.x, 2.6, SZ + SR] }, ease: ease.inOut, push: 0, drift: 0.25 });

  const at = (re, from = 0) => wordAt(re, from);
  dir.punch([T0(3), T0(6), T0(7), n30, n70, n63, n50, T0(13), n177, n59, n500, n200, T0(19) + 1.0, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.t0 < 1e8 && sfx.push({ t: e.t0, type: 'pop' }));
  sfx.push({ t: T0(13) + 0.1, type: 'thud' }, { t: n59 + 1.8, type: 'thud' }, { t: T0(8) + D(8) - 1.2, type: 'ding' }, { t: T0(20) + 0.5, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`g-cans: ${hs.length} houses, ${pillars.length} pillars`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

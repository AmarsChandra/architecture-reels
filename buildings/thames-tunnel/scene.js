// Thames Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a cutaway diorama. The river runs along z, the tunnel along x from the Rotherhithe shaft (x = -100)
// to the Wapping shaft (x = +100). Everything is cut at the plane z = FZ so the camera (z > FZ) looks in.
import { hash, placeHud, bandGuard, colorMesh, vcMat, brickTex, speckleTex, worldBox, emitter, sailShip, rowBoat, steamTrain, modernTrain } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  renderer.localClippingEnabled = true;
  scene.fog.near = 320; scene.fog.far = 1200;

  // ---------------- dimensions ----------------
  const FZ = 5.6;                       // cut plane
  const RB = -9, LAND = 3, EB = -46;     // riverbed, land level, earth bottom
  const FY = -24, TY = -17, SPR = -20.2; // tunnel floor, top of the tunnel band, arch springline
  const XS = -100, XN = 100, LX0 = -93, LX1 = 93, RIV = 80;
  const ZA = -2.75, ZB = 2.75, AR = 2.75; // passage centres, arch radius
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), FZ);

  // ---------------- textures / materials ----------------
  const clayT = speckleTex({ base: '#7a6650', seed: 3, bands: [{ color: '#6a5843', n: 10, h: 8, alpha: 0.6 }, { color: '#8e7a60', n: 8, h: 5, alpha: 0.6 }],
    specks: [{ color: '#4e4032', n: 220, r0: 1.5, r1: 4 }, { color: '#a08c70', n: 180, r0: 1.5, r1: 4 }, { color: '#3a3028', n: 40, r0: 3, r1: 7 }] });
  const siltT = speckleTex({ base: '#a89472', seed: 5, bands: [{ color: '#8f7c5e', n: 12, h: 6, alpha: 0.7 }],
    specks: [{ color: '#d2c4a4', n: 220, r0: 2, r1: 5 }, { color: '#6d5c45', n: 200, r0: 2, r1: 6 }, { color: '#c9b48a', n: 60, r0: 4, r1: 8 }] });
  const soilT = speckleTex({ base: '#5b4634', seed: 9, specks: [{ color: '#7d6448', n: 200, r0: 2, r1: 5 }, { color: '#3d2f24', n: 150, r0: 2, r1: 5 }] });
  const waterT = speckleTex({ base: '#5b9fc4', seed: 13, bands: [{ color: '#7fbad8', n: 14, h: 4, alpha: 0.6 }, { color: '#4a8cb2', n: 10, h: 5, alpha: 0.6 }],
    specks: [{ color: '#c4e4f2', n: 120, r0: 2, r1: 5, flat: 0.3 }] });
  const surfT = speckleTex({ base: '#6fb3d2', seed: 15, specks: [{ color: '#a9d6ea', n: 200, r0: 4, r1: 12, flat: 0.25 }, { color: '#4f97ba', n: 160, r0: 4, r1: 10, flat: 0.25 }] });
  const brickT = brickTex({ base: '#a35a3c', mortar: '#d8c9b0', seed: 4 });
  const sm = (map, o = {}) => new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.92, ...o });
  const clayM = sm(clayT), siltM = sm(siltT), soilM = sm(soilT);
  const waterFaceM = sm(waterT, { roughness: 0.3, transparent: true, opacity: 0.62, depthWrite: false });
  const surfM = sm(surfT, { roughness: 0.35, metalness: 0.1 });

  // ---------------- earth (cut at z = FZ) ----------------
  const ZBK = -90;
  const earth = new THREE.Group(); scene.add(earth);
  worldBox(earth, [-RIV, -12, ZBK], [RIV, RB, FZ], siltM, 7);                 // silt + gravel under the river
  worldBox(earth, [-RIV, TY, ZBK], [RIV, -12, FZ], clayM, 9);                  // clay cover over the tunnel
  for (const [a, b] of [[-200, -107], [-93, -RIV], [RIV, 93], [107, 200]]) {   // banks (gap at the shafts)
    worldBox(earth, [a, TY, ZBK], [b, 1.6, FZ], clayM, 9);
    worldBox(earth, [a, 1.6, ZBK], [b, LAND, FZ], soilM, 6);
  }
  for (const x of [XS, XN]) { worldBox(earth, [x - 7, TY, ZBK], [x + 7, LAND, -7], clayM, 9); }
  worldBox(earth, [-200, EB, ZBK], [200, TY, -5.5], clayM, 9);                   // behind the tunnel
  worldBox(earth, [-200, EB, -5.5], [200, FY, FZ], clayM, 9);                    // under the tunnel
  worldBox(earth, [-200, FY, -5.5], [-107, TY, FZ], clayM, 9);                   // beyond the shafts
  worldBox(earth, [107, FY, -5.5], [200, TY, FZ], clayM, 9);
  earth.traverse(o => { if (o.isMesh) o.castShadow = false; });
  // unexcavated ground in the tunnel band: clipped to x > face
  const faceClip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const faceM = sm(clayT, { clippingPlanes: [faceClip] });
  worldBox(earth, [-107, FY, -5.5], [107, TY, FZ], faceM, 9);
  const faceCap = new THREE.Mesh(new THREE.PlaneGeometry(11.1, 7), sm(clayT)); faceCap.rotation.y = -Math.PI / 2; scene.add(faceCap);
  faceCap.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 1.2));
  // quay walls + land surface (clipped at the cut)
  const landM = sm(speckleTex({ base: '#9cbf7a', seed: 21, specks: [{ color: '#7fa55e', n: 300, r0: 3, r1: 8 }, { color: '#b9d896', n: 200, r0: 2, r1: 5 }] }), { clippingPlanes: [cutPlane] });
  const cobM = sm(speckleTex({ base: '#b7ab98', seed: 23, specks: [{ color: '#8f8574', n: 300, r0: 2, r1: 5 }] }), { clippingPlanes: [cutPlane] });
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 700), landM); g.rotation.x = -Math.PI / 2; g.position.set(s * (RIV + 200), LAND, -340); g.receiveShadow = true; scene.add(g);
    worldBox(scene, [s > 0 ? RIV : -RIV - 2.5, RB, -700], [s > 0 ? RIV + 2.5 : -RIV, LAND + 0.6, FZ], cobM, 4);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(14, 700), cobM); q.rotation.x = -Math.PI / 2; q.position.set(s * (RIV + 9), LAND + 0.02, -340); scene.add(q);
  }
  // river: water body (cut face) + surface
  worldBox(scene, [-RIV, RB, ZBK], [RIV, -0.06, FZ], waterFaceM, 10).castShadow = false;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * RIV, 700), surfM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -350 + FZ); scene.add(m);
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 35); }
  // whitecaps
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.06, 0.5), new THREE.MeshBasicMaterial({ color: 0xeef8fc }), 420);
  caps.frustumCulled = false; scene.add(caps);
  const o3 = new THREE.Object3D();
  on(t => {
    for (let i = 0; i < 420; i++) {
      const x = -RIV + 3 + hash(i, 1) * (2 * RIV - 6), z = FZ - 1 - hash(i, 2) * 160 + ((t * 1.5 + hash(i, 3) * 20) % 20) - 10;
      const life = Math.sin(t * (1.5 + hash(i, 4)) + hash(i, 5) * 9), sc = life > 0 ? life : 0.001;
      o3.position.set(x, 0.05, Math.min(FZ - 0.3, z)); o3.rotation.set(0, hash(i, 6) * 0.6, 0); o3.scale.set(sc, 1, sc); o3.updateMatrix(); caps.setMatrixAt(i, o3.matrix);
    }
    caps.instanceMatrix.needsUpdate = true;
  });

  // ---------------- town on the banks ----------------
  const brickCols = [0x9c5b43, 0xb06b4e, 0x8a5240, 0xc28a62, 0xa8906e];
  const rC = rng(31);
  for (const s of [-1, 1]) {
    const list = [];
    for (let x = RIV + 18; x < 330; x += 13) for (let z = -16; z > -260; z -= 15) {
      if (rC() < 0.25) continue;
      if (Math.abs(s * x - (s < 0 ? XS : XN)) < 16 && z > -40) continue;
      const h = 7 + rC() * 16, w = 9 + rC() * 3, d = 9 + rC() * 4, c = brickCols[Math.floor(rC() * 5)];
      list.push({ s: [w, h, d], p: [s * x, LAND + h / 2, z], c });
      list.push({ s: [w + 0.4, 1.2, d + 0.4], p: [s * x, LAND + h + 0.6, z], c: 0x5d6168 });
      for (let k = 0; k < Math.floor(h / 4); k++) list.push({ s: [w + 0.1, 0.9, d + 0.1], p: [s * x, LAND + 2.5 + k * 4, z], c: 0x3c4148 });
      if (rC() < 0.3) list.push({ s: [1.2, 5, 1.2], p: [s * x + 2, LAND + h + 2.5, z], c: 0x7a4535 });
    }
    colorMesh(scene, list, vcMat());
  }
  // church spire at Rotherhithe
  colorMesh(scene, [{ s: [8, 18, 8], p: [-150, LAND + 9, -60], c: 0xd8cbb0 }, { geo: new THREE.ConeGeometry(4.2, 16, 4), p: [-150, LAND + 26, -60], c: 0x6f7a80, ry: Math.PI / 4 }]);
  const rT = rng(9);
  for (let i = 0; i < 40; i++) kit.tree(scene, [-RIV - 15 - rT() * 120, LAND, -20 - rT() * 120], 1.2 + rT());
  for (let i = 0; i < 30; i++) kit.tree(scene, [RIV + 15 + rT() * 120, LAND, -20 - rT() * 120], 1.2 + rT());

  // ---------------- shafts + engine houses ----------------
  const shaftBrick = brickT.clone(); shaftBrick.needsUpdate = true; shaftBrick.repeat.set(10, 8);
  const shaftM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: shaftBrick, roughness: 0.9, side: THREE.DoubleSide });
  const smokeE = emitter(scene, { n: 120, geo: new THREE.IcosahedronGeometry(0.9, 0), color: 0x9a9a9a, opacity: 0.75 });
  for (const x of [XS, XN]) {
    const h = LAND + 2 - FY;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, h, 24, 1, true, Math.PI / 2, Math.PI), shaftM);
    m.position.set(x, FY + h / 2, 0); scene.add(m);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7, 0.45, 6, 24, Math.PI), kit.mat(0x8a5240)); rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI; rim.position.set(x, LAND + 2, 0); scene.add(rim);
    // spiral stair hints
    const st = []; for (let k = 0; k < 26; k++) { const a = Math.PI * (0.55 + (k % 13) / 13 * 0.9), y = FY + 1 + k * (h - 3) / 26; st.push({ s: [2.6, 0.25, 1.1], p: [x + Math.sin(a) * 5.8, y, -Math.abs(Math.cos(a) * 5.8)], c: 0x6e6a63, ry: a }); }
    colorMesh(scene, st);
    const eh = new THREE.Group(); eh.position.set(x + (x < 0 ? -14 : 14), LAND, -14); scene.add(eh);
    colorMesh(eh, [{ s: [12, 9, 10], p: [0, 4.5, 0], c: 0xb06b4e }, { s: [12.6, 1, 10.6], p: [0, 9.3, 0], c: 0x5d6168 }, { s: [2, 16, 2], p: [4, 8, -3], c: 0x8a5240 }, { s: [8, 1, 10.1], p: [0, 5.5, 0], c: 0x3c4148 }]);
    smokeE.userData.add({ t0: 0, t1: END, rate: 1.6, life: 6, g: 0.6, shrink: false, spawn: k => ({ p: [eh.position.x + 4, LAND + 16.5, -17], v: [1.2 + hash(k, 7), 1.2, 0.4 * hash(k, 8)], s: 0.8 + hash(k, 9) }) });
  }
  on(t => smokeE.userData.update(t));

  // ---------------- ships ----------------
  const ships = [];
  const shipDefs = [{ x: -40, z0: -7, v: -6, L: 24 }, { x: 25, z0: -200, v: 4.2, L: 20 }, { x: 52, z0: -100, v: -3.6, L: 18 }, { x: -12, z0: -300, v: 4.8, L: 22 }, { x: 65, z0: -330, v: 3.2, L: 16 }, { x: -62, z0: -260, v: -4, L: 18 }];
  shipDefs.forEach((d, n) => {
    const g = sailShip(scene, { L: d.L, hull: [0x4a3426, 0x2f3a4a, 0x5a3a2a][n % 3], stripe: [0xd9b45a, 0xe8e2d0, 0xb8322a][n % 3], masts: n % 3 === 2 ? 2 : 3 });
    g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [cutPlane]; } });
    ships.push({ g, ...d });
  });
  on(t => ships.forEach(s => { const z = -360 + ((((s.z0 + s.v * t) + 360) % 400) + 400) % 400; s.g.position.set(s.x, 0, z); s.g.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; s.g.position.y = Math.sin(t * 1.3 + s.x) * 0.15; }));

  // ---------------- tunnel lining (grows with the shield; clipped at x = lining end) ----------------
  const linePlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), LX0);
  const LEN = LX1 - LX0, CX = (LX0 + LX1) / 2;
  const lin = new THREE.Group(); scene.add(lin);
  const bt = (rx, ry) => { const t = brickT.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; };
  const linM = sm(brickT, { clippingPlanes: [linePlane], side: THREE.DoubleSide });
  const roofM = sm(bt(4, LEN / 2.4), { clippingPlanes: [linePlane], side: THREE.DoubleSide });
  const floorM = sm(speckleTex({ base: '#b8ad98', seed: 41, specks: [{ color: '#978c78', n: 300, r0: 2, r1: 5 }] }), { clippingPlanes: [linePlane] });
  worldBox(lin, [LX0, FY, -5.5], [LX1, FY + 0.5, 5.5], floorM, 4);
  worldBox(lin, [LX0, FY, -5.5], [LX1, SPR, -5.05], linM, 2.4);
  // back passage: full vault; front passage: back half only (it is cut open), front half shown for interior shots
  const roofQ = [];
  for (const [z, th0, thL] of [[ZA, 0, Math.PI], [ZB, Math.PI / 2, Math.PI / 2], [ZB, 0, Math.PI / 2]]) {
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(AR, AR, LEN, 16, 1, true, th0, thL), roofM);
    roof.rotation.z = Math.PI / 2; roof.position.set(CX, SPR, z); roof.receiveShadow = true; roof.castShadow = true; lin.add(roof); roofQ.push(roof);
  }
  const frontWall = worldBox(lin, [LX0, FY, 5.05], [LX1, SPR, 5.5], linM, 2.4);
  // central wall with cross arches every 6 m
  const pierX = [];
  for (let x = LX0; x < LX1 - 1; x += 6) { worldBox(lin, [x, FY, -0.4], [x + 4, SPR, 0.4], linM, 2.4); pierX.push(x + 2); worldBox(lin, [x + 4, -21.7, -0.4], [x + 6, SPR, 0.4], linM, 2.4); }
  lin.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // work lamps under each arch (also clipped), later gas lamps on piers
  const lampM = kit.mat(0xffd27a, { unique: true, emissive: 0xffb347, emissiveIntensity: 1.4 }); lampM.clippingPlanes = [linePlane];
  const lamps = [];
  pierX.forEach((x, n) => { for (const z of [-0.6, 0.6]) { const m = kit.box(lin, [0.35, 0.5, 0.35], 0, [x, -21.2, z], { material: lampM }); m.castShadow = false; lamps.push(m); } });
  const ringM = kit.mat(0xf3e4c4, { unique: true, emissive: 0xffc070, emissiveIntensity: 0.6 });
  const freshRing = new THREE.Group(); scene.add(freshRing);
  for (const z of [ZA, ZB]) { const r = new THREE.Mesh(new THREE.TorusGeometry(AR, 0.22, 4, 16, Math.PI), ringM); r.rotation.y = Math.PI / 2; r.position.set(0, SPR, z); freshRing.add(r); }
  // rails (trains, later)
  const rails = new THREE.Group(); scene.add(rails);
  { const l = []; for (const z of [ZA, ZB]) { l.push({ s: [LEN + 40, 0.3, 3], p: [CX, FY + 0.65, z], c: 0x7d7468 }); for (const dz of [-0.72, 0.72]) l.push({ s: [LEN + 40, 0.2, 0.14], p: [CX, FY + 0.9, z + dz], c: 0x4b4f54 }); for (let x = LX0 - 20; x < LX1 + 20; x += 1.4) l.push({ s: [0.35, 0.16, 2.4], p: [x, FY + 0.82, z], c: 0x5a4a3a }); }
    colorMesh(rails, l); }
  rails.visible = false;

  // ---------------- the old driftway (hook) ----------------
  const DY0 = -12.8, DY1 = -10.6, DXA = -78, DXB = -18;
  const drift = new THREE.Group(); scene.add(drift);
  const driftHole = kit.box(drift, [DXB - DXA, DY1 - DY0, 0.3], 0x2a2018, [(DXA + DXB) / 2, DY0, FZ + 0.05]);
  const driftBeams = [];
  for (let x = DXA; x <= DXB; x += 2.2) {
    const g = new THREE.Group(); g.position.set(x, DY0, FZ + 0.3); drift.add(g);
    colorMesh(g, [{ s: [0.3, DY1 - DY0, 0.3], p: [0, (DY1 - DY0) / 2, 0], c: 0x8a6440 }, { s: [2.3, 0.3, 0.35], p: [1.1, DY1 - DY0 - 0.15, 0], c: 0x9b7048 }, { s: [2.3, 0.2, 0.35], p: [1.1, 0.1, 0], c: 0x7a5636 }]);
    driftBeams.push(g);
  }
  const driftWater = kit.box(drift, [1, DY1 - DY0 - 0.2, 0.32], 0x4f9fd0, [0, DY0 + 0.1, FZ + 0.12], { unique: true, transparent: true, opacity: 0.85, emissive: 0x1d5f8a, emissiveIntensity: 0.4 });
  driftWater.geometry.translate(0.5, 0, 0);
  const oldMiners = [];
  for (let n = 0; n < 4; n++) oldMiners.push(kit.person(drift, [DXB - 4 - n * 6, DY0 + 0.2, FZ + 0.25], 0.95));

  // ---------------- particles ----------------
  const chunks = emitter(scene, { n: 500, size: 0.3, color: 0x5e4a36 });
  const drops = emitter(scene, { n: 500, size: 0.16, color: 0x8fcbea, emissive: 0x2a6f9a });
  const bubbles = emitter(scene, { n: 200, geo: new THREE.IcosahedronGeometry(0.16, 0), color: 0xeaf6fb, emissive: 0x6fa8c4 });
  const bricks = emitter(scene, { n: 160, color: 0xa35a3c, geo: new THREE.BoxGeometry(0.5, 0.22, 0.25) });
  const dust = emitter(scene, { n: 220, geo: new THREE.IcosahedronGeometry(0.3, 0), color: 0xcdbb9c, opacity: 0.55 });
  const bags = emitter(scene, { n: 80, color: 0x8a6a44, geo: new THREE.BoxGeometry(0.9, 0.5, 0.65) });
  on(t => [chunks, drops, bubbles, bricks, dust, bags].forEach(e => e.userData.update(t)));
  const R = (k, s) => hash(k, s);

  // ---------------- naive hole (S1–S3) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const props = [];
  for (let x = LX0 + 2; x < -70; x += 3) { const g = new THREE.Group(); g.position.x = x; naive.add(g);
    colorMesh(g, [{ s: [0.35, 7, 0.35], p: [0, FY + 3.5, -5], c: 0x8a6440 }, { s: [0.35, 7, 0.35], p: [0, FY + 3.5, 5], c: 0x8a6440 }, { s: [0.4, 0.4, 11], p: [0, TY - 0.2, 0], c: 0x9b7048 }]); props.push(g); }
  const diggers = []; for (let n = 0; n < 6; n++) { const p = kit.person(naive, [0, FY, -4 + n * 1.6], 1); const sh = kit.box(p, [0.08, 1.3, 0.08], 0x6b4a2e, [0.4, 0.6, 0]); sh.rotation.z = -0.6; diggers.push(p); }
  const naiveLamps = []; for (let n = 0; n < 3; n++) naiveLamps.push(kit.box(naive, [0.3, 0.4, 0.3], 0, [0, TY - 1, -3 + n * 3], { material: kit.mat(0xffd27a, { unique: true, emissive: 0xffb347, emissiveIntensity: 1.5 }) }));
  const sag = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), sm(clayT)); sag.scale.set(3.4, 1, 3); naive.add(sag);
  // flood water inside the tunnel / hole
  const floodM = new THREE.MeshStandardMaterial({ color: 0x4f9fd0, roughness: 0.25, transparent: true, opacity: 0.78, emissive: 0x1d5f8a, emissiveIntensity: 0.35, depthWrite: false });
  const flood = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 11).translate(0.5, 0.5, 0), floodM); scene.add(flood); flood.visible = false;
  const jetM = new THREE.MeshStandardMaterial({ color: 0xbfe6f7, roughness: 0.2, transparent: true, opacity: 0.8, emissive: 0x4f9fd0, emissiveIntensity: 0.5 });
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 1, 10).translate(0, -0.5, 0), jetM); scene.add(jet); jet.visible = false;

  // ---------------- the shield ----------------
  const NF = 12, FW = 11 / NF, CH = 7 / 3, DEP = 3.2;
  const shield = new THREE.Group(); scene.add(shield);
  const frames = [], boards = [], miners = [], lanterns = [];
  const boardGeo = new THREE.BoxGeometry(0.14, 0.5, FW - 0.1), boardM = kit.mat(0xb07d45, { unique: true });
  const lanternM = kit.mat(0xffe3a0, { unique: true, emissive: 0xffb347, emissiveIntensity: 1.6 });
  for (let k = 0; k < NF; k++) {
    const z = -5.5 + FW * (k + 0.5), g = new THREE.Group(); g.position.z = z; shield.add(g);
    const c = k % 2 ? 0x56606a : 0x6a747e, list = [];
    for (const s of [-1, 1]) if (!(k === NF - 1 && s > 0)) list.push({ s: [DEP, 7.2, 0.09], p: [-DEP / 2, 3.6, s * FW / 2], c });
    for (let j = 0; j <= 3; j++) list.push({ s: [DEP, 0.16, FW], p: [-DEP / 2, j * CH, 0], c: 0x30353b });
    list.push({ s: [0.7, 0.22, FW], p: [0.25, 7.1, 0], c: 0x6b737c });
    list.push({ s: [0.5, 0.5, FW * 0.6], p: [-DEP + 0.1, 0.4, 0], c: 0x8e959c });
    for (let j = 0; j < 3; j++) list.push({ s: [0.8, 0.2, 0.2], p: [-DEP - 0.25, j * CH + 1.0, 0], c: 0x5d6168 });   // jacks
    colorMesh(g, list, vcMat({ roughness: 0.55 }));
    const fb = [];
    for (let j = 0; j < 3; j++) {
      const cell = { k, j, z, boards: [] };
      for (let b = 0; b < 4; b++) { const m = new THREE.Mesh(boardGeo, boardM); m.position.set(0.1, j * CH + 0.38 + b * 0.53, 0); m.castShadow = true; g.add(m); cell.boards.push(m); }
      const p = kit.person(g, [-1.35, j * CH + 0.08, 0], 0.68); cell.miner = p;
      const l = kit.box(g, [0.18, 0.24, 0.18], 0, [-0.7, j * CH + 1.45, 0.25], { material: lanternM }); l.castShadow = false; cell.lantern = l;
      boards.push(cell); fb.push(cell);
    }
    frames.push({ g, cells: fb });
  }
  const shieldLight = new THREE.PointLight(0xffb060, 30, 16, 1.6); scene.add(shieldLight);
  const focusCell = boards.find(c => c.k === 8 && c.j === 1);
  // bricklayers
  const layers = []; for (let n = 0; n < 4; n++) layers.push(kit.person(scene, [0, FY + 0.5, [-4, -1.6, 1.6, 4][n]], 1));
  // timber stays where the old shield sat (the brick wall, S15)
  const wallBricks = new THREE.Group(); scene.add(wallBricks);
  const WALLX = -40.5, wallRows = [];
  for (let r = 0; r < 14; r++) { const m = kit.box(wallBricks, [0.7, 0.5, 10.6], 0, [WALLX, FY + 0.5 + r * 0.5, 0], { material: linM }); wallRows.push(m); }

  // ---------------- Isambard ----------------
  const isam = kit.person(scene, [0, FY + 0.5, ZB + 0.6], 1.05);
  kit.box(isam, [0.42, 0.5, 0.42], 0x111111, [0, 1.68, 0]); kit.box(isam, [0.7, 0.05, 0.7], 0x111111, [0, 1.68, 0]);
  const isLamp = kit.box(isam, [0.2, 0.28, 0.2], 0, [0.35, 0.9, 0.25], { material: lanternM });
  const plans = kit.box(isam, [0.6, 0.04, 0.45], 0xf3ecd8, [0.3, 1.05, -0.15]); plans.rotation.z = 0.5;
  isam.visible = false;
  const workers = []; for (let n = 0; n < 8; n++) workers.push(kit.person(scene, [0, FY + 0.5, n % 2 ? ZA : ZB], 1));

  // ---------------- flood fix (S11–S12) ----------------
  const BX = -37;
  const boats = []; for (let n = 0; n < 3; n++) { const b = rowBoat(scene, [0x7a5236, 0x5e7a8a, 0x8a3e2e][n]); for (let m = 0; m < 2; m++) kit.person(b, [-1 + m * 2, 0.5, 0], 0.8);
    b.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [cutPlane]; } }); boats.push(b); }
  const whirl = new THREE.Group(); whirl.position.set(BX, 0.08, 1); scene.add(whirl);
  for (let k = 0; k < 14; k++) { const m = kit.box(whirl, [2.4, 0.05, 0.4], 0xeef8fc, [Math.cos(k) * (1 + k * 0.35), 0, Math.sin(k) * (1 + k * 0.35)]); m.rotation.y = -k - Math.PI / 2; m.castShadow = false; }
  const breach = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 10, 1, true), kit.mat(0x2a2018, { unique: true })); breach.material.side = THREE.DoubleSide; breach.rotation.x = Math.PI; breach.position.set(BX, RB - 1.5, 2); scene.add(breach);
  const pile = new THREE.Group(); pile.position.set(BX, RB, 2); scene.add(pile);
  { const l = []; const rP = rng(77); for (let n = 0; n < 60; n++) { const a = rP() * 6.28, r = Math.sqrt(rP()) * 4.2, h = (1 - r / 4.4) * 2.6 * rP(); l.push({ s: [0.9, 0.5, 0.65], p: [Math.cos(a) * r, h + 0.25, Math.sin(a) * r * 0.7], c: [0x8a6a44, 0x9b7b52, 0x7a5c3a][n % 3], ry: rP() * 3 }); }
    colorMesh(pile, l); }

  // ---------------- banquet (S13–S14) ----------------
  const banq = new THREE.Group(); scene.add(banq);
  const TX0 = -78, TX1 = -56, TYb = FY + 0.5;
  colorMesh(banq, [{ s: [TX1 - TX0, 0.12, 1.6], p: [(TX0 + TX1) / 2, TYb + 0.95, ZB], c: 0xb8322a }, { s: [TX1 - TX0, 0.9, 1.4], p: [(TX0 + TX1) / 2, TYb + 0.45, ZB], c: 0x8a2a22 },
    ...Array.from({ length: 18 }, (_, n) => ({ s: [0.5, 0.05, 0.5], p: [TX0 + 0.8 + n * 1.2, TYb + 1.04, ZB + (n % 2 ? 0.45 : -0.45)], c: 0xf6f2e8 })),
    ...Array.from({ length: 6 }, (_, n) => ({ s: [0.9, 0.04, 1.9], p: [TX0 + 2 + n * 3.6, TYb + 1.02, ZB], c: 0xe8d9a8 }))]);
  const candleM = kit.mat(0xfff1b0, { unique: true, emissive: 0xffc04a, emissiveIntensity: 2 });
  const flames = []; for (let n = 0; n < 9; n++) { kit.box(banq, [0.1, 0.5, 0.1], 0xf6f2e8, [TX0 + 1.4 + n * 2.4, TYb + 1.0, ZB]); flames.push(kit.box(banq, [0.12, 0.2, 0.12], 0, [TX0 + 1.4 + n * 2.4, TYb + 1.5, ZB], { material: candleM })); }
  const chand = []; for (let n = 0; n < 4; n++) { const g = new THREE.Group(); g.position.set(TX0 + 3 + n * 5.5, -18.6, ZB); banq.add(g); for (let k = 0; k < 6; k++) kit.box(g, [0.2, 0.3, 0.2], 0, [Math.cos(k) * 0.7, 0, Math.sin(k) * 0.7], { material: candleM }); kit.box(g, [0.06, 1.2, 0.06], 0x333333, [0, 0, 0]); chand.push(g); }
  const guests = [];
  for (let n = 0; n < 16; n++) { const p = kit.person(banq, [TX0 + 1 + (n >> 1) * 2.6, TYb, ZB + (n % 2 ? 1.25 : -1.25)], 1); guests.push(p); }
  const redM = kit.mat(0xc0302a), brass = kit.mat(0xe0b040, { metalness: 0.5, roughness: 0.4 });
  const band = []; for (let n = 0; n < 7; n++) { const p = kit.person(banq, [TX0 + 2 + n * 2.6, TYb, ZA + (n % 2 ? 0.6 : -0.6)], 1); p.children[0].material = redM; kit.box(p, [0.5, 0.18, 0.18], 0, [0.35, 1.2, 0], { material: brass }); band.push(p); }
  const roll = kit.box(scene, [0.34, 0.24, 0.3], 0xc98a45, [0, 0, 0]); roll.geometry.translate(0, -0.12, 0);
  const rollHome = new THREE.Vector3(-64.6, TYb + 1.07, ZB + 0.45);

  // ---------------- opening day crowd (S18) ----------------
  const crowdG = new THREE.Group(); scene.add(crowdG);
  const walkers = [];
  const coatCols = [0x161616, 0x2f3a5a, 0x5a2f2f, 0x3a4a2f, 0x6a5a8a, 0x8a6a3a];
  for (let n = 0; n < 200; n++) { const p = kit.person(crowdG, [0, TYb, 0], 0.95 + R(n, 3) * 0.12); p.children[0].material = kit.mat(coatCols[n % coatCols.length]);
    if (n % 3 === 0) kit.box(p, [0.36, 0.36, 0.36], 0x111111, [0, 1.75, 0]);
    walkers.push({ p, z: (n % 2 ? ZA : ZB) + (R(n, 4) - 0.5) * 2.6, x0: -50 + R(n, 5) * 100, v: (R(n, 6) < 0.5 ? -1 : 1) * (1.4 + R(n, 7) * 0.8) }); }
  const stalls = new THREE.Group(); scene.add(stalls);
  { const l = []; pierX.forEach((x, n) => { if (n % 2) return; const c = [0xe86a5c, 0xf2c14e, 0x4f8fd6, 0x6cc3a0][n % 4];
    l.push({ s: [1.8, 1.1, 0.9], p: [x + 3, TYb + 0.55, ZB - 1.6], c: 0x8a6440 }, { s: [2.2, 0.15, 1.3], p: [x + 3, TYb + 2.3, ZB - 1.5], c }, { s: [0.1, 2.3, 0.1], p: [x + 2, TYb + 1.15, ZB - 1.0], c: 0x5a4030 }, { s: [0.1, 2.3, 0.1], p: [x + 4, TYb + 1.15, ZB - 1.0], c: 0x5a4030 }); });
    colorMesh(stalls, l); }
  const gasM = kit.mat(0xfff4c8, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  const gas = []; pierX.forEach(x => { for (const z of [-0.65, 0.65]) gas.push(kit.box(stalls, [0.3, 0.5, 0.3], 0, [x, TYb + 2.6, z], { material: gasM })); });

  // ---------------- trains (S19–S21) ----------------
  const steam = steamTrain(scene, 4); steam.visible = false;
  const modern = modernTrain(scene, 4); modern.visible = false;
  const modern2 = modernTrain(scene, 4); modern2.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  const hey = kit.bubble(scene, 'Hey!', [0, 0, 0], 0.95); hey.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); nextB.visible = false;

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, t0, t1, sy = 0.68, frac = 0.085, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ spr: s, t0, t1, sx: 0, sy, frac }); return s; };
  const RED = { color: '#ff5a3c', stroke: '#ffffff' };
  const t12 = at(/^12|twelve/i, T0(5), T0(5) + 2.5), t36 = at(/^36|thirty/i, T0(5), T0(5) + 4.2);
  const t4 = at(/^four|^4/i, T0(7), T0(7) + 1.6);
  const t1843 = at(/1843|eighteen/i, T0(18), T0(18) + 0.4), tMil = at(/million/i, T0(18), T0(18) + 2.6), tPen = at(/penny/i, T0(18), T0(18) + 4.6);
  const t1869 = at(/1869|eighteen/i, T0(19), T0(19) + 2.2);
  H('SOFT CLAY + SILT', T0(3) + 0.3, T0(3) + 2.6);
  H('FLOODED!', T0(3) + 2.6, T0(4), 0.68, 0.1, RED);
  H('12 FRAMES', t12 - 0.05, t36 - 0.05, 0.68, 0.1);
  H('36 CELLS', t36 - 0.05, T0(6), 0.68, 0.1);
  H('ONE MINER PER CELL', T0(6) + 0.6, T0(7), 0.68, 0.08);
  H('≈ 4 INCHES', t4 - 0.05, T0(8), 0.68, 0.1);
  H('BRICK LINING', T0(8) + 2.2, T0(9), 0.68, 0.085);
  H('ISAMBARD BRUNEL', T0(9) + 0.4, T0(10), 0.68, 0.085);
  H('ASSISTANT ENGINEER', T0(9) + 0.9, T0(10), -0.66, 0.065);
  H('FLOOD!', T0(10) + 1.6, T0(11), 0.68, 0.11, RED);
  H('BAGS OF CLAY', T0(12) + 0.8, T0(13), 0.68, 0.09);
  H('BANQUET', T0(13) + 1.6, T0(14), 0.68, 0.09);
  H('WORK STOPS', T0(15) + 2.0, T0(16), 0.68, 0.1, RED);
  H('NEW SHIELD', T0(17) + 0.4, T0(18), 0.68, 0.09);
  H('1843', t1843 - 0.05, tMil - 0.05, 0.68, 0.11);
  H('1,000,000 VISITORS', tMil - 0.05, tPen - 0.05, 0.68, 0.08);
  H('1 PENNY EACH', tPen - 0.05, T0(19), 0.68, 0.09);
  H('1869', t1869 - 0.05, T0(19) + D(19) * 0.62, 0.68, 0.11);
  H('STILL IN USE', T0(19) + D(19) * 0.62, T0(20), 0.68, 0.09);
  H('THAMES TUNNEL', T0(20) + 0.5, T0(21) + 0.35, 0.68, 0.12);
  H('London · 1843', T0(20) + 1.0, T0(21) + 0.35, -0.64, 0.07);

  // ---------------- timeline state ----------------
  const faceN = t => t < T0(1) ? LX0 : lerp(LX0 + 1, -74, prog(t, T0(1), D(1) + 1.0, ease.out));
  const shieldX = t => {
    if (t < T0(8)) return -78;
    if (t < T0(9)) return lerp(-78, -46, prog(t, T0(8) + 0.2, D(8) - 0.2, ease.inOut));
    if (t < T0(10)) return lerp(-46, -40, prog(t, T0(9), D(9), ease.linear));
    if (t < T0(17)) return lerp(-40, -37, prog(t, T0(10), 1.2));
    return lerp(-37, 92, prog(t, T0(17) + 0.5, D(17) - 0.6, ease.inOut));
  };
  const shieldOn = t => t >= T0(4) && t < T0(18);
  const liningX = t => t < T0(4) ? LX0 - 1 : t >= T0(18) ? LX1 + 1 : shieldX(t) - DEP;
  const floodLevel = t => {
    if (t >= T0(3) && t < T0(4)) return prog(t, T0(3) + 0.9, 2.2, ease.out);
    if (t >= T0(10) && t < T0(13) + 1.6) return prog(t, T0(10) + 1.3, 2.6, ease.out) * (1 - prog(t, T0(13), 1.5));
    if (t >= T0(15) && t < T0(16)) return 0.55 * prog(t, T0(15) + 0.2, 1.2) * (1 - prog(t, T0(15) + 1.6, 1.4));
    return 0;
  };
  const wallH = t => (t >= T0(15) + 1.2 && t < T0(16) + 0.3) ? prog(t, T0(15) + 1.2, 2.2, ease.linear) : 0;

  // ---------------- particle bursts (scheduled once) ----------------
  // S0: driftway collapse
  chunks.userData.add({ t0: 0, t1: T0(1), rate: 45, life: 1.1, g: -14, floor: DY0, spawn: k => { const cx = lerp(DXB - 2, DXA + 6, clamp((k / 45) / T0(1))); return { p: [cx + (R(k, 1) - 0.5) * 5, DY1 + 0.6, FZ + 0.35], v: [(R(k, 2) - 0.5) * 2, -1 - R(k, 3) * 2, 0.6], s: 0.6 + R(k, 4) * 1.4 }; } });
  bubbles.userData.add({ t0: 0, t1: T0(1) + 0.2, rate: 30, life: 2.6, g: 2.2, spawn: k => ({ p: [-70 + R(k, 1) * 70, RB + 0.4 + R(k, 2) * 2, FZ - 0.3], v: [(R(k, 3) - 0.5), 1.2, 0], s: 0.6 + R(k, 4) * 1.5 }) });
  drops.userData.add({ t0: 0.5, t1: T0(1), rate: 50, life: 0.9, g: -12, floor: DY0, spawn: k => ({ p: [DXB - 3 + (R(k, 1) - 0.5) * 8 - (k / 50) * 7, DY1 + 0.5, FZ + 0.4], v: [-3 - R(k, 2) * 3, -1, 0.5], s: 1 }) });
  // S1: dirt thrown back by the diggers
  chunks.userData.add({ t0: T0(1), t1: T0(3), rate: 26, life: 0.8, g: -12, floor: FY, spawn: k => ({ p: [faceN(T0(1) + k / 26) - 0.6, FY + 0.6 + R(k, 1) * 3, (R(k, 2) - 0.5) * 8], v: [-3 - R(k, 3) * 3, 3 + R(k, 4) * 2, 0.5], s: 0.7 + R(k, 5) }) });
  // S2: roof dripping; S3: burst
  drops.userData.add({ t0: T0(2), t1: T0(3) + 0.9, rate: 30, life: 0.7, g: -12, floor: FY, spawn: k => ({ p: [-79 + (R(k, 1) - 0.5) * 6, TY - 0.6, (R(k, 2) - 0.5) * 8], v: [0, 0, 0], s: 1 }) });
  drops.userData.add({ t0: T0(3) + 0.8, t1: T0(4), rate: 90, life: 0.8, g: -10, floor: FY, spawn: k => ({ p: [-79, TY - 0.8, 0], v: [(R(k, 1) - 0.5) * 9, -2 - R(k, 2) * 3, (R(k, 3) - 0.5) * 9], s: 1 + R(k, 4) }) });
  chunks.userData.add({ t0: T0(3) + 0.7, t1: T0(4), rate: 30, life: 1.0, g: -12, floor: FY, spawn: k => ({ p: [-79 + (R(k, 1) - 0.5) * 3, TY - 0.6, (R(k, 2) - 0.5) * 4], v: [(R(k, 3) - 0.5) * 5, -1, (R(k, 4) - 0.5) * 5], s: 1 + R(k, 5) }) });
  // S4: dust as frames land
  dust.userData.add({ t0: T0(4) + 0.1, t1: T0(5) + 0.4, rate: 50, life: 1.0, g: 0.8, spawn: k => ({ p: [-78 - R(k, 1) * 3, FY + 0.6, -5.5 + R(k, 2) * 11], v: [(R(k, 3) - 0.5) * 4, 1, (R(k, 4) - 0.5) * 4], s: 0.6 + R(k, 5) }) });
  // S6–S8: clay falling from opened boards (all cells, light)
  chunks.userData.add({ t0: T0(6), t1: T0(9), rate: 14, life: 0.7, g: -10, floor: FY + 0.5, spawn: k => { const c = boards[Math.floor(R(k, 1) * 36)]; return { p: [shieldX(T0(6) + k / 14) - 0.3, FY + c.j * CH + 1.2, c.z], v: [-1.5 - R(k, 2) * 2, 1, (R(k, 3) - 0.5)], s: 0.6 }; } });
  // S7 focus cell: chunks toward the camera then back into the cell
  const fcY = FY + focusCell.j * CH, tOut = T0(7) + 0.35, tIn = T0(7) + 2.3;
  chunks.userData.add({ t0: tOut + 0.25, t1: tIn - 0.2, rate: 40, life: 0.8, g: -9, floor: fcY + 0.1, spawn: k => ({ p: [-78 + 0.6, fcY + 0.6 + R(k, 1) * 1.2, focusCell.z + (R(k, 2) - 0.5) * 0.7], v: [-2.5 - R(k, 3) * 2, 1.5 + R(k, 4) * 1.5, (R(k, 5) - 0.5) * 1.5], s: 0.7 + R(k, 6) * 0.6 }) });
  // S8: mortar dust behind the shield as it moves
  dust.userData.add({ t0: T0(8), t1: T0(10), rate: 30, life: 1.2, g: 0.6, spawn: k => { const x = shieldX(T0(8) + k / 30) - DEP - 0.5; return { p: [x - R(k, 1) * 2, FY + 0.5 + R(k, 2) * 5, -5 + R(k, 3) * 10], v: [-(R(k, 4)), 0.5, 0.5], s: 0.4 + R(k, 5) * 0.6 }; } });
  // S10: breach
  const tBreach = T0(10) + 1.2;
  drops.userData.add({ t0: tBreach, t1: T0(11) + 0.4, rate: 120, life: 0.9, g: -10, floor: FY, spawn: k => ({ p: [BX - 0.5, TY - 0.6, 1.5], v: [-(1 + R(k, 1) * 8), -1 - R(k, 2) * 3, (R(k, 3) - 0.5) * 8], s: 1 + R(k, 4) * 1.5 }) });
  chunks.userData.add({ t0: tBreach - 0.6, t1: tBreach + 1.6, rate: 40, life: 1.1, g: -12, floor: FY, spawn: k => ({ p: [BX - 0.5 + (R(k, 1) - 0.5) * 3, TY - 0.5, 1.5 + (R(k, 2) - 0.5) * 3], v: [-(R(k, 3) * 5), -1, (R(k, 4) - 0.5) * 4], s: 0.8 + R(k, 5) }) });
  bubbles.userData.add({ t0: T0(10) + 1.5, t1: T0(13), rate: 25, life: 2.4, g: 1.5, spawn: k => ({ p: [lerp(LX0 + 2, BX - 2, R(k, 1)), FY + 1 + R(k, 2) * 3, 4.8], v: [(R(k, 3) - 0.5), 1, 0], s: 0.8 + R(k, 4) }) });
  // S11–S12: bubbles from the breach, then bags
  bubbles.userData.add({ t0: T0(11), t1: T0(12) + 2.5, rate: 40, life: 2.2, g: 3, spawn: k => ({ p: [BX + (R(k, 1) - 0.5) * 4, RB + 0.2, 2 + (R(k, 2) - 0.5) * 3], v: [(R(k, 3) - 0.5), 1.5, 0], s: 0.8 + R(k, 4) * 1.5 }) });
  const boatPos = n => [BX - 5 + n * 5, 0, -1 - (n % 2) * 3];
  bags.userData.add({ t0: T0(12) + 0.3, t1: T0(13) - 0.3, rate: 9, life: 2.4, g: -4.5, floor: RB + 0.3, spawn: k => { const b = boatPos(k % 3); return { p: [b[0] + (R(k, 1) - 0.5), 0.6, Math.min(4.5, b[2] + 3 + R(k, 2))], v: [(BX - b[0]) * 0.25, 0.8, 0.2], s: 1 }; } });
  drops.userData.add({ t0: T0(12) + 0.3, t1: T0(13) - 0.3, rate: 30, life: 0.7, g: -12, floor: 0, spawn: k => { const b = boatPos(k % 3); return { p: [b[0], 0.2, Math.min(4.5, b[2] + 3)], v: [(R(k, 1) - 0.5) * 6, 4 + R(k, 2) * 3, (R(k, 3) - 0.5) * 4], s: 1.2 }; } });
  // S13: pumps
  drops.userData.add({ t0: T0(13), t1: T0(13) + 1.8, rate: 60, life: 0.8, g: -10, floor: FY, spawn: k => ({ p: [LX0 + 4, FY + 4, (R(k, 1) - 0.5) * 6], v: [-3, 4 + R(k, 2) * 3, (R(k, 3) - 0.5) * 2], s: 1 }) });
  // S15: second breach + mortar dust while the wall rises
  drops.userData.add({ t0: T0(15) + 0.1, t1: T0(15) + 1.8, rate: 100, life: 0.8, g: -10, floor: FY, spawn: k => ({ p: [BX + 0.5, TY - 0.6, 0], v: [-(1 + R(k, 1) * 7), -1 - R(k, 2) * 3, (R(k, 3) - 0.5) * 8], s: 1 + R(k, 4) }) });
  dust.userData.add({ t0: T0(15) + 1.2, t1: T0(16), rate: 40, life: 1.2, g: 0.5, spawn: k => ({ p: [WALLX - 0.8, FY + 0.5 + wallH(T0(15) + 1.2 + k / 40) * 7, -5 + R(k, 1) * 10], v: [-1 - R(k, 2), 0.6, 0.6], s: 0.5 + R(k, 3) }) });
  // S16: the wall bursts
  const tBurst = T0(16) + 0.3;
  bricks.userData.add({ t0: tBurst, t1: tBurst + 0.5, rate: 300, life: 1.6, g: -10, floor: FY + 0.5, spawn: k => ({ p: [WALLX, FY + 0.6 + R(k, 1) * 6.5, -5 + R(k, 2) * 10], v: [-(4 + R(k, 3) * 7), 2 + R(k, 4) * 3, (R(k, 5) - 0.5) * 4 + 2], s: 1 }) });
  dust.userData.add({ t0: tBurst, t1: tBurst + 1.0, rate: 120, life: 1.4, g: 0.4, spawn: k => ({ p: [WALLX, FY + 1 + R(k, 1) * 5.5, -5 + R(k, 2) * 10], v: [-(2 + R(k, 3) * 3), 0.6, 1.5], s: 0.8 + R(k, 4) }) });
  // S17: chunks at the moving face
  chunks.userData.add({ t0: T0(17), t1: T0(18), rate: 40, life: 0.6, g: -10, floor: FY + 0.5, spawn: k => { const c = boards[Math.floor(R(k, 1) * 36)]; return { p: [shieldX(T0(17) + k / 40) - 0.3, FY + c.j * CH + 1.2, c.z], v: [-2 - R(k, 2) * 2, 1.5, (R(k, 3) - 0.5) * 2], s: 0.7 }; } });
  // S19: steam
  smokeE.userData.add({ t0: T0(19), t1: T0(19) + D(19) * 0.55, rate: 16, life: 1.4, g: 0.4, shrink: false, spawn: k => { const p = steamPos(T0(19) + k / 16); return { p: [p + 2.9, FY + 0.9 + 4.4, ZB], v: [-2, 1.6, (R(k, 1) - 0.5) * 2], s: 0.4 + R(k, 2) * 0.5 }; } });
  function steamPos(t) { return lerp(-30, 42, prog(t, T0(19), D(19) * 0.56, ease.linear)); }
  const modernPos = t => lerp(55, -60, prog(t, T0(19) + D(19) * 0.5, D(19) * 0.62, ease.linear));
  const modernPos2 = t => lerp(120, -80, prog(t, T0(20) - 0.2, END - T0(20) + 0.5, ease.linear));

  // ---------------- per-frame update ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    // sun follows the action along the tunnel
    const fx = t < T0(11) ? -60 : t < T0(17) ? -45 : 0;
    sun.target.position.set(fx, -15, 0); sun.position.set(fx + 120 + 110 * prog(t, T0(20) - 0.2, 1.4), 200 - 130 * prog(t, T0(20) - 0.2, 1.4), 150);

    // old driftway (S0 only)
    drift.visible = t < T0(1);
    const cK = clamp(t / (T0(1) - 0.3));
    const collX = lerp(DXB, DXA + 4, cK);
    driftBeams.forEach((g, n) => { const x = g.position.x; const s = x > collX ? clamp((x - collX) / 6) : 0; g.rotation.z = -0.5 * s; g.position.y = DY0 - s * 0.9; });
    driftWater.position.x = collX - 0.2; driftWater.scale.x = Math.max(0.01, DXB - collX + 0.2);
    oldMiners.forEach((p, n) => { p.position.x = DXB - 4 - n * 6 - t * (1.5 + n * 0.4) * (t > 1 ? 2.2 : 1); p.position.y = DY0 + 0.2 + Math.abs(Math.sin(t * 10 + n)) * 0.15; p.visible = p.position.x > DXA + 1 && p.position.x < collX - 1; });

    // naive hole S1–S3
    const nOn = t >= T0(1) && t < T0(4);
    naive.visible = nOn;
    const fN = faceN(t);
    props.forEach(g => (g.visible = g.position.x < fN - 1.5));
    diggers.forEach((p, n) => { const flee = t >= T0(3) + 0.9 ? (t - T0(3) - 0.9) * (5 + n) : 0; p.position.x = fN - 1.2 - (n % 2) * 1.4 - flee; p.rotation.z = Math.sin(t * 9 + n) * 0.25; p.position.y = FY + Math.abs(Math.sin(t * 9 + n)) * 0.2; });
    naiveLamps.forEach((l, n) => { l.position.x = fN - 4 - n * 3; l.material.emissiveIntensity = 1.3 + 0.4 * Math.sin(t * 13 + n * 2); });
    const sagK = t >= T0(2) ? prog(t, T0(2), 1.8, ease.out) : 0;
    sag.visible = nOn && sagK > 0; sag.position.set(-79, TY - 0.2 - sagK * 1.6 - (t > T0(3) + 0.7 ? (t - T0(3) - 0.7) * 3 : 0), 0); sag.scale.y = 0.3 + sagK * 1.2;

    // face of unexcavated ground
    const fX = t < T0(1) ? LX0 : t < T0(4) ? fN : shieldOn(t) ? shieldX(t) + 0.02 : 108;
    faceClip.constant = -fX; faceCap.position.set(fX, (FY + TY) / 2, 0); faceCap.visible = fX < 100;

    // lining
    const lX = liningX(t); linePlane.constant = lX; lin.visible = lX > LX0;
    frontWall.visible = roofQ[2].visible = inS(t, 6);
    freshRing.visible = shieldOn(t) && lX > LX0; freshRing.position.x = lX - 0.15;
    ringM.emissiveIntensity = 0.4 + 0.5 * Math.max(0, Math.sin(t * 6));
    lampM.emissiveIntensity = 1.2 + 0.3 * Math.sin(t * 11);

    // shield
    shield.visible = shieldOn(t);
    const sX = shieldX(t); shield.position.set(sX, FY, 0);
    shieldLight.visible = shield.visible; shieldLight.position.set(sX - 4, -19, 3);
    frames.forEach((f, k) => { const tk = T0(4) + 0.05 + k * 0.07; f.g.position.y = t < T0(5) ? 9 * (1 - prog(t, tk, 0.35, ease.in)) : 0; });
    const work = t >= T0(6) - 0.4;
    boards.forEach((c, ci) => {
      const lit = t >= (t36 ?? T0(5) + 4) + (ci % 12) * 0.04 + Math.floor(ci / 12) * 0.12 || t >= T0(6);
      c.lantern.visible = lit; c.lantern.scale.setScalar(0.85 + 0.25 * Math.sin(t * 15 + ci * 1.7));
      c.miner.position.y = c.j * CH + 0.08 + (work ? Math.abs(Math.sin(t * 6 + ci)) * 0.12 : 0);
      c.miner.rotation.z = work ? Math.sin(t * 6 + ci) * 0.18 : 0;
      c.boards.forEach((b, bi) => {
        let dx = 0;
        if (c === focusCell && t >= T0(7) - 0.2 && t < T0(8)) {
          if (bi === 1) dx = -0.9 * prog(t, tOut, 0.35) * (1 - prog(t, tIn, 0.35)) + 0.12 * prog(t, tIn, 0.35);
        } else if (work) {
          const per = 1.6 + R(ci, 11) * 1.2, ph = ((t + R(ci, 12) * per) % per) / per, which = Math.floor(((t + R(ci, 12) * per) / per)) % 4;
          if (bi === which) dx = -0.6 * Math.sin(Math.PI * clamp(ph * 2.2));
        }
        b.position.x = 0.1 + dx;
      });
    });
    layers.forEach((p, n) => { p.visible = shield.visible && t >= T0(8) - 0.2; p.position.x = lX - 1.4 - (n % 2) * 0.9; p.position.y = FY + 0.5 + Math.abs(Math.sin(t * 7 + n)) * 0.12; p.rotation.z = Math.sin(t * 7 + n) * 0.2; });

    // Isambard S9
    isam.visible = inS(t, 9); isam.position.x = lerp(-82, -54, prog(t, T0(9), D(9) + 0.12, ease.linear)); isam.position.y = FY + 0.5 + Math.abs(Math.sin(t * 7)) * 0.08;
    plans.rotation.z = 0.5 + Math.sin(t * 3) * 0.1;
    workers.forEach((p, n) => {
      if (inS(t, 9)) { p.visible = true; p.position.x = -84 + n * 4 + Math.sin(t + n) * 0.5 + (n % 2 ? t - T0(9) : -(t - T0(9))) * 1.2; p.position.z = n % 2 ? ZA : ZB - 1.2; p.position.y = FY + 0.5; }
      else if (inS(t, 10)) { p.visible = true; const run = t > tBreach ? (t - tBreach) * (6 + n * 0.5) : 0; p.position.x = BX - 2 - n * 1.6 - run; p.position.z = n % 2 ? ZA : ZB; p.position.y = FY + 0.5 + (run ? Math.abs(Math.sin(t * 14 + n)) * 0.3 : 0); }
      else p.visible = false;
    });

    // flood water
    const lvl = floodLevel(t), nh = t < T0(4);
    flood.visible = lvl > 0.003;
    const fx0 = LX0, fx1 = nh ? fN : t >= T0(15) ? WALLX + 0.4 : sX - DEP;
    flood.position.set(fx0, FY + 0.5, 0); flood.scale.set(Math.max(0.1, fx1 - fx0), Math.max(0.01, lvl * (TY - FY - 0.6)), 1);
    floodM.emissiveIntensity = 0.3 + 0.1 * Math.sin(t * 5);
    const jetOn = (t >= T0(3) + 0.8 && t < T0(4)) || (t >= tBreach && t < T0(11) + 0.3) || (t >= T0(15) + 0.1 && t < T0(15) + 1.8);
    jet.visible = jetOn;
    const jx = t < T0(4) ? -79 : BX - 0.5;
    jet.position.set(jx, TY - 0.3, t < T0(4) ? 0 : 1.5); jet.scale.set(1 + 0.25 * Math.sin(t * 30), Math.max(0.1, TY - 0.3 - (FY + 0.5 + lvl * 6)), 1 + 0.25 * Math.cos(t * 27));

    // brick wall S15–S16
    const wh = wallH(t);
    wallBricks.visible = wh > 0;
    wallRows.forEach((m, r) => { const k = clamp(wh * 14 - r); m.visible = k > 0; m.scale.y = Math.max(0.01, k); });

    // surface fix S11–S12
    const fixOn = t >= T0(10) && t < T0(13);
    whirl.visible = t >= T0(10) + 1.4 && t < T0(12) + 2.5; whirl.rotation.y = t * 2.5; whirl.scale.setScalar(1 - 0.7 * prog(t, T0(12) + 1, 1.5));
    breach.visible = t >= tBreach - 0.2 && t < T0(13); breach.scale.setScalar(Math.max(0.01, prog(t, tBreach - 0.2, 0.6) * (1 - prog(t, T0(12) + 1.2, 2.2))));
    boats.forEach((b, n) => { b.visible = fixOn || inS(t, 13); const p = boatPos(n), k = prog(t, T0(11) - 0.3, 1.6, ease.out); b.position.set(p[0] + (1 - k) * (n - 1) * 18, Math.sin(t * 2 + n) * 0.12, p[2] - (1 - k) * 20); b.rotation.y = n * 0.4 + Math.sin(t * 1.5 + n) * 0.06; });
    const pk = prog(t, T0(12) + 0.9, D(12) - 0.5, ease.out);
    pile.visible = t >= T0(12) + 0.9; pile.scale.set(Math.max(0.01, 0.4 + 0.6 * pk), Math.max(0.01, pk), Math.max(0.01, 0.4 + 0.6 * pk));

    // banquet S13–S14
    const bOn = t >= T0(13) + 1.0 && t < T0(15);
    banq.visible = bOn; banq.scale.setScalar(1);
    flames.forEach((f, n) => f.scale.set(1, 0.8 + 0.4 * Math.sin(t * 17 + n), 1));
    chand.forEach((c, n) => { c.rotation.y = t * 0.6 + n; c.position.y = -18.6 + Math.sin(t * 1.5 + n) * 0.08; });
    guests.forEach((p, n) => { const k = prog(t, T0(13) + 1.0 + n * 0.06, 0.4, ease.back); p.scale.setScalar(Math.max(0.01, k)); p.rotation.z = Math.sin(t * 3 + n) * 0.12; p.position.y = TYb + Math.abs(Math.sin(t * 4 + n * 1.3)) * 0.08; });
    band.forEach((p, n) => { p.position.y = TYb + Math.abs(Math.sin(t * 8 + n)) * 0.15; p.rotation.z = Math.sin(t * 4 + n) * 0.15; });

    // crowd S18
    crowdG.visible = stalls.visible = inS(t, 18);
    if (crowdG.visible) walkers.forEach((w, n) => { const x = -50 + ((((w.x0 + 50) + w.v * (t - T0(18))) % 100) + 100) % 100; w.p.position.set(x, TYb + Math.abs(Math.sin(t * 8 + n)) * 0.12, w.z); });
    gasM.emissiveIntensity = inS(t, 18) ? 1.5 + 0.3 * Math.sin(t * 9) : 0;
    lamps.forEach(m => (m.visible = !inS(t, 18)));

    // trains
    rails.visible = t >= T0(19);
    steam.visible = inS(t, 19) && t < T0(19) + D(19) * 0.56; steam.position.set(steamPos(t), FY + 0.9, ZB);
    modern.visible = t >= T0(19) + D(19) * 0.5 && t < T0(20); modern.position.set(modernPos(t), FY + 0.9, ZB); modern.rotation.y = Math.PI;
    modern2.visible = t >= T0(20) - 0.2; modern2.position.set(modernPos2(t), FY + 0.9, ZA); modern2.rotation.y = Math.PI;

    // roll + Gus
    roll.visible = bOn || t >= T0(20);
    gus.visible = false;
    if (inS(t, 14)) {
      const tg = T0(14), k = prog(t, tg, D(14) + 0.12, ease.linear), tGrab = tg + D(14) * 0.42;
      const x = lerp(-90, -50, k), y = t < tGrab ? lerp(FY + 5.5, rollHome.y + 0.2, prog(t, tg, D(14) * 0.42, ease.out)) : lerp(rollHome.y + 0.2, FY + 5.6, prog(t, tGrab, D(14) * 0.5, ease.inOut));
      gus.visible = true; gus.scale.setScalar(0.8); gus.position.set(x, y, ZB + 0.45); gus.rotation.set(0, 0, t < tGrab ? -0.15 : 0.2); gus.userData.flap(t, true);
      if (t >= tGrab) { roll.position.set(x + 0.85, y + 0.95, ZB + 0.45); } else roll.position.copy(rollHome);
      hey.position.set(-64.6, TYb + 2.4, ZB + 1.3); vis(hey, t, tGrab + 0.15, T0(15)); if (hey.visible) pop(hey, t, tGrab + 0.15);
    } else { roll.position.copy(rollHome); hey.visible = false; }
    if (t >= T0(20) + 0.3) {
      const k = prog(t, T0(20) + 0.3, 2.2, ease.out), gp = new THREE.Vector3(-RIV - 1.2, LAND + 0.6, 3.6);
      gus.visible = true; gus.scale.setScalar(1.3); gus.position.set(gp.x + lerp(30, 0, k), gp.y + lerp(14, 0, k), gp.z + lerp(-10, 0, k)); gus.rotation.set(0, lerp(-0.4, -0.9, k) + (k > 0.99 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
      roll.position.set(gus.position.x + 1.3 * Math.cos(gus.rotation.y), gus.position.y + 1.55, gus.position.z - 1.3 * Math.sin(gus.rotation.y));
      nextB.position.set(gp.x + 0.6, gp.y + 2.6, gp.z); vis(nextB, t, T0(21) + 0.4, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 0.4);
    } else nextB.visible = false;
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const baseApply = dir.apply.bind(dir), after = [];
  dir.apply = t => {
    const i = baseApply(t), s = dir.shots[i];
    if (s.fn) {
      const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : END + 1;
      const { pos, look } = s.fn(t, clamp((t - s.t0) / (t1 - s.t0)));
      camera.position.set(...pos); camera.lookAt(new THREE.Vector3(...look));
    }
    camera.updateMatrixWorld(); after.forEach(f => f(t));
    return i;
  };
  const follow = (t0, fn) => dir.add({ t0, fn, from: { pos: [0, 0, 1], look: [0, 0, 0] }, to: { pos: [0, 0, 1], look: [0, 0, 0] }, push: 0, drift: 0 });
  const L = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const cr = ease.cruise;

  // S0 hook: from the ship down the cut face to the collapsing driftway
  follow(0, (t, u) => { const k = ease.inOut(clamp(t / (T0(1) - 0.1)));
    return { pos: L([-36, 9, 15], [-46, -12, 12.5], k), look: L([-40, 6, -14], [-42, -11.8, 0], k) }; });
  // S1–S2 naive dig, push into the sagging roof
  follow(T0(1), (t, u) => { const k = cr(u), f = faceN(t);
    return { pos: [lerp(-91, f - 8, k), lerp(-19.5, -19.8, k), lerp(17, 11, k)], look: [f - 2.5, lerp(-21.5, -19.5, k), 0] }; });
  // S3 flood in the hole
  dir.add({ t0: T0(3), from: { pos: [-70, -15, 15], look: [-79, -19.5, 0] }, to: { pos: [-86, -17, 13], look: [-80, -20.5, 0] }, push: 0.05, drift: 0.2 });
  // S4–S5 frames drop + orbit the shield
  dir.add({ t0: T0(4), orbit: { center: [-79.5, -24, 0.5], radius: 14, radius2: 9.5, height: 7.5, height2: 3.6, a0: -0.1, a1: -0.95, lookY: 3.4 }, push: 0, drift: 0 });
  // S6 behind the shield: miners and lanterns (front wall on)
  dir.add({ t0: T0(6), from: { pos: [-90, -21.6, 3.3], look: [-78, -20.3, 1.2] }, to: { pos: [-84.5, -20.6, 2.6], look: [-78, -20.8, 0.3] }, push: 0, drift: 0.15 });
  // S7 close on one cell from the face
  const fz = focusCell.z;
  dir.add({ t0: T0(7), from: { pos: [-73.4, fcY + 2.2, fz + 2.6], look: [-78, fcY + 1.1, fz] }, to: { pos: [-75.6, fcY + 1.5, fz + 1.2], look: [-78, fcY + 1.1, fz] }, push: 0, drift: 0.12 });
  // S8 side cutaway tracking the shield
  follow(T0(8), (t, u) => { const x = shieldX(t); return { pos: [x - 7 + 3 * u, -17.5 - u * 1.5, 15 - 3 * u], look: [x - 3, -20.5, 0] }; });
  // S9 follow Isambard
  follow(T0(9), (t, u) => { const x = isam.position.x; return { pos: [x + 5 - 2 * u, -20.2, 8.5 - u], look: [x + 0.5, -21.8, ZB] }; });
  // S10 the breach
  dir.add({ t0: T0(10), from: { pos: [-33, -18.5, 11.5], look: [-40, -20.5, 0] }, to: { pos: [-52, -15.5, 14], look: [-42, -20, 0] }, push: 0, drift: 0.1 });
  // S11–S12 surface whirlpool, then down with the bags
  follow(T0(11), (t, u) => { const k = ease.inOut(clamp((t - T0(11)) / (T0(12) + 1.6 - T0(11)))), k2 = prog(t, T0(12) + 1.6, T0(13) - T0(12) - 1.6, ease.linear);
    const p = L([-22, 13, 26], [-27, -3, 16], k), l = L([-37, 0, 0], [-37, -7, 0], k);
    return { pos: [p[0] - 6 * k2, p[1] - 3 * k2, p[2] - 2 * k2], look: [l[0], l[1] - 3 * k2, l[2]] }; });
  // S13 pump out + banquet appears
  dir.add({ t0: T0(13), from: { pos: [-48, -15.5, 19], look: [-64, -21, 1] }, to: { pos: [-60, -19.6, 10.5], look: [-68, -22, 1] }, push: 0, drift: 0.15 });
  // S14 Gus along the table
  follow(T0(14), (t, u) => { const g = gus.visible ? gus.position : new THREE.Vector3(-70, -21, ZB); return { pos: [g.x - 2.5, -20.2 + u * 0.4, 9.2 - u * 1.5], look: [g.x + 0.6, g.y - 0.3, ZB - 0.5] }; });
  // S15 second flood + the wall
  dir.add({ t0: T0(15), from: { pos: [-34, -17.5, 13], look: [-40, -20.5, 0] }, to: { pos: [-49, -19.5, 10.5], look: [-41, -20.5, 0] }, push: 0, drift: 0.1 });
  // S16–S17 wall bursts, then race the new shield across
  follow(T0(16), (t, u) => { const x = Math.max(shieldX(t), -37), k = prog(t, T0(17) + 0.3, 0.8);
    return { pos: [lerp(-47, x - 9, k), lerp(-19.5, -15 + 3 * Math.sin(u * 3), k), lerp(9, 16, k)], look: [lerp(-40.5, x - 2, k), -20.5, 0] }; });
  // S18 opening day crowd
  follow(T0(18), (t, u) => { const x = lerp(-28, 6, cr(u)); return { pos: [x, -19.8 + u * 1.5, 9.5 - u * 1.5], look: [x + 6, -21.6, 0.5] }; });
  // S19 trains
  follow(T0(19), (t, u) => { const x = lerp(-36, -22, u);
    return { pos: [x, -19.2 + 0.8 * Math.sin(u * 3), 10.5 - 1.5 * u], look: [x + 11, -21.2, ZB - 0.5] }; });
  // S20–S21 golden reveal: wide cutaway, then Gus on the quay
  const gusOrbit = a => [-RIV - 1.2 + Math.sin(a) * 6.5, LAND + 2.4, 3.6 + Math.cos(a) * 6.5];
  follow(T0(20), (t, u) => {
    if (t < T0(21)) { const k = ease.inOut(clamp((t - T0(20)) / (T0(21) - T0(20))));
      return { pos: L([-20, -12, 40], gusOrbit(0.55), k), look: L([-35, -13, 0], [-RIV - 1.2, LAND + 1.2, 3.6], k) }; }
    const a = lerp(0.55, -0.15, clamp((t - T0(21)) / (END - T0(21))));
    return { pos: gusOrbit(a), look: [-RIV - 1.2, LAND + 1.2, 3.6] }; });

  // HUD + caption-band guard for world bubbles
  after.push(t => hud.forEach(h => { if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; } placeHud(h.spr, camera, h.sx, h.sy, h.frac, prog(t, h.t0, 0.4, ease.back)); }));
  after.push(bandGuard(camera, [hey, nextB], 0.2));

  // punches on punchlines and numbers
  dir.punch([T0(2), T0(4), t12, t36, t4, tBreach, T0(11), tBurst, t1843, tMil, t1869, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  frames.forEach((f, k) => k % 3 === 0 && sfx.push({ t: T0(4) + 0.4 + k * 0.07, type: 'thud' }));
  sfx.push({ t: tBreach, type: 'thud' }, { t: tBurst, type: 'thud' }, { t: T0(15) + 0.2, type: 'thud' }, { t: tIn, type: 'ding' }, { t: T0(14) + D(14) * 0.42, type: 'pop' }, { t: T0(21) + 0.4, type: 'pop' }, { t: T0(17) + D(17) * 0.9, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`thames-tunnel: ${pierX.length} piers, focus cell z=${fz.toFixed(2)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Baths of Caracalla — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import * as L from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const wordT = (re, after = 0, fb = null) => { const w = Wd.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const D2R = Math.PI / 180;
  const solids = [];                       // meshes the camera must never enter (AABB check)
  const solid = m => { solids.push(m); return m; };
  const staticBoxes = [];                  // static AABBs (instanced city, aqueduct piers)
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const dbl = m => { m.side = THREE.DoubleSide; return m; };
  const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };

  // ---------------- ground (with a hole for the service-tunnel pit) ----------------
  const GC = P.ground;
  const gplane = (x0, z0, x1, z1, y = 0, c = GC) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  gplane(-1500, -1500, 1500, 10); gplane(-1500, 80, 1500, 1500); gplane(-1500, 10, -52, 80); gplane(52, 10, 1500, 80);
  gplane(-52, 10, 52, 30);                                   // top of the earth over the tunnel

  // ---------------- Rome around the site ----------------
  const inEncl = (x, z) => x > -185 && x < 185 && z > -255 && z < 108;
  const filler = L.romeBlocks(scene, kit, rng, {
    x0: -520, z0: -560, x1: 520, z1: 460, cell: 26, seed: 21,
    skip: (x, z) => inEncl(x, z) || (x > 10 && x < 340 && z > 98 && z < 162) || (z > 40 && z < 112 && x < -170) || Math.abs(x + 260) < 18,
  });
  filler.userData.list?.forEach(o => { const b = new THREE.Box3(); b.setFromCenterAndSize(new THREE.Vector3(...o.p), new THREE.Vector3(...o.s).addScalar(1)); staticBoxes.push(b); });

  // the street of the hook (crowd heading to the baths)
  const street = new THREE.Group(); scene.add(street);
  const rS = rng(9), awn = [0xc8423a, 0x3f7fb8, 0xe0a83a, 0x5f9e6e, 0xe8e0d0];
  const ochres = [0xe7c08e, 0xdca77a, 0xf0d6a8, 0xd9906a, 0xeab98a, 0xf3e2c0];
  for (const side of [-1, 1]) {
    let x = 20;
    while (x < 330) {
      const w = 9 + rS() * 7, h = 9 + rS() * 9, d = 11, zf = 130 + side * 9, zc = zf + side * d / 2;
      const b = solid(kit.box(street, [w - 0.6, h, d], ochres[Math.floor(rS() * ochres.length)], [x + w / 2, 0, zc]));
      kit.box(street, [w - 0.4, 2.2, 0.3], 0xb8573a, [x + w / 2, h, zc]).scale.set(1, 1, d / 0.3 + 2);
      kit.box(street, [w - 2, 0.25, 2.6], awn[Math.floor(rS() * awn.length)], [x + w / 2, 3.4, zf - side * 1.3]);
      kit.box(street, [1.8, 2.6, 0.3], 0x4a3226, [x + w / 2, 0, zf - side * 0.1]);
      for (let f = 5.5; f < h - 1.5; f += 3.2) for (let k = 0; k < 3; k++) kit.box(street, [1.1, 1.4, 0.3], 0x5b3c2c, [x + 2 + k * (w - 4) / 2, f, zf - side * 0.1]);
      // goods outside shops
      if (rS() < 0.6) kit.box(street, [1.2, 0.9, 1.2], 0xa8743e, [x + 1.6, 0, zf - side * 2.2]);
      if (rS() < 0.5) kit.box(street, [0.9, 1.2, 0.9], 0xd9b36a, [x + w - 1.8, 0, zf - side * 2.0]);
      x += w;
    }
  }
  kit.box(street, [320, 0.08, 18], 0xcbbba0, [175, 0, 130]);    // paving
  const streetPeople = [];
  for (let n = 0; n < 110; n++) {
    const p = kit.person(street, [0, 0, 0], 0.95 + rS() * 0.15);
    streetPeople.push({ p, x0: 30 + rS() * 290, z: 123 + rS() * 14, v: 1.3 + rS() * 1.1, ph: rS() * 6 });
  }
  const streetCarts = [0, 1, 2].map(n => { const c = L.oxCart(kit, street); c.rotation.y = Math.PI; return { c, x0: 60 + n * 95, z: n % 2 ? 126 : 134 }; });

  // ---------------- the caldarium (round hot room) at the origin ----------------
  const R = 17, HW = 18, RW = R + 3.2, LIFT = 2.1;
  const cald = new THREE.Group(); scene.add(cald);
  const wallMat = dbl(kit.mat(0xc98a62, { unique: true }));
  const veneerMat = dbl(kit.mat(0xefe7da, { unique: true, transparent: true }));
  const backWall = shade(new THREE.Mesh(L.sectorGeo(R + 1.2, RW, 90 * D2R, 270 * D2R, 0, HW, 40), wallMat)); cald.add(backWall);
  const veneer = shade(new THREE.Mesh(L.sectorGeo(R, R + 0.4, 90 * D2R, 270 * D2R, 0, HW, 40), veneerMat)); cald.add(veneer);
  // tubuli: stacked hollow terracotta tiles between veneer and structure
  const tubList = [];
  for (let b = 93; b <= 267; b += 4.5) for (let y = 0.5; y < HW - 0.6; y += 1.0)
    tubList.push({ p: [(R + 0.8) * Math.sin(b * D2R), y + 0.42, (R + 0.8) * Math.cos(b * D2R)], s: [0.7, 0.84, 0.62], r: b * D2R });
  L.instBoxes(cald, kit.mat(0xc9643c), tubList, false);
  // windows on the outer face (back half now, front half at the reveal)
  const frontG = new THREE.Group(); cald.add(frontG); frontG.visible = false;
  for (let b = -165; b <= 165; b += 30) {
    const back = Math.abs(b) > 90, g = back ? cald : frontG;
    const w = kit.box(g, [3.4, 6, 0.5], 0x3b3430, [(RW + 0.1) * Math.sin(b * D2R), 8.5, (RW + 0.1) * Math.cos(b * D2R)]); w.rotation.y = b * D2R;
  }
  shade(frontG.add(new THREE.Mesh(L.sectorGeo(R, RW, -90 * D2R, 90 * D2R, 0, HW, 40), wallMat)) && frontG.children[frontG.children.length - 1]);
  // floor (lifts onto pilae)
  const fl = new THREE.Group(); cald.add(fl);
  const floorMat = dbl(kit.mat(0xe9dcc6, { unique: true, emissive: 0xff5a14, emissiveIntensity: 0 }));
  const backFloor = shade(new THREE.Mesh(L.sectorGeo(0, R + 0.4, 50 * D2R, 310 * D2R, 0, 0.5, 40), floorMat)); fl.add(backFloor);
  const wedge = shade(new THREE.Mesh(L.sectorGeo(0, R + 0.4, -50 * D2R, 50 * D2R, 0, 0.5, 16), floorMat)); fl.add(wedge);
  // mosaic ring for detail
  const mosaic = new THREE.Mesh(new THREE.RingGeometry(5, 6.2, 40), dbl(kit.mat(0x4f7fa6))); mosaic.rotation.x = -Math.PI / 2; mosaic.position.y = 0.52; fl.add(mosaic);
  const pilList = [];
  for (let x = -R; x <= R; x += 1.6) for (let z = -R; z <= R; z += 1.6) if (Math.hypot(x, z) < R - 0.5) pilList.push({ x, z });
  const pilae = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 1, 0.75), kit.mat(0xb5603c), pilList.length); pilae.castShadow = true; pilae.receiveShadow = true; cald.add(pilae);
  const _d = new THREE.Object3D();
  const setPilae = k => { pilList.forEach((p, i) => { _d.position.set(p.x, LIFT * k / 2, p.z); _d.scale.set(1, Math.max(1e-3, LIFT * k), 1); _d.updateMatrix(); pilae.setMatrixAt(i, _d.matrix); }); pilae.instanceMatrix.needsUpdate = true; pilae.visible = k > 0.002; };
  setPilae(0);
  // three tubs with a fire under each (the naive version)
  const tubs = [];
  [[135, 0x6fb3d2], [180, 0x5aa6cc], [225, 0x8cc6de]].forEach(([b, wc], n) => {
    const g = new THREE.Group(); g.position.set(10 * Math.sin(b * D2R), 0.5, 10 * Math.cos(b * D2R)); fl.add(g);
    const legs = []; for (const [lx, lz] of [[1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]]) legs.push(kit.box(g, [0.45, 1.4, 0.45], 0x8a8278, [lx, 0, lz]));
    const basin = new THREE.Group(); basin.position.y = 1.4; g.add(basin);
    kit.box(basin, [4.6, 1.3, 4.6], 0xd8cfc0, [0, 0, 0]);
    const water = kit.box(basin, [4.0, 1.0, 4.0], 0, [0, 0.4, 0], { material: kit.mat(wc, { roughness: 0.3, unique: true }) });
    const bathers = [kit.person(basin, [-0.9, 0.2, 0.5], 0.9), kit.person(basin, [0.9, 0.2, -0.4], 0.9)];
    const f = L.fire(kit, g, [0, 0, 0], 1.1);
    tubs.push({ g, legs, basin, water, bathers, f });
  });
  // bathers walking around the back of the hall
  const hallPeople = [];
  for (let n = 0; n < 14; n++) hallPeople.push({ p: kit.person(fl, [0, 0.5, 0]), a0: (110 + n * 11) * D2R, r: 14.6, v: (n % 2 ? 1 : -1) * 0.05 });
  // smoke from the indoor fires
  const smokeMat = kit.mat(0xa8a49e, { unique: true, transparent: true, opacity: 0.8 });
  smokeMat.depthWrite = false;
  const smoke = [];
  const rSm = rng(13);
  for (let n = 0; n < 54; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), smokeMat); cald.add(m); m.visible = false; smoke.push({ m, tub: n % 3, ph: rSm(), dx: (rSm() - 0.5) * 6, dz: (rSm() - 0.5) * 6 }); }
  const coughs = [kit.bubble(scene, '*cough*', [0, 0, 0], 1.6), kit.bubble(scene, '*cough*', [0, 0, 0], 1.6)];
  coughs.forEach(b => (b.visible = false));

  // furnace outside the wall + extra furnaces
  const furnaces = [];
  const mkFurnace = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    solid(kit.box(g, [6, 4.6, 7], 0xa9643f, [0, 0, 0]));
    kit.box(g, [1.6, 4, 1.6], 0x8f5436, [-1.5, 4.6, -1.5]);
    kit.box(g, [2.6, 2.1, 0.3], 0x231a16, [0, 0.2, 3.45]);
    const f = L.fire(kit, g, [0, 0.1, 3.7], 1.0);
    furnaces.push({ g, f }); return g;
  };
  const FX = R + 7, FZ = -6;
  mkFurnace(FX, FZ);
  for (let k = 0; k < 5; k++) mkFurnace(32 + k * 8, -16, 0.8);
  furnaces.forEach(f => (f.g.visible = false));
  const woodMain = L.logPile(kit, scene, [FX + 1, 0, 1.2], 28, 3); woodMain.visible = false;

  // hot air particles: furnace -> under the floor -> up the wall flues
  const NH = 320, heatMat = kit.mat(0xff8a2a, { unique: true, emissive: 0xff5a10, emissiveIntensity: 1.8 });
  const heat = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 8, 6), heatMat, NH); heat.frustumCulled = false; scene.add(heat);
  const hR = rng(41), hp = [];
  for (let i = 0; i < NH; i++) {
    const a = hR() * Math.PI * 2, rr = Math.sqrt(hR()) * (R - 1.5), bw = (96 + hR() * 168) * D2R, rw = R + 0.8;
    hp.push({ pts: [[FX, 1.2, FZ], [R - 1, 1.0, FZ], [rr * Math.sin(a), 0.5 + hR() * 1.1, rr * Math.cos(a)], [rw * Math.sin(bw), 1.0, rw * Math.cos(bw)], [rw * Math.sin(bw), HW - 0.6, rw * Math.cos(bw)], [rw * Math.sin(bw), HW + 3, rw * Math.cos(bw)]], ph: hR(), sp: 0.15 + hR() * 0.06 });
  }
  const SEG = [0, 0.1, 0.45, 0.55, 0.93, 1];
  const setHeat = (t, k) => {
    heat.visible = k > 0.01; if (!heat.visible) return;
    hp.forEach((h, i) => {
      const u = ((h.ph + t * h.sp) % 1 + 1) % 1; let s = 0; while (s < 4 && u > SEG[s + 1]) s++;
      const f = (u - SEG[s]) / (SEG[s + 1] - SEG[s]), A = h.pts[s], B = h.pts[s + 1];
      _d.position.set(lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f));
      _d.scale.setScalar(k * (s === 4 ? 1 - f : 1) * (0.8 + 0.4 * Math.sin(i + t * 6))); _d.rotation.set(0, 0, 0); _d.updateMatrix(); heat.setMatrixAt(i, _d.matrix);
    });
    heat.instanceMatrix.needsUpdate = true;
  };
  // dome halves
  const domeMat = dbl(kit.mat(0xe7d9c2, { unique: true }));
  const mkDome = (phi0) => {
    const g = new THREE.Group(); g.position.y = HW; cald.add(g);
    g.add(shade(new THREE.Mesh(new THREE.SphereGeometry(RW, 44, 16, phi0, Math.PI, 0, Math.PI / 2), domeMat)));
    g.add(shade(new THREE.Mesh(new THREE.SphereGeometry(R + 0.4, 44, 16, phi0, Math.PI, 0, Math.PI / 2), domeMat)));
    return g;
  };
  const domeB = mkDome(Math.PI), domeF = mkDome(0);
  const rim = shade(new THREE.Mesh(new THREE.TorusGeometry(R + 1.8, 1.6, 8, 44, Math.PI), kit.mat(0xd4c4aa))); domeB.add(rim);
  // coffers on the inner dome (rings)
  for (let k = 1; k < 5; k++) { const th = k * 0.3, rr = (R + 0.3) * Math.sin(th); const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.25, 4, 36, Math.PI), kit.mat(0xcbb898)); ring.rotation.x = -Math.PI / 2; ring.position.y = (R + 0.3) * Math.cos(th); domeB.add(ring); }
  domeF.parent.remove(domeF); frontG.add(domeF);
  domeB.visible = false;

  // ---------------- service tunnel pit (section through the ground in front of the caldarium) ----------------
  const EARTH = 0x9a6b47, BRICK = 0xb8714c;
  const pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [104, 2.98, 20], EARTH, [0, -3, 20]);
  kit.box(pit, [104, 3, 20], EARTH, [0, -12, 20]);
  kit.box(pit, [104, 6, 8], EARTH, [0, -9, 14]);
  for (const x of [-51, 51]) solid(kit.box(pit, [2, 11.98, 70], EARTH, [x, -12, 45]));
  solid(kit.box(pit, [104, 11.98, 2], EARTH, [0, -12, 81]));
  kit.box(pit, [100, 0.5, 52], 0x8d6a4c, [0, -10.5, 55]);
  kit.box(pit, [100, 6, 0.3], BRICK, [0, -9, 18.15]);
  kit.box(pit, [100, 0.3, 12], 0xa86a48, [0, -3.3, 24]);
  kit.box(pit, [100, 0.25, 12], 0x6d6a66, [0, -9, 24]);
  for (let x = -48; x <= 48; x += 8) kit.box(pit, [0.9, 6, 0.6], 0xa05e3e, [x, -9, 29.6]);   // section ribs
  for (let y = -11.4; y < -9.2; y += 0.8) kit.box(pit, [104.2, 0.12, 0.1], 0x7e5638, [0, y, 30.02]);
  for (let y = -2.4; y < -0.2; y += 0.7) kit.box(pit, [104.2, 0.12, 0.1], 0x7e5638, [0, y, 30.02]);
  const lid = kit.box(scene, [104, 0.6, 50], GC, [0, -0.6, 55]); lid.castShadow = false;
  const lidY0 = lid.position.y;
  const tun = new THREE.Group(); scene.add(tun);
  const tunnelCarts = [0, 1, 2, 3].map(n => { const c = L.oxCart(kit, tun); c.position.y = -8.75; c.rotation.y = n % 2 ? Math.PI : 0; return { c, x0: -40 + n * 23, z: n % 2 ? 21.5 : 26.5, v: n % 2 ? -6 : 6 }; });
  const tunnelFires = [], stokers = [], tunWorkers = [];
  for (let k = 0; k < 6; k++) {
    const x = -40 + k * 16;
    kit.box(tun, [3.2, 2.8, 0.3], 0x1c1412, [x, -8.75, 18.35]);
    tunnelFires.push(L.fire(kit, tun, [x, -8.75, 18.7], 1.0));
    L.logPile(kit, tun, [x + 3.6, -8.75, 19.6], 15, k);
    const s = kit.person(tun, [x - 2.2, -8.75, 20.4]); stokers.push(s);
    const lamp = kit.box(tun, [0.4, 0.5, 0.3], 0xffc45a, [x + 8, -5.2, 18.4], { emissive: 0xffa020, emissiveIntensity: 1.2 }); lamp.castShadow = false;
  }
  for (let n = 0; n < 10; n++) {
    const g = new THREE.Group(); tun.add(g); kit.person(g, [0, 0, 0]); kit.box(g, [0.3, 0.3, 1.8], 0x8a5a36, [0, 1.75, 0]);
    tunWorkers.push({ g, x0: -45 + n * 9.7, z: n % 2 ? 24 : 28.5, v: (n % 3 ? 1 : -1) * 1.6 });
  }
  const topWalkers = [];
  for (let n = 0; n < 12; n++) topWalkers.push({ p: kit.person(scene, [0, 0, 0]), x0: -46 + n * 8, z: 22 + (n % 3) * 2.6, v: n % 2 ? 1.2 : -1.0 });
  tun.visible = false;

  // ---------------- surface clutter (carts jam the plaza) ----------------
  const clutter = new THREE.Group(); scene.add(clutter); clutter.visible = false;
  const jamCarts = [[28, 8, 0.4], [36, 16, -0.3], [46, 9, 0.2], [30, 24, -0.9], [42, 25, 0.6], [52, 18, 1.2]].map(([x, z, r]) => { const c = L.oxCart(kit, clutter); c.position.set(x, 0, z); c.rotation.y = r; return { c, x, z, r }; });
  const piles = [L.logPile(kit, clutter, [30, 0, 15], 28, 5), L.logPile(kit, clutter, [44, 0, 3], 28, 6), L.logPile(kit, clutter, [38, 0, 22], 28, 7)];
  const jamPeople = []; for (let n = 0; n < 10; n++) jamPeople.push(kit.person(clutter, [24 + (n * 37) % 30, 0, 4 + (n * 23) % 24]));
  const moveB = kit.bubble(scene, 'Move it!', [0, 0, 0], 1.8); moveB.visible = false;

  // ---------------- water: aqueduct branch + cisterns ----------------
  const AQX = -260, AQZ = 70, CX0 = -117, CX1 = -63, CZ0 = 62, CZ1 = 78;
  const aq = new THREE.Group(); scene.add(aq);
  const stone = 0xd6c3a2;
  {
    const piers = [], chans = [], arcs = [];
    for (let z = -320; z <= 440; z += 8) {
      piers.push({ p: [AQX, 7, z], s: [2.4, 14, 3.2] }); chans.push({ p: [AQX, 15.1, z + 4], s: [3.6, 2.2, 8] });
      const b = new THREE.Box3(); b.setFromCenterAndSize(new THREE.Vector3(AQX, 8, z + 4), new THREE.Vector3(4.6, 17, 9)); staticBoxes.push(b);
    }
    L.instBoxes(aq, kit.mat(stone), piers); L.instBoxes(aq, kit.mat(stone), chans);
    const arcGeo = new THREE.TorusGeometry(2.8, 0.6, 6, 10, Math.PI); arcGeo.rotateY(Math.PI / 2);
    const am = new THREE.InstancedMesh(arcGeo, kit.mat(0xcab593), 96); let i = 0;
    for (let z = -320; z <= 440 && i < 96; z += 8) { _d.position.set(AQX, 10.6, z + 4); _d.scale.set(1, 1, 1); _d.updateMatrix(); am.setMatrixAt(i++, _d.matrix); }
    am.count = i; aq.add(am);
    const wm = kit.box(aq, [2.6, 0.3, 760], 0, [AQX, 16.0, 60], { material: kit.mat(P.water, { roughness: 0.3 }) });
  }
  solid(kit.box(aq, [7, 19, 7], 0xcdb895, [AQX, 0, AQZ]));                     // junction tower
  const branch = [];
  const arcGeoB = new THREE.TorusGeometry(2.8, 0.6, 6, 10, Math.PI);
  for (let k = 1; k <= 17; k++) {
    const x = AQX + k * 8;
    const pier = solid(kit.box(aq, [2.4, 14, 3.2], stone, [x, 0, AQZ]));
    const ch = kit.box(aq, [8, 2.2, 3.6], stone, [x - 4, 14, AQZ]);
    const arc = shade(new THREE.Mesh(arcGeoB, kit.mat(0xcab593))); arc.position.set(x - 4, 10.6, AQZ); aq.add(arc);
    branch.push({ pier, ch, arc, k });
  }
  const drop = solid(kit.box(aq, [2.6, 16, 3.6], stone, [CX0 - 1.4, 0, AQZ]));
  const bWater = kit.box(aq, [1, 0.32, 2.6], 0, [0, 16.05, AQZ], { material: kit.mat(0x5fb0dc, { roughness: 0.25, emissive: 0x1a5a8a, emissiveIntensity: 0.25 }) });
  const ripples = []; for (let n = 0; n < 30; n++) { const m = kit.box(aq, [1.4, 0.1, 2.2], 0xd8f0fb, [0, 16.38, AQZ]); m.castShadow = false; ripples.push(m); }
  const mainRipples = []; for (let n = 0; n < 50; n++) { const m = kit.box(aq, [2.2, 0.1, 1.4], 0xd8f0fb, [AQX, 16.33, 0]); m.castShadow = false; mainRipples.push(m); }
  // cisterns: 9 x 2 chambers, front wall cut away
  const cis = new THREE.Group(); scene.add(cis);
  const CC = 0xd9cdb6;
  kit.box(cis, [56, 0.6, 18], 0xbfb39c, [-90, 0, 70]);
  solid(kit.box(cis, [56, 8, 1.2], CC, [-90, 0, CZ0 - 0.6]));
  for (const x of [CX0 - 0.6, CX1 + 0.6]) solid(kit.box(cis, [1.2, 8, 18], CC, [x, 0, 70]));
  kit.box(cis, [54, 8, 0.8], CC, [-90, 0, 70]);
  for (let k = 1; k < 9; k++) kit.box(cis, [0.8, 8, 16], CC, [CX0 + k * 6, 0, 70]);
  kit.box(cis, [56, 1.6, 0.8], CC, [-90, 0, CZ1 + 0.4]);
  // back row keeps its vaults (section shows the front row open)
  for (let k = 0; k < 9; k++) { const v = shade(new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 8, 14, 1, false, Math.PI / 2, Math.PI), dbl(kit.mat(0xcfc2a8)))); v.rotation.x = Math.PI / 2; v.position.set(CX0 + 3 + k * 6, 8, 66); cis.add(v); }
  const cWater = [];
  for (let col = 0; col < 9; col++) for (let row = 0; row < 2; row++) {
    const m = kit.box(cis, [5.2, 1, 7.2], 0, [CX0 + 3 + col * 6, 0.6, row ? 74 : 66], { material: kit.mat(P.water, { roughness: 0.3 }) }); m.castShadow = false;
    cWater.push({ m, k: col * 2 + row });
  }
  const cisCount = L.dynLabel(scene, 2.6, '18 CISTERNS'); cisCount.position.set(-90, 15, 72); cisCount.visible = false;

  // queue of thirsty bathers (S8)
  const queue = [];
  for (let n = 0; n < 26; n++) queue.push({ p: kit.person(scene, [0, 0, 0]), ph: n / 26 });
  const emptyB = kit.bubble(scene, 'Empty?!', [0, 0, 0], 3.0); emptyB.visible = false;

  // ---------------- the full complex (rises in S14, vaults in S15) ----------------
  const cx = new THREE.Group(); scene.add(cx); cx.visible = false;
  const growers = [], vaults = [];
  const BR = 0xcf9a72, BR2 = 0xc48a62;
  const cbox = (w, h, d, x, z, c = BR, y = 0) => { const m = solid(kit.box(cx, [w, h, d], c, [x, y, z])); growers.push({ m, d: Math.hypot(x, z + 10) }); return m; };
  cbox(90, 22, 14, -69, -19); cbox(90, 22, 14, 69, -19);
  cbox(82, 22, 14, -73, -121); cbox(82, 22, 14, 73, -121);
  cbox(14, 22, 88, -107, -70); cbox(14, 22, 88, 107, -70);
  cbox(60, 30, 24, 0, -70, BR2);
  cbox(28, 24, 20, -44, -70); cbox(28, 24, 20, 44, -70);
  cbox(24, 24, 30, 0, -41, BR2);
  cbox(16, 18, 8, 0, -22, BR2);
  cbox(64, 26, 8, 0, -86);
  cbox(8, 22, 24, -36, -102); cbox(8, 22, 24, 36, -102);
  cbox(60, 18, 18, -70, -105); cbox(60, 18, 18, 70, -105);
  cbox(50, 20, 26, -37, -43); cbox(50, 20, 26, 37, -43);
  // natatio (open-air pool) with a colonnade on the north side
  kit.box(cx, [64, 0.5, 26], 0xd9d0c0, [0, 0, -102]);
  const nat = kit.box(cx, [60, 0.3, 22], 0, [0, 0.5, -102], { material: kit.mat(0x5fb0d6, { roughness: 0.25 }) }); nat.castShadow = false;
  const cols = [];
  for (let x = -30; x <= 30; x += 4) cols.push({ p: [x, 7, -126], s: [1.3, 14, 1.3] });
  // palaestra colonnades
  for (const sx of [-1, 1]) {
    kit.box(cx, [36, 0.2, 80], 0xeadfc6, [sx * 80, 0, -70]);
    for (let z = -108; z <= -32; z += 5) cols.push({ p: [sx * 63, 4.5, z], s: [1, 9, 1] }, { p: [sx * 97, 4.5, z], s: [1, 9, 1] });
    for (let x = 64; x <= 96; x += 5) cols.push({ p: [sx * x, 4.5, -109], s: [1, 9, 1] }, { p: [sx * x, 4.5, -31], s: [1, 9, 1] });
  }
  const colMesh = L.instBoxes(cx, kit.mat(0xf0e8d8), cols); growers.push({ m: colMesh, d: 60 });
  growers.push({ m: kit.box(cx, [66, 2, 3], 0xe8dcc8, [0, 14, -126]), d: 110 });
  // windows (dark recesses) on outer faces
  const win = [];
  for (let x = -110; x <= 110; x += 7) { if (Math.abs(x) > 26) win.push({ p: [x, 8, -11.8], s: [3, 4.5, 0.3] }, { p: [x, 16, -11.8], s: [3, 3.5, 0.3] }); if (Math.abs(x) > 34) win.push({ p: [x, 8, -128.2], s: [3, 4.5, 0.3] }, { p: [x, 16, -128.2], s: [3, 3.5, 0.3] }); }
  for (let z = -122; z <= -18; z += 7) for (const sx of [-1, 1]) win.push({ p: [sx * 114.2, 8, z], s: [0.3, 4.5, 3] }, { p: [sx * 114.2, 16, z], s: [0.3, 3.5, 3] });
  for (let x = -28; x <= 28; x += 7) win.push({ p: [x, 9, -90.2], s: [3, 4.5, 0.3] }, { p: [x, 17, -90.2], s: [3, 3.5, 0.3] });
  for (let x = -26; x <= 26; x += 8) win.push({ p: [x, 22, -57.8], s: [5, 9, 0.3] }, { p: [x, 22, -82.2], s: [5, 9, 0.3] });
  const winMesh = L.instBoxes(cx, kit.mat(0x3b3430), win, false); growers.push({ m: winMesh, d: 30 });
  // vaults (concrete) that drop into place
  const vaultMat = dbl(kit.mat(0xebe1cf, { unique: true }));
  const mkVault = (geoFn, x, y, z, order) => { const g = new THREE.Group(); g.position.set(x, y, z); cx.add(g); const m = shade(new THREE.Mesh(geoFn(), vaultMat)); g.add(m); vaults.push({ g, y, order }); return g; };
  const cylX = (r, len) => () => { const g = new THREE.CylinderGeometry(r, r, len, 24, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); return g; };
  const cylZ = (r, len) => () => { const g = new THREE.CylinderGeometry(r, r, len, 24, 1, false, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); return g; };
  [-20, 0, 20].forEach((x, n) => { const g = mkVault(cylX(12, 20), x, 30, -70, n); g.add(shade(new THREE.Mesh(cylZ(10, 24)(), vaultMat))); });
  mkVault(cylX(10, 28), -44, 24, -70, 3); mkVault(cylX(10, 28), 44, 24, -70, 4);
  mkVault(() => new THREE.SphereGeometry(11, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 24, -41, 5);
  mkVault(cylX(7, 90), -69, 22, -19, 6); mkVault(cylX(7, 90), 69, 22, -19, 6);
  mkVault(cylX(7, 82), -73, 22, -121, 7); mkVault(cylX(7, 82), 73, 22, -121, 7);
  mkVault(cylZ(7, 88), -107, 22, -70, 8); mkVault(cylZ(7, 88), 107, 22, -70, 8);
  const lblVault = kit.label(scene, 'CONCRETE VAULTS', [0, 50, -70], 5); lblVault.visible = false;
  // natatio crowd (S19)
  const swimmers = [], rSw = rng(77);
  for (let n = 0; n < 260; n++) { const x = -26 + rSw() * 52; swimmers.push({ p: kit.person(cx, [x, -0.45, -112 + rSw() * 20], 0.95), ph: rSw() * 6, x }); }
  swimmers.forEach(s => (s.p.visible = false));

  // ---------------- enclosure + gardens (S16) ----------------
  const encl = new THREE.Group(); scene.add(encl); encl.visible = false;
  const ew = [];
  ew.push(solid(kit.box(encl, [334, 9, 4], 0xd8b48a, [0, 0, 95])), solid(kit.box(encl, [334, 9, 4], 0xd8b48a, [0, 0, -235])));
  ew.push(solid(kit.box(encl, [4, 9, 330], 0xd8b48a, [-165, 0, -70])), solid(kit.box(encl, [4, 9, 330], 0xd8b48a, [165, 0, -70])));
  for (const [x0, z0, x1, z1] of [[-162, -232, -122, 92], [122, -232, 162, 92], [-122, -232, 122, -134]]) kit.plane(encl, [x1 - x0, z1 - z0], P.grass, [(x0 + x1) / 2, 0.05, (z0 + z1) / 2]);
  const gTrees = [], rT = rng(31);
  for (let n = 0; n < 400 && gTrees.length < 130; n++) {
    const x = -160 + rT() * 320, z = -230 + rT() * 320;
    if (x > -120 && x < 120 && z > -134 && z < 92) continue;
    if (Math.abs(z - 70) < 9 && x < -110) continue;
    gTrees.push(kit.tree(encl, [x, 0, z], 1.4 + rT() * 0.8));
  }
  const yearLbl = L.dynLabel(scene, 3, 'AD 212'); yearLbl.visible = false;
  const haLbl = kit.label(scene, '25 HECTARES', [0, 0, 0], 3); haLbl.visible = false;

  // ---------------- labels ----------------
  const lbl8k = kit.label(scene, '8,000 A DAY', [0, 0, 0], 3); lbl8k.visible = false;
  const lblPilae = kit.label(scene, 'PILAE', [1, 4.6, 14], 1.4); lblPilae.visible = false;
  const lblTub = kit.label(scene, 'TUBULI', [-7, 16, -11], 2.8); lblTub.visible = false;
  const lblHypo = kit.label(scene, 'HYPOCAUST', [0, 6, 14], 3.2); lblHypo.visible = false;
  const lblAq = kit.label(scene, 'OWN AQUEDUCT', [-196, 25, 70], 3.2); lblAq.visible = false;
  const lbl50 = kit.label(scene, '50 FURNACES', [40, 11, 8], 2.6); lbl50.visible = false;
  const lblTun = kit.label(scene, 'SERVICE TUNNELS', [0, 4.5, 30], 2.2); lblTun.visible = false;
  const lbl1600 = L.dynLabel(scene, 3, '1,600 AT ONCE'); lbl1600.visible = false;
  const title = kit.label(scene, 'BATHS OF CARACALLA', [0, 0, 0], 4); title.visible = false;
  const sub = kit.label(scene, 'Rome · AD 216', [0, 0, 0], 4, { weight: 700 }); sub.visible = false;
  const hotB = kit.bubble(scene, 'HOT! HOT! HOT!', [0, 0, 0], 1.9); hotB.visible = false; hotB.center.set(0.4, 0);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.5); nextB.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const legMat = kit.mat(0xe0705a);
  const steam = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), kit.mat(0xffffff, { transparent: true, opacity: 0.6 })); m.visible = false; scene.add(m); steam.push(m); }

  const GA = [-40, 58, -20], GB = [10, 58, -60], GO = [2.5, 2.3, 7.3];   // final flight path + camera offset
  // ---------------- word times ----------------
  const tY212 = wordT(/212/, T0(16), T0(16) + 1.2), tY216 = wordT(/216/, T0(16), T0(16) + 3.2), tHa = wordT(/^25/, T0(16), T0(16) + 4);
  const t1600 = wordT(/^1(,?600)?[.,]?$/, T0(19) + 0.3, T0(19) + 1.3), t18 = wordT(/^18/, T0(10), T0(10) + 0.6), t50 = wordT(/^50/, T0(11), T0(11) + 0.4);
  const t8k = wordT(/^8/, 0, 1.2);

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    // hook street
    street.visible = t < T0(1) || t >= T0(16);
    streetPeople.forEach(s => { const x = 30 + ((((s.x0 - 30) - s.v * t) % 290) + 290) % 290; s.p.position.set(x, Math.abs(Math.sin(t * 8 + s.ph)) * 0.12, s.z); });
    streetCarts.forEach(s => { s.c.position.set(30 + ((((s.x0 - 30) - 2.2 * t) % 290) + 290) % 290, 0, s.z); s.c.userData.roll(t); });
    lbl8k.visible = t >= (t8k ?? 0.8) - 0.1 && t < T0(1); if (lbl8k.visible) lbl8k.userData.popK = prog(t, (t8k ?? 0.8) - 0.1, 0.45, ease.back);

    // --- caldarium: naive hall (S1-S3) ---
    const calOn = t >= T0(1);
    cald.visible = calOn;
    const fixK = prog(t, T0(4) + 0.1, 0.4);              // fires out
    const liftK = prog(t, T0(5) + 0.2, 1.6, ease.inOut);  // floor lifts, pilae grow
    fl.position.y = LIFT * liftK; setPilae(liftK);
    wedge.visible = !(t >= T0(5) + 1.0 && t < T0(14));
    tubs.forEach((tb, n) => {
      tb.f.userData.flick(t + n, t < T0(4) ? 1 : 1 - fixK);
      const legK = prog(t, T0(5) + 0.2, 1.0);
      tb.legs.forEach(l => { l.scale.y = Math.max(0.01, 1 - legK); l.visible = legK < 0.99; });
      tb.basin.position.y = 1.4 * (1 - legK);
      // water: drains in S8, refills from S10
      const wl = t < T0(8) ? 1 : t < T0(10) ? 1 - 0.9 * prog(t, T0(8) + 0.4, 1.6) : 0.1 + 0.9 * prog(t, T0(10) + 0.5, 2.0);
      tb.water.scale.y = Math.max(0.02, wl); tb.water.position.y = 0.4 - 0.5 * (1 - wl);
      tb.bathers.forEach((b, k) => { b.visible = wl > 0.5 || t < T0(8); b.position.y = 0.2 + Math.sin(t * 3 + n + k) * 0.08; });
    });
    hallPeople.forEach((h, n) => { const a = Math.PI + 1.15 * Math.sin(t * 0.22 * (n % 2 ? 1 : -1) + h.a0 * 3); h.p.position.set(h.r * Math.sin(a), 0.5 + Math.abs(Math.sin(t * 7 + n)) * 0.08, h.r * Math.cos(a)); });
    // smoke
    const smokeAmt = t < T0(1) ? 0 : t < T0(2) ? 0.25 : t < T0(4) ? 1 : 1 - prog(t, T0(4), 0.6);
    smokeMat.opacity = 0.8 * Math.min(1, smokeAmt * 1.5);
    smoke.forEach((s, n) => {
      const on = smokeAmt > 0.02 && n / smoke.length < Math.max(0.2, smokeAmt);
      s.m.visible = on; if (!on) return;
      const u = (s.ph + t * 0.28) % 1, tb = tubs[s.tub].g.position;
      s.m.position.set(tb.x + s.dx * u, 1.5 + u * (HW - 2), tb.z + s.dz * u * 0.6 + u * 2); s.m.scale.setScalar(0.6 + u * 2.6);
    });
    coughs.forEach((b, n) => { const tb = tubs[n === 0 ? 0 : 2].basin; const wp = new THREE.Vector3(); tb.getWorldPosition(wp); b.position.set(wp.x + (n ? -1.5 : 1.0), wp.y + 3.4 + n * 1.2, wp.z + 1); vis(b, t, T0(3) + 0.5 + n * 0.9, T0(4)); if (b.visible) pop(b, t, T0(3) + 0.5 + n * 0.9); });

    // furnaces + heat (S5-S7, S17-S18)
    furnaces.forEach((f, n) => { f.g.visible = n === 0 ? t >= T0(5) + 0.4 : (t >= T0(11) && t < T0(12) + 0.6) || t >= T0(14); if (f.g.visible) { const k = n === 0 ? prog(t, T0(5) + 0.4, 0.5, ease.back) : 1; f.g.scale.setScalar((n ? 0.8 : 1) * Math.max(0.01, k)); f.f.userData.flick(t + n * 0.7, 1); } });
    woodMain.visible = t >= T0(5) + 0.6; woodMain.userData.setFill(t < T0(11) ? 1 : 1 - 0.8 * prog(t, T0(11), D(11)));
    const heatK = (t >= T0(6) && t < T0(8)) ? prog(t, T0(6), 0.4) : (t >= T0(17) && t < T0(19)) ? 1 : 0;
    setHeat(t - T0(6) + 3, heatK);
    floorMat.emissiveIntensity = t >= T0(6) && t < T0(8) ? 0.22 * prog(t, T0(6) + 0.6, 1.2) : t >= T0(17) && t < T0(19) ? 0.2 + 0.3 * prog(t, T0(17) + 1.1, 0.4) * (0.75 + 0.25 * Math.sin(t * 9)) : 0;
    veneerMat.opacity = 1 - 0.85 * ((t >= T0(6) && t < T0(8)) ? prog(t, T0(6) + 1.6, 0.8) : (t >= T0(17) && t < T0(19)) ? 1 : 0);
    veneerMat.depthWrite = veneerMat.opacity > 0.6; veneerMat.transparent = veneerMat.opacity < 0.999;
    // dome
    domeB.visible = t >= T0(7) + 0.8; domeB.scale.y = Math.max(0.01, prog(t, T0(7) + 0.8, 1.6, ease.out));
    frontG.visible = t >= T0(20) + 0.2; if (frontG.visible) frontG.scale.y = Math.max(0.01, prog(t, T0(20) + 0.2, 1.0, ease.out));

    // queue (S8)
    queue.forEach((q, n) => { const on = t >= T0(8) - 0.05 && t < T0(9); q.p.visible = on; if (!on) return; const u = (q.ph + (t - T0(8)) * 0.09) % 1; q.p.position.set(lerp(-62, -15, u) + Math.sin(n * 7) * 1.2, Math.abs(Math.sin(t * 8 + n)) * 0.1, lerp(48, 14, u) + Math.cos(n * 5) * 1.2); });
    { const wp = new THREE.Vector3(); tubs[2].basin.getWorldPosition(wp); emptyB.position.set(wp.x - 1, wp.y + 2.6, wp.z + 1.5); vis(emptyB, t, T0(8) + 1.2, T0(9)); if (emptyB.visible) pop(emptyB, t, T0(8) + 1.2); }

    // aqueduct branch grows (S9), water flows to the cisterns
    const grow0 = T0(9) + 0.2;
    branch.forEach(b => {
      const k = t < T0(9) ? 0 : prog(t, grow0 + (b.k - 1) * 0.13, 0.45, ease.out);
      const on = k > 0.01; b.pier.visible = b.ch.visible = b.arc.visible = on;
      b.pier.scale.y = Math.max(0.01, k); b.pier.position.y = 7 * k;
      b.ch.position.y = 14 + 20 * (1 - k) + 1.1; b.arc.position.y = 10.6 + 20 * (1 - k); b.arc.scale.setScalar(Math.max(0.01, k));
    });
    drop.visible = t >= grow0 + 17 * 0.13;
    const xw = t < T0(9) ? AQX : lerp(AQX, CX0 - 1.4, prog(t, grow0 + 0.3, 17 * 0.13 + 0.6, ease.linear));
    bWater.visible = xw > AQX + 1; bWater.scale.x = Math.max(0.01, xw - AQX); bWater.position.x = (AQX + xw) / 2;
    ripples.forEach((m, n) => { const x = AQX + (((n * 4.7 + t * 14) % 140)); m.visible = x < xw - 0.7 && t >= T0(9); m.position.x = x; });
    mainRipples.forEach((m, n) => { m.position.z = -320 + ((n * 15.2 + t * 12) % 760); });
    // cisterns fill (S10)
    let filled = 0;
    cWater.forEach(c => {
      const k = t < T0(9) ? 0 : t < T0(10) ? 0 : prog(t, T0(10) + 0.15 + c.k * 0.12, 0.6, ease.out);
      const kk = t >= T0(10) ? k : 0; c.m.visible = kk > 0.01; c.m.scale.y = Math.max(0.01, 6.5 * kk); if (kk > 0.5) filled++;
    });
    cisCount.visible = t >= T0(10) + 0.2 && t < T0(11); if (cisCount.visible) { cisCount.userData.set(filled >= 18 ? '18 CISTERNS' : `${Math.max(1, filled)}`); kit.popScale(cisCount, prog(t, T0(10) + 0.2, 0.4, ease.back)); }

    // surface jam (S11)
    clutter.visible = t >= T0(11) - 0.05 && t < T0(12) + 0.9;
    jamCarts.forEach((c, n) => { const j = Math.sin(t * 2.2 + n * 1.7); c.c.position.set(c.x + j * 1.2 * Math.cos(c.r), 0, c.z - j * 1.2 * Math.sin(c.r)); c.c.userData.roll(j * 0.8 + t * 0.2); });
    piles.forEach((p, n) => p.userData.setFill(1 - 0.85 * prog(t, T0(11) + 0.3 + n * 0.3, D(11) - 0.6, ease.linear)));
    jamPeople.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12));
    moveB.position.set(46, 4.6, 26); vis(moveB, t, T0(11) + 2.0, T0(12)); if (moveB.visible) pop(moveB, t, T0(11) + 2.0);
    lbl50.visible = t >= (t50 ?? T0(11) + 0.3) && t < T0(12); if (lbl50.visible) pop(lbl50, t, t50 ?? T0(11) + 0.3);

    // tunnel section (S12-S13)
    const pitOpen = t >= T0(12) - 0.7 && t < T0(14);
    const lidK = pitOpen ? prog(t, T0(12) - 0.7, 0.6, ease.in) : 0;
    lid.position.y = lidY0 - 10 * lidK; lid.visible = lidK < 0.98;
    tun.visible = t >= T0(12) - 0.3 && t < T0(14);
    tunnelCarts.forEach(c => { const x = -44 + ((((c.x0 + 44) + c.v * (t - T0(12))) % 88) + 88) % 88; c.c.position.set(x, -8.75, c.z); c.c.userData.roll(t); });
    tunnelFires.forEach((f, n) => f.userData.flick(t + n, 1));
    stokers.forEach((s, n) => (s.rotation.x = 0.35 + Math.sin(t * 5 + n) * 0.3));
    tunWorkers.forEach(w => { const x = -46 + ((((w.x0 + 46) + w.v * t) % 92) + 92) % 92; w.g.position.set(x, -8.75 + Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); w.g.rotation.y = w.v > 0 ? 0 : Math.PI; });
    topWalkers.forEach(w => { w.p.visible = t >= T0(12) && t < T0(14); const x = -46 + ((((w.x0 + 46) + w.v * t) % 92) + 92) % 92; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    lblTun.visible = t >= T0(12) + 1.0 && t < T0(14); if (lblTun.visible) lblTun.userData.popK = prog(t, T0(12) + 1.0, 0.45, ease.back);

    // complex rises (S14), vaults drop (S15)
    cx.visible = t >= T0(14);
    growers.forEach(g => { const k = prog(t, T0(14) + 0.05 + g.d / 160 * 1.0, 0.7, ease.out); g.m.scale.y = Math.max(0.01, k); g.m.visible = k > 0.01; });
    vaults.forEach(v => { const d0 = T0(15) + 0.1 + v.order * 0.36; const k = prog(t, d0, 0.55, ease.in); v.g.visible = t >= d0; v.g.position.y = v.y + 40 * (1 - k); });
    lblVault.visible = t >= T0(15) + 0.4 && t < T0(16); if (lblVault.visible) pop(lblVault, t, T0(15) + 0.4);
    swimmers.forEach((s, n) => { s.p.visible = t >= T0(19) + 0.1 + (n % 20) * 0.03; s.p.position.y = -0.45 + Math.sin(t * 3 + s.ph) * 0.22; s.p.position.x = s.x + Math.sin(t * 0.9 + s.ph) * 1.2; });
    nat.position.y = 0.5 + Math.sin(t * 1.3) * 0.02;

    // enclosure + gardens (S16)
    encl.visible = t >= T0(16);
    ew.forEach(m => (m.scale.y = Math.max(0.01, prog(t, T0(16) + 0.2, 0.8, ease.out))));
    gTrees.forEach((tr, n) => kit.popScale(tr, prog(t, T0(16) + 0.4 + (n % 40) * 0.04, 0.5, ease.back)));
    yearLbl.visible = t >= (tY212 - 0.1) && t < T0(17);
    if (yearLbl.visible) { const y = t < tY216 ? 212 + Math.floor(clamp((t - tY212) / Math.max(0.3, tY216 - tY212)) * 4) : 216; yearLbl.userData.set(`AD ${Math.min(216, y)}`); yearLbl.userData.popK = prog(t, tY212 - 0.1, 0.45, ease.back); }
    haLbl.visible = t >= tHa && t < T0(17); if (haLbl.visible) haLbl.userData.popK = prog(t, tHa, 0.45, ease.back);

    // Gus (S17-S18): lands on the hot floor, launches straight back up and hovers
    const G = new THREE.Vector3(0, LIFT + 0.5, 11);
    let gusOn = false;
    if (t >= T0(17) && t < T0(19)) {
      gusOn = true; const tl = T0(17) + 1.3, tj = T0(17) + 1.75;
      if (t < tl) { const k = prog(t, T0(17), 1.3, ease.out); gus.position.set(lerp(14, G.x, k), lerp(15, G.y, k), lerp(20, G.z, k)); gus.rotation.y = 2.4; gus.userData.flap(t, true); }
      else if (t < tj) { gus.position.copy(G); gus.rotation.y = 2.4 - (t - tl) * 0.5; gus.userData.flap(t, false); }
      else { const k = prog(t, tj, 0.45, ease.out); gus.position.set(G.x + Math.sin(t * 9) * 0.25 * k, G.y + 5.4 * k + Math.sin(t * 5) * 0.3 * k, G.z); gus.rotation.y = 2.2 + Math.sin(t * 7) * 0.25; gus.userData.flap(t, true); }
      legMat.emissive.setHex(0xff2a00); legMat.emissiveIntensity = t >= tj ? 1.5 : 0;
      steam.forEach((m, n) => { const u = ((t - tj) * 1.2 + n / steam.length) % 1; m.visible = t >= tj; m.position.set(gus.position.x + Math.sin(n * 2.3) * 0.5, gus.position.y - 0.3 - u * 1.8, gus.position.z + Math.cos(n * 1.7) * 0.5); m.scale.setScalar(0.35 + 0.5 * u); });
    } else if (t >= T0(21) - 0.1) {
      gusOn = true; const u = clamp((t - T0(21)) / 6);
      gus.position.set(lerp(GA[0], GB[0], u), lerp(GA[1], GB[1], u) + Math.sin(t * 4) * 0.15, lerp(GA[2], GB[2], u)); gus.rotation.y = Math.atan2(-(GB[2] - GA[2]), GB[0] - GA[0]); gus.userData.flap(t, true);
      legMat.emissiveIntensity = 0; steam.forEach(m => (m.visible = false));
    } else { legMat.emissiveIntensity = 0; steam.forEach(m => (m.visible = false)); }
    gus.visible = gusOn;
    hotB.position.set(gus.position.x + 0.6, gus.position.y + 2.2, gus.position.z); vis(hotB, t, T0(18) - 0.05, T0(19)); if (hotB.visible) pop(hotB, t, T0(18) - 0.05);
    nextB.position.set(gus.position.x + 0.8, gus.position.y + 2.6, gus.position.z); vis(nextB, t, T0(21) + 1.0, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 1.0);

    // stat labels
    lblPilae.visible = t >= T0(5) + 1.4 && t < T0(6); if (lblPilae.visible) pop(lblPilae, t, T0(5) + 1.4);
    lblTub.visible = t >= T0(6) + 2.2 && t < T0(7); if (lblTub.visible) pop(lblTub, t, T0(6) + 2.2);
    lblHypo.visible = t >= T0(7) + 0.2 && t < T0(8); if (lblHypo.visible) pop(lblHypo, t, T0(7) + 0.2);
    lblAq.visible = t >= T0(9) + 0.5 && t < T0(10); if (lblAq.visible) pop(lblAq, t, T0(9) + 0.5);
    lbl1600.visible = t >= t1600 - 0.05 && t < T0(20);
    if (lbl1600.visible) { const n = Math.round(1600 * prog(t, t1600, 1.1, ease.out) / 10) * 10; lbl1600.userData.set(`${n.toLocaleString('en-US')} AT ONCE`); lbl1600.userData.popK = prog(t, t1600 - 0.05, 0.45, ease.back); }
    title.visible = t >= T0(20) + 0.5 && t < T0(21); if (title.visible) title.userData.popK = prog(t, T0(20) + 0.5, 0.5, ease.back);
    sub.visible = t >= T0(20) + 1.0 && t < T0(21); if (sub.visible) sub.userData.popK = prog(t, T0(20) + 1.0, 0.5, ease.back);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [215, 3.4, 130], look: [185, 3.2, 129] }, to: { pos: [112, 4.6, 131], look: [80, 3.4, 129] }, ease: ease.linear, push: 0, drift: 0.12 })                       // S0 street
    .add({ t0: T0(1), from: { pos: [22, 6, 13], look: [2, 2.6, -7] }, to: { pos: [-17, 5.2, 11], look: [-2, 2.6, -7] }, ease: ease.linear, push: 0.12, drift: 0.3 })                                                                  // S1 hall
    .add({ t0: T0(2), from: { pos: [9, 5, 8], look: [0, 2.6, -9] }, to: { pos: [-6, 6.5, 4], look: [-2, 3.5, -9] }, push: 0.12, drift: 0.2 })                                                  // S2-S3 fires, smoke
    .add({ t0: T0(4), from: { pos: [-16, 6, 28], look: [0, 1.4, 6] }, to: { pos: [8, 6.5, 24], look: [0, 1.6, 5] }, push: 0.12 })                                                             // S4-S5 lift on pilae
    .add({ t0: T0(6), from: { pos: [36, 4.5, 15], look: [20, 1.5, -3] }, to: { pos: [11, 9, 31], look: [-2, 8, -12] }, push: 0.05, drift: 0.12 })                                              // S6 heat flow
    .add({ t0: T0(7), from: { pos: [16, 9, 34], look: [0, 10, -4] }, to: { pos: [48, 34, 78], look: [0, 16, -4] }, push: 0, drift: 0.45 })                                                      // S7 dome
    .add({ t0: T0(8), from: { pos: [-34, 7, 36], look: [-12, 2, 4] }, to: { pos: [-16, 6, 27], look: [-4, 2.5, -6] } })                                                                          // S8 queue, drain
    .add({ t0: T0(9), from: { pos: [-242, 9, 95], look: [-224, 12, 70] }, to: { pos: [-150, 13, 95], look: [-126, 10, 70] }, ease: ease.linear, push: 0, drift: 0.05 })                       // S9 aqueduct
    .add({ t0: T0(10), from: { pos: [-62, 20, 97], look: [-84, 1, 70] }, to: { pos: [-114, 17, 93], look: [-98, 1, 70] }, ease: ease.linear, push: 0.05, drift: 0.1 })                                                       // S10 cisterns
    .add({ t0: T0(11), from: { pos: [66, 10, 44], look: [34, 2, 8] }, to: { pos: [50, 6.5, 36], look: [30, 2, 6] }, drift: 0.3 })                                                              // S11 jam
    .add({ t0: T0(12), from: { pos: [-14, 2.5, 50], look: [-2, -5, 24] }, to: { pos: [30, -5, 40], look: [40, -6.5, 22] }, push: 0.04, drift: 0.05 })                                              // S12-S13 tunnel
    .add({ t0: T0(14), from: { pos: [-70, 50, 2], look: [-12, 30, -70] }, to: { pos: [44, 58, -16], look: [12, 32, -70] }, push: 0.1, drift: 0.12 })                                           // S14-S15 vaults
    .add({ t0: T0(16), from: { pos: [56, 34, 42], look: [0, 0, -62] }, to: { pos: [250, 200, 250], look: [0, 0, -70] }, push: 0, drift: 0.25 })                                               // S16 aerial
    .add({ t0: T0(17), from: { pos: [21, 9, 38], look: [0, 3.6, 9] }, to: { pos: [2.5, 5.5, 22], look: [0, 7.5, 10] }, push: 0.05, drift: 0.35 })                                           // S17-S18 Gus
    .add({ t0: T0(19), from: { pos: [-20, 23, -123], look: [-5, 0, -101] }, to: { pos: [18, 21, -121], look: [6, 0, -100] }, ease: ease.linear, push: 0.05, drift: 0.1 })                                                       // S19 natatio
    .add({ t0: T0(20), orbit: { center: [0, 0, -60], radius: 235, radius2: 170, height: 105, height2: 62, a0: 1.15, a1: 0.0, lookY: 6 }, push: 0 })                                           // S20 reveal
    .add({ t0: T0(21), from: { pos: [GA[0] + GO[0], GA[1] + GO[1], GA[2] + GO[2]], look: [GA[0], GA[1] - 0.2, GA[2]] }, to: { pos: [GB[0] + GO[0], GB[1] + GO[1], GB[2] + GO[2]], look: [GB[0], GB[1] - 0.2, GB[2]] }, ease: ease.linear, push: 0, drift: 0 });                                 // S21 Gus on dome
  const punchT = [T0(2), T0(4), T0(12), T0(14), T0(18), t8k, t18, t50, wordT(/212/, T0(16)), wordT(/216/, T0(16)), t1600, T0(20) + 0.5].filter(x => x != null);
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- post: screen-anchored labels, sun, caption band, camera clip check ----------------
  const anchored = [[lblTun, 0.12, 0.07], [lbl8k, 0.2, 0.085], [yearLbl, 0.13, 0.09], [haLbl, 0.74, 0.07], [lbl1600, 0.15, 0.085], [title, 0.13, 0.08], [sub, 0.29, 0.05]];
  const _b = new THREE.Box3();
  const chainVisible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const camClip = new Set();
  function post(t) {
    dir.apply(t);
    for (const [s, fy, h] of anchored) { if (!s.visible) continue; L.screenAnchor(camera, s, fy, h, 20); const b = s.userData.baseScale; s.scale.copy(b).multiplyScalar(s.userData.anchorK * Math.max(0.001, s.userData.popK ?? 1)); }
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const lx = camera.position.x + f.x * 60, lz = camera.position.z + f.z * 60, gk = prog(t, T0(20) - 0.2, 1.4);
    sun.target.position.set(lx, 0, lz); sun.target.updateMatrixWorld(); sun.position.set(lx + 120 + 120 * gk, 200 - 140 * gk, lz + 140);
    camera.updateMatrixWorld(); { const rr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), uu = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const head = gus.position.clone().add(new THREE.Vector3(0, 1.6, 0));
      if (hotB.visible) hotB.position.copy(head).addScaledVector(uu, 0.35);
      if (nextB.visible) nextB.position.copy(head).addScaledVector(rr, 1.3).addScaledVector(uu, 0.3); }
    L.avoidBand(scene, camera, 0.41, 0.59);
    // camera must never sit inside geometry
    const p = camera.position, bad = [];
    const pitHole = !lid.visible || lid.position.y < lidY0 - 1;
    if (pitHole && Math.abs(p.x) < 50 && p.z > 30 && p.z < 80) { if (p.y < -9.6) bad.push('pitfloor'); } else if (p.y < 0.4) bad.push('ground');
    if (cald.visible) {
      const r = Math.hypot(p.x, p.z), back = p.z < 0;
      if (p.y < HW + 0.5 && r > R - 0.4 && r < RW + 0.4 && (back || frontG.visible)) bad.push('caldwall');
      const dr = Math.hypot(p.x, p.y - HW, p.z);
      if (p.y > HW - 0.5 && dr > R - 0.2 && dr < RW + 0.6 && ((back && domeB.visible) || frontG.visible)) bad.push('dome');
      if (r < R + 0.5 && p.y < LIFT + 1.2 && t >= T0(5)) bad.push('underfloor');
    }
    for (const m of solids) { if (!chainVisible(m)) continue; _b.setFromObject(m).expandByScalar(0.4); if (_b.containsPoint(p)) { bad.push('box'); break; } }
    for (const bb of staticBoxes) if (bb.containsPoint(p)) { bad.push('static'); break; }
    if (bad.length) { const k = Math.round(t * 4) / 4; if (!camClip.has(k)) { camClip.add(k); console.error(`CAMCLIP t=${t.toFixed(2)} ${bad.join(',')} cam=${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); } }
  }

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [t8k ?? 0.8, T0(5) + 1.4, T0(6) + 2.2, T0(7) + 0.2, T0(9) + 0.5, T0(10) + 0.2, t50 ?? T0(11), T0(12) + 1.0, T0(15) + 0.4, tY212, tHa, t1600, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  vaults.forEach(v => sfx.push({ t: T0(15) + 0.1 + v.order * 0.36 + 0.55, type: 'thud' }));
  sfx.push({ t: T0(12) + 1.2, type: 'thud' }, { t: T0(10) + 0.15 + 17 * 0.12 + 0.5, type: 'ding' }, { t: T0(17) + 1.75, type: 'pop' }, { t: T0(18), type: 'ding' }, { t: T0(3) + 0.5, type: 'pop' });

  console.error(`caracalla: pilae ${pilList.length}, tubuli ${tubList.length}, solids ${solids.length}, static ${staticBoxes.length}`);
  return { director: dir, update: t => { L.restoreBand(); updaters.forEach(f => f(t)); post(t); }, sfx };
}

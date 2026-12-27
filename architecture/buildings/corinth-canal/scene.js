// Corinth Canal — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { vnoise, fbm, sstep, XC, BED, HB, SLOPE, ridge, H as H0, terrain, canalY, MAP, mapLand, mapMesh, ROUTE, polyAt, withFollow, galley, cart, steamer, yacht, tug, cruiseShip, excavator, house, bigRock } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // terrain with flattened quays at both submersible bridges
  const BX = 322;
  const padK = (x, z) => (1 - sstep(10, 18, Math.abs(Math.abs(x) - BX))) * (1 - sstep(70, 90, Math.abs(z)));
  const H = (x, z) => { const k = padK(x, z); if (k <= 0) return H0(x, z); const cy = canalY(Math.abs(z), x + (z < 0 ? 900 : 0)); return Math.min(lerp(ridge(x, z), 1.2, k), cy); };

  // ---------------- world ----------------
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x4fa3c7, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.86 });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 7000), waterMat); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, 1500); sea.receiveShadow = true; scene.add(sea);
  // terrain (lib uses H0; rebuild with the pads by patching vertices)
  const Hf = (x, z) => lerp(ridge(x, z), 1.2, Math.max(0, padK(x, z)));
  const ter = terrain(scene, H, Hf);
  const r = rng(41);

  // trees (instanced) + towns
  {
    const geo = new THREE.IcosahedronGeometry(1, 0), n = 1800;
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), n);
    const o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (let a = 0; a < n * 5 && i < n; a++) {
      const x = -440 + r() * 880, z = -420 + r() * 840; if (Math.abs(z) < 37 || Math.abs(x) > XC - 10) continue;
      const y = H(x, z); if (y < 2 || (Math.abs(z + 170) < 6)) continue;
      const s = 1.2 + r() * 1.6; o.position.set(x, y + s * 0.8, z); o.scale.set(s, s * (0.9 + r() * 0.6), s); o.rotation.y = r() * 6; o.updateMatrix();
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex([0x6f8f45, 0x7d9a50, 0x5e7d3c, 0x8a9a5c][Math.floor(r() * 4)])); i++;
    }
    im.count = i; im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }
  const towns = [[-320, 70, -200, 210], [220, -220, 318, -70], [230, 90, 316, 200], [-318, -260, -240, -190]];
  towns.forEach(([x0, z0, x1, z1]) => { for (let x = x0; x < x1; x += 11) for (let z = z0; z < z1; z += 10) { if (r() < 0.35) continue; const xx = x + r() * 4, zz = z + r() * 4, y = H(xx, zz); if (y < 1 || Math.abs(H(xx + 4, zz) - y) > 2.5) continue; house(kit, scene, [xx, y, zz], 5 + r() * 3, 4 + r() * 3, 3.5 + r() * 3, r() * 0.4); } });

  // boulders + ledges on the finished walls (texture for close shots)
  const wallRocks = (() => {
    const geo = new THREE.IcosahedronGeometry(1, 0), n = 4200;
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n);
    const o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (let a = 0; a < n * 3 && i < n; a++) {
      const x = -300 + r() * 600, sd = r() < 0.5 ? 1 : -1, top = ridge(x, sd * 30) - 2, y = 1 + r() * Math.max(0, top - 1);
      if (top < 4 || Math.abs(Math.abs(x) - BX) < 20) continue;
      const z = sd * (HB + (y - BED) / SLOPE) ; const yy = H(x, z - sd * 0.4);
      const s = 0.4 + r() * r() * 2.2; o.position.set(x, yy, z - sd * 0.2); o.scale.set(s * (1 + r()), s * 0.6, s); o.rotation.set(r(), r() * 6, r()); o.updateMatrix();
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex([0xb8996a, 0xa88c60, 0xd2bb8c, 0x9a8058, 0x7f8f4c][Math.floor(r() * 5)])); i++;
    }
    im.count = i; im.castShadow = true; im.receiveShadow = true; scene.add(im); return im;
  })();

  // ---------------- Diolkos (S1-S4) ----------------
  const DZ = -170, CX0 = -222, cartX = t => CX0 + 2.0 * Math.max(0, t - T0(1));
  const road = [];
  for (let x = -326; x <= 326; x += 3) {
    const y0 = H(x - 1.5, DZ), y1 = H(x + 1.5, DZ), seg = new THREE.Group(); seg.position.set(x, (y0 + y1) / 2 + 0.05, DZ); seg.rotation.z = Math.atan2(y1 - y0, 3);
    kit.box(seg, [3.05, 0.35, 5], x % 6 ? 0xcfc6b0 : 0xc2b89e, [0, 0, 0]);
    for (const s of [-0.8, 0.8]) kit.box(seg, [3.06, 0.1, 0.22], 0x6d6555, [0, 0.3, s]);
    scene.add(seg); road.push({ g: seg, x });
  }
  const dio = new THREE.Group(); scene.add(dio);
  const crt = cart(kit, dio), gal = galley(kit, dio); gal.position.y = 1.5;
  const haulers = [];
  for (let k = 0; k < 14; k++) for (const s of [-1.3, 1.3]) { const p = kit.person(dio, [12 + k * 1.4, 0, s], 1); p.rotation.z = -0.35; haulers.push(p); }
  for (const s of [-1.3, 1.3]) kit.rod(dio, [8.2, 1.3, s], [32, 1.0, s], 0.06, 0xb08a55);
  const pushers = []; for (let k = 0; k < 6; k++) { const p = kit.person(dio, [-10 - (k % 3) * 1.3, 0, (k < 3 ? -1 : 1) * 1.2], 1); p.rotation.z = -0.3; pushers.push(p); }
  const heave = kit.bubble(scene, 'Heave!', [0, 0, 0], 2.2); heave.visible = false;
  const placeDio = t => {
    const x = cartX(t), y0 = H(x - 6, DZ), y1 = H(x + 6, DZ);
    dio.position.set(x, (y0 + y1) / 2 + 0.4, DZ); dio.rotation.z = Math.atan2(y1 - y0, 12);
    crt.userData.roll(t);
    haulers.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 5 + n * 0.7)) * 0.15));
    gal.userData.sail.rotation.y = 0.05 * Math.sin(t * 2);
  };

  // ---------------- the plan line + Nero's trench (S5-S6) ----------------
  const plan = [];
  for (let x = -330; x < 330; x += 10) plan.push(kit.box(scene, [6, 0.6, 1.6], 0xe8402f, [x + 3, Math.max(ridge(x + 3, 0), 0) + 0.8, 0], { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 }));
  const NX = -268, nero = new THREE.Group(); scene.add(nero);
  for (let x = NX - 30; x < NX + 30; x += 6) {
    const y = Math.max(ridge(x + 3, -6), ridge(x + 3, 6), ridge(x + 3, 0));
    kit.box(nero, [6.1, 0.5, 9], 0x8a6a42, [x + 3, y - 0.3, 0]);
    for (const s of [-1, 1]) { const m = kit.box(nero, [6.1, 1.8, 3], 0xb89b6e, [x + 3, y - 0.2, s * 6.5]); m.rotation.x = s * 0.2; }
  }
  const neroY = Math.max(ridge(NX, 0), ridge(NX, 6)) + 0.2;
  const diggers = [];
  for (let k = 0; k < 12; k++) {
    const g = new THREE.Group(); g.position.set(NX - 25 + k * 4.4, neroY - 0.1, (k % 2 ? 2 : -2)); nero.add(g);
    kit.person(g, [0, 0, 0], 1);
    const arm = new THREE.Group(); arm.position.set(0, 1.3, 0); g.add(arm);
    kit.rod(arm, [0, 0, 0], [0.9, 0.8, 0], 0.06, 0x6b4a2e); kit.box(arm, [0.7, 0.12, 0.2], 0x3a3f47, [0.9, 0.75, 0], { center: true });
    diggers.push({ g, arm, k });
  }
  const tools = [];
  for (let k = 0; k < 7; k++) { const b = kit.box(nero, [0.9, 0.6, 0.9], 0x9a7a45, [NX - 20 + k * 7, neroY - 0.1, (k % 2 ? -3 : 3)]); tools.push(b); }

  // ---------------- surveyors on the crest (S7) ----------------
  const crestX = 0, crestY = ridge(crestX, 0);
  const survey = new THREE.Group(); survey.position.set(crestX, crestY, 0); scene.add(survey);
  kit.rod(survey, [0, 0, 0], [0, 9, 0], 0.15, 0xf4f1ea);
  const flag = new THREE.Group(); flag.position.set(0, 8.6, 0); survey.add(flag); kit.box(flag, [3, 1.8, 0.08], 0xe8402f, [1.5, -0.9, 0], { center: true });
  for (let k = 0; k < 4; k++) kit.person(survey, [3 + k * 1.6, 0, (k % 2 ? 1.5 : -1.5)], 1);
  for (const s of [[-0.5, -0.5], [0.5, -0.5], [0, 0.6]]) kit.rod(survey, [5 + s[0], 0, 4 + s[1]], [5, 1.5, 4], 0.05, 0x6b4a2e);
  kit.box(survey, [0.5, 0.4, 0.4], 0xf2b632, [5, 1.5, 4]);

  // ---------------- the dig (S8) ----------------
  const digT0 = T0(8) + 0.2, digDur = D(8) - 0.3;
  const sliceStart = x => digT0 + ((x + XC + 10) / (2 * XC + 20)) * digDur * 0.6;
  const digLevel = (x, t) => lerp(ridge(x, 0) + 6, BED, prog(t, sliceStart(x), digDur * 0.35, ease.inOut));
  const exc = [];
  for (let k = 0; k < 6; k++) exc.push(excavator(kit, scene));
  const wagons = [];
  for (let k = 0; k < 16; k++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [3.6, 1.4, 2.2], 0x6b4a2e, [0, 0.4, 0]); kit.box(g, [3.2, 0.8, 1.8], 0xb89b6e, [0, 1.8, 0]); wagons.push(g); }
  const loco = new THREE.Group(); scene.add(loco); kit.box(loco, [5, 2.4, 2.2], 0x2b2b2b, [0, 0.4, 0]); kit.box(loco, [0.8, 1.6, 0.8], 0x2b2b2b, [2, 2.8, 0]);

  // ---------------- 75 degree ghost wall (S9-S10) ----------------
  const WX = 130;
  const ghostPiv = new THREE.Group(); ghostPiv.position.set(WX, BED, HB); scene.add(ghostPiv);
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xe8402f, transparent: true, opacity: 0.75, side: THREE.DoubleSide, emissive: 0xe8402f, emissiveIntensity: 0.3, depthWrite: false });
  const gg = new THREE.BoxGeometry(24, 88, 1.6); gg.translate(0, 44, -0.9); const ghost = new THREE.Mesh(gg, ghostMat); ghostPiv.add(ghost);
  const ghostEdge = kit.box(ghostPiv, [24.4, 1.0, 2.0], 0xffffff, [0, 87.6, -0.9], { unique: true });
  const vref = kit.rod(scene, [WX + 12.5, BED, HB - 1.2], [WX + 12.5, 82, HB - 1.2], 0.35, 0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.5 });
  const fallers = []; for (let k = 0; k < 9; k++) { const m = bigRock(kit, scene, 1.2 + r() * 1.4, 0xc8aa78); m.visible = false; fallers.push({ m, x: WX - 11 + k * 2.7, y0: 55 + r() * 25, d: r() * 0.8 }); }

  // ---------------- width / depth dims (S11) ----------------
  const DXd = 30;
  const dimW = kit.rod(scene, [DXd, 0.6, -12.9], [DXd, 0.6, 12.9], 0.35, 0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dimD = kit.rod(scene, [DXd, BED, 0], [DXd, 0.6, 0], 0.35, 0xf2b632, { unique: true, emissive: 0xf2b632, emissiveIntensity: 0.4 });
  const dimCaps = [[DXd, 0.6, -12.9], [DXd, 0.6, 12.9], [DXd, BED, 0]].map(p => kit.box(scene, [1.2, 1.2, 1.2], 0xffffff, p, { center: true }));
  // floating marker buoys in the canal for parallax
  const buoys = []; for (let x = -300; x < 300; x += 24) for (const s of [-1, 1]) buoys.push(kit.box(scene, [0.8, 1.2, 0.8], s > 0 ? 0x3fae5a : 0xe8402f, [x + (s > 0 ? 12 : 0), -0.2, s * 9.5]));

  // ---------------- 1893 opening (S12) ----------------
  const st = steamer(kit, scene); st.visible = false;
  const rimCrowds = [kit.crowd(scene, 50, [-120, 38, 60, 46], 0, 4), kit.crowd(scene, 50, [-120, -46, 60, -38], 0, 5)];
  rimCrowds.flat().forEach(p => { p.position.y = H(p.position.x, p.position.z); p.scale.setScalar(1.6); });

  // ---------------- landslide (S13-S14) ----------------
  const LX = -40;
  const slide = [];
  for (let k = 0; k < 60; k++) {
    const big = k < 40, y0 = big ? 12 + r() * 58 : 30 + r() * 40, x0 = LX - 18 + r() * 36;
    const m = bigRock(kit, scene, big ? 1.6 + r() * 2.6 : 0.9 + r() * 0.9, [0xc8aa78, 0xd6bd8a, 0xbfa06c][k % 3]);
    const z0 = HB + (y0 - BED) / SLOPE + 0.6;
    slide.push({ m, p0: V3(x0, y0, z0), p1: V3(LX - 16 + r() * 32, -2 + r() * 5 * (big ? 1 : 0.4), -8 + r() * 18), t: big ? T0(14) + 0.5 + r() * 2.2 : T0(13) + 0.1 + r() * 1.2, rot: r() * 6 });
    m.position.copy(slide[k].p0); m.visible = false;
  }
  const dust = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xe3d3b0, { transparent: true, opacity: 0.5, unique: true })); m.visible = false; scene.add(m); dust.push({ m, x: LX - 18 + r() * 36, z: -6 + r() * 14, t: T0(14) + 0.8 + r() * 2.2 }); }

  // ---------------- today: rope crews, anchors, boom (S15) ----------------
  const RX = 70, rope = new THREE.Group(); scene.add(rope);
  const wallZ = y => -(HB + (y - BED) / SLOPE);
  const climbers = [];
  for (let k = 0; k < 5; k++) {
    const x = RX - 20 + k * 10, yTop = ridge(x, -36), yc = 18 + (k % 3) * 14;
    kit.rod(rope, [x, yTop, wallZ(yTop) - 1], [x, yc + 1.6, wallZ(yc) - 0.6], 0.06, 0xf2b632);
    const p = kit.person(rope, [x, yc, wallZ(yc) + 0.7], 1.2); p.rotation.x = 0.26; climbers.push({ p, yc, x, k });
    kit.box(rope, [0.5, 0.5, 0.5], 0xe8402f, [x + 0.6, yc + 1.4, wallZ(yc) + 1.1]);   // helmets... (tool bag)
  }
  for (let y = 6; y < 66; y += 5) kit.rod(rope, [RX - 26, y, wallZ(y) + 0.25], [RX + 26, y, wallZ(y) + 0.25], 0.07, 0x6d747b);
  for (let x = RX - 26; x <= RX + 26; x += 5) kit.rod(rope, [x, 4, wallZ(4) + 0.25], [x, 66, wallZ(66) + 0.25], 0.07, 0x6d747b);
  const anchors = []; for (let k = 0; k < 24; k++) { const x = RX - 24 + (k % 8) * 7, y = 10 + Math.floor(k / 8) * 18; anchors.push(kit.box(rope, [0.9, 0.9, 0.9], 0xe8402f, [x, y, wallZ(y) + 0.5], { center: true })); }
  rope.visible = false;
  const boom = new THREE.Group(); scene.add(boom);
  for (let z = -12; z <= 12; z += 2) kit.box(boom, [1.2, 1, 1.9], (z / 2) % 2 ? 0xe8402f : 0xffffff, [RX - 40, -0.4, z]);
  boom.visible = false;

  // ---------------- bridges ----------------
  const hi = new THREE.Group(); scene.add(hi); hi.visible = false;
  const hiCars = [];
  for (const [bx, rail] of [[40, false], [90, true]]) {
    const y = Math.max(ridge(bx, -40), ridge(bx, 40), ridge(bx - 5, 40), ridge(bx + 5, -40)) + 1;
    kit.box(hi, [rail ? 6 : 12, 1.4, 96], rail ? 0x5d6470 : 0xb8bec4, [bx, y, 0]);
    for (const s of [-1, 1]) kit.box(hi, [0.4, 1.2, 96], 0x8e959c, [bx + s * (rail ? 2.8 : 5.8), y + 1.4, 0]);
    for (let z = -44; z <= 44; z += 8) kit.box(hi, [rail ? 0.4 : 0.6, 3.2, 0.4], 0x8e959c, [bx + (rail ? 2.8 : 5.8), y + 1.4, z]);
    if (!rail) for (let k = 0; k < 6; k++) hiCars.push({ c: kit.car(hi, [bx + (k % 2 ? 2.6 : -2.6), y + 1.4, 0], style.PALETTE.cars[k % 7], Math.PI / 2 * (k % 2 ? 1 : -1)), k, bx, y });
    else { const train = new THREE.Group(); hi.add(train); for (let k = 0; k < 4; k++) kit.box(train, [3.4, 3, 14], [0x2f6fd0, 0xf4f1ea][k % 2], [bx, y + 1.4, k * 15]); hiCars.push({ train, bx, y }); }
  }
  // submersible bridges at both ends; the east one is animated
  const subs = [BX, -BX].map(bx => {
    const g = new THREE.Group(); scene.add(g); g.position.set(bx, 0, 0);
    const deck = new THREE.Group(); g.add(deck);
    kit.box(deck, [9, 1.0, 27], 0x7d848b, [0, 0, 0]);
    kit.box(deck, [7, 0.05, 27], 0x3f4347, [0, 1.0, 0]);
    for (let z = -12; z <= 12; z += 3) kit.box(deck, [0.3, 0.06, 1.4], 0xffffff, [0, 1.05, z]);
    for (const s of [-1, 1]) { kit.box(deck, [0.3, 1.2, 27], 0xf2b632, [s * 4.3, 1.0, 0]); }
    for (const s of [-1, 1]) {
      kit.box(g, [12, 7, 4], 0xd9d4cb, [0, 0, s * 16]);
      kit.box(g, [12, 1, 4.4], 0x8e959c, [0, 7, s * 16]);
      const arm = kit.box(g, [0.4, 0.4, 7], 0xe8402f, [s * 5, 2.2, s * 20], { center: true }); arm.userData.s = s;
      for (let z = 22; z < 90; z += 4) kit.box(g, [7, 0.1, 4.05], 0x3f4347, [0, H(bx, s * z) + 0.02, s * z]);
    }
    const queue = []; for (let k = 0; k < 6; k++) queue.push(kit.car(g, [k % 2 ? 1.8 : -1.8, 1.25, (k < 3 ? 1 : -1) * (24 + (k % 3) * 6)], style.PALETTE.cars[(k + 2) % 7], Math.PI / 2));
    return { g, deck };
  });
  const sub = subs[0];
  const yt = yacht(kit, scene); yt.visible = false;

  // ---------------- tug + cruise ship (S19) ----------------
  const convoy = new THREE.Group(); scene.add(convoy); convoy.visible = false;
  const cs = cruiseShip(kit, convoy, 90, 14);
  const tg = tug(kit, convoy); tg.position.x = 70;
  kit.rod(convoy, [64.5, 0.6, 0], [46, 1.5, 0], 0.12, 0xf4f1ea);
  const people2 = kit.crowd(convoy, 16, [-30, -5, 20, 5], 15.4, 8);

  // ---------------- the hook map ----------------
  mapMesh(scene);
  {
    const geo = new THREE.ConeGeometry(1.2, 3.4, 5), n = 2600;
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), n);
    const o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
    for (let a = 0; a < n * 6 && i < n; a++) {
      const x = -340 + r() * 680, z = -340 + r() * 680, y = mapLand(x, z); if (y < 2 || y > 24) continue;
      const s = 0.8 + r() * 1.0; o.position.set(MAP.x + x, MAP.y + y + 1.4 * s, MAP.z + z); o.scale.setScalar(s); o.updateMatrix();
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex([0x5e7d3c, 0x6f8f45, 0x4f6f35][Math.floor(r() * 3)])); i++;
    }
    im.count = i; im.castShadow = true; scene.add(im);
    for (let k = 0; k < 160; k++) { const a = r() * Math.PI * 2; let x = Math.cos(a) * (120 + r() * 40), z = Math.sin(a) * (120 + r() * 40); const y = mapLand(x, z); if (y < 0.8 || y > 6) continue; kit.box(scene, [2.2, 1.8, 2.2], 0xf3eee4, [MAP.x + x, MAP.y + y - 0.3, MAP.z + z]); }
  }
  const mapShips = [];
  for (let k = 0; k < 6; k++) { const s = steamer(kit, scene, [0x2b2b2b, 0x1f3c66, 0x7a2b2b][k % 3]); s.scale.setScalar(0.32); mapShips.push({ s, u0: [0.2, 0.08, 0.36, 0.5, 0.64, 0.8][k], v: 0.019 }); }
  const routeDash = [];
  { let tot = 0; for (let i = 0; i < ROUTE.length - 1; i++) tot += Math.hypot(ROUTE[i + 1][0] - ROUTE[i][0], ROUTE[i + 1][1] - ROUTE[i][1]);
    for (let s = 0; s < tot; s += 9) { const [x, z, h] = polyAt(ROUTE, s / tot); const m = kit.box(scene, [5, 0.3, 1.2], 0xe8402f, [MAP.x + x, 0.3, MAP.z + z], { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.5 }); m.rotation.y = h; routeDash.push({ m, u: s / tot }); } }
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(14, 1.4, 8, 32), kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.8 }));
  neckRing.rotation.x = Math.PI / 2; neckRing.position.set(MAP.x + 70, 5, MAP.z - 158); scene.add(neckRing);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.0); gus.visible = false;
  const hey = kit.bubble(scene, 'Hey!', [0, 0, 0], 2.6); hey.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); nextB.visible = false;
  const rings = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 24), kit.mat(0xffffff, { transparent: true, opacity: 0.8, unique: true })); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); rings.push(m); }
  const drops = []; for (let k = 0; k < 10; k++) { const m = kit.box(scene, [0.3, 0.3, 0.3], 0xdff3fb, [0, 0, 0], { center: true }); m.visible = false; drops.push({ m, a: k / 10 * Math.PI * 2, v: 3 + (k % 3) }); }

  // ---------------- HUD labels (camera-fixed, never in the caption band) ----------------
  const hud = [];
  const mkHud = (text, frac, ny, opts) => { const l = kit.label(scene, text, [0, 0, 0], frac * 2 * 20 * Math.tan(25 * Math.PI / 180), opts); l.visible = false; hud.push({ l, ny }); return l; };
  const TOP = 0.74, BOT = -0.72;
  const hLong = mkHud('THE LONG WAY ROUND', 0.075, BOT);
  const h6 = mkHud('ONLY 6 km OF LAND', 0.09, TOP);
  const h600 = mkHud('DIOLKOS · c. 600 BC', 0.085, TOP);
  const h67 = mkHud('AD 67', 0.11, TOP);
  const hAband = mkHud('ABANDONED', 0.075, BOT, { color: '#ffd0c4' });
  const h80 = mkHud('≈ 80 m OF ROCK', 0.1, TOP);
  const h1882 = mkHud('1882', 0.11, TOP);
  const h64 = mkHud('6.4 km', 0.09, BOT);
  const h75 = mkHud('75°', 0.13, TOP);
  const h25 = mkHud('25 m WIDE', 0.1, TOP);
  const h8 = mkHud('8 m DEEP', 0.08, BOT, { color: '#ffe08a' });
  const h1893 = mkHud('OPEN · 1893', 0.1, TOP);
  const h11 = mkHud('11 YEARS', 0.075, BOT);
  const h1923 = mkHud('1923', 0.08, BOT);
  const h41 = mkHud('41,000 m³', 0.11, TOP);
  const hClosed = mkHud('CLOSED', 0.12, TOP, { color: '#ff5a3c', stroke: '#ffffff' });
  const hSink = mkHud('SINKS 8 m', 0.1, TOP);
  const hTow = mkHud('TOWED THROUGH', 0.09, TOP);
  const title = mkHud('CORINTH CANAL', 0.12, 0.76);
  const subT = mkHud('Greece · 1893', 0.07, BOT);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const sec = t => { let i = 0; for (let k = 0; k < S.length; k++) if (S[k].t0 - 0.02 <= t) i = k; return i; };
  const overlays = [];
  const wA = (re, i, fb) => { const s = wordAt(re, T0(i)); return s != null && s < T1(i) ? s : T0(i) + fb; };
  const tSix = wA(/^six|^6/i, 0, 3.3), t600 = wA(/600|six/i, 1, 1.3), t67 = wA(/67|sixty/i, 6, 1.5), tAb = wA(/abandon/i, 6, 3.8), t80 = wA(/80|eighty/i, 7, 3.9);
  const t1882 = wA(/1882|eighteen/i, 8, 0.2), t64 = wA(/^6|^six/i, 8, 2.9), t75 = wA(/75|seventy/i, 10, 2.8), t25 = wA(/25|twenty/i, 11, 1.2), t8 = wA(/^eight|^8/i, 11, 3.0);
  const t1893 = wA(/1893|eighteen/i, 12, 2.2), t11 = wA(/11|eleven/i, 12, 0.2), t1923 = wA(/1923|nineteen/i, 14, 0.1), t41 = wA(/^41|forty/i, 14, 1.9), tSinks = wA(/sinks/i, 17, 2.1), tSinks2 = wA(/sinks/i, 18, 2.7), tTowed = wA(/towed/i, 19, 3.1);

  // ---------------- timeline ----------------
  const FOC = [[MAP.x, MAP.z], [-200, DZ], [-200, DZ], [-200, DZ], [-200, DZ], [0, 0], [NX, 0], [-150, 0], [0, 0], [WX, 0], [WX, 0], [30, 0], [-60, 0], [LX, 0], [LX, 0], [RX, 0], [BX, 0], [BX, 0], [BX, 0], [-60, 0], [BX - 100, 0], [BX, 0]];
  on(t => {
    overlays.forEach(o => { if (o.userData._bandP) { o.position.copy(o.userData._bandP); o.userData._bandP = null; } });
    const si = sec(t);
    const gk = prog(t, T0(20) - 0.2, 1.4);
    setGolden(gk);
    const [fx, fz] = FOC[si];
    sun.position.set(120 + 120 * gk, 200 - 140 * gk, 140); sun.target.position.set(fx, 0, fz); sun.position.add(V3(fx, 0, fz));

    // S0 map
    mapShips.forEach(({ s, u0, v }) => { const u = (u0 + v * t) % 1; const [x, z, h] = polyAt(ROUTE, u); s.position.set(MAP.x + x, 0, MAP.z + z); s.rotation.y = h; s.userData.anim(t); });
    routeDash.forEach(({ m, u }) => { m.visible = t < T0(1) && u < 0.1 + t * 0.3; });
    neckRing.visible = t < T0(1) && t > tSix - 0.4; if (neckRing.visible) { const k = 1 + 0.18 * Math.sin(t * 9); neckRing.scale.set(k * prog(t, tSix - 0.4, 0.4, ease.back), k * prog(t, tSix - 0.4, 0.4, ease.back), 1); }
    showPop(hLong, t, 0.5, T0(1)); showPop(h6, t, tSix, T0(1));

    wallRocks.visible = t >= digT0 + digDur * 0.95;
    // S1-S4 Diolkos
    const dOn = t >= T0(1) && t < T0(5);
    dio.visible = dOn; placeDio(t);
    road.forEach(({ g, x }) => { const ta = T0(1) + 0.15 + Math.max(0, x - (CX0 - 30)) / 45; g.visible = t >= ta; if (g.visible && t < T0(5)) kit.popScale(g, prog(t, ta, 0.35, ease.back)); else g.scale.setScalar(1); });
    showPop(h600, t, t600, T0(3));
    { const hp = haulers[19].getWorldPosition(V3(0, 0, 0)); heave.position.set(hp.x, hp.y + 2.4, hp.z - 0.5); showPop(heave, t, T0(4) + 0.6, T0(5)); }

    // S5-S6 plan line + Nero
    plan.forEach((m, n) => { const ta = T0(5) + 0.15 + n / plan.length * 1.1; m.visible = t >= ta && t < T0(8); if (m.visible) { kit.popScale(m, prog(t, ta, 0.3, ease.back)); m.material.emissiveIntensity = 0.4 + 0.6 * Math.max(0, Math.sin(t * 6 - n * 0.3)); } });
    nero.visible = t >= T0(6) && t < T0(8) + 1.0;
    diggers.forEach(({ g, arm, k }) => { const gone = tAb + 0.1 + k * 0.08; g.visible = t < gone + 0.25; if (g.visible) { g.scale.setScalar(1 - prog(t, gone, 0.25)); arm.rotation.z = -0.9 + 1.1 * Math.abs(Math.sin(t * 4 + k)); } });
    showPop(h67, t, t67, T0(7)); showPop(hAband, t, tAb, T0(7));

    // S7 crest survey
    survey.visible = t >= T0(5) && t < T0(8) + 0.6; flag.rotation.y = 0.4 * Math.sin(t * 5);
    showPop(h80, t, t80, T0(8));

    // S8 dig
    if (t < digT0) ter.userData.dig(() => 1e9, 'pre'); else if (t > digT0 + digDur) ter.userData.dig(() => BED, 'post');
    else ter.userData.dig(x => digLevel(x, t), Math.round(t * 30));
    const front = clamp((t - digT0) / (digDur * 0.6)) * (2 * XC + 20) - XC - 10;
    exc.forEach((e, k) => { const x = front - 14 - k * 9; const lv = Math.min(digLevel(x, t), ridge(x, 0)); e.visible = t >= T0(8) && t < T0(9); e.position.set(x, Math.max(lv, 0.5), [-6, 5, -2, 7, -7, 2][k]); e.rotation.y = Math.PI * (k % 2); e.userData.anim(t, k); });
    [...wagons, loco].forEach((g, k) => { const x = front - 30 - k * 4.4 + 0 * t; const z = -48; g.visible = t >= T0(8) && t < T0(9); g.position.set(x, H(x, z), z); });
    showPop(h1882, t, t1882, T0(9)); showPop(h64, t, t64, T0(9));

    // S9-S10 ghost wall
    const gOn = t >= T0(9) && t < T0(11);
    ghostPiv.visible = gOn; vref.visible = t >= T0(10) + 1.3 && t < T0(11); ghostPiv.rotation.x = 0.2618 * prog(t, T0(10) + 1.4, 1.3, ease.inOut);
    ghostMat.opacity = 0.75 * (1 - 0.5 * prog(t, T0(10) + 2.8, 0.8));
    fallers.forEach(f => { const ta = T0(9) + 0.3 + f.d, k = clamp((t - ta) / 1.3); f.m.visible = gOn && t >= ta && t < T0(10) + 1.6; f.m.position.set(f.x, lerp(f.y0, BED + 1, k * k), HB - 2 - 4 * k); f.m.rotation.set(t * 3, t * 2, 0); });
    showPop(h75, t, t75, T0(11));

    // S11 dims
    const dOn11 = t >= T0(11) && t < T0(12);
    kit.growRod(dimW, dOn11 ? prog(t, t25 - 0.2, 0.6, ease.out) : 0);
    kit.growRod(dimD, dOn11 ? prog(t, t8 - 0.2, 0.5, ease.out) : 0);
    dimCaps.forEach((c, n) => (c.visible = dOn11 && t > (n < 2 ? t25 : t8)));
    buoys.forEach((b, n) => { b.visible = t >= T0(9); b.position.y = -0.3 + 0.15 * Math.sin(t * 2 + n); });
    showPop(h25, t, t25, T0(12)); showPop(h8, t, t8, T0(12));

    // S12 steamer
    st.visible = t >= T0(12) && t < T0(13); const stx = -150 + 10 * (t - T0(12)); st.position.set(stx, 0, 0); st.userData.anim(t);
    rimCrowds.flat().forEach((p, n) => { p.visible = st.visible; p.position.y = H(p.position.x, p.position.z) + (st.visible ? Math.abs(Math.sin(t * 7 + n)) * 0.5 : 0); });
    showPop(h11, t, t11, T0(12) + 1.8); showPop(h1893, t, t1893, T0(13));

    // bridges exist from the modern era (S13+)
    hi.visible = t >= T0(13); subs.forEach(o => (o.g.visible = t >= T0(13)));
    hiCars.forEach(o => { if (o.c) { const dz = ((o.k * 17 + t * 14 * (o.k % 2 ? 1 : -1)) % 96 + 96) % 96 - 48; o.c.position.z = dz; } else o.train.position.z = ((t * 18) % 160) - 110; });

    // S13-S14 landslide
    slide.forEach(s => { const k = clamp((t - s.t) / 1.5); s.m.visible = t >= T0(13) && t < T0(16); if (!s.m.visible) return;
      if (t < s.t) { s.m.position.copy(s.p0); return; }
      const p = s.p0.clone().lerp(s.p1, ease.in(k)); p.y = lerp(s.p0.y, s.p1.y, k * k) + Math.sin(k * Math.PI) * 2; s.m.position.copy(p); s.m.rotation.set(s.rot + k * 6, k * 4, 0); });
    dust.forEach(d => { const k = clamp((t - d.t) / 2.2); d.m.visible = t >= d.t && t < T0(15) && k < 1; if (d.m.visible) { d.m.position.set(d.x, 1 + k * 10, d.z); d.m.scale.setScalar(2 + k * 9); d.m.material.opacity = 0.55 * (1 - k); } });
    showPop(h1923, t, t1923, T0(15)); showPop(h41, t, t41, T0(15));

    // S15 rope crews
    rope.visible = t >= T0(15) && t < T0(16); boom.visible = rope.visible;
    climbers.forEach(c => { const y = c.yc + 1.2 * Math.sin(t * 1.8 + c.k); c.p.position.set(c.x + 0.4 * Math.sin(t * 1.3 + c.k), y, wallZ(y) + 0.7); });
    anchors.forEach((a, n) => { const ta = T0(15) + 0.3 + n * 0.07; a.visible = rope.visible && t > ta; if (a.visible) kit.popScale(a, prog(t, ta, 0.25, ease.back)); });
    boom.children.forEach((b, n) => (b.position.y = -0.4 + 0.15 * Math.sin(t * 3 + n)));
    showPop(hClosed, t, T0(15) + 0.4, T0(16));

    // S16-S18 submersible bridge
    let deckY = 0.6;
    if (t >= T0(17) && t < T0(18)) deckY = lerp(0.6, -8, prog(t, tSinks - 0.3, 1.8, ease.inOut));
    if (t >= T0(18) && t < T0(19)) deckY = lerp(0.6, -8, prog(t, T0(18) + 2.2, 1.4, ease.inOut));
    sub.deck.position.y = deckY - 0.6;
    yt.visible = t >= T0(17) && t < T0(18); { const k = prog(t, tSinks + 1.2, T1(17) - tSinks - 0.9, ease.linear); yt.position.set(BX + 60 - 110 * k, 0, 2); yt.rotation.y = Math.PI; yt.userData.sail.rotation.y = 0.05 * Math.sin(t * 2); }
    showPop(hSink, t, tSinks, T0(18));

    // Gus
    let gOn2 = false;
    if (t >= T0(18) && t < T0(19)) {
      gOn2 = true; const k = prog(t, T0(18), 1.0, ease.out);
      const surf = Math.max(deckY + 0.4, -1.4);
      gus.position.set(BX + lerp(-22, 0, k), lerp(16, 0, k) + surf + (deckY < -1.8 ? 0.15 * Math.sin(t * 5) : 0), lerp(18, 2, k));
      gus.rotation.set(0, -0.8 + (deckY < -1.8 ? 0.2 * Math.sin(t * 3) : 0), 0); gus.userData.flap(t, k < 0.98);
      const tSplash = T0(18) + 2.2 + 1.4 * 0.45;
      rings.forEach((m, n) => { const kk = clamp((t - tSplash - n * 0.25) / 1.0); m.visible = kk > 0 && kk < 1; m.position.set(gus.position.x, 0.1, gus.position.z); m.scale.setScalar(1 + kk * 4); m.material.opacity = 0.8 * (1 - kk); });
      drops.forEach(d => { const kk = clamp((t - tSplash) / 0.7); d.m.visible = kk > 0 && kk < 1; d.m.position.set(gus.position.x + Math.cos(d.a) * kk * 2.2, 0.2 + d.v * kk - 6 * kk * kk, gus.position.z + Math.sin(d.a) * kk * 2.2); });
      hey.position.set(gus.position.x + 0.3, gus.position.y + 3.2, gus.position.z); showPop(hey, t, T0(18) + 3.1, T0(19));
    } else { rings.forEach(m => (m.visible = false)); drops.forEach(d => (d.m.visible = false)); hey.visible = false; }
    if (t >= T0(20) + 0.6) {
      gOn2 = true; const k = prog(t, T0(20) + 0.6, 1.6, ease.out);
      gus.position.set(BX + 4.3 + lerp(30, 0, k), 2.2 + lerp(25, 0, k), lerp(-25, 3, k)); gus.rotation.set(0, 2.6 + (k > 0.98 ? 0.2 * Math.sin(t * 2.5) : 0), 0); gus.userData.flap(t, k < 0.98);
      nextB.position.set(gus.position.x, gus.position.y + 3.0, gus.position.z); showPop(nextB, t, T0(21) + 0.4, 1e9);
    } else nextB.visible = false;
    gus.visible = gOn2;

    // S19 convoy
    convoy.visible = t >= T0(19) && t < T0(20); const cx = -140 + 7 * (t - T0(19)); convoy.position.set(cx, 0, 0); tg.userData.anim(t);
    people2.forEach((p, n) => (p.position.y = 15.4 + Math.abs(Math.sin(t * 4 + n)) * 0.2));
    showPop(hTow, t, tTowed, T0(20));

    // S20-S21 titles
    showPop(title, t, T0(20) + 0.5, T0(21) + 0.2); showPop(subT, t, T0(20) + 1.0, T0(21) + 0.2);
  });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) { o.material.depthTest = false; if (!hud.some(h => h.l === o)) overlays.push(o); } });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const occ = [ter];
  const clear = (a, b) => kit.isClear(occ, a, b, 2);
  // S0 hook: ride beside a ship down the coast, rising to see the narrow neck
  dir.follow(0, (t, u) => {
    const { s } = mapShips[0]; const p = s.position, h = s.rotation.y, fx = Math.cos(h), fz = -Math.sin(h);
    const nx = (p.x - MAP.x), nz = (p.z - MAP.z), nl = Math.hypot(nx, nz) || 1;
    const back = lerp(16, 50, ease.in(u)), out = lerp(10, 40, u), y = lerp(5, 105, ease.in(u));
    const pos = [p.x - fx * back + nx / nl * out, y, p.z - fz * back + nz / nl * out];
    const la = V3(p.x + fx * 20, 1.5, p.z + fz * 20).lerp(V3(MAP.x + 70, 0, MAP.z - 158), ease.inOut(clamp((u - 0.3) / 0.7)));
    return { pos, look: [la.x, la.y, la.z] };
  });
  // S1-S2 Diolkos: orbit the hauling team as the road builds ahead
  dir.follow(T0(1), (t, u) => {
    const x = cartX(t), y = H(x, DZ), a = lerp(-2.7, -0.2, u), rr = lerp(22, 13, u);
    const cx = x + 8, px = cx + Math.cos(a) * rr, pz = DZ + Math.sin(a) * rr;
    return { pos: [px, Math.max(H(px, pz), y) + lerp(7, 3.5, u), pz], look: [cx + 6 * u, y + 2.5, DZ] };
  });
  // S3-S4 down at the wheels, then up the line of haulers
  dir.follow(T0(3), (t, u) => {
    const x = cartX(t), y = H(x, DZ), px = x - 5 + 26 * ease.inOut(u), pz = DZ - 6.5 - 2 * u;
    return { pos: [px, Math.max(H(px, pz), H(px, DZ)) + 1.4 + 1.8 * u, pz], look: [px + 9, H(px + 9, DZ) + 1.2 + 0.6 * u, DZ] };
  });
  // S5 the plan line, high and sweeping
  dir.add({ t0: T0(5), from: { pos: [-300, 150, -150], look: [-120, 50, 0] }, to: { pos: [-110, 125, -120], look: [80, 50, 0] }, ease: ease.linear, push: 0.04, drift: 0.12 });
  // S6 Nero's trench
  dir.add({ t0: T0(6), orbit: { center: [NX, neroY, 0], radius: 34, radius2: 22, height: 15, height2: 7, a0: -2.2, a1: -0.9, lookY: 1 }, push: 0 });
  // S7 climb the ridge to the crest
  dir.follow(T0(7), (t, u) => {
    const k = ease.cruise(u), x = lerp(-360, -40, k), z = 30;
    const y = Math.max(ridge(x, z), ridge(x + 10, z), ridge(x + 20, z), ridge(x, z - 10), ridge(x, 0), 0) + lerp(5, 14, k);
    return { pos: [x, y, z], look: [lerp(-200, crestX + 4, k), lerp(25, crestY + 4, k), 0] };
  });
  // S8 chase the digging front
  dir.follow(T0(8), (t, u) => {
    const f = clamp((t - digT0) / (digDur * 0.95)) * (2 * XC + 20) - XC - 10;
    const cx = f - 62, cz = -16; return { pos: [cx, Math.max(ridge(cx, 0), ridge(f, 0), 0) + 52 - 8 * u, cz], look: [f + 6, Math.max(ridge(f, 0), 0) * 0.45, 0] };
  });
  // S9-S10 the wall, down in the cut
  dir.add({ t0: T0(9), from: { pos: [WX - 125, 5, -4], look: [WX + 5, 35, 13] }, to: { pos: [WX - 40, 16, -1], look: [WX + 5, 38, 14] }, ease: ease.linear, push: 0, drift: 0.06 });
  // S11 skim the water toward the dims
  dir.add({ t0: T0(11), from: { pos: [DXd - 130, 3.5, -8], look: [DXd - 40, 6, 4] }, to: { pos: [DXd - 24, 2.4, -6], look: [DXd + 4, -1, 1] }, ease: ease.linear, push: 0, drift: 0.12 });
  // S12 alongside the first steamer
  dir.follow(T0(12), (t, u) => { const sx = -150 + 10 * (t - T0(12)); return { pos: [sx + 30 - 24 * u, 4.5 + 1.5 * u, -11.6], look: [sx + 2 - 8 * u, 3 + 3 * u, 0] }; });
  // S13-S14 the landslide
  dir.add({ t0: T0(13), from: { pos: [LX - 75, 3, -7], look: [LX - 10, 40, 22] }, to: { pos: [LX - 28, 12, -5], look: [LX, 46, 24] }, ease: ease.linear, push: 0, drift: 0.1 });
  dir.add({ t0: T0(14), from: { pos: [LX - 24, 7, -8], look: [LX, 30, 20] }, to: { pos: [LX - 88, 10, -6], look: [LX - 4, 6, 6] }, ease: ease.linear, push: 0, drift: 0.12 });
  // S15 rope crews on the south wall
  dir.add({ t0: T0(15), from: { pos: [RX + 34, 7, 6], look: [RX + 6, 28, -18] }, to: { pos: [RX + 4, 13, 5], look: [RX - 10, 34, -20] }, ease: ease.linear, push: 0, drift: 0.1 });
  // S16-S17 the submersible bridge sinks, the yacht sails over
  dir.add({ t0: T0(16), orbit: { center: [BX, 0, 0], radius: 40, radius2: 17, height: 20, height2: 4.5, a0: 0.6, a1: 2.6, lookY: -1 }, push: 0, drift: 0 });
  // S18 Gus gag
  dir.add({ t0: T0(18), orbit: { center: [BX, 0, 2], radius: 11, radius2: 7, height: 6, height2: 2.4, a0: 2.2, a1: 0.9, lookY: 1.4 }, push: 0 });
  // S19 tug + cruise ship between the walls
  dir.follow(T0(19), (t, u) => { const cx = -140 + 7 * (t - T0(19)); return { pos: [cx + 92 - 46 * ease.inOut(u), 3 + 5 * u, -10.4], look: [cx + 52 - 30 * u, 10 + 10 * u, 0] }; });
  // S20-S21 golden reveal down the canal, settling on Gus
  dir.add({ t0: T0(20), from: { pos: [BX + 90, 110, 30], look: [BX - 200, 20, 0] }, to: { pos: [BX + 16, 7, 11], look: [BX + 2, 3, 1] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // checks: close shots must not be blocked by the terrain
  [[[WX - 125, 5, -4], [WX + 5, 35, 13]], [[LX - 75, 3, -7], [LX - 10, 40, 22]], [[RX + 34, 7, 6], [RX + 6, 28, -18]], [[BX + 8.8, 4.5, -14.6], [BX, -1, 0]], [[BX + 16, 7, 11], [BX + 2, 3, 1]]]
    .forEach(([a, b], n) => { if (!clear(a, b)) console.error('corinth: blocked shot check', n); });

  // band keeper + HUD labels: runs after the camera is placed
  const baseApply = dir.apply.bind(dir);
  const f = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3();
  dir.apply = t => {
    const i = baseApply(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(f); up.setFromMatrixColumn(camera.matrixWorld, 1);
    const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    hud.forEach(({ l, ny }) => { if (!l.visible) return; const Dd = 20; l.position.copy(camera.position).addScaledVector(f, Dd).addScaledVector(up, ny * Dd * tf); });
    const BAND = 0.2;
    overlays.forEach(o => {
      if (!o.visible) return;
      v.copy(o.position).sub(camera.position); const d = v.dot(f); if (d <= 1) return;
      const half = d * tf, y = v.dot(up), h = o.scale.y, cy = o.center.y;
      const b = (y - cy * h) / half, tp = (y + (1 - cy) * h) / half;
      if (tp < -BAND || b > BAND) return;
      const dy = (b + tp) / 2 >= -0.05 ? (BAND - b + 0.02) * half : (-BAND - tp - 0.02) * half;
      o.userData._bandP = o.position.clone(); o.position.addScaledVector(up, dy);
    });
    return i;
  };

  // punch-zooms on punchlines and numbers
  dir.punch([tSix, t600, T0(3), t67, t80, t1882, t64, T0(9), t75, t25, t8, t1893, t41, tSinks, T0(16), tSinks2, tTowed, T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, tSix, t600, T0(4) + 0.6, t67, t80, t1882, t75, t25, t8, t1893, t41, T0(15) + 0.4, tSinks, T0(18) + 3.1, tTowed, T0(20) + 0.5, T0(21) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(14) + 0.9, type: 'thud' }, { t: T0(14) + 1.8, type: 'thud' }, { t: T0(18) + 2.8, type: 'thud' }, { t: T0(10) + 2.7, type: 'ding' }, { t: T0(17) + 2.0, type: 'ding' });

  console.error(`corinth: ${road.length} road segs, ${slide.length} slide rocks`);
  return { director: dir, update: t => updaters.forEach(fn => fn(t)), sfx };
}

// Krämerbrücke (Erfurt) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. River along Z (flows +Z). Bridge along X at z = 0. Water y = 0, street level y = BANK.
import { BANK, RW, XB, ZB, ZR, ARCH, SEG, hash, segShape, archRing, boxes, prisms, prismGeo, bridgeHouse, town, stall, cart, rowboat, withFollow, PLASTER, ROOFC, AWN } from './lib.js';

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
  const at = (re, after = 0, before = 1e9) => (W.find(w => w.s >= after && w.s < before && re.test(w.w)) || {}).s;
  scene.fog.near = 300; scene.fog.far = 1300;
  camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 700 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const DM = new THREE.Object3D();
  const hud = (o, d, yF, hF, xF = 0.5) => {
    camera.updateMatrixWorld(); const th = Math.tan(camera.fov * Math.PI / 360), tv = th / camera.aspect;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    o.position.copy(camera.position).addScaledVector(f, d).addScaledVector(up, (0.5 - yF) * 2 * d * tv).addScaledVector(rt, (xF - 0.5) * 2 * d * th);
    const H = hF * 2 * d * tv, b = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const asp = b.x / b.y; b.set(asp * H, H, 1);
  };

  // word times
  const wSqueeze = at(/squeeze/i, 0) ?? 3.1;
  const wStalls = at(/stalls/i, T0(1)) ?? T0(1) + 1.8;
  const wFire = at(/fire/i, T0(2)) ?? T1(2) - 0.4;
  const wCatch = at(/catching/i, T0(2)) ?? T1(2) - 0.8;
  const w1175 = at(/1175|eleven/i, T0(3)) ?? T0(3) + 1.2;
  const w1222 = at(/1222|twelve/i, w1175 + 0.3) ?? T0(3) + 2.6;
  const w1293a = at(/1293|twelve/i, w1222 + 0.3) ?? T1(3) - 0.6;
  const w1293 = at(/1293|twelve/i, T0(4)) ?? T0(4) + 1.1;
  const wTown = at(/town/i, T0(4)) ?? T0(4) + 2.3;
  const wWhole = at(/whole/i, T0(4)) ?? T1(4) - 0.8;
  const wStone = at(/stone/i, T0(5)) ?? T0(5) + 0.8;
  const wSix = at(/six|^6/i, T0(5)) ?? T0(5) + 1.6;
  const w1325 = at(/1325|thirteen/i, T0(5)) ?? T1(5) - 1.0;
  const w1472 = at(/1472|fourteen/i, T0(6)) ?? T0(6) + 2.2;
  const wFire2 = at(/fire/i, T0(6)) ?? T1(6) - 1.3;
  const wAway = at(/away/i, T0(6)) ?? T1(6) - 0.4;
  const wMerch = at(/merchants/i, T0(7)) ?? T0(7) + 2.4;
  const w62 = at(/^62|sixty/i, T0(8)) ?? T0(8) + 0.4;
  const w1486 = at(/1486|fourteen/i, T0(8)) ?? T1(8) - 1.0;
  const wShops = at(/shops/i, T0(9)) ?? T0(9) + 0.1;
  const wFam = at(/families/i, T0(9)) ?? T0(9) + 1.1;
  const wChurch = at(/church/i, T0(11)) ?? T0(11) + 0.7;
  const wCramped = at(/cramped/i, T0(12)) ?? T0(12) + 1.4;
  const w62b = at(/^62|sixty/i, T0(13)) ?? T0(13) + 0.1;
  const w32 = at(/^32|thirty/i, T0(13)) ?? T0(13) + 1.5;
  const wPeople = at(/people/i, T0(13)) ?? T0(13) + 2.6;
  const wGrabs = at(/grabs/i, T0(14)) ?? T0(14) + 3.0;
  const wSwings = at(/swing/i, T0(14)) ?? T1(14) - 0.6;
  const wRiver = at(/river/i, T0(15)) ?? T0(15) + 0.4;
  const wDown = at(/down/i, T0(15)) ?? T0(15) + 2.2;
  const wLongest = at(/longest/i, T0(16)) ?? T0(16) + 1.6;

  // ---------------- water, quays, banks ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * RW + 2, 1400), kit.mat(P.water, { roughness: 0.35, metalness: 0.1 })); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  { const quay = []; for (const s of [-1, 1]) quay.push({ p: [s * (RW + 1.5), (BANK - 4) / 2, 0], s: [3, BANK + 4, 1400], c: 0x9c8a6a }); boxes(scene, quay); }
  { const list = [], r = rng(3), STO = [0xd9c7a0, 0xa8946c, 0xc9b58c, 0x9a8660, 0xbfa97e];
    for (const s of [-1, 1]) for (let row = 0; row < 6; row++) { const y = -0.4 + row * 1.0; for (let z = -330 + (row % 2) * 1.2; z < 260; z += 2.4) { if (Math.abs(z) < ZB + 0.5) continue; list.push({ p: [s * (RW + 0.02), y + 0.5, z], s: [0.3 + r() * 0.12, 0.92, 2.3], c: STO[Math.floor(r() * 5)] }); } }
    boxes(scene, list); }
  // moored boats + posts + weed along both quays upstream (hook detail)
  { const list = [], r = rng(17), HULL = [0x7a5434, 0x5f4a36, 0x8a6a44, 0x3f5f4a, 0x2f4f6a, 0x6a4a2a];
    for (const s of [-1, 1]) for (let z = -320; z < -20; z += 3.4 + r() * 5) {
      if (r() < 0.5) { const L = 3.6 + r() * 2.4; list.push({ p: [s * (RW - 1.0), 0.15, z], s: [1.5, 0.7, L], c: HULL[Math.floor(r() * 6)] }, { p: [s * (RW - 1.0), 0.52, z], s: [1.2, 0.08, L - 0.4], c: 0xc8a878 }); z += L; }
      list.push({ p: [s * (RW - 0.25), 1.4, z], s: [0.28, 3.6, 0.28], c: 0x3a2f25 });
      for (let k = 0; k < 3; k++) list.push({ p: [s * (RW - 0.3), 0.25, z + r() * 3], s: [0.4, 0.5 + r() * 0.6, 0.6 + r()], c: [0x4f6f3a, 0x5f7f42, 0x3f5f30][k] });
    }
    boxes(scene, list); }
  for (const s of [-1, 1]) { const g = kit.box(scene, [700, 1, 1400], 0xcfc2a6, [s * (RW + 3 + 350), BANK - 1, 0]); g.receiveShadow = true; }
  // distant green hills
  { const r = rng(9), hm = [0x86b86a, 0x7fae63, 0x92bf74].map(c => kit.mat(c, { roughness: 1 }));
    for (let n = 0; n < 40; n++) { const a = n / 40 * Math.PI * 2 + r() * 0.1, d = 560 + r() * 300, rad = 160 + r() * 160; const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hm[n % 3]); m.scale.y = 0.3 + r() * 0.25; m.position.set(Math.cos(a) * d, BANK - 2, Math.sin(a) * d); scene.add(m); } }
  // ripples
  const NRP = 5000, ripM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.05, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8f4fa, roughness: 0.5 }), NRP); ripM.frustumCulled = false; scene.add(ripM);
  const ripples = []; { const r = rng(4); for (let n = 0; n < NRP; n++) ripples.push({ x: (r() - 0.5) * 2 * (RW - 1), z0: r() * 560, v: 0.8 + r() * 1.2, s: 0.5 + r() * 1.4, ph: r() * 6 }); }

  // ---------------- the old town on both banks ----------------
  const tw = [];
  { const r = rng(21);
    // houses rising straight from the quay walls (upstream both banks, downstream east bank)
    for (const s of [-1, 1]) for (let z = -330; z < (s > 0 ? 260 : -ZB - 4); z += 11 + Math.floor(r() * 4)) { if (Math.abs(z) < ZB + 8) continue; tw.push({ x: s * (RW + 6), z: z + 5, w: 10 + r() * 2, d: 11, h: 9 + Math.floor(r() * 3) * 2.9, r: Math.PI / 2 }); }
    // west bank downstream: set back behind a promenade
    for (let z = ZB + 14; z < 260; z += 13) tw.push({ x: -RW - 26, z: z + 5, w: 12, d: 11, h: 9 + Math.floor(r() * 3) * 2.9, r: Math.PI / 2 });
    // streets leading off the bridge ends
    for (const s of [-1, 1]) for (let x = XB + 22; x < XB + 140; x += 11 + Math.floor(r() * 3)) for (const zs of [-1, 1]) tw.push({ x: s * x, z: zs * 10.5, w: 10, d: 12, h: 9 + Math.floor(r() * 3) * 2.9, r: 0 });
    // filler blocks
    for (let x = -RW - 20; x > -380; x -= 20) for (let z = -300; z < 300; z += 20) { if (Math.abs(z) < 24 || (x > -RW - 40 && z > ZB) || r() > 0.82) continue; tw.push({ x: x - 14 + r() * 3, z: z + r() * 3, w: 13 + r() * 5, d: 11 + r() * 4, h: 9 + Math.floor(r() * 3) * 2.9, r: r() < 0.5 ? 0 : Math.PI / 2 }); }
    for (let x = RW + 20; x < 380; x += 20) for (let z = -300; z < 300; z += 20) { if (Math.abs(z) < 24 || r() > 0.82) continue; tw.push({ x: x + 14 + r() * 3, z: z + r() * 3, w: 13 + r() * 5, d: 11 + r() * 4, h: 9 + Math.floor(r() * 3) * 2.9, r: r() < 0.5 ? 0 : Math.PI / 2 }); }
  }
  town(scene, tw, 0);
  // cobbled streets off the bridge ends
  for (const s of [-1, 1]) kit.box(scene, [140, 0.1, 9], 0x8e8a84, [s * (XB + 70), BANK - 0.02, 0]);
  // promenade trees + balustrade on the west bank downstream (final shot)
  { const list = [];
    list.push({ p: [-RW - 0.45, BANK + 0.98, 80], s: [0.55, 0.16, 150], c: 0xd8c9a4 }, { p: [-RW - 0.45, BANK + 0.08, 80], s: [0.6, 0.16, 150], c: 0xcdbd96 });
    for (let z = ZB + 2; z < 155; z += 0.55) list.push({ p: [-RW - 0.45, BANK + 0.5, z], s: [0.24, 0.8, 0.24], c: 0xdccca6 });
    boxes(scene, list); }
  for (let z = ZB + 10; z < 150; z += 9) kit.tree(scene, [-RW - 9, BANK - 0.5, z], 1.5);
  const bankPeople = []; { const r = rng(31); for (let n = 0; n < 24; n++) { const p = kit.person(scene, [0, BANK, 0], 1); bankPeople.push({ p, x: -RW - 4 - r() * 8, z0: r() * 120, v: (r() < 0.5 ? -1 : 1) * (0.8 + r() * 0.6) }); } }

  // ---------------- wooden bridge (S0-S4) ----------------
  const wood = new THREE.Group(); scene.add(wood);
  const WD = BANK - 0.5;
  const planks = []; { const r = rng(5); for (let x = -50; x < 50; x += 1.0) planks.push({ x: x + 0.5, c: [0x8a6440, 0x7d5a38, 0x96704a, 0x6f5032][Math.floor(r() * 4)], r1: r(), r2: r() }); }
  const plankM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.96, 0.3, 8.4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), planks.length); plankM.castShadow = plankM.receiveShadow = true; plankM.frustumCulled = false; wood.add(plankM);
  { const c = new THREE.Color(); planks.forEach((p, i) => plankM.setColorAt(i, c.setHex(p.c))); }
  { const list = []; for (let x = -44; x <= 44; x += 5.5) for (const z of [-3.6, -1.2, 1.2, 3.6]) list.push({ p: [x, WD / 2 - 0.6, z], s: [0.45, WD + 1.0, 0.45], c: 0x5a4430 });
    for (let x = -44; x <= 44; x += 5.5) list.push({ p: [x, WD - 0.5, 0], s: [0.5, 0.5, 8.4], c: 0x4e3a28 });
    for (const z of [-4.1, 4.1]) { list.push({ p: [0, WD + 1.1, z], s: [100, 0.14, 0.14], c: 0x6a4c32 }); for (let x = -49; x <= 49; x += 2) list.push({ p: [x, WD + 0.55, z], s: [0.14, 1.1, 0.14], c: 0x6a4c32 }); }
    boxes(wood, list); }
  const woodStalls = []; { let n = 0; for (let x = -40; x <= 40; x += 6.5) for (const s of [-1, 1]) { const g = stall(kit, scene, AWN[n % AWN.length], n); g.position.set(x + s * 1.2, WD + 0.15, s * 3.0); g.rotation.y = s > 0 ? Math.PI : 0; woodStalls.push({ g, x, s, n: n++ }); } }
  const deckPeople = []; { const r = rng(61); for (let n = 0; n < 30; n++) { const p = kit.person(scene, [0, WD, 0], 1); deckPeople.push({ p, x0: r() * 110, z: (r() - 0.5) * 3.2, v: (r() < 0.5 ? -1 : 1) * (1.0 + r() * 0.5) }); } }
  const carts = [0, 1, 2].map(n => cart(kit, scene, [0x8a6440, 0x6f5032, 0x9a7048][n]));
  const banners = []; for (const x of [-50, -30, -10, 10, 30, 50]) for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(x, WD, s * 4.6); scene.add(g); kit.rod(g, [0, 0, 0], [0, 6, 0], 0.08, 0x5a3e28); kit.box(g, [1.6, 2.2, 0.08], s > 0 ? 0xf2c14e : 0x3a5f8a, [0.85, 3.4, 0]); g.visible = false; banners.push(g); }

  // ---------------- the stone bridge, six segments ----------------
  const stoneMat = kit.mat(0xcbb48a, { roughness: 0.92 });
  const segs = ARCH.map((a, k) => {
    const g = new THREE.Group(); scene.add(g);
    const geo = new THREE.ExtrudeGeometry(segShape(SEG[k], SEG[k + 1], a), { depth: 2 * ZB, bevelEnabled: false, curveSegments: 4 }); geo.translate(0, 0, -ZB);
    const m = new THREE.Mesh(geo, stoneMat); m.castShadow = m.receiveShadow = true; g.add(m);
    const list = []; archRing(a, 13).forEach((v, j) => { for (const s of [-1, 1]) list.push({ p: [v.x, v.y, s * (ZB + 0.08)], s: [0.95, 1.1, 0.3], rz: v.ang + Math.PI / 2, c: j % 2 ? 0xdcc89c : 0xbfa77a }); });
    // cutwaters at the piers (upstream pointed), stone courses on the faces
    if (k > 0) for (const s of [-1, 1]) list.push({ p: [SEG[k], 0.8, s * (ZB + 1.1)], s: [2.4, 4.2, 2.4], r: Math.PI / 4, c: 0xbfa77a });
    const r = rng(40 + k); for (const s of [-1, 1]) for (let y = 0.6; y < BANK - 0.5; y += 1.1) for (let x = SEG[k] + 0.6; x < SEG[k + 1] - 0.6; x += 1.8 + r()) { if (Math.abs(x - a.cx) < a.half + 0.9 && y < a.spring + a.rise + 0.6) continue; if (r() < 0.55) list.push({ p: [x, y, s * (ZB + 0.05)], s: [1.5, 0.9, 0.14], c: [0xd8c296, 0xb9a074, 0xc7b083][Math.floor(r() * 3)] }); }
    boxes(g, list);
    return g;
  });
  // stone deck lane cobbles + string course
  const deckG = new THREE.Group(); scene.add(deckG);
  { const list = [], r = rng(6), SE = [0x8e8a84, 0x7f7b75, 0x99948c, 0x86827b];
    for (let x = -XB - 30; x < XB + 30; x += 0.9) for (let z = -ZR + 0.45; z < ZR - 0.3; z += 0.9) list.push({ p: [x + (Math.round(z / 0.9) % 2) * 0.45, BANK + 0.05, z], s: [0.82, 0.1, 0.82], c: SE[Math.floor(r() * 4)] });
    boxes(deckG, list, { shadow: false });
    const sc = []; for (const s of [-1, 1]) sc.push({ p: [0, BANK - 0.2, s * (ZB + 0.15)], s: [2 * XB, 0.4, 0.35], c: 0xdcc89c }); boxes(deckG, sc); }
  // stalls on the stone deck (S6), two rows each side
  const stoneStalls = []; { let n = 0; for (let x = -52; x <= 52; x += 5.2) for (const s of [-1, 1]) for (const zz of [ZR + 1.3, ZR + 5.5]) { const g = stall(kit, scene, AWN[(n + 2) % AWN.length], n); g.position.set(x + (zz > 5 ? 2.6 : 0), BANK, s * zz); g.rotation.y = s > 0 ? Math.PI : 0; stoneStalls.push({ g, x, s, n: n++ }); } }

  // ---------------- houses: 62 narrow (31 a side) then 32 merged (16 a side) ----------------
  const litMat = new THREE.MeshStandardMaterial({ color: 0x3e4550, roughness: 0.4, emissive: 0xff9a30, emissiveIntensity: 0 });
  const NN = 31, NW = (2 * XB - 2) / NN;
  const narrow = [], merged = [];
  for (const s of [-1, 1]) for (let i = 0; i < NN; i++) { const xc = -XB + 1 + (i + 0.5) * NW; narrow.push({ ...bridgeHouse(kit, scene, xc, NW, s, i * 2 + (s > 0 ? 1 : 0), litMat), i }); }
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) { const i0 = 2 * k, i1 = Math.min(NN - 1, 2 * k + 1), x0 = -XB + 1 + i0 * NW, x1 = -XB + 1 + (i1 + 1) * NW;
    merged.push({ ...bridgeHouse(kit, scene, (x0 + x1) / 2, x1 - x0, s, 200 + k * 2 + (s > 0 ? 1 : 0), litMat, { storeys: hash(k, s + 5) < 0.45 && Math.abs((x0 + x1) / 2 - 6) > 16 ? 3 : 2 }), k }); }
  merged.forEach(h => (h.g.visible = false));
  // flower boxes under river-side windows (S13)
  const flowers = []; for (const h of merged) { const g = new THREE.Group(); h.g.add(g); const nw = Math.max(1, Math.round(h.w / 1.9));
    for (let i = 0; i < nw; i++) { const x = -h.w / 2 + (i + 0.5) * h.w / nw; kit.box(g, [0.95, 0.3, 0.35], 0x6a4a2a, [x, 3.2 + 0.6, h.s * (ZB + 0.45 + 0.3)]); kit.box(g, [0.9, 0.35, 0.3], [0xe85d75, 0xf2c14e, 0xe8702a, 0xd94a8c][(i + h.k) % 4], [x, 3.2 + 0.9, h.s * (ZB + 0.45 + 0.3)]); }
    g.visible = false; flowers.push(g); }
  // hanging signs along the lane (generic plates, no words)
  const signs = []; { const r = rng(77); for (let x = -50; x < 52; x += 7.3) { if (Math.abs(x - 6) < 4) continue; const s = r() < 0.5 ? -1 : 1; const g = new THREE.Group(); g.position.set(x, BANK + 4.6, s * (ZR - 0.45)); scene.add(g);
    kit.rod(g, [0, 0, 0], [0, 0, -s * 1.3], 0.05, 0x2a2a2a); const pl = new THREE.Group(); pl.position.set(0, 0, -s * 1.0); g.add(pl); kit.rod(pl, [0, 0, 0], [0, -0.4, 0], 0.03, 0x2a2a2a); kit.box(pl, [0.08, 0.8, 0.8], AWN[Math.floor(r() * 6)], [0, -1.2, 0]);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), kit.mat(0xf2efe6)); dot.rotation.z = Math.PI / 2; dot.position.set(0, -0.8, 0); pl.add(dot);
    signs.push({ g, pl, ph: r() * 6 }); } }
  // Gus's sign: bracket under the eaves, long chain, plate = swing seat
  const GX = 6, PIV = new THREE.Vector3(GX, BANK + 13, 0), CH = 4.3;
  const gsign = new THREE.Group(); scene.add(gsign);
  kit.rod(gsign, [GX, PIV.y, -6.0], [GX, PIV.y, 6.0], 0.1, 0x2a2a2a);
  const pend = new THREE.Group(); pend.position.copy(PIV); gsign.add(pend);
  for (const x of [-0.55, 0.55]) kit.rod(pend, [0, 0, 0], [x, -CH, 0], 0.035, 0x3a3a3a);
  kit.box(pend, [1.4, 0.9, 0.1], 0x3a5f8a, [0, -CH - 0.9, 0]);
  kit.box(pend, [1.5, 0.08, 0.14], 0x2a2a2a, [0, -CH, 0]);
  { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 12), kit.mat(0xf2c14e)); d.rotation.x = Math.PI / 2; d.position.set(0, -CH - 0.45, 0); pend.add(d); }
  gsign.visible = false;
  const walkers = []; { const r = rng(62); for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, BANK, 0], 1); walkers.push({ p, x0: r() * 140, z: (r() - 0.5) * 3.0, v: (r() < 0.5 ? -1 : 1) * (1.0 + r() * 0.5) }); } }

  // churches at both ends (S11): tower with gateway over the lane + a nave
  const church = (sx) => {
    const g = new THREE.Group(); g.position.set(sx * (XB + 5), BANK, 0); scene.add(g);
    kit.box(g, [7, 24, 8], 0xd7c7a2, [0, 0, 0]);
    kit.box(g, [7.2, 4.6, 3.4], 0x2a2420, [0, 0, 0]); for (const z of [-1.9, 1.9]) kit.box(g, [7.3, 0.5, 0.5], 0xbfa77a, [0, 4.6, z * 0]);
    for (let k = 0; k < 3; k++) { kit.box(g, [7.15, 2.2, 1.0], 0x3e4550, [0, 17, -2.2 + k * 2.2]); }
    const sp = new THREE.Mesh(new THREE.ConeGeometry(4.6, 11, 4), kit.mat(0x5d6f78)); sp.rotation.y = Math.PI / 4; sp.position.set(0, 24 + 5.5, 0); sp.castShadow = true; g.add(sp);
    kit.box(g, [18, 11, 10], 0xdccca8, [sx * 12, 0, -9.5]);
    const nr = new THREE.Mesh(prismGeo, kit.mat(0x8c4330)); nr.scale.set(18.4, 6, 10.8); nr.position.set(sx * 12, 11, -9.5); nr.castShadow = true; g.add(nr);
    for (let k = 0; k < 4; k++) kit.box(g, [1.4, 4.2, 0.12], 0x3e4550, [sx * (5.5 + k * 4), 4, -4.45]);
    g.visible = false; return g;
  };
  const churchW = church(-1), churchE = church(1);

  // flames + smoke
  const NFL = 260, flM = new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 1.8, 6).translate(0, 0.9, 0), new THREE.MeshStandardMaterial({ color: 0xffa030, emissive: 0xff6a10, emissiveIntensity: 1.6, roughness: 0.6 }), NFL); flM.frustumCulled = false; scene.add(flM);
  const NSM = 160, smM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xb9b2aa, roughness: 1, flatShading: true }), NSM); smM.frustumCulled = false; scene.add(smM);
  const flSrcW = [], flSrcS = []; { const r = rng(88);
    for (let k = 0; k < NFL; k++) flSrcW.push({ x: -46 + r() * 92, z: (r() - 0.5) * 8, y: WD + 0.2, s: 0.6 + r() * 1.0, ph: r() * 6 });
    for (let k = 0; k < NFL; k++) { const st = stoneStalls[Math.floor(r() * stoneStalls.length)]; flSrcS.push({ x: st.g.position.x + (r() - 0.5) * 2.4, z: st.g.position.z + (r() - 0.5) * 1.2, y: BANK + 0.6 + r() * 1.5, s: 0.7 + r() * 1.0, ph: r() * 6, st }); } }
  const smSrc = []; { const r = rng(89); for (let k = 0; k < NSM; k++) smSrc.push({ x: -46 + r() * 92, z: (r() - 0.5) * 10, ph: r(), s: 1 + r() * 1.6, dx: (r() - 0.5) * 3 }); }
  const bump = (t, t0, up = 0.25, hold = 0.55, down = 0.35) => (t < t0 || t > t0 + up + hold + down) ? 0 : t < t0 + up ? (t - t0) / up : t < t0 + up + hold ? 1 : 1 - (t - t0 - up - hold) / down;
  const burnW = t => {   // wooden bridge fire intensity
    if (t < wCatch - 0.6 || t >= T0(4)) return 0;
    if (t < T0(3)) return clamp((t - (wCatch - 0.6)) / 0.9) * (1 - clamp((t - (T0(3) - 0.5)) / 0.4));
    return Math.max(bump(t, w1175 - 0.15), bump(t, w1222 - 0.15), bump(t, w1293a - 0.15, 0.25, 0.4, 0.3));
  };
  const burnS = t => (t < wFire2 - 1.4 || t >= T0(7)) ? 0 : clamp((t - (wFire2 - 1.4)) / 0.8) * (1 - clamp((t - (wAway + 0.1)) / 0.4));
  // rebuild pop after each wooden fire: 0 = standing, 1 = charred/sagging
  const charW = t => burnW(t);

  // boats on the river
  const boats = [0, 1, 2].map(n => rowboat(kit, scene, [0x7a5434, 0x3f5f4a, 0x2f4f6a][n]));

  // labels
  const L = (txt, h = 4, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, o); s.visible = false; return s; };
  const lblYear = ['1175', '1222', '1293'].map(x => L(x));
  const lbl1293 = L('1293'), lbl6 = L('6 ARCHES', 4, { color: '#ffd84a' }), lbl1325 = L('1325'), lbl1472 = L('1472');
  const lbl62 = L('62 HOUSES'), lbl1486 = L('1486', 4, { color: '#ffd84a' });
  const lbl62b = L('62'), lbl32 = L('32', 4, { color: '#ffd84a' });
  const title = L('KRÄMERBRÜCKE', 5.6), sub = L('Erfurt · 1325', 4);

  // Gus
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const bubRiver = kit.bubble(scene, 'River!', [0, 0, 0], 1.3); bubRiver.visible = false;
  const bubGone = kit.bubble(scene, 'Gone.', [0, 0, 0], 1.1); bubGone.visible = false;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5); bubNext.visible = false;
  const GFX = -RW - 0.45, GFY = BANK + 1.06, GFZ = 30;
  function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } }); }
  function unfold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) c.scale.set(1, 1, 1); }); }

  // pendulum angle (S14-S15): apex on the + side at the word "river"
  const AMAX = 1.9, OM = 2 * Math.PI / 3.2;
  const swingA = t => (t < wGrabs + 0.5 ? 0 : AMAX * ease.inOut(clamp((t - (wGrabs + 0.5)) / Math.max(0.5, wRiver - wGrabs - 0.6))));
  const theta = t => swingA(t) * Math.cos(OM * (t - wRiver));
  const gusSwingPos = t => { const th = theta(t); return new THREE.Vector3(PIV.x + Math.sin(th) * (CH - 0.1), PIV.y - Math.cos(th) * (CH - 0.1), 0); };

  // ---------------- timeline ----------------
  const houseRise = h => wMerch - 0.4 + (h.xc + XB) / (2 * XB) * 1.5 + (h.s > 0 ? 0.08 : 0);
  const mergeT = h => wCramped - 0.3 + (h.xc + XB) / (2 * XB) * 2.0 + (h.s > 0 ? 0.1 : 0);
  on(t => {
    dir.apply(t);
    setGolden(prog(t, T0(16) - 0.3, 1.4));
    // ripples
    ripples.forEach((f, n) => { const z = -330 + ((f.z0 + t * f.v) % 560); const ok = !(Math.abs(z) < ZB + 1 && Math.abs(f.x) < RW); DM.position.set(f.x + Math.sin(t + f.ph) * 0.3, 0.03, z); DM.rotation.set(0, Math.sin(f.ph) * 0.3, 0); DM.scale.set(ok ? f.s : 0, 1, ok ? 1 : 0); DM.updateMatrix(); ripM.setMatrixAt(n, DM.matrix); }); ripM.instanceMatrix.needsUpdate = true;
    boats.forEach((b, n) => { const z = -260 + ((t * 2.2 + n * 70) % 240) - (n === 2 ? 0 : 0); b.position.set([-30, 22, -8][n], 0.1, n === 2 ? 30 + ((t * 2 + 20) % 120) : z); b.rotation.y = 0; b.userData.row(t + n); });
    bankPeople.forEach((w, n) => { const z = ZB + 4 + (((w.z0 + w.v * t * 1.5) % 120) + 120) % 120; w.p.position.set(w.x, BANK + 0.06 + Math.abs(Math.sin(t * 7 + n)) * 0.06, z); w.p.visible = !(t >= T0(18) && Math.abs(z - GFZ) < 4); });

    // wooden bridge: standing S0-S4, planks fly off at "whole bridge"
    const woodOn = t < T0(5);
    wood.visible = woodOn;
    const ch = charW(t), fly = prog(t, wWhole - 0.6, 1.6, ease.in);
    if (woodOn) { const c = new THREE.Color(); planks.forEach((p, i) => { const sag = ch * (0.3 + p.r1 * 0.9), f = clamp(fly * 1.4 - p.r2 * 0.4);
        DM.position.set(p.x, WD + 0.15 - sag + f * (8 + p.r1 * 14), 0); DM.rotation.set(f * p.r2 * 3, 0, sag * (p.r2 - 0.5) * 0.4 + f * p.r1 * 2); DM.scale.setScalar(f > 0.95 ? 0.001 : 1); DM.updateMatrix(); plankM.setMatrixAt(i, DM.matrix);
        plankM.setColorAt(i, c.setHex(p.c).lerp(new THREE.Color(0x2a2220), ch * 0.85)); });
      plankM.instanceMatrix.needsUpdate = true; plankM.instanceColor.needsUpdate = true; }
    woodStalls.forEach(s => { const k = t < wStalls - 0.8 ? 0 : prog(t, wStalls - 0.8 + (s.x + 40) / 80 * 0.9 + (s.s > 0 ? 0.1 : 0), 0.45, ease.back); s.g.visible = woodOn && k > 0.01 && fly < 0.05; s.g.scale.set(1, Math.max(0.01, k * (1 - ch * 0.5)), 1); });
    deckPeople.forEach((w, n) => { const span = 110, x = -55 + (((w.x0 + w.v * t * 1.6) % span) + span) % span; w.p.visible = woodOn && t < T0(4) + 0.4 && ch < 0.3; w.p.position.set(x, WD + 0.15 + Math.abs(Math.sin(t * 8 + n)) * 0.07, w.z); if (Math.hypot(x - camera.position.x, w.z - camera.position.z) < 3.5 && camera.position.y < BANK + 4) w.p.visible = false; });
    carts.forEach((c, n) => { const x = -60 + ((t * 3.2 + n * 38) % 120); c.visible = woodOn && t < T0(4) && ch < 0.3; c.position.set(n === 1 ? -x : x, WD + 0.15, n === 1 ? 1.0 : -1.0); c.rotation.y = n === 1 ? Math.PI : 0; if (Math.hypot(c.position.x - camera.position.x, c.position.z - camera.position.z) < 5 && camera.position.y < BANK + 4) c.visible = false; });
    banners.forEach((b, n) => { const k = t < wTown - 0.3 ? 0 : prog(t, wTown - 0.3 + n * 0.06, 0.45, ease.back); b.visible = k > 0.01 && t < T0(5) + 0.6; b.scale.set(1, Math.max(0.01, k), 1); b.children[1].rotation.y = Math.sin(t * 5 + n) * 0.25; });

    // stone segments rise one by one
    segs.forEach((g, k) => { const t0 = wStone - 0.2 + k * 0.28; g.visible = t >= t0; g.position.y = lerp(-14, 0, prog(t, t0, 0.8, ease.out)); });
    deckG.visible = t >= wStone + 1.8;
    // stone-deck stalls (S6), burn on "fire"
    const bS = burnS(t);
    stoneStalls.forEach(s => { const k = t < T0(6) ? 0 : prog(t, T0(6) - 0.1 + (s.x + 52) / 104 * 0.7, 0.4, ease.back), gone = prog(t, wAway - 0.4 + (s.x + 52) / 104 * 0.5, 0.5, ease.in); s.g.visible = t >= T0(6) && t < T0(7) && k > 0.01 && gone < 0.99; s.g.scale.set(1, Math.max(0.01, k * (1 - gone)), 1); });

    // flames
    { let n = 0; const bW = burnW(t);
      const put = (x, y, z, sc) => { DM.position.set(x, y, z); DM.rotation.set(0, n, 0); DM.scale.set(sc, sc * (1.2 + 0.4 * Math.sin(t * 13 + n * 1.7)), sc); DM.updateMatrix(); flM.setMatrixAt(n++, DM.matrix); };
      if (bW > 0.01) flSrcW.forEach(f => n < NFL && put(f.x, f.y - ch * 0.5, f.z, bW * f.s * (0.8 + 0.3 * Math.sin(t * 9 + f.ph))));
      else if (bS > 0.01) flSrcS.forEach(f => n < NFL && put(f.x, f.y * (1 - prog(t, wAway - 0.3, 0.5)), f.z, bS * f.s * (0.8 + 0.3 * Math.sin(t * 9 + f.ph))));
      while (n < NFL) { DM.position.set(0, -50, 0); DM.scale.setScalar(0.001); DM.updateMatrix(); flM.setMatrixAt(n++, DM.matrix); }
      flM.instanceMatrix.needsUpdate = true;
      const smk = Math.max(bW, bS);
      smSrc.forEach((s, i) => { const k = (s.ph + t * 0.45) % 1, y0 = bW > 0.01 ? WD : BANK, zz = bW > 0.01 ? s.z * 0.4 : Math.sign(s.z || 1) * (ZR + 1.5 + Math.abs(s.z) * 0.6); DM.position.set(s.x + s.dx * k * 3, y0 + 2 + k * 14, zz + k * 6); DM.rotation.set(k * 3, i, 0); const near = DM.position.distanceTo(camera.position) < 9; DM.scale.setScalar(smk > 0.01 && !near ? smk * s.s * (0.35 + k * 0.9) : 0.001); DM.updateMatrix(); smM.setMatrixAt(i, DM.matrix); }); smM.instanceMatrix.needsUpdate = true; }

    // houses: narrow rise (S7), merge into wider ones (S12)
    narrow.forEach(h => { const k = t < houseRise(h) ? 0 : prog(t, houseRise(h), 0.5, ease.back), m = prog(t, mergeT(h), 0.45, ease.in);
      h.g.visible = k > 0.01 && m < 0.99; if (!h.g.visible) return; h.g.scale.set(1 - m * 0.4, Math.max(0.01, k * (1 - m)), 1);
      const pair = h.i % 2 === 0 ? 1 : -1; h.g.position.x = h.xc + (h.i < NN - 1 ? pair * m * NW * 0.5 : 0); });
    merged.forEach(h => { const t0 = mergeT(narrow.find(n => n.s === h.s && n.i === 2 * h.k)) + 0.3, k = t < t0 ? 0 : prog(t, t0, 0.5, ease.back); h.g.visible = k > 0.01; if (h.g.visible) h.g.scale.set(Math.max(0.01, 0.6 + 0.4 * k), Math.max(0.01, k), 1); });
    // awnings out (S9), windows lit (families upstairs), flower boxes (S13)
    narrow.concat(merged).forEach(h => { const k = prog(t, wShops - 0.3 + (h.xc + XB) / (2 * XB) * 0.8, 0.5, ease.back); h.awn.scale.set(1, 1, Math.max(0.05, k)); });
    litMat.emissiveIntensity = (t < T0(10) ? 0.75 * prog(t, wFam - 0.2, 0.6) * (1 - prog(t, T0(10) - 0.3, 0.3)) : 0) + (t >= T0(13) && t < T0(14) ? 0.75 * prog(t, wPeople - 0.3, 0.6) * (1 - prog(t, T0(14) - 0.3, 0.3)) : 0);
    flowers.forEach((g, n) => { const k = t < wPeople - 0.4 ? 0 : prog(t, wPeople - 0.4 + n * 0.03, 0.4, ease.back); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    signs.forEach(s => { s.g.visible = t >= T0(9) - 0.2; s.pl.rotation.x = Math.sin(t * 1.6 + s.ph) * 0.12; });
    gsign.visible = t >= T0(9) - 0.2;
    pend.rotation.z = theta(t);
    churchW.visible = t >= T0(11) && t < T0(12); churchE.visible = t >= T0(11);
    [churchW, churchE].forEach(g => { if (g.visible) g.scale.set(1, Math.max(0.01, prog(t, wChurch - 0.4, 0.6, ease.back)), 1); });
    if (t >= T0(12)) churchE.scale.set(1, 1, 1);

    // people in the lane (S9-S14 and after)
    const laneOn = t >= T0(9) && !(t >= T0(15) && t < T0(16));
    walkers.forEach((w, n) => { const span = 2 * XB + 30, x = -XB - 15 + (((w.x0 + w.v * t * 1.2) % span) + span) % span;
      w.p.visible = laneOn; if (!laneOn) return; w.p.position.set(x, BANK + 0.05 + Math.abs(Math.sin(t * 8 + n)) * 0.07, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
      if (t >= T0(14) && t < T0(15) && Math.abs(x - gus.position.x) < 2.5) w.p.visible = false;
      if (Math.hypot(x - camera.position.x, w.z - camera.position.z) < 3.0 && camera.position.y < BANK + 4) w.p.visible = false; });

    // labels
    const yrs = [w1175, w1222, w1293a];
    lblYear.forEach((l, n) => { const a = yrs[n] - 0.1, b = n < 2 ? yrs[n + 1] - 0.1 : T0(4); vis(l, t, a, b); if (l.visible) { hud(l, 30, 0.2, 0.085); pop(l, t, a); } });
    vis(lbl1293, t, w1293 - 0.1, T0(5)); if (lbl1293.visible) { hud(lbl1293, 30, 0.2, 0.085); pop(lbl1293, t, w1293 - 0.1); }
    vis(lbl6, t, wSix - 0.1, w1325 - 0.1); if (lbl6.visible) { hud(lbl6, 30, 0.2, 0.06); pop(lbl6, t, wSix - 0.1); }
    vis(lbl1325, t, w1325 - 0.1, T0(6)); if (lbl1325.visible) { hud(lbl1325, 30, 0.2, 0.085); pop(lbl1325, t, w1325 - 0.1); }
    vis(lbl1472, t, w1472 - 0.1, T0(7)); if (lbl1472.visible) { hud(lbl1472, 30, 0.2, 0.085); pop(lbl1472, t, w1472 - 0.1); }
    vis(lbl62, t, w62 - 0.1, w1486 - 0.15); if (lbl62.visible) { hud(lbl62, 30, 0.2, 0.06); pop(lbl62, t, w62 - 0.1); }
    vis(lbl1486, t, w1486 - 0.1, T0(9)); if (lbl1486.visible) { hud(lbl1486, 30, 0.2, 0.085); pop(lbl1486, t, w1486 - 0.1); }
    vis(lbl62b, t, w62b - 0.1, w32 - 0.15); if (lbl62b.visible) { hud(lbl62b, 30, 0.2, 0.09); pop(lbl62b, t, w62b - 0.1); }
    vis(lbl32, t, w32 - 0.1, T0(14)); if (lbl32.visible) { hud(lbl32, 30, 0.2, 0.09); pop(lbl32, t, w32 - 0.1); }
    vis(title, t, T0(17) + 0.2, T0(18)); if (title.visible) { hud(title, 40, 0.17, 0.06); pop(title, t, T0(17) + 0.2); }
    vis(sub, t, T0(17) + 0.8, T0(18)); if (sub.visible) { hud(sub, 40, 0.28, 0.045); pop(sub, t, T0(17) + 0.8); }

    // S14 Gus hops along the lane, flaps up onto the sign; S15 swings
    gus.visible = t >= T0(14) && t < T0(16);
    if (gus.visible) {
      gus.scale.setScalar(t >= T0(15) ? 1.25 : 0.9); if (t < wGrabs) { const u = clamp((t - T0(14)) / (wGrabs - T0(14))); gus.position.set(lerp(GX - 9, GX - 1.2, u), BANK + 0.08 + Math.abs(Math.sin(t * 9)) * 0.15, 0.2); gus.rotation.set(0, 0, 0); gus.userData.flap(t, false); fold(gus); }
      else if (t < wGrabs + 0.6) { const k = prog(t, wGrabs, 0.6, ease.inOut), sp = gusSwingPos(t); gus.position.set(lerp(GX - 1.2, sp.x, k), lerp(BANK + 0.1, sp.y, k) + Math.sin(k * Math.PI) * 1.0, lerp(0.2, 0, k)); gus.rotation.set(0, -Math.PI / 2 * k, 0); unfold(gus); gus.userData.flap(t, true); }
      else { const sp = gusSwingPos(t); gus.position.copy(sp); gus.rotation.order = 'YXZ'; gus.rotation.set(0, -Math.PI / 2, 0); gus.rotation.z = 0; gus.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), theta(t) * 0.35); gus.userData.flap(t, false); fold(gus); }
    }
    { gus.updateMatrixWorld(true); const hp = gus.localToWorld(new THREE.Vector3(0.7, 1.3, 0)); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), cu = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      bubRiver.position.copy(hp).addScaledVector(cr, 0.5).addScaledVector(cu, 0.75); vis(bubRiver, t, wRiver - 0.15, wRiver + 0.5); if (bubRiver.visible) pop(bubRiver, t, wRiver - 0.15);
      bubGone.position.set(GX + 1.0, BANK + 15.0, 0.6); vis(bubGone, t, wDown - 0.05, wDown + 1.0); if (bubGone.visible) pop(bubGone, t, wDown - 0.05); }

    // S18 final Gus on the promenade balustrade, three-quarter to camera
    gusF.visible = t >= T0(18) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(18) - 0.05, 0.6, ease.out);
      gusF.position.set(GFX + lerp(1.5, 0, k), GFY + lerp(1.5, 0, k), GFZ);
      const d = camera.position.clone().sub(gusF.position), psi = Math.atan2(-d.z, d.x);
      gusF.rotation.set(0, psi + FIN_OFF + Math.sin(t * 2.4) * 0.04, 0);
      if (k < 0.97) { unfold(gusF); gusF.userData.flap(t, true); } else { gusF.userData.flap(t, false); fold(gusF); }
    }
    { gusF.updateMatrixWorld(true); const hp = gusF.localToWorld(new THREE.Vector3(0.7, 1.2, 0)); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.set(hp.x + cr.x * 0.95, hp.y - 0.42, hp.z + cr.z * 0.95); }
    vis(bubNext, t, T0(18) + 0.45, 1e9); if (bubNext.visible) pop(bubNext, t, T0(18) + 0.45);
  });
  const FIN_OFF = -1.13;   // ~65 deg from facing the camera

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast low skim along the west quay, then up to the crowded wooden bridge
  dir.follow(0, (t, u) => { const kk = t < 3 ? t / 3 * 0.78 : 0.78 + 0.22 * ease.out(clamp((t - 3) / (T0(1) - 3))), z = lerp(-200, -20, kk), rise = prog(t, 2.5, 2.4, ease.inOut);
    return { pos: [-RW + 3.4 + rise * 12 + Math.sin(t * 1.7) * 0.15, 1.3 + Math.sin(t * 2.3) * 0.1 + rise * (BANK + 1.8 - 1.3), z], look: [lerp(-RW + 0.5, -6, rise), lerp(2.2, BANK + 0.8, rise), z + lerp(10, 20, rise)] }; }, 64);
  // S1: on the deck between the stalls
  dir.follow(T0(1), (t, u) => { const x = lerp(-38, -14, ease.cruise(u)); return { pos: [x, WD + 1.8, -1.9 + Math.sin(t * 1.4) * 0.2], look: [x + 7, WD + 1.5, 3.0] }; }, 64);
  // S2-S3: upstream orbit while the bridge burns, sags, rebuilds
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(-2.55, -3.6, k), r = lerp(38, 28, k); return { pos: [Math.sin(a) * r, lerp(13, 8, k), Math.cos(a) * r], look: [lerp(-6, 6, k), WD + 1.5, 0] }; }, 56);
  // S4: high diagonal, banners pop, planks fly off
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-62, -34, k), lerp(42, 30, k), lerp(-58, -44, k)], look: [lerp(-8, 4, k), BANK, 0] }; });
  // S5: downstream, low over the water, arches rise one by one
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-42, 26, k), lerp(2.6, 6.5, k), lerp(30, 46, k)], look: [lerp(-30, 6, k), 3.8, 0] }; }, 62);
  // S6: on the stone deck among the stalls, they burn
  dir.follow(T0(6), (t, u) => { const x = lerp(-50, -18, ease.cruise(u)); return { pos: [x, BANK + lerp(3.2, 5.5, u), -0.6], look: [x + 14, BANK + 1.2, 1.5] }; }, 60);
  // S7: south-east elevated, houses rise in a wave
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(38, 12, k), BANK + lerp(22, 15, k), lerp(60, 44, k)], look: [lerp(10, -10, k), BANK + 5, 0] }; });
  // S8: over the rooftops along the bridge
  dir.follow(T0(8), (t, u) => { const x = lerp(-56, 22, ease.cruise(u)); return { pos: [x, BANK + 24, -20], look: [x + 20, BANK + 9, 3] }; }, 56);
  // S9: in the lane, rising slightly: awnings out, windows light
  dir.follow(T0(9), (t, u) => { const x = lerp(-44, -24, ease.cruise(u)); return { pos: [x, BANK + lerp(1.9, 3.4, u), 0.7], look: [x + 9, BANK + lerp(2.6, 5.0, u), -2.4] }; }, 60);
  // S10: eye-level walk down the lane
  dir.follow(T0(10), (t, u) => { const x = lerp(-14, 14, ease.cruise(u)); return { pos: [x, BANK + 1.7 + Math.abs(Math.sin(t * 4.2)) * 0.06, -0.3], look: [x + 12, BANK + 1.8, 0.2] }; }, 62);
  // S11: from the east street toward the church gateway
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [XB + lerp(46, 28, k), BANK + lerp(3.5, 7, k), lerp(3.0, 2.2, k)], look: [XB + 4, BANK + lerp(8, 12, k), -1] }; }, 58);
  // S12: above the south roofs, looking at the north row merging
  dir.follow(T0(12), (t, u) => { const x = lerp(-40, -6, ease.cruise(u)); return { pos: [x, BANK + lerp(9, 12, u), -ZB - 24], look: [x + 9, BANK + 6, -ZB] }; }, 58);
  // S13: upstream over the water, river-side backs, flower boxes
  dir.follow(T0(13), (t, u) => { const x = lerp(30, -10, ease.cruise(u)); return { pos: [x, lerp(3.4, 5.4, u), ZB + 16], look: [x - 8, BANK + 5, ZB] }; }, 58);
  // S14: Gus in the lane, camera alongside, then cranes up with him
  dir.follow(T0(14), (t, u) => { const g = gus.position, up = prog(t, wGrabs - 0.2, 1.2, ease.inOut); return { pos: [g.x - lerp(3.4, 6.0, up), BANK + lerp(1.3, 4.0, up), lerp(1.0, 1.0, up)], look: [lerp(g.x + 1, PIV.x + 1, up), lerp(g.y + 0.9, PIV.y - 2.6, up), 0] }; }, 58);
  // S15: the camera rides the swing height: up = over the roofs to the river, down = only houses
  dir.follow(T0(15), (t, u) => { const g = gusSwingPos(t), k = ease.cruise(u); return { pos: [lerp(GX + 0.6, GX + 1.8, k), BANK + 15.2 + (g.y - BANK - 12) * 0.25, lerp(6.6, 5.6, k)], look: [GX + 2.8, BANK + 13.0 + (g.y - BANK - 12) * 0.2, 0] }; }, 54);
  // S16-S17: golden hour, rise from the water beside the arches to the whole bridge; title
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-30, -18, k), lerp(2.4, 46, ease.inOut(u)), lerp(30, 118, k)], look: [lerp(-14, 0, k), lerp(4, 12, k), 0] }; }, 54);
  // S18: Gus on the balustrade, camera eases toward him
  const camA = u => lerp(0.8, -0.1, u);
  dir.follow(T0(18), (t, u) => { const a = camA(ease.cruise(u)), r = lerp(5.65, 5.2, u), g = new THREE.Vector3(GFX, GFY + 0.6, GFZ); return { pos: [g.x - Math.cos(a) * r, g.y + 1.12, g.z + Math.sin(a) * r], look: [g.x, g.y + 1.81, g.z] }; });
  dir.punch([w1175, w1222, w1293a, w1293, wSix, w1325, w1472, w62, w1486, w32, wRiver, T0(17) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w1175, w1222, w1293a, w1293, wSix, w1325, w1472, w62, w1486, w62b, w32, wRiver - 0.15, wDown, T0(17) + 0.2, T0(18) + 0.45].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wStone, type: 'thud' }, { t: wStone + 0.84, type: 'thud' }, { t: wMerch, type: 'thud' }, { t: wCramped + 0.5, type: 'thud' }, { t: wChurch, type: 'ding' }, { t: wRiver, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity checks ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [], band = [], gusLog = [];
    const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
    const v = new THREE.Vector3();
    const roofY = (az, x) => { if (az < 1.85) return 1e9; return BANK + (Math.abs(x - 6) < 15 ? 8.8 : 11.9) + Math.min(az - 1.85, 12.9 - az) * 0.945; };
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); const lf = camera.fov; camera.fov = 2 * Math.atan(Math.tan(lf * Math.PI / 360) / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const c = camera.position;
      let why = '';
      if (Math.abs(c.x) > RW + 0.2 && c.y < BANK + 0.8) why = 'bank';
      if (Math.abs(c.x) < RW && c.y < 0.4) why = 'water';
      if (t < T0(5) && Math.abs(c.x) < 50 && Math.abs(c.z) < 4.3 && c.y < WD + 0.4) why = 'wood';
      if (t > T0(5) + 1 && Math.abs(c.x) < XB && Math.abs(c.z) < ZB && c.y < BANK) why = 'bridge';
      if (t > T0(7) && Math.abs(c.x) < XB && Math.abs(c.z) > ZR - 0.6 && Math.abs(c.z) < ZB + 1 && c.y < roofY(Math.abs(c.z), c.x) + 0.5) why = 'houses';
      if (t > T0(7) && Math.abs(c.x) < XB && Math.abs(c.z) <= ZR - 0.6 && c.y > BANK + 8.6 && c.y < BANK + 12 && Math.abs(c.z) > 1.6) why = 'eaves';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
      const R = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      for (const o of sprites) {
        let vis2 = o.visible; for (let p = o.parent; p && vis2; p = p.parent) vis2 = p.visible; if (!vis2 || o.scale.x < 0.01) continue;
        o.updateMatrixWorld(); const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), h = o.scale.y, w = o.scale.x;
        const ys = [], xs = [];
        for (const [sx, sy] of [[-o.center.x, -o.center.y], [1 - o.center.x, 1 - o.center.y]]) { v.copy(wp).addScaledVector(R, sx * w).addScaledVector(U, sy * h).project(camera); ys.push((1 - v.y) / 2); xs.push((v.x + 1) / 2); }
        const y0 = Math.min(...ys), y1 = Math.max(...ys);
        if ((y1 > 0.43 && y0 < 0.57) || y0 < 0.03 || Math.min(...xs) < 0 || Math.max(...xs) > 1) band.push(`${t.toFixed(1)}:${o.material.map.image.width}px[y${y0.toFixed(2)}-${y1.toFixed(2)} x${Math.min(...xs).toFixed(2)}-${Math.max(...xs).toFixed(2)}]`);
      }
      if (t >= T0(18)) {
        gusF.updateMatrixWorld(true);
        const body = [[0.675, 0.6, 0], [-0.675, 0.6, 0], [0, 1.05, 0], [0, 0.15, 0], [0, 0.6, 0.45], [0, 0.6, -0.45]].map(q => gusF.localToWorld(new THREE.Vector3(...q)).project(camera));
        const head = gusF.localToWorld(new THREE.Vector3(0.68, 1.47, 0)).project(camera), feet = gusF.localToWorld(new THREE.Vector3(0.05, 0, 0)).project(camera), ctr = gusF.localToWorld(new THREE.Vector3(0, 0.6, 0)).project(camera);
        const xs = body.map(p => (p.x + 1) / 2);
        const fw = new THREE.Vector3(1, 0, 0).applyQuaternion(gusF.quaternion), tc = camera.position.clone().sub(gusF.position).setY(0).normalize();
        gusLog.push(`${t.toFixed(1)}:bw${(Math.max(...xs) - Math.min(...xs)).toFixed(2)} c${((1 - ctr.y) / 2).toFixed(2)} head${((1 - head.y) / 2).toFixed(2)} feet${((1 - feet.y) / 2).toFixed(2)} ang${(Math.acos(clamp(fw.setY(0).normalize().dot(tc), -1, 1)) * 180 / Math.PI).toFixed(0)}`);
      }
    }
    if (bad.length) console.error('kraemer: camera inside geometry at ' + bad.join(' '));
    if (band.length) console.error('kraemer: overlay in caption band/edge at ' + band.filter((_, i) => i % 2 === 0).join(' '));
    console.error('kraemer: gus final ' + gusLog.filter((_, i) => i % 3 === 0).join(' '));
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

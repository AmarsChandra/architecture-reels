// Pulteney Bridge (Bath) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. River along Z (flows +Z, downstream = south). Bridge along X at z = 0. Upstream water y = 0, street level y = BANK.
import { BANK, RW, XB, ZB, ZR, SHOP_TOP, ARCH, WZ0, WZ1, weirZ, WSTEP, WDROP, WN, DOWN_Y, bridgeShape, archRing, boxes, terraces, weir, upstreamWater, boat, rowboat, withFollow } from './lib.js';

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
  scene.fog.near = 350; scene.fog.far = 1500;
  camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 700 }); sun.shadow.camera.updateProjectionMatrix();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const DM = new THREE.Object3D();
  // screen-anchored label: distance d along the view, centre at yF of frame height, height hF of frame height
  const hud = (o, d, yF, hF, xF = 0.5) => {
    camera.updateMatrixWorld(); const th = Math.tan(camera.fov * Math.PI / 360), tv = th / camera.aspect;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    o.position.copy(camera.position).addScaledVector(f, d).addScaledVector(up, (0.5 - yF) * 2 * d * tv).addScaledVector(rt, (xF - 0.5) * 2 * d * th);
    const H = hF * 2 * d * tv, b = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const asp = b.x / b.y; b.set(asp * H, H, 1);
  };

  // word times
  const w1767 = at(/1767|seventeen/i, T0(1)) ?? T0(1) + 0.6;
  const wArches = at(/arches/i, T0(2)) ?? T0(2) + 2.6;
  const wBare = at(/bare/i, T0(3)) ?? T0(3) + 1.2;
  const wShops = at(/lines/i, T0(4)) ?? T1(4) - 1.2;
  const wAdam = at(/adam/i, T0(4)) ?? T0(4) + 2.2;
  const wWalk = at(/walk/i, T0(5)) ?? T0(5) + 2.0;
  const w45 = at(/^45|forty/i, T0(6)) ?? T0(6) + 2.6;
  const wTiny = at(/tiny/i, T0(6)) ?? T1(6) - 0.5;
  const wHang = at(/hang/i, T0(7)) ?? T0(7) + 2.4;
  const wBrackets = at(/brackets/i, T0(7)) ?? T1(7) - 0.6;
  const wPed = at(/pediment/i, T0(8)) ?? T0(8) + 2.0;
  const wDomed = at(/domed|dome/i, T0(8)) ?? T1(8) - 1.0;
  const w1774 = at(/1774|seventeen/i, T0(9)) ?? T0(9) + 0.8;
  const wSpread = at(/spreading/i, T0(9)) ?? T0(9) + 2.6;
  const w1799 = at(/1799|seventeen/i, T0(10)) ?? T0(10) + 0.4;
  const wFloods = at(/floods/i, T0(10)) ?? T0(10) + 2.6;
  const wNorth = at(/north/i, T0(10)) ?? T1(10) - 0.8;
  const wRebuilt = at(/rebuilt/i, T0(11)) ?? T0(11) + 0.8;
  const wFamous = at(/famous/i, T0(12)) ?? T0(12) + 3.0;
  const wPeer = at(/peering/i, T0(12)) ?? T1(12) - 1.4;
  const wBoat = at(/boat/i, T0(13)) ?? T0(13) + 0.5;
  const wHits = at(/hits/i, T0(13)) ?? T0(13) + 2.6;
  const wWeir = at(/weir/i, T0(14)) ?? T0(14) + 2.4;
  const w1972 = at(/1972|nineteen/i, T0(14)) ?? T1(14) - 1.0;

  // ---------------- world: water, quays, banks ----------------
  const waterUp = upstreamWater(scene, P.water);
  const waterDown = new THREE.Mesh(new THREE.PlaneGeometry(2 * RW + 2, 900), kit.mat(0x63a6c4, { roughness: 0.35, metalness: 0.1 })); waterDown.rotation.x = -Math.PI / 2; waterDown.position.set(0, DOWN_Y, WZ0 + 440); scene.add(waterDown);
  const weirG = weir(scene);
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(2 * RW, 400), kit.mat(0x9a7b55, { roughness: 0.5, unique: true })); flood.rotation.x = -Math.PI / 2; flood.position.set(0, 0, -150); scene.add(flood); flood.visible = false;
  // quay walls with stone courses
  const quay = [];
  for (const s of [-1, 1]) quay.push({ p: [s * (RW + 1.5), (BANK - 4) / 2, 0], s: [3, BANK + 4, 900], c: 0x9c8460 });
  boxes(scene, quay);
  { const list = [], r = rng(3), STO = [0xeadab0, 0xb39864, 0xdcc391, 0xa2875a, 0xcfb47f];
    for (const s of [-1, 1]) for (let row = 0; row < 8; row++) { const y = -1.4 + row * 1.05; if (y > BANK - 0.5) continue; for (let z = -330 + (row % 2) * 1.2; z < 160; z += 2.4) { if (Math.abs(z) < ZB + 0.5 && Math.abs(s) > 0) continue; const yy = z > WZ0 - 2 ? y + DOWN_Y * 0 : y; list.push({ p: [s * (RW + 0.02), yy + 0.5, z], s: [0.3 + r() * 0.12, 0.95, 2.3], c: STO[Math.floor(r() * 5)] }); } }
    boxes(scene, list); }
  // moored wooden boats, posts and weed along the west quay upstream (hook detail)
  { const list = [], r = rng(17), HULL = [0x7a5434, 0x5f4a36, 0x8a6a44, 0x3f5f4a, 0x2f4f6a, 0x6a4a2a];
    for (let z = -300; z < -60; z += 3.4 + r() * 5) {
      if (r() < 0.55) { const L = 3.6 + r() * 2.4; list.push({ p: [-RW + 1.0, 0.15, z], s: [1.5, 0.7, L], c: HULL[Math.floor(r() * 6)] }, { p: [-RW + 1.0, 0.52, z], s: [1.2, 0.08, L - 0.4], c: 0xc8a878 }); z += L; }
      list.push({ p: [-RW + 0.25, 1.4, z], s: [0.28, 3.6, 0.28], c: 0x3a2f25 });
      for (let k = 0; k < 3; k++) list.push({ p: [-RW + 0.3, 0.25, z + r() * 3], s: [0.4, 0.5 + r() * 0.6, 0.6 + r()], c: [0x4f6f3a, 0x5f7f42, 0x3f5f30][k] });
    }
    boxes(scene, list); }
  // banks
  const westG = kit.box(scene, [600, 1, 1400], 0xd6cbb2, [-RW - 3 - 300, BANK - 1, 0]); westG.receiveShadow = true;
  const eastG = kit.box(scene, [600, 1, 1400], 0x93c46f, [RW + 3 + 300, BANK - 1, 0]);
  // distant green hills all round (Bath sits in a bowl)
  { const r = rng(9), hm = [0x86b86a, 0x7fae63, 0x92bf74].map(c => kit.mat(c, { roughness: 1 }));
    for (let n = 0; n < 40; n++) { const a = n / 40 * Math.PI * 2 + r() * 0.1, d = 520 + r() * 300, rad = 160 + r() * 160; const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hm[n % 3]); m.scale.y = 0.35 + r() * 0.25; m.position.set(Math.cos(a) * d, BANK - 2, Math.sin(a) * d); scene.add(m); } }
  // ripples on the water (upstream) and drifting foam (downstream)
  const NRP = 6000, ripM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.05, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8f4fa, roughness: 0.5 }), NRP); ripM.frustumCulled = false; scene.add(ripM);
  const ripples = []; { const r = rng(4); for (let n = 0; n < NRP; n++) ripples.push({ x: (r() - 0.5) * 2 * (RW - 1), z0: r() * 390, v: 0.8 + r() * 1.2, s: 0.5 + r() * 1.4, ph: r() * 6 }); }
  const NFM = 700, foamM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.22, 0.6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), NFM); foamM.frustumCulled = false; scene.add(foamM);
  const foam = []; { const r = rng(14); for (let n = 0; n < NFM; n++) foam.push({ x: (r() - 0.5) * 2 * (RW - 0.6), ph: r(), v: 0.35 + r() * 0.3, s: 0.3 + r() * 0.5, r: r() * 3, far: r() < 0.2 }); }

  // ---------------- west bank: the old city ----------------
  const tw = [];
  for (let z = -12; z > -220; z -= 16 + (z % 3)) tw.push({ x: -RW - 9.5, z: z - 7, w: 15, d: 12, h: 13 + ((z * 7) % 4), r: Math.PI / 2 });
  for (let z = 12; z < 220; z += 17) tw.push({ x: -RW - 21, z: z + 8, w: 16, d: 12, h: 14 + ((z * 3) % 3), r: Math.PI / 2 });
  for (let x = -XB - 2; x > -160; x -= 18) for (const s of [-1, 1]) tw.push({ x: x - 8, z: s * 12, w: 16, d: 13, h: 13 + ((x * 5) % 4), r: 0 });
  { const r = rng(21); for (let x = -70; x > -330; x -= 22) for (let z = -260; z < 260; z += 22) { if (Math.abs(z) < 22 || r() > 0.8) continue; tw.push({ x: x + r() * 3, z: z + r() * 3, w: 14 + r() * 6, d: 12 + r() * 5, h: 11 + r() * 7, r: r() < 0.5 ? 0 : Math.PI / 2 }); } }
  terraces(scene, tw, 0);
  kit.box(scene, [300, 0.1, 9], 0x8c8a86, [-XB - 150, BANK, 0]);
  kit.box(scene, [13, 0.06, 240], 0xcbbd9e, [-RW - 7, BANK, 130]);
  // balustrades on both quays downstream of the bridge (Grand Parade side)
  { const list = [];
    for (const s of [-1, 1]) { const x = s * (RW + 0.45);
      list.push({ p: [x, BANK + 0.98, 70], s: [0.55, 0.16, 120], c: 0xe2cfa4 }, { p: [x, BANK + 0.08, 70], s: [0.6, 0.16, 120], c: 0xd6c296 });
      for (let z = ZB + 2; z < 130; z += 0.55) list.push({ p: [x, BANK + 0.5, z], s: [0.24, 0.8, 0.24], c: 0xe6d4aa }); }
    boxes(scene, list); }
  const westPeople = []; { const r = rng(31); for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, BANK, 0], 1); westPeople.push({ p, x: n % 2 ? RW + 3 + r() * 5 : -RW - 3 - r() * 9, z0: 10 + r() * 90, v: (r() < 0.5 ? -1 : 1) * (0.8 + r() * 0.6) }); } }
  const bridgeStPeople = []; { const r = rng(32); for (let n = 0; n < 18; n++) { const p = kit.person(scene, [0, BANK, 0], 1); bridgeStPeople.push({ p, x0: r() * 120, z: (r() < 0.5 ? -1 : 1) * (3.4 + r() * 1.2), v: (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.5) }); } }

  // ---------------- east bank: fields, then the new town ----------------
  const treeL = [];
  { const r = rng(41); for (let n = 0; n < 700; n++) { const x = RW + 6 + r() * 380, z = (r() - 0.5) * 600; if (Math.abs(z) < 34 && x < 360) continue; if (x < 90 && Math.abs(z) < 30) continue; if (x < 160 && Math.abs(z + 52) < 3.5) continue; treeL.push([x, z, 1 + r() * 0.8]); } }
  { const n = treeL.length, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1.8, 5).translate(0, 0.9, 0), kit.mat(P.trunk), n), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0).translate(0, 2.8, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), n), c = new THREE.Color();
    treeL.forEach(([x, z, s], i) => { DM.position.set(x, BANK - 0.5, z); DM.rotation.set(0, i, 0); DM.scale.setScalar(s * 1.4); DM.updateMatrix(); trunk.setMatrixAt(i, DM.matrix); crown.setMatrixAt(i, DM.matrix); crown.setColorAt(i, c.setHex([0x5d8f43, 0x6b9c4c, 0x4f7f3a, 0x77a653][i % 4])); });
    [trunk, crown].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); }); }
  // hedges between fields
  { const list = []; for (let x = RW + 30; x < 420; x += 48) list.push({ p: [x, BANK + 0.7, 0], s: [1.2, 1.4, 600], c: 0x55803f }); for (let z = -280; z < 300; z += 60) list.push({ p: [220, BANK + 0.7, z], s: [400, 1.4, 1.2], c: 0x55803f }); boxes(scene, list); }
  // ferry landings
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) kit.box(scene, [1.2, 0.5, 4], 0xc2aa7c, [s * (RW - 0.6 - k * 0.0) + s * 0.0 - s * k * 0.01, BANK - 1.2 - k * 1.2, -24 + 0]).position.x = s * (RW - 0.5 - k * 0.6);
  // plot outlines (S1)
  const plots = []; { const P2 = [[45, 0, 40, 18], [105, 0, 60, 26], [190, 0, 90, 30], [55, 30, 24, 20], [55, -30, 24, 20], [140, 40, 50, 22], [140, -40, 50, 22]];
    P2.forEach(([x, z, w, d], n) => { const g = new THREE.Group(); g.position.set(x, BANK + 0.05, z); scene.add(g); const m = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 });
      kit.box(g, [w, 0.5, 1.0], 0, [0, 0, d / 2], { material: m }); kit.box(g, [w, 0.5, 1.0], 0, [0, 0, -d / 2], { material: m }); kit.box(g, [1.0, 0.5, d], 0, [w / 2, 0, 0], { material: m }); kit.box(g, [1.0, 0.5, d], 0, [-w / 2, 0, 0], { material: m });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(g, [0.3, 1.6, 0.3], 0xf2efe6, [a * w / 2, 0, b * d / 2]);
      g.visible = false; plots.push(g); }); }
  const surveyors = [[38, 6], [52, -7], [64, 4]].map(([x, z]) => { const g = new THREE.Group(); g.position.set(x, BANK, z); scene.add(g); kit.person(g, [0, 0, 0], 1.1); kit.rod(g, [0.5, 0, 0], [0.5, 3.0, 0], 0.06, 0x9a7044); kit.box(g, [0.5, 0.25, 0.12], 0xf2b632, [0.5, 2.6, 0]); return g; });
  // new town (S9): Argyle Street then a long, wide straight street
  const townBlocks = [];
  const addTown = (list, t0) => { const g = new THREE.Group(); scene.add(g); terraces(g, list, 2); g.position.y = 0; g.visible = false; townBlocks.push({ g, t0 }); };
  for (let k = 0; k < 3; k++) { const x = XB + 8 + k * 17; addTown([{ x, z: 11, w: 15, d: 12, h: 13, r: 0 }, { x, z: -11, w: 15, d: 12, h: 13, r: 0 }], k); }
  for (let k = 0; k < 14; k++) { const x = 84 + k * 19; addTown([{ x, z: 22, w: 17.5, d: 12, h: 15, r: 0 }, { x, z: -22, w: 17.5, d: 12, h: 15, r: 0 }], 3 + k); }
  const eastRoad = kit.box(scene, [340, 0.12, 9], 0x8c8a86, [XB + 170, BANK + 0.02, 0]); eastRoad.visible = false;
  const eastRoad2 = kit.box(scene, [270, 0.12, 30], 0xbdb19a, [84 + 125, BANK + 0.01, 0]); eastRoad2.visible = false;

  // ---------------- the bridge body ----------------
  const stoneMat = kit.mat(0xdcc593, { roughness: 0.9 });
  const bodyGeo = new THREE.ExtrudeGeometry(bridgeShape(), { depth: 2 * ZB, bevelEnabled: false, curveSegments: 4 }); bodyGeo.translate(0, 0, -ZB);
  const bridge = new THREE.Group(); scene.add(bridge);
  const body = new THREE.Mesh(bodyGeo, stoneMat); body.castShadow = body.receiveShadow = true; bridge.add(body);
  // voussoir rings on both faces + cutwaters + string course
  { const list = []; ARCH.forEach(a => archRing(a, 13).forEach((v, k) => { for (const s of [-1, 1]) list.push({ p: [v.x, v.y, s * (ZB + 0.08)], s: [0.95, 1.1, 0.3], rz: v.ang + Math.PI / 2, c: k % 2 ? 0xe8d6aa : 0xd3bb88 }); }));
    for (const px of [-7, 7]) for (const s of [-1, 1]) list.push({ p: [px, 0.6, s * (ZB + 1.1)], s: [2.2, 3.8, 2.2], r: Math.PI / 4, c: 0xcdb383 });
    for (const s of [-1, 1]) list.push({ p: [0, BANK - 0.2, s * (ZB + 0.12)], s: [2 * XB, 0.4, 0.35], c: 0xe8d6aa });
    boxes(bridge, list); }
  // roadway setts + pavements
  { const list = [], r = rng(6), SE = [0x8e8a84, 0x7f7b75, 0x99948c, 0x86827b];
    for (let x = -XB - 40; x < XB + 6; x += 0.9) for (let z = -ZR + 1.3; z < ZR - 1.2; z += 0.9) list.push({ p: [x + (Math.round(z / 0.9) % 2) * 0.45, BANK + 0.1, z], s: [0.82, 0.1, 0.82], c: SE[Math.floor(r() * 4)] });
    boxes(scene, list, { shadow: false }); }
  const deck = new THREE.Group(); bridge.add(deck);
  kit.box(deck, [2 * XB, 0.06, 2 * ZR], 0x6f6c68, [0, BANK, 0]);
  for (const s of [-1, 1]) kit.box(deck, [2 * XB, 0.18, 1.2], 0xc9bda3, [0, BANK, s * (ZR - 0.6)]);
  const parapets = new THREE.Group(); bridge.add(parapets);
  for (const s of [-1, 1]) { kit.box(parapets, [2 * XB, 1.1, 0.6], 0xd6c093, [0, BANK, s * (ZB - 0.3)]); kit.box(parapets, [2 * XB, 0.1, ZB - ZR - 0.6], 0xc8bc9f, [0, BANK, s * (ZR + (ZB - ZR) / 2 - 0.3)]); }

  // ---------------- shop rows ----------------
  const NU = 8, UW = (2 * XB - 4) / NU, DZ = ZB - ZR, SH = SHOP_TOP - BANK;
  const FR = [0x2f5d50, 0x24405f, 0x6b2f3a, 0x2c2c2c, 0x4f6b3a, 0x7a5a2e, 0x355c6e, 0x5a3f5e];
  const ICON = [0xf2efe6, 0xe9c46a, 0xa8dadc, 0xf4a261];
  const glassMat = kit.mat(0x8aa7b4, { roughness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0.25 });
  const winMat = kit.mat(0x3e4550, { roughness: 0.4 });
  const shopUnit = (s, i, plain) => {
    const xc = -XB + 2 + (i + 0.5) * UW;
    const g = new THREE.Group(); g.position.set(xc, BANK, s * ZB); scene.add(g);   // origin: outer bottom edge
    const zr = -s * DZ;                       // local z of the road face
    const L = (z) => z;                       // helper for readability
    kit.box(g, [UW - 0.04, SH, DZ], plain ? 0xd4bd8c : 0xdcc593, [0, 0, -s * DZ / 2]);
    kit.box(g, [UW, 0.9, DZ * 0.9], 0x6d7178, [0, SH, -s * DZ / 2]).scale.set(1, 1, 1);
    kit.box(g, [1.0, 1.4, 1.6], 0xc9b183, [UW * 0.3, SH + 0.5, -s * DZ * 0.6]);
    // road-side shopfront
    const fc = plain ? 0xb9a57c : FR[(i * 3 + (s > 0 ? 1 : 0)) % FR.length];
    kit.box(g, [UW - 0.5, 3.3, 0.22], fc, [0, 0.1, L(zr - s * 0.1)]);
    kit.box(g, [UW * 0.5, 2.0, 0.1], 0, [-UW * 0.1, 0.55, L(zr - s * 0.24)], { material: glassMat });
    kit.box(g, [0.95, 2.4, 0.1], 0x2a2420, [UW * 0.32, 0.12, L(zr - s * 0.24)]);
    kit.box(g, [UW - 0.7, 0.55, 0.14], plain ? 0xa8956e : 0xf0e6cf, [0, 2.75, L(zr - s * 0.3)]);
    if (!plain) {   // little hanging sign with a generic icon dot
      kit.rod(g, [UW / 2 - 0.3, 3.95, zr - s * 0.1], [UW / 2 - 0.3, 3.95, zr - s * 1.2], 0.04, 0x222222);
      const b = kit.box(g, [0.08, 0.8, 0.8], ICON[i % 4], [UW / 2 - 0.3, 3.1, zr - s * 0.85]);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10), kit.mat(fc)); dot.rotation.z = Math.PI / 2; dot.position.set(UW / 2 - 0.3, 3.5, zr - s * 0.85); g.add(dot);
    }
    for (const lx of [-UW * 0.25, UW * 0.25]) { kit.box(g, [1.0, 1.6, 0.1], 0, [lx, 3.9, zr - s * 0.06], { material: winMat }); kit.box(g, [0.9, 1.1, 0.1], 0, [lx, 5.9, zr - s * 0.06], { material: winMat }); }
    // outer face windows
    if (s > 0) { for (const lx of [-UW * 0.3, 0, UW * 0.3]) for (const ly of [1.2, 3.8]) kit.box(g, [0.95, ly < 2 ? 1.9 : 1.6, 0.1], 0, [lx, ly, 0.06], { material: winMat }); }
    else { const r = rng(50 + i + (plain ? 20 : 0)); for (let k = 0; k < 4; k++) kit.box(g, [0.7 + r() * 0.8, 0.9 + r() * 1.0, 0.1], 0, [(r() - 0.5) * (UW - 1.6), 1.0 + r() * 4.8, -0.06], { material: winMat }); }
    // cantilevered back rooms (north side only)
    const cant = [];
    if (s < 0) { const r = rng(70 + i + (plain ? 30 : 0)); const n = 1 + (i % 3 === 1 ? 1 : 0) + (r() < 0.5 ? 1 : 0);
      for (let k = 0; k < n; k++) { const w = 1.8 + r() * 1.4, h = 2.0 + r() * 1.8, d = 1.4 + r() * 1.6, y = 0.3 + k * 2.6 + r() * 0.6, x = (r() - 0.5) * (UW - w);
        const c = new THREE.Group(); g.add(c); c.position.set(x, y, 0);
        kit.box(c, [w, h, d], [0xefe6d2, 0xe2d8c2, 0xd9cdb4, 0xf3ecdc][(i + k) % 4], [0, 0, -d / 2]);
        kit.box(c, [w + 0.2, 0.25, d + 0.3], 0x7b7f86, [0, h, -d / 2]);
        kit.box(c, [Math.min(1.2, w * 0.5), Math.min(1.1, h * 0.45), 0.1], 0, [0, h * 0.45, -d - 0.04], { material: winMat });
        const br = []; for (const bx of [-w / 2 + 0.25, w / 2 - 0.25]) br.push(kit.rod(c, [bx, -1.4, 0], [bx, 0, -d * 0.85], 0.09, 0x4a4a4a));
        cant.push({ c, d, br, k }); } }
    return { g, cant, xc, i, s };
  };
  const south = [], north = [], northNew = [];
  for (let i = 0; i < NU; i++) { south.push(shopUnit(1, i, false)); north.push(shopUnit(-1, i, false)); northNew.push(shopUnit(-1, i, true)); }
  // south (downstream) Palladian front details
  const palla = new THREE.Group(); scene.add(palla);
  { kit.box(palla, [2 * XB - 3.6, 0.5, 0.7], 0xeadbb5, [0, SHOP_TOP - 0.55, ZB + 0.3]);
    kit.box(palla, [2 * XB - 3.6, 0.35, 0.5], 0xeadbb5, [0, BANK + 2.6, ZB + 0.2]);
    for (let k = 0; k <= NU; k++) kit.box(palla, [0.5, SH - 0.6, 0.3], 0xe6d5ad, [-XB + 2 + k * UW, BANK, ZB + 0.18]);
    const tri = (w, h) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0); const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false }); const m = new THREE.Mesh(ge, kit.mat(0xeadbb5)); m.castShadow = true; return m; };
    const ped = tri(12, 2.8); ped.position.set(0, SHOP_TOP - 0.3, ZB - 0.2); palla.add(ped);
    const vw = new THREE.Group(); palla.add(vw); kit.box(vw, [1.6, 2.6, 0.12], 0, [0, BANK + 3.4, ZB + 0.08], { material: winMat }); const arc = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 14, 1, false, 0, Math.PI), winMat); arc.rotation.set(Math.PI / 2, 0, Math.PI / 2); arc.position.set(0, BANK + 6.0, ZB + 0.08); vw.add(arc);
    for (const sx of [-1.4, 1.4]) kit.box(vw, [0.9, 2.0, 0.12], 0, [sx, BANK + 3.4, ZB + 0.08], { material: winMat });
    for (const sx of [-1, 1]) { const x = sx * (XB - 3.2);
      kit.box(palla, [5.2, SH + 0.3, 0.7], 0xe2cfa2, [x, BANK, ZB + 0.25]);
      const pp = tri(5.6, 1.7); pp.position.set(x, SHOP_TOP, ZB - 0.15); palla.add(pp);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x7f8792, { roughness: 0.5 })); dome.scale.y = 0.7; dome.position.set(x, SHOP_TOP + 0.4, ZB - 2.6); dome.castShadow = true; palla.add(dome);
      kit.box(palla, [0.4, 0.9, 0.4], 0x7f8792, [x, SHOP_TOP + 2.0, ZB - 2.6]); } }
  const pedParts = palla.children.slice();

  // street people on the bridge
  const walkers = []; { const r = rng(61); for (let n = 0; n < 22; n++) { const p = kit.person(scene, [0, BANK, 0], 1); walkers.push({ p, x0: r() * 90, z: (r() < 0.5 ? -1 : 1) * (0.8 + r() * 1.9), v: (r() < 0.5 ? -1 : 1) * (1.0 + r() * 0.5) }); } }
  const windM = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }), 140); windM.frustumCulled = false; scene.add(windM);
  const winds = []; { const r = rng(62); for (let n = 0; n < 140; n++) winds.push({ y: BANK + 0.3 + r() * 4, z: (r() - 0.5) * 2 * ZB, x0: r() * 80, v: 14 + r() * 10 }); }
  const cars = [0, 1].map(n => kit.car(scene, [0, BANK, 0], [0x4f8fd6, 0xf2c14e][n], 0));
  const ferry = rowboat(kit, scene);
  const tour = boat(kit, scene, 0x2f5f7a);
  const tour2 = boat(kit, scene, 0x3d6b4f);

  // labels
  const lbl1767 = kit.label(scene, '1767', [0, 0, 0], 7); lbl1767.visible = false;
  const dim45 = kit.rod(scene, [-XB, 0, 0], [XB, 0, 0], 0.25, 0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 }); dim45.visible = false;
  const lbl45 = kit.label(scene, '45 m', [0, 0, 0], 3.4); lbl45.visible = false;
  const lblPal = kit.label(scene, 'PALLADIAN', [0, 0, 0], 1.7, { color: '#ffd84a' }); lblPal.visible = false;
  const lbl1774 = kit.label(scene, '1774', [0, 0, 0], 16); lbl1774.visible = false;
  const lblFlood = kit.label(scene, '1799 · 1800', [0, 0, 0], 2.6); lblFlood.visible = false;
  const lbl1972 = kit.label(scene, '1972', [0, 0, 0], 7); lbl1972.visible = false;
  const lblShops = kit.label(scene, 'SHOPS', [0, 0, 0], 4, { color: '#ffd84a' }); lblShops.visible = false;
  const title = kit.label(scene, 'PULTENEY BRIDGE', [0, 0, 0], 5.6); title.visible = false;
  const sub = kit.label(scene, 'Bath · 1774', [0, 0, 0], 3.8); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const bubBridge = kit.bubble(scene, 'Bridge?', [0, 0, 0], 1.0); bubBridge.visible = false;
  const bubOh = kit.bubble(scene, 'Oh!', [0, 0, 0], 1.6); bubOh.visible = false;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.5); bubNext.visible = false;
  const GFX = -RW - 0.45, GFY = BANK + 1.06, GFZ = 26;

  // ---------------- timeline helpers ----------------
  const riseK = t => prog(t, wArches - 1.3, 1.5, ease.out);
  const floodY = t => (t < T0(10) ? 0 : t < T0(11) ? lerp(0, 5.6, prog(t, wFloods - 0.6, 1.6, ease.inOut)) : lerp(5.6, 0, prog(t, T0(11), 1.2, ease.inOut)));
  const shopK = (u, t) => (t < wShops - 0.5 ? 0 : prog(t, wShops - 0.5 + u.i * 0.13 + (u.s > 0 ? 0.06 : 0), 0.45, ease.back));
  const fallK = (u, t) => (t < T0(10) ? 0 : t >= T0(11) ? 1 : prog(t, wNorth - 1.2 + u.i * 0.14, 1.1, ease.in));
  const rebK = (u, t) => (t < T0(11) ? 0 : prog(t, wRebuilt - 0.3 + u.i * 0.2, 0.45, ease.back));
  const cantK = (cc, i, t, t0) => prog(t, t0 + i * 0.22 + cc.k * 0.12, 0.5, ease.out);

  on(t => {
    dir.apply(t);
    setGolden(prog(t, T0(15) - 0.3, 1.4));
    // water: ripples + weir foam
    ripples.forEach((f, n) => { const z = -335 + ((f.z0 + t * f.v) % 390); const fl = floodY(t), ok = z < weirZ(f.x) - 1 && !(Math.abs(z) < ZB + 0.5 && Math.abs(f.x) < XB) && !(fl > 0.3 && z > 0); DM.position.set(f.x + Math.sin(t * (fl > 0.3 ? 4 : 1) + f.ph) * 0.3, fl + 0.03, z + (fl > 0.3 ? (t * 6 * f.v) % 40 - 20 : 0)); DM.rotation.set(0, Math.sin(f.ph) * 0.3, 0); DM.scale.set(ok ? f.s : 0, 1, ok ? 1 : 0); DM.updateMatrix(); ripM.setMatrixAt(n, DM.matrix); }); ripM.instanceMatrix.needsUpdate = true;
    foam.forEach((f, n) => {
      const k = (f.ph + t * f.v) % 1, z0 = weirZ(f.x); let y, z;
      if (!f.far) { const L = WN * WSTEP + 2; const d = k * L; z = z0 + d; const step = Math.min(WN - 1, Math.floor(d / WSTEP)); y = d < WN * WSTEP ? -step * WDROP - (d % WSTEP > WSTEP - 0.3 ? (d % WSTEP - (WSTEP - 0.3)) / 0.3 * WDROP : 0) + 0.08 : DOWN_Y + 0.1; }
      else { z = z0 + WN * WSTEP + k * 40; y = DOWN_Y + 0.06; }
      DM.position.set(f.x + Math.sin(t * 3 + n) * 0.2, y, z); DM.rotation.set(0, f.r + t * 0.6, 0); DM.scale.setScalar(f.far ? f.s * (1 - k) * 1.4 : f.s); DM.updateMatrix(); foamM.setMatrixAt(n, DM.matrix);
    }); foamM.instanceMatrix.needsUpdate = true;
    const fy = floodY(t); flood.visible = fy > 0.25; flood.position.y = fy;

    // ferry (S0-S1)
    ferry.visible = t < T0(2);
    { const k = ((t * 0.12) + 0.25) % 1; ferry.position.set(lerp(-RW + 3, RW - 3, k), 0.1, -24); ferry.rotation.y = Math.PI / 2; ferry.userData.row(t); }
    plots.forEach((g, n) => { vis(g, t, T0(1) + 0.3 + n * 0.25, T0(2)); if (g.visible) { const k = prog(t, T0(1) + 0.3 + n * 0.25, 0.4, ease.back); g.scale.set(1, Math.max(0.01, k), 1); } });
    surveyors.forEach((g, n) => { g.visible = t >= T0(1) && t < T0(2); g.rotation.y = Math.sin(t * 1.3 + n) * 0.7; });
    // town spread (S9+)
    townBlocks.forEach(b => { const t0 = wSpread - 0.9 + b.t0 * 0.16; b.g.visible = t >= t0; if (b.g.visible) b.g.scale.set(1, Math.max(0.01, prog(t, t0, 0.5, ease.back)), 1); });
    eastRoad.visible = eastRoad2.visible = t >= wSpread - 1.0;

    // bridge rises (S2)
    bridge.visible = t >= T0(2);
    if (bridge.visible) { const k = riseK(t); bridge.position.y = lerp(-12, 0, k); }
    parapets.visible = t < wShops + 0.6;
    // shops
    south.forEach(u => { const k = shopK(u, t); u.g.visible = k > 0.01; if (u.g.visible) u.g.scale.set(1, k, 1); });
    north.forEach(u => {
      let k = shopK(u, t), f = fallK(u, t); u.g.visible = k > 0.01 && f < 0.999;
      if (!u.g.visible) return;
      u.g.scale.set(1, k, 1); u.g.rotation.x = -f * 1.2; u.g.position.y = BANK - f * f * 9; u.g.position.z = -ZB - f * 2;
      u.cant.forEach(cc => { const kk = cantK(cc, u.i, t, wHang - 0.5); cc.c.position.z = lerp(cc.d, 0, kk); cc.c.visible = kk > 0.02; cc.br.forEach(b => (b.visible = t >= wBrackets - 0.2 + u.i * 0.05)); });
    });
    northNew.forEach(u => { const k = rebK(u, t); u.g.visible = k > 0.01; if (u.g.visible) u.g.scale.set(1, k, 1);
      u.cant.forEach(cc => { const kk = cantK(cc, u.i, t, T1(11) - 1.6); cc.c.position.z = lerp(cc.d, 0, kk); cc.c.visible = kk > 0.02; cc.br.forEach(b => (b.visible = kk > 0.9)); }); });
    // squeeze pulse on "tiny"
    const sq = t >= wTiny - 0.1 && t < T0(7) ? Math.sin(prog(t, wTiny - 0.1, 0.6, ease.linear) * Math.PI) * 0.12 : 0;
    south.concat(north).forEach(u => { u.g.scale.x = 1 - sq; });
    // Palladian details pop
    palla.visible = t >= wPed - 0.2;
    pedParts.forEach((o, n) => { const t0 = (o.geometry && o.geometry.type === 'SphereGeometry') || n > pedParts.length - 9 ? wDomed - 0.3 : wPed - 0.2 + (n % 6) * 0.05; if (!o.userData.base) o.userData.base = o.scale.clone(); const k = t < t0 ? 0 : prog(t, t0, 0.45, ease.back); o.visible = k > 0.01; o.scale.copy(o.userData.base).multiplyScalar(Math.max(0.01, k)); });

    // walkers on the bridge (S2-S3 on the bare deck, S5+ in the street)
    const bareWalk = t >= T0(2) + 0.8 && t < T0(4), street = t >= T0(4) && !(t >= T0(10) && t < T0(12));
    walkers.forEach((w, n) => { const span = 2 * XB + 70, x = -XB - 35 + (((w.x0 + w.v * t * (bareWalk ? 1.8 : 1.2)) % span) + span) % span;
      w.p.visible = bareWalk || street; if (!w.p.visible) return;
      const zz = bareWalk ? w.z * 1.4 : w.z; w.p.position.set(x, BANK + Math.abs(Math.sin(t * 8 + n)) * 0.07, zz); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
      if (t >= T0(12) && t < T0(13) && Math.abs(x - gus.position.x) < 2.2 && Math.abs(zz) < 1.6) w.p.visible = false;
      if (Math.hypot(x - camera.position.x, zz - camera.position.z) < 3.5 && camera.position.y < BANK + 4) w.p.visible = false; });
    winds.forEach((w, n) => { const on3 = t >= T0(3) && t < T0(4); const x = -XB - 10 + ((w.x0 + t * w.v) % 70); DM.position.set(x, w.y, w.z); DM.rotation.set(0, 0, 0); DM.scale.setScalar(on3 ? 1 : 0); DM.updateMatrix(); windM.setMatrixAt(n, DM.matrix); }); windM.instanceMatrix.needsUpdate = true;
    westPeople.forEach((w, n) => { const z = 10 + (((w.z0 + w.v * t * 1.5) % 100) + 100) % 100; w.p.position.set(w.x, BANK + 0.06 + Math.abs(Math.sin(t * 7 + n)) * 0.06, z); w.p.visible = !(t >= T0(16) && Math.abs(z - GFZ) < 3 && w.x > -RW - 5); });
    bridgeStPeople.forEach((w, n) => { const x = -XB - 2 - (((w.x0 + w.v * t * 1.5) % 120) + 120) % 120; w.p.position.set(x, BANK + 0.1, w.z); w.p.rotation.y = w.v > 0 ? Math.PI : 0; });
    cars.forEach((c, n) => { c.visible = t >= T0(14) && t < T0(16); const x = -XB - 30 + (((t * 7 + n * 40) % 120)); c.position.set(n ? -x : x, BANK, n ? -1.2 : 1.2); c.rotation.y = n ? Math.PI : 0; });
    // tour boats
    { const k = t >= T0(13) && t < T0(14) ? prog(t, T0(13) - 0.2, D(13) + 0.4, ease.linear) : -1;
      tour.visible = k >= 0; if (tour.visible) tour.position.set(0, 0.15 + Math.sin(t * 2) * 0.05, lerp(-16, 22, k));
      tour2.visible = (t >= T0(5) && t < T0(9)) || t >= T0(16); if (t < T0(16)) tour2.position.set(-14, 0.15, -60 + (t - T0(5)) * 3.0); else tour2.position.set(7, 0.15, 10 + (t - T0(16)) * 4.5); }

    // labels
    vis(lbl1767, t, w1767 - 0.1, T0(2)); if (lbl1767.visible) hud(lbl1767, 30, 0.2, 0.085); if (lbl1767.visible) pop(lbl1767, t, w1767 - 0.1);
    lblShops.position.set(clamp(camera.position.x + 12, -12, 14), SHOP_TOP + 3.5, 0); vis(lblShops, t, 1e9, 1e9); if (lblShops.visible) pop(lblShops, t, wShops + 0.3);
    dim45.visible = t >= w45 - 0.3 && t < T0(7); dim45.position.set(-XB, SHOP_TOP + 3.2, ZB + 1.5); if (dim45.visible) { const k = prog(t, w45 - 0.3, 0.7, ease.out); dim45.scale.y = Math.max(1e-3, 2 * XB * k); dim45.rotation.set(0, 0, -Math.PI / 2); }
    lbl45.position.set(t < T0(6) ? 0 : lerp(6, -4, ease.cruise(clamp((t - T0(6)) / D(6)))), SHOP_TOP + 4.2, ZB + 1.5); vis(lbl45, t, w45, T0(7)); if (lbl45.visible) hud(lbl45, 20, 0.2, 0.08); if (lbl45.visible) pop(lbl45, t, w45);
    lblPal.position.set(0, SHOP_TOP + 4.6, ZB + 1); vis(lblPal, t, wPed + 0.5, T0(9)); if (lblPal.visible) hud(lblPal, 18, 0.2, 0.05); if (lblPal.visible) pop(lblPal, t, wPed + 0.5);
    lbl1774.position.set((t < T0(9) ? 60 : lerp(-20, 60, ease.cruise(clamp((t - T0(9)) / D(9))))) + 50, BANK + 30, -10); vis(lbl1774, t, w1774 - 0.1, T0(10)); if (lbl1774.visible) pop(lbl1774, t, w1774 - 0.1);
    lblFlood.position.set(0, SHOP_TOP + 2.5, -ZB - 3); vis(lblFlood, t, w1799 - 0.1, T0(11)); if (lblFlood.visible) hud(lblFlood, 20, 0.2, 0.065); if (lblFlood.visible) pop(lblFlood, t, w1799 - 0.1);
    lbl1972.position.set(0, 9.5, WZ1 - 8); vis(lbl1972, t, w1972 - 0.1, T0(15)); if (lbl1972.visible) hud(lbl1972, 20, 0.22, 0.085); if (lbl1972.visible) pop(lbl1972, t, w1972 - 0.1);
    title.position.set(0, SHOP_TOP + 19, 0); vis(title, t, T0(15) + 0.3, T0(16)); if (title.visible) pop(title, t, T0(15) + 0.3);
    sub.position.set(0, SHOP_TOP + 13, 0); vis(sub, t, T0(15) + 0.9, T0(16)); if (sub.visible) pop(sub, t, T0(15) + 0.9);

    // S12 Gus strolls along the street, S13 on the south cornice
    gus.visible = t >= T0(12) && t < T0(14);
    if (t >= T0(12) && t < T0(13)) {
      const u = clamp((t - T0(12)) / D(12)), x = lerp(-16, 2, u), hop = prog(t, T1(12) - 0.9, 0.8, ease.inOut);
      gus.position.set(x, BANK + Math.abs(Math.sin(t * 9)) * 0.12 * (1 - hop) + hop * 9, lerp(0, ZB - 1, hop));
      const look = t > wFamous - 0.2 ? Math.sin((t - wFamous) * 4.5) * 0.9 : 0;
      gus.rotation.set(0, look, 0); gus.userData.flap(t, hop > 0.02); if (hop <= 0.02) fold(gus);
    } else if (t >= T0(13) && t < T0(14)) {
      const jolt = t > wHits ? Math.exp(-(t - wHits) * 5) * Math.sin((t - wHits) * 30) * 0.15 : 0;
      const lean = prog(t, wBoat, 0.8) * (1 - prog(t, wHits, 0.4)) ;
      gus.position.set(9, SHOP_TOP - 0.05 + jolt, ZB + 0.3);
      gus.rotation.order = 'YXZ'; gus.rotation.set(0, -Math.PI / 2 + 0.5, -0.5 * lean); gus.userData.flap(t, false); fold(gus);
    }
    { gus.updateMatrixWorld(true); const hp = gus.localToWorld(new THREE.Vector3(0.7, 1.3, 0));
      const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      bubBridge.position.set(hp.x - cr.x * 0.4, hp.y + 0.5, hp.z - cr.z * 0.4); vis(bubBridge, t, wFamous - 0.6, T1(12) - 1.0); if (bubBridge.visible) pop(bubBridge, t, wFamous - 0.6);
      bubOh.position.set(hp.x - cr.x * 0.6, hp.y + 0.4, hp.z - cr.z * 0.6); vis(bubOh, t, wHits - 0.05, T0(14)); if (bubOh.visible) pop(bubOh, t, wHits - 0.05); }

    // S16 final Gus on the balustrade, facing the camera (camera to his west)
    gusF.visible = t >= T0(16) - 0.05;
    if (gusF.visible) {
      const k = prog(t, T0(16) - 0.05, 0.6, ease.out), u = clamp((t - T0(16)) / (END - T0(16)));
      gusF.position.set(GFX + lerp(1.5, 0, k), GFY + lerp(1.5, 0, k), GFZ);
      gusF.rotation.set(0, Math.PI - finA(ease.cruise(u)) * 0.0 + finYaw(u) + Math.sin(t * 2.4) * 0.05, 0);
      gusF.userData.flap(t, k < 0.97); if (k >= 0.97) fold(gusF);
    }
    { gusF.updateMatrixWorld(true); const hp = gusF.localToWorld(new THREE.Vector3(0.7, 1.2, 0)); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.set(hp.x + cr.x * 0.95, hp.y - 0.42, hp.z + cr.z * 0.95); }
    vis(bubNext, t, T0(16) + 0.45, 1e9); if (bubNext.visible) pop(bubNext, t, T0(16) + 0.45);
  });
  const finA = u => 0;
  function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) c.rotation.x = 1.4 * c.userData.side; }); }
  const camA = u => lerp(0.8, -0.2, u);            // final camera azimuth around Gus (0 = due west of him)
  const finYaw = u => camA(u) * 0.8 + 0.35;         // three-quarter toward camera

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: skim low along the west quay wall, ferry crossing ahead, empty fields beyond
  dir.follow(0, (t, u) => { const k = t < 3 ? t / 3 * 0.8 : 0.8 + 0.2 * ease.out(clamp((t - 3) / (T0(1) - 3))), z = lerp(-290, -46, k), turn = prog(t, 2.9, 2.0, ease.inOut); return { pos: [-17.6 + turn * 1.5 + Math.sin(t * 1.7) * 0.15, 1.25 + Math.sin(t * 2.3) * 0.1 + turn * 2.6, z], look: [lerp(-21.0, 3, turn), lerp(1.9, 4.5, turn), z + lerp(9, 26, turn)] }; }, 64);
  // S1: over the empty east fields, plots pop
  dir.follow(T0(1), (t, u) => { const x = lerp(22, 112, ease.cruise(u)); return { pos: [x, BANK + lerp(3.2, 5.5, u), -52 + Math.sin(t * 1.3) * 0.4], look: [x + 20, BANK + 1, -14] }; });
  // S2: bridge rises from the water, seen from downstream
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(17, -12, ease.cruise(u)), lerp(1.6, 3.6, u), lerp(24, 19, u)], look: [lerp(6, -4, u), 3.2, 0] }));
  // S3: on the bare deck, walkers hurry in the wind
  dir.follow(T0(3), (t, u) => { const x = lerp(-34, -8, ease.cruise(u)); return { pos: [x, BANK + 2.1, -1.5], look: [x + 10, BANK + 1.2, 0.8] }; }, 58);
  // S4: shops pop along both sides
  dir.follow(T0(4), (t, u) => { const x = lerp(-30, 6, ease.cruise(u)); return { pos: [x, BANK + lerp(14, 10, u), 18], look: [x + 12, BANK + 2, 0] }; });
  // S5: street level between the shopfronts
  dir.follow(T0(5), (t, u) => { const x = lerp(-40, -4, ease.cruise(u)); return { pos: [x, BANK + 1.7, 0.6 + Math.sin(t * 1.4) * 0.3], look: [x + 12, BANK + 1.9, 0] }; }, 62);
  // S6: from the south, the 45 m dimension
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(28, -22, k), BANK + lerp(9, 7, u), lerp(34, 29, u)], look: [lerp(6, -4, k), BANK + 6, 0] }; });
  // S7: upstream, low along the north side: back rooms slide out
  dir.follow(T0(7), (t, u) => { const x = lerp(-18, 12, ease.cruise(u)); return { pos: [x, lerp(2.6, 4.2, u), -ZB - 9.5], look: [x + 7, BANK + 2.8, -ZB] }; }, 60);
  // S8: swing round to the neat south front
  dir.follow(T0(8), (t, u) => { const x = lerp(20, -15, ease.cruise(u)); return { pos: [x, lerp(3.2, 5.5, u), ZB + 12.5], look: [x - 7, BANK + 3.5, ZB] }; }, 60);
  // S9: aerial east, the new town grows
  dir.follow(T0(9), (t, u) => { const x = lerp(-20, 60, ease.cruise(u)); return { pos: [x, BANK + lerp(34, 44, u), lerp(-58, -66, u)], look: [x + 60, BANK, 0] }; });
  // S10: flood rises against the north side
  dir.follow(T0(10), (t, u) => { const fy = floodY(t); return { pos: [lerp(18, -12, ease.cruise(u)), Math.max(4, fy + 3.5), lerp(-36, -30, u)], look: [lerp(4, -4, u), BANK + 1, -ZB] }; });
  // S11: rebuilt, orbit on the north side
  dir.follow(T0(11), (t, u) => { const a = lerp(-2.45, -3.35, ease.cruise(u)), r = 27; return { pos: [Math.sin(a) * r, BANK + 6 - u * 2, Math.cos(a) * r], look: [0, BANK + 3, -ZB] }; });
  // S12: Gus in the street, camera alongside
  dir.follow(T0(12), (t, u) => { const g = gus.position, hop = prog(t, T1(12) - 0.9, 0.8, ease.inOut); return { pos: [g.x - 5.4 + u * 1.2, BANK + 2.2 + hop * 9, -1.6 + hop * 1.4], look: [g.x + 1.2, g.y + 1.1, g.z] }; }, 58);
  // S13: boat glides out under the middle arch, camera cranes up to Gus on the cornice
  dir.follow(T0(13), (t, u) => { const up = prog(t, wHits - 1.0, 1.4, ease.inOut); return { pos: [lerp(6, 12, up), lerp(1.6, 13.5, up), lerp(26, 20, u) - up * 6], look: [lerp(0, 9, up), lerp(2.6, SHOP_TOP + 0.9, up), lerp(0, ZB, up)] }; }, 56);
  // S14: low over the horseshoe weir, bridge behind
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-16, 16, k), lerp(2.6, 3.4, u), lerp(WZ1 + 11, WZ1 + 9, u)], look: [lerp(-6, 6, k), 2.5, 14] }; }, 62);
  // S15: golden hero from downstream
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-12, -3, k), lerp(4.5, 9, k), lerp(92, 64, k)], look: [0, lerp(8, 9.5, k), 0] }; }, 48);
  // S16: Gus on the balustrade, camera eases toward him
  dir.follow(T0(16), (t, u) => { const a = camA(ease.cruise(u)), r = lerp(4.3, 3.95, u), g = new THREE.Vector3(GFX, GFY + 0.6, GFZ); return { pos: [g.x - Math.cos(a) * r, g.y + 0.85, g.z + Math.sin(a) * r], look: [g.x, g.y + 1.37, g.z] }; });
  dir.punch([w1767, wShops, w45, wTiny, wPed, w1774, wFloods, wHits, w1972, T0(15) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w1767, wShops + 0.3, w45, wPed + 0.5, w1774, w1799, wFamous - 0.6, w1972, T0(15) + 0.3, T0(16) + 0.45].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wArches - 0.2, type: 'thud' }, { t: wNorth, type: 'thud' }, { t: wHits, type: 'ding' }, { t: T1(11) - 0.4, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sanity checks ----------------
  {
    const update = t => updaters.forEach(f => f(t));
    const bad = [], band = [], gusLog = [];
    const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });
    const v = new THREE.Vector3();
    for (let t = 0; t < END; t += 0.1) {
      update(t); dir.apply(t); const lf = camera.fov; camera.fov = 2 * Math.atan(Math.tan(lf * Math.PI / 360) / camera.aspect) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); const c = camera.position;
      let why = '';
      if (Math.abs(c.x) > RW + 0.2 && c.y < BANK + 0.8) why = 'bank';
      if (Math.abs(c.x) < RW && c.y < 0.4) why = 'water';
      if (t > T0(2) + 1 && Math.abs(c.x) < XB && Math.abs(c.z) < ZB && c.y < BANK) why = 'bridge';
      if (t > T0(4) && Math.abs(c.x) < XB - 1 && Math.abs(c.z) > ZR && Math.abs(c.z) < ZB && c.y < SHOP_TOP + 1) why = 'shops';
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
      if (t >= T0(16)) {
        gusF.updateMatrixWorld(true);
        const body = [[0.675, 0.6, 0], [-0.675, 0.6, 0], [0, 1.05, 0], [0, 0.15, 0], [0, 0.6, 0.45], [0, 0.6, -0.45]].map(q => gusF.localToWorld(new THREE.Vector3(...q)).project(camera));
        const head = gusF.localToWorld(new THREE.Vector3(0.68, 1.47, 0)).project(camera), feet = gusF.localToWorld(new THREE.Vector3(0.05, 0, 0)).project(camera), ctr = gusF.localToWorld(new THREE.Vector3(0, 0.6, 0)).project(camera);
        const xs = body.map(p => (p.x + 1) / 2);
        gusLog.push(`${t.toFixed(1)}:bw${(Math.max(...xs) - Math.min(...xs)).toFixed(2)} c${((1 - ctr.y) / 2).toFixed(2)} head${((1 - head.y) / 2).toFixed(2)} feet${((1 - feet.y) / 2).toFixed(2)}`);
      }
    }
    if (bad.length) console.error('pulteney: camera inside geometry at ' + bad.join(' '));
    if (band.length) console.error('pulteney: overlay in caption band/edge at ' + band.filter((_, i) => i % 2 === 0).join(' '));
    console.error('pulteney: gus final ' + gusLog.filter((_, i) => i % 3 === 0).join(' '));
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

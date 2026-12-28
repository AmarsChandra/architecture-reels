// Pigeon towers (dovecotes) of Isfahan — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, dryGroundTexture, soilTexture, mudBrickTexture, plasterTexture, nestTexture, poplar, donkeyCart } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;

  // ---------------- materials ----------------
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);   // keeps z <= constant (cutaway removes the front half)
  const C = { clippingPlanes: [clipPlane], clipShadows: true };
  const brickTex = mudBrickTexture(); brickTex.repeat.set(36, 11);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95, ...C });
  const brickMatS = new THREE.MeshStandardMaterial({ map: (() => { const t = mudBrickTexture(); t.repeat.set(10, 3); return t; })(), roughness: 0.95, ...C });
  const nestBase = nestTexture();
  const nestMat = (rx, ry) => { const t = nestBase.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide, ...C }); };
  const plasterMat = new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.55, side: THREE.DoubleSide, ...C });
  const darkMat = kit.mat(0x1e140d);
  const woodMat = kit.mat(0x7a5434);
  const dungMat = new THREE.MeshStandardMaterial({ color: 0x5e4a36, roughness: 1, flatShading: true, ...C });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 1, ...C });

  // ---------------- world: dry plain ----------------
  const gTex = dryGroundTexture(); gTex.repeat.set(3000 / 8, 3000 / 8);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // distant mountains
  { const r = rng(2), mm = kit.mat(0xb59c86, { roughness: 1 }), mm2 = kit.mat(0xa38c78, { roughness: 1 });
    for (let k = 0; k < 46; k++) { const a = -0.5 + k / 45 * (Math.PI + 1.0), d = 700 + r() * 250; const h = 60 + r() * 120, w = 90 + r() * 120; const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5 + Math.floor(r() * 3)), k % 2 ? mm : mm2); m.position.set(Math.cos(a + Math.PI) * d * -1 * 0 + (k / 45 - 0.5) * 2200, h / 2 - 4, -d); m.rotation.y = r() * 3; scene.add(m); }
    for (let k = 0; k < 30; k++) { const s = k % 2 ? 1 : -1, d = 700 + r() * 200, z = -500 + k * 60; const h = 50 + r() * 90, w = 80 + r() * 100; const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 6), mm2); m.position.set(s * d, h / 2 - 4, z); scene.add(m); } }
  // distant city (low flat-roofed mud houses) to the north
  { const r = rng(4), N = 1400, hm = inst(scene, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xd2b48c), N, false); let n = 0;
    for (let i = 0; i < N; i++) { const x = -500 + r() * 1000, z = -230 - Math.pow(r(), 0.8) * 260; const w = 5 + r() * 9; dm.position.set(x, 0, z); dm.rotation.set(0, (r() - 0.5) * 0.2, 0); dm.scale.set(w, 3 + r() * 6, w * (0.7 + r() * 0.5)); dm.updateMatrix(); hm.setMatrixAt(n++, dm.matrix); }
    hm.count = n; hm.instanceMatrix.needsUpdate = true; }
  // poplar rows along an irrigation channel and the road
  { const r = rng(6); for (let x = -330; x < 330; x += 7 + r() * 4) { if (Math.abs(x) > 8) poplar(kit, scene, [x, -40 + (r() - 0.5) * 1.5], 0.9 + r() * 0.4); }
    for (let x = -330; x < 330; x += 9 + r() * 5) poplar(kit, scene, [x, 66 + (r() - 0.5) * 1.5], 0.9 + r() * 0.4);
    for (let z = -36; z < 60; z += 8 + r() * 4) { poplar(kit, scene, [-108 + r(), z], 1 + r() * 0.3); poplar(kit, scene, [96 + r(), z], 1 + r() * 0.3); } }
  const channel = new THREE.Mesh(new THREE.PlaneGeometry(700, 1.6), kit.mat(0x6fa7c0, { roughness: 0.25 })); channel.rotation.x = -Math.PI / 2; channel.position.set(0, 0.03, -37); scene.add(channel);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(800, 7), kit.mat(0xc7ab84, { roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.025, 72); road.receiveShadow = true; scene.add(road);
  const cars = [0, 1, 2, 3, 4].map(k => ({ g: kit.car(scene, [0, 0, 0], P.cars[k % P.cars.length], 0), x0: -300 + k * 130, v: k % 2 ? 9 : -8, z: k % 2 ? 70.5 : 73.5 }));

  // ---------------- melon fields ----------------
  const HOOK = { x0: -238, x1: -140, z: 34 };
  const keepOut = (x, z) => Math.hypot(x, z) < 15 || (x > 3 && x < 27 && z > 6 && z < 27) || (Math.abs(x + 3) < 3 && z > 8 && z < 40) || Math.hypot(x + 30, z - 24) < 3.5 || (Math.abs(z - 72) < 6) || Math.abs(z - HOOK.z) < 0.9 && x < -130;
  const soilT = soilTexture(); soilT.repeat.set(1, 1);
  const melonGeo = new THREE.SphereGeometry(0.32, 9, 6), leafGeo = new THREE.IcosahedronGeometry(0.3, 0);
  const NM = 14000, melons = inst(scene, melonGeo, new THREE.MeshStandardMaterial({ roughness: 0.6 }), NM, false), leaves = inst(scene, leafGeo, kit.mat(0x6e9a3c), NM, false);
  const mP = [];
  { const r = rng(44);
    const patch = (cx, cz, wx, wz) => {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(wx, wz), new THREE.MeshStandardMaterial({ map: (() => { const t = soilT.clone(); t.needsUpdate = true; t.repeat.set(wx / 8, wz / 1.6); return t; })(), roughness: 1 })); s.rotation.x = -Math.PI / 2; s.position.set(cx, 0.02, cz); s.receiveShadow = true; scene.add(s);
      for (let z = cz - wz / 2 + 0.5; z < cz + wz / 2; z += 1.6) for (let x = cx - wx / 2 + 0.4; x < cx + wx / 2; x += 0.9 + r() * 0.5) { if (mP.length >= NM || keepOut(x, z)) continue; mP.push([x + (r() - 0.5) * 0.3, z + (r() - 0.5) * 0.35, r() * 6, 0.75 + r() * 0.5, r()]); }
    };
    patch(-189, 34, 110, 14);           // hook strip (both sides of the camera lane)
    patch(-40, 34, 60, 40); patch(34, 44, 70, 30); patch(-30, -18, 40, 20); patch(28, -20, 34, 22); patch(-75, 10, 30, 50); patch(70, 10, 40, 40);
    patch(-150, 52, 70, 22); patch(-140, 8, 50, 30); patch(130, 40, 60, 40); patch(-10, 100, 120, 40); }
  const nMel = mP.length; melons.count = leaves.count = nMel;
  const dryC = new THREE.Color(0xc9b36a), ripeC = new THREE.Color(0x5f9a3a), ripeC2 = new THREE.Color(0xd9c25a), tmpC = new THREE.Color();
  let melonState = -1;
  const setMelons = g => {
    if (Math.abs(g - melonState) < 0.004) return; melonState = g;
    for (let i = 0; i < nMel; i++) { const [x, z, a, s, c] = mP[i], sc = s * lerp(0.6, 1.05, g); dm.position.set(x, 0.18 * sc, z); dm.rotation.set(0, a, 0); dm.scale.set(sc * 1.25, sc * 0.85, sc); dm.updateMatrix(); melons.setMatrixAt(i, dm.matrix); tmpC.copy(dryC).lerp(c > 0.5 ? ripeC : ripeC2, g); melons.setColorAt(i, tmpC);
      dm.position.set(x + 0.35, 0.08, z + 0.25); dm.rotation.set(0, a + 1, 0); const ls = lerp(0.7, 1.2, g); dm.scale.set(ls * 1.4, ls * 0.35, ls); dm.updateMatrix(); leaves.setMatrixAt(i, dm.matrix); }
    melons.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true; melons.instanceColor.needsUpdate = true;
    leaves.material.color.setHex(0x8f9a4c).lerp(new THREE.Color(0x5e9a3a), g);
  };
  setMelons(0);
  // hook farmers with hoes, and a cart on the lane
  const hoers = [-205, -186, -170, -158].map((x, k) => { const p = kit.person(scene, [x, 0, HOOK.z + (k % 2 ? 2.4 : -2.6)], 1); const hoe = new THREE.Group(); hoe.position.set(0, 1.1, 0.2); p.add(hoe); kit.box(hoe, [0.06, 0.06, 1.4], 0, [0, 0, 0.6], { material: woodMat }); kit.box(hoe, [0.3, 0.25, 0.05], 0, [0, -0.1, 1.3], { material: darkMat }); p.userData.hoe = hoe; p.rotation.y = k % 2 ? Math.PI : 0; return p; });
  const hookCart = donkeyCart(kit, scene); hookCart.position.set(-180, 0, HOOK.z - 5.2); hookCart.userData.load.forEach(b => (b.visible = false));

  // ---------------- the hero tower ----------------
  const R = 6, H = 11, RT = R * 0.97;
  const tower = new THREE.Group(); scene.add(tower);
  const drumG = new THREE.CylinderGeometry(RT, R, H, 56, 1, true).translate(0, H / 2, 0);
  const drum = new THREE.Mesh(drumG, brickMat); drum.castShadow = drum.receiveShadow = true; tower.add(drum);
  const lining = new THREE.Mesh(new THREE.CylinderGeometry(RT - 0.14, R - 0.14, H, 56, 1, true).translate(0, H / 2, 0), nestMat(36, 11)); lining.receiveShadow = true; tower.add(lining);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(RT + 0.18, RT + 0.18, 0.4, 56, 1, true), brickMatS); lip.position.y = H - 0.2; lip.castShadow = true; tower.add(lip);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.1, 40), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04; tower.add(floor);
  // door at the base (front)
  const doorHole = kit.box(tower, [1.0, 1.7, 0.3], 0, [0, 0, R - 0.05], { material: darkMat });
  const doorPiv = new THREE.Group(); doorPiv.position.set(-0.5, 0, R + 0.12); tower.add(doorPiv);
  const doorPanel = kit.box(doorPiv, [1.0, 1.7, 0.1], 0, [0.5, 0, 0], { material: woodMat });
  // inner honeycomb: nested cylinders + radial walls
  const RINGS = [4.3, 2.6, 0.9], HI = H - 0.5;
  const rings = RINGS.map(r => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, HI, 40, 1, true).translate(0, HI / 2, 0), nestMat(Math.round(TAU * r), 10)); m.castShadow = m.receiveShadow = true; tower.add(m); return m; });
  const radial = [[], [], []];
  const wallZones = [[RINGS[0], R - 0.14, 16], [RINGS[1], RINGS[0], 10], [RINGS[2], RINGS[1], 6]];
  wallZones.forEach(([r0, r1, n], zi) => { const len = r1 - r0, mtl = nestMat(Math.max(1, Math.round(len)), 10);
    for (let k = 0; k < n; k++) { const a = (k + 0.5 * zi) / n * TAU; const g = new THREE.Group(); g.rotation.y = a; tower.add(g); const w = new THREE.Mesh(new THREE.BoxGeometry(len, HI, 0.16).translate(0, HI / 2, 0), mtl); w.position.x = r0 + len / 2; w.castShadow = w.receiveShadow = true; g.add(w); radial[zi].push(w); } });
  const innerAll = [...rings, ...radial.flat()];
  // birds sitting in nest holes (concave faces of the back half, for the cutaway)
  const holeP = [];
  { const r = rng(33);
    for (const rr of [R - 0.26, RINGS[0] - 0.12, RINGS[1] - 0.12]) { const n = Math.round(TAU * rr / 0.5);
      for (let j = 0; j < 21; j++) for (let k = 0; k < n; k++) { const a = (k + (j % 2) * 0.5) / n * TAU, x = Math.sin(a) * rr, z = Math.cos(a) * rr; if (z > 0.3) continue; const y = 0.25 + j * 0.5; if (y > HI - 0.2 && rr < R - 1) continue; if (r() < 0.25) continue; holeP.push([x, y, z, a, r()]); } } }
  holeP.sort((p, q) => (p[1] + p[4] * 3) - (q[1] + q[4] * 3));
  const NH = holeP.length;
  const hBody = inst(tower, new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8d95a3, roughness: 0.8, ...C }), NH, false);
  const hHead = inst(tower, new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5f8f88, roughness: 0.8, ...C }), NH, false);
  for (let i = 0; i < NH; i++) { const [x, y, z, a] = holeP[i], inward = -1; dm.position.set(x * 0.985, y + 0.02, z * 0.985); dm.rotation.set(0, a, 0); dm.scale.set(1, 0.85, 1.25); dm.updateMatrix(); hBody.setMatrixAt(i, dm.matrix); const hx = x + Math.sin(a) * 0.12 * inward, hz = z + Math.cos(a) * 0.12 * inward; dm.position.set(hx, y + 0.13, hz); dm.scale.set(1, 1, 1); dm.updateMatrix(); hHead.setMatrixAt(i, dm.matrix); }
  hBody.instanceMatrix.needsUpdate = hHead.instanceMatrix.needsUpdate = true; hBody.count = hHead.count = 0;
  // fertiliser pile + falling pellets
  const pile = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.2, R - 0.2, 1, 40).translate(0, 0.5, 0), dungMat); pile.receiveShadow = true; tower.add(pile);
  const NPel = 260, pellets = inst(tower, new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1, ...C }), NPel, false);
  const pelP = []; { const r = rng(55); for (let i = 0; i < NPel; i++) { const zone = Math.floor(r() * 3), r0 = [RINGS[0], RINGS[1], RINGS[2]][zone], r1 = [R - 0.2, RINGS[0], RINGS[1]][zone], rr = r0 + 0.2 + r() * (r1 - r0 - 0.4), a = Math.PI * (0.6 + r() * 0.8); pelP.push([Math.sin(a) * rr, Math.cos(a) * rr, r()]); } }
  // roof: timber beams (rejected), mud brick dome bands, turrets, central lantern
  const beams = []; for (let k = 0; k < 6; k++) { const b = kit.box(scene, [2 * RT + 0.6, 0.35, 0.35], 0, [0, 0, 0], { material: woodMat }); b.userData.z = -RT * 0.75 + k * RT * 0.3; beams.push(b); }
  const RD = RT + 0.05, DS = 0.42, NB = 6;
  const domeMat = new THREE.MeshStandardMaterial({ map: (() => { const t = mudBrickTexture('#c9a070'); t.repeat.set(30, 2); return t; })(), roughness: 0.95, side: THREE.DoubleSide, ...C });
  const domeBands = []; for (let k = 0; k < NB; k++) { const th = Math.PI / 2 / NB; const m = new THREE.Mesh(new THREE.SphereGeometry(RD, 48, 2, 0, TAU, Math.PI / 2 - (k + 1) * th, th + 0.002), domeMat); m.scale.y = DS; m.position.y = H; m.castShadow = true; m.receiveShadow = true; tower.add(m); domeBands.push(m); }
  const domeY = r => H + DS * RD * Math.sqrt(Math.max(0, 1 - (r / RD) ** 2));
  const turrets = []; const TR = R - 1.15;
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU + 0.2, g = new THREE.Group(); g.position.set(Math.sin(a) * TR, domeY(TR) - 0.6, Math.cos(a) * TR); g.rotation.y = a; tower.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 2.4, 14).translate(0, 1.2, 0), brickMatS); c.castShadow = true; g.add(c);
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 6, 0, TAU, 0, Math.PI / 2), domeMat); d.position.y = 2.4; d.castShadow = true; g.add(d);
    for (const s of [-0.28, 0.28]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.2), darkMat); h.position.set(s, 1.95, 0.74); g.add(h); }
    turrets.push(g);
  }
  const lantern = new THREE.Group(); lantern.position.y = domeY(0) - 0.3; tower.add(lantern);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 1.4, 20).translate(0, 0.7, 0), brickMatS); c.castShadow = true; lantern.add(c); const d = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 8, 0, TAU, 0, Math.PI / 2), domeMat); d.position.y = 1.4; d.castShadow = true; lantern.add(d);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.35, 0.2), darkMat); h.position.set(Math.sin(a) * 1.52, 1.0, Math.cos(a) * 1.52); h.rotation.y = a; lantern.add(h); } }
  const turretTop = k => { const g = turrets[k]; return V3(g.position.x, g.position.y + 2.0, g.position.z).multiplyScalar(1).add(V3(Math.sin(g.rotation.y) * 0.8, 0, Math.cos(g.rotation.y) * 0.8)); };
  // smooth plaster band (snake-proofing), in arcs that sweep around
  const NBand = 28, band = []; for (let k = 0; k < NBand; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.04, R + 0.06, 2.2, 3, 1, true, k / NBand * TAU, TAU / NBand + 0.01), plasterMat); m.position.y = 1.3 + 1.1; m.receiveShadow = true; tower.add(m); band.push(m); }
  // ring of crack lines for the panic shake
  const cracks = []; { const r = rng(61); for (let k = 0; k < 7; k++) { const a = -0.7 + k * 0.23 + (r() - 0.5) * 0.1, y = 4 + r() * 5; const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1, 0.05), darkMat); m.geometry.translate(0, -0.5, 0); m.position.set(Math.sin(a) * (R - 0.02), y, Math.cos(a) * (R - 0.02)); m.rotation.set(0, a, (r() - 0.5) * 0.6); m.userData.len = 1 + r() * 1.6; tower.add(m); cracks.push(m); } }

  // ---------------- pole box (naive version) ----------------
  const PB = V3(-30, 0, 24);
  const pole = new THREE.Group(); pole.position.copy(PB); scene.add(pole);
  kit.box(pole, [0.14, 2.2, 0.14], 0, [0, 0, 0], { material: woodMat });
  const pbox = new THREE.Group(); pbox.position.y = 2.2; pole.add(pbox);
  kit.box(pbox, [1.3, 0.8, 0.8], 0, [0, 0, 0], { material: kit.mat(0xa77a4a) });
  const roofL = kit.box(pbox, [0.8, 0.07, 0.95], 0, [-0.33, 0.9, 0], { material: woodMat }); roofL.rotation.z = 0.5;
  const roofR = kit.box(pbox, [0.8, 0.07, 0.95], 0, [0.33, 0.9, 0], { material: woodMat }); roofR.rotation.z = -0.5;
  for (const x of [-0.35, 0.35]) kit.box(pbox, [0.25, 0.3, 0.05], 0, [x, 0.25, 0.41], { material: darkMat });
  const miniBird = (parent, s = 1) => { const g = new THREE.Group(); parent.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), kit.mat(0x8d95a3)); b.scale.set(1.35, 0.85, 0.9); b.position.y = 0.17; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0x5f8f88)); h.position.set(0.2, 0.32, 0); g.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 5), kit.mat(0xf2b632)); bk.rotation.z = -Math.PI / 2; bk.position.set(0.32, 0.31, 0); g.add(bk); g.scale.setScalar(s); return g; };
  const boxBirds = []; for (let k = 0; k < 12; k++) { const b = miniBird(scene, 0.9); b.userData.k = k; boxBirds.push(b); }
  const boxSlot = k => { const row = Math.floor(k / 6), col = k % 6; return V3(PB.x - 0.6 + col * 0.24, 2.2 + (row ? 1.05 : 0.82) + (row ? 0.12 : 0), PB.z + (row ? 0.05 : 0.5)); };
  const tinyPile = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.2, 10), kit.mat(0x5e4a36)); tinyPile.position.set(PB.x + 0.8, 0.1, PB.z + 0.6); scene.add(tinyPile);
  const lonely = [0, 1, 2].map(() => miniBird(tower, 1.2));

  // ---------------- flock ----------------
  const NF = 150, fBody = inst(scene, new THREE.SphereGeometry(0.2, 7, 5), kit.mat(0x8a929f), NF, false), fWing = inst(scene, new THREE.BoxGeometry(0.34, 0.03, 1.0), kit.mat(0x6c7482), NF, false);
  const fp = []; { const r = rng(71); for (let i = 0; i < NF; i++) fp.push([r() * TAU, 0.6 + r() * 0.8, (r() - 0.5) * 2, r(), r()]); }
  const _p = V3(), _q = V3();
  const setBird = (i, p, yaw, t, s = 1) => { dm.position.copy(p); dm.rotation.set(0, yaw, 0); dm.scale.set(1.4 * s, 0.8 * s, 0.8 * s); dm.updateMatrix(); fBody.setMatrixAt(i, dm.matrix); dm.scale.set(s, s, s * (0.25 + 0.75 * Math.abs(Math.sin(t * 17 + i * 1.7)))); dm.updateMatrix(); fWing.setMatrixAt(i, dm.matrix); };
  const hideBird = i => { dm.position.set(0, -50, 0); dm.scale.setScalar(0.001); dm.updateMatrix(); fBody.setMatrixAt(i, dm.matrix); fWing.setMatrixAt(i, dm.matrix); };
  const swirl = (i, t, cx, cy, cz, rad, hgt, sp = 0.7, s = 1) => { const [a0, rk, hk] = fp[i], a = a0 + t * sp * (0.8 + rk * 0.4), rr = rad * rk; _p.set(cx + Math.cos(a) * rr, cy + hk * hgt + Math.sin(t * 2 + i) * 0.4, cz + Math.sin(a) * rr); setBird(i, _p, -a - Math.PI, t, s); };

  // ---------------- snake ----------------
  const NS = 16, snake = []; for (let k = 0; k < NS; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17 * (k === 0 ? 1.25 : 1 - k / NS * 0.6), 8, 6), kit.mat(k % 3 ? 0x6b7a2e : 0x4e5a22)); m.castShadow = true; scene.add(m); snake.push(m); }
  const snakeEyes = [1, -1].map(() => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0xffe14a)); scene.add(e); return e; });
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.02, 0.04), kit.mat(0xd8343a)); scene.add(tongue);

  // ---------------- Gus gag props: farmer, invoice, seed; garden wall for the finale ----------------
  const FG = V3(14, 0, 18.5);
  const farmer = kit.person(scene, [FG.x, 0, FG.z], 1);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 12), kit.mat(0xe9e0cc)); hat.position.y = 1.7; farmer.add(hat);
  const fArm = new THREE.Group(); fArm.position.set(0, 1.15, 0.18); farmer.add(fArm); kit.box(fArm, [0.09, 0.09, 0.55], 0x161616, [0, 0, 0.26]);
  const scroll = new THREE.Group(); scene.add(scroll);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10), kit.mat(0xfff6e0)); p.rotation.x = Math.PI / 2; scroll.add(p); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshStandardMaterial({ color: 0xfff6e0, side: THREE.DoubleSide })); s.position.set(0, -0.2, 0); scroll.add(s); const ln = kit.mat(0x333333); for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.025), ln); l.position.set(0, -0.12 - k * 0.07, 0.003); scroll.add(l); } }
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), kit.mat(0xf4ecd0)); seed.scale.set(1.6, 0.6, 1); scene.add(seed);
  const WL = V3(13, 0, 11.5), WLEN = 7, WH = 1.4;
  kit.box(scene, [WLEN, WH, 0.6], 0, [WL.x, 0, WL.z], { material: brickMatS });
  kit.box(scene, [WLEN + 0.2, 0.12, 0.75], 0, [WL.x, WH, WL.z], { material: kit.mat(0xb8916a) });
  const yard = []; for (let k = 0; k < 3; k++) yard.push(kit.person(scene, [0, 0, 0], 1));
  const cart = donkeyCart(kit, scene);
  const haulers = [0, 1].map(() => { const p = kit.person(scene, [0, 0, 0], 1); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.38, 10), kit.mat(0xb08a4a)); b.position.set(0, 1.9, 0); p.add(b); p.userData.b = b; return p; });

  // ---------------- skyline of towers (S16+) ----------------
  const NT = 140, skyP = [];
  { const r = rng(91); let tries = 0; while (skyP.length < NT && tries++ < 5000) { const a = r() * TAU, d = 30 + Math.pow(r(), 0.7) * 330, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8 - 30; if (z < -215 || Math.abs(z - 72) < 10 || (x > -20 && x < 30 && z > -10 && z < 45)) continue; if (skyP.some(([px, pz]) => Math.hypot(px - x, pz - z) < 14)) continue; skyP.push([x, z, 0.55 + r() * 0.55, d]); } }
  const sDrum = inst(scene, new THREE.CylinderGeometry(RT, R, H, 20).translate(0, H / 2, 0), brickMatS, skyP.length, true);
  const sDome = inst(scene, new THREE.SphereGeometry(RD, 16, 6, 0, TAU, 0, Math.PI / 2).scale(1, DS, 1).translate(0, H, 0), domeMat, skyP.length, false);
  const sBand = inst(scene, new THREE.CylinderGeometry(R + 0.05, R + 0.06, 2.2, 20, 1, true).translate(0, 2.4, 0), plasterMat, skyP.length, false);
  const sTur = inst(scene, new THREE.CylinderGeometry(0.75, 0.85, 2.6, 8).translate(0, 1.3, 0), brickMatS, skyP.length * 6, false);
  let skyState = -1;
  const setSky = t => {
    const key = Math.round(t * 30); if (key === skyState) return; skyState = key;
    let n = 0;
    skyP.forEach(([x, z, s, d], i) => { const k = Math.max(0.001, pk(t, T0(16) + 0.3 + d / 330 * 2.4, 0.5));
      dm.position.set(x, 0, z); dm.rotation.set(0, i, 0); dm.scale.set(s, s * k, s); dm.updateMatrix(); sDrum.setMatrixAt(i, dm.matrix); sDome.setMatrixAt(i, dm.matrix); sBand.setMatrixAt(i, dm.matrix);
      for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + i; dm.position.set(x + Math.sin(a) * TR * s, (H + 0.6) * s * k, z + Math.cos(a) * TR * s); dm.rotation.set(0, 0, 0); dm.scale.set(s, s * k, s); dm.updateMatrix(); sTur.setMatrixAt(n++, dm.matrix); } });
    [sDrum, sDome, sBand, sTur].forEach(m => (m.instanceMatrix.needsUpdate = true));
  };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    melons: lab('MELONS', { color: '#c8ff8a' }), dry: lab('DRY PLAIN', { color: '#ffd9a0' }), fert: lab('NEEDS FERTILISER'),
    pigeons: lab('WILD PIGEONS'), drop: lab('DROPPINGS = FERTILISER', { color: '#ffe08a' }),
    box: lab('POLE BOX'), dozen: lab('FITS A DOZEN', { color: '#ffcf7a' }), need: lab('NEED: MOUNTAINS', { color: '#ff9a7a' }),
    brick: lab('SUN-DRIED MUD BRICK'), wasted: lab('WASTED SPACE', { color: '#ff9a7a' }),
    honey: lab('HONEYCOMB WALLS'), holes: lab('NEST HOLES', { color: '#ffe08a' }), nested: lab('NESTED CYLINDERS'),
    n1: lab('5,000–7,000 HOLES'), n2: lab('UP TO 14,000 BIRDS?', { color: '#ffe08a' }),
    timber: lab('NO TIMBER', { color: '#ff9a7a' }), domes: lab('MUD BRICK DOMES'), top: lab('ENTRANCES ON TOP', { color: '#bfe3ff' }),
    snake: lab('SNAKE!', { color: '#c6ff7a' }), panic: lab('PANIC', { color: '#ff9a7a' }),
    high: lab('TINY, HIGH ENTRANCES'), smooth: lab('SMOOTH PLASTER BAND', { color: '#fff2c8' }),
    fertL: lab('FERTILISER', { color: '#ffe08a' }), year: lab('ONCE A YEAR'), sky: lab('3,000+ TOWERS', { color: '#ffe08a' }),
    title: lab('PIGEON TOWERS'), sub: lab('Isfahan, Iran'), sub2: lab('mud-brick dovecotes', { color: '#fff2c8' }),
  };
  const B = { inv: kit.bubble(scene, 'Invoice: fertiliser!', [0, 0, 0], 3), one: kit.bubble(scene, '…one seed?', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const melT = wt(/melon/i, 0, 1.0), dryT = wt(/dry/i, 0, 1.8), fertT = wt(/fertil/i, 0, 4.4);
  const boxT = wt(/box/i, 2, 1.8), dozT = wt(/dozen/i, 3, 1.6), mtnT = wt(/mountain/i, 3, 2.8);
  const growT0 = T0(4) + 0.4, growT1 = T1(4) - 0.1;
  const honT = wt(/honeycomb/i, 6, 1.6), holeT = wt(/nest|holes/i, 6, 3.0), cylT = T0(7) + 0.2;
  const n1T = wt(/5|five|thousand/i, 8, 1.5), n2T = wt(/14|fourteen/i, 8, 3.8);
  const timT = T0(9) + 0.2, beamFall = wt(/scarce/i, 9, 0.8) + 0.3, domeT = wt(/dome/i, 9, 2.2) - 0.4;
  const turT = T0(10) + 0.2, streamT = T0(10) + 1.0;
  const snakeT = wt(/snake/i, 11, 0.6), panicT = wt(/panic/i, 11, 3.6);
  const highT = wt(/tiny|entrances/i, 12, 1.0), bandT = wt(/smooth|plaster/i, 12, 2.8);
  const gusT = T0(13), invT = wt(/invoice/i, 13, 0.9), seedT = wt(/seed/i, 13, 3.8);
  const fertT2 = wt(/droppings/i, 14, 1.2), doorT = T0(15) + 0.5;
  const skyT = T0(16) + 0.3;
  const CUT = t => (t >= T0(5) && t < T0(9)) || (t >= T0(14) && t < T0(15));

  let skyTex = null;
  on(t => {
    const st = t < T0(1) ? [lerp(HOOK.x0, HOOK.x1, t / T0(1)), HOOK.z] : t < T0(2) ? [-60, 40] : t < T0(4) ? [PB.x, PB.z] : [0, 4];
    sun.target.position.set(st[0], 0, st[1]);
    const gold = prog(t, T0(17) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.position.set(st[0] + 110 + 90 * gold, sun.position.y, st[1] + 140);
    hemi.intensity = 1.5 - 0.5 * gold;

    setSky(t);
    // melons ripen in S15
    setMelons(t < T0(15) ? 0 : prog(t, wt(/melons/i, 15, 2.8) - 0.6, 1.4, ease.out));
    // hook farmers + cart
    hoers.forEach((p, k) => { p.visible = t < T0(2); p.userData.hoe.rotation.x = -0.2 - 0.9 * Math.abs(Math.sin(t * 4 + k)); });
    hookCart.visible = t < T0(2); hookCart.position.x = -205 + t * 3.2; hookCart.userData.walk(t);
    cars.forEach(c => { const x = -400 + ((((c.x0 + 400) + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });

    // cutaway
    clipPlane.constant = CUT(t) ? 0 : 1000;

    // S2-S3 pole box
    pole.visible = t >= boxT - 0.3 && t < T0(4) + 0.1; pole.scale.setScalar(Math.max(0.01, pk(t, boxT - 0.3, 0.5)));
    boxBirds.forEach((b, k) => { const tk = boxT + 0.4 + k * 0.22 - (k > 3 ? 0 : 0); b.visible = pole.visible && t >= tk;
      const f = clamp((t - tk) / 0.5), s = boxSlot(k), from = V3(s.x + 4 - k * 0.3, s.y + 3, s.z + 3);
      b.position.lerpVectors(from, s, ease.out(f)); b.position.y += Math.sin(f * Math.PI) * 0.6;
      if (t > dozT) { b.position.x += Math.sin(t * 14 + k) * 0.03; b.position.y += Math.abs(Math.sin(t * 9 + k * 2)) * 0.06; }
      if (k === 11 && t > mtnT - 0.4) { b.position.y -= prog(t, mtnT - 0.4, 0.5) * 0; }
      b.rotation.y = -Math.PI / 2 + Math.sin(t * 3 + k) * 0.4; });
    tinyPile.visible = t >= dozT && t < T0(4); tinyPile.scale.setScalar(Math.max(0.01, pk(t, dozT)));

    // S4 tower rises course by course; inner parts hidden until their beat
    const g4 = t < growT0 ? 0 : t >= growT1 ? 1 : Math.ceil(((t - growT0) / (growT1 - growT0)) * 22) / 22;
    tower.visible = t >= growT0 - 0.05;
    drum.scale.y = lining.scale.y = Math.max(0.01, g4); lip.visible = g4 >= 1; lip.position.y = H - 0.2;
    brickTex.repeat.y = 11; // fixed
    doorHole.visible = doorPanel.visible = g4 > 0.2;
    // shake while the birds panic
    const shake = t >= panicT && t < panicT + 1.6 ? (1 - (t - panicT) / 1.6) : 0;
    tower.position.set(Math.sin(t * 61) * 0.08 * shake, 0, Math.cos(t * 53) * 0.06 * shake);
    cracks.forEach((c, k) => { const v = t >= panicT + 0.2 + k * 0.08 && t < T0(13); c.visible = v; c.scale.y = Math.max(0.01, prog(t, panicT + 0.2 + k * 0.08, 0.4, ease.out) * c.userData.len); });
    // S6-S7 honeycomb
    radial[0].forEach((w, k) => { const s = prog(t, honT - 0.2 + k * 0.06, 0.6, ease.out); w.visible = t >= honT - 0.2; w.scale.y = Math.max(0.01, s); });
    rings[0].visible = t >= honT - 0.3; rings[0].scale.y = Math.max(0.01, prog(t, honT - 0.3, 0.7, ease.out));
    [1, 2].forEach(j => { const tk = cylT + (j - 1) * 0.9; rings[j].visible = t >= tk; rings[j].scale.y = Math.max(0.01, prog(t, tk, 0.7, ease.back)); radial[j].forEach((w, k) => { const tw = tk + 0.3 + k * 0.08; w.visible = t >= tw; w.scale.y = Math.max(0.01, prog(t, tw, 0.5, ease.out)); }); });
    // S8 birds fill the holes
    const fill = t < T0(8) ? 0 : prog(t, T0(8) + 0.2, D(8) - 0.4, ease.inOut);
    hBody.count = hHead.count = Math.floor(NH * fill);
    hBody.visible = hHead.visible = CUT(t);
    lonely.forEach((b, k) => { b.visible = t >= T0(5) && t < T0(6) + 0.2; const a = t * 0.9 + k * 2.1; b.position.set(Math.sin(a) * 3.5, 0.05 + Math.abs(Math.sin(t * 5 + k)) * 0.25, Math.cos(a) * 1.5 - 2.4); b.rotation.y = -a; });
    // S9 beams fall away, dome bands close
    beams.forEach((b, k) => { const f = clamp((t - beamFall - k * 0.08) / 0.7); b.visible = t >= timT + k * 0.06 && t < beamFall + 1.2; b.scale.x = Math.max(0.01, pk(t, timT + k * 0.06)); b.position.set(lerp(0, (k % 2 ? 1 : -1) * 9, f), H + 0.2 - 12 * f * f, b.userData.z + f * 2); b.rotation.set(f * 1.5, 0, (k % 2 ? -1 : 1) * f * 1.2); });
    domeBands.forEach((m, k) => { const tk = domeT + k * 0.22; m.visible = t >= tk; m.scale.set(1, DS * Math.max(0.01, prog(t, tk, 0.35, ease.out)), 1); });
    // S10 turrets + lantern
    turrets.forEach((g, k) => { const tk = turT + k * 0.1; g.visible = t >= tk; g.scale.setScalar(Math.max(0.01, pk(t, tk, 0.4))); });
    lantern.visible = t >= turT - 0.1; lantern.scale.setScalar(Math.max(0.01, pk(t, turT - 0.1, 0.45)));
    // S12 smooth plaster band sweeps around
    band.forEach((m, k) => { const tk = bandT - 0.2 + k * 0.045; m.visible = t >= tk; m.scale.set(1, Math.max(0.01, prog(t, tk, 0.25, ease.out)), 1); });
    // S14 fertiliser pile and pellets
    pile.visible = t >= T0(14); pile.scale.y = Math.max(0.01, t < T0(15) ? 0.05 + 0.85 * prog(t, T0(14) + 0.2, D(14), ease.inOut) : lerp(0.9, 0.3, prog(t, doorT, D(15))));
    pellets.visible = t >= T0(14) && t < T0(15);
    if (pellets.visible) { const top = pile.scale.y; for (let i = 0; i < NPel; i++) { const [x, z, ph] = pelP[i], c = (t * 0.55 + ph) % 1; dm.position.set(x, lerp(HI - 0.3, top, c), z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); pellets.setMatrixAt(i, dm.matrix); } pellets.instanceMatrix.needsUpdate = true; }
    // S15 door opens, haulers fill the cart, cart heads to the melons
    doorPiv.rotation.y = -1.7 * prog(t, doorT, 0.6, ease.out) * (t < T0(17) ? 1 : 0);
    const yardOn = t >= T0(15) && t < T0(16);
    cart.visible = t >= T0(13) && t < T0(17);
    { const go = prog(t, T0(15) + D(15) * 0.55, D(15) * 0.5, ease.inOut); cart.position.set(-3.5, 0, lerp(11, 22, go)); cart.rotation.y = -Math.PI / 2; cart.userData.walk(t, go > 0 && go < 1); cart.userData.load.forEach((b, k) => (b.visible = t >= doorT + 0.9 + k * 0.5)); }
    haulers.forEach((p, k) => { p.visible = yardOn; if (!yardOn) return; const c = ((t - T0(15)) * 0.55 + k * 0.5) % 1, out = c < 0.5, f = out ? c * 2 : 2 - c * 2; p.position.set(lerp(-0.4 + k * 0.6, -2.4, f), 0, lerp(R + 0.6, 9.5 + k * 0.6, f)); p.rotation.y = out ? Math.PI * 1.2 : 0.2; p.userData.b.visible = out; });
    yard.forEach((p, k) => { p.visible = t >= T0(13) && t < T0(17); p.position.set(-8 + k * 2.2, 0, 16 + k * 1.6); p.rotation.y = Math.sin(t * 0.8 + k) * 0.6; });

    // flock
    for (let i = 0; i < NF; i++) {
      if (t < T0(1)) { const x = lerp(HOOK.x0, HOOK.x1, ease.linear(t / T0(1))); swirl(i, t, x + 9, 1.8, HOOK.z - 3, 8, 4.5, 1.3); }
      else if (t < T0(2)) swirl(i, t, -60, 4.5, 40, 11, 7, 0.9);
      else if (t >= T0(10) && t < panicT) { const k = i % 8, tk = streamT + (i / NF) * (panicT - streamT - 0.6), f = clamp((t - tk) / 1.2); if (f >= 1) { hideBird(i); continue; } const [a0, rk, hk] = fp[i], a = a0 + t * 0.6, from = _q.set(Math.cos(a) * (12 + rk * 6), H + 4 + hk * 3, Math.sin(a) * (12 + rk * 6)); const to = turretTop(k); _p.lerpVectors(from, to, ease.in(f)); setBird(i, _p, -a - Math.PI, t, 1 - 0.4 * f); }
      else if (t >= panicT && t < T0(12)) { const k = i % 8, to = turretTop(k), f = clamp((t - panicT - (i % 20) * 0.03) / 1.6), [a0, rk, hk] = fp[i]; const a = Math.atan2(to.z, to.x) + (rk - 0.5) * 1.4; _p.set(to.x + Math.cos(a) * f * (8 + rk * 10), to.y + f * (3 + hk * 4) + Math.sin(t * 9 + i) * 0.2, to.z + Math.sin(a) * f * (8 + rk * 10)); setBird(i, _p, -a, t, 1); }
      else if ((t >= T0(12) && t < T0(14)) || (t >= T0(15) && t < T0(18)) || (t >= T0(9) && t < T0(10))) swirl(i, t, 0, H + 3, 0, t >= T0(16) && t < T0(17) ? 26 : 18, 6, 0.35);
      else if (t >= T0(18)) swirl(i, t, 0, H + 3, 0, 18, 6, 0.35);
      else hideBird(i);
    }
    fBody.instanceMatrix.needsUpdate = fWing.instanceMatrix.needsUpdate = true;

    // snake: S11 slithers in to the base, S12 tries to climb and slides back
    const snOn = t >= T0(11) && t < T0(13);
    snake.forEach(m => (m.visible = snOn)); snakeEyes.forEach(e => (e.visible = snOn)); tongue.visible = snOn;
    if (snOn) {
      const base = V3(1.2, 0, R + 0.25);
      let head;
      const path = s => V3(lerp(9, base.x, s) + Math.sin(s * 14 - t * 6) * 0.5 * (1 - s * 0.6), 0.14, lerp(14, base.z + 0.4, s));
      if (t < T0(12)) {
        const s0 = clamp((t - T0(11)) / (panicT - T0(11) + 0.2));
        snake.forEach((m, k) => { const s = Math.max(0, s0 - k * 0.022); m.position.copy(path(s)); });
        head = snake[0].position.clone();
      } else {
        const c = ((t - T0(12)) * 0.55) % 1, up = c < 0.6 ? ease.out(c / 0.6) : 1 - ease.in((c - 0.6) / 0.4), maxY = t > bandT + 0.4 ? 1.25 : 2.2;
        snake.forEach((m, k) => { const y = Math.max(0.14, up * maxY - k * 0.16); const along = Math.max(0, k * 0.16 - up * maxY); m.position.set(base.x + Math.sin(k * 0.9 + t * 5) * 0.12, y, base.z + 0.05 + along); });
        head = snake[0].position.clone();
      }
      snakeEyes.forEach((e, k) => e.position.set(head.x + (k ? 0.09 : -0.09), head.y + 0.1, head.z - 0.1));
      tongue.position.set(head.x, head.y, head.z - 0.3 + Math.sin(t * 20) * 0.05); tongue.rotation.y = Math.PI / 2;
    }

    // Gus: invoice gag (S13) and finale (S18)
    let gOn = false; gus.scale.setScalar(0.55); scroll.visible = false; seed.visible = false;
    farmer.rotation.y = Math.atan2(-1, 0.3);
    fArm.rotation.x = 0;
    if (t >= gusT && t < T0(14)) {
      gOn = true;
      const land = prog(t, gusT, 0.9, ease.out), G = V3(FG.x - 1.5, 0, FG.z + 0.3);
      gus.position.set(G.x - 3 * (1 - land), 2.5 * (1 - land) * (1 - land), G.z + 1.5 * (1 - land));
      const look = t >= seedT + 0.3;
      gus.rotation.set(0, 0, look ? -0.35 : 0); gus.userData.flap(t, land < 1);
      // scroll: in Gus's beak until handed over, then in the farmer's hand
      const hand = prog(t, invT + 0.9, 0.5, ease.inOut);
      scroll.visible = t < seedT + 0.4;
      gus.updateMatrixWorld(); const bk = V3(1.05, 1.1, 0); gus.localToWorld(bk);
      const fh = V3(FG.x - 0.45, 1.25, FG.z + 0.15);
      scroll.position.lerpVectors(bk, fh, hand); scroll.rotation.set(0, hand * 0.4, 0);
      fArm.rotation.x = 0.5 - 0.3 * hand;
      // the seed drops from the farmer's hand to the ground in front of Gus
      seed.visible = t >= seedT - 0.4; const sf = clamp((t - seedT + 0.4) / 0.55);
      seed.position.set(lerp(FG.x - 0.5, G.x + 0.75, sf), lerp(1.2, 0.05, sf * sf), lerp(FG.z + 0.2, G.z + 0.05, sf));
      farmer.rotation.y = Math.atan2(G.x - FG.x, G.z - FG.z);
    }
    if (t >= T0(18)) {
      gOn = true;
      const k = prog(t, T0(18), 0.75, ease.out);
      gus.position.set(GP.x + lerp(-2.5, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.2 && ((t - T0(18) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const nearHead = (o, cam, obj, local, t, t0, dx = 0.08, frac = 0.085, ymin = 0.32) => {
    const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(local));
    const [hx, hy] = toScreen(hd, cam);
    screenPlace(o, cam, clamp(hx * ASP + dx, -0.75, 0.2), clamp(hy * 1.78 + 0.15, ymin, 1.2), fit(o, frac), pk(t, t0));
  };
  const post = (t, cam) => {
    const TOP = 1.05, T2 = TOP - 0.42;
    shown(Lb.melons, t, melT - 0.1, dryT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.dry, t, dryT - 0.1, fertT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.fert, t, fertT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.pigeons, t, wt(/pigeons/i, 1, 1.0) - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.drop, t, wt(/fertil/i, 1, 3.2) - 0.2, T0(2), 0, T2, 0.1, cam);
    shown(Lb.box, t, boxT, dozT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.dozen, t, dozT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.need, t, mtnT - 0.1, T0(4), 0, T2, 0.1, cam);
    shown(Lb.brick, t, wt(/brick|mud/i, 4, 2.0) - 0.2, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.wasted, t, wt(/wastes|space/i, 5, 1.2) - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.honey, t, honT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.holes, t, holeT - 0.1, T0(7), 0, T2, 0.1, cam);
    shown(Lb.nested, t, cylT, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.n1, t, n1T - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.n2, t, n2T - 0.1, T0(9), 0, T2, 0.1, cam);
    shown(Lb.timber, t, beamFall - 0.3, domeT, 0, TOP, 0.1, cam);
    shown(Lb.domes, t, domeT, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.top, t, streamT - 0.2, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.snake, t, snakeT - 0.1, panicT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.panic, t, panicT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.high, t, highT - 0.1, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.smooth, t, bandT - 0.1, T0(13), 0, T2, 0.1, cam);
    if (t >= invT && t < seedT - 0.2) nearHead(B.inv, cam, gus, V3(0.68, 1.4, 0), t, invT, -0.1, 0.075, 0.45); else B.inv.visible = false;
    if (t >= seedT + 0.5 && t < T0(14)) nearHead(B.one, cam, gus, V3(0.68, 1.4, 0), t, seedT + 0.5, -0.1, 0.075, 0.45); else B.one.visible = false;
    shown(Lb.fertL, t, fertT2 - 0.1, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.year, t, T0(15) + 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.sky, t, wt(/three|3/i, 16, 3.4) - 0.2, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.title, t, T0(17) + 0.5, T0(18), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(17) + 1.0, T0(18), 0, 0.88, 0.06, cam);
    shown(Lb.sub2, t, T0(17) + 1.5, T0(18), 0, 0.58, 0.05, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const span = (i, j) => T0(j) - T0(i);
  // S0 hook: fast low run along the melon rows, flock overhead
  dir.follow(0, (t, u) => { const x = lerp(HOOK.x0, HOOK.x1 - 8, u); return { pos: [x, 0.8 + Math.sin(t * 2.6) * 0.12, HOOK.z + Math.sin(t * 1.3) * 0.3], look: [x + 7, 1.2 + 2.2 * u, HOOK.z - 4.5] }; });
  // S1 inside the swirling flock, tilting up
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 1.6, k); return { pos: [-60 + Math.sin(a) * 7, lerp(2.5, 5.5, k), 40 + Math.cos(a) * 7], look: [-60, lerp(4, 8, k), 40] }; });
  // S2-S3 pole box: close, then pull back to show the huge fields
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(clamp((t - T0(2)) / span(2, 4))), m = ease.inOut(clamp((t - mtnT + 0.3) / (T0(4) - mtnT + 0.3))); const a = lerp(-1.2, 0.7, k); const r = lerp(3.8, 3.3, k) + m * 16; return { pos: [PB.x + Math.sin(a) * r, lerp(2.8, 3.2, k) + m * 9, PB.z + Math.cos(a) * r], look: [PB.x, 2.6 - m * 1.2, PB.z] }; });
  // S4 the drum rises: low orbit climbing with it
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(-0.6, 0.3, k), r = lerp(15, 13, k); return { pos: [Math.sin(a) * r, lerp(1.2, 8, k), Math.cos(a) * r], look: [0, lerp(2, 7, k), 0] }; });
  // S5 cutaway: dive over the rim into the hollow
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(2, 1, k), lerp(17, 7, k), lerp(13, 7.5, k)], look: [0, lerp(3, 2.5, k), lerp(-1, -2.5, k)] }; });
  // S6-S7 honeycomb grows, rise to look down on the nested rings
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(clamp((t - T0(6)) / span(6, 8))); return { pos: [lerp(5, 1.5, k), lerp(10, 25, k), lerp(14, 6, k)], look: [0, lerp(4, 4, k), lerp(-1.5, -0.5, k)] }; });
  // S8 close along the nest-hole wall as birds fill in
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u), a = lerp(-0.25, 0.45, k) + Math.PI; return { pos: [Math.sin(a) * 2.0 + 0.5, lerp(2.5, 8.5, k), lerp(5.5, 4.5, k)], look: [Math.sin(a) * 5.4, lerp(2.8, 7.8, k), -4.2] }; });
  // S9-S10 roof: beams fall, domes close, turrets pop, birds stream in
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(clamp((t - T0(9)) / span(9, 11))), a = lerp(-0.7, 0.9, k), r = lerp(19, 15, k); return { pos: [Math.sin(a) * r, lerp(18, 16, k), Math.cos(a) * r], look: [0, H + 1.5, 0] }; });
  // S11 low behind the snake as it heads for the base, tilt up on the panic
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), m = prog(t, panicT - 0.4, 1.2, ease.inOut); return { pos: [lerp(11, 6, k), lerp(0.7, 1.6, k) + m * 2.0, lerp(18.5, 15, k)], look: [lerp(7, 1, k), lerp(0.3, 1.0, k) + m * 9, lerp(11, R, k)] }; });
  // S12 low at the base: the plaster band, the snake sliding, look up to the high entrances
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(0.55, 0.0, k); return { pos: [1.2 + Math.sin(a) * 6, lerp(1.0, 1.6, k), R + Math.cos(a) * 5], look: [0.6, lerp(3.5, 6, k), R - 1] }; });
  // S13 Gus and the farmer
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [FG.x + lerp(2.4, -0.8, k), lerp(1.5, 1.2, k), FG.z + lerp(4.4, 3.6, k)], look: [FG.x - lerp(0.6, 1.0, k), lerp(1.05, 0.85, k), FG.z] }; });
  // S14 cutaway: down through the honeycomb as fertiliser piles up
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-1.5, 1.5, k), lerp(9, 2.6, k), lerp(9.5, 8, k)], look: [lerp(-0.5, 0.5, k), lerp(5, 0.7, k), -2] }; });
  // S15 the door opens; follow the cart toward the ripening melons
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(5.5, 3.5, k), lerp(2.0, 2.6, k), lerp(12, 28, k)], look: [lerp(0, -3, k), lerp(1.0, 0.6, k), lerp(R, 22, k)] }; });
  // S16 crane up and out as towers pop up across the plain
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(14, 40, k), lerp(8, 70, k), lerp(26, 120, k)], look: [lerp(0, -10, k), lerp(8, 0, k), lerp(0, -60, k)] }; });
  // S17 golden hero orbit around the finished tower
  dir.follow(T0(17), orbitF(0, 0, 0, 26, 21, 4, 9, 0.9, -0.1, 8));
  // S18 Gus on the garden wall, camera pushes toward him
  const GP = V3(WL.x - WLEN / 2 + 1.2, WH + 0.12, WL.z + 0.05);
  const FIN_A0 = 0.75, FIN_A1 = 0.3, FIN_E = 0.33;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(18), (t, u) => {
    const G = GP.clone(); G.y += 0.33;
    const k = ease.linear(u), d = lerp(4.7, 3.9, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    const pos = G.clone().addScaledVector(fw, d);
    const look = G.clone().add(V3(0, 1.0, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const punchT = [melT, fertT, wt(/pigeons/i, 1, 1.0), dozT, mtnT, wt(/brick/i, 4, 2.4), wt(/wastes|space/i, 5, 1.2), honT, cylT, n1T, n2T, beamFall, domeT, streamT, snakeT, panicT, bandT, invT, seedT, fertT2, doorT, wt(/three|3/i, 16, 3.4), T0(17) + 0.5];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [melT, dryT, fertT, boxT, dozT, mtnT, honT, holeT, cylT, n1T, n2T, domeT, turT, snakeT, highT, bandT, invT, fertT2, T0(15) + 0.1, T0(17) + 0.5, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: growT1, type: 'thud' }, { t: beamFall + 0.6, type: 'thud' }, { t: panicT, type: 'thud' }, { t: doorT, type: 'thud' }, { t: seedT + 0.15, type: 'ding' }, { t: bandT + 1.2, type: 'ding' });
  for (let i = 0; i < 4; i++) sfx.push({ t: skyT + 0.3 + i * 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o.geometry && o.parent !== tower) occ.push(o); });
  if (!kit.isClear(occ, [FG.x + 0.5, 1.4, FG.z + 4.2], [FG.x - 1.2, 0.8, FG.z], 0.3)) console.error('isfahan: Gus gag shot blocked');
  if (!kit.isClear(occ, [GP.x + 4, GP.y + 2, GP.z + 4], [GP.x, GP.y + 0.4, GP.z], 0.3)) console.error('isfahan: finale shot blocked');
  console.error(`isfahan: ${nMel} melons, ${NH} nest birds, ${skyP.length} skyline towers`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

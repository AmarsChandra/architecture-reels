// Elbphilharmonie — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, B, waveH, crownMesh, dotTexture, containerShip, tug, ferry, gantry, spring } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W_ = words || [];
  const at = (re, after = 0, fb = null) => (W_.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const { L, W, HB, HP, FLAT } = B;
  const dummy = new THREE.Object3D();

  // ---------------- world: HafenCity pier, the Elbe, port across the river ----------------
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  kit.box(scene, [152, 2, 56], 0xcfc6b6, [14, -2, -2]);                       // the pier (x -62..90, z -30..26)
  kit.box(scene, [900, 2, 640], P.ground, [540, -2, -294]);                   // HafenCity land east
  kit.box(scene, [700, 2, 560], P.ground, [-260, -2, -340]);                  // north bank
  kit.city(scene, [110, -300, 520, 0], { seed: 21, minH: 14, maxH: 55, cell: 26, fill: 0.75 });
  kit.city(scene, [-520, -560, 80, -110], { seed: 4, minH: 10, maxH: 48, cell: 24, fill: 0.8 });
  const rB = rng(9);
  for (let x = -300; x < 80; x += 30) kit.box(scene, [24, 18 + rB() * 8, 26], [0x8e4430, 0x9b5038, 0x7d3b2a][Math.floor(rB() * 3)], [x, 0, -82]); // Speicherstadt brick row
  kit.box(scene, [1600, 1.4, 6], 0x7d8590, [0, -0.6, -44]);                    // road
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, -44 + (n % 2 ? 1.5 : -1.5)], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0), x0: n * 41, v: n % 2 ? -11 : 12 });
  on(t => cars.forEach(c => { c.c.position.x = -300 + (((c.x0 + c.v * t) % 700) + 700) % 700; }));
  // far shore: container port
  kit.box(scene, [2400, 2, 400], 0xd6d0c4, [0, -2, 640]);
  for (let x = -420; x <= 420; x += 70) gantry(kit, scene, [x, 452]);
  const rC = rng(3);
  for (let x = -460; x < 460; x += 9) for (let z = 470; z < 540; z += 12) if (rC() < 0.7) kit.box(scene, [8, 2.6 * (1 + Math.floor(rC() * 3)), 11], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1][Math.floor(rC() * 5)], [x, 0, z]);
  // promenade trees + crowd
  for (let x = 66; x < 90; x += 6) kit.tree(scene, [x, 0, 20], 1.1);
  const crowd = kit.crowd(scene, 80, [-56, 20, 88, 25], 0, 5);
  crowd.forEach((p, n) => { p.userData.x0 = p.position.x; p.userData.v = (n % 2 ? 1 : -1) * (0.9 + (n % 5) * 0.25); });
  on(t => crowd.forEach((p, n) => { p.position.x = -56 + (((p.userData.x0 + 56 + p.userData.v * t) % 144) + 144) % 144; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // boats
  const tugB = tug(kit, scene), ferries = [ferry(kit, scene), ferry(kit, scene)];
  const rS = rng(17), ship = containerShip(kit, scene, rS);
  const SHZ = 150;
  const shipX = t => -40 + (t - T0(14)) * 3.5;
  on(t => {
    tugB.position.set(-150 + (((t * 24) % 700) + 700) % 700, 0, 36);
    ferries[0].position.set(260 - ((t * 9) % 600), 0, 84); ferries[0].rotation.y = Math.PI;
    ferries[1].position.set(-300 + ((t * 7 + 200) % 600), 0, 108);
    ship.position.set(shipX(t), 0, SHZ);
  });
  const hornW = t => ship.userData.horn.clone().add(V3(shipX(t), 0, SHZ));

  // ---------------- the old warehouse (Kaispeicher A) ----------------
  const ware = new THREE.Group(); scene.add(ware);
  const brickMat = kit.mat(0x8e4430, { unique: true });
  const brick = kit.box(ware, [L, HB, W], 0, [0, 0, 0], { material: brickMat });
  for (let y = 6; y < HB; y += 7) kit.box(ware, [L + 0.3, 0.5, W + 0.3], 0x74361f, [0, y, 0]);   // brick bands
  const winList = [];
  for (let r = 0; r < 10; r++) {
    const y = 3 + r * 3.4;
    for (let c = 0; c < 29; c++) { winList.push([-50.4 + c * 3.6, y, W / 2 + 0.1, 0]); winList.push([-50.4 + c * 3.6, y, -W / 2 - 0.1, 0]); }
    for (let c = 0; c < 9; c++) { winList.push([L / 2 + 0.1, y, -14.4 + c * 3.6, Math.PI / 2]); winList.push([-L / 2 - 0.1, y, -14.4 + c * 3.6, Math.PI / 2]); }
  }
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 2.1, 0.3), kit.mat(0x3a2a24, { unique: true }), winList.length);
  winList.forEach(([x, y, z, ry], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); wins.setMatrixAt(i, dummy.matrix); });
  ware.add(wins);
  const wRoof = kit.box(scene, [L + 1, 1.4, W + 1], 0x6b5a4e, [0, HB, 0]);
  wRoof.geometry.translate(0, 0, 0);
  // inside floors (gutted in S5)
  const floors = [];
  for (let k = 1; k < 9; k++) floors.push(kit.box(scene, [L - 3, 0.8, W - 3], 0x9aa1a8, [0, k * 4.1, 0], { unique: true }));
  floors.forEach(f => (f.visible = false));

  // naive glass box (S1)
  const naive = new THREE.Group(); scene.add(naive);
  kit.box(naive, [L, 72, W], 0x8fb8d6, [0, 0, 0], { roughness: 0.25, metalness: 0.2 });
  for (let y = 4; y < 72; y += 4) kit.box(naive, [L + 0.3, 0.35, W + 0.3], 0x5f7f99, [0, y, 0]);
  for (let x = -L / 2 + 5; x < L / 2; x += 5) for (const z of [W / 2 + 0.1, -W / 2 - 0.1]) kit.box(naive, [0.35, 72, 0.3], 0x5f7f99, [x, 0, z]);
  naive.visible = false;

  // ---------------- the crown ----------------
  const crown = new THREE.Group(); scene.add(crown);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x4d6c86, roughness: 0.35, metalness: 0.2, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const cm = crownMesh(crownMat); crown.add(cm.mesh);
  let roofK = -1;
  const setRoofK = k => { if (Math.abs(k - roofK) < 1e-3) return; roofK = k; cm.setRoof((x, z) => lerp(FLAT, waveH(x, z), k)); };
  setRoofK(0);
  // facade panels (+ printed dot overlays)
  const panels = [];
  const addFace = (n, ax, az, dx, dz, ry, out) => {
    for (let c = 0; c < n; c++) {
      const x = ax + dx * (c + 0.5), z = az + dz * (c + 0.5);
      for (let y = HP + 2.3; ; y += 4.5) {
        if (y + 2.1 > waveH(x, z) - 0.4) break;
        const curved = ((c * 7 + Math.round(y) * 3) % 5) === 0;
        panels.push({ x, y, z, ry, out, curved });
      }
    }
  };
  addFace(22, -L / 2, W / 2, 5, 0, 0, [0, 0, 1]);
  addFace(22, -L / 2, -W / 2, 5, 0, Math.PI, [0, 0, -1]);
  addFace(7, L / 2, -W / 2 + 0.5, 0, 5, Math.PI / 2, [1, 0, 0]);
  addFace(7, -L / 2, -W / 2 + 0.5, 0, 5, -Math.PI / 2, [-1, 0, 0]);
  const NP = panels.length;
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.25, emissive: 0xff8a3d, emissiveIntensity: 0 });
  const panMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(4.55, 4.05, 0.3), panelMat, NP);
  const dotMat = new THREE.MeshStandardMaterial({ map: dotTexture(), transparent: true, depthWrite: false, roughness: 0.4, metalness: 0.3 });
  const dotMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.4, 3.9), dotMat, NP);
  const cGlass = new THREE.Color(0x9cc6e0), cCurve = new THREE.Color(0xd2e6f2);
  panels.forEach((p, i) => panMesh.setColorAt(i, p.curved ? cCurve : cGlass));
  panMesh.castShadow = true; panMesh.receiveShadow = true;
  crown.add(panMesh, dotMesh);
  let panKey = '';
  const setPanels = (k, printX) => {
    const key = k.toFixed(3) + '|' + printX.toFixed(1); if (key === panKey) return; panKey = key;
    panels.forEach((p, i) => {
      const roof = lerp(FLAT, waveH(p.x, p.z), k), show = p.y + 2.1 < roof - 0.3;
      const o = (p.curved ? 0.45 : 0.15);
      dummy.position.set(p.x + p.out[0] * o, p.y, p.z + p.out[2] * o); dummy.rotation.set(0, p.ry, 0); dummy.scale.setScalar(show ? 1 : 0.001); dummy.updateMatrix(); panMesh.setMatrixAt(i, dummy.matrix);
      const pk = show ? clamp((printX - p.x) / 6) : 0;
      dummy.position.set(p.x + p.out[0] * (o + 0.2), p.y, p.z + p.out[2] * (o + 0.2)); dummy.scale.setScalar(Math.max(0.001, ease.back(pk))); dummy.updateMatrix(); dotMesh.setMatrixAt(i, dummy.matrix);
    });
    panMesh.instanceMatrix.needsUpdate = true; dotMesh.instanceMatrix.needsUpdate = true;
  };
  setPanels(0, -999);
  // highest point of the waves (Gus's final perch + the 110 m label)
  let peak = { x: 0, z: 0, y: 0 };
  for (let x = -L / 2 + 1; x < L / 2; x += 1) for (let z = -W / 2 + 2; z < W / 2 - 2; z += 1) { const y = waveH(x, z); if (y > peak.y) peak = { x, z, y }; }

  // plaza level: recessed core, columns, railing, people walking around
  const plaza = new THREE.Group(); scene.add(plaza);
  kit.box(plaza, [L - 10, HP - HB, W - 10], 0x2f3a44, [0, HB, 0]);
  for (let x = -L / 2 + 3; x < L / 2; x += 9) for (const z of [W / 2 - 2.5, -W / 2 + 2.5]) kit.box(plaza, [0.8, HP - HB, 0.8], 0xe9e5dc, [x, HB, z]);
  kit.box(plaza, [L, 1.1, 0.15], 0xdfe7ec, [0, HB, W / 2 - 0.3]);
  kit.box(plaza, [L, 1.1, 0.15], 0xdfe7ec, [0, HB, -W / 2 + 0.3]);
  kit.box(plaza, [L + 0.2, 0.4, W + 0.2], 0x7d6a5a, [0, HB - 0.4, 0]);
  const perim = 2 * (L - 6) + 2 * (W - 6);
  const perimP = s => { s = ((s % perim) + perim) % perim; const a = L - 6, b = W - 6;
    if (s < a) return [-a / 2 + s, W / 2 - 3 + 1.5]; s -= a; if (s < b) return [a / 2 + 1.5, W / 2 - 3 - s]; s -= b; if (s < a) return [a / 2 - s, -W / 2 + 1.5]; s -= a; return [-a / 2 - 1.5, -W / 2 + 3 + s]; };
  const strollers = [];
  for (let n = 0; n < 46; n++) strollers.push({ p: kit.person(plaza, [0, HB, 0]), s0: n * perim / 46 + (n % 3) * 1.3, v: n % 2 ? 1.3 : -1.1, off: (n % 3 - 1) * 0.6 });
  on(t => strollers.forEach((w, n) => { const [x, z] = perimP(w.s0 + w.v * t); w.p.position.set(x, HB + Math.abs(Math.sin(t * 8 + n)) * 0.08, z + w.off * Math.sign(z)); }));
  plaza.visible = false;
  const rod37 = kit.rod(scene, [12, 0.2, W / 2 + 2], [12, HB, W / 2 + 2], 0.25, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const lbl37 = kit.label(scene, '37 m', [12, HB * 0.55, W / 2 + 3], 4); lbl37.visible = false;

  // the hall inside the crown (x-ray for S15) + springs
  const hallG = new THREE.Group(); scene.add(hallG);
  kit.box(hallG, [44, 1.5, 30], 0x9aa1a8, [-8, 46, 0]);
  const hall = kit.box(hallG, [40, 30, 26], 0xf3efe7, [-8, 52, 0]);
  const hallRoof = kit.box(hallG, [34, 6, 22], 0xf3efe7, [-8, 81, 0]); hallRoof.rotation.z = 0.08;
  const springMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const springs = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) springs.push(spring(kit, hallG, [-26 + i * 4.5, 47.5, -9 + j * 9], 4.4, springMat));
  hallG.visible = false;
  const lbl362 = kit.label(scene, '362 SPRINGS', [-8, 40, W / 2 + 4], 5); lbl362.visible = false;

  // sound rings (ship horn -> building)
  const rings = [];
  const ringMat = kit.mat(0xfff2c2, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0.8, transparent: true });
  for (let n = 0; n < 5; n++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 40), ringMat); r.visible = false; scene.add(r); rings.push(r); }

  // the curved escalator (the Tube)
  const curve = new THREE.CatmullRomCurve3([V3(48, 1.5, 8), V3(30, 5, 9.5), V3(12, 11.5, 6), V3(-2, 18.5, 0.5), V3(-14, 24, -4.5), V3(-24, 27, -8)]);
  const tubeG = new THREE.Group(); scene.add(tubeG);
  const tubeM = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 3.6, 18, false), kit.mat(0xf4f1ea, { unique: true, emissive: 0xfff4e0, emissiveIntensity: 0.35 }));
  tubeM.material.side = THREE.DoubleSide; tubeG.add(tubeM);
  const lightMat = kit.mat(0xfff0c8, { unique: true, emissive: 0xffd890, emissiveIntensity: 1.2 });
  const glintGeo = new THREE.BoxGeometry(0.16, 0.16, 0.05);
  const rG = rng(82), nGl = 900;
  const glints = new THREE.InstancedMesh(glintGeo, lightMat, nGl);
  for (let n = 0; n < nGl; n++) {
    const u = rG(), a = -0.4 + rG() * (Math.PI + 0.8), p = curve.getPointAt(u), tg = curve.getTangentAt(u);
    const side = new THREE.Vector3().crossVectors(tg, V3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, tg).normalize();
    const pos = p.clone().addScaledVector(side, Math.cos(a) * 3.45).addScaledVector(up, Math.sin(a) * 3.45);
    dummy.position.copy(pos); dummy.lookAt(p); dummy.scale.setScalar(1); dummy.updateMatrix(); glints.setMatrixAt(n, dummy.matrix);
  }
  tubeG.add(glints);
  for (let u = 0.02; u < 1; u += 0.055) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.09, 6, 30), lightMat); r.position.copy(curve.getPointAt(u)); r.lookAt(r.position.clone().add(curve.getTangentAt(u))); tubeG.add(r); }
  const NSTEP = 170, steps = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.25, 0.4), kit.mat(0x5a5f66, { unique: true }), NSTEP); tubeG.add(steps);
  const riders = []; for (let n = 0; n < 16; n++) riders.push({ p: kit.person(tubeG, [0, 0, 0], 0.95), u0: 0.04 + n * 0.058, s: (n % 2 ? 0.7 : -0.7) });
  const floorAt = (u, s = 0) => { const p = curve.getPointAt(clamp(u)), tg = curve.getTangentAt(clamp(u)); const side = new THREE.Vector3().crossVectors(tg, V3(0, 1, 0)).normalize(); return p.addScaledVector(side, s).add(V3(0, -2.9, 0)); };
  tubeG.visible = false;
  const lbl82 = kit.label(scene, '82 m', [0, 0, 0], 1.0); lbl82.visible = false;

  // cutaway under the pier: old wooden piles + new concrete piles (S6)
  const cut = new THREE.Group(); scene.add(cut);
  kit.box(cut, [500, 2, 320], 0x8c7a5c, [0, -34, 80]);
  const mudMat = kit.mat(0x6b5440, { unique: true, transparent: true, opacity: 0.45 }); mudMat.depthWrite = false;
  kit.box(cut, [140, 30, 54], 0, [8, -32, -2], { material: mudMat });
  const underMat = kit.mat(0x4f97bf, { unique: true, transparent: true, opacity: 0.35 }); underMat.side = THREE.DoubleSide; underMat.depthWrite = false;
  const under = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), underMat); under.rotation.x = Math.PI / 2; under.position.set(0, -0.9, 120); cut.add(under);
  const woodPiles = [], newPiles = [];
  const rW = rng(31);
  for (let x = -52; x <= 52; x += 6.5) for (const z of [-14, -4, 6, 16]) {
    const p = kit.rod(cut, [x + rW(), -2.2, z], [x + (rW() - 0.5) * 2, -22 - rW() * 3, z + (rW() - 0.5) * 2], 0.32, 0x7a5a36); woodPiles.push(p);
  }
  for (let x = -48; x <= 50; x += 9.8) for (const z of [-10, 10]) newPiles.push(kit.rod(cut, [x, -2.2, z], [x, -30, z], 0.75, 0xa7adb3, { shadow: true }));
  const pierUnder = kit.box(cut, [152, 1.2, 56], 0x9aa1a8, [14, -3.2, -2]);
  cut.visible = false;
  const lblWood = kit.label(scene, 'OLD WOOD', [-30, -9, 24], 6, { color: '#ffd9a8' }), lblNew = kit.label(scene, 'NEW CONCRETE', [22, -9, 24], 6);
  [lblWood, lblNew].forEach(o => (o.visible = false));

  // labels, bubbles, sun
  const lbl110 = kit.label(scene, '110 m', [peak.x, peak.y + 8, peak.z], 7); lbl110.visible = false;
  const rod110 = kit.rod(scene, [peak.x - 4, 0.2, W / 2 + 6], [peak.x - 4, peak.y, W / 2 + 6], 0.35, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const sunG = new THREE.Group(); scene.add(sunG); sunG.position.set(-60, 160, -200);
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd24a, fog: false })); sunG.add(sunBall);
  const rays = []; for (let n = 0; n < 12; n++) { const r = new THREE.Mesh(new THREE.BoxGeometry(3, 12, 1), new THREE.MeshBasicMaterial({ color: 0xffb02e, fog: false })); sunG.add(r); rays.push(r); }
  sunG.visible = false;
  const hotB = kit.bubble(scene, 'So hot!', [28, 2.4, 23], 2.4); hotB.visible = false;
  const lblHot = kit.label(scene, 'GLARE!', [10, 66, W / 2 + 8], 13, { color: '#ffd24a' }); lblHot.visible = false;
  const lbl1100 = kit.label(scene, '1,100 PANELS', [0, 0, 0], 2.6); lbl1100.visible = false;
  const love = [kit.bubble(scene, 'Keep it!', [40, 2.4, 23.5], 2.2), kit.bubble(scene, 'Our landmark!', [24, 2.4, 22.5], 2.2), kit.bubble(scene, 'Hands off!', [54, 2.4, 24], 2.2)];
  love.forEach(b => (b.visible = false));
  const honk = kit.bubble(scene, 'HONK!', [0, 0, 0], 2.2), huh = kit.bubble(scene, 'Huh?', [0, 0, 0], 2.0);
  [honk, huh].forEach(b => (b.visible = false));
  const title = kit.label(scene, 'ELBPHILHARMONIE', [0, 134, 10], 16), sub = kit.label(scene, 'Hamburg · 2017', [0, 121, 10], 8);
  [title, sub].forEach(o => (o.visible = false));
  const next = kit.bubble(scene, 'Next?', [peak.x + 1, peak.y + 3.2, peak.z + 1], 2.0); next.visible = false;
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;

  // ---------------- the Grand Hall interior set (far away, own lighting focus) ----------------
  const SX = 0, SZ = -1500, inside = new THREE.Group(); inside.position.set(SX, 0, SZ); scene.add(inside);
  const floorM = new THREE.Mesh(new THREE.CylinderGeometry(35, 35, 0.6, 48), kit.mat(0x8a6040)); floorM.receiveShadow = true; inside.add(floorM);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 36, 48, 1, true), kit.mat(0x8f8576, { unique: true })); shell.material.side = THREE.DoubleSide; shell.position.y = 18; inside.add(shell);
  kit.box(inside, [16, 1.4, 10], 0xb88a5a, [0, 0, 0]);
  const orch = [];
  for (let r = 0; r < 3; r++) for (let n = 0; n < 7 + r * 2; n++) { const a = -1.1 + 2.2 * n / (6 + r * 2); orch.push(kit.person(inside, [Math.sin(a) * (2.5 + r * 2), 1.4, -Math.cos(a) * (2.5 + r * 2) + 1.5], 0.9)); }
  const cond = kit.person(inside, [0, 1.9, 4.2], 1.0); kit.box(inside, [1.4, 0.5, 1.4], 0x3a3f47, [0, 1.4, 4.2]);
  const baton = kit.rod(inside, [0, 0, 0], [0, 0, -1.2], 0.04, 0xffffff); baton.position.set(0.3, 3.1, 4.0);
  // white skin panels
  const NA = 44, NR = 9, skin = [];
  for (let a = 0; a < NA; a++) for (let r = 0; r < NR; r++) skin.push({ ang: a / NA * Math.PI * 2, y: 2.4 + r * 3.7, a, r });
  const skinMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 3.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), skin.length);
  const rSk = rng(77); skin.forEach((s, i) => skinMesh.setColorAt(i, new THREE.Color().setHSL(0.09, 0.15, 0.82 + rSk() * 0.12)));
  const rD = rng(1000), dents = [];
  skin.forEach((s, i) => { for (let k = 0; k < 5; k++) dents.push({ i, dx: (rD() - 0.5) * 3.4, dy: (rD() - 0.5) * 2.4, w: 0.5 + rD() * 0.9, h: 0.4 + rD() * 0.8, d: 0.3 + rD() * 0.6 }); });
  const dentMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xb3a894, { unique: true }), dents.length);
  inside.add(skinMesh, dentMesh);
  let skinKey = -1;
  const setSkin = t => {
    const key = Math.round(t * 60); if (key === skinKey) return; skinKey = key;
    const k0 = T0(17) + 0.3;
    const kOf = s => clamp((t - k0 - ((s.a + 26) % NA) / NA * 3.6 - s.r * 0.06) / 0.4);
    skin.forEach((s, i) => {
      const k = kOf(s), rr = 33.2 - 4 * (1 - ease.out(k));
      dummy.position.set(Math.sin(s.ang) * rr, s.y, Math.cos(s.ang) * rr); dummy.rotation.set(0, s.ang, 0); dummy.scale.setScalar(Math.max(0.001, k)); dummy.updateMatrix(); skinMesh.setMatrixAt(i, dummy.matrix);
    });
    dents.forEach((d, j) => {
      const s = skin[d.i], k = kOf(s), rr = 33.2 - 4 * (1 - ease.out(k)) - 0.3 - d.d / 2;
      const tx = Math.cos(s.ang), tz = -Math.sin(s.ang);
      dummy.position.set(Math.sin(s.ang) * rr + tx * d.dx, s.y + d.dy, Math.cos(s.ang) * rr + tz * d.dx); dummy.rotation.set(0, s.ang, 0);
      dummy.scale.set(Math.max(0.001, d.w * k), Math.max(0.001, d.h * k), Math.max(0.001, d.d * k)); dummy.updateMatrix(); dentMesh.setMatrixAt(j, dummy.matrix);
    });
    skinMesh.instanceMatrix.needsUpdate = true; dentMesh.instanceMatrix.needsUpdate = true;
  };
  const reflector = kit.box(inside, [12, 1.6, 12], 0xfbf8f2, [0, 30, 0]); reflector.rotation.y = 0.4;
  // vineyard terraces + seats
  const tiers = [], seatList = [];
  const NSEC = 10;
  for (let s = 0; s < NSEC; s++) {
    const a0 = s / NSEC * Math.PI * 2 + 0.06, span = Math.PI * 2 / NSEC - 0.12, ac = a0 + span / 2;
    const back = 0.5 + 0.5 * Math.cos(ac);           // sectors behind the orchestra (+z is the audience front)
    const base = 1.2 + (s * 37 % 5) * 0.9 + back * 2.5;
    for (let k = 0; k < 4; k++) {
      const r = 12.5 + k * 4.6, h = base + k * 1.9, wdt = 2 * r * Math.sin(span / 2);
      const g = new THREE.Group(); g.position.set(Math.sin(ac) * (r + 2), 0, Math.cos(ac) * (r + 2)); g.rotation.y = ac; inside.add(g);
      kit.box(g, [wdt, h, 4.4], [0xcfc6b6, 0xd9d1c2][k % 2], [0, 0, 0]);
      kit.box(g, [wdt, 0.9, 0.2], 0xf4f1ea, [0, h, -2.2]);
      tiers.push({ g, s, k, h });
      const nSeat = Math.floor(wdt / 0.95);
      for (let q = 0; q < nSeat; q++) for (const row of [-0.9, 0.8]) seatList.push({ s, k, x: -wdt / 2 + 0.5 + q * 0.95, z: row, h, ac, r: r + 2 });
    }
  }
  const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.9, 0.7), kit.mat(0x2f3f63, { unique: true }), seatList.length);
  seats.castShadow = true; inside.add(seats);
  const placeSeats = (t) => {
    seatList.forEach((q, i) => {
      const k = clamp((t - (T0(18) + 0.3 + q.s * 0.16 + q.k * 0.12)) / 0.5);
      const kk = Math.max(0.001, ease.out(k));
      const cx = Math.sin(q.ac) * q.r + Math.cos(q.ac) * q.x + Math.sin(q.ac) * q.z;
      const cz = Math.cos(q.ac) * q.r - Math.sin(q.ac) * q.x + Math.cos(q.ac) * q.z;
      dummy.position.set(cx, q.h * kk + 0.45, cz); dummy.rotation.set(0, q.ac, 0); dummy.scale.setScalar(k > 0.5 ? 1 : 0.001); dummy.updateMatrix(); seats.setMatrixAt(i, dummy.matrix);
    });
    seats.instanceMatrix.needsUpdate = true;
  };
  const farSeat = seatList.filter(q => q.k === 3).sort((a, b) => Math.cos(a.ac) - Math.cos(b.ac))[0];
  const farP = V3(Math.sin(farSeat.ac) * farSeat.r, farSeat.h + 1.2, Math.cos(farSeat.ac) * farSeat.r);
  const rod30 = kit.rod(inside, [0, 3.2, 4.2], farP.toArray(), 0.14, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  const lbl30 = kit.label(inside, '≤ 30 m', [farP.x / 2, farP.y / 2 + 4.5, farP.z / 2 + 2], 3.2); lbl30.visible = false;
  const lbl2100 = kit.label(inside, '2,100 SEATS', [0, 17, -4], 4.4); lbl2100.visible = false;
  const lbl10k = kit.label(inside, '10,000 PANELS', [0, 0, 0], 2.6); lbl10k.visible = false;
  inside.visible = false;

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const hitT = [0.6, 1.5, 2.4, 3.3];
  on(t => {
    const inSet = t >= T0(17) && t < T0(19);
    focusSun(inSet ? SX : 0, inSet ? SZ : 0);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    inside.visible = inSet;

    // S1 bulldoze + glass box slam; S3 undo
    const sink = prog(t, T0(1) + 0.4, 1.0, ease.in) * (1 - prog(t, T0(3) + 0.9, 0.7, ease.back));
    ware.scale.y = Math.max(0.001, 1 - sink); ware.visible = sink < 0.999;
    const drop = prog(t, T0(1) + 1.6, 0.6, ease.in);
    naive.visible = t >= T0(1) + 1.6 && t < T0(3) + 0.6;
    naive.position.y = 150 * (1 - drop) - 2 * Math.sin(prog(t, T0(1) + 2.2, 0.5) * Math.PI);
    if (t >= T0(3)) kit.popScale(naive, 1 - prog(t, T0(3) + 0.2, 0.4)); else naive.scale.set(1, 1, 1);
    naive.visible = naive.visible && naive.scale.x > 0.002;
    love.forEach((b, n) => showPop(b, t, T0(3) + 1.0 + n * 0.5, T0(4)));

    // S4 roof lifts, S5 x-ray: floors fall out, crown lowers, plaza appears
    const lift = prog(t, T0(4) + 0.1, 0.8, ease.out);
    wRoof.visible = t < T0(5) + 1.5 && !(sink > 0.001 && t < T0(4));
    wRoof.position.y = HB + lift * 14 + prog(t, T0(5) + 0.4, 1.0, ease.in) * 60; wRoof.rotation.z = lift * 0.18;
    if (sink > 0.001) wRoof.position.y = HB * (1 - sink);
    const xr = t >= T0(5) && t < T0(6) ? prog(t, T0(5), 0.4) * (1 - prog(t, T1(5) - 0.4, 0.4)) : 0;
    brickMat.transparent = xr > 0; brickMat.opacity = 1 - 0.75 * xr; brickMat.depthWrite = xr < 0.4; wins.visible = xr < 0.4;
    floors.forEach((f, n) => { f.visible = xr > 0.2 && t < T0(5) + 2.4; f.position.y = (n + 1) * 4.1 - 40 * prog(t, T0(5) + 0.5 + n * 0.08, 0.9, ease.in); });
    const land = prog(t, T0(5) + 1.5, 1.6, ease.out);
    crown.visible = t >= T0(5) + 1.4;
    plaza.visible = crown.visible && land > 0.98;
    if (crown.visible) crown.position.y = 110 * (1 - land);

    // S6 piles cutaway
    cut.visible = t >= T0(6) && t < T0(7);
    newPiles.forEach((p, n) => kit.growRod(p, prog(t, T0(6) + 1.6 + n * 0.12, 0.35, ease.in)));
    woodPiles.forEach((p, n) => { p.rotation.z = t > T0(6) + 1.0 ? Math.sin(t * 14 + n) * 0.012 : 0; });
    showPop(lblWood, t, T0(6) + 0.6, T0(7)); showPop(lblNew, t, T0(6) + 2.6, T0(7));

    // S7 waves rise
    setRoofK(prog(t, T0(7) + 0.2, 2.6, ease.inOut));
    const k110 = at(/^110/, T0(7), T0(7) + 2.4);
    kit.growRod(rod110, t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 1.4, 0.8) : 0);
    showPop(lbl110, t, k110, T0(8));

    // S8 hot sun, S9-10 printed dots
    sunG.visible = t >= T0(8) && t < T0(9);
    if (sunG.visible) { dir.apply(t); camera.updateMatrixWorld(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion); sunG.position.copy(camera.position).addScaledVector(f, 320).addScaledVector(up, 115).addScaledVector(rt, 105); sunG.lookAt(camera.position); }
    rays.forEach((r, n) => { const a = n / 12 * Math.PI * 2 + t * 0.6; r.position.set(Math.cos(a) * (24 + 3 * Math.sin(t * 6 + n)), Math.sin(a) * (24 + 3 * Math.sin(t * 6 + n)), 0); r.rotation.z = a - Math.PI / 2; });
    sunG.scale.setScalar(Math.max(0.01, prog(t, T0(8), 0.5, ease.back)));
    panelMat.emissiveIntensity = t >= T0(8) && t < T0(9) + 0.3 ? 0.55 * (0.6 + 0.4 * Math.sin(t * 9)) * prog(t, T0(8) + 0.3, 0.5) : 0;
    showPop(hotB, t, T0(8) + 0.9, T0(9)); showPop(lblHot, t, T0(8) + 0.4, T0(9));
    const printX = t < T0(10) ? -999 : lerp(-62, 64, prog(t, T0(10) + 0.3, D(10) - 0.5, ease.linear));
    setPanels(roofK, printX);
    lbl1100.position.set(clamp(printX, -46, 46) - 4, 66, W / 2 + 6);
    showPop(lbl1100, t, at(/^1100|^1,100|eleven/i, T0(10), T0(10) + 2.4), T0(11));

    // S12 plaza 37 m
    const k37 = at(/^37/, T0(12), T0(12) + 3);
    kit.growRod(rod37, t >= T0(12) && t < T0(13) ? prog(t, k37 - 0.5, 0.6) : 0);
    showPop(lbl37, t, k37, T0(13));

    // S13 tube
    tubeG.visible = t >= T0(13) && t < T0(14);
    if (tubeG.visible) { ware.visible = false; crown.visible = false; plaza.visible = false; }
    if (tubeG.visible) {
      const sh = (t * 0.55) % 0.45;
      for (let i = 0; i < NSTEP; i++) { const u = (i * 0.45 + sh) / (NSTEP * 0.45); const p = floorAt(u); const p2 = floorAt(u + 0.005); dummy.position.copy(p); dummy.lookAt(p2); dummy.scale.setScalar(1); dummy.updateMatrix(); steps.setMatrixAt(i, dummy.matrix); }
      steps.instanceMatrix.needsUpdate = true;
      riders.forEach(r => { const u = r.u0 + (t - T0(13)) * 0.006; r.p.position.copy(floorAt(u, r.s)).add(V3(0, 0.15, 0)); });
      const uc = camU(t), lp = curve.getPointAt(clamp(uc + 0.1)).add(V3(0, 0.6, 0)); lbl82.position.copy(lp);
    }
    showPop(lbl82, t, at(/^82/, T0(13), T0(13) + 1.5), T0(14));

    // S14-S16 horn rings; S15 x-ray hall on springs
    const ringOn = (t >= T0(14) + 0.8 && t < T0(16)) || (t >= T0(16) + 1.4 && t < T0(17));
    rings.forEach((r, n) => {
      const per = 1.2, ph = ((t - T0(14)) / per + n / rings.length) % 1;
      const hw = hornW(t), dst = V3(-20, 62, W / 2 + 2);
      r.visible = ringOn; if (!ringOn) return;
      r.position.copy(hw.clone().lerp(dst, ph)); r.lookAt(dst); r.scale.setScalar(2 + ph * 14);
      ringMat.opacity = 0.9;
    });
    const xr2 = t >= T0(15) && t < T0(16) ? prog(t, T0(15), 0.4) * (1 - prog(t, T1(15) - 0.3, 0.3)) : 0;
    crownMat.opacity = 1 - 0.8 * xr2; crownMat.depthWrite = xr2 < 0.4;
    panMesh.visible = xr2 < 0.4; dotMesh.visible = xr2 < 0.4;
    hallG.visible = xr2 > 0.3;
    let sq = 0; for (const h of hitT) { const d = t - (T0(15) + h); if (d > 0 && d < 0.8) sq = Math.max(sq, Math.sin(d * 14) * Math.exp(-d * 4)); }
    springs.forEach((s, n) => { s.scale.y = 1 - 0.28 * Math.abs(sq) * (0.8 + 0.2 * Math.sin(n)); });
    crown.position.x = xr2 > 0 ? sq * 0.5 : 0;
    showPop(lbl362, t, at(/^362/, T0(15), T0(15) + 1.6), T0(16));

    // Gus: S2 on the glass box, S16 on the horn, S20 on the peak
    let gOn = false;
    if (t >= T0(2) - 0.3 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.3, 0.9, ease.out);
      gus.position.set(lerp(50, 14, k), 72 + lerp(20, 0, k), lerp(40, 8, k)); gus.rotation.y = -0.95; gus.userData.flap(t, k < 0.98); gus.scale.setScalar(2.2);
    } else if (t >= T0(16) && t < T0(17)) {
      gOn = true; const hw = hornW(t), k = prog(t, T0(16), 1.0, ease.out);
      gus.position.set(hw.x + lerp(-14, -0.4, k), hw.y + lerp(12, 0.1, k) - (t > T0(16) + 1.3 && t < T0(16) + 3.0 ? 0.25 * Math.abs(Math.sin(t * 12)) : 0), hw.z + lerp(10, 0, k));
      gus.rotation.y = 0.3; gus.rotation.z = t > T0(16) + 1.3 && t < T0(16) + 3.0 ? -0.25 : 0; gus.userData.flap(t, k < 0.98); gus.scale.setScalar(1.3);
      honk.position.set(hw.x + 1.2, hw.y + 3.2, hw.z + 0.5); huh.position.set(hw.x - 0.6, hw.y + 3.0, hw.z + 0.5);
    } else if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 1.8, ease.out);
      gus.position.set(peak.x + lerp(-40, 0, k), peak.y + lerp(30, 0, k), peak.z + lerp(40, 0, k)); gus.rotation.y = 0.8 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.rotation.z = 0; gus.userData.flap(t, k < 0.98); gus.scale.setScalar(2.0);
    }
    gus.visible = gOn;
    showPop(honk, t, T0(16) + 1.3, T0(16) + 3.0); showPop(huh, t, at(/^nobody/i, T0(16), T0(16) + 3.2), T0(17));

    // S17 white skin, S18 vineyard
    if (inSet) {
      setSkin(t); placeSeats(t);
      tiers.forEach(q => { const k = prog(t, T0(18) + 0.2 + q.s * 0.16 + q.k * 0.12, 0.6, ease.out); q.g.scale.y = Math.max(0.001, k); q.g.visible = k > 0.002; });
      baton.rotation.x = Math.sin(t * 6) * 0.6; baton.rotation.z = Math.cos(t * 3) * 0.4;
      orch.forEach((p, n) => (p.position.y = 1.4 + Math.abs(Math.sin(t * 5 + n)) * 0.08));
      lbl10k.position.set(Math.sin(camA(t) + 0.7) * 27, 19, Math.cos(camA(t) + 0.7) * 27);
      showPop(lbl10k, t, at(/^10/, T0(17), T0(17) + 2.5), T0(18));
      showPop(lbl2100, t, at(/^2/, T0(18), T0(18) + 1.0), T0(19));
      const k30 = at(/^30/, T0(18), T0(18) + 4.5);
      kit.growRod(rod30, t >= T0(18) ? prog(t, k30 - 0.4, 0.6) : 0);
      showPop(lbl30, t, k30, T0(19));
      reflector.visible = t >= T0(17) + 0.6; reflector.rotation.y = 0.4 + t * 0.1;
    }

    // titles
    showPop(title, t, T0(19) + 0.4, T0(20) + 0.3); showPop(sub, t, T0(19) + 0.9, T0(20) + 0.3);
    showPop(next, t, T0(20) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const camU = t => lerp(0.0, 0.72, clamp((t - T0(13)) / D(13)));
  const camA = t => lerp(-2.0, -0.6, clamp((t - T0(17)) / D(17)));
  const hx = t => hornW(t);
  const h14 = hx(T0(14)), h16 = hx(T0(16)), h16b = hx(T0(17));
  dir.add({ t0: 0, from: { pos: [-115, 4, 52], look: [-50, 20, 0] }, to: { pos: [15, 7, 46], look: [10, 22, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [150, 40, 150], look: [0, 28, 0] }, to: { pos: [105, 24, 120], look: [0, 32, 0] } })
    .add({ t0: T0(2) - 0.3, from: { pos: [44, 90, 52], look: [14, 72.5, 8] }, to: { pos: [24, 77, 22], look: [14, 72.5, 8] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [74, 5, 56], look: [30, 6, 18] }, to: { pos: [44, 6, 44], look: [10, 14, 10] }, drift: 0.3 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 150, radius2: 125, height: 50, height2: 72, a0: 0.95, a1: -0.25, lookY: 44 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-60, -5, 118], look: [-20, -9, 0] }, to: { pos: [35, -7, 100], look: [10, -10, 0] }, drift: 0.1 })
    .add({ t0: T0(7), from: { pos: [-150, 26, 125], look: [-30, 70, 0] }, to: { pos: [-105, 70, 95], look: [-40, 92, 0] } })
    .add({ t0: T0(8), from: { pos: [120, 10, 150], look: [10, 48, 0] }, to: { pos: [88, 6, 122], look: [0, 52, 0] }, drift: 0.2 })
    .add({ t0: T0(9), from: { pos: [-66, 60, 46], look: [-50, 62, 18] }, to: { pos: [38, 56, 44], look: [52, 62, 18] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(11), from: { pos: [-110, 39, 62], look: [-45, 39, 14] }, to: { pos: [-24, 39.6, 25], look: [30, 38.6, 10] }, ease: ease.linear, push: 0, drift: 0.05 })
    .follow(T0(13), t => { const u = camU(t); const p = curve.getPointAt(u).add(V3(0, -0.5, 0)), l = curve.getPointAt(clamp(u + 0.08)).add(V3(0, -0.9, 0)); return { pos: p.toArray(), look: l.toArray() }; })
    .add({ t0: T0(14), from: { pos: [h14.x + 30, 30, SHZ + 40], look: [h14.x - 4, 28, SHZ - 30] }, to: { pos: [h14.x + 14, 42, SHZ + 60], look: [-10, 52, 0] } })
    .add({ t0: T0(15), from: { pos: [62, 72, 72], look: [-8, 58, 0] }, to: { pos: [34, 56, 50], look: [-8, 54, 0] }, drift: 0.25 })
    .add({ t0: T0(16), from: { pos: [h16.x + 14, h16.y + 5, SHZ + 13], look: [h16.x, h16.y + 1, SHZ] }, to: { pos: [h16b.x + 6, h16b.y + 2.5, SHZ + 9], look: [h16b.x, h16b.y + 1.4, SHZ] }, push: 0, drift: 0.3 })
    .follow(T0(17), t => { const a = camA(t), r = 17; const la = a + 0.75; return { pos: [SX + Math.sin(a) * r, 13 + Math.sin(t) * 1.5, SZ + Math.cos(a) * r], look: [SX + Math.sin(la) * 33, 12, SZ + Math.cos(la) * 33] }; })
    .add({ t0: T0(18), orbit: { center: [SX, 0, SZ], radius: 27, radius2: 20, height: 30, height2: 18, a0: 0.5, a1: -0.7, lookY: 4 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-190, 14, 190], look: [-20, 62, 0] }, to: { pos: [peak.x + 9, peak.y + 4, peak.z + 10], look: [peak.x, peak.y + 1.5, peak.z] }, ease: ease.inOut, push: 0, drift: 0.35 });
  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(4), T0(9), T0(11), at(/^110/, T0(7)), at(/^1100|^1,100/, T0(10)), at(/^37/, T0(12)), at(/^82/, T0(13)), at(/^362/, T0(15)), at(/^10/, T0(17)), at(/^2/, T0(18)), at(/^30/, T0(18)), T0(16) + 1.3, T0(19) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 2.2, type: 'thud' }, { t: T0(5) + 3.0, type: 'thud' }, { t: T0(9), type: 'ding' }, { t: T0(11), type: 'ding' });
  newPiles.forEach((p, n) => n % 3 === 0 && sfx.push({ t: T0(6) + 1.95 + n * 0.12, type: 'thud' }));
  [T0(3) + 1.0, T0(3) + 1.5, T0(3) + 2.0, T0(6) + 0.6, T0(6) + 2.6, at(/^110/, T0(7)), T0(8) + 0.4, at(/^37/, T0(12)), at(/^82/, T0(13)), at(/^362/, T0(15)), T0(16) + 1.3, at(/^2/, T0(18)), at(/^30/, T0(18)), T0(19) + 0.4, T0(20) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  // visibility checks for close shots
  setRoofK(1); setPanels(1, 999); crown.position.y = 0; crown.visible = true; plaza.visible = true; scene.updateMatrixWorld(true);
  const occ = []; [ware, crown, plaza].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  [[[44, 6, 44], [24, 2, 22.5], 'S3 crowd'], [[42, 58, 31], [50, 59, 18.5], 'S9 panels'], [[-24, 39.6, 25], [20, 38.6, 14], 'S12 plaza'], [[peak.x + 9, peak.y + 4, peak.z + 10], [peak.x, peak.y + 1.5, peak.z], 'S20 peak']]
    .forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b, 0.6)) console.error('blocked shot', n); });
  setRoofK(0); setPanels(0, -999); crown.visible = false; plaza.visible = false;
  console.error(`elbphilharmonie: ${NP} panels, ${seatList.length} seats, ${skin.length} skin panels, ${dir.shots.length} shots, peak ${peak.y.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Bonifacio: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { SEA, SAND, INLET, cliff, terrain, height, houses, boat, gull, arrow, withFollow, hud, shrubs, faceZ, amp } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.fog.near = 320; scene.fog.far = 1300;

  // ---------------- world ----------------
  const cl = cliff(scene);
  const ground = terrain(scene);
  const sea = kit.water(scene, [3000, 1400], [0, SEA, 500]);
  kit.water(scene, [1200, INLET[1] - INLET[0] + 30], [-60, SEA, (INLET[0] + INLET[1]) / 2]);
  kit.water(scene, [1400, 900], [1150, SEA - 0.05, -200]);
  // far mountains (Corsica interior) + Sardinia on the southern horizon
  const rM = rng(5), mm = [0xa7ab98, 0xb3b6a5, 0x9fa392].map(c => kit.mat(c, { flatShading: true }));
  for (let n = 0; n < 22; n++) { const a = -2.6 + n * 0.11, d = 1500 + rM() * 300, h = 140 + rM() * 220; const m = new THREE.Mesh(new THREE.ConeGeometry(300 + rM() * 200, h, 6), mm[n % 3]); m.position.set(Math.cos(a) * d, h / 2 + 10, Math.sin(a) * d); scene.add(m); }
  for (let n = 0; n < 10; n++) { const h = 40 + rM() * 70; const m = new THREE.Mesh(new THREE.ConeGeometry(260 + rM() * 150, h, 6), mm[1]); m.position.set(-900 + n * 220, SEA + h / 2, 1600 + rM() * 100); scene.add(m); }

  // maquis on the plateau outside town, and on the north slope
  const rS = rng(31), sl = [];
  for (let n = 0; n < 2600; n++) {
    const x = -700 + rS() * 1260, z = -330 + rS() * 312;
    if (x > -185 && x < 175 && z > -168) continue;
    if (z < -186 && z > -252) continue;
    sl.push([x, height(x, z) - 0.2, z, 0.8 + rS() * 1.4]);
  }
  shrubs(scene, sl);

  // ---------------- town ----------------
  const RIMN = 33, RW = 6.36, RX0 = -105;
  const rimList = [], rH = rng(21);
  for (let i = 0; i < RIMN; i++) rimList.push([RX0 + RW * (i + 0.5), -5.25, RW - 0.15, 15 + Math.floor(rH() * 3) * 2.6 + rH() * 0.8, 13.5]);
  const rim = houses(scene, rimList, 1);
  const LANE = [-19, -12];        // lane A along x behind the rim row
  const back = [], crossX = [-120, -64, -20, 30, 78, 130], plaza = (x, z) => Math.abs(x) < 22 && z > -84 && z < -36;
  for (let z = -26; z > -160; z -= 15) for (let x = -170; x < 172; x += 6.8) {
    if (crossX.some(c => Math.abs(x - c) < 5.5) || plaza(x, z)) continue;
    if (Math.abs(x) > 115 && z > -30) continue;
    back.push([x + (rH() - 0.5) * 0.4, z, 6.4 + rH() * 0.3, 11 + Math.floor(rH() * 4) * 2.6, 12.6]);
  }
  houses(scene, back, 0);
  // church (with a loggia porch over the public cistern) on the plaza
  const CH = { x: 0, z: -62 };
  kit.box(scene, [13, 15, 26], 0xe4d8bf, [CH.x, 0, CH.z - 8]);
  const nave = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4, 4).rotateY(Math.PI / 4).scale(0.9, 1, 1.85), kit.mat(0xae603c, { flatShading: true })); nave.position.set(CH.x, 17, CH.z - 8); nave.castShadow = true; scene.add(nave);
  kit.box(scene, [6, 30, 6], 0xe9dfc8, [CH.x + 9.5, 0, CH.z - 16]);
  kit.box(scene, [6.6, 1, 6.6], 0xcbbfa6, [CH.x + 9.5, 30, CH.z - 16]);
  for (const dx of [-1.6, 1.6]) kit.box(scene, [1.2, 2.4, 6.2], 0x3d3a36, [CH.x + 9.5 + dx, 25.5, CH.z - 16]);
  // loggia: columns + roof, in front of the church door (toward +z)
  for (const dx of [-5.6, -1.9, 1.9, 5.6]) kit.box(scene, [0.9, 6.2, 0.9], 0xf1e8d6, [CH.x + dx, 0, CH.z + 9.6]);
  for (const dx of [-5.6, 5.6]) kit.box(scene, [0.9, 6.2, 0.9], 0xf1e8d6, [CH.x + dx, 0, CH.z + 5.4]);
  kit.box(scene, [13, 1.0, 6.2], 0xe4d8bf, [CH.x, 6.2, CH.z + 7.5]);
  kit.box(scene, [13.6, 0.4, 6.8], 0xae603c, [CH.x, 7.2, CH.z + 7.5]);
  kit.box(scene, [2.4, 4.2, 0.3], 0x4a3a2c, [CH.x, 0, CH.z + 5.05]);

  // lane arches (flying buttresses) with slate gutters across lane A
  const archMat = kit.mat(0xe1d4ba, { unique: true }), slate = kit.mat(0x4b5563, { unique: true });
  const archX = [-78, -52, -28, -6, 12, 34, 58, 84], arches = [];
  const LZ = (LANE[0] + LANE[1]) / 2, LW = LANE[1] - LANE[0];
  archX.forEach(x => {
    const g = new THREE.Group(); g.position.set(x, 7.5, LZ); scene.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(LW / 2, 0.55, 6, 18, Math.PI), archMat); ring.rotation.y = Math.PI / 2; ring.scale.set(1, 0.75, 1); ring.castShadow = true; g.add(ring);
    const slab = kit.box(g, [1.3, 1.1, LW], 0, [0, LW / 2 * 0.75 - 0.4, 0], { material: archMat });
    const gut = kit.box(g, [1.0, 0.22, LW + 0.4], 0, [0, LW / 2 * 0.75 + 0.72, 0], { material: slate });
    arches.push({ g, ring, slab, gut, x });
  });
  // private cisterns (x-ray) under the rim-row houses at the arch feet
  const xray = (c, o = 0.55) => { const m = kit.mat(c, { unique: true, transparent: true, opacity: o, emissive: c, emissiveIntensity: 0.6 }); m.depthTest = false; m.depthWrite = false; return m; };
  const cisMat = xray(0x9fd7ff, 0.35), watMat = xray(0x2f8fe0, 0.75), flowMat = xray(0x5fc4ff, 0.95);
  const cisterns = archX.map(x => {
    const shell = kit.box(scene, [4, 3, 4], 0, [x, -3.4, LANE[1] + 3], { material: cisMat }); shell.renderOrder = 6;
    const wat = kit.box(scene, [3.6, 2.6, 3.6], 0, [x, -3.2, LANE[1] + 3], { material: watMat }); wat.renderOrder = 7;
    const pipe = kit.box(scene, [0.35, 11.6, 0.35], 0, [x, -0.4, LANE[1] + 0.6], { material: flowMat }); pipe.renderOrder = 7;
    return { shell, wat, pipe, x };
  });
  const drops = [];
  arches.forEach((a, n) => { for (let k = 0; k < 4; k++) { const d = kit.box(scene, [0.5, 0.25, 0.9], 0, [a.x, 0, 0], { material: flowMat }); d.renderOrder = 8; drops.push({ d, a, ph: k / 4 }); } });
  // public cistern under the loggia
  const pubShell = kit.box(scene, [12, 5, 6], 0, [CH.x, -6.5, CH.z + 7.5], { material: xray(0x9fd7ff, 0.3) }); pubShell.renderOrder = 6;
  const pubWat = kit.box(scene, [11.4, 4.6, 5.4], 0, [CH.x, -6.3, CH.z + 7.5], { material: watMat }); pubWat.renderOrder = 7;

  // rim parapet at the west end (Gus's perch) + low walls near the stairs
  const GP = { x: -109.5, z: -1.2 };
  kit.box(scene, [7, 1.05, 1.0], 0xe6dcc7, [GP.x, 0, GP.z]);

  // ---------------- stairway down the cliff ----------------
  const ST = { x0: -112, x1: -176, n: 94 };
  const stairs = [], stoneM = kit.mat(0xd8cdb6, { unique: true });
  for (let i = 0; i < ST.n; i++) {
    const k = (i + 0.5) / ST.n, x = lerp(ST.x0, ST.x1, k), y = -k * (-SEA - 0.8);
    const z = faceZ(y, x, 1) + 1.0;
    const s = kit.box(scene, [0.74, 0.7, 1.5], 0, [x, y - 0.35, z], { material: stoneM }); stairs.push({ s, x, y, z });
  }
  const rails = [];
  for (let i = 0; i < ST.n; i += 4) { const a = stairs[i], b = stairs[Math.min(ST.n - 1, i + 4)]; rails.push(kit.rod(scene, [a.x, a.y + 0.9, a.z + 0.7], [b.x, b.y + 0.9, b.z + 0.7], 0.06, 0x6b5a48)); }
  const footX = ST.x1 - 4, footZ = faceZ(SEA + 1, footX, 1) + 2.5;
  kit.box(scene, [16, 1.2, 5], 0xcfc3aa, [footX + 3, SEA - 0.4, footZ]);
  const well = new THREE.Group(); well.position.set(footX - 2, SEA + 0.8, footZ - 0.6); scene.add(well);
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 12, 1, true), kit.mat(0xb9ad94, { side: THREE.DoubleSide })); wr.position.y = 0.45; well.add(wr);
  const wd = new THREE.Mesh(new THREE.CircleGeometry(1.05, 12).rotateX(-Math.PI / 2), kit.mat(0x1d4a66, { unique: true, emissive: 0x2a8ad0, emissiveIntensity: 0 })); wd.position.y = 0.6; well.add(wd);
  kit.box(scene, [2.6, 3.4, 0.6], 0x2b2723, [footX - 2, SEA + 0.8, faceZ(SEA + 3, footX - 2, 1) - 0.1]);

  // ---------------- sea life: waves, splashes, boats, gulls ----------------
  const foam = [], rF = rng(8);
  for (let n = 0; n < 140; n++) { const m = kit.box(scene, [3 + rF() * 6, 0.12, 0.6 + rF() * 0.6], 0xf5fbff, [0, SEA + 0.1, 0]); m.castShadow = false; foam.push({ m, x: -220 + rF() * 420, ph: rF() * 4, sp: 0.8 + rF() * 0.5 }); }
  const spl = [], rP = rng(12), splM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9 });
  for (let n = 0; n < 160; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rP() * 0.45, 0), splM); scene.add(m); spl.push({ m, x: -200 + rP() * 400, ph: rP() * 2.2, vz: 2 + rP() * 4, vy: 6 + rP() * 7 }); }
  const tours = [0, 1, 2, 3].map(n => ({ b: boat(kit, scene, 11, false, n % 2 ? 0xf6f6f2 : 0x2f6f9a), x0: n * 120, z: 18 + n * 9, v: n % 2 ? 7 : -6 }));
  const moored = [], rB = rng(4);
  for (let x = -330; x < 260; x += 7.5) { const z = rB() < 0.5 ? INLET[0] + 6 : INLET[1] - 6; if (rB() < 0.25) continue; const b = boat(kit, scene, 7 + rB() * 4, rB() < 0.7); b.position.set(x, SEA + 0.2, z); b.rotation.y = Math.PI / 2 + (z > -215 ? Math.PI : 0); moored.push(b); }
  const ferry = new THREE.Group(); scene.add(ferry);
  kit.box(ferry, [34, 4, 8], 0xf4f4f0, [0, -1, 0]); kit.box(ferry, [20, 3, 7], 0xe9edf0, [-2, 3, 0]); kit.box(ferry, [34.2, 0.8, 8.1], 0x2f6f9a, [0, -0.6, 0]);
  // marina buildings on the north shore + quay road with cars
  const marina = [];
  for (let x = -320; x < 280; x += 9) if (rB() < 0.8) marina.push([x, -262 + rB() * 2, 8, 8 + rB() * 8, 9]);
  const mg = houses(scene, marina, 3); mg.grp.position.y = -64.6;
  const cars = [0, 1, 2, 3, 4, 5].map(n => { const c = kit.car(scene, [0, -64.6, 0], style.PALETTE.cars[n % 7], 0); return { c, x0: n * 97, v: n % 2 ? 9 : -8 }; });
  const gulls = [], rG = rng(44);
  for (let n = 0; n < 60; n++) gulls.push({ g: gull(scene), cx: -150 + rG() * 300, cz: 6 + rG() * 40, cy: -40 + rG() * 50, r: 6 + rG() * 18, w: (rG() < 0.5 ? -1 : 1) * (0.35 + rG() * 0.4), a0: rG() * 6.3 });

  // ---------------- people ----------------
  const walkers = [];
  for (let n = 0; n < 26; n++) {
    const p = kit.person(scene, [0, 0, 0]); const jug = kit.box(p, [0.32, 0.45, 0.32], 0xb5643c, [0.3, 0.55, 0]); jug.visible = false;
    walkers.push({ p, jug, x0: (n * 41) % 200, v: (n % 2 ? 1 : -1) * (1.0 + (n % 5) * 0.18), off: ((n * 13) % 5) - 2.5 });
  }
  const strollers = [];
  for (let n = 0; n < 18; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 23, v: n % 2 ? 1.2 : -1.1, r: 6 + (n % 4) * 3 });
  const climber = kit.person(scene, [0, 0, 0]);
  const nearG = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ g: gull(scene), r: 3 + n * 1.0, h: 5 + (n % 3) * 1.8, w: (n % 2 ? 1 : -1) * (0.6 + n * 0.07), a0: n * 1.1 }));
  const endWalk = [0, 1, 2, 3, 4, 5, 6].map(n => ({ p: kit.person(scene, [0, 0, 0]), x0: n * 5, v: n % 2 ? 1.3 : -1.2, z: -5.5 - (n % 3) * 1.4 }));

  // ---------------- single-beat props ----------------
  const gauge = arrow(kit, scene, 0xffc93a, 0.7), gauge2 = arrow(kit, scene, 0xffc93a, 0.7);
  const ovh = arrow(kit, scene, 0xff6b3d, 1.0);
  // falling chunks off the lip (S6)
  const chunks = [], rC = rng(19), rockM = kit.mat(0xe7e1d2, { flatShading: true });
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rC() * 1.4, 0), rockM); m.castShadow = true; scene.add(m); chunks.push({ m, x: 62 + n * 4.5 + rC() * 2, d: rC() * 2.5, ys: -4 - rC() * 18 }); }
  // crack (S7-S9): segments on the top and down the face behind the rim houses
  const crack = [], crM = kit.mat(0x2a2622, { unique: true, emissive: 0x000000 });
  let cx = 118, cz = -16;
  for (let n = 0; n < 26; n++) { const nx = cx - 1.6 - (n % 3) * 0.4, nz = cz + (n % 2 ? 0.9 : -0.7) + (n > 18 ? 1.6 : 0); const m = kit.rod(scene, [cx, 0.12, cz], [nx, 0.12, Math.min(nz, -0.5)], 0.22, 0, { material: crM }); crack.push(m); cx = nx; cz = Math.min(nz, -0.5); }
  const faceCrack = [];
  for (let n = 0; n < 14; n++) { const y0 = -n * 3.2, y1 = y0 - 3.2, x0 = 96 + Math.sin(n * 1.7) * 1.2, x1 = 96 + Math.sin(n * 1.7 + 1.7) * 1.2; faceCrack.push(kit.rod(scene, [x0, y0, faceZ(y0, x0) + 1.2], [x1, y1, faceZ(y1, x1) + 1.2], 0.3, 0, { material: crM })); }
  // ghost rock anchors (S8)
  const ancM = kit.mat(0x8fd0ff, { unique: true, transparent: true, opacity: 0.8, emissive: 0x5fb8ff, emissiveIntensity: 0.8 });
  const anchors = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const y = -8 - r * 8, x = 70 + c * 6 + (r % 2) * 3; const z = faceZ(y, x); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 8).rotateX(Math.PI / 2), ancM); scene.add(m); const head = kit.box(m, [1.4, 1.4, 0.4], 0, [0, -0.7, 7], { material: ancM }); anchors.push({ m, x, y, z, n: r * 6 + c }); }
  // survey pins (S9)
  const pins = [];
  for (let n = 0; n < 7; n++) { const p = new THREE.Group(); scene.add(p); const c = crack[n * 3 + 2]; kit.rod(p, [0, 0, 0], [0, 2.6, 0], 0.08, 0xffd84a); const f = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), kit.mat(0xffd84a, { emissive: 0xffd84a, emissiveIntensity: 0.4 })); f.position.y = 3.0; f.rotation.x = Math.PI; p.add(f); p.position.set(c.position.x, 0, c.position.z); pins.push(p); }
  // rain (S12)
  const rain = [], rR = rng(77), rainM = kit.mat(0xcfe8ff, { unique: true, transparent: true, opacity: 0.7 });
  for (let n = 0; n < 420; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), rainM); scene.add(m); rain.push({ m, x: -40 + rR() * 80, z: -40 + rR() * 44, ph: rR() }); }
  // Gus gag: water column off the gutter end (S14)
  const GG = { x: 12.6, z: LANE[1] - 1.3 };
  const gush = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1, 10).translate(0, -0.5, 0), kit.mat(0x6fc3ff, { unique: true, transparent: true, opacity: 0.85, emissive: 0x3aa0e0, emissiveIntensity: 0.35 }));
  gush.position.set(GG.x, 11.1, GG.z); scene.add(gush);
  const spout = kit.box(scene, [0.6, 0.4, 2.0], 0x4b5563, [GG.x, 10.6, LANE[1] - 0.9]);
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0x8fd6ff, { unique: true, emissive: 0x3aa0e0, emissiveIntensity: 0.4 })); scene.add(drip);
  const shake = [];
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), drip.material); scene.add(m); shake.push({ m, a: n * 0.39 + (n % 3) * 0.2, v: 2.2 + (n % 4) * 0.5 }); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16).rotateX(-Math.PI / 2), kit.mat(0x6fb3d2, { unique: true, transparent: true, opacity: 0.7 })); puddle.position.set(GG.x, 0.04, GG.z); scene.add(puddle);

  // Gus
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gPer = { x: GP.x + 0.6, y: 1.05, z: GP.z };
  const glug = kit.bubble(scene, 'Glug!', [GG.x + 0.7, 4.3, GG.z - 0.6], 1.0); glug.visible = false;
  const next = kit.bubble(scene, 'Next?', [gPer.x + 1.0, gPer.y + 0.75, gPer.z + 0.55], 0.85); next.visible = false;

  // ---------------- HUD labels ----------------
  const L = (txt, a, b, y = 0.22, h = 0.042, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, o); s.visible = false; return { s, a, b, y, h }; };
  const W = words || [];
  const at = (re, from = 0, def) => { const w = W.find(w => w.s >= from && re.test(w.w)); return w ? w.s : def; };
  const t70 = at(/seventy|^70/i, T0(1), T0(1) + 3.2);
  const t20 = at(/twenty|^20/i, T0(5), T0(5) + 2.4);
  const t200 = at(/hundred|200|two/i, T0(7), T0(7) + 1.0);
  const t33 = at(/thirty|^33/i, T0(8), T0(8) + 2.0), t2 = at(/^two$|^2$/i, t33 + 0.8, T0(8) + 3.6);
  const t20c = at(/twenty|^20/i, T0(11), T0(11) + 3.6);
  const t500 = at(/five|500/i, T0(12), T0(12) + 2.8);
  const t187 = at(/hundred|187|one/i, T0(14) + 0.5, T0(14) + 1.4);
  const huds = [
    L('BONIFACIO, CORSICA', T0(1) + 0.2, t70 - 0.1, 0.2, 0.038),
    L('≈ 70 M DROP', t70, T1(1), 0.2, 0.05, { color: '#ffd84a' }),
    L('HARD LIMESTONE', T0(3) + 1.2, T1(3), 0.15, 0.04),
    L('SOFT SANDY BASE', T0(3) + 2.4, T1(3), 0.27, 0.04, { color: '#ffb347' }),
    L('WAVE-CUT NOTCH', T0(4) + 1.6, T1(4), 0.2, 0.042),
    L('UP TO 20 M OVERHANG', t20, T1(5), 0.2, 0.038, { color: '#ffd84a' }),
    L('CRACKS INSIDE', T0(6) + 1.4, T1(6), 0.2, 0.042),
    L('200 ANCHORS?', t200, T1(7), 0.17, 0.045),
    L('TOO RISKY', T0(7) + D(7) * 0.62, T1(7), 0.28, 0.045, { color: '#ffd84a' }),
    L('33 HOUSES CHECKED', t33, T1(8), 0.17, 0.038),
    L('2 EVACUATED', t2, T1(8), 0.28, 0.042, { color: '#ffb347' }),
    L('NO RIVER', T0(9) + 0.8, T1(9), 0.2, 0.05),
    L('SLATE GUTTERS', T0(10) + 2.4, T1(10), 0.2, 0.042),
    L('20+ PRIVATE CISTERNS', t20c, T1(11), 0.2, 0.036, { color: '#9fd7ff' }),
    L('≈ 500 M³', t500, T1(12), 0.2, 0.055, { color: '#9fd7ff' }),
    L('FRESHWATER WELL', T0(15) + 1.0, T1(15), 0.2, 0.042, { color: '#9fd7ff' }),
    L('HIDDEN HARBOUR', T0(16) + 1.4, T1(16), 0.2, 0.045),
    L('BONIFACIO', T0(17) + 0.4, T1(17) + 0.1, 0.17, 0.06),
    L('Corsica · France', T0(17) + 1.0, T1(17) + 0.1, 0.265, 0.032),
  ];
  // step counter (S15)
  const stepLbls = [25, 50, 75, 100, 125, 150, 175, 187].map((n, i) => L(n === 187 ? '187 STEPS' : String(n), 0, 0, 0.2, n === 187 ? 0.05 : 0.045, n === 187 ? { color: '#ffd84a' } : {}));
  const stepA = T0(14) + 0.4, stepB = Math.max(t187 + 0.6, T0(14) + 2.4);
  stepLbls.forEach((l, i) => { l.a = lerp(stepA, stepB, i / 7); l.b = i < 7 ? lerp(stepA, stepB, (i + 1) / 7) : T1(15) - 0.6 - 99; });
  stepLbls[7].b = T0(15) + 0.9;
  huds.push(...stepLbls);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const tmpQ = new THREE.Quaternion();

  // ---------------- timeline ----------------
  let shakeAmt = 0;
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // notch: shallow until S4, then waves carve it out
    cl.setNotch(lerp(0.35, 1, prog(t, T0(4) + 0.4, D(4) - 0.6, ease.inOut)));
    cl.sdMat.emissiveIntensity = t >= T0(3) && t < T1(4) ? 0.35 * prog(t, T0(3) + 2.2, 0.6) * (0.75 + 0.25 * Math.sin(t * 6)) : 0;

    // rim houses: pop in along the rim in S2; S9 highlight 33, dim 2
    for (let i = 0; i < RIMN; i++) {
      const a = T0(2) + 0.3 + (i / RIMN) * (D(2) - 1.0);
      rim.scale(i, t < T0(2) ? 0 : prog(t, a, 0.5, ease.back));
    }
    if (t >= T0(8) - 0.1 && t < T0(9) + 0.1) {
      for (let i = 0; i < RIMN; i++) {
        const hk = t < T0(9) ? prog(t, t33 - 0.6 + i * 0.04, 0.3) : 0;
        const dim = (i === 14 || i === 15) && t < T0(9) ? prog(t, t2, 0.4) : 0;
        rim.tint(i, dim > 0 ? 0x5a5550 : 0xffe36a, dim > 0 ? 0.75 * dim : 0.55 * hk);
      }
    }

    // gauge (S1): sea to rim
    const g1 = t >= T0(1) && t < T0(2) ? prog(t, T0(1) + 0.6, 1.8, ease.out) : 0;
    gauge.userData.set([-14, SEA + 0.5, 14], [-14, -1.5, 14], g1);
    gauge2.userData.set([-14, -1.5, 14], [-14, SEA + 0.5, 14], g1);
    // overhang arrow (S5): from the notch back wall out to the lip
    ovh.userData.set([20, SEA + 2.6, faceZ(-63, 20) + 0.6], [20, SEA + 2.6, faceZ(-10, 20) + 0.5], t >= T0(5) && t < T0(6) ? prog(t, t20 - 0.5, 0.7, ease.out) : 0);

    // waves + splashes (always)
    foam.forEach(f => { const u = ((t * 0.35 * f.sp + f.ph) % 1); const z0 = faceZ(SEA + 0.5, f.x, 1); f.m.position.set(f.x, SEA + 0.12, z0 + 26 - 24 * u); f.m.scale.set(1, 1, 1 + u); f.m.visible = u < 0.95; });
    const surge = t >= T0(4) && t < T0(6) ? 1.6 : 1;
    spl.forEach(s => { const u = ((t + s.ph) % 2.2) / 2.2, tt = u * 1.6; s.m.position.set(s.x + Math.sin(s.ph * 9) * 2, SEA + s.vy * surge * tt - 9.8 * tt * tt * 0.5 * 1.1, faceZ(SEA + 1, s.x, 1) + 1.5 + s.vz * tt); s.m.visible = s.m.position.y > SEA - 0.2; s.m.rotation.set(t * 3, t * 2, 0); });
    tours.forEach(b => { const x = -260 + (((b.x0 + b.v * t) % 520) + 520) % 520; b.b.position.set(x, SEA + 0.4 + Math.sin(t * 2 + b.x0) * 0.15, b.z); b.b.rotation.y = b.v > 0 ? 0 : Math.PI; b.b.rotation.x = Math.sin(t * 1.7 + b.z) * 0.04; });
    moored.forEach((b, n) => { b.rotation.z = Math.sin(t * 1.3 + n) * 0.05; });
    ferry.position.set(lerp(260, -40, clamp(t / 90)) + 60 * Math.sin(0), SEA + 1.6, (INLET[0] + INLET[1]) / 2 + 2);
    cars.forEach(c => { const x = -320 + (((c.x0 + c.v * t) % 600) + 600) % 600; c.c.position.set(x, -64.6, -250 + (c.v > 0 ? 1.5 : -1.5)); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    gulls.forEach(b => { const a = b.a0 + b.w * t; b.g.position.set(b.cx + Math.cos(a) * b.r, b.cy + Math.sin(t * 1.1 + b.a0) * 2, b.cz + Math.sin(a) * b.r); b.g.rotation.y = -a - (b.w > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; b.g.userData.flap(t + b.a0); });

    nearG.forEach(b => { const a = b.a0 + b.w * t; b.g.visible = t >= T0(17); b.g.position.set(-103 + Math.cos(a) * b.r, b.h + Math.sin(t * 1.4 + b.a0) * 0.8, -3 + Math.sin(a) * b.r * 0.5); b.g.rotation.y = -a - (b.w > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI; b.g.userData.flap(t + b.a0); });
    endWalk.forEach(w => { const x = -128 + (((w.x0 + w.v * t) % 21) + 21) % 21; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    // walkers in lane A (jugs in S10)
    walkers.forEach(w => { const x = -100 + (((w.x0 + w.v * t) % 200) + 200) % 200; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, LZ + w.off * 0.9); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; w.jug.visible = t >= T0(9) && t < T0(10); });
    strollers.forEach(s => { const a = s.x0 + s.v * t / s.r; s.p.position.set(CH.x + Math.cos(a) * s.r * 1.4, 0, CH.z + 22 + Math.sin(a) * s.r * 0.8); s.p.rotation.y = -a; });

    // S6 chunks fall off the lip
    chunks.forEach(c => {
      const t0 = T0(6) + 0.4 + c.d, u = t - t0;
      c.m.visible = t >= T0(6) && t < T0(7) && u < 3.2;
      const y = c.ys - (u > 0 ? 4.9 * u * u : 0); const z = faceZ(c.ys, c.x) + 1.2 + (u > 0 ? 2.2 * u : 0);
      c.m.position.set(c.x, Math.max(SEA, y), z); c.m.rotation.set(u * 2, u * 3, 0); if (y < SEA) c.m.visible = false;
    });
    // crack grows in S7, stays through S9
    crack.forEach((m, n) => { const k = prog(t, T0(6) + 0.3 + n * 0.05, 0.25); m.visible = t >= T0(6) && t < T0(9) && k > 0.01; m.scale.y = Math.max(0.001, m.userData.len * k); });
    faceCrack.forEach((m, n) => { const k = prog(t, T0(6) + 0.6 + n * 0.08, 0.25); m.visible = t >= T0(6) && t < T0(9) && k > 0.01; m.scale.y = Math.max(0.001, m.userData.len * k); });
    crM.emissive.setHex(t >= T0(8) ? 0x553300 : 0x000000);
    // S8 anchors slide in, shiver, fade
    const aOn = t >= T0(7) && t < T0(8);
    shakeAmt = aOn ? 0.22 * prog(t, T0(7) + D(7) * 0.45, 0.3) * (1 - prog(t, T0(7) + D(7) * 0.8, 0.4)) : 0;
    ancM.opacity = 0.85 * (1 - prog(t, T0(7) + D(7) * 0.62, 0.8));
    anchors.forEach(a => {
      const k = prog(t, T0(7) + 0.3 + a.n * 0.05, 0.5, ease.out);
      a.m.visible = aOn && k > 0.01 && ancM.opacity > 0.02;
      a.m.position.set(a.x + (Math.random() - 0.5) * 0, a.y, a.z - 6 + 14 * (1 - k));
    });
    // S9 pins
    pins.forEach((p, n) => { vis(p, t, T0(8) + 0.3 + n * 0.15, T0(9)); if (p.visible) pop(p, t, T0(8) + 0.3 + n * 0.15); });

    // S11 arches grow, gutters slide on; S12 rain + flow
    arches.forEach((a, n) => {
      const k = t < T0(10) ? 0 : prog(t, T0(10) + 0.4 + n * 0.16, 0.6, ease.back);
      a.g.visible = k > 0.01; a.g.scale.set(1, Math.max(0.01, k), Math.max(0.01, k));
      const gk = prog(t, T0(10) + 2.0 + n * 0.1, 0.5, ease.out); a.gut.visible = gk > 0.01; a.gut.position.z = (1 - gk) * -14;
    });
    const flowOn = t >= T0(11) && t < T0(12);
    rain.forEach(r => { r.m.visible = flowOn || (t >= T0(13) && t < T0(14)); if (!r.m.visible) return; const u = (r.ph + t * 1.4) % 1; r.m.position.set(r.x, 26 - 26 * u, r.z); });
    drops.forEach(d => { d.d.visible = flowOn; if (!flowOn) return; const u = (d.ph + t * 0.9) % 1, a = d.a; d.d.position.set(a.x, 7.5 + LW / 2 * 0.75 + 0.95, lerp(LANE[0] - 0.5, LANE[1] + 0.5, u)); });
    cisterns.forEach((c, n) => {
      const xOn = t >= T0(11) && t < T0(12); c.shell.visible = c.wat.visible = c.pipe.visible = xOn;
      const k = prog(t, T0(11) + 0.6 + n * 0.12, D(11) - 1.6, ease.linear); c.wat.scale.y = Math.max(0.02, k); c.wat.position.y = -4.7 + 1.3 * k;
    });
    const pk = prog(t, T0(12) + 0.4, D(12) - 0.8, ease.inOut);
    pubShell.visible = pubWat.visible = t >= T0(12) && t < T0(13);
    pubWat.scale.y = Math.max(0.02, pk); pubWat.position.y = -8.8 + 2.3 * pk;

    // S15-S16 stairs build, a walker climbs down, the well lights up
    stairs.forEach((s, i) => { const k = t < T0(14) ? (t < T0(15) ? 0 : 1) : prog(t, T0(14) + 0.3 + (i / ST.n) * (stepB - T0(14) - 0.3), 0.25, ease.back); s.s.visible = t >= T0(14) ? k > 0.01 : t >= T0(16); s.s.scale.set(1, Math.max(0.01, t >= T0(14) ? k : 1), 1); });
    rails.forEach((r, i) => (r.visible = t >= T0(15) || t >= stepB));
    const cu = clamp((t - T0(15) + 0.3) / (D(15) + 0.2));
    const ci = Math.min(ST.n - 1, Math.floor(cu * ST.n * 0.98)), cs = stairs[ci];
    climber.visible = t >= T0(15) - 0.3 && t < T0(16);
    climber.position.set(cs.x, cs.y + Math.abs(Math.sin(t * 9)) * 0.1, cs.z); climber.rotation.y = Math.PI;
    wd.material.emissiveIntensity = t >= T0(15) ? 0.9 * prog(t, T0(15) + 0.8, 0.6) : 0;

    // Gus: gag in S14, final perch from S19
    const GI = 13, G2 = 18; let gOn = false;
    const gBase = [GG.x - 0.15, 0, GG.z];
    gush.visible = false; drip.visible = false; puddle.visible = false; shake.forEach(s => (s.m.visible = false));
    if (t >= T0(GI) - 0.2 && t < T0(GI + 1)) {
      gOn = true; const u = t - T0(GI), d = D(GI);
      gus.scale.setScalar(1); gus.rotation.set(0, 0.55, 0);
      const tDrip = d * 0.38, tGush = d * 0.58;
      if (u < 0.9) { const k = ease.out(clamp((u + 0.2) / 1.1)); gus.position.set(lerp(gBase[0] - 4, gBase[0], k), Math.abs(Math.sin(u * 12)) * 0.12 * (1 - k), gBase[2]); gus.userData.flap(t, false); }
      else if (u < tGush) {   // looks up, beak open, waiting for a drop
        const k = prog(t, T0(GI) + 0.9, 0.4); gus.position.set(...gBase); gus.rotation.set(0, 0.55, 0.75 * k); gus.userData.flap(t, false);
        drip.visible = u > tDrip - 0.9; const dk = clamp((u - (tDrip - 0.9)) / 0.9); drip.position.set(GG.x, lerp(10.4, 1.4, dk * dk), GG.z); if (dk >= 1) drip.visible = false;
      } else {                // the whole roof arrives
        const k = prog(t, T0(GI) + tGush, 0.25, ease.in), sq = prog(t, T0(GI) + tGush + 0.15, 0.2);
        gush.visible = u < tGush + 1.4; gush.scale.y = 11 * k; gush.scale.x = gush.scale.z = 1 + 0.3 * Math.sin(t * 20);
        puddle.visible = true; puddle.scale.setScalar(0.3 + 0.9 * sq);
        const shk = u > tGush + 1.4 ? Math.sin(t * 46) * 0.35 * (1 - prog(t, T0(GI) + tGush + 2.2, 0.4)) : 0;
        gus.position.set(...gBase); gus.rotation.set(shk, 0.55, 0.75 * (1 - sq));
        gus.scale.set(1 + 0.35 * sq * (u < tGush + 1.4 ? 1 : 0.4), 1 - 0.42 * sq * (u < tGush + 1.4 ? 1 : 0.35), 1 + 0.25 * sq);
        gus.userData.flap(t, false);
        if (u > tGush + 1.4) shake.forEach(s => { const v = (u - tGush - 1.4) % 0.8; s.m.visible = true; s.m.position.set(gBase[0] + Math.cos(s.a) * s.v * v, 0.9 + 2.2 * v - 4 * v * v, gBase[2] + Math.sin(s.a) * s.v * v); });
      }
    } else if (t >= T0(G2) - 0.05) {
      gOn = true; gus.scale.setScalar(1);
      const k = prog(t, T0(G2) - 0.05, 0.9, ease.out);
      gus.position.set(lerp(gPer.x - 5, gPer.x, k), lerp(gPer.y + 3, gPer.y, k), gPer.z); gus.rotation.set(0, -1.27 + Math.sin(t * 2.6) * 0.22 * (k > 0.98), 0); if (k > 0.98) gus.position.y += Math.abs(Math.sin(t * 5.2)) * 0.08; gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    vis(glug, t, T0(GI) + D(GI) * 0.62, T0(GI + 1)); if (glug.visible) pop(glug, t, T0(GI) + D(GI) * 0.62);
    vis(next, t, T0(G2) + 0.9, 1e9); if (next.visible) pop(next, t, T0(G2) + 0.9);

    // camera now, then HUD labels in screen space
    dir.apply(t);
    if (shakeAmt > 0) { camera.position.x += Math.sin(t * 61) * shakeAmt; camera.position.y += Math.sin(t * 47 + 1) * shakeAmt; }
    huds.forEach(l => {
      l.s.visible = t >= l.a && t < l.b; if (!l.s.visible) return;
      const k = hud(camera, l.s, l.y, l.h), p = prog(t, l.a, 0.4, ease.back);
      l.s.scale.copy(l.s.userData.baseScale).multiplyScalar(k * Math.max(0.001, p));
    });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { drift: 0.4 }));
  dir.follow(0, (t, u) => {     // hook: skim the surf along the cliff toward the town
      const k = 0.6 * u + 0.4 * ease.inOut(u), x = lerp(240, -30, k), y = lerp(-52, -8, ease.inOut(u)), z = lerp(11, 30, u * u);
      return { pos: [x, y, z], look: [x - 34, lerp(-46, 4, u), faceZ(-30, x - 34) - 4] };
    })
    .add({ t0: T0(1), from: { pos: [8, 10, 66], look: [-14, -2, -4] }, to: { pos: [2, -30, 70], look: [-14, -58, 0] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(2), orbit: { center: [-5, 6, -6], radius: 88, radius2: 52, height: 40, height2: 22, a0: 0.25, a1: -0.35, lookY: 4 }, push: 0, drift: 0 })
    .add({ t0: T0(3), from: { pos: [46, -20, 46], look: [10, -36, 0] }, to: { pos: [30, -44, 34], look: [4, -48, -2] }, push: 0.05, drift: 0.45 })
    .add({ t0: T0(4), from: { pos: [70, SEA + 6, 15], look: [40, SEA + 3, -8] }, to: { pos: [8, SEA + 3.5, 11], look: [-24, SEA + 4, -10] }, push: 0, drift: 0.1 })
    .add({ t0: T0(5), from: { pos: [74, -34, 48], look: [20, -40, -4] }, to: { pos: [46, -50, 34], look: [18, -46, -4] }, push: 0, drift: 0.25 })
    .add({ t0: T0(6), from: { pos: [150, 22, 56], look: [100, -8, -6] }, to: { pos: [120, 14, 38], look: [92, -10, -6] }, push: 0.05, drift: 0.3 })
    .add({ t0: T0(7), from: { pos: [116, -14, 44], look: [86, -20, 0] }, to: { pos: [104, -18, 26], look: [84, -20, 0] }, push: 0.05, drift: 0.5 })
    .add({ t0: T0(8), orbit: { center: [80, 0, -8], radius: 70, radius2: 50, height: 40, height2: 30, a0: 0.8, a1: 0.2, lookY: 4 }, push: 0, drift: 0 })
    .add({ t0: T0(9), from: { pos: [-40, 2.2, LZ + 0.5], look: [0, 3.5, LZ] }, to: { pos: [-22, 2.6, LZ + 0.8], look: [10, 4, LZ] }, push: 0, drift: 0.05 })
    .follow(T0(10), (t, u) => { const k = ease.cruise(u), x = lerp(-62, -8, k); return { pos: [x, lerp(3.2, 5.0, k), LZ - 1.2], look: [x + 26, lerp(8.5, 6.5, k), LZ + 0.6] }; })
    .add({ t0: T0(12), orbit: { center: [CH.x, 0, CH.z + 7.5], radius: 30, radius2: 22, height: 24, height2: 17, a0: 0.45, a1: -0.35, lookY: -1 }, push: 0, drift: 0 })
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(1.15, 1.75, k), d = lerp(7.2, 5.6, k); return { pos: [GG.x + Math.sin(a) * d, lerp(2.2, 2.8, k), GG.z + Math.cos(a) * d * 0.25], look: [GG.x, lerp(2.0, 2.6, k), GG.z] }; })
    .follow(T0(14), (t, u) => {   // stairs build, then follow the walker down to the well
      const u2 = clamp((t - T0(14)) / (T1(15) - T0(14)));
      const x = lerp(-96, -170, ease.inOut(u2)), y = lerp(6, SEA + 8, ease.inOut(u2));
      return { pos: [x + 12, y + 6, 34 - 8 * u2], look: [x - 10, y - 8, 0] };
    })
    .add({ t0: T0(16), from: { pos: [70, 40, -130], look: [-30, -62, -215] }, to: { pos: [150, 120, -70], look: [-50, -60, -225] }, push: 0, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [70, -30, 90], look: [-10, -10, -10] }, to: { pos: [40, -10, 64], look: [-20, -4, -8] }, push: 0, drift: 0.3 })
    .follow(T0(18), (t, u) => {
      const k = ease.cruise(u), a = lerp(0.05, -1.0, k), d = lerp(9.8, 8.1, k);
      return { pos: [gPer.x + Math.sin(a) * d, gPer.y + lerp(2.9, 2.6, k), gPer.z + Math.cos(a) * d], look: [gPer.x + 0.3, gPer.y + 3.0, gPer.z] };
    });
  dir.punch([t70, T0(3) + 2.4, t20, t200, t33, t2, t20c, t500, stepB - 0.6, T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing check for close shots
  const occ = [cl.upper, cl.sand, rim.walls];
  [[[GG.x + 6.5, 2.5, GG.z + 0.5], [GG.x, 2, GG.z]], [[gPer.x - 4, gPer.y + 3.5, gPer.z + 7], [gPer.x, gPer.y + 1, gPer.z]]].forEach(([a, b], n) => { scene.updateMatrixWorld(true); if (!kit.isClear(occ, a, b, 1)) console.error('blocked shot check', n); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.filter(l => l.a > 0 && !stepLbls.includes(l)).forEach(l => sfx.push({ t: l.a, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.0, type: 'thud' }, { t: T0(6) + 1.0, type: 'thud' }, { t: T0(7) + D(7) * 0.45, type: 'thud' }, { t: T0(13) + D(13) * 0.58, type: 'thud' }, { t: T0(12) + 1.6, type: 'ding' }, { t: stepB, type: 'ding' }, { t: T0(18) + 0.9, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

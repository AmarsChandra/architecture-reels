// El Penol stairway: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { TOP, R0, WH, DP, LAKE, rProf, surfPt, crackPt, crackTh, rock, surfPatch, stairPlan, stairMesh, walker, height, terrain, forest, arrow, withFollow, hud, hash } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.fog.near = 700; scene.fog.far = 2800;
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- world ----------------
  const rk = rock(scene);
  terrain(scene);
  kit.water(scene, [6000, 6000], [0, LAKE, 0]);
  // distant mountains around the reservoir
  const rM = rng(5), mm = [0x8fa58a, 0x9bb096, 0x86a081].map(c => kit.mat(c, { flatShading: true }));
  for (let n = 0; n < 30; n++) { const a = n * 0.21, d = 2300 + rM() * 400, h = 160 + rM() * 260; const m = new THREE.Mesh(new THREE.ConeGeometry(320 + rM() * 200, h, 6), mm[n % 3]); m.position.set(Math.cos(a) * d, h / 2 + 10, Math.sin(a) * d); scene.add(m); }
  // forest on the islands and hills
  const rT = rng(9), tl = [];
  for (let n = 0; n < 5200 && tl.length < 3400; n++) {
    const a = rT() * Math.PI * 2, d = 140 + Math.pow(rT(), 0.8) * 1500, x = Math.cos(a) * d, z = Math.sin(a) * d, y = height(x, z);
    if (y < LAKE + 2.5) continue;
    if (d < 150 && Math.abs(a - Math.PI / 2) < 0.5) continue;
    tl.push([x, y - 0.5, z, 2.2 + rT() * 2.6]);
  }
  forest(scene, tl);

  // village at the foot: colourful houses with painted bands, ring road, parked cars, plaza crowd
  const HC = [0xf2c14e, 0xe86a5c, 0x4f8fd6, 0x6cc3a0, 0xf29e4c, 0x9b7fd1, 0xffffff, 0xd94f70];
  const rH = rng(21), village = new THREE.Group(); scene.add(village);
  for (let n = 0; n < 70; n++) {
    let a = (rH() - 0.5) * 2 * 2.7; if (Math.abs(a) < 0.42) a += Math.sign(a || 1) * 0.42;
    const d = 106 + rH() * 26, x = Math.sin(a) * d, z = Math.cos(a) * d, w = 6 + rH() * 3, h = 4 + Math.floor(rH() * 2) * 3;
    const g = new THREE.Group(); g.position.set(x, height(x, z) - 0.3, z); g.rotation.y = a; village.add(g);
    kit.box(g, [w, h, 6], 0xf4efe6, [0, 0, 0]);
    kit.box(g, [w + 0.05, 1.2, 6.05], HC[n % HC.length], [0, 0.2, 0]);
    kit.box(g, [1.2, 2.2, 0.1], HC[(n + 3) % HC.length], [0, 0, -3.05]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, 6) * 0.78, 2, 4).rotateY(Math.PI / 4).scale(w / Math.max(w, 6), 1, 1), kit.mat(0xb8653f, { flatShading: true }));
    roof.position.y = h + 1; roof.castShadow = true; g.add(roof);
  }
  const cars = [], rC = rng(4);
  for (let n = 0; n < 16; n++) { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]); cars.push({ c, a0: rC() * Math.PI * 2, v: (n % 2 ? 1 : -1) * (0.05 + rC() * 0.03) }); }
  for (let n = 0; n < 14; n++) { const a = 0.55 + n * 0.035, d = 92; kit.car(scene, [Math.sin(a) * d, 0, Math.cos(a) * d], style.PALETTE.cars[(n * 3) % 7], a + Math.PI / 2); }
  const plaza = [], rP = rng(12);
  for (let n = 0; n < 46; n++) { const p = kit.person(scene, [0, 0, 0]); plaza.push({ p, x0: -18 + rP() * 58, z0: 82 + rP() * 22, v: 0.6 + rP() * 0.8, ph: rP() * 6 }); }

  // summit: platform, parapet, lookout tower
  const top = new THREE.Group(); scene.add(top);
  const RT = rProf(TOP) + 2;
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(RT, RT - 1, 2.2, 40), kit.mat(0xd9d4cb)); plat.position.y = TOP - 1.1; plat.castShadow = plat.receiveShadow = true; top.add(plat);
  for (let n = 0; n < 64; n++) { const a = n / 64 * Math.PI * 2; kit.box(top, [0.3, 1.0, 0.3], 0xf4f1ea, [Math.sin(a) * (RT - 0.4), TOP, Math.cos(a) * (RT - 0.4)]); }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(RT - 0.4, 0.14, 6, 80), kit.mat(0xf4f1ea)); rail.rotation.x = Math.PI / 2; rail.position.y = TOP + 1.0; top.add(rail);
  kit.box(top, [9, 12, 9], 0xf1ece2, [-6, TOP, -8]);
  kit.box(top, [9.2, 1.4, 9.2], 0xe86a5c, [-6, TOP + 4, -8]);
  kit.box(top, [9.2, 1.4, 9.2], 0x4f8fd6, [-6, TOP + 8, -8]);
  kit.box(top, [12, 0.6, 12], 0xd9d4cb, [-6, TOP + 12, -8]);
  for (const [dx, dz] of [[-5.7, -5.7], [5.7, -5.7], [-5.7, 5.7], [5.7, 5.7]]) kit.box(top, [0.3, 1.1, 0.3], 0xf4f1ea, [-6 + dx, TOP + 12.6, -8 + dz]);
  const topCrowd = []; const rTc = rng(33);
  for (let n = 0; n < 14; n++) { const a = -1.9 + rTc() * 1.6, d = 10 + rTc() * 14; topCrowd.push(kit.person(top, [Math.sin(a) * d, TOP, Math.cos(a) * d])); }

  const topW = []; const rTw = rng(35);
  for (let n = 0; n < 22; n++) topW.push({ p: kit.person(top, [0, 0, 0]), a0: rTw() * 6.28, r: 4 + rTw() * 9, v: (rTw() - 0.5) * 0.5 });
  // ---------------- stairs ----------------
  const UPF = 19, PER = 36;
  const up = stairPlan({ flights: UPF, per: PER, off: 1.2, dir0: 1 });
  const dn = stairPlan({ y0: 5, flights: UPF, per: PER, off: 3.7, dir0: -1 });
  const upM = stairMesh(scene, up, 1.9, 0xebe7df), dnM = stairMesh(scene, dn, 1.5, 0xdcd6cc);
  const upWalk = walker(up), dnWalk = walker(dn);
  // low white walls along the outer edge of every flight
  const wallsOf = (plan, edge) => { const out = []; for (let f = 0; f < plan.flights; f++) { const a = plan.steps[f * plan.per], b = plan.steps[f * plan.per + plan.per - 1]; const A = crackPt(a.u, a.y + 0.45, edge), B = crackPt(b.u, b.y + 0.45, edge); out.push(kit.rod(scene, A, B, 0.16, 0xf6f3ec)); } return out; };
  const upWalls = wallsOf(up, 2.3), dnWalls = wallsOf(dn, 4.6);
  const nUp = up.steps.length, nDn = dn.steps.length;
  const flightOf = (M, i, plan) => i < plan.steps.length ? M.items[i].f : M.items[i].f;

  // ---------------- props per beat ----------------
  // S1 height gauge
  const gauge = arrow(kit, scene, 0xffd84a, 1.4), gauge2 = arrow(kit, scene, 0xffd84a, 1.4);
  // S2-S3 ghost ladder on the bare face (straight, while the rock curves away from it)
  const TL = 0.78, ladder = new THREE.Group(); scene.add(ladder);
  const lb = surfPt(TL, 0, 0.8); ladder.position.set(lb[0], 0, lb[2]); ladder.rotation.y = TL;
  const ladM = kit.mat(0xff8a3d, { unique: true, transparent: true, opacity: 0.9, emissive: 0xff7a2e, emissiveIntensity: 0.45 });
  const LADH = 120;
  for (const s of [-1, 1]) kit.box(ladder, [0.35, LADH, 0.35], 0, [s * 1.3, 0, 0], { material: ladM });
  const rungs = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.18, 0.22), ladM, 200);
  { const M = new THREE.Matrix4(); for (let i = 0; i < 200; i++) { M.makeTranslation(0, 0.4 + i * 0.6, 0); rungs.setMatrixAt(i, M); } }
  ladder.add(rungs); ladder.visible = false;
  const wind = [], windM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75 }), rW = rng(44);
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(9, 0.18, 0.18), windM); scene.add(m); m.visible = false; wind.push({ m, y: 10 + rW() * 120, r: 4 + rW() * 18, ph: rW(), v: 0.6 + rW() * 0.5 }); }

  // S4 glowing crack floor
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0, depthWrite: false });
  { const P = []; for (let y = 0; y < TOP - 4; y += 3) for (const [u0, u1] of [[-WH + 0.6, WH - 0.6]]) { const a = crackPt(u0, y, 0.15), b = crackPt(u1, y, 0.15), c = crackPt(u0, y + 3, 0.15), d = crackPt(u1, y + 3, 0.15); P.push(...a, ...b, ...c, ...b, ...d, ...c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.Mesh(g, glowM); m.material.side = THREE.DoubleSide; scene.add(m); }

  // S5 the 1954 climb: wooden poles wedged across the crack, three climbers
  const poles = [];
  for (let n = 0; n < 16; n++) { const y = 2.5 + n * 3.0; poles.push(kit.rod(scene, crackPt(-WH + 0.2, y, 3.2), crackPt(WH - 0.2, y, 3.2), 0.22, 0x8a5a32)); }
  poles.forEach(p => (p.visible = false));
  const climbers = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0])); climbers.forEach(c => (c.visible = false));

  // S6 anchor pins into both walls + a sheltered climber
  const pins = [], pinM = kit.mat(0x6f7680, { unique: true, emissive: 0xffd84a, emissiveIntensity: 0.0 });
  for (let n = 0; n < 8; n++) { const y = 48 + n * 3.2, s = n % 2 ? 1 : -1; const g = new THREE.Group(); scene.add(g); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.4, 8).rotateZ(Math.PI / 2), pinM); g.add(m); kit.box(g, [0.25, 0.8, 0.8], 0, [-1.2 * s, -0.4, 0], { material: pinM }); g.position.set(...crackPt(s * (WH - 0.2), y, 3)); g.rotation.y = crackTh(0, y); g.userData = { s, y }; pins.push(g); g.visible = false; }
  const shelterMan = kit.person(scene, crackPt(0, 54, 3)); shelterMan.visible = false;

  // S8 the "straight flight" ghost
  const ghostM = kit.mat(0xff4a2e, { unique: true, transparent: true, opacity: 0.6, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const ghost = kit.rod(scene, crackPt(0, 31, 2.6), crackPt(0, 112, 2.6), 2.0, 0, { material: ghostM }); ghost.visible = false;

  // S10 pour flight PF: formwork + wet concrete + two workers
  const PF = 3, pf0 = up.steps[PF * PER], pf1 = up.steps[PF * PER + PER - 1];
  const formA = kit.rod(scene, crackPt(pf0.u, pf0.y + 0.2, 0.15), crackPt(pf1.u, pf1.y + 0.2, 0.15), 0.22, 0x9a6a3a);
  const formB = kit.rod(scene, crackPt(pf0.u, pf0.y + 0.2, 2.25), crackPt(pf1.u, pf1.y + 0.2, 2.25), 0.22, 0x9a6a3a);
  const wetM = kit.mat(0x8f8f8a, { unique: true, roughness: 0.3, metalness: 0.1 });
  const wet = kit.rod(scene, crackPt(pf0.u, pf0.y - 0.2, 1.2), crackPt(pf1.u, pf1.y - 0.2, 1.2), 0.75, 0, { material: wetM });
  const chute = kit.rod(scene, crackPt(pf1.u + 1.2, pf1.y + 4.5, 1.2), crackPt(pf1.u, pf1.y + 0.8, 1.2), 0.3, 0x707780);
  const pourStream = kit.rod(scene, crackPt(pf1.u, pf1.y + 0.8, 1.2), crackPt(pf1.u - 0.4, pf1.y - 0.5, 1.2), 0.18, 0, { material: wetM });
  const l2 = up.landings[PF - 1];
  const workers = [kit.person(scene, [l2.x - 0.6, l2.y, l2.z]), kit.person(scene, [l2.x + 0.4, l2.y, l2.z + 0.6])];
  [formA, formB, wet, chute, pourStream, ...workers].forEach(o => (o.visible = false));

  // walkers: jam group (S11), general flows (S12+)
  const jamUp = [0, 1, 2, 3, 4, 5].map(n => ({ p: kit.person(scene, [0, 0, 0]), s0: 0.004 + n * 0.0065 }));
  const jamDn = [0, 1, 2, 3, 4, 5].map(n => ({ p: kit.person(scene, [0, 0, 0]), s0: 0.13 + n * 0.0065 }));
  const sMeet = 0.079;
  const upW = [], dnW = [], rWk = rng(71);
  for (let n = 0; n < 60; n++) upW.push({ p: kit.person(scene, [0, 0, 0]), ph: rWk(), v: 0.0042 + rWk() * 0.001 });
  for (let n = 0; n < 40; n++) dnW.push({ p: kit.person(scene, [0, 0, 0]), ph: rWk(), v: 0.005 + rWk() * 0.001 });
  [...jamUp, ...jamDn, ...upW, ...dnW].forEach(w => (w.p.visible = false));
  const jamB1 = kit.bubble(scene, 'Move!', [0, 0, 0], 2.2), jamB2 = kit.bubble(scene, 'You move!', [0, 0, 0], 2.2);
  jamB1.visible = jamB2.visible = false;

  // S14 Gus + stopwatch
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const watch = new THREE.Group(); scene.add(watch);
  { const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 20).rotateX(Math.PI / 2), kit.mat(0xf2b632, { metalness: 0.4, roughness: 0.4 })); watch.add(body);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), kit.mat(0xffffff)); face.position.z = 0.075; watch.add(face);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), kit.mat(0xf2b632)); knob.position.y = 0.5; watch.add(knob);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.02).translate(0, 0.14, 0), kit.mat(0xe8402f)); hand.position.z = 0.09; watch.add(hand); watch.userData.hand = hand; }
  watch.visible = false;
  const GA = 0.16, GR = RT - 6;
  const GS = [Math.sin(GA) * GR, TOP, Math.cos(GA) * GR];
  const tsk = kit.bubble(scene, 'Tsk tsk!', [GS[0] + 0.6, TOP + 4.2, GS[2] + 0.3], 1.0); tsk.visible = false;
  const arrivers = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0])); arrivers.forEach(a => (a.visible = false));
  const sTop = up.steps[nUp - 1];
  // final perch on the parapet, facing the camera with the lake behind
  const PA = 0.55, gPer = { x: Math.sin(PA) * (RT - 0.4), y: TOP + 1.14, z: Math.cos(PA) * (RT - 0.4) };
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.85); next.visible = false;

  // S16 the unfinished paint job: a giant G and one stroke of a U
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 640; const pg = pc.getContext('2d');
  const paintTex = new THREE.CanvasTexture(pc); paintTex.colorSpace = THREE.SRGBColorSpace;
  const paintM = new THREE.MeshStandardMaterial({ map: paintTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.9 });
  let lastPaint = -1;
  const drawPaint = k => {
    const q = Math.round(k * 40) / 40; if (q === lastPaint) return; lastPaint = q;
    pg.clearRect(0, 0, 512, 640); pg.strokeStyle = '#f7f5ef'; pg.lineCap = 'butt'; pg.lineWidth = 46;
    const kg = clamp(q / 0.75), ku = clamp((q - 0.75) / 0.25);
    if (kg > 0) { pg.beginPath(); pg.arc(170, 320, 120, -0.35 * Math.PI - 0.0001, -0.35 * Math.PI - kg * 1.75 * Math.PI, true); pg.stroke();
      if (kg > 0.92) { pg.beginPath(); pg.moveTo(170 + 120 * Math.cos(0.15 * Math.PI), 320 + 120 * Math.sin(0.15 * Math.PI)); pg.lineTo(170 + 120 * Math.cos(0.15 * Math.PI), 315); pg.lineTo(185, 315); pg.stroke(); } }
    if (ku > 0) { pg.beginPath(); pg.moveTo(400, 190); pg.lineTo(400, 190 + 270 * ku); pg.stroke(); }
    paintTex.needsUpdate = true;
  };
  drawPaint(0);
  const PTH = [-1.62, -0.92];
  const paint = surfPatch(scene, PTH, [62, 146], 0.35, paintM, 28, 28);
  // UVs run th0 -> th1 left to right as seen from outside? th increases toward +x; from outside at th=-1.2 (looking toward +x... ) flip so text reads left-to-right
  
  // painters' ropes + two painters hanging (only during S16)
  const ropeM = kit.mat(0x333333);
  const painters = [0, 1].map(n => { const g = new THREE.Group(); scene.add(g); kit.person(g, [0, 0, 0]); g.visible = false; return g; });
  const ropes = [0, 1].map(() => { const r = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.08, 0, { material: ropeM }); r.visible = false; return r; });

  // ---------------- HUD labels ----------------
  const L = (txt, a, b, y = 0.22, h = 0.042, o = {}) => { const s = kit.label(scene, txt, [0, 0, 0], 1, o); s.visible = false; return { s, a, b, y, h }; };
  const W = words || [];
  const at = (re, from = 0, def) => { const w = W.find(w => w.s >= from - 0.05 && re.test(w.w)); return w && w.s < from + 8 ? w.s : def; };
  const t200 = at(/200|hundred/i, T0(1), T0(1) + 3.0);
  const t1954 = at(/1954/, T0(5), T0(5) + 0.4);
  const t5 = at(/^five|^5/i, T0(5), T0(5) + 2.0);
  const t1970 = at(/1970/, T0(7), T0(7) + 1.8);
  const t650 = at(/650|six/i, T0(13), T0(13) + 1.6);
  const t740 = at(/740|seven/i, t650 + 0.3, t650 + 1.4);
  const t70s = at(/1970s|seventies/i, T0(15), T0(15) + 3.8);
  const tStop = at(/stopwatch/i, T0(14), T0(14) + 2.2);
  const huds = [
    L('EL PENOL, COLOMBIA', T0(1) + 0.3, T1(1), 0.15, 0.036),
    L('ONE ROCK', T0(1) + 1.6, t200 - 0.05, 0.255, 0.045),
    L('≈ 200 M', t200, T1(1), 0.255, 0.06, { color: '#ffd84a' }),
    L('LADDER?', T0(2) + 0.6, T1(2), 0.2, 0.045),
    L('NOTHING TO GRIP', T0(3) + 0.5, T1(3), 0.2, 0.042, { color: '#ffb347' }),
    L('ONE LONG CRACK', T0(4) + 1.0, T1(4), 0.2, 0.045, { color: '#ffd84a' }),
    L('1954', t1954, T1(5), 0.16, 0.06, { color: '#ffd84a' }),
    L('5 DAYS', t5, T1(5), 0.275, 0.05),
    L('ANCHOR', T0(6) + 2.1, T1(6), 0.16, 0.045),
    L('SHELTER', T0(6) + 3.3, T1(6), 0.27, 0.045, { color: '#9fd7ff' }),
    L('WOOD', T0(7) + 0.4, t1970 - 0.05, 0.2, 0.05, { color: '#e0a46a' }),
    L('1970: CONCRETE', t1970, T1(7), 0.2, 0.05),
    L('TOO STEEP', T0(8) + 1.4, T1(8), 0.2, 0.05, { color: '#ff7a5c' }),
    L('ZIGZAG', T0(9) + 0.7, T1(9), 0.2, 0.055, { color: '#ffd84a' }),
    L('CAST IN PLACE', T0(10) + 1.0, T1(10), 0.2, 0.045),
    L('ONE UP, ONE DOWN', T0(12) + 1.2, T1(12), 0.2, 0.042, { color: '#9fd7ff' }),
    L('650 TO 740 STEPS', t650, T1(13), 0.2, 0.045, { color: '#ffd84a' }),
    L('RESERVOIR ISLANDS', T0(15) + 0.5, T1(15), 0.16, 0.04),
    L('DAM: LATE 1970s', t70s, T1(15), 0.265, 0.042, { color: '#9fd7ff' }),
    L('UNFINISHED', T0(16) + D(16) * 0.62, T1(16), 0.2, 0.05, { color: '#ffb347' }),
    L('EL PENOL', T0(17) + 0.4, T1(17) + 0.1, 0.15, 0.07),
    L('Guatape, Colombia', T0(17) + 1.0, T1(17) + 0.1, 0.255, 0.036),
  ];

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const placeOn = (p, w, s) => { const q = w(s); p.position.set(q[0], q[1], q[2]); p.rotation.y = q[3]; };
  const WOOD = 0x8a5a32, CONC = 0xebe7df;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // ambient life: cars on the ring road, plaza crowd
    cars.forEach(c => { const a = c.a0 + c.v * t, d = 140 + (c.v > 0 ? 1.6 : -1.6); c.c.position.set(Math.sin(a) * d, height(Math.sin(a) * d, Math.cos(a) * d) - 0.2, Math.cos(a) * d); c.c.rotation.y = a + (c.v > 0 ? 0 : Math.PI); });
    plaza.forEach(q => { const x = q.x0 + Math.sin(t * 0.4 * q.v + q.ph) * 4; q.p.position.set(x, Math.abs(Math.sin(t * 7 + q.ph)) * 0.06, q.z0 + Math.cos(t * 0.3 * q.v + q.ph) * 2); q.p.rotation.y = t * 0.3 + q.ph; });
    topW.forEach((w, n) => { const a = w.a0 + w.v * t; w.p.position.set(GS[0] - 14 + Math.sin(a) * w.r * 0.6, TOP + Math.abs(Math.sin(t * 7 + n)) * 0.06, GS[2] - 12 + Math.cos(a) * w.r * 0.5); w.p.rotation.y = a + Math.PI / 2; });
    topCrowd.forEach((p, n) => { p.rotation.y = t * 0.4 + n; p.position.y = TOP + Math.abs(Math.sin(t * 3 + n)) * 0.05; });

    // S1 gauge
    const g1 = t >= T0(1) && t < T0(2) ? prog(t, T0(1) + 0.5, 1.8, ease.out) : 0;
    gauge.userData.set([112, 1, 40], [112, 200, 40], g1); gauge2.userData.set([112, 200, 40], [112, 1, 40], g1);

    // S2-S3 ladder grows, wobbles
    ladder.visible = t >= T0(2) && t < T0(4);
    if (ladder.visible) {
      ladder.scale.y = Math.max(0.001, prog(t, T0(2) + 0.2, 2.2, ease.out));
      const wob = t >= T0(3) ? Math.sin((t - T0(3)) * 6.5) * 0.06 * prog(t, T0(3), 0.6) : 0;
      ladder.rotation.set(wob, TL, wob * 0.6, 'YXZ');
    }
    const wOn = t >= T0(3) && t < T0(4);
    wind.forEach(w => { w.m.visible = wOn || (t >= T0(6) && t < T0(7)); if (!w.m.visible) return;
      const u = (w.ph + t * w.v) % 1;
      if (wOn) { const th = TL + 0.5 - u * 1.0; const p = surfPt(th, w.y * 0.8, w.r); w.m.position.set(p[0], p[1], p[2]); w.m.rotation.y = th; }
      else { const y = 44 + w.y * 0.25, th = crackTh(lerp(-40, 40, u), y), p = surfPt(th, y, 3 + w.r * 0.3); w.m.position.set(p[0], p[1], p[2]); w.m.rotation.y = th; } });

    // S4 crack glows
    glowM.opacity = t >= T0(4) && t < T0(5) ? 0.55 * prog(t, T0(4) + 0.5, 0.6) * (0.7 + 0.3 * Math.sin(t * 7)) : 0;

    // S5 poles + climbers
    const pOn = t >= T0(5) && t < T0(6);
    const npole = pOn ? Math.floor(prog(t, T0(5) + 0.3, D(5) - 0.6, ease.linear) * poles.length) : 0;
    poles.forEach((p, n) => { p.visible = pOn && n <= npole; });
    climbers.forEach((c, n) => { c.visible = pOn; if (!pOn) return; const y = 2.5 + Math.max(0, npole - n * 2) * 3.0 + 0.2 + Math.abs(Math.sin(t * 6 + n)) * 0.3; c.position.set(...crackPt(-2 + n * 2, y, 3.2)); c.rotation.y = Math.PI; });

    // S6 pins + shelter
    const aOn = t >= T0(6) && t < T0(7);
    pins.forEach((g, n) => { const k = prog(t, T0(6) + 1.6 + n * 0.12, 0.35, ease.out); g.visible = aOn && k > 0.01; if (!g.visible) return; const p = crackPt(g.userData.s * (WH - 0.2 + 2.2 * (1 - k)), g.userData.y, 3); g.position.set(p[0], p[1], p[2]); });
    pinM.emissiveIntensity = aOn ? 0.5 * prog(t, T0(6) + 2.2, 0.4) : 0;
    shelterMan.visible = aOn; shelterMan.position.y = 52 + Math.abs(Math.sin(t * 5)) * 0.05;

    // up stair: S7 wooden bottom flights -> concrete; S9 zigzag build; S10 re-pour of flight PF
    const buildA = T0(9) + 0.2, buildB = T1(9) - 0.25;
    const pourA = T0(10) + 0.4, pourB = T0(10) + D(10) * 0.7;
    for (let i = 0; i < upM.items.length; i++) {
      const it = upM.items[i], f = it.f;
      let k = t < T0(1) ? 1 : 0;
      if (t >= T0(7)) {
        if (f < 3) k = prog(t, T0(7) + 0.2 + (i < nUp ? (i / (3 * PER)) : f / 3) * 1.4, 0.2, ease.out);
        else if (t >= buildA) k = prog(t, lerp(buildA, buildB, (f - 3) / (UPF - 3)) + (i < nUp ? ((i % PER) / PER) * 0.25 : 0.25), 0.15, ease.out);
      }
      if (f === PF && t >= T0(10) && t < T0(11)) { const local = i < nUp ? (i % PER) / PER : 1; k = t < pourB ? 0 : prog(t, pourB + local * 0.5, 0.15, ease.back); }
      upM.show(i, k);
      if (f < 3 && t < T0(9)) { const w = prog(t, t1970 + (i < nUp ? i / (3 * PER) : f / 3) * 0.8, 0.12); upM.tint(i, new THREE.Color(WOOD).lerp(new THREE.Color(CONC), w).getHex()); }
      else if (f < 3) upM.tint(i, CONC);
      if (t < T0(1)) upM.tint(i, CONC);
    }
    upM.flush();
    upWalls.forEach((w, f) => { const show = t < T0(1) || t >= T0(7) && (f < 3 ? t >= T0(7) + 1.6 : t >= lerp(buildA, buildB, (f - 3) / (UPF - 3)) + 0.4) && !(f === PF && t >= T0(10) && t < pourB + 0.6); w.visible = show; w.material.color.setHex(f < 3 && t < t1970 ? WOOD : 0xf6f3ec); });
    // the ghost straight flight
    vis(ghost, t, T0(8) + 0.4, T0(9)); if (ghost.visible) kit.growRod(ghost, prog(t, T0(8) + 0.4, 1.0, ease.out));
    ghostM.opacity = 0.6 * (t < T0(8) + 2.2 ? 1 : 0.5 + 0.5 * Math.sin(t * 12));
    // pour
    const pOnF = t >= T0(10) && t < T0(11);
    [formA, formB, chute, ...workers].forEach(o => (o.visible = pOnF));
    wet.visible = pOnF && t >= pourA && t < pourB + 0.5; if (wet.visible) kit.growRod(wet, prog(t, pourA, pourB - pourA, ease.inOut));
    pourStream.visible = pOnF && t >= pourA - 0.2 && t < pourB;
    workers.forEach((w, n) => { w.rotation.y = Math.sin(t * 3 + n) * 0.4; });

    // down stair appears in S12
    const dnA = T0(12) + 0.3, dnB = T0(12) + 1.8;
    for (let i = 0; i < dnM.items.length; i++) { const it = dnM.items[i]; dnM.show(i, t < T0(12) ? 0 : prog(t, lerp(dnA, dnB, it.f / UPF) + (i < nDn ? ((i % PER) / PER) * 0.1 : 0.1), 0.15, ease.back)); }
    dnM.flush();
    dnWalls.forEach((w, f) => (w.visible = t >= lerp(dnA, dnB, f / UPF) + 0.2));

    // S11 jam / S12 split
    const jOn = t >= T0(11) && t < T0(13);
    jamUp.forEach((w, n) => { w.p.visible = jOn; if (!jOn) return;
      const s = Math.min(w.s0 + (t - T0(11)) * 0.012, sMeet - 0.002 - (5 - n) * 0.0058);
      const s2 = t >= T0(12) + 1.2 ? w.s0 + (t - T0(11)) * 0.012 : s;
      placeOn(w.p, upWalk, s2); w.p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08; });
    jamDn.forEach((w, n) => { w.p.visible = jOn; if (!jOn) return;
      const sStuck = Math.max(w.s0 - (t - T0(11)) * 0.012, sMeet + 0.002 + n * 0.0058);
      if (t < T0(12) + 0.9) { placeOn(w.p, upWalk, sStuck); w.p.rotation.y += Math.PI; }
      else { const tt = t - (T0(12) + 0.9), k = prog(t, T0(12) + 0.9, 0.5, ease.inOut); const sd = clamp(sStuck * 1.0 - tt * 0.012); const a = upWalk(sStuck), b = dnWalk(sd);
        w.p.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * 1.2, lerp(a[2], b[2], k)); w.p.rotation.y = b[3] + Math.PI; }
      w.p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08; });
    const jp = upWalk(sMeet);
    jamB1.position.set(jp[0] - 3.2, jp[1] + 2.6, jp[2] + 2.5); vis(jamB1, t, T0(11) + 1.4, T0(12) + 0.4); if (jamB1.visible) pop(jamB1, t, T0(11) + 1.4);
    jamB2.position.set(jp[0] + 0.8, jp[1] + 4.6, jp[2] + 2.5); vis(jamB2, t, T0(11) + 2.2, T0(12) + 0.4); if (jamB2.visible) pop(jamB2, t, T0(11) + 2.2);
    // general flows
    const fOn = (t >= T0(12) + 1.0 && t < T0(15)) || t < T0(1);
    upW.forEach((w, n) => { w.p.visible = fOn; if (!fOn) return; const s = (w.ph + t * w.v) % 1; placeOn(w.p, upWalk, 0.04 + s * 0.955); w.p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08; });
    dnW.forEach((w, n) => { w.p.visible = fOn && t >= T0(1); if (!fOn) return; const s = 1 - (w.ph + t * w.v) % 1; placeOn(w.p, dnWalk, s); w.p.rotation.y += Math.PI; w.p.position.y += Math.abs(Math.sin(t * 8 + n)) * 0.08; });

    // Gus: S14 stopwatch gag, final perch from S18
    let gOn = false; watch.visible = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; const u = t - T0(14);
      const k = prog(t, T0(14), 1.1, ease.out);
      const from = crackPt(0, TOP - 40, 6);
      gus.position.set(lerp(from[0], GS[0], k), lerp(from[1], GS[1], k) + Math.sin(k * Math.PI) * 3, lerp(from[2], GS[2], k));
      gus.scale.setScalar(1.0); gus.userData.flap(t, k < 0.98);
      const shake = u > 2.0 ? Math.sin(u * 9) * 0.35 : 0;
      gus.rotation.set(0, (k < 0.98 ? Math.PI / 2 : -1.2) + shake, 0);
      if (u > 1.0) { watch.visible = true; const kw = prog(t, T0(14) + 1.0, 0.35, ease.back);
        const gr = gus.rotation.y; watch.position.set(gus.position.x + Math.cos(gr) * 1.25, gus.position.y + 1.15 + 0.15 * kw, gus.position.z - Math.sin(gr) * 1.25); watch.scale.setScalar(Math.max(0.01, kw)); watch.rotation.set(0, gr + Math.PI / 2, Math.sin(u * 4) * 0.08);
        watch.userData.hand.rotation.z = -u * 6; }
    } else if (t >= T0(18) - 0.05) {
      gOn = true; const k = prog(t, T0(18) - 0.05, 0.9, ease.out);
      gus.position.set(lerp(gPer.x - 4, gPer.x, k), lerp(gPer.y + 3, gPer.y, k), gPer.z);
      const ca = PA + Math.PI + lerp(-0.1, 1.5, ease.cruise(clamp((t - T0(18)) / (T1(18) + 0.7 - T0(18))))); gus.rotation.set(0, ca - 0.8 - Math.PI / 2 + Math.sin(t * 2.6) * 0.2 * (k > 0.98), 0); gus.scale.setScalar(1.3);
      if (k > 0.98) gus.position.y += Math.abs(Math.sin(t * 5.2)) * 0.06;
      gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    vis(tsk, t, T0(14) + 2.1, T0(15)); if (tsk.visible) pop(tsk, t, T0(14) + 2.1);
    arrivers.forEach((a, n) => { const ta = T0(14) + 1.4 + n * 0.7; a.visible = t >= T0(14) && t < T0(15); if (!a.visible) return;
      const k = clamp((t - ta) / 2.2); const p0 = [sTop.x, sTop.y, sTop.z], p1 = [GS[0] + 1.6 + n * 1.3, TOP, GS[2] - 0.8 - n * 1.0];
      if (t < ta) { placeOn(a, upWalk, 0.985 - (ta - t) * 0.004); }
      else { a.position.set(lerp(p0[0], p1[0], k), TOP + Math.abs(Math.sin(t * 7 + n)) * 0.1, lerp(p0[2], p1[2], k)); a.rotation.y = Math.PI; a.rotation.x = k > 0.9 ? 0.35 : 0; } });
    const gp = gPer; next.position.set(gp.x + 0.75, gp.y + 1.0, gp.z + 0.2); vis(next, t, T0(18) + 0.9, 1e9); if (next.visible) pop(next, t, T0(18) + 0.9);

    // S16 paint job
    const paintK = t < T0(16) ? 0 : t < T0(17) ? prog(t, T0(16) + 0.4, D(16) * 0.55, ease.linear) : 1;
    drawPaint(paintK); paint.visible = t >= T0(16);
    const pOn2 = t >= T0(16) && t < T0(17);
    painters.forEach((g, n) => { g.visible = pOn2; ropes[n].visible = pOn2; if (!pOn2) return;
      const th = n === 0 ? lerp(-1.18, -1.42, paintK / 0.75) : -1.0, y = n === 0 ? 92 + 30 * Math.sin(paintK * 6) : lerp(130, 100, clamp((paintK - 0.75) / 0.25));
      const p = surfPt(th, y, 0.8); g.position.set(p[0], p[1], p[2]); g.rotation.y = th + Math.PI;
      const top2 = surfPt(th, 168, 0.8); ropes[n].position.set(p[0], p[1] + 1.6, p[2]); ropes[n].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(top2[0] - p[0], top2[1] - p[1] - 1.6, top2[2] - p[2]).normalize()); ropes[n].scale.y = Math.max(0.01, Math.hypot(top2[0] - p[0], top2[1] - p[1] - 1.6, top2[2] - p[2])); });

    // camera, then HUD labels in screen space
    dir.apply(t);
    huds.forEach(l => {
      l.s.visible = t >= l.a && t < l.b; if (!l.s.visible) return;
      const k = hud(camera, l.s, l.y, l.h), p = prog(t, l.a, 0.4, ease.back);
      l.s.scale.copy(l.s.userData.baseScale).multiplyScalar(k * Math.max(0.001, p));
    });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { drift: 0.3 }));
  const buildY = t => { const u = clamp((t - (T0(9) + 0.2)) / (T1(9) - 0.25 - T0(9) - 0.2)); return lerp(30, TOP, u); };
  dir.follow(0, (t, u) => {         // hook (flash-forward): swoop up the finished zigzag in the crack, climbers flashing past
      const k = 0.55 * u + 0.45 * ease.inOut(u), s = lerp(0.0, 0.6, k);
      const q = upWalk(s), a = upWalk(Math.min(1, s + 0.05));
      const p = crackPt(lerp(-13, 11, u), q[1] + lerp(2.5, 7, u), DP + lerp(9, 15, u));
      return { pos: p, look: [a[0] * 0.5, a[1] + 1, a[2]] };
    })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 250, radius2: 185, height: 25, height2: 95, a0: 1.05, a1: 0.2, lookY: 100 }, push: 0, drift: 0 })
    .follow(T0(2), (t, u) => { const k = ease.cruise(u), y = lerp(18, 96, k); const p = surfPt(TL + 0.42, y, 46), l = surfPt(TL, y + 10, 4); return { pos: p, look: l }; })
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), y = lerp(6, 120, k); const p = crackPt(lerp(-6, 6, k), y, DP + 26), l = crackPt(0, y + 32, 0); return { pos: p, look: l }; })
    .follow(T0(5), (t, u) => { const k = ease.cruise(u), y = lerp(10, 40, k); const p = crackPt(lerp(5, -4, k), y + 6, DP + 18), l = crackPt(0, y + 4, 2); return { pos: p, look: l }; })
    .follow(T0(6), (t, u) => { const k = ease.cruise(u), y = lerp(46, 60, k); const p = crackPt(lerp(-8, 6, k), y + 3, DP + 15), l = crackPt(0, y + 2, 2); return { pos: p, look: l }; })
    .follow(T0(7), (t, u) => { const k = ease.cruise(u); const p = crackPt(lerp(9, -7, k), lerp(12, 22, k), DP + 30), l = crackPt(0, 20, 1); return { pos: p, look: l }; })
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); const p = crackPt(lerp(-34, 22, k), lerp(30, 78, k), DP + lerp(34, 48, k)), l = crackPt(0, lerp(55, 85, k), 0); return { pos: p, look: l }; })
    .follow(T0(9), (t, u) => { const y = buildY(t); const p = crackPt(lerp(-10, 10, u), y - 2, DP + 30), l = crackPt(0, y + 4, 1); return { pos: p, look: l }; })
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); const c = crackPt((pf0.u + pf1.u) / 2, (pf0.y + pf1.y) / 2, 1.2); const p = crackPt(lerp(-15, 13, k), lerp(pf0.y + 12, pf0.y + 4, k), DP + lerp(11, 8, k)); return { pos: p, look: [c[0], c[1] + 0.5, c[2]] }; })
    .follow(T0(11), (t, u) => { const k = ease.cruise(u); const l = upWalk(sMeet); const p = crackPt(lerp(13, -13, k), l[1] + lerp(0, 19, k), DP + lerp(14, 10.5, k)); return { pos: p, look: [l[0] + lerp(-3, 3, k), l[1] + lerp(0.5, 5, k), l[2]] }; })
    .follow(T0(13), (t, u) => { const k = 0.3 * u + 0.7 * ease.inOut(u), s = lerp(0.1, 0.93, k); const q = upWalk(s), a = upWalk(Math.min(1, s + 0.04)); return { pos: [q[0] * 0.5, q[1] + 6, q[2] + 17], look: [a[0] * 0.5, a[1] + 1, a[2]] }; })
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(1.1, -0.35, k), d = lerp(9.5, 7.5, k); return { pos: [GS[0] + Math.sin(a) * d, TOP + lerp(3.4, 3.0, k), GS[2] + Math.cos(a) * d], look: [GS[0], TOP + 3.0, GS[2]] }; })
    .follow(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(-0.7, 0.1, k), d = lerp(24, 120, k); return { pos: [Math.sin(a) * d, TOP + 6 - 40 * k, Math.cos(a) * d], look: [Math.sin(a + 0.5) * 520, LAKE - 20, Math.cos(a + 0.5) * 520] }; })
    .follow(T0(16), (t, u) => { const k = ease.inOut(u), a = lerp(-1.5, -1.29, k), d = lerp(94, 148, k); const l0 = surfPt(-1.32, 96, 0), l1 = surfPt(-1.27, 104, 0); return { pos: [Math.sin(a) * d, lerp(80, 112, k), Math.cos(a) * d], look: [lerp(l0[0], l1[0], k), lerp(l0[1], l1[1], k), lerp(l0[2], l1[2], k)] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 330, radius2: 235, height: 40, height2: 120, a0: 1.25, a1: -0.15, lookY: 105 }, push: 0, drift: 0 })
    .follow(T0(18), (t, u) => {
      const k = ease.cruise(u), a = PA + lerp(-0.6, -0.15, k) * 0 , d = lerp(9.8, 8.1, k);
      // camera stands on the platform side of Gus, looking out over the lake through him
      const kk = ease.cruise(clamp((t - T0(18)) / (T1(18) + 0.7 - T0(18)))); const ang = PA + Math.PI + lerp(-0.1, 1.5, kk);   // around Gus, starting inside the platform
      return { pos: [gPer.x + Math.sin(ang) * d, gPer.y + lerp(2.9, 2.6, k), gPer.z + Math.cos(ang) * d], look: [gPer.x + 0.3, gPer.y + 3.0, gPer.z] };
    });
  dir.punch([t200, t1954, t5, t1970, T0(6) + 0.2, T0(9) + 0.7, t650, t740, T0(14) + 2.1, T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // framing check for close shots
  scene.updateMatrixWorld(true);
  const occ = [rk];
  [[crackPt(-4, pf0.y + 9, DP + 13), crackPt(0, pf0.y + 4, 1.2)], [[GS[0] + Math.sin(1.1) * 9.5, TOP + 2.6, GS[2] + Math.cos(1.1) * 9.5], [GS[0], TOP + 1.6, GS[2]]]].forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 1)) console.error('blocked shot check', n); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(l => l.a > 0.1 && sfx.push({ t: l.a, type: 'pop' }));
  sfx.push({ t: T0(5) + 1.0, type: 'thud' }, { t: T0(6) + 1.7, type: 'thud' }, { t: T0(10) + D(10) * 0.7, type: "thud" }, { t: T0(14) + 1.1, type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' }, { t: T0(14) + 2.1, type: 'pop' }, { t: T0(18) + 0.9, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

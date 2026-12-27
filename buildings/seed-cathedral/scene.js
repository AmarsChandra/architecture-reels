// Seed Cathedral (Shanghai) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Rods: the real pavilion had ~60,000; we draw N_RODS (12,000) as one InstancedMesh (+ tips) so frames stay fast.
import { BX, BY, BZ, BC, ROD_L, N_RODS, PX, PZ, PLOT, withFollow, hud, instBoxes, instCyl, instIco, rodField, instPeople, screenPanels, faceTiles, skyDome, paperHeight, paperSheet } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, i, d = 0) => { const lo = T0(i) - 0.05, hi = T1(i) + 0.05; const w = W.find(w => w.s >= lo && w.s <= hi && re.test(w.w)); return w ? w.s : T0(i) + d; };
  setGolden(0);
  const DAY_FOG = scene.fog.color.clone(), NIGHT_FOG = new THREE.Color('#2a2b52');

  // ---------------- ground, boulevard, skyline ----------------
  kit.plane(scene, [3000, 3000], 0xd9d2c3, [0, -0.02, 0]);
  const [px0, pz0, px1, pz1] = PLOT;
  kit.box(scene, [px1 - px0, 0.1, pz1 - pz0], 0xe9e4da, [(px0 + px1) / 2, -0.05, (pz0 + pz1) / 2]);   // our plot paving
  kit.box(scene, [900, 0.12, 14], 0x5d6168, [0, -0.06, 43]);                                            // boulevard road
  for (const z of [33, 53]) kit.box(scene, [900, 0.2, 6], 0xcfc8ba, [0, -0.05, z]);                    // sidewalks
  const dash = []; for (let x = -440; x < 440; x += 8) dash.push([3, 0.05, 0.25, x, 0.02, 43, 0]);
  instBoxes(kit, scene, dash, 0xf4f1ea, { shadow: false });
  kit.city(scene, [-520, -460, 520, -190], { seed: 21, minH: 14, maxH: 110, cell: 30, fill: 0.75 });
  kit.city(scene, [-520, 170, 520, 420], { seed: 22, minH: 10, maxH: 80, cell: 30, fill: 0.7 });
  const rT = rng(9), trunks = [], crowns = [];
  for (let x = -430; x < 430; x += 14) for (const z of [29.3, 56.7]) {
    if (z < 40 && Math.abs(x) < 34) continue;
    const s = 1.1 + rT() * 0.4; trunks.push([0.22 * s, 1.6 * s, x + rT() * 3, 0, z]); crowns.push([1.3 * s, trunks[trunks.length - 1][2], 2.4 * s, z]);
  }
  instCyl(kit, scene, trunks, P.trunk, { seg: 6 }); instIco(kit, scene, crowns, P.tree);

  // ---------------- neighbouring pavilions: big, loud, screen-covered ----------------
  const tiles = [], pavCols = [0xd65a4a, 0x3d7cc9, 0xe8b23a, 0x4fae8c, 0x8a6cc8, 0xe07b39, 0x2f8f9d, 0xc9c2b4];
  const r = rng(2010);
  const pav = (x, z, face, n) => {
    const w = 40 + r() * 10, d = 34 + r() * 10, h = 24 + r() * 22, col = pavCols[n % pavCols.length], type = n % 4;
    const ry = face > 0 ? 0 : Math.PI;
    if (type === 0) {
      kit.box(scene, [w, h, d], col, [x, 0, z]);
      tiles.push(...faceTiles(x, z, w, d, 4, h - 6, ry, 8, 5));
    } else if (type === 1) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.48, w * 0.5, h, 20), kit.mat(col)); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
      for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; tiles.push([x + Math.sin(a) * (w * 0.49 + 0.1), h * 0.62, z + Math.cos(a) * (w * 0.49 + 0.1), w * 0.14, h * 0.3, a]); }
    } else if (type === 2) {
      for (let k = 0; k < 3; k++) kit.box(scene, [w * (1 - k * 0.22), h / 3, d * (1 - k * 0.22)], k % 2 ? 0xf2efe8 : col, [x, k * h / 3, z]);
      tiles.push(...faceTiles(x, z, w, d, 2, h / 3 - 4, ry, 7, 2));
    } else {
      const m = kit.box(scene, [w, h, d], col, [x, 0, z]); m.rotation.z = 0.12 * (n % 2 ? 1 : -1);
      kit.box(scene, [w * 0.7, 6, d * 0.7], 0xf2efe8, [x, h - 1, z]);
      tiles.push(...faceTiles(x, z, w, d, 6, h - 12, ry, 6, 4));
    }
  };
  let n = 0;
  for (const x of [-330, -262, -195, -128, -62, 62, 128, 195, 262, 330]) pav(x, -8, 1, n++);
  for (let x = -300; x <= 300; x += 66) pav(x, 98, -1, n++);
  const screens = screenPanels(scene, tiles);
  const SCOL = [0xff4d6d, 0x3ec7ff, 0xffd23e, 0x7cff6b, 0xff8a3d, 0xb36bff, 0xffffff].map(c => new THREE.Color(c));
  const scrHash = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  const flicker = (im, cnt, t, rate = 5, dim = 1) => {
    const k = Math.floor(t * rate), arr = im.instanceColor.array;
    for (let i = 0; i < cnt; i++) { const h = scrHash(i, k + (i % 7)), c = SCOL[Math.floor(h * SCOL.length)], b = (0.55 + 0.45 * scrHash(i + 3, k)) * dim; arr[i * 3] = c.r * b; arr[i * 3 + 1] = c.g * b; arr[i * 3 + 2] = c.b * b; }
    im.instanceColor.needsUpdate = true;
  };
  on(t => flicker(screens, tiles.length, t, 4));

  // banner poles (plain coloured banners, no flags) + expo shuttles
  const banners = [];
  for (let x = -400; x < 400; x += 26) {
    if (Math.abs(x) < 30) continue;
    kit.box(scene, [0.18, 6.4, 0.18], 0xdedad2, [x, 0, 36.6]);
    const pv = new THREE.Group(); pv.position.set(x, 4.6, 36.6); scene.add(pv);
    const b = kit.box(pv, [1.4, 2.4, 0.05], pavCols[(x / 26 + 20 | 0) % 8], [0.75, -1.2, 0]); b.castShadow = false;
    banners.push(pv);
  }
  const shuttles = [];
  for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(); scene.add(g);
    for (let s = 0; s < 3; s++) { kit.box(g, [6.4, 2.6, 2.5], 0xf4f1ea, [s * 6.8 - 6.8, 0.4, 0]); kit.box(g, [6.45, 0.9, 2.55], 0x2d3a46, [s * 6.8 - 6.8, 1.6, 0]); kit.box(g, [6.45, 0.3, 2.55], [0x3ec7ff, 0x7cbf4a, 0xffb02e][k % 3], [s * 6.8 - 6.8, 0.6, 0]); }
    shuttles.push({ g, v: (k % 2 ? -1 : 1) * (9 + k), x0: k * 140, z: k % 2 ? 40 : 46 });
  }
  on(t => {
    shuttles.forEach(s => { const x = -440 + (((s.x0 + s.v * t) % 880) + 880) % 880; s.g.position.set(x, 0, s.z); s.g.rotation.y = s.v > 0 ? 0 : Math.PI; });
    const wind = t >= T0(14) && t < T0(15) ? 1.0 : 0.35;
    banners.forEach((b, k) => (b.rotation.y = Math.sin(t * (2.2 + wind * 2) + k) * (0.25 + 0.5 * wind)));
  });

  // ---------------- the crowd (instanced) ----------------
  const NW = 230, NM = 120, NS = 50;
  const crowd = instPeople(kit, scene, NW + NM + NS);
  const rc = rng(77);
  const walkers = Array.from({ length: NW }, (_, k) => ({ x0: rc() * 880, z: (k % 2 ? 31 : 51) + rc() * 4, v: (rc() < 0.5 ? -1 : 1) * (1.1 + rc() * 0.7), ph: rc() * 6 }));
  const millers = Array.from({ length: NM }, () => ({ x: -30 + rc() * 60, z: 17 + rc() * 12, ax: (rc() - 0.5) * 6, ph: rc() * 6, sp: 0.15 + rc() * 0.25 }));
  const sitters = Array.from({ length: NS }, (_, k) => { let x, z; do { x = -32 + rc() * 64; z = -28 + rc() * 58; } while (Math.abs(x) < PX + 1.5 && Math.abs(z) < PZ + 1.5); return { x, z }; });

  // ---------------- naive version: the big loud screen box ----------------
  const naive = new THREE.Group(); scene.add(naive);
  kit.box(naive, [30, 24, 24], 0x3a3f47, [0, 0, 0]);
  const naiveTiles = [...faceTiles(0, 0, 30, 24, 2, 21, 0, 9, 6), ...faceTiles(0, 0, 30, 24, 2, 21, Math.PI / 2, 7, 6), ...faceTiles(0, 0, 30, 24, 2, 21, -Math.PI / 2, 7, 6)];
  const naiveScr = screenPanels(naive, naiveTiles);
  on(t => flicker(naiveScr, naiveTiles.length, t, 7));

  // ---------------- the real thing: small box + rods ----------------
  const box = new THREE.Group(); scene.add(box);
  kit.box(box, [BX * 2, BY * 2, BZ * 2], 0x5e5a54, [0, BC - BY, 0]);
  kit.box(box, [10, BC - BY, 6], 0x3a3634, [0, 0, 0]);                                        // recessed plinth / entrance
  kit.box(box, [4, 2.6, 0.2], 0x1d1a18, [0, 0, 3.05]);
  const rods = rodField(rng), NR = rods.length;
  const rodGeo = new THREE.BoxGeometry(1, 1, 1); rodGeo.translate(0, 0.5, 0);
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xe3eef2, roughness: 0.25, metalness: 0.05, emissive: new THREE.Color(0xcfe6ef), emissiveIntensity: 0.18 });
  const rodIM = new THREE.InstancedMesh(rodGeo, rodMat, NR); rodIM.castShadow = true; rodIM.receiveShadow = false; box.add(rodIM);
  const tipIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xffffff }), NR); box.add(tipIM);
  const innerIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: 0xffffff }), NR); box.add(innerIM);
  for (let i = 0; i < NR; i++) { tipIM.setColorAt(i, new THREE.Color(1, 1, 1)); innerIM.setColorAt(i, new THREE.Color(1, 1, 1)); }
  const SEEDC = [0x8a5a2b, 0xb07a3a, 0x5e3b1e, 0xc9a15a, 0x6b4a2a, 0xa8873c].map(c => new THREE.Color(c));
  const CLEAR = new THREE.Color(0xa9cbdb), GLOW = new THREE.Color(0xfff0c0), WARM = new THREE.Color(0xffe7b0);
  // inner tips are static (on the inner wall)
  { const m4 = new THREE.Matrix4(); rods.forEach((rd, i) => { const p = rd.pos.clone().addScaledVector(rd.n, -0.1); innerIM.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); }); innerIM.instanceMatrix.needsUpdate = true; }
  const faceOrder = { 'y+': 0, 'z+': 1, 'x+': 2, 'z-': 3, 'x-': 4 };
  const growK = (rd, t) => {
    if (t < T0(3) + 2.2) return 0;
    if (t < T0(4)) return 0.07 * prog(t, T0(3) + 2.2 + rd.del * 0.5, 0.5, ease.out);
    if (t >= T0(17) && t < T0(18)) return 1;
    return Math.max(0.07, prog(t, T0(4) + 0.15 + faceOrder[rd.face] * 0.32 + rd.del * 0.9, 0.9, ease.out));
  };
  const swayA = t => t >= T0(14) && t < T0(15) ? lerp(0.05, 0.2, prog(t, T0(14), 1.2)) : t >= T0(18) ? 0.06 : 0.035;
  const WIND = V3(1, 0, 0.4).normalize();
  const _up = V3(0, 1, 0), _d = V3(0, 0, 0), _q = new THREE.Quaternion(), _s = V3(1, 1, 1), _m = new THREE.Matrix4(), _tp = V3(0, 0, 0);
  const rodDir = new Array(NR), rodTip = new Array(NR), rodLen = new Float32Array(NR);
  for (let i = 0; i < NR; i++) { rodDir[i] = V3(0, 1, 0); rodTip[i] = V3(0, 0, 0); }
  const W_ROD = 0.075;
  const updRods = t => {
    const A = swayA(t), gust = t >= T0(14) && t < T0(15) ? 1.0 : 0.6;
    for (let i = 0; i < NR; i++) {
      const rd = rods[i], g = growK(rd, t), L = rd.L * g;
      const w = A * Math.sin(t * 2.3 * gust + 2.3 - rd.pos.x * 0.32 - rd.pos.z * 0.22 + rd.ph * 0.35);
      _d.copy(rd.dir).addScaledVector(WIND, w).normalize();
      rodDir[i].copy(_d); rodLen[i] = L;
      _q.setFromUnitVectors(_up, _d); _s.set(W_ROD, Math.max(0.001, L), W_ROD);
      rodIM.setMatrixAt(i, _m.compose(rd.pos, _q, _s));
      _tp.copy(rd.pos).addScaledVector(_d, L); rodTip[i].copy(_tp);
      _s.set(g > 0.01 ? 1 : 0.001, g > 0.01 ? 1 : 0.001, g > 0.01 ? 1 : 0.001);
      tipIM.setMatrixAt(i, _m.compose(_tp, _q, _s));
    }
    rodIM.instanceMatrix.needsUpdate = true; tipIM.instanceMatrix.needsUpdate = true;
  };
  const NIGHT0 = T0(12), NIGHT1 = T0(14);
  const nightK = t => (t >= NIGHT0 && t < NIGHT1) ? prog(t, NIGHT0 + 0.2, 1.3) : 0;
  const LIGHTS_ON = () => at(/switch/i, 13, 1.3);
  const lightK = (rd, t) => (t >= NIGHT0 && t < NIGHT1) ? prog(t, LIGHTS_ON() - 0.1 + rd.del * 0.6 + (rd.pos.y - 3) * 0.04, 0.25) : 0;
  const seedK = (rd, t) => prog(t, T0(7) + 0.5 + rd.del * 2.0, 0.35, ease.out);
  // interior light level (with cloud sweep in S11)
  const roomL = (rd, t) => {
    if (t < T0(9)) return 1;
    if (t < T0(10)) return 1 - 0.8 * prog(t, T0(9) + 0.3, 0.8);
    if (t >= T0(11) && t < T0(12)) { const cx = lerp(-16, 16, prog(t, T0(11) + 0.1, T1(11) - T0(11) - 0.2, ease.linear)); const x = rd ? rd.pos.x : 0; return 1 - 0.7 * Math.exp(-Math.pow((x - cx) / 4.5, 2)); }
    return 1;
  };
  const _c = new THREE.Color();
  const updTips = t => {
    const tArr = tipIM.instanceColor.array, nk = nightK(t);
    for (let i = 0; i < NR; i++) {
      const rd = rods[i];
      _c.copy(CLEAR).lerp(SEEDC[rd.seed], seedK(rd, t));
      if (nk > 0) { _c.multiplyScalar(1 - 0.6 * nk); _c.lerp(GLOW, lightK(rd, t)); }
      tArr[i * 3] = _c.r; tArr[i * 3 + 1] = _c.g; tArr[i * 3 + 2] = _c.b;
    }
    tipIM.instanceColor.needsUpdate = true;
  };
  const updInner = t => {
    const a = innerIM.instanceColor.array;
    for (let i = 0; i < NR; i++) { const rd = rods[i], L = roomL(rd, t); _c.copy(SEEDC[rd.seed]).lerp(WARM, 0.6).multiplyScalar(L); a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    innerIM.instanceColor.needsUpdate = true;
  };

  // interior room: shell + floor + visitors (only shown during interior shots)
  const room = new THREE.Group(); box.add(room);
  const shellMat = new THREE.MeshBasicMaterial({ color: 0x3a2f27, side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(BX * 2 - 0.1, BY * 2 - 0.1, BZ * 2 - 0.1), shellMat); shell.position.y = BC; room.add(shell);
  const floorMat = new THREE.MeshBasicMaterial({ color: 0x6b5847 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(BX * 2 - 0.2, BZ * 2 - 0.2), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = BC - BY + 0.08; room.add(floor);
  const visitors = []; const rv = rng(31);
  for (let k = 0; k < 11; k++) visitors.push({ p: kit.person(room, [0, BC - BY + 0.08, 0], 1), x0: -6 + rv() * 12, z0: -3.6 + rv() * 7.2, v: 0.25 + rv() * 0.3, ph: rv() * 6 });
  const inRoom = t => (t >= T0(8) && t < T0(10)) || (t >= T0(11) && t < T0(12));

  // daylight pulses travelling down rods (S10)
  const pulseRods = []; for (let i = 0; i < NR && pulseRods.length < 1400; i++) if (rods[i].face === 'z+' || rods[i].face === 'x+' || rods[i].face === 'y+') pulseRods.push(i);
  const pulseIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 1.6, 0.24), new THREE.MeshBasicMaterial({ color: 0xfff09a }), pulseRods.length); box.add(pulseIM);
  const pulseOn = t => t >= T0(10) && t < T0(11);
  const updPulses = t => {
    pulseRods.forEach((ri, k) => {
      const f = ((t - T0(10)) * 0.75 + rods[ri].ph / 6.28) % 1;
      _tp.copy(rods[ri].pos).addScaledVector(rodDir[ri], rodLen[ri] * (1 - f));
      _q.setFromUnitVectors(_up, rodDir[ri]); _s.set(1, 1, 1);
      pulseIM.setMatrixAt(k, _m.compose(_tp, _q, _s));
    });
    pulseIM.instanceMatrix.needsUpdate = true;
  };

  // sun "rays" hitting the box during S10: a soft glowing sun disc low in the sky
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c2, fog: false })); sunDisc.position.set(120, 140, 160); scene.add(sunDisc);

  // S5: one rod highlighted in orange, growing to its full 7.5 m (drawn on top, like a dimension line)
  const RM = rods.filter(rd => rd.face === 'z+' && rd.pos.x > 5 && rd.pos.x < 6.5 && Math.abs(rd.pos.y - BC) < 1.2)[0] || rods[0];
  const measure = new THREE.Mesh(rodGeo, new THREE.MeshBasicMaterial({ color: 0xff6b3d, depthTest: false })); measure.renderOrder = 9; box.add(measure); measure.visible = false;
  on(t => {
    measure.visible = t >= T0(5) + 0.2 && t < T0(6);
    if (!measure.visible) return;
    const i = rods.indexOf(RM), k = prog(t, T0(5) + 0.2, 1.3, ease.out);
    measure.position.copy(RM.pos); measure.quaternion.setFromUnitVectors(_up, rodDir[i]); measure.scale.set(0.16, Math.max(0.01, RM.L * k), 0.16);
  });
  // fill light on Gus for the golden finale
  const fill = new THREE.DirectionalLight(0xfff1dc, 0); scene.add(fill, fill.target);
  on(t => { fill.intensity = t >= T0(19) ? 1.3 : 0; if (fill.intensity) { fill.position.copy(GUS19).add(V3(Math.sin(0.42) * 10, 5, Math.cos(0.42) * 10)); fill.target.position.copy(GUS19); } });

  // ---------------- night ----------------
  const dome = skyDome(scene);
  const stars = []; const rs = rng(5);
  for (let k = 0; k < 160; k++) { const a = rs() * 6.28, e = 0.25 + rs() * 1.1; stars.push([1.6 + rs() * 2.5, Math.cos(a) * Math.cos(e) * 1200, Math.sin(e) * 1200, Math.sin(a) * Math.cos(e) * 1200]); }
  const starIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true }), stars.length);
  stars.forEach(([s, x, y, z], i) => starIM.setMatrixAt(i, new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion(), V3(s, s, s)))); scene.add(starIM);

  // ---------------- paper landscape ----------------
  const paper = paperSheet(kit, scene);

  // ---------------- give-away: loose rods flying to people ----------------
  const flyers = []; const rf = rng(88);
  for (let k = 0; k < 26; k++) {
    const g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(rodGeo, rodMat); m.scale.set(W_ROD * 3, ROD_L * 0.9, W_ROD * 3); m.position.y = -ROD_L * 0.45; g.add(m);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: SEEDC[k % 6] })); tip.position.y = ROD_L * 0.45; g.add(tip);
    const src = rods[Math.floor(rf() * NR)], mill = millers[k % NM];
    flyers.push({ g, src, dst: V3(mill.x, 2.2, mill.z), t0: T0(17) + 0.3 + k * 0.09, spin: (rf() - 0.5) * 2 });
  }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const GS = 1.1;
  const TOPY = BC + BY + ROD_L * 0.93;                  // fur surface on the roof
  const GUS15 = V3(0.5, BC + BY + ROD_L * 1.05 + 0.15, 1.0);
  const heroTip = new THREE.Group(); scene.add(heroTip);
  { const m = new THREE.Mesh(rodGeo, rodMat); m.scale.set(0.11, 1, 0.11); heroTip.add(m); const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xb07a3a })); s.name = 'seed'; heroTip.add(s); }
  heroTip.visible = false;
  const GUS19 = V3(5.0, 0, 19.4);   // on the smoothed paper strip
  GUS19.y = paperHeight(GUS19.x, GUS19.z) + 0.12;
  const bubPlastic = kit.bubble(scene, 'Plastic?!', [0, 0, 0], 1); bubPlastic.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bubNext.visible = false;

  const FCAM = V3(GUS19.x + Math.sin(0.42) * 10, 0, GUS19.z + Math.cos(0.42) * 10);
  const clearOfFinale = (x, z) => {            // people between the finale camera and Gus (or right next to him) step aside
    const ax = GUS19.x, az = GUS19.z, bx = FCAM.x - ax, bz = FCAM.z - az, L2 = bx * bx + bz * bz;
    const k = clamp(((x - ax) * bx + (z - az) * bz) / L2, -0.25, 1.2), dx = x - (ax + bx * k), dz = z - (az + bz * k);
    return Math.hypot(dx, dz) < 2.4 + 1.6 * k;
  };
  // ---------------- HUD labels ----------------
  const huds = [];
  const H = (text, t0, t1, ny, frac = 0.085, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; huds.push({ s, t0, t1, nx: 0, ny, frac }); return s; };
  const TOP = 0.64, BOT = -0.62, RED = { color: '#ff4a2e', stroke: '#ffffff' };
  H('60,000 RODS', at(/sixty/i, 4, 0.8), T1(4) + 0.1, TOP, 0.09);
  H('7.5 m EACH', at(/seven/i, 5, 0.8), T1(5) + 0.1, TOP, 0.09);
  H('NO SEEDS?', at(/seeds/i, 6, 1.2), T1(6) + 0.1, TOP, 0.085, RED);
  H('SEEDS IN EVERY TIP', at(/seeds/i, 7, 1.0), T1(7) + 0.1, TOP, 0.075);
  H('250,000 SEEDS', at(/quarter/i, 8, 0.6), T1(8) + 0.1, TOP, 0.09);
  H('PITCH DARK?', at(/pitch/i, 9, 1.8), T1(9) + 0.1, TOP, 0.085, RED);
  H('DAYLIGHT IN', at(/daylight/i, 10, 2.0), T1(10) + 0.1, TOP, 0.085);
  H('NO LAMPS', at(/glows/i, 10, 3.6), T1(10) + 0.1, BOT, 0.075);
  H('GLOWS AT NIGHT', at(/lights/i, 13, 0.6), T1(13) + 0.1, TOP, 0.08);
  H('IT SWAYS', at(/sways/i, 14, 2.4), T1(14) + 0.1, TOP, 0.09);
  const pk = at(/pecks/i, 15, 1.8);
  H('TINK!', pk + 0.15, pk + 1.6, TOP, 0.085, RED);
  H('GIFT WRAP', at(/wrapping/i, 16, 2.4), T1(16) + 0.1, TOP, 0.085);
  H('GIVEN AWAY', at(/given/i, 17, 1.4), T1(17) + 0.1, TOP, 0.085);
  H('SEED CATHEDRAL', T0(18) + 0.5, T0(19), 0.76, 0.085);
  H('Shanghai', T0(18) + 1.0, T0(19), 0.5, 0.06);

  // ---------------- timeline ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  on(t => {
    // light / sky
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const nk = nightK(t);
    dome.material.opacity = nk; dome.visible = nk > 0.001; starIM.visible = nk > 0.3; starIM.material.opacity = clamp((nk - 0.3) / 0.7);
    if (t < T0(18) - 0.3) {
      hemi.intensity = lerp(1.5, 0.35, nk); sun.intensity = lerp(2.6, 0.15, nk);
      scene.fog.color.copy(DAY_FOG).lerp(NIGHT_FOG, nk);
    } else sun.intensity = 2.6;
    sunDisc.visible = t >= T0(10) && t < T0(11);
    const lit = t >= NIGHT0 && t < NIGHT1 ? prog(t, LIGHTS_ON(), 1.0) : 0;
    rodMat.emissive.set(lit > 0 ? 0xffd58a : 0xcfe6ef); rodMat.emissiveIntensity = lit > 0 ? lerp(0.05, 0.75, lit) : lerp(0.18, 0.04, nk);

    // naive box: rise (S1), shrink into the small box (S3)
    const rise = prog(t, T0(1) + 0.2, 1.8, ease.out), shrink = prog(t, T0(3) + 0.3, 1.8, ease.inOut);
    naive.visible = t >= T0(1) && shrink < 0.999;
    naive.scale.set(lerp(1, BX * 2 / 30, shrink), Math.max(0.02, rise) * lerp(1, BY * 2 / 24, shrink), lerp(1, BZ * 2 / 24, shrink));
    naive.position.y = lerp(0, BC - BY, shrink);
    box.visible = t >= T0(3) && shrink >= 0.999 || t >= T0(4);

    // rods
    if (box.visible) { updRods(t); updTips(t); }
    rodIM.count = t >= T0(17) && t < T0(18) ? Math.round(NR * (1 - 0.8 * prog(t, T0(17) + 0.2, 2.6, ease.inOut))) : NR;
    tipIM.count = rodIM.count;
    const ir = inRoom(t); room.visible = ir; innerIM.visible = ir;
    if (ir) {
      updInner(t);
      const L = roomL(null, t);
      shellMat.color.setRGB(0.23 * L, 0.18 * L, 0.15 * L); floorMat.color.setRGB(0.42 * L, 0.34 * L, 0.27 * L);
      visitors.forEach((v, k) => { const a = v.ph + t * v.v; v.p.position.set(clamp(v.x0 + Math.sin(a) * 2.2, -6.6, 6.6), BC - BY + 0.08 + Math.abs(Math.sin(t * 5 + k)) * 0.04, clamp(v.z0 + Math.cos(a * 0.7) * 1.2, -4.2, 4.2)); });
    }
    pulseIM.visible = pulseOn(t); if (pulseIM.visible) updPulses(t);

    // paper landscape: hidden until S16, then the flaps fall open
    paper.visible = t >= T0(16);
    if (paper.visible) paper.userData.open(prog(t, T0(16) + 0.2, 3.0, ease.inOut));
    const paperOpen = t >= T0(16) + 3.2;

    // crowd
    let ci = 0;
    walkers.forEach((w, k) => { const x = -440 + (((w.x0 + w.v * t) % 880) + 880) % 880; crowd.set(ci++, x, Math.abs(Math.sin(t * 6 + w.ph)) * 0.07, w.z); });
    millers.forEach((m, k) => {
      if (t >= T0(16) && !paperOpen) { crowd.hide(ci++); return; }
      const x = m.x + Math.sin(t * m.sp + m.ph) * m.ax, z = m.z + Math.cos(t * m.sp * 0.8 + m.ph) * 1.2;
      if (t >= T0(19) - 0.05 && clearOfFinale(x, z)) { crowd.hide(ci++); return; }
      const y = t >= T0(16) ? paperHeight(x, z) : 0;
      crowd.set(ci++, x, y + Math.abs(Math.sin(t * 5 + m.ph)) * 0.05, z);
    });
    sitters.forEach(s => { if (t >= T0(19) - 0.05 && clearOfFinale(s.x, s.z)) { crowd.hide(ci++); return; } if (paperOpen) crowd.set(ci++, s.x, paperHeight(s.x, s.z) - 0.35, s.z, 0.85); else crowd.hide(ci++); });
    crowd.done();

    // give-away flyers
    flyers.forEach(f => {
      const k = prog(t, f.t0, 1.6, ease.inOut); f.g.visible = t >= T0(17) && t < T0(18) && t >= f.t0;
      if (!f.g.visible) return;
      const a = f.src.pos.clone().addScaledVector(f.src.dir, ROD_L * 0.5);
      const p = a.clone().lerp(f.dst, k); p.y += Math.sin(k * Math.PI) * 9;
      f.g.position.copy(p); f.g.quaternion.setFromUnitVectors(_up, f.src.dir.clone().lerp(V3(0.3, 1, 0.2).normalize(), k).normalize());
      f.g.rotateY(f.spin * k * 3); f.g.scale.setScalar(lerp(1, 0.55, k));
    });

    // Gus
    gus.visible = false; heroTip.visible = false; bubPlastic.visible = false;
    if (t >= T0(15) && t < T0(16)) {
      gus.visible = true; heroTip.visible = true;
      const land = prog(t, T0(15), 1.1, ease.out);
      gus.position.set(GUS15.x + lerp(-9, 0, land), GUS15.y + lerp(6, 0, land), GUS15.z + lerp(4, 0, land));
      gus.rotation.set(0, 0, 0); gus.userData.flap(t, land < 0.97);
      // three pecks
      let pz = 0; for (let q = 0; q < 3; q++) { const d = t - (pk + q * 0.42); if (d > 0 && d < 0.36) pz = Math.max(pz, Math.sin(d / 0.36 * Math.PI)); }
      gus.rotation.z = -0.55 * pz;
      const after = t - (pk + 0.9);
      if (after > 0) { gus.rotation.z = Math.sin(after * 9) * 0.12 * Math.exp(-after * 1.5); gus.position.y += Math.abs(Math.sin(after * 6)) * 0.12 * Math.exp(-after); }
      // hero rod: stands just in front of his beak, wobbles after each peck
      const base = V3(GUS15.x + 1.25 * GS, BC + BY, GUS15.z); heroTip.position.copy(base);
      const wob = (t > pk ? Math.sin((t - pk) * 22) * 0.05 * Math.exp(-(t - pk) * 1.2) : 0);
      heroTip.rotation.set(0, 0, wob);
      const hl = GUS15.y + 1.0 * GS - base.y; heroTip.children[0].scale.y = hl; heroTip.children[1].position.y = hl;
      bubPlastic.visible = t >= at(/sealed/i, 15, 3.0);
    }
    if (t >= T0(19)) {
      gus.visible = true;
      const tt = t - T0(19);
      gus.position.copy(GUS19); gus.position.y += Math.abs(Math.sin(tt * 4.5)) * 0.05;
      gus.rotation.set(0, gus19Ry + Math.sin(tt * 1.8) * 0.12, Math.sin(tt * 6.3) * 0.05);
      gus.userData.flap(t, false);
      gus.children.forEach(ch => { if (ch.isGroup && ch.userData.side) ch.rotation.x = ch.userData.side * (0.15 + 0.25 * Math.max(0, Math.sin(tt * 4))); });
    }
    bubNext.visible = t >= T0(19) + 0.5;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const RF = rods.find(rd => rd.face === 'z+' && Math.abs(rd.pos.x - 2) < 0.4 && Math.abs(rd.pos.y - BC) < 0.6) || rods[0];
  // finale geometry (Gus side / front three-quarter, low third of the frame)
  const F_A0 = 0.55, F_A1 = 0.3, F_D0 = 10.0, F_D1 = 8.4;
  const gus19Ry = (() => { const a = (F_A0 + F_A1) / 2, cx = Math.sin(a), cz = Math.cos(a); const phi = Math.atan2(cz, cx) - 0.95; return Math.atan2(-Math.sin(phi), Math.cos(phi)); })();
  const gusCam = (C, d, a, ndcY, hc, paperClear = false) => {
    if (paperClear) hc = Math.max(hc, paperHeight(C.x + Math.sin(a) * d, C.z + Math.cos(a) * d) + 0.9 - C.y);
    const alpha = Math.atan(-ndcY * Math.tan(THREE.MathUtils.degToRad(25)));
    const pos = V3(C.x + Math.sin(a) * d, C.y + hc, C.z + Math.cos(a) * d);
    const look = V3(C.x, pos.y + d * Math.tan(alpha - Math.atan(hc / d)), C.z);
    return { pos: pos.toArray(), look: look.toArray() };
  };
  // S0 hook: rush along the expo boulevard past screens, crowds and shuttles, to the empty plot
  dir.follow(0, (t, u) => {
    const e = 0.62 * u + 0.38 * ease.out(u), x = lerp(-330, -34, e), k = ease.in(u);
    return { pos: [x, 2.7 + 5.5 * k, 33 - 4 * k], look: [lerp(x + 40, 0, k), lerp(3.5, 7, k), lerp(22, 0, k)] };
  })
    // S1 the big loud screen box rises
    .add({ t0: T0(1), from: { pos: [36, 5, 56], look: [0, 10, 0] }, to: { pos: [27, 14, 46], look: [0, 13, 0] }, push: 0.05, drift: 0.25 })
    // S2 pull out: a whole boulevard of screen boxes, ours lost among them
    .follow(T0(2), (t, u) => ({ pos: [lerp(22, 34, u), lerp(16, 112, ease.out(u)), lerp(58, 160, ease.in(u))], look: [0, lerp(10, 6, u), lerp(0, -20, u)] }))
    // S3 the twist: box shrinks, fuzz sprouts
    .add({ t0: T0(3), orbit: { center: [0, 9, 0], radius: 46, radius2: 34, height: 6, height2: 8, a0: 0.55, a1: 0.05, lookY: 0 }, push: 0 })
    // S4 rods shoot out
    .add({ t0: T0(4), orbit: { center: [0, 9, 0], radius: 38, radius2: 32, height: 4, height2: 13, a0: 0.0, a1: -0.75, lookY: 0 }, push: 0 })
    // S5 ride out along one rod, then the dandelion
    .follow(T0(5), (t, u) => { const e = ease.inOut(u); return { pos: [lerp(17, 27, e), lerp(7, 12, e), lerp(19, 33, e)], look: [lerp(-1, 0, e), lerp(8.5, 9, e), lerp(9, 2, e)] }; })
    // S6-S7 close on the front tips: empty, then seeds
    .follow(T0(6), (t, u) => ({ pos: [lerp(-6, 3.5, u), 11.6 + 0.6 * u, 16.4 - 0.6 * u], look: [lerp(-3.5, 5.5, u), 10.2, 11.8] }))
    // S8-S9 inside: glowing seed tips, visitors; then the lights fade
    .follow(T0(8), (t, u) => ({ pos: [lerp(-5.6, -1.6, u), 4.7 + 0.3 * u, lerp(3.6, 2.6, u)], look: [lerp(3, 6, u), lerp(6.4, 6.2, u), lerp(-3, -2, u)] }))
    // S10 outside: daylight pulses run down the rods
    .follow(T0(10), (t, u) => ({ pos: [lerp(22, 15, u), lerp(9, 12, u), lerp(24, 22, u)], look: [lerp(2, -1, u), 9, 2] }))
    // S11 inside looking up: a cloud's shadow sweeps the ceiling
    .follow(T0(11), (t, u) => ({ pos: [lerp(-4.5, 1.5, u), 4.8 + 0.4 * u, 2.6], look: [lerp(-1, 3, u), 13, -2] }))
    // S12-S13 night falls, then the lights in the rods switch on
    .add({ t0: T0(12), orbit: { center: [0, 9, 0], radius: 54, radius2: 42, height: 5, height2: 12, a0: 0.8, a1: -0.15, lookY: 3 }, push: 0 })
    // S14 along the swaying fur on the east face
    .follow(T0(14), (t, u) => ({ pos: [17.2, lerp(5, 10, u), lerp(12, -9, u)], look: [8, lerp(8, 10, u), lerp(5, -14, u)] }))
    // S15 Gus on the roof, pecking a seed tip (Gus in the lower third)
    .follow(T0(15), (t, u) => { const C = GUS15.clone().add(V3(0.2, 0.75 * GS, 0)); return gusCam(C, lerp(7.0, 5.8, u), lerp(0.3, 0.08, u), -0.42, 1.3); })
    // S16 aerial: the paper flaps fall open
    .add({ t0: T0(16), orbit: { center: [0, 4, 0], radius: 70, radius2: 58, height: 46, height2: 30, a0: 0.35, a1: -0.35, lookY: 0 }, push: 0 })
    // S17 rods fly off to the crowd
    .add({ t0: T0(17), from: { pos: [12, 4, 46], look: [0, 10, 0] }, to: { pos: [5, 6.5, 37], look: [0, 11, 2] }, push: 0, drift: 0.2 })
    // S18 golden-hour hero orbit + title
    .add({ t0: T0(18), orbit: { center: [0, 10, 0], radius: 60, radius2: 46, height: 6, height2: 14, a0: -0.6, a1: 0.35, lookY: 1 }, push: 0 })
    // S19 finale: push in on Gus on the paper folds, rods swaying behind
    .follow(T0(19), (t, u) => { const C = GUS19.clone().add(V3(0, 0.72 * GS, 0)); return gusCam(C, lerp(F_D0, F_D1, ease.cruise(u)), lerp(F_A0, F_A1, ease.cruise(u)), -0.46, 0.3, true); }, { noPunch: true });
  dir.punch([T0(2), at(/sixty/i, 4), at(/seven/i, 5), at(/quarter/i, 8), at(/lamps/i, 10), at(/glows/i, 13), pk, T0(16) + 0.4, T0(18) + 0.5].map(t => ({ t, amount: 6 })));

  // overlays follow the camera: run after the Director has placed it
  const base = dir.apply.bind(dir), _v = V3(0, 0, 0);
  const besideHead = (b, t0, t) => {
    const head = gus.localToWorld(V3(0.75, 1.25, 0)); _v.copy(head).project(camera);
    const dist = head.distanceTo(camera.position) * 0.9, frac = 0.075 * Math.max(0.001, prog(t, t0, 0.4, ease.back));
    hud(camera, b, clamp(_v.x + 0.08, -0.85, 0.55), Math.min(_v.y - 0.02, -0.19 - 2 * 0.075), frac, dist);
  };
  dir.apply = t => {
    const i = base(t); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
    huds.forEach(h => { h.s.visible = t >= h.t0 && t < h.t1; if (h.s.visible) hud(camera, h.s, h.nx, h.ny, h.frac * Math.max(0.001, prog(t, h.t0, 0.35, ease.back)), 30); });
    if (bubPlastic.visible) besideHead(bubPlastic, at(/sealed/i, 15, 3.0), t);
    if (bubNext.visible) besideHead(bubNext, T0(19) + 0.5, t);
    return i;
  };

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(h => sfx.push({ t: h.t0, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.6, type: 'thud' }, { t: T0(3) + 2.1, type: 'thud' }, { t: LIGHTS_ON(), type: 'ding' }, { t: T0(16) + 3.1, type: 'thud' }, { t: at(/sealed/i, 15, 3.0), type: 'pop' }, { t: T0(19) + 0.5, type: 'pop' });
  for (let q = 0; q < 3; q++) sfx.push({ t: pk + q * 0.42 + 0.15, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // clear-view check (kit.isClear) on solid, non-instanced meshes — logged, not fatal
  const upd = t => updaters.forEach(f => f(t));
  const solid = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== dome && o !== paper && !(o.geometry && o.geometry.type === 'PlaneGeometry') && o.material && o.material.side !== THREE.BackSide) solid.push(o); });
  const visible = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const blocked = [], f = V3(0, 0, 0);
  for (let t = 0; t < DUR; t += 0.5) {
    upd(t); dir.apply(t); scene.updateMatrixWorld(true); camera.getWorldDirection(f);
    if (inRoom(t)) continue;
    const c = camera.position, to = c.clone().addScaledVector(f, 5);
    if (!kit.isClear(solid.filter(visible), c.toArray(), to.toArray(), 0)) blocked.push(t.toFixed(1));
  }
  console.error(`seed-cathedral: ${NR} rods (real ~60,000), ${tiles.length + naiveTiles.length} screen tiles; view blocked within 5 m at: ${blocked.join(',') || 'none'}`);
  return { director: dir, update: upd, sfx };
}

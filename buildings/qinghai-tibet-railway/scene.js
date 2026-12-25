// Qinghai-Tibet Railway (permafrost engineering) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// The line runs along +x. Zones: hook/Tanggula (x<-300), cutaway demo (|x|<40, trench at z 10..70), crushed rock (120..180),
// ducts + sunshades (225..295), bridge (400..900), tunnel mountain (x>1150).
import { withFollow, bandGuard, hud, instBoxes, embankGeo, railCar, antelope } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, a = 0) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.add(camera);
  renderer.localClippingEnabled = true;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const win = (t, a, b) => t >= a && t < b;
  const tmp = new THREE.Object3D();

  // ---------------- constants ----------------
  const EH = 6, TW = 7, BW = 19, RY = EH + 0.48;          // embankment height, top/bottom width, rail top
  const PX = 40, PZ0 = 10, PZ1 = 70, PD = -16;            // trench (cutaway) extents
  const ACT = 2.5;                                        // active layer depth
  const PIPE_Z = 8.8, PIPE_TOP = 4.0, PIPE_BOT = -3.5;    // thermosyphon rows
  const BR0 = 400, BR1 = 900, TUN = 1150;                 // bridge, tunnel portal
  const TANG = -800;                                      // Tanggula summit marker
  const GROUND = 0xb1a874, EMB = 0x9d958a, BALLAST = 0x77726b;

  // ---------------- ground (with a cutaway trench in front of the demo section) ----------------
  const gmat = kit.mat(GROUND);
  const gp = (x0, x1, z0, z1, y = 0, m = gmat) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; scene.add(p); return p; };
  gp(-2200, 2200, -2200, PZ0); gp(-2200, 2200, PZ1, 2200); gp(-2200, -PX, PZ0, PZ1); gp(PX, 2200, PZ0, PZ1);
  gp(-PX, PX, PZ0, PZ1, PD, kit.mat(0x7d6c52));
  // soil block behind the cut face: active layer + permafrost (x-ray materials)
  const actMat = kit.mat(0x8a6a48, { unique: true, transparent: true });
  const permMat = kit.mat(0x9fcbe6, { unique: true, transparent: true });
  const actBox = kit.box(scene, [2 * PX, 1, 40], 0, [0, -ACT, PZ0 - 20], { material: actMat }); actBox.scale.y = ACT; actBox.position.y = -ACT;
  const permBox = kit.box(scene, [2 * PX, -PD - ACT - 0.02, 40], 0, [0, PD, PZ0 - 20], { material: permMat });
  const lensM = kit.mat(0xeef7ff, { unique: true, transparent: true });
  const r0 = rng(4);
  const lenses = []; for (let k = 0; k < 110; k++) lenses.push(kit.box(scene, [1 + r0() * 4, 0.22, 0.08], 0, [-38 + r0() * 76, -3 - r0() * 12.5, PZ0 + 0.05], { material: lensM }));
  const pebM = kit.mat(0x5e4a36), pebs = []; for (let k = 0; k < 90; k++) pebs.push({ p: [-38 + r0() * 76, -0.3 - r0() * 2, PZ0 + 0.05], s: [0.3 + r0() * 0.6, 0.25 + r0() * 0.4, 0.1], r: 0 });
  const pebI = instBoxes(scene, pebM, pebs, false);
  // trench walls (same layers)
  for (const [x0, x1, z0, z1] of [[-PX - 20, -PX, PZ0, PZ1], [PX, PX + 20, PZ0, PZ1], [-PX, PX, PZ1, PZ1 + 20]]) {
    kit.box(scene, [x1 - x0, ACT, z1 - z0], 0x7f6244, [(x0 + x1) / 2, -ACT, (z0 + z1) / 2]);
    kit.box(scene, [x1 - x0, -PD - ACT, z1 - z0], 0x8fbcd8, [(x0 + x1) / 2, PD, (z0 + z1) / 2]);
  }
  kit.box(scene, [2 * PX + 1, 0.5, 0.5], 0xf2c14e, [0, -0.1, PZ0 + 0.2]);   // trench lip marker

  // ---------------- scenery: mountains, ponds, tufts, road ----------------
  const rM = rng(21);
  const rockM = kit.mat(0x8d8478), snowM = kit.mat(0xf7f9fb);
  for (let n = 0; n < 46; n++) {
    const x = -1500 + rM() * 3200, side = rM() < 0.5 ? -1 : 1, z = side * (260 + rM() * 520);
    if (x > 1050 && Math.abs(z) < 420) continue;
    const r = 70 + rM() * 120, h = 60 + rM() * 120, seg = 5 + Math.floor(rM() * 3);
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), rockM); c.position.set(x, h / 2 - 2, z); c.rotation.y = rM() * 6; c.castShadow = c.receiveShadow = true; scene.add(c);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, seg), snowM); cap.position.set(x, h - 2 - h * 0.18 + 0.2, z); cap.rotation.y = c.rotation.y; scene.add(cap);
  }
  // ponds (thermokarst) and snow patches
  const pondM = kit.mat(0x6a9fbd, { roughness: 0.3 });
  for (let n = 0; n < 60; n++) {
    const x = -1200 + rM() * 2400, z = (rM() < 0.5 ? -1 : 1) * (16 + rM() * 200);
    if (Math.abs(x) < PX + 25 && z > 0 && z < PZ1 + 25) continue;
    const big = x > BR0 && x < BR1 && Math.abs(z) < 60;
    const p = new THREE.Mesh(new THREE.CircleGeometry(big ? 6 + rM() * 8 : 3 + rM() * 6, 7), rM() < 0.6 || big ? pondM : snowM);
    p.rotation.x = -Math.PI / 2; p.position.set(x, 0.04, z); p.scale.y = 0.6 + rM() * 0.6; scene.add(p);
  }
  for (let n = 0; n < 26; n++) { const x = BR0 + 20 + rM() * 470, z = -30 + rM() * 60; if (Math.abs(x - 604) < 16) continue; const p = new THREE.Mesh(new THREE.CircleGeometry(4 + rM() * 6, 7), pondM); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.05, z); scene.add(p); }
  // tufts and stones near the line (parallax detail)
  const tufts = [], stones = [];
  for (let n = 0; n < 4200; n++) {
    const x = -1150 + rM() * 2300, z = (rM() < 0.5 ? -1 : 1) * (10.5 + Math.pow(rM(), 1.6) * 90);
    if (Math.abs(x) < PX + 2 && z > PZ0 - 1 && z < PZ1 + 1) continue;
    if (x > TUN - 5) continue;
    if (rM() < 0.65) tufts.push({ p: [x, 0.25, z], s: [0.6 + rM() * 0.8, 0.5 + rM() * 0.5, 0.6 + rM() * 0.8], r: rM() * 3 });
    else stones.push({ p: [x, 0.2, z], s: [0.5 + rM(), 0.4 + rM() * 0.4, 0.5 + rM()], r: rM() * 3 });
  }
  instBoxes(scene, kit.mat(0x8f9a5c), tufts, false);
  instBoxes(scene, kit.mat(0x9b9388), stones, true);
  // highway alongside with trucks
  kit.box(scene, [2600, 0.12, 9], 0x55585c, [0, 0, -62]);
  kit.box(scene, [2600, 0.13, 0.3], 0xf2f2f2, [0, 0, -62]);
  const traffic = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g); const truck = n % 3 !== 2;
    if (truck) { kit.box(g, [7, 3, 2.5], [0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0xf2c14e][n % 4], [-1.5, 0.6, 0]); kit.box(g, [2.4, 2.4, 2.4], 0xf4f1ea, [3.4, 0.6, 0]); kit.box(g, [9.5, 0.6, 2.2], 0x333333, [0, 0, 0]); }
    else kit.car(g, [0, 0, 0], style.PALETTE.cars[n % 7], 0);
    traffic.push({ g, dir: n % 2 ? 1 : -1, x0: n * 190, v: 14 + (n % 4) * 3 });
  }
  on(t => traffic.forEach(c => { const x = -1100 + (((c.x0 + c.dir * c.v * t) % 2200) + 2200) % 2200; c.g.position.set(x, 0.1, -62 + c.dir * 2.2); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }));
  // communication poles
  const poles = []; for (let x = -1140; x < TUN - 10; x += 40) { if (x > BR0 - 5 && x < BR1 + 5) continue; poles.push({ p: [x, 4, -14], s: [0.35, 8, 0.35] }, { p: [x, 7.6, -14], s: [0.25, 0.25, 2.2] }); }
  instBoxes(scene, kit.mat(0x7a6a58), poles, true);

  // ---------------- the line: embankments, ballast, sleepers, rails ----------------
  const embM = kit.mat(EMB);
  const embank = (x0, x1, m = embM) => { const e = new THREE.Mesh(embankGeo(x0, x1, TW, BW, EH), m); e.castShadow = e.receiveShadow = true; scene.add(e); return e; };
  for (const [a, b] of [[-1150, -PX], [PX, 120], [180, BR0], [BR1, TUN]]) embank(a, b);
  const rockCore = embank(120, 180, kit.mat(0x7f776d)); rockCore.scale.set(1, 0.94, 0.9); rockCore.position.set(0, 0, 0);
  const railM = kit.mat(0x5d6166, { metalness: 0.5, roughness: 0.4 }), sleepM = kit.mat(0x6b5a48);
  const tracks = (x0, x1, parent = scene, yBase = EH) => {
    kit.box(parent, [x1 - x0, 0.25, 4.2], BALLAST, [(x0 + x1) / 2, yBase, 0]);
    const sl = []; for (let x = x0 + 0.6; x < x1; x += 1.3) sl.push({ p: [x, yBase + 0.2, 0], s: [0.28, 0.2, 2.6] });
    instBoxes(parent, sleepM, sl, false);
    for (const z of [0.72, -0.72]) kit.box(parent, [x1 - x0, 0.18, 0.14], 0, [(x0 + x1) / 2, yBase + 0.3, z], { material: railM });
  };
  for (const [a, b] of [[-1150, -PX], [PX, BR0], [BR1, TUN + 2]]) tracks(a, b);

  // demo section: 10 segments that rise, sag and buckle
  const demo = [];
  for (let k = 0; k < 10; k++) {
    const x0 = -PX + k * 8, g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(embankGeo(-4, 4, TW, BW, EH), embM); body.castShadow = body.receiveShadow = true; g.add(body);
    const top = new THREE.Group(); g.add(top); tracks(-4, 4, top, EH);
    g.position.set(x0 + 4, 0, 0);
    demo.push({ g, body, top, x: x0 + 4 });
  }
  // workers on the demo shoulder (context)
  const workers = []; for (let n = 0; n < 6; n++) workers.push(kit.person(scene, [-30 + n * 11, EH + 0.25, 2.8 * (n % 2 ? 1 : -1)], 1));
  const helmetM = kit.mat(0xff7a1a); workers.forEach(w => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), helmetM); h.position.y = 1.6; w.add(h); });

  // ---------------- thermosyphons ----------------
  const pipeM = kit.mat(0xc9ced3, { metalness: 0.6, roughness: 0.35 }), finM = kit.mat(0xa7afb7, { metalness: 0.5, roughness: 0.4 });
  const pipeGeo = new THREE.CylinderGeometry(0.14, 0.14, PIPE_TOP - PIPE_BOT, 8); pipeGeo.translate(0, (PIPE_TOP + PIPE_BOT) / 2, 0);
  const finGeo = new THREE.BoxGeometry(0.55, 0.06, 0.55);
  const mainPipes = [];
  for (let x = -1145; x < TUN - 4; x += 5) {
    if (Math.abs(x) < PX + 3 || (x > 110 && x < 300) || (x > BR0 - 8 && x < BR1 + 8)) continue;
    for (const z of [PIPE_Z, -PIPE_Z]) mainPipes.push([x, z]);
  }
  const NF = 6;
  const pipeI = new THREE.InstancedMesh(pipeGeo, pipeM, mainPipes.length), finI = new THREE.InstancedMesh(finGeo, finM, mainPipes.length * NF);
  pipeI.castShadow = finI.castShadow = true; scene.add(pipeI, finI);
  const riseAt = x => T0(6) + 0.15 + clamp(Math.abs(x + 95) / 360) * 2.2 + (x > 0 ? 0.3 : 0);
  let pipeState = -1;
  const setPipes = (t, mode) => {
    mainPipes.forEach(([x, z], i) => {
      const k = mode === 2 ? 1 : prog(t, riseAt(x), 0.7, ease.back);
      const dy = (k - 1) * 9;
      tmp.position.set(x, dy, z); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); pipeI.setMatrixAt(i, tmp.matrix);
      for (let f = 0; f < NF; f++) { tmp.position.set(x, PIPE_TOP - 1.7 + f * 0.3 + dy, z); tmp.updateMatrix(); finI.setMatrixAt(i * NF + f, tmp.matrix); }
    });
    pipeI.instanceMatrix.needsUpdate = finI.instanceMatrix.needsUpdate = true;
  };
  // demo pipes (separate meshes so the x-ray shows them underground)
  const demoPipes = [];
  for (let x = -37.5; x < PX; x += 5) for (const z of [PIPE_Z, -PIPE_Z]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const p = new THREE.Mesh(pipeGeo, pipeM); p.castShadow = true; g.add(p);
    for (let f = 0; f < NF; f++) { const fm = new THREE.Mesh(finGeo, finM); fm.position.y = PIPE_TOP - 1.7 + f * 0.3; fm.castShadow = true; g.add(fm); }
    demoPipes.push({ g, x, z, front: z > 0 });
  }
  // ammonia bubbles (inside front pipes), heat puffs leaving the fins, cold bulbs in the ground
  const bubM = kit.mat(0xffd36b, { emissive: 0xffa400, emissiveIntensity: 0.6 }), heatM = kit.mat(0xff8a3d, { unique: true, transparent: true, opacity: 0.8, emissive: 0xff6a00, emissiveIntensity: 0.5 });
  const bulbM = kit.mat(0x5fa8ff, { unique: true, transparent: true, opacity: 0.0, emissive: 0x2f7fff, emissiveIntensity: 0.25 });
  const bubbles = [], heats = [], bulbs = [];
  demoPipes.filter(d => d.front).forEach((d, n) => {
    for (let b = 0; b < 5; b++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), bubM); m.position.set(d.x, 0, d.z + 0.15); scene.add(m); bubbles.push({ m, ph: b / 5 + n * 0.13 }); }
    for (let b = 0; b < 3; b++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), heatM); scene.add(m); heats.push({ m, d, ph: b / 3 + n * 0.21 }); }
    const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), bulbM); bl.position.set(d.x, -1.5, d.z); scene.add(bl); bulbs.push(bl);
  });
  // snowfall (winter x-ray)
  const rS = rng(77), flakes = []; for (let n = 0; n < 700; n++) flakes.push({ x: -40 + rS() * 80, y0: rS() * 40, z: 10.5 + rS() * 26, v: 3 + rS() * 3 });
  const flakeI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), kit.mat(0xffffff), flakes.length); scene.add(flakeI);
  // frost sparkles on the cut face (freeze beat)
  const sparkM = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 });
  const sparks = []; for (let n = 0; n < 120; n++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), sparkM); m.position.set(-36 + rS() * 72, -0.5 - rS() * 2, PZ0 + 0.3); scene.add(m); sparks.push(m); }
  // mud blobs bubbling on the cut face (thaw beat)
  const blobM = kit.mat(0x3b2a1e, { roughness: 0.3 });
  const blobs = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), blobM); m.position.set(-38 + rS() * 76, 0, PZ0 + 0.1); scene.add(m); blobs.push({ m, u: rS(), ph: rS() * 6, sp: 1.5 + rS() * 2 }); }
  // mush puddles (thaw beat)
  const mudM = kit.mat(0x5d4a36, { roughness: 0.25 });
  const puddles = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.5 + rS() * 2, 7), mudM); m.rotation.x = -Math.PI / 2; m.position.set(-36 + n * 6.4, 0.06, n % 2 ? 9.2 : -10.5); scene.add(m); puddles.push(m); }

  // ---------------- crushed-rock section ----------------
  const rocks = [], rR = rng(33);
  const slopeL = Math.hypot((BW - TW) / 2, EH), nx = Math.ceil(60 / 1.15);
  for (let i = 0; i < nx; i++) {
    const x = 120 + (i + 0.5) * 60 / nx;
    for (const s of [1, -1]) for (let j = 0; j < Math.ceil(slopeL / 1.1); j++) {
      const u = (j + 0.5) / Math.ceil(slopeL / 1.1), z = s * lerp(BW / 2 - 0.4, TW / 2 - 0.2, u), y = lerp(0.4, EH - 0.3, u);
      rocks.push({ p: [x + (rR() - 0.5) * 0.5, y, z], sc: 0.55 + rR() * 0.35, r: rR() * 6 });
    }
    for (let j = 0; j < 5; j++) rocks.push({ p: [x + (rR() - 0.5) * 0.5, EH - 0.3, -2.6 + j * 1.3], sc: 0.5 + rR() * 0.3, r: rR() * 6 });
  }
  const rockI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x9a948c), rocks.length); rockI.castShadow = rockI.receiveShadow = true; scene.add(rockI);
  const rockDrop = (r, i) => T0(9) + 0.25 + ((r.p[0] - 120) / 60) * 2.4 + (i % 7) * 0.04;
  const setRocks = t => { rocks.forEach((r, i) => { const k = t < 0 ? 1 : prog(t, rockDrop(r, i), 0.45, ease.in); tmp.position.set(r.p[0], r.p[1] + (1 - k) * 26, r.p[2]); tmp.rotation.set(r.r, r.r * 1.7 + (1 - k) * 4, 0); tmp.scale.setScalar(k > 0.001 ? r.sc : 0.001); tmp.updateMatrix(); rockI.setMatrixAt(i, tmp.matrix); }); rockI.instanceMatrix.needsUpdate = true; };
  // cold-air arrows sinking into the rock
  const arrowM = kit.mat(0x5fb2ff, { emissive: 0x2f8fff, emissiveIntensity: 0.4 });
  const arrows = [];
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), arrowM); c.rotation.x = Math.PI; g.add(c);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2, 6), arrowM); s.position.y = 1.6; g.add(s);
    arrows.push({ g, x: 124 + (n % 8) * 7.3, side: n < 8 ? 1 : -1, ph: (n * 0.37) % 1 });
  }

  // ---------------- ducts + sunshades ----------------
  const ductM = kit.mat(0xbfc4c9, { metalness: 0.3, roughness: 0.5 }), holeM = kit.mat(0x1d2024);
  const ducts = [], puffs = [];
  for (let x = 228; x <= 256; x += 3.5) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, BW + 1.2, 12), ductM); d.rotation.x = Math.PI / 2; d.position.set(x, 1.2, 0); d.castShadow = true; scene.add(d);
    for (const s of [1, -1]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), holeM); h.position.set(x, 1.2, s * (BW / 2 + 0.62)); h.rotation.y = s > 0 ? 0 : Math.PI; scene.add(h); }
    ducts.push(d);
    for (let p = 0; p < 3; p++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), kit.mat(0xeaf6ff, { unique: true, transparent: true, opacity: 0.85 })); scene.add(m); puffs.push({ m, x, ph: p / 3 + x * 0.07 }); }
  }
  const shadeM = kit.mat(0x3d6f8f, { metalness: 0.3, roughness: 0.5 });
  const shades = [], slopeAng = Math.atan2(EH, (BW - TW) / 2);
  for (let x = 263; x <= 293; x += 3.2) {
    const piv = new THREE.Group(); piv.position.set(x, 0.3, BW / 2 - 0.2); scene.add(piv);
    const panel = kit.box(piv, [3.0, 0.12, slopeL + 0.6], 0, [0, 0, -(slopeL + 0.6) / 2], { material: shadeM, center: true });
    panel.position.y = 1.0;
    for (const dz of [-1, -slopeL + 1]) kit.box(piv, [0.12, 1.0, 0.12], 0x5d6166, [1.3, 0, dz]);
    shades.push(piv);
  }

  // ---------------- bridge ----------------
  const bridge = new THREE.Group(); scene.add(bridge);
  const spans = [];
  for (let x = BR0; x < BR1; x += 24) {
    const g = new THREE.Group(); g.position.x = x + 12; bridge.add(g);
    kit.box(g, [24.2, 1.4, 7], 0xd5d0c6, [0, EH - 1.4, 0]);
    kit.box(g, [24.2, 0.6, 0.3], 0xe8e4dc, [0, EH, 3.4]); kit.box(g, [24.2, 0.6, 0.3], 0xe8e4dc, [0, EH, -3.4]);
    tracks(-12.1, 12.1, g, EH);
    kit.box(g, [1.8, EH - 1.4, 5.2], 0xcac5bb, [12, 0, 0]);
    spans.push({ g, x: x + 12 });
  }
  const hasSpanAt = x => x >= BR0 && x < BR1;

  // ---------------- antelope herd ----------------
  const rA = rng(12), herd = [];
  for (let n = 0; n < 44; n++) {
    const a = antelope(kit, rA); a.rotation.y = Math.PI / 2; scene.add(a);
    herd.push({ a, x: 597 + rA() * 13, z0: 14 + n * 1.75 + rA() * 2, v: 11 + rA() * 2.5, ph: rA() * 6 });
  }
  const herdT0 = T0(13) - 0.2;
  const herdZ = (h, t) => h.z0 - h.v * (t - herdT0);

  // ---------------- tunnel mountain ----------------
  const ridge = new THREE.Shape();
  [[0, 0], [0, 22], [60, 64], [150, 96], [260, 50], [320, 0]].forEach(([x, y], i) => (i ? ridge.lineTo(x, y) : ridge.moveTo(x, y)));
  const rg = new THREE.ExtrudeGeometry(ridge, { depth: 640, bevelEnabled: false }); rg.translate(TUN, 0, -320);
  const ridgeM = new THREE.Mesh(rg, kit.mat(0x8a8176)); ridgeM.castShadow = ridgeM.receiveShadow = true; scene.add(ridgeM);
  for (let n = 0; n < 9; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + n % 3 * 5, 0), snowM); s.position.set(TUN + 120 + (n % 3) * 40, 84 + (n % 2) * 6, -240 + n * 60); s.scale.y = 0.3; scene.add(s); }
  for (let n = 0; n < 14; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + (n % 4), 0), snowM); s.position.set(TUN + 4 + (n % 5) * 9, 22 + (n % 5) * 6.5, -48 + n * 7); s.scale.y = 0.35; scene.add(s); }
  const portal = new THREE.Group(); portal.position.set(TUN - 0.5, 0, 0); scene.add(portal);
  kit.box(portal, [3, 14, 16], 0xdad5cc, [0, EH - 2, 0]);
  kit.box(portal, [3.2, 8.6, 7.2], 0x101214, [-0.2, EH, 0]);
  kit.box(portal, [4, 1.2, 17], 0xc4bfb5, [0, EH + 12, 0]);
  const fengLight = kit.box(portal, [0.6, 0.6, 0.6], 0xffd36b, [-1.7, EH + 9.2, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 1 });

  // ---------------- Tanggula summit: marker + station platform ----------------
  const mk = new THREE.Group(); mk.position.set(TANG, 0, -18); scene.add(mk);
  kit.box(mk, [6, 1.2, 4], 0x9a948c, [0, 0, 0]); kit.box(mk, [2.2, 9, 1.4], 0xe9e4da, [0, 1.2, 0]); kit.box(mk, [2.6, 0.6, 1.8], 0xc8b27a, [0, 10.2, 0]);
  kit.box(scene, [260, 1.0, 6], 0xcfc9be, [TANG + 100, EH - 1, 6.5]);   // long platform beside the summit station
  const platPeople = []; for (let n = 0; n < 9; n++) platPeople.push(kit.person(scene, [TANG + 40 + n * 13, EH, 6.5 + (n % 3 - 1) * 1.3], 1));
  for (let n = 0; n < 5; n++) { const x = TANG - 60 + n * 45, s = n % 2 ? -1 : 1; const c = new THREE.Mesh(new THREE.ConeGeometry(28, 46, 6), rockM); c.position.set(x, 21, s * -95 - 40); c.castShadow = true; scene.add(c); const cap = new THREE.Mesh(new THREE.ConeGeometry(11, 18, 6), snowM); cap.position.set(x, 37.2, s * -95 - 40); scene.add(cap); }

  // ---------------- the train ----------------
  const train = new THREE.Group(); scene.add(train);
  const cars = [];
  const loco = railCar(kit, { len: 20, loco: true, body: 0xf2efe6, stripe: 0x1f6f8b }); loco.position.x = -10; train.add(loco); cars.push(loco);
  for (let k = 0; k < 8; k++) { const c = railCar(kit, { len: 24, body: 0xf2efe6, stripe: k % 2 ? 0x1f6f8b : 0x2f8f73 }); c.position.x = -20 - 1 - 12 - k * 25; train.add(c); cars.push(c); }
  const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), TUN - 1);
  train.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  const oxCar = cars[3];
  const oxShell = []; oxCar.children.forEach(o => { if (o.isMesh && !o.isInstancedMesh && o.position.y >= 0.9) { o.material.transparent = true; oxShell.push(o); } });
  const passengers = []; for (let k = 0; k < 8; k++) for (const z of [0.9, -0.9]) { const p = kit.person(oxCar, [-9.5 + k * 2.6, 1.0, z], 0.95); passengers.push(p); }
  const seatM = kit.mat(0x2f5f8f); for (let k = 0; k < 8; k++) for (const z of [0.9, -0.9]) kit.box(oxCar, [0.8, 0.9, 0.9], 0, [-9.9 + k * 2.6, 0.9, z], { material: seatM });
  const o2M = kit.mat(0x7fd3ff, { unique: true, transparent: true, opacity: 0.8, emissive: 0x3fa9ff, emissiveIntensity: 0.6 });
  const o2 = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), o2M); oxCar.add(m); o2.push({ m, x: -10 + (n % 8) * 2.9, z: (n % 2 ? 0.5 : -0.5), ph: n * 0.23 }); }
  const ventM = kit.mat(0x9fe1ff, { emissive: 0x3fa9ff, emissiveIntensity: 0.6 }); for (let k = 0; k < 8; k++) kit.box(oxCar, [0.9, 0.12, 2.0], 0, [-10 + k * 2.9, 4.1, 0], { material: ventM });
  const V = 22;
  const trainFront = t => {
    if (t < T0(1)) return -392 + V * t;
    if (t < T0(11)) return -2000;
    if (t < T0(13)) return 385 + V * (t - T0(11));
    if (t < T0(15)) return 520 + V * (t - T0(13));
    if (t < T0(16)) return -200 + V * (t - T0(15));
    if (t < T0(17)) return TUN - 40 + V * (t - T0(16));
    if (t < T0(18)) return TANG - 50 + V * (t - T0(17));
    return -230 + V * (t - T0(18));
  };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const GUS = new THREE.Vector3(613.5, 0, 17);

  // ---------------- overlays ----------------
  const hudAt = (txt, x, y, h, o = {}) => hud(kit, camera, txt, y, h, o, x);
  const H550 = hudAt('550 KM OF PERMAFROST', 0, 0.78, 0.15), H4000 = hudAt('4,000 M UP', 0, -0.74, 0.17);
  const Hmush = hudAt('SUMMER THAW = MUSH', 0, 0.78, 0.15);
  const Hfrozen = hudAt('KEEP IT FROZEN', 0, 0.78, 0.17, { color: '#bfe6ff' });
  const Hpipe = hudAt('7.5 M PIPES', 0, 0.8, 0.16), Hnh3 = hudAt('FILLED WITH AMMONIA', 0, -0.74, 0.13);
  const Hwin = hudAt('WINTER: ON', 0, 0.78, 0.17, { color: '#bfe6ff' });
  const Hsum = hudAt('SUMMER: OFF', 0, 0.78, 0.17, { color: '#ffd36b' });
  const H60 = hudAt('60% CRUSHED ROCK', 0, 0.78, 0.16);
  const Hduct = hudAt('AIR DUCTS', -0.45, 0.78, 0.14), Hshade = hudAt('SUNSHADES', 0.45, 0.78, 0.14);
  const H117 = hudAt('11.7 KM BRIDGE', 0, 0.78, 0.17);
  const H33 = hudAt('33 WILDLIFE PASSAGES', 0, 0.78, 0.14);
  const Hox = hudAt('EXTRA OXYGEN', 0, 0.78, 0.17, { color: '#bfe6ff' });
  const Hfeng = hudAt('FENGHUOSHAN TUNNEL', 0, 0.8, 0.14), H4905 = hudAt('4,905 M', 0, -0.74, 0.18);
  const Htang = hudAt('TANGGULA PASS', 0, 0.8, 0.16), H5072 = hudAt('5,072 M', 0, -0.74, 0.18);
  const Htitle = hudAt('QINGHAI–TIBET RAILWAY', 0, 0.8, 0.13), Hsub = hudAt('Golmud to Lhasa · 2006', 0, -0.74, 0.1);
  const huds = [
    [H550, at(/^550/) ?? 0.8, T1(0)], [H4000, at(/^4/, 2) ?? 3.5, T1(0)],
    [Hmush, at(/mush/i, T0(3)) ?? T0(3) + 1.8, T1(3)],
    [Hfrozen, T0(5) + 0.3, T1(5)],
    [Hpipe, at(/^seven$/i, T0(6)) ?? T0(6) + 1.5, T1(6)], [Hnh3, at(/ammonia/i, T0(6)) ?? T0(6) + 3.5, T1(6)],
    [Hwin, T0(7) + 0.3, T1(7)], [Hsum, T0(8) + 0.3, T1(8)],
    [H60, at(/^60/, T0(9)) ?? T0(9) + 1, T1(9)],
    [Hduct, at(/ducts/i, T0(10)) ?? T0(10) + 1, T1(10)], [Hshade, at(/sunshades/i, T0(10)) ?? T0(10) + 2.4, T1(10)],
    [H117, at(/^12/, T0(12)) ?? T0(12) + 3, T1(12)],
    [H33, at(/^33/, T0(13)) ?? T0(13) + 1, T1(13)],
    [Hox, at(/oxygen/i, T0(15)) ?? T0(15) + 3, T1(15)],
    [Hfeng, T0(16) + 0.4, T1(16)], [H4905, at(/^4/, T0(16)) ?? T0(16) + 2, T1(16)],
    [Htang, at(/Tang/i, T0(17)) ?? T0(17) + 1.4, T1(17)], [H5072, at(/^5/, T0(17)) ?? T0(17) + 2.6, T1(17)],
    [Htitle, T0(18) + 0.6, END + 1], [Hsub, T0(18) + 1.1, END + 1]];
  const bubs = [];
  const mkB = (txt, h) => { const b = kit.bubble(scene, txt, [0, 0, 0], h); b.visible = false; b.userData.prefer = 1; bubs.push(b); return b; };
  const Bwait = mkB('After you…', 0.9), Bnext = mkB('Next?', 1.2);

  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const fx = t < T0(1) ? -380 : t < T0(9) ? 0 : t < T0(11) ? 210 : t < T0(15) ? 600 : t < T0(16) ? trainFront(t) - 80 : t < T0(17) ? TUN - 60 : t < T0(18) ? TANG : trainFront(t) - 60;
    focusSun(fx, 0);

    // demo embankment: rise (S1), sag + buckle (S3), snap back (S4)
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.15, 1.5, ease.out);
    const sag = prog(t, T0(3) + 0.6, D(3) - 0.8, ease.inOut) * (1 - prog(t, T0(4), 0.6, ease.inOut));
    demo.forEach((d, k) => {
      d.g.visible = rise > 0.001;
      d.g.scale.y = Math.max(0.001, rise);
      const prof = Math.sin((k + 0.5) / 10 * Math.PI) * (0.6 + 0.4 * Math.sin(k * 2.1));
      d.g.position.y = -sag * 1.8 * prof;
      d.g.rotation.z = sag * 0.05 * Math.cos((k + 0.5) / 10 * Math.PI * 2);
      d.top.visible = t >= T0(1) + 1.2;
      if (d.top.visible) { const k2 = prog(t, T0(1) + 1.2 + k * 0.1, 0.35, ease.back); d.top.scale.set(1, Math.max(0.01, k2), 1); d.top.position.y = (1 - k2) * 2; d.top.rotation.y = sag * 0.06 * Math.sin(k * 1.7); }
    });
    workers.forEach((w, n) => { w.visible = t >= T0(1) + 1.6 && t < T0(6); w.position.x = -30 + n * 11 + Math.sin(t * 1.3 + n) * 1.5; w.position.y = EH + 0.25 - sag * 1.2; });
    // ground state colours
    const thaw = prog(t, T0(3) + 0.3, D(3) - 0.5) * (1 - prog(t, T0(4), 0.6));
    const freeze = prog(t, T0(5) + 0.2, 1.2);
    actMat.color.setHex(0x8a6a48).lerp(new THREE.Color(0x4a3526), thaw).lerp(new THREE.Color(0xc4e4f5), freeze);
    const actD = ACT + thaw * 3.5 - freeze * 0;
    actBox.scale.y = actD; actBox.position.y = -actD / 2 - 0.03;
    const pH = -PD - actD; permBox.scale.y = pH / (-PD - ACT - 0.02); permBox.position.y = PD + pH / 2 - 0.03;
    puddles.forEach((p, n) => { const k = prog(t, T0(3) + 0.8 + n * 0.12, 0.5, ease.out) * (1 - prog(t, T0(4), 0.4)); p.visible = k > 0.01; p.scale.set(Math.max(0.01, k), Math.max(0.01, k * 0.7), 1); });
    sparks.forEach((s, n) => { const a = T0(4) + 0.4 + n * 0.025; s.visible = win(t, a, T1(5) + 0.1); if (s.visible) { const k = Math.sin(clamp((t - a) / 1.2) * Math.PI); s.scale.setScalar(0.3 + 0.9 * k); s.rotation.y = t * 3 + n; } });

    blobs.forEach(b => { b.m.visible = thaw > 0.05; if (b.m.visible) { b.m.position.y = -b.u * actD * 0.9 - 0.2; const k = Math.max(0, Math.sin(t * b.sp + b.ph)); b.m.scale.setScalar(0.2 + 1.1 * k * thaw); } });
    // x-ray soil in winter (S7)
    const xr = t >= T0(7) && t < T0(8) ? prog(t, T0(7), 0.5) : 0;
    actMat.opacity = permMat.opacity = 1 - 0.68 * xr; lensM.opacity = 1 - 0.6 * xr;
    actMat.depthWrite = permMat.depthWrite = xr < 0.3;

    // thermosyphons rise (S6)
    const mode = t < T0(6) ? 0 : t < T0(6) + 4.5 ? 1 : 2;
    pipeI.visible = finI.visible = mode > 0;
    if (mode === 1 || (mode === 2 && pipeState !== 2)) setPipes(t, mode);
    pipeState = mode;
    demoPipes.forEach((d, n) => { const k = t < T0(6) ? 0 : prog(t, T0(6) + 0.3 + n * 0.06, 0.6, ease.back); d.g.visible = k > 0.001; d.g.position.y = (k - 1) * 9; });
    // winter bubbles + heat (S7), stopped in summer (S8)
    const winter = t >= T0(7) && t < T0(8);
    bubbles.forEach(b => { b.m.visible = winter; if (winter) { const u = ((t * 0.9 + b.ph) % 1); b.m.position.y = lerp(PIPE_BOT + 0.3, PIPE_TOP - 1.2, u); b.m.scale.setScalar(0.6 + 0.6 * Math.sin(u * Math.PI)); } });
    heats.forEach(h => { h.m.visible = winter && h.d.g.visible; if (h.m.visible) { const u = ((t * 0.7 + h.ph) % 1); h.m.position.set(h.d.x + Math.sin(u * 7) * 0.5, PIPE_TOP + u * 5, h.d.z); h.m.scale.setScalar(0.5 + u * 1.2); } });
    heatM.opacity = 0.8;
    const bulb = prog(t, T0(7) + 0.6, 3.5, ease.out);
    bulbM.opacity = 0.5 * bulb * (t < T0(8) + 0.0 ? 1 : 0.8);
    bulbs.forEach(b => { b.visible = bulb > 0.01; b.scale.set(0.5 + 1.9 * bulb, 0.8 + 2.6 * bulb, 0.5 + 1.9 * bulb); });
    flakeI.visible = winter || win(t, T0(5), T1(5));
    if (flakeI.visible) { flakes.forEach((f, i) => { tmp.position.set(f.x + Math.sin(t + i) * 0.6, 20 - ((f.y0 + f.v * t) % 40), f.z); tmp.rotation.set(t + i, t * 0.7, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); flakeI.setMatrixAt(i, tmp.matrix); }); flakeI.instanceMatrix.needsUpdate = true; }

    // crushed rock (S9)
    setRocks(t < T0(9) ? -1 : t);
    arrows.forEach(a => { const vis = win(t, T0(9) + 1.2, T1(9) + 0.1); a.g.visible = vis; if (vis) { const u = ((t * 0.55 + a.ph) % 1); const zz = a.side * lerp(BW / 2 + 6, BW / 2 - 3.5, u), yy = lerp(9, 1.2, u); a.g.position.set(a.x, yy, zz); a.g.rotation.x = a.side * 0.5; a.g.scale.setScalar(Math.sin(u * Math.PI) * 0.9 + 0.1); } });

    // ducts + sunshades (S10)
    const dk = prog(t, T0(10) + 0.2, 0.9, ease.out);
    ducts.forEach((d, n) => { d.scale.y = t < T0(10) ? 1 : Math.max(0.01, prog(t, T0(10) + 0.1 + n * 0.08, 0.5, ease.out)); });
    puffs.forEach(p => { const vis = t >= T0(10) + 0.6 && t < T1(10) + 0.1; p.m.visible = vis; if (vis) { const u = ((t * 0.6 + p.ph) % 1); p.m.position.set(p.x, 1.2 + u * 1.5, lerp(-BW / 2 - 1, BW / 2 + 5, u)); p.m.scale.setScalar(0.5 + u * 1.4); p.m.material.opacity = 0.85 * (1 - u); } });
    const shT = (at(/sunshades/i, T0(10)) ?? T0(10) + 1.9) - 0.4;
    shades.forEach((s, n) => { const k = t < T0(10) ? 1 : prog(t, shT + n * 0.07, 0.5, ease.back); s.rotation.x = slopeAng; s.scale.set(1, 1, Math.max(0.001, k)); s.visible = k > 0.002; });
    void dk;

    // bridge spans build in (S11-S12)
    const bk = t < T0(11) ? 1 : 0;
    spans.forEach((s, n) => { const a = T0(11) + 0.1 + n * 0.035; const k = bk ? 1 : prog(t, a, 0.35, ease.back); s.g.visible = k > 0.001; s.g.scale.set(1, Math.max(0.001, k), 1); });

    // herd (S13-S14)
    herd.forEach((h, n) => { const z = herdZ(h, t); const vis = t >= herdT0 && t < T1(14) + 0.2 && z < 140 && z > -120; h.a.visible = vis; if (vis) { h.a.position.set(h.x, Math.abs(Math.sin(t * 8 + h.ph)) * 0.25, z); h.a.userData.run(t + h.ph); } });

    // Gus waits his turn (S14)
    gus.visible = win(t, T0(14), T1(14)) || t >= T0(19);
    if (win(t, T0(14), T1(14))) {
      const lastZ = Math.max(...herd.map(h => herdZ(h, t)));
      const go = prog(t, T1(14) - 0.9, 0.9, ease.inOut);
      const step = prog(t, T0(14) + 0.2, 0.5) - 0.6 * prog(t, T0(14) + 0.9, 0.3);
      gus.position.set(GUS.x - step * 1.5 - go * 6, 0, GUS.z - step * 0.6 - go * 4);
      gus.rotation.y = go > 0 ? Math.PI - 0.59 : Math.PI + Math.sin(t * 5) * 0.12;
      gus.position.y = Math.abs(Math.sin(t * 9)) * 0.08 * (go > 0 ? 1 : 0.3);
      gus.userData.flap(t, false);
      void lastZ;
    }
    Bwait.position.set(GUS.x + 0.2, 1.2, GUS.z + 0.2); Bwait.visible = win(t, T0(14) + 1.0, T1(14) - 0.6); if (Bwait.visible) pop(Bwait, t, T0(14) + 1.0);

    // train
    const fr = trainFront(t);
    train.visible = fr > -1900;
    train.position.set(fr, RY, 0);
    if (t >= T0(19)) { gus.position.set(fr - 60 + 3, RY + 4.65, 0.3); gus.rotation.y = Math.sin(t * 2.4) * 0.25; gus.userData.flap(t, false); }
    const oxOn = win(t, T0(15), T1(15) + 0.05);
    oxShell.forEach(o => { o.material.opacity = oxOn ? 0.35 : 1; o.material.depthWrite = !oxOn; });
    oxCar.children.forEach(o => { if (o.isInstancedMesh) o.visible = !oxOn; });
    passengers.forEach((p, n) => { p.visible = oxOn; p.rotation.y = Math.sin(t * 2 + n) * 0.3; p.position.y = 1.0 + (oxOn ? Math.abs(Math.sin(t * 6 + n)) * 0.04 : 0); });
    o2.forEach(o => { o.m.visible = oxOn && t > (at(/oxygen/i, T0(15)) ?? T0(15) + 3) - 1.5; if (o.m.visible) { const u = ((t * 0.8 + o.ph) % 1); o.m.position.set(o.x + Math.sin(u * 6) * 0.3, 4.0 - u * 2.6, o.z * (1 + u)); o.m.scale.setScalar(0.6 + u * 1.2); } });
    o2M.opacity = 0.8;
    fengLight.material.emissiveIntensity = 0.6 + 0.8 * Math.max(0, Math.sin(t * 6));

    // overlays
    huds.forEach(([s, a, b]) => { s.visible = win(t, a, b); if (s.visible) pop(s, t, a); });
    Bnext.visible = t >= T0(19) + 0.6; if (Bnext.visible) { Bnext.position.set(fr - 57, RY + 6.0, 0.3); pop(Bnext, t, T0(19) + 0.6); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tf = trainFront;
  // S0 hook: low beside the track, the train charging head-on, poles and tufts whipping past
  dir.add({ t0: 0, from: { pos: [-400, 7.2, 8.5], look: [-416, 8, 0] }, to: { pos: [-458, 8.4, 10.5], look: [-478, 8, 0] }, ease: ease.linear, push: 0, drift: 0.1 });
  // S1-S2 naive embankment rises, push in toward the track
  dir.add({ t0: T0(1), from: { pos: [-62, 15, -46], look: [-6, 3, 0] }, to: { pos: [-14, 9.5, -15], look: [6, 6, 0] }, push: 0.05, drift: 0.2 });
  // S3 thaw: inside the trench looking at the cut face
  dir.add({ t0: T0(3), from: { pos: [30, -3.5, 25], look: [14, -2, 8] }, to: { pos: [-28, -4.5, 21], look: [-12, -1, 8] }, ease: ease.linear, push: 0.04, drift: 0.12 });
  // S4-S5 twist + freeze: across the face, low
  dir.add({ t0: T0(4), from: { pos: [-32, -2.5, 24], look: [-16, -2, 8] }, to: { pos: [30, -4.5, 20], look: [14, -1, 8] }, ease: ease.linear, push: 0.03, drift: 0.1 });
  // S6 pipes rise along the shoulder
  dir.add({ t0: T0(6), from: { pos: [-150, 2.6, 12.8], look: [-132, 2.5, 8.8] }, to: { pos: [-68, 3.4, 12.8], look: [-50, 2.5, 8.8] }, ease: ease.linear, push: 0, drift: 0.05 });
  // S7 winter x-ray from the trench
  dir.add({ t0: T0(7), from: { pos: [-32, -3, 32], look: [-14, -1, 8] }, to: { pos: [28, -2, 26], look: [12, 0, 8] }, ease: ease.linear, push: 0.03, drift: 0.1 });
  // S8 summer: close along the fins
  dir.add({ t0: T0(8), from: { pos: [-96, 5.4, 12.5], look: [-80, 3.4, 8.8] }, to: { pos: [-58, 4.8, 12.5], look: [-44, 3, 8.8] }, ease: ease.linear, push: 0, drift: 0.05 });
  // S9 crushed rock rains in
  dir.add({ t0: T0(9), from: { pos: [104, 16, 30], look: [130, 3, 2] }, to: { pos: [168, 9, 22], look: [175, 3, 4] }, push: 0.04, drift: 0.12 });
  // S10 ducts then sunshades
  dir.add({ t0: T0(10), from: { pos: [222, 4, 20], look: [236, 2, 8] }, to: { pos: [270, 9, 24], look: [284, 3, 8] }, ease: ease.linear, push: 0, drift: 0.05 });
  // S11-S12 fly along the line onto the bridge, train crossing
  dir.follow(T0(11), (t, u) => { const f = tf(t); return { pos: [lerp(360, f - 22, u), lerp(10, 4.2, u), lerp(16, 10.5, u)], look: [f - 8, 6.5, 0] }; });
  // S13 herd under the bridge, low
  dir.add({ t0: T0(13), from: { pos: [614, 1.2, 36], look: [603, 2.0, 10] }, to: { pos: [613, 1.8, -6], look: [603, 2.6, -24] }, ease: ease.linear, push: 0.02, drift: 0.1 });
  // S14 Gus waits his turn
  dir.add({ t0: T0(14), from: { pos: [GUS.x + 2.5, 1.4, GUS.z + 7.5], look: [GUS.x - 3, 0.9, GUS.z - 1] }, to: { pos: [GUS.x + 0.5, 1.1, GUS.z + 5], look: [GUS.x - 4, 0.8, GUS.z - 2] }, push: 0, drift: 0.18 });
  // S15 oxygen x-ray: track the carriage
  dir.follow(T0(15), (t, u) => { const cx = tf(t) - 20 - 1 - 12 - 2 * 25 + RY * 0; return { pos: [cx + lerp(13, -13, u), RY + lerp(5, 3.6, u), lerp(9.5, 8, u)], look: [cx + lerp(4, -4, u), RY + 1.8, 0] }; });
  // S16 tunnel: train dives into the portal
  dir.follow(T0(16), (t, u) => ({ pos: [lerp(TUN - 95, TUN - 32, u), lerp(9, 7.5, u), lerp(12, 10, u)], look: [TUN - 4, EH + 4.5, 0] }));
  // S17 Tanggula: marker in the foreground, train passing
  dir.add({ t0: T0(17), from: { pos: [TANG - 26, 10, -30], look: [TANG, 8, -6] }, to: { pos: [TANG + 26, 11, -28], look: [TANG + 8, 8, -2] }, ease: ease.linear, push: 0.02, drift: 0.12 });
  // S18 golden reveal: rise up over the line with the pipe rows
  dir.follow(T0(18), (t, u) => { const f = tf(t); const a = lerp(0.9, 0.2, ease.inOut(u)); return { pos: [f - 60 + Math.sin(a) * lerp(30, 110, u), lerp(8, 46, ease.inOut(u)), Math.cos(a) * lerp(30, 110, u)], look: [f - 40, 6, 0] }; });
  // S19 Gus on the roof, moving
  dir.follow(T0(19), (t, u) => { const g = gus.position, a = 1.3 - 1.6 * u; return { pos: [g.x + Math.sin(a) * 5, g.y + lerp(1.6, 1.2, u), g.z + Math.cos(a) * 5], look: [g.x, g.y + 1.2, g.z] }; });
  dir.post.push(bandGuard(camera, bubs, 0.2));

  dir.punch([T0(2), T0(4), at(/^550/), at(/^seven$/i, T0(6)), at(/^60/, T0(9)), T0(11), at(/^12/, T0(12)), at(/^33/, T0(13)), at(/^4/, T0(16)), at(/^5/, T0(17)), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  huds.forEach(([, a]) => a > 0.2 && sfx.push({ t: a, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.6, type: 'thud' }, { t: T0(3) + 2.2, type: 'thud' }, { t: T0(4) + 0.5, type: 'ding' }, { t: T0(9) + 0.8, type: 'thud' }, { t: T0(9) + 2.0, type: 'thud' }, { t: T0(14) + 1.0, type: 'pop' }, { t: T0(19) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`qtr: ${mainPipes.length} pipes, ${rocks.length} rocks, ${spans.length} spans`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

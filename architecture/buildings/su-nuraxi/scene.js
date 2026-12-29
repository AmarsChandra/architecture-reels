// Su Nuraxi di Barumini, Sardinia — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, sheep, grassTexture, dryStoneTexture, hut, veilHat, bee } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  stage.renderer.localClippingEnabled = true;
  const { prog, ease, lerp, clamp, rng } = anim;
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
  const IN = (t, a, b) => t >= T0(a) && t < (b < S.length ? T0(b) : 1e9);

  // ---------------- materials ----------------
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000); // cutaway keeps z <= 0
  const C = { clippingPlanes: [clipPlane], clipShadows: true };
  const BAS = [92, 88, 82];
  const stoneT = dryStoneTexture(7, BAS); stoneT.repeat.set(20, 12);
  const towerMat = new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.95, side: THREE.DoubleSide, ...C });
  const stoneTi = dryStoneTexture(9, [110, 104, 96]); stoneTi.repeat.set(6, 4);
  const sectMat = new THREE.MeshStandardMaterial({ map: (() => { const t = dryStoneTexture(21, [84, 80, 74]); t.repeat.set(0.3, 0.3); return t; })(), roughness: 1, side: THREE.DoubleSide });
  const stoneTs = dryStoneTexture(13, BAS); stoneTs.repeat.set(6, 3);
  const smallMat = new THREE.MeshStandardMaterial({ map: stoneTs, roughness: 0.95 });
  const hutT = dryStoneTexture(17, [120, 112, 100]); hutT.repeat.set(4, 1);
  const hutMat = new THREE.MeshStandardMaterial({ map: hutT, roughness: 0.95 });
  const blockMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });

  // ---------------- world: dry grassy plateau, hills, mesa ----------------
  const gT = grassTexture(3, '#a3a65c'); gT.repeat.set(500, 500);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  { const r = rng(2), m1 = kit.mat(0x8e9a5c, { roughness: 1 }), m2 = kit.mat(0x9fa466, { roughness: 1 });
    for (let k = 0; k < 46; k++) { const a = r() * TAU, d = 380 + r() * 500, w = 80 + r() * 160, h = 25 + r() * 70; const m = new THREE.Mesh(new THREE.SphereGeometry(w, 10, 6, 0, TAU, 0, Math.PI / 2), k % 2 ? m1 : m2); m.scale.y = h / w; m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(m); }
    // flat-topped basalt mesa on the horizon
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(260, 330, 60, 24), kit.mat(0x7f8a58, { roughness: 1 })); mesa.position.set(-200, 28, -620); scene.add(mesa); }
  // basalt boulders everywhere (dense strip for the hook skim)
  const BOULDER_C = [0x4a4844, 0x55524c, 0x3f3d3a, 0x5e5a52];
  { const r = rng(5), N = 2600, bm = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), N, true), col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      let x, z, s;
      if (i < 1500) { x = 72 + r() * 18; z = 40 + r() * 200; if (Math.abs(x - 80) < 1.6) x += 3.5 * Math.sign(x - 80 || 1); s = 0.25 + Math.pow(r(), 2) * 1.1; }
      else { const a = r() * TAU, d = 55 + r() * 300; x = Math.cos(a) * d; z = Math.sin(a) * d; s = 0.3 + Math.pow(r(), 3) * 1.4; if (Math.hypot(x + 70, z - 40) < 7) x += 16; }
      dm.position.set(x, s * 0.25, z); dm.rotation.set(r() * 3, r() * 3, 0); dm.scale.set(s * 1.2, s * 0.75, s); dm.updateMatrix(); bm.setMatrixAt(i, dm.matrix); bm.setColorAt(i, col.set(BOULDER_C[i % 4]));
    }
    bm.instanceMatrix.needsUpdate = true; bm.instanceColor.needsUpdate = true; }
  // grass / asphodel tufts
  { const r = rng(19), N = 4200, tm = inst(scene, new THREE.ConeGeometry(0.14, 0.6, 4), kit.mat(0x7f9440), N, false);
    for (let i = 0; i < N; i++) { let x, z; if (i < 2400) { x = 70 + r() * 22; z = 40 + r() * 200; } else { const a = r() * TAU, d = 8 + r() * 140; x = Math.cos(a) * d; z = Math.sin(a) * d; if (Math.hypot(x + 70, z - 40) < 5) x += 12; } dm.position.set(x, 0.25, z); dm.rotation.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); dm.scale.setScalar(0.7 + r() * 0.9); dm.updateMatrix(); tm.setMatrixAt(i, dm.matrix); }
    tm.instanceMatrix.needsUpdate = true; }
  { const r = rng(29), N = 500, fm = inst(scene, new THREE.SphereGeometry(0.12, 5, 4), kit.mat(0xf2e6c0), N, false);
    for (let i = 0; i < N; i++) { const x = 70 + r() * 22, z = 40 + r() * 200; dm.position.set(x, 0.55, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(0.8 + r()); dm.updateMatrix(); fm.setMatrixAt(i, dm.matrix); }
    fm.instanceMatrix.needsUpdate = true; }
  // cork oaks / olives
  { const r = rng(33); for (let k = 0; k < 70; k++) { let x, z; if (k < 26) { x = r() < 0.5 ? 66 - r() * 4 : 94 + r() * 4; z = 50 + k * 7.5; } else { const a = r() * TAU, d = 60 + r() * 220; x = Math.cos(a) * d; z = Math.sin(a) * d; } kit.tree(scene, [x, 0, z], 0.9 + r() * 0.6); } }

  // sheep flock
  const flock = []; { const r = rng(23); for (let k = 0; k < 22; k++) { const sh = sheep(kit, scene, k); const home = k < 10 ? [76 + r() * 8, 120 - k * 7] : [-30 + r() * 60, 52 + r() * 18]; sh.userData.home = home; sh.userData.ph = r() * TAU; flock.push(sh); } }

  // ---------------- the demo chamber (corbelling lesson + Gus gag) ----------------
  const DM = V3(-70, 0, 40);
  const demo = new THREE.Group(); demo.position.copy(DM); scene.add(demo);
  const BH = 0.6, R0 = 3.0, NR = 11, MAXB = 400;
  const blocks = inst(demo, new THREE.BoxGeometry(1, 1, 1), blockMat, MAXB, true);
  const corb = k => (k < 3 ? R0 : Math.max(0, R0 - (k - 2) * 0.34));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.45, 9), kit.mat(0x5a5650)); cap.castShadow = true; demo.add(cap);
  const lintelD = kit.box(demo, [1.3, 0.45, 1.8], 0x6a655c, [0, 0, 0], { center: true });
  const floorD = new THREE.Mesh(new THREE.CircleGeometry(R0 + 0.6, 30), new THREE.MeshStandardMaterial({ map: (() => { const t = dryStoneTexture(37, [150, 132, 108]); t.repeat.set(3, 4); return t; })(), roughness: 1 })); floorD.rotation.x = -Math.PI / 2; floorD.position.y = 0.02; demo.add(floorD);
  const demoState = { n: 0, morph: 0, cut: false, door: false };
  const _c = new THREE.Color();
  const layDemo = () => {
    let i = 0;
    for (let k = 0; k < NR; k++) {
      if (k >= demoState.n) break;
      const grow = clamp(demoState.n - k);
      const r = lerp(R0, corb(k), demoState.morph);
      const n = r < 0.45 ? 1 : Math.max(4, Math.round(TAU * r / 0.95));
      for (let j = 0; j < n; j++) {
        const a = (j + (k % 2) * 0.5) / n * TAU;
        if (demoState.door && k < 3 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.42) continue;
        const x = n === 1 ? 0 : Math.cos(a) * (r + 0.5), z = n === 1 ? 0 : Math.sin(a) * (r + 0.5);
        const hide = demoState.cut && z > 0.2;
        dm.position.set(x, k * BH + BH / 2 + (1 - grow) * 3, z); dm.rotation.set(0, -a, 0);
        const w = n === 1 ? 1.0 : TAU * (r + 0.5) / n * 0.94;
        dm.scale.set(hide ? 1e-4 : 1.0, (BH - 0.04) * (hide ? 1e-4 : 1), w); dm.updateMatrix();
        if (i < MAXB) { blocks.setMatrixAt(i, dm.matrix); blocks.setColorAt(i, _c.set(BOULDER_C[(k * 7 + j * 3) % 4])); i++; }
      }
    }
    blocks.count = i; blocks.instanceMatrix.needsUpdate = true; if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  };
  // log that fails to span the open tube
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.2, 8), kit.mat(0x7a5634)); log.castShadow = true; scene.add(log);
  // arrows (step in / weight down)
  const arrowMat = kit.mat(0xff7a3c, { emissive: 0x552200, emissiveIntensity: 0.6 });
  const mkArrow = () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 10), arrowMat); c.position.y = -0.55; c.rotation.z = Math.PI; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), arrowMat); g.add(c, st); scene.add(g); return g; };
  const arrows = Array.from({ length: 12 }, mkArrow);
  // basalt blocks being levered on rollers (S1)
  const bigBlocks = []; for (let k = 0; k < 5; k++) { const m = kit.box(scene, [1.6, 1.0, 1.2], BOULDER_C[k % 4], [0, 0, 0], { center: true }); bigBlocks.push(m); }
  const rollers = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 8), kit.mat(0x8a6a44)); m.rotation.x = Math.PI / 2; m.castShadow = true; scene.add(m); rollers.push(m); }
  const pile = []; { for (let k = 0; k < 14; k++) pile.push(kit.box(scene, [1.4, 0.8, 1.0], BOULDER_C[k % 4], [DM.x + 9 + (k % 4) * 1.5, 0.4 + Math.floor(k / 4) * 0.82, DM.z - 14 + (k % 3) * 0.2], { center: true })); }

  // ---------------- the central tower (lathe, cutaway-able) ----------------
  const H = 18.5;
  const rOut = y => 6.2 - 0.092 * y;
  const CH = [[0, 6.6, 2.6], [7.4, 12.4, 2.2], [13.2, 17.4, 1.8]];
  const chProf = ([y0, y1, R]) => { const pts = [[R, y0]], yv = y0 + 0.3 * (y1 - y0), steps = 7; pts.push([R, yv]); for (let j = 1; j <= steps; j++) { const y = lerp(yv, y1, j / steps), r = R * (1 - j / steps); pts.push([pts[pts.length - 1][0], y]); pts.push([r, y]); } return pts; };
  const tower = new THREE.Group(); scene.add(tower);
  const outer = new THREE.Mesh((() => { const p = []; for (let j = 0; j <= 20; j++) { const y = H * j / 20; p.push(new THREE.Vector2(rOut(y), y)); } return new THREE.LatheGeometry(p, 64); })(), towerMat);
  outer.castShadow = outer.receiveShadow = true; tower.add(outer);
  const topCap = new THREE.Mesh(new THREE.CircleGeometry(rOut(H), 48), new THREE.MeshStandardMaterial({ map: stoneTi, roughness: 1, ...C })); topCap.rotation.x = -Math.PI / 2; topCap.position.y = H; tower.add(topCap);
  // corbel ring + parapet at the top
  const parapet = new THREE.Mesh(new THREE.CylinderGeometry(rOut(H) + 0.5, rOut(H) + 0.2, 1.2, 40, 1, true), new THREE.MeshStandardMaterial({ map: stoneTi, roughness: 1, side: THREE.DoubleSide, ...C })); parapet.position.y = H + 0.3; tower.add(parapet);
  const chMats = CH.map(() => new THREE.MeshStandardMaterial({ map: stoneTi, roughness: 0.95, side: THREE.DoubleSide, emissive: new THREE.Color(0xffa040), emissiveIntensity: 0, ...C }));
  CH.forEach((c, k) => { const g = new THREE.LatheGeometry(chProf(c).map(([x, y]) => new THREE.Vector2(Math.max(0.001, x), y)), 48); const m = new THREE.Mesh(g, chMats[k]); m.receiveShadow = true; tower.add(m); });
  // section face
  const section = (() => {
    const sh = new THREE.Shape(); const L = [];
    for (let j = 0; j <= 20; j++) { const y = H * j / 20; L.push([rOut(y), y]); }
    sh.moveTo(-rOut(0), -0.3); sh.lineTo(rOut(0), -0.3); L.forEach(([x, y]) => sh.lineTo(x, y)); for (let j = 20; j >= 1; j--) { const y = H * j / 20; sh.lineTo(-rOut(y), y); } sh.lineTo(-rOut(0), 0);
    for (const c of CH) { const p = chProf(c), hole = new THREE.Path(); hole.moveTo(-p[0][0], p[0][1] + 0.001); p.forEach(([x, y]) => hole.lineTo(-x, y)); for (let j = p.length - 1; j >= 0; j--) hole.lineTo(p[j][0], p[j][1]); sh.holes.push(hole); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), sectMat); m.position.z = 0.02; tower.add(m); return m;
  })();
  const doorT = kit.box(tower, [1.2, 2.0, 1.5], 0x16120f, [rOut(1) - 0.6, 0, 0]);
  // spiral stairs inside the wall
  const NST = 60;
  const stairs = inst(tower, new THREE.BoxGeometry(1, 0.2, 0.5), new THREE.MeshStandardMaterial({ color: 0xffc45a, emissive: 0x553300, emissiveIntensity: 0.5 }), NST, false);
  const stairPos = k => { const f = k / (NST - 1), y = 0.3 + f * (H - 1.2), a = Math.PI * 0.55 + f * TAU * 1.5; const rin = 3.0; return { y, a, r: (rin + rOut(y)) / 2 }; };
  for (let k = 0; k < NST; k++) { const { y, a, r } = stairPos(k); dm.position.set(Math.cos(a) * r, y, -Math.abs(Math.sin(a)) * r * 0 + Math.sin(a) * r); dm.rotation.set(0, -a, 0); dm.scale.set(0.9, 1, 1.2); dm.updateMatrix(); stairs.setMatrixAt(k, dm.matrix); }
  stairs.instanceMatrix.needsUpdate = true;
  const xrayMats = [towerMat, sectMat];
  const setXray = k => xrayMats.forEach(m => { const tr = k > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.72 * k; m.depthWrite = !tr; });

  // ---------------- bastion: four corner towers + curtain wall ----------------
  const CT = [0.25, 0.75, 1.25, 1.75].map(f => { const a = f * Math.PI; return V3(Math.cos(a) * 12.5, 0, Math.sin(a) * 12.5); });
  const cornerMat = new THREE.MeshStandardMaterial({ map: (() => { const t = dryStoneTexture(27, BAS); t.repeat.set(10, 7); return t; })(), roughness: 0.95 });
  const corners = CT.map(p => { const g = new THREE.Group(); g.position.copy(p); scene.add(g); const pts = []; for (let j = 0; j <= 8; j++) { const y = 12 * j / 8; pts.push(new THREE.Vector2(3.8 - 0.07 * y, y)); } const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), cornerMat); m.castShadow = m.receiveShadow = true; g.add(m); const top = new THREE.Mesh(new THREE.CircleGeometry(3.8 - 0.84, 32), smallMat); top.rotation.x = -Math.PI / 2; top.position.y = 12; g.add(top); return g; });
  const wallMat = new THREE.MeshStandardMaterial({ map: (() => { const t = dryStoneTexture(31, BAS); t.repeat.set(8, 5); return t; })(), roughness: 0.95 });
  const walls = CT.map((p, k) => { const q = CT[(k + 1) % 4], len = p.distanceTo(q); const g = new THREE.Group(); g.position.set((p.x + q.x) / 2 * 1.06, 0, (p.z + q.z) / 2 * 1.06); g.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); scene.add(g); kit.box(g, [len - 2, 9.5, 2.6], 0, [0, 0, 0], { material: wallMat }); return g; });

  // ---------------- village ----------------
  const huts = [];
  { const r = rng(41), P = []; let tries = 0;
    while (P.length < 46 && tries++ < 3000) { const a = r() * TAU, d = 21 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d; if (P.some(([px, pz]) => Math.hypot(px - x, pz - z) < 5.4)) continue; if (Math.hypot(x - 26, z - 18) < 5) continue; P.push([x, z, d]); }
    P.forEach(([x, z, d], k) => { const hs = 0.85 + r() * 0.35; const h = hut(kit, scene, [x, z], hutMat, hs, [0x9a7c4a, 0xa88a52, 0x8a6e40][k % 3]); h.rotation.y = -Math.atan2(-z, -x); h.userData.d = d; h.userData.s = hs; huts.push(h); }); }
  const villagers = []; for (let k = 0; k < 10; k++) villagers.push(folk(kit, scene, [0x8a6a48, 0x6f7f5a, 0x9a5a3a, 0x5a6a8a, 0x7a5a6a][k % 5], k * 1.3));
  const builders = []; for (let k = 0; k < 4; k++) builders.push(folk(kit, scene, [0x8a6a48, 0x9a5a3a, 0x6f7f5a, 0x5a6a8a][k], k * 1.7));
  const climber = folk(kit, tower, 0x9a5a3a, 0.7); climber.scale.setScalar(0.8);
  const diggers = []; for (let k = 0; k < 8; k++) { const f = folk(kit, scene, [0xd8d0b8, 0x6a7a8a, 0xc8b890, 0x8a8f70][k % 4], k * 0.9, { legsC: 0x3a3f47 }); const sp = new THREE.Group(); sp.position.set(0, -0.55, 0); f.userData.arms[0].add(sp); kit.box(sp, [0.06, 1.0, 0.06], 0x7a5634, [0, -0.2, 0]); kit.box(sp, [0.25, 0.3, 0.05], 0x9aa0a8, [0, -0.75, 0]); diggers.push(f); }

  // ---------------- island of nuraghi (S15) ----------------
  const NNU = 260;
  const nur = inst(scene, new THREE.CylinderGeometry(2.6, 3.8, 7, 12), new THREE.MeshStandardMaterial({ map: stoneTs, roughness: 0.95 }), NNU, true);
  { const r = rng(51); for (let i = 0; i < NNU; i++) { const a = r() * TAU, d = 90 + r() * 520; dm.position.set(Math.cos(a) * d, 3.5, Math.sin(a) * d); dm.rotation.set(0, 0, 0); dm.scale.set(1, 0.7 + r() * 0.8, 1); dm.position.y = 3.5 * dm.scale.y; dm.updateMatrix(); nur.setMatrixAt(i, dm.matrix); } nur.instanceMatrix.needsUpdate = true; }

  // ---------------- earth mound + rain ----------------
  const moundT = grassTexture(8, '#8f9a54'); moundT.repeat.set(30, 12);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(52, 40, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: moundT, roughness: 1 }));
  mound.castShadow = mound.receiveShadow = true; scene.add(mound);
  const NRAIN = 900, rain = inst(scene, new THREE.BoxGeometry(0.09, 2.2, 0.09), new THREE.MeshStandardMaterial({ color: 0xcfe2f2, transparent: true, opacity: 0.55 }), NRAIN, false);
  const rp = []; { const r = rng(61); for (let i = 0; i < NRAIN; i++) rp.push([r(), r(), r()]); }
  const rainSky = new THREE.Color('#8592a0');

  // dimension rod (18 m)
  const dimMat = kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.6 });
  const RX = rOut(0) + 1.6;
  const dim18 = kit.rod(scene, [RX, 0, 4.5], [RX, H, 4.5], 0.14, 0, { material: dimMat });
  const dEnd = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), dimMat); scene.add(m); return m; });

  // ---------------- Gus, veil, bee ----------------
  const GS = 0.6;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const hat = veilHat(kit, gus, 1); hat.position.set(0.66, 1.52, 0); hat.visible = false;
  const beeG = bee(kit, scene, 0.7); const beeHat = veilHat(kit, beeG, 0.42); beeHat.position.set(0.25, 0.2, 0);
  const fold = (on = true) => gus.children.forEach(c => { if (c.userData.side) { if (on) c.rotation.x = 0.95 * c.userData.side; c.scale.set(on ? 0.9 : 1, 1, on ? 0.5 : 1); } });
  const GP = V3(26, 1.3, 18); // finale perch (top of a basalt block)
  const perch = kit.box(scene, [2.0, 1.3, 1.6], 0, [GP.x, 0, GP.z], { material: smallMat });

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    sard: lab('SARDINIA', { color: '#bfe3ff' }), mortar: lab('NO MORTAR', { color: '#ffd9a0' }), bronze: lab('BRONZE AGE', { color: '#fff2c8' }),
    basalt: lab('BASALT', { color: '#d6dde6' }), straight: lab('STRAIGHT UP'),
    noroof: lab('NO ROOF?', { color: '#ff9a7a' }), beams: lab('NO LONG BEAMS', { color: '#ff9a7a' }),
    stepin: lab('STEP IN', { color: '#ffd48a' }), dome: lab('BEEHIVE DOME', { color: '#fff2c8' }),
    tholos: lab('THOLOS', { color: '#ffe08a' }), glue: lab('NO GLUE', { color: '#9effa8' }),
    rooms: lab('3 ROOMS', { color: '#ffd48a' }), stairs: lab('STAIRS IN WALL', { color: '#ffd48a' }),
    yrs: lab('3,000+ YEARS', { color: '#fff2c8' }), tall: lab('18+ M TALL', { color: '#ffcf7a' }),
    four: lab('4 TOWERS'), curtain: lab('CURTAIN WALL', { color: '#ffe08a' }), village: lab('VILLAGE', { color: '#c8ff8a' }),
    nur: lab('~7,000 NURAGHI', { color: '#fff2c8' }), hill: lab('JUST A HILL?', { color: '#c8ff8a' }), rain: lab('HEAVY RAIN', { color: '#bfe3ff' }),
    dig: lab('1950s DIG', { color: '#ffd9a0' }), wh: lab('HERITAGE 1997', { color: '#fff2c8' }),
    title: lab('SU NURAXI'), sub: lab('Barumini, Sardinia'), sub2: lab('Bronze Age nuraghe', { color: '#fff2c8' }),
  };
  const B = { honey: kit.bubble(scene, 'Honey?', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.honey, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const mortT = wt(/mortar/i, 0, 3.6), bronzeT = wt(/bronze/i, 0, 2.0);
  const basT = wt(/basalt/i, 1, 1.0);
  const strT = wt(/straight/i, 2, 1.6);
  const roofT = wt(/roof/i, 3, 2.0), beamT = wt(/beams/i, 3, 3.4);
  const twistT = wt(/twist/i, 4, 0.6), furT = wt(/further|ring/i, 4, 1.6);
  const shrinkT = wt(/shrinks/i, 5, 1.2), domeT = wt(/dome/i, 5, 3.4), lastT = wt(/last/i, 5, 2.4);
  const tholT = wt(/tholos/i, 6, 0.8), glueT = wt(/glue/i, 6, 1.8);
  const threeT = wt(/three/i, 7, 2.6);
  const stairT = wt(/staircase/i, 8, 0.6);
  const yrsT = wt(/thousand/i, 9, 0.8), tallT = wt(/eighteen/i, 9, 2.6);
  const fourT = wt(/four/i, 10, 2.8);
  const curT = wt(/curtain/i, 11, 1.4);
  const vilT = wt(/village/i, 12, 1.4);
  const hiveT = wt(/beehive/i, 13, 1.6), veilT = wt(/veil/i, 13, 3.4);
  const honeyT = wt(/honey/i, 14, 0.6), beeT = wt(/bee$/i, 14, 1.6), veil2T = wt(/veil/i, 14, 2.6);
  const nurT = wt(/seven/i, 15, 1.0), vanT = wt(/vanished/i, 15, 3.0);
  const burT = wt(/buried/i, 16, 2.0), hillT = wt(/hill/i, 16, 3.4);
  const rainT = wt(/rain/i, 17, 0.6), pokeT = wt(/poked|stones/i, 17, 2.4);
  const digT = wt(/fifties/i, 18, 1.6), whT = wt(/ninety/i, 18, 2.8);
  const GOLD0 = T0(19);

  let skyTex = scene.background;
  on(t => {
    // light
    const gold = prog(t, GOLD0 - 0.3, 1.4);
    if (scene.background && scene.background.isColor) scene.background = skyTex;
    setGolden(gold);
    skyTex = scene.background;
    sun.intensity = 2.6; hemi.intensity = 1.5 - 0.5 * gold;
    const wet = IN(t, 17, 18) ? 1 : 0;
    if (wet) { scene.background = rainSky; scene.fog.color.copy(rainSky); sun.intensity = 1.0; hemi.intensity = 1.3; }
    else if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon);
    const focus = t < T0(1) ? V3(80, 0, lerp(200, 90, t / T0(1))) : (t < T0(7) || IN(t, 13, 15)) ? DM : V3(0, 0, 0);
    sun.target.position.copy(focus); sun.position.set(focus.x + 90 + 120 * gold, 160 - 110 * gold, focus.z + 120);

    // sheep: graze, scatter from the hook camera
    flock.forEach((sh, k) => { const [hx, hz] = sh.userData.home, ph = sh.userData.ph; let x = hx + Math.sin(t * 0.3 + ph) * 1.2, z = hz + Math.cos(t * 0.25 + ph) * 1.2, run = 0;
      if (k < 10 && t < T0(1)) { const camZ = lerp(205, 95, clamp(t / T0(1))); const d = camZ - hz; if (d < 18 && d > -6) { run = clamp((18 - d) / 10); x += (hx < 80 ? -1 : 1) * run * 5; } }
      sh.position.set(x, 0, z); sh.rotation.y = run > 0.05 ? (hx < 80 ? Math.PI / 2 : -Math.PI / 2) : -(t * 0.3 + ph); sh.userData.walk(t, run > 0.05 ? 1 : 0.2); });

    // ---- demo chamber
    demo.visible = t >= T0(1) - 0.05 && t < T0(7) || IN(t, 13, 15);
    if (t < T0(4)) { demoState.morph = 0; demoState.n = t < T0(2) ? 0 : t < T0(3) ? 1 + 8 * prog(t, T0(2) + 0.2, D(2) - 0.6, ease.linear) : 9; }
    else if (t < T0(7)) { demoState.morph = prog(t, furT - 0.3, 1.2, ease.inOut); demoState.n = t < T0(5) ? 9 : 9 + 2 * prog(t, shrinkT, lastT - shrinkT + 0.3, ease.linear); }
    else { demoState.morph = 1; demoState.n = NR; }
    demoState.cut = IN(t, 4, 7) && t >= T0(4) || IN(t, 14, 15);
    demoState.door = t >= T0(4);
    layDemo();
    const capOn = (t >= lastT && t < T0(7)) || IN(t, 13, 15);
    cap.visible = capOn; cap.position.set(0, NR * BH + 0.2 + (t < T0(7) ? 3 * (1 - prog(t, lastT, 0.4, ease.in)) : 0), 0);
    lintelD.visible = demoState.door; lintelD.position.set(R0 + 0.5, 3 * BH + 0.22, 0); lintelD.scale.z = demoState.cut ? 0.5 : 1; lintelD.position.z = demoState.cut ? -0.45 : 0;
    // log: tries to bridge the tube and drops in (S3)
    log.visible = IN(t, 3, 4);
    if (log.visible) { const f = prog(t, T0(3) + 0.4, 1.4, ease.out), fall = prog(t, beamT - 0.2, 0.6, ease.in); log.position.set(DM.x + lerp(-6, 0.3, f), 9 * BH + 0.5 + 1.0 * Math.sin(f * Math.PI) * (1 - fall) - fall * 4.5, DM.z); log.rotation.set(0, 0, Math.PI / 2 + fall * 1.2); }
    // arrows: S4 step-in (horizontal, pointing to the centre), S6 weight (down)
    arrows.forEach((g, k) => {
      const s4 = IN(t, 4, 5) && t > furT - 0.3, s6 = IN(t, 6, 7);
      g.visible = s4 || s6; if (!g.visible) return;
      if (s4) { const a = -Math.PI + (k % 6) / 5 * Math.PI, kr = 3 + Math.floor(k / 6) * 3, r = corb(kr) * demoState.morph + R0 * (1 - demoState.morph) + 2.2 + 0.25 * Math.sin(t * 8 + k);
        g.position.set(DM.x + Math.cos(a) * r, kr * BH + 0.6, DM.z + Math.sin(a) * r); g.rotation.set(0, -a, -Math.PI / 2); g.scale.setScalar(pk(t, furT - 0.3 + k * 0.03)); }
      else { const a = -Math.PI + (k % 6) / 5 * Math.PI, kr = 4 + Math.floor(k / 6) * 3, r = corb(kr) + 0.9; g.position.set(DM.x + Math.cos(a) * r, kr * BH + 2.1 - 0.35 * Math.abs(Math.sin(t * 5 + k)), DM.z + Math.sin(a) * r); g.rotation.set(0, 0, 0); g.scale.setScalar(pk(t, glueT - 0.4 + k * 0.03) * 0.9); }
    });
    // S1 builders roll blocks on log rollers toward the pile
    const v1 = IN(t, 1, 3);
    builders.forEach((b, k) => { b.visible = v1; if (!v1) return; const lane = k % 2, f = ((t - T0(1)) * 0.9 + k * 0.6) % 6; b.position.set(DM.x + 22 - f * 1.4 - 1.4, 0, DM.z - 9.5 + lane * 3.2 + (k > 1 ? 0.7 : -0.7)); b.rotation.y = Math.PI; b.userData.walk(t, true, 8); b.userData.arms.forEach(a => (a.rotation.z = -1.3)); });
    bigBlocks.forEach((m, k) => { m.visible = v1; if (!v1) return; const lane = k % 2, f = ((t - T0(1)) * 0.9 + k * 1.3) % 6; m.position.set(DM.x + 22 - f * 1.4 - 3.0, 0.82, DM.z - 9.5 + lane * 3.2); m.rotation.set(0, 0, 0); });
    rollers.forEach((m, k) => { m.visible = v1; if (!v1) return; const b = bigBlocks[k % 5]; m.position.set(b.position.x + (k < 5 ? -0.55 : 0.55), 0.16, b.position.z); m.rotation.set(Math.PI / 2, 0, -t * 6); });
    pile.forEach((m, k) => { m.visible = t >= T0(1) - 0.05 && t < T0(7); const tk = basT - 0.3 + k * 0.08; m.scale.setScalar(t < T0(2) ? Math.max(0.001, pk(t, tk, 0.35)) : 1); });

    // ---- tower
    tower.visible = t >= T0(7) - 0.05;
    const CUT = IN(t, 7, 8);
    section.visible = !IN(t, 8, 9); parapet.visible = !CUT;
    clipPlane.constant = CUT ? 0 : 1000;
    chMats.forEach((m, k) => { m.emissiveIntensity = IN(t, 7, 8) ? 0.55 * pk(t, threeT - 0.4 + k * 0.35) * (0.7 + 0.3 * Math.sin(t * 6 + k)) : 0; });
    setXray(IN(t, 8, 9) ? prog(t, T0(8), 0.5) : 0);
    const stN = Math.floor(NST * prog(t, stairT - 0.3, 2.4, ease.linear));
    stairs.count = IN(t, 8, 9) ? stN : 0;
    climber.visible = IN(t, 8, 9);
    if (climber.visible) { const k = clamp((t - stairT) / (T1(8) - stairT)) * (NST - 1) * 0.75; const { y, a, r } = stairPos(k); climber.position.set(Math.cos(a) * r, y + 0.1, Math.sin(a) * r); climber.rotation.y = -a - Math.PI / 2; climber.userData.walk(t, true, 9); }
    doorT.visible = !CUT;
    // dimension rod S9
    const g18 = IN(t, 9, 10) ? prog(t, tallT - 0.8, 1.0, ease.out) : 0;
    kit.growRod(dim18, g18); dEnd.forEach((m, k) => { m.visible = g18 > 0.03; m.position.set(RX, k ? H * g18 : 0, 4.5); });
    // bastion
    corners.forEach((g, k) => { const f = t < T0(10) ? 0 : prog(t, fourT - 0.9 + k * 0.25, 0.8, ease.back); g.visible = f > 0.001; g.scale.set(1, Math.max(0.001, f), 1); });
    walls.forEach((g, k) => { const f = t < T0(11) ? 0 : prog(t, curT - 0.4 + k * 0.25, 0.8, ease.out); g.visible = f > 0.001; g.scale.set(1, Math.max(0.001, f), 1); });
    // village
    huts.forEach((h, k) => { const f = t < T0(12) ? 0 : pk(t, vilT - 0.6 + (h.userData.d - 21) / 26 * 1.6 + (k % 3) * 0.05, 0.4); h.visible = f > 0.001; h.scale.setScalar(Math.max(0.001, f) * h.userData.s); });
    villagers.forEach((p, k) => { p.visible = (t >= vilT && !IN(t, 13, 15) && !IN(t, 15, 16) && t < T0(16)) || t >= T0(19); if (!p.visible) return; const a = k * 0.63 + t * 0.06 * (k % 2 ? 1 : -1), d = 17.5 + (k % 3) * 0.9; p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); p.rotation.y = -a + (k % 2 ? -Math.PI : 0); p.userData.walk(t, true); });

    // ---- island of nuraghi only in S15
    nur.visible = IN(t, 15, 16);

    // ---- mound + rain
    let my = 0;
    if (t >= T0(16) && t < T0(19)) {
      my = 0.46 * prog(t, burT - 1.2, 2.2, ease.inOut);
      if (t >= T0(17)) my = lerp(0.46, 0.28, prog(t, pokeT - 1.0, 1.2, ease.inOut));
      if (t >= T0(18)) my = 0.28 * (1 - prog(t, T0(18) + 0.2, D(18) - 0.6, ease.inOut));
    }
    mound.visible = my > 0.002; mound.scale.set(1, Math.max(0.001, my), 1);
    rain.visible = !!wet;
    if (wet) { const cp = camera.position; for (let i = 0; i < NRAIN; i++) { const [a, b, c] = rp[i]; const y = ((b * 30 - t * 22) % 30 + 30) % 30; dm.position.set(cp.x + (a - 0.5) * 36, cp.y - 15 + y, cp.z + (c - 0.5) * 36); dm.rotation.set(0.1, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); } rain.instanceMatrix.needsUpdate = true; }
    diggers.forEach((p, k) => { p.visible = IN(t, 18, 19); if (!p.visible) return; const a = 0.2 + k * 0.42, d = 19 + (k % 2) * 2.5; p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); p.rotation.y = -a + Math.PI; p.userData.walk(t, false); p.userData.arms[0].rotation.z = -0.6 + 0.9 * Math.abs(Math.sin(t * 4 + k)); p.userData.body.rotation.z = -0.25 * Math.abs(Math.sin(t * 4 + k)); });

    // ---- Gus gag: veil at the doorway, then face to face with the bee inside
    let gOn = false; hat.visible = false; beeG.visible = false; fold(false);
    const DOOR = V3(DM.x + R0 + 3.2, 0, DM.z);
    if (IN(t, 13, 15) && t >= T0(13)) {
      gOn = true; gus.scale.setScalar(GS);
      if (t < T0(14)) {
        const land = prog(t, T0(13), 0.8, ease.out);
        gus.position.set(DOOR.x + 3 * (1 - land), 3 * (1 - land) ** 2, DOOR.z + 2.0 * (1 - land));
        const tip = prog(t, veilT + 0.3, D(13) - (veilT - T0(13)) - 0.2, ease.linear);
        gus.position.x -= tip * 2.2;
        gus.rotation.set(0, Math.PI + Math.sin(t * 2) * 0.15 * (land >= 1 && tip === 0), 0);
        gus.userData.flap(t, land < 1); if (land >= 1) fold();
        if (tip > 0) { gus.position.y = 0.06 * Math.abs(Math.sin(t * 9)); gus.rotation.z = 0.05 * Math.sin(t * 9); }
        // hat drops from above onto his head
        const hk = prog(t, veilT - 0.6, 0.5, ease.in);
        hat.visible = t >= veilT - 0.6; hat.position.set(0.66, 1.52 + (1 - hk) * 2.5, 0); hat.rotation.y = (1 - hk) * 4;
      } else {
        // inside the cutaway dome: Gus (veiled) faces the bee (veiled)
        hat.visible = true; hat.position.set(0.66, 1.52, 0); hat.rotation.y = 0;
        gus.position.set(DM.x + 1.2, 0.03, DM.z - 0.8); gus.rotation.set(0, Math.PI, 0);
        const shrug = t > veil2T + 0.4 ? Math.abs(Math.sin((t - veil2T - 0.4) * 5)) : 0;
        gus.position.y += 0.08 * shrug; gus.userData.flap(t, false);
        gus.children.forEach(c => { if (c.userData.side) c.rotation.x = (0.15 + 0.6 * shrug) * c.userData.side; });
        beeG.visible = t >= beeT - 0.7;
        const bin = prog(t, beeT - 0.7, 0.7, ease.out);
        const zip = 1 - prog(t, beeT + 0.2, 1.4, ease.inOut), za = (t - beeT) * 7;
        beeG.position.set(DM.x - 0.4 + Math.sin(t * 3) * 0.12 - (1 - bin) * 3 + zip * (Math.cos(za) * 0.9 + 1.0), 1.1 + Math.sin(t * 5) * 0.08 + (1 - bin) * 1.5 + zip * 0.3 * Math.sin(za * 2), DM.z - 0.8 + Math.cos(t * 4) * 0.08 + zip * Math.sin(za) * 0.9);
        beeG.rotation.set(0, 0, Math.sin(t * 7) * 0.1); beeG.userData.buzz(t);
      }
    }
    // finale perch
    perch.visible = t >= T0(19);
    if (t >= T0(20)) {
      gOn = true; gus.scale.setScalar(GS);
      const k = prog(t, T0(20), 0.7, ease.out);
      gus.position.set(GP.x + lerp(2.5, 0, k), GP.y + lerp(2.0, 0, k), GP.z + lerp(-1.5, 0, k));
      const bob = t > T0(20) + 1.0 && t < T1(20) - 0.6 ? Math.sin((t - T0(20) - 1.0) * 6) * 0.15 : 0;
      const ca = lerp(FIN_A0, FIN_A1, clamp((t - T0(20)) / 6)) + 0.4;
      gus.rotation.set(0, Math.atan2(-Math.cos(ca), Math.sin(ca)) + bob, 0);
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) fold();
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOP = 1.05, T2 = TOP - 0.42;
    shown(Lb.sard, t, 0.1, bronzeT - 0.1, 0, TOP, 0.1, cam);
    shown(Lb.bronze, t, bronzeT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.mortar, t, mortT - 0.1, T0(1), 0, T2, 0.1, cam);
    shown(Lb.basalt, t, basT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.straight, t, strT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.noroof, t, roofT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.beams, t, beamT - 0.1, T0(4), 0, T2, 0.1, cam);
    shown(Lb.stepin, t, furT - 0.2, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.dome, t, domeT - 0.2, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.tholos, t, tholT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.glue, t, glueT - 0.1, T0(7), 0, T2, 0.1, cam);
    shown(Lb.rooms, t, threeT - 0.2, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.stairs, t, stairT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.yrs, t, yrsT - 0.2, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.tall, t, tallT - 0.1, T0(10), 0, T2, 0.1, cam);
    shown(Lb.four, t, fourT - 0.2, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.curtain, t, curT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.village, t, vilT - 0.1, T0(13), 0, TOP, 0.1, cam);
    if (t >= veil2T + 0.2 && t < T0(15)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.9, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.honey, cam, clamp(hx * ASP + 0.05, -0.75, 0.25), clamp(hy * 1.78 + 0.1, 0.3, 1.2), fit(B.honey, 0.09), pk(t, veil2T + 0.2)); } else B.honey.visible = false;
    shown(Lb.nur, t, nurT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.hill, t, hillT - 0.3, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.rain, t, rainT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.dig, t, digT - 0.2, T0(19), 0, TOP, 0.1, cam);
    shown(Lb.wh, t, whT - 0.1, T0(19), 0, T2, 0.1, cam);
    shown(Lb.title, t, T0(19) + 0.4, T0(20), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(19) + 0.9, T0(20), 0, 0.9, 0.065, cam);
    shown(Lb.sub2, t, T0(19) + 1.4, T0(20), 0, 0.62, 0.055, cam);
    if (t >= T0(20) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(20) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  const orb = (cx, cy, cz, a, r, y, ly) => ({ pos: [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], look: [cx, ly, cz] });
  // S0 hook: very fast low skim through basalt boulders, tufts and sheep
  dir.follow(0, (t, u) => { const z = lerp(205, 95, u); return { pos: [80 + Math.sin(t * 1.9) * 1.1, 0.95 + Math.sin(t * 3.1) * 0.18, z], look: [80 + Math.sin(t * 1.9 + 0.6) * 1.6, 0.35, z - 7] }; });
  // S1 builders roll basalt blocks on rollers, close tracking
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [DM.x + lerp(21, 13, k), lerp(1.3, 2.0, k), DM.z - lerp(3.2, 2.2, k)], look: [DM.x + lerp(16, 9, k), 0.9, DM.z - 8.5] }; });
  // S2 straight tube rises: low orbit climbing with it
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return orb(DM.x, 0, DM.z, lerp(0.9, 1.9, k), lerp(9.5, 8, k), lerp(1.2, 6.5, k), lerp(2, 4, k)); });
  // S3 inside the tube looking up at open sky; the log fails
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u), a = lerp(0, 2.6, k); return { pos: [DM.x + Math.cos(a) * 1.6, lerp(1.2, 3.2, k), DM.z + Math.sin(a) * 1.6], look: [DM.x - Math.cos(a) * 1.6, lerp(4.6, 5.6, k), DM.z - Math.sin(a) * 1.6] }; });
  // S4-S5 cutaway: rings step in and close
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(clamp((t - T0(4)) / span(4, 6))); return orb(DM.x, 0, DM.z, lerp(1.25, 1.75, k), lerp(11.5, 10, k), lerp(3, 6.5, k), lerp(2.8, 3.6, k)); });
  // S6 tholos: close on the corbelled rings, weight arrows
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [DM.x + lerp(-2.5, 1.5, k), lerp(5.5, 4.2, k), DM.z + lerp(6.5, 5.6, k)], look: [DM.x, lerp(4.2, 3.4, k), DM.z - 0.5] }; });
  // S7-S8 the full tower in section: three rooms, then the stair spiral (x-ray)
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(clamp((t - T0(7)) / span(7, 9))); return { pos: [lerp(-6, 5, k), lerp(4, 15, k), lerp(24, 21, k)], look: [lerp(-1, 0.5, k), lerp(5, 12.5, k), -1] }; });
  // S9 rise the full height beside the 18 m rod
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return orb(0, 0, 0, lerp(0.75, 0.35, k), lerp(15, 19, k), lerp(1.5, 17, k), lerp(5, 13, k)); });
  // S10-S11 bastion rises: orbit
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(clamp((t - T0(10)) / span(10, 12))); return orb(0, 0, 0, lerp(-0.4, 0.9, k), lerp(36, 30, k), lerp(10, 20, k), lerp(5, 6, k)); });
  // S12 village pops up: low fly among the huts
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(2.2, 2.9, k); return { pos: [Math.cos(a) * lerp(44, 34, k), lerp(3.5, 6, k), Math.sin(a) * lerp(44, 34, k)], look: [0, lerp(5, 7, k), 0] }; });
  // S13 Gus at the demo dome doorway
  const DOORP = V3(DM.x + R0 + 3.2, 0, DM.z);
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [DOORP.x + lerp(1.2, 2.6, k), lerp(1.2, 1.35, k), DOORP.z + lerp(3.0, 1.0, k)], look: [lerp(DOORP.x - 0.3, DM.x + 1.2, k), 0.9, DOORP.z] }; });
  // S14 inside the cutaway dome: face to face
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); const a = lerp(0.6, 1.95, k), r = lerp(2.9, 2.5, k); return { pos: [DM.x + 0.4 + Math.cos(a) * r, lerp(1.25, 1.1, k) + Math.sin(t * 3) * 0.06, DM.z - 0.8 + Math.sin(a) * r], look: [DM.x + 0.35, 0.95, DM.z - 0.8] }; });
  // S15 fast aerial sweep over the island dotted with nuraghi
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-260, -120, k), lerp(34, 26, k), lerp(240, 120, k)], look: [lerp(-200, -60, k), 4, lerp(170, 40, k)] }; });
  // S16-S17 the mound buries everything, then rain
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(clamp((t - T0(16)) / span(16, 18))); return orb(0, 0, 0, lerp(0.2, 1.3, k), lerp(105, 62, k), lerp(26, 25, k), lerp(6, 14, k)); });
  // S18 diggers peel the hill away
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); return orb(0, 0, 0, lerp(0.15, 0.75, k), lerp(32, 27, k), lerp(5, 11, k), lerp(4, 7, k)); });
  // S19 golden hero orbit
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u); return orb(0, 0, 0, lerp(1.2, 0.2, k), lerp(52, 42, k), lerp(9, 16, k), 8); });
  // S20 Gus on his perch; camera moves toward and around him (never away)
  const FIN_A0 = 1.3, FIN_A1 = 0.45, FIN_E = 0.12;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(20), (t, u) => {
    const G = GP.clone(); G.y += 0.36;
    const k = ease.linear(u), d = lerp(3.2, 2.85, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 0.30 * d, 0)).toArray() };
  });

  const punchT = [mortT, basT, strT, roofT, twistT, domeT, tholT, threeT, stairT, yrsT, tallT, fourT, curT, vilT, veilT, beeT, nurT, hillT, rainT, digT, whT, T0(19) + 0.4];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [bronzeT, mortT, basT, strT, roofT, beamT, furT, domeT, tholT, glueT, threeT, stairT, yrsT, tallT, fourT, curT, vilT, veil2T + 0.2, nurT, hillT, rainT, digT, whT, T0(19) + 0.4, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: lastT + 0.4, type: 'thud' }, { t: beamT + 0.4, type: 'thud' }, { t: veilT, type: 'ding' }, { t: tallT + 0.3, type: 'ding' });
  for (let i = 0; i < 4; i++) sfx.push({ t: fourT - 0.9 + i * 0.25 + 0.6, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o !== mound && o.geometry && o.visible) occ.push(o); });
  { const G = GP.clone(); G.y += 0.36; const a = FIN_A1; const p = G.clone().add(V3(Math.sin(a) * 2.85, 0.3, Math.cos(a) * 2.85)); if (!kit.isClear(occ.filter(o => o !== perch && !gus.getObjectById(o.id)), p.toArray(), G.toArray(), 0.3)) console.error('su-nuraxi: finale shot blocked'); }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

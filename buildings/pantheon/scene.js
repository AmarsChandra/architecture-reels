// Pantheon — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { R, WT, RO, H, TOP, OCR, instBoxes, sectorGeo, romeBlocks, cart, withFollow, liveLabel, aimRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);
  const W = words || [];
  const atw = (i, re) => (W.find(w => w.s >= T0(i) - 0.05 && w.s <= T1(i) + 0.2 && re.test(w.w.toLowerCase())) || {}).s;
  const hide = (...os) => os.forEach(o => (o.visible = false));

  // ---------------- ground, streets, piazza ----------------
  kit.plane(scene, [2400, 2400], 0xd8c9ad, [0, 0, 0]);
  const PZ = { x0: -50, x1: 50, z0: 30, z1: 116 };
  kit.plane(scene, [PZ.x1 - PZ.x0, PZ.z1 - PZ.z0], 0xeadfc8, [0, 0.03, (PZ.z0 + PZ.z1) / 2]);
  kit.plane(scene, [2400, 18], 0x8c8780, [0, 0.04, 128]);                    // east-west street (hook)
  kit.plane(scene, [18, 2400], 0x8c8780, [-110, 0.05, 0]);                   // north-south street
  kit.plane(scene, [2400, 14], 0x8c8780, [0, 0.04, -58]);
  // paving joints in the piazza
  const pj = [];
  for (let x = PZ.x0 + 4; x < PZ.x1; x += 4) pj.push({ p: [x, 0.06, (PZ.z0 + PZ.z1) / 2], s: [0.12, 0.03, PZ.z1 - PZ.z0] });
  for (let z = PZ.z0 + 4; z < PZ.z1; z += 4) pj.push({ p: [0, 0.06, z], s: [PZ.x1 - PZ.x0, 0.03, 0.12] });
  instBoxes(scene, kit.mat(0xcdbfa4, { unique: true }), pj, false);
  // fountain + obelisk (Piazza della Rotonda)
  const FZ = 84, fountain = new THREE.Group(); fountain.position.set(0, 0, FZ); scene.add(fountain);
  fountain.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 1, 8), kit.mat(0xe9e1cf)), { castShadow: true, receiveShadow: true }));
  fountain.children[0].position.y = 0.5;
  const fw = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.3, 0.2, 8), kit.mat(P.water, { roughness: 0.3 })); fw.position.y = 0.95; fountain.add(fw);
  kit.box(fountain, [3, 4, 3], 0xe3d9c4, [0, 0, 0]);
  const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 13, 4), kit.mat(0xd7c4a0)); ob.rotation.y = Math.PI / 4; ob.position.y = 10.5; ob.castShadow = true; fountain.add(ob);
  kit.box(fountain, [0.9, 0.9, 0.9], 0x8a7a55, [0, 17, 0]);
  const jets = []; for (let k = 0; k < 4; k++) { const j = kit.box(fountain, [0.35, 2.2, 0.35], 0xbfe6f5, [Math.sin(k * Math.PI / 2) * 2.4, 1, Math.cos(k * Math.PI / 2) * 2.4], { unique: true, transparent: true, opacity: 0.8 }); jets.push(j); }

  // Rome all around (skip the rotunda, piazza and streets)
  const skip = (x, z) => Math.hypot(x, z) < 52 || (x > PZ.x0 - 6 && x < PZ.x1 + 6 && z > 20 && z < PZ.z1 + 4) ||
    Math.abs(z - 128) < 15 || Math.abs(x + 110) < 15 || Math.abs(z + 58) < 13;
  romeBlocks(scene, kit, rng, { x0: -431, z0: -375, x1: 420, z1: 420, cell: 26, seed: 7, skip });
  const rT = rng(21);
  for (let n = 0; n < 14; n++) kit.tree(scene, [PZ.x0 + 3 + rT() * 6, 0, PZ.z0 + 30 + n * 4], 1.1 + rT() * 0.4);

  // traffic: carts in the ancient part, cars from S19 on
  const lanes = [{ z: 124, v: 9 }, { z: 132, v: -8 }, { x: -106, v: 8 }, { x: -114, v: -9 }];
  const vehicles = [], rV = rng(4);
  lanes.forEach((L, li) => {
    for (let n = 0; n < 16; n++) {
      const rot = L.z != null ? (L.v > 0 ? 0 : Math.PI) : (L.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      const c = cart(scene, kit, [0x8a5a3a, 0x9c6b45, 0x7a4b30][n % 3]); c.rotation.y = rot;
      const car = kit.car(scene, [0, 0, 0], P.cars[(n + li) % P.cars.length], rot);
      kit.person(c, [-1.6, 1.2, 0], 0.9);
      vehicles.push({ c, car, L, d0: n * 50 + rV() * 20, v: L.v * (0.9 + rV() * 0.25) });
    }
  });
  on(t => {
    const modern = t >= T0(19);
    vehicles.forEach((o, n) => {
      const d = -400 + (((o.d0 + o.v * t) % 800) + 800) % 800;
      for (const g of [o.c, o.car]) { if (o.L.z != null) g.position.set(d, 0, o.L.z); else g.position.set(o.L.x, 0, d); }
      o.c.visible = !modern; o.car.visible = modern;
      if (!modern) o.c.userData.legs.forEach((l, k) => (l.rotation.z = Math.sin(t * 9 + n + k * 1.7) * 0.35));
    });
  });
  // pedestrians on the sidewalks + piazza crowd
  const walkers = [], rW = rng(8);
  for (let n = 0; n < 70; n++) {
    const side = n % 4, p = kit.person(scene, [0, 0, 0]);
    walkers.push({ p, side, d0: rW() * 800, v: (rW() < 0.5 ? -1 : 1) * (1.3 + rW() * 0.6), off: rW() * 2 });
  }
  const piazza = [], rP = rng(12);
  for (let n = 0; n < 90; n++) piazza.push({ p: kit.person(scene, [0, 0, 0]), x: PZ.x0 + 4 + rP() * (PZ.x1 - PZ.x0 - 8), z: PZ.z0 + 22 + rP() * (PZ.z1 - PZ.z0 - 26), a: rP() * 6.28, sp: 0.6 + rP() * 0.8 });
  on(t => {
    walkers.forEach((w, n) => {
      const d = -400 + (((w.d0 + w.v * t) % 800) + 800) % 800, bob = Math.abs(Math.sin(t * 8 + n)) * 0.1;
      if (w.side === 0) w.p.position.set(d, bob, 119.5 + w.off * 0.5);
      else if (w.side === 1) w.p.position.set(d, bob, 138 + w.off * 2);
      else if (w.side === 2) w.p.position.set(-100 + w.off, bob, d);
      else w.p.position.set(-120 - w.off, bob, d);
    });
    piazza.forEach((q, n) => {
      const x = q.x + Math.sin(t * 0.25 * q.sp + q.a) * 6, z = q.z + Math.cos(t * 0.2 * q.sp + q.a * 1.3) * 5;
      q.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.08, Math.hypot(x, z - FZ) < 9 ? z + 9 : z);
    });
  });

  // ---------------- the plot + ghost (S0) ----------------
  const plot = new THREE.Group(); scene.add(plot);
  for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; kit.box(plot, [0.35, 1.4, 0.35], 0xb07a45, [RO * Math.sin(a), 0, RO * Math.cos(a)]); }
  const rope = new THREE.Mesh(new THREE.TorusGeometry(RO, 0.08, 6, 96), kit.mat(0xe8402f)); rope.rotation.x = Math.PI / 2; rope.position.y = 1.2; plot.add(rope);
  const surveyors = kit.crowd(plot, 10, [-14, -14, 14, 14], 0, 5);
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0xff6b3d, wireframe: true, transparent: true, opacity: 0.55, fog: false });
  const ghost = new THREE.Group(); scene.add(ghost);
  const gc = new THREE.Mesh(new THREE.CylinderGeometry(RO, RO, H, 32, 4, true), ghostMat); gc.position.y = H / 2; ghost.add(gc);
  const gd = new THREE.Mesh(new THREE.SphereGeometry(R + 1, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), ghostMat); gd.position.y = H; ghost.add(gd);
  const lblNoCol = kit.label(scene, 'NO COLUMNS INSIDE', [0, TOP + 12, 0], 7);

  // ---------------- the rotunda drum: 16 wall segments on tilt pivots ----------------
  const NSEG = 16, SEGA = Math.PI * 2 / NSEG, DOOR = 0.14;
  const wallMat = kit.mat(0xd2a87c, { unique: true });              // brick / concrete core
  const veneerMat = kit.mat(0xeee6d6, { unique: true });            // marble inside
  const drum = new THREE.Group(); scene.add(drum);
  const segs = [];
  for (let i = 0; i < NSEG; i++) {
    const a = i * SEGA;
    const outer = new THREE.Group(); outer.rotation.y = a; drum.add(outer);
    const piv = new THREE.Group(); piv.position.z = RO; outer.add(piv);            // pivot at the outer foot
    const body = new THREE.Group(); body.position.z = -RO; piv.add(body);
    const add = (r0, r1, b0, b1, y0, y1, m) => { const me = new THREE.Mesh(sectorGeo(r0, r1, b0, b1, y0, y1, 4), m); me.castShadow = me.receiveShadow = true; body.add(me); return me; };
    const parts = i === 0 ? [[-SEGA / 2, -DOOR, 0, H], [DOOR, SEGA / 2, 0, H], [-DOOR, DOOR, 12.5, H]] : [[-SEGA / 2, SEGA / 2, 0, H]];
    for (const [b0, b1, y0, y1] of parts) { add(R, RO, b0, b1, y0, y1, wallMat); add(R - 0.12, R, b0, b1, y0, y1, veneerMat); }
    segs.push({ outer, piv, a });
  }
  // exterior cornices + brick relieving arches on the outer face
  const trimMat = kit.mat(0xf1e7d4, { unique: true });
  for (const [y0, y1] of [[7.6, 8.3], [14.2, 14.9], [H - 0.8, H]]) { const m = new THREE.Mesh(sectorGeo(RO - 0.1, RO + 0.5, 0.15, Math.PI * 2 - 0.15, y0, y1, 64, false), trimMat); m.castShadow = true; drum.add(m); }
  const archMat = kit.mat(0xa8673f, { unique: true });
  for (let i = 0; i < NSEG; i++) for (const y of [9.5, 16]) {
    const a = (i + 0.5) * SEGA, m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.35, 5, 10, Math.PI), archMat);
    m.position.set((RO + 0.05) * Math.sin(a), y, (RO + 0.05) * Math.cos(a)); m.rotation.y = a; drum.add(m);
  }
  // interior: floor tiles, niches with columns, attic pilasters, cornice
  const floor = new THREE.Group(); scene.add(floor);
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.2, 48), kit.mat(0xb9b1a2)); fb.position.y = 0.1; fb.receiveShadow = true; floor.add(fb);
  const tiles = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = i * 3.4, z = j * 3.4; if (Math.hypot(x, z) < R - 2) tiles.push({ x, z, c: [0x9c9a95, 0x8e4b42, 0xd8c590][(i + j + 12) % 3] }); }
  const tileMesh = instBoxes(floor, kit.mat(0xffffff, { unique: true }), tiles.map(o => ({ p: [o.x, 0.25, o.z], s: [3.0, 0.15, 3.0], c: o.c })), false);
  const bulgeAt = (x, z, k) => 1.2 * k * Math.max(0, 1 - (x * x + z * z) / (R * R));
  let lastBulge = -1;
  const setBulge = k => {
    if (Math.abs(k - lastBulge) < 1e-3) return; lastBulge = k;
    const d = new THREE.Object3D();
    tiles.forEach((o, n) => { d.position.set(o.x, 0.25 + bulgeAt(o.x, o.z, k), o.z); d.scale.set(3, 0.15, 3); d.rotation.set(0, 0, 0); d.updateMatrix(); tileMesh.setMatrixAt(n, d.matrix); });
    tileMesh.instanceMatrix.needsUpdate = true;
  };
  const inner = new THREE.Group(); drum.add(inner);
  const nicheMat = kit.mat(0x6f6658, { unique: true }), giallo = kit.mat(0xe0c98c, { unique: true });
  for (let k = 1; k < 8; k++) {
    const a = k * Math.PI / 4;
    const n = new THREE.Mesh(sectorGeo(R - 0.2, R - 0.12, a - 0.17, a + 0.17, 0.3, 11, 4), nicheMat); inner.add(n);
    for (const s of [-1, 1]) {
      const b = a + s * 0.12, c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 10.5, 10), giallo);
      c.position.set((R - 1.3) * Math.sin(b), 5.5, (R - 1.3) * Math.cos(b)); c.castShadow = true; inner.add(c);
    }
    const e = new THREE.Mesh(sectorGeo(R - 1.9, R - 0.1, a - 0.2, a + 0.2, 10.7, 11.6, 4), trimMat); inner.add(e);
  }
  inner.add(new THREE.Mesh(sectorGeo(R - 1.1, R - 0.1, DOOR + 0.02, Math.PI * 2 - DOOR - 0.02, 11.6, 12.5, 64), trimMat));
  inner.add(new THREE.Mesh(sectorGeo(R - 0.9, R - 0.1, 0, Math.PI * 2, H - 0.7, H, 64, false), trimMat));
  const pil = [];
  for (let k = 0; k < 64; k++) { const a = (k + 0.5) / 64 * Math.PI * 2; pil.push({ p: [(R - 0.3) * Math.sin(a), 17, (R - 0.3) * Math.cos(a)], s: [0.7, 8, 0.4], r: a }); }
  instBoxes(inner, trimMat, pil, false);
  // bronze doors in the opening
  const doorMat = kit.mat(0x6a5234, { unique: true, metalness: 0.5, roughness: 0.45, emissive: 0xffc46b, emissiveIntensity: 0 });
  for (const s of [-1, 1]) kit.box(segs[0].piv.children[0], [2.9, 12.2, 0.4], 0, [s * 1.5, 0.2, R + 0.6], { material: doorMat });

  // hidden structure for the x-ray: relieving arches + 8 piers
  const glowMat = kit.mat(0xff7a2e, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.6 });
  const xray = new THREE.Group(); scene.add(xray);
  for (let i = 0; i < NSEG; i++) for (const y of [7, 15]) {
    const a = (i + 0.5) * SEGA, m = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.5, 5, 12, Math.PI), glowMat);
    m.position.set((R + WT / 2) * Math.sin(a), y, (R + WT / 2) * Math.cos(a)); m.rotation.y = a; xray.add(m);
  }
  const pierMat = kit.mat(0xffb23d, { unique: true, emissive: 0xff9a1a, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 });
  const piers = [];
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4, m = new THREE.Mesh(new THREE.BoxGeometry(5.2, H, 4.6), pierMat);
    m.position.set((R + WT / 2) * Math.sin(a), H / 2, (R + WT / 2) * Math.cos(a)); m.rotation.y = a; xray.add(m); piers.push(m);
  }
  const rod6 = kit.rod(scene, [R * Math.sin(0.55), 12, R * Math.cos(0.55)], [RO * Math.sin(0.55), 12, RO * Math.cos(0.55)], 0.35, 0xe8402f);
  const lbl6 = kit.label(scene, '6 m THICK', [(RO + 4) * Math.sin(0.55), 18, (RO + 4) * Math.cos(0.55)], 2.6);
  const lbl8 = kit.label(scene, '8 PIERS', [0, 4, 0], 5);
  // pushing arrows (S3)
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const arrows = [];
  for (let k = 1; k < 7; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8, g = new THREE.Group(); g.rotation.y = a; scene.add(g);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 8), arrowMat); shaft.rotation.x = Math.PI / 2; shaft.position.z = 3; g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 8), arrowMat); head.rotation.x = Math.PI / 2; head.position.z = 7; g.add(head);
    g.userData.y = 14; arrows.push(g);
  }
  const lblPush = kit.label(scene, 'PUSH!', [0, H + 4, RO + 10], 5, { color: '#ff4a2e', stroke: '#ffffff' });

  // ---------------- the dome: 5 bands (outer + inner shells), cap, coffers, oculus rim, step rings ----------------
  const dome = new THREE.Group(); scene.add(dome);
  const th0 = Math.asin(OCR / R);
  const bandCols = [0x8f7f68, 0xa6967d, 0xbdb09a, 0xd5cbb9, 0xede8de].map(c => new THREE.Color(c));
  const concrete = new THREE.Color(0xb3ada4);
  const innerMat = kit.mat(0xe9e1d1, { unique: true });
  innerMat.side = THREE.BackSide;
  const bands = [];
  for (let j = 0; j < 5; j++) {
    const ta = Math.PI / 2 - (Math.PI / 2 - th0) * j / 5, tb = Math.PI / 2 - (Math.PI / 2 - th0) * (j + 1) / 5;
    const g = new THREE.Group(); dome.add(g);
    const om = kit.mat(0xb3ada4, { unique: true });
    const o = new THREE.Mesh(new THREE.SphereGeometry(R + 0.9, 48, 4, 0, Math.PI * 2, tb, ta - tb), om); o.position.y = H; o.castShadow = o.receiveShadow = true; g.add(o);
    const i = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 4, 0, Math.PI * 2, tb, ta - tb), innerMat); i.position.y = H; i.castShadow = i.receiveShadow = true; g.add(i);
    bands.push({ g, om });
  }
  const cap = new THREE.Group(); dome.add(cap);
  const capMat = bands[4].om;
  { const o = new THREE.Mesh(new THREE.SphereGeometry(R + 0.9, 24, 3, 0, Math.PI * 2, 0, th0 + 0.01), capMat); o.position.y = H; o.castShadow = true; cap.add(o);
    const i = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 3, 0, Math.PI * 2, 0, th0 + 0.01), innerMat); i.position.y = H; i.castShadow = true; cap.add(i); }
  const rimY = H + Math.sqrt(R * R - OCR * OCR);
  const rimMat = kit.mat(0x9a7a45, { unique: true, metalness: 0.5, roughness: 0.4 }); rimMat.side = THREE.DoubleSide;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(OCR + 0.25, OCR, TOP + 1.0 - rimY, 32, 1, true), rimMat); rim.position.y = (rimY + TOP + 1.0) / 2; dome.add(rim);
  const stepMat = kit.mat(0xd9cfbf, { unique: true });
  for (const [r1, y0, y1] of [[RO, H, H + 3], [RO - 1.6, H + 3, H + 5.4], [RO - 3.2, H + 5.4, H + 7.4]]) { const m = new THREE.Mesh(sectorGeo(R + 0.5, r1, 0, Math.PI * 2, y0, y1, 64, false), stepMat); m.castShadow = m.receiveShadow = true; dome.add(m); }
  // coffers: 5 rings x 28, ordered bottom ring first
  const cof = [], cofRib = [];
  const ringEl = [0.21, 0.38, 0.54, 0.69, 0.83];
  const dd = new THREE.Object3D(), cc = V3(0, H, 0);
  ringEl.forEach((el, k) => {
    for (let q = 0; q < 28; q++) {
      const a = (q + 0.5) / 28 * Math.PI * 2, rr = R * Math.cos(el), y = H + R * Math.sin(el);
      const w = 2 * Math.PI * rr / 28 * 0.74, hgt = R * 0.15 * 0.78 * (1 - k * 0.04);
      cof.push({ pos: V3(rr * Math.sin(a), y, rr * Math.cos(a)).multiplyScalar(1).add(V3(0, 0, 0)), w, h: hgt, el, a });
    }
  });
  const cofMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xb8ad98, { unique: true }), cof.length);
  const ribMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xf3eee2, { unique: true }), cof.length * 4);
  cof.forEach((o, n) => {
    const dirIn = cc.clone().sub(o.pos).normalize();
    dd.position.copy(o.pos).addScaledVector(dirIn, 0.1); dd.lookAt(cc); dd.scale.set(o.w * 0.78, o.h * 0.78, 0.2); dd.updateMatrix(); cofMesh.setMatrixAt(n, dd.matrix);
    const base = o.pos.clone().addScaledVector(dirIn, 0.45);
    dd.position.copy(base); dd.lookAt(cc);
    const right = V3(1, 0, 0).applyQuaternion(dd.quaternion), up = V3(0, 1, 0).applyQuaternion(dd.quaternion);
    [[0, o.h / 2, o.w, 0.28], [0, -o.h / 2, o.w, 0.28], [o.w / 2, 0, 0.28, o.h], [-o.w / 2, 0, 0.28, o.h]].forEach(([dx, dy, sw, sh], m) => {
      dd.position.copy(base).addScaledVector(right, dx).addScaledVector(up, dy); dd.scale.set(sw, sh, 0.8); dd.updateMatrix(); ribMesh.setMatrixAt(n * 4 + m, dd.matrix);
    });
  });
  cofMesh.count = 0; ribMesh.count = 0; dome.add(cofMesh, ribMesh);
  for (const m of [cofMesh, ribMesh]) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; }
  const lbl140 = liveLabel(scene, [0, H + 9, 0], 5, { maxChars: 4 });
  // dome labels
  const lblHeavy = kit.label(scene, 'TOO HEAVY!', [0, TOP + 10, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblStone = kit.label(scene, 'HEAVY STONE', [0, H + 5, RO + 9], 4.4);
  const lblPumice = kit.label(scene, 'LIGHT PUMICE', [0, TOP + 7, 6], 4.4);
  const rod8 = kit.rod(scene, [-OCR, TOP + 1.6, 0], [OCR, TOP + 1.6, 0], 0.22, 0xe8402f);
  const lbl8m = kit.label(scene, '≈ 8 m', [0, TOP + 5.5, 0], 3.6);
  const lblHole = kit.label(scene, 'OPEN SKY', [0, TOP - 8, 0], 3);

  // ---------------- interior life: visitors, sunbeam, rain, drains ----------------
  const visitors = [], rI = rng(31);
  for (let n = 0; n < 46; n++) { const a = rI() * 6.28, r = 7 + rI() * 11; const p = kit.person(scene, [r * Math.sin(a), 0, r * Math.cos(a)]); p.userData.r = r; p.userData.a = a; visitors.push(p); }
  const O = V3(0, TOP, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2, transparent: true, opacity: 0.16, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const beam = kit.rod(scene, [0, TOP, 0], [0, 0, 0], OCR * 0.92, 0, { material: beamMat });
  const rainMat = kit.mat(0xcfe9ff, { unique: true, transparent: true, opacity: 0.75, emissive: 0x9fd3ff, emissiveIntensity: 0.3 });
  const NR = 160, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.6, 0.07), rainMat, NR); rain.frustumCulled = false; scene.add(rain);
  const rR = rng(44), drops = []; for (let n = 0; n < NR; n++) { const a = rR() * 6.28, r = Math.sqrt(rR()) * (OCR - 0.3); drops.push({ x: r * Math.sin(a), z: r * Math.cos(a), o: rR() * 60, v: 22 + rR() * 6 }); }
  const waterMat = kit.mat(0x6fb3d2, { unique: true, transparent: true, opacity: 0.8, roughness: 0.2, metalness: 0.1 });
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 32), waterMat); puddle.position.y = 0.36; scene.add(puddle);
  const drains = [], rivs = [];
  for (let k = 0; k < 12; k++) {
    const a = (k + 0.5) / 12 * Math.PI * 2, r = R - 3.2;
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 10), kit.mat(0x22252a)); d.position.set(r * Math.sin(a), 0.36, r * Math.cos(a)); scene.add(d); drains.push(d);
    for (let q = 0; q < 3; q++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 1.6), waterMat); m.rotation.y = a; m.userData = { a, ph: q / 3 }; scene.add(m); rivs.push(m); }
  }
  const lblDrains = kit.label(scene, 'DRAINS', [0, 3.6, R - 3.2], 2.4);
  const ugh = kit.bubble(scene, 'Ugh!', [0, 0, 0], 1.7);
  const ughP = visitors.reduce((b, p) => (p.position.distanceTo(V3(9, 0, 7)) < b.position.distanceTo(V3(9, 0, 7)) ? p : b), visitors[0]);

  // perfect sphere (S15)
  const sphMat = new THREE.MeshStandardMaterial({ color: 0xff9a4d, emissive: 0xff7a2e, emissiveIntensity: 0.7, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.5 });
  const sphere = new THREE.Group(); sphere.position.set(0, R, 0); scene.add(sphere);
  sphere.add(new THREE.Mesh(new THREE.SphereGeometry(R - 0.2, 40, 24), sphMat));
  sphere.add(new THREE.Mesh(new THREE.SphereGeometry(R - 0.15, 20, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35, fog: false })));
  const rodW = kit.rod(scene, [-R + 0.3, R, 0], [R - 0.3, R, 0], 0.3, 0xe8402f);
  const rodH = kit.rod(scene, [0, 0.4, 0], [0, TOP - 0.3, 0], 0.3, 0xe8402f);
  const lbl43w = kit.label(scene, '43 m WIDE', [0, R - 3.4, 6], 4.2);
  const lbl43h = kit.label(scene, '43 m TALL', [0, TOP + 6, 0], 4.2);
  const lblBday = kit.label(scene, "ROME'S BIRTHDAY", [0, 19, R - 5], 2.4);

  // Gus + the show-off bubble
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const showP = visitors.reduce((b, p) => (p.position.distanceTo(V3(-4, 0, 3)) < b.position.distanceTo(V3(-4, 0, 3)) ? p : b), visitors[0]);
  const showOff = kit.bubble(scene, 'Show-off!', [0, 0, 0], 1.1);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.7);

  // ---------------- portico (S18): 16 granite columns, block, pediment ----------------
  const portico = new THREE.Group(); scene.add(portico);
  const block = new THREE.Group(); portico.add(block);
  kit.box(block, [34, 25, 11], 0xd8b88f, [0, 0, 28]);
  kit.box(block, [34.6, 0.9, 11.6], 0xf1e7d4, [0, 16.6, 28]);
  const podium = kit.box(portico, [36, 1.2, 16], 0xe6dcc6, [0, 0, 40.5]);
  const steps = kit.box(portico, [30, 0.6, 2], 0xe6dcc6, [0, 0, 49.5]);
  const granite = kit.mat(0x8e9296, { unique: true }), marble = kit.mat(0xf4eee2, { unique: true });
  const colSpots = [];
  const xs8 = [...Array(8)].map((_, i) => -14.7 + i * 4.2);
  xs8.forEach(x => colSpots.push([x, 46]));
  for (const z of [41.5, 37]) for (const i of [0, 2, 5, 7]) colSpots.push([xs8[i], z]);
  const columns = colSpots.map(([x, z], n) => {
    const piv = new THREE.Group(); piv.position.set(x, 1.2, z); portico.add(piv);
    kit.box(piv, [1.9, 0.5, 1.9], 0, [0, 0, 0], { material: marble });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 11.8, 12), granite); sh.position.y = 0.5 + 5.9; sh.castShadow = true; piv.add(sh);
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.72, 1.4, 12), marble); cp.position.y = 13.0; cp.castShadow = true; piv.add(cp);
    kit.box(piv, [2.1, 0.3, 2.1], 0, [0, 13.7, 0], { material: marble });
    return { piv, x, z, n };
  });
  const roof = new THREE.Group(); portico.add(roof);
  kit.box(roof, [35, 2.5, 14.5], 0xf1e7d4, [0, 14.9, 40.5]);
  const tri = new THREE.Shape(); tri.moveTo(-17.8, 0); tri.lineTo(17.8, 0); tri.lineTo(0, 6.6); tri.lineTo(-17.8, 0);
  const pedi = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 15, bevelEnabled: false }), kit.mat(0xeee4d0)); pedi.position.set(0, 17.4, 33.2); pedi.castShadow = true; roof.add(pedi);
  const pedi2 = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 11, bevelEnabled: false }), kit.mat(0xd8b88f)); pedi2.position.set(0, 25, 22.5); pedi2.scale.set(0.96, 0.9, 1); pedi2.castShadow = true; block.add(pedi2);
  const roofTiles = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 15.2, bevelEnabled: false }), kit.mat(0x8f969c)); roofTiles.position.set(0, 17.55, 33.1); roofTiles.scale.set(1.01, 1.0, 1); roof.add(roofTiles);
  pedi.position.z = 33.3;
  const lbl16 = kit.label(scene, '16 FROM EGYPT', [0, 30, 46], 4.6);
  const lbl60 = kit.label(scene, '≈ 60 t EACH', [12, 17, 50], 1.8);

  // ---------------- finale labels ----------------
  const lblBig = kit.label(scene, 'STILL THE BIGGEST', [0, TOP + 20, 0], 15);
  const title = kit.label(scene, 'PANTHEON', [0, TOP + 24, 8], 9);
  const sub = kit.label(scene, 'Rome · c. 126 AD', [0, TOP + 7, 8], 5);

  hide(lblNoCol, lbl6, lbl8, rod6, lblPush, lblHeavy, lblStone, lblPumice, rod8, lbl8m, lblHole, lbl140, lblDrains, ugh, rodW, rodH, lbl43w, lbl43h, lblBday, showOff, next, lbl16, lbl60, lblBig, title, sub);

  // ---------------- timeline ----------------
  const sunOff = V3(120, 200, 140);
  const xmats = [wallMat, veneerMat, trimMat, archMat];
  const setXray = (mats, k) => mats.forEach(m => { if (m.transparent !== k > 0) m.needsUpdate = true; m.transparent = k > 0; m.opacity = 1 - 0.78 * k; m.depthWrite = k < 0.5; });
  on(t => {
    const g = prog(t, T0(20) - 0.3, 1.6);
    setGolden(g);
    // sun: aim through the oculus during interior sun beats; otherwise house default
    let spot = null, sunI = 2.6, hemiK = 1;
    if (inS(t, 10)) spot = V3(lerp(-8, -3, prog(t, T0(10), D(10), ease.linear)), 0.4, lerp(-7, -3, prog(t, T0(10), D(10), ease.linear)));
    else if (inS(t, 11, 13)) { sunI = 0.5; hemiK = 0.75; }
    else if (inS(t, 14)) spot = V3(-4, 0.4, -3);
    else if (inS(t, 16)) { const k = prog(t, T0(16) + 0.2, D(16) * 0.7); spot = k < 0.6 ? V3(0, lerp(R - 0.5, 9, k / 0.6), R - 0.2) : V3(0, lerp(9, 5.5, (k - 0.6) / 0.4), R + 0.35); }
    else if (inS(t, 17)) spot = V3(0, 0.4, 6);
    if (spot) {
      const dirS = O.clone().sub(spot).normalize();
      sun.target.position.copy(spot); sun.position.copy(spot).addScaledVector(dirS, 360); hemiK = inS(t, 14) ? 0.8 : 0.55;
      aimRod(beam, O, spot); beam.visible = true;
    } else {
      sun.target.position.set(0, 0, 0); sun.position.set(120 + 120 * g, 200 - 140 * g, 140); beam.visible = false;
    }
    sun.target.updateMatrixWorld();
    sun.intensity = sunI; hemi.intensity = (1.5 - 0.5 * g) * hemiK;

    // S0 plot + ghost
    plot.visible = t < T0(1) + 1.2;
    surveyors.forEach((p, n) => p.position.set(Math.sin(t * 0.7 + n) * 12, 0, Math.cos(t * 0.5 + n * 2) * 12));
    ghost.visible = t < T0(1) + 0.4; if (ghost.visible) { const k = prog(t, 1.2, 0.8, ease.back); ghost.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); ghost.rotation.y = t * 0.3; ghostMat.opacity = 0.55 * (1 - prog(t, T0(1), 0.4)); }
    vis(lblNoCol, t, 3.4, T0(1)); if (lblNoCol.visible) pop(lblNoCol, t, 3.4);

    // S1 drum rises, dome drops
    drum.visible = t >= T0(1);
    drum.scale.y = Math.max(0.001, prog(t, T0(1) + 0.1, 1.2, ease.out));
    floor.visible = t >= T0(1) + 1;
    const dDrop = prog(t, T0(1) + 1.4, 0.7, ease.in);
    dome.visible = t >= T0(1) + 1.4;
    let domeY = 34 * (1 - dDrop);
    // S5 too heavy: dome sags and bounces
    if (inS(t, 5)) domeY += -2.0 * Math.abs(Math.sin((t - T0(5)) * 6)) * (1 - prog(t, T0(5), D(5) + 0.2, ease.linear) * 0.5);
    dome.position.y = domeY;
    // wall tilt: S2 shudder, S3 burst outward, S4 snap back; S5 tremble
    const burst = prog(t, T0(3) + 0.2, 1.8, ease.inOut) * (1 - prog(t, T0(4), 0.7));
    segs.forEach((s, i) => {
      let tilt = burst * (0.1 + 0.05 * Math.sin(i * 2.3));
      if (inS(t, 2)) tilt += Math.sin(t * 38 + i) * 0.006;
      if (inS(t, 5)) tilt += Math.sin(t * 30 + i) * 0.004;
      s.piv.rotation.x = tilt;
    });
    arrows.forEach((a, k) => { a.visible = inS(t, 3); const p = prog(t, T0(3) + 0.3 + k * 0.08, 0.5, ease.back); a.scale.setScalar(Math.max(0.01, p) * 1.5); a.position.set(0, 13 + Math.sin(k) * 2, 0); a.children.forEach(c => (c.position.z = (c === a.children[0] ? 3 : 7) + RO + 1 + burst * 3 + Math.sin(t * 10 + k) * 0.6)); });
    vis(lblPush, t, T0(3) + 0.6, T0(4)); if (lblPush.visible) pop(lblPush, t, T0(3) + 0.6);

    // S4 x-ray walls
    const xr4 = inS(t, 4) ? prog(t, T0(4) + 0.2, 0.5) : 0;
    const xr15 = inS(t, 15) ? prog(t, T0(15), 0.5) : 0;
    setXray(xmats, Math.max(xr4, xr15));
    xray.visible = xr4 > 0.05;
    glowMat.emissiveIntensity = 0.5 + 0.8 * Math.max(0, Math.sin((t - T0(4)) * 5));
    piers.forEach((m, k) => { const p = prog(t, T0(4) + 1.8 + k * 0.12, 0.35, ease.back); m.scale.set(1, Math.max(0.01, p), 1); m.position.y = H / 2 * Math.max(0.01, p); });
    pierMat.emissiveIntensity = 0.3 + 0.6 * Math.max(0, Math.sin((t - T0(4)) * 6));
    const t8 = atw(4, /^eight/) ?? T0(4) + 3;
    vis(rod6, t, T0(4) + 0.5, t8); vis(lbl6, t, T0(4) + 0.6, t8); if (lbl6.visible) pop(lbl6, t, T0(4) + 0.6); vis(lbl8, t, t8, T0(5)); if (lbl8.visible) pop(lbl8, t, t8);

    // S5 too heavy label; S6 band recipe
    vis(lblHeavy, t, T0(5) + 0.4, T0(6)); if (lblHeavy.visible) pop(lblHeavy, t, T0(5) + 0.4);
    bands.forEach((b, j) => {
      const up = prog(t, T0(6), 0.45, ease.out), dropT = T0(6) + 0.6 + 0.62 * j, dn = prog(t, dropT, 0.45, ease.in);
      const off = inS(t, 6) ? (4 + 3.5 * j) * up * (1 - dn) : 0;
      b.g.position.y = off;
      b.om.color.copy(t >= dropT + 0.4 ? bandCols[j] : concrete);
      if (j === 4) cap.position.y = off;
    });
    vis(lblStone, t, T0(6) + 1.0, T0(7)); if (lblStone.visible) pop(lblStone, t, T0(6) + 1.0);
    vis(lblPumice, t, T0(6) + 3.3, T0(7)); if (lblPumice.visible) pop(lblPumice, t, T0(6) + 3.3);

    // S7 coffers ring by ring + counter
    const nc = t < T0(7) ? 0 : Math.min(140, Math.floor(140 * prog(t, T0(7) + 0.3, D(7) - 0.7, ease.linear)) + (t > T0(7) + 0.3 ? 1 : 0));
    cofMesh.count = Math.min(140, nc); ribMesh.count = Math.min(140, nc) * 4;
    vis(lbl140, t, T0(7) + 0.3, T0(8)); if (lbl140.visible) { lbl140.userData.set(String(Math.min(140, nc))); pop(lbl140, t, T0(7) + 0.3); }

    // S9 oculus opens: cap lifts away
    const capK = prog(t, T0(9) + 1.4, 0.8, ease.inOut);
    if (!inS(t, 6)) cap.position.y = capK * 30;
    cap.visible = capK < 0.99;

    vis(rod8, t, T0(9) + 2.2, T0(10)); vis(lbl8m, t, T0(9) + 2.2, T0(10)); if (lbl8m.visible) pop(lbl8m, t, T0(9) + 2.2);
    vis(lblHole, t, T0(10) + 0.2, T0(11)); if (lblHole.visible) pop(lblHole, t, T0(10) + 0.2);

    // visitors inside from S10; they look up and sway
    const bk = inS(t, 13) ? prog(t, T0(13) + 0.3, 1.4) : (t >= T0(14) ? 1 : 0);
    visitors.forEach((p, n) => {
      p.visible = t >= T0(10) && t < T0(18);
      const a = p.userData.a + Math.sin(t * 0.3 + n) * 0.04, r = p.userData.r;
      const x = r * Math.sin(a), z = r * Math.cos(a);
      p.position.set(x, 0.32 + bulgeAt(x, z, bk), z); p.rotation.x = -0.12 - Math.sin(t * 2 + n) * 0.05;
    });
    // S11-S13 rain, puddle, bulging floor, drains
    const rainOn = t >= T0(11) && t < T1(13) + 0.3;
    rain.visible = rainOn;
    if (rainOn) {
      const dm = new THREE.Object3D(), fade = 1 - prog(t, T0(13) + 1.0, 2.5);
      const nShow = Math.floor(NR * Math.max(0.15, fade));
      drops.forEach((d, n) => { const y = TOP + 6 - (((d.o + d.v * t) % (TOP + 6)) + (TOP + 6)) % (TOP + 6); dm.position.set(d.x, y, d.z); dm.updateMatrix(); rain.setMatrixAt(n, dm.matrix); });
      rain.count = nShow; rain.instanceMatrix.needsUpdate = true;
    }
    setBulge(bk);
    const pr = inS(t, 11) ? prog(t, T0(11) + 0.3, D(11), ease.out) * 5.5 : inS(t, 12, 13) ? 5.5 * (1 - prog(t, T0(13) + 0.6, 2.6)) : 0;
    puddle.visible = pr > 0.05; puddle.scale.set(Math.max(0.01, pr), 1, Math.max(0.01, pr)); puddle.position.y = 0.36 + bulgeAt(0, 0, bk);
    drains.forEach(d => { d.visible = t >= T0(12) && t < T0(14); });
    rivs.forEach(m => {
      m.visible = t >= T0(13) + 0.6 && t < T0(14);
      if (m.visible) { const u = ((t - T0(13)) * 0.7 + m.userData.ph) % 1, r = lerp(5, R - 3.6, u); const x = r * Math.sin(m.userData.a), z = r * Math.cos(m.userData.a); m.position.set(x, 0.38 + bulgeAt(x, z, bk), z); }
    });
    vis(lblDrains, t, T0(13) + 1.2, T0(14)); if (lblDrains.visible) { lblDrains.position.y = 3.6; pop(lblDrains, t, T0(13) + 1.2); }
    vis(ugh, t, T0(11) + 1.0, T0(12)); if (ugh.visible) { ugh.position.set(ughP.position.x, 2.4, ughP.position.z); pop(ugh, t, T0(11) + 1.0); }

    // S15 the perfect sphere
    sphere.visible = inS(t, 15);
    if (sphere.visible) { const k = prog(t, T0(15) + 0.3, 1.6, ease.back); sphere.scale.setScalar(Math.max(0.01, k)); sphere.rotation.y = t * 0.4; }
    setXray(bands.map(b => b.om).concat([innerMat, stepMat, rimMat]), xr15);
    const tw = atw(15, /^forty/) ?? T0(15) + 2.2;
    vis(rodW, t, tw, T0(16)); vis(rodH, t, tw + 0.4, T0(16));
    vis(lbl43w, t, tw, T0(16)); if (lbl43w.visible) pop(lbl43w, t, tw);
    vis(lbl43h, t, tw + 0.4, T0(16)); if (lbl43h.visible) pop(lbl43h, t, tw + 0.4);

    // S16 the door lights up
    doorMat.emissiveIntensity = inS(t, 16) ? 0.9 * prog(t, T0(16) + 0.2 + D(16) * 0.42, 0.5) : 0;
    vis(lblBday, t, T0(16) + 0.4, T0(17)); if (lblBday.visible) pop(lblBday, t, T0(16) + 0.4);

    // S17 Gus dives through the oculus; S20-S21 Gus on the rim
    let gusOn = false;
    if (inS(t, 17)) {
      gusOn = true; const k = prog(t, T0(17), 2.4, ease.inOut);
      const p = k < 0.4 ? V3(0, lerp(78, TOP, k / 0.4), lerp(-14, 0, k / 0.4)) : V3(0, lerp(TOP, 0.35, ease.out((k - 0.4) / 0.6)), lerp(0, 6, (k - 0.4) / 0.6));
      gus.position.copy(p); gus.rotation.set(0, -Math.PI / 2 + (k > 0.98 ? Math.sin(t * 3) * 0.3 : 0), 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) + 0.3) {
      gusOn = true; const k = prog(t, T0(20) + 0.3, 1.6, ease.out);
      gus.position.set(lerp(-30, OCR + 0.5, k), TOP + 1.0 + lerp(24, 0, k), lerp(30, 0.6, k)); gus.rotation.set(0, -1.0 + (k > 0.98 ? Math.sin(t * 2.5) * 0.25 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    vis(showOff, t, T0(17) + 2.5, T0(18)); if (showOff.visible) { showOff.position.set(showP.position.x, 2.4, showP.position.z); pop(showOff, t, T0(17) + 2.5); }
    vis(next, t, T0(21) + 0.4, 1e9); if (next.visible) { next.position.set(OCR + 1.2, TOP + 3.4, 0.8); pop(next, t, T0(21) + 0.4); }

    // S18 portico assembly
    portico.visible = t >= T0(18);
    block.scale.y = Math.max(0.01, prog(t, T0(18), 0.6, ease.out));
    columns.forEach(c => {
      const t0 = T0(18) + 0.3 + c.n * 0.17, k = prog(t, t0, 1.0, ease.linear);
      const sl = ease.out(clamp(k / 0.7)), up = ease.inOut(clamp((k - 0.5) / 0.5));
      c.piv.visible = t >= t0 - 0.01 || t >= T0(19);
      c.piv.position.x = c.x + 55 * (1 - sl); c.piv.rotation.z = -Math.PI / 2 * (1 - up);
      c.piv.position.y = 1.2 + 0.8 * (1 - up);
    });
    const rk = prog(t, T0(18) + 3.6, 0.55, ease.in);
    roof.position.y = 24 * (1 - rk); roof.visible = t >= T0(18) + 3.6;
    const t16 = atw(18, /^sixteen/) ?? T0(18) + 1.4, t60 = atw(18, /^sixty/) ?? T0(18) + 4;
    vis(lbl16, t, t16, T0(19)); if (lbl16.visible) pop(lbl16, t, t16);
    vis(lbl60, t, t60, T0(19)); if (lbl60.visible) pop(lbl60, t, t60);

    // S19-S20 finale labels
    vis(lblBig, t, T0(19) + 1.0, T0(20)); if (lblBig.visible) pop(lblBig, t, T0(19) + 1.0);
    vis(title, t, T0(20) + 0.5, T0(20) + 2.4); if (title.visible) pop(title, t, T0(20) + 0.5);
    vis(sub, t, T0(20) + 1.0, T0(20) + 2.4); if (sub.visible) pop(sub, t, T0(20) + 1.0);

    jets.forEach((j, k) => (j.scale.y = 0.8 + 0.3 * Math.sin(t * 6 + k)));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => {                                                                                                                                                   // S0 hook: down the street, then swing to the plot
    const x = lerp(-170, -30, u), w = ease.smooth(clamp((x + 72) / 40));
    const pos = [x, 4 + 9 * w, 128 - 6 * w];
    const ahead = V3(x + 40, 3.5, 127), tgt = V3(0, 14, 0);
    const lk = ahead.lerp(tgt, w);
    return { pos, look: [lk.x, lk.y, lk.z] };
  });
  dir
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 105, radius2: 76, height: 24, height2: 42, a0: 1.35, a1: 0.15, lookY: 20 }, push: 0 })                              // S1 drum + dome
    .follow(T0(2), (t, u) => { const a = lerp(-0.5, 0.45, u), r = lerp(86, 70, u), h = lerp(14, 22, u), sk = inS(t, 3) ? 0.9 * prog(t, T0(3) + 0.2, 0.6) : 0.25; const sx = Math.sin(t * 31) * sk, sy = Math.cos(t * 27) * sk * 0.7; return { pos: [Math.sin(a) * r + sx, h + sy, Math.cos(a) * r], look: [sx * 0.6, 16 + sy * 0.6, 0] }; })   // S2-S3 walls burst (shake)
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 66, radius2: 50, height: 38, height2: 24, a0: -0.6, a1: 0.9, lookY: 12 }, push: 0 })                               // S4 x-ray
    .follow(T0(5), (t, u) => { const a = lerp(1.3, -1.1, u), r = lerp(72, 58, u), h = lerp(30, 46, u), sk = inS(t, 5) ? 0.8 * Math.abs(Math.sin((t - T0(5)) * 6)) : 0; const sy = Math.sin(t * 29) * sk; return { pos: [Math.sin(a) * r + Math.cos(t * 23) * sk, h + sy, Math.cos(a) * r], look: [0, 30 + sy * 0.7, 0] }; })   // S5-S6 recipe (shake on the sag)
    .follow(T0(7), (t, u) => { const a = lerp(3.0, 5.2, u), r = lerp(11, 7, u); return { pos: [Math.sin(a) * r, 3 + u * 2, Math.cos(a) * r], look: [-Math.sin(a) * 9, 31, -Math.cos(a) * 9] }; })   // S7 coffers
    .add({ t0: T0(8), from: { pos: [46, 10, 70], look: [0, 30, 0] }, to: { pos: [9, 62, 20], look: [0, TOP, 0] } })                                                         // S8-S9 rise to the crown
    .add({ t0: T0(10), from: { pos: [15, 2.5, 6], look: [-4, 18, -4] }, to: { pos: [4, 4, 17], look: [-4, 26, -6] } })                                                       // S10 sunbeam
    .add({ t0: T0(11), from: { pos: [12, 3, 8], look: [0, 12, 0] }, to: { pos: [4, 3.6, 11], look: [0, 6, 0] } })                                                           // S11 rain
    .add({ t0: T0(12), from: { pos: [-12, 5, -14], look: [0, 0, 2] }, to: { pos: [10, 7, -12], look: [0, 0.5, 6] } })                                                       // S12-S13 floor
    .add({ t0: T0(14), from: { pos: [0, 80, 8], look: [0, 40, 0] }, to: { pos: [0, 12, -6], look: [0, 9, 18] }, push: 0, drift: 0 })                                       // S14 swoop through the oculus
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 80, radius2: 64, height: 24, height2: 34, a0: 1.0, a1: -0.45, lookY: 22 }, push: 0 })                            // S15 sphere
    .add({ t0: T0(16), from: { pos: [-12, 4, -6], look: [0, 9, R] }, to: { pos: [10, 5, 2], look: [0, 6.5, R] } });                                                         // S16 door
  dir.follow(T0(17), (t, u) => {                                                                                                                                              // S17 follow Gus
    const g = gus.position, a = 0.9 - u * 0.6;
    return { pos: [2.5 + Math.sin(a) * 6, 2.4 + u * 1.2, 9.5 + Math.cos(a) * 3], look: [g.x * 0.8, Math.max(1, g.y * 0.9), g.z * 0.8 + 1] };
  });
  dir.add({ t0: T0(18), from: { pos: [44, 6, 86], look: [0, 9, 40] }, to: { pos: [22, 12, 64], look: [0, 10, 38] } })                                                    // S18 portico
    .add({ t0: T0(19), from: { pos: [-130, 72, 200], look: [0, 15, 10] }, to: { pos: [70, 56, 170], look: [0, 20, 10] } })                                                   // S19 aerial Rome
    .add({ t0: T0(20), from: { pos: [34, 7, 118], look: [0, 24, 20] }, to: { pos: [9, TOP + 4.5, 11], look: [OCR, TOP + 1.2, 0] }, ease: ease.inOut, push: 0, drift: 0.25 }); // S20-S21 hero -> Gus

  dir.punch([T0(2), T0(8), T0(12), T0(14), atw(4, /^six/), atw(4, /^eight/), atw(7, /^hundred/), atw(9, /^eight/), atw(15, /^forty/), atw(18, /^sixteen/), atw(18, /^sixty/), atw(19, /^nineteen/), T0(20) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [3.4, T0(3) + 0.6, T0(4) + 0.6, T0(5) + 0.4, T0(6) + 1.0, T0(6) + 3.3, T0(7) + 0.3, T0(9) + 2.2, T0(13) + 1.2, T0(16) + 0.4, T0(17) + 2.5, T0(19) + 1.0, T0(20) + 0.5, T0(21) + 0.4]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  for (let j = 0; j < 5; j++) sfx.push({ t: T0(6) + 1.05 + 0.62 * j, type: 'thud' });
  sfx.push({ t: T0(1) + 2.1, type: 'thud' }, { t: T0(9) + 1.4, type: 'ding' }, { t: T0(16) + 0.2 + D(16) * 0.42, type: 'ding' }, { t: T0(17) + 2.4, type: 'thud' }, { t: T0(18) + 4.15, type: 'thud' });
  // framing check: exterior close shots must not be blocked by the city, drum or portico
  scene.updateMatrixWorld(true);
  const occ = [], porticoSet = new Set(); portico.traverse(o => porticoSet.add(o));
  scene.traverse(o => o.isMesh && o.castShadow && o.material && !o.material.transparent && occ.push(o));
  const occEarly = occ.filter(o => !porticoSet.has(o));
  [[[0.39 * 70, 22, 0.92 * 70], [10, 14, 26], 'S3'], [[-0.48 * 86, 14, 0.88 * 86], [-12, 14, 24], 'S2'], [[40, 6, 84], [0, 9, 49], 'S18'], [[34, 7, 118], [0, 20, 50], 'S20'], [[-130, 72, 200], [0, TOP + 5, 0], 'S19'], [[-30, 13, 122], [0, 10, 52], 'S0 end']]
    .forEach(([a, b, n]) => { if (!kit.isClear(['S18', 'S19', 'S20'].includes(n) ? occ : occEarly, a, b)) console.error('blocked shot', n); });
  // labels and bubbles always draw on top of geometry (coordinator rule)
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

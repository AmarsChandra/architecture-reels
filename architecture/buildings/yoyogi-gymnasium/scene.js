// Yoyogi National Gymnasium, Tokyo — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, grassTexture, paveTexture, waterTexture, roofTexture, concreteTexture, unitRod, setRod, swimmer, walker, goggles, medal } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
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

  // ---------------- dimensions (metres) ----------------
  const MX = 63, MH = 40, YL = 26, AX = 128, R = 60, RI = 36, EH = 12, SOFF = 9;
  const cableY = x => { const a = Math.abs(x); return a <= MX ? YL + (MH - YL) * (x / MX) ** 2 : Math.max(2, MH * (1 - (a - MX) / (AX - MX))); };
  const cableZ = (c, x) => { const a = Math.abs(x); return c * (a <= MX ? 1.2 + 2.4 * (1 - (x / MX) ** 2) : 1.2); };

  // ---------------- materials ----------------
  const concT = concreteTexture(11); concT.repeat.set(8, 2);
  const concMat = new THREE.MeshStandardMaterial({ map: concT, roughness: 0.9, side: THREE.DoubleSide });
  const mastTx = concreteTexture(17); mastTx.repeat.set(1, 6);
  const mastMat = new THREE.MeshStandardMaterial({ map: mastTx, roughness: 0.85 });
  const roofT = roofTexture();
  const roofMat = new THREE.MeshStandardMaterial({ map: roofT, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const cableMat = kit.mat(0x2a2f35, { metalness: 0.5, roughness: 0.4 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x3f6f9e, roughness: 0.8, side: THREE.DoubleSide });
  const glassMat = kit.mat(0x2b3c4c, { roughness: 0.2, metalness: 0.4 });

  // ---------------- world: grass, plaza, park, city, roads ----------------
  const gT = grassTexture(3, '#86a95e'); gT.repeat.set(400, 400);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: gT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pvT = paveTexture(5); pvT.repeat.set(300 / 9, 230 / 9);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(300, 230), new THREE.MeshStandardMaterial({ map: pvT, roughness: 0.95 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.03, 0); plaza.receiveShadow = true; scene.add(plaza);
  const ROADZ = 124;
  { const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 12), kit.mat(0x4a4d52)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.05, ROADZ); road.receiveShadow = true; scene.add(road);
    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 1400), kit.mat(0x4a4d52)); road2.rotation.x = -Math.PI / 2; road2.position.set(175, 0.05, 0); road2.receiveShadow = true; scene.add(road2);
    const dash = inst(scene, new THREE.BoxGeometry(3, 0.02, 0.25), kit.mat(0xf2efe6), 300, false); let i = 0;
    for (let x = -690; x < 690; x += 8) { dm.position.set(x, 0.07, ROADZ); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); dash.setMatrixAt(i++, dm.matrix); }
    for (let z = -560; z < 560 && i < 300; z += 8) { dm.position.set(175, 0.07, z); dm.rotation.set(0, Math.PI / 2, 0); dm.updateMatrix(); dash.setMatrixAt(i++, dm.matrix); }
    dash.count = i; dash.instanceMatrix.needsUpdate = true; }
  // city blocks around the park
  for (const [r, seed] of [[[-700, -700, 700, -300], 3], [[-700, 210, 700, 700], 5], [[-700, -300, -320, 210], 7], [[200, -300, 700, 110], 9]]) kit.city(scene, r, { seed, minH: 10, maxH: 95, cell: 22, fill: 0.85 });
  // Yoyogi park forest (instanced)
  { const r = rng(21), N = 1300, cr = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff), N, true), tr = inst(scene, new THREE.CylinderGeometry(0.25, 0.35, 1, 6), kit.mat(0x7a5a3a), N, false), col = new THREE.Color(); let n = 0;
    const TC = [0x5f9a4c, 0x6faa55, 0x4f8a45, 0x7fb35e];
    while (n < N) { let x, z; if (n < 800) { x = -300 + r() * 600; z = -290 + r() * 175; } else { x = -310 + r() * 620; z = -120 + r() * 340; if (Math.abs(x) < 158 && z > -118 && z < 118) continue; if (Math.hypot(x + 10, z - 172) < 42) continue; if (Math.abs(z - ROADZ) < 9 || Math.abs(x - 175) < 9) continue; }
      const s = 3 + r() * 3.5; dm.position.set(x, s * 0.9 + 1.5, z); dm.rotation.set(r(), r(), r()); dm.scale.set(s, s * 1.15, s); dm.updateMatrix(); cr.setMatrixAt(n, dm.matrix); cr.setColorAt(n, col.set(TC[n % 4]));
      dm.position.set(x, 1.2, z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 2.4, 1); dm.updateMatrix(); tr.setMatrixAt(n, dm.matrix); n++; }
    cr.instanceMatrix.needsUpdate = true; cr.instanceColor.needsUpdate = true; tr.instanceMatrix.needsUpdate = true; }
  // plaza trees + bollards
  { const r = rng(31); for (let k = 0; k < 22; k++) { const a = r() * TAU, d = 95 + r() * 20; const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d * 0.8; if (Math.abs(z) < 12) continue; kit.tree(scene, [x, 0, z], 1.4 + r() * 0.5); } }
  // cars
  const cars = []; { const r = rng(41); for (let k = 0; k < 22; k++) { const c = kit.car(scene, [0, 0, 0], style.PALETTE.cars[k % 7]); c.userData = { lane: k % 2, x0: r() * 1200, sp: 11 + r() * 6, road: k < 15 ? 0 : 1 }; cars.push(c); } }

  // ---------------- the main hall: two half-rings (stands + wall + rim + fans) ----------------
  const NR = 12, DR = (R - 3 - RI) / NR, DH = 0.85;
  const FAN_C = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47, 0xff9a3c, 0xd8d0c0, 0x2d6a8f];
  const halves = [1, -1].map(side => {
    const g = new THREE.Group(); scene.add(g);
    const phi0 = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const prof = [new THREE.Vector2(RI, 0), new THREE.Vector2(RI, 0.9)];
    for (let k = 0; k < NR; k++) { const r0 = RI + k * DR, y = 0.9 + k * DH; prof.push(new THREE.Vector2(r0 + DR, y)); prof.push(new THREE.Vector2(r0 + DR, y + DH)); }
    prof.push(new THREE.Vector2(R - 3, 0));
    const stands = new THREE.Mesh(new THREE.LatheGeometry(prof, 64, phi0, Math.PI), seatMat); stands.castShadow = stands.receiveShadow = true; g.add(stands);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R - 1, R - 1, EH - 0.4, 64, 1, true, phi0, Math.PI), concMat); wall.position.y = (EH - 0.4) / 2; wall.castShadow = wall.receiveShadow = true; g.add(wall);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.85, R - 0.85, 2.4, 64, 1, true, phi0, Math.PI), glassMat); band.position.y = 2.2; g.add(band);
    const rimPts = []; for (let j = 0; j <= 48; j++) { const p = phi0 + Math.PI * j / 48; rimPts.push(V3((R - 0.6) * Math.sin(p), EH, (R - 0.6) * Math.cos(p))); }
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts), 48, 0.7, 6), concMat); rim.castShadow = true; g.add(rim);
    // fans, row by row from the front
    const P = []; const r = rng(side > 0 ? 51 : 53);
    for (let k = 0; k < NR; k++) { const rr = RI + (k + 0.5) * DR, y = 0.9 + k * DH, n = Math.floor(Math.PI * rr / 0.85); for (let j = 0; j < n; j++) { if (r() < 0.06) continue; const p = phi0 + 0.03 + (Math.PI - 0.06) * (j + 0.5) / n; P.push([rr * Math.sin(p), y, rr * Math.cos(p), p, k]); } }
    const bodies = inst(g, new THREE.BoxGeometry(0.42, 0.62, 0.4), kit.mat(0xffffff), P.length, false), heads = inst(g, new THREE.SphereGeometry(0.15, 6, 5), kit.mat(0xd2a27a), P.length, false);
    const col = new THREE.Color(), rowStart = [];
    P.forEach(([x, y, z, p, k], i) => { if (rowStart[k] === undefined) rowStart[k] = i; dm.position.set(x, y + 0.36, z); dm.rotation.set(0, p, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); bodies.setMatrixAt(i, dm.matrix); bodies.setColorAt(i, col.set(FAN_C[Math.floor(r() * FAN_C.length)])); dm.position.y = y + 0.82; dm.updateMatrix(); heads.setMatrixAt(i, dm.matrix); });
    rowStart[NR] = P.length;
    bodies.instanceMatrix.needsUpdate = true; bodies.instanceColor.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
    return { side, g, bodies, heads, rowStart, nFans: P.length, fanP: P };
  });
  // floor deck, pools, lane ropes, diving tower
  kit.box(scene, [112, 0.3, 74], 0xe9e4da, [0, 0, 0]);
  const PX = 0, PL = 50, PW = 20;
  const wT = waterTexture(9); wT.repeat.set(5, 2);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(PL, PW), new THREE.MeshStandardMaterial({ map: wT, roughness: 0.25, metalness: 0.1 })); pool.rotation.x = -Math.PI / 2; pool.position.set(PX, 0.33, 0); pool.receiveShadow = true; scene.add(pool);
  const wT2 = waterTexture(19); wT2.repeat.set(1.5, 1.5);
  const dive = new THREE.Mesh(new THREE.PlaneGeometry(12, 14), new THREE.MeshStandardMaterial({ map: wT2, roughness: 0.25, metalness: 0.1 })); dive.rotation.x = -Math.PI / 2; dive.position.set(33, 0.33, 2); scene.add(dive);
  for (const [w, d, x, z] of [[PL + 1, 0.5, PX, PW / 2 + 0.25], [PL + 1, 0.5, PX, -PW / 2 - 0.25], [0.5, PW, PX - PL / 2 - 0.25, 0], [0.5, PW, PX + PL / 2 + 0.25, 0], [13, 0.5, 33, 9.25], [13, 0.5, 33, -5.25], [0.5, 14, 26.75, 2], [0.5, 14, 39.25, 2]]) kit.box(scene, [w, 0.18, d], 0xffffff, [x, 0.3, z]);
  const FLOAT_C = [0x2e6fd6, 0xf2c14e, 0xffffff, 0x2e6fd6];
  { const N = 7 * 100, fl = inst(scene, new THREE.SphereGeometry(0.13, 6, 4), kit.mat(0xffffff), N, false), col = new THREE.Color(); let i = 0;
    for (let k = 1; k < 8; k++) for (let j = 0; j < 100; j++) { dm.position.set(PX - PL / 2 + (j + 0.5) * PL / 100, 0.36, -PW / 2 + k * PW / 8); dm.rotation.set(0, 0, 0); dm.scale.set(1.6, 0.8, 0.8); dm.updateMatrix(); fl.setMatrixAt(i, dm.matrix); fl.setColorAt(i, col.set(FLOAT_C[(j >> 2) % 4])); i++; }
    fl.instanceMatrix.needsUpdate = true; fl.instanceColor.needsUpdate = true; }
  const LANEZ = k => -PW / 2 + (k + 0.5) * PW / 8;
  // starting blocks
  for (let k = 0; k < 8; k++) { kit.box(scene, [0.7, 0.7, 0.6], 0xffffff, [PX - PL / 2 - 0.9, 0.3, LANEZ(k)]); kit.box(scene, [0.72, 0.1, 0.62], 0x2e6fd6, [PX - PL / 2 - 0.9, 1.0, LANEZ(k)]); }
  // diving tower
  const TWX = 41.5;
  kit.box(scene, [2.4, 10.4, 3.4], 0, [TWX, 0.3, 2], { material: concMat });
  for (const [h, len] of [[3, 3.5], [5, 4], [7.5, 4.5], [10, 5]]) kit.box(scene, [len, 0.35, 2.2], 0xe9e4da, [TWX - len / 2 - 0.6, 0.3 + h, 2]);
  kit.box(scene, [0.1, 1.0, 2.2], 0xd8d0c0, [TWX - 1.2, 10.65, 3.05]);

  // swimmers
  const swimmers = []; for (let k = 0; k < 8; k++) swimmers.push(swimmer(kit, scene, k));
  const diver = swimmer(kit, scene, 3);

  // naive scheme: columns + flat slab
  const columns = []; for (const x of [-36, -18, 0, 18, 36]) for (const z of [-22, 0, 22]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1, 12), concMat); c.geometry.translate(0, 0.5, 0); c.position.set(x, 0.3, z); c.castShadow = true; scene.add(c); columns.push(c); }
  const slab = kit.box(scene, [104, 1.6, 74], 0, [0, 0, 0], { material: concMat, center: true });

  // masts
  const masts = [1, -1].map(side => {
    const g = new THREE.Group(); g.position.set(side * MX, 0, 0); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const geo = new THREE.CylinderGeometry(1.5, 2.6, MH, 4, 1); geo.rotateY(Math.PI / 4); geo.translate(0, MH / 2, 0);
    const m = new THREE.Mesh(geo, mastMat); m.castShadow = m.receiveShadow = true; inner.add(m);
    kit.box(inner, [3.6, 2.2, 4.4], 0, [0, MH - 0.6, 0], { material: mastMat });
    return { side, g, inner };
  });
  const lean = { k: 0 }, mastTop = (side, h = MH) => { const a = lean.k * 0.16; return V3(side * MX - side * Math.sin(a) * h, Math.cos(a) * h, 0); };
  const mastLean = () => masts.forEach(m => (m.inner.rotation.z = m.side * lean.k * 0.16));

  // main cables as segment rods (so they can unreel, sag and follow leaning masts)
  const NC = 36;
  const cables = [1, -1].map(c => Array.from({ length: NC }, () => unitRod(scene, 0.32, cableMat, 6)));
  const backs = [];
  for (const side of [1, -1]) for (const c of [1, -1]) backs.push({ side, c, m: unitRod(scene, 0.32, cableMat, 6) });
  const anchors = [1, -1].map(side => kit.box(scene, [14, 6, 11], 0x8f8a82, [side * AX, 0, 0]));
  const cablePt = (c, f, sagK) => { const L = mastTop(-1), Rr = mastTop(1); const b = 4 * f * (1 - f); return V3(lerp(L.x, Rr.x, f), lerp(L.y, Rr.y, f) - sagK * (MH - YL) * b, c * (1.2 + 2.4 * sagK * b)); };
  const setCables = (grow, sagK) => {
    cables.forEach((segs, ci) => { const c = ci ? -1 : 1; segs.forEach((m, j) => { // unreel from the +x mast
      const f0 = 1 - j / NC, f1 = 1 - (j + 1) / NC, k = clamp(grow * NC - j);
      if (k <= 0) { m.visible = false; return; } setRod(m, cablePt(c, f0, sagK), cablePt(c, f1, sagK), k * 1.02); }); });
  };
  // arrows (pull)
  const arrowMat = kit.mat(0xff7a3c, { emissive: 0x552200, emissiveIntensity: 0.6 });
  const mkArrow = () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3, 10), arrowMat); c.position.y = 3.6; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4, 8), arrowMat); st.position.y = 0.6; g.add(c, st); scene.add(g); return g; };
  const arrows = [mkArrow(), mkArrow(), mkArrow(), mkArrow()];

  // ---------------- roof skin (regenerated when the halves slide) ----------------
  const NI = 64, NU = 16;
  const roofs = [1, -1].map(side => {
    const nv = (NI + 1) * (NU + 1), pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
    for (let j = 0; j < NU; j++) for (let i = 0; i < NI; i++) { const a = j * (NI + 1) + i, b = a + 1, c = a + NI + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    for (let j = 0; j <= NU; j++) for (let i = 0; i <= NI; i++) { const v = j * (NI + 1) + i; uv[v * 2] = i / NI * 40; uv[v * 2 + 1] = j / NU * 3; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, roofMat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
    // hanging members drawn as dark lines on the skin
    const HI = []; for (let i = 0; i <= NI; i += 2) HI.push(i);
    const lpos = new Float32Array(HI.length * NU * 2 * 3), lgeo = new THREE.BufferGeometry(); lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    const lines = new THREE.LineSegments(lgeo, new THREE.LineBasicMaterial({ color: 0x313940 })); lines.frustumCulled = false; scene.add(lines);
    return { side, geo, pos, mesh, lines, lgeo, lpos, HI, nIdx: idx.length };
  });
  const roofPt = (side, s, i, j, out) => {
    const th = Math.PI * i / NI, cx = side * s, x = cx + R * Math.cos(th) * side;
    const cz = cableZ(side, x), ez = side * Math.max(R * Math.sin(th), Math.abs(cz) + 0.05), cy = cableY(x), u = j / NU;
    const L = Math.abs(ez - cz);
    out[0] = x; out[2] = lerp(cz, ez, u); out[1] = lerp(cy, EH - 1.0, u) - 0.085 * L * Math.sin(Math.PI * u) + 1.0 * u ** 6;
    return out;
  };
  let lastS = -1;
  const fillRoof = s => {
    if (Math.abs(s - lastS) < 1e-4) return; lastS = s;
    const p = [0, 0, 0];
    for (const rf of roofs) {
      for (let j = 0; j <= NU; j++) for (let i = 0; i <= NI; i++) { roofPt(rf.side, s, i, j, p); const v = (j * (NI + 1) + i) * 3; rf.pos[v] = p[0]; rf.pos[v + 1] = p[1]; rf.pos[v + 2] = p[2]; }
      rf.geo.attributes.position.needsUpdate = true; rf.geo.computeVertexNormals(); rf.geo.computeBoundingSphere();
      let q = 0; for (let j = 0; j < NU; j++) for (const i of rf.HI) for (const jj of [j, j + 1]) { const v = (jj * (NI + 1) + i) * 3; rf.lpos[q++] = rf.pos[v]; rf.lpos[q++] = rf.pos[v + 1] + 0.18; rf.lpos[q++] = rf.pos[v + 2]; }
      rf.lgeo.attributes.position.needsUpdate = true; rf.lgeo.computeBoundingSphere();
    }
    halves.forEach(h => (h.g.position.x = h.side * s));
  };
  fillRoof(SOFF);
  const setRoofReveal = (kLines, kSkin) => roofs.forEach(rf => {
    const ns = Math.floor(rf.nIdx / 3 * clamp(kSkin)) * 3; rf.geo.setDrawRange(0, ns); rf.mesh.visible = ns > 0;
    const nl = rf.HI.length * NU * 2, segPerRow = rf.HI.length * 2, rows = Math.ceil(NU * clamp(kLines)); rf.lgeo.setDrawRange(0, Math.min(nl, rows * segPerRow)); rf.lines.visible = kLines > 0.001;
  });
  // skylight strip between the two cables
  const sky = (() => { const N = 48, pos = [], idx = []; for (let i = 0; i <= N; i++) { const x = -MX + 3 + (2 * MX - 6) * i / N; for (const c of [1, -1]) pos.push(x, cableY(x) + 0.25, cableZ(c, x) * 0.92); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xfff0c8, emissiveIntensity: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); scene.add(m); return m; })();
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const shafts = []; for (let k = 0; k < 7; k++) { const x = -36 + k * 12; const h = cableY(x); const m = new THREE.Mesh(new THREE.CylinderGeometry(cableZ(1, x) * 0.8, cableZ(1, x) * 1.6, h, 10, 1, true), shaftMat); m.position.set(x, h / 2, 0); m.rotation.z = -0.12; scene.add(m); shafts.push(m); }

  // ---------------- traditional pavilion (eaves comparison) ----------------
  const PV = V3(104, 0, 44);
  const pav = new THREE.Group(); pav.position.copy(PV); pav.rotation.y = 0.35; scene.add(pav);
  { kit.box(pav, [8, 0.6, 8], 0xb8b0a0, [0, 0, 0]);
    for (const [x, z] of [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]]) kit.box(pav, [0.4, 3.4, 0.4], 0x7a3e2a, [x, 0.6, z]);
    kit.box(pav, [6.4, 0.4, 6.4], 0x7a3e2a, [0, 3.9, 0]);
    const NXr = 24, NZr = 8, pts = [], idx = [];
    for (let j = 0; j <= NZr; j++) for (let i = 0; i <= NXr; i++) { const sx = -1 + 2 * i / NXr, zz = -5.2 + 10.4 * j / NZr, a = Math.abs(sx); pts.push(sx * 5.4, 7.6 - 4.2 * a + 1.3 * a * a + 0.5 * a ** 8, zz); }
    for (let j = 0; j < NZr; j++) for (let i = 0; i < NXr; i++) { const a = j * (NXr + 1) + i, b = a + 1, c = a + NXr + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals();
    const rm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4d555c, roughness: 0.7, side: THREE.DoubleSide })); rm.castShadow = true; pav.add(rm);
    kit.box(pav, [0.6, 0.6, 10.6], 0x3a4046, [0, 7.4, 0]); }

  // ---------------- annex: one mast, spiral roof ----------------
  const AN = V3(-10, 0, 172);
  const annex = new THREE.Group(); annex.position.copy(AN); scene.add(annex);
  const anMast = new THREE.Group(); annex.add(anMast);
  { const geo = new THREE.CylinderGeometry(1.1, 2.0, 30, 4, 1); geo.rotateY(Math.PI / 4); geo.translate(0, 15, 0); const m = new THREE.Mesh(geo, mastMat); m.castShadow = true; anMast.add(m); kit.box(anMast, [2.6, 1.6, 2.6], 0, [0, 29.4, 0], { material: mastMat }); }
  const PHI = TAU * 0.86, ANI = 72, ANU = 10;
  const aT = f => { const p = f * PHI, rt = 1.6 + 5.5 * f; return V3(rt * Math.cos(p), 29 - 13 * f, rt * Math.sin(p)); };
  const aE = f => { const p = f * PHI, re = 17 + 10 * f; return V3(re * Math.cos(p), 6, re * Math.sin(p)); };
  const anRoof = (() => { const pos = [], uv = [], idx = [];
    for (let i = 0; i <= ANI; i++) { const f = i / ANI, T = aT(f), E = aE(f), L = T.distanceTo(E); for (let j = 0; j <= ANU; j++) { const u = j / ANU; const P = T.clone().lerp(E, u); P.y -= 0.09 * L * Math.sin(Math.PI * u) - 0.8 * u ** 6; pos.push(P.x, P.y, P.z); uv.push(i / ANI * 30, u * 2); } }
    for (let i = 0; i < ANI; i++) for (let j = 0; j < ANU; j++) { const a = i * (ANU + 1) + j, b = a + 1, c = a + ANU + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, roofMat); m.castShadow = m.receiveShadow = true; annex.add(m); m.userData.n = idx.length; return m; })();
  const anWall = (() => { const pos = [], idx = []; for (let i = 0; i <= ANI; i++) { const E = aE(i / ANI); const k = 0.97; pos.push(E.x * k, 0, E.z * k, E.x * k, 6, E.z * k); if (i < ANI) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, concMat); m.castShadow = true; annex.add(m); return m; })();
  const anTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, k) => aT(k / 24))), 60, 0.55, 6), cableMat); annex.add(anTube);
  const anBack = unitRod(annex, 0.3, cableMat, 6); setRod(anBack, V3(0, 29.5, 0), V3(-12, 0.5, -24));
  kit.box(annex, [5, 2, 5], 0, [-12, 0, -24], { material: concMat });
  { const ap = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshStandardMaterial({ map: (() => { const t = paveTexture(23); t.repeat.set(9, 9); return t; })(), roughness: 1 })); ap.rotation.x = -Math.PI / 2; ap.position.y = 0.04; annex.add(ap); }

  // ---------------- people walking in, workers, cranes ----------------
  const crowdIn = []; for (let k = 0; k < 36; k++) crowdIn.push(walker(kit, scene, k));
  const passers = []; for (let k = 0; k < 30; k++) passers.push(walker(kit, scene, k + 3));
  const workers = []; for (let k = 0; k < 8; k++) { const w = walker(kit, scene, k, 0xff9a3c); const hat = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6, 0, TAU, 0, Math.PI / 2), kit.mat(0xf2c14e)); hat.position.y = 1.74; w.userData.body.add(hat); workers.push(w); }
  const cranes = [kit.crane(scene, [-24, 74], 58, 52), kit.crane(scene, [26, -74], 58, 52)];
  // judges, podium
  const judges = []; for (let k = 0; k < 3; k++) { const j = walker(kit, scene, k + 4, [0x1f2a44, 0x3a3f47, 0x1f2a44][k]); judges.push(j); }
  const JT = V3(-13.2, 0.3, 16.4);
  const jtable = kit.box(scene, [2.5, 0.85, 0.8], 0xe9e4da, [JT.x, 0.3, JT.z]);
  const book = new THREE.Group(); book.position.set(JT.x - 0.2, 1.17, JT.z - 0.1); book.rotation.y = Math.PI / 2; scene.add(book);
  const pageL = kit.box(book, [0.5, 0.05, 0.36], 0xf6f2e8, [0, 0, -0.18]), pageR = new THREE.Group(); book.add(pageR); kit.box(pageR, [0.5, 0.05, 0.36], 0xf6f2e8, [0, 0, 0.18]);
  kit.box(book, [0.52, 0.03, 0.74], 0x2e6fd6, [0, -0.03, 0]);
  const PD = V3(-15.6, 0.3, 15.6);
  const podium = new THREE.Group(); podium.position.copy(PD); scene.add(podium);
  kit.box(podium, [1.6, 1.1, 1.6], 0xffffff, [0, 0, 0]); kit.box(podium, [1.6, 0.75, 1.6], 0xe9e4da, [0, 0, 1.6]); kit.box(podium, [1.6, 0.5, 1.6], 0xe9e4da, [0, 0, -1.6]);
  // finale bollard
  const GP = V3(78, 1.0, 58);
  const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.0, 14), kit.mat(0x8f8a82)); bollard.position.set(GP.x, 0.5, GP.z); bollard.castShadow = bollard.receiveShadow = true; scene.add(bollard);

  // ---------------- Gus ----------------
  const GS = 0.6;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gog = goggles(kit, gus);
  const med = medal(kit, gus); med.position.set(0.55, 0.95, 0); med.visible = false;
  const fold = (on = true) => gus.children.forEach(c => { if (c.userData.side) { if (on) c.rotation.x = 0.95 * c.userData.side; c.scale.set(on ? 0.9 : 1, 1, on ? 0.5 : 1); } });
  const dropMedal = new THREE.Group(); scene.add(dropMedal); const med2 = medal(kit, dropMedal);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    tokyo: lab('TOKYO 1964', { color: '#fff2c8' }), nocol: lab('NO COLUMNS', { color: '#ffd9a0' }),
    cols: lab('COLUMNS?', { color: '#ffd9a0' }), blocked: lab('BLOCKED VIEW', { color: '#ff9a7a' }),
    hang: lab('HANG IT', { color: '#c8ff8a' }), bridge: lab('LIKE A BRIDGE', { color: '#bfe3ff' }),
    masts: lab('2 MASTS'), span: lab('126 M APART', { color: '#ffcf7a' }),
    cable: lab('33 CM CABLES', { color: '#ffcf7a' }), pull: lab('PULL!', { color: '#ff9a7a' }), topple: lab('TOPPLE!', { color: '#ff9a7a' }),
    anchors: lab('ANCHORS', { color: '#c8ff8a' }), skin: lab('STEEL SKIN', { color: '#d6dde6' }), eaves: lab('CURVED EAVES', { color: '#fff2c8' }),
    skylight: lab('SKYLIGHT', { color: '#fff2c8' }), doors: lab('NO DOORS?', { color: '#ff9a7a' }), slide: lab('SLIDE APART', { color: '#c8ff8a' }),
    shell: lab('SEASHELL', { color: '#fff2c8' }), open: lab('2 OPENINGS', { color: '#c8ff8a' }),
    free: lab('FREESTYLE', { color: '#bfe3ff' }), any: lab('ANY STYLE', { color: '#c8ff8a' }),
    tange: lab('KENZO TANGE', { color: '#fff2c8' }), years: lab('UNDER 2 YEARS', { color: '#ffcf7a' }),
    annex: lab('ANNEX', { color: '#bfe3ff' }), one: lab('1 MAST', { color: '#ffcf7a' }),
    seats: lab('~13,000 SEATS', { color: '#ffcf7a' }), record: lab('RECORD ROOF', { color: '#fff2c8' }),
    title: lab('YOYOGI GYMNASIUM'), sub: lab('Tokyo, Japan'), sub2: lab('Built for 1964', { color: '#fff2c8' }),
  };
  const B = { gold: kit.bubble(scene, 'Gold!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), B.gold, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const tokT = 0.1, nocolT = wt(/column/i, 0, 1.0);
  const flatT = wt(/flat/i, 1, 1.5), forT = wt(/forest/i, 1, 2.3);
  const blkT = wt(/blocks/i, 2, 2.0);
  const hangT = wt(/hang/i, 3, 1.0), brT = wt(/suspension/i, 3, 2.3);
  const mastT = wt(/masts/i, 4, 0.6), spanT = wt(/126|hundred/i, 4, 1.5);
  const slingT = wt(/sling/i, 5, 0.5), cabT = wt(/33|thirty/i, 5, 2.2);
  const pullT = wt(/pull/i, 6, 1.6), topT = wt(/topple/i, 6, 3.6);
  const pastT = wt(/past/i, 7, 1.8), ancT = wt(/anchors/i, 7, 3.5);
  const skinT = wt(/skin/i, 8, 1.8);
  const eavT = wt(/eaves/i, 8 + 1, 1.2);
  const skyT = wt(/skylight/i, 10, 2.2);
  const doorT = wt(/doors/i, 11, 1.4), slideT = wt(/slide/i, 11, 2.4);
  const openT = wt(/openings/i, 12, 1.6), shellT = wt(/seashell/i, 12, 2.8);
  const freeT = wt(/freestyle/i, 13, 0.6), flyT = wt(/flies/i, 13, 3.1);
  const ruleT = wt(/rules/i, 14, 0.8), anyT = wt(/any/i, 14, 1.8), goldT = wt(/gold/i, 14, 3.4);
  const tangeT = wt(/kenzo/i, 15, 1.3), yrT = wt(/years/i, 15, 3.6);
  const annexT = wt(/annex/i, 16, 1.2), oneT = wt(/single/i, 16, 2.9);
  const seatT = wt(/13|thirteen/i, 17, 0.8), recT = wt(/largest/i, 17, 3.4);
  const GOLD0 = T0(18);

  let skyTex = scene.background;
  on(t => {
    const gold = prog(t, GOLD0 - 0.3, 1.4);
    setGolden(gold);
    sun.intensity = 2.6; hemi.intensity = 1.5 - 0.5 * gold;
    const interior = IN(t, 10, 11) || IN(t, 13, 15) || IN(t, 17, 18) || t < T0(4);
    const focus = IN(t, 16, 17) ? AN : V3(0, 0, 0);
    sun.target.position.copy(focus); sun.position.set(focus.x + 90 + 120 * gold, 170 - 110 * gold, focus.z + 120);
    wT.offset.set(t * 0.06, t * 0.02); wT2.offset.set(-t * 0.04, t * 0.03);

    // cars
    cars.forEach(c => { const U = c.userData, d = ((U.x0 + t * U.sp) % 1200) - 600; if (U.road === 0) { c.position.set(U.lane ? d : -d, 0.05, ROADZ + (U.lane ? 2.6 : -2.6)); c.rotation.y = U.lane ? 0 : Math.PI; } else { c.position.set(175 + (U.lane ? 2.6 : -2.6), 0.05, U.lane ? d : -d); c.rotation.y = U.lane ? -Math.PI / 2 : Math.PI / 2; } });

    // ---- naive scheme
    const colOn = t >= T0(1) && t < T0(4);
    columns.forEach((c, k) => { c.visible = colOn; if (!colOn) return; let h = 21 * pk(t, T0(1) + 0.15 + k * 0.05, 0.5); if (t >= T0(3)) h *= 1 - prog(t, hangT, 1.0, ease.in); c.scale.set(1, Math.max(0.01, h), 1); c.visible = h > 0.02; });
    slab.visible = colOn && t >= forT - 0.4;
    if (slab.visible) { let y = lerp(70, 21.3 + 0.8, prog(t, forT - 0.4, 0.6, ease.in)); if (t >= T0(3)) y += 110 * prog(t, hangT - 0.3, 1.6, ease.in); slab.position.y = y; slab.rotation.z = t >= T0(3) ? 0.3 * prog(t, hangT - 0.3, 1.6) : 0; }

    // ---- masts
    const mk = t < T0(4) ? 0 : prog(t, T0(4) + 0.1, 1.3, ease.back);
    masts.forEach((m, k) => { m.g.visible = mk > 0.001; m.g.scale.set(1, Math.max(0.001, mk), 1); });
    lean.k = IN(t, 6, 7) ? prog(t, pullT - 0.2, 1.6, ease.inOut) : IN(t, 7, 8) ? 1 - prog(t, ancT + 0.1, 0.7, ease.out) : 0;
    if (IN(t, 7, 8) && t < pastT - 0.3) lean.k = 1;
    mastLean();
    // ---- cables
    const cg = t < T0(5) ? 0 : t < T0(6) ? prog(t, slingT - 0.1, 2.0, ease.inOut) : 1;
    const sagK = 1 - 0.25 * lean.k;
    setCables(cg, sagK);
    // dimension line
    // backstays & anchors
    const bk = t < T0(7) ? 0 : prog(t, pastT, ancT - pastT, ease.inOut);
    backs.forEach(b => { const top = mastTop(b.side); setRod(b.m, top, V3(b.side * (AX - 3), 3.6, b.c * 1.2), bk); });
    anchors.forEach(a => { const k = t < T0(7) ? 0 : prog(t, T0(7) + 0.3, 0.6, ease.in); a.visible = k > 0.001; a.position.y = 30 * (1 - k); });
    // arrows
    arrows.forEach((g, k) => { const side = k < 2 ? 1 : -1, on6 = IN(t, 6, 7) && t > pullT - 0.2; g.visible = on6; if (!on6) return; const top = mastTop(side); g.position.set(top.x - side * (9 + 2 * Math.sin(t * 9)), top.y - 4 - (k % 2) * 10, (k % 2 ? -1 : 1) * 4); g.rotation.set(0, 0, side * Math.PI / 2); g.scale.setScalar(pk(t, pullT - 0.2 + k * 0.08) * 2.0); });

    // ---- roof
    let s = SOFF;
    if (IN(t, 11, 12)) s = SOFF * prog(t, slideT - 0.3, 1.3, ease.inOut);
    fillRoof(s);
    let rl = 0, rs = 0;
    if (t >= T0(8)) { rl = prog(t, T0(8) + 0.2, 1.0, ease.linear); rs = prog(t, skinT - 0.5, 2.0, ease.inOut); }
    if (IN(t, 15, 16)) { rl = prog(t, T0(15) + 0.1, 1.2, ease.linear); rs = prog(t, T0(15) + 0.5, D(15) - 1.2, ease.inOut); }
    setRoofReveal(rl, rs);
    roofs.forEach(rf => (rf.mesh.castShadow = !interior));
    sky.visible = t >= T0(8) && rs > 0.6;
    shafts.forEach((m, k) => { m.visible = IN(t, 10, 11) || IN(t, 17, 18); m.material.opacity = 0.08 + 0.03 * Math.sin(t * 2 + k); });
    pav.visible = t >= T0(9) - 0.05;
    if (IN(t, 9, 10)) pav.scale.setScalar(Math.max(0.001, pk(t, T0(9) + 0.1, 0.6))); else pav.scale.setScalar(1);

    // ---- swimmers: lanes (hook, interior shots), blocks (gag)
    swimmers.forEach((sw, k) => {
      const z = LANEZ(k), U = sw.userData;
      if (IN(t, 13, 14)) {
        if (k === 3) { sw.visible = false; return; }
        sw.visible = true; const d = prog(t, flyT, 0.6, ease.linear);
        if (t < flyT) { sw.position.set(PX - PL / 2 - 0.9, 1.05, z); U.stand(1); sw.rotation.set(0, 0, 0); U.arms.forEach(a => (a.rotation.z = -Math.PI / 2 + 0.15 * Math.sin(t * 5 + k))); }
        else { const x = PX - PL / 2 - 0.9 + d * 3.5 + Math.max(0, t - flyT - 0.6) * 1.8; sw.position.set(x, lerp(1.05, 0.35, d) + 0.6 * Math.sin(Math.PI * d), z); U.stand(1 - d); U.stroke(t, 8); }
        return;
      }
      sw.visible = t < T0(4) || IN(t, 10, 11) || IN(t, 17, 18);
      if (!sw.visible) return;
      U.stand(0);
      const sp = 1.7 + 0.25 * k, x = PX - PL / 2 + 1 + ((t * sp + k * 7.3) % (PL - 2));
      sw.position.set(x, 0.34, z); sw.rotation.set(0, 0, 0); U.stroke(t, 6 + k * 0.4);
    });
    // diver: loops from the ten-metre board
    diver.visible = t < T0(4) || IN(t, 10, 11);
    if (diver.visible) { const per = 2.2, ph = ((t + 0.6) % per) / per, U = diver.userData; const bx = TWX - 5.4, by = 10.65;
      if (ph < 0.3) { diver.position.set(bx, by, 2); U.stand(1); diver.rotation.set(0, 0, 0); U.arms.forEach(a => (a.rotation.z = Math.PI / 2)); }
      else { const f = (ph - 0.3) / 0.7, x = lerp(bx, 33, f), y = by + 2.2 * Math.sin(f * Math.PI * 0.6) - by * f * f; diver.position.set(x, Math.max(0.2, y), 2); U.stand(1); diver.rotation.set(0, 0, Math.PI * 1.1 * f); U.arms.forEach(a => (a.rotation.z = Math.PI / 2)); diver.visible = y > -0.5; } }
    // fans fill (S17)
    halves.forEach(h => { let n = h.nFans; if (IN(t, 17, 18)) { const rows = NR * prog(t, T0(17) + 0.1, seatT - T0(17) + 1.2, ease.linear); const r0 = Math.floor(rows); n = r0 >= NR ? h.nFans : h.rowStart[r0] + Math.floor((h.rowStart[r0 + 1] - h.rowStart[r0]) * (rows - r0)); } h.bodies.count = n; h.heads.count = n; });

    // ---- people streaming into the two openings (S12, S18)
    { const on = IN(t, 9, 10) || t >= T0(19), C = IN(t, 9, 10) ? V3(112, 0, 52) : GP, bg = IN(t, 9, 10) ? V3(-0.8, 0, -0.6) : V3(-0.84, 0, -0.54), pp = V3(-bg.z, 0, bg.x);
      passers.forEach((p, k) => { p.visible = on; if (!on) return; const dir = k % 2 ? 1 : -1, off = (((t * 1.8 + k * 3.7) % 26) - 13) * dir, dist = 3.5 + k * 0.55;
        p.position.set(C.x + bg.x * dist + pp.x * off, 0, C.z + bg.z * dist + pp.z * off); p.rotation.y = Math.atan2(-pp.z * dir, pp.x * dir); p.userData.walk(t, true, 8); }); }
    crowdIn.forEach((p, k) => { const on12 = IN(t, 12, 13) || t >= T0(18); p.visible = on12; if (!on12) return; const side = k % 2 ? 1 : -1, f = ((t * 0.045 + k * 0.137) % 1);
      const A = V3(side * 125, 0, -side * 45), Bp = V3(side * 58, 0, -side * 5); const P = A.clone().lerp(Bp, f); P.z += Math.sin(k * 2.1) * 4; P.x += Math.cos(k * 1.7) * 3;
      p.position.copy(P); p.rotation.y = Math.atan2(-(Bp.z - A.z), Bp.x - A.x); p.userData.walk(t, true); });
    // ---- construction (S15)
    const c15 = IN(t, 15, 16);
    cranes.forEach((c, k) => { c.group.visible = c15; if (!c15) return; const a = t * 1.6 + k * 2; c.aim(lerp(-20, 20, (Math.sin(a) + 1) / 2) * (k ? -1 : 1), 14 + 6 * Math.sin(t * 3 + k), (k ? -1 : 1) * (30 + 10 * Math.cos(a))); });
    workers.forEach((w, k) => { w.visible = c15; if (!c15) return; const a = k * 0.8 + t * 0.35 * (k % 2 ? 1 : -1); w.position.set(Math.cos(a) * 62, 0, Math.sin(a) * 62); w.rotation.y = -a + (k % 2 ? -Math.PI : 0); w.userData.walk(t, true, 9); });
    // ---- annex
    annex.visible = t >= T0(16) - 0.05;
    if (annex.visible) { const am = t < T0(17) ? prog(t, T0(16) + 0.05, 1.0, ease.back) : 1; anMast.scale.set(1, Math.max(0.001, am), 1);
      const ar = t < T0(17) ? prog(t, annexT, oneT - annexT + 0.8, ease.inOut) : 1; anRoof.geometry.setDrawRange(0, Math.floor(anRoof.userData.n / 6 * ar) * 6); anRoof.visible = ar > 0.001;
      anWall.scale.set(1, Math.max(0.001, ar), 1); anTube.visible = ar > 0.05; anBack.visible = am > 0.9; }
    // ---- judges + podium (S14)
    const j14 = IN(t, 14, 15);
    judges.forEach((j, k) => { j.visible = j14; if (!j14) return; j.position.set(JT.x - 0.8 + k * 0.8, 0.3, JT.z + 0.75); j.rotation.y = Math.PI / 2; j.userData.walk(t, false); if (k === 1) j.userData.arms[0].rotation.x = 0, j.userData.arms[0].rotation.z = -1.2 + 0.2 * Math.sin(t * 6); });
    jtable.visible = book.visible = podium.visible = j14;
    pageR.rotation.x = j14 ? -Math.PI * (0.5 + 0.5 * Math.sin(Math.min(1, prog(t, ruleT, 1.2)) * Math.PI * 3)) * (t < anyT ? 1 : 0) : 0;

    // ---- Gus
    let gOn = false; gog.visible = false; med.visible = false; dropMedal.visible = false; fold(false);
    if (IN(t, 13, 14)) {
      gOn = true; gog.visible = true; gus.scale.setScalar(GS);
      const bx = PX - PL / 2 - 0.9, z = LANEZ(3);
      if (t < flyT) { gus.position.set(bx, 1.05 + 0.05 * Math.abs(Math.sin(t * 7)), z); gus.rotation.set(0, 0, 0); fold(); }
      else { const f = clamp((t - flyT) / 1.1), x = bx + f * (PL + 0.4); gus.position.set(x, 1.05 + 0.6 * Math.sin(Math.PI * Math.min(1, f * 1.4)) * (f < 0.98 ? 1 : 0) + (f >= 1 ? -0.73 : 0) * prog(t, flyT + 1.1, 0.3), z); gus.rotation.set(0, 0, f < 1 ? -0.15 : 0); gus.userData.flap(t, f < 1); if (f >= 1) fold(); }
    }
    if (IN(t, 14, 15)) {
      gOn = true; gog.visible = true; gus.scale.setScalar(GS);
      gus.position.set(PD.x, PD.y + 1.1 + 0.04 * Math.abs(Math.sin(t * 5)), PD.z); gus.rotation.set(0, -0.9 + 0.15 * Math.sin(t * 2), 0); fold();
      const md = prog(t, goldT - 0.6, 0.6, ease.in);
      if (t >= goldT - 0.6 && md < 1) { dropMedal.visible = true; dropMedal.position.set(PD.x, PD.y + 1.1 + 0.95 * GS + 4 * (1 - md), PD.z); dropMedal.rotation.y = gus.rotation.y + (1 - md) * 6; dropMedal.scale.setScalar(GS); }
      med.visible = md >= 1;
      if (md >= 1) { const hop = Math.abs(Math.sin((t - goldT) * 9)) * 0.15 * (1 - prog(t, goldT + 0.4, 0.8)); gus.position.y += hop; gus.userData.flap(t, hop > 0.04); if (hop <= 0.04) fold(); }
    }
    if (t >= T0(19)) {
      gOn = true; med.visible = true; gus.scale.setScalar(GS);
      const k = prog(t, T0(19), 0.7, ease.out);
      gus.position.set(GP.x + lerp(2.5, 0, k), GP.y + lerp(2.0, 0, k), GP.z + lerp(-1.5, 0, k));
      const bob = t > T0(19) + 1.0 && t < T1(19) - 0.8 ? Math.sin((t - T0(19) - 1.0) * 6) * 0.12 : 0;
      const ca = lerp(FIN_A0, FIN_A1, clamp((t - T0(19)) / (timing.duration - T0(19)))) + 0.4;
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
    shown(Lb.tokyo, t, tokT, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.nocol, t, nocolT - 0.1, T0(1), 0, T2, 0.1, cam);
    shown(Lb.cols, t, forT - 0.2, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.blocked, t, blkT - 0.1, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.hang, t, hangT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.bridge, t, brT - 0.1, T0(4), 0, T2, 0.1, cam);
    shown(Lb.masts, t, mastT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.span, t, spanT - 0.1, T0(5), 0, T2, 0.1, cam);
    shown(Lb.cable, t, cabT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.pull, t, pullT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.topple, t, topT - 0.1, T0(7), 0, T2, 0.1, cam);
    shown(Lb.anchors, t, ancT - 0.2, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.skin, t, skinT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.eaves, t, eavT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.skylight, t, skyT - 0.2, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.doors, t, doorT - 0.2, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.slide, t, slideT - 0.1, T0(12), 0, T2, 0.1, cam);
    shown(Lb.open, t, openT - 0.2, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.shell, t, shellT - 0.1, T0(13), 0, T2, 0.1, cam);
    shown(Lb.free, t, freeT - 0.1, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.any, t, anyT - 0.1, T0(15), 0, TOP, 0.1, cam);
    if (t >= goldT + 0.1 && t < T0(15)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.9, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.gold, cam, clamp(hx * ASP + 0.05, -0.75, 0.25), clamp(hy * 1.78 + 0.1, 0.3, 0.55), fit(B.gold, 0.09), pk(t, goldT + 0.1)); } else B.gold.visible = false;
    shown(Lb.tange, t, tangeT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.years, t, yrT - 0.2, T0(16), 0, T2, 0.1, cam);
    shown(Lb.annex, t, annexT - 0.1, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.one, t, oneT - 0.1, T0(17), 0, T2, 0.1, cam);
    shown(Lb.seats, t, seatT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.record, t, recT - 0.1, T0(18), 0, T2, 0.1, cam);
    shown(Lb.title, t, T0(18) + 0.4, T0(19), 0, 1.28, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 0.9, T0(19), 0, 0.9, 0.065, cam);
    shown(Lb.sub2, t, T0(18) + 1.4, T0(19), 0, 0.62, 0.055, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const span = (i, j) => T0(j) - T0(i);
  const orb = (cx, cy, cz, a, r, y, ly) => ({ pos: [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r], look: [cx, ly, cz] });
  // S0 hook: fast skim along a lane rope past swimmers, toward the diving tower
  dir.follow(0, (t, u) => { const x = lerp(-31, 23, u), z = -PW / 2 + 3 * PW / 8 + 0.42 + Math.sin(t * 2.3) * 0.12; const ang = lerp(0.85, 0.08, u) + 0.42 * Math.sin(t * 2.8); return { pos: [x, 0.72 + Math.sin(t * 3.4) * 0.12, z], look: [x + Math.cos(ang) * 8, lerp(1.2, 6, ease.in(u)), z + Math.sin(ang) * 8] }; });
  // S1 columns rise, slab drops: orbit from above the stands
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return orb(-4, 0, 0, lerp(2.2, 1.5, k), lerp(50, 42, k), lerp(12, 17, k), lerp(6, 10, k)); });
  // S2-S3 seat height in the stands: columns slide across the view; then slab lifts
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(clamp((t - T0(2)) / span(2, 4))); return { pos: [lerp(-24, 12, k), lerp(5.5, 8, k), 30], look: [lerp(14, 34, k), lerp(5, 22, ease.inOut(k)), 2] }; });
  // S4 masts rise: low at the base of the +x mast, rising to show both
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(84, 112, k), lerp(3, 30, k), lerp(20, 42, k)], look: [lerp(63, -12, k), lerp(14, 22, k), 0] }; });
  // S5-S6 at the mast top as cables unreel, then pull back to see the lean
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(clamp((t - T0(5)) / span(5, 7))); return { pos: [lerp(76, 92, k), lerp(46, 36, k), lerp(16, 46, k)], look: [lerp(48, 10, k), lerp(36, 26, k), 0] }; });
  // S7 anchors: low near the +x anchor block, looking up the backstay
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(150, 146, k), lerp(4, 9, k), lerp(26, 30, k)], look: [lerp(127, 112, k), lerp(5, 20, k), 0] }; });
  // S8 the roof skin drapes down
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(34, 8, k), lerp(48, 40, k), lerp(70, 64, k)], look: [lerp(10, -4, k), lerp(18, 14, k), 12] }; });
  // S9 eaves: low behind the pavilion, roof profile beyond
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(130, 113, k), lerp(3.5, 6, k), lerp(74, 61, k)], look: [lerp(76, 50, k), lerp(13, 18, k), lerp(18, 8, k)] }; });
  // S10 inside, looking up at the skylight
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-24, 8, k), lerp(3, 7, k), lerp(14, 10, k)], look: [lerp(-8, 22, k), lerp(20, 24, k), 0] }; });
  // S11-S12 top view: halves slide apart, then drop into a high orbit
  dir.follow(T0(11), (t, u) => { const k = clamp((t - T0(11)) / span(11, 13)); if (t < T0(12)) { const kk = clamp((t - T0(11)) / span(11, 12)), yaw = lerp(0.2, 0.9, kk); return { pos: [Math.sin(yaw) * 6, lerp(185, 165, kk), Math.cos(yaw) * 6], look: [0, 0, 0] }; }
    const kk = ease.cruise(clamp((t - T0(12)) / span(12, 13))); return orb(0, 0, 0, lerp(0.9, 1.6, kk), lerp(10, 115, kk), lerp(160, 80, kk), lerp(0, 6, kk)); });
  // S13 Gus race: beside the blocks, then tracking him over the lane
  dir.follow(T0(13), (t, u) => { const gx = gus.visible ? gus.position.x : PX - PL / 2; const z = LANEZ(3); const k = ease.cruise(u); return { pos: [gx + lerp(2.6, 3.2, k), lerp(2.2, 2.5, k), z - lerp(3.4, 4.0, k)], look: [gx + 0.6, 1.7, z] }; });
  // S14 podium + judges
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-13.4, -14.9, k), lerp(2.4, 2.15, k), lerp(12.0, 12.6, k)], look: [lerp(-14.2, -14.6, k), 1.65, 16.1] }; }, 58);
  // S15 construction timelapse orbit
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return orb(0, 0, 0, lerp(0.3, 1.2, k), lerp(110, 92, k), lerp(30, 52, k), 14); });
  // S16 annex rises: low by the mast, orbit up
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return orb(AN.x, 0, AN.z, lerp(-2.2, -1.4, k), lerp(34, 52, k), lerp(3, 26, k), lerp(14, 10, k)); });
  // S17 inside: stands fill, look up to the roof
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-18, 10, k), lerp(2.5, 9, k), lerp(-4, 2, k)], look: [lerp(-6, 18, k), lerp(5, 22, k), 40] }; });
  // S18 golden reveal orbit
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); return orb(0, 0, 0, lerp(0.35, 1.05, k), lerp(150, 125, k), lerp(26, 40, k), 14); });
  // S19 Gus on the bollard; camera moves toward and around him (never away)
  const FIN_A0 = 1.55, FIN_A1 = 0.45, FIN_E = 0.12;
  dir.follow(T0(19), (t, u) => {
    const G = GP.clone(); G.y += 0.36;
    const k = ease.linear(u), d = lerp(2.85, 2.55, k), a = lerp(FIN_A0, FIN_A1, k), e = lerp(0.34, FIN_E, ease.out(k));
    const fw = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 0.26 * d, 0)).toArray() };
  });

  const punchT = [2.52, nocolT, forT, blkT, hangT, mastT, spanT, cabT, pullT, topT, ancT, skinT, eavT, skyT, doorT, slideT, shellT, freeT, anyT, goldT, yrT, oneT, seatT, recT, T0(18) + 0.4];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tokT, nocolT, forT, blkT, hangT, brT, mastT, spanT, cabT, pullT, topT, ancT, skinT, eavT, skyT, doorT, slideT, openT, shellT, freeT, anyT, tangeT, yrT, annexT, oneT, seatT, recT, T0(18) + 0.4, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: forT + 0.2, type: 'thud' }, { t: T0(7) + 0.9, type: 'thud' }, { t: T0(4) + 1.0, type: 'thud' }, { t: goldT, type: 'ding' }, { t: flyT + 1.1, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o !== plaza && o.geometry && o.visible) occ.push(o); });
  { const G = GP.clone(); G.y += 0.36; const a = FIN_A1; const p = G.clone().add(V3(Math.sin(a) * 2.55, 0.3, Math.cos(a) * 2.55)); if (!kit.isClear(occ.filter(o => o !== bollard && !gus.getObjectById(o.id)), p.toArray(), G.toArray(), 0.3)) console.error('yoyogi: finale shot blocked'); }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

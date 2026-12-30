// Dogtrot house — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Farm clearing at the origin, pine forest around it. Pen A (first cabin) centred x = -4.5, pen B x = +4.5,
// each 6 x 6 m (about 20 ft); open breezeway x in [-1.5, 1.5]; front of the house faces +z (the yard).
import { instBoxes, puffs, folk, withFollow, placeHud, logTex, stoneTex, shakeTex, grassTex, dirtTex, boardTex, dog } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0;
  const T1 = i => (S[i + 1] ? S[i + 1].t0 : END + 1);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < T1(i) ? w.s : T0(i) + d; };
  const inS = (t, a, b = a) => t >= T0(a) && t < T1(b);
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  scene.fog.near = 120; scene.fog.far = 900;
  camera.near = 0.05; camera.far = 3000; camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const wSteamy = wAt(/^steam/i, 0, 1.6), wLogs0 = wAt(/^logs/i, 0, 3.3);
  const wEarly = wAt(/^1800|^eighteen|^early/i, 1, 0.5), wPen1 = wAt(/^pen/i, 1, 4.5), wCabin1 = wAt(/^cabin/i, 1, 2.8);
  const wWall = wAt(/^wall/i, 2, 1.0), wHaul = wAt(/^haul/i, 2, 3.2);
  const wTwenty = wAt(/^20|^twenty/i, 3, 1.3), wSqueezed = wAt(/^squeez/i, 3, 3.2);
  const wSecond = wAt(/^second/i, 4, 2.2);
  const wDash = wAt(/^dash/i, 5, 2.5), wRain = wAt(/^rain/i, 5, 3.1);
  const wRoof = wAt(/^roof/i, 6, 1.9), wOpen6 = wAt(/^open/i, 6, 4.4);
  const wTunnel = wAt(/^tunnel/i, 7, 2.5), wBreezes = wAt(/^breez/i, 7, 3.5);
  const wCoolest = wAt(/^coolest/i, 8, 2.5);
  const wWorks = wAt(/^works/i, 9, 0.5), wSleeps = wAt(/^sleeps/i, 9, 1.9), wLiving = wAt(/^living/i, 9, 3.8);
  const wDogs10 = wAt(/^dogs/i, 10, 0.5), wFlop = wAt(/^flop/i, 10, 0.9), wName = wAt(/^dog$|^dogtrot|^trot/i, 10, 3.9);
  const wTwig = wAt(/^twig/i, 11, 1.0), wFar = wAt(/^far/i, 11, 1.8), wFetch = wAt(/^fetch/i, 11, 3.4);
  const wTrot12 = wAt(/^trotting/i, 12, 0.6), wLog12 = wAt(/^log/i, 12, 3.2);
  const ARR = Math.min(wLog12 - 0.2, T0(12) + 2.0); // dogs arrive at Gus with the log
  const wCooking = wAt(/^cooking/i, 13, 1.2), wSleeping = wAt(/^sleeping/i, 13, 2.5), wFire = wAt(/^fire/i, 13, 3.8);
  const wChimney = wAt(/^chimney/i, 14, 1.0), wEnds = wAt(/^ends/i, 14, 3.0);
  const wBoarded = wAt(/^boarded/i, 15, 1.1), wHall = wAt(/^hall/i, 15, 3.8);
  const wArch = wAt(/^architect/i, 16, 1.5), wNew = wAt(/^new/i, 16, 3.6);

  // ---------------- materials ----------------
  const logT = logTex(3); logT.repeat.set(3, 1);
  const logMat = new THREE.MeshStandardMaterial({ map: logT, roughness: 0.9 });
  const logT2 = logTex(11, [150, 110, 70]); logT2.repeat.set(3, 1);
  const logMat2 = new THREE.MeshStandardMaterial({ map: logT2, roughness: 0.9 });
  const shakeT = shakeTex(9); const roofMat = new THREE.MeshStandardMaterial({ map: shakeT, roughness: 0.95, side: THREE.DoubleSide });
  const stoneT = stoneTex(5); const stoneMat = new THREE.MeshStandardMaterial({ map: stoneT, roughness: 0.95 });
  const boardT = boardTex('#c9a878', 4); const boardMat = new THREE.MeshStandardMaterial({ map: boardT, roughness: 0.85, side: THREE.DoubleSide });
  const floorT = boardTex('#a88458', 6); floorT.repeat.set(3, 3); const floorMat = new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.9 });
  const chinkMat = kit.mat(0xd8c9a8, { roughness: 1 });
  const solids = [];

  // log geometry: unit length along x, UVs swapped so the grain runs along the log
  const logGeo = (() => { const g = new THREE.CylinderGeometry(0.17, 0.17, 1, 10, 1); g.rotateZ(Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, u); } return g; })();

  // ---------------- ground, forest, hills ----------------
  { const gt = grassTex(7); gt.repeat.set(260, 260);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
    const dt = dirtTex(8); dt.repeat.set(8, 8);
    const yard = new THREE.Mesh(new THREE.CircleGeometry(17, 40), new THREE.MeshStandardMaterial({ map: dt, roughness: 1 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, 2); yard.receiveShadow = true; scene.add(yard); }
  const HA = new THREE.Vector3(-110, 0, 62), HB = new THREE.Vector3(-14, 0, 14);
  const segDist = (x, z, A, B) => { const ax = B.x - A.x, az = B.z - A.z; const k = clamp(((x - A.x) * ax + (z - A.z) * az) / (ax * ax + az * az)); return Math.hypot(x - A.x - ax * k, z - A.z - az * k); };
  const SPOTS = [[-40, -26], [44, -30], [-50, 12], [50, 14], [-14, -50], [20, -50], [-36, 40], [38, 42], [0, 58], [-66, -12], [68, -8]].filter(([x, z]) => segDist(x, z, HA, HB) > 14);
  // vegetable rows + corn behind, split-rail fence
  { const R = [], C = [], cr = rng(4);
    for (let r = 0; r < 7; r++) for (let x = -16; x < 16; x += 0.7) R.push({ p: [x + cr() * 0.2, 0.18, -22 - r * 1.4], s: [0.45, 0.36, 0.45], ry: cr() * 3, c: r % 2 ? 0x5f9a44 : 0x4f8a3a });
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1 }), R);
    for (let r = 0; r < 6; r++) for (let x = 18; x < 34; x += 0.8) C.push({ p: [x + cr() * 0.3, 1.0, -6 - r * 1.2 + cr() * 0.3], s: [0.12, 2.0 + cr() * 0.4, 0.12], c: 0x8aa84a });
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1 }), C);
    const F = []; const fr = rng(12);
    for (let a = 0; a < Math.PI * 2; a += 0.12) { const r = 26, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9 + 1; if (segDist(x, z, HA, HB) < 4) continue; // gate gap for the hook path
      F.push({ p: [x, 0.6, z], s: [0.16, 1.2, 0.16], c: 0x7a6248 });
      const a2 = a + 0.12, x2 = Math.cos(a2) * r, z2 = Math.sin(a2) * r * 0.9 + 1; const L = Math.hypot(x2 - x, z2 - z);
      for (const y of [0.55, 1.0]) F.push({ p: [(x + x2) / 2, y, (z + z2) / 2], s: [L + 0.3, 0.1, 0.1], ry: -Math.atan2(z2 - z, x2 - x) + (fr() - 0.5) * 0.1, c: 0x8a7058 }); }
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1 }), F); }
  // pine forest (instanced), with a clear corridor for the hook rush
  const trunks = [];
  { const fr = rng(21), TR = [], C1 = [], C2 = [], C3 = [];
    const add = (x, z, h) => { TR.push({ p: [x, h * 0.3, z], s: [0.32, h * 0.6, 0.32] }); trunks.push([x, z]);
      const c = fr() < 0.5 ? 0x2f5a34 : 0x3a6a3c;
      C1.push({ p: [x, h * 0.42, z], s: [h * 0.3, h * 0.42, h * 0.3], c }); C2.push({ p: [x, h * 0.64, z], s: [h * 0.23, h * 0.34, h * 0.23], c }); C3.push({ p: [x, h * 0.84, z], s: [h * 0.15, h * 0.28, h * 0.15], c }); };
    for (let n = 0; n < 2600; n++) { const x = -260 + fr() * 520, z = -260 + fr() * 520; const r = Math.hypot(x, (z - 1) / 0.9);
      if (r < 33) continue; const sd = segDist(x, z, HA, HB); if (sd < 2.6) continue; if (x > 14 && x < 38 && z < 0 && z > -16) continue; if (SPOTS.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 13)) continue;
      add(x, z, 9 + fr() * 7); }
    // lining the hook corridor (close, for parallax)
    for (let s = 0; s < 1; s += 0.012) { const p = HA.clone().lerp(HB, s); const nx = -(HB.z - HA.z), nz = HB.x - HA.x; const nl = Math.hypot(nx, nz);
      for (const side of [1, -1]) { const off = 3.6 + fr() * 2.4; const x = p.x + side * nx / nl * off, z = p.z + side * nz / nl * off; if (Math.hypot(x, (z - 1) / 0.9) < 33) continue; add(x, z, 9 + fr() * 6); } }
    instBoxes(scene, kit.mat(0x6a4a30, { roughness: 1 }), TR, true, new THREE.CylinderGeometry(0.5, 0.5, 1, 7));
    const cone = new THREE.ConeGeometry(1, 1, 8);
    for (const L of [C1, C2, C3]) instBoxes(scene, kit.mat(0xffffff, { roughness: 1, flatShading: true }), L, true, cone);
    // undergrowth along the corridor
    const B = []; for (let s = 0; s < 1; s += 0.006) { const p = HA.clone().lerp(HB, s); for (const side of [1, -1]) { const nx = -(HB.z - HA.z), nz = HB.x - HA.x, nl = Math.hypot(nx, nz); const off = 1.8 + fr() * 1.2; const x = p.x + side * nx / nl * off, z = p.z + side * nz / nl * off; if (Math.hypot(x, (z - 1) / 0.9) < 27) continue; B.push({ p: [x, 0.35, z], s: [0.9 + fr() * 0.6, 0.7 + fr() * 0.5, 0.9 + fr() * 0.6], ry: fr() * 3, c: fr() < 0.5 ? 0x4f8a3a : 0x6a9a48 }); } }
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1, flatShading: true }), B, true, new THREE.IcosahedronGeometry(0.6, 0)); }
  { const hm = new THREE.MeshStandardMaterial({ color: 0x6f9a58, flatShading: true, roughness: 1 }), hr = rng(31);
    for (let n = 0; n < 18; n++) { const a = n / 18 * Math.PI * 2 + hr() * 0.2, d = 330 + hr() * 120, r = 90 + hr() * 60, h = 30 + hr() * 40;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hm); m.scale.y = h / r; m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(m); }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 20; n++) { const a = cr() * 6.28, dd = 700 + cr() * 500, g = new THREE.Group(); g.position.set(Math.cos(a) * dd, 200 + cr() * 160, Math.sin(a) * dd); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(22 + cr() * 25, 0), cm); m.position.set((k - 1.5) * 30 + cr() * 8, cr() * 10, cr() * 20); m.scale.y = 0.45; g.add(m); } g.lookAt(0, g.position.y, 0); } }

  // =====================================================================
  // THE HOUSE
  // =====================================================================
  const P = 3, WH = 2.7, COURSE = 0.3, NC = 9, RIDGE = 2.1, EAVE = 0.55;
  const pens = [];
  const mkPen = (cx, inner, mat) => {
    const logs = []; // {kind:'fb'|'side', y, x, z, len, front}
    for (let k = 0; k < NC; k++) {
      const y0 = 0.17 + k * COURSE;
      for (const z of [P, -P]) logs.push({ k, x: cx, y: y0, z, len: 2 * P + 0.6, ry: 0, front: z > 0 });
      for (const sx of [-1, 1]) { const x = cx + sx * P; const isInner = sx === inner; const y = y0 + COURSE / 2; if (y > WH) continue;
        if (isInner && y < 2.05) { for (const [a, b] of [[-P - 0.3, -0.55], [0.55, P + 0.3]]) logs.push({ k, x, y, z: (a + b) / 2, len: b - a, ry: Math.PI / 2 }); }
        else logs.push({ k, x, y, z: 0, len: 2 * P + 0.6, ry: Math.PI / 2 }); } }
    const m = new THREE.InstancedMesh(logGeo, mat, logs.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    // chinking core (thin box behind logs) so gaps never show daylight
    const core = new THREE.Group(); scene.add(core);
    for (const z of [P, -P]) { const b = kit.box(core, [2 * P, 1, 0.16], 0, [cx, 0, z], { material: chinkMat }); b.userData.front = z > 0; }
    for (const sx of [-1, 1]) { const x = cx + sx * P; if (sx === inner) { for (const [a, b] of [[-P, -0.55], [0.55, P]]) kit.box(core, [0.16, 1, b - a], 0, [x, 0, (a + b) / 2], { material: chinkMat }); const lint = kit.box(core, [0.16, 1, 1.1], 0, [x, 0, 0], { material: chinkMat }); lint.userData.lintel = true; }
      else kit.box(core, [0.16, 1, 2 * P], 0, [x, 0, 0], { material: chinkMat }); }
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2 * P, 0.1, 2 * P), floorMat); floor.position.set(cx, 0.05, 0); floor.receiveShadow = true; scene.add(floor);
    // door leaf (open) on the inner wall
    const door = kit.box(scene, [0.95, 1.95, 0.06], 0x6a4a30, [cx + inner * (P - 0.55), 0.05, 0.6], {});
    // own gable roof (S1-S5)
    const roof = new THREE.Group(); roof.position.set(cx, WH, 0); scene.add(roof);
    const sl = Math.hypot(P + EAVE, RIDGE);
    for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(2 * P + 1.0, 0.1, sl), roofMat); r.position.set(0, RIDGE / 2, s * (P + EAVE) / 2); r.rotation.x = s * Math.atan2(RIDGE, P + EAVE); r.castShadow = true; roof.add(r);
      shakeT.repeat.set(4, 2); }
    const gShape = new THREE.Shape(); gShape.moveTo(-P, 0); gShape.lineTo(P, 0); gShape.lineTo(0, RIDGE * P / (P + EAVE)); gShape.lineTo(-P, 0);
    const gGeo = new THREE.ShapeGeometry(gShape);
    for (const s of [1, -1]) { const g = new THREE.Mesh(gGeo, boardMat); g.rotation.y = Math.PI / 2; g.position.set(s * P, 0, 0); roof.add(g); }
    const pen = { cx, inner, logs, m, core, floor, door, roof, k: 1, cut: 0 };
    pens.push(pen); return pen;
  };
  const penA = mkPen(-4.5, 1, logMat), penB = mkPen(4.5, -1, logMat2);
  const _o = new THREE.Object3D();
  // build progress k (0..1 courses), cut = hide the front wall (cutaway), dy = lift for the drop-in
  const setPen = (pen, k, { cut = false, vis = true } = {}) => {
    const n = k * NC; let c = 0;
    for (const L of pen.logs) {
      if (!vis || (cut && L.front)) continue;
      const kk = clamp(n - L.k); if (kk <= 0) continue;
      const drop = (1 - ease.out(clamp(kk * 1.6))) * 2.5;
      _o.position.set(L.x, L.y + drop, L.z); _o.rotation.set(0, L.ry, 0); _o.scale.set(L.len, 1, 1); _o.updateMatrix(); pen.m.setMatrixAt(c++, _o.matrix); }
    pen.m.count = c; pen.m.instanceMatrix.needsUpdate = true; pen.m.visible = vis && c > 0;
    const h = Math.max(0.01, Math.min(WH, Math.floor(n) * COURSE));
    pen.core.visible = vis && n >= 1; pen.core.children.forEach(b => { b.visible = !(cut && b.userData.front); if (b.userData.lintel) { b.scale.y = Math.max(0.01, h - 2.05); b.position.y = 2.05 + b.scale.y / 2; b.visible = b.visible && h > 2.1; } else { b.scale.y = h; b.position.y = h / 2; } });
    pen.floor.visible = pen.door.visible = vis && k > 0.6; };

  // common roof (S6+), ridge along x over both pens and the breezeway
  const bigRoof = new THREE.Group(); scene.add(bigRoof);
  const BR = 2 * (4.5 + P) + 1.0; // 16 m
  { const sl = Math.hypot(P + EAVE, RIDGE);
    for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(BR, 0.1, sl), roofMat); r.position.set(0, RIDGE / 2, s * (P + EAVE) / 2); r.rotation.x = s * Math.atan2(RIDGE, P + EAVE); r.castShadow = true; bigRoof.add(r); }
    const gShape = new THREE.Shape(); gShape.moveTo(-P, 0); gShape.lineTo(P, 0); gShape.lineTo(0, RIDGE * P / (P + EAVE)); gShape.lineTo(-P, 0);
    for (const s of [1, -1]) { const g = new THREE.Mesh(new THREE.ShapeGeometry(gShape), boardMat); g.rotation.y = Math.PI / 2; g.position.set(s * (4.5 + P), 0, 0); bigRoof.add(g); }
    // breezeway ceiling + plate logs over the open passage
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 2 * P + 0.4), floorMat); ceil.position.set(0, 0.04, 0); bigRoof.add(ceil);
    for (const z of [P, -P]) { const l = new THREE.Mesh(logGeo, logMat); l.scale.set(3.4, 1, 1); l.position.set(0, -0.12, z); l.castShadow = true; bigRoof.add(l); } }
  bigRoof.position.set(0, WH, 0);
  const bwFloor = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 2 * P), floorMat); bwFloor.position.set(0, 0.05, 0); bwFloor.receiveShadow = true; scene.add(bwFloor);
  // chimneys (S14+) at the outer gable ends
  const chimneys = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * (4.5 + P + 0.55), 0, 0); scene.add(g);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1, 1.9), stoneMat); base.position.y = 0.5; base.castShadow = true; g.add(base);
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1, 1.0), stoneMat); stack.castShadow = true; g.add(stack);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 1.15), kit.mat(0x6a645c)); g.add(cap);
    g.userData = { base, stack, cap, s }; chimneys.push(g); }
  const CH_H = WH + RIDGE + 1.0;
  const setChimneys = k => chimneys.forEach((g, i) => { const kk = clamp(k * 1.15 - i * 0.15); g.visible = kk > 0.01; const { base, stack, cap } = g.userData;
    const bh = Math.min(2.2, CH_H * kk); base.scale.y = Math.max(0.01, bh); base.position.y = bh / 2;
    const sh = Math.max(0.01, CH_H * kk - 2.2); stack.visible = sh > 0.02; stack.scale.y = sh; stack.position.set(0, 2.2 + sh / 2, 0); cap.visible = kk > 0.98; cap.position.y = CH_H + 0.07; });
  const smoke = puffs(scene, 30, 0xd8d8d8, { opacity: 0.6 });
  // breezeway enclosure (S15): board panels with a door at both ends
  const encl = [];
  for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(0, 0, s * P); scene.add(g);
    for (const [a, b] of [[-1.5, -0.5], [0.5, 1.5]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(b - a, WH, 0.08), boardMat); p.position.set((a + b) / 2, WH / 2, 0); p.castShadow = true; g.add(p); boardT.repeat.set(1, 2); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, WH - 2.1, 0.08), boardMat); top.position.set(0, 2.1 + (WH - 2.1) / 2, 0); g.add(top);
    const d = kit.box(g, [1.0, 2.1, 0.1], 0x7a3a2a, [0, 0, 0]); kit.box(g, [0.08, 0.08, 0.1], 0xe0c060, [0.35, 1.0, s * 0.06]);
    g.userData.s = s; encl.push(g); }

  // ---------------- props: interior (S3, S13) ----------------
  const intA = new THREE.Group(), intB = new THREE.Group(); scene.add(intA, intB);
  // kitchen side (pen A): hearth on the outer wall, table, benches, pots
  { const hx = -4.5 - P + 0.45;
    kit.box(intA, [0.8, 1.3, 1.8], 0, [hx, 0.1, 0], { material: stoneMat });
    kit.box(intA, [0.5, 0.9, 1.1], 0x2a1a12, [hx + 0.16, 0.1, 0]);
    kit.box(intA, [1.6, 0.08, 1.0], 0x9a6a3a, [-4.3, 0.85, -0.6]); for (const [x, z] of [[-4.95, -0.95], [-3.65, -0.95], [-4.95, -0.25], [-3.65, -0.25]]) kit.box(intA, [0.08, 0.8, 0.08], 0x7a5434, [x, 0.1, z]);
    kit.box(intA, [1.6, 0.4, 0.3], 0x7a5434, [-4.3, 0.1, 0.15]);
    for (const [x, z, c] of [[-4.7, -0.6, 0x3a3a3a], [-4.2, -0.7, 0xb8763a], [-3.8, -0.5, 0xe0d8c0]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.2, 10), kit.mat(c)); m.position.set(x, 1.0, z); intA.add(m); }
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), kit.mat(0x2a2a2a)); pot.position.set(hx + 0.25, 0.55, 0); intA.add(pot); }
  const fire = new THREE.Group(); scene.add(fire);
  { const fm = kit.mat(0xff8a2a, { emissive: 0xff6a1a, emissiveIntensity: 1.4 }); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), fm); f.position.set(0, 0.32, (k - 1.5) * 0.2); fire.add(f); } fire.position.set(-4.5 - P + 0.65, 0, 0); }
  const fireLight = new THREE.PointLight(0xff8a3a, 0, 9, 1.5); fireLight.position.set(-6.4, 1.2, 0.5); scene.add(fireLight);
  // sleeping side (pen B): two beds with quilts, a chest
  const quiltT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const cols = ['#d9534f', '#f0e0b0', '#4a7ab0', '#e8b04a', '#6aa86a'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = cols[(i * 3 + j * 2) % 5]; g.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; })();
  const quiltMat = new THREE.MeshStandardMaterial({ map: quiltT, roughness: 0.9 });
  const mkBed = (parent, x, z) => { kit.box(parent, [1.3, 0.45, 2.0], 0x7a5434, [x, 0.1, z]); kit.box(parent, [1.25, 0.14, 1.9], 0, [x, 0.55, z], { material: quiltMat }); kit.box(parent, [0.9, 0.14, 0.35], 0xf4efe4, [x, 0.66, z - 0.7]); kit.box(parent, [1.3, 0.9, 0.08], 0x6a4426, [x, 0.1, z - 1.0]); };
  mkBed(intB, 3.4, -1.6); mkBed(intB, 5.9, -1.6); kit.box(intB, [1.1, 0.6, 0.6], 0x8a5a34, [6.6, 0.1, 1.8]);
  // crowded family (S3): inside pen A
  const tunics = [0x9a4a3a, 0x3a5a8a, 0xb8963a, 0x4e7a4a, 0xe0d8c0, 0x7a5a8a];
  const crowd = []; for (let k = 0; k < 6; k++) { const f = folk(kit, scene, tunics[k], 400 + k, { skin: [0xe0b08a, 0xc89070, 0xa8704a][k % 3] }); const sc = k > 3 ? 0.7 : 1; f.scale.setScalar(sc); crowd.push(f); }
  const crowdPos = [[-5.6, -1.4, 0.3], [-3.6, -1.6, 2.8], [-5.0, 0.6, -0.6], [-3.4, 0.8, 3.6], [-4.4, -0.3, 1.2], [-6.2, 1.4, -1.2]];
  // settler + ox + long log (S2); settler with basket (S5)
  const settler = folk(kit, scene, 0x3a5a8a, 77, { skin: 0xe0b08a, hair: 0x6a4a2a });
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14), kit.mat(0x6a5038)); hat.position.y = 0.17; settler.userData.head.add(hat);
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 12), kit.mat(0x6a5038)); hatTop.position.y = 0.26; settler.userData.head.add(hatTop);
  const ox = new THREE.Group(); scene.add(ox);
  { const om = kit.mat(0x8a5a3a, { roughness: 1 }); const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.0), om); b.position.y = 1.25; b.castShadow = true; ox.add(b);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.6), om); h.position.set(1.35, 1.45, 0); ox.add(h); kit.box(ox, [0.3, 0.3, 0.5], 0xd8b898, [1.75, 1.2, 0]);
    for (const s of [1, -1]) { const hn = kit.box(ox, [0.08, 0.35, 0.08], 0xf0e8d0, [1.3, 1.7, s * 0.38]); hn.rotation.x = -s * 0.5; const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0x111111)); e.position.set(1.62, 1.55, s * 0.26); ox.add(e); }
    ox.userData.legs = []; for (const [x, z] of [[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]]) { const p = new THREE.Group(); p.position.set(x, 0.75, z); ox.add(p); kit.box(p, [0.22, 0.75, 0.22], 0x6a4430, [0, -0.75, 0]); ox.userData.legs.push(p); }
    kit.box(ox, [0.14, 0.14, 1.3], 0x5a4030, [1.05, 1.85, 0]); }
  const bigLog = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(0.13, 0.24, 1, 12, 1); g.rotateZ(Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * 3, u); } return g; })(), logMat);
  bigLog.scale.set(9, 1, 1); bigLog.castShadow = true; scene.add(bigLog);
  const chain = kit.box(scene, [1, 0.05, 0.05], 0x3a3a3a, [0, 0, 0], { center: true });
  const logPile = []; { for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(logGeo, logMat); l.scale.set(6.6, 1, 1); l.position.set(-4.5, 0.17 + Math.floor(k / 3) * 0.3, 8 + (k % 3) * 0.36 + Math.floor(k / 3) * 0.18); l.castShadow = true; scene.add(l); logPile.push(l); } }
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.3, 10), kit.mat(0xc8a060)); scene.add(basket);
  // dimension arrow (S3)
  const dimArrow = (col = 0xffd84a) => { const g = new THREE.Group(); scene.add(g); const m = kit.mat(col, { emissive: col, emissiveIntensity: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), m); shaft.rotation.z = Math.PI / 2; g.add(shaft);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 10), m); c.rotation.z = -s * Math.PI / 2; c.userData.tip = s; g.add(c); }
    g.userData.set = L => { shaft.scale.y = Math.max(0.01, L - 0.4); g.children.forEach(c => { if (c.userData.tip) c.position.x = c.userData.tip * (L / 2 - 0.2); }); }; return g; };
  const dim = dimArrow(); dim.position.set(-4.5, WH + 0.5, P + 0.35);
  // rain (S5)
  const RAIN = 800; const rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.8, 0.025), new THREE.MeshBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0.7 }), RAIN); rainM.frustumCulled = false; scene.add(rainM);
  const rainP = []; { const rr = rng(66); for (let n = 0; n < RAIN; n++) rainP.push([-14 + rr() * 28, rr() * 16, -8 + rr() * 22, rr()]); }
  const splash = puffs(scene, 30, 0xdde8f0, { opacity: 0.6, geo: new THREE.IcosahedronGeometry(0.15, 0) });
  // wind streaks (S7-S8): squeeze into the breezeway
  const streaks = []; { const br = rng(55); for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); m.userData = { x: (br() - 0.5) * 2, y: 0.4 + br() * 1.9, ph: br() * 40, v: 7 + br() * 3 }; scene.add(m); streaks.push(m); } }
  const leaves = puffs(scene, 24, 0x8ab048, { geo: new THREE.BoxGeometry(0.16, 0.02, 0.1) });
  // hanging quilt on a peg in the breezeway (flutters)
  const quiltG = new THREE.Group(); quiltG.position.set(-1.4, 2.35, -0.6); scene.add(quiltG);
  const quilt = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3, 6, 6), new THREE.MeshStandardMaterial({ map: quiltT, side: THREE.DoubleSide, roughness: 0.9 })); quilt.rotation.y = Math.PI / 2; quilt.position.set(0.04, -0.65, 0); quiltG.add(quilt);
  const qBase = quilt.geometry.attributes.position.array.slice();
  // heat (outside) and cool (inside) particles (S8)
  const heatFx = puffs(scene, 40, 0xffa24a, { opacity: 0.35 });
  const coolFx = puffs(scene, 30, 0xcfeaff, { opacity: 0.8, geo: new THREE.IcosahedronGeometry(0.05, 0) });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe36a, fog: false })); sunDisc.position.set(-60, 120, -200); scene.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(24, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffb84a, fog: false, transparent: true, opacity: 0.35, depthWrite: false })); sunHalo.position.copy(sunDisc.position); scene.add(sunHalo);
  const heatPuffs = puffs(scene, 30, 0xff9a4a, { opacity: 0.5, geo: new THREE.IcosahedronGeometry(0.3, 1) });
  // breezeway living (S9): family members, cot, rocking chair, churn, bean bowl
  const fam = []; for (let k = 0; k < 4; k++) { const f = folk(kit, scene, [0x9a4a3a, 0xb8963a, 0x4e7a4a, 0x7a5a8a][k], 500 + k, { skin: [0xe0b08a, 0xc89070][k % 2] }); if (k === 3) f.scale.setScalar(0.7); fam.push(f); }
  const famPos = [[-0.8, -1.4, 0], [0.7, 0.4, Math.PI], [-0.6, 1.6, 0.4], [0.9, -1.8, 2.6]];
  const churn = new THREE.Group(); scene.add(churn); { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.8, 10), kit.mat(0xa87a48)); c.position.y = 0.5; churn.add(c); const d = kit.box(churn, [0.05, 0.9, 0.05], 0x7a5434, [0, 0.8, 0]); churn.userData.dash = d; } churn.position.set(-0.25, 0.1, -1.4);
  const cot = new THREE.Group(); scene.add(cot); kit.box(cot, [0.9, 0.35, 1.9], 0x7a5434, [0, 0.1, 0]); kit.box(cot, [0.85, 0.12, 1.8], 0, [0, 0.45, 0], { material: quiltMat }); cot.position.set(0.85, 0, 2.2);
  const rocker = new THREE.Group(); scene.add(rocker);
  { const rm = kit.mat(0x8a5a34); for (const s of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 4, 16, 0.9), rm); r.rotation.set(0, Math.PI / 2, Math.PI * 1.5 - 0.45); r.position.set(s, 0.92, 0); rocker.add(r); }
    kit.box(rocker, [0.55, 0.06, 0.5], 0, [0, 0.45, 0], { material: rm }); kit.box(rocker, [0.55, 0.7, 0.06], 0, [0, 0.5, -0.24], { material: rm }); for (const [x, z] of [[-0.25, 0.2], [0.25, 0.2], [-0.25, -0.22], [0.25, -0.22]]) kit.box(rocker, [0.05, 0.4, 0.05], 0, [x, 0.08, z], { material: rm }); }
  rocker.position.set(-0.75, 0.1, 0.6); rocker.rotation.y = 0.9;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 12), kit.mat(0xc8a060)); bowl.position.set(0.55, 0.85, 0.4); scene.add(bowl);
  const beans = puffs(scene, 8, 0x5fa040, { geo: new THREE.SphereGeometry(0.03, 5, 4) });

  // ---------------- dogs + Gus gag ----------------
  const dogA = dog(kit, scene, 0xc08a4a, { patch: 0xf3e6d0, ear: 0x6a4426 });
  const dogB = dog(kit, scene, 0x3a3230, { patch: 0xf3efe6, ear: 0x2a2220 });
  const dogs = [dogA, dogB];
  const LIE = [[-0.65, 0.2, -1.2], [0.7, -0.5, 1.4]]; // x, z, rotY when lying in the breezeway
  const gus = kit.pigeon(scene, 0.42); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const twig = new THREE.Group(); scene.add(twig); { kit.box(twig, [0.32, 0.03, 0.03], 0x6a4a30, [0, 0, 0], { center: true }); const b = kit.box(twig, [0.1, 0.02, 0.02], 0x6a4a30, [0.06, 0.04, 0], { center: true }); b.rotation.z = 0.6; const lf = kit.box(twig, [0.06, 0.01, 0.04], 0x6aa040, [0.12, 0.07, 0], { center: true }); }
  const fetchLog = new THREE.Mesh(logGeo, logMat2); fetchLog.scale.set(2.9, 1, 1); fetchLog.castShadow = true; scene.add(fetchLog);
  const GZ = 2.4; // Gus spot (z) at the front of the breezeway
  const bubFetch = kit.bubble(scene, 'Fetch!', [0, 0, 0], 0.34); bubFetch.visible = false;
  const bubClose = kit.bubble(scene, 'Even better!', [0, 0, 0], 0.3); bubClose.visible = false;
  const dust = puffs(scene, 20, 0xc9b08a, { opacity: 0.7, geo: new THREE.IcosahedronGeometry(0.25, 0) });

  // ---------------- modern dogtrots (S16) on the farm edge ----------------
  const modern = [];
  { const mr = rng(77); const wallM = kit.mat(0xf2efe8, { roughness: 0.7 }), darkM = kit.mat(0x3a3f45, { metalness: 0.4, roughness: 0.5 }), glassM = kit.mat(0x2e4250, { roughness: 0.3 }), woodM = kit.mat(0xb8875a);
    SPOTS.forEach(([x, z], n) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(x, z) + (mr() - 0.5) * 0.5; scene.add(g);
      const two = n % 3 === 0;
      for (const s of [-1, 1]) { kit.box(g, [5, two ? 5.6 : 3.0, 6], 0, [s * 4.3, 0, 0], { material: n % 2 ? wallM : woodM }); kit.box(g, [3.2, 1.8, 0.06], 0, [s * 4.3, 0.6, 3.01], { material: glassM }); }
      kit.box(g, [3.6, 0.1, 6], 0, [0, 0, 0], { material: woodM });
      const rh = two ? 5.6 : 3.0; const r = kit.box(g, [14.6, 0.2, 7.4], 0, [0, rh, 0], { material: darkM }); r.rotation.x = 0.08;
      // clear felled zone so the forest does not swallow them
      g.userData.base = 1; modern.push(g); }); }
  // clear trees around the modern houses (trees list is instanced; we simply mark distances below via a mask)

  // ---------------- labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  const Y = '#ffd84a', RED = '#ff7a5c', BLU = '#9fd0ff';
  hud('HOT + HUMID', wSteamy - 0.15, wLogs0 - 0.1, 0.95, 0.09, { color: RED });
  hud('LOGS ONLY', wLogs0 - 0.05, T0(1), 0.95, 0.1, { color: Y });
  hud('1800s', wEarly - 0.05, wPen1 - 0.2, 0.95, 0.14, { color: Y });
  hud('ONE PEN', wPen1 - 0.15, T0(2), 0.95, 0.12, { color: Y });
  hud('LOG LENGTH', wWall - 0.1, T0(3), 0.95, 0.1, { color: RED });
  hud('20 FT', wTwenty - 0.05, wSqueezed - 0.15, 0.95, 0.14, { color: Y });
  hud('SQUEEZED', wSqueezed - 0.1, T0(4), 0.95, 0.11, { color: RED });
  hud('PEN TWO', wSecond - 0.05, T0(5), 0.95, 0.12, { color: Y });
  hud('SOAKED', wDash - 0.1, T0(6), 0.95, 0.12, { color: BLU });
  hud('ONE ROOF', wRoof - 0.1, T0(7), 0.95, 0.12, { color: Y });
  hud('WIND TUNNEL', wTunnel - 0.15, T0(8), 0.95, 0.1, { color: BLU });
  hud('COOLEST SPOT', wCoolest - 0.1, T0(9), 0.95, 0.09, { color: BLU });
  hud('OUTDOOR LIVING ROOM', wWorks - 0.1, T0(10), 0.95, 0.06, { color: Y });
  hud('DOG TROT', wName - 0.1, T0(11), 0.95, 0.12, { color: Y });
  hud('KITCHEN', wCooking - 0.1, T0(14), 1.05, 0.09, { color: RED }, -0.42);
  hud('BEDS', wSleeping - 0.1, T0(14), 0.64, 0.09, { color: BLU }, 0.48);
  hud('CHIMNEYS AT THE ENDS', wChimney - 0.1, T0(15), 0.95, 0.06, { color: Y });
  hud('CENTRAL HALL', wHall - 0.5, T0(16), 0.95, 0.09, { color: Y });
  hud('STILL BUILT TODAY', wArch - 0.1, T0(17), 0.95, 0.07, { color: Y });
  hud('DOGTROT HOUSE', T0(17) + 0.2, T0(18), 1.25, 0.09);
  hud('American South, 1800s', T0(17) + 0.8, T0(18), 0.88, 0.055);

  // ---------------- ending Gus ----------------
  const EP = new THREE.Vector3(0.4, 0, P + 2.6);
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  // a few chickens? no birds in the ending: keep yard props instead (wash tub, chopping block)
  { kit.box(scene, [0.7, 0.5, 0.7], 0x7a5a3a, [3.2, 0, P + 3.2]); const axe = kit.box(scene, [0.06, 0.6, 0.06], 0x8a6a48, [3.2, 0.5, P + 3.2]); axe.rotation.z = 0.5;
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.4, 14), kit.mat(0x9aa0a6, { metalness: 0.5, roughness: 0.4 })); tub.position.set(-2.8, 0.2, P + 3.4); tub.castShadow = true; scene.add(tub);
    for (const [x, z, c] of [[-3.6, P + 1.2, 0xe85a8a], [3.8, P + 1.0, 0xf2c14e]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), kit.mat(0x4f8a3a, { roughness: 1 })); b.position.set(x, 0.4, z); b.scale.y = 0.75; b.castShadow = true; scene.add(b);
      for (let n = 0; n < 5; n++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), kit.mat(c)); f.position.set(x + Math.cos(n * 1.3) * 0.45, 0.5 + (n % 2) * 0.15, z + Math.sin(n * 1.3) * 0.45); scene.add(f); } } }

  // =====================================================================
  // animation
  // =====================================================================
  let dir = null;
  const hookPos = t => { const tb = 3.0; const L = HA.distanceTo(HB); const s = t < tb ? (t * 23) / L : 1; const p = HA.clone().lerp(HB, Math.min(1, s)); return p; };
  on(t => {
    // ---------- pens ----------
    const kA = t < T0(1) ? 0 : inS(t, 1) ? prog(t, T0(1) + 0.1, wPen1 - T0(1) - 0.2, ease.linear) : 1;
    const kB = t < T0(4) ? 0 : inS(t, 4) ? prog(t, wSecond - 0.4, T1(4) - wSecond - 0.2, ease.linear) : 1;
    const cut = inS(t, 13);
    setPen(penA, kA, { cut, vis: t >= T0(1) }); setPen(penB, kB, { cut, vis: t >= T0(4) });
    // own roofs: pen A roof drops at end of S1; S3 lifts off (look inside); pen B roof at end of S4; S6 both fly away
    const rA = t < T0(1) ? 0 : inS(t, 1) ? prog(t, wPen1 - 0.4, 0.5, ease.out) : 1;
    const lift3 = inS(t, 3) ? prog(t, T0(3) + 0.1, 0.8, ease.inOut) : 0;
    const off6 = inS(t, 6) ? prog(t, T0(6) + 0.3, 1.0, ease.in) : t >= T1(6) ? 1 : 0;
    penA.roof.visible = rA > 0.01 && off6 < 1; penA.roof.position.set(-4.5, WH + 4 * (1 - rA) + 6 * lift3 + 10 * off6, 0); penA.roof.rotation.z = 0.5 * off6 + 0.25 * lift3;
    const rB = t < T0(4) ? 0 : inS(t, 4) ? prog(t, T1(4) - 0.55, 0.45, ease.out) : 1;
    penB.roof.visible = rB > 0.01 && off6 < 1; penB.roof.position.set(4.5, WH + 4 * (1 - rB) + 10 * off6, 0); penB.roof.rotation.z = -0.5 * off6;
    const bR = t < T0(6) ? 0 : inS(t, 6) ? prog(t, wRoof - 0.3, 0.9, ease.out) : 1;
    bigRoof.visible = bR > 0.01; bigRoof.position.y = WH + 7 * (1 - bR); bigRoof.scale.set(Math.max(0.01, lerp(0.2, 1, bR)), 1, 1);
    bwFloor.visible = t >= T0(6);
    // interior props
    intA.visible = inS(t, 3) || cut; intB.visible = cut && t > wSleeping - 0.4;
    intB.children.forEach((c, i) => { c.scale.setScalar(cut ? Math.max(0.01, prog(t, wSleeping - 0.4 + i * 0.03, 0.4, ease.back)) : 1); });
    fire.visible = cut || inS(t, 14); fire.children.forEach((f, i) => { f.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 9 + i * 1.7)); });
    fireLight.intensity = cut ? 8 + 2 * Math.sin(t * 13) : 0;
    heatPuffs.userData.update(t, (i, tt) => { if (!cut || tt < wCooking - 0.3) return null; const u = ((tt * 0.5 + i / 30) % 1); return [-6.6 + u * 2.2 + Math.sin(i * 3.1) * 0.6, 0.6 + u * 2.0, -1.2 + (i % 5) * 0.55, 0.32 * Math.sin(u * Math.PI)]; });
    crowd.forEach((f, k) => { f.visible = inS(t, 3); if (!f.visible) return; const [x, z, ry] = crowdPos[k]; f.position.set(x, 0.1, z); f.rotation.y = ry + 0.3 * Math.sin(t * 2 + k); f.userData.walk(t, false); f.userData.arms[0].rotation.z = 0.3 * Math.sin(t * 6 + k); f.position.x += 0.05 * Math.sin(t * 5 + k * 2); });
    // chimneys
    const chK = t < T0(14) ? 0 : inS(t, 14) ? prog(t, wChimney - 0.6, 1.6, ease.out) : 1;
    setChimneys(chK);
    smoke.userData.update(t, (i, tt) => { if (chK < 0.98) return null; const u = ((tt * 0.35 + i / 30) % 1); const s = i % 2 ? 1 : -1; return [s * (4.5 + P + 0.55) + u * 1.2, CH_H + 0.2 + u * 3.5, Math.sin(i * 2.3) * 0.3, 0.25 + u * 0.6]; });
    // enclosure
    const eK = inS(t, 15) ? prog(t, wBoarded - 0.3, 1.2, ease.out) : 0;
    encl.forEach((g, i) => { g.visible = eK > 0.01; g.position.y = 3.2 * (1 - eK); g.scale.x = Math.max(0.01, eK); });
    // dims
    dim.visible = inS(t, 3) && t > wTwenty - 0.4; dim.userData.set(2 * P * prog(t, wTwenty - 0.4, 0.5, ease.out));
    // ---------- S2 settler + ox + log; S5 settler dash ----------
    settler.visible = inS(t, 2) || inS(t, 5); ox.visible = bigLog.visible = chain.visible = inS(t, 2);
    logPile.forEach((l, i) => { l.visible = (t >= T0(2) && t < T0(4)) ? i < 7 - Math.floor(prog(t, T0(2), 6) * 3) : false; });
    if (inS(t, 2)) { const u = (t - T0(2)) / (T1(2) - T0(2)); const ox0 = lerp(-14, -3, u);
      ox.position.set(ox0, 0, 9.8); ox.rotation.y = 0; ox.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 6 + (i % 3 ? 0 : Math.PI)) * 0.35)); ox.position.y = Math.abs(Math.sin(t * 6)) * 0.04;
      bigLog.position.set(ox0 - 6.0, 0.22 + 0.04 * Math.sin(t * 6), 9.8); bigLog.rotation.set(0, 0, 0);
      chain.position.set(ox0 - 1.25, 0.9, 9.8); chain.scale.set(0.6, 1, 1); chain.rotation.z = 0.6;
      settler.position.set(ox0 + 1.4, 0, 10.9); settler.rotation.y = 0; settler.userData.walk(t, true, 6); settler.userData.arms[1].rotation.z = -0.9; }
    if (inS(t, 5)) { const u = prog(t, T0(5) + 0.3, wRain - T0(5) + 0.2, ease.inOut); settler.position.set(lerp(-2.4, 2.4, u), 0, 4.2); settler.rotation.y = 0; settler.userData.walk(t, u > 0 && u < 1, 11);
      settler.userData.arms[0].rotation.z = -2.4; settler.userData.arms[0].rotation.x = 0.3; basket.visible = true; settler.updateMatrixWorld(); basket.position.set(settler.position.x + 0.1, 2.1, settler.position.z + 0.2); }
    else basket.visible = false;
    // rain
    const rOn = inS(t, 5); rainM.visible = rOn;
    if (rOn) { for (let n = 0; n < RAIN; n++) { const p = rainP[n]; const y = 16 - ((t * 20 + p[3] * 16) % 16); _o.position.set(p[0], y, p[2]); _o.rotation.set(0, 0, 0.06); _o.scale.set(1, 1, 1); _o.updateMatrix(); rainM.setMatrixAt(n, _o.matrix); } rainM.instanceMatrix.needsUpdate = true; }
    splash.userData.update(t, (i, tt) => { if (!rOn) return null; const u = (tt * 2 + i / 30) % 1; return [-6 + (i * 7.3) % 12, 0.05 + u * 0.2, 3.6 + (i * 3.1) % 3, 0.6 * (1 - u)]; });
    // ---------- S7-S8 wind ----------
    const wOn = inS(t, 7, 8);
    streaks.forEach(m => { const u = m.userData; m.visible = wOn; if (!wOn) return; const z = 14 - ((t * u.v * 1.3 + u.ph) % 30); // z from +14 to -16
      const inside = Math.abs(z) < P + 0.5; const squeeze = clamp((Math.abs(z) - P) / 8); const x = u.x * lerp(1.25, 6, squeeze);
      m.position.set(x, u.y, z); m.scale.z = inside ? 1.8 : 1; m.material.opacity = inside ? 0.95 : 0.6; });
    leaves.userData.update(t, (i, tt) => { if (!wOn) return null; const z = 12 - ((tt * 9 + i * 1.3) % 26); const sq = clamp((Math.abs(z) - P) / 8); return [Math.sin(i * 2.1) * lerp(1.2, 5, sq), 0.4 + (i % 5) * 0.35 + Math.sin(tt * 5 + i) * 0.15, z, 1]; });
    { const a = quilt.geometry.attributes.position; const amp = wOn ? 0.18 : 0.03; for (let i = 0; i < a.count; i++) { const x = qBase[i * 3], y = qBase[i * 3 + 1]; const d = (0.65 - y) / 1.3; a.setZ(i, amp * d * Math.sin(t * 9 + x * 4 + y * 3)); } a.needsUpdate = true; quilt.geometry.computeVertexNormals(); quiltG.rotation.x = wOn ? -0.35 - 0.08 * Math.sin(t * 7) : 0; }
    quiltG.visible = t >= T0(6) && !inS(t, 13);
    const hotOn = inS(t, 8);
    heatFx.userData.update(t, (i, tt) => { if (!hotOn) return null; const u = ((tt * 0.6 + i / 40) % 1); const a = i * 2.4; const r = 8 + (i % 5) * 1.5; return [Math.cos(a) * r, 0.2 + u * 5, Math.sin(a) * r * 0.6 - 9, 0.6 * Math.sin(u * Math.PI)]; });
    coolFx.userData.update(t, (i, tt) => { if (!hotOn) return null; const u = ((tt * 0.25 + i / 30) % 1); return [Math.sin(i * 1.7) * 1.1, 0.3 + (i % 6) * 0.35, P - u * 2 * P, 0.7 * Math.sin(u * Math.PI)]; });
    sunDisc.visible = sunHalo.visible = hotOn; sunHalo.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
    // ---------- S9 family ----------
    const fOn = inS(t, 9);
    fam.forEach((f, k) => { f.visible = fOn; if (!fOn) return; const [x, z, ry] = famPos[k]; f.position.set(x, 0.1, z); f.rotation.y = ry; f.userData.walk(t, false);
      if (k === 0) { f.userData.arms.forEach(a => { a.rotation.z = -0.9 + 0.35 * Math.sin(t * 8); }); }
      if (k === 1) { f.userData.arms.forEach((a, j) => { a.rotation.z = -0.8 + 0.2 * Math.sin(t * 10 + j * 2); }); }
      if (k === 2) { f.userData.arms[0].rotation.z = 0.5 * Math.sin(t * 4); f.rotation.y = ry + 0.3 * Math.sin(t * 1.5); }
      if (k === 3) { f.position.set(x + 0.4 * Math.sin(t * 2), 0.1, z); f.userData.walk(t, true, 8); } });
    churn.visible = cot.visible = rocker.visible = bowl.visible = fOn;
    churn.userData.dash.position.y = 0.8 + 0.18 * Math.sin(t * 8); rocker.rotation.x = 0.12 * Math.sin(t * 3.2); rocker.position.set(-0.75, 0.1, 0.9);
    beans.userData.update(t, (i, tt) => { if (!fOn) return null; const u = (tt * 1.2 + i / 8) % 1; return [0.55 + Math.sin(i) * 0.1, 0.95 + 0.25 * (1 - u), 0.4 + Math.cos(i) * 0.1, u < 0.9 ? 1 : 0.01]; });
    // ---------- dogs (S10 onward) ----------
    dogs.forEach((d, j) => { d.visible = t >= T0(10) && !inS(t, 13, 16); if (!d.visible) return; const [lx, lz, lry] = LIE[j];
      d.userData.wag(t, 16 + j * 3);
      if (inS(t, 10)) { const u = prog(t, T0(10) - 0.1 + j * 0.3, wFlop + 0.4 - T0(10) + 0.1, ease.inOut); const sx = lerp(j ? 4.5 : -3.5, lx, u), sz = lerp(9.5 + j, lz, u);
        d.position.set(sx, 0.1, sz); d.rotation.y = u < 1 ? Math.atan2(-(lz - (9.5 + j)), lx - (j ? 4.5 : -3.5)) : lerp(Math.atan2(-(lz - 9.5), lx), lry, prog(t, wFlop + 0.4, 0.4));
        if (u < 1) d.userData.trot(t, 1); else { d.userData.trot(t, 0); d.userData.lie(prog(t, wFlop + 0.5 + j * 0.2, 0.4, ease.out)); d.rotation.y = lerp(d.rotation.y, lry, prog(t, wFlop + 0.5, 0.4)); } }
      else if (inS(t, 11, 12)) {
        // S11: lying, ears up at "Fetch", then bound out the back (-z); S12: return together with a log
        if (t < wFetch + 0.2) { d.position.set(lx, 0.1, lz); d.rotation.y = lry; d.userData.trot(t, 0); d.userData.lie(1 - prog(t, wFetch - 0.3, 0.3)); d.userData.head.rotation.z = 0.15 * Math.sin(t * 3); }
        else if (t < T0(12) + 0.3) { const u = prog(t, wFetch + 0.2 + j * 0.12, 1.1, ease.in); d.userData.lie(0); d.position.set(lerp(lx, j ? 0.9 : -0.9, Math.min(1, u * 2)), 0.1 + Math.abs(Math.sin(t * 14)) * 0.12, lerp(lz, -16, u)); d.rotation.y = Math.PI / 2; d.userData.trot(t, 1, 16); }
        else { const u = prog(t, T0(12) + 0.3, ARR - T0(12) - 0.3, ease.out); const z = lerp(-14, GZ - 1.6, u); d.userData.lie(0); d.position.set(j ? 0.75 : -0.75, 0.1, z); d.rotation.y = -Math.PI / 2; d.userData.trot(t, u < 1 ? 1 : 0, 12); d.userData.head.rotation.z = u >= 1 ? 0.12 * Math.sin(t * 6) : 0; } }
      else { d.position.set(lx, 0.1, lz); d.rotation.y = lry; d.userData.trot(t, 0); d.userData.lie(1); } });
    // fetched log: carried in the dogs' mouths (snout level), dropped at Gus's feet
    fetchLog.visible = inS(t, 12) && t > T0(12) + 0.3;
    if (fetchLog.visible) { const z = dogA.position.z + 0.72; const drop = prog(t, ARR + 0.15, 0.25, ease.in); fetchLog.position.set(0, lerp(0.76 + dogA.userData.body.position.y, 0.17, drop), z + 0.05 * drop); fetchLog.rotation.set(0, 0, 0); }
    dust.userData.update(t, (i, tt) => { const t0 = ARR + 0.4; if (tt < t0 || tt > t0 + 0.9 || !inS(tt, 12)) return null; const u = (tt - t0) / 0.9; const a = i / 20 * 6.28; return [Math.cos(a) * (0.6 + u * 1.4) * 1.4, 0.15 + u * 0.4, GZ - 0.85 + Math.sin(a) * (0.3 + u * 0.6), 0.6 * (1 - u)]; });
    // ---------- Gus gag ----------
    const gOn = inS(t, 11, 12); gus.visible = gOn; twig.visible = inS(t, 11) || (inS(t, 12) && false);
    if (gOn) { gus.position.set(0, 0.1, GZ); gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
      const flick = prog(t, wFar - 0.2, 0.25, ease.out);
      let ry = Math.PI / 2; // facing -z, down the breezeway
      if (inS(t, 11)) { gus.rotation.set(0, ry, 0); gus.rotation.z = t < wFar - 0.2 ? -0.25 * prog(t, wTwig - 0.4, 0.4) : 0.35 * (1 - prog(t, wFar + 0.1, 0.5)) ;
        // twig: in beak, then arcs out of the far end
        const tf = prog(t, wFar - 0.15, 1.3, ease.linear); const z = lerp(GZ - 0.42, -14, tf); twig.position.set(0, 0.6 + (tf > 0 ? 2.2 * Math.sin(tf * Math.PI) * (tf < 0.5 ? 1 : 1) : 0) + (tf <= 0 ? 0.0 : 0), z); twig.rotation.set(t * 14 * (tf > 0 ? 1 : 0), Math.PI / 2, 0);
        if (tf <= 0) { twig.position.set(0, 0.5, GZ - 0.42); twig.rotation.set(0, Math.PI / 2, 0); }
        if (tf >= 1) twig.visible = false;
        gus.position.y = 0.1 + (t > wFetch - 0.1 && t < wFetch + 0.5 ? 0.08 * Math.abs(Math.sin((t - wFetch) * 12)) : 0); }
      else { // S12: watches the dogs return, then turns to camera and shrugs
        const turn = prog(t, ARR + 0.45, 0.35); camera.updateMatrixWorld(); const cl = camera.position.clone().sub(gus.position); gus.rotation.set(0, lerp(ry, Math.atan2(-cl.z, cl.x) - 0.9, turn), 0);
        gus.position.y = 0.1 + (t > ARR + 0.4 && t < ARR + 0.7 ? 0.25 * Math.sin((t - ARR - 0.4) / 0.3 * Math.PI) : 0); }
      camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      bubFetch.visible = false; bubClose.visible = false;
      if (inS(t, 11) && t > wFetch - 0.1) { bubFetch.position.set(gus.position.x, gus.position.y + 0.62, gus.position.z).addScaledVector(crt, 0.1); pop(bubFetch, t, wFetch - 0.1); }
      if (inS(t, 12) && t > ARR + 0.75) { bubClose.position.set(gus.position.x, 0.72, gus.position.z).addScaledVector(crt, 0.1); pop(bubClose, t, ARR + 0.75); } }
    else { bubFetch.visible = bubClose.visible = false; }
    // ---------- modern dogtrots (S16) ----------
    modern.forEach((g, n) => { const ta = wArch - 0.4 + n * 0.18; const k = t < T0(16) ? 0 : t >= T0(17) ? 1 : prog(t, ta, 0.45, ease.back); g.visible = k > 0.01 && t < T0(18); g.scale.setScalar(Math.max(0.01, 1.3 * k)); });
    // ---------- light ----------
    const gk = prog(t, T0(17) - 0.2, 1.6);
    setGolden(gk); stage.hemi.intensity = (1.5 - 0.5 * gk) * (rOn ? 0.65 : 1) * (cut ? 0.85 : 1); sun.intensity = rOn ? 0.9 : 2.6;
    const focus = t < T0(1) - 0.0 ? hookPos(t) : new THREE.Vector3(0, 1, 1);
    const sd = new THREE.Vector3(-60 + 120 * gk, 150 - 95 * gk, 120).normalize();
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sd, 300);
    const ext = t < T0(1) || inS(t, 16) ? 120 : 30;
    if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 700 }); sun.shadow.camera.updateProjectionMatrix(); }

    // ---------- ending Gus ----------
    gusF.visible = t >= T0(18) - 0.05;
    if (dir) dir.apply(t);
    if (gusF.visible) {
      const k = prog(t, T0(18) - 0.05, 0.45, ease.out);
      gusF.position.set(EP.x, lerp(1.4, 0, k), EP.z);
      camera.updateMatrixWorld(); const cl = camera.position.clone().sub(gusF.position); const face = Math.atan2(-cl.z, cl.x);
      gusF.rotation.set(0, face - 1.13, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const b = Math.max(0, Math.sin(t * 7)) * 0.12; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
    }
    camera.updateMatrixWorld();
    const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    bubNext.visible = false;
    if (t >= T0(18) + 0.35) { const gp = gusF.position.clone(); bubNext.position.copy(gp).addScaledVector(crt, 0.75).add(new THREE.Vector3(0, 0.8, 0)); kit.popScale(bubNext, prog(t, T0(18) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera (follow shots; every shot moves) — 17 shots
  // =====================================================================
  dir = withFollow(new anim.Director(camera));
  // S0 hook: low rush down the forest corridor, bursting into the clearing, then rising to look at the empty lot
  dir.follow(0, (t, u) => { const tb = 3.0; const p = hookPos(t); const dirv = HB.clone().sub(HA).normalize();
    const sw = prog(t, tb - 0.4, T1(0) - tb + 0.4, ease.inOut);
    const pos = [p.x + dirv.x * 6 * sw, 1.4 + 3.0 * sw + 0.1 * Math.sin(t * 10) * (1 - sw), p.z + dirv.z * 6 * sw];
    const ahead = p.clone().addScaledVector(dirv, 14);
    return { pos, look: [lerp(ahead.x, -3, sw), lerp(1.6, 1.2, sw), lerp(ahead.z, 2, sw)] }; }, 58);
  // S1 pen A stacks itself: close three-quarter, rising with the courses
  dir.follow(T0(1), (t, u) => { const a = lerp(1.25, 0.15, u), r = lerp(10.5, 8.6, u); return { pos: [-4.5 + Math.sin(a) * r, lerp(1.3, 4.8, ease.inOut(u)), Math.cos(a) * r], look: [-4.5, lerp(0.9, 2.0, u), 0] }; }, 55);
  // S2 settler + ox drag the long log: low tracking from the front
  dir.follow(T0(2), (t, u) => { const ox0 = lerp(-14, -3, u); return { pos: [ox0 + lerp(2.5, -3.5, u), lerp(1.4, 2.0, u), lerp(15.5, 15.0, u)], look: [ox0 - lerp(0.6, 2.8, u), 1.0, 9.8] }; }, 64);
  // S3 roof lifts: look down into the crowded room, arrow along the front wall
  dir.follow(T0(3), (t, u) => { const a = lerp(0.75, -0.45, u), r = lerp(8.2, 7.4, u); return { pos: [-4.5 + Math.sin(a) * r, lerp(7.8, 6.6, u), Math.cos(a) * r], look: [-4.5, 0.8, 0.2] }; }, 58);
  // S4 pen B stacks beside: front three-quarter from the right, sliding left
  dir.follow(T0(4), (t, u) => { const a = lerp(1.05, -0.15, u), r = lerp(13.5, 11.5, u); return { pos: [2.5 + Math.sin(a) * r, lerp(1.8, 3.6, u), Math.cos(a) * r], look: [lerp(3.5, 1.0, u), 1.4, 0] }; }, 55);
  // S5 rain dash: low in front of the gap
  dir.follow(T0(5), (t, u) => ({ pos: [lerp(-4.5, 4.0, u), 1.25, lerp(7.4, 6.6, u)], look: [lerp(-2.4, 2.6, u), 1.4, 3.0] }), 58);
  // S6 roofs swap: rise up front-left to see the long roof land
  dir.follow(T0(6), (t, u) => { const a = lerp(-1.0, 0.15, u), r = lerp(14, 12, u); return { pos: [Math.sin(a) * r, lerp(2.4, 7.0, ease.inOut(u)), Math.cos(a) * r + 1], look: [0, lerp(2.6, 3.0, u), 0] }; }, 55);
  // S7-S8 wind tunnel: dolly from the yard straight into the breezeway, ending inside looking out the back
  dir.follow(T0(7), (t, u) => { const z = lerp(12, -1.2, u); return { pos: [0.45 * Math.sin(t * 1.3), lerp(2.0, 1.4, u), z], look: [0.6 * Math.sin(t * 1.3 + 0.8), 1.3, z - 8] }; }, 62);
  // S9 family in the breezeway: from the front-right corner, sliding across
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(3.8, -2.6, u), 1.8, lerp(5.0, 4.4, u)], look: [lerp(0.9, -0.9, u), 1.0, 0.2] }), 58);
  // S10 dogs trot in: low, beside them, ending on the two dogs lying in the breeze
  dir.follow(T0(10), (t, u) => ({ pos: [lerp(-2.6, -0.2, u), lerp(1.0, 0.85, u), lerp(10.0, 3.3, ease.inOut(u))], look: [lerp(0.5, 0.0, u), 0.45, lerp(6.0, -0.4, u)] }), 58);
  // S11-S12 gag: low behind and beside Gus, looking down the breezeway to the back yard
  dir.follow(T0(11), (t, u) => { const k = (t - T0(11)) / (T1(12) - T0(11)); const a = lerp(0.45, -0.6, ease.inOut(clamp(k * 1.9))) + lerp(0, 0.5, clamp((k - 0.55) / 0.45)); const r = lerp(2.5, 2.0, k);
    return { pos: [Math.sin(a) * r, lerp(0.95, 0.8, k), GZ - 0.3 + Math.cos(a) * r], look: [0, 0.5, GZ - 1.6] }; }, 55);
  // S13 cutaway: dolly along the open front, fire side to bed side
  dir.follow(T0(13), (t, u) => ({ pos: [lerp(-7.0, 5.6, u), lerp(2.4, 1.9, u), lerp(6.4, 5.6, u)], look: [lerp(-6.0, 5.0, u), 0.9, -0.6] }), 60);
  // S14 chimneys rise: wide from the front-left, rising
  dir.follow(T0(14), (t, u) => { const a = lerp(-1.75, -0.7, ease.inOut(u)), r = lerp(4.2, 13, ease.inOut(u)); return { pos: [-8.05 + Math.sin(a) * r, lerp(1.6, 7.0, ease.inOut(u)), Math.cos(a) * r], look: [lerp(-8.05, -2.5, ease.inOut(u)), lerp(3.2, 3.8, u), 0] }; }, 55);
  // S15 enclosure: low front, pushing at the new hall door
  dir.follow(T0(15), (t, u) => ({ pos: [lerp(5.0, -2.6, u), lerp(1.3, 1.9, u), lerp(7.6, 6.2, u)], look: [lerp(0.8, -0.4, u), 1.5, P] }), 58);
  // S16 finale: crane up and back over the farm as modern dogtrots pop up
  dir.follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(8, 14, k), lerp(4, 38, k), lerp(14, 62, k)], look: [lerp(0, 0, k), lerp(2, 0, k), lerp(0, -8, k)] }; }, 62);
  // S17 hero orbit (golden)
  dir.follow(T0(17), (t, u) => { const a = lerp(1.05, -0.15, u), r = lerp(15, 12.5, u); return { pos: [Math.sin(a) * r, lerp(3.4, 2.6, u), Math.cos(a) * r + 1], look: [0, lerp(3.0, 2.6, u), 0] }; }, 55);
  // S18 ending: low beside Gus in the yard, the breezeway (dogs) behind, sliding alongside
  dir.follow(T0(18), (t, u) => { const a = lerp(0.8, -0.3, u), r = lerp(5.8, 5.25, u), fl = 0.08 * (1 - Math.cos((t - T0(18)) * 4.4)) / 2;
    return { pos: [EP.x + Math.sin(a) * r, 1.75 + fl, EP.z + Math.cos(a) * r], look: [EP.x, 2.22 + fl, EP.z - 0.8] }; }, 50);
  dir.punch([wSteamy, wLogs0, wEarly, wPen1, wHaul, wTwenty, wSqueezed, wSecond, wRain, wRoof, wTunnel, wCoolest, wName, wFetch, ARR + 0.4, wCooking, wChimney, wHall, wNew, T0(17) + 0.2].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: wPen1 - 0.05, type: 'thud' }, { t: T1(4) - 0.1, type: 'thud' }, { t: wRoof + 0.55, type: 'thud' }, { t: wFetch - 0.1, type: 'pop' }, { t: ARR + 0.4, type: 'thud' }, { t: ARR + 0.75, type: 'pop' }, { t: wHall - 0.3, type: 'ding' }, { t: T0(18) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity + ending metrics (stderr) ----------------
  {
    const bad = [];
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); dir.apply(t); const c = camera.position; let why = '';
      if (c.y < 0.3) why = 'ground';
      // pens (walls up to the roof line) when built
      for (const pen of pens) { if (!pen.m.visible) continue; const top = pen.roof.visible ? pen.roof.position.y + RIDGE + 0.2 : WH + 0.2;
        if (Math.abs(c.x - pen.cx) < P + 0.45 && Math.abs(c.z) < P + 0.45 && c.y < top) { const cutOpen = inS(t, 13) && c.z > P - 0.3; if (!cutOpen) why = 'pen' + pen.cx; } }
      if (bigRoof.visible && Math.abs(c.x) < BR / 2 + 0.2 && Math.abs(c.z) < P + EAVE + 0.3 && c.y > bigRoof.position.y - 0.35 && c.y < bigRoof.position.y + RIDGE + 0.4) why = 'roof';
      for (const g of chimneys) if (g.visible && Math.abs(c.x - g.position.x) < 0.8 && Math.abs(c.z) < 1.2 && c.y < CH_H + 0.3) why = 'chimney';
      for (const g of encl) if (g.visible && Math.abs(c.z - g.position.z) < 0.3 && Math.abs(c.x) < 1.6) why = 'encl';
      for (const [x, z] of trunks) if (Math.abs(c.x - x) < 0.6 && Math.abs(c.z - z) < 0.6 && c.y < 14) { why = 'tree'; break; }
      if (ox.visible && Math.abs(c.x - ox.position.x) < 1.5 && Math.abs(c.z - ox.position.z) < 0.8) why = 'ox';
      for (const g of modern) if (g.visible && Math.abs(c.x - g.position.x) < 11 && Math.abs(c.z - g.position.z) < 11 && c.y < 9) why = 'modern';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    console.error(bad.length ? 'dt: camera inside geometry at ' + bad.join(' ') : 'dt: camera clear of geometry at all samples');
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(18) + 0.6, T0(18) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      const toCam = camera.position.clone().sub(gusF.position); const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gusF.quaternion); const turn = THREE.MathUtils.radToDeg(Math.acos(fwd.dot(toCam.setY(0).normalize())));
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`dt ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% turn=${turn.toFixed(0)}deg bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

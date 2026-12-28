// Mehrangarh Fort, Jodhpur — scene + shot list. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, elephant, rickshaw, skates, rockTexture, sandstoneTexture, houseTexture, jaliTexture, groundTexture } from './lib.js';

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

  // ---------------- terrain: the rock hill (ellipse plateau with sheer cliffs) + an east spur ----------------
  const H = 55, A = 95, B = 40;            // plateau height and half-axes
  const noise = (x, z) => Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.43 - x * 0.11) + 0.5 * Math.sin(x * 0.9 + 1.3) * Math.sin(z * 0.7 + 0.4);
  const hAt = (x, z) => {
    const s = Math.hypot(x / A, z / B) + 0.018 * noise(x, z);
    let h = 0;
    if (s < 1) h = H + 0.4 * noise(x * 0.5, z * 0.5);
    else if (s < 1.16) h = H * Math.pow(1 - (s - 1) / 0.16, 0.35);
    if (s >= 1.1 && s < 1.5) h = Math.max(h, 9 * Math.pow(1 - (s - 1.1) / 0.4, 2));   // talus
    if (x > 78) { const f = 1 - (x - 78) / 142, u = Math.abs(z) / 30; if (f > 0 && u < 1) h = Math.max(h, H * f * (1 - Math.pow(u, 3)) + 0.5 * noise(x, z)); }
    return h;
  };
  const rockTex = rockTexture(17); rockTex.repeat.set(1, 1);
  { const g = new THREE.PlaneGeometry(500, 220, 500, 220); g.rotateX(-Math.PI / 2); g.translate(60, 0, 0);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = hAt(x, z); P.setY(i, h > 0.01 ? h : -0.08); }
    g.computeVertexNormals();
    const N = g.attributes.normal, uv = g.attributes.uv, col = new Float32Array(P.count * 3), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i);
      const flat = clamp((ny - 0.6) / 0.4); uv.setXY(i, (x * 0.7 + z * 0.7) / 16, y / 9 + flat * (x - z) / 16);
      c.setRGB(1, 1, 1); if (flat > 0.5 && y > 3) c.setRGB(1.05, 1.0, 0.92); if (y < 1) c.setRGB(1.1, 1.05, 0.95);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rockTex, vertexColors: true, roughness: 1 })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
    var terrain = m; }
  const gTex = groundTexture(3, [206, 182, 142]); gTex.repeat.set(200, 200);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // distant desert hills on the horizon (keeps the frame bottom/top filled)
  { const r = rng(4); for (let k = 0; k < 16; k++) { const a = r() * TAU, d = 700 + r() * 300; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), kit.mat(0xc8a27a)); m.scale.set(120 + r() * 120, 30 + r() * 50, 80 + r() * 80); m.position.set(Math.cos(a) * d, -2, Math.sin(a) * d); scene.add(m); } }

  // ---------------- the blue city ----------------
  const STREET_X = -20;                       // hook street (runs along z on the south side)
  const RD = { C: V3(250, 0, 0), G: V3(225, 0, 0) };   // approach corner + gate 1
  const cityOK = (x, z) => {
    const s = Math.hypot(x / A, z / B); if (s < 1.55) return false;
    if (x > 60 && x < 236 && Math.abs(z) < 42) return false;         // spur
    if (x > 205 && x < 380 && z > -26 && z < 120) return false;      // approach diorama
    if (x > 236 && x < 380 && Math.abs(z) < 14) return false;         // straight approach
    if (Math.abs(x - STREET_X) < 4.2 && z > 40 && z < 220) return false;
    return true;
  };
  const HOUSES = [];
  { const r = rng(11), cell = 7.2;
    for (let x = -330; x < 360; x += cell) for (let z = -300; z < 320; z += cell) {
      const d = Math.hypot(x, z * 1.4); if (d > 380) continue;
      if (r() > (d < 200 ? 0.9 : 0.7)) continue;
      const w = cell * (0.62 + r() * 0.3), dd = cell * (0.62 + r() * 0.3), cx = x + (r() - 0.5) * 1.2, cz = z + (r() - 0.5) * 1.2;
      if (!cityOK(cx, cz)) continue;
      const h = 4 + r() * 5 + (r() < 0.12 ? 4 : 0);
      const blueBias = (z > -20 ? 0.85 : 0.55) - d / 900;
      const blues = [0x4f86cf, 0x6c9ee0, 0x3e72c0, 0x8db8ea, 0x2f62b0, 0x5a93d8, 0xa9cdf0];
      const others = [0xe9dcc4, 0xdcc3a0, 0xf1ebe0, 0xd8b08a];
      const c = r() < blueBias ? blues[Math.floor(r() * blues.length)] : others[Math.floor(r() * others.length)];
      HOUSES.push({ x: cx, z: cz, w, d: dd, h, c, ry: (r() - 0.5) * 0.12, tank: r() < 0.35 });
    } }
  const hTex = houseTexture(3); hTex.repeat.set(1, 1);
  const facade = new THREE.MeshStandardMaterial({ map: hTex, roughness: 0.9 }), roofM = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 1 });
  const houseMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [facade, facade, roofM, roofM, facade, facade], HOUSES.length);
  { const col = new THREE.Color(); HOUSES.forEach((o, i) => { dm.position.set(o.x, o.h / 2, o.z); dm.rotation.set(0, o.ry, 0); dm.scale.set(o.w, o.h, o.d); dm.updateMatrix(); houseMesh.setMatrixAt(i, dm.matrix); houseMesh.setColorAt(i, col.setHex(o.c)); }); }
  houseMesh.castShadow = houseMesh.receiveShadow = true; houseMesh.frustumCulled = false; scene.add(houseMesh);
  { const L = []; HOUSES.forEach(o => { L.push({ p: [o.x, o.h + 0.35, o.z], s: [o.w + 0.25, 0.7, o.d + 0.25], ry: o.ry, c: o.c }); if (o.tank) L.push({ p: [o.x + o.w * 0.22, o.h + 1.2, o.z - o.d * 0.2], s: [1.1, 1.4, 1.1], c: 0x2b2b2b }); });
    const m = instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), L); m.castShadow = true; }

  // ---------------- materials ----------------
  const wallTex = sandstoneTexture(5); wallTex.repeat.set(1, 1);
  const wallClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, clippingPlanes: [wallClip], clipShadows: true });
  const stoneMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
  const palTex = sandstoneTexture(8, 256, 256, 16, [196, 132, 92]); palTex.repeat.set(3, 2);
  const palMat = new THREE.MeshStandardMaterial({ map: palTex, roughness: 0.9 });
  const jaliDark = jaliTexture(false, 8); jaliDark.repeat.set(6, 1);
  const jaliBandMat = new THREE.MeshStandardMaterial({ map: jaliDark, color: 0xe7b48a, roughness: 0.9 });
  const darkMat = kit.mat(0x2a1a12), woodMat = kit.mat(0x6b4226), ironMat = kit.mat(0x3a3d42, { metalness: 0.5, roughness: 0.5 });
  const pavTex = groundTexture(9, [214, 186, 150]); pavTex.repeat.set(30, 12);

  // ---------------- the fort wall ring ----------------
  const WA = A - 2.5, WB = B - 2.5, WT = 5, WH = 16, WBOT = H - 18, WTOP = H + WH;
  const ellP = a => [WA * Math.cos(a), WB * Math.sin(a)];
  const segs = [], toy = [], merl = [];
  { let th = 0;
    while (th < TAU - 1e-6) { const [x0, z0] = ellP(th); let th2 = th + 0.004; while (th2 < TAU && Math.hypot(ellP(th2)[0] - x0, ellP(th2)[1] - z0) < 3.2) th2 += 0.002; th2 = Math.min(th2, TAU); const [x1, z1] = ellP(th2);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0) + 0.25, ry = -Math.atan2(z1 - z0, x1 - x0);
      segs.push({ p: [mx, (WBOT + WTOP) / 2, mz], s: [len, WTOP - WBOT, WT], ry });
      toy.push({ p: [mx, H + 1.5, mz], s: [len, 3, 0.8], ry });
      const nx = Math.cos(ry + Math.PI / 2), nz = -Math.sin(ry + Math.PI / 2);   // segment normal (sign fixed below)
      const out = (mx * nx / WA ** 2 + mz * nz / WB ** 2) > 0 ? 1 : -1;
      merl.push({ p: [mx + nx * out * (WT / 2 - 0.4), WTOP + 0.8, mz + nz * out * (WT / 2 - 0.4)], s: [1.3, 1.6, 0.8], ry });
      th = th2; } }
  const wall = instBoxes(scene, wallMat, segs);
  const toyWall = instBoxes(scene, kit.mat(0xd9b48a), toy);
  const merlons = instBoxes(scene, stoneMat, merl);
  const BAST = [];
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU; if (Math.cos(a) > 0.93) continue; const [x, z] = ellP(a); const n = V3(x / WA ** 2, 0, z / WB ** 2).normalize(); BAST.push([x + n.x * 2.2, z + n.z * 2.2]); }
  const bast = BAST.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, WTOP - WBOT + 1.2, 18), wallMat); m.position.set(x, (WBOT + WTOP + 1.2) / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
  const bastCaps = BAST.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.4, 1.0, 18), stoneMat); m.position.set(x, WTOP + 1.6, z); m.castShadow = true; scene.add(m); return m; });
  // plateau courtyard paving
  const court = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ map: pavTex, roughness: 1 })); court.rotation.x = -Math.PI / 2; court.scale.set(WA - 2, WB - 2, 1); court.position.y = H + 0.75; court.receiveShadow = true; scene.add(court);

  // ---------------- palace complex (north half of the plateau) ----------------
  const palace = new THREE.Group(); scene.add(palace);
  const PAL = [{ c: [-30, -16], s: [40, 22, 14] }, { c: [6, -20], s: [26, 28, 12] }, { c: [-58, -10], s: [18, 16, 14] }, { c: [-10, -4], s: [14, 12, 8] }];
  const jaliBands = [];
  PAL.forEach(({ c: [x, z], s: [w, h, d] }, k) => {
    kit.box(palace, [w, h, d], 0, [x, H, z], { material: palMat });
    kit.box(palace, [w + 0.8, 0.8, d + 0.8], 0xe8c49a, [x, H + h, z]);
    const floors = Math.floor(h / 6.5);
    for (let f = 0; f < floors; f++) {
      const y = H + 3.2 + f * 6.2;
      const band = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.86, 3.0), jaliBandMat.clone()); band.material.map = jaliDark.clone(); band.material.map.repeat.set(Math.round(w * 0.86 / 3), 1); band.material.map.needsUpdate = true;
      band.position.set(x, y + 1.5, z + d / 2 + 0.06); palace.add(band); jaliBands.push(band);
      kit.box(palace, [w * 0.9, 0.35, 1.0], 0xe8c49a, [x, y - 0.3, z + d / 2 + 0.4]);
      // jharokha balconies with little domes
      for (let j = -1; j <= 1; j += 2) { const bx = x + j * w * 0.28; kit.box(palace, [3.2, 3.2, 1.6], 0xd9a578, [bx, y, z + d / 2 + 0.8]); const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 6, 0, TAU, 0, Math.PI / 2), kit.mat(0xe8c49a)); dome.scale.y = 0.7; dome.position.set(bx, y + 3.3, z + d / 2 + 0.8); dome.castShadow = true; palace.add(dome); }
    }
    // rooftop pavilions
    for (let j = 0; j < 2; j++) { const px = x + (j ? 1 : -1) * w * 0.3, py = H + h + 0.8; for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) kit.box(palace, [0.4, 2.6, 0.4], 0xe8c49a, [px + dx * 1.4, py, z + dz * 1.4]); kit.box(palace, [3.6, 0.4, 3.6], 0xe8c49a, [px, py + 2.6, z]); const dm2 = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 6, 0, TAU, 0, Math.PI / 2), kit.mat(0xefd2ae)); dm2.position.set(px, py + 3.0, z); dm2.castShadow = true; palace.add(dm2); }
  });
  palace.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // hero jali room (S12): pavilion on the plateau, jali wall facing +z (outside)
  const R0 = V3(36, H + 0.75, -10);
  const room = new THREE.Group(); room.position.copy(R0); scene.add(room);
  { const RW = 12, RH = 7, RDp = 10;
    kit.box(room, [RW, 0.3, RDp], 0xcfa27a, [0, 0, 0]);
    kit.box(room, [RW + 1, 0.8, RDp + 1], 0, [0, RH, 0], { material: palMat });
    kit.box(room, [0.6, RH, RDp], 0, [-RW / 2, 0, 0], { material: palMat }); kit.box(room, [0.6, RH, RDp], 0, [RW / 2, 0, 0], { material: palMat });
    kit.box(room, [RW, RH, 0.6], 0, [0, 0, -RDp / 2], { material: palMat });
    // front wall frame around the screen
    kit.box(room, [RW, 1.0, 0.6], 0, [0, 0, RDp / 2], { material: palMat }); kit.box(room, [RW, 1.2, 0.6], 0, [0, RH - 1.2, RDp / 2], { material: palMat });
    kit.box(room, [1.2, RH, 0.6], 0, [-RW / 2 + 0.6, 0, RDp / 2], { material: palMat }); kit.box(room, [1.2, RH, 0.6], 0, [RW / 2 - 0.6, 0, RDp / 2], { material: palMat });
    const jt = jaliTexture(true, 8); jt.repeat.set(3, 2);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(RW - 2.4, RH - 2.2), new THREE.MeshStandardMaterial({ map: jt, color: 0xe2ae84, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
    screen.position.set(0, 1.0 + (RH - 2.2) / 2, RDp / 2); screen.castShadow = true; room.add(screen);
    kit.box(room, [3.5, 0.4, 2.5], 0x8a2f3a, [-2.8, 0.3, 1.5]);   // cushion
    room.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  }
  const sitter = folk(kit, room, 0xf3e6c8, 2, { turban: 0xd8453a }); sitter.position.set(-2.8, 0.7, 1.5); sitter.rotation.y = -Math.PI / 2;
  sitter.userData.legs.forEach(l => (l.rotation.z = Math.PI / 2)); sitter.userData.body.position.y = -0.55;
  const NBR = 90, breeze = inst(scene, new THREE.BoxGeometry(0.035, 0.035, 1), kit.mat(0xffffff, { transparent: true, opacity: 0.6, emissive: 0xffffff, emissiveIntensity: 0.4 }), NBR, false);
  const BR = []; { const r = rng(33); for (let i = 0; i < NBR; i++) BR.push([(r() - 0.5) * 8.4, 1.4 + r() * 4.2, r()]); }

  // ---------------- gates ----------------
  const mkGate = (parent, sc = 1, doors = false) => {
    const g = new THREE.Group(); parent.add(g);
    for (const s of [1, -1]) { kit.box(g, [6, 16, 6], 0, [0, 0, s * 5.6], { material: stoneMat }); kit.box(g, [6.6, 1, 6.6], 0xe8c49a, [0, 16, s * 5.6]);
      const dmm = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 6, 0, TAU, 0, Math.PI / 2), kit.mat(0xe8c49a)); dmm.position.set(0, 17, s * 5.6); dmm.castShadow = true; g.add(dmm); }
    kit.box(g, [6, 5, 5.4], 0, [0, 9.5, 0], { material: stoneMat });
    kit.box(g, [0.4, 2.2, 4.6], 0xe8c49a, [3.05, 11.6, 0]);
    const leaves = [];
    if (doors) for (const s of [1, -1]) { const piv = new THREE.Group(); piv.position.set(2.2, 0, s * 2.6); g.add(piv); kit.box(piv, [0.5, 9.4, 2.6], 0, [0, 0, -s * 1.3], { material: woodMat }); for (let r = 0; r < 4; r++) kit.box(piv, [0.56, 0.25, 2.6], 0, [0, 1 + r * 2.4, -s * 1.3], { material: ironMat }); leaves.push(piv); }
    else kit.box(g, [0.3, 9.4, 5.2], 0, [-0.2, 0, 0], { material: darkMat });
    g.scale.setScalar(sc); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData.leaves = leaves; return g;
  };
  // gate 1 (diorama) at the east foot, facing +x, with wall stubs
  const gate1 = mkGate(scene, 1, true); gate1.position.copy(RD.G);
  for (const s of [1, -1]) kit.box(scene, [5, 13, 34], 0, [RD.G.x - 1, 0, s * 25.6], { material: stoneMat });
  // iron spikes on the doors (S9): 3 rows x 3 per leaf, pointing +x
  const spikes = [];
  gate1.userData.leaves.forEach((piv, li) => { const s = li === 0 ? 1 : -1; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 8), ironMat); m.rotation.z = -Math.PI / 2; m.position.set(0.9, 3.4 + r * 1.7, -s * (0.45 + c * 0.85)); m.castShadow = true; piv.add(m); m.userData.row = r; m.userData.base = m.scale.clone(); spikes.push(m); } });
  // approach roads: fixed piece corner -> gate; swinging piece at the corner (straight in S1-S6, bent from S7)
  const roadTex = groundTexture(21, [170, 140, 110]); roadTex.repeat.set(2, 20);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 1 });
  kit.box(scene, [RD.C.x - RD.G.x + 7, 0.3, 7.5], 0, [(RD.C.x + RD.G.x) / 2, 0, 0], { material: roadMat });
  for (const s of [1, -1]) kit.box(scene, [RD.C.x - RD.G.x - 3, 2.2, 1], 0, [(RD.C.x + RD.G.x) / 2 + 1.5, 0, s * 4.3], { material: stoneMat });
  const pivot = new THREE.Group(); pivot.position.copy(RD.C); scene.add(pivot);
  kit.box(pivot, [100, 0.3, 7.5], 0, [50 + 3.5, 0, 0], { material: roadMat });
  for (const s of [1, -1]) kit.box(pivot, [92, 2.2, 1], 0, [50 + 8, 0, s * 4.3], { material: stoneMat });
  const cornerWall = kit.box(scene, [1.2, 6, 9], 0, [RD.C.x + 4.4, 0, 0], { material: stoneMat });
  const cornerWall2 = kit.box(scene, [8.6, 6, 1.2], 0, [RD.C.x, 0, -4.4], { material: stoneMat });

  // zigzag road with seven gates up the spur (gate 1 = the diorama gate)
  const ZP = [[225, 0], [200, 14], [174, -12], [150, 12], [128, -10], [110, 9], [96, -3]].map(([x, z]) => V3(x, hAt(x, z), z));
  const zz = []; for (let k = 0; k < ZP.length - 1; k++) { const a = ZP[k], b = ZP[k + 1], n = Math.ceil(a.distanceTo(b) / 3); for (let j = 0; j < n; j++) { const p = a.clone().lerp(b, (j + 0.5) / n); p.y = hAt(p.x, p.z) + 0.25; zz.push({ p: [p.x, p.y, p.z], s: [3.4, 0.5, 5], ry: -Math.atan2(b.z - a.z, b.x - a.x), seg: k, j: j / n }); } }
  const zRoad = instBoxes(scene, roadMat, zz);
  const zGates = ZP.slice(1).map((p, k) => { const g = mkGate(scene, 0.55); const nb = ZP[k + 2] || ZP[k + 1].clone().add(V3(-5, 0, 0)), pa = ZP[k]; const dx = pa.x - nb.x, dz = pa.z - nb.z; g.position.set(p.x, p.y - 0.4, p.z); g.rotation.y = -Math.atan2(dz, dx); return g; });

  // naive version (S1-S2): straight ramp up the spur crest + a small gate in the toy wall
  const naive = new THREE.Group(); scene.add(naive);
  { const n = 44; for (let j = 0; j < n; j++) { const x = lerp(226, 92, (j + 0.5) / n); kit.box(naive, [3.4, 0.6, 6], 0, [x, hAt(x, 0) - 0.1, 0], { material: roadMat }); } }
  const toyGate = kit.box(naive, [2.5, 5, 6], 0xc89a70, [WA + 0.5, H, 0]);
  kit.box(naive, [2.7, 3, 3], 0x2a1a12, [WA + 1.2, H, 0]);

  // quarry pits + flying blocks (S3)
  const PITS = [[-24, 18], [-6, 22], [12, 19], [-38, 22], [26, 22]].map(([x, z]) => V3(x, H + 0.8, z));
  const pits = PITS.map(p => { const m = kit.box(scene, [4.2, 0.08, 3.0], 0x4a2a1c, [p.x, p.y, p.z]); return m; });
  const NFB = 14, flyB = inst(scene, new THREE.BoxGeometry(2.6, 1.3, 1.6), stoneMat, NFB);
  // sledge + workers (S2) on the naive ramp
  const sledge = new THREE.Group(); scene.add(sledge); kit.box(sledge, [3.2, 0.3, 2], 0x6b4226, [0, 0, 0]); kit.box(sledge, [2.6, 1.6, 1.7], 0, [0, 0.3, 0], { material: stoneMat });
  const workers = []; for (let k = 0; k < 6; k++) { const f = folk(kit, scene, [0xf3e6c8, 0xd8453a, 0xe8b04a, 0xffffff, 0x4f86cf, 0xc86a3a][k], k * 1.3, { turban: [0xd8453a, 0xf2b632, 0xe86a9a, 0xff8a2b, 0xf2b632, 0xd8453a][k] }); workers.push(f); }
  const ropes = [0, 1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.06, 0xd9c49a));
  // dimension rods
  const dimMat = kit.mat(0xffb648, { emissive: 0x553300, emissiveIntensity: 0.6 });
  const HROD = V3(-36, 0, 0); HROD.z = WB * Math.sqrt(1 - (HROD.x / WA) ** 2) + WT / 2 + 2.0;
  const rod36 = kit.rod(scene, [HROD.x, H, HROD.z], [HROD.x, WTOP, HROD.z], 0.4, 0, { material: dimMat });
  const rod21 = kit.rod(scene, [HROD.x - 4, WTOP + 2.2, HROD.z - WT - 2.0], [HROD.x - 4, WTOP + 2.2, HROD.z - 2.0], 0.4, 0, { material: dimMat });
  const rodEnds = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), dimMat); scene.add(m); return m; });

  // ---------------- people, vehicles, elephant ----------------
  const tops = [0xf3e6c8, 0xd8453a, 0xe8b04a, 0xffffff, 0x4f86cf, 0xc86a3a, 0xe86a9a, 0x6cc3a0];
  const turbans = [0xd8453a, 0xf2b632, 0xe86a9a, 0xff8a2b, null, null, 0xd8453a, null];
  const street = []; for (let k = 0; k < 16; k++) street.push(folk(kit, scene, tops[k % 8], k * 0.7, { turban: turbans[k % 8] }));
  const ricks = [0, 1, 2].map(k => rickshaw(kit, scene, [0x2e9e5b, 0x1d1d1d, 0x2e9e5b][k], [0xf2c14e, 0xf2c14e, 0xf2c14e][k]));
  const visitors = []; for (let k = 0; k < 14; k++) visitors.push(folk(kit, scene, tops[(k + 3) % 8], k * 0.9, { turban: turbans[(k + 2) % 8] }));
  const ele = elephant(kit, scene); ele.scale.setScalar(1.25);
  const NSL = 26, speedL = inst(scene, new THREE.BoxGeometry(1, 0.08, 0.08), kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), NSL, false);
  const NDU = 18, dust = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xd9c3a0, { transparent: true, opacity: 0.7 }), NDU, false);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const sk = skates(kit, gus);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    h120: lab('≈ 120 M UP', { color: '#ffcf7a' }), jod: lab('JODHPUR, INDIA', { color: '#bfe3ff' }),
    first: lab('PLAN A', { color: '#fff2c8' }), straight: lab('ONE STRAIGHT ROAD', { color: '#fff2c8' }),
    uphill: lab('UPHILL. SLOWLY.', { color: '#ff9a7a' }),
    cut: lab('CUT FROM THE HILL', { color: '#fff2c8' }),
    seam: lab("WHERE'S THE SEAM?", { color: '#ffe08a' }),
    h36: lab('UP TO 36 M HIGH', { color: '#ffcf7a' }), w21: lab('UP TO 21 M WIDE', { color: '#ffcf7a' }),
    full: lab('FULL SPEED', { color: '#ff9a7a' }), bend: lab('SHARP BEND', { color: '#fff2c8' }), norun: lab('NO RUN-UP', { color: '#9effa8' }),
    spikes: lab('IRON SPIKES', { color: '#fff2c8' }),
    gates: [1, 2, 3, 4, 5, 6, 7].map(n => lab(n === 7 ? '7 GATES' : `GATE ${n}`, { color: n === 7 ? '#ffcf7a' : '#fff2c8' })),
    jali: lab('JALI', { color: '#ffcf7a' }), lace: lab('CARVED STONE SCREENS', { color: '#fff2c8' }),
    breeze: lab('SQUEEZE = SPEED UP', { color: '#bfe3ff' }), cool: lab('FEELS COOLER', { color: '#9effa8' }),
    old: lab('THE OLD CITY', { color: '#bfe3ff' }),
    y1459: lab('BEGUN 1459', { color: '#ffcf7a' }), y550: lab('550+ YEARS', { color: '#fff2c8' }),
    title: lab('MEHRANGARH FORT'), sub: lab('Jodhpur, India'),
  };
  const Bb = { hmph: kit.bubble(scene, 'Hmph.', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  const allL = [...Object.values(Lb).flat(), Bb.hmph, Bb.next]; allL.forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const h120T = wt(/120|hundred/i, 0, 2.8), jodT = wt(/jodhpur/i, 0, 4.4);
  const firstT = wt(/first/i, 1, 0.2), straightT = wt(/straight/i, 1, 2.5);
  const dragT = wt(/dragging/i, 2, 1.0), foreverT = wt(/forever/i, 2, 3.2);
  const cutT = wt(/cut/i, 3, 1.1), cliffT = wt(/cliff/i, 3, 4.1);
  const seamT = wt(/tell/i, 4, 3.0);
  const h36T = wt(/36|thirty/i, 5, 1.0), w21T = wt(/21|twenty/i, 5, 3.3);
  const eleT = wt(/elephant/i, 6, 2.8), fullT = wt(/full/i, 6, 3.8);
  const bendT = wt(/bend/i, 7, 2.5);
  const norunT = wt(/^no$/i, 8, 0.1), strollT = wt(/stroll/i, 8, 3.8);
  const spikeT = wt(/spikes/i, 9, 2.8), doorT = wt(/doors/i, 9, 1.2);
  const sevenT = wt(/seven|7/i, 10, 1.3);
  const jaliT = wt(/jolly|jali|jah/i, 11, 2.9), laceT = wt(/lace/i, 11, 4.2);
  const sqT = wt(/squeezing/i, 12, 0.2), coolT = wt(/cooler/i, 12, 3.3);
  const bendGT = wt(/bend/i, 13, 3.2), crawlT = wt(/crawl/i, 13, 4.3), likeT = wt(/elephant/i, 13, 5.5);
  const blueT = wt(/blue/i, 14, 4.5), oldT = wt(/old/i, 14, 2.5);
  const y1459T = wt(/1459|fourteen/i, 15, 0.8), y550T = wt(/550|five/i, 15, 2.6);
  const gusT = T0(13);
  const GBRAKE = bendGT - 0.35;        // Gus reaches the corner

  let skyTex = null;
  const camEnd = u => {
    const G = GP.clone(); G.y += 0.45;
    const k = clamp(u), d = 5.3, a = lerp(Math.PI - 0.6, Math.PI + 0.12, k), e = 0.32 + 0.04 * Math.sin(k * Math.PI);
    const fw = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.5, 0)).toArray() };
  };

  const GP = V3(-6, WTOP + 1.6, 0); GP.z = WB * Math.sqrt(1 - (GP.x / WA) ** 2) + WT / 2 - 0.4;   // finale perch on a south merlon
  kit.box(scene, [1.7, 1.6, 1.1], 0, [GP.x, WTOP, GP.z], { material: stoneMat });
  on(t => {
    // light: day; quick sun sweep in S15; golden for the reveal + ending
    const gold = prog(t, T0(16) - 0.4, 1.4);
    setGolden(gold);
    let focus = [0, H, 0];
    if (t < T0(1)) focus = [STREET_X, 20, 70]; else if ((t >= T0(6) && t < T0(10)) || (t >= T0(13) && t < T0(14))) focus = [260, 0, 20]; else if (t >= T0(10) && t < T0(11)) focus = [160, 20, 0]; else if (t >= T0(14) && t < T0(15)) focus = [0, 20, 70];
    sun.target.position.set(...focus);
    if (t >= T0(15) && t < T0(16)) { const a = lerp(-1.1, 1.0, prog(t, T0(15), D(15), ease.inOut)); sun.position.set(focus[0] + Math.sin(a) * 240, 70 + Math.cos(a) * 160, focus[2] + 140); }
    else sun.position.set(focus[0] + 120 + 120 * gold, focus[1] + 200 - 140 * gold, focus[2] + 140);

    // S0 street life
    street.forEach((p, k) => { p.visible = t < T0(1); if (!p.visible) return; const dirn = k % 2 ? 1 : -1, z = 150 - ((k * 9.3 + t * 1.6 * dirn) % 100 + 100) % 100; p.position.set(STREET_X + (k % 2 ? 1.6 : -1.6), 0, z + 40); p.rotation.y = dirn > 0 ? Math.PI / 2 : -Math.PI / 2; p.userData.walk(t, true); });
    ricks.forEach((r, k) => { r.visible = t < T0(1); if (!r.visible) return; const z = 175 - ((k * 37 + t * 9) % 120); r.position.set(STREET_X + (k % 2 ? -1.2 : 1.2), 0, z); r.rotation.y = Math.PI / 2; });

    // S1-S2 naive wall + straight ramp; S3-> real wall rises
    const naiveOn = t >= T0(1) && t < T0(3);
    naive.visible = naiveOn; toyWall.visible = naiveOn;
    if (naiveOn) { const k = pk(t, firstT, 0.6); toyWall.scale.y = Math.max(0.01, k); toyWall.position.y = 0; }
    let lvl = -100;
    if (t >= T0(3) && t < T0(4)) lvl = H + 0.5 + Math.ceil(prog(t, cutT - 0.2, cliffT - cutT + 0.6, ease.linear) * 7) / 7 * (WH * 0.55);
    else if (t >= T0(4) && t < T0(5)) lvl = H + WH * 0.55 + WH * 0.15 * prog(t, T0(4), D(4));
    else if (t >= T0(5)) lvl = t < T0(6) ? H + WH * 0.7 + WH * 0.32 * prog(t, T0(5) + 0.1, h36T - T0(5) + 0.5, ease.out) : 1000;
    wallClip.constant = lvl;
    const wOn = t >= T0(3); wall.visible = wOn; bast.forEach(m => (m.visible = wOn));
    const fullOn = t >= T0(5) && (t >= h36T + 0.4 || t >= T0(6)); merlons.visible = fullOn; bastCaps.forEach(m => (m.visible = fullOn));
    // quarry pits + flying blocks
    pits.forEach((m, k) => { m.visible = t >= cutT - 0.3 + k * 0.15; m.scale.set(1, 1, Math.max(0.01, pk(t, cutT - 0.3 + k * 0.15))); });
    flyB.visible = t >= T0(3) && t < T0(4);
    if (flyB.visible) { for (let i = 0; i < NFB; i++) { const p = PITS[i % PITS.length], c = ((t - cutT + 0.4) * 0.8 + i / NFB) % 1; if (t < cutT - 0.4) { dm.scale.setScalar(0.001); } else {
        const tx = p.x + ((i * 7) % 11 - 5) * 2.2, tz = WB * Math.sqrt(1 - (tx / WA) ** 2), ty = Math.max(H + 1, lvl - 0.6);
        dm.position.set(lerp(p.x, tx, c), lerp(p.y, ty, c) + Math.sin(c * Math.PI) * 9, lerp(p.z, tz, c)); dm.rotation.set(0, c * 3, 0); dm.scale.setScalar(1); }
        dm.updateMatrix(); flyB.setMatrixAt(i, dm.matrix); } flyB.instanceMatrix.needsUpdate = true; }
    // S2 sledge haul
    const hOn = t >= T0(2) && t < T0(3);
    sledge.visible = hOn; workers.forEach(w => (w.visible = hOn)); ropes.forEach(r => (r.visible = hOn));
    if (hOn) { const x = lerp(200, 194, prog(t, T0(2), D(2), ease.linear)), y = hAt(x, 0) + 0.35, slope = Math.atan((hAt(x - 2, 0) - hAt(x + 2, 0)) / 4);
      sledge.position.set(x, y, 0); sledge.rotation.set(0, 0, slope);
      workers.forEach((w, k) => { const row = Math.floor(k / 2), s = k % 2 ? 1 : -1, wx = x - 4.5 - row * 2.4, wz = s * 1.2; w.position.set(wx, hAt(wx, 0) + 0.2, wz); w.rotation.set(0, Math.PI, 0); w.userData.walk(t, true, 3.5); w.userData.body.rotation.z = -0.45; w.userData.arms.forEach(a => (a.rotation.z = -1.2)); });
      ropes.forEach((r, k) => { const s = k ? 1 : -1, a = V3(x - 1.6, y + 0.8, s * 0.5), b = V3(x - 9.5, hAt(x - 9.5, 0) + 1.3, s * 1.2); r.position.copy(a); r.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); r.scale.y = a.distanceTo(b); }); }

    // dimension rods (S5)
    const r36 = t >= T0(5) && t < T0(6), g36 = prog(t, h36T - 0.5, 0.8, ease.out), g21 = prog(t, w21T - 0.5, 0.7, ease.out);
    kit.growRod(rod36, r36 ? g36 : 0); kit.growRod(rod21, r36 ? g21 : 0);
    rodEnds[0].position.set(HROD.x, H, HROD.z); rodEnds[1].position.set(HROD.x, lerp(H, WTOP, g36), HROD.z);
    rodEnds[2].position.set(HROD.x - 4, WTOP + 2.2, HROD.z - WT - 2.0); rodEnds[3].position.set(HROD.x - 4, WTOP + 2.2, lerp(HROD.z - WT - 2.0, HROD.z - 2.0, g21));
    rodEnds.forEach((m, k) => (m.visible = r36 && (k < 2 ? g36 > 0.02 : g21 > 0.02)));

    // the approach: straight until S7, then folds into a dog-leg
    const bendK = t < T0(7) ? 0 : prog(t, T0(7) + 0.5, Math.max(0.8, bendT - T0(7) - 0.3), ease.inOut);
    pivot.rotation.y = -Math.PI / 2 * bendK;
    cornerWall.visible = bendK > 0.98; cornerWall2.visible = bendK > 0.98;
    // the gates up the spur
    const zgOn = t >= T0(10);
    zGates.forEach((g, k) => { const tk = T0(10) + 0.35 + (k + 1) * (sevenT - T0(10) + 1.2) / 6.5; const s = zgOn ? pk(t, Math.min(tk, T0(11) - 0.4)) : 0; g.visible = s > 0.001; g.scale.setScalar(0.55 * Math.max(0.001, s)); });
    zRoad.visible = t >= T0(10);
    // spikes pop row by row
    spikes.forEach(m => { const k = t >= T0(9) ? pk(t, doorT + 0.2 + m.userData.row * 0.35, 0.4) : 0; m.visible = k > 0.001; m.scale.copy(m.userData.base).multiplyScalar(Math.max(0.001, k)); });

    // elephant: S6 charge along the straight road; S8 along the bent road, stroll to the gate
    let eOn = false;
    if (t >= T0(6) && t < T0(7)) { eOn = true; const u = (t - T0(6)) / D(6); const x = lerp(340, 268, u); ele.position.set(x, 0, 0); ele.rotation.y = -Math.PI / 2; ele.userData.walk(t, true, 11, 0.6); ele.rotation.z = 0; }
    if (t >= T0(8) && t < T0(10)) { eOn = true; const u = clamp((t - T0(8)) / (D(8) + 0.2));
      // leg 1: from z=+58 down to the corner, decelerating; then turn and stroll to the gate
      let p, ry, sp;
      if (u < 0.62) { const k = ease.out(u / 0.62); p = V3(RD.C.x, 0, lerp(58, 5, k)); ry = Math.PI; sp = lerp(9, 3, k); }
      else { const k = (u - 0.62) / 0.38; const turn = clamp(k / 0.4); p = V3(lerp(RD.C.x, RD.G.x + 13, ease.inOut(clamp((k - 0.2) / 0.8))), 0, lerp(5, 0, turn)); ry = lerp(Math.PI, -Math.PI / 2, ease.inOut(turn)); sp = 2.5; }
      if (t >= T0(9)) { p = V3(RD.G.x + 13, 0, 0); ry = -Math.PI / 2; sp = 0; }
      ele.position.copy(p); ele.rotation.y = ry; ele.userData.walk(t, sp > 0, Math.max(sp, 1), sp > 6 ? 0.5 : 0.25); }
    ele.visible = eOn;
    const slOn = t >= T0(6) && t < T0(7);
    speedL.visible = slOn; dust.visible = slOn;
    if (slOn) { const ex = ele.position.x; for (let i = 0; i < NSL; i++) { const c = ((t * 2.2 + i / NSL) % 1); dm.position.set(ex + 4 + c * 14, 1 + (i * 37 % 50) / 50 * 5, ((i * 53 % 40) / 40 - 0.5) * 6); dm.rotation.set(0, 0, 0); dm.scale.set(2 + (i % 4), 1, 1); dm.updateMatrix(); speedL.setMatrixAt(i, dm.matrix); } speedL.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NDU; i++) { const c = ((t * 1.6 + i / NDU) % 1); dm.position.set(ex + 2 + c * 9, 0.4 + c * 1.5, ((i * 29 % 30) / 30 - 0.5) * 4); dm.rotation.set(i, i * 2, 0); dm.scale.setScalar(0.5 + c * 1.3); dm.updateMatrix(); dust.setMatrixAt(i, dm.matrix); } dust.instanceMatrix.needsUpdate = true; }

    // palace rises (S11), visible after
    palace.visible = t >= T0(11); if (palace.visible) palace.scale.set(1, Math.max(0.01, prog(t, T0(11) + 0.1, 1.4, ease.out)), 1);
    jaliBands.forEach((b, k) => (b.visible = t >= jaliT - 0.4 + (k % 6) * 0.08));
    room.visible = t >= T0(11);
    // breeze streaks (S12): slow outside, fast and stretched once through the screen
    breeze.visible = t >= T0(12) && t < T0(13);
    if (breeze.visible) { const zf = R0.z + 5; for (let i = 0; i < NBR; i++) { const [bx, by, ph] = BR[i]; const c = ((t - T0(12)) * 0.45 + ph) % 1; let z, len;
        if (c < 0.5) { z = zf + 14 - c / 0.5 * 14; len = 0.5; } else { z = zf - (c - 0.5) / 0.5 * 11; len = 1.6; }
        dm.position.set(R0.x + bx + Math.sin(t * 2 + i) * 0.1, R0.y + by + Math.sin(c * 9 + i) * 0.06, z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, len); dm.updateMatrix(); breeze.setMatrixAt(i, dm.matrix); }
      breeze.instanceMatrix.needsUpdate = true; }

    // visitors: on the zigzag road (S10) and the courtyard (S14-S16)
    visitors.forEach((p, k) => { const zOn = t >= T0(10) && t < T0(11), cOn = t >= T0(14) && t < T0(17);
      p.visible = zOn || cOn; if (!p.visible) return;
      if (zOn) { const f = ((t * 0.02 + k / 14) % 1) * (ZP.length - 1), si = Math.floor(f), a = ZP[si], b = ZP[si + 1], q = a.clone().lerp(b, f - si); p.position.set(q.x, hAt(q.x, q.z) + 0.5, q.z + (k % 2 ? 0.8 : -0.8)); p.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); }
      else { const ang = k / 14 * TAU + t * 0.05; p.position.set(-30 + Math.cos(ang) * 30, H + 0.75, 14 + Math.sin(ang) * 6); p.rotation.y = -ang - Math.PI / 2; }
      p.userData.walk(t, true); });

    // Gus: roller-skate test of the bent road (S13); finale on the south parapet (S17)
    let gOn = false; sk.visible = false;
    if (t >= gusT && t < T0(14)) {
      gOn = true; sk.visible = true; gus.scale.setScalar(1.3);
      let x = RD.C.x, z, ry = Math.PI / 2, tilt = 0, flap = false, wob = 0;   // ry: beak toward -z (facing the corner)
      if (t < GBRAKE) { const k = (t - gusT) / (GBRAKE - gusT); z = lerp(18, 7, ease.in(k) * 0.4 + k * 0.6); tilt = -0.15; }
      else if (t < GBRAKE + 0.6) { const k = (t - GBRAKE) / 0.6; z = lerp(7, 2.6, ease.out(k)); tilt = 0.45 * Math.sin(k * Math.PI); flap = true; ry = Math.PI / 2 + 0.9 * ease.out(k); }
      else { const k = clamp((t - GBRAKE - 0.6) / (T0(14) - GBRAKE - 0.8)); z = lerp(2.6, 0.2, clamp(k * 3)); x = lerp(RD.C.x, RD.C.x - 7, k); ry = lerp(Math.PI / 2 + 0.9, Math.PI, clamp(k * 2.5)); wob = Math.sin(t * 9) * 0.18; }
      gus.position.set(x, 0.15, z); gus.rotation.set(wob, ry, tilt);
      gus.userData.flap(t, flap);
      sk.userData.wheels.forEach(w => (w.rotation.y = t * 30));
    }
    if (t >= T0(17)) {
      gOn = true; gus.scale.setScalar(0.52);
      const k = prog(t, T0(17), 0.7, ease.out);
      gus.position.set(GP.x + lerp(2.5, 0, k), GP.y + lerp(2.2, 0, k), GP.z + lerp(-1.5, 0, k));
      // face the camera (camera sits north of him, slightly to the east)
      const cpa = camEnd((t - T0(17)) / (timing.duration - T0(17))).pos, a = Math.atan2(-(cpa[2] - GP.z), cpa[0] - GP.x);
      gus.rotation.set(0, a + 0.55 + Math.sin(t * 3.1) * 0.12 * (k >= 1), 0.06 * Math.sin(t * 6.2) * (k >= 1));
      const burst = k >= 0.98 && t > T0(17) + 0.9 && t < timing.duration - 0.6 && ((t - T0(17) - 0.9) % 0.8) < 0.3;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOP = 1.05, T2 = TOP - 0.42;
    shown(Lb.h120, t, h120T - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.jod, t, jodT - 0.2, T0(1), 0, T2, 0.08, cam);
    shown(Lb.first, t, firstT - 0.1, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.straight, t, straightT - 0.2, T0(2), 0, T2, 0.08, cam);
    shown(Lb.uphill, t, dragT, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.cut, t, cutT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.seam, t, seamT - 0.4, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.h36, t, h36T - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.w21, t, w21T - 0.1, T0(6), 0, T2, 0.1, cam);
    shown(Lb.full, t, fullT - 0.3, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.bend, t, bendT - 0.2, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.norun, t, norunT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.spikes, t, spikeT - 0.3, T0(10), 0, TOP, 0.1, cam);
    const gi = t >= T0(10) && t < T0(11) ? Math.min(6, Math.floor((t - T0(10) - 0.35) / ((sevenT - T0(10) + 1.2) / 6.5))) : -1;
    Lb.gates.forEach((o, k) => { if (k === Math.max(0, gi) && gi >= 0) screenPlace(o, cam, 0, TOP, fit(o, 0.1), 1); else o.visible = false; });
    shown(Lb.jali, t, jaliT - 0.1, T0(12), 0, TOP, 0.11, cam);
    shown(Lb.lace, t, laceT - 0.3, T0(12), 0, T2, 0.075, cam);
    shown(Lb.breeze, t, sqT + 0.2, T0(13), 0, TOP, 0.09, cam);
    shown(Lb.cool, t, coolT - 0.2, T0(13), 0, T2, 0.09, cam);
    if (t >= crawlT - 0.2 && t < T0(14)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(Bb.hmph, cam, clamp(hx * ASP + 0.06, -0.75, 0.25), clamp(hy * 1.78 + 0.3, 0.3, 0.8), fit(Bb.hmph, 0.085), pk(t, crawlT - 0.2)); } else Bb.hmph.visible = false;
    shown(Lb.old, t, oldT - 0.2, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.y1459, t, y1459T - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.y550, t, y550T - 0.1, T0(16), 0, T2, 0.1, cam);
    shown(Lb.title, t, T0(16) + 0.3, T0(17), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(16) + 0.8, T0(17), 0, 0.88, 0.06, cam);
    if (t >= T0(17) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(Bb.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.37), 0.09, pk(t, T0(17) + 0.6));
    } else Bb.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const cliffZ = B * 1.06;
  // S0 hook: low and fast up the blue street, then straight up the cliff face to the bare hilltop
  dir.follow(0, (t, u) => {
    const a = clamp(u / 0.42), b = clamp((u - 0.42) / 0.58);
    if (u < 0.42) { const z = lerp(165, 92, ease.linear(a)); return { pos: [STREET_X + Math.sin(t * 1.7) * 0.8, 3.2 + a * 3, z], look: [STREET_X + Math.sin(t * 1.7 + 0.6), lerp(4, 14, a * a), z - 18] }; }
    const kb = ease.cruise(b), z = lerp(92, cliffZ + 9, ease.out(b)), y = lerp(6, H + 18, kb);
    return { pos: [STREET_X + lerp(0, 6, kb), y, z], look: [STREET_X + lerp(0, 10, kb), lerp(14, H + 4, kb) + lerp(30, 0, kb), lerp(z - 18, 0, kb)] };
  });
  // S1 wide: toy wall + straight road to one gate
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(255, 225, k), lerp(98, 104, k), lerp(130, 112, k)], look: [lerp(80, 60, k), lerp(42, 48, k), 0] }; });
  // S2 beside the hauling crew on the ramp
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u), x = lerp(200, 194, k); return { pos: [x + lerp(-2, -6, k), hAt(x, 0) + lerp(4, 6, k), lerp(11, 9, k)], look: [x - 5, hAt(x - 5, 0) + 1.5, 0] }; });
  // S3 on the plateau: blocks lift from the pits into the rising south wall
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-22, -8, k), H + lerp(10, 8, k), lerp(4, 10, k)], look: [lerp(-6, 4, k), H + 4, 32] }; });
  // S4 slide up the cliff face into the wall
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-14, -2, k), lerp(H - 24, H + 18, k), lerp(cliffZ + 22, cliffZ + 13, k)], look: [lerp(-12, -4, k), lerp(H - 18, H + 12, k), WB] }; });
  // S5 outside the wall by the height rod, rising to show the top width
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-12, -18, k), lerp(H + 6, WTOP + 16, k), HROD.z + lerp(34, 22, k)], look: [HROD.x - 1, lerp(H + 9, WTOP, k), HROD.z - 2] }; });
  // S6 low tracking ahead of the charging elephant
  dir.follow(T0(6), (t, u) => { const ex = lerp(340, 268, u); const cx = lerp(327, 260, u); return { pos: [cx + Math.sin(t * 9) * 0.2, 3.4 + Math.sin(t * 11) * 0.18, 2.6], look: [ex, 3.0, -0.6] }; });
  // S7-S8 high three-quarter: the road folds into a dog-leg, then the elephant strolls round it
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(282, 270, k), lerp(26, 19, k), lerp(46, 36, k)], look: [lerp(248, 245, k), 1, lerp(14, 8, k)] }; });
  // S8 close beside the elephant as it slows at the corner and strolls to the gate
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u), e = ele.position; return { pos: [RD.C.x + lerp(-12, -10, k), lerp(7, 6, k), lerp(22, 14, k)], look: [lerp(e.x, RD.C.x - 6, 0.3), 2.4, lerp(e.z, 2, 0.3)] }; });
  // S9 close on the doors as the spikes pop out
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [RD.G.x + lerp(13, 9, k), lerp(4, 7, k), lerp(-8, 6, k)], look: [RD.G.x + 2.4, 5.4, 0] }; });
  // S10 sweep up the zigzag road as the gates pop
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(250, 175, k), lerp(28, 62, k), lerp(52, 56, k)], look: [lerp(200, 120, k), lerp(8, 38, k), 0] }; });
  // S11 orbit the palace face as it rises and the jali appears
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(-0.5, 0.25, k); return { pos: [-20 + Math.sin(a) * 34, H + lerp(10, 16, k), -8 + Math.cos(a) * 34], look: [-20, H + lerp(10, 13, k), -8] }; });
  // S12 inside the jali room, breeze rushing past
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: [R0.x + lerp(2.6, 1.2, k), R0.y + lerp(2.2, 3.0, k), R0.z + lerp(-3.6, -1.6, k)], look: [R0.x + lerp(0.4, -0.6, k), R0.y + 3.3, R0.z + 6] }; });
  // S13 track Gus on skates down the bent road and round the corner
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: [RD.C.x + lerp(-10.5, -9, k), lerp(4.6, 4.0, k), lerp(1.4, 0.4, k)], look: [gus.position.x, 1.1, gus.position.z] }; });
  // S14 tip over the rampart and dive toward the blue houses
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u), z0 = WB + 1; return { pos: [lerp(4, 8, k), lerp(WTOP + 4, 26, k), lerp(z0 - 3, z0 + 46, k)], look: [lerp(6, 10, k), lerp(WTOP - 14, 4, k), lerp(z0 + 30, z0 + 110, k)] }; });
  // S15-S16 one long orbit: sun sweeps, then golden hero framing of the fort on its cliff above the blue city
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u), a = lerp(0.75, -0.1, k), r = lerp(215, 170, k); return { pos: [Math.sin(a) * r, lerp(120, 82, k), Math.cos(a) * r], look: [0, lerp(32, 48, k), 0] }; });
  // S17 Gus on the parapet facing the camera; camera glides alongside (no push-in)
  dir.follow(T0(17), t => camEnd((t - T0(17)) / (timing.duration - T0(17))));

  const punchT = [h120T, straightT, foreverT, cutT, seamT, h36T, w21T, fullT, bendT, norunT, spikeT, sevenT, jaliT, coolT, crawlT, blueT, y1459T, y550T, T0(16) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [h120T, jodT, firstT, straightT, dragT, cutT, seamT, h36T, w21T, fullT, bendT, norunT, spikeT, jaliT, laceT, sqT, coolT, crawlT, oldT, y1459T, y550T, T0(16) + 0.3, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 7; i++) sfx.push({ t: cutT + i * 0.5, type: 'thud' });
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(10) + 0.35 + (i + 1) * (sevenT - T0(10) + 1.2) / 6.5, type: 'pop' });
  for (let i = 0; i < 3; i++) sfx.push({ t: doorT + 0.2 + i * 0.35, type: 'thud' });
  sfx.push({ t: GBRAKE, type: 'ding' }, { t: strollT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  void terrain;
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

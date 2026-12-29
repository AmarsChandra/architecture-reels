// Salt hotels of the Salar de Uyuni, Bolivia: rooms, domes and furniture cut from the salt flat itself.
// One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, villager, crustTexture, blockTexture, strataTexture } from './lib.js';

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
  const inS = (t, a, b = a) => t >= T0(a) && (b + 1 >= S.length || t < T0(b + 1));
  const dm = new THREE.Object3D(); dm.rotation.order = 'YXZ';
  const TAU = Math.PI * 2;
  const col = new THREE.Color();
  camera.far = 4000; camera.updateProjectionMatrix();
  scene.fog.near = 400; scene.fog.far = 2600;

  // ---------------- the salt flat ----------------
  const Q = { x: 18, z: 15, w: 7, d: 3.4, depth: 1.0 };            // block-cutting pit
  const crT = crustTexture(5); crT.repeat.set(1 / 8, 1 / (8 * 444 / 512));
  const outer = new THREE.Shape(); outer.moveTo(-2600, -2600); outer.lineTo(2600, -2600); outer.lineTo(2600, 2600); outer.lineTo(-2600, 2600); outer.lineTo(-2600, -2600);
  const hole = new THREE.Path(); hole.moveTo(Q.x - Q.w / 2, -(Q.z - Q.d / 2)); hole.lineTo(Q.x - Q.w / 2, -(Q.z + Q.d / 2)); hole.lineTo(Q.x + Q.w / 2, -(Q.z + Q.d / 2)); hole.lineTo(Q.x + Q.w / 2, -(Q.z - Q.d / 2)); hole.lineTo(Q.x - Q.w / 2, -(Q.z - Q.d / 2));
  outer.holes.push(hole);
  const groundMat = new THREE.MeshStandardMaterial({ map: crT, color: 0xeef2f7, roughness: 0.95 });
  const ground = new THREE.Mesh(new THREE.ShapeGeometry(outer), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // pit: floor + layered walls
  const stT = strataTexture(13);
  const stMat = new THREE.MeshStandardMaterial({ map: stT, roughness: 0.9 });
  kit.box(scene, [Q.w, 0.1, Q.d], 0xe8e4da, [Q.x, -Q.depth - 0.1, Q.z]);
  for (const [w, d, x, z] of [[Q.w, 0.2, Q.x, Q.z - Q.d / 2 - 0.1], [Q.w, 0.2, Q.x, Q.z + Q.d / 2 + 0.1], [0.2, Q.d, Q.x - Q.w / 2 - 0.1, Q.z], [0.2, Q.d, Q.x + Q.w / 2 + 0.1, Q.z]])
    kit.box(scene, [w, Q.depth, d], 0, [x, -Q.depth, z], { material: stMat });

  // far volcano ring (closed, so no void at the horizon)
  { const r = rng(3); const vm = [kit.mat(0x8a7a8c, { flatShading: true, roughness: 1 }), kit.mat(0x9a8072, { flatShading: true, roughness: 1 }), kit.mat(0x7a7488, { flatShading: true, roughness: 1 })];
    const snow = kit.mat(0xf6f6f8, { flatShading: true });
    for (let k = 0; k < 44; k++) { const a = k / 44 * TAU + r() * 0.08, d = 1500 + r() * 400, h = 120 + r() * 220, rad = 220 + r() * 200;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), vm[k % 3]); m.position.set(Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m);
      if (h > 230) { const c = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.22, h * 0.22, 7), snow); c.position.set(Math.cos(a) * d, h - 5 - h * 0.11 + 1, Math.sin(a) * d); c.rotation.y = m.rotation.y; scene.add(c); } } }

  // hook corridor: raised hexagon ridges, salt chunks, wet patches
  const HX = -60;
  const RID = []; { const s = 1.25, r = rng(21), J = new Map();
    const jv = (x, z) => { const k = Math.round(x * 10) + ',' + Math.round(z * 10); if (!J.has(k)) J.set(k, [x + (r() - 0.5) * 0.35, z + (r() - 0.5) * 0.35]); return J.get(k); };
    const dx = Math.sqrt(3) * s, dz = 1.5 * s;
    for (let j = 0; j < 180 / dz; j++) for (let i = -12 / dx; i < 12 / dx; i++) {
      const cx = HX + i * dx + (j % 2) * dx / 2, cz = 175 + j * dz;
      const V = k => { const a = Math.PI / 6 + k * Math.PI / 3; return jv(cx + Math.cos(a) * s, cz + Math.sin(a) * s); };
      for (let k = 0; k < 3; k++) { const a = V(k), b = V(k + 1); RID.push([a, b]); } } }
  const ridge = inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xf8f8f6, { roughness: 0.8 }), RID.length);
  RID.forEach(([a, b], i) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); dm.position.set((a[0] + b[0]) / 2, 0.04, (a[1] + b[1]) / 2); dm.rotation.set(0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0); dm.scale.set(L + 0.1, 0.13 + 0.06 * Math.sin(i * 1.7), 0.16); dm.updateMatrix(); ridge.setMatrixAt(i, dm.matrix); });
  ridge.instanceMatrix.needsUpdate = true;
  const CH = []; { const r = rng(23); for (let k = 0; k < 700; k++) { const x = HX + (r() * 2 - 1) * 12; if (Math.abs(x - HX) < 0.8) continue; CH.push([x, 175 + r() * 175, 0.08 + r() * 0.2, r()]); } }
  const chunk = inst(scene, new THREE.DodecahedronGeometry(0.5, 0), kit.mat(0xeef0f2, { flatShading: true }), CH.length);
  CH.forEach(([x, z, s, v], i) => { dm.position.set(x, s * 0.2, z); dm.rotation.set(v * 3, v * 7, v); dm.scale.set(s * 1.5, s, s * 1.2); dm.updateMatrix(); chunk.setMatrixAt(i, dm.matrix); }); chunk.instanceMatrix.needsUpdate = true;
  const wetMat = new THREE.MeshStandardMaterial({ color: 0xa9c8e4, roughness: 0.15, metalness: 0.2 });
  { const r = rng(29); for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 10), wetMat); m.rotation.x = -Math.PI / 2; m.scale.set(1 + r() * 2.5, 0.6 + r() * 1.6, 1); m.position.set(HX + (r() * 2 - 1) * 11, 0.015, 180 + r() * 170); scene.add(m); } }
  // salt cones raked into rows (end of the hook) and near the pit
  const CN = []; { for (let i = -6; i <= 6; i++) for (let j = 0; j < 62; j++) { const x = HX + i * 2.5 + (j % 2) * 1.25; if (Math.abs(x - HX) < 1.0 || Math.abs(x - HX - 3.2) < 1.3) continue; if ((i * 13 + j * 7) % 9 === 0) continue; CN.push([x, 150 + j * 3.2, 0.75 + ((i * 7 + j * 3) % 5) * 0.12]); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) CN.push([Q.x - 7 + i * 2.4, Q.z + 9 + j * 2.6, 0.75]); }
  const cone = inst(scene, new THREE.ConeGeometry(0.7, 1, 9), kit.mat(0xf6f5f0, { roughness: 0.9 }), CN.length);
  CN.forEach(([x, z, h], i) => { dm.position.set(x, h / 2, z); dm.rotation.set(0, i, 0); dm.scale.set(1, h, 1); dm.updateMatrix(); cone.setMatrixAt(i, dm.matrix); }); cone.instanceMatrix.needsUpdate = true;
  const shovelers = []; for (let k = 0; k < 12; k++) { const v = villager(kit, scene, [0xc8503a, 0x3f6f9a, 0x2f7a6a, 0xd9a03a][k % 4], k * 1.3, { wrap: 0x3a2a20 }); v.position.set(HX + (k % 2 ? -1 : 1) * (2.2 + (k % 3) * 2.5), 0, 200 + k * 12); v.rotation.y = k % 2 ? 0.3 : 2.8; kit.box(v.userData.arms[0], [0.06, 1.1, 0.06], 0x8a6a4a, [0.15, -1.3, 0]); shovelers.push(v); }
  // jeeps
  const jeeps = []; const JC = [0xffffff, 0xe8e2d0, 0x3a3f47, 0x9aa5b0, 0xd8c8a8];
  for (let k = 0; k < 14; k++) { const g = kit.car(scene, [0, 0, 0], JC[k % 5], 0); kit.box(g, [2.6, 0.25, 1.5], 0x333333, [-0.2, 1.75, 0]); g.scale.setScalar(1.15); jeeps.push(g); }
  const JP = [{ x0: HX + 3.2, z0: 232, vx: 0, vz: 1, sp: 20 }, ...[0, 1, 2, 3].map(k => ({ x0: HX - 95 - k * 14, z0: 160 + k * 5, vx: 1, vz: 0, sp: 15 + k })), ...Array.from({ length: 9 }, (_, k) => ({ x0: -260 + k * 50, z0: 90 + (k % 5) * 22, vx: k % 2 ? 1 : -1, vz: 0.15 * (k % 3 - 1), sp: 9 + (k % 4) * 2 }))];

  // ---------------- people ----------------
  const cloths = [0xc8503a, 0x3f6f9a, 0x2f7a6a, 0xd9a03a, 0x6a4a8a, 0x8a3a3a, 0x4a6a3a, 0xe8e0d0];
  const mkV = (k, sc = 1, parent = scene) => { const v = villager(kit, parent, cloths[k % 8], k * 1.7, { wrap: [0x3a2a20, null, 0xe8e0d0, null][k % 4], skin: [0x8a5a3a, 0x6b4630, 0xa87a58][k % 3] }); v.scale.setScalar(sc); return v; };

  // ---------------- salt blocks: the hotel ----------------
  const BL = 0.36, BH = 0.2, BT = 0.27, WALL_C = 12, WH = WALL_C * BH;
  const bT = blockTexture(9);
  const blockMat = new THREE.MeshStandardMaterial({ map: bT, color: 0xffffff, roughness: 0.75 });
  const blockGeo = new THREE.BoxGeometry(BL, BH, BT);
  const ROOMS = [{ x: 0, z: 0, r: 4.5 }];
  for (const deg of [-90, -45, 0, 45, 90]) { const a = deg * Math.PI / 180; ROOMS.push({ x: 7.3 * Math.sin(a), z: -7.3 * Math.cos(a), r: 2.4 }); }
  const blocks = [];
  const addRoom = (R, ri, arc = null, list = blocks) => {
    const keep = a => !arc || (((a % TAU) + TAU) % TAU >= arc[0] && ((a % TAU) + TAU) % TAU <= arc[1]);
    const n = Math.floor(TAU * R.r / (BL + 0.01));
    for (let c = 0; c < WALL_C; c++) for (let k = 0; k < n; k++) { const a = (k + (c % 2) * 0.5) / n * TAU; if (!keep(a)) continue;
      list.push({ p: V3(R.x + Math.cos(a) * R.r, c * BH + BH / 2, R.z + Math.sin(a) * R.r), ry: Math.PI / 2 - a, tilt: 0, room: ri, dome: false, f: c / WALL_C, a }); }
    const dphi = (BH * 1.02) / R.r; let ring = 0;
    for (let phi = dphi / 2; phi < 1.32; phi += dphi, ring++) { const rr = R.r * Math.cos(phi); const m = Math.max(4, Math.floor(TAU * rr / (BL + 0.01)));
      for (let k = 0; k < m; k++) { const a = (k + (ring % 2) * 0.5) / m * TAU; if (!keep(a)) continue;
        list.push({ p: V3(R.x + Math.cos(a) * rr, WH + 0.92 * R.r * Math.sin(phi), R.z + Math.sin(a) * rr), ry: Math.PI / 2 - a, tilt: -phi, room: ri, dome: true, f: phi / 1.32, a }); } }
    list.push({ p: V3(R.x, WH + 0.92 * R.r - 0.02, R.z), ry: 0, tilt: 0, room: ri, dome: true, f: 1, a: 0, cap: R.r * 0.26 });
  };
  ROOMS.forEach((R, i) => addRoom(R, i));
  // low front wall with a gate
  for (let c = 0; c < 5; c++) for (const [x0, x1] of [[-13, -2], [2, 13]]) for (let x = x0 + (c % 2) * BL / 2; x <= x1 - BL / 2; x += BL + 0.01)
    blocks.push({ p: V3(x + BL / 2, c * BH + BH / 2, 10), ry: 0, tilt: 0, room: 6, dome: false, f: c / WALL_C, a: 0, front: true });
  const NB = blocks.length;
  const hotel = inst(scene, blockGeo, blockMat, NB);
  const rB = rng(77);
  blocks.forEach((b, i) => {
    const stag = b.room * 0.05 + rB() * 0.12;
    b.tb = b.dome ? T0(11) + 0.15 + b.f * (D(11) - 0.9) + (b.a / TAU) * 0.12 + stag * 0.5 : T0(10) + 0.2 + b.f * (D(10) - 1.0) + stag;
    b.melt = (b.dome && b.f > 0.62 && rB() < 0.75) || (!b.dome && b.f > 0.6 && rB() < 0.35);
    b.tm = T0(15) + 0.4 + rB() * (D(15) - 1.0);
    b.tr = T0(16) + 0.2 + rB() * (D(16) - 0.7);
    col.setScalar(0.9 + rB() * 0.1); col.b *= 0.985; hotel.setColorAt(i, col);
  });
  hotel.instanceColor.needsUpdate = true;
  // doors + windows (dark recesses), glow material for warm windows
  const darkMat = kit.mat(0x3a3632);
  const winGlow = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, emissive: 0xffa040, emissiveIntensity: 0 });
  const openings = new THREE.Group(); scene.add(openings);
  { const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 0.5), darkMat); door.position.set(0, 0.95, 4.42); openings.add(door);
    for (const a of [0.55, 1.0, 2.15, 2.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.4), winGlow); w.position.set(Math.cos(a) * 4.45, 1.4, Math.sin(a) * 4.45); w.rotation.y = Math.PI / 2 - a; openings.add(w); }
    ROOMS.slice(1).forEach(R => { const a = Math.atan2(R.z, R.x); const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.4), winGlow); w.position.set(R.x + Math.cos(a) * R.r, 1.4, R.z + Math.sin(a) * R.r); w.rotation.y = Math.PI / 2 - a; openings.add(w); }); }
  // tourists and parked jeeps for the finale
  const tourists = []; for (let k = 0; k < 8; k++) tourists.push(mkV(k + 3, 1));
  const parked = [0, 1, 2].map(k => { const g = kit.car(scene, [-20 + k * 4.2, 0, 17 + (k % 2)], JC[k], 0.3); kit.box(g, [2.6, 0.25, 1.5], 0x333333, [-0.2, 1.75, 0]); g.scale.setScalar(1.15); g.visible = false; return g; });

  // ---------------- interior diorama: half a room with salt furniture ----------------
  const IP = V3(-34, 0, 24);
  const inBlocks = []; addRoom({ x: IP.x, z: IP.z, r: 3.2 }, 9, [Math.PI * 1.02, Math.PI * 1.98], inBlocks);
  const interior = inst(scene, blockGeo, blockMat, inBlocks.length);
  inBlocks.forEach((b, i) => { dm.position.copy(b.p); dm.rotation.set(b.tilt, b.ry, 0); const s = b.cap ? b.cap / BL * 2 : 1; dm.scale.set(s, b.cap ? 1.5 : 1, s); dm.updateMatrix(); interior.setMatrixAt(i, dm.matrix); });
  interior.instanceMatrix.needsUpdate = true;
  kit.box(scene, [7, 0.12, 4], 0xe6e2d8, [IP.x, 0, IP.z - 1.2]);
  const furn = [];
  const fb = (parts, x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(IP.x + x, 0, IP.z + z); g.rotation.y = ry; scene.add(g); parts.forEach(([w, h, d, px, py, pz, c]) => kit.box(g, [w, h, d], c ?? 0, [px, py, pz], c == null ? { material: blockMat } : {})); furn.push(g); return g; };
  const bed = fb([[2.1, 0.45, 1.4, 0, 0, 0], [2.0, 0.18, 1.3, 0, 0.45, 0, 0xc84a3a], [0.5, 0.16, 1.1, -0.72, 0.63, 0, 0xf4f0e6], [0.25, 0.9, 1.4, -1.15, 0, 0]], -1.2, -2.0);
  const table = fb([[0.35, 0.65, 0.35, 0, 0, 0], [1.0, 0.1, 1.0, 0, 0.65, 0]], 1.4, -1.2);
  const chair1 = fb([[0.45, 0.42, 0.45, 0, 0, 0], [0.45, 0.5, 0.1, 0, 0.42, -0.2]], 1.4, -0.35);
  const chair2 = fb([[0.45, 0.42, 0.45, 0, 0, 0], [0.1, 0.5, 0.45, 0.2, 0.42, 0]], 2.3, -1.2);
  const lamp = new THREE.PointLight(0xffc070, 0, 9); lamp.position.set(IP.x, 2.4, IP.z - 1); scene.add(lamp);
  const plaque = kit.box(scene, [0.9, 0.5, 0.06], 0x6a4a2a, [IP.x + 0.9, 1.3, IP.z - 3.0]);
  const guest = mkV(2, 1); guest.visible = false;
  // carried salt mug on the table
  kit.box(scene, [0.14, 0.18, 0.14], 0x8ab0d0, [IP.x + 1.5, 0.76, IP.z - 1.25]);

  // ---------------- pit work: workers, saws, cut blocks, pallet stack, test wall ----------------
  const workers = [0, 1, 2].map(k => mkV(k, 1));
  const saws = workers.map(w => { const s = kit.box(w.userData.arms[0], [0.9, 0.16, 0.03], 0xb8bec4, [0.4, -0.75, 0], { metalness: 0.6 }); return s; });
  const WK = [V3(Q.x - 2.3, -Q.depth, Q.z - 0.7), V3(Q.x + 0.3, -Q.depth, Q.z - 0.9), V3(Q.x + 2.4, -Q.depth, Q.z - 0.5)];
  const cut = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(blockGeo, blockMat); m.castShadow = true; m.scale.setScalar(1.25); scene.add(m); cut.push(m); }
  const pallet = V3(Q.x + 5.2, 0, Q.z + 2.6);
  const stack = []; for (let k = 0; k < 48; k++) { const m = new THREE.Mesh(blockGeo, blockMat); m.castShadow = true; m.position.set(pallet.x + ((k % 4) - 1.5) * 0.38, 0.1 + Math.floor(k / 8) * 0.205, pallet.z + (Math.floor(k / 4) % 2 - 0.5) * 0.28); scene.add(m); stack.push(m); }
  const TW = V3(Q.x - 7, 0, Q.z + 4);                     // test wall
  const twB = []; for (let c = 0; c < 6; c++) for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(blockGeo, blockMat); m.castShadow = true; m.userData.home = V3(TW.x + (k - 3 + (c % 2) * 0.5) * (BL + 0.02), c * (BH + 0.02) + BH / 2, TW.z); m.position.copy(m.userData.home); scene.add(m); twB.push(m); }
  const paste = []; const pasteMat = kit.mat(0xd6d3cc, { roughness: 1 });
  for (let c = 0; c < 6; c++) { const m = new THREE.Mesh(new THREE.BoxGeometry(7 * (BL + 0.02), 0.035, BT * 1.02), pasteMat); m.position.set(TW.x + 0.1, c * (BH + 0.02) + BH + 0.01, TW.z); scene.add(m); paste.push(m); }
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const sparks = []; { const r = rng(41); for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), sparkMat); m.userData = { c: Math.floor(r() * 6), x: (r() - 0.5) * 2.4, ph: r() * 6, z: (r() < 0.5 ? 1 : -1) * BT * 0.52 }; scene.add(m); sparks.push(m); } }
  const mixer = mkV(5, 1); const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.45, 12), kit.mat(0x3f6f9a)); scene.add(bucket);
  const slurry = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 12), kit.mat(0xe8e6e0)); scene.add(slurry);
  const stick = kit.box(mixer.userData.arms[1], [0.05, 0.8, 0.05], 0x8a6a4a, [0.1, -0.9, 0]);
  const bag = new THREE.Group(); scene.add(bag); kit.box(bag, [0.6, 0.85, 0.35], 0x9a9488, [0, 0, 0]); kit.box(bag, [0.62, 0.15, 0.37], 0x6a6660, [0, 0.5, 0]);

  // ---------------- trucks, coins ----------------
  const trucks = [];
  for (let k = 0; k < 4; k++) { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.9, 1.7, 2.2], [0xd8553a, 0x3f6f9a, 0xe0b040, 0x2f7a6a][k], [2.4, 0.55, 0]); kit.box(g, [0.1, 0.6, 1.8], 0x8fb8d6, [3.36, 1.4, 0]);
    kit.box(g, [4.2, 0.3, 2.3], 0x4a4a4a, [-0.6, 0.55, 0]);
    for (const [x, z] of [[2.4, 1.1], [2.4, -1.1], [-1.6, 1.1], [-1.6, -1.1], [0, 1.1], [0, -1.1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, z); g.add(w); }
    if (k % 2 === 0) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) kit.box(g, [1.2, 0.55, 1.0], 0xb5532e, [-2.0 + i * 1.3, 0.85 + 0, -0.5 + j * 1.05]);
    else { for (let i = 0; i < 7; i++) kit.box(g, [4.0, 0.18, 0.28], 0xc49a6a, [-0.6, 0.85 + (i % 3) * 0.2, -0.9 + i * 0.3]); kit.box(g, [0.6, 0.5, 0.6], 0x9a9488, [1.0, 1.4, 0]); }
    trucks.push(g); }
  const RZ = 60, truckX = (t, k) => -150 + 8.5 * (t - T0(3)) - k * 9;
  const coinMat = kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.35 });
  const coins = []; for (let k = 0; k < 36; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16), coinMat); m.castShadow = true; scene.add(m); coins.push(m); }

  // area grid + altitude ruler
  const AP = V3(-25, 0, 125);
  const gridMat = new THREE.MeshBasicMaterial({ color: 0x3f7fc0, transparent: true, opacity: 0.8 });
  const grid = []; for (let k = -6; k <= 6; k++) for (const ax of [0, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.35), gridMat); m.userData = { k, ax }; scene.add(m); grid.push(m); }
  const ruler = new THREE.Group(); ruler.position.copy(AP); scene.add(ruler);
  for (let k = 0; k < 37; k++) kit.box(ruler, [1.0, 1.0, 1.0], k % 2 ? 0xffffff : 0x3f7fc0, [0, k, 0]);
  for (let k = 0; k <= 37; k += 5) kit.box(ruler, [2.4, 0.18, 0.3], 0x22324a, [0, k, 0]);

  // ---------------- Gus + pepper grinder ----------------
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const gWings = gus.children.filter(c => c.userData && c.userData.side);
  const grinder = new THREE.Group(); gus.add(grinder); grinder.position.set(1.2, 0.0, 0.15);
  { const wood = kit.mat(0x4a2e1e); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.95, 10), wood); b.position.y = 0.48; grinder.add(b);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), wood); top.position.y = 1.0; grinder.add(top); grinder.userData.top = top;
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), kit.mat(0xc0c0c0)); knob.position.set(0, 0.88, 0.06); top.add(knob); }
  const specks = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), kit.mat(0x1a1a1a)); scene.add(m); specks.push(m); }
  const puffs = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5a5550, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(m); puffs.push(m); }
  const GR = ROOMS[5];                                          // room at +x
  const GTOP = V3(GR.x, WH + 0.92 * GR.r + 0.02, GR.z);
  const GE = V3(2.6, 0, 14.2);                                  // finale spot in front of the gate

  // rain
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: 0.55 });
  const rain = inst(scene, new THREE.BoxGeometry(0.025, 0.9, 0.025), rainMat, 1400, false);
  const RN = []; { const r = rng(51); for (let k = 0; k < 1400; k++) RN.push([(r() - 0.5) * 44, r() * 16, (r() - 0.5) * 44 + 2, r()]); }
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x9fb8cc, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0 }));
  flood.rotation.x = -Math.PI / 2; flood.position.y = 0.03; scene.add(flood);
  const carriers = [0, 1, 2, 3].map(k => { const v = mkV(k + 1, 1); const b = new THREE.Mesh(blockGeo, blockMat); b.position.set(0, 1.95, 0); b.scale.setScalar(1.3); v.add(b); v.visible = false; return v; });

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    trees: lab('NO TREES', { color: '#ffd2a8' }), clay: lab('NO CLAY', { color: '#ffd2a8' }), only: lab('ONLY SALT', { color: '#ffffff' }),
    salar: lab('SALAR DE UYUNI'), bol: lab('BOLIVIA', { color: '#fff2c8' }),
    area: lab('10,000+ KM\u00b2', { color: '#ffe08a' }), alt: lab('~3,700 M UP', { color: '#bfe3ff' }),
    quick: lab('THE QUICK PLAN', { color: '#fff2c8' }), hours: lab('HOURS OF DRIVING', { color: '#ffb08a' }), bill: lab('THE BILL', { color: '#ffe08a' }),
    down: lab('LOOK DOWN', { color: '#fff2c8' }), solid: lab('SOLID SALT', { color: '#ffffff' }), hard: lab('ROCK HARD', { color: '#bfe3ff' }),
    blocks: lab('~35 CM BLOCKS', { color: '#ffe08a' }), nocem: lab('NO CEMENT', { color: '#ffb08a' }), sw: lab('SALT + WATER', { color: '#bfe3ff' }),
    lock: lab('LOCKED TIGHT', { color: '#ffffff' }), notim: lab('NO TIMBER', { color: '#ffb08a' }), domes: lab('SALT DOMES', { color: '#ffe08a' }),
    furn: lab('SALT FURNITURE', { color: '#ffe08a' }), rule: lab('HOUSE RULE', { color: '#fff2c8' }), lick: lab("DON'T LICK THE WALLS", { color: '#ffb08a' }),
    rain: lab('RAINY SEASON', { color: '#bfe3ff' }), ten: lab('-10% A YEAR', { color: '#ffb08a' }), resalt: lab('RE-SALTED', { color: '#ffffff' }),
    mil: lab('~1,000,000 BLOCKS', { color: '#ffe08a' }), tons: lab('~10,000 T OF SALT', { color: '#fff2c8' }),
    title: lab('SALT HOTELS'), sub: lab('Salar de Uyuni, Bolivia'), sub2: lab('built from the flat itself', { color: '#fff2c8' }),
  };
  const B = { bland: kit.bubble(scene, 'Bland...', [0, 0, 0], 3), achoo: kit.bubble(scene, 'ACHOO!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const treesT = wt(/trees/i, 0, 2.2), clayT = wt(/clay/i, 0, 2.8), onlyT = wt(/only/i, 0, 4.0);
  const bolT = wt(/bolivia/i, 1, 1.8);
  const areaT = wt(/^ten|^10/i, 2, 1.0), altT = wt(/^three|^3/i, 2, 2.8);
  const hoursT = wt(/hours/i, 4, 1.3), billT = wt(/bill/i, 4, 2.6);
  const matT = wt(/material/i, 5, 1.6), feetT = wt(/feet/i, 5, 2.6);
  const solidT = wt(/solid/i, 6, 0.8), rockT = wt(/rock/i, 6, 3.0);
  const sawT = wt(/saw/i, 7, 0.9), cmT = wt(/^thirty|^35/i, 7, 2.2);
  const cemT = wt(/cement/i, 8, 2.4);
  const grindT = wt(/grind/i, 9, 0.9), waterT = wt(/water/i, 9, 2.2), spreadT = wt(/spread/i, 9, 2.8);
  const crysT = wt(/crystal/i, 10, 1.0), lockT = wt(/locks/i, 10, 2.4);
  const timT = wt(/timber/i, 11, 1.0), domeT = wt(/domes/i, 11, 3.0);
  const furnT = wt(/furniture/i, 12, 1.6), bedsT = wt(/beds/i, 12, 2.5);
  const ruleT = wt(/rule/i, 13, 1.2), lickT = wt(/lick/i, 13, 2.4);
  const pepT = wt(/pepper/i, 14, 2.4), snzT = wt(/sneez/i, 14, 3.0);
  const rainT = wt(/rain/i, 15, 0.7), tenthT = wt(/tenth/i, 15, 3.0);
  const freshT = wt(/fresh/i, 16, 1.4);
  const milT = wt(/million/i, 17, 2.6), tonT = wt(/tonnes|tons/i, 17, 4.0);

  let dayBg = null; const rainBg = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#8c96a0'); gr.addColorStop(1, '#c4c8cc'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  on(t => {
    const gold = prog(t, T0(17) - 0.2, 1.4);
    setGolden(gold);
    const rainy = inS(t, 15);
    if (rainy) { if (scene.background !== rainBg) { dayBg = scene.background; scene.background = rainBg; } scene.fog.color.set('#c0c6cc'); scene.fog.near = 60; scene.fog.far = 420; sun.intensity = 1.0; hemi.intensity = 0.9; }
    else { if (scene.background === rainBg && dayBg) scene.background = dayBg; scene.fog.near = 400; scene.fog.far = 2600; sun.intensity = 2.8; hemi.intensity = 0.95 - 0.25 * gold; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    // sun follows the action (low-ish sun, so ridges and blocks throw shadows)
    let focus = [0, 0, 0];
    if (t < T0(1)) focus = [HX, 0, 250]; else if (t < T0(2)) focus = [HX, 0, 160]; else if (t < T0(3)) focus = [AP.x, 0, AP.z]; else if (t < T0(5)) focus = [truckX(t, 0) + 10, 0, RZ];
    else if (inS(t, 5, 9)) focus = [Q.x, 0, Q.z]; else if (inS(t, 12, 13)) focus = [IP.x, 0, IP.z];
    sun.target.position.set(...focus);
    const sunY = t < T0(2) ? 62 : 110; sun.position.set(focus[0] + 110 + 120 * gold, sunY - 50 * gold, focus[2] + 150);

    shovelers.forEach((v, k) => { v.visible = t < T0(2); if (!v.visible) return; const sw = Math.sin(t * 6 + k); v.userData.arms[0].rotation.z = -0.8 + sw * 0.6; v.userData.body.rotation.z = 0.3 + sw * 0.15; });
    // jeeps
    jeeps.forEach((j, k) => { const p = JP[k];
      if (k === 0) { j.visible = t < T0(2); j.position.set(p.x0, 0, p.z0 + p.sp * t); j.rotation.y = -Math.PI / 2; return; }
      j.visible = t < T0(3); const d = ((p.sp * t) % 520); j.position.set(p.x0 + p.vx * d, 0, p.z0 + p.vz * d); j.rotation.y = p.vx > 0 ? 0 : Math.PI; });

    // S2 area grid + ruler
    const gOn = inS(t, 2); const gk = prog(t, areaT - 0.2, 1.0, ease.out);
    grid.forEach(m => { m.visible = gOn && gk > 0.01; if (!m.visible) return; const L = 120 * gk; const o = m.userData.k * 10 * gk;
      if (m.userData.ax) { m.scale.set(L, 1, 1); m.position.set(AP.x, 0.05, AP.z + o); m.rotation.y = 0; } else { m.scale.set(L, 1, 1); m.position.set(AP.x + o, 0.05, AP.z); m.rotation.y = Math.PI / 2; } });
    ruler.visible = gOn; ruler.scale.y = Math.max(0.01, prog(t, altT - 0.5, 1.6, ease.out));

    // S3-S4 trucks + coins
    const trOn = inS(t, 3, 4);
    trucks.forEach((g, k) => { g.visible = trOn; if (!trOn) return; g.position.set(truckX(t, k), Math.abs(Math.sin(t * 9 + k * 2)) * 0.08, RZ + (k % 2) * 0.4); g.rotation.z = Math.sin(t * 7 + k) * 0.015; });
    coins.forEach((m, k) => { const ta = billT - 0.3 + k * 0.05; m.visible = inS(t, 4) && t > ta; if (!m.visible) return; const x0 = truckX(T1(4), 0) - 3, col2 = k % 3;
      m.position.set(x0 + col2 * 1.15, 0.07 + Math.floor(k / 3) * 0.145 + 6 * (1 - prog(t, ta, 0.3, ease.in)), RZ - 4.2); m.rotation.y = k; });

    // S6-S7 pit: workers saw, blocks rise out and fly to the pallet stack
    const pitOn = inS(t, 5, 9);
    workers.forEach((w, k) => { w.visible = pitOn && !inS(t, 6); if (!w.visible) return; w.position.copy(WK[k]); w.rotation.y = [0.4, -2.6, 1.2][k];
      const sw = Math.sin(t * 11 + k * 1.3); w.userData.arms[0].rotation.z = -1.1 + sw * 0.35; w.userData.arms[0].rotation.x = 0; w.userData.arms[1].rotation.z = -0.4; w.userData.body.rotation.z = 0.25 + sw * 0.05; });
    const nStack = !pitOn ? 0 : t < T0(7) ? 16 : Math.min(48, 16 + Math.floor(clamp((t - T0(7)) / D(7)) * 32));
    stack.forEach((m, k) => (m.visible = pitOn && k < nStack));
    cut.forEach((m, k) => { const t0 = T0(7) + 0.2 + k * (D(7) - 0.6) / cut.length; const u = clamp((t - t0) / 0.7); m.visible = inS(t, 7) && t >= t0 && u < 1;
      if (!m.visible) return; const a = V3(Q.x - 2.5 + (k % 5) * 1.25, -Q.depth + 0.1, Q.z + ((k % 3) - 1) * 0.8), b = stack[Math.min(47, 16 + Math.floor(k * 32 / cut.length))].position;
      m.position.lerpVectors(a, b, ease.inOut(u)); m.position.y += Math.sin(u * Math.PI) * 2.2; m.rotation.set(u * 3, u * 2, 0); });

    // S8-S10 test wall: wobble (no mortar), cement bag pops then vanishes, mixer, paste, sparkle
    const twOn = inS(t, 5, 10);
    const wob = inS(t, 8) ? 1 : inS(t, 9) ? 1 - prog(t, spreadT, 0.8) : 0;
    twB.forEach((m, k) => { m.visible = twOn; if (!twOn) return; const c = Math.floor(k / 7); const h = m.userData.home;
      m.position.set(h.x + Math.sin(t * 13 + c * 0.9) * 0.025 * c * wob, h.y, h.z + Math.sin(t * 9 + c) * 0.02 * c * wob); m.rotation.z = Math.sin(t * 11 + c * 1.1) * 0.03 * c * wob;
      if (k === 40) { const s = inS(t, 8) ? prog(t, T0(8) + 1.4, 0.7, ease.in) : 0; m.position.x += s * 0.7; m.position.y -= s * h.y * 0.95; m.rotation.z += s * 1.4; } });
    bag.visible = inS(t, 8) && t > cemT - 0.5; if (bag.visible) { const k = pk(t, cemT - 0.5) * (1 - prog(t, cemT + 0.9, 0.35)); bag.scale.setScalar(Math.max(0.001, k)); bag.position.set(TW.x + 2.2, 0, TW.z + 0.9); bag.visible = k > 0.01; }
    paste.forEach((m, c) => { const k = inS(t, 9) ? prog(t, spreadT - 0.3 + c * 0.12, 0.35) : t >= T0(10) && twOn ? 1 : 0; m.visible = twOn && k > 0.01; m.scale.x = Math.max(0.01, k); });
    const mxOn = inS(t, 9); mixer.visible = mxOn; bucket.visible = slurry.visible = mxOn;
    if (mxOn) { mixer.position.set(TW.x - 2.0, 0, TW.z + 0.7); mixer.rotation.y = -0.3; const st = Math.sin(t * 8); mixer.userData.arms[1].rotation.z = -0.9 + st * 0.25; mixer.userData.arms[1].rotation.x = st * 0.3; mixer.userData.arms[0].rotation.z = 0.2;
      mixer.userData.body.rotation.z = 0.2; bucket.position.set(TW.x - 1.3, 0.23, TW.z + 0.9); slurry.position.set(TW.x - 1.3, 0.4 + 0.04 * Math.sin(t * 8), TW.z + 0.9); slurry.scale.setScalar(t > grindT ? 1 : 0.4); }
    sparks.forEach(m => { const u = m.userData; const on2 = inS(t, 10) && t < T0(10) + 2.2; m.visible = on2; if (!on2) return; const k = prog(t, T0(10) + u.ph * 0.15, 0.4); m.position.set(TW.x + u.x, u.c * (BH + 0.02) + BH + 0.01, TW.z + u.z); m.scale.setScalar(k * (0.8 + 0.7 * Math.abs(Math.sin(t * 9 + u.ph * 3)))); m.rotation.y = t * 3 + u.ph; });

    // hotel blocks
    const showHotel = t >= T0(10);
    hotel.visible = showHotel; openings.visible = t >= T0(11) + 0.5;
    if (showHotel) {
      for (let i = 0; i < NB; i++) { const b = blocks[i];
        let k = prog(t, b.tb, 0.35, ease.out); let sy = 1, dy = 0.7 * (1 - k);
        if (b.melt && t >= T0(15)) { const m = prog(t, b.tm, 1.2) * (t >= T0(16) ? 1 - prog(t, b.tr, 0.4, ease.back) : 1); sy = 1 - m; dy -= m * BH * 0.5; if (t >= T0(16) && t >= b.tr) dy += 0.5 * (1 - prog(t, b.tr, 0.4, ease.out)); }
        const s = k < 0.01 || sy < 0.02 ? 0.0001 : 1;
        dm.position.set(b.p.x, b.p.y + dy, b.p.z); dm.rotation.set(b.tilt, b.ry, 0);
        if (b.cap) dm.scale.set(b.cap / BL * 2 * s, 1.5 * s * sy, b.cap / BT * 2 * s); else dm.scale.set(s, s * sy, s);
        dm.updateMatrix(); hotel.setMatrixAt(i, dm.matrix); }
      hotel.instanceMatrix.needsUpdate = true;
    }
    winGlow.emissiveIntensity = t >= T0(17) ? 0.6 + 0.5 * gold : 0;

    // interior S12-S13: furniture rises from the floor, guest leans in then backs off
    const inOn = inS(t, 12, 13); interior.visible = inOn; plaque.visible = inOn; lamp.intensity = inOn ? 6 : 0;
    furn.forEach((g, k) => { const tt = [bedsT, furnT + 0.1, wt(/tables/i, 12, 3.0), wt(/chairs/i, 12, 3.4)][k]; g.visible = inOn && t > tt - 0.4; g.position.y = -1.0 * (1 - prog(t, tt - 0.4, 0.5, ease.back)); });
    guest.visible = inS(t, 13); if (guest.visible) { const lean = Math.sin(clamp((t - (ruleT - 0.2)) / 1.6) * Math.PI) * (t < lickT + 0.3 ? 1 : 0.2); const back = prog(t, lickT, 0.6);
      guest.position.set(IP.x + 0.2, 0, IP.z - 1.9 + back * 0.9); guest.rotation.y = Math.PI / 2; guest.userData.body.rotation.z = lean * 0.45 - back * 0.1; guest.userData.walk(t, back > 0 && back < 1, 9); guest.userData.arms.forEach(a => (a.rotation.z = back > 0.05 ? -2.4 : 0)); }

    // rain S15
    rain.visible = rainy; if (rainy) { RN.forEach(([x, y, z, v], i) => { const yy = ((y - (t * 18 + v * 16)) % 16 + 16) % 16; dm.position.set(x, yy, z); dm.rotation.set(0.12, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    flood.material.opacity = inS(t, 15) ? 0.55 * prog(t, T0(15) + 0.3, 1.5) : inS(t, 16) ? 0.55 * (1 - prog(t, T0(16), 1.2)) : 0; flood.visible = flood.material.opacity > 0.01;
    carriers.forEach((v, k) => { v.visible = inS(t, 16); if (!v.visible) return; const a = -0.3 + k * 0.6 + 0.05 * (t - T0(16)); const R = lerp(14, 7.5, clamp((t - T0(16)) / D(16) * (0.9 + k * 0.1)));
      v.position.set(Math.sin(a) * R + 3, 0, Math.cos(a) * R - 2); v.rotation.y = Math.atan2(-(Math.cos(a)), -Math.sin(a)) ; v.userData.walk(t, true, 9); v.userData.arms.forEach(ar => (ar.rotation.z = -2.9)); });

    // tourists + parked jeeps in the finale
    const fin = t >= T0(17); parked.forEach(g => (g.visible = fin));
    tourists.forEach((p, k) => { p.visible = fin; if (!fin) return; const a = k * 0.8 + t * 0.08 * (k % 2 ? 1 : -1); const R = 14 + (k % 3) * 2.5; p.position.set(Math.sin(a) * R, 0, Math.cos(a) * R * 0.8 + 1); if (Math.hypot(p.position.x - GE.x, p.position.z - GE.z) < 3.5) p.position.x += 6; p.rotation.y = -a + (k % 2 ? 0 : Math.PI); p.userData.walk(t, true); });

    // Gus: S14 pepper + sneeze; S19 finale
    let gOn2 = false; grinder.visible = false; specks.forEach(m => (m.visible = false)); puffs.forEach(m => (m.visible = false));
    if (inS(t, 14)) {
      gOn2 = true; grinder.visible = true; gus.scale.setScalar(0.95);
      const land = prog(t, T0(14), 0.7, ease.out);
      const yaw = Math.PI;                                       // nose toward -x (the hall)
      if (t < snzT) {
        const tilt = t > snzT - 0.75 ? Math.sin(clamp((t - snzT + 0.75) / 0.75) * Math.PI / 2) * 0.45 : 0;
        gus.position.set(GTOP.x + (1 - land) * 3, GTOP.y + (1 - land) * 3, GTOP.z); gus.rotation.set(0, yaw, tilt);
        gus.userData.flap(t, land < 0.98);
        if (land >= 0.98) gWings.forEach(w => (w.rotation.x = 0.5 * w.userData.side));
        grinder.userData.top.rotation.y = t > pepT - 0.4 ? t * 14 : 0;
        if (t > pepT - 0.4) specks.forEach((m, k) => { const ph = ((t * 2.2 + k / specks.length) % 1); const gp = V3(); grinder.updateMatrixWorld(); grinder.localToWorld(gp.set(0, 0, 0));
          m.visible = true; m.position.set(gp.x - 0.3 * ph + Math.sin(k * 7) * 0.25 * ph, gp.y - 1.4 * ph * ph, gp.z + Math.cos(k * 5) * 0.25 * ph); });
      } else {
        const ft = t - snzT, fl = Math.min(ft, 1.25);
        const x = GTOP.x + 4.0 * fl, y = Math.max(0, GTOP.y + 2.6 * fl - 5.0 * fl * fl);
        const spin = ft < 1.25 ? fl / 1.25 * TAU : 0;
        const sit = ft >= 1.25 ? prog(t, snzT + 1.6, 0.5) : 0;
        gus.position.set(x, y, GTOP.z); gus.rotation.set(0, yaw, ft < 1.25 ? spin : lerp(0.9, 0, sit));
        gus.userData.flap(t, ft > 0.2 && ft < 1.1);
        if (ft >= 1.1) gWings.forEach(w => (w.rotation.x = 1.1 * w.userData.side));
        puffs.forEach((m, k) => { m.visible = ft < 2.2; const u = clamp(ft / 2.2); m.position.set(GTOP.x - 0.8 - u * 1.6 * (0.5 + (k % 4) * 0.3), GTOP.y + 0.9 + Math.sin(k * 2.3) * u * 1.2, GTOP.z + Math.cos(k * 1.7) * u * 1.2); m.scale.setScalar(0.5 + u * 2.2); m.material.opacity = 0.6 * (1 - u); });
      }
    }
    if (t >= T0(19)) {
      gOn2 = true; gus.scale.setScalar(0.7); gWings.forEach(w => w.children[0].scale.set(1, 1, t >= T0(19) + 0.6 ? 0.55 : 1));
      const k = prog(t, T0(19), 0.6, ease.out);
      gus.position.set(GE.x, (1 - k) * 0.8, GE.z);
      const cp = endCam(t).pos, yaw = Math.atan2(-(cp[2] - GE.z), cp[0] - GE.x);
      gus.rotation.set(0, yaw + 0.45 + Math.sin(t * 2.1) * 0.06, 0.05 * Math.sin(t * 5.5)); if (k >= 1) gus.position.y += Math.max(0, Math.sin(t * 5.5)) * 0.1;
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gWings.forEach(w => (w.rotation.x = 1.35 * w.userData.side));
    }
    gus.visible = gOn2;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const bubbleAt = (bb, obj, lp, t, t0, t1, cam, frac = 0.1) => { if (t >= t0 && t < t1) { const hd = V3(); obj.updateMatrixWorld(); obj.localToWorld(hd.copy(lp)); const [hx, hy] = toScreen(hd, cam); screenPlace(bb, cam, clamp(hx * ASP + 0.05, -0.8, 0.3), clamp(hy * 1.78 + 0.12, 0.3, 1.25), fit(bb, frac), pk(t, t0)); } else bb.visible = false; };
  const post = (t, cam) => {
    const TOP = 1.1, T2 = TOP - 0.42;
    shown(Lb.trees, t, treesT - 0.1, T0(1), -0.42, T2, 0.07, cam);
    shown(Lb.clay, t, clayT - 0.1, T0(1), 0.42, T2, 0.07, cam);
    shown(Lb.only, t, onlyT - 0.1, T0(1), 0, TOP, 0.11, cam);
    shown(Lb.salar, t, T0(1) + 0.15, T0(2), 0, TOP, 0.1, cam);
    shown(Lb.bol, t, bolT - 0.1, T0(2), 0, T2, 0.08, cam);
    shown(Lb.area, t, areaT - 0.1, T0(3), 0, TOP, 0.11, cam);
    shown(Lb.alt, t, altT - 0.1, T0(3), 0, T2, 0.08, cam);
    shown(Lb.quick, t, T0(3) + 0.3, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.hours, t, hoursT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.bill, t, billT - 0.1, T0(5), 0, T2, 0.08, cam);
    shown(Lb.down, t, matT - 0.1, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.solid, t, solidT - 0.1, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.hard, t, rockT - 0.1, T0(7), 0, T2, 0.08, cam);
    shown(Lb.blocks, t, cmT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.nocem, t, cemT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.sw, t, waterT - 0.1, T0(10), 0, TOP, 0.1, cam);
    shown(Lb.lock, t, lockT - 0.1, T0(11), 0, TOP, 0.1, cam);
    shown(Lb.notim, t, timT - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.domes, t, domeT - 0.1, T0(12), 0, T2, 0.08, cam);
    shown(Lb.furn, t, furnT - 0.1, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.rule, t, ruleT - 0.1, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.lick, t, lickT - 0.1, T0(14), 0, T2, 0.08, cam);
    bubbleAt(B.bland, gus, V3(0.7, 1.6, 0), t, T0(14) + 0.8, snzT - 0.4, cam, 0.085);
    if (t >= snzT && t < T0(15)) screenPlace(B.achoo, cam, -0.35, 1.05, fit(B.achoo, 0.1), pk(t, snzT)); else B.achoo.visible = false;
    shown(Lb.rain, t, rainT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.ten, t, tenthT - 0.1, T0(16), 0, T2, 0.08, cam);
    shown(Lb.resalt, t, freshT - 0.1, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.mil, t, milT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.tons, t, tonT - 0.3, T0(18), 0, T2, 0.08, cam);
    shown(Lb.title, t, T0(18) + 0.3, T0(19), 0, 1.3, 0.11, cam);
    shown(Lb.sub, t, T0(18) + 0.8, T0(19), 0, 0.92, 0.06, cam);
    shown(Lb.sub2, t, T0(18) + 1.3, T0(19), 0, 0.66, 0.05, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.3, 0));
      let [hx, hy] = toScreen(hd, cam); hx *= ASP;
      screenPlace(B.next, cam, clamp(hx + 0.1, -0.8, 0.5), Math.min(hy * 1.78 - 0.05, -0.42), 0.085, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post); dir.sway = 0.012;
  // S0 hook: very low fast run over the hexagon ridges, a jeep zooms past, rising at the end over the salt cones
  dir.follow(0, (t, u) => { const z = lerp(350, 200, u); const up = Math.max(0, u - 0.75) / 0.25; return { pos: [HX + Math.sin(t * 2.2) * 0.9, 1.0 + Math.sin(t * 3.1) * 0.15 + up * up * 3, z], look: [HX + Math.sin(t * 2.2 + 0.9) * 2.4, -0.6 + up * 1.0, z - 9] }; });
  // S1 rise high over the flat, jeeps crossing, volcano ring
  dir.follow(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [HX + lerp(-9, 5, k), lerp(2.5, 30, k), lerp(176, 196, k)], look: [HX + lerp(-2, 10, k), lerp(0.5, 0, k), lerp(160, 120, k)] }; });
  // S2 grid spreads, camera rises alongside the altitude ruler
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); const a = lerp(0.1, 1.5, k), R = lerp(16, 24, k); return { pos: [AP.x + Math.cos(a) * R, lerp(3, 38, k), AP.z + Math.sin(a) * R], look: [AP.x, lerp(4, 30, k), AP.z] }; });
  // S3-S4 tracking the truck convoy, low and close
  dir.follow(T0(3), (t, u) => { const k = clamp((t - T0(3)) / (T1(4) - T0(3))); const x = truckX(T0(3), 1) + 8.5 * D(3) * 0.35 + lerp(0, 8.5 * (T1(4) - T0(3)) * 0.6, k); return { pos: [x + 6, lerp(1.6, 3.6, k), RZ + lerp(6, 8, k)], look: [x - 2, 1.0, RZ - 1] }; });
  // S5 dive down to the crust near the pit
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [Q.x - 4 + k * 2, lerp(26, 1.4, k), Q.z + lerp(22, 5.5, k)], look: [Q.x - 1, lerp(0, -0.2, k), Q.z] }; });
  // S6 into the pit: layered walls
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [Q.x + lerp(-2.0, 1.2, k), lerp(1.8, -0.35, k), Q.z - lerp(0.6, 0.2, k)], look: [Q.x + lerp(-1.2, 1.6, k), lerp(-0.2, -0.6, k), Q.z + 1.7] }; });
  // S7 workers saw blocks, blocks arc up to the pallet
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); const a = lerp(2.3, 0.7, k); return { pos: [Q.x + 2 + Math.cos(a) * 7, lerp(3.5, 5.5, k), Q.z + Math.sin(a) * 9], look: [Q.x + lerp(0, 3, k), lerp(-0.4, 0.8, k), Q.z + lerp(0, 1.5, k)] }; });
  // S8-S9 the wobbly test wall, then the mixer
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(clamp((t - T0(8)) / (T1(9) - T0(8)))); const a = lerp(0.8, 2.0, k); return { pos: [TW.x + 0.5 + Math.cos(a) * 2.8, lerp(1.2, 2.0, k), TW.z + Math.sin(a) * 2.8], look: [TW.x + 0.4, 0.75, TW.z + 0.3] }; });
  // S10 close on the sparkling joints, pull up to the hotel walls rising
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(TW.x + 0.6, 6, k), lerp(1.0, 9, k), lerp(TW.z + 1.6, 19, k)], look: [lerp(TW.x, 0, k), lerp(0.7, 1.2, k), lerp(TW.z, 0, k)] }; });
  // S11 domes close over: rising orbit
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); const a = lerp(-0.8, 1.2, k), R = lerp(16, 12, k); return { pos: [Math.sin(a) * R, lerp(3, 11, k), Math.cos(a) * R - 2], look: [0, lerp(2.5, 3.5, k), -2] }; });
  // S12-S13 interior diorama
  dir.follow(T0(12), (t, u) => { const k = clamp((t - T0(12)) / (T1(13) - T0(12))); const a = lerp(-1.0, 0.9, k), R = lerp(5.6, 4.2, k); return { pos: [IP.x + Math.sin(a) * R, lerp(2.6, 2.0, k) + 0.1 * Math.sin(t * 2), IP.z + Math.cos(a) * R - 0.5], look: [IP.x + lerp(-0.6, 0.6, k), lerp(0.8, 1.2, k), IP.z - 1.6] }; });
  // S14 Gus gag: side view from +z, tracking him off the dome
  dir.follow(T0(14), (t, u) => { const ft = Math.max(0, t - snzT); const f = clamp(ft / 1.4); const s = ease.inOut(f); return { pos: [GTOP.x + lerp(-0.6, 3.0, s) + 0.3 * u, lerp(GTOP.y + 0.7, 2.2, s), GTOP.z + lerp(4.0, 6.6, s)], look: [GTOP.x + lerp(-0.1, 3.6, s), lerp(GTOP.y + 0.7, 0.8, s), GTOP.z] }; });
  // S15-S16 rain melts the tops, then crews re-salt them: low orbit
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(clamp((t - T0(15)) / (T1(16) - T0(15)))); const a = lerp(1.2, -0.9, k), R = lerp(14, 11, k); return { pos: [Math.sin(a) * R + 1, lerp(5.5, 4.0, k), Math.cos(a) * R - 1], look: [0, lerp(3.5, 2.5, k), -2] }; });
  // S17 golden rising orbit
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); const a = lerp(-1.5, -0.1, k), R = lerp(18, 26, k); return { pos: [Math.sin(a) * R, lerp(4, 17, k), Math.cos(a) * R], look: [0, lerp(4, 2.5, k), -2] }; });
  // S18 reveal: low sweep in toward the gate
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u); const a = lerp(0.8, 0.1, k), R = lerp(30, 20, k); return { pos: [Math.sin(a) * R, lerp(3.2, 5.5, k), Math.cos(a) * R], look: [0, lerp(4.5, 4.0, k), -2] }; });
  // S19 Gus in front of the gate facing camera; camera tracks alongside at constant distance
  dir.follow(T0(19), (t, u) => endCam(t));
  function endCam(t) {
    const u = clamp((t - T0(19)) / 4);
    const out = V3(0.25, 0, 1).normalize(), tan = V3(out.z, 0, -out.x);
    const s = lerp(-0.45, 0.35, u), d = 4.1;
    const fw = out.clone().multiplyScalar(Math.cos(s)).addScaledVector(tan, Math.sin(s)).normalize();
    const pos = GE.clone().addScaledVector(fw, d).add(V3(0, 1.6, 0));
    return { pos: pos.toArray(), look: GE.clone().add(V3(0, 1.62, 0)).addScaledVector(fw, -0.6).toArray() };
  }

  const punchT = [onlyT, bolT, areaT, altT, billT, feetT, solidT, cmT, cemT, waterT, lockT, domeT, furnT, lickT, snzT, tenthT, freshT, milT, tonT, T0(18) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 8 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [treesT, clayT, onlyT, T0(1) + 0.15, bolT, areaT, altT, T0(3) + 0.3, hoursT, billT, matT, solidT, rockT, cmT, cemT, waterT, lockT, timT, domeT, furnT, ruleT, lickT, T0(14) + 0.8, rainT, tenthT, freshT, milT, tonT, T0(18) + 0.3, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(7) + 0.9 + k * (D(7) - 0.6) / 6, type: 'thud' });
  sfx.push({ t: snzT, type: 'thud' }, { t: snzT + 1.25, type: 'thud' }, { t: lockT, type: 'ding' }, { t: milT, type: 'ding' }, { t: T0(8) + 2.1, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`uyuni: ${NB} hotel blocks, ${inBlocks.length} interior blocks, ${RID.length} ridges`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

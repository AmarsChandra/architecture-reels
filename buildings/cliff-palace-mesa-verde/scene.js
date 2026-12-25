// Cliff Palace, Mesa Verde — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { F, TOP, AW, D, ceilY, buildRock, roomStorey, ladder, nightSky } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D_ = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s;
  const r = rng(1250);

  // ---------------- world: canyon, cliff with alcove, mesa tops ----------------
  const rock = buildRock(kit, scene, r);
  kit.plane(scene, [900, 200], 0xc9b48a, [0, 0, 87]);                                    // canyon floor
  kit.plane(scene, [900, 18], 0xe3d2ac, [0, 0.03, 120]);                                  // dry wash
  const mesaMat = kit.mat(0xb9a777, { unique: true });
  const mesaL = new THREE.Mesh(new THREE.PlaneGeometry(420, 600), mesaMat), mesaR = mesaL.clone();
  [[mesaL, -210], [mesaR, 210]].forEach(([m, x]) => { m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + 0.05, -300.5); m.receiveShadow = true; scene.add(m); });
  // opposite canyon wall + its mesa
  kit.box(scene, [900, 27, 300], 0xcf9459, [0, 0, 325]);
  kit.box(scene, [900, 3, 300.3], 0x8f8676, [0, 27, 325]);
  kit.box(scene, [900, 25, 300], 0xd9a066, [0, 30, 325]);
  kit.plane(scene, [900, 300], 0xb9a777, [0, 55.05, 325]);
  // pinyon-juniper on the mesa tops and the canyon floor (keep the hook flight path clear)
  const hookA = [-178, -154], hookB = [-26, -76];
  const segDist = (x, z) => { const [ax, az] = hookA, [bx, bz] = hookB, vx = bx - ax, vz = bz - az; const k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); return Math.hypot(x - ax - k * vx, z - az - k * vz); };
  const treesL = new THREE.Group(), treesR = new THREE.Group(); scene.add(treesL, treesR);
  for (let n = 0; n < 420; n++) {
    const x = -300 + r() * 600, z = -260 + r() * 252;
    if (Math.hypot(x, z + 61) < 26 || segDist(x, z) < 4.5 || Math.hypot(x + 176, z + 153) < 12 || (x > 48 && x < 125 && z > -48)) continue;
    kit.tree(x < 0 ? treesL : treesR, [x, TOP, z], 1.1 + r() * 1.1);
  }
  for (let n = 0; n < 380; n++) {                                                           // dense scrub right beside the hook flight path
    const k = r(), side = (r() < 0.5 ? -1 : 1) * (3.2 + r() * 12), ux = hookB[0] - hookA[0], uz = hookB[1] - hookA[1], L = Math.hypot(ux, uz);
    const x = hookA[0] + ux * (k * 1.15 - 0.05) - uz / L * side, z = hookA[1] + uz * (k * 1.15 - 0.05) + ux / L * side;
    if (Math.hypot(x, z + 61) < 26 || segDist(x, z) < 3 || Math.hypot(x + 176, z + 153) < 12 || Math.hypot(x + 150, z + 139) < 5) continue;
    if (r() < 0.7) kit.tree(treesL, [x, TOP, z], 0.7 + r() * 0.9); else kit.box(treesL, [1 + r() * 2, 0.6 + r(), 1 + r() * 2], 0xc7a070, [x, TOP, z]);
  }
  for (let n = 0; n < 90; n++) { const x = -300 + r() * 600, z = 20 + r() * 150; if (Math.abs(z - 120) < 10) continue; kit.tree(scene, [x, 0, z], 1.5 + r() * 1.5); }
  for (let n = 0; n < 60; n++) kit.tree(scene, [-300 + r() * 600, 55, 180 + r() * 120], 1.3 + r());
  // bedding stripes + varnish on the x = 0 cut face (visible only in the cutaway shots)
  const secG = new THREE.Group(); rock.rockL.add(secG);
  for (let y = 1.5; y < TOP - 0.5; y += 2.2 + r() * 1.6) {
    const inVoid = y > F && y < F + 22;
    const zEnd = inVoid ? -D(0) - 0.2 : 2.5;
    if (y > F - 3 && y < F) continue;
    kit.box(secG, [0.08, 0.3 + r() * 0.3, -90 - 0 + zEnd + 90], r() < 0.5 ? 0x9a6440 : 0xf0c896, [0.04, y, (-90 + zEnd) / 2]);
  }
  for (let n = 0; n < 40; n++) { const z = -88 + r() * 84, y = r() < 0.5 ? 2 + r() * 22 : F + 23 + r() * 6; if (z > -D(0) && y > F) continue; kit.box(secG, [0.1, 1 + r() * 3, 0.5 + r() * 1.5], 0x6b4a35, [0.05, y, z]); }
  // instanced scrub + rocks on the mesa tops and the canyon floor
  const shrubGeo = new THREE.IcosahedronGeometry(0.8, 0), shrubMat = kit.mat(0x5f8a45), stoneMat = kit.mat(0x9c7a58);
  const shrubs = [new THREE.InstancedMesh(shrubGeo, shrubMat, 2600), new THREE.InstancedMesh(shrubGeo, shrubMat, 2600), new THREE.InstancedMesh(shrubGeo, stoneMat, 1500)];
  const cnt = [0, 0, 0], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SV = new THREE.Vector3();
  const putShrub = (i, x, y, z, s) => { if (cnt[i] >= shrubs[i].count) return; Q.setFromEuler(new THREE.Euler(0, r() * 6, 0)); SV.set(s, s * (0.6 + r() * 0.5), s); M4.compose(V3(x, y + 0.2 * s, z), Q, SV); shrubs[i].setMatrixAt(cnt[i]++, M4); };
  for (let n = 0; n < 9000; n++) {
    const onMesa = r() < 0.62, x = -320 + r() * 640, z = onMesa ? -4 - r() * 290 : 6 + r() * 165, s = 0.5 + r() * 1.3;
    if (onMesa && (Math.hypot(x, z + 61) < 24 || segDist(x, z) < 2.2 || (x > 48 && x < 125 && z > -48))) continue;
    if (r() < 0.2) putShrub(2, x, onMesa ? TOP : 0, z, s * 0.7); else putShrub(x < 0 ? 0 : 1, x, onMesa ? TOP : 0, z, s);
  }
  shrubs.forEach((m, i) => { m.count = cnt[i]; m.castShadow = false; m.receiveShadow = true; scene.add(m); });
  // corn fields on the mesa top above the trail
  const fields = new THREE.Group(); scene.add(fields);
  for (let x = 52; x < 122; x += 2.2) for (let z = -46; z < -8; z += 2.6) { const m = kit.box(fields, [0.5, 1.2 + r() * 0.5, 0.5], 0x7fae4a, [x + r() * 0.4, TOP, z]); m.castShadow = false; }

  // ---------------- rooms: 40 start on the mesa, 150 storeys end in the alcove ----------------
  const roomMats = [0xdcbf93, 0xd3b083, 0xe4c9a0, 0xc9a273].map(c => kit.mat(c, { unique: true }));
  const kivaFront = [], kivaBack = [];
  for (let x = -39; x <= 39; x += 6) kivaFront.push([x, -3.5]);
  for (let x = -24; x <= 24; x += 6) kivaBack.push([x, -11.2]);
  const kivaPos = [...kivaFront, ...kivaBack];                                             // 23 kivas
  const cells = [];
  for (let x = -45.5; x <= 45.6; x += 3.5) {
    const d = D(x); if (d < 6) continue;
    let row = 0;
    for (let z = -d + 1.9; z <= -7.7; z += 3.5, row++) {
      if (kivaBack.some(([kx, kz]) => Math.hypot(kx - x, kz - z) < 3.8)) continue;
      if (Math.abs(x) < 2.5 && z < -d + 4) continue;                                       // keep the seep spring clear
      const c = Math.min(...[[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].map(([dx, dz]) => ceilY(x + dx, z + dz)));
      const maxSt = Math.min(4, Math.floor((c - F - 0.7) / 2.4));
      if (maxSt < 1) continue;
      cells.push({ x, z, maxSt, st: Math.max(1, Math.min(maxSt, 4 - Math.floor(Math.max(0, z + d - 2) / 3.5))) });
    }
  }
  let total = cells.reduce((a, c) => a + c.st, 0);
  for (let g = 0; total > 150 && g < 2000; g++) { const c = cells[Math.floor(r() * cells.length)]; if (c.st > 1) { c.st--; total--; } }
  for (let g = 0; total < 150 && g < 4000; g++) { const c = cells[Math.floor(r() * cells.length)]; if (c.st < c.maxSt) { c.st++; total++; } }
  const rooms = [];
  cells.forEach(c => { for (let L = 0; L < c.st; L++) {
    const g = roomStorey(kit, roomMats, [0, 0, 0], r, L === c.st - 1); scene.add(g); g.visible = false;
    rooms.push({ g, x: c.x, z: c.z, L, final: V3(c.x, F + 0.15 + L * 2.4, c.z), cell: c });
  } });
  const ground = rooms.filter(m => m.L === 0).sort((a, b) => Math.abs(a.x) - Math.abs(b.x) || b.z - a.z);
  const firstRooms = ground.slice(0, 40);
  firstRooms.forEach((m, n) => { m.first = true; m.mesa = V3((n % 8 - 3.5) * 3.8, TOP, -61 + (Math.floor(n / 8) - 2) * 3.8); });
  const laterRooms = rooms.filter(m => !m.first).sort((a, b) => a.L - b.L || a.x - b.x);
  laterRooms.forEach((m, n) => (m.k = n));
  const NR = rooms.length;
  // square tower (tallest stack gets a reddish plaster band) + round tower
  const tallest = cells.filter(c => c.st === 4 && Math.abs(c.x + 8) < 12).sort((a, b) => b.z - a.z)[0] || cells.filter(c => c.st === 4)[0] || cells[0];
  const towerTop = V3(tallest.x, F + 0.15 + tallest.st * 2.4, tallest.z);
  const bandMat = kit.mat(0xb5523b, { unique: true });
  const towerBand = kit.box(scene, [3.75, 0.5, 3.75], 0, [tallest.x, towerTop.y - 1.4, tallest.z], { material: bandMat }); towerBand.visible = false;
  const roundT = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 7.2, 14), roomMats[2]); roundT.castShadow = roundT.receiveShadow = true;
  roundT.position.set(17.5, F + 3.75, -8.3); scene.add(roundT); roundT.visible = false;

  // kivas: dark pit, then cribbed log roof + mud cap + ladder
  const kivas = kivaPos.map(([x, z], n) => {
    const g = new THREE.Group(); g.position.set(x, F + 0.16, z); scene.add(g);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(2.25, 18), kit.mat(0x2a1d14)); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.02; g.add(pit);
    const rim = new THREE.Mesh(new THREE.RingGeometry(2.25, 2.55, 18), kit.mat(0xb38d63)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.025; g.add(rim);
    const logs = [];
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 6; const l = kit.rod(g, [-2.5 * Math.cos(a), 0.12, -2.5 * Math.sin(a)], [2.5 * Math.cos(a), 0.12, 2.5 * Math.sin(a)], 0.14, 0x7a5a3c); logs.push(l); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.2, 18), kit.mat(0xcaa678)); cap.position.y = 0.2; cap.receiveShadow = true; g.add(cap);
    const hatch = kit.box(g, [0.8, 0.05, 0.8], 0x2a1d14, [0, 0.3, 0]);
    const lad = ladder(kit, g, [0, -0.6, 0.2], 3.2, 0.15);
    g.visible = false; return { g, pit, logs, cap, hatch, lad, n };
  });
  const kivaOrder = kivas.slice().sort((a, b) => a.g.position.x - b.g.position.x);
  kivaOrder.forEach((k, n) => (k.t = n));

  // seep spring at the back of the alcove + basin + jars
  const seepZ = -D(0) + 0.2;
  const basin = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), kit.mat(0x4f8fc0, { unique: true, roughness: 0.3, emissive: 0x1d5f9a, emissiveIntensity: 0.2 }));
  basin.rotation.x = -Math.PI / 2; basin.position.set(0.6, F + 0.2, seepZ + 1.8); scene.add(basin);
  const jarMat = kit.mat(0xc46a3a), waterMat = kit.mat(0x4f8fc0, { unique: true, emissive: 0x2d79c4, emissiveIntensity: 0.5 });
  const jar = (parent, p, s = 1) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.32 * s, 10, 8), jarMat); b.scale.y = 0.9; b.position.y = 0.28 * s; b.castShadow = true; g.add(b);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.2 * s, 8), jarMat); nk.position.y = 0.6 * s; g.add(nk);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 0.04, 8), waterMat); w.position.y = 0.7 * s; g.add(w); g.userData.water = w; return g; };
  const seepJars = [-1.6, 2.8, 4.2].map((dx, n) => jar(scene, [dx, F + 0.15, seepZ + 2.4 + n * 0.5], 1.2));
  const seepLine = kit.rod(scene, [0.6, F + 0.35, -46], [0.6, F + 0.35, seepZ], 0.3, 0, { material: kit.mat(0x5aa7e0, { unique: true, emissive: 0x2d79c4, emissiveIntensity: 0.8 }) });
  const seepDrops = [...Array(48)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), kit.mat(0x63b3ea, { emissive: 0x2d79c4, emissiveIntensity: 0.6 })); scene.add(m); m.visible = false; return m; });
  const rain = [...Array(110)].map(() => { const m = kit.rod(scene, [0, 0, 0], [0, -2.2, 0], 0.08, 0x9cc8ea); m.visible = false; return m; });

  // villagers walking on the plaza
  const villagers = [...Array(26)].map((_, n) => ({ p: kit.person(scene, [0, 0, 0]), x0: -40 + ((n * 29) % 80), z: n % 3 === 0 ? -1.2 : (n % 3 === 1 ? -7.6 : -0.6), v: (n % 2 ? 1 : -1) * (0.9 + (n % 4) * 0.25) }));
  // mesa-top people carrying jars (hook)
  const carriers = [...Array(14)].map((_, n) => { const p = kit.person(scene, [0, 0, 0]); const j = jar(p, [0, 1.62, 0], 0.7); j.userData.water.visible = false; return { p, n }; });
  // the summer/winter sun, rays and heat shimmer
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false })); scene.add(sunDisc); sunDisc.visible = false;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.35, fog: false, depthWrite: false })); sunDisc.add(halo);
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.85, fog: false });
  const heatMat = kit.mat(0xff8a3d, { unique: true, transparent: true, opacity: 0.7, emissive: 0xff6a1a, emissiveIntensity: 0.9 });
  const heat = [...Array(48)].map(() => { const m = kit.box(scene, [0.14, 1.2, 0.14], 0, [0, 0, 0], { material: heatMat }); m.castShadow = false; m.visible = false; return m; });
  const snow = [...Array(140)].map(() => { const m = kit.box(scene, [0.22, 0.22, 0.22], 0xffffff, [0, 0, 0]); m.castShadow = false; m.visible = false; return m; });
  const smokeMat = kit.mat(0xd8d4cf, { unique: true, transparent: true, opacity: 0.55 });
  const smoke = [...Array(30)].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), smokeMat); scene.add(m); m.visible = false; return m; });

  // stone-shaping corner (left end of the alcove): worker, hammerstone, chips, a wall going up
  const WK = V3(-44.5, F + 0.15, -4.6);
  const worker = kit.person(scene, [WK.x + 0.2, WK.y, WK.z + 0.35]); worker.rotation.y = -2.4; worker.visible = false;
  const hammer = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), kit.mat(0x5d6470)); scene.add(hammer); hammer.visible = false;
  const blockMat = kit.mat(0xdcb07a);
  const workBlock = kit.box(scene, [0.75, 0.32, 0.42], 0, [WK.x + 0.9, WK.y, WK.z + 0.9], { material: blockMat }); workBlock.visible = false;
  const chips = [...Array(14)].map(() => { const m = kit.box(scene, [0.09, 0.06, 0.07], 0xe8c08f, [0, 0, 0]); m.castShadow = false; m.visible = false; return m; });
  const wallBlocks = [];
  for (let row = 0; row < 6; row++) for (let k = 0; k < 4; k++) {
    const b = kit.box(scene, [0.72, 0.3, 0.42], 0, [WK.x - 1.1 + k * 0.78 + (row % 2) * 0.39, WK.y + 0.04 + row * 0.36, WK.z - 0.8], { material: blockMat });
    const mo = kit.box(scene, [0.76, 0.06, 0.44], 0x8e6a48, [b.position.x, WK.y + row * 0.36 + 0.34, WK.z - 0.8]); mo.castShadow = false;
    b.visible = mo.visible = false; wallBlocks.push({ b, mo, n: row * 4 + k });
  }
  const riverStones = [...Array(5)].map((_, n) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), kit.mat(0x6e7580)); m.position.set(WK.x + 2.3 + n * 0.25, WK.y + 0.12, WK.z + 0.3 + (n % 2) * 0.3); scene.add(m); m.visible = false; return m; });

  // ladders against the rooms + the toe-hold trail on the cliff face beside the alcove
  const ladders = new THREE.Group(); scene.add(ladders); ladders.visible = false;
  cells.filter(c => c.st >= 2 && c.z > -D(c.x) + 5).slice(0, 40).filter((c, n) => n % 4 === 0).forEach(c => ladder(kit, ladders, [c.x + 0.8, F + 0.15, c.z + 2.6], 2.6));
  const trail = [[63, TOP], [57.5, TOP - 7], [62, TOP - 15], [55, TOP - 23], [50.5, F + 0.2]];
  const tPts = []; for (let k = 0; k < trail.length - 1; k++) { const [ax, ay] = trail[k], [bx, by] = trail[k + 1], L = Math.hypot(bx - ax, by - ay); for (let s = 0; s < L; s += 0.75) tPts.push([ax + (bx - ax) * s / L, ay + (by - ay) * s / L]); }
  const holds = new THREE.Group(); scene.add(holds);
  tPts.forEach(([x, y], n) => kit.box(holds, [0.42, 0.22, 0.12], 0x4a3020, [x + (n % 2 ? 0.3 : -0.3), y - 0.11, rock.faceZ(x) + 0.03]));
  const trailLen = tPts.length;
  const climbers = [0, 0.33, 0.66].map(ph => ({ p: kit.person(scene, [0, 0, 0]), ph }));
  const trailAt = u => { const f = clamp(u) * (trailLen - 1), i = Math.floor(f), k = f - i, a = tPts[i], b = tPts[Math.min(trailLen - 1, i + 1)]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };

  // Gus + his warm wall (a single-storey front room near the middle)
  const gusRoom = rooms.filter(m => m.cell.st === 1 && m.x < -4 && m.x > -20).sort((a, b) => b.z - a.z)[0] || rooms[0];
  const gusMat = kit.mat(0xe4c9a0, { unique: true });
  gusRoom.g.userData.body.material = gusMat;
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const gp = V3(gusRoom.x + 0.4, F + 0.15 + 2.4, gusRoom.z + 1.0);                       // on the warm roof edge
  const shooer = kit.person(scene, [gp.x + 1.4, F + 0.15, gp.z + 2.6]); shooer.visible = false;

  // ---------------- overlays ----------------
  scene.add(camera);                                                                       // HUD labels ride with the camera
  const hud = (text, y, h, o = {}) => { const s = kit.label(camera, text, [0, y, -20], h, o); s.visible = false; return s; };
  const lblHot = hud('NO RIVER · NO SHADE', 6.6, 1.15);
  const lblSummer = hud('SUMMER: HIGH SUN = SHADE', -6.6, 1.05, { color: '#ffd34d' });
  const lblWinter = hud('WINTER: LOW SUN = WARM', -6.6, 1.05, { color: '#ffb46b' });
  const lblNight = hud('NIGHT: WALLS GIVE HEAT BACK', 6.8, 1.0, { color: '#ffb46b' });
  const lblNoStream = hud('NO STREAMS UP HERE', 6.6, 1.2);
  const lblSeep = hud('SEEP SPRING', 7.0, 1.3, { color: '#9fd3ff' });
  const lblSand = hud('SANDSTONE  ↓  SHALE  →', 5.2, 0.85);
  const lblMortar = hud('PECKED STONE + MUD MORTAR', 6.8, 1.0);
  const roomLbls = [40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150].map(n => hud(`${n} ROOMS`, 6.6, 1.5, { color: n === 150 ? '#ffd34d' : '#ffffff' }));
  const lbl23 = hud('23 KIVAS', 6.6, 1.5, { color: '#ffd34d' });
  const lblRoofs = hud('ROOF = COURTYARD', 4.7, 0.95);
  const lblTrail = hud('TOE-HOLD TRAIL', 6.6, 1.3);
  const title = hud('CLIFF PALACE', 7.4, 1.6);
  const sub = hud('Mesa Verde, Colorado', 5.6, 0.85);
  const gusBub = kit.bubble(scene, 'Not till spring!', [gp.x - 0.2, gp.y + 1.15, gp.z], 1.0); gusBub.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [towerTop.x - 0.2, towerTop.y + 1.6, towerTop.z + 0.5], 1.3); nextBub.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- sun rays for the section shots (raycast at x = -1.5, drawn at x = +1) ----------------
  const SUMMER = V3(0, Math.sin(76 * Math.PI / 180), Math.cos(76 * Math.PI / 180)), WINTER = V3(0, Math.sin(29 * Math.PI / 180), Math.cos(29 * Math.PI / 180));
  rooms.forEach(m => { m.g.position.copy(m.final); m.g.visible = !!m.first; });
  scene.updateMatrixWorld(true);
  const blockers = [...rock.meshes]; rooms.filter(m => m.first).forEach(m => m.g.traverse(o => o.isMesh && blockers.push(o)));
  const ray = new THREE.Raycaster();
  const makeRays = (dir, zs) => zs.map(z => {
    const tgt = V3(-1.5, F + 1, z), o = tgt.clone().addScaledVector(dir, 90);
    ray.set(o, dir.clone().negate()); ray.far = 200;
    const hit = ray.intersectObjects(blockers, false)[0];
    const end = hit ? hit.point : tgt; const a = o.clone().setX(1), b = end.clone().setX(1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 6).translate(0, 0.5, 0), rayMat);
    m.position.copy(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); m.userData.len = a.distanceTo(b); m.scale.set(1, m.userData.len, 1);
    scene.add(m); m.visible = false; return m;
  });
  const raysSummer = makeRays(SUMMER, [-34, -26, -20, -14, -8, -2, 4, 10, 16, 22, 28]);
  const raysWinter = makeRays(WINTER, [-22, -19, -16, -13, -10, -7, -4, -1]);
  rooms.forEach(m => (m.g.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const C = V3(0, F, -12);
  const tWinterWord = at(/^winter/i, T0(3)) ?? T0(3) + 2;
  const tFly = T0(5) + 0.3;
  const nightTex = nightSky(), dayFog = new THREE.Color(), saved = { bg: null, hemi: 1.5, sun: 2.6, hemiC: new THREE.Color(), on: false };
  const setNight = n => {
    if (n && !saved.on) { saved.bg = scene.background; saved.hemi = hemi.intensity; saved.sun = sun.intensity; saved.hemiC.copy(hemi.color); dayFog.copy(scene.fog.color); saved.on = true; }
    if (n) { scene.background = nightTex; hemi.intensity = 0.85; hemi.color.set(0x8fa6ff); sun.intensity = 0.35; scene.fog.color.set(0x1d2d55); }
    else if (saved.on) { scene.background = saved.bg; hemi.intensity = saved.hemi; hemi.color.copy(saved.hemiC); sun.intensity = saved.sun; scene.fog.color.copy(dayFog); saved.on = false; }
  };
  const bez = (a, c, b, k) => a.clone().multiplyScalar((1 - k) ** 2).add(c.clone().multiplyScalar(2 * k * (1 - k))).add(b.clone().multiplyScalar(k * k));
  const cutOn = t => inS(t, 6, 7) || inS(t, 10, 11);
  const loop = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- timeline ----------------
  on(t => {
    const night = inS(t, 8);
    setNight(night);
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    // sun: follows the action; summer/winter angles in the section shots
    const tgt = t < T0(4) ? V3(0, TOP, -70) : C;
    sun.target.position.copy(tgt);
    let sdir = V3(120 + 120 * gk, 200 - 140 * gk, 140).normalize();
    if (inS(t, 6)) sdir = SUMMER.clone();
    if (inS(t, 7)) { const k = prog(t, T0(7), 1.2); sdir = SUMMER.clone().lerp(WINTER, k).normalize(); }
    sun.position.copy(tgt).addScaledVector(sdir, 260);
    const winter = inS(t, 7, 8) || inS(t, 16);
    mesaMat.color.set(winter ? 0xeef1f4 : 0xb9a777);

    // cutaway: hide everything at x > 0 for the section shots
    const cut = cutOn(t);
    rock.rockR.visible = mesaR.visible = treesR.visible = fields.visible = holds.visible = shrubs[1].visible = !cut;

    // hook: water carriers on the mesa top
    carriers.forEach(({ p, n }) => {
      p.visible = t < T0(4);
      const u = loop(n * 9 + t * (1.4 + (n % 3) * 0.2), 0, 120), side = (n % 2 ? 1 : -1) * (6 + (n % 4) * 5);
      const x = lerp(hookA[0], hookB[0], u / 120) + side * 0.4, z = lerp(hookA[1], hookB[1], u / 120) - side;
      p.position.set(x, TOP + Math.abs(Math.sin(t * 7 + n)) * 0.1, z); p.rotation.y = -0.4;
    });

    // rooms
    rooms.forEach(m => {
      const g = m.g;
      if (m.first) {
        const tPop = T0(1) + 0.15 + (m.mesa.x + 15) / 30 * 1.6;
        if (t < T0(1)) { g.visible = false; return; }
        g.visible = true;
        const k = prog(t, tFly + Math.abs(m.x) / 45 * 1.6, 1.3, ease.inOut);
        if (k <= 0) { g.rotation.y = 0; g.position.copy(m.mesa); const s = prog(t, tPop, 0.4, ease.back); g.scale.set(1, Math.max(0.01, s), 1); }
        else { g.scale.set(1, 1, 1); g.position.copy(bez(m.mesa, V3(m.x * 1.2, TOP + 22, 26), m.final, k)); g.rotation.y = (1 - k) * 1.2 * Math.sin(m.x); }
        return;
      }
      const t0 = T0(14) + 0.2 + m.k / laterRooms.length * (D_(14) - 1.2);
      g.visible = t >= t0;
      if (g.visible) { const k = prog(t, t0, 0.5, ease.out); g.position.copy(m.final); g.position.y += (1 - k) * 9; g.scale.setScalar(1); }
    });
    towerBand.visible = t >= T0(14) + D_(14) * 0.7; roundT.visible = t >= T0(14) + 1.5;
    if (roundT.visible) roundT.scale.y = Math.max(0.01, prog(t, T0(14) + 1.5, 1.2, ease.out)), roundT.position.y = F + 0.15 + 3.6 * roundT.scale.y;
    const glowNight = night ? 0.45 + 0.15 * Math.sin(t * 3) : 0;
    const glowWinter = inS(t, 7) ? 0.32 * prog(t, T0(7) + 1.0, 1.5) : 0;
    roomMats.forEach(m => { m.emissive.set(0xff7a2a); m.emissiveIntensity = Math.max(glowNight, glowWinter); });
    gusMat.emissive.set(0xff7a2a); gusMat.emissiveIntensity = inS(t, 16) ? 0.6 + 0.2 * Math.sin(t * 4) : Math.max(glowNight, glowWinter);

    // S2-S3 heat shimmer on the mesa village, then a snow squall; S8 heat from the alcove walls
    heat.forEach((h, n) => {
      const gw = inS(t, 16) && n < 16, hot = (inS(t, 2, 3) && t < tWinterWord) || night || gw;
      h.visible = hot; if (!hot) return;
      const base = gw ? V3(gusRoom.x - 1.4 + (n % 4) * 0.9, F - 2.2 + (n % 3) * 0.8, gusRoom.z - 0.2) : night ? firstRooms[n % firstRooms.length].final : firstRooms[n % firstRooms.length].mesa;
      const u = ((t * 0.8 + n * 0.37) % 1);
      h.position.set(base.x + Math.sin(t * 5 + n) * 0.4 + ((n * 7) % 3 - 1), base.y + 2.6 + u * 3.2, base.z + (night ? 1.9 : 0));
      h.scale.set(1, 1 - u * 0.6, 1); h.rotation.z = Math.sin(t * 6 + n) * 0.4;
    });
    heatMat.opacity = night ? 0.75 : 0.6;
    snow.forEach((s, n) => {
      const squall = inS(t, 3) && t >= tWinterWord, gusSnow = inS(t, 16);
      s.visible = squall || gusSnow; if (!s.visible) return;
      const c = squall ? V3(0, TOP, -44) : V3(gp.x, F, gp.z + 8);
      const ox = loop(n * 7.3 + t * (squall ? 26 : 3), -30, 30), oy = loop(n * 3.1 - t * (squall ? 5 : 2.2), 0, 14), oz = ((n * 13) % 16) - 8;
      s.position.set(c.x + ox, c.y + oy, c.z + oz * (squall ? 1 : 0.6));
    });

    // villagers + climbers + ladders
    villagers.forEach((v, n) => {
      v.p.visible = t >= T1(5) && !(cut && v.p.position.x > 0) && !night;
      const x = loop(v.x0 + v.v * t, -40, 40);
      const kivaH = kivas.some(k => k.g.visible && k.cap.visible && Math.hypot(k.g.position.x - x, k.g.position.z - v.z) < 2.5) ? 0.3 : 0;
      v.p.position.set(x, F + 0.15 + kivaH + Math.abs(Math.sin(t * 8 + n)) * 0.08, v.z);
    });
    ladders.visible = t >= T0(14) + D_(14) * 0.8;
    climbers.forEach((c, n) => {
      c.p.visible = inS(t, 17, 20);
      const [x, y] = trailAt(loop(c.ph + (t - T0(17)) * 0.075, 0, 1));
      c.p.position.set(x, y, rock.faceZ(x) + 0.45); c.p.rotation.z = Math.sin(t * 6 + n) * 0.08;
    });

    // S6-S7 sun disc + rays
    const sumOn = inS(t, 6), winOn = inS(t, 7);
    sunDisc.visible = sumOn || winOn;
    if (sunDisc.visible) { sunDisc.position.set(1, F + 8, -8).addScaledVector(sdir, 26); halo.scale.setScalar(1 + 0.12 * Math.sin(t * 6)); }
    raysSummer.forEach((m, n) => { const k = sumOn ? prog(t, T0(6) + 0.4 + n * 0.06, 0.6, ease.out) : 0; m.visible = k > 0; m.scale.y = Math.max(0.01, m.userData.len * k); });
    raysWinter.forEach((m, n) => { const k = winOn ? prog(t, T0(7) + 1.2 + n * 0.08, 0.7, ease.out) : 0; m.visible = k > 0; m.scale.y = Math.max(0.01, m.userData.len * k); });
    rayMat.opacity = 0.65 + 0.2 * Math.sin(t * 8);

    // S9-S11 water: shaken empty jar, rain, drops through sandstone to shale, seep fills jars
    const sp = inS(t, 10, 11);
    rain.forEach((m, n) => { m.visible = sp && t < T0(11) + 2.2; if (!m.visible) return; const u = loop(n * 0.137 + t * 1.6, 0, 1); m.position.set(1 + (n % 3) * 0.5, TOP + 30 - u * 30, -66 + (n * 17 % 52)); });
    seepDrops.forEach((m, n) => {
      const t0 = T0(11) + 0.1 + n * 0.09; m.visible = sp && t >= t0; if (!m.visible) return;
      const u = clamp((t - t0) / 2.6), z0 = -62 + (n * 11 % 36);
      if (u < 0.55) m.position.set(1, lerp(TOP - 0.5, F + 0.6, u / 0.55), z0);
      else if (u < 0.9) m.position.set(1, F + 0.6, lerp(z0, seepZ + 0.2, (u - 0.55) / 0.35));
      else m.position.set(1, lerp(F + 0.6, F + 0.2, (u - 0.9) / 0.1), seepZ + 0.6 + (u - 0.9) * 10);
      m.visible = u < 1;
    });
    seepLine.visible = sp; kit.growRod(seepLine, sp ? prog(t, T0(11) + 1.6, 2.0, ease.out) : 0);
    const fill = prog(t, T0(11) + 2.8, 1.8);
    basin.visible = t >= T0(11) + 2.4 || t < T0(9);
    basin.scale.setScalar(t >= T0(11) ? Math.max(0.01, prog(t, T0(11) + 2.4, 0.8, ease.back)) : 1);
    seepJars.forEach((j, n) => { j.visible = t >= T0(9); j.userData.water.visible = t >= T0(11) + 3 + n * 0.3 || t >= T0(12); j.userData.water.position.y = 0.3 + 0.5 * (t >= T0(12) ? 1 : fill) * 1.2; });
    if (inS(t, 9)) { const v = villagers[1]; v.p.visible = true; v.p.position.set(10, F + 0.15, -1.2); v.p.rotation.z = Math.sin(t * 4) * 0.12; }
    else villagers[1].p.rotation.z = 0;

    // S12-S13 stone shaping
    const work = inS(t, 12, 14);
    [worker, hammer, workBlock, ...riverStones].forEach(o => (o.visible = work));
    const tap = (t * 3.2) % 1;
    hammer.position.set(WK.x + 0.75, WK.y + 0.5 + Math.abs(Math.sin(t * 3.2 * Math.PI)) * 0.9, WK.z + 0.75);
    worker.rotation.x = Math.sin(t * 3.2 * Math.PI * 2) * 0.08;
    chips.forEach((c, n) => { c.visible = work && t < T0(13) + 2.2; if (!c.visible) return; const u = (tap + n / chips.length * 0.3) % 1; c.position.set(WK.x + 0.9 + Math.cos(n * 2.4) * u * 1.4, WK.y + 0.35 + u * 1.2 - u * u * 1.8, WK.z + 0.9 + Math.sin(n * 2.4) * u * 1.4); });
    wallBlocks.forEach(w => { const t0 = T0(12) + 0.3 + w.n * 0.2; w.b.visible = w.mo.visible = t >= t0 && t < T0(15); if (w.b.visible) { const k = prog(t, t0, 0.35, ease.out); w.b.position.y = WK.y + 0.04 + Math.floor(w.n / 4) * 0.36 + (1 - k) * 1.5; } });
    workBlock.position.y = WK.y + (t > T0(13) + 2.4 ? prog(t, T0(13) + 2.4, 0.6) * 2.3 : 0);

    // S15 kivas: logs drop in, mud cap pops, ladder rises
    kivas.forEach(k => {
      const t0 = T0(15) + 0.3 + k.t / 23 * 2.2;
      k.g.visible = t >= T0(15) - 0.01;
      k.logs.forEach((l, n) => { const kk = prog(t, t0 + n * 0.08, 0.3, ease.out); l.visible = kk > 0; l.position.y = 0.12 + (1 - kk) * 4; });
      const c = prog(t, t0 + 0.7, 0.4, ease.back); k.cap.visible = c > 0; k.cap.scale.set(Math.max(0.01, c), 1, Math.max(0.01, c)); k.hatch.visible = c > 0.9;
      k.lad.visible = t >= t0 + 1.0; k.lad.position.y = -0.6 - (1 - prog(t, t0 + 1.0, 0.4, ease.out)) * 3;
      if (cut && k.g.position.x > 0) k.g.visible = false;
    });
    // S18-S20 smoke from kiva hatches
    smoke.forEach((s, n) => { s.visible = t >= T0(18); if (!s.visible) return; const k = kivas[(n * 5) % 23].g.position, u = loop(n * 0.31 + t * 0.35, 0, 1); s.position.set(k.x + Math.sin(u * 5 + n) * 0.6 + u * 2, F + 1.2 + u * 9, k.z); s.scale.setScalar(0.6 + u * 1.8); });
    smokeMat.opacity = 0.5;

    // hide x>0 rooms and villagers in the cutaway
    if (cut) rooms.forEach(m => { if (m.x > 0) m.g.visible = false; });

    // Gus: warm wall gag (S16), lands on the square tower (S20)
    let gOn = false;
    if (inS(t, 16)) {
      gOn = true; const k = prog(t, T0(16) - 0.1, 1.2, ease.out);
      gus.position.set(gp.x + lerp(-10, 0, k), gp.y + lerp(7, 0, k), gp.z + lerp(8, 0, k)); gus.rotation.y = -1.7 + (k > 0.98 ? Math.sin(t * 9) * 0.12 : 0);
      gus.userData.flap(t, k < 0.98); gus.scale.set(1.1, 1.1 * (k > 0.98 ? 0.9 + 0.08 * Math.sin(t * 5) : 1), 1.1);
    } else if (t >= T0(20) - 0.1) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 1.3, ease.out);
      gus.position.set(towerTop.x + lerp(14, 0.2, k), towerTop.y + lerp(10, 0, k), towerTop.z + lerp(14, 0.6, k)); gus.rotation.y = -2.2 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98); gus.scale.setScalar(1.1);
    }
    gus.visible = gOn;
    shooer.visible = inS(t, 16); shooer.rotation.z = Math.sin(t * 9) * 0.25; shooer.position.x = gp.x + 1.4 + Math.sin(t * 2.5) * 0.6;

    // overlays
    showPop(lblHot, t, T0(0) + 1.0, T0(1));
    showPop(lblSummer, t, T0(6) + 0.8, T0(7));
    showPop(lblWinter, t, T0(7) + 1.4, T0(8));
    showPop(lblNight, t, T0(8) + 0.4, T0(9));
    showPop(lblNoStream, t, T0(9) + 1.4, T0(10));
    showPop(lblSeep, t, T0(11) + 2.4, T0(12));
    showPop(lblSand, t, T0(11) + 0.3, T0(12));
    showPop(lblMortar, t, T0(13) + 2.6, T0(14));
    const tc = n => T0(14) + 0.2 + (n - 40) / 110 * (D_(14) - 1.0);
    roomLbls.forEach((l, i) => { const n = 40 + i * 10, a = tc(n), b = i < roomLbls.length - 1 ? tc(n + 10) : T0(15); vis(l, t, a, b); if (l.visible) pop(l, t, a, 0.2); });
    showPop(lbl23, t, at(/^23/, T0(15)) ?? T0(15) + 1.6, T0(16));
    showPop(lblRoofs, t, T0(15) + 3.4, T0(16));
    showPop(gusBub, t, T0(16) + 1.9, T0(17));
    showPop(lblTrail, t, T0(17) + 1.6, T0(18));
    showPop(title, t, T0(19) + 0.6, 1e9);
    showPop(sub, t, T0(19) + 1.1, T0(20));
    showPop(nextBub, t, T0(20) + 1.1, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const g = gp, tt = towerTop;
  dir.add({ t0: 0, from: { pos: [-176, TOP + 2.4, -153], look: [-150, TOP + 1.3, -139] }, to: { pos: [-36, TOP + 2.8, -81], look: [-10, TOP + 1.0, -66] }, ease: ease.linear, push: 0, drift: 0.5 })             // S0 hook: low over the mesa
    .add({ t0: T0(1), orbit: { center: [0, TOP, -61], radius: 44, radius2: 26, height: 20, height2: 8, a0: 1.4, a1: -0.9, lookY: 1 }, push: 0 })                                                                      // S1-S2 mesa village
    .add({ t0: T0(3), from: { pos: [-22, TOP + 2.0, -46], look: [-15, TOP + 1.6, -53] }, to: { pos: [15, TOP + 2.4, -45], look: [22, TOP + 1.6, -53] }, ease: ease.linear, push: 0, drift: 0.2 })                 // S3 track past the doors: heat, then snow
    .add({ t0: T0(4), from: { pos: [-6, TOP + 18, -44], look: [0, TOP - 2, 10] }, to: { pos: [30, 40, 70], look: [0, 41, -10] }, ease: ease.inOut, push: 0, drift: 0.4 })                                         // S4-S5 dive off the edge
    .add({ t0: T0(6), from: { pos: [56, 52, 16], look: [0, 44, -6] }, to: { pos: [36, 42, -12], look: [0, 42, -8] }, push: 0.05, drift: 0.35 })                                                                    // S6 section, summer
    .add({ t0: T0(7), from: { pos: [40, 34, 22], look: [0, 41, -7] }, to: { pos: [48, 46, -4], look: [0, 40, -9] }, push: 0.05, drift: 0.35 })                                                                      // S7 section, winter
    .add({ t0: T0(8), from: { pos: [-38, F + 8, 22], look: [-16, F + 3, -12] }, to: { pos: [24, F + 6, 12], look: [8, F + 3, -14] }, drift: 0.7 })                                                                  // S8 night glow
    .add({ t0: T0(9), from: { pos: [0, F + 6, -10], look: [12, F - 7, 20] }, to: { pos: [10, F + 3.4, -3], look: [15, F - 8, 20] }, push: 0.06, drift: 0.7 })                                                        // S9-S10 dry canyon
    .add({ t0: T0(11), from: { pos: [40, 56, 4], look: [0, 52, -40] }, to: { pos: [22, 35, -16], look: [0, 33, -27] }, push: 0.05, drift: 0.6 })                                                                    // S11 seep x-ray
    .add({ t0: T0(12), from: { pos: [-12, F + 3.6, 3], look: [-28, F + 1.5, -6] }, to: { pos: [-42.4, F + 1.4, -0.6], look: [WK.x + 0.5, F + 0.9, WK.z - 0.1] }, ease: ease.out, drift: 0.9 })                       // S12-S13 fly in to the stone shaper
    .add({ t0: T0(14), from: { pos: [-46, 40, 44], look: [-10, 37, -10] }, to: { pos: [28, 38, 36], look: [6, 36, -10] }, push: 0.08, drift: 0.3 })                                                                // S14 stacking
    .add({ t0: T0(15), from: { pos: [-32, F + 13, 15], look: [-20, F, -5] }, to: { pos: [14, F + 9, 11], look: [12, F, -6] }, drift: 0.3 })                                                                          // S15 kivas
    .add({ t0: T0(16), from: { pos: [g.x + 7, g.y + 0.8, g.z + 9], look: [g.x, g.y - 1.1, g.z] }, to: { pos: [g.x + 2.4, g.y + 0.2, g.z + 5.0], look: [g.x, g.y - 1.0, g.z] }, push: 0.03, drift: 1.0 })            // S16 Gus gag
    .add({ t0: T0(17), from: { pos: [76, 62, 20], look: [58, 52, 0] }, to: { pos: [62, 33, 13], look: [52, 34, 0] }, drift: 0.6 })                                                                                 // S17 trail
    .add({ t0: T0(18), from: { pos: [56, 46, 62], look: [6, 39, -10] }, to: { pos: [-30, 42, 56], look: [-6, 38, -10] }, push: 0.1, drift: 0.3 })                                                                   // S18 living village
    .add({ t0: T0(19), from: { pos: [-95, 32, 150], look: [0, 44, -10] }, to: { pos: [-26, 44, 50], look: [0, 41, -10] }, ease: ease.inOut, push: 0.05, drift: 0.35 })                                               // S19 golden hero
    .add({ t0: T0(20), from: { pos: [tt.x + 12, tt.y + 5, tt.z + 16], look: [tt.x, tt.y - 1.5, tt.z] }, to: { pos: [tt.x + 3.5, tt.y + 2.2, tt.z + 7], look: [tt.x, tt.y - 1.2, tt.z] }, push: 0.02, drift: 0.9 }); // S20 Gus on the tower

  dir.punch([at(/^hundred/), T0(2), T0(3), T0(4), at(/^brim/i), at(/^radiator/i), T0(10), at(/^150/), at(/^23/), T0(17), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.2, T0(6) + 0.8, T0(7) + 1.4, T0(11) + 2.4, at(/^150/) ?? T0(14) + 3, at(/^23/) ?? T0(15) + 1.6, T0(16) + 1.9, T0(19) + 0.6, T0(20) + 1.1].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tFly + 1.6, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(13) + 0.5, type: 'thud' }, { t: T0(15) + 1.0, type: 'thud' });

  // framing check: does anything block the camera at the start/end of each shot?
  rooms.forEach(m => { m.g.position.copy(m.final); m.g.visible = true; }); scene.updateMatrixWorld(true);
  const occ = [...rock.meshes]; rooms.forEach(m => m.g.traverse(o => o.isMesh && occ.push(o)));
  dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 1.0)) console.error(`cliff-palace: shot ${i} at t0=${s.t0.toFixed(1)} blocked ${e.pos}`); });
  rooms.forEach(m => (m.g.visible = false));
  console.error(`cliff-palace: ${NR} room storeys in ${cells.length} stacks, ${kivas.length} kivas, ${rock.meshes.length} rock boxes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

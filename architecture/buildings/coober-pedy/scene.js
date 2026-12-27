// Coober Pedy dugouts — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: a cutaway diorama. Ground surface y = 0; the cut face is the plane z = 0 (camera side is +z).
// A flat-topped hill (mesa) rises from x = CLIFF to X1, HT high. The dugout rooms are carved into an FD deep
// face layer (z in [-FD, 0]) so every room opens toward the camera like a dollhouse; an old opal mine shaft and
// drive sit under the plain west of the cliff. The opal fields (mullock heaps) spread west; more dugout hills east.
import { instBoxes, instGeo, withFollow, hudPlace, liveLabel, HUD_D, tinShack, blowerTruck, warnSign, tunneller, digger, thermometer, dustCloud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R = rng(1915);

  // ---------------- constants ----------------
  const FD = 8, HT = 11, CLIFF = -20, X0 = -110, X1 = 80, YB = -22, RH = 3.2;
  const BB = [HT, 7.6, 4.8, 0, -4, -9, -14, -18, YB];                    // rock band breaks (descending)
  const BANDC = [0xf2dfc4, 0xd99a74, 0xf6ecdf, 0xc27f55, 0xe8c4a0, 0xcf946c, 0xf1e0c8, 0xc98d66];
  const bandOf = y => { for (let i = 0; i < BB.length - 1; i++) if (y <= BB[i] + 1e-6 && y > BB[i + 1] - 1e-6) return i; return BB.length - 2; };
  const GROUND = 0xc98a5e;

  // ---------------- holes in the face layer ----------------
  const holes = [];
  const hole = (x0, x1, y0, h, kind, extra = {}) => { const o = { x0, x1, y0, y1: y0 + h, kind, ...extra }; holes.push(o); return o; };
  const door = hole(-20, -17, 0, 2.4, 'corr');
  const A = hole(-17, -7, 0, RH, 'room', { name: 'A' });
  const cAB = hole(-7, -5, 0, 2.4, 'corr');
  const B = hole(-5, 5, 0, RH, 'room', { name: 'B' });
  const cBC = hole(5, 7, 0, 2.4, 'corr');
  const C = hole(7, 17, 0, RH, 'room', { name: 'C' });
  const cCD = hole(17, 19, 0, 2.4, 'corr');
  const Dm = hole(19, 29, 0, RH, 'room', { name: 'D' });
  const cDE = hole(29, 31, 0, 2.4, 'corr');
  const E = hole(31, 43, 0, 4.6, 'room', { name: 'E' });
  const cEF = hole(43, 45, 0, 2.4, 'corr');
  const F = hole(45, 57, 0, RH, 'room', { name: 'F' });
  const cFG = hole(57, 59, 0, 2.4, 'corr');
  const G = hole(59, 70, 0, RH, 'room', { name: 'G' });
  const mshaft = hole(-52.7, -51.3, -15.1, 15.1, 'mine');
  const drive = hole(-64, -38, -17.5, 2.4, 'mine');
  const rooms = [A, B, C, Dm, E, F, G];

  // carve schedule (plugs shrink from the west edge)
  const wChurch = wordAt(/^church/i, T0(15)) ?? T0(15) + 0.6, wHotel = wordAt(/^hotel/i, T0(15)) ?? T0(15) + 1.4, wShops = wordAt(/^shops/i, T0(15)) ?? T0(15) + 2.0;
  door.carve = [T0(6) + 0.2, 0.6]; A.carve = [T0(6) + 0.7, D(6) - 0.8];
  cAB.carve = [T0(7) + 0.1, 0.5]; B.carve = [T0(7) + 0.55, D(7) - 1.2];
  cBC.carve = [T0(13) + 0.05, 0.45]; C.carve = [T0(13) + 0.45, D(13) - 0.9];
  cCD.carve = [T0(14) + 0.05, 0.4]; Dm.carve = [T0(14) + 0.4, D(14) - 0.7];
  cDE.carve = [wChurch - 0.55, 0.25]; E.carve = [wChurch - 0.3, 0.75];
  cEF.carve = [wHotel - 0.5, 0.2]; F.carve = [wHotel - 0.3, 0.75];
  cFG.carve = [wShops - 0.5, 0.2]; G.carve = [wShops - 0.3, 0.75];

  // ---------------- rock: hill block, face slices, speckles ----------------
  const rock = new THREE.Group(); scene.add(rock);
  kit.box(rock, [X1 - CLIFF, HT, 62], 0xe8c8a8, [(CLIFF + X1) / 2, 0, -FD - 31]);                       // the hill behind the face
  kit.box(rock, [X1 - CLIFF + 0.2, 0.25, 62.2], 0xc6865c, [(CLIFF + X1) / 2, HT - 0.1, -FD - 31]);       // stony crust on top
  kit.box(scene, [600, -YB, 420], GROUND, [X0 - 300, YB, 202]);                                            // west land (front)
  kit.box(scene, [600, -YB, 420], GROUND, [X1 + 300, YB, 202]);                                            // east land (front)
  kit.plane(scene, [X1 - X0, 420], 0x9c6644, [(X0 + X1) / 2, YB + 0.02, 210]);                             // pit floor in front of the cut
  const back = kit.plane(scene, [3000, 1500], GROUND, [0, 0.02, -FD - 750]);                                // the plain behind
  const ys = new Set(BB); holes.forEach(h => { ys.add(h.y0); ys.add(h.y1); });
  const yl = [...ys].filter(y => y <= HT && y >= YB).sort((a, b) => b - a);
  const sliceLists = BANDC.map(() => []);
  for (let i = 0; i < yl.length - 1; i++) {
    const ya = yl[i], yb = yl[i + 1], ym = (ya + yb) / 2;
    const xs = ym > 0 ? CLIFF : X0;
    const act = holes.filter(h => h.y0 <= yb + 1e-6 && h.y1 >= ya - 1e-6).sort((a, b) => a.x0 - b.x0);
    let x = xs;
    const push = (a, b) => b - a > 0.01 && sliceLists[bandOf(ym)].push({ p: [(a + b) / 2, ym, -FD / 2], s: [b - a, ya - yb, FD] });
    for (const h of act) { if (h.x0 > x) push(x, h.x0); x = Math.max(x, h.x1); }
    push(x, X1);
  }
  const faceMeshes = sliceLists.map((l, k) => instBoxes(rock, kit.mat(BANDC[k]), l, true));
  const inHole = (x, y, m = 0.4) => holes.some(h => x > h.x0 - m && x < h.x1 + m && y > h.y0 - m && y < h.y1 + m);
  const sp1 = [], sp2 = [];
  for (let n = 0; n < 2800; n++) {
    const x = X0 + 1 + R() * (X1 - X0 - 2), y = HT - 0.4 - R() * (HT - YB - 1), s = 0.25 + R() * 0.8;
    if (y > 0 && x < CLIFF + 0.5) continue;
    if (inHole(x, y, s)) continue;
    (R() < 0.5 ? sp1 : sp2).push({ p: [x, y, 0.02], s: [s * (1 + R() * 1.5), s * 0.45, 0.08] });
  }
  instBoxes(rock, kit.mat(0xa8663f), sp1, false); instBoxes(rock, kit.mat(0xfffaf2), sp2, false);
  // bands + speckles on the hill's west cliff (x = CLIFF) and its back (z = -FD - 62)
  const cliffB = [], cliffS = [];
  for (let i = 0; i < 3; i++) { const ya = BB[i], yb = BB[i + 1]; cliffB.push({ k: i, p: [CLIFF - 0.04, (ya + yb) / 2, -FD - 31], s: [0.08, ya - yb, 62] }); }
  cliffB.forEach(b => instBoxes(rock, kit.mat(BANDC[b.k]), [b], false));
  for (let n = 0; n < 500; n++) { const y = 0.3 + R() * (HT - 0.8), z = -FD - 0.5 - R() * 61, s2 = 0.25 + R() * 0.7; cliffS.push({ p: [CLIFF - 0.1, y, z], s: [0.06, s2 * 0.45, s2 * (1 + R() * 1.5)] }); }
  instBoxes(rock, kit.mat(0xa8663f), cliffS.filter((_, i) => i % 2), false); instBoxes(rock, kit.mat(0xfffaf2), cliffS.filter((_, i) => !(i % 2)), false);
  // gibber stones on the plain and hilltop
  const gib = []; for (let n = 0; n < 700; n++) { const x = -330 + R() * 650, z = -8.5 - R() * 120; if (x > CLIFF && x < X1 && z > -70) { gib.push({ p: [x, HT + 0.08, z], s: [0.4 + R() * 0.5, 0.18, 0.35 + R() * 0.4], ry: R() * 3 }); continue; } gib.push({ p: [x, 0.08, z], s: [0.4 + R() * 0.5, 0.18, 0.35 + R() * 0.4], ry: R() * 3 }); }
  for (let n = 0; n < 400; n++) { const x = -400 + R() * 290, z = R() * 160; gib.push({ p: [x, 0.08, z], s: [0.4 + R() * 0.5, 0.18, 0.35 + R() * 0.4], ry: R() * 3 }); }
  instBoxes(scene, kit.mat(0x7a3f26), gib, false);

  // ---------------- room interiors + plugs ----------------
  const interior = new THREE.Group(); scene.add(interior);
  holes.forEach(h => {
    const w = h.x1 - h.x0, hh = h.y1 - h.y0, cx = (h.x0 + h.x1) / 2;
    const col = h.kind === 'mine' ? 0xb98d6c : 0xe9cfb2;
    h.back = kit.box(interior, [w, hh, 0.2], col, [cx, h.y0, -FD + 0.1]);
    h.floor = kit.box(interior, [w, 0.12, FD], h.kind === 'mine' ? 0x9c7456 : 0xd8b48e, [cx, h.y0, -FD / 2]);
    if (h.carve) {
      const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0.5, 0.5, 0);
      h.plug = new THREE.Mesh(g, kit.mat(BANDC[bandOf((h.y0 + h.y1) / 2)])); h.plug.castShadow = h.plug.receiveShadow = true;
      h.plug.position.set(h.x0, h.y0, -FD / 2); h.plug.scale.set(w, hh, FD + 0.04); rock.add(h.plug);
    }
  });
  // warm lamps + point lights in each room, cool lamps in the old mine
  rooms.forEach((h, n) => {
    const cx = (h.x0 + h.x1) / 2;
    h.lampM = kit.box(interior, [0.5, 0.5, 0.3], 0xffd48a, [cx - 2, h.y1 - 1.3, -FD + 0.35], { emissive: 0xffb040, emissiveIntensity: 1.6 });
    kit.box(interior, [0.5, 0.5, 0.3], 0xffd48a, [cx + 2.5, h.y1 - 1.3, -FD + 0.35], { emissive: 0xffb040, emissiveIntensity: 1.6 });
    h.light = new THREE.PointLight(0xffc27a, 0, 16, 1.2); h.light.position.set(cx, h.y1 - 0.9, -2.5); scene.add(h.light);
  });
  const mineLight = new THREE.PointLight(0xa9d8ff, 40, 26, 1.2); mineLight.position.set(-52, -15.6, -2); scene.add(mineLight);
  for (let x = -62; x < -40; x += 5) kit.box(interior, [0.4, 0.4, 0.3], 0xd8f0ff, [x, -16.2, -FD + 0.35], { emissive: 0x9fd6ff, emissiveIntensity: 1.8 });

  // furniture (hidden inside the plugs until carved)
  const rug = (h, c) => kit.box(interior, [h.x1 - h.x0 - 3, 0.06, 3.5], c, [(h.x0 + h.x1) / 2, h.y0 + 0.12, -4]);
  rug(A, 0xc8553d); kit.box(interior, [3, 0.9, 1.6], 0x8a6a4a, [-12, 0.12, -4.5]); kit.box(interior, [2.6, 0.9, 1.4], 0x4f8fd6, [-15, 0.12, -6.5]);
  rug(B, 0x3f7f8f); kit.box(interior, [3.4, 0.7, 2.2], 0xf4f1ea, [2, 0.12, -6]); kit.box(interior, [3.4, 0.3, 2.0], 0x6cc3a0, [2, 0.82, -6]); kit.box(interior, [1.4, 1.8, 0.8], 0x8a6a4a, [-3, 0.12, -7.2]);
  kit.box(interior, [3.4, 0.7, 2.2], 0xf4f1ea, [13, 0.12, -6]); kit.box(interior, [3.4, 0.3, 2.0], 0xf2c14e, [13, 0.82, -6]);
  for (let r = 0; r < 4; r++) for (const s of [-1, 1]) kit.box(interior, [3.6, 0.5, 0.7], 0x8a6a4a, [37 + s * 2.6, 0.12, -1.5 - r * 1.5]);   // E: benches (hall)
  for (let k = 0; k < 3; k++) { kit.box(interior, [2.2, 0.6, 3.2], 0xf4f1ea, [47.5 + k * 3.6, 0.12, -5]); kit.box(interior, [2.2, 0.25, 2.2], P.cars[k + 1], [47.5 + k * 3.6, 0.72, -4.5]); }       // F: hotel beds
  kit.box(interior, [6, 1.1, 1.0], 0x8a6a4a, [64, 0.12, -2.5]);                                                                           // G: shop counter
  for (let k = 0; k < 3; k++) { kit.box(interior, [7, 0.15, 0.9], 0x8a6a4a, [64.5, 0.9 + k * 0.8, -7.3]); for (let q = 0; q < 8; q++) kit.box(interior, [0.4, 0.4, 0.4], P.cars[(q + k) % 7], [61.6 + q * 0.8, 1.05 + k * 0.8, -7.3]); }

  // ---------------- people ----------------
  const residents = [];
  const addRes = (h, n, from) => { for (let k = 0; k < n; k++) residents.push({ p: kit.person(interior, [0, h.y0 + 0.12, -2 - R() * 4.5]), h, from, ph: R() * 6.28, sp: 0.4 + R() * 0.5 }); };
  addRes(A, 2, T0(8)); addRes(B, 2, T0(8)); addRes(C, 1, T1(13) - 0.4); addRes(E, 5, wChurch + 0.5); addRes(F, 2, wHotel + 0.5); addRes(G, 3, wShops + 0.5);
  const miners = [0, 1, 2].map(k => digger(kit, interior, [-61 + k * 9, -17.5 + 0.12, -2.5 - k * 1.5], k * 2));
  miners.forEach((m, k) => { m.rotation.y = k % 2 ? Math.PI : 0; kit.box(m, [0.25, 0.25, 0.25], 0xd8f0ff, [0.25, 1.7, 0], { emissive: 0x9fd6ff, emissiveIntensity: 2 }); });
  const diggers = [0, 1, 2].map(k => digger(kit, scene, [0, 0.12, -1.6 - k * 2], k * 2.1));
  diggers.forEach(d => (d.rotation.y = Math.PI));
  const chips = []; for (let n = 0; n < 30; n++) { const c = kit.box(scene, [0.22, 0.22, 0.22], 0xf6e8d4, [0, 0, 0], { center: true }); c.castShadow = false; chips.push({ c, a: R(), b: R(), d: R() }); }

  // windlass + bucket over the old mine shaft
  const MX = -52;
  for (const s of [-1, 1]) kit.box(scene, [0.3, 2.4, 0.3], 0x8a6a4a, [MX + 1.5 * s, 0, -4]);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.2, 8), kit.mat(0x6b4f36)); axle.rotation.z = Math.PI / 2; axle.position.set(MX, 2.3, -4); scene.add(axle);
  const rope = kit.rod(scene, [MX, 2.3, -3.6], [MX, 1.3, -3.6], 0.05, 0xe2cf9f);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 10), kit.mat(0x8e959c)); bucket.castShadow = true; scene.add(bucket);

  // haze for the stuffy beat
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0x8b8f93, transparent: true, opacity: 0, depthWrite: false });
  [A, B].forEach(h => { const m = new THREE.Mesh(new THREE.BoxGeometry(h.x1 - h.x0 - 0.2, h.y1 - h.y0 - 0.2, FD - 0.6), hazeMat); m.position.set((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, -FD / 2); m.renderOrder = 2; interior.add(m); });

  // ---------------- air shafts + vent pipes ----------------
  const shaftMat = kit.mat(0x3a2a20, { unique: true });
  const vents = rooms.map((h, i) => {
    const x = h === E ? 37 : (h.x0 + h.x1) / 2 + (i % 2 ? 1.5 : -1.5);
    const g = new THREE.BoxGeometry(1.0, 1, 0.1); g.translate(0, 0.5, 0);
    const m = new THREE.Mesh(g, shaftMat); m.position.set(x, h.y1, 0.07); m.userData.len = HT - h.y1; rock.add(m);
    const pipe = new THREE.Group(); pipe.position.set(x, HT, -4); scene.add(pipe);
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.4, 12), kit.mat(0xf1f1ee)); pm.position.y = 1.2; pm.castShadow = true; pipe.add(pm);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12), kit.mat(0x4a4f55)); cap.position.y = 2.45; pipe.add(cap);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.3, 12), kit.mat(0xb07850)); ring.position.y = 0.1; pipe.add(ring);
    return { h, x, m, pipe, i };
  });
  const ventAt = [T0(10) + 0.3, T0(10) + 0.9, T1(13) - 0.7, T1(14) - 0.6, wChurch + 0.4, wHotel + 0.4, wShops + 0.4];
  const airN = 2 * 26;
  const air = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshBasicMaterial({ color: 0xd8f4ff }), airN);
  air.frustumCulled = false; scene.add(air); air.visible = false;
  const _o = new THREE.Object3D();

  // thermometers (S11)
  const thermoTop = thermometer(kit, scene, [9, HT, -3], 4.5);
  const thermoIn = thermometer(kit, scene, [-1.5, 0.12, -4.5], 2.6);
  thermoTop.visible = thermoIn.visible = false;

  // opal flecks in room C (S13) and the shop display
  const opals = [];
  for (let n = 0; n < 34; n++) {
    const onBack = n < 20, x = C.x0 + 0.6 + R() * (C.x1 - C.x0 - 1.2), y = 0.5 + R() * 2.4;
    const m = kit.box(interior, [0.28 + R() * 0.3, 0.12 + R() * 0.12, 0.08], 0xffffff, onBack ? [x, y, -FD + 0.22] : [x, RH - 0.06, -0.5 - R() * 6.5], { emissive: 0x66ffcc, emissiveIntensity: 1.5, unique: true, center: true });
    if (!onBack) m.rotation.x = Math.PI / 2;
    opals.push({ m, x, ph: R() * 6.28 });
  }
  const opalLight = new THREE.PointLight(0x7dffd8, 0, 10, 1.2); opalLight.position.set(12, 2, -3); scene.add(opalLight);

  // tunnelling machine (S14)
  const tm = tunneller(kit, scene); tm.position.set(14, 0.12, -3.5); tm.visible = false;
  const spray = []; for (let n = 0; n < 26; n++) { const c = kit.box(scene, [0.3, 0.3, 0.3], 0xf6e3c8, [0, 0, 0], { center: true }); c.castShadow = false; spray.push({ c, a: R(), b: R(), d: R() }); }

  // ---------------- surface: tin shack, opal fields, trucks, town ----------------
  const shack = tinShack(kit, scene, [-36, -24], 0.35);
  const roofMat = shack.roof.material;
  const fanner = kit.person(scene, [-31.5, 0, -19.5]);
  const fan = kit.box(fanner, [0.5, 0.6, 0.06], 0xf2c230, [0.35, 1.2, 0.2]);
  const heat = []; for (let n = 0; n < 7; n++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); heat.push({ m, a: R(), x: (R() - 0.5) * 5, z: (R() - 0.5) * 3 }); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })); sunDisc.position.set(-160, 120, -420); scene.add(sunDisc);

  // mullock heaps
  const HG = new THREE.Vector3(-150, 0, 40);          // Gus's heap
  const SIGN = new THREE.Vector3(-180, 0, 50);         // warning-sign corner with an open shaft
  const heapGeo = new THREE.ConeGeometry(1, 1, 7); heapGeo.translate(0, 0.5, 0);
  const holeGeo = new THREE.CylinderGeometry(1, 1, 0.06, 10);
  const heapsA = [], heapsB = [], holesL = [];
  const addHeap = (x, z, r, h) => { (R() < 0.5 ? heapsA : heapsB).push({ p: [x, 0, z], s: [r, h, r], ry: R() * 3 }); const a = R() * 6.28; holesL.push({ p: [x + Math.cos(a) * (r + 1.0), 0.04, z + Math.sin(a) * (r + 1.0)], s: [0.55, 1, 0.55] }); };
  for (let n = 0; n < 520; n++) {
    const x = -400 + R() * 285, z = -220 + R() * 330;
    if (Math.abs(z - 20) < 4.5 && x < -160) continue;         // truck lane (hook)
    if (Math.abs(z - 28) < 2.2 && x < -160) continue;         // camera lane (hook)
    if (Math.abs(z - 80) < 5) continue;                       // road
    if (Math.hypot(x - HG.x, z - HG.z) < 11 || Math.hypot(x - SIGN.x, z - SIGN.z) < 11) continue;
    if (z > 88 && x > -330 && x < -200) continue;             // town
    let r = 1.6 + R() * 2.8; if (x < -160 && Math.abs(z - 28) < 7) r = Math.min(r, Math.abs(z - 28) - 0.9);
    addHeap(x, z, r, Math.min(1.4 + R() * 2.6, r * 1.2));
  }
  for (let n = 0; n < 90; n++) addHeap(-100 + R() * 170, -85 - R() * 140, 1.6 + R() * 2.6, 1.4 + R() * 2.2);
  instGeo(scene, heapGeo, kit.mat(0xeee4d2), heapsA); instGeo(scene, heapGeo, kit.mat(0xdccbb0), heapsB);
  instGeo(scene, holeGeo, kit.mat(0x1e1712), holesL, false);
  const gusHeap = new THREE.Mesh(heapGeo, kit.mat(0xeee4d2)); gusHeap.scale.set(3.4, 2.8, 3.4); gusHeap.position.copy(HG); gusHeap.castShadow = gusHeap.receiveShadow = true; scene.add(gusHeap);
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 12), kit.mat(0xd8342a, { metalness: 0.4, roughness: 0.3 })); capM.position.set(HG.x + 0.5, 2.36, HG.z + 1.15); capM.rotation.x = -0.6; scene.add(capM);
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(HG.x + 0.5, 2.7, HG.z + 1.3); scene.add(glint);
  // warning signs around an open shaft
  const shaftHole = new THREE.Mesh(holeGeo, kit.mat(0x120d0a)); shaftHole.scale.set(1.0, 1, 1.0); shaftHole.position.set(SIGN.x + 2, 0.05, SIGN.z); scene.add(shaftHole);
  const sHeap = new THREE.Mesh(heapGeo, kit.mat(0xdccbb0)); sHeap.scale.set(2.6, 2.2, 2.6); sHeap.position.set(SIGN.x + 6.5, 0, SIGN.z - 3); scene.add(sHeap);
  const signs = [[-5, 3.5, 0.2], [0.5, 4.5, -0.2], [5, 1.8, -0.5], [-2, -3, 0.1], [9, 5, -0.4]].map(([dx, dz, r]) => warnSign(kit, scene, [SIGN.x + dx, SIGN.z + dz], r));
  const walker = kit.person(scene, [0, 0, 0]);
  const fieldMiners = []; for (let n = 0; n < 10; n++) fieldMiners.push(digger(kit, scene, [-280 + R() * 130, 0, -40 + R() * 50], R() * 6));
  // blower trucks + dust plumes
  const trucks = [0, 1, 2].map(() => blowerTruck(kit, scene));
  trucks[1].position.set(-238, 0, -18); trucks[1].rotation.y = 0.8;
  trucks[2].position.set(-196, 0, -52); trucks[2].rotation.y = -0.4;
  const plumeN = 30;
  const plume = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xf3e6cf, transparent: true, opacity: 0.75, roughness: 1 }), plumeN * 3);
  plume.frustumCulled = false; scene.add(plume);
  // road, cars, town
  kit.box(scene, [600, 0.06, 7], 0x6c625a, [-410, 0, 80]);
  const cars = [0, 1, 2, 3].map(k => kit.car(scene, [0, 0.05, 80 + (k % 2 ? 1.6 : -1.6)], P.cars[k], k % 2 ? Math.PI : 0));
  for (let k = 0; k < 14; k++) { const x = -320 + k * 9 + R() * 2, z = 96 + (k % 2) * 14 + R() * 3; kit.box(scene, [7, 3, 6], 0xf0e6d6, [x, 0, z]); kit.box(scene, [7.6, 0.3, 6.6], 0xa9b0b5, [x, 3, z]); kit.box(scene, [1.1, 2, 0.2], 0x5a3a28, [x + 1.5, 0, z - 3.05]); }
  const townFolk = []; for (let n = 0; n < 14; n++) townFolk.push({ p: kit.person(scene, [0, 0, 0]), x0: -330 + R() * 130, v: (R() < 0.5 ? -1 : 1) * (1 + R()), z: 88 + R() * 3 });

  // finale: more dugout hills with doors and vent pipes
  const hills = [];
  for (let n = 0; n < 34; n++) {
    const x = 100 + (n % 7) * 32 + R() * 12, z = -40 - Math.floor(n / 7) * 38 - R() * 10;
    const rb = 9 + R() * 5, rt = rb * 0.62, h = 5 + R() * 4;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 8), kit.mat(R() < 0.5 ? 0xe8c8a8 : 0xdcae8a)); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
    const front = new THREE.Group(); front.position.set(0, 0, rb + 0.3); g.add(front);
    kit.box(front, [3.2, 2.9, 1.6], 0xf4ead8, [0, 0, 0]); kit.box(front, [1.1, 2.1, 0.3], 0x5a3a28, [0, 0, 0.75]);
    const lamp = kit.box(front, [0.35, 0.35, 0.2], 0xffd48a, [1.1, 2.2, 0.85], { emissive: 0xffb040, emissiveIntensity: 1.8 });
    const pipes = []; const np = 1 + Math.floor(R() * 3);
    for (let k = 0; k < np; k++) { const pg = new THREE.Group(); pg.position.set((R() - 0.5) * rt, h, (R() - 0.5) * rt); g.add(pg); const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.2, 10), kit.mat(0xf1f1ee)); pm.position.y = 1.1; pm.castShadow = true; pg.add(pm); kit.box(pg, [1.1, 0.16, 1.1], 0x4a4f55, [0, 2.2, 0]); pipes.push(pg); }
    hills.push({ g, front, pipes, d: Math.hypot(x - 150, z + 60) });
  }
  const hillFolk = []; for (let n = 0; n < 24; n++) { const hl = hills[n % hills.length]; hillFolk.push({ p: kit.person(scene, [0, 0, 0]), hl, ph: R() * 6.28 }); }

  // Gus
  const gus = kit.pigeon(scene, 0.5); gus.visible = false;
  // dust motes in front of the camera (every shot)
  const dust = dustCloud(scene, 200, 7);

  // ---------------- HUD overlays (camera-locked; above/below the caption band) ----------------
  const hud = [];
  const TOP = 0.62, BOTTOM = -0.64;
  const fit = (s, maxW = 9.2) => { if (s.scale.x > maxW) { s.scale.multiplyScalar(maxW / s.scale.x); s.userData.baseScale = s.scale.clone(); } return s; };
  const H = (text, h, oy, a, b, opts = {}) => { const s = fit(kit.label(scene, text, [0, 0, 0], h, opts)); s.visible = false; const e = { s, ox: opts.ox ?? 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HB = (text, h, ox, oy, a, b) => { const s = fit(kit.bubble(scene, text, [0, 0, 0], h), 8); s.visible = false; const e = { s, ox, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HL = (h, oy, a, b, maxChars = 10) => { const s = fit(liveLabel(scene, [0, 0, 0], h, { maxChars })); s.visible = false; const e = { s, ox: 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const w40 = wordAt(/^40|^forty/i) ?? 3.2, w150 = wordAt(/^150|^one/i, T0(3)) ?? T0(3) + 2;
  const wCool = wordAt(/^cool/i, T0(5)) ?? T1(5) - 0.5, wDug = wordAt(/^dugout/i, T0(6)) ?? T1(6) - 0.6, wCeil = wordAt(/^ceiling/i, T0(7)) ?? T0(7) + 4;
  const wMesh = wordAt(/^mesh/i, T0(10)) ?? T0(10) + 2.5, w23 = wordAt(/^23|^twenty/i, T0(11)) ?? T0(11) + 1.5, wAir = wordAt(/^air/i, T0(11)) ?? T0(11) + 4;
  const wOpal = wordAt(/^opal/i, T0(13)) ?? T1(13) - 0.5, w250 = wordAt(/^250|^two/i, T0(16)) ?? T0(16) + 1.2, wMull = wordAt(/^mull/i, T0(16)) ?? T1(16) - 1;
  const wBack = wordAt(/^backward/i, T0(17)) ?? T1(17) - 0.6, wBottle = wordAt(/^bottle/i, T0(18)) ?? T1(18) - 0.8, w1500 = wordAt(/^1$|^1,|^1500|^fifteen/i, T0(19)) ?? T0(19) + 3;
  const wMach = wordAt(/^tunnel/i, T0(14)) ?? T0(14) + 0.6, wSpark = wordAt(/^sparkle/i, T0(18)) ?? T0(18) + 1.2;
  H('40°C IN THE SHADE', 1.15, TOP, w40, T0(1));
  H('TIN SHACK', 1.4, TOP, T0(1) + 0.3, T0(2));
  H('!', 2.4, TOP, T0(2) + 0.05, T0(3), { color: '#ff4a2e', stroke: '#ffffff' });
  HB('So hot…', 1.9, -0.2, 0.3, T0(3) + 0.4, T0(4));
  H('< 150 mm RAIN / YEAR', 1.05, BOTTOM, w150, T0(4));
  H('COOL DOWN HERE', 1.25, TOP, wCool - 0.1, T0(6));
  H('DUGOUT', 1.6, TOP, wDug - 0.1, T0(7));
  H('SANDSTONE + SILTSTONE', 1.0, TOP, T0(7) + 0.5, T0(8));
  H('CEILING = ROCK', 1.15, BOTTOM, wCeil, T0(8));
  HB('So stuffy…', 1.9, -0.2, 0.3, T0(8) + 0.6, T0(9));
  H('AIR SHAFT', 1.4, TOP, T0(10) + 0.3, T0(11));
  H('MESH CAP', 1.15, BOTTOM, wMesh - 0.1, T0(11));
  H('23–25°C INSIDE', 1.3, TOP, w23 - 0.1, T0(12));
  H('NO AIR CON', 1.15, BOTTOM, wAir - 0.1, T0(12));
  H('+1 BEDROOM', 1.3, TOP, T0(13) + 0.4, wOpal - 0.1);
  H('OPAL!', 1.7, TOP, wOpal - 0.1, T0(14), { color: '#bffff0' });
  H('TUNNELLING MACHINE', 1.0, TOP, wMach, T0(15));
  const bldL = HL(1.4, TOP, wChurch - 0.15, T0(16), 8);
  const cntL = HL(1.15, TOP, w250 - 0.1, T0(17), 16);
  H('MULLOCK HEAPS', 1.15, BOTTOM, wMull - 0.1, T0(17));
  H('OPEN SHAFTS', 1.4, TOP, T0(17) + 0.3, T0(18), { color: '#ffd23a' });
  H('NEVER WALK BACKWARDS', 1.0, BOTTOM, wBack - 0.5, T0(18));
  HB('Mine!', 1.9, -0.25, 0.3, wSpark + 0.8, T0(19));
  H('BOTTLE CAP', 1.2, BOTTOM, wBottle, T0(19));
  H('≈ 1,500 HOMES', 1.3, TOP, w1500 - 0.1, T0(20));
  H('COOBER PEDY', 1.75, 0.68, T0(20) + 0.6, T0(21) + 0.4, { color: '#fff6e0' });
  H('South Australia', 1.0, -0.66, T0(20) + 1.1, T0(21) + 0.4, { color: '#fff6e0' });
  HB('Next?', 1.8, -0.15, 0.3, T0(21) + 0.5, 1e9);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const frontX = h => h.x0 + (h.k ?? 0) * (h.x1 - h.x0);
  let goldK = 0;
  const truckX = t => -300 + t * 9;

  // ---------------- timeline ----------------
  on(t => {
    goldK = prog(t, T0(20) - 0.3, 1.6);
    setGolden(goldK);
    hud.forEach(e => { e.s.visible = t >= e.a && t < e.b; if (e.s.visible) kit.popScale(e.s, popK(t, e.a)); });

    // carving
    holes.forEach(h => {
      if (!h.plug) return;
      const k = prog(t, h.carve[0], h.carve[1], ease.linear), w = h.x1 - h.x0;
      h.plug.visible = k < 0.999; h.plug.position.x = h.x0 + k * w; h.plug.scale.x = Math.max(0.001, (1 - k) * w); h.k = k;
    });
    rooms.forEach(h => { h.light.intensity = 32 * clamp(((h.k ?? 0) - 0.2) / 0.5) * (1 + 0.06 * Math.sin(t * 9 + h.x0)); });
    mineLight.intensity = 40 + Math.sin(t * 7) * 4;

    // residents wander once their room is open
    residents.forEach(r => {
      const h = r.h; r.p.visible = (h.k ?? 0) > 0.95 && t >= r.from;
      if (!r.p.visible) return;
      const half = (h.x1 - h.x0) / 2 - 0.9;
      r.p.position.x = (h.x0 + h.x1) / 2 + Math.sin(t * r.sp + r.ph) * half;
      r.p.position.y = h.y0 + 0.12 + Math.abs(Math.sin(t * 7 + r.ph)) * (t < T0(10) && (h === A || h === B) ? 0.25 : 0.08);
    });
    // miners in the old drive + bucket in the shaft
    miners.forEach((m, k) => { m.userData.swing(t); m.position.x = -61 + k * 9 + Math.sin(t * 0.6 + k) * 1.5; });
    const by = lerp(-14.6, 0.6, (Math.sin(t * 0.9) + 1) / 2);
    bucket.position.set(MX, by, -3.6); bucket.rotation.y = t;
    rope.position.set(MX, 2.3, -3.6); rope.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI); rope.scale.y = Math.max(0.01, 2.3 - by - 0.3); axle.rotation.x = by;

    // diggers at the carving front (S6 door/A, S7 B)
    const front = t < T0(7) ? (t < A.carve[0] ? door : A) : B;
    const dOn = t >= T0(6) && t < T0(8);
    diggers.forEach((d, n) => { d.visible = dOn; if (!dOn) return; const fx = frontX(front); d.position.x = Math.max(front.x0 - 2 - n, fx - 0.9 - n * 0.6); d.userData.swing(t); });
    chips.forEach(({ c, a, b, d }) => {
      c.visible = dOn; if (!dOn) return;
      const fx = frontX(front), u = (t * 1.7 + a) % 1;
      c.position.set(fx - u * (1.5 + b * 2.5), 1.0 + b * 1.8 + u * 2.4 - u * u * 4.4, -0.8 - d * 6); c.position.y = Math.max(0.2, c.position.y);
      c.rotation.set(t * 5 + a * 9, t * 4 + b, 0);
    });

    // haze: builds in S8, clears as air flows (S10)
    hazeMat.opacity = 0.6 * prog(t, T0(8) + 0.1, 1.6) * (1 - prog(t, T0(10) + 1.2, 2.0));
    hazeMat.visible = hazeMat.opacity > 0.01;

    // vents: shaft bores up from the room, then the pipe pops out on top
    vents.forEach((v, i) => {
      const t0 = ventAt[i] - (i < 2 ? 0 : 0.6), k = prog(t, t0, i < 2 ? 1.3 : 0.6, ease.out);
      v.m.scale.y = Math.max(0.001, v.m.userData.len * k); v.m.visible = k > 0.001;
      const pk = popK(t, t0 + (i < 2 ? 1.2 : 0.5), 0.5); v.pipe.visible = pk > 0.001; v.pipe.scale.setScalar(Math.max(0.001, pk));
    });
    air.visible = t >= T0(10) + 1.4 && t < T0(12);
    if (air.visible) {
      let n = 0;
      vents.slice(0, 2).forEach((v, s) => {
        const L1 = HT + 2.4 - 1.5, L2 = Math.abs(v.x + 21);
        for (let q = 0; q < 26; q++, n++) {
          const d = ((q / 26) * (L1 + L2) + (t - T0(10)) * 7) % (L1 + L2);
          const y = d < L1 ? HT + 2.4 - d : 1.5, x = d < L1 ? v.x : v.x - (d - L1);
          _o.position.set(x + Math.sin(q * 2.3 + t * 3) * 0.25, y + (d < L1 ? 0 : Math.sin(q + t * 4) * 0.3), d < L1 && y > HT ? -4 : 0.3);
          _o.rotation.set(t * 2 + q, q, 0); _o.updateMatrix(); air.setMatrixAt(n, _o.matrix);
        }
      });
      air.instanceMatrix.needsUpdate = true;
    }

    // thermometers (S11): the surface one swings day/night, the dugout one holds steady
    const thOn = t >= T0(11) && t < T0(12);
    thermoTop.visible = thermoIn.visible = thOn;
    thermoTop.userData.set(0.5 + 0.45 * Math.sin((t - T0(11)) * 3.2));
    thermoIn.userData.set(0.55 + Math.sin(t * 3) * 0.01);

    // opal (S13) and the tunnelling machine (S14)
    opals.forEach(o => { const vis = o.x < frontX(C) + 0.3 || (C.k ?? 0) > 0.99; o.m.visible = vis; o.m.material.emissive.setHSL(((t * 0.35 + o.ph) % 1), 0.9, 0.55); o.m.material.emissiveIntensity = 1.2 + Math.sin(t * 9 + o.ph * 3) * 0.8; });
    opalLight.intensity = t >= wOpal - 0.3 ? 14 + Math.sin(t * 8) * 5 : 0;
    const tmOn = t >= T0(14) - 0.2 && t < T0(15) + 0.3;
    tm.visible = tmOn;
    if (tmOn) { tm.position.x = Math.max(13, frontX(Dm) - 5.0); tm.position.y = 0.12 + Math.abs(Math.sin(t * 20)) * 0.04; tm.userData.run(t); }
    spray.forEach(({ c, a, b, d }) => {
      c.visible = tmOn && t >= T0(14) + 0.3; if (!c.visible) return;
      const fx = frontX(Dm), u = (t * 2.2 + a) % 1;
      c.position.set(fx - u * (2 + b * 3), 1.6 + b * 1.4 + u * 1.6 - u * u * 3.2, -1 - d * 5.5); c.position.y = Math.max(0.2, c.position.y); c.rotation.set(t * 6 + a, t * 5, b);
      c.scale.setScalar(0.6 + u * 1.2);
    });
    bldL.s.userData.set(t < wHotel - 0.15 ? 'CHURCH' : t < wShops - 0.15 ? 'HOTEL' : 'SHOPS');
    cntL.s.userData.set(`${Math.round(250 * prog(t, w250 - 0.1, 1.6, ease.out))},000+ SHAFTS`);

    // the tin shack (S1-S3): drops together, then cooks
    const shOn = t >= T0(1) && t < T0(6);
    shack.g.visible = shOn; fanner.visible = shOn && t >= T0(3);
    shack.parts.forEach(({ m, home }, n) => { const k = prog(t, T0(1) + 0.1 + n * 0.08, 0.45, ease.out); m.position.set(home.x, home.y + (1 - k) * 14, home.z); m.visible = k > 0.001; });
    const hot = prog(t, T0(3) + 0.2, 2.5);
    roofMat.emissive.setRGB(0.9 * hot, 0.18 * hot, 0.05 * hot); roofMat.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 6);
    fan.rotation.z = Math.sin(t * 16) * 0.7;
    heat.forEach(h => {
      h.m.visible = shOn && t >= T0(2);
      const u = (t * 0.6 + h.a) % 1;
      h.m.position.set(-36 + h.x + Math.sin(t * 3 + h.a * 9) * 0.4, 3.2 + u * 5, -24 + h.z); h.m.rotation.y = t * 0.8 + h.a * 6; h.m.scale.set(1 + Math.sin(t * 5 + h.a * 7) * 0.3, 1 + u, 1);
      h.m.material.opacity = 0.32 * Math.sin(u * Math.PI) * (0.4 + hot);
    });

    // surface life
    trucks[0].position.set(truckX(t), 0, 20); trucks[0].rotation.y = 0; trucks[0].userData.spin(-t * 5);
    let n = 0; const _p = new THREE.Vector3();
    trucks.forEach((tr, j) => {
      for (let q = 0; q < plumeN; q++, n++) {
        const u = (t * 0.45 + q / plumeN + j * 0.13) % 1;
        _p.copy(tr.userData.top).applyAxisAngle(new THREE.Vector3(0, 1, 0), tr.rotation.y).add(tr.position);
        _o.position.set(_p.x + u * 6 + Math.sin(q * 3.1 + t) * u * 1.5, _p.y + u * 9, _p.z + Math.cos(q * 2.3) * u * 2.5);
        _o.rotation.set(q + t, q * 2, 0); _o.scale.setScalar(0.4 + u * 2.4); _o.updateMatrix(); plume.setMatrixAt(n, _o.matrix);
      }
    });
    plume.instanceMatrix.needsUpdate = true;
    fieldMiners.forEach(m => m.userData.swing(t));
    cars.forEach((c, k) => { const v = (k % 2 ? -1 : 1) * (11 + k * 2); c.position.x = -560 + (((k * 120 + v * t) % 440) + 440) % 440; });
    townFolk.forEach((f, k) => { const x = -330 + (((f.x0 + 330 + f.v * t) % 130) + 130) % 130; f.p.position.set(x, Math.abs(Math.sin(t * 8 + k)) * 0.1, f.z); });

    // warning signs + backwards walker (S17)
    signs.forEach((s, k) => { const pk = t < T0(17) ? 1 : popK(t, T0(17) + 0.2 + k * 0.25, 0.4); s.scale.setScalar(Math.max(0.001, pk)); s.rotation.z = t >= T0(17) ? Math.sin(t * 5 + k) * 0.05 : 0; });
    const wk = prog(t, T0(17) + 0.3, D(17) - 1.4, ease.linear);
    walker.visible = t >= T0(16) && t < T0(18);
    walker.position.set(lerp(SIGN.x + 2.5, SIGN.x + 2.2, wk), Math.abs(Math.sin(t * 6)) * 0.08, lerp(SIGN.z + 8, SIGN.z + 1.6, wk));
    walker.rotation.z = wk > 0.97 ? Math.sin(t * 14) * 0.12 : 0;

    // finale hills: doors + vents pop in from the middle outward (S19)
    hills.forEach(h => {
      const a = T0(19) + 0.2 + h.d / 140 * (D(19) - 1.6);
      const fk = popK(t, a, 0.45); h.front.visible = fk > 0.001; h.front.scale.setScalar(Math.max(0.001, fk));
      h.pipes.forEach((p, k) => { const pk = popK(t, a + 0.15 + k * 0.12, 0.4); p.visible = pk > 0.001; p.scale.setScalar(Math.max(0.001, pk)); });
    });
    hillFolk.forEach((f, k) => { const g = f.hl.g.position, r = 14 + (k % 3) * 2, a = f.ph + t * 0.15 * (k % 2 ? 1 : -1); f.p.visible = t >= T0(19); f.p.position.set(g.x + Math.sin(a) * r, Math.abs(Math.sin(t * 7 + k)) * 0.1, g.z + Math.cos(a) * r); });

    // Gus: gag on the mullock heap (S18) and on a vent pipe for the outro
    let gOn = false;
    glint.visible = t < T0(19); glint.rotation.set(t * 3, t * 4, 0); glint.scale.setScalar(0.5 + Math.max(0, Math.sin(t * 6)) * 0.9);
    if (t >= T0(18) && t < T0(19)) {
      gOn = true; const k = prog(t, T0(18), 1.3, ease.out);
      const land = new THREE.Vector3(HG.x - 0.4, 2.55, HG.z + 0.6);
      gus.scale.setScalar(0.5); gus.position.set(lerp(HG.x - 14, land.x, k), lerp(land.y + 9, land.y, k), lerp(HG.z + 6, land.z, k));
      gus.userData.flap(t, k < 0.97);
      const guard = t >= wSpark + 0.7;
      gus.rotation.set(0, guard ? -0.6 + Math.sin(t * 5) * 0.6 : -0.5, 0);
      if (guard) { gus.scale.setScalar(0.5 * (1.12 + Math.sin(t * 10) * 0.06)); gus.position.y += Math.abs(Math.sin(t * 6)) * 0.15; }
    } else if (t >= T0(20) + 0.4) {
      gOn = true; const pv = vents[1].pipe.position, k = prog(t, T0(20) + 0.4, 1.6, ease.out);
      gus.scale.setScalar(0.6); gus.position.set(pv.x + lerp(-16, 0, k), pv.y + 2.55 + lerp(10, 0, k), pv.z + lerp(10, 0, k));
      gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.25 * (k > 0.97), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const _fwd = new THREE.Vector3(), _c = new THREE.Vector3();
  const post = (t, cam) => {
    hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy, e.D));
    cam.getWorldDirection(_fwd);
    _c.copy(cam.position).addScaledVector(_fwd, 7);
    dust.userData.update(t, _c, 12, 0.5);
    // keep sun shadows centred on what the camera sees
    const f = cam.position.clone().addScaledVector(_fwd, 40);
    sun.target.position.set(f.x, 0, f.z); sun.target.updateMatrixWorld();
    sun.position.set(f.x + 120 + 120 * goldK, 200 - 140 * goldK, f.z + 140);
  };
  const dir = withFollow(new Director(camera, { push: 0.16, drift: 0.35 }), post);
  // S0 hook: run alongside the blower truck through the opal field, low and fast
  dir.follow(0, (t, u) => { const x = truckX(t), cx = -268 - 11 * t; return { pos: [cx, 2.2 + Math.sin(t * 3) * 0.25, 28], look: [x + 3, 3.4, 18] }; });
  // S1 shack drops together
  dir.add({ t0: T0(1), orbit: { center: [-36, 1.5, -24], radius: 14, radius2: 8.5, height: 6, height2: 3.2, a0: -1.3, a1: 0.9, lookY: 1 }, push: 0, drift: 0 })
  // S2-S3 push in on the cooking shack
    .add({ t0: T0(3), orbit: { center: [-36, 1.2, -24], radius: 11.5, radius2: 9, height: 2.8, height2: 1.6, a0: -0.25, a1: 1.95, lookY: 0.8 }, ease: ease.linear, push: 0, drift: 0 })
  // S4-S5 swing to the old mine and sink down the shaft to the cool drive
    .add({ t0: T0(4), from: { pos: [-80, 10, 24], look: [-54, 0, -4] }, to: { pos: [-40, -13, 15], look: [-52, -16, -4] }, ease: ease.inOut, push: 0, drift: 0.15 })
  // S6 dig into the hillside
    .add({ t0: T0(6), from: { pos: [-40, 3.2, 13], look: [-20, 1.8, -4] }, to: { pos: [-9, 2.4, 8], look: [-10, 1.6, -4] }, push: 0.05, drift: 0.15 })
  // S7 close on the fresh wall, then tilt up to the rock ceiling
    .add({ t0: T0(7), from: { pos: [-11, 1.6, 5], look: [-2, 1.5, -5] }, to: { pos: [9, 5, 7.5], look: [2, 4.5, -4] }, push: 0, drift: 0.2 })
  // S8 slide along the stuffy rooms
    .add({ t0: T0(8), from: { pos: [-26, 2.0, 7], look: [-13, 1.6, -4] }, to: { pos: [2, 2.4, 6.5], look: [1, 1.6, -4] }, push: 0, drift: 0.15 })
  // S9-S10 from the hilltop down along the new air shafts
    .add({ t0: T0(9), from: { pos: [12, 15, 13], look: [-4, 8, -4] }, to: { pos: [-16, 5, 14], look: [-6, 4.5, -4] }, ease: ease.inOut, push: 0, drift: 0.25 })
  // S11 two thermometers
    .add({ t0: T0(11), from: { pos: [26, 10, 21], look: [4, 8.5, -3] }, to: { pos: [-14, 8, 17], look: [3, 8, -3] }, push: 0.05, drift: 0.1 });
  // S12-S13 dive through the rooms, then watch the new bedroom open up
  dir.follow(T0(12), t => {
    const k = prog(t, T0(12), T0(13) + 0.5 - T0(12), ease.inOut), b = prog(t, T0(13) + 0.3, 1.6, ease.inOut);
    const x = lerp(-27, 3.5, k);
    const fx = frontX(C);
    const p = [lerp(x, 3 + (t - T0(13)) * 1.6, b), lerp(1.7, 2.3, b), lerp(-2.5, 5.5 - (t - T0(13)) * 0.3, b)];
    const l = [lerp(x + 9, fx - 1, b), lerp(1.5, 1.5, b), lerp(-3, -4, b)];
    return { pos: p, look: l };
  });
  // S14 tunnelling machine
  dir.add({ t0: T0(14), from: { pos: [12, 3.4, 9], look: [20, 1.4, -4] }, to: { pos: [31, 2.2, 6], look: [26, 1.4, -4] }, push: 0, drift: 0.2 })
  // S15 church, hotel, shops open up in a row
    .add({ t0: T0(15), from: { pos: [30, 4.5, 17], look: [37, 2.5, -4] }, to: { pos: [62, 4.0, 17], look: [64, 2, -4] }, ease: ease.linear, push: 0, drift: 0.05 })
  // S16 over the opal fields
    .add({ t0: T0(16), orbit: { center: [-215, 0, 0], radius: 52, radius2: 28, height: 30, height2: 9, a0: 0.1, a1: 1.7, lookY: 0 }, push: 0 })
  // S17 warning signs, someone stepping backwards
    .add({ t0: T0(17), from: { pos: [-162, 3.2, 70], look: [-178, 1.5, 52] }, to: { pos: [-175, 1.9, 58], look: [-178.5, 1.2, 50.5] }, push: 0, drift: 0.5 })
  // S18 Gus guards the sparkle
    .add({ t0: T0(18), orbit: { center: [HG.x - 0.3, 2.6, HG.z + 0.6], radius: 10, radius2: 4.8, height: 3.2, height2: 0.9, a0: -0.2, a1: 1.5, lookY: 0.1 }, ease: ease.linear, push: 0, drift: 0 })
  // S19 the whole town digs in
    .add({ t0: T0(19), orbit: { center: [165, 0, -100], radius: 140, radius2: 65, height: 55, height2: 18, a0: 0.95, a1: -0.75, lookY: 0 }, push: 0 })
  // S20-S21 golden hour: wide on the cutaway, then up to Gus on a vent pipe
    .add({ t0: T0(20), from: { pos: [-14, 18, 62], look: [22, 4, -4] }, to: { pos: [vents[1].x + 6, HT + 5.5, 4], look: [vents[1].x, HT + 2.8, -4] }, ease: ease.inOut, push: 0, drift: 0.25 });

  // blocking check on the fixed shots
  const occ = [...faceMeshes, back];
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); if (!kit.isClear(occ, p, l, 2)) console.error(`coober-pedy: shot ${i} blocked at u=${u}`); } });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // punch-zooms on punchlines and numbers
  dir.punch([0.25, w40, T0(2), w150, T0(4), wDug, wCeil, T0(9), w23, wOpal, wMach, w250, wBack, wBottle, w1500, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.6, type: 'thud' }, { t: T0(1) + 1.2, type: 'thud' }, { t: wOpal, type: 'ding' }, { t: T0(10) + 1.5, type: 'ding' }, { t: wBottle, type: 'ding' }, { t: wChurch, type: 'thud' }, { t: wHotel, type: 'thud' }, { t: wShops, type: 'thud' });

  console.error(`coober-pedy: ${holes.length} holes, ${heapsA.length + heapsB.length} heaps, ${hills.length} hills, ${residents.length} residents`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

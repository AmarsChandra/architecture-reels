// Setenil de las Bodegas — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { TOP, ZB, ZF, OX, BAND_Z, buildCliff, facade, openHouse, olive, withFollow, skyTex, dustCloud } from './lib.js';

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
  const r = rng(2026);
  const loop = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);

  // ---------------- world ----------------
  const cliff = buildCliff(kit, scene, r);
  const groupsR = [cliff.R];                                    // hidden in the section shots (x > 0 half)
  const mkG = (isR = false) => { const g = new THREE.Group(); scene.add(g); if (isR) groupsR.push(g); return g; };
  const NL = mkG(), NR = mkG(true);                               // north bank props, split at x = 0
  const side = x => (x < 0 ? NL : NR);
  kit.plane(scene, [840, 30], 0xcbb894, [0, 0, -1]);              // north bank + street level
  kit.plane(scene, [840, 10], 0xb3aa98, [0, 0.02, -1]);           // paved street under the rock
  kit.plane(scene, [840, 170], 0xbfa57c, [0, -0.02, -100]);       // ground under the rock mass (seen only in the cutaways)
  kit.plane(scene, [840, 24], 0x5b6f62, [0, -1.6, 24]);           // river bed
  const water = kit.water(scene, [840, 20], [0, -0.8, 24]);
  for (const [x0, x1, g] of [[-420, 0, NL], [0, 420, NR]]) {
    kit.box(g, [x1 - x0, 2.6, 0.7], 0xc9b89a, [(x0 + x1) / 2, -1.6, 13.9]);               // river wall + parapet (top y = 1.0)
    kit.box(g, [x1 - x0, 0.14, 0.9], 0xe6dccb, [(x0 + x1) / 2, 0.9, 13.9]);
  }
  kit.box(scene, [840, 1.9, 0.8], 0xc9b89a, [0, -1.6, 34.2]);
  kit.plane(scene, [840, 40], 0xbfae84, [0, 0.3, 54]);            // south bank
  kit.plane(scene, [840, 5], 0x8e8a82, [0, 0.33, 41]);            // south road
  // south cliff + its top
  kit.box(scene, [840, 22, 200], 0xc9ae80, [0, 0, 172]);
  for (let x = -300; x < 300; x += 3 + r() * 6) { const h = 4 + r() * 14; kit.box(scene, [0.8 + r() * 1.5, h, 0.3], [0x7a6248, 0x8f7556][r() < 0.5 ? 0 : 1], [x, r() < 0.5 ? 22 - h : r() * 4, 71.9]); }
  for (const y of [5, 11, 17]) kit.box(scene, [840, 0.4, 0.3], 0x9c8160, [0, y + r(), 71.95]);
  kit.plane(scene, [840, 200], 0xb9a777, [0, 22.02, 172]);
  kit.plane(scene, [840, 180], 0xb9a777, [0, TOP + 0.02, -80]);   // north clifftop
  // stone bridge
  const bridge = new THREE.Group(); scene.add(bridge);
  kit.box(bridge, [4.4, 0.6, 26], 0xcdbb98, [-40, 1.0, 24]);
  for (const z of [18, 24, 30]) kit.box(bridge, [3.6, 3.2, 1.6], 0xbca988, [-40, -1.6, z]);
  for (const s of [-1, 1]) kit.box(bridge, [0.35, 0.9, 26], 0xe0d3bc, [-40 + s * 2.05, 1.6, 24]);

  // white houses on both clifftops (terracotta roofs)
  const roofM = kit.mat(0xb8613a), whiteM = kit.mat(0xf3efe6);
  const topHouse = (g, x, y, z, w, d, h) => { kit.box(g, [w, h, d], 0, [x, y, z], { material: whiteM }); const rf = kit.box(g, [w + 0.4, 0.7, d + 0.4], 0, [x, y + h, z], { material: roofM }); rf.castShadow = false; kit.box(g, [0.8, 1.2, 0.1], 0x3b2a20, [x, y + 0.8, z + d / 2 + 0.03]); };
  const topL = mkG(), topR = mkG(true);
  for (let n = 0; n < 70; n++) { const x = -120 + r() * 240, z = -8 - r() * 60; if (Math.hypot(x - 22, z + 26) < 9) continue; topHouse(x < 0 ? topL : topR, x, TOP, z, 4 + r() * 4, 4 + r() * 3, 3 + r() * 3.5); }
  for (let n = 0; n < 80; n++) topHouse(scene, -160 + r() * 320, 22, 76 + r() * 50, 4 + r() * 4, 4 + r() * 3, 3 + r() * 3);
  // fortress keep on the clifftop
  const tower = mkG(true);
  kit.box(tower, [7, 15, 7], 0xbfa57c, [22, TOP, -26]);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { kit.box(tower, [1.1, 1.2, 0.8], 0xbfa57c, [22 - 2.6 + k * 1.75, TOP + 15, -26 + s * 3.1]); kit.box(tower, [0.8, 1.2, 1.1], 0xbfa57c, [22 + s * 3.1, TOP + 15, -26 - 2.6 + k * 1.75]); }
  kit.box(tower, [0.6, 1.4, 0.1], 0x2e241c, [22, TOP + 9, -22.45]); kit.box(tower, [0.6, 1.4, 0.1], 0x2e241c, [22, TOP + 4, -22.45]);
  kit.box(tower, [20, 4, 1.6], 0xb59b72, [14, TOP, -21]);
  // olive trees + bushes on the banks and clifftops
  const olives = [];
  const hookZ = 10.8, hookX0 = -200, hookX1 = -74;
  for (let n = 0; n < 150; n++) {                                // north bank (z 4..13), away from the hook path and the town street
    const x = -260 + r() * 520, z = 4.5 + r() * 2.5;
    if (Math.abs(x) < OX + 4) continue;
    olives.push(olive(kit, side(x), [x, 0, z], 0.9 + r() * 0.6, n));
  }
  for (let n = 0; n < 90; n++) { const x = hookX0 - 30 + r() * (hookX1 - hookX0 + 30); olives.push(olive(kit, NL, [x, 0, r() < 0.5 ? 6.2 + r() * 1.4 : 13.6], 0.7 + r() * 0.35, n + 300)); }
  for (let n = 0; n < 260; n++) { const x = -300 + r() * 600, z = 45 + r() * 24; olives.push(olive(kit, scene, [x, 0.3, z], 1 + r() * 0.7, n + 500)); }
  for (let n = 0; n < 160; n++) { const x = -200 + r() * 400, z = -10 - r() * 80; if (Math.hypot(x - 22, z + 26) < 8) continue; olives.push(olive(kit, x < 0 ? topL : topR, [x, TOP, z], 1 + r() * 0.6, n + 900)); }
  const reedM = kit.mat(0x8aa05a), stoneM = kit.mat(0xa39684);
  for (let n = 0; n < 420; n++) { const x = -260 + r() * 520; if ((Math.abs(x) < OX && r() < 0.6) || (x > -8 && x < 22)) continue; const g = side(x); const b = kit.box(g, [0.18, 1 + r() * 1.6, 0.18], 0, [x, -0.8, 14.5 + r() * 1.4], { material: reedM }); b.rotation.z = (r() - 0.5) * 0.5; b.castShadow = false; }
  for (let n = 0; n < 120; n++) { const x = -260 + r() * 520, s = 0.5 + r() * 1.1; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stoneM); m.position.set(x, -0.8, 15 + r() * 18); m.castShadow = true; (x < 0 ? NL : NR).add(m); }
  for (let n = 0; n < 60; n++) { const x = hookX0 - 20 + r() * (hookX1 - hookX0 + 20); kit.box(NL, [0.8 + r(), 0.5 + r() * 0.6, 0.8 + r()], 0x9c8f78, [x, 0, 3.6 + r() * 1.5]); }

  // ---------------- naive houses in the open (S1-S5) ----------------
  const openMat = kit.mat(0xe4d3b4, { unique: true });
  const naive = [-17, -10.5, -4, 2.5, 9, 15.5].map(x => openHouse(kit, x < 0 ? NL : NR, [x, 8.8], 5, 4.5, openMat, r));
  const roofHouse = naive[2];                                   // the one we build a roof on (x = -4)
  const logs = [], tileStacks = [];
  for (let k = 0; k < 10; k++) { const m = kit.box(NL, [0.3, 0.3, 2.6], 0x7a5a3c, [-8.2 + (k % 3) * 0.34, Math.floor(k / 3) * 0.32, 6.8]); m.visible = false; logs.push(m); }
  for (let k = 0; k < 12; k++) { const m = kit.box(NL, [0.6, 0.5, 0.5], 0xb5552e, [-1.2 + (k % 3) * 0.65, Math.floor(k / 3) * 0.5, 12.3]); m.visible = false; tileStacks.push(m); }
  const builder = kit.person(NL, [-6.4, 0, 11.8]); builder.visible = false;

  // ---------------- houses under the rock ----------------
  const bounds = [0, -5.5]; { let x = -5.5; while (x > -60) { x -= 4.6 + r() * 2.2; bounds.push(Math.max(-62, x)); } x = 0; while (x < 60) { x += 4.6 + r() * 2.2; bounds.push(Math.min(62, x)); } }
  bounds.sort((a, b) => a - b);
  const RAW = new THREE.Color(0xc98f62), WHITE = new THREE.Color(0xf7f4ec);
  const houses = [];
  for (let k = 0; k < bounds.length - 1; k++) {
    const x0 = bounds[k], x1 = bounds[k + 1]; if (x1 - x0 < 3) continue;
    const H = Math.max(...cliff.cols.filter(c => c.xc + 2 > x0 && c.xc - 2 < x1).map(c => c.h[2])) + 0.15;
    const m = kit.mat(0xc98f62, { unique: true }); m.userData.raw = RAW.clone().offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.06);
    const g = facade(kit, (x0 + x1) / 2 < 0 ? mkG() : mkG(true), x0, x1, H, r, m);
    houses.push({ g, m, x0, x1, xc: (x0 + x1) / 2, H });
  }
  const SH = houses.find(h => Math.abs(h.x1) < 0.01);            // the section house, x -5.5..0
  const others = houses.filter(h => h !== SH).sort((a, b) => Math.abs(a.xc - SH.xc) - Math.abs(b.xc - SH.xc));
  others.forEach((h, n) => (h.n = n));
  // section-house interior (visible only in the cutaways)
  const room = new THREE.Group(); scene.add(room);
  kit.box(room, [0.3, 8.6, ZF - ZB], 0xe9e1d2, [-5.5, 0, (ZB + ZF) / 2]);                 // partition wall
  kit.box(room, [5.4, 0.12, ZF - ZB], 0x9a6b4a, [-2.75, 0, (ZB + ZF) / 2]);                // tiled floor
  kit.box(room, [1.6, 0.8, 1.0], 0x7a5a3c, [-2.6, 0, -10.5]);                              // table
  kit.box(room, [1.8, 0.9, 0.7], 0x5b7fa6, [-2.6, 0, -14.8]);                              // sofa
  kit.box(room, [0.2, 3.5, 2.2], 0xd8cbb4, [-0.2, 0, -8.2]);                               // shelf
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), kit.mat(0xffe2a0, { emissive: 0xffc860, emissiveIntensity: 1 })); lamp.position.set(-2.6, 6.8, -11); room.add(lamp);
  const dweller = kit.person(room, [-1.6, 0, -12.4]); dweller.rotation.y = 0.6;
  const kid = kit.person(room, [-3.6, 0, -9.0], 0.7);
  const airMat = new THREE.MeshBasicMaterial({ color: 0x6fb7ff, transparent: true, opacity: 0.0, depthWrite: false });
  const air = new THREE.Mesh(new THREE.BoxGeometry(5.0, 7.6, ZF - ZB - 0.6), airMat); air.position.set(-2.75, 3.9, (ZB + ZF) / 2); room.add(air);
  // extra rooms carved deeper (S13): drawn on the x = 0 cut face of the back rock
  const caveM = kit.mat(0xf3e6cc, { unique: true, emissive: 0xffd9a0, emissiveIntensity: 0.25 }), caveDark = kit.mat(0x6a4a33);
  const cave1 = kit.box(scene, [4.7, 4.0, 1], 0, [-2.27, 0.05, ZB - 0.5], { material: caveM });
  const cave1b = kit.box(scene, [0.06, 0.25, 1], 0, [0.06, 4.0, ZB - 0.5], { material: caveDark });
  const cave2 = kit.box(scene, [4.7, 2.6, 1], 0, [-2.27, 4.6, ZB - 0.5], { material: caveM });
  const caveLamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), lamp.material); scene.add(caveLamp);
  const digger = kit.person(scene, [0, 0, 0]);
  const pick = new THREE.Group(); digger.add(pick); pick.position.set(0, 1.2, 0);
  kit.box(pick, [0.07, 1.1, 0.07], 0x8a6a4a, [0, -0.1, 0.25]); kit.box(pick, [0.08, 0.1, 0.6], 0x5d6470, [0, 0.95, 0.25]);
  const chips = [...Array(16)].map(() => { const m = kit.box(scene, [0.14, 0.1, 0.12], 0xd8c39a, [0, 0, 0]); m.castShadow = false; m.visible = false; return m; });
  // carving fill (S6): rock that the river removes, x < 0 half
  const fillM = kit.mat(0xcdb487, { unique: true });
  const fills = [8.6, 9.8, 11.3, 12.6].map((h, k) => { const m = kit.box(scene, [OX, h, 1], 0, [-OX / 2, 0, 0], { material: fillM }); m.userData.k = k; m.visible = false; return m; });
  const fillZ1 = 5.2;
  const flowM = kit.mat(0x5aa0d0, { unique: true, transparent: true, opacity: 0.8, emissive: 0x1d5f9a, emissiveIntensity: 0.3 });
  const flow = kit.box(scene, [OX, 2.4, 3.2], 0, [-OX / 2, 0, 0], { material: flowM }); flow.visible = false;
  const foam = [...Array(40)].map(() => { const m = kit.box(scene, [0.4, 0.2, 0.4], 0xffffff, [0, 0, 0]); m.castShadow = false; m.visible = false; return m; });
  // bedding stripes on the x = 0 cut face of the back rock + ceiling
  const secG = new THREE.Group(); cliff.L.add(secG);
  for (let y = 1.4; y < TOP - 0.5; y += 1.8 + r() * 1.6) {
    const zEnd = y < 8 ? ZB : (y < 11.6 ? -1 - (11.6 - y) * 2 : 2.5);
    kit.box(secG, [0.08, 0.25 + r() * 0.3, zEnd + 70], r() < 0.5 ? 0x8a6a45 : 0xd9bf8e, [0.06, y, (zEnd - 70) / 2]);
  }
  // darker section fill on the x = 0 cut face so the overhang profile reads clearly
  { const c = cliff.cols.find(c => Math.abs(c.xc + 2) < 0.1), sm = kit.mat(0xa9865a), q = (z0, z1, y0, y1) => { const m = kit.box(secG, [0.04, y1 - y0, z1 - z0], 0, [0.02, y0, (z0 + z1) / 2], { material: sm }); m.castShadow = false; };
    q(-70, ZB, 0, TOP); for (let k = 0; k < 3; k++) q(BAND_Z[k], BAND_Z[k + 1], c.h[k], TOP); q(BAND_Z[3], c.lip, c.h[3], c.h[3] + 6); q(BAND_Z[3], c.up, c.h[3] + 6, TOP); }
  // street life
  const walkers = [...Array(22)].map((_, n) => ({ p: kit.person(scene, [0, 0, 0]), x0: (n * 37) % 120 - 60, z: [-4.0, -2.2, -0.4, 1.4][n % 4], v: (n % 2 ? 1 : -1) * (1.0 + (n % 3) * 0.3) }));
  const bankWalkers = [...Array(16)].map((_, n) => ({ p: kit.person(scene, [0, 0, 0]), x0: -210 + n * 17, z: n % 2 ? 12.7 : 8.4, v: n % 3 ? 1.3 : -1.1 }));
  const car = kit.car(scene, [0, 0, 10.6], 0xe86a5c, 0); const car2 = kit.car(scene, [0, 0.33, 41], 0x4f8fd6, Math.PI);
  // cafe tables (S16+)
  const cafe = new THREE.Group(); scene.add(cafe);
  const sitters = [];
  for (let k = 0; k < 12; k++) {
    const x = -26 + k * 4.6 + (k % 2) * 0.8, z = k % 2 ? -3.6 : -1.6;
    const t = new THREE.Group(); t.position.set(x, 0, z); cafe.add(t);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), kit.mat(0xf2efe8)); top.position.y = 0.78; top.castShadow = true; t.add(top);
    kit.box(t, [0.1, 0.78, 0.1], 0x333333, [0, 0, 0]);
    for (const s of [-1, 1]) { kit.box(t, [0.45, 0.45, 0.45], 0x2f5d7c, [s * 0.9, 0, 0]); const p = kit.person(t, [s * 0.9, 0.05, 0], 0.85); sitters.push(p); }
    kit.box(t, [0.12, 0.2, 0.12], 0xb5552e, [0.15, 0.82, 0.1]);
    t.userData.k = k;
  }
  const painters = [...Array(5)].map(() => { const p = kit.person(scene, [0, 0, 0]); const pole = kit.rod(p, [0.3, 1.2, 0.3], [0.3, 3.4, -0.4], 0.04, 0x8a6a4a); const roller = kit.box(p, [0.7, 0.2, 0.2], 0xffffff, [0.3, 3.35, -0.45]); p.userData.pole = pole; p.visible = false; return p; });

  // sun disc, heat shimmer, rain, rays
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(4.5, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false })); scene.add(sunDisc); sunDisc.visible = false;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.35, fog: false, depthWrite: false })); sunDisc.add(halo);
  const heatMat = kit.mat(0xff8a3d, { unique: true, transparent: true, opacity: 0.65, emissive: 0xff6a1a, emissiveIntensity: 0.9 });
  const heat = [...Array(70)].map(() => { const m = kit.box(scene, [0.14, 1.1, 0.14], 0, [0, 0, 0], { material: heatMat }); m.castShadow = false; m.visible = false; return m; });
  const rain = [...Array(200)].map(() => { const m = kit.rod(scene, [0, 0, 0], [0.25, -2.4, 0], 0.05, 0xbcd8f0); m.castShadow = false; m.visible = false; return m; });
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.9, fog: false });
  const mkRay = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 6).translate(0, 0.5, 0), rayMat); scene.add(m); m.visible = false; return m; };
  const aimRay = (m, a, b, k) => { m.position.copy(a); const d = b.clone().sub(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); m.scale.set(1, Math.max(0.01, d.length() * k), 1); m.visible = k > 0.001; };
  const bounceSpots = [-22, -14.5, -8, -3, 3.5, 9, 15, 21].map((x, n) => V3(x, 2.4 + (n % 3) * 1.6, ZF + 0.25));
  const raysIn = bounceSpots.map(mkRay), raysOut = bounceSpots.map(mkRay);
  const inDir = V3(0.35, 0.42, 1).normalize(), outDir = V3(-0.25, 0.42, 1).normalize();
  const heatArrows = [...Array(6)].map(() => mkRay());
  const heatSoakM = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.45, depthWrite: false });
  const soak = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 1), heatSoakM); soak.position.x = 0.12; scene.add(soak); soak.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), kit.mat(0xffffff)); belly.scale.set(1.15, 0.5, 0.8); belly.position.set(0.05, 0.36, 0); gus.add(belly); belly.visible = false;
  const GH = houses.filter(h => h.xc < -9 && h.xc > -22).sort((a, b) => Math.abs(a.xc + 14) - Math.abs(b.xc + 14))[0];
  const ghDoor = GH.g.children[1].position;                     // door mesh
  const gp = V3(ghDoor.x, 2.45, ZF + 0.38);                     // landing spot: on the lintel above the door
  const wetPainter = kit.person(scene, [gp.x - 1.7, 0, ZF + 1.0]); wetPainter.visible = false;
  const GF = V3(6, 1.0, 13.9);                                  // final perch: river parapet

  // ---------------- overlays ----------------
  scene.add(camera);
  const hud = (text, y, h, o = {}) => { const s = kit.label(camera, text, [0, y, -20], h, o); s.visible = false; return s; };
  const lbl40 = hud('40°C SUMMERS', 6.8, 1.5, { color: '#ffd34d' });
  const lblWin = hud('COLD, WET WINTERS', -6.8, 1.15, { color: '#bfe2ff' });
  const lblBake = hud('SUN BAKES IT ALL DAY', 6.8, 1.2, { color: '#ffb46b' });
  const lblRoof = hud('BEAMS + TILES = LOTS OF WORK', 6.8, 1.25);
  const lblCold = hud('COLD + DAMP', 6.8, 1.3, { color: '#bfe2ff' });
  const lblSoft = hud('SOFT ROCK', 6.8, 1.4);
  const lblRiver = hud('RIVER CARVES A LEDGE', -6.8, 1.0, { color: '#9fd3ff' });
  const lblWall = hud('JUST A FRONT WALL', 6.8, 1.2);
  const lblMass = hud('THERMAL MASS', 6.8, 1.3, { color: '#ffb46b' });
  const lblSlow = hud('SLOW TO HEAT, SLOW TO COOL', -6.8, 0.95);
  const lblDay = hud('DAY: ROOMS STAY COOL', 6.8, 1.1, { color: '#9fd3ff' });
  const lblNight = hud('NIGHT: ROOMS STAY MILD', 6.8, 1.1, { color: '#ffb46b' });
  const lblWash = hud('WHITEWASH', 6.8, 1.4);
  const lblBounce = hud('WHITE BOUNCES THE SUN', 6.8, 1.1, { color: '#ffd34d' });
  const lblRooms = hud('EXTRA ROOMS', 6.8, 1.4);
  const lblPeople = hud('≈ 2,600 PEOPLE', 6.8, 1.4, { color: '#ffd34d' });
  const title = hud('SETENIL DE LAS BODEGAS', 7.2, 1.25);
  const sub = hud('Andalusia, Spain', -6.9, 0.95);
  const wetBub = kit.bubble(scene, 'Wet paint!', [gp.x - 3.6, 2.0, ZF + 1.0], 1.1); wetBub.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [0, 0, 0], 0.75); nextBub.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const dayBg = scene.background, nightTex = skyTex('#0b1430', '#2b3b66', 90), stormTex = skyTex('#5c6773', '#9aa4ad');
  const fog0 = scene.fog.color.clone();
  let mode = 'day';
  const setMode = m => {
    if (m === mode) return; mode = m;
    if (m === 'day') { scene.background = dayBg; hemi.intensity = 1.5; hemi.color.set(0xffffff); sun.intensity = 2.6; scene.fog.color.copy(fog0); }
    if (m === 'night') { scene.background = nightTex; hemi.intensity = 0.8; hemi.color.set(0x8fa6ff); sun.intensity = 0.3; scene.fog.color.set(0x1d2d55); }
    if (m === 'storm') { scene.background = stormTex; hemi.intensity = 1.0; hemi.color.set(0xb8c4d6); sun.intensity = 0.5; scene.fog.color.set(0x9aa4ad); }
  };
  const cutOn = t => inS(t, 6) || inS(t, 9, 10) || inS(t, 13);
  const tNightWord = at(/^mild/i, T0(10)) ?? T0(10) + 2.4;
  const tFix = at(/^Easy/i, T0(11)) ?? T0(11) + 2.0;
  const paintA = tFix + 0.3, paintB = T0(12) + 0.6;
  const paintedAt = h => lerp(paintA, paintB, (62 - h.xc) / 124);

  // ---------------- timeline ----------------
  on(t => {
    // golden hour only for the reveal; night/storm moments
    const night = inS(t, 10) && t >= tNightWord, storm = inS(t, 4);
    setMode(night ? 'night' : storm ? 'storm' : 'day');
    if (mode === 'day') setGolden(prog(t, T0(17) - 0.3, 1.6));
    const cut = cutOn(t);
    groupsR.forEach(g => (g.visible = !cut));
    olives.forEach(o => o.userData.sway(t));
    water.position.y = -0.8 + Math.sin(t * 2) * 0.03;

    // naive houses (S1-S5)
    naive.forEach((h, n) => {
      const tp = T0(1) + 0.1 + n * 0.32;
      h.visible = t >= tp && t < T0(6);
      if (h.visible) h.scale.set(1, Math.max(0.01, prog(t, tp, 0.45, ease.back)), 1);
    });
    const hotK = inS(t, 2) ? prog(t, T0(2) + 0.4, 1.2) : 0, coldK = storm ? prog(t, T0(4) + 0.2, 1.0) : 0;
    openMat.emissive.set(hotK > 0 ? 0xff5a1a : 0x2a6aff); openMat.emissiveIntensity = Math.max(hotK * (0.45 + 0.1 * Math.sin(t * 6)), coldK * 0.35);
    // S3 roof build on one house
    const rb = inS(t, 3, 5);
    roofHouse.userData.beams.forEach((b, n) => { const k = rb ? prog(t, T0(3) + 0.6 + n * 0.12, 0.3, ease.out) : 1; b.visible = k > 0.01; b.scale.set(1, 1, Math.max(0.01, k)); });
    roofHouse.userData.tiles.forEach((o, n) => { const k = rb ? prog(t, T0(3) + 2.0 + n * 0.18, 0.3, ease.out) : 1; o.m.visible = k > 0.01; o.m.position.y += 0; o.m.scale.set(1, 1, 1); o.m.userData.y0 ??= o.m.position.y; o.m.position.y = o.m.userData.y0 + (1 - k) * 3; });
    logs.forEach((m, n) => { m.visible = rb && t >= T0(3) + 0.2 + n * 0.08; });
    tileStacks.forEach((m, n) => { m.visible = rb && t >= T0(3) + 1.0 + n * 0.1; });
    builder.visible = rb; builder.position.set(-6.4 + Math.sin(t * 2.2) * 1.2, Math.abs(Math.sin(t * 7)) * 0.08, 11.8);

    // facades under the rock: first wall slides in (S7), the rest pop in (S8); paint (S11-S12)
    const tSlide = T0(7) + 0.3;
    SH.g.visible = t >= tSlide;
    if (SH.g.visible) { const k = prog(t, tSlide, 1.1, ease.out); SH.g.position.z = (1 - k) * 12; SH.g.children.forEach((c, i) => { if (i > 0) c.visible = t >= tSlide + 1.2 + i * 0.05; }); }
    room.visible = cut && t >= tSlide + 1.0;
    others.forEach(h => {
      const tp = T0(8) + 0.1 + h.n / others.length * (D_(8) - 0.6);
      h.g.visible = t >= tp; if (h.g.visible) h.g.scale.set(1, Math.max(0.01, prog(t, tp, 0.4, ease.back)), 1);
      if (cut && h.xc > 0) h.g.visible = false;
    });
    houses.forEach(h => { const k = prog(t, paintedAt(h), 0.35, ease.out); h.m.color.copy(h.m.userData.raw).lerp(WHITE, k); h.m.emissive.setRGB(1, 0.98, 0.94); h.m.emissiveIntensity = 0.22 * k; });

    // S6 carving: rock fill retreats, a high river scours the ledge
    const carve = inS(t, 6);
    const p = carve ? prog(t, T0(6) + 0.3, D_(6) - 0.4, ease.inOut) : 1;
    const zc = fillZ1 - p * (fillZ1 - ZB);
    fills.forEach(m => {
      const k = m.userData.k, zlo = BAND_Z[k], zhi = Math.min(k < 3 ? BAND_Z[k + 1] : fillZ1, zc);
      m.visible = carve && zhi > zlo + 0.05; if (!m.visible) return;
      m.scale.z = zhi - zlo; m.position.z = (zlo + zhi) / 2;
    });
    flow.visible = carve; flow.position.set(-OX / 2, -0.4 + Math.sin(t * 5) * 0.1, Math.max(ZB, zc) + 1.6);
    foam.forEach((f, n) => { f.visible = carve; if (!carve) return; const u = loop(n * 0.13 + t * 0.9, 0, 1); f.position.set(-u * 30 - (n % 5), 1.9 + Math.sin(t * 6 + n) * 0.25, Math.max(ZB, zc) + 0.3 + (n % 4) * 0.8); f.rotation.y = t * 3 + n; });
    // people + cars
    walkers.forEach((w, n) => {
      w.p.visible = t >= T0(7) && !(cut && w.p.position.x > 0) && !night;
      const x = loop(w.x0 + w.v * t, -60, 60);
      w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z);
      if (inS(t, 13) && Math.abs(x) < 8) w.p.visible = false;
    });
    bankWalkers.forEach((w, n) => {
      const x = loop(w.x0 + w.v * t, -220, 70);
      w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z);
      w.p.visible = !(cut && x > 0) && !(t >= T0(1) && t < T0(6) && x > -22 && x < 20) && !storm;
    });
    car.visible = t >= T0(7) && !cut; car.position.x = loop(-90 + 8 * t, -140, 140);
    car2.position.x = loop(120 - 10 * t, -160, 160);
    cafe.visible = t >= T0(16) - 0.05;
    cafe.children.forEach(tg => { const k = prog(t, T0(16) + 0.2 + tg.userData.k * 0.12, 0.35, ease.back); tg.scale.setScalar(Math.max(0.01, k)); });
    sitters.forEach((s, n) => (s.rotation.z = Math.sin(t * 3 + n) * 0.08));

    // S11 painters ride the white wave
    painters.forEach((pp, n) => {
      const xf = lerp(62, -62, clamp((t - paintA) / (paintB - paintA)));
      pp.visible = inS(t, 11, 12) && t >= T0(11) + 0.8;
      const x = inS(t, 11) && t < paintA ? 14 - n * 5 : xf + n * 3.2 - 6;
      pp.position.set(x, Math.abs(Math.sin(t * 9 + n)) * 0.06, ZF + 1.4);
      pp.rotation.x = Math.sin(t * 10 + n) * 0.12;
    });

    // sun disc: S2 over the south rim, S9-S10 day half, S11 glare, S12 low bounce sun
    const sunOn = inS(t, 2) || (inS(t, 9, 10) && !night) || inS(t, 11) || inS(t, 12);
    sunDisc.visible = sunOn;
    if (inS(t, 2)) sunDisc.position.set(10, 46, 95);
    else if (inS(t, 9, 10)) sunDisc.position.set(30, 70, 40);
    else if (inS(t, 11)) sunDisc.position.set(-60, 40, 90);
    else sunDisc.position.set(40, 34, 70);
    halo.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
    // heat shimmer: S0 hook path, S2 open houses, S10 street outside (day), S11 street glare
    heat.forEach((h, n) => {
      let base = null;
      if (inS(t, 0)) base = V3(lerp(hookX0, hookX1, prog(t, 0, D_(0), ease.linear)) + 10 + (n % 10) * 3, 0, 4 + (n % 7) * 1.3);
      else if (inS(t, 2)) base = V3(naive[n % 6].position.x + ((n * 7) % 5 - 2), 4.2, 8.8 + ((n * 3) % 3 - 1));
      else if (inS(t, 10) && !night && n < 30) base = V3(0.2, 0.3, 2 + (n % 10) * 1.2);
      else if (inS(t, 11) && t < paintA + 0.4) base = V3(-40 + (n % 14) * 4, 0, -4 + (n % 5) * 1.3);
      h.visible = !!base; if (!base) return;
      const u = (t * 0.8 + n * 0.37) % 1;
      h.position.set(base.x + Math.sin(t * 5 + n) * 0.4, base.y + 0.5 + u * 3, base.z);
      h.scale.set(1, 1 - u * 0.6, 1); h.rotation.z = Math.sin(t * 6 + n) * 0.4;
    });
    // rain (S4)
    rain.forEach((m, n) => { m.visible = storm; if (!storm) return; const u = loop(n * 0.137 + t * 1.9, 0, 1); m.position.set(-24 + (n * 7.3 % 48), 16 - u * 18, 2 + (n * 3.7 % 12)); });

    // S9-S10 thermal mass: heat soaks slowly down into the rock, then fades; room air cool by day, warm at night
    const th = inS(t, 9, 10);
    const soakK = inS(t, 9) ? prog(t, T0(9) + 0.6, D_(9) * 0.55) - 0.6 * prog(t, T0(9) + D_(9) * 0.7, D_(9) * 0.6) : (inS(t, 10) ? 0.3 : 0);
    soak.visible = th && !night && soakK > 0.01;
    if (soak.visible) { const hgt = (TOP - 12) * Math.max(0.02, soakK); soak.scale.set(1, hgt, 40); soak.position.set(0.12, TOP - hgt / 2, -22); }
    heatArrows.forEach((m, n) => { const z = -36 + n * 6, a = V3(0.3, TOP + 9, z), b = V3(0.3, TOP - 6, z); aimRay(m, a, b, th && !night ? prog(t, T0(9) + 0.3 + n * 0.12, 1.6, ease.out) : 0); });
    airMat.opacity = (th || inS(t, 13)) ? (night ? 0.38 : 0.28) : 0;
    airMat.color.set(night ? 0xffa24a : 0x6fb7ff);
    lamp.material.emissiveIntensity = night ? 2.2 : 1;
    // S12 bounce rays
    const bo = inS(t, 12);
    bounceSpots.forEach((s, n) => {
      const kin = bo ? prog(t, T0(12) + 0.2 + n * 0.12, 0.6, ease.out) : 0, kout = bo ? prog(t, T0(12) + 0.9 + n * 0.12, 0.6, ease.out) : 0;
      aimRay(raysIn[n], s.clone().addScaledVector(inDir, 16), s, kin);
      aimRay(raysOut[n], s, s.clone().addScaledVector(outDir, 16), kout);
    });
    rayMat.opacity = 0.7 + 0.2 * Math.sin(t * 8);
    // S13 carving extra rooms on the cut face
    const cv = inS(t, 13);
    const k1 = cv ? prog(t, T0(13) + 0.4, 1.8, ease.out) : 0, k2 = cv ? prog(t, T0(13) + 2.0, 1.5, ease.out) : 0;
    const L1 = Math.max(0.05, 9 * k1), L2 = Math.max(0.05, 6 * k2);
    cave1.visible = cave1b.visible = cv && k1 > 0.01; cave1.scale.z = L1; cave1.position.z = ZB - L1 / 2; cave1b.scale.z = L1 * 0.9; cave1b.position.z = ZB - L1 / 2;
    cave2.visible = cv && k2 > 0.01; cave2.scale.z = L2; cave2.position.z = ZB - L2 / 2;
    caveLamp.visible = cv && k1 > 0.5; caveLamp.position.set(0.3, 3.4, ZB - L1 * 0.5);
    digger.visible = cv; digger.position.set(0.5, 0.05, ZB - Math.max(0.6, L1 - 0.9)); digger.rotation.y = Math.PI / 2;
    pick.rotation.x = -1.2 + Math.abs(Math.sin(t * 6)) * 1.8;
    chips.forEach((c, n) => { c.visible = cv && k2 < 0.99; if (!c.visible) return; const u = (t * 1.6 + n / chips.length) % 1, zf = ZB - Math.max(0.6, L1); c.position.set(0.4 + (n % 3) * 0.3, 1.6 + u * 1.2 - u * u * 2.6, zf + 0.3 + u * 2.2 * (0.5 + (n % 4) * 0.2)); });

    // Gus: S14 gag, S18 final perch
    let gOn = false;
    if (inS(t, 14)) {
      gOn = true;
      const tl = T0(14), kIn = prog(t, tl - 0.1, 1.2, ease.out), tOff = tl + 3.0, kOff = prog(t, tOff, 1.4, ease.in);
      gus.scale.setScalar(0.9);
      gus.position.set(gp.x + lerp(7, 0, kIn) - kOff * 6, gp.y + lerp(4, 0, kIn) + kOff * 5, gp.z + lerp(4, 0, kIn) + kOff * 1.2);
      gus.rotation.set(0, Math.PI + (kIn < 0.98 ? 0.6 : 0), 0);
      gus.rotation.y = kIn < 0.98 ? Math.PI : (t < tOff ? Math.sin(t * 7) * 0.1 : Math.PI);
      gus.userData.flap(t, kIn < 0.98 || t >= tOff);
      belly.visible = t >= tOff - 0.2;
      if (t >= tl + 1.3 && t < tOff) gus.position.y = gp.y + Math.max(0, Math.sin((t - tl - 1.3) * 9)) * 0.08; // tugging at the sticky paint
    } else if (inS(t, 18)) {
      gOn = true; gus.scale.setScalar(1.3); belly.visible = true;
      const k = prog(t, T0(18) - 0.1, 0.8, ease.out);
      gus.position.set(GF.x - (1 - k) * 4, GF.y + (1 - k) * 3, GF.z);
      gus.rotation.set(0, Math.sin(t * 2.2) * 0.12, 0);
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    wetPainter.visible = inS(t, 14); wetPainter.rotation.z = Math.sin(t * 8) * 0.15;

    // overlays
    showPop(lbl40, t, (at(/^40/) ?? 2.9) - 0.1, T0(1));
    showPop(lblWin, t, (at(/^winters/i) ?? 4.2), T0(1));
    showPop(lblBake, t, T0(2) + 1.0, T0(3));
    showPop(lblRoof, t, (at(/^beams/i, T0(3)) ?? T0(3) + 1.5), T0(4));
    showPop(lblCold, t, T0(4) + 1.4, T0(5));
    showPop(lblSoft, t, (at(/^soft/i, T0(6)) ?? T0(6) + 2.2) - 0.1, T0(7));
    showPop(lblRiver, t, T0(6) + 0.6, T0(7));
    showPop(lblWall, t, (at(/^front/i, T0(7)) ?? T0(7) + 1.6), T0(8));
    showPop(lblMass, t, T0(9) + 0.8, T0(10));
    showPop(lblSlow, t, T0(9) + 1.8, T0(10));
    showPop(lblDay, t, T0(10) + 0.5, tNightWord);
    showPop(lblNight, t, tNightWord, T0(11));
    showPop(lblWash, t, tFix + 0.4, T0(12));
    showPop(lblBounce, t, T0(12) + 0.9, T0(13));
    showPop(lblRooms, t, T0(13) + 1.0, T0(14));
    showPop(wetBub, t, T0(14) + 1.5, T0(14) + 3.2);
    showPop(lblPeople, t, (at(/^2/, T0(16)) ?? T0(16) + 1.5), T0(17));
    showPop(title, t, T0(17) + 0.6, T0(18));
    showPop(sub, t, T0(17) + 1.1, T0(18));
    if (inS(t, 18)) { gus.updateMatrixWorld(true); const hd = gus.localToWorld(V3(0.75, 1.15, 0)); nextBub.position.copy(hd).add(V3(0.75, -0.3, 0.6)); }
    showPop(nextBub, t, T0(18) + 0.7, 1e9);
  });

  // ---------------- camera ----------------
  const dust = dustCloud(scene, 320, 11), _f = new THREE.Vector3(), _c = new THREE.Vector3();
  const dir = withFollow(new Director(camera), (t, cam) => {
    dust.visible = t >= T0(1) && mode !== 'storm';
    if (!dust.visible) return;
    cam.getWorldDirection(_f); _c.copy(cam.position).addScaledVector(_f, 7.5);
    dust.userData.update(t, _c, 10, 1);
  });
  const sh = SH, g = gp;
  dir.add({ t0: 0, from: { pos: [hookX0, 2.0, hookZ], look: [hookX0 + 30, 3.2, hookZ - 4] }, to: { pos: [hookX1, 2.6, hookZ + 0.4], look: [hookX1 + 30, 4.0, hookZ - 3] }, ease: ease.linear, push: 0, drift: 0.0 })      // S0 hook: low and fast along the bank
    .add({ t0: T0(1), from: { pos: [-30, 5.5, 25], look: [-2, 2.5, 8] }, to: { pos: [8, 8.5, 27], look: [0, 2.5, 8] }, push: 0.12, drift: 0.2 })                                                          // S1 houses in the open
    .add({ t0: T0(2), from: { pos: [-22, 8, 1.0], look: [-4, 8, 30] }, to: { pos: [14, 6.5, 1.8], look: [10, 9.5, 34] }, ease: ease.linear, push: 0.05, drift: 0.3 })                                                            // S2 from the cliff side: the sun bakes
    .add({ t0: T0(3), from: { pos: [-11, 6.0, 15.0], look: [-4, 4.6, 8.8] }, to: { pos: [10, 8, 23], look: [-2, 3.5, 8.8] }, ease: ease.linear, push: 0.02, drift: 0.9 })                                                 // S3-S4 roof work, then rain
    .add({ t0: T0(5), from: { pos: [-36, 1.7, 1.2], look: [-20, 3.2, 7] }, to: { pos: [-31, 1.9, 0.6], look: [-16, 9.5, 2] }, push: 0.06, drift: 0.12 })                                            // S5 look up at the overhang
    .add({ t0: T0(6), from: { pos: [50, 14, 10], look: [0, 8, -2] }, to: { pos: [24, 7, -4], look: [0, 7, -4] }, ease: ease.linear, push: 0.05, drift: 0.7 })                                                             // S6 section: the river carves
    .add({ t0: T0(7), from: { pos: [-28, 3.8, 7], look: [-2.5, 4, -5] }, to: { pos: [-11, 3.0, 2.5], look: [-2.5, 4, -6] }, ease: ease.linear, push: 0.05, drift: 0.6 })                                                 // S7 the first front wall
    .add({ t0: T0(8), from: { pos: [-56, 3.2, 0.4], look: [-44, 3.0, -4] }, to: { pos: [4, 2.8, -0.6], look: [16, 3.0, -4.5] }, ease: ease.linear, push: 0, drift: 0.2 })                                 // S8 down the street under the rock
    .follow(T0(9), (t, u) => { const a = lerp(1.25, 0.05, u), d = lerp(40, 14, u), hgt = lerp(20, 5.5, u); return { pos: [Math.cos(a) * d, hgt, -8 + Math.sin(a) * d], look: [0, lerp(10, 4.5, u), -9] }; })   // S9-S10 section orbit: thermal mass, day/night
    .add({ t0: T0(11), from: { pos: [26, 3.2, 1.8], look: [14, 3.4, -4] }, to: { pos: [-8, 3.0, 1.4], look: [-20, 3.6, -4.2] }, ease: ease.linear, push: 0, drift: 0.08 })                               // S11 whitewash wave along the street
    .add({ t0: T0(12), from: { pos: [26, 6, 21], look: [4, 4.5, -5] }, to: { pos: [-8, 4.0, 15.5], look: [-6, 4.4, -5] }, ease: ease.linear, push: 0.04, drift: 0.35 })                                                    // S12 light bounces off the white walls
    .add({ t0: T0(13), from: { pos: [22, 8, 0], look: [0, 3.2, -19] }, to: { pos: [8, 3.6, -12], look: [0, 3, -21] }, ease: ease.linear, push: 0.03, drift: 0.8 })                                                      // S13 section: rooms carved deeper
    .follow(T0(14), (t, u) => {                                                                                                                                                                         // S14 Gus gag, follow on take-off (Gus kept in the lower third)
      const off = clamp((t - (T0(14) + 3.0)) / 1.4);
      const gc = gus.position.clone().add(V3(0, 0.6, 0));
      const pos = V3(g.x + 5.0 - u * 1.8 - off * 2, 2.9 + off * 3.0, ZF + 6.6 - u * 1.4);
      const c = V3(lerp(g.x + 0.2, gc.x, off), lerp(g.y + 0.6, gc.y, off), lerp(g.z, gc.z, off));
      const D = pos.distanceTo(c), f = c.clone().sub(pos).normalize(), R = f.clone().cross(V3(0, 1, 0)).normalize();
      const look = c.clone().addScaledVector(V3(0, 1, 0), 0.5 * D * 0.4663).addScaledVector(R, -0.1 * D * 0.4663);
      return { pos: pos.toArray(), look: look.toArray() };
    })
    .follow(T0(15), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(36, 40, k), lerp(3, TOP + 9, k), lerp(26, 20, k)], look: [lerp(22, 22, k), lerp(8, TOP + 7, k), lerp(-2, -26, k)] }; })     // S15 rise to the fortress keep
    .add({ t0: T0(16), from: { pos: [28, 3.0, 2.4], look: [16, 2.4, -2.6] }, to: { pos: [-4, 2.8, 2.0], look: [-16, 2.4, -2.8] }, ease: ease.linear, push: 0, drift: 0.08 })                           // S16 busy street, cafes
    .add({ t0: T0(17), from: { pos: [-34, 16, 66], look: [0, 9, -4] }, to: { pos: [-10, 8, 34], look: [0, 7.5, -4] }, ease: ease.inOut, push: 0.04, drift: 0.25 })                                   // S17 golden reveal
    .follow(T0(18), (t, u) => {                                                                                                                                                                          // S18 Gus large, camera pushes in
      const k = ease.out(u), a = lerp(0.85, 0.3, k), d = lerp(10.5, 7.4, k), hgt = lerp(2.0, 1.1, k);
      const c = GF.clone().add(V3(0, 0.9, 0));
      const pos = V3(GF.x + Math.sin(a) * d, GF.y + hgt, GF.z + Math.cos(a) * d);
      const D = pos.distanceTo(c), f = c.clone().sub(pos).normalize(), R = f.clone().cross(V3(0, 1, 0)).normalize();
      const look = c.clone().addScaledVector(V3(0, 1, 0), 0.5 * D * 0.4663).addScaledVector(R, 0.12 * D * 0.4663);
      return { pos: pos.toArray(), look: look.toArray() };
    });

  dir.punch([at(/^40/), T0(2), T0(3), T0(5), at(/^soft/i, T0(6)), at(/^front/i, T0(7)), T0(9), tFix, T0(14) + 3.0, at(/^2/, T0(16)), T0(17) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^40/) ?? 2.9, T0(1) + 0.1, T0(2) + 1.0, T0(6) + 2.2, T0(9) + 0.8, tFix + 0.4, T0(13) + 1.0, T0(14) + 1.5, at(/^2/, T0(16)) ?? T0(16) + 1.5, T0(17) + 0.6, T0(18) + 0.7].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(7) + 1.4, type: 'thud' }, { t: T0(3) + 2.0, type: 'thud' }, { t: paintB, type: 'ding' }, { t: T0(13) + 0.6, type: 'thud' });

  // framing check
  houses.forEach(h => (h.g.visible = true)); naive.forEach(h => (h.visible = true)); scene.updateMatrixWorld(true);
  const occ = [...cliff.meshes]; houses.forEach(h => h.g.traverse(o => o.isMesh && occ.push(o)));
  dir.shots.forEach((s, i) => { if (s.orbit || s.fn) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 1.0)) console.error(`setenil: shot ${i} at t0=${s.t0.toFixed(1)} blocked ${e.pos}`); });
  console.error(`setenil: ${houses.length} facades, ${cliff.meshes.length} rock boxes, olives ${olives.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

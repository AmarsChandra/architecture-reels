// Svalbard Global Seed Vault — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, liveLabel, bandGuard, instBoxes, canvasTex, mountainHalf, house, airplane, snowfall, clamp01, smooth } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, a = 0, d = null) => { const w = W.find(w => w.s >= a - 0.05 && re.test(w.w)); return w ? w.s : d; };
  const between = (t, a, b) => t >= a && t < b;

  // =====================================================================================
  // CITY ZONE (sentences 0-5): fields, a warehouse, a giant freezer, a blackout and a flood
  // =====================================================================================
  const CX = 6000;
  const city = new THREE.Group(); city.position.set(CX, 0, 0); scene.add(city);
  kit.plane(city, [1600, 1600], P.ground, [0, 0, 0]);
  const rc = rng(21);

  // fields with crop rows (instanced plants) west of town
  const plots = [[-260, -95, -165, -8, 0xe2c25a], [-155, -95, -70, -8, 0x6fae4a], [-260, 8, -165, 95, 0x7dbb52], [-155, 8, -70, 95, 0xe9cf6a]];
  const cropGeo = new THREE.ConeGeometry(0.55, 1.5, 5); cropGeo.translate(0, 0.75, 0);
  plots.forEach(([x0, z0, x1, z1, col]) => {
    kit.box(city, [x1 - x0, 0.1, z1 - z0], 0x8f6d4a, [(x0 + x1) / 2, 0, (z0 + z1) / 2]);
    const list = [];
    for (let z = z0 + 1.2; z < z1 - 1; z += 2.3) for (let x = x0 + 1; x < x1 - 1; x += 1.6) list.push({ p: [x + (rc() - 0.5) * 0.3, 0.05, z], s: [1, 0.75 + rc() * 0.5, 1], r: rc() * 3 });
    instBoxes(city, kit.mat(col, { unique: true }), list, false, cropGeo);
  });
  // tractors
  const tractors = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); city.add(g);
    kit.box(g, [3.2, 1.6, 2.0], [0xd8402f, 0x3a8f4a, 0xd8402f, 0x2f6fb3][n], [0, 0.9, 0]);
    kit.box(g, [1.6, 1.6, 1.8], 0x2d3a46, [-0.6, 2.5, 0]);
    for (const [x, r] of [[-1.0, 1.0], [1.2, 0.6]]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, r, s * 1.15); g.add(w); }
    tractors.push({ g, z: [-60, -30, 40, 70][n], x0: [-250, -150, -230, -120][n], v: [7, 9, 8, 6][n] });
  }
  // falling seed packets (the hook)
  const packets = [];
  const pc = [0xff6b3d, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xe86a5c, 0x9b7fd1, 0xffffff];
  for (let n = 0; n < 70; n++) {
    const m = kit.box(city, [1.0, 1.4, 0.12], pc[n % pc.length], [0, 0, 0], { center: true });
    packets.push({ m, x: -235 + rc() * 170, z: -14 + rc() * 50, ph: rc(), spin: 2 + rc() * 4 });
  }
  const seedCrate = kit.box(city, [7, 3, 5], 0xa47b4e, [-62, 0, 4]);

  // city blocks + street
  kit.city(city, [-50, -300, 320, -62], { seed: 4, minH: 10, maxH: 70, cell: 26, fill: 0.85 });
  kit.city(city, [-50, 72, 320, 320], { seed: 9, minH: 10, maxH: 60, cell: 26, fill: 0.85 });
  kit.box(city, [420, 0.12, 18], 0x5b6168, [130, 0, 30]);
  const lampMat = kit.mat(0xfff1b0, { unique: true, emissive: 0xffd36b, emissiveIntensity: 1.2 });
  for (let x = -40; x < 300; x += 22) { kit.box(city, [0.4, 7, 0.4], 0x50565c, [x, 0, 20]); kit.box(city, [1.6, 0.5, 1.0], 0, [x, 7, 20], { material: lampMat }); }
  const trucks = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); city.add(g);
    kit.box(g, [7, 3.4, 2.6], 0xf4f1ea, [-1, 0.6, 0]); kit.box(g, [2.2, 2.4, 2.5], [0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 3], [3.4, 0.6, 0]);
    for (const x of [-3.5, -1.5, 3.2]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, s * 1.2); g.add(w); }
    trucks.push({ g, lane: n % 2 ? 34 : 26, v: n % 2 ? -11 : 12, x0: n * 70 });
  }
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(city, [0, 0, 0], P.cars[n % P.cars.length], 0), lane: n % 2 ? 34 : 26, v: n % 2 ? -14 : 15, x0: n * 43 + 20 });
  const cityCrowd = kit.crowd(city, 40, [30, 9, 140, 16], 0, 5);

  // warehouse (local x 80, z -10; 50 x 14 x 30)
  const WH = { x: 80, z: -10, w: 50, h: 14, d: 30 };
  const whMat = kit.mat(0xb9c1c8, { unique: true, transparent: true });
  const wh = new THREE.Group(); city.add(wh); wh.position.set(WH.x, 0, WH.z);
  const whBody = kit.box(wh, [WH.w, WH.h, WH.d], 0, [0, 0, 0], { material: whMat });
  const whRoof = kit.box(wh, [WH.w + 1, 1, WH.d + 1], 0x8a929a, [0, WH.h, 0]);
  const whDoors = []; for (let k = -2; k <= 2; k++) whDoors.push(kit.box(wh, [6, 7, 0.4], 0x59616a, [k * 9.5, 0, WH.d / 2 + 0.1]));
  const whSign = kit.box(wh, [20, 2.6, 0.3], 0x2f6fb3, [0, 10.4, WH.d / 2 + 0.2]);
  // crates + seedlings inside
  const crates = [], sprouts = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const cx = (i - 2) * 8.5, cz = (j - 1) * 8;
    crates.push(kit.box(wh, [5, 3, 4], 0xa47b4e, [cx, 0, cz]));
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Group(); sp.position.set(cx - 1.5 + s * 1.5, 3, cz); wh.add(sp);
      const m = kit.mat(0x5fbf4a, { unique: true });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 5), m); stem.position.y = 0.8; sp.add(stem);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 4), m); leaf.scale.set(1.4, 0.5, 0.8); leaf.position.y = 1.6; sp.add(leaf);
      sprouts.push({ sp, m });
    }
  }
  const worker = kit.person(wh, [-4, 0, 13], 1.6);
  const bubSprout = kit.bubble(scene, "Won't sprout!", [0, 0, 0], 3.2); bubSprout.visible = false;
  // thermometer on the front wall
  const thermo = new THREE.Group(); city.add(thermo); thermo.position.set(WH.x + 17, 1, WH.z + WH.d / 2 + 0.9);
  kit.box(thermo, [1.6, 11, 0.6], 0xffffff, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), kit.mat(0xe8402f)); bulb.position.y = 0.4; thermo.add(bulb);
  const mercury = kit.rod(thermo, [0, 0.8, 0.35], [0, 10.4, 0.35], 0.45, 0xe8402f);
  const heat = []; for (let n = 0; n < 14; n++) { const m = kit.box(city, [1.6, 0.25, 1.6], 0xff8a3d, [0, 0, 0], { center: true, unique: true, transparent: true, opacity: 0.7 }); heat.push(m); }

  // giant freezer (replaces the warehouse)
  const fz = new THREE.Group(); city.add(fz); fz.position.set(WH.x, 0, WH.z);
  kit.box(fz, [46, 20, 28], 0xf3f7fb, [0, 0, 0]);
  kit.box(fz, [0.4, 18, 0.4], 0xc8d0d8, [0, 1, 14.2]);
  for (const s of [-1, 1]) kit.box(fz, [0.8, 5, 0.8], 0x9aa4ae, [s * 2, 7, 14.5]);
  const fzGlowMat = kit.mat(0x9fdcff, { unique: true, emissive: 0x58c3ff, emissiveIntensity: 1.4 });
  kit.box(fz, [42, 0.8, 0.3], 0, [0, 17.5, 14.2], { material: fzGlowMat });
  const fzPanel = kit.box(fz, [6, 3, 0.3], 0x2d3a46, [14, 10, 14.2]);
  const frost = []; for (let n = 0; n < 50; n++) frost.push(kit.box(city, [0.8, 0.8, 0.8], 0xffffff, [0, 0, 0], { center: true }));
  // power line
  const pylon = new THREE.Group(); city.add(pylon); pylon.position.set(WH.x + 62, 0, WH.z - 30);
  kit.box(pylon, [1.2, 34, 1.2], 0x8e959c, [0, 0, 0]); kit.box(pylon, [12, 0.8, 0.8], 0x8e959c, [0, 30, 0]);
  const cableA = new THREE.Vector3(CX + WH.x + 56, 30, WH.z - 30), cableB = new THREE.Vector3(CX + WH.x + 20, 20.4, WH.z - 4);
  kit.rod(scene, cableA.toArray(), cableB.toArray(), 0.25, 0x333333);
  const pulses = []; for (let n = 0; n < 6; n++) pulses.push(kit.box(scene, [1.1, 1.1, 1.1], 0, [0, 0, 0], { center: true, material: kit.mat(0xffe46b, { unique: true, emissive: 0xffc400, emissiveIntensity: 1.5 }) }));
  // flood
  const floodMat = kit.mat(0x5c9ec2, { roughness: 0.3, metalness: 0.1, unique: true });
  const floodTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(43);
    for (let n = 0; n < 80; n++) { g.strokeStyle = r() < 0.5 ? 'rgba(30,60,90,0.5)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h, l = 15 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); }
  }, [40, 40]);
  floodMat.map = floodTex;
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), floodMat); flood.rotation.x = -Math.PI / 2; flood.position.set(WH.x, -1, 0); city.add(flood);
  const floaters = []; for (let n = 0; n < 8; n++) floaters.push(kit.box(city, [4, 3, 4], 0xa47b4e, [0, 0, 0], { center: true }));

  // =====================================================================================
  // ARCTIC ZONE: Svalbard. Sea to +z, Platåfjellet ridge along x, vault portal at x≈3.5
  // =====================================================================================
  const arctic = new THREE.Group(); scene.add(arctic); arctic.visible = false;
  const seaTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(41);
    for (let n = 0; n < 90; n++) { g.strokeStyle = r() < 0.5 ? 'rgba(20,60,100,0.45)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h, l = 20 + r() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); }
  }, [140, 140]);
  const seaMat = kit.mat(0x3f7fa6, { roughness: 0.3, metalness: 0.1, unique: true }); seaMat.map = seaTex;
  const snowTexDraw = (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(17);
    for (let n = 0; n < 190; n++) { g.fillStyle = r() < 0.7 ? 'rgba(120,145,170,0.2)' : 'rgba(90,110,130,0.26)'; const s = 2 + r() * 9; g.beginPath(); g.ellipse(r() * w, r() * h, s, s * 0.45, r() * 3, 0, 7); g.fill(); }
    for (let n = 0; n < 40; n++) { g.strokeStyle = 'rgba(110,135,160,0.25)'; g.lineWidth = 1 + r() * 1.5; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 50, y + (r() - 0.5) * 10); g.stroke(); }
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), seaMat); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; arctic.add(sea);
  const snowMat = kit.mat(0xe1e9f0, { unique: true }); snowMat.flatShading = true; snowMat.map = canvasTex(256, 256, snowTexDraw, [100, 4]);
  const flat = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), snowMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.5, z); m.receiveShadow = true; arctic.add(m); return m; };
  flat(2600, 100, 0, 90); flat(900, 700, 810, -310); flat(900, 700, -810, -310);

  // mountain profile
  const base = z => z >= 40 ? 0.6 : 0.6 + 235 * smooth(clamp01((40 - z) / 330));
  let lo = -300, hi = 40; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (base(m) > 130) lo = m; else hi = m; }
  const zE = Math.round((lo + hi) / 2);                 // where the slope reaches 130 m
  const BENCH = 30;
  const H = z => Math.max(base(z), z < zE - 1 ? -1e9 : z <= zE + BENCH ? 130 : 130 - 1.6 * (z - zE - BENCH));
  const zs = new Set([zE - 1, zE, zE + BENCH]); for (let z = 140; z >= -430; z -= 6) zs.add(z);
  const prof = [[140, -6]]; [...zs].sort((a, b) => b - a).forEach(z => prof.push([z, H(z)])); prof.push([-430, -6]);
  const noise = (x, z) => 5 * Math.sin(x * 0.045 + z * 0.031) + 3.5 * Math.sin(x * 0.1 - z * 0.064 + 1.3) + 1.6 * Math.sin(x * 0.21 + z * 0.17 + 0.7) + 0.8 * Math.sin(x * 0.5 - z * 0.43);
  const disp = (x, y, z) => {
    if (y <= 0.65) return y;
    const e = smooth(clamp01((350 - Math.abs(x)) / 130));
    const amp = clamp01((Math.abs(x - 3.5) - 12) / 30) * clamp01((Math.abs(z - (zE + 12)) - 20) / 25);
    const yy = y + amp * noise(x, z) * clamp01(y / 40);
    return 0.6 + (yy - 0.6) * e;
  };
  const groundY = (x, z) => disp(x, H(z), z);
  // cut face: rock strata with frozen veins
  const strata = canvasTex(512, 512, (g, w, h) => {
    const r = rng(77), cols = ['#6b5a4c', '#7c6a58', '#5d5048', '#8a7763', '#6f6152', '#574a42'];
    for (let y = 0, k = 0; y < h; k++) { const bh = 18 + r() * 46; g.fillStyle = cols[k % cols.length]; g.fillRect(0, y, w, bh); y += bh; }
    for (let n = 0; n < 420; n++) { g.fillStyle = r() < 0.6 ? 'rgba(40,30,25,0.55)' : 'rgba(200,190,170,0.5)'; const s = 4 + r() * 14; g.fillRect(r() * w, r() * h, s, s * (0.4 + r() * 0.6)); }
    g.strokeStyle = 'rgba(160,220,255,0.85)'; g.lineWidth = 5;
    for (let n = 0; n < 26; n++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (r() - 0.5) * 80; y += (r() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); }
  }, [1 / 70, 1 / 70]);
  const capMat = new THREE.MeshStandardMaterial({ map: strata, roughness: 1, emissive: 0x3d9bff, emissiveIntensity: 0 });
  const sideMat = kit.mat(0xd8e1ea, { unique: true }); sideMat.flatShading = true; sideMat.map = canvasTex(256, 256, snowTexDraw, [1 / 22, 1 / 22]);
  const groupA = new THREE.Group(), groupB = new THREE.Group(); arctic.add(groupA, groupB);
  groupA.add(mountainHalf(prof, -350, 0, 35, capMat, sideMat, disp));
  groupB.add(mountainHalf(prof, 0, 350, 35, capMat, sideMat, disp));
  // rocks on the slopes
  const rockGeo = new THREE.DodecahedronGeometry(1, 0), rockMat = kit.mat(0x5a5651, { unique: true }); rockMat.flatShading = true;
  const rr = rng(31);
  for (let n = 0; n < 240; n++) {
    const x = -330 + rr() * 660, z = 30 - rr() * 380; if (Math.abs(x - 3.5) < 26 && z > zE - 40) continue;
    const y = groundY(x, z); if (y < 3 || Math.abs(y - 130) < 2 && z > zE && z < zE + BENCH) continue;
    const m = new THREE.Mesh(rockGeo, rockMat); const s = 1.5 + rr() * 4.5; m.scale.set(s * (0.8 + rr() * 0.6), s * 0.6, s); m.position.set(x, y + s * 0.1, z); m.rotation.y = rr() * 6; m.castShadow = true;
    (x < 0 ? groupA : groupB).add(m);
  }
  // road along the bench
  kit.box(groupA, [200, 0.3, 8], 0x6b7178, [-100, 130, zE + 14]);
  kit.box(groupB, [200, 0.3, 8], 0x6b7178, [100, 130, zE + 14]);
  // town (Longyearbyen-style coloured houses) on the valley floor east of the ridge
  const town = new THREE.Group(); arctic.add(town);
  const hc = [0xd8402f, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xf4f1ea, 0x9b7fd1, 0xe86a5c], rh = rng(8);
  for (let n = 0; n < 70; n++) {
    const x = 390 + rh() * 300, z = -240 + rh() * 270;
    house(kit, town, [x, z], 10 + rh() * 10, 7 + rh() * 4, 4 + rh() * 5, hc[n % hc.length], 0x3d4650, (rh() < 0.5 ? 0 : Math.PI / 2) + (rh() - 0.5) * 0.2);
  }
  // airport runway on the coastal strip + a landing plane
  kit.box(arctic, [700, 0.2, 22], 0x5b6168, [-60, 0.5, 92]);
  for (let x = -400; x < 290; x += 24) kit.box(arctic, [10, 0.25, 1], 0xffffff, [x, 0.5, 92]);
  const plane = airplane(kit, arctic, 1.4);
  // snowmobiles
  const sleds = [];
  for (let n = 0; n < 8; n++) { const g = new THREE.Group(); arctic.add(g); kit.box(g, [3, 1, 1.4], [0xd8402f, 0x2f6fb3, 0xf2c14e][n % 3], [0, 0.5, 0]); kit.person(g, [-0.3, 1.2, 0], 1.1); sleds.push({ g, z: -30 + n * 8, x0: n * 45, v: n % 2 ? 9 : -8 }); }
  // ice floes + far mountains
  const floes = [], rf = rng(12);
  for (let n = 0; n < 70; n++) { const s = 6 + rf() * 22; const m = kit.box(arctic, [s, 0.8, s * (0.5 + rf() * 0.6)], 0xf4f8fb, [0, 0, 0], { center: true }); m.rotation.y = rf() * 3; floes.push({ m, x: -500 + rf() * 1100, z: 170 + rf() * 650, v: 1 + rf() * 2 }); }
  const peakMat = kit.mat(0xe9eff4, { unique: true }); peakMat.flatShading = true;
  for (const [x, z, r, h] of [[-600, 950, 260, 260], [-100, 1000, 300, 300], [400, 980, 240, 240], [850, 900, 260, 280], [-900, -650, 300, 320], [-300, -760, 260, 300], [700, -800, 320, 340]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), peakMat); m.position.set(x, h / 2 - 2, z); m.receiveShadow = true; arctic.add(m);
  }

  // ---------- the vault ----------
  const PXc = 3.5;
  const portalMat = kit.mat(0xc2c6c7, { unique: true, transparent: true });
  const portal = new THREE.Group(); arctic.add(portal);
  kit.box(portal, [6.5, 8, 24], 0, [PXc, 130, zE + 8], { material: portalMat });
  kit.box(portal, [7.2, 12, 1.2], 0, [PXc, 130, zE + 20.6], { material: portalMat });
  const door = kit.box(portal, [3, 3.8, 0.3], 0x2b3036, [PXc, 130, zE + 21.3]);
  // the artwork: reflective triangles, mirrors and prisms on the front and roof
  const triGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 3);
  const artMats = [0, 1, 2].map(k => new THREE.MeshStandardMaterial({ color: [0xdfe9ee, 0xcfe0ea, 0xeef4f7][k], roughness: 0.25, metalness: 0.35, emissive: [0x7ff3ff, 0x9fffe0, 0xbfe8ff][k], emissiveIntensity: 0 }));
  const artLists = [[], [], []]; let ai = 0;
  for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) artLists[(ai++) % 3].push({ p: [PXc - 3.1 + c * 0.88 + (r % 2) * 0.44, 135.2 + r * 0.9, zE + 21.27], s: [1, 1, 1], rx: Math.PI / 2, r: 0, rz: (r + c) % 2 ? Math.PI : 0 });
  for (let r = 0; r < 26; r++) for (let c = 0; c < 6; c++) artLists[(ai++) % 3].push({ p: [PXc - 2.6 + c * 1.04 + (r % 2) * 0.5, 138.08, zE - 3.3 + r * 0.9], s: [1, 1, 1], r: (r + c) % 2 ? Math.PI : 0 });
  artLists.forEach((l, k) => instBoxes(portal, artMats[k], l, false, triGeo));
  const glowLight = new THREE.PointLight(0x8ff2ff, 0, 0, 2); glowLight.position.set(PXc, 141, zE + 40); arctic.add(glowLight);
  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(150,250,255,0.9)'); gr.addColorStop(1, 'rgba(150,250,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glowSprite.scale.set(16, 13, 1); glowSprite.position.set(PXc, 138, zE + 23); arctic.add(glowSprite); glowSprite.visible = false;

  // tunnel (inside half B), hall, three chambers
  const zT0 = zE - 4, TL = 108, zT1 = zT0 - TL;
  const tunMat = kit.mat(0xd9dcde, { unique: true });
  const coverMat = kit.mat(0xcfd3d6, { unique: true, transparent: true });
  const lightMat = kit.mat(0xffffff, { unique: true, emissive: 0xfff4d6, emissiveIntensity: 1.2 });
  const segs = [], NS = 18, SL = TL / NS;
  const noCast = o => { o.traverse(m => { if (m.isMesh) m.castShadow = false; }); return o; };
  for (let k = 0; k < NS; k++) {
    const g = new THREE.Group(); arctic.add(g); const zc = zT0 - (k + 0.5) * SL;
    kit.box(g, [5.8, 0.4, SL], 0, [PXc, 129.6, zc], { material: tunMat });
    kit.box(g, [0.4, 5.6, SL], 0, [PXc - 2.7, 129.6, zc], { material: tunMat });
    kit.box(g, [0.4, 5.6, SL], 0, [PXc + 2.7, 129.6, zc], { material: coverMat });
    kit.box(g, [5.8, 0.4, SL], 0, [PXc, 135.2, zc], { material: coverMat });
    kit.box(g, [0.6, 0.15, SL * 0.7], 0, [PXc, 135.05, zc], { material: lightMat });
    noCast(g); segs.push({ g, zc }); g.visible = false;
  }
  const hall = new THREE.Group(); arctic.add(hall);
  const HX0 = PXc - 2.9, HX1 = 47, HZ0 = zT1, HZ1 = zT1 - 9;
  kit.box(hall, [HX1 - HX0, 0.4, 9], 0, [(HX0 + HX1) / 2, 129.6, (HZ0 + HZ1) / 2], { material: tunMat });
  kit.box(hall, [HX1 - HX0, 0.4, 9], 0, [(HX0 + HX1) / 2, 135.6, (HZ0 + HZ1) / 2], { material: coverMat });
  kit.box(hall, [0.4, 6, 9], 0, [HX1, 129.6, (HZ0 + HZ1) / 2], { material: coverMat });
  noCast(hall); hall.visible = false;
  const CH = [12, 26, 40].map(x => ({ x }));
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const boxCols = [0x2b2f36, 0x3e6fb0, 0xd8402f, 0xe9e2d4, 0x5aa36a, 0x8a929a, 0xf2c14e].map(c => new THREE.Color(c));
  const rb = rng(55);
  CH.forEach((c, k) => {
    const g = new THREE.Group(); arctic.add(g); c.g = g; g.position.set(c.x, 129.6, HZ1);   // pivot at floor/front for pop-in
    const zc = -13.5;
    kit.box(g, [9.5, 0.4, 27], 0, [0, 0, zc], { material: tunMat });
    kit.box(g, [0.4, 6.4, 27], 0, [-4.95, 0, zc], { material: k === 0 ? tunMat : coverMat });
    kit.box(g, [0.4, 6.4, 27], 0, [4.95, 0, zc], { material: coverMat });
    kit.box(g, [9.5, 6.4, 0.4], 0, [0, 0, -27], { material: tunMat });
    kit.box(g, [9.5, 0.4, 27], 0, [0, 6.2, zc], { material: coverMat });
    for (let q = 0; q < 4; q++) kit.box(g, [0.5, 0.12, 24], 0, [(q - 1.5) * 2, 6.05, zc], { material: lightMat });
    // racks + seed boxes along both long walls
    const racks = [], posts = [], bx = [];
    for (const s of [-1, 1]) {
      const rx = s * 3.85;
      for (const y of [0.3, 1.25, 2.2, 3.15, 4.1]) racks.push({ p: [rx, y, zc], s: [1.6, 0.08, 25] });
      for (let z = -1; z > -27; z -= 3) posts.push({ p: [rx + s * 0.75, 2.4, z], s: [0.12, 4.8, 0.12] }, { p: [rx - s * 0.75, 2.4, z], s: [0.12, 4.8, 0.12] });
      for (const y of [0.3, 1.25, 2.2, 3.15, 4.1]) for (let z = -1.5; z > -26.2; z -= 0.72) if (rb() < 0.88) bx.push({ p: [rx, y + 0.34, z], s: [1.3, 0.6, 0.62] });
    }
    instBoxes(g, kit.mat(0x9aa4ae), racks, false); instBoxes(g, kit.mat(0x6e7780), posts, false);
    const im = instBoxes(g, kit.mat(0xffffff, { unique: true }), bx, false, boxGeo);
    bx.forEach((_, i) => im.setColorAt(i, boxCols[Math.floor(rb() * boxCols.length)])); im.instanceColor.needsUpdate = true;
    noCast(g); g.visible = false;
  });
  // cooling plant (first in the tunnel, later moved into its own building) + cold pipe
  const plant = new THREE.Group(); arctic.add(plant);
  kit.box(plant, [2.2, 2.6, 5], 0x5f8fb3, [0, 0, 0]);
  const fans = []; for (const dz of [-1.3, 1.3]) { const f = new THREE.Group(); f.position.set(0, 2.7, dz); plant.add(f); kit.box(f, [1.8, 0.1, 0.3], 0x222222, [0, 0, 0], { center: true }); kit.box(f, [0.3, 0.1, 1.8], 0x222222, [0, 0, 0], { center: true }); fans.push(f); }
  noCast(plant); plant.visible = false;
  const plantIn = new THREE.Vector3(PXc + 1.2, 129.8, zE - 18);
  const pipeMat = kit.mat(0x8fd3ff, { unique: true, emissive: 0x3aa0ff, emissiveIntensity: 0.2 });
  const pipes = [kit.rod(arctic, [PXc + 1.2, 132.4, zE - 18], [PXc + 1.2, 134.4, zE - 21], 0.22, 0, { material: pipeMat }),
    kit.rod(arctic, [PXc + 1.2, 134.4, zE - 21], [PXc + 1.2, 134.4, zT1 - 4], 0.22, 0, { material: pipeMat }),
    kit.rod(arctic, [PXc + 1.2, 134.4, zT1 - 4], [42, 134.4, zT1 - 4], 0.22, 0, { material: pipeMat })];
  const pipePath = [new THREE.Vector3(PXc + 1.2, 134.4, zE - 21), new THREE.Vector3(PXc + 1.2, 134.4, zT1 - 4), new THREE.Vector3(42, 134.4, zT1 - 4)];
  const coldPulses = []; for (let n = 0; n < 14; n++) coldPulses.push(kit.box(arctic, [0.7, 0.7, 0.7], 0, [0, 0, 0], { center: true, material: kit.mat(0xbfe9ff, { unique: true, emissive: 0x5ec8ff, emissiveIntensity: 1.5 }) }));
  const pathAt = u => { const L1 = pipePath[0].distanceTo(pipePath[1]), L2 = pipePath[1].distanceTo(pipePath[2]), d = u * (L1 + L2); return d < L1 ? pipePath[0].clone().lerp(pipePath[1], d / L1) : pipePath[1].clone().lerp(pipePath[2], (d - L1) / L2); };
  // tunnel boring machine
  const drill = new THREE.Group(); arctic.add(drill);
  const dBody = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 7, 12), kit.mat(0xf2b632)); dBody.rotation.x = Math.PI / 2; dBody.position.z = 3.5; drill.add(dBody);
  const cutter = new THREE.Group(); drill.add(cutter);
  const cd = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.6, 8), kit.mat(0x555b61)); cd.rotation.x = Math.PI / 2; cutter.add(cd);
  for (let k = 0; k < 4; k++) { const b = kit.box(cutter, [5.4, 0.5, 0.8], 0x2b2f36, [0, 0, -0.4], { center: true }); b.rotation.z = k * Math.PI / 4; }
  const dust = []; for (let n = 0; n < 30; n++) dust.push(kit.box(arctic, [0.6, 0.6, 0.6], 0x8a7763, [0, 0, 0], { center: true }));
  drill.visible = false;
  // dimension rod for 130 m
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimRod = kit.rod(arctic, [PXc + 6, 0, zE + 26], [PXc + 6, 130, zE + 26], 0.9, 0, { material: dimMat });
  const dimTop = kit.box(arctic, [8, 0.8, 0.8], 0, [PXc + 6, 130, zE + 26], { center: true, material: dimMat });
  const dimBot = kit.box(arctic, [8, 0.8, 0.8], 0, [PXc + 6, 0, zE + 26], { center: true, material: dimMat });

  // chamber interior props: forklift + foil pouches dropping into an open box
  const C0 = CH[0];
  const fork = new THREE.Group(); arctic.add(fork);
  kit.box(fork, [1.6, 1.3, 2.4], 0xf2b632, [0, 0.3, 0]); kit.box(fork, [1.4, 1.2, 1.0], 0x2d3a46, [0, 1.6, 0.3]);
  kit.box(fork, [0.15, 4.4, 0.15], 0x444a50, [-0.6, 0.3, -1.3]); kit.box(fork, [0.15, 4.4, 0.15], 0x444a50, [0.6, 0.3, -1.3]);
  const forkLoad = new THREE.Group(); fork.add(forkLoad); kit.box(forkLoad, [1.3, 0.6, 0.65], 0x3e6fb0, [0, 0, -1.9]); kit.box(forkLoad, [1.2, 0.08, 1.2], 0x444a50, [0, -0.08, -1.9]);
  for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 10), kit.mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(s * 0.85, 0.35, z); fork.add(w); }
  fork.visible = false;
  const trolley = new THREE.Group(); arctic.add(trolley); trolley.position.set(C0.x + 2.2, 129.8, HZ1 - 15);
  kit.box(trolley, [1.4, 0.7, 1.0], 0x7d6a55, [0, 0.3, 0]); kit.box(trolley, [1.6, 0.1, 1.2], 0x444a50, [0, 0.2, 0]);
  const foilMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.6, roughness: 0.25 });
  const pouches = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.06), foilMat); trolley.add(m); pouches.push(m); }
  const seedsFall = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), kit.mat(0x8a6a3a)); trolley.add(m); seedsFall.push(m); }
  trolley.visible = false;

  // meltwater + ice (S15-S16)
  const dropMat = kit.mat(0x5fb8ff, { unique: true, emissive: 0x2a7fd0, emissiveIntensity: 0.5 });
  const drops = []; for (let n = 0; n < 70; n++) drops.push(kit.box(arctic, [0.5, 0.3, 0.7], 0, [0, 0, 0], { center: true, material: dropMat }));
  const snowPatches = []; const rs = rng(3);
  for (let n = 0; n < 26; n++) { const x = PXc - 22 + rs() * 44, z = zE + 2 + rs() * 26; if (Math.abs(x - PXc) < 4.5 && z < zE + 21) continue; snowPatches.push(kit.box(arctic, [2 + rs() * 4, 0.5, 2 + rs() * 3], 0xffffff, [x, 130.1, z])); }
  const iceMat = kit.mat(0x5fb8ff, { unique: true, emissive: 0x3fb0ff, emissiveIntensity: 0.6 });
  const iceSheet = kit.box(arctic, [5.4, 0.7, 1], 0, [PXc, 129.85, 0], { material: iceMat }); iceSheet.visible = false;
  // upgrade (S17): watertight concrete tube, ditches, service building
  const tubeMat = kit.mat(0x8f979c, { unique: true });
  const tube = new THREE.Group(); arctic.add(tube);
  kit.box(tube, [8.2, 0.8, 48], 0, [0, -0.8, 0], { material: tubeMat });
  kit.box(tube, [0.8, 9, 48], 0, [-3.7, -0.8, 0], { material: tubeMat });
  kit.box(tube, [0.8, 9, 48], 0, [3.7, -0.8, 0], { material: tubeMat });
  kit.box(tube, [8.2, 0.8, 48], 0, [0, 7.6, 0], { material: tubeMat });
  for (let k = 0; k < 8; k++) kit.box(tube, [8.6, 9.6, 0.5], 0x6f777c, [0, -1, -22 + k * 6.3]);
  tube.visible = false;
  const TUBE = new THREE.Vector3(PXc, 130, zE - 4);
  const ditches = [];
  for (const [dz, x0, x1] of [[-14, -60, 0], [-30, -70, 0]]) { const z = zE + dz, y = groundY(-20, z); const m = kit.box(arctic, [x1 - x0, 1.4, 2.6], 0x3c4248, [(x0 + x1) / 2, y - 0.5, z]); m.userData.x0 = x0; ditches.push(m); }
  const svc = new THREE.Group(); arctic.add(svc); svc.position.set(-24, 130, zE + 12);
  kit.box(svc, [13, 7, 10], 0x7d8b84, [0, 0, 0]); kit.box(svc, [3, 3.6, 0.3], 0x2b3036, [0, 0, 5.1]);
  const svcFans = []; for (const dx of [-3.5, 3.5]) { const f = new THREE.Group(); f.position.set(dx, 7.3, 0); svc.add(f); kit.box(f, [3.2, 0.15, 0.5], 0x222222, [0, 0, 0], { center: true }); kit.box(f, [0.5, 0.15, 3.2], 0x222222, [0, 0, 0], { center: true }); svcFans.push(f); }
  svc.visible = false;
  const svcPos = new THREE.Vector3(-24, 130, zE + 12);

  // Gus + bubbles + people
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), kit.mat(0x3a2f26)); seed.scale.set(1.6, 0.8, 0.8); seed.position.set(1.08, 1.12, 0); gus.add(seed);
  const guard = kit.person(arctic, [PXc + 2.2, 130, zE + 23.2], 1.5);
  const bubDeposit = kit.bubble(scene, 'Deposit?', [0, 0, 0], 1.5); bubDeposit.visible = false;
  const bubGus = kit.bubble(scene, 'Gulp!', [0, 0, 0], 1.5); bubGus.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bubNext.visible = false;
  const bubs = [bubSprout, bubDeposit, bubGus, bubNext];

  // falling snow (outdoor arctic shots)
  const flake = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const snow = snowfall(scene, 2600, 40, 0.3); snow.material.map = flake; snow.material.alphaTest = 0.05; snow.visible = false;

  // night sky
  const nightTex = canvasTex(2, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1633'); gr.addColorStop(0.6, '#24406b'); gr.addColorStop(1, '#3b5e86'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const auroraMat = new THREE.MeshBasicMaterial({ color: 0x5dffb0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const aurora = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 120, 24, 1), auroraMat); m.position.set(-100 + k * 140, 300 + k * 30, -600 - k * 60); arctic.add(m); aurora.push(m); }

  // ---------------- HUD labels (pinned to the frame, clear of the caption band at 42–58 % height) ----------------
  const HUD = [];
  const TOP = 0.72, BOT = -0.7;
  const L = (txt, fy, frac = 0.075, opt = {}) => { const o = kit.label(scene, txt, [0, 0, 0], 4, opt); HUD.push({ o, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const RED = { color: '#ffd2c8' }, ICE = { color: '#d7f3ff' };
  const lab = {
    crop: L("THE WORLD'S CROP SEEDS", TOP), cent: L('SAFE FOR CENTURIES', BOT),
    ware: L('CITY WAREHOUSE', TOP), warm: L('TOO WARM', BOT, 0.085, RED),
    freezer: L('GIANT FREEZER', TOP), black: L('BLACKOUT', BOT, 0.085, RED),
    flood: L('FLOOD', TOP, 0.085, RED), gone: L('BACKUP GONE', BOT, 0.085, RED),
    sval: L('SVALBARD', TOP, 0.09), arc: L('1300 km PAST THE ARCTIC CIRCLE', BOT, 0.06),
    perm: L('PERMAFROST -3 TO -4 °C', TOP, 0.07, ICE), nopow: L('NO POWER NEEDED', BOT),
    ice: L('ICE CAPS MELT?', TOP, 0.075, RED), m130: L('130 m ABOVE THE SEA', BOT),
    tun: L('100+ m TUNNEL', TOP), three: L('3 CHAMBERS', TOP), m18: L('-18 °C', BOT, 0.1, ICE),
    foil: L('DRIED + SEALED IN FOIL', TOP, 0.07), m45: L('4.5 MILLION SAMPLES', BOT, 0.075),
    late: L('LATE 2016', TOP), melt: L('MELTWATER', BOT, 0.085, ICE),
    froze: L('FROZE IN THE TUNNEL', TOP, 0.07, ICE), safe: L('SEEDS SAFE', BOT),
    wt: L('WATERTIGHT TUNNEL', TOP), dit: L('DRAINAGE DITCHES', TOP), svc: L('MACHINES MOVED OUT', BOT),
    art: L('STEEL · MIRRORS · PRISMS', TOP, 0.065, ICE),
    title: L('SVALBARD GLOBAL SEED VAULT', 0.74, 0.07), sub: L('LONGYEARBYEN · NORWAY · 2008', BOT, 0.05),
  };
  const showHud = (o, t, a, b) => { const v = a != null && t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.4, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };

  // key word times
  const tCent = at(/centur/i, 0, 2.5), tOut = at(/^out/i, T0(4), T0(4) + 2.7), tFlood = at(/flood/i, T0(5), T0(5) + 1.6), tGone = at(/gone/i, T0(5), T1(5) - 0.6);
  const tSval = at(/svalbard/i, T0(7), T0(7) + 1.9), t1300 = at(/1,?300|thirteen/i, T0(7), T0(7) + 2.6);
  const tPow = at(/power/i, T0(8), T0(8) + 2.8), t130 = at(/130|hundred/i, T0(9), T0(9) + 2.0), t100 = at(/100|hundred/i, T0(10), T0(10) + 1.6);
  const tThree = at(/three|^3/i, T0(11), T0(11) + 0.6), t18 = at(/18|eighteen/i, T0(11), T1(11) - 1.0), tCool = at(/cooling/i, T0(11), T0(11) + 1.8);
  const tSealed = at(/sealed/i, T0(13), T0(13) + 1.0), t45 = at(/4|four/i, T0(13) + 2, T0(13) + 4.3);
  const tEats = at(/eats/i, T0(14), T1(14) - 0.6), t2016 = at(/2016|twenty/i, T0(15), T0(15) + 1.2), tMelt = at(/meltwater/i, T0(15), T0(15) + 3.4);
  const tSeeds16 = at(/seeds/i, T0(16), T0(16) + 1.0), tWater = at(/watertight/i, T0(17), T0(17) + 0.9), tDitch = at(/ditches|drainage/i, T0(17), T0(17) + 2.4), tBld = at(/building/i, T0(17), T1(17) - 0.8);
  const tMach = at(/machinery|warm/i, T0(17), T0(17) + 3.4), tSteel = at(/steel/i, T0(18), T0(18) + 2.2);

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + sun.userData.gx, sun.position.y, z + 140); };
  sun.userData.gx = 0;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let nightOn = false;

  // ---------------- timeline ----------------
  on(t => {
    const inCity = t < T0(6);
    city.visible = inCity; arctic.visible = !inCity;
    const gk = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gk);
    // night (S18)
    const nk = t >= T0(18) - 0.01 && t < T0(19) ? prog(t, T0(18), 0.7) : 0;
    if (nk > 0.25) { if (!nightOn) { scene.background = nightTex; nightOn = true; } scene.fog.color.set(0x24406b); }
    else if (nightOn) { nightOn = false; setGolden(gk + 0.01); setGolden(gk); }
    const blackout = inCity && t >= tOut ? prog(t, tOut, 0.3) : 0;
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.8 * nk) * (1 - 0.35 * blackout);
    sun.intensity = 2.6 * (1 - 0.85 * nk) * (1 - 0.3 * blackout);
    auroraMat.opacity = 0.35 * nk; aurora.forEach((m, k) => { m.rotation.y = Math.sin(t * 0.4 + k) * 0.2; m.position.x = -100 + k * 140 + Math.sin(t * 0.6 + k * 2) * 30; });
    if (inCity) focusSun(CX + 20, 0); else focusSun(40, zE + 20);

    // ===== CITY =====
    if (inCity) {
      tractors.forEach(tr => { const x = tr.x0 + ((t * tr.v) % 90); tr.g.position.set(x, 0, tr.z); });
      packets.forEach((p, n) => {
        const u = ((t * 0.55 + p.ph) % 1), y = 34 * (1 - u) + 0.3;
        p.m.position.set(p.x + Math.sin(t * 2 + n) * 1.5, y, p.z + Math.cos(t * 1.7 + n) * 1.5);
        p.m.rotation.set(t * p.spin, t * p.spin * 0.7, n);
        p.m.visible = t < T0(1);
      });
      trucks.forEach(tr => { const x = -40 + ((((tr.x0 + tr.v * t) % 340) + 340) % 340); tr.g.position.set(x, 0, tr.lane); tr.g.rotation.y = tr.v > 0 ? 0 : Math.PI; });
      floodTex.offset.set(t * 0.05, t * 0.08);
      const fl = t >= T0(5) ? prog(t, T0(5) + 0.3, 2.4, ease.out) * 3.4 - 1 : -1; flood.position.y = fl;
      cars.forEach((c, n) => {
        const stop = t >= T0(5);
        const x = -40 + ((((c.x0 + c.v * (stop ? T0(5) : t)) % 340) + 340) % 340);
        c.c.position.set(x, Math.max(0, fl - 0.4) + (fl > 0.2 ? Math.sin(t * 3 + n) * 0.25 : 0), c.lane); c.c.rotation.y = (c.v > 0 ? 0 : Math.PI) + (fl > 0.2 ? Math.sin(t * 1.3 + n) * 0.3 : 0);
      });
      cityCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 30 + (((x0 - 30) + t * (1.6 + (n % 4) * 0.3)) % 110); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; });
      lampMat.emissiveIntensity = 1.2 * (1 - blackout);
      // warehouse (S1-S3) -> freezer (S4-S5)
      const whOn = t >= T0(1) && t < T0(4);
      wh.visible = whOn; const rise = prog(t, T0(1) + 0.15, 1.1, ease.back); wh.scale.y = Math.max(0.01, rise);
      const xr = t >= T0(3) ? prog(t, T0(3), 0.4) : 0;
      whMat.opacity = 1 - 0.78 * xr; whMat.depthWrite = xr < 0.5; whRoof.visible = xr < 0.5; whSign.visible = xr < 0.5; whDoors.forEach(d => (d.visible = xr < 0.5));
      crates.forEach(c => (c.visible = xr > 0.3)); worker.visible = xr > 0.3;
      sprouts.forEach((s, n) => {
        s.sp.visible = xr > 0.3; const w = prog(t, T0(3) + 0.4 + (n % 5) * 0.12, 1.4);
        s.sp.rotation.z = w * (n % 2 ? 1.2 : -1.2); s.sp.scale.setScalar(1 - 0.45 * w); s.m.color.setHex(0x5fbf4a).lerp(new THREE.Color(0x8a6a3a), w);
      });
      thermo.visible = whOn; kit.growRod(mercury, 0.25 + 0.75 * prog(t, T0(2) - 0.2, 1.4));
      heat.forEach((h, n) => { const u = ((t * 0.9 + n / heat.length) % 1); h.visible = t >= T0(2) && t < T0(4); h.position.set(WH.x - 22 + (n % 7) * 7.3, WH.h + 1 + u * 12, WH.z - 8 + Math.floor(n / 7) * 14); h.material.opacity = 0.7 * (1 - u); h.rotation.y = t + n; });
      pop(bubSprout, t, T0(3) + 0.9, T0(4)); bubSprout.position.set(CX + WH.x - 4, 3.6, WH.z + 13);
      const fzOn = t >= T0(4); fz.visible = fzOn; pylon.visible = fzOn;
      fz.scale.setScalar(Math.max(0.01, prog(t, T0(4) + 0.05, 0.7, ease.back)));
      fzGlowMat.emissiveIntensity = 1.4 * (1 - blackout);
      frost.forEach((f, n) => { const u = ((t * 0.6 + n / frost.length) % 1); f.visible = fzOn && blackout < 0.5; f.position.set(WH.x - 22 + (n * 7.7) % 44, 20 + u * 9, WH.z - 12 + (n * 5.3) % 26); f.rotation.set(t, t * 1.3, n); });
      pulses.forEach((p, n) => { const u = ((t * 0.8 + n / pulses.length) % 1); p.visible = fzOn && t < tOut; p.position.copy(cableA).lerp(cableB, u); });
      floaters.forEach((f, n) => { f.visible = fl > 0.3; f.position.set(WH.x - 30 + n * 9, fl + 0.6 + Math.sin(t * 2.5 + n) * 0.3, WH.z + 22 + (n % 3) * 4); f.rotation.set(Math.sin(t + n) * 0.3, t * 0.4 + n, 0); });
    }

    // ===== ARCTIC =====
    if (!inCity) {
      seaTex.offset.set(t * 0.012, t * 0.02);
      floes.forEach(f => f.m.position.set(f.x + Math.sin(t * 0.3 + f.z) * 3, 0.2, f.z + ((t * f.v) % 40)));
      sleds.forEach(s => { const x = 380 + ((((s.x0 + s.v * t) % 320) + 320) % 320); s.g.position.set(x, 0.5, s.z); s.g.rotation.y = s.v > 0 ? 0 : Math.PI; });
      // plane lands on the runway during S6-S7
      { const u = clamp01((t - T0(6)) / (T1(7) - T0(6) + 0.5)); const x = lerp(520, -220, u), y = Math.max(1.6, 70 * (1 - ease.out(clamp01(u / 0.75)))); plane.position.set(x, y, 92); plane.rotation.set(0, Math.PI, y > 2 ? -0.06 : 0); plane.visible = t < T0(8); }
      // the cut: half B slides away
      let off = 0;
      if (between(t, T0(8), T0(12))) off = 420 * prog(t, T0(8) + 0.15, 0.9, ease.inOut);
      if (between(t, T0(12), T0(14)) || between(t, T0(16), T0(18))) off = 420;
      groupB.position.x = off; groupB.visible = off < 400;
      const xray = between(t, T0(8), T0(12)) || between(t, T0(16), T0(18));
      coverMat.opacity = xray ? 0.18 : 1; coverMat.depthWrite = !xray;
      portalMat.opacity = between(t, T0(16), T0(18)) ? 0.25 : 1; portalMat.depthWrite = portalMat.opacity > 0.5;
      capMat.emissiveIntensity = between(t, T0(8), T0(9)) ? 0.12 + 0.12 * Math.sin((t - T0(8)) * 5) : 0;
      // sea level scare (S9)
      sea.position.y = between(t, T0(9), T0(10)) ? 7 * prog(t, T0(9) + 0.2, 1.6) : 0;
      const dimK = between(t, T0(9), T0(10)) ? prog(t, t130 - 0.3, 1.0, ease.out) : 0;
      dimRod.position.y = sea.position.y; kit.growRod(dimRod, dimK * (130 - sea.position.y) / 130);
      dimTop.visible = dimK > 0.98; dimBot.visible = dimK > 0.01; dimBot.position.y = sea.position.y;
      // drill (S10) and tunnel segments
      const dk = prog(t, T0(10) + 0.15, D(10) - 0.2, ease.inOut);
      const drZ = lerp(zT0 + 4, zT1 + 1, dk);
      drill.visible = between(t, T0(10), T0(11)); drill.position.set(PXc, 132.4, drZ - 3.5 - 0.0); cutter.rotation.z = t * 9;
      dust.forEach((d, n) => { const u = ((t * 1.7 + n / dust.length) % 1); d.visible = drill.visible; d.position.set(PXc + Math.sin(n * 2.4) * 3 * u * 1.4, 132.4 + Math.cos(n * 1.7) * 2.6 * u + u * 1.5, drZ - 3.8 + u * 5); d.rotation.set(t * 3, n, t); });
      segs.forEach(s => (s.g.visible = t >= T0(11) || (t >= T0(10) && s.zc > drZ - 1)));
      // hall + chambers (S11)
      hall.visible = t >= T0(11); hall.scale.x = 1;
      CH.forEach((c, k) => { const a = tThree + k * 0.3; c.g.visible = t >= a; c.g.scale.set(1, Math.max(0.01, prog(t, a, 0.5, ease.back)), 1); });
      // cooling plant: in the tunnel until the upgrade, then moved into the service building
      plant.visible = t >= tCool;
      const mv = prog(t, tMach, 1.6, ease.inOut);
      if (t < T0(17) || mv <= 0) plant.position.copy(plantIn);
      else { const door = v3(PXc + 1.2, 129.8, zE + 26); plant.position.copy(mv < 0.55 ? plantIn.clone().lerp(door, mv / 0.55) : door.clone().lerp(svcPos.clone().add(v3(0, 0, 7)), (mv - 0.55) / 0.45)); }
      plant.scale.setScalar(t >= tCool ? Math.max(0.01, prog(t, tCool, 0.4, ease.back)) : 0.01);
      fans.forEach(f => (f.rotation.y = t * 8)); svcFans.forEach(f => (f.rotation.y = t * 6));
      const pipesOn = t >= tCool + 0.2 && !(t >= tMach && t < T0(19));
      pipes.forEach(p => (p.visible = t >= tCool + 0.2));
      pipeMat.emissiveIntensity = t >= t18 && t < T0(12) ? 1.2 : 0.2;
      coldPulses.forEach((p, n) => { p.visible = pipesOn && between(t, tCool + 0.3, T0(12)); p.position.copy(pathAt((t * 0.35 + n / coldPulses.length) % 1)); });
      // chamber frost at -18
      const frostK = prog(t, t18, 0.6);
      tunMat.emissive = tunMat.emissive || new THREE.Color(); tunMat.emissive.setHex(0x6fc6ff); tunMat.emissiveIntensity = between(t, T0(11), T0(12)) ? 0.35 * frostK : 0;
      // interior (S12-13): forklift, trolley + pouches
      const inside = between(t, T0(12), T0(14));
      fork.visible = inside; trolley.visible = inside;
      if (inside) {
        const fu = prog(t, T0(12), T1(13) - T0(12), ease.linear);
        fork.position.set(C0.x - 0.2, 129.8, HZ1 - 6 - fu * 14); fork.rotation.y = 0;
        forkLoad.position.y = 0.6 + 2.6 * prog(t, T0(13) + 2.5, 2.0);
        pouches.forEach((p, n) => { const u = ((t - T0(12)) * 0.9 + n / pouches.length) % 1; p.position.set(Math.sin(n * 2.1) * 0.35, 0.95 + (1 - u) * 3.2, Math.cos(n * 1.3) * 0.25); p.rotation.set(t * 2 + n, t * 1.5, n); });
        seedsFall.forEach((s, n) => { const u = ((t - T0(12)) * 1.3 + n / seedsFall.length) % 1; s.position.set(Math.sin(n * 3.1) * 0.4, 0.95 + (1 - u) * 2.2, Math.cos(n * 2.3) * 0.3); });
      }
      // Gus deposit gag (S14)
      let gusOn = false; const gp = v3(PXc - 2.2, 130.05, zE + 24.5);
      seed.visible = between(t, T0(14), tEats + 0.15);
      if (between(t, T0(14), T0(15))) {
        gusOn = true; const k = prog(t, T0(14), 1.5, ease.out);
        gus.position.set(gp.x + lerp(-22, 0, k), gp.y + lerp(14, 0, k), gp.z + lerp(16, 0, k)); gus.rotation.set(0, 0, 0); gus.userData.flap(t, k < 0.98);
        if (t > tEats && t < tEats + 0.5) gus.rotation.z = -Math.sin((t - tEats) / 0.5 * Math.PI) * 0.5;
      } else if (t >= T0(20)) {
        gusOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out), top = v3(PXc + 1.0, 142.0, zE + 20.6);
        gus.position.set(top.x + lerp(-16, 0, k), top.y + lerp(10, 0, k), top.z + lerp(10, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      }
      gus.visible = gusOn; guard.visible = t >= T0(14) && t < T0(16);
      pop(bubDeposit, t, T0(14) + 1.7, tEats); bubDeposit.position.set(PXc + 2.6, 132.2, zE + 23.2);
      pop(bubGus, t, tEats + 0.05, T0(15)); bubGus.position.set(gp.x - 0.4, 132.4, gp.z);
      pop(bubNext, t, T0(20) + 1.0, 1e9); bubNext.position.set(PXc + 1.6, 144.6, zE + 20.6);
      // meltwater (S15) -> ice (S16)
      const warm = between(t, T0(15), T0(17)) ? 1 : 0;
      snowPatches.forEach((s, n) => { s.visible = t < T0(17) + 0.1 && !(groupB.position.x > 1 && s.position.x > 0); const m = warm ? 1 - 0.85 * prog(t, T0(15) + 0.3 + (n % 6) * 0.25, 2.5) : 1; s.scale.set(m, 1, m); });
      drops.forEach((d, n) => {
        d.visible = between(t, T0(15) + 0.2, T0(16) + 0.6);
        if (!d.visible) return;
        const side = n % 2 ? -1 : 1, x0 = PXc + side * (5 + (n % 5) * 1.2), u = ((t - T0(15)) * 0.32 + n / drops.length) % 1;
        let p;
        if (u < 0.45) { const k = u / 0.45, z = lerp(zE - 34, zE + 1, k); p = v3(x0, groundY(x0, z) + 0.35, z); }
        else if (u < 0.75) { const k = (u - 0.45) / 0.3; p = v3(x0, 130.35, lerp(zE + 1, zE + 23, k)); }
        else { const k = (u - 0.75) / 0.25; p = v3(lerp(x0, PXc, k), 130.35, zE + 23 - k * 4); }
        d.position.copy(p); d.rotation.y = n;
      });
      const iceL = between(t, T0(16), T0(18)) ? 15 * prog(t, T0(16) - 0.1, 1.2, ease.out) : 0;
      iceSheet.visible = iceL > 0.2; iceSheet.scale.z = Math.max(0.01, iceL); iceSheet.position.z = zE + 20.5 - iceL / 2;
      iceMat.color.setHex(0x3f9cff).lerp(new THREE.Color(0xa8e4ff), prog(t, T0(16) + 0.6, 0.8));
      // upgrade (S17)
      tube.visible = between(t, tWater, T0(18)); const tk = prog(t, tWater, 1.3, ease.out); tube.position.set(TUBE.x, TUBE.y, TUBE.z + lerp(70, 0, tk));
      ditches.forEach((d, n) => { const k = prog(t, tDitch + n * 0.3, 1.0, ease.out); d.visible = t >= tDitch; d.scale.x = Math.max(0.01, k); d.position.x = d.userData.x0 / 2 * k; });
      svc.visible = t >= tBld - 0.6; svc.scale.setScalar(Math.max(0.01, prog(t, tBld - 0.6, 0.5, ease.back)));
      // artwork glow (S18+)
      const glow = t >= T0(18) ? prog(t, T0(18) + 0.5, 1.2) : 0;
      artMats.forEach((m, k) => (m.emissiveIntensity = glow * (0.7 + 0.45 * Math.sin(t * 3.2 + k * 2.1))));
      glowLight.intensity = glow * (t < T0(19) ? 900 : 350); glowSprite.visible = glow > 0.02; glowSprite.material.opacity = glow * (t < T0(19) ? 0.55 : 0.2);
    }

    // ===== HUD =====
    showHud(lab.crop, t, 0.35, T1(0)); showHud(lab.cent, t, tCent, T1(0) + 0.1);
    showHud(lab.ware, t, T0(1) + 0.4, T0(2)); showHud(lab.warm, t, T0(2), T0(4));
    showHud(lab.freezer, t, T0(4) + 0.3, tFlood); showHud(lab.black, t, tOut, T0(5) + 0.9);
    showHud(lab.flood, t, tFlood, T0(6)); showHud(lab.gone, t, tGone, T0(6));
    showHud(lab.sval, t, tSval, T0(8)); showHud(lab.arc, t, t1300, T0(8));
    showHud(lab.perm, t, T0(8) + 0.9, T0(9)); showHud(lab.nopow, t, tPow, T0(9));
    showHud(lab.ice, t, T0(9) + 0.2, T0(10)); showHud(lab.m130, t, t130, T0(10));
    showHud(lab.tun, t, t100, T0(11)); showHud(lab.three, t, tThree, T0(12)); showHud(lab.m18, t, t18, T0(12));
    showHud(lab.foil, t, tSealed, T0(14)); showHud(lab.m45, t, t45, T0(14));
    showHud(lab.late, t, t2016, T0(16)); showHud(lab.melt, t, tMelt, T0(16));
    showHud(lab.froze, t, T0(16) + 0.4, T0(17)); showHud(lab.safe, t, tSeeds16, T0(17));
    showHud(lab.wt, t, tWater, tDitch); showHud(lab.dit, t, tDitch, T0(18)); showHud(lab.svc, t, tMach, T0(18));
    showHud(lab.art, t, tSteel, T0(19));
    showHud(lab.title, t, T0(19) + 0.6, T0(20) + 0.6); showHud(lab.sub, t, T0(19) + 1.1, T0(20) + 0.6);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const E = zE;
  // S0: low and fast over the crop rows while seed packets rain down
  dir.follow(0, (t, u) => { const k = u; const x = lerp(CX - 250, CX - 92, k), z = lerp(26, 10, k); return { pos: [x, 3.2 + 3 * k, z], look: [x + 30, 2 + 3 * k, z - 9] }; });
  // S1-S2: street level past the trucks to the warehouse thermometer
  dir.add({ t0: T0(1), from: { pos: [CX + 20, 5, 70], look: [CX + 80, 7, -10] }, to: { pos: [CX + 104, 9, 34], look: [CX + 98, 7, 5] }, push: 0.05, drift: 0.2 });
  // S3: x-ray into the warehouse
  dir.add({ t0: T0(3), from: { pos: [CX + 30, 24, 44], look: [CX + 80, 2, -10] }, to: { pos: [CX + 62, 13, 22], look: [CX + 80, 3, -8] } });
  // S4-S5: orbit the freezer (blackout, then flood)
  dir.add({ t0: T0(4), orbit: { center: [CX + WH.x, 0, WH.z], radius: 66, radius2: 52, height: 30, height2: 15, a0: 1.4, a1: -1.3, lookY: 9 }, ease: ease.linear, push: 0 });
  // S6-S7: race north over the ice floes to Svalbard
  dir.follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(200, 500, k), lerp(9, 75, k), lerp(760, 250, k)], look: [lerp(190, 230, k), lerp(6, 50, k), lerp(560, -110, k)] }; });
  // S8: cut the mountain open
  dir.add({ t0: T0(8), from: { pos: [250, 200, 40], look: [0, 125, E - 20] }, to: { pos: [120, 165, E + 10], look: [0, 125, E - 30] }, push: 0.05, drift: 0.25 });
  // S9: side view, sea level, 130 m
  dir.add({ t0: T0(9), from: { pos: [250, 112, 140], look: [0, 70, E + 60] }, to: { pos: [140, 104, 70], look: [0, 80, E + 40] }, drift: 0.5 });
  // S10: follow the tunnel borer
  dir.follow(T0(10), (t, u) => { const z = lerp(zT0 + 4, zT1 + 1, prog(t, T0(10) + 0.15, D(10) - 0.2, ease.inOut)); return { pos: [PXc + 24 - 6 * u, 146 - 4 * u, z + 22 - 6 * u], look: [PXc - 1, 131.5, z - 6] }; });
  // S11: orbit the hall and the three chambers
  dir.add({ t0: T0(11), orbit: { center: [26, 130, HZ1 - 12], radius: 62, radius2: 44, height: 42, height2: 22, a0: 1.25, a1: 0.45, lookY: 1 }, push: 0 });
  // S12-S13: inside a chamber, down the aisle
  dir.follow(T0(12), (t, u) => { const k = ease.inOut(u), z = lerp(HZ1 + 2, HZ1 - 11, k); return { pos: [C0.x + lerp(1.8, 2.6, k), lerp(134.6, 132.6, k), z], look: [C0.x - lerp(0.6, 0.2, k), lerp(131.6, 130.9, k), z - 9] }; });
  // S14: Gus at the door
  dir.add({ t0: T0(14), from: { pos: [PXc + 18, 138, E + 42], look: [PXc - 1, 131.8, E + 23] }, to: { pos: [PXc - 7, 133, E + 33], look: [PXc - 1.2, 131.5, E + 24] }, push: 0.05, drift: 0.5 });
  // S15: meltwater on the slope
  dir.add({ t0: T0(15), from: { pos: [PXc + 44, 150, E + 50], look: [PXc, 134, E - 6] }, to: { pos: [PXc - 24, 146, E + 46], look: [PXc, 133, E + 2] }, drift: 0.4 });
  // S16: x-ray: the water froze in the tunnel mouth
  dir.add({ t0: T0(16), from: { pos: [PXc + 40, 154, E + 44], look: [PXc, 130, E + 6] }, to: { pos: [PXc + 26, 146, E + 30], look: [PXc, 130, E + 8] }, drift: 0.5 });
  // S17: the upgrade
  dir.add({ t0: T0(17), from: { pos: [PXc + 80, 178, E + 95], look: [-8, 133, E + 2] }, to: { pos: [PXc + 48, 158, E + 62], look: [-10, 133, E + 4] }, drift: 0.3 });
  // S18: polar night, glowing entrance
  dir.add({ t0: T0(18), from: { pos: [PXc + 40, 136, E + 90], look: [PXc, 152, E + 5] }, to: { pos: [PXc - 12, 136, E + 46], look: [PXc, 140, E + 18] }, drift: 0.6 });
  // S19: golden-hour reveal
  dir.add({ t0: T0(19), from: { pos: [-95, 185, E + 190], look: [0, 130, E] }, to: { pos: [PXc + 40, 146, E + 66], look: [PXc, 137, E + 16] }, ease: ease.inOut, push: 0, drift: 0.6 });
  // S20: Gus on the roof of the portal
  dir.add({ t0: T0(20), from: { pos: [PXc + 14, 146, E + 34], look: [PXc + 1, 142.6, E + 20.6] }, to: { pos: [PXc + 7, 144.4, E + 27.5], look: [PXc + 1, 142.8, E + 20.6] }, drift: 1.4, push: 0.15 });

  // HUD placement + caption-band guard for bubbles + snow around the camera (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 6, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, asp = bs.x / bs.y;
      let want = frac * 2 * half; if (want * asp > 1.76 * half) want = 1.76 * half / asp;
      want *= o.userData.k; o.scale.set(want * asp, want, 1);
    }
    bubs.forEach(b => { if (b.visible) bandGuard(camera, b); });
    const outdoorArctic = t >= T0(6) && !between(t, T0(12), T0(14)) && !between(t, T0(10), T0(12));
    snow.visible = outdoorArctic; if (outdoorArctic) snow.userData.update(t, camera.position, between(t, T0(14), T0(15)) ? 7 : 3);
    return i;
  };

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), T0(5), T0(6), at(/svalbard/i, T0(7)), t1300, at(/three|^3/i, T0(8)), t130, t100, tThree, t18, T0(12), t45, tEats, t2016, T0(17), tSteel, T0(19) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.35, tCent, T0(1) + 0.4, T0(2), T0(3) + 0.9, T0(4) + 0.3, tFlood, tGone, tSval, t1300, T0(8) + 0.9, tPow, t130, t100, tThree, t18, tSealed, t45, T0(14) + 1.5, tEats + 0.05, t2016, tMelt, T0(16) + 0.4, tWater, tDitch, tBld, tSteel, T0(19) + 0.6, T0(20) + 1.0]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tOut, type: 'thud' }, { t: T0(4) + 0.1, type: 'thud' }, { t: T0(8) + 0.3, type: 'thud' }, { t: T1(10) - 0.3, type: 'thud' }, { t: t18, type: 'ding' }, { t: tEats, type: 'ding' }, { t: T0(16) + 0.6, type: 'ding' }, { t: T0(18) + 0.6, type: 'ding' });

  // framing checks: close shots must not be blocked by the mountain or the portal
  scene.updateMatrixWorld(true);
  const occ = []; [groupA, groupB, portal].forEach(g => g.traverse(o => { if (o.isMesh) occ.push(o); }));
  [[[PXc - 7, 133, E + 33], [PXc - 2.2, 131, E + 24.5]], [[PXc + 7, 144.4, E + 27.5], [PXc + 1, 142.6, E + 20.6]], [[PXc + 26, 142, E + 40], [PXc + 8, 136, E + 2]], [[PXc - 12, 136, E + 46], [PXc, 138, E + 21.5]]]
    .forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 1)) console.error(`seed-vault: shot check ${n} blocked`); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`seed-vault: zE=${zE}, tunnel ${TL} m, end ${timing.duration.toFixed(1)} s`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}

// Burj Khalifa — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x = east, z = south. Tower at the origin, heights compressed ~0.435 (828 m -> 360 units).
// Burj Lake to the south (z 72..160), the approach road at x ≈ 52, Sheikh Zayed Road along z ≈ -230.
// Underground cut-away uses an exaggerated 1 unit ≈ 1 m scale.
import { withFollow, glassTexture, texBoxGeo, texCylGeo, instBoxes, palm, mixer, hexPrism } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after, dflt) => (Wd.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? dflt;
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  scene.fog.near = 420; scene.fog.far = 1500;

  // tower dimensions
  const TH = 360, Hb = 262, NT = 27, tH = Hb / NT, rc = 10, W = 16, L0 = 40, SHAFT = 24;
  const wingA = j => -Math.PI / 2 + j * 2 * Math.PI / 3;        // wing 0 points north (-z), wings 1/2 to SE / SW
  const dirW = j => [Math.cos(wingA(j)), Math.sin(wingA(j))];
  const steps = (j, k) => Math.floor((k + 1 + j) / 3);
  const Lfin = (j, k) => L0 - (L0 - rc - 2) * steps(j, k) / 9.4;

  // ---------------- ground, lake, roads ----------------
  const SAND = 0xe7d2a6, ASPH = 0x5f6368, PAVE = 0xd8cdb8;
  const pl = (x0, z0, x1, z1, y, c) => kit.plane(scene, [x1 - x0, z1 - z0], c, [(x0 + x1) / 2, y, (z0 + z1) / 2]);
  kit.water(scene, [3000, 3000], [0, -0.7, 0]);
  const LK = [-170, 72, 170, 160];
  pl(-1500, -1500, 1500, LK[1], 0, SAND); pl(-1500, LK[3], 1500, 1500, 0, SAND);
  pl(-1500, LK[1], LK[0], LK[3], 0, SAND); pl(LK[2], LK[1], 1500, LK[3], 0, SAND);
  const park = kit.plane(scene, [150, 120], 0x9ccf7a, [-40, 0.03, 4]);
  pl(-160, 60, 160, 72, 0.05, PAVE);                                 // lakeside promenade
  pl(46, -600, 58, 60, 0.06, ASPH);                                  // approach road
  pl(-1500, -242, 1500, -218, 0.06, ASPH);                           // Sheikh Zayed Road
  const dash = [];
  for (let z = -596; z < 56; z += 8) dash.push({ p: [52, 0.09, z], s: [0.3, 0.02, 4] });
  for (let x = -1000; x < 1000; x += 9) for (const z of [-236, -230, -224]) dash.push({ p: [x, 0.09, z], s: [4, 0.02, z === -230 ? 0.6 : 0.3] });
  instBoxes(scene, kit.mat(0xffffff), dash, false);
  const lot = pl(-36, -36, 36, 36, 0.08, 0xc9a46c);
  const cones = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; cones.push(kit.box(scene, [0.8, 1.4, 0.8], 0xff6b3d, [Math.cos(a) * 34, 0, Math.sin(a) * 34])); }
  // palms along the approach road and promenade
  const palms = [];
  for (let z = -560; z < 50; z += 13) for (const x of [42, 62]) palms.push(palm(kit, scene, [x, 0, z + (x > 50 ? 6 : 0)], 1.5, z * 0.3 + x));
  for (let x = -150; x < 160; x += 16) palms.push(palm(kit, scene, [x, 0, 58], 1.4, x));
  // dunes far out
  const rD = rng(9);
  for (let n = 0; n < 40; n++) { const a = rD() * Math.PI * 2, r = 700 + rD() * 500; const d = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xe2c48e)); d.scale.set(60 + rD() * 80, 10 + rD() * 18, 40 + rD() * 50); d.position.set(Math.cos(a) * r, -2, Math.sin(a) * r); d.rotation.y = rD() * 3; d.receiveShadow = true; scene.add(d); }

  // ---------------- city (instanced) ----------------
  const rC = rng(828), A = [], B = [], G = [];
  for (let x = -900; x < 900; x += 30) for (const side of [-1, 1]) {           // towers lining Sheikh Zayed Road
    if (rC() > 0.85 || Math.abs(x - 52) < 40) continue;
    const z = -230 + side * (32 + rC() * 14), w = 16 + rC() * 10, h = 40 + Math.pow(rC(), 1.5) * 110;
    (rC() > 0.5 ? A : B).push({ p: [x, h / 2, z], s: [w, h, w] });
    for (let y = 5; y < h - 3; y += 5) G.push({ p: [x, y, z], s: [w + 0.4, 1.5, w + 0.4] });
  }
  for (let x = -700; x < 700; x += 26) for (let z = -560; z < 600; z += 26) {    // low-rise downtown
    const cx = x + rC() * 6, cz = z + rC() * 6;
    if (Math.abs(cz + 230) < 60) continue;
    if (cx > -190 && cx < 190 && cz > -80 && cz < 180) continue;               // park, lake
    if (Math.abs(cx - 52) < 32) continue;                                      // approach road
    if (rC() > 0.75) continue;
    const near = Math.hypot(cx, cz) < 420, h = 8 + Math.pow(rC(), 2.2) * (near ? 55 : 25), w = 12 + rC() * 8;
    (rC() > 0.5 ? A : B).push({ p: [cx, h / 2, cz], s: [w, h, w] });
    if (h > 20) for (let y = 4; y < h - 2; y += 4.5) G.push({ p: [cx, y, cz], s: [w + 0.4, 1.3, w + 0.4] });
  }
  const cityG = new THREE.Group(); scene.add(cityG);
  instBoxes(cityG, kit.mat(0xe3d6c0), A); instBoxes(cityG, kit.mat(0xc2c8cc), B); instBoxes(cityG, kit.mat(0x7d9cae, { roughness: 0.35 }), G, false);

  // ---------------- traffic, people ----------------
  const CC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0xffffff, 0x6cc3a0, 0x9b7fd1, 0x3a3f47];
  const vehicles = [];
  [[49, 1, 16], [55, -1, 14]].forEach(([x, d, v], li) => { for (let n = 0; n < 16; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n + li * 3) % 7]), ax: 'z', c: x, d, v: v + (n % 3) * 2, o: n * 41 + li * 17, L: 660, s0: -600 }); });
  [[-239, 1, 22], [-233, 1, 25], [-227, -1, 24], [-221, -1, 20]].forEach(([z, d, v], li) => { for (let n = 0; n < 18; n++) vehicles.push({ g: kit.car(scene, [0, 0, 0], CC[(n * 2 + li) % 7]), ax: 'x', c: z, d, v: v + (n % 3), o: n * 70 + li * 29, L: 1300, s0: -650 }); });
  const rW = rng(77), walkers = [];
  for (let n = 0; n < 50; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: 62 + rW() * 8, x0: rW() * 320, v: (rW() > 0.5 ? 1 : -1) * (1.1 + rW() * 0.6) });
  // lake fountain jets
  const jets = []; for (let n = 0; n < 24; n++) { const x = -110 + n * 9.5, z = 112 + Math.sin(n * 0.7) * 14; jets.push(kit.rod(scene, [x, -0.5, z], [x, 30, z], 0.45, 0, { material: mk(0xffffff, { transparent: true, opacity: 0.85, emissive: 0xffffff, emissiveIntensity: 0.4 }) })); }

  // ---------------- the plain box (S1–S9) ----------------
  const glassTex = glassTexture();
  const boxMat = mk(0xffffff, { roughness: 0.3, metalness: 0.25, transparent: true }); boxMat.map = glassTex;
  const boxGeo = texBoxGeo(64, TH, 64, 5, 4.5); boxGeo.translate(0, TH / 2, 0);
  const boxG = new THREE.Group(); scene.add(boxG);
  const boxM = new THREE.Mesh(boxGeo, boxMat); boxM.castShadow = boxM.receiveShadow = true; boxG.add(boxM);

  // ---------------- the Y tower ----------------
  const yG = new THREE.Group(); scene.add(yG); yG.visible = false;
  const wingMat = mk(0xffffff, { roughness: 0.28, metalness: 0.3, transparent: true, emissive: 0xffb36b, emissiveIntensity: 0 }); wingMat.map = glassTex;
  const finMat = mk(0xdfe4e8, { roughness: 0.4, metalness: 0.4, transparent: true });
  const tiers = [];
  for (let k = 0; k < NT; k++) {
    const y0 = k * tH, row = [];
    for (let j = 0; j < 3; j++) {
      const g = texBoxGeo(1, tH - 0.15, W, 4, 3.4, y0); g.translate(0.5, (tH - 0.15) / 2, 0);
      const bx = new THREE.Mesh(g, wingMat); bx.position.y = y0; bx.rotation.y = -wingA(j); bx.castShadow = bx.receiveShadow = true; yG.add(bx);
      const nose = new THREE.Mesh(texCylGeo(W / 2, tH - 0.15, 14, 3.4, y0), wingMat); nose.castShadow = true; yG.add(nose);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1, 0.7, W + 0.6), finMat); fin.geometry.translate(0.5, 0, 0); fin.position.y = y0 + tH - 0.2; fin.rotation.y = -wingA(j); yG.add(fin);
      row.push({ bx, nose, fin, j, k, y0, L: rc });
    }
    tiers.push(row);
  }
  const setL = (o, L) => {
    o.L = L;
    const [dx, dz] = dirW(o.j);
    o.bx.scale.x = L; o.fin.scale.x = L;
    o.nose.position.set(dx * L, o.y0 + (tH - 0.15) / 2, dz * L);
  };
  tiers.flat().forEach(o => { o.bx.scale.x = 0.5; setL(o, rc); });
  const coreGlass = new THREE.Mesh(hexPrism(rc, Hb), wingMat); coreGlass.castShadow = true; yG.add(coreGlass);
  const shaftM = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.5, SHAFT, 12), wingMat); shaftM.position.y = Hb + SHAFT / 2; shaftM.castShadow = true; yG.add(shaftM);
  // x-ray parts: concrete core + buttress walls
  const coreX = new THREE.Mesh(hexPrism(rc * 0.8, Hb), mk(0xff8a3d, { emissive: 0xff6a1a, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 })); yG.add(coreX); coreX.visible = false;
  const butt = [0, 1, 2].map(j => { const g = new THREE.BoxGeometry(1, Hb * 0.97, 1.6); g.translate(0.5, Hb * 0.97 / 2, 0); const m = new THREE.Mesh(g, mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.6, transparent: true, opacity: 0.95 })); m.rotation.y = -wingA(j); m.position.y = 0; m.scale.x = L0 - 4; m.visible = false; yG.add(m); return m; });
  // spire
  const spireG = new THREE.Group(); yG.add(spireG);
  const SP0 = Hb + 6, SPL = TH - SP0;
  const spMat = mk(0xe6ebef, { roughness: 0.3, metalness: 0.6, emissive: 0xffe08a, emissiveIntensity: 0 });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 5.2, SPL, 10), spMat); spire.position.y = SP0 + SPL / 2; spire.castShadow = true; spireG.add(spire);
  for (let n = 0; n < 7; n++) { const y = SP0 + 8 + n * 9, r = 5.2 - (4.7 * (y - SP0) / SPL); const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.5, r + 0.5, 1.2, 10), spMat); ring.position.y = y; spireG.add(ring); }
  // flower (S9)
  const flower = new THREE.Group(); flower.position.y = Hb + 40; yG.add(flower); flower.visible = false;
  const petalM = mk(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (let n = 0; n < 6; n++) { const a = wingA(0) + n * Math.PI / 3 + (n % 2 ? 0.0 : 0); const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), petalM); const len = n % 2 ? L0 * 0.55 : L0 * 1.05; p.scale.set(len / 2, 1.2, n % 2 ? 4 : 6); p.position.set(Math.cos(a) * len / 2, 0, Math.sin(a) * len / 2); p.rotation.y = -a; flower.add(p); }
  const stamen = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 10), mk(0xf2c14e)); flower.add(stamen);
  // crane on top during construction (S13–S15)
  const crn = kit.crane(scene, [0, 0], 24, 34); crn.group.position.y = Hb; crn.group.visible = false;
  // concrete pump line + blob
  const pipeX = rc * 0.45;
  const pipe = kit.rod(yG, [pipeX, 0, 2], [pipeX, Hb + 2, 2], 0.9, 0, { material: mk(0x9aa3ab, { emissive: 0x444444, emissiveIntensity: 0.3 }) }); pipe.visible = false;
  const blob = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 10), mk(0xb9b4aa, { emissive: 0xffe08a, emissiveIntensity: 0.5 })); scene.add(blob); blob.visible = false;
  const trail = kit.box(scene, [2.2, 24, 2.2], 0, [0, 0, 0], { material: mk(0xfff2c8, { emissive: 0xffe08a, emissiveIntensity: 1, transparent: true, opacity: 0.5 }) }); trail.castShadow = false; trail.visible = false;
  const pumpG = new THREE.Group(); scene.add(pumpG); pumpG.position.set(pipeX - 30, 0, -30); pumpG.rotation.y = Math.PI; pumpG.visible = false;
  kit.box(pumpG, [10, 1, 3], 0x3a3f47, [0, 0.6, 0]); kit.box(pumpG, [2.4, 2.6, 3], 0xe8402f, [4.2, 1.2, 0]); kit.box(pumpG, [6, 2.2, 2.6], 0xf2f2f2, [-1.5, 1.4, 0]);
  const hose = kit.rod(pumpG, [-3, 2.6, 0], [-30, 1.4, -32], 0.6, 0x9aa3ab);
  const pumpCrew = kit.crowd(pumpG, 5, [-6, 3, 6, 7], 0, 3);

  // ---------------- underground cut-away (S3–S5): section plane at z = 0 ----------------
  const ug = new THREE.Group(); scene.add(ug); ug.visible = false;
  const layers = [];
  const EB = (y0, y1, c) => { const m = kit.box(ug, [300, y1 - y0, 140], c, [0, y0, -70]); layers.push(m); return m; };
  EB(-6, -0.2, 0xe2c48e); EB(-14, -6, 0xcfae7a); EB(-30, -14, 0xc8b48d); EB(-48, -30, 0xb79f7a); EB(-70, -48, 0xa68f70); EB(-95, -70, 0x8e7b66);
  const rP = rng(12), specks = [];
  for (let n = 0; n < 200; n++) { const y = -7 - rP() * 86, s = 0.4 + rP() * 1.2; specks.push({ p: [-140 + rP() * 280, y, 0.2], s: [s * 1.6, s * 0.7, 0.4] }); }
  instBoxes(ug, kit.mat(0x7b6a58), specks, false);
  const waterSheet = kit.box(ug, [300, 1.2, 141], 0, [0, -2.6, -70], { material: mk(0x3aa0e8, { emissive: 0x1a70d0, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }) });
  const drops = []; for (let n = 0; n < 60; n++) drops.push({ p: [-140 + rP() * 280, -3 - rP() * 60, 0.4], s: [0.9, 0.9, 0.3] });
  const dropMesh = instBoxes(ug, mk(0x4aa8f0, { emissive: 0x2a80e0, emissiveIntensity: 0.5 }), drops, false);
  const piles = [];
  for (const z of [3, 11, 19]) for (let k = 0; k < 13; k++) { const x = -21 + k * 3.5; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1, 10), kit.mat(0xd6d2ca)); m.geometry.translate(0, -0.5, 0); m.position.set(x, -3.5, z); m.castShadow = true; ug.add(m); piles.push({ m, x, z }); }
  const raft0 = kit.box(ug, [52, 3.4, 26], 0xb9b4aa, [0, -3.6, 13]);
  const fpile = piles.find(p => p.z === 19 && Math.abs(p.x - 0) < 1.8);
  const arrows = [];
  const arrM = mk(0xff4a2e, { emissive: 0xff3010, emissiveIntensity: 0.6 });
  for (let n = 0; n < 12; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 8), arrM); ug.add(c); arrows.push({ c, s: n % 2 ? 1 : -1, ph: Math.floor(n / 2) / 6 }); }
  const load = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.5, 12), mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.5 })); load.rotation.x = Math.PI; ug.add(load);
  const waterDim = kit.rod(ug, [26, 0, 2], [26, -2.6, 2], 0.3, 0, { material: mk(0xffd84a, { emissive: 0xffc000, emissiveIntensity: 0.6 }) });

  // ---------------- foundation raft pour (S6) ----------------
  const pour = new THREE.Group(); scene.add(pour); pour.visible = false;
  const heads = []; for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) heads.push({ p: [i * 1.9, 0.6, j * 1.9], s: [0.9, 1.2, 0.9] });
  const headMesh = instBoxes(pour, kit.mat(0xd6d2ca), heads);
  const concrete = kit.box(pour, [62, 1, 62], 0xb9b4aa, [0, 0.1, 0]);
  const rebar = []; for (let i = -14; i <= 14; i += 4) { rebar.push(kit.rod(pour, [i * 2, 1.7, -30], [i * 2, 1.7, 30], 0.18, 0x8a4a32)); rebar.push(kit.rod(pour, [-30, 1.8, i * 2], [30, 1.8, i * 2], 0.18, 0x8a4a32)); }
  const trucks = []; for (let n = 0; n < 10; n++) trucks.push({ g: mixer(kit, pour, CC[n % 7]), o: n / 10 });
  const booms = []; for (let n = 0; n < 4; n++) { const a = n * Math.PI / 2 + 0.4; booms.push(kit.rod(pour, [Math.cos(a) * 38, 9, Math.sin(a) * 38], [Math.cos(a) * 8, 3, Math.sin(a) * 8], 0.5, 0x0, { material: mk(0xf2b632) })); }
  const crew = kit.crowd(pour, 16, [-28, -28, 28, 28], 2.2, 5);

  // ---------------- night pour (S15): mixer with ice ----------------
  const NP = [-70, 0, 46];
  const nightG = new THREE.Group(); nightG.position.set(NP[0], 0, NP[2]); scene.add(nightG); nightG.visible = false;
  const nMix = mixer(kit, nightG, 0xf2c14e); nMix.rotation.y = 0.5;
  const hopper = new THREE.Group(); nightG.add(hopper); hopper.position.set(-4.5, 0, -3.5);
  kit.box(hopper, [0.4, 7, 0.4], 0x555b61, [-1.5, 0, -1.5]); kit.box(hopper, [0.4, 7, 0.4], 0x555b61, [1.5, 0, 1.5]); kit.box(hopper, [0.4, 7, 0.4], 0x555b61, [-1.5, 0, 1.5]); kit.box(hopper, [0.4, 7, 0.4], 0x555b61, [1.5, 0, -1.5]);
  const hop = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.8, 3, 4), kit.mat(0x8e959c)); hop.position.y = 8.5; hop.rotation.y = Math.PI / 4; hopper.add(hop);
  const iceM = mk(0xcff4ff, { emissive: 0x9fe8ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.9, roughness: 0.1 });
  const ice = []; for (let n = 0; n < 16; n++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), iceM); nightG.add(c); ice.push({ c, ph: n / 16, dx: (n % 4) * 0.35 - 0.5, dz: (Math.floor(n / 4) % 4) * 0.3 - 0.45 }); }
  const lamps = []; for (const [x, z] of [[8, -6], [-10, 6]]) { kit.box(nightG, [0.3, 9, 0.3], 0x555b61, [x, 0, z]); lamps.push(kit.box(nightG, [2.2, 1, 1.2], 0, [x, 9, z], { material: mk(0xfff2c8, { emissive: 0xffe9a8, emissiveIntensity: 1.5 }) })); }
  const nCrew = kit.crowd(nightG, 4, [-6, 3, 4, 7], 0, 11);
  const workLights = []; for (let n = 0; n < 10; n++) { const a = n * 0.63, r = 6 + (n % 3) * 9; workLights.push(kit.box(scene, [1.6, 1.6, 1.6], 0, [Math.cos(a) * r, Hb - 4 - (n % 4) * 7, Math.sin(a) * r], { material: mk(0xfff2c8, { emissive: 0xffe9a8, emissiveIntensity: 2 }), center: true })); }
  workLights.forEach(w => (w.visible = false));
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0b1433'); gr.addColorStop(0.6, '#253a6b'); gr.addColorStop(1, '#3c4f7d'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), mk(0xfff6d8, { emissive: 0xfff2c0, emissiveIntensity: 1, fog: false })); moon.position.set(-260, 330, -420); scene.add(moon); moon.visible = false;

  // ---------------- condensate (S16): drips + 20 pools ----------------
  const pools = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const x = -150 + c * 13, z = 6 + r * 9, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); g.visible = false;
    kit.box(g, [11, 0.5, 6.6], 0xf4f1ea, [0, 0, 0]);
    const w = kit.box(g, [10, 1, 5.6], 0, [0, 0.05, 0], { material: mk(0x3aa0e8, { emissive: 0x1a70d0, emissiveIntensity: 0.35 }) });
    for (let n = 1; n < 5; n++) kit.box(g, [10, 0.05, 0.08], 0xffffff, [0, 0.68, -2.8 + n * 1.12]);
    pools.push({ g, w, i: r * 5 + c });
  }
  const NDR = 70, dripMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mk(0x4aa8f0, { emissive: 0x2a80e0, emissiveIntensity: 0.6 }), NDR); dripMesh.frustumCulled = false; scene.add(dripMesh); dripMesh.visible = false;
  const rDr = rng(5), drips = []; for (let n = 0; n < NDR; n++) { const j = n % 3, k = Math.floor(rDr() * 20); drips.push({ j, k, ph: rDr(), y0: 20 + rDr() * 180, off: rDr() * 2 - 1 }); }
  const tank = kit.box(scene, [10, 5, 10], 0xdfe4e8, [-60, 0, 26]); tank.visible = false;
  const condPipe = kit.rod(scene, [-60, 1, 26], [-90, 1, 22], 0.6, 0x9aa3ab); condPipe.visible = false;

  // ---------------- wind streaks ----------------
  const NWS = 220, windMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.5, 1.5), mk(0xffffff, { transparent: true, opacity: 0.9, emissive: 0xffffff, emissiveIntensity: 0.5 }), NWS);
  windMesh.castShadow = false; windMesh.frustumCulled = false; scene.add(windMesh);
  const rWs = rng(33), wind = []; for (let n = 0; n < NWS; n++) wind.push([rWs(), 60 + rWs() * 200, -60 + rWs() * 120, 10 + rWs() * 14]);
  const _o = new THREE.Object3D();

  // ---------------- gondola (S18) ----------------
  const GK = 15, GJ = 1, gY = GK * tH + 2;
  const [gdx, gdz] = dirW(GJ), gL = Lfin(GJ, GK), gR = gL + W / 2 + 1.6;
  const gond = new THREE.Group(); scene.add(gond); gond.visible = false;
  gond.rotation.y = -wingA(GJ);                              // local +x points out of the facade
  kit.box(gond, [1.6, 0.25, 7], 0x8e959c, [0, 0, 0]);
  kit.box(gond, [0.08, 1.1, 7], 0xf2b632, [0.8, 0.2, 0]); kit.box(gond, [1.6, 1.1, 0.08], 0xf2b632, [0, 0.2, 3.5]); kit.box(gond, [1.6, 1.1, 0.08], 0xf2b632, [0, 0.2, -3.5]);
  kit.box(gond, [0.12, 0.12, 7.2], 0xf2b632, [0.8, 1.3, 0]);
  const cleaners = [kit.person(gond, [0, 0.25, -1.6]), kit.person(gond, [0, 0.25, 1.6])];
  const squeegee = cleaners.map(p => kit.box(p, [0.1, 0.1, 1.0], 0x4f8fd6, [-0.45, 1.3, 0]));
  const gCables = [kit.rod(gond, [0, 1.3, -3.3], [0, 40, -3.3], 0.06, 0x333333), kit.rod(gond, [0, 1.3, 3.3], [0, 40, 3.3], 0.06, 0x333333)];
  const gusRail = new THREE.Vector3();

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.9); gus.visible = false;

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}, parent = scene) => { const s = kit.label(parent, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const bub = (txt, p, h, parent = scene) => { const b = kit.bubble(parent, txt, p, h); b.visible = false; b.material.depthTest = false; return b; };
  const lblSite = lab('YOUR SITE', [0, 12, 0], 9, { color: '#ffd84a' });
  const lblTall = lab('TALLEST EVER?', [0, 0, 0], 4.5);
  const lbl828 = lab('828 m', [0, TH + 28, 0], 34);
  const warn = lab('!', [36, 20, 30], 14, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblRock = lab('WEAK ROCK', [-50, -26, 2], 8, { color: '#ffd9a8' });
  const lblWater = lab('WATER · 2 m', [44, 6, 2], 6, { color: '#9fd6ff' });
  const lbl192 = lab('192 PILES', [0, -30, 26], 7.5);
  const lbl15 = lab('1.5 m WIDE', [0, 0, 0], 5, { color: '#ffd84a' });
  const lblFric = lab('FRICTION', [0, 0, 0], 2.6, { color: '#ff8a6a' });
  const lbl37 = lab('3.7 m THICK', [26, 10, 30], 7, { color: '#ffd84a' });
  const whoa = bub('Whoa!', [-20, 230, 40], 14);
  const lblVort = lab('VORTICES', [120, 215, 0], 30, { color: '#cfe8ff' });
  const lblLily = lab('SPIDER LILY', [0, Hb + 52, 0], 12, { color: '#ffffff' });
  const lbl3 = lab('3 WINGS', [0, Hb + 18, 46], 11, { color: '#ffd84a' });
  const lblCore = lab('HEX CORE', [0, Hb + 14, 0], 12, { color: '#ffb36b' });
  const lblTri = lab('TRIPOD', [0, 120, 46], 13, { color: '#ffd84a' });
  const lblSpiral = lab('SPIRAL SETBACKS', [0, Hb + 50, 0], 18, { color: '#ffd84a' });
  const lblConf = lab('CONFUSED WIND', [0, Hb + 46, 0], 18, { color: '#9dff8a' });
  const lbl601 = lab('601 m', [0, 0, 0], 13, { color: '#ffd84a' });
  const lblRec = lab('WORLD RECORD', [0, 0, 0], 7);
  const lblNight = lab('NIGHT POUR', [NP[0], 15, NP[2]], 3.4, { color: '#cfe8ff' });
  const lblIce = lab('+ ICE', [NP[0] - 4.5, 12.5, NP[2] - 3.5], 2.8, { color: '#9fe8ff' });
  const lblGal = lab('15 MILLION GALLONS / YEAR', [-110, 42, 20], 8, { color: '#9fd6ff' });
  const lblPools = lab('20 POOLS', [-124, 20, 24], 9, { color: '#ffd84a' });
  const lbl200 = lab('200 m+', [0, 0, 0], 16, { color: '#ffd84a' });
  const gusBub = bub('3 months?!', [0, 0, 0], 1.6);
  const lblWash = lab('1 WASH ≈ 3 MONTHS', [0, 0, 0], 2.4, { color: '#ffd84a' });
  const title = lab('BURJ KHALIFA', [40, Hb + 20, 60], 26);
  const sub = lab('Dubai · 2010', [40, Hb - 6, 60], 12);
  const next = bub('Next?', [0, 0, 0], 2.0);

  // ---------------- key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const tTall = at(/^tallest/i, 0, 1.0), tSite = at(/^desert/i, 0.8, 3.2);
  const t828 = at(/^828|^eight/i, T0(1) + 1.0, T0(1) + 2.6);
  const tRock = at(/^rock/i, T0(3), T0(3) + 1.6), tWater = at(/^water/i, T0(3), T0(3) + 2.8), t2 = at(/^two|^2$/i, T0(3) + 1, T0(3) + 3.4);
  const t192 = at(/^192|^one/i, T0(4), T0(4) + 0.8), t15 = at(/^one|^1\.5/i, t192 + 0.6, T0(4) + 2.6);
  const tFric = at(/^friction/i, T0(5), T0(5) + 3.2);
  const tRaft = at(/^raft/i, T0(6), T0(6) + 1.6), t37 = at(/^3|^three/i, T0(6), T0(6) + 2.2);
  const tVort = at(/^vortic|^swirl/i, T0(7), T0(7) + 2.4), tSway = at(/^sway/i, T0(7), T0(7) + 3.6);
  const tWings = at(/^wings/i, T0(9), T0(9) + 1.4), tLily = at(/^lily|^spider/i, T0(9), T0(9) + 3.2);
  const tCore = at(/^core/i, T0(10), T0(10) + 1.6), tTri = at(/^tripod/i, T0(10), T0(10) + 2.4);
  const tSpiral = at(/^spiral/i, T0(11), T0(11) + 1.6);
  const tOrg = at(/^organi/i, T0(12), T0(12) + 3.2);
  const tPump = at(/^pump/i, T0(14), T0(14) + 0.2), t601 = at(/^60|^six/i, T0(14), T0(14) + 1.6), tRec = at(/^record/i, T0(14), T0(14) + 3.4);
  const tNight = at(/^night/i, T0(15), T0(15) + 2.4), tIce = at(/^ice/i, T0(15), T0(15) + 3.6);
  const tGal = at(/^15|^fifteen/i, T0(16), T0(16) + 1.8), tPools20 = at(/^20|^twenty/i, T0(16), T0(16) + 4.4);
  const t200 = at(/^200|^two/i, T0(17), T0(17) + 2.6), tJack = at(/^jack/i, T0(17), T0(17) + 4.4);
  const tMonths = at(/^months/i, T0(18), T0(18) + 4.8);
  const blobY = t => lerp(4, 601 * 0.435, prog(t, tPump - 0.1, Math.max(1, t601 + 1.2 - tPump), ease.inOut));
  const spireUp = t => t < T0(17) ? 0 : 0.3 * prog(t, t200 - 0.2, 1.4) + 0.7 * prog(t, tJack - 0.4, 1.8, ease.inOut);
  // Gus flight (S18): from outside onto the gondola rail
  const gondY = t => gY - 1.2 * prog(t, T0(18), T1(18) - T0(18), ease.linear);
  const gondP = t => [gdx * gR, gondY(t), gdz * gR];
  const gusAt = t => {
    const k = prog(t, T0(18) + 0.1, 1.8, ease.out), [x, y, z] = gondP(t);
    const tx = x + gdx * 0.8, tz = z + gdz * 0.8, ty = y + 1.4;
    const sx = x + gdx * 26 - gdz * 14, sz = z + gdz * 26 + gdx * 14, sy = y + 12;
    return [lerp(sx, tx, k), lerp(sy, ty, k) + Math.sin(k * Math.PI) * 2, lerp(sz, tz, k), k];
  };
  const night = t => t >= T0(15) && t < T0(16);
  let dayBg = scene.background; const fogDay = scene.fog.color.clone();

  // ---------------- timeline ----------------
  on(t => {
    const N = night(t);
    if (!N) { if (scene.background === nightTex) { scene.background = dayBg; scene.fog.color.copy(fogDay); } setGolden(prog(t, T0(19) - 0.3, 1.6)); dayBg = scene.background; fogDay.copy(scene.fog.color); }
    else { scene.background = nightTex; scene.fog.color.set(0x2a3a62); }
    sun.intensity = N ? 0.35 : 2.6; hemi.intensity = N ? 0.45 : (t >= T0(19) ? hemi.intensity : 1.5);
    moon.visible = N; workLights.forEach(w => (w.visible = N)); nightG.visible = N;
    wingMat.emissiveIntensity = 0.22 * prog(t, T0(19), 1.4);

    // traffic, people, fountains
    vehicles.forEach(c => {
      const s = c.s0 + (((c.o + c.v * c.d * t) % c.L) + c.L) % c.L;
      if (c.ax === 'x') { c.g.position.set(s, 0, c.c); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
      else { c.g.position.set(c.c, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    walkers.forEach(w => { const s = -160 + (((w.x0 + w.v * t) % 320) + 320) % 320; w.p.position.set(s, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    palms.forEach((p, n) => (p.userData.fronds.rotation.z = Math.sin(t * 1.3 + n) * 0.06));
    jets.forEach((j, n) => kit.growRod(j, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + n * 0.45))));

    const inUG = t >= T0(3) && t < T0(6), inPour = t >= T0(6) && t < T0(7);
    const surf = !inUG;
    palms.forEach(o => (o.visible = surf && !N)); vehicles.forEach(c => (c.g.visible = surf)); walkers.forEach(w => (w.p.visible = surf));
    lot.visible = t < T0(9); cones.forEach(c => (c.visible = t < T0(6)));
    park.visible = t >= T0(9);
    show(lblTall, t, tTall, 2.0); lblTall.position.set(52, 10, -95);
    show(lblSite, t, tSite, T0(1) + 0.3);

    // ---- the box ----
    const morphK = prog(t, tWings - 0.35, 0.9, ease.inOut);
    boxG.visible = t >= T0(1) && !inPour && t < T0(9) + 1.2 && morphK < 0.999;
    const grow = prog(t, T0(1) + 0.2, t828 - T0(1), ease.out);
    boxM.scale.set(1 - 0.85 * morphK, Math.max(0.01, t < T0(2) ? grow : 1), 1 - 0.85 * morphK);
    boxMat.opacity = 1 - morphK; boxMat.depthWrite = morphK < 0.5;
    show(lbl828, t, t828, T0(2)); lbl828.position.set(40, 275, 45);
    const wob = t >= T0(2) && t < T0(3) ? 1 : 0;
    boxG.position.set(wob * Math.sin(t * 38) * 0.6, wob * -0.5 * Math.abs(Math.sin(t * 20)), 0);
    show(warn, t, T0(2) + 0.2, T0(3));
    // sway (S7–S8)
    const sw = t >= T0(7) && t < T0(9) ? 0.02 * prog(t, tSway - 0.4, 0.6) : 0;
    boxG.rotation.z = sw * Math.sin(t * 2.4); boxG.rotation.x = sw * 0.5 * Math.cos(t * 2.4);

    // ---- the Y tower ----
    yG.visible = t >= T0(9) && !(t >= T0(9) && morphK <= 0.001);
    tiers.forEach(row => row.forEach(o => {
      let L;
      if (t < T0(11)) L = lerp(rc, L0, morphK);
      else L = lerp(L0, Lfin(o.j, o.k), prog(t, Math.min(tSpiral, T0(11) + 1) - 0.6 + o.k * 0.105 + o.j * 0.03, 0.4, ease.out));
      setL(o, L);
    }));
    // x-ray modes
    const xr = (t >= T0(10) && t < T0(11)) || (t >= T0(13) && t < T0(15)) || (t >= T0(17) && t < T0(18));
    const xop = t >= T0(17) && t < T0(18) ? 0.35 : t >= T0(13) && t < T0(15) ? 0.13 : 0.2;
    wingMat.opacity = xr ? xop : 1; wingMat.depthWrite = !xr; finMat.opacity = xr ? 0.25 : 1; finMat.depthWrite = !xr;
    coreX.visible = t >= T0(10) && t < T0(11); coreX.scale.y = Math.max(0.01, prog(t, tCore - 0.4, 0.6, ease.out));
    butt.forEach((b, j) => { b.visible = t >= T0(10) && t < T0(11); b.scale.y = Math.max(0.01, prog(t, tCore + 0.1 + j * 0.25, 0.5, ease.out)); b.material.emissiveIntensity = 0.5 + 0.4 * Math.max(0, Math.sin(t * 6 + j)); });
    show(lblCore, t, tCore, T0(11)); show(lblTri, t, tTri, T0(11));
    // flower
    flower.visible = t >= tLily - 0.3 && t < T0(10);
    if (flower.visible) { flower.scale.setScalar(Math.max(0.01, prog(t, tLily - 0.3, 0.6, ease.back))); flower.rotation.y = Math.sin(t * 2) * 0.06; }
    show(lbl3, t, tWings, T0(10)); show(lblLily, t, tLily, T0(10));
    show(lblSpiral, t, tSpiral, T0(12));
    // spire jacking
    spireG.position.y = -SPL * (1 - spireUp(t)) + (t < T0(17) ? -2 : 0);
    spMat.emissiveIntensity = t >= T0(17) && t < T0(18) ? 0.9 : 0;
    show(lbl200, t, t200, T0(18)); lbl200.position.set(-30, SP0 + SPL * 0.5 - SPL * (1 - spireUp(t)) + 10, 10);

    // ---- underground ----
    ug.visible = inUG;
    if (inUG) {
      waterSheet.scale.set(1, 1 + 0.15 * Math.sin(t * 5), 1);
      piles.forEach((p, n) => { const k = prog(t, t192 - 0.5 + (Math.abs(p.x) / 21) * 0.6 + p.z * 0.02, 1.5, ease.out); p.m.scale.y = Math.max(0.01, 47 * k); p.m.visible = t >= T0(4); });
      raft0.visible = t >= T0(4); raft0.scale.x = Math.max(0.01, prog(t, T0(4) + 0.2, 0.5));
      const fr = t >= T0(5);
      arrows.forEach(a => {
        a.c.visible = fr;
        if (!fr) return;
        const u = ((a.ph + (t - T0(5)) * 0.5) % 1 + 1) % 1;
        a.c.position.set(fpile.x + a.s * 1.6, -46 + u * 40, fpile.z); a.c.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI)));
      });
      load.visible = fr; load.position.set(fpile.x, 2 + Math.abs(Math.sin(t * 3)) * 1.2, fpile.z);
      kit.growRod(waterDim, prog(t, t2 - 0.2, 0.4)); waterDim.visible = t >= t2 - 0.2 && t < T0(4);
    }
    show(lblRock, t, tRock, T0(4)); show(lblWater, t, tWater, T0(4));
    show(lbl192, t, t192, T0(5)); show(lbl15, t, t15, T0(5)); lbl15.position.set(0, -14, 26);
    show(lblFric, t, tFric, T0(6)); lblFric.position.set(fpile.x, -12.5, fpile.z + 2);

    // ---- pour ----
    pour.visible = inPour;
    if (inPour) {
      const ck = prog(t, tRaft - 0.2, T1(6) - tRaft, ease.inOut);
      concrete.scale.y = Math.max(0.01, 3.7 * ck); headMesh.visible = ck < 0.35; rebar.forEach(r => (r.visible = ck < 0.5));
      trucks.forEach((tr, n) => { const u = ((tr.o + (t - T0(6)) * 0.07) % 1 + 1) % 1, a = u * Math.PI * 2; tr.g.position.set(Math.cos(a) * 46, 0, Math.sin(a) * 46); tr.g.rotation.y = -a - Math.PI / 2; tr.g.userData.drum.rotation.x = t * 6 + n; });
      booms.forEach((b, n) => (b.material.emissiveIntensity = 0.3 + 0.3 * Math.sin(t * 8 + n)));
      crew.forEach((p, n) => { p.position.y = 0.2 + 3.7 * ck + Math.abs(Math.sin(t * 7 + n)) * 0.12; });
    }
    show(lbl37, t, t37, T0(7));

    // ---- wind ----
    const windOn = (t >= T0(7) && t < T0(9)) || (t >= T0(12) && t < T0(13));
    windMesh.visible = windOn;
    if (windOn) {
      const conf = t >= T0(12);
      wind.forEach(([a, y, z, len], i) => {
        let x = -200 + (((a * 400 + t * 130) % 400) + 400) % 400, zz = z, yy = y, L = len, ry = 0;
        if (!conf) {
          const R = 32;
          if (Math.abs(z) < R && x > -R - len / 2 && x < R) { const pen = x + R + len / 2; x = -R - len / 2 + Math.min(pen, 2) * 0.2; L = Math.max(1, len - pen * 0.5); zz = z + Math.sign(z || 1) * pen * 0.4; }
          if (x >= R) { const ph = x * 0.055 - t * 3.2 + (y * 0.004); const amp = Math.min(1, (x - R) / 40) * 26; zz = z * 0.35 + amp * Math.sin(ph); ry = -Math.atan(amp * 0.055 * Math.cos(ph)); }
        } else {
          const r = Math.hypot(x, z), R = L0 * (1 - 0.6 * (y / Hb)) + 6;
          if (r < R + 6) { const k = (R + 6 - r) / (R + 6); zz = z + Math.sign(z || 1) * k * 14; }
          if (x > 0) { zz += 3.5 * Math.sin(t * 5 + i * 2.7) * Math.min(1, x / 40); yy = y + 3 * Math.sin(t * 4 + i * 1.3) * Math.min(1, x / 40); ry = 0.3 * Math.sin(i * 7.1 + t * 3); }
        }
        _o.position.set(x, yy, zz); _o.rotation.set(0, ry, 0); _o.scale.set(L, 1, 1); _o.updateMatrix(); windMesh.setMatrixAt(i, _o.matrix);
      });
      windMesh.instanceMatrix.needsUpdate = true;
    }
    show(lblVort, t, tVort, T0(8)); show(whoa, t, tSway - 0.2, T0(9));
    show(lblConf, t, tOrg - 0.3, T0(13));

    // ---- pump (S13–S14) ----
    const pumpOn = t >= T0(13) && t < T0(15);
    crn.group.visible = t >= T0(13) && t < T0(16); crn.top.rotation.y = 0.5 + t * 0.15;
    crn.aim(Math.cos(0.5 + t * 0.15) * 20, 4, -Math.sin(0.5 + t * 0.15) * 20);
    pumpG.visible = pumpOn; pipe.visible = pumpOn;
    pumpCrew.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12));
    const by = blobY(t);
    blob.visible = pumpOn && t >= tPump - 0.1; blob.position.set(pipeX, by, 2); blob.scale.setScalar(1 + 0.12 * Math.sin(t * 20));
    trail.visible = blob.visible && by < 255; trail.position.set(pipeX, Math.max(0, by - 26), 2);
    show(lbl601, t, t601 + 0.9, T0(15)); lbl601.position.set(-26, Hb + 20, 12);
    show(lblRec, t, tRec, T0(15)); lblRec.position.set(-26, Hb + 6, 12);

    // ---- night (S15) ----
    if (N) {
      nMix.userData.drum.rotation.x = t * 5;
      ice.forEach(c => { const u = ((c.ph + t * 0.9) % 1 + 1) % 1; c.c.position.set(-4.5 + c.dx + u * 2.4, 9.5 - u * u * 6, -3.5 + c.dz + u * 2.6); c.c.rotation.set(t * 3 + c.ph * 9, t * 2, 0); c.c.visible = u < 0.95; });
      nCrew.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.12));
      lamps.forEach((l, n) => (l.material.emissiveIntensity = 1.4 + 0.3 * Math.sin(t * 9 + n)));
    }
    show(lblNight, t, tNight, T0(16)); show(lblIce, t, tIce, T0(16));

    // ---- condensate (S16) ----
    const cond = t >= T0(16) && t < T0(17);
    pools.forEach(p => { p.g.visible = t >= T0(16); const k = cond ? prog(t, tGal - 0.2 + p.i * ((tPools20 - tGal + 0.6) / 20), 0.5, ease.out) : 1; p.w.scale.y = Math.max(0.01, k * 0.62); p.w.position.y = 0.1 + 0.5 * p.w.scale.y; });
    tank.visible = condPipe.visible = cond; dripMesh.visible = cond;
    if (cond) {
      drips.forEach((d, n) => {
        const u = ((d.ph + t * 0.6) % 1 + 1) % 1, [dx, dz] = dirW(d.j), L = Lfin(d.j, d.k) + W / 2 + 0.8;
        const y = Math.max(0.5, d.y0 * (1 - u * u * 1.2));
        _o.position.set(dx * L + d.off * 2, y, dz * L + d.off * 2); _o.rotation.set(0, 0, 0); _o.scale.set(1.5, 2.4, 1.5); _o.updateMatrix(); dripMesh.setMatrixAt(n, _o.matrix);
      });
      dripMesh.instanceMatrix.needsUpdate = true;
    }
    show(lblGal, t, tGal, T0(17)); show(lblPools, t, tPools20, T0(17));

    // ---- gondola + Gus (S18) ----
    const gOnS = t >= T0(18) && t < T0(19);
    gond.visible = gOnS;
    if (gOnS) {
      const [x, y, z] = gondP(t); gond.position.set(x, y, z);
      cleaners.forEach((p, n) => { p.rotation.y = Math.sin(t * 6 + n * 2) * 0.4; squeegee[n].position.y = 1.3 + Math.sin(t * 8 + n) * 0.3; });
    }
    let gOn = false;
    if (gOnS) {
      gOn = true; const [x, y, z, k] = gusAt(t); gus.position.set(x, y, z); gus.userData.flap(t, k < 0.98);
      gus.rotation.y = -wingA(GJ) + (k > 0.98 ? Math.sin(t * 3) * 0.3 : Math.PI);
      if (t > tMonths - 0.2) gus.rotation.z = 0.25 * Math.sin(t * 14) * prog(t, tMonths - 0.2, 0.2);
      else gus.rotation.z = 0;
      gusRail.set(x, y, z);
    } else if (t >= T0(20) - 0.2) {
      gOn = true; const k = prog(t, T0(20) - 0.2, 1.3, ease.out);
      gus.rotation.z = 0;
      gus.position.set(lerp(-22, 0, k), TH + 0.2 + lerp(18, 0, k), lerp(22, 0, k)); gus.rotation.y = 0.8 + (k > 0.98 ? Math.sin(t * 2) * 0.25 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    show(gusBub, t, tMonths - 0.15, T0(19)); gusBub.position.set(gusRail.x - gdz * 0.6, gusRail.y + 1.8, gusRail.z + gdx * 0.6);
    show(lblWash, t, tMonths + 0.3, T0(19)); lblWash.position.set(gusRail.x + gdx * 1.5 + gdz * 3.2, gusRail.y + 4.2, gusRail.z + gdz * 1.5 - gdx * 3.2);

    // ---- finale ----
    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));
    show(next, t, T0(20) + 1.0, 1e9); next.position.set(0.6, TH + 2.2, 0);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: low and fast up the approach road, cars whizzing past, swinging to the empty site
  dir.follow(0, (t, u) => {
    const k = ease.inOut(u);
    const pos = [lerp(56, 40, k), lerp(3.2, 16, k * k), lerp(-250, -58, ease.linear(u))];
    const look = [lerp(52, 0, k), lerp(5, 6, k), lerp(-150, 0, k)];
    return { pos, look };
  })
    // S1 box shoots up (S1–S2): camera rises with it, then drops to the base for "small problem"
    .follow(T0(1), (t, u) => {
      const g = prog(t, T0(1) + 0.2, t828 - T0(1), ease.out);
      if (t < T0(2)) { const v = clamp((t - T0(1)) / (T0(2) - T0(1))), a = 0.15 + 1.2 * v, R = 150 - 50 * v; return { pos: [Math.sin(a) * R, 20 + 140 * g + 40 * v, Math.cos(a) * R + 40], look: [0, 30 + 190 * g + 20 * v, 0] }; }
      const v = prog(t, T0(2), T1(2) - T0(2) + 0.2, ease.linear);
      return { pos: [lerp(92, 78, v), lerp(6, 5, v), lerp(30, 44, v)], look: [lerp(24, 20, v), 6, lerp(14, 20, v)] };
    })
    .add({ t0: T0(3), from: { pos: [85, -18, 110], look: [0, -18, 0] }, to: { pos: [-45, -30, 80], look: [0, -22, 0] }, push: 0.1, drift: 0.15 })
    .add({ t0: T0(5), from: { pos: [fpile.x + 7, -26, fpile.z + 11], look: [fpile.x, -22, fpile.z] }, to: { pos: [fpile.x - 4, -14, fpile.z + 10], look: [fpile.x, -16, fpile.z] }, push: 0, drift: 0.2 })
    .add({ t0: T0(6), from: { pos: [95, 60, 110], look: [0, 0, 0] }, to: { pos: [44, 24, 58], look: [-4, 2, 0] }, drift: 0.4 })
    // S7–S8: wind, then push in to a sharp corner for "Here's the twist"
    .follow(T0(7), (t, u) => {
      const v = clamp((t - T0(7)) / (T1(7) - T0(7))), w = prog(t, T0(8) - 0.15, T1(8) - T0(8) + 0.4, ease.inOut);
      const p1 = [lerp(190, 110, v), lerp(290, 220, v), lerp(240, 170, v)], l1 = [lerp(40, 70, v), 170, 0];
      const p2 = [40, 205, 46], l2 = [32, 200, 32];
      return { pos: [0, 1, 2].map(i => lerp(p1[i], p2[i], w)), look: [0, 1, 2].map(i => lerp(l1[i], l2[i], w)) };
    })
    .add({ t0: T0(9), from: { pos: [40, Hb + 190, 110], look: [0, Hb + 10, 0] }, to: { pos: [20, Hb + 120, 70], look: [0, Hb, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 170, radius2: 150, height: 300, height2: 250, a0: 0.5, a1: -0.3, lookY: 120 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 240, radius2: 205, height: 120, height2: 190, a0: -0.6, a1: 0.5, lookY: 150 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [140, 170, 210], look: [0, 170, 0] }, to: { pos: [80, 230, 150], look: [10, 200, 0] }, drift: 0.25 })
    // S13–S14: pump truck at the base, then ride the concrete up the pipe
    .follow(T0(13), (t, u) => {
      if (t < tPump - 0.05) { const v = clamp((t - T0(13)) / Math.max(0.5, tPump - T0(13))); return { pos: [pipeX - 62 + 26 * v, 12 - 6 * v, -60 + 16 * v], look: [pipeX - 26, 3, -28] }; }
      const y = blobY(t), a = lerp(0.9, 2.0, clamp((t - tPump) / (T1(14) - tPump)));
      return { pos: [pipeX + Math.cos(a) * 75, y + 14, Math.sin(a) * 75], look: [pipeX, y + 4, 2] };
    })
    .add({ t0: T0(15), from: { pos: [NP[0] - 36, 6, NP[2] + 28], look: [NP[0] - 2, 9, NP[2] - 4] }, to: { pos: [NP[0] - 15, 5, NP[2] + 11], look: [NP[0] - 3, 7, NP[2] - 4] }, push: 0, drift: 0.6 })
    .add({ t0: T0(16), from: { pos: [-150, 34, 95], look: [-118, 4, 20] }, to: { pos: [-175, 56, 96], look: [-100, 22, 10] }, push: 0.1, drift: 0.2 })
    .follow(T0(17), (t, u) => { const top = SP0 + SPL * spireUp(t), a = lerp(1.3, -0.3, u), r = lerp(85, 66, u); return { pos: [Math.cos(a) * r, top + 4, Math.sin(a) * r], look: [0, top - 22, 0] }; })
    .follow(T0(18), (t, u) => {
      const [x, y, z, k] = gusAt(Math.min(t, T0(18) + 1.9));
      const side = -wingA(GJ) + 0.0;
      const ox = gdx * lerp(22, 9, k) - gdz * lerp(8, 4, k), oz = gdz * lerp(22, 9, k) + gdx * lerp(8, 4, k);
      const sp = Math.max(0, t - T0(18) - 1.6) * 0.2, c = Math.cos(sp), sn = Math.sin(sp), d = 1 - 0.04 * Math.max(0, t - T0(18) - 1.6);
      return { pos: [x + (ox * c - oz * sn) * d, y + lerp(6, 2.5, k) + sp * 2, z + (ox * sn + oz * c) * d], look: [x, y + 0.6, z] };
    })
    .follow(T0(19), (t) => {
      const u = clamp((t - T0(19)) / (timing.duration - T0(19)));
      const k = ease.inOut(clamp(u / 0.55)), k2 = ease.inOut(clamp((u - 0.55) / 0.22));
      const oa = 0.9 + 2.4 * clamp((u - 0.55) / 0.45), orr = lerp(30, 12, k2);
      const p0 = [60, 12, 240], p1 = [120, 220, 260], p2 = [Math.cos(oa) * orr, TH + lerp(16, 12, k2), Math.sin(oa) * orr];
      const l0 = [0, 120, 0], l1 = [0, 250, 0], l2 = [0, TH - 3, 0];
      const m = (a, b, c) => [0, 1, 2].map(i => lerp(lerp(a[i], b[i], k), c[i], k2));
      return { pos: m(p0, p1, p2), look: m(l0, l1, l2) };
    });

  dir.punch([tTall, t828, T0(2), t2, t192, t15, tFric, t37, tSway, T0(8), tLily, tTri, tSpiral, tOrg, t601 + 0.9, tIce, tGal, tPools20, t200, tMonths, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tTall, tSite, t828, T0(2) + 0.2, tRock, tWater, t192, t15, tFric, t37, tVort, tSway - 0.2, tWings, tLily, tCore, tTri, tSpiral, tOrg - 0.3, t601 + 0.9, tRec, tNight, tIce, tGal, tPools20, t200, tMonths - 0.15, tMonths + 0.3, T0(19) + 0.6, T0(20) + 1.0].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: t192 + 0.8, type: 'thud' }, { t: t192 + 1.2, type: 'thud' }, { t: tJack + 1.3, type: 'ding' }, { t: t601 + 0.9, type: 'ding' }, { t: T0(18) + 1.9, type: 'thud' });

  // visibility check: the gondola close shot must not be blocked by the tower
  {
    tiers.flat().forEach(o => setL(o, Lfin(o.j, o.k))); yG.visible = true; scene.updateMatrixWorld(true);
    const occ = []; yG.traverse(x => x.isMesh && occ.push(x));
    let b = 0;
    for (let u = 0; u <= 1; u += 0.1) { const tt = T0(18) + u * (T1(18) - T0(18)); const [x, y, z, k] = gusAt(Math.min(tt, T0(18) + 1.9)); const ox = gdx * lerp(22, 9, k) - gdz * lerp(8, 4, k), oz = gdz * lerp(22, 9, k) + gdx * lerp(8, 4, k); if (!kit.isClear(occ, [x + ox, y + lerp(6, 2.5, k), z + oz], [x, y + 0.6, z], 0.5)) b++; }
    console.error(`burj: gondola cam blocked ${b}/11`);
    tiers.flat().forEach(o => setL(o, rc)); yG.visible = false;
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
